/* surgalt.mn — Лаборатори «Бетон, материал тээврийн машин (касеттай)»: далд уурхайн хугалагдах тээвэрлэгч ба солигддог касетыг
   (бетон холигч бөмбөр / материалын тавцан) бүх үе шатаар задалж угсрах, засварын хэмжилт, тээврийн мөчлөг ба бетоны хадгалах хугацааны тооцоо (uut.utimec).
   3D — SGPro (lab-pro.js, three r187); задлах/угсрах — SGProAsm (lab-pro-asm.js).
   Ажлын байр: A Тээвэрлэгч · B Хөдөлгүүр, дамжуулга · C Бетон холигч бөмбөр (касет) · D Цахилгаан, кабин · E Касет солих: материалын тавцан.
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
const R0 = 0.66, TW = 0.38, TZ = 0.95, RIM = 0.32, AXF = 3.25, AXR = -3.4;
const FF = { x0: 0.38, x1: 4.2, hw: 0.56, y0: 0.8, y1: 1.12 }, RF = { x0: -5.5, x1: -0.38, hw: 0.6, y0: 0.8, y1: 1.14 };
const HU = 1.0, HL = 0.5;
const CAB = { x0: 2.3, x1: 3.7, z0: -1.05, z1: -0.05, y0: 1.45, y1: 2.78 };
const HX0 = 0.5, HX1 = 2.05;
// бөмбөр: урд тулгуур цэг DF, тэнхлэгийн чиглэл DU (арагшаа өгсөнө), s — тэнхлэгийн дагуух зай
const DF = [-1.0, 2.1, 0], DRUN = [-3.85, 0.5], DLEN0 = Math.hypot(DRUN[0], DRUN[1]), DU = [DRUN[0] / DLEN0, DRUN[1] / DLEN0, 0];
const DS = (s) => add3(DF, DU, s);
const DOWN = [-DU[1], DU[0], 0]; // тэнхлэгт перпендикуляр, доош чиглэсэн
const DRUMP = [[0.001, -0.02], [0.3, -0.02], [0.4, 0.0], [0.75, 0.45], [0.75, 1.7], [0.4, 3.55], [0.36, 3.9], [0.34, 3.9], [0.38, 3.55], [0.73, 1.7], [0.73, 0.46], [0.39, 0.02], [0.001, 0.0]];
const SR = 3.0, RR = 0.54, ROLLR = 0.09;
const ROLLC = (s) => { const c = DS(SR), d = (RR + 0.02 + ROLLR); return [c[0] + DOWN[0] * d * Math.cos(0.61), c[1] + DOWN[1] * d * Math.cos(0.61), s * d * Math.sin(0.61)]; };
const MOUTH = DS(3.9);
const DECK = { x0: -5.4, x1: -0.75, y: 1.47, hw: 1.05 };
const TLK = [[-0.95, -0.5], [-0.95, 0.5], [-5.2, -0.5], [-5.2, 0.5]];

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
    skin: std(0x2f6db5, 0.48, 0.3),
    body: P("#2f6db5", 0.46, 0.3, 0.12), drumP: P("#e9e7e0", 0.42, 0.25, 0.15), dark: P("#33373c", 0.55, 0.35, 0.05), grey: P("#8d949b", 0.5, 0.35, 0.05),
    eng: P("#3b3f45", 0.5, 0.4, 0.06), mot: P("#5b6168", 0.5, 0.35, 0.06), cabP: P("#d7dad6", 0.5, 0.25, 0.06), rim: P("#3a3e43", 0.5, 0.4, 0.05), red: P("#c0262d", 0.45, 0.3, 0.1),
    yel: P("#f2b705", 0.45, 0.3, 0.1),
    cast: M.cast("#5e646a"), steel: M.steel(), iron: M.metal("#55595d", 0.55), chrome: M.chrome(), alu: M.alu(), rad: M.metal("#a3a9ad", 0.38),
    tire: M.rubber(), black: M.plastic("#17191c", 0.6), lamp: M.plastic("#eef1f3", 0.25), amber: M.plastic("#f59e0b", 0.35), tag: M.plastic("#facc15", 0.4),
    wood: M.plastic("#9a6b3f", 0.8), strapM: M.plastic("#f97316", 0.6), poly: M.plastic("#22303c", 0.55), blue: M.plastic("#2563eb", 0.4),
    lens: M.glass({ tint: "#bcd7e6", opacity: 0.35 }),
    lit: std(0xffffff, 0.3, 0, { emissive: 0xfff1d0, emissiveIntensity: 0.9 }),
    hyd: std(0x1c1e21, 0.62, 0.05), ecab: std(0x1c1e21, 0.62, 0.05), cool: std(0x1c1e21, 0.62, 0.05), fuel: std(0x1c1e21, 0.62, 0.05), wat: std(0x1c1e21, 0.62, 0.05),
    prop: P("#f0b41c", 0.45, 0.3, 0.1),
  };
}

/* ======================= бүрэлдэхүүн: түлхүүр → дүүргэгч (дэлхийн координат) ======================= */
const DRUM_PC = ["_dcas", "drum", "roll1", "roll2", "dred", "dmotor", "ctrlv", "dhose", "chute", "chcyl", "lhop"];
const PLAT_PC = ["deck", "stakes", "pal1", "pal2", "strap"];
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

  /* ---- рам (суурь) ---- */
  PC._frame = (b) => {
    const S = MT.skin, D = MT.dark;
    for (const F of [FF, RF]) {
      const xc = (F.x0 + F.x1) / 2, l = F.x1 - F.x0, yc = (F.y0 + F.y1) / 2, h = F.y1 - F.y0;
      for (const s of [-1, 1]) B(b, S, l, h, 0.05, xc, yc, s * F.hw, 0.014);
    }
    BB(b, S, HX1, FF.x1, FF.y1 - 0.03, FF.y1, -FF.hw - 0.025, FF.hw + 0.025, 0.008);
    for (const x of [2.3, 3.9]) B(b, D, 0.06, 0.28, 2 * FF.hw, x, 0.96, 0, 0.008);
    for (const x of [-1.2, -2.4, -4.4, -5.3]) B(b, D, 0.06, 0.28, 2 * RF.hw, x, 0.97, 0, 0.008);
    BB(b, D, RF.x0 - 0.08, RF.x0 + 0.02, 0.6, 1.0, -0.7, 0.7, 0.02);
    for (const s of [-1, 1]) { BB(b, S, FF.x0, FF.x0 + 0.08, 0.4, FF.y1, s * 0.22 - 0.03, s * 0.22 + 0.03); BB(b, S, RF.x1 - 0.08, RF.x1, 0.42, RF.y1, s * 0.24 - 0.03, s * 0.24 + 0.03); }
    for (const y of [HU, HL]) {
      for (const s of [-1, 1]) b.add(S, K.ext(K.shape(stad(FF.x0 + 0.08, 0.2, -1)), 0.04, 0.004), K.mat([0, y + s * 0.085, 0]).multiply(K.XZ));
      b.add(S, K.ext(K.shape(stad(RF.x1 - 0.08, 0.16, 1)), 0.1, 0.004), K.mat([0, y, 0]).multiply(K.XZ));
    }
    for (const s of [-1, 1]) { B(b, D, 0.12, 0.16, 0.08, 0.84, 0.95, s * 0.5); B(b, D, 0.12, 0.16, 0.08, -0.8, 0.95, s * 0.53); }
    // касетын холбох төмөр зам ба эргүүлэг түгжээний суурь
    for (const s of [-1, 1]) BB(b, MT.steel, -5.4, -0.7, RF.y1, RF.y1 + 0.1, s * 0.45 - 0.06, s * 0.45 + 0.06, 0.008);
    for (const [x, z] of TLK) BB(b, D, x - 0.1, x + 0.1, RF.y1 - 0.06, RF.y1 + 0.02, z - 0.12, z + 0.12, 0.01);
    // кабины тулгуур, усны савны тавиур
    for (const x of [CAB.x0 + 0.05, CAB.x1 - 0.05]) for (const z of [CAB.z0 + 0.08, CAB.z1 - 0.05]) BB(b, D, x - 0.04, x + 0.04, FF.y1, CAB.y0, z - 0.04, z + 0.04, 0.006);
    BB(b, D, 2.3, 3.55, 1.41, 1.45, 0.05, 0.95, 0.006); for (const x of [2.35, 3.5]) BB(b, D, x - 0.03, x + 0.03, FF.y1, 1.41, 0.9, 0.96, 0.004);
    BB(b, D, CAB.x0 - 0.3, CAB.x0 + 0.02, CAB.y0 - 0.04, CAB.y0, CAB.z0, CAB.z0 + 0.4, 0.006);
    for (const x of [2.05, 2.36]) BB(b, MT.body, x - 0.018, x + 0.018, 0.45, 1.45, -1.12, -1.08, 0.005);
    for (const y of [0.55, 0.85, 1.15]) BB(b, D, 2.05, 2.36, y - 0.014, y + 0.014, -1.14, -1.04, 0.004);
    // түлш, батарейн тавиур
    for (const s of [-1, 1]) BB(b, D, 0.58, 1.9, 0.54, 0.58, s * 0.62, s * 1.0, 0.006);
  };

  /* ---- A: явах анги ---- */
  const W2 = TW / 2;
  const TP = [[RIM + 0.015, -W2 + 0.03], [RIM + 0.05, -W2 + 0.005], [R0 - 0.12, -W2 - 0.008], [R0 - 0.045, -W2 + 0.02], [R0 - 0.008, -W2 + 0.07], [R0 - 0.008, W2 - 0.07],
    [R0 - 0.045, W2 - 0.02], [R0 - 0.12, W2 + 0.008], [RIM + 0.05, W2 - 0.005], [RIM + 0.015, W2 - 0.03], [RIM + 0.015, -W2 + 0.03]];
  const RP = [[RIM - 0.035, -W2 + 0.01], [RIM + 0.03, -W2 + 0.01], [RIM + 0.03, -W2 + 0.03], [RIM, -W2 + 0.04], [RIM, W2 - 0.04], [RIM + 0.03, W2 - 0.03], [RIM + 0.03, W2 - 0.01],
    [RIM - 0.035, W2 - 0.01], [RIM - 0.035, -W2 + 0.01]];
  function wheel(b, x, s) {
    const z = s * TZ, at = (g) => g.rotateX(Math.PI / 2).translate(x, R0, z);
    b.add(MT.tire, at(K.lathe(TP, 48))); b.add(MT.yel, at(K.lathe(RP, 40)));
    const holes = [K.circ(0, 0, 0.1, 18)].concat([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => K.circ(0.21 * Math.cos((i * TAU) / 10), 0.21 * Math.sin((i * TAU) / 10), 0.025, 10)));
    b.add(MT.yel, K.ext(K.shape(K.circ(0, 0, RIM - 0.03, 36), holes), 0.025, 0.003).translate(x, R0, z));
    // блок хээ (тэгш хэмтэй)
    const N = hi ? 30 : 18;
    for (let i = 0; i < N; i++) for (const sd of [-1, 1]) {
      const a = ((i + (sd > 0 ? 0.5 : 0)) * TAU) / N;
      b.add(MT.tire, K.box(0.09, 0.03, 0.12).translate(0, R0 + 0.006, sd * 0.09).rotateZ(a).translate(x, R0, z));
    }
  }
  PC.wheel1 = (b) => wheel(b, AXF, -1); PC.wheel2 = (b) => wheel(b, AXF, 1); PC.wheel3 = (b) => wheel(b, AXR, -1); PC.wheel4 = (b) => wheel(b, AXR, 1);
  function axle(b, x, rear) {
    const s0 = rear ? 1 : -1, C = MT.cast;
    b.add(C, K.lathe([[0.001, -0.3], [0.2, -0.29], [0.29, -0.17], [0.31, 0], [0.29, 0.17], [0.2, 0.29], [0.001, 0.3]], 28).rotateX(Math.PI / 2).translate(x, R0, 0));
    CX(b, C, 0.13, 0.3, x + s0 * 0.42, R0 + 0.03, 0, 18); CX(b, MT.dark, 0.15, 0.04, x + s0 * 0.58, R0 + 0.03, 0, 18);
    for (const s of [-1, 1]) {
      CZ(b, C, 0.12, 0.44, x, R0, s * 0.5, 18); CZ(b, MT.dark, 0.25, 0.06, x, R0, s * 0.68, 28); CZ(b, C, 0.22, 0.14, x, R0, s * 0.8, 28); CZ(b, MT.dark, 0.15, 0.06, x, R0, s * 0.9, 24);
      for (let i = 0; i < 10; i++) { const a = (i * TAU) / 10; CZ(b, MT.steel, 0.02, 0.05, x + 0.21 * Math.cos(a), R0 + 0.21 * Math.sin(a), s * (TZ + 0.035), 6); }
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
  PC.fend = (b) => {
    const fen = [];
    for (let i = 0; i <= 16; i++) { const a = 0.3 + ((Math.PI - 0.6) * i) / 16; fen.push([(R0 + 0.1) * Math.cos(a), (R0 + 0.1) * Math.sin(a)]); }
    for (let i = 16; i >= 0; i--) { const a = 0.3 + ((Math.PI - 0.6) * i) / 16; fen.push([(R0 + 0.07) * Math.cos(a), (R0 + 0.07) * Math.sin(a)]); }
    const fg = K.ext(K.shape(fen), TW + 0.1, 0.004);
    for (const x of [AXF, AXR]) for (const s of [-1, 1]) {
      b.add(MT.skin, fg.clone().translate(x, R0, s * TZ)); const hw = x > 0 ? FF.hw : RF.hw;
      B(b, MT.dark, 0.06, 0.24, 0.75 - hw, x, 1.22, (s * (hw + 0.75)) / 2, 0.008);
      B(b, MT.black, 0.5, 0.3, 0.012, x - Math.sign(x) * (R0 + 0.05), 0.55, s * TZ, 0.004);
    }
    fg.dispose();
  };
  PC.tow = (b) => {
    BB(b, MT.yel, FF.x1, FF.x1 + 0.12, 0.62, 1.1, -0.78, 0.78, 0.02); for (let i = 0; i < 5; i++) B(b, MT.black, 0.01, 0.08, 0.16, FF.x1 + 0.125, 0.86, -0.6 + i * 0.3, 0.002);
    CY(b, MT.steel, 0.035, 0.28, FF.x1 + 0.08, 0.8, 0, 12); BB(b, MT.dark, FF.x1 + 0.02, FF.x1 + 0.2, 0.68, 0.72, -0.1, 0.1, 0.006); BB(b, MT.dark, FF.x1 + 0.02, FF.x1 + 0.2, 0.88, 0.92, -0.1, 0.1, 0.006);
  };

  /* ---- B: хөдөлгүүр, дамжуулга ---- */
  PC.hood = (b) => {
    const S = MT.skin, xc = (HX0 + HX1) / 2, l = HX1 - HX0;
    B(b, S, l, 0.04, 1.28, xc, 1.95, 0, 0.015);
    for (const s of [-1, 1]) B(b, S, l, 0.83, 0.04, xc, 1.535, s * 0.62, 0.012);
    for (const x of [HX0, HX1]) B(b, S, 0.04, 0.83, 1.24, x, 1.535, 0, 0.012);
    for (let i = 0; i < 7; i++) B(b, MT.dark, 0.02, 0.03, 0.9, HX0 - 0.02, 1.2 + i * 0.09, 0, 0.004);
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) B(b, MT.dark, 0.5, 0.03, 0.02, 0.9, 1.35 + i * 0.08, s * 0.645, 0.004);
    for (const s of [-1, 1]) { TOR(b, MT.steel, 0.045, 0.012, "x", 0.75, 2.0, s * 0.45); TOR(b, MT.steel, 0.045, 0.012, "x", 1.8, 2.0, s * 0.45); }
  };
  PC.eng = (b) => {
    const E = MT.eng, x0 = 0.85, x1 = 1.75, xc = (x0 + x1) / 2, l = x1 - x0;
    B(b, MT.cast, l - 0.1, 0.14, 0.38, xc, 0.79, 0, 0.02); B(b, E, l, 0.44, 0.46, xc, 1.08, 0, 0.03); B(b, E, l - 0.04, 0.16, 0.48, xc, 1.38, 0, 0.02);
    B(b, MT.grey, l - 0.1, 0.09, 0.34, xc, 1.5, 0, 0.02);
    for (let i = 0; i < 6; i++) CY(b, MT.dark, 0.014, 0.04, x0 + 0.1 + i * 0.14, 1.56, 0, 8);
    B(b, E, l - 0.1, 0.12, 0.1, xc, 1.32, 0.29, 0.02);
    HOSE(b, MT.iron, [[1.6, 1.3, -0.27], [1.3, 1.31, -0.29], [1.1, 1.38, -0.31]], 0.04, 20);
    b.add(E, K.lathe([[0.18, 0], [0.26, 0.02], [0.26, 0.12], [0.18, 0.14]], 32).rotateZ(-Math.PI / 2).translate(x1 - 0.12, 1.05, 0));
    CX(b, MT.steel, 0.1, 0.05, x0 - 0.02, 0.98, 0, 24); CX(b, MT.steel, 0.085, 0.05, x0 - 0.02, 1.25, 0, 24);
    HOSE(b, MT.black, [[x0 - 0.02, 0.88, 0], [x0 - 0.02, 0.98, 0.105], [x0 - 0.02, 1.25, 0.09], [x0 - 0.02, 1.335, 0], [x0 - 0.02, 1.25, -0.09], [x0 - 0.02, 0.98, -0.105], [x0 - 0.02, 0.88, 0]], 0.01, 36);
    CY(b, MT.cabP, 0.05, 0.16, 1.5, 0.98, 0.29, 16);
    for (const x of [x0 + 0.12, x1 - 0.1]) for (const s of [-1, 1]) { B(b, MT.black, 0.12, 0.08, 0.1, x, 0.86, s * 0.3, 0.01); B(b, MT.dark, 0.1, 0.04, 0.3, x, 0.88, s * 0.45, 0.006); }
  };
  PC.turbo = (b) => {
    const x = 1.05, y = 1.5, z = -0.34;
    TOR(b, MT.iron, 0.07, 0.04, "x", x + 0.08, y, z); CX(b, MT.iron, 0.065, 0.08, x + 0.08, y, z, 18);
    TOR(b, MT.alu, 0.075, 0.037, "x", x - 0.08, y, z); CX(b, MT.alu, 0.07, 0.08, x - 0.08, y, z, 18); CX(b, MT.cast, 0.045, 0.1, x, y, z, 14);
  };
  PC.air = (b) => {
    CX(b, MT.dark, 0.11, 0.5, 1.45, 1.72, 0.3, 28); for (const d of [-0.25, 0.25]) CX(b, MT.black, 0.116, 0.035, 1.45 + d, 1.72, 0.3, 28);
    CY(b, MT.dark, 0.045, 0.32, 1.92, 1.97, 0.3, 16); CY(b, MT.black, 0.075, 0.06, 1.92, 2.15, 0.3, 20);
    HOSE(b, MT.black, [[1.7, 1.72, 0.3], [1.85, 1.74, 0.3], [1.92, 1.82, 0.3]], 0.04, 12);
    HOSE(b, MT.black, [[1.2, 1.72, 0.3], [0.95, 1.66, 0.1], [0.95, 1.56, -0.25], [0.97, 1.5, -0.34]], 0.04, 24);
  };
  PC.dpf = (b) => {
    CX(b, MT.steel, 0.12, 0.5, 1.4, 1.72, -0.3, 28); for (const d of [-0.25, 0.25]) CX(b, MT.iron, 0.125, 0.03, 1.4 + d, 1.72, -0.3, 28);
    HOSE(b, MT.iron, [[1.13, 1.5, -0.34], [1.12, 1.62, -0.32], [1.16, 1.72, -0.3]], 0.04, 16);
    HOSE(b, MT.iron, [[1.65, 1.72, -0.3], [1.82, 1.76, -0.35], [1.9, 1.9, -0.4], [1.9, 2.25, -0.4]], 0.04, 20); CY(b, MT.dark, 0.046, 0.05, 1.9, 2.26, -0.4, 14);
  };
  PC.rad = (b) => {
    const x = 0.6;
    B(b, MT.rad, 0.08, 0.78, 1.0, x, 1.4, 0, 0.005); B(b, MT.dark, 0.12, 0.07, 1.08, x, 1.82, 0, 0.01); B(b, MT.dark, 0.12, 0.07, 1.08, x, 0.98, 0, 0.01);
    for (const s of [-1, 1]) B(b, MT.dark, 0.12, 0.92, 0.05, x, 1.4, s * 0.54, 0.01);
    const n = hi ? 14 : 7; for (let i = 0; i < n; i++) B(b, MT.dark, 0.012, 0.76, 0.012, x - 0.045, 1.4, -0.46 + (i * 0.92) / (n - 1), 0);
    b.add(MT.dark, K.lathe([[0.3, -0.04], [0.32, -0.04], [0.32, 0.04], [0.3, 0.04], [0.3, -0.04]], 40).rotateZ(-Math.PI / 2).translate(0.68, 1.27, 0));
    HOSE(b, MT.cool, [[x + 0.05, 1.75, 0.3], [0.7, 1.62, 0.22], [0.84, 1.46, 0.12]], 0.03, 16); HOSE(b, MT.cool, [[x + 0.05, 1.02, -0.3], [0.72, 0.98, -0.22], [0.86, 1.02, -0.14]], 0.03, 16);
  };
  PC.fan = (b) => {
    const x = 0.74, y = 1.27;
    CX(b, MT.dark, 0.06, 0.08, x, y, 0, 18); CX(b, MT.steel, 0.06, 0.04, x + 0.06, y, 0, 18);
    for (let i = 0; i < 7; i++) b.add(MT.black, K.box(0.012, 0.2, 0.08).rotateY(0.45).translate(0, 0.16, 0).rotateX((i * TAU) / 7).translate(x, y, 0));
  };
  PC.ftank = (b) => {
    BB(b, MT.dark, 0.6, 1.85, 0.58, 1.08, 0.64, 0.98, 0.03); CY(b, MT.dark, 0.045, 0.08, 1.6, 1.12, 0.85, 16); CY(b, MT.black, 0.06, 0.03, 1.6, 1.17, 0.85, 16);
    HOSE(b, MT.fuel, [[1.2, 0.62, 0.64], [1.3, 0.76, 0.45], [1.5, 0.9, 0.33]], 0.012, 16); HOSE(b, MT.fuel, [[1.1, 0.64, 0.64], [1.2, 0.8, 0.42], [1.4, 0.94, 0.31]], 0.01, 16);
  };
  PC.conv = (b) => { b.add(MT.cast, K.lathe([[0.12, 0], [0.25, 0.03], [0.25, 0.18], [0.2, 0.23]], 32).rotateZ(-Math.PI / 2).translate(1.76, 1.05, 0)); CX(b, MT.dark, 0.1, 0.04, 1.99, 1.05, 0, 20); };
  PC.gbox = (b) => {
    BB(b, MT.cast, 1.98, 2.42, 0.45, 1.0, -0.28, 0.28, 0.04); BB(b, MT.dark, 2.02, 2.38, 1.0, 1.06, -0.2, 0.2, 0.01);
    CX(b, MT.dark, 0.09, 0.05, 2.44, 0.6, 0, 20); CX(b, MT.dark, 0.08, 0.05, 1.96, 0.55, 0, 20); CY(b, MT.grey, 0.06, 0.2, 2.3, 1.12, 0.22, 16);
    for (const s of [-1, 1]) B(b, MT.black, 0.12, 0.06, 0.2, 2.2, 0.48, s * 0.4, 0.01);
  };
  PC.park = (b) => { CX(b, MT.steel, 0.15, 0.025, 1.9, 0.55, 0, 32); B(b, MT.red, 0.1, 0.1, 0.14, 1.9, 0.68, 0.0, 0.015); HOSE(b, MT.hyd, [[1.9, 0.72, 0.05], [1.85, 0.78, 0.2], [1.95, 0.86, 0.3]], 0.01, 10); };
  PC.shaft_f = (b) => { const a = [2.47, 0.6, 0], c = [AXF - 0.6, R0 + 0.03, 0]; ROD(b, MT.steel, a, c, 0.05, 0.05, 14); uj(b, a); uj(b, c); };
  PC.shaft_r = (b) => {
    const P = [[1.87, 0.55, 0], [0.9, 0.6, 0], [0.0, 0.72, 0], [AXR + 0.6, R0 + 0.03, 0]];
    for (let i = 0; i < 3; i++) ROD(b, MT.steel, P[i], P[i + 1], 0.045, 0.045, 14);
    for (const p of [P[0], P[2], P[3]]) uj(b, p); B(b, MT.black, 0.12, 0.13, 0.17, 0.9, 0.6, 0, 0.02); ROD(b, MT.steel, lerp3(P[2], P[3], 0.05), lerp3(P[2], P[3], 0.2), 0.058, 0.058, 14);
  };

  /* ---- C: бетон холигч бөмбөр (касет) ---- */
  PC._dcas = (b) => {
    const D = MT.dark;
    for (const s of [-1, 1]) BB(b, MT.body, -5.35, -0.72, 1.24, 1.36, s * 0.5 - 0.06, s * 0.5 + 0.06, 0.01);
    for (const x of [-0.8, -2.0, -3.2, -4.0, -5.25]) BB(b, D, x - 0.04, x + 0.04, 1.26, 1.34, -0.5, 0.5, 0.006);
    // урд тулгуур (редуктор), хойд тулгуур (дугуйнууд), арын тулгуур (юүлүүр, хоолой)
    const rc = DS(-0.16);
    for (const s of [-1, 1]) b.add(MT.body, K.ext(K.shape([[-0.2, 1.36], [0.2, 1.36], [0.12, rc[1] - 0.1], [-0.12, rc[1] - 0.1]]), 0.05, 0.004).translate(rc[0], 0, s * 0.24));
    BB(b, MT.body, rc[0] - 0.14, rc[0] + 0.14, rc[1] - 0.16, rc[1] - 0.1, -0.3, 0.3, 0.008);
    for (const s of [-1, 1]) {
      const c = ROLLC(s);
      BB(b, MT.body, c[0] - 0.08, c[0] + 0.08, 1.36, c[1] - 0.08, c[2] - 0.05, c[2] + 0.05, 0.008);
      for (const d of [-0.075, 0.075]) { const p = add3(c, DU, d); BB(b, D, p[0] - 0.025, p[0] + 0.025, p[1] - 0.12, p[1] + 0.03, c[2] - 0.06, c[2] + 0.06, 0.006); }
    }
    BB(b, MT.body, -4.15, -3.9, 1.36, 1.44, -0.48, 0.48, 0.008);
    for (const s of [-1, 1]) { BB(b, MT.body, -5.3, -5.18, 1.36, 3.0, s * 0.5 - 0.05, s * 0.5 + 0.05, 0.01); beam(b, MT.body, [-4.4, 1.36, s * 0.5], [-5.22, 2.4, s * 0.5], 0.06, 0.07); }
    BB(b, MT.body, -5.34, -5.14, 2.92, 3.0, -0.56, 0.56, 0.01);
    BB(b, D, -5.24, -5.06, 2.1, 2.2, -0.24, 0.24, 0.01);
    // касет талын усны шланг: хурдан холбогчоос бөмбөрийн ам руу
    HOSE(b, MT.wat, [[-0.88, 1.42, 0.66], [-2.0, 1.45, 0.66], [-4.4, 1.5, 0.66], [-5.0, 2.4, 0.56], [-5.0, 2.9, 0.3], [-4.92, 2.86, 0.15]], 0.014, 48);
  };
  PC.drum = () => {}; // бөмбөрийн бүрхүүл — эргэх тэнхлэгтэй тусдаа бүлэг (drumPivot)
  const rollG = (b, s) => { const c = ROLLC(s); ROD(b, MT.steel, add3(c, DU, -0.06), add3(c, DU, 0.06), ROLLR, ROLLR, 24); ROD(b, MT.dark, add3(c, DU, -0.09), add3(c, DU, 0.09), 0.03, 0.03, 10);
    CY(b, MT.red, 0.01, 0.04, c[0], c[1] + 0.12, c[2] + s * 0.06, 6); };
  PC.roll1 = (b) => rollG(b, -1); PC.roll2 = (b) => rollG(b, 1);
  PC.dred = (b) => { ROD(b, MT.cast, DS(-0.32), DS(-0.02), 0.22, 0.22, 32); for (const s of [-0.3, -0.04]) ROD(b, MT.dark, DS(s), DS(s + 0.03), 0.245, 0.245, 32);
    const p = DS(-0.2); CY(b, MT.dark, 0.03, 0.06, p[0], p[1] + 0.24, 0, 10); };
  PC.dmotor = (b) => { ROD(b, MT.grey, DS(-0.48), DS(-0.32), 0.1, 0.1, 24); ROD(b, MT.dark, DS(-0.5), DS(-0.47), 0.11, 0.11, 24);
    const p = DS(-0.42); for (const s of [-1, 1]) HOSE(b, MT.hyd, [[p[0], p[1] + 0.08, s * 0.05], [p[0] - 0.05, p[1] + 0.2, s * 0.12], [-0.9, 2.15, s * 0.3], [-1.2, 1.7, 0.48]], 0.016, 20); };
  PC.ctrlv = (b) => { BB(b, MT.cast, -1.48, -1.12, 1.36, 1.58, 0.36, 0.6, 0.01); for (let i = 0; i < 3; i++) CY(b, MT.black, 0.022, 0.07, -1.4 + i * 0.12, 1.62, 0.52, 10); };
  PC.dhose = (b) => {
    for (const s of [-1, 1]) {
      HOSE(b, MT.hyd, [[2.2, 1.12, -0.2 + s * 0.04], [1.9, 1.15, 0.4 + s * 0.04], [0.6, 1.22, 0.5 + s * 0.04], [0.0, 1.3, 0.42 + s * 0.04],
        [-0.6, 1.4, 0.48 + s * 0.04], [-1.12, 1.47, 0.48 + s * 0.04]], 0.016, 40);
    }
    HOSE(b, MT.hyd, [[-1.48, 1.45, 0.48], [-3.0, 1.42, 0.58], [-5.1, 1.42, 0.58], [-5.4, 1.36, 0.1], [-5.42, 1.44, 0.02]], 0.012, 30);
  };
  PC.chute = (b) => {
    const a = [-5.12, 2.16], c = [-5.95, 1.74];
    beam(b, MT.body, [a[0], a[1] - 0.05, 0], [c[0], c[1] - 0.05, 0], 0.4, 0.025, 0.006);
    for (const s of [-1, 1]) beam(b, MT.body, [a[0], a[1] + 0.03, s * 0.19], [c[0], c[1] + 0.03, s * 0.19], 0.02, 0.16, 0.004);
    CZ(b, MT.steel, 0.03, 0.5, a[0], a[1] - 0.04, 0, 12); BB(b, MT.dark, -5.16, -4.86, 2.16, 2.22, -0.22, 0.22, 0.008);
    BB(b, MT.dark, -5.62, -5.5, 1.86, 1.9, -0.06, 0.06, 0.006);
  };
  PC.chcyl = (b) => hcyl(b, [-5.45, 1.2, 0], [-5.56, 1.86, 0], 0.04, "z", MT.body, 0.55);
  PC.lhop = (b) => {
    b.add(MT.body, K.lathe([[0.17, 0], [0.2, 0], [0.47, 0.32], [0.47, 0.36], [0.44, 0.36], [0.17, 0.03], [0.17, 0]], 36).translate(-5.08, 2.92, 0));
    for (const s of [-1, 1]) BB(b, MT.dark, -5.3, -5.08, 2.95, 3.0, s * 0.42 - 0.03, s * 0.42 + 0.03, 0.006);
  };
  PC.dpump = (b) => {
    // хүчний авагчийн фланц → аксиал поршент насос → удирдлагын блок
    CX(b, MT.dark, 0.1, 0.03, 2.4, 1.16, -0.2, 24); CX(b, MT.mot, 0.085, 0.26, 2.26, 1.16, -0.2, 24);
    BB(b, MT.cast, 2.06, 2.14, 1.07, 1.27, -0.32, -0.08, 0.01); CX(b, MT.dark, 0.035, 0.08, 2.03, 1.16, -0.2, 12);
    BB(b, MT.cast, 2.16, 2.3, 1.24, 1.3, -0.26, -0.14, 0.008); for (const z of [-0.24, -0.16]) CY(b, MT.yel, 0.012, 0.03, 2.23, 1.32, z, 8);
    for (const a of [0, 1, 2, 3]) CX(b, MT.steel, 0.01, 0.04, 2.42, 1.16 + 0.07 * Math.cos(a * Math.PI / 2 + 0.78), -0.2 + 0.07 * Math.sin(a * Math.PI / 2 + 0.78), 6);
  };
  PC.wtank = (b) => {
    BB(b, MT.poly, 2.32, 3.53, 1.45, 2.05, 0.07, 0.93, 0.05); CY(b, MT.blue, 0.07, 0.05, 3.3, 2.075, 0.5, 18);
    B(b, MT.lens, 0.8, 0.04, 0.006, 2.9, 1.72, 0.934, 0.002); for (const x of [2.5, 3.35]) BB(b, MT.dark, x - 0.02, x + 0.02, 1.45, 2.07, 0.05, 0.95, 0.004);
  };
  PC.wpump = (b) => {
    CX(b, MT.mot, 0.07, 0.18, 3.8, 1.3, 0.35, 18); B(b, MT.red, 0.1, 0.12, 0.12, 3.95, 1.3, 0.35, 0.012); B(b, MT.dark, 0.32, 0.03, 0.2, 3.85, 1.18, 0.35, 0.004);
    HOSE(b, MT.wat, [[3.55, 1.5, 0.5], [3.65, 1.35, 0.4], [3.72, 1.3, 0.35]], 0.016, 10);
    HOSE(b, MT.wat, [[4.0, 1.36, 0.35], [3.6, 1.32, 0.66], [2.2, 1.3, 0.7], [0.4, 1.3, 0.7], [-0.6, 1.42, 0.68], [-0.84, 1.42, 0.66]], 0.014, 40);
    CX(b, MT.yel, 0.024, 0.07, -0.84, 1.42, 0.66, 10); // касетын усны хурдан холбогч (тээвэрлэгч тал)
  };

  /* ---- D: цахилгаан, кабин ---- */
  PC.cab = (b) => {
    const { x0, x1, z0, z1, y0, y1 } = CAB, xc = (x0 + x1) / 2, zc = (z0 + z1) / 2, M = MT.body, xf = x1 - 0.12;
    for (const z of [z0, z1]) { BB(b, M, x0 - 0.035, x0 + 0.035, y0, y1, z - 0.035, z + 0.035, 0.01); ROD(b, M, [x1, y0, z], [xf, y1, z], 0.035, 0.035, 8); }
    BB(b, M, x0 - 0.06, xf + 0.06, y1, y1 + 0.07, z0 - 0.06, z1 + 0.06, 0.02);
    for (const z of [z0, z1]) BB(b, M, x0, x1, y0, y0 + 0.3, z - 0.02, z + 0.02, 0.006);
    BB(b, M, x0 - 0.02, x0 + 0.02, y0, y0 + 0.3, z0, z1, 0.006); BB(b, M, x1 - 0.02, x1 + 0.02, y0, y0 + 0.3, z0, z1, 0.006);
    const gy0 = y0 + 0.32, gy1 = y1 - 0.05, gh = gy1 - gy0;
    b.add(MT.lens, K.rbox(0.012, gh / Math.cos(0.09), z1 - z0 - 0.07, 0.002).rotateZ(0.09).translate(x1 - 0.065, (gy0 + gy1) / 2, zc));
    B(b, MT.lens, 0.012, gh, z1 - z0 - 0.07, x0, (gy0 + gy1) / 2, zc, 0.002);
    for (const z of [z0, z1]) B(b, MT.lens, x1 - x0 - 0.12, gh, 0.012, xc - 0.03, (gy0 + gy1) / 2, z, 0.002);
    BB(b, MT.chrome, 2.5, 2.62, 2.0, 2.03, z0 - 0.04, z0 - 0.025, 0.004);
    BB(b, MT.dark, x1 - 0.1, x1 + 0.08, y1 - 0.03, y1 + 0.02, z0, z1, 0.006);
    for (const z of [z0 - 0.25, z1 + 0.25]) { ROD(b, MT.dark, [x1 - 0.05, 2.3, z0 + (z < zc ? 0 : z1 - z0)], [x1 + 0.05, 2.35, z], 0.012, 0.012, 6); B(b, MT.black, 0.04, 0.22, 0.14, x1 + 0.06, 2.35, z, 0.01); }
    B(b, MT.dark, 0.3, 0.32, 0.3, 2.7, 1.62, -0.55, 0.02); B(b, MT.black, 0.42, 0.1, 0.42, 2.7, 1.84, -0.55, 0.04); B(b, MT.black, 0.09, 0.5, 0.42, 2.5, 2.14, -0.55, 0.04);
    ROD(b, MT.dark, [3.55, 1.6, -0.55], [3.3, 1.98, -0.55], 0.03, 0.03, 10); b.add(MT.black, K.torus(0.17, 0.016, 8, 28).rotateY(Math.PI / 2).rotateZ(0.9).translate(3.27, 2.02, -0.55));
    for (const s of [-1, 1]) B(b, MT.dark, 0.06, 0.03, 0.08, 3.5, 1.5, -0.55 + s * 0.12, 0.005);
  };
  PC.dash = (b) => { B(b, MT.dark, 0.16, 0.28, 0.8, 3.56, 1.92, -0.55, 0.02); B(b, MT.lens, 0.006, 0.12, 0.22, 3.478, 2.0, -0.45, 0.002); B(b, MT.black, 0.008, 0.13, 0.23, 3.482, 2.0, -0.45, 0.002);
    for (let i = 0; i < 4; i++) CX(b, MT.black, 0.018, 0.02, 3.475, 1.88, -0.8 + i * 0.08, 10); CX(b, MT.red, 0.025, 0.02, 3.475, 1.88, -0.25, 12); B(b, MT.dark, 0.2, 0.08, 0.26, 3.45, 1.52, -0.3, 0.01); };
  PC.bat = (b) => {
    BB(b, MT.dark, 0.6, 1.22, 0.54, 0.58, -0.98, -0.64, 0.004);
    for (const x of [0.76, 1.06]) { B(b, MT.black, 0.28, 0.24, 0.3, x, 0.7, -0.81, 0.01); CY(b, MT.red, 0.018, 0.03, x - 0.09, 0.835, -0.72, 8); CY(b, MT.dark, 0.018, 0.03, x + 0.09, 0.835, -0.9, 8); }
    HOSE(b, MT.ecab, [[0.85, 0.85, -0.9], [0.91, 0.9, -0.81], [0.97, 0.85, -0.72]], 0.01, 12);
  };
  PC.msw = (b) => { B(b, MT.dark, 0.1, 0.16, 0.08, 1.38, 0.9, -0.7, 0.01); CZ(b, MT.red, 0.025, 0.06, 1.38, 0.92, -0.77, 12); B(b, MT.red, 0.08, 0.02, 0.02, 1.38, 0.92, -0.8, 0.004); };
  PC.alt = (b) => { CX(b, MT.alu, 0.09, 0.18, 1.05, 1.25, 0.33, 24); for (const d of [-0.05, 0, 0.05]) CX(b, MT.alu, 0.095, 0.012, 1.05 + d, 1.25, 0.33, 24); CX(b, MT.steel, 0.045, 0.03, 0.93, 1.25, 0.33, 16); };
  PC.starter = (b) => { CX(b, MT.dark, 0.07, 0.26, 1.58, 0.88, -0.3, 20); CX(b, MT.grey, 0.04, 0.16, 1.55, 0.98, -0.3, 14); CX(b, MT.steel, 0.03, 0.06, 1.74, 0.88, -0.3, 12); };
  PC.harn = (b) => {
    const E = MT.ecab;
    HOSE(b, E, [[1.38, 0.9, -0.66], [1.5, 0.95, -0.45], [1.58, 0.95, -0.3]], 0.014, 10);
    HOSE(b, E, [[1.38, 0.9, -0.66], [1.95, 1.05, -0.6], [2.4, 1.4, -0.5], [3.4, 1.5, -0.4]], 0.012, 24);
    HOSE(b, E, [[1.38, 0.9, -0.66], [1.1, 1.15, -0.5], [1.05, 1.18, 0.25]], 0.01, 16);
    HOSE(b, E, [[2.4, 1.4, -0.5], [3.9, 1.0, -0.4], [4.2, 1.1, -0.6]], 0.01, 16);
    HOSE(b, E, [[0.6, 1.0, -0.6], [-0.2, 0.9, -0.5], [-2.5, 1.05, -0.62], [-5.4, 1.05, -0.62]], 0.01, 30);
    HOSE(b, E, [[2.4, 1.4, -0.5], [2.35, 2.7, -0.95], [2.5, 2.82, -0.9]], 0.01, 14);
  };
  PC.light_f = (b) => { for (const s of [-1, 1]) lamp(b, FF.x1 + 0.13, 1.18, s * 0.58); for (const z of [CAB.z0 + 0.08, CAB.z1 - 0.08]) lamp(b, CAB.x1 - 0.06, CAB.y1 + 0.12, z); };
  PC.light_r = (b) => { for (const s of [-1, 1]) { lamp(b, -5.6, 1.05, s * 0.62, -1); B(b, MT.red, 0.02, 0.05, 0.08, -5.65, 0.9, s * 0.62, 0.004); } };
  PC.beacon = (b) => { CY(b, MT.dark, 0.06, 0.04, 2.5, CAB.y1 + 0.09, -0.9, 14); CY(b, MT.amber, 0.055, 0.1, 2.5, CAB.y1 + 0.16, -0.9, 14); };
  PC.cam = (b) => {
    B(b, MT.dark, 0.09, 0.07, 0.1, -5.55, 1.32, 0, 0.012); CX(b, MT.lens, 0.025, 0.02, -5.6, 1.32, 0, 14);
    B(b, MT.dark, 0.09, 0.07, 0.1, CAB.x1 - 0.1, CAB.y1 + 0.12, -0.55, 0.012); CX(b, MT.lens, 0.025, 0.02, CAB.x1 - 0.05, CAB.y1 + 0.12, -0.55, 14);
  };

  /* ---- E: материалын тавцан (касет) ба холбох хэсэг ---- */
  PC.deck = (b) => {
    const { x0, x1, y, hw } = DECK, xc = (x0 + x1) / 2;
    for (const s of [-1, 1]) BB(b, MT.body, x0, x1, 1.24, 1.38, s * 0.5 - 0.06, s * 0.5 + 0.06, 0.01);
    for (const x of [-0.85, -1.9, -3.0, -4.1, -5.3]) BB(b, MT.dark, x - 0.04, x + 0.04, 1.3, y - 0.03, -hw + 0.05, hw - 0.05, 0.006);
    BB(b, MT.grey, x0, x1, y - 0.03, y + 0.03, -hw, hw, 0.01);
    for (const s of [-1, 1]) BB(b, MT.body, x0, x1, y - 0.08, y + 0.04, s * hw - 0.04, s * hw + 0.04, 0.008);
    for (const z of [-hw + 0.04, 0, hw - 0.04]) BB(b, MT.body, x1 - 0.06, x1, y, 2.45, z - 0.04, z + 0.04, 0.008);
    BB(b, MT.body, x1 - 0.06, x1, 2.4, 2.46, -hw, hw, 0.008);
    for (let i = 1; i < 10; i++) BB(b, MT.steel, x1 - 0.04, x1 - 0.02, y, 2.4, -hw + i * 0.21 - 0.006, -hw + i * 0.21 + 0.006, 0.001);
    for (let i = 1; i < 5; i++) BB(b, MT.steel, x1 - 0.04, x1 - 0.02, y + i * 0.19 - 0.006, y + i * 0.19 + 0.006, -hw, hw, 0.001);
    for (const [x, z] of TLK) BB(b, MT.cast, x - 0.09, x + 0.09, 1.24, 1.32, z - 0.1, z + 0.1, 0.008);
    void xc;
  };
  const tlock = (b, x, z) => { BB(b, MT.cast, x - 0.07, x + 0.07, RF.y1 + 0.02, RF.y1 + 0.1, z - 0.07, z + 0.07, 0.01); CY(b, MT.steel, 0.04, 0.06, x, RF.y1 + 0.12, z, 12);
    ROD(b, MT.red, [x, RF.y1 + 0.06, z], [x, RF.y1 - 0.16, z], 0.012, 0.012, 8); CY(b, MT.red, 0.025, 0.05, x, RF.y1 - 0.18, z, 10); };
  PC.tl1 = (b) => tlock(b, ...TLK[0]); PC.tl2 = (b) => tlock(b, ...TLK[1]); PC.tl3 = (b) => tlock(b, ...TLK[2]); PC.tl4 = (b) => tlock(b, ...TLK[3]);
  PC.qcoup = (b) => {
    BB(b, MT.dark, -0.74, -0.6, 1.3, 1.52, 0.26, 0.52, 0.01);
    for (const z of [0.32, 0.46]) { CX(b, MT.steel, 0.025, 0.1, -0.56, 1.42, z, 12); CX(b, MT.yel, 0.03, 0.03, -0.5, 1.42, z, 12); HOSE(b, MT.hyd, [[-0.48, 1.42, z], [-0.2, 1.3, z], [0.3, 1.22, z + 0.05]], 0.015, 12); }
  };
  PC.econn = (b) => {
    BB(b, MT.dark, -0.74, -0.62, 1.32, 1.5, -0.5, -0.3, 0.01); CX(b, MT.black, 0.04, 0.1, -0.56, 1.41, -0.4, 14);
    HOSE(b, MT.ecab, [[-0.5, 1.41, -0.4], [-0.2, 1.2, -0.45], [0.4, 1.0, -0.6]], 0.012, 12);
  };
  PC.stakes = (b) => {
    const { x0, x1, y, hw } = DECK;
    for (const s of [-1, 1]) {
      for (const x of [-1.8, -2.9, -4.0, x0 + 0.05]) BB(b, MT.body, x - 0.03, x + 0.03, y, 2.1, s * (hw - 0.02) - 0.03, s * (hw - 0.02) + 0.03, 0.006);
      for (const yy of [1.8, 2.08]) BB(b, MT.body, x0 + 0.02, x1 - 0.08, yy - 0.025, yy + 0.025, s * (hw - 0.02) - 0.025, s * (hw - 0.02) + 0.025, 0.006);
    }
  };
  PC.pal1 = (b) => {
    const y = DECK.y + 0.03;
    for (const z of [-0.45, 0, 0.45]) BB(b, MT.wood, -2.65, -1.05, y, y + 0.1, z - 0.05, z + 0.05, 0.006);
    BB(b, MT.wood, -2.65, -1.05, y + 0.1, y + 0.13, -0.55, 0.55, 0.004);
    for (let i = 0; i < 8; i++) { const yy = y + 0.15 + i * 0.035; BB(b, MT.iron, -2.6, -1.1, yy, yy + 0.012, -0.52, 0.52, 0.002); }
    for (let i = 0; i < 9; i++) BB(b, MT.iron, -2.6 + i * 0.185, -2.6 + i * 0.185 + 0.01, y + 0.43, y + 0.445, -0.52, 0.52, 0.001);
  };
  PC.pal2 = (b) => {
    const y = DECK.y + 0.03;
    for (const [x0, x1] of [[-3.95, -2.95], [-5.2, -4.2]]) {
      for (const z of [-0.45, 0, 0.45]) BB(b, MT.wood, x0, x1, y, y + 0.1, z - 0.05, z + 0.05, 0.006);
      BB(b, MT.wood, x0 + 0.02, x1 - 0.02, y + 0.1, y + 0.55, -0.5, 0.5, 0.01);
      for (let i = 0; i < 4; i++) BB(b, MT.dark, x0 + 0.02, x1 - 0.02, y + 0.16 + i * 0.12, y + 0.17 + i * 0.12, -0.505, 0.505, 0.001);
    }
    for (let i = 0; i < 12; i++) CX(b, MT.steel, 0.012, 2.3, -4.07, y + 0.59 + (i % 2) * 0.025, -0.3 + i * 0.05, 8);
  };
  PC.strap = (b) => {
    const y0 = DECK.y;
    for (const x of [-1.5, -2.25, -3.45, -4.7]) {
      const h = x > -2.7 ? 0.48 : 0.64;
      b.add(MT.strapM, K.tube([[x, y0, -DECK.hw + 0.02], [x, y0 + h + 0.02, -0.58], [x, y0 + h + 0.04, 0], [x, y0 + h + 0.02, 0.58], [x, y0, DECK.hw - 0.02]], 0.008, 20, 4));
      B(b, MT.steel, 0.06, 0.04, 0.08, x, y0 + 0.3, DECK.hw - 0.12, 0.006);
    }
  };
  return PC;
}

