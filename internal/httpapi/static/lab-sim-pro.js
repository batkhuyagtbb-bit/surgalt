/* surgalt.mn — лабораторийн хөдөлгүүр «pro»: мэргэжлийн түвшний 3D үзүүлэгч (SGPro, three r187) дээрх лабораториуд.
   otto — «Дөрвөн тактын Отто хөдөлгүүр»: тунгалаг их биетэй седан → 4 цилиндрт шугаман DOHC хөдөлгүүр (зүсэлттэй) → нэг цилиндрийн
          том зүсэлт (хийн урсгал, оч, шаталт). Кинематик x(φ), хавхлагын фаз, политроп шахалт + Вибегийн шаталттай p–V / p–φ диаграмм.
   car  — «Автомашины бүтэц: задлах, угсрах»: 24 том эд анги — задралын зэрэг, угсрах ба задлах тоглоом (дараалал, цаг, алдаа, од).
   Гэрээ — lab.js-ийн эхэнд; 3D — SGPro.view (lab-pro.js). Нэгж: 1 = 1 м, x — машины урагш, y — дээш, z — баруун тал.
   Загвар бүтээх код (THREE, M)-ээс л хамаарна; кадр бүрд геометр, материал үүсгэхгүй. Санамсаргүй тоо — зөвхөн seed-тэй mulberry32. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;

/* ======================= ерөнхий туслах ======================= */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const sstep = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const D2R = Math.PI / 180, TAU = Math.PI * 2;
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const fin = (v, d = 0) => { v = +v; return Number.isFinite(v) ? v : d; };
const wrap720 = (a) => ((a % 720) + 720) % 720;
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// Монотон куб интерполяц (Фритч–Карлсон): гөлгөр, хэт давалтгүй — их биеийн профайлд
function mono(keys) {
  const n = keys.length, xs = keys.map((k) => k[0]), ys = keys.map((k) => k[1]), d = [], m = [];
  for (let i = 0; i < n - 1; i++) d[i] = (ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]);
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) { m[i] = m[i + 1] = 0; continue; }
    const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b;
    if (s > 9) { const t = 3 / Math.sqrt(s); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; }
  }
  return (x) => {
    if (x <= xs[0]) return ys[0]; if (x >= xs[n - 1]) return ys[n - 1];
    let i = 0; while (x > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i], t = (x - xs[i]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1];
  };
}
const bez = (a, b, c, t) => { const u = 1 - t; return [u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1]]; };

/* ======================= хөдөлгүүрийн онол: кинематик, хий хуваарилалт, даралт ======================= */
// 1.8 л, 4 цилиндр, B × S = 86 × 86 мм, l = 143.5 мм (λ = 0.30). φ = 0 — 1-р цилиндрийн сорох тактын эхлэл (ДМЦ).
const EN = { B: 0.086, S: 0.086, r: 0.043, l: 0.1435, Li: 0.0090, Le: 0.0085, IVO: -10, IVC: 220, EVO: 500, EVC: 730, pIn: 0.95, pEx: 1.10, LHV: 43.5e6, AFR: 14.7, Tin: 330, wb: 55 };
EN.A = Math.PI * EN.B * EN.B / 4; EN.Vh = EN.A * EN.S; EN.lam = EN.r / EN.l;
const FIRE = [0, 540, 180, 360];            // 1, 2, 3, 4-р цилиндрийн циклийн шилжилт: ажлын дараалал 1-3-4-2
const THROW = [0, 180, 180, 0];             // тахирын байрлал (°)
const pistonX = (a) => { const s = Math.sin(a * D2R); return EN.r * (1 - Math.cos(a * D2R)) + EN.l * (1 - Math.sqrt(1 - EN.lam * EN.lam * s * s)); };
// Хавхлагын өргөлт (м): нээгдэх–хаагдах хооронд гөлгөр sin² муруй (хурд, хурдатгал тэгээр эхэлж дуусна)
function liftAt(psi, open, dur, Lm) { const t = (((psi - open) % 720) + 720) % 720 / dur; return t < 1 ? Lm * Math.sin(Math.PI * t) ** 2 : 0; }
const liftI = (psi) => liftAt(psi, EN.IVO, EN.IVC - EN.IVO, EN.Li), liftE = (psi) => liftAt(psi, EN.EVO, EN.EVC - EN.EVO, EN.Le);
const STROKE = ["1. Сорох", "2. Шахах", "3. Ажлын (тэлэлт)", "4. Гаргах"];
const STROKE_C = ["#2dd4bf", "#60a5fa", "#fb923c", "#a8a29e"], SHORT = ["сорох", "шахах", "ажлын", "гаргах"];
const strokeOf = (psi) => Math.floor(wrap720(psi) / 180) % 4;
// Цилиндрийн даралтын загвар: сорох ≈ p_in, IVC-ээс политроп шахалт (n = 1.33), Вибегийн шаталт (a = 5, m = 2, Δφ = 55°),
// 1-р хуулиар dp = −γ·p·dV/V + (γ − 1)·dQ/V (RK2, 0.5°), EVO-оос хий гарах (экспонент), гаргах ≈ p_ex, давхцалд p_ex → p_in.
function cycleModel(eps, ign) {
  const N = 720, Vc = EN.Vh / (eps - 1), V = new Float64Array(N), p = new Float64Array(N), xb = new Float64Array(N);
  for (let i = 0; i < N; i++) V[i] = Vc + EN.A * pistonX(i);
  const Vf = (a) => Vc + EN.A * pistonX(a);
  const s0 = 360 - ign, wiebe = (a) => a <= s0 ? 0 : 1 - Math.exp(-5 * ((a - s0) / EN.wb) ** 3);
  const m = EN.pIn * 1e5 * Vf(EN.IVC) / (287 * EN.Tin), mf = m / (EN.AFR + 1), Q = mf * EN.LHV * 0.82;
  const blend = (a) => { const w = sstep((a + 10) / 20); return lerp(EN.pEx, EN.pIn, w); };
  for (let i = 0; i < N; i++) {
    if (i < 10) p[i] = blend(i);
    else if (i < 180) p[i] = EN.pIn - 0.045 * Math.sin(Math.PI * i / 180);
    else if (i < EN.IVC) p[i] = EN.pIn;
  }
  let P = EN.pIn * 1e5;
  const dpda = (a, pp) => { const x = wiebe(a), g = 1.33 - 0.07 * x, h = 0.01, dV = (Vf(a + h) - Vf(a - h)) / (2 * h), dQ = Q * (wiebe(a + h) - wiebe(a - h)) / (2 * h), v = Vf(a); return -g * pp * dV / v + (g - 1) * dQ / v; };
  for (let i = EN.IVC; i < EN.EVO; i++) {
    p[i] = P / 1e5; xb[i] = wiebe(i);
    for (let k = 0; k < 2; k++) { const a = i + k * 0.5, k1 = dpda(a, P), k2 = dpda(a + 0.25, P + 0.25 * k1); P += 0.5 * k2; }
  }
  const pE = P / 1e5;
  for (let i = EN.EVO; i < N; i++) {
    xb[i] = 1;
    const bd = (pE - EN.pEx) * Math.exp(-(i - EN.EVO) / 14), hump = i < 710 ? 0.05 * Math.sin(Math.PI * clamp((i - 540) / 170, 0, 1)) : 0;
    p[i] = i < 710 ? EN.pEx + Math.max(bd, hump) : blend(i - 720);
  }
  let W = 0, pm = 0, phm = 0;
  for (let i = 0; i < N; i++) { const j = (i + 1) % N; W += 0.5 * (p[i] + p[j]) * 1e5 * (V[j] - V[i]); if (p[i] > pm) { pm = p[i]; phm = i; } }
  return { V, p, xb, Vc, W, pm, phm, imep: W / EN.Vh / 1e5, etaI: W / (mf * EN.LHV), etaT: 1 - 1 / eps ** 0.4, mf, Q };
}

/* ======================= геометрийн хэрэгсэл ======================= */
function kit(V) {
  const T = V.THREE, M = V.M, G3 = window.SG3D || {}, hi = V.quality !== "lo";
  const q = (n) => Math.max(3, Math.round(n * (hi ? 1 : 0.55)));
  const mat = (p = [0, 0, 0], r = [0, 0, 0], s = 1) => new T.Matrix4().compose(new T.Vector3(p[0], p[1], p[2]), new T.Quaternion().setFromEuler(new T.Euler(r[0], r[1], r[2])), typeof s === "number" ? new T.Vector3(s, s, s) : new T.Vector3(s[0], s[1], s[2]));
  const KEEP = ["position", "normal", "uv"];
  function prep(g) {
    let h = g;
    if (h.index) { h = g.toNonIndexed(); g.dispose(); }
    for (const k of Object.keys(h.attributes)) if (!KEEP.includes(k)) h.deleteAttribute(k);
    if (!h.attributes.normal) h.computeVertexNormals();
    if (!h.attributes.uv) h.setAttribute("uv", new T.BufferAttribute(new Float32Array(h.attributes.position.count * 2), 2));
    h.clearGroups(); h.morphAttributes = {};
    return h;
  }
  const merge = (gs) => (V.merge ? V.merge(gs) : G3.BufferGeometryUtils.mergeGeometries(gs, false));
  // Ижил гадаргуутай (төрөл, металлаг, барзгар байдлын бүлэг) тунгалаг бус материалуудыг оройн өнгөөр нэг материалд нийлүүлнэ —
  // эд анги бүрийн зурах дуудлага ~2 дахин цөөрнө. Зүсэлт, тунгалаг, гэрэлтэх, userData.keep материал хэвээр.
  const VC = new Map(), noHook = T.Material.prototype.onBeforeCompile;
  function vcOf(m) {
    if (!m || !m.isMeshStandardMaterial || m.transparent || m.map || m.userData.keep || m.onBeforeCompile !== noHook || (m.clippingPlanes && m.clippingPlanes.length) || (m.emissive && m.emissive.getHex() !== 0)) return null;
    // гадаргуун бүлэг: хром, металл, цутгамал (барзгар бүтэцтэй), будаг (лак), хуванцар, резин
    const r = m.roughness, mt = m.metalness, cls = m.bumpMap ? "cast" : m.isMeshPhysicalMaterial || (mt > 0.25 && mt <= 0.6) ? "paint" : mt > 0.6 ? (r < 0.12 ? "chrome" : "metal") : r < 0.7 ? "plastic" : "rubber";
    const key = cls + "|" + m.side;
    let c = VC.get(key);
    if (!c) {
      c = m.clone(); c.userData = { own: true, vc: true }; c.color.set(0xffffff); c.vertexColors = true;
      const P = { chrome: [0.06, 1], metal: [0.33, 1], paint: [0.36, 0.3], plastic: [0.48, 0], rubber: [0.86, 0] }[cls]; if (P) { c.roughness = P[0]; c.metalness = P[1]; }
      VC.set(key, c);
    }
    return c;
  }
  // Bag — материал бүрээр геометр цуглуулж нэг mesh болгоно (draw call цөөн)
  class Bag {
    constructor() { this.L = new Map(); }
    add(mt, g, m) {
      if (m) g.applyMatrix4(m); if (m && m.determinant() < 0) flip(g);
      let h = prep(g); const vc = vcOf(mt);
      if (vc) { const n = h.attributes.position.count, a = new Float32Array(n * 3), c = mt.color; for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } h.setAttribute("color", new T.BufferAttribute(a, 3)); mt = vc; }
      let L = this.L.get(mt); if (!L) this.L.set(mt, (L = [])); L.push(h); return this;
    }
    bake(parent, o = {}) {
      const out = [];
      for (const [mt, gs] of this.L) {
        const g = gs.length === 1 ? gs[0] : merge(gs); if (gs.length > 1) gs.forEach((x) => x.dispose());
        g.computeBoundingSphere(); const mesh = new T.Mesh(g, mt);
        if (o.pick) mesh.userData.pick = o.pick; if (o.part) mesh.userData.part = o.part;
        if (o.name) mesh.name = o.name; parent.add(mesh); out.push(mesh);
      }
      this.L.clear(); return out;
    }
  }
  // сөрөг масштабын дараа гурвалжны эргэлтийг засна
  function flip(g) {
    if (g.index) { const a = g.index.array; for (let i = 0; i < a.length; i += 3) { const t = a[i + 1]; a[i + 1] = a[i + 2]; a[i + 2] = t; } g.index.needsUpdate = true; return g; }
    for (const k of Object.keys(g.attributes)) { const at = g.attributes[k], n = at.itemSize, a = at.array; for (let i = 0; i < at.count; i += 3) for (let c = 0; c < n; c++) { const t = a[(i + 1) * n + c]; a[(i + 1) * n + c] = a[(i + 2) * n + c]; a[(i + 2) * n + c] = t; } at.needsUpdate = true; }
    return g;
  }
  const box = (w, h, d) => new T.BoxGeometry(w, h, d);
  const rbox = (w, h, d, r = 0.01, s = 2) => (G3.RoundedBoxGeometry ? new G3.RoundedBoxGeometry(w, h, d, hi ? s : 1, Math.min(r, w / 2.01, h / 2.01, d / 2.01)) : new T.BoxGeometry(w, h, d));
  const cyl = (rt, rb, h, seg = 24, open = false) => new T.CylinderGeometry(rt, rb, h, q(seg), 1, open);
  const cylX = (r, h, seg, x0 = 0) => cyl(r, r, h, seg).rotateZ(-Math.PI / 2).translate(x0, 0, 0);
  const cylZ = (r, h, seg) => cyl(r, r, h, seg).rotateX(Math.PI / 2);
  const lathe = (pts, seg = 32, ps = 0, pl = TAU) => new T.LatheGeometry(pts.map((p) => new T.Vector2(p[0], p[1])), q(seg), ps, pl);
  const torus = (R, r, rs = 10, ts = 32, arc = TAU) => new T.TorusGeometry(R, r, q(rs), q(ts), arc);
  const sph = (r, ws = 16, hs = 12) => new T.SphereGeometry(r, q(ws), q(hs));
  const v3 = (a) => new T.Vector3(a[0], a[1], a[2]);
  const tube = (pts, r, seg = 48, rad = 10, closed = false) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(v3), closed, "centripetal"), q(seg), r, q(rad), closed);
  function shape(pts, holes = []) { const s = new T.Shape(pts.map((p) => new T.Vector2(p[0], p[1]))); for (const h of holes) s.holes.push(new T.Path(h.map((p) => new T.Vector2(p[0], p[1])))); return s; }
  const circ = (cx, cy, r, n = 32, a0 = 0, a1 = TAU) => { const o = []; for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / (a1 - a0 >= TAU - 1e-6 ? n : n - 1); o.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return o; };
  const rrect = (w, h, r, n = 5, cx = 0, cy = 0) => { const o = [], hw = w / 2 - r, hh = h / 2 - r; for (const [qx, qy, a] of [[hw, hh, 0], [-hw, hh, 90], [-hw, -hh, 180], [hw, -hh, 270]]) for (let i = 0; i <= n; i++) { const t = (a + 90 * i / n) * D2R; o.push([cx + qx + r * Math.cos(t), cy + qy + r * Math.sin(t)]); } return o; };
  const ext = (sh, depth, bev = 0.003, cs = 12) => new T.ExtrudeGeometry(sh, { depth, bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelSegments: hi ? 2 : 1, curveSegments: q(cs) }).translate(0, 0, -depth / 2);
  // shape-ийн (x, y)-г дэлхийн (y, z) болгож, шахалтыг x тэнхлэгийн дагуу болгоно (тэнхлэгийн хөндлөн огтлол)
  const toYZ = (g) => g.applyMatrix4(new T.Matrix4().set(0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1));
  class Helix extends T.Curve { constructor(r, h, n, a0 = 0) { super(); this.r = r; this.h = h; this.n = n; this.a0 = a0; } getPoint(t, o = new T.Vector3()) { const a = this.a0 + t * this.n * TAU; return o.set(this.r * Math.cos(a), t * this.h, this.r * Math.sin(a)); } }
  // Пүрш (y тэнхлэгийн дагуу, 0…h): төгсгөлийн ороодос нягт, дунд хэсэг жигд
  function spring(R, wire, h, coils, seg = 160) {
    const c = new (class extends T.Curve { getPoint(t, o = new T.Vector3()) { const a = t * coils * TAU, e = 0.9 / coils; let y = t < e ? t * 0.35 : t > 1 - e ? 1 - (1 - t) * 0.35 : 0.35 * e + (t - e) * (1 - 0.7 * e) / (1 - 2 * e); return o.set(R * Math.cos(a), y * h, R * Math.sin(a)); } })();
    return new T.TubeGeometry(c, q(seg), wire, q(8), false);
  }
  return { T, M, hi, q, mat, Bag, prep, merge, flip, box, rbox, cyl, cylX, cylZ, lathe, torus, sph, tube, shape, circ, rrect, ext, toYZ, Helix, spring, v3 };
}

/* ======================= их бие: параметрт гадаргуу (хөндлөн огтлолын лофт) ======================= */
const CAR = { xf: 2.26, xr: -2.26, axF: 1.38, axR: -1.27, tz: 0.76, wr: 0.315, ww: 0.205, archR: 0.405 };
const BP = {
  W: mono([[-2.26, 0.76], [-2.2, 0.835], [-2.05, 0.874], [-1.6, 0.888], [0, 0.895], [1.6, 0.888], [1.95, 0.868], [2.12, 0.835], [2.2, 0.8], [2.26, 0.74]]),
  Wt: mono([[-2.26, 0.60], [-2.1, 0.69], [-1.7, 0.715], [-1.45, 0.68], [-1.0, 0.635], [0, 0.64], [0.35, 0.665], [0.8, 0.735], [1.8, 0.74], [2.12, 0.68], [2.26, 0.55]]),
  Tp: mono([[-2.26, 0.86], [-2.22, 0.95], [-2.12, 1.0], [-1.75, 1.035], [-1.62, 1.07], [-1.35, 1.25], [-1.05, 1.39], [-0.8, 1.435], [-0.3, 1.45], [0.05, 1.425], [0.25, 1.36], [0.55, 1.17], [0.88, 0.985], [1.05, 0.96], [1.6, 0.91], [1.95, 0.87], [2.12, 0.83], [2.2, 0.79], [2.26, 0.72]]),
  Bh: mono([[-2.26, 0.84], [-2.2, 0.92], [-1.9, 0.975], [-1.0, 0.97], [0, 0.95], [0.9, 0.91], [1.6, 0.86], [2.0, 0.81], [2.15, 0.77], [2.26, 0.70]]),
  F: mono([[-2.26, 0.34], [-2.15, 0.29], [-1.9, 0.24], [-1.6, 0.20], [-1.0, 0.165], [1.0, 0.165], [1.7, 0.19], [2.0, 0.21], [2.2, 0.24], [2.26, 0.27]]),
};
// Хөндлөн огтлолын баруун хагас: [z, y, сегмент, дугаар]. Сегмент: 0 шал, 1 нуман хаалтны хана, 2 доод булан/нуман хаалт,
// 3 хажуу хана, 4 мөр, 5 цонхны хажуу, 6 дээврийн булан, 7 дээвэр/капот
function carSection(x, NS) {
  const W = BP.W(x), Wt = BP.Wt(x), Tp = BP.Tp(x), Bh = Math.min(BP.Bh(x), Tp - 0.03), F = BP.F(x);
  let dx = 9; for (const ax of [CAR.axF, CAR.axR]) if (Math.abs(x - ax) < Math.abs(dx)) dx = x - ax;
  const inA = Math.abs(dx) < CAR.archR;
  const Fw = inA ? Math.max(F, CAR.wr + Math.sqrt(CAR.archR * CAR.archR - dx * dx)) : F;
  const rb = 0.07, Wi = inA ? W - 0.3 : W - rb, lip = inA ? 0.03 : rb, crown = 0.03, rt = clamp((Tp - Bh) * 0.35, 0.012, 0.075);
  const roofY = (z) => Tp - crown * (z / Wt) ** 2;
  const pts = [[0, F, 0, 0]];
  const seg = (si, fn) => { const n = NS[si]; for (let k = 1; k <= n; k++) { const p = fn(k / n); pts.push([p[0], p[1], si, k]); } };
  seg(0, (t) => [Wi * t, F]);
  seg(1, (t) => [Wi, F + (Fw - F) * t]);
  seg(2, (t) => [Wi + (W - Wi) * Math.sin(t * Math.PI / 2), Fw + lip * (1 - Math.cos(t * Math.PI / 2))]);
  const dTop = Bh - 0.05, d0 = Fw + lip;
  seg(3, (t) => [W - 0.012 * t + 0.01 * Math.sin(Math.PI * t), d0 + (dTop - d0) * t]);
  const e2 = [W - 0.045, Bh + 0.012];
  seg(4, (t) => bez([W - 0.012, dTop], [W - 0.012, Bh + 0.005], e2, t));
  const g1 = [Wt, roofY(Wt)]; let g0y = Math.max(Bh + 0.006, g1[1] - rt); if (g0y > g1[1] - 0.003) g0y = g1[1] - 0.003;
  const g0 = [Wt, g0y], bow = 0.012 * clamp((g0y - e2[1]) / 0.3, 0, 1);
  seg(5, (t) => [lerp(e2[0], g0[0], t) + bow * Math.sin(Math.PI * t), lerp(e2[1], g0[1], t)]);
  const g2 = [Wt - rt, roofY(Wt - rt)];
  seg(6, (t) => bez(g0, g1, g2, t));
  seg(7, (t) => { const z = g2[0] * (1 - t); return [z, roofY(z)]; });
  return pts;
}
// Хэсгийн дугаар: 0 их бие, 1 капот, 2 тээшний таг, 3–6 хаалга (урд зүүн, урд баруун, хойд зүүн, хойд баруун)
// дэд: 0 будаг, 1 шил
const BODY_PIECES = ["body", "hood", "trunk", "doorFL", "doorFR", "doorRL", "doorRR"];
function cellClass(x, side, seg, k, NS) {
  let piece = 0, sub = 0;
  const top = seg === 7, inner = k > 1;
  if (top && x > 0.93 && x < 2.12) piece = 1;
  else if (top && x > -2.13 && x < -1.66) piece = 2;
  else if (seg >= 3 && seg <= 5) {
    if (x > -0.16 && x < 0.86) piece = side > 0 ? 4 : 3;
    else if (x > -1.04 && x < -0.2) piece = side > 0 ? 6 : 5;
  }
  if (top && inner && ((x > 0.12 && x < 0.86) || (x > -1.6 && x < -1.08))) sub = 1;
  if (seg === 5 && k > 1 && k < NS[5]) {
    if ((piece === 3 || piece === 4) && x > -0.12 && x < 0.8) sub = 1;
    if ((piece === 5 || piece === 6) && x > -0.98 && x < -0.26) sub = 1;
    if (piece === 0 && x > -1.32 && x < -1.07) sub = 1;
  }
  return [piece, sub];
}
// → {geo: {piece: {sub: BufferGeometry}}, lines: {piece: BufferGeometry}, glassLines: {piece: BufferGeometry}}
function buildBodyGeo(K) {
  const T = K.T, NS = K.hi ? [4, 2, 4, 6, 3, 6, 4, 7] : [2, 1, 3, 3, 2, 3, 3, 4];
  const step = K.hi ? 0.035 : 0.06, xs = [];
  for (let x = CAR.xr; x < CAR.xf - 1e-6; x += step) xs.push(x);
  xs.push(CAR.xf);
  for (const ax of [CAR.axF, CAR.axR]) for (const d of [-1, 1]) for (const e of [-0.0015, 0.0015]) xs.push(ax + d * (CAR.archR + e));
  xs.sort((a, b) => a - b);
  const rings = [], meta = [];
  const ringAt = (x) => { const R = carSection(x, NS), n = R.length, ring = []; for (let j = 0; j < n; j++) ring.push([x, R[j][1], R[j][0], j]); for (let j = n - 2; j >= 1; j--) ring.push([x, R[j][1], -R[j][0], j]); return { ring, R }; };
  const inset = (ring, d, x) => { let cy = 0, cz = 0; for (const p of ring) { cy += p[1]; cz += p[2]; } cy /= ring.length; cz /= ring.length; return ring.map((p) => { const dy = p[1] - cy, dz = p[2] - cz, L = Math.hypot(dy, dz) || 1, s = Math.max(0, 1 - d / L); return [x, cy + dy * s, cz + dz * s, p[3]]; }); };
  const rr = 0.045, AE = [22.5, 45, 67.5, 90];
  const first = ringAt(xs[0]), last = ringAt(xs[xs.length - 1]), Rhalf = first.R;
  for (let k = AE.length - 1; k >= 0; k--) { const a = AE[k] * D2R; rings.push(inset(first.ring, rr * (1 - Math.cos(a)), xs[0] - rr * Math.sin(a))); }
  for (const x of xs) rings.push(ringAt(x).ring);
  for (const a0 of AE) { const a = a0 * D2R; rings.push(inset(last.ring, rr * (1 - Math.cos(a)), xs[xs.length - 1] + rr * Math.sin(a))); }
  const RN = rings[0].length, NR = rings.length, NV = RN * NR;
  const pos = new Float32Array(NV * 3), uv = new Float32Array(NV * 2);
  for (let i = 0; i < NR; i++) for (let j = 0; j < RN; j++) { const p = rings[i][j], o = (i * RN + j); pos.set([p[0], p[1], p[2]], o * 3); uv.set([(p[0] - CAR.xr) / (CAR.xf - CAR.xr), j / RN], o * 2); }
  // нүдний индекс; эргэлтийн чиглэлийг дээврийн нормалаар шалгана
  const cells = [];
  for (let i = 0; i < NR - 1; i++) for (let j = 0; j < RN; j++) {
    const j2 = (j + 1) % RN, a = i * RN + j, b = (i + 1) * RN + j, c = (i + 1) * RN + j2, d = i * RN + j2;
    const hj = rings[i][j][3], hj2 = rings[i][j2][3], h = Math.max(hj, hj2), side = j < Rhalf.length ? 1 : -1;
    const x = (rings[i][j][0] + rings[i + 1][j][0]) / 2, z = (rings[i][j][2] + rings[i][j2][2]) / 2;
    const [piece, sub] = cellClass(x, side * Math.abs(z), Rhalf[h][2], Rhalf[h][3], NS);
    cells.push([a, b, c, d, piece, sub]);
  }
  const all = []; for (const c of cells) all.push(c[0], c[1], c[3], c[1], c[2], c[3]);
  const full = new T.BufferGeometry(); full.setAttribute("position", new T.BufferAttribute(pos, 3)); full.setIndex(all); full.computeVertexNormals();
  // эргэлт буруу бол (дээврийн нормал доош) — урвуулна
  { const n = full.attributes.normal, mid = Math.floor(NR / 2) * RN + (Rhalf.length - 1); if (n.getY(mid) < 0) { for (const c of cells) { const t = c[1]; c[1] = c[3]; c[3] = t; } const a2 = []; for (const c of cells) a2.push(c[0], c[1], c[3], c[1], c[2], c[3]); full.setIndex(a2); full.computeVertexNormals(); } }
  const nrm = full.attributes.normal.array;
  // таг (төгсгөлийн хавтгай) — их биед
  const caps = [];
  for (const [ri, sx] of [[0, -1], [NR - 1, 1]]) { const ring = rings[ri]; let cy = 0, cz = 0; for (const p of ring) { cy += p[1]; cz += p[2]; } caps.push({ x: ring[0][0], cy: cy / ring.length, cz: cz / ring.length, ring: ri, sx }); }
  function geomOf(list, off = 0) {
    const map = new Map(), P = [], N = [], U = [], I = [];
    const vid = (v) => { let k = map.get(v); if (k == null) { k = P.length / 3; map.set(v, k); P.push(pos[v * 3] + nrm[v * 3] * off, pos[v * 3 + 1] + nrm[v * 3 + 1] * off, pos[v * 3 + 2] + nrm[v * 3 + 2] * off); N.push(nrm[v * 3], nrm[v * 3 + 1], nrm[v * 3 + 2]); U.push(uv[v * 2], uv[v * 2 + 1]); } return k; };
    for (const c of list) { const a = vid(c[0]), b = vid(c[1]), cc = vid(c[2]), d = vid(c[3]); I.push(a, b, d, b, cc, d); }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(N, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
  }
  function edgesOf(list, off = 0.0015) {
    const cnt = new Map(), key = (a, b) => (a < b ? a * NV + b : b * NV + a);
    for (const c of list) for (const [a, b] of [[c[0], c[1]], [c[1], c[2]], [c[2], c[3]], [c[3], c[0]]]) { const k = key(a, b); cnt.set(k, (cnt.get(k) || 0) + 1); }
    const P = [];
    for (const [k, n] of cnt) { if (n !== 1) continue; const a = Math.floor(k / NV), b = k % NV; for (const v of [a, b]) P.push(pos[v * 3] + nrm[v * 3] * off, pos[v * 3 + 1] + nrm[v * 3 + 1] * off, pos[v * 3 + 2] + nrm[v * 3 + 2] * off); }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); return g;
  }
  const out = { geo: {}, lines: {}, glassLines: {}, lights: {} };
  BODY_PIECES.forEach((name, pi) => {
    const mine = cells.filter((c) => c[4] === pi); if (!mine.length) return;
    const paint = mine.filter((c) => c[5] !== 1), glass = mine.filter((c) => c[5] === 1);
    out.geo[name] = { paint: geomOf(paint), glass: glass.length ? geomOf(glass) : null };
    if (pi > 0) out.lines[name] = edgesOf(mine);
    if (glass.length) out.glassLines[name] = edgesOf(glass, 0.002);
  });
  // төгсгөлийн тагууд
  const capG = [];
  for (const c of caps) {
    const ring = rings[c.ring], P = [c.x, c.cy, c.cz], I = [], N = [c.sx, 0, 0];
    for (const p of ring) { P.push(p[0], p[1], p[2]); N.push(c.sx, 0, 0); }
    for (let j = 0; j < RN; j++) { const a = 1 + j, b = 1 + (j + 1) % RN; if (c.sx > 0) I.push(0, a, b); else I.push(0, b, a); }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(N, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(I);
    // нормалын чиглэлийг шалгана (гадагш)
    g.computeVertexNormals(); const nx = g.attributes.normal.getX(0); if (Math.sign(nx) !== c.sx) K.flip(g); g.computeVertexNormals();
    capG.push(g);
  }
  out.caps = capG; full.dispose();
  return out;
}

/* ======================= материал ======================= */
function materials(V) {
  const M = V.M, T = V.THREE;
  const own = (m) => { m.userData.own = true; return m; };
  return {
    ghost: M.ghost("#c9e1ee", 0.2), glass: M.ghost("#6f9ab3", 0.3), inner: M.ghost("#e3ebf0", 0.16),
    line: own(new T.LineBasicMaterial({ color: 0xeef7fc, transparent: true, opacity: 0.42, depthWrite: false })),
    lineG: own(new T.LineBasicMaterial({ color: 0x23465a, transparent: true, opacity: 0.5, depthWrite: false })),
    lens: M.glass({ tint: "#f2f8ff", opacity: 0.4 }), chrome: M.chrome(), tail: M.glass({ tint: "#e0322c", opacity: 0.78 }),
    trim: M.plastic("#1d2125", 0.55), plate: M.plastic("#e9edf0", 0.4),
    frame: M.paint("#39434c", { rough: 0.6, metal: 0.3, clear: 0.1 }), under: M.paint("#2c3238", { rough: 0.7, metal: 0.2, clear: 0 }),
    tire: M.rubber(), rim: M.alu(), disc: M.metal("#8c9298", 0.42), caliper: M.paint("#c62828", { rough: 0.35 }), hub: M.cast("#6c7176"),
    spring: M.paint("#2f6fe0", { rough: 0.3, metal: 0.3 }), damper: M.metal("#2b3035", 0.45), rod: M.chrome(), mount: M.rubber(),
    arm: M.paint("#3a3f45", { rough: 0.5, metal: 0.4, clear: 0.2 }), steel: M.steel(), alu: M.alu(),
    block: M.cast("#a3a9af"), head: M.cast("#c3c8cc"), cover: M.paint("#1d6b88", { rough: 0.28, metal: 0.35 }), pan: M.metal("#41474d", 0.45),
    intake: M.plastic("#24282c", 0.42), exhM: M.metal("#7b6556", 0.5), exh: M.metal("#a2a8ae", 0.32), muff: M.metal("#b9bec3", 0.28),
    belt: M.rubber(), pulley: M.metal("#7d858c", 0.3), fan: M.plastic("#26292d", 0.5),
    filter: M.paint("#e03131", { rough: 0.55, clear: 0.2 }), bat: M.plastic("#22303c", 0.45), batTop: M.plastic("#d9dee2", 0.4), red: M.plastic("#d32f2f", 0.4), black: M.plastic("#16191c", 0.5),
    gear: M.cast("#b2b8bd"), tank: M.plastic("#2c3136", 0.62), wheel: M.plastic("#1b1e21", 0.6),
    plug: M.plastic("#f2efe8", 0.25), wire: M.plastic("#e8e4da", 0.45), coil: M.plastic("#eceef0", 0.35),
    piston: M.alu(), ring: M.metal("#40464c", 0.3), rodS: M.metal("#9aa1a8", 0.28), crank: M.metal("#8f979e", 0.26), cam: M.metal("#868e96", 0.22), valve: M.metal("#b8bec4", 0.25), vspring: M.paint("#2e7d5b", { rough: 0.35, metal: 0.4 }),
    copper: M.metal("#c07a45", 0.35), coolant: M.plastic("#2f86e0", 0.25), oil: M.glass({ tint: "#d39a2a", opacity: 0.7 }),
    port: M.cast("#70767c"), intakeC: M.plastic("#2a2e33", 0.4), exhC: M.metal("#b3b7bb", 0.35),
  };
}

/* ======================= шасси ба эд ангиуд (машины координатаар) ======================= */
const WHEELS = [["FL", CAR.axF, -1], ["FR", CAR.axF, 1], ["RL", CAR.axR, -1], ["RR", CAR.axR, 1]];
const ENG0 = [1.36, 0.40, 0];                 // хөдөлгүүрийн тахир голын төв (машины координат)
// тэнхлэгийн (y) дагуух хоёр цэгийн хооронд геометр байрлуулах матриц
function along(K, a, b, g, from = 0) {
  const T = K.T, A = K.v3(a), B = K.v3(b), d = B.clone().sub(A), L = d.length();
  const qn = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize());
  g.translate(0, from, 0); g.applyQuaternion(qn); g.translate(A.x, A.y, A.z); return L;
}
const rod = (K, a, b, r, seg = 12) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const g = K.cyl(r, r, L, seg); g.translate(0, L / 2, 0); along(K, a, b, g); return g; };

