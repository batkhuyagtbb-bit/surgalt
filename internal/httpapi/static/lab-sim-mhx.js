/* surgalt.mn — Лаборатори «Гидравлик уурхайн экскаватор»: CAT 6060, Liebherr R 9100 · R 9200 · R 9250 · R 9400 · R 9600, XCMG XE2000-ийн
   ангиллын сургалтын загварыг бүх үе шатаар (явах анги, эргэх тавцан ба хөдөлгүүр, гидравлик, ажлын тоноглол, цахилгаан, бүхээг)
   задлах/угсрах, засвар үйлчилгээний хэмжилт, бүтээмж · цилиндрийн хүч · насосны урсгал · автосамосвалын тохирлын тооцоо
   (mhx.c6060, mhx.r9100, mhx.r9200, mhx.r9250, mhx.r9400, mhx.r9600, mhx.xe2000). 3D — SGPro (lab-pro.js); задлах/угсрах — SGProAsm.
   Нэг параметрт бүтээгч (dims → D) + SPEC хүснэгт: хэмжээ (масс^⅓), түрэх/урвуу шанага, хөдөлгүүрийн тоо, эргүүлэх механизмын тоо,
   бүхээгийн өндөр, шатны төрөл, эсрэг жингийн хэлбэр, будаг.
   Координат (1 = 1 м): x — машины дагуу (+x урагш), y — дээш (газар y = 0), z — хөндлөн (+z баруун тал); эргэх тэнхлэг x = z = 0.
   Бүх хэмжээ, норм — сургалтын утга (үйлдвэрлэгчийн албан ёсны өгөгдөл биш). Санамсаргүй тоо ашиглахгүй. */
(() => {
"use strict";
const L = window.SGLab;
if (!L || !L.sim) return;

const TAU = Math.PI * 2, D2R = Math.PI / 180;
const nf = (v, d) => (Number.isFinite(v) ? v.toFixed(d) : "—");
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp2 = (a, c, t) => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t];
const add2 = (a, d, k = 1) => [a[0] + d[0] * k, a[1] + d[1] * k];
const dir2 = (deg) => [Math.cos(deg * D2R), Math.sin(deg * D2R)];
const nrm2 = (a, c) => { const dx = c[0] - a[0], dy = c[1] - a[1], l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l]; };
const perp = (d) => [-d[1], d[0]];

/* ======================= загварын хүснэгт (сургалтын ойролцоо утга) ======================= */
// m — ажлын масс т, V — шанага м³, fs — түрэх шанага, eng — хөдөлгүүрийн тоо, kw — нэг хөдөлгүүрийн чадал кВт, swd — эргүүлэх механизм,
// rz — бүхээгийн суурийн өндөр м, stair — inc (гидравлик налуу шат) | lad (эргэдэг шат), cw — эсрэг жингийн хэлбэр, будаг, тооцооны анхдагч
const SPEC = {
  c6060: { nm: "CAT 6060", cls: "≈570 т ангиллын", m: 570, V: 34, fs: true, eng: 2, kw: 1500, swd: 4, rz: 3.3, stair: "inc", cw: "box", stc: 2, bkc: 2,
    pc: "#f2b705", pc2: "#f2b705", cabc: "#f2b705", ec: "#e3a90a", uc: "#2c2f33", tc: 32, mt: 290, dc: 360 },
  r9100: { nm: "Liebherr R 9100", cls: "≈110 т ангиллын", m: 110, V: 7, fs: false, eng: 1, kw: 600, swd: 2, rz: 1.6, stair: "lad", cw: "round", stc: 1, bkc: 1,
    pc: "#f5c518", pc2: "#d9dcdf", cabc: "#eef0f1", ec: "#5d646b", uc: "#33363a", tc: 24, mt: 90, dc: 220 },
  r9200: { nm: "Liebherr R 9200", cls: "≈170 т ангиллын", m: 170, V: 11, fs: false, eng: 1, kw: 810, swd: 2, rz: 1.9, stair: "lad", cw: "round", stc: 1, bkc: 1,
    pc: "#f5c518", pc2: "#d9dcdf", cabc: "#eef0f1", ec: "#5d646b", uc: "#33363a", tc: 26, mt: 136, dc: 250 },
  r9250: { nm: "Liebherr R 9250", cls: "≈250 т ангиллын", m: 250, V: 15, fs: false, eng: 1, kw: 1120, swd: 3, rz: 2.2, stair: "inc", cw: "round", stc: 1, bkc: 2,
    pc: "#f5c518", pc2: "#d9dcdf", cabc: "#eef0f1", ec: "#5d646b", uc: "#33363a", tc: 28, mt: 180, dc: 280 },
  r9400: { nm: "Liebherr R 9400", cls: "≈340 т ангиллын", m: 340, V: 22, fs: false, eng: 1, kw: 1450, swd: 3, rz: 2.6, stair: "inc", cw: "round", stc: 1, bkc: 2,
    pc: "#f5c518", pc2: "#d9dcdf", cabc: "#eef0f1", ec: "#5d646b", uc: "#33363a", tc: 30, mt: 220, dc: 310 },
  r9600: { nm: "Liebherr R 9600", cls: "≈550 т ангиллын", m: 550, V: 34, fs: true, eng: 2, kw: 1120, swd: 4, rz: 3.0, stair: "inc", cw: "round", stc: 2, bkc: 2,
    pc: "#f5c518", pc2: "#d9dcdf", cabc: "#eef0f1", ec: "#5d646b", uc: "#33363a", tc: 32, mt: 290, dc: 350 },
  xe2000: { nm: "XCMG XE2000", cls: "≈200 т ангиллын", m: 200, V: 12, fs: false, eng: 1, kw: 900, swd: 2, rz: 2.0, stair: "lad", cw: "chamf", stc: 1, bkc: 1,
    pc: "#f0a21a", pc2: "#4a4e54", cabc: "#f0a21a", ec: "#6b7178", uc: "#2f3236", tc: 26, mt: 136, dc: 260 },
};

/* ======================= параметрт хэмжээ ======================= */
function dims(sp) {
  const s = Math.cbrt(sp.m / 340), w = Math.pow(s, 0.75), D = { s, w, sp, fs: !!sp.fs, ne: sp.eng };
  // явах анги
  D.Lt = 6.3 * s; D.G = 4.95 * w; D.Wp = 0.95 * s * (sp.fs ? 1.15 : 1); D.TH = 0.2 * s; D.tz = D.G / 2;
  D.spr = { x: -D.Lt / 2, y: 0.84 * s, r: 0.6 * s }; D.idl = { x: D.Lt / 2, y: 0.8 * s, r: 0.55 * s };
  D.rr = 0.24 * s; D.ry = D.TH + D.rr;
  const nr = Math.max(5, Math.round(D.Lt / 0.95)); D.rx = [];
  for (let i = 0; i < nr; i++) D.rx.push(-D.Lt / 2 + 0.8 * s + (i * (D.Lt - 1.5 * s)) / (nr - 1));
  D.cr = 0.17 * s; D.cx = [-D.Lt * 0.2, D.Lt * 0.2]; D.cy = 1.4 * s - D.cr;
  D.fY0 = 0.56 * s; D.fY1 = 1.1 * s; D.fW = Math.min(D.Wp * 0.62, 0.62 * s);
  D.cbY0 = 0.9 * s; D.cbY1 = 1.85 * s; D.cbX = 1.25 * s; D.cbZ = D.tz - D.fW / 2;
  D.ringR = 1.7 * s; D.ringY0 = 1.85 * s; D.ringY1 = 2.1 * s;
  // эргэх тавцан
  D.Yu = 2.1 * s; D.Yd = 2.55 * s; D.xF = 3.2 * s; D.xR = -6.0 * s; D.Wu = 2.95 * w;
  D.walk = 0.45 + 0.15 * s; D.zH = D.Wu - D.walk; D.Hh = 1.6 + 1.2 * s; D.yRoof = D.Yd + D.Hh;
  D.xH0 = D.xR + 1.35 * s; D.xH1 = -0.25 * s;
  // хөдөлгүүр, PTO, насос
  D.Le = 2.3 * s * (D.ne === 2 ? 0.94 : 1); D.We = 1.2 * s; D.He = 1.35 * s; D.yE = D.Yd + 0.32 * s;
  D.xE1 = D.xH1 - 0.95 * s; D.xE0 = D.xE1 - D.Le;
  D.zE = D.ne === 2 ? [-1.15 * w, 1.15 * w] : [-0.3 * w];
  // сав, хуваарилагч
  D.zT1 = D.zH; D.zT0 = Math.max(D.zT1 - 1.25 * s, 1.25 * s);
  D.swa = sp.swd >= 4 ? [40, 13, -13, -40] : sp.swd === 3 ? [33, 0, -33] : [33, -33]; D.swR = 1.42 * s;
  // бүхээг (хүний хэмжээ — масштабгүй)
  D.Wc = 1.55 + 0.3 * s; D.Lc = 2.15 + 0.25 * s; D.Hcb = 2.35; D.cabY = D.Yd + sp.rz;
  D.cabX1 = D.xF + 0.15; D.cabX0 = D.cabX1 - D.Lc; D.cabZ0 = -D.Wu - 0.05; D.cabZ1 = D.cabZ0 + D.Wc;
  // ажлын тоноглол
  attPose(D); attPts(D);
  return D;
}

// Тоноглолын байрлал (хажуугийн x-y хавтгай): F0 — сумын суурь, K — тохой, T — сумын үзүүр, B — шанагын хуруу
function attPose(D) {
  const s = D.s, V = D.sp.V;
  D.Wb = 1.3 * Math.cbrt(V) * (D.fs ? 1.05 : 1);            // шанагын өргөн
  if (!D.fs) {
    // урвуу шанага: хажуугийн профилийн (A0 талбай) хэмжээг багтаамжид тааруулна
    const P = BHP, A0 = Math.abs(area2(P)), sg = Math.sqrt((0.82 * V) / (D.Wb * A0));
    D.sg = sg; D.bkP = P.map((p) => [p[0] * sg, p[1] * sg]);
    const drop = -Math.min(...D.bkP.map((p) => p[1]));
    D.bw = 0.62 * s; D.bh0 = 0.55 * s; D.bh1 = 0.85 * s;         // сумын хагас өргөн, хагас өндөр (суурь, тохой)
    D.F0 = [2.45 * s, D.Yd + 1.0 * s];
    D.K = add2(D.F0, dir2(50), 5.3 * s); D.T = add2(D.K, dir2(-15), 4.1 * s);
    // ишний чиглэл: доош, бага зэрэг машин руу (−x); шанагын ёроол газарт тулна
    D.Ls = 4.4 * s; const by = drop + 0.02, dy = clamp((D.T[1] - by) / D.Ls, 0.3, 0.995);
    D.sd = [-Math.sqrt(1 - dy * dy), -dy];
    D.B = add2(D.T, D.sd, D.Ls); D.E = add2(D.T, D.sd, -1.35 * s);
  } else {
    // түрэх шанага: шал (y≈0) дээр, шанагын арын хананд иш холбогдоно
    const Hb = 1.08 * Math.cbrt(V) * 0.92, Lb = 1.12 * Math.cbrt(V);
    D.Hb = Hb; D.Lb = Lb; D.sg = 1;
    D.fsP = [[0, 0.22 * Hb], [0.16 * Lb, 0], [Lb, 0], [Lb + 0.1 * Lb, 0.12 * Hb], [0.86 * Lb, 0.78 * Hb], [0.55 * Lb, Hb], [0.06 * Lb, Hb]];
    D.bw = 0.7 * s; D.bh0 = 0.62 * s; D.bh1 = 0.7 * s;
    D.F0 = [2.35 * s, D.Yd + 1.15 * s]; D.Ls = 4.2 * s; D.Lbm = 6.0 * s;
    const sa = -75, B0y = 0.62 * Hb, Ty = B0y + D.Ls * Math.sin(-sa * D2R), al = Math.asin(clamp((Ty - D.F0[1]) / D.Lbm, -0.2, 0.95));
    D.T = add2(D.F0, [Math.cos(al), Math.sin(al)], D.Lbm); D.K = lerp2(D.F0, D.T, 0.55); D.K = add2(D.K, perp(nrm2(D.F0, D.T)), 0.35 * s);
    D.sd = dir2(sa); D.B = add2(D.T, D.sd, D.Ls); D.E = add2(D.T, D.sd, -1.1 * s);
    D.bk0 = [D.B[0] - 0.1 * Lb, D.B[1] - B0y];                    // шанагын арын доод булан
  }
  D.xAtt = Math.max(D.B[0], D.T[0]) + (D.fs ? D.Lb * 1.15 : 0.6 * D.sg);
}
// урвуу шанагын хажуугийн профиль (хуруу (0,0), 22 м³-д ойролцоо, дараа нь тааруулна): тэгш ёроол газарт, шүд машин руу
const BHP = [[0.32, 0.18], [0.62, -0.35], [0.7, -1.15], [0.55, -1.75], [0.12, -2.12], [-0.4, -2.2], [-1.65, -2.2], [-1.95, -2.02], [-0.82, -0.42]];
function area2(P) { let a = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; }

/* ======================= геометрийн хэрэгсэл ======================= */
function kit(V) {
  const T = V.THREE, G3 = window.SG3D || {}, hi = V.quality !== "lo";
  const q = (n) => Math.max(3, Math.round(n * (hi ? 1 : 0.6)));
  const mat = (p = [0, 0, 0], r = [0, 0, 0], s = 1) => new T.Matrix4().compose(new T.Vector3(p[0], p[1], p[2]), new T.Quaternion().setFromEuler(new T.Euler(r[0], r[1], r[2])),
    typeof s === "number" ? new T.Vector3(s, s, s) : new T.Vector3(s[0], s[1], s[2]));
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
  const merge = (gs) => V.merge(gs);
  // Ижил гадаргуун бүлгийн тунгалаг бус материалыг оройн өнгөөр нэг материалд нийлүүлнэ (зурах дуудлага цөөн)
  const VC = new Map(), noHook = T.Material.prototype.onBeforeCompile;
  function vcOf(m) {
    if (!m || !m.isMeshStandardMaterial || m.transparent || m.map || m.userData.keep || m.onBeforeCompile !== noHook || (m.emissive && m.emissive.getHex() !== 0)) return null;
    const r = m.roughness, mt = m.metalness, cls = m.bumpMap ? "cast" : m.isMeshPhysicalMaterial || (mt > 0.25 && mt <= 0.6) ? "paint" : mt > 0.6 ? (r < 0.12 ? "chrome" : "metal") : r < 0.7 ? "plastic" : "rubber";
    const key = cls + "|" + m.side;
    let c = VC.get(key);
    if (!c) {
      c = m.clone(); c.userData = { own: true, vc: true }; c.color.set(0xffffff); c.vertexColors = true;
      const P = { chrome: [0.08, 1], metal: [0.38, 1], paint: [0.5, 0.3], plastic: [0.6, 0], rubber: [0.88, 0] }[cls]; if (P) { c.roughness = P[0]; c.metalness = P[1]; }
      VC.set(key, c);
    }
    return c;
  }
  function flip(g) {
    if (g.index) { const a = g.index.array; for (let i = 0; i < a.length; i += 3) { const t = a[i + 1]; a[i + 1] = a[i + 2]; a[i + 2] = t; } g.index.needsUpdate = true; return g; }
    for (const k of Object.keys(g.attributes)) { const at = g.attributes[k], n = at.itemSize, a = at.array; for (let i = 0; i < at.count; i += 3) for (let c = 0; c < n; c++) { const t = a[(i + 1) * n + c];
      a[(i + 1) * n + c] = a[(i + 2) * n + c]; a[(i + 2) * n + c] = t; } at.needsUpdate = true; }
    return g;
  }
  class Bag {
    constructor() { this.L = new Map(); }
    add(mt, g, m) {
      if (m) { g.applyMatrix4(m); if (m.determinant() < 0) flip(g); }
      const h = prep(g); const vc = vcOf(mt);
      if (vc) { const n = h.attributes.position.count, a = new Float32Array(n * 3), c = mt.color; for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
        h.setAttribute("color", new T.BufferAttribute(a, 3)); mt = vc; }
      let l = this.L.get(mt); if (!l) this.L.set(mt, (l = [])); l.push(h); return this;
    }
    // материал бүрээр нэгтгэсэн [геометр, материал] жагсаалт — ажлын байр хооронд геометрийг хуваалцаж болно
    list() {
      const o = [];
      for (const [mt, gs] of this.L) {
        const g = gs.length === 1 ? gs[0] : merge(gs); if (gs.length > 1) gs.forEach((x) => x.dispose());
        g.computeBoundingSphere(); g.computeBoundingBox(); o.push([g, mt]);
      }
      this.L.clear(); return o;
    }
    bake(parent) { for (const [g, mt] of this.list()) parent.add(new T.Mesh(g, mt)); return parent; }
  }
  const box = (w, h, d) => new T.BoxGeometry(w, h, d);
  // бэвэлтэй хайрцаг: r < 1.5 см бол энгийн хайрцаг (харагдахгүй ялгаа, орой ×25 цөөн), 3 см-ээс бага бол 1 сегмент
  const rbox = (w, h, d, r = 0.01) => {
    const rr = Math.min(r, w / 2.01, h / 2.01, d / 2.01);
    return G3.RoundedBoxGeometry && rr >= 0.015 ? new G3.RoundedBoxGeometry(w, h, d, hi && rr >= 0.03 ? 2 : 1, rr) : new T.BoxGeometry(w, h, d);
  };
  const cyl = (rt, rb, h, seg = 24, open = false) => new T.CylinderGeometry(rt, rb, h, q(seg), 1, open);
  const cylX = (r, h, seg = 16) => cyl(r, r, h, seg).rotateZ(-Math.PI / 2);
  const cylZ = (r, h, seg = 16) => cyl(r, r, h, seg).rotateX(Math.PI / 2);
  const lathe = (pts, seg = 32) => new T.LatheGeometry(pts.map((p) => new T.Vector2(p[0], p[1])), q(seg));
  const torus = (R, r, rs = 8, ts = 32, arc = TAU) => new T.TorusGeometry(R, r, q(rs), q(ts), arc);
  const tube = (pts, r, seg = 24, rad = 8) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(p[0], p[1], p[2])), false, "centripetal"), q(seg), r, q(rad), false);
  function shape(pts, holes = []) { const s = new T.Shape(pts.map((p) => new T.Vector2(p[0], p[1]))); for (const h of holes) s.holes.push(new T.Path(h.map((p) => new T.Vector2(p[0], p[1])))); return s; }
  const circ = (cx, cy, r, n = 32) => { const o = []; for (let i = 0; i < n; i++) { const a = (TAU * i) / n; o.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return o; };
  const ext = (sh, depth, bev = 0.003, cs = 12) => new T.ExtrudeGeometry(sh, { depth, bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelSegments: 1, curveSegments: q(cs) })
    .translate(0, 0, -depth / 2);
  // хажуугийн (x, y) профиль, z дагуу зузаан, z0 төвтэй
  const prof = (pts, depth, z0 = 0, bev = 0.004) => ext(shape(pts), depth, bev).translate(0, 0, z0);
  // нээлттэй шугамын зузаан тууз (x, y): t — зүүн нормалын зүг
  function band(pts, t, depth, z0 = 0) {
    const n = pts.length, out = [], inn = [];
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], c = pts[Math.min(n - 1, i + 1)], d = nrm2(a, c), p = perp(d);
      out.push(pts[i]); inn.push([pts[i][0] + p[0] * t, pts[i][1] + p[1] * t]);
    }
    return prof(out.concat(inn.reverse()), depth, z0, 0.002);
  }
  const XZ = new T.Matrix4().makeRotationX(Math.PI / 2);
  // хэвтээ (x, z) хэлбэрийг y0-оос дээш h өндөртэй шахна
  const plan = (pts, y0, h, bev = 0.004) => ext(shape(pts), h, bev).applyMatrix4(XZ).translate(0, y0 + h / 2, 0);
  function poly(P, faces) {
    let cx = 0, cy = 0, cz = 0; for (const p of P) { cx += p[0]; cy += p[1]; cz += p[2]; } cx /= P.length; cy /= P.length; cz /= P.length;
    const out = [];
    for (const f of faces) {
      let nx = 0, ny = 0, nz = 0, fx = 0, fy = 0, fz = 0;
      for (let i = 0; i < f.length; i++) { const a = P[f[i]], b = P[f[(i + 1) % f.length]]; nx += (a[1] - b[1]) * (a[2] + b[2]); ny += (a[2] - b[2]) * (a[0] + b[0]); nz += (a[0] - b[0]) * (a[1] + b[1]);
        fx += a[0]; fy += a[1]; fz += a[2]; }
      fx /= f.length; fy /= f.length; fz /= f.length;
      const g = nx * (fx - cx) + ny * (fy - cy) + nz * (fz - cz) >= 0 ? f : f.slice().reverse();
      for (let i = 1; i < g.length - 1; i++) for (const j of [g[0], g[i], g[i + 1]]) out.push(P[j][0], P[j][1], P[j][2]);
    }
    const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.Float32BufferAttribute(out, 3)); geo.computeVertexNormals(); return geo;
  }
  const hexa = (P) => poly(P, [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]);
  const _up = new T.Vector3(0, 1, 0);
  function rodG(a, b, r0, r1 = r0, seg = 12) {
    const A = new T.Vector3(a[0], a[1], a[2]), d = new T.Vector3(b[0], b[1], b[2]).sub(A), l = d.length() || 1e-3;
    return cyl(r1, r0, l, seg).translate(0, l / 2, 0).applyQuaternion(new T.Quaternion().setFromUnitVectors(_up, d.normalize())).translate(A.x, A.y, A.z);
  }
  // хоёр цэгийн хоорондох тэгш өнцөгт огтлолтой дам (w — z, h — нормалын дагуу); a, b — (x, y, z)
  function beamG(a, b, w, h) {
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1e-3;
    return box(l, h, w).rotateZ(Math.atan2(dy, dx)).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  }
  function gearPts(n, r0, r1) {
    const P = [], st = TAU / n;
    for (let i = 0; i < n; i++) { const a = i * st; for (const [f, r] of [[-0.5, r0 + (r0 - r1) * 0.03], [-0.27, r0], [-0.13, r1], [0.13, r1], [0.27, r0]]) P.push([r * Math.cos(a + f * st), r * Math.sin(a + f * st)]); }
    return P;
  }
  // пүрш: a → b тэнхлэгийн дагуу мушгиа
  function helix(a, b, R, r, turns) {
    const A = new T.Vector3(...a), d = new T.Vector3(...b).sub(A), l = d.length(), u = d.clone().normalize();
    const e1 = new T.Vector3(0, 0, 1).cross(u); if (e1.lengthSq() < 1e-6) e1.set(1, 0, 0); e1.normalize(); const e2 = u.clone().cross(e1);
    const n = Math.max(12, Math.round(turns * (hi ? 14 : 8))), pts = [];
    for (let i = 0; i <= n; i++) { const t = i / n, f = t * turns * TAU, p = A.clone().addScaledVector(u, t * l).addScaledVector(e1, R * Math.cos(f)).addScaledVector(e2, R * Math.sin(f)); pts.push([p.x, p.y, p.z]); }
    return new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(p[0], p[1], p[2]))), n * 2, r, q(6), false);
  }
  const _b = new T.Box3(), _bb = new T.Box3();
  function grp(bag, name, extra = []) {
    const g = new T.Group(); g.name = name; if (bag) bag.bake(g); for (const o of extra) g.add(o);
    g.updateMatrixWorld(true); _bb.makeEmpty();
    g.traverse((m) => { if (!m.isMesh) return; if (m.isInstancedMesh) { m.computeBoundingBox(); _b.copy(m.boundingBox); } else { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      _b.copy(m.geometry.boundingBox); } _bb.union(_b.applyMatrix4(m.matrixWorld)); });
    const c = _bb.isEmpty() ? new T.Vector3() : _bb.getCenter(new T.Vector3());
    for (const ch of g.children) ch.position.sub(c);
    g.position.copy(c); return g;
  }
  return { T, hi, q, mat, Bag, prep, merge, box, rbox, cyl, cylX, cylZ, lathe, torus, tube, shape, circ, ext, prof, band, plan, XZ, poly, hexa, rodG, beamG, gearPts, helix, grp };
}

/* ======================= материал ======================= */
function mats(V, sp) {
  const M = V.M, T = V.THREE;
  const keep = (m) => { m.userData.own = true; m.userData.keep = true; return m; };
  const std = (c, r, mt, o = {}) => keep(new T.MeshStandardMaterial(Object.assign({ color: c, roughness: r, metalness: mt }, o)));
  const pnt = (c) => M.paint(c, { rough: 0.48, metal: 0.32, clear: 0.15 });
  const MT = {
    body: pnt(sp.pc), body2: pnt(sp.pc2), under: pnt(sp.uc), eng: pnt(sp.ec), black: M.plastic("#17191c", 0.62), dark: M.paint("#3a3e44", { rough: 0.55, metal: 0.35, clear: 0.05 }),
    // тунгалаг болох бүрхүүл: хөдөлгүүрийн тасалгаа ба бүхээгийн хавтан (тусдаа материал)
    shell: std(sp.pc, 0.5, 0.3), roofP: std(sp.pc, 0.5, 0.3), cabP: std(sp.cabc, 0.45, 0.3), amber: M.plastic("#ffb020", 0.3), cu: M.metal("#b87333", 0.35),
    vest: M.plastic("#ff6a13", 0.55), skin: M.plastic("#c8946a", 0.7),
    steel: M.steel(), iron: M.metal("#55595d", 0.55), bright: M.metal("#d5dade", 0.12), track: M.metal("#46494d", 0.62), wear: M.metal("#5f5a52", 0.7),
    rubber: M.rubber(), grate: M.metal("#3a3d40", 0.6), alu: M.alu(), rad: M.metal("#9aa2a8", 0.42), engD: M.metal("#3c4147", 0.5),
    glass: M.glass({ tint: "#b9d3e2", opacity: 0.3 }), lamp: M.plastic("#f4f6f8", 0.15), red: pnt("#c0262c"), green: pnt("#2f8f3c"), yel: pnt("#f4c20d"),
    seat: M.plastic("#25282c", 0.8), wood: M.plastic("#8b6a3e", 0.9), stand: pnt("#3f5f7a"), hook: pnt("#f2b705"), white: M.plastic("#e9ecef", 0.5),
    // систем (өнгөөр ялгах горимд өнгө солигдоно)
    hydH: std(0x1d2024, 0.8, 0), hydC: std(0x6b7178, 0.5, 0.4), elec: std(0x1a1c1f, 0.65, 0), elecC: std(0x7c838b, 0.5, 0.35),
    cool: std(0xa3abb1, 0.4, 0.8), coolH: std(0x24272b, 0.8, 0), fuel: std(new T.Color(sp.pc2).getHex(), 0.5, 0.3),
  };
  MT.flow = keep(new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }));
  MT.sysDef = { hydH: MT.hydH.color.getHex(), hydC: MT.hydC.color.getHex(), elec: MT.elec.color.getHex(), elecC: MT.elecC.color.getHex(), cool: MT.cool.color.getHex(),
    coolH: MT.coolH.color.getHex(), fuel: MT.fuel.color.getHex() };
  MT.sysOn = { hydH: 0xf97316, hydC: 0xfb8a3c, elec: 0xfacc15, elecC: 0xe9b308, cool: 0x3b82f6, coolH: 0x2563eb, fuel: 0x22c55e };
  return MT;
}

/* ======================= гинж (хажуугийн муруй, +x урагш) ======================= */
function trackPath(D) {
  const r = D.TH / 2, C = D.rx.map((x) => ({ x, y: D.ry, r: D.rr + r }));
  C.push({ x: D.idl.x, y: D.idl.y, r: D.idl.r + r });
  for (const x of D.cx.slice().reverse()) C.push({ x, y: D.cy, r: D.cr + r });
  C.push({ x: D.spr.x, y: D.spr.y, r: D.spr.r + r });
  const n = C.length, tg = [];
  for (let i = 0; i < n; i++) {
    const a = C[i], b = C[(i + 1) % n], dx = b.x - a.x, dy = b.y - a.y, Dd = Math.hypot(dx, dy), ux = dx / Dd, uy = dy / Dd, s = (a.r - b.r) / Dd, c = Math.sqrt(Math.max(0, 1 - s * s));
    const nx = c * uy + s * ux, ny = -c * ux + s * uy;
    tg.push({ p0: [a.x + a.r * nx, a.y + a.r * ny], p1: [b.x + b.r * nx, b.y + b.r * ny], an: Math.atan2(ny, nx) });
  }
  const seg = []; let len = 0;
  for (let i = 0; i < n; i++) {
    const a = C[i], ti = tg[(i + n - 1) % n], to = tg[i];
    let sw = to.an - ti.an; while (sw < -0.3) sw += TAU; while (sw > TAU - 0.3) sw -= TAU; if (sw < 0) sw = 0;
    seg.push({ c: a, a0: ti.an, L: a.r * sw }); len += a.r * sw;
    const l = Math.hypot(to.p1[0] - to.p0[0], to.p1[1] - to.p0[1]); seg.push({ p0: to.p0, p1: to.p1, L: l }); len += l;
  }
  return { seg, len };
}
function trackAt(P, s) {
  s = ((s % P.len) + P.len) % P.len;
  for (let i = 0; i < P.seg.length; i++) {
    const g = P.seg[i];
    if (s <= g.L || i === P.seg.length - 1) {
      if (g.c) { const f = g.a0 + s / g.c.r; return [g.c.x + g.c.r * Math.cos(f), g.c.y + g.c.r * Math.sin(f), f + Math.PI / 2]; }
      const t = g.L > 0 ? Math.min(1, s / g.L) : 0; return [g.p0[0] + (g.p1[0] - g.p0[0]) * t, g.p0[1] + (g.p1[1] - g.p0[1]) * t, Math.atan2(g.p1[1] - g.p0[1], g.p1[0] - g.p0[0])];
    }
    s -= g.L;
  }
  return [0, 0, 0];
}
// гинжний ул (shoe): орон нутгийн x — гинжний дагуу, +y — дотогш (дугуй тал), z — хөндлөн
function trackKit(K, D) {
  const T = K.T, P = trackPath(D), s = D.s, N = Math.max(12, Math.round(P.len / (0.42 * s))), st = P.len / N, w = D.Wp;
  const shoe = [K.box(st * 0.93, 0.075 * s, w).translate(0, -0.035 * s, 0), K.box(st * 0.2, 0.06 * s, w * 0.98).translate(-st * 0.18, -0.1 * s, 0),
    K.box(st * 0.12, 0.05 * s, w * 0.96).translate(st * 0.26, -0.095 * s, 0)];
  const link = [K.cylZ(0.055 * s, Math.min(w * 0.7, 0.62 * s), 10).translate(st * 0.47, 0.04 * s, 0), K.box(0.1 * s, 0.1 * s, 0.14 * s).translate(-st * 0.02, 0.07 * s, 0)];
  for (const z of [-1, 1]) link.push(K.box(st * 0.96, 0.09 * s, 0.075 * s).translate(0, 0.045 * s, z * 0.21 * s));
  const gS = K.merge(shoe.map(K.prep)), gL = K.merge(link.map(K.prep));
  const ax = new T.Vector3(0, 0, 1), one = new T.Vector3(1, 1, 1), q = new T.Quaternion();
  const mats = (z) => { const o = []; for (let i = 0; i < N; i++) { const [x, y, th] = trackAt(P, i * st); q.setFromAxisAngle(ax, th); o.push(new T.Matrix4().compose(new T.Vector3(x, y, z), q, one)); } return o; };
  return { gS, gL, mats, N, st, len: P.len };
}