/* ======================= урсгалын зам (дэлхийн координат) ======================= */
const FLOWS = [
  { c: "#fbbf24", pts: [[1.3, 1.05, 0], [1.85, 1.05, 0], [2.2, 0.8, 0], [2.47, 0.6, 0], [AXF - 0.6, 0.69, 0], [AXF, R0, 0], [AXF, R0, TZ]] },
  { c: "#fbbf24", pts: [[2.1, 0.7, 0], [1.87, 0.55, 0], [0.9, 0.6, 0], [0, 0.72, 0], [AXR + 0.6, 0.69, 0], [AXR, R0, 0], [AXR, R0, -TZ]] },
  { c: "#fb923c", drum: true, pts: [[2.2, 1.12, -0.2], [1.9, 1.15, 0.4], [0.6, 1.22, 0.5], [0.0, 1.3, 0.42], [-0.6, 1.4, 0.48], [-1.3, 1.5, 0.48], [-1.2, 1.7, 0.48], [-0.9, 2.15, 0.3],
    DS(-0.42)] },
  { c: "#60a5fa", drum: true, pts: [[3.0, 1.5, 0.5], [3.55, 1.5, 0.5], [3.8, 1.3, 0.35], [4.0, 1.36, 0.35], [3.6, 1.32, 0.66], [2.2, 1.3, 0.7], [0.4, 1.3, 0.7], [-0.6, 1.45, 0.7],
    [-2.0, 1.45, 0.66], [-4.4, 1.5, 0.66], [-5.0, 2.4, 0.56], [-5.0, 2.9, 0.3], [-4.92, 2.86, 0.15]] },
  { c: "#fde047", pts: [[0.91, 0.8, -0.81], [1.38, 0.9, -0.7], [1.95, 1.05, -0.6], [2.4, 1.4, -0.5], [3.4, 1.5, -0.4], [3.5, 1.9, -0.5]] },
];