function buildBase(K, MT, grp) {
  const B = new K.Bag(), T = K.T;
  // хүрээний лонжерон: тэгш өнцөгт огтлолыг муруй замаар
  const rail = (pts) => { const path = new T.CatmullRomCurve3(pts.map(K.v3), false, "centripetal"); const sh = K.shape(K.rrect(0.075, 0.06, 0.012, 2)); return new T.ExtrudeGeometry(sh, { steps: K.q(60), extrudePath: path, bevelEnabled: false }); };
  for (const s of [-1, 1]) {
    B.add(MT.frame, rail([[2.02, 0.34, s * 0.5], [1.6, 0.33, s * 0.5], [0.95, 0.3, s * 0.52], [0.6, 0.22, s * 0.6], [-0.6, 0.22, s * 0.6], [-0.9, 0.36, s * 0.52], [-1.25, 0.47, s * 0.5], [-1.7, 0.45, s * 0.5], [-2.1, 0.42, s * 0.5]]));
    // урд стойкны аяга (strut tower)
    B.add(MT.frame, K.lathe([[0.001, 0.0], [0.11, 0.0], [0.11, 0.012], [0.095, 0.02], [0.001, 0.02]], 24), K.mat([CAR.axF - 0.045, 0.95, s * 0.52]));
    B.add(MT.frame, K.lathe([[0.001, 0.0], [0.1, 0.0], [0.1, 0.012], [0.085, 0.02], [0.001, 0.02]], 24), K.mat([CAR.axR - 0.045, 0.875, s * 0.52]));
  }
  for (const [x, y, w] of [[2.0, 0.34, 1.06], [1.1, 0.27, 1.1], [-0.3, 0.22, 1.24], [-1.62, 0.45, 1.04], [-2.08, 0.42, 1.04]]) B.add(MT.frame, K.rbox(0.07, 0.055, w, 0.01), K.mat([x, y, 0]));
  B.bake(grp, { pick: "base" });
  // шал, моторын хаалт, суудал, самбар — тунгалаг
  const G = new K.Bag();
  G.add(MT.inner, K.rbox(2.55, 0.012, 1.5, 0.005), K.mat([-0.42, 0.25, 0]));
  G.add(MT.inner, K.cyl(0.13, 0.13, 1.5, 20, true).rotateZ(Math.PI / 2), K.mat([0.18, 0.25, 0], [0, 0, 0], [1, 1, 0.9]));
  G.add(MT.inner, K.rbox(0.012, 0.62, 1.56, 0.005), K.mat([0.96, 0.6, 0], [0, 0, -0.18]));
  for (const s of [-1, 1]) {
    G.add(MT.inner, K.rbox(0.5, 0.11, 0.5, 0.045, 3), K.mat([-0.08, 0.44, s * 0.37], [0, 0, 0.06]));
    G.add(MT.inner, K.rbox(0.11, 0.62, 0.5, 0.045, 3), K.mat([-0.36, 0.8, s * 0.37], [0, 0, 0.26]));
    G.add(MT.inner, K.rbox(0.09, 0.17, 0.26, 0.04, 3), K.mat([-0.47, 1.21, s * 0.37], [0, 0, 0.26]));
    G.add(MT.inner, K.rbox(0.09, 0.16, 0.25, 0.04, 3), K.mat([-1.33, 1.1, s * 0.4], [0, 0, 0.36]));
  }
  G.add(MT.inner, K.rbox(0.5, 0.13, 1.32, 0.05, 3), K.mat([-0.98, 0.47, 0], [0, 0, 0.05]));
  G.add(MT.inner, K.rbox(0.11, 0.58, 1.32, 0.05, 3), K.mat([-1.25, 0.8, 0], [0, 0, 0.36]));
  G.add(MT.inner, K.rbox(0.34, 0.2, 1.52, 0.06, 3), K.mat([0.64, 0.84, 0], [0, 0, -0.12]));
  G.bake(grp, { pick: "base" });
}

// Дугуй: резин дугуй (хээтэй), хайлш обуд (5 хигээс), тоормосны диск ба суппорт. Локал: тэнхлэг z, гадна тал +z.
function buildWheel(K, MT, grp, s) {
  const T = K.T, B = new K.Bag(), w = CAR.ww / 2, R = CAR.wr, hi = K.hi;
  const mz = new T.Matrix4().makeScale(1, 1, s);
  const add = (m, g, mm) => { if (mm) g.applyMatrix4(mm); B.add(m, g, mz); };
  // дугуйн профайл (r, тэнхлэгийн координат) — 4 уртааш ховилтой
  const P = [[0.204, -w + 0.012], [0.222, -w - 0.004], [0.258, -w - 0.006], [0.292, -w + 0.002], [0.306, -w + 0.012], [R - 0.002, -w + 0.026]];
  for (const g of [-0.062, -0.021, 0.021, 0.062]) P.push([R, g - 0.012], [R - 0.009, g - 0.006], [R - 0.009, g + 0.006], [R, g + 0.012]);
  P.push([R - 0.002, w - 0.026], [0.306, w - 0.012], [0.292, w - 0.002], [0.258, w + 0.006], [0.222, w + 0.004], [0.204, w - 0.012], [0.2, 0], [0.204, -w + 0.012]);
  add(MT.tire, K.lathe(P.map(([r, y]) => [r, y]), 96).rotateX(Math.PI / 2));
  // хөндлөн хээ (lug): мөрний блокууд
  const lug = K.rbox(0.03, 0.012, 0.034, 0.004, 1), lugs = [], NL = hi ? 64 : 36;
  for (let i = 0; i < NL; i++) for (const side of [-1, 1]) { const a = (i + (side > 0 ? 0.5 : 0)) / NL * TAU; lugs.push(lug.clone().applyMatrix4(K.mat([Math.cos(a) * (R - 0.004), Math.sin(a) * (R - 0.004), side * 0.079], [0, 0, a + Math.PI / 2]))); }
  for (let i = 0; i < NL; i++) { const a = (i + 0.25) / NL * TAU; lugs.push(K.box(0.008, 0.01, 0.02).applyMatrix4(K.mat([Math.cos(a) * (R - 0.004), Math.sin(a) * (R - 0.004), 0], [0, 0, a + Math.PI / 2]))); }
  lug.dispose(); add(MT.tire, K.merge(lugs.map(K.prep)));
  // обуд: зузаантай хаалттай профайл
  const rim = [[0.214, 0.094], [0.204, 0.086], [0.2, 0.072], [0.178, 0.036], [0.176, -0.03], [0.2, -0.072], [0.204, -0.086], [0.214, -0.094], [0.208, -0.096], [0.196, -0.086], [0.19, -0.072], [0.17, -0.03], [0.172, 0.036], [0.192, 0.072], [0.196, 0.086], [0.208, 0.096], [0.214, 0.094]];
  add(MT.rim, K.lathe(rim, 64).rotateX(Math.PI / 2));
  // хигээстэй нүүр: 5 цонхтой диск
  const holes = [];
  for (let i = 0; i < 5; i++) {
    const c0 = i * TAU / 5, c1 = (i + 1) * TAU / 5, h = [], n = 10;
    for (let k = 0; k <= n; k++) { const rr = 0.168, a0 = c0 + Math.asin(0.027 / rr), a1 = c1 - Math.asin(0.027 / rr); const a = a0 + (a1 - a0) * k / n; h.push([rr * Math.cos(a), rr * Math.sin(a)]); }
    for (let k = n; k >= 0; k--) { const rr = 0.082, a0 = c0 + Math.asin(0.022 / rr), a1 = c1 - Math.asin(0.022 / rr); const a = a0 + (a1 - a0) * k / n; h.push([rr * Math.cos(a), rr * Math.sin(a)]); }
    holes.push(h);
  }
  add(MT.rim, K.ext(K.shape(K.circ(0, 0, 0.186, 64), holes), 0.016, 0.006, 24), K.mat([0, 0, 0.052]));
  add(MT.rim, K.lathe([[0.001, 0.02], [0.05, 0.02], [0.062, 0.0], [0.05, -0.012], [0.001, -0.012]], 28).rotateX(Math.PI / 2), K.mat([0, 0, 0.05]));
  for (let i = 0; i < 5; i++) { const a = (i + 0.5) * TAU / 5; add(MT.chrome, K.cylZ(0.009, 0.02, 6), K.mat([Math.cos(a) * 0.05, Math.sin(a) * 0.05, 0.074])); }
  add(MT.chrome, K.lathe([[0.001, 0.016], [0.022, 0.012], [0.03, 0.0], [0.001, 0.0]], 20).rotateX(Math.PI / 2), K.mat([0, 0, 0.07]));
  // тоормосны диск (агааржуулалттай) ба малгай
  add(MT.disc, K.lathe([[0.08, -0.012], [0.142, -0.012], [0.142, 0.012], [0.08, 0.012], [0.08, -0.012]], 48).rotateX(Math.PI / 2), K.mat([0, 0, -0.012]));
  add(MT.hub, K.lathe([[0.08, -0.012], [0.07, 0.0], [0.07, 0.03], [0.001, 0.034], [0.001, 0.03], [0.064, 0.026], [0.064, 0.0], [0.074, -0.012]], 32).rotateX(Math.PI / 2), K.mat([0, 0, -0.0]));
  // суппорт (хойд дээд талд), хоёр поршень
  const cal = K.shape([...K.circ(0, 0, 0.158, 14, 95 * D2R, 150 * D2R), ...K.circ(0, 0, 0.104, 14, 150 * D2R, 95 * D2R)]);
  const calG = K.ext(cal, 0.06, 0.008, 16); add(MT.caliper, calG, K.mat([0, 0, -0.012]));
  add(MT.caliper, K.rbox(0.04, 0.035, 0.07, 0.01), K.mat([Math.cos(122 * D2R) * 0.16, Math.sin(122 * D2R) * 0.16, -0.012], [0, 0, 32 * D2R]));
  B.bake(grp);
}

// McPherson стойк (урд) ба пүрштэй амортизатор (хойд): доод цэг a → дээд цэг b
function buildStrut(K, MT, grp, front, s) {
  const B = new K.Bag(), ax = front ? CAR.axF : CAR.axR;
  const a = front ? [ax - 0.01, 0.44, s * 0.615] : [ax, 0.36, s * 0.56], b = front ? [ax - 0.045, 0.94, s * 0.52] : [ax - 0.045, 0.87, s * 0.52];
  const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const put = (m, g, from = 0) => { along(K, a, b, g, from); B.add(m, g); };
  const c = (r0, r1, h, seg = 20) => K.cyl(r1, r0, h, seg).translate(0, h / 2, 0);
  put(MT.damper, c(0.027, 0.027, L * 0.56), 0);
  put(MT.damper, c(0.03, 0.03, 0.03), 0);
  put(MT.rod, c(0.011, 0.011, L * 0.44), L * 0.54);
  put(MT.mount, K.lathe([[0.012, 0], [0.024, 0.01], [0.018, 0.02], [0.026, 0.03], [0.018, 0.04], [0.026, 0.05], [0.018, 0.06], [0.024, 0.07], [0.012, 0.08]], 16), L * 0.56);
  put(MT.arm, K.lathe([[0.02, 0], [0.088, 0.0], [0.092, 0.008], [0.03, 0.012], [0.02, 0.012]], 28), L * 0.36);
  put(MT.arm, K.lathe([[0.012, 0], [0.03, 0], [0.088, 0.004], [0.088, 0.012], [0.012, 0.014]], 28), L * 0.9);
  put(MT.mount, c(0.062, 0.05, 0.035, 24), L * 0.92);
  put(MT.spring, K.spring(0.07, 0.0095, L * 0.53, 6.2), L * 0.37);
  if (front) {
    // поворотын кулак, ступица, доод гар, рулийн тахир
    const hub = [ax, CAR.wr, s * 0.63];
    B.add(MT.hub, rod(K, a, hub, 0.024));
    B.add(MT.hub, K.cylZ(0.052, 0.07, 24), K.mat([ax, CAR.wr, s * 0.625]));
    B.add(MT.hub, rod(K, hub, [ax, 0.2, s * 0.645], 0.02));
    B.add(MT.hub, rod(K, hub, [ax + 0.14, 0.33, s * 0.6], 0.014));
    B.add(MT.hub, K.sph(0.022), K.mat([ax, 0.2, s * 0.645]));
    B.add(MT.arm, rod(K, [ax, 0.2, s * 0.645], [ax + 0.16, 0.22, s * 0.3], 0.017));
    B.add(MT.arm, rod(K, [ax, 0.2, s * 0.645], [ax - 0.2, 0.22, s * 0.3], 0.017));
    for (const x of [ax + 0.16, ax - 0.2]) B.add(MT.mount, K.cyl(0.026, 0.026, 0.05, 16).rotateZ(Math.PI / 2), K.mat([x, 0.22, s * 0.3]));
  } else {
    // хойд тэнхлэгийн уртааш гар
    B.add(MT.arm, rod(K, [ax, 0.26, s * 0.5], [ax + 0.6, 0.28, s * 0.5], 0.018));
    for (const x of [ax, ax + 0.6]) B.add(MT.mount, K.cyl(0.024, 0.024, 0.05, 16).rotateX(Math.PI / 2), K.mat([x, x === ax ? 0.26 : 0.28, s * 0.5]));
  }
  B.bake(grp);
}

// Жолоодлого: хүрд, рулийн гол, завсрын гол (кардан холбоос), рейк ба татлага (зүүн жолоо)
function buildSteering(K, MT, grp) {
  const T = K.T, B = new K.Bag(), C = [0.2, 1.0, -0.37], tilt = 24 * D2R;
  const d = [Math.cos(tilt), -Math.sin(tilt), 0];                                       // хүрднээс урагш доош
  const wheelM = new T.Matrix4().compose(K.v3(C), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), K.v3([-d[0], -d[1], 0])), new T.Vector3(1, 1, 1));
  B.add(MT.wheel, K.torus(0.185, 0.017, 12, 64), wheelM.clone());
  for (const a of [90, 210, 330]) { const r = a * D2R; B.add(MT.wheel, K.rbox(0.15, 0.03, 0.014, 0.006).translate(0.075 + 0.04, 0, 0).rotateZ(r), wheelM.clone()); }
  B.add(MT.wheel, K.lathe([[0.001, 0.035], [0.055, 0.03], [0.07, 0.012], [0.068, -0.01], [0.001, -0.012]], 28).rotateX(Math.PI / 2), wheelM.clone());
  const P0 = [C[0] + d[0] * 0.03, C[1] + d[1] * 0.03, C[2]], P1 = [0.68, 0.79, -0.37], P2 = [0.98, 0.62, -0.36], P3 = [1.6, 0.33, -0.3];
  B.add(MT.alu, rod(K, P0, P1, 0.02));
  B.add(MT.wheel, K.rbox(0.22, 0.09, 0.1, 0.03).translate(0.11, 0, 0).rotateZ(-tilt), K.mat([C[0] + 0.03, C[1] - 0.02, C[2]]));
  B.add(MT.steel, rod(K, P1, P2, 0.014)); B.add(MT.steel, rod(K, P2, P3, 0.014));
  for (const p of [P1, P2, P3]) B.add(MT.steel, K.sph(0.022, 12, 10), K.mat(p));
  // рейк: хоолой, шүдэт хайрцаг, гофр, татлага
  B.add(MT.alu, K.cyl(0.028, 0.028, 0.66, 20).rotateX(Math.PI / 2), K.mat([1.62, 0.31, 0]));
  B.add(MT.alu, K.rbox(0.08, 0.09, 0.08, 0.02), K.mat([1.62, 0.33, -0.3]));
  for (const s of [-1, 1]) {
    const boot = []; for (let i = 0; i <= 8; i++) boot.push([i % 2 ? 0.03 : 0.022, i * 0.012]);
    B.add(MT.mount, K.lathe(boot, 16).rotateX(s * Math.PI / 2), K.mat([1.62, 0.31, s * 0.33]));
    B.add(MT.steel, rod(K, [1.62, 0.31, s * 0.43], [CAR.axF + 0.14, 0.33, s * 0.6], 0.011));
    B.add(MT.steel, K.sph(0.018, 10, 8), K.mat([CAR.axF + 0.14, 0.33, s * 0.6]));
  }
  B.bake(grp);
}

// Хурдны хайрцаг: шүүрний бүрхүүл (конус), их бие, сүүл, шилжүүлэгч ба хөшүүрэг
function buildGearbox(K, MT, grp) {
  const B = new K.Bag(), y = ENG0[1];
  B.add(MT.gear, K.lathe([[0.17, 0], [0.172, 0.012], [0.165, 0.03], [0.14, 0.12], [0.115, 0.2], [0.112, 0.21], [0.104, 0.215]], 40).rotateZ(Math.PI / 2), K.mat([1.12, y, 0]));
  B.add(MT.gear, K.lathe([[0.104, 0], [0.108, 0.02], [0.1, 0.25], [0.09, 0.4], [0.06, 0.42], [0.05, 0.43]], 32).rotateZ(Math.PI / 2), K.mat([0.905, y - 0.01, 0]));
  B.add(MT.gear, K.cyl(0.048, 0.04, 0.16, 24).rotateZ(Math.PI / 2), K.mat([0.4, y - 0.01, 0]));
  for (let i = 0; i < 5; i++) B.add(MT.gear, K.box(0.012, 0.02, 0.22), K.mat([0.85 - i * 0.08, y + 0.095 - i * 0.004, 0]));
  B.add(MT.gear, K.rbox(0.12, 0.06, 0.09, 0.015), K.mat([0.6, y + 0.1, 0]));
  B.add(MT.steel, rod(K, [0.6, y + 0.12, 0], [0.5, 0.86, 0], 0.008));
  B.add(MT.black, K.sph(0.028, 16, 12), K.mat([0.5, 0.88, 0]));
  B.add(MT.mount, K.rbox(0.06, 0.04, 0.12, 0.01), K.mat([0.42, y - 0.07, 0]));
  B.bake(grp);
}

// Кардан гол ба хойд тэнхлэг (дифференциал, хагас тэнхлэгийн хоолой, ступица)
function buildDriveline(K, MT, grp) {
  const B = new K.Bag(), y0 = ENG0[1] - 0.01, yR = CAR.wr, xR = CAR.axR;
  const uj = (x, y) => { B.add(MT.steel, K.sph(0.03, 14, 10), K.mat([x, y, 0])); B.add(MT.steel, K.cyl(0.04, 0.04, 0.02, 20).rotateZ(Math.PI / 2), K.mat([x + 0.03, y, 0])); };
  const ym = lerp(y0, yR + 0.02, 0.45);
  uj(0.3, y0);
  B.add(MT.steel, rod(K, [0.28, y0, 0], [-0.4, ym, 0], 0.032, 20));
  B.add(MT.mount, K.rbox(0.07, 0.07, 0.12, 0.02), K.mat([-0.42, ym, 0]));
  B.add(MT.frame, K.rbox(0.03, 0.02, 0.26, 0.006), K.mat([-0.42, ym + 0.05, 0]));
  B.add(MT.steel, rod(K, [-0.44, ym, 0], [xR + 0.23, yR + 0.02, 0], 0.03, 20));
  uj(xR + 0.2, yR + 0.02);
  // дифференциалын «банжо» их бие
  B.add(MT.gear, K.lathe([[0.001, -0.1], [0.07, -0.095], [0.12, -0.05], [0.13, 0], [0.12, 0.05], [0.08, 0.09], [0.001, 0.1]], 36).rotateZ(Math.PI / 2), K.mat([xR, yR, 0]));
  B.add(MT.gear, K.cyl(0.05, 0.06, 0.12, 24).rotateZ(Math.PI / 2), K.mat([xR + 0.15, yR + 0.01, 0]));
  B.add(MT.steel, K.cyl(0.1, 0.1, 0.012, 28).rotateZ(Math.PI / 2), K.mat([xR - 0.1, yR, 0]));
  for (const s of [-1, 1]) {
    B.add(MT.gear, K.cyl(0.04, 0.045, 0.56, 20).rotateX(Math.PI / 2), K.mat([xR, yR, s * 0.38]));
    B.add(MT.steel, K.cyl(0.07, 0.07, 0.02, 24).rotateX(Math.PI / 2), K.mat([xR, yR, s * 0.66]));
    B.add(MT.frame, K.rbox(0.09, 0.02, 0.09, 0.006), K.mat([xR, yR + 0.045, s * 0.56]));
  }
  B.bake(grp);
}