/* ======================= явах анги ======================= */
const rz = (g, s) => g.rotateX((s * Math.PI) / 2);           // lathe-ийн тэнхлэг (y) → s·z
// төв рам (car body): X хэлбэрийн дам, бөгжний суурь
function cbodyInto(K, MT, D, b) {
  const s = D.s, U = MT.under, zi = D.tz - D.fW / 2;
  b.add(U, K.cyl(D.ringR * 0.92, D.ringR * 1.02, D.cbY1 - D.cbY0 - 0.12 * s, 40).translate(0, (D.cbY0 + D.cbY1) / 2 - 0.06 * s, 0));
  b.add(U, K.rbox(2.7 * s, 0.14 * s, 2.7 * s, 0.03 * s).translate(0, D.cbY1 - 0.07 * s, 0));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x0 = sx * 0.55 * s, x1 = sx * 1.25 * s, z0 = sz * 0.9 * s, z1 = sz * zi, w0 = 0.55 * s, w1 = 0.62 * s;
    b.add(U, K.hexa([[x0 - w0 / 2, D.cbY0, z0], [x0 + w0 / 2, D.cbY0, z0], [x1 + w1 / 2, D.fY0 + 0.06 * s, z1], [x1 - w1 / 2, D.fY0 + 0.06 * s, z1],
      [x0 - w0 / 2, D.cbY1 - 0.1 * s, z0], [x0 + w0 / 2, D.cbY1 - 0.1 * s, z0], [x1 + w1 / 2, D.fY1 + 0.08 * s, z1], [x1 - w1 / 2, D.fY1 + 0.08 * s, z1]]));
    b.add(MT.dark, K.rbox(w1 + 0.1 * s, D.fY1 - D.fY0 + 0.1 * s, 0.08 * s, 0.01).translate(x1, (D.fY0 + D.fY1) / 2 + 0.04 * s, z1 - sz * 0.04 * s));
    if (K.hi) for (let i = 0; i < 4; i++) b.add(MT.steel, K.cylZ(0.035 * s, 0.05 * s, 8).translate(x1 - w1 / 2 + 0.1 * s + i * (w1 - 0.2 * s) / 3, D.fY1 - 0.05 * s, z1 - sz * 0.09 * s));
  }
  b.add(MT.dark, K.rbox(1.6 * s, 0.06 * s, 1.6 * s, 0.02).translate(0, D.cbY0 + 0.03 * s, 0));
  b.add(U, K.lathe([[D.ringR * 0.78, 0], [D.ringR * 1.02, 0], [D.ringR * 1.02, 0.05 * s], [D.ringR * 0.78, 0.05 * s], [D.ringR * 0.78, 0]], 56).translate(0, D.cbY1, 0));
}
// эргэлтийн тулгуур бөгж: гадна цагираг, дотор шүдэт титэм, боолт
function ringInto(K, MT, D, b) {
  const s = D.s, R = D.ringR, y0 = D.ringY0, h = D.ringY1 - D.ringY0;
  b.add(MT.dark, K.lathe([[R * 0.84, 0], [R, 0], [R, h * 0.45], [R * 0.97, h * 0.5], [R, h * 0.55], [R, h], [R * 0.84, h], [R * 0.84, 0]], 64).translate(0, y0, 0));
  b.add(MT.steel, K.ext(K.shape(K.circ(0, 0, R * 0.85, 64), [K.gearPts(K.hi ? 96 : 60, R * 0.76, R * 0.72)]), h * 0.7, 0), K.mat([0, y0 + h * 0.4, 0]).multiply(K.XZ));
  b.add(MT.steel, K.torus(R * 0.985, 0.012 * s, 4, 64).rotateX(Math.PI / 2).translate(0, y0 + h * 0.5, 0));
  if (K.hi) for (let i = 0; i < 40; i++) { const a = (i * TAU) / 40; b.add(MT.steel, K.cyl(0.03 * s, 0.03 * s, 0.05 * s, 6).translate(R * 0.92 * Math.cos(a), y0 + h + 0.02 * s, R * 0.92 * Math.sin(a))); }
}
// төв эргэлтийн холбоос (rotary joint): тос, тосолгоо дамжуулах эргэх холбоос
function rjInto(K, MT, D, b) {
  const s = D.s, y0 = D.cbY1 - 0.55 * s, y1 = D.ringY1 + 0.5 * s;
  b.add(MT.hydC, K.lathe([[0.001, 0], [0.32 * s, 0], [0.32 * s, 0.25 * s], [0.26 * s, 0.3 * s], [0.26 * s, 0.75 * s], [0.18 * s, 0.8 * s], [0.18 * s, y1 - y0], [0.001, y1 - y0]], 28).translate(0, y0, 0));
  for (let i = 0; i < 5; i++) b.add(MT.steel, K.cyl(0.275 * s, 0.275 * s, 0.03 * s, 28).translate(0, y0 + 0.32 * s + i * 0.09 * s, 0));
  for (let i = 0; i < 6; i++) { const a = (i * TAU) / 6; b.add(MT.hydH, K.tube([[0.3 * s * Math.cos(a), y0 + 0.12 * s, 0.3 * s * Math.sin(a)], [0.55 * s * Math.cos(a), y0 + 0.05 * s, 0.55 * s * Math.sin(a)],
    [0.8 * s * Math.cos(a), y0 + 0.15 * s, 0.8 * s * Math.sin(a)]], 0.03 * s, 10, 6)); }
  for (let i = 0; i < 4; i++) { const a = (i * TAU) / 4 + 0.4; b.add(MT.steel, K.cylX(0.04 * s, 0.12 * s, 8).rotateY(-a).translate(0.2 * s * Math.cos(a), y1 - 0.25 * s, 0.2 * s * Math.sin(a))); }
}
// гинжний рам (track frame)
function tfInto(K, MT, D, b, sd) {
  const s = D.s, z = sd * D.tz, U = MT.under, xa = D.spr.x + 0.55 * s, xb = D.idl.x - 0.35 * s, yc = (D.fY0 + D.fY1) / 2, h = D.fY1 - D.fY0;
  b.add(U, K.rbox(xb - xa, h, D.fW, 0.04 * s).translate((xa + xb) / 2, yc, z));
  b.add(U, K.hexa([[xa - 0.5 * s, D.spr.y - 0.42 * s, z - D.fW * 0.55], [xa, D.fY0, z - D.fW * 0.5], [xa, D.fY0, z + D.fW * 0.5], [xa - 0.5 * s, D.spr.y - 0.42 * s, z + D.fW * 0.55],
    [xa - 0.5 * s, D.spr.y + 0.42 * s, z - D.fW * 0.55], [xa, D.fY1, z - D.fW * 0.5], [xa, D.fY1, z + D.fW * 0.5], [xa - 0.5 * s, D.spr.y + 0.42 * s, z + D.fW * 0.55]]));
  for (const k of [-1, 1]) b.add(U, K.box(0.7 * s, 0.1 * s, 0.06 * s).translate(D.idl.x - 0.55 * s, D.idl.y, z + k * (D.fW / 2 - 0.03 * s)));
  b.add(MT.dark, K.box(xb - xa - 0.3 * s, 0.05 * s, D.fW * 1.12).translate((xa + xb) / 2, D.fY1 + 0.02 * s, z));
  for (const x of D.cx) b.add(U, K.rbox(0.3 * s, D.cy - D.fY1, 0.26 * s, 0.02).translate(x, (D.cy + D.fY1) / 2, z));
  for (const x of D.rx) for (const k of [-1, 1]) b.add(U, K.box(0.26 * s, D.fY0 - D.ry + 0.08 * s, 0.07 * s).translate(x, (D.fY0 + D.ry) / 2 + 0.04 * s, z + k * 0.2 * s));
  if (K.hi) for (let i = 0; i < 6; i++) b.add(MT.steel, K.cylZ(0.03 * s, 0.03 * s, 6).translate(xa + 0.4 * s + i * (xb - xa - 0.8 * s) / 5, D.fY1 - 0.06 * s, z + sd * (D.fW / 2 + 0.01 * s)));
}
const RPF = (s) => [
  [0.07, -0.25], [0.2, -0.25], [0.2, -0.2], [0.24, -0.19], [0.24, -0.09], [0.205, -0.08], [0.205, 0.08], [0.24, 0.09], [0.24, 0.19], [0.2, 0.2], [0.2, 0.25], [0.07, 0.25]].map((p) => [p[0] * s, p[1] * s]);
function rolInto(K, MT, D, b, sd) {
  const s = D.s, z = sd * D.tz, g = K.lathe(RPF(s), 28);
  for (const x of D.rx) {
    b.add(MT.iron, rz(g.clone(), 1).translate(x, D.ry, z));
    b.add(MT.dark, K.rbox(0.3 * s, 0.09 * s, 0.1 * s, 0.01).translate(x, D.ry + 0.05 * s, z + 0.3 * s)); b.add(MT.dark, K.rbox(0.3 * s, 0.09 * s, 0.1 * s, 0.01).translate(x, D.ry + 0.05 * s, z - 0.3 * s));
    b.add(MT.steel, K.cylZ(0.06 * s, 0.68 * s, 10).translate(x, D.ry, z));
  }
  g.dispose();
}
function carInto(K, MT, D, b, sd) {
  const s = D.s, z = sd * D.tz, r = D.cr;
  for (const x of D.cx) {
    b.add(MT.iron, rz(K.lathe([[0.05 * s, -0.17 * s], [r * 0.85, -0.17 * s], [r, -0.13 * s], [r, -0.05 * s], [r * 0.85, -0.04 * s], [r * 0.85, 0.04 * s], [r, 0.05 * s], [r, 0.13 * s], [r * 0.85, 0.17 * s],
      [0.05 * s, 0.17 * s]], 24), 1).translate(x, D.cy, z));
    b.add(MT.steel, K.cylZ(0.05 * s, 0.5 * s, 10).translate(x, D.cy, z));
  }
}
function idlInto(K, MT, D, b, sd) {
  const s = D.s, z = sd * D.tz, { x, y, r } = D.idl;
  b.add(MT.iron, rz(K.lathe([[0.12 * s, -0.26 * s], [r * 0.9, -0.26 * s], [r * 0.93, -0.2 * s], [r * 0.93, -0.06 * s], [r, -0.05 * s], [r, 0.05 * s], [r * 0.93, 0.06 * s], [r * 0.93, 0.2 * s],
    [r * 0.9, 0.26 * s], [0.12 * s, 0.26 * s]], 40), 1).translate(x, y, z));
  for (let i = 0; i < 6; i++) { const a = (i * TAU) / 6; b.add(MT.under, K.cylZ(0.07 * s, 0.4 * s, 10).translate(x + r * 0.55 * Math.cos(a), y + r * 0.55 * Math.sin(a), z)); }
  b.add(MT.dark, K.cylZ(0.16 * s, 0.68 * s, 16).translate(x, y, z));
  for (const k of [-1, 1]) b.add(MT.dark, K.rbox(0.42 * s, 0.32 * s, 0.08 * s, 0.02).translate(x - 0.12 * s, y, z + k * 0.36 * s));
}
// гинж татагч: тосны цилиндр + буцаах пүрш (рамын дээд урд хэсэгт)
function tenInto(K, MT, D, b, sd) {
  const s = D.s, z = sd * D.tz, y = D.fY1 + 0.16 * s, x0 = D.idl.x - 0.45 * s, x1 = Math.max(D.cx[1] + 0.35 * s, x0 - 2.1 * s);
  b.add(MT.dark, K.rbox(0.18 * s, 0.32 * s, 0.34 * s, 0.02).translate(x0 + 0.05 * s, y, z));
  b.add(MT.hydC, K.cylX(0.1 * s, 0.55 * s, 18).translate(x0 - 0.3 * s, y, z));
  b.add(MT.bright, K.cylX(0.05 * s, 0.25 * s, 12).translate(x0 - 0.05 * s, y, z));
  b.add(MT.red, K.helix([x0 - 0.62 * s, y, z], [x1 + 0.1 * s, y, z], 0.12 * s, 0.026 * s, 7));
  b.add(MT.steel, K.cylX(0.05 * s, x0 - 0.6 * s - x1, 10).translate((x0 - 0.6 * s + x1) / 2, y, z));
  b.add(MT.dark, K.rbox(0.1 * s, 0.34 * s, 0.34 * s, 0.02).translate(x1, y, z));
  b.add(MT.yel, K.cyl(0.025 * s, 0.025 * s, 0.07 * s, 8).translate(x0 - 0.4 * s, y + 0.12 * s, z + sd * 0.05 * s));
}
function sprInto(K, MT, D, b, sd) {
  const s = D.s, z = sd * D.tz, { x, y, r } = D.spr, n = 11;
  const ring = () => K.ext(K.shape(K.gearPts(n, r * 0.86, r * 1.03), [K.circ(0, 0, r * 0.45, 28)]), 0.08 * s, 0.004);
  for (const k of [-1, 1]) b.add(MT.iron, ring().translate(x, y, z + k * 0.09 * s));
  b.add(MT.under, K.cylZ(r * 0.8, 0.12 * s, 32).translate(x, y, z));
  b.add(MT.dark, rz(K.lathe([[0.001, -0.22 * s], [r * 0.5, -0.22 * s], [r * 0.5, 0.22 * s], [0.001, 0.22 * s]], 28), 1).translate(x, y, z));
  if (K.hi) for (let i = 0; i < n; i++) { const a = (i * TAU) / n; b.add(MT.steel, K.cylZ(0.022 * s, 0.24 * s, 6).translate(x + r * 0.66 * Math.cos(a), y + r * 0.66 * Math.sin(a), z)); }
}
// явах редуктор (планетар): одны гадна талын бөмбөр
function fdInto(K, MT, D, b, sd) {
  const s = D.s, { x, y, r } = D.spr, z = sd * (D.tz + 0.2 * s);
  b.add(MT.under, rz(K.lathe([[0.001, 0], [r * 0.62, 0], [r * 0.62, 0.08 * s], [r * 0.56, 0.1 * s], [r * 0.52, 0.32 * s], [r * 0.4, 0.38 * s], [0.001, 0.4 * s]], 32), sd).translate(x, y, z));
  if (K.hi) for (let i = 0; i < 16; i++) { const a = (i * TAU) / 16; b.add(MT.steel, rz(K.cyl(0.02 * s, 0.02 * s, 0.03 * s, 6), sd).translate(x + r * 0.58 * Math.cos(a), y + r * 0.58 * Math.sin(a), z + sd * 0.1 * s)); }
  b.add(MT.yel, rz(K.cyl(0.04 * s, 0.04 * s, 0.03 * s, 10), sd).translate(x + r * 0.25, y - r * 0.15, z + sd * 0.39 * s));
  b.add(MT.steel, rz(K.cyl(0.035 * s, 0.035 * s, 0.03 * s, 10), sd).translate(x - r * 0.25, y + r * 0.1, z + sd * 0.39 * s));
}
// явах гидромотор (2 ш): рамын дотор талд, одны ард
function tmInto(K, MT, D, b, sd) {
  const s = D.s, { x, y } = D.spr, z = sd * (D.tz - D.fW / 2 - 0.28 * s);
  for (const k of [-1, 1]) {
    const yy = y + k * 0.2 * s;
    b.add(MT.hydC, K.cylZ(0.15 * s, 0.42 * s, 20).translate(x + 0.25 * s, yy, z));
    b.add(MT.dark, K.cylZ(0.17 * s, 0.06 * s, 20).translate(x + 0.25 * s, yy, z + sd * 0.22 * s));
    b.add(MT.hydH, K.tube([[x + 0.25 * s, yy + 0.12 * s, z - sd * 0.18 * s], [x + 0.55 * s, yy + 0.35 * s, z - sd * 0.3 * s], [x + 1.1 * s, D.cbY0 + 0.2 * s, -sd * 0.6 * s + z * 0.55]], 0.035 * s, 14, 6));
  }
  b.add(MT.dark, K.rbox(0.45 * s, 0.75 * s, 0.1 * s, 0.02).translate(x + 0.25 * s, y, z + sd * 0.26 * s));
}

/* ======================= эргэх тавцан, хөдөлгүүрийн тасалгаа ======================= */
function uframeInto(K, MT, D, b) {
  const s = D.s, Wu = D.Wu, U = MT.body, xa = D.xR + 0.7 * s, xb = D.xF;
  b.add(MT.dark, K.rbox(D.xF - 0.3 * s - (D.xR + 1.0 * s), D.Yd - D.Yu - 0.06 * s, 2 * (Wu - 0.35 * s), 0.04 * s).translate((D.xF - 0.3 * s + D.xR + 1.0 * s) / 2, (D.Yd + D.Yu) / 2 - 0.03 * s, 0));
  b.add(MT.grate, K.box(xb - xa, 0.04 * s, 2 * Wu).translate((xa + xb) / 2, D.Yd - 0.02 * s, 0));
  for (const k of [-1, 1]) {
    b.add(U, K.box(xb - xa, 0.32 * s, 0.05 * s).translate((xa + xb) / 2, D.Yd - 0.18 * s, k * (Wu - 0.025 * s)));
    // сумын суурийн чих (boom foot lugs)
    const z = k * (D.bw + 0.08 * s), F = D.F0;
    b.add(U, K.prof([[F[0] - 1.15 * s, D.Yd], [F[0] + 0.85 * s, D.Yd], [F[0] + 0.38 * s, F[1] + 0.12 * s], [F[0] - 0.3 * s, F[1] + 0.22 * s]], 0.13 * s, z));
    b.add(MT.dark, K.cylZ(0.34 * s, 0.16 * s, 24).translate(F[0], F[1], z));
    // сумын цилиндрийн чих
    const c = D.cb0, zc = k * D.bcz;
    for (const e of [-1, 1]) b.add(U, K.prof([[c[0] - 0.45 * s, D.Yd], [c[0] + 0.2 * s, D.Yd], [c[0] + 0.2 * s, c[1] + 0.1 * s], [c[0] - 0.12 * s, c[1] + 0.2 * s]], 0.07 * s, zc + e * 0.16 * s));
    b.add(MT.dark, K.cylZ(0.17 * s, 0.4 * s, 18).translate(c[0], c[1], zc));
  }
  b.add(U, K.box(0.06 * s, 0.32 * s, 2 * Wu).translate(xb - 0.03 * s, D.Yd - 0.18 * s, 0));
  houseInto(K, MT, D, b);
}
// хөдөлгүүрийн тасалгааны хана (тунгалаг болох MT.shell), булангийн багана, хаалга, агааржуулах сараалж
function houseInto(K, MT, D, b) {
  const s = D.s, x0 = D.xH0, x1 = D.xH1, z = D.zH, y0 = D.Yd, y1 = D.yRoof, h = y1 - y0, t = 0.04 * s, S = MT.shell;
  b.add(S, K.box(t, h, 2 * z).translate(x1, y0 + h / 2, 0));
  b.add(S, K.box(t, h * 0.42, 2 * z).translate(x0 + 0.02 * s, y1 - h * 0.21, 0));
  for (const k of [-1, 1]) {
    b.add(S, K.box(x1 - x0, h, t).translate((x0 + x1) / 2, y0 + h / 2, k * z));
    for (let i = 0; i < 9; i++) b.add(MT.black, K.box(1.0 * s, 0.035 * s, 0.02).translate(x0 + 0.85 * s, y0 + h * 0.3 + i * h * 0.065, k * (z + 0.015)));
    for (let i = 0; i < 6; i++) b.add(MT.black, K.box(0.9 * s, 0.03 * s, 0.02).translate(D.xE0 + 1.1 * s, y0 + h * 0.55 + i * h * 0.06, k * (z + 0.015)));
    const dx = (D.xE0 + D.xE1) / 2 + 0.6 * s;
    b.add(MT.dark, K.box(0.9, 0.04, 0.02).translate(dx, y0 + 1.95, k * (z + 0.015))); for (const e of [-0.45, 0.45]) b.add(MT.dark, K.box(0.04, 1.95, 0.02).translate(dx + e, y0 + 0.98, k * (z + 0.015)));
    b.add(MT.steel, K.box(0.05, 0.14, 0.04).translate(dx + 0.33, y0 + 1.0, k * (z + 0.03)));
    for (const x of [x0, x1]) b.add(MT.body, K.box(0.08 * s, h, 0.08 * s).translate(x, y0 + h / 2, k * z));
  }
  const fx = 0.6;
  b.add(MT.dark, K.box(0.02, 1.95, 0.04).translate(x1 + 0.015, y0 + 0.98, -fx)); b.add(MT.dark, K.box(0.02, 1.95, 0.04).translate(x1 + 0.015, y0 + 0.98, -fx - 0.85));
  b.add(MT.dark, K.box(0.02, 0.04, 0.85).translate(x1 + 0.015, y0 + 1.95, -fx - 0.42));
  b.add(MT.dark, K.box(0.06 * s, 0.06 * s, 2 * z).translate(x1, y1, 0)); b.add(MT.dark, K.box(x1 - x0, 0.06 * s, 0.06 * s).translate((x0 + x1) / 2, y1, z));
  b.add(MT.dark, K.box(x1 - x0, 0.06 * s, 0.06 * s).translate((x0 + x1) / 2, y1, -z));
}
// хөдөлгүүрийн тасалгааны дээвэр: радиаторын сараалж, өргөх чих
function roofInto(K, MT, D, b) {
  const s = D.s, x0 = D.xH0 - 0.05 * s, x1 = D.xH1 + 0.05 * s, z = D.zH + 0.05 * s, y = D.yRoof;
  b.add(MT.roofP, K.box(x1 - x0, 0.05 * s, 2 * z).translate((x0 + x1) / 2, y + 0.025 * s, 0));
  b.add(MT.dark, K.box(0.9 * s, 0.02, 2 * z - 0.5 * s).translate(D.xH0 + 0.55 * s, y + 0.06 * s, 0));
  for (let i = 0; i < 12; i++) b.add(MT.black, K.box(0.03 * s, 0.03 * s, 2 * z - 0.55 * s).translate(D.xH0 + 0.15 * s + i * 0.07 * s, y + 0.085 * s, 0));
  for (const zz of D.zE) for (const dx of [0.25, 1.0]) b.add(MT.dark, K.cyl(0.2 * s, 0.22 * s, 0.05 * s, 18).translate(D.xE0 + dx * s + 0.45 * s, y + 0.07 * s, zz));
  for (const [xx, zz] of [[x0 + 0.3 * s, z - 0.3 * s], [x0 + 0.3 * s, -z + 0.3 * s], [x1 - 0.3 * s, z - 0.3 * s], [x1 - 0.3 * s, -z + 0.3 * s]])
    b.add(MT.steel, K.torus(0.07 * s, 0.02 * s, 6, 14, Math.PI).translate(xx, y + 0.05 * s, zz));
}
// эсрэг жин: хэлбэр SPEC.cw (round — дугуй ар, box — тэгш, chamf — ташуу булантай)
function cwInto(K, MT, D, b) {
  const s = D.s, W = D.Wu, x0 = D.xH0 + 0.06 * s, R = -D.xR, y0 = D.Yd - 0.85 * s, h = 0.85 * s + D.Hh * 0.62, kind = D.sp.cw;
  let P;
  if (kind === "round") {
    const a0 = Math.asin(Math.min(0.98, W / R)); P = [[x0, -W], [x0, W]];
    for (let i = 0; i <= 16; i++) { const a = a0 - (2 * a0 * i) / 16; P.push([-R * Math.cos(a), R * Math.sin(a)]); }
  } else if (kind === "box") P = [[x0, -W], [x0, W], [-R + 0.3 * s, W], [-R, W - 0.3 * s], [-R, -W + 0.3 * s], [-R + 0.3 * s, -W]];
  else P = [[x0, -W], [x0, W], [-R + 0.9 * s, W], [-R, W - 0.9 * s], [-R, -W + 0.9 * s], [-R + 0.9 * s, -W]];
  b.add(MT.body2, K.plan(P, y0, h, 0.03 * s));
  b.add(MT.dark, K.plan(P.map((p) => [p[0] * 0.995 + 0.02 * s, p[1] * 0.985]), y0 + h - 0.01, 0.05 * s, 0.01));
  for (const k of [-1, 1]) b.add(MT.steel, K.torus(0.1 * s, 0.03 * s, 6, 16, Math.PI).translate(-R * 0.86, y0 + h + 0.04 * s, k * W * 0.45));
  b.add(MT.black, K.box(0.04 * s, 0.25 * s, W * 0.9).translate(-R + (kind === "round" ? 0.02 * s : 0.03 * s), y0 + h * 0.62, 0));
}
// дизель хөдөлгүүр (V хэлбэр, турбо): x ∈ [xE0, xE1], i — хөдөлгүүрийн дугаар
function engInto(K, MT, D, b, i) {
  const s = D.s, z = D.zE[i], x0 = D.xE0, x1 = D.xE1, L = D.Le, W = D.We, H = D.He, y = D.yE, xc = (x0 + x1) / 2, E = MT.eng;
  b.add(E, K.rbox(L, H * 0.45, W * 0.72, 0.04 * s).translate(xc, y + H * 0.3, z));
  b.add(MT.engD, K.rbox(L * 0.86, H * 0.2, W * 0.58, 0.03 * s).translate(xc, y + H * 0.06, z));
  for (const k of [-1, 1]) {
    const a = k * 0.52, oy = Math.cos(a), oz = Math.sin(a);
    b.add(E, K.rbox(L * 0.95, H * 0.42, W * 0.3, 0.03 * s).rotateX(a).translate(xc, y + H * 0.62, z + k * W * 0.17));
    b.add(MT.engD, K.rbox(L * 0.88, 0.07 * s, W * 0.24, 0.02 * s).rotateX(a).translate(xc, y + H * 0.62 + oy * H * 0.24, z + k * W * 0.17 + oz * H * 0.24));
    b.add(MT.iron, K.cylX(0.06 * s, L * 0.86, 12).translate(xc, y + H * 0.66, z + k * W * 0.47));
    if (K.hi) for (let j = 0; j < 8; j++) b.add(MT.iron, K.cylZ(0.035 * s, 0.1 * s, 8).translate(x0 + 0.18 * s + (j * (L - 0.36 * s)) / 7, y + H * 0.68, z + k * W * 0.41));
    const tx = x0 + 0.32 * s, ty = y + H * 0.98, tz = z + k * W * 0.3;
    b.add(MT.iron, K.cylX(0.17 * s, 0.16 * s, 22).translate(tx, ty, tz)); b.add(MT.bright, K.cylX(0.14 * s, 0.14 * s, 22).translate(tx + 0.17 * s, ty, tz));
    b.add(MT.engD, K.cyl(0.06 * s, 0.06 * s, 0.2 * s, 12).translate(tx, ty + 0.2 * s, tz));
    for (let j = 0; j < 3; j++) b.add(MT.engD, K.cyl(0.06 * s, 0.06 * s, 0.24 * s, 14).translate(x0 + 0.7 * s + j * 0.16 * s, y + H * 0.15, z + k * W * 0.42));
  }
  b.add(MT.engD, K.rbox(L * 0.72, 0.2 * s, W * 0.24, 0.03 * s).translate(xc + 0.1 * s, y + H * 0.86, z));
  b.add(E, K.lathe([[0.001, 0], [H * 0.42, 0], [H * 0.42, 0.06 * s], [H * 0.36, 0.2 * s], [0.001, 0.2 * s]], 32).rotateZ(Math.PI / 2).translate(x1 + 0.2 * s, y + H * 0.36, z));
  b.add(MT.engD, K.cylX(0.24 * s, 0.08 * s, 28).translate(x0 - 0.04 * s, y + H * 0.32, z)); b.add(MT.steel, K.cylX(0.12 * s, 0.1 * s, 18).translate(x0 - 0.1 * s, y + H * 0.32, z));
  b.add(MT.fuel, K.tube([[x1 - 0.1 * s, y + H * 0.5, z + W * 0.42], [xc, y + H * 0.9, z + W * 0.2], [x0 + 0.3 * s, y + H * 0.9, z + W * 0.2]], 0.02 * s, 16, 6));
  b.add(MT.coolH, K.tube([[x0 + 0.1 * s, y + H * 0.8, z], [x0 - 0.3 * s, y + H * 0.95, z], [D.xH0 + 0.55 * s, y + H * 0.9, z * 0.6]], 0.07 * s, 16, 8));
  b.add(MT.yel, K.cyl(0.03 * s, 0.03 * s, 0.12 * s, 8).translate(xc - 0.4 * s, y + H * 0.55, z - W * 0.38));
}
function mntInto(K, MT, D, b, i) {
  const s = D.s, z = D.zE[i], xc = (D.xE0 + D.xE1) / 2;
  for (const k of [-1, 1]) {
    b.add(MT.dark, K.rbox(D.Le * 1.02, 0.12 * s, 0.18 * s, 0.02).translate(xc, D.Yd + 0.06 * s, z + k * D.We * 0.34));
    for (const x of [D.xE0 + 0.25 * s, D.xE1 - 0.25 * s]) { b.add(MT.rubber, K.cyl(0.1 * s, 0.1 * s, 0.12 * s, 14).translate(x, D.Yd + 0.18 * s, z + k * D.We * 0.34));
      b.add(MT.dark, K.rbox(0.28 * s, 0.05 * s, 0.24 * s, 0.01).translate(x, D.Yd + 0.27 * s, z + k * D.We * 0.34)); }
  }
}
function airfInto(K, MT, D, b, i) {
  const s = D.s, z = D.zE[i], y = D.yE + D.He + 0.34 * s, x = D.xE1 - 0.38 * s;
  for (const k of [-1, 1]) {
    b.add(MT.dark, K.cylX(0.2 * s, 0.72 * s, 22).translate(x, y, z + k * 0.27 * s));
    b.add(MT.black, K.cylX(0.21 * s, 0.05 * s, 22).translate(x + 0.36 * s, y, z + k * 0.27 * s));
    b.add(MT.rubber, K.tube([[x - 0.36 * s, y, z + k * 0.27 * s], [x - 0.8 * s, y - 0.05 * s, z + k * 0.3 * s], [D.xE0 + 0.5 * s, D.yE + D.He * 0.98, z + k * D.We * 0.3]], 0.07 * s, 16, 8));
  }
  b.add(MT.dark, K.box(0.1 * s, 0.4 * s, 0.9 * s).translate(x, y - 0.25 * s, z));
}
function exhInto(K, MT, D, b, i) {
  const s = D.s, z = D.zE[i], y = D.yE + D.He + 0.36 * s, x = D.xE0 + 0.95 * s;
  b.add(MT.iron, K.cylX(0.26 * s, 1.05 * s, 22).translate(x, y, z));
  for (const k of [-1, 1]) b.add(MT.iron, K.tube([[D.xE0 + 0.32 * s, D.yE + D.He * 0.98 + 0.16 * s, z + k * D.We * 0.3], [D.xE0 + 0.45 * s, y - 0.05 * s, z + k * 0.2 * s], [x - 0.5 * s, y, z + k * 0.1 * s]],
    0.07 * s, 12, 8));
  b.add(MT.iron, K.rodG([x + 0.2 * s, y, z], [x + 0.2 * s, D.yRoof + 0.55 * s, z], 0.1 * s, 0.1 * s, 14));
  b.add(MT.engD, K.cyl(0.13 * s, 0.11 * s, 0.08 * s, 14).translate(x + 0.2 * s, D.yRoof + 0.58 * s, z));
}
// хөргөлтийн радиатор (босоо, хойд хананы өмнө)
function radInto(K, MT, D, b) {
  const s = D.s, x = D.xH0 + 0.25 * s, y0 = D.Yd + 0.15 * s, y1 = D.yRoof - 0.15 * s, z = D.zH - 0.2 * s, h = y1 - y0;
  b.add(MT.cool, K.box(0.26 * s, h - 0.3 * s, 2 * z - 0.2 * s).translate(x, (y0 + y1) / 2, 0));
  for (const y of [y0 + 0.08 * s, y1 - 0.08 * s]) b.add(MT.dark, K.box(0.34 * s, 0.16 * s, 2 * z).translate(x, y, 0));
  for (const k of [-1, 1]) b.add(MT.dark, K.box(0.34 * s, h, 0.1 * s).translate(x, (y0 + y1) / 2, k * z));
  const n = K.hi ? 14 : 8; for (let i = 0; i < n; i++) b.add(MT.engD, K.box(0.012, h - 0.34 * s, 0.014).translate(x + 0.135 * s, (y0 + y1) / 2, -z + 0.15 * s + (i * (2 * z - 0.3 * s)) / (n - 1)));
  b.add(MT.yel, K.cyl(0.05 * s, 0.05 * s, 0.06 * s, 12).translate(x, y1 + 0.03 * s, z - 0.3 * s));
}
const fanZ = (D) => [-D.zH * 0.48, D.zH * 0.48];
const fanR = (D) => Math.min((D.Hh - 0.5 * D.s) * 0.46, D.zH * 0.44);
function fanInto(K, MT, D, b) {
  const s = D.s, x = D.xH0 + 0.62 * s, y = D.Yd + D.Hh / 2, R = fanR(D);
  for (const z of fanZ(D)) {
    b.add(MT.dark, K.lathe([[R, -0.12 * s], [R + 0.05 * s, -0.12 * s], [R + 0.05 * s, 0.12 * s], [R, 0.12 * s], [R, -0.12 * s]], 40).rotateZ(Math.PI / 2).translate(x, y, z));
    b.add(MT.hydC, K.cylX(0.12 * s, 0.32 * s, 16).translate(x + 0.12 * s, y, z));
    for (let i = 0; i < 8; i++) b.add(MT.black, K.box(0.02 * s, R * 0.82, 0.16 * s).rotateY(0.45).translate(0, R * 0.48, 0).rotateX((i * TAU) / 8).translate(x, y, z));
    for (const a of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) b.add(MT.dark, K.box(0.04 * s, R, 0.04 * s).translate(0, R / 2, 0).rotateX(a + Math.PI / 4).translate(x + 0.26 * s, y, z));
    b.add(MT.hydH, K.tube([[x + 0.28 * s, y + 0.06 * s, z], [x + 0.5 * s, y + 0.4 * s, z * 0.8], [x + 0.9 * s, D.Yd + 0.3 * s, z * 0.5]], 0.025 * s, 12, 6));
  }
}
function grdInto(K, MT, D, b) {
  const s = D.s, x = D.xH0 + 0.86 * s, y = D.Yd + D.Hh / 2, R = fanR(D) + 0.06 * s;
  for (const z of fanZ(D)) {
    for (let i = 1; i <= 4; i++) b.add(MT.steel, K.torus((R * i) / 4, 0.008 * s + 0.004, 4, 32).rotateY(Math.PI / 2).translate(x, y, z));
    for (let i = 0; i < 8; i++) b.add(MT.steel, K.box(0.012, R, 0.012).translate(0, R / 2, 0).rotateX((i * TAU) / 8).translate(x, y, z));
    b.add(MT.body, K.lathe([[R, -0.03 * s], [R + 0.08 * s, -0.03 * s], [R + 0.08 * s, 0.03 * s], [R, 0.03 * s], [R, -0.03 * s]], 36).rotateZ(Math.PI / 2).translate(x, y, z));
  }
}
function fuelInto(K, MT, D, b) {
  const s = D.s, x0 = D.xH1 + 0.06 * s, x1 = 1.05 * s, z0 = D.zT0, z1 = D.zT1, h = 1.55 * s;
  b.add(MT.fuel, K.rbox(x1 - x0, h, z1 - z0, 0.06 * s).translate((x0 + x1) / 2, D.Yd + h / 2, (z0 + z1) / 2));
  b.add(MT.red, K.cyl(0.09 * s, 0.09 * s, 0.07 * s, 16).translate(x1 - 0.25 * s, D.Yd + h + 0.035 * s, (z0 + z1) / 2));
  b.add(MT.glass, K.box(0.02, h * 0.6, 0.06 * s).translate(x1 + 0.01, D.Yd + h * 0.5, z1 - 0.2 * s));
  b.add(MT.dark, K.box(0.03, h * 0.66, 0.1 * s).translate(x1 + 0.005, D.Yd + h * 0.5, z1 - 0.2 * s));
  b.add(MT.fuel, K.tube([[x0 + 0.05 * s, D.Yd + 0.12 * s, (z0 + z1) / 2], [D.xH1 - 0.3 * s, D.Yd + 0.15 * s, (z0 + z1) / 2 - 0.2 * s], [D.xE1 - 0.2 * s, D.yE + D.He * 0.5, D.zE[D.zE.length - 1] + D.We * 0.45]],
    0.035 * s, 16, 6));
  b.add(MT.dark, K.cyl(0.04 * s, 0.04 * s, 0.25 * s, 8).translate(x0 + 0.3 * s, D.Yd + h + 0.12 * s, z0 + 0.25 * s));
}
// эргүүлэх механизм: гидромотор + тоормос + планетар редуктор, тавцангийн нүхээр бөгжний шүдэнд орно
function swdPos(D, j) { const a = D.swa[j] * D2R; return [D.swR * Math.cos(a), D.swR * Math.sin(a)]; }
function swdInto(K, MT, D, b, j) {
  const s = D.s, [x, z] = swdPos(D, j), y = D.Yd;
  b.add(MT.dark, K.cyl(0.22 * s, 0.24 * s, 0.75 * s, 22).translate(x, y - 0.3 * s, z));
  b.add(MT.dark, K.cyl(0.32 * s, 0.32 * s, 0.07 * s, 24).translate(x, y + 0.035 * s, z));
  if (K.hi) for (let i = 0; i < 10; i++) { const a = (i * TAU) / 10; b.add(MT.steel, K.cyl(0.02 * s, 0.02 * s, 0.03 * s, 6).translate(x + 0.28 * s * Math.cos(a), y + 0.08 * s, z + 0.28 * s * Math.sin(a))); }
  b.add(MT.engD, K.cyl(0.2 * s, 0.22 * s, 0.32 * s, 20).translate(x, y + 0.23 * s, z));
  b.add(MT.hydC, K.cyl(0.15 * s, 0.17 * s, 0.34 * s, 18).translate(x, y + 0.56 * s, z));
  b.add(MT.steel, K.cyl(0.07 * s, 0.07 * s, 0.05 * s, 12).translate(x, y + 0.76 * s, z));
  b.add(MT.steel, K.cyl(0.12 * s, 0.12 * s, 0.2 * s, 12).translate(x, y - 0.75 * s, z));
  for (const k of [-1, 1]) b.add(MT.hydH, K.tube([[x + 0.12 * s, y + 0.6 * s, z + k * 0.08 * s], [x - 0.1 * s, y + 0.8 * s, z + k * 0.25 * s], [-0.05 * s, D.Yd + 0.35 * s, 0.6 * s + k * 0.1 * s]], 0.025 * s, 12, 6));
}