/* ======================= эд анги, хэмжилт ======================= */
const num = (k, n, u, nom, ok, fix, tool, o = {}) => Object.assign({ k, n, u, nom, ok, tool, model: true }, fix ? { fix } : {}, o);
const go = (k, n, tool, o = {}) => Object.assign({ k, n, kind: "go", tool, model: true }, o);
const ndt = (k, n, tool, o = {}) => Object.assign({ k, n, kind: "ndt", tool, model: true }, o);
const W4 = ["wheel1", "wheel2", "wheel3", "wheel4"];

function partsA() {
  const wh = (k, n, ax, s) => ({ k, cls: "wheel", n, ru: "колесо (шина, многосоставный обод)", dep: [ax], dir: [0, 0.1, s * 1.25],
    info: "Олон хэсэгтэй обод ба уурхайн шин (сургалтын утга): дүүрэн бетоны жинг даана. Обод задлахын өмнө хийг заавал бүрэн гаргана.",
    tool: { s: "Дугуйн боолтны түлхүүр, дугуй өргөгч", b: "Момент түлхүүр, хамгаалах тор, дугуй өргөгч" }, fit: "Хамгаалах торонд хийлж, боолтыг загалмай дарааллаар ≈600 Н·м (сургалтын) чангална",
    checks: [num("tread", "Хээний гүн", "мм", 30, [10, null], null, "Хээ хэмжигч", { d: 0, repN: "Шин солих" }),
      ndt("rim", "Ободын цагираг, түгжих цагирагийн ан цав", "Соронзон нунтгийн НК")] });
  return [
    { k: "frame", fixed: true, crit: true, n: "Хугалагдах тээвэрлэгчийн рам", ru: "шарнирно-сочленённая рама",
      info: "Урд рамд кабин, хөдөлгүүр, дамжуулга; хойд рамд касет холбох төмөр зам ба 4 эргүүлэг түгжээ суурилна. Касетыг 15 минутад (сургалтын) сольж болно.",
      checks: [ndt("crack", "Нугасны чих, төмөр замын гагнаас (НК)", "Соронзон нунтгийн НК"),
        go("rail", "Касетын төмөр замын элэгдэл, хэв гажилт", "Шугам, нүдэн үзлэг", { fix: true, fixN: "Жийргээр тохируулах" }),
        num("pin", "Нугасны тэнхлэгийн босоо зай (угсарсны дараа)", "мм", 0.3, [0, 0.5], [0, 1.0], "Индикатор", { on: "build", d: 2, fixN: "Жийргэ нэмж тохируулах" })] },
    { k: "secure", op: true, n: "Дугуйд шаантаг тавьж, нугасны түгжээг суулгах", nb: "Нугасны түгжээ, шаантгийг авах",
      info: "Машиныг тэгш газар зогсоож, зогсоолын тоормос тавина. Бөмбөр хоосон, касет түгжээтэй эсэхийг шалгаад нугасыг түгжих баараар бэхэлнэ.",
      dep: ["jack", "steer1", "steer2"], tool: "Нугасны түгжих баар, дугуйн шаантаг (4)" },
    { k: "deflate", op: true, n: "Дугуйн хийг бүрэн гаргах (обод задлахын өмнө)", nb: "Дугуйг хамгаалах торонд хийлж, даралт тохируулах",
      info: "Олон хэсэгтэй обод даралттай үед түгжих цагираг нь ойж гэмтээдэг: хийн хавхлагын голыг авч даралтыг 0 болгоно. Хийлэхдээ зөвхөн хамгаалах торонд, алсаас хийлнэ.",
      dep: W4, tool: "Хавхлагын гол авагч, манометр, хамгаалах тор",
      checks: [num("p", "Хийн даралт (хийлсний дараа)", "бар", 7.0, [6.5, 7.5], [5.0, 8.5], "Манометр", { on: "build", d: 1, fixN: "Даралтыг тохируулах" })] },
    { k: "jack", op: true, n: "Рамыг домкратаар өргөж, тулгуур стенд тавих", nb: "Стендийг авч, рамыг дугуйн дээр буулгах",
      info: "Дугуй, гүүрийг авахаас өмнө рамыг гидравлик домкратаар өргөж, даац нь хүрэлцэх тулгуур стенд дээр тавина.",
      dep: W4, tool: { s: "Гидравлик домкрат, тулгуур стенд (8)", b: "Гидравлик домкрат" } },
    { k: "sdepress", op: true, n: "Жолооны гидравлик даралтыг бууруулах", nb: "Даралтыг сэргээж, жолоог хоёр тийш туршиж шалгах",
      info: "Хөдөлгүүрийг унтрааж, жолооны хүрдийг хоёр тийш хэд эргүүлж цилиндр ба аккумуляторын даралтыг гаргана. " +
        "Нугасыг түгжиж, манометр 0 заасны дараа л хоолойг сална.",
      dep: ["steer1", "steer2"], tool: "Даралт гаргах хавхлага, манометр",
      checks: [go("p0", "Манометр 0 бар заасан эсэх", "Манометр", { fix: true, fixN: "Дахин даралт гаргах" })] },
    wh("wheel1", "Дугуй (урд зүүн)", "axle_f", -1), wh("wheel2", "Дугуй (урд баруун)", "axle_f", 1),
    wh("wheel3", "Дугуй (хойд зүүн)", "axle_r", -1), wh("wheel4", "Дугуй (хойд баруун)", "axle_r", 1),
    { k: "axle_f", crit: true, n: "Урд гүүр", ru: "передний мост", dir: [0, -0.2, 0], tool: "Гүүрийн тэрэг, домкрат",
      info: "Кабины доорх хөтлөх гүүр: дифференциал, планетар редуктор ба тосонд ажиллах дисктэй тоормостой.",
      checks: [num("disc", "Тоормосны дискний багцын зузаан", "мм", 48, [45.5, null], null, "Шугам, щуп", { d: 1, repN: "Дискний багц солих" }),
        go("oil", "Тосны түвшин, соронзон бөглөө", "Нүдэн үзлэг", { fix: true, fixN: "Тос солих" })] },
    { k: "axle_r", crit: true, n: "Хойд гүүр (савлах тулгууртай)", ru: "задний мост с качающейся опорой", dir: [0, -0.2, 0], tool: "Гүүрийн тэрэг, домкрат",
      info: "Касетын ачааг даах хойд гүүр савлаж, тэгш бус замд дугуйнуудыг газартай шүргэлцүүлнэ. Савлах холхивч, тоормосыг шалгана.",
      checks: [num("osc", "Савлах холхивчийн радиаль люфт", "мм", 0.4, [0, 1.0], [0, 2.0], "Индикатор, хөшүүрэг", { d: 1, fixN: "Втулк солих" }),
        num("disc", "Тоормосны дискний багцын зузаан", "мм", 48, [45.5, null], null, "Шугам, щуп", { d: 1, repN: "Дискний багц солих" })] },
    { k: "pin_u", crit: true, n: "Нугасны дээд тэнхлэг", ru: "верхний шкворень", dir: [0, 0.9, 0], tool: { s: "Тэнхлэг шахагч, кран", b: "Тэнхлэг шахагч, тос" },
      info: "Урд, хойд рамыг холбох босоо тэнхлэг; сферик холхивчтой. Элэгдлийг микрометрээр хэмжинэ.",
      checks: [num("d", "Тэнхлэгийн диаметр (элэгдэл)", "мм", 90, [89.6, 90.0], null, "Микрометр", { d: 2, repN: "Тэнхлэг солих" })] },
    { k: "pin_l", crit: true, n: "Нугасны доод тэнхлэг", ru: "нижний шкворень", dir: [0, -0.15, 0.9], tool: { s: "Тэнхлэг шахагч, кран", b: "Тэнхлэг шахагч, тос" },
      info: "Доод нугасны босоо тэнхлэг; хойд кардан гол хоёр нугасны дундуур өнгөрнө.",
      checks: [num("d", "Тэнхлэгийн диаметр (элэгдэл)", "мм", 90, [89.6, 90.0], null, "Микрометр", { d: 2, repN: "Тэнхлэг солих" })] },
    { k: "steer1", cls: "steer", crit: true, n: "Жолооны цилиндр (зүүн)", ru: "гидроцилиндр рулевого управления", dep: ["pin_u", "pin_l"], dir: [0, 0.35, -0.7],
      info: "Давхар үйлдэлтэй цилиндр рамыг нугасаар хугалж эргүүлнэ. Шток, нүдний холхивч, гоожилтыг шалгана.",
      checks: [go("rod", "Штокийн гадаргуу, битүүмжлэл", "Нүдэн үзлэг", { fix: true, fixN: "Битүүмжлэгч солих" }),
        num("eye", "Нүдний холхивчийн люфт", "мм", 0.2, [0, 0.6], [0, 1.2], "Индикатор", { d: 1, fixN: "Холхивч солих" })] },
    { k: "steer2", cls: "steer", crit: true, n: "Жолооны цилиндр (баруун)", ru: "гидроцилиндр рулевого управления", dep: ["pin_u", "pin_l"], dir: [0, 0.35, 0.7],
      info: "Баруун талын жолооны цилиндр: зүүн талынхтай ижил, сольж болно.",
      checks: [go("rod", "Штокийн гадаргуу, битүүмжлэл", "Нүдэн үзлэг", { fix: true, fixN: "Битүүмжлэгч солих" }),
        num("eye", "Нүдний холхивчийн люфт", "мм", 0.2, [0, 0.6], [0, 1.2], "Индикатор", { d: 1, fixN: "Холхивч солих" })] },
    { k: "fend", n: "Далавч ба шавар хамгаалагч", ru: "крылья и брызговики", dir: [0, 0.6, 0],
      info: "Дугуйнаас шидэгдэх чулуу, шавар, бетоны цацралаас кабин, касетыг хамгаална.",
      checks: [go("fix", "Бэхэлгээ, ан цав", "Нүдэн үзлэг", { fix: true, fixN: "Гагнаж засах" })] },
    { k: "tow", n: "Урд мөргөцөг ба чирэх тэнхлэг", ru: "передний бампер и буксирный палец", dir: [0.8, 0, 0],
      info: "Мөргөлтөөс хамгаалах мөргөцөг ба эвдэрсэн машиныг чирэх тэнхлэг; шар-хар тэмдэглэгээтэй.",
      checks: [go("pin", "Чирэх тэнхлэг, түгжээ", "Нүдэн үзлэг", { fix: true, fixN: "Түгжээ солих" })] },
  ];
}
function partsB() {
  return [
    { k: "bay", fixed: true, n: "Хөдөлгүүрийн тасалгаа (урд рам)", ru: "моторный отсек",
      info: "Кабины ард, урд рам дээрх хөдөлгүүр ба дамжуулгын тасалгаа; радиатор нь нугас руу харсан.",
      checks: [go("mount", "Хөдөлгүүрийн тулгуур дэр", "Нүдэн үзлэг", { fix: true, fixN: "Дэр солих" }),
        num("opress", "Тосны даралт (сул эргэлт, халсан)", "бар", 2.2, [1.5, 4.5], null, "Манометр", { on: "build", d: 1, repN: "Хөдөлгүүрийг оношлох" })] },
    { k: "bloto", op: true, n: "Асаах түлхүүрийг авч, гол таслуурыг LOTO түгжих", nb: "LOTO-г авч, хөдөлгүүрийг асааж шалгах",
      info: "Бүрээсийг нээхээс өмнө хөдөлгүүрийг унтрааж, асаах түлхүүрийг авч, аккумуляторын гол таслуурыг таслан цоож, шошго зүүнэ. " +
        "Санамсаргүй асаалт сэнс, ременьд гэмтэл учруулна.",
      dep: ["hood", "eng"], tool: "Цоож, шошго, гол таслуурын түлхүүр" },
    { k: "drain", op: true, n: "Тос, хөргөх шингэн юүлэх", nb: "Тос, хөргөх шингэн дүүргэж, гоожилт шалгах",
      info: "Хөдөлгүүрийг хөргөсний дараа тос, хөргөх шингэнийг тавиур саванд юүлнэ.", dep: ["eng", "rad"], tool: "Юүлэх тавиур сав",
      checks: [go("lvl", "Тос, шингэний түвшин, гоожилт", "Хэмжих саваа", { fix: true, on: "build", fixN: "Холболтыг чангалах" })] },
    { k: "fuel", op: true, n: "Түлшний хаалтыг хааж, даралтыг гаргах", nb: "Түлшний хаалтыг нээж, агаарыг гаргах",
      info: "Түлшний савны хаалтыг хааж, шүүлтүүрийн бөглөөгөөр шугамын даралтыг гаргана.", dep: ["ftank", "eng"], tool: "Гар багаж, түлшний тавиур" },
    { k: "hood", n: "Хөдөлгүүрийн бүрээс", ru: "капот", dep: ["eng", "air", "dpf", "rad", "fan"], dir: [0, 1.3, 0.3], tool: "Кран, дүүжлүүр",
      info: "Хөдөлгүүрийг хамгаалах бүрээс; хойд хана нь радиаторын агаар гаргах сараалжтай.",
      checks: [go("latch", "Түгжээ, нугас, сараалж", "Нүдэн үзлэг", { fix: true, fixN: "Засварлах" })] },
    { k: "eng", n: "Дизель хөдөлгүүр (6 цилиндр, ≈150 кВт)", ru: "дизельный двигатель", dir: [0, 0.5, 1.3], tool: "Кран, хөдөлгүүрийн дүүжлүүр",
      info: "Турбо-цэнэглэгчтэй дизель (сургалтын утга): машиныг хөдөлгөж, хүчний авагчаар бөмбөрийн насосыг эргүүлнэ.",
      checks: [num("comp", "Цилиндрийн шахалт (хамгийн бага)", "бар", 28, [24, null], [20, null], "Компрессометр", { d: 0, fixN: "Хавхлага тохируулах" }),
        num("blow", "Картерийн хийн нэвчилт", "л/мин", 60, [0, 120], [0, 200], "Урсгал хэмжигч", { d: 0, fixN: "Поршений цагираг солих" })] },
    { k: "turbo", of: "eng", n: "Турбо-цэнэглэгч", ru: "турбокомпрессор", dir: [0, 0.35, -0.4],
      info: "Яндангийн хийн энергээр агаар шахна. Босоо амны люфт, тос гоожилтыг шалгана.",
      checks: [num("play", "Босоо амны радиаль люфт", "мм", 0.3, [0, 0.6], null, "Индикатор", { d: 2, repN: "Турбо солих" })] },
    { k: "air", n: "Агаар шүүгч", ru: "воздушный фильтр", dep: ["eng"], dir: [0, 0.8, 0.6],
      info: "Бүрээсээс дээш гарсан урьдчилсан цэвэрлэгч ба хоёр элементтэй шүүгч.",
      checks: [num("dp", "Шүүгчийн эсэргүүцэл", "кПа", 3.0, [0, 5.0], [0, 7.5], "Вакуумметр", { d: 1, fixN: "Элемент солих" })] },
    { k: "dpf", n: "Яндангийн цэвэршүүлэгч (DPF)", ru: "сажевый фильтр", dep: ["eng"], dir: [0, 0.8, -0.6],
      info: "Тоосонцор шүүгч ба катализатор: далд уурхайн агаарын чанарыг хамгаална.",
      checks: [num("bp", "Яндангийн эсрэг даралт", "кПа", 8, [0, 15], [0, 25], "Манометр", { d: 0, fixN: "Нөхөн сэргээх" })] },
    { k: "rad", n: "Радиатор", ru: "радиатор", dir: [-0.4, 0.6, 0.8],
      info: "Нугас руу харсан радиатор ба сэнсний бүрхүүл; хөргөх шингэн ба тос хөргөгчтэй.",
      checks: [num("frz", "Хөргөх шингэний хөлдөх цэг", "°C", -40, [null, -35], [null, -25], "Рефрактометр", { d: 0, fixN: "Антифриз нэмэх" })] },
    { k: "fan", n: "Хөргөлтийн сэнс", ru: "вентилятор", dep: ["eng"], dir: [0, 0.4, 0.8],
      info: "Хөдөлгүүрээс ремениар хөтлөгдөх сэнс.",
      checks: [num("belt", "Ремений хотойлт (100 Н)", "мм", 12, [8, 16], [5, 22], "Татлага хэмжигч", { d: 0, fixN: "Татлагыг тохируулах" })] },
    { k: "ftank", n: "Түлшний сав (≈180 л)", ru: "топливный бак", dir: [0, 0, 0.9],
      info: "Урд рамын баруун талын сав: түвшин мэдрэгч, тунадас гаргах бөглөөтэй (сургалтын утга).",
      checks: [go("leak", "Гоожилт, бэхэлгээ, усны тунадас", "Нүдэн үзлэг", { fix: true, fixN: "Тунадас гаргах" })] },
    { k: "conv", n: "Гидротрансформатор", ru: "гидротрансформатор", dep: ["eng"], dir: [0.4, 0.4, -0.8],
      info: "Хөдөлгүүрийн эргэлтийг шингэнээр дамжуулж, дүүрэн ачаатай өгсөхөд моментыг өсгөнө.",
      checks: [num("stall", "Зогсолтын эргэлт (stall)", "эрг/мин", 2100, [2000, 2200], [1900, 2300], "Тахометр", { on: "build", d: 0, fixN: "Тохируулах" })] },
    { k: "gbox", n: "Хурдны хайрцаг ба хүчний авагч", ru: "коробка передач с отбором мощности", dep: ["conv"], dir: [0.1, -0.15, 1.2], tool: "Кран, тэрэг",
      info: "Гидравлик фрикционоор ачаалал дор хурд солих хайрцаг; дээд талын хүчний авагч (PTO) бөмбөрийн насосыг эргүүлнэ.",
      checks: [num("cp", "Фрикционы шилжүүлэх даралт", "бар", 16, [14, 18], [12, 20], "Манометр", { on: "build", d: 1, fixN: "Хавхлага тохируулах" })] },
    { k: "park", crit: true, n: "Зогсоолын тоормос (пүршээр тавигдах)", ru: "стояночный тормоз", dep: ["gbox"], dir: [0, -0.3, 0.8],
      info: "Хайрцгийн хойд гаралтын диск дээрх пүршит тоормос: дүүрэн бөмбөртэй налуу дээр машиныг барина.",
      checks: [num("pad", "Накладын зузаан", "мм", 10, [4, null], null, "Штангенциркуль", { d: 1, repN: "Наклад солих" }),
        go("hold", "Барих туршилт (налуу дээр)", "Туршилт", { on: "build", fix: true, fixN: "Тохируулах" })] },
    { k: "shaft_f", n: "Урд кардан гол", ru: "передний карданный вал", dep: ["gbox"], dir: [0.3, -0.12, 1.0],
      info: "Хурдны хайрцгаас урд гүүрт эргэлт дамжуулах богино кардан.",
      checks: [num("uj", "Хэрээсийн люфт", "мм", 0.05, [0, 0.15], null, "Индикатор", { d: 2, repN: "Хэрээс солих" })] },
    { k: "shaft_r", n: "Хойд кардан гол (завсрын холхивчтой)", ru: "задний карданный вал", dep: ["gbox"], dir: [0, -0.12, 1.2],
      info: "Хурдны хайрцгаас нугасны дундуур хойд гүүр хүртэлх урт кардан; завсрын холхивчтой.",
      checks: [num("uj", "Хэрээсийн люфт", "мм", 0.05, [0, 0.15], null, "Индикатор", { d: 2, repN: "Хэрээс солих" })] },
  ];
}
function partsC() {
  return [
    { k: "cbase", fixed: true, n: "Холигчийн касетын суурь рам", ru: "рама кассеты-миксера",
      info: "Бөмбөрийн урд, хойд тулгуур, юүлүүрийн тулгуур бүхий касетын рам; 4 эргүүлэг түгжээгээр тээвэрлэгчид бэхлэгдэнэ.",
      checks: [ndt("crack", "Тулгуурын гагнаасны ан цав (НК)", "Соронзон нунтгийн НК"),
        num("run", "Бөмбөрийн хоосон эргэлтийн хурд (угсарсны дараа)", "эрг/мин", 12, [10, 14], [8, 16], "Тахометр", { on: "build", d: 1, fixN: "Урсгал хязгаарлагчийг тохируулах" })] },
    { k: "dwash", op: true, n: "Бөмбөрийг усаар угааж, хоослох", nb: "Бөмбөрийг шалгаж, ус нэмэх",
      info: "Бөмбөрийг урвуу эргүүлж бетоны үлдэгдлийг гаргаад, ус хийж эргүүлэн угаана. Бөмбөр рүү орох шаардлагатай бол LOTO-гоор эргэлтийг түгжиж, хаалттай орчны зөвшөөрөл авна.",
      dep: ["drum", "lhop", "chute"], tool: "Угаах шланг, юүлэх тавиур",
      checks: [go("res", "Бөмбөр дэх хатсан бетоны үлдэгдэл", "Нүдэн үзлэг", { fix: true, fixN: "Цохиж цэвэрлэх" })] },
    { k: "drel", op: true, n: "Бөмбөрийн гидравлик даралтыг бууруулах", nb: "Гидравликийг дүүргэж, эргэлтийг шалгах",
      info: "Хөдөлгүүрийг унтрааж, удирдлагын хөшүүргийг хоёр тийш шилжүүлэн гидромотор, хоолойн даралтыг гаргана. Даралттай холболтыг салгахыг хориглоно.",
      dep: ["dhose", "dmotor", "ctrlv", "chcyl"], tool: "Манометр, хамгаалах таг",
      checks: [go("p0", "Манометр 0 бар заасан эсэх", "Манометр", { fix: true, fixN: "Дахин даралт гаргах" })] },
    { k: "drum", crit: true, n: "Холигч бөмбөр (≈6 м³)", ru: "смесительный барабан", dep: ["dred", "roll1", "roll2"], dir: [0, 1.3, 0], tool: "Кран, бөмбөрийн дүүжлүүр (2 цэг)",
      info: "Дотроо мушгиа далбаатай бөмбөр: урагш эргэхэд бетоныг хутгаж, урвуу эргэхэд ам руу түлхэж буулгана (сургалтын утга). Хана, далбааны элэгдлийг хэмжинэ.",
      checks: [num("wall", "Бөмбөрийн ханын зузаан (цилиндр хэсэг)", "мм", 6, [4, null], null, "Хэт авиан зузаан хэмжигч", { d: 1, repN: "Бөмбөр солих" }),
        num("blade", "Мушгиа далбааны өндрийн элэгдэл", "%", 10, [0, 30], [0, 50], "Шугам", { d: 0, fixN: "Далбаа наах" })] },
    { k: "roll1", cls: "roller", n: "Тулгуур дугуй (зүүн)", ru: "опорный ролик", dir: [0, -0.3, -1.0],
      info: "Бөмбөрийн хойд цагирган замыг даах дугуй; холхивч, гадаргуун элэгдлийг шалгана.",
      checks: [num("dia", "Дугуйн диаметр (элэгдэл)", "мм", 180, [176, null], null, "Штангенциркуль", { d: 0, repN: "Дугуй солих" })] },
    { k: "roll2", cls: "roller", n: "Тулгуур дугуй (баруун)", ru: "опорный ролик", dir: [0, -0.3, 1.0],
      info: "Баруун талын тулгуур дугуй: зүүн талынхтай ижил, сольж болно.",
      checks: [num("dia", "Дугуйн диаметр (элэгдэл)", "мм", 180, [176, null], null, "Штангенциркуль", { d: 0, repN: "Дугуй солих" })] },
    { k: "dred", crit: true, n: "Бөмбөрийн планетар редуктор", ru: "планетарный редуктор барабана", dir: [0.6, 0.4, -0.9], tool: "Кран, момент түлхүүр",
      info: "Гидромоторын эргэлтийг ≈100 дахин бууруулж (сургалтын) бөмбөрийг эргүүлнэ; бөмбөрийн урд талыг даана. Тос, битүүмжлэлийг шалгана.",
      checks: [go("oil", "Тосны түвшин, металлын хольц", "Соронзон бөглөө", { fix: true, fixN: "Тос солих" })] },
    { k: "dmotor", n: "Бөмбөрийн гидромотор", ru: "гидромотор барабана", dep: ["dred"], dir: [0.8, 0.5, 0.3],
      info: "Насосны урсгалаар бөмбөрийг хоёр чиглэлд эргүүлнэ. Дренажийн урсгалаар дотоод гоожилтыг үнэлнэ.",
      checks: [num("leak", "Дренажийн урсгал", "л/мин", 1.2, [0, 2.5], [0, 4], "Урсгал хэмжигч", { on: "build", d: 1, fixN: "Битүүмжлэл солих" })] },
    { k: "ctrlv", n: "Бөмбөрийн удирдлагын хавхлага", ru: "распределитель барабана", dir: [0, 0.5, 0.9],
      info: "Бөмбөрийн эргэлтийн чиглэл, хурд ба хоолойн цилиндрийг удирдана; хамгаалах хавхлагатай.",
      checks: [num("pmax", "Хамгаалах хавхлагын даралт", "бар", 250, [240, 260], [220, 270], "Манометр", { on: "build", d: 0, fixN: "Тохируулах" })] },
    { k: "dhose", n: "Бөмбөрийн гидравлик хоолой", ru: "гидравлические рукава барабана", dep: ["ctrlv", "dmotor"], dir: [0, 0.6, 1.1],
      info: "Хүчний авагчийн насосноос нугасаар дамжин хавхлага, мотор, хоолойн цилиндр хүртэлх хоолой. Үрэгдэл, хагарлыг шалгана.",
      checks: [go("wear", "Үрэгдэл, хагарал, наслалт", "Нүдэн үзлэг", { fix: true, fixN: "Хоолой солих" })] },
    { k: "chute", n: "Буулгах хоолой (налуу тэвш)", ru: "разгрузочный лоток", dir: [-1.0, -0.2, 0.4],
      info: "Бөмбөрийн амнаас бетоныг шүршигчийн бункер рүү чиглүүлэх тэвш. Элэгдлийн доторлогоог шалгана.",
      checks: [num("liner", "Доторлогооны зузаан", "мм", 6, [3, null], null, "Хэт авиан зузаан хэмжигч", { d: 1, repN: "Доторлогоо солих" })] },
    { k: "chcyl", n: "Хоолой өргөх цилиндр", ru: "гидроцилиндр лотка", dep: ["chute"], dir: [-0.7, -0.4, 0.6],
      info: "Буулгах тэвшийг өргөж буулгана; тээврийн үед дээш хурааж түгжинэ.",
      checks: [go("leak", "Шток, гоожилт", "Нүдэн үзлэг", { fix: true, fixN: "Битүүмжлэгч солих" })] },
    { k: "lhop", n: "Ачих юүлүүр", ru: "загрузочная воронка", dep: ["drum"], dir: [-0.6, 0.9, 0],
      info: "Бетон зуурах үйлдвэрээс бетон хүлээн авах юүлүүр. Элэгдэл, бетоны хуримтлалыг шалгана.",
      checks: [go("clean", "Хатсан бетон, элэгдэл", "Нүдэн үзлэг", { fix: true, fixN: "Цэвэрлэх" })] },
    { k: "dpump", n: "Бөмбөрийн насос (хүчний авагч дээр)", ru: "насос привода барабана", dir: [0.1, 0.1, 1.0],
      info: "Хурдны хайрцгийн хүчний авагчид залгасан насос: хөдөлгүүр ажиллаж байхад бөмбөр зогсолтгүй эргэнэ.",
      checks: [num("eff", "Эзэлхүүний ашигт үйлийн коэффициент", "%", 94, [88, null], [82, null], "Урсгал хэмжигч", { d: 0, fixN: "Насос засварлах" })] },
    { k: "wtank", n: "Усны сав (≈400 л)", ru: "бак для воды", dir: [0, 0.7, 1.0],
      info: "Бөмбөрийг угаах, бетоны хөдөлгөөнийг зохицуулах ус. Түвшин, шүүрийг шалгана.",
      checks: [go("lvl", "Түвшин, шүүр, хагарал", "Нүдэн үзлэг", { fix: true, fixN: "Шүүр цэвэрлэх" })] },
    { k: "wpump", n: "Усны насос ба шланг", ru: "водяной насос", dep: ["wtank"], dir: [0.6, 0.2, 0.6],
      info: "Савнаас бөмбөрийн ам руу ус шахах цахилгаан насос ба шланг (≈4 бар, сургалтын).",
      checks: [num("p", "Гаралтын даралт", "бар", 4, [3, 5], [2, 6], "Манометр", { on: "build", d: 1, fixN: "Насос засварлах" })] },
  ];
}
function partsD() {
  return [
    { k: "dbase", fixed: true, n: "Кабины тулгуур ба цахилгааны суваг", ru: "опоры кабины и кабельные каналы",
      info: "Кабины резин дэртэй тулгуур, батарейн тавиур, газардуулгын шина.",
      checks: [num("rg", "Газардуулгын эсэргүүцэл (их бие – шина)", "Ом", 0.05, [0, 0.1], [0, 0.5], "Микроомметр", { on: "build", d: 2, fixN: "Цэвэрлэж чангалах" })] },
    { k: "keyout", op: true, n: "Гал асаах түлхүүрийг авч, жолооны хүрдэнд шошго зүүх", nb: "Шошгыг авч, түлхүүрийг буцаах",
      info: "Хөдөлгүүрийг унтрааж, түлхүүрийг авч өөртөө хадгална; жолооны хүрдэнд «Засвартай — асаахыг хориглоно» шошго зүүнэ.",
      dep: ["batiso"], tool: "Шошго, түлхүүрийн хайрцаг" },
    { k: "batiso", op: true, n: "Аккумуляторын гол таслуурыг таслах (LOTO)", nb: "Гол таслуурыг залгаж, 24 В хэлхээг шалгах",
      info: "Гол таслуурыг таслаж, цоож зүүнэ. ECU, мэдрэгч, гэрэл, стартерын холбогчийг зөвхөн тэжээлгүй үед сална.",
      dep: ["dash", "light_f", "light_r", "beacon", "cam", "harn", "starter"], tool: "Цоож, шошго" },
    { k: "cab", crit: true, n: "Жолоочийн кабин (ROPS/FOPS)", ru: "кабина водителя (ROPS/FOPS)", dir: [0.4, 1.0, -1.0], tool: "Кран, дүүжлүүр (4 цэг)",
      info: "Урд дугуйн дээрх битүү кабин: онхолдох ба унах чулуунаас хамгаалах бүтэц, агааржуулагч, суудал, жолооны хүрдтэй. Хамгаалах бүтцийг засахыг хориглоно.",
      fit: "Резин дэрний боолтыг ≈300 Н·м (сургалтын) чангална",
      checks: [ndt("weld", "ROPS тулгуурын гагнаасны ан цав (НК)", "Соронзон нунтгийн НК"), go("glass", "Шил, арчигч, хаалганы түгжээ", "Нүдэн үзлэг", { fix: true, fixN: "Шил солих" })] },
    { k: "dash", n: "Хяналтын самбар ба удирдлагын хянагч", ru: "приборная панель и контроллер", dep: ["cab"], dir: [0.6, 0.3, 0],
      info: "Хурд, даралт, температур, бөмбөрийн эргэлтийг харуулах дэлгэц ба хянагч; алдааны кодыг уншина.",
      checks: [go("dtc", "Алдааны код (оношлогоо)", "Оношлогооны дэлгэц", { on: "build", fix: true, fixN: "Мэдрэгч солих" })] },
    { k: "bat", n: "Аккумулятор 24 В (2 × 12 В)", ru: "аккумуляторные батареи", dir: [0, -0.2, -0.9],
      info: "Стартер ба удирдлагыг тэжээх хоёр батарей. Хүчдэл, клеммын исэлдэлтийг шалгана.",
      checks: [num("u", "Тайван үеийн хүчдэл (2 батарей)", "В", 25.4, [24.8, null], [23.6, null], "Мультиметр", { d: 1, fixN: "Цэнэглэх" })] },
    { k: "msw", n: "Аккумуляторын гол таслуур", ru: "выключатель массы", dep: ["bat"], dir: [0.2, 0.2, -0.8],
      info: "24 В хэлхээг батарейгаас бүрэн тасалдаг түлхүүртэй таслуур; LOTO цоож зүүх нүхтэй.",
      checks: [num("rc", "Шүргэлтийн эсэргүүцэл", "мОм", 0.5, [0, 1.0], [0, 3.0], "Микроомметр", { d: 1, fixN: "Шүргэгч цэвэрлэх" })] },
    { k: "alt", n: "Альтернатор (28 В)", ru: "генератор", dir: [0, 0.5, 0.7],
      info: "Хөдөлгүүрээс ремениар хөтлөгдөж батарейг цэнэглэнэ.",
      checks: [num("uc", "Цэнэглэх хүчдэл", "В", 28.2, [27.6, 28.8], [26.8, 29.4], "Мультиметр", { on: "build", d: 1, fixN: "Зохицуулагч солих" })] },
    { k: "starter", n: "Стартер", ru: "стартер", dir: [0, -0.2, -0.8],
      info: "Хөдөлгүүрийг асаах цахилгаан мотор ба соленоид. Асаах үеийн хүчдэлийн уналтыг хэмжинэ.",
      checks: [num("ud", "Асаах үеийн батарейн хүчдэл", "В", 21, [18, null], [16, null], "Мультиметр", { on: "build", d: 1, fixN: "Кабель, клемм цэвэрлэх" })] },
    { k: "harn", n: "Утасны багц (жгут)", ru: "жгут проводов", dep: ["msw", "alt", "starter"], dir: [0, -0.1, -1.3],
      info: "24 В тэжээл, CAN шугам, мэдрэгч, касетын залгуур хүртэлх утасны багц.",
      checks: [go("conn", "Холбогчийн исэлдэлт, үрэгдэл", "Нүдэн үзлэг", { fix: true, fixN: "Холбогч солих" })] },
    { k: "light_f", n: "Урд гэрэл (мөргөцөг, кабин)", ru: "передние фары", dep: ["harn"], dir: [0.6, 0.4, 0],
      info: "Замын ба ажлын LED гэрлүүд.",
      checks: [go("lamp", "Гэрэл, шил, бэхэлгээ", "Нүдэн үзлэг", { fix: true, fixN: "Гэрэл солих" })] },
    { k: "light_r", n: "Хойд гэрэл", ru: "задние фары", dep: ["harn"], dir: [-0.6, 0.3, 0],
      info: "Ухрах гэрэл, улаан габарит: бөмбөрийн ам, буулгах хоолойг гэрэлтүүлнэ.",
      checks: [go("lamp", "Гэрэл, дохионы ажиллагаа", "Туршилт", { fix: true, fixN: "Гэрэл солих" })] },
    { k: "beacon", n: "Анивчих дохио ба ухрах дуут дохио", ru: "проблесковый маяк", dep: ["harn", "cab"], dir: [0, 0.6, -0.3],
      info: "Шар анивчих гэрэл ба ухрах дуут дохио: далд замд явган хүнд анхааруулна.",
      checks: [go("test", "Ажиллагаа", "Туршилт", { on: "build", fix: true, fixN: "Солих" })] },
    { k: "cam", n: "Камер (урд, хойд)", ru: "камеры", dep: ["harn"], dir: [0, 0.6, 0],
      info: "Ухрах үед бөмбөрийн араас харах камер ба урд камер.",
      checks: [go("view", "Дүрс, линзний цэвэр", "Дэлгэц", { on: "build", fix: true, fixN: "Цэвэрлэх" })] },
  ];
}
function partsE() {
  return [
    { k: "ebase", fixed: true, n: "Касет холбох төмөр зам (тээвэрлэгч)", ru: "направляющие для кассеты",
      info: "Тээвэрлэгчийн хойд рам дээрх касет суулгах төмөр зам ба эргүүлэг түгжээний суурь.",
      checks: [go("rail", "Төмөр замын элэгдэл, тосолгоо", "Нүдэн үзлэг", { fix: true, fixN: "Цэвэрлэж тослох" }),
        go("lock", "Касет суулгасны дараа 4 түгжээний заагч «түгжсэн»", "Нүдэн үзлэг", { on: "build", fix: true, fixN: "Түгжээг дахин эргүүлж түгжих" })] },
    { k: "qc", op: true, n: "Гидравлик хурдан холбогч, цахилгаан залгуурыг салгах", nb: "Холбогч, залгуурыг холбож, ажиллагааг шалгах",
      info: "Хөдөлгүүрийг унтрааж хурдан холбогчийн даралтыг гаргаад салгаж, тоос орохоос хамгаалах таг суулгана; цахилгаан залгуурыг салгана.",
      dep: ["qcoup", "econn"], tool: "Хамгаалах таг, алчуур",
      checks: [go("leak", "Холбогчийн гоожилт", "Нүдэн үзлэг", { on: "build", fix: true, fixN: "Жийрэг солих" })] },
    { k: "legs", op: true, n: "Касетын тулгуур хөлийг буулгах", nb: "Тулгуур хөлийг хурааж түгжих",
      info: "Касетын 4 буланд эвхэгддэг хөлийг буулгаж, газарт тулгана; ингэснээр тээвэрлэгч касетын доороос гарч, өөр касет авна.",
      dep: ["deck"], tool: "Хөлийн түгжээний шон" },
    { k: "deck", crit: true, n: "Материалын тавцан (касетын рам)", ru: "кассета-платформа", dir: [0, 1.1, 0], tool: "Касетын тулгуур хөл, кран",
      info: "Тор, анкер, давирхай, сэлбэг зөөх тавцант касет: урд хамгаалах хана, булангийн түгжих цутгамалтай. Даац ≈8 т (сургалтын).",
      checks: [ndt("crack", "Булангийн цутгамал, гагнаас (НК)", "Соронзон нунтгийн НК"), go("floor", "Тавцангийн хэв гажилт", "Шугам", { fix: true, fixN: "Тэгшлэх" })] },
    { k: "tl1", cls: "tlock", n: "Эргүүлэг түгжээ (урд зүүн)", ru: "поворотный замок (твистлок)", dep: ["deck"], dir: [0.3, -0.4, -0.6],
      info: "Касетын булангийн цутгамалд орж 90° эргэн түгжинэ. Толгойн элэгдэл, пүршит бариулыг шалгана.",
      checks: [go("lock", "Түгжих толгой, бариулын пүрш", "Туршилт", { fix: true, fixN: "Түгжээ солих" })] },
    { k: "tl2", cls: "tlock", n: "Эргүүлэг түгжээ (урд баруун)", ru: "поворотный замок", dep: ["deck"], dir: [0.3, -0.4, 0.6],
      info: "Урд баруун булангийн түгжээ: бусадтайгаа ижил, сольж болно.",
      checks: [go("lock", "Түгжих толгой, бариулын пүрш", "Туршилт", { fix: true, fixN: "Түгжээ солих" })] },
    { k: "tl3", cls: "tlock", n: "Эргүүлэг түгжээ (хойд зүүн)", ru: "поворотный замок", dep: ["deck"], dir: [-0.3, -0.4, -0.6],
      info: "Хойд зүүн булангийн түгжээ.",
      checks: [go("lock", "Түгжих толгой, бариулын пүрш", "Туршилт", { fix: true, fixN: "Түгжээ солих" })] },
    { k: "tl4", cls: "tlock", n: "Эргүүлэг түгжээ (хойд баруун)", ru: "поворотный замок", dep: ["deck"], dir: [-0.3, -0.4, 0.6],
      info: "Хойд баруун булангийн түгжээ.",
      checks: [go("lock", "Түгжих толгой, бариулын пүрш", "Туршилт", { fix: true, fixN: "Түгжээ солих" })] },
    { k: "qcoup", n: "Гидравлик хурдан холбогч", ru: "быстроразъёмные соединения", dep: ["deck"], dir: [0.6, 0.3, 0.6],
      info: "Касетын гидравлик хэрэглэгчийг (бөмбөр, кран) тээвэрлэгчийн насостой холбоно. Битүүмжлэл, таг, цэврийг шалгана.",
      checks: [go("seal", "Битүүмжлэл, тоос хамгаалах таг", "Нүдэн үзлэг", { fix: true, fixN: "Холбогч солих" })] },
    { k: "econn", n: "Касетын цахилгаан залгуур", ru: "электроразъём кассеты", dep: ["deck"], dir: [0.6, 0.3, -0.6],
      info: "Касетын гэрэл, мэдрэгч, хавхлагын тэжээл ба дохиог дамжуулах битүүмжилсэн залгуур.",
      checks: [go("pin", "Туйлын исэлдэлт, битүүмжлэл", "Нүдэн үзлэг", { fix: true, fixN: "Цэвэрлэх" })] },
    { k: "stakes", n: "Хажуугийн шон ба хашлага", ru: "боковые стойки", dep: ["deck"], dir: [0, 0.6, 1.2],
      info: "Ачааг хажуу тийш гулсахаас хамгаалах салдаг шон, хашлага.",
      checks: [go("fix", "Шон, түгжээ", "Нүдэн үзлэг", { fix: true, fixN: "Засварлах" })] },
    { k: "pal1", n: "Төмөр торны боодол (тавиуртай)", ru: "пачка арматурной сетки", dep: ["stakes"], dir: [0.3, 0.9, 0],
      info: "Анкерын бэхэлгээний төмөр тор: тавиур дээр боож, ачааны төвийг дунд тавина.",
      checks: [go("tie", "Боолт, тавиурын бүрэн бүтэн байдал", "Нүдэн үзлэг", { fix: true, fixN: "Дахин боох" })] },
    { k: "pal2", n: "Анкер, давирхайн хайрцгууд", ru: "ящики с анкерами и ампулами", dep: ["stakes"], dir: [-0.3, 0.9, 0],
      info: "Анкер ба давирхайн капсулын хайрцаг: давирхайг халуун, нарнаас хамгаалж, хугацааг шалгана.",
      checks: [num("t", "Давирхайн хадгалах температур", "°C", 18, [5, 25], null, "Термометр", { d: 0, repN: "Сэлгэх (хугацаа дууссан)" })] },
    { k: "strap", crit: true, n: "Ачаа бэхлэх оосор, чангалуур", ru: "стяжные ремни", dep: ["pal1", "pal2"], dir: [0, 1.2, 0.4],
      info: "Ачааг тавцанд бэхлэх оосор ба чангалуур: тоормослох, налуугаар явахад ачаа шилжихээс сэргийлнэ. Урагдал, чангалгыг шалгана.",
      checks: [go("cut", "Оосрын урагдал, чангалуур", "Нүдэн үзлэг", { fix: true, fixN: "Оосор солих" })] },
  ];
}