// Яндангийн систем: доош хоолой, катализатор, резонатор, хойд дуу намсгагч, хромон хошуу
function buildExhaust(K, MT, grp) {
  const B = new K.Bag(), z = 0.15;
  const path = [[1.38, 0.47, 0.215], [1.3, 0.36, 0.22], [1.12, 0.24, 0.2], [0.95, 0.215, z], [0.82, 0.215, z]];
  B.add(MT.exh, K.tube(path, 0.024, 40, 12));
  B.add(MT.exh, K.lathe([[0.024, 0], [0.06, 0.04], [0.064, 0.06], [0.064, 0.27], [0.06, 0.29], [0.024, 0.33]], 28).rotateZ(Math.PI / 2), K.mat([0.82, 0.215, z], [0, 0, 0], [1, 1, 0.75]));
  B.add(MT.exh, K.tube([[0.49, 0.215, z], [-0.2, 0.215, z], [-0.55, 0.215, z]], 0.023, 20, 12));
  B.add(MT.muff, K.lathe([[0.023, 0], [0.05, 0.04], [0.052, 0.06], [0.052, 0.3], [0.05, 0.32], [0.023, 0.36]], 28).rotateZ(Math.PI / 2), K.mat([-0.55, 0.215, z]));
  B.add(MT.exh, K.tube([[-0.91, 0.215, z], [-1.05, 0.25, z + 0.04], [-1.2, 0.42, 0.3], [-1.38, 0.42, 0.3], [-1.52, 0.3, 0.26], [-1.6, 0.3, 0.22]], 0.023, 40, 12));
  B.add(MT.muff, K.rbox(0.3, 0.17, 0.66, 0.06, 3), K.mat([-1.76, 0.3, 0.18]));
  B.add(MT.exh, K.tube([[-1.9, 0.29, 0.44], [-2.1, 0.27, 0.46], [-2.26, 0.27, 0.46]], 0.025, 16, 12));
  B.add(MT.chrome, K.cyl(0.034, 0.034, 0.08, 20, true).rotateZ(Math.PI / 2), K.mat([-2.26, 0.27, 0.46]));
  for (const x of [0.2, -1.0, -1.65]) B.add(MT.mount, K.cyl(0.012, 0.012, 0.06, 8), K.mat([x, 0.255, z]));
  B.bake(grp);
}

// Түлшний сав (эмээл хэлбэр, кардан ба яндангийн хонгилтой), хүзүү, бэхэлгээ
function buildTank(K, MT, grp) {
  const B = new K.Bag();
  const sh = K.shape([[-0.6, 0.2], [0.6, 0.2], [0.62, 0.36], [0.56, 0.4], [0.26, 0.4], [0.24, 0.27], [-0.08, 0.27], [-0.1, 0.4], [-0.56, 0.4], [-0.62, 0.36]]);
  const g = new K.T.ExtrudeGeometry(sh, { depth: 0.44, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.025, bevelSegments: K.hi ? 3 : 1 });
  g.translate(0, 0, -0.22); g.rotateY(Math.PI / 2);        // shape x → машины z, шахалт → x
  g.scale(1, 1, -1); K.flip(g);
  B.add(MT.tank, g, K.mat([-0.8, 0, 0]));
  for (const x of [-0.95, -0.65]) B.add(MT.steel, K.box(0.03, 0.006, 1.3), K.mat([x, 0.183, 0]));
  B.add(MT.black, K.tube([[-0.8, 0.43, 0.45], [-1.1, 0.5, 0.65], [-1.42, 0.7, 0.83], [-1.48, 0.76, 0.86]], 0.025, 30, 12));
  B.add(MT.chrome, K.cyl(0.035, 0.035, 0.02, 20).rotateX(Math.PI / 2), K.mat([-1.48, 0.76, 0.865]));
  B.bake(grp);
}

// Радиатор: хөндлөн урсгалтай гол хэсэг (хавтан ба хоолой), хажуугийн сав, таг, хоолой, сэнсний хамгаалалт
function buildRadiator(K, MT, grp) {
  const B = new K.Bag(), x = 1.9, y0 = 0.4, y1 = 0.76, ym = (y0 + y1) / 2, hz = 0.33;
  const fins = [], nf = K.hi ? 84 : 46;
  for (let i = 0; i < nf; i++) fins.push(K.prep(K.box(0.034, y1 - y0, 0.0011).translate(x, ym, -hz + 2 * hz * (i + 0.5) / nf)));
  for (let i = 0; i < 18; i++) fins.push(K.prep(K.box(0.03, 0.004, 2 * hz).translate(x, y0 + (y1 - y0) * (i + 0.5) / 18, 0)));
  B.add(MT.alu, K.merge(fins));
  for (const s of [-1, 1]) B.add(MT.black, K.rbox(0.05, y1 - y0 + 0.06, 0.05, 0.012), K.mat([x, ym, s * (hz + 0.025)]));
  B.add(MT.black, K.rbox(0.045, 0.014, 2 * hz + 0.1, 0.005), K.mat([x, y1 + 0.02, 0]));
  B.add(MT.black, K.rbox(0.045, 0.014, 2 * hz + 0.1, 0.005), K.mat([x, y0 - 0.02, 0]));
  B.add(MT.chrome, K.cyl(0.022, 0.022, 0.02, 20), K.mat([x, y1 + 0.06, -hz - 0.025]));
  B.add(MT.black, K.cyl(0.018, 0.018, 0.04, 16), K.mat([x, y1 + 0.04, -hz - 0.025]));
  // сэнсний хамгаалалт (дугуй цагираг + хавтан)
  B.add(MT.black, K.lathe([[0.18, 0], [0.18, 0.07], [0.2, 0.1], [0.3, 0.12], [0.3, 0.125], [0.195, 0.105], [0.172, 0.072], [0.172, 0]], 40).rotateZ(-Math.PI / 2), K.mat([x - 0.145, ENG0[1] + 0.205, 0]));
  // дээд ба доод хоолой
  B.add(MT.black, K.tube([[x - 0.02, y1 - 0.02, -hz - 0.03], [x - 0.15, y1, -0.25], [1.64, ENG0[1] + 0.3, -0.06], [1.6, ENG0[1] + 0.3, 0]], 0.02, 40, 12));
  B.add(MT.black, K.tube([[x - 0.02, y0 + 0.02, hz + 0.03], [x - 0.16, y0, 0.26], [1.68, ENG0[1] + 0.06, 0.1], [1.64, ENG0[1] + 0.14, 0.03]], 0.02, 40, 12));
  B.bake(grp);
}

// Агаар шүүгч: улаан атираат шүүлтүүр, резин таг, хайлш хоолой → дроссель
function buildAirFilter(K, MT, grp) {
  const B = new K.Bag(), T = K.T, c = [1.74, 0.7, -0.47], n = K.hi ? 56 : 32;
  const star = []; for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * TAU, r = i % 2 ? 0.071 : 0.079; star.push([r * Math.cos(a), r * Math.sin(a)]); }
  const g = new T.ExtrudeGeometry(K.shape(star), { depth: 0.13, bevelEnabled: false }).translate(0, 0, -0.065);
  B.add(MT.filter, g, K.mat(c, [0, Math.PI / 2, 0]));
  for (const dx of [-0.072, 0.072]) B.add(MT.black, K.cyl(0.084, 0.084, 0.016, 32).rotateZ(Math.PI / 2), K.mat([c[0] + dx, c[1], c[2]]));
  B.add(MT.black, K.lathe([[0.001, 0], [0.03, 0], [0.034, 0.008], [0.001, 0.01]], 20).rotateZ(-Math.PI / 2), K.mat([c[0] + 0.08, c[1], c[2]]));
  B.add(MT.alu, K.tube([[c[0] - 0.08, c[1], c[2]], [1.62, 0.74, -0.42], [1.58, 0.78, -0.3], [1.56, 0.78, -0.22]], 0.038, 40, 16));
  B.add(MT.black, K.cyl(0.044, 0.044, 0.04, 20).rotateZ(Math.PI / 2), K.mat([c[0] - 0.1, c[1], c[2]]));
  B.bake(grp);
}

// Аккумлятор: их бие, таг, туйлууд, кабель, тавиур
function buildBattery(K, MT, grp) {
  const B = new K.Bag(), c = [1.09, 0.6, -0.56];
  B.add(MT.bat, K.rbox(0.24, 0.17, 0.17, 0.012), K.mat(c));
  B.add(MT.batTop, K.rbox(0.245, 0.025, 0.175, 0.008), K.mat([c[0], c[1] + 0.095, c[2]]));
  B.add(MT.red, K.cyl(0.012, 0.014, 0.025, 14), K.mat([c[0] + 0.08, c[1] + 0.12, c[2] - 0.05]));
  B.add(MT.black, K.cyl(0.012, 0.014, 0.025, 14), K.mat([c[0] - 0.08, c[1] + 0.12, c[2] - 0.05]));
  B.add(MT.frame, K.rbox(0.27, 0.015, 0.2, 0.004), K.mat([c[0], c[1] - 0.092, c[2]]));
  B.add(MT.red, K.tube([[c[0] + 0.08, c[1] + 0.13, c[2] + 0.05], [c[0] + 0.12, c[1] + 0.15, c[2] + 0.16], [1.22, 0.5, -0.3], [1.2, 0.36, -0.2]], 0.009, 30, 8));
  B.add(MT.black, K.tube([[c[0] - 0.08, c[1] + 0.13, c[2] + 0.05], [c[0] - 0.12, c[1] + 0.12, c[2] + 0.1], [0.98, 0.62, -0.5], [0.97, 0.5, -0.5]], 0.009, 30, 8));
  B.bake(grp);
}

// Их биеийн хэсгүүдийн нэмэлт деталь: гэрэл, сараалж, бампер, дугаар, толь, бариул
function buildBodyPieces(K, MT, BG) {
  const T = K.T, groups = {};
  for (const name of BODY_PIECES) {
    const g = new T.Group(), d = BG.geo[name]; if (!d) continue;
    const m1 = new T.Mesh(d.paint, MT.ghost); g.add(m1);
    if (d.glass) g.add(new T.Mesh(d.glass, MT.glass));
    if (BG.lines[name]) g.add(new T.LineSegments(BG.lines[name], MT.line));
    if (BG.glassLines[name]) g.add(new T.LineSegments(BG.glassLines[name], MT.lineG));
    groups[name] = g;
  }
  const body = groups.body, B = new K.Bag();
  for (const cg of BG.caps) B.add(MT.ghost, cg);
  B.bake(body);
  const D = new K.Bag();
  // фар: хромон тусгагч, линз, гэрлийн чийдэн; арын гэрэл: улаан линз
  for (const s of [-1, 1]) {
    const hm = K.mat([2.175, 0.655, s * 0.6], [0, s * 0.42, -0.1]);
    D.add(MT.chrome, K.rbox(0.1, 0.1, 0.3, 0.045, 3), hm.clone().multiply(K.mat([-0.008, 0, 0], [0, 0, 0], [1, 0.9, 0.92])));
    D.add(MT.lens, K.rbox(0.11, 0.11, 0.32, 0.05, 3), hm.clone());
    D.add(MT.lens, K.sph(0.028, 14, 10), hm.clone().multiply(K.mat([0.03, 0, s * 0.06])));
    D.add(MT.tail, K.rbox(0.07, 0.12, 0.34, 0.04, 3), K.mat([-2.2, 0.83, s * 0.6], [0, -s * 0.5, 0]));
    D.add(MT.trim, K.rbox(0.06, 0.05, 0.16, 0.02), K.mat([2.24, 0.44, s * 0.6], [0, s * 0.4, 0]));
  }
  // сараалж, дугаарын хавтан, доод агаар оролт
  D.add(MT.trim, K.rbox(0.03, 0.11, 0.66, 0.02), K.mat([2.29, 0.6, 0], [0, 0, -0.12]));
  for (let i = 0; i < 4; i++) D.add(MT.chrome, K.box(0.006, 0.006, 0.62), K.mat([2.305, 0.565 + i * 0.024, 0], [0, 0, -0.12]));
  D.add(MT.plate, K.rbox(0.008, 0.11, 0.48, 0.006), K.mat([2.31, 0.42, 0]));
  D.add(MT.trim, K.rbox(0.03, 0.06, 1.0, 0.02), K.mat([2.285, 0.31, 0]));
  D.add(MT.plate, K.rbox(0.008, 0.11, 0.48, 0.006), K.mat([-2.31, 0.58, 0]));
  D.add(MT.trim, K.rbox(0.03, 0.05, 1.3, 0.02), K.mat([-2.29, 0.4, 0]));
  D.bake(body);
  // толь — урд хаалганд, бариул — бүх хаалганд
  for (const [name, x0, s] of [["doorFL", 0.0, -1], ["doorFR", 0.0, 1], ["doorRL", -0.86, -1], ["doorRR", -0.86, 1]]) {
    const g = groups[name]; if (!g) continue; const H = new K.Bag(), Wz = BP.W(x0 + 0.1) + 0.004;
    H.add(MT.chrome, K.rbox(0.12, 0.022, 0.03, 0.01), K.mat([x0 + 0.05, 0.9, s * Wz]));
    if (name === "doorFL" || name === "doorFR") {
      H.add(MT.trim, K.rbox(0.05, 0.06, 0.12, 0.015), K.mat([0.72, 0.99, s * 0.84]));
      H.add(MT.ghost, K.rbox(0.12, 0.11, 0.17, 0.04, 3), K.mat([0.68, 1.04, s * 0.93], [0, s * 0.15, 0]));
      H.add(MT.chrome, K.rbox(0.005, 0.09, 0.14, 0.03, 2), K.mat([0.625, 1.04, s * 0.935], [0, s * 0.15, 0]));
    }
    H.bake(g);
  }
  return groups;
}

/* ======================= ремень: дугуйнуудын гадна бүрхүүл (шүргэгч + нум) ======================= */
// circles: [[u, v, r], …] — (u, v) хавтгайд цагийн зүүний эсрэг дарааллаар. → {pts: [[u, v, nu, nv]], len}
function beltPath(circles, step = 0.004) {
  const n = circles.length, tang = [];
  for (let i = 0; i < n; i++) {
    const A = circles[i], B = circles[(i + 1) % n], du = B[0] - A[0], dv = B[1] - A[1], Ld = Math.hypot(du, dv);
    const th = Math.atan2(dv, du) - Math.acos(clamp((A[2] - B[2]) / Ld, -1, 1));
    tang.push(th);
  }
  const pts = [];
  for (let i = 0; i < n; i++) {
    const C = circles[i], a0 = tang[(i - 1 + n) % n]; let a1 = tang[i]; while (a1 < a0) a1 += TAU; while (a1 - a0 > TAU) a1 -= TAU;
    const na = Math.max(2, Math.ceil((a1 - a0) * C[2] / step));
    for (let k = 0; k <= na; k++) { const a = a0 + (a1 - a0) * k / na; pts.push([C[0] + C[2] * Math.cos(a), C[1] + C[2] * Math.sin(a), Math.cos(a), Math.sin(a)]); }
    const N = circles[(i + 1) % n], b = tang[i], p0 = [C[0] + C[2] * Math.cos(b), C[1] + C[2] * Math.sin(b)], p1 = [N[0] + N[2] * Math.cos(b), N[1] + N[2] * Math.sin(b)], ns = Math.max(1, Math.ceil(Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) / (step * 3)));
    for (let k = 1; k < ns; k++) { const t = k / ns; pts.push([lerp(p0[0], p1[0], t), lerp(p0[1], p1[1], t), Math.cos(b), Math.sin(b)]); }
  }
  let len = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; len += Math.hypot(b[0] - a[0], b[1] - a[1]); }
  return { pts, len };
}
// ремений туузан геометр: x хавтгайд (u → z, v → y), өргөн w, зузаан th; uv.x = зам дагуух байрлал (0…1)
function beltGeo(T, path, x, w, th) {
  const P = [], N = [], U = [], I = [], pts = path.pts, n = pts.length; let s = 0; const S = [0];
  for (let i = 1; i <= n; i++) { const a = pts[i - 1], b = pts[i % n]; s += Math.hypot(b[0] - a[0], b[1] - a[1]); S.push(s); }
  const strip = (fn, nrm) => { const base = P.length / 3; for (let i = 0; i <= n; i++) { const p = pts[i % n], [A, B] = fn(p); P.push(...A, ...B); const nn = nrm(p); N.push(...nn, ...nn); U.push(S[i] / s, 0, S[i] / s, 1); } for (let i = 0; i < n; i++) { const a = base + i * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } };
  const o = (p, d) => [p[0] + p[2] * d, p[1] + p[3] * d];
  strip((p) => { const q = o(p, th); return [[x + w / 2, q[1], q[0]], [x - w / 2, q[1], q[0]]]; }, (p) => [0, p[3], p[2]]);
  strip((p) => [[x - w / 2, p[1], p[0]], [x + w / 2, p[1], p[0]]], (p) => [0, -p[3], -p[2]]);
  strip((p) => { const q = o(p, th); return [[x + w / 2, p[1], p[0]], [x + w / 2, q[1], q[0]]]; }, () => [1, 0, 0]);
  strip((p) => { const q = o(p, th); return [[x - w / 2, q[1], q[0]], [x - w / 2, p[1], p[0]]]; }, () => [-1, 0, 0]);
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(N, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(U, 2)); g.setIndex(I);
  return { g, len: s };
}
function stripeTex(T, light = "#5a5f64", dark = "#1d2023") {
  const c = document.createElement("canvas"); c.width = 32; c.height = 4; const x = c.getContext("2d");
  x.fillStyle = dark; x.fillRect(0, 0, 32, 4); x.fillStyle = light; x.fillRect(0, 0, 12, 4);
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.magFilter = T.LinearFilter; return t;
}