/* ======================= гидравлик систем ======================= */
function ptoInto(K, MT, D, b, i) {
  const s = D.s, z = D.zE[i], x = D.xE1 + 0.2 * s, y = D.yE + 0.6 * s;
  b.add(MT.hydC, K.rbox(0.4 * s, 0.95 * s, D.We * 0.9, 0.05 * s).translate(x + 0.02 * s, y, z));
  for (const k of [-1, 1]) for (const e of [-1, 1]) b.add(MT.engD, K.cylX(0.17 * s, 0.06 * s, 20).translate(x + 0.24 * s, y + e * 0.24 * s, z + k * 0.26 * s));
  b.add(MT.engD, K.cyl(0.05 * s, 0.05 * s, 0.15 * s, 10).translate(x - 0.05 * s, y + 0.55 * s, z));
  b.add(MT.yel, K.cyl(0.04 * s, 0.04 * s, 0.05 * s, 10).translate(x + 0.1 * s, y + 0.5 * s, z + 0.2 * s));
}
// гол насос: тэнхлэгийн поршент, тандем (дээд + доод), k — PTO-ийн тал (−1/1)
function pumpInto(K, MT, D, b, i, k) {
  const s = D.s, z = D.zE[i] + k * 0.26 * s, x = D.xE1 + 0.66 * s, y = D.yE + 0.6 * s;
  for (const e of [-1, 1]) {
    b.add(MT.hydC, K.cylX(0.14 * s, 0.4 * s, 20).translate(x, y + e * 0.24 * s, z));
    b.add(MT.engD, K.rbox(0.18 * s, 0.24 * s, 0.26 * s, 0.02).translate(x + 0.26 * s, y + e * 0.24 * s, z));
    b.add(MT.dark, K.rbox(0.16 * s, 0.1 * s, 0.14 * s, 0.01).translate(x, y + e * 0.24 * s + 0.16 * s, z));
    b.add(MT.steel, K.cylX(0.05 * s, 0.08 * s, 10).translate(x + 0.4 * s, y + e * 0.24 * s, z));
  }
}
function pilotInto(K, MT, D, b) {
  const s = D.s, z = D.zE[0] - D.We * 0.48, x = D.xE1 + 0.2 * s, y = D.yE + 0.35 * s;
  b.add(MT.hydC, K.cylZ(0.08 * s, 0.26 * s, 14).translate(x, y, z - 0.13 * s));
  b.add(MT.dark, K.cyl(0.08 * s, 0.08 * s, 0.32 * s, 14).translate(x + 0.25 * s, y + 0.5 * s, z - 0.15 * s));
  b.add(MT.hydH, K.tube([[x, y + 0.06 * s, z - 0.26 * s], [x + 0.15 * s, y + 0.3 * s, z - 0.25 * s], [x + 0.25 * s, y + 0.34 * s, z - 0.15 * s]], 0.02 * s, 10, 6));
}
function htankInto(K, MT, D, b) {
  const s = D.s, x0 = 1.15 * s, x1 = 2.4 * s, z0 = D.zT0, z1 = D.zT1, h = 1.65 * s;
  b.add(MT.hydC, K.rbox(x1 - x0, h, z1 - z0, 0.06 * s).translate((x0 + x1) / 2, D.Yd + h / 2, (z0 + z1) / 2));
  b.add(MT.glass, K.box(0.02, h * 0.5, 0.06 * s).translate(x1 + 0.01, D.Yd + h * 0.45, z0 + 0.25 * s));
  b.add(MT.dark, K.box(0.03, h * 0.56, 0.1 * s).translate(x1 + 0.005, D.Yd + h * 0.45, z0 + 0.25 * s));
  b.add(MT.dark, K.cyl(0.07 * s, 0.07 * s, 0.18 * s, 12).translate(x0 + 0.25 * s, D.Yd + h + 0.09 * s, z1 - 0.25 * s));
  b.add(MT.dark, K.cylX(0.25 * s, 0.04 * s, 24).translate(x1 + 0.02 * s, D.Yd + h * 0.25, (z0 + z1) / 2 + 0.15 * s));
  b.add(MT.hydH, K.tube([[x0, D.Yd + 0.2 * s, (z0 + z1) / 2], [D.xH1 + 0.2 * s, D.Yd + 0.1 * s, z0 - 0.1 * s], [D.xE1 + 0.45 * s, D.yE + 0.2 * s, D.zE[D.zE.length - 1] + 0.3 * s]], 0.07 * s, 18, 8));
}
function rfiltInto(K, MT, D, b) {
  const s = D.s, y = D.Yd + 1.65 * s, zc = (D.zT0 + D.zT1) / 2;
  for (let i = 0; i < 3; i++) { const x = 1.45 * s + i * 0.36 * s; b.add(MT.hydC, K.cyl(0.12 * s, 0.12 * s, 0.34 * s, 16).translate(x, y + 0.17 * s, zc - 0.1 * s));
    b.add(MT.dark, K.cyl(0.14 * s, 0.14 * s, 0.05 * s, 16).translate(x, y + 0.36 * s, zc - 0.1 * s)); b.add(MT.yel, K.cyl(0.025 * s, 0.025 * s, 0.04 * s, 8).translate(x, y + 0.4 * s, zc - 0.1 * s)); }
}
const mcvZ = (D, j) => (j === 0 ? 0.43 : 0.97) * D.s;
function mcvInto(K, MT, D, b, j) {
  const s = D.s, z = mcvZ(D, j), x = 0.08 * s, y = D.Yd + 0.32 * s;
  b.add(MT.hydC, K.rbox(0.5 * s, 0.6 * s, 0.46 * s, 0.03 * s).translate(x, y, z));
  for (let i = 0; i < 4; i++) for (const e of [-1, 1]) b.add(MT.engD, K.cylZ(0.04 * s, 0.07 * s, 10).translate(x - 0.15 * s + i * 0.1 * s, y + e * 0.14 * s, z + 0.26 * s));
  for (let i = 0; i < 3; i++) b.add(MT.steel, K.cyl(0.035 * s, 0.035 * s, 0.1 * s, 10).translate(x - 0.12 * s + i * 0.12 * s, y + 0.35 * s, z));
  b.add(MT.dark, K.rbox(0.56 * s, 0.05 * s, 0.5 * s, 0.01).translate(x, D.Yd + 0.025 * s, z));
}
// өндөр даралтын хоолой: насос → хуваарилагч → сумын суурь, эргүүлэх механизм, буцах шугам
function hoseInto(K, MT, D, b) {
  const s = D.s, r = 0.035 * s, H = MT.hydH, F = D.F0;
  D.zE.forEach((ze) => { for (const k of [-1, 1]) for (const e of [-1, 1]) {
    const p0 = [D.xE1 + 0.86 * s, D.yE + 0.6 * s + e * 0.24 * s, ze + k * 0.26 * s], j = k > 0 ? 1 : 0;
    b.add(H, K.tube([p0, [D.xH1 - 0.1 * s, D.Yd + 0.55 * s + e * 0.05 * s, ze * 0.5 + k * 0.2 * s], [-0.17 * s, D.Yd + 0.35 * s + e * 0.1 * s, mcvZ(D, j)]], r, 16, 6));
  } });
  for (let j = 0; j < 2; j++) for (const e of [-0.12, 0, 0.12]) {
    const z = mcvZ(D, j) + e * s;
    b.add(H, K.tube([[0.33 * s, D.Yd + 0.35 * s, z], [0.9 * s, D.Yd + 0.75 * s, z * 0.7], [F[0] - 0.4 * s, F[1] - 0.2 * s, e * 2.5 * s], [F[0] + 0.3 * s, F[1] + 0.15 * s, e * 2.5 * s]], r, 18, 6));
  }
  for (const k of [-1, 1]) b.add(H, K.tube([[0.33 * s, D.Yd + 0.2 * s, mcvZ(D, k > 0 ? 1 : 0)], [1.6 * s, D.Yd + 0.25 * s, k * D.bcz * 0.8], [D.cb0[0] - 0.2 * s, D.cb0[1] + 0.05 * s, k * D.bcz]], r * 1.2, 16, 6));
  b.add(H, K.tube([[0.08 * s, D.Yd + 0.05 * s, mcvZ(D, 0)], [0.6 * s, D.Yd + 0.04 * s, 0.8 * s], [1.15 * s, D.Yd + 0.2 * s, D.zT0 + 0.1 * s]], r * 1.6, 14, 8));
}
// гидравлик тос хөргөгч (дээвэр дээр, 2 сэнстэй)
function coolInto(K, MT, D, b) {
  const s = D.s, x0 = D.xE0 + 0.15 * s, x1 = x0 + 1.5 * s, z1 = -D.zH + 0.25 * s, z0 = z1 + Math.min(1.5 * s, D.zH - 0.4 * s), y = D.yRoof + 0.06 * s, h = 0.42 * s;
  b.add(MT.dark, K.rbox(x1 - x0, h, z0 - z1, 0.02 * s).translate((x0 + x1) / 2, y + h / 2, (z0 + z1) / 2));
  b.add(MT.cool, K.box(x1 - x0 - 0.12 * s, 0.03 * s, z0 - z1 - 0.12 * s).translate((x0 + x1) / 2, y + h + 0.01 * s, (z0 + z1) / 2));
  const R = Math.min((x1 - x0) / 4.6, (z0 - z1) / 2.4);
  for (const k of [-1, 1]) {
    const x = (x0 + x1) / 2 + k * (x1 - x0) / 4, z = (z0 + z1) / 2;
    b.add(MT.black, K.lathe([[R, 0], [R + 0.04 * s, 0], [R + 0.04 * s, 0.1 * s], [R, 0.1 * s], [R, 0]], 32).translate(x, y + h, z));
    for (let i = 0; i < 6; i++) b.add(MT.black, K.box(R * 0.85, 0.015 * s, 0.1 * s).rotateX(0.4).translate(R * 0.45, 0, 0).rotateY((i * TAU) / 6).translate(x, y + h + 0.06 * s, z));
    for (let i = 0; i < 4; i++) b.add(MT.steel, K.box(R * 2, 0.012, 0.015).rotateY((i * Math.PI) / 4).translate(x, y + h + 0.11 * s, z));
    b.add(MT.hydC, K.cyl(0.07 * s, 0.07 * s, 0.14 * s, 12).translate(x, y + h - 0.02 * s, z));
  }
  for (const e of [-1, 1]) b.add(MT.hydH, K.tube([[x0 + 0.05 * s, y + 0.15 * s, z1 + 0.3 * s + e * 0.12 * s], [x0 - 0.25 * s, y + 0.1 * s, z1 + 0.4 * s + e * 0.12 * s],
    [x0 - 0.3 * s, D.Yd + D.Hh * 0.6, z1 + 0.5 * s + e * 0.12 * s]], 0.05 * s, 14, 8));
}
// төвлөрсөн тосолгооны станц: тосны торх, насос, ороох хүрд
function lubeInto(K, MT, D, b) {
  const s = D.s, x = 0.13 * s, z = -0.82 * s, y = D.Yd;
  b.add(MT.dark, K.rbox(0.66 * s, 0.06 * s, 0.66 * s, 0.01).translate(x, y + 0.03 * s, z));
  b.add(MT.red, K.cyl(0.24 * s, 0.24 * s, 0.75 * s, 22).translate(x - 0.08 * s, y + 0.44 * s, z));
  b.add(MT.dark, K.cyl(0.25 * s, 0.25 * s, 0.04 * s, 22).translate(x - 0.08 * s, y + 0.83 * s, z));
  b.add(MT.hydC, K.cyl(0.06 * s, 0.06 * s, 0.35 * s, 12).translate(x - 0.08 * s, y + 1.02 * s, z));
  b.add(MT.engD, K.cylZ(0.14 * s, 0.12 * s, 18).translate(x + 0.22 * s, y + 0.3 * s, z + 0.12 * s));
  b.add(MT.black, K.torus(0.13 * s, 0.025 * s, 6, 20).translate(x + 0.22 * s, y + 0.3 * s, z + 0.19 * s));
  b.add(MT.hydH, K.tube([[x - 0.02 * s, y + 1.12 * s, z], [x + 0.4 * s, y + 0.9 * s, z + 0.2 * s], [D.F0[0] - 0.6 * s, D.Yd + 0.3 * s, -D.bw * 0.5]], 0.018 * s, 14, 6));
}
function accInto(K, MT, D, b) {
  const s = D.s, x = 0.1 * s, y = D.Yd;
  for (const z of [-0.26 * s, 0.02 * s]) {
    b.add(MT.hydC, K.lathe([[0.001, 0], [0.09 * s, 0.01 * s], [0.12 * s, 0.08 * s], [0.12 * s, 0.6 * s], [0.08 * s, 0.7 * s], [0.03 * s, 0.73 * s], [0.03 * s, 0.8 * s], [0.001, 0.8 * s]], 18).translate(x, y + 0.05 * s,
      z));
    b.add(MT.dark, K.torus(0.125 * s, 0.015 * s, 4, 18).rotateX(Math.PI / 2).translate(x, y + 0.35 * s, z));
  }
  b.add(MT.dark, K.rbox(0.32 * s, 0.05 * s, 0.6 * s, 0.01).translate(x, y + 0.025 * s, -0.12 * s));
}

/* ======================= цахилгаан систем (24 В) ======================= */
const batX = (D, j) => (j === 0 ? 2.5 : 2.82) * D.s;
function batInto(K, MT, D, b, j) {
  const s = D.s, x0 = batX(D, j), w = 0.28 * s, z0 = D.zT0, z1 = D.zT0 + (D.zT1 - D.zT0) * 0.62, h = 0.5 * s, y = D.Yd;
  b.add(MT.elecC, K.rbox(w, h, z1 - z0, 0.02 * s).translate(x0 + w / 2, y + h / 2, (z0 + z1) / 2));
  b.add(MT.dark, K.rbox(w + 0.02 * s, 0.04 * s, z1 - z0 + 0.02 * s, 0.01).translate(x0 + w / 2, y + h + 0.02 * s, (z0 + z1) / 2));
  b.add(MT.red, K.cyl(0.03 * s, 0.03 * s, 0.06 * s, 10).translate(x0 + w * 0.5, y + h + 0.07 * s, z0 + 0.12 * s));
  b.add(MT.black, K.cyl(0.03 * s, 0.03 * s, 0.06 * s, 10).translate(x0 + w * 0.5, y + h + 0.07 * s, z1 - 0.12 * s));
  b.add(MT.yel, K.box(0.005, 0.08 * s, 0.25 * s).translate(x0 + w + 0.003, y + h * 0.6, (z0 + z1) / 2));
}
function isobInto(K, MT, D, b) {
  const s = D.s, x = 2.8 * s, z = D.zT0 + (D.zT1 - D.zT0) * 0.82, y = D.Yd;
  b.add(MT.elecC, K.rbox(0.5 * s, 0.42 * s, 0.26 * s, 0.02 * s).translate(x, y + 0.21 * s, z));
  b.add(MT.red, K.cylX(0.06 * s, 0.06 * s, 16).translate(x + 0.28 * s, y + 0.28 * s, z));
  b.add(MT.red, K.box(0.04 * s, 0.03 * s, 0.18 * s).translate(x + 0.32 * s, y + 0.28 * s, z));
  b.add(MT.yel, K.box(0.005, 0.12 * s, 0.2 * s).translate(x + 0.255 * s, y + 0.12 * s, z));
}
// утасны гол багц: аккумулятор → таслуур → тавцангийн дагуу → хөдөлгүүр, самбар, сумын суурь
function harnInto(K, MT, D, b) {
  const s = D.s, r = 0.028 * s, E = MT.elec, y = D.Yd + 0.06 * s, zr = D.zT0 - 0.08 * s, zi = D.zT0 + (D.zT1 - D.zT0) * 0.82;
  b.add(E, K.tube([[batX(D, 0) + 0.14 * s, D.Yd + 0.55 * s, D.zT0 + 0.12 * s], [2.62 * s, D.Yd + 0.6 * s, zi - 0.1 * s], [2.62 * s, D.Yd + 0.35 * s, zi - 0.12 * s]], r, 10, 6));
  b.add(E, K.tube([[2.55 * s, y + 0.1 * s, zi], [2.4 * s, y, zr], [1.0 * s, y, zr], [D.xH1 + 0.2 * s, y, zr], [D.xH1 - 0.3 * s, y + 0.3 * s, zr * 0.8]], r * 1.3, 24, 6));
  D.zE.forEach((ze) => b.add(E, K.tube([[D.xH1 - 0.3 * s, y + 0.3 * s, zr * 0.8], [D.xE1 + 0.3 * s, D.yE + 0.25 * s, ze + D.We * 0.6], [D.xE1 + 0.1 * s, D.yE + D.He * 0.2, ze + D.He * 0.38],
    [(D.xE0 + D.xE1) / 2, D.yE + D.He * 0.3, ze - D.We * 0.56], [D.xE0 - 0.05 * s, D.yE + D.He * 0.75, ze + D.We * 0.25]], r, 30, 6)));
  b.add(E, K.tube([[1.0 * s, y, zr], [0.6 * s, y, 0.0], [0.5 * s, y, -1.3 * s], [D.cabX0 + 0.7, D.Yd + 0.3, D.cabZ0 + 0.6]], r * 1.2, 20, 6));
  b.add(E, K.tube([[0.6 * s, y, 0.0], [D.F0[0] - 0.8 * s, y, 0.0], [D.F0[0] - 0.3 * s, D.F0[1] - 0.25 * s, -D.bw * 0.4]], r, 14, 6));
  b.add(E, K.tube([[D.cabX0 + 0.7, D.Yd + 1.0, D.cabZ0 + 0.6], [D.cabX0 + 0.8, D.cabY - 0.2, D.cabZ0 + 0.7], [D.cabX0 + 0.6, D.cabY + 0.1, D.cabZ0 + 0.8]], r, 12, 6));
}
function ecuInto(K, MT, D, b, i) {
  const s = D.s, z = D.zE[i] - D.We * 0.56, x = (D.xE0 + D.xE1) / 2, y = D.yE + D.He * 0.3;
  b.add(MT.elecC, K.rbox(0.48 * s, 0.32 * s, 0.07 * s, 0.01).translate(x, y, z));
  if (K.hi) for (let j = 0; j < 7; j++) b.add(MT.engD, K.box(0.42 * s, 0.012, 0.02).translate(x, y - 0.13 * s + j * 0.043 * s, z - 0.045 * s));
  for (const e of [-1, 1]) b.add(MT.black, K.rbox(0.08 * s, 0.06 * s, 0.05 * s, 0.005).translate(x + e * 0.12 * s, y + 0.19 * s, z));
}
function stInto(K, MT, D, b, i) {
  const s = D.s, z = D.zE[i], x = D.xE1 + 0.05 * s, y = D.yE + D.He * 0.12;
  for (const k of [-1, 1]) { const zz = z + k * D.He * 0.36;
    b.add(MT.elecC, K.cylX(0.095 * s, 0.42 * s, 16).translate(x, y, zz)); b.add(MT.engD, K.cylX(0.1 * s, 0.05 * s, 16).translate(x - 0.22 * s, y, zz));
    b.add(MT.elecC, K.cylX(0.05 * s, 0.22 * s, 12).translate(x + 0.02 * s, y + 0.13 * s, zz)); b.add(MT.red, K.cyl(0.015 * s, 0.015 * s, 0.04 * s, 6).translate(x + 0.08 * s, y + 0.19 * s, zz)); }
}
function altInto(K, MT, D, b, i) {
  const s = D.s, z = D.zE[i] + D.We * 0.28, x = D.xE0 - 0.08 * s, y = D.yE + D.He * 0.72;
  b.add(MT.elecC, K.cylX(0.14 * s, 0.26 * s, 20).translate(x + 0.08 * s, y, z));
  b.add(MT.steel, K.cylX(0.07 * s, 0.05 * s, 14).translate(x - 0.08 * s, y, z));
  b.add(MT.black, K.tube([[x - 0.08 * s, y + 0.07 * s, z], [x - 0.12 * s, y - 0.1 * s, z - D.We * 0.12], [D.xE0 - 0.12 * s, D.yE + D.He * 0.32 + 0.12 * s, D.zE[i]]], 0.012 * s, 10, 4));
  if (K.hi) for (let j = 0; j < 6; j++) b.add(MT.engD, K.box(0.24 * s, 0.01, 0.02).rotateX((j * Math.PI) / 6).translate(x + 0.08 * s, y, z));
}
function lampInto(K, MT, b, p, d, r) {
  const yaw = Math.atan2(-d[2], d[0]), m = K.mat(p, [0, yaw, 0]);
  b.add(MT.black, K.rbox(r * 1.1, r * 1.5, r * 2.2, r * 0.15), m); b.add(MT.lamp, K.box(0.01, r * 1.25, r * 1.9).translate(r * 0.56, 0, 0), m);
  b.add(MT.black, K.box(r * 0.3, r * 0.4, r * 0.3).translate(-r * 0.6, -r * 0.6, 0), m);
}
function lmpbInto(K, MT, D, b) {
  const s = D.s, F = D.F0, P = lerp2(F, D.K, 0.3), Q = lerp2(D.F0, D.K, 0.75), r = 0.13 * s;
  for (const k of [-1, 1]) { lampInto(K, MT, b, [P[0], P[1] + 0.1 * s, k * (D.bw + 0.12 * s)], [1, 0, 0], r); lampInto(K, MT, b, [Q[0], Q[1] + 0.2 * s, k * (D.bw + 0.12 * s)], [1, 0, 0], r); }
}
function lmpdInto(K, MT, D, b) {
  const s = D.s, y = D.yRoof + 0.18, r = 0.12 + 0.03 * s;
  for (const [x, z, dx, dz] of [[D.xH1, D.zH, 1, 1], [D.xH1, -D.zH, 1, -1], [D.xH0, D.zH, -1, 1], [D.xH0, -D.zH, -1, -1]]) lampInto(K, MT, b, [x, y, z], [dx, 0, dz * 0.6], r);
  for (const k of [-0.5, 0.5]) lampInto(K, MT, b, [D.xR + 0.25 * s, D.Yd + D.Hh * 0.5, k * D.Wu], [-1, 0, 0], r);
  lampInto(K, MT, b, [D.cabX0 - 0.4, D.Yd + 1.4, -D.Wu + 0.05], [0, -0.3, -1], r * 0.8);
}
function camOne(K, MT, b, p, yaw) {
  const m = K.mat(p, [0, yaw, 0]);
  b.add(MT.black, K.rbox(0.14, 0.12, 0.12, 0.02), m); b.add(MT.glass, K.cylX(0.035, 0.02, 12).translate(0.075, 0, 0), m); b.add(MT.dark, K.box(0.16, 0.02, 0.14).translate(0, 0.07, 0), m);
}
function camInto(K, MT, D, b) {
  const s = D.s;
  camOne(K, MT, b, [D.xR + 0.08 * s, D.Yd + 0.85 * s + D.Hh * 0.62 + 0.15, 0], Math.PI);
  camOne(K, MT, b, [D.xF - 0.3 * s, D.Yd + 1.25, D.Wu - 0.02], -Math.PI / 2);
  camOne(K, MT, b, [D.xH0 + 0.4 * s, D.yRoof + 0.12, -D.zH - 0.02], Math.PI / 2);
}
function bcnInto(K, MT, D, b) {
  const s = D.s, x = D.cabX0 + 0.4, y = D.cabY + D.Hcb + 0.04, z = D.cabZ0 + D.Wc * 0.75;
  b.add(MT.dark, K.cyl(0.1, 0.11, 0.06, 16).translate(x, y + 0.03, z)); b.add(M_AMBER(MT), K.lathe([[0.001, 0.16], [0.06, 0.15], [0.085, 0.08], [0.09, 0], [0.001, 0]], 16).translate(x, y + 0.06, z));
  b.add(MT.dark, K.cyl(0.06, 0.12, 0.2, 14).rotateZ(-Math.PI / 2).translate(D.xF - 0.1 * s, D.Yd + 0.15 * s, D.zT0 - 0.15 * s));
}
const M_AMBER = (MT) => MT.amber || MT.yel;
function sensInto(K, MT, D, b) {
  const s = D.s, F = D.F0, r = 0.035 * s;
  b.add(MT.elecC, K.cylZ(0.07 * s, 0.08 * s, 12).translate(F[0], F[1], D.bw + 0.25 * s)); b.add(MT.black, K.cylZ(0.03 * s, 0.05 * s, 8).translate(F[0], F[1], D.bw + 0.31 * s));
  for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) b.add(MT.elecC, K.cyl(r, r, 0.09 * s, 8).translate(-0.04 * s + i * 0.12 * s, D.Yd + 0.7 * s, mcvZ(D, j) - 0.12 * s));
  b.add(MT.elecC, K.rbox(0.16 * s, 0.12 * s, 0.12 * s, 0.01).translate(-D.ringR * 0.6, D.Yu - 0.08 * s, D.ringR * 0.6));
  b.add(MT.elecC, K.cyl(r, r, 0.12 * s, 8).translate(1.4 * s, D.Yd + 1.0 * s, D.zT0 - 0.02 * s));
}
function gndInto(K, MT, D, b) {
  const s = D.s, Cu = MT.cu || MT.yel;
  for (const k of [-1, 1]) {
    const x = -0.95 * s, z = k * 1.45 * s;
    b.add(Cu, K.tube([[x, D.Yu + 0.02 * s, z], [x - 0.1 * s, (D.Yu + D.cbY1) / 2, z + k * 0.12 * s], [x, D.cbY1 - 0.1 * s, z]], 0.025 * s, 10, 6));
    for (const y of [D.Yu + 0.02 * s, D.cbY1 - 0.1 * s]) b.add(MT.steel, K.cyl(0.04 * s, 0.04 * s, 0.03 * s, 8).translate(x, y, z));
  }
  b.add(Cu, K.box(0.5, 0.04, 0.06).translate(D.cabX0 + 0.75, D.Yd + 0.15, D.cabZ0 + 1.0));
}
function fireInto(K, MT, D, b) {
  const s = D.s, x = D.xH0 + 0.5 * s, z = -D.zH - D.walk * 0.45;
  for (const dx of [0, 0.36]) { b.add(MT.red, K.lathe([[0.001, 0], [0.13, 0], [0.14, 0.05], [0.14, 0.62], [0.08, 0.72], [0.001, 0.74]], 18).translate(x + dx, D.Yd, z));
    b.add(MT.dark, K.cyl(0.03, 0.03, 0.08, 8).translate(x + dx, D.Yd + 0.78, z)); b.add(MT.dark, K.torus(0.145, 0.012, 4, 16).rotateX(Math.PI / 2).translate(x + dx, D.Yd + 0.4, z)); }
  b.add(MT.red, K.rbox(0.36, 0.3, 0.1, 0.02).translate(D.cabX0 + 0.25, D.Yd + 1.2, D.cabZ1 - 0.35));
  b.add(MT.black, K.box(0.2, 0.1, 0.01).translate(D.cabX0 + 0.25, D.Yd + 1.24, D.cabZ1 - 0.295));
  b.add(MT.red, K.tube([[x + 0.18, D.Yd + 0.7, z], [x + 0.5, D.Yd + 1.2, z + 0.4], [D.xH0 + 1.2 * s, D.yRoof - 0.2, -D.zH + 0.2]], 0.015 * s + 0.005, 14, 6));
}
function ctrlInto(K, MT, D, b) {
  const x = D.cabX0 + 0.32, y = D.cabY + 0.55, z = (D.cabZ0 + D.cabZ1) / 2 + 0.3;
  b.add(MT.elecC, K.rbox(0.18, 0.4, 0.5, 0.02).translate(x, y, z));
  for (let j = 0; j < 4; j++) b.add(MT.black, K.box(0.01, 0.04, 0.4).translate(x + 0.095, y - 0.12 + j * 0.08, z));
  b.add(MT.black, K.rbox(0.05, 0.24, 0.32, 0.01).rotateZ(-0.2).translate(D.cabX1 - 0.45, D.cabY + 1.15, D.cabZ1 - 0.32));
  b.add(MT.glass, K.box(0.006, 0.19, 0.27).rotateZ(-0.2).translate(D.cabX1 - 0.42, D.cabY + 1.16, D.cabZ1 - 0.32));
}
function ecabInto(K, MT, D, b) {
  const x0 = D.cabX0 + 0.3, x1 = x0 + 0.75, z0 = D.cabZ0 + 0.22, z1 = z0 + 0.55, h = Math.min(1.6, D.sp.rz - 0.2), y = D.Yd;
  b.add(MT.elecC, K.rbox(x1 - x0, h, z1 - z0, 0.02).translate((x0 + x1) / 2, y + h / 2, (z0 + z1) / 2));
  b.add(MT.dark, K.box(0.006, h - 0.1, 0.012).translate(x1 + 0.004, y + h / 2, (z0 + z1) / 2));
  b.add(MT.steel, K.box(0.03, 0.12, 0.03).translate(x1 + 0.02, y + h * 0.55, (z0 + z1) / 2 + 0.1));
  for (let j = 0; j < 4; j++) b.add(MT.black, K.box(0.006, 0.03, 0.3).translate(x1 + 0.004, y + 0.15 + j * 0.06, (z0 + z1) / 2 - 0.05));
  b.add(MT.yel, K.box(0.006, 0.1, 0.1).translate(x1 + 0.004, y + h * 0.8, z0 + 0.12));
}

