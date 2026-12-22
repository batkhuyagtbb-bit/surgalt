/* surgalt.mn — лабораторийн хөдөлгүүр «nano»: нано шинжлэх ухаан, инженерчлэл (ангилал «nanoeng»), 10 горим.
   atom   — VSEPR: электрон домэйнуудын түлхэлтийн энергийг бөмбөрцөг дээр градиентаар багасгаж (олон эхлэл) холбооны өнцгийг тооцох,
            хос электроны жингээр туршлагын өнцөгт тааруулах; гибридчил; хоёр атомт молекулын MO диаграммыг Ауфбау/Хундаар бөглөх →
            холбооны эрэмбэ, парамагнит; холбооны диполийн вектор нийлбэр (Полингийн ионы хувь) ба хос электроны момент
   cryst  — FCC/BCC/HCP нано ширхэг (кубоктаэдр, Маккейн икосаэдр, октаэдр, куб, бөмбөрцөг): хөрш хайлтаар координацын тоо → гадаргуун
            атомын хувь, магик тоо; (hkl) фасет ба тасарсан холбооны гадаргуун энерги; CN-ээс хамаарах вакансы, Павловын T_m(d),
            Вольтеррагийн ирмэгийн дислокац ба дүрсийн хүчээр гадагшлах (Грязнов)
   carbon — графены тор, хиралын вектор (n,m) → d, θ, T, атомын тоо, металл/хагас дамжуулагч, E_g, RBM; хуудсыг CNT болгон өнхрүүлэх;
            C60 (тасалсан икосаэдр): Эйлер V − E + F = 2, 12 таван өнцөгт, 5:6/6:6 холбоо; Раманы D, G, D′, 2D (Лукчесе, Канкадо, Экманн)
   micro  — AFM зондын конволюц (морфологийн тэлэлт, W = 4√(Rr)), SEM Монте-Карло (Joy: дэлгэцлэсэн Резерфорд + Бете) → η, R_KO;
            TEM электрон дифракц (релятив λ, Rd = λL, камерын тогтмолын калибровк, FCC индексжүүлэлт); TEM зургийн сегментчлэл
            (Оцу, холбогдсон бүрэлдэхүүн, ISO 13322-1 хүрээ, лог-хэвийн тархалт)
   indent — наноиндентор (ISO 14577): Берковичийн үзүүр, ачаалал–шилжилт, Оливер–Фарр (S, h_c, A(h_c), H, E_r), талбайн функцийн
            калибровк (кварцын шил), дулааны дрифт, Никс–Гаогийн ISE, нимгэн үеийн суурийн нөлөө (10 %-ийн дүрэм)
   fab    — цэвэр өрөөний маршрут (сийлбэр / lift-off): RCA, PVD/CVD (Гроув), spin coating t ∝ ω^−½, литограф R = k1·λ/NA, DOF,
            тодосгогчийн контраст γ, нойтон/RIE сийлбэр (анизотропи, сонгомол чанар), ISO 14644-1 ангилал, тоосонцор ба Пуассоны гарц
   optic  — квант цэг (Брюс ба Yu-гийн эмпирик муруй), LSPR мэдрэгч (Друде + Ганс, S нм/RIU, FOM, үл мэдэгдэх n), нимгэн үеийн
            интерференц (Эйри, CIE 1931 өнгө, рефлектометрийн экстремумаас зузаан)
   elec   — MOSFET: Деннардын масштаб, байгалийн урт λ (planar, FD-SOI, FinFET, GAA), V_T roll-off, DIBL, SS, EKV I–V; хаалтын шууд
            туннел (WKB, EOT, high-κ); квант цэгэн контакт G = N·2e²/h (Бюттикер), цуваа эсэргүүцлийн засвар
   comp   — нанокомпозит: Халпин–Цай (чиглэсэн, 2D/3D санамсаргүй), агломерац; 3D саваа Монте-Карло перколяц (union-find, хоёр
            электродыг холбох кластер) → φ_c ∝ 1/AR, σ = σ₀(φ − φ_c)^t
   md     — Леннард-Жонсын аргон: хурдны Верлет, хөршийн жагсаалт, NVE / Берендсен / Андерсен, T, P (вириал), g(r), MSD → D, хайлалт
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм (атом, тор, багажийг масштабтай); тооцоо SI ба мэргэжлийн нэгжээр.
   Кадр бүрд геометр, материал үүсгэхгүй; давтагдах биет — InstancedMesh; санамсаргүй тоо — seed-тэй mulberry32 (snap/load-д хадгална). */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180, R2D = 180 / Math.PI;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => (Number.isFinite(v) ? v : d);
const num = (v, a, b, d) => { const x = +v; return Number.isFinite(x) ? clamp(x, a, b) : d; };
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : a >= 1 ? 2 : 3)); };
const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹", sup = (n) => String(n).replace("-", "⁻").replace(/\d/g, (c) => SUP[+c]);
const sci = (v, d = 2) => { if (!Number.isFinite(v)) return "—"; if (v === 0) return "0"; const e = Math.floor(Math.log10(Math.abs(v))); if (e >= -2 && e <= 3) return nf(v, d); return (v / 10 ** e).toFixed(d) + "·10" + sup(e); };
const has = (o, k) => typeof k === "string" && Object.prototype.hasOwnProperty.call(o, k);
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
// seed-тэй санамсаргүй тоо (mulberry32) — хамтрагчид ижил өгөгдөл харна; r.g() — стандарт хэвийн
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  return f;
}
const newSeed = () => (Math.random() * 2 ** 31) >>> 0;
const isLow = () => innerWidth < 760 || (navigator.deviceMemory || 8) < 4;
const pois = (r, m) => { if (m > 40) return Math.max(0, Math.round(m + Math.sqrt(m) * r.g())); const e = Math.exp(-m); let k = 0, p = r(); while (p > e && k < 200) { k++; p *= r(); } return k; };
// showP — нэг горимд хэд хэдэн багаж байхад хамааралгүй параметрийн мөрийг (label.lab-pr) нууна / харуулна
function showP(keys, on) { for (const k of keys) for (const el of document.querySelectorAll(`[data-p="${k}"]`)) { const w = el.closest(".lab-pr"); if (w) w.style.display = on ? "" : "none"; } }
// шулуун шугамын хамгийн бага квадрат: [[x,y],…] → {a (налалт), b (огтлол), r2}
function lfit(pts) {
  const n = pts.length; if (n < 2) return { a: NaN, b: NaN, r2: NaN };
  let sx = 0, sy = 0, sxx = 0, sxy = 0, syy = 0; for (const [x, y] of pts) { sx += x; sy += y; sxx += x * x; sxy += x * y; syy += y * y; }
  const d = n * sxx - sx * sx; if (Math.abs(d) < 1e-300) return { a: NaN, b: NaN, r2: NaN };
  const a = (n * sxy - sx * sy) / d, b = (sy - a * sx) / n, st = syy - sy * sy / n, se = syy - a * sxy - b * sy;
  return { a, b, r2: st > 0 ? 1 - se / st : 1 };
}

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function txt(c, s, x, y, o = {}) { c.font = o.f || F(20); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; c.fillStyle = o.c || "#e2e8f0"; c.fillText(s, x, y); }
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
const tick = (v) => (Math.abs(v) >= 1e4 || (Math.abs(v) < 1e-2 && v !== 0) ? v.toExponential(0) : String(+v.toPrecision(3)));
// graph — канвас дээрх график: o = {xr, yr, xl, yl, logy, s:[{p:[[x,y],…], c, w, dash, dot}]} → {tx, ty}
function graph(c, x0, y0, w, h, o) {
  const pl = 84, pb = 50, pt = 34, pr = 16, gx = x0 + pl, gy = y0 + pt, gw = w - pl - pr, gh = h - pt - pb, ly = !!o.logy;
  const xa = o.xr[0], xb = o.xr[1], ya = ly ? Math.log10(Math.max(o.yr[0], 1e-300)) : o.yr[0], yb = ly ? Math.log10(Math.max(o.yr[1], 1e-300)) : o.yr[1];
  const tx = (v) => gx + (v - xa) / (xb - xa || 1) * gw;
  const ty = (v) => { const u = ly ? Math.log10(Math.max(v, 1e-300)) : v; return gy + gh - clamp((u - ya) / (yb - ya || 1), -0.03, 1.03) * gh; };
  c.save(); c.fillStyle = o.bg || "#0b1220"; c.fillRect(x0, y0, w, h);
  c.strokeStyle = "rgba(148,163,184,.25)"; c.lineWidth = 1; c.font = F(17, 600); c.fillStyle = "#94a3b8";
  for (let i = 0; i <= 4; i++) { const X = gx + gw * i / 4; c.beginPath(); c.moveTo(X, gy); c.lineTo(X, gy + gh); c.stroke(); c.textAlign = "center"; c.textBaseline = "top"; c.fillText(tick(xa + (xb - xa) * i / 4), X, gy + gh + 5); }
  if (ly) { const st = Math.max(1, Math.ceil((yb - ya) / 5)); for (let u = Math.ceil(ya); u <= yb + 1e-9; u += st) { const Y = gy + gh - (u - ya) / (yb - ya) * gh; c.beginPath(); c.moveTo(gx, Y); c.lineTo(gx + gw, Y); c.stroke(); c.textAlign = "right"; c.textBaseline = "middle"; c.fillText("10" + sup(Math.round(u)), gx - 6, Y); } }
  else for (let i = 0; i <= 4; i++) { const Y = gy + gh - gh * i / 4; c.beginPath(); c.moveTo(gx, Y); c.lineTo(gx + gw, Y); c.stroke(); c.textAlign = "right"; c.textBaseline = "middle"; c.fillText(tick(ya + (yb - ya) * i / 4), gx - 6, Y); }
  c.strokeStyle = "#64748b"; c.strokeRect(gx, gy, gw, gh);
  txt(c, o.xl || "", gx + gw, y0 + h - 4, { f: F(17, 600), a: "right", b: "bottom", c: "#cbd5e1" });
  txt(c, o.yl || "", gx - 70, y0 + 14, { f: F(17, 600), c: "#cbd5e1" });
  c.beginPath(); c.rect(gx, gy, gw, gh); c.clip();
  for (const s of o.s || []) {
    if (!s.p || !s.p.length) continue; c.strokeStyle = c.fillStyle = s.c || "#38bdf8"; c.lineWidth = s.w || 3; c.setLineDash(s.dash || []);
    if (s.dot) for (const [x, y] of s.p) { c.beginPath(); c.arc(tx(x), ty(y), s.dot, 0, TAU); c.fill(); }
    else { c.beginPath(); s.p.forEach(([x, y], i) => (i ? c.lineTo(tx(x), ty(y)) : c.moveTo(tx(x), ty(y)))); c.stroke(); }
  }
  c.setLineDash([]); c.restore(); return { tx, ty, gx, gy, gw, gh };
}
// долгионы урт → өнгө (Брутон, sRGB 0…1); 380–780 нм-ээс гадуур бараан
function wl2rgb(l) {
  if (!(l >= 380 && l <= 780)) return l > 780 ? [0.32, 0.05, 0.05] : [0.22, 0.05, 0.32];
  let r = 0, g = 0, b = 0;
  if (l < 440) { r = (440 - l) / 60; b = 1; } else if (l < 490) { g = (l - 440) / 50; b = 1; } else if (l < 510) { g = 1; b = (510 - l) / 20; } else if (l < 580) { r = (l - 510) / 70; g = 1; } else if (l < 645) { r = 1; g = (645 - l) / 65; } else r = 1;
  const f = l < 420 ? 0.3 + 0.7 * (l - 380) / 40 : l > 700 ? 0.3 + 0.7 * (780 - l) / 80 : 1;
  return [r * f, g * f, b * f];
}
const hex3 = (a) => "#" + a.map((v) => Math.round(clamp(v, 0, 1) * 255).toString(16).padStart(2, "0")).join("");
// CIE 1931 2° өнгө тааруулах функцийн олон Гауссын ойролцоолол (Wyman, Sloan, Shirley 2013)
const gpw = (x, m, s1, s2) => { const t = (x - m) / (x < m ? s1 : s2); return Math.exp(-0.5 * t * t); };
const cieX = (l) => 1.056 * gpw(l, 599.8, 37.9, 31.0) + 0.362 * gpw(l, 442.0, 16.0, 26.7) - 0.065 * gpw(l, 501.1, 20.4, 26.2);
const cieY = (l) => 0.821 * gpw(l, 568.8, 46.9, 40.5) + 0.286 * gpw(l, 530.9, 16.3, 31.1);
const cieZ = (l) => 1.217 * gpw(l, 437.0, 11.8, 36.0) + 0.681 * gpw(l, 459.0, 26.0, 13.8);
let WB = null;
// spec2rgb(f) — тусгал/нэвтрүүлэлтийн спектр f(λ) ∈ [0,1] (тэнцүү энергитэй гэрэл, цагаан тэнцвэртэй) → шугаман sRGB [r,g,b]
function spec2rgb(f, out = [0, 0, 0]) {
  let X = 0, Y = 0, Z = 0, Yw = 0;
  for (let l = 380; l <= 780; l += 5) { const v = f(l), y = cieY(l); X += v * cieX(l); Y += v * y; Z += v * cieZ(l); Yw += y; }
  X /= Yw; Y /= Yw; Z /= Yw;
  const r = 3.2406 * X - 1.5372 * Y - 0.4986 * Z, g = -0.9689 * X + 1.8758 * Y + 0.0415 * Z, b = 0.0557 * X - 0.2040 * Y + 1.0570 * Z;
  if (!WB) { WB = [1, 1, 1]; const w = spec2rgb(() => 1, [0, 0, 0]); WB = [1 / w[0], 1 / w[1], 1 / w[2]]; }
  out[0] = clamp(r * WB[0], 0, 1); out[1] = clamp(g * WB[1], 0, 1); out[2] = clamp(b * WB[2], 0, 1); return out;
}
const lin2s = (v) => (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055);
const linHex = (a) => hex3(a.map(lin2s));

/* ---------- 3D туслах ---------- */
const _m4 = T ? new T.Matrix4() : null, _v = T ? new T.Vector3() : null, _v2 = T ? new T.Vector3() : null, _q = T ? new T.Quaternion() : null, _s = T ? new T.Vector3() : null, _c = T ? new T.Color() : null;
const UPV = T ? new T.Vector3(0, 1, 0) : null, ZV = T ? new T.Vector3(0, 0, 1) : null;
function imesh(X, geo, mt, n, parent) { const m = new T.InstancedMesh(geo, mt, n); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; (parent || X.g).add(m); return m; }
function put(im, i, x, y, z, s = 1) { _m4.makeScale(s, s, s); _m4.setPosition(x, y, z); im.setMatrixAt(i, _m4); }
function hide(im, i) { _m4.makeScale(0, 0, 0); im.setMatrixAt(i, _m4); }
function tint(im, n, hex, X) { const c = X.col(hex); for (let i = 0; i < n; i++) im.setColorAt(i, c); if (im.instanceColor) im.instanceColor.needsUpdate = true; }
// link — Y тэнхлэгтэй (өндөр 1, төв 0) цилиндрийг a→b хэрчим болгоно
function link(im, i, ax, ay, az, bx, by, bz, r) {
  _v.set(bx - ax, by - ay, bz - az); const len = _v.length(); if (len < 1e-6) { hide(im, i); return; }
  _q.setFromUnitVectors(UPV, _v.multiplyScalar(1 / len)); _m4.compose(_v2.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2), _q, _s.set(r, len, r)); im.setMatrixAt(i, _m4);
}
// orient — instance-ийг (x,y,z) цэгт, Y тэнхлэгийг (dx,dy,dz) чиглэлд, масштаб (sx, sy, sx)
function orient(im, i, x, y, z, dx, dy, dz, sx, sy) { _v.set(dx, dy, dz).normalize(); _q.setFromUnitVectors(UPV, _v); _m4.compose(_v2.set(x, y, z), _q, _s.set(sx, sy, sx)); im.setMatrixAt(i, _m4); }
const done = (...ims) => { for (const im of ims) { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; } };
// урьдчилан хуваарилсан хэрчмүүд (LineSegments, оройн өнгөтэй): add(...) → done()
function segs(X, n, o = {}) {
  const g = new T.BufferGeometry(), a = new Float32Array(n * 6), cc = new Float32Array(n * 6);
  g.setAttribute("position", new T.BufferAttribute(a, 3)); g.setAttribute("color", new T.BufferAttribute(cc, 3)); g.setDrawRange(0, 0);
  const ln = new T.LineSegments(g, new T.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: o.op ?? 1, toneMapped: false, depthWrite: o.dw ?? true }));
  ln.frustumCulled = false; ln.renderOrder = 3; (o.parent || X.g).add(ln); let k = 0;
  return { ln, n, get k() { return k; }, clear() { k = 0; g.setDrawRange(0, 0); },
    add(x1, y1, z1, x2, y2, z2, c) { if (k >= n) return false; const j = k * 6; a[j] = x1; a[j + 1] = y1; a[j + 2] = z1; a[j + 3] = x2; a[j + 4] = y2; a[j + 5] = z2; cc[j] = cc[j + 3] = c.r; cc[j + 1] = cc[j + 4] = c.g; cc[j + 2] = cc[j + 5] = c.b; k++; return true; },
    done() { g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true; g.setDrawRange(0, k * 2); } };
}
const basic = (X, hex, o = {}) => new T.MeshBasicMaterial({ color: X.col(hex), transparent: o.op != null, opacity: o.op ?? 1, blending: o.add ? T.AdditiveBlending : T.NormalBlending, depthWrite: !o.add && o.op == null, side: o.side ? T.DoubleSide : T.FrontSide, toneMapped: false });
// ажлын станцын дэлгэц (X.monitor) байрлуулж буцаана
function mon(X, x, z, ry, w = 4.8, h = 2.9) { const m = X.monitor({ w, h }); X.add(m.g, x, 0, z, ry); return m; }

const M = {};

/* ======================= atom — молекулын орон зайн бүтэц: VSEPR, гибридчил, MO, диполь ======================= */
M.atom = (X) => {
  const P = X.p;
  const ENEG = { H: 2.20, Be: 1.57, B: 2.04, C: 2.55, N: 3.04, O: 3.44, F: 3.98, P: 2.19, S: 2.58, Cl: 3.16, Xe: 2.60 };
  const CPK = { H: "#f1f5f9", Be: "#a3e635", B: "#fca5a5", C: "#3f3f46", N: "#2563eb", O: "#dc2626", F: "#84cc16", P: "#f97316", S: "#facc15", Cl: "#22c55e", Xe: "#06b6d4" };
  const RVDW = { H: 1.10, Be: 1.53, B: 1.92, C: 1.70, N: 1.55, O: 1.52, F: 1.47, P: 1.80, S: 1.80, Cl: 1.75, Xe: 2.16 };
  // томьёо, төв, лиганд, холбооны домэйн, хос электрон, d (Å), холбооны эрэмбэ, туршлагын өнцөг (°), μ (D), AXE, хэлбэр, гибридчил
  const MOL = {
    BeCl2: ["BeCl₂ (хий)", "Be", "Cl", 2, 0, 1.80, 1, [180], 0, "AX₂", "шугаман", "sp"], CO2: ["CO₂", "C", "O", 2, 0, 1.16, 2, [180], 0, "AX₂", "шугаман", "sp"],
    BF3: ["BF₃", "B", "F", 3, 0, 1.31, 1, [120], 0, "AX₃", "хавтгай гурвалжин", "sp2"], SO2: ["SO₂", "S", "O", 2, 1, 1.43, 2, [119.5], 1.63, "AX₂E", "өнцөгт (V)", "sp2"],
    CH4: ["CH₄", "C", "H", 4, 0, 1.087, 1, [109.47], 0, "AX₄", "тетраэдр", "sp3"], NH3: ["NH₃", "N", "H", 3, 1, 1.012, 1, [106.7], 1.47, "AX₃E", "гурвалжин пирамид", "sp3"],
    NF3: ["NF₃", "N", "F", 3, 1, 1.37, 1, [102.3], 0.23, "AX₃E", "гурвалжин пирамид", "sp3"], H2O: ["H₂O", "O", "H", 2, 2, 0.958, 1, [104.5], 1.85, "AX₂E₂", "өнцөгт (V)", "sp3"],
    PCl5: ["PCl₅", "P", "Cl", 5, 0, 2.04, 1, [90, 120, 180], 0, "AX₅", "гурвалжин бипирамид", "sp3d"], SF4: ["SF₄", "S", "F", 4, 1, 1.60, 1, [101.6, 173.1], 0.63, "AX₄E", "савлуур (seesaw)", "sp3d"],
    ClF3: ["ClF₃", "Cl", "F", 3, 2, 1.65, 1, [87.5, 175.0], 0.6, "AX₃E₂", "T хэлбэр", "sp3d"], XeF2: ["XeF₂", "Xe", "F", 2, 3, 1.98, 1, [180], 0, "AX₂E₃", "шугаман", "sp3d"],
    SF6: ["SF₆", "S", "F", 6, 0, 1.56, 1, [90, 180], 0, "AX₆", "октаэдр", "sp3d2"], XeF4: ["XeF₄", "Xe", "F", 4, 2, 1.95, 1, [90, 180], 0, "AX₄E₂", "хавтгай дөрвөлжин", "sp3d2"],
  };
  const HYB = { sp: "sp", sp2: "sp²", sp3: "sp³", sp3d: "sp³d", sp3d2: "sp³d²" };
  // хоёр атомт: нэр, атом бүрийн валентын e⁻, цэнэг, туршлагын r (Å), D₀ (кЖ/моль), 1s эсэх
  const DIA = { H2: ["H₂", 1, 0, 0.741, 436, 1], He2: ["He₂", 2, 0, null, 0, 1], Li2: ["Li₂", 1, 0, 2.673, 105], B2: ["B₂", 3, 0, 1.59, 290], C2: ["C₂", 4, 0, 1.243, 602], N2: ["N₂", 5, 0, 1.098, 945],
    O2: ["O₂", 6, 0, 1.208, 498], O2p: ["O₂⁺", 6, 1, 1.116, 643], O2m: ["O₂⁻ (супероксид)", 6, -1, 1.34, 395], F2: ["F₂", 7, 0, 1.412, 159], Ne2: ["Ne₂", 8, 0, null, 0] };
  const S = 1.25, C0 = [-1.5, 3.3, 0.3];

  /* ---- 3D: голограф проектор, молекул, ажлын станц ---- */
  X.add(X.cyl(1.8, 2.0, 0.5, "#1e293b", { m: 0.5, r: 0.35 }), C0[0], 0, C0[2]);
  const ring = new T.Mesh(new T.TorusGeometry(1.45, 0.05, 8, 64), basic(X, "#22d3ee")); ring.rotation.x = -Math.PI / 2; X.add(ring, C0[0], 0.52, C0[2]);
  const beam = new T.Mesh(new T.CylinderGeometry(2.3, 1.45, 4.8, 40, 1, true), basic(X, "#22d3ee", { op: 0.06, add: true, side: true })); X.add(beam, C0[0], 2.92, C0[2]);
  const mg = new T.Group(); X.add(mg, C0[0], C0[1], C0[2]);
  const atomIM = imesh(X, new T.SphereGeometry(1, 28, 18), new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.32, metalness: 0.05 }), 8, mg); tint(atomIM, 8, "#ffffff", X); atomIM.castShadow = true;
  const bondIM = imesh(X, new T.CylinderGeometry(1, 1, 1, 14), new T.MeshStandardMaterial({ color: X.col("#cbd5e1"), roughness: 0.4, metalness: 0.2 }), 12, mg);
  const lpIM = imesh(X, new T.SphereGeometry(1, 22, 14), new T.MeshStandardMaterial({ color: X.col("#a78bfa"), transparent: true, opacity: 0.42, depthWrite: false, roughness: 0.3 }), 4, mg);
  const arrow = new T.Group(); mg.add(arrow);
  const shaft = X.cyl(0.05, 0.05, 1, "#f59e0b", { e: "#f59e0b", ei: 0.5 }), head = X.cyl(0.001, 0.15, 0.32, "#f59e0b", { e: "#f59e0b", ei: 0.5 }); arrow.add(shaft, head);
  const tagS = X.screen(2.2, 0.55, { px: 512, bg: "#0b1220", fg: "#67e8f9" }); X.add(tagS.mesh, C0[0], 0.28, C0[2] + 2.03);
  const mon1 = mon(X, 4.4, -1.4, -0.35, 5.0, 3.1);
  X.label("Голограф проектор — VSEPR загвар", [C0[0], 0.9, C0[2] + 2.1]); X.label("Квант химийн ажлын станц (MO)", [4.4, 4.7, -1.4]);

  /* ---- төлөв ---- */
  let mol = MOL.H2O, nB = 2, nD = 4, seed = 1, run = null, Ecur = 0, E0 = 1, angles = [], angErr = NaN, dip = null, fillK = 0, fillOn = false, fillT = 0, quiz = { ok: 0, n: 0 };
  const U = new Float64Array(18), Ut = new Float64Array(18), Gr = new Float64Array(18), Ub = new Float64Array(18);
  let conv = [], boPts = {}, chartKind = "";
  const wgt = (i, j) => (i < nB ? 1 : +P.wl) * (j < nB ? 1 : +P.wl);
  function energy(u) { const p = +P.pw; let E = 0; for (let i = 0; i < nD; i++) for (let j = i + 1; j < nD; j++) { const dx = u[i * 3] - u[j * 3], dy = u[i * 3 + 1] - u[j * 3 + 1], dz = u[i * 3 + 2] - u[j * 3 + 2]; E += wgt(i, j) / Math.pow(dx * dx + dy * dy + dz * dz + 1e-12, p / 2); } return E; }
  function grad(u, g) {
    const p = +P.pw; g.fill(0);
    for (let i = 0; i < nD; i++) for (let j = i + 1; j < nD; j++) {
      const dx = u[i * 3] - u[j * 3], dy = u[i * 3 + 1] - u[j * 3 + 1], dz = u[i * 3 + 2] - u[j * 3 + 2], r2 = dx * dx + dy * dy + dz * dz + 1e-12, f = -p * wgt(i, j) / Math.pow(r2, p / 2 + 1);
      g[i * 3] += f * dx; g[i * 3 + 1] += f * dy; g[i * 3 + 2] += f * dz; g[j * 3] -= f * dx; g[j * 3 + 1] -= f * dy; g[j * 3 + 2] -= f * dz;
    }
    for (let i = 0; i < nD; i++) { const d = g[i * 3] * u[i * 3] + g[i * 3 + 1] * u[i * 3 + 1] + g[i * 3 + 2] * u[i * 3 + 2]; g[i * 3] -= d * u[i * 3]; g[i * 3 + 1] -= d * u[i * 3 + 1]; g[i * 3 + 2] -= d * u[i * 3 + 2]; }
  }
  function norm(u) { for (let i = 0; i < nD; i++) { const l = Math.hypot(u[i * 3], u[i * 3 + 1], u[i * 3 + 2]) || 1; u[i * 3] /= l; u[i * 3 + 1] /= l; u[i * 3 + 2] /= l; } }
  function randStart(r, u) { for (let i = 0; i < nD; i++) { const z = 2 * r() - 1, ph = TAU * r(), s = Math.sqrt(1 - z * z); u[i * 3] = s * Math.cos(ph); u[i * 3 + 1] = z; u[i * 3 + 2] = s * Math.sin(ph); } }
  // нэг алхам (тогтмол алхмын урт дасан зохицно): {eta, E} төлөвийг шинэчилнэ; true — нийлсэн
  function stepOpt(u, st) {
    grad(u, Gr); for (let k = 0; k < nD * 3; k++) Ut[k] = u[k] - st.eta * Gr[k]; norm(Ut);
    const E2 = energy(Ut);
    if (E2 < st.E) { const dE = st.E - E2; for (let k = 0; k < nD * 3; k++) u[k] = Ut[k]; st.E = E2; st.eta = Math.min(st.eta * 1.2, 5); return dE < 1e-12 * Math.max(1, st.E); }
    st.eta *= 0.5; return st.eta < 1e-10;
  }
  function relax(u, maxIt) { const st = { eta: 0.02, E: energy(u) }; for (let it = 0; it < maxIt; it++) if (stepOpt(u, st)) break; return st.E; }
  function bestOf(n) { const r = rng(seed ^ 0x5bd1); let best = Infinity; for (let s = 0; s < n; s++) { randStart(r, Ub); const E = relax(Ub, 3000); if (E < best - 1e-9) { best = E; for (let k = 0; k < nD * 3; k++) Ut[k] = Ub[k]; } } for (let k = 0; k < nD * 3; k++) U[k] = Ut[k]; return best; }
  function measure() {
    const a = []; for (let i = 0; i < nB; i++) for (let j = i + 1; j < nB; j++) a.push(Math.acos(clamp(U[i * 3] * U[j * 3] + U[i * 3 + 1] * U[j * 3 + 1] + U[i * 3 + 2] * U[j * 3 + 2], -1, 1)) * R2D);
    a.sort((x, y) => x - y); const g = [];
    for (const v of a) { const q = g.find((o) => Math.abs(o.v - v) < 0.8); if (q) { q.v = (q.v * q.n + v) / (q.n + 1); q.n++; } else g.push({ v, n: 1 }); }
    angles = g; let e = 0; for (const x of mol[7]) { let b = 1e9; for (const o of g) b = Math.min(b, Math.abs(o.v - x)); e += b; } angErr = g.length ? e / mol[7].length : NaN; Ecur = energy(U);
  }
  const angStr = () => angles.map((o) => nf(o.v, 1) + "°" + (o.n > 1 ? "×" + o.n : "")).join(", ") || "—";
  function calcDip() {
    const dchi = ENEG[mol[2]] - ENEG[mol[1]], ion = 1 - Math.exp(-0.25 * dchi * dchi), mb = 4.803 * mol[5] * ion * Math.sign(dchi); let x = 0, y = 0, z = 0;
    for (let i = 0; i < nB; i++) { x += mb * U[i * 3]; y += mb * U[i * 3 + 1]; z += mb * U[i * 3 + 2]; }
    for (let i = nB; i < nD; i++) { x += +P.mlp * U[i * 3]; y += +P.mlp * U[i * 3 + 1]; z += +P.mlp * U[i * 3 + 2]; }
    dip = { dchi, ion, mb, x, y, z, mu: Math.hypot(x, y, z) }; return dip;
  }
  function draw() {
    const sty = P.sty, d = mol[5] * S, cA = X.col(CPK[mol[1]]), cL = X.col(CPK[mol[2]]), vf = sty === "vdw" ? 0.78 : 0.25;
    put(atomIM, 0, 0, 0, 0, RVDW[mol[1]] * S * vf * (sty === "vdw" ? 1 : 1.15)); atomIM.setColorAt(0, cA);
    for (let i = 0; i < 7; i++) { if (i < nB) { put(atomIM, i + 1, U[i * 3] * d, U[i * 3 + 1] * d, U[i * 3 + 2] * d, RVDW[mol[2]] * S * vf); atomIM.setColorAt(i + 1, cL); } else hide(atomIM, i + 1); }
    let k = 0;
    if (sty !== "vdw") for (let i = 0; i < nB; i++) {
      const ux = U[i * 3], uy = U[i * 3 + 1], uz = U[i * 3 + 2], x = ux * d, y = uy * d, z = uz * d;
      if (mol[6] === 1) link(bondIM, k++, 0, 0, 0, x, y, z, 0.075);
      else { _v.set(ux, uy, uz).cross(Math.abs(uy) > 0.9 ? _s.set(1, 0, 0) : _s.set(0, 1, 0)).normalize().multiplyScalar(0.08); const ox = _v.x, oy = _v.y, oz = _v.z; link(bondIM, k++, ox, oy, oz, x + ox, y + oy, z + oz, 0.048); link(bondIM, k++, -ox, -oy, -oz, x - ox, y - oy, z - oz, 0.048); }
    }
    for (; k < 12; k++) hide(bondIM, k);
    for (let i = 0; i < 4; i++) { const j = nB + i; if (j < nD && sty === "dom") orient(lpIM, i, U[j * 3] * 0.62, U[j * 3 + 1] * 0.62, U[j * 3 + 2] * 0.62, U[j * 3], U[j * 3 + 1], U[j * 3 + 2], 0.3, 0.58); else hide(lpIM, i); }
    done(atomIM, bondIM, lpIM);
    if (dip && dip.mu > 0.02) { arrow.visible = true; const len = Math.max(0.35, dip.mu * 0.9); _v.set(dip.x, dip.y, dip.z).normalize(); arrow.quaternion.setFromUnitVectors(UPV, _v); shaft.scale.y = len; head.position.y = len; arrow.position.set(0, 0, 0); }
    else arrow.visible = false;
    const ts = `${mol[0]}  ${mol[9]}  ${angStr().split(",")[0]}`; if (!run && ts !== tagS._t) { tagS._t = ts; tagS.set([ts]); }
  }
  /* ---- MO диаграмм ---- */
  function moLv(key) {
    const D = DIA[key], ne = 2 * D[1] - D[2];
    if (D[5]) return { ao: [["1s", 0]], lv: [["σ1s", 1, 1, -1.3], ["σ*1s", 0, 1, 1.3]], ne, core: 0 };
    const mixed = key === "Li2" || key === "B2" || key === "C2" || key === "N2", lv = [["σ2s", 1, 1, -3.0], ["σ*2s", 0, 1, -1.75]];
    if (mixed) lv.push(["π2p", 1, 2, -0.4], ["σ2p", 1, 1, 0.25]); else lv.push(["σ2p", 1, 1, -0.8], ["π2p", 1, 2, -0.2]);
    lv.push(["π*2p", 0, 2, 1.3], ["σ*2p", 0, 1, 2.6]); return { ao: [["2s", -2.35], ["2p", 0.55]], lv, ne, core: 4 };
  }
  function occOf(Lv, n) { const occ = Lv.lv.map((l) => new Array(l[2]).fill(0)); let left = n; for (const o of occ) { for (let b = 0; b < o.length && left > 0; b++) { o[b] = 1; left--; } for (let b = 0; b < o.length && left > 0; b++) { o[b] = 2; left--; } } return occ; }
  function moStat(key, n) {
    const Lv = moLv(key), occ = occOf(Lv, n); let nb = 0, na = 0, un = 0;
    Lv.lv.forEach((l, i) => occ[i].forEach((o) => { if (l[1]) nb += o; else na += o; if (o === 1) un++; })); return { Lv, occ, nb, na, bo: (nb - na) / 2, un };
  }
  function arrowE(c, x, y, up) { c.beginPath(); c.moveTo(x, y + 15); c.lineTo(x, y - 15); c.stroke(); c.beginPath(); if (up) { c.moveTo(x - 6, y - 7); c.lineTo(x, y - 15); c.lineTo(x + 6, y - 7); } else { c.moveTo(x - 6, y + 7); c.lineTo(x, y + 15); c.lineTo(x + 6, y + 7); } c.stroke(); }
  function drawMO() {
    const c = mon1.ctx, W = mon1.W, H = mon1.H, key = P.dia, D = DIA[key], st = moStat(key, Math.min(fillK, moLv(key).ne)), Lv = st.Lv;
    c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
    txt(c, `MO диаграмм: ${D[0]}  — ${Lv.ne} валентын e⁻${Lv.core ? " (+ дотоод 1s⁴ KK)" : ""}`, 24, 30, { f: F(26), c: "#f8fafc" });
    const ey = (E) => H - 60 - (E + 3.3) / 6.2 * (H - 150), xA = 120, xM = 380, xB = 640;
    c.lineWidth = 3; c.setLineDash([6, 6]); c.strokeStyle = "rgba(148,163,184,.35)";
    for (const l of Lv.lv) { const isS = /s/.test(l[0].slice(-2)), ao = Lv.ao[Lv.ao.length > 1 && !isS ? 1 : 0]; c.beginPath(); c.moveTo(xA + 46, ey(ao[1])); c.lineTo(xM - 70, ey(l[3])); c.moveTo(xB - 46, ey(ao[1])); c.lineTo(xM + 70, ey(l[3])); c.stroke(); }
    c.setLineDash([]);
    const aoE = D[1];
    for (const x of [xA, xB]) for (const [n, E] of Lv.ao) {
      const p = n === "2p", boxes = p ? 3 : 1, ne = n === "1s" ? aoE : n === "2s" ? Math.min(2, aoE) : Math.max(0, aoE - 2), occ = new Array(boxes).fill(0); let left = ne;
      for (let b = 0; b < boxes && left > 0; b++) { occ[b] = 1; left--; } for (let b = 0; b < boxes && left > 0; b++) { occ[b] = 2; left--; }
      for (let b = 0; b < boxes; b++) { const bx = x + (b - (boxes - 1) / 2) * 34, y = ey(E); c.strokeStyle = "#94a3b8"; c.beginPath(); c.moveTo(bx - 14, y); c.lineTo(bx + 14, y); c.stroke(); c.strokeStyle = "#93c5fd"; c.lineWidth = 2.5; if (occ[b] >= 1) arrowE(c, bx - 5, y - 2, true); if (occ[b] === 2) arrowE(c, bx + 5, y - 2, false); c.lineWidth = 3; }
      txt(c, n, x, ey(E) + 26, { f: F(19, 600), a: "center", c: "#94a3b8" });
    }
    txt(c, "атом A", xA, H - 22, { f: F(18), a: "center", c: "#64748b" }); txt(c, "атом B", xB, H - 22, { f: F(18), a: "center", c: "#64748b" });
    Lv.lv.forEach((l, i) => { const y = ey(l[3]), g = l[2];
      for (let b = 0; b < g; b++) { const bx = xM + (g === 2 ? (b ? 40 : -40) : 0), o = st.occ[i][b]; c.strokeStyle = l[1] ? "#34d399" : "#f87171"; c.lineWidth = 4; c.beginPath(); c.moveTo(bx - 30, y); c.lineTo(bx + 30, y); c.stroke();
        c.strokeStyle = "#fbbf24"; c.lineWidth = 2.5; if (o >= 1) arrowE(c, bx - 7, y - 2, true); if (o === 2) arrowE(c, bx + 7, y - 2, false); }
      txt(c, l[0], xM + 92, y, { f: F(20, 700), c: l[1] ? "#6ee7b7" : "#fca5a5" }); });
    const sx = 770; rr(c, sx - 14, 64, W - sx, H - 90, 14); c.fillStyle = "#111a2e"; c.fill();
    const lines = [["Холбох e⁻ (N_b)", st.nb], ["Сулруулах e⁻ (N_a)", st.na], ["Холбооны эрэмбэ", nf(st.bo, 1)], ["Хосгүй e⁻", st.un], ["Соронзон", st.un ? "парамагнит" : "диамагнит"], ["μ_eff, μ_B", nf(Math.sqrt(st.un * (st.un + 2)), 2)], ["Туршлагын r, Å", D[3] ?? "холбоогүй"], ["D₀, кЖ/моль", D[4] || "—"], ["Бөглөсөн", `${Math.min(fillK, Lv.ne)}/${Lv.ne}`]];
    lines.forEach(([a, b], i) => { txt(c, a, sx, 96 + i * 54, { f: F(17, 600), c: "#94a3b8" }); txt(c, String(b), sx, 120 + i * 54, { f: F(21, 800), c: "#f8fafc" }); });
    mon1.refresh();
  }
  /* ---- график ---- */
  function setChart(kind) {
    if (kind === "mo") { if (chartKind !== "mo") X.chartCfg({ x: "Холбооны эрэмбэ", y: "Холбооны урт r, Å", type: "scatter", series: [{ n: "Туршлагын r (бөглөсөн молекул)", c: "#16a34a" }] }); chartKind = "mo"; X.plotSet(0, Object.values(boPts)); return; }
    if (chartKind !== "conv") X.chartCfg({ x: "Итерац", y: "E / E₀ (түлхэлтийн энерги)", type: "line", series: [{ n: "E/E₀", c: "#7c3aed" }] }); chartKind = "conv"; X.plotSet(0, conv);
  }
  function setMol(silent) {
    mol = has(MOL, P.mol) ? MOL[P.mol] : MOL.H2O; nB = mol[3]; nD = mol[3] + mol[4]; run = null; dip = null;
    bestOf(10); measure(); if (!silent) draw();
  }
  function finishRun() {
    const Ea = run.st.E, Eb = bestOf(14); const better = Eb < Ea * (1 - 1e-6); run = null; measure(); calcDip(); draw(); setChart("conv");
    X.row([mol[0], `VSEPR (w = ${nf(+P.wl, 2)}, p = ${P.pw})`, angStr(), mol[7].map((v) => v + "°").join(" / "), `Δ = ${nf(angErr, 2)}°${better ? " (олон эхлэлээр сайжирсан)" : ""}`]);
    X.step(1); if (angErr <= 1 && mol[4] > 0) X.step(2);
    X.result(`<b>${mol[0]} (${mol[9]}, ${mol[10]}):</b> тооцсон өнцөг ${angStr()}, туршлагын ${mol[7].join(" / ")}°, дундаж зөрүү <b>${nf(angErr, 2)}°</b>. ${mol[4] ? `Хос электроны жин w = ${nf(+P.wl, 2)}: ${angErr <= 1 ? "туршлагын өнцгийг ±1°-т тааруулсан — LP–BP түлхэлт BP–BP-ээс хүчтэй гэдгийг баталлаа." : "w-г өөрчилж ±1°-т тааруулаарай (LP > BP)."}` : "Хос электронгүй — өнцөг тэгш хэмээр тодорхойлогдоно, w-ээс хамаарахгүй."}${better ? " Анхны эхлэл орон нутгийн минимумд тогтсон тул олон эхлэлийн глобал минимумыг авлаа." : ""}`);
  }

  const I = {
    title: "Молекулын орон зайн бүтэц: VSEPR оновчлол, гибридчил, MO диаграмм ба диполь момент",
    goal: "Төв атомын электрон домэйнуудыг (холбоо + хос электрон) бөмбөрцөг дээр харилцан түлхэлтийн энергийн минимумд байрлуулж <b>VSEPR</b> хэлбэр ба холбооны өнцгийг тооцох; хос электроны түлхэлтийн жинг тохируулж туршлагын өнцгийг ±1°-т гаргах; <b>гибридчил</b>-ийг тодорхойлох; холбооны диполийн <b>вектор нийлбэр</b>-ээр μ-г тооцож хос электроны хувь нэмрийг үнэлэх (NH₃ ↔ NF₃); хоёр атомт молекулын <b>MO диаграмм</b>-ыг бөглөж холбооны эрэмбэ, соронзон шинжийг тогтоох.",
    kit: ["Голограф проектор (3D молекулын загвар)", "Квант химийн ажлын станц: MO диаграмм", "Электрон домэйны түлхэлтийн загвар (E = Σ wᵢⱼ/rᵖ)", "Полингийн цахилгаан сөрөг чанарын хүснэгт", "Туршлагын бүтцийн өгөгдөл (микродолгион, электрон дифракц)"],
    theory: "<p><b>VSEPR (Гиллеспи–Найхолм):</b> AXₙEₘ — n холбооны, m хос электроны домэйн. Домэйнуудыг нэгж бөмбөрцөг дээрх цэг гэж үзэж E = Σ<sub>i&lt;j</sub> w<sub>ij</sub>/|uᵢ − uⱼ|<sup>p</sup> (Кеперт) энергийг проекцлосон градиентаар багасгана; w<sub>BP–BP</sub> = 1, w<sub>LP–BP</sub> = w, w<sub>LP–LP</sub> = w². w &gt; 1 үед хос электрон илүү зай эзэлж өнцгийг шахна (H₂O 104.5°, NH₃ 106.7°), SF₄-д хос электрон экваторт, XeF₄-д транс байрлалд очдог нь энергийн минимумаас өөрөө гарна. Орон нутгийн минимумаас сэргийлж олон санамсаргүй эхлэлээс хамгийн бага энергитэйг сонгоно.</p>" +
      "<p><b>Гибридчил:</b> 2 домэйн — sp (180°), 3 — sp² (120°), 4 — sp³ (109.47°), 5 — sp³d, 6 — sp³d². Гипервалент молекулд d орбиталын оролцоо бага (3 төвт 4 электрон холбоо) — sp³d/sp³d² нь геометрийн тэмдэглэгээ гэдгийг санаарай.</p>" +
      "<p><b>Диполь момент:</b> μ = Σ qᵢrᵢ; 1 D = 3.336·10⁻³⁰ Кл·м. Холбооны ионы хувь (Полинг) f = 1 − exp(−¼Δχ²), μ<sub>холбоо</sub> ≈ 4.803·d(Å)·f D. Молекулын μ — холбооны моментуудын вектор нийлбэр + хос электроны момент μ<sub>LP</sub>. Химийн сум δ+ → δ−.</p>" +
      "<p><b>MO онол:</b> 2s, 2p атомын орбиталаас σ, π холбох ба σ*, π* сулруулах орбитал үүснэ. B₂, C₂, N₂-т s–p холилдоос π2p &lt; σ2p; O₂, F₂-т σ2p &lt; π2p. Ауфбау, Паули, Хундын дүрмээр бөглөнө. Холбооны эрэмбэ = (N<sub>b</sub> − N<sub>a</sub>)/2; хосгүй электронтой бол парамагнит, μ<sub>eff</sub> = √(n(n+2)) μ<sub>B</sub>. Эрэмбэ өсөхөд урт багасаж, D₀ өснө.</p>",
    safety: "Тооцооллын ажил. Ажлын станцад нүдний ачааллаас сэргийлж 20 минут тутам завсарлана; туршлагын бүтцийн өгөгдлийг эх сурвалжтай (NIST CCCBDB, CRC) тулгаж ашиглана; тооцооны үр дүнг туршлагын хэмжилтгүйгээр бүтээгдэхүүний шийдвэрт бүү ашигла.",
    steps: ["Молекулыг сонгож AXₙEₘ ангилал, домэйны тоог тодорхойлно", "«VSEPR оновчлол»-оор санамсаргүй эхлэлээс тэнцвэрийн байрлалыг олно", "Хос электроны жин w-г тохируулж тооцсон өнцгийг туршлагынхтай ±1°-т тааруулна", "Төв атомын гибридчлийг таамаглаж шалгана", "Диполь моментыг вектор нийлбэрээр тооцож μ_LP-ийн нөлөөг үнэлнэ (NH₃, NF₃)", "Хоёр атомт молекулын MO диаграммыг бөглөж холбооны эрэмбэ, соронзон шинжийг тогтооно"],
    params: [
      { k: "mol", n: "Молекул", opts: Object.keys(MOL).map((k) => [k, `${MOL[k][0]} — ${MOL[k][9]}`]), v: "H2O" },
      { k: "wl", n: "Хос электроны түлхэлтийн жин w (LP/BP)", min: 1, max: 1.8, step: 0.01, v: 1.25 },
      { k: "pw", n: "Түлхэлтийн зэрэг p (E ∝ 1/rᵖ)", min: 1, max: 12, step: 1, v: 6 },
      { k: "mlp", n: "Хос электроны момент μ_LP", u: "D", min: 0, max: 2, step: 0.05, v: 0 },
      { k: "sty", n: "Дүрслэл", opts: [["dom", "Электрон домэйн (хос электронтой)"], ["bs", "Бөмбөлөг–саваа"], ["vdw", "Ван-дер-Ваальсын эзэлхүүн"]], v: "dom" },
      { k: "hyb", n: "Таны таамаг: төв атомын гибридчил", opts: Object.keys(HYB).map((k) => [k, HYB[k]]), v: "sp3" },
      { k: "dia", n: "Хоёр атомт молекул (MO)", opts: Object.keys(DIA).map((k) => [k, DIA[k][0]]), v: "O2" },
      { k: "spin", n: "Загварыг эргүүлэх", bool: true, v: true },
    ],
    actions: [{ k: "opt", n: "VSEPR оновчлол (санамсаргүй эхлэл)", pri: true, icon: "play" }, { k: "dip", n: "Диполь момент тооцох", icon: "zap" }, { k: "chk", n: "Гибридчлийг шалгах", icon: "check" }, { k: "mo", n: "MO диаграмм бөглөх", icon: "bolt" }],
    chart: { x: "Итерац", y: "E / E₀ (түлхэлтийн энерги)", type: "line", series: [{ n: "E/E₀", c: "#7c3aed" }] },
    cols: ["Молекул", "Шинжилгээ", "Тооцоо", "Туршлагын", "Зөрүү / дүгнэлт"],
    view: { pos: [0.6, 5.4, 11.8], target: [0.8, 2.7, 0] },
    reset() { seed = newSeed(); quiz = { ok: 0, n: 0 }; conv = []; boPts = {}; chartKind = ""; fillK = 0; fillOn = false; setMol(true); draw(); drawMO(); setChart("conv"); X.result(null); },
    onParam(k) {
      if (k === "mol") { setMol(); drawMO(); return; }
      if (k === "wl" || k === "pw") { if (!run) { relax(U, 3000); measure(); if (dip) calcDip(); draw(); } return; }
      if (k === "mlp") { if (dip) { calcDip(); draw(); } return; }
      if (k === "sty") { draw(); return; }
      if (k === "dia") { fillK = 0; fillOn = false; drawMO(); }
    },
    onAction(k) {
      if (k === "opt") { seed = (seed * 1664525 + 1013904223) >>> 0; randStart(rng(seed), U); const st = { eta: 0.02, E: energy(U) }; E0 = st.E || 1; conv = [[0, 1]]; run = { st, it: 0 }; dip = null; setChart("conv"); return; }
      if (k === "dip") { if (run) { X.note("Эхлээд оновчлол дуусгана уу"); return; } calcDip(); draw(); const e = mol[8], c = dip.mu;
        X.row([mol[0], `Диполь (μ_холбоо = ${nf(dip.mb, 2)} D, Δχ = ${nf(dip.dchi, 2)}, μ_LP = ${nf(+P.mlp, 2)} D)`, `${nf(c, 2)} D`, `${e} D`, `Δ = ${nf(c - e, 2)} D`]); X.step(4);
        X.result(`<b>${mol[0]}:</b> холбооны ионы хувь ${nf(dip.ion * 100, 1)} %, нэг холбооны момент ${nf(Math.abs(dip.mb), 2)} D; вектор нийлбэр <b>${nf(c, 2)} D</b> (туршлага ${e} D). ${mol[4] ? (Math.abs(c - e) < 0.15 ? "Хос электроны моментыг тооцсоноор туршлагын утга гарлаа." : "Хос электрон μ_LP-г өөрчилж харьцуулаарай: NH₃-т хос электрон холбооны моменттой нэмэгдэж, NF₃-т эсрэг чиглэлтэй тул бараг устгана.") : c < 0.05 ? "Тэгш хэмтэй хэлбэрт холбооны моментууд бие биеэ устгадаг — туйлгүй молекул." : ""}`); return; }
      if (k === "chk") { quiz.n++; const ok = P.hyb === mol[11]; if (ok) quiz.ok++; X.step(3);
        X.row([mol[0], "Гибридчлийн таамаг", HYB[P.hyb] || "—", HYB[mol[11]], ok ? "зөв" : "буруу"]); X.note(ok ? `Зөв: ${nD} домэйн → ${HYB[mol[11]]}` : `Буруу: ${nD} домэйн (${nB} холбоо + ${nD - nB} хос) → ${HYB[mol[11]]}`, !ok); return; }
      if (k === "mo") { fillK = 0; fillOn = true; fillT = 0; drawMO(); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (P.spin) mg.rotation.y += dt * 0.35;
      if (run) { for (let i = 0; i < 3 && run; i++) { run.it++; const cvd = stepOpt(U, run.st); if (run.it % 2 === 0) conv.push([run.it, run.st.E / E0]); if (cvd || run.it >= 1500) finishRun(); }
        if (run) { if (conv.length > 600) conv.splice(0, conv.length - 600); draw(); if (run.it % 6 === 0) X.plotSet(0, conv); } }
      if (fillOn) { fillT += dt; const Lv = moLv(P.dia); if (fillT > 0.22) { fillT = 0; fillK++; drawMO();
        if (fillK >= Lv.ne) { fillOn = false; const st = moStat(P.dia, Lv.ne), D = DIA[P.dia];
          X.row([D[0], "MO диаграмм (Ауфбау, Хунд)", `эрэмбэ ${nf(st.bo, 1)}, хосгүй ${st.un}`, D[3] ? `r = ${D[3]} Å, D₀ = ${D[4]} кЖ/моль` : "тогтвортой холбоогүй", st.un ? "парамагнит" : "диамагнит"]); X.step(5);
          if (D[3]) boPts[P.dia] = [st.bo, D[3]]; setChart("mo");
          X.result(`<b>${D[0]}:</b> N<sub>b</sub> = ${st.nb}, N<sub>a</sub> = ${st.na} → холбооны эрэмбэ <b>${nf(st.bo, 1)}</b>; ${st.un} хосгүй электрон → <b>${st.un ? "парамагнит" : "диамагнит"}</b>. ${P.dia === "O2" ? "Льюисийн бүтэц O=O диамагнит гэж буруу таамагладаг; MO онол O₂-ийн парамагнит шинжийг (шингэн O₂ соронзонд татагдана) тайлбарлана." : D[3] ? "Хэд хэдэн молекул бөглөж эрэмбэ–уртын урвуу хамаарлыг графикаас харна уу." : "Холбооны эрэмбэ 0 — молекул тогтворгүй."}`); } } }
    },
    read() {
      const st = moStat(P.dia, moLv(P.dia).ne);
      return [["Молекул / AXE", `${mol[0]} · ${mol[9]}`], ["Домэйн: холбоо + хос", `${nB} + ${nD - nB}`], ["Хэлбэр", mol[10]], ["Тооцсон өнцөг", angStr()], ["Туршлагын өнцөг", mol[7].join(" / "), "°"],
        ["Түлхэлтийн энерги E", nf(run ? run.st.E : Ecur, 4)], ["μ тооцоо / туршлага", `${dip ? nf(dip.mu, 2) : "—"} / ${mol[8]}`, "D"], [`MO ${DIA[P.dia][0]}: эрэмбэ`, `${nf(st.bo, 1)} (${st.un ? "пара" : "диа"}магнит)`], ["Гибридчил: зөв / нийт", `${quiz.ok} / ${quiz.n}`]];
    },
    busy: () => !!run || fillOn,
    snap: () => ({ seed, U: Array.from(U.slice(0, nD * 3), (v) => +v.toFixed(5)), dip: !!dip, fk: fillK, q: [quiz.ok, quiz.n] }),
    load(s) {
      if (!s) return; seed = (+s.seed >>> 0) || seed;
      if (Array.isArray(s.U) && s.U.length === nD * 3 && s.U.every((v) => Number.isFinite(+v))) { run = null; for (let k = 0; k < nD * 3; k++) U[k] = +s.U[k]; norm(U); measure(); }
      if (s.dip) calcDip(); else dip = null;
      if (Array.isArray(s.q)) quiz = { ok: clamp(s.q[0] | 0, 0, 999), n: clamp(s.q[1] | 0, 0, 999) };
      const fk = clamp(+s.fk | 0, 0, 30); if (fk !== fillK) { fillK = fk; fillOn = false; } draw(); drawMO();
    },
    dispose() { run = null; },
  };
  return I;
};

/* ======================= cryst — нанокристаллографи: нано ширхэгийн бүрхүүл, координац, фасет, дефект ======================= */
M.cryst = (X) => {
  const P = X.p, low = isLow(), KMAX = low ? 5 : 7, NMAX = 2600, KB = 8.617e-5;
  // тор, a (Å), c (Å), E_v (эВ), T_m (K), E_coh (эВ/атом), G (ГПа), ν, τ_f (МПа, торны эсэргүүцэл — сургалтын), өнгө
  const EL = {
    Au: ["fcc", 4.078, 0, 0.93, 1337, 3.81, 27, 0.44, 30, "#f5c542"], Ag: ["fcc", 4.086, 0, 1.11, 1235, 2.95, 30, 0.37, 35, "#d4d9e1"], Cu: ["fcc", 3.615, 0, 1.28, 1358, 3.49, 48, 0.34, 62, "#d97745"],
    Pt: ["fcc", 3.924, 0, 1.35, 2041, 5.84, 61, 0.38, 80, "#b8c2cf"], Ni: ["fcc", 3.524, 0, 1.79, 1728, 4.44, 76, 0.31, 156, "#a3a3a3"], Al: ["fcc", 4.050, 0, 0.67, 933, 3.39, 26, 0.35, 50, "#e5e7eb"],
    Fe: ["bcc", 2.866, 0, 1.60, 1811, 4.28, 82, 0.29, 99, "#78716c"], W: ["bcc", 3.165, 0, 3.60, 3695, 8.90, 161, 0.28, 300, "#64748b"], Mo: ["bcc", 3.147, 0, 3.00, 2896, 6.82, 126, 0.31, 250, "#94a3b8"],
    Ti: ["hcp", 2.951, 4.686, 1.55, 1941, 4.85, 44, 0.32, 120, "#a1a1aa"], Mg: ["hcp", 3.209, 5.211, 0.79, 923, 1.51, 17, 0.29, 15, "#e7e5e4"], Zn: ["hcp", 2.665, 4.947, 0.54, 693, 1.35, 43, 0.25, 30, "#bfdbfe"],
  };
  const SHN = { co: "кубоктаэдр", ico: "Маккейн икосаэдр", oct: "октаэдр {111}", cube: "куб {100}", sph: "бөмбөрцөг огтлол" };
  const CNC = ["#7f1d1d", "#7f1d1d", "#991b1b", "#b91c1c", "#dc2626", "#ef4444", "#f97316", "#fb923c", "#facc15", "#22c55e", "#14b8a6", "#06b6d4", "#475569"];
  const Q0 = new Float64Array(NMAX * 3), Q = new Float64Array(NMAX * 3), CN = new Uint8Array(NMAX), VAC = new Uint8Array(NMAX), FAC = new Uint8Array(NMAX), CORE = new Uint8Array(NMAX), PH = new Float32Array(NMAX), GR = new Float32Array(NMAX);
  let E = EL.Au, lt = "fcc", a = 4.078, cA = 0, dnn = 2.88, CNB = 12, N = 0, Nact = 0, surf = 0, qmax = 1, u = 0.4, dNm = 1, shape = "co", note = "", seed = 1, vs = 0, vT = 0, nVac = 0;
  let fac = null, dis = null, growT = 1, kCur = 1;
  const C = [-1.4, 3.0, 0.2];

  /* ---- 3D ---- */
  X.add(X.cyl(1.25, 1.45, 0.35, "#334155", { m: 0.6, r: 0.3 }), C[0], 0, C[2]);
  const post = X.cyl(0.09, 0.09, 1.0, "#94a3b8", { m: 0.8, r: 0.25 }); X.add(post, C[0], 0.35, C[2]);
  const ringM = basic(X, "#a5b4fc", { op: 0.35, add: true, side: true }), halo = new T.Mesh(new T.RingGeometry(1.0, 1.06, 64), ringM); halo.rotation.x = -Math.PI / 2; X.add(halo, C[0], 1.36, C[2]);
  const cg = new T.Group(); X.add(cg, C[0], C[1], C[2]);
  const atomIM = imesh(X, new T.SphereGeometry(0.5, low ? 10 : 14, low ? 7 : 10), new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, metalness: 0.35 }), NMAX, cg); tint(atomIM, NMAX, "#ffffff", X); atomIM.castShadow = true;
  const planeM = new T.MeshBasicMaterial({ color: X.col("#e879f9"), transparent: true, opacity: 0.22, side: T.DoubleSide, depthWrite: false, toneMapped: false });
  const plane = new T.Mesh(new T.PlaneGeometry(1, 1), planeM); plane.visible = false; cg.add(plane);
  const dline = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 10), basic(X, "#f0abfc")); dline.visible = false; cg.add(dline);
  // нэгж үүр
  const ucG = new T.Group(); X.add(ucG, 3.3, 2.3, 1.0);
  const ucIM = imesh(X, new T.SphereGeometry(1, 16, 12), new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, metalness: 0.3 }), 17, ucG); tint(ucIM, 17, "#ffffff", X);
  const ucL = segs(X, 24, { parent: ucG });
  const mon1 = mon(X, 4.6, -1.6, -0.3, 4.6, 2.8);
  X.label("Нано ширхэгийн загвар (атомын түвшин)", [C[0], 0.6, C[2] + 1.6]);

  /* ---- бүтэц үүсгэх ---- */
  function mackay(K, out) {
    const ph = (1 + Math.sqrt(5)) / 2, V = [];
    for (const [p, q] of [[1, ph], [-1, ph], [1, -ph], [-1, -ph]]) V.push([0, p, q], [p, q, 0], [q, 0, p]);
    const F = []; const d2 = (A, B) => (A[0] - B[0]) ** 2 + (A[1] - B[1]) ** 2 + (A[2] - B[2]) ** 2;
    for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) for (let k = j + 1; k < 12; k++) if (Math.abs(d2(V[i], V[j]) - 4) < 0.01 && Math.abs(d2(V[j], V[k]) - 4) < 0.01 && Math.abs(d2(V[i], V[k]) - 4) < 0.01) F.push([V[i], V[j], V[k]]);
    const seen = new Set(["0,0,0"]); out.push(0, 0, 0);
    for (let s = 1; s <= K; s++) for (const [A, B, Cc] of F) for (let i = 0; i <= s; i++) for (let j = 0; j <= s - i; j++) {
      const l = s - i - j, x = (A[0] * l + B[0] * i + Cc[0] * j) / 2, y = (A[1] * l + B[1] * i + Cc[1] * j) / 2, z = (A[2] * l + B[2] * i + Cc[2] * j) / 2, key = `${Math.round(x * 1e3)},${Math.round(y * 1e3)},${Math.round(z * 1e3)}`;
      if (!seen.has(key)) { seen.add(key); out.push(x, y, z); }
    }
  }
  const hexIn = (x, y, R) => { const h = R * Math.sqrt(3) / 2 + 0.01; return Math.abs(y) <= h && Math.abs(x * 0.8660254 + y * 0.5) <= h && Math.abs(-x * 0.8660254 + y * 0.5) <= h; };
  function gen() {
    E = EL[has(EL, P.el) ? P.el : "Au"]; lt = E[0]; a = E[1]; cA = E[2]; kCur = clamp(+P.k | 0, 1, KMAX); shape = has(SHN, P.shape) ? P.shape : "co"; note = "";
    cE = X.col(E[9]); dnn = lt === "fcc" ? a / Math.SQRT2 : lt === "bcc" ? a * Math.sqrt(3) / 2 : Math.min(a, Math.sqrt(a * a / 3 + cA * cA / 4)); CNB = lt === "bcc" ? 8 : 12;
    if (shape === "ico" && lt !== "fcc") { shape = "sph"; note = "Маккейн икосаэдр нь FCC металлын кластер — энд бөмбөрцөг огтлол"; }
    const k = kCur, out = [];
    if (shape === "ico") mackay(k, out);
    else if (lt !== "hcp") {
      const Mg = 2 * k + 2, h = a / 2 / dnn;
      for (let i = -Mg; i <= Mg; i++) for (let j = -Mg; j <= Mg; j++) for (let l = -Mg; l <= Mg; l++) {
        if (lt === "fcc" ? (i + j + l) & 1 : !((i & 1) === (j & 1) && (j & 1) === (l & 1))) continue;
        const ai = Math.abs(i), aj = Math.abs(j), al = Math.abs(l), mx = Math.max(ai, aj, al), sm = ai + aj + al; let ok;
        if (shape === "co") ok = lt === "fcc" ? sm <= 2 * k && mx <= k : ai + aj <= 2 * k && aj + al <= 2 * k && ai + al <= 2 * k;
        else if (shape === "oct") ok = sm <= 2 * k; else if (shape === "cube") ok = mx <= k;
        else ok = (i * i + j * j + l * l) * h * h <= (k + 0.15) ** 2;
        if (ok) out.push(i * h, j * h, l * h);
      }
    } else {
      const Mg = 2 * k + 2, hz = cA / 2;
      for (let w = -Mg; w <= Mg; w++) for (let v = -Mg; v <= Mg; v++) for (let q = -Mg; q <= Mg; q++) {
        const B = w & 1, x = (q + v / 2 + (B ? 0.5 : 0)) * a, y = (v * 0.8660254 + (B ? 0.2886751 : 0)) * a, z = w * hz; let ok;
        if (shape === "co") ok = Math.abs(w) <= k && hexIn(x, y, k * a); else if (shape === "cube") ok = Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) <= k * dnn + 0.01;
        else if (shape === "oct") ok = Math.abs(x) + Math.abs(y) + Math.abs(z) <= 1.5 * k * dnn + 0.01; else ok = x * x + y * y + z * z <= ((k + 0.15) * dnn) ** 2;
        if (ok) out.push(x / dnn, y / dnn, z / dnn);
      }
      if (shape === "co") note = "HCP: зургаан өнцөгт призм (13 атомтай антикубоктаэдроос эхэлнэ)";
    }
    N = Math.min(NMAX, out.length / 3); let cx = 0, cy = 0, cz = 0; for (let i = 0; i < N; i++) { cx += out[i * 3]; cy += out[i * 3 + 1]; cz += out[i * 3 + 2]; } cx /= N; cy /= N; cz /= N;
    qmax = 0; for (let i = 0; i < N; i++) { Q0[i * 3] = out[i * 3] - cx; Q0[i * 3 + 1] = out[i * 3 + 1] - cy; Q0[i * 3 + 2] = out[i * 3 + 2] - cz; qmax = Math.max(qmax, Math.hypot(Q0[i * 3], Q0[i * 3 + 1], Q0[i * 3 + 2])); }
    Q.set(Q0.subarray(0, N * 3)); VAC.fill(0); FAC.fill(0); CORE.fill(0); fac = null; dis = null; nVac = 0; vT = 0;
    u = Math.min(0.42, 1.75 / (qmax + 0.5)); dNm = (2 * qmax + 1) * dnn / 10;
    const r = rng(seed ^ 0x77); for (let i = 0; i < N; i++) PH[i] = r() * TAU;
    coord(); colorize(); place();
  }
  function coord() {
    const rc = lt === "bcc" ? 1.08 : 1.15, rc2 = rc * rc, cell = new Map(), key = (x, y, z) => ((x + 200) * 400 + (y + 200)) * 400 + (z + 200);
    for (let i = 0; i < N; i++) { if (VAC[i]) continue; const kk = key(Math.floor(Q[i * 3] / rc), Math.floor(Q[i * 3 + 1] / rc), Math.floor(Q[i * 3 + 2] / rc)); let b = cell.get(kk); if (!b) cell.set(kk, (b = [])); b.push(i); }
    surf = 0; Nact = 0;
    for (let i = 0; i < N; i++) {
      CN[i] = 0; if (VAC[i]) continue; Nact++; const x = Q[i * 3], y = Q[i * 3 + 1], z = Q[i * 3 + 2], kx = Math.floor(x / rc), ky = Math.floor(y / rc), kz = Math.floor(z / rc); let c = 0;
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) { const b = cell.get(key(kx + dx, ky + dy, kz + dz)); if (!b) continue; for (const j of b) { if (j === i) continue; const ex = Q[j * 3] - x, ey = Q[j * 3 + 1] - y, ez = Q[j * 3 + 2] - z; if (ex * ex + ey * ey + ez * ez <= rc2) c++; } }
      CN[i] = c; if (c < CNB) surf++;
    }
  }
  const CNCc = CNC.map((h) => X.col(h)), cF = X.col("#f0abfc"), cC = X.col("#fde047"); let cE = X.col("#f5c542");
  function colorize() {
    const byCN = P.col !== "el";
    for (let i = 0; i < N; i++) atomIM.setColorAt(i, CORE[i] ? cC : FAC[i] ? cF : byCN ? CNCc[CN[i] >= CNB ? 12 : clamp(Math.round(CN[i] * 12 / CNB), 0, 11)] : cE);
    if (atomIM.instanceColor) atomIM.instanceColor.needsUpdate = true;
  }
  let vibA = 0;
  function place(t = 0) {
    const cut = !!P.cut, r = 0.5 * u * 0.97 / 0.5;
    for (let i = 0; i < N; i++) {
      if (VAC[i] || (cut && Q[i * 3 + 2] > 0.05)) { hide(atomIM, i); continue; }
      let x = Q[i * 3], y = Q[i * 3 + 1], z = Q[i * 3 + 2]; if (vibA > 0) { const p = PH[i]; x += vibA * Math.sin(t * 9 + p); y += vibA * Math.sin(t * 11 + p * 1.7); z += vibA * Math.sin(t * 13 + p * 2.3); }
      put(atomIM, i, x * u, y * u, z * u, r * 0.5 * (GR[i] < 1 ? GR[i] : 1) * 2);
    }
    for (let i = N; i < NMAX; i++) hide(atomIM, i);
    atomIM.count = NMAX; done(atomIM);
  }
  const Tm = () => E[4] * Math.max(0.2, 1 - 0.8 / dNm);
  /* ---- фасет ---- */
  function nrm() {
    if (lt === "hcp") { const m = { 111: [0, 0, 1], 100: [0, 1, 0], 110: [1, 0, 0], 210: [0, 1 / (a * 0.8660254), 1 / cA] }[P.hkl] || [0, 0, 1]; const l = Math.hypot(...m); return m.map((v) => v / l); }
    const h = +P.hkl[0], k = +P.hkl[1], l = +P.hkl[2], s = Math.hypot(h, k, l) || 1; return [h / s, k / s, l / s];
  }
  const hklName = () => (lt === "hcp" ? { 111: "(0001) базал", 100: "{10-10} призм I", 110: "{11-20} призм II", 210: "{10-11} пирамид" }[P.hkl] : `(${P.hkl})`);
  function nnVecs() {
    const V = [];
    if (lt === "fcc") { for (const [p, q] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) V.push([p, q, 0], [p, 0, q], [0, p, q]); return V.map((v) => v.map((x) => x / Math.SQRT2)); }
    if (lt === "bcc") { for (const p of [1, -1]) for (const q of [1, -1]) for (const r of [1, -1]) V.push([p / Math.sqrt(3), q / Math.sqrt(3), r / Math.sqrt(3)]); return V; }
    for (let i = 0; i < 6; i++) V.push([Math.cos(i * Math.PI / 3) * a / dnn, Math.sin(i * Math.PI / 3) * a / dnn, 0]);
    for (const s of [1, -1]) for (const [x, y] of [[0.5, 0.2886751], [-0.5, 0.2886751], [0, -0.5773503]]) V.push([x * a / dnn, y * a / dnn, s * cA / 2 / dnn]); return V;
  }
  function facet() {
    const n = nrm(); let mx = -1e9; for (let i = 0; i < N; i++) if (!VAC[i]) mx = Math.max(mx, n[0] * Q[i * 3] + n[1] * Q[i * 3 + 1] + n[2] * Q[i * 3 + 2]);
    FAC.fill(0); let nF = 0, cnS = 0; for (let i = 0; i < N; i++) if (!VAC[i] && n[0] * Q[i * 3] + n[1] * Q[i * 3 + 1] + n[2] * Q[i * 3 + 2] >= mx - 0.15 && CN[i] < CNB) { FAC[i] = 1; nF++; cnS += CN[i]; }
    const zb = nnVecs().filter((v) => v[0] * n[0] + v[1] * n[1] + v[2] * n[2] > 1e-6).length;
    let sig; const S = lt !== "hcp" ? (+P.hkl[0]) ** 2 + (+P.hkl[1]) ** 2 + (+P.hkl[2]) ** 2 : 0, odd = [...P.hkl].every((c) => +c % 2 === 1), even = [...P.hkl].reduce((s, c) => s + +c, 0) % 2 === 0;
    if (lt === "fcc") sig = 4 / a ** 3 * (odd ? a / Math.sqrt(S) : a / (2 * Math.sqrt(S)));
    else if (lt === "bcc") sig = 2 / a ** 3 * (even ? a / Math.sqrt(S) : a / (2 * Math.sqrt(S)));
    else { const nv = 4 / (Math.sqrt(3) * a * a * cA); sig = P.hkl === "111" ? 2 / (Math.sqrt(3) * a * a) : P.hkl === "100" ? 1 / (a * cA) : P.hkl === "110" ? nv * a / 2 : nv * dnn * 0.75; }
    const gam = zb * E[5] / CNB * sig * 16.0218;
    fac = { n, mx, nF, cn: nF ? cnS / nF : 0, zb, sig, gam, name: hklName() };
    const L = (2 * qmax + 1) * u; plane.visible = true; plane.scale.set(L, L, 1); _v.set(n[0], n[1], n[2]); plane.quaternion.setFromUnitVectors(ZV, _v); plane.position.set(n[0] * (mx + 0.55) * u, n[1] * (mx + 0.55) * u, n[2] * (mx + 0.55) * u);
    colorize(); return fac;
  }
  /* ---- вакансы ---- */
  function vacancies() {
    const r = rng(vs), kT = KB * vT; nVac = 0; VAC.fill(0); if (vT <= 0) return;
    for (let i = 0; i < N; i++) { const p = Math.min(0.5, Math.exp(1.5) * Math.exp(-E[3] * CN[i] / CNB / kT)); if (r() < p) { VAC[i] = 1; nVac++; } }
  }
  /* ---- дислокац (Вольтерра, изотроп) ---- */
  const DF = { fcc: [[1, 1, 1], [1, -1, 0]], bcc: [[1, 1, 0], [1, -1, 1]], hcp: [[0, 0, 1], [1, 0, 0]] };
  function dislFrame() { const [nn, bb] = DF[lt], ln = Math.hypot(...nn), lb = Math.hypot(...bb), n = nn.map((v) => v / ln), b = bb.map((v) => v / lb), hp = lt === "fcc" ? Math.sqrt(2 / 3) : lt === "bcc" ? 2 / Math.sqrt(6) : cA / 2 / dnn; return { n, b, hp, xi: [n[1] * b[2] - n[2] * b[1], n[2] * b[0] - n[0] * b[2], n[0] * b[1] - n[1] * b[0]] }; }
  function applyDisl() {
    if (!dis) { Q.set(Q0.subarray(0, N * 3)); CORE.fill(0); return; }
    const { n, b, hp } = dis.f, nu = E[7], c0 = n[0] * hp / 2 + b[0] * dis.s, c1 = n[1] * hp / 2 + b[1] * dis.s, c2 = n[2] * hp / 2 + b[2] * dis.s, rc2 = c0 * c0 + c1 * c1 + c2 * c2 + 1, k1 = (1 - 2 * nu) / (4 * (1 - nu)), k2 = 1 / (4 * (1 - nu));
    for (let i = 0; i < N; i++) {
      const rx = Q0[i * 3] - c0, ry = Q0[i * 3 + 1] - c1, rz = Q0[i * 3 + 2] - c2, x = rx * b[0] + ry * b[1] + rz * b[2], y = rx * n[0] + ry * n[1] + rz * n[2], r2 = Math.max(x * x + y * y, 0.09);
      const ux = (Math.atan2(y, x) + x * y * 2 * k2 / r2) / TAU, uy = -(k1 * Math.log(r2 / rc2) + (x * x - y * y) * k2 / r2) / TAU;
      Q[i * 3] = Q0[i * 3] + ux * b[0] + uy * n[0]; Q[i * 3 + 1] = Q0[i * 3 + 1] + ux * b[1] + uy * n[1]; Q[i * 3 + 2] = Q0[i * 3 + 2] + ux * b[2] + uy * n[2];
      CORE[i] = r2 < 1.7 ? 1 : 0;
    }
    const L = (2 * qmax + 2) * u, cx = c0 * u, cy = c1 * u, cz = c2 * u, xi = dis.f.xi; dline.visible = Math.abs(dis.s) < qmax + 0.5;
    _v.set(xi[0], xi[1], xi[2]); dline.quaternion.setFromUnitVectors(UPV, _v); dline.scale.set(0.035, L, 0.035); dline.position.set(cx, cy, cz);
  }
  const Lam = () => E[6] * dnn * 100 / (4 * Math.PI * (1 - E[7]) * E[8]);
  const tauIm = () => E[6] * dnn * 100 / (4 * Math.PI * (1 - E[7]) * Math.max(0.2, dNm / 2));
  /* ---- нэгж үүр ---- */
  function unitCell() {
    ucG.visible = !!P.cell; if (!P.cell) return; ucL.clear(); const s = 1.5, ce = X.col("#94a3b8"), pts = [];
    if (lt !== "hcp") {
      for (const x of [0, 1]) for (const y of [0, 1]) for (const z of [0, 1]) pts.push([x, y, z]);
      if (lt === "fcc") pts.push([0.5, 0.5, 0], [0.5, 0.5, 1], [0.5, 0, 0.5], [0.5, 1, 0.5], [0, 0.5, 0.5], [1, 0.5, 0.5]); else pts.push([0.5, 0.5, 0.5]);
      for (const [p, q] of [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]]) ucL.add((pts[p][0] - 0.5) * s, pts[p][1] * s, (pts[p][2] - 0.5) * s, (pts[q][0] - 0.5) * s, pts[q][1] * s, (pts[q][2] - 0.5) * s, ce);
      pts.forEach((p, i) => put(ucIM, i, (p[0] - 0.5) * s, p[1] * s, (p[2] - 0.5) * s, lt === "fcc" ? 0.19 : 0.22));
    } else {
      const R = 0.8, H = R * cA / a, hex = []; for (let i = 0; i < 6; i++) hex.push([R * Math.cos(i * Math.PI / 3), R * Math.sin(i * Math.PI / 3)]);
      for (const y of [0, H]) { hex.forEach(([x, z]) => pts.push([x, y, z])); pts.push([0, y, 0]); }
      for (const [x, z] of [[0.5, 0.2886751], [-0.5, 0.2886751], [0, -0.5773503]]) pts.push([x * R, H / 2, z * R]);
      for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; ucL.add(hex[i][0], 0, hex[i][1], hex[j][0], 0, hex[j][1], ce); ucL.add(hex[i][0], H, hex[i][1], hex[j][0], H, hex[j][1], ce); ucL.add(hex[i][0], 0, hex[i][1], hex[i][0], H, hex[i][1], ce); }
      pts.forEach((p, i) => put(ucIM, i, p[0], p[1], p[2], 0.17));
    }
    for (let i = pts.length; i < 17; i++) hide(ucIM, i); tint(ucIM, 17, E[9], X); ucL.done(); done(ucIM);
  }
  const APF = () => (lt === "fcc" ? 0.7405 : lt === "bcc" ? 0.6802 : 2 * Math.PI * a / (3 * Math.sqrt(3) * cA));
  /* ---- дэлгэц ба график ---- */
  function drawMon() {
    const c = mon1.ctx, W = mon1.W, H = mon1.H; c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
    txt(c, `${P.el} (${lt.toUpperCase()}) · ${SHN[shape]} · k = ${kCur}`, 24, 30, { f: F(26), c: "#f8fafc" });
    const hist = new Array(13).fill(0); for (let i = 0; i < N; i++) if (!VAC[i]) hist[Math.min(12, CN[i])]++; const hm = Math.max(1, ...hist), bx = 40, by = H - 70, bw = 36, bh = H - 190;
    txt(c, "Координацын тооны гистограмм", bx, 76, { f: F(19, 600), c: "#94a3b8" });
    for (let k = 3; k <= 12; k++) { const h = hist[k] / hm * bh, x = bx + (k - 3) * (bw + 8); c.fillStyle = k >= CNB ? CNC[12] : CNC[clamp(Math.round(k * 12 / CNB), 0, 11)]; c.fillRect(x, by - h, bw, h); txt(c, String(k), x + bw / 2, by + 18, { f: F(18), a: "center", c: "#cbd5e1" }); if (hist[k]) txt(c, String(hist[k]), x + bw / 2, by - h - 14, { f: F(17), a: "center", c: "#e2e8f0" }); }
    const sx = 520, L = [["Атомын тоо N", Nact], ["Гадаргуун атом N_s (CN < " + CNB + ")", surf], ["Гадаргуун хувь (дисперс)", nf(surf / Math.max(1, Nact) * 100, 1) + " %"], ["Диаметр d", nf(dNm, 2) + " нм"],
      ["T_m(d) (Павлов, β = 0.8 нм)", nf(Tm(), 0) + " K"], ["Вакансы (T = " + (vT || "—") + " K)", nVac], ["Λ (дислокацгүй хэмжээ)", nf(Lam(), 0) + " нм"]];
    if (fac) L.push(["Фасет " + fac.name, `${fac.nF} атом, CN ${nf(fac.cn, 1)}, γ ${nf(fac.gam, 2)} Ж/м²`]);
    L.forEach(([k, v], i) => { txt(c, k, sx, 80 + i * 44, { f: F(17, 600), c: "#94a3b8" }); txt(c, String(v), W - 24, 80 + i * 44, { f: F(19, 800), a: "right", c: "#f8fafc" }); });
    if (note) txt(c, note, 24, H - 22, { f: F(17, 600), c: "#fbbf24" });
    mon1.refresh();
  }
  let meas = [];
  function setChart() {
    const th = []; for (let k = 1; k <= 12; k++) { const n = (10 * k ** 3 + 15 * k * k + 11 * k + 3) / 3, ns = 10 * k * k + 2; th.push([(2 * k + 1) * dnn / 10, ns / n * 100]); }
    X.plotSet(0, meas); X.plotSet(1, th);
  }
  function rebuild() { gen(); unitCell(); drawMon(); setChart(); }

  const I = {
    title: "Нанокристаллографи: нано ширхэгийн бүрхүүл, координацын тоо, фасет ба гадаргуун энерги, дефект",
    goal: "FCC/BCC/HCP металлын нано ширхэгийг бүрхүүлээр угсарч <b>магик тоо</b> (13, 55, 147, 309…) ба <b>гадаргуун атомын хувь</b>-ийг хөршийн хайлтаар тоолох; атом бүрийн <b>координацын тоо</b>-гоор орой, ирмэг, (100), (111) фасетыг ялгах; <b>(hkl)</b> фасетын тасарсан холбооноос гадаргуун энергийг тооцох; нэгж үүрийн савлалтын коэффициентыг харьцуулах; <b>вакансы</b>-ын тэнцвэрийн концентрацыг температур ба CN-ээр, хайлах температурын хэмжээний хамаарлыг үнэлэх; <b>ирмэгийн дислокац</b>-ыг оруулж дүрсийн хүчээр гадагшлахыг харах.",
    kit: ["Атомын түвшний нано ширхэгийн загвар (≤ 2600 атом)", "Нэгж үүрийн загвар (FCC, BCC, HCP)", "Координацын шинжилгээний программ (хөршийн хайлт, r_c = 1.15 d_nn)", "Металлын торны тогтмол, E_v, E_coh, G-ийн хүснэгт", "Ажлын станц: CN гистограмм"],
    theory: "<p><b>Магик тоо:</b> кубоктаэдр ба Маккейн икосаэдрийн k бүрхүүлтэй кластерт N = (10k³ + 15k² + 11k + 3)/3, гадаргуу N<sub>s</sub> = 10k² + 2 (13, 55, 147, 309, 561, 923, 1415). Диаметр d ≈ (2k + 1)·d<sub>nn</sub>; дисперс D = N<sub>s</sub>/N ≈ 6v<sub>ат</sub>/(a<sub>ат</sub>d) — 2 нм Au ширхэгийн атомын ~50 % нь гадаргуу дээр байна (катализ).</p>" +
      "<p><b>Нэгж үүр:</b> FCC: 4 атом, CN 12, APF 0.7405, d<sub>nn</sub> = a/√2; BCC: 2 атом, CN 8, APF 0.6802, d<sub>nn</sub> = a√3/2; HCP: CN 12, APF = 2πa/(3√3c) (идеал c/a = 1.633-д 0.7405). Гадаргуун атомын CN: FCC орой 5–6, ирмэг 7, (100) — 8, (111) — 9.</p>" +
      "<p><b>Гадаргуун энерги (тасарсан холбооны загвар):</b> γ<sub>hkl</sub> = Z<sub>br</sub>·(E<sub>coh</sub>/Z)·σ<sub>hkl</sub>, σ — хавтгайн атомын нягт. FCC: Z<sub>br</sub>(111) = 3, (100) = 4, (110) = 5 → γ<sub>100</sub>/γ<sub>111</sub> = 2/√3; энэ загвар туршлагаас ~30 % их утга өгнө. Вульфын хэлбэр нь бага γ-тай фасетаар хүрээлэгдэнэ.</p>" +
      "<p><b>Вакансы:</b> c<sub>v</sub> = exp(S<sub>v</sub>/k)·exp(−E<sub>v</sub>/kT), S<sub>v</sub> ≈ 1.5k; гадаргуун атомд E<sub>v</sub>·CN/Z (сургалтын загвар) тул нано ширхэгт вакансы гадаргуу дээр төвлөрнө. <b>Хайлах температур</b> (Павлов, Буффат–Борел): T<sub>m</sub>(d) = T<sub>m,b</sub>(1 − β/d), β ≈ 0.8 нм (Au, сургалтын утга).</p>" +
      "<p><b>Дислокац:</b> FCC: b = a/2⟨110⟩ {111} дээр; BCC: a/2⟨111⟩ {110}; HCP: a/3⟨11-20⟩ (0001). Ирмэгийн дислокацын шилжилт (Вольтерра): u<sub>x</sub> = b/2π[θ + xy/(2(1−ν)r²)], u<sub>y</sub> = −b/2π[(1−2ν)/(4(1−ν))·ln r² + (x² − y²)/(4(1−ν)r²)]. Чөлөөт гадаргуугаас δ зайд дүрсийн хүчний хүчдэл τ ≈ Gb/(4π(1−ν)δ); торны эсэргүүцэл τ<sub>f</sub>-ээс их бол дислокац гадагшилна → Λ = Gb/(4π(1−ν)τ<sub>f</sub>)-ээс жижиг ширхэг дислокацгүй (Грязнов, 1991; τ<sub>f</sub> — сургалтын утга).</p>",
    safety: "Металлын нано нунтаг (Al, Mg, Ti, Fe) агаарт пирофор — инертийн хийтэй бээлий хайрцагт хадгалж, оч, статик цахилгаанаас хамгаална; нано ширхэгийн аэрозолоос FFP3/N100 амьсгалын хамгаалалт, татах шүүгээ ашиглана; Ni, Co нунтаг харшил үүсгэгч — нитрил бээлий өмсөнө.",
    steps: ["Металл, хэлбэрийг сонгож k = 1…4 бүрхүүлээр кластер угсарна (магик тоо)", "«Координацын шинжилгээ»-гээр N, N_s, гадаргуун хувь, d-г хүснэгтэд бүртгэнэ", "Хэмжээ өсөхөд гадаргуун хувь буурахыг онолын муруйтай харьцуулна", "(hkl) фасетыг тодруулж CN ба гадаргуун энергийг тооцно", "Температурыг өсгөж вакансы үүсгэн CN-ээс хамаарлыг ажиглана", "Ирмэгийн дислокац оруулж нано ширхэгээс гадагшлахыг ажиглана", "Нэгж үүрийн APF, CN-ийг харьцуулж дүгнэнэ"],
    params: [
      { k: "el", n: "Металл", opts: Object.keys(EL).map((k) => [k, `${k} (${EL[k][0].toUpperCase()}, a = ${EL[k][1]} Å)`]), v: "Au" },
      { k: "shape", n: "Ширхэгийн хэлбэр", opts: Object.keys(SHN).map((k) => [k, SHN[k][0].toUpperCase() + SHN[k].slice(1)]), v: "co" },
      { k: "k", n: "Бүрхүүлийн тоо k", min: 1, max: KMAX, step: 1, v: 3 },
      { k: "hkl", n: "Фасетын (hkl)", opts: [["111", "(111) / HCP (0001)"], ["100", "(100) / HCP {10-10}"], ["110", "(110) / HCP {11-20}"], ["210", "(210) / HCP {10-11}"]], v: "111" },
      { k: "T", n: "Температур T", u: "K", min: 300, max: 1800, step: 25, v: 900 },
      { k: "col", n: "Өнгө", opts: [["cn", "Координацын тоогоор"], ["el", "Элементийн өнгө"]], v: "cn" },
      { k: "cut", n: "Огтлол (урд хагасыг нуух)", bool: true, v: false },
      { k: "vib", n: "Дулааны хэлбэлзэл (Линдеман)", bool: true, v: false },
      { k: "cell", n: "Нэгж үүрийг харуулах", bool: true, v: true },
    ],
    actions: [{ k: "anal", n: "Координацын шинжилгээ", pri: true, icon: "search" }, { k: "grow", n: "Бүрхүүл нэмэх (k + 1)", icon: "plus" }, { k: "fac", n: "Фасет ба гадаргуун энерги", icon: "eye" },
      { k: "vac", n: "Вакансы үүсгэх (T)", icon: "fire" }, { k: "disl", n: "Ирмэгийн дислокац оруулах", icon: "zap" }],
    chart: { x: "Диаметр d, нм", y: "Гадаргуун атомын хувь, %", type: "both", series: [{ n: "Хэмжсэн (кластер)", c: "#e11d48" }, { n: "Онол: кубоктаэдр N_s/N", c: "#2563eb" }] },
    cols: ["Металл", "Хэлбэр", "k", "N", "N_s", "Гадаргуу, %", "d, нм", "Тэмдэглэл"],
    view: { pos: [0.8, 5.0, 11.2], target: [0.6, 2.6, 0] },
    reset() { seed = newSeed(); vs = seed ^ 0x3c3c; meas = []; growT = 1; GR.fill(1); vibA = 0; rebuild(); X.result(null); },
    onParam(k) {
      if (k === "el" || k === "shape" || k === "k") { GR.fill(1); rebuild(); return; }
      if (k === "col") { colorize(); return; }
      if (k === "cut") { place(); return; }
      if (k === "hkl") { if (fac) { facet(); drawMon(); } return; }
      if (k === "cell") { unitCell(); return; }
      if (k === "vib" && !P.vib) { vibA = 0; place(); }
      if (k === "T") drawMon();
    },
    onAction(k) {
      if (k === "anal") {
        const pc = surf / Math.max(1, Nact) * 100, magic = shape === "co" || shape === "ico" ? (10 * kCur ** 3 + 15 * kCur ** 2 + 11 * kCur + 3) / 3 : null, cnAvg = (() => { let s = 0; for (let i = 0; i < N; i++) if (!VAC[i]) s += CN[i]; return s / Math.max(1, Nact); })();
        X.row([`${P.el} (${lt.toUpperCase()})`, SHN[shape], kCur, Nact, surf, +pc.toFixed(1), +dNm.toFixed(2), `CN̄ = ${nf(cnAvg, 2)}${magic ? `, магик N(k) = ${magic}` : ""}${nVac ? `, ${nVac} вакансы` : ""}`]);
        meas = meas.filter((p) => Math.abs(p[0] - dNm) > 1e-3); meas.push([+dNm.toFixed(3), +pc.toFixed(2)]); meas.sort((p, q) => p[0] - q[0]); setChart(); X.step(1); if (meas.length >= 3) X.step(2);
        X.result(`<b>${P.el} ${SHN[shape]}, k = ${kCur}:</b> N = ${Nact}${magic ? ` (магик тоо ${magic})` : ""}, гадаргуун атом ${surf} → <b>${nf(pc, 1)} %</b>, d ≈ ${nf(dNm, 2)} нм, дундаж CN ${nf(cnAvg, 2)} (эзэлхүүнд ${CNB}). ${pc > 40 ? "Атомын бараг тал нь гадаргуу дээр — нано ширхэгийн катализын идэвх, хайлах температурын бууралтын шалтгаан." : "Хэмжээ өсөхөд гадаргуун хувь ~1/d хуулиар буурч эзэлхүүний шинж давамгайлна."}`); return;
      }
      if (k === "grow") { if (kCur >= KMAX) { X.note(`Хамгийн их бүрхүүл k = ${KMAX}${low ? " (бага чадалтай төхөөрөмж)" : ""}`); return; } const q0 = qmax; X.setParam("k", kCur + 1); gen(); for (let i = 0; i < N; i++) GR[i] = Math.hypot(Q0[i * 3], Q0[i * 3 + 1], Q0[i * 3 + 2]) > q0 + 0.05 ? 0 : 1; growT = 0; unitCell(); drawMon(); setChart(); X.step(0); return; }
      if (k === "fac") { const f = facet(); drawMon(); X.step(3);
        X.row([`${P.el} (${lt.toUpperCase()})`, `фасет ${f.name}`, kCur, f.nF, `CN ${nf(f.cn, 1)}`, `Z_br = ${f.zb}`, +dNm.toFixed(2), `σ = ${nf(f.sig, 4)} Å⁻², γ = ${nf(f.gam, 2)} Ж/м²`]);
        X.result(`<b>${f.name} фасет:</b> ${f.nF} атом, дундаж CN ${nf(f.cn, 1)} ${f.nF < 3 ? "— энэ хэлбэрт жинхэнэ фасет үүсээгүй (зөвхөн ирмэг/орой)" : ""}; тасарсан холбоо Z<sub>br</sub> = ${f.zb}, атомын нягт σ = ${nf(f.sig, 4)} Å⁻² → <b>γ ≈ ${nf(f.gam, 2)} Ж/м²</b>. ${lt === "fcc" ? "FCC-д (111) хамгийн нягт, хамгийн бага γ-тай — кубоктаэдрийн 8 гурвалжин фасет (111), 6 дөрвөлжин фасет (100)." : "Хамгийн нягт хавтгай (BCC {110}, HCP (0001)) хамгийн бага гадаргуун энергитэй."}`); return; }
      if (k === "vac") { vs = (vs * 1664525 + 1013904223) >>> 0; vT = +P.T; dis = null; VAC.fill(0); applyDisl(); coord(); vacancies(); coord(); colorize(); place(); if (fac) facet(); drawMon(); X.step(4);
        const cb = Math.exp(1.5) * Math.exp(-E[3] / (KB * vT)), melt = vT >= Tm();
        X.row([`${P.el} (${lt.toUpperCase()})`, `вакансы, T = ${vT} K`, kCur, Nact, surf, `${nVac} вакансы`, +dNm.toFixed(2), `эзэлхүүнд c_v = ${sci(cb, 2)} (N·c_v = ${sci(N * cb, 2)})`]);
        X.result(`<b>T = ${vT} K:</b> ${nVac} вакансы үүслээ, эзэлхүүний тэнцвэрийн концентрацаар зөвхөн ${sci(N * cb, 2)} байх ёстой — CN бага гадаргуун атом (орой, ирмэг) амархан сул орон үүсгэнэ. ${melt ? `<b>Анхаар:</b> T ≥ T<sub>m</sub>(d) = ${nf(Tm(), 0)} K — энэ хэмжээний ширхэг хайлсан төлөвт байна (бөөн металлын T<sub>m</sub> = ${E[4]} K).` : `T<sub>m</sub>(d) = ${nf(Tm(), 0)} K (бөөн ${E[4]} K).`}`); return; }
      if (k === "disl") { if (shape === "ico") { X.note("Икосаэдр ихэрлэсэн бүтэцтэй — дислокацыг FCC торны хэлбэрт турш", true); return; } VAC.fill(0); nVac = 0; vT = 0; dis = { f: dislFrame(), s: -(qmax + 3), ph: 0, t: 0 }; applyDisl(); colorize(); place(); X.step(5); }
    },
    tick(dt, t) {
      dt = clamp(fin(dt), 0, 0.05);
      if (growT < 1) { growT = Math.min(1, growT + dt / 0.7); for (let i = 0; i < N; i++) if (GR[i] < 1) GR[i] = Math.min(1, GR[i] + dt / 0.7); place(t); if (growT >= 1) { GR.fill(1); place(t); } }
      if (dis && dis.ph !== 3) {
        dis.t += dt; const xout = qmax + 3; let mv = false;
        if (dis.ph === 0) { dis.s = Math.min(0, dis.s + dt * 6); mv = true; if (dis.s >= 0) { dis.ph = 1; dis.t = 0; } }
        else if (dis.ph === 1 && dis.t > 1.2) { const out = dNm < Lam(); dis.ph = out ? 2 : 3; const ti = tauIm();
          X.row([`${P.el} (${lt.toUpperCase()})`, "ирмэгийн дислокац", kCur, Nact, surf, `τ_дүрс ≈ ${nf(ti, 0)} МПа`, +dNm.toFixed(2), `Λ = ${nf(Lam(), 0)} нм → ${out ? "гадагшилна" : "үлдэнэ"}`]);
          X.result(`<b>Дислокац:</b> b = ${nf(dnn, 3)} Å, ${lt === "fcc" ? "{111}⟨110⟩" : lt === "bcc" ? "{110}⟨111⟩" : "(0001)⟨11-20⟩"} гулсалт. Ширхэгийн төв дэх дүрсийн хүчний хүчдэл τ ≈ ${nf(ti, 0)} МПа ≫ τ<sub>f</sub> = ${E[8]} МПа, d = ${nf(dNm, 2)} нм &lt; Λ = ${nf(Lam(), 0)} нм тул дислокац гадаргуу руу гулсаж гарч <b>b хэмжээтэй алхам</b> үлдээнэ — жижиг нано ширхэг дислокацгүй, онолын бат бэхэд ойр (Холл–Петчийн урвуу эффект).`); }
        else if (dis.ph === 2) { dis.s = Math.min(xout, dis.s + dt * (2 + Math.abs(dis.s) * 1.5)); mv = true; if (dis.s >= xout) dis.ph = 3; }
        if (mv) { applyDisl(); colorize(); place(t); }
      }
      vibA = P.vib ? (+P.T >= Tm() ? 0.2 : 0.1 * Math.sqrt(+P.T / Tm())) : 0;
      if (vibA > 0 && growT >= 1) place(t);
    },
    read() {
      const pc = surf / Math.max(1, Nact) * 100;
      return [["Металл / тор", `${P.el} · ${lt.toUpperCase()} · a = ${a} Å${cA ? `, c = ${cA} Å` : ""}`], ["d_nn / APF / CN", `${nf(dnn, 3)} Å / ${nf(APF(), 4)} / ${CNB}`], ["Атом N / гадаргуу N_s", `${Nact} / ${surf}`], ["Гадаргуун хувь", nf(pc, 1), "%"], ["Диаметр d", nf(dNm, 2), "нм"],
        ["T_m(d) / T_m бөөн", `${nf(Tm(), 0)} / ${E[4]}`, "K"], ["Фасет", fac ? `${fac.name}: γ ${nf(fac.gam, 2)} Ж/м²` : "—"], ["Вакансы", nVac], ["Λ (Грязнов)", nf(Lam(), 0), "нм"]];
    },
    busy: () => growT < 1 || (!!dis && dis.ph !== 3),
    snap: () => ({ seed, vs, vT, fac: !!fac, dis: dis ? +dis.s.toFixed(3) : null, dph: dis ? dis.ph : 0 }),
    load(s) {
      if (!s) return; const ns = (+s.seed >>> 0) || seed; if (ns !== seed) { seed = ns; gen(); }
      const nvs = (+s.vs >>> 0) || vs, nT = num(s.vT, 0, 3000, 0);
      if (nvs !== vs || nT !== vT) { vs = nvs; vT = nT; dis = null; VAC.fill(0); applyDisl(); coord(); vacancies(); coord(); }
      if (s.dis != null && Number.isFinite(+s.dis) && shape !== "ico") { if (!dis) dis = { f: dislFrame(), s: 0, ph: 0, t: 0 }; dis.s = clamp(+s.dis, -(qmax + 4), qmax + 4); dis.ph = clamp(s.dph | 0, 0, 3); applyDisl(); }
      else if (dis && s.dis == null) { dis = null; applyDisl(); }
      if (s.fac) facet(); else { fac = null; plane.visible = false; FAC.fill(0); }
      colorize(); place(); unitCell(); drawMon();
    },
    dispose() { dis = null; },
  };
  return I;
};

/* шугаман тэгшитгэлийн систем (Гаусс, хэсэгчилсэн тулгуур): A — n×n массивын массив (өөрчлөгдөнө), b → x */
function solve(A, b) {
  const n = b.length;
  for (let i = 0; i < n; i++) {
    let p = i; for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r;
    [A[i], A[p]] = [A[p], A[i]]; [b[i], b[p]] = [b[p], b[i]]; const d = A[i][i]; if (Math.abs(d) < 1e-300) return null;
    for (let r = i + 1; r < n; r++) { const f = A[r][i] / d; if (!f) continue; for (let c = i; c < n; c++) A[r][c] -= f * A[i][c]; b[r] -= f * b[i]; }
  }
  const x = new Array(n).fill(0); for (let i = n - 1; i >= 0; i--) { let s = b[i]; for (let c = i + 1; c < n; c++) s -= A[i][c] * x[c]; x[i] = s / A[i][i]; } return x;
}

/* ======================= carbon — графен, CNT хирал, C60, Раманы дефектийн шинжилгээ ======================= */
M.carbon = (X) => {
  const P = X.p, low = isLow(), CAP = low ? 500 : 900, NA = 960, NBD = 1500, AG = 2.46, ACC = 1.42, S = 0.088;
  const gcd = (x, y) => { x = Math.abs(x); y = Math.abs(y); while (y) [x, y] = [y, x % y]; return x; };
  const DT = { sp3: ["sp³ (функционал бүлэг)", 13], vac: ["вакансы", 7], gb: ["ширхэгийн хил", 3.5] };
  const C0 = [-1.6, 1.0, 0.4];

  /* ---- 3D: суурь, CVD зуух, Раман микроскоп ---- */
  const sub = X.box(5.2, 0.08, 4.0, "#6d28d9", { r: 0.3, m: 0.1 }); X.add(sub, C0[0], 0, C0[2]);
  X.add(X.box(5.0, 0.02, 3.8, "#a78bfa", { r: 0.15, m: 0.3 }), C0[0], 0.08, C0[2]);
  const fur = X.rbox(3.2, 1.1, 1.1, 0.08, "#e2e8f0", { r: 0.5 }); X.add(fur, -6.0, 0, -2.4);
  const qt = X.cyl(0.32, 0.32, 4.6, X.glass(), { seg: 24 }); qt.rotation.z = Math.PI / 2; X.add(qt, -3.7, 0.55, -2.4);
  const glowM = new T.MeshBasicMaterial({ color: X.col("#fb923c"), transparent: true, opacity: 0.55, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false });
  const glow = new T.Mesh(new T.CylinderGeometry(0.26, 0.26, 2.8, 20, 1, true), glowM); glow.rotation.z = Math.PI / 2; X.add(glow, -6.0, 0.55, -2.4);
  const fs = X.screen(1.2, 0.4, { px: 256, bg: "#111827", fg: "#fb923c", init: "1000 °C" }); X.add(fs.mesh, -6.0, 0.6, -1.84);
  const rm = new T.Group(); X.add(rm, 6.3, 0, 1.4);
  rm.add(X.rbox(2.2, 0.5, 1.8, 0.08, "#f1f5f9", { r: 0.5 })); const col = X.rbox(0.5, 2.8, 0.6, 0.06, "#e5e7eb", { r: 0.5 }); col.position.set(0, 0.5, -0.6); rm.add(col);
  const arm = X.rbox(0.7, 0.5, 1.3, 0.06, "#e5e7eb", { r: 0.5 }); arm.position.set(0, 2.7, -0.25); rm.add(arm);
  const obj = X.cyl(0.1, 0.16, 0.5, "#cbd5e1", { m: 0.8, r: 0.25 }); obj.rotation.x = Math.PI; obj.position.set(0, 2.75, 0.15); rm.add(obj);
  const wafer = X.cyl(0.4, 0.4, 0.03, "#7c3aed", { r: 0.25, m: 0.4 }); wafer.position.set(0, 0.5, 0.15); rm.add(wafer);
  const lzM = new T.MeshBasicMaterial({ color: X.col("#22c55e"), transparent: true, opacity: 0.85, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false });
  const lz = new T.Mesh(new T.CylinderGeometry(0.02, 0.02, 1.7, 8), lzM); lz.position.set(0, 1.38, 0.15); lz.visible = false; rm.add(lz);
  const spec = X.rbox(1.6, 0.9, 1.1, 0.06, "#334155", { r: 0.4 }); X.add(spec, 7.0, 0, -0.7);
  const mon1 = mon(X, 4.3, -1.8, -0.3, 4.6, 2.8);
  X.label("Атомын загвар (томруулсан)", [C0[0], 0.35, C0[2] + 2.1]); X.label("Раман микроскоп (конфокал)", [6.3, 3.5, 1.4]); X.label("CVD хоолой зуух", [-6.0, 1.5, -2.4]);
  const tg = new T.Group(); X.add(tg, C0[0], C0[1], C0[2]);
  const atomIM = imesh(X, new T.SphereGeometry(1, 12, 9), new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4, metalness: 0.1 }), NA, tg); tint(atomIM, NA, "#3f3f46", X);
  const bondIM = imesh(X, new T.CylinderGeometry(1, 1, 1, 6), new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 }), NBD, tg); tint(bondIM, NBD, "#94a3b8", X);
  const arr = segs(X, 16, { parent: tg });
  const pentM = new T.MeshBasicMaterial({ color: X.col("#ef4444"), transparent: true, opacity: 0.4, side: T.DoubleSide, depthWrite: false, toneMapped: false });
  const pent = new T.Mesh(new T.BufferGeometry(), pentM); pent.visible = false; tg.add(pent);

  /* ---- төлөв ---- */
  const AU = new Float64Array(NA), AV = new Float64Array(NA), POS = new Float64Array(NA * 3), BA = new Int32Array(NBD), BB = new Int32Array(NBD), BT = new Uint8Array(NBD);
  let na = 0, nb = 0, Cl = 0, Lt = 0, Tl = 0, dR = 1, nn = 10, mm = 5, roll = 0, rollTo = 0, seed = 1, spec0 = null, fitR = null, c60 = null, pe = null, view = "cnt";
  const cS = X.col("#94a3b8"), cD = X.col("#fbbf24"), cA = X.col("#3f3f46"), cAr = X.col("#22d3ee"), cT = X.col("#f472b6"), cE = X.col("#a3e635");
  function chir() {
    nn = clamp(+P.n | 0, 1, 12); mm = clamp(+P.m | 0, 0, 12); if (mm > nn) { const t = nn; nn = mm; mm = t; }
    const q = nn * nn + nn * mm + mm * mm; Cl = AG * Math.sqrt(q); dR = gcd(2 * mm + nn, 2 * nn + mm); Tl = Math.sqrt(3) * Cl / dR;
    const d = Cl / Math.PI / 10, th = Math.atan2(Math.sqrt(3) * mm, 2 * nn + mm) * R2D, met = (nn - mm) % 3 === 0;
    return { q, d, th, met, nCell: 4 * q / dR, kind: mm === 0 ? "зигзаг" : nn === mm ? "армчейр" : "хирал", eg: met ? 0 : 0.8 / d, rbm: 248 / d };
  }
  function buildSheet() {
    const ch = chir(), cx = Math.sqrt(3) / 2 * (nn + mm) * AG, cy = (nn - mm) / 2 * AG, ux = cx / Cl, uy = cy / Cl, vx = -uy, vy = ux; // Ĉ ба T̂ (T ⟂ C)
    const dens = ch.nCell / Tl; Lt = Math.min(40, CAP / dens); const Mx = Math.ceil((Cl + Lt) / (AG * 0.5)) + 2; na = 0;
    for (let i = -Mx; i <= Mx && na < NA; i++) for (let j = -Mx; j <= Mx && na < NA; j++) for (const b of [0, 1]) {
      const x = Math.sqrt(3) / 2 * (i + j) * AG + (b ? ACC : 0), y = (i - j) / 2 * AG, uu = x * ux + y * uy, vv = x * vx + y * vy;
      if (uu >= -1e-6 && uu < Cl - 1e-6 && vv >= -1e-6 && vv < Lt - 1e-6 && na < CAP) { AU[na] = uu; AV[na] = vv; na++; }
    }
    nb = 0;
    for (let i = 0; i < na && nb < NBD; i++) for (let j = i + 1; j < na && nb < NBD; j++) {
      const dv = AV[j] - AV[i]; if (Math.abs(dv) > 1.6) continue; let du = AU[j] - AU[i]; du -= Cl * Math.round(du / Cl);
      if (du * du + dv * dv < 1.6 * 1.6) { BA[nb] = i; BB[nb] = j; BT[nb] = 0; nb++; }
    }
    // хиралын ба шилжүүлгийн векторын сум (хавтгай төлөвт)
    arr.clear(); const z0 = -Cl / 2 * S, x0 = -Lt / 2 * S - 0.12, y = 0.04;
    arr.add(x0, y, z0, x0, y, z0 + Cl * S, cAr); arr.add(x0, y, z0 + Cl * S, x0 - 0.12, y, z0 + Cl * S - 0.18, cAr); arr.add(x0, y, z0 + Cl * S, x0 + 0.12, y, z0 + Cl * S - 0.18, cAr);
    const tl = Math.min(Tl, Lt) * S; arr.add(x0, y, z0, x0 + tl, y, z0, cT); arr.add(x0 + tl, y, z0, x0 + tl - 0.18, y, z0 - 0.1, cT); arr.add(x0 + tl, y, z0, x0 + tl - 0.18, y, z0 + 0.1, cT); arr.done();
    return ch;
  }
  function layoutSheet() {
    const s = roll, R = Cl / TAU;
    for (let i = 0; i < na; i++) {
      const up = AU[i] - Cl / 2; let y = 0, z = up;
      if (s > 1e-4) { const Rs = R / s, ph = up / Rs; z = Rs * Math.sin(ph); y = Rs * (1 - Math.cos(ph)); }
      POS[i * 3] = (AV[i] - Lt / 2) * S; POS[i * 3 + 1] = y * S + 0.14; POS[i * 3 + 2] = z * S;
      put(atomIM, i, POS[i * 3], POS[i * 3 + 1], POS[i * 3 + 2], 0.034);
    }
    for (let i = na; i < NA; i++) hide(atomIM, i);
    for (let k = 0; k < nb; k++) { const a = BA[k] * 3, b = BB[k] * 3, dx = POS[a] - POS[b], dy = POS[a + 1] - POS[b + 1], dz = POS[a + 2] - POS[b + 2];
      if (dx * dx + dy * dy + dz * dz > (1.9 * S) ** 2) hide(bondIM, k); else link(bondIM, k, POS[a], POS[a + 1], POS[a + 2], POS[b], POS[b + 1], POS[b + 2], 0.015); }
    for (let k = nb; k < NBD; k++) hide(bondIM, k);
    arr.ln.visible = s < 0.05; done(atomIM, bondIM);
  }
  function buildC60() {
    const ph = (1 + Math.sqrt(5)) / 2, base = [[0, 1, 3 * ph], [1, 2 + ph, 2 * ph], [ph, 2, 2 * ph + 1]], V = [];
    for (const b of base) for (let c = 0; c < 3; c++) { const v = [b[c % 3], b[(c + 1) % 3], b[(c + 2) % 3]];
      for (const sx of [1, -1]) for (const sy of [1, -1]) for (const sz of [1, -1]) { const p = [v[0] * sx, v[1] * sy, v[2] * sz]; if (!V.some((q) => Math.abs(q[0] - p[0]) + Math.abs(q[1] - p[1]) + Math.abs(q[2] - p[2]) < 1e-6)) V.push(p); } }
    const ico = []; for (const [p, q] of [[1, ph], [-1, ph], [1, -ph], [-1, -ph]]) ico.push([0, p, q], [p, q, 0], [q, 0, p]);
    const pid = V.map((p) => { let b = 0, bd = -1e9; ico.forEach((c, i) => { const d = p[0] * c[0] + p[1] * c[1] + p[2] * c[2]; if (d > bd) { bd = d; b = i; } }); return b; });
    const E = []; for (let i = 0; i < V.length; i++) for (let j = i + 1; j < V.length; j++) { const d = Math.hypot(V[i][0] - V[j][0], V[i][1] - V[j][1], V[i][2] - V[j][2]); if (Math.abs(d - 2) < 0.05) E.push([i, j, pid[i] === pid[j] ? 1 : 0]); }
    const tri = []; for (let p = 0; p < 12; p++) { const ids = V.map((_, i) => i).filter((i) => pid[i] === p), c = ids.reduce((s, i) => [s[0] + V[i][0] / 5, s[1] + V[i][1] / 5, s[2] + V[i][2] / 5], [0, 0, 0]);
      const n = ico[p], l = Math.hypot(...n), e1 = [V[ids[0]][0] - c[0], V[ids[0]][1] - c[1], V[ids[0]][2] - c[2]], e2 = [n[1] * e1[2] - n[2] * e1[1], n[2] * e1[0] - n[0] * e1[2], n[0] * e1[1] - n[1] * e1[0]].map((x) => x / l);
      ids.sort((i, j) => { const ai = Math.atan2((V[i][0] - c[0]) * e2[0] + (V[i][1] - c[1]) * e2[1] + (V[i][2] - c[2]) * e2[2], (V[i][0] - c[0]) * e1[0] + (V[i][1] - c[1]) * e1[1] + (V[i][2] - c[2]) * e1[2]);
        const aj = Math.atan2((V[j][0] - c[0]) * e2[0] + (V[j][1] - c[1]) * e2[1] + (V[j][2] - c[2]) * e2[2], (V[j][0] - c[0]) * e1[0] + (V[j][1] - c[1]) * e1[1] + (V[j][2] - c[2]) * e1[2]); return ai - aj; });
      for (let k = 0; k < 5; k++) tri.push(c, V[ids[k]], V[ids[(k + 1) % 5]]); }
    return { V, E, tri, p: new Set(pid).size };
  }
  function layoutC60() {
    if (!c60) { c60 = buildC60(); const sc = 0.72 * 0.26, arrp = new Float32Array(c60.tri.length * 3); c60.tri.forEach((p, i) => { arrp[i * 3] = p[0] * sc * 1.002; arrp[i * 3 + 1] = p[1] * sc * 1.002 + 1.6; arrp[i * 3 + 2] = p[2] * sc * 1.002; }); pent.geometry.dispose(); pent.geometry = new T.BufferGeometry(); pent.geometry.setAttribute("position", new T.BufferAttribute(arrp, 3)); }
    const sc = 0.72 * 0.26; c60.V.forEach((p, i) => put(atomIM, i, p[0] * sc, p[1] * sc + 1.6, p[2] * sc, 0.12)); for (let i = 60; i < NA; i++) hide(atomIM, i);
    c60.E.forEach(([i, j, t], k) => { const a = c60.V[i], b = c60.V[j]; link(bondIM, k, a[0] * sc, a[1] * sc + 1.6, a[2] * sc, b[0] * sc, b[1] * sc + 1.6, b[2] * sc, t ? 0.035 : 0.05); bondIM.setColorAt(k, t ? cS : cD); });
    for (let k = c60.E.length; k < NBD; k++) hide(bondIM, k); arr.ln.visible = false; done(atomIM, bondIM);
  }
  function show() {
    view = P.view === "c60" ? "c60" : "cnt"; pent.visible = view === "c60";
    if (view === "c60") layoutC60(); else { for (let k = 0; k < NBD; k++) bondIM.setColorAt(k, cS); layoutSheet(); }
  }
  /* ---- Раман ---- */
  const lucch = (LD, lam) => { const rA = 3.1, rS = 1, CA = 4.2 * (lam / 514) ** 4, CS = 0.87, e1 = Math.exp(-Math.PI * rS * rS / (LD * LD)), e2 = Math.exp(-Math.PI * (rA * rA - rS * rS) / (LD * LD));
    return CA * (rA * rA - rS * rS) / (rA * rA - 2 * rS * rS) * (e1 - e2) + CS * (1 - e1); };
  const lor = (w, w0, G) => 1 / (1 + ((w - w0) / (G / 2)) ** 2);
  function peaksTrue() {
    const lam = +P.lam, EL = 1239.84 / lam, nD = 10 ** +P.ion, LD = 1e7 / Math.sqrt(Math.PI * nD), r = lucch(LD, lam), br = Math.exp(-LD / 4);
    if (view === "c60") return { pk: [["Hg(1)", 273, 0.35, 8], ["Ag(1)", 496, 0.45, 6], ["Hg(4)", 774, 0.12, 8], ["Hg(7)", 1424, 0.18, 9], ["Ag(2)", 1469, 1, 7], ["Hg(8)", 1575, 0.3, 10]], LD: LD, nD, ratio: 0, c60: true };
    const wD = 1350 + 50 * (EL - 2.33), cnt = view === "cnt" && roll > 0.99, ch = chir(), pk = [];
    pk.push(["D", wD, r, 24 + 40 * br], ["G", 1582, 1, 14 + 50 * br], ["D′", 1620, r / DT[has(DT, P.dt) ? P.dt : "vac"][1], 12 + 30 * br], ["2D", 2 * wD + 20, 2.8 * (1 - Math.exp(-LD / 6)) + 0.05, 30 + 60 * br]);
    if (cnt) { pk.push(["RBM", ch.rbm, 0.9, 6]); pk.push(["G⁻", 1591 - (ch.met ? 79.5 : 47.7) / (ch.d * ch.d), ch.met ? 0.5 : 0.35, ch.met ? 45 : 18]); pk[1][1] = 1591; }
    return { pk, LD, nD, ratio: r };
  }
  function measure() {
    const rn = rng(seed), tr = peaksTrue(), pts = [];
    for (let w = 100; w <= 3000; w += 5) { let y = 0.04 + 0.00002 * (w - 100); for (const [, w0, A, G] of tr.pk) y += A * lor(w, w0, G); y += 0.012 * rn.g(); pts.push([w, y]); }
    spec0 = { pts, tr }; fitR = null; if (!tr.c60) fit(); return spec0;
  }
  function fit() {
    const { pts, tr } = spec0, pos = {}, basis = [() => 1, (w) => (w - 1500) / 1000, ...tr.pk.map(([nm, w0, , G]) => { // оргилын байрлалыг цонхон дахь хамгийн их утгаар олно
      let bw = w0, by = -1e9; for (const [w, y] of pts) if (Math.abs(w - w0) < 25 && y > by) { by = y; bw = w; } pos[nm] = bw; return (w) => lor(w, bw, G); })];
    const n = basis.length, A = Array.from({ length: n }, () => new Array(n).fill(0)), b = new Array(n).fill(0);
    for (const [w, y] of pts) { const f = basis.map((fn) => fn(w)); for (let i = 0; i < n; i++) { b[i] += f[i] * y; for (let j = 0; j < n; j++) A[i][j] += f[i] * f[j]; } }
    const x = solve(A, b); if (!x) { fitR = null; return; }
    const amp = {}; tr.pk.forEach(([nm], k) => (amp[nm] = x[k + 2])); const ratio = amp.D / amp.G, lam = +P.lam, LDc = Math.sqrt(1.8e-9 * lam ** 4 / Math.max(ratio, 1e-6));
    fitR = { amp, ratio, LDc, nDc: 1.8e22 / lam ** 4 * ratio, dd: amp["D′"] > 0.01 ? amp.D / amp["D′"] : NaN, fitPts: pts.map(([w]) => [w, basis.reduce((s, fn, i) => s + x[i] * fn(w), 0)]), rbm: pos.RBM ?? null };
  }
  function drawMon() {
    const c = mon1.ctx, W = mon1.W, H = mon1.H; c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
    const ch = chir();
    if (!spec0) {
      txt(c, view === "c60" ? "Фуллерен C₆₀ (I_h): V = 60, E = 90, F = 32" : `Хирал (n, m) = (${nn}, ${mm}) — ${ch.kind}`, 24, 34, { f: F(26), c: "#f8fafc" });
      const L = view === "c60" ? [["Таван өнцөгт / зургаан өнцөгт", "12 / 20"], ["6:6 холбоо (давхар), Å", "1.40"], ["5:6 холбоо (дан), Å", "1.45"], ["Диаметр, нм", "0.71"], ["Тусгаарлагдсан таван өнцөгтийн дүрэм (IPR)", "хангана"]]
        : [["|C_h| = a√(n² + nm + m²)", nf(Cl / 10, 3) + " нм"], ["Диаметр d = |C_h|/π", nf(ch.d, 3) + " нм"], ["Хиралын өнцөг θ", nf(ch.th, 2) + "°"], ["Шилжүүлгийн вектор |T|", nf(Tl / 10, 3) + " нм (d_R = " + dR + ")"], ["Нэгж эсийн атом 2N", ch.nCell], ["Цахилгаан шинж", ch.met ? "металл ((n − m) mod 3 = 0)" : `хагас дамжуулагч, E_g ≈ ${nf(ch.eg, 2)} эВ`], ["RBM ≈ 248/d", nf(ch.rbm, 0) + " см⁻¹"], ["Өнхрөлт", nf(roll * 100, 0) + " %"]];
      L.forEach(([k, v], i) => { txt(c, k, 30, 92 + i * 56, { f: F(19, 600), c: "#94a3b8" }); txt(c, String(v), W - 30, 92 + i * 56, { f: F(22, 800), a: "right", c: "#f8fafc" }); });
    } else {
      const tr = spec0.tr, ym = Math.max(...spec0.pts.map((p) => p[1])) * 1.1;
      const g = graph(c, 0, 0, W, H, { xr: [100, 3000], yr: [0, ym], xl: "Раманы шилжилт, см⁻¹", yl: `Эрчим (λ = ${P.lam} нм)`, s: [{ p: spec0.pts, c: "#38bdf8", w: 2 }, { p: fitR ? fitR.fitPts : [], c: "#f472b6", w: 2, dash: [6, 5] }] });
      for (const [nm, w0, A] of tr.pk) txt(c, nm, g.tx(w0), Math.max(40, g.ty(A + 0.05) - 16), { f: F(19, 800), a: "center", c: "#fde68a" });
      if (fitR) txt(c, `I_D/I_G = ${nf(fitR.ratio, 3)} → L_D ≈ ${nf(fitR.LDc, 1)} нм`, W - 30, 22, { f: F(20, 800), a: "right", c: "#f9a8d4" });
    }
    mon1.refresh();
  }
  function rows(kind) {
    const ch = chir();
    if (kind === "chir") {
      X.row(["Хиралын шинжилгээ", `(${nn},${mm}) ${ch.kind}`, `d = ${nf(ch.d, 3)} нм, θ = ${nf(ch.th, 1)}°`, ch.met ? "металл" : `хагас дамжуулагч, E_g ≈ ${nf(ch.eg, 2)} эВ`, `|T| = ${nf(Tl / 10, 3)} нм, 2N = ${ch.nCell}, RBM ≈ ${nf(ch.rbm, 0)} см⁻¹`]); X.step(1);
      X.result(`<b>(${nn},${mm}) ${ch.kind} CNT:</b> d = a√(n²+nm+m²)/π = <b>${nf(ch.d, 3)} нм</b>, θ = ${nf(ch.th, 1)}°; (n − m) mod 3 = ${(nn - mm) % 3} → <b>${ch.met ? "металл" : "хагас дамжуулагч"}</b>${ch.met ? (nn === mm ? " (армчейр — жинхэнэ металл)" : " (муруйлтаас ~10 мэВ-ийн жижиг завсартай)") : `, E_g ≈ 0.8/d = ${nf(ch.eg, 2)} эВ`}. Санамсаргүй ургалтад ~1/3 нь металл байдаг тул транзисторт сонгомол ялгалт (DGU, гель хроматограф) шаардлагатай.`);
    }
  }

  const I = {
    title: "Нүүрстөрөгчийн наноматериал: графены тор, CNT хирал, фуллерен C₆₀ ба Раманы дефектийн шинжилгээ",
    goal: "Графены зөгийн сархинаган торонд <b>хиралын вектор C<sub>h</sub> = n·a₁ + m·a₂</b>-ийг тавьж хуудсыг нано хоолой болгон өнхрүүлэх; диаметр, хиралын өнцөг, шилжүүлгийн вектор, нэгж эсийн атомын тоо ба <b>металл/хагас дамжуулагч</b> шинжийг тооцох; <b>C₆₀</b>-ийн Эйлерийн томьёо ба 12 таван өнцөгтийн дүрмийг шалгах; <b>Раманы спектр</b>-ийн D, G, D′, 2D (CNT-д RBM) оргилыг тохируулж I<sub>D</sub>/I<sub>G</sub>-ээс дефект хоорондын зай L<sub>D</sub>, дефектийн нягт ба I<sub>D</sub>/I<sub>D′</sub>-аас дефектийн төрлийг тодорхойлох.",
    kit: ["Графен/CNT-ийн атомын загвар (≤ 900 атом)", "Конфокал Раман микроскоп (457/514/532/633/785 нм лазер, ×100 объектив)", "CVD хоолой зуух (CH₄/H₂, 1000 °C) — ургалтын эх үүсвэр", "SiO₂/Si суурь (300 нм исэл)", "Спектр тохируулах программ (Лоренцын оргил + шугаман суурь)"],
    theory: "<p><b>Графен:</b> a = 2.46 Å, a<sub>C–C</sub> = 1.42 Å, a₁ = a(√3/2, ½), a₂ = a(√3/2, −½). <b>CNT</b>: C<sub>h</sub> = n·a₁ + m·a₂, |C<sub>h</sub>| = a√(n² + nm + m²), d = |C<sub>h</sub>|/π, θ = arctan[√3m/(2n + m)] (0° — зигзаг, 30° — армчейр). Шилжүүлгийн вектор T = t₁a₁ + t₂a₂, t₁ = (2m + n)/d<sub>R</sub>, t₂ = −(2n + m)/d<sub>R</sub>, d<sub>R</sub> = gcd(2m + n, 2n + m), |T| = √3|C<sub>h</sub>|/d<sub>R</sub>; нэгж эсэд 2N = 4(n² + nm + m²)/d<sub>R</sub> атом. (n − m) mod 3 = 0 — металл, бусад — хагас дамжуулагч, E<sub>g</sub> ≈ 2γ₀a<sub>C–C</sub>/d ≈ 0.8/d(нм) эВ.</p>" +
      "<p><b>Фуллерен:</b> гурван холбоотой олон талстад V − E + F = 2 ба 3V = 2E → таван өнцөгтийн тоо p = 12 (хэмжээнээс үл хамаарна), зургаан өнцөгт h = n/2 − 10 (C₆₀: 20, C₇₀: 25). C₆₀ — тусгаарлагдсан таван өнцөгтийн дүрмийг (IPR) хангах хамгийн жижиг фуллерен; 6:6 холбоо 1.40 Å, 5:6 холбоо 1.45 Å.</p>" +
      "<p><b>Раман (ISO/TS 80004-13, IEC TS 62607-6-6):</b> G ≈ 1582 см⁻¹ (E<sub>2g</sub>), D ≈ 1350 см⁻¹ (дефектээр идэвхждэг, ~50 см⁻¹/эВ дисперс), D′ ≈ 1620, 2D ≈ 2ω<sub>D</sub>. Лукчесе (2010): I<sub>D</sub>/I<sub>G</sub> = C<sub>A</sub>(r<sub>A</sub>² − r<sub>S</sub>²)/(r<sub>A</sub>² − 2r<sub>S</sub>²)[e<sup>−πr<sub>S</sub>²/L<sub>D</sub>²</sup> − e<sup>−π(r<sub>A</sub>² − r<sub>S</sub>²)/L<sub>D</sub>²</sup>] + C<sub>S</sub>(1 − e<sup>−πr<sub>S</sub>²/L<sub>D</sub>²</sup>), r<sub>A</sub> = 3.1 нм, r<sub>S</sub> = 1 нм. Бага дефекттэй мужид (L<sub>D</sub> &gt; 10 нм) Канкадо (2011): L<sub>D</sub>²(нм²) = 1.8·10⁻⁹λ⁴/(I<sub>D</sub>/I<sub>G</sub>), n<sub>D</sub>(см⁻²) = 1.8·10²²/λ⁴·(I<sub>D</sub>/I<sub>G</sub>). Экманн (2012): I<sub>D</sub>/I<sub>D′</sub> ≈ 13 (sp³), ≈ 7 (вакансы), ≈ 3.5 (ширхэгийн хил). CNT: RBM ω ≈ 248/d см⁻¹, G⁻ хагас дамжуулагчид нарийн, металлд өргөн (BWF).</p>" +
      "<p><b>Шинж чанар (ойролцоо):</b> графен — E ≈ 1.0 ТПа, σ ≈ 130 ГПа, κ ≈ 3000–5000 Вт/(м·К), μ &gt; 10⁵ см²/(В·с); SWCNT — E ≈ 1 ТПа, σ 30–100 ГПа, гүйдлийн нягт ~10⁹ А/см²; C₆₀ талст — E ≈ 15 ГПа, хагас дамжуулагч E<sub>g</sub> ≈ 1.7 эВ; графит (хавтгайд) — E ≈ 1 ТПа, хавтгайн хооронд 36 ГПа.</p>",
    safety: "Лазер 3R/3B анги: лазерын хамгаалалтын шил (тухайн λ-д OD ≥ 4) зүүж, туяаг нүдний түвшнээс доош чиглүүлнэ; CVD зуухны CH₄/H₂ — шатамхай хий: алдагдлын мэдрэгч, хийн шүүгээ, N₂ цэвэрлэгээ заавал; CNT нунтагтай ажиллахдаа (асбест төст ширхэг) HEPA татах шүүгээ, FFP3 маск, нэг удаагийн нитрил бээлий хэрэглэнэ.",
    steps: ["(n, m)-ийг сонгож хиралын ба шилжүүлгийн векторыг хавтгай графен дээр харна", "«Хиралын шинжилгээ»-гээр d, θ, |T|, металл/хагас дамжуулагчийг тооцно", "Хуудсыг өнхрүүлж CNT үүсгээд Раманаар RBM-ээс диаметрийг шалгана", "Фуллерен C₆₀-д Эйлерийн томьёо ба 12 таван өнцөгтийн дүрмийг шалгана", "Ионы тунг өөрчилж Раманы спектрийг хэмжин I_D/I_G-ээс L_D-г тодорхойлно", "I_D/I_D′-аар дефектийн төрлийг тогтоож лазерын λ-ийн нөлөөг дүгнэнэ"],
    params: [
      { k: "view", n: "Загвар", opts: [["cnt", "Графен → нано хоолой (CNT)"], ["c60", "Фуллерен C₆₀"]], v: "cnt" },
      { k: "n", n: "Хиралын индекс n", min: 1, max: 12, step: 1, v: 10 },
      { k: "m", n: "Хиралын индекс m", min: 0, max: 12, step: 1, v: 5 },
      { k: "ion", n: "Ar⁺ ионы тун (дефектийн нягт), lg(см⁻²)", min: 10, max: 13.5, step: 0.1, v: 11 },
      { k: "dt", n: "Дефектийн төрөл (дээж)", opts: Object.keys(DT).map((k) => [k, DT[k][0]]), v: "vac" },
      { k: "lam", n: "Лазерын долгионы урт", opts: [["457", "457 нм"], ["514", "514 нм (Ar⁺)"], ["532", "532 нм (Nd:YAG ×2)"], ["633", "633 нм (He–Ne)"], ["785", "785 нм (диод)"]], v: "532" },
    ],
    actions: [{ k: "roll", n: "Хуудсыг өнхрүүлэх / задлах", pri: true, icon: "reset" }, { k: "chir", n: "Хиралын шинжилгээ", icon: "search" }, { k: "raman", n: "Раман хэмжих ба тохируулах", icon: "zap" }, { k: "euler", n: "Эйлерийн шалгалт (C₆₀)", icon: "check" }],
    chart: { x: "Раманы шилжилт, см⁻¹", y: "Эрчим (харьц.)", type: "line", series: [{ n: "Хэмжсэн спектр", c: "#0284c7" }, { n: "Тохируулга", c: "#db2777" }] },
    cols: ["Туршилт", "Оролт", "Хэмжсэн / тооцсон", "Үр дүн", "Тайлбар"],
    view: { pos: [0.4, 5.2, 10.8], target: [0.6, 1.6, 0] },
    reset() { seed = newSeed(); roll = 0; rollTo = 0; spec0 = null; fitR = null; buildSheet(); show(); drawMon(); X.plotClear(); X.result(null); },
    onParam(k) {
      if (k === "n" || k === "m") { buildSheet(); spec0 = null; show(); drawMon(); return; }
      if (k === "view") { spec0 = null; show(); drawMon(); return; }
      if (k === "lam") lzM.color.copy(X.col(hex3(wl2rgb(+P.lam))));
      if ((k === "ion" || k === "dt" || k === "lam") && spec0) { spec0 = null; fitR = null; drawMon(); }
    },
    onAction(k) {
      if (k === "roll") { if (view !== "cnt") { X.note("Графен → CNT загварыг сонгоно уу"); return; } rollTo = rollTo > 0.5 ? 0 : 1; spec0 = null; X.step(2); return; }
      if (k === "chir") { if (view !== "cnt") X.setParam("view", "cnt"), show(); rows("chir"); drawMon(); return; }
      if (k === "raman") {
        seed = (seed * 1664525 + 1013904223) >>> 0; lz.visible = true; lzT = 1.2; lzM.color.copy(X.col(hex3(wl2rgb(+P.lam)))); measure(); drawMon(); X.plotSet(0, spec0.pts); X.plotSet(1, fitR ? fitR.fitPts : []); const f = fitR, tr = spec0.tr;
        if (tr.c60) { let bw = 0, by = -1; for (const [w, y] of spec0.pts) if (w > 1400 && w < 1540 && y > by) { by = y; bw = w; }
          X.row(["Раман (C₆₀)", `λ = ${P.lam} нм`, `хамгийн хүчтэй оргил ${bw} см⁻¹`, "Ag(2) «таван өнцөгтийн шахалт»", "Hg(1) 273, Ag(1) 496 см⁻¹ — I_h тэгш хэмийн 10 идэвхтэй мод"]); X.step(3);
          X.result(`<b>C₆₀-ийн Раман:</b> хамгийн хүчтэй оргил <b>${bw} см⁻¹</b> — Ag(2) таван өнцөгтийн шахалтын мод (1469 см⁻¹); I<sub>h</sub> тэгш хэмд зөвхөн 2A<sub>g</sub> + 8H<sub>g</sub> = 10 Раман идэвхтэй мод. Ag(2)-ийн байрлал цэнэг шилжүүлэлт, полимержилтэд ~6 см⁻¹/e⁻ шилжинэ — фуллерений чанарын хяналтын үзүүлэлт.`); return; }
        if (!f) return;
        const tp = f.dd > 10 ? "sp³" : f.dd > 5 ? "вакансы" : "ширхэгийн хил", ok = tr.LD >= 10, err = (f.LDc / tr.LD - 1) * 100; X.step(4); X.step(5);
        X.row(["Раман", `λ = ${P.lam} нм, тун 10^${nf(+P.ion, 1)} см⁻²`, `I_D/I_G = ${nf(f.ratio, 3)}, I_D/I_D′ = ${nf(f.dd, 1)}`, `L_D ≈ ${nf(f.LDc, 1)} нм (бодит ${nf(tr.LD, 1)}), n_D ≈ ${sci(f.nDc, 2)} см⁻²`, `${ok ? `алдаа ${nf(err, 0)} %` : "II шат — Канкадогийн томьёо хүчингүй"}; төрөл: ${tp}${f.rbm ? `; RBM ${nf(f.rbm, 0)} см⁻¹ → d = ${nf(248 / f.rbm, 3)} нм` : ""}`]);
        X.result(`<b>Раман (${P.lam} нм):</b> I<sub>D</sub>/I<sub>G</sub> = ${nf(f.ratio, 3)} → Канкадогийн томьёогоор L<sub>D</sub> ≈ <b>${nf(f.LDc, 1)} нм</b>, n<sub>D</sub> ≈ ${sci(f.nDc, 2)} см⁻². ${ok ? `Бодит L<sub>D</sub> = ${nf(tr.LD, 1)} нм — зөрүү ${nf(err, 0)} %.` : `Бодит L<sub>D</sub> = ${nf(tr.LD, 1)} нм &lt; 10 нм: II шат (аморфжилт) — I<sub>D</sub>/I<sub>G</sub> L<sub>D</sub>-ийн хоёр утгатай тохирдог тул G-ийн өргөсөлт, 2D-ийн бууралтаар ялгана.`} I<sub>D</sub>/I<sub>D′</sub> = ${nf(f.dd, 1)} → <b>${tp}</b> төрлийн дефект (Экманн). ${f.rbm ? `RBM ${nf(f.rbm, 0)} см⁻¹ → d = 248/ω = ${nf(248 / f.rbm, 3)} нм ((${nn},${mm})-ийн тооцоо ${nf(chir().d, 3)} нм).` : ""}`); return;
      }
      if (k === "euler") { if (view !== "c60") { X.setParam("view", "c60"); spec0 = null; show(); }
        const V = c60.V.length, E = c60.E.length, Fc = E - V + 2, p = c60.p, h = Fc - p, ok = 5 * p + 6 * h === 2 * E && 3 * V === 2 * E; X.step(3);
        X.row(["Эйлер (C₆₀)", `V = ${V}, E = ${E}`, `F = E − V + 2 = ${Fc}`, `таван өнцөгт ${p}, зургаан өнцөгт ${h}`, ok ? "5p + 6h = 2E ✓, 3V = 2E ✓" : "зөрчилтэй"]);
        X.result(`<b>C₆₀:</b> V = ${V}, E = ${E} (холбоо бүр 2 атомд, атом бүр 3 холбоотой: 3V = 2E), F = E − V + 2 = <b>${Fc}</b>. 5p + 6h = 2E ба p + h = F-ээс <b>p = 12</b>, h = ${h}. Аливаа фуллерен C<sub>n</sub>-д яг 12 таван өнцөгт, h = n/2 − 10 (C₇₀: 25, C₂₄₀: 110). Улаан — таван өнцөгт, шар — 6:6 давхар холбоо.`); drawMon(); }
    },
    tick(dt, t) {
      dt = clamp(fin(dt), 0, 0.05); t = fin(t);
      if (view === "cnt" && Math.abs(roll - rollTo) > 1e-4) { roll = rollTo > roll ? Math.min(rollTo, roll + dt / 1.6) : Math.max(rollTo, roll - dt / 1.6); layoutSheet(); if (gm(dt) || roll === rollTo) drawMon(); }
      if (view === "c60") tg.rotation.y += dt * 0.25; else tg.rotation.y = 0;
      if (lzT > 0) { lzT -= dt; lz.visible = lzT > 0; }
      glowM.opacity = 0.45 + 0.08 * Math.sin(t * 3.3);
    },
    read() {
      const ch = chir();
      return [["(n, m) / төрөл", `(${nn}, ${mm}) · ${ch.kind}`], ["Диаметр d", nf(ch.d, 3), "нм"], ["Хиралын өнцөг θ", nf(ch.th, 2), "°"], ["Цахилгаан шинж", ch.met ? "металл" : `хагас дамжуулагч (${nf(ch.eg, 2)} эВ)`], ["Атом (загварт)", view === "c60" ? 60 : na],
        ["Дефектийн нягт n_D (дээж)", sci(10 ** +P.ion, 2), "см⁻²"], ["I_D/I_G (тохируулга)", fitR ? nf(fitR.ratio, 3) : "—"], ["L_D (Канкадо)", fitR ? nf(fitR.LDc, 1) : "—", "нм"]];
    },
    busy: () => Math.abs(roll - rollTo) > 1e-4,
    snap: () => ({ seed, rt: rollTo, r: +roll.toFixed(3), sp: !!spec0 }),
    load(s) {
      if (!s) return; rollTo = s.rt ? 1 : 0; roll = num(s.r, 0, 1, roll);
      const ns = (+s.seed >>> 0) || seed; show(); if (s.sp && (ns !== seed || !spec0)) { seed = ns; measure(); } else if (!s.sp) { spec0 = null; fitR = null; }
      seed = ns; drawMon();
    },
    dispose() { pent.geometry.dispose(); },
  };
  let lzT = 0; const gm = gate(8);
  return I;
};

/* ======================= micro — нано хэмжилтийн микроскопын зарчим ба дүрсний тоон шинжилгээ ======================= */
M.micro = (X) => {
  const P = X.p, low = isLow();
  const TECH = { afm: "AFM — зондын конволюц", sem: "SEM — харилцан үйлчлэлийн эзэлхүүн (Монте-Карло)", tem: "TEM — электрон дифракц (SAED)", seg: "TEM зургийн сегментчлэл (ISO 13322-1)" };
  const PK = { afm: ["tipR", "dp", "half"], sem: ["E0", "mat"], tem: ["kv", "Lc", "samp"], seg: ["d50", "sg", "np", "otsu", "thr", "px"] };
  const MAT = { C: [6, 12.011, 2.26, "#3f3f46"], Al: [13, 26.98, 2.70, "#cbd5e1"], Si: [14, 28.09, 2.33, "#64748b"], Cu: [29, 63.55, 8.96, "#d97745"], Ag: [47, 107.87, 10.5, "#e5e7eb"], Au: [79, 196.97, 19.3, "#f5c542"] };
  const SAMP = { Au: ["Au (эталон)", 0.4078], Ag: ["Ag", 0.4086], Pt: ["Pt", 0.3924], Cu: ["Cu", 0.3615], Ni: ["Ni", 0.3524], CeO2: ["CeO₂ (флюорит)", 0.5411], MgO: ["MgO (галит)", 0.4212] };
  const HKL = [["111", 3, 100], ["200", 4, 50], ["220", 8, 35], ["311", 11, 35], ["222", 12, 10], ["400", 16, 6], ["331", 19, 12], ["420", 20, 10], ["422", 24, 8]];
  const NE = low ? 350 : 800, TRJ = low ? 30 : 50, NSEG = low ? 3000 : 7000, IW = 320, IH = 320;
  let tech = "afm", seed = 1;

  /* ---- 3D: AFM чичиргээ тусгаарлах ширээ, SEM/TEM багана, томруулсан дээж, ажлын станц ---- */
  X.add(X.box(3.0, 0.45, 2.2, "#1f2937", { r: 0.5 }), -5.3, 0, 0.6); X.add(X.box(3.2, 0.22, 2.4, "#6b7280", { r: 0.7 }), -5.3, 0.45, 0.6);
  X.add(X.rbox(1.7, 0.5, 1.4, 0.06, "#e5e7eb", { r: 0.5 }), -5.3, 0.67, 0.6);
  for (const [dx, dz] of [[-0.6, -0.4], [0.6, -0.4], [0, 0.5]]) X.add(X.cyl(0.06, 0.06, 1.2, "#94a3b8", { m: 0.7 }), -5.3 + dx, 1.17, 0.6 + dz);
  X.add(X.rbox(1.6, 0.42, 1.3, 0.06, "#334155", { r: 0.4 }), -5.3, 2.35, 0.6);
  X.add(X.cyl(0.38, 0.38, 0.06, "#a5b4fc", { m: 0.4, r: 0.3 }), -5.3, 1.17, 0.6);
  const cant = new T.Group(); X.add(cant, -5.3, 1.3, 0.6);
  const lever = X.box(0.5, 0.02, 0.1, "#cbd5e1", { m: 0.8 }); lever.position.set(-0.2, 0.06, 0); cant.add(lever);
  const tip = X.cyl(0.001, 0.05, 0.12, "#e2e8f0", { m: 0.8, seg: 3 }); tip.rotation.x = Math.PI; tip.position.set(0, 0.12, 0); cant.add(tip);
  const lzr = segs(X, 4, { parent: cant }); const cL = X.col("#ef4444"); lzr.add(-0.6, 0.9, -0.3, 0, 0.09, 0, cL); lzr.add(0, 0.09, 0, 0.6, 0.9, -0.3, cL); lzr.done();
  X.add(X.rbox(2.4, 1.0, 1.4, 0.06, "#cbd5e1", { r: 0.5 }), -1.4, 0, -2.3);
  const colR = [0.55, 0.5, 0.5, 0.45, 0.45, 0.4, 0.34]; colR.forEach((r, i) => X.add(X.cyl(r, r, 0.62, i % 2 ? "#e5e7eb" : "#94a3b8", { m: 0.5, r: 0.35 }), -1.4, 1.0 + i * 0.62, -2.3));
  X.add(X.cyl(0.28, 0.36, 0.5, "#475569", { m: 0.6 }), -1.4, 1.0 + 7 * 0.62, -2.3);
  const phM = new T.MeshBasicMaterial({ color: X.col("#4ade80"), toneMapped: false }); const ph = new T.Mesh(new T.CircleGeometry(0.3, 32), phM); X.add(ph, -1.4, 0.55, -1.59);
  const cube = new T.Mesh(new T.BoxGeometry(3.0, 2.2, 3.0), new T.MeshStandardMaterial({ color: X.col("#64748b"), transparent: true, opacity: 0.18, depthWrite: false, roughness: 0.4 })); X.add(cube, -0.4, 1.7, 1.0);
  X.add(X.box(1.0, 0.6, 1.0, "#334155"), -0.4, 0, 1.0);
  const ebeam = new T.Mesh(new T.CylinderGeometry(0.025, 0.025, 1.6, 8), basic(X, "#93c5fd", { op: 0.8, add: true })); X.add(ebeam, -0.4, 3.6, 1.0);
  const trg = new T.Group(); X.add(trg, -0.4, 2.8, 1.0); const trj = segs(X, NSEG, { parent: trg, op: 0.85 });
  const mon1 = mon(X, 4.5, -1.5, -0.35, 4.8, 2.9);
  X.label("AFM (чичиргээ тусгаарлах ширээ)", [-5.3, 3.0, 0.6]); X.label("SEM / TEM багана", [-1.4, 6.2, -2.3]); X.label("Дээжийн огтлол (томруулсан)", [-0.4, 0.75, 2.6]);

  /* ---- AFM ---- */
  const AX = 801, sx = new Float64Array(AX), img = new Float64Array(AX); let afm = null, scanX = -1;
  const xa = (i) => -100 + i * 0.25;
  function afmRun() {
    const r = rng(seed ^ 0xa1), R = +P.tipR, al = +P.half * D2R, parts = [-55, 0, 55].map((x) => ({ x: x + 4 * r.g(), rr: Math.max(1.5, +P.dp / 2 * (1 + 0.08 * r.g())) }));
    sx.fill(0); for (let i = 0; i < AX; i++) { const x = xa(i); for (const p of parts) { const dx = x - p.x; if (Math.abs(dx) < p.rr) sx[i] = Math.max(sx[i], p.rr + Math.sqrt(p.rr * p.rr - dx * dx)); } }
    const xt = R * Math.cos(al), tt = R - R * Math.sin(al), tipH = (x) => { const a = Math.abs(x); return a <= xt ? R - Math.sqrt(Math.max(0, R * R - a * a)) : tt + (a - xt) / Math.tan(al); };
    const win = 400; for (let i = 0; i < AX; i++) { let m = -1e9; for (let j = Math.max(0, i - win); j <= Math.min(AX - 1, i + win); j++) { const v = sx[j] - tipH(xa(j) - xa(i)); if (v > m) m = v; } img[i] = m + 0.15 * r.g(); }
    const res = parts.map((p) => { const i0 = Math.round((p.x + 100) / 0.25); let H = -1e9; for (let i = Math.max(0, i0 - 200); i <= Math.min(AX - 1, i0 + 200); i++) H = Math.max(H, img[i]);
      let a = i0, b = i0; while (a > 0 && img[a] > 0.6) a--; while (b < AX - 1 && img[b] > 0.6) b++; let fa = i0, fb = i0; while (fa > 0 && img[fa] > H / 2) fa--; while (fb < AX - 1 && img[fb] > H / 2) fb++;
      return { d: 2 * p.rr, H, W: (b - a) * 0.25, FW: (fb - fa) * 0.25, Wth: 4 * Math.sqrt(R * p.rr) }; });
    afm = { parts, res, R }; return afm;
  }
  /* ---- SEM Монте-Карло (Joy, дэлгэцлэсэн Резерфорд + Бетегийн алдагдал) ---- */
  let sem = null; const cHot = X.col("#fde047"), cMid = X.col("#ef4444"), cCold = X.col("#7c3aed"), cBS = X.col("#22d3ee"), _cc = new T.Color();
  function semStart() {
    const m = MAT[has(MAT, P.mat) ? P.mat : "Si"], E0 = +P.E0, Z = m[0], A = m[1], rho = m[2], RKO = 0.0276 * A * E0 ** 1.67 / (Z ** 0.889 * rho) * 1000; // нм
    sem = { m, E0, Z, A, rho, RKO, n: 0, bs: 0, depth: [], lat: 0, r: rng(seed ^ 0x5e3 ^ Math.round(E0 * 100) ^ Z), sc: 1.9 / RKO, on: true, J: (9.76 * Z + 58.5 * Z ** -0.19) * 1e-3 };
    trj.clear(); trj.done(); cube.material.color.copy(X.col(m[3]));
  }
  function semElectron(draw) {
    const S = sem, r = S.r, NAv = 6.022e23; let E = S.E0, x = 0, y = 0, z = 0, cx = 0, cy = 0, cz = 1, maxz = 0, first = true;
    for (let st = 0; st < 2500; st++) {
      const al = 3.4e-3 * S.Z ** 0.67 / E, sig = 5.21e-21 * (S.Z * S.Z / (E * E)) * (4 * Math.PI / (al * (1 + al))) * ((E + 511) / (E + 1024)) ** 2, lam = S.A / (NAv * S.rho * sig) * 1e7; // нм
      let u = r(); if (u < 1e-12) u = 1e-12; const s = first ? lam * u : -lam * Math.log(u); first = false;
      const nx = x + s * cx, ny = y + s * cy, nz = z + s * cz;
      if (draw) { _cc.copy(cCold).lerp(cMid, clamp(E / S.E0 * 1.6, 0, 1)); if (E / S.E0 > 0.6) _cc.lerp(cHot, (E / S.E0 - 0.6) / 0.4); trj.add(x * S.sc, -z * S.sc, y * S.sc, nx * S.sc, -Math.max(nz, -0.02 / S.sc) * S.sc, ny * S.sc, nz < 0 ? cBS : _cc); }
      x = nx; y = ny; z = nz; if (z < 0) { S.bs++; return; } maxz = Math.max(maxz, z);
      const dEds = -78500 * S.rho * S.Z / (S.A * E) * Math.log(1.166 * (E + 0.85 * S.J) / S.J); E += dEds * s * 1e-7; if (E < 0.05 || !Number.isFinite(E)) break;
      const R2 = r(), cph = 1 - 2 * al * R2 / (1 + al - R2), sph = Math.sqrt(Math.max(0, 1 - cph * cph)), ps = TAU * r(), cps = Math.cos(ps), sps = Math.sin(ps);
      if (Math.abs(cz) > 0.99999) { cx = sph * cps; cy = sph * sps; cz = Math.sign(cz) * cph; }
      else { const q = Math.sqrt(1 - cz * cz), ox = cx, oy = cy, oz = cz; cx = ox * cph + sph * (ox * oz * cps - oy * sps) / q; cy = oy * cph + sph * (oy * oz * cps + ox * sps) / q; cz = oz * cph - sph * q * cps; }
    }
    S.depth.push(maxz); S.lat = Math.max(S.lat, Math.hypot(x, y));
  }
  const etaR = (Z) => -0.0254 + 0.016 * Z - 1.86e-4 * Z * Z + 8.3e-7 * Z ** 3;
  let etaPts = [];
  /* ---- TEM ---- */
  let tem = null, Lcal = null;
  const lamE = (kV) => 1.22639 / Math.sqrt(kV * 1e3 * (1 + 0.97848e-6 * kV * 1e3)); // нм
  function temSet() { const r = rng(seed ^ 0x7e7), keys = ["Ag", "Pt", "Cu", "Ni", "CeO2", "MgO"]; return { dL: (r() - 0.5) * 0.06, unk: keys[(r() * keys.length) | 0] }; }
  let temS = null;
  function temRings(key) { const a = SAMP[key][1], lam = lamE(+P.kv), Lt = +P.Lc * (1 + temS.dL); return HKL.map(([h, s, I]) => { const d = a / Math.sqrt(s); return { h, s, I: key === "MgO" && h === "111" ? 8 : I, d, R: lam * Lt / d }; }).filter((q) => q.R < 32); }
  function temMeasure(key, calib) {
    const r = rng(seed ^ 0x51 ^ (calib ? 0x99 : 0)), rings = temRings(key), lam = lamE(+P.kv), Lu = calib ? +P.Lc : Lcal ?? +P.Lc;
    const meas = rings.map((q) => ({ ...q, Rm: q.R * (1 + 0.004 * r.g()) })), R1 = meas[0].Rm, seq = HKL.map((h) => h[1] / 3);
    meas.forEach((q) => { const rat = (q.Rm / R1) ** 2; let bi = 0; seq.forEach((v, i) => { if (Math.abs(v - rat) < Math.abs(seq[bi] - rat)) bi = i; }); q.hm = HKL[bi][0]; q.sm = HKL[bi][1]; q.dm = lam * Lu / q.Rm; q.am = q.dm * Math.sqrt(q.sm); });
    const am = meas.reduce((s, q) => s + q.am, 0) / meas.length; let best = null; for (const k in SAMP) { const e = Math.abs(SAMP[k][1] / am - 1); if (!best || e < best.e) best = { k, e }; }
    return { key, meas, am, best, Lu, lam, calib };
  }
  /* ---- сегментчлэл ---- */
  const IMG = new Float32Array(IW * IH), BIN = new Uint8Array(IW * IH), PAR = new Int32Array(IW * IH), AREA = new Int32Array(IW * IH), EDGE = new Uint8Array(IW * IH), BX0 = new Int16Array(IW * IH), BX1 = new Int16Array(IW * IH), BY0 = new Int16Array(IW * IH), BY1 = new Int16Array(IW * IH), LAB = new Int32Array(IW * IH);
  const [icv, ictx] = canvas(IW, IH), idat = ictx.createImageData(IW, IH);
  let segT = null, segR = null;
  function segGen() {
    const r = rng(seed ^ 0x2468), px = +P.px, n = +P.np | 0, d50 = +P.d50, lsg = Math.log(+P.sg); const parts = [];
    for (let i = 0; i < n; i++) parts.push({ x: r() * IW, y: r() * IH, d: d50 * Math.exp(lsg * r.g()) });
    for (let y = 0; y < IH; y++) for (let x = 0; x < IW; x++) IMG[y * IW + x] = 196 + 22 * (x / IW - 0.5) - 12 * (y / IH);
    for (const p of parts) { const rp = p.d / 2 / px; if (rp < 0.6) continue; const x0 = Math.max(0, Math.floor(p.x - rp)), x1 = Math.min(IW - 1, Math.ceil(p.x + rp)), y0 = Math.max(0, Math.floor(p.y - rp)), y1 = Math.min(IH - 1, Math.ceil(p.y + rp));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const q = ((x - p.x) ** 2 + (y - p.y) ** 2) / (rp * rp); if (q < 1) { const i = y * IW + x; IMG[i] = Math.min(IMG[i], 196 - 110 * Math.sqrt(1 - q) - 18); } } }
    for (let i = 0; i < IW * IH; i++) IMG[i] = clamp(IMG[i] + 11 * r.g(), 0, 255);
    segT = { parts, px }; segR = null;
  }
  function otsu() { const h = new Float64Array(256); for (let i = 0; i < IW * IH; i++) h[IMG[i] | 0]++; let sum = 0; for (let t = 0; t < 256; t++) sum += t * h[t]; let wB = 0, sB = 0, best = 0, bt = 128; const tot = IW * IH;
    for (let t = 0; t < 256; t++) { wB += h[t]; if (!wB) continue; const wF = tot - wB; if (!wF) break; sB += t * h[t]; const mB = sB / wB, mF = (sum - sB) / wF, v = wB * wF * (mB - mF) ** 2; if (v > best) { best = v; bt = t; } } return bt; }
  function segment() {
    const thr = P.otsu ? otsu() : +P.thr, px = segT.px; for (let i = 0; i < IW * IH; i++) { BIN[i] = IMG[i] < thr ? 1 : 0; PAR[i] = BIN[i] ? i : -1; }
    const find = (x) => { while (PAR[x] !== x) { PAR[x] = PAR[PAR[x]]; x = PAR[x]; } return x; }, uni = (a, b) => { a = find(a); b = find(b); if (a !== b) { if (a < b) PAR[b] = a; else PAR[a] = b; } };
    for (let y = 0; y < IH; y++) for (let x = 0; x < IW; x++) { const i = y * IW + x; if (!BIN[i]) continue; if (x > 0 && BIN[i - 1]) uni(i, i - 1); if (y > 0) { if (BIN[i - IW]) uni(i, i - IW); if (x > 0 && BIN[i - IW - 1]) uni(i, i - IW - 1); if (x < IW - 1 && BIN[i - IW + 1]) uni(i, i - IW + 1); } }
    AREA.fill(0); EDGE.fill(0);
    for (let y = 0; y < IH; y++) for (let x = 0; x < IW; x++) { const i = y * IW + x; if (!BIN[i]) { LAB[i] = -1; continue; } const rt = find(i); LAB[i] = rt;
      if (!AREA[rt]) { BX0[rt] = BX1[rt] = x; BY0[rt] = BY1[rt] = y; } AREA[rt]++; if (x < BX0[rt]) BX0[rt] = x; if (x > BX1[rt]) BX1[rt] = x; if (y < BY0[rt]) BY0[rt] = y; if (y > BY1[rt]) BY1[rt] = y; if (!x || !y || x === IW - 1 || y === IH - 1) EDGE[rt] = 1; }
    const ds = []; let nEdge = 0, nAgg = 0, nSmall = 0;
    for (let i = 0; i < IW * IH; i++) { if (!AREA[i]) continue; if (AREA[i] < 5) { nSmall++; continue; } if (EDGE[i]) { nEdge++; continue; } const fill = AREA[i] / ((BX1[i] - BX0[i] + 1) * (BY1[i] - BY0[i] + 1)); if (fill < 0.6) nAgg++; ds.push({ d: 2 * Math.sqrt(AREA[i] / Math.PI) * px, agg: fill < 0.6 }); }
    const st = (arr) => { if (!arr.length) return null; const v = arr.map((o) => o.d).sort((a, b) => a - b), q = (p) => v[clamp(Math.round(p * (v.length - 1)), 0, v.length - 1)], ln = v.map(Math.log), m = ln.reduce((s, x) => s + x, 0) / v.length, sd = Math.sqrt(ln.reduce((s, x) => s + (x - m) ** 2, 0) / Math.max(1, v.length - 1));
      return { n: v.length, mean: v.reduce((s, x) => s + x, 0) / v.length, d10: q(0.1), d50: q(0.5), d90: q(0.9), sg: Math.exp(sd), gm: Math.exp(m) }; };
    const tv = segT.parts.map((p) => ({ d: p.d })).filter((p) => p.d / px >= 1.2);
    segR = { thr, all: st(ds), single: st(ds.filter((o) => !o.agg)), truth: st(tv), nEdge, nAgg, nSmall, ds };
    const pal = [[59, 130, 246], [16, 185, 129], [245, 158, 11], [236, 72, 153], [139, 92, 246], [20, 184, 166]];
    for (let i = 0; i < IW * IH; i++) { const v = IMG[i], j = i * 4, l = LAB[i]; if (l >= 0 && AREA[l] >= 5) { const c = EDGE[l] ? [120, 120, 120] : pal[l % 6]; idat.data[j] = v * 0.45 + c[0] * 0.55; idat.data[j + 1] = v * 0.45 + c[1] * 0.55; idat.data[j + 2] = v * 0.45 + c[2] * 0.55; } else { idat.data[j] = idat.data[j + 1] = idat.data[j + 2] = v; } idat.data[j + 3] = 255; }
    ictx.putImageData(idat, 0, 0); return segR;
  }
  function segRaw() { for (let i = 0; i < IW * IH; i++) { const v = IMG[i], j = i * 4; idat.data[j] = idat.data[j + 1] = idat.data[j + 2] = v; idat.data[j + 3] = 255; } ictx.putImageData(idat, 0, 0); }

  /* ---- дэлгэц ---- */
  function drawMon() {
    const c = mon1.ctx, W = mon1.W, H = mon1.H; c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
    if (tech === "afm") {
      if (!afm) { txt(c, "AFM: «Скан хийх» — 200 нм шугаман скан (tapping)", 30, 40, { f: F(24), c: "#f8fafc" }); mon1.refresh(); return; }
      const n = scanX < 0 ? AX : clamp(Math.round(scanX), 1, AX), ym = Math.max(10, +P.dp * 1.25), pi = [], pt = [];
      for (let i = 0; i < AX; i += 2) pt.push([xa(i), sx[i]]); for (let i = 0; i < n; i += 2) pi.push([xa(i), img[i]]);
      const g = graph(c, 0, 0, W, H, { xr: [-100, 100], yr: [-2, ym], xl: "x, нм", yl: `z, нм (R_зонд = ${afm.R} нм)`, s: [{ p: pt, c: "#94a3b8", w: 3 }, { p: pi, c: "#22d3ee", w: 3 }] });
      if (n < AX) { const R = afm.R, x0 = xa(n), z0 = img[n - 1]; c.strokeStyle = "#f472b6"; c.lineWidth = 2; c.beginPath(); for (let k = -60; k <= 60; k++) { const x = x0 + k * 0.5, a = Math.abs(x - x0), al = +P.half * D2R, xt = R * Math.cos(al), h = a <= xt ? R - Math.sqrt(Math.max(0, R * R - a * a)) : R - R * Math.sin(al) + (a - xt) / Math.tan(al); if (k === -60) c.moveTo(g.tx(x), g.ty(z0 + h)); else c.lineTo(g.tx(x), g.ty(z0 + h)); } c.stroke(); }
      txt(c, "саарал — бодит гадаргуу, цэнхэр — AFM дүрс, ягаан — зонд", W - 24, 22, { f: F(17, 600), a: "right", c: "#cbd5e1" });
    } else if (tech === "sem") {
      const S = sem; txt(c, `SEM Монте-Карло: ${P.mat}, E₀ = ${P.E0} кэВ`, 24, 34, { f: F(26), c: "#f8fafc" });
      if (S) { const d = S.depth.slice().sort((a, b) => a - b), R95 = d.length ? d[Math.floor(0.95 * (d.length - 1))] : 0;
        const L = [["Электрон", `${S.n} / ${NE}`], ["Ойсон электрон η (MC)", nf(S.bs / Math.max(1, S.n), 3)], ["η (Ройтер, туршлагын)", nf(etaR(S.Z), 3)], ["Нэвтрэлтийн гүн (95 %)", sci(R95 / 1000, 3) + " мкм"], ["Канаяа–Окаяама R_KO", sci(S.RKO / 1000, 3) + " мкм"], ["Хажуугийн тархалт (их)", sci(S.lat / 1000, 3) + " мкм"]];
        L.forEach(([k, v], i) => { txt(c, k, 30, 100 + i * 60, { f: F(20, 600), c: "#94a3b8" }); txt(c, v, W - 30, 100 + i * 60, { f: F(24, 800), a: "right", c: "#f8fafc" }); }); }
      else txt(c, "«MC эхлүүлэх» — электрон бүрийн замыг загварчилна", 30, 100, { f: F(20), c: "#94a3b8" });
    } else if (tech === "tem") {
      const cx = H / 2, cy = H / 2, sc = (H / 2 - 10) / 32; c.fillStyle = "#020617"; c.fillRect(0, 0, H, H);
      const key = P.samp === "unk" ? temS.unk : P.samp; if (has(SAMP, key)) { const rings = temRings(key), r = rng(seed ^ 0xc0);
        for (const q of rings) { const R = q.R * sc, a = clamp(q.I / 100, 0.15, 1); c.strokeStyle = `rgba(190,242,100,${0.25 + 0.5 * a})`; c.lineWidth = 3; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.stroke(); c.fillStyle = `rgba(236,252,203,${0.5 + 0.5 * a})`; for (let k = 0; k < 40 * a + 10; k++) { const t = TAU * r(); c.fillRect(cx + R * Math.cos(t) - 1.5, cy + R * Math.sin(t) - 1.5, 3, 3); } } }
      c.fillStyle = "#d9f99d"; c.beginPath(); c.arc(cx, cy, 7, 0, TAU); c.fill(); c.fillStyle = "#1e293b"; c.fillRect(cx - 4, cy, 8, H / 2);
      txt(c, `λ = ${nf(lamE(+P.kv) * 1000, 3)} пм, L = ${P.Lc} мм`, 12, 20, { f: F(17, 600), c: "#bef264" });
      const sx2 = H + 20; txt(c, `SAED: ${P.samp === "unk" ? "үл мэдэгдэх дээж" : SAMP[P.samp][0]}`, sx2, 34, { f: F(24), c: "#f8fafc" });
      if (tem) { txt(c, "hkl     R, мм     d, нм     a, нм", sx2, 80, { f: F(18, 700), c: "#94a3b8" }); tem.meas.slice(0, 8).forEach((q, i) => txt(c, `${q.hm}   ${nf(q.Rm, 2)}   ${nf(q.dm, 4)}   ${nf(q.am, 4)}`, sx2, 114 + i * 36, { f: F(19, 600), c: "#e2e8f0" }));
        txt(c, `ā = ${nf(tem.am, 4)} нм → ${SAMP[tem.best.k][0]} (${nf(tem.best.e * 100, 1)} %)`, sx2, H - 60, { f: F(20, 800), c: "#bef264" }); }
      txt(c, Lcal ? `Калибровк: L = ${nf(Lcal, 1)} мм` : "Калибровкгүй (нэрлэсэн L)", sx2, H - 24, { f: F(18, 600), c: Lcal ? "#86efac" : "#fbbf24" });
    } else {
      c.imageSmoothingEnabled = false; c.drawImage(icv, 10, 10, H - 20, H - 20); c.imageSmoothingEnabled = true;
      const sx2 = H + 10; txt(c, `Талбай ${nf(IW * +P.px, 0)} × ${nf(IH * +P.px, 0)} нм, ${P.px} нм/пикс`, sx2, 30, { f: F(18, 600), c: "#cbd5e1" });
      if (segR && segR.all) { const s = segR.all, t = segR.truth; const L = [["Босго", `${segR.thr}${P.otsu ? " (Оцу)" : ""}`], ["Тоолсон ширхэг", s.n], ["Хүрээнд хүрсэн (хасав)", segR.nEdge], ["Нийлсэн (агломерат)", segR.nAgg], ["d50 хэмжсэн / бодит", `${nf(s.d50, 1)} / ${nf(t ? t.d50 : NaN, 1)} нм`], ["σg хэмжсэн / бодит", `${nf(s.sg, 2)} / ${nf(t ? t.sg : NaN, 2)}`], ["D10 / D90", `${nf(s.d10, 1)} / ${nf(s.d90, 1)} нм`]];
        L.forEach(([k, v], i) => { txt(c, k, sx2, 74 + i * 52, { f: F(18, 600), c: "#94a3b8" }); txt(c, String(v), W - 16, 74 + i * 52, { f: F(20, 800), a: "right", c: "#f8fafc" }); }); }
      else txt(c, "«Сегментчлэх» — босго, холбогдсон бүрэлдэхүүн", sx2, 80, { f: F(18), c: "#94a3b8" });
    }
    mon1.refresh();
  }
  function chartFor() {
    if (tech === "afm") { X.chartCfg({ x: "x, нм", y: "z, нм", type: "line", series: [{ n: "Бодит гадаргуу", c: "#64748b" }, { n: "AFM дүрс", c: "#0891b2" }] }); if (afm && scanX < 0) { const a = [], b = []; for (let i = 0; i < AX; i += 2) { a.push([xa(i), sx[i]]); b.push([xa(i), img[i]]); } X.plotSet(0, a); X.plotSet(1, b); } }
    else if (tech === "sem") { X.chartCfg({ x: "Атомын дугаар Z", y: "Ойсон электроны коэффициент η", type: "both", series: [{ n: "Монте-Карло", c: "#e11d48" }, { n: "Ройтер (туршлагын)", c: "#2563eb" }] }); X.plotSet(0, etaPts); const r = []; for (let z = 4; z <= 82; z += 2) r.push([z, etaR(z)]); X.plotSet(1, r); }
    else if (tech === "tem") { X.chartCfg({ x: "√(h² + k² + l²)", y: "1/d, нм⁻¹", type: "both", series: [{ n: "Хэмжсэн цагираг", c: "#16a34a" }] }); if (tem) X.plotSet(0, tem.meas.map((q) => [Math.sqrt(q.sm), 1 / q.dm])); }
    else { X.chartCfg({ x: "d (ECD), нм", y: "Тоо", type: "line", series: [{ n: "Хэмжсэн гистограмм", c: "#7c3aed" }, { n: "Бодит тархалт", c: "#64748b" }] }); if (segR && segR.all) { const bw = Math.max(1, +P.d50 / 5), h = new Map(), ht = new Map(); for (const o of segR.ds) { const b = Math.floor(o.d / bw); h.set(b, (h.get(b) || 0) + 1); } for (const p of segT.parts) { const b = Math.floor(p.d / bw); ht.set(b, (ht.get(b) || 0) + 1); } const mx = Math.max(...h.keys(), ...ht.keys(), 1), a = [], b = []; for (let k = 0; k <= mx; k++) { a.push([(k + 0.5) * bw, h.get(k) || 0]); b.push([(k + 0.5) * bw, ht.get(k) || 0]); } X.plotSet(0, a); X.plotSet(1, b); } }
  }
  const LOOK = { afm: [[-5.3, 1.6, 0.6], 7.5], sem: [[-0.4, 1.9, 0.6], 9], tem: [[0.4, 2.6, -1.6], 11], seg: [[4.5, 2.6, -1.5], 7.5] };
  function setTech(first) {
    tech = has(TECH, P.tech) ? P.tech : "afm"; for (const k in PK) showP(PK[k], k === tech); if (tech === "seg") showP(["thr"], !P.otsu);
    ebeam.visible = tech === "sem"; trg.visible = cube.visible = tech === "sem"; phM.color.copy(X.col(tech === "tem" ? "#4ade80" : "#14532d")); cant.visible = true;
    if (tech === "seg" && !segT) { segGen(); segRaw(); }
    if (!first) X.look(LOOK[tech][0], LOOK[tech][1]); chartFor(); drawMon();
  }
  const gm = gate(8);

  const I = {
    title: "Нано микроскопын зарчим ба дүрсний тоон шинжилгээ: AFM конволюц, SEM эзэлхүүн, TEM дифракц, сегментчлэл",
    goal: "Микроскопын дүрс нь дээжийн <b>хэмжилт биш, багажийн хариу</b> гэдгийг тоогоор батлах: AFM-д зондын радиусаар ширхэг «өргөсөхийг» (морфологийн тэлэлт) тооцож засварлах; SEM-д электроны замыг <b>Монте-Карло</b>-гоор загварчилж ойсон электроны коэффициент η ба харилцан үйлчлэлийн гүнийг хурдасгах хүчдэл, Z-ээс хамааруулах; TEM-ийн <b>SAED цагираг</b>-аас d-зай, торны тогтмолыг олж дээжийг таних (камерын тогтмолыг Au эталоноор калибровклох); TEM зургийг <b>босго ба холбогдсон бүрэлдэхүүн</b>-ээр сегментчилж ширхэгийн хэмжээний тархалтыг (ISO 13322-1) гаргах.",
    kit: ["Атомын хүчний микроскоп (tapping, Si зонд R = 2–60 нм)", "Растр электрон микроскоп (1–30 кВ)", "Нэвтрэх электрон микроскоп (80–300 кВ, SAED, CCD)", "Au поликристалл эталон тор (камерын тогтмолын калибровк)", "Дүрс шинжилгээний ажлын станц (Оцу, union-find)"],
    theory: "<p><b>AFM конволюц:</b> дүрс = гадаргуу ⊕ зонд (морфологийн тэлэлт): z<sub>img</sub>(x) = max<sub>x′</sub>[s(x′) − t(x′ − x)]. Бөмбөрцөг (r) ба бөмбөрцөг зонд (R) — өндөр зөв, харагдах өргөн W ≈ 4√(Rr); засвар r ≈ W²/(16R). Конусын хананы өнцөг α-аас өндөр ширхэгт нэмэлт өргөсөлт. Зонд нь «сохор сэргээлт»-ээр (blind tip reconstruction) эсвэл мэдэгдэх хэмжээтэй эталоноор тодорхойлогдоно.</p>" +
      "<p><b>SEM (Joy-ийн Монте-Карло):</b> дэлгэцлэсэн Резерфордын тархалт α = 3.4·10⁻³Z<sup>0.67</sup>/E, σ = 5.21·10⁻²¹(Z²/E²)·4π/(α(1+α))·((E+511)/(E+1024))² см², чөлөөт гүйлт λ = A/(N<sub>A</sub>ρσ), алхам s = −λ·ln R, cos φ = 1 − 2αR/(1 + α − R); Бетегийн алдагдал dE/ds = −78500·ρZ/(AE)·ln(1.166(E + 0.85J)/J) кэВ/см, J = (9.76Z + 58.5Z<sup>−0.19</sup>)·10⁻³ кэВ. Канаяа–Окаяама: R<sub>KO</sub>(мкм) = 0.0276·A·E<sup>1.67</sup>/(Z<sup>0.889</sup>ρ). Ройтер: η = −0.0254 + 0.016Z − 1.86·10⁻⁴Z² + 8.3·10⁻⁷Z³.</p>" +
      "<p><b>TEM SAED:</b> λ = h/√(2m₀eV(1 + eV/2m₀c²)) (200 кВ-д 2.508 пм); дэлгэц дээрх цагираг R·d = λL (камерын тогтмол). FCC-д hkl бүгд сондгой эсвэл бүгд тэгш: (R<sub>i</sub>/R₁)² = 1, 1.33, 2.67, 3.67, 4… → индекс, a = d√(h² + k² + l²). Нэрлэсэн L нь ±3 %-ийн алдаатай тул эталоноор калибровклоно.</p>" +
      "<p><b>Дүрс шинжилгээ (ISO 13322-1):</b> Оцугийн босго (ангийн хоорондын дисперсийн максимум), 8-холбоост бүрэлдэхүүн (union-find), хүрээнд хүрсэн ширхэгийг хасна, d<sub>ECD</sub> = 2√(A/π). Лог-хэвийн тархалт: d50, σ<sub>g</sub> = exp(s<sub>ln d</sub>); нийлсэн ширхэг тархалтыг том тал руу хазайлгана — watershed эсвэл гараар салгана.</p>",
    safety: "Электрон микроскоп: өндөр хүчдэл (≤ 300 кВ) ба рентген цацраг — хамгаалалтын бүрхүүл, блоклолтыг бүү унтраа; шингэн азотын хүйтэн хавхтай ажиллахдаа нүүрний хамгаалалт, криоген бээлий; AFM-ийн лазер 2-р анги — туяаг шууд бүү хар; нано нунтгийг тор дээр татах шүүгээнд бэлтгэнэ.",
    steps: ["AFM: хоёр өөр радиустай зондоор скан хийж харагдах өргөнийг онолын W = 4√(Rr)-тэй харьцуулна", "SEM: 3 материал ба 2 хүчдэлээр Монте-Карло ажиллуулж η ба гүнийг харьцуулна", "TEM: Au эталоноор камерын тогтмолыг калибровклоно", "TEM: үл мэдэгдэх дээжийн цагирагийг индексжүүлж торны тогтмолоор таних", "Зураг: Оцугийн босгоор сегментчилж d50, σg-г бодит утгатай харьцуулна", "Агломерат ба хүрээний нөлөөг дүгнэнэ"],
    params: [
      { k: "tech", n: "Багаж / шинжилгээ", opts: Object.keys(TECH).map((k) => [k, TECH[k]]), v: "afm" },
      { k: "tipR", n: "AFM: зондын радиус R", u: "нм", min: 2, max: 60, step: 1, v: 10 }, { k: "dp", n: "AFM: ширхэгийн диаметр", u: "нм", min: 5, max: 60, step: 1, v: 20 }, { k: "half", n: "AFM: конусын хагас өнцөг α", u: "°", min: 10, max: 35, step: 1, v: 20 },
      { k: "E0", n: "SEM: хурдасгах хүчдэл E₀", u: "кВ", min: 1, max: 30, step: 1, v: 15 }, { k: "mat", n: "SEM: дээжийн материал", opts: Object.keys(MAT).map((k) => [k, `${k} (Z = ${MAT[k][0]})`]), v: "Si" },
      { k: "kv", n: "TEM: хурдасгах хүчдэл", opts: [["80", "80 кВ"], ["120", "120 кВ"], ["200", "200 кВ"], ["300", "300 кВ"]], v: "200" }, { k: "Lc", n: "TEM: камерын урт L (нэрлэсэн)", u: "мм", min: 150, max: 1200, step: 10, v: 400 },
      { k: "samp", n: "TEM: дээж", opts: [...Object.keys(SAMP).map((k) => [k, SAMP[k][0]]), ["unk", "Үл мэдэгдэх нано нунтаг"]], v: "unk" },
      { k: "d50", n: "Зураг: медиан диаметр d50", u: "нм", min: 5, max: 40, step: 1, v: 14 }, { k: "sg", n: "Зураг: геометр стандарт хазайлт σg", min: 1.05, max: 1.6, step: 0.01, v: 1.25 },
      { k: "np", n: "Зураг: ширхэгийн тоо", min: 30, max: 220, step: 5, v: 110 }, { k: "otsu", n: "Зураг: Оцугийн автомат босго", bool: true, v: true }, { k: "thr", n: "Зураг: гар босго", min: 40, max: 200, step: 1, v: 120 },
      { k: "px", n: "Зураг: пикселийн хэмжээ", u: "нм/пикс", min: 0.2, max: 1.0, step: 0.05, v: 0.5 },
    ],
    actions: [{ k: "run", n: "Хэмжилт хийх (скан / MC / SAED / сегмент)", pri: true, icon: "play" }, { k: "cal", n: "TEM: Au эталоноор калибровк", icon: "check" }, { k: "img", n: "Зураг: шинэ талбай", icon: "shuffle" }],
    chart: { x: "x, нм", y: "z, нм", type: "line", series: [{ n: "Бодит гадаргуу", c: "#64748b" }, { n: "AFM дүрс", c: "#0891b2" }] },
    cols: ["Багаж", "Нөхцөл", "Хэмжсэн", "Онол / бодит", "Үр дүн"],
    view: { pos: [-0.4, 6.0, 12.5], target: [-0.6, 2.0, 0] },
    reset() { seed = newSeed(); afm = null; scanX = -1; sem = null; tem = null; Lcal = null; temS = temSet(); segT = null; segR = null; etaPts = []; trj.clear(); trj.done(); setTech(true); X.result(null); },
    onParam(k) {
      if (k === "tech") { setTech(); return; }
      if (k === "otsu") showP(["thr"], tech === "seg" && !P.otsu);
      if (PK.afm.includes(k)) { afm = null; scanX = -1; } if (PK.sem.includes(k)) { if (sem && !sem.on) { sem = null; trj.clear(); trj.done(); } }
      if (k === "kv" || k === "Lc") { tem = null; Lcal = k === "Lc" ? null : Lcal; } if (k === "samp") tem = null;
      if (k === "d50" || k === "sg" || k === "np" || k === "px") { segGen(); segRaw(); } if ((k === "otsu" || k === "thr") && segR) segment();
      if (tech === "seg" && (k === "otsu" || k === "thr") && segR) chartFor();
      drawMon();
    },
    onAction(k) {
      if (k === "img") { seed = (seed * 1664525 + 1013904223) >>> 0; segGen(); segRaw(); drawMon(); if (tech === "seg") chartFor(); return; }
      if (k === "cal") { const m = temMeasure("Au", true); Lcal = m.meas.reduce((s, q) => s + q.Rm * SAMP.Au[1] / Math.sqrt(q.sm), 0) / m.meas.length / m.lam; X.step(2);
        X.row(["TEM", `Au эталон, ${P.kv} кВ, L_нэр = ${P.Lc} мм`, `λL = ${nf(Lcal * m.lam, 4)} нм·мм`, `L_бодит = ${nf(Lcal, 1)} мм`, `нэрлэсэнээс ${nf((Lcal / +P.Lc - 1) * 100, 2)} %`]);
        X.result(`<b>Камерын тогтмол:</b> Au (a = 0.4078 нм) цагирагуудаас λL = ${nf(Lcal * m.lam, 4)} нм·мм → бодит L = <b>${nf(Lcal, 1)} мм</b> (нэрлэсэн ${P.Lc} мм, зөрүү ${nf((Lcal / +P.Lc - 1) * 100, 2)} %). Одоо үл мэдэгдэх дээжийг хэмжинэ үү.`); drawMon(); return; }
      if (tech === "afm") { afmRun(); scanX = 0; return; }
      if (tech === "sem") { semStart(); return; }
      if (tech === "tem") { if (!temS) temS = temSet(); const key = P.samp === "unk" ? temS.unk : P.samp; tem = temMeasure(key, false); X.step(3); chartFor(); drawMon(); const ok = tem.best.k === key, fit = lfit(tem.meas.map((q) => [Math.sqrt(q.sm), 1 / q.dm]));
        X.row(["TEM", `${P.samp === "unk" ? "үл мэдэгдэх" : SAMP[key][0]}, ${P.kv} кВ, ${Lcal ? "калибровктой" : "нэрлэсэн L"}`, `${tem.meas.length} цагираг, ā = ${nf(tem.am, 4)} нм`, `налалтаас a = ${nf(1 / fit.a, 4)} нм`, `${SAMP[tem.best.k][0]} (${nf(tem.best.e * 100, 1)} %)${ok ? " ✓" : " ✗"}`]);
        X.result(`<b>SAED:</b> (R<sub>i</sub>/R₁)² харьцаагаар ${tem.meas.map((q) => q.hm).join(", ")} гэж индексжүүлэв (FCC). d = λL/R → ā = <b>${nf(tem.am, 4)} нм</b> → <b>${SAMP[tem.best.k][0]}</b>. ${ok ? "Зөв танилаа." : `Буруу таньсан — бодит ${SAMP[key][0]} (a = ${SAMP[key][1]} нм).`} ${Lcal ? "" : "Камерын тогтмолыг калибровклоогүй тул ±3 % хүртэл системийн алдаатай — Ag (0.4086) ба Au (0.4078) мэт ойролцоо торыг ялгахын тулд эхлээд Au эталоноор калибровклоорой."}`); return; }
      if (!segT) segGen(); const r = segment(); chartFor(); drawMon(); if (!r.all) { X.note("Ширхэг олдсонгүй — босгыг өөрчил", true); return; } X.step(4); X.step(5); const s = r.all, t = r.truth, e = (s.d50 / t.d50 - 1) * 100;
      X.row(["Зураг", `босго ${r.thr}${P.otsu ? " (Оцу)" : ""}, ${P.px} нм/пикс`, `n = ${s.n}, d50 = ${nf(s.d50, 1)} нм, σg = ${nf(s.sg, 2)}`, `d50 = ${nf(t.d50, 1)} нм, σg = ${nf(t.sg, 2)}`, `d50 алдаа ${nf(e, 1)} %, агломерат ${r.nAgg}, хүрээ ${r.nEdge}`]);
      X.result(`<b>Сегментчлэл:</b> ${s.n} ширхэг (хүрээнд хүрсэн ${r.nEdge}-ийг ISO 13322-1-ээр хасав), d50 = <b>${nf(s.d50, 1)} нм</b>, σ<sub>g</sub> = ${nf(s.sg, 2)}, D10/D90 = ${nf(s.d10, 1)}/${nf(s.d90, 1)} нм. Бодит d50 = ${nf(t.d50, 1)} нм → алдаа ${nf(e, 1)} %. ${r.nAgg ? `${r.nAgg} нийлсэн бүрэлдэхүүн (дүүргэлт &lt; 0.6) тархалтыг том тал руу хазайлгаж σ<sub>g</sub>-г өсгөнө — ширхэгийн тоог бууруулах эсвэл watershed хэрэглэ.` : ""} ${!P.otsu ? "Гар босго: хэт өндөр бол дэвсгэрийн шуугиан нийлж, хэт бага бол ширхэгийн зах тасарч жижгэрнэ." : ""}`);
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (afm && scanX >= 0) {
        scanX += dt * AX / 3.2; const i = clamp(Math.round(scanX), 0, AX - 1); cant.position.x = -5.3 + xa(i) / 100 * 0.32; cant.position.y = 1.3 + Math.max(0, img[i]) * 0.004;
        if (gm(dt)) drawMon();
        if (scanX >= AX) { scanX = -1; cant.position.set(-5.3, 1.3, 0.6); drawMon(); chartFor(); X.step(0); const rs = afm.res, a = rs.reduce((s, q) => s + q.W, 0) / 3, d = rs.reduce((s, q) => s + q.d, 0) / 3, h = rs.reduce((s, q) => s + q.H, 0) / 3, th = rs.reduce((s, q) => s + q.Wth, 0) / 3, rc = a * a / (16 * afm.R) * 2;
          X.row(["AFM", `R = ${afm.R} нм, α = ${P.half}°, d = ${P.dp} нм`, `H = ${nf(h, 1)} нм, W = ${nf(a, 1)} нм, FWHM = ${nf(rs.reduce((s, q) => s + q.FW, 0) / 3, 1)} нм`, `d = ${nf(d, 1)} нм, W_онол = 4√(Rr) = ${nf(th, 1)} нм`, `засварласан d = W²/(8R) = ${nf(rc, 1)} нм`]);
          X.result(`<b>AFM (R = ${afm.R} нм):</b> өндөр H = ${nf(h, 1)} нм ≈ бодит диаметр ${nf(d, 1)} нм (өндөр конволюцод өртөхгүй), харин харагдах өргөн <b>W = ${nf(a, 1)} нм</b> — ${nf(a / d, 1)} дахин өргөн (онол 4√(Rr) = ${nf(th, 1)} нм). Зондын радиусыг мэдвэл d ≈ W²/(8R) = ${nf(rc, 1)} нм. ${afm.R > d ? "Зонд ширхэгээс том — хажуугийн хэмжээг зөвхөн өндрөөр үнэлнэ (ISO 11952)." : "Хурц зонд (R ≪ r) конволюцыг багасгана."}`); }
      }
      if (sem && sem.on) {
        for (let k = 0; k < (low ? 12 : 25) && sem.n < NE; k++) { semElectron(sem.n < TRJ); sem.n++; } trj.done(); if (gm(dt)) drawMon();
        if (sem.n >= NE) { sem.on = false; drawMon(); const S = sem, eta = S.bs / S.n, d = S.depth.slice().sort((a, b) => a - b), R95 = d[Math.floor(0.95 * (d.length - 1))] || 0; etaPts = etaPts.filter((p) => p[0] !== S.Z); etaPts.push([S.Z, +eta.toFixed(4)]); etaPts.sort((a, b) => a[0] - b[0]); chartFor(); X.step(1);
          X.row(["SEM (MC)", `${P.mat}, E₀ = ${S.E0} кэВ, ${S.n} e⁻`, `η = ${nf(eta, 3)}, R95 = ${sci(R95 / 1000, 3)} мкм`, `η_Ройтер = ${nf(etaR(S.Z), 3)}, R_KO = ${sci(S.RKO / 1000, 3)} мкм`, `R95/R_KO = ${nf(R95 / S.RKO, 2)}`]);
          X.result(`<b>SEM, ${P.mat} (Z = ${S.Z}), ${S.E0} кэВ:</b> ойсон электрон η = <b>${nf(eta, 3)}</b> (Ройтер ${nf(etaR(S.Z), 3)}), харилцан үйлчлэлийн гүн ~${sci(R95 / 1000, 3)} мкм (R<sub>KO</sub> = ${sci(S.RKO / 1000, 3)} мкм). Z өсөхөд η өсөж эзэлхүүн хавтгайрна; E₀ өсөхөд гүн ∝ E<sup>1.67</sup> — нано бүтцийн гадаргууг харахад бага хүчдэл (1–5 кВ), найрлагын (EDS) шинжилгээнд эзэлхүүн том болохыг тооцно.`); }
      }
    },
    read() {
      const r = [["Багаж", TECH[tech]]];
      if (tech === "afm") r.push(["Зонд R / α", `${P.tipR} нм / ${P.half}°`], ["Скан", scanX >= 0 ? nf(scanX / AX * 100, 0) + " %" : afm ? "дууссан" : "—"], ["W_онол = 4√(Rr)", nf(4 * Math.sqrt(+P.tipR * +P.dp / 2), 1), "нм"]);
      if (tech === "sem") r.push(["R_KO", sci(0.0276 * MAT[P.mat][1] * (+P.E0) ** 1.67 / (MAT[P.mat][0] ** 0.889 * MAT[P.mat][2]), 3), "мкм"], ["η (Ройтер)", nf(etaR(MAT[P.mat][0]), 3)], ["MC", sem ? `${sem.n}/${NE}, η = ${nf(sem.bs / Math.max(1, sem.n), 3)}` : "—"]);
      if (tech === "tem") r.push(["λ (релятив)", nf(lamE(+P.kv) * 1000, 3), "пм"], ["Камерын урт (калибровк)", Lcal ? nf(Lcal, 1) : "—", "мм"], ["ā", tem ? nf(tem.am, 4) : "—", "нм"]);
      if (tech === "seg") r.push(["Босго", segR ? segR.thr : "—"], ["d50 хэмжсэн", segR && segR.all ? nf(segR.all.d50, 1) : "—", "нм"], ["σg хэмжсэн", segR && segR.all ? nf(segR.all.sg, 2) : "—"]);
      return r;
    },
    busy: () => (afm != null && scanX >= 0) || (!!sem && sem.on),
    snap: () => ({ seed, cal: Lcal, tem: !!tem, seg: !!segR, eta: etaPts.slice(-20) }),
    load(s) {
      if (!s) return; const ns = (+s.seed >>> 0) || seed;
      if (ns !== seed) { seed = ns; temS = temSet(); afm = null; scanX = -1; segT = null; segR = null; if (tech === "seg") { segGen(); segRaw(); } }
      Lcal = s.cal == null ? null : num(s.cal, 50, 3000, null);
      if (Array.isArray(s.eta)) etaPts = s.eta.slice(0, 20).filter((p) => Array.isArray(p) && Number.isFinite(+p[0]) && Number.isFinite(+p[1])).map((p) => [clamp(+p[0], 1, 100), clamp(+p[1], 0, 1)]);
      if (s.tem && tech === "tem") { const key = P.samp === "unk" ? temS.unk : P.samp; if (has(SAMP, key)) tem = temMeasure(key, false); } else if (!s.tem) tem = null;
      if (s.seg && tech === "seg") { if (!segT) segGen(); segment(); } else if (!s.seg && segR) { segR = null; if (segT) segRaw(); }
      chartFor(); drawMon();
    },
    dispose() { sem = null; afm = null; },
  };
  return I;
};

/* ======================= indent — наноиндентаци: Оливер–Фарр, талбайн функц, ISE, нимгэн үе ======================= */
M.indent = (X) => {
  const P = X.p, EI = 1141, NUI = 0.07, BETA = 1.034, EPS = 0.75;
  // E (ГПа), ν, H₀ (ГПа), h* (нм, Никс–Гао), m (буулгалтын зэрэг), мөлхөлт (h_max-ийн хувь)
  const SI = { E: 165, nu: 0.22, H: 12.0, hs: 0, m: 1.45, cr: 0 };
  const MATI = {
    fs: ["Кварцын шил (эталон)", { E: 72, nu: 0.17, H: 9.0, hs: 0, m: 1.38, cr: 0 }], si: ["Цахиур Si(100)", SI],
    cu: ["Зэс, хатаасан (annealed)", { E: 120, nu: 0.34, H: 1.0, hs: 1500, m: 1.3, cr: 0.012 }], al: ["Хөнгөн цагаан 1100", { E: 70, nu: 0.33, H: 0.45, hs: 900, m: 1.3, cr: 0.015 }],
    au: ["Au үе / Si суурь (зөөлөн үе)", { E: 79, nu: 0.42, H: 1.1, hs: 300, m: 1.35, cr: 0.01 }, SI], tin: ["TiN үе / ган суурь (хатуу үе)", { E: 450, nu: 0.25, H: 24, hs: 0, m: 1.42, cr: 0 }, { E: 210, nu: 0.3, H: 4.0, hs: 500, m: 1.3, cr: 0.005 }],
  };
  const NP = 460, tT = new Float64Array(NP), hT = new Float64Array(NP), pT = new Float64Array(NP);
  let seed = 1, mat = MATI.fs, run = null, data = null, res = null, C1 = null, ser = [], serE = [], imps = [], site = 0;
  const Er = (E, nu) => 1 / ((1 - nu * nu) / E + (1 - NUI * NUI) / EI);
  const hb = () => 0.0622 * +P.Rt;
  const Atrue = (hc) => 24.5 * (hc + hb()) ** 2;
  // h_c-ийн гүнд үйлчлэх үр дүнтэй H ба E_r (нимгэн үе: суурийн жин exp(−t/(4h)) — модуль, exp(−t/(1.5h)) — хатуулаг; сургалтын)
  function eff(hc) {
    const f = mat[1], H = f.H * Math.sqrt(1 + f.hs / Math.max(hc, 1)); let er = Er(f.E, f.nu);
    if (!mat[2]) return { H, er };
    const s = mat[2], t = +P.tf, wE = Math.exp(-t / (4 * Math.max(hc, 1))), wH = Math.exp(-t / (1.5 * Math.max(hc, 1))), Hs = s.H * Math.sqrt(1 + s.hs / Math.max(hc, 1));
    er = 1 / ((1 - wE) / er + wE / Er(s.E, s.nu)); return { H: H + (Hs - H) * wH, er };
  }
  function forward(Pm) {
    let lo = 0.1, hi = 50000; for (let k = 0; k < 80; k++) { const mid = (lo + hi) / 2, e = eff(mid); if (e.H * 1e-6 * Atrue(mid) > Pm) hi = mid; else lo = mid; }
    const hc = (lo + hi) / 2, e = eff(hc), A = Atrue(hc), S = 2 * BETA / Math.sqrt(Math.PI) * e.er * 1e-6 * Math.sqrt(A), hmax = hc + EPS * Pm / S, m = mat[2] && +P.tf < 3 * hc ? lerp(mat[1].m, mat[2].m, 0.4) : mat[1].m, hf = hmax - m * Pm / S;
    return { hc, A, S, hmax, hf, m, H: e.H, er: e.er };
  }
  // туршилтын өгөгдөл: ачаалал 10 с, хадгалалт 5 с, 10 % хүртэл буулгалт 10 с, дрифтийн хадгалалт 20 с
  function synth(Pm, sd, out) {
    const r = rng(sd), f = forward(Pm), vd = +P.vd, cr = (mat[1].cr || 0) * f.hmax, n = NP; let i = 0;
    for (let k = 0; k < n; k++) {
      const t = k * 0.1; let p, h;
      if (t <= 10) { p = Pm * t / 10; h = f.hmax * Math.sqrt(p / Pm); }
      else if (t <= 15) { p = Pm; h = f.hmax + cr * Math.log(1 + (t - 10)) / Math.log(6); }
      else if (t <= 25) { p = Pm * (1 - 0.9 * (t - 15) / 10); h = f.hf + (f.hmax + cr - f.hf) * Math.pow(p / Pm, 1 / f.m); }
      else { p = 0.1 * Pm; h = f.hf + (f.hmax + cr - f.hf) * Math.pow(0.1, 1 / f.m); }
      out.t[i] = t; out.h[i] = h + vd * t + 0.25 * r.g(); out.p[i] = Math.max(0, p + 0.0004 * r.g()); i++;
    }
    out.n = i; out.f = f; out.Pm = Pm; return out;
  }
  // Оливер–Фарр: дрифт засвар → буулгалтын 25–95 %-д P = α(h − h_f)^m (h_f-ийн сүлжээн хайлт + ln–ln регресс) → S, h_c, A, H, E_r, E
  function analyse(D) {
    const n = D.n, t = D.t, Pm = D.Pm; let vd = 0;
    if (P.dc) { const pts = []; for (let i = 0; i < n; i++) if (t[i] >= 27) pts.push([t[i], D.h[i]]); const f = lfit(pts); vd = fin(f.a); }
    const h = (i) => D.h[i] - vd * t[i]; let hmax = -1e9; for (let i = 0; i < n; i++) if (t[i] >= 14 && t[i] <= 15.05) hmax = Math.max(hmax, h(i));
    const up = []; for (let i = 0; i < n; i++) if (t[i] > 15 && t[i] <= 25 && D.p[i] >= 0.25 * Pm && D.p[i] <= 0.95 * Pm) up.push([h(i), D.p[i]]);
    if (up.length < 5) return null; const hlo = Math.min(...up.map((q) => q[0])); let best = null;
    for (let k = 1; k <= 90; k++) { const hf = hlo - (hmax - hlo) * 4 * k / 90; const L = up.map(([x, p]) => [Math.log(x - hf), Math.log(Math.max(p, 1e-9))]), f = lfit(L); let sse = 0; for (const [x, y] of L) sse += (y - f.a * x - f.b) ** 2; if (!best || sse < best.sse) best = { hf, m: f.a, al: Math.exp(f.b), sse }; }
    const S = best.m * best.al * Math.pow(hmax - best.hf, best.m - 1), hc = hmax - EPS * Pm / S, A = C1 != null ? 24.5 * hc * hc + C1 * hc : 24.5 * hc * hc;
    const H = Pm / A * 1e6, er = Math.sqrt(Math.PI) * S / (2 * BETA * Math.sqrt(A)) * 1e6, nu = mat[1].nu, E = (1 - nu * nu) / (1 / er - (1 - NUI * NUI) / EI);
    return { vd, hmax, hf: best.hf, m: best.m, al: best.al, S, hc, A, H, er, E, Pm };
  }
  /* ---- 3D: наноиндентор ---- */
  const BX = -1.2;
  X.add(X.box(4.2, 0.55, 2.8, "#1e293b", { r: 0.35, m: 0.2 }), BX, 0, 0); X.add(X.box(4.0, 0.03, 2.6, "#475569", { r: 0.2, m: 0.3 }), BX, 0.55, 0);
  for (const x of [-2.9, 0.5]) X.add(X.box(0.45, 4.2, 0.6, "#cbd5e1", { r: 0.5 }), BX + x + 1.2, 0.55, -0.6);
  X.add(X.box(4.0, 0.55, 0.7, "#e2e8f0", { r: 0.5 }), BX, 4.7, -0.6);
  const stage = new T.Group(); X.add(stage, BX, 0.58, 0.2);
  stage.add(X.box(1.8, 0.3, 1.6, "#64748b", { m: 0.5, r: 0.35 })); const puck = X.cyl(0.55, 0.55, 0.2, "#94a3b8", { m: 0.6 }); puck.position.y = 0.3; stage.add(puck);
  const [scv, sctx] = canvas(512, 512), stex = ctex(scv); const surf = new T.Mesh(new T.CircleGeometry(0.52, 48), new T.MeshStandardMaterial({ map: stex, roughness: 0.25, metalness: 0.4 })); surf.rotation.x = -Math.PI / 2; surf.position.y = 0.505; stage.add(surf);
  const head = new T.Group(); X.add(head, BX, 0, 0.2);
  const hb1 = X.rbox(0.9, 1.1, 0.9, 0.06, "#0f172a", { r: 0.4 }); hb1.position.y = 3.3; head.add(hb1);
  const shaft = X.cyl(0.06, 0.06, 1.6, "#cbd5e1", { m: 0.8 }); shaft.position.y = 1.72; head.add(shaft);
  const btip = X.cyl(0.001, 0.13, 0.24, "#bae6fd", { seg: 3, m: 0.3, r: 0.1 }); btip.rotation.x = Math.PI; btip.position.y = 1.72; head.add(btip);
  const objL = X.cyl(0.14, 0.18, 0.7, "#334155", { m: 0.6 }); X.add(objL, BX + 1.0, 2.2, 0.2);
  const encl = new T.Mesh(new T.BoxGeometry(5.0, 5.6, 3.2), new T.MeshStandardMaterial({ color: X.col("#e0f2fe"), transparent: true, opacity: 0.06, depthWrite: false, side: T.DoubleSide })); X.add(encl, BX, 2.8, 0);
  const mon1 = mon(X, 4.4, -1.3, -0.35, 4.8, 2.9); const ctrl = X.device({ w: 1.8, h: 1.0, d: 1.2, label: "Хянагч", screen: { w: 1.2, h: 0.4 } }); X.add(ctrl.g, 4.3, 0, 1.8, -0.3);
  X.label("Наноиндентор (Беркович, хаалттай бүрхүүл)", [BX, 5.6, 0]); X.label("Дээжийн ширээ (XY)", [BX, 0.4, 1.6]);
  const headY = (hnm) => 1.085 - 1.48 - clamp(hnm, -500, 3000) * 0.00035; // үзүүрийн оройг дээжийн гадаргуу (y = 1.085) руу; гүнийг томруулж харуулна
  function drawSurf() {
    sctx.fillStyle = mat[2] ? (mat === MATI.au ? "#d6a83a" : "#c8a96a") : mat === MATI.fs ? "#dbeafe" : mat === MATI.si ? "#64748b" : mat === MATI.cu ? "#c2703d" : "#cbd5e1"; sctx.fillRect(0, 0, 512, 512);
    sctx.strokeStyle = "rgba(0,0,0,.15)"; for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) { sctx.strokeRect(96 + i * 80 - 3, 136 + j * 80 - 3, 6, 6); }
    for (const q of imps) { const x = 96 + (q.s % 5) * 80, y = 136 + ((q.s / 5) | 0) * 80, r = clamp(Math.sqrt(q.A) / 450, 4, 34); sctx.fillStyle = "rgba(15,23,42,.65)"; sctx.beginPath(); for (let k = 0; k < 3; k++) { const a = -Math.PI / 2 + k * TAU / 3; k ? sctx.lineTo(x + r * Math.cos(a), y + r * Math.sin(a)) : sctx.moveTo(x + r * Math.cos(a), y + r * Math.sin(a)); } sctx.closePath(); sctx.fill(); }
    stex.needsUpdate = true;
  }
  function drawMon(k) {
    const c = mon1.ctx, W = mon1.W, H = mon1.H; c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
    if (!data) { txt(c, "«Индентаци хийх» — ачаалал–шилжилтийн муруй", 30, 40, { f: F(24), c: "#f8fafc" }); txt(c, `${mat[0]}, P_max = ${P.Pm} мН`, 30, 90, { f: F(20), c: "#94a3b8" }); mon1.refresh(); return; }
    const n = k ?? data.n, pts = []; let hm = 1; for (let i = 0; i < n; i++) { pts.push([data.h[i], data.p[i]]); hm = Math.max(hm, data.h[i]); }
    const s = [{ p: pts, c: "#38bdf8", w: 3 }];
    if (res && k == null) { const fp = []; for (let q = 1; q <= 30; q++) { const p = res.Pm * (0.2 + 0.8 * q / 30); fp.push([res.hf + Math.pow(p / res.al, 1 / res.m), p]); } s.push({ p: fp, c: "#f472b6", w: 3, dash: [7, 5] }); s.push({ p: [[res.hmax - res.Pm / res.S, 0], [res.hmax, res.Pm]], c: "#fbbf24", w: 2 }); }
    const g = graph(c, 0, 0, W * 0.66, H, { xr: [0, hm * 1.08], yr: [0, data.Pm * 1.1], xl: "h, нм", yl: "P, мН", s });
    if (res && k == null) { c.strokeStyle = "#a3e635"; c.setLineDash([5, 5]); c.beginPath(); c.moveTo(g.tx(res.hc), g.ty(0)); c.lineTo(g.tx(res.hc), g.ty(data.Pm)); c.stroke(); c.setLineDash([]); txt(c, "h_c", g.tx(res.hc) + 6, g.ty(data.Pm * 0.5), { f: F(18, 700), c: "#a3e635" }); }
    const sx = W * 0.68; txt(c, "Оливер–Фарр", sx, 34, { f: F(22), c: "#f8fafc" });
    const L = res ? [["h_max", nf(res.hmax, 1) + " нм"], ["h_f / m", `${nf(res.hf, 1)} нм / ${nf(res.m, 2)}`], ["S = dP/dh", nf(res.S * 1000, 1) + " мкН/нм"], ["h_c", nf(res.hc, 1) + " нм"], ["A(h_c)", sci(res.A / 1e6, 3) + " мкм²"], ["H", nf(res.H, 2) + " ГПа"], ["E_r", nf(res.er, 1) + " ГПа"], ["E (ν = " + mat[1].nu + ")", nf(res.E, 1) + " ГПа"], ["Дрифт", nf(res.vd, 3) + " нм/с"]] : [["Явц", run ? nf(run.t / 45 * 100, 0) + " %" : "—"]];
    L.forEach(([a, b], i) => { txt(c, a, sx, 78 + i * 50, { f: F(18, 600), c: "#94a3b8" }); txt(c, b, W - 18, 78 + i * 50, { f: F(20, 800), a: "right", c: "#f8fafc" }); });
    mon1.refresh();
  }
  function setChart() {
    const cv = P.cv;
    if (cv === "Hh") { X.chartCfg({ x: "h_c, нм", y: "H, ГПа", type: "both", series: [{ n: "Хэмжсэн", c: "#e11d48" }, { n: "Никс–Гао загвар H₀√(1 + h*/h)", c: "#64748b" }] }); X.plotSet(0, ser.map((q) => [q.hc, q.H])); const th = []; for (let h = 20; h <= 3000; h *= 1.25) th.push([h, eff(h).H]); X.plotSet(1, th); }
    else if (cv === "Eh") { X.chartCfg({ x: "h_c / t (үеийн зузаанд харьцуулсан гүн)", y: "E_r, ГПа", type: "both", series: [{ n: "Хэмжсэн E_r", c: "#7c3aed" }] }); X.plotSet(0, serE); }
    else { X.chartCfg({ x: "h, нм", y: "P, мН", type: "line", series: [{ n: "Ачаалал–буулгалт", c: "#0284c7" }] }); if (data) { const a = []; for (let i = 0; i < data.n; i += 1) a.push([+data.h[i].toFixed(2), +data.p[i].toFixed(5)]); X.plotSet(0, a); } }
  }
  function newData(Pm, sd) { return synth(Pm, sd, { t: tT, h: hT, p: pT, n: 0 }); }

  const I = {
    title: "Наноиндентаци: Оливер–Фаррын шинжилгээ, талбайн функцийн калибровк, хэмжээний эффект ба нимгэн үе",
    goal: "Берковичийн алмаазан үзүүрээр <b>ачаалал–шилжилтийн муруй</b> бичиж <b>Оливер–Фарр</b>ын аргаар (ISO 14577-1) буулгалтын хатуулаг S, контактын гүн h<sub>c</sub>, талбай A(h<sub>c</sub>), <b>хатуулаг H</b>, бууруулсан модуль <b>E<sub>r</sub></b> ба дээжийн E-г тодорхойлох; үзүүрийн мохоожилтыг <b>кварцын шил</b> эталоноор талбайн функцээр засах; дулааны дрифтийг засах; металлын <b>хэмжээний эффект</b>-ийг (ISE) Никс–Гаогоор тайлбарлах; нимгэн үеийн хэмжилтэд <b>суурийн нөлөө</b> ба 10 %-ийн дүрмийг шалгах.",
    kit: ["Наноиндентор (хүчний мэдрэгч ≤ 50 мН, шилжилтийн нарийвчлал 0.01 нм)", "Берковичийн алмаазан үзүүр (65.3°, E_i = 1141 ГПа, ν_i = 0.07)", "Кварцын шилийн эталон (E = 72 ГПа, H ≈ 9 ГПа)", "Дулаан ба чичиргээ тусгаарлах бүрхүүл, гранит суурь", "Оптик микроскоп (ул мөр байрлуулах), XY ширээ"],
    theory: "<p><b>Оливер–Фарр (1992, 2004), ISO 14577-1:</b> буулгалтын муруйг P = α(h − h<sub>f</sub>)<sup>m</sup>-ээр тохируулж S = dP/dh|<sub>h_max</sub> = mα(h<sub>max</sub> − h<sub>f</sub>)<sup>m−1</sup>; контактын гүн h<sub>c</sub> = h<sub>max</sub> − εP<sub>max</sub>/S (ε = 0.75 Беркович); талбай A = 24.5h<sub>c</sub>² (+ C₁h<sub>c</sub> … — мохоожилт); H = P<sub>max</sub>/A; E<sub>r</sub> = √π·S/(2β√A), β = 1.034; 1/E<sub>r</sub> = (1 − ν²)/E + (1 − ν<sub>i</sub>²)/E<sub>i</sub>.</p>" +
      "<p><b>Талбайн функцийн калибровк (ISO 14577-2):</b> E нь мэдэгдэх кварцын шилд олон ачааллаар A = (√π S/(2βE<sub>r</sub>))² гэж тооцоод A(h<sub>c</sub>) = 24.5h<sub>c</sub>² + C₁h<sub>c</sub>-г тохируулна. Мохоо үзүүрийн (R) тохиолдолд h<sub>b</sub> ≈ 0.062R гүнээр «урт» болж, засваргүй бол жижиг гүнд H, E хэт их гарна.</p>" +
      "<p><b>Дулааны дрифт:</b> 10 % ачаалалд 20 с хадгалж h(t)-ийн налалтаар v<sub>d</sub>-г тооцоод бүх өгөгдлөөс v<sub>d</sub>·t-г хасна. <b>Хэмжээний эффект (Никс–Гао, 1998):</b> H = H₀√(1 + h*/h) — геометрийн хувьд зайлшгүй дислокацын нягт; H² ба 1/h шугаман: налалт H₀²h*, огтлол H₀².</p>" +
      "<p><b>Нимгэн үе:</b> уян орон ул мөрөөс ~5–10 дахин гүн хүрдэг тул E<sub>r</sub> аль хэдийн жижиг гүнд суурийн нөлөөтэй; хатуулагт «10 %-ийн дүрэм» (Бюкле): h<sub>max</sub> ≤ 0.1t. Энд суурийн жинг exp(−t/4h) (модуль), exp(−t/1.5h) (хатуулаг) гэж авсан (сургалтын). Зэргэлдээ ул мөрийн зай ≥ 3 ул мөрийн диаметр (сургалтын шаардлага).</p>",
    safety: "Алмаазан үзүүрийг гараар бүү хүр, дээжийг солихдоо үзүүрийг дээш татсан эсэхийг шалга (мөргөлт үзүүрийг эвдэнэ); хаалттай бүрхүүлийг туршилтын үеэр нээхгүй (дулаан, агаарын урсгал дрифт үүсгэнэ); дээжийг суурьт цианоакрилат/мөнгөн цавуугаар бат наана — бэхлэгдээгүй дээж нэмэлт уян хатан байдал (frame compliance) өгнө.",
    steps: ["Кварцын шил дээр олон ачааллаар талбайн функцийг калибровклоно", "Сонгосон материалд индентаци хийж P–h муруйг бичнэ", "Дрифт засвартай Оливер–Фаррын шинжилгээгээр H, E_r, E-г тооцно", "Ачааллын цувралаар H(h_c)-ийг гаргаж Никс–Гаогоор H₀, h*-г тодорхойлно", "Нимгэн үед h_c/t-ээс E_r-ийн хамаарлыг гаргаж 10 %-ийн дүрмийг шалгана", "Үр дүнг лавлагааны утгатай харьцуулж дүгнэнэ"],
    params: [
      { k: "smp", n: "Дээж", opts: Object.keys(MATI).map((k) => [k, MATI[k][0]]), v: "fs" },
      { k: "Pm", n: "Хамгийн их ачаалал P_max", u: "мН", min: 0.1, max: 20, step: 0.1, v: 5 },
      { k: "tf", n: "Үеийн зузаан t", u: "нм", min: 100, max: 3000, step: 50, v: 800 },
      { k: "Rt", n: "Үзүүрийн мохоожилтын радиус R", u: "нм", min: 20, max: 300, step: 5, v: 100 },
      { k: "vd", n: "Дулааны дрифт", u: "нм/с", min: -0.5, max: 0.5, step: 0.01, v: 0.08 },
      { k: "dc", n: "Дрифт засвар хийх", bool: true, v: true },
      { k: "cv", n: "График", opts: [["ph", "P–h муруй"], ["Hh", "H — h_c (ISE)"], ["Eh", "E_r — h_c/t (нимгэн үе)"]], v: "ph" },
    ],
    actions: [{ k: "ind", n: "Индентаци хийх", pri: true, icon: "play" }, { k: "op", n: "Оливер–Фаррын шинжилгээ", icon: "search" }, { k: "cal", n: "Талбайн функц калибровк (кварц)", icon: "check" }, { k: "ser", n: "Ачааллын цуврал (7 цэг)", icon: "timer" }],
    chart: { x: "h, нм", y: "P, мН", type: "line", series: [{ n: "Ачаалал–буулгалт", c: "#0284c7" }] },
    cols: ["Дээж", "P_max, мН", "h_max, нм", "h_c, нм", "S, мкН/нм", "H, ГПа", "E_r, ГПа", "E, ГПа", "Тайлбар"],
    view: { pos: [1.2, 5.4, 11.6], target: [0.6, 2.4, 0] },
    reset() { seed = newSeed(); mat = MATI[has(MATI, P.smp) ? P.smp : "fs"]; run = null; data = null; res = null; C1 = null; ser = []; serE = []; imps = []; site = 0; head.position.y = 0.6; showP(["tf"], !!mat[2]); drawSurf(); drawMon(); setChart(); X.result(null); },
    onParam(k) {
      if (k === "smp") { mat = MATI[has(MATI, P.smp) ? P.smp : "fs"]; showP(["tf"], !!mat[2]); data = null; res = null; ser = []; serE = []; imps = []; site = 0; drawSurf(); drawMon(); setChart(); return; }
      if (k === "cv") { setChart(); return; }
      if (k === "Rt" || k === "tf") { ser = []; serE = []; }
      if (k === "dc" && data && !run) { res = analyse(data); drawMon(); }
    },
    onAction(k) {
      if (run) { X.note("Индентаци явагдаж байна"); return; }
      if (k === "ind") { seed = (seed * 1664525 + 1013904223) >>> 0; data = newData(+P.Pm, seed); res = null; run = { t: 0 }; if (P.cv !== "ph") X.setParam("cv", "ph"); setChart(); X.plotSet(0, []); return; }
      if (k === "op") { if (!data) { X.note("Эхлээд индентаци хийнэ үү", true); return; } res = analyse(data); drawMon(); setChart(); if (!res) return; const f = data.f, ok = Math.abs(res.H / f.H - 1) < 0.05;
        X.row([P.smp, +P.Pm, +res.hmax.toFixed(1), +res.hc.toFixed(1), +(res.S * 1000).toFixed(2), +res.H.toFixed(3), +res.er.toFixed(1), +res.E.toFixed(1), `${C1 != null ? "калибровктой A" : "идеал A = 24.5h²"}${P.dc ? ", дрифт засвартай" : ""}, m = ${nf(res.m, 2)}`]); X.step(2);
        const film = mat[2] ? `<br>Үе: h<sub>max</sub>/t = ${nf(res.hmax / +P.tf, 2)} ${res.hmax <= 0.1 * +P.tf ? "≤ 0.1 — 10 %-ийн дүрэм хангагдсан (хатуулаг үеийнх)." : "&gt; 0.1 — суурийн нөлөө орсон, P_max-ийг багасга."}` : "";
        X.result(`<b>${mat[0]}, P<sub>max</sub> = ${P.Pm} мН:</b> S = ${nf(res.S * 1000, 1)} мкН/нм, h<sub>c</sub> = ${nf(res.hc, 1)} нм → <b>H = ${nf(res.H, 2)} ГПа</b>, E<sub>r</sub> = ${nf(res.er, 1)} ГПа, <b>E = ${nf(res.E, 1)} ГПа</b> (энэ гүнд бодит H ${nf(f.H, 2)}, E<sub>r</sub> ${nf(f.er, 1)} ГПа). ${ok ? "Хатуулаг 5 %-ийн дотор." : C1 == null && +P.Rt > 40 ? "Зөрүү их — үзүүрийн мохоожилтыг талбайн функцээр засаагүй (кварцаар калибровклоорой)." : !P.dc && Math.abs(+P.vd) > 0.03 ? "Дрифт засваргүй — h-д v·t алдаа нэмэгдсэн." : ""}${film}`); return; }
      if (k === "cal") {
        const keep = mat, pts = []; mat = MATI.fs; const erFs = Er(72, 0.17), sv = C1; C1 = null;
        for (const [i, Pm] of [0.25, 0.5, 1, 2, 4, 8, 16].entries()) { const d = newData(Pm, seed ^ (0xca1 + i)), a = analyse(d); if (a) pts.push([a.hc, (Math.sqrt(Math.PI) * a.S / (2 * BETA * erFs * 1e-6)) ** 2]); }
        mat = keep; let num_ = 0, den = 0; for (const [h, A] of pts) { num_ += (A - 24.5 * h * h) * h; den += h * h; } C1 = den > 0 ? num_ / den : sv; X.step(0);
        X.row(["fs (калибровк)", "0.25–16", "—", `${nf(pts[0][0], 0)}–${nf(pts[pts.length - 1][0], 0)}`, "—", "—", "72 (лавлах)", "—", `A = 24.5h_c² + ${nf(C1, 1)}·h_c (h_b ≈ ${nf(C1 / 49, 1)} нм)`]);
        X.result(`<b>Талбайн функц:</b> кварцын шил дээр 7 ачааллаар A = (√π S/2βE<sub>r</sub>)² → <b>A(h<sub>c</sub>) = 24.5h<sub>c</sub>² + ${nf(C1, 1)}·h<sub>c</sub></b>. C₁/49 ≈ ${nf(C1 / 49, 1)} нм — үзүүрийн мохоожилтын гүн (R ≈ ${nf(C1 / 49 / 0.0622, 0)} нм). Цаашдын шинжилгээ энэ функцийг ашиглана.`); if (data) { res = analyse(data); drawMon(); } return; }
      if (k === "ser") {
        ser = []; serE = []; const Ps = [0.1, 0.25, 0.5, 1, 2, 5, 15];
        for (const [i, Pm] of Ps.entries()) { const d = newData(Pm, seed ^ (0x5e0 + i)), a = analyse(d); if (!a) continue; ser.push({ hc: +a.hc.toFixed(1), H: +a.H.toFixed(3) }); if (mat[2]) serE.push([+(a.hc / +P.tf).toFixed(3), +a.er.toFixed(1)]);
          X.row([P.smp, Pm, +a.hmax.toFixed(1), +a.hc.toFixed(1), +(a.S * 1000).toFixed(2), +a.H.toFixed(3), +a.er.toFixed(1), +a.E.toFixed(1), "цуврал"]); }
        X.step(3); if (mat[2]) X.step(4); data = newData(+P.Pm, seed); res = analyse(data); drawMon();
        const ng = lfit(ser.map((q) => [1 / q.hc, q.H * q.H])), H0 = Math.sqrt(Math.max(ng.b, 1e-9)), hs = ng.a / Math.max(ng.b, 1e-9);
        X.setParam("cv", mat[2] ? "Eh" : "Hh"); setChart();
        X.result(mat[2] ? `<b>Нимгэн үе (t = ${P.tf} нм):</b> h<sub>c</sub>/t өсөхөд E<sub>r</sub> ${nf(serE[0]?.[1], 0)} → ${nf(serE[serE.length - 1]?.[1], 0)} ГПа болж суурийн утга руу шилжинэ. Үеийн шинжийг h<sub>c</sub>/t → 0 руу экстраполяцлах эсвэл h<sub>max</sub> ≤ 0.1t (H) байхаар P<sub>max</sub>-ийг сонгоно; модуль бүр жижиг гүнд нөлөөлөгддөг.`
          : `<b>Никс–Гао:</b> H² = H₀²(1 + h*/h) шугаман тохируулгаас <b>H₀ = ${nf(H0, 2)} ГПа</b>, <b>h* = ${nf(hs, 0)} нм</b> (R² = ${nf(ng.r2, 3)}). ${hs > 100 ? "Металлд жижиг гүнд хатуулаг их (ISE) — бөөн хатуулгийг гүн ул мөрөөр эсвэл H₀-оор илэрхийлнэ." : "Хэмжээний эффект бараг байхгүй (керамик/шил) — жижиг гүн дэх өсөлт нь зөвхөн үзүүрийн мохоожилт; талбайн функцээр засагдана."}`); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (!run) { head.position.y = lerp(head.position.y, data ? 0 : 0.6, Math.min(1, dt * 3)); btip.position.y = 1.72; return; }
      run.t += dt * 10; const k = clamp(Math.round(run.t / 0.1), 1, data.n), h = data.h[k - 1];
      head.position.y = headY(h); if (gm(dt)) { drawMon(k); const a = []; for (let i = 0; i < k; i++) a.push([+data.h[i].toFixed(2), +data.p[i].toFixed(5)]); X.plotSet(0, a); }
      if (run.t >= 45.9) { run = null; imps.push({ s: site, A: data.f.A }); site = (site + 1) % 20; if (imps.length > 20) imps.shift(); drawSurf(); res = null; drawMon(); setChart(); X.step(1); stage.position.x = BX + ((site % 5) - 2) * 0.12; X.note("Индентаци дууслаа — «Оливер–Фаррын шинжилгээ»"); }
    },
    read() {
      const f = forward(+P.Pm);
      return [["Дээж", mat[0]], ["Төлөв", run ? `туршилт ${nf(run.t, 0)}/45 с` : data ? "өгөгдөлтэй" : "бэлэн"], ["E_r (дээж–алмааз)", nf(f.er, 1), "ГПа"], ["Таамаг h_max", nf(f.hmax, 0), "нм"], ["Талбайн функц", C1 != null ? `24.5h² + ${nf(C1, 0)}h` : "идеал 24.5h²"],
        ["H (шинжилгээ)", res ? nf(res.H, 2) : "—", "ГПа"], ["E (шинжилгээ)", res ? nf(res.E, 1) : "—", "ГПа"], ["h_max / t", mat[2] ? nf(f.hmax / +P.tf, 2) : "—"]];
    },
    busy: () => !!run,
    snap: () => ({ seed, C1, d: !!data, r: !!res, imps: imps.map((q) => [q.s, Math.round(q.A)]) }),
    load(s) {
      if (!s) return; seed = (+s.seed >>> 0) || seed; C1 = s.C1 == null ? null : num(s.C1, -1e5, 1e5, null);
      if (Array.isArray(s.imps)) { imps = s.imps.slice(0, 20).filter((q) => Array.isArray(q)).map((q) => ({ s: clamp(q[0] | 0, 0, 19), A: num(q[1], 0, 1e9, 0) })); drawSurf(); }
      if (s.d && !run) { data = newData(+P.Pm, seed); res = s.r ? analyse(data) : null; } else if (!s.d) { data = null; res = null; }
      drawMon(); setChart();
    },
    dispose() { run = null; },
  };
  const gm = gate(8);
  return I;
};

/* ======================= fab — нанофабрикац цэвэр өрөөнд: маршрут, spin, литограф, PVD/CVD, сийлбэр, ISO 14644 ======================= */
M.fab = (X) => {
  const P = X.p, low = isLow(), KB = 8.617e-5, NPT = low ? 500 : 1200;
  const FLOW = { etch: ["clean", "dep", "spin", "bake", "expo", "dev", "etch", "strip", "insp"], lift: ["clean", "spin", "bake", "expo", "dev", "dep", "lift", "insp"] };
  const SN = { clean: "RCA цэвэрлэгээ (SC-1, SC-2, HF)", dep: "Үе хуримтлуулах", spin: "Тодосгогч түрхэх (spin coating)", bake: "Зөөлөн жигнэлт (95 °C, 60 с)", expo: "Экспозиц", dev: "Хөгжүүлэлт (TMAH 2.38 %)", etch: "Сийлбэр", strip: "Тодосгогч арилгах (O₂ плазм)", lift: "Lift-off (ацетон + хэт авиа)", insp: "Хяналт (CD-SEM, профилометр)" };
  // хальс: нэр, арга, Ea (эВ), A (нм/мин), R_mt (нм/мин), T₀ (°C), нойтон сийлбэрийн бодис
  const FILM = { al: ["Al", "pvd", 0, 0, 0, 0, "H₃PO₄ (PAN)"], au: ["Cr/Au", "pvd", 0, 0, 0, 0, "KI/I₂"], sio2: ["SiO₂ (PECVD)", "cvd", 0.3, 2.6e4, 200, 300, "BHF"], sin: ["Si₃N₄ (LPCVD)", "cvd", 1.8, 1.67e9, 30, 780, "H₃PO₄ 160 °C"], poly: ["поли-Si (LPCVD)", "cvd", 1.7, 4e10, 60, 620, "HNO₃/HF"] };
  // тодосгогч: нэр, t@4000 эрг/мин (нм), E_c (мЖ/см²), γ, профайл (°; < 90 — эерэг налуу, > 90 — урвуу)
  const RES = { s1813: ["S1813 (g/h/i)", 1300, 110, 3.0, 84], az: ["AZ 5214E (image reversal)", 1400, 60, 4.0, 97], krf: ["UV6 (KrF CAR)", 600, 22, 8, 88], arf: ["ArF CAR (иммерс)", 150, 28, 10, 89] };
  const TOOL = { contact: ["Маск тулгагч (контакт, i-шугам)", 365, 0], iline: ["i-шугамын степпер (NA 0.6)", 365, 0.6], krf: ["KrF сканнер (NA 0.8)", 248, 0.8], arf: ["ArF иммерс (NA 1.35)", 193, 1.35] };
  const ISOC = (N, d) => 10 ** N * (0.1 / d) ** 2.08;
  const PKV = ["Tc"], PKP = ["pw"];

  /* ---- 3D: цэвэр өрөөний багажууд ---- */
  const TX = { wet: -6.3, spin: -4.0, bake: -2.55, litho: -0.7, dep: 1.8, rie: 4.1, insp: 6.4 }, TZ = 0.9;
  const wet = X.rbox(2.2, 1.0, 1.6, 0.05, "#f8fafc", { r: 0.5 }); X.add(wet, TX.wet, 0, TZ);
  const bathM = new T.MeshStandardMaterial({ color: X.col("#7dd3fc"), transparent: true, opacity: 0.7, roughness: 0.1 });
  for (const dx of [-0.5, 0.5]) { const b = new T.Mesh(new T.BoxGeometry(0.8, 0.05, 1.1), bathM); X.add(b, TX.wet + dx, 1.0, TZ); }
  X.add(X.rbox(1.2, 0.6, 1.2, 0.05, "#e5e7eb", { r: 0.5 }), TX.spin, 0, TZ); X.add(X.cyl(0.5, 0.45, 0.25, "#cbd5e1", { open: true, m: 0.3 }), TX.spin, 0.6, TZ);
  const hp = X.hotplate(); hp.g.scale.set(0.5, 0.5, 0.5); X.add(hp.g, TX.bake, 0, TZ);
  X.add(X.rbox(1.6, 0.9, 1.4, 0.06, "#e2e8f0", { r: 0.5 }), TX.litho, 0, TZ); X.add(X.box(0.3, 1.2, 0.3, "#cbd5e1"), TX.litho, 0.9, TZ - 0.45); X.add(X.rbox(1.2, 0.55, 1.0, 0.06, "#94a3b8", { r: 0.4 }), TX.litho, 2.0, TZ - 0.1);
  const uvM = new T.MeshBasicMaterial({ color: X.col("#a78bfa"), transparent: true, opacity: 0.0, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }); const uv = new T.Mesh(new T.CylinderGeometry(0.3, 0.45, 1.0, 20, 1, true), uvM); X.add(uv, TX.litho, 1.0, TZ);
  X.add(X.cyl(0.62, 0.62, 1.2, "#cbd5e1", { m: 0.7, r: 0.3 }), TX.dep, 0, TZ); X.add(X.sphere(0.62, "#cbd5e1", { m: 0.7, r: 0.3 }), TX.dep, 1.2, TZ);
  const depM = new T.MeshBasicMaterial({ color: X.col("#c084fc"), transparent: true, opacity: 0.15, toneMapped: false }); const depW = new T.Mesh(new T.CircleGeometry(0.22, 24), depM); X.add(depW, TX.dep, 0.75, TZ + 0.625);
  X.add(X.rbox(1.4, 1.1, 1.3, 0.06, "#94a3b8", { m: 0.5, r: 0.35 }), TX.rie, 0, TZ);
  const plM = new T.MeshBasicMaterial({ color: X.col("#e879f9"), transparent: true, opacity: 0.15, toneMapped: false }); const plW = new T.Mesh(new T.CircleGeometry(0.28, 24), plM); X.add(plW, TX.rie, 0.6, TZ + 0.66);
  const ms = X.microscope(); ms.g.scale.set(0.42, 0.42, 0.42); X.add(ms.g, TX.insp, 0, TZ);
  const amber = new T.Mesh(new T.PlaneGeometry(5.4, 3.0), new T.MeshBasicMaterial({ color: X.col("#fbbf24"), transparent: true, opacity: 0.12, depthWrite: false, toneMapped: false })); amber.rotation.x = -Math.PI / 2; X.add(amber, -2.4, 0.01, 0.6);
  const wafer = new T.Group(); X.add(wafer, TX.wet, 1.05, TZ); const wfM = new T.MeshStandardMaterial({ color: X.col("#64748b"), roughness: 0.2, metalness: 0.6 });
  const wf = new T.Mesh(new T.CylinderGeometry(0.4, 0.4, 0.025, 40), wfM); wafer.add(wf);
  const pg = new T.BufferGeometry(), pa = new Float32Array(NPT * 3), r0 = rng(77); for (let i = 0; i < NPT; i++) { pa[i * 3] = -8 + 16 * r0(); pa[i * 3 + 1] = 7 * r0(); pa[i * 3 + 2] = -3 + 6 * r0(); }
  pg.setAttribute("position", new T.BufferAttribute(pa, 3)); pg.setDrawRange(0, 0);
  const pts = new T.Points(pg, new T.PointsMaterial({ color: X.col("#e2e8f0"), size: 0.05, transparent: true, opacity: 0.75, depthWrite: false })); pts.frustumCulled = false; X.g.add(pts);
  const mon1 = mon(X, 1.4, -2.6, 0, 5.4, 2.6);
  X.label("Шар гэрлийн бүс (литограф)", [-2.4, 2.9, 0.8]); X.label("Нойтон ширээ", [TX.wet, 1.6, TZ]); X.label("PVD/CVD камер", [TX.dep, 2.2, TZ]); X.label("RIE", [TX.rie, 1.6, TZ]); X.label("Хяналтын микроскоп", [TX.insp, 2.4, TZ]);

  /* ---- төлөв ---- */
  let seed = 1, room = 1, st = null, mv = null;
  const pc = () => [P.flow === "lift" ? "lift" : "etch"];
  function fresh() { st = { k: 0, flow: FLOW[pc()[0]], done: [], tf: 0, cov: 0, uni: 0, tr: 0, R: 0, dof: 0, res: true, scum: 0, cdR: 0, prof: 90, und: 0, ero: false, cd: 0, lift: null, D0: 0, t: 0, fail: [] }; }
  const film = () => FILM[has(FILM, P.film) ? P.film : "al"], resist = () => RES[has(RES, P.res) ? P.res : "s1813"], tool = () => TOOL[has(TOOL, P.tool) ? P.tool : "contact"];
  function depRate() { const f = film(); if (f[1] === "pvd") return { R: 0.11 * +P.pw * (P.film === "au" ? 0.8 : 1), cov: 0.15, uni: 3 }; const T = +P.Tc + 273.15, ks = f[3] * Math.exp(-f[2] / (KB * T)), R = 1 / (1 / ks + 1 / f[4]); return { R, cov: 0.92, uni: ks < f[4] ? 1 + 4 * (ks / (ks + f[4])) : 5, reg: ks < f[4] ? "урвалаар хязгаарлагдсан" : "масс шилжүүлгээр хязгаарлагдсан" }; }
  const dEc = () => resist()[2] * Math.sqrt(Math.max(st.tr, 50) / resist()[1]);
  function resol() { const tl = tool(); if (!tl[2]) return { R: 1.5 * Math.sqrt(tl[1] * (+P.gap * 1000 + st.tr / 2)), dof: Infinity }; return { R: +P.k1 * tl[1] / tl[2], dof: 0.5 * tl[1] / tl[2] ** 2 }; }
  function doStep(name, silent) {
    const r = rng(seed ^ (st.k * 7919)), conc = ISOC(+P.iso, 0.5) * room; st.D0 += 2e-6 * conc * (name === "clean" ? 0.2 : name === "insp" ? 0.5 : 1); let par = "", out = "", chk = "✓";
    if (name === "clean") { par = "SC-1 75 °C 10 мин, SC-2, 1 % HF 30 с"; out = "органик, металл, төрөлх исэл арилсан"; }
    else if (name === "dep") { const d = depRate(), tm = +P.tdep / d.R; st.tf = +P.tdep * (1 + 0.01 * d.uni * r.g()); st.cov = d.cov; st.uni = d.uni; const f = film();
      par = f[1] === "pvd" ? `${f[0]}, магнетрон ${P.pw} Вт` : `${f[0]}, ${P.Tc} °C (${d.reg})`; out = `R = ${nf(d.R, 1)} нм/мин, ${nf(tm, 1)} мин → t = ${nf(st.tf, 0)} нм ±${nf(d.uni, 1)} %`; chk = `шаталтын бүрхэлт ${nf(d.cov * 100, 0)} %`; }
    else if (name === "spin") { const rs = resist(); st.tr = rs[1] * Math.sqrt(4000 / +P.om) * (1 + 0.012 * r.g()); par = `${rs[0]}, ${P.om} эрг/мин, 30 с`; out = `t = ${nf(st.tr, 0)} нм (∝ ω^−½)`; }
    else if (name === "bake") { par = "95 °C, 60 с, халуун хавтан"; out = "уусгагч ~5 % хүртэл"; }
    else if (name === "expo") { const R = resol(), Ec = dEc(), tl = tool(); st.R = R.R; st.dof = R.dof; st.res = +P.cd >= R.R; const E = +P.dose; st.scum = E >= Ec ? 0 : clamp(resist()[3] * Math.log10(Ec / E), 0, 1); const Es = 1.3 * Ec;
      st.cdR = +P.cd * (1 + 0.22 * Math.log2(E / Es)) * (1 + 0.01 * r.g()); st.prof = resist()[4] - (st.tr > R.dof ? 8 : 0);
      par = `${tl[0]}, λ = ${tl[1]} нм${tl[2] ? `, NA ${tl[2]}, k₁ ${P.k1}` : `, зай ${P.gap} мкм`}, ${E} мЖ/см²`; out = `R = ${nf(R.R, 0)} нм${tl[2] ? `, DOF = ${nf(R.dof, 0)} нм` : ""}, E_c = ${nf(Ec, 0)} мЖ/см²`;
      chk = !st.res ? "ялгагдахгүй (CD < R)" : st.scum > 0.02 ? "дутуу экспозиц" : tl[2] && st.tr > R.dof ? "тодосгогч DOF-оос зузаан" : "✓"; }
    else if (name === "dev") { par = "TMAH 2.38 %, 60 с puddle"; out = !st.res ? "зураас нийлсэн" : st.scum > 0.02 ? `үлдэгдэл ${nf(st.scum * 100, 0)} % (scum)` : `CD_тодосгогч = ${nf(st.cdR, 0)} нм, хананы өнцөг ${nf(st.prof, 0)}°`; chk = !st.res || st.scum > 0.02 ? "алдаа" : "✓"; }
    else if (name === "etch") { const wetE = P.et === "wet", A = wetE ? 0 : 1 - (0.6 * Math.exp(-+P.bias / 60) + 0.02), S = wetE ? 50 : 8 * Math.exp(-+P.bias / 150) + 1.5, ov = +P.over / 100; st.und = (1 - A) * st.tf * (1 + ov); const used = st.tf * (1 + ov) / S; st.ero = used > st.tr * 0.9;
      st.cd = st.cdR + 2 * st.und; par = wetE ? `нойтон, ${film()[6]}, хэт сийлбэр ${P.over} %` : `RIE, хэвийх ${P.bias} Вт, хэт сийлбэр ${P.over} %`; out = `анизотропи A = ${nf(A, 2)}, доод идэгдэл ${nf(st.und, 0)} нм, сонгомол ${nf(S, 1)}:1`; chk = st.ero ? "маск идэгдэж дууссан" : st.scum > 0.02 ? "үлдэгдэл сийлбэрийг хаасан" : "✓"; }
    else if (name === "strip") { par = "O₂ плазм 300 Вт, 5 мин"; out = "тодосгогч арилсан"; }
    else if (name === "lift") { const ok = film()[1] === "pvd" && st.tf < st.tr / 3 && (st.prof > 90 || st.cov < 0.2) && st.res && st.scum <= 0.02; st.lift = ok; st.cd = st.cdR; par = "NMP/ацетон 60 °C, хэт авиа 2 мин"; out = ok ? "металл зөвхөн нүхэнд үлдэв" : "хананы бүрхэлт тасраагүй — «туг» (fence) үлдэв"; chk = ok ? "✓" : "алдаа"; }
    else if (name === "insp") { const cdM = (st.cd || st.cdR) * (1 + 0.01 * r.g()); st.cdM = cdM; const Y = Math.exp(-st.D0 * 1.0); st.Y = Y; par = "CD-SEM 9 цэг, профилометр"; out = `CD = ${nf(cdM, 0)} нм (зорилт ${P.cd}), D₀ = ${sci(st.D0, 2)} см⁻², гарц ${nf(Y * 100, 1)} %`; chk = Math.abs(cdM / +P.cd - 1) <= 0.1 ? "CD ±10 % ✓" : "CD хүлцлээс гадуур"; }
    st.done.push(name); if (!silent) X.row([st.k + 1, SN[name], par, out, chk]); if (chk !== "✓" && !/✓/.test(chk) && name !== "dep") st.fail.push(`${SN[name]}: ${chk}`);
  }
  function score() {
    const cdOK = st.res && st.scum <= 0.02 && !st.ero && (st.lift !== false) && Math.abs(st.cdM / +P.cd - 1) <= 0.1; let s = 0;
    if (st.res) s += 15; if (st.scum <= 0.02) s += 15; if (!st.ero && st.lift !== false) s += 20; if (Math.abs(st.cdM / +P.cd - 1) <= 0.1) s += 30; s += Math.round(20 * clamp(st.Y, 0, 1)); return { s, cdOK };
  }
  /* ---- огтлолын зураг ---- */
  function drawMon() {
    const c = mon1.ctx, W = mon1.W, H = mon1.H; c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
    const fl = st.flow, dn = new Set(st.done); txt(c, `Маршрут: ${P.flow === "lift" ? "lift-off" : "сийлбэр"} · ${film()[0]} · ${resist()[0]}`, 20, 28, { f: F(22), c: "#f8fafc" });
    const gx = 20, gy = 60, gw = 620, gh = H - 90, base = gy + gh - 40, sc = gh * 0.55 / Math.max(800, st.tr + (st.tf || +P.tdep) + 200), pitch = gw / 3.2, cdpx = pitch / 2;
    c.fillStyle = "#475569"; c.fillRect(gx, base, gw, 40); txt(c, "Si суурь", gx + 8, base + 20, { f: F(17), c: "#e2e8f0" });
    const fT = (dn.has("dep") ? Math.max(st.tf, 1) : 0) * sc, rT = (dn.has("spin") ? st.tr : 0) * sc, lift = st.flow === FLOW.lift;
    const sp = (i) => gx + pitch * (i + 0.35); // нүхний зүүн ирмэг (px)
    const wcd = st.cdR && dn.has("dev") ? clamp(cdpx * st.cdR / +P.cd, 4, pitch * 0.9) : cdpx;
    // хальс (сийлбэрийн урсгал: эхэлж; lift-off: хөгжүүлэлтийн дараа)
    if (!lift && fT) { c.fillStyle = "#38bdf8"; c.fillRect(gx, base - fT, gw, fT); if (dn.has("etch") && !st.ero && st.scum <= 0.02) { c.fillStyle = "#0b1220"; const u = clamp(st.und / +P.cd * wcd, 0, pitch * 0.4); for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(sp(i) - u, base - fT); c.lineTo(sp(i) + wcd + u, base - fT); c.lineTo(sp(i) + wcd + u * 0.05, base); c.lineTo(sp(i) - u * 0.05, base); c.closePath(); c.fill(); } } }
    const rBase = lift ? base : base - fT;
    if (rT && !dn.has("strip") && !(dn.has("lift"))) { c.fillStyle = "#f472b6"; c.fillRect(gx, rBase - rT, gw, rT);
      if (dn.has("expo") && !dn.has("dev")) { c.fillStyle = "rgba(250,204,21,.45)"; for (let i = 0; i < 3; i++) c.fillRect(sp(i), rBase - rT, wcd, rT); }
      if (dn.has("dev") && st.res) { const sk = Math.tan((st.prof - 90) * D2R) * rT, left = st.scum * rT; c.fillStyle = "#0b1220"; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(sp(i) + sk, rBase - rT); c.lineTo(sp(i) + wcd - sk, rBase - rT); c.lineTo(sp(i) + wcd, rBase - left); c.lineTo(sp(i), rBase - left); c.closePath(); c.fill(); } }
      if (dn.has("dev") && !st.res) { txt(c, "ялгагдаагүй — зураас нийлсэн", gx + gw / 2, rBase - rT - 16, { f: F(18, 700), a: "center", c: "#fca5a5" }); } }
    if (lift && fT && dn.has("dep")) { c.fillStyle = "#38bdf8"; for (let i = 0; i < 3; i++) c.fillRect(sp(i), base - fT, wcd, fT); if (!dn.has("lift")) c.fillRect(gx, rBase - rT - fT, gw, fT);
      if (dn.has("lift") && st.lift === false) { c.fillStyle = "#7dd3fc"; for (let i = 0; i < 3; i++) { c.fillRect(sp(i) - 3, base - rT * 0.8, 3, rT * 0.8); c.fillRect(sp(i) + wcd, base - rT * 0.8, 3, rT * 0.8); } } }
    txt(c, `t_тодосгогч ${st.tr ? nf(st.tr, 0) : "—"} нм · t_хальс ${st.tf ? nf(st.tf, 0) : "—"} нм · CD ${st.cdM ? nf(st.cdM, 0) : st.cdR ? nf(st.cdR, 0) : "—"} нм`, gx, gy + 10, { f: F(18, 600), c: "#cbd5e1" });
    const sx = 670; fl.forEach((nm, i) => { const d = i < st.k, cur = i === st.k; txt(c, `${d ? "✓" : cur ? "▶" : "·"} ${i + 1}. ${SN[nm]}`, sx, 66 + i * 34, { f: F(17, d || cur ? 700 : 500), c: d ? "#86efac" : cur ? "#fde047" : "#64748b" }); });
    mon1.refresh();
  }
  function setChart() {
    const cv = P.cv, rs = resist();
    if (cv === "cont") { X.chartCfg({ x: "Тун E, мЖ/см² (лог хуваарь: lg E)", y: "Үлдсэн зузаан d/d₀", type: "line", series: [{ n: `${rs[0]} контраст γ = ${rs[3]}`, c: "#db2777" }, { n: "Сонгосон тун", c: "#f59e0b" }] });
      const Ec = st.tr ? dEc() : rs[2], a = []; for (let l = Math.log10(Ec) - 1.2; l <= Math.log10(Ec) + 0.6; l += 0.03) a.push([+l.toFixed(3), clamp(rs[3] * Math.log10(Ec / 10 ** l), 0, 1)]); X.plotSet(0, a); const le = Math.log10(+P.dose); X.plotSet(1, [[le, 0], [le, 1]]); }
    else if (cv === "grove") { X.chartCfg({ x: "1000/T, K⁻¹", y: "Хуримтлалын хурд R, нм/мин", type: "line", logy: true, series: [{ n: "Гроувын загвар", c: "#0891b2" }, { n: "Ажлын цэг", c: "#e11d48" }] }); const f = film(); if (f[1] === "cvd") { const a = []; for (let T = 250; T <= 950; T += 10) { const K = T + 273.15, ks = f[3] * Math.exp(-f[2] / (KB * K)); a.push([+(1000 / K).toFixed(4), 1 / (1 / ks + 1 / f[4])]); } X.plotSet(0, a); const K = +P.Tc + 273.15; X.plotSet(1, [[+(1000 / K).toFixed(4), depRate().R]]); } else { X.plotSet(0, []); X.plotSet(1, []); } }
    else { X.chartCfg({ x: "Эргэлт ω, эрг/мин", y: "Тодосгогчийн зузаан t, нм", type: "line", series: [{ n: `${rs[0]}: t = t₄₀₀₀√(4000/ω)`, c: "#7c3aed" }, { n: "Хэмжсэн", c: "#e11d48" }] }); const a = []; for (let w = 1000; w <= 6000; w += 100) a.push([w, rs[1] * Math.sqrt(4000 / w)]); X.plotSet(0, a); X.plotSet(1, st.tr ? [[+P.om, st.tr]] : []); }
  }
  function showFor() { showP(PKV, film()[1] === "cvd"); showP(PKP, film()[1] === "pvd"); showP(["gap"], P.tool === "contact"); showP(["k1"], P.tool !== "contact"); showP(["bias"], P.flow !== "lift" && P.et !== "wet"); showP(["et", "over"], P.flow !== "lift"); }
  const STOOL = { clean: "wet", dep: "dep", spin: "spin", bake: "bake", expo: "litho", dev: "spin", etch: "rie", strip: "rie", lift: "wet", insp: "insp" };
  function next() {
    if (mv) return; if (st.k >= st.flow.length) { X.note("Маршрут дууссан — «Эхнээс»"); return; }
    const nm = st.flow[st.k], to = nm === "etch" && P.et === "wet" ? "wet" : STOOL[nm]; mv = { nm, x0: wafer.position.x, x1: TX[to], t: 0, run: 0 };
  }
  const SSTEP = { clean: 1, dep: 1, spin: 2, bake: 2, expo: 3, dev: 3, etch: 4, strip: 4, lift: 4, insp: 5 };
  function finishStep(silent) {
    const nm = mv.nm; doStep(nm, silent); st.k++; mv = null; if (!silent) X.step(SSTEP[nm]); drawMon(); if (P.cv === "spin" || P.cv === "cont") setChart();
    wfM.color.copy(X.col(st.done.includes("strip") || st.done.includes("lift") ? (st.tf && P.flow === "etch" ? "#38bdf8" : "#94a3b8") : st.done.includes("spin") ? "#f472b6" : st.done.includes("dep") ? "#38bdf8" : "#64748b"));
    if (st.k >= st.flow.length && !silent) { const sc = score();
      X.result(`<b>Маршрут дууслаа — оноо ${sc.s}/100.</b> CD = ${nf(st.cdM, 0)} нм (зорилт ${P.cd} нм, ${nf((st.cdM / +P.cd - 1) * 100, 1)} %), ялгах чадвар R = ${nf(st.R, 0)} нм, D₀ = ${sci(st.D0, 2)} см⁻² → 1 см² чипийн гарц ${nf(st.Y * 100, 1)} % (Y = e^−D₀A). ${st.fail.length ? "<br>Асуудал: " + st.fail.join("; ") + "." : "Бүх шалгуур хангагдсан."}${P.flow === "lift" && film()[1] === "cvd" ? " CVD хальс хананы дагуу тасралтгүй бүрхэх тул lift-off-д тохиромжгүй — PVD (уур/шүршилт) ашигла." : ""}`); }
  }

  const I = {
    title: "Нанофабрикац цэвэр өрөөнд: литограф, хуримтлал, сийлбэрийн технологийн маршрут ба ISO 14644",
    goal: "Цахиурын ялтсан дээр <b>технологийн маршрут</b>-ыг (сийлбэр эсвэл lift-off) үе шат бүрээр гүйцэтгэх: RCA цэвэрлэгээ, <b>PVD/CVD</b> хуримтлал (Гроувын загвар), <b>spin coating</b> (t ∝ ω<sup>−½</sup>), <b>литограф</b>-ын ялгах чадвар R = k₁λ/NA ба DOF, тодосгогчийн контраст ба тун, хөгжүүлэлт, <b>нойтон/RIE сийлбэр</b>-ийн анизотропи ба сонгомол чанар; эцсийн CD-г ±10 %-д барих; цэвэр өрөөний <b>ISO 14644-1</b> ангиллыг тоосонцрын тоолуураар баталгаажуулж согогийн нягтаас гарцыг тооцох.",
    kit: ["ISO 5 цэвэр өрөө (FFU ламинар урсгал), шар гэрлийн литографын бүс", "Нойтон ширээ (SC-1, SC-2, HF, BHF), spin coater, халуун хавтан", "Маск тулгагч / i-шугамын степпер / KrF, ArF сканнер", "Магнетрон PVD, LPCVD/PECVD камер, RIE (CF₄/O₂)", "CD-SEM, профилометр, тоосонцрын тоолуур (28.3 л/мин)"],
    theory: "<p><b>Spin coating (Мейерхофер):</b> t ≈ K·η<sup>1/3</sup>·ω<sup>−½</sup> → t = t₄₀₀₀√(4000/ω). <b>Литограф:</b> R = k₁λ/NA, DOF = k₂λ/NA² (k₂ ≈ 0.5); контакт/ойртолтын хэвлэлт: b<sub>min</sub> ≈ 1.5√(λ(s + t/2)) (s — маскийн зай). Иммерс ArF: NA = n·sinθ (n<sub>ус</sub> = 1.44) → 1.35.</p>" +
      "<p><b>Тодосгогчийн контраст:</b> эерэг тодосгогчийн үлдэх зузаан d/d₀ = γ·lg(E<sub>c</sub>/E) (E &lt; E<sub>c</sub>), E ≥ E<sub>c</sub> — бүрэн уусна; хэмжээний тун E<sub>size</sub> ≈ 1.3E<sub>c</sub>; хэт тун нүхийг өргөсгөнө. AZ 5214E-ийн «image reversal» горим урвуу налуу (&gt; 90°) хана үүсгэж lift-off-д тохирно.</p>" +
      "<p><b>Хуримтлал:</b> PVD — чиглэлтэй урсгал, алхмын бүрхэлт ~10–20 %; CVD (Гроув): R = (C<sub>g</sub>/N)·k<sub>s</sub>h<sub>g</sub>/(k<sub>s</sub> + h<sub>g</sub>), k<sub>s</sub> = k₀e<sup>−E<sub>a</sub>/kT</sup> — бага T-д урвалаар (жигд, температурт мэдрэмтгий), өндөр T-д масс шилжүүлгээр (урсгалд мэдрэмтгий) хязгаарлагдана; алхмын бүрхэлт ~90 %.</p>" +
      "<p><b>Сийлбэр:</b> анизотропи A = 1 − r<sub>хажуу</sub>/r<sub>босоо</sub> (нойтон A ≈ 0 → доод идэгдэл ≈ гүн), сонгомол S = r<sub>хальс</sub>/r<sub>тодосгогч</sub>; маск хүрэлцэх нөхцөл t<sub>хальс</sub>(1 + хэт сийлбэр)/S &lt; t<sub>тодосгогч</sub>. <b>ISO 14644-1:2015:</b> C<sub>n</sub> = 10<sup>N</sup>·(0.1/D)<sup>2.08</sup> ширхэг/м³ (ISO 5: ≥ 0.5 мкм — 3 520); байршлын тоо талбайгаас (24 м² → 6), дээжийн эзэлхүүн V ≥ 20/C<sub>n</sub>·1000 л. Гарц Y = e<sup>−D₀A</sup> (Пуассон); D₀-г тоосонцрын концентрацтай пропорциональ гэж авсан (сургалтын).</p>",
    safety: "HF — арьсаар нэвчиж ясны кальцитай урвалд ордог: HF-ийн тусгай бээлий, нүүрний хаалт, хормогч, кальцийн глюконатын гель бэлэн; пиранья/SC-1 халуун уусмалыг органик уусгагчаас тусад нь; SiH₄, NH₃ (CVD) — хорт, өөрөө ноцох хий: хийн шүүгээ, алдагдлын мэдрэгч, хоёр хүний дүрэм; шар гэрлийн бүсэд UV-ээс нүдээ хамгаал; цэвэр өрөөний хувцаслалтын дараалал (бүрхүүл → маск → комбинезон → гутал → бээлий).",
    steps: ["Маршрут, хальс, тодосгогч, багажийг сонгож тоосонцрын тоолуураар өрөөний ангиллыг баталгаажуулна", "RCA цэвэрлэгээ ба хальсны хуримтлал (Гроувын муж) хийнэ", "Тодосгогчийн зузааныг ω-оор тохируулж түрхэн жигнэнэ", "R, DOF, E_c-ийг тооцож экспозиц, хөгжүүлэлт хийнэ", "Сийлбэр эсвэл lift-off хийж тодосгогчийг арилгана", "CD-SEM-ээр CD, гарцыг шалгаж оноо авна"],
    params: [
      { k: "flow", n: "Маршрут", opts: [["etch", "Сийлбэрийн (subtractive)"], ["lift", "Lift-off (additive)"]], v: "etch" },
      { k: "film", n: "Хальс", opts: Object.keys(FILM).map((k) => [k, `${FILM[k][0]} — ${FILM[k][1] === "pvd" ? "PVD" : "CVD"}`]), v: "al" },
      { k: "tdep", n: "Хальсны зорилтот зузаан", u: "нм", min: 20, max: 600, step: 10, v: 200 },
      { k: "pw", n: "PVD магнетроны чадал", u: "Вт", min: 100, max: 600, step: 10, v: 300 }, { k: "Tc", n: "CVD температур", u: "°C", min: 250, max: 900, step: 5, v: 620 },
      { k: "res", n: "Тодосгогч", opts: Object.keys(RES).map((k) => [k, RES[k][0]]), v: "s1813" }, { k: "om", n: "Эргэлтийн хурд ω", u: "эрг/мин", min: 1000, max: 6000, step: 100, v: 4000 },
      { k: "tool", n: "Экспозицын багаж", opts: Object.keys(TOOL).map((k) => [k, TOOL[k][0]]), v: "contact" }, { k: "gap", n: "Маскийн зай (контакт)", u: "мкм", min: 0, max: 20, step: 0.5, v: 0 }, { k: "k1", n: "Процессын коэффициент k₁", min: 0.25, max: 0.9, step: 0.01, v: 0.6 },
      { k: "cd", n: "Зорилтот CD (нүхний өргөн)", u: "нм", min: 40, max: 3000, step: 10, v: 2000 }, { k: "dose", n: "Экспозицын тун E", u: "мЖ/см²", min: 5, max: 400, step: 1, v: 150 },
      { k: "et", n: "Сийлбэр", opts: [["rie", "RIE (хуурай, анизотроп)"], ["wet", "Нойтон (изотроп)"]], v: "rie" }, { k: "bias", n: "RIE хэвийх чадал", u: "Вт", min: 20, max: 300, step: 5, v: 120 }, { k: "over", n: "Хэт сийлбэр", u: "%", min: 0, max: 60, step: 5, v: 20 },
      { k: "iso", n: "Цэвэр өрөөний анги ISO", min: 3, max: 8, step: 1, v: 5 },
      { k: "cv", n: "График", opts: [["spin", "Spin curve t(ω)"], ["cont", "Контрастын муруй"], ["grove", "Гроув: R(1/T)"]], v: "spin" },
    ],
    actions: [{ k: "next", n: "Дараагийн үе шат", pri: true, icon: "play" }, { k: "pc", n: "Тоосонцор тоолох (ISO 14644-1)", icon: "search" }, { k: "auto", n: "Маршрутыг бүтэн гүйцэтгэх", icon: "zap" }, { k: "new", n: "Эхнээс (шинэ ялтас)", icon: "reset" }],
    chart: { x: "Эргэлт ω, эрг/мин", y: "Тодосгогчийн зузаан t, нм", type: "line", series: [{ n: "t(ω)", c: "#7c3aed" }, { n: "Хэмжсэн", c: "#e11d48" }] },
    cols: ["№", "Үе шат", "Нөхцөл", "Үр дүн", "Шалгуур"],
    view: { pos: [0.2, 6.6, 12.8], target: [0.2, 1.4, 0] },
    reset() { seed = newSeed(); const r = rng(seed ^ 0x150); room = 0.25 + r() * 1.05; fresh(); mv = null; wafer.position.set(TX.wet, 1.05, TZ); wfM.color.copy(X.col("#64748b")); showFor(); drawMon(); setChart(); X.result(null); },
    onParam(k) {
      showFor(); if (k === "cv" || k === "res" || k === "dose" || k === "film" || k === "Tc" || k === "om") setChart();
      if (k === "flow") { fresh(); mv = null; wafer.position.set(TX.wet, 1.05, TZ); drawMon(); }
    },
    onAction(k) {
      if (k === "new") { seed = (seed * 1664525 + 1013904223) >>> 0; fresh(); mv = null; wafer.position.set(TX.wet, 1.05, TZ); wfM.color.copy(X.col("#64748b")); drawMon(); setChart(); X.result(null); return; }
      if (k === "next") { next(); return; }
      if (k === "auto") { if (mv) return; while (st.k < st.flow.length) { mv = { nm: st.flow[st.k], x0: 0, x1: 0, t: 0, run: 0 }; finishStep(); } wafer.position.x = TX.insp; return; }
      if (k === "pc") {
        const r = rng(seed ^ 0x9c), N = +P.iso, lim = ISOC(N, 0.5), Vs = Math.max(28.3, 20 / lim * 1000), true5 = lim * room; let mx = 0;
        for (let i = 0; i < 6; i++) { const cnt = pois(r, true5 * Vs / 1000 * (0.7 + 0.6 * r())); mx = Math.max(mx, cnt / Vs * 1000); }
        const ok = mx <= lim; X.step(0);
        X.row(["—", "Тоосонцрын тоолуур (≥ 0.5 мкм)", `ISO ${N}, 6 байршил × ${nf(Vs, 0)} л`, `хамгийн их ${nf(mx, 0)} ш/м³ (хязгаар ${nf(lim, 0)})`, ok ? "анги баталгаажсан ✓" : "ангид тэнцээгүй"]);
        X.result(`<b>ISO 14644-1 баталгаажуулалт:</b> ISO ${N} ангийн ≥ 0.5 мкм хязгаар ${nf(lim, 0)} ш/м³ (≥ 0.1 мкм: ${nf(ISOC(N, 0.1), 0)}). 24 м² талбайд 6 байршил, байршил бүрт ≥ ${nf(Vs, 0)} л. Хамгийн их хэмжилт <b>${nf(mx, 0)} ш/м³</b> → ${ok ? "анги хангагдсан." : "<b>тэнцээгүй</b> — FFU шүүлтүүр, даралтын зөрүү, хувцаслалтыг шалгаж ажиллагааг зогсооно."} Литографын бүсэд ихэвчлэн ISO 4–5 шаардана.`);
      }
    },
    tick(dt, t) {
      dt = clamp(fin(dt), 0, 0.05); t = fin(t);
      const vis = Math.round(NPT * clamp((+P.iso - 2) / 6, 0.03, 1) * clamp(room, 0.3, 1.3) / 1.3); pg.setDrawRange(0, vis);
      for (let i = 0; i < vis; i++) { pa[i * 3 + 1] -= dt * (0.9 + (i % 7) * 0.05); if (pa[i * 3 + 1] < 0.05) pa[i * 3 + 1] = 7; } pg.attributes.position.needsUpdate = true;
      uvM.opacity = 0; plM.opacity = 0.15; depM.opacity = 0.15; bathM.opacity = 0.7;
      if (mv) { mv.t += dt; const f = clamp(mv.t / 0.9, 0, 1), e = f * f * (3 - 2 * f); wafer.position.x = lerp(mv.x0, mv.x1, e); wafer.position.y = 1.05 + Math.sin(Math.PI * f) * 0.6;
        if (f >= 1) { mv.run += dt; const nm = mv.nm; wf.rotation.y += nm === "spin" || nm === "dev" ? dt * 40 : 0; if (nm === "expo") uvM.opacity = 0.5 + 0.2 * Math.sin(t * 30); if (nm === "etch" || nm === "strip") plM.opacity = 0.6 + 0.3 * Math.sin(t * 17); if (nm === "dep") { depM.opacity = 0.7; depM.color.copy(X.col(film()[1] === "pvd" ? "#c084fc" : "#fb923c")); } if (nm === "bake") hp.set(0.8); else hp.set(0);
          if (mv.run > 1.1) { hp.set(0); finishStep(); } } }
    },
    read() {
      const d = depRate(), R = resol();
      return [["Үе шат", `${Math.min(st.k, st.flow.length)}/${st.flow.length}${mv ? " · " + SN[mv.nm] : ""}`], ["Хуримтлалын хурд", nf(d.R, 1), "нм/мин"], ["Тодосгогч t(ω)", nf(resist()[1] * Math.sqrt(4000 / +P.om), 0), "нм"], ["Ялгах чадвар R", nf(R.R, 0), "нм"], ["DOF", Number.isFinite(R.dof) ? nf(R.dof, 0) : "—", "нм"],
        ["E_c (одоогийн t)", nf(resist()[2] * Math.sqrt(Math.max(st.tr || resist()[1] * Math.sqrt(4000 / +P.om), 50) / resist()[1]), 0), "мЖ/см²"], ["ISO хязгаар ≥ 0.5 мкм", nf(ISOC(+P.iso, 0.5), 0), "ш/м³"], ["Согогийн нягт D₀", sci(st.D0, 2), "см⁻²"]];
    },
    busy: () => !!mv,
    snap: () => ({ seed, room: +room.toFixed(4), k: st.k }),
    load(s) {
      if (!s) return; const ns = (+s.seed >>> 0) || seed, k = clamp(s.k | 0, 0, 9); room = num(s.room, 0.1, 2, room);
      if (ns !== seed || k < st.k) { seed = ns; fresh(); }
      while (st.k < Math.min(k, st.flow.length)) { mv = { nm: st.flow[st.k], x0: 0, x1: 0, t: 0, run: 0 }; finishStep(true); }
      mv = null; wafer.position.set(st.k ? TX[STOOL[st.flow[Math.max(0, st.k - 1)]]] : TX.wet, 1.05, TZ); drawMon();
    },
    dispose() { mv = null; pg.dispose(); },
  };
  return I;
};

/* ======================= optic — наноматериалын оптик: квант цэг, LSPR мэдрэгч, нимгэн үеийн интерференц ======================= */
M.optic = (X) => {
  const P = X.p;
  const TECH = { qd: "Квант цэг: хэмжээ → цацаргалт (Брюс)", lspr: "LSPR мэдрэгч: хугарлын илтгэгч", film: "Нимгэн үеийн интерференц ба өнгө" };
  const PK = { qd: ["qm", "qr"], lspr: ["shp", "sol"], film: ["fm", "ft", "ang"] };
  // E_g (эВ), m_e*, m_h*, ε_r, Стоксын шилжилт (эВ), нэр
  const QM = { cdse: [1.74, 0.13, 0.45, 10.6, 0.025, "CdSe"], cds: [2.42, 0.21, 0.80, 8.9, 0.025, "CdS"], inp: [1.34, 0.08, 0.60, 12.5, 0.03, "InP"], pbs: [0.41, 0.085, 0.085, 17.2, 0.06, "PbS"] };
  const SOL = { w: ["Ус", 1.3330], e: ["Этанол", 1.3611], g10: ["Глицерин 10 %", 1.3448], g20: ["Глицерин 20 %", 1.3575], g30: ["Глицерин 30 %", 1.3707], g40: ["Глицерин 40 %", 1.3841], g50: ["Глицерин 50 %", 1.3981], unk: ["Үл мэдэгдэх дээж", 0] };
  const SHP = { sph: ["Au бөмбөрцөг (20 нм)", 1], r2: ["Au саваа AR = 2", 2], r3: ["Au саваа AR = 3", 3], r4: ["Au саваа AR = 4", 4] };
  const FM = { sio2: ["SiO₂ (термал)", (l) => 1.448 + 0.0042 / (l * l)], sin: ["Si₃N₄ (LPCVD)", (l) => 1.98 + 0.012 / (l * l)], hfo2: ["HfO₂ (ALD)", (l) => 1.88 + 0.01 / (l * l)] };
  const nSi = (l) => 3.60 + 0.08 / (l * l); // l — мкм (сургалтын хялбаршуулалт, k ≈ 0)
  let tech = "qd", seed = 1, unkN = 1.36;

  /* ---- 3D: оптик ширээ ---- */
  const [bcv, bctx] = canvas(256, 256); bctx.fillStyle = "#334155"; bctx.fillRect(0, 0, 256, 256); bctx.fillStyle = "#1e293b"; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { bctx.beginPath(); bctx.arc(16 + i * 32, 16 + j * 32, 5, 0, TAU); bctx.fill(); }
  const btex = ctex(bcv); btex.wrapS = btex.wrapT = T.RepeatWrapping; btex.repeat.set(12, 5);
  const bb = new T.Mesh(new T.BoxGeometry(13, 0.14, 5.2), new T.MeshStandardMaterial({ map: btex, roughness: 0.6, metalness: 0.5 })); X.add(bb, 0, 0.07, 0.4);
  // квант цэгийн дээжүүд UV чийдэнгийн доор
  const QX = -4.6, rack = X.rbox(3.4, 0.25, 0.8, 0.04, "#e2e8f0", { r: 0.5 }); X.add(rack, QX, 0.14, 1.0);
  const lamp = X.rbox(3.6, 0.3, 0.6, 0.05, "#1e1b4b", { r: 0.4 }); X.add(lamp, QX, 2.3, 1.0); for (const dx of [-1.6, 1.6]) X.add(X.box(0.1, 2.1, 0.1, "#94a3b8", { m: 0.6 }), QX + dx, 0.2, 0.7);
  const uvM = basic(X, "#8b5cf6", { op: 0.12, add: true, side: true }); const uvc = new T.Mesh(new T.BoxGeometry(3.4, 2.0, 0.6), uvM); X.add(uvc, QX, 1.3, 1.0);
  const QR = [1.2, 1.5, 1.9, 2.4, 3.0, 3.8], cuvM = QR.map(() => new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }));
  QR.forEach((_, i) => { const x = QX - 1.35 + i * 0.54; const gl = X.box(0.32, 0.9, 0.32, X.glass()); X.add(gl, x, 0.39, 1.0); const lq = new T.Mesh(new T.BoxGeometry(0.26, 0.6, 0.26), cuvM[i]); X.add(lq, x, 0.71, 1.0); });
  const fluo = X.rbox(1.6, 0.9, 1.2, 0.06, "#e5e7eb", { r: 0.5 }); X.add(fluo, QX, 0.14, -1.0); const selM = new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }); const sel = new T.Mesh(new T.BoxGeometry(0.26, 0.5, 0.26), selM); X.add(sel, QX + 0.3, 1.1, -1.0);
  // LSPR урсгалын үүр
  const LX = -0.4; X.add(X.rbox(0.8, 0.6, 0.6, 0.05, "#1f2937", { r: 0.4 }), LX - 1.6, 0.14, 0.6); X.add(X.rbox(1.2, 0.6, 0.8, 0.05, "#0f172a", { r: 0.4 }), LX + 1.7, 0.14, 0.6);
  X.add(X.tube([[LX - 1.2, 0.45, 0.6], [LX - 0.7, 0.9, 0.6], [LX - 0.25, 0.6, 0.6]], 0.03, "#f59e0b"), 0, 0, 0); X.add(X.tube([[LX + 0.25, 0.6, 0.6], [LX + 0.7, 0.9, 0.6], [LX + 1.15, 0.45, 0.6]], 0.03, "#f59e0b"), 0, 0, 0);
  X.add(X.box(0.5, 0.6, 0.5, X.glass()), LX, 0.14, 0.6); const cellM = new T.MeshStandardMaterial({ color: X.col("#b91c1c"), transparent: true, opacity: 0.85, roughness: 0.1 }); const cell = new T.Mesh(new T.BoxGeometry(0.4, 0.45, 0.4), cellM); X.add(cell, LX, 0.44, 0.6);
  const pump = X.rbox(1.0, 0.4, 0.5, 0.05, "#e2e8f0", { r: 0.5 }); X.add(pump, LX, 0.14, -0.7); X.add(X.cyl(0.08, 0.08, 0.8, X.glass()), LX, 0.6, -0.7); X.add(X.tube([[LX, 0.6, -0.45], [LX, 0.8, 0.0], [LX, 0.7, 0.35]], 0.02, "#94a3b8"), 0, 0, 0);
  // нимгэн үеийн рефлектометр ба шаталсан ялтас
  const FX = 4.4, stepIM = imesh(X, new T.BoxGeometry(0.34, 0.04, 1.0), new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.15, metalness: 0.1 }), 8); tint(stepIM, 8, "#64748b", X);
  for (let i = 0; i < 8; i++) put(stepIM, i, FX - 1.2 + i * 0.34, 0.16, 0.8); done(stepIM);
  X.add(X.cyl(0.08, 0.08, 1.6, "#94a3b8", { m: 0.7 }), FX + 1.9, 0.14, 0.2); X.add(X.rbox(1.6, 0.3, 0.3, 0.04, "#cbd5e1", { m: 0.5 }), FX + 1.2, 1.7, 0.2);
  const rhead = X.cyl(0.12, 0.12, 0.5, "#334155", { m: 0.6 }); X.add(rhead, FX - 0.18 + 3 * 0.34, 1.2, 0.8); const spot = new T.Mesh(new T.CircleGeometry(0.1, 20), basic(X, "#fef9c3", { op: 0.8, add: true })); spot.rotation.x = -Math.PI / 2; X.add(spot, FX - 0.18 + 3 * 0.34, 0.19, 0.8);
  const mon1 = mon(X, 1.4, -2.4, 0, 5.2, 2.6);
  X.label("Квант цэгийн дээж (UV 365 нм)", [QX, 2.8, 1.0]); X.label("LSPR урсгалын үүр", [LX, 1.3, 0.6]); X.label("Спектрийн рефлектометр", [FX + 0.5, 2.2, 0.6]);

  /* ---- квант цэг ---- */
  const conf = (q, r) => 0.376 * (1 / q[1] + 1 / q[2]) / (r * r), coul = (q, r) => 1.786 * 1.44 / (q[3] * r);
  const brus = (q, r) => q[0] + conf(q, r) - coul(q, r);
  // «туршлагын» шингээлтийн оргил (эВ): CdSe, CdS — Yu (2003); PbS — Моорелс (2009); InP — эмпирик (сургалтын)
  function eExp(k, r) {
    const D = 2 * r;
    if (k === "cdse" || k === "cds") { const f = k === "cdse" ? (l) => 1.6122e-9 * l ** 4 - 2.6575e-6 * l ** 3 + 1.6242e-3 * l * l - 0.4277 * l + 41.57 : (l) => -6.6521e-8 * l ** 3 + 1.9557e-4 * l * l - 9.2352e-2 * l + 13.29;
      let lo = k === "cdse" ? 420 : 300, hi = k === "cdse" ? 700 : 515; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (f(m) < D) lo = m; else hi = m; } return Math.max(1239.84 / ((lo + hi) / 2), QM[k][0] + 0.01); }
    if (k === "pbs") return 0.41 + 1 / (0.0252 * D * D + 0.283 * D);
    return 1.34 + 1 / (0.021 * D * D + 0.305 * D);
  }
  let qdPts = [], qdLast = null;
  function qdSpec(k, r, sd) { const q = QM[k], rn = rng(sd), Ea = eExp(k, r), Em = Ea - q[4], D = 2 * r, dE = Math.abs(eExp(k, r * 1.05) - Ea) * 2.355 + 0.05, pts = [], lr = k === "pbs" ? [600, 2600] : [380, 900];
    let best = -1, lb = lr[0]; for (let l = lr[0]; l <= lr[1]; l += (lr[1] - lr[0]) / 300) { const E = 1239.84 / l, y = Math.exp(-0.5 * ((E - Em) / (dE / 2.355)) ** 2) + 0.01 * rn.g(); pts.push([l, y]); if (y > best) { best = y; lb = l; } }
    return { pts, lm: lb, Em: 1239.84 / lb, Ea, Eb: brus(q, r), D, fw: dE }; }
  const qdColor = (k, r) => wl2rgb(1239.84 / (eExp(k, r) - QM[k][4]));
  function paintQD() { const k = has(QM, P.qm) ? P.qm : "cdse"; QR.forEach((r, i) => cuvM[i].color.copy(X.col(hex3(qdColor(k, r))))); selM.color.copy(X.col(hex3(qdColor(k, +P.qr)))); }
  /* ---- LSPR (Друде + зурвас хоорондын шингээлт, Гансын квазистатик) ---- */
  // γ = γ_бөөн + гадаргуугийн сарнилт A·ħv_F/r_eff (саваа нимгэн → илүү унтралт)
  const EINF = 10.8, WP = 9.03, GAMr = (ar) => 0.072 + (ar > 1 ? 0.14 : 0.05);
  function Lz(ar) { if (ar <= 1.0001) return 1 / 3; const e = Math.sqrt(1 - 1 / (ar * ar)); return (1 - e * e) / (e * e) * (-1 + Math.log((1 + e) / (1 - e)) / (2 * e)); }
  function ext(l, n, ar) { const g = GAMr(ar), w = 1239.84 / l, d = w * w + g * g, e1 = EINF - WP * WP / d, e2 = WP * WP * g / (w * d) + 4.5 / (1 + Math.exp(-(w - 2.6) / 0.25)), em = n * n, Lzz = Lz(ar), Lxx = (1 - Lzz) / 2; let s = 0;
    for (const Lj of [Lzz, Lxx, Lxx]) { const ar_ = em + Lj * (e1 - em), ai = Lj * e2, ni = e2 * ar_ - (e1 - em) * ai, den = ar_ * ar_ + ai * ai; s += ni / den; } return w * Math.sqrt(em) * s / 3; }
  function lsprSpec(n, ar, sd) { const rn = rng(sd), pts = []; let mx = 0; for (let l = 400; l <= 1000; l += 2) { const y = ext(l, n, ar); pts.push([l, y]); mx = Math.max(mx, y); } pts.forEach((p) => (p[1] = p[1] / mx * 0.9 + 0.004 * rn.g()));
    // саваа: уртын модыг (> 560 нм) хайна; хөндлөн мод ~515 нм-т үлдэнэ
    const l0 = ar > 1 ? 560 : 400; let bi = (l0 - 400) / 2; for (let i = bi; i < pts.length; i++) if (pts[i][1] > pts[bi][1]) bi = i;
    // параболоор оргилыг нарийвчилна
    const i = clamp(bi, 1, pts.length - 2), y0 = pts[i - 1][1], y1 = pts[i][1], y2 = pts[i + 1][1], dn = y0 - 2 * y1 + y2, off = dn ? 0.5 * (y0 - y2) / dn : 0, lm = pts[i][0] + clamp(off, -1, 1) * 2;
    // FWHM — улаан талын хагас өргөнөөс (цэнхэр тал зурвас хоорондын шингээлтээр далдлагдана)
    let b = i; while (b < pts.length - 1 && pts[b][1] > y1 / 2) b++; return { pts, lm, fw: 2 * (pts[b][0] - lm) }; }
  let cal = [], calFit = null, lsLast = null;
  const solN = () => (P.sol === "unk" ? unkN : (SOL[has(SOL, P.sol) ? P.sol : "w"][1]));
  function paintCell() { const ar = SHP[has(SHP, P.shp) ? P.shp : "sph"][1], n = solN(), pts = []; let mx = 0; for (let l = 380; l <= 780; l += 5) { const y = ext(l, n, ar); pts.push(y); mx = Math.max(mx, y); } const c = spec2rgb((l) => Math.pow(10, -1.1 * pts[Math.round((l - 380) / 5)] / mx)); cellM.color.setRGB(c[0], c[1], c[2]); }
  /* ---- нимгэн үе (Эйри, s+p дундаж) ---- */
  function Rfilm(lnm, d, th0, fm) { const l = lnm / 1000, n1 = FM[fm][1](l), n2 = nSi(l), s0 = Math.sin(th0), c0 = Math.cos(th0), s1 = s0 / n1, c1 = Math.sqrt(1 - s1 * s1), s2 = s0 / n2, c2 = Math.sqrt(1 - s2 * s2), b = 2 * Math.PI * n1 * d * c1 / lnm; let R = 0;
    for (const p of [0, 1]) { const r01 = p ? (n1 * c0 - c1) / (n1 * c0 + c1) : (c0 - n1 * c1) / (c0 + n1 * c1), r12 = p ? (n2 * c1 - n1 * c2) / (n2 * c1 + n1 * c2) : (n1 * c1 - n2 * c2) / (n1 * c1 + n2 * c2), cb = Math.cos(2 * b);
      R += (r01 * r01 + r12 * r12 + 2 * r01 * r12 * cb) / (1 + r01 * r01 * r12 * r12 + 2 * r01 * r12 * cb); } return R / 2; }
  let flLast = null;
  function paintWafer() { const fm = has(FM, P.fm) ? P.fm : "sio2", d0 = +P.ft, th = +P.ang * D2R; for (let i = 0; i < 8; i++) { const d = d0 * (i + 1) / 4, c = spec2rgb((l) => Rfilm(l, d, th, fm)); _c.setRGB(c[0], c[1], c[2]); stepIM.setColorAt(i, _c); } done(stepIM); }
  function filmMeasure(sd) { const rn = rng(sd), fm = has(FM, P.fm) ? P.fm : "sio2", d = +P.ft, th = +P.ang * D2R, pts = []; for (let l = 400; l <= 900; l += 2) pts.push([l, Rfilm(l, d, th, fm) * 100 + 0.25 * rn.g()]);
    // экстремумын арга: зэргэлдээ хоёр максимум → d = λ₁λ₂/(2n cosθ₁(λ₁ − λ₂))
    const sm = pts.map((_, i) => { let a = 0, n = 0; for (let k = -3; k <= 3; k++) if (pts[i + k]) { a += pts[i + k][1]; n++; } return a / n; }), mx = [];
    for (let i = 8; i < sm.length - 8; i++) { let ok = true, lo = Infinity; for (let k = -8; k <= 8; k++) if (sm[i + k] > sm[i]) ok = false; if (!ok) continue; for (let k = Math.max(0, i - 40); k < Math.min(sm.length, i + 41); k++) lo = Math.min(lo, sm[k]); if (sm[i] - lo > 1.5) mx.push(pts[i][0]); }
    let dEx = NaN; if (mx.length >= 2) { const v = []; for (let i = 1; i < mx.length; i++) { const l1 = mx[i], l2 = mx[i - 1], n = FM[fm][1]((l1 + l2) / 2000), c1 = Math.sqrt(1 - (Math.sin(th) / n) ** 2); v.push(l1 * l2 / (2 * n * c1 * (l1 - l2))); } dEx = v.reduce((a, b) => a + b, 0) / v.length; }
    // загварын тохируулга: d-г 0–1500 нм-т хайж, нарийвчилна
    const sse = (dd) => { let s = 0; for (const [l, y] of pts) s += (Rfilm(l, dd, th, fm) * 100 - y) ** 2; return s; }; let bd = 0, bs = Infinity; for (let dd = 0; dd <= 1500; dd += 2) { const s = sse(dd); if (s < bs) { bs = s; bd = dd; } }
    for (let dd = bd - 2; dd <= bd + 2; dd += 0.1) { const s = sse(dd); if (s < bs) { bs = s; bd = dd; } }
    return { pts, mx, dEx, dFit: bd, rms: Math.sqrt(bs / pts.length), d, fit: pts.map(([l]) => [l, Rfilm(l, bd, th, fm) * 100]) };
  }
  /* ---- дэлгэц, график ---- */
  function drawMon() {
    const c = mon1.ctx, W = mon1.W, H = mon1.H; c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
    if (tech === "qd") { if (!qdLast) { txt(c, "Флуориметр: «Хэмжих» — цацаргалтын спектр", 30, 40, { f: F(24), c: "#f8fafc" }); mon1.refresh(); return; } const s = qdLast, lr = P.qm === "pbs" ? [600, 2600] : [380, 900];
      graph(c, 0, 0, W, H, { xr: lr, yr: [0, 1.15], xl: "λ, нм", yl: `PL, ${QM[P.qm][5]} r = ${P.qr} нм`, s: [{ p: s.pts, c: hex3(wl2rgb(s.lm)), w: 3 }] }); txt(c, `λ_max = ${nf(s.lm, 0)} нм → E = ${nf(s.Em, 3)} эВ (Брюс: ${nf(s.Eb - QM[P.qm][4], 3)} эВ)`, W - 24, 22, { f: F(20, 800), a: "right", c: "#f8fafc" }); }
    else if (tech === "lspr") { if (!lsLast) { txt(c, "Спектрометр: «Хэмжих» — экстинкцийн спектр", 30, 40, { f: F(24), c: "#f8fafc" }); mon1.refresh(); return; }
      graph(c, 0, 0, W, H, { xr: [400, 1000], yr: [0, 1.05], xl: "λ, нм", yl: "Экстинкц (харьц.)", s: [{ p: lsLast.pts, c: "#f87171", w: 3 }] }); txt(c, `λ_max = ${nf(lsLast.lm, 1)} нм, FWHM = ${nf(lsLast.fw, 0)} нм, n = ${nf(lsLast.n, 4)}`, W - 24, 22, { f: F(20, 800), a: "right", c: "#f8fafc" }); }
    else { if (!flLast) { txt(c, "Рефлектометр: «Хэмжих» — тусгалын спектр R(λ)", 30, 40, { f: F(24), c: "#f8fafc" }); mon1.refresh(); return; }
      graph(c, 0, 0, W, H, { xr: [400, 900], yr: [0, 60], xl: "λ, нм", yl: "R, %", s: [{ p: flLast.pts, c: "#38bdf8", w: 2 }, { p: flLast.fit, c: "#f472b6", w: 2, dash: [6, 5] }] }); txt(c, `тохируулга d = ${nf(flLast.dFit, 1)} нм${Number.isFinite(flLast.dEx) ? `, экстремум ${nf(flLast.dEx, 0)} нм` : ""}`, W - 24, 22, { f: F(20, 800), a: "right", c: "#f8fafc" }); }
    mon1.refresh();
  }
  function chartFor() {
    if (tech === "qd") { const q = QM[P.qm] || QM.cdse; X.chartCfg({ x: "1/r², нм⁻²", y: "Цацаргалтын энерги E, эВ", type: "both", series: [{ n: "Хэмжсэн (PL оргил)", c: "#e11d48" }, { n: "Брюсын загвар − Стокс", c: "#2563eb" }, { n: "Бөөн E_g", c: "#94a3b8" }] });
      X.plotSet(0, qdPts); const b = []; for (let r = 1.0; r <= 6.0; r += 0.1) b.push([+(1 / (r * r)).toFixed(4), brus(q, r) - q[4]]); X.plotSet(1, b); X.plotSet(2, [[0, q[0]], [1, q[0]]]); }
    else if (tech === "lspr") { X.chartCfg({ x: "Хугарлын илтгэгч n", y: "λ_max, нм", type: "both", series: [{ n: "Калибровк", c: "#b91c1c" }, { n: "Шугаман тохируулга", c: "#64748b" }] }); X.plotSet(0, cal.map((q) => [q.n, q.l])); if (calFit) X.plotSet(1, [[1.33, calFit.a * 1.33 + calFit.b], [1.41, calFit.a * 1.41 + calFit.b]]); }
    else { X.chartCfg({ x: "λ, нм", y: "R, %", type: "line", series: [{ n: "Хэмжсэн R(λ)", c: "#0284c7" }, { n: "Эйрийн загвар", c: "#db2777" }] }); if (flLast) { X.plotSet(0, flLast.pts); X.plotSet(1, flLast.fit); } }
  }
  const LOOK = { qd: [[QX, 1.0, 0.2], 7], lspr: [[LX, 0.8, 0.2], 6.5], film: [[FX + 0.4, 0.8, 0.5], 6.5] };
  function setTech(first) { tech = has(TECH, P.tech) ? P.tech : "qd"; for (const k in PK) showP(PK[k], k === tech); uvM.opacity = tech === "qd" ? 0.12 : 0.03; if (!first) X.look(LOOK[tech][0], LOOK[tech][1]); paintQD(); paintCell(); paintWafer(); chartFor(); drawMon(); }

  const I = {
    title: "Наноматериалын оптик: квант цэгийн хэмжээ ба цацаргалт, LSPR мэдрэгч, нимгэн үеийн интерференц",
    goal: "<b>Квант цэг</b>-ийн радиусаас цацаргалтын долгионыг <b>Брюсын загвар</b>-аар тооцож флуоресценцийн хэмжилттэй (эмпирик хэмжээсийн муруй) харьцуулах, загварын хязгаарыг тогтоох; алтан нано бөөмсийн <b>LSPR</b> оргилыг стандарт уусмалуудаар калибровклож мэдрэмж S (нм/RIU), FOM-ийг тодорхойлж үл мэдэгдэх дээжийн хугарлын илтгэгчийг олох; цахиур дээрх <b>нимгэн үеийн тусгалын спектр</b>-ээс зузааныг экстремум ба Эйрийн загварын тохируулгаар тодорхойлж интерференцийн өнгийг тайлбарлах.",
    kit: ["UV чийдэн 365 нм, квант цэгийн коллоид (CdSe, CdS, InP, PbS)", "Флуориметр (VIS/NIR, InGaAs мэдрэгч)", "Галоген гэрлийн эх, шилэн кабель, урсгалын үүр, шприцэн насос, VIS-NIR спектрометр", "Au нано бөөмс (бөмбөрцөг, саваа), глицерин–усны стандарт уусмал", "Спектрийн рефлектометр, SiO₂/Si3N₄/HfO₂ үетэй Si ялтас"],
    theory: "<p><b>Брюсын тэгшитгэл (1984):</b> E(r) = E<sub>g</sub> + ħ²π²/(2r²)·(1/m<sub>e</sub>* + 1/m<sub>h</sub>*) − 1.786e²/(4πε₀ε<sub>r</sub>r); ħ²π²/(2m₀) = 0.376 эВ·нм², e²/(4πε₀) = 1.44 эВ·нм. Жижиг r-д үр дүнтэй массын параболт бус байдал, хязгаарлагдмал саадын өндрөөс болж загвар энергийг хэт өндөр гаргана — практикт эмпирик муруй (CdSe, CdS: Yu et al. 2003; PbS: Moreels et al. 2009) ашиглана. Цацаргалт = шингээлт − Стоксын шилжилт; хэмжээний тархалт (σ<sub>D</sub>/D ≈ 5 %) FWHM-ийг өргөсгөнө.</p>" +
      "<p><b>LSPR:</b> квазистатик туйлшрал α<sub>j</sub> = V(ε − ε<sub>m</sub>)/(ε<sub>m</sub> + L<sub>j</sub>(ε − ε<sub>m</sub>)) (Ганс), бөмбөрцөг L = ⅓ → резонанс ε₁ = −2n²; саваа (AR) — L<sub>z</sub> багасаж уртын оргил улаан/IR руу. Au: Друде ε = ε<sub>∞</sub> − ω<sub>p</sub>²/(ω² + iγω) (ħω<sub>p</sub> = 9.03 эВ, ε<sub>∞</sub> = 10.8, ħγ = 0.072 эВ + гадаргуугийн сарнилт Aħv<sub>F</sub>/r<sub>eff</sub>) + 5d→6sp зурвас хоорондын шингээлт (~2.4 эВ-ээс дээш, сургалтын параметр). Мэдрэмж S = Δλ/Δn (нм/RIU), чанарын үзүүлэлт FOM = S/FWHM. Үл мэдэгдэх n = (λ − b)/S.</p>" +
      "<p><b>Нимгэн үе (Эйри):</b> R = (r₀₁² + r₁₂² + 2r₀₁r₁₂cos2β)/(1 + r₀₁²r₁₂² + 2r₀₁r₁₂cos2β), β = 2πn₁d·cosθ₁/λ, Френелийн r (s, p). Экстремум: 2n₁d·cosθ₁ = mλ (n₀ &lt; n₁ &lt; n₂ үед максимум/минимум солигдоно); зэргэлдээ хоёр максимумаас d = λ₁λ₂/(2n₁cosθ₁(λ₁ − λ₂)). Өнгө: R(λ)·CIE 1931 x̄ȳz̄ → XYZ → sRGB; ижил өнгө Δd ≈ λ/(2n) (~190 нм SiO₂) тутам давтагддаг тул өнгөөр тооцоход эрэмбийн тодорхойгүй байдал үүснэ.</p>",
    safety: "UV 365 нм-ийн чийдэнгээс нүд, арьсыг UV хамгаалалтын шил, бээлийгээр хамгаална; Cd, Pb агуулсан квант цэг хортой — татах шүүгээнд, нитрил бээлийтэй, хаягдлыг хүнд металлын тусгай саванд; глицерины уусмалаар урсгалын үүрийг угааж агаарын бөмбөлөг оруулахгүй; галоген чийдэн халуун — хүрэхгүй.",
    steps: ["Квант цэгийн хэмжээг өөрчилж цацаргалтын спектрийг хэмжинэ", "E — 1/r² графикаар Брюсын загвартай харьцуулж хязгаарыг тогтооно", "LSPR: 6 стандарт уусмалаар калибровк хийж S, FOM-ийг тооцно", "Үл мэдэгдэх дээжийн хугарлын илтгэгчийг калибровкоор олно", "Нимгэн үе: R(λ)-ийг хэмжиж экстремум ба загварын тохируулгаар зузааныг олно", "Үеийн өнгийг зузаантай холбож дүгнэнэ"],
    params: [
      { k: "tech", n: "Туршилт", opts: Object.keys(TECH).map((k) => [k, TECH[k]]), v: "qd" },
      { k: "qm", n: "Квант цэгийн материал", opts: Object.keys(QM).map((k) => [k, `${QM[k][5]} (E_g = ${QM[k][0]} эВ)`]), v: "cdse" }, { k: "qr", n: "Квант цэгийн радиус r", u: "нм", min: 1.0, max: 6.0, step: 0.1, v: 2.0 },
      { k: "shp", n: "Au нано бөөмс", opts: Object.keys(SHP).map((k) => [k, SHP[k][0]]), v: "sph" }, { k: "sol", n: "Урсгалын үүр дэх уусмал", opts: Object.keys(SOL).map((k) => [k, k === "unk" ? SOL[k][0] : `${SOL[k][0]} (n = ${SOL[k][1]})`]), v: "w" },
      { k: "fm", n: "Нимгэн үе", opts: Object.keys(FM).map((k) => [k, FM[k][0]]), v: "sio2" }, { k: "ft", n: "Үеийн зузаан d", u: "нм", min: 20, max: 1000, step: 5, v: 300 }, { k: "ang", n: "Тусгалын өнцөг θ₀", u: "°", min: 0, max: 60, step: 1, v: 0 },
    ],
    actions: [{ k: "meas", n: "Хэмжих", pri: true, icon: "play" }, { k: "ser", n: "Цуврал (хэмжээ / калибровк)", icon: "timer" }, { k: "new", n: "Шинэ үл мэдэгдэх дээж", icon: "shuffle" }],
    chart: { x: "1/r², нм⁻²", y: "E, эВ", type: "both", series: [{ n: "Хэмжсэн" }, { n: "Брюс" }] },
    cols: ["Арга", "Дээж / нөхцөл", "Хэмжсэн", "Загвар / эталон", "Дүгнэлт"],
    view: { pos: [0.2, 5.6, 11.6], target: [0, 1.0, 0] },
    reset() { seed = newSeed(); const r = rng(seed ^ 0x51); unkN = +(1.338 + r() * 0.055).toFixed(4); qdPts = []; qdLast = null; cal = []; calFit = null; lsLast = null; flLast = null; setTech(true); X.result(null); },
    onParam(k) {
      if (k === "tech") { setTech(); return; }
      if (k === "qm" || k === "qr") { paintQD(); if (k === "qm") { qdPts = []; chartFor(); } }
      if (k === "shp" || k === "sol") { paintCell(); if (k === "shp") { cal = []; calFit = null; chartFor(); } }
      if (k === "fm" || k === "ft" || k === "ang") paintWafer();
    },
    onAction(k) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      if (k === "new") { unkN = +(1.338 + rng(seed)() * 0.055).toFixed(4); X.note("Шинэ үл мэдэгдэх дээж бэлтгэв"); paintCell(); return; }
      if (tech === "qd") {
        const key = has(QM, P.qm) ? P.qm : "cdse", q = QM[key], rs = k === "ser" ? [1.3, 1.6, 2.0, 2.5, 3.0, 3.8, 5.0] : [+P.qr];
        for (const r of rs) { const s = qdSpec(key, r, seed ^ Math.round(r * 100)); qdLast = s; const Eb = s.Eb - q[4]; qdPts = qdPts.filter((p) => Math.abs(p[0] - 1 / (r * r)) > 1e-6); qdPts.push([+(1 / (r * r)).toFixed(4), +s.Em.toFixed(4)]);
          X.row(["PL (квант цэг)", `${q[5]}, r = ${r} нм`, `λ = ${nf(s.lm, 0)} нм, E = ${nf(s.Em, 3)} эВ, FWHM ≈ ${nf(s.fw * 1000, 0)} мэВ`, `Брюс: ${nf(Eb, 3)} эВ (${nf(1239.84 / Eb, 0)} нм)`, `Δ = ${nf((Eb - s.Em) * 1000, 0)} мэВ`]); }
        qdPts.sort((a, b) => a[0] - b[0]); chartFor(); drawMon(); X.step(0); if (qdPts.length >= 4) X.step(1); const s = qdLast, Eb = s.Eb - q[4];
        X.result(`<b>${q[5]}, r = ${rs[rs.length - 1]} нм:</b> PL оргил λ = ${nf(s.lm, 0)} нм (E = ${nf(s.Em, 3)} эВ) — бөөн E<sub>g</sub> = ${q[0]} эВ-ээс ${nf((s.Em - q[0]) * 1000, 0)} мэВ өндөр (квант хязгаарлалт). Брюсын загвар ${nf(Eb, 3)} эВ → ${Eb > s.Em ? "хэт өндөр" : "бага"} (${nf((Eb - s.Em) * 1000, 0)} мэВ): ${Math.abs(Eb - s.Em) > 0.15 ? "жижиг r-д үр дүнтэй массын ойролцоолол эвдэрнэ (параболт бус зурвас, саадын хязгаарлагдмал өндөр) — эмпирик хэмжээсийн муруй хэрэгтэй." : "энэ хэмжээнд загвар хангалттай."} Бор радиус a<sub>B</sub> = ${nf(0.0529 * q[3] / (q[1] * q[2] / (q[1] + q[2])), 1)} нм.`); return;
      }
      if (tech === "lspr") {
        const ar = SHP[has(SHP, P.shp) ? P.shp : "sph"][1], list = k === "ser" ? ["w", "g10", "g20", "e", "g30", "g40", "g50"] : [P.sol];
        for (const sk of list) { const n = sk === "unk" ? unkN : SOL[sk][1], s = lsprSpec(n, ar, seed ^ Math.round(n * 1e4)); lsLast = { ...s, n };
          if (sk !== "unk") { cal = cal.filter((q) => Math.abs(q.n - n) > 1e-6); cal.push({ n, l: +s.lm.toFixed(2), fw: s.fw }); cal.sort((a, b) => a.n - b.n); calFit = cal.length >= 2 ? lfit(cal.map((q) => [q.n, q.l])) : null;
            X.row(["LSPR", `${SHP[P.shp][0]}, ${SOL[sk][0]} (n = ${n})`, `λ_max = ${nf(s.lm, 1)} нм, FWHM ${nf(s.fw, 0)} нм`, calFit ? `S = ${nf(calFit.a, 0)} нм/RIU` : "—", `калибровкийн цэг ${cal.length}`]); }
          else { const nEst = calFit ? (s.lm - calFit.b) / calFit.a : NaN; X.row(["LSPR", `${SHP[P.shp][0]}, үл мэдэгдэх`, `λ_max = ${nf(s.lm, 1)} нм`, calFit ? `n = (λ − b)/S = ${nf(nEst, 4)}` : "калибровк хийгээгүй", calFit ? `бодит n = ${unkN} (Δ = ${nf((nEst - unkN) * 1e4, 1)}·10⁻⁴)` : "эхлээд цуврал"]); X.step(3); } }
        paintCell(); chartFor(); drawMon(); X.step(2);
        if (calFit) { const fw = cal.reduce((a, q) => a + q.fw, 0) / cal.length; X.result(`<b>LSPR калибровк (${SHP[P.shp][0]}):</b> S = <b>${nf(calFit.a, 0)} нм/RIU</b> (R² = ${nf(calFit.r2, 4)}), дундаж FWHM ${nf(fw, 0)} нм → FOM = ${nf(calFit.a / fw, 2)}. ${ar > 1 ? "Саваагийн уртын мод бөмбөрцгөөс илүү мэдрэмжтэй (S ∝ λ_max)." : "Бөмбөрцгийн мэдрэмж бага — саваа (AR ↑) сонговол S, FOM өснө."} 1 нм-ийн спектрийн ялгах чадвартай бол Δn ≈ ${sci(1 / calFit.a, 1)} RIU илрүүлнэ.`); }
        return;
      }
      const fm = has(FM, P.fm) ? P.fm : "sio2"; flLast = filmMeasure(seed); chartFor(); drawMon(); X.step(4); X.step(5); const f = flLast, c = spec2rgb((l) => Rfilm(l, f.d, +P.ang * D2R, fm));
      X.row(["Рефлектометр", `${FM[fm][0]} / Si, θ₀ = ${P.ang}°`, `${f.mx.length} максимум; экстремумаар ${Number.isFinite(f.dEx) ? nf(f.dEx, 0) + " нм" : "— (нэг экстремум)"}`, `Эйрийн тохируулга d = ${nf(f.dFit, 1)} нм (RMS ${nf(f.rms, 2)} %)`, `бодит ${f.d} нм, өнгө ${linHex(c)}`]);
      X.result(`<b>${FM[fm][0]} үе:</b> R(λ)-ийн Эйрийн загварын тохируулгаар <b>d = ${nf(f.dFit, 1)} нм</b> (бодит ${f.d} нм)${Number.isFinite(f.dEx) ? `, зэргэлдээ максимумын аргаар ${nf(f.dEx, 0)} нм (дисперс, фазын шилжилтээс бага нарийвчлалтай)` : "; хүрээнд нэгээс бага максимум — экстремумын арга ажиллахгүй, загварын тохируулга шаардлагатай"}. Нүдэнд харагдах өнгө ${linHex(c)} — шаталсан ялтсан дээрх өнгө ~${nf(550 / (2 * FM[fm][1](0.55)), 0)} нм тутам давтагддаг.`);
    },
    tick(dt, t) { t = fin(t); if (tech === "qd") uvM.opacity = 0.1 + 0.03 * Math.sin(t * 2); },
    read() {
      const r = [["Туршилт", TECH[tech]]];
      if (tech === "qd") { const q = QM[P.qm] || QM.cdse, r_ = +P.qr; r.push(["Брюс E(r)", nf(brus(q, r_), 3), "эВ"], ["Хязгаарлалт / Кулон", `${nf(conf(q, r_), 3)} / −${nf(coul(q, r_), 3)}`, "эВ"], ["Цацаргалт (хэмжээсийн муруй)", nf(1239.84 / (eExp(P.qm, r_) - q[4]), 0), "нм"]); }
      if (tech === "lspr") { const ar = SHP[P.shp]?.[1] || 1; r.push(["n (уусмал)", P.sol === "unk" ? "?" : nf(solN(), 4)], ["L_z (деполяризац)", nf(Lz(ar), 4)], ["S (калибровк)", calFit ? nf(calFit.a, 0) : "—", "нм/RIU"]); }
      if (tech === "film") { const fm = has(FM, P.fm) ? P.fm : "sio2"; r.push(["n₁ (550 нм)", nf(FM[fm][1](0.55), 3)], ["Оптик зам 2n₁d", nf(2 * FM[fm][1](0.55) * +P.ft, 0), "нм"], ["R(550 нм)", nf(Rfilm(550, +P.ft, +P.ang * D2R, fm) * 100, 1), "%"]); }
      return r;
    },
    busy: () => false,
    snap: () => ({ seed, unkN, qd: qdPts.slice(-30), cal: cal.slice(-12).map((q) => [q.n, q.l, q.fw]) }),
    load(s) {
      if (!s) return; seed = (+s.seed >>> 0) || seed; unkN = num(s.unkN, 1.3, 1.6, unkN);
      if (Array.isArray(s.qd)) qdPts = s.qd.slice(0, 30).filter((p) => Array.isArray(p) && p.every((v) => Number.isFinite(+v))).map((p) => [+p[0], +p[1]]);
      if (Array.isArray(s.cal)) { cal = s.cal.slice(0, 12).filter((p) => Array.isArray(p) && p.length === 3 && p.every((v) => Number.isFinite(+v))).map((p) => ({ n: clamp(+p[0], 1, 2), l: clamp(+p[1], 300, 1200), fw: clamp(+p[2], 0, 600) })); calFit = cal.length >= 2 ? lfit(cal.map((q) => [q.n, q.l])) : null; }
      paintCell(); chartFor(); drawMon();
    },
    dispose() { cuvM.forEach((m) => m.dispose()); },
  };
  return I;
};

/* ======================= elec — наноэлектроник: MOSFET-ийн масштаб, хаалтын туннель, квант цэгэн контакт ======================= */
M.elec = (X) => {
  const P = X.p;
  const TECH = { scale: "MOSFET-ийн масштаб ба богино сувгийн эффект", tun: "Хаалтын диэлектрикийн туннелийн гүйдэл", qpc: "Квант цэгэн контакт: G₀ = 2e²/h алхам" };
  const PK = { scale: ["arch", "L", "tsi", "eot", "vds"], tun: ["diel", "eot", "vg"], qpc: ["Tq", "Bf"] };
  // архитектур: нэр, хаалтын тоо (λ-ийн хуваарь), биеийн хүчин зүйл m, μ_eff (см²/В·с)
  const ARCH = { bulk: ["Хавтгай (bulk) MOSFET", 1, 1.30, 250], fdsoi: ["FD-SOI (UTBB)", 1, 1.10, 230], fin: ["FinFET (3 хаалт)", 3, 1.05, 200], gaa: ["GAA нано хавтас (4 тал)", 4, 1.0, 180] };
  // диэлектрик: нэр, k, Si-ийн дамжуулах зурвастай саад φ_B (эВ), m*/m₀
  const DIEL = { sio2: ["SiO₂", 3.9, 3.1, 0.5], sin: ["Si₃N₄", 7.5, 2.0, 0.5], al2o3: ["Al₂O₃", 9, 2.8, 0.35], hfo2: ["HfO₂", 22, 1.5, 0.18] };
  const ESI = 11.7, EOX = 3.9, VT = 0.025852, VTH0 = 0.32, VBI = 0.55, VSAT = 1e7, RSD = 100, WDEP = 20, IL = 0.5, J0 = 1e8, RQ = 12.906, GZ = 0.0579;
  const ak = () => (has(ARCH, P.arch) ? P.arch : "fin"), dk = () => (has(DIEL, P.diel) ? P.diel : "sio2");
  let tech = "scale", seed = 1, dseed = 1, dev = null, last = null, qd = null, fitR = null, dirty = true; const g8 = gate(8);

  /* ---- загвар: байгалийн урт λ (Колинж), Лю-гийн V_th roll-off, EKV + хурдны ханалт ---- */
  const lam = (k, tsi, eot) => Math.sqrt(ESI / EOX * (k === "bulk" ? WDEP : tsi) * eot / ARCH[k][1]);
  function sce(k, L, tsi, eot, vds) { const l = lam(k, tsi, eot), e1 = Math.exp(-L / (2 * l)), th = e1 + 2 * Math.exp(-L / l), den = 1 - 2 * e1, SS = den > 0.1 ? Math.min(600, 59.5 * ARCH[k][2] / den) : 600;
    return { l, th, SS, DIBL: th * 1000, Vth: VTH0 - (2 * VBI + vds) * th, n: SS / 59.5, pt: den <= 0.1 }; }
  function idv(s, k, L, eot, vg, vd) { const n = s.n, Cox = EOX * 8.854e-14 / (eot * 1e-7), mu = ARCH[k][3], Is = 2 * n * mu * Cox * (1e3 / L) * VT * VT, u = (vg - s.Vth) / (2 * n * VT);
    const lf = Math.log1p(Math.exp(Math.min(u, 60))), lr = Math.log1p(Math.exp(Math.min(u - vd / (2 * VT), 60))), vp = 2 * VT * lf, vde = vd * vp / (vd + vp + 1e-12);
    const i1 = Is * (lf * lf - lr * lr) / (1 + mu * vde / (VSAT * L * 1e-7)); return i1 / (1 + i1 * RSD / Math.max(vp, 0.05)); }
  // WKB: T = exp(−2∫κdx), κ = 5.123·√(m*·φ(x)) нм⁻¹; high-k-д 0.5 нм SiO₂ завсрын үе (IL)
  function tunT(d, eot, vox) { const D = DIEL[d], il = d === "sio2" ? 0 : Math.min(IL, eot * 0.6), th = (eot - il) * D[1] / EOX, Eil = vox / eot, Ehk = Eil * EOX / D[1]; let s = 0, V = 0;
    for (const [t, E, phi, m] of [[il, Eil, 3.1, 0.5], [th, Ehk, D[2], D[3]]]) { if (t <= 0) continue; const h = t / 60; for (let i = 0; i < 60; i++) { const p = phi - V - E * h * (i + 0.5); if (p > 0) s += 5.123 * Math.sqrt(m * p) * h; } V += E * t; }
    return { T: Math.exp(-2 * s), th, il, E: Eil * 10 }; }
  const Jg = (d, eot, vox) => J0 * vox * vox * tunT(d, eot, vox).T;
  // QPC (Бюттикер, эмээлийн потенциал): T_n = 1/(1 + exp(2π(E_n − E)/ħω_x)), Ферми-Диракаар дундажлана
  const EW = new Float64Array(31), EE = new Float64Array(31);
  function Gq(vg, Tk, B, d) { const kT = 0.08617 * Math.max(Tk, 0.02), ez = GZ * B / 2; let ws = 0, g = 0;
    for (let j = 0; j < 31; j++) { EE[j] = (j / 15 - 1) * 8 * kT; EW[j] = 1 / Math.cosh(EE[j] / (2 * kT)) ** 2; ws += EW[j]; }
    for (let j = 0; j < 31; j++) for (let n = 0; n < 9; n++) for (let sg = -1; sg <= 1; sg += 2) { const En = d.a * (d.Vp - vg) + d.wy * (n + 0.5) + sg * ez - EE[j]; g += 0.5 * EW[j] / ws / (1 + Math.exp(Math.min(60, 2 * Math.PI * En / d.wx))); }
    return g; }
  const mkDev = (ds) => { const r = rng(ds ^ 0xC0FE); return { Vp: -1.25 - 0.2 * r(), a: 9 + 3 * r(), wy: 1.6 + 0.8 * r(), wx: 0.55 + 0.15 * r(), Rs: +(0.6 + 1.9 * r()).toFixed(2) }; };
  function sweepQ(Tk, B, rn) { const out = []; for (let i = 0; i <= 240; i++) { const vg = -1.45 + i * 0.005, g = Gq(vg, Tk, B, dev) + 0.004 * rn.g(); out.push([+vg.toFixed(3), 1 / (1 / Math.max(g, 1e-4) + dev.Rs / RQ)]); } return out; }
  function rsFit(pts, half) { const flat = [], q = half ? 2 : 1; for (let i = 4; i < pts.length - 4; i++) { const s = Math.abs(pts[i + 4][1] - pts[i - 4][1]) / (pts[i + 4][0] - pts[i - 4][0]); if (s < 1.0 && pts[i][1] > 0.4) flat.push(pts[i][1]); }
    let best = 0, bs = Infinity; for (let r = 0; r <= 4.0001; r += 0.01) { let s = 0; for (const g of flat) { const gc = 1 / (1 / g - r / RQ); if (!(gc > 0) || gc > 20) { s = Infinity; break; } const e = gc * q - Math.round(gc * q); s += e * e; } if (s < bs) { bs = s; best = r; } }
    return { Rs: best, n: flat.length, rms: Math.sqrt(bs / Math.max(1, flat.length)) / q }; }

  /* ---- 3D: зүүт станц, транзисторын томруулсан загвар, криостат ---- */
  const PX = -4.6, PZ = 0.6, CX = 5.3, CZ = 0.1;
  X.add(X.rbox(2.6, 0.5, 2.2, 0.06, "#cbd5e1", { r: 0.5 }), PX, 0, PZ); X.add(X.cyl(0.85, 0.85, 0.12, "#d4d4d8", { m: 0.8, r: 0.25 }), PX, 0.5, PZ);
  const [wcv, wc] = canvas(256, 256); wc.fillStyle = "#1e293b"; wc.fillRect(0, 0, 256, 256); wc.fillStyle = "#475569"; wc.beginPath(); wc.arc(128, 128, 126, 0, TAU); wc.fill();
  for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) { const x = 14 + i * 19.5, y = 14 + j * 19.5; if ((x + 9 - 128) ** 2 + (y + 9 - 128) ** 2 < 110 ** 2) { wc.fillStyle = (i + j) % 3 ? "#818cf8" : "#a78bfa"; wc.fillRect(x, y, 17, 17); } }
  const wtex = ctex(wcv), wf = new T.Mesh(new T.CircleGeometry(0.8, 48), new T.MeshStandardMaterial({ map: wtex, roughness: 0.3, metalness: 0.4 })); wf.rotation.x = -Math.PI / 2; X.add(wf, PX, 0.625, PZ);
  X.add(X.box(0.2, 2.4, 0.2, "#475569", { m: 0.5 }), PX, 0.5, PZ - 1.0); X.add(X.box(0.25, 0.25, 1.1, "#475569", { m: 0.5 }), PX, 2.65, PZ - 0.5); X.add(X.cyl(0.12, 0.16, 0.5, "#1f2937", { m: 0.6 }), PX, 2.15, PZ);
  for (const [dx, dz] of [[-1.15, 0.25], [1.15, 0.25], [0, 1.0]]) { X.add(X.rbox(0.45, 0.35, 0.45, 0.04, "#0f172a", { r: 0.4 }), PX + dx, 0.5, PZ + dz); X.add(X.tube([[PX + dx, 0.82, PZ + dz], [PX + dx * 0.5, 0.84, PZ + dz * 0.5], [PX + dx * 0.06, 0.64, PZ + dz * 0.06]], 0.012, "#e5e7eb", { m: 0.9 }), 0, 0, 0); }
  // транзисторын загвар (нэгж хайрцгийг масштабална)
  const TG = new T.Group(); X.add(TG, 0.8, 0, 0.8); const ub = new T.BoxGeometry(1, 1, 1);
  const mk = (hex, o = {}) => new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.5, metalness: o.m ?? 0.1, transparent: o.op != null, opacity: o.op ?? 1, depthWrite: o.op == null });
  const MT = [mk("#64748b"), mk("#1e293b"), mk("#e2e8f0", { op: 0.55 }), mk("#7c3aed", { op: 0.5, m: 0.4 }), mk("#f59e0b", { r: 0.35 }), mk("#2563eb", { r: 0.4 })];
  const sub = new T.Mesh(ub, MT[0]), bx = new T.Mesh(ub, MT[1]), ox = new T.Mesh(ub, MT[2]), gt = new T.Mesh(ub, MT[3]); gt.renderOrder = 2; TG.add(sub, bx, ox, gt);
  const body = imesh(X, ub, MT[4], 3, TG), sd = imesh(X, ub, MT[5], 2, TG);
  const pb = (o, x, y, z, sx, sy, sz) => { o.visible = sx > 0; if (o.visible) { o.position.set(x, y, z); o.scale.set(sx, sy, sz); } };
  const pi = (im, i, x, y, z, sx, sy, sz) => { _m4.compose(_v2.set(x, y, z), _q.identity(), _s.set(sx, sy, sz)); im.setMatrixAt(i, _m4); };
  function buildDev() {
    const k = ak(), Lv = 0.35 + clamp(+P.L, 5, 250) / 250 * 1.4, tb = 0.05 + clamp(+P.tsi, 3, 30) / 30 * 0.3, W = 1.5; for (let i = 0; i < 3; i++) hide(body, i); hide(sd, 0); hide(sd, 1);
    if (k === "bulk") { pb(sub, 0, 0.4, 0, 3.0, 0.8, W); pb(bx, 0, 0, 0, 0); pb(ox, 0, 0.82, 0, Lv, 0.04, W); pb(gt, 0, 1.04, 0, Lv, 0.4, W); pi(body, 0, 0, 0.77, 0, Lv, 0.07, W - 0.02); for (const s of [-1, 1]) pi(sd, (s + 1) / 2, s * (Lv / 2 + 0.6), 0.71, 0, 1.2, 0.2, W - 0.02); }
    else if (k === "fdsoi") { pb(sub, 0, 0.25, 0, 3.0, 0.5, W); pb(bx, 0, 0.6, 0, 3.0, 0.2, W); pi(body, 0, 0, 0.7 + tb / 2, 0, Lv, tb, W - 0.1); pb(ox, 0, 0.72 + tb, 0, Lv, 0.04, W - 0.1); pb(gt, 0, 0.94 + tb, 0, Lv, 0.4, W - 0.1); for (const s of [-1, 1]) pi(sd, (s + 1) / 2, s * (Lv / 2 + 0.55), 0.7 + (tb + 0.15) / 2, 0, 1.1, tb + 0.15, W - 0.1); }
    else if (k === "fin") { pb(sub, 0, 0.275, 0, 3.0, 0.55, W); pb(bx, 0, 0, 0, 0); pb(ox, 0, 0.625, 0, 3.0, 0.15, W); for (let i = 0; i < 3; i++) pi(body, i, 0, 0.9, (i - 1) * 0.45, 3.0, 0.7, tb); pb(gt, 0, 1.0, 0, Lv, 0.6, W - 0.1); }
    else { pb(sub, 0, 0.275, 0, 3.0, 0.55, W); pb(bx, 0, 0, 0, 0); pb(ox, 0, 0.6, 0, 3.0, 0.1, W); const sp = Math.max(0.3, tb + 0.12); for (let i = 0; i < 3; i++) pi(body, i, 0, 0.8 + i * sp, 0, Lv + 0.3, tb, 0.9); const top = 0.8 + 2 * sp + tb / 2 + 0.12; pb(gt, 0, (0.65 + top) / 2, 0, Lv, top - 0.65, 1.25); for (const s of [-1, 1]) pi(sd, (s + 1) / 2, s * (Lv / 2 + 0.6), (0.65 + top) / 2, 0, 0.9, top - 0.65, 1.1); }
    done(body, sd);
  }
  // криостат (He-3) ба lock-in өсгөгч
  X.add(X.cyl(0.6, 0.6, 2.4, "#cbd5e1", { m: 0.85, r: 0.25 }), CX, 0, CZ); X.add(X.cyl(0.72, 0.72, 0.14, "#94a3b8", { m: 0.8 }), CX, 2.4, CZ); X.add(X.cyl(0.08, 0.08, 0.7, "#64748b", { m: 0.7 }), CX + 0.3, 2.54, CZ);
  const frost = new T.Mesh(new T.CylinderGeometry(0.63, 0.63, 1.2, 32, 1, true), basic(X, "#bae6fd", { op: 0.0, add: true, side: true })); X.add(frost, CX, 0.75, CZ);
  X.add(X.rbox(1.3, 0.45, 0.9, 0.05, "#0f172a", { r: 0.4 }), CX + 0.6, 0, CZ - 1.5); X.add(X.tube([[CX + 0.3, 2.9, CZ], [CX + 0.9, 2.6, CZ - 0.8], [CX + 0.7, 0.45, CZ - 1.3]], 0.025, "#334155"), 0, 0, 0);
  const mon1 = mon(X, 0.8, -2.4, 0, 5.4, 2.7);
  X.label("Зүүт станц (ялтас дээрх транзистор)", [PX, 3.0, PZ]); X.label("Транзисторын загвар (томруулсан)", [0.8, 2.2, 0.8]); X.label("He-3 криостат: GaAs/AlGaAs QPC", [CX, 3.2, CZ]);

  /* ---- дэлгэц ---- */
  function drawMon() {
    const c = mon1.ctx, W = mon1.W, H = mon1.H; c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
    if (tech === "scale") { const k = ak(), L = +P.L, l = lam(k, +P.tsi, +P.eot), sh = Math.sinh(L / l), pr = (vd) => { const p = []; for (let i = 0; i <= 120; i++) { const x = -0.3 * L + i / 120 * 1.6 * L; let e; if (x < 0) e = 0; else if (x > L) e = -vd; else e = VBI - (VBI * Math.sinh((L - x) / l) + (VBI + vd) * Math.sinh(x / l)) / sh; p.push([x, e]); } return p; };
      const a = pr(0.05), b = pr(+P.vds), bm = (p) => Math.max(...p.map((q) => q[1]));
      graph(c, 0, 0, W, H, { xr: [-0.3 * L, 1.3 * L], yr: [-Math.max(0.3, +P.vds) - 0.05, 0.7], xl: "x, нм (эх → ус)", yl: "E_c, эВ (V_GS = 0)", s: [{ p: a, c: "#38bdf8", w: 3 }, { p: b, c: "#f472b6", w: 3 }] });
      txt(c, `Саадын өндөр: ${nf(bm(a) * 1000, 0)} → ${nf(bm(b) * 1000, 0)} мэВ (DIBL), λ = ${nf(l, 2)} нм, L/λ = ${nf(L / l, 1)}`, W - 20, 22, { f: F(20, 800), a: "right", c: "#f8fafc" }); }
    else if (tech === "tun") { const d = dk(), eot = +P.eot, v = +P.vg, t = tunT(d, eot, v), x0 = -2, x1 = t.il + t.th + 2, D = DIEL[d], tx = (x) => 90 + (x - x0) / (x1 - x0) * (W - 130), ty = (e) => 60 + (3.6 - e) / 6 * (H - 110);
      c.fillStyle = "#334155"; c.fillRect(tx(x0), ty(0), tx(0) - tx(x0), ty(-2.2) - ty(0)); c.fillStyle = "#a3a3a3"; c.fillRect(tx(t.il + t.th), ty(-v), tx(x1) - tx(t.il + t.th), ty(-2.4) - ty(-v));
      const bar = (xa, xb, p0, E, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(tx(xa), ty(-2.4)); c.lineTo(tx(xa), ty(p0)); c.lineTo(tx(xb), ty(p0 - E * (xb - xa))); c.lineTo(tx(xb), ty(-2.4)); c.fill(); };
      if (t.il > 0) bar(0, t.il, 3.1, v / eot, "#475569"); bar(t.il, t.il + t.th, D[2] - (t.il ? v / eot * t.il : 0), v / eot * EOX / D[1], "#6d28d9");
      c.strokeStyle = "#fbbf24"; c.lineWidth = 3; c.beginPath(); for (let i = 0; i <= 80; i++) { const x = x0 + i / 80 * (x1 - x0), y = x < 0 ? 0.25 * Math.cos(x * 6) : x < t.il + t.th ? 0.25 * t.T ** (0.075 * x / (t.il + t.th)) : 0.25 * t.T ** 0.075 * Math.cos(x * 6); i ? c.lineTo(tx(x), ty(0.1 + y)) : c.moveTo(tx(x), ty(0.1 + y)); } c.stroke();
      txt(c, "Si", tx(-1), ty(-1.2), { f: F(22, 800) }); txt(c, D[0], tx(t.il + t.th / 2), ty(-1.6), { f: F(20, 800), a: "center" }); txt(c, "Хаалт", tx(x1 - 1), ty(-v - 0.8), { f: F(20, 800), a: "center", c: "#111827" });
      txt(c, `t_физ = ${nf(t.th + t.il, 2)} нм, E_ox = ${nf(t.E, 1)} МВ/см, T_WKB = ${sci(t.T, 2)}, J = ${sci(Jg(d, eot, v), 2)} А/см²`, W - 20, 24, { f: F(19, 800), a: "right", c: "#f8fafc" }); }
    else { const op = qd ? Math.min(1, qd[qd.length - 1][1] / 5) : 0.5, gw = 60 + 120 * op; c.fillStyle = "#1e3a8a"; c.fillRect(40, 60, W - 80, H - 120); c.fillStyle = "#d4a017";
      c.beginPath(); c.moveTo(W / 2 - 160, 60); c.lineTo(W / 2 + 160, 60); c.lineTo(W / 2 + 30, H / 2 - gw / 2); c.lineTo(W / 2 - 30, H / 2 - gw / 2); c.fill(); c.beginPath(); c.moveTo(W / 2 - 160, H - 60); c.lineTo(W / 2 + 160, H - 60); c.lineTo(W / 2 + 30, H / 2 + gw / 2); c.lineTo(W / 2 - 30, H / 2 + gw / 2); c.fill();
      c.fillStyle = "#94a3b8"; c.fillRect(40, H / 2 - 50, 50, 100); c.fillRect(W - 90, H / 2 - 50, 50, 100); txt(c, "Эх (омик)", 65, H / 2 + 70, { f: F(18, 700), a: "center" }); txt(c, "Ус (омик)", W - 65, H / 2 + 70, { f: F(18, 700), a: "center" });
      txt(c, "Хуваагдсан хаалт V_g", W / 2, 40, { f: F(20, 800), a: "center", c: "#fde68a" }); txt(c, `T = ${P.Tq} К (kT = ${nf(0.08617 * +P.Tq * 1000, 0)} мкэВ), B = ${P.Bf} Т (E_Z = ${nf(GZ * +P.Bf * 1000, 0)} мкэВ)${fitR ? `, R_s ≈ ${nf(fitR.Rs, 2)} кОм` : ""}`, W / 2, H - 28, { f: F(19, 700), a: "center", c: "#f8fafc" }); }
    mon1.refresh();
  }

  /* ---- туршилтууд ---- */
  function run(k, silent) {
    const row = (r) => { if (!silent) X.row(r); }, res = (h) => { if (!silent) X.result(h); }; last = k; const rn = rng(seed ^ (k === "ser" ? 0x5e : k === "ana" ? 0xa1 : 0x3e));
    if (tech === "scale") { const a = ak(), L = +P.L, eot = +P.eot, tsi = +P.tsi, vdd = +P.vds;
      if (k === "meas") { const s1 = sce(a, L, tsi, eot, 0.05), s2 = sce(a, L, tsi, eot, vdd), vm = Math.max(1, vdd), A = [], B = [];
        for (let i = 0; i <= 60; i++) { const vg = i / 60 * vm, nz = () => 1 + 0.01 * rn.g(); A.push([+vg.toFixed(3), idv(s1, a, L, eot, vg, 0.05) * nz() + 2e-13 * Math.abs(rn.g())]); B.push([+vg.toFixed(3), idv(s2, a, L, eot, vg, vdd) * nz() + 2e-13 * Math.abs(rn.g())]); }
        const Icc = 1e-7 * 1e3 / L, vth = (p) => { for (let i = 1; i < p.length; i++) if (p[i][1] >= Icc && p[i - 1][1] < Icc) { const f = Math.log(Icc / p[i - 1][1]) / Math.log(p[i][1] / p[i - 1][1]); return p[i - 1][0] + f * (p[i][0] - p[i - 1][0]); } return p[0][1] >= Icc ? -Infinity : NaN; };
        let ss = Infinity; for (let i = 0; i + 3 < B.length; i++) if (B[i + 3][1] < Icc / 3 && B[i][1] > 1e-11) ss = Math.min(ss, (B[i + 3][0] - B[i][0]) / Math.log10(B[i + 3][1] / B[i][1]) * 1000);
        const v1 = vth(A), v2 = vth(B), dibl = (v1 - v2) / (vdd - 0.05) * 1000, ion = B[Math.round(vdd / vm * 60)][1], ioff = B[0][1], ig = Jg("hfo2", Math.max(eot, 0.6), vdd) * 1e-4 * L * 1e-7, bad = s2.pt || !Number.isFinite(v2);
        X.chartCfg({ x: "V_GS, В", y: "I_D, А/мкм", type: "line", logy: true, series: [{ n: "V_DS = 0.05 В", c: "#0284c7" }, { n: `V_DS = ${vdd} В`, c: "#db2777" }] }); X.plotSet(0, A.map((p) => [p[0], Math.max(p[1], 1e-14)])); X.plotSet(1, B.map((p) => [p[0], Math.max(p[1], 1e-14)]));
        const verdict = bad ? "цоололт (punch-through) — унтрахгүй" : ss < 75 && dibl < 100 ? "суваг сайн удирдлагатай" : ss > 100 || dibl > 200 ? "богино сувгийн эффект хүчтэй" : "хүлээн зөвшөөрөгдөх";
        row(["I–V (зүүт станц)", `${ARCH[a][0]}, L = ${L} нм, t_si = ${tsi} нм, EOT = ${eot} нм`, `V_th = ${nf(v2, 3)} В, SS = ${nf(ss, 0)} мВ/дек, DIBL = ${nf(dibl, 0)} мВ/В`, `I_on = ${nf(ion * 1e6, 0)} мкА/мкм, I_off = ${sci(ioff * 1e9, 2)} нА/мкм, I_g = ${sci(ig * 1e9, 2)} нА`, verdict]);
        res(`<b>${ARCH[a][0]}, L = ${L} нм:</b> байгалийн урт λ = ${nf(s2.l, 2)} нм, L/λ = <b>${nf(L / s2.l, 1)}</b>. Хэмжилтээс V<sub>th</sub> = ${nf(v2, 3)} В (тогтмол гүйдлийн шалгуур ${sci(Icc * 1e6, 2)} мкА/мкм), SS = ${nf(ss, 0)} мВ/дек (300 К-ийн хязгаар 59.5), DIBL = ${nf(dibl, 0)} мВ/В, I<sub>on</sub>/I<sub>off</sub> = ${sci(ion / ioff, 1)} — ${verdict}. ${L / s2.l < 6 ? "L/λ &lt; 6: хаалтын тоог нэмэх (FinFET, GAA), t<sub>si</sub> эсвэл EOT-г багасгах шаардлагатай." : "L/λ ≥ 6 — сувгийг хаалт давамгайлан удирдаж байна."}`);
        X.step(0); return; }
      if (k === "ser") { const Ls = [100, 80, 65, 50, 40, 32, 26, 22, 18, 15, 12, 10, 8, 6, 5], keys = Object.keys(ARCH), C = ["#64748b", "#0891b2", "#7c3aed", "#16a34a"];
        X.chartCfg({ x: "L_g, нм", y: "DIBL, мВ/В", type: "both", logy: true, series: keys.map((q, i) => ({ n: ARCH[q][0], c: C[i] })) });
        keys.forEach((q, i) => { X.plotSet(i, Ls.map((L) => [L, Math.max(0.1, sce(q, L, tsi, eot, vdd).DIBL * (1 + 0.02 * rn.g()))])); let Lm = NaN; for (let L = 3; L <= 250; L += 0.5) { const s = sce(q, L, tsi, eot, vdd); if (s.DIBL <= 100 && s.SS <= 80) { Lm = L; break; } }
          row(["Масштабын цуврал", `${ARCH[q][0]}, t_si = ${q === "bulk" ? WDEP + " (W_dep)" : tsi} нм, EOT = ${eot} нм`, `λ = ${nf(lam(q, tsi, eot), 2)} нм`, `L_min (DIBL ≤ 100, SS ≤ 80) = ${nf(Lm, 1)} нм`, `L_min/λ = ${nf(Lm / lam(q, tsi, eot), 1)}`]); });
        res(`<b>Архитектурын харьцуулалт:</b> λ = √(ε<sub>si</sub>t<sub>si</sub>t<sub>ox</sub>/(Nε<sub>ox</sub>)) хаалтын тоо N-ээр багасдаг тул ижил t<sub>si</sub>, EOT-тэй үед GAA нь хамгийн богино сувагтай ажиллана; хавтгай транзисторт шавхагдлын гүн (~${WDEP} нм) хязгаарлагч болж 2011 оноос FinFET, 2022 оноос GAA руу шилжсэн. DIBL ≈ e<sup>−L/2λ</sup> + 2e<sup>−L/λ</sup> учир L/λ ≈ 6–8 нь практик доод хязгаар.`); X.step(1); return; }
      const ks = [1, 1.41, 2, 2.83, 4, 5.66, 8], ssm = 65, A = [], B = [];
      for (const q of ks) { const vt = 0.45 / q, st = 1e-4 * 10 ** ((0.45 - vt) / (ssm / 1000)); A.push([q, 1]); B.push([q, st]);
        row(["Деннардын масштаб", `κ = ${q}: L = ${nf(180 / q, 0)} нм, t_ox = ${nf(3 / q, 2)} нм`, `V_DD = ${nf(1.8 / q, 2)} В, V_th = ${nf(vt, 3)} В`, `сааталт ×${nf(1 / q, 2)}, нягт ×${nf(q * q, 1)}, P_дин/талбай = 1`, `P_стат/P_дин = ${sci(st, 1)}${st > 0.3 ? " — эвдрэл" : ""}`]); }
      X.chartCfg({ x: "Масштабын коэффициент κ", y: "Чадлын нягт (харьц.)", type: "both", logy: true, series: [{ n: "Динамик (Деннард: тогтмол)", c: "#2563eb" }, { n: "Статик (алдагдал, SS = 65 мВ/дек)", c: "#dc2626" }] }); X.plotSet(0, A); X.plotSet(1, B);
      res(`<b>Деннардын тогтмол талбайн масштаб</b> (1974): L, t<sub>ox</sub>, V<sub>DD</sub>, V<sub>th</sub> бүгд 1/κ, нягт κ², чадлын нягт тогтмол. Гэвч SS ≥ (kT/q)ln10 = 59.5 мВ/дек нь масштабтай буурдаггүй тул V<sub>th</sub>-г багасгахад I<sub>off</sub> ∝ 10<sup>−V_th/SS</sup> экспоненциалаар өсөж, κ ≈ ${nf(ks.find((q, i) => B[i][1] > 0.3) || 8, 1)}-д статик чадал динамиктай тэнцэнэ (~2005 он) — V<sub>DD</sub> ~0.7–1 В-д зогсож, олон цөмт архитектур, FinFET, бага SS-тэй (TFET, NC-FET) төхөөрөмжийн судалгаа эхэлсэн.`); X.step(2); return; }
    if (tech === "tun") { const d = dk(), eot = +P.eot, v = +P.vg, ks = Object.keys(DIEL), C = ["#64748b", "#0891b2", "#16a34a", "#7c3aed"];
      if (k === "meas") { const A = [], B = []; for (let i = 0; i <= 38; i++) { const vg = 0.1 + i * 0.05; A.push([+vg.toFixed(2), Jg(d, eot, vg) * Math.exp(0.05 * rn.g())]); B.push([+vg.toFixed(2), Jg("sio2", eot, vg)]); }
        X.chartCfg({ x: "V_ox ≈ V_G, В", y: "J_g, А/см²", type: "line", logy: true, series: [{ n: `${DIEL[d][0]}, EOT = ${eot} нм`, c: "#7c3aed" }, { n: `SiO₂, ${eot} нм (харьцуулах)`, c: "#64748b" }] }); X.plotSet(0, A); X.plotSet(1, B);
        const t = tunT(d, eot, v), j = Jg(d, eot, v), j0 = Jg("sio2", eot, v);
        row(["Хаалтын алдагдал", `${DIEL[d][0]} (k = ${DIEL[d][1]}), EOT = ${eot} нм, t_физ = ${nf(t.th + t.il, 2)} нм`, `J(${v} В) = ${sci(j, 2)} А/см²`, `SiO₂: ${sci(j0, 2)} А/см²`, d === "sio2" ? "эталон" : `${sci(j0 / j, 1)} дахин бага`]);
        res(`<b>${DIEL[d][0]}, EOT = ${eot} нм:</b> физик зузаан ${nf(t.th + t.il, 2)} нм${t.il ? ` (үүнд ${t.il} нм SiO₂ IL)` : ""}, E<sub>ox</sub> = ${nf(t.E, 1)} МВ/см, WKB нэвтрэх магадлал T = ${sci(t.T, 2)} → J<sub>g</sub> = <b>${sci(j, 2)} А/см²</b>. ${d === "sio2" ? "SiO₂-ийн ~1.2 нм-ээс нимгэн үед шууд туннелийн гүйдэл (зузаан 0.2 нм буурахад ~10×) хүлээн зөвшөөрөгдөхгүй болдог." : `Ижил багтаамжид өндөр k нь ${nf((t.th + t.il) / eot, 1)} дахин зузаан, гэхдээ саад φ<sub>B</sub> = ${DIEL[d][2]} эВ бага тул ашиг нь k·√(m*φ<sub>B</sub>) үржвэрээр тодорхойлогдоно.`}`); X.step(3); return; }
      if (k === "ser") { X.chartCfg({ x: "EOT, нм", y: `J_g(${v} В), А/см²`, type: "line", logy: true, series: ks.map((q, i) => ({ n: DIEL[q][0], c: C[i] })) }); ks.forEach((q, i) => { const p = []; for (let e = 0.5; e <= 3.001; e += 0.05) p.push([+e.toFixed(2), Math.max(1e-14, Jg(q, e, v))]); X.plotSet(i, p); });
        row(["EOT цуврал", `V_G = ${v} В, 4 диэлектрик`, `EOT = 1 нм: ${ks.map((q) => `${DIEL[q][0]} ${sci(Jg(q, 1, v), 1)}`).join(", ")} А/см²`, "WKB + 0.5 нм IL", "графикийг харна"]); res(`<b>J<sub>g</sub>(EOT) цуврал:</b> ln J шугамаар буурна (налалт ∝ k·√(m*φ<sub>B</sub>)/3.9). HfO₂ ба Al₂O₃ нь SiO₂-оос олон эрэмбээр бага алдагдалтай; Si₃N₄-ийн саад бага тул ашиг нь хязгаарлагдмал.`); X.step(3); return; }
      const lim = [[1e2, "өндөр гүйцэтгэл ≤ 10² А/см²"], [1e-2, "бага чадал ≤ 10⁻² А/см²"]];
      for (const q of ks) { const em = lim.map(([J]) => { for (let e = 0.4; e <= 4; e += 0.01) if (Jg(q, e, v) <= J) return e; return NaN; }); row(["Хамгийн бага EOT", `${DIEL[q][0]} (k = ${DIEL[q][1]}, φ_B = ${DIEL[q][2]} эВ)`, `${lim[0][1]}: ${nf(em[0], 2)} нм`, `${lim[1][1]}: ${nf(em[1], 2)} нм`, `C_ox = ${nf(EOX * 8.854 / em[0], 1)} фФ/мкм²`]); }
      res(`<b>Диэлектрикийн сонголт (V<sub>G</sub> = ${v} В):</b> хүснэгтэд алдагдлын жишээ хязгаарыг (сургалтын) хангах хамгийн бага EOT. Өндөр k (HfO₂) нь EOT-г 1 нм-ээс доош бууруулах боломж олгодог — 45 нм-ийн үеэс (2007) HfO₂/металл хаалт хэрэглэгдэж байна; IL-ийн 0.5 нм нь доод хязгаарыг тогтооно.`); X.step(3); return; }
    // qpc
    const B = +P.Bf, half = B > 3;
    if (k === "ser") { const Ts = [0.1, 1, 2, 4], C = ["#1d4ed8", "#0891b2", "#f59e0b", "#dc2626"]; X.chartCfg({ x: "V_g, В", y: "G, 2e²/h", type: "line", series: Ts.map((q, i) => ({ n: `T = ${q} К`, c: C[i] })) });
      Ts.forEach((q, i) => { const p = sweepQ(q, B, rn); X.plotSet(i, p); let f = 0, n = 0; for (let j = 4; j < p.length - 4; j++) if (p[j][1] > 0.4) { n++; if (Math.abs(p[j + 4][1] - p[j - 4][1]) / 0.04 < 1) f++; }
        row(["QPC, температур", `T = ${q} К, B = ${B} Т`, `kT = ${nf(0.08617 * q * 1000, 0)} мкэВ, kT/ħω_y ≈ ${nf(0.08617 * q / dev.wy, 2)}`, `тэгш хэсэг ${nf(100 * f / Math.max(1, n), 0)} %`, f / Math.max(1, n) > 0.3 ? "алхам тод" : "дулаанаар бүдгэрсэн"]); });
      res(`<b>Температурын нөлөө:</b> Ферми-Диракийн тархалт −∂f/∂E-ийн өргөн ~3.5kT нь подзурвасын зай ħω<sub>y</sub>-тай ойртоход (≈ ${nf(dev.wy / (3.5 * 0.08617), 1)} К) алхмууд арилдаг — тиймээс квант дамжуулалтыг He-3/шингэлтийн хөргөгчид хэмждэг.`); X.step(5); return; }
    if (k === "meas" || !qd) { qd = sweepQ(+P.Tq, B, rn); fitR = null; X.chartCfg({ x: "V_g, В", y: "G, 2e²/h", type: "line", series: [{ n: "Хэмжсэн G (R_s-тэй)", c: "#2563eb" }, { n: "R_s засварласан", c: "#dc2626" }] }); X.plotSet(0, qd);
      row(["QPC G(V_g)", `T = ${P.Tq} К, B = ${B} Т`, `G(−0.25 В) = ${nf(qd[qd.length - 1][1], 2)}·2e²/h`, "R_s засваргүй — тэгш хэсэг бүхэл биш", "«Дүн шинжилгээ» → R_s"]); X.step(4); if (B > 3) X.step(5); if (k === "meas") { res(`<b>QPC:</b> G(V<sub>g</sub>) алхамтай боловч дараалсан эсэргүүцлээс (омик контакт, 2DEG) болж тэгш хэсгүүд 1, 2, 3·(2e²/h)-ээс доогуур байна. «Дүн шинжилгээ»-гээр R<sub>s</sub>-г олж засварла.`); return; } }
    fitR = rsFit(qd, half); if (fitR.n < 10) { fitR = null; row(["R_s засвар", `T = ${P.Tq} К`, "тэгш хэсэг олдсонгүй", "—", "температурыг бууруулна"]); res("<b>R<sub>s</sub>-г тодорхойлох боломжгүй:</b> дулааны бүдгэрлээс тэгш хэсэг алга — T-г 1 К-ээс доош бууруулж дахин хэмжинэ."); return; }
    const cor = qd.map(([x, g]) => [x, 1 / (1 / Math.max(g, 1e-4) - fitR.Rs / RQ)]); X.plotSet(1, cor.map(([x, g]) => [x, clamp(g, -0.5, 20)]));
    const xs = []; for (let m = 1; m <= 6; m++) { const lv = half ? m / 2 - 0.25 : m - 0.5; for (let i = 1; i < cor.length; i++) if (cor[i - 1][1] < lv && cor[i][1] >= lv) { xs.push(cor[i][0]); break; } } const dv = xs.length > 1 ? (xs[xs.length - 1] - xs[0]) / (xs.length - 1) : NaN;
    row(["R_s засвар", `${fitR.n} тэгш цэг, ${half ? "e²/h (спин салсан)" : "2e²/h"} шатлал`, `R_s = ${nf(fitR.Rs, 2)} кОм (симуляцийн ${dev.Rs})`, `тэгш хэсгийн RMS ${nf(fitR.rms, 3)}`, `алхмын зай ΔV_g ≈ ${nf(dv * 1000, 0)} мВ`]);
    res(`<b>Квант дамжуулалт:</b> R<sub>s</sub> = ${nf(fitR.Rs, 2)} кОм-ыг хасахад тэгш хэсгүүд ${half ? "e²/h-ийн хагас бүхэл" : "2e²/h-ийн бүхэл"} үржвэрт тохирно (RMS ${nf(fitR.rms, 3)}). Нарийссан хэсэг бүрт нэг горим (суваг) T ≈ 1 нэвтрүүлж, Ландауэр G = (2e²/h)ΣT<sub>n</sub> — баллистик тээвэр (сарнилгүй). ${half ? "Зееман задрал спиний доройтлыг арилгаж хагас алхам үүсгэв." : "Соронзон орон B > 3 Т өгвөл спин салж e²/h алхам гарна."} R<sub>Q</sub> = h/2e² = 12.906 кОм.`); X.step(4);
  }

  const LOOK = { scale: [[-1.6, 1.0, 0.7], 7.5], tun: [[0.8, 1.2, 0.2], 6.5], qpc: [[3.6, 1.4, 0.0], 7.0] };
  const CH = { scale: { x: "V_GS, В", y: "I_D, А/мкм", type: "line", logy: true, series: [{ n: "V_DS = 0.05 В", c: "#0284c7" }, { n: "V_DS = V_DD", c: "#db2777" }] }, tun: { x: "V_ox ≈ V_G, В", y: "J_g, А/см²", type: "line", logy: true, series: [{ n: "Сонгосон диэлектрик", c: "#7c3aed" }, { n: "SiO₂", c: "#64748b" }] }, qpc: { x: "V_g, В", y: "G, 2e²/h", type: "line", series: [{ n: "Хэмжсэн G", c: "#2563eb" }, { n: "R_s засварласан", c: "#dc2626" }] } };
  function setTech(first) { tech = has(TECH, P.tech) ? P.tech : "scale"; for (const k in PK) if (k !== tech) showP(PK[k], false); showP(PK[tech], true); if (!first) X.look(LOOK[tech][0], LOOK[tech][1]); qd = null; fitR = null; last = null; X.chartCfg(CH[tech]); X.plotClear(); dirty = true; }

  const I = {
    title: "Наноэлектроник: MOSFET-ийн масштаб, богино сувгийн эффект, хаалтын туннель, квант дамжуулалт",
    goal: "Транзисторын <b>байгалийн урт λ</b>-аар хавтгай, FD-SOI, FinFET, GAA архитектурын <b>богино сувгийн эффект</b> (V<sub>th</sub> roll-off, DIBL, SS)-ийг I–V хэмжилтээр гаргаж, <b>Деннардын масштаб</b> яагаад эвдэрснийг тайлбарлах; хаалтын диэлектрикийн <b>туннелийн гүйдлийг</b> WKB-ээр тооцож өндөр k материал сонгох; GaAs квант цэгэн контактын <b>G₀ = 2e²/h алхмыг</b> хэмжиж, дараалсан эсэргүүцэл, температур, соронзон орны нөлөөг тогтоох.",
    kit: ["Хагас дамжуулагчийн параметр анализатор (SMU, фА түвшин)", "Зүүт станц, микроманипулятор, вольфрам зүү", "Тест ялтас: bulk, FD-SOI, FinFET, GAA (L = 5–250 нм)", "MOS конденсатор (SiO₂, Si₃N₄, Al₂O₃, HfO₂)", "He-3 криостат (0.1–10 К), хэт дамжуулагч соронз 8 Т", "Lock-in өсгөгч, GaAs/AlGaAs 2DEG дээрх хуваагдсан хаалт"],
    theory: "<p><b>Байгалийн урт</b> (Колинж): λ = √(ε<sub>si</sub>t<sub>si</sub>t<sub>ox</sub>/(Nε<sub>ox</sub>)), N = 1 (нэг хаалт; хавтгайд t<sub>si</sub> → шавхагдлын гүн), 3 (FinFET), 4 (GAA). Лю (1993): ΔV<sub>th</sub> = −(2(V<sub>bi</sub> − φ<sub>s</sub>) + V<sub>DS</sub>)·(e<sup>−L/2λ</sup> + 2e<sup>−L/λ</sup>), DIBL = −∂V<sub>th</sub>/∂V<sub>DS</sub>, SS = m(kT/q)ln10/(1 − 2e<sup>−L/2λ</sup>). Гүйдэл: EKV I<sub>D</sub> = I<sub>S</sub>(ln²(1 + e<sup>(V_G−V_th)/2nU_T</sup>) − ln²(1 + e<sup>(V_G−V_th−nV_D)/2nU_T</sup>)), хурдны ханалт v<sub>sat</sub> = 10⁷ см/с, R<sub>SD</sub> = 100 Ом·мкм.</p>" +
      "<p><b>Деннард</b> (1974): L, t<sub>ox</sub>, V → 1/κ үед нягт κ², чадлын нягт тогтмол. SS ≥ 59.5 мВ/дек (300 К) тул V<sub>th</sub> багасахад I<sub>off</sub> = I<sub>0</sub>·10<sup>−V_th/SS</sup> өснө.</p>" +
      "<p><b>Туннель</b>: WKB T = exp(−2∫√(2m*(φ<sub>B</sub> − qV(x)))/ħ dx), трапец саад; EOT = t<sub>IL</sub> + t<sub>hk</sub>·3.9/k; J ≈ J<sub>0</sub>V²T (J<sub>0</sub> — SiO₂-ийн хэмжилтээр тохируулсан тогтмол), V<sub>ox</sub> ≈ V<sub>G</sub> (n⁺ хаалт, урвуу горим). <b>Квант цэгэн контакт</b>: Ландауэр G = (2e²/h)ΣT<sub>n</sub>, Бюттикерийн эмээл T<sub>n</sub> = 1/(1 + e<sup>2π(E_n−E)/ħω_x</sup>), E<sub>n</sub> = αe(V<sub>p</sub> − V<sub>g</sub>) + ħω<sub>y</sub>(n + ½) ± ½g*μ<sub>B</sub>B (1D-д |g*| ≈ 1); хэмжигдэх G = 1/(1/G + R<sub>s</sub>).</p>",
    safety: "Зүүт станцад ESD бугуйвч, газардуулга заавал — нимгэн (&lt; 2 нм) хаалт статик цэнэгээр цоологдоно; SMU-ийн гүйдлийн хязгаар (compliance) тавина. Криостатын шингэн гелий (4.2 К) — хүйтэн түлэгдэлт, хүчилтөрөгчийн дутагдлаас сэргийлж нүүрний хамгаалалт, агааржуулалт; хэт дамжуулагч соронзны quench-ийн үед өрөөнөөс гарах; 8 Т орноос зүрхний аппараттай хүнийг хол байлгах.",
    steps: ["I–V хэмжиж V_th, SS, DIBL, I_on/I_off-ийг гаргана", "Урт багасгах цувралаар 4 архитектурыг харьцуулна", "Деннардын масштабын эвдрэлийг тайлбарлана", "Хаалтын туннелийн гүйдлийг EOT ба диэлектрикээр харьцуулна", "QPC-ийн G(V_g)-ийг хэмжиж R_s-ийг засварлана", "Температур ба соронзон орны нөлөөг тогтооно"],
    params: [
      { k: "tech", n: "Туршилт", opts: Object.keys(TECH).map((k) => [k, TECH[k]]), v: "scale" },
      { k: "arch", n: "Архитектур", opts: Object.keys(ARCH).map((k) => [k, ARCH[k][0]]), v: "fin" }, { k: "L", n: "Хаалтын урт L_g", u: "нм", min: 5, max: 250, step: 1, v: 20 },
      { k: "tsi", n: "Биеийн зузаан / сэрвээний өргөн t_si", u: "нм", min: 3, max: 30, step: 0.5, v: 7 }, { k: "eot", n: "Эквивалент ислийн зузаан EOT", u: "нм", min: 0.5, max: 3, step: 0.05, v: 0.9 },
      { k: "vds", n: "Тэжээлийн хүчдэл V_DD", u: "В", min: 0.3, max: 1.2, step: 0.05, v: 0.75 },
      { k: "diel", n: "Хаалтын диэлектрик", opts: Object.keys(DIEL).map((k) => [k, `${DIEL[k][0]} (k = ${DIEL[k][1]})`]), v: "hfo2" }, { k: "vg", n: "Хаалтын хүчдэл V_G", u: "В", min: 0.2, max: 2, step: 0.05, v: 1 },
      { k: "Tq", n: "Криостатын температур T", u: "К", min: 0.05, max: 10, step: 0.05, v: 0.3 }, { k: "Bf", n: "Соронзон орон B", u: "Т", min: 0, max: 8, step: 0.5, v: 0 },
    ],
    actions: [{ k: "meas", n: "Хэмжих", pri: true, icon: "play" }, { k: "ser", n: "Цуврал", icon: "timer" }, { k: "ana", n: "Дүн шинжилгээ", icon: "check" }],
    chart: { x: "V_GS, В", y: "I_D, А/мкм", type: "line", logy: true, series: [{ n: "V_DS = 0.05 В" }, { n: "V_DS = V_DD" }] },
    cols: ["Туршилт", "Төхөөрөмж / нөхцөл", "Хэмжсэн", "Тооцоо / харьцуулалт", "Дүгнэлт"],
    view: { pos: [0.4, 5.4, 11.4], target: [0.2, 1.0, 0] },
    reset() { seed = newSeed(); dseed = seed; dev = mkDev(dseed); setTech(true); buildDev(); X.result(null); },
    onParam(k) {
      if (k === "tech") { setTech(); return; }
      if (k === "arch" || k === "L" || k === "tsi") buildDev();
      if (tech === "qpc" && (k === "Tq" || k === "Bf")) fitR = null;
      dirty = true;
    },
    onAction(k) { if (!has({ meas: 1, ser: 1, ana: 1 }, k)) return; seed = (seed * 1664525 + 1013904223) >>> 0; run(k, false); dirty = true; },
    tick(dt, t) { t = fin(t); frost.material.opacity = tech === "qpc" ? 0.12 + 0.05 * Math.sin(t * 1.5) : 0; if (dirty && g8(dt)) { dirty = false; drawMon(); } },
    read() {
      const r = [["Туршилт", TECH[tech]]];
      if (tech === "scale") { const a = ak(), s = sce(a, +P.L, +P.tsi, +P.eot, +P.vds); r.push(["λ (байгалийн урт)", nf(s.l, 2), "нм"], ["L/λ", nf(+P.L / s.l, 1)], ["V_th (загвар)", nf(s.Vth, 3), "В"], ["SS / DIBL", `${nf(s.SS, 0)} / ${nf(s.DIBL, 0)}`, "мВ"], ["I_on (загвар)", nf(idv(s, a, +P.L, +P.eot, +P.vds, +P.vds) * 1e6, 0), "мкА/мкм"]); }
      if (tech === "tun") { const t = tunT(dk(), +P.eot, +P.vg); r.push(["Физик зузаан", nf(t.th + t.il, 2), "нм"], ["E_ox", nf(t.E, 1), "МВ/см"], ["T_WKB", sci(t.T, 2)], ["J_g", sci(Jg(dk(), +P.eot, +P.vg), 2), "А/см²"]); }
      if (tech === "qpc") r.push(["kT", nf(0.08617 * +P.Tq * 1000, 0), "мкэВ"], ["Зееман E_Z", nf(GZ * +P.Bf * 1000, 0), "мкэВ"], ["R_Q = h/2e²", "12.906", "кОм"], ["R_s (тохируулга)", fitR ? nf(fitR.Rs, 2) : "—", "кОм"]);
      return r;
    },
    busy: () => false,
    snap: () => ({ seed, dseed, last }),
    load(s) {
      if (!s) return; const ns = +s.seed >>> 0, nd = +s.dseed >>> 0; if (ns) seed = ns; if (nd && nd !== dseed) { dseed = nd; dev = mkDev(dseed); qd = null; fitR = null; }
      buildDev(); if (typeof s.last === "string" && has({ meas: 1, ser: 1, ana: 1 }, s.last)) run(s.last, true); dirty = true;
    },
    dispose() { ub.dispose(); MT.forEach((m) => m.dispose()); wtex.dispose(); },
  };
  return I;
};

/* ======================= comp — нанокомпозит: Халпин–Цай, агломерац, перколяцийн босго (3D Монте-Карло) ======================= */
M.comp = (X) => {
  const P = X.p, low = isLow();
  const TECH = { mech: "Уян харимхайн модуль (Халпин–Цай)", perc: "Цахилгаан дамжуулалтын перколяц" };
  const PK = { mech: ["ori"], perc: [] };
  // дүүргэгч: нэр, үр дүнтэй E_f (ГПа), AR (L/d эсвэл D/t), хэлбэр, σ₀ (См/м), агломерацын φ_a (%), ρ (г/см³), өнгө
  const FIL = { cnt: ["Олон ханат CNT", 450, 500, "rod", 1e4, 0.8, 1.8, "#374151"], agnw: ["Мөнгөн нано утас (AgNW)", 80, 300, "rod", 1e6, 2, 10.5, "#e5e7eb"], gnp: ["Графен нано хавтан (GNP)", 400, 300, "plate", 1e3, 1.5, 2.2, "#1f2937"],
    clay: ["Монтмориллонит шавар", 170, 80, "plate", 0, 3, 2.8, "#d6b88f"], sio2: ["SiO₂ нано бөөм (20 нм)", 70, 1, "sph", 0, 10, 2.2, "#bae6fd"] };
  // матриц: нэр, E_m (ГПа), σ_m (См/м), ρ, эвдрэлийн суналт ε_f, өнгө
  const MAT = { epoxy: ["Эпокси", 3.0, 1e-13, 1.2, 0.045, "#f59e0b"], pp: ["Полипропилен (PP)", 1.5, 1e-14, 0.91, 0.25, "#f1f5f9"], pa6: ["Полиамид 6 (PA6)", 2.8, 1e-12, 1.14, 0.12, "#fde68a"], al: ["Хөнгөн цагаан (Al)", 70, 3.5e7, 2.7, 0.15, "#94a3b8"], al2o3: ["Хөнгөн цагааны исэл (Al₂O₃)", 380, 1e-12, 3.95, 0.002, "#f8fafc"] };
  const ORI = { al: "Нэг чиглэлд", r2: "Хавтгайд санамсаргүй", r3: "3D санамсаргүй" };
  const fk = () => (has(FIL, P.fil) ? P.fil : "cnt"), mk = () => (has(MAT, P.mat) ? P.mat : "epoxy");
  let tech = "mech", seed = 1, mE = [], pd = [], etaC = NaN, sig = null, last = null, anim = 0, sw = null, dirty = true; const g8 = gate(8);

  /* ---- Халпин–Цай + агломерац ---- */
  const ht = (Em, Ef, f, z) => { const r = Ef / Em, h = (r - 1) / (r + z); return Em * (1 + z * h * f) / (1 - h * f); };
  const qEff = (f, q, F) => q * Math.exp(-f * 100 / F[5]);
  function Ec(Em, F, f, ori, q) { const qe = q < 0 ? 1 : qEff(f, q, F), E1 = ht(Em, 0.15 * F[1], (1 - qe) * f, 2), AR = F[2], fd = qe * f;
    if (F[3] === "sph") return ht(E1, F[1], fd, 2);
    const EL = ht(E1, F[1], fd, F[3] === "rod" ? 2 * AR : 2 * AR / 3), ET = ht(E1, F[1], fd, 2);
    if (ori === "al") return EL; if (F[3] === "plate") return ori === "r2" ? EL : 0.49 * EL + 0.51 * ET; return ori === "r2" ? 0.375 * EL + 0.625 * ET : 0.184 * EL + 0.816 * ET; }
  /* ---- перколяц: зөөлөн цөмт саваа, хасагдсан эзэлхүүн (Балберг) ---- */
  const ARS = 30, LB = low ? 2.0 : 2.5, NS = low ? 500 : 1200, NPL = low ? 200 : 400, NSP = low ? 300 : 600, DS = 1.2 / ARS, VB = LB ** 3;
  const vex = (D) => Math.PI / 2 * D + 2 * Math.PI * D * D + 4 / 3 * Math.PI * D ** 3;
  const arEff = () => FIL[fk()][2] * (0.3 + 0.7 * clamp(+P.disp, 0, 1));
  const etaOf = (phi) => { const d = 1 / arEff(); return phi / (Math.PI * d * d / 4) * vex(1.2 * d); }, phiOf = (eta) => { const d = 1 / arEff(); return eta * (Math.PI * d * d / 4) / vex(1.2 * d); };
  const SC = new Float32Array(NS * 3), SU = new Float32Array(NS * 3), UF = new Int32Array(NS + 2), CS = new Int32Array(NS + 2);
  const fnd = (i) => { while (UF[i] !== i) { UF[i] = UF[UF[i]]; i = UF[i]; } return i; }, uni = (a, b) => { a = fnd(a); b = fnd(b); if (a !== b) UF[a] = b; };
  function mc(N, rn) {
    N = Math.min(N, NS); const H = 0.5, D2 = DS * DS; for (let i = 0; i < N + 2; i++) UF[i] = i;
    for (let i = 0; i < N; i++) { const j = i * 3; SC[j] = rn() * LB; SC[j + 1] = rn() * LB; SC[j + 2] = rn() * LB; const z = 2 * rn() - 1, a = TAU * rn(), s = Math.sqrt(1 - z * z); SU[j] = s * Math.cos(a); SU[j + 1] = z; SU[j + 2] = s * Math.sin(a);
      const ey = H * Math.abs(SU[j + 1]); if (SC[j + 1] - ey <= 0) uni(i, N); if (SC[j + 1] + ey >= LB) uni(i, N + 1); }
    const lim = (1 + DS) ** 2;
    for (let i = 0; i < N; i++) { const a = i * 3; for (let k = i + 1; k < N; k++) { const b = k * 3, wx = SC[a] - SC[b], wy = SC[a + 1] - SC[b + 1], wz = SC[a + 2] - SC[b + 2]; if (wx * wx + wy * wy + wz * wz > lim) continue;
      const B = SU[a] * SU[b] + SU[a + 1] * SU[b + 1] + SU[a + 2] * SU[b + 2], d = SU[a] * wx + SU[a + 1] * wy + SU[a + 2] * wz, e = SU[b] * wx + SU[b + 1] * wy + SU[b + 2] * wz, den = 1 - B * B;
      let s = den > 1e-9 ? clamp((B * e - d) / den, -H, H) : 0; const t = clamp(B * s + e, -H, H); s = clamp(B * t - d, -H, H);
      const px = wx + s * SU[a] - t * SU[b], py = wy + s * SU[a + 1] - t * SU[b + 1], pz = wz + s * SU[a + 2] - t * SU[b + 2]; if (px * px + py * py + pz * pz < D2) uni(i, k); } }
    CS.fill(0, 0, N + 2); let big = 0, nc = 0; for (let i = 0; i < N; i++) { const r = fnd(i); if (!CS[r]++) nc++; if (CS[r] > big) big = CS[r]; }
    return { N, span: fnd(N) === fnd(N + 1), nc, big: big / Math.max(1, N) };
  }

  /* ---- 3D ---- */
  const C0 = [-1.0, 0.35, 0.6], S3 = 2.4 / LB;
  const cyg = new T.CylinderGeometry(1, 1, 1, 6, 1), stk = imesh(X, cyg, new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4, metalness: 0.3 }), NS);
  const plt = imesh(X, new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 }), NPL), sph = imesh(X, new T.SphereGeometry(1, 8, 6), new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 }), NSP);
  tint(stk, NS, "#374151", X); tint(plt, NPL, "#1f2937", X); tint(sph, NSP, "#bae6fd", X);
  const edges = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(2.4, 2.4, 2.4)), new T.LineBasicMaterial({ color: X.col("#94a3b8") })); X.add(edges, C0[0], C0[1] + 1.2, C0[2]);
  const mtxM = new T.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.1, depthWrite: false, roughness: 0.2 }), mtx = new T.Mesh(new T.BoxGeometry(2.38, 2.38, 2.38), mtxM); X.add(mtx, C0[0], C0[1] + 1.2, C0[2]);
  const elB = X.box(2.6, 0.06, 2.6, "#b45309", { m: 0.8, r: 0.3 }), elT = X.box(2.6, 0.06, 2.6, "#b45309", { m: 0.8, r: 0.3 }); X.add(elB, C0[0], C0[1] - 0.06, C0[2]); X.add(elT, C0[0], C0[1] + 2.4, C0[2]);
  X.add(X.cyl(0.9, 1.1, 0.35, "#334155", { m: 0.4 }), C0[0], 0, C0[2]);
  // сунгалтын машин (UTM)
  const UX = -5.0; X.add(X.rbox(2.0, 0.4, 1.0, 0.05, "#1e293b", { r: 0.4 }), UX, 0, 0.2); for (const dx of [-0.75, 0.75]) X.add(X.cyl(0.07, 0.07, 3.0, "#cbd5e1", { m: 0.8, r: 0.2 }), UX + dx, 0.4, 0.2);
  X.add(X.box(1.8, 0.25, 0.5, "#334155", { m: 0.5 }), UX, 3.4, 0.2); const xh = X.box(1.7, 0.22, 0.45, "#2563eb", { m: 0.4 }); X.add(xh, UX, 2.2, 0.2);
  X.add(X.box(0.24, 0.4, 0.2, "#475569", { m: 0.6 }), UX, 0.4, 0.2); const ug = X.box(0.24, 0.4, 0.2, "#475569", { m: 0.6 }); X.add(ug, UX, 1.8, 0.2);
  const spec = X.box(0.12, 1.2, 0.04, "#f59e0b", { r: 0.5 }); X.add(spec, UX, 0.7, 0.2);
  // 4 зүүт эсэргүүцэл хэмжигч
  const QX = 4.4; X.add(X.rbox(1.6, 0.5, 1.2, 0.05, "#e2e8f0", { r: 0.5 }), QX, 0, 0.6); X.add(X.box(0.8, 0.04, 0.8, "#f59e0b", { r: 0.5 }), QX, 0.5, 0.6); X.add(X.box(0.15, 1.3, 0.15, "#475569"), QX, 0.5, 0.0);
  const pins = imesh(X, new T.CylinderGeometry(1, 1, 1, 6, 1), new T.MeshStandardMaterial({ color: X.col("#e5e7eb"), metalness: 0.9, roughness: 0.2 }), 4); for (let i = 0; i < 4; i++) orient(pins, i, QX - 0.24 + i * 0.16, 0.85, 0.6, 0, 1, 0, 0.015, 0.7); done(pins);
  X.add(X.box(0.8, 0.2, 0.3, "#475569"), QX, 1.2, 0.45);
  const mon1 = mon(X, 1.6, -2.4, 0, 5.0, 2.6);
  X.label("Нанокомпозитын бүтэц (дүрслэл)", [C0[0], 3.2, C0[2]]); X.label("Сунгалтын машин (ISO 527)", [UX, 3.9, 0.2]); X.label("4 зүүт эсэргүүцэл хэмжигч", [QX, 1.9, 0.6]);

  function vizMech() {
    const F = FIL[fk()], rn = rng(seed ^ 0x77), q = clamp(+P.disp, 0, 1), f = +P.phi / 100, ori = has(ORI, P.ori) ? P.ori : "r3", sh = F[3], cap = sh === "rod" ? Math.min(NS, 300) : sh === "plate" ? NPL : NSP;
    const n = Math.round(clamp(40 + f * 100 * 50, 40, cap)), qe = qEff(f, q, F), nag = Math.round(n * (1 - qe)), cl = []; for (let i = 0; i < Math.max(1, Math.ceil(nag / 25)); i++) cl.push([0.3 + rn() * 1.8, 0.3 + rn() * 1.8, 0.3 + rn() * 1.8]);
    stk.count = sh === "rod" ? n : 0; plt.count = sh === "plate" ? n : 0; sph.count = sh === "sph" ? n : 0; const col = X.col(F[7]);
    for (let i = 0; i < n; i++) { let x, y, z; if (i < nag) { const c = cl[i % cl.length]; x = c[0] + 0.15 * rn.g(); y = c[1] + 0.15 * rn.g(); z = c[2] + 0.15 * rn.g(); } else { x = 0.1 + rn() * 2.2; y = 0.1 + rn() * 2.2; z = 0.1 + rn() * 2.2; }
      x = clamp(x, 0.05, 2.35) + C0[0] - 1.2; y = clamp(y, 0.05, 2.35) + C0[1]; z = clamp(z, 0.05, 2.35) + C0[2] - 1.2; let dx = 1, dy = 0, dz = 0; const a = TAU * rn(), c = 2 * rn() - 1, s = Math.sqrt(1 - c * c);
      if (sh === "rod") { if (ori === "r2") { dx = Math.cos(a); dz = Math.sin(a); } else if (ori === "r3" || i < nag) { dx = s * Math.cos(a); dy = c; dz = s * Math.sin(a); } orient(stk, i, x, y, z, dx + 1e-4, dy, dz, fk() === "agnw" ? 0.012 : 0.009, 0.55); stk.setColorAt(i, col); }
      else if (sh === "plate") { let nx = 0, ny = 1, nz = 0; if (ori === "r3" || i < nag) { nx = s * Math.cos(a); ny = c; nz = s * Math.sin(a); } orient(plt, i, x, y, z, nx + 1e-4, ny, nz, 0.3, 0.012); plt.setColorAt(i, col); }
      else { put(sph, i, x, y, z, 0.03); sph.setColorAt(i, col); } }
    done(stk, plt, sph);
  }
  function vizPerc(r) {
    const N = r.N, s = S3, ox = C0[0] - 1.2, oz = C0[2] - 1.2, sp = fnd(N), cOr = X.col("#f97316"), cB = X.col("#475569"), cG = X.col("#94a3b8"); stk.count = N; plt.count = 0; sph.count = 0;
    for (let i = 0; i < N; i++) { const j = i * 3; orient(stk, i, ox + SC[j] * s, C0[1] + SC[j + 1] * s, oz + SC[j + 2] * s, SU[j] + 1e-5, SU[j + 1], SU[j + 2], 0.014, s); const rr_ = fnd(i); stk.setColorAt(i, r.span && rr_ === sp ? cOr : CS[rr_] > 3 ? cB : cG); }
    done(stk);
  }
  function setVis() { const pc = tech === "perc"; elB.visible = elT.visible = pc; mtxM.color.copy(X.col(MAT[mk()][5])); if (!pc) vizMech(); else { stk.count = 0; plt.count = 0; sph.count = 0; } }

  /* ---- дэлгэц ---- */
  function drawMon() {
    const c = mon1.ctx, W = mon1.W, H = mon1.H; c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H); const m = MAT[mk()], fl = FIL[fk()];
    if (tech === "mech") { const Em = m[1], E = Ec(Em, fl, +P.phi / 100, P.ori, +P.disp), ef = m[4] * Math.max(0.15, 1 - 1.5 * Math.cbrt(+P.phi / 100) - 0.5 * (1 - +P.disp)), ys = (e) => Math.min(Em * e, Em * m[4] * 0.6 + 0.1 * Em * (e - m[4] * 0.6));
      const a = [], b = []; for (let i = 0; i <= 60; i++) { const e = m[4] * i / 60; a.push([e * 100, ys(e) * 1000]); if (e <= ef) b.push([e * 100, ys(e) * E / Em * 1000]); }
      graph(c, 0, 0, W, H, { xr: [0, m[4] * 100], yr: [0, Math.max(...b.map((p) => p[1]), ...a.map((p) => p[1])) * 1.15], xl: "ε, %", yl: "σ, МПа (схем)", s: [{ p: a, c: "#94a3b8", w: 3 }, { p: b, c: "#f97316", w: 3 }] });
      txt(c, `${m[0]}: E = ${nf(Em, 1)} → ${nf(E, 2)} ГПа (${E >= Em ? "+" : ""}${nf((E / Em - 1) * 100, 0)} %), ε_эвдр ${nf(m[4] * 100, 1)} → ${nf(ef * 100, 1)} %`, W - 20, 22, { f: F(19, 800), a: "right", c: "#f8fafc" }); }
    else { const p = sw ? sw.res : pd; if (!p.length) { txt(c, `Монте-Карло: ${ARS}:1 саваа, хайрцаг ${LB}·l, «Цуврал» → P(φ)`, 30, 40, { f: F(22), c: "#f8fafc" }); txt(c, `Онолын φ_c ≈ ${nf(phiOf(1.4) * 100, 3)} % (AR_eff = ${nf(arEff(), 0)})`, 30, 80, { f: F(22), c: "#fbbf24" }); mon1.refresh(); return; }
      graph(c, 0, 0, W, H, { xr: [0, 3.2], yr: [0, 1.05], xl: "η = n·⟨V_ex⟩", yl: "P(span)", s: [{ p, c: "#f97316", w: 3 }, { p, c: "#fde68a", dot: 6 }] }); txt(c, sw ? `Тооцоолж байна: ${sw.k}/${sw.tot}` : `η_c = ${nf(etaC, 2)} → φ_c = ${nf(phiOf(etaC) * 100, 3)} %`, W - 20, 22, { f: F(20, 800), a: "right", c: "#f8fafc" }); }
    mon1.refresh();
  }

  /* ---- туршилтууд ---- */
  function run(k, silent) {
    const row = (r) => { if (!silent) X.row(r); }, res = (h) => { if (!silent) X.result(h); }; last = k; const rn = rng(seed ^ 0x2b), fK = fk(), F = FIL[fK], mK = mk(), m = MAT[mK], q = clamp(+P.disp, 0, 1), ori = has(ORI, P.ori) ? P.ori : "r3";
    if (tech === "mech") {
      const CH = () => { X.chartCfg({ x: "φ, эзлэхүүний %", y: "E_c, ГПа", type: "both", series: [{ n: "Хэмжсэн (дундаж)", c: "#dc2626" }, { n: `Халпин–Цай, q = ${q}`, c: "#2563eb" }, { n: "Халпин–Цай, идеал дисперс", c: "#16a34a" }, { n: "Фойгт (дээд хязгаар)", c: "#94a3b8" }] });
        const a = [], b = [], v = []; for (let f = 0; f <= 10.001; f += 0.25) { a.push([f, Ec(m[1], F, f / 100, ori, q)]); b.push([f, Ec(m[1], F, f / 100, ori, -1)]); v.push([f, m[1] + (F[1] - m[1]) * f / 100]); } const top = Math.max(...b.map((z) => z[1])) * 1.5; X.plotSet(1, a); X.plotSet(2, b); X.plotSet(3, v.filter((p) => p[1] < top)); X.plotSet(0, mE); };
      const test = (f) => { const E = Ec(m[1], F, f / 100, ori, q), xs = []; for (let i = 0; i < 5; i++) xs.push(E * (1 + 0.03 * rn.g())); const mu = xs.reduce((s, x) => s + x, 0) / 5, sd = Math.sqrt(xs.reduce((s, x) => s + (x - mu) ** 2, 0) / 4); mE = mE.filter((p) => Math.abs(p[0] - f) > 1e-6); mE.push([f, +mu.toFixed(4)]); mE.sort((x, y) => x[0] - y[0]); return { mu, sd, E }; };
      if (k === "meas") { const f = +P.phi, r = test(f), id = Ec(m[1], F, f / 100, ori, -1); anim = 1.4; CH();
        row(["Сунгалт (5 дээж)", `${m[0]} + ${nf(f, 2)} % ${F[0]}, ${ORI[ori]}, q = ${q}`, `E_c = ${nf(r.mu, 3)} ± ${nf(r.sd, 3)} ГПа`, `идеал дисперс: ${nf(id, 3)} ГПа`, `ΔE = ${nf((r.mu / m[1] - 1) * 100, 1)} %, агломерацад ${nf((1 - qEff(f / 100, q, F)) * 100, 0)} %`]);
        res(`<b>${m[0]} + ${nf(f, 2)} % ${F[0]}:</b> E<sub>c</sub> = ${nf(r.mu, 3)} ± ${nf(r.sd, 3)} ГПа (матриц ${m[1]} ГПа, ${nf((r.mu / m[1] - 1) * 100, 1)} %-иар өссөн). Халпин–Цай: η = (E<sub>f</sub>/E<sub>m</sub> − 1)/(E<sub>f</sub>/E<sub>m</sub> + ζ), ζ = ${F[3] === "rod" ? "2·AR" : F[3] === "plate" ? "⅔·AR" : "2"} = ${nf(F[3] === "rod" ? 2 * F[2] : F[3] === "plate" ? 2 * F[2] / 3 : 2, 0)}. Дүүргэгчийн ${nf((1 - qEff(f / 100, q, F)) * 100, 0)} % нь агломерацад орж AR ≈ 1 бөөгнөрөл болсон тул идеал дисперсийн ${nf(id, 3)} ГПа-д хүрээгүй.`); X.step(0); return; }
      if (k === "ser") { const fs = [0.25, 0.5, 1, 1.5, 2, 3, 4, 6, 8]; let best = fs[0], bv = -1; for (const f of fs) { const r = test(f), g = (r.mu / m[1] - 1) / f; if (g > bv) { bv = g; best = f; } } CH(); anim = 1.4;
        const fa = fs.find((f) => Ec(m[1], F, f / 100, ori, q) < 0.8 * Ec(m[1], F, f / 100, ori, -1));
        row(["φ-ийн цуврал", `${m[0]} + ${F[0]}, ${ORI[ori]}`, `${fs.length} түвшин × 5 дээж`, `хамгийн үр ашигтай φ ≈ ${best} % (${nf(bv * 100, 0)} %/эзл.%)`, fa ? `агломерац ${fa} %-иас (идеалаас > 20 % доогуур)` : "агломерацын нөлөө бага"]);
        res(`<b>E<sub>c</sub>(φ):</b> бага φ-д хэмжилт Халпин–Цайн муруйг дагаж, ${fa ? `~${fa} %-иас дээш агломерац (q<sub>eff</sub> = q·e<sup>−φ/φ_a</sup>, φ<sub>a</sub> ≈ ${F[5]} %) нөлөөлж идеал муруйгаас хазайна` : "сонгосон мужид дисперс хадгалагдсан"}. Нано дүүргэгчийн хэмнэлттэй хэмжээ ~${best} % — үүнээс дээш нэмэх нь зардал, зуурамтгай чанар, эвдрэлийн суналтыг дордуулна.`); X.step(1); return; }
      for (const k2 of Object.keys(MAT)) { const mm = MAT[k2], f = +P.phi / 100, E = Ec(mm[1], F, f, ori, q), rho = mm[3] * (1 - f) + F[6] * f, sc = F[4] > 0 && f > phiOf(1.4) ? F[4] * ((f - phiOf(1.4)) / (1 - phiOf(1.4))) ** 2 : 0;
        row(["Матрицын харьцуулалт", `${mm[0]} + ${nf(f * 100, 2)} % ${F[0]}`, `E: ${nf(mm[1], 1)} → ${nf(E, 2)} ГПа (${E >= mm[1] ? "+" : ""}${nf((E / mm[1] - 1) * 100, 1)} %)`, `E/ρ = ${nf(E / rho, 2)} ГПа·см³/г`, `σ ≈ ${sci(Math.max(mm[2], sc), 1)} См/м`]); }
      res(`<b>Матрицын нөлөө:</b> харьцангуй өсөлт нь E<sub>f</sub>/E<sub>m</sub>-ээс хамаарна — полимерт (E<sub>m</sub> 1.5–3 ГПа) хэдэн хувийн нано дүүргэгч мэдэгдэхүйц өсөлт өгөх бол металл (Al) матрицад бага, керамик (Al₂O₃)-д E<sub>f</sub> &lt; E<sub>m</sub> бол модуль буурна. Керамик матрицад CNT-ийг ихэвчлэн хагарлын бат бөх (toughness), цахилгаан дамжуулалтад зориулдаг; металлд — бат бэх (Орованы механизм).`); X.step(2); return;
    }
    // перколяц
    if (F[4] <= 0) { row(["Перколяц", `${F[0]}`, "дүүргэгч тусгаарлагч", "—", "AgNW, CNT, GNP сонгоно"]); res(`<b>${F[0]}</b> нь цахилгаан тусгаарлагч тул дамжуулах сүлжээ үүсгэхгүй — дамжуулалтын туршилтад CNT, AgNW эсвэл GNP сонгоно.`); return; }
    if (k === "meas") { const eta = etaOf(+P.phi / 100), Nf = eta * VB / vex(DS), r = mc(Math.round(Nf), rn); vizPerc(r);
      row(["Монте-Карло (1 тохиолдол)", `φ = ${nf(+P.phi, 3)} %, AR_eff = ${nf(arEff(), 0)} → η = ${nf(eta, 2)}`, `${r.N} саваа${Nf > NS ? ` (хязгаар ${NS})` : ""}, ${r.nc} бүлэг`, `хамгийн том бүлэг ${nf(r.big * 100, 0)} %`, r.span ? "электрод хооронд зам БИЙ" : "зам байхгүй"]);
      res(`<b>Нэг тохиолдол:</b> η = n⟨V<sub>ex</sub>⟩ = ${nf(eta, 2)} ${r.span ? "— улбар шар саваанууд хоёр электродыг холбосон дамжуулах бүлэг (spanning cluster)." : "— дамжуулах зам үүсээгүй; φ-г нэмэх эсвэл дисперсийг сайжруулж AR-ийг хадгална."} Хоёр саваа d + δ (туннелийн зай ≈ 0.2d)-аас ойр бол холбоотой гэж тооцов.${Nf > NS ? ` Тооцооллын хязгаараас (${NS}) давсан тул саваа хасагдсан.` : ""}`); X.step(3); return; }
    if (k === "ser") { const E = [], K = 12, R = low ? 4 : 6; for (let i = 0; i < K; i++) E.push(0.5 + i * 2.5 / (K - 1)); sw = { E, R, i: 0, j: 0, hit: 0, k: 0, tot: K * R, res: [], rn }; pd = []; X.chartCfg({ x: "η = n·⟨V_ex⟩", y: "P(электрод холбох)", type: "both", series: [{ n: "Монте-Карло", c: "#f97316" }] }); X.plotClear(); X.note("Монте-Карло цуврал эхэллээ"); return; }
    // σ(φ): 4 зүүт хэмжилт + φ_c, t тохируулга
    const pcT = phiOf(1.4 * (1 + 0.12 * rng(seed ^ 0x99).g())), tT = 1.8 + 0.5 * rng(seed ^ 0x9a)(), pts = []; for (let i = 0; i < 12; i++) { const f = pcT * (0.5 + i * 0.6), s = f > pcT ? F[4] * ((f - pcT) / (1 - pcT)) ** tT : m[2] * Math.min(1e4, ((pcT - f) / pcT) ** -0.73); pts.push([f * 100, Math.max(m[2], s) * Math.exp(0.15 * rn.g())]); }
    let bf = null; for (let g = 0.3; g <= 1.6; g += 0.005) { const pc = phiOf(1.4) * g, L = pts.filter(([f, s]) => f / 100 > pc * 1.05 && s > 100 * m[2]).map(([f, s]) => [Math.log10((f / 100 - pc) / (1 - pc)), Math.log10(s)]); if (L.length < 4) continue; const r = lfit(L); if (!bf || r.r2 > bf.r2) bf = { pc, t: r.a, s0: 10 ** r.b, r2: r.r2 }; }
    sig = pts; X.chartCfg({ x: "φ, эзлэхүүний %", y: "σ, См/м", type: "both", logy: true, series: [{ n: "4 зүүт хэмжилт", c: "#2563eb" }, { n: "σ₀(φ − φ_c)^t тохируулга", c: "#dc2626" }] }); X.plotSet(0, pts); if (bf) { const fp = []; for (let i = 1; i <= 40; i++) { const f = bf.pc * (1 + i * 0.18); fp.push([f * 100, bf.s0 * ((f - bf.pc) / (1 - bf.pc)) ** bf.t]); } X.plotSet(1, fp); }
    row(["σ(φ), 4 зүүт", `${m[0]} + ${F[0]}, q = ${q}`, bf ? `φ_c = ${nf(bf.pc * 100, 3)} %, t = ${nf(bf.t, 2)}` : "тохируулга бүтсэнгүй", `онол 0.58/AR_eff = ${nf(phiOf(1.4) * 100, 3)} %${Number.isFinite(etaC) ? `, МК ${nf(phiOf(etaC) * 100, 3)} %` : ""}`, bf ? `σ₀ = ${sci(bf.s0, 1)} См/м, R² = ${nf(bf.r2, 3)}` : "—"]);
    res(`<b>Перколяцийн босго:</b> σ = σ₀((φ − φ<sub>c</sub>)/(1 − φ<sub>c</sub>))<sup>t</sup> тохируулгаар φ<sub>c</sub> = ${bf ? nf(bf.pc * 100, 3) : "—"} %, t = ${bf ? nf(bf.t, 2) : "—"} (3D универсаль утга ≈ 2.0). Хасагдсан эзэлхүүний онол φ<sub>c</sub> ≈ η<sub>c</sub>·(πd²l/4)/⟨V<sub>ex</sub>⟩ ≈ 0.58/AR — AR = ${nf(arEff(), 0)} учир маш бага φ-д дамжуулна. Муу дисперс (q ↓) AR-ийг багасгаж босгыг өсгөнө; босгоос доош σ ≈ σ<sub>m</sub> (тусгаарлагч), дээш нь ${nf(Math.log10(Math.max(...pts.map((p) => p[1])) / m[2]), 0)} эрэмбээр өсөв.`); X.step(5);
  }
  function swStep() {
    const s = sw, eta = s.E[s.i], r = mc(Math.round(eta * VB / vex(DS)), s.rn); if (r.span) s.hit++; s.j++; s.k++; if (s.j % 2 === 1 || s.j === s.R) vizPerc(r);
    if (s.j >= s.R) { s.res.push([+eta.toFixed(3), s.hit / s.R]); X.plotSet(0, s.res); s.i++; s.j = 0; s.hit = 0; }
    if (s.i >= s.E.length) { pd = s.res; sw = null; etaC = NaN; for (let i = 1; i < pd.length; i++) if (pd[i - 1][1] < 0.5 && pd[i][1] >= 0.5) { etaC = pd[i - 1][0] + (0.5 - pd[i - 1][1]) / (pd[i][1] - pd[i - 1][1]) * (pd[i][0] - pd[i - 1][0]); break; }
      const pc = phiOf(etaC); X.row(["Монте-Карло P(η)", `${pd.length} түвшин × ${s.R}, ${ARS}:1 саваа, хайрцаг ${LB}l`, `η_c = ${nf(etaC, 2)} (онол ≈ 1.4)`, `φ_c = ${nf(pc * 100, 3)} % (AR_eff = ${nf(arEff(), 0)})`, "хязгаарлагдмал хэмжээний нөлөөтэй"]);
      X.result(`<b>Перколяцийн босго (МК):</b> P(η) = 0.5 цэгээр η<sub>c</sub> = ${nf(etaC, 2)}; хасагдсан эзэлхүүн нь AR-ээс үл хамаарах универсаль хэмжигдэхүүн тул бодит AR = ${nf(arEff(), 0)}-д φ<sub>c</sub> = ${nf(pc * 100, 3)} %. Жижиг хайрцгийн (L = ${LB}l) улмаас шилжилт өргөн — L → ∞ үед алхам хэлбэртэй болно.`); X.step(4); }
    dirty = true;
  }

  const LOOK = { mech: [[-2.6, 1.6, 0.4], 7.5], perc: [[0.2, 1.6, 0.4], 6.5] };
  function setTech(first) { tech = has(TECH, P.tech) ? P.tech : "mech"; showP(PK.mech, tech === "mech"); sw = null; last = null; if (!first) X.look(LOOK[tech][0], LOOK[tech][1]);
    X.chartCfg(tech === "mech" ? { x: "φ, эзлэхүүний %", y: "E_c, ГПа", type: "both", series: [{ n: "Хэмжсэн (дундаж)", c: "#dc2626" }, { n: "Халпин–Цай", c: "#2563eb" }] } : { x: "η = n·⟨V_ex⟩", y: "P(электрод холбох)", type: "both", series: [{ n: "Монте-Карло", c: "#f97316" }] }); X.plotClear(); setVis(); dirty = true; }

  const I = {
    title: "Нанокомпозит: Халпин–Цайн модуль, агломерац, цахилгаан дамжуулалтын перколяц",
    goal: "Полимер, металл, керамик матрицад нано дүүргэгч (CNT, AgNW, графен, шавар, SiO₂) нэмэхэд <b>уян харимхайн модуль</b> хэрхэн өсөхийг <b>Халпин–Цайн загвар</b>аар тооцож сунгалтын туршилттай харьцуулах, <b>дисперс ба агломерац</b>ын нөлөөг тогтоох; 3D Монте-Карлогоор саваан дүүргэгчийн <b>перколяцийн босго</b>ыг хасагдсан эзэлхүүнээр олж, 4 зүүт хэмжилтийн σ(φ)-ээс φ<sub>c</sub> ба критик илтгэгч t-г тодорхойлох.",
    kit: ["Нано дүүргэгч: олон ханат CNT, AgNW, GNP, монтмориллонит, SiO₂", "Матриц: эпокси, PP, PA6, Al, Al₂O₃", "Хэт авианы диспергатор, гурван булт тээрэм", "Сунгалтын машин (ISO 527, экстензометр)", "4 зүүт эсэргүүцэл хэмжигч, электрометр", "Перколяцийн Монте-Карло загвар"],
    theory: "<p><b>Халпин–Цай:</b> E<sub>c</sub>/E<sub>m</sub> = (1 + ζηφ)/(1 − ηφ), η = (E<sub>f</sub>/E<sub>m</sub> − 1)/(E<sub>f</sub>/E<sub>m</sub> + ζ); утас ζ = 2(l/d), хавтан ζ ≈ ⅔(D/t), бөмбөрцөг ζ = 2. Чиглэлийн дундажлал (ван Эс): хавтгайд санамсаргүй утас E = ⅜E<sub>L</sub> + ⅝E<sub>T</sub>, 3D: 0.184E<sub>L</sub> + 0.816E<sub>T</sub>; хавтан 3D: 0.49E<sub>L</sub> + 0.51E<sub>T</sub>. <b>Агломерац:</b> тусгаар тархсан хэсэг q<sub>eff</sub> = q·e<sup>−φ/φ_a</sup>; бөөгнөрөл нь AR ≈ 1, E ≈ 0.15E<sub>f</sub> бөмбөрцөг (хоёр шатлалт Халпин–Цай).</p>" +
      "<p><b>Перколяц:</b> зөөлөн цөмт саваа (урт l, холбоо барих диаметр D = d + δ) — хасагдсан эзэлхүүн ⟨V<sub>ex</sub>⟩ = (π/2)l²D + 2πlD² + (4π/3)D³ (Балберг 1984); босго n<sub>c</sub>⟨V<sub>ex</sub>⟩ = η<sub>c</sub> ≈ 1.4 → φ<sub>c</sub> ≈ 0.58/AR. Дээш σ = σ₀((φ − φ<sub>c</sub>)/(1 − φ<sub>c</sub>))<sup>t</sup>, t ≈ 2.0 (3D универсаль); доош σ ≈ σ<sub>m</sub>. Монте-Карло: хайрцагт санамсаргүй байрлал, чиглэлтэй саваа; хэрчим хоорондын хамгийн бага зай &lt; D бол холбоо; union-find-аар доод, дээд электродыг холбосон эсэхийг шалгана. AR = 30-ын загварын η<sub>c</sub>-г хасагдсан эзэлхүүний инвариантаар бодит AR руу шилжүүлнэ.</p>",
    safety: "Нано хоолой, нано утас амьсгалаар орвол асбесттай төстэй эрсдэлтэй — HEPA шүүлтүүртэй татах шүүгээ, FFP3 амны хаалт, нитрил бээлий; хэт авианы диспергаторт чихэвч; эпокси хатууруулагч арьс, амьсгалын замыг цочроодог; сунгалтын машины хамгаалалтын хаалтыг хаана; нано нунтгийн хаягдлыг битүүмжилж тусгай хаягдалд.",
    steps: ["Сунгалтын туршилтаар E_c-г хэмжинэ", "φ-ийн цувралаар Халпин–Цайтай харьцуулж агломерацын эхлэлийг тогтооно", "Полимер, металл, керамик матрицыг харьцуулна", "Монте-Карлогоор дамжуулах бүлгийг харна", "P(η)-ээс перколяцийн босгыг олно", "σ(φ)-ээс φ_c ба t-г тодорхойлно"],
    params: [
      { k: "tech", n: "Туршилт", opts: Object.keys(TECH).map((k) => [k, TECH[k]]), v: "mech" },
      { k: "fil", n: "Нано дүүргэгч", opts: Object.keys(FIL).map((k) => [k, `${FIL[k][0]} (AR ${FIL[k][2]})`]), v: "cnt" }, { k: "mat", n: "Матриц", opts: Object.keys(MAT).map((k) => [k, `${MAT[k][0]}, E = ${MAT[k][1]} ГПа`]), v: "epoxy" },
      { k: "phi", n: "Эзлэхүүний хувь φ", u: "%", min: 0.05, max: 10, step: 0.05, v: 0.5 }, { k: "disp", n: "Дисперсийн чанар q", u: "", min: 0, max: 1, step: 0.05, v: 0.7 },
      { k: "ori", n: "Чиглэл", opts: Object.keys(ORI).map((k) => [k, ORI[k]]), v: "r3" },
    ],
    actions: [{ k: "meas", n: "Хэмжих", pri: true, icon: "play" }, { k: "ser", n: "Цуврал", icon: "timer" }, { k: "ana", n: "Харьцуулалт / σ(φ)", icon: "check" }],
    chart: { x: "φ, эзлэхүүний %", y: "E_c, ГПа", type: "both", series: [{ n: "Хэмжсэн" }, { n: "Халпин–Цай" }] },
    cols: ["Туршилт", "Материал / нөхцөл", "Хэмжсэн", "Загвар / онол", "Дүгнэлт"],
    view: { pos: [0.0, 5.2, 11.0], target: [0, 1.3, 0] },
    reset() { seed = newSeed(); mE = []; pd = []; etaC = NaN; sig = null; anim = 0; setTech(true); X.result(null); },
    onParam(k) {
      if (k === "tech") { setTech(); return; }
      if (k === "fil" || k === "mat" || k === "ori") { mE = []; if (tech === "mech") X.plotClear(); }
      if (k === "fil" || k === "disp") { pd = []; etaC = NaN; }
      setVis(); dirty = true;
    },
    onAction(k) { if (!has({ meas: 1, ser: 1, ana: 1 }, k) || sw) return; seed = (seed * 1664525 + 1013904223) >>> 0; run(k, false); dirty = true; },
    tick(dt, t) {
      dt = clamp(fin(dt), 0, 0.1); if (sw) swStep();
      if (anim > 0) { anim = Math.max(0, anim - dt); const u = 1 - anim / 1.4; xh.position.y = 2.2 + 0.12 * Math.sin(Math.PI * u); ug.position.y = 1.8 + 0.12 * Math.sin(Math.PI * u); spec.scale.y = 1 + 0.08 * Math.sin(Math.PI * u); }
      if (dirty && g8(dt)) { dirty = false; drawMon(); }
    },
    read() {
      const F = FIL[fk()], m = MAT[mk()], f = +P.phi / 100, r = [["Туршилт", TECH[tech]], ["E_f / E_m", nf(F[1] / m[1], 1)]];
      if (tech === "mech") r.push(["E_c (Халпин–Цай)", nf(Ec(m[1], F, f, P.ori, +P.disp), 3), "ГПа"], ["Тусгаар тархсан хэсэг", nf(qEff(f, +P.disp, F) * 100, 0), "%"]);
      else r.push(["AR_eff", nf(arEff(), 0)], ["η = n⟨V_ex⟩", nf(etaOf(f), 2)], ["φ_c (онол)", nf(phiOf(1.4) * 100, 3), "%"], ["η_c (МК)", nf(etaC, 2)]);
      return r;
    },
    busy: () => !!sw || anim > 0,
    snap: () => ({ seed, mE: mE.slice(0, 40), pd: pd.slice(0, 16), etaC: Number.isFinite(etaC) ? etaC : null, last }),
    load(s) {
      if (!s) return; seed = (+s.seed >>> 0) || seed; const ok = (a) => Array.isArray(a) && a.length === 2 && a.every((v) => Number.isFinite(+v));
      if (Array.isArray(s.mE)) mE = s.mE.slice(0, 40).filter(ok).map((p) => [clamp(+p[0], 0, 10), clamp(+p[1], 0, 2000)]);
      if (Array.isArray(s.pd)) pd = s.pd.slice(0, 16).filter(ok).map((p) => [clamp(+p[0], 0, 5), clamp(+p[1], 0, 1)]); etaC = s.etaC == null ? NaN : num(s.etaC, 0, 5, NaN);
      if (tech === "perc" && pd.length) { X.chartCfg({ x: "η = n·⟨V_ex⟩", y: "P(электрод холбох)", type: "both", series: [{ n: "Монте-Карло", c: "#f97316" }] }); X.plotSet(0, pd); }
      if (typeof s.last === "string" && has({ meas: 1, ana: 1 }, s.last) || (s.last === "ser" && tech === "mech")) run(s.last, true); else setVis(); anim = 0; dirty = true;
    },
    dispose() { cyg.dispose(); },
  };
  return I;
};

/* ======================= md — молекулын динамик: Леннард-Жонс, Верлет, термостат, g(r), MSD, хайлалт ======================= */
M.md = (X) => {
  const P = X.p, low = isLow(), NMAX = low ? 108 : 500;
  // аргоны нэгж: σ = 3.405 Å, ε/k_B = 119.8 К, τ = σ√(m/ε) = 2.156 пс
  const SIG = 3.405, EPS = 119.8, TAUps = 2.156, DU = 5.378e-4, PU = 41.9, RC = 2.5, RC2 = RC * RC, SKIN = 0.3, RL2 = (RC + SKIN) ** 2, ECUT = 4 * (RC ** -12 - RC ** -6), NLC = NMAX * 90, GB = 100, MS = 300, TH = 200;
  const THM = { nve: "NVE (термостатгүй)", ber: "Берендсен (λ-масштаб)", and: "Андерсен (санамсаргүй мөргөлдөөн)" };
  const R = new Float64Array(NMAX * 3), V = new Float64Array(NMAX * 3), Fo = new Float64Array(NMAX * 3), U = new Float64Array(NMAX * 3), R0 = new Float64Array(NMAX * 3), RM = new Float64Array(NMAX * 3);
  const BR = new Float64Array(NMAX * 3), BV = new Float64Array(NMAX * 3), BU = new Float64Array(NMAX * 3), NLs = new Int32Array(NMAX + 1), NLj = new Int32Array(NLC), GH = new Float64Array(GB), MSt = new Float32Array(MS), MSv = new Float32Array(MS), THt = new Float32Array(TH), THv = new Float32Array(TH);
  let N = 108, L = 5, rho = 0.844, nc = 3, seed = 1, rn = rng(1), run = false, step = 0, pot = 0, vir = 0, npc = 0, ke = 0, nlOver = false, meas = null, ramp = null, gN = 0, gR = 0, msN = 0, thN = 0, thK = 0, lastG = null, lastD = NaN, dirty = true, warn = "";
  const g5 = gate(5);

  /* ---- физик ---- */
  const mi = (d) => d - L * Math.round(d / L);
  // хамгийн ойрын дүрс: байрлал [0, L) тул |d| < L — салаалалтаар (Math.round-оос хурдан)
  function buildNL() { let k = 0; nlOver = false; const Lb = L, h = L / 2;
    for (let i = 0; i < N; i++) { NLs[i] = k; const a = i * 3, x = R[a], y = R[a + 1], z = R[a + 2]; for (let j = i + 1; j < N; j++) { const b = j * 3; let dx = x - R[b], dy = y - R[b + 1], dz = z - R[b + 2];
      if (dx > h) dx -= Lb; else if (dx < -h) dx += Lb; if (dy > h) dy -= Lb; else if (dy < -h) dy += Lb; if (dz > h) dz -= Lb; else if (dz < -h) dz += Lb; if (dx * dx + dy * dy + dz * dz < RL2) { if (k < NLC) NLj[k++] = j; else nlOver = true; } } }
    NLs[N] = k; R0.set(R.subarray(0, N * 3)); }
  function force() { Fo.fill(0, 0, N * 3); let p = 0, w = 0, c = 0; const Lb = L, h = L / 2;
    for (let i = 0; i < N; i++) { const a = i * 3, x = R[a], y = R[a + 1], z = R[a + 2]; let fx = 0, fy = 0, fz = 0; for (let q = NLs[i], qe = NLs[i + 1]; q < qe; q++) { const b = NLj[q] * 3; let dx = x - R[b], dy = y - R[b + 1], dz = z - R[b + 2];
      if (dx > h) dx -= Lb; else if (dx < -h) dx += Lb; if (dy > h) dy -= Lb; else if (dy < -h) dy += Lb; if (dz > h) dz -= Lb; else if (dz < -h) dz += Lb; const r2 = dx * dx + dy * dy + dz * dz;
      if (r2 < RC2) { const i2 = 1 / r2, i6 = i2 * i2 * i2, f = 48 * i2 * i6 * (i6 - 0.5); fx += f * dx; fy += f * dy; fz += f * dz; Fo[b] -= f * dx; Fo[b + 1] -= f * dy; Fo[b + 2] -= f * dz; p += 4 * i6 * (i6 - 1) - ECUT; w += f * r2; c++; } }
      Fo[a] += fx; Fo[a + 1] += fy; Fo[a + 2] += fz; }
    pot = p; vir = w; npc = c; }
  const kin = () => { let s = 0; for (let i = 0; i < N * 3; i++) s += V[i] * V[i]; return 0.5 * s; }, Tnow = () => 2 * ke / (3 * (N - 1));
  const eTail = () => 8 / 3 * Math.PI * rho * (RC ** -9 / 3 - RC ** -3), pTail = () => 16 / 3 * Math.PI * rho * rho * (2 / 3 * RC ** -9 - RC ** -3);
  const press = () => rho * Tnow() + vir / (3 * L ** 3) + pTail(), eN = () => (ke + pot + npc * ECUT) / N + eTail(); // тайлагнахад шилжилтгүй U + сүүлийн засвар
  function order() { const k = 4 * Math.PI / (L / nc); let s = 0; for (let ax = 0; ax < 3; ax++) { let c = 0, sn = 0; for (let i = 0; i < N; i++) { const p = k * R[i * 3 + ax]; c += Math.cos(p); sn += Math.sin(p); } s += Math.hypot(c, sn) / N; } return s / 3; }
  function scaleT(T) { ke = kin(); const t = Tnow(); if (t > 0) { const f = Math.sqrt(T / t); for (let i = 0; i < N * 3; i++) V[i] *= f; } ke = kin(); }
  function init(T) {
    const want = +P.N | 0; N = clamp(want === 500 ? 500 : want === 256 ? 256 : 108, 32, NMAX); nc = Math.round(Math.cbrt(N / 4)); N = 4 * nc ** 3; rho = clamp(+P.rho, 0.3, 1.2); L = Math.cbrt(N / rho); const a = L / nc, B = [[0, 0, 0], [0.5, 0.5, 0], [0.5, 0, 0.5], [0, 0.5, 0.5]]; rn = rng(seed); let n = 0;
    for (let x = 0; x < nc; x++) for (let y = 0; y < nc; y++) for (let z = 0; z < nc; z++) for (const b of B) { R[n * 3] = (x + b[0] + 0.25) * a; R[n * 3 + 1] = (y + b[1] + 0.25) * a; R[n * 3 + 2] = (z + b[2] + 0.25) * a; n++; }
    const cm = [0, 0, 0]; for (let i = 0; i < N * 3; i++) { V[i] = rn.g(); cm[i % 3] += V[i] / N; } for (let i = 0; i < N * 3; i++) V[i] -= cm[i % 3];
    U.set(R.subarray(0, N * 3)); buildNL(); force(); scaleT(T); step = 0; meas = null; ramp = null; thN = 0; thK = 0; warn = want > NMAX ? `бага чадалтай төхөөрөмж: N = ${N}` : ""; rebox(); draw(); dirty = true;
  }
  function md1(dt, T0, th, tau) {
    const n3 = N * 3; for (let i = 0; i < n3; i++) V[i] += 0.5 * dt * Fo[i];
    let dm = 0; for (let i = 0; i < n3; i++) { const d = dt * V[i]; R[i] += d; U[i] += d; if (R[i] >= L) R[i] -= L; else if (R[i] < 0) R[i] += L; const e = Math.abs(mi(R[i] - R0[i])); if (e > dm) dm = e; }
    if (dm * 1.7320508 > SKIN / 2) buildNL(); force(); for (let i = 0; i < n3; i++) V[i] += 0.5 * dt * Fo[i]; ke = kin();
    if (th === "ber") { const t = Tnow(); if (t > 0) { const l = clamp(Math.sqrt(1 + dt / tau * (T0 / t - 1)), 0.8, 1.25); for (let i = 0; i < n3; i++) V[i] *= l; ke *= l * l; } }
    else if (th === "and") { const p = dt / tau, s = Math.sqrt(T0); let ch = false; for (let i = 0; i < N; i++) if (rn() < p) { V[i * 3] = s * rn.g(); V[i * 3 + 1] = s * rn.g(); V[i * 3 + 2] = s * rn.g(); ch = true; } if (ch) ke = kin(); }
    step++;
  }
  function gAcc() { const rmax = Math.min(L / 2, 4), dr = rmax / GB; gR = rmax; for (let i = 0; i < N; i++) { const a = i * 3; for (let j = i + 1; j < N; j++) { const b = j * 3, dx = mi(R[a] - R[b]), dy = mi(R[a + 1] - R[b + 1]), dz = mi(R[a + 2] - R[b + 2]), r = Math.sqrt(dx * dx + dy * dy + dz * dz); if (r < rmax) GH[(r / dr) | 0] += 2; } } gN++; }
  function gOut() { const dr = gR / GB, out = []; for (let k = 0; k < GB; k++) { const r1 = k * dr, sh = 4 / 3 * Math.PI * ((r1 + dr) ** 3 - r1 ** 3); out.push([+(r1 + dr / 2).toFixed(3), GH[k] / (gN * N * rho * sh)]); } return out; }
  function msd() { let s = 0; for (let i = 0; i < N * 3; i++) { const d = U[i] - RM[i]; s += d * d; } return s / N; }

  /* ---- 3D ---- */
  const C = [-0.9, 0.5, 0.6], BS = 3.0; X.add(X.cyl(1.2, 1.4, 0.5, "#334155", { m: 0.4 }), C[0], 0, C[2]);
  const edges = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(1, 1, 1)), new T.LineBasicMaterial({ color: X.col("#38bdf8") })); X.add(edges, C[0], C[1] + BS / 2, C[2]); edges.scale.setScalar(BS);
  const sg = new T.SphereGeometry(1, low ? 8 : 12, low ? 6 : 8), atm = imesh(X, sg, new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, metalness: 0.1 }), NMAX); tint(atm, NMAX, "#60a5fa", X);
  const rack = X.rbox(1.2, 2.6, 1.0, 0.05, "#111827", { r: 0.4 }); X.add(rack, -4.8, 0, -0.6); const leds = imesh(X, new T.BoxGeometry(0.9, 0.05, 0.02), basic(X, "#ffffff"), 8); tint(leds, 8, "#14532d", X); for (let i = 0; i < 8; i++) put(leds, i, -4.8, 0.35 + i * 0.28, -0.09); done(leds); const cOn = X.col("#22c55e"), cOff = X.col("#14532d");
  const mon1 = mon(X, 3.7, -2.0, -0.3, 4.8, 2.7); X.label("МД загварчлалын хайрцаг (үечилсэн хил)", [C[0], C[1] + BS + 0.5, C[2]]); X.label("Тооцооллын сервер", [-4.8, 3.0, -0.6]);
  const cLo = new T.Color(), cHi = new T.Color(); cLo.copy(X.col("#2563eb")); cHi.copy(X.col("#ef4444"));
  function rebox() { atm.count = N; }
  function draw() { const s = BS / L, rad = 0.5 * 0.85 * s, vs = Math.sqrt(3 * Math.max(Tnow(), 0.05)); for (let i = 0; i < N; i++) { const a = i * 3; put(atm, i, C[0] - BS / 2 + R[a] * s, C[1] + R[a + 1] * s, C[2] - BS / 2 + R[a + 2] * s, rad); const v = Math.sqrt(V[a] * V[a] + V[a + 1] * V[a + 1] + V[a + 2] * V[a + 2]) / vs; _c.copy(cLo).lerp(cHi, clamp((v - 0.4) / 1.2, 0, 1)); atm.setColorAt(i, _c); } done(atm); }

  /* ---- дэлгэц (≤ 5 Гц) ---- */
  function poly(c, gr, xa, ya, n) { c.strokeStyle = "#f472b6"; c.lineWidth = 3; c.beginPath(); for (let i = 0; i < n; i++) { const x = gr.tx(xa[i]), y = gr.ty(ya[i]); i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
  function drawMon() {
    const c = mon1.ctx, W = mon1.W, H = mon1.H; c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H); const T_ = Tnow(), w2 = W * 0.38;
    const ln = [[`N = ${N}, ρ* = ${nf(rho, 3)}, L* = ${nf(L, 2)}`, "#f8fafc"], [`шат ${step}, t* = ${nf(step * +P.dt, 1)} (${nf(step * +P.dt * TAUps, 1)} пс)`, "#cbd5e1"], [`T* = ${nf(T_, 3)} (${nf(T_ * EPS, 1)} К)`, "#fbbf24"], [`P* = ${nf(press(), 3)} (${nf(press() * PU, 0)} МПа)`, "#cbd5e1"], [`E/N = ${nf(eN(), 3)} ε`, "#cbd5e1"], [`Эрэмбэ S = ${nf(order(), 2)} (${order() > 0.4 ? "талст" : "шингэн"})`, "#34d399"]];
    if (meas) ln.push([`Хэмжилт ${nf(100 * meas.k / meas.n, 0)} %`, "#f472b6"]); if (ramp) ln.push([`Халаалт: T₀* = ${nf(ramp.T, 2)}`, "#f97316"]); if (warn) ln.push([warn, "#f87171"]);
    ln.forEach(([s, col], i) => txt(c, s, 24, 34 + i * 36, { f: F(21, 700), c: col }));
    if (msN > 1) { const gr = graph(c, w2, 0, W - w2, H, { xr: [0, Math.max(MSt[msN - 1], 0.1)], yr: [0, Math.max(MSv[msN - 1], 0.05) * 1.1], xl: "t*", yl: "MSD, σ²", s: [] }); poly(c, gr, MSt, MSv, msN); }
    else if (thN > 1) { let mx = 0.1; for (let i = 0; i < thN; i++) mx = Math.max(mx, THv[i]); const gr = graph(c, w2, 0, W - w2, H, { xr: [THt[0], Math.max(THt[thN - 1], THt[0] + 0.1)], yr: [0, mx * 1.2], xl: "t*", yl: "T*", s: [] }); poly(c, gr, THt, THv, thN); }
    else txt(c, "«Эхлүүлэх» — Верлетийн интеграл", w2 + 30, H / 2, { f: F(22, 700), c: "#94a3b8" });
    mon1.refresh();
  }

  /* ---- туршилтууд ---- */
  function finishMeas() {
    const g = gOut(); lastG = g; let pk = 0; for (let k = 5; k < GB; k++) if (g[k][1] > g[pk][1]) pk = k; let mn = pk; for (let k = pk + 1; k < GB - 1; k++) { if (g[k][1] < g[mn][1]) mn = k; if (g[k][1] > g[mn][1] + 0.3) break; }
    let cn = 0; const dr = gR / GB; for (let k = 0; k <= mn; k++) cn += 4 * Math.PI * rho * g[k][1] * g[k][0] ** 2 * dr;
    const pts = []; for (let i = Math.floor(msN * 0.4); i < msN; i++) pts.push([MSt[i], MSv[i]]); const f = lfit(pts), D = f.a / 6, S = order(), T_ = meas.Ts / meas.k, P_ = meas.Ps / meas.k, E_ = meas.Es / meas.k; lastD = D; const liq = S < 0.4 && D > 0.005;
    X.chartCfg({ x: "r / σ", y: "g(r)", type: "line", series: [{ n: `g(r), T* = ${nf(T_, 2)}, ρ* = ${nf(rho, 3)}`, c: "#2563eb" }] }); X.plotSet(0, g);
    X.row(["g(r) + MSD", `N = ${N}, ρ* = ${nf(rho, 3)}, ${THM[has(THM, P.th) ? P.th : "ber"]}`, `T* = ${nf(T_, 3)}, P* = ${nf(P_, 3)}, E/N = ${nf(E_, 3)}`, `r₁ = ${nf(g[pk][0], 2)}σ (${nf(g[pk][0] * SIG, 2)} Å), Z = ${nf(cn, 1)}, D* = ${nf(D, 4)}`, (liq ? "шингэн" : S > 0.4 ? "талст (FCC)" : "аморф/шилжилтийн") + (meas.t0 < 2000 ? "; тэнцвэржилт < 2000 шат" : "")]);
    X.result(`<b>${liq ? "Шингэн" : S > 0.4 ? "Талст" : "Шилжилтийн"} төлөв</b> (T = ${nf(T_ * EPS, 1)} К, ρ = ${nf(rho * 39.95 / 0.6022 / SIG ** 3, 3)} г/см³): g(r)-ийн эхний оргил ${nf(g[pk][0] * SIG, 2)} Å, координацын тоо Z = ${nf(cn, 1)} (FCC = 12). ${S > 0.4 ? "g(r) дахь салангид оргилууд, тогтмол MSD — атомууд торны цэгийн орчим хэлбэлзэж байна." : "Хоёр дахь оргил өргөн, хол зайд g → 1."} Эйнштейн: MSD = 6Dt → D* = ${nf(D, 4)} → <b>D = ${sci(D * DU, 2)} см²/с</b> (туршлага: шингэн Ar 90 К-д ≈ 2.4·10⁻⁵ см²/с). R² = ${nf(f.r2, 3)}.`);
    X.step(1); if (liq) X.step(2); X.step(5); meas = null; dirty = true;
  }
  function verlet() {
    const n3 = N * 3; BR.set(R.subarray(0, n3)); BV.set(V.subarray(0, n3)); BU.set(U.subarray(0, n3)); const dts = [0.0025, 0.005, 0.01, 0.015], out = [], sv = step;
    for (const dt of dts) { R.set(BR.subarray(0, n3)); V.set(BV.subarray(0, n3)); U.set(BU.subarray(0, n3)); buildNL(); force(); ke = kin(); const E0 = ke + pot, ns = Math.round(1.0 / dt); let dm = 0, bad = false;
      for (let s = 0; s < ns; s++) { md1(dt, 1, "nve", 1); const e = ke + pot; if (!Number.isFinite(e)) { bad = true; break; } dm = Math.max(dm, Math.abs(e - E0) / N); } out.push([dt, bad ? NaN : dm, ns]); }
    R.set(BR.subarray(0, n3)); V.set(BV.subarray(0, n3)); U.set(BU.subarray(0, n3)); buildNL(); force(); ke = kin(); step = sv;
    X.chartCfg({ x: "Δt*", y: "max|ΔE|/N, ε", type: "both", logy: true, series: [{ n: "Хурдны Верлет (NVE)", c: "#7c3aed" }, { n: "∝ Δt² (онол)", c: "#94a3b8" }] }); X.plotSet(0, out.filter((p) => Number.isFinite(p[1])).map((p) => [p[0], Math.max(p[1], 1e-9)]));
    const ref = out[1][1]; if (Number.isFinite(ref)) X.plotSet(1, dts.map((d) => [d, ref * (d / 0.005) ** 2]));
    for (const [dt, dm, ns] of out) X.row(["Верлетийн шалгалт", `Δt* = ${dt} (${nf(dt * TAUps * 1000, 1)} фс), ${ns} шат`, `max|ΔE|/N = ${sci(dm, 2)} ε`, `харьцаа ${Number.isFinite(dm / ref) ? nf(dm / ref, 1) : "—"} (онол ${nf((dt / 0.005) ** 2, 1)})`, !Number.isFinite(dm) || dm > 0.05 ? "тогтворгүй" : dm > 0.005 ? "хэт том алхам" : "энерги хадгалагдана"]);
    X.result(`<b>Хурдны Верлет</b> нь симплектик, цаг хугацааны урвуу тул энерги урт хугацаанд шилжилтгүй хэлбэлзэнэ; хэлбэлзлийн далайц ∝ Δt². Аргонд Δt* = 0.005 (≈ ${nf(0.005 * TAUps * 1000, 0)} фс) нь стандарт сонголт; Δt* ≥ 0.015-д түлхэлтийн r⁻¹² хэсэг огцом тул интеграл задарна.`); X.step(4); dirty = true;
  }
  function start(k) {
    if (k === "run") { run = !run; X.note(run ? "Загварчлал эхэллээ" : "Түр зогсоов"); X.step(0); return; }
    if (k === "meas") { run = true; meas = { n: 2000, k: 0, Ts: 0, Ps: 0, Es: 0 }; GH.fill(0); gN = 0; RM.set(U.subarray(0, N * 3)); msN = 0; meas.t0 = step; X.note(step < 2000 ? "Хэмжилт эхэллээ (2000 шат) — тэнцвэржилт богино байж магадгүй" : "g(r) ба MSD-ийн хэмжилт эхэллээ (2000 шат)"); return; }
    if (k === "ser") { seed = (seed * 1664525 + 1013904223) >>> 0; init(0.3); run = true; ramp = { T: 0.3, T1: 2.0, n: 3000, k: 0, S0: NaN, Tm: NaN, jump: 0, pe: null }; msN = 0;
      X.chartCfg({ x: "T*", y: "E/N, ε", type: "both", series: [{ n: "Халаалт (FCC → шингэн)", c: "#f97316" }] }); X.plotClear(); X.note("Халаалтын цуврал: T* 0.3 → 2.0"); return; }
    if (k === "ana") verlet();
  }
  function rampSample() {
    const S = order(), T_ = Tnow(), E = eN(); X.plot(0, +T_.toFixed(3), +E.toFixed(4)); if (!Number.isFinite(ramp.S0)) ramp.S0 = S;
    if (ramp.pe) { const j = (E - ramp.pe[1]) / Math.max(1e-3, T_ - ramp.pe[0]); if (j > ramp.jump) { ramp.jump = j; ramp.Tj = T_; } } ramp.pe = [T_, E];
    if (!Number.isFinite(ramp.Tm) && ramp.S0 > 0.5 && S < 0.3) { ramp.Tm = T_; ramp.Em = E; }
  }
  function finishRamp() {
    const r = ramp, Tm = r.Tm; ramp = null;
    X.row(["Халаалтын цуврал", `N = ${N}, ρ* = ${nf(rho, 3)}, T* 0.3 → 2.0 (${r.n} шат)`, Number.isFinite(Tm) ? `S < 0.3 болсон T*_m = ${nf(Tm, 3)} (${nf(Tm * EPS, 0)} К)` : "хайлалт илрээгүй", `хамгийн их dE/dT ≈ ${nf(r.jump, 1)} (T* ≈ ${nf(r.Tj, 2)})`, Number.isFinite(Tm) ? "FCC → шингэн" : "ρ*-г багасгана"]);
    X.result(Number.isFinite(Tm) ? `<b>Хайлалт:</b> эрэмбийн параметр S (FCC-ийн (200) бүтцийн хүчин зүйл) T* ≈ ${nf(Tm, 2)}-д огцом унаж, E(T) муруйд үсрэлт (далд дулаан) гарав. ${nf(Tm * EPS, 0)} К нь аргоны тэнцвэрт хайлалтын 83.8 К-ээс ${Tm * EPS > 84 ? "өндөр" : "бага"} — тогтмол эзэлхүүн (ρ* = ${nf(rho, 2)}), хурдан халаалт, жижиг үечилсэн хайрцагт гадаргуугүй тул хэт халалт (superheating) үүсдэг; тэнцвэрт T<sub>m</sub>-г хоёр фазын (coexistence) аргаар тодорхойлно.` : `<b>Хайлалт илрээгүй:</b> ρ* = ${nf(rho, 2)} өндөр нягтад T* = 2.0 хүртэл талст хадгалагдав эсвэл эхнээсээ шингэн байв — ρ*-г 0.85–1.0 мужид сонгоно.`);
    X.step(3); dirty = true;
  }

  const I = {
    title: "Молекулын динамик: Леннард-Жонсын аргон, Верлетийн интеграл, термостат, g(r), диффуз ба хайлалт",
    goal: "Леннард-Жонсын потенциалтай аргоны <b>молекулын динамик</b>ийг үечилсэн хайрцагт хурдны Верлетийн алгоритм, Верлетийн хөршийн жагсаалтаар загварчилж; <b>термостат</b>уудыг (NVE, Берендсен, Андерсен) харьцуулах, <b>радиаль тархалтын функц g(r)</b>-ээр фазыг тодорхойлох, <b>MSD → диффузын коэффициент</b>ийг Эйнштейний томъёогоор олох, халаалтаар <b>хайлалтын шилжилт</b>ийг илрүүлж туршлагатай харьцуулах; алхмын хэмжээ Δt-ийн энерги хадгалалтад үзүүлэх нөлөөг шалгах.",
    kit: ["Тооцооллын сервер (CPU/GPU)", "LJ потенциал: σ = 3.405 Å, ε/k_B = 119.8 К (аргон)", "Хурдны Верлетийн интегратор, Верлетийн хөршийн жагсаалт (r_c = 2.5σ, skin 0.3σ)", "Термостат: Берендсен, Андерсен", "Анализ: g(r), MSD, бүтцийн хүчин зүйл"],
    theory: "<p><b>Леннард-Жонс:</b> U(r) = 4ε[(σ/r)¹² − (σ/r)⁶], r<sub>c</sub> = 2.5σ-д таслаж шилжүүлсэн; сүүлийн засвар E<sub>tail</sub>/N = (8/3)πρ(r<sub>c</sub>⁻⁹/3 − r<sub>c</sub>⁻³), P<sub>tail</sub> = (16/3)πρ²((2/3)r<sub>c</sub>⁻⁹ − r<sub>c</sub>⁻³). Бууруулсан нэгж: T* = k<sub>B</sub>T/ε, ρ* = ρσ³, t* = t/τ, τ = σ√(m/ε) = 2.156 пс. <b>Хурдны Верлет:</b> v(t+½Δt) = v + ½aΔt, r(t+Δt) = r + v(t+½Δt)Δt, v(t+Δt) = v(t+½Δt) + ½a(t+Δt)Δt — симплектик, алдаа O(Δt²). Хөршийн жагсаалт r<sub>c</sub> + skin, шилжилт &gt; skin/2 болоход шинэчилнэ.</p>" +
      "<p><b>Термостат:</b> Берендсен λ = √(1 + (Δt/τ<sub>T</sub>)(T₀/T − 1)) — хурдан тэнцвэржүүлэх ч канон тархалт өгдөггүй; Андерсен — ν = 1/τ<sub>T</sub> давтамжтай Максвеллын тархалтаас хурдыг шинэчилнэ (канон, гэхдээ динамикийг эвддэг тул D-г NVE-д хэмжинэ). Даралт: P = ρk<sub>B</sub>T + (1/3V)Σr<sub>ij</sub>·F<sub>ij</sub>. <b>g(r)</b> = ⟨n(r)⟩/(4πr²Δr·ρ), Z = 4πρ∫₀<sup>r_min</sup>g(r)r²dr. <b>Эйнштейн:</b> ⟨|r(t) − r(0)|²⟩ = 6Dt, D = D*·σ²/τ = D*·5.378·10⁻⁴ см²/с. Эрэмбийн параметр S = |Σexp(ik·r)|/N, k = (4π/a)(1,0,0).</p>",
    safety: "Тооцооллын туршилт: үр дүнг хадгалахын өмнө тэнцвэржилтийг (T, P, E-ийн тогтвортой байдал) шалгах; сүлжээний серверт удаан ажиллах тооцоог дарааллын системээр (SLURM) явуулж, бусдын нөөцийг хэтрүүлэхгүй; санамсаргүй тооны үрийг (seed) тэмдэглэж давтагдахуйц байлгах.",
    steps: ["FCC тороос эхлүүлж тэнцвэржүүлнэ", "g(r)-ийг хэмжиж фазыг тодорхойлно", "MSD-ээс диффузын коэффициентийг олно", "Халаалтын цувралаар хайлалтын шилжилтийг тогтооно", "Верлетийн энерги хадгалалтыг Δt-ээр шалгана", "Аргоны бодит нэгжид хөрвүүлж туршлагатай харьцуулна"],
    params: [
      { k: "N", n: "Атомын тоо N (FCC 4n³)", opts: [["108", "108 (3³ эс)"], ["256", "256 (4³ эс)"], ["500", "500 (5³ эс)"]], v: "256" },
      { k: "rho", n: "Нягт ρ*", u: "σ⁻³", min: 0.5, max: 1.1, step: 0.01, v: 0.84 }, { k: "T", n: "Зорилтот температур T*", u: "ε/k_B", min: 0.1, max: 3, step: 0.01, v: 0.72 },
      { k: "th", n: "Термостат", opts: Object.keys(THM).map((k) => [k, THM[k]]), v: "ber" }, { k: "tau", n: "Термостатын хугацаа τ_T", u: "τ", min: 0.05, max: 5, step: 0.05, v: 0.5 },
      { k: "dt", n: "Алхам Δt*", u: "τ", min: 0.001, max: 0.012, step: 0.0005, v: 0.005 }, { k: "spf", n: "Кадр тутмын алхам", u: "", min: 1, max: 20, step: 1, v: 8 },
    ],
    actions: [{ k: "run", n: "Эхлүүлэх / зогсоох", pri: true, icon: "play" }, { k: "meas", n: "g(r) ба MSD хэмжих", icon: "rec" }, { k: "ser", n: "Халаалтын цуврал", icon: "fire" }, { k: "ana", n: "Верлетийн шалгалт (Δt)", icon: "check" }],
    chart: { x: "r / σ", y: "g(r)", type: "line", series: [{ n: "g(r)" }] },
    cols: ["Туршилт", "Систем / нөхцөл", "Термодинамик", "Бүтэц / тээвэр", "Дүгнэлт"],
    view: { pos: [0.8, 4.8, 10.2], target: [0.8, 1.8, 0] },
    reset() { seed = newSeed(); run = false; msN = 0; lastG = null; lastD = NaN; init(+P.T); X.result(null); },
    onParam(k) { if (k === "N" || k === "rho") init(+P.T); else if (k === "T" && P.th === "nve" && !ramp) { scaleT(+P.T); draw(); } dirty = true; },
    onAction(k) { if (!has({ run: 1, meas: 1, ser: 1, ana: 1 }, k)) return; start(k); dirty = true; },
    tick(dt, t) {
      if (run) {
        // кадр тутмын алхам: spf-ээр, гэхдээ ~7 мс (бага төхөөрөмжид 4 мс)-ийн хугацааны төсөвт багтаана
        const th = has(THM, P.th) ? P.th : "ber", n = clamp(Math.round(+P.spf || 8), 1, low ? 6 : 20) + (ramp ? 4 : 0), d = clamp(+P.dt || 0.005, 0.001, 0.012), tEnd = performance.now() + (low ? 4 : 7);
        for (let s = 0; s < n && (s === 0 || performance.now() < tEnd); s++) {
          const T0 = ramp ? ramp.T : +P.T; md1(d, T0, ramp ? "ber" : th, ramp ? 0.1 : clamp(+P.tau || 0.5, 0.05, 5));
          if (!Number.isFinite(ke) || Tnow() > 50) { run = false; X.note("Загварчлал тогтворгүй болов (Δt хэт том?) — дахин эхлүүлэв"); init(+P.T); return; }
          if (meas) { meas.k++; meas.Ts += Tnow(); meas.Ps += press(); meas.Es += eN(); if (meas.k % 10 === 0) { gAcc(); if (msN < MS) { MSt[msN] = (step - meas.t0) * d; MSv[msN] = msd(); msN++; } } if (meas.k >= meas.n) finishMeas(); }
          if (ramp) { ramp.k++; ramp.T = 0.3 + (ramp.T1 - 0.3) * ramp.k / ramp.n; if (ramp.k % 50 === 0) rampSample(); if (ramp.k >= ramp.n) { finishRamp(); break; } }
        }
        if (step % 10 < n) { if (thN >= TH) { THt.copyWithin(0, 1); THv.copyWithin(0, 1); thN = TH - 1; } THt[thN] = step * d; THv[thN] = Tnow(); thN++; }
        draw(); dirty = true;
      }
      if (run) { t = fin(t); for (let i = 0; i < 8; i++) leds.setColorAt(i, ((t * 6 + i * 1.7) | 0) % 3 ? cOn : cOff); done(leds); }
      if (dirty && g5(fin(dt, 0.016))) { dirty = false; drawMon(); }
    },
    read() { const T_ = Tnow(); return [["T*", nf(T_, 3), `(${nf(T_ * EPS, 1)} К)`], ["P*", nf(press(), 3), `(${nf(press() * PU, 0)} МПа)`], ["E/N", nf(eN(), 3), "ε"], ["Эрэмбэ S", nf(order(), 2)], ["Хөршийн жагсаалт", `${NLs[N]}${nlOver ? " (дүүрсэн)" : ""}`, "хос"], ["D (сүүлийн)", Number.isFinite(lastD) ? sci(lastD * DU, 2) : "—", "см²/с"]]; },
    busy: () => run,
    snap: () => ({ seed, run }),
    load(s) { if (!s) return; const ns = +s.seed >>> 0; if (ns && ns !== seed) { seed = ns; init(+P.T); } run = s.run === true; dirty = true; },
    dispose() { sg.dispose(); },
  };
  return I;
};

L.sim("nano", (X, mode, sub) => (M[mode] || M.atom)(X, sub));
})();