/* ======================= 4 цилиндрт шугаман DOHC хөдөлгүүр (локал: x — тахир голын тэнхлэг, урагш; y — дээш; z — гаргах тал) ======================= */
const EG = { CX: [0.144, 0.048, -0.048, -0.144], MJ: [0.192, 0.096, 0, -0.096, -0.192], deck: 0.222, seatY: 0.228, tilt: 20 * D2R, rb: 0.016, vlen: 0.1, xTB: 0.245, xAB: 0.29 };
EG.camY = EG.seatY + (EG.vlen + 0.012 + EG.rb) * Math.cos(EG.tilt); EG.camZ = 0.016 + (EG.vlen + 0.012 + EG.rb) * Math.sin(EG.tilt);
// Камын профайл: оргил чиглэл α (°), тэнхлэгийн хөндлөн огтлол (shape: x → y, y → z)
function camShape(K, alphaDeg, dur, Lm, n = 96) {
  const pts = [];
  for (let i = 0; i < n; i++) { const th = -180 + 360 * i / n, t = 0.5 + 2 * th / dur, L = t > 0 && t < 1 ? Lm * Math.sin(Math.PI * t) ** 2 : 0, r = EG.rb + L, a = (alphaDeg + th) * D2R; pts.push([r * Math.cos(a), r * Math.sin(a)]); }
  return K.shape(pts);
}
function buildEngine(K, MT, opt = {}) {
  const T = K.T, root = new T.Group(); root.name = "engine";
  const H = { housings: [], hideCut: [], labels: {}, dyn: {} };
  const housing = (mesh) => { H.housings.push(mesh); return mesh; };
  const yUp = (g) => g.rotateX(-Math.PI / 2);   // shape (x, y) → (x, −z), шахалт → y
  const hz = 0.105;
  // --- цутгамал их бие: цилиндрийн хэсэг (4 цооног), картер (хажуу хана + хаалт), тосны тогоо
  {
    const B = new K.Bag();
    const bores = EG.CX.map((cx) => K.circ(cx, 0, 0.043, 40).reverse());
    B.add(MT.block, yUp(K.ext(K.shape(K.rrect(0.44, 0.19, 0.02), bores), 0.177, 0.003)).translate(0, (0.045 + EG.deck) / 2, 0));
    for (const s of [-1, 1]) {
      const wall = K.shape([[0.08, 0.05], [0.106, 0.05], [0.128, -0.015], [0.128, -0.07], [0.112, -0.07], [0.11, -0.02], [0.08, 0.02]].map(([z, y]) => [y, s * z]));
      B.add(MT.block, K.toYZ(new T.ExtrudeGeometry(wall, { depth: 0.44, bevelEnabled: false }).translate(0, 0, -0.22)));
    }
    for (const x of EG.MJ) {
      const bh = K.shape([[-0.07, -0.112], [0.05, -0.1], [0.05, 0.1], [-0.07, 0.112]], [K.circ(0, 0, 0.03, 24)]);
      B.add(MT.block, K.toYZ(new T.ExtrudeGeometry(bh, { depth: 0.016, bevelEnabled: false }).translate(0, 0, -0.008)).translate(x, 0, 0));
    }
    for (const x of [0.214, -0.214]) {
      const ew = K.shape([[-0.07, -0.128], [0.05, -0.106], [0.05, 0.106], [-0.07, 0.128]], [K.circ(0, 0, 0.024, 24)]);
      B.add(MT.block, K.toYZ(new T.ExtrudeGeometry(ew, { depth: 0.012, bevelEnabled: false }).translate(0, 0, -0.006)).translate(x, 0, 0));
    }
    B.bake(root, { pick: "block" }).forEach(housing);
    const P = new K.Bag();
    const pan = []; for (const [z, y] of [[-0.128, -0.07], [-0.112, -0.15], [-0.092, -0.17], [0.092, -0.17], [0.112, -0.15], [0.128, -0.07], [0.123, -0.07], [0.108, -0.147], [0.09, -0.165], [-0.09, -0.165], [-0.108, -0.147], [-0.123, -0.07]]) pan.push([y, z]);
    P.add(MT.pan, K.toYZ(new T.ExtrudeGeometry(K.shape(pan), { depth: 0.43, bevelEnabled: false }).translate(0, 0, -0.215)));
    const endP = K.shape([[-0.07, -0.128], [-0.15, -0.112], [-0.17, -0.092], [-0.17, 0.092], [-0.15, 0.112], [-0.07, 0.128]]);
    for (const x of [0.216, -0.216]) P.add(MT.pan, K.toYZ(new T.ExtrudeGeometry(endP, { depth: 0.005, bevelEnabled: false })).translate(x - 0.0025, 0, 0));
    P.add(MT.pan, K.rbox(0.45, 0.008, 0.27, 0.003), K.mat([0, -0.07, 0]));
    P.add(MT.steel, K.cyl(0.012, 0.012, 0.012, 6), K.mat([-0.12, -0.172, 0]));
    P.bake(root, { pick: "pan" }).forEach(housing);
  }
  // --- цилиндрийн толгой: доод хавтан, камын хөндий, камын малгай; хавхлагын таг (будагтай)
  {
    const B = new K.Bag();
    B.add(MT.head, yUp(K.ext(K.shape(K.rrect(0.45, 2 * hz + 0.01, 0.015)), 0.04, 0.003)).translate(0, EG.deck + 0.02, 0));
    B.add(MT.head, yUp(K.ext(K.shape(K.rrect(0.45, 2 * hz + 0.01, 0.015), [K.rrect(0.41, 2 * hz - 0.03, 0.01).reverse()]), 0.11, 0.003)).translate(0, EG.deck + 0.04 + 0.055, 0));
    for (const x of EG.MJ) for (const s of [-1, 1]) B.add(MT.head, K.rbox(0.018, 0.03, 0.05, 0.004), K.mat([x, EG.camY - 0.004, s * EG.camZ]));
    B.add(MT.head, K.rbox(0.03, 0.06, 0.06, 0.008), K.mat([0.235, 0.3, 0]));
    B.bake(root, { pick: "head" }).forEach(housing);
    const C = new K.Bag(), cy0 = EG.deck + 0.15;
    C.add(MT.cover, K.rbox(0.44, 0.065, 2 * hz, 0.025, 3), K.mat([0, cy0 + 0.03, 0]));
    for (let i = 0; i < 3; i++) C.add(MT.cover, K.rbox(0.36, 0.008, 0.01, 0.003), K.mat([0, cy0 + 0.064, (i - 1) * 0.06 + 0.03]));
    C.add(MT.black, K.cyl(0.024, 0.024, 0.016, 20), K.mat([-0.08, cy0 + 0.068, -0.06]));
    C.bake(root, { pick: "cover" }).forEach(housing);
  }
  // --- сорох коллектор (хар хуванцар): ресивер, 4 салаа, дроссель, түлшний рейк ба форсунк
  {
    const B = new K.Bag(), pz = -0.25, py = 0.19;
    B.add(MT.intake, K.lathe([[0.001, -0.2], [0.035, -0.198], [0.052, -0.18], [0.056, -0.15], [0.056, 0.15], [0.052, 0.18], [0.04, 0.2], [0.001, 0.205]], 28).rotateZ(-Math.PI / 2), K.mat([0, py, pz]));
    for (const cx of EG.CX) B.add(MT.intake, K.tube([[cx, 0.3, -hz - 0.005], [cx, 0.335, -0.15], [cx + 0.004, 0.33, -0.21], [cx, 0.28, -0.265], [cx, 0.22, -0.27], [cx, py + 0.02, pz]], 0.019, 40, 14));
    B.add(MT.intake, K.rbox(0.03, 0.025, 0.012, 0.004), K.mat([0, 0.3, -hz - 0.006]));
    B.add(MT.alu, K.cyl(0.04, 0.04, 0.05, 24).rotateZ(Math.PI / 2), K.mat([0.225, py, pz]));
    B.add(MT.steel, K.cylX(0.008, 0.38, 10, 0).translate(0, 0.345, -0.14));
    for (const cx of EG.CX) B.add(MT.black, rod(K, [cx, 0.345, -0.14], [cx, 0.318, -0.122], 0.007, 10));
    B.bake(root, { pick: "intake" });
  }
  // --- яндангийн коллектор (халалтын өнгөтэй): 4 хоолой → нийлүүлэгч
  {
    const B = new K.Bag(), cz = 0.215;
    EG.CX.forEach((cx, i) => B.add(MT.exhM, K.tube([[cx, 0.29, hz], [cx, 0.285, 0.16], [cx * 0.8, 0.24, 0.21], [cx * 0.4, 0.14, 0.225], [0.01, 0.08, cz]], 0.017, 40, 12)));
    B.add(MT.exhM, K.cyl(0.03, 0.026, 0.06, 20), K.mat([0.01, 0.06, cz]));
    B.add(MT.exhM, K.rbox(0.4, 0.05, 0.01, 0.004), K.mat([0, 0.29, hz + 0.004]));
    B.bake(root, { pick: "exhman" }).forEach((m) => H.hideCut.push(m));
  }
  // --- генератор, ус шахуурга, хэлхээний бэхэлгээ
  {
    const B = new K.Bag(), ac = [0.18, 0.0, 0.17];
    B.add(MT.alu, K.lathe([[0.001, -0.055], [0.05, -0.055], [0.06, -0.04], [0.062, 0.04], [0.055, 0.055], [0.001, 0.056]], 28).rotateZ(-Math.PI / 2), K.mat(ac));
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; B.add(MT.steel, K.box(0.07, 0.004, 0.012).translate(0, 0.061, 0).rotateX(a), K.mat(ac)); }
    B.add(MT.steel, K.cylX(0.008, 0.06, 10, 0.255).translate(0, ac[1], ac[2]));
    B.add(MT.head, K.rbox(0.05, 0.1, 0.12, 0.01), K.mat([0.22, 0.13, 0.0]));
    B.bake(root, { pick: "alt" }).forEach((m) => H.hideCut.push(m));
  }
  // --- нисдэг дугуй (шүдэт титэм)
  {
    const fw = new T.Group(); fw.position.set(-0.25, 0, 0); root.add(fw); H.dyn.fly = fw;
    const B = new K.Bag();
    B.add(MT.steel, K.cylX(0.135, 0.022, 48, 0));
    const teeth = []; for (let i = 0; i < (K.hi ? 96 : 60); i++) { const a = i / (K.hi ? 96 : 60) * TAU; teeth.push(K.prep(K.box(0.018, 0.009, 0.006).applyMatrix4(K.mat([0, Math.cos(a) * 0.139, Math.sin(a) * 0.139], [a, 0, 0])))); }
    B.add(MT.steel, K.merge(teeth));
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; B.add(MT.chrome, K.cylX(0.006, 0.03, 8, 0.004).translate(0, Math.cos(a) * 0.04, Math.sin(a) * 0.04)); }
    B.bake(fw, { pick: "fly" });
  }
  // --- тахир гол (эргэдэг): гол хүзүүвч, холбогчийн хүзүүвч, хацар + эсрэг жин, урд хошуу, хойд фланц, дамар
  {
    const cr = new T.Group(); root.add(cr); H.dyn.crank = cr;
    const B = new K.Bag();
    for (const x of EG.MJ) B.add(MT.crank, K.cylX(0.028, 0.024, 28, x));
    EG.CX.forEach((cx, i) => {
      const th = THROW[i] * D2R;
      const pin = K.cylX(0.024, 0.024, 24, cx); pin.translate(0, EN.r, 0); pin.rotateX(th); B.add(MT.crank, pin);
      const web = [], n = 16;
      for (let k = 0; k <= n; k++) { const a = -Math.PI / 2 + Math.PI * k / n; web.push([EN.r + 0.03 * Math.cos(a), 0.03 * Math.sin(a)]); }
      for (let k = 0; k <= n; k++) { const a = (120 + 120 * k / n) * D2R; web.push([0.066 * Math.cos(a), 0.066 * Math.sin(a)]); }
      for (const dx of [-0.019, 0.019]) { const g = K.toYZ(K.ext(K.shape(web), 0.013, 0.002, 16)); g.rotateX(th); g.translate(cx + dx, 0, 0); B.add(MT.crank, g); }
    });
    B.add(MT.crank, K.cylX(0.02, 0.11, 20, 0.26));
    B.add(MT.crank, K.cylX(0.045, 0.03, 32, -0.225));
    // цагийн дамар (20 шүд) ба туслах дамар (чийгшүүлэгчтэй)
    B.add(MT.pulley, K.lathe([[0.006, -0.012], [0.03, -0.012], [0.03, -0.01], [0.025, -0.009], [0.025, 0.009], [0.03, 0.01], [0.03, 0.012], [0.006, 0.012]], 32).rotateZ(-Math.PI / 2), K.mat([EG.xTB, 0, 0]));
    for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; B.add(MT.pulley, K.box(0.016, 0.003, 0.004).applyMatrix4(K.mat([EG.xTB, Math.cos(a) * 0.0265, Math.sin(a) * 0.0265], [a, 0, 0]))); }
    const ab = [[0.02, -0.013], [0.072, -0.013], [0.072, -0.01], [0.066, -0.006], [0.072, -0.002], [0.066, 0.002], [0.072, 0.006], [0.066, 0.01], [0.072, 0.013], [0.02, 0.013]];
    B.add(MT.pulley, K.lathe(ab, 48).rotateZ(-Math.PI / 2), K.mat([EG.xAB, 0, 0]));
    B.add(MT.rubber || MT.mount, K.cylX(0.064, 0.008, 40, EG.xAB - 0.022));
    B.add(MT.pulley, K.cylX(0.068, 0.012, 40, EG.xAB - 0.033));
    B.add(MT.chrome, K.cylX(0.016, 0.012, 16, EG.xAB + 0.018));
    B.bake(cr, { pick: "crank" });
  }
  // --- газ хуваарилах 2 гол (эргэдэг): камын хэлбэр — хавхлагын фазаас, дамар 40 шүд
  const camG = (intake) => {
    const g = new T.Group(); g.position.set(0, EG.camY, intake ? -EG.camZ : EG.camZ); root.add(g);
    const B = new K.Bag();
    B.add(MT.cam, K.cylX(0.011, 0.44, 16, 0.02));
    for (const x of EG.MJ) B.add(MT.cam, K.cylX(0.0145, 0.016, 20, x));
    EG.CX.forEach((cx, i) => {
      const al = intake ? 160 - (105 + FIRE[i]) / 2 : 200 - (615 + FIRE[i]) / 2, dur = intake ? EN.IVC - EN.IVO : EN.EVC - EN.EVO, Lm = intake ? EN.Li : EN.Le;
      for (const dx of [-0.0175, 0.0175]) B.add(MT.cam, K.toYZ(K.ext(camShape(K, al, dur, Lm, K.hi ? 96 : 56), 0.012, 0.0012, 8)).translate(cx + dx, 0, 0));
    });
    B.add(MT.pulley, K.lathe([[0.012, -0.012], [0.058, -0.012], [0.058, -0.01], [0.052, -0.009], [0.052, 0.009], [0.058, 0.01], [0.058, 0.012], [0.012, 0.012]], 48).rotateZ(-Math.PI / 2), K.mat([EG.xTB, 0, 0]));
    for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; B.add(MT.pulley, K.box(0.016, 0.003, 0.004).applyMatrix4(K.mat([EG.xTB, Math.cos(a) * 0.0535, Math.sin(a) * 0.0535], [a, 0, 0]))); }
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; B.add(MT.pulley, K.cylX(0.012, 0.026, 16, EG.xTB).translate(0, Math.cos(a) * 0.032, Math.sin(a) * 0.032)); }
    B.bake(g, { pick: intake ? "camI" : "camE" });
    return g;
  };
  H.dyn.camI = camG(true); H.dyn.camE = camG(false);
  // --- ремень: цагийн (шүдтэй, x = 0.245) ба туслах (x = 0.29: тахир → генератор → ус шахуурга)
  {
    const tTex = stripeTex(T, "#4b5056", "#17191b"), aTex = stripeTex(T, "#2a2d31", "#1a1c1f");
    const tb = beltPath([[0, 0, 0.0275], [EG.camZ, EG.camY, 0.0545], [-EG.camZ, EG.camY, 0.0545], [-0.082, 0.15, 0.021]]);
    const TB = beltGeo(T, tb, EG.xTB, 0.02, 0.004); tTex.repeat.set(Math.round(TB.len / 0.0095), 1);
    const tm = new T.MeshStandardMaterial({ color: 0xffffff, map: tTex, roughness: 0.78, metalness: 0 }); tm.userData.own = true;
    const tbm = new T.Mesh(TB.g, tm); tbm.userData.pick = "tbelt"; root.add(tbm);
    const ac = beltPath([[0, 0, 0.069], [0.17, 0.0, 0.035], [0, 0.205, 0.055]]);
    const AB = beltGeo(T, ac, EG.xAB, 0.019, 0.005); aTex.repeat.set(Math.round(AB.len / 0.012), 1);
    const am = new T.MeshStandardMaterial({ color: 0xffffff, map: aTex, roughness: 0.85, metalness: 0 }); am.userData.own = true;
    const abm = new T.Mesh(AB.g, am); abm.userData.pick = "abelt"; root.add(abm); H.hideCut.push(abm);
    H.belts = [{ tex: tTex, len: TB.len, r: 0.0275 }, { tex: aTex, len: AB.len, r: 0.069 }];
    // чангалагч дамар
    const B = new K.Bag(); B.add(MT.pulley, K.cylX(0.021, 0.022, 24, EG.xTB).translate(0, 0.15, -0.082)); B.add(MT.steel, K.cylX(0.008, 0.03, 12, EG.xTB - 0.01).translate(0, 0.15, -0.082)); B.bake(root, { pick: "tbelt" });
    // эргэдэг: генераторын дамар, ус шахуургын дамар + сэнс
    const alt = new T.Group(); alt.position.set(EG.xAB, 0.0, 0.17); root.add(alt); H.dyn.alt = alt;
    const A = new K.Bag(); A.add(MT.pulley, K.lathe([[0.006, -0.012], [0.036, -0.012], [0.03, -0.006], [0.036, 0], [0.03, 0.006], [0.036, 0.012], [0.006, 0.012]], 28).rotateZ(-Math.PI / 2)); A.add(MT.steel, K.rbox(0.008, 0.02, 0.004, 0.001), K.mat([0.013, 0.03, 0])); A.bake(alt, { pick: "alt" }).forEach((m) => H.hideCut.push(m));
    const wp = new T.Group(); wp.position.set(EG.xAB, 0.205, 0); root.add(wp); H.dyn.wp = wp;
    const W = new K.Bag();
    W.add(MT.pulley, K.lathe([[0.01, -0.012], [0.056, -0.012], [0.05, -0.006], [0.056, 0], [0.05, 0.006], [0.056, 0.012], [0.01, 0.012]], 40).rotateZ(-Math.PI / 2));
    W.add(MT.alu, K.lathe([[0.001, 0.012], [0.05, 0.012], [0.058, 0.03], [0.058, 0.085], [0.05, 0.1], [0.001, 0.1]], 32).rotateZ(-Math.PI / 2));
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; W.add(MT.alu, K.box(0.06, 0.012, 0.003).translate(0.06, Math.cos(a) * 0.062, Math.sin(a) * 0.062).rotateX(0)); }
    W.bake(wp, { pick: "wp" });
    // сэнс: 7 далбаа (мушгиа), цагираг
    const fan = new T.Group(); fan.position.set(0.12, 0, 0); wp.add(fan);
    const F = new K.Bag();
    for (let i = 0; i < 7; i++) {
      const a = i / 7 * TAU, blade = K.shape([[0.055, -0.024], [0.155, -0.045], [0.162, -0.02], [0.16, 0.035], [0.055, 0.022]]);
      const g = new T.ExtrudeGeometry(blade, { depth: 0.003, bevelEnabled: true, bevelThickness: 0.0015, bevelSize: 0.0015, bevelSegments: 1, curveSegments: 4 });
      g.rotateX(0.42); K.toYZ(g); g.rotateX(a); F.add(MT.fan, g);
    }
    F.add(MT.fan, K.cylX(0.058, 0.03, 28, 0)); F.add(MT.steel, K.cylX(0.02, 0.034, 12, 0));
    F.bake(fan, { pick: "fan" });
  }
  // --- лаа, утас, ороомог, тосны хэмжүүр
  {
    const B = new K.Bag(), C = new K.Bag(), topY = EG.deck + 0.22;
    for (const cx of EG.CX) {
      B.add(MT.steel, K.cyl(0.006, 0.006, 0.02, 12), K.mat([cx, EG.seatY + 0.006, 0]));
      B.add(MT.steel, K.cyl(0.0105, 0.0105, 0.014, 6), K.mat([cx, EG.seatY + 0.028, 0]));
      B.add(MT.plug, K.lathe([[0.001, 0], [0.0075, 0], [0.0068, 0.05], [0.0045, 0.058], [0.0035, 0.066], [0.001, 0.066]], 16), K.mat([cx, EG.seatY + 0.035, 0]));
      C.add(MT.wire, K.lathe([[0.001, 0], [0.012, 0], [0.012, 0.07], [0.016, 0.08], [0.016, 0.105], [0.009, 0.118], [0.001, 0.12]], 18), K.mat([cx, topY - 0.11, 0]));
      C.add(MT.wire, K.tube([[cx, topY + 0.008, 0], [cx, topY + 0.04, 0.0], [cx - 0.04, topY + 0.07, -0.03], [-0.17, topY + 0.07, -0.06], [-0.255, topY + 0.04, -0.06]], 0.0045, 36, 8));
    }
    C.add(MT.coil, K.rbox(0.07, 0.06, 0.09, 0.012), K.mat([-0.27, topY + 0.02, -0.06]));
    C.add(MT.black, K.cyl(0.012, 0.012, 0.03, 12).rotateZ(Math.PI / 2), K.mat([-0.31, topY + 0.02, -0.06]));
    C.add(MT.black, K.tube([[-0.305, topY + 0.02, -0.06], [-0.34, topY, -0.08], [-0.33, topY - 0.06, -0.12]], 0.006, 16, 8));
    C.add(MT.red, K.cyl(0.008, 0.008, 0.02, 10), K.mat([0.12, topY - 0.005, 0.085]));
    B.bake(root, { pick: "plug" }); C.bake(root, { pick: "coil" });
  }
  // --- дотоод хөдөлгөөнт хэсгүүд (InstancedMesh): бүлүүр, цагираг+хуруу, холбогч, хавхлага, пүрш, түлхэгч
  {
    const pP = K.lathe([[0.001, 0.0335], [0.034, 0.0332], [0.0415, 0.0322], [0.0425, 0.031], [0.0425, 0.0285], [0.0397, 0.0283], [0.0397, 0.0262], [0.0425, 0.026], [0.0425, 0.0225], [0.0397, 0.0223], [0.0397, 0.0202], [0.0425, 0.02], [0.0425, 0.0165], [0.0397, 0.0163], [0.0397, 0.0137], [0.0425, 0.0135], [0.0424, -0.02], [0.0418, -0.03], [0.037, -0.03], [0.037, 0.022], [0.001, 0.024]], 40);
    const pR = []; for (const y of [0.0273, 0.0213, 0.015]) pR.push(K.prep(K.lathe([[0.0398, y - 0.001], [0.0428, y - 0.001], [0.0428, y + 0.001], [0.0398, y + 0.001], [0.0398, y - 0.001]], 40)));
    pR.push(K.prep(K.cylX(0.0105, 0.072, 16, 0)));
    const ringG = K.merge(pR);
    const rodParts = [];
    const be = K.toYZ(K.ext(K.shape(K.circ(0, 0, 0.036, 32), [K.circ(0, 0, 0.0245, 28).reverse()]), 0.02, 0.0015, 24));
    const se = K.toYZ(K.ext(K.shape(K.circ(EN.l, 0, 0.0145, 24), [K.circ(EN.l, 0, 0.0105, 20).reverse()]), 0.018, 0.0012, 16));
    const sh = K.toYZ(K.ext(K.shape([[0.03, -0.012], [EN.l - 0.012, -0.0075], [EN.l - 0.012, 0.0075], [0.03, 0.012]]), 0.014, 0.002, 4));
    rodParts.push(K.prep(be), K.prep(se), K.prep(sh));
    for (const s of [-1, 1]) rodParts.push(K.prep(K.cyl(0.0045, 0.0045, 0.05, 10).translate(0, -0.012, s * 0.03)));
    const rodG = K.merge(rodParts);
    const vI = K.lathe([[0.001, -0.0015], [0.0165, -0.0015], [0.017, 0.0], [0.0165, 0.0015], [0.009, 0.004], [0.0045, 0.012], [0.0035, 0.02], [0.0035, EG.vlen - 0.004], [0.0028, EG.vlen - 0.003], [0.0035, EG.vlen - 0.002], [0.0035, EG.vlen], [0.001, EG.vlen]], 24);
    const vE = K.lathe([[0.001, -0.0015], [0.0142, -0.0015], [0.0147, 0.0], [0.0142, 0.0015], [0.008, 0.004], [0.0045, 0.012], [0.0035, 0.02], [0.0035, EG.vlen - 0.004], [0.0028, EG.vlen - 0.003], [0.0035, EG.vlen - 0.002], [0.0035, EG.vlen], [0.001, EG.vlen]], 24);
    const bk = K.merge([K.prep(K.lathe([[0.001, EG.vlen + 0.012], [0.0145, EG.vlen + 0.012], [0.015, EG.vlen + 0.011], [0.015, EG.vlen - 0.01], [0.012, EG.vlen - 0.01], [0.012, EG.vlen], [0.001, EG.vlen]], 24)), K.prep(K.cyl(0.0125, 0.009, 0.004, 20).translate(0, EG.vlen - 0.008, 0))]);
    const spG = K.spring(0.0112, 0.0017, 0.042, 6.5, 90);
    const I = (g, m, n, pick) => { const im = new T.InstancedMesh(g, m, n); im.userData.pick = pick; im.frustumCulled = false; root.add(im); return im; };
    H.inst = { piston: I(pP, MT.piston, 4, "piston"), ring: I(ringG, MT.ring, 4, "piston"), rod: I(rodG, MT.rodS, 4, "rod"), vI: I(vI, MT.valve, 8, "valveI"), vE: I(vE, MT.valve, 8, "valveE"), bucket: I(bk, MT.cam, 16, "valveI"), spring: I(spG, MT.vspring, 16, "vspring") };
  }
  // --- шошгоны зангуу
  const anchor = (k, p) => { const o = new T.Object3D(); o.position.set(p[0], p[1], p[2]); root.add(o); H.labels[k] = o; };
  anchor("crank", [0.0, -0.04, 0.03]); anchor("piston", [-0.048, 0.24, 0.05]); anchor("rod", [0.048, 0.08, 0.02]); anchor("camI", [-0.1, EG.camY + 0.02, -EG.camZ]); anchor("camE", [0.05, EG.camY + 0.02, EG.camZ]);
  anchor("valveI", [EG.CX[0] - 0.0175, EG.seatY + 0.05, -0.04]); anchor("valveE", [EG.CX[1] + 0.0175, EG.seatY + 0.05, 0.04]); anchor("plug", [EG.CX[3], EG.deck + 0.2, 0]); anchor("tbelt", [EG.xTB, 0.2, -0.06]); anchor("fly", [-0.25, 0.12, 0]);
  anchor("intake", [0.0, 0.25, -0.27]); anchor("cover", [0.05, EG.deck + 0.2, 0.08]); anchor("pan", [0.1, -0.17, 0.1]); anchor("fan", [0.42, 0.205 + 0.16, 0]);
  for (let i = 0; i < 4; i++) anchor("cyl" + (i + 1), [EG.CX[i], EG.deck + 0.27, 0]);
  // --- хөдөлгөөн: φ (°) → бүх хэсгийн байрлал
  const m4 = new T.Matrix4(), qq = new T.Quaternion(), pv = new T.Vector3(), sv = new T.Vector3(1, 1, 1), sv2 = new T.Vector3(1, 1, 1), ex = new T.Vector3(1, 0, 0);
  const aI = new T.Vector3(0, Math.cos(EG.tilt), -Math.sin(EG.tilt)), aE = new T.Vector3(0, Math.cos(EG.tilt), Math.sin(EG.tilt));
  const qI = new T.Quaternion().setFromAxisAngle(ex, -EG.tilt), qE = new T.Quaternion().setFromAxisAngle(ex, EG.tilt);
  H.update = (phi, showInner = true) => {
    const D = H.dyn, a = phi * D2R;
    D.crank.rotation.x = a; D.fly.rotation.x = a; D.camI.rotation.x = a / 2; D.camE.rotation.x = a / 2;
    D.wp.rotation.x = a * 0.069 / 0.055; D.alt.rotation.x = a * 0.069 / 0.035;
    for (const b of H.belts) { b.tex.offset.x = -((a * b.r) / b.len * b.tex.repeat.x) % 1; }
    const IM = H.inst; for (const k in IM) IM[k].visible = showInner; if (!showInner) return;
    for (let i = 0; i < 4; i++) {
      const th = (phi + THROW[i]) * D2R, s = Math.sin(th), c = Math.cos(th), yp = EN.r * c + Math.sqrt(EN.l * EN.l - EN.r * EN.r * s * s), cx = EG.CX[i];
      m4.makeTranslation(cx, yp, 0); IM.piston.setMatrixAt(i, m4); IM.ring.setMatrixAt(i, m4);
      qq.setFromAxisAngle(ex, Math.atan2(-EN.r * s, yp - EN.r * c)); m4.compose(pv.set(cx, EN.r * c, EN.r * s), qq, sv); IM.rod.setMatrixAt(i, m4);
      const psi = wrap720(phi - FIRE[i]), li = liftI(psi), le = liftE(psi);
      for (let j = 0; j < 2; j++) {
        const x = cx + (j ? 0.0175 : -0.0175), n = i * 2 + j;
        pv.set(x, EG.seatY, -0.016).addScaledVector(aI, -li); m4.compose(pv, qI, sv); IM.vI.setMatrixAt(n, m4); IM.bucket.setMatrixAt(n, m4);
        pv.set(x, EG.seatY, -0.016).addScaledVector(aI, 0.05); m4.compose(pv, qI, sv2.set(1, (0.042 - li) / 0.042, 1)); IM.spring.setMatrixAt(n, m4);
        pv.set(x, EG.seatY, 0.016).addScaledVector(aE, -le); m4.compose(pv, qE, sv); IM.vE.setMatrixAt(n, m4); IM.bucket.setMatrixAt(8 + n, m4);
        pv.set(x, EG.seatY, 0.016).addScaledVector(aE, 0.05); m4.compose(pv, qE, sv2.set(1, (0.042 - le) / 0.042, 1)); IM.spring.setMatrixAt(8 + n, m4);
      }
    }
    for (const k in IM) IM[k].instanceMatrix.needsUpdate = true;
  };
  H.root = root; H.update(0, true);
  return H;
}