/* ======================= бүхээг, шат, хашлага (хүний хэмжээ) ======================= */
function riserInto(K, MT, D, b) {
  const x0 = D.cabX0 + 0.15, x1 = D.xF - 0.6 * D.s, z0 = D.cabZ0 + 0.1, z1 = D.cabZ1 - 0.25, y0 = D.Yd, y1 = D.cabY - 0.12, U = MT.body2;
  for (const x of [x0, x1]) for (const z of [z0, z1]) b.add(U, K.box(0.2, y1 - y0, 0.2).translate(x, (y0 + y1) / 2, z));
  for (const z of [z0, z1]) { b.add(U, K.box(x1 - x0 + 0.2, 0.18, 0.18).translate((x0 + x1) / 2, y1 - 0.09, z)); b.add(U, K.rodG([x0, y0 + 0.2, z], [x1, y1 - 0.2, z], 0.05, 0.05, 8)); }
  for (const x of [x0, x1]) b.add(U, K.box(0.18, 0.18, z1 - z0).translate(x, y1 - 0.09, (z0 + z1) / 2));
  const px0 = D.cabX0 - 0.75, px1 = D.cabX1 + 0.05, pz0 = D.cabZ0 - 0.02, pz1 = D.cabZ1 + 0.05;
  b.add(MT.grate, K.box(px1 - px0, 0.08, pz1 - pz0).translate((px0 + px1) / 2, D.cabY - 0.04, (pz0 + pz1) / 2));
  b.add(U, K.box(px1 - px0, 0.12, 0.06).translate((px0 + px1) / 2, D.cabY - 0.1, pz1));
}
function cabinInto(K, MT, D, b) {
  const x0 = D.cabX0, x1 = D.cabX1, z0 = D.cabZ0 + 0.02, z1 = D.cabZ1, y0 = D.cabY, H = D.Hcb, y1 = y0 + H, P = MT.cabP, xm = x1 - 0.14;
  b.add(MT.dark, K.box(x1 - x0, 0.08, z1 - z0).translate((x0 + x1) / 2, y0 + 0.04, (z0 + z1) / 2));
  b.add(P, K.rbox(x1 - x0 + 0.06, 0.12, z1 - z0 + 0.06, 0.03).translate((x0 + x1) / 2, y1, (z0 + z1) / 2));
  for (const z of [z0, z1]) { b.add(P, K.box(0.12, H, 0.12).translate(x0 + 0.06, y0 + H / 2, z)); b.add(P, K.rodG([x1 - 0.04, y0 + 0.1, z], [xm, y1 - 0.05, z], 0.06, 0.06, 8)); }
  b.add(P, K.box(0.08, H, 0.1).translate((x0 + x1) / 2 - 0.15, y0 + H / 2, z0));
  b.add(P, K.box(0.06, H * 0.45, z1 - z0).translate(x0 + 0.03, y0 + H * 0.22, (z0 + z1) / 2));
  b.add(P, K.box(0.06, H * 0.5, z1 - z0).translate(x0 + 0.03, y1 - H * 0.25, (z0 + z1) / 2));
  b.add(P, K.box(0.08, 0.75, z1 - z0).translate(x1 - 0.04, y0 + 0.4, (z0 + z1) / 2));
  b.add(P, K.box(x1 - x0, 0.75, 0.05).translate((x0 + x1) / 2, y0 + 0.4, z1)); b.add(P, K.box(x1 - x0, 0.75, 0.05).translate((x0 + x1) / 2, y0 + 0.4, z0));
  for (const z of [z0, z1]) b.add(MT.glass, K.box(x1 - x0 - 0.2, H - 0.85, 0.012).translate((x0 + x1) / 2 - 0.05, y0 + 0.78 + (H - 0.85) / 2, z));
  b.add(MT.glass, K.box(0.012, H * 0.42, z1 - z0 - 0.14).translate(x0 + 0.01, y0 + H * 0.66, (z0 + z1) / 2));
  b.add(MT.black, K.box(0.03, 0.02, 0.35).translate((x0 + x1) / 2 - 0.45, y0 + 1.1, z0 - 0.03));
  b.add(MT.dark, K.box(0.7, 0.05, z1 - z0 + 0.04).translate(x1 - 0.1, y1 + 0.05, (z0 + z1) / 2));
  for (let i = 0; i < 4; i++) b.add(P, K.box(0.05, 0.05, z1 - z0).translate(x1 - 0.38 + i * 0.1, y1 + 0.1, (z0 + z1) / 2));
}
function glassInto(K, MT, D, b) {
  const x1 = D.cabX1, z0 = D.cabZ0 + 0.08, z1 = D.cabZ1 - 0.06, y0 = D.cabY + 0.8, y1 = D.cabY + D.Hcb - 0.08, xm = x1 - 0.14, l = Math.hypot(x1 - xm, y1 - y0);
  b.add(MT.glass, K.box(0.016, l, z1 - z0).rotateZ(Math.atan2(xm - x1, y1 - y0) * -1).translate((x1 + xm) / 2 - 0.02, (y0 + y1) / 2, (z0 + z1) / 2));
  b.add(MT.black, K.box(0.02, 0.03, z1 - z0).translate(x1 - 0.03, y0, (z0 + z1) / 2)); b.add(MT.black, K.box(0.02, 0.03, z1 - z0).translate(xm - 0.03, y1, (z0 + z1) / 2));
}
function wiperInto(K, MT, D, b) {
  const x1 = D.cabX1, zc = (D.cabZ0 + D.cabZ1) / 2, y0 = D.cabY + 0.85;
  b.add(MT.black, K.cylX(0.03, 0.06, 8).translate(x1 + 0.01, y0, zc)); b.add(MT.black, K.box(0.015, 0.75, 0.025).rotateX(0.5).translate(x1 - 0.02, y0 + 0.33, zc - 0.17));
  b.add(MT.rubber, K.box(0.02, 0.8, 0.02).rotateX(0.5).translate(x1 - 0.01, y0 + 0.42, zc - 0.2));
  b.add(MT.dark, K.rbox(0.18, 0.22, 0.14, 0.02).translate(D.cabX0 - 0.2, D.cabY + 0.12, D.cabZ1 - 0.12));
}
function seatInto(K, MT, D, b) {
  const x = (D.cabX0 + D.cabX1) / 2 - 0.05, y = D.cabY + 0.08, z = (D.cabZ0 + D.cabZ1) / 2 - 0.05;
  b.add(MT.dark, K.cyl(0.08, 0.12, 0.3, 14).translate(x, y + 0.15, z)); b.add(MT.seat, K.rbox(0.52, 0.12, 0.5, 0.04).translate(x, y + 0.36, z));
  b.add(MT.seat, K.rbox(0.12, 0.7, 0.48, 0.05).rotateZ(0.12).translate(x - 0.27, y + 0.74, z)); b.add(MT.seat, K.rbox(0.14, 0.14, 0.26, 0.04).translate(x - 0.32, y + 1.15, z));
  b.add(MT.yel, K.box(0.03, 0.03, 0.3).translate(x + 0.05, y + 0.45, z + 0.27));
}
function consInto(K, MT, D, b) {
  const x = (D.cabX0 + D.cabX1) / 2 + 0.05, y = D.cabY + 0.08, zc = (D.cabZ0 + D.cabZ1) / 2 - 0.05;
  for (const k of [-1, 1]) { const z = zc + k * 0.38;
    b.add(MT.seat, K.rbox(0.62, 0.62, 0.2, 0.03).translate(x, y + 0.31, z)); b.add(MT.black, K.rbox(0.5, 0.06, 0.2, 0.02).translate(x + 0.04, y + 0.64, z));
    b.add(MT.black, K.rodG([x + 0.18, y + 0.66, z], [x + 0.2, y + 0.82, z], 0.015)); b.add(MT.black, K.rbox(0.06, 0.12, 0.06, 0.02).translate(x + 0.2, y + 0.88, z)); }
  b.add(MT.black, K.rbox(0.22, 0.5, Math.max(0.5, D.Wc - 0.6), 0.03).translate(D.cabX1 - 0.25, y + 0.25, zc));
  for (const k of [-1, 1]) b.add(MT.black, K.rodG([D.cabX1 - 0.4, y + 0.06, zc + k * 0.15], [D.cabX1 - 0.25, y + 0.5, zc + k * 0.15], 0.015));
}
function hvacInto(K, MT, D, b) {
  const x = D.cabX0 + 0.5, y = D.cabY + D.Hcb + 0.06, z = (D.cabZ0 + D.cabZ1) / 2 - 0.1;
  b.add(MT.white, K.rbox(0.85, 0.34, Math.min(1.2, D.Wc - 0.4), 0.05).translate(x, y + 0.17, z));
  b.add(MT.black, K.lathe([[0.17, 0], [0.2, 0], [0.2, 0.03], [0.17, 0.03], [0.17, 0]], 24).translate(x, y + 0.34, z + 0.18));
  for (let i = 0; i < 4; i++) b.add(MT.steel, K.box(0.36, 0.01, 0.012).rotateY((i * Math.PI) / 4).translate(x, y + 0.37, z + 0.18));
  for (let i = 0; i < 5; i++) b.add(MT.black, K.box(0.012, 0.18, 0.4).translate(x - 0.43, y + 0.17, z - 0.2 + i * 0.1));
}
function mirrorInto(K, MT, D, b) {
  const s = D.s;
  for (const [x, z, k] of [[D.xF - 0.05, D.Wu - 0.05, 1], [D.cabX0 - 0.55, -D.Wu + 0.04, -1]]) {
    const y = (k > 0 ? D.Yd : D.Yd) + 1.15;
    b.add(MT.dark, K.rodG([x, y, z], [x + 0.25, y + 0.35, z + k * 0.25], 0.02));
    b.add(MT.black, K.rbox(0.05, 0.45, 0.3, 0.02).rotateY(k * 0.5).translate(x + 0.27, y + 0.55, z + k * 0.27));
    b.add(MT.glass, K.box(0.01, 0.4, 0.26).rotateY(k * 0.5).translate(x + 0.3, y + 0.55, z + k * 0.28)); void s;
  }
}
// шат: inc — гидравлик налуу шат (буулгасан байрлал), lad — эргэдэг шат
function stairGeo(D) {
  const inc = D.sp.stair === "inc", w = inc ? 0.8 : 0.62, zc = -D.zOut - 0.14 - w / 2, top = [D.cabX0 - 0.45, D.Yd, zc];
  const a = (inc ? 46 : 76) * D2R, y0 = inc ? 0.25 : 0.45, L = (D.Yd - y0) / Math.sin(a);
  return { inc, top, bot: [top[0] - L * Math.cos(a), y0, zc], w, L, zc };
}
function stairInto(K, MT, D, b) {
  const g = stairGeo(D), { top, bot, w, zc } = g, zz = [zc - w / 2, zc + w / 2];
  const T0 = [top[0], top[1], zc], B0 = [bot[0], bot[1], zc];
  for (const z of zz) {
    b.add(MT.body, K.rodG([B0[0], B0[1], z], [T0[0], T0[1], z], 0.045, 0.045, 8));
    b.add(MT.yel, K.rodG([B0[0], B0[1] + 1.0, z], [T0[0], T0[1] + 1.0, z], 0.022, 0.022, 8));
    const n = Math.max(3, Math.round(g.L / 1.2));
    for (let i = 0; i <= n; i++) { const t = i / n, p = [B0[0] + (T0[0] - B0[0]) * t, B0[1] + (T0[1] - B0[1]) * t]; b.add(MT.yel, K.rodG([p[0], p[1], z], [p[0], p[1] + 1.0, z], 0.018, 0.018, 6)); }
  }
  const n = Math.max(4, Math.round((T0[1] - B0[1]) / (g.inc ? 0.24 : 0.3)));
  for (let i = 1; i < n; i++) { const t = i / n, x = B0[0] + (T0[0] - B0[0]) * t, y = B0[1] + (T0[1] - B0[1]) * t;
    b.add(g.inc ? MT.grate : MT.steel, g.inc ? K.box(0.26, 0.04, w - 0.06).translate(x, y, zc) : K.cylZ(0.022, w - 0.04, 8).translate(x, y, zc)); }
  const pz0 = zc - w / 2 - 0.05, pz1 = -D.Wu + 0.05; b.add(MT.grate, K.box(0.7, 0.05, pz1 - pz0).translate(T0[0] + 0.3, T0[1] - 0.03, (pz0 + pz1) / 2));
  if (g.inc) { b.add(MT.hydC, K.rodG([T0[0] + 0.3, D.Yd - 0.25 * D.s, zc + 0.15], lerp3(B0, T0, 0.7), 0.05, 0.05, 10));
    b.add(MT.bright, K.rodG(lerp3(B0, T0, 0.7), lerp3(B0, T0, 0.6), 0.025, 0.025, 8)); }
}
const lerp3 = (a, c, t) => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t, a[2] + (c[2] - a[2]) * t];
// хашлага: цэгүүдийн дагуу багана (1.1 м), дээд ба дунд хашлага, хөлийн хавтан
function railAlong(K, MT, b, pts, y0, toe = true) {
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], c = pts[i + 1], l = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.max(1, Math.round(l / 1.5));
    for (const h of [1.1, 0.55]) b.add(MT.yel, K.rodG([a[0], y0 + h, a[1]], [c[0], y0 + h, c[1]], 0.022, 0.022, 8));
    if (toe) b.add(MT.yel, K.box(l, 0.12, 0.01).rotateY(-Math.atan2(c[1] - a[1], c[0] - a[0])).translate((a[0] + c[0]) / 2, y0 + 0.07, (a[1] + c[1]) / 2));
    for (let j = i === 0 ? 0 : 1; j <= n; j++) { const t = j / n, x = a[0] + (c[0] - a[0]) * t, z = a[1] + (c[1] - a[1]) * t; b.add(MT.yel, K.rodG([x, y0, z], [x, y0 + 1.1, z], 0.024, 0.024, 8)); }
  }
}
function rail1Into(K, MT, D, b) {
  const s = D.s, z = D.Wu - 0.04, x0 = D.xH0 + 0.2 * s;
  railAlong(K, MT, b, [[x0, z], [D.xF - 0.05, z], [D.xF - 0.05, D.bcz + 0.45 * s]], D.Yd);
}
function rail2Into(K, MT, D, b) {
  const s = D.s, z = -D.Wu + 0.04, x0 = D.xH0 + 0.2 * s, st = stairGeo(D);
  railAlong(K, MT, b, [[x0, z], [st.top[0] - 0.55, z]], D.Yd);
  railAlong(K, MT, b, [[D.cabX0 - 0.72, D.cabZ1 + 0.02], [D.cabX0 - 0.72, D.cabZ0 - 0.0], [D.cabX1 + 0.02, D.cabZ0 - 0.0]], D.cabY, false);
}
// дээврийн явган зам: сараалж, дээврийн хашлага, дээвэр рүү гарах шат
function walkInto(K, MT, D, b) {
  const s = D.s, y = D.yRoof + 0.05 * s, x0 = D.xH0 + 0.2 * s, x1 = D.xH1 - 0.15 * s, z = D.zH - 0.15;
  b.add(MT.grate, K.box(x1 - x0, 0.04, 0.6).translate((x0 + x1) / 2, y + 0.02, z - 0.3));
  b.add(MT.grate, K.box(0.6, 0.04, 2 * z - 0.6).translate(x1 - 0.3, y + 0.02, 0));
  if (K.hi) for (let i = 0; i < 24; i++) b.add(MT.black, K.box(0.01, 0.045, 0.58).translate(x0 + 0.1 + (i * (x1 - x0 - 0.2)) / 23, y + 0.025, z - 0.3));
  railAlong(K, MT, b, [[x0, D.zH], [x1 + 0.1, D.zH], [x1 + 0.1, -D.zH], [x0 + 1.2 * s, -D.zH]], y, false);
  const lx = x1 - 0.6, lz = D.zH + 0.25;
  for (const k of [-1, 1]) b.add(MT.steel, K.rodG([lx + k * 0.22, D.Yd, lz], [lx + k * 0.22, y + 1.0, lz], 0.022));
  for (let i = 1; i * 0.3 < D.Hh; i++) b.add(MT.steel, K.cylX(0.016, 0.44, 6).translate(lx, D.Yd + i * 0.3, lz));
}
function escInto(K, MT, D, b) {
  const x = D.cabX0 - 0.55, z = D.cabZ0 - 0.18, y0 = 0.6, y1 = D.cabY + 0.95;
  for (const k of [-1, 1]) b.add(MT.yel, K.rodG([x + k * 0.22, y0, z], [x + k * 0.22, y1, z], 0.022));
  for (let y = y0 + 0.3; y < y1 - 0.9; y += 0.3) b.add(MT.steel, K.cylX(0.015, 0.44, 6).translate(x, y, z));
  for (let y = D.cabY + 0.2; y < y1 - 0.1; y += 0.5) b.add(MT.yel, K.torus(0.36, 0.015, 4, 16, Math.PI).rotateX(Math.PI / 2).rotateY(Math.PI).translate(x, y, z + 0.0));
}
function extInto(K, MT, D, b) {
  for (const p of [[D.cabX0 - 0.6, D.cabY + 0.6, D.cabZ1 + 0.0], [stairGeo(D).top[0] + 0.25, D.Yd + 0.7, -D.Wu + 0.12]]) {
    b.add(MT.red, K.lathe([[0.001, 0], [0.09, 0], [0.09, 0.42], [0.05, 0.5], [0.001, 0.5]], 14).translate(p[0], p[1] - 0.25, p[2]));
    b.add(MT.black, K.box(0.04, 0.06, 0.1).translate(p[0], p[1] + 0.28, p[2])); b.add(MT.black, K.tube([[p[0], p[1] + 0.3, p[2] + 0.04], [p[0] + 0.1, p[1] + 0.1, p[2] + 0.1], [p[0] + 0.1, p[1] - 0.1, p[2] + 0.1]], 0.01,
      8, 4));
    b.add(MT.dark, K.box(0.04, 0.3, 0.22).translate(p[0] - 0.1, p[1], p[2]));
  }
}

/* ======================= ажлын тоноглол ======================= */
// тоноглолын чухал цэгүүд (attPose-ийн дараа): цилиндрийн холбох цэг, хөшүүрэг
function attPts(D) {
  const s = D.s, g = D.sg;
  D.cb0 = [D.xF - 0.22 * s, D.Yd + 0.3 * s]; D.bcz = D.bw + 0.3 * s; D.sw = (D.fs ? 0.45 : 0.36) * s;
  D.zOut = Math.max(D.Wu, D.tz + D.Wp / 2);
  const d1 = nrm2(D.F0, D.K), d2 = nrm2(D.K, D.T), n1 = perp(d1), n2 = perp(d2), sm = add2(n1, n2), sl = Math.hypot(sm[0], sm[1]) || 1, nk = [sm[0] / sl, sm[1] / sl];
  Object.assign(D, { d1, d2, n1, n2, nk, ns: perp(D.sd) });
  if (!D.fs) {
    const lFK = Math.hypot(D.K[0] - D.F0[0], D.K[1] - D.F0[1]);
    D.bTop = [add2(D.F0, n1, D.bh0 * 0.75), add2(D.K, nk, D.bh1), add2(D.T, n2, 0.42 * s)];
    D.bBot = [add2(D.F0, n1, -D.bh0), add2(D.K, nk, -D.bh1 * 0.9), add2(D.T, n2, -0.42 * s)];
    D.bc1 = add2(lerp2(D.bBot[0], D.bBot[1], 0.46), n1, -0.2 * s); D.bc1f = 0.46; void lFK;
    D.sc0 = add2(lerp2(D.bTop[0], D.bTop[1], 0.82), nk, 0.28 * s);
    D.bkc0 = add2(add2(D.T, D.ns, 0.55 * s), D.sd, 0.55 * s);
    D.Lp = add2(D.B, [0.52 * g, 0.48 * g]); D.Sp = add2(add2(D.B, D.sd, -0.85 * g), D.ns, 0.28 * g); D.J = add2(add2(D.Sp, D.ns, 0.62 * g), D.sd, -0.1 * g);
  } else {
    const d = nrm2(D.F0, D.T), n = perp(d);
    D.bTop = [add2(D.F0, n, D.bh0 * 0.8), add2(D.K, n, D.bh1), add2(D.T, n, 0.5 * s)];
    D.bBot = [add2(D.F0, n, -D.bh0), add2(D.K, n, -D.bh1), add2(D.T, n, -0.5 * s)];
    D.bc1 = add2(lerp2(D.bBot[0], D.bBot[1], 0.85), n, -0.18 * s); D.bc1f = 0.85;
    D.sc0 = add2(lerp2(D.bTop[0], D.bTop[1], 0.35), n, 0.26 * s);
    D.bkc0 = add2(lerp2(D.bBot[1], D.bBot[2], 0.55), n, -0.16 * s);
    D.bk1 = add2(D.bk0, [0.12 * D.Lb, 0.98 * D.Hb]);
  }
}
const P3 = (p, z) => [p[0], p[1], z];
// гидравлик цилиндр: a — их биеийн нүд, c — штокийн нүд (x, y), za/zc — z
function cylInto(K, MT, b, a, c, za, zc, rb, rr, f = 0.6) {
  const A = P3(a, za), C = P3(c, zc), M = lerp3(A, C, f), G = lerp3(A, C, f - 0.04);
  b.add(MT.body, K.rodG(A, M, rb, rb, 18)); b.add(MT.dark, K.rodG(G, lerp3(A, C, f + 0.015), rb * 1.12, rb * 1.12, 18));
  b.add(MT.dark, K.rodG(A, lerp3(A, C, 0.04), rb * 1.12, rb * 1.12, 18));
  b.add(MT.bright, K.rodG(lerp3(A, C, f - 0.02), lerp3(C, A, 0.03), rr, rr, 14));
  for (const p of [A, C]) b.add(MT.dark, K.cylZ(rb * 0.85, rb * 1.3, 16).translate(p[0], p[1], p[2]));
  const u = lerp3(A, C, 0.08), v = lerp3(A, C, f - 0.08), up = [0, rb * 1.15, 0];
  b.add(MT.hydH, K.rodG([u[0] + up[0], u[1] + up[1], u[2]], [v[0], v[1] + up[1], v[2]], rb * 0.2, rb * 0.2, 6));
}
function boomInto(K, MT, D, b) {
  const s = D.s, w = 2 * D.bw, pts = D.bTop.concat(D.bBot.slice().reverse());
  b.add(MT.body, K.prof(pts, w, 0, 0.015 * s));
  b.add(MT.body, K.cylZ(0.34 * s, w + 0.05 * s, 24).translate(D.F0[0], D.F0[1], 0));
  b.add(MT.body, K.cylZ(0.38 * s, w + 0.06 * s, 24).translate(D.T[0], D.T[1], 0));
  for (const k of [-1, 1]) {
    // сумын цилиндрийн чих (сумын доор), ишний цилиндрийн чих (дээр)
    const c = D.bc1, f = D.bc1f, p0 = lerp2(D.bBot[0], D.bBot[1], f - 0.08), p1 = lerp2(D.bBot[0], D.bBot[1], Math.min(1, f + 0.08));
    b.add(MT.body, K.prof([p0, p1, add2(c, D.n1, -0.05 * s), add2(c, D.d1, -0.25 * s)], 0.08 * s, k * (D.bw - 0.04 * s)));
    for (let i = 0; i < 3; i++) b.add(MT.dark, K.box(0.03 * s, 0.03 * s, 0.01).translate(...lerp2(D.bTop[0], D.bTop[1], 0.2 + i * 0.25), k * (D.bw + 0.005)));
  }
  b.add(MT.dark, K.cylZ(0.17 * s, w + 0.1 * s, 16).translate(D.bc1[0], D.bc1[1], 0));
  const q0 = lerp2(D.bTop[0], D.bTop[1], 0.7), q1 = lerp2(D.bTop[1], D.bTop[2], 0.08);
  for (const k of [-1, 1]) b.add(MT.body, K.prof([q0, q1, add2(D.sc0, D.d2, 0.1 * s), add2(D.sc0, D.d1, -0.25 * s)], 0.08 * s, k * (D.sp.stc > 1 ? 0.45 * s : 0.2 * s)));
  b.add(MT.dark, K.cylZ(0.15 * s, (D.sp.stc > 1 ? 0.9 : 0.4) * s + 0.1 * s, 16).translate(D.sc0[0], D.sc0[1], 0));
  if (D.fs) { const r0 = lerp2(D.bBot[1], D.bBot[2], 0.45), r1 = lerp2(D.bBot[1], D.bBot[2], 0.68);
    for (const k of [-1, 1]) b.add(MT.body, K.prof([r0, r1, add2(D.bkc0, D.d2, 0.2 * s), add2(D.bkc0, D.d2, -0.2 * s)], 0.08 * s, k * (D.sw + 0.28 * s)));
    b.add(MT.dark, K.cylZ(0.14 * s, 2 * (D.sw + 0.34 * s), 16).translate(D.bkc0[0], D.bkc0[1], 0)); }
}
function fpinInto(K, MT, D, b) {
  const s = D.s, w = 2 * D.bw + 0.5 * s;
  b.add(MT.steel, K.cylZ(0.15 * s, w, 18).translate(D.F0[0], D.F0[1], 0));
  for (const k of [-1, 1]) { b.add(MT.dark, K.cylZ(0.24 * s, 0.05 * s, 18).translate(D.F0[0], D.F0[1], k * w / 2)); b.add(MT.yel, K.cylZ(0.03 * s, 0.03 * s, 8).translate(D.F0[0] + 0.12 * s, D.F0[1] + 0.12 * s,
    k * (w / 2 + 0.03 * s))); }
}
function bmcInto(K, MT, D, b, k) { const s = D.s; cylInto(K, MT, b, D.cb0, D.bc1, k * D.bcz, k * (D.bw + 0.1 * s), 0.21 * s * (D.fs ? 1.1 : 1), 0.13 * s * (D.fs ? 1.1 : 1), 0.58); }
const stZ = (D, k) => (D.sp.stc > 1 ? k * 0.32 * D.s : 0);
const bkZ = (D, k) => (D.fs ? k * (D.sw + 0.28 * D.s) : D.sp.bkc > 1 ? k * 0.24 * D.s : 0);
function stcInto(K, MT, D, b, k) { const s = D.s, z = stZ(D, k); cylInto(K, MT, b, D.sc0, D.E, z, z, 0.19 * s, 0.12 * s, 0.55); }
function stickInto(K, MT, D, b) {
  const s = D.s, n = D.ns, a = D.fs ? 0.38 : 0.34, c = D.fs ? 0.32 : 0.28, pts = [add2(D.E, n, a * s), add2(D.B, n, c * s), add2(D.B, n, -c * s), add2(D.E, n, -(a + 0.02) * s)];
  b.add(MT.body, K.prof(pts, 2 * D.sw, 0, 0.012 * s));
  b.add(MT.body, K.cylZ(0.36 * s, 2 * D.bw + 0.04 * s, 24).translate(D.T[0], D.T[1], 0));
  b.add(MT.dark, K.cylZ(0.2 * s, (D.sp.stc > 1 ? 0.95 : 0.5) * s, 18).translate(D.E[0], D.E[1], 0));
  b.add(MT.body, K.cylZ(0.24 * s, 2 * D.sw + 0.1 * s, 20).translate(D.B[0], D.B[1], 0));
  if (!D.fs) { b.add(MT.dark, K.cylZ(0.13 * s, 2 * D.sw + 0.14 * s, 16).translate(D.Sp[0], D.Sp[1], 0));
    for (const k of [-1, 1]) b.add(MT.body, K.prof([add2(D.T, n, 0.32 * s), add2(add2(D.T, D.sd, 0.9 * s), n, 0.3 * s), add2(D.bkc0, D.sd, 0.2 * s), add2(D.bkc0, D.sd, -0.25 * s)], 0.07 * s,
      k * (D.sp.bkc > 1 ? 0.36 * s : 0.16 * s)));
    b.add(MT.dark, K.cylZ(0.13 * s, (D.sp.bkc > 1 ? 0.82 : 0.42) * s, 16).translate(D.bkc0[0], D.bkc0[1], 0)); }
}
function bkcInto(K, MT, D, b, k) {
  const s = D.s, z = bkZ(D, k);
  if (D.fs) cylInto(K, MT, b, D.bkc0, D.bk1, z, z, 0.18 * s, 0.11 * s, 0.6);
  else cylInto(K, MT, b, D.bkc0, D.J, z, z, 0.17 * s, 0.11 * s, 0.6);
}
function linkInto(K, MT, D, b) {
  const s = D.s, g = D.sg, z1 = D.sw + 0.12 * s, z2 = D.sp.bkc > 1 ? 0.12 * s : 0.13 * s;
  for (const k of [-1, 1]) {
    b.add(MT.body, K.beamG(P3(D.Sp, k * z1), P3(D.J, k * z1), 0.07 * s, 0.24 * g));
    b.add(MT.body, K.beamG(P3(D.J, k * (D.sp.bkc > 1 ? 0.36 * s + 0.12 * s : z2 + 0.08 * s)), P3(D.Lp, k * (D.sp.bkc > 1 ? 0.48 * s : z2 + 0.08 * s)), 0.08 * s, 0.26 * g));
  }
  for (const p of [D.Sp, D.J, D.Lp]) b.add(MT.steel, K.cylZ(0.09 * s, 2 * z1 + 0.16 * s, 14).translate(p[0], p[1], 0));
}
// урвуу шанага: хажуугийн хавтан, ёроол-нуруу, хүзүү, чих
const LUG = [[-0.32, -0.19], [0.36, 0.2], [0.72, 0.3], [0.72, 0.6], [0.5, 0.7], [0.2, 0.45], [-0.2, 0.2]];
function bucketInto(K, MT, D, b) {
  const s = D.s, W = D.Wb;
  if (D.fs) return fsBucketInto(K, MT, D, b);
  const P = D.bkP.map((p) => add2(D.B, p)), t = 0.07 * s, g = D.sg;
  for (const k of [-1, 1]) b.add(MT.body, K.prof(P, t, k * (W / 2 - t / 2), 0.01 * s));
  b.add(MT.body, K.band(P.slice(0, 7), -t, W - 0.04 * s));
  b.add(MT.body, K.band([P[8], P[0]], -t, W - 0.04 * s));
  b.add(MT.wear, K.beamG(P3(P[6], 0), P3(P[7], 0), W + 0.02 * s, 0.13 * s));
  b.add(MT.wear, K.band([add2(P[4], [0, -0.03 * s]), add2(P[5], [0, -0.03 * s]), add2(P[6], [0.1 * s, -0.03 * s])], 0.035 * s, W * 0.92));
  for (let i = 0; i < 5; i++) { const q = lerp2(P[1], P[3], i / 4); b.add(MT.wear, K.box(0.05 * s, 0.12 * s, W * 0.9).translate(q[0] + 0.03 * s, q[1], 0)); }
  for (const k of [-1, 1]) {
    b.add(MT.body, K.prof(LUG.map((p) => add2(D.B, [p[0] * g, p[1] * g])), 0.08 * s, k * (D.sw + 0.06 * s)));
    b.add(MT.wear, K.prof([P[6], P[7], add2(P[7], [0.05 * s, 0.35 * s]), add2(P[6], [0.3 * s, 0.3 * s])], 0.05 * s, k * (W / 2 + 0.02 * s)));
  }
  b.add(MT.body, K.cylZ(0.2 * s, 2 * D.sw + 0.24 * s, 20).translate(D.B[0], D.B[1], 0));
  b.add(MT.body, K.cylZ(0.16 * s, 2 * D.sw + 0.24 * s, 18).translate(D.Lp[0], D.Lp[1], 0));
}
function fsBucketInto(K, MT, D, b) {
  const s = D.s, W = D.Wb, t = 0.08 * s, P = D.fsP.map((p) => add2(D.bk0, p)), Lb = D.Lb, Hb = D.Hb;
  for (const k of [-1, 1]) b.add(MT.body, K.prof(P, t, k * (W / 2 - t / 2), 0.012 * s));
  b.add(MT.body, K.band([P[6], P[0], P[1], P[2]], t, W - 0.04 * s));
  b.add(MT.body, K.band([P[5], P[6]], t, W - 0.04 * s));
  b.add(MT.wear, K.beamG(P3(P[2], 0), P3(P[3], 0), W + 0.04 * s, 0.16 * s));
  const seam = add2(D.bk0, [0.62 * Lb, 0]);
  for (const k of [-1, 1]) {
    b.add(MT.dark, K.box(0.04 * s, 0.85 * Hb, 0.012).translate(seam[0], seam[1] + 0.43 * Hb, k * (W / 2 + 0.004)));
    b.add(MT.wear, K.prof([P[2], P[3], add2(P[3], [-0.1 * s, 0.45 * s]), add2(P[2], [-0.4 * s, 0.4 * s])], 0.05 * s, k * (W / 2 + 0.03 * s)));
    const zl = k * (D.sw + 0.08 * s);
    b.add(MT.body, K.prof([add2(D.bk0, [-0.02 * s, 0.32 * Hb]), add2(D.bk0, [0.25 * Lb, 0.5 * Hb]), add2(D.bk0, [0.3 * Lb, Hb + 0.05 * s]), add2(D.bk0, [0.02 * Lb, Hb + 0.15 * s]),
      add2(D.B, [-0.3 * s, 0])], 0.09 * s, zl));
    const zc = bkZ(D, k);
    b.add(MT.body, K.prof([add2(D.bk1, [-0.3 * s, -0.25 * s]), add2(D.bk1, [0.3 * s, -0.25 * s]), add2(D.bk1, [0.15 * s, 0.15 * s]), add2(D.bk1, [-0.2 * s, 0.15 * s])], 0.08 * s, zc + 0.12 * s));
    b.add(MT.body, K.prof([add2(D.bk1, [-0.3 * s, -0.25 * s]), add2(D.bk1, [0.3 * s, -0.25 * s]), add2(D.bk1, [0.15 * s, 0.15 * s]), add2(D.bk1, [-0.2 * s, 0.15 * s])], 0.08 * s, zc - 0.12 * s));
  }
  for (let i = 0; i < 4; i++) b.add(MT.wear, K.box(0.12 * s, 0.05 * s, W * 0.9).translate(D.bk0[0] + (0.25 + i * 0.18) * Lb, D.bk0[1] - 0.02 * s, 0));
  b.add(MT.body, K.cylZ(0.24 * s, 2 * D.sw + 0.3 * s, 20).translate(D.B[0], D.B[1], 0));
  for (const k of [-1, 1]) b.add(MT.dark, K.cylZ(0.13 * s, 0.4 * s, 16).translate(D.bk1[0], D.bk1[1], bkZ(D, k)));
}
// шүд ба адаптер (тоо нь шанагын өргөнөөс)
function teethInto(K, MT, D, b) {
  const s = D.s, W = D.Wb, n = Math.max(5, Math.round(W / 0.62)), g = D.fs ? 1 : D.sg;
  let base, d;
  if (D.fs) { const P = D.fsP.map((p) => add2(D.bk0, p)); base = lerp2(P[2], P[3], 0.55); d = nrm2([0, 0], [0.95, 0.28]); }
  else { const P = D.bkP.map((p) => add2(D.B, p)); base = lerp2(P[6], P[7], 0.6); d = nrm2(P[5], P[6]); d = nrm2([0, 0], add2(d, [0, 0.25])); }
  const nn = perp(d), la = 0.36 * g * (D.fs ? 1.15 : 1), lt = 0.34 * g * (D.fs ? 1.15 : 1), h0 = 0.12 * s, w0 = 0.13 * s * (D.fs ? 1.2 : 1);
  for (let i = 0; i < n; i++) {
    const z = -W / 2 + (W * (i + 0.5)) / n, p0 = add2(base, d, -0.1 * s), p1 = add2(base, d, la), p2 = add2(p1, d, lt);
    const q = (p, h, ww) => [[...add2(p, nn, -h), z - ww], [...add2(p, nn, -h), z + ww], [...add2(p, nn, h), z + ww], [...add2(p, nn, h), z - ww]];
    const A = q(p0, h0, w0), B = q(p1, h0 * 0.85, w0 * 0.9), C = q(p2, h0 * 0.15, w0 * 0.55);
    b.add(MT.dark, K.hexa([...A, ...B])); b.add(MT.wear, K.hexa([...B, ...C]));
    b.add(MT.steel, K.cylZ(0.025 * s, w0 * 2.1, 8).translate(...add2(p1, d, -0.08 * s), z));
  }
}
function clamInto(K, MT, D, b, k) {
  const s = D.s, z = k * (D.Wb / 2 - 0.45 * s), a = add2(D.bk0, [0.1 * D.Lb, D.Hb + 0.12 * s]), c = add2(D.bk0, [0.6 * D.Lb, 0.97 * D.Hb + 0.1 * s]);
  for (const p of [a, c]) for (const e of [-1, 1]) b.add(MT.body, K.prof([add2(p, [-0.2 * s, -0.2 * s]), add2(p, [0.2 * s, -0.2 * s]), add2(p, [0.1 * s, 0.08 * s]), add2(p, [-0.1 * s, 0.08 * s])], 0.05 * s,
    z + e * 0.13 * s));
  cylInto(K, MT, b, a, c, z, z, 0.1 * s, 0.06 * s, 0.6);
}
// тоноглолын гидравлик хоолой (сумын дээгүүр, ишний дагуу)
function ahoseInto(K, MT, D, b) {
  const s = D.s, r = 0.04 * s, o = 0.1 * s;
  for (const z of [-0.22 * s, 0.22 * s]) {
    const top = D.bTop.map((p, i) => add2(p, i === 0 ? D.n1 : i === 1 ? D.nk : D.n2, o));
    b.add(MT.hydH, K.tube([[D.F0[0] + 0.3 * s, D.F0[1] + 0.15 * s, z * 2.5], P3(lerp2(top[0], top[1], 0.3), z), P3(lerp2(top[0], top[1], 0.75), z), P3(add2(D.sc0, D.d1, -0.35 * s), z * 0.6)], r, 20, 6));
    if (!D.fs) b.add(MT.hydH, K.tube([P3(lerp2(top[0], top[1], 0.75), z * 1.4), P3(top[1], z * 1.4), P3(lerp2(top[1], top[2], 0.7), z * 1.4), P3(add2(D.T, D.ns, 0.45 * s), z * 1.3),
      P3(add2(D.bkc0, D.sd, -0.15 * s), z * 0.5)], r, 24, 6));
    else b.add(MT.hydH, K.tube([P3(add2(D.bBot[0], D.n1, -o), z * 2.5), P3(add2(lerp2(D.bBot[0], D.bBot[1], 0.8), D.n1, -o), z * 2.2), P3(add2(D.bkc0, D.d2, -0.3 * s), z * 3.2)], r, 18, 6));
  }
  for (const k of [-1, 1]) for (let i = 0; i < 4; i++) b.add(MT.dark, K.box(0.06 * s, 0.08 * s, 0.7 * s).translate(...add2(lerp2(D.bTop[0], D.bTop[1], 0.25 + i * 0.2), D.n1, o * 0.5), k * 0));
}

/* ======================= бүрэлдэхүүн (түлхүүр → дүүргэгч) ======================= */
function compMap(K, MT, D) {
  const C = {}, ne = D.zE.length;
  C.cbody = (b) => cbodyInto(K, MT, D, b); C.ring = (b) => ringInto(K, MT, D, b); C.rj = (b) => rjInto(K, MT, D, b);
  for (const i of [1, 2]) {
    const sd = i === 1 ? 1 : -1;
    C["tf" + i] = (b) => tfInto(K, MT, D, b, sd); C["rol" + i] = (b) => rolInto(K, MT, D, b, sd); C["car" + i] = (b) => carInto(K, MT, D, b, sd);
    C["idl" + i] = (b) => idlInto(K, MT, D, b, sd); C["ten" + i] = (b) => tenInto(K, MT, D, b, sd); C["spr" + i] = (b) => sprInto(K, MT, D, b, sd);
    C["fd" + i] = (b) => fdInto(K, MT, D, b, sd); C["tm" + i] = (b) => tmInto(K, MT, D, b, sd);
  }
  C.uframe = (b) => uframeInto(K, MT, D, b); C.roof = (b) => roofInto(K, MT, D, b); C.cw = (b) => cwInto(K, MT, D, b);
  C.rad = (b) => radInto(K, MT, D, b); C.fan = (b) => fanInto(K, MT, D, b); C.grd = (b) => grdInto(K, MT, D, b); C.fuel = (b) => fuelInto(K, MT, D, b);
  for (let i = 0; i < ne; i++) {
    const n = i + 1;
    C["mnt" + n] = (b) => mntInto(K, MT, D, b, i); C["eng" + n] = (b) => engInto(K, MT, D, b, i); C["airf" + n] = (b) => airfInto(K, MT, D, b, i); C["exh" + n] = (b) => exhInto(K, MT, D, b, i);
    C["pto" + n] = (b) => ptoInto(K, MT, D, b, i); C["pump" + (2 * i + 1)] = (b) => pumpInto(K, MT, D, b, i, -1); C["pump" + (2 * i + 2)] = (b) => pumpInto(K, MT, D, b, i, 1);
    C["ecu" + n] = (b) => ecuInto(K, MT, D, b, i); C["st" + n] = (b) => stInto(K, MT, D, b, i); C["alt" + n] = (b) => altInto(K, MT, D, b, i);
  }
  D.swa.forEach((_, j) => { C["swd" + (j + 1)] = (b) => swdInto(K, MT, D, b, j); });
  C.htank = (b) => htankInto(K, MT, D, b); C.rfilt = (b) => rfiltInto(K, MT, D, b); C.mcv1 = (b) => mcvInto(K, MT, D, b, 0); C.mcv2 = (b) => mcvInto(K, MT, D, b, 1);
  C.hose = (b) => hoseInto(K, MT, D, b); C.cool = (b) => coolInto(K, MT, D, b); C.lube = (b) => lubeInto(K, MT, D, b); C.pilot = (b) => pilotInto(K, MT, D, b); C.acc = (b) => accInto(K, MT, D, b);
  C.bat1 = (b) => batInto(K, MT, D, b, 0); C.bat2 = (b) => batInto(K, MT, D, b, 1); C.isob = (b) => isobInto(K, MT, D, b); C.harn = (b) => harnInto(K, MT, D, b);
  C.ctrl = (b) => ctrlInto(K, MT, D, b); C.ecab = (b) => ecabInto(K, MT, D, b); C.lmpb = (b) => lmpbInto(K, MT, D, b); C.lmpd = (b) => lmpdInto(K, MT, D, b);
  C.cam = (b) => camInto(K, MT, D, b); C.bcn = (b) => bcnInto(K, MT, D, b); C.sens = (b) => sensInto(K, MT, D, b); C.gnd = (b) => gndInto(K, MT, D, b); C.fire = (b) => fireInto(K, MT, D, b);
  C.riser = (b) => riserInto(K, MT, D, b); C.cabin = (b) => cabinInto(K, MT, D, b); C.glass = (b) => glassInto(K, MT, D, b); C.wiper = (b) => wiperInto(K, MT, D, b);
  C.seat = (b) => seatInto(K, MT, D, b); C.cons = (b) => consInto(K, MT, D, b); C.hvac = (b) => hvacInto(K, MT, D, b); C.mirror = (b) => mirrorInto(K, MT, D, b);
  C.stair = (b) => stairInto(K, MT, D, b); C.walk = (b) => walkInto(K, MT, D, b); C.rail1 = (b) => rail1Into(K, MT, D, b); C.rail2 = (b) => rail2Into(K, MT, D, b);
  C.esc = (b) => escInto(K, MT, D, b); C.ext = (b) => extInto(K, MT, D, b);
  C.boom = (b) => boomInto(K, MT, D, b); C.fpin = (b) => fpinInto(K, MT, D, b); C.bmc1 = (b) => bmcInto(K, MT, D, b, -1); C.bmc2 = (b) => bmcInto(K, MT, D, b, 1);
  C.stick = (b) => stickInto(K, MT, D, b); C.bucket = (b) => bucketInto(K, MT, D, b); C.teeth = (b) => teethInto(K, MT, D, b); C.ahose = (b) => ahoseInto(K, MT, D, b);
  for (let k = 0; k < D.sp.stc; k++) C["stc" + (k + 1)] = (b) => stcInto(K, MT, D, b, D.sp.stc > 1 ? (k ? 1 : -1) : 0);
  for (let k = 0; k < D.sp.bkc; k++) C["bkc" + (k + 1)] = (b) => bkcInto(K, MT, D, b, D.sp.bkc > 1 ? (k ? 1 : -1) : 0);
  if (D.fs) { C.clam1 = (b) => clamInto(K, MT, D, b, -1); C.clam2 = (b) => clamInto(K, MT, D, b, 1); } else C.link = (b) => linkInto(K, MT, D, b);
  return C;
}
const UNDER = ["cbody", "ring", "rj", "tf1", "rol1", "car1", "idl1", "ten1", "spr1", "fd1", "tm1", "tf2", "rol2", "car2", "idl2", "ten2", "spr2", "fd2", "tm2"];

