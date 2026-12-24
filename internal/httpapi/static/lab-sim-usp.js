/* surgalt.mn — Лаборатори «Торкрет шүршигч машин (shotcrete sprayer)»: далд уурхайн хугалагдах тээвэрлэгч дээрх бетон шүршигчийг
   бүх үе шатаар задалж угсрах, засвар үйлчилгээний хэмжилт, торкретын эзэлхүүн, хурдасгагчийн тун, шүршилтийн хугацааны тооцоо (usp.spray).
   3D — SGPro (lab-pro.js, three r187); задлах/угсрах — SGProAsm (lab-pro-asm.js).
   Ажлын байр: A Тээвэрлэгч, тулгуур · B Хөдөлгүүр, гидростатик дамжуулга · C Бетон насос, гидравлик · D Хурдасгагч, агаар, угаалга ·
   E Шүршигч сум, хошуу · F Цахилгаан, кабин.
   Координат (1 = 1 м): x — машины дагуу (+x урагш), y — дээш (газар y = 0), z — хөндлөн (+z баруун тал).
   Бүх хэмжээ, норм — сургалтын утга (үйлдвэрлэгчийн өгөгдөл биш). Санамсаргүй тоо ашиглахгүй. */
(() => {
"use strict";
const L = window.SGLab;
if (!L || !L.sim) return;

const TAU = Math.PI * 2;
const nf = (v, d) => (Number.isFinite(v) ? v.toFixed(d) : "—");
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp3 = (a, c, t) => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t, a[2] + (c[2] - a[2]) * t];
const add3 = (a, c, s = 1) => [a[0] + c[0] * s, a[1] + c[1] * s, (a[2] || 0) + (c[2] || 0) * s];

/* ======================= байрлал (м) ======================= */
const R0 = 0.62, TW = 0.34, TZ = 0.93, RIM = 0.3, AXF = 2.3, AXR = -2.6;
const FF = { x0: 0.38, x1: 4.5, hw: 0.56, y0: 0.78, y1: 1.1 }, RF = { x0: -4.6, x1: -0.38, hw: 0.6, y0: 0.78, y1: 1.12 };
const HU = 1.0, HL = 0.5;
const HP = { x0: -5.25, x1: -4.55, yb: 0.9, yt: 1.78, zt: 0.64, zb: 0.3 };   // бункер
const PY = 1.4, PZ = 0.2;                                                     // насосны цилиндрийн тэнхлэг
const CL = { y: 2.12, z: 0.42 };                                              // бетон шугам (дээгүүр)
const RL = { x: 4.82, y: 1.0, r: 0.42, w: 0.36 };                             // кабелийн хүрд (урд)
const P1 = [3.8, 1.6, 0], A1 = 0.5, L1 = 2.7, L2 = 1.6, D1 = [Math.cos(A1), Math.sin(A1), 0];
const BP = (t, off = 0) => [P1[0] + D1[0] * t + D1[1] * off, P1[1] + D1[1] * t - D1[0] * off, 0];
const E2 = BP(L1 + L2), WJ = BP(L1 + L2 + 0.28), NA = 1.13, NZ = [Math.cos(NA), Math.sin(NA), 0];
const HJ = add3(WJ, NZ, 0.32), NT = add3(HJ, NZ, 0.42);
const CAB = { x0: 0.5, x1: 1.7, z0: -1.05, z1: -0.15, y0: 1.12, y1: 2.62 };
const TUN = { r: 2.6, hw: 2.4, x0: -7.2, x1: 8.6 };
const LINE = [[-5.1, CL.y, CL.z], [-0.55, CL.y, CL.z], [-0.2, 2.0, 0.36], [0.25, 1.82, 0.15], [0.6, 1.78, 0], [3.3, 1.78, 0], [3.48, 1.8, 0.18], [3.58, 1.82, 0.32]];
const OUTL = [[-5.27, 1.32, 0], [-5.45, 1.32, 0], [-5.52, 1.55, 0.08], [-5.48, 1.95, 0.3], [-5.25, CL.y, CL.z], [-5.1, CL.y, CL.z]];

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
    const r = m.roughness, mt = m.metalness;
    const cls = m.bumpMap ? "cast" : m.isMeshPhysicalMaterial || (mt > 0.25 && mt <= 0.6) ? "paint" : mt > 0.6 ? (r < 0.12 ? "chrome" : "metal") : r < 0.7 ? "plastic" : "rubber";
    const key = cls + "|" + m.side;
    let c = VC.get(key);
    if (!c) {
      c = m.clone(); c.userData = { own: true, vc: true }; c.color.set(0xffffff); c.vertexColors = true;
      const P = { chrome: [0.08, 1], metal: [0.38, 1], paint: [0.55, 0.3], plastic: [0.6, 0], rubber: [0.88, 0] }[cls]; if (P) { c.roughness = P[0]; c.metalness = P[1]; }
      VC.set(key, c);
    }
    return c;
  }
  function flip(g) {
    if (g.index) { const a = g.index.array; for (let i = 0; i < a.length; i += 3) { const t = a[i + 1]; a[i + 1] = a[i + 2]; a[i + 2] = t; } g.index.needsUpdate = true; return g; }
    for (const k of Object.keys(g.attributes)) {
      const at = g.attributes[k], n = at.itemSize, a = at.array;
      for (let i = 0; i < at.count; i += 3) for (let c = 0; c < n; c++) { const t = a[(i + 1) * n + c]; a[(i + 1) * n + c] = a[(i + 2) * n + c]; a[(i + 2) * n + c] = t; }
      at.needsUpdate = true;
    }
    return g;
  }
  class Bag {
    constructor() { this.L = new Map(); }
    add(mt, g, m) {
      if (m) { g.applyMatrix4(m); if (m.determinant() < 0) flip(g); }
      const h = prep(g); const vc = vcOf(mt);
      if (vc) {
        const n = h.attributes.position.count, a = new Float32Array(n * 3), c = mt.color;
        for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
        h.setAttribute("color", new T.BufferAttribute(a, 3)); mt = vc;
      }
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
  // shape (x, z) хэвтээ, шахалт y дагуу
  const XZ = new T.Matrix4().makeRotationX(Math.PI / 2);
  // хоёр цэгийн хоорондох цилиндр (r0 — a тал, r1 — b тал)
  const _up = new T.Vector3(0, 1, 0);
  function rodG(a, b, r0, r1 = r0, seg = 12) {
    const A = new T.Vector3(a[0], a[1], a[2]), d = new T.Vector3(b[0], b[1], b[2]).sub(A), l = d.length() || 1e-3;
    return cyl(r1, r0, l, seg).translate(0, l / 2, 0).applyQuaternion(new T.Quaternion().setFromUnitVectors(_up, d.normalize())).translate(A.x, A.y, A.z);
  }
  // профилийн (z, y) шугамыг x0…x1 хооронд сунгасан нэг талт гадаргуу; нормаль нь профилийн явах чиглэлийн баруун (дотогш) тал руу
  function ribbon(prof, x0, x1) {
    const n = prof.length, pos = new Float32Array(n * 6), idx = [];
    prof.forEach((p, i) => { pos.set([x0, p[1], p[0], x1, p[1], p[0]], i * 6); });
    for (let i = 0; i < n - 1; i++) { const A = i * 2, Bv = A + 1, C = A + 3, D = A + 2; idx.push(A, C, Bv, A, D, C); }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  // Bag (+ нэмэлт объект)-ыг Group болгож хүрээний төвд төвлөрүүлнэ (эд ангийн position = төв)
  const _b = new T.Box3(), _bb = new T.Box3();
  function grp(bag, name, extra = []) {
    const g = new T.Group(); g.name = name; if (bag) bag.bake(g); for (const o of extra) g.add(o);
    g.updateMatrixWorld(true); _bb.makeEmpty();
    g.traverse((m) => {
      if (!m.isMesh) return;
      if (m.isInstancedMesh) { m.computeBoundingBox(); _b.copy(m.boundingBox); } else { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); _b.copy(m.geometry.boundingBox); }
      _bb.union(_b.applyMatrix4(m.matrixWorld));
    });
    const c = _bb.isEmpty() ? new T.Vector3() : _bb.getCenter(new T.Vector3());
    for (const ch of g.children) ch.position.sub(c);
    g.position.copy(c); return g;
  }
  return { T, hi, q, mat, Bag, prep, merge, box, rbox, cyl, cylX, cylZ, lathe, torus, tube, shape, circ, ext, XZ, rodG, ribbon, grp };
}

/* ======================= материал ======================= */
function mats(V) {
  const M = V.M, T = V.THREE;
  const keep = (m) => { m.userData.own = true; m.userData.keep = true; return m; };
  const std = (c, r, mt, o = {}) => keep(new T.MeshStandardMaterial(Object.assign({ color: c, roughness: r, metalness: mt }, o)));
  const P = (c, r = 0.5, m = 0.3, cl = 0.08) => M.paint(c, { rough: r, metal: m, clear: cl });
  return {
    skin: std(0xe0661f, 0.48, 0.3),
    body: P("#e0661f", 0.46, 0.3, 0.12), dark: P("#33373c", 0.55, 0.35, 0.05), grey: P("#8d949b", 0.5, 0.35, 0.05), eng: P("#3b3f45", 0.5, 0.4, 0.06),
    mot: P("#2f5f8a", 0.5, 0.35, 0.06), cabP: P("#d7dad6", 0.5, 0.25, 0.06), rim: P("#3a3e43", 0.5, 0.4, 0.05), red: P("#c0262d", 0.45, 0.3, 0.1),
    cast: M.cast("#5e646a"), steel: M.steel(), iron: M.metal("#55595d", 0.55), chrome: M.chrome(), alu: M.alu(), rad: M.metal("#a3a9ad", 0.38),
    tire: M.rubber(), black: M.plastic("#17191c", 0.6), lamp: M.plastic("#eef1f3", 0.25), amber: M.plastic("#f59e0b", 0.35), tag: M.plastic("#facc15", 0.4),
    tankW: M.plastic("#e8e6dc", 0.45), poly: M.plastic("#22303c", 0.55), blue: M.plastic("#2563eb", 0.4),
    lens: M.glass({ tint: "#bcd7e6", opacity: 0.35 }),
    lit: std(0xffffff, 0.3, 0, { emissive: 0xfff1d0, emissiveIntensity: 0.9 }),
    water: std(0x3d6e8f, 0.15, 0.1),
    conc: std(0x8e8a82, 0.92, 0.02),
    hyd: std(0x1c1e21, 0.62, 0.05), ecab: std(0x1c1e21, 0.62, 0.05), hv: std(0x2a2d31, 0.66, 0.05), cool: std(0x1c1e21, 0.62, 0.05), fuel: std(0x1c1e21, 0.62, 0.05),
    accm: std(0x1c1e21, 0.62, 0.05), air: std(0x1c1e21, 0.62, 0.05), cpipe: std(0x6b7178, 0.5, 0.6),
    prop: P("#f0b41c", 0.45, 0.3, 0.1),
    rock: std(0x6d655c, 0.95, 0.02), shot: std(0xb5b0a4, 0.96, 0.0),
  };
}

/* ======================= бүрэлдэхүүн: түлхүүр → дүүргэгч (дэлхийн координат) ======================= */
function build(K, MT) {
  const hi = K.hi, PC = {};
  const B = (b, m, w, h, d, x, y, z, r = 0.012) => b.add(m, K.rbox(w, h, d, r).translate(x, y, z));
  const BB = (b, m, x0, x1, y0, y1, z0, z1, r = 0.012) => B(b, m, x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, r);
  const CX = (b, m, r, l, x, y, z, s = 20) => b.add(m, K.cylX(r, l, s).translate(x, y, z));
  const CZ = (b, m, r, l, x, y, z, s = 20) => b.add(m, K.cylZ(r, l, s).translate(x, y, z));
  const CY = (b, m, r, l, x, y, z, s = 20) => b.add(m, K.cyl(r, r, l, s).translate(x, y, z));
  const ROD = (b, m, a, c, r0, r1 = r0, s = 12) => b.add(m, K.rodG(a, c, r0, r1, s));
  const HOSE = (b, m, pts, r = 0.014, s = 28) => b.add(m, K.tube(pts, r, s, 6));
  const TOR = (b, m, R, r, ax, x, y, z) => { const g = K.torus(R, r, 6, 28); if (ax === "x") g.rotateY(Math.PI / 2); else if (ax === "y") g.rotateX(Math.PI / 2); b.add(m, g.translate(x, y, z)); };
  function beam(b, m, a, c, w, h, r = 0.015) {
    const dx = c[0] - a[0], dy = c[1] - a[1];
    b.add(m, K.rbox(Math.hypot(dx, dy), h, w, r).rotateZ(Math.atan2(dy, dx)).translate((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2));
  }
  function hcyl(b, a, c, rb, ax = "z", mb = MT.body, f = 0.56) {
    const m = lerp3(a, c, f);
    ROD(b, mb, a, m, rb, rb, 18); ROD(b, MT.dark, lerp3(a, c, f - 0.04), m, rb * 1.14, rb * 1.14, 18); ROD(b, MT.chrome, m, c, rb * 0.48, rb * 0.48, 14);
    for (const [p, r] of [[a, rb * 0.95], [c, rb * 0.75]]) {
      const g = ax === "y" ? K.cyl(r, r, r * 2.4, 14) : ax === "x" ? K.cylX(r, r * 2.4, 14) : K.cylZ(r, r * 2.4, 14);
      b.add(MT.dark, g.translate(p[0], p[1], p[2]));
    }
  }
  const uj = (b, p) => { B(b, MT.dark, 0.08, 0.1, 0.1, p[0], p[1], p[2], 0.012); CZ(b, MT.steel, 0.014, 0.13, p[0], p[1], p[2], 8); CY(b, MT.steel, 0.014, 0.13, p[0], p[1], p[2], 8); };
  const lamp = (b, x, y, z, dir = 1) => {
    B(b, MT.dark, 0.08, 0.12, 0.17, x, y, z, 0.015); B(b, MT.lit, 0.012, 0.09, 0.14, x + dir * 0.042, y, z, 0.004);
    B(b, MT.dark, 0.04, 0.05, 0.04, x - dir * 0.03, y - 0.08, z, 0.005);
  };
  const stad = (xa, r, dir, n = 12) => {
    const p = [[xa, -r], [0, -r]];
    for (let i = 1; i < n; i++) { const a = -Math.PI / 2 + (dir * Math.PI * i) / n; p.push([r * Math.cos(a), r * Math.sin(a)]); }
    p.push([0, r], [xa, r]); return p;
  };
  const coup = (b, p, ax = "x") => TOR(b, MT.dark, 0.072, 0.018, ax, p[0], p[1], p[2]);

  /* ---- рам, тавцан (суурь) ---- */
  PC._frame = (b) => {
    const S = MT.skin, D = MT.dark;
    for (const F of [FF, RF]) {
      const xc = (F.x0 + F.x1) / 2, l = F.x1 - F.x0, yc = (F.y0 + F.y1) / 2, h = F.y1 - F.y0;
      for (const s of [-1, 1]) B(b, S, l, h, 0.05, xc, yc, s * F.hw, 0.014);
    }
    BB(b, S, FF.x0, FF.x1, FF.y1 - 0.03, FF.y1, -FF.hw - 0.025, FF.hw + 0.025, 0.008);
    BB(b, S, -4.6, -2.34, RF.y1 - 0.03, RF.y1, -RF.hw - 0.025, RF.hw + 0.025, 0.008);
    for (const x of [1.95, 3.0, 4.15]) B(b, D, 0.06, 0.28, 2 * FF.hw, x, 0.95, 0, 0.008);
    for (const x of [-2.36, -4.3]) B(b, D, 0.06, 0.28, 2 * RF.hw, x, 0.96, 0, 0.008);
    BB(b, S, FF.x1 - 0.05, FF.x1, 0.62, FF.y1, -FF.hw - 0.02, FF.hw + 0.02);
    BB(b, D, RF.x0 - 0.08, RF.x0 + 0.02, 0.55, 0.95, -0.7, 0.7, 0.02);
    for (const s of [-1, 1]) { BB(b, S, FF.x0, FF.x0 + 0.08, 0.4, FF.y1, s * 0.22 - 0.03, s * 0.22 + 0.03); BB(b, S, RF.x1 - 0.08, RF.x1, 0.42, RF.y1, s * 0.24 - 0.03, s * 0.24 + 0.03); }
    for (const y of [HU, HL]) {
      for (const s of [-1, 1]) b.add(S, K.ext(K.shape(stad(FF.x0 + 0.08, 0.2, -1)), 0.04, 0.004), K.mat([0, y + s * 0.085, 0]).multiply(K.XZ));
      b.add(S, K.ext(K.shape(stad(RF.x1 - 0.08, 0.16, 1)), 0.1, 0.004), K.mat([0, y, 0]).multiply(K.XZ));
    }
    for (const s of [-1, 1]) { B(b, D, 0.12, 0.16, 0.08, 0.84, 0.95, s * 0.5); B(b, D, 0.12, 0.16, 0.08, -0.8, 0.95, s * 0.53); }
    const fen = [];
    for (let i = 0; i <= 16; i++) { const a = 0.3 + ((Math.PI - 0.6) * i) / 16; fen.push([(R0 + 0.1) * Math.cos(a), (R0 + 0.1) * Math.sin(a)]); }
    for (let i = 16; i >= 0; i--) { const a = 0.3 + ((Math.PI - 0.6) * i) / 16; fen.push([(R0 + 0.07) * Math.cos(a), (R0 + 0.07) * Math.sin(a)]); }
    const fg = K.ext(K.shape(fen), TW + 0.1, 0.004);
    for (const x of [AXF, AXR]) for (const s of [-1, 1]) {
      b.add(S, fg.clone().translate(x, R0, s * TZ));
      const hw = x > 0 ? FF.hw : RF.hw; B(b, D, 0.06, 0.24, 0.73 - hw, x, 1.2, (s * (hw + 0.73)) / 2, 0.008);
    }
    fg.dispose();
    for (const [x, hw] of [[4.2, FF.hw], [-4.25, RF.hw]]) for (const s of [-1, 1]) B(b, S, 0.22, 0.14, 0.91 - hw, x, 1.02, (s * (hw + 0.91)) / 2, 0.01);
    // сумны эргэх суурийн тавцан, өргөх цилиндрийн чих
    BB(b, MT.body, 3.32, 4.28, 1.08, 1.13, -0.5, 0.5, 0.01); B(b, D, 0.16, 0.12, 0.22, 4.35, 1.16, 0, 0.01);
    // насосны дэд рам, цилиндрийн эмээл, бункерийн тулгуур
    for (const s of [-1, 1]) BB(b, D, -4.6, -2.36, 1.12, 1.2, s * 0.42 - 0.05, s * 0.42 + 0.05, 0.008);
    for (const x of [-2.45, -3.0]) BB(b, D, x - 0.04, x + 0.04, 1.2, 1.32, -0.34, 0.34, 0.006);
    for (const x of [-3.5, -3.72]) for (const s of [-1, 1]) BB(b, D, x - 0.03, x + 0.03, 1.12, 1.22, s * 0.36 - 0.03, s * 0.36 + 0.03, 0.004);
    for (const s of [-1, 1]) BB(b, D, -4.62, -4.5, 0.62, 1.2, s * 0.4 - 0.04, s * 0.4 + 0.04, 0.006);
    // бетон шугамын тулгуур
    for (const x of [-1.2, -2.0]) BB(b, D, x - 0.025, x + 0.025, 1.93, CL.y - 0.07, CL.z - 0.025, CL.z + 0.025, 0.004);
    for (const x of [-3.1, -4.3]) BB(b, D, x - 0.025, x + 0.025, 1.2, CL.y - 0.07, CL.z - 0.025, CL.z + 0.025, 0.004);
    for (const x of [1.0, 2.62]) BB(b, D, x - 0.025, x + 0.025, 1.1, 1.71, -0.025, 0.025, 0.004);
    // хажуугийн тавиурууд (тос, мотор, хөргөгч, батарей, түлш)
    for (const s of [-1, 1]) BB(b, D, -3.35, -2.25, 1.34, 1.38, s * 0.62, s * 1.06, 0.006);
    for (const x of [-2.3, -3.3]) for (const s of [-1, 1]) BB(b, D, x - 0.03, x + 0.03, 1.12, 1.36, s * 0.66 - 0.03, s * 0.66 + 0.03, 0.004);
    BB(b, D, -3.95, -3.35, 1.2, 1.24, 0.62, 1.0, 0.006);
    for (const s of [-1, 1]) BB(b, D, -1.9, -0.6, 0.5, 0.54, s * 0.62, s * 1.0, 0.006);
    // кабелийн хүрдний гар (урд)
    for (const s of [-1, 1]) { beam(b, D, [FF.x1 - 0.02, 0.85, s * 0.45], [RL.x, RL.y, s * 0.45], 0.06, 0.12); CZ(b, D, 0.1, 0.07, RL.x, RL.y, s * 0.45, 20); }
    // урд рамын шат (баруун тал), бариул
    HOSE(b, MT.body, [[0.45, 1.15, 1.05], [0.45, 1.9, 1.05], [1.6, 1.9, 1.05], [1.6, 1.15, 1.05]], 0.018, 24);
  };
  // тэжээлийн дотоод кабель (суурь): залгуур → шүүгээ → мотор
  PC._pcab = (b) => {
    HOSE(b, MT.hv, [[4.3, 1.12, -0.62], [3.0, 0.95, -0.5], [0.5, 0.95, -0.48], [0, 0.85, -0.3], [-0.3, 0.9, 0.2], [-0.62, 1.18, 0.55], [-0.8, 1.13, 0.85]], 0.022, 48);
    HOSE(b, MT.hv, [[-1.5, 1.15, 0.85], [-1.9, 1.22, 0.85], [-2.15, 1.5, 0.85], [-2.3, 1.62, 0.85]], 0.02, 20);
  };

  /* ---- A: явах анги, тулгуур ---- */
  const W2 = TW / 2;
  const TP = [[RIM + 0.015, -W2 + 0.03], [RIM + 0.05, -W2 + 0.005], [R0 - 0.12, -W2 - 0.008], [R0 - 0.045, -W2 + 0.02], [R0 - 0.008, -W2 + 0.07], [R0 - 0.008, W2 - 0.07],
    [R0 - 0.045, W2 - 0.02], [R0 - 0.12, W2 + 0.008], [RIM + 0.05, W2 - 0.005], [RIM + 0.015, W2 - 0.03], [RIM + 0.015, -W2 + 0.03]];
  const RP = [[RIM - 0.035, -W2 + 0.01], [RIM + 0.03, -W2 + 0.01], [RIM + 0.03, -W2 + 0.03], [RIM, -W2 + 0.04], [RIM, W2 - 0.04], [RIM + 0.03, W2 - 0.03], [RIM + 0.03, W2 - 0.01],
    [RIM - 0.035, W2 - 0.01], [RIM - 0.035, -W2 + 0.01]];
  function wheel(b, x, s) {
    const z = s * TZ, at = (g) => g.rotateX(Math.PI / 2).translate(x, R0, z);
    b.add(MT.tire, at(K.lathe(TP, 48))); b.add(MT.rim, at(K.lathe(RP, 40)));
    const holes = [K.circ(0, 0, 0.09, 18)].concat([0, 1, 2, 3, 4, 5, 6, 7].map((i) => K.circ(0.2 * Math.cos((i * TAU) / 8), 0.2 * Math.sin((i * TAU) / 8), 0.03, 12)));
    b.add(MT.rim, K.ext(K.shape(K.circ(0, 0, RIM - 0.03, 36), holes), 0.025, 0.003).translate(x, R0, z));
    const N = hi ? 22 : 14;
    for (let i = 0; i < N; i++) {
      const a = (i * TAU) / N;
      b.add(MT.tire, K.box(0.07, 0.03, TW - 0.08).translate(0, R0 + 0.005, 0).rotateZ(a).translate(x, R0, z));
    }
  }
  PC.wheel1 = (b) => wheel(b, AXF, -1); PC.wheel2 = (b) => wheel(b, AXF, 1); PC.wheel3 = (b) => wheel(b, AXR, -1); PC.wheel4 = (b) => wheel(b, AXR, 1);
  function axle(b, x, rear) {
    const s0 = rear ? 1 : -1, C = MT.cast;
    b.add(C, K.lathe([[0.001, -0.3], [0.2, -0.29], [0.29, -0.17], [0.31, 0], [0.29, 0.17], [0.2, 0.29], [0.001, 0.3]], 28).rotateX(Math.PI / 2).translate(x, R0, 0));
    CX(b, C, 0.13, 0.3, x + s0 * 0.42, R0 + 0.03, 0, 18); CX(b, MT.dark, 0.15, 0.04, x + s0 * 0.58, R0 + 0.03, 0, 18);
    for (const s of [-1, 1]) {
      CZ(b, C, 0.12, 0.44, x, R0, s * 0.5, 18); CZ(b, MT.dark, 0.25, 0.06, x, R0, s * 0.68, 28); CZ(b, C, 0.22, 0.14, x, R0, s * 0.78, 28); CZ(b, MT.dark, 0.15, 0.06, x, R0, s * 0.88, 24);
      for (let i = 0; i < 10; i++) { const a = (i * TAU) / 10; CZ(b, MT.steel, 0.02, 0.05, x + 0.17 * Math.cos(a), R0 + 0.17 * Math.sin(a), s * (TZ + 0.035), 6); }
      if (!rear) B(b, MT.dark, 0.36, 0.12, 0.16, x, R0 + 0.17, s * 0.46, 0.01);
    }
    if (rear) { CX(b, MT.dark, 0.1, 0.5, x, R0 + 0.24, 0, 18); for (const d of [-1, 1]) B(b, MT.dark, 0.1, 0.16, 0.22, x + d * 0.3, R0 + 0.3, 0, 0.01); }
    CY(b, MT.steel, 0.025, 0.04, x, R0 - 0.31, 0, 8);
  }
  PC.axle_f = (b) => axle(b, AXF, false); PC.axle_r = (b) => axle(b, AXR, true);
  function pin(b, y) {
    CY(b, MT.steel, 0.045, 0.32, 0, y, 0, 18);
    for (const d of [-1, 1]) CY(b, MT.dark, 0.075, 0.025, 0, y + d * 0.155, 0, 20);
    for (let i = 0; i < 3; i++) { const a = (i * TAU) / 3 + 0.5; CY(b, MT.steel, 0.012, 0.03, 0.055 * Math.cos(a), y + 0.18, 0.055 * Math.sin(a), 6); }
    CY(b, MT.amber, 0.01, 0.03, 0, y + 0.185, 0, 6);
  }
  PC.pin_u = (b) => pin(b, HU); PC.pin_l = (b) => pin(b, HL);
  const steer = (b, s) => { hcyl(b, [-0.78, 0.95, s * 0.47], [0.82, 0.95, s * 0.47], 0.06, "y"); HOSE(b, MT.hyd, [[-0.62, 1.0, s * 0.47], [-0.52, 1.08, s * 0.4], [-0.42, 1.1, s * 0.3]], 0.012, 12); };
  PC.steer1 = (b) => steer(b, -1); PC.steer2 = (b) => steer(b, 1);
  function stab(b, x, s) {
    const z = s * 1.0;
    B(b, MT.body, 0.18, 0.78, 0.18, x, 0.8, z, 0.02); B(b, MT.dark, 0.22, 0.05, 0.22, x, 1.2, z, 0.01);
    CY(b, MT.chrome, 0.045, 0.38, x, 0.24, z, 16); CY(b, MT.steel, 0.06, 0.05, x, 0.08, z, 14);
    b.add(MT.dark, K.lathe([[0.17, 0], [0.17, 0.03], [0.12, 0.06], [0.05, 0.07], [0.001, 0.07]], 24).translate(x, 0, z));
    HOSE(b, MT.hyd, [[x, 1.12, z - s * 0.09], [x + 0.06, 1.2, z - s * 0.2], [x + 0.08, 1.12, z - s * 0.4]], 0.012, 12);
  }
  PC.stab1 = (b) => stab(b, 4.2, -1); PC.stab2 = (b) => stab(b, 4.2, 1); PC.stab3 = (b) => stab(b, -4.25, -1); PC.stab4 = (b) => stab(b, -4.25, 1);

  /* ---- B: хөдөлгүүр, гидростатик дамжуулга ---- */
  const HX0 = -2.32, HX1 = -0.55;
  PC.hood = (b) => {
    const S = MT.skin, xc = (HX0 + HX1) / 2, l = HX1 - HX0;
    B(b, S, l, 0.04, 1.32, xc, 1.91, 0, 0.015);
    for (const s of [-1, 1]) B(b, S, l, 0.78, 0.04, xc, 1.52, s * 0.64, 0.012);
    for (const x of [HX0, HX1]) B(b, S, 0.04, 0.78, 1.3, x, 1.52, 0, 0.012);
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) B(b, MT.dark, 0.5, 0.03, 0.02, -1.9, 1.32 + i * 0.07, s * 0.665, 0.004);
    for (let i = 0; i < 6; i++) B(b, MT.dark, 0.02, 0.03, 0.9, HX0 - 0.02, 1.25 + i * 0.09, 0, 0.004);
    for (const s of [-1, 1]) { TOR(b, MT.steel, 0.045, 0.012, "x", -0.8, 1.96, s * 0.5); TOR(b, MT.steel, 0.045, 0.012, "x", -2.05, 1.96, s * 0.5); }
  };
  PC.eng = (b) => {
    const E = MT.eng, x0 = -1.75, x1 = -0.8, xc = (x0 + x1) / 2, l = x1 - x0;
    B(b, MT.cast, l - 0.1, 0.14, 0.38, xc, 0.79, 0, 0.02); B(b, E, l, 0.44, 0.46, xc, 1.08, 0, 0.03); B(b, E, l - 0.04, 0.16, 0.48, xc, 1.38, 0, 0.02);
    B(b, MT.grey, l - 0.1, 0.09, 0.34, xc, 1.5, 0, 0.02);
    for (let i = 0; i < 4; i++) CY(b, MT.dark, 0.016, 0.04, x0 + 0.17 + i * 0.2, 1.56, 0, 8);
    B(b, E, l - 0.1, 0.12, 0.1, xc, 1.32, 0.29, 0.02);
    HOSE(b, MT.iron, [[-1.6, 1.3, -0.27], [-1.3, 1.31, -0.29], [-1.1, 1.38, -0.31]], 0.04, 20);
    b.add(E, K.lathe([[0.18, 0], [0.27, 0.02], [0.27, 0.13], [0.18, 0.15]], 32).rotateZ(Math.PI / 2).translate(x1 + 0.15, 1.02, 0));
    CX(b, MT.steel, 0.1, 0.05, x0 - 0.02, 0.98, 0, 24); CX(b, MT.steel, 0.085, 0.05, x0 - 0.02, 1.25, 0, 24);
    HOSE(b, MT.black, [[x0 - 0.02, 0.88, 0], [x0 - 0.02, 0.98, 0.105], [x0 - 0.02, 1.25, 0.09], [x0 - 0.02, 1.335, 0], [x0 - 0.02, 1.25, -0.09], [x0 - 0.02, 0.98, -0.105], [x0 - 0.02, 0.88, 0]], 0.01, 36);
    CY(b, MT.cabP, 0.05, 0.16, -1.0, 0.98, 0.29, 16); CX(b, MT.dark, 0.065, 0.24, -1.2, 0.86, -0.3, 16);
    for (const x of [x0 + 0.12, x1 - 0.1]) for (const s of [-1, 1]) { B(b, MT.black, 0.12, 0.08, 0.1, x, 0.86, s * 0.3, 0.01); B(b, MT.dark, 0.1, 0.04, 0.3, x, 0.88, s * 0.45, 0.006); }
  };
  PC.turbo = (b) => {
    const x = -1.05, y = 1.5, z = -0.34;
    TOR(b, MT.iron, 0.07, 0.04, "x", x - 0.08, y, z); CX(b, MT.iron, 0.065, 0.08, x - 0.08, y, z, 18);
    TOR(b, MT.alu, 0.075, 0.037, "x", x + 0.08, y, z); CX(b, MT.alu, 0.07, 0.08, x + 0.08, y, z, 18);
    CX(b, MT.cast, 0.045, 0.1, x, y, z, 14); CX(b, MT.alu, 0.045, 0.08, x + 0.16, y, z, 14);
  };
  PC.air = (b) => {
    const x = -1.12, y = 1.7, z = 0.3;
    CX(b, MT.dark, 0.11, 0.52, x, y, z, 28); for (const d of [-0.26, 0.26]) CX(b, MT.black, 0.116, 0.035, x + d, y, z, 28);
    CY(b, MT.dark, 0.045, 0.32, -0.75, 1.95, 0.18, 16); CY(b, MT.black, 0.075, 0.06, -0.75, 2.13, 0.18, 20);
    HOSE(b, MT.black, [[-0.86, 1.7, 0.3], [-0.78, 1.72, 0.22], [-0.75, 1.8, 0.18]], 0.04, 12);
    HOSE(b, MT.black, [[x - 0.26, y, z], [-1.45, 1.66, 0.12], [-1.2, 1.58, -0.2], [-0.97, 1.52, -0.32]], 0.04, 24);
  };
  PC.dpf = (b) => {
    CX(b, MT.steel, 0.13, 0.55, -1.43, 1.72, -0.33, 28); for (const d of [-0.275, 0.275]) CX(b, MT.iron, 0.135, 0.03, -1.43 + d, 1.72, -0.33, 28);
    HOSE(b, MT.iron, [[-1.13, 1.5, -0.34], [-1.1, 1.62, -0.34], [-1.16, 1.72, -0.33]], 0.04, 16);
    HOSE(b, MT.iron, [[-1.71, 1.72, -0.33], [-1.8, 1.76, -0.38], [-1.85, 1.9, -0.42], [-1.85, 2.16, -0.42]], 0.04, 20);
    CY(b, MT.dark, 0.046, 0.05, -1.85, 2.17, -0.42, 14);
  };
  PC.rad = (b) => {
    const x = -2.1;
    B(b, MT.rad, 0.08, 0.8, 1.02, x, 1.38, 0, 0.005); B(b, MT.dark, 0.12, 0.07, 1.1, x, 1.82, 0, 0.01); B(b, MT.dark, 0.12, 0.07, 1.1, x, 0.95, 0, 0.01);
    for (const s of [-1, 1]) B(b, MT.dark, 0.12, 0.94, 0.05, x, 1.38, s * 0.55, 0.01);
    const n = hi ? 14 : 7; for (let i = 0; i < n; i++) B(b, MT.dark, 0.012, 0.78, 0.012, x - 0.045, 1.38, -0.47 + (i * 0.94) / (n - 1), 0);
    b.add(MT.dark, K.lathe([[0.33, -0.05], [0.35, -0.05], [0.35, 0.05], [0.33, 0.05], [0.33, -0.05]], 40).rotateZ(Math.PI / 2).translate(-2.0, 1.27, 0));
    CY(b, MT.dark, 0.04, 0.06, x, 1.88, 0.38, 14);
    HOSE(b, MT.cool, [[x + 0.05, 1.75, 0.3], [-1.95, 1.62, 0.22], [-1.82, 1.46, 0.12]], 0.03, 16);
    HOSE(b, MT.cool, [[x + 0.05, 1.0, -0.3], [-1.95, 0.98, -0.22], [-1.8, 1.02, -0.14]], 0.03, 16);
  };
  PC.fan = (b) => {
    const x = -1.9, y = 1.27;
    CX(b, MT.dark, 0.06, 0.08, x, y, 0, 18); CX(b, MT.steel, 0.06, 0.04, x + 0.06, y, 0, 18);
    for (let i = 0; i < 7; i++) b.add(MT.black, K.box(0.012, 0.22, 0.08).rotateY(0.45).translate(0, 0.17, 0).rotateX((i * TAU) / 7).translate(x, y, 0));
  };
  PC.ftank = (b) => {
    BB(b, MT.dark, -1.86, -0.64, 0.56, 1.04, -0.98, -0.64, 0.03);
    CY(b, MT.dark, 0.045, 0.08, -0.9, 1.08, -0.85, 16); CY(b, MT.black, 0.06, 0.03, -0.9, 1.13, -0.85, 16); CY(b, MT.black, 0.035, 0.03, -1.4, 1.055, -0.75, 12);
    HOSE(b, MT.fuel, [[-1.5, 0.6, -0.64], [-1.4, 0.72, -0.45], [-1.2, 0.86, -0.33]], 0.012, 16);
    HOSE(b, MT.fuel, [[-1.6, 0.62, -0.64], [-1.5, 0.76, -0.42], [-1.3, 0.9, -0.31]], 0.01, 16);
  };
  PC.hpump = (b) => {
    CX(b, MT.grey, 0.1, 0.16, -0.6, 1.02, 0, 24); B(b, MT.dark, 0.06, 0.22, 0.22, -0.5, 1.02, 0, 0.01); CY(b, MT.dark, 0.03, 0.06, -0.58, 1.15, 0, 10);
    for (const s of [-1, 1]) HOSE(b, MT.hyd, [[-0.5, 1.06, s * 0.07], [-0.52, 0.85, s * 0.15], [-0.8, 0.62, s * 0.2], [-1.0, 0.56, s * 0.26]], 0.016, 20);
  };
  PC.tbox = (b) => {
    BB(b, MT.cast, -1.6, -0.95, 0.28, 0.66, -0.2, 0.2, 0.04); CX(b, MT.dark, 0.08, 0.06, -0.93, 0.4, 0, 20); CX(b, MT.dark, 0.08, 0.06, -1.62, 0.4, 0, 20);
    CY(b, MT.steel, 0.025, 0.04, -1.3, 0.27, 0, 8); B(b, MT.dark, 0.3, 0.06, 0.3, -1.28, 0.69, 0, 0.01);
    for (const s of [-1, 1]) B(b, MT.black, 0.12, 0.06, 0.22, -1.28, 0.72, s * 0.42, 0.01);
  };
  PC.hmotor = (b) => { CZ(b, MT.grey, 0.1, 0.22, -1.28, 0.5, 0.31, 22); CZ(b, MT.dark, 0.12, 0.04, -1.28, 0.5, 0.22, 22); B(b, MT.dark, 0.14, 0.12, 0.06, -1.28, 0.5, 0.44, 0.01);
    for (const s of [-1, 1]) HOSE(b, MT.hyd, [[-1.28 + s * 0.04, 0.58, 0.44], [-1.15 + s * 0.06, 0.6, 0.38], [-1.0, 0.56, s * 0.26]], 0.016, 14); };
  PC.park = (b) => { CX(b, MT.steel, 0.15, 0.025, -0.89, 0.4, 0, 32); B(b, MT.red, 0.1, 0.1, 0.14, -0.89, 0.53, 0, 0.015); HOSE(b, MT.hyd, [[-0.89, 0.58, 0.05], [-0.8, 0.66, 0.15], [-0.7, 0.7, 0.3]], 0.01, 10); };
  PC.shaft_f = (b) => {
    const P = [[-0.86, 0.4, 0], [0.0, 0.72, 0], [AXF - 0.6, R0 + 0.03, 0]];
    ROD(b, MT.steel, P[0], P[1], 0.04, 0.04, 14); ROD(b, MT.steel, P[1], P[2], 0.05, 0.05, 14); ROD(b, MT.steel, lerp3(P[1], P[2], 0.05), lerp3(P[1], P[2], 0.25), 0.06, 0.06, 14);
    for (const p of P) uj(b, p); B(b, MT.black, 0.12, 0.13, 0.17, 0.85, 0.7, 0, 0.02);
  };
  PC.shaft_r = (b) => { const a = [-1.66, 0.4, 0], c = [AXR + 0.6, R0 + 0.03, 0]; ROD(b, MT.steel, a, c, 0.045, 0.045, 14); uj(b, a); uj(b, c); };

  /* ---- C: бетон насос, гидравлик ---- */
  PC.hopper = (b) => {
    const { x0, x1, yb, yt, zt, zb } = HP, xc = (x0 + x1) / 2, l = x1 - x0, M = MT.body;
    const len = Math.hypot(zt - zb, yt - yb - 0.05), ph = Math.atan2(zt - zb, yt - yb - 0.05);
    for (const s of [-1, 1]) b.add(M, K.rbox(l, len, 0.025, 0.006).rotateX(s * ph).translate(xc, (yt + yb + 0.05) / 2, (s * (zt + zb)) / 2));
    const tr = K.shape([[-zb, yb], [zb, yb], [zt, yt], [-zt, yt]]);
    for (const x of [x0 + 0.0125, x1 - 0.0125]) b.add(M, K.ext(tr, 0.025, 0.003).rotateY(Math.PI / 2).translate(x, 0, 0));
    BB(b, M, x0, x1, yb - 0.02, yb + 0.03, -zb - 0.02, zb + 0.02, 0.006);
    BB(b, MT.dark, x0 - 0.02, x1 + 0.02, yt - 0.02, yt + 0.03, -zt - 0.04, -zt + 0.02, 0.006); BB(b, MT.dark, x0 - 0.02, x1 + 0.02, yt - 0.02, yt + 0.03, zt - 0.02, zt + 0.04, 0.006);
    BB(b, MT.dark, x0 - 0.03, x0 + 0.02, yt - 0.02, yt + 0.03, -zt, zt, 0.006); BB(b, MT.dark, x1 - 0.02, x1 + 0.03, yt - 0.02, yt + 0.03, -zt, zt, 0.006);
    B(b, MT.conc, l - 0.06, 0.02, 0.5, xc, yb + 0.12, 0, 0.004);
    BB(b, MT.dark, x0 + 0.03, x0 + 0.13, yb - 0.08, yb - 0.02, -0.06, 0.06, 0.006); CY(b, MT.steel, 0.03, 0.03, x0 + 0.08, yb - 0.1, 0, 10);
  };
  PC.grate = (b) => {
    const { x0, x1, yt, zt } = HP;
    for (let i = 0; i <= 12; i++) BB(b, MT.dark, x0 + 0.02, x1 - 0.02, yt + 0.03, yt + 0.05, -zt + 0.06 + i * ((2 * zt - 0.12) / 12) - 0.008, -zt + 0.06 + i * ((2 * zt - 0.12) / 12) + 0.008, 0.002);
    for (const x of [x0 + 0.2, x1 - 0.2]) BB(b, MT.dark, x - 0.01, x + 0.01, yt + 0.05, yt + 0.07, -zt + 0.02, zt - 0.02, 0.002);
    for (const s of [-1, 1]) TOR(b, MT.steel, 0.035, 0.008, "x", x0 + 0.08, yt + 0.09, s * 0.3);
  };
  PC.agit = (b) => {
    const x = -4.92, y = 1.07;
    CZ(b, MT.steel, 0.03, 0.66, x, y, 0, 12);
    for (let i = 0; i < 6; i++) { const z = -0.25 + i * 0.1, a = i * 1.05; b.add(MT.steel, K.box(0.03, 0.18, 0.05).translate(0, 0.06, 0).rotateZ(a).translate(x, y, z)); }
    CZ(b, MT.mot, 0.075, 0.16, x, y, 0.46, 20); B(b, MT.dark, 0.16, 0.16, 0.04, x, y, 0.37, 0.01);
    HOSE(b, MT.hyd, [[x + 0.03, y + 0.06, 0.52], [-4.7, 1.25, 0.62], [-4.3, 1.3, 0.52]], 0.012, 14);
  };
  PC.stube = (b) => {
    HOSE(b, MT.cpipe, [[-4.6, PY, PZ], [-4.74, 1.38, 0.17], [-4.96, 1.33, 0.07], [-5.22, 1.32, 0]], 0.075, 28);
    TOR(b, MT.chrome, 0.08, 0.015, "x", -4.6, PY, PZ);
    BB(b, MT.cast, HP.x1 - 0.035, HP.x1 - 0.015, PY - 0.13, PY + 0.13, -0.34, 0.34, 0.03);
    CX(b, MT.steel, 0.06, 0.14, -5.3, 1.32, 0, 18); B(b, MT.dark, 0.06, 0.32, 0.1, -5.36, 1.47, 0, 0.012); B(b, MT.dark, 0.06, 0.06, 0.54, -5.36, 1.62, 0, 0.01);
  };
  PC.scyl = (b) => {
    for (const s of [-1, 1]) { hcyl(b, [-5.36, 0.98, s * 0.24], [-5.36, 1.6, s * 0.24], 0.045, "x", MT.body, 0.6); HOSE(b, MT.hyd, [[-5.33, 1.0, s * 0.24], [-5.0, 0.86, s * 0.3], [-4.62, 0.9, s * 0.38]], 0.012, 14); }
    BB(b, MT.dark, -5.4, -5.32, 0.9, 0.96, -0.32, 0.32, 0.006);
  };
  PC.outlet = (b) => {
    HOSE(b, MT.cpipe, OUTL, 0.065, 40); coup(b, OUTL[1]); coup(b, OUTL[5]);
    BB(b, MT.dark, -5.42, -5.34, 1.2, 1.9, 0.12, 0.2, 0.006);
  };
  PC.line = (b) => {
    CX(b, MT.cpipe, 0.06, LINE[1][0] - LINE[0][0], (LINE[0][0] + LINE[1][0]) / 2, CL.y, CL.z, 20);
    for (const x of [-4.4, -2.6, -0.6]) coup(b, [x, CL.y, CL.z]);
    HOSE(b, MT.black, LINE.slice(1, 5), 0.066, 24);
    CX(b, MT.cpipe, 0.06, 2.7, 1.95, 1.78, 0, 20); coup(b, [0.62, 1.78, 0]); coup(b, [3.28, 1.78, 0]);
    HOSE(b, MT.cpipe, LINE.slice(5), 0.06, 12);
    for (const x of [-1.2, -2.0, -3.1, -4.3]) TOR(b, MT.steel, 0.07, 0.008, "x", x, CL.y, CL.z);
    for (const x of [1.0, 2.62]) TOR(b, MT.steel, 0.07, 0.008, "x", x, 1.78, 0);
  };
  PC.wbox = (b) => {
    const x0 = -3.8, x1 = -3.42, xc = (x0 + x1) / 2;
    BB(b, MT.body, x0, x1, 1.2, 1.24, -0.4, 0.4, 0.006);
    for (const s of [-1, 1]) BB(b, MT.body, x0, x1, 1.2, 1.62, s * 0.4 - 0.015, s * 0.4 + 0.015, 0.006);
    for (const x of [x0, x1]) BB(b, MT.body, x - 0.015, x + 0.015, 1.2, 1.62, -0.4, 0.4, 0.006);
    B(b, MT.water, x1 - x0 - 0.04, 0.01, 0.76, xc, 1.52, 0, 0.002);
    for (let i = 0; i < 5; i++) B(b, MT.dark, x1 - x0, 0.015, 0.015, xc, 1.63, -0.32 + i * 0.16, 0.002);
    CY(b, MT.dark, 0.025, 0.06, xc, 1.18, 0.3, 10);
  };
  const ccyl = (b, s) => {
    const z = s * PZ;
    CX(b, MT.steel, 0.1, 0.71, -4.175, PY, z, 28); for (const x of [-3.82, -4.53]) CX(b, MT.dark, 0.13, 0.03, x, PY, z, 28);
    for (let i = 0; i < 4; i++) { const a = (i * TAU) / 4 + Math.PI / 4; CX(b, MT.steel, 0.01, 0.72, -4.175, PY + 0.12 * Math.sin(a), z + 0.12 * Math.cos(a), 6); }
  };
  PC.ccyl1 = (b) => ccyl(b, -1); PC.ccyl2 = (b) => ccyl(b, 1);
  const dcyl = (b, s) => {
    const z = s * PZ;
    CX(b, MT.body, 0.075, 0.82, -2.83, PY, z, 22); for (const x of [-2.42, -3.24]) CX(b, MT.dark, 0.09, 0.05, x, PY, z, 22);
    CX(b, MT.chrome, 0.035, 0.22, -3.36, PY, z, 14);
    HOSE(b, MT.hyd, [[-2.5, PY + 0.07, z], [-2.55, 1.6, z * 1.6], [-2.8, 1.62, z * 2.6]], 0.016, 12);
  };
  PC.dcyl1 = (b) => dcyl(b, -1); PC.dcyl2 = (b) => dcyl(b, 1);
  PC.ppump = (b) => {
    CX(b, MT.grey, 0.1, 0.3, -3.1, 1.62, 0.85, 24); B(b, MT.dark, 0.06, 0.22, 0.22, -3.28, 1.62, 0.85, 0.012); CX(b, MT.dark, 0.12, 0.04, -2.96, 1.62, 0.85, 24);
    HOSE(b, MT.hyd, [[-3.3, 1.66, 0.82], [-3.5, 1.72, 0.5], [-3.6, 1.62, -0.2], [-3.6, 1.58, -0.55]], 0.02, 28);
  };
  PC.ctrl = (b) => {
    BB(b, MT.cast, -3.78, -3.44, 1.34, 1.54, -0.76, -0.5, 0.01);
    for (let i = 0; i < 4; i++) { CY(b, MT.black, 0.024, 0.07, -3.72 + i * 0.09, 1.58, -0.68, 10); B(b, MT.dark, 0.05, 0.08, 0.04, -3.72 + i * 0.09, 1.44, -0.79, 0.004); }
    for (const s of [-1, 1]) HOSE(b, MT.hyd, [[-3.5, 1.45, -0.5], [-3.2, 1.62, -0.35], [-2.8, 1.62, s * PZ * 2.6]], 0.016, 18);
  };
  PC.htank = (b) => {
    BB(b, MT.dark, -3.3, -2.3, 1.4, 1.95, -1.05, -0.65, 0.03); B(b, MT.lens, 0.12, 0.2, 0.012, -2.6, 1.62, -1.056, 0.004); B(b, MT.steel, 0.15, 0.23, 0.006, -2.6, 1.62, -1.052, 0.003);
    CY(b, MT.black, 0.05, 0.08, -2.5, 1.99, -0.85, 16); CY(b, MT.grey, 0.07, 0.16, -3.05, 2.03, -0.85, 18); CY(b, MT.dark, 0.085, 0.04, -3.05, 2.12, -0.85, 18);
    HOSE(b, MT.hyd, [[-2.4, 1.42, -0.7], [-2.5, 1.3, -0.3], [-2.8, 1.36, 0.3], [-2.98, 1.56, 0.7]], 0.026, 24);
  };
  PC.cooler = (b) => {
    B(b, MT.rad, 0.5, 0.55, 0.06, -3.65, 1.56, 0.94, 0.005);
    for (const y of [1.27, 1.85]) B(b, MT.dark, 0.56, 0.04, 0.09, -3.65, y, 0.94, 0.006);
    for (const x of [-3.92, -3.38]) B(b, MT.dark, 0.04, 0.62, 0.09, x, 1.56, 0.94, 0.006);
    TOR(b, MT.dark, 0.2, 0.018, "z", -3.65, 1.56, 0.86); CZ(b, MT.mot, 0.07, 0.1, -3.65, 1.56, 0.82, 18);
    for (let i = 0; i < 5; i++) b.add(MT.black, K.box(0.06, 0.15, 0.01).rotateX(0.4).translate(0, 0.1, 0).rotateZ((i * TAU) / 5).translate(-3.65, 1.56, 0.86));
    HOSE(b, MT.hyd, [[-3.85, 1.3, 0.9], [-3.9, 1.26, 0.6], [-3.75, 1.35, -0.5]], 0.018, 18);
  };

  /* ---- D: хурдасгагч, агаар, угаалга ---- */
  PC.acctank = (b) => {
    const x0 = 0.5, x1 = 1.55, z0 = 0.18, z1 = 1.0, y0 = 1.12, y1 = 2.05, xc = (x0 + x1) / 2, zc = (z0 + z1) / 2;
    BB(b, MT.dark, x0, x1, y0, y0 + 0.1, z0, z1, 0.01);
    BB(b, MT.tankW, x0 + 0.03, x1 - 0.03, y0 + 0.1, y1 - 0.03, z0 + 0.03, z1 - 0.03, 0.06);
    for (const x of [x0, xc, x1]) for (const z of [z0, z1]) CY(b, MT.steel, 0.012, y1 - y0 - 0.1, x, (y0 + 0.1 + y1) / 2, z, 8);
    for (const z of [z0, zc, z1]) for (const x of [x0, x1]) CY(b, MT.steel, 0.012, y1 - y0 - 0.1, x, (y0 + 0.1 + y1) / 2, z, 8);
    for (const y of [1.5, 1.8, y1]) { for (const z of [z0, z1]) CX(b, MT.steel, 0.012, x1 - x0, xc, y, z, 8); for (const x of [x0, x1]) CZ(b, MT.steel, 0.012, z1 - z0, x, y, zc, 8); }
    CY(b, MT.black, 0.08, 0.05, xc, y1 + 0.01, zc, 20); B(b, MT.black, 0.1, 0.12, 0.12, x1 + 0.02, 1.26, 0.62, 0.01); CX(b, MT.red, 0.04, 0.03, x1 + 0.08, 1.3, 0.62, 12);
    for (let i = 0; i < 4; i++) B(b, MT.dark, 0.06, 0.004, 0.01, x1 - 0.031, 1.35 + i * 0.15, 0.3, 0.001);
  };
  PC.dpump = (b) => {
    CZ(b, MT.mot, 0.14, 0.12, 1.8, 1.27, 0.56, 32); CZ(b, MT.lens, 0.12, 0.012, 1.8, 1.27, 0.625, 28); CZ(b, MT.grey, 0.07, 0.16, 1.8, 1.27, 0.42, 20);
    B(b, MT.dark, 0.32, 0.04, 0.3, 1.8, 1.13, 0.52, 0.006);
  };
  PC.fmeter = (b) => { CX(b, MT.steel, 0.04, 0.12, 2.06, 1.3, 0.53, 16); B(b, MT.dark, 0.08, 0.08, 0.06, 2.06, 1.38, 0.53, 0.008); B(b, MT.lens, 0.05, 0.04, 0.004, 2.06, 1.39, 0.561, 0.001); };
  PC.accl = (b) => {
    HOSE(b, MT.accm, [[1.61, 1.26, 0.62], [1.66, 1.27, 0.6], [1.7, 1.27, 0.56]], 0.016, 8);
    HOSE(b, MT.accm, [[1.92, 1.3, 0.53], [2.0, 1.3, 0.53]], 0.016, 4);
    HOSE(b, MT.accm, [[2.12, 1.3, 0.53], [2.18, 1.3, 0.66], [3.1, 1.3, 0.66], [3.4, 1.42, 0.5], [3.5, 1.45, 0.38]], 0.016, 30);
  };
  PC.comp = (b) => {
    BB(b, MT.cabP, 2.15, 3.05, 1.12, 1.62, -0.55, -0.08, 0.03);
    for (let i = 0; i < 7; i++) B(b, MT.dark, 0.6, 0.025, 0.012, 2.6, 1.22 + i * 0.05, -0.556, 0.003);
    CX(b, MT.mot, 0.12, 0.26, 3.18, 1.3, -0.32, 24); CY(b, MT.red, 0.07, 0.2, 2.4, 1.72, -0.32, 18); CY(b, MT.steel, 0.012, 0.05, 2.4, 1.84, -0.32, 8);
  };
  PC.recv = (b) => {
    CY(b, MT.red, 0.14, 0.5, 1.88, 1.4, -0.55, 28);
    b.add(MT.red, K.lathe([[0.14, 0], [0.12, 0.06], [0.07, 0.1], [0.001, 0.11]], 24).translate(1.88, 1.65, -0.55));
    CY(b, MT.alu, 0.015, 0.06, 1.88, 1.79, -0.55, 10); CZ(b, MT.lamp, 0.035, 0.02, 1.88, 1.55, -0.7, 16); BB(b, MT.dark, 1.72, 2.04, 1.1, 1.14, -0.71, -0.39, 0.006);
  };
  PC.airl = (b) => {
    HOSE(b, MT.air, [[2.15, 1.3, -0.3], [2.05, 1.3, -0.42], [1.98, 1.3, -0.5]], 0.018, 10);
    HOSE(b, MT.air, [[1.88, 1.78, -0.55], [1.95, 1.82, -0.45], [2.2, 1.7, -0.32], [3.2, 1.68, -0.32], [3.45, 1.5, -0.32]], 0.018, 28);
  };
  PC.wtank = (b) => {
    BB(b, MT.poly, 2.15, 3.1, 1.12, 1.62, 0.08, 0.58, 0.05); CY(b, MT.blue, 0.07, 0.05, 2.9, 1.645, 0.33, 18);
    B(b, MT.lens, 0.6, 0.04, 0.006, 2.6, 1.37, 0.584, 0.002);
  };
  PC.wpump = (b) => {
    CX(b, MT.mot, 0.08, 0.2, 1.8, 1.24, 0.08, 20); B(b, MT.red, 0.12, 0.14, 0.14, 1.96, 1.24, 0.08, 0.012); B(b, MT.dark, 0.36, 0.03, 0.22, 1.86, 1.125, 0.08, 0.004);
    HOSE(b, MT.cool, [[2.02, 1.18, 0.12], [2.1, 1.16, 0.2], [2.15, 1.2, 0.3]], 0.016, 8);
    HOSE(b, MT.cool, [[1.96, 1.32, 0.12], [2.1, 1.48, 0.4], [2.4, 1.66, 0.7], [2.55, 1.75, 0.82]], 0.016, 20);
  };
  PC.wreel = (b) => {
    const x = 2.65, y = 1.75, z = 0.85;
    for (const d of [-0.13, 0.13]) CZ(b, MT.body, 0.25, 0.02, x, y, z + d, 32);
    CZ(b, MT.dark, 0.1, 0.26, x, y, z, 20); for (let i = 0; i < 4; i++) TOR(b, MT.black, 0.15, 0.025, "z", x, y, z - 0.09 + i * 0.06);
    for (const d of [-0.15, 0.15]) BB(b, MT.dark, x - 0.03, x + 0.03, 1.1, y, z + d - 0.015, z + d + 0.015, 0.004);
    HOSE(b, MT.black, [[x + 0.15, y - 0.05, z], [x + 0.3, 1.4, z + 0.1], [x + 0.25, 1.36, z + 0.2]], 0.02, 10); CX(b, MT.steel, 0.02, 0.15, x + 0.2, 1.36, z + 0.22, 8);
  };

  /* ---- E: шүршигч сум, хошуу ---- */
  PC.slew = (b) => {
    CY(b, MT.cast, 0.42, 0.18, P1[0], 1.22, 0, 40); TOR(b, MT.dark, 0.43, 0.025, "y", P1[0], 1.17, 0);
    for (let i = 0; i < 16; i++) { const a = (i * TAU) / 16; CY(b, MT.steel, 0.015, 0.03, P1[0] + 0.37 * Math.cos(a), 1.32, 0.37 * Math.sin(a), 6); }
    CY(b, MT.mot, 0.07, 0.2, P1[0] + 0.3, 1.42, -0.32, 16);
    for (const s of [-1, 1]) BB(b, MT.body, P1[0] - 0.25, P1[0] + 0.25, 1.31, 1.78, s * 0.2 - 0.02, s * 0.2 + 0.02, 0.01);
    CZ(b, MT.steel, 0.05, 0.5, P1[0], P1[1], 0, 14);
  };
  PC.boom1 = (b) => {
    beam(b, MT.body, BP(-0.15), BP(L1), 0.32, 0.32, 0.02); beam(b, MT.black, BP(L1 - 0.03), BP(L1), 0.33, 0.33, 0.006);
    CZ(b, MT.dark, 0.13, 0.34, P1[0], P1[1], 0, 24);
    beam(b, MT.dark, BP(1.0, 0.12), BP(1.2, 0.12), 0.2, 0.12, 0.01); CZ(b, MT.steel, 0.035, 0.24, ...BP(1.1, 0.19).slice(0, 2), 0, 12);
    for (const t of [0.6, 1.5, 2.3]) B(b, MT.dark, 0.06, 0.06, 0.5, ...BP(t).slice(0, 2), 0, 0.006);
  };
  PC.lift = (b) => hcyl(b, [4.35, 1.18, 0], BP(1.1, 0.19), 0.085, "z");
  PC.boom2 = (b) => {
    beam(b, MT.body, BP(L1 - 0.7), BP(L1 + L2), 0.24, 0.24, 0.015);
    CZ(b, MT.dark, 0.1, 0.28, E2[0], E2[1], 0, 20); beam(b, MT.dark, BP(L1 + L2 - 0.75, 0.1), BP(L1 + L2 - 0.55, 0.1), 0.16, 0.1, 0.01);
    for (const s of [-1, 1]) B(b, MT.black, 0.12, 0.02, 0.2, ...BP(L1 - 0.1, s * 0.13).slice(0, 2), 0, 0.004);
  };
  PC.tele = (b) => hcyl(b, BP(0.3, -0.21), BP(L1 + L2 - 0.3, -0.17), 0.05, "z", MT.body, 0.5);
  PC.wrist = (b) => {
    ROD(b, MT.mot, BP(L1 + L2 - 0.02), BP(L1 + L2 + 0.22), 0.11, 0.11, 24);
    for (const t of [L1 + L2, L1 + L2 + 0.2]) ROD(b, MT.dark, BP(t), BP(t + 0.02), 0.125, 0.125, 24);
    for (const s of [-1, 1]) B(b, MT.dark, 0.16, 0.18, 0.03, WJ[0], WJ[1], s * 0.11, 0.008);
    CZ(b, MT.steel, 0.035, 0.28, WJ[0], WJ[1], 0, 12);
  };
  PC.tilt = (b) => hcyl(b, BP(L1 + L2 - 0.65, 0.16), add3(WJ, [0.06, -0.14, 0]), 0.04, "z", MT.body, 0.55);
  PC.head = (b) => {
    const q = Math.atan2(NZ[1], NZ[0]);
    b.add(MT.dark, K.rbox(0.2, 0.2, 0.18, 0.02).rotateZ(q).translate(WJ[0], WJ[1], 0));
    ROD(b, MT.grey, WJ, HJ, 0.07, 0.07, 20); ROD(b, MT.dark, add3(HJ, NZ, -0.04), HJ, 0.09, 0.09, 20);
    CZ(b, MT.mot, 0.06, 0.14, ...add3(WJ, NZ, 0.16).slice(0, 2), -0.12, 16);
    for (let i = 0; i < 6; i++) { const a = (i * TAU) / 6; const p = add3(HJ, NZ, -0.02); CZ(b, MT.steel, 0.008, 0.02, p[0] + 0.075 * Math.cos(a) * NZ[1], p[1] - 0.075 * Math.cos(a) * NZ[0], 0.075 * Math.sin(a), 6); }
  };
  PC.nozzle = (b) => {
    const a = add3(HJ, NZ, 0.02);
    ROD(b, MT.steel, a, add3(a, NZ, 0.12), 0.07, 0.07, 22); ROD(b, MT.alu, add3(a, NZ, 0.12), add3(a, NZ, 0.3), 0.05, 0.05, 20);
    ROD(b, MT.black, add3(a, NZ, 0.3), NT, 0.052, 0.036, 20); ROD(b, MT.amber, add3(a, NZ, 0.05), add3(a, NZ, 0.075), 0.078, 0.078, 20);
    const r = add3(a, NZ, 0.08); for (const s of [-1, 1]) CZ(b, MT.dark, 0.022, 0.06, r[0], r[1], s * 0.08, 10);
  };
  PC.bhose = (b) => {
    const side = (z, off) => [[3.58, 1.82, 0.32 * Math.sign(z)], BP(0.25, off).map((v, i) => (i === 2 ? z : v)), BP(1.4, off).map((v, i) => (i === 2 ? z : v)),
      BP(L1 + 0.2, off).map((v, i) => (i === 2 ? z * 0.85 : v)), BP(L1 + L2 - 0.1, off).map((v, i) => (i === 2 ? z * 0.85 : v))];
    const cp = side(0.24, -0.02); HOSE(b, MT.black, cp.concat([add3(BP(L1 + L2 + 0.25, -0.1), [0, 0, 0.12]), add3(HJ, NZ, -0.15), add3(HJ, [0, 0, 0.08], 1)]), 0.05, 64);
    const ac = side(0.2, 0.1); ac[0] = [3.5, 1.45, 0.38]; HOSE(b, MT.accm, ac.concat([add3(BP(L1 + L2 + 0.25, 0.05), [0, 0, 0.1]), add3(add3(HJ, NZ, 0.1), [0, 0, 0.08])]), 0.016, 64);
    const ar = side(-0.2, 0.05); ar[0] = [3.45, 1.5, -0.32]; HOSE(b, MT.air, ar.concat([add3(BP(L1 + L2 + 0.25, 0.05), [0, 0, -0.1]), add3(add3(HJ, NZ, 0.1), [0, 0, -0.08])]), 0.018, 64);
    for (const t of [0.9, 1.9, L1 + 0.6, L1 + 1.2]) { const p = BP(t); B(b, MT.dark, 0.06, 0.05, 0.56, p[0], p[1], 0, 0.006); }
  };

  /* ---- F: цахилгаан, кабин ---- */
  PC.cabin = (b) => {
    const { x0, x1, z0, z1, y0, y1 } = CAB, xc = (x0 + x1) / 2, zc = (z0 + z1) / 2, M = MT.body;
    for (const x of [x0, x1]) for (const z of [z0, z1]) BB(b, M, x - 0.035, x + 0.035, y0, y1, z - 0.035, z + 0.035, 0.01);
    BB(b, M, x0 - 0.06, x1 + 0.08, y1, y1 + 0.07, z0 - 0.06, z1 + 0.06, 0.02);
    for (let i = 0; i < 5; i++) BB(b, MT.dark, x0, x1 + 0.04, y1 + 0.07, y1 + 0.1, z0 + 0.05 + i * 0.19 - 0.015, z0 + 0.05 + i * 0.19 + 0.015, 0.004);
    BB(b, M, x0, x1, y0, y0 + 0.24, z0 - 0.02, z0 + 0.02, 0.006); BB(b, M, x0, x1, y0, y0 + 0.24, z1 - 0.02, z1 + 0.02, 0.006);
    BB(b, M, x0 - 0.02, x0 + 0.02, y0, y0 + 0.24, z0, z1, 0.006); BB(b, M, x1 - 0.02, x1 + 0.02, y0, y0 + 0.24, z0, z1, 0.006);
    for (const y of [y0 + 0.24, y1 - 0.04]) { BB(b, M, x0, x1, y - 0.02, y + 0.02, z0 - 0.025, z0 + 0.025, 0.004); BB(b, M, x0, x1, y - 0.02, y + 0.02, z1 - 0.025, z1 + 0.025, 0.004); }
    const gy0 = y0 + 0.26, gy1 = y1 - 0.06, gy = (gy0 + gy1) / 2, gh = gy1 - gy0;
    B(b, MT.lens, 0.012, gh, z1 - z0 - 0.07, x1, gy, zc, 0.002); B(b, MT.lens, 0.012, gh, z1 - z0 - 0.07, x0, gy, zc, 0.002);
    B(b, MT.lens, x1 - x0 - 0.07, gh, 0.012, xc, gy, z0, 0.002); B(b, MT.lens, x1 - x0 - 0.07, gh, 0.012, xc, gy, z1, 0.002);
    BB(b, MT.chrome, 1.02, 1.14, 1.78, 1.81, z0 - 0.04, z0 - 0.025, 0.004);
    B(b, MT.dark, 0.3, 0.32, 0.3, 0.85, 1.28, -0.6, 0.02); B(b, MT.black, 0.42, 0.1, 0.42, 0.85, 1.5, -0.6, 0.04); B(b, MT.black, 0.09, 0.5, 0.42, 0.66, 1.8, -0.6, 0.04);
    B(b, MT.dark, 0.18, 0.38, 0.55, 1.5, 1.32, -0.6, 0.02); for (const s of [-1, 1]) { CY(b, MT.black, 0.012, 0.1, 1.15, 1.62, -0.6 + s * 0.24, 8); B(b, MT.dark, 0.26, 0.07, 0.1, 1.12, 1.55, -0.6 + s * 0.24, 0.01); }
    B(b, MT.black, 0.03, 0.18, 0.26, 1.6, 1.72, -0.6, 0.01); CY(b, MT.red, 0.025, 0.025, 1.5, 1.52, -0.38, 12);
    for (const x of [0.92, 1.28]) BB(b, M, x - 0.02, x + 0.02, 0.35, 1.12, -1.13, -1.09, 0.005);
    for (const y of [0.42, 0.72, 0.98]) BB(b, MT.dark, 0.92, 1.28, y - 0.015, y + 0.015, -1.15, -1.07, 0.004);
  };
  PC.reel = (b) => {
    const { x, y, r, w } = RL;
    const holes = [0, 1, 2, 3, 4, 5].map((i) => K.circ(0.29 * Math.cos((i * TAU) / 6), 0.29 * Math.sin((i * TAU) / 6), 0.06, 14));
    const fl = K.ext(K.shape(K.circ(0, 0, r, 48), hi ? holes : []), 0.022, 0.004);
    for (const s of [-1, 1]) b.add(MT.body, fl.clone().translate(x, y, s * w));
    fl.dispose();
    CZ(b, MT.dark, 0.2, 2 * w, x, y, 0, 32); CZ(b, MT.hv, 0.33, 2 * w - 0.04, x, y, 0, 40);
    const n = Math.round((2 * w - 0.06) / 0.05); for (let i = 0; i <= n; i++) TOR(b, MT.hv, 0.335, 0.024, "z", x, y, -w + 0.03 + i * 0.05);
    CZ(b, MT.steel, 0.05, 2 * w + 0.22, x, y, 0, 16); CZ(b, MT.mot, 0.09, 0.15, x, y, w + 0.14, 24); CZ(b, MT.dark, 0.11, 0.12, x, y, -w - 0.12, 24);
  };
  PC.hvcab = (b) => {
    HOSE(b, MT.hv, [[RL.x, RL.y, -RL.w - 0.18], [4.6, 1.15, -0.6], [4.42, 1.22, -0.68]], 0.024, 14);
    HOSE(b, MT.hv, [[RL.x + 0.2, RL.y - 0.25, 0.1], [RL.x + 0.35, 0.5, 0.2], [RL.x + 0.3, 0.15, 0.5], [RL.x + 0.1, 0.035, 0.9], [RL.x - 0.8, 0.035, 1.55], [RL.x - 2.2, 0.035, 1.85]], 0.026, 40);
  };
  PC.plug = (b) => { B(b, MT.dark, 0.26, 0.3, 0.18, 4.3, 1.25, -0.7, 0.02); CX(b, MT.steel, 0.055, 0.08, 4.45, 1.25, -0.7, 18); B(b, MT.dark, 0.28, 0.04, 0.2, 4.3, 1.42, -0.7, 0.01); };
  PC.ecab = (b) => {
    BB(b, MT.cabP, -1.6, -0.62, 1.13, 1.95, 0.67, 1.04, 0.02); B(b, MT.dark, 0.008, 0.76, 0.006, -1.11, 1.54, 1.045, 0.002);
    for (const x of [-1.03, -1.19]) B(b, MT.chrome, 0.12, 0.03, 0.03, x, 1.54, 1.055, 0.006);
    B(b, MT.amber, 0.1, 0.09, 0.006, -0.8, 1.84, 1.044, 0.002); B(b, MT.cabP, 1.04, 0.03, 0.42, -1.11, 1.965, 0.855, 0.006);
    for (let i = 0; i < 8; i++) B(b, MT.alu, 0.008, 0.5, 0.1, -1.55 + i * 0.03, 1.5, 0.62, 0);
  };
  PC.emot = (b) => {
    const y = 1.62, z = 0.85;
    CX(b, MT.mot, 0.2, 0.6, -2.6, y, z, 32); for (let i = 0; i < (hi ? 9 : 5); i++) CX(b, MT.mot, 0.215, 0.015, -2.86 + i * (hi ? 0.065 : 0.13), y, z, 32);
    CX(b, MT.dark, 0.18, 0.08, -2.28, y, z, 28); B(b, MT.mot, 0.22, 0.12, 0.2, -2.55, y + 0.25, z, 0.02);
    for (const x of [-2.4, -2.8]) B(b, MT.dark, 0.08, 0.2, 0.4, x, 1.43, z, 0.01);
  };
  PC.bat = (b) => {
    BB(b, MT.dark, -1.22, -0.62, 0.54, 0.58, 0.64, 0.98, 0.004);
    for (const x of [-1.07, -0.77]) { B(b, MT.black, 0.28, 0.24, 0.3, x, 0.7, 0.81, 0.01); CY(b, MT.red, 0.018, 0.03, x - 0.09, 0.835, 0.72, 8); CY(b, MT.dark, 0.018, 0.03, x + 0.09, 0.835, 0.9, 8); }
    HOSE(b, MT.ecab, [[-0.98, 0.85, 0.9], [-0.92, 0.9, 0.81], [-0.86, 0.85, 0.72]], 0.01, 12);
  };
  PC.msw = (b) => { B(b, MT.dark, 0.1, 0.16, 0.08, -1.36, 0.9, 0.7, 0.01); CZ(b, MT.red, 0.025, 0.06, -1.36, 0.92, 0.77, 12); B(b, MT.red, 0.08, 0.02, 0.02, -1.36, 0.92, 0.8, 0.004); };
  PC.alt = (b) => {
    CX(b, MT.alu, 0.09, 0.18, -1.55, 1.2, 0.33, 24); for (const d of [-0.05, 0, 0.05]) CX(b, MT.alu, 0.095, 0.012, -1.55 + d, 1.2, 0.33, 24);
    CX(b, MT.steel, 0.045, 0.03, -1.66, 1.2, 0.33, 16);
  };
  PC.harn = (b) => {
    const E = MT.ecab;
    HOSE(b, E, [[-1.36, 0.92, 0.66], [-1.2, 1.0, 0.6], [-1.1, 1.12, 0.7]], 0.012, 12);
    HOSE(b, E, [[-0.7, 1.15, 0.8], [-0.3, 1.0, 0.45], [0.2, 0.98, 0.3], [0.45, 1.15, -0.2], [0.45, 1.6, -0.5]], 0.012, 28);
    HOSE(b, E, [[0.45, 1.15, -0.2], [2.0, 1.02, -0.5], [4.0, 1.05, -0.4], [4.4, 1.2, -0.3]], 0.01, 28);
    HOSE(b, E, [[-1.3, 1.12, 0.66], [-1.55, 1.25, 0.4], [-1.55, 1.2, 0.33]], 0.01, 10);
    HOSE(b, E, [[-1.6, 1.13, 0.7], [-2.5, 1.2, 0.62], [-4.0, 1.22, 0.62], [-4.62, 1.05, 0.62]], 0.01, 28);
  };
  PC.ecu = (b) => { B(b, MT.dark, 0.06, 0.24, 0.3, 0.44, 1.6, -0.55, 0.012); for (let i = 0; i < 3; i++) B(b, MT.black, 0.03, 0.05, 0.06, 0.4, 1.52 + i * 0.07, -0.65, 0.005); };
  PC.light_f = (b) => { for (const z of [CAB.z0 + 0.05, CAB.z1 - 0.05]) lamp(b, CAB.x1 + 0.1, CAB.y1 + 0.02, z); for (const t of [1.7, L1 - 0.2]) { const p = BP(t, -0.24); lamp(b, p[0], p[1], 0); } };
  PC.light_r = (b) => {
    for (const s of [-1, 1]) { lamp(b, -4.66, 1.0, s * 0.66, -1); B(b, MT.red, 0.02, 0.05, 0.08, -4.71, 0.85, s * 0.66, 0.004); }
    CY(b, MT.dark, 0.05, 0.04, -0.85, 1.95, -0.5, 14); CY(b, MT.amber, 0.045, 0.08, -0.85, 2.01, -0.5, 14);
  };
  PC.cam = (b) => {
    B(b, MT.dark, 0.09, 0.07, 0.1, CAB.x1 + 0.05, CAB.y1 + 0.12, -0.6, 0.012); CX(b, MT.lens, 0.025, 0.02, CAB.x1 + 0.1, CAB.y1 + 0.12, -0.6, 14);
    B(b, MT.dark, 0.09, 0.07, 0.1, -2.36, 2.0, 0, 0.012); CX(b, MT.lens, 0.025, 0.02, -2.41, 2.0, 0, 14);
  };
  PC.remote = (b) => {
    BB(b, MT.dark, 0.95, 1.3, 1.45, 1.5, -1.16, -1.07, 0.006);
    B(b, MT.tag, 0.32, 0.2, 0.12, 1.12, 1.6, -1.13, 0.03); B(b, MT.black, 0.26, 0.03, 0.08, 1.12, 1.715, -1.13, 0.01);
    for (const s of [-1, 1]) { CY(b, MT.black, 0.01, 0.07, 1.12 + s * 0.08, 1.76, -1.13, 8); b.add(MT.black, K.cyl(0.022, 0.02, 0.04, 10).translate(1.12 + s * 0.08, 1.81, -1.13)); }
    CY(b, MT.red, 0.02, 0.02, 1.12, 1.74, -1.1, 10);
  };
  return PC;
}

/* ======================= урсгалын зам (дэлхийн координат) ======================= */
const FLOWS = [
  { c: "#d4d0c8", pts: [[-4.9, 1.2, 0.1], [-4.6, PY, PZ], [-4.96, 1.33, 0.07], [-5.27, 1.32, 0]].concat(OUTL.slice(1), LINE.slice(1), [BP(0.25, -0.02).map((v, i) => (i === 2 ? 0.24 : v)),
    BP(L1 + L2 - 0.1, -0.02).map((v, i) => (i === 2 ? 0.2 : v)), add3(HJ, NZ, -0.15), NT]) },
  { c: "#c084fc", pts: [[1.0, 1.2, 0.6], [1.61, 1.26, 0.62], [1.8, 1.27, 0.56], [2.06, 1.3, 0.53], [2.18, 1.3, 0.66], [3.1, 1.3, 0.66], [3.5, 1.45, 0.38],
    BP(0.25, 0.1).map((v, i) => (i === 2 ? 0.2 : v)), BP(L1 + L2 - 0.1, 0.1).map((v, i) => (i === 2 ? 0.17 : v)), add3(HJ, NZ, 0.1)] },
  { c: "#7dd3fc", pts: [[2.6, 1.4, -0.3], [2.15, 1.3, -0.3], [1.98, 1.3, -0.5], [1.88, 1.78, -0.55], [2.2, 1.7, -0.32], [3.2, 1.68, -0.32], [3.45, 1.5, -0.32],
    BP(0.25, 0.05).map((v, i) => (i === 2 ? -0.2 : v)), BP(L1 + L2 - 0.1, 0.05).map((v, i) => (i === 2 ? -0.17 : v)), add3(HJ, NZ, 0.1)] },
  { c: "#fb923c", pts: [[-2.98, 1.56, 0.7], [-3.1, 1.62, 0.85], [-3.3, 1.66, 0.82], [-3.5, 1.72, 0.5], [-3.6, 1.6, -0.2], [-3.6, 1.45, -0.6], [-3.2, 1.62, -0.35], [-2.8, 1.62, -0.52],
    [-2.55, 1.6, -0.32], [-2.5, PY, -PZ]] },
  { c: "#fde047", pts: [[RL.x, RL.y, 0], [RL.x, RL.y, -0.55], [4.42, 1.22, -0.68], [4.3, 1.12, -0.62], [3.0, 0.95, -0.5], [0.5, 0.95, -0.48], [0, 0.85, -0.3], [-0.3, 0.9, 0.2],
    [-0.62, 1.18, 0.55], [-0.8, 1.13, 0.85], [-1.1, 1.5, 0.85], [-1.5, 1.15, 0.85], [-2.15, 1.5, 0.85], [-2.6, 1.62, 0.85]] },
];

/* ======================= эд анги, хэмжилт ======================= */
const num = (k, n, u, nom, ok, fix, tool, o = {}) => Object.assign({ k, n, u, nom, ok, tool, model: true }, fix ? { fix } : {}, o);
const go = (k, n, tool, o = {}) => Object.assign({ k, n, kind: "go", tool, model: true }, o);
const ndt = (k, n, tool, o = {}) => Object.assign({ k, n, kind: "ndt", tool, model: true }, o);
const W4 = ["wheel1", "wheel2", "wheel3", "wheel4"];

function partsA() {
  const wh = (k, n, ax, s) => ({ k, cls: "wheel", n, ru: "колесо в сборе (шина, обод)", dep: [ax], dir: [0, 0.1, s * 1.2],
    info: "Уурхайн хэвийн бус ачааллын шин ба обод (сургалтын утга). Бетоны ачаатай үед даралт, хээ, хажуугийн гэмтэл, боолтын чангалгыг шалгана.",
    tool: { s: "Дугуйн боолтны түлхүүр, дугуй өргөгч", b: "Момент түлхүүр, дугуй өргөгч" }, fit: "Боолтыг загалмай дарааллаар ≈550 Н·м-ээр (сургалтын) чангалж, 50 цагийн дараа дахин шалгана",
    checks: [num("tread", "Хээний гүн", "мм", 28, [10, null], null, "Хээ хэмжигч", { d: 0, repN: "Шин солих" }),
      num("p", "Хийн даралт", "бар", 6.5, [6.0, 7.0], [4.5, 8.0], "Манометр", { d: 1, fixN: "Даралтыг тохируулах" })] });
  const stb = (k, n, s, f) => ({ k, crit: true, n, ru: "гидроопора", dir: [f * 0.4, 0.15, s * 0.7],
    info: "Шүрших үед сум сунаж ачаалал өөрчлөгдөхөд машиныг тогтвортой барих гидравлик тулгуур: цилиндр, буцаах хавхлага, тулгуур тавагтай.",
    checks: [num("drift", "Ачаалалтай үеийн суулт (10 мин)", "мм", 1, [0, 3], [0, 8], "Индикатор", { on: "build", d: 0, fixN: "Буцаах хавхлага солих" })] });
  return [
    { k: "frame", fixed: true, crit: true, n: "Хугалагдах тээвэрлэгчийн рам", ru: "шарнирно-сочленённая рама",
      info: "Урд рамд кабин, хурдасгагчийн сав, компрессор, шүршигч сум; хойд рамд хөдөлгүүр, бетон насос, бункер суурилна. Хоёр рам нугасаар холбогдоно.",
      checks: [ndt("crack", "Нугасны чих, насосны дэд рамын ан цав (НК)", "Соронзон нунтгийн НК"),
        num("level", "Тулгуур дээрх хөндлөн налуу", "°", 0.5, [0, 1.5], [0, 3], "Электрон түвшин", { on: "build", d: 1, fixN: "Тулгуурыг тохируулах" })] },
    { k: "secure", op: true, n: "Дугуйд шаантаг тавьж, нугасны түгжээг суулгах", nb: "Нугасны түгжээ, шаантгийг авах",
      info: "Машиныг тэгш, бэхэлсэн дээвэртэй хэсэгт зогсоож, зогсоолын тоормос тавина. Жолооны цилиндрийг салгахаас өмнө нугасыг түгжих баараар бэхэлнэ.",
      dep: ["jack", "steer1", "steer2"], tool: "Нугасны түгжих баар, дугуйн шаантаг (4)" },
    { k: "jack", op: true, n: "Рамыг домкратаар өргөж, тулгуур стенд тавих", nb: "Стендийг авч, рамыг дугуйн дээр буулгах",
      info: "Дугуй, гүүрийг авахаас өмнө бункер ба насос хоосон эсэхийг шалгаад рамыг домкратаар өргөж, тулгуур стенд дээр тавина.",
      dep: W4, tool: { s: "Гидравлик домкрат, тулгуур стенд (8)", b: "Гидравлик домкрат" } },
    { k: "sdepress", op: true, n: "Жолоо, тулгуурын гидравлик даралтыг бууруулах", nb: "Даралтыг сэргээж, жолоо ба тулгуурыг туршиж шалгах",
      info: "Хөдөлгүүрийг унтрааж жолооны хүрдийг хоёр тийш, тулгуурын хөшүүргийг бүх байрлалд шилжүүлж даралтыг сав руу гаргана. " +
        "Манометр 0 заасны дараа л хоолойг сална.",
      dep: ["steer1", "steer2", "stab1", "stab2", "stab3", "stab4"], tool: "Даралт гаргах хавхлага, манометр",
      checks: [go("p0", "Манометр 0 бар заасан эсэх", "Манометр", { fix: true, fixN: "Дахин даралт гаргах" })] },
    wh("wheel1", "Дугуй (урд зүүн)", "axle_f", -1), wh("wheel2", "Дугуй (урд баруун)", "axle_f", 1),
    wh("wheel3", "Дугуй (хойд зүүн)", "axle_r", -1), wh("wheel4", "Дугуй (хойд баруун)", "axle_r", 1),
    { k: "axle_f", crit: true, n: "Урд гүүр (дифференциал, захын редуктор)", ru: "передний мост", dir: [0, -0.2, 0],
      info: "Рамд хатуу бэхлэгдсэн хөтлөх гүүр: дифференциал, хагас тэнхлэг, дугуйн планетар редуктор ба тосонд ажиллах дисктэй тоормостой.",
      tool: "Гүүрийн тэрэг, домкрат", checks: [num("disc", "Тоормосны дискний багцын зузаан", "мм", 48, [45.5, null], null, "Шугам, щуп", { d: 1, repN: "Дискний багц солих" }),
        go("oil", "Тосны түвшин, соронзон бөглөөний металл", "Нүдэн үзлэг", { fix: true, fixN: "Тос солих" })] },
    { k: "axle_r", crit: true, n: "Хойд гүүр (савлах тулгууртай)", ru: "задний мост с качающейся опорой", dir: [0, -0.2, 0],
      info: "Насос, бункерийн жинг даах хойд гүүр төв тэнхлэгээ тойрон савлаж, дөрвөн дугуй газартай шүргэлцэнэ. Савлах холхивч, тоормос, тосыг шалгана.",
      tool: "Гүүрийн тэрэг, домкрат", checks: [num("osc", "Савлах холхивчийн радиаль люфт", "мм", 0.4, [0, 1.0], [0, 2.0], "Индикатор, хөшүүрэг", { d: 1, fixN: "Втулк солих" }),
        num("disc", "Тоормосны дискний багцын зузаан", "мм", 48, [45.5, null], null, "Шугам, щуп", { d: 1, repN: "Дискний багц солих" })] },
    { k: "pin_u", crit: true, n: "Нугасны дээд тэнхлэг", ru: "верхний шкворень шарнира", dir: [0, 0.9, 0],
      info: "Урд рамын чих ба хойд рамын хэлийг холбох босоо тэнхлэг; сферик холхивч ба тосолгооны хошуутай. Тэнхлэгийн элэгдлийг хэмжинэ.",
      tool: { s: "Тэнхлэг шахагч, кран", b: "Тэнхлэг шахагч, тос" }, fit: "Тагны боолтыг ≈280 Н·м (сургалтын), тосолгооны хошуугаар тос шахна",
      checks: [num("d", "Тэнхлэгийн диаметр (элэгдэл)", "мм", 90, [89.6, 90.0], null, "Микрометр", { d: 2, repN: "Тэнхлэг солих" })] },
    { k: "pin_l", crit: true, n: "Нугасны доод тэнхлэг", ru: "нижний шкворень шарнира", dir: [0, -0.15, 0.9],
      info: "Доод нугасны босоо тэнхлэг: дээд тэнхлэгтэй нэг тэнхлэгт байрлана. Урд кардан гол ба бетоны уян шланг нугасыг дагаж нугарна.",
      tool: { s: "Тэнхлэг шахагч, кран", b: "Тэнхлэг шахагч, тос" },
      checks: [num("d", "Тэнхлэгийн диаметр (элэгдэл)", "мм", 90, [89.6, 90.0], null, "Микрометр", { d: 2, repN: "Тэнхлэг солих" })] },
    { k: "steer1", cls: "steer", crit: true, n: "Жолооны цилиндр (зүүн)", ru: "гидроцилиндр рулевого управления", dep: ["pin_u", "pin_l"], dir: [0, 0.35, -0.7],
      info: "Давхар үйлдэлтэй цилиндр урд, хойд рамыг нугасаар хугалж машиныг эргүүлнэ. Шток, нүдний холхивч, гоожилтыг шалгана.",
      checks: [go("rod", "Штокийн гадаргуу, битүүмжлэл", "Нүдэн үзлэг", { fix: true, fixN: "Битүүмжлэгч солих" }),
        num("eye", "Нүдний сферик холхивчийн люфт", "мм", 0.2, [0, 0.6], [0, 1.2], "Индикатор", { d: 1, fixN: "Холхивч солих" })] },
    { k: "steer2", cls: "steer", crit: true, n: "Жолооны цилиндр (баруун)", ru: "гидроцилиндр рулевого управления", dep: ["pin_u", "pin_l"], dir: [0, 0.35, 0.7],
      info: "Баруун талын жолооны цилиндр: зүүн талынхтай ижил, сольж болно.",
      checks: [go("rod", "Штокийн гадаргуу, битүүмжлэл", "Нүдэн үзлэг", { fix: true, fixN: "Битүүмжлэгч солих" }),
        num("eye", "Нүдний сферик холхивчийн люфт", "мм", 0.2, [0, 0.6], [0, 1.2], "Индикатор", { d: 1, fixN: "Холхивч солих" })] },
    stb("stab1", "Урд тулгуур (зүүн)", -1, 1), stb("stab2", "Урд тулгуур (баруун)", 1, 1), stb("stab3", "Хойд тулгуур (зүүн)", -1, -1), stb("stab4", "Хойд тулгуур (баруун)", 1, -1),
  ];
}
function partsB() {
  return [
    { k: "bay", fixed: true, n: "Хөдөлгүүрийн тасалгаа (хойд рам)", ru: "моторный отсек",
      info: "Нугасны ард байрлах дизель, хөргөлт, гидростатик насосны тасалгаа; араас нь бетон насос эхэлнэ.",
      checks: [go("mount", "Хөдөлгүүрийн тулгуур дэр (резин)", "Нүдэн үзлэг", { fix: true, fixN: "Дэр солих" }),
        num("opress", "Тосны даралт (сул эргэлт, халсан)", "бар", 2.2, [1.5, 4.5], null, "Манометр", { on: "build", d: 1, repN: "Хөдөлгүүрийг оношлох" })] },
    { k: "drain", op: true, n: "Тос, хөргөх шингэн юүлэх", nb: "Тос, хөргөх шингэн дүүргэж, гоожилт шалгах",
      info: "Хөдөлгүүрийг хөргөсний дараа тос, хөргөх шингэнийг тавиур саванд юүлнэ; хаягдлыг тусгай саванд хадгална.",
      dep: ["eng", "rad"], tool: "Юүлэх тавиур сав, хоолой",
      checks: [go("lvl", "Тос, шингэний түвшин, гоожилт", "Хэмжих саваа, нүдэн үзлэг", { fix: true, on: "build", fixN: "Холболтыг чангалах" })] },
    { k: "fuel", op: true, n: "Түлшний хаалтыг хааж, даралтыг гаргах", nb: "Түлшний хаалтыг нээж, агаарыг гаргах",
      info: "Түлшний савны хаалтыг хааж, шүүлтүүрийн бөглөөгөөр шугамын даралтыг гаргана; угсарсны дараа системийн агаарыг гаргана.",
      dep: ["ftank", "eng"], tool: "Гар багаж, түлшний тавиур" },
    { k: "hood", n: "Хөдөлгүүрийн бүрээс", ru: "капот", dep: ["eng", "air", "dpf", "rad", "fan"], dir: [0, 1.4, -0.3], tool: "Кран, дүүжлүүр",
      info: "Хөдөлгүүрийг бетоны цацрал, ус, тоосноос хамгаалах бүрээс; хажуу ба хойд талдаа агаарын сараалжтай. Дээгүүр нь бетон шугам өнгөрнө.",
      checks: [go("latch", "Түгжээ, нугас, сараалж", "Нүдэн үзлэг", { fix: true, fixN: "Засварлах" })] },
    { k: "eng", n: "Дизель хөдөлгүүр (4 цилиндр, ≈90 кВт)", ru: "дизельный двигатель", dir: [0, 0.5, -1.3], tool: "Кран, хөдөлгүүрийн дүүжлүүр",
      info: "Турбо-цэнэглэгчтэй дизель (сургалтын утга): гидростатик насосыг эргүүлж машиныг хөдөлгөнө. Шүрших үед бетон насосыг цахилгаан мотор хөдөлгөнө.",
      checks: [num("comp", "Цилиндрийн шахалт (хамгийн бага)", "бар", 28, [24, null], [20, null], "Компрессометр", { d: 0, fixN: "Хавхлага тохируулах" }),
        num("blow", "Картерийн хийн нэвчилт", "л/мин", 50, [0, 100], [0, 170], "Урсгал хэмжигч", { d: 0, fixN: "Поршений цагираг солих" })] },
    { k: "turbo", of: "eng", n: "Турбо-цэнэглэгч", ru: "турбокомпрессор", dir: [0, 0.35, -0.4],
      info: "Яндангийн хийн энергээр компрессор эргүүлж агаар шахна. Босоо амны люфт, тос гоожилтыг шалгана.",
      checks: [num("play", "Босоо амны радиаль люфт", "мм", 0.3, [0, 0.6], null, "Индикатор", { d: 2, repN: "Турбо солих" })] },
    { k: "air", n: "Агаар шүүгч ба урьдчилсан цэвэрлэгч", ru: "воздушный фильтр", dep: ["eng"], dir: [0, 0.8, 0.6],
      info: "Бүрээсээс дээш гарсан циклон цэвэрлэгч ба хоёр элементтэй шүүгч: цементийн тоос, чийгээс хөдөлгүүрийг хамгаална.",
      checks: [num("dp", "Шүүгчийн эсэргүүцэл", "кПа", 3.0, [0, 5.0], [0, 7.5], "Вакуумметр", { d: 1, fixN: "Элемент солих" })] },
    { k: "dpf", n: "Яндангийн цэвэршүүлэгч (DPF)", ru: "сажевый фильтр", dep: ["eng"], dir: [0, 0.8, -0.6],
      info: "Тоосонцор шүүгч ба катализатор: далд уурхайн агаарт тортог, хорт хийг бууруулна. Эсрэг даралтаар бохирдлыг үнэлнэ.",
      checks: [num("bp", "Яндангийн эсрэг даралт", "кПа", 8, [0, 15], [0, 25], "Манометр", { d: 0, fixN: "Нөхөн сэргээх" })] },
    { k: "rad", n: "Радиатор ба сэнсний бүрхүүл", ru: "радиатор", dir: [-0.5, 0.6, 0.9],
      info: "Хөдөлгүүрийн арын радиатор: агаар хажуугийн сараалжаар орж, арын сараалжаар гарна. Хавтангийн бохирдол, хөлдөх цэгийг шалгана.",
      checks: [num("frz", "Хөргөх шингэний хөлдөх цэг", "°C", -40, [null, -35], [null, -25], "Рефрактометр", { d: 0, fixN: "Антифриз нэмэх" }),
        go("fin", "Хавтангийн бохирдол (цементийн тоос)", "Нүдэн үзлэг", { fix: true, fixN: "Угааж цэвэрлэх" })] },
    { k: "fan", n: "Хөргөлтийн сэнс", ru: "вентилятор", dep: ["eng"], dir: [0, 0.4, 0.8],
      info: "Хөдөлгүүрээс ремениар хөтлөгдөх сэнс. Далбааны ан цав, ремений татлагыг шалгана.",
      checks: [num("belt", "Ремений хотойлт (100 Н)", "мм", 12, [8, 16], [5, 22], "Татлага хэмжигч", { d: 0, fixN: "Татлагыг тохируулах" })] },
    { k: "ftank", n: "Түлшний сав (≈120 л)", ru: "топливный бак", dir: [0, 0, -0.9],
      info: "Хойд рамын зүүн талын ган сав: түвшин мэдрэгч, амьсгалуур, тунадас гаргах бөглөөтэй (сургалтын утга).",
      checks: [go("leak", "Гоожилт, бэхэлгээ, усны тунадас", "Нүдэн үзлэг", { fix: true, fixN: "Тунадас гаргаж битүүмжлэх" })] },
    { k: "hpump", n: "Гидростатик хөтлөгч насос", ru: "гидростатический насос хода", dep: ["eng"], dir: [0.6, 0.4, 0],
      info: "Хөдөлгүүрийн нисэх дугуйнд залгасан хувьсах эзэлхүүнтэй насос: тосны урсгалаар хурд, чиглэлийг шатлалгүй өөрчилнө (хурдны хайрцаггүй).",
      checks: [num("cp", "Цэнэглэх даралт", "бар", 24, [20, 28], [16, 32], "Манометр", { on: "build", d: 0, fixN: "Цэнэглэх хавхлага тохируулах" })] },
    { k: "tbox", n: "Хуваарилах хайрцаг (drop box)", ru: "раздаточная коробка", dir: [0, -0.5, 0.3], tool: "Кран, тэрэг",
      info: "Гидромоторын эргэлтийг бууруулж урд, хойд кардан гол руу хуваарилна. Тосны түвшин, амьсгалуур, холхивчийн шуугианыг шалгана.",
      checks: [go("oil", "Тосны түвшин, металлын хольц", "Соронзон бөглөө", { fix: true, fixN: "Тос солих" })] },
    { k: "hmotor", n: "Явах гидромотор", ru: "гидромотор хода", dep: ["tbox"], dir: [0, -0.2, 0.8],
      info: "Насосны урсгалыг эргэлт болгох поршент гидромотор. Дотоод гоожилтыг дренажийн урсгалаар үнэлнэ.",
      checks: [num("leak", "Дренажийн урсгал (ачаалалтай)", "л/мин", 1.5, [0, 3], [0, 5], "Урсгал хэмжигч", { on: "build", d: 1, fixN: "Битүүмжлэл солих" })] },
    { k: "park", crit: true, n: "Зогсоолын тоормос (пүршээр тавигдах)", ru: "стояночный тормоз", dep: ["tbox"], dir: [0.4, -0.2, 0.6],
      info: "Хуваарилах хайрцгийн гаралтын диск дээрх пүршээр тавигдаж, гидравликаар суллагддаг тоормос. Наклад, барих чадварыг шалгана.",
      checks: [num("pad", "Накладын зузаан", "мм", 10, [4, null], null, "Штангенциркуль", { d: 1, repN: "Наклад солих" }),
        go("hold", "Барих туршилт (налуу дээр)", "Туршилт", { on: "build", fix: true, fixN: "Тохируулах" })] },
    { k: "shaft_f", n: "Урд кардан гол", ru: "передний карданный вал", dep: ["tbox"], dir: [0, -0.12, 1.2],
      info: "Хуваарилах хайрцгаас нугасны дундуур урд гүүрт эргэлт дамжуулах кардан; завсрын холхивчтой.",
      checks: [num("uj", "Хэрээсийн люфт", "мм", 0.05, [0, 0.15], null, "Индикатор", { d: 2, repN: "Хэрээс солих" })] },
    { k: "shaft_r", n: "Хойд кардан гол", ru: "задний карданный вал", dep: ["tbox"], dir: [0, -0.1, 1.0],
      info: "Хуваарилах хайрцгаас хойд гүүрт эргэлт дамжуулах богино кардан.",
      checks: [num("uj", "Хэрээсийн люфт", "мм", 0.05, [0, 0.15], null, "Индикатор", { d: 2, repN: "Хэрээс солих" })] },
  ];
}
function partsC() {
  return [
    { k: "pbase", fixed: true, n: "Насосны дэд рам ба шугамын тулгуур", ru: "подрамник бетононасоса",
      info: "Хойд рам дээрх насосны дэд рам, цилиндрийн эмээл, бункерийн тулгуур ба бетон шугамын тавиурууд.",
      checks: [num("t", "Насосны гидравлик тосны температур", "°C", 55, [35, 70], [30, 80], "Термометр", { on: "build", d: 0, fixN: "Хөргөгчийг цэвэрлэх" })] },
    { k: "cline", op: true, n: "Бетон шугамын даралтыг гаргаж, цэвэрлэх бөмбөг явуулах", nb: "Шугамын холбоосыг шалгаж, усаар туршиж шахах",
      info: "Насосыг урвуу (сорох) горимд богино ажиллуулж даралтыг гаргана; хошууны төгсгөлд хамгаалалт тавьж, усаар хөөгдөх цэвэрлэх бөмбөг явуулна. Даралттай хавчаар онгойлгохыг хориглоно.",
      dep: ["line", "outlet", "stube", "eloto"], tool: "Цэвэрлэх бөмбөг, бөмбөг барих сав, манометр",
      checks: [go("p0", "Шугамын манометр 0 бар", "Манометр", { fix: true, fixN: "Дахин даралт гаргах" })] },
    { k: "eloto", op: true, n: "Насосны моторын 1000 В тэжээлийг таслаж LOTO түгжих", nb: "LOTO-г авч, насосыг хоосон ажиллуулж шалгах",
      info: "Шугамыг цэвэрлэсний дараа насосны моторын таслуурыг шүүгээнд таслан цоож, шошго зүүж, хүчдэл байхгүйг шалгана. " +
        "Бункерт гар оруулах, даралт бууруулахаас өмнө заавал.",
      dep: ["hdepress", "hwash", "ppump"], tool: { s: "Цоож, шошго, хүчдэл заагч (1000 В)", b: "Хүчдэл заагч" },
      checks: [go("u0", "Моторын клемм дээр хүчдэл байхгүй", "Хүчдэл заагч 1000 В", { fix: true, fixN: "Дахин таслаж шалгах" })] },
    { k: "hwash", op: true, n: "Бункерийг хоослож, угаах", nb: "Бункерийг шалгаж, сараалжийг түгжих",
      info: "Бетоны үлдэгдлийг бункерээс гаргаж, өндөр даралтын усаар S хоолой, хутгагч, бункерийг угаана. Хатсан бетон элэгдлийг хурдасгана.",
      dep: ["hopper", "grate", "agit", "stube"], tool: "Угаах буу, юүлэх тавиур" },
    { k: "hdepress", op: true, n: "Насосны гидравлик даралтыг бууруулах", nb: "Гидравликийг дүүргэж, агаарыг гаргах",
      info: "Мотор-насосыг унтрааж, удирдлагын хавхлагаар хөтлөгч болон S хоолойн цилиндрийн даралтыг сав руу гаргана. Манометр 0 заасны дараа л салгана.",
      dep: ["ctrl", "ppump", "dcyl1", "dcyl2", "scyl", "agit", "hdrain"], tool: "Даралт гаргах хавхлага, манометр",
      checks: [go("p0", "Манометр 0 бар заасан эсэх", "Манометр", { fix: true, fixN: "Дахин даралт гаргах" })] },
    { k: "hdrain", op: true, n: "Гидравлик тосыг юүлэх", nb: "Шүүлттэй насосоор тос дүүргэж, түвшинг шалгах",
      info: "Даралт бууруулсны дараа савны бөглөөг онгойлгож тосыг цэвэр тавиур саванд юүлнэ; тостой савыг салгахыг хориглоно. " +
        "Шинэ тосыг 10 мкм шүүлттэй насосоор дүүргэнэ.",
      dep: ["htank", "cooler"], tool: "Юүлэх тавиур, шүүлттэй дүүргэх насос" },
    { k: "hopper", n: "Бетон хүлээн авах бункер (≈0.25 м³)", ru: "приёмный бункер", dir: [-1.0, 0.6, 0], tool: "Кран, дүүжлүүр",
      info: "Тээврийн холигчоос бетон хүлээн авах бункер: S хоолой, хутгагч дотор нь байрлана. Ханын элэгдэл, гагнаасыг шалгана.",
      checks: [num("wall", "Ханын зузаан (элэгдэл)", "мм", 8, [5, null], null, "Хэт авиан зузаан хэмжигч", { d: 1, repN: "Бункер солих" })] },
    { k: "grate", n: "Бункерийн хамгаалах сараалж", ru: "защитная решётка бункера", dep: ["hopper"], dir: [0, 1.0, 0],
      info: "Том чулуу орохоос сэргийлж, гар хутгагчид хүрэхээс хамгаална. Сараалжийг онгойлгоход насос автоматаар зогсдог мэдрэгчтэй.",
      checks: [go("sw", "Сараалжийн хамгаалалтын мэдрэгч", "Туршилт", { on: "build", fix: true, fixN: "Мэдрэгч солих" })] },
    { k: "agit", n: "Хутгагч ба гидромотор", ru: "мешалка бункера", dep: ["hopper"], dir: [0, 0.3, 1.0],
      info: "Бункер дэх бетоныг хутгаж, ялгарахаас сэргийлж S хоолой руу түлхэнэ. Далбааны элэгдэл, холхивчийн битүүмжлэлийг шалгана.",
      checks: [go("seal", "Хутгагчийн холхивчийн битүүмжлэл", "Нүдэн үзлэг", { fix: true, fixN: "Битүүмжлэгч солих" })] },
    { k: "stube", crit: true, n: "S хоолой ба элэгдлийн хавтан", ru: "S-образная поворотная труба и очковая плита", dep: ["hopper"], dir: [-0.8, 0.9, 0.3], tool: "Кран, тусгай түлхүүр",
      info: "Ээлжлэн цилиндр бүрийн аманд шилжиж бетоныг шугам руу шахах S хэлбэрийн хоолой; элэгдлийн цагираг, «нүдний шил» хавтантай. Завсар их бол даралт алдана.",
      checks: [num("gap", "Элэгдлийн цагираг–хавтангийн завсар", "мм", 0.5, [0, 1.5], [0, 3], "Щуп", { d: 1, fixN: "Завсрыг тохируулах" }),
        num("wear", "S хоолойн ханын зузаан", "мм", 10, [6, null], null, "Хэт авиан зузаан хэмжигч", { d: 1, repN: "S хоолой солих" })] },
    { k: "scyl", n: "S хоолой шилжүүлэх цилиндрүүд", ru: "цилиндры перекидки S-трубы", dep: ["stube"], dir: [-0.9, -0.3, 0],
      info: "Хоёр плунжер цилиндр S хоолойг хөшүүргээр ээлжлэн эргүүлнэ; аккумулятороос хурдан шилжинэ. Шток, битүүмжлэлийг шалгана.",
      checks: [go("leak", "Шток, битүүмжлэлийн гоожилт", "Нүдэн үзлэг", { fix: true, fixN: "Битүүмжлэгч солих" })] },
    { k: "outlet", n: "Гаралтын тохой ба хавчаар", ru: "выходной патрубок", dep: ["stube"], dir: [-1.0, 0.4, 0.4],
      info: "S хоолойноос бетон шугам руу гарах хатуу тохой; хурдан хавчаартай. Бетон хамгийн их үрэх хэсэг тул зузааныг хэмжинэ.",
      checks: [num("wear", "Тохойн ханын зузаан", "мм", 7, [4.5, null], null, "Хэт авиан зузаан хэмжигч", { d: 1, repN: "Тохой солих" })] },
    { k: "line", crit: true, n: "Бетон шугам (ган хоолой ба уян шланг)", ru: "бетоновод", dep: ["outlet"], dir: [0, 0.8, 0.9],
      info: "Насосноос нугасаар дамжин сумны суурь хүртэлх Ø 100 мм (сургалтын) ган хоолой ба уян шланг; хурдан хавчаартай. Хавчаарын битүүмжлэл, ханын элэгдлийг шалгана.",
      checks: [num("wear", "Хоолойн ханын зузаан", "мм", 4.5, [3.0, null], null, "Хэт авиан зузаан хэмжигч", { d: 1, repN: "Хоолой солих" }),
        go("clamp", "Хавчаар, жийргийн битүүмжлэл", "Нүдэн үзлэг", { fix: true, fixN: "Жийрэг солих" })] },
    { k: "wbox", n: "Усны хайрцаг", ru: "водяной ящик", dir: [0, 0.9, 0],
      info: "Хөтлөгч ба тээвэрлэх цилиндрийн хооронд: поршенийг усаар угааж, хөргөж, бетон гидравлик тос руу орохоос сэргийлнэ. Ус цементээр бохирдвол солино.",
      checks: [go("water", "Усны цэвэр, түвшин", "Нүдэн үзлэг", { fix: true, fixN: "Ус солих" })] },
    { k: "ccyl1", cls: "ccyl", n: "Тээвэрлэх цилиндр (зүүн)", ru: "бетонотранспортный цилиндр", dep: ["wbox", "hopper"], dir: [0, 0.6, -0.9],
      info: "Ø 150 мм (сургалтын) хромжуулсан цилиндр: поршень бетоныг бункерээс сорж, S хоолой руу шахна. Дотоод диаметрийн элэгдлийг хэмжинэ.",
      checks: [num("bore", "Дотоод диаметр (элэгдэл)", "мм", 150, [150, 150.8], null, "Нутромер", { d: 2, repN: "Цилиндр солих" })] },
    { k: "ccyl2", cls: "ccyl", n: "Тээвэрлэх цилиндр (баруун)", ru: "бетонотранспортный цилиндр", dep: ["wbox", "hopper"], dir: [0, 0.6, 0.9],
      info: "Баруун талын тээвэрлэх цилиндр: зүүн талынхтай ижил, сольж болно. Хоёр цилиндр ээлжлэн сорж, шахна.",
      checks: [num("bore", "Дотоод диаметр (элэгдэл)", "мм", 150, [150, 150.8], null, "Нутромер", { d: 2, repN: "Цилиндр солих" })] },
    { k: "dcyl1", cls: "dcyl", n: "Хөтлөгч гидроцилиндр (зүүн)", ru: "приводной гидроцилиндр", dep: ["wbox"], dir: [0, 0.5, -1.0],
      info: "Тээвэрлэх поршенийг хөдөлгөх гидроцилиндр; төгсгөлийн мэдрэгчээр шилжилтийг удирдана. Шток, битүүмжлэлийг шалгана.",
      checks: [go("seal", "Штокийн битүүмжлэл, мэдрэгч", "Нүдэн үзлэг", { fix: true, fixN: "Битүүмжлэгч солих" })] },
    { k: "dcyl2", cls: "dcyl", n: "Хөтлөгч гидроцилиндр (баруун)", ru: "приводной гидроцилиндр", dep: ["wbox"], dir: [0, 0.5, 1.0],
      info: "Баруун талын хөтлөгч цилиндр: зүүн талынхтай ижил, сольж болно.",
      checks: [go("seal", "Штокийн битүүмжлэл, мэдрэгч", "Нүдэн үзлэг", { fix: true, fixN: "Битүүмжлэгч солих" })] },
    { k: "ppump", n: "Бетон насосны гидравлик насос", ru: "основной гидронасос бетононасоса", dir: [0, 0.6, 0.9],
      info: "Цахилгаан моторт залгасан хувьсах эзэлхүүнтэй поршент насос: шахах хурдыг (м³/ц) тохируулна. Урсгал ба ашигт үйлийг шалгана.",
      checks: [num("eff", "Эзэлхүүний ашигт үйлийн коэффициент", "%", 94, [88, null], [82, null], "Урсгал хэмжигч", { d: 0, fixN: "Насос засварлах" })] },
    { k: "ctrl", n: "Насосны удирдлагын хавхлагын блок", ru: "блок управления бетононасосом", dir: [0, 0.6, -0.9],
      info: "Хөтлөгч цилиндр ба S хоолойн шилжилтийг тохируулж, хамгаалах хавхлагаар хамгийн их даралтыг хязгаарлана.",
      checks: [num("pmax", "Хамгаалах хавхлагын даралт", "бар", 300, [290, 310], [270, 320], "Манометр", { on: "build", d: 0, fixN: "Тохируулах" })] },
    { k: "htank", n: "Гидравлик тосны сав ба шүүлтүүр", ru: "гидробак с фильтром", dir: [0, 0.5, -1.0],
      info: "Түвшний шил, амьсгалуур, буцах шугамын шүүлтүүртэй сав (сургалтын утга). Тосны цэвэршилт, ус, тунадасыг шалгана.",
      checks: [num("iso", "Тосны цэвэршилт (ISO 4406, 14 мкм)", "код", 16, [0, 18], [0, 21], "Бөөмс тоологч", { d: 0, fixN: "Шүүж эргэлдүүлэх" })] },
    { k: "cooler", n: "Гидравлик тос хөргөгч", ru: "маслоохладитель", dir: [0, 0.3, 1.0],
      info: "Насос тасралтгүй ажиллахад тосыг 70 °C-аас доош барих агаарын хөргөгч; цахилгаан сэнстэй. Хавтангийн бохирдлыг шалгана.",
      checks: [go("fin", "Хавтангийн бохирдол, гоожилт", "Нүдэн үзлэг", { fix: true, fixN: "Угааж цэвэрлэх" })] },
  ];
}
function partsD() {
  return [
    { k: "dbase", fixed: true, n: "Урд рамын тоноглолын тавцан", ru: "площадка оборудования",
      info: "Хурдасгагчийн сав, тунлагч насос, компрессор, усны систем суурилсан урд рамын тавцан.",
      checks: [go("fix", "Тавиурын боолт, резин дэр", "Нүдэн үзлэг", { fix: true, fixN: "Чангалах" })] },
    { k: "airrel", op: true, n: "Шахсан агаарын даралтыг гаргах", nb: "Компрессорыг асааж, гоожилт шалгах",
      info: "Компрессорыг зогсоож, ресиверийн ус гаргах хавхлагаар даралтыг бүрэн гаргана. Даралттай агаарын шланг салгахад ташуурдаж гэмтээнэ.",
      dep: ["recv", "comp", "airl"], tool: "Ус гаргах хавхлага, манометр",
      checks: [go("leak", "Агаарын холбогчийн гоожилт", "Савангийн уусмал", { on: "build", fix: true, fixN: "Жийрэг солих" })] },
    { k: "accflush", op: true, n: "Хурдасгагчийн шугамыг угааж, хоослох", nb: "Шугамыг хурдасгагчаар дүүргэж, тунг шалгах",
      info: "Савны хаалтыг хааж, тунлагч насосоор цэвэр ус шахаж шугамыг угаана. Хурдасгагч шүлтлэг/хүчиллэг тул нүдний шил, бээлий заавал өмснө.",
      dep: ["accl", "dpump", "fmeter"], tool: "Цэвэр усны канистр, хамгаалах шил, бээлий",
      checks: [num("cal", "Тунгийн шалгалт (хэмжих саваар)", "%", 0, [-3, 3], [-8, 8], "Хэмжих сав, секундомер", { on: "build", d: 1, fixN: "Насосыг калибрлах" })] },
    { k: "acctank", n: "Хурдасгагчийн сав (≈800 л)", ru: "бак ускорителя схватывания", dir: [0, 0.6, 1.2], tool: "Сэрээт ачигч",
      info: "Ган тортой хуванцар сав: шингэн хурдасгагчийг хадгална. Хурдасгагч хөлдөж, тунадас үүсгэдэг тул температур, тунадсыг шалгана.",
      checks: [go("sed", "Тунадас, хагарал, хаалт", "Нүдэн үзлэг", { fix: true, fixN: "Угааж цэвэрлэх" })] },
    { k: "dpump", n: "Хурдасгагчийн тунлагч насос (шланган)", ru: "дозирующий насос ускорителя", dir: [0.3, 0.3, 1.0],
      info: "Перистальтик насос хурдасгагчийг бетоны урсгалтай пропорциональ тунгаар хошуунд өгнө. Дотоод шлангийн элэгдлийг шалгана.",
      checks: [num("hose", "Дотоод шлангийн ажилласан цаг", "ц", 300, [0, 500], null, "Цагийн тоолуур", { d: 0, repN: "Шланг солих" })] },
    { k: "fmeter", n: "Урсгал хэмжигч", ru: "расходомер", dir: [0.4, 0.5, 0.6],
      info: "Хурдасгагчийн бодит урсгалыг хэмжиж удирдлагад тунг тохируулах эргэх холбоо өгнө.",
      checks: [go("sig", "Дохио, заалтын тогтвортой байдал", "Оношлогооны дэлгэц", { on: "build", fix: true, fixN: "Мэдрэгч цэвэрлэх" })] },
    { k: "accl", n: "Хурдасгагчийн шугам", ru: "магистраль ускорителя", dep: ["acctank", "dpump", "fmeter"], dir: [0.2, 0.6, 0.9],
      info: "Савнаас насос, урсгал хэмжигчээр дамжин сумны суурь хүртэлх химийн тэсвэртэй шланг. Хагарал, холбогчийг шалгана.",
      checks: [go("hose", "Шлангийн хагарал, холбогч", "Нүдэн үзлэг", { fix: true, fixN: "Шланг солих" })] },
    { k: "comp", n: "Шураг компрессор (≈10 м³/мин)", ru: "винтовой компрессор", dir: [0, 0.6, -1.1], tool: "Кран, дүүжлүүр",
      info: "Хошуунд бетоныг цацах агаар өгнө (сургалтын утга). Тосны түвшин, сепараторын элемент, ажлын даралтыг шалгана.",
      checks: [num("p", "Ажлын даралт", "бар", 7, [6.5, 8], [5.5, 9], "Манометр", { on: "build", d: 1, fixN: "Даралтын зохицуулагч тохируулах" }),
        go("oil", "Тосны түвшин, сепаратор", "Нүдэн үзлэг", { fix: true, fixN: "Тос, элемент солих" })] },
    { k: "recv", crit: true, n: "Агаарын ресивер", ru: "ресивер сжатого воздуха", dir: [-0.3, 0.6, -0.9],
      info: "Даралттай сав: агаарын урсгалыг тэгшилж, конденсатыг хурааж, аюулгүйн хавхлагаар хамгаалагдана. Хананы зэврэлт, хавхлагыг шалгана.",
      checks: [go("sv", "Аюулгүйн хавхлагын ажиллагаа", "Туршилт", { fix: true, fixN: "Хавхлага солих" }),
        ndt("wall", "Савны ханын зэврэлт (НК)", "Хэт авиан зузаан хэмжигч")] },
    { k: "airl", n: "Агаарын шугам", ru: "воздушная магистраль", dep: ["comp", "recv"], dir: [0.2, 0.7, -0.7],
      info: "Компрессор → ресивер → сумны суурь хүртэлх агаарын шланг ба хурдан холбогч; аюулгүйн гинжтэй.",
      checks: [go("whip", "Холбогчийн аюулгүйн гинж, хавчаар", "Нүдэн үзлэг", { fix: true, fixN: "Гинж суулгах" })] },
    { k: "wtank", n: "Угаах усны сав (≈300 л)", ru: "бак для промывочной воды", dir: [0, 0.8, 0.6],
      info: "Шүршилтийн дараа насос, шугам, хошууг угаах усны хуванцар сав. Түвшин, шүүрийг шалгана.",
      checks: [go("lvl", "Усны түвшин, шүүр", "Нүдэн үзлэг", { fix: true, fixN: "Шүүр цэвэрлэх" })] },
    { k: "wpump", n: "Өндөр даралтын угаах насос", ru: "моечный насос высокого давления", dir: [0.2, 0.5, -0.4],
      info: "Угаах буунд ≈150 бар (сургалтын) ус өгөх плунжер насос, цахилгаан мотортой. Даралт, битүүмжлэлийг шалгана.",
      checks: [num("p", "Гаралтын даралт", "бар", 150, [130, 170], [100, 180], "Манометр", { on: "build", d: 0, fixN: "Хавхлага солих" })] },
    { k: "wreel", n: "Угаах шлангийн ороогч", ru: "барабан моечного шланга", dep: ["wpump"], dir: [0, 0.7, 1.0],
      info: "Угаах буутай 15 м (сургалтын) шлангийг ороож хадгална. Шланг, буу, буцах пүршийг шалгана.",
      checks: [go("hose", "Шланг, буу, пүрш", "Нүдэн үзлэг", { fix: true, fixN: "Шланг солих" })] },
  ];
}
function partsE() {
  return [
    { k: "ebase", fixed: true, n: "Урд рам ба сумны суурийн тавцан", ru: "основание стрелы",
      info: "Эргэх суурь ба өргөх цилиндрийн чих бэхлэгдсэн урд рамын хүчитгэсэн тавцан.",
      checks: [ndt("crack", "Суурийн тавцан, чихний ан цав (НК)", "Соронзон нунтгийн НК")] },
    { k: "btrans", op: true, n: "Сумыг тээврийн байрлалд тулгуурт буулгах", nb: "Тулгуурыг авч, сумны хөдөлгөөнийг шалгах",
      info: "Телескопыг хурааж, сумыг доод байрлалд буулгаж тулгуур тавиурт тавина; удирдлагыг саармаг байрлалд түгжинэ. Өргөсөн сумны доор зогсохыг хориглоно.",
      dep: ["lift", "tele", "tilt", "bdepress"], tool: "Сумны тулгуур тавиур, хөшүүргийн түгжээ",
      checks: [go("func", "Сумны бүх хөдөлгөөн, хязгаарын мэдрэгч", "Туршилт", { on: "build", fix: true, fixN: "Мэдрэгч тохируулах" })] },
    { k: "bdepress", op: true, n: "Сумны цилиндр, шлангийн даралтыг бууруулах", nb: "Даралтыг сэргээж, цилиндр, шлангийн гоожилтыг шалгах",
      info: "Сумыг тулгуурт буулгасны дараа өргөх, телескоп, хазайлгах цилиндр ба бугуйн эргүүлэгчийн даралтыг сав руу гаргаж, бетон, " +
        "хурдасгагч, агаарын шлангийн үлдэгдэл даралтыг гаргана.",
      dep: ["lift", "tele", "tilt", "wrist", "bhose"], tool: "Даралт гаргах хавхлага, манометр",
      checks: [go("p0", "Манометр 0 бар заасан эсэх", "Манометр", { fix: true, fixN: "Дахин даралт гаргах" })] },
    { k: "nclean", op: true, n: "Хошууг угааж, хамгаалах таг суулгах", nb: "Тагийг авч, хошууг шалгах",
      info: "Шүршилтийн дараа хошуу, холих камерыг усаар угааж, хатсан бетоныг цэвэрлэнэ; хошууны амсарт хамгаалах таг суулгана.",
      dep: ["nozzle", "bhose"], tool: "Угаах буу, сойз, хамгаалах таг" },
    { k: "slew", crit: true, n: "Эргэх суурь (холхивч, араа)", ru: "поворотное основание", dir: [0, -0.1, -1.2], tool: "Кран, момент түлхүүр",
      info: "Сумыг хэвтээ хавтгайд эргүүлэх титэм холхивч ба гидромотортой араа. Холхивчийн хазайлт, боолтын чангалгыг шалгана.",
      fit: "Титэм холхивчийн боолтыг загалмай дарааллаар ≈600 Н·м (сургалтын) чангална",
      checks: [num("tilt", "Титэм холхивчийн хазайлт (тэнхлэгийн)", "мм", 0.5, [0, 1.5], [0, 2.5], "Индикатор", { d: 1, fixN: "Боолт чангалах" })] },
    { k: "boom1", crit: true, n: "Үндсэн сум", ru: "основная стрела", dep: ["slew"], dir: [0, 0.6, -1.3], tool: { s: "Кран, дүүжлүүр (2 цэг)", b: "Кран, чиглүүлэх олс" },
      info: "Хайрцган огтлолтой үндсэн сум: дотор нь телескоп хэсэг гулсана. Гагнаас, нүдний втулкийг шалгана.",
      checks: [ndt("weld", "Гагнаас, нүдний орчны ан цав (НК)", "Соронзон нунтгийн НК"),
        num("bush", "Нүдний втулкийн люфт", "мм", 0.3, [0, 1.0], [0, 2.0], "Индикатор", { d: 1, fixN: "Втулк солих" })] },
    { k: "lift", crit: true, n: "Сум өргөх цилиндр", ru: "гидроцилиндр подъёма стрелы", dep: ["boom1"], dir: [0, -0.2, 0.9],
      info: "Сумыг өргөж буулгах цилиндр; ачаа барих хавхлага нь хоолой тасарсан ч сумыг барина.",
      checks: [go("hold", "Ачаа барих хавхлага, гоожилт", "Туршилт", { fix: true, fixN: "Хавхлага солих" })] },
    { k: "boom2", n: "Телескоп сум", ru: "телескопическая секция", dep: ["boom1"], dir: [0.8, 0.5, 0.9],
      info: "Үндсэн сумын дотор гулсаж 1.6 м (сургалтын) сунадаг хэсэг; гулсах хавтангууд дээр явна. Хавтангийн завсрыг хэмжинэ.",
      checks: [num("pad", "Гулсах хавтангийн завсар", "мм", 1.0, [0.5, 2.0], [0.5, 4.0], "Щуп", { d: 1, fixN: "Жийрэг нэмэх" })] },
    { k: "tele", n: "Телескопын цилиндр", ru: "гидроцилиндр телескопа", dep: ["boom2"], dir: [0, 0.9, -0.4],
      info: "Телескоп сумыг сунгаж хураах цилиндр; сумын дээд талд байрлана.",
      checks: [go("leak", "Шток, битүүмжлэлийн гоожилт", "Нүдэн үзлэг", { fix: true, fixN: "Битүүмжлэгч солих" })] },
    { k: "wrist", n: "Бугуйн эргүүлэгч", ru: "ротатор кисти", dep: ["boom2"], dir: [1.0, 0.2, -0.6],
      info: "Сумын үзүүрт толгойг сумын тэнхлэгийг тойрон эргүүлэх гидро-эргүүлэгч: хана, дээврийг шүрших өнцгийг тохируулна.",
      checks: [num("bl", "Эргэлтийн люфт (үзүүрт)", "мм", 1, [0, 3], [0, 6], "Индикатор", { d: 0, fixN: "Тохируулах" })] },
    { k: "tilt", n: "Толгой хазайлгах цилиндр", ru: "гидроцилиндр наклона головки", dep: ["wrist"], dir: [0.4, -0.6, 0.6],
      info: "Хошууны толгойг босоо хавтгайд хазайлгаж, гадаргууд перпендикуляр барина.",
      checks: [go("leak", "Шток, гоожилт", "Нүдэн үзлэг", { fix: true, fixN: "Битүүмжлэгч солих" })] },
    { k: "head", n: "Хошууны эргэлдэх толгой", ru: "вращающаяся сопловая головка", dep: ["wrist"], dir: [0.8, 0.6, 0],
      info: "Хошууг жижиг тойргоор тасралтгүй эргүүлж (≈1 эрг/с) торкретыг жигд давхаргаар тавина. Араа, холхивчийн люфтийг шалгана.",
      checks: [num("rpm", "Эргэлтийн хурд", "эрг/мин", 60, [45, 75], [30, 90], "Тахометр", { on: "build", d: 0, fixN: "Урсгал тохируулах" })] },
    { k: "nozzle", n: "Шүршигч хошуу ба холих камер", ru: "сопло и смесительная камера", dep: ["head"], dir: [0.6, 0.9, 0],
      info: "Холих камерт агаар ба хурдасгагч бетонтой нийлж, хошуугаар цацагдана. Резин хошуу, тунлагч цагирагийн элэгдлийг шалгана.",
      checks: [num("tip", "Резин хошууны дотоод диаметр", "мм", 40, [40, 44], null, "Штангенциркуль", { d: 0, repN: "Хошуу солих" }),
        go("ring", "Агаар, хурдасгагчийн цагираг бөглөрөл", "Нүдэн үзлэг", { fix: true, fixN: "Цэвэрлэх" })] },
    { k: "bhose", crit: true, n: "Сумны шлангийн багц (бетон, хурдасгагч, агаар)", ru: "рукава стрелы", dep: ["boom2", "nozzle"], dir: [0, 0.5, 1.2],
      info: "Сумны суурьнаас хошуу хүртэлх бетоны Ø 65 мм шланг, хурдасгагч ба агаарын шланг (сургалтын утга). Үрэгдэл, бөглөрөл, хавчаарыг шалгана.",
      checks: [go("wear", "Шлангийн үрэгдэл, хагарал", "Нүдэн үзлэг", { fix: true, fixN: "Шланг солих" })] },
  ];
}
function partsF() {
  return [
    { k: "fbase", fixed: true, n: "Цахилгааны суурь ба газардуулга", ru: "основание электрооборудования",
      info: "Рамд бэхэлсэн кабелийн суваг, тавиур, газардуулгын шина: бүх металл их бие нэг газардуулгад холбогдоно.",
      checks: [num("rg", "Газардуулгын эсэргүүцэл (их бие – шина)", "Ом", 0.05, [0, 0.1], [0, 0.5], "Микроомметр", { on: "build", d: 2, fixN: "Холболтыг цэвэрлэж чангалах" })] },
    { k: "loto", op: true, n: "Тэжээлийн кабелийг салгаж, LOTO түгжих", nb: "LOTO-г авч, тэжээл өгөх",
      info: "Хуваарилах самбарын таслуурыг таслаж, өөрийн цоож, шошгыг зүүнэ; кабелийн залгуурыг салгаж түлхүүрийг өөртөө хадгална.",
      dep: ["vtest"], tool: "Цоож, шошго, LOTO хайрцаг" },
    { k: "vtest", op: true, n: "Хүчдэл байхгүйг шалгаж, газардуулах", nb: "Тусгаарлагчийн эсэргүүцлийг хэмжих",
      info: "Тохирох ангиллын тестерээр бүх фазад хүчдэл байхгүйг шалгаж, үлдэгдэл цэнэгийг газардуулна. Угсарсны дараа тусгаарлагчийг хэмжинэ.",
      dep: ["plug", "ecab", "emot"], tool: { s: "Хүчдэл заагч (1000 В ангилал), газардуулгын утас", b: "Мегомметр 1000 В" },
      checks: [num("ins", "Кабелийн тусгаарлагчийн эсэргүүцэл", "МОм", 500, [10, null], [2, null], "Мегомметр 1000 В", { on: "build", d: 0, fixN: "Кабель хатааж засварлах" })] },
    { k: "batiso", op: true, n: "Аккумуляторын гол таслуурыг таслах", nb: "Гол таслуурыг залгаж, 24 В хэлхээг шалгах",
      info: "Хасах клеммыг салгахаас өмнө гол таслуурыг таслаж, түлхүүрийг авна. ECU, мэдрэгч, гэрлийн холбогчийг зөвхөн тэжээлгүй үед сална.",
      dep: ["ecu", "light_f", "light_r", "cam", "harn", "remote"], tool: "Гол таслуурын түлхүүр" },
    { k: "cabin", crit: true, n: "Операторын кабин (ROPS/FOPS)", ru: "кабина оператора (ROPS/FOPS)", dir: [0, 1.0, -1.0], tool: "Кран, дүүжлүүр (4 цэг)",
      info: "Онхолдох ба унах чулуунаас хамгаалах гэрчилгээтэй кабин: суудал, пульт, агааржуулалт, цацралаас хамгаалах шилтэй. Хамгаалах бүтцийг засахыг хориглоно.",
      fit: "Резин дэрний боолтыг ≈300 Н·м (сургалтын) чангална",
      checks: [ndt("weld", "ROPS тулгуурын гагнаасны ан цав (НК)", "Соронзон нунтгийн НК"), go("glass", "Шил, арчигч, хаалганы түгжээ", "Нүдэн үзлэг", { fix: true, fixN: "Шил солих" })] },
    { k: "reel", n: "Кабелийн хүрд (урд)", ru: "кабельный барабан", dir: [1.1, 0.3, 0], tool: "Кран, дүүжлүүр",
      info: "Урд мөргөцөг дээрх хүрд: 1000 В уурхайн кабелийг (≈80 м, сургалтын) ороож, цагираган коллектороор тэжээл дамжуулна.",
      checks: [go("slip", "Цагираган коллекторын шүргэгч", "Нүдэн үзлэг", { fix: true, fixN: "Шүргэгч солих" })] },
    { k: "hvcab", crit: true, n: "Тэжээлийн кабель (1000 В)", ru: "гибкий питающий кабель", dep: ["reel"], dir: [0.6, 0, 0.9],
      info: "Резин бүрээстэй, газардуулгын судалтай уурхайн уян кабель. Бетоны үлдэгдэл, бүрээсний гэмтлийг шалгана.",
      checks: [go("jacket", "Бүрээсний гэмтэл, хугарал", "Нүдэн үзлэг", { fix: true, fixN: "Халуун вулканжуулж засах" })] },
    { k: "plug", n: "Кабелийн залгуур, оролтын хайрцаг", ru: "вводная коробка", dep: ["hvcab"], dir: [0.3, 0.3, -0.8],
      info: "Тэжээлийн кабель машины хэлхээнд орох цэг: залгуур, газардуулгын хяналтын туйл, түгжээтэй таг.",
      checks: [go("pin", "Туйлын түлэгдэлт, түгжээ", "Нүдэн үзлэг", { fix: true, fixN: "Туйл цэвэрлэх" })] },
    { k: "ecab", crit: true, n: "Цахилгааны гол шүүгээ", ru: "главный электрошкаф", dir: [0, 0.4, 1.2], tool: "Кран, тусгаарлагдсан багаж",
      info: "Гол таслуур, моторын зөөлөн асаагуур, контактор, хамгаалалт, трансформатор бүхий битүү шүүгээ. Холболтын халалтыг шалгана.",
      checks: [num("ir", "Холболтын халалт (орчноос дээш)", "°C", 8, [0, 15], [0, 35], "Дулааны камер", { on: "build", d: 0, fixN: "Холболтыг чангалах" })] },
    { k: "emot", n: "Насосны цахилгаан мотор (≈45 кВт)", ru: "электродвигатель насосной станции", dir: [0, 0.6, 1.0], tool: "Кран, дүүжлүүр",
      info: "Шүрших үед бетон насос, хутгагч, сумны гидравликийг хөдөлгөнө; дизелийг унтрааж ажилладаг тул яндангийн хий бага. Тусгаарлагч, чичиргээг хэмжинэ.",
      checks: [num("ins", "Ороомгийн тусгаарлагчийн эсэргүүцэл", "МОм", 200, [5, null], [1, null], "Мегомметр 1000 В", { d: 0, fixN: "Хатааж лакдах" }),
        num("vib", "Холхивчийн чичиргээ (RMS)", "мм/с", 2.0, [0, 4.5], [0, 7.1], "Чичиргээ хэмжигч", { on: "build", d: 1, fixN: "Холхивч солих" })] },
    { k: "bat", n: "Аккумулятор 24 В (2 × 12 В)", ru: "аккумуляторные батареи", dir: [0, -0.2, 0.9],
      info: "Дизелийг асаах, удирдлагыг тэжээх хоёр батарей. Хүчдэл, клеммын исэлдэлтийг шалгана.",
      checks: [num("u", "Тайван үеийн хүчдэл (2 батарей)", "В", 25.4, [24.8, null], [23.6, null], "Мультиметр", { d: 1, fixN: "Цэнэглэх" })] },
    { k: "msw", n: "Аккумуляторын гол таслуур", ru: "выключатель массы", dep: ["bat"], dir: [0, 0.2, 0.8],
      info: "24 В хэлхээг батарейгаас бүрэн тасалдаг түлхүүртэй таслуур; LOTO цоож зүүх нүхтэй.",
      checks: [num("rc", "Шүргэлтийн эсэргүүцэл", "мОм", 0.5, [0, 1.0], [0, 3.0], "Микроомметр", { d: 1, fixN: "Шүргэгч цэвэрлэх" })] },
    { k: "alt", n: "Альтернатор (28 В)", ru: "генератор", dir: [0, 0.5, 0.6],
      info: "Хөдөлгүүрээс ремениар хөтлөгдөж батарейг цэнэглэнэ. Цэнэглэх хүчдэлийг шалгана.",
      checks: [num("uc", "Цэнэглэх хүчдэл", "В", 28.2, [27.6, 28.8], [26.8, 29.4], "Мультиметр", { on: "build", d: 1, fixN: "Зохицуулагч солих" })] },
    { k: "harn", n: "Утасны багц (жгут)", ru: "жгут проводов", dep: ["msw", "ecab", "alt"], dir: [0, -0.1, -1.3],
      info: "24 В тэжээл, CAN өгөгдлийн шугам, мэдрэгчийн утаснуудын багц. Холбогчийн исэлдэлт, бетоны үлдэгдлийг шалгана.",
      checks: [go("conn", "Холбогчийн исэлдэлт, үрэгдэл", "Нүдэн үзлэг", { fix: true, fixN: "Холбогч солих" })] },
    { k: "ecu", n: "Удирдлагын хянагч (ECU)", ru: "контроллер", dep: ["harn"], dir: [-0.6, 0.2, 0],
      info: "Насосны гаралт, хурдасгагчийн тун, сумны хөдөлгөөнийг уялдуулах хянагч. Алдааны кодыг уншина.",
      checks: [go("dtc", "Алдааны код (оношлогоо)", "Оношлогооны дэлгэц", { on: "build", fix: true, fixN: "Мэдрэгч солих" })] },
    { k: "light_f", n: "Ажлын гэрэл (кабин, сум)", ru: "рабочие фары", dep: ["harn"], dir: [0.5, 0.5, 0],
      info: "Шүршиж буй гадаргууг гэрэлтүүлэх LED гэрлүүд: бетоны цацралаас хамгаалах тагтай.",
      checks: [go("lamp", "Гэрэл, хамгаалах таг", "Нүдэн үзлэг", { fix: true, fixN: "Гэрэл солих" })] },
    { k: "light_r", n: "Хойд гэрэл ба анхааруулах дохио", ru: "задние фары и маяк", dep: ["harn"], dir: [-0.5, 0.4, 0],
      info: "Ухрах гэрэл, улаан габарит, шар анивчих дохио: тээврийн холигч араас ойртоход ажиллана.",
      checks: [go("lamp", "Гэрэл, дохионы ажиллагаа", "Туршилт", { fix: true, fixN: "Гэрэл солих" })] },
    { k: "cam", n: "Камер (урд, хойд)", ru: "камеры", dep: ["harn"], dir: [0, 0.6, 0],
      info: "Шүрших бүсийг ба бункерийн арыг дэлгэцээр харуулна.",
      checks: [go("view", "Дүрс, линзний цэвэр", "Дэлгэц", { on: "build", fix: true, fixN: "Цэвэрлэх" })] },
    { k: "remote", n: "Алсын удирдлагын пульт ба цэнэглэгч", ru: "пульт дистанционного управления", dep: ["cabin"], dir: [0, 0.3, -0.8],
      info: "Оператор бэхлэгдээгүй дээврээс зайдуу, аюулгүй цэгээс сум ба насосыг удирдах радио пульт; яаралтай зогсоох товчтой.",
      checks: [go("estop", "Яаралтай зогсоох товч, холбоо таслалт", "Туршилт", { on: "build", fix: true, fixN: "Пульт засах" })] },
  ];
}

/* ======================= ажлын байр: харагдац, шошго ======================= */
const DEF = [
  { k: "A", n: "Тээвэрлэгч, тулгуур", dir: [0.72, 0.42, 1], area: { x: [-6.0, 7.0], z: [2.4, 8] }, parts: partsA,
    views: [{ k: "all", n: "Машин", c: [1.2, 2.2, 0], h: [6.9, 2.3, 1.4], dir: [0.72, 0.4, 1] }, { k: "art", n: "Нугас, жолоо", c: [0, 0.8, 0], h: [1.1, 0.5, 0.8], dir: [0.3, 0.85, 0.9] },
      { k: "axle", n: "Урд гүүр, дугуй", c: [AXF, 0.62, 0.5], h: [0.9, 0.65, 0.7], dir: [0.35, 0.25, 1] }, { k: "stab", n: "Тулгуур", c: [4.2, 0.7, 0], h: [0.6, 0.7, 1.25], dir: [1, 0.4, 0.6] },
      { k: "ex", n: "Задаргаа", c: [0.4, 1.7, 0.3], h: [6.3, 2.0, 2.4], dir: [0.7, 0.55, 1] }],
    lbl: [["Урд рам", "frame", [3.0, 1.1, 0.56]], ["Хойд рам", "frame", [-3.2, 1.12, 0.6], [0, -0.4, 0.3]], ["Нугасны тэнхлэг", "pin_u", [0, 1.17, 0], null, 1],
      ["Жолооны цилиндр", "steer2", [0.1, 0.97, 0.47]], ["Урд гүүр", "axle_f", [AXF, R0, 0.3], [0, -0.45, 0.3]], ["Хойд гүүр", "axle_r", [AXR, R0, 0.3], [0, -0.45, 0.3]],
      ["Дугуй", "wheel2", [AXF, 1.24, 1.0]], ["Тулгуур", "stab2", [4.2, 1.2, 1.0]]] },
  { k: "B", n: "Хөдөлгүүр, гидростатик дамжуулга", dir: [0.5, 0.75, 1], area: { x: [-4.5, 2.5], z: [2.4, 7.5] }, parts: partsB,
    views: [{ k: "bay", n: "Хөдөлгүүрийн тасалгаа", c: [-1.4, 1.3, 0], h: [1.4, 0.85, 1.05], dir: [0.5, 0.75, 1] }, { k: "drive", n: "Дамжуулга", c: [-0.2, 0.55, 0], h: [2.2, 0.35, 0.6], dir: [0.15, 0.3, 1] },
      { k: "ex", n: "Задаргаа", c: [-1.2, 1.4, 0.2], h: [2.4, 1.3, 2.0], dir: [0.4, 0.8, 1] }],
    lbl: [["Хөдөлгүүрийн бүрээс", "hood", [-1.4, 1.93, 0.45]], ["Дизель хөдөлгүүр", "eng", [-1.3, 1.55, 0.15], null, 1], ["Турбо", "turbo", [-1.05, 1.6, -0.34], null, 1],
      ["Агаар шүүгч", "air", [-0.75, 2.16, 0.18]], ["Радиатор", "rad", [-2.1, 1.84, 0.3], null, 1], ["Яндангийн цэвэршүүлэгч", "dpf", [-1.85, 2.18, -0.42]],
      ["Түлшний сав", "ftank", [-1.25, 1.04, -0.98], [0, 0.3, -0.3]], ["Гидростатик насос", "hpump", [-0.6, 1.12, 0], null, 1], ["Хуваарилах хайрцаг", "tbox", [-1.28, 0.3, 0.2], [0, -0.4, 0.4]],
      ["Явах гидромотор", "hmotor", [-1.28, 0.5, 0.44], [0.2, -0.3, 0.4], 1], ["Кардан гол", "shaft_f", [1.0, 0.7, 0.05], [0, -0.4, 0.4]]] },
  { k: "C", n: "Бетон насос, гидравлик", dir: [-0.6, 0.8, 0.9], area: { x: [-7.0, -0.5], z: [2.4, 7.5] }, parts: partsC,
    views: [{ k: "pump", n: "Бетон насос", c: [-3.9, 1.45, 0], h: [1.8, 0.7, 1.05], dir: [-0.6, 0.8, 0.9] }, { k: "hop", n: "Бункер, S хоолой", c: [-4.95, 1.45, 0], h: [0.7, 0.55, 0.75], dir: [-1, 0.9, 0.5] },
      { k: "line", n: "Бетон шугам", c: [-1.0, 1.9, 0.2], h: [4.6, 0.5, 0.6], dir: [0.1, 0.5, 1] }, { k: "ex", n: "Задаргаа", c: [-3.6, 1.6, 0.2], h: [2.6, 1.3, 2.0], dir: [-0.5, 0.8, 1] }],
    lbl: [["Бункер", "hopper", [-4.9, 1.8, 0.64]], ["S хоолой", "stube", [-4.96, 1.4, 0.07], [-0.2, 0.45, 0.2], 1], ["Хутгагч", "agit", [-4.92, 1.15, 0.46]],
      ["Тээвэрлэх цилиндр", "ccyl2", [-4.17, 1.5, 0.2]], ["Усны хайрцаг", "wbox", [-3.61, 1.63, 0.3]], ["Хөтлөгч цилиндр", "dcyl2", [-2.83, 1.48, 0.2], [0, 0.35, 0.3]],
      ["Гаралтын тохой", "outlet", [-5.5, 1.6, 0.08]], ["Бетон шугам", "line", [-3.6, CL.y + 0.06, CL.z]], ["Гидравлик насос", "ppump", [-3.12, 1.72, 0.85]],
      ["Удирдлагын блок", "ctrl", [-3.6, 1.6, -0.62]], ["Тосны сав", "htank", [-2.8, 1.96, -0.85]], ["Тос хөргөгч", "cooler", [-3.65, 1.86, 0.94]]] },
  { k: "D", n: "Хурдасгагч, агаар, угаалга", dir: [0.45, 0.8, 1], area: { x: [-1.5, 5.5], z: [2.4, 7.5] }, parts: partsD,
    views: [{ k: "front", n: "Урд рамын тоноглол", c: [1.8, 1.5, 0.15], h: [1.5, 0.6, 1.0], dir: [0.45, 0.8, 1] }, { k: "acc", n: "Хурдасгагчийн систем", c: [1.4, 1.5, 0.6], h: [0.9, 0.55, 0.5], dir: [0.6, 0.5, 1] },
      { k: "ex", n: "Задаргаа", c: [1.8, 1.6, 0.2], h: [2.2, 1.2, 2.0], dir: [0.4, 0.8, 1] }],
    lbl: [["Хурдасгагчийн сав", "acctank", [1.02, 2.07, 0.6]], ["Тунлагч насос", "dpump", [1.8, 1.42, 0.56], [0.2, 0.3, 0.3]], ["Урсгал хэмжигч", "fmeter", [2.06, 1.42, 0.53], [0.3, 0.25, 0.2], 1],
      ["Компрессор", "comp", [2.6, 1.63, -0.3]], ["Ресивер", "recv", [1.88, 1.82, -0.55]], ["Усны сав", "wtank", [2.6, 1.63, 0.35], [0.2, 0.3, 0.1]], ["Угаах насос", "wpump", [1.86, 1.38, 0.08], null, 1],
      ["Шлангийн ороогч", "wreel", [2.65, 2.0, 0.85]], ["Хурдасгагчийн шугам", "accl", [2.8, 1.3, 0.66], [0.1, -0.3, 0.3]]] },
  { k: "E", n: "Шүршигч сум, хошуу", dir: [0.6, 0.35, 1], area: { x: [1.0, 9.0], z: [2.4, 7.5] }, parts: partsE,
    views: [{ k: "boom", n: "Сум ба хошуу", c: [5.8, 2.9, 0], h: [2.4, 1.5, 0.9], dir: [0.6, 0.35, 1] }, { k: "head", n: "Хошууны толгой", c: [7.9, 4.0, 0], h: [0.5, 0.55, 0.45], dir: [0.8, 0.3, 1] },
      { k: "ex", n: "Задаргаа", c: [5.8, 2.9, 0.3], h: [2.8, 1.8, 2.2], dir: [0.6, 0.4, 1] }],
    lbl: [["Эргэх суурь", "slew", [3.8, 1.32, 0.42]], ["Үндсэн сум", "boom1", BP(1.8, -0.16)], ["Өргөх цилиндр", "lift", lerp3([4.35, 1.18, 0], BP(1.1, 0.19), 0.5), [0, -0.4, 0.4]],
      ["Телескоп сум", "boom2", BP(L1 + 0.9, -0.12)], ["Телескопын цилиндр", "tele", BP(1.5, -0.26), [-0.2, 0.35, 0]], ["Бугуйн эргүүлэгч", "wrist", BP(L1 + L2 + 0.1, -0.11), [0.3, 0.3, 0.3]],
      ["Хошууны толгой", "head", HJ, [0.4, 0.2, 0.3]], ["Хошуу", "nozzle", NT, [0.3, 0.35, 0]], ["Шлангийн багц", "bhose", BP(1.4, 0).map((v, i) => (i === 2 ? 0.26 : v)), [0, -0.45, 0.4]]] },
  { k: "F", n: "Цахилгаан, кабин", dir: [0.35, 0.5, -1], area: { x: [-4.5, 5.5], z: [-2.4, -7.5] }, parts: partsF,
    views: [{ k: "elec", n: "Цахилгаан систем", c: [0.2, 1.4, 0], h: [5.3, 1.1, 1.3], dir: [0.35, 0.5, -1] }, { k: "cab", n: "Кабин", c: [1.1, 1.85, -0.6], h: [0.85, 0.85, 0.65], dir: [0.4, 0.35, -1] },
      { k: "reel", n: "Кабелийн хүрд", c: [4.7, 1.0, 0], h: [0.55, 0.55, 0.55], dir: [1, 0.45, -0.6] }, { k: "ex", n: "Задаргаа", c: [0.2, 1.6, -0.4], h: [5.0, 1.3, 2.2], dir: [0.3, 0.6, -1] }],
    lbl: [["Кабин (ROPS/FOPS)", "cabin", [1.1, CAB.y1 + 0.1, CAB.z0]], ["Кабелийн хүрд", "reel", [RL.x, RL.y + RL.r, -0.2]], ["Залгуур", "plug", [4.3, 1.44, -0.7]],
      ["Цахилгааны шүүгээ", "ecab", [-1.1, 1.97, 0.85], null, 1], ["Насосны мотор", "emot", [-2.6, 1.9, 0.85], null, 1], ["Аккумулятор", "bat", [-0.92, 0.84, 0.81], [0, -0.35, 0.3], 1],
      ["ECU", "ecu", [0.42, 1.72, -0.55]], ["Алсын удирдлага", "remote", [1.12, 1.72, -1.13], [0.1, 0.2, -0.35]], ["Тэжээлийн кабель", "hvcab", [RL.x - 1.4, 0.06, 1.75], null, 1],
      ["Ажлын гэрэл", "light_f", [CAB.x1 + 0.1, CAB.y1 + 0.1, CAB.z0 + 0.05], [0.3, 0.2, -0.2]]] },
];

/* ======================= лаборатори ======================= */
function lab(X) {
  const SG = window.SGPro, KA = window.SGProAsm;
  if (!SG || !SG.view || !KA) throw new Error("3D үзүүлэгч ачаалагдсангүй");
  const TITLE = "Торкрет шүршигч машин: бүтэц, задаргаа";
  const V = SG.view(X, { title: TITLE, bg: ["#8a8379", "#2a2724"], pattern: SG.pattern && SG.pattern.blueprint });
  const T = V.THREE, K = kit(V), MT = mats(V), PC = build(K, MT);
  const labels = [];
  const label = (text, parent, pos, o = {}) => {
    const a = new T.Object3D(); a.position.set(pos[0], pos[1], pos[2]); parent.add(a);
    const l = V.label(text, a, Object.assign({ group: "wl", size: 0.1, off: [0, 0.38, 0] }, o)); labels.push(l); return l;
  };
  const labelW = (text, obj, w, o) => { obj.updateMatrixWorld(true); const p = obj.worldToLocal(new T.Vector3(w[0], w[1], w[2])); return label(text, obj, [p.x, p.y, p.z], o); };
  const pick0 = (g) => { g.traverse((m) => { m.userData.noPick = true; m.userData.noShadow = true; }); return g; };
  const part = (name, fill, extra) => { const b = new K.Bag(); fill(b); return K.grp(b, name, extra); };
  const prop = (name, fill) => { const bg = new K.Bag(); fill(bg); const o = new T.Group(); o.name = name; bg.bake(o); return o; };
  const fin = (g, o) => { o.visible = false; g.add(pick0(o)); return o; };
  const vis = (o, t) => { o.visible = t > 0.01; };

  /* ---- ажилбарын дүрслэл: run(t) — 0 угсарсан, 1 хийгдсэн ---- */
  function gauge(g, p, max = 0.85) {
    const o = prop("gauge", (b) => { b.add(MT.dark, K.cylZ(0.075, 0.03, 24)); b.add(MT.lamp, K.cylZ(0.065, 0.005, 24).translate(0, 0, 0.017)); b.add(MT.dark, K.cyl(0.012, 0.012, 0.12, 8).translate(0, -0.11, 0)); });
    const nd = prop("needle", (b) => b.add(MT.red, K.box(0.007, 0.055, 0.004).translate(0, 0.026, 0.022))); o.add(nd);
    o.position.set(p[0], p[1], p[2]); fin(g, o);
    return (t) => { vis(o, t); nd.rotation.z = 2.2 - (1 - t) * max * 4.4; };
  }
  function tray(g, p, from) {
    const o = fin(g, prop("tray", (b) => { b.add(MT.prop, K.rbox(0.8, 0.1, 0.6, 0.02).translate(0, 0.05, 0)); b.add(MT.black, K.box(0.72, 0.01, 0.52).translate(0, 0.104, 0)); }));
    return (t) => { vis(o, t); o.position.set(p[0] + from[0] * (1 - t), p[1], p[2] + from[2] * (1 - t)); };
  }
  function tag(g, p) {
    const o = prop("tag", (b) => {
      b.add(MT.red, K.rbox(0.06, 0.07, 0.03, 0.008)); b.add(MT.steel, K.torus(0.022, 0.006, 6, 14, Math.PI).translate(0, 0.035, 0));
      b.add(MT.tag, K.box(0.07, 0.1, 0.004).translate(0.02, -0.1, 0.012)); b.add(MT.black, K.box(0.004, 0.06, 0.003).translate(0.0, -0.04, 0.012));
    });
    o.position.set(p[0], p[1], p[2]); fin(g, o);
    return (t) => { vis(o, t); o.scale.setScalar(Math.max(0.01, t)); };
  }
  // бетон шугамын дагуух цэг (цэвэрлэх бөмбөг): гаралтаас сумны суурь хүртэл
  const BPTS = OUTL.concat(LINE.slice(1)).map((p) => new T.Vector3(p[0], p[1], p[2])), BSEG = [];
  let BLEN = 0; for (let i = 1; i < BPTS.length; i++) { const l = BPTS[i].distanceTo(BPTS[i - 1]); BSEG.push(l); BLEN += l; }
  const ballAt = (u, out) => {
    let s = clamp(u, 0, 1) * BLEN;
    for (let i = 0; i < BSEG.length; i++) {
      if (s <= BSEG[i] || i === BSEG.length - 1) return out.copy(BPTS[i]).lerp(BPTS[i + 1], Math.min(1, s / (BSEG[i] || 1)));
      s -= BSEG[i];
    }
    return out;
  };
  const OPV = {
    secure(g) {
      const o = fin(g, prop("chocks", (b) => {
        for (const [x, d] of [[AXF - 0.6, -1], [AXR + 0.6, 1]]) for (const s of [-1, 1]) b.add(MT.prop, K.rbox(0.26, 0.16, 0.24, 0.02).rotateZ(d * 0.45).translate(x, 0.08, s * TZ));
        b.add(MT.red, K.rodG([-0.62, 0.98, -0.66], [0.66, 0.98, -0.62], 0.03, 0.03, 12)); for (const x of [-0.62, 0.66]) b.add(MT.steel, K.cylZ(0.02, 0.12, 10).translate(x, 0.98, -0.64));
      }));
      return (t) => { vis(o, t); o.position.y = (1 - t) * 0.5; };
    },
    jack(g) {
      const st = [];
      for (const x of [1.0, 3.6, -0.75, -3.9]) for (const s of [-1, 1]) {
        const o = prop("stand", (b) => { b.add(MT.prop, K.rbox(0.36, 0.04, 0.36, 0.01).translate(0, 0.02, 0)); b.add(MT.prop, K.rbox(0.1, 0.72, 0.1, 0.01).translate(0, 0.38, 0));
          b.add(MT.dark, K.rbox(0.24, 0.05, 0.14, 0.01).translate(0, 0.755, 0)); });
        o.position.set(x, 0, s * 0.48); st.push(fin(g, o));
      }
      return (t) => { for (const o of st) { vis(o, t); o.scale.set(1, Math.max(0.01, t), 1); } };
    },
    drain: (g) => tray(g, [-1.3, 0, 0], [0, 0, 1.6]),
    fuel(g) {
      const h = fin(g, prop("lever", (b) => { b.add(MT.red, K.box(0.16, 0.02, 0.02).translate(0.08, 0, 0)); b.add(MT.dark, K.cylZ(0.02, 0.04, 10)); }));
      h.position.set(-0.7, 0.62, -0.99); const tg = tag(g, [-0.8, 0.75, -1.0]);
      return (t) => { vis(h, t); h.rotation.z = -t * Math.PI / 2; tg(t); };
    },
    cline(g) {
      const ball = fin(g, prop("ball", (b) => b.add(MT.red, new T.SphereGeometry(0.072, 16, 12))));
      const gg = gauge(g, [-5.42, 1.78, 0.22]), tmp = new T.Vector3();
      return (t) => { gg(t); vis(ball, t > 0.02 && t < 0.98 ? 1 : 0); ballAt(t, tmp); ball.position.copy(tmp); };
    },
    hwash(g) {
      const tr = tray(g, [-4.9, 0, 0], [0, 0, -1.6]);
      const wand = fin(g, prop("wand", (b) => { b.add(MT.black, K.rodG([0, 0, 0], [0.55, 0.3, 0], 0.02, 0.02, 10)); b.add(MT.red, K.rbox(0.08, 0.14, 0.05, 0.01).translate(0.5, 0.22, 0));
        b.add(MT.steel, K.rodG([0, 0, 0], [-0.12, -0.08, 0], 0.012, 0.008, 8)); }));
      return (t) => { tr(t); vis(wand, t); wand.position.set(-4.65, 2.05 + (1 - t) * 0.4, 0.2); };
    },
    hdepress: (g) => gauge(g, [-3.6, 1.72, -0.62]),
    hdrain: (g) => tray(g, [-2.8, 0, -1.05], [0, 0, -1.4]),
    eloto: (g) => tag(g, [-2.55, 1.86, 0.98]),
    sdepress: (g) => gauge(g, [-0.35, 1.3, 0.72]),
    bdepress: (g) => gauge(g, [3.4, 1.75, 0.6]),
    airrel: (g) => gauge(g, [1.88, 1.98, -0.42]),
    accflush(g) {
      const o = fin(g, prop("can", (b) => { b.add(MT.blue, K.rbox(0.26, 0.36, 0.16, 0.03).translate(0, 0.18, 0)); b.add(MT.black, K.cyl(0.03, 0.03, 0.05, 10).translate(0.07, 0.38, 0));
        b.add(MT.cool, K.tube([[0.07, 0.4, 0], [0.12, 0.55, 0.05], [0.2, 0.62, -0.15]], 0.01, 10, 5)); }));
      return (t) => { vis(o, t); o.position.set(1.8, 0, 1.3 + (1 - t) * 0.8); };
    },
    btrans(g) {
      const o = fin(g, prop("trestle", (b) => {
        for (const x of [-0.25, 0.25]) for (const s of [-1, 1]) b.add(MT.prop, K.rodG([x, 0, s * 0.45], [0, 2.02, s * 0.08], 0.03, 0.03, 10));
        b.add(MT.dark, K.rbox(0.26, 0.06, 0.34, 0.01).translate(0, 2.05, 0)); for (const s of [-1, 1]) b.add(MT.prop, K.rbox(0.62, 0.04, 0.06, 0.01).translate(0, 0.02, s * 0.45));
      }));
      o.position.set(5.0, 0, 0);
      return (t) => { vis(o, t); o.scale.set(1, Math.max(0.01, t), 1); };
    },
    nclean(g) {
      const o = fin(g, prop("cap", (b) => { b.add(MT.red, K.cyl(0.05, 0.05, 0.08, 16).translate(0, 0.04, 0)); b.add(MT.red, K.torus(0.025, 0.006, 6, 12).translate(0, 0.1, 0)); }));
      o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(NZ[0], NZ[1], 0));
      return (t) => { vis(o, t); const p = add3(NT, NZ, -0.02 + (1 - t) * 0.35); o.position.set(p[0], p[1], p[2]); };
    },
    loto: (g) => tag(g, [4.3, 1.18, -0.8]),
    batiso: (g) => tag(g, [-1.36, 0.98, 0.83]),
    vtest(g) {
      const o = fin(g, prop("tester", (b) => {
        b.add(MT.tag, K.rbox(0.09, 0.16, 0.04, 0.01)); b.add(MT.lens, K.box(0.06, 0.05, 0.005).translate(0, 0.04, 0.022));
        b.add(MT.red, K.tube([[0.03, -0.08, 0], [0.06, -0.2, 0.03], [0.02, -0.3, 0.08]], 0.005, 10, 5)); b.add(MT.black, K.tube([[-0.03, -0.08, 0], [-0.06, -0.2, 0.03], [-0.02, -0.3, 0.08]], 0.005, 10, 5));
      }));
      return (t) => { vis(o, t); o.position.set(-1.1, 1.55, 1.15 + (1 - t) * 0.4); };
    },
  };
  const opFns = {};

  /* ---- суурь (fixed) = эд анги биш цөм + бусад ажлын байрын эд ангиуд. Цөм ба ажлын байр бүрийн блокийг нэг удаа нэгтгэж,
     геометрийг нь бүх ажлын байрын суурьт хуваалцана (машиныг 6 удаа биш ≈2 удаа барина) ---- */
  const GC = new Map();
  const meshes = (L) => L.map(([geo, mt]) => new T.Mesh(geo, mt));
  function shared(key, keys) {
    let L = GC.get(key);
    if (!L) { const b = new K.Bag(); for (const k of keys) if (PC[k]) PC[k](b); L = b.list(); GC.set(key, L); }
    return meshes(L);
  }
  function baseOf(sk, mine) {
    const out = shared("_core", CORE);
    for (const [ok, keys] of OWN) {
      if (ok === sk || !keys.length) continue;
      const rest = keys.filter((k) => !mine.has(k));
      if (rest.length === keys.length) out.push(...shared(ok, keys));
      else if (rest.length) { const b = new K.Bag(); for (const k of rest) PC[k](b); out.push(...meshes(b.list())); }
    }
    return out;
  }
  function makeScope(d, parts, g) {
    const mine = MINE.get(d.k), fx = parts.find((p) => p.fixed).k, P = {};
    P[fx] = K.grp(null, fx, baseOf(d.k, mine));
    for (const k of mine) P[k] = part(k, (b) => { if (PC[k]) PC[k](b); else console.error("usp: дүүргэгч алга — " + k); });
    for (const p of parts) if (p.op && OPV[p.k]) { try { opFns[p.k] = OPV[p.k](g); } catch (err) { console.error(err); } }
    for (const [txt, k, w, off, inner] of d.lbl) if (P[k]) labelW(txt, P[k], w, Object.assign(off ? { off } : {}, inner ? { group: "wi" } : {}));
    return P;
  }
  const SCOPES = DEF.map((d) => { const parts = d.parts(); return { k: d.k, n: d.n, y: 0, dir: d.dir, area: d.area, views: d.views, parts, make: (g) => makeScope(d, parts, g) }; });
  for (const S of SCOPES) for (const p of S.parts) if (p.op && OPV[p.k]) p.run = (t) => { const f = opFns[p.k]; if (f) f(t); };
  // ажлын байр бүрийн эд ангийн түлхүүр (MINE), блок (OWN — дүүргэгч бүр нэг л блокт) ба цөм (CORE)
  const MINE = new Map(SCOPES.map((S) => [S.k, new Set(S.parts.filter((p) => !p.op && !p.fixed).map((p) => p.k))]));
  const OWN = new Map(SCOPES.map((S) => [S.k, []])), CORE = [];
  for (const k of Object.keys(PC)) { const S = SCOPES.find((s) => MINE.get(s.k).has(k)); if (S) OWN.get(S.k).push(k); else CORE.push(k); }

  /* ---- урсгалын анимаци ---- */
  const flowG = new T.Group(); flowG.name = "flow"; flowG.visible = false; V.root.add(flowG);
  const fGeo = new T.SphereGeometry(0.045, 10, 8), _m = new T.Matrix4();
  const mkFlow = (pts0, c, rad) => {
    const pts = pts0.map((p) => new T.Vector3(p[0], p[1], p[2] || 0)), seg = [];
    let len = 0; for (let i = 1; i < pts.length; i++) { const l = pts[i].distanceTo(pts[i - 1]); seg.push(l); len += l; }
    const n = Math.max(6, Math.round(len / 0.3)), mt = new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.95, depthTest: false, depthWrite: false });
    mt.userData.own = true;
    const im = V.inst(fGeo, mt, new Array(n).fill(0).map(() => ({ pos: [0, -50, 0], scale: rad || 1 })));
    im.frustumCulled = false; im.renderOrder = 6; im.userData.noPick = true; im.userData.noBounds = true; im.userData.noShadow = true;
    return { im, pts, seg, len, n };
  };
  const FL = FLOWS.map((F) => { const f = mkFlow(F.pts, F.c); flowG.add(f.im); return f; });
  const _p = new T.Vector3(), _s = new T.Vector3(1, 1, 1), _q0 = new T.Quaternion();
  function flowAt(F, s) {
    s = ((s % F.len) + F.len) % F.len;
    for (let i = 0; i < F.seg.length; i++) { if (s <= F.seg[i] || i === F.seg.length - 1) return _p.copy(F.pts[i]).lerp(F.pts[i + 1], F.seg[i] > 0 ? Math.min(1, s / F.seg[i]) : 0); s -= F.seg[i]; }
    return _p.copy(F.pts[0]);
  }
  let ph = 0;
  function stepFlow() {
    for (const F of FL) { for (let i = 0; i < F.n; i++) { const p = flowAt(F, (i * F.len) / F.n + ph); F.im.setMatrixAt(i, _m.makeTranslation(p.x, p.y, p.z)); } F.im.instanceMatrix.needsUpdate = true; }
  }

  /* ---- малталт, торкрет давхарга, шүрших урсгал ---- */
  let tunG = null, shotM = null, jetIM = null, lblD = null, anD = null;
  const NJ = 90;
  function arcPts(r, h0) { // профиль (z, y): баруун хана → дээвэр → зүүн хана
    const o = [[r, h0], [r, TUN.hw]];
    for (let i = 1; i < 32; i++) { const a = (Math.PI * i) / 32; o.push([r * Math.cos(a), TUN.hw + r * Math.sin(a)]); }
    o.push([-r, TUN.hw], [-r, h0]); return o;
  }
  // шүрших цэгүүд (seed-тэй): дээвэр, ханын нүүрэн хэсэг
  const JT = []; for (let i = 0; i < NJ; i++) { const u = (Math.sin(i * 12.9898) * 43758.5453) % 1, v = (Math.sin(i * 78.233) * 12345.678) % 1;
    const a = Math.PI / 2 + (Math.abs(u) - 0.5) * 1.1, x = TUN.x1 - 0.15 - Math.abs(v) * 1.1; JT.push(new T.Vector3(x, TUN.hw + (TUN.r - 0.02) * Math.sin(a), (TUN.r - 0.02) * Math.cos(a))); }
  const JS = new T.Vector3(NT[0], NT[1], NT[2]);
  function buildTun() {
    if (tunG) return;
    tunG = new T.Group(); tunG.name = "tunnel"; tunG.visible = false; V.root.add(tunG);
    tunG.add(new T.Mesh(K.ribbon(arcPts(TUN.r, 0), TUN.x0, TUN.x1), MT.rock));
    tunG.add(new T.Mesh(new T.ShapeGeometry(K.shape(arcPts(TUN.r, 0))).rotateY(-Math.PI / 2).translate(TUN.x1, 0, 0), MT.rock));
    const jm = new T.MeshStandardMaterial({ color: 0xbdb7aa, roughness: 0.9, metalness: 0 }); jm.userData.own = true;
    jetIM = V.inst(new T.SphereGeometry(0.03, 8, 6), jm, new Array(NJ).fill(0).map(() => ({ pos: [0, -50, 0] }))); jetIM.frustumCulled = false; tunG.add(jetIM);
    anD = new T.Object3D(); tunG.add(anD);
    lblD = label("d", anD, [0, 0, 0], { group: "tun", bg: "#7a3b06", prio: 4, off: [0, -0.4, 0] });
    tunG.traverse((m) => { m.userData.noPick = true; m.userData.noBounds = true; m.userData.noShadow = true; });
    updShot();
  }
  function updShot() {
    if (!tunG) return;
    if (shotM) { tunG.remove(shotM); shotM.geometry.dispose(); }
    const d = calc.d / 1000, x0 = Math.max(TUN.x0, TUN.x1 - calc.L);
    shotM = new T.Mesh(K.ribbon(arcPts(TUN.r - d, Math.min(calc.h0, TUN.hw)), x0, TUN.x1 - 0.01), MT.shot);
    shotM.userData.noPick = true; shotM.userData.noBounds = true; shotM.userData.noShadow = true; tunG.add(shotM);
    if (anD) anD.position.set(x0 + 0.3, TUN.hw + 0.5, -(TUN.r - d) + 0.05);
    try { if (lblD) lblD.set(`d = ${nf(calc.d, 0)} мм, L = ${nf(calc.L, 1)} м — торкрет давхарга`); } catch {}
  }
  let jph = 0;
  function stepJet(dt) {
    if (!jetIM) return;
    jph += dt * 1.7;
    for (let i = 0; i < NJ; i++) { const f = (jph + i / NJ) % 1; _p.copy(JS).lerp(JT[i], f); jetIM.setMatrixAt(i, _m.compose(_p, _q0, _s.setScalar(0.6 + f * 0.8))); }
    jetIM.instanceMatrix.needsUpdate = true;
  }

  /* ---- төлөв, харагдац ---- */
  let xr = false, sys = false, flow = false, tun = false, A = null, visKey = "";
  const calc = { d: 100, L: 3.6, h0: 0.5, rb: 12, Q: 12, acc: 5, cem: 450, Vt: 6 };
  const PR = { d: [30, 200], L: [2, 5], h0: [0, 2], rb: [5, 30], Q: [4, 25], acc: [3, 8], cem: [380, 520], Vt: [3, 8] };
  const RHO_ACC = 1.4;
  const SYS = [["hyd", "#f97316"], ["ecab", "#facc15"], ["hv", "#eab308"], ["cool", "#3b82f6"], ["fuel", "#22c55e"], ["accm", "#a855f7"], ["air", "#38bdf8"]];
  const applySys = () => { for (const [k, c] of SYS) { const m = MT[k]; m.color.set(sys ? c : k === "hv" ? "#2a2d31" : "#1c1e21"); m.emissive.set(sys ? c : "#000000"); m.emissiveIntensity = sys ? 0.22 : 0; } };
  const applyXr = () => {
    if (MT.skin.transparent !== xr) { MT.skin.transparent = xr; MT.skin.opacity = xr ? 0.16 : 1; MT.skin.depthWrite = !xr; MT.skin.needsUpdate = true; }
    V.root.traverse((m) => { if (m.isMesh && m.material === MT.skin) m.userData.noPick = xr; });
  };
  const setGround = () => { try { V.ground({ size: [18, 9], y: 0 }); } catch {} };
  function syncVis() {
    if (!A) return;
    const view = A.mode === "view", ex = A.ex, k = [A.scope, view, ex > 0.12, ex < 0.02, xr, tun].join("|");
    if (k !== visKey) {
      visKey = k;
      try { V.labelGroup("wl", view); V.labelGroup("wi", view && (xr || ex > 0.12)); V.labelGroup("tun", tun && view && ex < 0.02); } catch {}
      if (tunG) tunG.visible = tun && view && ex < 0.02;
      applyXr();
    }
    flowG.visible = flow && view && ex < 0.02;
  }
  function res() {
    const { d, L, h0, rb, Q, acc: k, cem: C, Vt } = calc, R = TUN.r, Hw = TUN.hw;
    const P = 2 * Math.max(0, Hw - h0) + Math.PI * R, Ar = P * L, V0 = (Ar * d) / 1000, Vn = V0 / (1 - rb / 100);
    const tmin = (Vn / Q) * 60, macc = (k / 100) * C * Vn, lacc = macc / RHO_ACC, qacc = ((k / 100) * C * Q) / RHO_ACC / 60, nt = Math.ceil(Vn / Vt - 1e-9);
    return { P, Ar, V0, Vn, waste: Vn - V0, tmin, macc, lacc, qacc, nt };
  }
  function calcHtml() {
    const r = res(), { d, L, h0, rb, Q, acc: k, cem: C, Vt } = calc;
    return `<b>Шүрших гадаргуу</b> (загварын малталт: өргөн ${nf(2 * TUN.r, 1)} м, ханын өндөр ${nf(TUN.hw, 1)} м, хагас дугуй дээвэр R = ${nf(TUN.r, 1)} м)<br>`
      + `Периметр (h₀ = ${nf(h0, 1)} м-ээс дээш): P = 2·(H<sub>х</sub> − h₀) + π·R = <b>${nf(r.P, 2)} м</b>; талбай S = P·L = ${nf(r.P, 2)} × ${nf(L, 1)} = <b>${nf(r.Ar, 1)} м²</b><br>`
      + `<b>Торкретын эзэлхүүн</b>: V₀ = S·d = ${nf(r.Ar, 1)} × ${nf(d / 1000, 3)} = <b>${nf(r.V0, 2)} м³</b> (байрандаа)<br>`
      + `Ойлтын алдагдал ρ = ${nf(rb, 0)} %: V = V₀ / (1 − ρ) = <b>${nf(r.Vn, 2)} м³</b> бетон шаардлагатай; ойж унах ${nf(r.waste, 2)} м³<br>`
      + `<b>Шүрших хугацаа</b>: t = V / Q = ${nf(r.Vn, 2)} / ${nf(Q, 0)} м³/ц = <b>${nf(r.tmin, 0)} мин</b> (цэвэр шүршилт)<br>`
      + `<b>Хурдасгагч</b> (цементийн жингийн ${nf(k, 1)} %, C = ${nf(C, 0)} кг/м³): m = k·C·V = ${nf(r.macc, 0)} кг ≈ <b>${nf(r.lacc, 0)} л</b> (ρ = ${nf(RHO_ACC, 1)} кг/л); `
      + `тунлагч насосны урсгал k·C·Q/ρ = <b>${nf(r.qacc, 2)} л/мин</b><br>`
      + `<b>Тээврийн холигч</b> (${nf(Vt, 1)} м³): ⌈V / V<sub>т</sub>⌉ = <b>${r.nt} ачаа</b><br>Хэмжээ, тун — сургалтын утга; бодит зузаан, хурдасгагчийн тунг бэхэлгээний паспорт, лабораторийн туршилтаар тогтооно.`;
  }

  A = KA.create(V, X, {
    scopes: SCOPES, seed: 17, title: TITLE, level: "Засвар үйлчилгээ — сургалтын загвар", defectRate: 0.25, minDefects: 2,
    intro: "«Задралын зэрэг»-ээр машиныг задалж, эд анги дээр дарж нэр, үүргийг уншаарай. «Задлах дасгал» — бетон шугамын даралт гаргах, " +
      "LOTO зэрэг аюулгүй байдлын ажилбар ба хэмжилт, «Угсрах дасгал» — буцааж угсрах. Бүх норм — сургалтын утга.",
    onChange(ev) {
      if (ev.type === "scope") { setGround(); visKey = ""; }
      if (ev.type === "explode" && ev.t > 0.05) X.step(0);
      if (ev.type === "done") X.step(ev.mode === "strip" ? 1 : 2);
      if (ev.type === "mode" || ev.type === "scope" || ev.type === "sync" || ev.type === "explode") syncVis();
    },
  });
  setGround(); applySys(); syncVis();

  return {
    title: TITLE,
    goal: "Далд уурхайн торкрет шүршигч машины хугалагдах тээвэрлэгч, гидростатик дамжуулга, бетон насос (бункер, S хоолой, цилиндр), хурдасгагч-агаар-угаалгын систем, шүршигч сум ба хошуу, цахилгаан ба кабиныг " +
      "аюулгүй байдлын ажилбартай нь зөв дарааллаар задалж-угсран, засварын хэмжилтийг нормтой харьцуулж шийдвэр гаргах; торкретын эзэлхүүн, ойлт, хурдасгагчийн тун, шүрших хугацааг тооцох.",
    kit: ["Торкрет шүршигч машины сургалтын 3D загвар", "LOTO иж бүрдэл: цоож, шошго, хүчдэл заагч", "Цэвэрлэх бөмбөг, бөмбөг барих сав, угаах буу", "Кран, дүүжлүүр, домкрат, тулгуур стенд, сумны тулгуур",
      "Хэмжих хэрэгсэл: хэт авиан зузаан хэмжигч, нутромер, щуп, микрометр, манометр", "Мегомметр, мультиметр, дулааны камер", "Хамгаалах шил, химийн бээлий (хурдасгагч)"],
    theory: `<h4>Зориулалт</h4><p>Торкрет (шүршмэл бетон) шүршигч машин нь далд малталтын хана, дээврийг 50–150 мм зузаан бетон давхаргаар хурдан бэхэлнэ. Тээврийн холигч бетоныг арын <b>бункер</b>-т буулгаж,
<b>бетон насос</b> түүнийг шугамаар <b>хошуу</b> руу шахна; хошуунд <b>шахсан агаар</b> бетоныг цацаж, <b>хурдасгагч</b> хэдхэн минутад барьцалдуулна (нойтон аргын шүршилт).</p>
<h4>Бетон насос</h4><p>Хоёр <b>тээвэрлэх цилиндр</b>-ийн поршенийг <b>хөтлөгч гидроцилиндр</b> ээлжлэн хөдөлгөнө: нэг нь бункерээс сорох зуур нөгөө нь шахна. <b>S хоолой</b> шахаж буй цилиндрийн аманд шилжиж,
бетоныг <b>гаралтын тохой</b> → шугам руу чиглүүлнэ. Цилиндрийн хоорондох <b>усны хайрцаг</b> поршенийг угааж, хөргөнө. Насосыг шүрших үед уурхайн 1000 В сүлжээнээс тэжээгдэх <b>цахилгаан мотор</b> хөдөлгөнө.</p>
<h4>Тээвэрлэгч</h4><p>Хугалагдах рам, хоёр хөтлөх гүүр. Дизель нь <b>гидростатик насос</b>-ыг эргүүлж, <b>явах гидромотор</b> →
<b>хуваарилах хайрцаг</b> → кардан → гүүр замаар машиныг хөдөлгөнө (хурдны хайрцаггүй, шатлалгүй хурд).</p>
<h4>Аюулгүй байдлын ажилбар</h4><p>Бетон шугамд даралт үлдэж болох тул <b>шугамын даралтыг гаргаж</b>, цэвэрлэх бөмбөг явуулсны дараа л хавчаарыг онгойлгоно. Бусад: дугуйн шаантаг, нугасны түгжээ, тулгуур стенд;
<b>LOTO</b> ба хүчдэл байхгүйг шалгах; аккумуляторын гол таслуур; гидравлик, шахсан агаарын даралт гаргах; хурдасгагчийн шугамыг угаах (химийн хамгаалалт); сумыг тээврийн байрлалд буулгах.</p>
<h4>Тооцоо</h4><p>Шүрших периметр <b>P = 2·(H<sub>х</sub> − h₀) + π·R</b>, талбай <b>S = P·L</b>, байрандаа эзэлхүүн <b>V₀ = S·d</b>. Ойлтоор <b>ρ</b> хувь нь унах тул шаардлагатай бетон <b>V = V₀/(1 − ρ)</b>.
Шүрших хугацаа <b>t = V/Q</b>. Хурдасгагч <b>m = k·C·V</b> (k — цементийн жингийн хувь), тунлагч насосны урсгал <b>k·C·Q/ρ<sub>х</sub></b>. Тээврийн холигчийн ачааны тоо <b>⌈V/V<sub>т</sub>⌉</b>.</p>
<h4>Засвар үйлчилгээний хэмжилт</h4><p>S хоолойн элэгдлийн завсар, тээвэрлэх цилиндрийн диаметр, шугам ба тохойн ханын зузаан, хошууны диаметр, азот/агаарын даралт, тусгаарлагч, моментыг нормтой харьцуулж
<b>Тэнцсэн / Засварлах / Солих</b> гэж шийднэ.</p>
<p><b>Хэмжээ, норм — сургалтын утга; үйлдвэрлэгчийн албан ёсны өгөгдөл, засварын гарын авлага биш.</b> Бодит засварт тухайн машины баримт бичиг, уурхайн журмыг мөрдөнө.</p>`,
    safety: "Бетон шугамд даралт үлдэж болно: насосыг урвуу горимд ажиллуулж даралтыг гаргаж, манометр 0 заасны дараа л хавчаарыг онгойлгоно; цэвэрлэх бөмбөгийн гарах аманд хүн зогсохгүй. " +
      "Тэжээлийн кабелийг салгаж LOTO түгжиж, хүчдэл байхгүйг шалгана. Хурдасгагч арьс, нүдийг түлдэг — хамгаалах шил, химийн бээлий өмсөнө. Өргөсөн сум, бункерийн сараалж онгорхой үед хутгагчид гар хүргэхгүй; " +
      "өргөсөн сумны доор зогсохгүй, тулгуур тавина.",
    steps: ["«Ажлын байр»-аа сонгож «Задралын зэрэг»-ээр задлан, эд анги бүрийн нэр, үүргийг уншина; «Тунгалаг их бие», «Системийг өнгөөр ялгах», «Урсгалын анимаци»-г ашиглана",
      "«Задлах дасгал»: бетон шугамын даралт гаргах, LOTO, гидравлик ба агаарын даралт бууруулах ажилбарыг эхэлж хийгээд зөв дарааллаар салгаж, хэмжилтийг нормтой харьцуулна",
      "«Угсрах дасгал»: эсрэг дарааллаар угсарч, угсралтын дараах хэмжилтийг (даралт, тусгаарлагч, тун) шийднэ",
      "«Малталт ба торкрет давхарга»-ыг асааж d, L, h₀-ыг өөрчилж шүршилтийг харна",
      "«Торкрет, хурдасгагчийг тооцох»: эзэлхүүн, ойлт, шүрших хугацаа, хурдасгагчийн тун, тээврийн ачааны тоо"],
    params: [...A.params(),
      { k: "xr", n: "Тунгалаг их бие (рам, бүрээс)", bool: true, v: false },
      { k: "sys", n: "Системийг өнгөөр ялгах", bool: true, v: false },
      { k: "flow", n: "Урсгалын анимаци (бетон, хурдасгагч, агаар, тос, тог)", bool: true, v: false },
      { k: "tun", n: "Малталт ба торкрет давхарга", bool: true, v: false },
      { k: "d", n: "Торкретын зузаан d", u: "мм", min: 30, max: 200, step: 5, v: 100 },
      { k: "L", n: "Шүрших урт L", u: "м", min: 2, max: 5, step: 0.1, v: 3.6 },
      { k: "h0", n: "Шүршилтийн доод өндөр h₀", u: "м", min: 0, max: 2, step: 0.1, v: 0.5 },
      { k: "rb", n: "Ойлтын алдагдал ρ", u: "%", min: 5, max: 30, step: 1, v: 12 },
      { k: "Q", n: "Насосны гаралт Q", u: "м³/ц", min: 4, max: 25, step: 1, v: 12 },
      { k: "acc", n: "Хурдасгагчийн тун k", u: "%", min: 3, max: 8, step: 0.5, v: 5 },
      { k: "cem", n: "Цементийн агуулга C", u: "кг/м³", min: 380, max: 520, step: 10, v: 450 },
      { k: "Vt", n: "Тээврийн холигчийн багтаамж", u: "м³", min: 3, max: 8, step: 0.5, v: 6 }],
    actions: [...A.actions(), { k: "calc", n: "Торкрет, хурдасгагчийг тооцох", icon: "check" }],
    chart: A.chart, cols: A.cols,
    reset() { A.reset(); X.result(null); visKey = ""; syncVis(); },
    onParam(k, v) {
      if (A.onParam(k, v)) { syncVis(); return; }
      if (k === "xr") { xr = !!v; visKey = ""; syncVis(); }
      else if (k === "sys") { sys = !!v; applySys(); if (sys) X.note("Өнгө: гидравлик — улбар шар, цахилгаан — шар, хурдасгагч — ягаан, агаар — цайвар цэнхэр, ус — цэнхэр, түлш — ногоон"); }
      else if (k === "flow") { flow = !!v; syncVis(); }
      else if (k === "tun") { tun = !!v; if (tun) { buildTun(); X.step(3); } visKey = ""; syncVis(); }
      else if (PR[k]) { const x = +v; if (Number.isFinite(x)) calc[k] = clamp(x, PR[k][0], PR[k][1]); if (k === "d" || k === "L" || k === "h0") updShot(); }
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
      A.tick(dt); syncVis(); ph += dt * 0.9;
      if (flowG.visible) stepFlow();
      if (tunG && tunG.visible) stepJet(dt);
    },
    read() {
      const r = res();
      return [...A.read(), ["Шүрших талбай S", nf(r.Ar, 1), "м²"], ["Торкрет (байрандаа) V₀", nf(r.V0, 2), "м³"], ["Шаардлагатай бетон V", nf(r.Vn, 2), "м³"],
        ["Шүрших хугацаа", nf(r.tmin, 0), "мин"], ["Хурдасгагч", nf(r.lacc, 0), "л"], ["Тунлагч насосны урсгал", nf(r.qacc, 2), "л/мин"], ["Тээврийн ачаа", String(r.nt), "ш"]];
    },
    busy: () => A.busy(),
    snap: () => ({ ...A.snap(), c: { ...calc }, o: [xr, sys, flow, tun].map((x) => (x ? 1 : 0)) }),
    load(s) {
      A.load(s);
      if (s && s.c && typeof s.c === "object") for (const k of Object.keys(PR)) { const x = +s.c[k]; if (Number.isFinite(x)) calc[k] = clamp(x, PR[k][0], PR[k][1]); }
      if (s && Array.isArray(s.o) && s.o.length === 4) { [xr, sys, flow, tun] = s.o.map((x) => x === 1 || x === true); if (tun) buildTun(); }
      applySys(); updShot(); visKey = ""; syncVis();
    },
    dispose() {
      try { A.dispose(); } catch (err) { console.error(err); }
      for (const l of labels) try { l.remove(); } catch {}
      const seen = new Set();
      V.root.traverse((m) => {
        if (m.geometry && !seen.has(m.geometry)) { seen.add(m.geometry); m.geometry.dispose(); }
        for (const x of [].concat(m.material || [])) if (x && x.userData && x.userData.own && !seen.has(x)) { seen.add(x); x.dispose(); }
      });
      for (const x of Object.values(MT)) if (x && x.userData && x.userData.own && !seen.has(x)) { seen.add(x); x.dispose(); }
      for (const L of GC.values()) for (const [geo] of L) if (!seen.has(geo)) { seen.add(geo); geo.dispose(); }
      GC.clear();
      if (!seen.has(fGeo)) fGeo.dispose();
      V.dispose();
    },
  };
}

L.sim("usp", (X) => lab(X));
})();
