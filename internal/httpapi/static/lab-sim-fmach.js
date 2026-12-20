/* surgalt.mn — лабораторийн хөдөлгүүр «fmach»: хүнсний үйлдвэрлэлийн машин, тоног төхөөрөмж (ангилал foodmach).
   struct — ариун цэврийн төвөөс зугтах насос: LOTO, задлах/угсрах дараалал, сэнсний самрын момент, эд ангийн үзлэг; EHEDG Doc 8 / 3-A 02-11
            шалгах хуудас (Ra, үхмэл салаа L/D, налуу, эластомер, гагнуур); хөтлөгч: H–Q ба системийн муруй, ижил төстэйн хууль, IEC чадал, CIP хурд
   proc   — дисктэй сепаратор (Сигма онол Σ, Стоксын хурд, тасалгааны хэмжээ d_c, тосны бөмбөлгийн тархалтаар тосгүйжүүлсэн сүүний тос, масс
            баланс) ба хоёр шатлалт гомогенизатор (d ∝ P^−0.6, хоёрдугаар шат ба бөөгнөрөл, чадал Q·Δp/η, ΔT, USPHS гомогенжилтийн индекс)
   mix    — хутгууртай сав: Rushton / налуу ир / сэнс / зангуу, Np(Re), Метцнер–Отто (тараг), P = Np·ρ·N³·D⁵, хаалтгүй үеийн эргүүлэг,
            цуврал савны эргэлтийн загвараар индикаторын муруй → θ95, Гренвиллийн корреляц, холилтын энерги P·θ/V
   mill   — гурилын вальцан тээрэм: B1–B4 бутлалтын хос булын завсар, хурдны зөрүү (differential), рифлийн байрлал (S/S, S/D, D/S, D/D),
            чийгжүүлэлт → break release % (лабын шигшүүр), планзихтерийн шигшүүрийн урсгалын схем, C систем, гурилын гарц ба үнслэг (ISO 2171),
            хуримтлагдсан үнслэгийн муруй ба гурилын зэрэг, булны чадал, хувийн эрчим хүч кВт·ц/т
   hx     — HTST ялтсан пастержуулагч: регенерац–халаалт–барих хоолой–хөргөлт (ε-NTU), регенерацын хувь, хамгийн хурдан бөөмийн барих хугацаа
            (давсны сорил), урсгал эргүүлэх хавхлага (FDV), даралтын зөрүү, уургийн бохирдол ба халуун усны удирдлага, CIP
   dryer  — тавиурт конвектив хатаагч: психрометр (ASHRAE, УБ-ын 86 кПа), холих–халаах–адиабат хатаах, рециркуляц, тавиурын NTU,
            тогтмол ба буурах хурдны үе, хувийн эрчим хүч (кЖ/кг ус), дулааны АҮК, гарах агаарын RH, сэнсний чадал
   pack   — VFFS машин: эрүүний T–хугацаа–даралт → давхаргын завсрын T (erf), битүүмжлэлийн цонх, халуун наалдац (hot tack), ASTM F88 бат бэх,
            ASTM F2096 алдагдал, трапец татлагын мөчлөг → уут/мин
   auto   — савлах дамжлагын PLC: PackML (ISA-TR88.00.02) төлөвийн машин, SFC алхам ба хяналтын таймер, дебаунс, түгжрэлийн таймер, анхны дохиолол,
            яаралтай зогсолт (ISO 13850), хаалганы түгжээ (ISO 14119), гэмтэл оруулах, цагийн диаграмм
   diag   — хатаагчийн сэнсний холхивчийн чичиргээ: FFT тохиргоо (F_max, мөр, цонх, дундажлал, хуурмаг давтамжийн шүүлтүүр), мэдрэгч суулгах
            аргын резонанс, холхивчийн каталог → BPFO/BPFI/BSF/FTF, ISO 20816-3 бүс, P–F хандлага, онош
   line   — ундаа савлах шугам (DIN 8743/8782): V-график, хуримтлуурын буфер (с), MTBF/MTTR-тэй урсгалын дискрет загвар, дүүргэгчийн үр ашиг,
            хоосорсон/хаагдсан хувь, идэвхтэй үеийн аргаар саад машин, буферын шүүрдэлт
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм (машиныг масштабтай загвараар), тооцоо SI ба мэргэжлийн нэгжээр. Тоон коэффициентүүд —
   сургалтын утга (тодорхой үйлдвэрлэгчийн паспорт биш). Кадр бүрд геометр, материал үүсгэхгүй; канвасыг өөрчлөгдсөн үед ≤ 10 Гц;
   санамсаргүй тоо — зөвхөн seed-тэй mulberry32 (snap()/load()-д хадгална). */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180, GW = 9.81;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const num = (v, a, b, d) => { const x = +v; return Number.isFinite(x) ? clamp(x, a, b) : d; };
const oneOf = (v, list, d) => list.includes(v) ? v : d;
const sm = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.55, metalness: o.m ?? 0 });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; return m;
};
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
const gate = (hz = 8) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
// seed-тэй санамсаргүй тоо (mulberry32) — хамтрагчид ижил өгөгдөл харна; f.g() — стандарт хэвийн
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  return f;
}
const newSeed = () => ((Math.random() * 2 ** 31) >>> 0) || 7;
const isLow = () => innerWidth < 760 || (navigator.deviceMemory || 8) < 4;
// алдааны функц (Abramowitz–Stegun 7.1.26, |ε| < 1.5·10⁻⁷)
function erf(x) { const s = x < 0 ? -1 : 1; x = Math.abs(x); const t = 1 / (1 + 0.3275911 * x); return s * (1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x)); }
// радикс-2 FFT (in-place, re/im — урт нь 2-ын зэрэг)
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let len = 2; len <= n; len <<= 1) {
    const h = len >> 1, a = -TAU / len;
    for (let k = 0; k < h; k++) { const cr = Math.cos(a * k), ci = Math.sin(a * k);
      for (let i = k; i < n; i += len) { const v = i + h, xr = re[v] * cr - im[v] * ci, xi = re[v] * ci + im[v] * cr; re[v] = re[i] - xr; im[v] = im[i] - xi; re[i] += xr; im[i] += xi; } }
  }
}

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; if (o.halo) { c.strokeStyle = o.halo; c.lineWidth = o.hw || 4; c.lineJoin = "round"; c.strokeText(s, x, y); } c.fillStyle = o.c || "#0f172a"; if (o.mw) c.fillText(s, x, y, o.mw); else c.fillText(s, x, y); }
// mplot — дэлгэцийн жижиг график: {xr, yr, xs, ys, xf, yf, xl, yl, ser:[{p:[[x,y],…], c, w, dash, dot}], bg}
function mplot(c, x, y, w, h, o) {
  const [xa, xb] = o.xr, [ya, yb] = o.yr, PX = (v) => x + (v - xa) / ((xb - xa) || 1) * w, PY = (v) => y + h - (v - ya) / ((yb - ya) || 1) * h;
  c.save(); c.fillStyle = o.bg || "#0b1324"; c.fillRect(x, y, w, h); c.strokeStyle = "rgba(148,163,184,.22)"; c.lineWidth = 1; c.font = F(16, 600); c.fillStyle = "#94a3b8";
  if (o.xs) for (let i = Math.ceil(xa / o.xs - 1e-9); i * o.xs <= xb + 1e-9; i++) { const v = i * o.xs, px = PX(v); c.beginPath(); c.moveTo(px, y); c.lineTo(px, y + h); c.stroke(); c.textAlign = "center"; c.textBaseline = "top"; c.fillText(o.xf ? o.xf(v) : nf(v), px, y + h + 3); }
  if (o.ys) for (let i = Math.ceil(ya / o.ys - 1e-9); i * o.ys <= yb + 1e-9; i++) { const v = i * o.ys, py = PY(v); c.beginPath(); c.moveTo(x, py); c.lineTo(x + w, py); c.stroke(); c.textAlign = "right"; c.textBaseline = "middle"; c.fillText(o.yf ? o.yf(v) : nf(v), x - 5, py); }
  c.strokeStyle = "#475569"; c.strokeRect(x, y, w, h);
  if (o.xl) txt(c, o.xl, x + w, y + h + 24, { a: "right", b: "top", f: F(16, 700), c: "#cbd5e1" });
  if (o.yl) txt(c, o.yl, x + 6, y + 6, { a: "left", b: "top", f: F(16, 700), c: "#cbd5e1" });
  c.beginPath(); c.rect(x, y, w, h); c.clip();
  for (const s of o.ser || []) { const p = s.p; if (!p || !p.length) continue; c.strokeStyle = s.c || "#38bdf8"; c.lineWidth = s.w || 2.5; c.setLineDash(s.dash || []);
    c.beginPath(); for (let i = 0; i < p.length; i++) { const qx = PX(p[i][0]), qy = PY(p[i][1]); i ? c.lineTo(qx, qy) : c.moveTo(qx, qy); } if (!s.dot || p.length > 1) c.stroke(); c.setLineDash([]);
    if (s.dot) { c.fillStyle = s.c || "#38bdf8"; for (const q of p) { c.beginPath(); c.arc(PX(q[0]), PY(q[1]), s.dot, 0, TAU); c.fill(); } } }
  c.restore(); return { PX, PY };
}

/* ---------- 3D туслах ---------- */
const _m4 = T ? new T.Matrix4() : null, _v = T ? new T.Vector3() : null, _q = T ? new T.Quaternion() : null, _s = T ? new T.Vector3() : null, _e = T ? new T.Euler() : null, _c = T ? new T.Color() : null;
function imesh(X, geo, mt, n, parent) { const m = new T.InstancedMesh(geo, mt, n); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; (parent || X.g).add(m); return m; }
function put(im, i, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) { _e.set(rx, ry, rz); _q.setFromEuler(_e); _m4.compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz)); im.setMatrixAt(i, _m4); }
function hide(im, i) { _m4.makeScale(0, 0, 0); im.setMatrixAt(i, _m4); }
// hc — x тэнхлэгийн дагуух цилиндр (x0-оос x0 + len хүртэл; x0 өгөхгүй бол төвтэй)
function hc(X, r1, r2, len, c, o = {}, x0) { const m = X.cyl(r1, r2, len, c, o); m.rotation.z = -Math.PI / 2; m.position.x = x0 ?? -len / 2; return m; }
// тор (тэнхлэг нь z) — X.mat-аар
function ring(X, R, r, c, o) { return new T.Mesh(new T.TorusGeometry(R, r, 10, 40), typeof c === "string" ? X.mat(c, o || {}) : c); }
// урьдчилан хуваарилсан буфертэй шугам: set([[x,y,z],…])
function pline(X, n, hex, o = {}) {
  const g = new T.BufferGeometry(), a = new Float32Array(n * 3); g.setAttribute("position", new T.BufferAttribute(a, 3)); g.setDrawRange(0, 0);
  const ln = new T.Line(g, new T.LineBasicMaterial({ color: X.col(hex), transparent: o.op != null, opacity: o.op ?? 1, toneMapped: false })); ln.frustumCulled = false; ln.renderOrder = 2; (o.parent || X.g).add(ln);
  return { ln, a, set(pts) { const m = Math.min(n, pts.length); for (let i = 0; i < m; i++) { a[i * 3] = pts[i][0]; a[i * 3 + 1] = pts[i][1]; a[i * 3 + 2] = pts[i][2]; } g.attributes.position.needsUpdate = true; g.setDrawRange(0, m); } };
}
// бөөмс (Points, vertex color): {p, a, c, upd()}
function dots(X, n, size, o = {}) {
  const g = new T.BufferGeometry(), a = new Float32Array(n * 3), c = new Float32Array(n * 3); g.setAttribute("position", new T.BufferAttribute(a, 3)); g.setAttribute("color", new T.BufferAttribute(c, 3));
  const p = new T.Points(g, new T.PointsMaterial({ size, vertexColors: true, transparent: true, opacity: o.op ?? 0.95, depthWrite: false })); p.frustumCulled = false; p.renderOrder = 3; (o.parent || X.g).add(p);
  return { p, a, c, n, upd() { g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true; } };
}
// тулгууртай дэлгэц: {g, scr}
function panel(X, w, h, y0, o = {}) {
  const g = new T.Group(), scr = X.screen(w, h, { px: o.px || 768, bg: o.bg || "#0b1220" });
  const back = X.rbox(w + 0.16, h + 0.16, 0.08, 0.03, "#1f2937", { r: 0.5 }); back.position.set(0, y0 - 0.08, -0.05); g.add(back);
  scr.mesh.position.set(0, y0 + h / 2, 0); g.add(scr.mesh);
  if (y0 > 0.05) { const leg = X.cyl(0.05, 0.06, y0, "#475569", { m: 0.5 }); leg.position.z = -0.06; g.add(leg); const ft = X.box(Math.min(1.2, w * 0.5), 0.04, 0.5, "#334155"); ft.position.z = -0.06; g.add(ft); }
  return { g, scr };
}
// өнгөний шатлал: pal(X, ["#..",…]) → (t ∈ [0,1]) → THREE.Color (дахин ашиглагдана)
function pal(X, stops, n = 48) {
  const cs = stops.map((h) => X.col(h)), out = [];
  for (let i = 0; i < n; i++) { const t = i / (n - 1) * (cs.length - 1), k = Math.min(cs.length - 2, Math.floor(t)); out.push(cs[k].clone().lerp(cs[k + 1], t - k)); }
  return (t) => out[clamp(Math.round(fin(t) * (n - 1)), 0, n - 1)];
}
const HEAT = ["#1e3a8a", "#0ea5e9", "#22c55e", "#facc15", "#ef4444"];
const SS = { r: 0.26, m: 0.85 }, STEEL = "#c9d1da";

const M = {};

/* ======================= struct — ариун цэврийн төвөөс зугтах насос: засвар, EHEDG, хөтлөгч ======================= */
M.struct = (X) => {
  const P = X.p, AY = 1.75, NP = 8, TQ0 = 60;
  const PN = ["Урд тагны хавчаар (clamp)", "Урд таг, оролтын хошуу", "Сэнсний малгай самар", "Нээлттэй сэнс (AISI 316L)", "Эргэх битүүмжлэлийн цагираг", "Эзэлхүүн их бие (volute)", "Суурин цагираг, O-цагираг", "Арын хавтан"];
  const PX = [-0.84, -0.86, -0.64, -0.5, -0.3, -0.5, -0.23, -0.15], PR = [0.93, 0.86, 0.16, 0.62, 0.26, 0.86, 0.3, 0.88];
  // суурь, хөдөлгүүр, жийргэвч
  X.add(X.rbox(6.6, 0.14, 2.0, 0.05, "#aab4bf", SS), 1.1, 0.36, 0);
  for (const [x, z] of [[-1.9, -0.75], [-1.9, 0.75], [4.1, -0.75], [4.1, 0.75]]) X.add(X.cyl(0.07, 0.1, 0.36, "#94a3b8", SS), x, 0, z);
  for (const x of [1.6, 3.7]) X.add(X.box(0.4, 0.34, 1.4, "#9aa5b1", SS), x, 0.5, 0);
  X.add(X.box(0.5, 0.63, 0.7, "#9aa5b1", SS), 0.45, 0.5, 0);
  const fix = new T.Group(); fix.position.y = AY; X.g.add(fix);
  fix.add(hc(X, 0.56, 0.62, 0.9, "#e2e8f0", SS, 0.06));
  fix.add(hc(X, 0.93, 0.93, 3.2, "#dde3ea", { r: 0.3, m: 0.75 }, 0.96));
  fix.add(hc(X, 0.93, 0.78, 0.4, "#cbd5e1", SS, 4.16));
  const tb = X.box(0.8, 0.36, 0.62, "#cbd5e1", SS); tb.position.set(2.5, 0.88, 0); fix.add(tb);
  fix.add(hc(X, 0.085, 0.085, 1.5, "#d6dde5", SS, -0.62));
  // эд ангиуд (угсарсан байрлалд, x тэнхлэг — насосны гол)
  const parts = [];
  for (let i = 0; i < NP; i++) { const g = new T.Group(); g.position.set(PX[i], AY, 0); X.g.add(g); parts.push(g); }
  { const t = ring(X, 0.86, 0.07, "#b8c2cc", SS); t.rotation.y = Math.PI / 2; parts[0].add(t); const kn = X.cyl(0.06, 0.06, 0.42, "#64748b", SS); kn.position.y = 0.86; parts[0].add(kn); }
  { parts[1].add(hc(X, 0.84, 0.84, 0.1, STEEL, SS)); parts[1].add(hc(X, 0.24, 0.24, 0.9, STEEL, SS, -0.95)); const f = ring(X, 0.27, 0.045, STEEL, SS); f.rotation.y = Math.PI / 2; f.position.x = -0.95; parts[1].add(f); }
  { const n = X.sphere(0.13, STEEL, SS); n.scale.set(1.2, 1, 1); parts[2].add(n); }
  const imp = new T.Group(); parts[3].add(imp); imp.add(hc(X, 0.17, 0.2, 0.32, STEEL, SS));
  for (let j = 0; j < 4; j++) { const pv = new T.Group(); pv.rotation.x = j * Math.PI / 2; const vn = X.box(0.3, 0.46, 0.07, STEEL, SS); vn.position.y = 0.15; vn.rotation.x = 0.25; pv.add(vn); imp.add(pv); }
  parts[4].add(hc(X, 0.24, 0.24, 0.08, "#1f2937", { r: 0.5 }));
  { parts[5].add(hc(X, 0.84, 0.84, 0.62, STEEL, { r: 0.26, m: 0.85, open: true, side: 2, seg: 40 })); const nz = X.cyl(0.22, 0.22, 0.85, STEEL, SS); nz.position.set(0, 0.6, 0.5); parts[5].add(nz); }
  { parts[6].add(hc(X, 0.28, 0.28, 0.06, "#9ca3af", { r: 0.35, m: 0.4 })); const o = ring(X, 0.29, 0.03, "#111827", { r: 0.7 }); o.rotation.y = Math.PI / 2; parts[6].add(o); }
  parts[7].add(hc(X, 0.88, 0.88, 0.08, STEEL, SS));
  parts.forEach((g, i) => X.tag(g, PN[i] + " — дарж салгах/угсрах", () => tryPick(i)));
  // гаргалгааны хоолой, манометрийн салаа (үхмэл бүс)
  const pip = new T.Group(); pip.position.set(-0.5, AY + 1.45, 0.5); X.g.add(pip);
  pip.add(X.sphere(0.25, STEEL, SS)); pip.add(hc(X, 0.22, 0.22, 4.6, STEEL, SS, -4.6));
  const stubM = own(X, STEEL, SS), stub = X.cyl(0.12, 0.12, 1, stubM); stub.position.set(-2.4, 0.15, 0); pip.add(stub);
  const gauge = X.cyl(0.32, 0.32, 0.12, "#f1f5f9", { r: 0.4 }); gauge.rotation.x = Math.PI / 2; pip.add(gauge);
  X.add(X.rbox(10.2, 0.1, 1.6, 0.05, "#5b6675", { r: 0.6 }), -1.4, 0, 2.4);
  X.label("Ариун цэврийн насос", [-0.5, AY + 1.0, -1.0]); X.label("Хөдөлгүүр (IEC 60034)", [2.6, AY + 1.35, 0]); X.label("Манометрийн салаа", [-2.9, AY + 2.6, 0.5]); X.label("Эд ангийн тавиур", [-1.4, 0.25, 3.3]);
  const pn = panel(X, 3.0, 1.9, 0.55, { px: 768 }); X.add(pn.g, -5.6, 0, -2.0, 0.35);

  // загвар: насосны муруй, системийн муруй, CIP
  const H0 = 38, KP = 0.0155, QB = 24, EMX = 0.62, RHO = 1000;
  const IEC = [0.37, 0.55, 0.75, 1.1, 1.5, 2.2, 3, 4, 5.5, 7.5, 11, 15, 18.5, 22];
  const motorFor = (kw) => IEC.find((p) => p >= kw * 1.15) || IEC[IEC.length - 1];
  const dnv = () => +P.dn || 50, ksys = () => 0.012 * Math.pow(50 / dnv(), 5);
  function opPoint() {
    const s = (+P.n || 2900) / 2900, hs = +P.hs || 0, K = ksys(), d = H0 * s * s - hs, Q = d > 0 ? Math.sqrt(d / (KP + K)) : 0, H = hs + K * Q * Q;
    const eta = clamp(EMX * (1 - Math.pow((Q / s - QB) / QB, 2)), 0.08, EMX), Pw = RHO * GW * Q / 3600 * H / eta;
    const D = dnv() / 1000 * 0.95, v = Q / 3600 / (Math.PI * D * D / 4), Re = 975 * v * D / 0.38e-3, f = 0.316 * Math.pow(Math.max(Re, 1), -0.25), tau = f / 8 * 975 * v * v;
    return { s, Q, H, eta, Pw, v, Re, tau };
  }
  // эластомерын тэсвэр: 2 — тохиромжтой, 1 — хязгаартай, 0 — тохирохгүй (сургалтын хялбаршуулсан хүснэгт)
  const COMP = { epdm: { cream: 0, juice: 2, cip: 2 }, fkm: { cream: 2, juice: 2, cip: 1 }, nbr: { cream: 2, juice: 2, cip: 0 } };
  const EN = { epdm: "EPDM", fkm: "FKM", nbr: "NBR" };
  const comp = () => { const e = COMP[P.elast] || COMP.epdm, pr = P.prod === "juice" ? "juice" : "cream"; return Math.min(e[pr], e.cip); };
  function doAudit() {
    const ra = +P.ra || 1.6, ld = +P.ld, sl = +P.slope, ce = comp();
    const it = [["Гадаргуу Ra", `${nf(ra, 1)} мкм`, "≤ 0.8 мкм", ra <= 0.8 ? 2 : ra <= 1.6 ? 1 : 0],
      ["Үхмэл салаа L/D", nf(ld, 2), "≤ 1 (EHEDG), ≤ 2 (3-A)", ld <= 1 ? 2 : ld <= 2 ? 1 : 0],
      ["Хоолойн налуу", `${nf(sl, 2)} %`, "≥ 1 % (өөрөө хоосрох)", sl >= 1 ? 2 : sl >= 0.5 ? 1 : 0],
      ["Эластомер", `${EN[P.elast] || "EPDM"} · ${P.prod === "juice" ? "шүүс" : "цөцгий"} + NaOH 80 °C`, "бүтээгдэхүүн ба CIP-д тэсвэртэй", ce],
      ["Гагнуур", P.weld ? "орбитал, дотор өнгөлсөн" : "гар, дотор өнгөлөөгүй", "ан цав, нүх сүвгүй (EHEDG Doc 35)", P.weld ? 2 : 0]];
    return { it, sc: it.reduce((a, r) => a + r[3], 0) / (it.length * 2) * 100 };
  }
  function inspect() {
    const r = rng(seed ^ 0x51a7), f = [];
    if (comp() === 0) f.push({ k: "or", s: "O-цагираг хавдсан", t: "O-цагираг хавдаж хатуурсан — эластомер бүтээгдэхүүн/CIP-д тохироогүй" });
    else if (r() < 0.5) f.push({ k: "or", s: "O-цагираг хэв алдсан", t: "O-цагираг хавтайрч хэв алдсан (хөгшрөлт)" });
    if (r() < 0.45) f.push({ k: "seal", s: "битүүмжлэл зураастай", t: "Битүүмжлэлийн гадаргуу зураастай — хуурай ажилласан, солино" });
    if (r() < 0.35) f.push({ k: "imp", s: "ир элэгдсэн", t: `Сэнсний ирний ирмэг ${nf(0.2 + r() * 0.5, 2)} мм элэгдсэн — хэмжээнд байна` });
    if (!f.length) f.push({ k: "ok", s: "гэмтэлгүй", t: "Гэмтэлгүй — O-цагирагийг журмын дагуу солино" });
    return f;
  }

  let seed = 1, loto = false, k = 0, phase = "dis", insp = null, errs = 0, viol = 0, tqRec = null, run = false, audit = null, duty = null, ang = 0;
  const mv = [];
  const away = (i) => [-5.9 + i * 1.3, 0.1 + PR[i], 2.4];
  function place(i, f) { const b = away(i), g = parts[i]; g.position.set(lerp(PX[i], b[0], f), lerp(AY, b[1], f) + Math.sin(Math.PI * f) * 1.2, lerp(0, b[2], f)); }
  function snapParts() { mv.length = 0; for (let i = 0; i < NP; i++) place(i, i < k ? 1 : 0); }
  function setVis() {
    const ld = +P.ld || 0, h = Math.max(0.1, ld * 0.44); stub.scale.y = h; gauge.position.set(-2.4, 0.15 + h + 0.3, -0.06);
    stubM.color.copy(X.col(ld > 2 ? "#ef4444" : ld > 1 ? "#f59e0b" : STEEL)); pip.rotation.z = Math.atan((+P.slope || 0) / 100) * 6;
  }
  function draw() {
    const o = opPoint();
    pn.scr.set((c, W, H) => {
      txt(c, "ЗАСВАРЫН КАРТ · CIP насос P-101", 24, 34, { f: F(30, 800), c: "#e2e8f0", mw: W - 48 });
      txt(c, loto ? "LOTO: ТҮГЖСЭН, ТЭГ ЭНЕРГИ ШАЛГАСАН" : "LOTO: ТҮГЖЭЭГҮЙ", 24, 82, { f: F(28, 800), c: loto ? "#4ade80" : "#f87171", mw: W - 48 });
      const ph = phase === "dis" ? `Задлах: ${k}/${NP}` : phase === "asm" ? `Угсрах: ${NP - k}/${NP}` : "Угсарсан, бэлэн";
      txt(c, ph + (run ? " · АЖИЛЛАЖ БАЙНА" : ""), 24, 128, { f: F(28, 700), c: "#93c5fd" });
      const nx = phase === "dis" ? (k < NP ? PN[k] : "эд ангийг шалгах") : phase === "asm" ? (k > 0 ? PN[k - 1] : "—") : "—";
      txt(c, "Дараагийн: " + nx, 24, 172, { f: F(26, 600), c: "#e2e8f0", mw: W - 48 });
      txt(c, `Дарааллын алдаа: ${errs}   Зөрчил: ${viol}`, 24, 216, { f: F(26, 600), c: errs + viol ? "#fbbf24" : "#cbd5e1" });
      txt(c, `Самрын момент: ${TQ0} Н·м ± 10 %${tqRec ? ` · чангалсан ${tqRec.v}` : ""}`, 24, 260, { f: F(24, 600), c: "#cbd5e1", mw: W - 48 });
      if (insp) txt(c, "Үзлэг: " + insp.map((f) => f.s).join(", "), 24, 304, { f: F(22, 600), c: "#fca5a5", mw: W - 48 });
      txt(c, `Q ${nf(o.Q, 1)} м³/ц · H ${nf(o.H, 1)} м · ${nf(o.Pw / 1000, 2)} кВт · v ${nf(o.v, 2)} м/с`, 24, H - 30, { f: F(24, 700), c: "#a7f3d0", mw: W - 48 });
    });
  }
  function chart() {
    const o = opPoint(), K = ksys(), hs = +P.hs || 0, qm = Math.sqrt(H0 * o.s * o.s / KP), pp = [], sp = [];
    for (let i = 0; i <= 30; i++) { const q = qm * i / 30; pp.push([q, Math.max(0, H0 * o.s * o.s - KP * q * q)]); const h = hs + K * q * q; if (h <= 60) sp.push([q, h]); }
    X.plotSet(0, pp); X.plotSet(1, sp); X.plotSet(2, [[o.Q, o.H]]);
  }
  function summary() {
    const s = [`<b>Засвар:</b> дарааллын алдаа ${errs}, аюулгүй ажиллагааны зөрчил ${viol}${tqRec ? `, самрын момент ${tqRec.v} Н·м ${tqRec.ok ? "(хүлцэлд)" : "(хүлцлээс гадуур!)"}` : ""}.`];
    if (audit) s.push(`<b>EHEDG/3-A үнэлгээ ${nf(audit.sc, 0)} %</b> — ${audit.sc >= 90 ? "ариун цэврийн шаардлага хангана" : audit.sc >= 60 ? "засах зүйлтэй" : "хангахгүй, дахин зохион бүтээнэ"}.`);
    if (duty) { const kw = duty.Pw / 1000; s.push(`<b>Ажлын цэг:</b> Q = ${nf(duty.Q, 1)} м³/ц, H = ${nf(duty.H, 1)} м, η = ${nf(duty.eta * 100, 0)} %, P = ${nf(kw, 2)} кВт → IEC ${motorFor(kw)} кВт хөдөлгүүр. CIP: v = ${nf(duty.v, 2)} м/с, τ<sub>w</sub> = ${nf(duty.tau, 1)} Па — ${duty.v >= 1.5 && duty.tau >= 3 ? "цэвэрлэх хурд хангалттай" : "хурд хүрэлцэхгүй, эргэлтийг нэмэх эсвэл DN-ийг багасгана"}.`); }
    const score = Math.max(0, 100 - errs * 8 - viol * 20 - (tqRec && !tqRec.ok ? 10 : 0)) * 0.5 + (audit ? audit.sc * 0.3 : 0) + (duty && duty.v >= 1.5 ? 20 : 0);
    s.push(`<b>Нийт оноо: ${nf(score, 0)} / 100</b>`); X.result(s.join(" "));
  }
  function anim(i, f0, f1) { mv.push({ i, f0, f1, t: 0 }); }
  function tryPick(i) {
    if (mv.length) return;
    if (phase === "done") { phase = "dis"; insp = null; }
    if (phase === "dis") {
      if (k >= NP) { X.note("Бүрэн задалсан — «Эд ангийг шалгах»"); return; }
      if (run || !loto) { viol++; X.note(run ? "Насос ажиллаж байна! Зогсоож, LOTO хийнэ" : "LOTO хийгээгүй — тэжээлийг таслаж цоожлоно", true); X.row(["Зөрчил", PN[i], run ? "ажиллаж байхад задлах оролдлого" : "LOTO-гүй задлах оролдлого", "ISO 14118", "аюултай"]); draw(); summary(); return; }
      if (i !== k) { errs++; X.note(`Дараалал буруу: эхлээд «${PN[k]}»`, true); draw(); return; }
      anim(i, 0, 1); k++; X.row(["Задлах", PN[i], `${k}/${NP}`, "урдаас нь дарааллаар", "✓"]); if (k === 1) X.step(1);
      if (k === NP) X.note("Бүрэн задаллаа — эд ангийг шалгана уу");
    } else if (phase === "asm") {
      if (k <= 0) return;
      if (i !== k - 1) { errs++; X.note(`Угсрах дараалал буруу: одоо «${PN[k - 1]}»`, true); draw(); return; }
      if (i === 6) { const bad = insp && insp.some((f) => f.k === "or") && !P.oring; if (bad) errs++; X.row(["Угсрах", PN[i], P.oring ? "шинэ O-цагираг" : "хуучин O-цагираг", "гэмтэлтэйг солих", bad ? "✗ гэмтэлтэйг суулгав" : "✓"]); }
      else if (i === 2) { const v = +P.tq || 0, ok = Math.abs(v - TQ0) <= TQ0 * 0.1; tqRec = { v, ok }; X.row(["Угсрах", PN[i], `${v} Н·м`, `${TQ0} Н·м ± 10 %`, ok ? "✓" : v < TQ0 ? "✗ сул — сэнс мултрах эрсдэл" : "✗ хэт чанга — резьба гэмтэнэ"]); if (!ok) X.note("Самрын момент хүлцлээс гадуур", true); }
      else X.row(["Угсрах", PN[i], `${NP - k + 1}/${NP}`, "урвуу дарааллаар", "✓"]);
      anim(i, 1, 0); k--;
      if (!k) { phase = "done"; X.step(3); X.note("Угсралт дууслаа. LOTO-г тайлж туршилтын ажиллуулалт хийнэ"); summary(); }
    }
    draw();
  }

  const I = {
    title: "Хүнсний ариун цэврийн төвөөс зугтах насос: задлах/угсрах, хөтлөгчийн тооцоо, EHEDG ариун цэврийн дизайн",
    goal: "CIP шугамын ариун цэврийн насосыг <b>LOTO</b>-гийн дараа зөв дарааллаар задалж, эд ангийг (битүүмжлэл, O-цагираг, сэнс) үзэж, урвуу дарааллаар угсарч самрыг заасан моментоор чангалах; насосны угсралтыг <b>EHEDG Doc 8 / 3-A 02-11</b>-ийн шалгах хуудсаар үнэлэх; <b>H–Q ба системийн муруйгаар</b> ажлын цэг, босоо голын чадал, IEC хөдөлгүүр, CIP-ийн хурдыг тооцох.",
    kit: ["Ариун цэврийн төвөөс зугтах насос (нээлттэй сэнс, механик битүүмжлэл)", "IEC 60034 асинхрон хөдөлгүүр, давтамж хувиргагч (VFD)", "LOTO цоож, шошго, хүчдэл шалгагч", "Моментын түлхүүр 20–110 Н·м", "Ra хэмжигч (профилометр), эндоскоп", "Шинэ O-цагираг (EPDM / FKM / NBR)"],
    theory: "<p><b>Ариун цэврийн дизайн</b> (EHEDG Doc 8, 3-A 02-11, ISO 14159): бүтээгдэхүүнд хүрэх гадаргуу Ra ≤ 0.8 мкм, ан цав ба үхмэл бүсгүй, өөрөө урсаж хоосрох (налуу ≥ 1 %), гагнуур дотор талдаа тэгш өнгөлсөн (EHEDG Doc 9, 35), AISI 316L, эластомер нь бүтээгдэхүүн (тос) ба CIP-ийн химид (NaOH 1–2 %, 80 °C; HNO₃) тэсвэртэй (EC 1935/2004). Салааны урт L/D ≤ 1 (EHEDG зөвлөмж), ≤ 2 (3-A). EPDM тосонд хавдана, NBR халуун шүлтэнд хатуурна (сургалтын хялбаршуулсан хүснэгт).</p>" +
      "<p><b>Насос ба систем:</b> H(Q, n) = H₀·(n/n₀)² − k·Q², H<sub>сис</sub> = H<sub>ст</sub> + K·Q², K ∝ 1/D⁵. Ижил төстэйн хууль: Q ∝ n, H ∝ n², P ∝ n³. Босоо голын чадал P = ρ·g·Q·H/η; хөдөлгүүрийг IEC-ийн стандарт эгнээнээс ≥ 15 % нөөцтэй сонгоно.</p>" +
      "<p><b>CIP:</b> хоолойд v ≥ 1.5 м/с, хананы шүргэх хүчдэл τ<sub>w</sub> = (f/8)·ρ·v², f = 0.316·Re<sup>−0.25</sup> (Блазиус), τ<sub>w</sub> ≥ 3 Па (сургалтын утга). <b>Засвар:</b> LOTO (ISO 14118) — зогсоох, тусгаарлах, цоожлох, тэг энергийг шалгах; сэнсний самрын момент 60 Н·м ± 10 % (сургалтын утга).</p>",
    safety: "Задлахын өмнө хөдөлгүүрийг зогсоож, тэжээлийг таслан цоож, шошго зүүж, тэг энергийг шалгана (LOTO); хоолойн даралтыг гаргаж, халуун CIP уусмал хөргөсөн эсэхийг шалгана; шүлт, хүчилтэй ажиллахад нүдний шил, химийн бээлий; сэнсний ирмэг хурц — зүсэгдэхээс хамгаалах бээлий; угсарсны дараа хамгаалалтыг буцааж суулгаж, LOTO-г зөвхөн суулгасан хүн тайлна.",
    steps: ["LOTO: тэжээлийг таслаж цоожлон тэг энергийг шалгана", "Урдаас нь дарааллаар салгана: хавчаар → таг → самар → сэнс → битүүмжлэл → их бие → суурин цагираг → арын хавтан", "Эд ангийг шалгаж (O-цагираг, битүүмжлэл, сэнс) солих шийдвэр гаргана", "Урвуу дарааллаар угсарч самрыг 60 Н·м-ээр чангална", "EHEDG/3-A шалгах хуудсаар ариун цэврийн дизайныг үнэлнэ", "Ажлын цэг, хөдөлгүүрийн чадал, CIP-ийн хурдыг тооцно"],
    params: [
      { k: "tq", n: "Сэнсний самрын чангалах момент", u: "Н·м", min: 20, max: 110, step: 5, v: 40 },
      { k: "oring", n: "Угсрахдаа O-цагирагийг шинээр солих", bool: true, v: false },
      { k: "ra", n: "Гадаргуугийн барзгар Ra", opts: [["0.4", "Ra 0.4 мкм (цахилгаан өнгөлгөө)"], ["0.8", "Ra 0.8 мкм"], ["1.6", "Ra 1.6 мкм"], ["3.2", "Ra 3.2 мкм (өнгөлөөгүй)"]], v: "1.6" },
      { k: "ld", n: "Манометрийн салааны урт L/D", min: 0.5, max: 4, step: 0.25, v: 2.5 },
      { k: "slope", n: "Хоолойн налуу", u: "%", min: 0, max: 3, step: 0.25, v: 0.5 },
      { k: "elast", n: "Битүүмжлэгчийн материал", opts: [["epdm", "EPDM"], ["fkm", "FKM (фторкаучук)"], ["nbr", "NBR (нитрил)"]], v: "epdm" },
      { k: "prod", n: "Бүтээгдэхүүн", opts: [["cream", "Цөцгий (тос 35 %, 45 °C)"], ["juice", "Жимсний шүүс (усан, хүчиллэг)"]], v: "cream" },
      { k: "weld", n: "Орбитал гагнуур, дотор тал өнгөлсөн", bool: true, v: false },
      { k: "dn", n: "Хоолойн нэрлэсэн диаметр", opts: [["25", "DN 25"], ["40", "DN 40"], ["50", "DN 50"], ["65", "DN 65"]], v: "50" },
      { k: "hs", n: "Статик өргөлт H_ст", u: "м", min: 2, max: 20, step: 1, v: 8 },
      { k: "n", n: "Хөдөлгүүрийн эргэлт (VFD)", u: "эрг/мин", min: 1450, max: 3500, step: 50, v: 2900 },
    ],
    actions: [{ k: "loto", n: "LOTO түгжих / тайлах", icon: "stop" }, { k: "next", n: "Дараагийн эд анги (салгах/угсрах)", pri: true, icon: "play" }, { k: "insp", n: "Эд ангийг шалгах", icon: "eye" },
      { k: "audit", n: "EHEDG шалгах хуудас", icon: "check" }, { k: "duty", n: "Ажлын цэг ба CIP тооцох", icon: "bolt" }, { k: "run", n: "Насос асаах / зогсоох", icon: "zap" }],
    chart: { x: "Q, м³/ц", y: "H, м", type: "line", series: [{ n: "Насос H(Q)", c: "#2563eb" }, { n: "Систем", c: "#e11d48" }, { n: "Ажлын цэг", c: "#16a34a" }], yr: [0, 60] },
    cols: ["Алхам", "Объект", "Утга", "Шаардлага", "Дүгнэлт"],
    view: { pos: [-2.4, 6.4, 10.4], target: [-1.0, 1.5, 0.6] },
    reset() { seed = newSeed(); loto = false; k = 0; phase = "dis"; insp = null; errs = 0; viol = 0; tqRec = null; run = false; audit = null; duty = null; snapParts(); setVis(); chart(); draw(); X.result(null); },
    onParam(key) { if (key === "ld" || key === "slope") setVis(); if (key === "n" || key === "hs" || key === "dn") chart(); draw(); },
    onAction(key) {
      if (key === "loto") {
        if (run) { X.note("Эхлээд насосыг зогсооно", true); return; }
        if (loto && k > 0) { viol++; X.note("Эд анги салгаатай байхад LOTO-г тайлахгүй!", true); X.row(["Зөрчил", "LOTO", "задгай үед тайлах оролдлого", "угсарсны дараа", "аюултай"]); draw(); return; }
        loto = !loto; X.row(["LOTO", "Хөдөлгүүр M-101", loto ? "таслав, цоожлов, шошголов" : "тайлав", loto ? "тэг энерги шалгасан" : "угсралт дууссан", "✓"]); if (loto) X.step(0);
      } else if (key === "next") { if (phase === "asm") tryPick(k - 1); else if (phase === "done") tryPick(0); else tryPick(Math.min(k, NP - 1)); return; }
      else if (key === "insp") {
        if (k < NP) { X.note("Бүрэн задалсны дараа шалгана"); return; }
        insp = inspect(); for (const f of insp) X.row(["Үзлэг", f.k === "or" ? "O-цагираг" : f.k === "seal" ? "Механик битүүмжлэл" : f.k === "imp" ? "Сэнс" : "Бүх эд анги", f.t, f.k === "or" ? "солино" : "—", f.k === "ok" || f.k === "imp" ? "✓" : "солих"]);
        phase = "asm"; X.step(2); X.note("Үзлэг дууслаа — урвуу дарааллаар угсарна уу");
      } else if (key === "audit") { audit = doAudit(); for (const r of audit.it) X.row(["EHEDG", r[0], r[1], r[2], r[3] === 2 ? "✓" : r[3] === 1 ? "анхааруулга" : "✗"]); X.step(4); summary(); }
      else if (key === "duty") {
        duty = opPoint(); const kw = duty.Pw / 1000;
        X.row(["Ажлын цэг", `n ${+P.n} эрг/мин, DN ${dnv()}`, `Q ${nf(duty.Q, 1)} м³/ц, H ${nf(duty.H, 1)} м, η ${nf(duty.eta * 100, 0)} %`, `P ${nf(kw, 2)} кВт`, `IEC ${motorFor(kw)} кВт`]);
        X.row(["CIP", `DN ${dnv()}`, `v ${nf(duty.v, 2)} м/с, τ ${nf(duty.tau, 1)} Па`, "≥ 1.5 м/с, ≥ 3 Па", duty.v >= 1.5 && duty.tau >= 3 ? "✓" : "✗"]);
        X.step(5); chart(); summary();
      } else if (key === "run") {
        if (!run && (loto || k > 0)) { X.note(k > 0 ? "Насос задгай байна" : "LOTO тайлаагүй байна", true); return; }
        run = !run; if (run) X.note("Насос ажиллаж байна");
      }
      draw();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      for (let j = mv.length - 1; j >= 0; j--) { const m = mv[j]; m.t = Math.min(1, m.t + dt / 0.75); place(m.i, lerp(m.f0, m.f1, sm(m.t))); if (m.t >= 1) { mv[j] = mv[mv.length - 1]; mv.pop(); } }
      if (run) { ang = (ang + (+P.n || 2900) / 60 * TAU * 0.05 * dt) % TAU; imp.rotation.x = ang; }
    },
    read() { const o = opPoint(); return [["LOTO", loto ? "түгжсэн" : "түгжээгүй"], ["Салгасан эд анги", `${k}/${NP}`], ["Дарааллын алдаа / зөрчил", `${errs} / ${viol}`], ["Ажлын цэг Q", nf(o.Q, 1), "м³/ц"], ["Ажлын цэг H", nf(o.H, 1), "м"], ["Босоо голын чадал", nf(o.Pw / 1000, 2), "кВт"], ["Хоолой дахь хурд", nf(o.v, 2), "м/с"]]; },
    busy: () => mv.length > 0,
    snap: () => ({ seed, loto, k, ph: phase, insp: !!insp, errs, viol, tq: tqRec ? tqRec.v : null, run, au: !!audit, du: !!duty }),
    load(s) {
      if (!s) return; seed = (+s.seed >>> 0) || seed; loto = !!s.loto; k = clamp(+s.k | 0, 0, NP); phase = oneOf(s.ph, ["dis", "asm", "done"], "dis");
      insp = s.insp ? inspect() : null; errs = num(s.errs, 0, 999, 0); viol = num(s.viol, 0, 999, 0);
      tqRec = s.tq != null && Number.isFinite(+s.tq) ? { v: num(s.tq, 0, 200, 0), ok: Math.abs(num(s.tq, 0, 200, 0) - TQ0) <= TQ0 * 0.1 } : null;
      run = !!s.run && !loto && k === 0; audit = s.au ? doAudit() : null; duty = s.du ? opPoint() : null; snapParts(); setVis(); chart(); draw();
    },
    dispose() {},
  };
  return I;
};

/* ======================= proc — дисктэй сепаратор ба хоёр шатлалт гомогенизатор ======================= */
M.proc = (X) => {
  const P = X.p, SX = -3.4, HX = 3.0, low = isLow();
  // --- сепаратор: хүрээ, тунгалаг бөмбөр, конус дискний багц, гаралтууд ---
  X.add(X.cyl(1.05, 1.25, 1.5, "#475569", { r: 0.5, m: 0.3 }), SX, 0, 0);
  const bowl = new T.Group(); bowl.position.set(SX, 1.5, 0); X.g.add(bowl);
  bowl.add(X.lathe([[0.15, 0], [0.75, 0.15], [1.05, 0.55], [1.05, 0.95], [0.8, 1.45], [0.35, 1.75], [0.2, 1.85]], own(X, STEEL, { r: 0.25, m: 0.8, op: 0.32, side: true }), { seg: 40 }));
  const ND = 20, discs = imesh(X, new T.CylinderGeometry(0.28, 0.86, 0.3, 32, 1, true), own(X, "#d7dee6", { r: 0.3, m: 0.85, side: true }), ND, bowl);
  for (let i = 0; i < ND; i++) put(discs, i, 0, 0.42 + i * 0.045, 0); discs.instanceMatrix.needsUpdate = true;
  X.add(X.cyl(0.42, 0.55, 0.4, "#94a3b8", SS), SX, 3.4, 0);
  X.add(X.cyl(0.11, 0.11, 1.2, STEEL, SS), SX, 3.8, 0);
  X.add(X.tube([[SX + 0.4, 3.6, 0.1], [SX - 0.6, 3.6, 0.9], [SX - 1.2, 2.2, 1.8], [SX - 1.2, 1.3, 1.8]], 0.09, STEEL, { r: 0.3, m: 0.8 }));
  X.add(X.tube([[SX + 0.4, 3.75, 0.1], [SX + 0.9, 3.75, 0.9], [SX + 1.2, 2.2, 1.8], [SX + 1.2, 1.3, 1.8]], 0.06, "#fcd34d", { r: 0.3, m: 0.4 }));
  const cans = [SX - 1.2, SX + 1.2].map((x, i) => { X.add(X.cyl(0.5, 0.5, 1.1, STEEL, { r: 0.3, m: 0.8, open: true, side: 2 }), x, 0, 1.8); const lq = X.cyl(0.47, 0.47, 1, i ? "#fde68a" : "#e0f2fe", { r: 0.4 }); X.add(lq, x, 0.02, 1.8); lq.scale.y = 0.05; return lq; });
  X.label("Тосгүй сүү", [SX - 1.2, 1.4, 2.4]); X.label("Цөцгий", [SX + 1.2, 1.4, 2.4]); X.label("Дисктэй сепаратор", [SX, 4.4, 0]);
  // бөмбөлгийн урсгал (тос дотогш-дээш, тосгүй сүү гадагш-доош)
  const NPt = low ? 160 : 320, pd = dots(X, NPt, 0.07, { parent: bowl }), pu = new Float32Array(NPt), pth = new Float32Array(NPt), ply = new Float32Array(NPt);
  { const r0 = rng(99), cf = X.col("#facc15"), cs = X.col("#e0f2fe"); for (let i = 0; i < NPt; i++) { pu[i] = r0(); pth[i] = r0() * TAU; ply[i] = 0.44 + ((r0() * (ND - 1)) | 0) * 0.045 + 0.02; const c = i % 3 === 0 ? cf : cs; pd.c[i * 3] = c.r; pd.c[i * 3 + 1] = c.g; pd.c[i * 3 + 2] = c.b; } }
  // --- гомогенизатор: тахир голын хайрцаг, 3 плунжер, хоёр шатны хавхлага, манометр ---
  X.add(X.rbox(2.6, 1.3, 1.6, 0.08, "#334155", { r: 0.5 }), HX, 0, -0.3);
  X.add(X.rbox(0.45, 1.1, 1.5, 0.06, "#1e293b", { r: 0.5 }), HX + 1.55, 0.1, -0.3);
  X.add(X.rbox(2.2, 0.85, 0.55, 0.05, STEEL, SS), HX, 0.35, 0.78);
  const plg = [-0.6, 0, 0.6].map((dx) => { const p = X.cyl(0.09, 0.09, 0.55, "#e5e7eb", { r: 0.2, m: 0.9 }); p.rotation.x = Math.PI / 2; X.add(p, HX + dx, 0.78, 0.2); return p; });
  X.add(X.rbox(0.95, 0.5, 0.5, 0.05, STEEL, SS), HX, 1.2, 0.78);
  const act = [-0.25, 0.25].map((dx) => { const a = X.cyl(0.13, 0.13, 0.6, "#1d4ed8", { r: 0.4, m: 0.3 }); X.add(a, HX + dx, 1.7, 0.78); return a; });
  const gs = [-0.45, 0.45].map((dx) => { const s = X.screen(0.62, 0.62, { px: 256, bg: "#e2e8f0" }); s.mesh.position.set(HX + dx, 2.75, 0.9); X.g.add(s.mesh); X.add(X.cyl(0.03, 0.03, 0.42, "#64748b"), HX + dx, 2.0, 0.85); return s; });
  X.add(X.tube([[HX + 0.5, 1.45, 0.78], [HX + 1.3, 1.45, 1.2], [HX + 1.8, 0.9, 1.6]], 0.07, STEEL, { r: 0.3, m: 0.8 }));
  X.label("Гомогенизатор (2 шат)", [HX, 3.4, 0.6]); X.label("1-р шат", [HX - 0.45, 3.2, 0.95]); X.label("2-р шат", [HX + 0.45, 3.2, 0.95]);
  const pn = panel(X, 3.3, 2.0, 0.55, { px: 768 }); X.add(pn.g, 0, 0, -2.2);
  const ov = X.overlay({ title: "Микроскоп ×1000", w: 260, h: 260, round: true, hidden: true });

  // --- загвар ---
  const R1 = 0.05, R2 = 0.16, TH = 50 * D2R;
  const rhoS = (t) => 1036 - 0.33 * t, rhoF = (t) => 928 - 0.4 * t, muS = (t) => 3.2e-3 * Math.exp(-0.0285 * t);
  // тосны бөмбөлгийн эзэлхүүний тархалт: үндсэн лог-хэвийн (медиан 3.4 мкм, σ 0.45) + жижиг бөмбөлөг (0.5 мкм, 1.2 %)
  const NB = 64, DB = new Float64Array(NB), WB0 = new Float64Array(NB), WB = new Float64Array(NB);
  for (let i = 0; i < NB; i++) DB[i] = 0.1 * Math.pow(150, i / (NB - 1));
  function logn(out, med, sg, frac, add) { let s = 0; for (let i = 0; i < NB; i++) { const z = Math.log(DB[i] / med) / sg; s += Math.exp(-z * z / 2); } for (let i = 0; i < NB; i++) { const z = Math.log(DB[i] / med) / sg, w = frac * Math.exp(-z * z / 2) / s; out[i] = add ? out[i] + w : w; } }
  logn(WB0, 3.4, 0.45, 0.988, false); logn(WB0, 0.5, 0.4, 0.012, true);
  function sep() {
    const t = +P.T, w = +P.n * TAU / 60, q = +P.q, sig = TAU * +P.nd * w * w * (R2 ** 3 - R1 ** 3) / (3 * GW * Math.tan(TH));
    const dr = rhoS(t) - rhoF(t), mu = muS(t) * (t < 15 ? 1.15 : 1), vc = q / 3600 / sig, dc = Math.sqrt(18 * mu * vc / (dr * GW)) * 1e6;
    let phi = 0; for (let i = 0; i < NB; i++) phi += WB0[i] * (1 - Math.min(1, (DB[i] / dc) ** 2));
    const xm = +P.fat / 100, xc = +P.cf / 100, Qc = q * xm * (1 - phi) / xc, Qs = q - Qc, xs = q * xm * phi / Math.max(Qs, 1e-6) * 100;
    return { sig, dc, phi, xs, Qc, Qs, mu, dr };
  }
  function hiOf(med) { // USPHS: 1 л сав (H 0.25 м), 4 °C, 48 ц; дээд 100 мл ба доод 900 мл-ийн тосны зөрүү
    const H = 0.25, h = 0.025, tt = 48 * 3600, dr = rhoS(4) - rhoF(4), mu = muS(4) * 1.12; logn(WB, med, 0.4, 1, false); let top = 0, bot = 0;
    for (let i = 0; i < NB; i++) { const d = DB[i] * 1e-6, s = dr * GW * d * d / (18 * mu) * tt; top += WB[i] * (h + Math.min(s, H - h)) / h; bot += WB[i] * Math.max(0, H - h - s) / (H - h); }
    return clamp((top - bot) / top * 100, 0, 100);
  }
  function hom(pTot, share) {
    const t = +P.T, p = pTot ?? +P.p1, sh = (share ?? +P.p2f) / 100, p1 = p * (1 - sh) / 10;
    const fT = t >= 55 ? 1 : t >= 40 ? 1 + (55 - t) / 30 : 1.5 + (40 - t) / 20;
    const d = Math.min(3.4, 3.2 * Math.pow(Math.max(p1, 0.3), -0.6) * fT), clus = 1 + 0.45 * (+P.fat / 4) * (p / 200) * Math.exp(-sh * 100 / 8), deff = Math.min(3.4, d * clus);
    return { d, deff, clus, pw: +P.q / 3600 * p * 1e5 / 0.85 / 1000, dT: p * 1e5 / (1030 * 3900), hi: hiOf(deff), p1: p * (1 - sh), p2: p * sh };
  }

  let seed = 1, on = false, nAct = 0, lvl = [0.05, 0.05], meas = [], unit = "sep", cs = null, ph = 0;
  const tg = gate(6);
  function cfgChart() {
    if (unit === "sep") X.chartCfg({ x: "Q, м³/ц", y: "Тосгүй сүүний тос, %", type: "both", series: [{ n: "Загвар (одоогийн T)", c: "#2563eb" }, { n: "Хүйтэн салгалт 10 °C", c: "#0891b2" }, { n: "Хэмжилт", c: "#e11d48" }], xr: [0, 30], yr: null, lines: [{ y: 0.05, n: "шаардлага 0.05 %", c: "#16a34a" }] });
    else X.chartCfg({ x: "P нийт, бар", y: "d, мкм", type: "both", series: [{ n: "d₄₃ (одоогийн 2-р шат)", c: "#2563eb" }, { n: "d_эфф, 1 шат (бөөгнөрөлтэй)", c: "#f59e0b" }, { n: "Хэмжилт", c: "#e11d48" }], xr: [0, 300], yr: null, lines: [] });
    for (const m of meas) if (m.u === unit) X.plot(2, m.x, m.y);
  }
  function sweep() {
    const a = [], b = [];
    if (unit === "sep") { const t0 = P.T, q0 = P.q; for (let q = 2; q <= 30; q += 2) { P.q = q; a.push([q, sep().xs]); P.T = 10; b.push([q, sep().xs]); P.T = t0; } P.q = q0; }
    else for (let p = 30; p <= 300; p += 15) { a.push([p, hom(p).d]); b.push([p, hom(p, 0).deff]); }
    X.plotSet(0, a); X.plotSet(1, b);
  }
  function dial(S, v, max, name) {
    S.set((c, W, H) => { const cx = W / 2, cy = H / 2 + 14, R = W * 0.38;
      c.fillStyle = "#f8fafc"; c.beginPath(); c.arc(cx, cy, R + 8, 0, TAU); c.fill(); c.strokeStyle = "#334155"; c.lineWidth = 3; c.stroke();
      for (let i = 0; i <= 6; i++) { const a = Math.PI * (0.75 + 1.5 * i / 6); c.beginPath(); c.moveTo(cx + Math.cos(a) * R * 0.84, cy + Math.sin(a) * R * 0.84); c.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); c.stroke(); if (i % 2 === 0) txt(c, String(max * i / 6), cx + Math.cos(a) * R * 0.6, cy + Math.sin(a) * R * 0.6, { a: "center", f: F(17, 700), c: "#334155" }); }
      const a = Math.PI * (0.75 + 1.5 * clamp(v / max, 0, 1)); c.strokeStyle = "#dc2626"; c.lineWidth = 5; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * R * 0.92, cy + Math.sin(a) * R * 0.92); c.stroke();
      txt(c, name, cx, 18, { a: "center", f: F(18, 800) }); txt(c, nf(v, 0) + " бар", cx, cy + R * 0.58, { a: "center", f: F(20, 800) }); });
  }
  function draw() {
    const h = hom(), s = sep();
    dial(gs[0], on ? h.p1 + h.p2 : 0, 300, "P₁ (нийт)"); dial(gs[1], on ? h.p2 : 0, 300, "P₂");
    pn.scr.set((c, W, H) => {
      if (unit === "sep") {
        txt(c, "СЕПАРАТОР · Сигма онол", 20, 28, { f: F(26, 800), c: "#e2e8f0" });
        const pts = [], wd = []; for (let i = 0; i < NB; i++) if (DB[i] <= 8) { pts.push([DB[i], Math.min(1, (DB[i] / s.dc) ** 2) * 100]); wd.push([DB[i], WB0[i] * 900]); }
        mplot(c, 70, 56, W - 100, H - 150, { xr: [0, 8], yr: [0, 100], xs: 1, ys: 25, xl: "d, мкм", yl: "η(d), %  ·  тосны тархалт", ser: [{ p: wd, c: "#facc15", w: 2 }, { p: pts, c: "#38bdf8", w: 3 }, { p: [[s.dc, 0], [s.dc, 100]], c: "#f87171", w: 2, dash: [6, 5] }] });
        txt(c, `Σ = ${nf(s.sig / 1000, 1)}·10³ м² · d_c = ${nf(s.dc, 2)} мкм · тосгүй сүү ${nf(s.xs, 3)} %`, 20, H - 30, { f: F(22, 700), c: s.xs <= 0.05 ? "#4ade80" : "#fbbf24", mw: W - 40 });
      } else {
        txt(c, "ГОМОГЕНИЗАТОР · бөмбөлгийн тархалт", 20, 28, { f: F(26, 800), c: "#e2e8f0" });
        const a = [], b = []; logn(WB, 3.4, 0.45, 1, false); for (let i = 0; i < NB; i++) a.push([Math.log10(DB[i]), WB[i] * 900]);
        logn(WB, h.deff, 0.4, 1, false); for (let i = 0; i < NB; i++) b.push([Math.log10(DB[i]), WB[i] * 900]);
        mplot(c, 70, 56, W - 100, H - 150, { xr: [-1, 1.2], yr: [0, 40], xs: 0.5, ys: 10, xf: (v) => nf(Math.pow(10, v), 1), xl: "d, мкм (лог)", yl: "эзэлхүүний хувь", ser: [{ p: a, c: "#facc15", w: 2.5 }, { p: b, c: "#38bdf8", w: 3 }] });
        txt(c, `d₄₃ ${nf(h.d, 2)} мкм · бөөгнөрөл ×${nf(h.clus, 2)} · HI ${nf(h.hi, 1)} % · ${nf(h.pw, 0)} кВт`, 20, H - 30, { f: F(22, 700), c: h.hi <= 10 ? "#4ade80" : "#fbbf24", mw: W - 40 });
      }
    });
  }
  function micro() {
    const r = rng(seed ^ 0x3131), c = ov.ctx, W = ov.W, H = ov.H, raw = unit === "hom" && !on; c.fillStyle = "#eef2f7"; c.fillRect(0, 0, W, H);
    const med = unit === "sep" ? 0.6 : raw ? 3.4 : hom().deff, n = unit === "sep" ? Math.round(10 + sep().xs * 900) : raw ? 70 : 260, sc = 9;
    c.strokeStyle = "#a16207"; c.fillStyle = "rgba(250,204,21,.55)";
    for (let i = 0; i < n; i++) { const d = Math.max(0.15, med * Math.exp(0.42 * r.g())), x = r() * W, y = r() * H; c.beginPath(); c.arc(x, y, Math.max(1.2, d * sc / 2), 0, TAU); c.fill(); c.stroke(); }
    c.fillStyle = "#0f172a"; c.font = F(16, 700); c.fillText("10 мкм", 14, H - 18); c.fillRect(14, H - 12, 10 * sc, 4);
    ov.title(unit === "sep" ? "Тосгүй сүүний дээж ×1000" : raw ? "Түүхий сүү ×1000" : "Гомогенжүүлсэн сүү ×1000"); ov.show(true);
  }
  function result() {
    if (unit === "sep") { const s = sep(); X.result(`<b>Сепаратор:</b> Σ = ${nf(s.sig, 0)} м², μ = ${nf(s.mu * 1e3, 2)} мПа·с, Δρ = ${nf(s.dr, 0)} кг/м³ → тасалгааны хэмжээ <b>d<sub>c</sub> = ${nf(s.dc, 2)} мкм</b>; тосны ${nf(s.phi * 100, 2)} % нь тосгүй сүүнд үлдэж <b>${nf(s.xs, 3)} %</b> (шаардлага ≤ 0.05 % — ${s.xs <= 0.05 ? "хангана" : "хангахгүй: Q-г багасгах эсвэл T-г 45–55 °C болгох"}). Масс баланс: цөцгий ${nf(s.Qc, 2)} м³/ц (${+P.cf} %), тосгүй сүү ${nf(s.Qs, 2)} м³/ц.`); }
    else { const h = hom(); X.result(`<b>Гомогенизатор:</b> P₁ = ${nf(h.p1, 0)} бар, P₂ = ${nf(h.p2, 0)} бар → d₄₃ = <b>${nf(h.d, 2)} мкм</b>, бөөгнөрлийн коэффициент ${nf(h.clus, 2)}, d<sub>эфф</sub> = ${nf(h.deff, 2)} мкм; USPHS индекс <b>${nf(h.hi, 1)} %</b> (≤ 10 % — ${h.hi <= 10 ? "хангана" : "хангахгүй"}); чадал ${nf(h.pw, 0)} кВт, халалт ΔT = ${nf(h.dT, 1)} K. ${+P.T < 55 ? "Тос бүрэн шингэн биш — 55–70 °C-д гомогенжүүлнэ. " : ""}${+P.p2f < 8 ? "2-р шатгүй үед бөөгнөрөл үүсч цөцгий хурдан тогтоно." : ""}`); }
  }

  const I = {
    title: "Сүүний сепаратор ба гомогенизатор: Сигма онол, тасалгааны хэмжээ, хоёр шатлалт гомогенжүүлэлт, бөмбөлгийн хэмжээ",
    goal: "Дисктэй сепараторын <b>Σ</b> гадаргуу, Стоксын хурдаар тасалгааны хэмжээ d<sub>c</sub>-г тооцож бүтээмж, температураас тосгүйжүүлсэн сүүний тос хэрхэн хамаарахыг тодорхойлох; гомогенизаторын даралт, 2-р шатны хувиас бөмбөлгийн хэмжээ d₄₃, бөөгнөрөл, <b>USPHS гомогенжилтийн индекс</b>, чадал, халалтыг тооцож оновчтой горимыг сонгох.",
    kit: ["Өөрөө цэвэрлэгддэг дисктэй сепаратор (120 диск, 50°)", "Гурван плунжерт гомогенизатор, гидравлик хоёр шатны хавхлага", "Манометр 0–300 бар", "Гербер бутирометр, центрифуг (ISO 2446)", "Лазер дифракцын бөөм хэмжигч (ISO 13320)", "1 л шилэн сав (USPHS сорил), микроскоп"],
    theory: "<p><b>Стоксын хурд:</b> v<sub>g</sub> = Δρ·g·d²/(18·μ); төвөөс зугтах орон ω²r/g дахин хүчтэй. <b>Сигма онол (Ambler):</b> Σ = 2π·N·ω²·(r₂³ − r₁³)/(3·g·tan θ); бүтээмж Q = v<sub>g</sub>(d<sub>c</sub>)·Σ → d<sub>c</sub> = √(18·μ·Q/(Σ·Δρ·g)); d &lt; d<sub>c</sub> бөмбөлгийн ялгарах хувь η(d) ≈ (d/d<sub>c</sub>)². Тосгүй сүүнд үлдэх тос φ = Σ w<sub>i</sub>(1 − η(d<sub>i</sub>)); масс баланс Q<sub>ц</sub>·x<sub>ц</sub> + Q<sub>т</sub>·x<sub>т</sub> = Q·x<sub>сүү</sub>. μ(T) ≈ 3.2·e<sup>−0.0285T</sup> мПа·с, ρ(T) — сургалтын ойролцоолол.</p>" +
      "<p><b>Гомогенжүүлэлт</b> (турбулент ба кавитаци): d₄₃ ≈ C·P₁<sup>−0.6</sup> (Walstra; энд C = 3.2 мкм·МПа<sup>0.6</sup>, сургалтын утга); тос шингэн байх ёстой (≥ 55 °C). 2-р шат (нийтийн 10–20 %) казеиноор холбогдсон бөөгнөрлийг задална. Чадал N = Q·Δp/η, адиабат халалт ΔT = Δp/(ρ·c<sub>p</sub>) ≈ 2.5 K/100 бар. <b>USPHS индекс</b> = (тос<sub>дээд 100 мл</sub> − тос<sub>доод 900 мл</sub>)/тос<sub>дээд</sub>·100, 48 ц, 4 °C, шаардлага ≤ 10 %.</p>",
    safety: "Сепараторын бөмбөрийг зөвхөн тэнцвэржүүлсэн, бүрэн угсарсан үед, зөвшөөрөгдсөн хурдаас хэтрүүлэхгүй ажиллуулна; бөмбөр бүрэн зогсоогүй байхад тагийг нээхгүй; гомогенизаторыг гаралтын хавхлага хаалттай асаахгүй (хэт даралт), аюулгүйн хавхлага ба манометрийг тогтмол шалгана; халуун гадаргуу, CIP шүлтнээс хамгаална.",
    steps: ["Төхөөрөмжийг сонгож асаана (сепаратор хурдаа авна)", "Бүтээмж, температур, хурдыг өөрчилж Σ ба d_c-г ажиглана", "Дээж авч тосгүй сүүний тос / d₄₃-г хэмжинэ", "Q эсвэл P-ийн шүүрдэлтээр загварын муруйг байгуулна", "Гомогенизаторын 2-р шатны хувийг өөрчилж бөөгнөрөл, HI-г харьцуулна", "Шаардлага хангах горимыг сонгож дүгнэнэ"],
    params: [
      { k: "unit", n: "Төхөөрөмж", opts: [["sep", "Дисктэй сепаратор (тосгүйжүүлэх)"], ["hom", "Гомогенизатор (2 шат)"]], v: "sep" },
      { k: "q", n: "Бүтээмж Q", u: "м³/ц", min: 2, max: 30, step: 1, v: 15 },
      { k: "T", n: "Сүүний температур", u: "°C", min: 4, max: 70, step: 1, v: 50 },
      { k: "fat", n: "Түүхий сүүний тос", u: "%", min: 3.2, max: 5.0, step: 0.1, v: 4.0 },
      { k: "n", n: "Бөмбөрийн эргэлт", u: "эрг/мин", min: 4000, max: 8000, step: 100, v: 6500 },
      { k: "nd", n: "Дискний тоо", min: 60, max: 160, step: 5, v: 120 },
      { k: "cf", n: "Цөцгийн тос (тохируулга)", u: "%", min: 25, max: 50, step: 1, v: 40 },
      { k: "p1", n: "Гомогенжүүлэх нийт даралт", u: "бар", min: 30, max: 300, step: 10, v: 180 },
      { k: "p2f", n: "2-р шатны хувь", u: "%", min: 0, max: 30, step: 1, v: 15 },
    ],
    actions: [{ k: "run", n: "Асаах / зогсоох", pri: true, icon: "play" }, { k: "meas", n: "Дээж авч шинжлэх", icon: "flask" }, { k: "sweep", n: "Шүүрдэлт (Q эсвэл P)", icon: "zap" }, { k: "micro", n: "Микроскопоор харах", icon: "eye" }],
    chart: { x: "Q, м³/ц", y: "Тосгүй сүүний тос, %", type: "both", series: [{ n: "Загвар" }, { n: "Хүйтэн" }, { n: "Хэмжилт" }] },
    cols: ["Төхөөрөмж", "Тохиргоо", "Үзүүлэлт 1", "Үзүүлэлт 2", "Үзүүлэлт 3", "Дүгнэлт"],
    view: { pos: [0, 6.2, 11.8], target: [0, 1.8, 0.2] },
    reset() { seed = newSeed(); on = false; nAct = 0; lvl[0] = lvl[1] = 0.05; meas = []; unit = P.unit === "hom" ? "hom" : "sep"; ov.show(false); cfgChart(); sweep(); draw(); X.result(null); },
    onParam(k) {
      cs = null;
      if (k === "unit") { unit = P.unit === "hom" ? "hom" : "sep"; X.look(unit === "sep" ? [SX, 1.6, 0.4] : [HX, 1.4, 0.4]); cfgChart(); sweep(); }
      else if (unit === "sep" ? ["q", "T", "n", "nd", "fat", "cf"].includes(k) : ["T", "fat", "p1", "p2f"].includes(k)) sweep();
      draw();
    },
    onAction(k) {
      if (k === "run") { on = !on; X.note(on ? (unit === "sep" ? "Сепаратор хурдаа авч байна" : "Гомогенизатор ажиллаж байна") : "Зогсоов"); if (on) X.step(0); draw(); }
      else if (k === "meas") {
        if (!on) { X.note("Эхлээд төхөөрөмжийг асаана", true); return; }
        const r = rng(seed + meas.length * 7919);
        if (unit === "sep") { if (nAct < +P.n * 0.97) { X.note("Бөмбөр хурдаа аваагүй байна — хүлээнэ үү", true); return; } const s = sep(), xs = Math.max(0.005, s.xs + r.g() * 0.004);
          X.row(["Сепаратор", `Q ${+P.q} м³/ц, ${+P.T} °C, ${+P.n} эрг/мин`, `Σ ${nf(s.sig, 0)} м²`, `d_c ${nf(s.dc, 2)} мкм`, `тосгүй сүү ${nf(xs, 3)} %`, xs <= 0.05 ? "✓" : "✗ > 0.05 %"]); meas.push({ u: "sep", x: +P.q, y: xs }); X.plot(2, +P.q, xs); }
        else { const h = hom(), d = h.d * (1 + r.g() * 0.03), hi = clamp(h.hi + r.g() * 0.6, 0, 100);
          X.row(["Гомогенизатор", `P ${+P.p1} бар (2-р шат ${+P.p2f} %), ${+P.T} °C`, `d₄₃ ${nf(d, 2)} мкм`, `HI ${nf(hi, 1)} %`, `${nf(h.pw, 0)} кВт, ΔT ${nf(h.dT, 1)} K`, hi <= 10 ? "✓" : "✗ HI > 10 %"]); meas.push({ u: "hom", x: +P.p1, y: d }); X.plot(2, +P.p1, d); }
        if (meas.length > 60) meas.shift(); X.step(2); result();
      } else if (k === "sweep") { sweep(); X.step(3); result(); }
      else if (k === "micro") micro();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      const tgt = on && unit === "sep" ? +P.n : 0; nAct += (tgt - nAct) * Math.min(1, dt * 0.6); if (Math.abs(tgt - nAct) < 5) nAct = tgt;
      bowl.rotation.y = (bowl.rotation.y + nAct / 60 * TAU * 0.02 * dt) % TAU;
      if (nAct > 100) { const f = nAct / Math.max(1, +P.n);
        for (let i = 0; i < NPt; i++) { const fat = i % 3 === 0; pu[i] = (pu[i] + dt * 0.35 * f) % 1; const u = pu[i], r = fat ? lerp(0.82, 0.3, u) : lerp(0.3, 0.84, u), y = ply[i] + (0.86 - r) * 0.517 * 0.5;
          pd.a[i * 3] = Math.cos(pth[i]) * r; pd.a[i * 3 + 1] = y; pd.a[i * 3 + 2] = Math.sin(pth[i]) * r; }
        pd.upd(); pd.p.visible = true;
        if (on) { if (!cs) cs = sep(); lvl[0] = lvl[0] + dt * 0.02 * cs.Qs / 15; lvl[1] = lvl[1] + dt * 0.02 * cs.Qc / 1.5; for (let j = 0; j < 2; j++) { if (lvl[j] > 1) lvl[j] = 0.05; cans[j].scale.y = lvl[j]; } }
      } else pd.p.visible = false;
      if (on && unit === "hom") { ph = (ph + dt * 9) % TAU; for (let j = 0; j < 3; j++) plg[j].position.z = 0.2 + 0.12 * Math.sin(ph + j * TAU / 3); }
      if (tg(dt) && on && unit === "sep" && Math.abs(nAct - +P.n) > 5) draw();
    },
    read() {
      if (unit === "sep") { const s = sep(); return [["Бөмбөрийн эргэлт", nf(nAct, 0), "эрг/мин"], ["Σ гадаргуу", nf(s.sig, 0), "м²"], ["Тасалгааны хэмжээ d_c", nf(s.dc, 2), "мкм"], ["Тосгүй сүүний тос", nf(s.xs, 3), "%"], ["Цөцгий / тосгүй сүү", `${nf(s.Qc, 2)} / ${nf(s.Qs, 2)}`, "м³/ц"]]; }
      const h = hom(); return [["P₁ / P₂", `${nf(h.p1, 0)} / ${nf(h.p2, 0)}`, "бар"], ["d₄₃", nf(h.d, 2), "мкм"], ["d_эфф (бөөгнөрөл)", nf(h.deff, 2), "мкм"], ["USPHS индекс", nf(h.hi, 1), "%"], ["Чадал", nf(h.pw, 0), "кВт"], ["Халалт ΔT", nf(h.dT, 1), "K"]];
    },
    busy: () => on && unit === "sep" && Math.abs(nAct - +P.n) > 5,
    snap: () => ({ seed, on, meas: meas.slice(-30) }),
    load(s) {
      if (!s) return; seed = (+s.seed >>> 0) || seed; on = !!s.on; unit = P.unit === "hom" ? "hom" : "sep"; if (on && unit === "sep" && nAct < 1) nAct = +P.n;
      if (Array.isArray(s.meas)) { meas = s.meas.slice(-30).filter((m) => m && (m.u === "sep" || m.u === "hom")).map((m) => ({ u: m.u, x: num(m.x, 0, 400, 0), y: num(m.y, 0, 10, 0) })); cfgChart(); sweep(); }
      draw();
    },
    dispose() {},
  };
  return I;
};

/* ======================= mix — хутгууртай сав: Np(Re), холилтын хугацаа, жигд байдал ======================= */
M.mix = (X) => {
  const P = X.p, low = isLow(), Y0 = 0.9, RT = 1.6, HL = 3.0, TR = 0.8, SCL = TR / (2 * RT), VOL = Math.PI / 4 * TR * TR * TR * HL / (2 * RT);
  const IMP = {
    rt: { n: "Rushton турбин", A: 70, Nt: 5.0, ks: 11.5 }, pbt: { n: "Налуу ир 45°", A: 50, Nt: 1.27, ks: 13 },
    prop: { n: "Далайн сэнс", A: 40, Nt: 0.35, ks: 10 }, anc: { n: "Зангуу", A: 300, Nt: 0.35, ks: 25 },
  };
  const LIQ = {
    water: { n: "Ус 20 °C", rho: 998, K: 1.0e-3, nn: 1, col: "#bfdbfe" }, milk: { n: "Сүү 10 °C", rho: 1032, K: 2.6e-3, nn: 1, col: "#f1f5f9" },
    syrup: { n: "Сироп 65 °Bx", rho: 1320, K: 0.15, nn: 1, col: "#fde68a" }, gluc: { n: "Глюкозын сироп", rho: 1410, K: 8, nn: 1, col: "#fbbf24" },
    yog: { n: "Тараг", rho: 1040, K: 9, nn: 0.35, col: "#fffbeb" },
  };
  // сав, хаалт, гүүр, хөдөлгүүр
  for (const [x, z] of [[-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2]]) X.add(X.cyl(0.07, 0.07, Y0, "#94a3b8", SS), x, 0, z);
  X.add(X.cyl(RT + 0.05, RT + 0.05, 0.08, STEEL, SS), 0, Y0 - 0.08, 0);
  const tank = X.cyl(RT + 0.04, RT + 0.04, 3.4, X.glass(), { open: true, seg: 48 }); tank.renderOrder = 2; X.add(tank, 0, Y0, 0);
  const liqM = own(X, "#bfdbfe", { op: 0.28, r: 0.1 }), liq = X.cyl(RT - 0.02, RT - 0.02, 1, liqM, { seg: 48 }); X.add(liq, 0, Y0, 0); liq.scale.y = HL - 0.02;
  const sgeo = new T.RingGeometry(0.001, RT - 0.02, 48, 8), sxy = Float32Array.from(sgeo.attributes.position.array), surfM = own(X, "#bfdbfe", { op: 0.5, r: 0.05, side: true });
  const surf = new T.Mesh(sgeo, surfM); surf.rotation.x = -Math.PI / 2; surf.position.y = Y0 + HL; X.g.add(surf);
  const baff = [0, 1, 2, 3].map((j) => { const b = X.box(0.04, 3.1, 0.3, STEEL, SS), a = j * Math.PI / 2 + Math.PI / 4; b.position.set(Math.cos(a) * (RT - 0.2), Y0 + 0.08, Math.sin(a) * (RT - 0.2)); b.rotation.y = -a; X.g.add(b); return b; });
  X.add(X.box(4.2, 0.16, 0.45, "#64748b", SS), 0, Y0 + 3.45, 0);
  X.add(X.rbox(0.9, 0.7, 0.9, 0.06, "#334155", { r: 0.5 }), 0, Y0 + 3.61, 0); X.add(X.cyl(0.38, 0.38, 0.9, "#475569", { r: 0.4, m: 0.4 }), 0, Y0 + 4.3, 0);
  const tsc = X.screen(1.5, 0.75, { px: 512, bg: "#06281c" }); tsc.mesh.position.set(1.4, Y0 + 4.1, 0.25); X.g.add(tsc.mesh);
  X.add(X.cyl(0.035, 0.035, 2.6, "#e5e7eb", { r: 0.3, m: 0.6 }), 1.0, Y0 + 0.5, 0.6); X.add(X.cyl(0.08, 0.08, 0.25, "#111827"), 1.0, Y0 + 3.1, 0.6);
  X.add(X.cyl(0.04, 0.04, 0.9, "#64748b"), -0.9, Y0 + 3.0, -0.4);
  X.label("Цахилгаан дамжуулах чанарын мэдрэгч", [1.0, Y0 + 3.5, 0.8]); X.label("Индикатор тарих цэг", [-0.9, Y0 + 4.0, -0.4]);
  // хутгуурууд (D = 1 нэгжээр барьж масштаблана)
  const rot = new T.Group(); X.g.add(rot); const shaft = X.cyl(0.05, 0.05, 3.6, STEEL, SS); rot.add(shaft);
  const G = {}; for (const k of Object.keys(IMP)) { G[k] = new T.Group(); rot.add(G[k]); }
  G.rt.add(X.cyl(0.33, 0.33, 0.02, STEEL, SS)); for (let j = 0; j < 6; j++) { const a = j * TAU / 6, b = X.box(0.25, 0.2, 0.025, STEEL, SS); b.position.set(Math.cos(a) * 0.375, -0.09, Math.sin(a) * 0.375); b.rotation.y = -a; G.rt.add(b); }
  G.pbt.add(X.cyl(0.07, 0.07, 0.16, STEEL, SS)); for (let j = 0; j < 4; j++) { const a = j * TAU / 4, pv = new T.Group(); pv.rotation.y = -a; const b = X.box(0.4, 0.2, 0.025, STEEL, SS); b.position.set(0.27, -0.02, 0); b.rotation.x = Math.PI / 4; pv.add(b); G.pbt.add(pv); }
  G.prop.add(X.sphere(0.08, STEEL, SS)); for (let j = 0; j < 3; j++) { const a = j * TAU / 3, pv = new T.Group(); pv.rotation.y = -a; const b = X.sphere(0.5, STEEL, SS); b.scale.set(0.26, 0.04, 0.13); b.position.set(0.25, 0, 0); b.rotation.x = 0.55; pv.add(b); G.prop.add(pv); }
  for (const s of [-1, 1]) { const b = X.box(0.05, 0.85, 0.08, STEEL, SS); b.position.set(s * 0.47, 0, 0); G.anc.add(b); } { const b = X.box(0.98, 0.06, 0.08, STEEL, SS); G.anc.add(b); }
  // бөөмс — эргэлтийн хүрээн дагуу (өнгө нь тухайн савны концентраци)
  const NPT = low ? 500 : 1100, pd = dots(X, NPT, 0.06), ps = new Float32Array(NPT), pk = new Float32Array(NPT), pl = new Uint8Array(NPT), pf = new Float32Array(NPT), pv = new Float32Array(NPT);
  { const r0 = rng(4242); for (let i = 0; i < NPT; i++) { ps[i] = r0(); pk[i] = 0.25 + 0.75 * Math.sqrt(r0()); pl[i] = (r0() * 2) | 0; pf[i] = r0() * TAU; pv[i] = 0.8 + 0.4 * r0(); } }
  const KC = 21, cc = new Float64Array(KC), cn = new Float64Array(KC), PC = 10, trT = new Float32Array(256), trY = new Float32Array(256);
  let colF = pal(X, ["#bfdbfe", "#6d28d9"], 32);

  const liqv = () => LIQ[P.liq] || LIQ.water, impv = () => IMP[P.imp] || IMP.rt;
  function calc(Nrpm) {
    const L = liqv(), I0 = impv(), anc = P.imp === "anc", DT = anc ? 0.9 : +P.dt, D = DT * TR, N = Math.max(0.05, (Nrpm ?? +P.N) / 60);
    const mu = L.K * Math.pow(I0.ks * N, L.nn - 1), Re = L.rho * N * D * D / mu;
    const fb = P.baff || anc || Re < 300 ? 1 : 0.25 + 0.75 * Math.exp(-(Re - 300) / 2000), Np = I0.A / Re + I0.Nt * fb * Re / (Re + 20);
    const Pw = Np * L.rho * N ** 3 * D ** 5, TD = 1 / DT;
    let nt; if (anc) nt = 75 + 3000 / (Re + 30); else { const ret = 6370 / Math.cbrt(Np); nt = (Re >= ret ? 5.2 / Math.cbrt(Np) : 33500 / (Math.pow(Np, 2 / 3) * Math.max(Re, 1))) * TD * TD; if (!P.baff && Re > 1000) nt *= 1.8; }
    nt = Math.min(nt, 6000); const th = nt / N, hv = !P.baff && !anc && Re > 1000 ? Math.min(0.55 * HL * SCL, 0.5 * (0.35 * TAU * N) ** 2 * (TR / 2) ** 2 / GW) : 0;
    return { mu, Re, Np, Pw, M: Pw / (TAU * N), th, N, D, hv, nt, regime: Re < 10 ? "ламинар" : Re < 1e4 ? "шилжилтийн" : "турбулент" };
  }
  let seed = 1, on = false, test = null, ang = 0, cur = null, meas = [];
  const tg = gate(8);
  function setVis() {
    cur = calc(); const anc = P.imp === "anc", Dv = (anc ? 0.9 : +P.dt) * 2 * RT;
    for (const k of Object.keys(G)) G[k].visible = k === (IMP[P.imp] ? P.imp : "rt");
    G.anc.scale.setScalar(Dv); for (const k of ["rt", "pbt", "prop"]) G[k].scale.setScalar(Dv);
    G.anc.position.y = Y0 + 0.1; for (const k of ["rt", "pbt", "prop"]) G[k].position.y = Y0 + 2 * RT / 3;
    shaft.position.y = Y0 + 0.4; baff.forEach((b) => (b.visible = !!P.baff));
    const L = liqv(); liqM.color.copy(X.col(L.col)); surfM.color.copy(X.col(L.col)); colF = pal(X, [L.col, "#6d28d9"], 32);
    const hv = cur.hv / SCL, a = sgeo.attributes.position.array, R = RT - 0.02;
    for (let i = 0; i < a.length; i += 3) { const r = Math.hypot(sxy[i], sxy[i + 1]) / R; a[i + 2] = -hv * (0.5 - r * r); }
    sgeo.attributes.position.needsUpdate = true; sgeo.computeVertexNormals(); drawScr();
  }
  function drawScr() { const c = cur; tsc.set([`N ${nf(on ? c.N * 60 : 0, 0)} эрг/мин`, `M ${nf(on ? c.M : 0, 2)} Н·м`, `P ${nf(on ? c.Pw : 0, 1)} Вт`]); }
  function cfgChart() {
    if (P.cv === "np") { X.chartCfg({ x: "lg Re", y: "Np (лог)", type: "both", logy: true, series: [{ n: "Np(Re) — загвар", c: "#2563eb" }, { n: "Хэмжилт", c: "#e11d48" }], xr: [0, 6], yr: [0.1, 1000], lines: [] }); npCurve(); for (const m of meas) X.plot(1, Math.log10(m.re), m.np); }
    else X.chartCfg({ x: "t, с", y: "C / C∞", type: "line", logy: false, series: [{ n: "Мэдрэгч", c: "#7c3aed" }, { n: "", c: "#94a3b8" }], xr: null, yr: [0, 2.2], lines: [{ y: 1.05, n: "+5 %", c: "#16a34a" }, { y: 0.95, n: "−5 %", c: "#16a34a" }] });
  }
  function npCurve() { const a = []; for (let i = 0; i <= 40; i++) { const n = 0.5 * Math.pow(2400, i / 40), c = calc(n); a.push([Math.log10(c.Re), c.Np]); } X.plotSet(0, a); }
  function inject() {
    if (!on) { X.note("Эхлээд хутгагчийг асаана уу", true); return; }
    cc.fill(0); cc[0] = KC; const th = cur.th; test = { t: 0, y: 0, th, sp: Math.max(1, th * 1.6 / 16), r: rng(seed + meas.length * 131 + 7), last: 0, dtp: Math.max(0.05, th * 2.2 / 160), np: 0 };
    if (P.cv !== "np") { X.plotSet(0, []); X.chartCfg({ xr: [0, th * 2.2] }); } X.drop([-0.9, Y0 + 3.0, -0.4], Y0 + HL, "#6d28d9"); X.step(2);
  }
  function finish() {
    let t95 = 0; for (let j = 0; j < test.np; j++) if (Math.abs(trY[j] - 1) > 0.05) t95 = trT[j];
    const c = cur, E = c.Pw * t95 / VOL / 1000;
    X.row([liqv().n, impv().n + (P.baff ? ", хаалттай" : ", хаалтгүй"), +nf(c.N * 60, 0), +nf(c.Re, 0), +nf(c.Np, 2), +nf(c.Pw, 1), +nf(t95, 1)]);
    X.result(`<b>θ95 хэмжсэн = ${nf(t95, 1)} с</b>, корреляц (Гренвилл${P.imp === "anc" ? " — зангууны ламинар ойролцоолол" : ""}) ${nf(c.th, 1)} с (N·θ = ${nf(c.nt, 0)}). Re = ${nf(c.Re, 0)} (${c.regime}), Np = ${nf(c.Np, 2)}, P = ${nf(c.Pw, 1)} Вт, P/V = ${nf(c.Pw / VOL, 0)} Вт/м³. <b>Холилтын энерги P·θ/V = ${nf(E, 2)} кЖ/м³</b> — хутгуур, хурдыг энэ үзүүлэлтээр харьцуулна.${!P.baff && c.Re > 1000 && P.imp !== "anc" ? " Хаалтгүй үед шингэн бүхлээрээ эргэлдэж эргүүлэг үүсэх тул Np ба холилт муудна." : ""}${c.Re < 100 && P.imp !== "anc" ? " Ламинар мужид турбин муу холино — зангуу/туузан хутгуур сонгоно." : ""}`);
    X.step(3); test = null;
  }
  function pos(i, s) {
    const k = pk[i], ra = 0.18, Rw = RT - 0.25, yb = 0.15, yt = HL - 0.12, yi = 2 * RT / 3; let p0r, p0y, p1r, p1y, p2r, p2y, p3r, p3y;
    if (P.imp === "rt") { const up = pl[i] === 0; p0r = ra; p0y = yi; p1r = Rw; p1y = yi; p2r = Rw; p2y = up ? yt : yb; p3r = ra; p3y = up ? yt : yb; }
    else { p0r = ra; p0y = yt; p1r = ra; p1y = yb; p2r = Rw; p2y = yb; p3r = Rw; p3y = yt; }
    const cr = (p0r + p2r) / 2, cy = (p0y + p2y) / 2;
    p0r = cr + k * (p0r - cr); p1r = cr + k * (p1r - cr); p2r = cr + k * (p2r - cr); p3r = cr + k * (p3r - cr); p0y = cy + k * (p0y - cy); p1y = cy + k * (p1y - cy); p2y = cy + k * (p2y - cy); p3y = cy + k * (p3y - cy);
    const l0 = Math.abs(p1r - p0r) + Math.abs(p1y - p0y), l1 = Math.abs(p2r - p1r) + Math.abs(p2y - p1y), per = 2 * (l0 + l1); let d = s * per, r, y;
    if (d < l0) { const f = d / l0; r = lerp(p0r, p1r, f); y = lerp(p0y, p1y, f); } else if ((d -= l0) < l1) { const f = d / l1; r = lerp(p1r, p2r, f); y = lerp(p1y, p2y, f); }
    else if ((d -= l1) < l0) { const f = d / l0; r = lerp(p2r, p3r, f); y = lerp(p2y, p3y, f); } else { const f = Math.min(1, (d - l0) / l1); r = lerp(p3r, p0r, f); y = lerp(p3y, p0y, f); }
    pd.a[i * 3] = Math.cos(pf[i]) * r; pd.a[i * 3 + 1] = Y0 + y; pd.a[i * 3 + 2] = Math.sin(pf[i]) * r;
  }

  const I = {
    title: "Хутгууртай холигч сав: чадлын тоо Np(Re), холилтын хугацаа θ95, жигд байдал, хутгуурын сонголт",
    goal: "Хутгуурын төрөл, D/T, эргэлт, хаалт, шингэний зуурамтгай чанараас (ньютоны ба тараг шиг псевдопластик) <b>Re</b>, <b>Np</b>, чадал <b>P = Np·ρ·N³·D⁵</b>-ийг моментын хэмжилтээр тодорхойлж Np–Re муруй байгуулах; индикатор тарьж мэдрэгчийн муруйгаар <b>θ95</b>-ыг хэмжиж Гренвиллийн корреляцтай харьцуулах; холилтын энерги P·θ/V-ээр хутгуурыг сонгох.",
    kit: ["Ø0.8 м хутгууртай сав (H = T), 4 хаалт (T/10)", "Rushton турбин, налуу ирт (45°), далайн сэнс, зангуу", "Давтамж хувиргагчтай хөдөлгүүр, моментын мэдрэгч", "Цахилгаан дамжуулах чанарын мэдрэгч, давсны индикатор", "Ус, сүү, сироп, глюкоз, тараг"],
    theory: "<p><b>Ижил төстэйн тоонууд:</b> Re = ρ·N·D²/μ, Np = P/(ρ·N³·D⁵), Fr = N²·D/g. Ламинар мужид Np = A/Re (Np·Re = const), турбулент мужид Np ≈ const (Rushton ≈ 5, налуу ир ≈ 1.27, сэнс ≈ 0.35); хаалтгүй савд турбулент үед эргүүлэг үүсч Np буурна. <b>Метцнер–Отто:</b> псевдопластик шингэнд γ̇<sub>дундаж</sub> = k<sub>s</sub>·N, μ<sub>a</sub> = K·γ̇<sup>n−1</sup> (k<sub>s</sub> ≈ 10–13 турбин, ≈ 25 зангуу).</p>" +
      "<p><b>Холилтын хугацаа (Grenville, 1995):</b> турбулент (Re &gt; 6370/Np<sup>1/3</sup>) N·θ95 = 5.20·Np<sup>−1/3</sup>·(T/D)²; шилжилтийн N·θ95 = 33500·Np<sup>−2/3</sup>·Re<sup>−1</sup>·(T/D)². θ95 — мэдрэгчийн заалт эцсийн утгынхаа ±5 %-д тогтвортой орох хугацаа. Энд савыг 21 цуврал савтай эргэлтийн хүрээгээр загварчилж (эргэлт тутамд ~4 давталт), мэдрэгч 0.5 с хоцрогдолтой. Холилтын энерги E/V = P·θ95/V.</p>",
    safety: "Хутгагчийг сав хоосон, тагтай үед асаахгүй; эргэж буй голд гар, багаж хүргэхгүй — засвар үйлчилгээнд LOTO; зуурамтгай шингэнд эхлүүлэх момент их — давтамж хувиргагчийн налууг тохируулна; шат, тавцангаас унахаас хамгаална; хүнсний CIP-ийн дараа савыг ус зайлуулж шалгана.",
    steps: ["Шингэн, хутгуур, D/T, хаалтыг сонгож хутгагчийг асаана", "Моментыг хэмжиж Re, Np, P-г бүртгэнэ (хэд хэдэн эргэлтээр)", "Индикатор тарьж мэдрэгчийн муруйг бичнэ", "θ95-ыг хэмжиж корреляцтай харьцуулна", "Хутгуур, хаалт, зуурамтгай чанарыг сольж давтана", "Холилтын энергиэр хамгийн тохиромжтой хувилбарыг сонгоно"],
    params: [
      { k: "liq", n: "Шингэн", opts: Object.entries(LIQ).map(([k, v]) => [k, v.n]), v: "water" },
      { k: "imp", n: "Хутгуур", opts: [["rt", "Rushton турбин (6 ир, радиал)"], ["pbt", "Налуу ир 45° (4 ир, тэнхлэгийн)"], ["prop", "Далайн сэнс (3 ир)"], ["anc", "Зангуу (D/T = 0.9, ламинар)"]], v: "rt" },
      { k: "dt", n: "Хутгуурын харьцаа D/T", min: 0.25, max: 0.5, step: 0.01, v: 0.33 },
      { k: "N", n: "Эргэлт N", u: "эрг/мин", min: 20, max: 400, step: 5, v: 150 },
      { k: "baff", n: "Хаалт (4 × T/10)", bool: true, v: true },
      { k: "cv", n: "График", opts: [["trace", "Индикаторын муруй"], ["np", "Np–Re муруй"]], v: "trace" },
    ],
    actions: [{ k: "run", n: "Хутгагч асаах / зогсоох", pri: true, icon: "play" }, { k: "inj", n: "Индикатор тарих", icon: "drop" }, { k: "meas", n: "Момент хэмжих", icon: "search" }, { k: "sweep", n: "Np–Re муруй", icon: "zap" }],
    chart: { x: "t, с", y: "C / C∞", type: "line", series: [{ n: "Мэдрэгч" }], yr: [0, 2.2] },
    cols: ["Шингэн", "Хутгуур", "N, эрг/мин", "Re", "Np", "P, Вт", "θ95, с"],
    view: { pos: [3.6, 7.2, 9.6], target: [0, 2.9, 0] },
    reset() { seed = newSeed(); on = false; test = null; meas = []; cc.fill(0); setVis(); cfgChart(); X.result(null); },
    onParam(k) { if (k === "cv") { cfgChart(); return; } if (test) { test = null; X.note("Параметр өөрчлөгдсөн — индикаторын туршилтыг дахин хийнэ"); } setVis(); if (P.cv === "np") cfgChart(); },
    onAction(k) {
      if (k === "run") { on = !on; if (!on) test = null; if (on) X.step(0); drawScr(); }
      else if (k === "inj") inject();
      else if (k === "meas") {
        if (!on) { X.note("Хутгагч зогсож байна", true); return; }
        const c = cur, r = rng(seed + meas.length * 53 + 1), Mm = c.M * (1 + 0.02 * r.g()), Pm = Mm * TAU * c.N, np = Pm / (liqv().rho * c.N ** 3 * c.D ** 5);
        meas.push({ re: c.Re, np }); if (meas.length > 40) meas.shift();
        X.row([liqv().n, impv().n + (P.baff ? ", хаалттай" : ", хаалтгүй"), +nf(c.N * 60, 0), +nf(c.Re, 0), +nf(np, 2), +nf(Pm, 1), "—"]); if (P.cv === "np") X.plot(1, Math.log10(c.Re), np); X.step(1);
      } else if (k === "sweep") { if (P.cv !== "np") X.setParam("cv", "np"); cfgChart(); X.step(4); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); const c = cur; if (!c) return;
      if (on) ang = (ang + c.N * TAU * Math.min(1, 1.2 / Math.max(c.N, 0.2)) * dt) % TAU; rot.rotation.y = ang;
      const sp = test ? test.sp : 1, tc = c.th / 4.1, tau = tc / KC;
      if (on && test) {
        let h = dt * sp; const n = Math.min(400, Math.ceil(h / (0.4 * tau))), hs = h / n;
        for (let s = 0; s < n; s++) { for (let j = 0; j < KC; j++) cn[j] = cc[j] + hs / tau * (cc[(j + KC - 1) % KC] - cc[j]); for (let j = 0; j < KC; j++) cc[j] = cn[j]; test.y += (cc[PC] - test.y) * Math.min(1, hs / 0.5); }
        test.t += h; if (test.t - test.last >= test.dtp) { test.last = test.t; const y = test.y + test.r.g() * 0.004; if (test.np < 256) { trT[test.np] = test.t; trY[test.np] = y; test.np++; } if (P.cv !== "np") X.plot(0, test.t, y); }
        if (test.t >= test.th * 2.2) finish();
      }
      // бөөмсийн хөдөлгөөн ба өнгө
      const vs = on ? sp / Math.max(tc, 0.2) : 0, wt = on ? (P.baff ? 0.25 : 0.8) * Math.min(6, c.N * 2) : 0;
      for (let i = 0; i < NPT; i++) { ps[i] = (ps[i] + dt * vs * pv[i]) % 1; pf[i] += dt * wt * pv[i] * 0.3; pos(i, ps[i]);
        const cell = Math.min(KC - 1, (ps[i] * KC) | 0), f = 1 - Math.exp(-cc[cell] * 0.7), col = colF(f); pd.c[i * 3] = col.r; pd.c[i * 3 + 1] = col.g; pd.c[i * 3 + 2] = col.b; }
      pd.upd(); if (tg(dt)) drawScr();
    },
    read() { const c = cur || calc(); return [["Re", nf(c.Re, 0)], ["Горим", c.regime], ["Np", nf(c.Np, 2)], ["Чадал P", nf(c.Pw, 1), "Вт"], ["P/V", nf(c.Pw / VOL, 0), "Вт/м³"], ["μ (харагдах)", nf(c.mu * 1000, 1), "мПа·с"], ["θ95 (корреляц)", nf(c.th, 1), "с"], ["Индикаторын туршилт", test ? `${nf(test.t, 0)} с` : "—"]]; },
    busy: () => !!(on && test),
    snap: () => ({ seed, on, meas: meas.slice(-20), test: test ? { t: test.t, y: test.y, th: test.th, c: Array.from(cc) } : null }),
    load(s) {
      if (!s) return; seed = (+s.seed >>> 0) || seed; on = !!s.on;
      if (Array.isArray(s.meas)) meas = s.meas.slice(-20).filter((m) => m && Number.isFinite(+m.re) && Number.isFinite(+m.np)).map((m) => ({ re: num(m.re, 1e-3, 1e8, 1), np: num(m.np, 1e-3, 1e5, 1) }));
      setVis();
      if (s.test && Array.isArray(s.test.c) && s.test.c.length === KC && on) {
        if (!test) inject(); if (test) { test.t = num(s.test.t, 0, 1e5, 0); test.y = num(s.test.y, 0, 50, 0); test.last = test.t; for (let j = 0; j < KC; j++) cc[j] = num(s.test.c[j], 0, KC, 0); }
      } else if (!s.test) test = null;
    },
    dispose() {},
  };
  return I;
};

/* ======================= mill — гурилын вальцан тээрэм: B1–B4 бутлалт (завсар, хурдны зөрүү, рифль), break release, планзихтер, гурилын гарц, үнслэг ======================= */
M.mill = (X) => {
  const P = X.p, low = isLow(), RR = 0.3, RL = 1.3, RY = 1.55, PW = 30, NPT = low ? 160 : 420, SFX = 3.7, STD = [-4.4, -1.3];
  // улаан буудай: opt — чийгжүүлэлтийн оновчтой чийг (%), ph — гарсан эндоспермээс бутлалтын гурилд орох хувь, ae — B1…B4 эндоспермийн үнслэг (%), ab — хивэгний үнслэг
  const WH = { hard: { n: "Хатуу улаан буудай (хаврын)", opt: 16.5, ph: 0.16, ae: [0.38, 0.41, 0.48, 0.6], ab: 5.8, kE: 1.0, kB: 1.0, ke: 1.12, col: "#b7813a" },
               soft: { n: "Зөөлөн улаан буудай", opt: 15.0, ph: 0.28, ae: [0.34, 0.37, 0.44, 0.56], ab: 5.4, kE: 1.08, kB: 1.15, ke: 0.9, col: "#d6ac64" } };
  // бутлалт: g0 — суурь завсар (мм), kE — эндосперм салгах, bB — хивэг бутрах коэф., e0 — кВт·ц/т тэжээл, sv — планзихтерийн шигшүүр (мкм), tg — release зорилт (%), cs — бүдүүн крупкийн хувь
  const BK = [{ g0: 0.9, kE: 0.40, bB: 0.03, e0: 4.0, sv: [1000, 500, 250, 150], tg: [25, 35], cs: 0.6 }, { g0: 0.45, kE: 0.97, bB: 0.06, e0: 5.0, sv: [1000, 450, 250, 150], tg: [45, 55], cs: 0.5 },
              { g0: 0.22, kE: 0.97, bB: 0.08, e0: 5.5, sv: [800, 400, 224, 140], tg: [30, 42], cs: 0.4 }, { g0: 0.12, kE: 0.69, bB: 0.08, e0: 6.0, sv: [630, 355, 200, 140], tg: [15, 28], cs: 0.3 }];
  // рифлийн байрлал (хурдан булын ирмэг → удаан булын ирмэг): fE — эндосперм салгалт, fB — хивэгний нунтаг, fph — гурил, fe — эрчим хүч (сургалтын утга)
  const DSP = { ss: { n: "Хурц → хурц (S/S)", fE: 1.08, fB: 1.35, fph: 0.9, fe: 0.9 }, sd: { n: "Хурц → мохоо (S/D)", fE: 1.04, fB: 1.15, fph: 0.95, fe: 0.95 },
                ds: { n: "Мохоо → хурц (D/S)", fE: 1.0, fB: 1.0, fph: 1.0, fe: 1.0 }, dd: { n: "Мохоо → мохоо (D/D)", fE: 0.93, fB: 0.78, fph: 1.15, fe: 1.1 } };
  const DK = Object.keys(DSP), dlab = (k) => `${k[0].toUpperCase()}/${k[1].toUpperCase()}`;
  const G = [0.6, 0.45, 0.22, 0.12], DF = [2.5, 2.5, 2.5, 2.5], DS = ["ds", "ds", "ds", "ds"];
  const wh = () => WH[oneOf(P.wh, ["hard", "soft"], "hard")], bk = () => clamp(+P.bk | 0, 0, 3), tmo = () => num(P.tm, 13, 18, 15), Fo = () => num(P.F, 2, 10, 5);
  const grade = (a) => (a <= 0.55 ? "дээд зэрэг" : a <= 0.75 ? "1-р зэрэг" : a <= 1.25 ? "2-р зэрэг" : "хар гурил");

  // --- загвар (100 кг буудайд): эндосперм E = 82, хивэг + үр хөврөл B = 18 ---
  function passF(i, w, tm) {
    const b = BK[i], d = DSP[DS[i]], s = b.g0 / G[i], dr = DF[i] / 2.5, dm = tm - w.opt;
    const rE = 1 - Math.exp(-b.kE * s ** 0.9 * d.fE * dr ** 0.3 * w.kE * clamp(1 - 0.03 * dm, 0.8, 1.15));
    const rB = Math.min(0.5, b.bB * s ** 1.3 * d.fB * dr ** 0.5 * w.kB * Math.exp(-0.35 * dm));
    return { rE, rB, ph: Math.min(0.6, w.ph * s ** 0.5 * d.fph), e: b.e0 * s ** 0.6 * d.fe * dr ** 0.5 * w.ke * (1 + 0.04 * dm) };
  }
  function balance() {
    const w = wh(), tm = tmo(), F = Fo(), eta = clamp(1 - 0.08 * Math.max(0, tm - w.opt - 0.5), 0.8, 1), st = [], br = [];
    let E = 82, B = 18, en = 0, mid = 0, sh = 0;
    for (let i = 0; i < 4; i++) {
      const f = passF(i, w, tm), feed = E + B, relE = eta * f.rE * E, relB = eta * f.rB * B, bfE = f.ph * relE, bfB = 0.2 * relB, mE = relE - bfE, mB = relB - bfB, rfE = 0.93 * mE, rfB = 0.2 * mB, ae = w.ae[i];
      st.push({ n: `B${i + 1}`, m: bfE + bfB, a: (bfE * ae + bfB * w.ab) / Math.max(1e-9, bfE + bfB) }, { n: `C${i + 1}`, m: rfE + rfB, a: (rfE * ae * 0.95 + rfB * w.ab) / Math.max(1e-9, rfE + rfB) });
      br.push({ feed, R: (relE + relB) / feed * 100, fl: bfE + bfB, cm: (mE + mB) * BK[i].cs, fm: (mE + mB) * (1 - BK[i].cs), ov: feed - relE - relB, e: f.e, ew: feed / 100 * f.e, kw: F * feed / 100 * f.e });
      en += feed / 100 * f.e; mid += mE + mB; sh += 0.07 * mE + 0.8 * mB; E -= relE; B -= relB;
    }
    let fl = 0, as = 0; for (const s of st) { fl += s.m; as += s.m * s.a; }
    const srt = st.slice().sort((a, b) => a.a - b.a), cac = [[0, srt[0].a]]; let cm = 0, ca = 0;
    for (const s of srt) { cm += s.m; ca += s.m * s.a; cac.push([+cm.toFixed(2), +(ca / cm).toFixed(3)]); }
    let pat = 0; for (let i = 1; i < cac.length; i++) if (cac[i][1] <= 0.55) pat = cac[i][0]; else { const [x0, y0] = cac[i - 1], [x1, y1] = cac[i]; if (y0 <= 0.55) pat = x0 + (x1 - x0) * (0.55 - y0) / ((y1 - y0) || 1); break; }
    return { st, br, fl, ash: as / Math.max(1e-9, fl), bran: E + B, sh, mid, en: en + mid / 100 * 16 + 8, enB: en, enR: mid / 100 * 16, cac, pat, eta };
  }

  /* ---- 3D: хоёр давхар вальцан станок (B1/B2, B3/B4), пневмо хоолой, планзихтер, бүтээгдэхүүний сав, HMI, лабын шигшүүр ---- */
  const pairX = (i) => STD[i >> 1] + (i & 1 ? 0.75 : -0.75);
  for (const sx of STD) { X.add(X.rbox(2.9, 1.0, 1.7, 0.05, "#e5e7eb", { r: 0.5 }), sx, 0, 0); X.add(X.rbox(2.9, 1.2, 1.7, 0.05, own(X, "#cbd5e1", { op: 0.22, side: true })), sx, 1.0, 0); X.add(X.rbox(2.9, 0.08, 1.7, 0.03, "#94a3b8", { m: 0.5 }), sx, 2.2, 0); }
  for (let i = 0; i < 4; i++) X.add(X.cyl(0.2, 0.2, 0.7, own(X, "#e2e8f0", { op: 0.35, side: true }), { open: true }), pairX(i), 2.28, 0);
  const [fcv, fc] = canvas(512, 64); fc.fillStyle = "#c3ccd6"; fc.fillRect(0, 0, 512, 64); fc.fillStyle = "#5b6672"; for (let x = 0; x < 512; x += 8) fc.fillRect(x, 0, 3, 64);
  const ftex = ctex(fcv); ftex.wrapS = T.RepeatWrapping; ftex.repeat.set(3, 1);
  const rgeo = new T.CylinderGeometry(RR, RR, RL, 40, 1), rmat = own(X, "#ffffff", { r: 0.32, m: 0.85, map: ftex }), rolls = [];
  for (let k = 0; k < 8; k++) { const r = new T.Mesh(rgeo, rmat); r.rotation.x = Math.PI / 2; X.g.add(r); rolls.push(r); }
  const hl = X.add(X.box(1.45, 0.03, RL + 0.15, own(X, "#facc15", { e: "#facc15", ei: 0.8, op: 0.55 })), 0, 1.02, 0);
  function placeRolls() { for (let i = 0; i < 4; i++) { const gv = 0.03 + G[i] * 0.1; rolls[i * 2].position.set(pairX(i) - RR - gv / 2, RY, 0); rolls[i * 2 + 1].position.set(pairX(i) + RR + gv / 2, RY, 0); } hl.position.x = pairX(bk()); }
  for (const sx of STD) X.add(X.tube([[sx + 1.2, 0.6, -0.95], [sx + 1.2, 3.5, -0.95], [sx + 1.6, 4.2, -0.9], [SFX - 0.9, 4.2, -0.45], [SFX - 0.4, 3.65, -0.2]], 0.07, "#94a3b8", { r: 0.4, m: 0.6 }));
  for (const dx of [-1.6, 1.6]) X.add(X.box(0.12, 4.7, 0.12, "#475569", { m: 0.5 }), SFX + dx, 0, -0.95); X.add(X.box(3.4, 0.14, 0.2, "#475569", { m: 0.5 }), SFX, 4.7, -0.95);
  const sf = new T.Group(); sf.position.set(SFX, 1.25, 0); X.g.add(sf);
  sf.add(X.rbox(2.6, 2.2, 1.8, 0.06, "#f1f5f9", { r: 0.6 }));
  const [scv, sc] = canvas(512, 432), stex = ctex(scv), face = new T.Mesh(new T.PlaneGeometry(2.4, 2.02), new T.MeshBasicMaterial({ map: stex, toneMapped: false })); face.position.set(0, 1.1, 0.91); sf.add(face);
  for (const [dx, dz] of [[-1.1, -0.7], [1.1, -0.7], [-1.1, 0.7], [1.1, 0.7]]) { const c = X.cyl(0.025, 0.025, 1.3, "#94a3b8", { m: 0.6 }); c.position.set(dx, 2.2, dz); sf.add(c); }
  const SC = ["#8b5a2b", "#e7c98f", "#f5e6c4", "#ffffff"], SN = ["Дараагийн бутлалт", "Цэвэршүүлэгч", "C систем", "Гурил"];
  for (let k = 0; k < 4; k++) { const sp = X.cyl(0.08, 0.08, 0.55, "#cbd5e1", { m: 0.6 }); sp.position.set(-0.9 + k * 0.6, -0.55, 0.45); sf.add(sp); X.tag(X.add(X.cyl(0.26, 0.22, 0.5, SC[k], { r: 0.85 }), SFX - 0.9 + k * 0.6, 0, 1.6), SN[k]); }
  const pn = panel(X, 3.2, 1.9, 0.5, { px: 1024 }); X.add(pn.g, 0.9, 0, -2.5);
  X.add(X.rbox(1.2, 0.5, 1.0, 0.04, "#334155", { r: 0.5 }), 0.6, 0, 2.3); const ts = X.add(X.cyl(0.32, 0.32, 0.22, own(X, STEEL, { r: 0.3, m: 0.8 })), 0.6, 0.5, 2.3);
  X.label("Вальцан станок B1 · B2", [STD[0], 2.95, 0]); X.label("Вальцан станок B3 · B4", [STD[1], 2.95, 0]); X.label("Планзихтер", [SFX, 4.95, -0.9]); X.label("Лабын шигшүүр (release)", [0.6, 1.05, 2.3]);
  X.label("Бүтээгдэхүүн: хивэг·крупк·C·гурил", [SFX, 0.85, 1.7]);
  // бөөмс: тэжээл → булны завсар → доод юүлүүр (pair, phase, x-ийн хазайлт)
  const gp = dots(X, NPT, 0.07), ph = new Float32Array(NPT), jx = new Float32Array(NPT), sp2 = dots(X, 80, 0.07), ph2 = new Float32Array(80);
  { const r0 = rng(91); for (let i = 0; i < NPT; i++) { ph[i] = r0(); jx[i] = (r0() - 0.5) * 0.3; } for (let i = 0; i < 80; i++) { ph2[i] = r0(); const c = X.col(SC[i % 4]); sp2.c[i * 3] = c.r; sp2.c[i * 3 + 1] = c.g; sp2.c[i * 3 + 2] = c.b; } }
  gp.p.visible = false; sp2.p.visible = false;
  const ov = X.overlay({ title: "Планзихтерийн урсгалын схем", w: 320, h: 300, hidden: true });

  let seed = 1, BAL = null, anim = null, test = null, nRun = 0, prevC = null, spin = 0, flowSeen = false, relDone = new Uint8Array(4);
  const g8 = gate(8), cW = X.col("#c08a3e"), cF = X.col("#f5efe0");
  function drawFace() {
    const i = bk(), b = BK[i], r = BAL.br[i];
    sc.fillStyle = "#e2e8f0"; sc.fillRect(0, 0, 512, 432); txt(sc, `B${i + 1} хэсэг: шигшүүр, мкм`, 256, 30, { a: "center", f: F(30, 800), c: "#0f172a" });
    const v = [r.ov, r.cm, r.fm, r.fl], lb = [`> ${b.sv[0]}`, `${b.sv[1]}–${b.sv[0]}`, `${b.sv[3]}–${b.sv[1]}`, `< ${b.sv[3]}`];
    for (let k = 0; k < 4; k++) { const y = 70 + k * 88; sc.fillStyle = SC[k]; sc.fillRect(24, y, 464, 70); sc.strokeStyle = "#64748b"; sc.lineWidth = 3; sc.strokeRect(24, y, 464, 70);
      txt(sc, lb[k], 40, y + 35, { f: F(28, 800), c: k ? "#1e293b" : "#fff7ed" }); txt(sc, `${nf(v[k], 1)} %`, 472, y + 35, { a: "right", f: F(28, 800), c: k ? "#1e293b" : "#fff7ed" }); }
    stex.needsUpdate = true;
  }
  function draw() {
    const b = BAL, w = wh(), sel = bk();
    pn.scr.set((c, W, H) => {
      txt(c, `ВАЛЬЦАН ТЭЭРЭМ · ${w.n} · ${nf(tmo(), 2)} % · ${nf(Fo(), 1)} т/ц`, 20, 28, { f: F(24, 800), c: "#e2e8f0", mw: W - 40 });
      const xs = [20, 110, 250, 360, 490, 650, 830]; ["", "Завсар, мм", "D", "Рифль", "Release, %", "Зорилт, %", "Бул, кВт"].forEach((s, i) => txt(c, s, xs[i], 72, { f: F(19, 700), c: "#94a3b8" }));
      for (let i = 0; i < 4; i++) { const y = 112 + i * 46, r = b.br[i], ok = r.R >= BK[i].tg[0] && r.R <= BK[i].tg[1], o = { f: F(22, 700), c: "#e2e8f0" };
        if (i === sel) { c.fillStyle = "rgba(250,204,21,.15)"; c.fillRect(10, y - 21, W - 20, 42); }
        txt(c, `B${i + 1}`, 20, y, { f: F(23, 800), c: i === sel ? "#facc15" : "#e2e8f0" }); txt(c, nf(G[i], 2), 110, y, o); txt(c, `${nf(DF[i], 2)}:1`, 250, y, o); txt(c, dlab(DS[i]), 360, y, o);
        txt(c, nf(r.R, 1), 490, y, { f: F(22, 800), c: ok ? "#4ade80" : "#f87171" }); txt(c, `${BK[i].tg[0]}–${BK[i].tg[1]}`, 650, y, o); txt(c, nf(r.kw, 1), 830, y, { f: F(22, 800), c: r.kw > PW ? "#f87171" : "#e2e8f0" }); }
      txt(c, `Гурилын гарц ${nf(b.fl, 1)} % · үнслэг ${nf(b.ash, 2)} % (${grade(b.ash)})`, 20, H - 70, { f: F(24, 800), c: "#a7f3d0", mw: W - 40 });
      txt(c, `Хувийн эрчим хүч ${nf(b.en, 1)} кВт·ц/т · хивэг ${nf(b.bran, 1)} % · ${anim ? "АЖИЛЛАЖ БАЙНА" : test ? "СОРИЛ" : "БЭЛЭН"}`, 20, H - 30, { f: F(22, 700), c: "#cbd5e1", mw: W - 40 });
    });
  }
  function drawFlow() {
    const g = ov.ctx, W = ov.W, H = ov.H, i = bk(), b = BK[i], r = BAL.br[i];
    g.fillStyle = "#0b1220"; g.fillRect(0, 0, W, H);
    txt(g, `B${i + 1}: тэжээл ${nf(r.feed, 1)} % → release ${nf(r.R, 1)} %`, 10, 16, { f: F(16, 800), c: "#38bdf8", mw: W - 20 });
    const dst = [i < 3 ? `B${i + 2} бутлалт` : "Хивэг (финишер)", "Цэвэршүүлэгч → C", "C систем (гөлгөр бул)", `B${i + 1} гурил`], v = [r.ov, r.cm, r.fm, r.fl], lb = [`> ${b.sv[0]}`, `> ${b.sv[1]}`, `> ${b.sv[3]}`, `< ${b.sv[3]}`];
    for (let k = 0; k < 4; k++) { const y = 46 + k * 52; g.fillStyle = SC[k]; g.fillRect(10, y, 86, 38); txt(g, lb[k], 53, y + 19, { a: "center", f: F(16, 800), c: k ? "#1e293b" : "#fff7ed" });
      g.strokeStyle = "#94a3b8"; g.lineWidth = 2; g.beginPath(); g.moveTo(98, y + 19); g.lineTo(122, y + 19); g.stroke(); g.beginPath(); g.moveTo(122, y + 13); g.lineTo(130, y + 19); g.lineTo(122, y + 25); g.fill();
      txt(g, dst[k], 136, y + 10, { f: F(16, 700), c: "#e2e8f0", mw: W - 146 }); txt(g, `${nf(v[k], 1)} % буудайгаас`, 136, y + 30, { f: F(16, 600), c: "#94a3b8", mw: W - 146 }); }
    txt(g, `Шигшүүр мкм · зорилт ${b.tg[0]}–${b.tg[1]} %`, 10, H - 46, { f: F(16, 700), c: "#cbd5e1", mw: W - 20 });
    txt(g, `Нийт гарц ${nf(BAL.fl, 1)} %, үнслэг ${nf(BAL.ash, 2)} %`, 10, H - 20, { f: F(16, 700), c: "#a7f3d0", mw: W - 20 });
  }
  function setChart() {
    const b = BAL;
    if (P.cv === "rel") { X.chartCfg({ x: "Бутлалт", y: "Release, %", type: "line", series: [], lines: [] }); X.bars(b.br.map((r, i) => [`B${i + 1} (${BK[i].tg[0]}–${BK[i].tg[1]})`, +r.R.toFixed(1), r.R >= BK[i].tg[0] && r.R <= BK[i].tg[1] ? "#16a34a" : "#dc2626"])); return; }
    if (P.cv === "en") { X.chartCfg({ x: "Хэсэг", y: "кВт·ц / т буудай", type: "line", series: [], lines: [] }); X.bars(b.br.map((r, i) => [`B${i + 1}`, +r.ew.toFixed(2), r.kw > PW ? "#dc2626" : "#2563eb"]).concat([["C систем", +b.enR.toFixed(2), "#7c3aed"], ["Шигшүүр, пневмо", 8, "#64748b"]])); return; }
    X.bars(null); X.chartCfg({ x: "Хуримтлагдсан гурилын гарц, % (буудайгаас)", y: "Хуримтлагдсан үнслэг, %", type: "both", xr: [0, 85], yr: [0.3, 1.4], series: [{ n: "Одоогийн тохиргоо", c: "#2563eb" }, { n: "Өмнөх ажиллуулалт", c: "#94a3b8" }], lines: [{ y: 0.55, n: "Дээд зэрэг ≤ 0.55 %", c: "#16a34a" }, { y: 0.75, n: "1-р зэрэг ≤ 0.75 %", c: "#d97706" }] });
    X.plotSet(0, b.cac.slice(1)); X.plotSet(1, prevC || []);
  }
  const upd = () => { BAL = balance(); placeRolls(); draw(); drawFace(); setChart(); if (!ov.el.hidden) drawFlow(); };
  const cfg = () => G.map((g, i) => `${nf(g, 2)}/${nf(DF[i], 1)}/${dlab(DS[i])}`).join(" · ");
  function finishRun() {
    anim = null; nRun++; const b = BAL, inB = b.br.every((r, i) => r.R >= BK[i].tg[0] && r.R <= BK[i].tg[1]), over = b.br.some((r) => r.kw > PW);
    X.row([`Тээрэм №${nRun}`, `${tmo()} % · ${cfg()}`, b.br.map((r) => nf(r.R, 0)).join("/"), +nf(b.fl, 1), +nf(b.ash, 3), +nf(b.en, 1), grade(b.ash)]);
    const s = [[inB, 30, "B1–B4-ийн release бүгд зорилтод"], [b.fl >= 74, 20, `Гурилын гарц ≥ 74 % (${nf(b.fl, 1)} %)`], [b.ash <= 0.55, 20, `Үнслэг ≤ 0.55 % — дээд зэрэг (${nf(b.ash, 3)} %)`],
      [b.en <= 32, 15, `Хувийн эрчим хүч ≤ 32 кВт·ц/т (${nf(b.en, 1)})`], [!over, 15, "Бул бүрийн чадал ≤ 30 кВт (хэт ачаалалгүй)"]];
    let sum = 0; const li = s.map(([ok, p, t]) => { if (ok) sum += p; return `<li>${ok ? "✔" : "✘"} ${t} (${ok ? p : 0}/${p})</li>`; }).join("");
    const tip = []; b.br.forEach((r, i) => { if (r.R < BK[i].tg[0]) tip.push(`B${i + 1} release бага — завсрыг багасга эсвэл хурдны зөрүүг өсгө.`); else if (r.R > BK[i].tg[1]) tip.push(`B${i + 1} хэт бутлаж байна — завсрыг нэм (хивэг нунтаглагдаж үнслэг өснө).`); });
    if (tmo() < wh().opt - 0.75) tip.push(`Чийг бага — хивэг хэврэг болж нунтаглагдана; ${wh().opt} % орчим чийгжүүл.`); if (tmo() > wh().opt + 0.75) tip.push("Чийг их — шигшүүр бөглөрч (η = " + nf(b.eta * 100, 0) + " %) эрчим хүч өснө.");
    X.result(`<b>Оноо: ${sum}/100</b><ul>${li}</ul><p>Дээд зэргийн (≤ 0.55 %) гурилын хамгийн их гарц ${nf(b.pat, 1)} % (хуримтлагдсан үнслэгийн муруйгаар). Хивэг ${nf(b.bran, 1)} %, шорт ${nf(b.sh, 1)} %. ${tip.join(" ")}</p>`);
    prevC = b.cac.slice(1); setChart(); draw(); X.step(3); X.step(4);
  }
  function finishTest() {
    const i = test.i, r = BAL.br[i], m = r.R + 0.8 * rng(seed + nRun * 131 + i * 17 + relDone[i] * 7).g(), b = BK[i]; test = null; relDone[i]++;
    X.row([`Release B${i + 1}`, `${nf(G[i], 2)} мм · ${nf(DF[i], 2)}:1 · ${dlab(DS[i])} · ${b.sv[0]} мкм`, nf(m, 1), "—", "—", +nf(r.e, 2), m < b.tg[0] ? "бага" : m > b.tg[1] ? "их" : "зорилтод"]);
    X.note(`B${i + 1}: 100 г дээж, ${b.sv[0]} мкм шигшүүрээр 1 мин → release ${nf(m, 1)} % (зорилт ${b.tg[0]}–${b.tg[1]} %).`, m < b.tg[0] || m > b.tg[1]); X.step(1); draw();
  }
  const I = {
    title: "Гурилын вальцан тээрэм: бутлалтын release, рифль, планзихтер, гурилын гарц ба үнслэг",
    goal: "Улаан буудайн гурилын тээрмийн <b>бутлалтын систем</b> (B1–B4)-ийн хос булын <b>завсар</b>, <b>хурдны зөрүү</b>, <b>рифлийн байрлал</b> (S/S, S/D, D/S, D/D) ба чийгжүүлэлтийг тохируулж бутлалт бүрийн <b>release %</b>-ийг лабын шигшүүрээр хэмжин зорилтод оруулах; <b>планзихтер</b>ийн шигшүүрээр бүтээгдэхүүний урсгалыг (дараагийн бутлалт, крупк, C систем, гурил) шалгах; тээрмийн балансаар <b>гурилын гарц</b>, <b>үнслэг</b>, хуримтлагдсан үнслэгийн муруй, <b>кВт·ц/т</b>-ийг тооцож гурилын зэргийг тогтоох.",
    kit: ["Хоёр давхар вальцан станок (B1/B2, B3/B4), рифльтэй бул Ø250 × 1000 мм", "Планзихтер (шигшүүрийн хүрээ 1000 … 140 мкм)", "Лабын шигшүүр ба сэгсрэгч, 0.01 г жин", "Муфель зуух 900 °C (үнслэг, ISO 2171)", "Чийг хэмжигч, чийгжүүлэгч шнек", "Ваттметр (бул бүрийн чадал)"],
    theory: "<p><b>Бутлалт (break):</b> хос рифльтэй бул ялгаатай хурдаар (D = n<sub>хурдан</sub>/n<sub>удаан</sub> ≈ 2.5:1) эргэж хивэгнээс эндоспермийг хусч салгана. <b>Release</b> = тэжээлээс тухайн бутлалтын дээд шигшүүрээр нэвтэрсэн хувь (лабын шигшүүр, 100 г, 1 мин). Завсар багасах, D өсөхөд release өснө; хэт бутлалт хивэгийг нунтаглаж гурилын үнслэгийг нэмнэ. Рифль: хурц → хурц (S/S) — хусалт их, release өндөр, эрчим бага ч хивэгний нунтаг их; мохоо → мохоо (D/D) — бутлалт, хивэг том ширхэгтэй үлдэнэ, эрчим их.</p>" +
      "<p><b>Планзихтер:</b> бутлалтын бүтээгдэхүүнийг шигшүүрээр дараагийн бутлалт (дээгүүр), бүдүүн крупк → цэвэршүүлэгч, нарийн крупк/дунст → C (гөлгөр булны нарийн нунтаглалт), гурил (&lt; 140–150 мкм) болгон ангилна. C систем эндоспермийн ~93 %-ийг гурил болгож, цэвэршүүлэгч хивэгний ширхгийн ~80 %-ийг ялгана.</p>" +
      "<p><b>Гарц ба үнслэг:</b> гурилын гарц = Σ гурилын урсгал / буудай · 100 %. Үнслэг (ISO 2171) = Σ m<sub>i</sub>a<sub>i</sub>/Σ m<sub>i</sub>; эндосперм 0.35–0.6 %, хивэг ~5.5–6 %. Урсгалуудыг үнслэгээр эрэмбэлж хуримтлуулсан муруйгаас зэрэг бүрийн (дээд ≤ 0.55 %, 1-р ≤ 0.75 %, 2-р ≤ 1.25 % — сургалтын утга) хамгийн их гарцыг олно. Чийгжүүлэлт (хатуу 16–16.5 %, зөөлөн 14.5–15 %) хивэгийг уян болгоно. Хувийн эрчим хүч = Σ тэжээл·e<sub>i</sub> + C систем (16 кВт·ц/т крупк) + шигшүүр, пневмо (8 кВт·ц/т). (коэффициентүүд — сургалтын)</p>",
    safety: "Булны завсар, рифлийг зөвхөн станок зогсож, LOTO хийсний дараа шалгана; эргэж буй булны хавчих цэг рүү гар, хувцас бүү ойртуул; гурилын тоос тэсрэх аюултай (ATEX бүс) — оч гаргах хэрэгсэл хориотой, тоос сорох систем асаалттай; соронзон тусгаарлагчаар төмөр хольцыг барина; сонсгол хамгаалах хэрэгсэл (≥ 85 дБ).",
    steps: ["Буудай, чийгжүүлэлтийг сонгож бутлалт бүрийн завсар, хурдны зөрүү, рифлийг тохируул", "Лабын шигшүүрээр бутлалт бүрийн release-ийг хэмжиж зорилтод оруул", "Планзихтерийн урсгалын схемээр бүтээгдэхүүний урсгалыг шалга", "Тээрмийг ажиллуулж гурилын гарц, үнслэг, эрчим хүчийг хэмж", "Хуримтлагдсан үнслэгийн муруйгаар гурилын зэргийг тогтоо"],
    params: [
      { k: "wh", n: "Буудай", opts: Object.entries(WH).map(([k, v]) => [k, `${v.n} (чийг ${v.opt} %)`]), v: "hard" },
      { k: "tm", n: "Чийгжүүлэлт (24 ц амраах)", u: "%", min: 13, max: 18, step: 0.25, v: 15 },
      { k: "bk", n: "Тохируулах бутлалт", opts: [["0", "B1 — 1-р бутлалт"], ["1", "B2 — 2-р бутлалт"], ["2", "B3 — 3-р бутлалт"], ["3", "B4 — 4-р бутлалт"]], v: "0" },
      { k: "gap", n: "Булны завсар", u: "мм", min: 0.05, max: 1.5, step: 0.01, v: 0.6 },
      { k: "dif", n: "Хурдны зөрүү (хурдан : удаан)", u: ":1", min: 1.25, max: 3.5, step: 0.25, v: 2.5 },
      { k: "dsp", n: "Рифлийн байрлал", opts: DK.map((k) => [k, DSP[k].n]), v: "ds" },
      { k: "F", n: "Тэжээл (хос бул тус бүр)", u: "т/ц", min: 2, max: 10, step: 0.5, v: 5 },
      { k: "cv", n: "График", opts: [["cac", "Хуримтлагдсан үнслэгийн муруй"], ["rel", "Бутлалтын release"], ["en", "Хувийн эрчим хүч"]], v: "cac" },
    ],
    actions: [{ k: "run", n: "Тээрмийг ажиллуулах (баланс)", pri: true, icon: "play" }, { k: "rel", n: "Release сорил (сонгосон бутлалт)", icon: "search" }, { k: "flow", n: "Планзихтерийн схем", icon: "eye" }],
    chart: { x: "Гарц, %", y: "Үнслэг, %", type: "both", series: [{ n: "Одоогийн" }] },
    cols: ["Сорил", "Тохиргоо", "Release, %", "Гурилын гарц, %", "Үнслэг, %", "Эрчим, кВт·ц/т", "Дүгнэлт"],
    view: { pos: [0.2, 5.6, 10.4], target: [0, 1.7, 0] },
    reset() { seed = newSeed(); G.splice(0, 4, 0.6, 0.45, 0.22, 0.12); DF.fill(2.5); DS.fill("ds"); anim = null; test = null; nRun = 0; prevC = null; flowSeen = false; relDone.fill(0);
      X.setParam("bk", "0"); X.setParam("gap", G[0]); X.setParam("dif", DF[0]); X.setParam("dsp", DS[0]); ov.show(false); upd(); X.result(null); },
    onParam(k) {
      const i = bk();
      if (k === "bk") { X.setParam("gap", G[i]); X.setParam("dif", DF[i]); X.setParam("dsp", DS[i]); }
      else if (k === "gap") G[i] = num(P.gap, 0.05, 1.5, BK[i].g0); else if (k === "dif") DF[i] = num(P.dif, 1.25, 3.5, 2.5); else if (k === "dsp") DS[i] = oneOf(P.dsp, DK, "ds");
      upd(); if (k !== "cv" && k !== "bk") X.step(0);
    },
    onAction(k) {
      if (k === "flow") { flowSeen = true; drawFlow(); ov.show(true); X.step(2); return; }
      if (anim || test) return;
      if (k === "rel") { test = { i: bk(), t: 0 }; draw(); }
      else if (k === "run") { anim = { t: 0 }; draw(); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); const on = !!anim, sel = bk();
      spin += dt * (on ? 9 : 2.5);
      for (let i = 0; i < 4; i++) { rolls[i * 2].rotation.y = spin; rolls[i * 2 + 1].rotation.y = -spin / DF[i]; }
      if (anim) {
        anim.t = Math.min(1, anim.t + dt / 3.5); const a = anim.t * TAU * 9; sf.position.set(SFX + Math.cos(a) * 0.05, 1.25, Math.sin(a) * 0.05);
        for (let i = 0; i < NPT; i++) { ph[i] = (ph[i] + dt * 0.9) % 1; const p = ph[i], k = i & 3, x0 = pairX(k), y = 2.7 - p * 1.75, x = x0 + jx[i] * (y > RY ? (y - RY) / 1.15 : 0.15);
          gp.a[i * 3] = x; gp.a[i * 3 + 1] = y; gp.a[i * 3 + 2] = (i % 7 - 3) * 0.12; const c = y > RY ? cW : cF; gp.c[i * 3] = c.r; gp.c[i * 3 + 1] = c.g; gp.c[i * 3 + 2] = c.b; }
        gp.upd();
        for (let i = 0; i < 80; i++) { ph2[i] = (ph2[i] + dt * 1.2) % 1; const k = i & 3; sp2.a[i * 3] = SFX - 0.9 + k * 0.6 + ((i >> 2) % 3 - 1) * 0.04; sp2.a[i * 3 + 1] = 0.7 - ph2[i] * 0.25; sp2.a[i * 3 + 2] = 1.6; } sp2.upd();
        if (anim.t >= 1) { sf.position.set(SFX, 1.25, 0); finishRun(); }
      }
      gp.p.visible = on; sp2.p.visible = on;
      if (test) { test.t += dt / 2; ts.position.x = 0.6 + Math.sin(test.t * 80) * 0.03; ts.position.z = 2.3 + Math.cos(test.t * 70) * 0.03; if (test.t >= 1) { ts.position.set(0.6, 0.5, 2.3); finishTest(); } }
      if (g8(dt) && (anim || test)) draw();
      hl.position.x = pairX(sel);
    },
    read() { const b = BAL || balance(), i = bk(), r = b.br[i]; return [[`B${i + 1} release`, nf(r.R, 1), "%"], [`B${i + 1} булны чадал`, nf(r.kw, 1), "кВт"], ["Гурилын гарц", nf(b.fl, 1), "%"], ["Үнслэг", nf(b.ash, 3), "%"], ["Хувийн эрчим хүч", nf(b.en, 1), "кВт·ц/т"], ["Дээд зэргийн гарц", nf(b.pat, 1), "%"]]; },
    busy: () => !!(anim || test),
    snap: () => ({ seed, g: G.slice(), d: DF.slice(), s: DS.slice(), n: nRun, a: anim ? +anim.t.toFixed(3) : -1, ti: test ? test.i : -1, tt: test ? +test.t.toFixed(3) : 0, pc: prevC, rd: Array.from(relDone) }),
    load(s) {
      if (!s) return; seed = (+s.seed >>> 0) || seed; nRun = clamp(fin(+s.n, 0) | 0, 0, 1e5);
      if (Array.isArray(s.g) && s.g.length === 4) for (let i = 0; i < 4; i++) G[i] = num(s.g[i], 0.05, 1.5, G[i]);
      if (Array.isArray(s.d) && s.d.length === 4) for (let i = 0; i < 4; i++) DF[i] = num(s.d[i], 1.25, 3.5, DF[i]);
      if (Array.isArray(s.s) && s.s.length === 4) for (let i = 0; i < 4; i++) DS[i] = oneOf(s.s[i], DK, DS[i]);
      if (Array.isArray(s.rd)) for (let i = 0; i < 4; i++) relDone[i] = clamp(fin(+s.rd[i], 0) | 0, 0, 255);
      prevC = Array.isArray(s.pc) ? s.pc.slice(0, 9).filter(Array.isArray).map(([x, y]) => [num(x, 0, 100, 0), num(y, 0, 10, 0)]) : null;
      const a = fin(+s.a, -1); if (a >= 0) { if (!anim) anim = { t: 0 }; anim.t = Math.max(anim.t, clamp(a, 0, 1)); } else anim = null;
      const ti = fin(+s.ti, -1) | 0; if (ti >= 0 && ti < 4) { if (!test || test.i !== ti) test = { i: ti, t: 0 }; test.t = Math.max(test.t, clamp(fin(+s.tt, 0), 0, 1)); } else test = null;
      const i = bk(); X.setParam("gap", G[i]); X.setParam("dif", DF[i]); X.setParam("dsp", DS[i]); upd();
    },
    dispose() { rgeo.dispose(); rmat.dispose(); ftex.dispose(); stex.dispose(); face.geometry.dispose(); face.material.dispose(); },
  };
  return I;
};

/* ======================= hx — HTST ялтсан пастержуулагч: регенерац, LMTD/ε-NTU, барих хоолой, бохирдол ======================= */
M.hx = (X) => {
  const P = X.p, CPM = 3.93, CPW = 4.19, AP = 0.14, DH = 0.0475, PY = 0.45, NMAX = 320, X0 = -4.5;
  // рам, ялтсууд (InstancedMesh), холбох хавтан
  X.add(X.box(0.28, 2.9, 1.35, "#475569", { r: 0.5, m: 0.4 }), X0 - 0.2, 0.3, 0);
  const fol = X.box(0.2, 2.7, 1.25, "#64748b", { r: 0.5, m: 0.4 }); X.add(fol, 0, 0.35, 0);
  X.add(X.box(0.3, 3.3, 0.6, "#475569", { r: 0.5, m: 0.4 }), 3.0, 0, 0);
  for (const y of [3.15, 0.42]) X.add(hc(X, 0.07, 0.07, 3.0 - X0 + 0.4, "#cbd5e1", SS, X0 - 0.3), 0, y, 0);
  const pl = imesh(X, new T.BoxGeometry(0.022, 2.35, 1.05), own(X, "#ffffff", { r: 0.35, m: 0.7 }), NMAX);
  { const w = X.col("#ffffff"); for (let i = 0; i < NMAX; i++) pl.setColorAt(i, w); }
  const conn = [0, 1].map(() => { const b = X.box(0.12, 2.6, 1.2, "#94a3b8", { r: 0.4, m: 0.6 }); X.g.add(b); return b; });
  const heat = pal(X, HEAT);
  // балансын сав, барих хоолой (өгсөх налуутай могой хэлбэр), FDV, халуун усны блок
  X.add(X.cyl(0.6, 0.6, 1.3, STEEL, SS), -6.6, 0.6, 0.6); X.add(X.cyl(0.1, 0.6, 0.6, STEEL, SS), -6.6, 0.0, 0.6);
  const hp = []; for (let k = 0; k < 6; k++) { const y = 1.0 + k * 0.32, a = k % 2 ? 1.6 : -1.6; hp.push([-a, y, -1.9], [a, y + 0.16, -1.9]); }
  X.add(X.tube(hp, 0.08, STEEL, { r: 0.3, m: 0.8, seg: 160 }));
  const fdvM = own(X, "#22c55e", { e: "#22c55e", ei: 1.2 }); X.add(X.sphere(0.2, STEEL, SS), 2.2, 2.95, -1.9); X.add(X.cyl(0.11, 0.11, 0.6, "#1d4ed8", SS), 2.2, 3.1, -1.9);
  const lamp = X.sphere(0.1, fdvM); X.add(lamp, 2.2, 3.8, -1.9);
  X.add(X.tube([[2.2, 2.95, -1.9], [1.6, 3.7, -2.6], [-3.0, 3.7, -2.7], [-6.0, 3.2, -1.0], [-6.6, 2.0, 0.4]], 0.05, "#ef4444", { r: 0.5, seg: 96 }));
  X.add(X.cyl(0.55, 0.55, 1.3, "#b91c1c", { r: 0.5, m: 0.3 }), 4.2, 0, 1.4);
  X.label("Балансын сав", [-6.6, 2.2, 0.6]); X.label("Барих хоолой", [-1.9, 2.9, -1.9]); X.label("FDV (урсгал эргүүлэх хавхлага)", [2.2, 4.2, -1.9]); X.label("Халуун усны блок", [4.2, 1.6, 1.4]);
  const sl = ["Регенерац", "Халаалт", "Хөргөлт"].map((t) => X.label(t, [0, 3.5, 0.6]));
  const tt = [[X0 - 0.2, 3.3, 0.7], [0, 0.2, 0.8], [2.2, 2.5, -1.5], [0, 0.2, 0.8]].map((p) => X.label("", p.slice()));
  const pn = panel(X, 2.8, 1.75, 0.5, { px: 768 }); X.add(pn.g, 5.4, 0, -1.2, -0.5);

  const cf = (ntu, cr) => cr > 0.999 ? ntu / (1 + ntu) : (1 - Math.exp(-ntu * (1 - cr))) / (1 - cr * Math.exp(-ntu * (1 - cr)));
  function ss(Thw, Rf) {
    const Q = +P.Q, m = Q * 1.03 / 3600, Cm = m * CPM, fq = Math.pow(Q / 6000, 0.6), tin = +P.tin;
    const Ur = 2.8 * fq, Uh = 1 / (1 / (3.6 * fq) + Rf), Uc = 3.2 * fq, NTUr = Ur * +P.nreg * AP / Cm, eR = NTUr / (1 + NTUr);
    const Ch = 1.2 * m * CPW, eH = cf(Uh * +P.nheat * AP / Cm, Cm / Ch), Cc = 2.0 * m * CPW, eC = cf(Uc * +P.ncool * AP / Cm, Cm / Cc);
    const Tp = ((1 - eH) * (tin * (1 - eR) - 0.4 * eR) + eH * Thw) / (1 - (1 - eH) * eR), Th = Tp - 0.4, Tr = tin + eR * (Th - tin), Tpr = Th - (Tr - tin), To = Tpr - eC * (Tpr - 1.5);
    const A = Math.PI * DH * DH / 4, v = Q / 1000 / 3600 / A, Re = 1030 * v * DH / 0.45e-3, kf = Re < 2100 ? 2 : 1.22, tmean = +P.lh / v;
    const fq2 = Math.pow(Q / 6000, 1.8), dRg = 0.0045 * +P.nreg * fq2, dpc = 0.0045 * +P.ncool * fq2, pRaw = 2.4 - 0.5 * dRg, pPas = +P.bp + dpc + 0.5 * dRg;
    return { m, Cm, Ur, Uh, eR, eH, eC, Tr, Tp, Th, Tpr, To, Qh: Cm * (Tp - Tr), Qs: Cm * (Tr - tin), Qc: Cm * (Tpr - To), v, Re, tmean, tmin: tmean / kf, Thwo: Thw - Cm * (Tp - Tr) / Ch, Tcwo: 1.5 + Cm * (Tpr - To) / Cc, dp: pPas - pRaw };
  }
  // tick-ийн хөнгөн хувилбар (объект үүсгэхгүй): lTh — барих хоолойн төгсгөлийн T, lNeed — шаардлагатай халуун усны T
  let lTh = 0, lNeed = 0;
  function lean(Thw, Rf) {
    const Q = +P.Q, m = Q * 1.03 / 3600, Cm = m * CPM, fq = Math.pow(Q / 6000, 0.6), tin = +P.tin, ntr = 2.8 * fq * +P.nreg * AP / Cm, eR = ntr / (1 + ntr);
    const eH = cf(1 / (1 / (3.6 * fq) + Rf) * +P.nheat * AP / Cm, Cm / (1.2 * m * CPW)), Tp = ((1 - eH) * (tin * (1 - eR) - 0.4 * eR) + eH * Thw) / (1 - (1 - eH) * eR);
    lTh = Tp - 0.4; const Ts = +P.tset + 0.5, Tr = tin + eR * (Ts - 0.4 - tin); lNeed = Tr + (Ts - Tr) / eH;
  }
  function needHw(Rf) { const s = ss(80, Rf), Tp = +P.tset + 0.5, Tr = +P.tin + s.eR * (Tp - 0.4 - +P.tin); return Tr + (Tp - Tr) / s.eH; }

  let cipW = false, on = false, Rf = 0, Thw = 80, tRun = 0, div = false, nDiv = 0, tDiv = 0, vol = 0, nCip = 0, cur = null, trN = 0, trLast = -1, seed = 1;
  const trT = new Float32Array(400), trH = new Float32Array(400), trP = new Float32Array(400), tg = gate(5);
  function layout() {
    const nr = +P.nreg, nh = +P.nheat, nc = +P.ncool, tot = nr + nh + nc, pit = Math.min(0.03, 6.6 / (tot + 8)); let x = X0 + 0.05, k = 0;
    const sec = [[nr, 0], [nh, 1], [nc, 2]], xs = [];
    for (const [n, si] of sec) { const x0 = x; for (let i = 0; i < n; i++, k++) { put(pl, k, x, PY + 1.175, 0); x += pit; } xs.push((x0 + x) / 2); if (si < 2) { conn[si].position.set(x + 0.06, PY + 0.05, 0); x += 0.18; } }
    for (; k < NMAX; k++) hide(pl, k); pl.count = tot; pl.instanceMatrix.needsUpdate = true; fol.position.x = x + 0.12;
    sl.forEach((l, i) => { l.pos[0] = xs[i]; }); tt[1].pos[0] = conn[0].position.x; tt[3].pos[0] = x + 0.1; paint();
  }
  function paint() {
    const s = cur; if (!s) return; const nr = +P.nreg, nh = +P.nheat, nc = +P.ncool; let k = 0;
    for (let i = 0; i < nr; i++, k++) pl.setColorAt(k, heat(lerp((s.Tr + s.Tpr) / 2 - 10, (s.Tr + s.Tpr) / 2 + 10, i / Math.max(1, nr - 1)) / 85));
    for (let i = 0; i < nh; i++, k++) pl.setColorAt(k, heat(lerp(s.Tr, s.Tp, i / Math.max(1, nh - 1)) / 85));
    for (let i = 0; i < nc; i++, k++) pl.setColorAt(k, heat(lerp(s.Tpr, s.To, i / Math.max(1, nc - 1)) / 85));
    if (pl.instanceColor) pl.instanceColor.needsUpdate = true;
  }
  function draw() {
    const s = cur; if (!s) return;
    setL(tt[0], `TT1 ${nf(+P.tin, 1)} °C`); setL(tt[1], `TT2 ${nf(s.Tr, 1)} °C`); setL(tt[2], `TT3 ${nf(s.Th, 1)} °C`); setL(tt[3], `TT4 ${nf(s.To, 1)} °C`);
    fdvM.color.copy(X.col(div ? "#ef4444" : "#22c55e")); fdvM.emissive.copy(fdvM.color);
    pn.scr.set((c, W, H) => {
      txt(c, "HTST · ПАСТЕРЖУУЛАГЧ", 22, 30, { f: F(28, 800), c: "#e2e8f0" }); txt(c, on ? (div ? "FDV: ЭРГҮҮЛЖ БАЙНА" : "FDV: УРАГШ") : "ЗОГСОЖ БАЙНА", W - 22, 30, { a: "right", f: F(24, 800), c: on ? (div ? "#f87171" : "#4ade80") : "#94a3b8" });
      const L = [[`Пастер ${nf(s.Th, 2)} °C / тохиргоо ${+P.tset} °C`, s.Th >= +P.tset ? "#4ade80" : "#f87171"], [`Халуун ус ${nf(Thw, 1)} °C (дээд ${+P.thmax})`, Thw >= +P.thmax - 0.1 ? "#fbbf24" : "#cbd5e1"],
        [`Регенерац ${nf(s.eR * 100, 1)} % · U халаагч ${nf(s.Uh, 2)} кВт/м²K`, "#cbd5e1"], [`Бохирдол R_f ${nf(Rf * 1000, 1)}·10⁻³ м²K/кВт · ${nf(tRun, 2)} ц`, Rf > 0.15 ? "#fbbf24" : "#cbd5e1"],
        [`Эргүүлэлт ${nDiv} удаа, ${nf(tDiv / 60, 1)} мин · гарц ${nf(vol / 1000, 1)} м³`, "#93c5fd"], [`Δp (пастер − түүхий) ${nf(s.dp, 2)} бар`, s.dp >= 0.14 ? "#4ade80" : "#f87171"]];
      L.forEach(([t, col], i) => txt(c, t, 22, 78 + i * 40, { f: F(24, 700), c: col, mw: W - 44 }));
    });
  }
  function profile() {
    const s = cur; if (P.cv === "trend") return;
    X.plotSet(0, [[0, +P.tin], [1, s.Tr], [2, s.Tp], [3, s.Th], [4, s.Tpr], [5, s.To]]); X.plotSet(1, [[1, s.Thwo], [2, Thw]]); X.plotSet(2, [[4, s.Tcwo], [5, 1.5]]);
  }
  function cfgChart() {
    if (P.cv === "trend") { X.chartCfg({ x: "Ажилласан хугацаа, ц", y: "T, °C", series: [{ n: "Халуун ус", c: "#dc2626" }, { n: "Барих хоолойн төгсгөл", c: "#2563eb" }, { n: "", c: "#ffffff" }], xr: null, yr: [60, 100], lines: [{ y: +P.tset, n: "тохиргоо", c: "#16a34a" }] }); for (let i = 0; i < trN; i++) { X.plot(0, trT[i], trH[i]); X.plot(1, trT[i], trP[i]); } }
    else { X.chartCfg({ x: "0 оролт · 1 регенерац · 2 халаагч · 3 барих · 4 регенерац · 5 хөргөгч", y: "T, °C", series: [{ n: "Сүү", c: "#2563eb" }, { n: "Халуун ус", c: "#dc2626" }, { n: "Мөсөн ус", c: "#0891b2" }], xr: [0, 5], yr: [0, 100], lines: [{ y: +P.tset, n: "пастержуулах T", c: "#16a34a" }] }); profile(); }
  }
  function refresh() { cur = ss(Thw, Rf); div = on && cur.Th < +P.tset; paint(); draw(); profile(); }
  function verdict(s) { const bad = []; if (s.Th < +P.tset) bad.push("T бага → FDV"); if (s.tmin < 15) bad.push("барих < 15 с"); if (s.To > 6) bad.push("гаралт > 6 °C"); if (s.dp < 0.14) bad.push("Δp < 0.14 бар"); return bad.length ? "✗ " + bad.join(", ") : "✓ PMO шаардлага"; }

  const I = {
    title: "HTST ялтсан пастержуулагч: регенерац, ε-NTU, барих хоолой, урсгал эргүүлэх хавхлага, уургийн бохирдол",
    goal: "Регенерац–халаалт–барих хоолой–хөргөлт хэсэгтэй ялтсан дулаан солилцуурын <b>ε-NTU</b> тооцоогоор температурын профиль, <b>регенерацын хувь</b>, дулааны зарцуулалтыг тодорхойлох; барих хоолойн <b>хамгийн хурдан бөөмийн хугацааг</b> (≥ 15 с, 72 °C) давсны сорилоор шалгах; ажиллах явцад уургийн бохирдлоор U буурч халуун ус өсөх, FDV эргүүлэх хүртэлх хугацааг ажиглаж CIP-ийн давтамжийг тогтоох.",
    kit: ["Ялтсан дулаан солилцуур (0.14 м² ялтас, 3 хэсэг)", "Балансын сав, тэжээх насос, арын даралтын хавхлага", "Барих хоолой DN 50 (өгсөх налуутай)", "Урсгал эргүүлэх хавхлага (FDV), температур бичигч", "Халуун усны блок (уур → ус), мөсөн ус 1.5 °C", "Давсны уусмал ба цахилгаан дамжуулах чанарын мэдрэгч (барих хугацааны сорил)"],
    theory: "<p><b>ε-NTU:</b> NTU = U·A/C<sub>min</sub>; эсрэг урсгал ε = (1 − e<sup>−NTU(1−C<sub>r</sub>)</sup>)/(1 − C<sub>r</sub>·e<sup>−NTU(1−C<sub>r</sub>)</sup>), C<sub>r</sub> = 1 үед ε = NTU/(1 + NTU) — регенерацын хэсэг (сүү–сүү). <b>Регенерацын хувь</b> = (T<sub>рег.гар</sub> − T<sub>оролт</sub>)/(T<sub>пастер</sub> − T<sub>оролт</sub>) = ε<sub>R</sub>; хэмнэсэн дулаан Q = ṁ·c<sub>p</sub>·(T<sub>рег</sub> − T<sub>оролт</sub>). Q = U·A·LMTD-тэй адил.</p>" +
      "<p><b>Барих хоолой</b> (PMO, 21 CFR 1240.61; ISO/Codex: 72 °C, 15 с): дундаж хурд v = Q/A; хамгийн хурдан бөөмс — ламинар үед 2v, турбулент ≈ 1.22v, t<sub>min</sub> = L/(k·v). Хоолойн төгсгөлд T &lt; тохиргоо бол FDV сүүг балансын сав руу эргүүлнэ. Регенераторт пастержуулсан тал түүхий талаас ≥ 0.14 бар өндөр даралттай байна (алдагдал гарвал түүхий сүү холилдохгүй).</p>" +
      "<p><b>Бохирдол</b> (β-лактоглобулин, Kern–Seaton хэлбэр): 1/U = 1/U₀ + R<sub>f</sub>, dR<sub>f</sub>/dt ≈ k₀·e<sup>0.12(T<sub>хус</sub> − 75)</sup> — хананы T өндөр байх тусам хурдан. Халуун усны удирдлага T-г барихын тулд өснө; дээд хязгаарт хүрвэл CIP. U ∝ (Q/Q₀)<sup>0.6</sup>; k₀ ба U₀ — сургалтын утга.</p>",
    safety: "Халуун ус, уурын шугам, 70–90 °C гадаргуу — халуунаас хамгаалах бээлий; ялтсан солилцуурыг даралттай үед задлахгүй, хавчих боолтыг заасан хэмжээгээр (хэмжилтийн шугам) чангална; CIP шүлт (NaOH 1.5 %, 75 °C), хүчил — нүд, арьс хамгаалах; FDV-ийн ажиллагааг ээлж бүрийн өмнө шалгаж бүртгэнэ (хүнсний аюулгүй байдлын CCP).",
    steps: ["Бүтээмж, ялтсын тоо, барих хоолойн уртыг тохируулна", "Давсны сорилоор хамгийн хурдан бөөмийн барих хугацааг шалгана", "Үйлдвэрлэл эхлүүлж тогтворжсон температурын профиль, регенерацын хувийг хэмжинэ", "Регенерацыг 90 % болгох ялтсын тоог тооцож дулааны хэмнэлтийг үнэлнэ", "Даралтын зөрүү ≥ 0.14 бар болохоор арын даралтыг тохируулна", "Бохирдлоор FDV эргүүлэх хүртэл ажиллуулж CIP хийнэ"],
    params: [
      { k: "Q", n: "Бүтээмж", u: "л/ц", min: 3000, max: 12000, step: 500, v: 6000 },
      { k: "tin", n: "Түүхий сүүний температур", u: "°C", min: 2, max: 10, step: 0.5, v: 4 },
      { k: "tset", n: "Пастержуулах температур", u: "°C", min: 72, max: 80, step: 0.5, v: 72 },
      { k: "nreg", n: "Регенерацын ялтас", min: 20, max: 200, step: 5, v: 80 },
      { k: "nheat", n: "Халаалтын ялтас", min: 10, max: 60, step: 2, v: 24 },
      { k: "ncool", n: "Хөргөлтийн ялтас", min: 10, max: 60, step: 2, v: 30 },
      { k: "lh", n: "Барих хоолойн урт", u: "м", min: 8, max: 40, step: 1, v: 18 },
      { k: "thmax", n: "Халуун усны дээд T", u: "°C", min: 80, max: 95, step: 1, v: 88 },
      { k: "bp", n: "Арын даралтын хавхлага", u: "бар", min: 0.2, max: 3, step: 0.1, v: 1.0 },
      { k: "spd", n: "Хугацааны хурдасгал", opts: [["60", "×60 (1 с = 1 мин)"], ["300", "×300 (1 с = 5 мин)"], ["900", "×900 (1 с = 15 мин)"]], v: "300" },
      { k: "cv", n: "График", opts: [["prof", "Температурын профиль"], ["trend", "Бохирдлын хандлага"]], v: "prof" },
    ],
    actions: [{ k: "run", n: "Үйлдвэрлэл эхлүүлэх / зогсоох", pri: true, icon: "play" }, { k: "salt", n: "Барих хугацааны давсны сорил", icon: "timer" }, { k: "meas", n: "Тогтворжсон төлөв хэмжих", icon: "search" },
      { k: "design", n: "Регенерац 90 %: ялтас тооцох", icon: "bolt" }, { k: "cip", n: "CIP угаалга", icon: "drop" }],
    chart: { x: "Байрлал", y: "T, °C", type: "both", series: [{ n: "Сүү" }, { n: "Халуун ус" }, { n: "Мөсөн ус" }] },
    cols: ["Хэмжилт", "Q, л/ц", "Регенерац, %", "T пастер, °C", "t_min, с", "T гаралт, °C", "Дулаан, кВт", "Дүгнэлт"],
    view: { pos: [0.4, 8.0, 14.8], target: [-0.5, 1.6, -0.4] },
    reset() { seed = newSeed(); on = false; Rf = 0; tRun = 0; nDiv = 0; tDiv = 0; vol = 0; nCip = 0; trN = 0; trLast = -1; Thw = clamp(needHw(0), 70, +P.thmax); div = false; cur = ss(Thw, Rf); layout(); cfgChart(); refresh(); X.result(null); },
    onParam(k) { if (k === "cv" || k === "tset") { cfgChart(); return; } if (k === "nreg" || k === "nheat" || k === "ncool") { cur = ss(Thw, Rf); layout(); } if (!on) Thw = clamp(needHw(Rf), 60, +P.thmax); refresh(); },
    onAction(k) {
      const s = cur;
      if (k === "run") { on = !on; if (on) { X.step(2); X.note("Үйлдвэрлэл: FDV температурыг хянаж байна"); } refresh(); }
      else if (k === "salt") { const r = rng(seed + nDiv * 17 + Math.round(tRun * 100)), t = s.tmin * (1 + 0.02 * r.g()); X.row(["Давсны сорил", +P.Q, "—", "—", +nf(t, 1), "—", "—", t >= 15 ? `✓ ≥ 15 с (Re ${nf(s.Re, 0)})` : `✗ < 15 с — хоолойг уртасгана`]); X.step(1); }
      else if (k === "meas") { X.row([on ? `${nf(tRun, 2)} ц` : "Тооцоо", +P.Q, +nf(s.eR * 100, 1), +nf(s.Th, 2), +nf(s.tmin, 1), +nf(s.To, 1), +nf(s.Qh, 0), verdict(s)]);
        X.result(`<b>Профиль:</b> ${nf(+P.tin, 1)} → регенерац ${nf(s.Tr, 1)} → халаагч ${nf(s.Tp, 1)} → барих ${nf(s.Th, 1)} → регенерац ${nf(s.Tpr, 1)} → хөргөгч ${nf(s.To, 1)} °C. Регенерац <b>${nf(s.eR * 100, 1)} %</b> (ε<sub>H</sub> ${nf(s.eH, 3)}, ε<sub>C</sub> ${nf(s.eC, 3)}); халаалт ${nf(s.Qh, 0)} кВт, регенерацаар хэмнэсэн ${nf(s.Qs, 0)} кВт (${nf(s.Qs / (s.Qs + s.Qh) * 100, 0)} %), хөргөлт ${nf(s.Qc, 0)} кВт. Барих хоолой: v = ${nf(s.v, 2)} м/с, t<sub>дундаж</sub> ${nf(s.tmean, 1)} с, t<sub>min</sub> ${nf(s.tmin, 1)} с. Δp = ${nf(s.dp, 2)} бар. ${verdict(s)}`); X.step(2); X.step(4); }
      else if (k === "design") { const nt = 9, n = clamp(Math.ceil(nt * s.Cm / (s.Ur * AP) / 5) * 5, 20, 200); X.setParam("nreg", n); cur = ss(Thw, Rf); layout(); if (!on) Thw = clamp(needHw(Rf), 60, +P.thmax); refresh();
        X.row(["Регенерац 90 %", +P.Q, +nf(cur.eR * 100, 1), +nf(cur.Th, 2), +nf(cur.tmin, 1), +nf(cur.To, 1), +nf(cur.Qh, 0), `${n} ялтас (NTU = ${nt})`]); X.step(3); }
      else if (k === "cip") { if (on) { X.note("Эхлээд үйлдвэрлэлийг зогсооно", true); return; } X.row(["CIP", +P.Q, "—", "—", "—", "—", "—", `R_f ${nf(Rf * 1000, 1)}·10⁻³ → 0, ${nf(tRun, 1)} ц ажилласан`]); Rf = 0; nCip++; Thw = clamp(needHw(0), 60, +P.thmax); refresh(); X.step(5); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); if (!on) return;
      let h = dt * (+P.spd || 300); const n = Math.max(1, Math.ceil(h / 5)), hs = h / n;
      for (let i = 0; i < n; i++) {
        lean(Thw, Rf); const tgt = Math.min(+P.thmax, lNeed); Thw += (tgt - Thw) * Math.min(1, hs / 60);
        Rf += 0.025 * Math.exp(0.12 * (Thw - 75)) * hs / 3600; tRun += hs / 3600;
        lean(Thw, Rf); const d = lTh < +P.tset; if (d && !div) { nDiv++; X.note(`FDV эргүүлэв: ${nf(lTh, 2)} °C < ${+P.tset} °C`, true); } div = d; if (d) tDiv += hs; else vol += +P.Q * hs / 3600;
        if (tRun - trLast >= 1 / 12 && trN < 400) { trLast = tRun; trT[trN] = tRun; trH[trN] = Thw; trP[trN] = lTh; trN++; if (P.cv === "trend") { X.plot(0, tRun, Thw); X.plot(1, tRun, lTh); } }
      }
      if (tg(dt)) { refresh(); if (div && Thw >= +P.thmax - 0.05 && !cipW) { cipW = true; X.note("Халуун ус дээд хязгаарт хүрлээ — CIP хийх шаардлагатай", true); } if (!div) cipW = false; }
    },
    read() { const s = cur || ss(Thw, Rf); return [["T барих хоолойн төгсгөл", nf(s.Th, 2), "°C"], ["Регенерацын хувь", nf(s.eR * 100, 1), "%"], ["Халуун ус", nf(Thw, 1), "°C"], ["U халаагч", nf(s.Uh, 2), "кВт/м²K"], ["t_min барих", nf(s.tmin, 1), "с"], ["Гаралтын T", nf(s.To, 1), "°C"], ["Ажилласан хугацаа", nf(tRun, 2), "ц"]]; },
    busy: () => on,
    snap: () => ({ seed, on, Rf, Thw, tRun, nDiv, tDiv, vol, nCip }),
    load(s) {
      if (!s) return; seed = (+s.seed >>> 0) || seed; on = !!s.on; Rf = num(s.Rf, 0, 5, 0); Thw = num(s.Thw, 20, 99, 80); tRun = num(s.tRun, 0, 1e4, 0);
      nDiv = num(s.nDiv, 0, 1e5, 0) | 0; tDiv = num(s.tDiv, 0, 1e8, 0); vol = num(s.vol, 0, 1e9, 0); nCip = num(s.nCip, 0, 1e4, 0) | 0; cur = ss(Thw, Rf); layout(); refresh();
    },
    dispose() {},
  };
  return I;
};

/* ======================= dryer — тавиурт конвектив хатаагч: психрометр, агаарын урсгал, эрчим хүч ======================= */
M.dryer = (X) => {
  const P = X.p, low = isLow(), AX = 0.9, AT = 20, LOAD = 8, XS = 0.05, CX = -1.0;
  const PR = { apple: { n: "Алим (5 мм зүсмэл)", X0: 0.86, Xc: 2.2, c0: "#e8f5a8", c1: "#b45309" }, carrot: { n: "Лууван (зүсмэл)", X0: 0.88, Xc: 2.6, c0: "#fb923c", c1: "#9a3412" }, meat: { n: "Үхрийн мах (борц)", X0: 0.70, Xc: 1.0, c0: "#c2410c", c1: "#451a03" } };
  // психрометр (ASHRAE): p_ws — кПа, W — кг/кг х.а., h — кЖ/кг х.а.
  const pws = (t) => t >= 0 ? 0.61094 * Math.exp(17.625 * t / (t + 243.04)) : 0.61115 * Math.exp(22.452 * t / (272.55 + t));
  const Wof = (t, rh, Pa) => { const pw = Math.min(rh * pws(t), Pa * 0.95); return 0.622 * pw / (Pa - pw); };
  const hof = (t, w) => 1.006 * t + w * (2501 + 1.86 * t), tOfh = (h, w) => (h - 2501 * w) / (1.006 + 1.86 * w);
  const rhOf = (t, w, Pa) => w * Pa / (0.622 + w) / pws(t);
  function twb(t, w, Pa) { let a = -45, b = t; const h = hof(t, w); for (let i = 0; i < 36; i++) { const m = (a + b) / 2, ws = Wof(m, 1, Pa); if (hof(m, ws) - (ws - w) * 4.186 * m > h) b = m; else a = m; } return (a + b) / 2; }
  // --- 3D: шүүгээ, тэрэг, тавиур, сэнс, халаагч, рециркуляцын суваг, яндан ---
  for (const x of [-4.4, 2.3]) for (const z of [-1.0, 1.0]) X.add(X.cyl(0.07, 0.07, 0.3, "#94a3b8"), x, 0, z);
  X.add(X.box(7.0, 0.1, 2.4, "#94a3b8", SS), CX, 0.3, 0); X.add(X.box(7.0, 3.1, 0.08, "#cbd5e1", { r: 0.6 }), CX, 0.4, -1.2); X.add(X.box(7.0, 0.1, 2.4, "#cbd5e1", { r: 0.6 }), CX, 3.5, 0);
  X.add(X.box(0.08, 3.1, 2.4, "#cbd5e1", { r: 0.6 }), CX - 3.5, 0.4, 0); const gl = X.box(7.0, 3.1, 0.04, X.glass()); gl.renderOrder = 2; X.add(gl, CX, 0.4, 1.2);
  X.add(X.box(1.3, 3.6, 2.4, "#64748b", { r: 0.5, m: 0.3 }), 3.15, 0.3, 0);
  const fan = new T.Group(); fan.position.set(2.75, 2.0, 0); X.g.add(fan); fan.add(hc(X, 0.15, 0.15, 0.3, "#334155", SS));
  for (let j = 0; j < 6; j++) { const pv = new T.Group(); pv.rotation.x = j * TAU / 6; const b = X.box(0.04, 0.85, 0.32, "#475569", SS); b.rotation.y = 0.5; pv.add(b); fan.add(pv); }
  const coilM = own(X, "#3f1d1d", { e: "#ff4b1f", ei: 0 }), cp = []; for (let k = 0; k < 7; k++) cp.push([2.4, 0.7 + k * 0.38, k % 2 ? -0.9 : 0.9]);
  X.add(X.tube(cp, 0.04, coilM, { seg: 90 }));
  X.add(X.box(7.6, 0.5, 0.9, "#94a3b8", { r: 0.5, m: 0.4 }), -0.7, 3.6, -0.6);
  X.add(X.cyl(0.32, 0.32, 1.6, "#94a3b8", SS), -4.2, 4.1, -0.6);
  const damp = X.box(0.7, 0.04, 0.7, "#ef4444", { r: 0.5 }); X.add(damp, -4.2, 4.45, -0.6);
  { const [lc, lx] = canvas(64, 64); lx.fillStyle = "#475569"; lx.fillRect(0, 0, 64, 64); lx.fillStyle = "#0f172a"; for (let y = 4; y < 64; y += 12) lx.fillRect(0, y, 64, 6); const lt = ctex(lc); X.add(X.box(0.05, 1.4, 1.6, own(X, "#ffffff", { map: lt })), 3.82, 1.0, 0); }
  // тэрэг ба тавиур, бүтээгдэхүүний зүсмэл (өнгө — чийг)
  const NT = 20, SP = low ? 12 : 24, NSL = NT * SP, trays = imesh(X, new T.BoxGeometry(2.0, 0.03, 1.8), X.mat("#a8b3bf", { r: 0.4, m: 0.6 }), NT), sl = imesh(X, new T.CylinderGeometry(0.13, 0.13, 0.05, 10), own(X, "#ffffff", { r: 0.8 }), NSL);
  { const w = X.col("#ffffff"); for (let i = 0; i < NSL; i++) sl.setColorAt(i, w); }
  const slp = new Float32Array(NSL * 3);
  for (let t = 0; t < NT; t++) { const tx = t < 10 ? -2.7 : -0.3, ty = 0.65 + (t % 10) * 0.27; put(trays, t, tx, ty, 0); const nx = SP === 24 ? 6 : 4, nz = SP / nx;
    for (let j = 0; j < SP; j++) { const k = t * SP + j; slp[k * 3] = tx - 0.8 + (j % nx) * 1.6 / (nx - 1); slp[k * 3 + 1] = ty + 0.04; slp[k * 3 + 2] = -0.7 + ((j / nx) | 0) * 1.4 / Math.max(1, nz - 1); } }
  trays.instanceMatrix.needsUpdate = true;
  for (const x of [-2.7, -0.3]) X.add(X.box(2.1, 2.85, 0.06, "#64748b", SS), x, 0.4, -0.95);
  // агаарын бөөмс (сэнснээс зүүн тийш тавиуруудын дундуур), яндангийн уур
  const NA = low ? 180 : 360, air = dots(X, NA, 0.06), as = new Float32Array(NA), ay = new Float32Array(NA), az = new Float32Array(NA);
  { const r0 = rng(5); for (let i = 0; i < NA; i++) { as[i] = r0(); ay[i] = 0.6 + r0() * 2.6; az[i] = (r0() - 0.5) * 2.0; } }
  const NV = low ? 50 : 100, vap = dots(X, NV, 0.16, { op: 0.4 }), vs = new Float32Array(NV);
  { const r0 = rng(6); for (let i = 0; i < NV; i++) { vs[i] = r0(); vap.c[i * 3] = vap.c[i * 3 + 1] = vap.c[i * 3 + 2] = 0.92; vap.a[i * 3] = -4.2 + (r0() - 0.5) * 0.4; vap.a[i * 3 + 2] = -0.6 + (r0() - 0.5) * 0.4; } }
  const heat = pal(X, HEAT);
  X.label("A — наад агаар", [3.9, 2.6, 0.8]); X.label("Сэнс, халаагч (H)", [2.8, 4.1, 0]); X.label("E — гарах агаар", [-4.2, 5.9, -0.6]); X.label("Рециркуляцын хаалт", [-3.4, 4.6, -0.6]);
  const mon = X.monitor({ w: 3.6, h: 2.25 }); X.add(mon.g, 5.3, 0, -2.4, -0.35);

  let cA = X.col("#e8f5a8"), cB = X.col("#b45309");
  const setCols = () => { cA = X.col(prod().c0); cB = X.col(prod().c1); };
  let seed = 1, on = false, Xm = 0, tB = 0, Wev = 0, Eh = 0, Ef = 0, done = false, spd = 1, sw = null;
  const S = { Wa: 0, Wm: 0, Tm: 0, Th: 0, We: 0, Te: 0, Twb: 0, mda: 0, Qh: 0, E: 0, RHe: 0, SEC: 0, eta: 0, Pf: 0, lim: false, f: 1 };
  const prod = () => PR[P.prod] || PR.apple, mdry = () => AT * LOAD * (1 - prod().X0), X0d = () => prod().X0 / (1 - prod().X0), Xfd = () => (+P.xf / 100) / (1 - +P.xf / 100);
  function state(r, f) {
    const np = clamp(+P.np || 1, 1, 4), Pa = +P.pa || 86, Ta = +P.ta, Wa = Wof(Ta, +P.rha / 100, Pa), ha = hof(Ta, Wa), u = +P.u, Qmax = +P.qmax;
    let We = Wa, Te = Ta, Wm = Wa, hm = ha, Th = +P.th, mda = 1, Qh = 0, Twb = 0, E = 0, lam = 2400;
    for (let it = 0; it < 30; it++) {
      Wm = (1 - r) * Wa + r * We; hm = (1 - r) * ha + r * hof(Te, We); Th = +P.th;
      mda = u * AX / np * (Pa * 1000 / (287.05 * (Th + 273.15))) / (1 + 1.608 * Wm); Qh = mda * (hof(Th, Wm) - hm);
      if (Qh > Qmax) { Qh = Qmax; Th = tOfh(hm + Qmax / mda, Wm); } if (Qh < 0) { Qh = 0; Th = tOfh(hm, Wm); }
      Twb = twb(Th, Wm, Pa); const cs = 1.006 + 1.86 * Wm, G = mda * np * (1 + Wm) / AX * 3600, h = 0.0204 * Math.pow(G, 0.8), ntu = h * AT / (mda * cs * 1000);
      lam = 2501 - 2.36 * Twb; E = f * mda * cs * (Th - Twb) * (1 - Math.exp(-ntu)) / lam;
      const nWe = Wm + E / mda, nTe = Th - E * lam / (mda * cs); We = 0.5 * We + 0.5 * nWe; Te = 0.5 * Te + 0.5 * nTe;
    }
    const Vd = u * AX / np, dp = (150 + 350 * (u / 2.5) ** 2) * np;
    S.Wa = Wa; S.Wm = Wm; S.Tm = tOfh(hm, Wm); S.Th = Th; S.We = We; S.Te = Te; S.Twb = Twb; S.mda = mda; S.Qh = Qh; S.E = E; S.f = f;
    S.RHe = Math.min(1, rhOf(Te, We, Pa)); S.SEC = E > 1e-9 ? Qh / E : Infinity; S.eta = Qh > 1e-9 ? E * lam / Qh : 0; S.Pf = Vd * dp / 0.6 / 1000; S.lim = +P.th - Th > 0.3; return S;
  }
  const fall = (x) => x >= prod().Xc ? 1 : Math.max(0, (x - XS) / (prod().Xc - XS));
  function estTime() { state(+P.r / 100, 1); const E0 = Math.max(S.E, 1e-5), md = mdry(), Xc = prod().Xc, x0 = X0d(), xf = Math.max(Xfd(), XS + 0.01);
    return md * Math.max(0, x0 - Xc) / E0 + md * (Math.min(x0, Xc) - XS) / E0 * Math.log((Math.min(x0, Xc) - XS) / (xf - XS)); }
  function paintSlices() {
    const x0 = X0d(), f = clamp((x0 - Xm) / (x0 - Xfd()), 0, 1), sy = lerp(1, 0.35, f);
    _c.copy(cA).lerp(cB, f); for (let k = 0; k < NSL; k++) { put(sl, k, slp[k * 3], slp[k * 3 + 1], slp[k * 3 + 2], 0, k * 1.3, 0, lerp(1, 0.75, f), sy, lerp(1, 0.75, f)); sl.setColorAt(k, _c); }
    sl.instanceMatrix.needsUpdate = true; if (sl.instanceColor) sl.instanceColor.needsUpdate = true;
  }
  function drawPsy() {
    const c = mon.ctx, W = mon.W, H = mon.H, Pa = +P.pa || 86; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    txt(c, `Психрометрийн диаграм · P = ${nf(Pa, 1)} кПа`, 24, 30, { f: F(28, 800), c: "#e2e8f0" });
    const ox = 90, oy = 60, pw = W - 130, ph = H - 120, T0 = -25, T1 = 100, W1 = 0.12, px = (t) => ox + (t - T0) / (T1 - T0) * pw, py = (w) => oy + ph - w / W1 * ph;
    mplot(c, ox, oy, pw, ph, { xr: [T0, T1], yr: [0, W1], xs: 25, ys: 0.03, yf: (v) => nf(v * 1000, 0), xl: "T, °C", yl: "W, г/кг", ser: [] });
    c.save(); c.beginPath(); c.rect(ox, oy, pw, ph); c.clip();
    for (const rh of [0.2, 0.4, 0.6, 0.8, 1]) { c.strokeStyle = rh === 1 ? "#38bdf8" : "rgba(56,189,248,.45)"; c.lineWidth = rh === 1 ? 3 : 1.5; c.beginPath(); for (let t = T0; t <= T1; t += 2) { const w = Wof(t, rh, Pa); t === T0 ? c.moveTo(px(t), py(w)) : c.lineTo(px(t), py(w)); } c.stroke(); }
    const s = S, pts = [["A", +P.ta, s.Wa, "#a3e635"], ["M", s.Tm, s.Wm, "#facc15"], ["H", s.Th, s.Wm, "#f87171"], ["E", s.Te, s.We, "#60a5fa"]];
    c.lineWidth = 3; c.strokeStyle = "#facc15"; c.setLineDash([8, 6]); c.beginPath(); c.moveTo(px(+P.ta), py(s.Wa)); c.lineTo(px(s.Te), py(s.We)); c.stroke(); c.setLineDash([]);
    c.strokeStyle = "#f87171"; c.beginPath(); c.moveTo(px(s.Tm), py(s.Wm)); c.lineTo(px(s.Th), py(s.Wm)); c.lineTo(px(s.Te), py(s.We)); c.stroke();
    for (const [n, t, w, col] of pts) { c.fillStyle = col; c.beginPath(); c.arc(px(t), py(w), 9, 0, TAU); c.fill(); txt(c, n, px(t) + 12, py(w) - 14, { f: F(24, 800), c: col, halo: "#0b1020" }); }
    c.restore();
    txt(c, `E ${nf(s.Te, 1)} °C · RH ${nf(s.RHe * 100, 0)} % · T_wb ${nf(s.Twb, 1)} °C · SEC ${nf(s.SEC, 0)} кЖ/кг · η ${nf(s.eta * 100, 0)} %`, 24, H - 22, { f: F(24, 700), c: s.RHe > 0.85 ? "#fbbf24" : "#a7f3d0", mw: W - 48 });
    mon.refresh();
  }
  function cfgChart() {
    if (P.cv === "sweep") { X.chartCfg({ x: "Рециркуляц r, %", y: "%", type: "both", series: [{ n: "Дулааны АҮК η", c: "#16a34a" }, { n: "Гарах агаарын RH", c: "#2563eb" }], xr: [0, 90], yr: [0, 100], lines: [{ y: 85, n: "RH 85 % хязгаар", c: "#e11d48" }] }); doSweep(); }
    else X.chartCfg({ x: "Хугацаа, ц", y: "Чийг (нойтон), % · T гаралт, °C", type: "line", series: [{ n: "Чийг, %", c: "#b45309" }, { n: "T гаралт, °C", c: "#2563eb" }], xr: null, yr: [0, 100], lines: [{ y: +P.xf, n: "эцсийн чийг", c: "#16a34a" }] });
  }
  function doSweep() { const a = [], b = []; let best = null; for (let r = 0; r <= 90; r += 5) { state(r / 100, 1); a.push([r, S.eta * 100]); b.push([r, S.RHe * 100]); if (S.RHe <= 0.85 && (!best || S.SEC < best.sec)) best = { r, sec: S.SEC }; } X.plotSet(0, a); X.plotSet(1, b); sw = best; state(+P.r / 100, fall(Xm)); return best; }
  function newBatch() { setCols(); Xm = X0d(); tB = 0; Wev = 0; Eh = 0; Ef = 0; done = false; X.plotClear(); spd = Math.max(1, estTime() / 25); state(+P.r / 100, 1); paintSlices(); drawPsy(); }
  function vis(dt) {
    const s = S, r = +P.r / 100; coilM.emissiveIntensity = on ? clamp(s.Qh / Math.max(+P.qmax, 1), 0, 1) * 1.6 : 0; damp.rotation.z = (1 - r) * Math.PI / 2;
    vap.p.material.opacity = on ? 0.15 + 0.5 * s.RHe * (1 - r) : 0;
    for (let i = 0; i < NA; i++) { if (on) as[i] = (as[i] + dt * 0.25 * +P.u) % 1; const s0 = as[i]; air.a[i * 3] = lerp(2.3, -4.3, s0); air.a[i * 3 + 1] = ay[i]; air.a[i * 3 + 2] = az[i]; const col = heat(on ? lerp(s.Th, s.Te, s0) / 90 : 0.1); air.c[i * 3] = col.r; air.c[i * 3 + 1] = col.g; air.c[i * 3 + 2] = col.b; }
    air.upd(); for (let i = 0; i < NV; i++) { if (on) vs[i] = (vs[i] + dt * 0.4) % 1; vap.a[i * 3 + 1] = 4.9 + vs[i] * 1.6; } vap.upd();
  }
  const tg = gate(4);

  const I = {
    title: "Тавиурт конвектив хатаагч: психрометр, агаарын урсгал, рециркуляц, эрчим хүчний тооцоо",
    goal: "Хатаагчийн агаарын замыг <b>психрометрийн диаграм</b> дээр (A наад агаар → M холилт → H халаагч → E гарах агаар) байгуулж, агаарын хурд, температур, <b>рециркуляцын хувь</b>-аас ууршилтын хурд, халаагчийн чадал, <b>хувийн эрчим хүч (кЖ/кг ус)</b>, дулааны АҮК, гарах агаарын RH хэрхэн хамаарахыг тооцох; Улаанбаатарын өвлийн агаарт ээлжийн хатаалтыг ажиллуулж эрчим хүчийг хэмнэх оновчтой горимыг сонгох.",
    kit: ["Тавиурт хатаагч: 2 тэрэг × 10 тавиур (20 м²), 8 кг/м²", "Тэнхлэгийн сэнс, давтамж хувиргагч, анемометр", "Цахилгаан халаагч (тохируулах хязгаартай)", "Рециркуляцын хаалт, наад агаарын хаалт", "T/RH мэдрэгч (A, H, E цэгүүд), чийг тодорхойлогч (ISO 1026)", "Алим, лууван, үхрийн мах"],
    theory: "<p><b>Психрометр</b> (ASHRAE): W = 0.622·p<sub>w</sub>/(P − p<sub>w</sub>), h = 1.006·T + W·(2501 + 1.86·T) кЖ/кг х.а.; Улаанбаатарт P ≈ 86 кПа тул W нь далайн түвшнийхээс их. <b>Холилт</b>: W<sub>M</sub> = (1 − r)·W<sub>A</sub> + r·W<sub>E</sub>, h<sub>M</sub> мөн адил; <b>халаагч</b>: Q = ṁ<sub>ха</sub>·(h<sub>H</sub> − h<sub>M</sub>), W тогтмол; <b>хатаах</b> — адиабат (h ≈ const, нойтон термометрийн шугамаар).</p>" +
      "<p><b>Тогтмол хурдны үе</b>: тавиурын дээгүүр зэрэгцээ урсгалд h = 0.0204·G<sup>0.8</sup> Вт/м²K (G — кг/(ц·м²), Geankoplis); агаар тавиуруудыг дамжихдаа T<sub>wb</sub> руу ойртоно (n дамжлагатай үед ижил хурдад агаарын урсгал n дахин бага, NTU ≈ n дахин их, сэнсний Δp n дахин их): T<sub>E</sub> = T<sub>wb</sub> + (T<sub>H</sub> − T<sub>wb</sub>)·e<sup>−NTU</sup>, NTU = h·A/(ṁ·c<sub>s</sub>); ууршилт E = ṁ·c<sub>s</sub>·(T<sub>H</sub> − T<sub>E</sub>)/λ<sub>wb</sub>. Буурах хурдны үед (X &lt; X<sub>c</sub>) E·(X − X*)/(X<sub>c</sub> − X*).</p>" +
      "<p><b>Эрчим хүч</b>: хувийн зарцуулалт SEC = Q<sub>халаагч</sub>/E (кЖ/кг ус), дулааны АҮК η = E·λ/Q. Рециркуляц гарах агаарын халууныг буцааж ашиглана, гэхдээ W<sub>M</sub> өсч хөдөлгөгч хүч (T<sub>H</sub> − T<sub>wb</sub>) буурна; гарах агаарын RH ≤ 80–85 % (конденсац). Сэнс P = V̇·Δp/η. X<sub>c</sub>, X* — сургалтын утга.</p>",
    safety: "Халаагчийг сэнсгүйгээр асаахгүй (хэт халалт, гал); 60 °C-аас дээш гадаргуу, уур — халуунаас хамгаалах бээлий; хаалгыг нээхээс өмнө халаагчийг унтрааж агаарыг сэлгэнэ; махан бүтээгдэхүүнийг HACCP-ийн дагуу хатаалтын өмнө халуун боловсруулалт хийж, температурыг бүртгэнэ; тоос шүүлтүүрийг тогтмол цэвэрлэнэ.",
    steps: ["Наад агаар, даралт, бүтээгдэхүүнийг сонгоно", "Агаарын T, хурд, рециркуляцыг тохируулж психрометрийн замыг байгуулна", "Тогтмол хурдны үеийн балансыг хэмжинэ (E, Q, SEC, η, RH_E)", "Рециркуляцын шүүрдэлтээр SEC ба RH-ийн хязгаарыг харьцуулна", "Ээлжийн хатаалтыг эцсийн чийг хүртэл ажиллуулна", "Нийт эрчим хүч, хугацааг харьцуулж оновчтой горимыг сонгоно"],
    params: [
      { k: "prod", n: "Бүтээгдэхүүн", opts: Object.entries(PR).map(([k, v]) => [k, `${v.n}, ${nf(v.X0 * 100, 0)} %`]), v: "apple" },
      { k: "pa", n: "Агаарын даралт", opts: [["86", "Улаанбаатар (1350 м), 86 кПа"], ["101.3", "Далайн түвшин, 101.3 кПа"]], v: "86" },
      { k: "ta", n: "Наад агаарын T", u: "°C", min: -25, max: 35, step: 1, v: -10 },
      { k: "rha", n: "Наад агаарын RH", u: "%", min: 20, max: 90, step: 5, v: 60 },
      { k: "th", n: "Хатаах агаарын T", u: "°C", min: 40, max: 90, step: 1, v: 65 },
      { k: "u", n: "Агаарын хурд тавиурын дээгүүр", u: "м/с", min: 1, max: 4, step: 0.1, v: 2.5 },
      { k: "np", n: "Агаарын дамжлага (хаалтаар)", opts: [["1", "1 дамжлага (зэрэгцээ)"], ["2", "2 дамжлага"], ["3", "3 дамжлага"], ["4", "4 дамжлага"]], v: "2" },
      { k: "r", n: "Рециркуляц r", u: "%", min: 0, max: 90, step: 5, v: 50 },
      { k: "xf", n: "Эцсийн чийг (нойтон суурь)", u: "%", min: 8, max: 20, step: 1, v: 12 },
      { k: "qmax", n: "Халаагчийн хүчин чадал", u: "кВт", min: 40, max: 250, step: 10, v: 120 },
      { k: "cv", n: "График", opts: [["batch", "Ээлжийн хатаалт"], ["sweep", "Рециркуляцын шүүрдэлт"]], v: "batch" },
    ],
    actions: [{ k: "run", n: "Хатаалт эхлүүлэх / түр зогсоох", pri: true, icon: "play" }, { k: "meas", n: "Агаарын баланс хэмжих", icon: "search" }, { k: "sweep", n: "Рециркуляцын шүүрдэлт", icon: "zap" }, { k: "new", n: "Шинэ ачаалал", icon: "reset" }],
    chart: { x: "Хугацаа, ц", y: "%", type: "line", series: [{ n: "Чийг, %" }, { n: "T гаралт, °C" }] },
    cols: ["Цаг, ц", "r, %", "T_h, °C", "Ус, кг/ц", "Q халаагч, кВт", "SEC, кЖ/кг", "η, %", "RH гаралт, %"],
    view: { pos: [1.6, 6.4, 13.0], target: [1.2, 2.0, 0] },
    reset() { seed = newSeed(); on = false; newBatch(); cfgChart(); X.result(null); vis(0); },
    onParam(k) { if (k === "cv") { cfgChart(); return; } if (k === "prod" || k === "xf") { if (!tB || k === "prod") newBatch(); cfgChart(); } else { spd = Math.max(1, estTime() / 25); state(+P.r / 100, fall(Xm)); if (P.cv === "sweep") doSweep(); } paintSlices(); drawPsy(); vis(0); },
    onAction(k) {
      if (k === "run") { if (done) { X.note("Ачаалал хатсан — «Шинэ ачаалал»", true); return; } on = !on; if (on) X.step(4); }
      else if (k === "meas") { state(+P.r / 100, fall(Xm)); const s = S; X.row([+nf(tB / 3600, 2), +P.r, +nf(s.Th, 1), +nf(s.E * 3600, 1), +nf(s.Qh, 1), +nf(s.SEC, 0), +nf(s.eta * 100, 1), +nf(s.RHe * 100, 1)]);
        X.result(`<b>Агаарын баланс:</b> ṁ<sub>ха</sub> = ${nf(s.mda, 2)} кг/с; A ${nf(+P.ta, 0)} °C/${nf(s.Wa * 1000, 2)} г/кг → M ${nf(s.Tm, 1)} °C/${nf(s.Wm * 1000, 1)} г/кг → H ${nf(s.Th, 1)} °C${s.lim ? " (халаагч хязгаарт!)" : ""} → E ${nf(s.Te, 1)} °C/${nf(s.We * 1000, 1)} г/кг, RH<sub>E</sub> ${nf(s.RHe * 100, 0)} %. T<sub>wb</sub> = ${nf(s.Twb, 1)} °C. Ууршилт ${nf(s.E * 3600, 1)} кг/ц, халаагч ${nf(s.Qh, 1)} кВт, сэнс ${nf(s.Pf, 2)} кВт → <b>SEC = ${nf(s.SEC, 0)} кЖ/кг, η = ${nf(s.eta * 100, 0)} %</b>.${s.RHe > 0.85 ? " RH хэт өндөр — рециркуляцыг багасгана." : ""}`); X.step(1); X.step(2); drawPsy(); }
      else if (k === "sweep") { if (P.cv !== "sweep") X.setParam("cv", "sweep"); cfgChart(); const b = sw; X.step(3); if (b) X.note(`RH ≤ 85 %-ийн хязгаарт хамгийн бага SEC: r = ${b.r} % (${nf(b.sec, 0)} кЖ/кг)`); }
      else if (k === "new") { on = false; newBatch(); cfgChart(); X.result(null); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      fan.rotation.x = (fan.rotation.x + (on ? +P.u * 3 : 0) * dt) % TAU;
      if (on && !done) {
        const h = dt * spd, n = Math.max(1, Math.ceil(h / 120)), hs = h / n, md = mdry(), xf = Xfd();
        for (let i = 0; i < n && !done; i++) { state(+P.r / 100, fall(Xm)); const dX = S.E * hs / md; Xm -= dX; Wev += S.E * hs; Eh += S.Qh * hs / 3600; Ef += S.Pf * hs / 3600; tB += hs; if (Xm <= xf) { Xm = xf; done = true; } }
        if (tg(dt) || done) { const wb = Xm / (1 + Xm) * 100; if (P.cv !== "sweep") { X.plot(0, tB / 3600, wb); X.plot(1, tB / 3600, S.Te); } paintSlices(); drawPsy(); }
        if (done) { on = false; const sec = Eh * 3600 / Math.max(Wev, 1e-6), eta = Wev * 2400 / Math.max(Eh * 3600, 1e-6);
          X.row([+nf(tB / 3600, 2), +P.r, +nf(+P.th, 0), +nf(Wev / (tB / 3600), 1), +nf(Eh / (tB / 3600), 1), +nf(sec, 0), +nf(eta * 100, 1), "ээлж дууссан"]);
          X.result(`<b>Ээлж дууслаа:</b> ${nf(tB / 3600, 1)} ц, ${nf(Wev, 0)} кг ус уурштав (${prod().n}, ${nf(prod().X0 * 100, 0)} → ${+P.xf} %). Халаагч ${nf(Eh, 0)} кВт·ц, сэнс ${nf(Ef, 1)} кВт·ц → <b>дундаж SEC ${nf(sec, 0)} кЖ/кг ус, η ${nf(eta * 100, 0)} %</b>. Рециркуляц r = ${+P.r} %${sw ? `; RH ≤ 85 % хязгаарт оновчтой r ≈ ${sw.r} %` : ""}. Буурах хурдны үед T<sub>E</sub> өсч алдагдал нэмэгддэг тул рециркуляцыг нэмэх эсвэл T-г бууруулна.`); X.step(5); }
      }
      vis(dt);
    },
    read() { const s = S; return [["Чийг (нойтон суурь)", nf(Xm / (1 + Xm) * 100, 1), "%"], ["Хугацаа", nf(tB / 3600, 2), "ц"], ["T_H / T_E", `${nf(s.Th, 1)} / ${nf(s.Te, 1)}`, "°C"], ["Ууршилт", nf(s.E * 3600, 1), "кг/ц"], ["Халаагч", nf(s.Qh, 1), "кВт"], ["SEC", nf(s.SEC, 0), "кЖ/кг"], ["RH гарах агаар", nf(s.RHe * 100, 0), "%"]]; },
    busy: () => on && !done,
    snap: () => ({ seed, on, Xm, tB, Wev, Eh, Ef, done }),
    load(s) {
      if (!s) return; seed = (+s.seed >>> 0) || seed; Xm = num(s.Xm, 0, 20, X0d()); tB = num(s.tB, 0, 1e7, 0); Wev = num(s.Wev, 0, 1e6, 0); Eh = num(s.Eh, 0, 1e7, 0); Ef = num(s.Ef, 0, 1e6, 0);
      setCols(); done = !!s.done; on = !!s.on && !done; spd = Math.max(1, estTime() / 25); state(+P.r / 100, fall(Xm)); paintSlices(); drawPsy(); vis(0);
    },
    dispose() {},
  };
  return I;
};

/* ======================= pack — VFFS машин: хувин, битүүмжлэх эрүү (T–хугацаа), хурд ======================= */
M.pack = (X) => {
  const P = X.p, AL = 1.1e-7, T0 = 25, VM = 1.2, AC = 20, TJ = 0.18, BW = 0.16, NB = 8;
  const FILM = {
    pe: { s: "PET/LDPE", n: "PET 12 / LDPE 50 мкм", sit: 108, burn: 172, smax: 26, req: 12, d: 62e-6, w: 5 },
    opp: { s: "BOPP/CPP", n: "BOPP 20 / CPP 30 мкм", sit: 125, burn: 160, smax: 14, req: 7, d: 50e-6, w: 4 },
    met: { s: "PET/Al/PE", n: "PET 12 / Al / LDPE 70 мкм", sit: 112, burn: 185, smax: 30, req: 15, d: 94e-6, w: 5 },
  };
  // хүрээ, хальсны ороомог, хэлбэржүүлэх хүзүүвч ба хоолой, татах тууз, эрүү, жинлүүр
  for (const x of [-1.7, 1.7]) X.add(X.box(0.22, 7.2, 0.22, "#94a3b8", SS), x, 0, -1.3);
  X.add(X.box(3.6, 0.22, 0.4, "#94a3b8", SS), 0, 7.0, -1.3);
  const roll = new T.Group(); roll.position.set(0, 1.25, -2.2); X.g.add(roll); roll.add(hc(X, 0.72, 0.72, 1.0, "#e0f2fe", { r: 0.4 })); roll.add(hc(X, 0.12, 0.12, 1.6, "#475569", SS));
  const [fcv, fcx] = canvas(256, 256); fcx.fillStyle = "#f8fafc"; fcx.fillRect(0, 0, 256, 256); fcx.fillStyle = "#dc2626"; fcx.fillRect(0, 40, 256, 60); fcx.fillStyle = "#fde047"; fcx.font = F(34, 900); fcx.fillText("ХУУРГА", 40, 82); fcx.fillStyle = "#111827"; fcx.fillRect(220, 200, 26, 18);
  const ftex = ctex(fcv); ftex.wrapS = ftex.wrapT = T.RepeatWrapping;
  const webM = own(X, "#ffffff", { r: 0.5, side: true, map: ftex }), web = new T.Mesh(new T.PlaneGeometry(1.0, 5.0), webM); web.position.set(0, 4.25, -1.45); web.rotation.x = -0.15; X.g.add(web);
  X.add(X.lathe([[0.43, 0], [0.55, 0.25], [1.05, 0.55]], own(X, STEEL, { r: 0.25, m: 0.85, side: true }), { seg: 40 }), 0, 6.15, 0);
  X.add(X.cyl(0.4, 0.4, 4.4, STEEL, SS), 0, 2.0, 0);
  const ttex = ftex.clone(); ttex.needsUpdate = true; ttex.repeat.set(2, 1.5); const tubM = own(X, "#ffffff", { r: 0.5, map: ttex, side: true }); const ftb = X.cyl(0.43, 0.43, 3.9, tubM, { open: true, seg: 36 }); X.add(ftb, 0, 2.25, 0);
  const [bcv, bcx] = canvas(64, 64); bcx.fillStyle = "#1f2937"; bcx.fillRect(0, 0, 64, 64); bcx.fillStyle = "#4b5563"; for (let y = 0; y < 64; y += 16) bcx.fillRect(0, y, 64, 7); const btex = ctex(bcv); btex.wrapS = btex.wrapT = T.RepeatWrapping; btex.repeat.set(1, 4);
  for (const x of [-0.55, 0.55]) X.add(X.box(0.14, 1.5, 0.5, own(X, "#ffffff", { map: btex })), x, 3.6, 0);
  const finB = X.box(0.16, 1.3, 0.18, "#b45309", { r: 0.5 }); X.add(finB, 0, 4.2, 0.62);
  const jawM = own(X, "#9a3412", { r: 0.4, m: 0.5, e: "#ff5a1f", ei: 0.4 }), jaws = [1, -1].map((s) => { const j = X.box(1.5, 0.26, 0.32, jawM); X.add(j, 0, 1.62, s * 0.62); return j; });
  X.add(X.cyl(0.45, 1.15, 0.6, STEEL, SS), 0, 7.25, 0); const bk = imesh(X, new T.BoxGeometry(0.32, 0.36, 0.3), X.mat("#cbd5e1", SS), 10);
  for (let i = 0; i < 10; i++) { const a = i * TAU / 10; put(bk, i, Math.cos(a) * 1.35, 7.35, Math.sin(a) * 1.35, 0, -a, 0); } bk.instanceMatrix.needsUpdate = true;
  X.add(X.box(5.2, 0.12, 1.1, "#334155", { r: 0.5 }), 2.0, 0.3, 0.2);
  const bags = imesh(X, new T.SphereGeometry(0.5, 18, 12), own(X, "#ffffff", { r: 0.55 }), NB + 1), bcol = [X.col("#fde68a"), X.col("#ef4444"), X.col("#e0f2fe")];
  for (let i = 0; i <= NB; i++) { hide(bags, i); bags.setColorAt(i, bcol[0]); } bags.instanceMatrix.needsUpdate = true;
  X.label("Хэлбэржүүлэх хүзүүвч", [0.9, 6.9, 0.4]); X.label("Олон толгойт жинлүүр", [0, 8.1, 0]); X.label("Хөндлөн эрүү", [1.0, 2.1, 0.7]); X.label("Босоо (fin) битүүмжлэл", [0.7, 4.9, 0.8]); X.label("Хальсны ороомог", [0, 2.3, -2.6]);
  const pn = panel(X, 2.9, 1.8, 0.5, { px: 768 }); X.add(pn.g, -4.2, 0, -0.4, 0.35);

  // --- загвар ---
  const film = () => FILM[P.film] || FILM.pe, sig = (x) => 1 / (1 + Math.exp(-x));
  const Ti = (tj, tw, f) => tj - (tj - T0) * erf(f.d / (2 * Math.sqrt(AL * Math.max(tw, 1e-3))));
  function seal(tj, tw, p) {
    const f = film(), ti = Ti(tj, tw, f), fp = (1 - Math.exp(-p / 0.12)) * (1 - 0.5 * Math.max(0, p - 0.45) / 0.15);
    const burn = ti > f.burn ? Math.exp(-(ti - f.burn) / 8) : 1, over = 1 - 0.004 * Math.max(0, ti - f.sit - 35);
    const S = f.smax * sig((ti - f.sit) / f.w) * fp * burn * over, ht = 0.35 * f.smax * sig((ti - f.sit - 6) / f.w) * Math.exp(-Math.max(0, ti - (f.burn - 12)) / 10) * fp;
    return { ti, S, ht, burnt: ti > f.burn, f };
  }
  function cyc() { const L = +P.L / 1000, tp = L >= VM * VM / AC ? L / VM + VM / AC : 2 * Math.sqrt(L / AC), c = tp + TJ + +P.dw, tf = 0.25 + 0.0004 * +P.m; return { tp, c, bpm: Math.min(120, 60 / c), trap: tf > tp + 0.05, tf }; }
  const htReq = () => +P.m / 1000 * GW * 6 / (BW / 0.015);
  function pDef(s, c) { const f = s.f; return clamp(0.02 + Math.max(0, (f.req - s.S) / f.req) * 0.8 + (s.burnt ? 0.5 : 0) + (c.trap ? 0.3 : 0) + (+P.pj < 0.15 ? 0.25 : 0) + (s.ht < htReq() ? 0.15 : 0), 0, 0.95); }
  function windowOf(tw) { const f = film(); let lo = null, hi = null; for (let t = 80; t <= 240; t += 1) { const s = seal(t, tw, +P.pj); if (s.S >= f.req && !s.burnt) { if (lo == null) lo = t; hi = t; } } return { lo, hi }; }

  let seed = 1, on = false, ph = 0, made = 0, bad = 0, nb = 0, cur = null, cy = null, fo = 0, nT = 0;
  const bx = new Float32Array(NB), bq = new Uint8Array(NB);
  function upd() { cur = seal(+P.tj, +P.dw, +P.pj); cy = cyc(); jawM.emissive.copy(X.col(+P.tj > 190 ? "#ff2d0f" : "#ff7a1f")); jawM.emissiveIntensity = clamp((+P.tj - 60) / 160, 0.05, 1.2); draw(); }
  function draw() {
    const s = cur, c = cy, f = s.f;
    pn.scr.set((cx, W, H) => {
      txt(cx, "VFFS · " + f.n, 22, 30, { f: F(26, 800), c: "#e2e8f0", mw: W - 44 });
      txt(cx, `${nf(c.bpm, 0)} уут/мин · ${nf(c.bpm * 60 * +P.m / 1000, 0)} кг/ц`, 22, 74, { f: F(30, 800), c: "#4ade80" });
      const bw = W - 44, tot = c.c, x0 = 22; [[c.tp, "#38bdf8", "татах"], [TJ, "#94a3b8", "эрүү"], [+P.dw, "#f97316", "битүүмжлэх"]].reduce((x, [t, col, n]) => { const w = bw * t / tot; cx.fillStyle = col; cx.fillRect(x, 100, w - 3, 34); if (w > 90) txt(cx, n, x + 8, 117, { f: F(18, 800), c: "#0f172a" }); return x + w; }, x0);
      txt(cx, `T эрүү ${+P.tj} °C → T завсар ${nf(s.ti, 1)} °C (SIT ${f.sit}, шатах ${f.burn})`, 22, 168, { f: F(22, 700), c: s.burnt ? "#f87171" : s.ti >= f.sit ? "#cbd5e1" : "#fbbf24", mw: W - 44 });
      txt(cx, `Бат бэх ${nf(s.S, 1)} Н/15 мм (≥ ${f.req}) · халуун наалдац ${nf(s.ht, 2)} (≥ ${nf(htReq(), 2)})`, 22, 206, { f: F(22, 700), c: s.S >= f.req ? "#4ade80" : "#f87171", mw: W - 44 });
      txt(cx, `Үйлдвэрлэсэн ${made} · дефекттэй ${bad}${c.trap ? " · бүтээгдэхүүн эрүүнд!" : ""}`, 22, H - 28, { f: F(22, 700), c: c.trap ? "#fbbf24" : "#93c5fd", mw: W - 44 });
    });
  }
  function cfgChart() {
    if (P.cv === "speed") { X.chartCfg({ x: "Битүүмжлэх хугацаа, с", y: "Уут/мин", type: "both", series: [{ n: `L = ${+P.L} мм`, c: "#2563eb" }, { n: "Одоогийн", c: "#e11d48" }, { n: "", c: "#ffffff" }, { n: "", c: "#ffffff" }], xr: [0, 1], yr: [0, 130], lines: [] });
      const a = [], d0 = P.dw; for (let t = 0.1; t <= 1.0001; t += 0.05) { P.dw = t; a.push([t, cyc().bpm]); } P.dw = d0; X.plotSet(0, a); X.plotSet(1, [[+P.dw, cy.bpm]]); }
    else { const f = film(); X.chartCfg({ x: "T эрүү, °C", y: "Бат бэх, Н/15 мм (ASTM F88)", type: "line", series: [{ n: "t = 0.15 с", c: "#94a3b8" }, { n: "t = 0.30 с", c: "#0891b2" }, { n: "t = 0.60 с", c: "#7c3aed" }, { n: "Одоогийн t", c: "#e11d48" }], xr: [80, 240], yr: [0, f.smax * 1.1], lines: [{ y: f.req, n: "шаардлага", c: "#16a34a" }] });
      [0.15, 0.3, 0.6, +P.dw].forEach((tw, i) => { const a = []; for (let t = 80; t <= 240; t += 4) a.push([t, seal(t, tw, +P.pj).S]); X.plotSet(i, a); }); }
  }
  function spawn() {
    let a = (seed ^ Math.imul(made + 1, 0x9E3779B1)) >>> 0; a = Math.imul(a ^ (a >>> 16), 0x85EBCA6B); a = Math.imul(a ^ (a >>> 13), 0xC2B2AE35); a ^= a >>> 16;
    const d = (a >>> 0) / 4294967296 < pDef(cur, cy); made++; if (d) bad++;
    for (let i = NB - 1; i > 0; i--) { bx[i] = bx[i - 1]; bq[i] = bq[i - 1]; } bx[0] = 0.0; bq[0] = d ? 1 : 0; nb = Math.min(NB, nb + 1);
  }
  function placeBags(fill) {
    const L5 = +P.L / 1000 * 5;
    for (let i = 0; i < NB; i++) { if (i < nb) { put(bags, i, bx[i] + 0.3, 0.52, 0.2, 0, 0, Math.PI / 2, 0.3, L5, 0.8); bags.setColorAt(i, bcol[bq[i]]); } else hide(bags, i); }
    put(bags, NB, 0, 1.5 - L5 * 0.5 * fill, 0, 0, 0, 0, 0.8, Math.max(0.05, L5 * fill), 0.36); bags.setColorAt(NB, bcol[2]);
    bags.instanceMatrix.needsUpdate = true; if (bags.instanceColor) bags.instanceColor.needsUpdate = true;
  }

  const I = {
    title: "Босоо дүүргэх-хэлбэржүүлэх-битүүмжлэх (VFFS) машин: эрүүний температур–хугацаа, битүүмжлэлийн цонх, хурд",
    goal: "VFFS машины хөндлөн эрүүний <b>температур, битүүмжлэх хугацаа, даралт</b>-аас давхаргын завсрын температур ба битүүмжлэлийн бат бэх (<b>ASTM F88</b>) хэрхэн хамаарахыг тодорхойлж хальс бүрийн <b>битүүмжлэлийн цонх</b>-ыг олох; халуун наалдацаар бүтээгдэхүүний жинг даах эсэхийг шалгах; <b>ASTM F2096</b> алдагдлын сорилоор чанарыг баталгаажуулж, татлагын мөчлөгөөс уут/мин-ийг дээд зэргээр нэмэгдүүлэх.",
    kit: ["Үе үеийн хөдөлгөөнт VFFS машин (сервотой татах тууз)", "Хэлбэржүүлэх хүзүүвч ба хоолой (уутны өргөн 160 мм)", "Тогтмол дулаантай хөндлөн ба босоо эрүү, термопар", "Олон толгойт жинлүүр", "Сунгалтын машин 15 мм тууз (ASTM F88), алдагдлын ванн (ASTM F2096)", "Хальс: PET/LDPE, BOPP/CPP, PET/Al/LDPE"],
    theory: "<p><b>Дулаан дамжуулалт</b> (хагас хязгааргүй хавтан, хоёр талаас): давхаргын завсрын температур T<sub>i</sub> = T<sub>эрүү</sub> − (T<sub>эрүү</sub> − T₀)·erf(δ/(2√(α·t))), δ — гадна давхарга + битүүмжлэгч давхаргын зузаан, α ≈ 1.1·10⁻⁷ м²/с. Битүүмжлэл T<sub>i</sub> ≥ SIT (битүүмжлэл эхлэх T) үед үүсч, T<sub>i</sub> &gt; T<sub>шатах</sub> үед гадна давхарга агшиж, нүх гарна — энэ хоёрын хоорондох муж нь <b>битүүмжлэлийн цонх</b>.</p>" +
      "<p><b>Бат бэх</b> (ASTM F88, Н/15 мм) S = S<sub>max</sub>·σ((T<sub>i</sub> − SIT)/w)·f(p) — даралт бага бол хүрэлцэхгүй, хэт их бол битүүмжлэгч шахагдаж нимгэрнэ. <b>Халуун наалдац</b> (hot tack) нь эрүү нээгдмэгц уут бүтээгдэхүүний жинг даах ёстой: F = m·g·k<sub>цохилт</sub>/(W/15 мм), k ≈ 6. SIT, S<sub>max</sub> — сургалтын утга.</p>" +
      "<p><b>Мөчлөг</b> (үе үеийн): трапец татлага t<sub>т</sub> = L/v<sub>max</sub> + v<sub>max</sub>/a (L ≥ v²/a), t<sub>мөчлөг</sub> = t<sub>т</sub> + t<sub>эрүү</sub> + t<sub>битүүмжлэх</sub>, хурд = 60/t<sub>мөчлөг</sub>. Бүтээгдэхүүн уналт дуусахаас өмнө эрүү хаагдвал эрүүнд хавчигдаж алдагдал гарна.</p>",
    safety: "Эрүү 100–230 °C — машин ажиллаж байхад хамгаалалтын хаалга түгжээтэй (ISO 14119), хаалга нээгдэхэд сервог унтраана; хальс солиход LOTO, хурц хутга; эрүүний хавчих хүч их — гараа оруулахгүй; хальсны ороомог хүнд (≥ 20 кг) — өргөх хэрэгсэл ашиглана; шатсан хальсны утаанаас агааржуулна.",
    steps: ["Хальс, уутны урт, бүтээгдэхүүний жинг сонгоно", "Эрүүний T, хугацаа, даралтыг тохируулж машиныг асаана", "ASTM F88-аар битүүмжлэлийн бат бэхийг хэмжинэ", "ASTM F2096-аар 10 уутанд алдагдлын сорил хийнэ", "Одоогийн хугацаанд битүүмжлэлийн цонхыг тодорхойлно", "Хугацааг богиносгож уут/мин-ийг нэмэгдүүлэн чанартай хослуулна"],
    params: [
      { k: "film", n: "Хальс", opts: Object.entries(FILM).map(([k, v]) => [k, v.n]), v: "pe" },
      { k: "tj", n: "Хөндлөн эрүүний T", u: "°C", min: 90, max: 230, step: 5, v: 140 },
      { k: "dw", n: "Битүүмжлэх хугацаа", u: "с", min: 0.1, max: 1.0, step: 0.05, v: 0.3 },
      { k: "pj", n: "Эрүүний даралт", u: "МПа", min: 0.05, max: 0.6, step: 0.05, v: 0.3 },
      { k: "L", n: "Уутны урт", u: "мм", min: 100, max: 350, step: 10, v: 200 },
      { k: "m", n: "Бүтээгдэхүүний жин", u: "г", min: 50, max: 1000, step: 50, v: 250 },
      { k: "cv", n: "График", opts: [["window", "Битүүмжлэлийн цонх (S–T)"], ["speed", "Хурд — хугацаа"]], v: "window" },
    ],
    actions: [{ k: "run", n: "Машин асаах / зогсоох", pri: true, icon: "play" }, { k: "f88", n: "Бат бэхийн сорил (ASTM F88)", icon: "search" }, { k: "leak", n: "Алдагдлын сорил (ASTM F2096)", icon: "drop" }, { k: "win", n: "Битүүмжлэлийн цонх тодорхойлох", icon: "check" }],
    chart: { x: "T эрүү, °C", y: "Н/15 мм", type: "line", series: [{ n: "0.15" }, { n: "0.30" }, { n: "0.60" }, { n: "одоо" }] },
    cols: ["Сорил", "Хальс", "T эрүү, °C", "Хугацаа, с", "T завсар, °C", "Бат бэх, Н/15 мм", "Уут/мин", "Дүгнэлт"],
    view: { pos: [2.2, 6.8, 13.6], target: [0, 3.8, 0] },
    reset() { seed = newSeed(); on = false; ph = 0; made = 0; bad = 0; nb = 0; nT = 0; upd(); cfgChart(); placeBags(0); X.result(null); },
    onParam(k) { upd(); cfgChart(); },
    onAction(k) {
      const s = cur, f = s.f, c = cy, tag = P.film;
      if (k === "run") { on = !on; if (on) X.step(1); draw(); }
      else if (k === "f88") {
        const r = rng(seed + 7 + nT * 31), v = []; nT++; for (let i = 0; i < 5; i++) v.push(Math.max(0, s.S * (1 + 0.06 * r.g()))); const mu = v.reduce((a, b) => a + b, 0) / 5, sd = Math.sqrt(v.reduce((a, b) => a + (b - mu) ** 2, 0) / 4);
        const mode = s.burnt ? "шатсан, нүхтэй" : s.ti < f.sit + 4 ? "хальслах (адгезийн)" : s.S > 0.9 * f.smax ? "урагдах (когезийн)" : "хальслах";
        X.row(["ASTM F88 (n = 5)", f.s, +P.tj, +P.dw, +nf(s.ti, 1), `${nf(mu, 1)} ± ${nf(sd, 1)}`, +nf(c.bpm, 0), `${mode}; ${mu >= f.req ? "✓" : "✗ < " + f.req}`]); X.step(2);
      } else if (k === "leak") {
        const r = rng(seed + 991 + nT * 17), p = pDef(s, c); nT++; let n = 0; for (let i = 0; i < 10; i++) if (r() < p) n++;
        const why = [s.S < f.req ? "сул битүүмжлэл (суваг)" : "", s.burnt ? "шатсан нүх" : "", c.trap ? "бүтээгдэхүүн эрүүнд" : "", +P.pj < 0.15 ? "үрчлээ (даралт бага)" : "", s.ht < htReq() ? "халуун наалдац хүрэлцэхгүй" : ""].filter(Boolean).join(", ");
        X.row(["ASTM F2096 (10 уут)", f.s, +P.tj, +P.dw, +nf(s.ti, 1), +nf(s.S, 1), +nf(c.bpm, 0), n ? `✗ ${n}/10 бөмбөлөгтэй: ${why || "санамсаргүй"}` : "✓ 0/10"]); X.step(3);
      } else if (k === "win") {
        const w = windowOf(+P.dw), ht = htReq();
        X.row(["Цонх", f.s, w.lo == null ? "—" : `${w.lo}–${w.hi}`, +P.dw, "—", `≥ ${f.req}`, +nf(c.bpm, 0), w.lo == null ? "✗ цонх байхгүй — хугацааг уртасгана" : `өргөн ${w.hi - w.lo} K`]); X.step(4);
        X.result(`<b>${f.n}, t = ${+P.dw} с, p = ${+P.pj} МПа:</b> битүүмжлэлийн цонх ${w.lo == null ? "<b>байхгүй</b>" : `<b>${w.lo}–${w.hi} °C</b> (өргөн ${w.hi - w.lo} K)`}; одоогийн ${+P.tj} °C-д T<sub>i</sub> = ${nf(s.ti, 1)} °C, S = ${nf(s.S, 1)} Н/15 мм, халуун наалдац ${nf(s.ht, 2)} (шаардлага ${nf(ht, 2)}). Мөчлөг ${nf(c.c, 2)} с (татлага ${nf(c.tp, 2)}, эрүү ${TJ}, битүүмжлэл ${+P.dw}) → <b>${nf(c.bpm, 0)} уут/мин</b>${c.trap ? "; бүтээгдэхүүний уналт (" + nf(c.tf, 2) + " с) татлагаас урт — эрүүнд хавчигдана" : ""}. Хугацааг богиносгоход цонх өндөр T руу шилжиж нарийсна — хурд ба найдвартай байдлын тэнцвэр.`);
        if (tag === "opp" && w.lo != null && w.hi - w.lo < 15) X.note("BOPP/CPP-ийн цонх нарийн — эрүүний T-г ±3 °C-д барина");
      }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); if (!cy) return;
      const c = cy, L5 = +P.L / 1000 * 5;
      if (on) {
        ph += dt; if (ph >= c.c) { ph -= c.c; spawn(); }
        const pull = ph < c.tp, close = ph >= c.tp && ph < c.c, cl = close ? clamp(Math.min(ph - c.tp, c.c - ph) / (TJ / 2), 0, 1) : 0;
        jaws[0].position.z = lerp(0.62, 0.2, cl); jaws[1].position.z = -lerp(0.62, 0.2, cl); finB.position.z = lerp(0.62, 0.47, cl);
        if (pull) { fo = (fo + dt * VM * 1.6) % 1; ftex.offset.y = fo; ttex.offset.y = fo * 1.5; btex.offset.y = -fo * 4; roll.rotation.x -= dt * 2.2; }
        for (let i = 0; i < nb; i++) bx[i] = Math.min(4.4, bx[i] + dt * 0.9);
        placeBags(pull ? ph / c.tp : 1);
      } else placeBags(0);
    },
    read() { const s = cur, c = cy; return [["T завсар (давхарга)", nf(s.ti, 1), "°C"], ["Бат бэх (таамаг)", nf(s.S, 1), "Н/15 мм"], ["Халуун наалдац", nf(s.ht, 2), "Н/15 мм"], ["Мөчлөг", nf(c.c, 2), "с"], ["Хурд", nf(c.bpm, 0), "уут/мин"], ["Үйлдвэрлэсэн / дефекттэй", `${made} / ${bad}`]]; },
    busy: () => on,
    snap: () => ({ seed, on, made, bad, nT }),
    load(s) { if (!s) return; seed = (+s.seed >>> 0) || seed; on = !!s.on; made = num(s.made, 0, 1e7, 0) | 0; bad = clamp(num(s.bad, 0, 1e7, 0) | 0, 0, made); nT = num(s.nT, 0, 1e6, 0) | 0; upd(); },
    dispose() { ttex.dispose(); },
  };
  return I;
};

/* ======================= auto — савлах дамжлагын PLC: PackML, дараалал, мэдрэгч, алдааны хамгаалалт ======================= */
M.auto = (X) => {
  const P = X.p, NBT = 14, YB = 1.0, XF = -0.6, XC = 2.4, PEX = [-4.8, XF, XC, 4.0], XR = 4.6, SC = 0.01, TR = 0.5;
  const ST = ["Stopped", "Resetting", "Idle", "Starting", "Execute", "Holding", "Held", "Unholding", "Suspending", "Suspended", "Unsuspending", "Stopping", "Aborting", "Aborted", "Clearing"];
  const SN = ["Зогссон", "Тэглэх", "Бэлэн", "Эхлэх", "Ажиллах", "Түр зогсох…", "Түр зогссон", "Сэргэх", "Хүлээлтэд…", "Хүлээлт", "Хүлээлтээс…", "Зогсох…", "Яаралтай…", "Ослын зогсолт", "Цэвэрлэх"];
  const NEXT = { 1: 2, 3: 4, 5: 6, 7: 4, 8: 9, 10: 4, 11: 0, 12: 13, 14: 0 };
  const FN = { jam: "Гаралтад шил түгжрэх", pe2stuck: "PE2 гацсан (байнга 1)", pe2dirty: "PE2 линз бохир (чичиргээ)", nozzle: "Хошууны доод мэдрэгч (B2) гэмтсэн", capempty: "Таг дууссан", overload: "Туузны хөдөлгүүрийн хэт ачаалал" };
  const STEP1 = ["S0 шил хүлээх", "S1 хошуу буулгах", "S2 дүүргэх", "S3 хошуу өргөх", "S4 суллах"], STEP2 = ["S0 шил хүлээх", "S1 таглах", "S2 суллах"];
  // дамжуулагч, тууз, хашлага
  for (const x of [-6, -2, 2, 6]) for (const z of [-0.35, 0.35]) X.add(X.cyl(0.05, 0.05, 0.8, "#94a3b8"), x, 0, z);
  X.add(X.box(13.4, 0.2, 1.0, "#475569", SS), 0, 0.78, 0);
  const [bcv, bcx] = canvas(128, 32); bcx.fillStyle = "#1f2937"; bcx.fillRect(0, 0, 128, 32); bcx.fillStyle = "#374151"; for (let x = 0; x < 128; x += 16) bcx.fillRect(x, 0, 6, 32);
  const btx = ctex(bcv); btx.wrapS = btx.wrapT = T.RepeatWrapping; btx.repeat.set(26, 1); X.add(X.box(13.2, 0.03, 0.82, own(X, "#ffffff", { map: btx, r: 0.8 })), 0, 0.98, 0);
  for (const z of [-0.43, 0.43]) X.add(X.box(13.2, 0.05, 0.04, "#cbd5e1", SS), 0, 1.5, z);
  // шил (InstancedMesh): их бие, шингэн, таг
  const bg = new T.LatheGeometry([[0, 0], [0.33, 0], [0.34, 0.06], [0.34, 1.4], [0.29, 1.62], [0.14, 1.85], [0.13, 2.1], [0, 2.1]].map(([x, y]) => new T.Vector2(x, y)), 16);
  const bot = imesh(X, bg, own(X, "#86efac", { r: 0.1, op: 0.45 }), NBT), lq = imesh(X, (() => { const g = new T.CylinderGeometry(0.29, 0.29, 1, 14); g.translate(0, 0.5, 0); return g; })(), own(X, "#f97316", { r: 0.3 }), NBT);
  const cap = imesh(X, (() => { const g = new T.CylinderGeometry(0.15, 0.15, 0.14, 12); g.translate(0, 0.07, 0); return g; })(), X.mat("#dc2626", { r: 0.5 }), NBT);
  bot.renderOrder = 2;
  // зогсоогч цилиндр, дүүргэгч, таглагч, түлхэгч
  const stp = [XF + 0.36, XC + 0.36].map((x) => { X.add(X.box(0.3, 0.3, 0.5, "#1d4ed8", SS), x, 1.25, -0.85); const r = X.box(0.08, 0.08, 0.5, "#e5e7eb", SS); X.add(r, x, 1.35, -0.55); return r; });
  X.add(X.box(0.5, 4.2, 0.5, "#94a3b8", SS), XF, 0, -1.4); X.add(X.box(0.5, 0.3, 1.5, "#94a3b8", SS), XF, 3.9, -0.75); X.add(X.cyl(0.55, 0.55, 0.9, STEEL, SS), XF, 4.2, -1.3);
  const noz = X.cyl(0.07, 0.07, 0.9, "#cbd5e1", SS); X.add(noz, XF, 3.0, 0);
  X.add(X.box(0.5, 4.2, 0.5, "#94a3b8", SS), XC, 0, -1.4); X.add(X.box(0.5, 0.3, 1.5, "#94a3b8", SS), XC, 3.9, -0.75);
  const chuck = X.cyl(0.2, 0.2, 0.4, "#334155", SS); X.add(chuck, XC, 3.3, 0);
  X.add(X.tube([[XC - 0.6, 5.2, -0.4], [XC - 0.5, 4.0, -0.3], [XC - 0.3, 3.4, -0.1]], 0.12, own(X, STEEL, { op: 0.5 }))); const capsV = X.box(0.25, 1, 0.25, "#dc2626"); X.add(capsV, XC - 0.6, 4.1, -0.4);
  const push = X.box(0.4, 0.4, 0.08, "#f59e0b", SS); X.add(push, XR, 1.1, -0.5); X.add(X.box(0.3, 0.3, 0.6, "#1d4ed8", SS), XR, 1.2, -1.1);
  X.add(X.box(1.4, 0.06, 1.0, "#64748b"), XR, 0.9, 1.3);
  // фото мэдрэгч (туяа), хамгаалалтын хаалга, яаралтай зогсоох товч, гэрлэн дохио
  const beamM = PEX.map(() => own(X, "#ef4444", { e: "#ef4444", ei: 0.3, op: 0.6 }));
  PEX.forEach((x, i) => { X.add(X.box(0.14, 0.2, 0.12, "#111827"), x, 1.55, -0.62); X.add(X.box(0.14, 0.2, 0.06, "#fbbf24"), x, 1.55, 0.62); const b = X.box(0.025, 0.025, 1.2, beamM[i]); X.add(b, x, 1.64, 0); X.label("PE" + (i + 1), [x, 2.0, 0.7]); });
  const door = new T.Group(); door.position.set(XF, 4.0, 0.75); X.g.add(door); const dp = X.box(3.0, 3.0, 0.04, X.glass()); dp.position.y = -3.0; dp.renderOrder = 2; door.add(dp);
  { const fr = X.box(3.0, 0.08, 0.06, "#facc15"); fr.position.y = -3.0; door.add(fr); } X.tag(door, "Хамгаалалтын хаалга — дарж нээх/хаах", () => I.onAction("door"));
  X.add(X.box(0.6, 1.4, 0.4, "#e5e7eb", { r: 0.5 }), -5.6, 0, 1.6); const es = X.cyl(0.18, 0.22, 0.16, "#dc2626", { r: 0.4 }); es.rotation.x = Math.PI / 2; X.add(es, -5.6, 1.15, 1.82); X.tag(es, "Яаралтай зогсоох товч (ISO 13850) — дарах", () => I.onAction("estop"));
  const lampM = ["#22c55e", "#f59e0b", "#ef4444"].map((c) => own(X, c, { e: c, ei: 0.05 })); lampM.forEach((m, i) => X.add(X.cyl(0.14, 0.14, 0.24, m), XF + 0.55, 4.25 + (2 - i) * 0.26, -1.4));
  X.label("Дүүргэгч", [XF, 5.6, -1.4]); X.label("Таглагч", [XC, 4.6, -1.4]); X.label("Гологдлын түлхэгч", [XR, 2.0, -1.1]);
  const pn = panel(X, 3.7, 2.3, 0.5, { px: 1024 }); X.add(pn.g, -4.0, 0, -2.4, 0.2);

  // төлөв
  const bx = new Float32Array(NBT), bz = new Float32Array(NBT), bf = new Float32Array(NBT), bc = new Uint8Array(NBT), br = new Uint8Array(NBT), bs = new Uint8Array(NBT);
  const raw = new Uint8Array(4), db = new Uint8Array(4), dc = new Float32Array(4);
  const HN = 200, hT = new Float32Array(HN), hS = new Uint8Array(HN * 4), ser = [[], [], [], []];
  let seed = 1, fr = rng(1), nb = 0, st = 0, stT = 0, simT = 0, s1 = 0, s1T = 0, s2 = 0, s2T = 0, nzY = 0, y1 = 1, y2 = 1, y1T = 0, y2T = 0, y3 = false, capT = 0, pushT = 0;
  let arrT = 0, starveT = 0, jamT = 0, estop = false, doorOpen = false, flt = null, tInj = 0, jamPend = false, caps = 40, ovT = 0, trip = false, good = 0, rej = 0, spill = 0, falseTr = 0, hazard = 0, det = [], alarms = [], hN = 0, hI = 0, hAcc = 0, flick = 0;
  const conv = () => (st === 4 || st === 8 || st === 9 || st === 10) && !trip;
  function setSt(s) { st = s; stT = 0; if (s === 4 || s === 3 || s === 7) { s1 = s1 === 2 ? 1 : 0; s2 = 0; s1T = s2T = 0; } draw(); }
  function alarm(code, msg) { const first = !alarms.length; alarms.unshift({ t: simT, code, msg, first }); if (alarms.length > 7) alarms.pop(); }
  function hold(code, msg) {
    if (st !== 4 && st !== 8 && st !== 9 && st !== 10) return; alarm(code, msg); setSt(5);
    if (flt) { const d = simT - tInj; det.push(d); X.row([+nf(simT, 1), FN[flt], "Түр зогссон (Held)", `${code} ${msg}`, +nf(d, 2), "✓ илрүүлэв"]); X.note(`${code}: ${msg}`, true); }
    else { falseTr++; X.row([+nf(simT, 1), "Гэмтэлгүй", "Түр зогссон (Held)", `${code} ${msg}`, "—", "✗ хуурамч зогсолт — таймерыг тохируулна"]); X.note(`Хуурамч зогсолт: ${code} ${msg}`, true); }
    summary();
  }
  function abort(code, msg) { if (st === 12 || st === 13) return; alarm(code, msg); setSt(12); X.row([+nf(simT, 1), msg, "Яаралтай зогссон (Aborted)", code, "—", "аюулгүйн функц ажиллав"]); }
  function addBottle() { if (nb >= NBT || (nb && bx[nb - 1] < -5.7)) return false; bx[nb] = -6.4; bz[nb] = 0; bf[nb] = 0; bc[nb] = 0; br[nb] = 0; bs[nb] = 0; nb++; return true; }
  function delBottle(i) { for (let j = i; j < nb - 1; j++) { bx[j] = bx[j + 1]; bz[j] = bz[j + 1]; bf[j] = bf[j + 1]; bc[j] = bc[j + 1]; br[j] = br[j + 1]; bs[j] = bs[j + 1]; } nb--; }
  const under = (x0) => { for (let i = 0; i < nb; i++) if (!bz[i] && Math.abs(bx[i] - x0) < 0.12) return i; return -1; };
  function scan(h) {
    simT += h; stT += h;
    if (NEXT[st] != null && stT >= TR) setSt(NEXT[st]);
    // туузны хөдөлгүүр, хэт ачаалал
    if (flt === "overload" && conv()) { ovT += h; if (ovT > 2 && !trip) { trip = true; hold("A30", "Туузны дулааны реле (M1)"); } }
    const run = conv(), v = run ? +P.vb * 10 : 0;
    if (run) { arrT += h; if (arrT >= 60 / +P.rate) { if (addBottle()) arrT = 0; else arrT = 60 / +P.rate; } }
    // шилний хөдөлгөөн (урдаас нь): зогсоогч, хоорондын зай, түгжрэл
    let lim = 99;
    for (let i = 0; i < nb; i++) {
      if (bz[i] > 0) { bz[i] = Math.min(1.4, bz[i] + h * 4); continue; }
      let x = bx[i]; if (!bs[i]) x += v * h;
      if (y1 > 0.5 && bx[i] <= XF + 1e-4 && x > XF) x = XF; if (y2 > 0.5 && bx[i] <= XC + 1e-4 && x > XC) x = XC;
      if (jamPend && bx[i] < PEX[3] && x >= PEX[3]) { x = PEX[3]; bs[i] = 1; jamPend = false; }
      if (x > lim - 0.72) x = Math.max(bx[i], lim - 0.72); bx[i] = x; lim = x;
      if (br[i] && bx[i] >= XR - 0.05 && !bz[i]) { bz[i] = 0.01; pushT = 0.3; rej++; }
    }
    for (let i = nb - 1; i >= 0; i--) if (bx[i] > 6.6 || bz[i] >= 1.4) { if (bx[i] > 6.6 && !br[i]) good++; delBottle(i); }
    // мэдрэгч (туяа) + гэмтэл + дебаунс
    for (let k = 0; k < 4; k++) { let r = 0; for (let i = 0; i < nb; i++) if (!bz[i] && Math.abs(bx[i] - PEX[k]) < 0.33) { r = 1; break; } raw[k] = r; }
    if (flt === "pe2stuck") raw[1] = 1;
    if (flt === "pe2dirty") { flick -= h; if (flick <= 0) flick = raw[1] ? 0.06 + fr() * 0.12 : 0.15 + fr() * 0.3; else if (flick < 0.04) raw[1] = raw[1] ? 0 : 1; }
    const tdb = +P.tdb / 1000; for (let k = 0; k < 4; k++) { if (raw[k] !== db[k]) { dc[k] += h; if (dc[k] >= tdb) { db[k] = raw[k]; dc[k] = 0; } } else dc[k] = 0; }
    // гүйцэтгэх элементүүд
    const nzT = s1 === 1 || s1 === 2 ? 1 : 0; nzY += clamp(nzT - nzY, -h / 0.4, h / 0.4);
    if (y1T > 0) { y1T -= h; y1 = 0; } else y1 = 1; if (y2T > 0) { y2T -= h; y2 = 0; } else y2 = 1;
    const B2 = nzY > 0.98 && flt !== "nozzle", B1 = nzY < 0.02;
    y3 = st === 4 && s1 === 2; if (y3) { const b = under(XF); if (b >= 0 && nzY > 0.9) bf[b] = Math.min(1, bf[b] + h / 1.6); else spill += h; }
    if (pushT > 0) pushT -= h;
    // станц 1 — дүүргэгч (SFC)
    if (st === 4) {
      s1T += h; const wd = +P.tstep;
      if (s1 === 0) { if (db[1]) { s1 = 1; s1T = 0; } }
      else if (s1 === 1) { if (B2) { s1 = 2; s1T = 0; } else if (s1T > wd) hold("A12", "Хошуу доош буусангүй (B2)"); }
      else if (s1 === 2) { const b = under(XF); if (b >= 0 && bf[b] >= 0.98) { s1 = 3; s1T = 0; } else if (s1T > wd) hold("A13", "Дүүргэлтийн хугацаа хэтэрсэн (LS)"); }
      else if (s1 === 3) { if (B1) { s1 = 4; s1T = 0; y1T = 0.35; } else if (s1T > wd) hold("A14", "Хошуу дээш гарсангүй (B1)"); }
      else if (s1 === 4) { if (!db[1] && y1T <= 0) { s1 = 0; s1T = 0; } else if (s1T > wd) hold("A15", "PE2 чөлөөлөгдсөнгүй"); }
      // станц 2 — таглагч
      s2T += h;
      if (s2 === 0) { if (db[2]) { s2 = 1; s2T = 0; capT = 0; } }
      else if (s2 === 1) { if (caps <= 0) hold("A20", "Таг дууссан (доод түвшин)"); else { capT += h; if (capT >= 0.6) { const b = under(XC); if (b >= 0) { bc[b] = 1; caps--; if (flt === "capempty") caps = 0; } s2 = 2; s2T = 0; y2T = 0.35; } } }
      else if (s2 === 2) { if (!db[2] && y2T <= 0) { s2 = 0; s2T = 0; } else if (s2T > wd) hold("A22", "PE3 чөлөөлөгдсөнгүй"); }
      // шалгалт (PE4 — хараа): таггүй, дутуу дүүргэлттэй → гологдол
      for (let i = 0; i < nb; i++) if (!bz[i] && !br[i] && bx[i] >= PEX[3] && bx[i] - v * h < PEX[3] && (!bc[i] || bf[i] < 0.95)) br[i] = 1;
    }
    // түгжрэл (PE4 удаан хаагдсан), тэжээл тасрах (PE1)
    if (run && db[3]) { jamT += h; if (jamT > +P.tjam && st === 4) hold("A21", `Түгжрэл: PE4 ${nf(+P.tjam, 1)} с-ээс удаан хаагдсан`); } else jamT = 0;
    if (st === 4) { if (db[0] || nb > 1) starveT = 0; else { starveT += h; if (starveT > 8) { setSt(8); alarm("I01", "Тэжээл тасарсан (хүлээлт)"); } } }
    if (st === 9 && db[0]) setSt(10);
    // цагийн диаграмм (0.05 с тутам)
    hAcc += h; if (hAcc >= 0.05) { hAcc = 0; hT[hI] = simT; hS[hI * 4] = db[1]; hS[hI * 4 + 1] = y1 > 0.5 ? 1 : 0; hS[hI * 4 + 2] = y3 ? 1 : 0; hS[hI * 4 + 3] = run ? 1 : 0; hI = (hI + 1) % HN; hN = Math.min(HN, hN + 1); }
  }
  function plotTiming() {
    for (let s = 0; s < 4; s++) { const a = ser[s]; while (a.length < hN) a.push([0, 0]); for (let j = 0; j < hN; j++) { const k = (hI - hN + j + HN) % HN; a[j][0] = hT[k]; a[j][1] = hS[k * 4 + s] * 0.8 + (3 - s) * 2; } X.plotSet(s, a); }
    if (hN) X.chartCfg({ xr: [Math.max(0, simT - 10), Math.max(10, simT)] });
  }
  function summary() {
    const avg = det.length ? det.reduce((a, b) => a + b, 0) / det.length : null, sc = Math.max(0, 100 - falseTr * 10 - hazard * 25 - rej * 2 - Math.round(spill * 10));
    X.result(`<b>Шилэн сав:</b> сайн ${good}, гологдол ${rej}, асгаралт ${nf(spill, 1)} с. <b>Хамгаалалт:</b> илрүүлсэн гэмтэл ${det.length}${avg != null ? ` (дундаж ${nf(avg, 2)} с)` : ""}, хуурамч зогсолт ${falseTr}, хамгаалалтгүй аюултай нөхцөл ${hazard}. Анхны дохиолол (first-out): ${alarms.find((a) => a.first)?.code || "—"}. Түгжрэлийн таймер нь шил мэдрэгчийг өнгөрөх хугацаанаас (d/v = ${nf(0.07 / +P.vb, 2)} с) урт, алхмын хяналтын таймер дүүргэлтээс (1.6 с) урт байх ёстой. <b>Оноо: ${sc}</b>`);
  }
  function draw() {
    const on = st === 4, amber = st === 5 || st === 6 || st === 8 || st === 9 || st === 2, red = st === 12 || st === 13 || (st === 6 && alarms.length);
    lampM[0].emissiveIntensity = on ? 1.4 : 0.05; lampM[1].emissiveIntensity = amber ? 1.4 : 0.05; lampM[2].emissiveIntensity = red ? 1.6 : 0.05;
    pn.scr.set((c, W, H) => {
      txt(c, `PackML: ${ST[st]} — ${SN[st]}`, 22, 30, { f: F(30, 800), c: "#e2e8f0", mw: W - 300 }); txt(c, `t ${nf(simT, 1)} с`, W - 22, 30, { a: "right", f: F(24, 700), c: "#94a3b8" });
      const cw = (W - 44) / 5, ch = 56; for (let i = 0; i < 15; i++) { const x = 22 + (i % 5) * cw, y = 62 + ((i / 5) | 0) * (ch + 8); rr(c, x, y, cw - 8, ch, 8); c.fillStyle = i === st ? (i === 13 || i === 12 ? "#dc2626" : i === 4 ? "#16a34a" : "#d97706") : "#1e293b"; c.fill(); txt(c, SN[i], x + (cw - 8) / 2, y + ch / 2, { a: "center", f: F(20, 700), c: i === st ? "#fff" : "#94a3b8", mw: cw - 16 }); }
      const y0 = 62 + 3 * (ch + 8) + 14;
      txt(c, `Дүүргэгч: ${STEP1[s1]}   Таглагч: ${STEP2[s2]}   Таг: ${caps}`, 22, y0, { f: F(22, 700), c: "#93c5fd", mw: W - 44 });
      txt(c, `Сайн ${good} · гологдол ${rej} · хуурамч зогсолт ${falseTr} · аюул ${hazard}${estop ? " · ЯАРАЛТАЙ ТОВЧ ДАРАГДСАН" : ""}${doorOpen ? " · ХААЛГА НЭЭЛТТЭЙ" : ""}`, 22, y0 + 36, { f: F(22, 700), c: estop || doorOpen ? "#f87171" : "#cbd5e1", mw: W - 44 });
      alarms.slice(0, 4).forEach((a, i) => txt(c, `${a.first ? "▶ " : "   "}${nf(a.t, 1)} с  ${a.code}  ${a.msg}`, 22, y0 + 76 + i * 32, { f: F(21, 700), c: a.first ? "#fbbf24" : "#fca5a5", mw: W - 44 }));
    });
  }
  function vis() {
    for (let i = 0; i < NBT; i++) { if (i < nb) { const x = bx[i], z = bz[i]; put(bot, i, x, YB, z); put(lq, i, x, YB + 0.06, z, 0, 0, 0, 1, Math.max(0.001, bf[i] * 1.35), 1); if (bc[i]) put(cap, i, x, YB + 2.08, z); else hide(cap, i); } else { hide(bot, i); hide(lq, i); hide(cap, i); } }
    bot.instanceMatrix.needsUpdate = lq.instanceMatrix.needsUpdate = cap.instanceMatrix.needsUpdate = true;
    stp[0].position.z = y1 > 0.5 ? -0.12 : -0.55; stp[1].position.z = y2 > 0.5 ? -0.12 : -0.55; noz.position.y = 3.6 - nzY * 0.62; push.position.z = pushT > 0 ? 0.3 : -0.5;
    for (let k = 0; k < 4; k++) beamM[k].emissiveIntensity = raw[k] ? 1.6 : 0.25;
    capsV.scale.y = Math.max(0.02, caps / 40); door.rotation.x = doorOpen ? -1.2 : 0;
  }

  const I = {
    title: "Савлах дамжлагын PLC: PackML төлөвийн машин, алхамт дараалал, мэдрэгчийн шүүлтүүр ба алдааны хамгаалалт",
    goal: "Шил дүүргэж таглах дамжлагын PLC програмыг <b>PackML (ISA-TR88.00.02)</b> төлөвийн машинаар (Stopped → Idle → Execute, Held, Suspended, Aborted) ажиллуулж; дүүргэгч ба таглагчийн <b>SFC алхмын хяналтын таймер</b>, фото мэдрэгчийн <b>дебаунс</b>, <b>түгжрэлийн таймер</b>-ыг тохируулан гэмтэл оруулж илрүүлэх хугацааг хэмжих; хуурамч зогсолтгүй, аюулгүйн функц (яаралтай зогсолт ISO 13850, хаалганы түгжээ ISO 14119) зөв ажиллах тохиргоог олох.",
    kit: ["PLC (IEC 61131-3), 10 мс скан", "Фото мэдрэгч PE1–PE4 (PNP), хараа шалгагч", "Пневматик зогсоогч Y1, Y2, хошууны цилиндр (B1/B2 зэгсэн мэдрэгч)", "Дүүргэх хавхлага Y3, түвшний мэдрэгч LS, таглагч", "Туузны хөдөлгүүр M1, дулааны реле", "Яаралтай зогсоох товч, түгжээтэй хамгаалалтын хаалга, гэрлэн дохио, HMI"],
    theory: "<p><b>PackML</b> (ISA-TR88.00.02, OMAC): машин 17 стандарт төлөвтэй — тогтвортой (Stopped, Idle, Execute, Held, Suspended, Aborted …) ба шилжилтийн (Starting, Holding, Unholding, Aborting, Clearing …); Hold — машины дотоод гэмтэл (оператор засна), Suspend — гадаад шалтгаан (тэжээл тасрах), Abort — аюулгүйн зогсолт. Энд 15 төлөвийг ашиглав.</p>" +
      "<p><b>SFC алхам ба хяналт:</b> алхам бүр шилжих нөхцөлтэй (B2, LS, B1, PE2); хэрэв хугацаандаа биелэхгүй бол алхмын хяналтын таймер (watchdog) дохиолол өгч Held болгоно — t<sub>ажиглах</sub> &gt; t<sub>хэвийн</sub>·(1.5–2). <b>Дебаунс</b>: оролт t<sub>db</sub> хугацаанд тогтвортой байж байж л өөрчлөгдөнө — чичиргээт (бохир линз) дохиог шүүнэ, харин удаашруулна. <b>Түгжрэлийн таймер</b>: шил мэдрэгчийг өнгөрөх хэвийн хугацаа t = d/v (d = 70 мм) — таймер үүнээс урт ч бага байх ёстой. <b>Анхны дохиолол (first-out)</b> нь гинжин дохиоллын эх шалтгааныг тодруулна.</p>" +
      "<p><b>Аюулгүй байдал:</b> яаралтай зогсолт (ISO 13850, ангилал 0/1), хамгаалалтын хаалганы түгжээ (ISO 14119), удирдлагын системийн аюулгүй хэсэг (ISO 13849-1, PL). Түгжээг идэвхгүй болгох нь хүнд зөрчил.</p>",
    safety: "Гэмтэл засахаас өмнө машиныг Held/Aborted төлөвт оруулж, хаалганы түгжээ ба LOTO-г хэрэглэнэ; түгжээ, яаралтай товчийг тойрч гүйлгэхийг (bypass) хориглоно; пневматик системийн даралтыг гаргасны дараа цилиндрт хүрнэ; хагарсан шилийг бээлийтэй цэвэрлэнэ; хүнсний бүтээгдэхүүн асгарвал ариутгана.",
    steps: ["Reset → Start: машиныг Execute төлөвт оруулна", "Хэвийн ажиллагаанд цагийн диаграммыг ажиглана", "Гэмтэл сонгож оруулаад илрүүлсэн хугацаа ба анхны дохиоллыг бүртгэнэ", "Гэмтлийг засаж Unhold-оор сэргээнэ", "Дебаунс, түгжрэл, алхмын таймерыг хуурамч зогсолтгүй болтол тохируулна", "Яаралтай зогсолт, хаалганы түгжээг шалгаж дүгнэнэ"],
    params: [
      { k: "vb", n: "Туузны хурд", u: "м/с", min: 0.1, max: 0.5, step: 0.05, v: 0.25 },
      { k: "rate", n: "Тэжээлийн урсгал", u: "шил/мин", min: 6, max: 30, step: 1, v: 10 },
      { k: "tdb", n: "Мэдрэгчийн дебаунс t_db", u: "мс", min: 0, max: 200, step: 5, v: 10 },
      { k: "tjam", n: "Түгжрэлийн таймер (PE4)", u: "с", min: 0.2, max: 3, step: 0.1, v: 0.5 },
      { k: "tstep", n: "Алхмын хяналтын таймер", u: "с", min: 1, max: 8, step: 0.5, v: 3 },
      { k: "ilk", n: "Хаалганы түгжээ (ISO 14119)", bool: true, v: true },
      { k: "flt", n: "Оруулах гэмтэл", opts: Object.entries(FN), v: "jam" },
    ],
    actions: [{ k: "reset", n: "Reset (тэглэх)", icon: "reset" }, { k: "start", n: "Start", pri: true, icon: "play" }, { k: "stop", n: "Stop", icon: "stop" }, { k: "unhold", n: "Unhold (сэргээх)", icon: "check" },
      { k: "clear", n: "Clear (ослын дараа)", icon: "check" }, { k: "inj", n: "Гэмтэл оруулах", icon: "zap" }, { k: "fix", n: "Гэмтэл засах", icon: "tag" }, { k: "estop", n: "Яаралтай зогсоох товч", icon: "stop" }, { k: "door", n: "Хамгаалалтын хаалга нээх/хаах", icon: "eye" }],
    chart: { x: "t, с", y: "Дохио", type: "line", series: [{ n: "PE2 (шүүсэн)", c: "#2563eb" }, { n: "Зогсоогч Y1", c: "#16a34a" }, { n: "Дүүргэх Y3", c: "#f59e0b" }, { n: "Тууз M1", c: "#e11d48" }], yr: [-0.5, 7.5] },
    cols: ["Хугацаа, с", "Үйл явдал", "Төлөв", "Дохиолол", "Илрүүлэх хугацаа, с", "Дүгнэлт"],
    view: { pos: [0.6, 7.2, 13.6], target: [0, 2.2, 0] },
    reset() {
      seed = newSeed(); fr = rng(seed ^ 0xF00D); nb = 0; st = 0; stT = 0; simT = 0; s1 = s2 = 0; s1T = s2T = 0; nzY = 0; y1T = y2T = 0; y1 = y2 = 1; arrT = 0; starveT = 0; jamT = 0; estop = false; doorOpen = false;
      flt = null; jamPend = false; caps = 40; ovT = 0; trip = false; good = rej = 0; spill = 0; falseTr = 0; hazard = 0; det = []; alarms = []; hN = hI = 0; db.fill(0); raw.fill(0); dc.fill(0); flick = 0; for (const a of ser) a.length = 0; X.plotClear(); vis(); draw(); X.result(null);
    },
    onParam(k) { if (k === "ilk" && !P.ilk) X.note("Анхаар: хаалганы түгжээг идэвхгүй болгох нь ISO 14119-ийн зөрчил", true); draw(); },
    onAction(k) {
      if (k === "reset") { if (st !== 0) { X.note("Reset зөвхөн «Зогссон» төлөвөөс", true); return; } if (estop || (doorOpen && P.ilk)) { X.note("Яаралтай товч/хаалгыг эхлээд хэвийн болгоно", true); return; } alarms = []; setSt(1); X.step(0); }
      else if (k === "start") { if (st !== 2) { X.note("Start зөвхөн «Бэлэн» (Idle) төлөвөөс — эхлээд Reset", true); return; } setSt(3); }
      else if (k === "stop") { if ([2, 4, 6, 9].includes(st)) setSt(11); }
      else if (k === "unhold") { if (st !== 6) { X.note("Unhold зөвхөн «Түр зогссон» (Held) төлөвөөс", true); return; } if (flt === "overload" && trip) { X.note("Дулааны реле хөргөж, гэмтлийг засна уу", true); return; } setSt(7); X.step(3); }
      else if (k === "clear") { if (st !== 13) { X.note("Clear зөвхөн «Ослын зогсолт» (Aborted) төлөвөөс", true); return; } if (estop) { X.note("Яаралтай товчийг суллана уу", true); return; } setSt(14); }
      else if (k === "inj") { if (flt) { X.note("Өмнөх гэмтлийг засна уу", true); return; } flt = oneOf(P.flt, Object.keys(FN), "jam"); tInj = simT; if (flt === "jam") jamPend = true; if (flt === "capempty") caps = Math.min(caps, 1); if (flt === "overload") ovT = 0;
        X.row([+nf(simT, 1), "Гэмтэл оруулав: " + FN[flt], `${ST[st]}`, "—", "—", "—"]); X.step(2); }
      else if (k === "fix") { if (!flt) { X.note("Идэвхтэй гэмтэл алга"); return; } if (flt === "jam") { for (let i = nb - 1; i >= 0; i--) if (bs[i]) delBottle(i); jamPend = false; } if (flt === "capempty") caps = 40; if (flt === "overload") { trip = false; ovT = 0; }
        X.row([+nf(simT, 1), "Засав: " + FN[flt], `${ST[st]}`, "—", "—", "дараа нь Unhold/Clear"]); flt = null; }
      else if (k === "estop") { estop = !estop; if (estop) abort("E01", "Яаралтай зогсоох товч дарагдав"); X.step(5); }
      else if (k === "door") {
        doorOpen = !doorOpen;
        if (doorOpen && [3, 4, 7, 8, 9, 10].includes(st)) { if (P.ilk) abort("S01", "Хамгаалалтын хаалга нээгдэв (түгжээ)"); else { hazard++; alarm("W01", "Хаалга нээлттэй — хөдөлгөөн зогсоогүй!"); X.row([+nf(simT, 1), "Хаалга нээв", ST[st], "W01", "—", "✗ аюултай: түгжээгүй"]); X.note("Аюултай: хаалга нээлттэй байхад машин ажиллаж байна!", true); } }
        X.step(5);
      }
      vis(); draw(); summary();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); const n = Math.min(5, Math.max(1, Math.round(dt / SC)));
      for (let i = 0; i < n; i++) scan(dt / n);
      if (conv()) btx.offset.x = (btx.offset.x - dt * +P.vb * 10 / 13.2 * 26) % 1;
      if (st === 4 && s2 === 1) chuck.rotation.y += dt * 12;
      vis(); if (tg(dt)) { draw(); plotTiming(); }
    },
    read() { return [["PackML төлөв", `${ST[st]} (${SN[st]})`], ["Дүүргэгчийн алхам", STEP1[s1]], ["Таглагчийн алхам", STEP2[s2]], ["Сайн / гологдол", `${good} / ${rej}`], ["Хуурамч зогсолт", falseTr], ["Шил мэдрэгчийг өнгөрөх", nf(0.07 / +P.vb, 2), "с"], ["Идэвхтэй гэмтэл", flt ? FN[flt] : "—"]]; },
    busy: () => conv() || NEXT[st] != null,
    snap: () => ({ seed, st, simT, good, rej, falseTr, hazard, caps, estop, doorOpen, flt, det: det.slice(-10), spill }),
    load(s) {
      if (!s) return; seed = (+s.seed >>> 0) || seed; st = clamp(+s.st | 0, 0, 14); simT = num(s.simT, 0, 1e7, 0); good = num(s.good, 0, 1e7, 0) | 0; rej = num(s.rej, 0, 1e7, 0) | 0; falseTr = num(s.falseTr, 0, 1e5, 0) | 0;
      hazard = num(s.hazard, 0, 1e5, 0) | 0; caps = num(s.caps, 0, 40, 40) | 0; estop = !!s.estop; doorOpen = !!s.doorOpen; flt = s.flt && Object.hasOwn(FN, s.flt) ? s.flt : null; spill = num(s.spill, 0, 1e6, 0);
      det = Array.isArray(s.det) ? s.det.slice(-10).map((v) => num(v, 0, 1e6, 0)) : []; vis(); draw();
    },
    dispose() {},
  };
  const tg = gate(4);
  return I;
};

/* ======================= diag — хатаагчийн сэнсний холхивчийн чичиргээ: FFT тохиргоо, холхивчийн давтамж, ISO 20816-3, P–F ======================= */
M.diag = (X) => {
  const P = X.p, G0 = 9806.65, FR = 17.56, FMO = 24.58, NBL = 8, FBE = 6.43, FRES = 3200, ZR = 0.04, PSD0 = 4e-9, AD = ZR * TAU * FRES;
  // холхивчийн каталог (сургалтын геометр, мм): n — бөмбөлөг/өнхрүүр, d — диаметр, D — тойргийн диаметр, a — контакт өнцөг
  const BR = { "6309": { n: 8, d: 17.46, D: 72.5, a: 0 }, "6212": { n: 10, d: 15.88, D: 85, a: 0 }, "22212E": { n: 17, d: 14, D: 82.5, a: 9.5 }, "UC212": { n: 9, d: 19.05, D: 85, a: 0 } }, BK = Object.keys(BR);
  const bf = (k) => { const b = BR[k] || BR["6309"], r = b.d / b.D * Math.cos(b.a * D2R); return { o: b.n / 2 * FR * (1 - r), i: b.n / 2 * FR * (1 + r), b: b.D / (2 * b.d) * FR * (1 - r * r), c: FR / 2 * (1 - r) }; };
  const MT = { stud: ["Шураг (M6 стад)", 25000], glue: ["Цавуудсан суурь", 15000], mag: ["Хавтгай соронз", 7000], mag2: ["Хоёр туйлт соронз", 2500], hand: ["Гар шугам (probe)", 800] };
  const WN = { hann: "Ханн", rect: "Тэгш өнцөгт", flat: "Хавтгай оройт" };
  const FT = { or: "Гадна цагираг (BPFO)", ir: "Дотор цагираг (BPFI)", ball: "Бөмбөлөг (BSF)", cage: "Сепаратор (FTF)", unb: "Тэнцвэргүй (1×)", belt: "Оосор (f_о)" };
  const SIG = { or: "Гадна цагираг: BPFO ба гармоникууд, хажуугийн зурвасгүй (ачааллын бүс хөдөлгөөнгүй); эхлээд хурдатгалын спектрт ≈3.2 кГц резонансын «овоолго» BPFO-ийн алхамтай гарна.", ir: "Дотор цагираг: BPFI-ийн гармоник ба ±1× хажуугийн зурвас — гэмтэл эргэлт бүрт ачааллын бүсээр өнгөрч цохилт модуляцлагдана.", ball: "Бөмбөлөг: 2·BSF-ийн гармоник ба ±FTF хажуугийн зурвас (бөмбөлөг хоёр цагирагт ээлжлэн цохино, сепаратортой хамт эргэнэ).", cage: "Сепаратор: эргэлтээс доорх FTF, 1× ± FTF хажуугийн зурвас; далайц бага тул хандлагаар илрүүлнэ.", unb: "Тэнцвэргүй: 1× радиал давамгайлна, гармоник бага, фаз тогтвортой — ISO 21940-11-ээр газар дээр нь тэнцвэржүүлнэ.", belt: "Оосор: f_о = π·D·n/L ба гармоник нь 1×-ээс доор; суларсан, элэгдсэн оосорт өснө — таталтыг тохируулж, иж бүрнээр солино." };
  const Hm = (f) => { const r = f / (MT[P.mount] || MT.mag)[1]; return 1 / Math.sqrt((1 - r * r) ** 2 + (0.12 * r) ** 2); };
  const Haa = (f, fm) => P.aa ? 1 / Math.sqrt(1 + (f / (1.1 * fm)) ** 20) : 1;
  const zoneOf = (v) => v <= 1.4 ? "A" : v <= 2.8 ? "B" : v <= 4.5 ? "C" : "D", ZC = { A: "#22c55e", B: "#84cc16", C: "#f59e0b", D: "#ef4444" };
  const hx = (r1, r2, len, c, o, x0, y, z) => { const m = hc(X, r1, r2, len, c, o, x0); m.position.y = y; m.position.z = z; X.g.add(m); return m; };

  // --- 3D: ган суурь, мотор, оосор дамжуулга, хоёр холхивчийн их бие, төвөөс зугтах сэнс, акселерометр, анализатор ---
  const SY = 2.0, SZ = 0.4, MY = 1.0, MZ = -1.6, FX = 1.95, PX0 = -3.05;
  X.add(X.box(8.8, 0.25, 3.8, "#334155", { r: 0.6, m: 0.4 }), -0.6, 0, -0.5);
  X.add(X.box(1.7, 0.4, 1.0, "#1e293b"), -2.0, 0.25, MZ); hx(0.5, 0.5, 1.7, "#2563eb", { r: 0.45, m: 0.3 }, -2.85, MY, MZ); hx(0.42, 0.42, 0.14, "#1e3a8a", {}, -1.15, MY, MZ);
  X.add(X.box(0.42, 0.3, 0.42, "#1e40af"), -2.0, MY + 0.42, MZ); hx(0.05, 0.05, 0.3, STEEL, SS, PX0 - 0.1, MY, MZ); hx(0.07, 0.07, 5.6, STEEL, SS, -3.25, SY, SZ);
  const pul = (y, z, r) => { const g = new T.Group(); g.position.set(PX0, y, z); X.g.add(g); g.add(hc(X, r, r, 0.18, "#64748b", SS)); const mk = X.box(0.2, 0.08, 0.08, "#f8fafc"); mk.position.y = r * 0.6; g.add(mk); return g; };
  const pF = pul(SY, SZ, 0.55), pM = pul(MY, MZ, 0.39);
  { const ph = Math.atan2(MY - SY, MZ - SZ), pts = [];
    for (let i = 0; i <= 12; i++) { const a = ph + Math.PI / 2 + Math.PI * i / 12; pts.push(new T.Vector3(PX0, SY + 0.58 * Math.sin(a), SZ + 0.58 * Math.cos(a))); }
    for (let i = 0; i <= 12; i++) { const a = ph - Math.PI / 2 + Math.PI * i / 12; pts.push(new T.Vector3(PX0, MY + 0.42 * Math.sin(a), MZ + 0.42 * Math.cos(a))); }
    const belt = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts, true), 96, 0.05, 6, true), X.mat("#111827", { r: 0.85 })); X.g.add(belt); X.tag(belt, "Шаантаг оосор SPA: f_о = π·D·n/L = 6.43 Гц"); }
  const housM = own(X, "#64748b", { r: 0.4, m: 0.5, e: "#ff3b1f", ei: 0 });
  let hB = null;
  for (const [x, nm] of [[-2.1, "A (дамжуулгын тал)"], [0.7, "B (сэнсний тал)"]]) {
    X.add(X.box(0.7, 1.35, 0.7, "#475569", { m: 0.4 }), x, 0.25, SZ);
    const hb = new T.Group(); hb.position.set(x, SY, SZ); X.g.add(hb); const base = X.rbox(1.15, 0.2, 0.62, 0.04, "#64748b", SS); base.position.y = -0.42; hb.add(base);
    const h = hc(X, 0.42, 0.42, 0.55, x > 0 ? housM : X.mat("#64748b", { r: 0.4, m: 0.5 })); hb.add(h);
    for (const s of [-1, 1]) { const b = X.cyl(0.05, 0.05, 0.1, "#1f2937"); b.position.set(s * 0.45, -0.22, 0); hb.add(b); }
    X.tag(h, `Холхивчийн их бие ${nm}`, x > 0 ? () => doAcq() : null); if (x > 0) hB = hb;
  }
  { const s = hx(1.75, 1.75, 1.0, "#94a3b8", { r: 0.45, m: 0.5, open: true, side: 2, seg: 40 }, FX - 0.5, SY, SZ); X.tag(s, "Төвөөс зугтах сэнс: 1054 эрг/мин, 8 ир, BPF = 140.5 Гц");
    hx(1.75, 1.75, 0.04, "#7c8a9b", { m: 0.5, seg: 40 }, FX - 0.54, SY, SZ); const gl = hx(1.75, 1.75, 0.03, X.glass(), { seg: 40 }, FX + 0.49, SY, SZ); gl.renderOrder = 2;
    X.add(X.box(1.0, 2.0, 1.0, "#94a3b8", { r: 0.45, m: 0.5 }), FX, SY + 0.2, SZ + 1.2); const rg = ring(X, 0.7, 0.07, "#64748b", SS); rg.rotation.y = Math.PI / 2; rg.position.set(FX + 0.53, SY, SZ); X.g.add(rg); }
  const wh = new T.Group(); wh.position.set(FX, SY, SZ); X.g.add(wh); wh.add(hc(X, 0.26, 0.26, 0.5, "#475569", SS)); wh.add(hc(X, 1.45, 1.45, 0.04, "#cbd5e1", SS, -0.26));
  for (let j = 0; j < NBL; j++) { const pv = new T.Group(); pv.rotation.x = j * TAU / NBL; const b = X.box(0.5, 0.78, 0.05, "#e2e8f0", SS); b.position.y = 0.62; b.rotation.x = 0.35; pv.add(b); wh.add(pv); }
  // акселерометр: суулгах арга бүрт тусдаа загвар
  const SEN = {}, sg = new T.Group(); sg.position.set(0.7, SY + 0.42, SZ); X.g.add(sg);
  const body = (g, y, rz = 0) => { const b = X.cyl(0.08, 0.08, 0.3, "#e5e7eb", { m: 0.7, r: 0.3 }); b.position.y = y; b.rotation.z = rz; g.add(b); const k = X.cyl(0.04, 0.04, 0.1, "#1f2937"); k.position.set(-Math.sin(rz) * 0.3, y + Math.cos(rz) * 0.3, 0); k.rotation.z = rz; g.add(k); };
  for (const k of Object.keys(MT)) { const g = new T.Group(); sg.add(g); SEN[k] = g; }
  SEN.stud.add(X.cyl(0.1, 0.1, 0.04, "#94a3b8", { seg: 6 })); body(SEN.stud, 0.04);
  SEN.glue.add(X.cyl(0.13, 0.13, 0.03, "#fde68a")); body(SEN.glue, 0.03);
  SEN.mag.add(X.cyl(0.16, 0.16, 0.1, "#dc2626")); body(SEN.mag, 0.1);
  { const m2 = X.box(0.4, 0.12, 0.22, "#dc2626"); SEN.mag2.add(m2); body(SEN.mag2, 0.12); }
  { const tip = X.cyl(0.02, 0.02, 0.55, STEEL, SS); tip.rotation.z = 0.35; SEN.hand.add(tip); body(SEN.hand, 0.5, 0.35); const gr = X.cyl(0.07, 0.07, 0.4, "#f97316"); gr.position.set(-0.32, 0.8, 0); gr.rotation.z = 0.35; SEN.hand.add(gr); }
  X.tag(sg, "Акселерометр 100 мВ/g (IEPE) — суулгах арга нь давтамжийн мужийг тогтооно");
  X.add(X.box(1.2, 0.85, 0.8, "#78716c"), -4.4, 0, 1.6); X.add(X.rbox(0.62, 0.12, 0.95, 0.05, "#1f2937", { r: 0.5 }), -4.4, 0.85, 1.6);
  const ana = X.screen(0.5, 0.36, { px: 256, bg: "#052e1a" }); ana.mesh.rotation.x = -Math.PI / 2 + 0.5; X.add(ana.mesh, -4.4, 1.02, 1.6);
  X.wire([0.7, SY + 0.85, SZ], [-4.4, 1.0, 1.25], "#0f172a", { sag: 1.2, r: 0.025 });
  const mon = X.monitor({ w: 3.9, h: 2.4 }); X.add(mon.g, -5.7, 0, -1.6, 0.45);
  X.label("Мотор 1475 эрг/мин (24.58 Гц)", [-2.0, MY + 0.95, MZ]); X.label("Сэнс 1054 эрг/мин (17.56 Гц), 8 ир", [FX, SY + 2.0, SZ]);
  X.label("Холхивч A", [-2.1, SY + 0.65, SZ]); X.label("Холхивч B + акселерометр", [0.7, SY + 1.15, SZ]); X.label("Оосор", [PX0, SY + 0.85, SZ - 0.4]);

  // --- үнэн төлөв (seed-ээс): холхивчийн төрөл, гэмтэл, хөгжлийн хурд, гулсалт ---
  let seed = 1, tb = "6309", alt = "6212", tf = "or", s0 = 1, rate = 0.3, slip = 0.01, w = 0, acqN = 0, stop = false, dxd = null, trV = [], trH = [], Q = null, tv = 0;
  function truth() { const r = rng(seed); tb = BK[(r() * 4) | 0]; alt = BK[(BK.indexOf(tb) + 1 + ((r() * 3) | 0)) % 4]; const u = r();
    tf = u < 0.3 ? "or" : u < 0.55 ? "ir" : u < 0.7 ? "ball" : u < 0.8 ? "cage" : u < 0.9 ? "unb" : "belt"; s0 = 0.9 + 0.6 * r(); rate = 0.22 + 0.16 * r(); slip = 0.005 + 0.01 * r(); }
  const stg = () => clamp(s0 + rate * w, 0, 4.2), isB = () => tf === "or" || tf === "ir" || tf === "ball" || tf === "cage";
  const dfq = () => { const z = bf(tb), sl = 1 - slip; return tf === "or" ? z.o * sl : tf === "ir" ? z.i * sl : tf === "ball" ? 2 * z.b * sl : z.c * sl; };
  // дискрет бүрэлдэхүүн [f, v оргил мм/с, …]
  function comps(e) {
    const cl = [], z = bf(tb), sl = 1 - slip, B = isB(), add = (f, v) => { if (f > 0.5 && v > 1e-4) cl.push(f, v); };
    const unb = tf === "unb" ? 1.6 * e ** 1.4 : 0, loose = B ? 1.2 * Math.max(0, e - 3.2) : 0, belt = tf === "belt" ? 0.9 * e ** 1.3 : 0;
    add(FR, 1.0 + unb + loose); add(2 * FR, 0.35 + 0.7 * loose + 0.05 * unb); add(3 * FR, 0.15 + 0.55 * loose); add(4 * FR, 0.4 * loose);
    add(FMO, 0.5); add(2 * FMO, 0.2); add(100, 0.25); add(NBL * FR, 0.9); add(2 * NBL * FR, 0.3);
    for (let k = 1; k <= 4; k++) add(k * FBE, (k === 1 ? 0.3 : 0.08) + belt / k);
    const vd = B && tf !== "cage" ? 1.5 * Math.max(0, e - 2.5) ** 1.3 : 0;
    if (vd) { const fd = dfq(); for (let k = 1; k <= 6; k++) { const a = vd / k ** 0.7; add(k * fd, a);
      if (tf === "ir") { add(k * fd - FR, 0.45 * a); add(k * fd + FR, 0.45 * a); } if (tf === "ball") { add(k * fd - z.c * sl, 0.35 * a); add(k * fd + z.c * sl, 0.35 * a); } } }
    if (tf === "cage") { const c = Math.max(0, e - 1.8); add(z.c * sl, 0.5 * c); add(FR - z.c * sl, 0.35 * c); add(FR + z.c * sl, 0.35 * c); add(2 * z.c * sl, 0.2 * c); }
    return cl;
  }
  // цохилтын давтамж ба резонансын оргил хурдатгал (g)
  const impA = (e) => !isB() ? 0 : tf === "cage" ? 0.25 * Math.max(0, e - 2.2) : e < 1 ? 0 : e < 2 ? 0.08 * (e - 1) : e < 3 ? 0.08 + 0.9 * (e - 2) : 0.98 + 1.8 * (e - 3);
  const hay = (e) => isB() ? 0.02 * (1 + 30 * Math.max(0, e - 3) ** 2) : 0.02;
  // маршрутын үзүүлэлт: v RMS 10–1000 Гц (ISO 20816-3), a RMS 1–10 кГц
  function ind(e) { const cl = comps(e); let v2 = PSD0 * G0 * G0 / (TAU * TAU) * 0.099;
    for (let i = 0; i < cl.length; i += 2) if (cl[i] >= 10 && cl[i] <= 1000) v2 += (cl[i + 1] * Hm(cl[i])) ** 2 / 2;
    const h = Hm(FRES), a2 = PSD0 * 9000 + PSD0 * hay(e) * FRES * Math.PI / (4 * ZR) * h * h + h * h * impA(e) ** 2 * dfq() / (4 * AD); return { v: Math.sqrt(v2), a: Math.sqrt(a2) }; }

  // --- хэмжилт: хугацааны дохио → цонх → FFT → чадлын дундаж (+ шуугиан давтамжийн мужид) ---
  const NMAX = 16384, buf = new Float32Array(NMAX * 16), re = new Float64Array(NMAX), im = new Float64Array(NMAX), win = new Float64Array(NMAX), SP = new Float64Array(6401), DD = new Float64Array(6401), WF = new Float32Array(NMAX);
  let winK = "", wCG = 1, wEB = 1;
  function mkWin(N) { const k = P.win + N; if (k === winK) return; winK = k; let s = 0, s2 = 0;
    for (let n = 0; n < N; n++) { const x = TAU * n / N, v = P.win === "rect" ? 1 : P.win === "flat" ? 0.21557895 - 0.41663158 * Math.cos(x) + 0.277263158 * Math.cos(2 * x) - 0.083578947 * Math.cos(3 * x) + 0.006947368 * Math.cos(4 * x) : 0.5 - 0.5 * Math.cos(x); win[n] = v; s += v; s2 += v * v; }
    wCG = s / N; wEB = N * s2 / (s * s); }
  function disp() { if (!Q) return DD; const vel = P.unit !== "acc"; for (let k = 0; k <= Q.Ln; k++) { const f = k * Q.df, a = Math.sqrt(SP[k]); DD[k] = vel ? (f >= 2 ? a * G0 / (TAU * f) : 0) : a; } return DD; }
  function acquire(idx) {
    const Fm = +P.fmax, Ln = +P.lines, N = Math.round(2.56 * Ln), fs = 2.56 * Fm, nav = clamp(Math.round(+P.avg) || 1, 1, 16), NT = N * nav, e = stg(), r = rng((seed ^ Math.imul(idx + 1, 2654435761)) >>> 0);
    buf.fill(0, 0, NT); const cl = comps(e), als = [];
    for (let i = 0; i < cl.length; i += 2) { const f = cl[i], ag = cl[i + 1] * TAU * f / G0 * Hm(f) * Haa(f, Fm); if (ag < 1e-7) continue; if (f > fs / 2 && ag > 0.002) als.push(f);
      const d = TAU * f / fs, cd = Math.cos(d), sd = Math.sin(d), p0 = TAU * r(); let c = Math.cos(p0), s = Math.sin(p0);
      for (let n = 0; n < NT; n++) { buf[n] += ag * s; const c2 = c * cd - s * sd; s = s * cd + c * sd; c = c2; if ((n & 4095) === 4095) { const m = 1 / Math.hypot(c, s); c *= m; s *= m; } } }
    const fi = dfq(), Ai = impA(e) * Hm(FRES) * Haa(FRES, Fm);
    if (fi > 0 && Ai > 1e-6) { const wd = TAU * FRES * Math.sqrt(1 - ZR * ZR), Tp = 1 / fi, Lm = Math.ceil(7 / AD * fs), Tt = NT / fs, fc = bf(tb).c * (1 - slip), jit = 0.004 + 0.02 * Math.max(0, e - 3);
      if (FRES > fs / 2) als.push(FRES);
      for (let t = r() * Tp; t < Tt; t += Tp * Math.max(0.5, 1 + jit * r.g())) { const md = tf === "ir" ? 0.55 + 0.45 * Math.cos(TAU * FR * t) : tf === "ball" ? 0.5 + 0.5 * Math.cos(TAU * fc * t) : 1, amp = Ai * md * (1 + 0.15 * r.g());
        const j0 = Math.ceil(t * fs), j1 = Math.min(NT, j0 + Lm); for (let j = j0; j < j1; j++) { const q = j / fs - t; buf[j] += amp * Math.exp(-AD * q) * Math.sin(wd * q); } } }
    mkWin(N); SP.fill(0, 0, Ln + 1); const sc = 2 / (N * wCG) ** 2, R = re.subarray(0, N), I = im.subarray(0, N);
    for (let a = 0; a < nav; a++) { const o = a * N; for (let n = 0; n < N; n++) { R[n] = buf[o + n] * win[n]; I[n] = 0; } fft(R, I); for (let k = 0; k <= Ln; k++) SP[k] += (R[k] * R[k] + I[k] * I[k]) * sc / nav; }
    const df = Fm / Ln, hs = hay(e);
    for (let k = 1; k <= Ln; k++) { const f = k * df, q2 = (f / FRES) ** 2, hr = 1 / ((1 - q2) ** 2 + 4 * ZR * ZR * q2), h = Hm(f) * Haa(f, Fm); let ex = 0; for (let a = 0; a < nav; a++) ex -= Math.log(1 - 0.999999 * r()); SP[k] += PSD0 * (1 + hs * hr) * h * h * df * wEB * ex / nav; }
    SP[0] = 0;
    // долгионы хэлбэр (эхний блок + шуугиан), оргил хүчин зүйл, куртозис
    const sn = Math.sqrt(PSD0 * Fm); let s2 = 0, s4 = 0, pk = 0; for (let n = 0; n < N; n++) { const x = buf[n] + sn * r.g(); WF[n] = x; s2 += x * x; s4 += x ** 4; pk = Math.max(pk, Math.abs(x)); }
    const rms = Math.sqrt(s2 / N); let v2 = 0, a2 = 0; for (let k = 1; k <= Ln; k++) { const f = k * df; if (f >= 10 && f <= 1000) v2 += SP[k] * (G0 / (TAU * f)) ** 2; if (f >= 1000 && f <= 10000) a2 += SP[k]; }
    Q = { idx, e, Fm, Ln, df, N, fs, T: N / fs, nav, win: P.win, aa: !!P.aa, mount: P.mount, cg: wCG, eb: wEB, v: Math.sqrt(v2 / wEB), a: Fm >= 2000 ? Math.sqrt(a2 / wEB) : null, cf: pk / Math.max(rms, 1e-12), ku: s4 / N / Math.max(rms ** 4, 1e-24), nW: Math.min(N, Math.round(fs * 0.2)), als };
    // оргилууд (дэлгэцийн нэгжээр), параболын интерполяц
    const D = disp(), cand = []; for (let k = 2; k < Ln; k++) if (D[k] >= D[k - 1] && D[k] > D[k + 1]) cand.push(k);
    cand.sort((a, b) => D[b] - D[a]); Q.pk = cand.slice(0, 6).filter((k) => D[k] > 0.03 * D[cand[0]]).map((k) => { const al = Math.log(D[k - 1] + 1e-12), be = Math.log(D[k] + 1e-12), ga = Math.log(D[k + 1] + 1e-12), dn = al - 2 * be + ga, p = Math.abs(dn) > 1e-12 ? clamp(0.5 * (al - ga) / dn, -0.5, 0.5) : 0; const f = (k + p) * df; return [f, D[k], idf(f, 1.5 * df)]; });
  }
  // оргилыг машины кинематик ба сонгосон холхивчийн давтамжтай тааруулах (гулсалт ≤ 2 %)
  function idf(f, tol) { if (tol > 0.1 * f) return "Δf хэт том"; const z = bf(P.brg), C = [["", FR, 8], ["мотор", FMO, 2], ["2f_с", 100, 3], ["BPF", NBL * FR, 3], ["f_о", FBE, 4], ["BPFO", z.o, 6], ["BPFI", z.i, 6], ["2·BSF", 2 * z.b, 4], ["FTF", z.c, 2]]; let best = null;
    for (const [n, f0, km] of C) for (let k = 1; k <= km; k++) { const fk = f0 * k, d = Math.abs(f - fk); if (d <= Math.max(tol, 0.02 * fk) && (!best || d / fk < best.e)) best = { n: n ? (k > 1 ? k + "×" : "") + n : k + "×", e: d / fk }; }
    if (!best) for (let k = 1; k <= 4; k++) for (const s of [-1, 1]) { const fk = k * z.i + s * FR; if (Math.abs(f - fk) <= Math.max(tol, 0.02 * fk)) return (k > 1 ? k + "×" : "") + "BPFI" + (s < 0 ? "−1×" : "+1×"); }
    return best ? best.n : "?"; }
  function curF() { const z = bf(P.brg), o = [], fm = Q ? Q.Fm : +P.fmax;
    if (P.cur === "brg") o.push(["FTF", z.c], ["1×", FR], ["BSF", z.b], ["BPFO", z.o], ["BPFI", z.i]);
    else if (P.cur === "or") for (let k = 1; k <= 6; k++) o.push([k + "×BPFO", k * z.o]);
    else if (P.cur === "ir") for (let k = 1; k <= 3; k++) o.push([k + "×BPFI", k * z.i], ["", k * z.i - FR], ["", k * z.i + FR]);
    else if (P.cur === "ball") for (let k = 1; k <= 3; k++) o.push([2 * k + "×BSF", 2 * k * z.b], ["", 2 * k * z.b - z.c], ["", 2 * k * z.b + z.c]);
    else { for (let k = 1; k <= 4; k++) o.push([k + "×", k * FR]); o.push(["BPF", NBL * FR]); }
    return o.filter((q) => q[1] < fm); }
  function specPts() { if (!Q) return []; const D = disp(), st = Math.max(1, Math.ceil(Q.Ln / 600)), o = [];
    for (let k = 1; k <= Q.Ln; k += st) { let m = -1, km = k; for (let j = k; j < Math.min(Q.Ln + 1, k + st); j++) if (D[j] > m) { m = D[j]; km = j; } o.push([+(km * Q.df).toFixed(3), +m.toPrecision(4)]); } return o; }
  function wavePts() { if (!Q) return []; const n = Q.nW, st = Math.max(1, Math.ceil(n / 600)), o = [];
    for (let i = 0; i < n; i += st) { let m = 0, j0 = i; for (let j = i; j < Math.min(n, i + st); j++) if (Math.abs(WF[j]) > Math.abs(m)) { m = WF[j]; j0 = j; } o.push([+(j0 / Q.fs * 1000).toFixed(2), +m.toFixed(4)]); } return o; }
  function cfgChart() {
    if (P.cv === "trend") { X.chartCfg({ x: "Хугацаа, долоо хоног", y: "v, мм/с · a×10, g", type: "both", series: [{ n: "v RMS 10–1000 Гц", c: "#2563eb" }, { n: "a 1–10 кГц ×10", c: "#dc2626" }], xr: null, yr: [0, null], lines: [{ y: 1.4, n: "A/B", c: "#16a34a" }, { y: 2.8, n: "B/C", c: "#f59e0b" }, { y: 4.5, n: "C/D", c: "#e11d48" }] }); X.plotSet(0, trV); X.plotSet(1, trH); }
    else if (P.cv === "wave") { X.chartCfg({ x: "Хугацаа, мс", y: "Хурдатгал, g", type: "line", series: [{ n: "a(t)", c: "#0f766e" }], xr: null, yr: null, lines: [] }); X.plotSet(0, wavePts()); }
    else { X.chartCfg({ x: "Давтамж, Гц", y: P.unit === "acc" ? "Хурдатгал, g RMS" : "Хурд, мм/с RMS", type: "line", series: [{ n: "Спектр", c: "#2563eb" }], xr: [0, Q ? Q.Fm : +P.fmax], yr: [0, null], lines: curF().map(([n, x]) => ({ x, n, c: n ? "#e11d48" : "#f59e0b" })) }); X.plotSet(0, specPts()); }
  }
  function draw() {
    const c = mon.ctx, W = mon.W, H = mon.H, iv = ind(stg()); c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    txt(c, "FFT анализатор · холхивч B, босоо", 24, 30, { f: F(26, 800), c: "#e2e8f0" }); txt(c, `${w}-р долоо хоног · ${(MT[P.mount] || MT.mag)[0]}`, W - 24, 30, { a: "right", f: F(20, 700), c: "#94a3b8" });
    if (!Q) { txt(c, "«Хэмжилт авах» — спектр энд гарна", W / 2, H / 2, { a: "center", f: F(28, 700), c: "#94a3b8" }); ana.set(["v RMS", `${nf(iv.v, 2)} мм/с`, `Бүс ${zoneOf(iv.v)}`]); mon.refresh(); return; }
    txt(c, `F_max ${Q.Fm} Гц · ${Q.Ln} мөр · Δf ${nf(Q.df, 3)} Гц · T ${nf(Q.T, 2)} с × ${Q.nav} · f_s ${nf(Q.fs, 0)} Гц · ${WN[Q.win]} · ${Q.aa ? "элгэн шүүлтүүртэй" : "ЭЛГЭН ШҮҮЛТҮҮРГҮЙ"}`, 24, 64, { f: F(18, 600), c: Q.aa ? "#93c5fd" : "#fca5a5", mw: W - 48 });
    const D = disp(), x0 = 86, y0 = 92, pw = W - 116, ph = Math.round(H * 0.5); let mx = 1e-9; for (let k = 1; k <= Q.Ln; k++) mx = Math.max(mx, D[k]);
    const ym = mx * 1.15, { PX, PY } = mplot(c, x0, y0, pw, ph, { xr: [0, Q.Fm], yr: [0, ym], xs: Q.Fm / 5, ys: ym / 4, xf: (v) => nf(v, 0), yf: (v) => nf(v, ym < 0.1 ? 3 : 2), xl: "Гц", yl: P.unit === "acc" ? "g RMS" : "мм/с RMS" });
    c.save(); c.beginPath(); c.rect(x0, y0, pw, ph); c.clip();
    for (const [n, f] of curF()) { const x = PX(f); c.strokeStyle = n ? "#f59e0b" : "rgba(245,158,11,.5)"; c.setLineDash([6, 5]); c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, y0); c.lineTo(x, y0 + ph); c.stroke(); if (n) txt(c, n, x + 4, y0 + 14, { f: F(15, 700), c: "#fbbf24" }); }
    c.setLineDash([]); c.strokeStyle = "#38bdf8"; c.lineWidth = 2; c.beginPath(); const bpp = Q.Ln / pw;
    for (let i = 0; i < pw; i++) { const k0 = Math.max(1, Math.floor(i * bpp)), k1 = Math.max(k0, Math.floor((i + 1) * bpp) - 1); let m = 0; for (let k = k0; k <= k1; k++) m = Math.max(m, D[k]); i ? c.lineTo(x0 + i, PY(m)) : c.moveTo(x0, PY(m)); }
    c.stroke(); Q.pk.forEach(([f, a], i) => { c.fillStyle = "#f472b6"; c.beginPath(); c.arc(PX(f), PY(a), 6, 0, TAU); c.fill(); txt(c, String(i + 1), PX(f), PY(a) - 16, { a: "center", f: F(16, 800), c: "#f9a8d4" }); }); c.restore();
    const ty = y0 + ph + 58; Q.pk.slice(0, 5).forEach(([f, a, n], i) => txt(c, `${i + 1}. ${nf(f, f < 100 ? 2 : 1)} Гц   ${nf(a, a < 0.1 ? 3 : 2)}   ${n}`, 30, ty + i * 27, { f: F(19, 700), c: n === "?" ? "#cbd5e1" : "#fde68a", mw: 560 }));
    const zn = zoneOf(Q.v); c.fillStyle = ZC[zn]; rr(c, W - 400, ty - 16, 370, 64, 12); c.fill(); txt(c, `v ${nf(Q.v, 2)} мм/с — бүс ${zn}`, W - 215, ty + 16, { a: "center", f: F(26, 800), c: "#0f172a" });
    txt(c, `a(1–10 кГц) ${Q.a == null ? "— (F_max < 2 кГц)" : nf(Q.a, 3) + " g"}`, W - 400, ty + 76, { f: F(19, 700), c: "#e2e8f0" }); txt(c, `Оргил хүчин зүйл ${nf(Q.cf, 1)} · куртозис ${nf(Q.ku, 1)}`, W - 400, ty + 104, { f: F(19, 700), c: "#e2e8f0" });
    ana.set(["v RMS", `${nf(Q.v, 2)} мм/с`, `Бүс ${zn}`]); mon.refresh();
  }
  function tint() { housM.emissiveIntensity = stop ? 0.7 : clamp(stg() - 3, 0, 1) * 0.45; tv = ind(stg()).v; }
  const sens = () => { for (const k of Object.keys(SEN)) SEN[k].visible = k === P.mount; };
  function doAcq() {
    if (stop) { X.note("Сэнс зогссон (функциональ эвдрэл) — «Шинэ машин»", true); return; }
    acqN++; acquire(acqN); const q = Q, top = q.pk[0];
    X.row([w, (MT[q.mount] || MT.mag)[0], q.Fm, q.Ln, +nf(q.df, 3), `${WN[q.win]} × ${q.nav}`, +nf(q.v, 2), q.a == null ? "—" : +nf(q.a, 3), top ? +nf(top[0], 1) : "—", top ? top[2] : "—"]);
    const bad = []; if (q.als.length && !q.aa) bad.push(`Элгэн шүүлтүүргүй: f_s/2 = ${nf(q.fs / 2, 0)} Гц-ээс дээш бүрэлдэхүүн (${q.als.slice(0, 3).map((f) => nf(f, 0)).join(", ")} Гц) |f − k·f_s| давтамжид хуурмаг оргил болж буулаа.`);
    if (q.Fm < 1000) bad.push("F_max < 1000 Гц тул ISO 20816-3-ын нийт түвшин (10–1000 Гц) дутуу хэмжигдэнэ.");
    if (Hm(FRES) < 0.5 && isB()) bad.push(`${(MT[q.mount] || MT.mag)[0]}-ийн резонанс f_m ≈ ${nf((MT[q.mount] || MT.mag)[1] / 1000, 1)} кГц тул ≈3.2 кГц-ийн холхивчийн резонансын мужийг дарж байна.`);
    if (q.win === "rect") bad.push("Тэгш өнцөгт цонх: дамжуулалт (leakage) их, оргилын далайц 36 % хүртэл дутуу гарч болно.");
    X.result(`<b>Хэмжилт №${acqN}</b> (${w}-р долоо хоног): f<sub>s</sub> = 2.56·F<sub>max</sub> = ${nf(q.fs, 0)} Гц, N = ${q.N}, Δf = ${nf(q.df, 3)} Гц, нэг блок T = ${nf(q.T, 2)} с, нийт ${nf(q.T * q.nav, 1)} с; цонх ${WN[q.win]} (CG ${nf(q.cg, 3)}, ENBW ${nf(q.eb, 2)} мөр). <b>v RMS = ${nf(q.v, 2)} мм/с (бүс ${zoneOf(q.v)})</b>${q.a == null ? "" : `, a(1–10 кГц) = ${nf(q.a, 3)} g`}, оргил хүчин зүйл ${nf(q.cf, 1)}, куртозис ${nf(q.ku, 1)}. Оргилууд: ${q.pk.map(([f, a, n]) => `${nf(f, 1)} Гц (${n})`).join("; ") || "—"}.${bad.length ? "<br>⚠ " + bad.join("<br>⚠ ") : ""}`);
    X.step(0); if (P.unit !== "acc" && q.Fm >= 1000) X.step(1); if (P.unit === "acc" && q.Fm >= 5000) X.step(2); if (q.pk.some((p) => /BPFO|BPFI|BSF|FTF/.test(p[2]))) X.step(3);
    cfgChart(); draw();
  }
  function week() {
    if (stop) { X.note("Сэнс зогссон — «Шинэ машин»", true); return; }
    w += 2; const e = stg(), iv = ind(e); trV.push([w, +iv.v.toFixed(2)]); trH.push([w, +(iv.a * 10).toFixed(3)]); X.step(4);
    if (e >= 4) { stop = true; X.row([w, "—", "—", "—", "—", "—", +nf(iv.v, 2), +nf(iv.a, 3), "—", "F: функциональ эвдрэл — сэнс зогсов"]); X.note("Холхивч/дамжуулга эвдэрч сэнс зогслоо (P–F муруйн F цэг)", true); }
    else X.note(`${w}-р долоо хоног: маршрутын хэмжилт v ${nf(iv.v, 2)} мм/с (бүс ${zoneOf(iv.v)}), a(1–10 кГц) ${nf(iv.a, 3)} g`);
    tint(); if (P.cv === "trend") cfgChart(); draw();
  }
  function diagnose() {
    if (dxd) { X.note("Онош батлагдсан — «Шинэ машин»-аар дахин эхэлнэ", true); return; }
    const e = stg(), z = bf(tb), okF = P.dx === tf, okB = !isB() || P.brg === tb, ok = okF && okB, left = Math.max(0, (4 - e) / rate);
    const sc = !acqN ? 0 : ok ? (e < 2 ? 80 : e < 3.3 ? 100 : stop ? 40 : 70) : okF ? 50 : 0; dxd = { dx: P.dx, brg: P.brg, w, e: +e.toFixed(2), sc };
    X.row([w, "—", "—", "—", "—", "—", "—", "—", "—", `Онош: ${P.dx === "ok" ? "хэвийн" : FT[P.dx]} / ${P.brg} → ${ok ? "зөв" : okF ? "гэмтэл зөв, холхивч буруу" : "буруу"}`]);
    X.result(`<b>${ok ? "Онош зөв." : "Онош буруу."}</b> Бодит байдал: холхивч <b>${tb}</b> (бүртгэлд ${tb} / ${alt} гэж зөрүүтэй), гэмтэл — <b>${FT[tf]}</b>, хөгжлийн үе ${nf(e, 1)} / 4 (${w}-р долоо хоног)${stop ? ", сэнс аль хэдийн эвдэрсэн (F цэг)" : `; функциональ эвдрэл хүртэл ≈ ${nf(left, 0)} долоо хоног (P–F интервал)`}. ${tb}-ийн тооцоот давтамж (f<sub>r</sub> = ${FR} Гц): BPFO ${nf(z.o, 1)}, BPFI ${nf(z.i, 1)}, BSF ${nf(z.b, 1)}, FTF ${nf(z.c, 2)} Гц; бодит гулсалт ${nf(slip * 100, 1)} %. ${SIG[tf]}${acqN ? "" : " Хэмжилтгүй онош тооцогдохгүй."} <b>Оноо: ${sc}</b>`);
    X.step(5);
  }
  function fresh() { truth(); w = 0; acqN = 0; stop = false; dxd = null; Q = null; const iv = ind(stg()); trV = [[0, +iv.v.toFixed(2)]]; trH = [[0, +(iv.a * 10).toFixed(3)]]; tint(); sens(); cfgChart(); draw(); }
  const sanP = (a) => Array.isArray(a) ? a.slice(-60).filter((p) => Array.isArray(p) && p.length === 2 && Number.isFinite(+p[0]) && Number.isFinite(+p[1])).map((p) => [+p[0], +p[1]]) : [];
  let ang = 0, tt = 0;

  const I = {
    title: "Чичиргээний оношилгоо: FFT тохиргоо, холхивчийн давтамж, ISO 20816-3, P–F хандлага",
    goal: "Хатаагчийн төвөөс зугтах сэнсний холхивчийн чичиргээг хэмжих <b>FFT тохиргоо</b> (F<sub>max</sub>, мөрийн тоо, цонх, дундажлал, элгэн шүүлтүүр) ба <b>мэдрэгч суулгах аргыг</b> зөв сонгож, спектрийн оргилыг машины кинематик (1×, мотор, BPF, оосор) ба <b>холхивчийн каталогийн давтамжтай</b> (BPFO, BPFI, BSF, FTF) тааруулах; бүртгэлд зөрүүтэй байгаа холхивчийн төрөл ба гэмтлийг тогтоож, ISO 20816-3-ын нийт түвшин ба өндөр давтамжийн хурдатгалын хандлагаар P–F интервалыг үнэлэх.",
    kit: ["Акселерометр 100 мВ/g (IEPE), 0.5 Гц – 10 кГц", "Суулгах хэрэгсэл: M6 стад, цавуу суурь, хавтгай ба хоёр туйлт соронз, гар шугам", "FFT чичиргээний анализатор (6400 мөр хүртэл, элгэн шүүлтүүртэй)", "Холхивчийн каталог: 6309, 6212, 22212E, UC212", "Хатаагчийн сэнс 30 кВт, шаантаг оосор SPA, фото тахометр"],
    theory: "<p><b>FFT тохиргоо</b> (ISO 13373-2): f<sub>s</sub> = 2.56·F<sub>max</sub> (Найквист f<sub>s</sub>/2 ба элгэн шүүлтүүрийн налуу), N = 2.56·N<sub>мөр</sub>, нягтрал Δf = F<sub>max</sub>/N<sub>мөр</sub>, блокийн хугацаа T = N<sub>мөр</sub>/F<sub>max</sub> = 1/Δf. Элгэн шүүлтүүргүй үед f &gt; f<sub>s</sub>/2 бүрэлдэхүүн |f − k·f<sub>s</sub>| давтамжид буудаг (aliasing). Цонх: Ханн (CG 0.5, ENBW 1.5 мөр, далайцын алдаа ≤ 1.4 дБ), хавтгай оройт (CG 0.216, ENBW 3.77 — далайцыг нарийн), тэгш өнцөгт (дамжуулалт их). Далайц RMS = |X<sub>k</sub>|·√2/(N·CG); нийт түвшин = √(Σ A<sub>k</sub>²/ENBW). Чадлын дундажлал нь шуугианы хэлбэлзлийг багасгана, түвшинг биш.</p>" +
      "<p><b>Мэдрэгч суулгалт</b> (ISO 5348): резонанс H = 1/√((1 − r²)² + (2ζr)²), r = f/f<sub>m</sub>; ашиглах муж ≈ f<sub>m</sub>/3. Стад ≈ 25, цавуу ≈ 15, хавтгай соронз ≈ 7, хоёр туйлт ≈ 2.5 кГц, гар шугам ≈ 0.8 кГц (сургалтын утга). Хурд v = a/(2πf).</p>" +
      "<p><b>Холхивчийн давтамж</b> (f<sub>r</sub> — эргэлтийн давтамж, n, d, D, φ): BPFO = n/2·f<sub>r</sub>·(1 − d/D·cosφ), BPFI = n/2·f<sub>r</sub>·(1 + d/D·cosφ), BSF = D/(2d)·f<sub>r</sub>·(1 − (d/D·cosφ)²), FTF = f<sub>r</sub>/2·(1 − d/D·cosφ); бодит утга гулсалтаас 1–2 % бага. Гэмтлийн үе (ISO 15243, P–F): 1 — хэт авиа; 2 — холхивчийн их биеийн резонанс (≈3.2 кГц) цохилтоор өдөөгдөнө; 3 — дискрет BPFO/BPFI/BSF гармоник ба хажуугийн зурвас; 4 — шуугианы түвшин, 1× өсөж F цэгт хүрнэ.</p>" +
      "<p><b>ISO 20816-3</b> (бүлэг 2, 15–300 кВт, хатуу суурь): v RMS 10–1000 Гц, бүсийн хил A/B 1.4, B/C 2.8, C/D 4.5 мм/с. Нийт хурдны түвшин холхивчийн эрт үеийн гэмтлийг илрүүлдэггүй — өндөр давтамжийн хурдатгал, куртозис эрт өснө. Машины өгөгдөл, гэмтлийн хурд — сургалтын загвар.</p>",
    safety: "Эргэлдэх хэсэг, оосрын хамгаалалтыг ажиллаж байхад авахгүй; стад суулгах, оосор шалгахдаа LOTO хийнэ; кабелийг эргэлдэх хэсгээс хол бэхэлнэ; соронзон суурийг налуу хөдөлгөөнөөр зөөлөн суулгаж хурууг хавчуулахаас сэргийлнэ; холхивчийн их бие 70 °C-аас халуун байж болно; сэнсний дэргэд чихний хамгаалалт зүүнэ; C/D бүсэд хүрсэн бол засварын шийдвэрийг хойшлуулахгүй.",
    steps: ["Мэдрэгч суулгах арга, F_max, мөрийн тоог сонгож Δf, T, f_s-ийг төлөвлөж хэмжинэ", "Хурдны спектр (F_max ≥ 1 кГц): ISO 20816-3 түвшин, 1×, BPF, оосрыг тодорхойлно", "Хурдатгалын спектр (F_max ≥ 5 кГц): өндөр давтамжийн резонансын энергийг шалгана", "Каталогийн курсороор оргилыг холхивчийн давтамжтай тааруулна (гулсалт 1–2 %)", "+2 долоо хоногоор маршрутын хандлагыг (P–F) бүртгэнэ", "Холхивчийн төрөл ба гэмтлийн оношийг батална"],
    params: [
      { k: "mount", n: "Мэдрэгч суулгах арга", opts: Object.entries(MT).map(([k, v]) => [k, `${v[0]}, f_m ≈ ${v[1] >= 1000 ? v[1] / 1000 + " кГц" : v[1] + " Гц"}`]), v: "mag" },
      { k: "fmax", n: "F_max", opts: [200, 500, 1000, 2000, 5000, 10000].map((v) => [String(v), v >= 1000 ? v / 1000 + " кГц" : v + " Гц"]), v: "1000" },
      { k: "lines", n: "Мөрийн тоо (LOR)", opts: [400, 800, 1600, 3200, 6400].map((v) => [String(v), String(v)]), v: "1600" },
      { k: "win", n: "Цонх", opts: Object.entries(WN), v: "hann" },
      { k: "avg", n: "Дундажлалын тоо", u: "удаа", min: 1, max: 16, step: 1, v: 4 },
      { k: "aa", n: "Элгэн (anti-alias) шүүлтүүр", bool: true, v: true },
      { k: "unit", n: "Спектрийн нэгж", opts: [["vel", "Хурд, мм/с RMS"], ["acc", "Хурдатгал, g RMS"]], v: "vel" },
      { k: "brg", n: "Курсорын холхивч (каталог)", opts: BK.map((k) => [k, `${k}: n = ${BR[k].n}, d = ${BR[k].d}, D = ${BR[k].D} мм${BR[k].a ? ", φ = " + BR[k].a + "°" : ""}`]), v: "6309" },
      { k: "cur", n: "Курсорын бүл", opts: [["brg", "BPFO / BPFI / BSF / FTF"], ["or", "BPFO-ийн гармоник"], ["ir", "BPFI ± 1×"], ["ball", "2·BSF ± FTF"], ["run", "1×-ийн гармоник ба BPF"]], v: "brg" },
      { k: "dx", n: "Онош", opts: [["ok", "Хэвийн"], ...Object.entries(FT)], v: "ok" },
      { k: "cv", n: "График", opts: [["spec", "Спектр"], ["wave", "Долгионы хэлбэр"], ["trend", "Хандлага (P–F)"]], v: "spec" },
    ],
    actions: [{ k: "acq", n: "Хэмжилт авах", pri: true, icon: "rec" }, { k: "wk", n: "+2 долоо хоног (маршрут)", icon: "timer" }, { k: "diag", n: "Онош батлах", icon: "check" }, { k: "new", n: "Шинэ машин", icon: "reset" }],
    chart: { x: "Давтамж, Гц", y: "мм/с RMS", type: "line", series: [{ n: "Спектр" }] },
    cols: ["7 хоног", "Суулгалт", "F_max, Гц", "Мөр", "Δf, Гц", "Цонх × дундаж", "v RMS, мм/с", "a 1–10 кГц, g", "Гол оргил, Гц", "Тайлбар"],
    view: { pos: [-0.6, 6.0, 12.0], target: [-2.4, 2.0, 0] },
    reset() { seed = newSeed(); fresh(); X.result(null); },
    onParam(k) { if (k === "mount") { sens(); tint(); draw(); return; } if (k === "cv" || k === "unit" || k === "brg" || k === "cur") { if (Q && (k === "unit" || k === "brg")) Q.pk = Q.pk.map(([f]) => { const D = disp(), kk = clamp(Math.round(f / Q.df), 0, Q.Ln); return [f, D[kk], idf(f, 1.5 * Q.df)]; }); cfgChart(); draw(); } },
    onAction(k) { if (k === "acq") doAcq(); else if (k === "wk") week(); else if (k === "diag") diagnose(); else if (k === "new") { seed = newSeed(); fresh(); X.result(null); } },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); tt += dt; if (!stop) ang = (ang + dt * TAU * 1.1) % TAU;
      wh.rotation.x = ang; pF.rotation.x = ang; pM.rotation.x = ang * FMO / FR;
      const a = stop ? 0 : Math.min(0.012, tv * 0.002); hB.position.z = SZ + Math.sin(tt * 53) * a; sg.position.z = hB.position.z;
    },
    read() { const iv = ind(stg()), q = Q; return [["Долоо хоног", String(w)], ["Бүртгэлд холхивч", `${seed & 1 ? tb : alt} эсвэл ${seed & 1 ? alt : tb}`], ["Δf / T", q ? `${nf(q.df, 3)} Гц / ${nf(q.T, 2)} с` : "—"], ["v RMS (хэмжилт)", q ? nf(q.v, 2) : "—", "мм/с"], ["Маршрутын v / бүс", `${nf(iv.v, 2)} / ${zoneOf(iv.v)}`, "мм/с"], ["a 1–10 кГц (маршрут)", nf(iv.a, 3), "g"], ["Сэнс", stop ? "зогссон" : "ажиллаж байна"]]; },
    busy: () => false,
    snap: () => ({ seed, w, acqN, stop, dxd, trV, trH }),
    load(s) {
      if (!s) return; seed = (+s.seed >>> 0) || seed; truth(); w = Math.round(num(s.w, 0, 60, 0) / 2) * 2; acqN = Math.round(num(s.acqN, 0, 1e4, 0)); stop = !!s.stop || stg() >= 4;
      trV = sanP(s.trV); trH = sanP(s.trH); const d = s.dxd; dxd = d && typeof d === "object" ? { dx: oneOf(d.dx, ["ok", ...Object.keys(FT)], "ok"), brg: oneOf(d.brg, BK, "6309"), w: num(d.w, 0, 60, 0), e: num(d.e, 0, 5, 0), sc: num(d.sc, 0, 100, 0) } : null;
      Q = null; if (acqN > 0 && !stop) acquire(acqN); tint(); sens(); cfgChart(); draw();
    },
    dispose() {},
  };
  return I;
};

/* ======================= line — ундаа савлах шугам: V-график, хуримтлуурын буфер, MTBF/MTTR-тэй урсгалын загвар, DIN 8743, саад машин ======================= */
M.line = (X) => {
  const P = X.p, NM = 6, IF = 2, RF = 24000 / 3600, SH = 28800, BSPL = [0.3, 0.7, 0.5, 0.3, 0.2];
  // машинууд (сургалтын MTBF/MTTR — ажилласан минутаар)
  const MC = [{ n: "Депалетайзер", s: "Депал.", mtbf: 45, mttr: 2.5 }, { n: "Угаагч (ринзер)", s: "Угаагч", mtbf: 90, mttr: 2.0 }, { n: "Дүүргэгч-таглагч", s: "Дүүргэгч", mtbf: 25, mttr: 2.0 },
    { n: "Шошголагч", s: "Шошго", mtbf: 15, mttr: 1.5 }, { n: "Багцлагч (хальс)", s: "Багц", mtbf: 12, mttr: 2.0 }, { n: "Палетжуулагч", s: "Палет", mtbf: 40, mttr: 3.0 }];
  const ST = ["ажиллаж байна", "хоосорсон", "хаагдсан", "эвдэрсэн"], SC = ["#22c55e", "#f59e0b", "#3b82f6", "#ef4444"];
  // --- урсгалын дискрет загвар (Δt = 1 с): хоосролт → хаагдалт → хоосролт гэсэн 3 дамжлагын min шинэчлэл ---
  const F64 = () => new Float64Array(NM);
  function mkSim() { return { t: 0, v: F64(), r: F64(), C: new Float64Array(5), L: new Float64Array(5), o: F64(), fo: F64(), up: new Uint8Array(NM), ttf: F64(), rep: F64(), rg: [], run: F64(), stv: F64(), blk: F64(), dn: F64(), cnt: F64(), act: F64(), sa: F64(), na: F64(), nf: F64(), stt: new Uint8Array(NM), mf: 1, rf: 1 }; }
  function cfgSim(S, k, bu, bd, mf, rf) { for (let i = 0; i < NM; i++) { S.v[i] = 1 + k * Math.abs(i - IF); S.r[i] = S.v[i] * RF; } for (let j = 0; j < 5; j++) { S.C[j] = (j < 2 ? bu : bd) * BSPL[j] * RF; S.L[j] = Math.min(S.L[j], S.C[j]); } S.mf = mf; S.rf = rf; }
  const ttfOf = (S, i) => -Math.log(1 - 0.999999 * S.rg[i]()) * MC[i].mtbf * 60 * S.mf;
  function initSim(S, sd) { S.t = 0; for (let i = 0; i < NM; i++) { S.rg[i] = rng((sd + i * 7919) >>> 0); S.up[i] = 1; S.ttf[i] = ttfOf(S, i); S.rep[i] = 0; S.o[i] = S.fo[i] = 0; S.stt[i] = 0;
    for (const a of [S.run, S.stv, S.blk, S.dn, S.cnt, S.act, S.sa, S.na, S.nf]) a[i] = 0; } for (let j = 0; j < 5; j++) S.L[j] = 0.5 * S.C[j]; }
  function stepSim(S) {
    const o = S.o, fo = S.fo, up = S.up, r = S.r, L = S.L, C = S.C;
    for (let i = 0; i < NM; i++) if (!up[i] && (S.rep[i] -= 1) <= 0) { up[i] = 1; S.ttf[i] = ttfOf(S, i); }
    fo[0] = up[0] ? r[0] : 0; for (let i = 1; i < NM; i++) fo[i] = Math.min(up[i] ? r[i] : 0, L[i - 1] + fo[i - 1]);
    for (let i = 0; i < NM; i++) o[i] = fo[i];
    for (let i = NM - 2; i >= 0; i--) o[i] = Math.min(o[i], C[i] - L[i] + o[i + 1]);
    for (let i = 1; i < NM; i++) o[i] = Math.min(o[i], L[i - 1] + o[i - 1]);
    for (let j = 0; j < 5; j++) L[j] = clamp(L[j] + o[j] - o[j + 1], 0, C[j]);
    for (let i = 0; i < NM; i++) {
      let act;
      if (!up[i]) { S.dn[i] += 1; S.stt[i] = 3; act = true; }
      else { const fr = o[i] / r[i], sv = (r[i] - fo[i]) / r[i], bk = Math.max(0, fr < 1 ? 1 - fr - sv : 0); S.run[i] += fr; S.stv[i] += sv; S.blk[i] += bk; act = fr >= 0.999; S.stt[i] = act ? 0 : sv >= bk ? 1 : 2;
        S.ttf[i] -= fr; if (S.ttf[i] <= 0) { up[i] = 0; S.rep[i] = -Math.log(1 - 0.999999 * S.rg[i]()) * MC[i].mttr * 60 * S.rf; S.nf[i]++; } }
      if (act) S.act[i] += 1; else if (S.act[i] > 0) { S.sa[i] += S.act[i]; S.na[i]++; S.act[i] = 0; }
      S.cnt[i] += o[i];
    }
    S.t += 1;
  }
  const etaOf = (S) => S.t ? S.cnt[IF] / (RF * S.t) : 0;
  // идэвхтэй үеийн арга (Roser): хамгийн урт дундаж идэвхтэй үетэй машин — саад
  function bneck(S) { let b = 0, bm = -1; const m = []; for (let i = 0; i < NM; i++) { const n = S.na[i] + (S.act[i] > 0 ? 1 : 0), a = n ? (S.sa[i] + S.act[i]) / n : 0; m.push(a); if (a > bm) { bm = a; b = i; } } return { b, m }; }
  function bounds() { const k = +P.k, mf = +P.mf, rf = +P.rf; let s = 0, inf = 1, lim = IF;
    for (let i = 0; i < NM; i++) { const v = 1 + k * Math.abs(i - IF), tb = MC[i].mtbf * mf, tr = MC[i].mttr * rf; s += tr / (tb * v); const c = v * tb / (tb + tr); if (c < inf) { inf = c; lim = i; } } return { e0: 1 / (1 + s), einf: inf, lim }; }

  // --- 3D: шулуун шугам — 6 машин, 5 хуримтлуурын дамжуулга, лонхнууд ---
  const XM = [-7.0, -4.2, -1.4, 1.4, 4.2, 7.0], CY = 0.68, NSL = 11, CLN = 1.7, SLW = CLN / NSL;
  for (let j = 0; j < 5; j++) { const xc = (XM[j] + XM[j + 1]) / 2; X.add(X.box(CLN, 0.06, 0.46, "#94a3b8", SS), xc, CY - 0.06, 0);
    for (const z of [-0.25, 0.25]) X.add(X.box(CLN, 0.05, 0.02, "#cbd5e1", SS), xc, CY + 0.12, z); for (const s of [-1, 1]) X.add(X.cyl(0.035, 0.035, CY - 0.06, "#64748b"), xc + s * 0.7, 0, 0); }
  const btl = imesh(X, (() => { const g = new T.CylinderGeometry(0.055, 0.06, 0.26, 10); g.translate(0, 0.13, 0); return g; })(), own(X, "#7dd3fc", { r: 0.15, m: 0.1 }), 5 * 2 * NSL);
  const spin = [], lampM = [], lbl = [];
  const post = (x, z, h) => X.add(X.box(0.07, h, 0.07, "#475569", { m: 0.4 }), x, 0, z);
  { const x = XM[0]; X.add(X.box(1.1, 0.62, 1.1, "#475569", { m: 0.3 }), x, 0, 0); for (let l = 0; l < 4; l++) X.add(X.box(0.9, 0.2, 0.9, l % 2 ? "#0ea5e9" : "#38bdf8", { r: 0.3 }), x, 0.64 + l * 0.22, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) post(x + sx * 0.55, sz * 0.55, 2.0); X.add(X.box(1.2, 0.08, 1.2, "#64748b", SS), x, 2.0, 0); const hd = X.box(0.8, 0.12, 0.8, "#f59e0b"); X.add(hd, x, 1.7, 0); spin.push(hd); }
  const carousel = (x, R, n, h, c, top) => { X.add(X.cyl(R, R, 0.62, "#64748b", { m: 0.4 }), x, 0, 0); const g = new T.Group(); g.position.set(x, 0.62, 0); X.g.add(g);
    g.add(X.cyl(R, R, 0.06, "#cbd5e1", SS)); for (let q = 0; q < n; q++) { const a = q * TAU / n, v = X.cyl(0.04, 0.04, h, c, SS); v.position.set(Math.cos(a) * (R - 0.08), 0.06, Math.sin(a) * (R - 0.08)); g.add(v); }
    if (top) { const b = X.cyl(R * 0.6, R * 0.6, 0.26, STEEL, SS); b.position.y = h + 0.1; g.add(b); const cl = X.cyl(0.06, 0.06, h + 0.1, "#475569"); g.add(cl); } spin.push(g); return g; };
  carousel(XM[1], 0.5, 12, 0.28, "#0f172a", false); carousel(XM[2], 0.58, 16, 0.36, STEEL, true);
  carousel(XM[3], 0.46, 10, 0.2, "#f8fafc", false); X.add(X.cyl(0.2, 0.2, 0.22, "#ef4444", { r: 0.6 }), XM[3] + 0.1, 0.62, -0.62);
  { const x = XM[4]; X.add(X.box(1.1, 0.62, 0.9, "#475569", { m: 0.3 }), x, 0, 0); X.add(X.rbox(1.1, 0.62, 0.86, 0.06, "#e2e8f0", { r: 0.5 }), x, 0.62, 0);
    const mouth = X.box(0.04, 0.4, 0.5, own(X, "#7c2d12", { e: "#f97316", ei: 0.8 })); X.add(mouth, x - 0.57, 0.7, 0); X.add(hc(X, 0.14, 0.14, 0.7, "#e5e7eb", { r: 0.4 }), x - 0.35, 0.36, 0.62); spin.push(mouth); }
  let stack = null;
  { const x = XM[5]; for (const sx of [-1, 1]) for (const sz of [-1, 1]) post(x + sx * 0.6, sz * 0.6, 2.1); X.add(X.box(1.3, 0.08, 1.3, "#64748b", SS), x, 2.1, 0);
    X.add(X.box(0.95, 0.14, 0.95, "#a16207", { r: 0.8 }), x, 0, 0); stack = X.box(0.9, 1.0, 0.9, "#38bdf8", { r: 0.3 }); X.add(stack, x, 0.14, 0); const hd = X.box(0.5, 0.12, 0.5, "#f59e0b"); X.add(hd, x, 1.8, 0); spin.push(hd); }
  for (let i = 0; i < NM; i++) { const m = own(X, "#22c55e", { e: "#22c55e", ei: 0.9 }); lampM.push(m); X.add(X.cyl(0.02, 0.02, 1.6, "#475569"), XM[i] + 0.5, 0, -0.62); X.add(X.sphere(0.09, m), XM[i] + 0.5, 1.68, -0.62);
    lbl.push(X.label(MC[i].s, [XM[i], 2.45, 0])); }
  const cols = SC.map((h) => X.col(h)), mon = X.monitor({ w: 6.0, h: 2.6 }); X.add(mon.g, 0, 1.0, -3.0);
  X.label("Урсгал →", [-5.6, 1.25, 0]);

  // --- төлөв ---
  const LS = mkSim(), ph = new Float64Array(5), lastSt = new Int8Array(NM).fill(-1);
  let seed = 1, sh = 1, on = false, done = false, acc = 0, hE = [], hU = [], hD = [], sw = null, lastRow = null;
  const tg = gate(4), sync = () => cfgSim(LS, +P.k, +P.bu, +P.bd, +P.mf, +P.rf);
  function newShift() { sync(); initSim(LS, (seed + sh * 104729) >>> 0); done = false; acc = 0; hE = []; hU = []; hD = []; lastSt.fill(-1); }
  const fill = (j) => LS.C[j] > 1e-9 ? LS.L[j] / LS.C[j] : 0;
  function rec() { const x = +(LS.t / 3600).toFixed(3); hE.push([x, +(etaOf(LS) * 100).toFixed(2)]); hU.push([x, +(fill(1) * 100).toFixed(1)]); hD.push([x, +(fill(2) * 100).toFixed(1)]);
    if (P.cv === "eff") { X.plot(0, x, hE[hE.length - 1][1]); X.plot(1, x, hU[hU.length - 1][1]); X.plot(2, x, hD[hD.length - 1][1]); } }
  function advance(n) { for (let q = 0; q < n && LS.t < SH; q++) { stepSim(LS); if (LS.t % 300 === 0) rec(); } if (LS.t >= SH && !done) finish(); }
  function sbars() { const b = bneck(LS).b; X.bars(MC.map((m, i) => [m.s, +(LS.run[i] / Math.max(1, LS.t) * 100).toFixed(1), i === b ? "#dc2626" : "#16a34a"])); }
  function cfgChart() {
    if (P.cv === "states") { X.chartCfg({ x: "Машин (улаан — саад)", y: "Ажилласан хугацаа, %", type: "line", series: [], xr: null, yr: [0, 100], lines: [{ y: +(etaOf(LS) * 100).toFixed(1), n: "η шугам", c: "#2563eb" }] }); sbars(); }
    else if (P.cv === "sweep") { X.bars(null); X.chartCfg({ x: "Буфер B (дээд = доод), с", y: "Шугамын үр ашиг η, %", type: "both", series: [{ n: `k = ${+P.k}`, c: "#2563eb" }, { n: "k = 0 (V-графикгүй)", c: "#dc2626" }], xr: [0, 240], yr: null, lines: [] }); if (sw) { X.plotSet(0, sw.a); X.plotSet(1, sw.b); } }
    else { X.bars(null); X.chartCfg({ x: "Ээлжийн хугацаа, ц", y: "%", type: "line", series: [{ n: "η шугам (хуримтлагдсан)", c: "#2563eb" }, { n: "Буфер өмнө (B2) дүүрэлт", c: "#f59e0b" }, { n: "Буфер дараа (B3) дүүрэлт", c: "#16a34a" }], xr: [0, 8], yr: [0, 100], lines: [] }); X.plotSet(0, hE); X.plotSet(1, hU); X.plotSet(2, hD); }
  }
  function finish() {
    done = true; on = false; const S = LS, e = etaOf(S), bn = bneck(S), bd = bounds(), t = Math.max(1, S.t), pc = (a, i) => +(a[i] / t * 100).toFixed(1);
    lastRow = [sh, +P.k, +P.bu, +P.bd, `${+P.mf}/${+P.rf}`, +(e * 100).toFixed(1), Math.round(S.cnt[IF]), pc(S.stv, IF), pc(S.blk, IF), MC[bn.b].s]; X.row(lastRow);
    const loss = MC.map((m, i) => `${m.s}: ажил ${pc(S.run, i)} %, хоосорсон ${pc(S.stv, i)}, хаагдсан ${pc(S.blk, i)}, эвдэрсэн ${pc(S.dn, i)} % (${S.nf[i]} удаа)`).join("; ");
    X.result(`<b>Ээлж №${sh} дууслаа:</b> дүүргэгч ${Math.round(S.cnt[IF]).toLocaleString("en-US").replace(/,/g, " ")} сав / ${(RF * SH).toLocaleString("en-US").replace(/,/g, " ")} нэрлэсэн → <b>DIN 8743 шугамын үр ашиг η = ${nf(e * 100, 1)} %</b>. Онолын харьцуулалт: буфергүй η₀ ≈ 1/(1 + Σ MTTR/(MTBF·v)) = ${nf(bd.e0 * 100, 1)} %, хязгааргүй буфер η∞ = min(v·A) = ${nf(bd.einf * 100, 1)} % (${MC[bd.lim].s}); нэг ээлжийн үр дүн санамсаргүй хэлбэлзэлтэй. <b>Саад машин (идэвхтэй үеийн арга): ${MC[bn.b].n}</b>, дундаж идэвхтэй үе ${nf(bn.m[bn.b] / 60, 1)} мин. ${loss}. ${bn.b === IF ? "Дүүргэгч гол машин хэвээр — V-график ба буфер зөв." : "Гол машин (дүүргэгч) биш машин саад болсон — түүний хурдны нөөц (v), найдвартай байдал эсвэл буферыг нэмнэ."}`);
    X.step(2); X.step(3); X.step(4); cfgChart(); draw();
  }
  function doSweep() {
    const S = mkSim(), out = { a: [], b: [] }, mf = +P.mf, rf = +P.rf;
    for (const [key, k] of [["a", +P.k], ["b", 0]]) for (let B = 0; B <= 240; B += 30) { cfgSim(S, k, B, B, mf, rf); initSim(S, (seed + 7) >>> 0); for (let q = 0; q < 2 * SH; q++) stepSim(S); out[key].push([B, +(etaOf(S) * 100).toFixed(2)]); }
    const mx = out.a[out.a.length - 1][1], kn = out.a.find((p) => p[1] >= mx - 1) || out.a[out.a.length - 1]; sw = { ...out, kn: kn[0], mx, b0: out.b[out.b.length - 1][1] }; return sw;
  }
  function draw() {
    const c = mon.ctx, W = mon.W, H = mon.H, S = LS, t = Math.max(1, S.t), bn = bneck(S).b; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    const hh = Math.floor(S.t / 3600), mm = Math.floor(S.t % 3600 / 60);
    txt(c, `Ундаа савлах шугам · 24 000 сав/ц · ээлж №${sh} · ${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")} / 08:00`, 22, 28, { f: F(24, 800), c: "#e2e8f0", mw: 640 });
    txt(c, `η = ${nf(etaOf(S) * 100, 1)} %`, W - 22, 28, { a: "right", f: F(30, 800), c: "#38bdf8" });
    const x0 = 150, bw = 420, rh = 46, y0 = 66;
    for (let i = 0; i < NM; i++) { const y = y0 + i * rh, seg = [S.run[i], S.stv[i], S.blk[i], S.dn[i]]; let x = x0;
      txt(c, MC[i].s, 22, y + 16, { f: F(20, 700), c: i === bn && S.t > 600 ? "#fca5a5" : "#cbd5e1" }); txt(c, `v ${nf(S.v[i], 2)}`, 22, y + 36, { f: F(15, 600), c: "#94a3b8" });
      for (let q = 0; q < 4; q++) { const wq = seg[q] / t * bw; c.fillStyle = SC[q]; c.fillRect(x, y + 6, wq, 26); x += wq; }
      c.strokeStyle = "#475569"; c.strokeRect(x0, y + 6, bw, 26); txt(c, `${nf(S.run[i] / t * 100, 0)} %`, x0 + bw + 10, y + 19, { f: F(18, 700), c: "#e2e8f0" });
      c.fillStyle = SC[S.stt[i]]; c.beginPath(); c.arc(x0 - 14, y + 19, 7, 0, TAU); c.fill(); if (i === bn && S.t > 600) txt(c, "◀ саад", x0 + bw + 70, y + 19, { f: F(17, 800), c: "#f87171" }); }
    SC.forEach((h, q) => { c.fillStyle = h; c.fillRect(22 + q * 150, H - 30, 16, 16); txt(c, ST[q], 44 + q * 150, H - 22, { f: F(15, 600), c: "#cbd5e1" }); });
    const vx = 700, vw = 300;
    mplot(c, vx, 70, vw, 140, { xr: [0, 5], yr: [0.9, 1 + Math.max(0.05, +P.k) * 3 + 0.05], xs: 1, ys: 0.1, xf: (v) => MC[v] ? MC[v].s.slice(0, 4) : "", yf: (v) => nf(v, 1), yl: "V-график v/v_F", ser: [{ p: MC.map((_, i) => [i, S.v[i]]), c: "#38bdf8", dot: 5 }] });
    txt(c, "Хуримтлуур (дүүрэлт, с)", vx, 262, { f: F(17, 700), c: "#cbd5e1" });
    for (let j = 0; j < 5; j++) { const y = 280 + j * 30, f = fill(j); c.fillStyle = "#1e293b"; c.fillRect(vx + 40, y, 180, 20); c.fillStyle = f < 0.1 ? "#f59e0b" : f > 0.9 ? "#3b82f6" : "#22c55e"; c.fillRect(vx + 40, y, 180 * f, 20);
      txt(c, `B${j + 1}`, vx, y + 10, { f: F(16, 700), c: "#94a3b8" }); txt(c, `${nf(S.L[j] / RF, 0)}/${nf(S.C[j] / RF, 0)}`, vx + 228, y + 10, { f: F(15, 600), c: "#cbd5e1" }); }
    mon.refresh();
  }
  // --- 3D шинэчлэл (кадр бүр, хуваарилалтгүй) ---
  function vis(dt) {
    const S = LS; let n = 0;
    for (let j = 0; j < 5; j++) { const f = fill(j), x1 = (XM[j] + XM[j + 1]) / 2 + CLN / 2 - 0.05, xs = x1 - CLN + 0.1, nd = Math.round(f * NSL), lr = Math.max(0, (x1 - xs) - nd * SLW);
      if (on && S.o[j] > 1e-6) ph[j] = (ph[j] + dt * 0.9 * S.o[j] / RF) % (3 * SLW);
      for (let ln = 0; ln < 2; ln++) { const z = ln ? 0.1 : -0.1; let q = 0;
        for (; q < nd; q++) put(btl, n++, x1 - (q + 0.5) * SLW, CY, z);
        const m = S.o[j] > 1e-6 ? Math.floor(lr / (3 * SLW)) : 0; for (let u = 0; u < m && q < NSL; u++, q++) put(btl, n++, xs + ((u * 3 * SLW + ph[j] + ln * 1.5 * SLW) % Math.max(lr, 1e-6)), CY, z);
        for (; q < NSL; q++) hide(btl, n++); } }
    btl.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < NM; i++) { const st = S.up[i] ? S.stt[i] : 3; if (lastSt[i] !== st) { lastSt[i] = st; lampM[i].color.copy(cols[st]); lampM[i].emissive.copy(cols[st]); }
      const g = spin[i], w = on && st === 0 ? 1 : on && st !== 3 ? S.o[i] / S.r[i] : 0; if (i === 0 || i === 5) g.position.y = (i ? 1.8 : 1.7) - 0.25 * (0.5 + 0.5 * Math.sin(S.t * 0.4)) * (w > 0 ? 1 : 0.2); else if (i === 4) g.material.emissiveIntensity = S.up[4] ? 0.8 : 0.1; else g.rotation.y += dt * 1.6 * w; }
    stack.scale.y = clamp((S.cnt[5] % 1800) / 1800, 0.02, 1);
  }
  function labels() { for (let i = 0; i < NM; i++) setL(lbl[i], `${MC[i].s} · ${nf(24 * (1 + +P.k * Math.abs(i - IF)), 1)} мянга/ц`); }
  function replay(t1) { newShift(); advance(Math.min(SH, t1)); }

  const I = {
    title: "Ундаа савлах шугам: V-график, хуримтлуурын буфер, саад машин (дискрет урсгалын загвар)",
    goal: "Шилэн/ПЭТ савны ундааны шугамыг (депалетайзер → угаагч → <b>дүүргэгч-таглагч</b> → шошголагч → багцлагч → палетжуулагч) MTBF/MTTR-тэй урсгалын дискрет загвараар 8 цагийн ээлжээр ажиллуулж, <b>V-графикийн</b> хурдны нөөц ба <b>хуримтлуурын буфер</b>-ын хэмжээ DIN 8743-ийн шугамын үр ашигт хэрхэн нөлөөлөхийг хэмжих; машин бүрийн хоосорсон/хаагдсан/эвдэрсэн хувийг шинжилж, <b>идэвхтэй үеийн аргаар</b> саад машиныг тогтоож, буферын шүүрдэлтээр оновчтой хуримтлуурыг сонгох.",
    kit: ["Ундааны шугам 24 000 сав/ц (гол машин — дүүргэгч-таглагч)", "Хуримтлуурын дамжуулга B1–B5 (мэдрэгчээр хурд удирдах)", "Машины төлөвийн өгөгдөл (PackML/Weihenstephan стандартаар)", "MTBF/MTTR-ийн түүх (сургалтын утга)", "Шугамын үр ашгийн тайлан (DIN 8743)"],
    theory: "<p><b>V-график</b> (DIN 8782): гол машинаас (дүүргэгч) холдох тусам машины нэрлэсэн хурд v<sub>i</sub> = 1 + k·|i − i<sub>F</sub>| өснө — дээд талын машин буферыг дахин дүүргэж, доод талын машин хуримтлалыг цэвэрлэх нөөцтэй байна. Буферын хугацаа t<sub>B</sub> = C/ṅ<sub>F</sub> (с) — гол машиныг тэжээх/хүлээн авах хугацаа; зогсолт τ-г шингээхэд t<sub>B</sub> ≥ τ, сэргэх хугацаа ≈ t<sub>B</sub>/(v − 1).</p>" +
      "<p><b>Загвар</b>: Δt = 1 с, урсгал o<sub>i</sub> = min(r<sub>i</sub>·up<sub>i</sub>, L<sub>i−1</sub> + o<sub>i−1</sub>, C<sub>i</sub> − L<sub>i</sub> + o<sub>i+1</sub>) — урагш (хоосролт), хойш (хаагдалт), дахин урагш шинэчилнэ; L<sub>j</sub> += o<sub>j</sub> − o<sub>j+1</sub>. Эвдрэл ажилласан хугацаанаас хамаарна (экспоненциал, дундаж MTBF), засвар — дундаж MTTR. Ажилласан хувь = o/r, хоосорсон = (r − o<sub>урагш</sub>)/r, хаагдсан — үлдсэн хэсэг.</p>" +
      "<p><b>DIN 8743</b>: шугамын үр ашиг η = N<sub>дүүргэгч</sub>/(ṅ<sub>F</sub>·t<sub>төлөвлөсөн</sub>). Ойролцоо онолын утга: буфергүй η₀ ≈ 1/(1 + Σ MTTR<sub>i</sub>/(MTBF<sub>i</sub>·v<sub>i</sub>)); хязгааргүй буфер η∞ = min<sub>i</sub>(v<sub>i</sub>·A<sub>i</sub>), A = MTBF/(MTBF + MTTR). <b>Идэвхтэй үеийн арга</b> (Roser, 2001): машин ажиллаж эсвэл засварт байх (хоосорсон/хаагдсан биш) тасралтгүй үеийн дундаж хамгийн урт нь саад машин. Машины өгөгдөл — сургалтын утга.</p>",
    safety: "Хуримтлуурын дамжуулга, гараар шил арилгахдаа машиныг зогсоож LOTO хийнэ; хаалгатай хамгаалалтын хашлагыг ажиллаж байхад нээхгүй (ISO 14119); палетжуулагчийн ажлын бүсэд гэрлийн хөшиг, түгжээтэй хашаа; шил хагарвал хамгаалалтын бээлий, нүдний шил; CO₂-той ундааны савыг даралтын дор задлахгүй.",
    steps: ["V-графикийн налуу k ба машинуудын хурдыг (DIN 8782) тохируулна", "Дүүргэгчийн өмнөх ба дараах хуримтлуурын буферыг (с) тохируулна", "8 цагийн ээлжийг загварчилж DIN 8743-ийн шугамын үр ашгийг хэмжинэ", "Машин бүрийн ажилласан/хоосорсон/хаагдсан/эвдэрсэн хувийг шинжилнэ", "Идэвхтэй үеийн аргаар саад машиныг тодорхойлно", "Буферын шүүрдэлтээр (k ба k = 0) оновчтой буферыг сонгоно"],
    params: [
      { k: "k", n: "V-графикийн налуу k (машин тутамд)", u: "", min: 0, max: 0.25, step: 0.01, v: 0.08 },
      { k: "bu", n: "Буфер дүүргэгчийн өмнө (B1 + B2)", u: "с", min: 0, max: 240, step: 10, v: 60 },
      { k: "bd", n: "Буфер дүүргэгчийн дараа (B3 + B4 + B5)", u: "с", min: 0, max: 300, step: 10, v: 90 },
      { k: "mf", n: "MTBF-ийн коэффициент", u: "×", min: 0.5, max: 2, step: 0.1, v: 1 },
      { k: "rf", n: "MTTR-ийн коэффициент", u: "×", min: 0.5, max: 2, step: 0.1, v: 1 },
      { k: "spd", n: "Загварчлалын хурд", opts: [["120", "120× (1 мин = 0.5 с)"], ["600", "600× (ээлж ≈ 48 с)"], ["2400", "2400× (ээлж ≈ 12 с)"]], v: "600" },
      { k: "cv", n: "График", opts: [["eff", "Үр ашиг ба буфер"], ["states", "Машины ажилласан хувь"], ["sweep", "Буферын шүүрдэлт"]], v: "eff" },
    ],
    actions: [{ k: "run", n: "Ээлж эхлүүлэх / түр зогсоох", pri: true, icon: "play" }, { k: "end", n: "Ээлжийг дуусгах", icon: "timer" }, { k: "sweep", n: "Буферын шүүрдэлт", icon: "chart" }, { k: "new", n: "Шинэ санамсаргүй ээлж", icon: "shuffle" }],
    chart: { x: "Ээлжийн хугацаа, ц", y: "%", type: "line", series: [{ n: "η шугам" }, { n: "B2" }, { n: "B3" }] },
    cols: ["Ээлж", "k", "B өмнө, с", "B дараа, с", "MTBF×/MTTR×", "η шугам, %", "Дүүргэгч, сав", "Дүүргэгч хоосорсон, %", "Дүүргэгч хаагдсан, %", "Саад машин"],
    view: { pos: [0, 7.6, 16.0], target: [0, 1.4, -0.6] },
    reset() { seed = newSeed(); sh = 1; on = false; sw = null; newShift(); labels(); cfgChart(); X.result(null); vis(0); draw(); },
    onParam(k) {
      if (k === "cv") { cfgChart(); if (k === "cv" && P.cv === "states") X.step(3); return; } if (k === "spd") return;
      sync(); labels(); if (k === "k") X.step(0); if (k === "bu" || k === "bd") X.step(1); if (k === "k" || k === "mf" || k === "rf") sw = null; draw();
    },
    onAction(k) {
      if (k === "run") { if (done) { sh++; newShift(); cfgChart(); } on = !on; }
      else if (k === "end") { if (done) { sh++; newShift(); } on = false; advance(SH); }
      else if (k === "sweep") { const s = doSweep(); if (P.cv !== "sweep") X.setParam("cv", "sweep"); cfgChart(); X.step(5);
        X.note(`k = ${+P.k}: η(240 с) = ${nf(s.mx, 1)} %; 1 пунктийн дотор хүрэх хамгийн бага буфер ≈ ${s.kn} с; V-графикгүй (k = 0) η(240 с) = ${nf(s.b0, 1)} %`); }
      else if (k === "new") { seed = newSeed(); sh = 1; on = false; newShift(); cfgChart(); X.result(null); }
      vis(0); draw();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (on && !done) { acc += dt * (+P.spd || 600); const n = Math.min(4000, Math.floor(acc)); acc -= n; advance(n); }
      vis(dt); if ((on || done) && tg(dt)) { draw(); if (P.cv === "states") sbars(); }
    },
    read() { const S = LS, bn = bneck(S).b, dn = MC.filter((_, i) => !S.up[i]).map((m) => m.s).join(", "); return [["Ээлжийн цаг", `${nf(S.t / 3600, 2)} / 8`, "ц"], ["Дүүргэгчийн гаралт", String(Math.round(S.cnt[IF])), "сав"], ["Шугамын үр ашиг η", nf(etaOf(S) * 100, 1), "%"], ["Саад машин", S.t > 600 ? MC[bn].s : "—"], ["Буфер B2 / B3", `${nf(fill(1) * 100, 0)} / ${nf(fill(2) * 100, 0)}`, "%"], ["Эвдэрсэн машин", dn || "—"]]; },
    busy: () => on && !done,
    snap: () => ({ seed, sh, t: LS.t, on }),
    load(s) { if (!s) return; seed = (+s.seed >>> 0) || seed; sh = Math.round(num(s.sh, 1, 999, 1)); replay(Math.round(num(s.t, 0, SH, 0))); on = !!s.on && !done; labels(); cfgChart(); vis(0); draw(); },
    dispose() {},
  };
  return I;
};

L.sim("fmach", (X, mode, sub) => (M[mode] || M.struct)(X, sub));
})();