/* ======================= эд анги, хэмжилт ======================= */
const num = (k, n, u, nom, ok, fix, tool, o = {}) => Object.assign({ k, n, u, nom, ok, tool, model: true }, fix ? { fix } : {}, o);
const go = (k, n, tool, o = {}) => Object.assign({ k, n, kind: "go", tool, model: true }, o);
const ndt = (k, n, tool, o = {}) => Object.assign({ k, n, kind: "ndt", tool, model: true }, o);
const SN = (i) => (i === 1 ? "баруун" : "зүүн"), SDZ = (i) => (i === 1 ? 1 : -1);
const seq = (n, f) => Array.from({ length: n }, (_, i) => f(i + 1));

// A — явах анги
function partsA(D) {
  const nr = D.rx.length, gh = Math.round(60 * D.s);
  const side = (i) => [
    { k: "trk" + i, crit: true, n: `Гинж (${SN(i)})`, ru: "гусеничная цепь с башмаками",
      info: "Хуруу-втулкаар холбосон цутгамал ган улнуудын тасралтгүй тууз: машины жинг газарт тарааж, зүтгэлийг дамжуулна. Суналт ба улны шүдний элэгдлийг хэмжинэ.",
      dep: ["rol" + i, "car" + i, "idl" + i, "spr" + i], dir: [0, -0.15, 2.6 * SDZ(i)], tool: { s: "Мастер хуруу шахагч, кран", b: "Кран, хуруу шахагч" }, fit: "Мастер хурууг шахаж суулгаад түгжинэ",
      checks: [num("pitch", "Алхмын суналт (4 холбоосын уртаар)", "%", 1, [0, 2], [0, 3], "Хэмжих тууз", { d: 1, side: 1, fixN: "Хуруу-втулкыг эргүүлж тавих", repN: "Гинж солих" }),
        num("grs", "Улны шүдний (grouser) өндөр", "мм", gh, [Math.round(gh * 0.6), null], [Math.round(gh * 0.42), null], "Гүнийн хэмжигч", { d: 0, fixN: "Наплавка хийх", repN: "Ул солих" })] },
    { k: "rol" + i, n: `Доод тулгуур булнууд (${SN(i)}, ${nr} ш)`, ru: "опорные катки",
      info: "Гинжний рамын доор суусан хос хүзүүвчтэй булнууд: машины жинг гинжинд дамжуулна. Битүү тосон холхивчтой; гадна диаметр ба гоожилтыг шалгана.",
      dep: ["tf" + i], dir: [0, -0.55, 1.3 * SDZ(i)],
      checks: [num("dia", "Гадна диаметрийн элэгдэл", "мм", 3, [0, 8], [0, 14], "Штангенциркуль", { d: 0, side: 1, fixN: "Наплавка хийх", repN: "Бул солих" }),
        go("leak", "Тосны гоожилт (битүүмжлэл)", "Нүдэн үзлэг", { fix: true, fixN: "Битүүмжлэгч солих" })] },
    { k: "car" + i, n: `Дээд дэмжих бул (${SN(i)}, 2 ш)`, ru: "поддерживающие катки", info: "Гинжний дээд мөчрийг барьж, унжилт ба савлалтыг багасгана; рамын дээд тавиурт боолтоор бэхлэгдэнэ.",
      dep: ["tf" + i], dir: [0, 0.75, 0.9 * SDZ(i)],
      checks: [num("dia", "Гадна диаметрийн элэгдэл", "мм", 2, [0, 6], [0, 10], "Штангенциркуль", { d: 0, side: 1, fixN: "Наплавка хийх", repN: "Бул солих" })] },
    { k: "idl" + i, n: `Чиглүүлэх дугуй (${SN(i)})`, ru: "направляющее колесо", info: "Гинжийг урд талд нь эргүүлж чиглүүлнэ; гулсуур дээр суусан тул татагчаар урагш, хойш шилжиж гинжний татлагыг тохируулна.",
      dep: ["ten" + i], dir: [1.0, 0.2, 1.1 * SDZ(i)],
      checks: [num("tread", "Гадаргуугийн элэгдэл", "мм", 4, [0, 10], [0, 18], "Шаблон", { d: 0, side: 1, fixN: "Наплавка хийх", repN: "Дугуй солих" })] },
    { k: "ten" + i, n: `Гинж татагч ба пүрш (${SN(i)})`, ru: "натяжное устройство с пружиной",
      info: "Тосны цилиндр дугуйг урагш түлхэж гинжийг татна; буцаах пүрш цохилтыг шингээнэ. Пүрш шахагдсан хүчтэй — зөвхөн тусгай хэрэгслээр задална.",
      dep: ["tf" + i], dir: [0.7, 0.85, 0.9 * SDZ(i)],
      checks: [go("leak", "Тосны цилиндрийн битүүмжлэл", "Даралтын туршилт", { fix: true, fixN: "Битүүмжлэгч солих" })] },
    { k: "spr" + i, n: `Хөтлөх од (${SN(i)})`, ru: "ведущая звёздочка", info: "Явах редукторт суусан шүдэт обод: гинжний втулкыг шүдээрээ татаж машиныг хөдөлгөнө. Шүдний профилийн элэгдлийг шаблоноор хэмжинэ.",
      dep: ["fd" + i], dir: [-1.0, 0.1, 1.2 * SDZ(i)],
      checks: [num("tooth", "Шүдний элэгдэл (профиль)", "мм", 3, [0, 8], [0, 12], "Шаблон", { d: 0, side: 1, fixN: "Наплавка хийх", repN: "Од солих" })] },
    { k: "fd" + i, n: `Явах редуктор (${SN(i)})`, ru: "планетарный редуктор хода",
      info: "Олон шатлалт планетар редуктор: гидромоторын хурдыг бууруулж, эргүүлэх моментыг өсгөн одонд дамжуулна. Тосны дээжээр араа, холхивчийн элэгдлийг хянана.",
      dep: ["tf" + i], dir: [-0.7, 0.1, 1.8 * SDZ(i)],
      checks: [num("fe", "Тосны дээж дэх төмрийн хольц", "мг/кг", 40, [0, 100], [0, 200], "Тосны шинжилгээ", { d: 0, side: 1, fixN: "Тос солих, угаах", repN: "Араа, холхивч солих" })] },
    { k: "tm" + i, n: `Явах гидромотор (${SN(i)}, 2 ш)`, ru: "гидромоторы хода",
      info: "Тэнхлэгийн поршент гидромоторууд: эргэлтийн холбоосоор ирсэн тосны даралтыг эргэлт болгож редукторт өгнө; тоормос нь пүршин, тосоор тайлагдана.",
      dep: ["fd" + i], dir: [-0.5, 0.35, -1.0 * SDZ(i)],
      checks: [num("drain", "Корпусын гоожилт (дренаж)", "л/мин", 2, [0, 4], [0, 7], "Урсгал хэмжигч", { d: 1, side: 1, fixN: "Битүүмжлэгч солих", repN: "Мотор солих" })] },
    { k: "tf" + i, crit: true, n: `Гинжний рам (${SN(i)})`, ru: "рама гусеничной тележки",
      info: "Хайрцаг хэлбэрийн гагнасан рам: бул, од, дугуй, татагчийг тээнэ; төв рамд том боолтоор холбогдоно (тээвэрлэхэд салгадаг).",
      dep: [], dir: [0, 0, 1.9 * SDZ(i)], tool: "Кран, дүүжлүүр, гидравлик түлхүүр", fit: "Холбох боолтыг загалмай дарааллаар нормын моментоор чангална",
      checks: [ndt("crack", "Рамын гагнаасны ан цав (НК)", "Хэт авианы НК")] },
  ];
  return [
    { k: "cbody", fixed: true, crit: true, n: "Төв рам (car body)", ru: "центральная рама ходовой тележки",
      info: "Хоёр гинжний рамыг холбох X хэлбэрийн цутгамал-гагнасан төв: дээрээ эргэлтийн бөгжний суурьтай, төвд нь эргэлтийн холбоос сууна.",
      checks: [num("flat", "Бөгжний суудлын хавтгайн хазайлт", "мм", 0.2, [0, 0.4], [0, 0.8], "Нивелир, индикатор", { d: 2, side: 1, fixN: "Механик боловсруулалт" }),
        ndt("crack", "Гагнаасны ан цав (НК)", "Соронзон нунтгийн НК")] },
    { k: "lift", op: true, n: "Эргэх тавцанг кранаар өргөж салгах", nb: "Эргэх тавцанг буулгаж, бөгжинд суулгах",
      info: "Ажлын тоноглолтой эргэх тавцанг хоёр краны траверсаар жигд өргөнө. Өргөсөн ачааны доор зогсохгүй, салхи 10 м/с-ээс их бол ажиллахгүй.",
      dep: ["ring", "rj"], tool: { s: "Хоёр кран, траверс, дүүжлүүр", b: "Хоёр кран, чиглүүлэх шон" }, fit: "Бөгжний боолтыг загалмай дарааллаар нормын моментоор чангална" },
    { k: "trdep", op: true, crit: true, n: "Явах хэлхээний даралтыг бууруулах", nb: "Хэлхээг тосоор дүүргэж, агаарыг гаргах",
      info: "Хөдөлгүүрийг зогсоож явах удирдлагыг хоёр тийш шилжүүлэн үлдэгдэл даралтыг гаргаж, манометр 0 болсны дараа л гидромотор, эргэлтийн холбоосын шугамыг салгана.",
      dep: ["tm1", "tm2", "rj", "lift"], tool: { s: "Манометр, даралт гаргах хавхлага", b: "Тос дүүргэх насос, манометр" } },
    { k: "blk", op: true, n: "Төв рамыг тулгуур дээр тавьж бэхлэх", nb: "Тулгуурыг авах", info: "Гинж салгахаас өмнө төв рамыг гидравлик домкратаар өргөж, модон тулгуур тавина; машин өнхрөхөөс сэргийлнэ.",
      dep: ["trk1", "trk2"], tool: "Гидравлик домкрат, модон тулгуур" },
    { k: "tens", op: true, n: "Гинжний татлагыг сулруулах (тосыг гаргах)", nb: "Гинжийг тосоор татаж, унжилтыг тохируулах",
      info: "Татагчийн хавхлагыг аажуу онгойлгож тосыг гаргана — нүүрээ хавхлагын шугамд бүү ойртуул. Угсарсны дараа дээд мөчрийн унжилтыг хэмжинэ.",
      dep: ["trk1", "trk2"], tool: { s: "Хавхлагын түлхүүр", b: "Тосолгооны буу" }, fixN: "Тохируулах",
      checks: [num("sag", "Гинжний унжилт (дээд мөчир)", "мм", Math.round(70 * D.s), [Math.round(45 * D.s), Math.round(95 * D.s)], [0, Math.round(150 * D.s)], "Шугам, утас", { on: "build", d: 0 })] },
    ...side(1), ...side(2),
    { k: "ring", crit: true, n: "Эргэлтийн тулгуур бөгж", ru: "опорно-поворотное устройство",
      info: "Гурван эгнээ галзуу холхивч ба дотор шүдэт титэм: эргэх тавцангийн бүх ачааллыг даана; эргүүлэх механизмын шестерня титэмтэй хазална.",
      dep: [], dir: [-3.2, -0.2, 0], tool: "Кран, дүүжлүүр", fit: "Боолтыг гидравлик түлхүүрээр 2 шатаар загалмай дарааллаар",
      checks: [num("tilt", "Тэнхлэгийн савлагаа (rocking test)", "мм", 0.8, [0, 1.8], [0, 3], "Индикатор", { d: 1, side: 1, fixN: "Боолт чангалах, тохируулах", repN: "Бөгж солих" }),
        num("bolt", "Боолтын чангалгаа (нормын %)", "%", 100, [95, 105], [85, 110], "Гидравлик түлхүүр", { d: 0, on: "build" })] },
    { k: "rj", n: "Төв эргэлтийн холбоос", ru: "центральный вращающийся коллектор", info: "Эргэх тавцан ба явах ангийн хооронд тос, тосолгоо дамжуулах эргэдэг холбоос: явах моторууд, татагч руу шугам дамжуулна.",
      dep: [], dir: [0, -0.7, -1.6], checks: [go("seal", "Битүүмжлэлийн гоожилт", "Даралтын туршилт", { fix: true, fixN: "Битүүмжлэгч солих" })] },
  ];
}
// B — эргэх тавцан, хөдөлгүүр, хөргөлт
function partsB(D) {
  const ne = D.zE.length, E = seq(ne, (i) => i), sw = D.swa.map((a, j) => j + 1), zd = (i) => (ne === 2 ? (i === 1 ? -1.6 : 1.6) : 0);
  return [
    { k: "uframe", fixed: true, crit: true, n: "Эргэх тавцангийн рам", ru: "поворотная платформа",
      info: "Хүнд гагнасан хайрцаг рам: сумын суурийн чих, сумын цилиндрийн чих, хөдөлгүүрийн тасалгаа, явган зам; бөгжинд боолтоор сууна.",
      checks: [ndt("crack", "Сумын суурийн чихний ан цав (НК)", "Соронзон нунтгийн НК"),
        num("bush", "Сумын суурийн втулкийн элэгдэл", "мм", 0.5, [0, 1.5], [0, 3], "Нутромер", { d: 1, side: 1, fixN: "Втулк солих" })] },
    { k: "loto", op: true, n: "Хөдөлгүүрийг унтрааж, гол таслуурыг түгжих (LOTO)", nb: "Түгжээг авч, хөдөлгүүрийг асааж шалгах",
      info: "Хөдөлгүүрийг унтрааж, гол таслуурыг таслаад хувийн цоож, «Бүү асаа» пайз өлгөнө. Угсарсны дараа тосны даралт, гоожилтыг шалгана.",
      dep: ["drain", "roof", "cw", "fuel", ...sw.map((j) => "swd" + j)], tool: { s: "Хувийн цоож, пайз (LOTO)", b: "Оношилгооны дэлгэц" }, fixN: "Тосны систем шалгах",
      checks: [num("oilp", "Тосны даралт (сул эргэлтэд)", "кПа", 260, [200, 400], [150, 450], "Оношилгооны дэлгэц", { d: 0, on: "build" })] },
    { k: "drain", op: true, n: "Хөргөх шингэн, тос, түлшийг юүлэх", nb: "Шингэн дүүргэж, агаарыг гаргах",
      info: "Радиатор, хөдөлгүүр, түлшний савыг авахаас өмнө шингэнийг битүү саванд юүлнэ; асгарсныг шингээгчээр цэвэрлэнэ (байгаль орчин).",
      dep: ["rad", "fuel", ...E.map((i) => "eng" + i)], tool: "Юүлэх насос, битүү сав, шингээгч", fixN: "Холболтыг чангалах",
      checks: [go("lvl", "Шингэний түвшин, гоожилт", "Хэмжих саваа, нүдэн үзлэг", { fix: true, on: "build" })] },
    { k: "roof", n: "Хөдөлгүүрийн тасалгааны дээвэр", ru: "крыша моторного отсека",
      info: "Хэсэгчилсэн дээврийн хавтан: радиаторын сараалж, яндангийн нүхтэй; дээрх явган зам, тос хөргөгчтэй нь хамт краноор авч хөдөлгүүр, радиаторт хүрнэ.",
      dep: ["rad", "fan", "grd", ...E.map((i) => "eng" + i), ...E.map((i) => "airf" + i), ...E.map((i) => "exh" + i)], dir: [0, 2.3, 0], tool: "Кран, дүүжлүүр",
      checks: [go("seal", "Битүүмжлэл, сараалж, нугас", "Нүдэн үзлэг", { fix: true, fixN: "Битүүмжлэгч солих" })] },
    ...E.map((i) => ({ k: "mnt" + i, cls: "mnt", n: "Хөдөлгүүрийн тулгуур дэр", ru: "опоры двигателя (виброизоляторы)",
      info: "Хөдөлгүүрийг рамд суулгах резин-металл дэрүүд ба тавиур: чичиргээг сааруулна. Резин хатуурч, хагарсан бол солино.", dep: [], dir: [0, -0.25, zd(i) || 1.5],
      checks: [num("shore", "Резинийн хатуулаг (Shore A)", "ед.", 65, [55, 75], null, "Дюрометр", { d: 0, repN: "Дэр солих" })] })),
    ...E.map((i) => ({ k: "eng" + i, cls: "eng", n: "Дизель хөдөлгүүр", ru: "дизельный двигатель",
      info: "V хэлбэрийн, турбо цэнэглэгчтэй, шингэн хөргөлттэй дизель: урд төгсгөлөөр насосны хуваарилах хайрцгийг (PTO) эргүүлнэ; PTO, насос, гарааны мотортой нь хамт өргөнө.",
      dep: ["mnt" + i], dir: [0, 1.7, zd(i)], tool: "Кран, тусгай траверс", fit: "Тэнхлэгийг PTO-той тэгшилнэ (зөрүү ≤ 0.1 мм)",
      checks: [num("blow", "Картерийн хийн даралт (blow-by)", "кПа", 0.8, [0, 1.5], [0, 2.5], "Манометр", { d: 1, side: 1, fixN: "Цагираг, хавхлага шалгах", repN: "Их засвар" }),
        go("oil", "Тосны шинжилгээ (металл, түлш, хөргөгч)", "Лабораторийн шинжилгээ", { fix: true, fixN: "Тос, шүүлтүүр солих" })] })),
    ...E.map((i) => ({ k: "airf" + i, cls: "airf", n: "Агаар шүүгч (2 сав)", ru: "воздушный фильтр",
      info: "Хоёр шатлалт хуурай шүүгч: циклон ба үндсэн, хамгаалах элементтэй. Эсэргүүцэл хэмжээнээс их бол элементийг солино.",
      dep: ["eng" + i], dir: [0.7, 1.2, zd(i) * 0.5],
      checks: [num("dp", "Шүүлтүүрийн эсэргүүцэл", "кПа", 3, [0, 5], [0, 7.5], "Вакуумметр", { d: 1, side: 1, fixN: "Элемент солих" })] })),
    ...E.map((i) => ({ k: "exh" + i, cls: "exh", n: "Дуу намсгагч ба яндан", ru: "глушитель и выхлопная труба",
      info: "Турбины дараах утааны хийг дуу намсгагчаар дамжуулж, дээврээс дээш гаргана; халуун гадаргууг тусгаарлагчаар хамгаална.",
      dep: ["eng" + i], dir: [-0.6, 1.4, zd(i) * 0.5], checks: [go("leak", "Холболт, жийргийн гоожилт", "Нүдэн үзлэг", { fix: true, fixN: "Жийрэг солих" })] })),
    { k: "rad", n: "Хөргөлтийн радиатор", ru: "радиатор системы охлаждения", info: "Хөргөх шингэн ба цэнэглэх агаарын хөргөгчийн босоо блок; сэнс агаарыг сорж дээврийн сараалжаар гаргана.",
      dep: [], dir: [-1.3, 0.9, 0], tool: "Кран, дүүжлүүр",
      checks: [num("ptest", "Даралтын туршилт (10 мин дахь уналт)", "кПа", 2, [0, 5], [0, 12], "Туршилтын насос", { d: 0, side: 1, fixN: "Гагнах, битүүмжлэх", repN: "Радиатор солих" }),
        num("clog", "Хавтангийн бөглөрөл", "%", 8, [0, 20], [0, 45], "Нүдэн үзлэг", { d: 0, side: 1, fixN: "Шахсан агаар, усаар угаах" })] },
    { k: "fan", n: "Хөргөлтийн сэнс ба гидромотор", ru: "вентилятор с гидроприводом", info: "Гидромотороор эргэх сэнснүүд: хурд нь хөргөх шингэний температураар зохицуулагдана. Далбаа, холхивч, тэнцвэрийг шалгана.",
      dep: ["rad"], dir: [-0.6, 0.6, 0], checks: [go("blade", "Далбаа, холхивч, тэнцвэр", "Чичиргээ хэмжигч", { fix: true, fixN: "Тэнцвэржүүлэх" })] },
    { k: "grd", n: "Сэнсний хамгаалалтын тор", ru: "защитная решётка вентилятора", info: "Эргэж буй сэнснээс хамгаалах ган тор: сэнсний дараа сууна, бүрэн бүтэн, бат бэхлэгдсэн байх ёстой.",
      dep: ["fan"], dir: [0.5, 0.25, 0], checks: [go("mesh", "Тор, бэхэлгээ", "Нүдэн үзлэг", { fix: true, fixN: "Засварлах" })] },
    { k: "fuel", n: "Түлшний сав", ru: "топливный бак", info: "Эргэх тавцангийн баруун урд хэсгийн түлшний сав: түвшин заагч, амьсгалуур, ус тунгаагчтай. Ёроолын ус, тунадсыг тогтмол гаргана.",
      dep: [], dir: [0, 0.7, 1.5], tool: "Кран, дүүжлүүр",
      checks: [go("water", "Ёроолын ус, тунадас", "Дээж авах", { fix: true, fixN: "Ус, тунадсыг гаргах" }), go("leak", "Гоожилт, бэхэлгээ", "Нүдэн үзлэг", { fix: true, fixN: "Битүүмжлэх" })] },
    { k: "cw", crit: true, n: "Эсрэг жин", ru: "противовес", info: "Тавцангийн ард суусан цутгамал жин: шанагатай ачааг тэнцвэржүүлж, машиныг хөмрөхөөс сэргийлнэ. Хоёр краны траверсаар өргөнө.",
      dep: [], dir: [-1.8, 0, 0], tool: { s: "Хоёр кран, траверс", b: "Хоёр кран, траверс" }, fit: "Бэхэлгээний боолтыг нормын моментоор чангална",
      checks: [num("bolt", "Бэхэлгээний боолтын чангалгаа (нормын %)", "%", 100, [95, 105], [85, 110], "Гидравлик түлхүүр", { d: 0, on: "build" })] },
    ...sw.map((j) => { const a = D.swa[j - 1] * D2R; return { k: "swd" + j, cls: "swd", n: "Эргүүлэх механизм", ru: "механизм поворота",
      info: "Гидромотор, пүршин тоормос ба планетар редуктор: доод шестерня бөгжний шүдэт титэмтэй хазалдаж тавцанг эргүүлнэ.", dep: [], dir: [Math.cos(a) * 0.5, 1.4, Math.sin(a) * 0.8],
      checks: [num("bl", "Шестерний люфт (титэмтэй)", "мм", 0.8, [0.4, 1.6], [0.3, 2.4], "Хар тугалганы утас", { d: 1, side: 1, fixN: "Тохируулах", repN: "Шестерня солих" }),
        go("oil", "Редукторын тос (түвшин, металлын хольц)", "Хэмжих саваа, соронзон бөглөө", { fix: true, fixN: "Тос солих" })] }; }),
  ];
}
// C — гидравлик систем
function partsC(D) {
  const ne = D.zE.length, E = seq(ne, (i) => i), PU = seq(2 * ne, (i) => i);
  return [
    { k: "hbase", fixed: true, n: "Машин (гидравлик системийн суурь)", ru: "машина (базовая конструкция)",
      info: "Гидравлик эд ангиудыг тээх машины их бие: насос хөдөлгүүрээс эрчим авч, хуваарилагчаар цилиндр ба моторуудад тос түгээнэ.",
      checks: [num("relief", "Гол хамгаалах хавхлагын тохиргоо", "МПа", 31, [30, 32], [28, 34], "Манометр", { d: 1, on: "build", fixN: "Хавхлага тохируулах" }),
        num("nas", "Тосны бохирдлын анги (NAS 1638)", "анги", 7, [0, 8], [0, 10], "Тоосонцор тоологч", { d: 0, side: 1, fixN: "Шүүж цэвэрлэх" })] },
    { k: "depr", op: true, n: "Тоноглолыг газарт буулгаж, даралтыг бууруулах", nb: "Даралт өгч, гоожилтыг шалгах",
      info: "Шанагыг газарт тулгаж, хөдөлгүүрийг унтраана; удирдлагын бариулыг бүх чиглэлд хөдөлгөж, аккумуляторын даралтыг гаргана. Даралтгүй болсныг манометрээр шалгана.",
      dep: ["hdrain", "hose", "rfilt", "cool", "lube", "pilot", "acc"], tool: { s: "Манометр, LOTO", b: "Манометр, оношилгооны дэлгэц" }, fixN: "Холболтыг чангалах",
      checks: [go("leak", "Даралт өгсний дараах гоожилт", "Нүдэн үзлэг", { fix: true, on: "build" })] },
    { k: "hdrain", op: true, n: "Гидравлик тосыг битүү саванд юүлэх", nb: "Тос дүүргэж, насосын агаарыг гаргах",
      info: "Тосыг шүүлтүүртэй насосоор битүү саванд юүлнэ; дүүргэхдээ шинэ тосыг шүүж хийнэ, насосыг агааргүй болтол дүүргэнэ.",
      dep: ["htank", ...PU.map((i) => "pump" + i)], tool: "Шүүлтүүртэй насос, битүү сав" },
    ...E.map((i) => ({ k: "pto" + i, cls: "pto", n: "Насосны хуваарилах хайрцаг (PTO)", ru: "раздаточный редуктор насосов",
      info: "Хөдөлгүүрийн эргэлтийг арааар хэд хэдэн насосны голд хуваана; өөрийн тосолгоо, хөргөлттэй. Тосны дээж, арааны люфтийг шалгана.",
      dep: [], dir: [0.4, 1.4, 0], tool: "Кран, дүүжлүүр", fit: "Хөдөлгүүртэй тэнхлэг тэгшлэх",
      checks: [num("bl", "Арааны люфт", "мм", 0.3, [0.15, 0.5], [0.1, 0.8], "Индикатор", { d: 2, side: 1, fixN: "Тохируулах", repN: "Араа солих" })] })),
    ...PU.map((i) => ({ k: "pump" + i, cls: "pump", n: "Гол насос (тандем, тэнхлэгийн поршент)", ru: "основной аксиально-поршневой насос",
      info: "Хувьсах эзэлхүүнтэй тэнхлэгийн поршент насос (хоёрыг цувуулсан): чадлын тохируулагчтай. Эзэлхүүний ашигт үйлийг стендээр шалгана.",
      dep: ["pto" + Math.ceil(i / 2)], dir: [1.1, 0.5, i % 2 ? -0.9 : 0.9],
      checks: [num("etav", "Эзэлхүүний ашигт үйл", "%", 95, [92, 100], [88, 100], "Насосны стенд", { d: 0, side: -1, fixN: "Насосыг засварлах", repN: "Насос солих" })] })),
    { k: "pilot", n: "Удирдлагын (пилот) насос ба шүүлтүүр", ru: "насос системы управления", info: "Бага даралтын араан насос: удирдлагын бариул, тоормос, хуваарилагчийн золотникийг удирдах тосыг өгнө.",
      dep: ["pto1"], dir: [0.4, 0.5, -1.0], checks: [num("pp", "Пилот даралт", "МПа", 3.5, [3.2, 3.8], [2.8, 4.2], "Манометр", { d: 1, fixN: "Хавхлага тохируулах" })] },
    { k: "htank", n: "Гидравлик тосны сав", ru: "гидробак", info: "Даралтат амьсгалууртай тосны сав: тос хөргөх, агаар, бохирдлыг тунгаах үүрэгтэй. Харах шил, цэвэрлэх тагтай.",
      dep: [], dir: [0.5, 1.0, 1.5], tool: "Кран, дүүжлүүр", checks: [go("brth", "Амьсгалуур, харах шил", "Нүдэн үзлэг", { fix: true, fixN: "Амьсгалуур солих" })] },
    { k: "rfilt", n: "Буцах шугамын шүүлтүүр (3 ш)", ru: "фильтры сливной линии", info: "Савны дээрх шүүлтүүрүүд: системээс буцах тосыг шүүнэ; бөглөрөлтийн заагчтай, тойруу хавхлагатай.",
      dep: ["htank"], dir: [0.2, 1.0, 0.6], checks: [num("dp", "Шүүлтүүрийн даралтын уналт", "кПа", 120, [0, 200], [0, 300], "Дифманометр", { d: 0, side: 1, fixN: "Элемент солих" })] },
    { k: "mcv1", cls: "mcv", n: "Гол хуваарилагч", ru: "главный гидрораспределитель", info: "Золотникт хуваарилагчийн блок: насосын тосыг сум, иш, шанага, эргэлт, явах хэлхээнд хуваана; хамгаалах ба нөхөх хавхлагатай.",
      dep: [], dir: [0.6, 0.9, -0.4], checks: [num("leak", "Золотникийн дотоод гоожилт", "мл/мин", 60, [0, 120], [0, 200], "Хэмжих сав, секундомер", { d: 0, side: 1, fixN: "Золотник тохируулах" })] },
    { k: "mcv2", cls: "mcv", n: "Гол хуваарилагч", ru: "главный гидрораспределитель", info: "Хоёр дахь хуваарилагчийн блок: насосны урсгалыг нэгтгэж хурдыг нэмэх (нийлүүлэх) хэлхээтэй; эхнийхтэй ижил бүтэцтэй.",
      dep: [], dir: [0.6, 0.9, 0.5], checks: [num("leak", "Золотникийн дотоод гоожилт", "мл/мин", 60, [0, 120], [0, 200], "Хэмжих сав, секундомер", { d: 0, side: 1, fixN: "Золотник тохируулах" })] },
    { k: "hose", n: "Өндөр даралтын хоолойн багц", ru: "рукава высокого давления",
      info: "Насос, хуваарилагч, сумын суурь, эргүүлэх механизмыг холбох 4–6 давхар утсан арматуртай хоолойнууд. Үрэлт, хавдалт, насжилтыг шалгана.",
      dep: [...PU.map((i) => "pump" + i), "mcv1", "mcv2"], dir: [0.6, 1.3, 0.3], checks: [go("cond", "Гадаргуу, үрэлт, хавдалт, насжилт", "Нүдэн үзлэг, бүртгэл", { fix: true, fixN: "Хоолой солих" })] },
    { k: "cool", n: "Гидравлик тос хөргөгч", ru: "маслоохладитель гидросистемы", info: "Дээвэр дээрх агаарын хөргөгч, гидромотороор эргэх 2 сэнстэй: тосны температурыг 50–70 °C-д барина.",
      dep: [], dir: [-0.2, 1.3, -0.6], checks: [num("dt", "Хөргөгчийн орох-гарах температурын ялгаа", "°C", 12, [8, 20], [5, 25], "Термометр", { d: 0, fixN: "Хавтанг угаах" })] },
    { k: "lube", n: "Төвлөрсөн тосолгооны станц", ru: "станция централизованной смазки", info: "Тосны торх, насос, хуваарилагчаас тогтох автомат станц: хуруу, холхивч, бөгжийг тодорхой хугацаанд тосолно.",
      dep: [], dir: [0.4, 0.6, -0.8], checks: [go("cyc", "Тосолгооны мөчлөг, шугамын гоожилт", "Оношилгооны дэлгэц", { fix: true, fixN: "Шугам засварлах" })] },
    { k: "acc", n: "Гидроаккумулятор (2 ш)", ru: "гидроаккумуляторы", info: "Азотын урьдчилсан даралттай сав: хөдөлгүүр унтарсан үед тоноглолыг аюулгүй буулгах удирдлагын даралтыг хадгална.",
      dep: [], dir: [0.3, 1.0, 0], checks: [num("n2", "Азотын урьдчилсан даралт", "МПа", 2.0, [1.8, 2.2], [1.5, 2.5], "Цэнэглэх хэрэгсэл, манометр", { d: 1, fixN: "Азот нэмэх" })] },
  ];
}
// D — ажлын тоноглол
function partsD(D) {
  const st = seq(D.sp.stc, (i) => "stc" + i), bk = seq(D.sp.bkc, (i) => "bkc" + i), cl = D.fs ? ["clam1", "clam2"] : [], s = D.s;
  return [
    { k: "dbase", fixed: true, n: "Машин (тоноглолын суурь)", ru: "базовая машина", info: "Ажлын тоноглол суух эргэх тавцан: сумын суурийн чих, сумын цилиндрийн чих, хуваарилагчаас ирэх шугамууд.",
      checks: [num("bush", "Сумын суурийн втулкийн завсар", "мм", 0.6, [0, 1.2], [0, 2.5], "Щуп, нутромер", { d: 1, side: 1, fixN: "Втулк солих" })] },
    { k: "lower", op: true, n: "Тоноглолыг газарт буулгаж, даралтыг бууруулах", nb: "Даралт өгч, тоноглолын хөдөлгөөнийг шалгах",
      info: "Шанагыг газарт бүрэн тулгаж, хөдөлгүүрийг унтрааж түгжинэ; цилиндрүүдийн даралтыг гаргана. Даралттай хоолойг хэзээ ч бүү салга.",
      dep: ["sling", "ahose", "teeth"], tool: { s: "Манометр, LOTO", b: "Оношилгооны дэлгэц" }, fixN: "Тохируулах",
      checks: [num("drift", "Сумын цилиндрийн суулт (10 мин)", "мм", 4, [0, 8], [0, 15], "Шугам, секундомер", { d: 0, on: "build", side: 1 })] },
    { k: "sling", op: true, n: "Кранаар дүүжлэх (сум, иш)", nb: "Дүүжлүүрийг салгах", info: "Хуруу сугалахаас өмнө сум, ишийг краны дүүжлүүрээр барина; хүндийн төвийг тооцож, чиглүүлэх олс хэрэглэнэ.",
      dep: ["boom", "stick"], tool: "Кран, дүүжлүүр, чиглүүлэх олс" },
    { k: "ahose", n: "Тоноглолын гидравлик хоолой", ru: "рукава рабочего оборудования",
      info: "Сум, ишний дагуух хоолой ба хоолойн тулгуур: иш, шанагын цилиндрт тос хүргэнэ. Салгасан үзүүрийг таглаж бохирдлоос хамгаална.",
      dep: ["bmc1", "bmc2", ...st, ...bk], dir: [0, 1.0, 0.5], checks: [go("cond", "Хоолойн гадаргуу, холбоос", "Нүдэн үзлэг", { fix: true, fixN: "Хоолой солих" })] },
    { k: "teeth", n: "Шанагын шүд ба адаптер", ru: "зубья и адаптеры ковша", info: "Солигддог цутгамал шүд адаптер дээр түгжээгээр сууна: элэгдсэн шүдийг цагт нь солих нь адаптер, хүзүүг хамгаална.",
      dep: ["bucket"], dir: [D.fs ? 0.9 : -0.9, -0.1, 0], tool: "Шүд сугалагч, алх", checks: [num("len", "Шүдний үлдсэн урт", "%", 80, [40, 100], [25, 100], "Шугам", { d: 0, side: -1, fixN: "Шүд эргүүлж тавих",
        repN: "Шүд солих" })] },
    { k: "bucket", crit: true, n: D.fs ? "Түрэх шанага (ёроол нээгддэг)" : "Урвуу шанага", ru: D.fs ? "ковш прямой лопаты с открывающимся днищем" : "ковш обратной лопаты",
      info: D.fs ? "Түрэх шанага: урагш түрж дүүргээд, ёроолын хавчаарыг цилиндрээр нээж ачина. Ирмэг, хажуугийн элэгдлийн хавтанг шалгана."
        : "Урвуу шанага: машин руу татаж ухна. Хүзүүний ирмэг (lip), ёроолын элэгдлийн хавтан, хажуугийн хавтанг шалгана.",
      dep: ["stick"], dir: [D.fs ? 1.6 : 0.6, 0.2, -1.6], tool: "Кран, дүүжлүүр",
      checks: [num("lip", "Хүзүүний ирмэгийн зузаан", "мм", Math.round(110 * s), [Math.round(80 * s), null], [Math.round(60 * s), null], "Штангенциркуль", { d: 0, fixN: "Наплавка, хавтан гагнах",
        repN: "Шанага солих" })] },
    ...(D.fs ? [] : [{ k: "link", n: "Шанагын хөшүүрэг (H-холбоос, татлага)", ru: "коромысло и тяга ковша",
      info: "Шанагын цилиндрийн хүчийг шанагад дамжуулах хөшүүрэг: эргэлтийн өнцгийг ихэсгэнэ. Хуруу, втулкийн завсрыг хэмжинэ.",
      dep: ["stick", "bucket"], dir: [0.8, 0.5, 0.9], checks: [num("play", "Хуруу-втулкийн завсар", "мм", 0.8, [0, 1.5], [0, 3], "Щуп", { d: 1, side: 1, fixN: "Втулк солих" })] }]),
    ...bk.map((k, j) => ({ k, cls: "bkc", n: "Шанагын цилиндр", ru: "гидроцилиндр ковша", info: "Шанагыг эргүүлэх давхар үйлдэлт цилиндр. Хромон штокийн гэмтэл, битүүмжлэлийн гоожилтыг шалгана.",
      dep: D.fs ? ["bucket"] : ["stick", "link"], dir: [0.5, 0.9, (j ? 1 : -1) * 0.8],
      checks: [go("rod", "Штокийн хром, битүүмжлэл", "Нүдэн үзлэг", { fix: true, fixN: "Битүүмжлэгч солих", repN: "Шток солих" })] })),
    ...cl.map((k, j) => ({ k, cls: "clam", n: "Ёроолын хавчаарын цилиндр", ru: "гидроцилиндр открывания днища", info: "Түрэх шанагын ёроолын хавчаарыг нээж-хааж ачааг буулгана; шанагын дээд талд хос байрлана.",
      dep: ["bucket"], dir: [0.3, 1.0, (j ? 1 : -1) * 0.9], checks: [go("rod", "Штокийн хром, битүүмжлэл", "Нүдэн үзлэг", { fix: true, fixN: "Битүүмжлэгч солих" })] })),
    { k: "stick", n: "Иш (рукоять)", ru: "рукоять", info: "Хайрцаг хэлбэрийн гагнасан иш: сумын үзүүрт хуруугаар холбогдож, ишний цилиндрээр эргэнэ. Хурууны нүх, гагнаасыг шалгана.",
      dep: ["boom"], dir: [1.2, 0.6, 0], tool: "Кран, дүүжлүүр",
      checks: [num("bore", "Хурууны нүхний элэгдэл", "мм", 0.6, [0, 1.5], [0, 4], "Нутромер", { d: 1, side: 1, fixN: "Нүх наплавка, боловсруулах" }), ndt("crack", "Гагнаасны ан цав (НК)", "Соронзон нунтгийн НК")] },
    ...st.map((k, j) => ({ k, cls: "stc", n: "Ишний цилиндр", ru: "гидроцилиндр рукояти",
      info: "Ишийг сумын үзүүрийн хуруугаар эргүүлэх цилиндр" + (D.fs ? " (түрэх шанаганд хос)." : ".") + " Штокийн хром, суултыг шалгана.",
      dep: ["boom", "stick"], dir: [0.2, 1.2, D.sp.stc > 1 ? (j ? 1 : -1) * 0.9 : 0.9],
      checks: [go("rod", "Штокийн хром, битүүмжлэл", "Нүдэн үзлэг", { fix: true, fixN: "Битүүмжлэгч солих", repN: "Шток солих" })] })),
    { k: "boom", crit: true, n: "Сум (стрела)", ru: "стрела", info: D.fs ? "Түрэх шанаганы богино, бат сум: суурийн чихэнд хуруугаар холбогдоно. Хүнд ачаалалтай тул гагнаасыг НК-оор шалгана." :
      "Тохойтой (банана хэлбэрийн) хайрцаг сум: суурийн чихэнд хуруугаар холбогдоно. Хүнд ачаалалтай тул гагнаасыг НК-оор шалгана.",
      dep: [], dir: [0.4, 1.6, 0], tool: { s: "Кран, траверс", b: "Кран, траверс, чиглүүлэх олс" }, fit: "Суурийн хурууг төвлөрүүлж, түгжээг суулгана",
      checks: [ndt("crack", "Гагнаасны ан цав (НК)", "Хэт авианы НК")] },
    { k: "fpin", crit: true, n: "Сумын суурийн хуруу", ru: "палец пяты стрелы", info: "Сумыг тавцангийн чихэнд холбох том диаметртэй хатаасан хуруу: түгжих хавтантай, төвлөрсөн тосолгоонд холбогдоно.",
      dep: ["boom"], dir: [0, 0.3, 1.8], tool: "Хуруу шахагч", checks: [num("dia", "Хурууны диаметрийн элэгдэл", "мм", 0.3, [0, 0.8], [0, 1.6], "Микрометр", { d: 1, side: 1, fixN: "Хром наплавка",
        repN: "Хуруу солих" })] },
    ...[1, 2].map((j) => ({ k: "bmc" + j, cls: "bmc", n: "Сумын цилиндр", ru: "гидроцилиндр стрелы", info: "Сумыг өргөх хос цилиндр: тавцангийн урд чих ба сумын доод чихний хооронд. Штокийн хром, битүүмжлэлийг шалгана.",
      dep: ["fpin"], dir: [0.4, -0.2, (j === 1 ? -1 : 1) * 1.2], tool: "Кран, дүүжлүүр",
      checks: [go("rod", "Штокийн хром, битүүмжлэл", "Нүдэн үзлэг", { fix: true, fixN: "Битүүмжлэгч солих", repN: "Шток солих" })] })),
  ];
}
// E — цахилгаан систем
function partsE(D) {
  const ne = D.zE.length, E = seq(ne, (i) => i);
  return [
    { k: "ebase", fixed: true, n: "Машин (цахилгааны суурь, газардуулгын цэг)", ru: "машина (точки заземления)",
      info: "24 В-ын тогтмол гүйдлийн систем: хасах туйл их бие рүү холбогдоно. Угсарсны дараа хэлхээний тусгаарлагыг мегаомметрээр хэмжинэ.",
      checks: [num("riso", "Тусгаарлагын эсэргүүцэл (хэлхээ – их бие)", "МОм", 20, [1, null], [0.5, null], "Мегаомметр 500 В", { d: 1, on: "build", fixN: "Чийгийг хатааж, хэлхээ засах" })] },
    { k: "iso", op: true, n: "Гол таслуурыг таслах, цоож ба пайз өлгөх (LOTO)", nb: "Цоожийг авч, тэжээл өгөх",
      info: "Гол таслуурыг таслаж хувийн цоож, «Бүү асаа» пайз өлгөнө; хэлхээнд хүчдэлгүйг мультиметрээр шалгасны дараа л ажиллана.",
      dep: ["bdis", ...E.map((i) => "ecu" + i), "ctrl", "ecab", "lmpb", "lmpd", "cam", "bcn", "sens", "fire", "gnd"], tool: { s: "Хувийн цоож, пайз, мультиметр", b: "Мультиметр" }, fixN: "Холболт засах",
      checks: [num("u", "Тэжээл өгсний дараах хүчдэл", "В", 27.6, [26.5, 28.8], [24, 29.5], "Мультиметр", { d: 1, on: "build" })] },
    { k: "bdis", op: true, n: "Аккумуляторын клеммийг салгах (хасахыг эхэлж)", nb: "Клеммийг холбох (хасахыг сүүлд)",
      info: "Богино залгаанаас сэргийлж эхлээд хасах (−), дараа нь нэмэх (+) клеммийг салгаж, тусгаарлагч таг тавина.",
      dep: ["bat1", "bat2", "isob", "harn"], tool: "Тусгаарлагдсан түлхүүр, таг" },
    { k: "bat1", cls: "bat", n: "Аккумуляторын батарей (24 В)", ru: "аккумуляторные батареи",
      info: "Цувуулж холбосон 12 В-ын батарейнууд: хөдөлгүүр асаах, хэрэглэгчдийг тэжээнэ. Задгай хүчдэл, электролитийн нягтыг шалгана.",
      dep: [], dir: [0.6, 0.8, 0.3], tool: "Өргөх бариул", checks: [num("u", "Задгай хүчдэл (нэг батарей)", "В", 12.7, [12.5, null], [12.0, null], "Мультиметр", { d: 2, fixN: "Цэнэглэх", repN: "Батарей солих" })] },
    { k: "bat2", cls: "bat", n: "Аккумуляторын батарей (24 В)", ru: "аккумуляторные батареи", info: "Хоёр дахь батарейны хайрцаг: эхнийхтэй ижил, зэрэгцээ холбогдож асаах гүйдлийг нэмэгдүүлнэ.",
      dep: [], dir: [0.9, 0.8, 0.3], tool: "Өргөх бариул", checks: [num("u", "Задгай хүчдэл (нэг батарей)", "В", 12.7, [12.5, null], [12.0, null], "Мультиметр", { d: 2, fixN: "Цэнэглэх", repN: "Батарей солих" })] },
    { k: "isob", n: "Гол таслуур (массын түлхүүр)", ru: "выключатель массы", info: "Газрын түвшнээс хүрэх боломжтой хайрцаг: батарейг системээс таслах ба хөдөлгүүрийг яаралтай зогсоох товчтой; цоож өлгөх нүхтэй.",
      dep: ["bat1", "bat2"], dir: [0.7, 0.6, 0.6], checks: [num("rc", "Контактын эсэргүүцэл", "мОм", 0.5, [0, 1], [0, 3], "Микроомметр", { d: 1, side: 1, fixN: "Контакт цэвэрлэх", repN: "Таслуур солих" })] },
    { k: "harn", n: "Утасны гол багц (жгут)", ru: "основной жгут проводов", info: "Батарей, таслуур, хөдөлгүүр, самбар, гэрэл, мэдрэгчийг холбох утасны багц: гофр хоолойд, хавчаараар бэхлэгдэнэ.",
      dep: ["isob", ...E.map((i) => "st" + i), ...E.map((i) => "alt" + i)], dir: [0.5, 1.4, 0.4],
      checks: [num("riso", "Утасны тусгаарлагын эсэргүүцэл", "МОм", 50, [1, null], [0.5, null], "Мегаомметр 500 В", { d: 0, fixN: "Гэмтсэн хэсгийг засах", repN: "Багц солих" })] },
    ...E.map((i) => ({ k: "ecu" + i, cls: "ecu", n: "Хөдөлгүүрийн удирдлагын блок (ECU)", ru: "блок управления двигателем",
      info: "Түлш шахалт, турбо, хамгаалалтыг удирдах электрон блок: мэдрэгчийн дохиог боловсруулж, алдааны кодыг хадгална.",
      dep: ["harn"], dir: [0, 0.5, -1.0], checks: [go("dtc", "Алдааны код (оношилгоо)", "Оношилгооны төхөөрөмж", { fix: true, fixN: "Алдааг арилгах" })] })),
    { k: "ctrl", n: "Машины хянагч ба дэлгэц", ru: "контроллер машины и дисплей", info: "Бүхээг доторх хянагч: гидравлик насосны чадал, сэрэмжлүүлэг, ачааллын хяналтыг удирдаж дэлгэцэнд харуулна.",
      dep: ["harn"], dir: [0.5, 0.5, -0.9], checks: [go("dtc", "Систем ба алдааны бүртгэл", "Оношилгооны төхөөрөмж", { fix: true, fixN: "Программ шинэчлэх" })] },
    { k: "ecab", n: "Цахилгааны гол самбар (шүүгээ)", ru: "главный электрошкаф", info: "Бүхээгийн суурь дахь шүүгээ: гал хамгаалагч, реле, хуваарилах шина. Хаалганы битүүмжлэл, холболтын халалтыг шалгана.",
      dep: ["harn"], dir: [0.2, 0.3, -1.2], checks: [num("tc", "Холболтын халалт (дулааны камер)", "°C", 12, [0, 20], [0, 40], "Дулааны камер", { d: 0, side: 1, fixN: "Холболт чангалах" })] },
    ...E.map((i) => ({ k: "st" + i, cls: "st", n: "Гарааны мотор (2 ш)", ru: "стартеры", info: "Хөдөлгүүрийн маховикийн титмийг эргүүлж асаах 24 В-ын хос мотор. Асаах гүйдэл, шестерний элэгдлийг шалгана.",
      dep: [], dir: [0.6, -0.1, -0.9], checks: [num("ia", "Асаах гүйдэл", "А", 900, [600, 1200], [500, 1500], "Гүйдлийн хавчаар", { d: 0, fixN: "Сойз, холхивч солих" })] })),
    ...E.map((i) => ({ k: "alt" + i, cls: "alt", n: "Генератор (альтернатор)", ru: "генератор",
      info: "Хөдөлгүүрийн оосроор эргэх генератор: батарейг цэнэглэж, хэрэглэгчдийг тэжээнэ. Цэнэглэх хүчдэл, оосрын татлагыг шалгана.",
      dep: [], dir: [-0.7, 0.4, 0.6], checks: [num("uc", "Цэнэглэх хүчдэл", "В", 28.0, [27.6, 28.8], [26.5, 29.5], "Мультиметр", { d: 1, fixN: "Хүчдэл зохицуулагч солих" })] })),
    { k: "lmpb", n: "Сумын ажлын гэрэл (LED)", ru: "рабочие фары стрелы", info: "Сумын хажуудах LED гэрэлтүүлэг: шөнийн ээлжид ухах бүсийг гэрэлтүүлнэ. Линз, бэхэлгээ, утасны холбоосыг шалгана.",
      dep: ["harn"], dir: [0, 0.8, 0.9], checks: [go("lamp", "Гэрэл, линз, холбоос", "Нүдэн үзлэг", { fix: true, fixN: "Гэрэл солих" })] },
    { k: "lmpd", n: "Тавцан, шатны гэрэл", ru: "освещение платформы и лестницы", info: "Тавцангийн булан, эсрэг жин, шатыг гэрэлтүүлэх гэрлүүд: шат буулгахад автоматаар асна.",
      dep: ["harn"], dir: [0, 0.9, 0.4], checks: [go("lamp", "Гэрэл, линз, холбоос", "Нүдэн үзлэг", { fix: true, fixN: "Гэрэл солих" })] },
    { k: "cam", n: "Тойрон харах камерууд", ru: "камеры кругового обзора", info: "Ар, баруун ба зүүн талын камер: операторын дэлгэцэнд сохор бүсийг харуулна. Линз цэвэр, зураг тод байх ёстой.",
      dep: ["harn"], dir: [-0.4, 0.8, 0], checks: [go("img", "Зураг, линзний цэвэр", "Дэлгэц", { fix: true, fixN: "Цэвэрлэх, тохируулах" })] },
    { k: "bcn", n: "Дохионы гялбуур ба дуут дохио", ru: "проблесковый маячок и звуковой сигнал", info: "Хөдөлгүүр асах, эргэх, явахын өмнө анхааруулах гялбуур ба дуут дохио. Дуу ба гэрэл ажиллаж байгааг шалгана.",
      dep: ["harn"], dir: [0, 0.8, -0.3], checks: [go("work", "Гэрэл, дуу ажиллагаа", "Нүдэн үзлэг", { fix: true, fixN: "Солих" })] },
    { k: "sens", n: "Мэдрэгчүүд (өнцөг, даралт, температур)", ru: "датчики", info: "Сумын өнцөг, хуваарилагчийн даралт, эргэлтийн өнцөг, тосны температурын мэдрэгч: хянагч эдгээрээр ачаалал, хамгаалалтыг тооцно.",
      dep: ["harn"], dir: [0.3, 0.9, 0.3], checks: [num("ma", "Даралтын мэдрэгчийн тэг дохио", "мА", 4.0, [3.9, 4.1], [3.7, 4.3], "Мультиметр", { d: 2, fixN: "Тохируулах", repN: "Мэдрэгч солих" })] },
    { k: "gnd", n: "Газардуулгын утас ба шина", ru: "шина и перемычки заземления", info: "Эргэх тавцан ба явах ангийг холбох сүлжмэл зэс утас, газардуулгын шина: статик цэнэг, гагнуурын гүйдлээс хамгаална.",
      dep: [], dir: [0, -0.3, 0.9], checks: [num("r", "Холболтын эсэргүүцэл", "мОм", 2, [0, 5], [0, 10], "Микроомметр", { d: 1, side: 1, fixN: "Цэвэрлэж, чангалах" })] },
    { k: "fire", n: "Гал унтраах систем (баллон, самбар)", ru: "система пожаротушения", info: "Хөдөлгүүрийн тасалгааг хамгаалах автомат гал унтраах систем: баллон, хоолой, хошуу, мэдрэгч, бүхээгийн самбар.",
      dep: ["harn"], dir: [-0.3, 0.6, -1.0], checks: [num("m", "Баллоны дүүргэлт (нормын %)", "%", 100, [95, 100], [85, 100], "Жин", { d: 0, side: -1, fixN: "Дүүргэх" })] },
  ];
}
// F — бүхээг, шат, хашлага
function partsF(D) {
  const stn = D.sp.stair === "inc" ? "Гидравлик налуу шат" : "Эргэдэг шат";
  return [
    { k: "fbase", fixed: true, n: "Машин (тавцан, явган зам)", ru: "машина (платформа, настил)", info: "Эргэх тавцангийн тор шал ба явган зам: операторыг бүхээг, хөдөлгүүрийн тасалгаа руу аюулгүй хүргэнэ.",
      checks: [go("grip", "Явган замын гулсалт, бат бөх", "Нүдэн үзлэг", { fix: true, fixN: "Сараалж солих" })] },
    { k: "cabpwr", op: true, n: "Бүхээгийн цахилгаан, агааржуулагчийн шугамыг салгах", nb: "Шугамыг холбож, бүхээгийн системийг шалгах",
      info: "Бүхээгийн хэлхээний гал хамгаалагчийг салгаж цоожилно; агааржуулагчийн хладагентыг тусгай төхөөрөмжөөр соруулна (агаарт гаргахгүй).",
      dep: ["cabcrn", "wiper", "cons", "hvac"], tool: { s: "Хладагент соруулагч, LOTO", b: "Хладагент дүүргэгч" }, fixN: "Холболт засах",
      checks: [num("pr", "Бүхээгийн агаарын илүүдэл даралт", "Па", 80, [50, 200], [30, 250], "Дифманометр", { d: 0, on: "build" })] },
    { k: "cabcrn", op: true, n: "Бүхээгийг кранаар дүүжлэх", nb: "Дүүжлүүрийг салгах", info: "Бүхээгийн дээврийн 4 өргөх цагирагт дүүжлүүр холбож, бэхэлгээний боолтыг суллахаас өмнө ачааг краноор барина.",
      dep: ["cabin", "riser"], tool: "Кран, 4 салаа дүүжлүүр" },
    { k: "riser", n: "Бүхээгийн өргөгдсөн суурь", ru: "подставка кабины", info: "Бүхээгийг өндөрт өргөж операторын харагдах байдлыг сайжруулах ган суурь; дотор нь цахилгааны шүүгээ, тагттай.",
      dep: [], dir: [0.2, 0.2, -1.6], tool: "Кран, дүүжлүүр", checks: [ndt("crack", "Гагнаас, боолтын холболт (НК)", "Соронзон нунтгийн НК")] },
    { k: "cabin", crit: true, n: "ROPS/FOPS бүхээг", ru: "кабина с защитой ROPS/FOPS", info: "Хөмрөх ба унах зүйлээс хамгаалах бүтэцтэй, дуу чимээ, чичиргээ тусгаарласан бүхээг. Бүтцийн хэв гажилт, гагнаасыг шалгана.",
      dep: ["riser"], dir: [0.2, 1.4, -0.9], tool: "Кран, 4 салаа дүүжлүүр",
      checks: [go("rops", "ROPS/FOPS бүтцийн хэв гажилт", "Нүдэн үзлэг, шугам", { repN: "Бүхээг солих" }), num("noise", "Бүхээг доторх дуу чимээ", "дБ(A)", 72, [0, 75], [0, 80], "Дуу хэмжигч", { d: 0, on: "build",
        side: 1, fixN: "Битүүмжлэл солих" })] },
    { k: "glass", n: "Урд шил (цохилтод тэсвэртэй)", ru: "лобовое стекло", info: "Давхар, цохилтод тэсвэртэй урд шил: битүүмжлэх резинээр сууна. Хагарал, харагдах байдлыг шалгана.",
      dep: ["cabin"], dir: [0.9, 0.3, 0], checks: [go("crack", "Хагарал, зураас", "Нүдэн үзлэг", { repN: "Шил солих" })] },
    { k: "wiper", n: "Шил арчигч ба угаагч", ru: "стеклоочиститель и омыватель", info: "Урд шилний арчигч, угаагчийн сав ба насос: тоостой орчинд харагдах байдлыг хангана.",
      dep: ["glass"], dir: [0.7, 0.4, 0.3], checks: [go("work", "Ажиллагаа, резин", "Нүдэн үзлэг", { fix: true, fixN: "Резин солих" })] },
    { k: "seat", n: "Операторын суудал (агаарын түдгэлзүүртэй)", ru: "кресло оператора с пневмоподвеской", info: "Чичиргээ сааруулах агаарын түдгэлзүүртэй суудал, хамгаалах бүстэй. Бүс, тохируулгыг шалгана.",
      dep: ["cabin"], dir: [0, 0.6, -0.8], checks: [go("belt", "Хамгаалах бүс, түгжээ", "Нүдэн үзлэг", { fix: true, fixN: "Бүс солих" })] },
    { k: "cons", n: "Удирдлагын пульт ба бариул", ru: "пульты и джойстики управления", info: "Хоёр талын пульт, джойстик, урд самбар: сум, иш, шанага, эргэлт, явахыг удирдана. Тэг байрлал, хариу үйлдлийг шалгана.",
      dep: ["cabin"], dir: [0.4, 0.6, -0.5], checks: [go("neut", "Бариулын тэг байрлал, түгжээ", "Оношилгооны дэлгэц", { fix: true, fixN: "Тохируулах" })] },
    { k: "hvac", n: "Агааржуулагч ба шүүлтүүр", ru: "кондиционер и фильтр", info: "Бүхээгийн дээврийн агааржуулагч: шүүсэн агаараар бүхээгт илүүдэл даралт үүсгэж тоосноос хамгаална.",
      dep: ["cabin"], dir: [-0.3, 1.0, -0.3], checks: [num("dpf", "Агаарын шүүлтүүрийн эсэргүүцэл", "Па", 150, [0, 250], [0, 400], "Дифманометр", { d: 0, side: 1, fixN: "Шүүлтүүр солих" })] },
    { k: "mirror", n: "Толь (2 ш)", ru: "зеркала заднего вида", info: "Урд булан, бүхээгийн тагтны толь: камертай хамт машины эргэн тойрныг харуулна.", dep: [], dir: [0.4, 0.4, 0],
      checks: [go("adj", "Тохируулга, бэхэлгээ", "Нүдэн үзлэг", { fix: true, fixN: "Тохируулах" })] },
    { k: "stair", crit: true, n: stn, ru: D.sp.stair === "inc" ? "гидравлическая наклонная лестница" : "откидная лестница",
      info: D.sp.stair === "inc" ? "Гидравлик цилиндрээр буудаг налуу шат: бариултай, тор гишгүүртэй; шат буусан үед эргэлт, явах хориглогдоно." :
        "Пүршээр буудаг эргэдэг шат: гурван цэгийн барилттай гарахад зориулсан бариултай; дээш өргөсөн байрлалд түгжигдэнэ.",
      dep: [], dir: [-0.5, 0.2, -1.4], checks: [go("lock", "Түгжээ, хаалт, хориглох холболт", "Ажиллагааны шалгалт", { fix: true, fixN: "Тохируулах" })] },
    { k: "walk", n: "Дээврийн явган зам ба хашлага", ru: "настил и ограждение крыши", info: "Хөдөлгүүрийн тасалгааны дээврийн тор шал, хашлага, шат: үйлчилгээнд аюулгүй хүрэх зам.",
      dep: [], dir: [0, 1.3, 0], checks: [go("rail", "Хашлага, гишгүүрийн бат бөх", "Нүдэн үзлэг", { fix: true, fixN: "Засварлах" })] },
    { k: "rail1", n: "Хашлага (баруун тал, урд)", ru: "поручни (правая сторона)", info: "1.1 м өндөр хашлага, дунд хашлага, хөлийн хавтан: явган замаас унахаас хамгаална.", dep: [], dir: [0, 0.5, 1.0],
      checks: [go("fix", "Баганын бэхэлгээ, гагнаас", "Нүдэн үзлэг", { fix: true, fixN: "Гагнах" })] },
    { k: "rail2", n: "Хашлага (зүүн тал, тагт)", ru: "поручни (левая сторона, балкон)", info: "Зүүн талын явган зам ба бүхээгийн тагтны хашлага: шатны гарц руу чиглэнэ.", dep: ["riser"], dir: [0, 0.5, -1.0],
      checks: [go("fix", "Баганын бэхэлгээ, гагнаас", "Нүдэн үзлэг", { fix: true, fixN: "Гагнах" })] },
    { k: "esc", n: "Ослын гарцын шат", ru: "аварийная лестница", info: "Үндсэн шат ашиглах боломжгүй үед бүхээгийн тагтаас газар хүртэл буух ослын шат.", dep: ["riser"], dir: [-0.3, 0, -1.0],
      checks: [go("free", "Гарц чөлөөтэй, бат бөх", "Нүдэн үзлэг", { fix: true, fixN: "Засварлах" })] },
    { k: "ext", n: "Гал унтраагуур (2 ш)", ru: "огнетушители", info: "Тагт ба шатны дээд хэсгийн гал унтраагуурууд: даралт заагч ногоон бүсэд, лац бүтэн байх ёстой.", dep: ["riser"], dir: [0, 0.3, -0.6],
      checks: [num("kg", "Нунтгийн жин (нормын %)", "%", 100, [95, 100], [85, 100], "Жин", { d: 0, side: -1, fixN: "Дүүргэх" })] },
  ];
}