/* ======================= ажлын байр: харагдац, шошго ======================= */
const DEF = [
  { k: "A", n: "Тээвэрлэгч", dir: [0.72, 0.42, 1], area: { x: [-6.5, 5.0], z: [2.4, 8] }, parts: partsA,
    views: [{ k: "all", n: "Машин", c: [-0.8, 1.7, 0], h: [5.4, 1.7, 1.4], dir: [0.72, 0.42, 1] }, { k: "art", n: "Нугас, жолоо", c: [0, 0.8, 0], h: [1.1, 0.5, 0.8], dir: [0.3, 0.85, 0.9] },
      { k: "axle", n: "Урд гүүр, дугуй", c: [AXF, 0.66, 0.5], h: [0.9, 0.7, 0.7], dir: [0.35, 0.25, 1] }, { k: "ex", n: "Задаргаа", c: [-0.6, 1.6, 0.3], h: [5.4, 1.8, 2.4], dir: [0.7, 0.55, 1] }],
    lbl: [["Урд рам", "frame", [2.9, 1.12, 0.56], [0, -0.4, 0.4]], ["Касет холбох төмөр зам", "frame", [-2.4, 1.24, 0.45], [0, 0.3, 0.6]], ["Нугасны тэнхлэг", "pin_u", [0, 1.17, 0], null, 1],
      ["Жолооны цилиндр", "steer2", [0.1, 0.97, 0.47], [0, -0.35, 0.4]], ["Урд гүүр", "axle_f", [AXF, R0, 0.3], [0, -0.45, 0.3]], ["Хойд гүүр", "axle_r", [AXR, R0, 0.3], [0, -0.45, 0.3]],
      ["Дугуй", "wheel4", [AXR, 1.32, 1.0]], ["Мөргөцөг", "tow", [FF.x1 + 0.1, 1.1, 0.5]]] },
  { k: "B", n: "Хөдөлгүүр, дамжуулга", dir: [0.45, 0.7, 1], area: { x: [-2.0, 5.0], z: [2.4, 7.5] }, parts: partsB,
    views: [{ k: "bay", n: "Хөдөлгүүрийн тасалгаа", c: [1.45, 1.3, 0.1], h: [1.9, 1.05, 1.25], dir: [0.35, 0.75, 1] }, { k: "drive", n: "Дамжуулга", c: [0.4, 0.6, 0], h: [3.4, 0.35, 0.6], dir: [0.15, 0.3, 1] },
      { k: "ex", n: "Задаргаа", c: [1.3, 1.4, 0.4], h: [2.8, 1.5, 2.3], dir: [0.35, 0.8, 1] }],
    lbl: [["Хөдөлгүүрийн бүрээс", "hood", [1.3, 1.97, 0.45]], ["Дизель хөдөлгүүр", "eng", [1.3, 1.55, 0.15], null, 1], ["Турбо", "turbo", [1.05, 1.6, -0.34], null, 1],
      ["Агаар шүүгч", "air", [1.92, 2.18, 0.3]], ["Радиатор", "rad", [0.6, 1.84, 0.3], null, 1], ["DPF", "dpf", [1.9, 2.28, -0.4]], ["Түлшний сав", "ftank", [1.2, 1.08, 0.98], [0, 0.3, 0.3]],
      ["Гидротрансформатор", "conv", [1.87, 1.3, 0.1], null, 1], ["Хурдны хайрцаг", "gbox", [2.2, 0.45, 0.28], [0, -0.4, 0.4]], ["Кардан гол", "shaft_r", [-0.5, 0.66, 0.05], [0, -0.4, 0.4]]] },
  { k: "C", n: "Бетон холигч бөмбөр (касет)", dir: [-0.4, 0.45, 1], area: { x: [-7.5, 1.0], z: [2.4, 8] }, parts: partsC,
    views: [{ k: "drum", n: "Бөмбөр", c: [-3.0, 2.0, 0], h: [3.0, 1.2, 1.0], dir: [-0.4, 0.45, 1] }, { k: "rear", n: "Ам, юүлүүр, хоолой", c: [-5.2, 2.3, 0], h: [0.95, 0.95, 0.8], dir: [-1, 0.5, 0.65] },
      { k: "ex", n: "Задаргаа", c: [-2.5, 2.0, 0.3], h: [3.6, 1.6, 2.2], dir: [-0.3, 0.6, 1] }],
    lbl: [["Холигч бөмбөр", "drum", add3(DS(1.2), DOWN, -0.76)], ["Редуктор", "dred", add3(DS(-0.16), [0, 0.23, 0]), [0.2, 0.35, 0.2]], ["Гидромотор", "dmotor", DS(-0.42), [0.3, 0.3, 0.3]],
      ["Тулгуур дугуй", "roll2", ROLLC(1), [0, -0.35, 0.4]], ["Буулгах хоолой", "chute", [-5.6, 1.98, 0.2], [-0.2, -0.3, 0.3]], ["Ачих юүлүүр", "lhop", [-5.08, 3.28, 0.4]],
      ["Удирдлагын хавхлага", "ctrlv", [-1.3, 1.6, 0.6]], ["Усны сав", "wtank", [2.9, 2.07, 0.5]], ["Бөмбөрийн насос", "dpump", [2.2, 1.12, -0.2], [0.2, -0.3, -0.4], 1]] },
  { k: "D", n: "Цахилгаан, кабин", dir: [0.55, 0.45, -1], area: { x: [-2.5, 5.5], z: [-2.4, -7.5] }, parts: partsD,
    views: [{ k: "elec", n: "Кабин ба цахилгаан", c: [2.2, 1.6, -0.4], h: [2.4, 1.3, 1.2], dir: [0.45, 0.5, -1] }, { k: "cab", n: "Кабин дотор", c: [3.0, 2.1, -0.55], h: [0.95, 0.85, 0.7], dir: [0.55, 0.45, -1] },
      { k: "ex", n: "Задаргаа", c: [1.8, 1.7, -0.6], h: [3.0, 1.6, 2.4], dir: [0.4, 0.6, -1] }],
    lbl: [["Кабин (ROPS/FOPS)", "cab", [2.6, CAB.y1 + 0.07, CAB.z0]], ["Хяналтын самбар", "dash", [3.5, 2.08, -0.8], [0.3, 0.25, -0.3], 1], ["Аккумулятор", "bat", [0.9, 0.84, -0.9]],
      ["Гол таслуур", "msw", [1.38, 1.0, -0.76], [0.2, 0.3, -0.3]], ["Стартер", "starter", [1.58, 0.88, -0.37], [0.1, -0.35, -0.3], 1], ["Анивчих дохио", "beacon", [2.5, CAB.y1 + 0.22, -0.9]],
      ["Урд гэрэл", "light_f", [FF.x1 + 0.13, 1.25, -0.58]], ["Камер", "cam", [CAB.x1 - 0.1, CAB.y1 + 0.16, -0.55], [0.3, 0.3, 0]]] },
  { k: "E", n: "Касет солих: материалын тавцан", dir: [-0.3, 0.7, 1], area: { x: [-7.5, 1.0], z: [2.4, 8] }, parts: partsE,
    views: [{ k: "plat", n: "Материалын тавцан", c: [-3.0, 1.8, 0], h: [2.7, 0.8, 1.2], dir: [-0.3, 0.7, 1] }, { k: "if", n: "Холбох хэсэг", c: [-0.9, 1.35, 0], h: [0.6, 0.4, 0.7], dir: [0.6, 0.6, 1] },
      { k: "ex", n: "Задаргаа", c: [-3.0, 1.9, 0.3], h: [3.0, 1.5, 2.2], dir: [-0.3, 0.7, 1] }],
    lbl: [["Материалын тавцан", "deck", [-3.0, DECK.y + 0.05, DECK.hw], [0, -0.35, 0.4]], ["Эргүүлэг түгжээ", "tl2", [TLK[1][0], RF.y1 + 0.1, TLK[1][1]], [0.2, -0.4, 0.5], 1],
      ["Хурдан холбогч", "qcoup", [-0.6, 1.52, 0.4], [0.3, 0.3, 0.3]], ["Цахилгаан залгуур", "econn", [-0.6, 1.5, -0.4], [0.3, 0.3, -0.3]], ["Хашлага", "stakes", [-2.9, 2.1, DECK.hw]],
      ["Төмөр тор", "pal1", [-1.85, 1.96, 0.3]], ["Анкер, давирхай", "pal2", [-4.2, 2.1, 0.3]], ["Оосор", "strap", [-3.45, 2.14, 0.0], [0, 0.35, 0.3]]] },
];