/* ======================= нэг цилиндрийн том зүсэлт (локал: z — тахир голын тэнхлэг, камер руу; зүсэлт z = 0, z < 0 хэсэг үлдэнэ) ======================= */
const CY = { deck: 0.222, roof: 0.234, tilt: 20 * D2R, scale: 3, pos: [30, 0.63, 0] };
CY.sI = [-0.02, 0.2267, 0]; CY.sE = [0.02, 0.2267, 0];
CY.aI = [-Math.sin(CY.tilt), Math.cos(CY.tilt), 0]; CY.aE = [Math.sin(CY.tilt), Math.cos(CY.tilt), 0];
CY.cI = [CY.sI[0] + CY.aI[0] * 0.128, CY.sI[1] + CY.aI[1] * 0.128, 0]; CY.cE = [CY.sE[0] + CY.aE[0] * 0.128, CY.sE[1] + CY.aE[1] * 0.128, 0];
CY.inPath = [[-0.215, 0.35, 0], [-0.15, 0.326, 0], [-0.09, 0.304, 0], [-0.058, 0.287, 0], [-0.038, 0.266, 0], [-0.026, 0.248, 0], [-0.02, 0.236, 0]];
CY.exPath = [[0.02, 0.236, 0], [0.026, 0.248, 0], [0.04, 0.266, 0], [0.062, 0.284, 0], [0.095, 0.292, 0], [0.15, 0.275, 0], [0.2, 0.235, 0], [0.225, 0.2, 0]];
function glowTex(T, inner = "rgba(255,255,255,1)", mid = "rgba(140,200,255,0.55)") {
  const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d"), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, inner); g.addColorStop(0.25, mid); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
}
function buildCylinder(K, MT, V) {
  const T = K.T, root = new T.Group(); root.name = "cyl";
  const S = { housings: [], labels: {}, dyn: {}, own: [] };
  const housing = (m) => { S.housings.push(m); return m; };
  const yUp = (g) => g.rotateX(-Math.PI / 2);
  // --- блок: цооног + хөргөлтийн хоёр суваг
  {
    const jL = [...K.circ(0, 0, 0.062, 16, 125 * D2R, 235 * D2R), ...K.circ(0, 0, 0.052, 16, 235 * D2R, 125 * D2R)];
    const jR = [...K.circ(0, 0, 0.062, 16, -55 * D2R, 55 * D2R), ...K.circ(0, 0, 0.052, 16, 55 * D2R, -55 * D2R)];
    const B = new K.Bag();
    B.add(MT.block, yUp(K.ext(K.shape(K.rrect(0.16, 0.15, 0.012), [K.circ(0, 0, 0.043, 48), jL, jR]), 0.172, 0.002)).translate(0, (0.05 + CY.deck) / 2, 0));
    for (const s of [-1, 1]) B.add(MT.block, new T.ExtrudeGeometry(K.shape([[-0.06, 0.05], [-0.08, 0.05], [-0.106, -0.01], [-0.106, -0.075], [-0.094, -0.075], [-0.094, -0.014], [-0.066, 0.03]].map(([x, y]) => [s * x, y])), { depth: 0.14, bevelEnabled: false }).translate(0, 0, -0.07));
    B.add(MT.block, new T.ExtrudeGeometry(K.shape([[-0.106, -0.075], [0.106, -0.075], [0.106, -0.01], [0.08, 0.05], [-0.08, 0.05], [-0.106, -0.01]], [K.circ(0, 0, 0.034, 28)]), { depth: 0.012, bevelEnabled: false }).translate(0, 0, -0.072));
    B.bake(root, { pick: "c_block" }).forEach(housing);
    const W = new K.Bag(); for (const j of [jL, jR]) W.add(MT.coolant, yUp(K.ext(K.shape(j), 0.15, 0)).translate(0, 0.14, 0)); W.bake(root, { pick: "c_cool" }).forEach(housing);
    const P = new K.Bag();
    const pan = [[-0.106, -0.075], [-0.1, -0.15], [-0.08, -0.17], [0.08, -0.17], [0.1, -0.15], [0.106, -0.075], [0.102, -0.075], [0.096, -0.147], [0.078, -0.166], [-0.078, -0.166], [-0.096, -0.147], [-0.102, -0.075]];
    P.add(MT.pan, new T.ExtrudeGeometry(K.shape(pan), { depth: 0.144, bevelEnabled: false }).translate(0, 0, -0.072));
    P.add(MT.pan, new T.ExtrudeGeometry(K.shape([[-0.106, -0.075], [-0.1, -0.15], [-0.08, -0.17], [0.08, -0.17], [0.1, -0.15], [0.106, -0.075]]), { depth: 0.005, bevelEnabled: false }).translate(0, 0, -0.077));
    P.bake(root, { pick: "c_pan" }).forEach(housing);
    const O = new K.Bag(); O.add(MT.oil, K.box(0.19, 0.028, 0.136), K.mat([0, -0.151, 0])); O.bake(root, { pick: "c_pan" }).forEach(housing);
  }
  // --- толгой, хавхлагын таг, суваг (сорох — зүүн, гаргах — баруун), коллекторууд
  {
    const B = new K.Bag();
    B.add(MT.head, yUp(K.ext(K.shape(K.rrect(0.19, 0.15, 0.012)), 0.113, 0.002)).translate(0, CY.deck + 0.0565, 0));
    B.bake(root, { pick: "c_head" }).forEach(housing);
    const C = new K.Bag(); C.add(MT.cover, yUp(K.ext(K.shape(K.rrect(0.18, 0.14, 0.03)), 0.062, 0.006)).translate(0, 0.335 + 0.034, 0)); C.bake(root, { pick: "c_cover" }).forEach(housing);
    const Pt = new K.Bag();
    Pt.add(MT.port, K.tube(CY.inPath.slice(2), 0.0135, 40, 16)); Pt.add(MT.port, K.tube(CY.exPath.slice(0, 5), 0.012, 40, 16));
    Pt.bake(root, { pick: "c_port" }).forEach(housing);
    const R = new K.Bag();
    R.add(MT.intakeC, K.tube(CY.inPath.slice(0, 3), 0.0155, 24, 16)); R.bake(root, { pick: "c_intake" }).forEach(housing);
    const E = new K.Bag();
    E.add(MT.exhC, K.tube(CY.exPath.slice(4), 0.0145, 30, 16)); E.bake(root, { pick: "c_exh" }).forEach(housing);
    // форсунк
    const F = new K.Bag(); F.add(MT.steel, rod(K, [-0.135, 0.37, -0.004], [-0.1, 0.318, -0.004], 0.0055, 12)); F.add(MT.black, rod(K, [-0.15, 0.392, -0.004], [-0.133, 0.367, -0.004], 0.009, 12)); F.bake(root, { pick: "c_inj" });
  }
  // --- хавхлага, пүрш, түлхэгч, кам (зүсэлтэнд бүтэн)
  const vg = (rad) => K.lathe([[0.001, -0.0015], [rad, -0.0015], [rad + 0.0005, 0.0], [rad, 0.0015], [rad * 0.55, 0.004], [0.0045, 0.012], [0.0035, 0.02], [0.0035, 0.097], [0.0028, 0.098], [0.0035, 0.099], [0.0035, 0.1], [0.001, 0.1]], 28);
  const mkValve = (seat, axis, rad, intake) => {
    const g = new T.Group(), sp = new T.Group(); root.add(g, sp);
    const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), K.v3(axis));
    g.quaternion.copy(q); sp.quaternion.copy(q);
    const B = new K.Bag(); B.add(MT.valve, vg(rad)); B.add(MT.cam, K.lathe([[0.001, 0.112], [0.0145, 0.112], [0.015, 0.111], [0.015, 0.09], [0.012, 0.09], [0.012, 0.1], [0.001, 0.1]], 24)); B.add(MT.cam, K.cyl(0.0125, 0.009, 0.004, 20).translate(0, 0.092, 0)); B.bake(g, { pick: intake ? "c_vI" : "c_vE" });
    const Sp = new K.Bag(); Sp.add(MT.vspring, K.spring(0.0112, 0.0017, 0.042, 6.5, 90)); Sp.bake(sp, { pick: "c_vsp" });
    // хавхлагын суурь цагираг
    const R = new K.Bag(); R.add(MT.steel, K.lathe([[rad - 0.002, -0.003], [rad + 0.003, -0.003], [rad + 0.003, 0.002], [rad - 0.001, 0.002]], 28), new T.Matrix4().compose(K.v3(seat), q, new T.Vector3(1, 1, 1))); R.bake(root);
    return { g, sp, seat: K.v3(seat), axis: K.v3(axis) };
  };
  S.dyn.vI = mkValve(CY.sI, CY.aI, 0.0165, true); S.dyn.vE = mkValve(CY.sE, CY.aE, 0.0142, false);
  const mkCam = (c, alpha, dur, Lm, pick) => {
    const g = new T.Group(); g.position.set(c[0], c[1], c[2]); root.add(g);
    const B = new K.Bag(); B.add(MT.cam, K.ext(camShape(K, alpha, dur, Lm, K.hi ? 128 : 64), 0.016, 0.0015, 8)); B.add(MT.cam, K.cylZ(0.011, 0.07, 16).translate(0, 0, -0.025));
    B.bake(g, { pick });
    const Cp = new K.Bag(); Cp.add(MT.head, K.rbox(0.036, 0.034, 0.012, 0.004), K.mat([c[0], c[1], -0.045])); Cp.bake(root, { pick }); return g;
  };
  S.dyn.camI = mkCam(CY.cI, -17.5, EN.IVC - EN.IVO, EN.Li, "c_camI"); S.dyn.camE = mkCam(CY.cE, 197.5, EN.EVC - EN.EVO, EN.Le, "c_camE");
  // --- лаа (бүтэн): электрод, утас, зургаан талт, керамик, утасны таг
  {
    const B = new K.Bag(), y0 = CY.roof - 0.002;
    B.add(MT.steel, K.cyl(0.0012, 0.0012, 0.006, 6), K.mat([0, y0 - 0.001, 0]));
    B.add(MT.steel, K.box(0.006, 0.0014, 0.002), K.mat([0.0018, y0 - 0.004, 0]));
    B.add(MT.steel, K.cyl(0.0065, 0.0065, 0.02, 16), K.mat([0, y0 + 0.012, 0]));
    B.add(MT.steel, K.cyl(0.0105, 0.0105, 0.012, 6), K.mat([0, y0 + 0.03, 0]));
    B.add(MT.plug, K.lathe([[0.001, 0], [0.0078, 0], [0.007, 0.055], [0.0048, 0.064], [0.0038, 0.075], [0.001, 0.075]], 20), K.mat([0, y0 + 0.036, 0]));
    B.add(MT.wire, K.lathe([[0.001, 0], [0.0125, 0], [0.0125, 0.06], [0.016, 0.07], [0.016, 0.1], [0.009, 0.112], [0.001, 0.114]], 20), K.mat([0, y0 + 0.09, 0]));
    B.add(MT.wire, K.tube([[0, y0 + 0.2, 0], [0.0, y0 + 0.24, 0], [0.04, y0 + 0.27, 0], [0.12, y0 + 0.27, 0]], 0.005, 24, 8));
    B.bake(root, { pick: "c_plug" });
  }
  // --- бүлүүр, цагираг, хуруу, холбогч, тахир (бүтэн)
  {
    const pis = new T.Group(); root.add(pis); S.dyn.pis = pis;
    const B = new K.Bag();
    B.add(MT.piston, K.lathe([[0.001, 0.0335], [0.034, 0.0332], [0.0415, 0.0322], [0.0425, 0.031], [0.0425, 0.0285], [0.0397, 0.0283], [0.0397, 0.0262], [0.0425, 0.026], [0.0425, 0.0225], [0.0397, 0.0223], [0.0397, 0.0202], [0.0425, 0.02], [0.0425, 0.0165], [0.0397, 0.0163], [0.0397, 0.0137], [0.0425, 0.0135], [0.0424, -0.02], [0.0418, -0.03], [0.037, -0.03], [0.037, 0.022], [0.001, 0.024]], 48));
    for (const y of [0.0273, 0.0213]) B.add(MT.ring, K.lathe([[0.0398, y - 0.001], [0.0428, y - 0.001], [0.0428, y + 0.001], [0.0398, y + 0.001], [0.0398, y - 0.001]], 48));
    B.add(MT.ring, K.lathe([[0.0398, 0.0138], [0.0428, 0.0138], [0.0428, 0.016], [0.0398, 0.016], [0.0398, 0.0138]], 48));
    B.add(MT.steel, K.cylZ(0.0105, 0.07, 20));
    B.bake(pis, { pick: "c_piston" });
    const rodG = new T.Group(); root.add(rodG); S.dyn.rod = rodG;
    const R = new K.Bag();
    R.add(MT.rodS, K.ext(K.shape(K.circ(0, 0, 0.036, 36), [K.circ(0, 0, 0.0245, 32)]), 0.02, 0.0015, 24));
    R.add(MT.rodS, K.ext(K.shape(K.circ(0, EN.l, 0.0145, 28), [K.circ(0, EN.l, 0.0105, 24)]), 0.018, 0.0012, 16));
    R.add(MT.rodS, K.ext(K.shape([[-0.012, 0.03], [0.012, 0.03], [0.0075, EN.l - 0.012], [-0.0075, EN.l - 0.012]]), 0.014, 0.002, 4));
    for (const s of [-1, 1]) R.add(MT.steel, K.cyl(0.0045, 0.0045, 0.05, 10), K.mat([s * 0.03, -0.012, 0]));
    R.add(MT.copper, K.ext(K.shape(K.circ(0, 0, 0.0245, 32), [K.circ(0, 0, 0.0238, 32)]), 0.019, 0, 24));
    R.bake(rodG, { pick: "c_rod" });
    const cr = new T.Group(); root.add(cr); S.dyn.crank = cr;
    const C = new K.Bag(), web = [];
    for (let k = 0; k <= 16; k++) { const a = Math.PI * k / 16; web.push([0.03 * Math.cos(a), EN.r + 0.03 * Math.sin(a)]); }
    for (let k = 0; k <= 16; k++) { const a = (210 + 120 * k / 16) * D2R; web.push([0.066 * Math.cos(a), 0.066 * Math.sin(a)]); }
    for (const z of [-0.019, 0.019]) C.add(MT.crank, K.ext(K.shape(web), 0.013, 0.002, 16), K.mat([0, 0, z]));
    C.add(MT.crank, K.cylZ(0.024, 0.026, 24), K.mat([0, EN.r, 0]));
    C.add(MT.crank, K.cylZ(0.028, 0.06, 28), K.mat([0, 0, -0.05]));
    C.add(MT.crank, K.cylZ(0.028, 0.02, 28), K.mat([0, 0, 0.03]));
    C.bake(cr, { pick: "c_crank" });
  }
  // --- хий: багана (хагас цилиндр + урд нүүр), шаталтын камерын бөмбөгөр, дөлийн бөмбөрцөг, оч
  {
    const R = 0.0428;
    const col = K.merge([K.prep(new T.CylinderGeometry(R, R, 1, K.q(40), 1, true, Math.PI / 2, Math.PI).translate(0, 0.5, 0)), K.prep(new T.PlaneGeometry(2 * R, 1).translate(0, 0.5, -0.0003))]);
    const dome = K.merge([K.prep(new T.CylinderGeometry(0.016, R, CY.roof - CY.deck, K.q(40), 1, true, Math.PI / 2, Math.PI).translate(0, (CY.roof - CY.deck) / 2, 0)), K.prep(new T.ShapeGeometry(K.shape([[-R, 0], [R, 0], [0.016, CY.roof - CY.deck], [-0.016, CY.roof - CY.deck]])).translate(0, 0, -0.0003))]);
    S.gasMat = V.M.gas("#36d6b0", 0.25); S.gasMat.depthWrite = false; S.gasMat.side = T.DoubleSide;
    S.gas = new T.Mesh(col, S.gasMat); S.gas.userData.pick = "c_gas"; S.gas.renderOrder = 2; root.add(S.gas);
    S.dome = new T.Mesh(dome, S.gasMat); S.dome.position.y = CY.deck; S.dome.renderOrder = 2; root.add(S.dome);
    S.flameMat = V.M.gas("#ffb347", 0.6); S.flameMat.depthWrite = false; S.flameMat.blending = T.AdditiveBlending; S.flameMat.side = T.DoubleSide;
    S.flame = new T.Mesh(new T.SphereGeometry(1, K.q(28), K.q(14), Math.PI, Math.PI, Math.PI / 2, Math.PI / 2), S.flameMat); S.flame.position.set(0, CY.roof - 0.004, 0); S.flame.renderOrder = 3; root.add(S.flame);
    const gt = glowTex(T); S.own.push(gt);
    const sm = new T.SpriteMaterial({ map: gt, color: 0xcfe6ff, transparent: true, blending: T.AdditiveBlending, depthWrite: false, depthTest: false }); S.own.push(sm);
    S.spark = new T.Sprite(sm); S.spark.position.set(0.001, CY.roof - 0.006, 0.002); S.spark.renderOrder = 5; S.spark.userData.noPick = true; root.add(S.spark);
    S.sparkCore = new T.Mesh(K.sph(0.0028, 10, 8), V.M.emissive("#e8f4ff", 6)); S.sparkCore.position.copy(S.spark.position); root.add(S.sparkCore);
    const ft = glowTex(T, "rgba(255,240,200,1)", "rgba(255,140,40,0.6)"); S.own.push(ft);
    const fm = new T.SpriteMaterial({ map: ft, color: 0xffffff, transparent: true, blending: T.AdditiveBlending, depthWrite: false }); S.own.push(fm);
    S.glow = new T.Sprite(fm); S.glow.renderOrder = 5; S.glow.userData.noPick = true; root.add(S.glow);
  }
  // --- бөөмс (түлш-агаарын холимог / шатсан хий)
  {
    const N = K.hi ? 170 : 90, R = rng(91);
    const pm = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false }); S.own.push(pm);
    const im = new T.InstancedMesh(K.sph(0.0024, 8, 6), pm, N); im.frustumCulled = false; im.renderOrder = 4; im.userData.noPick = true; root.add(im);
    im.setColorAt(0, new T.Color(1, 1, 1)); S.parts = im;
    const P = [];
    const order = Array.from({ length: N }, (_, i) => i); for (let i = N - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    for (let i = 0; i < N; i++) P.push({ tin: 196 * (i + R() * 0.8) / N, tout: EN.EVO - 6 + 146 * (order[i] + R() * 0.8) / N, rho: 0.004 + 0.036 * Math.sqrt(R()), th: Math.PI * (1.05 + 0.9 * R()), h: R(), zo: -0.002 - 0.012 * R(), ph: R() * TAU });
    S.pdata = P;
    const cIn = new T.CatmullRomCurve3(CY.inPath.map(K.v3), false, "centripetal"), cEx = new T.CatmullRomCurve3(CY.exPath.map(K.v3), false, "centripetal");
    S.inPts = cIn.getSpacedPoints(80); S.exPts = cEx.getSpacedPoints(80);
  }
  // --- ДМЦ, ДоМЦ тэмдэг (зүсэлтийн нүүрэнд)
  {
    const yT = EN.r + EN.l + 0.0335, yB = -EN.r + EN.l + 0.0335, P = [];
    for (const y of [yT, yB]) P.push(-0.078, y, 0.001, -0.045, y, 0.001);
    P.push(-0.07, yT, 0.001, -0.07, yB, 0.001);
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3));
    const lm = new T.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthTest: false }); S.own.push(lm);
    const ln = new T.LineSegments(g, lm); ln.renderOrder = 6; root.add(ln);
    const a = (k, p) => { const o = new T.Object3D(); o.position.set(p[0], p[1], p[2]); root.add(o); S.labels[k] = o; };
    a("tdc", [-0.09, yT, 0.002]); a("bdc", [-0.09, yB, 0.002]); a("stroke", [-0.115, (yT + yB) / 2, 0.002]);
  }
  const a = (k, p) => { const o = new T.Object3D(); o.position.set(p[0], p[1], p[2]); root.add(o); S.labels[k] = o; };
  a("title", [0, 0.47, 0]); a("vI", [CY.cI[0] - 0.03, CY.cI[1] - 0.06, 0]); a("vE", [CY.cE[0] + 0.035, CY.cE[1] - 0.06, 0]); a("plug", [0.0, 0.43, 0]);
  a("camI", [CY.cI[0] - 0.02, CY.cI[1] + 0.03, 0]); a("camE", [CY.cE[0] + 0.02, CY.cE[1] + 0.03, 0]); a("crank", [0.07, -0.05, 0]); a("intake", [-0.25, 0.32, 0]); a("exh", [0.21, 0.25, 0]);
  a("gas", [0.0, 0.2, 0]); a("piston", [0.055, 0.15, 0]); a("rod", [0.04, 0.06, 0]);
  // тавиур (дэлхийн масштабаар, root-ийн гадна)
  const stand = new T.Group(); stand.position.set(CY.pos[0], 0, CY.pos[2]);
  { const B = new K.Bag(); B.add(MT.frame, K.rbox(1.0, 0.1, 0.62, 0.03), K.mat([0, 0.06, -0.05])); B.add(MT.steel, K.cyl(0.05, 0.05, 0.05, 20), K.mat([0, 0.13, -0.1])); B.bake(stand); }
  root.scale.setScalar(CY.scale); root.position.set(CY.pos[0], CY.pos[1], CY.pos[2]);
  const g = new T.Group(); g.add(root, stand); S.group = g; S.root = root;
  // --- хөдөлгөөн ба хий: ψ — 1-р цилиндрийн циклийн өнцөг (°)
  const m4 = new T.Matrix4(), q = new T.Quaternion(), pv = new T.Vector3(), sc = new T.Vector3(), col = new T.Color();
  const C = { fresh: new T.Color("#33d1ad"), dense: new T.Color("#1f8fd0"), hot: new T.Color("#ffc24a"), fire: new T.Color("#ff5a1f"), cool: new T.Color("#7d3f2c"), exh: new T.Color("#7d7068"), pexh: new T.Color("#4a3f38"), spark: new T.Color("#e8f4ff") };
  S.update = (phi, cyc, ign) => {
    const D = S.dyn, a = phi * D2R, psi = wrap720(phi);
    D.crank.rotation.z = -a; D.camI.rotation.z = -a / 2; D.camE.rotation.z = -a / 2;
    const s = Math.sin(a), c = Math.cos(a), yp = EN.r * c + Math.sqrt(EN.l * EN.l - EN.r * EN.r * s * s);
    D.pis.position.set(0, yp, 0); D.rod.position.set(EN.r * s, EN.r * c, 0); D.rod.rotation.z = Math.asin(EN.lam * s);
    const li = liftI(psi), le = liftE(psi);
    for (const [v, L] of [[D.vI, li], [D.vE, le]]) { v.g.position.copy(v.seat).addScaledVector(v.axis, -L); v.sp.position.copy(v.seat).addScaledVector(v.axis, 0.05); v.sp.scale.set(1, (0.042 - L) / 0.042, 1); }
    // хийн багана
    const crown = yp + 0.0335, hcol = CY.deck - crown; S.gas.position.y = crown; S.gas.scale.y = Math.max(0.001, hcol);
    const i = Math.floor(psi) % 720, p = cyc.p[i], xb = cyc.xb[i], s0 = 360 - ign;
    let op;
    if (psi < EN.IVC) { col.copy(C.fresh); op = lerp(0.1, 0.3, sstep((psi + 10) / 230)); if (psi < 10) { col.lerpColors(C.exh, C.fresh, sstep((psi + 10) / 20)); } }
    else if (psi < s0) { const k = clamp((p - EN.pIn) / 18, 0, 1); col.lerpColors(C.fresh, C.dense, k); op = 0.3 + 0.28 * k; }
    else if (xb < 0.999 && psi < 450) { col.lerpColors(C.dense, C.hot, clamp(xb * 3, 0, 1)); if (xb > 0.33) col.lerpColors(C.hot, C.fire, clamp((xb - 0.33) * 1.5, 0, 1)); op = 0.58 + 0.12 * xb; }
    else if (psi < EN.EVO) { col.lerpColors(C.fire, C.cool, clamp((psi - 400) / 100, 0, 1)); op = 0.6 - 0.15 * clamp((psi - 400) / 100, 0, 1); }
    else { col.lerpColors(C.cool, C.exh, clamp((psi - EN.EVO) / 60, 0, 1)); op = lerp(0.42, 0.1, clamp((psi - EN.EVO) / 220, 0, 1)); }
    if (psi >= 710) { col.lerpColors(C.exh, C.fresh, sstep((psi - 710) / 20)); op = 0.1; }
    S.gasMat.color.copy(col); S.gasMat.opacity = op;
    // оч ба дөл
    const ds = psi - s0, sp = ds > -1 && ds < 7 ? Math.sin(Math.PI * (ds + 1) / 8) : 0;
    S.spark.visible = S.sparkCore.visible = sp > 0.02; S.spark.scale.setScalar(0.035 + 0.05 * sp); S.spark.material.opacity = sp;
    const fl = psi > s0 && xb < 0.995 && psi < 470, rf = 0.07 * Math.cbrt(Math.max(xb, 0.0005)) + 0.004 * clamp(ds, 0, 4);
    S.flame.visible = fl;
    const heat = psi > s0 && psi < 500 ? clamp(Math.max(xb < 0.999 ? 0.5 + xb : 0, 1.4 - (psi - s0) / 80), 0, 1.4) : 0;
    S.glow.visible = heat > 0.02; if (S.glow.visible) { S.glow.position.set(0, (CY.roof + crown) / 2, 0.004); S.glow.scale.set(0.11 * (0.6 + 0.4 * heat), Math.max(0.03, (CY.roof - crown) * 1.6 + 0.02), 1); S.glow.material.opacity = Math.min(1, heat); }
    if (fl) { const depth = CY.roof - 0.004 - crown; S.flame.scale.set(Math.min(rf, 0.0425), Math.min(rf, depth), Math.min(rf, 0.0425)); S.flameMat.opacity = 0.75 * (1 - xb * 0.6); S.flameMat.color.lerpColors(C.hot, C.fire, xb); }
    // бөөмс: u — сорох суваг руу орсноос хойших өнцөг; E — гаргах хавхлага руу гарах мөч
    const IM = S.parts, P = S.pdata, n = P.length, ins = S.inPts, exs = S.exPts, ni = ins.length - 1, ne = exs.length - 1;
    for (let k = 0; k < n; k++) {
      const d = P[k], u = wrap720(psi - d.tin), E = d.tout - d.tin; let vis = true, burnt = false;
      if (u < 46) { const w = u / 46 * ni, j = Math.min(ni - 1, Math.floor(w)); pv.lerpVectors(ins[j], ins[j + 1], w - j); pv.z = d.zo * 0.7; }
      else if (u < E) cylPos(d, crown, psi, Math.min(1, (u - 46) / 24));
      else if (u < E + 20) { cylPos(d, crown, psi, 1); pv.lerp(exs[0], (u - E) / 20); burnt = true; }
      else if (u < E + 70) { const w = (u - E - 20) / 50 * ne, j = Math.min(ne - 1, Math.floor(w)); pv.lerpVectors(exs[j], exs[j + 1], w - j); pv.z = d.zo * 0.7; burnt = true; }
      else vis = false;
      sc.setScalar(vis ? 1 : 0); m4.compose(pv, q, sc); IM.setMatrixAt(k, m4);
      if (burnt) col.copy(C.pexh); else if (psi >= EN.EVO) col.copy(C.exh);
      else if (psi < s0 || psi < EN.IVC) col.copy(C.fresh);
      else if (xb < 0.999 && psi < 450) col.lerpColors(C.fresh, C.hot, Math.min(1, xb * 1.6));
      else col.lerpColors(C.fire, C.exh, clamp((psi - 420) / 80, 0, 1));
      IM.setColorAt(k, col);
    }
    IM.instanceMatrix.needsUpdate = true; if (IM.instanceColor) IM.instanceColor.needsUpdate = true;
    return { li, le, crown };
  };
  function cylPos(d, crown, psi, f) {
    const sw = d.th + 0.25 * Math.sin(psi * D2R * 1.5 + d.ph), hTop = CY.deck + 0.006, y = crown + 0.003 + d.h * Math.max(0.002, hTop - crown - 0.006);
    const x = d.rho * Math.cos(sw), z = Math.min(-0.002, d.rho * Math.sin(sw));
    if (f < 1) { const e = S.inPts[S.inPts.length - 1]; pv.set(lerp(e.x, x, f), lerp(e.y, y, f), lerp(d.zo, z, f)); } else pv.set(x, y, z);
  }
  return S;
}