/* ======================= урсгалын зам (түлш, гидравлик тос, хөргөх шингэн, гүйдэл) ======================= */
const FC = { fuel: 0x22c55e, hyd: 0xf97316, cool: 0x3b82f6, elec: 0xfacc15 };
function flowPaths(D) {
  const s = D.s, O = [], zl = D.zE[D.zE.length - 1], zTm = (D.zT0 + D.zT1) / 2, F = D.F0, add = (c, p) => O.push({ c, p });
  add(FC.fuel, [[D.xH1 + 0.11 * s, D.Yd + 0.12 * s, zTm], [D.xH1 - 0.3 * s, D.Yd + 0.15 * s, zTm - 0.2 * s], [D.xE1 - 0.2 * s, D.yE + D.He * 0.5, zl + D.We * 0.45]]);
  add(FC.hyd, [[1.15 * s, D.Yd + 0.2 * s, zTm], [D.xH1 + 0.2 * s, D.Yd + 0.1 * s, D.zT0 - 0.1 * s], [D.xE1 + 0.45 * s, D.yE + 0.2 * s, zl + 0.3 * s]]);
  D.zE.forEach((ze) => { for (const k of [-1, 1]) add(FC.hyd, [[D.xE1 + 0.86 * s, D.yE + 0.84 * s, ze + k * 0.26 * s], [D.xH1 - 0.1 * s, D.Yd + 0.6 * s, ze * 0.5 + k * 0.2 * s],
    [-0.17 * s, D.Yd + 0.45 * s, mcvZ(D, k > 0 ? 1 : 0)]]); });
  const t0 = add2(D.bTop[0], D.n1, 0.1 * s), t1 = add2(D.bTop[1], D.nk, 0.1 * s);
  add(FC.hyd, [[0.33 * s, D.Yd + 0.35 * s, mcvZ(D, 0)], [0.9 * s, D.Yd + 0.75 * s, mcvZ(D, 0) * 0.7], [F[0] - 0.4 * s, F[1] - 0.2 * s, 0.3 * s], [F[0] + 0.3 * s, F[1] + 0.15 * s, 0.3 * s],
    P3(lerp2(t0, t1, 0.3), 0.22 * s), P3(lerp2(t0, t1, 0.75), 0.22 * s), P3(add2(D.sc0, D.d1, -0.35 * s), 0.13 * s)]);
  for (const k of [-1, 1]) add(FC.hyd, [[0.33 * s, D.Yd + 0.2 * s, mcvZ(D, k > 0 ? 1 : 0)], [1.6 * s, D.Yd + 0.25 * s, k * D.bcz * 0.8], [D.cb0[0] - 0.2 * s, D.cb0[1] + 0.05 * s, k * D.bcz]]);
  const rjT = [0, D.ringY1 + 0.5 * s, 0], rjB = [0, D.cbY1 - 0.55 * s, 0];
  for (const sd of [-1, 1]) {
    const x = D.spr.x, z = sd * (D.tz - D.fW / 2 - 0.28 * s), yy = D.spr.y + 0.2 * s;
    add(FC.hyd, [[0.08 * s, D.Yd + 0.2 * s, mcvZ(D, 0)], [0.25 * s, D.Yd + 0.05 * s, 0.25 * s], rjT, rjB, [x + 1.1 * s, D.cbY0 + 0.2 * s, -sd * 0.6 * s + z * 0.55],
      [x + 0.55 * s, yy + 0.35 * s, z - sd * 0.3 * s], [x + 0.25 * s, yy + 0.12 * s, z - sd * 0.18 * s]]);
  }
  D.swa.forEach((_, j) => { const [x, z] = swdPos(D, j);
    add(FC.hyd, [[0.1 * s, D.Yd + 0.62 * s, mcvZ(D, 0)], [-0.05 * s, D.Yd + 0.35 * s, 0.6 * s], [x - 0.1 * s, D.Yd + 0.8 * s, z + 0.25 * s], [x + 0.12 * s, D.Yd + 0.6 * s, z]]); });
  D.zE.forEach((z) => { const x0 = D.xE0, y = D.yE, H = D.He;
    add(FC.cool, [[x0 + 0.1 * s, y + H * 0.8, z], [x0 - 0.3 * s, y + H * 0.95, z], [D.xH0 + 0.55 * s, y + H * 0.9, z * 0.6], [D.xH0 + 0.3 * s, D.Yd + D.Hh * 0.75, z * 0.4],
      [D.xH0 + 0.3 * s, D.Yd + 0.4 * s, z * 0.4], [x0 - 0.2 * s, y + H * 0.15, z]]); });
  const zi = D.zT0 + (D.zT1 - D.zT0) * 0.82, zr = D.zT0 - 0.08 * s, y = D.Yd + 0.06 * s;
  add(FC.elec, [[batX(D, 0) + 0.14 * s, D.Yd + 0.55 * s, D.zT0 + 0.12 * s], [2.62 * s, D.Yd + 0.6 * s, zi - 0.1 * s], [2.62 * s, D.Yd + 0.35 * s, zi - 0.12 * s], [2.55 * s, y + 0.1 * s, zi],
    [2.4 * s, y, zr], [1.0 * s, y, zr], [D.xH1 + 0.2 * s, y, zr], [D.xH1 - 0.3 * s, y + 0.3 * s, zr * 0.8], [D.xE1 + 0.3 * s, D.yE + 0.25 * s, zl + D.We * 0.6],
    [D.xE1 + 0.1 * s, D.yE + D.He * 0.2, zl + D.He * 0.38]]);
  add(FC.elec, [[1.0 * s, y, zr], [0.6 * s, y, 0], [0.5 * s, y, -1.3 * s], [D.cabX0 + 0.7, D.Yd + 0.3, D.cabZ0 + 0.6], [D.cabX0 + 0.7, D.Yd + 1.0, D.cabZ0 + 0.6],
    [D.cabX0 + 0.8, D.cabY - 0.2, D.cabZ0 + 0.7], [D.cabX0 + 0.6, D.cabY + 0.1, D.cabZ0 + 0.8]]);
  return O;
}

