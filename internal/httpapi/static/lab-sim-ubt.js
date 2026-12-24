/* surgalt.mn — Лаборатори «Хадны бэхэлгээний машин (rock bolter)»: далд уурхайн хугалагдах тээвэрлэгч дээрх анкерын бэхэлгээний
   машиныг бүх үе шатаар задалж угсрах, засвар үйлчилгээний хэмжилт, анкерын тор ба ээлжийн бүтээмжийн тооцоо (ubt.bolt).
   3D — SGPro (lab-pro.js, three r187); задлах/угсрах — SGProAsm (lab-pro-asm.js).
   Ажлын байр: A Тээвэрлэгч, тулгуур · B Хөдөлгүүр, дамжуулга · C Гидравлик станц · D Цахилгаан систем · E Сум, бэхэлгээний толгой ·
   F Хамгаалах дээвэр, туслах систем.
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

/* ======================= байрлал (м) ======================= */
const R0 = 0.62, TW = 0.34, TZ = 0.93, RIM = 0.3, AXF = 2.45, AXR = -2.65;
const FF = { x0: 0.38, x1: 4.6, hw: 0.56, y0: 0.78, y1: 1.1 }, RF = { x0: -4.55, x1: -0.38, hw: 0.6, y0: 0.78, y1: 1.15 };
const HU = 1.0, HL = 0.5;
const EX0 = -4.15, EX1 = -3.05;
const RL = { x: -5.22, y: 1.45, r: 0.62, w: 0.42 };
const B0 = [4.5, 1.55, 0], BAN = 0.7, BL = 2.25, BD = [Math.cos(BAN), Math.sin(BAN)];
const BP = (t, off = 0) => [B0[0] + BD[0] * BL * t + BD[1] * off, B0[1] + BD[1] * BL * t - BD[0] * off, 0];
const FX = 6.6, DZ = -0.17, BZ = 0.17, MZ = 0.47, FY0 = 1.5, FY1 = 4.85;
const CP = { x0: 0.5, x1: 1.7, z0: -0.3, z1: 1.1, fy: 1.2, ry: 2.88 };
const TUN = { r: 2.6, hw: 2.4, x0: -7.0, x1: 8.0 };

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
    // рам, бүрээс — «тунгалаг» горимд нэвт харагдана (тусдаа материал)
    skin: std(0xe1a21c, 0.48, 0.3),
    body: P("#e1a21c", 0.46, 0.3, 0.12), dark: P("#34383d", 0.55, 0.35, 0.05), grey: P("#8d949b", 0.5, 0.35, 0.05), eng: P("#2e3d4a", 0.5, 0.4, 0.06),
    mot: P("#3c5a7a", 0.5, 0.35, 0.06), cabP: P("#c9ccc8", 0.5, 0.25, 0.06), rim: P("#3a3e43", 0.5, 0.4, 0.05), red: P("#c0262d", 0.45, 0.3, 0.1),
    cast: M.cast("#5e646a"), steel: M.steel(), iron: M.metal("#55595d", 0.55), chrome: M.chrome(), alu: M.alu(), rad: M.metal("#a3a9ad", 0.38),
    tire: M.rubber(), black: M.plastic("#17191c", 0.6), lamp: M.plastic("#eef1f3", 0.25), amber: M.plastic("#f59e0b", 0.35), tag: M.plastic("#facc15", 0.4),
    lens: M.glass({ tint: "#bcd7e6", opacity: 0.35 }),
    lit: std(0xffffff, 0.3, 0, { emissive: 0xfff1d0, emissiveIntensity: 0.9 }),
    // системийн шугам — «Системийг өнгөөр ялгах» горимд өнгө нь солигдоно
    hyd: std(0x1c1e21, 0.62, 0.05), ecab: std(0x1c1e21, 0.62, 0.05), hv: std(0x2a2d31, 0.66, 0.05), cool: std(0x1c1e21, 0.62, 0.05), fuel: std(0x1c1e21, 0.62, 0.05),
    prop: P("#f08a1c", 0.45, 0.3, 0.1),
    rock: std(0x6d655c, 0.95, 0.02),
  };
}