/* ======================= лаборатори ======================= */
function lab(X) {
  const SG = window.SGPro, KA = window.SGProAsm;
  if (!SG || !SG.view || !KA) throw new Error("3D үзүүлэгч ачаалагдсангүй");
  const TITLE = "Бетон, материал тээврийн машин (касеттай): бүтэц, задаргаа";
  const V = SG.view(X, { title: TITLE, bg: ["#868079", "#29272a"], pattern: SG.pattern && SG.pattern.blueprint });
  const T = V.THREE, K = kit(V), MT = mats(V), PC = build(K, MT);
  const labels = [];
  const label = (text, parent, pos, o = {}) => {
    const a = new T.Object3D(); a.position.set(pos[0], pos[1], pos[2]); parent.add(a);
    const l = V.label(text, a, Object.assign({ group: "wl", size: 0.1, off: [0, 0.38, 0] }, o)); labels.push(l); return l;
  };
  const labelW = (text, obj, w, o) => { obj.updateMatrixWorld(true); const p = obj.worldToLocal(new T.Vector3(w[0], w[1], w[2])); return label(text, obj, [p.x, p.y, p.z], o); };
  const pick0 = (g) => { g.traverse((m) => { m.userData.noPick = true; m.userData.noShadow = true; }); return g; };
  const prop = (name, fill) => { const bg = new K.Bag(); fill(bg); const o = new T.Group(); o.name = name; bg.bake(o); return o; };
  const fin = (g, o) => { o.visible = false; g.add(pick0(o)); return o; };
  const vis = (o, t) => { o.visible = t > 0.01; };

  /* ---- эргэдэг бөмбөр: локал тэнхлэг y = DU ---- */
  const pivots = [];
  let DPL = null; // бөмбөрийн геометр нэг удаа барьж, бүх хуулбарт хуваалцана
  function drumPivot() {
    const piv = new T.Group(); piv.name = "drumPivot";
    piv.position.set(DF[0], DF[1], DF[2]); piv.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(DU[0], DU[1], 0));
    const spin = new T.Group(); spin.name = "spin"; piv.add(spin);
    if (DPL) { for (const [geo, mt] of DPL) spin.add(new T.Mesh(geo, mt)); pivots.push(spin); return piv; }
    const b = new K.Bag();
    b.add(MT.drumP, K.lathe(DRUMP, 48));
    b.add(MT.steel, K.cyl(RR, RR, 0.1, 40).translate(0, SR, 0)); b.add(MT.dark, K.cyl(RR + 0.02, RR + 0.02, 0.03, 40).translate(0, SR - 0.06, 0));
    b.add(MT.dark, K.cyl(0.3, 0.3, 0.05, 32).translate(0, -0.03, 0)); b.add(MT.steel, K.torus(0.39, 0.02, 6, 32).rotateX(Math.PI / 2).translate(0, 3.9, 0));
    const rAt = (s) => (s < 0.45 ? 0.4 + (0.35 * s) / 0.45 : s < 1.7 ? 0.75 : s < 3.55 ? 0.75 - (0.35 * (s - 1.7)) / 1.85 : 0.4 - (0.04 * (s - 3.55)) / 0.35);
    for (const ph0 of [0, Math.PI]) {
      const pts = []; for (let i = 0; i <= 40; i++) { const s = 0.1 + (i * 3.7) / 40, a = ph0 + (s / 3.7) * TAU * 1.25, r = rAt(s) + 0.006; pts.push([r * Math.cos(a), s, r * Math.sin(a)]); }
      b.add(MT.body, K.tube(pts, 0.03, 80, 5));
    }
    for (let i = 0; i < 8; i++) { const a = (i * TAU) / 8; b.add(MT.dark, K.box(0.05, 0.14, 0.05).translate(0.79 * Math.cos(a), 1.0, 0.79 * Math.sin(a))); }
    DPL = b.list(); for (const [geo, mt] of DPL) spin.add(new T.Mesh(geo, mt));
    pivots.push(spin); return piv;
  }
  function part(name, fill, extra) { const b = new K.Bag(); fill(b); return K.grp(b, name, extra); }
  const casG = [];
  function sub(keys, extra) { const b = new K.Bag(); for (const k of keys) if (PC[k]) PC[k](b); const g = new T.Group(); b.bake(g); for (const o of extra || []) g.add(o); return g; }
  /* ---- суурь (fixed) = эд анги биш цөм + бусад ажлын байрын эд ангиуд (+ касет). Цөм, ажлын байр бүрийн блок ба касетыг нэг удаа
     нэгтгэж, геометрийг нь бүх ажлын байрын суурьт хуваалцана (машиныг 5 удаа биш ≈2 удаа барина) ---- */
  const GC = new Map();
  const meshes = (L) => L.map(([geo, mt]) => new T.Mesh(geo, mt));
  function shared(key, keys) {
    let L = GC.get(key);
    if (!L) { const b = new K.Bag(); for (const k of keys) if (PC[k]) PC[k](b); L = b.list(); GC.set(key, L); }
    return meshes(L);
  }
  function sharedG(key, keys, extra) { const g = new T.Group(); for (const m of shared(key, keys)) g.add(m); for (const o of extra || []) g.add(o); return g; }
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

  /* ---- ажилбарын дүрслэл ---- */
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
  const OPV = {
    secure(g) {
      const o = fin(g, prop("chocks", (b) => {
        for (const [x, d] of [[AXF - 0.65, -1], [AXR + 0.65, 1]]) for (const s of [-1, 1]) b.add(MT.prop, K.rbox(0.26, 0.16, 0.24, 0.02).rotateZ(d * 0.45).translate(x, 0.08, s * TZ));
        b.add(MT.red, K.rodG([-0.62, 0.98, -0.66], [0.66, 0.98, -0.62], 0.03, 0.03, 12)); for (const x of [-0.62, 0.66]) b.add(MT.steel, K.cylZ(0.02, 0.12, 10).translate(x, 0.98, -0.64));
      }));
      return (t) => { vis(o, t); o.position.y = (1 - t) * 0.5; };
    },
    deflate(g) {
      const gg = gauge(g, [AXR, R0 + 0.15, TZ + 0.32]);
      const cage = fin(g, prop("cage", (b) => {
        for (let i = 0; i < 6; i++) b.add(MT.prop, K.rodG([i * 0.28, 0, 0], [i * 0.28, 1.5, 0], 0.015, 0.015, 6));
        b.add(MT.prop, K.rodG([0, 1.5, 0], [1.4, 1.5, 0], 0.02, 0.02, 6));
      }));
      return (t) => { gg(t); vis(cage, t); cage.position.set(AXR - 0.7, 0, TZ + 0.6 + (1 - t) * 0.8); };
    },
    jack(g) {
      const st = [];
      for (const x of [2.3, 3.9, -1.5, -4.6]) for (const s of [-1, 1]) {
        const o = prop("stand", (b) => { b.add(MT.prop, K.rbox(0.36, 0.04, 0.36, 0.01).translate(0, 0.02, 0)); b.add(MT.prop, K.rbox(0.1, 0.74, 0.1, 0.01).translate(0, 0.39, 0));
          b.add(MT.dark, K.rbox(0.24, 0.05, 0.14, 0.01).translate(0, 0.775, 0)); });
        o.position.set(x, 0, s * 0.48); st.push(fin(g, o));
      }
      return (t) => { for (const o of st) { vis(o, t); o.scale.set(1, Math.max(0.01, t), 1); } };
    },
    drain: (g) => tray(g, [1.3, 0, 0], [0, 0, 1.6]),
    fuel(g) {
      const h = fin(g, prop("lever", (b) => { b.add(MT.red, K.box(0.16, 0.02, 0.02).translate(0.08, 0, 0)); b.add(MT.dark, K.cylZ(0.02, 0.04, 10)); }));
      h.position.set(0.7, 0.62, 0.99); const tg = tag(g, [0.8, 0.76, 1.0]);
      return (t) => { vis(h, t); h.rotation.z = -t * Math.PI / 2; tg(t); };
    },
    dwash(g) {
      const tr = tray(g, [-5.75, 0, 0], [0, 0, 1.6]);
      const wand = fin(g, prop("wand", (b) => { b.add(MT.black, K.rodG([0, 0, 0], [0.5, 0.25, 0], 0.02, 0.02, 10)); b.add(MT.red, K.rbox(0.08, 0.14, 0.05, 0.01).translate(0.45, 0.2, 0));
        b.add(MT.steel, K.rodG([0, 0, 0], [0.12, -0.04, 0], 0.012, 0.008, 8)); }));
      return (t) => { tr(t); vis(wand, t); wand.position.set(-5.35 - (1 - t) * 0.5, 2.55, 0.25); };
    },
    drel: (g) => gauge(g, [-1.3, 1.82, 0.62]),
    keyout: (g) => tag(g, [3.27, 1.92, -0.44]),
    batiso: (g) => tag(g, [1.38, 0.98, -0.83]),
    bloto: (g) => tag(g, [3.27, 1.92, -0.44]),
    sdepress: (g) => gauge(g, [-0.35, 1.3, 0.72]),
    qc(g) {
      const caps = fin(g, prop("caps", (b) => { for (const z of [0.32, 0.46]) b.add(MT.red, K.cylX(0.035, 0.04, 12).translate(-0.47, 1.42, z)); b.add(MT.red, K.cylX(0.045, 0.04, 12).translate(-0.48, 1.41, -0.4)); }));
      const gg = gauge(g, [-0.67, 1.7, 0.39]);
      return (t) => { gg(t); vis(caps, t); caps.position.x = (1 - t) * 0.5; };
    },
    legs(g) {
      const ls = [];
      for (const x of [-1.0, -5.25]) for (const s of [-1, 1]) {
        const o = prop("leg", (b) => {
          b.add(MT.yel, K.rbox(0.1, DECK.y - 0.03, 0.1, 0.01).translate(0, -(DECK.y - 0.03) / 2, 0));
          b.add(MT.dark, K.rbox(0.26, 0.03, 0.26, 0.006).translate(0, -(DECK.y - 0.03) + 0.015, 0));
        });
        o.position.set(x, DECK.y - 0.03, s * (DECK.hw - 0.08)); ls.push(fin(g, o));
      }
      return (t) => { for (const o of ls) { vis(o, t); o.scale.set(1, Math.max(0.01, t), 1); } };
    },
  };
  const opFns = {};

  function makeScope(d, parts, g) {
    const mine = MINE.get(d.k), fx = parts.find((p) => p.fixed).k, P = {};
    const drumIn = d.k === "C", platIn = d.k === "E", tog = !drumIn && !platIn;
    const extra = baseOf(d.k, mine);
    if (drumIn) extra.push(sub(DRUM_PC.filter((k) => !mine.has(k)), mine.has("drum") ? [] : [drumPivot()]));
    if (platIn) extra.push(sub(PLAT_PC.filter((k) => !mine.has(k))));
    if (tog) { const gD = sharedG("_drum", DRUM_PC, [drumPivot()]), gP = sharedG("_plat", PLAT_PC); gD.name = "casD"; gP.name = "casP"; extra.push(gD, gP); casG.push([gD, gP]); }
    P[fx] = K.grp(null, fx, extra);
    for (const k of mine) P[k] = part(k, (b) => { if (PC[k]) PC[k](b); else console.error("uut: дүүргэгч алга — " + k); }, k === "drum" ? [drumPivot()] : undefined);
    for (const p of parts) if (p.op && OPV[p.k]) { try { opFns[p.k] = OPV[p.k](g); } catch (err) { console.error(err); } }
    for (const [txt, k, w, off, inner] of d.lbl) if (P[k]) labelW(txt, P[k], w, Object.assign(off ? { off } : {}, inner ? { group: "wi" } : {}));
    applyCas();
    return P;
  }
  const SCOPES = DEF.map((d) => { const parts = d.parts(); return { k: d.k, n: d.n, y: 0, dir: d.dir, area: d.area, views: d.views, parts, make: (g) => makeScope(d, parts, g) }; });
  for (const S of SCOPES) for (const p of S.parts) if (p.op && OPV[p.k]) p.run = (t) => { const f = opFns[p.k]; if (f) f(t); };
  // ажлын байр бүрийн эд ангийн түлхүүр (MINE), блок (OWN — дүүргэгч бүр нэг л блокт; касетынх тусдаа) ба цөм (CORE)
  const MINE = new Map(SCOPES.map((S) => [S.k, new Set(S.parts.filter((p) => !p.op && !p.fixed).map((p) => p.k))]));
  const OWN = new Map(SCOPES.map((S) => [S.k, []])), CORE = [], CAS = new Set([...DRUM_PC, ...PLAT_PC]);
  for (const k of Object.keys(PC)) {
    if (CAS.has(k)) continue;
    const S = SCOPES.find((s) => MINE.get(s.k).has(k)); if (S) OWN.get(S.k).push(k); else CORE.push(k);
  }

  /* ---- урсгалын анимаци ---- */
  const flowG = new T.Group(); flowG.name = "flow"; flowG.visible = false; V.root.add(flowG);
  const fGeo = new T.SphereGeometry(0.045, 10, 8), _m = new T.Matrix4();
  const FL = FLOWS.map((F) => {
    const pts = F.pts.map((p) => new T.Vector3(p[0], p[1], p[2] || 0)), seg = [];
    let len = 0; for (let i = 1; i < pts.length; i++) { const l = pts[i].distanceTo(pts[i - 1]); seg.push(l); len += l; }
    const n = Math.max(6, Math.round(len / 0.3)), mt = new T.MeshBasicMaterial({ color: F.c, transparent: true, opacity: 0.95, depthTest: false, depthWrite: false });
    mt.userData.own = true;
    const im = V.inst(fGeo, mt, new Array(n).fill(0).map(() => ({ pos: [0, -50, 0] })));
    im.frustumCulled = false; im.renderOrder = 6; im.userData.noPick = true; im.userData.noBounds = true; im.userData.noShadow = true; flowG.add(im);
    return { im, pts, seg, len, n, drum: !!F.drum };
  });
  const _p = new T.Vector3();
  function flowAt(F, s) {
    s = ((s % F.len) + F.len) % F.len;
    for (let i = 0; i < F.seg.length; i++) { if (s <= F.seg[i] || i === F.seg.length - 1) return _p.copy(F.pts[i]).lerp(F.pts[i + 1], F.seg[i] > 0 ? Math.min(1, s / F.seg[i]) : 0); s -= F.seg[i]; }
    return _p.copy(F.pts[0]);
  }
  let ph = 0;
  function stepFlow() {
    for (const F of FL) {
      F.im.visible = !F.drum || cas === "drum";
      for (let i = 0; i < F.n; i++) { const p = flowAt(F, (i * F.len) / F.n + ph); F.im.setMatrixAt(i, _m.makeTranslation(p.x, p.y, p.z)); }
      F.im.instanceMatrix.needsUpdate = true;
    }
  }

  /* ---- төлөв, харагдац ---- */
  let xr = false, sys = false, flow = false, spin = true, cas = "drum", A = null, visKey = "";
  const calc = { Ld: 2.5, vL: 10, vE: 14, tl: 6, Vd: 6, Q: 12, tm: 150, Tn: 6 };
  const PR = { Ld: [0.5, 8], vL: [5, 20], vE: [5, 25], tl: [3, 15], Vd: [3, 8], Q: [4, 25], tm: [60, 240], Tn: [4, 9] };
  const TMAN = 4;
  function applyCas() { for (const [gD, gP] of casG) { gD.visible = cas === "drum"; gP.visible = cas !== "drum"; } }
  const SYS = [["hyd", "#f97316"], ["ecab", "#facc15"], ["cool", "#3b82f6"], ["fuel", "#22c55e"], ["wat", "#38bdf8"]];
  const applySys = () => { for (const [k, c] of SYS) { const m = MT[k]; m.color.set(sys ? c : "#1c1e21"); m.emissive.set(sys ? c : "#000000"); m.emissiveIntensity = sys ? 0.22 : 0; } };
  const applyXr = () => {
    if (MT.skin.transparent !== xr) { MT.skin.transparent = xr; MT.skin.opacity = xr ? 0.16 : 1; MT.skin.depthWrite = !xr; MT.skin.needsUpdate = true; }
    V.root.traverse((m) => { if (m.isMesh && m.material === MT.skin) m.userData.noPick = xr; });
  };
  const setGround = () => { try { V.ground({ size: [16, 9], y: 0 }); } catch {} };
  function syncVis() {
    if (!A) return;
    const view = A.mode === "view", ex = A.ex, k = [A.scope, view, ex > 0.12, xr, cas].join("|");
    if (k !== visKey) {
      visKey = k;
      try { V.labelGroup("wl", view); V.labelGroup("wi", view && (xr || ex > 0.12)); } catch {}
      applyXr(); applyCas();
    }
    flowG.visible = flow && view && ex < 0.02;
  }
  function res() {
    const { Ld, vL, vE, tl, Vd, Q, tm, Tn } = calc, drum = cas === "drum";
    const tL = (Ld / vL) * 60, tE = (Ld / vE) * 60, td = drum ? (Vd / Q) * 60 : tl, T = tl + tL + td + tE + TMAN;
    const age = tl + tL + td, marg = tm - age, N = drum ? Math.ceil(T / td - 1e-9) : NaN, idle = drum ? Math.max(0, T - td) : NaN, trips = Math.floor((Tn * 60) / T);
    return { tL, tE, td, T, age: drum ? age : NaN, marg: drum ? marg : NaN, N, idle, trips, vol: drum ? trips * Vd : NaN, drum };
  }
  function calcHtml() {
    const r = res(), { Ld, vL, vE, tl, Vd, Q, tm, Tn } = calc;
    const head = `<b>Тээврийн мөчлөг</b> (${r.drum ? "бетон холигч бөмбөр" : "материалын тавцан"}; зам нэг тийш ${nf(Ld, 1)} км)<br>`
      + `Ачих ${nf(tl, 0)} мин + ачаатай явах ${nf(Ld, 1)}/${nf(vL, 0)}·60 = ${nf(r.tL, 1)} мин + ${r.drum ? `буулгах V/Q = ${nf(Vd, 1)}/${nf(Q, 0)}·60` : "буулгах"} = ${nf(r.td, 1)} мин`
      + ` + хоосон буцах ${nf(Ld, 1)}/${nf(vE, 0)}·60 = ${nf(r.tE, 1)} мин + маневр ${TMAN} мин → <b>T = ${nf(r.T, 1)} мин</b><br>`
      + `Ээлжид (${nf(Tn, 1)} ц): ⌊60·T<sub>ээлж</sub>/T⌋ = <b>${r.trips} рейс</b>${r.drum ? `, ${nf(r.vol, 0)} м³ бетон` : ""}<br>`;
    if (!r.drum) return head + "Бетоны хадгалах хугацаа, шүршигчийн хэмнэлийг тооцохын тулд «Касет» = «Бетон холигч бөмбөр» сонгоно уу.<br>Хугацаа, хурд — сургалтын утга.";
    const ok = r.marg >= 0;
    return head + `<b>Бетоны хадгалах хугацаа</b> (холилтоос хойш): ачих + тээвэрлэх + буулгах = ${nf(tl, 0)} + ${nf(r.tL, 1)} + ${nf(r.td, 1)} = <b>${nf(r.age, 0)} мин</b> `
      + `≤ ${nf(tm, 0)} мин? — <b>${ok ? "Тийм, нөөц " + nf(r.marg, 0) + " мин" : "Үгүй, " + nf(-r.marg, 0) + " мин хэтэрсэн: зам богиносгох, хурдасгах эсвэл саатуулагч нэмэх"}</b><br>`
      + `<b>Шүршигчийг тасралтгүй хангах хэмнэл</b>: шүршигч нэг ачааг ${nf(r.td, 1)} минутад дуусгана → ⌈T / t<sub>буулгах</sub>⌉ = <b>${r.N} машин</b>; нэг машинтай бол шүршигч ${nf(r.idle, 0)} мин хүлээнэ<br>`
      + `Хугацаа, хурд — сургалтын утга; бетоны хадгалах хугацааг жор, температур, нэмэлтээр лабораториор тогтооно.`;
  }

  A = KA.create(V, X, {
    scopes: SCOPES, seed: 23, title: TITLE, level: "Засвар үйлчилгээ — сургалтын загвар", defectRate: 0.25, minDefects: 2,
    intro: "«Задралын зэрэг»-ээр машиныг задалж, эд анги дээр дарж нэр, үүргийг уншаарай. «Касет» сонголтоор бөмбөр ба материалын тавцанг " +
      "сольж харна. «Задлах дасгал» — аюулгүй байдлын ажилбар, дараалал, хэмжилт; «Угсрах дасгал» — буцааж угсрах. Бүх норм — сургалтын утга.",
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
    goal: "Далд уурхайн бетон, материал тээврийн машины хугалагдах тээвэрлэгч, хөдөлгүүр-дамжуулга, бетон холигч бөмбөрийн касет, цахилгаан ба кабин, материалын тавцант касетыг аюулгүй байдлын ажилбартай нь " +
      "зөв дарааллаар задалж-угсран, засварын хэмжилтийг нормтой харьцуулж шийдвэр гаргах; тээврийн мөчлөг, бетоны хадгалах хугацаа, шүршигчийг хангах хэмнэлийг тооцох.",
    kit: ["Касеттай тээврийн машины сургалтын 3D загвар (бөмбөр, тавцан)", "Цоож, шошго, гол таслуурын түлхүүр", "Хамгаалах тор, хавхлагын гол авагч, манометр", "Кран, дүүжлүүр, домкрат, тулгуур стенд",
      "Хэмжих хэрэгсэл: хэт авиан зузаан хэмжигч, микрометр, штангенциркуль, щуп, индикатор", "Мультиметр, микроомметр", "Угаах шланг, юүлэх тавиур"],
    theory: `<h4>Зориулалт</h4><p>Далд уурхайд бетон зуурах цэгээс торкрет шүршигч рүү бетон, мөн анкер, тор, давирхай зэрэг материалыг зөөх машин. Тээвэрлэгч нь нэг, харин хойд рам дээрх <b>касет</b> солигдоно:
<b>бетон холигч бөмбөр</b> эсвэл <b>материалын тавцан</b>. Касет нь 4 <b>эргүүлэг түгжээ</b>, гидравлик <b>хурдан холбогч</b>, цахилгаан <b>залгуур</b>-аар холбогдож, тулгуур хөл дээрээ буугаад солигдоно.</p>
<h4>Бетон холигч бөмбөр</h4><p>Бөмбөр дотроо мушгиа далбаатай: урагш эргэхэд бетоныг хутгаж ялгарахаас сэргийлнэ, урвуу эргэхэд ам руу түлхэж <b>буулгах хоолой</b>-гоор шүршигчийн бункерт буулгана.
Бөмбөрийг хурдны хайрцгийн <b>хүчний авагч</b> дээрх насос → хавхлага → <b>гидромотор</b> → <b>планетар редуктор</b> эргүүлнэ; хойд талыг <b>тулгуур дугуйнууд</b> даана. Ачих юүлүүр, усны сав, насостой.</p>
<h4>Тээвэрлэгч</h4><p>Урд рамд кабин, дизель хөдөлгүүр, гидротрансформатор, хурдны хайрцаг; хойд рамд касет. Хугалагдах нугас, хоёр хөтлөх гүүр, олон хэсэгтэй обод бүхий дугуйтай.</p>
<h4>Аюулгүй байдлын ажилбар</h4><p>Дугуйн шаантаг, нугасны түгжээ; олон хэсэгтэй ободыг задлахын өмнө <b>хийг бүрэн гаргах</b>, хийлэхдээ хамгаалах торонд хийлэх; гал асаах түлхүүрийг авч шошго зүүх,
аккумуляторын гол таслуурыг <b>LOTO</b>-оор түгжих; бөмбөрийн гидравлик даралтыг гаргах; бөмбөрийг угааж хоослох (бөмбөрт орох нь хаалттай
орчны ажил); касет солихдоо хурдан холбогчийн даралтыг гаргаж, тулгуур хөлийг буулгах.</p>
<h4>Тооцоо</h4><p>Тээврийн мөчлөг <b>T = t<sub>ачих</sub> + L/v<sub>ачаатай</sub> + t<sub>буулгах</sub> + L/v<sub>хоосон</sub> + t<sub>маневр</sub></b>,
буулгах хугацаа <b>t<sub>буулгах</sub> = V/Q</b> (шүршигчийн гаралт Q).
Бетоны нас буулгаж дуусахад <b>t<sub>ачих</sub> + L/v + t<sub>буулгах</sub> ≤ t<sub>хадгалах</sub></b> байх ёстой. Шүршигчийг тасралтгүй хангах машины тоо <b>⌈T / t<sub>буулгах</sub>⌉</b>.</p>
<h4>Засвар үйлчилгээний хэмжилт</h4><p>Бөмбөрийн хана, далбаа, тулгуур дугуй, буулгах хоолойн доторлогоо, гүүрийн тоормос, нугасны тэнхлэг, батарейн хүчдэл, гидравлик даралтыг нормтой харьцуулж
<b>Тэнцсэн / Засварлах / Солих</b> гэж шийднэ.</p>
<p><b>Хэмжээ, норм — сургалтын утга; үйлдвэрлэгчийн албан ёсны өгөгдөл, засварын гарын авлага биш.</b> Бодит засварт тухайн машины баримт бичиг, уурхайн журмыг мөрдөнө.</p>`,
    safety: "Машиныг тэгш газар зогсоож тоормос, шаантаг, нугасны түгжээ тавина. Олон хэсэгтэй ободыг даралттай үед хэзээ ч бүү задал — хийг бүрэн гаргаж, хийлэхдээ хамгаалах торонд алсаас хийлнэ. " +
      "Гал асаах түлхүүрийг авч, гол таслуурыг LOTO-оор түгжинэ. Бөмбөр эргэх үед юүлүүр, хоолой руу гар хийхгүй; бөмбөрт орох нь хаалттай орчны зөвшөөрөлтэй ажил. " +
      "Касет солихдоо тулгуур хөлийг түгжиж, түдгэлзсэн касетын доор зогсохгүй.",
    steps: ["«Ажлын байр»-аа сонгож «Задралын зэрэг»-ээр задлан, эд анги бүрийн нэр, үүргийг уншина; «Касет»-аар бөмбөр ба материалын тавцанг сольж харна",
      "«Задлах дасгал»: аюулгүй байдлын ажилбарыг (хий гаргах, LOTO, даралт бууруулах, бөмбөр угаах, касетын хөл) эхэлж хийгээд зөв дарааллаар салгаж, хэмжилтийг нормтой харьцуулна",
      "«Угсрах дасгал»: эсрэг дарааллаар угсарч, угсралтын дараах хэмжилтийг шийднэ",
      "«Тээврийн мөчлөг, бетоны хугацааг тооцох»: мөчлөг, бетоны нас, шүршигчийг хангах машины тоо"],
    params: [...A.params(),
      { k: "cas", n: "Касет", opts: [["drum", "Бетон холигч бөмбөр"], ["plat", "Материалын тавцан"]], v: "drum" },
      { k: "spin", n: "Бөмбөрийг эргүүлэх", bool: true, v: true },
      { k: "xr", n: "Тунгалаг их бие (рам, бүрээс)", bool: true, v: false },
      { k: "sys", n: "Системийг өнгөөр ялгах", bool: true, v: false },
      { k: "flow", n: "Урсгалын анимаци (чадал, тос, ус, тог)", bool: true, v: false },
      { k: "Ld", n: "Тээврийн зай (нэг тийш)", u: "км", min: 0.5, max: 8, step: 0.1, v: 2.5 },
      { k: "vL", n: "Ачаатай хурд", u: "км/ц", min: 5, max: 20, step: 1, v: 10 },
      { k: "vE", n: "Хоосон хурд", u: "км/ц", min: 5, max: 25, step: 1, v: 14 },
      { k: "tl", n: "Ачих хугацаа", u: "мин", min: 3, max: 15, step: 1, v: 6 },
      { k: "Vd", n: "Бөмбөрийн ачаа V", u: "м³", min: 3, max: 8, step: 0.5, v: 6 },
      { k: "Q", n: "Шүршигчийн гаралт Q", u: "м³/ц", min: 4, max: 25, step: 1, v: 12 },
      { k: "tm", n: "Бетоны хадгалах хугацаа", u: "мин", min: 60, max: 240, step: 10, v: 150 },
      { k: "Tn", n: "Ээлжийн цэвэр ажлын хугацаа", u: "ц", min: 4, max: 9, step: 0.5, v: 6 }],
    actions: [...A.actions(), { k: "calc", n: "Тээврийн мөчлөг, бетоны хугацааг тооцох", icon: "check" }],
    chart: A.chart, cols: A.cols,
    reset() { A.reset(); X.result(null); visKey = ""; syncVis(); },
    onParam(k, v) {
      if (A.onParam(k, v)) { syncVis(); return; }
      if (k === "xr") { xr = !!v; visKey = ""; syncVis(); }
      else if (k === "sys") { sys = !!v; applySys(); if (sys) X.note("Өнгө: гидравлик — улбар шар, цахилгаан — шар, ус — цайвар цэнхэр, хөргөлт — цэнхэр, түлш — ногоон"); }
      else if (k === "flow") { flow = !!v; syncVis(); }
      else if (k === "spin") { spin = !!v; }
      else if (k === "cas") { cas = v === "plat" ? "plat" : "drum"; visKey = ""; syncVis(); X.step(3); }
      else if (PR[k]) { const x = +v; if (Number.isFinite(x)) calc[k] = clamp(x, PR[k][0], PR[k][1]); }
    },
    onAction(k, d) {
      if (A.onAction(k, d)) {
        const S = SCOPES.find((x) => x.k === A.scope);
        if (S && (k === "a_explode" || k === "a_assemble")) try { V.fly(k === "a_explode" ? "ex" : S.views[0].k, 1.4); } catch {}
        syncVis(); return;
      }
      if (k === "calc") { X.result(calcHtml()); X.step(3); }
    },
    tick(dt) {
      A.tick(dt); syncVis(); ph += dt * 0.9;
      if (flowG.visible) stepFlow();
      if (spin && A.mode === "view" && A.ex < 0.02) for (const s of pivots) s.rotation.y += dt * 1.4;
    },
    read() {
      const r = res();
      return [...A.read(), ["Тээврийн мөчлөг T", nf(r.T, 1), "мин"], ["Ээлжийн рейс", String(r.trips), "рейс"], ["Ээлжийн бетон", nf(r.vol, 0), "м³"],
        ["Бетоны нас (буулгаж дуусахад)", nf(r.age, 0), "мин"], ["Хадгалах хугацааны нөөц", nf(r.marg, 0), "мин"], ["Шүршигчид шаардлагатай машин", nf(r.N, 0), "ш"]];
    },
    busy: () => A.busy(),
    snap: () => ({ ...A.snap(), c: { ...calc }, o: [xr, sys, flow, spin].map((x) => (x ? 1 : 0)), cs: cas === "drum" ? 0 : 1 }),
    load(s) {
      A.load(s);
      if (s && s.c && typeof s.c === "object") for (const k of Object.keys(PR)) { const x = +s.c[k]; if (Number.isFinite(x)) calc[k] = clamp(x, PR[k][0], PR[k][1]); }
      if (s && Array.isArray(s.o) && s.o.length === 4) [xr, sys, flow, spin] = s.o.map((x) => x === 1 || x === true);
      if (s && (s.cs === 0 || s.cs === 1)) cas = s.cs === 1 ? "plat" : "drum";
      applySys(); visKey = ""; syncVis();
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
      for (const L of [...GC.values(), DPL || []]) for (const [geo] of L) if (!seen.has(geo)) { seen.add(geo); geo.dispose(); }
      GC.clear(); DPL = null;
      if (!seen.has(fGeo)) fGeo.dispose();
      V.dispose();
    },
  };
}

L.sim("uut", (X) => lab(X));
})();