/* ======================= эд ангиудын жагсаалт: нэр, үүрэг, угсрах хамаарал, задралын чиглэл ======================= */
// [түлхүүр, нэр, тайлбар, хамаарал (эхлээд суусан байх ёстой), задралын шилжилт [dx, dy, dz], задрах дараалал]
const LOWER = ["engine", "gearbox", "driveline", "radiator", "airFilter", "battery", "exhaust", "fuelTank", "steering", "strutFL", "strutFR", "strutRL", "strutRR"];
const PARTS = [
  ["body", "Их бие (кузов)", "Зорчигч, ачааг хамгаалж бүх эд ангийг нэг хатуу бүтэц болгон холбоно. Суудлын машинд даацын (монокок) их бие хэрэглэдэг.", LOWER, [0, 2.35, 0], 1],
  ["hood", "Капот", "Хөдөлгүүрийн тасалгааг хааж, агаарын урсгалыг жигдрүүлнэ; засвар үйлчилгээний үед онгойлгоно.", ["body"], [0.55, 2.95, 0], 0],
  ["trunk", "Тээшний таг", "Ачаа тээшний тасалгааг хаана.", ["body"], [-0.5, 2.85, 0], 0],
  ["doorFL", "Урд зүүн хаалга", "Жолоочийн хаалга: дотор нь цонх өргөгч ба хажуугийн мөргөлтөөс хамгаалах төмөр дам нуруу байрлана.", ["body"], [0, 2.35, -1.12], 0],
  ["doorFR", "Урд баруун хаалга", "Урд зорчигчийн хаалга; толь, цонх өргөгч, хамгаалалтын дам нуруутай.", ["body"], [0, 2.35, 1.12], 0],
  ["doorRL", "Хойд зүүн хаалга", "Хойд суудлын зорчигчийн хаалга.", ["body"], [0, 2.35, -1.12], 0],
  ["doorRR", "Хойд баруун хаалга", "Хойд суудлын зорчигчийн хаалга.", ["body"], [0, 2.35, 1.12], 0],
  ["engine", "Хөдөлгүүр", "Түлшний химийн энергийг дөрвөн тактын циклээр тахир голын эргэх механик энерги болгоно: 4 цилиндр, 16 хавхлага, 1.8 л.", [], [0.3, 0.8, 0], 7],
  ["gearbox", "Хурдны хайрцаг", "Шүүрээр хөдөлгүүрээс авсан эргэлтийн хурд, моментыг арааны харьцаагаар өөрчилж, ухрах хөдөлгөөн өгнө.", ["engine"], [-0.2, 0.5, 0], 6],
  ["driveline", "Кардан ба хойд тэнхлэг", "Кардан гол эргэлтийг хойд тэнхлэгт дамжуулна; дифференциал нь эргэлтэнд баруун, зүүн дугуйг өөр хурдаар эргүүлнэ.", ["gearbox"], [-0.5, 0.06, 0], 5],
  ["radiator", "Радиатор", "Хөргөлтийн шингэний дулааныг агаарт өгнө: ус шахуурга шингэнийг эргэлдүүлж, сэнс радиатораар агаар татна.", ["engine"], [0.9, 0.2, 0], 3],
  ["airFilter", "Агаар шүүгч", "Хөдөлгүүрт орох агаарыг тоос шорооноос цэвэрлэж, цилиндр ба бүлүүрийг элэгдлээс хамгаална.", ["engine", "radiator"], [0.7, 0.75, -0.25], 2],
  ["battery", "Аккумлятор", "12 В-ын хүчдэлээр стартерийг эргүүлж хөдөлгүүрийг асаана; ажиллах үед генератор цэнэглэнэ.", [], [-0.15, 0.75, -0.45], 2],
  ["exhaust", "Яндангийн систем", "Шатсан хийг гадагшлуулна: катализатор хорт хийг саармагжуулж, дуу намсгагч чимээг бууруулна.", ["engine"], [0, 0, 1.2], 4],
  ["fuelTank", "Түлшний сав", "Бензинийг хадгалж, түлшний насосоор форсунк руу тэжээнэ.", [], [0, 0.02, -1.35], 4],
  ["steering", "Жолооны механизм", "Жолооны хүрдний эргэлтийг гол, рейк ба шүдэт араагаар урд дугуйн эргэлт болгоно.", ["strutFL", "strutFR"], [-0.2, 0.95, -0.1], 3],
  ["strutFL", "Урд зүүн стойк", "Макферсон стойк: пүрш овойлтыг шингээж, амортизатор хэлбэлзлийг унтраана; урд дугуйн эргэх тэнхлэг болно.", [], [0, 0.45, -0.55], 3],
  ["strutFR", "Урд баруун стойк", "Макферсон стойк: пүрш овойлтыг шингээж, амортизатор хэлбэлзлийг унтраана; урд дугуйн эргэх тэнхлэг болно.", [], [0, 0.45, 0.55], 3],
  ["strutRL", "Хойд зүүн амортизатор", "Пүрштэй амортизатор хойд тэнхлэгийг их биетэй холбож, чичиргээг шингээнэ.", ["driveline"], [0, 0.45, -0.55], 3],
  ["strutRR", "Хойд баруун амортизатор", "Пүрштэй амортизатор хойд тэнхлэгийг их биетэй холбож, чичиргээг шингээнэ.", ["driveline"], [0, 0.45, 0.55], 3],
  ["wheelFL", "Урд зүүн дугуй", "Хайлш обуд ба резин дугуй, дотор нь тоормосны диск, суппорт. Зам ба машины цорын ганц холбоос.", ["strutFL"], [0, 0, -1.1], 2],
  ["wheelFR", "Урд баруун дугуй", "Хайлш обуд ба резин дугуй, дотор нь тоормосны диск, суппорт. Зам ба машины цорын ганц холбоос.", ["strutFR"], [0, 0, 1.1], 2],
  ["wheelRL", "Хойд зүүн дугуй", "Хойд тэнхлэгийн ступицад бэхлэгдэж, хагас тэнхлэгээр эргүүлэгдэнэ (хөтлөх дугуй).", ["strutRL"], [0, 0, -1.1], 2],
  ["wheelRR", "Хойд баруун дугуй", "Хойд тэнхлэгийн ступицад бэхлэгдэж, хагас тэнхлэгээр эргүүлэгдэнэ (хөтлөх дугуй).", ["strutRR"], [0, 0, 1.1], 2],
].map(([k, n, d, deps, ex, ord], i) => ({ k, n, d, deps, ex, ord, i }));
const PI_ = Object.fromEntries(PARTS.map((p) => [p.k, p]));
// Хөдөлгүүр ба зүсэлтийн эд ангийн нэр, үүрэг (дарахад)
const INFO = {
  base: ["Рам ба шал", "Лонжерон, хөндлөвч, шал, суудал — бусад бүх эд анги бэхлэгдэх суурь."],
  block: ["Цилиндрийн блок", "Цутгамал их бие: цилиндрүүд, хөргөлтийн суваг, тахир голын тулгуур энд байрлана."],
  head: ["Цилиндрийн толгой", "Шаталтын камер, сорох ба гаргах суваг, хавхлагууд, газ хуваарилах голыг агуулна."],
  cover: ["Хавхлагын таг", "Газ хуваарилах механизмыг тоосноос хамгаалж, тосыг дотор нь барина."],
  pan: ["Тосны тогоо", "Хөдөлгүүрийн тосыг хадгална; тосны насос эндээс сорж холхивчуудыг тосолно."],
  intake: ["Сорох коллектор", "Агаарыг цилиндр бүрт тэгш хуваарилна; форсунк салаа бүрт бензин шүршинэ."],
  exhman: ["Яндангийн коллектор", "Цилиндрүүдээс гарсан халуун хийг нэг хоолойд цуглуулна."],
  alt: ["Генератор", "Туслах ремениар эргэж цахилгаан үйлдвэрлэн аккумляторыг цэнэглэнэ."],
  fly: ["Нисдэг дугуй (маховик)", "Инерцээрээ тахир голын эргэлтийг жигдрүүлж, шүүрээр хурдны хайрцагт момент дамжуулна."],
  crank: ["Тахир гол", "Бүлүүрийн шулуун хөдөлгөөнийг эргэх хөдөлгөөн болгоно; эсрэг жин нь инерцийн хүчийг тэнцвэржүүлнэ."],
  camI: ["Сорох газ хуваарилах гол", "Тахир голоос 2 дахин удаан эргэж, кам нь сорох хавхлагуудыг яг тохирох мөчид нээнэ."],
  camE: ["Гаргах газ хуваарилах гол", "Тахир голоос 2 дахин удаан эргэж, кам нь гаргах хавхлагуудыг нээнэ."],
  tbelt: ["Цагийн (шүдтэй) ремень", "Тахир гол ба газ хуваарилах голуудыг 2 : 1 харьцаагаар, гулсалтгүй холбоно."],
  abelt: ["Туслах ремень", "Генератор ба ус шахуургыг тахир голоос эргүүлнэ."],
  wp: ["Ус шахуурга", "Хөргөлтийн шингэнийг блок, толгой, радиатораар эргэлдүүлнэ."],
  fan: ["Сэнс", "Радиатораар агаар татаж хөргөлтийг сайжруулна."],
  plug: ["Лаа", "Шахалтын төгсгөлд цахилгаан оч үүсгэж түлш-агаарын холимгийг асаана."],
  coil: ["Асаалтын ороомог ба утас", "12 В-ыг 20–40 кВ болгон өсгөж лаа руу дамжуулна."],
  piston: ["Бүлүүр (поршень)", "Хийн даралтыг хүлээн авч холбогчоор тахир голд дамжуулна; цагирагууд нь битүүмжилж, тосыг хусна."],
  rod: ["Холбогч (шатун)", "Бүлүүр ба тахир голыг холбож, хүчийг дамжуулна."],
  valveI: ["Сорох хавхлага", "Сорох тактад нээгдэж түлш-агаарын холимгийг цилиндрт оруулна."],
  valveE: ["Гаргах хавхлага", "Гаргах тактад нээгдэж шатсан хийг гаргана."],
  vspring: ["Хавхлагын пүрш", "Кам өнгөрсний дараа хавхлагыг суурин дээр нь буцааж хаана."],
  c_block: ["Цилиндр (блок)", "Цилиндрийн хана — бүлүүр дотор нь хөдөлнө; хананы гадна хөргөлтийн шингэн урсана."],
  c_cool: ["Хөргөлтийн шингэн", "Цилиндрийн хананаас дулааныг авч радиатор руу зөөнө."],
  c_pan: ["Тосны тогоо", "Тосыг хадгална; тахир гол ба холбогчийн холхивчийг тосолно."],
  c_head: ["Цилиндрийн толгой", "Шаталтын камер, сорох ба гаргах суваг энд байрлана."],
  c_cover: ["Хавхлагын таг", "Газ хуваарилах механизмыг хамгаална."],
  c_port: ["Сорох ба гаргах суваг", "Холимог сорох сувгаар орж, шатсан хий гаргах сувгаар гарна."],
  c_intake: ["Сорох коллектор", "Агаар шүүгчээс ирсэн агаарыг цилиндр рүү дамжуулна."],
  c_exh: ["Яндангийн хоолой", "Шатсан хийг катализатор, дуу намсгагч руу дамжуулна."],
  c_inj: ["Форсунк", "Сорох суваг руу бензинийг нарийн шүршиж агаартай холино."],
  c_vI: ["Сорох хавхлага", "ДМЦ-ээс 10°-ын өмнө нээгдэж, ДоМЦ-ээс 40°-ын дараа хаагдана."],
  c_vE: ["Гаргах хавхлага", "ДоМЦ-ээс 40°-ын өмнө нээгдэж, ДМЦ-ээс 10°-ын дараа хаагдана."],
  c_vsp: ["Хавхлагын пүрш", "Хавхлагыг суурин дээр нь шахаж хаалттай байлгана."],
  c_camI: ["Сорох кам", "Тахир голоос 2 дахин удаан эргэж сорох хавхлагыг түлхэнэ."],
  c_camE: ["Гаргах кам", "Тахир голоос 2 дахин удаан эргэж гаргах хавхлагыг түлхэнэ."],
  c_plug: ["Лаа", "Шахалтын төгсгөлд (ДМЦ-ээс θ°-ын өмнө) оч үүсгэнэ."],
  c_piston: ["Бүлүүр, цагираг, хуруу", "Хоёр шахалтын ба нэг тосны цагираг; хуруугаар холбогчтой холбогдоно."],
  c_rod: ["Холбогч (шатун)", "Бүлүүрийн шулуун хөдөлгөөнийг тахир голын эргэлт болгоно."],
  c_crank: ["Тахир гол", "Тахирын радиус r = 43 мм → бүлүүрийн явалт S = 2r = 86 мм."],
  c_gas: ["Цилиндр доторх хий", "Өнгө нь төлөвийг заана: ногоовтор — шинэ холимог, хөх — шахагдсан, улбар шар — шаталт, саарал хүрэн — шатсан хий."],
};
for (const p of PARTS) INFO[p.k] = [p.n, p.d];

/* ======================= дэвсгэр: бүдэг поршень, холбогчийн шугаман зураг ======================= */
function drawPattern(c, w, h) {
  const R = rng(7), step = Math.max(150, Math.min(w, h) / 3.6);
  c.save(); c.strokeStyle = "rgba(220,240,255,0.075)"; c.lineWidth = 1.3; c.lineJoin = "round";
  for (let y = -step / 2, r = 0; y < h + step; y += step * 0.82, r++) for (let x = (r % 2) * step * 0.5 - step / 2; x < w + step; x += step) {
    c.save(); c.translate(x + (R() - 0.5) * 30, y + (R() - 0.5) * 30); c.rotate((R() - 0.5) * 2.4); const s = step / 190; c.scale(s, s);
    if (R() < 0.55) {
      // бүлүүр + холбогч
      c.beginPath(); c.moveTo(-30, -60); c.lineTo(30, -60); c.quadraticCurveTo(34, -60, 34, -54); c.lineTo(34, -8); c.lineTo(-34, -8); c.lineTo(-34, -54); c.quadraticCurveTo(-34, -60, -30, -60); c.stroke();
      for (const yy of [-52, -46, -40]) { c.beginPath(); c.moveTo(-34, yy); c.lineTo(34, yy); c.stroke(); }
      c.beginPath(); c.arc(0, -26, 8, 0, TAU); c.stroke();
      c.beginPath(); c.moveTo(-7, -18); c.lineTo(-11, 40); c.moveTo(7, -18); c.lineTo(11, 40); c.stroke();
      c.beginPath(); c.arc(0, 56, 20, 0, TAU); c.stroke(); c.beginPath(); c.arc(0, 56, 12, 0, TAU); c.stroke();
      c.beginPath(); c.moveTo(-26, 64); c.lineTo(26, 64); c.stroke();
    } else {
      // тахир голын хацар
      c.beginPath(); c.arc(0, 0, 14, 0, TAU); c.stroke(); c.beginPath(); c.arc(0, -40, 10, 0, TAU); c.stroke();
      c.beginPath(); c.arc(0, -40, 20, Math.PI, 0); c.lineTo(28, 10); c.arc(0, 0, 42, 0.3, Math.PI - 0.3); c.lineTo(-20, -40); c.stroke();
    }
    c.restore();
  }
  c.restore();
}

/* ======================= ертөнц: SGPro үзүүлэгч, машин, хөдөлгүүр, (зүсэлт) ======================= */
const HELP_OTTO = "<p><b>Харагдац:</b> «Машин» — тунгалаг их бие доторх байрлал; «Хөдөлгүүр» — 4 цилиндрийн зүсэлт, ажлын дараалал 1-3-4-2; «Цилиндр» — нэг цилиндрийн том зүсэлт, хийн төлөв. Камерыг ойртуулахад харагдац өөрөө солигдоно.</p><p>Тоглуулах товч эсвэл <b>«Дараагийн такт»</b>-аар тактыг ахиулна. Эд анги дээр дарахад нэр, үүрэг нь гарна.</p>";
const HELP_CAR = "<p><b>Задлах:</b> «Задралын зэрэг» гулсуур эсвэл «Задлах» товч. <b>Угсрах тоглоом:</b> шалан дээрх эд ангийг чирж ногоон тунгалаг байранд нь ойртуулахад соронз мэт сууна (эсвэл эд анги дээр, дараа нь ногоон байрлал дээр нь дарна). Буруу дараалал — алдаа.</p><p><b>Задлах тоглоом:</b> эд ангийг зөв дарааллаар дарж салгана. Бүрэн угсарсан машины «Хөдөлгүүр асаах».</p>";
function makeWorld(X, o) {
  const SG = window.SGPro; if (!SG || !SG.view) throw new Error("SGPro үзүүлэгч ачаалагдсангүй");
  const V = SG.view(X, { title: o.title, bg: ["#5c8ca6", "#21455a"], pattern: drawPattern, onPlay: o.onPlay, playing: false, help: o.help || HELP_OTTO });
  const T = V.THREE, K = kit(V), MT = materials(V);
  if (V.renderer) V.renderer.localClippingEnabled = true;
  const W = { V, T, K, MT, parts: {}, own: [], car: new T.Group() };
  W.car.name = "car"; V.root.add(W.car);
  // хөдөлгүүрийн зүсэлтэд тусдаа материал (бусад эд ангид нөлөөлөхгүй)
  const MTe = o.cut ? Object.assign({}, MT, { block: MT.block.clone(), head: MT.head.clone(), cover: MT.cover.clone(), pan: MT.pan.clone() }) : MT;
  if (o.cut) for (const k of ["block", "head", "cover", "pan"]) MTe[k].userData = { own: true, keep: true };
  const base = new T.Group(); base.name = "base"; buildBase(K, MT, base); W.car.add(base); W.base = base;
  const BG = buildBodyGeo(K), BPc = buildBodyPieces(K, MT, BG);
  const BUILD = {
    engine: (g) => { const E = buildEngine(K, MTe); E.root.position.set(ENG0[0], ENG0[1], ENG0[2]); g.add(E.root); W.eng = E; },
    gearbox: (g) => buildGearbox(K, MT, g), driveline: (g) => buildDriveline(K, MT, g), radiator: (g) => buildRadiator(K, MT, g),
    airFilter: (g) => buildAirFilter(K, MT, g), battery: (g) => buildBattery(K, MT, g), exhaust: (g) => buildExhaust(K, MT, g),
    fuelTank: (g) => buildTank(K, MT, g), steering: (g) => buildSteering(K, MT, g),
  };
  for (const [k, ax, s] of WHEELS) {
    BUILD["wheel" + k] = (g) => { const w = new T.Group(); buildWheel(K, MT, w, s); w.position.set(ax, CAR.wr, s * CAR.tz); g.add(w); };
    BUILD["strut" + k] = (g) => buildStrut(K, MT, g, ax === CAR.axF, s);
  }
  for (const k of BODY_PIECES) BUILD[k] = (g) => { const src = BPc[k]; while (src.children.length) g.add(src.children[0]); };
  const box = new T.Box3(), ctr = new T.Vector3();
  for (const P of PARTS) {
    const g = new T.Group(); g.name = P.k; g.userData.partKey = P.k; BUILD[P.k](g);
    g.updateMatrixWorld(true); box.makeEmpty(); g.traverse((m) => { if (m.isMesh && !m.isInstancedMesh && m.geometry) { m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld); box.union(b); } });
    box.getCenter(ctr); for (const c of g.children) c.position.sub(ctr); g.position.copy(ctr);
    g.traverse((m) => { if (m.isMesh || m.isLineSegments) { m.userData.part = P.k; if (m.isMesh && !m.userData.pick) m.userData.pick = P.k; } });
    W.parts[P.k] = { def: P, g, home: ctr.clone(), size: box.getSize(new T.Vector3()), minY: box.min.y };
    W.car.add(g);
  }
  W.bodyMeshes = []; for (const k of BODY_PIECES) W.parts[k].g.traverse((m) => { if (m.material === MT.ghost || m.material === MT.glass || m.material === MT.line || m.material === MT.lineG) W.bodyMeshes.push(m); });
  W.setBodyOpacity = (pc) => {
    const f = clamp(pc, 0, 100) / 100;
    MT.ghost.opacity = 0.03 + 0.4 * f; MT.glass.opacity = 0.05 + 0.45 * f; MT.line.opacity = 0.12 + 0.5 * f; MT.lineG.opacity = 0.15 + 0.5 * f;
    for (const m of W.bodyMeshes) m.visible = f > 0.001;
  };
  if (V.ground) try { V.ground({ size: 7 }); } catch {}
  // шошго
  W.labels = [];
  W.label = (text, target, q) => { const l = V.label(text, target, q); W.labels.push(l); return l; };
  W.partOf = (obj) => { for (let o = obj; o; o = o.parent) if (o.userData && o.userData.partKey) return o.userData.partKey; return null; };
  W.dispose = () => {
    const seen = new Set();
    V.root.traverse((m) => { if (m.geometry && !seen.has(m.geometry)) { seen.add(m.geometry); m.geometry.dispose(); } const ms = Array.isArray(m.material) ? m.material : m.material ? [m.material] : []; for (const x of ms) if (x.userData && x.userData.own && !seen.has(x)) { seen.add(x); if (x.map) x.map.dispose(); x.dispose(); } });
    for (const x of W.own) x.dispose?.();
    try { if (V.renderer) V.renderer.localClippingEnabled = false; } catch {} // хуваалцсан рендерерийг анхны төлөвт
    try { V.dispose(); } catch {}
  };
  W.noPickFx = () => V.root.traverse((m) => { if (m.isLine || m.isPoints || m.isSprite) m.userData.noPick = true; });
  // сүүдэр: зөвхөн том эд анги (хэмнэлт — hi горимд сүүдрийн давтан зурах дуудлагыг ~2 дахин цөөлнө)
  W.shadowDiet = () => {
    V.root.updateMatrixWorld(true);
    V.root.traverse((m) => {
      if (!m.isMesh || !m.geometry) return; if (m.isInstancedMesh) { m.userData.noShadow = true; return; }
      const g = m.geometry; if (!g.boundingSphere) g.computeBoundingSphere();
      if (g.boundingSphere.radius * m.matrixWorld.getMaxScaleOnAxis() < 0.2) m.userData.noShadow = true;
    });
  };
  // тунгалаг их бие: бараг нэвт харагдах үед дотор талын эд ангийг сонгоход саад болохгүй
  W.bodyPick = (on) => { for (const m of W.bodyMeshes) m.userData.noPick = !on; };
  W.MTe = MTe;
  return W;
}
// зүсэлт: тайрах хавтгай (дэлхийн z = 0, z < 0 үлдэнэ) + арын нүүрийг тайрсан гадаргуугийн өнгөөр
function cutaway(W, meshes, capHex) {
  const T = W.T, plane = W.plane || (W.plane = new T.Plane(new T.Vector3(0, 0, -1), 0)), out = [];
  for (const m of meshes) {
    const cm = new T.MeshBasicMaterial({ color: capHex(m), side: T.BackSide, clippingPlanes: [plane] }); cm.userData.own = true;
    const cap = new T.Mesh(m.geometry, cm); cap.userData.pick = m.userData.pick; cap.userData.part = m.userData.part; m.parent.add(cap); cap.position.copy(m.position); cap.quaternion.copy(m.quaternion); cap.scale.copy(m.scale);
    out.push({ m, cap });
  }
  return out;
}

// объектын (харагдах mesh-үүдийн) дээд хэсэгт зангууг байрлуулна — шошгонд
function anchorOn(obj, anchor) {
  const B = anchor.position.clone(), C = anchor.position.clone();
  obj.updateWorldMatrix(true, true);
  let mnY = Infinity, mxY = -Infinity, n = 0; C.set(0, 0, 0);
  obj.traverse((m) => { if (m.isMesh && m.geometry) { if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); const s = m.geometry.boundingSphere; B.copy(s.center).applyMatrix4(m.matrixWorld); const r = s.radius * m.matrixWorld.getMaxScaleOnAxis(); mnY = Math.min(mnY, B.y - r); mxY = Math.max(mxY, B.y + r); C.add(B); n++; } });
  if (!n) obj.getWorldPosition(C); else { C.multiplyScalar(1 / n); C.y = mxY - (mxY - mnY) * 0.15; }
  if (anchor.parent) anchor.parent.worldToLocal(C);
  anchor.position.copy(C);
}

// Камерын байрлал: dir чиглэлээс (зорилтоос камер руу) хайрцгийг (төв c, хагас хэмжээ h) одоогийн дэлгэцэнд (өнцөг, харьцаа) багтаах зай
function fitView(V, dir, c, h, m = 0.9) {
  const T = V.THREE, cam = V.camera, tv = Math.tan(((cam && cam.fov) || 35) * Math.PI / 360), th = tv * ((cam && cam.aspect) || 1.6);
  const d = new T.Vector3(dir[0], dir[1], dir[2]).normalize(), r = new T.Vector3().crossVectors(d.clone().negate(), new T.Vector3(0, 1, 0)).normalize();
  const u = new T.Vector3().crossVectors(r, d.clone().negate()), o = new T.Vector3();
  let need = 0.5;
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
    o.set(sx * h[0], sy * h[1], sz * h[2]); const z = o.dot(d);
    need = Math.max(need, z + Math.abs(o.dot(r)) / (th * m), z + Math.abs(o.dot(u)) / (tv * m));
  }
  return { pos: [c[0] + d.x * need, c[1] + d.y * need, c[2] + d.z * need], target: [c[0], c[1], c[2]] };
}
// Харагдацын жагсаалтыг SGPro-д (цэс, 1–9 товч) дэлгэцийн харьцаа өөрчлөгдөх бүрд шинэчилнэ
function viewReg(V, list, get) {
  let a0 = 0, f0 = 0;
  const reg = () => { a0 = V.camera.aspect; f0 = V.camera.fov; try { V.views(list.map((v) => ({ k: v.k, n: v.n, ...get(v.k) }))); } catch {} };
  return { reg, tick: () => { if (Math.abs(V.camera.aspect - a0) > 0.01 || V.camera.fov !== f0) reg(); } };
}
const CAR_BOX = { c: [0.02, 0.66, 0], h: [2.3, 0.68, 0.92] };
// 3D талбай жижиг (утас) эсэх — HUD-ыг товч хэлбэрээр харуулна
const smallStage = (V) => { const c = V.renderer && V.renderer.domElement; return !!c && c.clientWidth > 0 && (c.clientWidth < 560 || c.clientHeight < 420); };