/* ======================= бүрэлдэхүүн: түлхүүр → дүүргэгч (дэлхийн координат) =======================
   Түлхүүр нь эд ангийн түлхүүртэй ижил; «_»-ээр эхэлсэн нь үргэлж суурьт (fixed) орно. */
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
  // x–y хавтгай дахь хайрцган дам нуруу: a → c, хөндлөн огтлол w (z) × h
  function beam(b, m, a, c, w, h, r = 0.015) {
    const dx = c[0] - a[0], dy = c[1] - a[1];
    b.add(m, K.rbox(Math.hypot(dx, dy), h, w, r).rotateZ(Math.atan2(dy, dx)).translate((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2));
  }
  // гидроцилиндр: a — их биеийн нүд, c — штокийн нүд; ax — нүдний тэнхлэг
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

  /* ---- рам, тавцан (суурь) ---- */
  PC._frame = (b) => {
    const S = MT.skin, D = MT.dark;
    for (const [F, dx0] of [[FF, FF.x0], [RF, -2.74]]) {
      const xc = (F.x0 + F.x1) / 2, l = F.x1 - F.x0, yc = (F.y0 + F.y1) / 2, h = F.y1 - F.y0;
      for (const s of [-1, 1]) B(b, S, l, h, 0.05, xc, yc, s * F.hw, 0.014);
      B(b, S, F.x1 - dx0, 0.03, 2 * F.hw + 0.05, (F.x1 + dx0) / 2, F.y1 - 0.015, 0, 0.008);
    }
    for (const x of [1.95, 3.0, 4.2]) B(b, D, 0.06, 0.28, 2 * FF.hw, x, 0.95, 0, 0.008);
    for (const x of [-2.32, -4.35]) B(b, D, 0.06, 0.28, 2 * RF.hw, x, 0.96, 0, 0.008);
    BB(b, S, FF.x1 - 0.05, FF.x1, 0.62, FF.y1, -FF.hw - 0.02, FF.hw + 0.02);
    BB(b, D, RF.x0 - 0.1, RF.x0 + 0.02, 0.52, 0.95, -0.76, 0.76, 0.02);
    // нугасны чих (урд рам) ба хэл (хойд рам)
    for (const s of [-1, 1]) { BB(b, S, FF.x0, FF.x0 + 0.08, 0.4, FF.y1, s * 0.22 - 0.03, s * 0.22 + 0.03); BB(b, S, RF.x1 - 0.08, RF.x1, 0.42, RF.y1, s * 0.24 - 0.03, s * 0.24 + 0.03); }
    for (const y of [HU, HL]) {
      for (const s of [-1, 1]) b.add(S, K.ext(K.shape(stad(FF.x0 + 0.08, 0.2, -1)), 0.04, 0.004), K.mat([0, y + s * 0.085, 0]).multiply(K.XZ));
      b.add(S, K.ext(K.shape(stad(RF.x1 - 0.08, 0.16, 1)), 0.1, 0.004), K.mat([0, y, 0]).multiply(K.XZ));
    }
    for (const s of [-1, 1]) { B(b, D, 0.12, 0.16, 0.08, 0.84, 0.95, s * 0.5); B(b, D, 0.12, 0.16, 0.08, -0.8, 0.95, s * 0.53); }
    // далавч
    const fen = [];
    for (let i = 0; i <= 16; i++) { const a = 0.3 + ((Math.PI - 0.6) * i) / 16; fen.push([(R0 + 0.1) * Math.cos(a), (R0 + 0.1) * Math.sin(a)]); }
    for (let i = 16; i >= 0; i--) { const a = 0.3 + ((Math.PI - 0.6) * i) / 16; fen.push([(R0 + 0.07) * Math.cos(a), (R0 + 0.07) * Math.sin(a)]); }
    const fg = K.ext(K.shape(fen), TW + 0.1, 0.004);
    for (const x of [AXF, AXR]) for (const s of [-1, 1]) {
      b.add(S, fg.clone().translate(x, R0, s * TZ));
      const hw = x > 0 ? FF.hw : RF.hw; B(b, D, 0.06, 0.24, 0.73 - hw, x, 1.2, (s * (hw + 0.73)) / 2, 0.008);
    }
    fg.dispose();
    // сумны суурь, тулгуурын гар, цилиндрийн чих
    BB(b, MT.body, 4.18, 4.62, 1.08, 1.42, -0.34, 0.34, 0.03);
    for (const s of [-1, 1]) B(b, D, 0.32, 0.34, 0.05, 4.47, 1.5, s * 0.2, 0.01);
    B(b, D, 0.16, 0.1, 0.2, 4.55, 1.12, 0, 0.01); B(b, D, 0.1, 0.38, 0.1, 3.95, 1.29, 0.42, 0.01);
    for (const [x, hw] of [[4.3, FF.hw], [-4.3, RF.hw]]) for (const s of [-1, 1]) B(b, S, 0.22, 0.14, 0.91 - hw, x, 1.02, (s * (hw + 0.91)) / 2, 0.01);
    // кабелийн хүрдний гар
    for (const s of [-1, 1]) { beam(b, D, [RF.x0 + 0.02, 0.85, s * 0.5], [RL.x, RL.y, s * 0.5], 0.06, 0.13); CZ(b, D, 0.1, 0.08, RL.x, RL.y, s * 0.5, 20); }
    // операторын тавцан, дээврийн доод тулгуур
    BB(b, D, CP.x0 - 0.08, CP.x1 + 0.08, CP.fy - 0.04, CP.fy, CP.z0 - 0.12, CP.z1 + 0.12, 0.01);
    for (const x of [0.62, 1.58]) B(b, D, 0.06, 0.08, 0.66, x, 1.13, 0.89, 0.008);
    for (const x of [CP.x0, CP.x1]) for (const z of [CP.z0, CP.z1]) BB(b, MT.body, x - 0.06, x + 0.06, CP.fy, 2.0, z - 0.06, z + 0.06, 0.012);
    // шүүгээний тавиур, батарейн тавиур, түлшний савны бүс, хуваарилагчийн хавтан
    B(b, D, 1.05, 0.05, 0.42, 1.1, 1.225, -0.84, 0.008); B(b, D, 0.06, 0.12, 0.3, 0.7, 1.16, -0.72, 0.008); B(b, D, 0.06, 0.12, 0.3, 1.5, 1.16, -0.72, 0.008);
    BB(b, D, -1.98, -1.22, 0.52, 0.56, -0.99, -0.64, 0.006);
    for (const x of [-1.96, -1.24]) BB(b, D, x - 0.015, x + 0.015, 0.56, 0.72, -0.99, -0.64, 0.004);
    B(b, D, 0.06, 0.26, 0.06, -1.6, 0.66, -0.63, 0.006);
    for (const x of [-1.85, -1.35]) B(b, D, 0.05, 0.5, 0.33, x, 0.82, 0.83, 0.006);
    B(b, D, 0.6, 0.03, 0.9, 3.75, 1.125, 0, 0.006);
    B(b, D, 0.1, 0.28, 0.3, 0.9, 0.86, 0, 0.01);
    // хөдөлгүүрийн тасалгааны хана
    BB(b, S, -2.78, -2.74, 1.12, 1.95, -0.7, 0.7, 0.006);
    // гишгүүр, хашлага (хойд рам)
    for (const s of [-1, 1]) HOSE(b, MT.body, [[-2.66, 1.15, s * 0.66], [-2.66, 1.55, s * 0.68], [-1.0, 1.55, s * 0.68], [-1.0, 1.15, s * 0.66]], 0.018, 24);
  };
  // тэжээлийн дотоод кабель (суурь): залгуур → шүүгээ → мотор
  PC._pcab = (b) => {
    HOSE(b, MT.hv, [[-3.86, 0.95, 0.75], [-3.0, 0.74, 0.5], [-1.0, 0.74, 0.45], [0, 0.85, 0.3], [0.5, 0.9, -0.3], [0.9, 1.05, -0.72], [0.95, 1.26, -0.8]], 0.022, 48);
    HOSE(b, MT.hv, [[1.2, 1.26, -0.8], [0.6, 1.02, -0.45], [0, 1.05, -0.2], [-0.6, 1.2, 0.1], [-1.5, 1.3, 0.3], [-1.95, 1.66, 0.36]], 0.02, 40);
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
    const holes = [K.circ(0, 0, 0.09, 18)].concat([0, 1, 2, 3, 4, 5].map((i) => K.circ(0.2 * Math.cos((i * TAU) / 6 + 0.5), 0.2 * Math.sin((i * TAU) / 6 + 0.5), 0.035, 12)));
    b.add(MT.rim, K.ext(K.shape(K.circ(0, 0, RIM - 0.03, 36), holes), 0.025, 0.003).translate(x, R0, z));
    const N = hi ? 26 : 16;
    for (let i = 0; i < N; i++) for (const sd of [-1, 1]) {
      const a = ((i + (sd > 0 ? 0.5 : 0)) * TAU) / N;
      b.add(MT.tire, K.box(0.085, 0.034, 0.15).rotateY(sd * 0.4).translate(0, R0 + 0.006, sd * 0.075).rotateZ(a).translate(x, R0, z));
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
  PC.park = (b) => {
    CX(b, MT.steel, 0.17, 0.025, 1.6, 0.66, 0, 32); B(b, MT.red, 0.11, 0.12, 0.16, 1.6, 0.81, 0, 0.015); B(b, MT.dark, 0.08, 0.16, 0.06, 1.6, 0.93, 0.0, 0.008);
    HOSE(b, MT.hyd, [[1.6, 0.88, 0.07], [1.5, 1.0, 0.2], [1.3, 1.04, 0.35]], 0.012, 12);
  };
  function stab(b, x, s) {
    const z = s * 1.0;
    B(b, MT.body, 0.18, 0.78, 0.18, x, 0.8, z, 0.02); B(b, MT.dark, 0.22, 0.05, 0.22, x, 1.2, z, 0.01);
    CY(b, MT.chrome, 0.045, 0.38, x, 0.24, z, 16); CY(b, MT.steel, 0.06, 0.05, x, 0.08, z, 14);
    b.add(MT.dark, K.lathe([[0.17, 0], [0.17, 0.03], [0.12, 0.06], [0.05, 0.07], [0.001, 0.07]], 24).translate(x, 0, z));
    HOSE(b, MT.hyd, [[x, 1.12, z - s * 0.09], [x + 0.06, 1.2, z - s * 0.2], [x + 0.08, 1.12, z - s * 0.4]], 0.012, 12);
  }
  PC.stab1 = (b) => stab(b, 4.3, -1); PC.stab2 = (b) => stab(b, 4.3, 1); PC.stab3 = (b) => stab(b, -4.3, -1); PC.stab4 = (b) => stab(b, -4.3, 1);

  /* ---- B: хөдөлгүүр, дамжуулга ---- */
  PC.hood = (b) => {
    const S = MT.skin, x0 = -4.42, x1 = -2.78, xc = (x0 + x1) / 2, l = x1 - x0;
    B(b, S, l, 0.04, 1.42, xc, 1.93, 0, 0.015);
    for (const s of [-1, 1]) B(b, S, l, 0.8, 0.04, xc, 1.53, s * 0.7, 0.012);
    for (let i = 0; i < 7; i++) B(b, MT.dark, 0.7, 0.02, 0.05, -3.35, 1.96, -0.3 + i * 0.1, 0.005);
    for (const s of [-1, 1]) { B(b, MT.dark, 0.2, 0.03, 0.03, -3.6, 1.45, s * 0.73, 0.008); TOR(b, MT.steel, 0.045, 0.012, "x", -3.2, 1.98, s * 0.55); TOR(b, MT.steel, 0.045, 0.012, "x", -4.1, 1.98, s * 0.55); }
  };
  PC.eng = (b) => {
    const E = MT.eng, xc = (EX0 + EX1) / 2;
    B(b, E, 0.96, 0.46, 0.46, xc, 1.05, 0, 0.03); B(b, MT.cast, 0.86, 0.14, 0.38, xc, 0.76, 0, 0.02); B(b, E, 0.92, 0.16, 0.48, xc, 1.36, 0, 0.02);
    B(b, MT.grey, 0.86, 0.09, 0.34, xc, 1.485, 0, 0.02);
    for (let i = 0; i < 6; i++) CY(b, MT.dark, 0.016, 0.04, xc - 0.37 + i * 0.148, 1.54, 0, 8);
    B(b, E, 0.84, 0.12, 0.1, xc, 1.32, 0.29, 0.02);
    HOSE(b, MT.iron, [[-4.0, 1.3, -0.27], [-3.6, 1.31, -0.29], [-3.35, 1.36, -0.3]], 0.04, 20);
    b.add(E, K.lathe([[0.2, 0], [0.31, 0.02], [0.31, 0.12], [0.2, 0.14]], 32).rotateZ(-Math.PI / 2).translate(EX1 - 0.12, 1.0, 0));
    B(b, E, 0.06, 0.5, 0.44, EX0 + 0.04, 1.08, 0, 0.02);
    CX(b, MT.steel, 0.11, 0.05, EX0 - 0.01, 0.95, 0, 24); CX(b, MT.steel, 0.09, 0.05, EX0 - 0.01, 1.25, 0, 24);
    HOSE(b, MT.black, [[EX0 - 0.01, 0.84, 0], [EX0 - 0.01, 0.95, 0.115], [EX0 - 0.01, 1.25, 0.095], [EX0 - 0.01, 1.345, 0], [EX0 - 0.01, 1.25, -0.095], [EX0 - 0.01, 0.95, -0.115],
      [EX0 - 0.01, 0.84, 0]], 0.01, 36);
    CY(b, MT.cabP, 0.055, 0.18, -3.3, 0.98, 0.29, 16); CX(b, MT.dark, 0.07, 0.26, -3.2, 0.86, -0.3, 16); CY(b, MT.grey, 0.045, 0.16, -3.9, 1.0, 0.3, 14);
    for (const x of [EX0 + 0.12, EX1 - 0.15]) for (const s of [-1, 1]) { B(b, MT.black, 0.12, 0.08, 0.1, x, 0.8, s * 0.3, 0.01); B(b, MT.dark, 0.1, 0.04, 0.32, x, 0.82, s * 0.45, 0.006); }
  };
  PC.turbo = (b) => {
    const x = -3.34, y = 1.5, z = -0.34;
    TOR(b, MT.iron, 0.075, 0.045, "x", x + 0.09, y, z); CX(b, MT.iron, 0.07, 0.08, x + 0.09, y, z, 18);
    TOR(b, MT.alu, 0.08, 0.04, "x", x - 0.09, y, z); CX(b, MT.alu, 0.075, 0.08, x - 0.09, y, z, 18);
    CX(b, MT.cast, 0.05, 0.12, x, y, z, 14); CX(b, MT.alu, 0.05, 0.08, x - 0.17, y, z, 14);
  };
  PC.air = (b) => {
    const x = -3.85, y = 1.68, z = 0.4;
    CX(b, MT.dark, 0.12, 0.5, x, y, z, 28); CX(b, MT.black, 0.126, 0.04, x - 0.25, y, z, 28); CX(b, MT.black, 0.126, 0.04, x + 0.25, y, z, 28);
    for (const d of [-0.12, 0.12]) TOR(b, MT.steel, 0.123, 0.006, "x", x + d, y, z);
    CY(b, MT.dark, 0.05, 0.38, -4.05, 1.93, 0.4, 16); CY(b, MT.black, 0.08, 0.06, -4.05, 2.14, 0.4, 20);
    HOSE(b, MT.black, [[x + 0.25, y, z], [-3.5, 1.66, 0.3], [-3.45, 1.6, 0.0], [-3.48, 1.52, -0.25]], 0.045, 24);
  };
  PC.dpf = (b) => {
    CX(b, MT.steel, 0.14, 0.62, -3.85, 1.7, -0.4, 28); CX(b, MT.iron, 0.145, 0.03, -3.55, 1.7, -0.4, 28); CX(b, MT.iron, 0.145, 0.03, -4.15, 1.7, -0.4, 28);
    HOSE(b, MT.iron, [[-3.25, 1.56, -0.34], [-3.2, 1.66, -0.38], [-3.35, 1.72, -0.4], [-3.52, 1.7, -0.4]], 0.04, 20);
    HOSE(b, MT.iron, [[-4.16, 1.7, -0.4], [-4.22, 1.75, -0.4], [-4.24, 1.9, -0.4], [-4.24, 2.12, -0.4]], 0.04, 20);
    CY(b, MT.dark, 0.046, 0.05, -4.24, 2.13, -0.4, 14);
  };
  PC.rad = (b) => {
    const x = -4.475;
    B(b, MT.rad, 0.09, 0.82, 1.08, x, 1.29, 0, 0.005); B(b, MT.dark, 0.13, 0.08, 1.16, x, 1.74, 0, 0.01); B(b, MT.dark, 0.13, 0.08, 1.16, x, 0.84, 0, 0.01);
    for (const s of [-1, 1]) B(b, MT.dark, 0.13, 0.98, 0.05, x, 1.29, s * 0.58, 0.01);
    const n = hi ? 16 : 8; for (let i = 0; i < n; i++) B(b, MT.dark, 0.012, 0.8, 0.012, x - 0.05, 1.29, -0.5 + (i * 1.0) / (n - 1), 0);
    CY(b, MT.dark, 0.04, 0.06, x, 1.81, 0.4, 14);
    HOSE(b, MT.cool, [[x + 0.06, 1.7, 0.25], [-4.3, 1.62, 0.2], [-4.18, 1.48, 0.12], [-4.1, 1.42, 0.05]], 0.03, 20);
    HOSE(b, MT.cool, [[x + 0.06, 0.9, -0.25], [-4.3, 0.95, -0.2], [-4.17, 1.02, -0.14]], 0.03, 20);
  };
  PC.fan = (b) => {
    const x = -4.3, y = 1.25;
    CX(b, MT.dark, 0.07, 0.08, x, y, 0, 18); CX(b, MT.steel, 0.07, 0.04, x + 0.06, y, 0, 18);
    for (let i = 0; i < 7; i++) b.add(MT.black, K.box(0.012, 0.25, 0.09).rotateY(0.45).translate(0, 0.19, 0).rotateX((i * TAU) / 7).translate(x, y, 0));
  };
  PC.fguard = (b) => {
    b.add(MT.dark, K.lathe([[0.355, -0.045], [0.375, -0.045], [0.375, 0.045], [0.355, 0.045], [0.355, -0.045]], 40).rotateZ(-Math.PI / 2).translate(-4.375, 1.25, 0));
    for (const r of [0.12, 0.24, 0.35]) TOR(b, MT.steel, r, 0.006, "x", -4.22, 1.25, 0);
    for (let i = 0; i < 8; i++) { const a = (i * TAU) / 8; ROD(b, MT.steel, [-4.22, 1.25 + 0.08 * Math.sin(a), 0.08 * Math.cos(a)], [-4.22, 1.25 + 0.36 * Math.sin(a), 0.36 * Math.cos(a)], 0.006, 0.006, 6); }
    for (const s of [-1, 1]) B(b, MT.dark, 0.14, 0.05, 0.05, -4.37, 1.25, s * 0.38, 0.006);
  };
  PC.ftank = (b) => {
    B(b, MT.dark, 0.7, 0.46, 0.3, -1.6, 0.82, 0.83, 0.03);
    CY(b, MT.dark, 0.045, 0.1, -1.36, 1.1, 0.9, 16); CY(b, MT.black, 0.06, 0.03, -1.36, 1.16, 0.9, 16); CY(b, MT.black, 0.035, 0.03, -1.8, 1.065, 0.8, 12);
    HOSE(b, MT.fuel, [[-1.9, 0.62, 0.7], [-2.3, 0.72, 0.5], [-2.9, 0.85, 0.36], [-3.3, 1.0, 0.33]], 0.012, 28);
    HOSE(b, MT.fuel, [[-1.85, 0.66, 0.7], [-2.3, 0.78, 0.46], [-2.95, 0.9, 0.32], [-3.35, 1.05, 0.31]], 0.01, 28);
  };
  PC.conv = (b) => {
    ROD(b, MT.steel, [EX1 + 0.04, 1.02, 0], [-2.0, 0.95, 0], 0.04, 0.04, 14); uj(b, [EX1 + 0.08, 1.02, 0]); uj(b, [-2.06, 0.955, 0]);
    b.add(MT.cast, K.lathe([[0.1, 0], [0.2, 0.03], [0.2, 0.2], [0.15, 0.26]], 32).rotateZ(-Math.PI / 2).translate(-2.0, 0.95, 0));
  };
  PC.gbox = (b) => {
    B(b, MT.cast, 0.75, 0.5, 0.56, -1.375, 0.85, 0, 0.04); B(b, MT.dark, 0.4, 0.08, 0.3, -1.42, 1.06, 0, 0.015);
    CX(b, MT.dark, 0.09, 0.06, -1.78, 0.68, 0, 20); CX(b, MT.dark, 0.09, 0.06, -0.97, 0.68, 0, 20); CY(b, MT.grey, 0.06, 0.18, -1.2, 0.95, 0.33, 16);
    for (const s of [-1, 1]) B(b, MT.black, 0.12, 0.06, 0.24, -1.375, 0.66, s * 0.42, 0.01);
  };
  PC.shaft_r = (b) => { const a = [-1.82, 0.68, 0], c = [AXR + 0.6, R0 + 0.03, 0]; ROD(b, MT.steel, a, c, 0.045, 0.045, 14); uj(b, a); uj(b, c); };
  PC.shaft_f = (b) => {
    const P = [[-0.94, 0.68, 0], [0.0, 0.72, 0], [AXF - 0.6, R0 + 0.03, 0]];
    ROD(b, MT.steel, P[0], P[1], 0.045, 0.045, 14); ROD(b, MT.steel, P[1], P[2], 0.05, 0.05, 14); ROD(b, MT.steel, lerp3(P[1], P[2], 0.05), lerp3(P[1], P[2], 0.25), 0.06, 0.06, 14);
    for (const p of P) uj(b, p); B(b, MT.black, 0.12, 0.13, 0.17, 0.9, 0.7, 0, 0.02);
  };

  /* ---- C: гидравлик станц ---- */
  PC.emot = (b) => {
    const y = 1.42, z = 0.36;
    CX(b, MT.mot, 0.2, 0.72, -2.05, y, z, 32);
    for (let i = 0; i < (hi ? 10 : 5); i++) CX(b, MT.mot, 0.215, 0.015, -2.36 + i * (hi ? 0.065 : 0.13), y, z, 32);
    CX(b, MT.dark, 0.18, 0.08, -2.45, y, z, 28); B(b, MT.mot, 0.24, 0.12, 0.2, -2.0, y + 0.25, z, 0.02);
    for (const x of [-2.3, -1.8]) B(b, MT.dark, 0.08, 0.22, 0.4, x, 1.26, z, 0.01);
  };
  PC.pdrive = (b) => {
    b.add(MT.cast, K.lathe([[0.2, 0], [0.17, 0.12], [0.15, 0.17]], 28).rotateZ(-Math.PI / 2).translate(-1.69, 1.42, 0.36));
    B(b, MT.cast, 0.16, 0.44, 0.46, -1.44, 1.42, 0.36, 0.03); CY(b, MT.dark, 0.025, 0.05, -1.44, 1.66, 0.36, 10);
  };
  const pump = (b, y, z, r, l) => {
    CX(b, MT.grey, r, l, -1.36 + l / 2, y, z, 24); B(b, MT.dark, 0.05, r * 2.1, r * 2.1, -1.36 + l + 0.025, y, z, 0.01);
    B(b, MT.dark, 0.08, 0.06, 0.08, -1.36 + l * 0.5, y + r + 0.02, z, 0.008);
  };
  PC.pump1 = (b) => pump(b, 1.55, 0.48, 0.085, 0.3); PC.pump2 = (b) => pump(b, 1.55, 0.24, 0.08, 0.26); PC.pump3 = (b) => pump(b, 1.3, 0.36, 0.065, 0.2);
  PC.tank = (b) => {
    B(b, MT.dark, 1.25, 0.72, 0.5, -1.745, 1.52, -0.4, 0.03); B(b, MT.lens, 0.12, 0.2, 0.012, -1.6, 1.5, -0.656, 0.004); B(b, MT.steel, 0.15, 0.23, 0.006, -1.6, 1.5, -0.652, 0.003);
    CY(b, MT.black, 0.05, 0.08, -2.1, 1.92, -0.4, 16); CY(b, MT.dark, 0.07, 0.04, -1.9, 1.9, -0.25, 16);
  };
  PC.filt = (b) => { CY(b, MT.grey, 0.075, 0.18, -1.35, 1.97, -0.4, 20); CY(b, MT.dark, 0.09, 0.05, -1.35, 2.08, -0.4, 20); CY(b, MT.red, 0.015, 0.03, -1.27, 2.11, -0.4, 8); };
  PC.cooler = (b) => {
    B(b, MT.rad, 0.07, 0.6, 0.48, -0.82, 1.52, -0.38, 0.005);
    for (const z of [-0.65, -0.11]) B(b, MT.dark, 0.1, 0.66, 0.05, -0.82, 1.52, z, 0.006);
    for (const y of [1.2, 1.84]) B(b, MT.dark, 0.1, 0.05, 0.6, -0.82, y, -0.38, 0.006);
    TOR(b, MT.dark, 0.2, 0.02, "x", -0.75, 1.52, -0.38); CX(b, MT.mot, 0.07, 0.12, -0.68, 1.52, -0.38, 18);
    for (let i = 0; i < 5; i++) b.add(MT.black, K.box(0.01, 0.15, 0.06).rotateY(0.4).translate(0, 0.1, 0).rotateX((i * TAU) / 5).translate(-0.76, 1.52, -0.38));
    HOSE(b, MT.hyd, [[-0.86, 1.24, -0.2], [-1.0, 1.2, -0.15], [-1.1, 1.3, -0.15]], 0.02, 12);
  };
  const vblock = (b, z, n) => {
    const x = 3.72, y = 1.24; B(b, MT.cast, 0.46, 0.18, 0.22, x, y, z, 0.01);
    for (let i = 0; i < n; i++) { const xi = x - 0.19 + (i * 0.38) / (n - 1); CY(b, MT.black, 0.025, 0.08, xi, y + 0.13, z + 0.05, 10); B(b, MT.dark, 0.05, 0.1, 0.05, xi, y + 0.04, z - 0.12, 0.005); }
  };
  PC.valve = (b) => vblock(b, 0.3, 6); PC.drillv = (b) => vblock(b, -0.3, 5);
  PC.accu = (b) => {
    CY(b, MT.mot, 0.08, 0.3, 3.35, 1.3, -0.42, 22); b.add(MT.mot, K.lathe([[0.08, 0], [0.07, 0.04], [0.04, 0.07], [0.001, 0.08]], 22).translate(3.35, 1.45, -0.42));
    CY(b, MT.steel, 0.015, 0.05, 3.35, 1.55, -0.42, 8);
  };
  PC.hoses = (b) => {
    const H = MT.hyd;
    for (let i = 0; i < 3; i++) {
      const dz = (i - 1) * 0.04, dy = (i - 1) * 0.03, st = [[-1.06, 1.55, 0.48], [-1.06, 1.55, 0.24], [-1.14, 1.3, 0.36]][i];
      HOSE(b, H, [st, [-0.6, 1.25 + dy, 0.32 + dz], [0, 0.98 + dy, 0.12 + dz], [0.7, 1.0 + dy, 0.3 + dz], [2.0, 1.0 + dy, 0.32 + dz], [3.3, 1.02 + dy, 0.32 + dz], [3.55, 1.2 + dy, 0.3 + dz]],
        0.016, 44);
    }
  };

  /* ---- D: цахилгаан систем ---- */
  PC.reel = (b) => {
    const { x, y, r, w } = RL;
    const holes = [0, 1, 2, 3, 4].map((i) => K.circ(0.46 * Math.cos((i * TAU) / 5), 0.46 * Math.sin((i * TAU) / 5), 0.09, 16));
    const fl = K.ext(K.shape(K.circ(0, 0, r, 48), hi ? holes : []), 0.025, 0.004);
    for (const s of [-1, 1]) b.add(MT.body, fl.clone().translate(x, y, s * w));
    fl.dispose();
    CZ(b, MT.dark, 0.3, 2 * w, x, y, 0, 32); CZ(b, MT.hv, 0.48, 2 * w - 0.04, x, y, 0, 40);
    const n = Math.round((2 * w - 0.06) / 0.055); for (let i = 0; i <= n; i++) TOR(b, MT.hv, 0.485, 0.026, "z", x, y, -w + 0.03 + i * 0.055);
    CZ(b, MT.steel, 0.06, 2 * w + 0.3, x, y, 0, 16); CZ(b, MT.mot, 0.1, 0.18, x, y, -w - 0.17, 24); CZ(b, MT.dark, 0.13, 0.16, x, y, w + 0.17, 24); B(b, MT.dark, 0.14, 0.12, 0.12, x, y + 0.16, w + 0.17, 0.01);
    B(b, MT.dark, 0.1, 0.06, 2 * w + 0.1, x - 0.15, y - r - 0.07, 0, 0.01); for (const dz of [-0.06, 0.06]) CY(b, MT.steel, 0.025, 0.12, x - 0.15, y - r - 0.15, dz, 10);
  };
  PC.hvcab = (b) => {
    HOSE(b, MT.hv, [[RL.x, RL.y + 0.1, RL.w + 0.26], [-4.95, 1.25, 0.76], [-4.5, 1.02, 0.8], [-4.16, 1.0, 0.8]], 0.026, 28);
    HOSE(b, MT.hv, [[RL.x - 0.15, RL.y - RL.r - 0.15, 0], [RL.x - 0.35, 0.55, 0.02], [RL.x - 0.7, 0.18, 0.06], [RL.x - 1.2, 0.035, 0.12], [RL.x - 2.0, 0.035, 0.25]], 0.028, 32);
  };
  PC.plug = (b) => { B(b, MT.dark, 0.3, 0.3, 0.2, -4.0, 1.0, 0.79, 0.02); CX(b, MT.steel, 0.06, 0.1, -4.19, 1.0, 0.79, 18); B(b, MT.dark, 0.32, 0.04, 0.22, -4.0, 1.17, 0.79, 0.01); };
  PC.cab = (b) => {
    B(b, MT.cabP, 1.05, 1.0, 0.38, 1.1, 1.75, -0.84, 0.02); B(b, MT.dark, 0.012, 0.92, 0.008, 1.1, 1.75, -1.032, 0.002);
    for (const x of [1.02, 1.18]) B(b, MT.chrome, 0.03, 0.12, 0.03, x, 1.75, -1.045, 0.006);
    B(b, MT.amber, 0.12, 0.1, 0.006, 0.8, 2.08, -1.033, 0.002); B(b, MT.cabP, 1.1, 0.03, 0.44, 1.1, 2.265, -0.84, 0.006);
    for (let i = 0; i < 5; i++) CY(b, MT.black, 0.025, 0.05, 0.75 + i * 0.12, 1.23, -0.84, 10);
  };
  PC.vfd = (b) => { B(b, MT.dark, 0.12, 0.6, 0.3, 1.69, 1.75, -0.84, 0.01); for (let i = 0; i < 9; i++) B(b, MT.alu, 0.05, 0.56, 0.008, 1.775, 1.75, -0.96 + i * 0.03, 0); };
  PC.gnd = (b) => { B(b, MT.cabP, 0.1, 0.22, 0.18, 0.5, 1.7, -0.84, 0.01); CX(b, MT.red, 0.02, 0.02, 0.445, 1.75, -0.84, 10); CX(b, MT.lit, 0.015, 0.02, 0.445, 1.65, -0.84, 10);
    HOSE(b, MT.ecab, [[0.5, 1.58, -0.84], [0.45, 1.3, -0.8], [0.4, 1.16, -0.7]], 0.008, 10); };
  PC.bat = (b) => {
    for (const x of [-1.78, -1.42]) { B(b, MT.black, 0.32, 0.24, 0.22, x, 0.69, -0.82, 0.01); CY(b, MT.red, 0.018, 0.03, x - 0.1, 0.825, -0.76, 8); CY(b, MT.dark, 0.018, 0.03, x + 0.1, 0.825, -0.88, 8); }
    HOSE(b, MT.ecab, [[-1.68, 0.84, -0.88], [-1.6, 0.88, -0.82], [-1.52, 0.84, -0.76]], 0.01, 12); B(b, MT.dark, 0.7, 0.02, 0.04, -1.6, 0.82, -0.82, 0.004);
  };
  PC.msw = (b) => { B(b, MT.dark, 0.1, 0.16, 0.08, -1.12, 0.92, -0.72, 0.01); CZ(b, MT.red, 0.025, 0.06, -1.12, 0.94, -0.79, 12); B(b, MT.red, 0.08, 0.02, 0.02, -1.12, 0.94, -0.82, 0.004); };
  PC.alt = (b) => {
    CX(b, MT.alu, 0.1, 0.2, -3.98, 1.12, 0.33, 24); for (const d of [-0.06, 0, 0.06]) CX(b, MT.alu, 0.105, 0.012, -3.98 + d, 1.12, 0.33, 24);
    CX(b, MT.steel, 0.05, 0.03, -4.1, 1.12, 0.33, 16); B(b, MT.dark, 0.12, 0.08, 0.06, -3.95, 1.03, 0.26, 0.008);
  };
  PC.harn = (b) => {
    const E = MT.ecab;
    HOSE(b, E, [[-1.12, 0.9, -0.76], [-0.6, 1.0, -0.55], [0.3, 1.05, -0.5], [0.6, 1.08, 0.1], [0.95, 1.0, 0.68]], 0.012, 32);
    HOSE(b, E, [[1.15, 1.02, 0.85], [1.6, 1.15, 1.1], [1.66, 1.6, 1.12], [1.66, 2.6, 1.12], [1.8, 2.74, 1.0]], 0.012, 28);
    HOSE(b, E, [[-1.12, 0.9, -0.76], [-2.4, 1.05, -0.64], [-3.8, 1.1, -0.64], [-3.98, 1.0, 0.2]], 0.012, 32);
    HOSE(b, E, [[-3.8, 1.1, -0.64], [-4.4, 1.0, -0.6], [-4.6, 1.22, -0.6]], 0.01, 16); HOSE(b, E, [[0.6, 1.08, 0.1], [3.0, 1.0, 0.0], [4.5, 1.3, 0.3]], 0.01, 24);
  };
  PC.ecu = (b) => { B(b, MT.dark, 0.32, 0.1, 0.24, 1.05, 1.0, 0.8, 0.015); for (let i = 0; i < 3; i++) B(b, MT.black, 0.06, 0.05, 0.03, 0.95 + i * 0.1, 1.0, 0.935, 0.005); };
  PC.light_f = (b) => { for (const z of [-0.15, 0.95]) lamp(b, CP.x1 + 0.12, CP.ry - 0.1, z); for (const s of [-1, 1]) lamp(b, 4.66, 1.5, s * 0.42); };
  PC.light_r = (b) => {
    for (const s of [-1, 1]) { lamp(b, -4.62, 1.25, s * 0.64, -1); B(b, MT.red, 0.02, 0.05, 0.08, -4.66, 1.08, s * 0.64, 0.004); }
    CY(b, MT.dark, 0.05, 0.04, -2.95, 1.97, 0.55, 14); CY(b, MT.amber, 0.045, 0.08, -2.95, 2.03, 0.55, 14);
  };
  PC.cam = (b) => {
    B(b, MT.dark, 0.09, 0.07, 0.1, 1.84, 2.96, 0.4, 0.012); CX(b, MT.lens, 0.025, 0.02, 1.89, 2.96, 0.4, 14);
    B(b, MT.dark, 0.09, 0.07, 0.1, -4.38, 2.0, 0, 0.012); CX(b, MT.lens, 0.025, 0.02, -4.43, 2.0, 0, 14);
  };

  /* ---- E: сум, бэхэлгээний толгой ---- */
  PC.boom = (b) => {
    beam(b, MT.body, BP(-0.04), BP(0.64), 0.3, 0.3, 0.02); beam(b, MT.body, BP(0.6), BP(1), 0.22, 0.22, 0.015);
    beam(b, MT.black, BP(0.635), BP(0.66), 0.31, 0.31, 0.005);
    CZ(b, MT.dark, 0.13, 0.36, B0[0], B0[1], 0, 24); CZ(b, MT.steel, 0.05, 0.5, B0[0], B0[1], 0, 14);
    beam(b, MT.dark, BP(0.41, 0.09), BP(0.5, 0.09), 0.2, 0.14, 0.01); CZ(b, MT.steel, 0.035, 0.24, ...BP(0.45, 0.16).slice(0, 2), 0, 12);
    // сумын дагуух уян хоолой (сумтай хамт салгагдана)
    for (let i = 0; i < 3; i++) { const dz = (i - 1) * 0.04;
      HOSE(b, MT.hyd, [[3.95, 1.3, dz], [4.35, 1.62, 0.1 + dz], [4.9, 2.1, 0.17 + dz], [5.7, 2.78, 0.17 + dz], [6.2, 3.18, 0.15 + dz], [6.45, 3.3, 0.1 + dz]], 0.016, 40); }
    for (const t of [0.35, 0.6, 0.85]) { const p = BP(t); TOR(b, MT.dark, 0.06, 0.008, "x", p[0], p[1] + 0.2, 0.17); }
  };
  PC.lift = (b) => hcyl(b, [4.55, 1.16, 0], BP(0.45, 0.16), 0.075, "z");
  PC.swing = (b) => hcyl(b, [3.95, 1.45, 0.42], [4.42, 1.52, 0.18], 0.05, "y");
  PC.rot = (b) => { ROD(b, MT.dark, BP(0.98), BP(1.12), 0.14, 0.14, 28); for (const t of [0.985, 1.112]) ROD(b, MT.grey, BP(t), BP(t + 0.012), 0.165, 0.165, 28); };
  PC.cradle = (b) => {
    BB(b, MT.body, 6.44, 6.5, 2.6, 3.72, -0.34, 0.34, 0.02);
    for (const y of [2.72, 3.56]) BB(b, MT.steel, 6.5, 6.53, y - 0.03, y + 0.03, -0.42, 0.42, 0.008);
    hcyl(b, [6.52, 3.66, -0.36], [6.52, 3.66, 0.2], 0.035, "y"); BB(b, MT.dark, 6.5, 6.56, 2.85, 3.45, -0.06, 0.06, 0.008);
  };
  function feed(b, z) {
    BB(b, MT.alu, FX - 0.06, FX + 0.06, FY0, FY1, z - 0.05, z + 0.05, 0.01);
    ROD(b, MT.body, [FX - 0.085, FY0 + 0.1, z], [FX - 0.085, FY0 + 1.9, z], 0.028, 0.028, 14); ROD(b, MT.chrome, [FX - 0.085, FY0 + 1.9, z], [FX - 0.085, FY0 + 3.1, z], 0.014, 0.014, 10);
    for (const y of [FY0 + 0.05, FY1 - 0.05]) CZ(b, MT.dark, 0.05, 0.13, FX, y, z, 16);
    BB(b, MT.dark, FX - 0.08, FX + 0.08, 2.95, 3.25, z - 0.07, z + 0.07, 0.01);
  }
  PC.dfeed = (b) => feed(b, DZ); PC.bfeed = (b) => feed(b, BZ);
  PC.drill = (b) => {
    const x = FX + 0.1, z = DZ;
    BB(b, MT.grey, x - 0.1, x + 0.1, 1.68, 2.28, z - 0.1, z + 0.1, 0.02); BB(b, MT.dark, x - 0.11, x + 0.11, 1.95, 2.05, z - 0.11, z + 0.11, 0.01);
    CY(b, MT.dark, 0.05, 0.16, x + 0.04, 2.0, z - 0.14, 14); CY(b, MT.steel, 0.03, 0.12, x, 2.34, z, 14);
    HOSE(b, MT.hyd, [[x - 0.08, 1.75, z - 0.1], [x - 0.22, 1.62, z - 0.18], [x - 0.3, 1.9, z - 0.22]], 0.014, 14);
  };
  PC.rod = (b) => {
    const x = FX + 0.1, z = DZ;
    CY(b, MT.steel, 0.017, 4.7 - 2.4, x, (4.7 + 2.4) / 2, z, 10); CY(b, MT.steel, 0.026, 0.08, x, 2.44, z, 12);
    b.add(MT.iron, K.lathe([[0.02, 0], [0.0175, 0.02], [0.0175, 0.06], [0.012, 0.08], [0.001, 0.085]], 12).translate(x, 4.7, z));
  };
  PC.bmotor = (b) => {
    const x = FX + 0.1, z = BZ;
    BB(b, MT.grey, x - 0.09, x + 0.09, 1.7, 2.06, z - 0.09, z + 0.09, 0.02); CY(b, MT.mot, 0.06, 0.16, x - 0.02, 1.62, z + 0.06, 16); CY(b, MT.steel, 0.035, 0.08, x, 2.1, z, 14);
    CY(b, MT.steel, 0.011, 2.4, x, 2.14 + 1.2, z, 8); B(b, MT.steel, 0.15, 0.01, 0.15, x, 2.16, z, 0.002); CY(b, MT.dark, 0.022, 0.03, x, 2.13, z, 6);
  };
  PC.mag = (b) => {
    const x = FX + 0.02, z = MZ;
    for (const y of [2.02, 3.95]) CY(b, MT.dark, 0.17, 0.025, x, y, z, 28);
    CY(b, MT.steel, 0.022, 1.95, x, 2.98, z, 12);
    for (let i = 0; i < 10; i++) {
      const a = (i * TAU) / 10, px = x + 0.125 * Math.cos(a), pz = z + 0.125 * Math.sin(a);
      CY(b, MT.steel, 0.011, 2.4, px, 3.24, pz, 8); B(b, MT.steel, 0.07, 0.008, 0.07, px, 2.05, pz, 0.002);
    }
    CY(b, MT.mot, 0.05, 0.12, x, 1.92, z, 14); BB(b, MT.dark, 6.5, x, 2.95, 3.05, 0.3, z - 0.1, 0.008);
  };
  PC.resin = (b) => {
    const x = FX + 0.1;
    B(b, MT.dark, 0.1, 0.08, 0.12, x - 0.12, 4.42, DZ + 0.2, 0.01);
    HOSE(b, MT.steel, [[x - 0.12, 4.46, DZ + 0.2], [x - 0.02, 4.56, DZ + 0.12], [x + 0.02, 4.6, DZ + 0.05]], 0.014, 12);
    HOSE(b, MT.amber, [[x - 0.15, 4.4, DZ + 0.22], [6.45, 4.0, 0.3], [6.4, 3.5, 0.36], [6.42, 3.2, 0.3]], 0.014, 24);
  };
  PC.cent = (b) => {
    const x = FX + 0.1;
    for (const z of [DZ, BZ]) { BB(b, MT.dark, x - 0.08, x + 0.08, 4.55, 4.66, z - 0.08, z + 0.08, 0.01); for (const d of [-1, 1]) B(b, MT.steel, 0.04, 0.08, 0.05, x + d * 0.045, 4.7, z, 0.005); }
    CY(b, MT.dark, 0.055, 0.32, FX - 0.02, 4.72, 0, 16); CY(b, MT.chrome, 0.03, 0.1, FX - 0.02, 4.9, 0, 12); CY(b, MT.black, 0.1, 0.035, FX - 0.02, 4.96, 0, 20);
  };
  PC.mesh = (b) => {
    for (const s of [-1, 1]) {
      ROD(b, MT.body, [6.46, 3.72, s * 0.28], [6.32, 4.62, s * 0.72], 0.04, 0.04, 12); hcyl(b, [6.47, 3.5, s * 0.2], [6.36, 4.3, s * 0.55], 0.025, "z");
      B(b, MT.dark, 0.14, 0.06, 0.1, 6.32, 4.68, s * 0.78, 0.01);
    }
    BB(b, MT.body, 6.29, 6.35, 4.62, 4.68, -0.8, 0.8, 0.01);
    const y = 4.75, x0 = 5.75, x1 = 6.95, z0 = -0.8, z1 = 0.8;
    for (let i = 0; i <= 16; i++) b.add(MT.steel, K.box(x1 - x0, 0.006, 0.006).translate((x0 + x1) / 2, y, z0 + i * 0.1));
    for (let i = 0; i <= 12; i++) b.add(MT.steel, K.box(0.006, 0.006, z1 - z0).translate(x0 + i * 0.1, y + 0.006, 0));
  };

  /* ---- F: хамгаалах дээвэр, туслах систем ---- */
  PC.fops = (b) => {
    for (const x of [CP.x0, CP.x1]) for (const z of [CP.z0, CP.z1]) BB(b, MT.body, x - 0.045, x + 0.045, 1.9, CP.ry - 0.03, z - 0.045, z + 0.045, 0.01);
    BB(b, MT.body, CP.x0 - 0.13, CP.x1 + 0.13, CP.ry - 0.035, CP.ry + 0.035, CP.z0 - 0.12, CP.z1 + 0.12, 0.02);
    for (const x of [CP.x0 - 0.1, CP.x1 + 0.1]) BB(b, MT.body, x - 0.03, x + 0.03, CP.ry - 0.12, CP.ry - 0.035, CP.z0 - 0.12, CP.z1 + 0.12, 0.01);
    for (let i = 0; i < 6; i++) { const z = CP.z0 - 0.05 + i * 0.3; BB(b, MT.dark, CP.x0 - 0.1, CP.x1 + 0.1, CP.ry + 0.035, CP.ry + 0.06, z - 0.015, z + 0.015, 0.005); }
  };
  PC.fcyl1 = (b) => hcyl(b, [CP.x0 + 0.1, 1.24, CP.z0 + 0.1], [CP.x0 + 0.1, 2.6, CP.z0 + 0.1], 0.04, "z");
  PC.fcyl2 = (b) => hcyl(b, [CP.x0 + 0.1, 1.24, CP.z1 - 0.1], [CP.x0 + 0.1, 2.6, CP.z1 - 0.1], 0.04, "z");
  PC.seat = (b) => {
    const x = 1.0, z = 0.4;
    B(b, MT.dark, 0.25, 0.35, 0.25, x, 1.375, z, 0.02); B(b, MT.black, 0.45, 0.1, 0.45, x, 1.6, z, 0.04); B(b, MT.black, 0.09, 0.52, 0.45, x - 0.22, 1.91, z, 0.04);
    for (const s of [-1, 1]) B(b, MT.black, 0.3, 0.05, 0.07, x + 0.02, 1.78, z + s * 0.26, 0.015);
    B(b, MT.red, 0.02, 0.36, 0.05, x - 0.16, 1.82, z + 0.12, 0.004);
  };
  PC.console = (b) => {
    const z = 0.4;
    B(b, MT.dark, 0.16, 0.4, 0.5, 1.52, 1.4, z, 0.02); B(b, MT.dark, 0.22, 0.04, 0.6, 1.52, 1.63, z, 0.01);
    for (const s of [-1, 1]) {
      B(b, MT.dark, 0.28, 0.08, 0.1, 1.15, 1.72, z + s * 0.26, 0.015); CY(b, MT.black, 0.012, 0.1, 1.2, 1.81, z + s * 0.26, 8);
      b.add(MT.black, K.cyl(0.03, 0.025, 0.06, 12).translate(1.2, 1.88, z + s * 0.26));
    }
    CY(b, MT.dark, 0.018, 0.3, 1.6, 1.8, z, 8); B(b, MT.black, 0.03, 0.2, 0.28, 1.6, 2.02, z, 0.01); B(b, MT.lens, 0.006, 0.17, 0.25, 1.584, 2.02, z, 0.002);
    CY(b, MT.red, 0.03, 0.03, 1.5, 1.67, z + 0.24, 14);
  };
  PC.wpump = (b) => {
    CX(b, MT.mot, 0.12, 0.3, 3.25, 0.9, 0.3, 24); CX(b, MT.cabP, 0.1, 0.22, 3.51, 0.9, 0.3, 22);
    HOSE(b, MT.cool, [[3.62, 0.9, 0.3], [3.75, 0.95, 0.35], [3.9, 1.05, 0.3], [4.1, 1.1, 0.2]], 0.02, 16); HOSE(b, MT.cool, [[3.5, 0.78, 0.3], [3.45, 0.62, 0.42], [3.1, 0.6, 0.5]], 0.02, 16);
    B(b, MT.dark, 0.5, 0.04, 0.24, 3.38, 1.06, 0.3, 0.006);
  };
  PC.comp = (b) => {
    B(b, MT.cabP, 0.42, 0.28, 0.26, 3.3, 0.92, -0.3, 0.03); CX(b, MT.mot, 0.1, 0.2, 3.61, 0.92, -0.3, 20); CX(b, MT.red, 0.09, 0.42, 3.35, 0.67, -0.3, 22);
    CY(b, MT.steel, 0.015, 0.05, 3.5, 0.79, -0.3, 8); B(b, MT.dark, 0.5, 0.04, 0.3, 3.35, 1.08, -0.3, 0.006);
  };
  PC.cmix = (b) => {
    const x = 2.45;
    CY(b, MT.cabP, 0.3, 0.55, x, 1.4, -0.25, 32); b.add(MT.cabP, K.lathe([[0.27, 0], [0.3, 0], [0.37, 0.13], [0.37, 0.17], [0.35, 0.17], [0.28, 0.04], [0.27, 0]], 32).translate(x, 1.67, -0.25));
    CY(b, MT.mot, 0.07, 0.14, x, 1.92, -0.25, 16); B(b, MT.grey, 0.36, 0.26, 0.26, x, 1.25, 0.3, 0.02); CX(b, MT.mot, 0.07, 0.18, x + 0.27, 1.25, 0.3, 16);
    HOSE(b, MT.black, [[x - 0.18, 1.25, 0.3], [2.0, 1.2, 0.45], [3.0, 1.25, 0.5], [4.2, 1.5, 0.3], [4.8, 2.0, 0.24]], 0.018, 32);
  };
  PC.lube = (b) => { CY(b, MT.cabP, 0.07, 0.26, 3.88, 0.9, -0.4, 18); CY(b, MT.dark, 0.075, 0.03, 3.88, 1.04, -0.4, 18); B(b, MT.dark, 0.1, 0.1, 0.1, 3.88, 0.72, -0.4, 0.01); };
  PC.fire = (b) => {
    CY(b, MT.red, 0.09, 0.58, -0.62, 1.47, 0.42, 22); b.add(MT.red, K.lathe([[0.09, 0], [0.07, 0.05], [0.03, 0.08], [0.001, 0.085]], 20).translate(-0.62, 1.76, 0.42));
    B(b, MT.dark, 0.08, 0.06, 0.08, -0.62, 1.86, 0.42, 0.01);
    HOSE(b, MT.red, [[-0.62, 1.88, 0.42], [-1.2, 1.92, 0.5], [-2.0, 1.85, 0.6], [-3.2, 1.9, 0.6], [-3.7, 1.86, 0.2]], 0.008, 32);
    HOSE(b, MT.red, [[-0.62, 1.88, 0.42], [-0.2, 1.4, 0.6], [0.5, 1.3, 0.9], [0.6, 1.7, 1.1]], 0.008, 20);
  };
  PC.ladder = (b) => {
    for (const x of [0.85, 1.25]) BB(b, MT.body, x - 0.02, x + 0.02, 0.3, 1.2, 1.24, 1.28, 0.006);
    for (const y of [0.35, 0.65, 0.95]) BB(b, MT.dark, 0.85, 1.25, y - 0.015, y + 0.015, 1.2, 1.3, 0.004);
    HOSE(b, MT.body, [[1.3, 1.22, 1.24], [1.32, 1.6, 1.2], [1.3, 2.2, 1.14]], 0.016, 14);
  };
  return PC;
}

/* ======================= урсгалын зам (дэлхийн координат) ======================= */
const FLOWS = [
  { c: "#fbbf24", pts: [[-1.55, 0.8, 0.82], [-1.7, 1.0, 0.45], [-3.3, 1.05, 0.3], [-3.6, 1.15, 0.0], [-3.05, 1.02, 0], [-2.0, 0.95, 0], [-1.4, 0.85, 0], [-0.94, 0.68, 0], [0, 0.72, 0],
    [AXF - 0.6, 0.65, 0], [AXF, R0, 0], [AXF, R0, TZ]] },
  { c: "#fbbf24", pts: [[-1.78, 0.68, 0], [AXR, R0, 0], [AXR, R0, -TZ]] },
  { c: "#fde047", pts: [[RL.x, RL.y, 0], [RL.x, RL.y, 0.6], [-4.5, 1.02, 0.8], [-3.86, 0.95, 0.75], [-1.0, 0.74, 0.45], [0, 0.85, 0.3], [0.9, 1.05, -0.72], [1.1, 1.75, -0.84],
    [0.6, 1.02, -0.45], [-0.6, 1.2, 0.1], [-1.95, 1.66, 0.36], [-2.05, 1.42, 0.36]] },
  { c: "#fb923c", pts: [[-1.1, 1.45, 0.36], [-0.6, 1.25, 0.32], [0, 0.98, 0.12], [2.0, 1.0, 0.32], [3.55, 1.2, 0.3], [3.72, 1.3, 0.3], [4.35, 1.62, 0.1], [5.7, 2.78, 0.17], [6.45, 3.3, 0.1],
    [6.5, 3.1, 0], [FX + 0.1, 2.0, DZ]] },
];

/* ======================= эд анги, хэмжилт ======================= */
const num = (k, n, u, nom, ok, fix, tool, o = {}) => Object.assign({ k, n, u, nom, ok, tool, model: true }, fix ? { fix } : {}, o);
const go = (k, n, tool, o = {}) => Object.assign({ k, n, kind: "go", tool, model: true }, o);
const ndt = (k, n, tool, o = {}) => Object.assign({ k, n, kind: "ndt", tool, model: true }, o);
const W4 = ["wheel1", "wheel2", "wheel3", "wheel4"];

function partsA() {
  const wh = (k, n, ax, s) => ({ k, cls: "wheel", n, ru: "колесо в сборе (шина, обод)", dep: [ax], dir: [0, 0.1, s * 1.2],
    info: "12.00-24 ангиллын уурхайн шин ба обод (сургалтын утга): машины жинг газарт дамжуулна. Хээний гүн, хажуугийн гэмтэл, хийн даралтыг шалгана.",
    tool: { s: "Дугуйн боолтны түлхүүр, дугуй өргөгч", b: "Момент түлхүүр, дугуй өргөгч" }, fit: "Боолтыг загалмай дарааллаар ≈550 Н·м-ээр (сургалтын) чангалж, 50 цагийн дараа дахин шалгана",
    checks: [num("tread", "Хээний гүн", "мм", 32, [12, null], null, "Хээ хэмжигч", { d: 0, repN: "Шин солих" }),
      num("p", "Хийн даралт", "бар", 6.5, [6.0, 7.0], [4.5, 8.0], "Манометр", { d: 1, fixN: "Даралтыг тохируулах" })] });
  const stb = (k, n, s, f) => ({ k, crit: true, n, ru: "гидроопора (аутригер)", dir: [f * 0.4, 0.15, s * 0.7],
    info: "Бэхэлгээний үед машиныг газарт тулж тогтворжуулах гидравлик тулгуур: цилиндр, удирдлагатай буцаах хавхлага, тулгуур тавагтай. Суулт, гоожилтыг шалгана.",
    checks: [num("drift", "Ачаалалтай үеийн суулт (10 мин)", "мм", 1, [0, 3], [0, 8], "Индикатор", { on: "build", d: 0, fixN: "Буцаах хавхлага солих" })] });
  return [
    { k: "frame", fixed: true, crit: true, n: "Хугалагдах тээвэрлэгчийн рам", ru: "шарнирно-сочленённая рама",
      info: "Урд ба хойд рам нугасаар холбогдож, жолооны цилиндрээр хугарч эргэнэ. Урд рамд сум, дээвэр, хойд рамд хөдөлгүүр, гидравлик станц, кабелийн хүрд суурилна.",
      checks: [ndt("crack", "Нугасны чих, гагнаасны ан цав (НК)", "Соронзон нунтгийн НК"),
        num("level", "Тулгуур дээрх хөндлөн налуу", "°", 0.5, [0, 1.5], [0, 3], "Электрон түвшин", { on: "build", d: 1, fixN: "Тулгуурыг тохируулах" })] },
    { k: "secure", op: true, n: "Дугуйд шаантаг тавьж, нугасны түгжээг суулгах", nb: "Нугасны түгжээ, шаантгийг авах",
      info: "Машиныг тэгш газар зогсоож, зогсоолын тоормос тавина. Жолооны цилиндрийг салгахаас өмнө хугалагдах нугасыг түгжих баараар бэхэлж, дугуйн доор шаантаг тавина.",
      dep: ["jack", "steer1", "steer2"], tool: "Нугасны түгжих баар, дугуйн шаантаг (4)" },
    { k: "jack", op: true, n: "Рамыг домкратаар өргөж, тулгуур стенд тавих", nb: "Стендийг авч, рамыг дугуйн дээр буулгах",
      info: "Дугуй, гүүрийг авахаас өмнө рамыг гидравлик домкратаар өргөж, даац нь хүрэлцэх тулгуур стенд дээр тавина. Зөвхөн домкратан дээр үлдээж ажиллахыг хориглоно.",
      dep: W4, tool: { s: "Гидравлик домкрат, тулгуур стенд (8)", b: "Гидравлик домкрат" } },
    { k: "sdepress", op: true, n: "Жолоо, тулгуурын гидравлик даралтыг бууруулах", nb: "Даралтыг сэргээж, жолоо ба тулгуурыг туршиж шалгах",
      info: "Хөдөлгүүр, станцыг унтрааж жолооны хүрдийг хоёр тийш, тулгуурын хөшүүргийг бүх байрлалд шилжүүлж даралтыг сав руу гаргана. " +
        "Манометр 0 заасны дараа л хоолойг сална.",
      dep: ["steer1", "steer2", "stab1", "stab2", "stab3", "stab4", "park"], tool: "Даралт гаргах хавхлага, манометр",
      checks: [go("p0", "Манометр 0 бар заасан эсэх", "Манометр", { fix: true, fixN: "Дахин даралт гаргах" })] },
    wh("wheel1", "Дугуй (урд зүүн)", "axle_f", -1), wh("wheel2", "Дугуй (урд баруун)", "axle_f", 1),
    wh("wheel3", "Дугуй (хойд зүүн)", "axle_r", -1), wh("wheel4", "Дугуй (хойд баруун)", "axle_r", 1),
    { k: "axle_f", crit: true, n: "Урд гүүр (дифференциал, захын редуктор)", ru: "передний мост с планетарными редукторами", dir: [0, -0.2, 0],
      info: "Рамд хатуу бэхлэгдсэн хөтлөх гүүр: дифференциал, хагас тэнхлэг, дугуйн планетар редуктор ба тосонд ажиллах олон дисктэй тоормостой.",
      tool: "Гүүрийн тэрэг, домкрат", checks: [num("disc", "Тоормосны дискний багцын зузаан", "мм", 48, [45.5, null], null, "Шугам, щуп", { d: 1, repN: "Дискний багц солих" }),
        go("oil", "Тосны түвшин, соронзон бөглөөний металл", "Нүдэн үзлэг", { fix: true, fixN: "Тос солих" })] },
    { k: "axle_r", crit: true, n: "Хойд гүүр (савлах тулгууртай)", ru: "задний мост с качающейся опорой", dir: [0, -0.2, 0],
      info: "Хойд гүүр төв тэнхлэгээ тойрон ±8° орчим савлаж, дөрвөн дугуй газартай байнга шүргэлцэнэ. Савлах холхивчийн люфт, тоормос, тосыг шалгана.",
      tool: "Гүүрийн тэрэг, домкрат", checks: [num("osc", "Савлах холхивчийн радиаль люфт", "мм", 0.4, [0, 1.0], [0, 2.0], "Индикатор, хөшүүрэг", { d: 1, fixN: "Втулк солих" }),
        num("disc", "Тоормосны дискний багцын зузаан", "мм", 48, [45.5, null], null, "Шугам, щуп", { d: 1, repN: "Дискний багц солих" })] },
    { k: "pin_u", crit: true, n: "Нугасны дээд тэнхлэг", ru: "верхний шкворень шарнира", dir: [0, 0.9, 0],
      info: "Урд рамын чих ба хойд рамын хэлийг холбох босоо тэнхлэг; сферик холхивч ба тосолгооны хошуутай. Тэнхлэгийн элэгдэл ба холхивчийн люфтийг хэмжинэ.",
      tool: { s: "Тэнхлэг шахагч, кран", b: "Тэнхлэг шахагч, тос" }, fit: "Тагны боолтыг ≈280 Н·м (сургалтын), тосолгооны хошуугаар тос шахна",
      checks: [num("d", "Тэнхлэгийн диаметр (элэгдэл)", "мм", 90, [89.6, 90.0], null, "Микрометр", { d: 2, repN: "Тэнхлэг солих" })] },
    { k: "pin_l", crit: true, n: "Нугасны доод тэнхлэг", ru: "нижний шкворень шарнира", dir: [0, -0.15, 0.9],
      info: "Доод нугасны босоо тэнхлэг: дээд тэнхлэгтэй нэг тэнхлэгт байрлаж, урд рамын жинг хойд раманд дамжуулна. Кардан гол хоёр нугасны дундуур өнгөрнө.",
      tool: { s: "Тэнхлэг шахагч, кран", b: "Тэнхлэг шахагч, тос" },
      checks: [num("d", "Тэнхлэгийн диаметр (элэгдэл)", "мм", 90, [89.6, 90.0], null, "Микрометр", { d: 2, repN: "Тэнхлэг солих" })] },
    { k: "steer1", cls: "steer", crit: true, n: "Жолооны цилиндр (зүүн)", ru: "гидроцилиндр рулевого управления", dep: ["pin_u", "pin_l"], dir: [0, 0.35, -0.7],
      info: "Хоёр талын давхар үйлдэлтэй цилиндр урд, хойд рамыг нугасаар хугалж машиныг ±42° орчим эргүүлнэ. Шток, нүдний холхивч, гоожилтыг шалгана.",
      checks: [go("rod", "Штокийн гадаргуу, битүүмжлэл", "Нүдэн үзлэг", { fix: true, fixN: "Битүүмжлэгч солих" }),
        num("eye", "Нүдний сферик холхивчийн люфт", "мм", 0.2, [0, 0.6], [0, 1.2], "Индикатор", { d: 1, fixN: "Холхивч солих" })] },
    { k: "steer2", cls: "steer", crit: true, n: "Жолооны цилиндр (баруун)", ru: "гидроцилиндр рулевого управления", dep: ["pin_u", "pin_l"], dir: [0, 0.35, 0.7],
      info: "Баруун талын жолооны цилиндр: зүүн талынхтай ижил, сольж болно. Хоёр цилиндр эсрэг үйлдлээр ажиллаж рамыг хугална.",
      checks: [go("rod", "Штокийн гадаргуу, битүүмжлэл", "Нүдэн үзлэг", { fix: true, fixN: "Битүүмжлэгч солих" }),
        num("eye", "Нүдний сферик холхивчийн люфт", "мм", 0.2, [0, 0.6], [0, 1.2], "Индикатор", { d: 1, fixN: "Холхивч солих" })] },
    { k: "park", crit: true, n: "Зогсоолын тоормос (пүршээр тавигдах)", ru: "стояночный тормоз (пружинный)", dep: ["axle_f"], dir: [0, -0.1, 1.0],
      info: "Пүршээр тавигдаж, гидравлик даралтаар суллагддаг дисктэй тоормос: даралт алга болоход автоматаар тавигдана. Наклад, барих чадварыг шалгана.",
      checks: [num("pad", "Накладын зузаан", "мм", 10, [4, null], null, "Штангенциркуль", { d: 1, repN: "Наклад солих" }),
        go("hold", "Барих туршилт (зүтгэлтэйгээр)", "Туршилт", { on: "build", fix: true, fixN: "Тохируулах" })] },
    stb("stab1", "Урд тулгуур (зүүн)", -1, 1), stb("stab2", "Урд тулгуур (баруун)", 1, 1), stb("stab3", "Хойд тулгуур (зүүн)", -1, -1), stb("stab4", "Хойд тулгуур (баруун)", 1, -1),
  ];
}
function partsB() {
  return [
    { k: "bay", fixed: true, n: "Хөдөлгүүрийн тасалгаа (хойд рам)", ru: "моторный отсек",
      info: "Хойд рам дээрх дизель хөдөлгүүр, хөргөлт, дамжуулгын тасалгаа: резин дэр бүхий тулгуур, хамгаалах хавтан, тусгаарлах хана.",
      checks: [go("mount", "Хөдөлгүүрийн тулгуур дэр (резин)", "Нүдэн үзлэг", { fix: true, fixN: "Дэр солих" }),
        num("opress", "Тосны даралт (сул эргэлт, халсан)", "бар", 2.2, [1.5, 4.5], null, "Манометр", { on: "build", d: 1, repN: "Хөдөлгүүрийг оношлох" })] },
    { k: "bliso", op: true, n: "Гол таслуурыг таслаж, асаах түлхүүрт LOTO шошго зүүх", nb: "LOTO-г авч, хөдөлгүүрийг асааж шалгах",
      info: "Бүрээсийг нээхээс өмнө хөдөлгүүрийг унтрааж, аккумуляторын гол таслуурыг таслан цоожилж, түлхүүрийг өөртөө хадгална. " +
        "Санамсаргүй асаалт сэнс, ременьд гэмтэл учруулна.",
      dep: ["hood", "eng"], tool: "Цоож, шошго, гол таслуурын түлхүүр" },
    { k: "drain", op: true, n: "Тос, хөргөх шингэн юүлэх", nb: "Тос, хөргөх шингэн дүүргэж, гоожилт шалгах",
      info: "Хөдөлгүүрийг хөргөсний дараа тос, хөргөх шингэнийг тавиур саванд юүлнэ; хаягдал тосыг тусгай саванд хадгална. Дүүргэсний дараа түвшин, гоожилтыг шалгана.",
      dep: ["eng", "rad"], tool: "Юүлэх тавиур сав, хоолой, хаягдлын сав",
      checks: [go("lvl", "Тос, шингэний түвшин, гоожилт", "Хэмжих саваа, нүдэн үзлэг", { fix: true, on: "build", fixN: "Холболтыг чангалах" })] },
    { k: "fuel", op: true, n: "Түлшний хаалтыг хааж, шугамын даралтыг гаргах", nb: "Түлшний хаалтыг нээж, агаарыг гаргах",
      info: "Түлшний савны хаалтыг хааж, шүүлтүүрийн бөглөөгөөр шугамын даралтыг гаргана. Халуун хөдөлгүүр дээр түлш асгахгүй; угсарсны дараа системийн агаарыг гаргана.",
      dep: ["ftank", "eng"], tool: "Гар багаж, түлшний тавиур" },
    { k: "hood", n: "Хөдөлгүүрийн бүрээс", ru: "капот моторного отсека", dep: ["eng", "air", "dpf", "rad", "fguard"], dir: [0, 1.4, 0], tool: "Кран, дүүжлүүр",
      info: "Хөдөлгүүр, хөргөлтийн системийг чулуу, ус, тоосноос хамгаалах ган бүрээс; дуу шингээгч доторлогоотой. Өргөхдөө өргөх цагирагт дүүжлүүр холбоно.",
      checks: [go("latch", "Түгжээ, нугас, дуу шингээгч", "Нүдэн үзлэг", { fix: true, fixN: "Засварлах" })] },
    { k: "eng", n: "Дизель хөдөлгүүр (≈110 кВт)", ru: "дизельный двигатель", dep: [], dir: [0, 0.5, -1.4], tool: "Кран, хөдөлгүүрийн дүүжлүүр",
      info: "6 цилиндртэй, турбо-цэнэглэгчтэй, шингэн хөргөлттэй дизель (сургалтын утга): зөвхөн шилжих үед ажиллана, өрөмдлөг ба бэхэлгээг цахилгаан станц хийнэ.",
      checks: [num("comp", "Цилиндрийн шахалт (хамгийн бага)", "бар", 28, [24, null], [20, null], "Компрессометр", { d: 0, fixN: "Хавхлага тохируулах" }),
        num("blow", "Картерийн хийн нэвчилт (blow-by)", "л/мин", 60, [0, 120], [0, 200], "Урсгал хэмжигч", { d: 0, fixN: "Поршений цагираг солих" })] },
    { k: "turbo", of: "eng", n: "Турбо-цэнэглэгч", ru: "турбокомпрессор", dir: [0, 0.35, -0.4],
      info: "Яндангийн хийн энергээр турбин эргүүлж, компрессороор агаарыг шахаж цилиндрт өгнө. Босоо амны люфт, тос гоожилт, далбааны гэмтлийг шалгана.",
      checks: [num("play", "Босоо амны радиаль люфт", "мм", 0.3, [0, 0.6], null, "Индикатор", { d: 2, repN: "Турбо солих" })] },
    { k: "air", n: "Агаар шүүгч (2 шатлалтай)", ru: "воздушный фильтр", dep: ["eng"], dir: [0, 0.7, 0.9],
      info: "Циклон урьдчилсан цэвэрлэгч ба үндсэн, хамгаалалтын элементтэй шүүгч: уурхайн тоосноос хөдөлгүүрийг хамгаална. Эсэргүүцлийг хэмжиж элементийг солино.",
      checks: [num("dp", "Шүүгчийн эсэргүүцэл", "кПа", 3.0, [0, 5.0], [0, 7.5], "Вакуумметр", { d: 1, fixN: "Элемент солих" })] },
    { k: "rad", n: "Радиатор (хөргөлт ба цэнэглэх агаарын)", ru: "радиатор и охладитель наддувочного воздуха", dir: [-0.2, 0.5, 1.4],
      info: "Хөргөх шингэн ба турбоны шахсан агаарыг хөргөх хоёр хэсэгтэй радиатор. Хавтангийн бохирдол, гоожилт, хөргөх шингэний хөлдөх цэгийг шалгана.",
      checks: [num("frz", "Хөргөх шингэний хөлдөх цэг", "°C", -40, [null, -35], [null, -25], "Рефрактометр", { d: 0, fixN: "Антифриз нэмэх" }),
        go("fin", "Хавтангийн бохирдол, гоожилт", "Нүдэн үзлэг", { fix: true, fixN: "Угааж цэвэрлэх" })] },
    { k: "fan", n: "Хөргөлтийн сэнс", ru: "вентилятор", dep: ["rad", "eng"], dir: [0, 0.3, 0.9],
      info: "Хөдөлгүүрээс ремениар хөтлөгдөх сэнс радиатороор агаар түлхэнэ. Далбааны ан цав, холхивч, ремений татлагыг шалгана.",
      checks: [num("belt", "Ремений хотойлт (100 Н ачаалалд)", "мм", 12, [8, 16], [5, 22], "Ремений татлага хэмжигч", { d: 0, fixN: "Татлагыг тохируулах" })] },
    { k: "fguard", n: "Сэнсний бүрхүүл ба хамгаалах тор", ru: "кожух и защитная решётка вентилятора", dep: ["fan"], dir: [0, 0.6, 0.6],
      info: "Сэнсний эргэн тойрон дахь агаар чиглүүлэх бүрхүүл ба хамгаалах тор: гар, хувцас орохоос сэргийлнэ. Хамгаалалтгүйгээр хөдөлгүүрийг асаахыг хориглоно.",
      checks: [go("fix", "Тор, бэхэлгээний бүрэн бүтэн байдал", "Нүдэн үзлэг", { fix: true, fixN: "Бэхлэх" })] },
    { k: "dpf", n: "Яндангийн цэвэршүүлэгч (DPF, катализатор)", ru: "сажевый фильтр и катализатор", dep: ["eng"], dir: [0, 0.7, -0.9],
      info: "Дизелийн тоосонцор шүүгч ба исэлдүүлэх катализатор: далд уурхайн агаарт хорт хий, тортогийг бууруулна. Эсрэг даралтыг хэмжиж шүүгчийг нөхөн сэргээнэ.",
      checks: [num("bp", "Яндангийн эсрэг даралт", "кПа", 8, [0, 15], [0, 25], "Манометр", { d: 0, fixN: "Нөхөн сэргээх" })] },
    { k: "ftank", n: "Түлшний сав (≈150 л)", ru: "топливный бак", dir: [0, 0, 0.8],
      info: "Түвшин мэдрэгч, амьсгалуур, усны тунадас гаргах бөглөөтэй ган сав (сургалтын утга). Ус, тунадасыг гаргаж, бэхэлгээ ба гоожилтыг шалгана.",
      checks: [go("leak", "Гоожилт, бэхэлгээ, усны тунадас", "Нүдэн үзлэг", { fix: true, fixN: "Тунадас гаргаж битүүмжлэх" })] },
    { k: "conv", n: "Гидротрансформатор ба оролтын гол", ru: "гидротрансформатор", dep: ["eng"], dir: [0.3, 0.4, -0.9],
      info: "Хөдөлгүүрийн эргэлтийг шингэнээр дамжуулж, ачаалал ихсэхэд эргүүлэх моментийг өсгөнө. Зогсолтын (stall) эргэлтээр ажиллагааг шалгана.",
      checks: [num("stall", "Зогсолтын эргэлт (stall)", "эрг/мин", 2050, [1950, 2150], [1850, 2250], "Тахометр", { on: "build", d: 0, fixN: "Тохируулах" })] },
    { k: "gbox", n: "Хурдны хайрцаг (powershift)", ru: "коробка передач с гидроуправлением", dep: ["conv"], dir: [0.4, -0.05, -1.2], tool: "Кран, тусгай дүүжлүүр",
      info: "Гидравлик фрикционоор ачаалал дор хурд солих хайрцаг (4 урагш, 4 ухрах ангилал). Шилжүүлэх даралт, тосны хольцыг шалгана.",
      checks: [num("cp", "Фрикционы шилжүүлэх даралт", "бар", 16, [14, 18], [12, 20], "Манометр", { on: "build", d: 1, fixN: "Даралтын хавхлага тохируулах" })] },
    { k: "shaft_f", n: "Урд кардан гол (завсрын холхивчтой)", ru: "передний карданный вал", dep: ["gbox"], dir: [0, -0.12, 1.2],
      info: "Хурдны хайрцгаас урд гүүрт эргэлт дамжуулах, нугасны дундуур өнгөрөх кардан: хэрээс, шлицэн шургуулга, завсрын холхивчтой.",
      checks: [num("uj", "Хэрээсийн люфт", "мм", 0.05, [0, 0.15], null, "Индикатор", { d: 2, repN: "Хэрээс солих" })] },
    { k: "shaft_r", n: "Хойд кардан гол", ru: "задний карданный вал", dep: ["gbox"], dir: [0, -0.1, 1.0],
      info: "Хурдны хайрцгаас хойд гүүрийн дифференциалд эргэлт дамжуулах богино кардан. Хэрээсийн люфт, боолтын чангалгыг шалгана.",
      checks: [num("uj", "Хэрээсийн люфт", "мм", 0.05, [0, 0.15], null, "Индикатор", { d: 2, repN: "Хэрээс солих" })] },
  ];
}
function partsC() {
  return [
    { k: "hbase", fixed: true, n: "Гидравлик станцын тавцан ба шугам", ru: "рама гидростанции и трубопроводы",
      info: "Цахилгаан мотор-насосны станц, тосны сав, хөргөгч суурилсан хойд рамын тавцан; ган хоолой ба нугасаар дамжих уян хоолойн багц.",
      checks: [num("t", "Ажлын тосны температур (тогтворжсон)", "°C", 55, [35, 70], [30, 80], "Термометр", { on: "build", d: 0, fixN: "Хөргөгчийг цэвэрлэх" })] },
    { k: "eloto", op: true, n: "Мотор-насосны 1000 В тэжээлийг таслаж LOTO түгжих", nb: "LOTO-г авч, моторын эргэлтийн чиглэлийг шалгах",
      info: "Станцыг зогсоож, шүүгээний моторын таслуурыг таслан цоож, шошго зүүнэ; хүчдэл заагчаар моторын клеммд хүчдэл байхгүйг шалгана. " +
        "Үүний дараа л даралтыг бууруулна.",
      dep: ["emot", "depress"], tool: { s: "Цоож, шошго, хүчдэл заагч (1000 В)", b: "Хүчдэл заагч" },
      checks: [go("u0", "Моторын клемм дээр хүчдэл байхгүй", "Хүчдэл заагч 1000 В", { fix: true, fixN: "Дахин таслаж шалгах" })] },
    { k: "depress", op: true, n: "Гидравлик даралтыг бууруулах, аккумуляторыг цэнэггүйжүүлэх", nb: "Системийг дүүргэж, агаарыг гаргах",
      info: "Станцыг унтрааж, удирдлагын хөшүүргийг бүх байрлалд шилжүүлж, аккумуляторын даралтыг сав руу гаргана. Манометр 0 заасны дараа л холболтыг сална.",
      dep: ["hoses", "valve", "drillv", "accu", "pump1", "pump2", "pump3"], tool: "Даралт гаргах хавхлага, манометр",
      checks: [go("p0", "Манометр 0 бар заасан эсэх", "Манометр", { fix: true, fixN: "Дахин даралт гаргах" })] },
    { k: "hdrain", op: true, n: "Гидравлик тосыг юүлэх", nb: "Шүүлттэй насосоор тос дүүргэж, түвшинг шалгах",
      info: "Савны бөглөөг онгойлгож тосыг цэвэр тавиур саванд юүлнэ; шинэ тосыг зөвхөн 10 мкм шүүлттэй насосоор дүүргэнэ. Бохирдол бол насос, хавхлагын гол дайсан.",
      dep: ["tank", "filt", "cooler"], tool: "Юүлэх тавиур, шүүлттэй дүүргэх насос",
      checks: [num("iso", "Тосны цэвэршилт (ISO 4406, 14 мкм код)", "код", 16, [0, 18], [0, 21], "Бөөмс тоологч", { on: "build", d: 0, fixN: "Шүүлтүүрээр эргэлдүүлэх" })] },
    { k: "emot", n: "Цахилгаан мотор (≈55 кВт, 1000 В)", ru: "электродвигатель гидростанции", dir: [0, 0.6, 0.9], tool: "Кран, дүүжлүүр",
      info: "Өрөмдлөг, бэхэлгээний үед насоснуудыг эргүүлэх асинхрон мотор; тэжээлийг кабелийн хүрдээс авна. Ороомгийн тусгаарлагч, холхивчийн чичиргээг хэмжинэ.",
      checks: [num("ins", "Ороомгийн тусгаарлагчийн эсэргүүцэл", "МОм", 200, [5, null], [1, null], "Мегомметр 1000 В", { d: 0, fixN: "Ороомгийг хатааж лакдах" }),
        num("vib", "Холхивчийн чичиргээ (RMS)", "мм/с", 2.0, [0, 4.5], [0, 7.1], "Чичиргээ хэмжигч", { on: "build", d: 1, fixN: "Холхивч солих" })] },
    { k: "pdrive", n: "Насосны хөтлөгч хайрцаг ба муфт", ru: "раздаточный редуктор насосов", dep: ["emot"], dir: [0.15, 0.65, 0.7],
      info: "Моторын эргэлтийг гурван насост хуваарилах араат хайрцаг ба уян муфт. Тосны түвшин, муфтны резин, тэнхлэгийн тааруулгыг шалгана.",
      checks: [num("align", "Мотор–хайрцгийн тэнхлэгийн зөрүү", "мм", 0.05, [0, 0.1], [0, 0.3], "Индикатор", { on: "build", d: 2, fixN: "Тэнхлэг тааруулах" })] },
    { k: "pump1", n: "Цохилтын насос (перфоратор)", ru: "насос ударного механизма", dep: ["pdrive"], dir: [0.4, 0.9, 0.7],
      info: "Тогтмол даралттай поршент насос: перфораторын цохилтын механизмд тос өгнө. Урсгал ба дотоод гоожилтыг хэмжиж элэгдлийг үнэлнэ.",
      checks: [num("eff", "Эзэлхүүний ашигт үйлийн коэффициент", "%", 94, [88, null], [82, null], "Урсгал хэмжигч", { d: 0, fixN: "Насос засварлах" })] },
    { k: "pump2", n: "Эргүүлэх, тэжээх насос", ru: "насос вращения и подачи", dep: ["pdrive"], dir: [0.5, 1.0, 0.35],
      info: "Перфораторын эргэлт ба тэжээгчийн хөдөлгөөнд ачааллаар зохицуулагдах (load-sensing) хувьсах насос. Зогсолтын даралтыг шалгана.",
      checks: [num("pc", "Зогсолтын даралтын тохиргоо", "бар", 210, [200, 220], [185, 235], "Манометр", { on: "build", d: 0, fixN: "Тохируулах" })] },
    { k: "pump3", n: "Сум ба туслах насос (араат)", ru: "шестерённый насос стрелы", dep: ["pdrive"], dir: [0.5, 0.3, 1.0],
      info: "Сум, тулгуур, дээвэр, торон бариулын цилиндрт тос өгөх араат насос. Шуугиан, гоожилт, кавитацийн шинжийг шалгана.",
      checks: [go("noise", "Шуугиан, гоожилт (кавитаци)", "Нүдэн үзлэг, сонсох", { fix: true, fixN: "Сорох шугамыг засах" })] },
    { k: "tank", n: "Гидравлик тосны сав (≈250 л)", ru: "гидробак", dir: [0, 0.5, -1.0],
      info: "Тосны түвшний шил, температур мэдрэгч, амьсгалуур шүүгч, сорох шүүрт тортой сав (сургалтын утга). Тунадас, ус, түвшинг шалгана.",
      checks: [go("sed", "Тунадас, ус, түвшний шил", "Нүдэн үзлэг", { fix: true, fixN: "Савыг угааж цэвэрлэх" })] },
    { k: "filt", n: "Буцах шугамын шүүлтүүр", ru: "фильтр сливной магистрали", dep: ["tank"], dir: [0, 0.9, -0.4],
      info: "10 мкм-ийн шилэн утаслаг элементтэй шүүлтүүр; бохирдлын индикатор ба тойрох хавхлагатай. Даралтын уналт өсвөл элементийг солино.",
      checks: [num("dp", "Шүүлтүүрийн даралтын уналт", "бар", 0.8, [0, 1.5], [0, 2.5], "Индикатор, манометр", { d: 1, fixN: "Элемент солих" })] },
    { k: "cooler", n: "Тос хөргөгч (агаарын)", ru: "маслоохладитель", dir: [0.5, 0.4, -0.7],
      info: "Ажлын тосыг 70 °C-аас доош барих агаарын хөргөгч; цахилгаан сэнс нь термостатаар асна. Хавтангийн бохирдол, гоожилтыг шалгана.",
      checks: [go("fin", "Хавтангийн бохирдол, гоожилт", "Нүдэн үзлэг", { fix: true, fixN: "Угааж цэвэрлэх" })] },
    { k: "valve", crit: true, n: "Сумны удирдлагын хуваарилагч", ru: "гидрораспределитель стрелы", dir: [0.2, 0.6, 0.6],
      info: "Пропорциональ цахилгаан-гидравлик хуваарилагч: сум, толгой, тулгуур, дээврийн цилиндрийг удирдана. Сумны суулт, гоожилтыг шалгана.",
      checks: [num("drift", "Сумны суулт (ачаалалтай, 10 мин)", "мм", 3, [0, 10], [0, 25], "Шугам", { on: "build", d: 0, fixN: "Хавхлага солих" })] },
    { k: "drillv", n: "Өрмийн удирдлагын блок", ru: "блок управления бурением", dir: [0.2, 0.6, -0.6],
      info: "Цохилт, эргэлт, тэжээх хүч, угаах усыг хянах хавхлагын блок; штанга гацахаас хамгаалах функцтэй. Даралтын тохиргоог шалгана.",
      checks: [num("feed", "Тэжээх даралтын тохиргоо", "бар", 70, [60, 80], [50, 90], "Манометр", { on: "build", d: 0, fixN: "Тохируулах" })] },
    { k: "accu", n: "Гидравлик аккумулятор (азот)", ru: "гидроаккумулятор", dep: ["drillv"], dir: [0, 0.8, -0.5],
      info: "Азот цэнэглэсэн мембрант аккумулятор: перфораторын даралтын хэлбэлзлийг сааруулна. Азотын урьдчилсан даралтыг цэнэглэх хэрэгслээр хэмжинэ.",
      checks: [num("n2", "Азотын урьдчилсан даралт", "бар", 60, [55, 65], [40, 70], "Цэнэглэх хэрэгсэл", { d: 0, fixN: "Азот нэмэх" })] },
    { k: "hoses", crit: true, n: "Насос–хуваарилагчийн хоолойн багц", ru: "рукава высокого давления", dep: ["valve", "drillv", "pump1", "pump2", "pump3"], dir: [0, 0.5, 1.4],
      info: "Насоснуудаас нугасаар дамжин хуваарилагч хүртэлх өндөр даралтын уян хоолойнууд, хамгаалах бүрээс, хавчаартай. Үрэгдэл, хагарал, наслалтыг шалгана.",
      checks: [go("wear", "Үрэгдэл, хагарал, наслалт", "Нүдэн үзлэг", { fix: true, fixN: "Хоолой солих" })] },
  ];
}
function partsD() {
  return [
    { k: "ebase", fixed: true, n: "Цахилгааны суурь ба газардуулга", ru: "электрооборудование: основание, заземление",
      info: "Рамд бэхэлсэн кабелийн суваг, тавиур, газардуулгын шина: бүх металл их бие нэг газардуулгад холбогдоно.",
      checks: [num("rg", "Газардуулгын эсэргүүцэл (их бие – шина)", "Ом", 0.05, [0, 0.1], [0, 0.5], "Микроомметр", { on: "build", d: 2, fixN: "Холболтыг цэвэрлэж чангалах" })] },
    { k: "hvloto", op: true, n: "Тэжээлийн кабелийг салгаж, LOTO түгжих", nb: "LOTO-г авч, тэжээл өгөх",
      info: "Уурхайн хуваарилах самбарын таслуурыг таслаж, өөрийн цоож, шошгыг (LOTO) зүүнэ. Кабелийн залгуурыг салгаж, түлхүүрийг өөртөө хадгална.",
      dep: ["vtest"], tool: "Цоож, шошго, LOTO хайрцаг" },
    { k: "vtest", op: true, n: "Хүчдэл байхгүйг шалгаж, газардуулах", nb: "Тусгаарлагчийн эсэргүүцлийг хэмжих",
      info: "Тохирох ангиллын тестерээр бүх фазад хүчдэл байхгүйг шалгаж, конденсаторын үлдэгдэл цэнэгийг газардуулна. Угсарсны дараа тусгаарлагчийг хэмжинэ.",
      dep: ["plug", "cab", "gnd"], tool: { s: "Хүчдэл заагч (1000 В ангилал), газардуулгын утас", b: "Мегомметр 1000 В" },
      checks: [num("ins", "Кабелийн тусгаарлагчийн эсэргүүцэл", "МОм", 500, [10, null], [2, null], "Мегомметр 1000 В", { on: "build", d: 0, fixN: "Кабель хатааж засварлах" })] },
    { k: "batiso", op: true, n: "Аккумуляторын гол таслуурыг таслах", nb: "Гол таслуурыг залгаж, 24 В хэлхээг шалгах",
      info: "Хасах клеммыг салгахаас өмнө гол таслуурыг таслаж, түлхүүрийг авна. ECU, мэдрэгч, гэрлийн холбогчийг зөвхөн тэжээлгүй үед сална.",
      dep: ["ecu", "light_f", "light_r", "cam", "harn"], tool: "Гол таслуурын түлхүүр" },
    { k: "reel", n: "Кабелийн хүрд (ороогч, цагираган коллектор)", ru: "кабельный барабан с токосъёмником", dir: [-1.0, 0.4, 0], tool: "Кран, дүүжлүүр",
      info: "≈100 м (сургалтын) тэжээлийн кабелийг ороож, машин явахад суллаж, хураана. Ороогч гидромотор, цагираган коллектор, кабелийн чиглүүлэгчтэй.",
      checks: [go("slip", "Цагираган коллекторын шүргэгч, цэвэр", "Нүдэн үзлэг", { fix: true, fixN: "Шүргэгч солих" })] },
    { k: "hvcab", crit: true, n: "Тэжээлийн кабель (1000 В)", ru: "гибкий питающий кабель", dep: ["reel"], dir: [-0.4, 0, 0.9],
      info: "Резин бүрээстэй, газардуулгын судал ба хамгаалах тортой уурхайн уян кабель. Бүрээсний гэмтэл, хугарал, тусгаарлагчийг шалгана.",
      checks: [go("jacket", "Бүрээсний гэмтэл, хугарал", "Нүдэн үзлэг", { fix: true, fixN: "Халуун вулканжуулж засах" })] },
    { k: "plug", n: "Кабелийн залгуур ба оролтын хайрцаг", ru: "вводная коробка и разъём", dep: ["hvcab"], dir: [0, 0.2, 0.8],
      info: "Тэжээлийн кабель машины хэлхээнд орох цэг: залгуур, газардуулгын хяналтын туйл, түгжээтэй таг.",
      checks: [go("pin", "Туйлын түлэгдэлт, түгжээ", "Нүдэн үзлэг", { fix: true, fixN: "Туйл цэвэрлэх" })] },
    { k: "cab", crit: true, n: "Цахилгааны гол шүүгээ", ru: "главный электрошкаф", dir: [0, 0.3, -1.2], tool: "Кран, тусгаарлагдсан багаж",
      info: "Гол таслуур, контактор, хэт ачааллын хамгаалалт, трансформатор (1000/400/24 В) бүхий битүү шүүгээ. Холболтын чангалга, халалтыг шалгана.",
      checks: [num("ir", "Холболтын халалт (орчноос дээш)", "°C", 8, [0, 15], [0, 35], "Дулааны камер", { on: "build", d: 0, fixN: "Холболтыг чангалах" })] },
    { k: "vfd", of: "cab", n: "Моторын зөөлөн асаагуур", ru: "устройство плавного пуска", dir: [0.5, 0.2, -0.3],
      info: "Моторыг хүчдэлийг аажмаар өсгөж асааж, сүлжээний гүйдлийн огцом өсөлтийг багасгана. Сэнс, шүүлтүүр, алдааны бүртгэлийг шалгана.",
      checks: [go("err", "Алдааны бүртгэл, сэнс", "Оношлогооны дэлгэц", { fix: true, fixN: "Сэнс, шүүлтүүр солих" })] },
    { k: "gnd", crit: true, n: "Газардуулга, тусгаарлагчийн хяналтын реле", ru: "реле контроля изоляции", dep: ["cab"], dir: [-0.4, 0.3, -0.7],
      info: "Газардуулгын судлын бүрэн бүтэн байдал ба тусгаарлагчийн эсэргүүцлийг байнга хянаж, гэмтэл илэрвэл тэжээлийг таслана.",
      checks: [go("test", "Туршилтын товчоор таслалт", "Туршилтын товч", { on: "build", fix: true, fixN: "Реле солих" })] },
    { k: "bat", n: "Аккумулятор 24 В (2 × 12 В)", ru: "аккумуляторные батареи", dir: [0, 0.2, -0.9],
      info: "Дизелийг асаах, удирдлагын хэлхээг тэжээх хоёр батарей. Хүчдэл, клеммын исэлдэлт, бэхэлгээг шалгана.",
      checks: [num("u", "Тайван үеийн хүчдэл (2 батарей)", "В", 25.4, [24.8, null], [23.6, null], "Мультиметр", { d: 1, fixN: "Цэнэглэх" })] },
    { k: "msw", n: "Аккумуляторын гол таслуур", ru: "выключатель массы", dep: ["bat"], dir: [0.2, 0.2, -0.8],
      info: "24 В хэлхээг батарейгаас бүрэн тасалдаг түлхүүртэй таслуур; LOTO цоож зүүх нүхтэй.",
      checks: [num("rc", "Шүргэлтийн эсэргүүцэл", "мОм", 0.5, [0, 1.0], [0, 3.0], "Микроомметр", { d: 1, fixN: "Шүргэгч цэвэрлэх" })] },
    { k: "alt", n: "Альтернатор (28 В)", ru: "генератор", dir: [0, 0.5, 0.7],
      info: "Хөдөлгүүрээс ремениар хөтлөгдөж батарейг цэнэглэнэ. Цэнэглэх хүчдэл, холхивчийн шуугианыг шалгана.",
      checks: [num("uc", "Цэнэглэх хүчдэл", "В", 28.2, [27.6, 28.8], [26.8, 29.4], "Мультиметр", { on: "build", d: 1, fixN: "Хүчдэлийн зохицуулагч солих" })] },
    { k: "harn", n: "Утасны багц (жгут)", ru: "жгут проводов", dep: ["msw", "cab", "alt"], dir: [0, -0.1, -1.4],
      info: "24 В тэжээл, CAN өгөгдлийн шугам, мэдрэгчийн утаснуудын багц; хамгаалах гофр хоолойд. Холбогчийн исэлдэлт, үрэгдэлтийг шалгана.",
      checks: [go("conn", "Холбогчийн исэлдэлт, үрэгдэл", "Нүдэн үзлэг", { fix: true, fixN: "Холбогч солих" })] },
    { k: "ecu", n: "Удирдлагын хянагч (ECU)", ru: "контроллер управления", dep: ["harn"], dir: [0, 0, 0.8],
      info: "Сум, өрөмдлөг, бэхэлгээний дарааллыг удирдах программчлагдах хянагч; CAN шугамаар пульт, мэдрэгчтэй холбогдоно. Алдааны кодыг уншина.",
      checks: [go("dtc", "Алдааны код (оношлогоо)", "Оношлогооны дэлгэц", { on: "build", fix: true, fixN: "Мэдрэгч солих" })] },
    { k: "light_f", n: "Ажлын гэрэл (урд, LED)", ru: "фары рабочего освещения", dep: ["harn"], dir: [0.5, 0.5, 0],
      info: "Мөргөцөг, дээвэр, сумыг гэрэлтүүлэх LED гэрлүүд; цохилтоос хамгаалах тортой.",
      checks: [go("lamp", "Гэрэл, шил, бэхэлгээ", "Нүдэн үзлэг", { fix: true, fixN: "Гэрэл солих" })] },
    { k: "light_r", n: "Хойд гэрэл ба анхааруулах дохио", ru: "задние фары и проблесковый маяк", dep: ["harn"], dir: [-0.5, 0.4, 0],
      info: "Ухрах гэрэл, улаан габарит, шар анивчих дохио ба ухрах дуут дохио.",
      checks: [go("lamp", "Гэрэл, дохионы ажиллагаа", "Туршилт", { fix: true, fixN: "Гэрэл солих" })] },
    { k: "cam", n: "Камер (урд, хойд)", ru: "камеры обзора", dep: ["harn"], dir: [0, 0.6, 0],
      info: "Урд, хойд камер операторт сохор бүсийг дэлгэцээр харуулна.",
      checks: [go("view", "Дүрс, линзний цэвэр", "Дэлгэц", { on: "build", fix: true, fixN: "Цэвэрлэж тохируулах" })] },
  ];
}
function partsE() {
  return [
    { k: "sbase", fixed: true, n: "Урд рам ба сумны суурь", ru: "передняя рама и основание стрелы",
      info: "Сумны эргэх суурь, өргөх цилиндрийн чих бэхлэгдсэн урд рамын хүчитгэсэн хэсэг.",
      checks: [ndt("crack", "Сумны суурь, чихний ан цав (НК)", "Соронзон нунтгийн НК")] },
    { k: "rest", op: true, n: "Сумыг тулгуурт буулгаж, гидравликийг блоклох", nb: "Тулгуурыг авч, сумыг ажиллуулж шалгах",
      info: "Сумыг доод байрлалд буулгаж, тулгуур тавиур дээр тавина; хөшүүргийг саармаг байрлалд түгжинэ. Өргөсөн сумны доор ажиллахыг хориглоно.",
      dep: ["lift", "swing", "rot", "bdepress"], tool: "Сумны тулгуур тавиур, хөшүүргийн түгжээ",
      checks: [go("func", "Сумны бүх хөдөлгөөн, хязгаарын мэдрэгч", "Туршилт", { on: "build", fix: true, fixN: "Хязгаарын мэдрэгч тохируулах" })] },
    { k: "bdepress", op: true, n: "Сум, толгойн цилиндрүүдийн даралтыг бууруулах", nb: "Даралтыг сэргээж, цилиндрийн гоожилтыг шалгах",
      info: "Сумыг тулгуурт буулгасны дараа станцыг унтрааж, хуваарилагчийн хөшүүргийг бүх байрлалд шилжүүлж өргөх, эргүүлэх, тэжээгчийн " +
        "цилиндрийн даралтыг сав руу гаргана.",
      dep: ["lift", "swing", "rot", "cradle", "dfeed", "bfeed", "mesh"], tool: "Даралт гаргах хавхлага, манометр",
      checks: [go("p0", "Манометр 0 бар заасан эсэх", "Манометр", { fix: true, fixN: "Дахин даралт гаргах" })] },
    { k: "empty", op: true, n: "Анкерын сэлгүүр, штангыг хоослох", nb: "Сэлгүүрийг анкераар цэнэглэх",
      info: "Сэлгүүрийн анкерууд ба өрмийн штангыг авч тавиур саванд хийнэ; хурц үзүүр, хүнд жинг анхаарна.", dep: ["mag", "rod"], tool: "Анкерын тавиур, бээлий" },
    { k: "boom", crit: true, n: "Телескоп сум", ru: "телескопическая стрела", dir: [0, 0.45, -1.3], tool: { s: "Кран, дүүжлүүр (2 цэг)", b: "Кран, чиглүүлэх олс" },
      info: "Хайрцган огтлолтой хоёр хэсэгтэй сум: сунаж, өргөгдөж, хажуу тийш эргэн толгойг хана, дээвэрт хүргэнэ. Гулсах хавтангийн завсар, гагнаасыг шалгана.",
      checks: [num("pad", "Телескопын гулсах хавтангийн завсар", "мм", 1.0, [0.5, 2.0], [0.5, 4.0], "Щуп", { d: 1, fixN: "Жийрэг нэмэх" })] },
    { k: "lift", crit: true, n: "Сум өргөх цилиндр", ru: "гидроцилиндр подъёма стрелы", dep: ["boom"], dir: [0, -0.1, 0.9],
      info: "Давхар үйлдэлтэй цилиндр сумыг өргөж буулгана; удирдлагатай буцаах хавхлага нь хоолой тасарсан ч сумыг барина.",
      checks: [go("hold", "Ачаа барих хавхлага, гоожилт", "Туршилт", { fix: true, fixN: "Хавхлага солих" })] },
    { k: "swing", n: "Сум эргүүлэх цилиндр", ru: "гидроцилиндр поворота стрелы", dep: ["boom"], dir: [0, 0.3, 0.9],
      info: "Сумыг хэвтээ хавтгайд зүүн, баруун тийш эргүүлнэ (≈±35°). Нүдний холхивч, штокийг шалгана.",
      checks: [num("eye", "Нүдний холхивчийн люфт", "мм", 0.2, [0, 0.6], [0, 1.2], "Индикатор", { d: 1, fixN: "Холхивч солих" })] },
    { k: "rot", n: "Толгойн эргүүлэгч (360°)", ru: "поворотное устройство головки", dep: ["boom"], dir: [0.4, 0.3, -0.8],
      info: "Сумны үзүүрт толгойг тэнхлэгээ тойрон эргүүлэх араат гидро-эргүүлэгч: дээвэр, хана руу анкер суулгах өнцгийг тохируулна.",
      checks: [num("bl", "Арааны люфт (үзүүрт)", "мм", 1.0, [0, 2.5], [0, 5], "Индикатор", { d: 1, fixN: "Тохируулах" })] },
    { k: "cradle", n: "Толгойн суурь ба тэжээгч сэлгэх механизм", ru: "люлька и механизм индексации", dep: ["rot"], dir: [0.6, 0, -1.0],
      info: "Өрөмдөх ба анкер суулгах тэжээгчийг нэг цооногийн тэнхлэгт ээлжлэн тааруулах механизм. Тэжээгчийн тэнхлэгийн давхцалыг шалгана.",
      checks: [num("ax", "Тэжээгчийн тэнхлэгийн зөрүү", "мм", 1, [0, 3], [0, 6], "Тааруулах шаблон", { on: "build", d: 0, fixN: "Тэнхлэг тааруулах" })] },
    { k: "dfeed", n: "Өрөмдөх тэжээгч", ru: "буровой податчик", dep: ["cradle"], dir: [1.0, 0, -0.9],
      info: "Хөнгөн цагаан профиль дээр перфораторыг гулсуулж урагшлуулах цилиндр-олсон тэжээгч; 2.4 м анкерын цооног өрөмдөнө (сургалтын утга).",
      checks: [num("slide", "Гулсуурын хавтангийн элэгдэл", "мм", 0.5, [0, 2.0], [0, 3.5], "Штангенциркуль", { d: 1, fixN: "Гулсуур солих" })] },
    { k: "drill", of: "dfeed", n: "Гидравлик перфоратор", ru: "гидравлический перфоратор", dir: [0.35, -0.2, -0.4], tool: "Кран, тусгай түлхүүр",
      info: "Цохилт ба эргэлтийг хослуулан хадыг бутлах өрмийн машин (≈15 кВт ангилал); аккумулятор ба угаах усны оролттой. Шанкын элэгдлийг шалгана.",
      checks: [num("shank", "Шанкын шлицний элэгдэл", "мм", 0.3, [0, 1.0], null, "Шаблон", { d: 1, repN: "Шанк солих" })] },
    { k: "rod", n: "Өрмийн штанга ба хошуу (Ø 35 мм)", ru: "буровая штанга и коронка", dep: ["dfeed"], dir: [1.1, 0.3, -1.3],
      info: "Перфораторын цохилтыг хадад дамжуулах штанга ба карбид товчтой хошуу; анкерын диаметрт тохирсон цооног өрөмдөнө. Хошууны элэгдлийг хэмжинэ.",
      checks: [num("bit", "Хошууны диаметр (элэгдэл)", "мм", 35, [33.5, 35.2], null, "Цагираг шаблон", { d: 1, repN: "Хошуу солих" })] },
    { k: "bfeed", n: "Анкер суулгах тэжээгч", ru: "податчик установки анкеров", dep: ["cradle"], dir: [1.0, 0, 0.9],
      info: "Анкерыг цооног руу түлхэж, эргүүлэн давирхайг холих, самрыг чангалах тэжээгч. Гулсуур, олсны суналтыг шалгана.",
      checks: [num("rope", "Тэжээгчийн олсны суналт", "%", 0.5, [0, 1.5], [0, 2.5], "Шугам", { d: 1, fixN: "Олсыг татах" })] },
    { k: "bmotor", of: "bfeed", n: "Анкер эргүүлэх мотор", ru: "вращатель анкера", dir: [0.35, -0.2, 0.4],
      info: "Анкерыг эргүүлж капсулын давирхайг хольж, дараа нь самрыг заасан моментоор чангална. Моментын тохиргоог шалгана.",
      checks: [num("tq", "Чангалах моментын тохиргоо", "Н·м", 300, [270, 330], [240, 360], "Момент хэмжигч", { on: "build", d: 0, fixN: "Даралтын хавхлага тохируулах" })] },
    { k: "mag", n: "Анкерын сэлгүүр (10 анкер)", ru: "кассета анкеров", dep: ["cradle"], dir: [0.7, 0, 1.4],
      info: "10 анкер багтаах эргэдэг сэлгүүр: анкерыг нэг нэгээр нь тэжээгчийн тэнхлэгт өгнө. Хавчаар, индексжүүлэлтийг шалгана.",
      checks: [go("idx", "Индексжүүлэлт, хавчаарын бэхэлгээ", "Туршилт", { fix: true, fixN: "Хавчаар солих" })] },
    { k: "resin", n: "Давирхайн капсул шахагч ба тарилгын хошуу", ru: "система подачи смоляных ампул", dep: ["bfeed"], dir: [1.2, 0.3, 0.6],
      info: "Давирхайн капсулыг шахсан агаараар, эсвэл цементийн зуурмагийг насосоор цооногт хүргэх хоолой ба хошуу. Бөглөрөл, хошууны элэгдлийг шалгана.",
      checks: [go("clog", "Хоолойн бөглөрөл, хошуу", "Нүдэн үзлэг", { fix: true, fixN: "Цэвэрлэх" })] },
    { k: "cent", n: "Төвлөрүүлэгч ба тулгуур хошуу", ru: "центраторы и упор (стингер)", dep: ["dfeed", "bfeed"], dir: [1.0, 0.6, 0],
      info: "Штанга ба анкерыг цооногийн аманд барих эрүү, толгойг дээвэрт тулж тогтворжуулах хошуу (stinger). Эрүүний элэгдлийг шалгана.",
      checks: [num("jaw", "Эрүүний элэгдэл", "мм", 1, [0, 3], null, "Штангенциркуль", { d: 0, repN: "Эрүү солих" })] },
    { k: "mesh", n: "Торон бэхэлгээний бариул", ru: "манипулятор сетки", dep: ["cradle"], dir: [-0.2, 1.0, 0],
      info: "Төмөр торыг өргөж дээвэрт дарж барих хоёр гартай бариул; анкерын хавтангаар тор хадан дээр бэхлэгдэнэ. Хавчаар, цилиндрийг шалгана.",
      checks: [go("grip", "Хавчаар, цилиндр, гоожилт", "Нүдэн үзлэг", { fix: true, fixN: "Хавчаар солих" })] },
  ];
}
function partsF() {
  return [
    { k: "fbase", fixed: true, n: "Операторын тавцан", ru: "площадка оператора",
      info: "Урд рамын хойд хэсэг дэх операторын тавцан: гулсахгүй шал, дээврийн доод тулгуур, суудлын суурь.",
      checks: [go("floor", "Шал, гулсалтаас хамгаалах гадаргуу", "Нүдэн үзлэг", { fix: true, fixN: "Засварлах" })] },
    { k: "canlock", op: true, n: "Дээврийг доод байрлалд буулгаж түгжих", nb: "Түгжээг авч, дээврийг ажлын өндөрт өргөх",
      info: "Дээврийг доод байрлалд буулгаж, механик түгжээ (шон) суулгана; дараа нь краны дүүжлүүр холбож цилиндрийг салгана.",
      dep: ["fops", "fcyl1", "fcyl2", "fdepress"], tool: "Түгжих шон, кран" },
    { k: "fdepress", op: true, n: "Дээврийн цилиндрийн гидравлик даралтыг бууруулах", nb: "Даралтыг сэргээж, дээвэр өргөлтийг шалгах",
      info: "Дээврийг түгжиж шон суулгасны дараа хуваарилагчаар өргөх цилиндрийн хоёр хөндийн даралтыг гаргана; даралттай үед цилиндрийн " +
        "нүдний тэнхлэгийг сугалахыг хориглоно.",
      dep: ["fops", "fcyl1", "fcyl2"], tool: "Даралт гаргах хавхлага, манометр" },
    { k: "floto", op: true, n: "Насос, компрессорын тэжээлийг таслаж LOTO түгжих", nb: "LOTO-г авч, насос, компрессорыг асааж шалгах",
      info: "Ус өргөх насос, компрессор, холигчийн моторын таслуурыг шүүгээнд таслан цоож, шошго зүүнэ; дараа нь ус, агаарын даралтыг " +
        "гаргана. Автоматаар асдаг компрессорт заавал.",
      dep: ["wair", "wpump", "comp", "cmix", "lube"], tool: "Цоож, шошго, хүчдэл заагч" },
    { k: "wair", op: true, n: "Ус, агаарын шугамын даралтыг гаргах", nb: "Ус, агаарын шугамыг дүүргэж, гоожилт шалгах",
      info: "Усны насос, компрессорыг зогсоож, савны хавхлагаар даралтыг гаргана; даралттай холбогчийг салгахыг хориглоно.",
      dep: ["wpump", "comp", "cmix"], tool: "Даралт гаргах хавхлага, манометр",
      checks: [go("leak", "Холбогчийн гоожилт", "Нүдэн үзлэг", { on: "build", fix: true, fixN: "Жийрэг солих" })] },
    { k: "fops", crit: true, n: "Хамгаалах дээвэр (FOPS)", ru: "защитная крыша (FOPS)", dep: ["fcyl1", "fcyl2"], dir: [0, 1.3, 0], tool: "Кран, дүүжлүүр",
      info: "Унах чулуунаас хамгаалах гэрчилгээтэй дээвэр (FOPS): бага малталтад намсгаж, ажлын үед өргөнө. Гагнаас, хэв гажилт, боолтыг шалгана.",
      fit: "Суурийн боолтыг ≈400 Н·м-ээр (сургалтын) чангална",
      checks: [ndt("weld", "Тулгуур, гагнаасны ан цав (НК)", "Соронзон нунтгийн НК"),
        num("def", "Дээврийн хэв гажилт", "мм", 0, [0, 5], null, "Шугам", { d: 0, repN: "Дээвэр солих (засахыг хориглоно)" })] },
    { k: "fcyl1", cls: "fcyl", n: "Дээвэр өргөх цилиндр (зүүн)", ru: "гидроцилиндр подъёма крыши", dir: [0, 0.3, -0.8],
      info: "Дээврийг ≈0.5 м (сургалтын) өргөж буулгах цилиндр; ачаа барих хавхлагатай.",
      checks: [go("leak", "Гоожилт, шток", "Нүдэн үзлэг", { fix: true, fixN: "Битүүмжлэгч солих" })] },
    { k: "fcyl2", cls: "fcyl", n: "Дээвэр өргөх цилиндр (баруун)", ru: "гидроцилиндр подъёма крыши", dir: [0, 0.3, 0.8],
      info: "Баруун талын өргөх цилиндр: зүүн талынхтай ижил, сольж болно.",
      checks: [go("leak", "Гоожилт, шток", "Нүдэн үзлэг", { fix: true, fixN: "Битүүмжлэгч солих" })] },
    { k: "seat", n: "Операторын суудал ба бүс", ru: "кресло оператора", dir: [0, 0.5, 1.2],
      info: "Түдгэлзүүртэй суудал, хамгаалах бүс, суудлын мэдрэгч: оператор суугаагүй үед хөдөлгөөнийг хориглоно.",
      checks: [go("belt", "Бүс, түгжээ, суудлын мэдрэгч", "Туршилт", { fix: true, fixN: "Бүс солих" })] },
    { k: "console", crit: true, n: "Удирдлагын пульт (джойстик, дэлгэц)", ru: "пульт управления", dir: [0.5, 0.6, 1.0],
      info: "Сум, өрөмдлөг, бэхэлгээний джойстик, дэлгэц, яаралтай зогсоох товч. Яаралтай зогсоох товчийг заавал туршина.",
      checks: [go("estop", "Яаралтай зогсоох товчны ажиллагаа", "Туршилт", { on: "build", fix: true, fixN: "Товч, хэлхээг засах" })] },
    { k: "wpump", n: "Ус өргөх насос (өрөмдлөгийн угаалга)", ru: "насос повышения давления воды", dir: [0, -0.1, 1.2],
      info: "Уурхайн усны шугамын даралтыг ≈15 бар (сургалтын) хүртэл өсгөж, штангаар цооногийн шламыг угаана. Битүүмжлэл, шүүрийг шалгана.",
      checks: [num("p", "Гаралтын даралт", "бар", 16, [12, 20], [8, 22], "Манометр", { on: "build", d: 0, fixN: "Битүүмжлэл солих" })] },
    { k: "comp", n: "Компрессор", ru: "компрессор", dir: [0, -0.1, -1.2],
      info: "Капсул шахах, тосолгоо, тоос үлээх агаарыг өгнө (≈1 м³/мин ангилал). Тосны түвшин, савны аюулгүйн хавхлагыг шалгана.",
      checks: [go("sv", "Аюулгүйн хавхлага, тосны түвшин", "Туршилт", { fix: true, fixN: "Хавхлага солих" })] },
    { k: "cmix", n: "Цементийн зуурмагийн холигч ба насос", ru: "смеситель и насос цементного раствора", dir: [0, 0.9, 0],
      info: "Цементэн анкерт зуурмагийг хольж, шнек насосоор цооногт тарина. Хатсан зуурмагийг ээлж бүрийн дараа угааж цэвэрлэнэ.",
      checks: [go("clean", "Холигч, насосны цэвэр (хатсан зуурмаг)", "Нүдэн үзлэг", { fix: true, fixN: "Угааж цэвэрлэх" })] },
    { k: "lube", n: "Перфораторын тосолгооны төхөөрөмж", ru: "лубрикатор перфоратора", dir: [0.4, -0.1, -1.0],
      info: "Шахсан агаартай хамт перфораторын шанк, холхивчид тос дуслаар өгнө. Тосны зарцуулалтыг шалгана.",
      checks: [num("rate", "Тосны зарцуулалт", "г/ц", 180, [150, 250], [100, 300], "Хэмжих сав", { on: "build", d: 0, fixN: "Тохируулах" })] },
    { k: "fire", crit: true, n: "Гал унтраах систем (автомат)", ru: "автоматическая система пожаротушения", dir: [0, 0.5, 0.7],
      info: "Хөдөлгүүр, гидравлик станцын хэсэгт хоолойгоор хүргэсэн хуурай нунтгийн автомат систем; гар болон мэдрэгчээр ажиллана.",
      checks: [num("p", "Хөтлөгч хийн савны даралт", "бар", 120, [110, 130], null, "Манометр", { d: 0, repN: "Сав цэнэглүүлэх" })] },
    { k: "ladder", n: "Шат ба бариул", ru: "лестница и поручни", dir: [0, 0, 0.8],
      info: "Гурван цэгийн шүргэлтээр гарах шат, гулсдаггүй гишгүүр, бариул.",
      checks: [go("step", "Гишгүүр, бариулын бэхэлгээ", "Нүдэн үзлэг", { fix: true, fixN: "Гагнаж засах" })] },
  ];
}

/* ======================= ажлын байр: харагдац, шошго ======================= */
const wi = { wi: true };
const DEF = [
  { k: "A", n: "Тээвэрлэгч, тулгуур", dir: [0.72, 0.42, 1], area: { x: [-5.5, 6.5], z: [2.4, 8] }, parts: partsA,
    views: [{ k: "all", n: "Машин", c: [0.4, 2.1, 0], h: [6.3, 2.1, 1.3], dir: [0.72, 0.4, 1] }, { k: "art", n: "Нугас, жолоо", c: [0, 0.8, 0], h: [1.1, 0.5, 0.8], dir: [0.3, 0.85, 0.9] },
      { k: "axle", n: "Урд гүүр, дугуй", c: [AXF, 0.62, 0.5], h: [0.9, 0.65, 0.7], dir: [0.35, 0.25, 1] }, { k: "stab", n: "Тулгуур", c: [4.3, 0.7, 0], h: [0.6, 0.7, 1.25], dir: [1, 0.4, 0.6] },
      { k: "ex", n: "Задаргаа", c: [0.4, 1.7, 0.3], h: [6.3, 2.0, 2.4], dir: [0.7, 0.55, 1] }],
    lbl: [["Урд рам", "frame", [3.4, 1.12, 0.56]], ["Хойд рам", "frame", [-1.6, 1.15, 0.6]], ["Нугасны тэнхлэг", "pin_u", [0, 1.17, 0]], ["Жолооны цилиндр", "steer2", [0.1, 0.97, 0.47]],
      ["Урд гүүр", "axle_f", [AXF, R0, 0.3], [0, -0.45, 0.3]], ["Хойд гүүр", "axle_r", [AXR, R0, 0.3], [0, -0.45, 0.3]], ["Дугуй", "wheel2", [AXF, 1.24, 1.0]],
      ["Тулгуур", "stab2", [4.3, 1.2, 1.0]], ["Зогсоолын тоормос", "park", [1.6, 0.66, 0.12], [0, -0.4, 0.4], 1]] },
  { k: "B", n: "Хөдөлгүүр, дамжуулга", dir: [-0.5, 0.7, 1], area: { x: [-5.5, 3.5], z: [2.4, 7.5] }, parts: partsB,
    views: [{ k: "bay", n: "Хөдөлгүүрийн тасалгаа", c: [-3.3, 1.35, 0], h: [1.7, 0.85, 1.0], dir: [-0.5, 0.7, 1] }, { k: "drive", n: "Дамжуулга", c: [-0.6, 0.8, 0], h: [2.8, 0.4, 0.6], dir: [0.15, 0.4, 1] },
      { k: "cool", n: "Хөргөлт", c: [-4.35, 1.3, 0], h: [0.35, 0.6, 0.7], dir: [-1, 0.35, 0.6] }, { k: "ex", n: "Задаргаа", c: [-2.6, 1.6, 0.2], h: [2.8, 1.3, 2.2], dir: [-0.4, 0.8, 1] }],
    lbl: [["Хөдөлгүүрийн бүрээс", "hood", [-3.6, 1.95, 0.6]], ["Дизель хөдөлгүүр", "eng", [-3.6, 1.53, 0.15], null, 1], ["Турбо-цэнэглэгч", "turbo", [-3.34, 1.62, -0.34], null, 1],
      ["Агаар шүүгч", "air", [-3.85, 1.8, 0.4], null, 1], ["Радиатор", "rad", [-4.48, 1.78, 0.4], [-0.3, 0.35, 0]], ["Сэнс", "fan", [-4.3, 1.5, 0], null, 1],
      ["Яндангийн цэвэршүүлэгч", "dpf", [-3.85, 1.84, -0.4], null, 1], ["Түлшний сав", "ftank", [-1.6, 1.05, 0.98]], ["Гидротрансформатор", "conv", [-1.9, 1.15, 0.1], null, 1],
      ["Хурдны хайрцаг", "gbox", [-1.4, 0.6, 0.28], [0, -0.4, 0.4]], ["Кардан гол", "shaft_f", [1.0, 0.72, 0.05], [0, -0.4, 0.4]]] },
  { k: "C", n: "Гидравлик станц", dir: [0.4, 0.8, 1], area: { x: [-4.5, 5.0], z: [2.3, 7.5] }, parts: partsC,
    views: [{ k: "pack", n: "Мотор-насосны станц", c: [-1.5, 1.5, 0], h: [1.2, 0.55, 0.75], dir: [0.4, 0.8, 1] }, { k: "valve", n: "Хуваарилагч", c: [3.6, 1.3, 0], h: [0.5, 0.35, 0.6], dir: [0.5, 0.8, 0.8] },
      { k: "ex", n: "Задаргаа", c: [0.5, 1.8, 0.2], h: [3.8, 1.4, 2.0], dir: [0.3, 0.8, 1] }],
    lbl: [["Цахилгаан мотор", "emot", [-2.05, 1.62, 0.36]], ["Насос", "pump1", [-1.2, 1.64, 0.48]], ["Тосны сав", "tank", [-1.75, 1.88, -0.4]], ["Шүүлтүүр", "filt", [-1.35, 2.1, -0.4], [0.2, 0.3, 0]],
      ["Тос хөргөгч", "cooler", [-0.82, 1.84, -0.38]], ["Хуваарилагч", "valve", [3.72, 1.34, 0.3]], ["Өрмийн блок", "drillv", [3.72, 1.34, -0.3]], ["Азотын аккумулятор", "accu", [3.35, 1.55, -0.42]],
      ["Хоолойн багц", "hoses", [2.0, 1.03, 0.32], [0, -0.4, 0.4]]] },
  { k: "D", n: "Цахилгаан систем", dir: [0.35, 0.55, -1], area: { x: [-5.5, 4.5], z: [-2.4, -7.5] }, parts: partsD,
    views: [{ k: "elec", n: "Цахилгаан систем", c: [-1.6, 1.4, 0], h: [4.4, 1.0, 1.2], dir: [0.35, 0.55, -1] }, { k: "reel", n: "Кабелийн хүрд", c: [-4.9, 1.4, 0.3], h: [0.9, 0.75, 0.7], dir: [-1, 0.4, 0.6] },
      { k: "cab", n: "Цахилгааны шүүгээ", c: [1.15, 1.75, -0.84], h: [0.75, 0.6, 0.35], dir: [0.2, 0.3, -1] }, { k: "ex", n: "Задаргаа", c: [-1.2, 1.6, -0.4], h: [4.8, 1.3, 2.2], dir: [0.3, 0.6, -1] }],
    lbl: [["Кабелийн хүрд", "reel", [RL.x, RL.y + RL.r, 0]], ["Тэжээлийн кабель", "hvcab", [-6.4, 0.06, 0.1]], ["Залгуур", "plug", [-4.0, 1.17, 0.79]],
      ["Цахилгааны шүүгээ", "cab", [1.1, 2.27, -0.84]], ["Зөөлөн асаагуур", "vfd", [1.75, 1.95, -0.84], [0.3, 0.3, -0.2]], ["Аккумулятор", "bat", [-1.6, 0.82, -0.82]],
      ["Гол таслуур", "msw", [-1.12, 1.0, -0.76], [0.2, 0.35, -0.3]], ["Альтернатор", "alt", [-3.98, 1.22, 0.33], null, 1], ["ECU", "ecu", [1.05, 1.05, 0.8], null, 1], ["Ажлын гэрэл", "light_f", [1.82, 2.78, -0.15]],
      ["Камер", "cam", [1.84, 3.0, 0.4]]] },
  { k: "E", n: "Сум, бэхэлгээний толгой", dir: [0.8, 0.3, 1], area: { x: [0.5, 9.0], z: [2.4, 7.5] }, parts: partsE,
    views: [{ k: "boom", n: "Сум ба толгой", c: [5.5, 3.0, 0], h: [1.5, 1.9, 0.9], dir: [0.8, 0.3, 1] }, { k: "rig", n: "Бэхэлгээний толгой", c: [6.55, 3.2, 0.15], h: [0.5, 1.8, 0.6], dir: [0.9, 0.2, 0.9] },
      { k: "top", n: "Дээд хэсэг, тор", c: [6.45, 4.6, 0], h: [0.7, 0.4, 1.0], dir: [0.6, 0.5, 1] }, { k: "ex", n: "Задаргаа", c: [6.0, 3.0, 0.3], h: [2.2, 2.1, 2.2], dir: [0.7, 0.35, 1] }],
    lbl: [["Сум", "boom", [5.0, 2.12, 0.15]], ["Өргөх цилиндр", "lift", [5.0, 1.65, 0], [0, -0.4, 0.4]], ["Толгойн эргүүлэгч", "rot", [6.33, 3.25, 0.14]],
      ["Өрөмдөх тэжээгч", "dfeed", [FX, 3.9, DZ - 0.05], [0.3, 0, -0.3]], ["Перфоратор", "drill", [FX + 0.1, 1.95, DZ - 0.1], [0.3, -0.2, -0.3]], ["Анкер тэжээгч", "bfeed", [FX, 3.6, BZ + 0.05]],
      ["Анкерын сэлгүүр", "mag", [FX + 0.02, 3.0, MZ + 0.15], [0.3, 0, 0.3]], ["Төвлөрүүлэгч", "cent", [FX + 0.1, 4.62, BZ + 0.1], [0.3, 0.1, 0.3]],
      ["Торон бариул", "mesh", [6.32, 4.75, 0.8]], ["Капсул шахагч", "resin", [FX - 0.02, 4.42, DZ + 0.2], [-0.3, 0.1, 0], 1]] },
  { k: "F", n: "Хамгаалах дээвэр, туслах систем", dir: [0.3, 0.45, 1], area: { x: [-2.5, 6.0], z: [2.4, 7.5] }, parts: partsF,
    views: [{ k: "op", n: "Операторын байр", c: [1.1, 2.0, 0.4], h: [0.9, 0.95, 0.9], dir: [0.3, 0.4, 1] }, { k: "aux", n: "Туслах систем", c: [3.2, 1.2, 0], h: [1.1, 0.7, 0.7], dir: [0.6, 0.45, 1] },
      { k: "ex", n: "Задаргаа", c: [1.5, 2.0, 0.4], h: [2.8, 1.6, 2.0], dir: [0.4, 0.5, 1] }],
    lbl: [["Хамгаалах дээвэр (FOPS)", "fops", [1.1, 2.94, 1.1]], ["Операторын суудал", "seat", [1.0, 1.65, 0.62]], ["Удирдлагын пульт", "console", [1.6, 2.12, 0.4]],
      ["Ус өргөх насос", "wpump", [3.4, 0.78, 0.42], [0, -0.4, 0.4]], ["Компрессор", "comp", [3.3, 0.78, -0.42], [0, -0.4, -0.3]], ["Цементийн холигч", "cmix", [2.45, 1.85, -0.25]],
      ["Гал унтраах сав", "fire", [-0.62, 1.86, 0.42]], ["Шат", "ladder", [1.05, 0.95, 1.28]], ["Тосолгоо", "lube", [3.88, 1.05, -0.4], null, 1]] },
];

/* ======================= лаборатори ======================= */
function lab(X) {
  const SG = window.SGPro, KA = window.SGProAsm;
  if (!SG || !SG.view || !KA) throw new Error("3D үзүүлэгч ачаалагдсангүй");
  const TITLE = "Хадны бэхэлгээний машин (rock bolter): бүтэц, задаргаа";
  const V = SG.view(X, { title: TITLE, bg: ["#8b8478", "#2b2824"], pattern: SG.pattern && SG.pattern.blueprint });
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
      for (const x of [1.1, 3.75, -1.5, -3.75]) for (const s of [-1, 1]) {
        const o = prop("stand", (b) => { b.add(MT.prop, K.rbox(0.36, 0.04, 0.36, 0.01).translate(0, 0.02, 0)); b.add(MT.prop, K.rbox(0.1, 0.72, 0.1, 0.01).translate(0, 0.38, 0));
          b.add(MT.dark, K.rbox(0.24, 0.05, 0.14, 0.01).translate(0, 0.755, 0)); });
        o.position.set(x, 0, s * 0.48); st.push(fin(g, o));
      }
      return (t) => { for (const o of st) { vis(o, t); o.scale.set(1, Math.max(0.01, t), 1); } };
    },
    drain: (g) => tray(g, [-3.6, 0, 0], [0, 0, 1.6]),
    hdrain: (g) => tray(g, [-1.75, 0, -0.95], [0, 0, -1.4]),
    fuel(g) {
      const h = fin(g, prop("lever", (b) => { b.add(MT.red, K.box(0.16, 0.02, 0.02).translate(0.08, 0, 0)); b.add(MT.dark, K.cylZ(0.02, 0.04, 10)); }));
      h.position.set(-1.95, 0.62, 0.99); const tg = tag(g, [-1.86, 0.72, 1.0]);
      return (t) => { vis(h, t); h.rotation.z = -t * Math.PI / 2; tg(t); };
    },
    depress: (g) => gauge(g, [3.72, 1.58, 0.06]),
    wair: (g) => gauge(g, [3.35, 1.2, 0.5]),
    sdepress: (g) => gauge(g, [-0.35, 1.3, 0.72]),
    bdepress: (g) => gauge(g, [4.0, 1.75, 0.55]),
    fdepress: (g) => gauge(g, [0.45, 1.5, 1.2]),
    bliso: (g) => tag(g, [-1.12, 0.98, -0.88]),
    eloto: (g) => tag(g, [-2.0, 1.66, 0.48]),
    floto: (g) => tag(g, [3.3, 0.95, -0.13]),
    hvloto: (g) => tag(g, [-4.0, 1.12, 0.92]),
    batiso: (g) => tag(g, [-1.12, 0.98, -0.88]),
    vtest(g) {
      const o = fin(g, prop("tester", (b) => {
        b.add(MT.tag, K.rbox(0.09, 0.16, 0.04, 0.01)); b.add(MT.lens, K.box(0.06, 0.05, 0.005).translate(0, 0.04, 0.022));
        b.add(MT.red, K.tube([[0.03, -0.08, 0], [0.06, -0.2, 0.03], [0.02, -0.3, 0.08]], 0.005, 10, 5)); b.add(MT.black, K.tube([[-0.03, -0.08, 0], [-0.06, -0.2, 0.03], [-0.02, -0.3, 0.08]], 0.005, 10, 5));
      }));
      return (t) => { vis(o, t); o.position.set(1.0, 1.45, -1.12 - (1 - t) * 0.4); };
    },
    rest(g) {
      const o = fin(g, prop("trestle", (b) => {
        for (const x of [-0.25, 0.25]) for (const s of [-1, 1]) b.add(MT.prop, K.rodG([x, 0, s * 0.45], [0, 1.94, s * 0.08], 0.03, 0.03, 10));
        b.add(MT.dark, K.rbox(0.26, 0.06, 0.34, 0.01).translate(0, 1.97, 0)); for (const s of [-1, 1]) b.add(MT.prop, K.rbox(0.62, 0.04, 0.06, 0.01).translate(0, 0.02, s * 0.45));
      }));
      o.position.set(5.25, 0, 0);
      return (t) => { vis(o, t); o.scale.set(1, Math.max(0.01, t), 1); };
    },
    empty(g) {
      const o = fin(g, prop("basket", (b) => {
        b.add(MT.prop, K.rbox(2.6, 0.06, 0.45, 0.01).translate(0, 0.03, 0)); for (const s of [-1, 1]) b.add(MT.prop, K.rbox(2.6, 0.2, 0.03, 0.005).translate(0, 0.13, s * 0.21));
        for (let i = 0; i < 10; i++) b.add(MT.steel, K.cylX(0.011, 2.4, 8).translate(0, 0.08 + (i % 2) * 0.022, -0.16 + i * 0.035));
        b.add(MT.steel, K.cylX(0.017, 2.3, 8).translate(0, 0.12, 0.18));
      }));
      return (t) => { vis(o, t); o.position.set(6.2, 0, 1.6 + (1 - t) * 0.8); };
    },
    canlock(g) {
      const ps = [CP.z0, CP.z1].map((z) => {
        const o = fin(g, prop("pin", (b) => {
          b.add(MT.red, K.cylX(0.018, 0.22, 10)); b.add(MT.red, K.torus(0.03, 0.006, 6, 12).rotateY(Math.PI / 2).translate(0.12, 0, 0));
        }));
        o.userData.z = z; return o;
      });
      return (t) => { for (const o of ps) { vis(o, t); o.position.set(CP.x0 - 0.1 - (1 - t) * 0.25, 1.96, o.userData.z); } };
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
    for (const k of mine) P[k] = part(k, (b) => { if (PC[k]) PC[k](b); else console.error("ubt: дүүргэгч алга — " + k); });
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

  /* ---- урсгалын анимаци (байрлал л солигдоно) ---- */
  const flowG = new T.Group(); flowG.name = "flow"; flowG.visible = false; V.root.add(flowG);
  const fGeo = new T.SphereGeometry(0.045, 10, 8), _m = new T.Matrix4();
  const FL = FLOWS.map((F) => {
    const pts = F.pts.map((p) => new T.Vector3(p[0], p[1], p[2])), seg = [];
    let len = 0; for (let i = 1; i < pts.length; i++) { const l = pts[i].distanceTo(pts[i - 1]); seg.push(l); len += l; }
    const n = Math.max(6, Math.round(len / 0.3)), mt = new T.MeshBasicMaterial({ color: F.c, transparent: true, opacity: 0.95, depthTest: false, depthWrite: false });
    mt.userData.own = true;
    const im = V.inst(fGeo, mt, new Array(n).fill(0).map(() => ({ pos: [0, -50, 0] })));
    im.frustumCulled = false; im.renderOrder = 6; im.userData.noPick = true; im.userData.noBounds = true; im.userData.noShadow = true; flowG.add(im);
    return { im, pts, seg, len, n };
  });
  const _p = new T.Vector3();
  function flowAt(F, s) {
    s = ((s % F.len) + F.len) % F.len;
    for (let i = 0; i < F.seg.length; i++) { if (s <= F.seg[i] || i === F.seg.length - 1) return _p.copy(F.pts[i]).lerp(F.pts[i + 1], F.seg[i] > 0 ? Math.min(1, s / F.seg[i]) : 0); s -= F.seg[i]; }
    return _p.copy(F.pts[0]);
  }
  let ph = 0;
  function stepFlow(dt) {
    ph += dt * 0.9;
    for (const F of FL) { for (let i = 0; i < F.n; i++) { const p = flowAt(F, (i * F.len) / F.n + ph); F.im.setMatrixAt(i, _m.makeTranslation(p.x, p.y, p.z)); } F.im.instanceMatrix.needsUpdate = true; }
  }

  /* ---- малталт ба анкерын тор ---- */
  let tunG = null, boltIM = null, lblA = null, lblB = null, anA = null, anB = null;
  const NB = 420;
  function arcPts() { // хагас дугуй дээвэртэй профиль (z, y): баруун хана → дээвэр → зүүн хана
    const o = [[TUN.r, 0], [TUN.r, TUN.hw]];
    for (let i = 1; i < 32; i++) { const a = (Math.PI * i) / 32; o.push([TUN.r * Math.cos(a), TUN.hw + TUN.r * Math.sin(a)]); }
    o.push([-TUN.r, TUN.hw], [-TUN.r, 0]); return o;
  }
  function buildTun() {
    if (tunG) return;
    tunG = new T.Group(); tunG.name = "tunnel"; tunG.visible = false; V.root.add(tunG);
    const rock = new T.Mesh(K.ribbon(arcPts(), TUN.x0, TUN.x1), MT.rock); tunG.add(rock);
    const face = new T.Mesh(new T.ShapeGeometry(K.shape(arcPts().map((p) => [p[0], p[1]]))).rotateY(-Math.PI / 2).translate(TUN.x1, 0, 0), MT.rock); tunG.add(face);
    const plate = new T.PlaneGeometry(0.16, 0.16).rotateX(-Math.PI / 2), wash = new T.CircleGeometry(0.035, 10).rotateX(-Math.PI / 2).translate(0, 0.012, 0);
    const bg = V.merge([plate, wash]); plate.dispose(); wash.dispose();
    boltIM = V.inst(bg, MT.steel, new Array(NB).fill(0).map(() => ({ pos: [0, -50, 0] }))); boltIM.frustumCulled = false; tunG.add(boltIM);
    tunG.traverse((m) => { m.userData.noPick = true; m.userData.noBounds = true; m.userData.noShadow = true; });
    anA = new T.Object3D(); anB = new T.Object3D(); tunG.add(anA, anB);
    lblA = label("a", anA, [0, 0, 0], { group: "tun", bg: "#7a5a06", prio: 4, off: [0, -0.35, 0] });
    lblB = label("b", anB, [0, 0, 0], { group: "tun", bg: "#7a5a06", prio: 4, off: [0, -0.35, 0] });
    updBolts();
  }
  // профилийн дагуух цэг ба дотогш нормаль: s — баруун ханын h0 өндрөөс эхэлсэн нумын урт
  function profAt(s, h0) {
    const wall = Math.max(0, TUN.hw - h0), arc = Math.PI * TUN.r;
    if (s < wall) return [TUN.r, h0 + s, -1, 0];
    s -= wall;
    if (s <= arc) { const a = s / TUN.r; return [TUN.r * Math.cos(a), TUN.hw + TUN.r * Math.sin(a), -Math.cos(a), -Math.sin(a)]; }
    s -= arc; return [-TUN.r, TUN.hw - s, 1, 0];
  }
  const _q = new T.Quaternion(), _n = new T.Vector3(), _up = new T.Vector3(0, 1, 0), _s1 = new T.Vector3(1, 1, 1), _pp = new T.Vector3();
  function updBolts() {
    if (!boltIM) return;
    const r = res(), h0 = Math.min(calc.h0, TUN.hw), off = (r.P - (r.nr - 1) * calc.a) / 2;
    let n = 0;
    for (let x = FX; x >= TUN.x0 + 0.4 && n < NB; x -= calc.b) for (let i = 0; i < r.nr && n < NB; i++) {
      const p = profAt(off + i * calc.a, h0); _n.set(0, p[3], p[2]); _q.setFromUnitVectors(_up, _n);
      boltIM.setMatrixAt(n++, _m.compose(_pp.set(x, p[1] + p[3] * 0.01, p[0] + p[2] * 0.01), _q, _s1));
    }
    boltIM.count = n; boltIM.instanceMatrix.needsUpdate = true;
    const mid = profAt(off + Math.floor((r.nr - 1) / 2) * calc.a + calc.a / 2, h0);
    if (anA) anA.position.set(FX - calc.b * 0.5 + 0.0, mid[1] - 0.15, mid[0]);
    if (anB) anB.position.set(FX - calc.b * 1.5, TUN.hw + 0.4, -TUN.r + 0.12);
    try { if (lblA) lblA.set(`a = ${nf(calc.a, 1)} м — эгнээн дэх алхам`); if (lblB) lblB.set(`b = ${nf(calc.b, 1)} м — эгнээ хоорондын зай`); } catch {}
  }

  /* ---- төлөв, харагдац ---- */
  let xr = false, sys = false, flow = false, tun = false, mesh = true, A = null, visKey = "";
  const calc = { a: 1.2, b: 1.2, h0: 1.5, Lr: 3.6, Lb: 2.4, vd: 1.8, Tn: 6 };
  const PR = { a: [0.8, 2.0], b: [0.8, 2.0], h0: [0.5, 2.4], Lr: [2.0, 5.0], Lb: [1.5, 3.5], vd: [0.8, 3.0], Tn: [3, 9] };
  const TPOS = 0.8, TINS = 1.6, TMESH = 0.35;
  const SYS = [["hyd", "#f97316"], ["ecab", "#facc15"], ["hv", "#eab308"], ["cool", "#3b82f6"], ["fuel", "#22c55e"]];
  const applySys = () => { for (const [k, c] of SYS) { const m = MT[k]; m.color.set(sys ? c : k === "hv" ? "#2a2d31" : "#1c1e21"); m.emissive.set(sys ? c : "#000000"); m.emissiveIntensity = sys ? 0.22 : 0; } };
  const applyXr = () => {
    if (MT.skin.transparent !== xr) { MT.skin.transparent = xr; MT.skin.opacity = xr ? 0.16 : 1; MT.skin.depthWrite = !xr; MT.skin.needsUpdate = true; }
    V.root.traverse((m) => { if (m.isMesh && m.material === MT.skin) m.userData.noPick = xr; });
  };
  const setGround = () => { try { V.ground({ size: [17, 9], y: 0 }); } catch {} };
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
    const { a, b, h0, Lr, Lb, vd, Tn } = calc, R = TUN.r, Hw = TUN.hw;
    const th = h0 <= Hw ? Math.PI / 2 : Math.acos(Math.min(1, (h0 - Hw) / R)), P = 2 * Math.max(0, Hw - h0) + 2 * R * th;
    const nr = Math.floor(P / a + 1e-9) + 1, nk = Math.ceil(Lr / b - 1e-9), N = nr * nk, tc = TPOS + (Lb + 0.05) / vd + TINS + (mesh ? TMESH : 0);
    const ns = Math.floor((Tn * 60) / tc), area = ns * a * b, m = ns / (nr / b);
    return { P, nr, nk, N, tc, ns, area, m, dens: nr / b, tr: (N * tc) / 60, rounds: ns / N };
  }
  function calcHtml() {
    const r = res(), { a, b, h0, Lr, Lb, vd, Tn } = calc;
    return `<b>Анкерын тор</b> (загварын малталт: өргөн ${nf(2 * TUN.r, 1)} м, ханын өндөр ${nf(TUN.hw, 1)} м, хагас дугуй дээвэр R = ${nf(TUN.r, 1)} м)<br>`
      + `Бэхлэх периметр (h₀ = ${nf(h0, 1)} м-ээс дээш): P = 2·(H<sub>х</sub> − h₀) + π·R = <b>${nf(r.P, 2)} м</b><br>`
      + `Эгнээн дэх анкер: n = ⌊P / a⌋ + 1 = ⌊${nf(r.P, 2)} / ${nf(a, 1)}⌋ + 1 = <b>${r.nr}</b>; нэг давалтын эгнээ ⌈L / b⌉ = ⌈${nf(Lr, 1)} / ${nf(b, 1)}⌉ = ${r.nk}<br>`
      + `Нэг давалтын анкер: N = ${r.nr} × ${r.nk} = <b>${r.N}</b>; 1 м малталтад ${nf(r.dens, 1)} анкер, нягт 1/(a·b) = ${nf(1 / (a * b), 2)} анкер/м²<br>`
      + `<b>Нэг анкерын мөчлөг</b>: t = t<sub>байр</sub> + (L<sub>а</sub> + 0.05)/v<sub>ө</sub> + t<sub>суулгах</sub>${mesh ? " + t<sub>тор</sub>" : ""} = ${nf(TPOS, 1)} + `
      + `${nf(Lb + 0.05, 2)}/${nf(vd, 1)} + ${nf(TINS, 1)}${mesh ? " + " + nf(TMESH, 2) : ""} = <b>${nf(r.tc, 2)} мин</b><br>`
      + `Нэг давалтыг бэхлэх хугацаа: N·t = ${nf(r.tr, 2)} ц<br>`
      + `<b>Ээлжийн бүтээмж</b> (${nf(Tn, 1)} ц цэвэр ажил): ⌊60·T / t⌋ = <b>${r.ns} анкер</b> ≈ ${nf(r.rounds, 2)} давалт; бэхэлсэн талбай ${r.ns}·a·b = <b>${nf(r.area, 0)} м²</b>, `
      + `малталт ${nf(r.m, 1)} м<br>Хэмжээ, хугацаа — сургалтын утга; бодит тор, анкерын төрлийг уурхайн бэхэлгээний паспортоор тогтооно.`;
  }

  A = KA.create(V, X, {
    scopes: SCOPES, seed: 11, title: TITLE, level: "Засвар үйлчилгээ — сургалтын загвар", defectRate: 0.25, minDefects: 2,
    intro: "«Задралын зэрэг»-ээр машиныг задалж, эд анги дээр дарж нэр, үүргийг уншаарай. «Задлах дасгал» — аюулгүй байдлын ажилбар, зөв дараалал ба хэмжилт, «Угсрах дасгал» — буцааж угсрах. Бүх норм — сургалтын утга.",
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
    goal: "Далд уурхайн хадны бэхэлгээний машины (rock bolter) хугалагдах тээвэрлэгч, хөдөлгүүр-дамжуулга, цахилгаан-гидравлик станц, цахилгаан систем, сум ба бэхэлгээний толгой, хамгаалах дээврийг " +
      "аюулгүй байдлын ажилбартай нь зөв дарааллаар задалж-угсран, засвар үйлчилгээний хэмжилтийг нормтой харьцуулж шийдвэр гаргах; анкерын тор, нэг анкерын мөчлөг, ээлжийн бүтээмжийг тооцох.",
    kit: ["Хадны бэхэлгээний машины (rock bolter) сургалтын 3D загвар", "LOTO иж бүрдэл: цоож, шошго, хүчдэл заагч", "Кран, дүүжлүүр, гидравлик домкрат, тулгуур стенд, сумны тулгуур",
      "Хэмжих хэрэгсэл: микрометр, штангенциркуль, индикатор, щуп, манометр", "Мегомметр, мультиметр, дулааны камер", "Тос, шингэн юүлэх тавиур сав"],
    theory: `<h4>Зориулалт</h4><p>Хадны бэхэлгээний машин нь далд уурхайн малталтын дээвэр, ханыг <b>анкер</b> (bolt)-аар бэхэлнэ: цооног өрөмдөж, давирхайн капсул эсвэл цементийн зуурмаг
хийж, анкерыг эргүүлэн суулгаж самрыг чангална; шаардлагатай бол <b>төмөр тор</b>-ыг анкерын хавтангаар хадан дээр дарж бэхэлнэ. Оператор хамгаалах дээвэр (FOPS) доор, бэхлэгдээгүй дээврээс зайдуу ажилладаг.</p>
<h4>Бүтэц</h4><p><b>Хугалагдах тээвэрлэгч</b>: урд, хойд рам нугасаар холбогдож жолооны хоёр цилиндрээр эргэнэ; хоёр хөтлөх гүүр, 4 дугуй, 4 гидравлик тулгуур. <b>Дизель хөдөлгүүр</b> зөвхөн шилжих үед ажиллаж,
гидротрансформатор → хурдны хайрцаг → кардан → гүүр → дугуй замаар чадал дамжуулна. Өрөмдлөг, бэхэлгээний үед уурхайн 1000 В сүлжээнээс <b>кабелийн хүрд</b>-ээр тэжээл авч, <b>цахилгаан мотор</b> насоснуудыг эргүүлнэ
(цахилгаан-гидравлик станц): цохилтын, эргүүлэх-тэжээх, сумны насос → хуваарилагч → сум, перфоратор.</p>
<h4>Бэхэлгээний толгой</h4><p>Толгойн суурь дээр <b>өрөмдөх тэжээгч</b> (перфоратор, штанга, хошуу), <b>анкер суулгах тэжээгч</b> (эргүүлэх мотор), <b>анкерын сэлгүүр</b> (10 анкер), капсул шахагч, төвлөрүүлэгч
ба тулгуур хошуу суурилна. Сэлгэх механизм нь хоёр тэжээгчийг ээлжлэн нэг цооногийн тэнхлэгт тааруулдаг тул толгой хөдлөхгүйгээр өрөмдөөд анкер суулгана.</p>
<h4>Аюулгүй байдлын ажилбар</h4><p>Засварын өмнө: дугуйд шаантаг, нугасны түгжээ; рамыг тулгуур стенд дээр тавих; тэжээлийн кабелийг салгаж <b>LOTO</b> (цоож, шошго), хүчдэл байхгүйг шалгах;
аккумуляторын гол таслуур; гидравлик даралт ба аккумуляторыг цэнэггүйжүүлэх; сумыг тулгуурт буулгах; ус, агаарын даралт гаргах. Угсарсны дараа эсрэг дарааллаар сэргээж, туршилт хийнэ.</p>
<h4>Тооцоо</h4><p>Бэхлэх периметр <b>P = 2·(H<sub>х</sub> − h₀) + π·R</b> (хагас дугуй дээвэр, h₀ — ханын анкерын доод өндөр). Эгнээн дэх анкер <b>n = ⌊P/a⌋ + 1</b>, нэг давалтын анкер
<b>N = n·⌈L/b⌉</b>. Нэг анкерын мөчлөг <b>t = t<sub>байр</sub> + (L<sub>а</sub> + 0.05)/v<sub>ө</sub> + t<sub>суулгах</sub> (+ t<sub>тор</sub>)</b>; ээлжийн бүтээмж <b>⌊60·T/t⌋</b> анкер,
бэхэлсэн талбай = анкерын тоо × a × b.</p>
<h4>Засвар үйлчилгээний хэмжилт</h4><p>Дугуйн хээ ба даралт, тоормосны диск, нугасны тэнхлэг, цилиндрийн люфт, тусгаарлагчийн эсэргүүцэл, аккумуляторын хүчдэл, азотын даралт, моментын тохиргоо,
хошууны диаметр зэргийг нормтой харьцуулж <b>Тэнцсэн / Засварлах / Солих</b> гэж шийднэ.</p>
<p><b>Хэмжээ, норм — сургалтын утга; үйлдвэрлэгчийн албан ёсны өгөгдөл, засварын гарын авлага биш.</b> Бодит засварт тухайн машины ашиглалт, засварын баримт бичиг, уурхайн журмыг мөрдөнө.</p>`,
    safety: "Машиныг тэгш, бэхэлсэн дээвэртэй хэсэгт зогсоож, зогсоолын тоормос, дугуйн шаантаг, нугасны түгжээг тавина. Тэжээлийн кабелийг салгаж LOTO түгжиж, хүчдэл байхгүйг тестерээр шалгана; " +
      "аккумуляторын гол таслуурыг таслана. Гидравлик даралт, аккумулятор, ус, агаарын даралтыг гаргасны дараа л холболтыг сална. Өргөсөн сум, рам, дээврийн доор зогсохгүй — тулгуур тавина. " +
      "Хөдөлгүүр, тос халуун; хамгаалах малгай, нүдний шил, бээлий, гутал заавал өмсөнө.",
    steps: ["«Ажлын байр»-аа сонгож «Задралын зэрэг»-ээр задлан, эд анги бүрийн нэр, үүргийг уншина; «Тунгалаг их бие», «Системийг өнгөөр ялгах», «Урсгалын анимаци»-ыг ашиглана",
      "«Задлах дасгал»: аюулгүй байдлын ажилбарыг (LOTO, даралт бууруулах, тулгуур, сумыг буулгах) эхэлж хийгээд зөв дарааллаар салгаж, хэмжилтийг нормтой харьцуулна",
      "«Угсрах дасгал»: эсрэг дарааллаар угсарч, угсралтын дараах хэмжилтийг (момент, даралт, тусгаарлагч г.м.) шийднэ",
      "«Малталт ба анкерын тор»-ыг асааж a, b, h₀-ыг өөрчилж анкерын байрлалыг харна",
      "«Анкерын тор, бүтээмжийг тооцох»: P, n, N, нэг анкерын мөчлөг, ээлжийн бүтээмжийг тооцно"],
    params: [...A.params(),
      { k: "xr", n: "Тунгалаг их бие (рам, бүрээс)", bool: true, v: false },
      { k: "sys", n: "Системийг өнгөөр ялгах", bool: true, v: false },
      { k: "flow", n: "Урсгалын анимаци (чадал, тог, тос)", bool: true, v: false },
      { k: "tun", n: "Малталт ба анкерын тор", bool: true, v: false },
      { k: "mesh", n: "Төмөр тортой бэхэлгээ", bool: true, v: true },
      { k: "a", n: "Анкерын алхам a (эгнээнд)", u: "м", min: 0.8, max: 2.0, step: 0.1, v: 1.2 },
      { k: "b", n: "Эгнээ хоорондын зай b", u: "м", min: 0.8, max: 2.0, step: 0.1, v: 1.2 },
      { k: "h0", n: "Ханын анкерын доод өндөр h₀", u: "м", min: 0.5, max: 2.4, step: 0.1, v: 1.5 },
      { k: "Lr", n: "Давалтын урт L", u: "м", min: 2.0, max: 5.0, step: 0.1, v: 3.6 },
      { k: "Lb", n: "Анкерын урт Lₐ", u: "м", min: 1.5, max: 3.5, step: 0.1, v: 2.4 },
      { k: "vd", n: "Өрөмдөх хурд vₒ", u: "м/мин", min: 0.8, max: 3.0, step: 0.1, v: 1.8 },
      { k: "Tn", n: "Ээлжийн цэвэр ажлын хугацаа T", u: "ц", min: 3, max: 9, step: 0.5, v: 6 }],
    actions: [...A.actions(), { k: "calc", n: "Анкерын тор, бүтээмжийг тооцох", icon: "check" }],
    chart: A.chart, cols: A.cols,
    reset() { A.reset(); X.result(null); visKey = ""; syncVis(); },
    onParam(k, v) {
      if (A.onParam(k, v)) { syncVis(); return; }
      if (k === "xr") { xr = !!v; visKey = ""; syncVis(); }
      else if (k === "sys") { sys = !!v; applySys(); if (sys) X.note("Өнгө: гидравлик — улбар шар, цахилгаан — шар, хөргөлт ба ус — цэнхэр, түлш — ногоон"); }
      else if (k === "flow") { flow = !!v; syncVis(); }
      else if (k === "tun") { tun = !!v; if (tun) { buildTun(); X.step(3); } visKey = ""; syncVis(); }
      else if (k === "mesh") { mesh = !!v; }
      else if (PR[k]) { const x = +v; if (Number.isFinite(x)) calc[k] = clamp(x, PR[k][0], PR[k][1]); updBolts(); }
    },
    onAction(k, d) {
      if (A.onAction(k, d)) {
        const S = SCOPES.find((x) => x.k === A.scope);
        if (S && (k === "a_explode" || k === "a_assemble")) try { V.fly(k === "a_explode" ? "ex" : S.views[0].k, 1.4); } catch {}
        syncVis(); return;
      }
      if (k === "calc") { X.result(calcHtml()); X.step(4); }
    },
    tick(dt) { A.tick(dt); syncVis(); if (flowG.visible) stepFlow(dt); },
    read() {
      const r = res();
      return [...A.read(), ["Бэхлэх периметр P", nf(r.P, 2), "м"], ["Эгнээн дэх анкер n", String(r.nr), "ш"], ["Нэг давалтын анкер N", String(r.N), "ш"],
        ["Нэг анкерын мөчлөг t", nf(r.tc, 2), "мин"], ["Ээлжийн бүтээмж", String(r.ns), "анкер"], ["Бэхэлсэн талбай", nf(r.area, 0), "м²/ээлж"], ["Бэхэлсэн малталт", nf(r.m, 1), "м/ээлж"]];
    },
    busy: () => A.busy(),
    snap: () => ({ ...A.snap(), c: { ...calc }, o: [xr, sys, flow, tun, mesh].map((x) => (x ? 1 : 0)) }),
    load(s) {
      A.load(s);
      if (s && s.c && typeof s.c === "object") for (const k of Object.keys(PR)) { const x = +s.c[k]; if (Number.isFinite(x)) calc[k] = clamp(x, PR[k][0], PR[k][1]); }
      if (s && Array.isArray(s.o) && s.o.length === 5) { [xr, sys, flow, tun, mesh] = s.o.map((x) => x === 1 || x === true); if (tun) buildTun(); }
      applySys(); updBolts(); visKey = ""; syncVis();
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

L.sim("ubt", (X) => lab(X));
})();