/* ======================= ажилбарын дүрслэл (түгжээ, тавиур, манометр, кран, тулгуур) ======================= */
function bakeG(K, b, name) {
  const g = new K.T.Group(); g.name = name; b.bake(g);
  g.traverse((m) => { m.userData.noPick = true; m.userData.noBounds = true; }); g.visible = false; return g;
}
// хувийн цоож + «Бүү асаа» пайз
function lockG(K, MT) {
  const b = new K.Bag();
  b.add(MT.red, K.rbox(0.07, 0.08, 0.035, 0.01)); b.add(MT.steel, K.torus(0.026, 0.007, 6, 14, Math.PI).translate(0, 0.04, 0));
  b.add(MT.steel, K.rodG([0, -0.02, 0.02], [0, -0.08, 0.02], 0.003, 0.003, 4));
  b.add(MT.yel, K.box(0.006, 0.15, 0.1).translate(0.005, -0.16, 0.02)); b.add(MT.red, K.box(0.008, 0.03, 0.09).translate(0.006, -0.12, 0.02));
  return bakeG(K, b, "lock");
}
// краны дэгээ, траверс ба дүүжлүүрүүд (pts — дэгээнээс харьцангуй)
function hookG(K, MT, s, pts) {
  const b = new K.Bag(), r = 0.012 * s + 0.01;
  b.add(MT.hook, K.rbox(0.6 * s, 0.5 * s, 0.32 * s, 0.04 * s).translate(0, 0.45 * s, 0)); b.add(MT.steel, K.cyl(r * 1.6, r * 1.6, 6 * s, 8).translate(0, 3.7 * s, 0));
  b.add(MT.hook, K.torus(0.18 * s, 0.06 * s, 8, 18, Math.PI * 1.5).rotateZ(Math.PI * 0.75).translate(0, 0.02 * s, 0));
  for (const p of pts) b.add(MT.steel, K.rodG([0, 0, 0], p, r, r, 6));
  return bakeG(K, b, "hook");
}
// шингэн юүлэх тавиур, битүү торх, хоолой
function trayG(K, MT, s) {
  const b = new K.Bag(), w = 1.0 + 0.3 * s, bx = w * 0.5 + 0.45;
  b.add(MT.dark, K.rbox(w, 0.16, w * 0.7, 0.02).translate(0, 0.08, 0)); b.add(MT.black, K.box(w - 0.08, 0.02, w * 0.7 - 0.08).translate(0, 0.15, 0));
  b.add(MT.stand, K.lathe([[0.001, 0], [0.3, 0], [0.3, 0.88], [0.001, 0.88]], 20).translate(bx, 0, 0));
  for (const y of [0.25, 0.6]) b.add(MT.dark, K.torus(0.305, 0.012, 4, 20).rotateX(Math.PI / 2).translate(bx, y, 0));
  b.add(MT.rubber, K.tube([[bx, 0.88, 0], [bx - 0.15, 1.3, -0.1], [0, 1.6, -0.25], [-0.2, 2.2, -0.4]], 0.025, 12, 6));
  return bakeG(K, b, "tray");
}
// манометр: нүүр +x тийш, зүү (userData.needle) x тэнхлэгээр эргэнэ
function gaugeG(K, MT, s) {
  const b = new K.Bag(), R = 0.09 + 0.05 * s;
  b.add(MT.dark, K.cylX(R * 1.12, 0.05, 24)); b.add(MT.white, K.cylX(R, 0.052, 24).translate(0.002, 0, 0)); b.add(MT.steel, K.cyl(0.015, 0.015, 0.22, 8).translate(-0.03, -R - 0.1, 0));
  b.add(MT.hydH, K.tube([[-0.03, -R - 0.2, 0], [-0.1, -R - 0.45, 0.1], [-0.3, -R - 0.6, 0.2]], 0.012, 8, 5));
  const g = bakeG(K, b, "gauge"), nb = new K.Bag(), nd = new K.T.Group();
  nb.add(MT.red, K.box(0.006, R * 0.85, 0.014).translate(0, R * 0.42, 0)); nb.add(MT.dark, K.cylX(0.012, 0.01, 10)); nb.bake(nd); nd.position.x = 0.03;
  nd.traverse((m) => { m.userData.noPick = true; m.userData.noBounds = true; }); g.add(nd); g.userData.needle = nd; return g;
}
// модон тулгуур (төв рамын доор), өндөр нь scale.y-аар
function cribG(K, MT, D) {
  const b = new K.Bag(), s = D.s, h = D.cbY0, n = Math.max(3, Math.round(h / (0.18 * s))), t = h / n, l = 1.1 * s, w = 0.22 * s;
  for (const x of [-0.95 * s, 0.95 * s]) for (let i = 0; i < n; i++) {
    const y = t * (i + 0.5), ev = i % 2 === 0;
    for (const e of [-1, 1]) b.add(MT.wood, (ev ? K.box(l, t * 0.96, w) : K.box(w, t * 0.96, l)).translate(x + (ev ? 0 : e * 0.4 * s), y, ev ? e * 0.4 * s : 0));
  }
  return bakeG(K, b, "crib");
}
function gunG(K, MT, s) {
  const b = new K.Bag();
  b.add(MT.red, K.cylX(0.05, 0.42, 14)); b.add(MT.dark, K.cylX(0.055, 0.04, 14).translate(0.22, 0, 0)); b.add(MT.steel, K.rodG([-0.21, 0, 0], [-0.4, -0.05, 0], 0.008, 0.008, 6));
  b.add(MT.dark, K.rodG([0.15, -0.02, 0], [0.12, -0.22, 0], 0.015, 0.015, 6));
  const g = bakeG(K, b, "gun"); g.scale.setScalar(Math.max(1, 1.6 * s)); return g;
}
// аккумуляторын салгасан клемм, тусгаарлагч таг
function capsG(K, MT, D) {
  const b = new K.Bag(), s = D.s;
  for (let j = 0; j < 2; j++) {
    const x = batX(D, j) + 0.14 * s, z0 = D.zT0, z1 = D.zT0 + (D.zT1 - D.zT0) * 0.62, y = D.Yd + 0.5 * s;
    for (const [z, m] of [[z0 + 0.12 * s, MT.red], [z1 - 0.12 * s, MT.black]]) {
      b.add(m, K.rbox(0.1 * s, 0.06 * s, 0.1 * s, 0.01).translate(x, y + 0.24 * s, z)); b.add(MT.yel, K.cyl(0.042 * s, 0.042 * s, 0.05 * s, 10).translate(x, y + 0.1 * s, z));
    }
  }
  return bakeG(K, b, "caps");
}

// хүний дүрс (1.8 м) — машины хэмжээг харьцуулах: хамгаалах малгай, тод хантааз
function manG(K, MT) {
  const b = new K.Bag();
  for (const z of [-0.1, 0.1]) b.add(MT.dark, K.rbox(0.16, 0.86, 0.15, 0.04).translate(0, 0.43, z));
  b.add(MT.vest, K.rbox(0.28, 0.62, 0.42, 0.08).translate(0, 1.16, 0)); b.add(MT.lamp, K.box(0.29, 0.04, 0.43).translate(0, 1.05, 0));
  for (const z of [-0.26, 0.26]) b.add(MT.vest, K.rbox(0.12, 0.56, 0.11, 0.04).rotateX(z > 0 ? -0.08 : 0.08).translate(0, 1.15, z));
  b.add(MT.skin, K.lathe([[0.001, 0], [0.09, 0.02], [0.105, 0.12], [0.09, 0.22], [0.001, 0.25]], 14).translate(0, 1.5, 0));
  b.add(MT.white, K.lathe([[0.001, -0.01], [0.15, -0.01], [0.15, 0], [0.125, 0.04], [0.11, 0.12], [0.001, 0.14]], 16).translate(0, 1.66, 0));
  const g = bakeG(K, b, "man"); g.visible = true; return g;
}