/* ======================= туршилт 1: дөрвөн тактын Отто хөдөлгүүр ======================= */
const VIEWS_OTTO = [
  { k: "car", n: "Машин", dir: [3.6, 3.43, 4.85], ...CAR_BOX, m: 0.97 },
  { k: "eng", n: "Хөдөлгүүр", dir: [0.75, 0.7, 1.42], c: [ENG0[0] - 0.03, 0.55, -0.04], h: [0.42, 0.34, 0.3], m: 0.95 },
  { k: "cyl", n: "Цилиндр", dir: [0.65, 0.47, 3.85], c: [CY.pos[0] + 0.03, 1.08, 0], h: [0.72, 0.98, 0.28], m: 0.93 },
];
const STROKE_TXT = [
  ["Сорох хавхлага нээлттэй, гаргах хаалттай. Бүлүүр ДМЦ-ээс ДоМЦ руу доошилж, цилиндрт сийрэгжилт (≈ 0.9 бар) үүсэн түлш-агаарын холимог сорогдоно.", "Тахир гол 0°…180°; газ хуваарилах гол 0°…90°."],
  ["Хоёр хавхлага хаалттай. Бүлүүр дээшилж холимгийг V<sub>a</sub>/V<sub>c</sub> = ε дахин шахна: даралт ≈ 18–20 бар, температур ≈ 400–450 °C хүртэл өснө (политроп n ≈ 1.33).", "ДМЦ-ээс θ°-ын өмнө лаа оч үүсгэнэ."],
  ["Холимог шатаж даралт 40–60 бар, температур 2000 °C-аас дээш хүрнэ. Тэлж буй хий бүлүүрийг доош түлхэж ашигтай ажил хийнэ — дөрвөн тактаас зөвхөн энэ нь ажлын такт.", "ДоМЦ-ээс 40°-ын өмнө гаргах хавхлага нээгдэнэ."],
  ["Гаргах хавхлага нээлттэй. Бүлүүр дээшилж шатсан хийг яндан руу шахаж гаргана (≈ 1.1 бар). ДМЦ орчимд хоёр хавхлага хамт нээлттэй — давхцал (20°).", "Дараа нь цикл дахин сорохоос эхэлнэ: 4 такт = 720°."],
];
function otto(X) {
  let phi = 0, play = false, seek = null, view = "car", zone = "", stepMode = false, cyc = null, spun = 0, nexts = 0, hudKey = "", ptT = 0, lastLbl = ["", "", "", "", ""], selKey = null;
  const W = makeWorld(X, { title: "Дөрвөн тактын Отто хөдөлгүүр", cut: true, help: HELP_OTTO, onPlay: (b) => setPlay(b == null ? !play : !!b) });
  const V = W.V, T = W.T, K = W.K, MT = W.MT, E = W.eng, P = X.p;
  // зүсэлт: хөдөлгүүрийн их бие (тайрах + тайрсан нүүр), x-ray материал
  const capCol = (m) => (m.material === W.MTe.cover ? "#164f63" : m.material === W.MTe.pan ? "#33393f" : "#b5523f");
  const eCut = cutaway(W, E.housings, capCol), xr = V.M.ghost("#c2ccd3", 0.22);
  const setEngineMode = (mode) => {
    for (const { m, cap } of eCut) {
      if (!m.userData.solid) m.userData.solid = m.material;
      m.material = mode === "xray" ? xr : m.userData.solid; cap.visible = mode === "cut";
    }
    for (const mt of [W.MTe.block, W.MTe.head, W.MTe.cover, W.MTe.pan]) { const want = mode === "cut" ? 1 : 0; if ((mt.clippingPlanes || []).length !== want) { mt.clippingPlanes = want ? [W.plane] : []; mt.needsUpdate = true; } }
    for (const m of E.hideCut) m.visible = mode === "solid";
  };
  // нэг цилиндрийн зүсэлт
  const MTc = Object.assign({}, MT);
  for (const k of ["block", "head", "cover", "pan", "coolant", "oil", "port", "intakeC", "exhC"]) { MTc[k] = MT[k].clone(); MTc[k].clippingPlanes = [W.plane || (W.plane = new T.Plane(new T.Vector3(0, 0, -1), 0))]; if (k === "port" || k === "intakeC" || k === "exhC" || k === "coolant" || k === "oil") MTc[k].side = T.DoubleSide; }
  const S = buildCylinder(K, MTc, V); V.root.add(S.group);
  cutaway(W, S.housings.filter((m) => !["c_port", "c_intake", "c_exh", "c_cool"].includes(m.userData.pick)), (m) => (m.userData.pick === "c_cover" ? "#164f63" : m.userData.pick === "c_pan" ? (m.material === MTc.oil ? "#a8741c" : "#33393f") : "#b5523f"));
  W.own.push(...S.own);
  // шошго
  const lab = (t, target, g, q = {}) => W.label(t, target, Object.assign({ group: g }, q));
  const pl = (k) => W.parts[k].g;
  const cl = { px: 13 };
  lab("Хөдөлгүүр", pl("engine"), "car", { ...cl, off: [0.05, 0.42, 0] }); lab("Радиатор", pl("radiator"), "car", { ...cl, off: [0.05, 0.25, 0] });
  lab("Хурдны хайрцаг", pl("gearbox"), "car", { ...cl, off: [0, 0.2, 0] }); lab("Кардан гол", [-0.5, 0.36, 0], "car", { ...cl, off: [0, 0.08, 0] }); lab("Дуу намсгагч", [-1.76, 0.3, 0.2], "car", { ...cl, off: [0, 0.15, 0] });
  lab("Түлшний сав", pl("fuelTank"), "car", { ...cl, off: [0, 0.2, -0.3] }); lab("Жолооны хүрд", [0.2, 1.0, -0.37], "car", { ...cl, off: [0, 0.22, 0] }); lab("Стойк ба пүрш", pl("strutFR"), "car", { ...cl, off: [0, 0.3, 0] });
  const EL = E.labels;
  for (const [k, t] of [["crank", "Тахир гол"], ["piston", "Бүлүүр"], ["rod", "Холбогч (шатун)"], ["camI", "Газ хуваарилах гол (сорох)"], ["camE", "Газ хуваарилах гол (гаргах)"], ["valveI", "Сорох хавхлага"], ["valveE", "Гаргах хавхлага"], ["tbelt", "Цагийн ремень"], ["fly", "Нисдэг дугуй"], ["intake", "Сорох коллектор"]]) lab(t, EL[k], "eng", { px: 12, off: [0, 0, 0] });
  const cylL = [0, 1, 2, 3].map((i) => lab(String(i + 1), EL["cyl" + (i + 1)], "eng", { px: 12, prio: 3, off: [0, i % 2 ? 0.075 : 0, 0], bg: "#0f172a", bgOpacity: 0.86, color: "#ffffff", line: "#9fb3c8" }));
  const SL = S.labels;
  const stL = lab(STROKE[0], SL.title, "cyl", { px: 18, prio: 5, off: [0, 0, 0], bg: "#0f172a", bgOpacity: 0.86, color: "#ffffff" });
  for (const [k, t] of [["vI", "Сорох хавхлага"], ["vE", "Гаргах хавхлага"], ["plug", "Лаа"], ["camI", "Газ хуваарилах гол"], ["crank", "Тахир гол"], ["intake", "Холимог орно"], ["exh", "Шатсан хий гарна"], ["piston", "Бүлүүр"], ["rod", "Холбогч"]]) lab(t, SL[k], "cyl", { px: 13, off: [0, 0, 0] });
  const sm = { px: 12, off: [0, 0, 0], bg: false }; lab("ДМЦ", SL.tdc, "cyl", sm); lab("ДоМЦ", SL.bdc, "cyl", sm); lab("S = 86 мм", SL.stroke, "cyl", sm);
  W.noPickFx(); W.shadowDiet();
  const infoObj = new T.Object3D(); V.root.add(infoObj);
  const info = lab(" ", infoObj, "info", { px: 14, prio: 9, off: [0, 0.06, 0], bg: "#7a3e06", bgOpacity: 0.92, line: "#ffd166" }); info.show(false);
  // харагдац
  const viewOf = (k) => { const v = VIEWS_OTTO.find((x) => x.k === k) || VIEWS_OTTO[0]; return fitView(V, v.dir, v.c, v.h, v.m); };
  const VR = viewReg(V, VIEWS_OTTO, viewOf); VR.reg();
  const fly = (k, sec = 1.3) => { try { const r = V.fly(viewOf(k), sec); if (r && r.catch) r.catch(() => {}); } catch {} };
  const hud = (html) => { try { V.hud(html || null, "tl"); } catch {} };
  // загвар
  const model = () => { cyc = cycleModel(clamp(fin(P.eps, 10), 6, 12), clamp(fin(P.ign, 15), 0, 40)); };
  const chartCfg = () => {
    const g = P.graph;
    if (g === "lift") X.chartCfg({ x: "φ, °", y: "Өргөлт h, мм", type: "line", logy: false, xr: [0, 720], yr: [0, 10], series: [{ n: "Сорох хавхлага", c: "#0d9488" }, { n: "Гаргах хавхлага", c: "#b45309" }, { n: "Одоогийн φ", c: "#f97316" }] });
    else if (g === "pphi") X.chartCfg({ x: "φ, °", y: "p, бар", type: "line", logy: false, xr: [0, 720], yr: null, series: [{ n: "Цилиндрийн даралт", c: "#2563eb" }, { n: "Одоогийн цэг", c: "#f97316" }] });
    else X.chartCfg({ x: "V, см³", y: "p, бар", type: "line", logy: g === "pvlog", xr: null, yr: null, series: [{ n: "p–V (1-р цилиндр)", c: "#2563eb" }, { n: "Одоогийн цэг", c: "#f97316" }] });
    const pts = [];
    if (g === "lift") { const a = [], b = []; for (let i = 0; i <= 720; i += 4) { a.push([i, +(liftI(i) * 1000).toFixed(3)]); b.push([i, +(liftE(i) * 1000).toFixed(3)]); } X.plotSet(0, a); X.plotSet(1, b); }
    else { for (let i = 0; i <= 720; i += 3) { const j = i % 720; pts.push(g === "pphi" ? [i, +cyc.p[j].toFixed(3)] : [+(cyc.V[j] * 1e6).toFixed(2), +cyc.p[j].toFixed(3)]); } X.plotSet(0, pts); }
    chartCur();
  };
  const chartCur = () => {
    const psi = wrap720(phi), i = Math.floor(psi) % 720, g = P.graph;
    if (g === "lift") X.plotSet(2, [[+psi.toFixed(1), 0], [+psi.toFixed(1), 10]]);
    else if (g === "pphi") X.plotSet(1, [[+psi.toFixed(1), +cyc.p[i].toFixed(3)]]);
    else X.plotSet(1, [[+(cyc.V[i] * 1e6).toFixed(2), +cyc.p[i].toFixed(3)]]);
  };
  const audio = () => { try { V.audio && V.audio.engine && V.audio.engine({ on: play, rpm: clamp(fin(P.n, 40), 10, 800), load: 0.55 }); } catch {} };
  const setPlay = (b) => { play = !!b; if (play) seek = null; X.act("play", { n: play ? "Зогсоох" : "Тоглуулах", icon: play ? "pause" : "play", on: play }); try { V.playing = play; } catch {} audio(); };
  const setView = (k, sec) => { view = VIEWS_OTTO.some((v) => v.k === k) ? k : "car"; fly(view, sec); };
  const nextStroke = () => { const cur = Math.floor((phi + 1e-6) / 180) * 180; seek = { from: phi, to: cur + 180, t: 0, dur: 1.5 }; play = false; X.act("play", { n: "Тоглуулах", icon: "play", on: false }); try { V.playing = false; } catch {} audio(); nexts++; if (nexts >= 4) X.step(3); };
  // бүс: камер аль хэсгийг харж байгаагаар ил байдлыг тохируулна (SGPro-ийн өөрийн товчоор шилжсэн ч ажиллана)
  const tv = new T.Vector3(), cp = new T.Vector3(), ec = new T.Vector3(ENG0[0], 0.55, 0);
  const detectZone = () => {
    const cc = V.cc; if (cc && cc.getTarget) cc.getTarget(tv); else tv.set(0, 0, 0);
    if (Math.abs(tv.x - CY.pos[0]) < 8) return "cyl";
    V.camera.getWorldPosition(cp);
    return cp.distanceTo(ec) < 1.7 || (tv.distanceTo(ec) < 0.5 && cp.distanceTo(ec) < 4.5) ? "eng" : "car";
  };
  const applyZone = (z) => {
    zone = z;
    W.car.visible = z !== "cyl"; S.group.visible = z === "cyl";
    const bodyOn = z === "car";
    for (const k of BODY_PIECES) W.parts[k].g.visible = bodyOn;
    for (const k of ["radiator", "strutFR", "wheelFR"]) W.parts[k].g.visible = z !== "eng";
    W.base.children.forEach((m) => { if (m.material === MT.inner) m.visible = bodyOn; });
    setEngineMode(z === "eng" ? (P.cut ? "cut" : "xray") : "solid");
    for (const g of ["car", "eng", "cyl"]) V.labelGroup && V.labelGroup(g, g === z);
    info.show(false); selKey = null; V.highlight && V.highlight(null);
    if (z === "eng") X.step(1); hudKey = "";
  };
  const updHud = () => {
    const psi = wrap720(phi), st = strokeOf(psi), i = Math.floor(psi) % 720;
    const sm = smallStage(V);
    let key = zone + st + (stepMode ? 1 : 0) + (selKey || "") + (sm ? "s" : ""), html = "";
    if (sm) { // утас: 3D шошго ба хажуугийн самбар дэлгэрэнгүйг өгнө — HUD зөвхөн ажлын дараалал, сонгосон эд анги
      if (zone === "eng") { const seq = [0, 2, 3, 1].map((c) => `<span style="background:${STROKE_C[strokeOf(psi - FIRE[c])]};color:#0f172a;font-weight:800">&nbsp;${c + 1}&nbsp;</span>`).join(" "); key += seq; html = `<div>Ажлын дараалал ${seq}</div>`; }
      if (selKey && INFO[selKey]) html += `<div><b>${INFO[selKey][0]}</b> — ${INFO[selKey][1]}</div>`;
      if (key !== hudKey) { hudKey = key; hud(html); }
      return;
    }
    if (zone === "cyl") {
      html = `<div style="font-weight:800;font-size:15px;color:${STROKE_C[st]}">${STROKE[st]}</div><div style="margin-top:4px;line-height:1.35">${STROKE_TXT[st][0]}</div>` + (stepMode ? `<div style="margin-top:4px;opacity:.8">${STROKE_TXT[st][1]}</div>` : "");
    } else if (zone === "eng") {
      const seq = [0, 2, 3, 1].map((c) => { const s2 = strokeOf(psi - FIRE[c]); return `<span style="background:${STROKE_C[s2]};color:#0f172a;font-weight:800">&nbsp;${c + 1} · ${SHORT[s2]}&nbsp;</span>`; }).join(" ");
      key += seq; html = `<div style="font-weight:800">Ажлын дараалал 1 – 3 – 4 – 2</div><div style="margin-top:3px">${seq}</div><div style="margin-top:3px;opacity:.85">Тахир голын 2 эргэлтэд (720°) цилиндр бүр нэг удаа ажлын такт хийнэ — 180° тутам нэг цилиндр.</div>`;
    } else html = `<div style="font-weight:800">Тунгалаг их биетэй седан</div><div style="margin-top:3px;opacity:.9">Хөдөлгүүр урд, хурдны хайрцаг → кардан → хойд тэнхлэг (хойд хөтлөгч). Эд анги дээр дарж үүргийг нь уншаарай.</div>`;
    if (selKey && INFO[selKey]) html += `<div style="margin-top:6px;padding-top:6px;border-top:1px solid rgba(255,255,255,.25)"><b>${INFO[selKey][0]}</b><br>${INFO[selKey][1]}</div>`;
    if (key !== hudKey) { hudKey = key; hud(html); }
    void i;
  };
  if (V.pick) V.pick((obj) => {
    if (!obj) { selKey = null; info.show(false); V.highlight && V.highlight(null); hudKey = ""; return; }
    let k = obj.userData.pick; if (zone === "car") k = W.partOf(obj) || k; if (k === "c_gas" || !INFO[k]) { if (k !== "c_gas") k = W.partOf(obj) || k; }
    if (!INFO[k]) return;
    selKey = k; hudKey = "";
    const tgt = zone === "car" && W.parts[k] ? W.parts[k].g : obj;
    V.highlight && V.highlight(tgt);
    anchorOn(tgt, infoObj); info.set(INFO[k][0]); info.show(true);
    if (zone === "car") X.step(0);
  });
  const I = {
    title: "Дөрвөн тактын Отто хөдөлгүүр: машин дахь байрлал, механизм, нэг цилиндрийн ажлын цикл",
    goal: "Тунгалаг их биетэй суудлын машинд <b>хөдөлгүүр, хүч дамжуулга, явах эд анги</b>-ийн байрлалыг танин мэдэж; 4 цилиндрт DOHC хөдөлгүүрийн зүсэлтээр <b>тахир гол – холбогч – бүлүүр</b>, <b>газ хуваарилах механизм</b>, ажлын дараалал <b>1-3-4-2</b>-ыг ажиглах; нэг цилиндрийн том зүсэлтээр <b>сорох, шахах, ажлын, гаргах</b> тактад хийн төлөв, хавхлагын фаз, даралтын өөрчлөлтийг <b>p–V диаграмм</b>-тай холбож тайлбарлах.",
    kit: ["Тунгалаг их биетэй седан (хойд хөтлөгч, 4.52 м)", "1.8 л, 4 цилиндрт шугаман DOHC хөдөлгүүр, B × S = 86 × 86 мм", "Нэг цилиндрийн 3:1 томруулсан зүсэлттэй загвар", "Цилиндрийн даралтын загвар ба p–V, p–φ диаграмм"],
    theory: "<p><b>Кинематик:</b> бүлүүрийн ДМЦ-ээс хойших шилжилт x(φ) = r(1 − cos φ) + l(1 − √(1 − λ²sin²φ)), λ = r/l = 43/143.5 ≈ 0.30; эзэлхүүн V(φ) = V<sub>c</sub> + πB²/4 · x(φ), ажлын эзэлхүүн V<sub>h</sub> = πB²S/4 ≈ 500 см³, шаталтын камерын эзэлхүүн V<sub>c</sub> = V<sub>h</sub>/(ε − 1).</p>" +
      "<p><b>Дөрвөн такт = 720°:</b> 1. Сорох (0°–180°), 2. Шахах (180°–360°), 3. Ажлын буюу тэлэлт (360°–540°), 4. Гаргах (540°–720°). Газ хуваарилах гол тахир голоос <b>2 дахин удаан</b> эргэнэ (цагийн ремень 2 : 1).</p>" +
      "<p><b>Хавхлагын фаз:</b> сорох нээгдэх IVO = ДМЦ-ээс 10° өмнө, хаагдах IVC = ДоМЦ-ээс 40° дараа; гаргах нээгдэх EVO = ДоМЦ-ээс 40° өмнө, хаагдах EVC = ДМЦ-ээс 10° дараа. Хоцорч хаагдах нь хийн инерцээр цилиндрийг илүү дүүргэнэ; давхцал (20°) нь шатсан хийг сайн цэвэрлэнэ.</p>" +
      "<p><b>Даралтын загвар:</b> шахалт политроп pV<sup>n</sup> = const, n ≈ 1.33; шаталт Вибегийн хуулиар x<sub>b</sub> = 1 − exp[−5((φ − φ<sub>s</sub>)/Δφ)³], Δφ = 55°; термодинамикийн 1-р хууль dp = −γp·dV/V + (γ − 1)·dQ/V.</p>" +
      "<p><b>Онолын (Отто циклийн) АҮК:</b> η<sub>t</sub> = 1 − 1/ε<sup>γ−1</sup>, γ = 1.4 (ε = 10 үед ≈ 60 %). Бодит индикатор АҮК η<sub>i</sub> = ∮p·dV / (m<sub>f</sub>H<sub>u</sub>) нь шаталтын хугацаа, дулааны алдагдал, хийн солилцооны ажлаас болж бага (≈ 35–40 %).</p>" +
      "<p><b>Асаалтын урьдчилгаа θ:</b> шаталт ~55° үргэлжилдэг тул оч ДМЦ-ээс өмнө үсэрнэ. Хэт эрт — шахалтын эсрэг ажил, тогшилт; хэт оройтвол — даралтын оргил хоцорч ажил буурна.</p>",
    safety: "Ажиллаж буй хөдөлгүүрийн эргэх дамар, ремень, сэнсэнд гар, хувцас бүү ойртуул; яндан, коллектор 600 °C-аас халуун. Битүү байранд CO хордлогоос сэргийлж яндан соруулна.",
    steps: ["«Машин» харагдацаар тунгалаг их бие доторх хөдөлгүүр, хурдны хайрцаг, явах эд ангийг танин мэдэх (эд анги дээр дарж үүргийг нь унших)",
      "«Хөдөлгүүр» харагдацад зүсэлтээр тахир гол, бүлүүр, холбогч, газ хуваарилах гол, хавхлагыг ажиглаж ажлын дараалал 1-3-4-2-ыг тогтоох",
      "«Цилиндр» харагдацад удаан эргэлтээр хавхлага хэзээ нээгдэж хаагдах, хийн өнгө, даралт хэрхэн өөрчлөгдөхийг 2 эргэлт (720°) ажиглах",
      "«Дараагийн такт» товчоор 4 тактыг алхам алхмаар туулж, такт бүрийн тайлбарыг унших",
      "Шахалтын харьцаа ε-ийг өөрчилж p–V диаграмм ба онолын АҮК-ийн өөрчлөлтийг харьцуулах",
      "Асаалтын урьдчилгаа θ-г өөрчилж хамгийн их индикатор АҮК өгөх өнцгийг олох"],
    params: [
      { k: "n", n: "Тахир голын эргэлт", u: "эрг/мин", min: 10, max: 800, step: 10, v: 40 },
      { k: "eps", n: "Шахалтын харьцаа ε", min: 6, max: 12, step: 0.5, v: 10 },
      { k: "ign", n: "Асаалтын урьдчилгаа θ (ДМЦ-ээс өмнө)", u: "°", min: 0, max: 40, step: 1, v: 15 },
      { k: "body", n: "Их биеийн харагдах байдал", u: "%", min: 0, max: 100, step: 5, v: 35 },
      { k: "cut", n: "Хөдөлгүүрийн зүсэлт (унтраавал — тунгалаг)", bool: true, v: true },
      { k: "graph", n: "График", opts: [["pv", "p–V диаграмм"], ["pvlog", "p–V (логарифм даралт)"], ["pphi", "p–φ (тахир голын өнцөг)"], ["lift", "Хавхлагын өргөлт h(φ)"]], v: "pv" },
      { k: "lbl", n: "Шошго", bool: true, v: true },
    ],
    actions: [{ k: "play", n: "Тоглуулах", icon: "play", pri: true }, { k: "next", n: "Дараагийн такт", icon: "arrow" }, { k: "v_car", n: "Машин", icon: "eye" }, { k: "v_eng", n: "Хөдөлгүүр", icon: "eye" }, { k: "v_cyl", n: "Цилиндр", icon: "eye" }, { k: "v_step", n: "Алхам алхмаар", icon: "info" }],
    chart: { x: "V, см³", y: "p, бар", type: "line", series: [{ n: "p–V (1-р цилиндр)", c: "#2563eb" }, { n: "Одоогийн цэг", c: "#f97316" }] },
    view: { pos: [5, 2.8, 4.7], target: [0.25, 0.5, 0] },
    reset() {
      phi = 0; seek = null; stepMode = false; spun = 0; nexts = 0; model(); setPlay(false);
      W.setBodyOpacity(fin(P.body, 35)); W.bodyPick(fin(P.body, 35) >= 60); V.labels && V.labels(P.lbl !== false); chartCfg(); setView("car", 0); applyZone(detectZone()); place();
    },
    onParam(k, v) {
      if (k === "eps" || k === "ign") { model(); chartCfg(); X.step(k === "eps" ? 4 : 5); }
      else if (k === "graph") chartCfg();
      else if (k === "body") { W.setBodyOpacity(fin(v, 35)); W.bodyPick(fin(v, 35) >= 60); }
      else if (k === "cut") { if (zone === "eng") setEngineMode(v ? "cut" : "xray"); }
      else if (k === "lbl") V.labels && V.labels(!!v);
      else if (k === "n") audio();
    },
    onAction(k) {
      if (k === "play") { setPlay(!play); if (play) stepMode = false; }
      else if (k === "next") nextStroke();
      else if (k === "v_car" || k === "v_eng" || k === "v_cyl") { stepMode = false; setView(k.slice(2)); }
      else if (k === "v_step") { stepMode = true; setPlay(false); setView("cyl"); phi = Math.floor(phi / 180) * 180; seek = null; hudKey = ""; X.note("Алхам алхмаар: «Дараагийн такт» товчоор тактыг ахиулна"); }
    },
    tick(dt) {
      dt = Math.min(fin(dt, 0), 0.1);
      VR.tick();
      const z = detectZone(); if (z !== zone) applyZone(z);
      const n = clamp(fin(P.n, 40), 10, 800);
      let moved = 0;
      if (seek) { seek.t += dt; const u = sstep(seek.t / seek.dur), np = lerp(seek.from, seek.to, u); moved = np - phi; phi = np; if (seek.t >= seek.dur) { phi = seek.to; seek = null; } }
      else if (play) { moved = n * 6 * dt; phi += moved; }
      if (phi >= 720) { phi -= 720; if (seek) { seek.from -= 720; seek.to -= 720; } }
      if (moved > 0) { spun += moved; if (spun >= 720) { if (zone === "cyl") X.step(2); } }
      place();
      ptT += dt; if (moved > 0 && ptT > 0.1) { ptT = 0; chartCur(); }
    },
    read() {
      const psi = wrap720(phi), i = Math.floor(psi) % 720, st = strokeOf(psi), x = pistonX(psi) * 1000;
      const fire = [0, 1, 2, 3].find((c) => strokeOf(psi - FIRE[c]) === 2);
      return [["Тахир голын өнцөг φ", nf(psi, 1), "°"], ["1-р цилиндрийн такт", STROKE[st]], ["Бүлүүрийн байрлал (ДМЦ-ээс)", nf(x, 1), "мм"],
        ["Сорох / гаргах хавхлагын өргөлт", `${nf(liftI(psi) * 1000, 2)} / ${nf(liftE(psi) * 1000, 2)}`, "мм"], ["Цилиндрийн даралт p", nf(cyc.p[i], 2), "бар"], ["Цилиндрийн эзэлхүүн V", nf(cyc.V[i] * 1e6, 0), "см³"],
        ["Эргэлт n", nf(play ? clamp(fin(P.n, 40), 10, 800) : 0, 0), "эрг/мин"], ["Ажлын такт хийж буй цилиндр", String(fire + 1)],
        ["Онолын АҮК η_t = 1 − 1/ε^0.4", nf(cyc.etaT * 100, 1), "%"], ["Индикатор АҮК η_i (загвар)", nf(cyc.etaI * 100, 1), "%"], ["Хамгийн их даралт p_max @ φ", `${nf(cyc.pm, 1)} @ ${nf(cyc.phm, 0)}°`, "бар"], ["Дундаж индикатор даралт IMEP", nf(cyc.imep, 2), "бар"]];
    },
    busy: () => play || !!seek,
    snap: () => ({ phi: +wrap720(phi).toFixed(2), pl: play, v: view, sm: stepMode }),
    load(s) {
      if (!s || typeof s !== "object") return;
      const ph = +s.phi; if (Number.isFinite(ph)) phi = wrap720(clamp(ph, -1e6, 1e6)); seek = null;
      if (typeof s.pl === "boolean" && s.pl !== play) setPlay(s.pl);
      stepMode = s.sm === true;
      if (typeof s.v === "string" && s.v !== view && VIEWS_OTTO.some((v) => v.k === s.v)) setView(s.v);
      hudKey = ""; place(); chartCur();
    },
    dispose() { try { V.audio && V.audio.engine && V.audio.engine({ on: false, rpm: 0, load: 0 }); } catch {} W.dispose(); },
  };
  function place() {
    E.update(phi, zone === "eng");
    if (zone === "cyl") {
      const r = S.update(phi, cyc, clamp(fin(P.ign, 15), 0, 40)), st = strokeOf(phi);
      if (lastLbl[4] !== STROKE[st]) { lastLbl[4] = STROKE[st]; stL.set(STROKE[st]); }
      void r;
    } else if (zone === "eng") {
      for (let c = 0; c < 4; c++) { const t = `${c + 1} · ${SHORT[strokeOf(phi - FIRE[c])]}`; if (lastLbl[c] !== t) { lastLbl[c] = t; cylL[c].set(t); } }
    }
    updHud();
  }
  return I;
}