/* ======================= лаборатори ======================= */
function lab(X, mode) {
  const SGP = window.SGPro, KA = window.SGProAsm;
  if (!SGP || !SGP.view || !KA) throw new Error("3D үзүүлэгч ачаалагдсангүй");
  const sp = SPEC[mode], D = dims(sp), s = D.s, ne = D.zE.length, fs = D.fs;
  const TITLE = `${sp.nm} гидравлик экскаватор: бүтэц, задаргаа`;
  const V = SGP.view(X, { title: TITLE, bg: ["#aab6be", "#37424b"], pattern: SGP.pattern && SGP.pattern.blueprint });
  const T = V.THREE, K = kit(V), MT = mats(V, sp), C = compMap(K, MT, D), KEYS = Object.keys(C), TK = trackKit(K, D);
  const trackObjs = (z) => [V.inst(TK.gS, MT.track, TK.mats(z)), V.inst(TK.gL, MT.iron, TK.mats(z))];
  const labels = [], flows = [], OPS = {};
  const label = (text, parent, pos, o = {}) => { const a = new T.Object3D(); a.position.set(pos[0], pos[1], pos[2]); parent.add(a);
    const l = V.label(text, a, Object.assign({ group: "wl", size: 0.12, off: [0, 0.8 * s, 0.4 * s] }, o)); labels.push(l); return l; };
  // w — дэлхийн координат; off — s-ээр масштаблана
  const labelW = (text, obj, w, o = {}) => { obj.updateMatrixWorld(true); const p = obj.worldToLocal(new T.Vector3(w[0], w[1], w[2]));
    return label(text, obj, [p.x, p.y, p.z], Object.assign({}, o, o.off ? { off: o.off.map((v) => v * s) } : {})); };
  const pick0 = (g) => { g.traverse((m) => { m.userData.noPick = true; }); return g; };
  const part = (name, keys, extra) => { const b = new K.Bag(); for (const k of keys) if (C[k]) C[k](b); return K.grp(b, name, extra); };
  const prop = (g, o, p) => { if (p) o.position.set(p[0], p[1], p[2]); g.add(o); return o; };
  // ажилтны дүрс: геометрийг ажлын байр хооронд хуваалцана (загварыг хувилна)
  let MANT = null; const man = () => (MANT || (MANT = manG(K, MT))).clone();

  /* ---- ажлын байр бүрийн хөдөлгөөнт эд анги → бүрэлдэхүүн; бусад нь суурь (fixed) ---- */
  const EN = seq(ne, (i) => i), PU = seq(2 * ne, (i) => i), one = (k) => ({ [k]: [k] });
  const MV = {
    A: Object.assign({}, ...UNDER.filter((k) => k !== "cbody").map(one)),
    B: Object.assign({ roof: ["roof", "walk", "cool"] }, ...["rad", "fan", "grd", "fuel", "cw"].map(one),
      ...EN.map((i) => ({ ["mnt" + i]: ["mnt" + i], ["eng" + i]: ["eng" + i, "pto" + i, "pump" + (2 * i - 1), "pump" + 2 * i, "st" + i, "alt" + i, "ecu" + i, ...(i === 1 ? ["pilot"] : [])],
        ["airf" + i]: ["airf" + i], ["exh" + i]: ["exh" + i] })), ...D.swa.map((_, j) => one("swd" + (j + 1)))),
    C: Object.assign({}, ...["pilot", "htank", "rfilt", "mcv1", "mcv2", "hose", "cool", "lube", "acc"].map(one), ...EN.map((i) => one("pto" + i)), ...PU.map((i) => one("pump" + i))),
    D: Object.assign({}, ...["ahose", "teeth", "bucket", "stick", "boom", "fpin", "bmc1", "bmc2"].map(one), ...seq(sp.stc, (i) => one("stc" + i)), ...seq(sp.bkc, (i) => one("bkc" + i)),
      ...(fs ? ["clam1", "clam2"] : ["link"]).map(one)),
    E: Object.assign({}, ...["bat1", "bat2", "isob", "harn", "ctrl", "ecab", "lmpb", "lmpd", "cam", "bcn", "sens", "gnd", "fire"].map(one),
      ...EN.map((i) => Object.assign(one("ecu" + i), one("st" + i), one("alt" + i)))),
    F: Object.assign({ cabin: ["cabin", "ctrl", "bcn"] }, ...["riser", "glass", "wiper", "seat", "cons", "hvac", "mirror", "stair", "walk", "rail1", "rail2", "esc", "ext"].map(one)),
  };
  const HIDE = { D: ["lmpb"] };
  const movers = (sc) => { const P = {}; for (const [pk, ks] of Object.entries(MV[sc])) P[pk] = part(pk, ks); return P; };
  /* суурь = тухайн ажлын байрт хөдөлгөөнгүй бүрэлдэхүүнүүд. Бүрэлдэхүүнийг «аль ажлын байрт хөдөлгөөнт/нуугдсан» гэсэн тэмдгээр
     (U — явах анги) бүлэглэж, бүлэг бүрийг нэг удаа нэгтгээд геометрийг нь бүх суурьт хуваалцана (машиныг 6 удаа биш ≈2 удаа барина) */
  const SCK = Object.keys(MV), USED = {}, BLK = new Map(), GC = new Map();
  for (const sc of SCK) USED[sc] = new Set([...(HIDE[sc] || []), ...Object.values(MV[sc]).flat()]);
  for (const k of KEYS) {
    const sg = SCK.filter((sc) => USED[sc].has(k)).join("") + (UNDER.includes(k) ? "U" : "");
    if (!BLK.has(sg)) BLK.set(sg, []); BLK.get(sg).push(k);
  }
  const shared = (sg) => {
    let L = GC.get(sg);
    if (!L) { const b = new K.Bag(); for (const k of BLK.get(sg) || []) C[k](b); L = b.list(); GC.set(sg, L); }
    return L.map(([geo, mt]) => new T.Mesh(geo, mt));
  };
  const sharedIf = (f) => [...BLK.keys()].filter(f).flatMap(shared);
  const baseOf = (sc, name) => K.grp(null, name, [...sharedIf((sg) => !sg.includes(sc)), ...trackObjs(D.tz), ...trackObjs(-D.tz)]);

  /* ---- урсгалын анимаци: InstancedMesh, tick-д зөвхөн байрлал ---- */
  const NS = 96, _m4 = new T.Matrix4(), _fv = new T.Vector3();
  function flowStep(F, dt) {
    F.t = (F.t + dt) % 1000;
    for (const S of F.sets) {
      const k = (1.4 * s) / S.len;
      for (let i = 0; i < S.N; i++) { const u = (i / S.N + F.t * k) % 1, f = u * NS, a = Math.floor(f), b = Math.min(NS, a + 1);
        _fv.lerpVectors(S.pts[a], S.pts[b], f - a); F.im.setMatrixAt(S.o + i, _m4.makeTranslation(_fv.x, _fv.y, _fv.z)); }
    }
    F.im.instanceMatrix.needsUpdate = true;
  }
  function flowInto(g, sc) {
    const sets = []; let n = 0;
    for (const P of flowPaths(D)) {
      const cv = new T.CatmullRomCurve3(P.p.map((v) => new T.Vector3(v[0], v[1], v[2])), false, "centripetal"), len = Math.max(0.1, cv.getLength());
      const N = Math.max(2, Math.round(len / (0.5 * s))); sets.push({ pts: cv.getSpacedPoints(NS), len, N, o: n, c: P.c }); n += N;
    }
    const geo = new T.SphereGeometry(0.05 * s + 0.025, K.hi ? 10 : 6, K.hi ? 8 : 5), im = new T.InstancedMesh(geo, MT.flow, n);
    im.instanceMatrix.setUsage(T.DynamicDrawUsage); im.frustumCulled = false; im.visible = false; im.name = "flow"; im.userData.noPick = true; im.userData.noBounds = true;
    const col = new T.Color(); for (const S of sets) { col.setHex(S.c); for (let i = 0; i < S.N; i++) im.setColorAt(S.o + i, col); }
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    const F = { im, sets, t: 0, sc }; flows.push(F); g.add(im); flowStep(F, 0); return F;
  }

  /* ---- харагдац, тавиурын талбай ---- */
  const vb = (k, n, x0, x1, y0, y1, z0, z1, dir) => ({ k, n, c: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], h: [Math.abs(x1 - x0) / 2, Math.abs(y1 - y0) / 2, Math.abs(z1 - z0) / 2], dir });
  const zO = D.zOut, yMax = Math.max(D.bTop[1][1] + 0.3 * s, D.cabY + D.Hcb + 0.3, D.yRoof + 0.7 * s), xA = D.xAtt, zTm = (D.zT0 + D.zT1) / 2;
  const MACH = vb("mach", "Экскаватор", D.xR, xA, 0, yMax, -zO, zO, [0.62, 0.38, 1]);
  const bkB = fs ? [D.bk0[0], D.bk0[0] + D.Lb * 1.15, 0, D.Hb + 0.4 * s] : (() => { const P = D.bkP.map((p) => add2(D.B, p)), xs = P.map((p) => p[0]), ys = P.map((p) => p[1]);
    return [Math.min(...xs) - 0.4 * s, Math.max(...xs) + 0.2 * s, 0, Math.max(...ys) + 0.4 * s]; })();
  const stG = stairGeo(D), zIso = D.zT0 + (D.zT1 - D.zT0) * 0.82, eL = "eng" + ne, zEl = D.zE[ne - 1];
  const MAN = [D.idl.x + 1.6 * s, 0, D.tz];
  const GROUND = [Math.max(8, (xA - D.xR) * 0.95), Math.max(6, 2 * zO * 1.05)];
  const setGround = () => { try { V.ground({ size: GROUND, y: 0 }); } catch {} };

  const SCOPES = [
    { k: "A", n: "Явах анги", y: 0, dir: [0.62, 0.38, 1], area: { x: [-(D.Lt / 2 + 2.5 * s), D.Lt / 2 + 2.5 * s], z: [zO + 1.2 * s, zO + 9 * s] },
      views: [MACH, vb("under", "Явах анги", -D.Lt / 2 - 0.8 * s, D.Lt / 2 + 0.8 * s, 0, D.ringY1 + 0.3 * s, -zO, zO, [0.35, 0.45, 1]),
        vb("spr", "Хөтлөх од, редуктор", D.spr.x - 1.1 * s, D.spr.x + 1.1 * s, 0, D.spr.y + 0.9 * s, D.tz - 0.8 * s, D.tz + 0.9 * s, [-0.6, 0.3, 1]),
        vb("idl", "Чиглүүлэх дугуй, татагч", D.idl.x - 2.3 * s, D.idl.x + 0.8 * s, 0, D.fY1 + 0.6 * s, D.tz - 0.8 * s, D.tz + 0.9 * s, [0.5, 0.35, 1]),
        vb("ring", "Тулгуур бөгж", -D.ringR - 0.3 * s, D.ringR + 0.3 * s, D.cbY0, D.ringY1 + 0.7 * s, -D.ringR - 0.3 * s, D.ringR + 0.3 * s, [0.4, 1, 0.7]),
        vb("ex", "Задаргаа", -D.Lt / 2 - 3.5 * s, Math.max(xA, D.Lt / 2 + 1.5 * s), 0, yMax + 4.6 * s, -zO - 2.6 * s, zO + 2.6 * s, [0.6, 0.45, 1])],
      make(g) {
        const P = movers("A");
        // төв рам (явах ангийн хөдөлгөөнгүй цорын ганц бүрэлдэхүүн — тэмдэг «U») ба эргэх тавцан (явах ангиас бусад бүгд) — хуваалцсан геометр
        P.cbody = K.grp(null, "cbody", shared("U")); P.trk1 = K.grp(null, "trk1", trackObjs(D.tz)); P.trk2 = K.grp(null, "trk2", trackObjs(-D.tz));
        const up = pick0(K.grp(null, "upper", sharedIf((sg) => !sg.includes("U")))); g.add(up);
        const y0 = up.position.y, hw = [-0.4 * s, D.yRoof + 3.4 * s, 0], R = -D.xR, ycw = D.Yd + D.Hh * 0.62 + 0.04 * s;
        const hk = hookG(K, MT, s, [[-R * 0.86, ycw, D.Wu * 0.45], [-R * 0.86, ycw, -D.Wu * 0.45], [D.xF - 0.6 * s, D.Yd + 0.05, D.Wu - 0.4 * s], [D.xF - 0.6 * s, D.Yd + 0.05, -D.Wu + 0.4 * s]]
          .map((p) => [p[0] - hw[0], p[1] - hw[1], p[2] - hw[2]]));
        hk.position.set(hw[0] - up.position.x, hw[1] - up.position.y, hw[2] - up.position.z); up.add(hk);
        OPS.lift = (t) => { up.position.y = y0 + 4.6 * s * t; hk.visible = t > 0.01; };
        const cr = prop(g, cribG(K, MT, D)); OPS.blk = (t) => { cr.visible = t > 0.01; cr.scale.y = Math.max(0.001, t); };
        const gun = prop(g, gunG(K, MT, s), [D.idl.x - 0.85 * s, D.fY1 + 0.45 * s, D.tz + D.fW / 2 + 0.3 * s]);
        OPS.tens = (t) => { gun.visible = t > 0.01; gun.rotation.z = -0.5 + 0.5 * t; };
        const tg = prop(g, gaugeG(K, MT, s), [D.spr.x + 0.9 * s, D.fY1 + 0.55 * s, D.tz + D.fW / 2 + 0.3 * s]), tnd = tg.userData.needle;
        OPS.trdep = (t) => { tg.visible = t > 0.01; tnd.rotation.x = -2.2 * (1 - t) + 1.1; };
        const o = { prio: 2 };
        labelW("Гинж", P.trk1, [-D.Lt * 0.25, D.cy + D.cr + D.TH, D.tz + D.Wp / 2], { off: [0, 0.7, 0.8], ...o });
        labelW("Хөтлөх од", P.spr1, [D.spr.x, D.spr.y, D.tz + 0.2 * s], { off: [-0.6, 0.9, 0.9], ...o });
        labelW("Чиглүүлэх дугуй", P.idl1, [D.idl.x, D.idl.y, D.tz + 0.2 * s], { off: [0.5, 0.9, 0.9], ...o });
        labelW("Доод тулгуур булнууд", P.rol1, [D.rx[2], D.ry, D.tz + 0.3 * s], { off: [0, -0.3, 1.2] });
        labelW("Явах редуктор", P.fd1, [D.spr.x, D.spr.y - 0.3 * s, D.tz + 0.55 * s], { off: [-0.4, -0.6, 1.0] });
        labelW("Гинж татагч", P.ten1, [D.idl.x - 1.3 * s, D.fY1 + 0.2 * s, D.tz], { off: [0.2, 1.1, 0.8] });
        labelW("Эргэлтийн тулгуур бөгж", P.ring, [D.ringR * 0.7, D.ringY1, D.ringR * 0.7], { off: [0.4, 0.5, 1.0], ...o });
        labelW("Эргэх тавцан", up, [D.xH0 + 1.2 * s, D.yRoof, D.Wu], { off: [0, 0.8, 0.6] });
        labelW("Сум", up, [...lerp2(D.F0, D.K, 0.55), D.bw], { off: [-0.3, 0.8, 0.6] });
        labelW("Шанага", up, [D.B[0], D.B[1] + 0.3 * s, D.Wb / 2], { off: [0.6, 0.6, 0.6] });
        labelW("Бүхээг", up, [D.cabX0 + D.Lc / 2, D.cabY + D.Hcb, D.cabZ0], { off: [0, 0.8, 0] });
        labelW("Эсрэг жин", up, [D.xR + 0.4 * s, D.Yd, D.Wu * 0.6], { off: [-0.5, 0.6, 0.6] });
        prop(g, man(), MAN); flowInto(g, "A");
        return P;
      },
      parts: partsA(D) },
    { k: "B", n: "Эргэх тавцан, хөдөлгүүр", y: 0, dir: [-0.5, 0.6, 1], area: { x: [D.xR, D.xF + 1.5 * s], z: [zO + 1.2 * s, zO + 9 * s] },
      views: [vb("upper", "Эргэх тавцан", D.xR, D.xF + 0.5 * s, D.Yd - 1 * s, D.yRoof + 0.9 * s, -D.Wu, D.Wu, [-0.55, 0.65, 1]),
        vb("eng", "Хөдөлгүүр", D.xE0 - 0.4 * s, D.xE1 + 1.2 * s, D.Yd, D.yE + D.He + 0.9 * s, D.zE[0] - D.We * 0.7, zEl + D.We * 0.7, [0.25, 0.9, 1]),
        vb("cool", "Радиатор, сэнс", D.xH0 - 0.2 * s, D.xH0 + 1.3 * s, D.Yd, D.yRoof, -D.zH, D.zH, [0.35, 0.7, 1]),
        vb("swd", "Эргүүлэх механизм", -D.swR - 0.6 * s, D.swR + 0.6 * s, D.Yd - 1.0 * s, D.Yd + 1.0 * s, -D.swR - 0.6 * s, D.swR + 0.6 * s, [0.6, 1, 0.8]),
        vb("ex", "Задаргаа", D.xR - 1 * s, D.xF + 1 * s, D.Yd - 1 * s, D.yRoof + 2.6 * s, -D.Wu - 1.6 * s, D.Wu + 1.8 * s, [-0.45, 0.6, 1])],
      make(g) {
        const P = movers("B"); P.uframe = baseOf("B", "uframe");
        const lk = prop(g, lockG(K, MT), [3.18 * s, D.Yd + 0.2 * s, zIso]); lk.scale.setScalar(1.5 + s); OPS.loto = (t) => { lk.visible = t > 0.01; };
        const tr = prop(g, trayG(K, MT, s)), trz = zO + 0.9 * s;
        OPS.drain = (t) => { tr.visible = t > 0.01; tr.position.set((D.xE0 + D.xE1) / 2, 0, trz + (1 - t) * 2.5 * s); };
        const o = { prio: 2 }, [swx, swz] = swdPos(D, 0);
        labelW("Дизель хөдөлгүүр", P[eL], [(D.xE0 + D.xE1) / 2, D.yE + D.He, zEl + D.We * 0.3], { off: [0, 1.0, 0.8], ...o });
        labelW("Хөргөлтийн радиатор", P.rad, [D.xH0 + 0.25 * s, D.yRoof - 0.4 * s, D.zH - 0.2 * s], { off: [-0.3, 0.9, 0.6], ...o });
        labelW("Сэнс", P.fan, [D.xH0 + 0.62 * s, D.Yd + D.Hh / 2 + fanR(D), fanZ(D)[1]], { off: [0, 0.6, 0.6] });
        labelW("Агаар шүүгч", P["airf" + ne], [D.xE1 - 0.38 * s, D.yE + D.He + 0.55 * s, zEl + 0.3 * s], { off: [0.4, 0.8, 0.5] });
        labelW("Дуу намсгагч, яндан", P["exh" + ne], [D.xE0 + 1.15 * s, D.yRoof + 0.6 * s, zEl], { off: [-0.3, 0.7, 0.5] });
        labelW("Түлшний сав", P.fuel, [(D.xH1 + 1.05 * s) / 2, D.Yd + 1.55 * s, D.zT1], { off: [0.3, 0.7, 0.6], ...o });
        labelW("Эсрэг жин", P.cw, [D.xR + 0.3 * s, D.Yd + 0.3 * s, D.Wu * 0.6], { off: [-0.6, 0.6, 0.6], ...o });
        labelW("Эргүүлэх механизм", P.swd1, [swx, D.Yd + 0.75 * s, swz], { off: [0.4, 0.8, 0.6] });
        labelW("Дээвэр", P.roof, [(D.xH0 + D.xH1) / 2, D.yRoof + 0.05 * s, D.zH], { off: [0, 0.7, 0.6] });
        labelW("Тулгуур дэр", P["mnt" + ne], [D.xE1 - 0.25 * s, D.Yd + 0.2 * s, zEl + D.We * 0.34], { off: [0.3, -0.2, 0.9] });
        prop(g, man(), MAN); flowInto(g, "B");
        return P;
      },
      parts: partsB(D) },
    { k: "C", n: "Гидравлик систем", y: 0, dir: [0.45, 0.8, 1], area: { x: [D.xR + 1 * s, D.xF + 2 * s], z: [zO + 1.2 * s, zO + 7 * s] },
      views: [vb("hyd", "Гидравлик систем", D.xE0 - 0.3 * s, 2.6 * s, D.Yd - 0.2 * s, D.yRoof + 0.6 * s, -D.Wu, D.Wu, [0.45, 0.85, 1]),
        vb("pump", "PTO, насос", D.xE1 - 0.2 * s, D.xE1 + 1.2 * s, D.yE - 0.1 * s, D.yE + 1.4 * s, D.zE[0] - 0.8 * s, zEl + 0.8 * s, [1, 0.6, 0.7]),
        vb("mcv", "Хуваарилагч", -0.6 * s, 1.2 * s, D.Yd - 0.1 * s, D.Yd + 1.2 * s, -1.1 * s, 1.4 * s, [0.7, 0.9, 1]),
        vb("tank", "Тосны сав, шүүлтүүр", 1.0 * s, 2.6 * s, D.Yd, D.Yd + 2.2 * s, D.zT0 - 0.2 * s, D.zT1 + 0.2 * s, [0.8, 0.6, 1]),
        vb("cool", "Тос хөргөгч", D.xE0, D.xE0 + 1.8 * s, D.yRoof - 0.2 * s, D.yRoof + 0.9 * s, -D.zH, -D.zH + 1.9 * s, [0.25, 1, -0.45]),
        vb("ex", "Задаргаа", D.xE0 - 1 * s, D.xF + 0.5 * s, D.Yd - 0.5 * s, D.yRoof + 2.5 * s, -D.Wu - 1.2 * s, D.Wu + 1.5 * s, [0.4, 0.7, 1])],
      make(g) {
        const P = movers("C"); P.hbase = baseOf("C", "hbase");
        const gg = prop(g, gaugeG(K, MT, s), [0.36 * s, D.Yd + 0.72 * s, mcvZ(D, 1) + 0.12 * s]), nd = gg.userData.needle;
        OPS.depr = (t) => { gg.visible = t > 0.01; nd.rotation.x = -2.2 * (1 - t) + 1.1; };
        const tr = prop(g, trayG(K, MT, s)), trz = zO + 0.9 * s;
        OPS.hdrain = (t) => { tr.visible = t > 0.01; tr.position.set(1.8 * s, 0, trz + (1 - t) * 2.5 * s); };
        const o = { prio: 2 };
        labelW("Насосны хуваарилах хайрцаг (PTO)", P["pto" + ne], [D.xE1 + 0.2 * s, D.yE + 1.08 * s, zEl], { off: [0, 0.9, 0.6], ...o });
        labelW("Гол насос", P["pump" + 2 * ne], [D.xE1 + 0.66 * s, D.yE + 0.86 * s, zEl + 0.26 * s], { off: [0.5, 0.6, 0.7], ...o });
        labelW("Гол хуваарилагч", P.mcv2, [0.08 * s, D.Yd + 0.62 * s, mcvZ(D, 1)], { off: [0.4, 0.8, 0.6], ...o });
        labelW("Гидравлик тосны сав", P.htank, [1.8 * s, D.Yd + 1.65 * s, D.zT1], { off: [0.3, 0.7, 0.6], ...o });
        labelW("Буцах шүүлтүүр", P.rfilt, [1.8 * s, D.Yd + 2.05 * s, zTm - 0.1 * s], { off: [0, 0.8, 0.3] });
        labelW("Тос хөргөгч", P.cool, [D.xE0 + 0.9 * s, D.yRoof + 0.5 * s, -D.zH + 0.9 * s], { off: [0, 0.8, 0.3] });
        labelW("Төвлөрсөн тосолгоо", P.lube, [0.05 * s, D.Yd + 0.85 * s, -0.82 * s], { off: [0.2, 0.9, -0.2] });
        labelW("Гидроаккумулятор", P.acc, [0.1 * s, D.Yd + 0.85 * s, -0.12 * s], { off: [0.4, 0.7, 0.3] });
        labelW("Өндөр даралтын хоолой", P.hose, [1.2 * s, D.Yd + 0.7 * s, 0.4 * s], { off: [0.3, 0.6, 0.6] });
        prop(g, man(), MAN); flowInto(g, "C");
        return P;
      },
      parts: partsC(D) },
    { k: "D", n: "Ажлын тоноглол", y: 0, dir: [0.3, 0.3, 1], area: { x: [D.xR, xA + 1 * s], z: [zO + 1.5 * s, zO + 11 * s] },
      views: [vb("att", "Ажлын тоноглол", D.F0[0] - 1 * s, xA, 0, yMax, -D.Wb / 2 - 0.8 * s, D.Wb / 2 + 0.8 * s, [0.3, 0.3, 1]), MACH,
        vb("bucket", "Шанага, шүд", bkB[0], bkB[1], bkB[2], bkB[3], -D.Wb / 2 - 0.3 * s, D.Wb / 2 + 0.3 * s, [0.5, 0.45, 1]),
        vb("foot", "Сумын суурь, цилиндр", D.F0[0] - 1.6 * s, D.xF + 0.6 * s, D.Yd - 0.2 * s, D.F0[1] + 1.4 * s, -D.bcz - 0.6 * s, D.bcz + 0.6 * s, [0.7, 0.5, 1]),
        vb("ex", "Задаргаа", D.F0[0] - 1.5 * s, xA + 1.5 * s, 0, yMax + 1.8 * s, -D.Wb / 2 - 2.2 * s, D.Wb / 2 + 2.2 * s, [0.3, 0.4, 1])],
      make(g) {
        const P = movers("D"); P.dbase = baseOf("D", "dbase");
        const gg = prop(g, gaugeG(K, MT, s), [D.cb0[0] + 0.35 * s, D.cb0[1] + 0.45 * s, D.bcz + 0.35 * s]), nd = gg.userData.needle;
        OPS.lower = (t) => { gg.visible = t > 0.01; nd.rotation.x = -2.2 * (1 - t) + 1.1; };
        const kp = lerp2(D.K, D.T, 0.15), hw = [kp[0], Math.max(D.bTop[1][1], D.T[1]) + 3.2 * s, 0];
        const hk = prop(g, hookG(K, MT, s, [[...add2(D.K, D.nk, D.bh1), 0], [...add2(D.T, D.ns, 0.45 * s), 0], [...add2(lerp2(D.bTop[0], D.bTop[1], 0.5), D.n1, 0.1 * s), 0]]
          .map((p) => [p[0] - hw[0], p[1] - hw[1], p[2] - hw[2]])), hw);
        OPS.sling = (t) => { hk.visible = t > 0.01; hk.position.y = hw[1] + (1 - t) * 2 * s; };
        const o = { prio: 2 }, bt = fs ? add2(D.bk0, [0.5 * D.Lb, D.Hb]) : add2(D.B, [0, 0.3 * s]);
        labelW("Сум", P.boom, [...lerp2(D.bTop[0], D.bTop[1], 0.55), D.bw], { off: [-0.3, 0.9, 0.7], ...o });
        labelW("Иш", P.stick, [...lerp2(D.E, D.B, 0.35), D.sw], { off: [0.7, 0.3, 0.7], ...o });
        labelW(fs ? "Түрэх шанага" : "Урвуу шанага", P.bucket, [bt[0], bt[1], D.Wb / 2], { off: [0.6, 0.7, 0.7], ...o });
        labelW("Шүд", P.teeth, fs ? [D.bk0[0] + D.Lb * 1.15, 0.2 * s, D.Wb / 2] : [D.B[0] - 1.5 * D.sg, 0.15 * s, D.Wb / 2], { off: [fs ? 0.5 : -0.5, 0.3, 0.8] });
        labelW("Сумын цилиндр", P.bmc2, [...lerp2(D.cb0, D.bc1, 0.4), D.bcz], { off: [0.4, -0.3, 0.9] });
        labelW("Ишний цилиндр", P.stc1, [...lerp2(D.sc0, D.E, 0.5), stZ(D, -1)], { off: [0, 0.8, 0.6] });
        labelW("Шанагын цилиндр", P.bkc1, fs ? [...lerp2(D.bkc0, D.bk1, 0.5), bkZ(D, -1)] : [...lerp2(D.bkc0, D.J, 0.5), bkZ(D, -1)], { off: [0.5, 0.6, 0.6] });
        labelW("Сумын суурийн хуруу", P.fpin, [D.F0[0], D.F0[1], D.bw + 0.25 * s], { off: [-0.4, 0.7, 0.8] });
        if (fs) labelW("Ёроолын хавчаарын цилиндр", P.clam2, [D.bk0[0] + 0.35 * D.Lb, D.bk0[1] + D.Hb + 0.2 * s, D.Wb / 2 - 0.45 * s], { off: [0.3, 0.8, 0.6] });
        else labelW("Шанагын хөшүүрэг", P.link, [D.J[0], D.J[1], D.sw + 0.12 * s], { off: [0.5, 0.5, 0.6] });
        prop(g, man(), MAN); flowInto(g, "D");
        return P;
      },
      parts: partsD(D) },
    { k: "E", n: "Цахилгаан систем", y: 0, dir: [0.5, 0.8, 1], area: { x: [D.xR, D.xF + 1.5 * s], z: [zO + 1.2 * s, zO + 6.5 * s] },
      views: [vb("elec", "Цахилгаан систем", D.xR, D.xF + 0.4 * s, D.Yd - 0.4 * s, D.cabY + D.Hcb + 0.3, -D.Wu, D.Wu, [0.5, 0.85, 1]),
        vb("bat", "Аккумулятор, таслуур", 2.3 * s, 3.4 * s, D.Yd, D.Yd + 0.9 * s, D.zT0 - 0.2 * s, D.zT1 + 0.1 * s, [1, 0.7, 0.8]),
        vb("engE", "Гарааны мотор, генератор, ECU", D.xE0 - 0.4 * s, D.xE1 + 0.4 * s, D.yE - 0.1 * s, D.yE + D.He + 0.2 * s, D.zE[0] - D.We, D.zE[0] + D.We * 0.3, [0.25, 0.45, -1]),
        vb("cabE", "Бүхээгийн самбар", D.cabX0 - 0.6, D.cabX1 + 0.3, D.Yd, D.cabY + D.Hcb + 0.4, D.cabZ0 - 0.4, D.cabZ1 + 0.2, [0.6, 0.45, -1]),
        vb("ex", "Задаргаа", D.xR - 0.5 * s, D.xF + 1 * s, D.Yd - 1 * s, D.cabY + D.Hcb + 1.5, -D.Wu - 1.4 * s, D.Wu + 1.4 * s, [0.5, 0.8, 1])],
      make(g) {
        const P = movers("E"); P.ebase = baseOf("E", "ebase");
        const lk = prop(g, lockG(K, MT), [3.18 * s, D.Yd + 0.2 * s, zIso]); lk.scale.setScalar(1.5 + s); OPS.iso = (t) => { lk.visible = t > 0.01; };
        const cp = prop(g, capsG(K, MT, D)); OPS.bdis = (t) => { cp.visible = t > 0.01; cp.position.y = 0.15 * s * t; };
        const o = { prio: 2 };
        labelW("Аккумуляторын батарей", P.bat2, [batX(D, 1) + 0.14 * s, D.Yd + 0.5 * s, D.zT0 + 0.3 * s], { off: [0.5, 0.7, 0.5], ...o });
        labelW("Гол таслуур", P.isob, [2.8 * s, D.Yd + 0.42 * s, zIso], { off: [0.4, 0.7, 0.6], ...o });
        labelW("Утасны гол багц", P.harn, [1.0 * s, D.Yd + 0.06 * s, D.zT0 - 0.08 * s], { off: [0, 0.8, 0.8] });
        labelW("Гарааны мотор", P["st" + ne], [D.xE1 + 0.05 * s, D.yE + D.He * 0.12, zEl + D.He * 0.36], { off: [0.5, -0.3, 0.9] });
        labelW("Генератор", P["alt" + ne], [D.xE0 - 0.08 * s, D.yE + D.He * 0.72, zEl + D.We * 0.28], { off: [-0.5, 0.6, 0.7] });
        labelW("ECU", P.ecu1, [(D.xE0 + D.xE1) / 2, D.yE + D.He * 0.3, D.zE[0] - D.We * 0.56], { off: [0, 0.6, -0.8] });
        labelW("Сумын ажлын гэрэл", P.lmpb, [...lerp2(D.F0, D.K, 0.3), D.bw + 0.12 * s], { off: [0.2, 0.8, 0.6] });
        labelW("Камер", P.cam, [D.xF - 0.3 * s, D.Yd + 1.25, D.Wu], { off: [0.4, 0.6, 0.6] });
        labelW("Гялбуур", P.bcn, [D.cabX0 + 0.4, D.cabY + D.Hcb + 0.2, D.cabZ0 + D.Wc * 0.75], { off: [0, 0.6, 0.3] });
        labelW("Цахилгааны гол самбар", P.ecab, [D.cabX0 + 1.05, D.Yd + 1.0, D.cabZ0 + 0.5], { off: [0.4, 0.5, -0.6] });
        labelW("Гал унтраах систем", P.fire, [D.xH0 + 0.5 * s, D.Yd + 0.74, -D.zH - D.walk * 0.45], { off: [-0.3, 0.7, -0.6] });
        labelW("Газардуулга", P.gnd, [-0.95 * s, (D.Yu + D.cbY1) / 2, 1.45 * s], { off: [0, -0.4, 1.1] });
        prop(g, man(), MAN); flowInto(g, "E");
        return P;
      },
      parts: partsE(D) },
    { k: "F", n: "Бүхээг, шат, хашлага", y: 0, dir: [0.5, 0.4, -1], area: { x: [D.xR, D.xF + 3 * s], z: [-(zO + 2.2), -(zO + 9 * s)] },
      views: [vb("cab", "Бүхээг", D.cabX0 - 1.2, D.cabX1 + 0.4, D.Yd - 0.3, D.cabY + D.Hcb + 0.6, D.cabZ0 - 1.0, D.cabZ1 + 0.2, [0.55, 0.35, -1]),
        vb("stair", D.sp.stair === "inc" ? "Налуу шат" : "Эргэдэг шат", stG.bot[0] - 0.6, stG.top[0] + 0.9, 0, D.Yd + 1.4, stG.zc - 1.0, -D.Wu + 0.5, [-0.35, 0.3, -1]),
        vb("deck", "Явган зам, хашлага", D.xR, D.xF + 0.2 * s, D.Yd - 0.2 * s, D.yRoof + 1.3, -zO - 1, D.Wu, [0.3, 1, -0.7]),
        vb("ex", "Задаргаа", D.xR, D.xF + 2, 0, D.cabY + D.Hcb + 2, -zO - 2.5, D.Wu, [0.45, 0.55, -1])],
      make(g) {
        const P = movers("F"); P.fbase = baseOf("F", "fbase");
        const ex0 = D.cabX0 + 1.05, h = Math.min(1.6, D.sp.rz - 0.2), ez = D.cabZ0 + 0.22 + 0.375;
        const lk = prop(g, lockG(K, MT), [ex0 + 0.04, D.Yd + h * 0.55, ez]); lk.scale.setScalar(1.6); OPS.cabpwr = (t) => { lk.visible = t > 0.01; };
        const cx = D.cabX0 + D.Lc / 2, cz = (D.cabZ0 + D.cabZ1) / 2, hw = [cx, D.cabY + D.Hcb + 2.4, cz], yt = D.cabY + D.Hcb + 0.06;
        const hk = prop(g, hookG(K, MT, 0.6, [[D.cabX0 + 0.2, yt, D.cabZ0 + 0.2], [D.cabX0 + 0.2, yt, D.cabZ1 - 0.2], [D.cabX1 - 0.3, yt, D.cabZ0 + 0.2], [D.cabX1 - 0.3, yt, D.cabZ1 - 0.2]]
          .map((p) => [p[0] - hw[0], p[1] - hw[1], p[2] - hw[2]])), hw);
        OPS.cabcrn = (t) => { hk.visible = t > 0.01; hk.position.y = hw[1] + (1 - t) * 1.5; };
        const o = { prio: 2, off: undefined }, lo = (a) => ({ off: a.map((v) => v / s) });
        labelW("ROPS/FOPS бүхээг", P.cabin, [cx, D.cabY + D.Hcb, D.cabZ0], { ...o, ...lo([0, 0.9, -0.8]) });
        labelW("Бүхээгийн суурь", P.riser, [D.cabX0 + 0.15, D.cabY - 0.6, D.cabZ0 + 0.1], { ...lo([-0.3, 0.2, -1.0]) });
        labelW(D.sp.stair === "inc" ? "Гидравлик налуу шат" : "Эргэдэг шат", P.stair, [(stG.top[0] + stG.bot[0]) / 2, (stG.top[1] + stG.bot[1]) / 2 + 1.0, stG.zc - stG.w / 2],
          { ...o, ...lo([0, 0.6, -0.9]) });
        labelW("Хашлага", P.rail2, [(D.xH0 + stG.top[0]) / 2, D.Yd + 1.1, -D.Wu + 0.04], { ...lo([0, 0.5, -0.8]) });
        labelW("Дээврийн явган зам", P.walk, [(D.xH0 + D.xH1) / 2, D.yRoof + 1.15, -D.zH], { ...lo([0, 0.6, -0.6]) });
        labelW("Ослын шат", P.esc, [D.cabX0 - 0.55, D.cabY * 0.5, D.cabZ0 - 0.18], { ...lo([-0.6, 0, -0.8]) });
        labelW("Агааржуулагч", P.hvac, [D.cabX0 + 0.5, D.cabY + D.Hcb + 0.4, cz], { ...lo([-0.4, 0.6, -0.4]) });
        labelW("Гал унтраагуур", P.ext, [stG.top[0] + 0.25, D.Yd + 0.9, -D.Wu + 0.12], { ...lo([0.3, 0.5, -0.7]) });
        labelW("Операторын суудал", P.seat, [(D.cabX0 + D.cabX1) / 2 - 0.3, D.cabY + 1.2, cz], { ...lo([0, 0.5, -1.1]) });
        prop(g, man(), [stG.bot[0] - 0.9, 0, stG.zc]).rotation.y = Math.PI / 2; flowInto(g, "F");
        return P;
      },
      parts: partsF(D) },
  ];
  // explode чиглэлийг s-ээр масштаблана (машины хэмжээнд)
  for (const S of SCOPES) for (const p of S.parts) if (p.dir) p.dir = p.dir.map((v) => v * s);
  for (const S of SCOPES) for (const p of S.parts) if (p.op) p.run = (t) => { const f = OPS[p.k]; if (f) f(t); };

  /* ---- төлөв, тооцоо ---- */
  let xr = false, sys = false, flow = false, A = null, visKey = "";
  const vp0 = clamp(Math.round((1.667 * sp.kw * ne) / (4 * ne) / 10) * 10, 100, 1000);
  const vlo = Math.max(1, Math.round(sp.V * 1.2) / 2), vhi = Math.round(sp.V * 2.6) / 2;
  const calc = { V: sp.V, Kf: 0.95, tc: sp.tc, Ks: 1.35, rho: 2.3, mt: sp.mt, p: 31, Dc: sp.dc, Vp: vp0, n: 1800 };
  const PR = { V: [vlo, vhi], Kf: [0.5, 1.1], tc: [18, 50], Ks: [1.1, 1.6], rho: [1.6, 3.0], mt: [60, 400], p: [20, 36], Dc: [150, 450], Vp: [100, 1000], n: [1500, 2100] };
  function calcR() {
    // ачих шанагын тоо: n·m_ш ≤ 1.1·m_ам нөхцөлийг хангах хамгийн их n (≥ 1); дүүргэлт % = n·m_ш/m_ам
    const c = calc, Q = (3600 * c.V * c.Kf) / (c.tc * c.Ks), mb = (c.V * c.Kf * c.rho) / c.Ks, np = mb > 0 ? Math.max(1, Math.floor((1.1 * c.mt) / mb + 1e-9)) : NaN;
    const A1 = (Math.PI * c.Dc * c.Dc) / 4, F1 = (c.p * A1) / 1000, Np = 4 * ne, Qp = (Np * c.Vp * c.n * 0.95) / 1000, vb2 = (0.5 * Qp) / 60000 / (2 * A1 * 1e-6);
    const Pe = ne * sp.kw, Ph = (c.p * Qp) / 60, Ql = (60 * Pe * 0.85) / c.p;
    return { Q, Qt: Q * c.rho, mb, np, fill: (np * mb * 100) / c.mt, tl: np * c.tc, A1, F1, F2: 2 * F1, Np, Qp, vb: vb2, Pe, Ph, Ql, shift: Q * c.rho * 12 * 0.8 };
  }
  function calcHtml() {
    const c = calc, r = calcR(), am = r.A1 / 1e6;
    const fit = !Number.isFinite(r.np) ? "—" : r.np <= 2 ? "автосамосвал экскаваторт хэт жижиг (≤ 2 шанага) — ачих үед цохилт, асгаралт ихэснэ"
      : r.np <= 7 ? "шанагын тоо ердийн (ихэвчлэн 4–6)" : "экскаватор автосамосвалд жижиг — ачих хугацаа урт, автосамосвал дараалалд хүлээнэ";
    const fv = !Number.isFinite(r.fill) ? "—" : r.fill > 110 ? "ХЭТ АЧААЛАЛ: нэг шанага ч даацын 110 %-иас их — шанагыг дутуу дүүргэ"
      : r.fill >= 90 ? "сайн тохирол (дүүргэлт 90–110 %)" : "дутуу ачаалал (< 90 %) — даац бүрэн ашиглагдахгүй";
    return `<b>Бүтээмж</b><br>Q = 3600·V·K<sub>д</sub> / (t<sub>мөч</sub>·K<sub>с</sub>) = 3600·${nf(c.V, 1)}·${nf(c.Kf, 2)} / (${nf(c.tc, 0)}·${nf(c.Ks, 2)}) = <b>${nf(r.Q, 0)} м³/ц</b> `
      + `(цулын); ρ = ${nf(c.rho, 2)} т/м³ → <b>${nf(r.Qt, 0)} т/ц</b>; 12 цагийн ээлжид (ашиглалтын коэффициент 0.8) ≈ ${nf(r.shift / 1000, 1)} мянган т<br>`
      + `<b>Автосамосвалын тохирол</b>: шанагын ачаа m<sub>ш</sub> = V·K<sub>д</sub>·ρ / K<sub>с</sub> = ${nf(r.mb, 1)} т; даац ${nf(c.mt, 0)} т → n = ⌊1.1·m<sub>ам</sub>/m<sub>ш</sub>⌋ = `
      + `<b>${nf(r.np, 0)} шанага</b>, дүүргэлт n·m<sub>ш</sub>/m<sub>ам</sub> = <b>${nf(r.fill, 0)} %</b> — ${fv}; ачих хугацаа ≈ ${nf(r.tl, 0)} с — ${fit}<br>`
      + `<b>Цилиндрийн хүч</b>: A = π·D²/4 = ${nf(am, 4)} м² (D = ${nf(c.Dc, 0)} мм); F = p·A = ${nf(c.p, 1)} МПа · ${nf(am, 4)} м² = <b>${nf(r.F1, 0)} кН</b> нэг цилиндрт; `
      + `сумын 2 цилиндр <b>${nf(r.F2, 0)} кН</b> (≈ ${nf(r.F2 / 9.81, 0)} тс)<br>`
      + `<b>Насосны урсгал</b>: Q<sub>н</sub> = z·V<sub>н</sub>·n·η<sub>v</sub> = ${r.Np}·${nf(c.Vp, 0)} см³·${nf(c.n, 0)} эрг/мин·0.95 = <b>${nf(r.Qp, 0)} л/мин</b>; `
      + `сумын цилиндрүүдэд урсгалын тал хувь очвол сунах хурд v = 0.5·Q<sub>н</sub> / (2·A) = <b>${nf(r.vb, 2)} м/с</b><br>`
      + `<b>Чадлын тэнцэл</b>: p·Q<sub>н</sub>/60 = ${nf(r.Ph, 0)} кВт, хөдөлгүүр ${ne}×${sp.kw} = ${nf(r.Pe, 0)} кВт. `
      + (r.Ph > r.Pe * 0.85 ? `Чадлын тохируулагч насосны эзэлхүүнийг багасгаж, ${nf(c.p, 1)} МПа-д урсгалыг ≈ ${nf(r.Ql, 0)} л/мин хүртэл хязгаарлана.`
        : "Хөдөлгүүрийн чадал хангалттай.")
      + "<br>Бүх утга — онолын сургалтын тооцоо; бодит бүтээмжид ажлын нүүрний нөхцөл, операторын ур чадвар, автосамосвалын хүлээлт нөлөөлнө.";
  }
  const setT = (m, on, op) => { if (m.transparent !== on) { m.transparent = on; m.opacity = on ? op : 1; m.depthWrite = !on; m.needsUpdate = true; } };
  const applyXr = () => {
    const sc = A ? A.scope : "A", inner = sc === "B" || sc === "C" || sc === "E";
    const onS = xr || (inner && !!A && (A.mode !== "view" || A.ex > 0.12));
    setT(MT.shell, onS, 0.14); setT(MT.roofP, onS, 0.2); setT(MT.cabP, xr, 0.22);
    V.root.traverse((m) => { if (!m.isMesh || (m.material !== MT.shell && m.material !== MT.cabP)) return;
      if (m.userData.np0 === undefined) m.userData.np0 = !!m.userData.noPick; m.userData.noPick = m.userData.np0 || (m.material === MT.shell ? onS : xr); });
  };
  const applySys = () => { for (const k of Object.keys(MT.sysOn)) MT[k].color.setHex(sys ? MT.sysOn[k] : MT.sysDef[k]); };
  function syncVis() {
    if (!A) return;
    const view = A.mode === "view", ex = A.ex, k = [A.scope, A.mode, ex > 0.12, ex < 0.02, xr, flow].join("|");
    if (k === visKey) return;
    visKey = k;
    try { V.labelGroup("wl", view); } catch {}
    applyXr();
    for (const F of flows) F.im.visible = flow && view && ex < 0.02 && F.sc === A.scope;
  }
  A = KA.create(V, X, {
    scopes: SCOPES, seed: 7 + 13 * Object.keys(SPEC).indexOf(mode), title: TITLE, level: "Засвар үйлчилгээ — сургалтын загвар", defectRate: 0.25, minDefects: 2,
    gap: clamp(0.4 * s, 0.3, 0.6),
    intro: "«Задралын зэрэг»-ээр экскаваторыг задалж, эд анги дээр дарж нэр, үүргийг уншаарай. «Задлах дасгал» — аюулгүй ажилбар, зөв дараалал ба хэмжилт, «Угсрах дасгал» — "
      + "буцааж угсрах. Бүх норм — сургалтын утга.",
    onChange(ev) {
      if (ev.type === "scope") { setGround(); visKey = ""; }
      if (ev.type === "explode" && ev.t > 0.05) X.step(0);
      if (ev.type === "done") X.step(ev.mode === "strip" ? 2 : 3);
      if (ev.type === "mode" || ev.type === "scope" || ev.type === "sync" || ev.type === "explode") syncVis();
    },
  });
  setGround(); syncVis();
  const cfg = fs ? "<b>түрэх шанага (face shovel)</b>-тай: шанага машинаас урагш түрж ухаад ёроолын хавчаарыг нээж буулгана; ишний ба шанагын цилиндр хос, сум богино, бат"
    : "<b>урвуу шанага (backhoe)</b>-тай: шанага машин руу татаж, зогсох түвшнээс доош ухна; сум тохойтой, шанагыг хөшүүргээр эргүүлнэ";
  const engT = ne === 2 ? "Энэ ангиллын машиныг лабд <b>хоёр дизель хөдөлгүүртэй</b> гэж үзсэн: хөдөлгүүр бүр өөрийн PTO ба насосны бүлгийг эргүүлнэ; нэг нь гэмтвэл нөгөөгөөр хагас "
    + "чадлаар ажиллах боломжтой." : "Нэг V хэлбэрийн дизель хөдөлгүүр PTO-гоор гол насоснуудыг эргүүлнэ.";
  return {
    title: TITLE,
    goal: `${sp.nm} (${sp.cls}) гидравлик экскаваторын бүтцийг явах анги, эргэх тавцан ба хөдөлгүүр, гидравлик, ажлын тоноглол, цахилгаан, бүхээгийн 6 ажлын байраар задаргааны `
      + "харагдацаар судалж; аюулгүй ажилбар (LOTO, даралт бууруулах, тос юүлэх, кранаар дүүжлэх)-тай зөв дарааллаар задалж-угсран, засвар үйлчилгээний хэмжилтийг нормтой "
      + "харьцуулж шийдвэр гаргах; бүтээмж, цилиндрийн хүч, насосны урсгал, автосамосвалын тохирлыг тооцох.",
    kit: [`${sp.nm} (${sp.cls}, шанага ≈${sp.V} м³) гидравлик экскаваторын сургалтын 3D загвар`, "Хоёр кран, траверс, дүүжлүүр, чиглүүлэх олс",
      "Гидравлик түлхүүр, хуруу шахагч, домкрат, модон тулгуур", "Хэмжих хэрэгсэл: штангенциркуль, микрометр, нутромер, индикатор, шаблон, щуп",
      "Манометр, урсгал хэмжигч, тоосонцор тоологч, тосны дээжийн сав", "Мультиметр, мегаомметр, микроомметр, дулааны камер",
      "Хувийн цоож, «Бүү асаа» пайз (LOTO), шингэн юүлэх битүү сав, шингээгч"],
    theory: `<h4>Ерөнхий бүтэц</h4><p>Уурхайн гидравлик экскаватор нь гинжит <b>явах анги</b>, <b>эргэлтийн тулгуур бөгж</b> дээр 360° эргэх <b>эргэх тавцан</b> (хөдөлгүүр, насос, `
      + `сав, хөргөлт, бүхээг, эсрэг жин), <b>ажлын тоноглол</b> (сум, иш, шанага ба цилиндрүүд)-оос бүрдэнэ. Энэ загвар: ажлын масс ${sp.cls} (≈${sp.m} т), шанага ≈${sp.V} м³, `
      + `хөдөлгүүр ${ne}×≈${sp.kw} кВт (сургалтын утга).</p>`
      + `<h4>Энэ лабын тохируулга</h4><p>Загвар ${cfg}. ${engT} Бүхээгийн суурийн өндөр ≈${sp.rz} м, шат — ${sp.stair === "inc" ? "гидравлик налуу шат" : "эргэдэг шат"}, `
      + `эргүүлэх механизм ${sp.swd} ш.</p>`
      + "<h4>Явах анги</h4><p>Тал бүрд: гинжний рам, хойно явах гидромотор → олон шатлалт планетар <b>явах редуктор</b> → <b>хөтлөх од</b>; урд <b>чиглүүлэх дугуй</b> ба "
      + "тосон цилиндр-пүршин <b>гинж татагч</b>; доор <b>тулгуур булнууд</b>, дээр <b>дэмжих булнууд</b>; цутгамал ган улнуудаас бүрдэх <b>гинж</b>. Хоёр рамыг төв рам холбож, "
      + "дээр нь тулгуур бөгж сууна; тос <b>төв эргэлтийн холбоос</b>оор явах моторуудад хүрнэ.</p>"
      + "<h4>Эргэх тавцан, хөдөлгүүр</h4><p>Хөдөлгүүрийн тасалгаанд дизель хөдөлгүүр тулгуур дэр дээр суугаад урд төгсгөлөөрөө <b>насосны хуваарилах хайрцаг (PTO)</b>-ийг "
      + "эргүүлнэ. Ард нь <b>радиатор</b>, гидромотороор эргэх <b>сэнс</b> ба хамгаалалтын тор; дээр нь агаар шүүгч, дуу намсгагч. Урд хэсэгт түлшний сав, гидравлик тосны сав, "
      + "аккумулятор; ард нь <b>эсрэг жин</b>. <b>Эргүүлэх механизм</b> (гидромотор + тоормос + планетар редуктор)-ын шестерня бөгжний шүдэт титэмтэй хазалдана.</p>"
      + "<h4>Гидравлик систем</h4><p>Сав → гол насосууд (тэнхлэгийн поршент, хувьсах эзэлхүүнтэй) → <b>гол хуваарилагч</b> → сум, иш, шанагын цилиндр, эргүүлэх ба явах моторууд → "
      + "буцах шугам → <b>тос хөргөгч</b> → <b>буцах шүүлтүүр</b> → сав. Пилот насос удирдлагын даралтыг, <b>гидроаккумулятор</b> хөдөлгүүр унтарсан үед тоноглолыг аюулгүй буулгах "
      + "даралтыг хадгална. <b>Төвлөрсөн тосолгоо</b> хуруу, холхивчийг автоматаар тосолно.</p>"
      + "<h4>Цахилгаан систем</h4><p>24 В: аккумулятор → <b>гол таслуур</b> → утасны багц → гарааны мотор, генератор, хөдөлгүүрийн удирдлагын блок (ECU), машины хянагч ба "
      + "дэлгэц, цахилгааны гол самбар, гэрэл, камер, мэдрэгч, дохио, гал унтраах систем. Эргэх тавцан ба явах анги газардуулгын утсаар холбогдоно.</p>"
      + "<h4>Аюулгүй ажилбар</h4><p>Задлахын өмнө: тоноглолыг газарт буулгаж <b>даралтыг бууруулах</b>, хөдөлгүүрийг унтрааж гол таслуурыг <b>цоожлох (LOTO)</b>, шингэнийг "
      + "битүү саванд <b>юүлэх</b>, хүнд эд ангийг <b>кранаар дүүжлэх</b>, төв рамыг <b>тулгуураар бэхлэх</b>, гинжний татлагыг <b>аажуу сулруулах</b>. Угсарсны дараа даралт, "
      + "хүчдэл, гоожилт, моментыг шалгана.</p>"
      + "<h4>Тооцоо</h4><p>Бүтээмж <b>Q = 3600·V·K<sub>д</sub> / (t<sub>мөч</sub>·K<sub>с</sub>)</b> (м³/ц, цулын); V — шанагын багтаамж, K<sub>д</sub> — дүүргэлтийн, "
      + "K<sub>с</sub> — сийрэгжилтийн коэффициент, t<sub>мөч</sub> — нэг мөчлөг (ухах, эргэх, буулгах, буцах). Цилиндрийн хүч <b>F = p·A</b>, A = π·D²/4. Насосны урсгал "
      + "<b>Q<sub>н</sub> = z·V<sub>н</sub>·n·η<sub>v</sub></b> (z — насосны хэсгийн тоо), цилиндрийн хурд v = Q/A. Автосамосвалын тохирол: шанагын тоо n = ⌊1.1·даац / шанагын ачаа⌋ "
      + "(n ≥ 1; нийт ачаа даацын 110 %-иас хэтрэхгүй), дүүргэлт 90–110 % — сайн тохирол, 110 %-иас их — хэт ачаалал (ихэвчлэн 4–6 шанага).</p>"
      + "<h4>Засвар үйлчилгээний хэмжилт</h4><p>Гинжний суналт ба улны элэгдэл, булны диаметр, бөгжний савлагаа, тосны шинжилгээ, шүүлтүүрийн эсэргүүцэл, хамгаалах хавхлагын "
      + "тохиргоо, насосны ашигт үйл, хурууны элэгдэл, гагнаасны НК, батарейн хүчдэл, тусгаарлагын эсэргүүцэл зэргийг хэмжиж <b>Тэнцсэн</b> / <b>Засварлах</b> / <b>Солих</b> "
      + "гэж шийднэ. <b>Хэмжээ, норм — сургалтын утга; үйлдвэрлэгчийн албан ёсны өгөгдөл, засварын гарын авлага биш.</b> Бодит засварт тухайн машины баримт бичгийг мөрдөнө.</p>",
    safety: "Машиныг тэгш, бат талбайд зогсоож, тоноглолыг газарт буулгана; хөдөлгүүрийг унтрааж, гол таслуурт хувийн цоож, «Бүү асаа» пайз өлгөнө. Гидравлик систем 30 МПа "
      + "орчим даралттай, аккумулятор унтарсны дараа ч даралт хадгална — даралтыг бууруулж, манометрээр шалгахаас өмнө хоолой бүү салга; даралттай тосны цацраг арьс нэвтэлнэ. "
      + "Краноор өргөсөн ачааны доор зогсохгүй, траверс, дүүжлүүрийн даацыг шалгана. Гинж татагчийн тосыг аажуу гаргана. Халуун тос, хөргөх шингэн, аккумуляторын электролитоос "
      + "хамгаалах хэрэгсэл өмсөнө; 1.8 м-ээс өндөрт хашлагагүй бол хамгаалах бүс хэрэглэнэ.",
    steps: ["«Ажлын байр»-аа сонгож (Явах анги · Эргэх тавцан, хөдөлгүүр · Гидравлик · Ажлын тоноглол · Цахилгаан · Бүхээг, шат), «Задралын зэрэг»-ээр задлан эд анги бүр дээр дарж "
      + "нэр, үүргийг уншина",
      "«Системийг өнгөөр ялгах», «Урсгалын анимаци»-г асааж түлш (ногоон), гидравлик тос (улбар), хөргөх шингэн (цэнхэр), гүйдэл (шар)-ийн замыг мөрдөнө",
      "«Задлах дасгал»: аюулгүй ажилбар (LOTO, даралт бууруулах, юүлэх, кранаар дүүжлэх)-ыг хийж, зөв дарааллаар салгаж, хэмжилтийг нормтой харьцуулан шийднэ",
      "«Угсрах дасгал»: эсрэг дарааллаар угсарч, угсралтын дараах хэмжилт (момент, гинжний унжилт, даралт, хүчдэл)-ийг шийднэ",
      "V, K_д, t_мөч, K_с, ρ, автосамосвалын даац, p, D, V_н, n-ийг өөрчилж «Бүтээмж, хүчийг тооцох»-ыг дарна"],
    params: [...A.params(),
      { k: "xr", n: "Тунгалаг их бие, бүхээг", bool: true, v: false },
      { k: "sys", n: "Системийг өнгөөр ялгах", bool: true, v: false },
      { k: "flow", n: "Урсгалын анимаци (түлш, тос, гүйдэл)", bool: true, v: false },
      { k: "V", n: "Шанагын багтаамж V", u: "м³", min: vlo, max: vhi, step: 0.5, v: sp.V },
      { k: "Kf", n: "Дүүргэлтийн коэффициент K_д", min: 0.5, max: 1.1, step: 0.01, v: 0.95 },
      { k: "tc", n: "Мөчлөгийн хугацаа t_мөч", u: "с", min: 18, max: 50, step: 1, v: sp.tc },
      { k: "Ks", n: "Сийрэгжилтийн коэффициент K_с", min: 1.1, max: 1.6, step: 0.01, v: 1.35 },
      { k: "rho", n: "Цулын нягт ρ", u: "т/м³", min: 1.6, max: 3.0, step: 0.05, v: 2.3 },
      { k: "mt", n: "Автосамосвалын даац", u: "т", min: 60, max: 400, step: 5, v: sp.mt },
      { k: "p", n: "Ажлын даралт p", u: "МПа", min: 20, max: 36, step: 0.5, v: 31 },
      { k: "Dc", n: "Сумын цилиндрийн диаметр D", u: "мм", min: 150, max: 450, step: 5, v: sp.dc },
      { k: "Vp", n: "Насосны ажлын эзэлхүүн V_н", u: "см³/эрг", min: 100, max: 1000, step: 10, v: vp0 },
      { k: "n", n: "Насосны эргэлт n", u: "эрг/мин", min: 1500, max: 2100, step: 10, v: 1800 }],
    actions: [...A.actions(), { k: "calc", n: "Бүтээмж, хүчийг тооцох", icon: "check" }],
    chart: A.chart, cols: A.cols,
    reset() { A.reset(); X.result(null); visKey = ""; syncVis(); },
    onParam(k, v) {
      if (A.onParam(k, v)) { syncVis(); return; }
      if (k === "xr") { xr = !!v; visKey = ""; syncVis(); }
      else if (k === "sys") { sys = !!v; applySys(); if (sys) X.step(1); }
      else if (k === "flow") { flow = !!v; visKey = ""; syncVis(); if (flow) X.step(1); }
      else if (PR[k]) { const x = +v; if (Number.isFinite(x)) calc[k] = clamp(x, PR[k][0], PR[k][1]); }
    },
    onAction(k, d) {
      if (A.onAction(k, d)) {
        const S = SCOPES.find((x) => x.k === A.scope);
        if (S && (k === "a_explode" || k === "a_assemble")) try { V.fly(k === "a_explode" ? "ex" : S.views[0].k, 1.4); } catch {}
        syncVis(); return;
      }
      if (k === "calc") { X.result(calcHtml()); X.step(4); }
    },
    tick(dt) {
      A.tick(dt); syncVis();
      if (flow) for (const F of flows) if (F.im.visible) flowStep(F, Math.min(0.1, Math.max(0, +dt || 0)));
    },
    read() {
      const r = calcR();
      return [...A.read(), ["Бүтээмж Q = 3600·V·K_д/(t·K_с)", nf(r.Q, 0), "м³/ц"], ["Бүтээмж (масс)", nf(r.Qt, 0), "т/ц"], ["Шанагын ачаа", nf(r.mb, 1), "т"],
        ["Автосамосвал ачих шанагын тоо", nf(r.np, 0), "удаа"], ["Автосамосвалын дүүргэлт", nf(r.fill, 0), "%"], ["Сумын 2 цилиндрийн хүч", nf(r.F2, 0), "кН"], ["Насосны нийт урсгал", nf(r.Qp, 0), "л/мин"],
        ["Сумын цилиндрийн хурд", nf(r.vb, 2), "м/с"]];
    },
    busy: () => A.busy(),
    snap: () => ({ ...A.snap(), c: { ...calc }, o: [xr ? 1 : 0, sys ? 1 : 0, flow ? 1 : 0] }),
    load(s0) {
      A.load(s0);
      if (s0 && typeof s0 === "object") {
        if (s0.c && typeof s0.c === "object") for (const k of Object.keys(PR)) { const x = +s0.c[k]; if (Number.isFinite(x)) calc[k] = clamp(x, PR[k][0], PR[k][1]); }
        if (Array.isArray(s0.o)) { xr = !!s0.o[0]; sys = !!s0.o[1]; flow = !!s0.o[2]; applySys(); }
      }
      visKey = ""; syncVis();
    },
    dispose() {
      try { A.dispose(); } catch (err) { console.error(err); }
      for (const l of labels) try { l.remove(); } catch {}
      const seen = new Set();
      V.root.traverse((m) => { if (m.geometry && !seen.has(m.geometry)) { seen.add(m.geometry); m.geometry.dispose(); }
        for (const x of [].concat(m.material || [])) if (x && x.userData && x.userData.own && !seen.has(x)) { seen.add(x); x.dispose(); } });
      for (const x of Object.values(MT)) if (x && x.isMaterial && x.userData && x.userData.own && !seen.has(x)) { seen.add(x); x.dispose(); }
      for (const g of [TK.gS, TK.gL]) if (!seen.has(g)) g.dispose();
      for (const L of GC.values()) for (const [geo] of L) if (!seen.has(geo)) { seen.add(geo); geo.dispose(); }
      if (MANT) MANT.traverse((m) => { if (m.geometry && !seen.has(m.geometry)) { seen.add(m.geometry); m.geometry.dispose(); } });
      GC.clear(); flows.length = 0; V.dispose();
    },
  };
}

L.sim("mhx", (X, mode) => lab(X, SPEC[mode] ? mode : "c6060"));
})();