/* ======================= туршилт 2: автомашины бүтэц — задлах, угсрах тоглоом ======================= */
const VIEWS_CAR = [{ k: "car", n: "Машин" }, { k: "ex", n: "Задарсан" }, { k: "game", n: "Талбай" }];
const CAR_DIR = { car: [3.6, 3.43, 4.85], ex: [3.6, 2.7, 4.85], game: [0.85, 4.3, 2.9] };
function carLab(X) {
  let mode = "view", ins = new Set(PARTS.map((p) => p.k)), err = 0, hints = 0, tm = 0, done = false, seed = 1, run = false, phi = 0, exT = null, sel = null, drag = null, hudKey = "", t0 = 0;
  const W = makeWorld(X, { title: "Автомашины бүтэц: задлах ба угсрах", cut: false, help: HELP_CAR, onPlay: (b) => toggleEngine(b == null ? !run : !!b) });
  const V = W.V, T = W.T, MT = W.MT, P = X.p, E = W.eng;
  const ghostMat = V.M.ghost("#3ee0a0", 0.3);
  // тоглоомын талбайн дэвсгэр: бүдэг тор, ирмэг рүүгээ уусна
  const mat = (() => {
    const c = document.createElement("canvas"); c.width = c.height = 512; const x = c.getContext("2d");
    x.fillStyle = "rgba(255,255,255,0.10)"; x.fillRect(0, 0, 512, 512); x.strokeStyle = "rgba(255,255,255,0.42)"; x.lineWidth = 2;
    for (let i = 0; i <= 512; i += 512 / 20) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 512); x.moveTo(0, i); x.lineTo(512, i); x.stroke(); }
    x.globalCompositeOperation = "destination-in"; const g = x.createRadialGradient(256, 256, 40, 256, 256, 256); g.addColorStop(0, "rgba(0,0,0,1)"); g.addColorStop(0.7, "rgba(0,0,0,0.55)"); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(0, 0, 512, 512);
    const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 4;
    const mm = new T.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, toneMapped: false, opacity: 0.55 }); mm.userData.own = true;
    const m = new T.Mesh(new T.PlaneGeometry(1, 1), mm); m.rotation.x = -Math.PI / 2; m.position.y = 0.003; m.userData.noPick = true; m.userData.noShadow = true; m.userData.noBounds = true; V.root.add(m); return m;
  })();
  const slots = {}, ghosts = {}, tw = [];
  const tv = new T.Vector3(), tv2 = new T.Vector3();
  // шошго (томоохон эд анги)
  const lab = (t, k, off) => W.label(t, W.parts[k].g, { group: "car", off, px: 13 });
  lab("Хөдөлгүүр", "engine", [0, 0.38, 0]); lab("Радиатор", "radiator", [0.05, 0.25, 0]); lab("Хурдны хайрцаг", "gearbox", [0, 0.2, 0]); lab("Кардан ба хойд тэнхлэг", "driveline", [0, 0.25, 0]);
  lab("Яндан", "exhaust", [0, 0.15, 0]); lab("Түлшний сав", "fuelTank", [0, 0.25, 0]); lab("Жолооны механизм", "steering", [0, 0.35, 0]); lab("Аккумлятор", "battery", [0, 0.15, 0]); lab("Их бие", "body", [0, 0.75, 0]);
  W.noPickFx(); W.shadowDiet();
  const floor = (big) => { try { V.ground({ size: big ? [9.6, 9.4] : [7, 7] }); } catch {} };
  const syncBodyPick = () => W.bodyPick(mode !== "view" || fin(P.body, 40) >= 60);
  const infoObj = new T.Object3D(); V.root.add(infoObj);
  const info = W.label(" ", infoObj, { group: "info", px: 14, prio: 9, off: [0, 0.06, 0], bg: "#7a3e06", bgOpacity: 0.92, line: "#ffd166" }); info.show(false);
  // харагдац: машин, задарсан (бүх эд ангийн задарсан байрлалын хүрээ), талбай (шалан дээрх байрлалуудын хүрээ)
  const bx = new T.Box3(), bp = new T.Box3(), bc = new T.Vector3(), bh = new T.Vector3();
  function boxView(k) {
    if (k === "car") return fitView(V, CAR_DIR.car, CAR_BOX.c, CAR_BOX.h, 0.97);
    bx.set(new T.Vector3(-2.35, 0, -0.95), new T.Vector3(2.35, 0.5, 0.95));
    for (const p of PARTS) {
      const q = W.parts[p.k]; if (k === "ex") tv.copy(q.home).add(tv2.set(p.ex[0], p.ex[1], p.ex[2])); else tv.copy(slots[p.k] || q.home);
      bp.setFromCenterAndSize(tv, q.size); bx.union(bp);
    }
    bx.getCenter(bc); bx.getSize(bh).multiplyScalar(0.5);
    if (k === "game") { mat.position.set(bc.x, 0.003, bc.z); mat.scale.set(bh.x * 2 + 1.6, bh.z * 2 + 1.6, 1); }
    return fitView(V, CAR_DIR[k] || CAR_DIR.car, [bc.x, k === "game" ? 0.2 : bc.y, bc.z], [bh.x, k === "game" ? 0.35 : bh.y, bh.z], k === "game" ? 0.98 : 0.95);
  }
  const matView = () => { if (mode === "view") { mat.position.set(0, 0.003, 0); mat.scale.set(7.2, 4.4, 1); } else boxView("game"); };
  const VR = viewReg(V, VIEWS_CAR, boxView);
  const fly = (k, sec = 1.3) => { try { const r = V.fly(boxView(k), sec); if (r && r.catch) r.catch(() => {}); } catch {} };
  const hud = (html) => { try { V.hud(html || null, "tl"); } catch {} };
  // шалан дээрх байрлал: их бие ард, бусад нь урд талын эгнээ ба хоёр захын баганад (тавиурын савлагаа); seed-ээр дарааллыг холино
  function layout() {
    const R = rng((seed * 2654435761) >>> 0), keys = PARTS.map((p) => p.k).filter((k) => k !== "body"), gap = 0.26;
    for (let i = keys.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [keys[i], keys[j]] = [keys[j], keys[i]]; }
    keys.sort((a, b) => (W.parts[b].size.x > 1.3) - (W.parts[a].size.x > 1.3));
    const put = (k, x, z) => { const p = W.parts[k]; slots[k] = new T.Vector3(x, p.home.y - p.minY + 0.004, z); };
    put("body", 0, -3.05);
    const zones = [{ x0: -3.95, x1: 3.95, z0: 1.35, z1: 4.2, dz: 1 }, { x0: 2.7, x1: 4.3, z0: 0.95, z1: -4.0, dz: -1 }, { x0: -4.3, x1: -2.7, z0: 0.95, z1: -4.0, dz: -1 }];
    for (const z of zones) { z.cx = z.x0; z.rz = z.z0; z.rd = 0; z.row = []; }
    const close = (z) => { const sh = (z.x1 - (z.cx - gap)) / 2; for (const k of z.row) slots[k].x += sh; z.row = []; };
    for (const k of keys) {
      const sx = W.parts[k].size.x, sz = W.parts[k].size.z; let ok = false;
      for (const z of zones) {
        if (sx > z.x1 - z.x0) continue;
        const nr = z.cx + sx > z.x1, rz = nr ? z.rz + z.dz * (z.rd + gap) : z.rz, far = rz + z.dz * sz;
        if (z.dz > 0 ? far > z.z1 : far < z.z1) continue;
        if (nr) { close(z); z.rz = rz; z.cx = z.x0; z.rd = 0; }
        put(k, z.cx + sx / 2, z.rz + z.dz * sz / 2); z.row.push(k); z.cx += sx + gap; z.rd = Math.max(z.rd, sz); ok = true; break;
      }
      if (!ok) put(k, (R() - 0.5) * 2, 4.6);
    }
    for (const z of zones) close(z);
    VR.reg();
  }
  const allowed = (k) => !ins.has(k) && PI_[k].deps.every((d) => ins.has(d));
  const removable = (k) => ins.has(k) && !PARTS.some((p) => ins.has(p.k) && p.deps.includes(k));
  const blockers = (k) => PARTS.filter((p) => ins.has(p.k) && p.deps.includes(k)).map((p) => p.n);
  const missing = (k) => PI_[k].deps.filter((d) => !ins.has(d)).map((d) => PI_[d].n);
  // сүнс (байрлах ёстой газрын тунгалаг дүрс) — хэрэгтэй үед нэг удаа нийлүүлж үүсгэнэ
  function ghostOf(k) {
    if (ghosts[k]) return ghosts[k];
    const p = W.parts[k], g = p.g, gs = [], inv = new T.Matrix4();
    const keep = g.position.clone(); g.position.set(0, 0, 0); g.updateMatrixWorld(true); inv.copy(g.matrixWorld).invert();
    g.traverse((m) => { if (m.isMesh && !m.isInstancedMesh && m.geometry && m.material !== MT.inner && m.material !== MT.lens) { const c = m.geometry.clone(); c.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, m.matrixWorld)); gs.push(W.K.prep(c)); } });
    g.position.copy(keep); g.updateMatrixWorld(true);
    const geo = W.K.merge(gs); gs.forEach((x) => x.dispose());
    const mesh = new T.Mesh(geo, ghostMat); mesh.position.copy(p.home); mesh.userData.pick = "ghost:" + k; mesh.renderOrder = 1; mesh.visible = false; W.car.add(mesh);
    return (ghosts[k] = mesh);
  }
  const setDrag = () => { for (const p of PARTS) { const on = mode === "build" && !ins.has(p.k); W.parts[p.k].g.traverse((m) => { if (m.isMesh) m.userData.drag = on; }); } };
  const refreshGhosts = () => { for (const p of PARTS) { const want = mode === "build" && !done && allowed(p.k); if (want) ghostOf(p.k).visible = true; else if (ghosts[p.k]) ghosts[p.k].visible = false; } };
  // байрлал
  function homeOf(k, out) {
    const p = W.parts[k]; out.copy(p.home);
    if (mode === "view") { const e = clamp(fin(P.ex, 0), 0, 1), d = p.def, u = sstep((e - d.ord * 0.075) / 0.475); out.x += d.ex[0] * u; out.y += d.ex[1] * u; out.z += d.ex[2] * u; }
    return out;
  }
  function placeAll() {
    for (const p of PARTS) { const g = W.parts[p.k].g; if (drag && drag.k === p.k) continue; if (tw.some((t) => t.k === p.k)) continue; if (ins.has(p.k)) homeOf(p.k, g.position); else g.position.copy(slots[p.k]); }
  }
  const tween = (k, to, dur, cb) => { for (let i = tw.length - 1; i >= 0; i--) if (tw[i].k === k) tw.splice(i, 1); tw.push({ k, from: W.parts[k].g.position.clone(), to: to.clone(), t: 0, dur, cb, arc: 0.35 + 0.1 * W.parts[k].size.length() }); };
  const pop = (k) => { try { V.audio && V.audio.click && V.audio.click(); } catch {} try { V.confetti && V.confetti(W.parts[k].home.clone()); } catch {} };
  const fmtT = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  const stars = () => { const n = PARTS.length, s = err + hints * 2 <= 1 && tm <= n * 12 ? 3 : err + hints * 2 <= 5 && tm <= n * 25 ? 2 : 1; return s; };
  function finish() {
    done = true; const st = stars(), what = mode === "build" ? "угсарлаа" : "задаллаа";
    X.result(`<b>${what === "угсарлаа" ? "Угсрах" : "Задлах"} тоглоом дууслаа!</b> ${PARTS.length} эд ангийг ${fmtT(tm)}-д ${what}. Алдаа: <b>${err}</b>, туслалцаа: <b>${hints}</b>. Үнэлгээ: <b style="color:#f59e0b">${"★".repeat(st)}${"☆".repeat(3 - st)}</b>` + (mode === "build" ? " — «Хөдөлгүүр асаах» товчоор шагналаа аваарай." : " — одоо «Угсрах тоглоом»-оор буцааж угсраарай."));
    X.step(mode === "build" ? 3 : 2); refreshGhosts(); setDrag(); actState(); hudKey = "";
  }
  function install(k, how) {
    if (!allowed(k)) return false;
    ins.add(k); sel = null; if (ghosts[k]) ghosts[k].visible = false; info.show(false); try { V.highlight(null); } catch {}
    tween(k, W.parts[k].home, how === "drag" ? 0.35 : 0.9, () => pop(k));
    setDrag(); refreshGhosts();
    if (ins.size === PARTS.length) finish(); else hudKey = "";
    return true;
  }
  function wrong(k, why) { err++; X.note(why, true); hudKey = ""; if (!ins.has(k) && slots[k]) tween(k, slots[k], 0.6); }
  function tryInstall(k, how) {
    if (ins.has(k)) return;
    if (allowed(k)) install(k, how);
    else wrong(k, `«${PI_[k].n}»-ийг суулгахаас өмнө: ${missing(k).join(", ")}`);
  }
  function tryRemove(k) {
    if (!ins.has(k) || done) return;
    if (!removable(k)) { err++; X.note(`«${PI_[k].n}»-ийг салгахаас өмнө: ${blockers(k).join(", ")}`, true); hudKey = ""; return; }
    ins.delete(k); tween(k, slots[k], 0.9, () => { try { V.audio && V.audio.click && V.audio.click(); } catch {} });
    if (!ins.size) finish(); else hudKey = "";
  }
  function start(m) {
    seed = (seed * 1103515245 + 12345) % 2147483647 || 7; layout();
    mode = m; done = false; err = 0; hints = 0; tm = 0; sel = null; drag = null; tw.length = 0; X.setParam("ex", 0); X.result(null);
    if (run) toggleEngine(false);
    ins = new Set(m === "build" ? [] : PARTS.map((p) => p.k));
    placeAll(); setDrag(); refreshGhosts(); actState(); syncBodyPick(); floor(true); matView(); fly("game"); hudKey = "";
    X.note(m === "build" ? "Эд ангийг чирж (эсвэл дарж, дараа нь тунгалаг байрлал дээр нь дарж) суулгана. Тунгалаг ногоон дүрс — одоо суулгаж болох байрлал." : "Эд анги дээр зөв дарааллаар дарж салгана: юу юунаас өмнө салах вэ?");
  }
  function stopGame() { mode = "view"; done = false; ins = new Set(PARTS.map((p) => p.k)); tw.length = 0; sel = null; drag = null; placeAll(); setDrag(); refreshGhosts(); actState(); syncBodyPick(); floor(false); matView(); hudKey = ""; }
  const ENGINE_NEED = ["engine", "gearbox", "radiator", "airFilter", "battery", "exhaust", "fuelTank"];
  function toggleEngine(on) {
    if (on) { const miss = ENGINE_NEED.filter((k) => !ins.has(k)); if (miss.length) { X.note("Хөдөлгүүр асахгүй — дутуу: " + miss.map((k) => PI_[k].n).join(", "), true); on = false; } }
    run = !!on; X.act("start", { n: run ? "Хөдөлгүүр унтраах" : "Хөдөлгүүр асаах", on: run }); try { V.playing = run; } catch {}
    try { V.audio && V.audio.engine && V.audio.engine({ on: run, rpm: 850, load: 0.15 }); } catch {}
    if (run && ins.size === PARTS.length) X.step(4);
  }
  function actState() {
    X.act("build", { n: mode === "build" && !done ? "Угсрах тоглоомыг дуусгах" : "Угсрах тоглоом", on: mode === "build" && !done });
    X.act("strip", { n: mode === "strip" && !done ? "Задлах тоглоомыг дуусгах" : "Задлах тоглоом", on: mode === "strip" && !done });
    X.act("hint", { disabled: !(mode !== "view" && !done) }); X.act("place", { disabled: !(mode !== "view" && !done) });
  }
  function hint() {
    if (mode === "view" || done) return;
    const k = mode === "build" ? PARTS.map((p) => p.k).find(allowed) : PARTS.map((p) => p.k).find(removable);
    if (!k) return; hints++;
    if (mode === "build") install(k, "hint"); else tryRemove(k);
    X.note(`Туслалцаа: «${PI_[k].n}» (+1)`);
  }
  // чирэх: шалны хавтгайд, ойртуулахад соронз мэт сууна
  // чирэх: шалны хавтгайд, ойртуулахад соронз мэт сууна. Байрлалыг тоглоомын талбайгаар хязгаарлана (тэнгэрийн хаяа руу чирэхэд алга болохгүй).
  const FX = 4.9, FZ = 4.8, okP = (p) => !!p && Number.isFinite(p.x) && Number.isFinite(p.z);
  const dragTo = (d, g, p) => g.position.set(clamp(p.x + d.off.x, -FX, FX), d.y + 0.12, clamp(p.z + d.off.z, -FZ, FZ));
  if (V.drag) V.drag((ph, obj, p) => {
    // end/cancel-ийг хамгаалалтаас өмнө: drag үргэлж цэвэрлэгдэж, эд анги «агаарт» гацахгүй
    if (ph === "end" || ph === "cancel") {
      const d = drag; drag = null; if (!d) return;
      const k = d.k, g = W.parts[k].g; hudKey = "";
      if (ins.has(k)) return; // хамтрагчийн load-оор аль хэдийн суусан — placeAll байранд нь тавина
      if (ph === "cancel" || mode !== "build" || done) { g.position.copy(slots[k]); return; }
      if (okP(p)) dragTo(d, g, p);
      const home = W.parts[k].home; tv.set(g.position.x, 0, g.position.z); tv2.set(home.x, 0, home.z);
      let near = tv.distanceTo(tv2) < Math.max(0.42, 0.18 * W.parts[k].size.length());
      if (!near && V.screenDist) try { near = V.screenDist(g.position, home) < 48; } catch {}
      if (near) tryInstall(k, "drag"); else { g.position.y = slots[k].y; slots[k].set(g.position.x, slots[k].y, g.position.z); }
      return;
    }
    if (mode !== "build" || done) { drag = null; return ph === "start" ? false : undefined; }
    if (ph === "start") {
      const k = obj ? W.partOf(obj) : null; if (!k || ins.has(k) || !okP(p)) return false;
      const g = W.parts[k].g; drag = { k, off: new T.Vector3(g.position.x - p.x, 0, g.position.z - p.z), y: slots[k].y }; sel = k; hudKey = ""; showInfo(k);
    } else if (ph === "move" && drag) {
      if (ins.has(drag.k)) { drag = null; return; } // чирэлтийн дундуур хамтрагч суулгасан
      if (okP(p)) dragTo(drag, W.parts[drag.k].g, p);
    }
  }, { plane: "ground" });
  function showInfo(k) { const g = W.parts[k] ? W.parts[k].g : null; if (!g) return; anchorOn(g, infoObj); info.set(PI_[k].n); info.show(true); V.highlight && V.highlight(g); }
  if (V.pick) V.pick((obj) => {
    if (!obj) { sel = null; info.show(false); V.highlight && V.highlight(null); hudKey = ""; return; }
    const pk = obj.userData.pick || "";
    if (pk.startsWith("ghost:")) { const k = pk.slice(6); if (mode === "build" && sel && !ins.has(sel)) { if (sel === k) tryInstall(k, "click"); else wrong(sel, `Энэ байрлал «${PI_[sel].n}»-д тохирохгүй — «${PI_[k].n}»-ийн байр`); } return; }
    const k = W.partOf(obj) || (pk === "base" ? null : null);
    if (!k) { if (pk === "base") { sel = null; info.set(INFO.base[0]); anchorOn(W.base, infoObj); info.show(true); hudKey = ""; } return; }
    sel = k; hudKey = ""; showInfo(k); X.step(0);
    if (mode === "strip" && !done) tryRemove(k);
  });
  function updHud() {
    const sm = smallStage(V), key = [mode, ins.size, err, hints, Math.floor(tm), done, sel, run, sm].join("|"); if (key === hudKey) return; hudKey = key;
    let h = "";
    if (sm) { // утас: нэг мөр
      if (mode !== "view") h = `<div><b>${mode === "build" ? ins.size : PARTS.length - ins.size}/${PARTS.length}</b> · ${fmtT(tm)} · алдаа <b>${err}</b>${done ? ` · <span style="color:#fbbf24">${"★".repeat(stars())}${"☆".repeat(3 - stars())}</span>` : ""}</div>`;
      if (sel && PI_[sel]) h += `<div><b>${PI_[sel].n}</b> — ${PI_[sel].d}</div>`;
      hud(h); return;
    }
    if (mode === "build" || mode === "strip") {
      const nxt = mode === "build" ? PARTS.filter((p) => allowed(p.k)).map((p) => p.n) : PARTS.filter((p) => removable(p.k)).map((p) => p.n);
      h = `<div style="font-weight:800">${mode === "build" ? "Угсрах тоглоом" : "Задлах тоглоом"} · ${mode === "build" ? ins.size : PARTS.length - ins.size}/${PARTS.length}</div><div style="margin-top:3px">Хугацаа <b>${fmtT(tm)}</b> · Алдаа <b>${err}</b> · Туслалцаа <b>${hints}</b></div>` +
        (done ? `<div style="margin-top:4px;color:#fbbf24;font-weight:800">${"★".repeat(stars())}${"☆".repeat(3 - stars())} Дууслаа!</div>` : `<div style="margin-top:4px;opacity:.85">Одоо ${mode === "build" ? "суулгаж" : "салгаж"} болох: ${nxt.length}</div>`);
    } else h = `<div style="font-weight:800">Автомашины бүтэц</div><div style="margin-top:3px;opacity:.9">«Задралын зэрэг» гулсуураар задалж, эд анги дээр дарж үүргийг нь уншаарай.</div>`;
    if (sel && PI_[sel]) h += `<div style="margin-top:6px;padding-top:6px;border-top:1px solid rgba(255,255,255,.25)"><b>${PI_[sel].n}</b><br>${PI_[sel].d}${PI_[sel].deps.length ? `<br><span style="opacity:.8">Өмнө нь суусан байх: ${PI_[sel].deps.length > 4 ? "бүх доод эд анги" : PI_[sel].deps.map((d) => PI_[d].n).join(", ")}</span>` : ""}</div>`;
    hud(h);
  }
  layout();
  const I = {
    title: "Автомашины бүтэц: том эд ангийг задлах, угсрах (дараалал, хамаарал)",
    goal: "Суудлын машины <b>24 том эд анги</b> — их бие, хаалга, капот, хөдөлгүүр, хурдны хайрцаг, кардан ба хойд тэнхлэг, радиатор, яндан, түлшний сав, жолооны механизм, стойк, дугуй — хаана байрлаж, юу хийдэг, ямар <b>дарааллаар угсарч задлагддаг</b>-ийг тоглоомоор эзэмших.",
    kit: ["Тунгалаг их биетэй седан (хойд хөтлөгч)", "24 салдаг эд анги, хамаарлын схем", "Угсрах ба задлах тоглоом (цаг, алдаа, од)"],
    theory: "<p><b>Угсрах дараалал</b> нь эд ангийн бэхэлгээ, хүрэх замаас хамаарна: доод тал (явах эд анги, хөдөлгүүр, хүч дамжуулга, түлш, яндан) → их бие → хаалга, капот, тээшний таг. Задлахдаа эсрэг дарааллаар.</p>" +
      "<p><b>Хүч дамжуулга</b> (хойд хөтлөгч): хөдөлгүүр → шүүр → хурдны хайрцаг → кардан гол → дифференциал → хагас тэнхлэг → хойд дугуй.</p>" +
      "<p><b>Явах эд анги:</b> урд Макферсон стойк (пүрш + амортизатор + эргэх тэнхлэг), хойд тасралтгүй тэнхлэг пүрштэй амортизатортой; дугуй стойк/ступицад бэхлэгдэнэ. <b>Жолоодлого:</b> хүрд → гол → рейк ба шүдэт араа → татлага → урд дугуй.</p>" +
      "<p><b>Хөдөлгүүр асахад</b> түлш (сав, насос), агаар (шүүгч), цахилгаан (аккумлятор), хөргөлт (радиатор), яндан, хүч дамжуулга бүгд бүрэн байх шаардлагатай.</p>",
    steps: ["Эд анги бүр дээр дарж нэр, үүргийг нь унших", "«Задралын зэрэг» гулсуур эсвэл «Задлах» товчоор машиныг задалж, эд ангийн байрлал, холбоог ажиглах",
      "«Задлах тоглоом»: эд ангиудыг зөв дарааллаар дарж салгах (эхлээд хаалга, капот, тээшний таг → их бие → …)", "«Угсрах тоглоом»: шалан дээрх эд ангийг чирж байранд нь суулгах (стойкгүйгээр дугуй суухгүй!)", "Бүрэн угсарсан машины «Хөдөлгүүр асаах»"],
    params: [
      { k: "ex", n: "Задралын зэрэг", min: 0, max: 1, step: 0.01, v: 0 },
      { k: "body", n: "Их биеийн харагдах байдал", u: "%", min: 0, max: 100, step: 5, v: 40 },
      { k: "lbl", n: "Шошго", bool: true, v: true },
      { k: "part", n: "Эд анги сонгох", opts: PARTS.map((p) => [p.k, p.n]), v: "engine" },
    ],
    actions: [{ k: "explode", n: "Задлах", icon: "shuffle", pri: true }, { k: "assemble", n: "Угсрах", icon: "reset" }, { k: "strip", n: "Задлах тоглоом", icon: "timer" }, { k: "build", n: "Угсрах тоглоом", icon: "timer" }, { k: "place", n: "Сонгосныг суулгах / салгах", icon: "check" }, { k: "hint", n: "Туслалцаа", icon: "info" }, { k: "start", n: "Хөдөлгүүр асаах", icon: "zap" }, { k: "v_car", n: "Машин", icon: "eye" }, { k: "v_ex", n: "Задарсан", icon: "eye" }],
    chart: null,
    view: { pos: [5, 2.8, 4.7], target: [0.25, 0.5, 0] },
    reset() { stopGame(); exT = null; if (run) toggleEngine(false); W.setBodyOpacity(fin(P.body, 40)); V.labels && V.labels(P.lbl !== false); fly("car", 0); actState(); placeAll(); updHud(); },
    onParam(k, v) {
      if (k === "ex") { exT = null; if (fin(v, 0) > 0.5) X.step(1); }
      else if (k === "body") { W.setBodyOpacity(fin(v, 40)); syncBodyPick(); }
      else if (k === "lbl") V.labels && V.labels(!!v);
      else if (k === "part" && PI_[v]) { sel = v; hudKey = ""; showInfo(v); }
    },
    onAction(k) {
      if (k === "place") { // гарнаас тоглох: «Эд анги сонгох» → суулгах/салгах (алдаа тоологдоно)
        const pk = PI_[P.part] ? P.part : null;
        if (!pk) return;
        if (mode === "build" && !done) { if (ins.has(pk)) X.note(`«${PI_[pk].n}» аль хэдийн суусан`); else tryInstall(pk, "click"); }
        else if (mode === "strip" && !done) { if (!ins.has(pk)) X.note(`«${PI_[pk].n}» аль хэдийн салсан`); else tryRemove(pk); }
        else X.note("Эхлээд «Угсрах тоглоом» эсвэл «Задлах тоглоом»-ыг эхлүүлнэ үү");
        hudKey = ""; return;
      }
      if (k === "explode" || k === "assemble") { if (mode !== "view") stopGame(); exT = { from: clamp(fin(P.ex, 0), 0, 1), to: k === "explode" ? 1 : 0, t: 0 }; if (k === "explode") { fly("ex"); X.step(1); } else fly("car"); }
      else if (k === "build" || k === "strip") { if (mode === k && !done) stopGame(); else start(k); }
      else if (k === "hint") hint();
      else if (k === "start") toggleEngine(!run);
      else if (k === "v_car" || k === "v_ex") fly(k.slice(2));
    },
    tick(dt) {
      dt = Math.min(fin(dt, 0), 0.1);
      VR.tick(); t0 += dt;
      if (mode === "build" && !done) ghostMat.opacity = 0.2 + 0.14 * Math.sin(t0 * 4.2);
      if (exT) { exT.t += dt / 2.2; const u = sstep(exT.t); X.setParam("ex", +lerp(exT.from, exT.to, u).toFixed(3)); if (exT.t >= 1) { X.setParam("ex", exT.to); exT = null; } }
      if ((mode === "build" || mode === "strip") && !done) tm += dt;
      for (let i = tw.length - 1; i >= 0; i--) {
        const w = tw[i], g = W.parts[w.k].g; w.t += dt / w.dur; const u = sstep(w.t);
        g.position.lerpVectors(w.from, w.to, u); g.position.y += Math.sin(Math.PI * Math.min(1, w.t)) * w.arc;
        if (w.t >= 1) { g.position.copy(w.to); tw.splice(i, 1); w.cb && w.cb(); }
      }
      placeAll();
      if (run) { phi += 300 * 6 * dt; if (phi > 7200) phi -= 7200; const eg = W.parts.engine.g; eg.position.y += Math.sin(phi * D2R * 2) * 0.0007; }
      E.update(phi, false);
      updHud();
    },
    read() {
      return [["Горим", mode === "build" ? "Угсрах тоглоом" : mode === "strip" ? "Задлах тоглоом" : "Үзэх / задрал"], ["Угсарсан эд анги", `${ins.size} / ${PARTS.length}`], ["Хугацаа", fmtT(tm)], ["Алдаа", String(err)], ["Туслалцаа", String(hints)],
        ["Үнэлгээ", done ? "★".repeat(stars()) + "☆".repeat(3 - stars()) : "—"], ["Хөдөлгүүр", run ? "ажиллаж байна (850 эрг/мин)" : "унтарсан"], ["Сонгосон", sel ? PI_[sel].n : "—"]];
    },
    busy: () => (mode !== "view" && !done) || run || !!exT || tw.length > 0,
    snap: () => ({ m: mode, i: PARTS.filter((p) => ins.has(p.k)).map((p) => p.i), e: err, h: hints, t: +tm.toFixed(1), d: done, s: seed, r: run }),
    load(s) {
      if (!s || typeof s !== "object") return;
      const m = ["view", "build", "strip"].includes(s.m) ? s.m : "view";
      const sd = Math.floor(fin(s.s, seed)); if (sd >= 1 && sd < 2147483647 && sd !== seed) { seed = sd; layout(); }
      mode = m; err = clamp(Math.floor(fin(s.e, 0)), 0, 9999); hints = clamp(Math.floor(fin(s.h, 0)), 0, 999); tm = clamp(fin(s.t, 0), 0, 360000); done = s.d === true && m !== "view";
      const list = Array.isArray(s.i) ? s.i.filter((x) => Number.isInteger(x) && x >= 0 && x < PARTS.length) : PARTS.map((p) => p.i);
      ins = new Set(m === "view" ? PARTS.map((p) => p.k) : list.map((x) => PARTS[x].k));
      // хүчинтэй чирэлтийг (1.2 сек тутмын load) тасалдуулахгүй; хүчингүй болсон бол цэвэрлэж placeAll байранд нь тавина
      if (drag && (m !== "build" || done || ins.has(drag.k))) drag = null;
      tw.length = 0; placeAll(); setDrag(); refreshGhosts(); actState(); syncBodyPick(); floor(m !== "view"); matView();
      if (typeof s.r === "boolean" && s.r !== run) toggleEngine(s.r);
      hudKey = "";
    },
    dispose() { try { V.audio && V.audio.engine && V.audio.engine({ on: false, rpm: 0, load: 0 }); } catch {} W.dispose(); },
  };
  return I;
}

L.sim("pro", (X, mode) => (mode === "car" ? carLab(X) : otto(X)));
})();
