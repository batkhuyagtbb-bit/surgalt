/* surgalt.mn — Лаборатори «Вагон»: 4 тэнхлэгт хагас вагон 12-132 (1520 мм), тэрэг 18-100, дугуйн хос РУ1Ш-957-Г ба букс,
   автомат холбогч СА-3 ба шингээгч аппарат Ш-1-ТМ, тоормосны тоноглол — бүтэц, задлах/угсрах, техникийн хяналтын хэмжилт (prw.wagon).
   3D — SGPro (lab-pro.js, three r187); задлах/угсрах тоглоом — SGProAsm (lab-pro-asm.js). Тоормосны пневматик ажиллагаа — prb.
   Ажлын байр: A Вагон · B Тэрэг 18-100 · C Дугуйн хос ба букс · D1 Автомат холбогчийн төхөөрөмж · D2 СА-3-ын механизм · E Тоормосны тоноглол.
   Координат (1 = 1 м): x — вагоны дагуу, y — дээш (төмөр замын толгой y = 0), z — хөндлөн. Санамсаргүй тоо ашиглахгүй. */
(() => {
"use strict";
const L = window.SGLab;
if (!L || !L.sim) return;

const D2R = Math.PI / 180, TAU = Math.PI * 2;
const WR = 0.4785, AX = 0.925, JZ = 1.018, IF = 0.72, BX = 4.325, HL = 6.39, FLOOR = -0.18;

/* ======================= геометрийн хэрэгсэл ======================= */
function kit(V) {
  const T = V.THREE, G3 = window.SG3D || {}, hi = V.quality !== "lo";
  const q = (n) => Math.max(3, Math.round(n * (hi ? 1 : 0.6)));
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
      const P = { chrome: [0.08, 1], metal: [0.34, 1], paint: [0.45, 0.3], plastic: [0.6, 0], rubber: [0.86, 0] }[cls]; if (P) { c.roughness = P[0]; c.metalness = P[1]; }
      VC.set(key, c);
    }
    return c;
  }
  function flip(g) {
    if (g.index) { const a = g.index.array; for (let i = 0; i < a.length; i += 3) { const t = a[i + 1]; a[i + 1] = a[i + 2]; a[i + 2] = t; } g.index.needsUpdate = true; return g; }
    for (const k of Object.keys(g.attributes)) { const at = g.attributes[k], n = at.itemSize, a = at.array; for (let i = 0; i < at.count; i += 3) for (let c = 0; c < n; c++) { const t = a[(i + 1) * n + c]; a[(i + 1) * n + c] = a[(i + 2) * n + c]; a[(i + 2) * n + c] = t; } at.needsUpdate = true; }
    return g;
  }
  class Bag {
    constructor() { this.L = new Map(); }
    add(mt, g, m) {
      if (m) { g.applyMatrix4(m); if (m.determinant() < 0) flip(g); }
      const h = prep(g); const vc = vcOf(mt);
      if (vc) { const n = h.attributes.position.count, a = new Float32Array(n * 3), c = mt.color; for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } h.setAttribute("color", new T.BufferAttribute(a, 3)); mt = vc; }
      let l = this.L.get(mt); if (!l) this.L.set(mt, (l = [])); l.push(h); return this;
    }
    bake(parent) {
      for (const [mt, gs] of this.L) {
        const g = gs.length === 1 ? gs[0] : merge(gs); if (gs.length > 1) gs.forEach((x) => x.dispose());
        g.computeBoundingSphere(); g.computeBoundingBox(); parent.add(new T.Mesh(g, mt));
      }
      this.L.clear(); return parent;
    }
  }
  const box = (w, h, d) => new T.BoxGeometry(w, h, d);
  const rbox = (w, h, d, r = 0.01) => (G3.RoundedBoxGeometry ? new G3.RoundedBoxGeometry(w, h, d, hi ? 2 : 1, Math.min(r, w / 2.01, h / 2.01, d / 2.01)) : new T.BoxGeometry(w, h, d));
  const cyl = (rt, rb, h, seg = 24, open = false) => new T.CylinderGeometry(rt, rb, h, q(seg), 1, open);
  const cylX = (r, h, seg = 16) => cyl(r, r, h, seg).rotateZ(-Math.PI / 2);
  const cylZ = (r, h, seg = 16) => cyl(r, r, h, seg).rotateX(Math.PI / 2);
  const lathe = (pts, seg = 32, ps = 0, pl = TAU) => new T.LatheGeometry(pts.map((p) => new T.Vector2(p[0], p[1])), q(seg), ps, pl);
  const torus = (R, r, rs = 8, ts = 32, arc = TAU) => new T.TorusGeometry(R, r, q(rs), q(ts), arc);
  const tube = (pts, r, seg = 24, rad = 8) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(p[0], p[1], p[2])), false, "centripetal"), q(seg), r, q(rad), false);
  function shape(pts, holes = []) { const s = new T.Shape(pts.map((p) => new T.Vector2(p[0], p[1]))); for (const h of holes) s.holes.push(new T.Path(h.map((p) => new T.Vector2(p[0], p[1])))); return s; }
  const circ = (cx, cy, r, n = 32, a0 = 0, a1 = TAU) => { const o = [], full = Math.abs(a1 - a0) >= TAU - 1e-6; for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / (full ? n : n - 1); o.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return o; };
  const rrect = (w, h, r, n = 4, cx = 0, cy = 0) => { const o = [], hw = w / 2 - r, hh = h / 2 - r; for (const [qx, qy, a] of [[hw, hh, 0], [-hw, hh, 90], [-hw, -hh, 180], [hw, -hh, 270]]) for (let i = 0; i <= n; i++) { const t = (a + 90 * i / n) * D2R; o.push([cx + qx + r * Math.cos(t), cy + qy + r * Math.sin(t)]); } return o; };
  const ext = (sh, depth, bev = 0.003, cs = 12) => new T.ExtrudeGeometry(sh, { depth, bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelSegments: 1, curveSegments: q(cs) }).translate(0, 0, -depth / 2);
  // shape (u, v), шахалт w → дэлхийн (x = w, y = v, z = u): хөндлөн огтлолыг вагоны дагуу шахна (det −1 — Bag эргүүлнэ)
  const SWZ = new T.Matrix4().set(0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);
  // shape (x, z) хэвтээ, шахалт y дагуу
  const XZ = new T.Matrix4().makeRotationX(Math.PI / 2);
  function spring(R, wire, h, coils, seg = 140, hand = 1) {
    const c = new (class extends T.Curve { getPoint(t, o = new T.Vector3()) { const a = hand * t * coils * TAU, e = 0.9 / coils; const y = t < e ? t * 0.35 : t > 1 - e ? 1 - (1 - t) * 0.35 : 0.35 * e + (t - e) * (1 - 0.7 * e) / (1 - 2 * e); return o.set(R * Math.cos(a), y * h, R * Math.sin(a)); } })();
    return new T.TubeGeometry(c, q(seg), wire, q(7), false);
  }
  const hex = (r, h) => cyl(r, r, h, 6);
  // Bag (+ нэмэлт объект)-ыг Group болгож хүрээний төвд төвлөрүүлнэ (эд ангийн position = төв)
  const _b = new T.Box3(), _bb = new T.Box3();
  function grp(bag, name, extra = []) {
    const g = new T.Group(); g.name = name; if (bag) bag.bake(g); for (const o of extra) g.add(o);
    g.updateMatrixWorld(true); _bb.makeEmpty();
    g.traverse((m) => { if (!m.isMesh) return; if (m.isInstancedMesh) { m.computeBoundingBox(); _b.copy(m.boundingBox); } else { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); _b.copy(m.geometry.boundingBox); } _bb.union(_b.applyMatrix4(m.matrixWorld)); });
    const c = _bb.getCenter(new T.Vector3());
    for (const ch of g.children) ch.position.sub(c);
    g.position.copy(c); return g;
  }
  // Group-ийн mesh-үүдийг материалаар нь нийлүүлнэ (InstancedMesh хэвээр) — бүтэн тэрэг, холбогч зэрэгт
  function flatten(root, name) {
    const out = new T.Group(); out.name = name || root.name; root.updateMatrixWorld(true);
    const inv = root.matrixWorld.clone().invert(), bags = new Map();
    root.traverse((m) => {
      if (!m.isMesh) return; const rel = inv.clone().multiply(m.matrixWorld);
      if (m.isInstancedMesh) { const c = m.clone(); rel.decompose(c.position, c.quaternion, c.scale); out.add(c); return; }
      const g = m.geometry.clone().applyMatrix4(rel); let l = bags.get(m.material); if (!l) bags.set(m.material, (l = [])); l.push(g);
    });
    for (const [mt, gs] of bags) { const g = gs.length > 1 ? merge(gs) : gs[0]; if (gs.length > 1) gs.forEach((x) => x.dispose()); g.computeBoundingSphere(); g.computeBoundingBox(); out.add(new T.Mesh(g, mt)); }
    return out;
  }
  // 180° эргүүлсэн хуулбар (ижил анги — cls): тэрэгний босоо тэнхлэгийг тойруулан
  const rotY = (g) => { const c = g.clone(); c.position.set(-g.position.x, g.position.y, -g.position.z); c.rotation.y = g.rotation.y + Math.PI; return c; };
  return { T, hi, q, mat, Bag, prep, merge, box, rbox, cyl, cylX, cylZ, lathe, torus, tube, shape, circ, rrect, ext, SWZ, XZ, spring, hex, grp, flatten, rotY };
}

/* ======================= материал ======================= */
function mats(V) {
  const M = V.M, T = V.THREE;
  const keep = (m) => { m.userData.own = true; m.userData.keep = true; return m; };
  return {
    cast: M.cast("#4f565c"), castL: M.cast("#6c747a"), cpl: M.cast("#454c52"), wheel: M.metal("#7e868c", 0.42), tread: M.metal("#d2d8dc", 0.16),
    axle: M.metal("#9aa2a8", 0.3), steel: M.steel(), bright: M.metal("#c9cfd4", 0.2), bolt: M.metal("#5d646a", 0.42), brass: M.metal("#b88f4f", 0.32),
    paint: M.paint("#373e44", { rough: 0.62, metal: 0.3, clear: 0.05 }), frame: M.paint("#2a3036", { rough: 0.6, metal: 0.3, clear: 0.05 }),
    body: M.paint("#7a3424", { rough: 0.55, metal: 0.3, clear: 0.12 }), spring: M.paint("#3767ab", { rough: 0.42, metal: 0.35 }),
    wedge: M.metal("#a7afb6", 0.28), shoe: M.plastic("#2b2d30", 0.82), rail: M.metal("#8b9196", 0.3), sleeper: M.plastic("#77716a", 0.92),
    red: M.paint("#c62828", { rough: 0.4, metal: 0.3 }), yellow: M.paint("#e2a823", { rough: 0.45, metal: 0.3 }), brake: M.paint("#55616b", { rough: 0.5, metal: 0.35 }),
    pipe: M.paint("#2c3238", { rough: 0.5, metal: 0.35 }), rubber: M.rubber(), bench: M.paint("#4b6274", { rough: 0.6, metal: 0.3 }), top: M.plastic("#39434c", 0.75),
    slot: M.plastic("#15191d", 0.6),
    // их биеийн хана — «тунгалаг» горимд нэвт харагдана (тусдаа материал)
    wall: keep(new T.MeshStandardMaterial({ color: 0x7a3424, roughness: 0.55, metalness: 0.3 })),
    // зүсэлтийн нүүр (букс, холхивч)
    cut: keep(new T.MeshStandardMaterial({ color: 0xd8b98a, roughness: 0.7, metalness: 0.15, side: T.DoubleSide })),
  };
}

/* ======================= дугуйн хос (тэнхлэг z дагуу, төв = 0) ======================= */
const RIM = [[0.405, 0], [0.49, 0], [0.5, 0.004], [0.5065, 0.012], [0.505, 0.022], [0.496, 0.03], [0.4845, 0.04], [0.48, 0.052], [0.4785, 0.07], [0.476, 0.115], [0.47, 0.13], [0.42, 0.13], [0.41, 0.118], [0.405, 0.01], [0.405, 0]];
const TREAD = [[0.4903, 0], [0.5003, 0.004], [0.5068, 0.012], [0.5053, 0.022], [0.4963, 0.03], [0.4848, 0.04], [0.4803, 0.052], [0.4788, 0.07], [0.4763, 0.115], [0.4703, 0.13]];
const WEB = [[0.135, -0.015], [0.27, 0], [0.408, 0.045], [0.408, 0.075], [0.27, 0.035], [0.135, 0.025], [0.135, -0.015]];
const HUB = [[0.097, -0.055], [0.135, -0.055], [0.142, -0.045], [0.142, 0.125], [0.135, 0.135], [0.097, 0.135], [0.097, -0.055]];
const AXL = [[0, -1.106], [0.06, -1.106], [0.065, -1.1], [0.065, -0.945], [0.07, -0.94], [0.0825, -0.93], [0.0825, -0.865], [0.097, -0.855], [0.097, -0.67], [0.088, -0.655], [0.0825, -0.6], [0.0825, 0.6], [0.088, 0.655], [0.097, 0.67], [0.097, 0.855], [0.0825, 0.865], [0.0825, 0.93], [0.07, 0.94], [0.065, 0.945], [0.065, 1.1], [0.06, 1.106], [0, 1.106]];
function wheelsInto(K, MT, bag, m, lo) {
  const T = K.T, seg = lo ? 30 : 56;
  for (const s of [-1, 1]) {
    const M4 = m.clone().multiply(new T.Matrix4().makeTranslation(0, 0, s * IF)).multiply(new T.Matrix4().makeRotationX(s * Math.PI / 2));
    bag.add(MT.wheel, K.lathe(RIM, seg), M4); bag.add(MT.tread, K.lathe(TREAD, seg), M4);
    bag.add(MT.wheel, K.lathe(WEB, seg), M4); bag.add(MT.wheel, K.lathe(HUB, 26), M4);
  }
}
const axleInto = (K, MT, bag, m, lo) => bag.add(MT.axle, K.lathe(AXL, lo ? 16 : 26).rotateX(Math.PI / 2), m);
// буксын хялбаршуулсан их бие (тэрэг, вагон дээр)
function boxesInto(K, MT, bag, m, only) {
  const T = K.T;
  for (const s of only ? [only] : [-1, 1]) {
    const M4 = m.clone().multiply(new T.Matrix4().makeTranslation(0, 0, s * 1.025));
    bag.add(MT.paint, K.cylZ(0.168, 0.23, 28), M4);
    bag.add(MT.paint, K.box(0.3, 0.05, 0.22).translate(0, 0.157, 0), M4);
    bag.add(MT.cast, K.cylZ(0.18, 0.022, 28).translate(0, 0, s * 0.124), M4);
    bag.add(MT.cast, K.cylZ(0.12, 0.05, 24).translate(0, 0, s * 0.16), M4);
  }
}

/* ======================= тэрэг 18-100 (тэрэгний төв = 0, төмөр замын толгой y = 0) ======================= */
const SPR = [[-0.185, 0], [0, 0], [0.185, 0], [-0.095, -0.12], [0.095, -0.12], [-0.095, 0.12], [0.095, 0.12]];
function sideFrameGeo(K) {
  const R = [[0, 0.82], [0.62, 0.82], [1.08, 0.75], [1.265, 0.72], [1.265, 0.6], [1.2, 0.5], [1.165, 0.47], [1.0925, 0.47], [1.0925, 0.66], [0.7575, 0.66], [0.7575, 0.47], [0.68, 0.47], [0.36, 0.25], [0.3, 0.22]];
  const out = R.concat(R.slice(1).reverse().map(([x, y]) => [-x, y]));
  const holes = [K.rrect(0.52, 0.41, 0.035, 4, 0, 0.535), [[0.37, 0.45], [0.64, 0.6], [0.64, 0.72], [0.37, 0.72]], [[-0.37, 0.45], [-0.37, 0.72], [-0.64, 0.72], [-0.64, 0.6]]];
  return K.ext(K.shape(out, holes), 0.16, 0.008);
}
function springGeo(K) { return K.merge([K.prep(K.spring(0.062, 0.0145, 0.235, 6, 130, 1)), K.prep(K.spring(0.038, 0.0105, 0.235, 8, 130, -1))]); }
function shoeGeo(K, r0, r1, w) { const a0 = Math.PI - 0.4, a1 = Math.PI + 0.4; return K.ext(K.shape(K.circ(0, 0, r0, 14, a0, a1).concat(K.circ(0, 0, r1, 14, a1, a0))), w, 0.002); }
function bogieParts(K, MT, V, lo) {
  const P = {};
  { // дугуйн хос букстай
    const b = new K.Bag(), m = K.mat([0, WR, 0]); wheelsInto(K, MT, b, m, lo); axleInto(K, MT, b, m, lo); boxesInto(K, MT, b, m);
    P.ws1 = K.grp(b, "ws1"); P.ws1.position.x += AX; P.ws2 = P.ws1.clone(); P.ws2.position.x -= 2 * AX;
  }
  { // хажуугийн рам: пүршний суурь, үрэлтийн планк
    const b = new K.Bag(); b.add(MT.cast, sideFrameGeo(K)); b.add(MT.cast, K.box(0.56, 0.03, 0.42).translate(0, 0.315, 0));
    for (const s of [-1, 1]) b.add(MT.bright, K.box(0.012, 0.26, 0.2).translate(s * 0.254, 0.6, 0));
    for (const s of [-1, 1]) b.add(MT.cast, K.box(0.12, 0.05, 0.05).translate(s * 0.42, 0.52, -0.1));
    P.sf1 = K.grp(b, "sf1"); P.sf1.position.z -= JZ; P.sf2 = P.sf1.clone(); P.sf2.position.z += 2 * JZ;
  }
  { // пүршний иж бүрдэл (7 давхар пүрш — нэг InstancedMesh)
    const sp = V.inst(springGeo(K), MT.spring, SPR.map(([x, z]) => ({ pos: [x, 0.33, z] }))); sp.userData.noShadow = true;
    P.spr1 = K.grp(null, "spr1", [sp]); P.spr1.position.z -= JZ; P.spr2 = P.spr1.clone(); P.spr2.position.z += 2 * JZ;
  }
  { // рессорын дээд дам нуруу: подпятник, скользун
    const b = new K.Bag();
    b.add(MT.cast, K.ext(K.shape([[-0.86, 0.565], [-0.42, 0.44], [0.42, 0.44], [0.86, 0.565], [0.86, 0.79], [0.7, 0.8], [-0.7, 0.8], [-0.86, 0.79]]), 0.4, 0.01), K.SWZ);
    const E = [[-0.13, 0.565], [0.13, 0.565], [0.13, 0.64], [0.197, 0.707], [0.197, 0.725], [-0.197, 0.725], [-0.197, 0.707], [-0.13, 0.64]];
    for (const s of [-1, 1]) b.add(MT.cast, K.ext(K.shape(E), 0.38, 0.006), K.mat([0, 0, s * 1.05]));
    b.add(MT.castL, K.lathe([[0.151, 0.8], [0.2, 0.8], [0.2, 0.832], [0.151, 0.832], [0.151, 0.8]], 40));
    b.add(MT.bright, K.cyl(0.151, 0.151, 0.004, 40).translate(0, 0.802, 0));
    for (const s of [-1, 1]) { b.add(MT.cast, K.box(0.22, 0.05, 0.16).translate(0, 0.825, s * 0.762)); b.add(MT.bright, K.box(0.16, 0.04, 0.12).translate(0, 0.87, s * 0.762)); }
    P.bol = K.grp(b, "bol");
  }
  { // үрэлтийн шаантаг (45°) — +x тал, z<0 рам; бусад нь 180° эргүүлсэн хуулбар
    const b = new K.Bag(); b.add(MT.wedge, K.ext(K.shape([[0.135, 0.565], [0.246, 0.565], [0.246, 0.715], [0.212, 0.715], [0.135, 0.638]]), 0.2, 0.004));
    P.wdg1 = K.grp(b, "wdg1"); P.wdg1.position.z -= JZ; P.wdg3 = P.wdg1.clone(); P.wdg3.position.z += 2 * JZ; P.wdg2 = K.rotY(P.wdg3); P.wdg4 = K.rotY(P.wdg1);
  }
  { // шкворень
    const b = new K.Bag(); b.add(MT.steel, K.cyl(0.0275, 0.0275, 0.36, 18).translate(0, 0.78, 0)); b.add(MT.steel, K.cyl(0.042, 0.042, 0.02, 18).translate(0, 0.95, 0));
    P.shk = K.grp(b, "shk");
  }
  { // триангель (+x тал): нуруу, татуурга, башмак, өлгүүр
    const b = new K.Bag();
    b.add(MT.paint, K.cylZ(0.024, 1.96, 14).translate(0.33, 0.47, 0));
    for (const s of [-1, 1]) {
      b.add(MT.cast, K.rbox(0.07, 0.2, 0.11, 0.01).translate(0.355, 0.478, s * 0.785));
      b.add(MT.paint, K.tube([[0.33, 0.47, s * 0.7], [0.22, 0.43, s * 0.36], [0.13, 0.405, s * 0.04]], 0.017, 10, 8));
      b.add(MT.paint, K.box(0.03, 0.17, 0.03).translate(0.33, 0.56, s * 0.93));
    }
    b.add(MT.cast, K.rbox(0.07, 0.07, 0.1, 0.01).translate(0.12, 0.405, 0));
    P.tri1 = K.grp(b, "tri1"); P.tri2 = K.rotY(P.tri1);
  }
  { // босоо хөшүүрэг ба тэлэгч
    const b = new K.Bag();
    for (const s of [-1, 1]) { b.add(MT.paint, K.box(0.035, 0.56, 0.06).translate(s * 0.12, 0.46, 0)); b.add(MT.steel, K.cylZ(0.014, 0.1, 10).translate(s * 0.12, 0.405, 0)); }
    b.add(MT.paint, K.cylX(0.016, 0.26, 12).translate(0, 0.22, 0)); b.add(MT.steel, K.cylZ(0.012, 0.09, 10).translate(0.12, 0.72, 0));
    P.lev = K.grp(b, "lev");
  }
  { // тоормосны колодка (композит, металл нуруутай) — 1-р хосын z<0 тал
    const b = new K.Bag(), m = K.mat([AX, WR, -0.785]);
    b.add(MT.shoe, shoeGeo(K, 0.4795, 0.528, 0.08), m); b.add(MT.steel, shoeGeo(K, 0.528, 0.536, 0.07), m);
    P.pad1 = K.grp(b, "pad1"); P.pad2 = P.pad1.clone(); P.pad2.position.z += 1.57; P.pad3 = K.rotY(P.pad2); P.pad4 = K.rotY(P.pad1);
  }
  return P;
}
function bogieWhole(K, MT, V, lo) { const P = bogieParts(K, MT, V, lo), r = new K.T.Group(); for (const k in P) r.add(P[k]); return K.flatten(r, "bogie"); }
// төмөр зам: рельс + дэр (InstancedMesh); дэрний дээд тал = шал
function track(K, MT, V, x0, x1, alongZ) {
  const T = K.T, b = new K.Bag(), Lt = x1 - x0, c = (x0 + x1) / 2, g = new T.Group(); g.name = "track";
  for (const s of [-1, 1]) {
    const z = s * 0.7975;
    b.add(MT.rail, K.box(Lt, 0.045, 0.075).translate(c, -0.0225, z)); b.add(MT.rail, K.box(Lt, 0.11, 0.017).translate(c, -0.1, z)); b.add(MT.rail, K.box(Lt, 0.025, 0.15).translate(c, -0.1675, z));
  }
  b.bake(g);
  const n = Math.max(2, Math.round(Lt / 0.55)), sl = [];
  for (let i = 0; i < n; i++) sl.push({ pos: [x0 + 0.275 + i * (Lt - 0.55) / (n - 1), FLOOR - 0.072, 0] });
  const sm = V.inst(new T.BoxGeometry(0.26, 0.14, 2.75), MT.sleeper, sl); sm.userData.noShadow = true; g.add(sm);
  g.traverse((m) => { m.userData.noPick = true; });
  if (alongZ) g.rotation.y = Math.PI / 2;
  return g;
}

/* ======================= СА-3 автомат холбогч (холбогчийн координат: толгой +x, тэнхлэг y = 0) ======================= */
const C_OUT = [[0, -0.09], [0.02, -0.15], [0.1, -0.175], [0.24, -0.175], [0.3, -0.15], [0.33, -0.1], [0.33, -0.05], [0.27, -0.035], [0.215, -0.03], [0.2, 0], [0.205, 0.03], [0.25, 0.05], [0.3, 0.075], [0.3, 0.13], [0.24, 0.16], [0.1, 0.165], [0.02, 0.14], [0, 0.09]];
const C_POCK = [[0.035, -0.085], [0.185, -0.085], [0.185, 0.1], [0.035, 0.1]];
function couplerParts(K, MT, closed) {
  const T = K.T, P = {}, XZ = K.XZ;
  const at = (g, x, y, z) => g.translate(x, y, z);
  { // толгой: хана (механизмын хөндий дээрээ задгай — сургалтын зүсэлт), ёроол, шүд
    const b = new K.Bag();
    b.add(MT.cpl, K.ext(K.shape(C_OUT, [C_POCK]), 0.27, 0.008), new T.Matrix4().makeTranslation(0, 0.015, 0).multiply(XZ));
    b.add(MT.cpl, K.ext(K.shape(C_OUT), 0.03, 0.004), new T.Matrix4().makeTranslation(0, -0.135, 0).multiply(XZ));
    if (closed) b.add(MT.cpl, K.ext(K.shape(C_OUT), 0.03, 0.004), new T.Matrix4().makeTranslation(0, 0.135, 0).multiply(XZ));
    for (const s of [-1, 1]) b.add(MT.cpl, at(K.box(0.05, 0.05, 0.04), 0.075, -0.115, s * 0.185));
    P.head = K.grp(b, "head");
  }
  { // хвостовик: шаантагны нүхтэй
    const b = new K.Bag();
    b.add(MT.cpl, at(K.rbox(0.6, 0.2, 0.16, 0.02), -0.3, 0, 0)); b.add(MT.cpl, at(K.cyl(0.08, 0.08, 0.2, 20), -0.6, 0, 0));
    b.add(MT.slot, at(K.box(0.042, 0.205, 0.1), -0.5, 0, 0));
    P.mech = K.grp(b, "mech");
  }
  { // түгжээ: түгжих хэл, дохионы улаан хошуу
    const b = new K.Bag();
    b.add(MT.steel, at(K.box(0.07, 0.19, 0.05), 0.145, -0.015, 0.015)); b.add(MT.bright, at(K.box(0.06, 0.12, 0.04), 0.205, 0, 0.015));
    b.add(MT.red, at(K.box(0.03, 0.03, 0.03), 0.145, -0.125, 0.015));
    P.lock = K.grp(b, "lock");
  }
  { // өөрөө салахаас хамгаалагч (түгжээ дээр өлгөгдөнө)
    const b = new K.Bag(); b.add(MT.yellow, at(K.box(0.1, 0.02, 0.04), 0.14, 0.09, 0.015)); b.add(MT.yellow, at(K.box(0.02, 0.07, 0.03), 0.095, 0.05, 0.015)); b.add(MT.steel, at(K.cylZ(0.006, 0.055, 8), 0.175, 0.09, 0.015));
    P.pred = K.grp(b, "pred");
  }
  { // түгжээ баригч: сарвуу, эсрэг жин
    const b = new K.Bag();
    b.add(MT.steel, at(K.box(0.055, 0.17, 0.03), 0.0725, -0.025, -0.055)); b.add(MT.bright, at(K.box(0.09, 0.05, 0.03), 0.145, 0, -0.05));
    b.add(MT.steel, at(K.box(0.04, 0.035, 0.05), 0.07, -0.098, -0.055));
    P.lh = K.grp(b, "lh");
  }
  { // өргөгч (валик дээр), хоёр хуруу
    const b = new K.Bag(); b.add(MT.steel, at(K.box(0.07, 0.045, 0.06), 0.075, -0.098, 0.0075));
    for (const z of [-0.012, 0.025]) b.add(MT.bright, at(K.box(0.045, 0.02, 0.014), 0.13, -0.092, z));
    P.lift = K.grp(b, "lift");
  }
  { const b = new K.Bag(); b.add(MT.steel, at(K.cylZ(0.016, 0.44, 12), 0.075, -0.1, 0)); b.add(MT.steel, at(K.box(0.032, 0.032, 0.03), 0.075, -0.1, 0.225)); b.add(MT.paint, at(K.box(0.09, 0.022, 0.022), 0.1, -0.1, -0.225)); P.val = K.grp(b, "val"); }
  { const b = new K.Bag(); b.add(MT.bolt, at(K.cyl(0.007, 0.007, 0.11, 8), 0.075, -0.11, 0.19)); b.add(MT.bolt, at(K.hex(0.013, 0.009), 0.075, -0.05, 0.19)); b.add(MT.bolt, at(K.hex(0.012, 0.01), 0.075, -0.168, 0.19)); P.bolt = K.grp(b, "bolt"); }
  return P;
}
function couplerWhole(K, MT) { const P = couplerParts(K, MT, true), r = new K.T.Group(); for (const k of ["head", "mech", "lock"]) r.add(P[k]); return K.flatten(r, "coupler"); }

/* ======================= их бие ба рам (вагон) ======================= */
const HATCH = [-5.4, -3.15, -1.6, 0, 1.6, 3.15, 5.4];
function carInto(K, MT, b) {
  const T = K.T, Lc = 2 * HL, tx = (x) => new T.Matrix4().makeTranslation(x, 0, 0).multiply(K.SWZ);
  // хребтовая (Z-профиль хос), шкворневая, поперечная, концевая балка, нижняя обвязка
  b.add(MT.frame, K.box(Lc, 0.014, 0.52).translate(0, 1.208, 0));
  for (const s of [-1, 1]) { b.add(MT.frame, K.box(Lc, 0.3, 0.012).translate(0, 1.06, s * 0.19)); b.add(MT.frame, K.box(Lc, 0.014, 0.11).translate(0, 0.912, s * 0.24)); }
  for (const x of [-BX, BX]) b.add(MT.frame, K.ext(K.shape([[-1.45, 1.12], [-0.28, 0.935], [0.28, 0.935], [1.45, 1.12], [1.45, 1.33], [-1.45, 1.33]]), 0.4, 0.006), tx(x));
  for (const x of [-1.6, 1.6]) b.add(MT.frame, K.ext(K.shape([[-1.45, 1.2], [-0.28, 1.03], [0.28, 1.03], [1.45, 1.2], [1.45, 1.33], [-1.45, 1.33]]), 0.2, 0.005), tx(x));
  for (const s of [-1, 1]) { b.add(MT.frame, K.box(0.26, 0.46, 2.96).translate(s * (HL - 0.13), 1.1, 0)); b.add(MT.frame, K.box(Lc - 0.02, 0.22, 0.12).translate(0, 1.22, s * 1.45)); }
  // люк (7 × 2)
  for (const x of HATCH) for (const s of [-1, 1]) { b.add(MT.body, K.box(1.33, 0.025, 1.36).translate(x, 1.345, s * 0.75)); for (const z of [0.35, 1.1]) b.add(MT.body, K.box(1.25, 0.04, 0.03).translate(x, 1.315, s * z)); }
  // пятник, скользун
  for (const x of [-BX, BX]) { b.add(MT.cast, K.cyl(0.148, 0.148, 0.13, 32).translate(x, 0.865, 0)); for (const s of [-1, 1]) b.add(MT.bright, K.box(0.2, 0.04, 0.16).translate(x, 0.92, s * 0.762)); }
  // хана, тулгуур, дээд бүслүүр
  for (const s of [-1, 1]) {
    b.add(MT.wall, K.box(Lc - 0.24, 2.02, 0.012).translate(0, 2.37, s * 1.47));
    b.add(MT.body, K.box(Lc - 0.2, 0.1, 0.12).translate(0, 3.43, s * 1.5));
    for (let i = 0; i < 11; i++) b.add(MT.body, K.box(0.12, 2.08, 0.07).translate(-5.6 + i * 1.12, 2.36, s * 1.52));
    b.add(MT.wall, K.box(0.012, 2.02, 2.94).translate(s * (HL - 0.12), 2.37, 0));
    for (const y of [1.8, 2.5, 3.1]) b.add(MT.body, K.box(0.06, 0.08, 2.9).translate(s * (HL - 0.09), y, 0));
    b.add(MT.body, K.box(0.1, 0.1, 3.0).translate(s * (HL - 0.1), 3.43, 0));
    // цохилтын розетка, салгах хөшүүрэг, төгсгөлийн кран, холбох хоолой
    b.add(MT.cast, K.box(0.12, 0.4, 0.5).translate(s * (HL + 0.06), 1.06, 0));
    b.add(MT.paint, K.cylZ(0.014, 1.2, 8).translate(s * (HL + 0.06), 1.36, 0.6 * s));
    b.add(MT.brake, K.cylX(0.035, 0.11, 12).translate(s * (HL + 0.2), 0.98, 0.33));
    b.add(MT.rubber, K.tube([[s * (HL + 0.26), 0.98, 0.33], [s * (HL + 0.42), 0.9, 0.33], [s * (HL + 0.5), 0.72, 0.31], [s * (HL + 0.5), 0.6, 0.3]], 0.024, 12, 8));
  }
  // тоормосны тоноглол (дүрслэл): магистраль, цилиндр, нөөцийн сав, агаар хуваарилагч
  b.add(MT.pipe, K.cylX(0.022, Lc + 0.3, 10).translate(0, 0.98, 0.33));
  b.add(MT.brake, K.cylX(0.2, 0.5, 24).translate(1.2, 0.86, -0.5)); b.add(MT.brake, K.cylX(0.2, 0.8, 24).translate(-1.5, 0.86, 0.62));
  b.add(MT.brake, K.rbox(0.3, 0.3, 0.26, 0.02).translate(0.2, 0.86, 0.75)); b.add(MT.paint, K.box(0.05, 0.06, 0.7).translate(1.7, 0.86, -0.4));
  // гар тоормос
  b.add(MT.paint, K.torus(0.2, 0.014, 6, 28).rotateY(Math.PI / 2).translate(HL + 0.04, 2.35, -0.95)); b.add(MT.paint, K.box(0.2, 0.03, 0.7).translate(HL + 0.12, 1.42, -0.95));
}

/* ======================= буксын зангилаа (тэнхлэгийн координат → дэлхий) ======================= */
// тэнхлэгийн координат: тэнхлэг z дагуу, төв 0 → дэлхий: z → x (тэнхлэгийн төв x = −0.9, y = WR); ¾ зүсэлт — (+z, +y) тал задгай
function boxNode(K, MT, V) {
  const T = K.T, CM = new T.Matrix4().makeTranslation(-0.9, WR, 0).multiply(new T.Matrix4().makeRotationY(Math.PI / 2));
  const ax = (g) => g.rotateX(Math.PI / 2), A = () => CM.clone();
  const P = {}, cutA = 1.5 * Math.PI, cutL = 1.5 * Math.PI;
  const capAt = (pts, phi) => { const g = new T.ShapeGeometry(K.shape(pts)); const d = new T.Vector3(Math.sin(phi), 0, Math.cos(phi)), up = new T.Vector3(0, 1, 0); g.applyMatrix4(new T.Matrix4().makeBasis(d, up, new T.Vector3().crossVectors(d, up))); return ax(g); };
  const ring = (pts, seg, ps, pl) => ax(K.lathe(pts, seg, ps, pl));
  { const b = new K.Bag(); wheelsInto(K, MT, b, CM, false); P.whl = K.grp(b, "whl"); }
  { const b = new K.Bag(); axleInto(K, MT, b, CM, false); P.axl = K.grp(b, "axl"); }
  { const b = new K.Bag(); b.add(MT.steel, ring([[0.0826, 0.895], [0.116, 0.895], [0.116, 0.905], [0.108, 0.905], [0.108, 0.913], [0.116, 0.913], [0.116, 0.922], [0.108, 0.922], [0.108, 0.932], [0.0826, 0.932], [0.0826, 0.895]], 40), A()); P.lab = K.grp(b, "lab"); }
  { const b = new K.Bag(); b.add(MT.bright, ring([[0.0652, 0.938], [0.0765, 0.938], [0.0765, 1.018], [0.0652, 1.018], [0.0652, 0.938]], 40), A()); P.irr = K.grp(b, "irr"); }
  { const b = new K.Bag(); b.add(MT.bright, ring([[0.0652, 1.026], [0.0765, 1.026], [0.0765, 1.106], [0.0652, 1.106], [0.0652, 1.026]], 40), A()); b.add(MT.steel, ring([[0.0652, 1.018], [0.088, 1.018], [0.088, 1.026], [0.0652, 1.026], [0.0652, 1.018]], 40), A()); P.irf = K.grp(b, "irf"); }
  { // буксын их бие (¾ зүсэлт + зүсэлтийн нүүр), дээд тавцан, чих
    const pr = [[0.125, 0.9], [0.155, 0.9], [0.155, 0.93], [0.17, 0.935], [0.17, 1.11], [0.2, 1.11], [0.2, 1.13], [0.125, 1.13], [0.125, 0.9]];
    const b = new K.Bag(); b.add(MT.paint, ring(pr, 44, cutA, cutL), A());
    for (const phi of [cutA, cutA + cutL]) b.add(MT.cut, capAt(pr, phi), A());
    b.add(MT.paint, K.box(0.15, 0.045, 0.18).translate(0.075, 0.16, 1.03), A()); b.add(MT.paint, K.box(0.05, 0.12, 0.16).translate(0.15, 0.1, 1.03), A());
    P.box = K.grp(b, "box");
  }
  // холхивч: гадна цагираг (¾ зүсэлт) + ролик (InstancedMesh) + сепаратор
  const bearing = (z0, name) => {
    const b = new K.Bag(), pr = [[0.112, z0], [0.125, z0], [0.125, z0 + 0.08], [0.112, z0 + 0.08], [0.112, z0]];
    b.add(MT.bright, ring(pr, 40, cutA, cutL), A()); for (const phi of [cutA, cutA + cutL]) b.add(MT.cut, capAt(pr, phi), A());
    for (const dz of [0.012, 0.068]) b.add(MT.brass, ring([[0.084, z0 + dz - 0.004], [0.106, z0 + dz - 0.004], [0.106, z0 + dz + 0.004], [0.084, z0 + dz + 0.004], [0.084, z0 + dz - 0.004]], 36), A());
    const rl = [], n = 14;
    for (let i = 0; i < n; i++) { const a = i / n * TAU; rl.push(CM.clone().multiply(new T.Matrix4().makeTranslation(Math.sin(a) * 0.0945, Math.cos(a) * 0.0945, z0 + 0.04)).multiply(new T.Matrix4().makeRotationX(Math.PI / 2))); }
    const im = V.inst(K.cyl(0.0172, 0.0172, 0.052, 14), MT.steel, rl); im.userData.noShadow = true;
    return K.grp(b, name, [im]);
  };
  P.brr = bearing(0.938, "brr"); P.brf = bearing(1.026, "brf");
  { const b = new K.Bag(); b.add(MT.steel, ring([[0, 1.106], [0.072, 1.106], [0.072, 1.124], [0, 1.124]], 36), A()); b.add(MT.bright, K.box(0.11, 0.11, 0.004).translate(0, 0, 1.126), A());
    for (const [x, y] of [[0.042, 0], [-0.042, 0], [0, 0.042], [0, -0.042]]) b.add(MT.bolt, ax(K.hex(0.017, 0.014)).translate(x, y, 1.135), A());
    P.ecap = K.grp(b, "ecap"); }
  { const b = new K.Bag(); b.add(MT.paint, ring([[0.105, 1.13], [0.205, 1.13], [0.205, 1.145], [0.16, 1.145], [0.12, 1.19], [0.105, 1.19], [0.105, 1.13]], 44), A());
    for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; b.add(MT.bolt, ax(K.hex(0.017, 0.014)).translate(Math.cos(a) * 0.185, Math.sin(a) * 0.185, 1.152), A()); }
    P.ccap = K.grp(b, "ccap"); }
  { const b = new K.Bag(); b.add(MT.paint, ring([[0, 1.19], [0.115, 1.19], [0.115, 1.202], [0, 1.202]], 40), A());
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; b.add(MT.bolt, ax(K.hex(0.011, 0.01)).translate(Math.cos(a) * 0.095, Math.sin(a) * 0.095, 1.207), A()); }
    P.icap = K.grp(b, "icap"); }
  { const b = new K.Bag(); boxesInto(K, MT, b, CM, -1); P.far = K.grp(b, "far"); }
  return P;
}

/* ======================= вагоны төгсгөл: автомат холбогчийн төхөөрөмж (концевая балка x = 0) ======================= */
function trestle(K, MT, b, x, w = 1.3) {
  for (const s of [-1, 1]) b.add(MT.bench, K.box(0.08, 1.025, 0.08).translate(x, FLOOR + 0.5125, s * (w / 2 - 0.1)));
  b.add(MT.bench, K.box(0.12, 0.06, w).translate(x, 0.875, 0)); b.add(MT.bench, K.box(0.06, 0.06, w - 0.2).translate(x, 0.1, 0));
}
function endNode(K, MT) {
  const P = {};
  { // суурь: хребтовая балка (ойрын хана авсан — сургалтын зүсэлт), концевая балка, розетка, упорууд, шал, тулгуур
    const b = new K.Bag();
    b.add(MT.frame, K.box(2.0, 0.014, 0.52).translate(-1.0, 1.208, 0)); b.add(MT.frame, K.box(2.0, 0.3, 0.012).translate(-1.0, 1.06, -0.19));
    b.add(MT.frame, K.box(0.7, 0.3, 0.012).translate(-1.65, 1.06, 0.19));
    for (const s of [-1, 1]) b.add(MT.frame, K.box(2.0, 0.014, 0.11).translate(-1.0, 0.912, s * 0.24));
    b.add(MT.frame, K.box(0.26, 0.46, 1.2).translate(-0.13, 1.1, -0.85)); b.add(MT.frame, K.box(0.26, 0.46, 0.3).translate(-0.13, 1.1, 0.4)); b.add(MT.cut, K.box(0.262, 0.462, 0.006).translate(-0.13, 1.1, 0.553));
    b.add(MT.frame, K.box(0.26, 0.1, 0.5).translate(-0.13, 1.28, 0)); b.add(MT.frame, K.box(0.26, 0.05, 0.5).translate(-0.13, 0.895, 0));
    for (const y of [1.24, 0.88]) b.add(MT.cast, K.box(0.12, 0.06, 0.5).translate(0.06, y, 0));
    for (const s of [-1, 1]) b.add(MT.cast, K.box(0.12, 0.42, 0.1).translate(0.06, 1.06, s * 0.2));
    for (const x of [-0.5, -1.1]) for (const s of [-1, 1]) b.add(MT.castL, K.box(0.06, 0.2, 0.05).translate(x, 1.06, s * 0.165));
    // ойрын талын шал ба хажуугийн дам нурууг зүссэн (сургалтын зүсэлт) — шингээгч аппарат, хомут харагдана
    b.add(MT.body, K.box(2.0, 0.025, 1.75).translate(-1.0, 1.345, -0.575)); b.add(MT.cut, K.box(2.0, 0.027, 0.006).translate(-1.0, 1.345, 0.303));
    b.add(MT.wall, K.box(0.012, 0.9, 1.75).translate(-0.12, 1.8, -0.575)); b.add(MT.frame, K.box(2.0, 0.22, 0.12).translate(-1.0, 1.22, -1.45));
    for (const s of [-1, 1]) b.add(MT.frame, K.box(0.04, 0.12, 0.04).translate(0.16, 1.0, s * 0.27));
    trestle(K, MT, b, -1.75);
    P.end = K.grp(b, "end");
  }
  { const b = new K.Bag(); // зүтгэх хомут: дээд/доод хавтан, арын нугалаа, урд хацар (шаантагны нүхтэй)
    for (const y of [1.195, 0.925]) b.add(MT.cast, K.box(0.84, 0.03, 0.13).translate(-0.65, y, 0));
    b.add(MT.cast, K.box(0.05, 0.3, 0.13).translate(-1.075, 1.06, 0));
    for (const s of [-1, 1]) b.add(MT.cast, K.box(0.13, 0.3, 0.02).translate(-0.3, 1.06, s * 0.095));
    P.yoke = K.grp(b, "yoke"); }
  { const b = new K.Bag(); b.add(MT.castL, K.rbox(0.52, 0.23, 0.23, 0.015).translate(-0.79, 1.06, 0)); b.add(MT.bright, K.cylX(0.09, 0.03, 6).translate(-0.515, 1.06, 0)); b.add(MT.steel, K.box(0.46, 0.02, 0.18).translate(-0.8, 1.18, 0)); P.gear = K.grp(b, "gear"); }
  { const b = new K.Bag(); b.add(MT.steel, K.box(0.05, 0.25, 0.34).translate(-0.475, 1.06, 0)); P.plate = K.grp(b, "plate"); }
  { const b = new K.Bag(); b.add(MT.steel, K.box(0.7, 0.022, 0.42).translate(-0.75, 0.895, 0)); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) b.add(MT.bolt, K.hex(0.016, 0.02).translate(-1.02 + i * 0.18, 0.874, s * 0.18)); P.sup = K.grp(b, "sup"); }
  { const b = new K.Bag(); b.add(MT.paint, K.box(0.1, 0.06, 0.7).translate(0.16, 0.85, 0)); for (const s of [-1, 1]) b.add(MT.steel, K.box(0.025, 0.12, 0.025).translate(0.16, 0.91, s * 0.27)); P.cbeam = K.grp(b, "cbeam"); }
  { const b = new K.Bag(); b.add(MT.steel, K.box(0.034, 0.4, 0.092).translate(-0.3, 1.06, 0)); P.wedge = K.grp(b, "wedge"); }
  { const b = new K.Bag(); for (const x of [-0.33, -0.27]) { b.add(MT.bolt, K.cylZ(0.011, 0.6, 10).translate(x, 0.845, 0)); b.add(MT.bolt, K.hex(0.02, 0.016).rotateX(Math.PI / 2).translate(x, 0.845, 0.3)); b.add(MT.bolt, K.hex(0.019, 0.018).rotateX(Math.PI / 2).translate(x, 0.845, -0.3)); }
    b.add(MT.bright, K.box(0.1, 0.006, 0.06).translate(-0.3, 0.86, 0.28)); P.wb = K.grp(b, "wb"); }
  return P;
}

/* ======================= тоормосны тоноглол (вагоны төгсгөлийн хэсэг, доороос) ======================= */
function brakeNode(K, MT) {
  const P = {}, Y = 0.82;
  { // суурь: рам, магистраль, хоёр камерт сав, бэхэлгээ, тулгуур
    const b = new K.Bag();
    b.add(MT.frame, K.box(4.6, 0.014, 0.52).translate(0.4, 1.208, 0));
    for (const s of [-1, 1]) { b.add(MT.frame, K.box(4.6, 0.3, 0.012).translate(0.4, 1.06, s * 0.19)); b.add(MT.frame, K.box(4.6, 0.014, 0.11).translate(0.4, 0.912, s * 0.24)); }
    b.add(MT.frame, K.box(0.26, 0.46, 2.0).translate(2.57, 1.1, 0)); b.add(MT.frame, K.box(0.2, 0.16, 2.0).translate(-1.0, 1.25, 0));
    b.add(MT.body, K.box(4.6, 0.025, 2.0).translate(0.4, 1.345, 0));
    b.add(MT.pipe, K.cylX(0.022, 4.64, 10).translate(0.42, 0.98, 0.33));
    b.add(MT.pipe, K.tube([[-0.4, 0.98, 0.33], [-0.4, 0.955, 0.4], [-0.4, 0.94, 0.44]], 0.013, 8, 6));
    b.add(MT.pipe, K.tube([[-0.4, 0.94, 0.53], [-0.4, 0.945, 0.58], [-0.4, 0.975, 0.66]], 0.013, 8, 6));
    b.add(MT.brake, K.rbox(0.26, 0.3, 0.26, 0.02).translate(-0.4, Y, 0.75)); b.add(MT.frame, K.box(0.04, 0.36, 0.04).translate(-0.4, 1.15, 0.84));
    b.add(MT.pipe, K.tube([[-0.42, 0.67, 0.7], [-0.36, 0.6, 0.3], [-0.3, 0.66, -0.3], [-0.24, Y, -0.5]], 0.012, 16, 6));
    b.add(MT.pipe, K.tube([[-0.45, 0.67, 0.78], [-0.75, 0.6, 0.74], [-0.86, 0.72, 0.69], [-0.87, Y, 0.68]], 0.012, 14, 6));
    b.add(MT.pipe, K.tube([[-0.33, 0.67, 0.66], [0.6, 0.6, 0.72], [1.4, 0.64, 0.8], [1.86, 0.74, 0.76]], 0.01, 18, 6));
    for (const x of [-1.6, -1.0]) { b.add(MT.frame, K.torus(0.196, 0.008, 6, 30).rotateY(Math.PI / 2).translate(x, Y, 0.68)); b.add(MT.frame, K.box(0.03, 0.33, 0.03).translate(x, 1.17, 0.68)); }
    b.add(MT.frame, K.box(0.42, 0.04, 0.3).translate(0, 1.04, -0.5)); b.add(MT.frame, K.box(0.04, 0.29, 0.04).translate(0, 1.2, -0.62));
    b.add(MT.frame, K.box(0.22, 0.04, 0.22).translate(1.9, 1.02, 0.75)); b.add(MT.frame, K.box(0.04, 0.31, 0.04).translate(1.9, 1.18, 0.75));
    b.add(MT.frame, K.box(0.06, 0.08, 0.06).translate(0.56, 0.88, -0.32));
    trestle(K, MT, b, -1.85); trestle(K, MT, b, 2.35);
    P.frame = K.grp(b, "frame");
  }
  { const b = new K.Bag(); b.add(MT.brake, K.cylX(0.04, 0.12, 12).translate(2.8, 0.98, 0.33)); b.add(MT.red, K.box(0.025, 0.18, 0.03).translate(2.8, 0.89, 0.37)); b.add(MT.red, K.cyl(0.02, 0.02, 0.03, 10).translate(2.8, 0.8, 0.37)); P.cock = K.grp(b, "cock"); }
  { const b = new K.Bag(); b.add(MT.brake, K.cylX(0.03, 0.05, 10).translate(2.885, 0.98, 0.33));
    b.add(MT.rubber, K.tube([[2.9, 0.98, 0.33], [3.05, 0.92, 0.33], [3.14, 0.78, 0.32], [3.15, 0.62, 0.31]], 0.026, 14, 8));
    b.add(MT.brake, K.rbox(0.07, 0.12, 0.13, 0.01).translate(3.15, 0.55, 0.31)); b.add(MT.rubber, K.cylX(0.035, 0.012, 12).translate(3.19, 0.53, 0.33)); P.hose = K.grp(b, "hose"); }
  { const b = new K.Bag(); b.add(MT.brake, K.rbox(0.18, 0.26, 0.22, 0.015).translate(-0.62, Y, 0.75)); b.add(MT.brake, K.cylX(0.075, 0.03, 18).translate(-0.725, Y + 0.03, 0.75)); for (const s of [-1, 1]) b.add(MT.bolt, K.hex(0.012, 0.03).rotateZ(Math.PI / 2).translate(-0.72, Y + s * 0.1, 0.75 + s * 0.08)); P.dmg = K.grp(b, "dmg"); }
  { const b = new K.Bag(); b.add(MT.brake, K.rbox(0.14, 0.2, 0.2, 0.012).translate(-0.2, Y, 0.75)); b.add(MT.brake, K.cylX(0.06, 0.03, 16).translate(-0.12, Y - 0.02, 0.75)); for (const s of [-1, 1]) b.add(MT.bolt, K.hex(0.011, 0.03).rotateZ(Math.PI / 2).translate(-0.12, Y + s * 0.08, 0.75 - s * 0.07)); P.dm = K.grp(b, "dm"); }
  { const b = new K.Bag(); b.add(MT.brake, K.box(0.08, 0.08, 0.09).translate(-0.4, 0.94, 0.485)); b.add(MT.red, K.box(0.03, 0.018, 0.22).translate(-0.4, 0.99, 0.5)); b.add(MT.steel, K.cyl(0.012, 0.012, 0.03, 8).translate(-0.4, 0.98, 0.485)); P.cut = K.grp(b, "cut"); }
  { const b = new K.Bag(); b.add(MT.brake, K.cyl(0.08, 0.08, 0.26, 20).translate(1.9, 0.87, 0.75)); b.add(MT.brake, K.cyl(0.1, 0.1, 0.025, 20).translate(1.9, 0.99, 0.75));
    b.add(MT.steel, K.cyl(0.025, 0.025, 0.26, 12).translate(1.9, 0.62, 0.75)); b.add(MT.steel, K.cyl(0.05, 0.05, 0.02, 14).translate(1.9, 0.49, 0.75)); P.ar = K.grp(b, "ar"); }
  { const b = new K.Bag(); b.add(MT.brake, K.box(0.08, 0.08, 0.08).translate(0.64, Y, 0.02)); b.add(MT.brake, K.cylX(0.05, 0.7, 18).translate(1.03, Y, 0.02));
    b.add(MT.steel, K.cylX(0.022, 0.75, 12).translate(1.755, Y, 0.02)); b.add(MT.yellow, K.cylX(0.026, 0.012, 12).translate(1.94, Y, 0.02)); b.add(MT.paint, K.box(0.06, 0.08, 0.08).translate(2.13, Y, 0.02)); P.sa = K.grp(b, "sa"); }
  { const b = new K.Bag(); b.add(MT.paint, K.box(0.05, 0.1, 0.8).translate(0.56, Y, -0.32)); for (const z of [-0.5, 0.02]) b.add(MT.steel, K.cyl(0.016, 0.016, 0.14, 10).translate(0.56, Y, z)); P.hl = K.grp(b, "hl"); }
  { const b = new K.Bag(), C = [0, Y, -0.5];
    b.add(MT.brake, K.cylX(0.19, 0.38, 28).translate(C[0], C[1], C[2])); b.add(MT.brake, K.cylX(0.205, 0.03, 28).translate(-0.19, C[1], C[2])); b.add(MT.brake, K.cylX(0.205, 0.03, 28).translate(0.19, C[1], C[2]));
    b.add(MT.brake, K.cylX(0.07, 0.06, 16).translate(0.23, C[1], C[2])); b.add(MT.steel, K.cylX(0.03, 0.3, 12).translate(0.38, C[1], C[2]));
    for (const s of [-1, 1]) b.add(MT.brake, K.box(0.3, 0.03, 0.06).translate(0, 1.0, C[2] + s * 0.1));
    P.cyl = K.grp(b, "cyl"); }
  { const b = new K.Bag(); b.add(MT.brake, K.lathe([[0, -0.43], [0.08, -0.425], [0.15, -0.4], [0.185, -0.36], [0.19, -0.33], [0.19, 0.33], [0.185, 0.36], [0.15, 0.4], [0.08, 0.425], [0, 0.43]], 32).rotateZ(-Math.PI / 2).translate(-1.3, Y, 0.68));
    b.add(MT.steel, K.cylX(0.016, 0.05, 8).translate(-0.85, Y, 0.68)); P.res = K.grp(b, "res"); }
  return P;
}

/* ======================= ажлын байрын эд анги, хэмжилт ======================= */
const REF = { pte: "ПТЭ; Инструкция осмотрщику вагонов", dr: "Руководство по деповскому ремонту грузовых вагонов", bx: "3-ЦВРК (буксы с роликовыми подшипниками)", cp: "Инструкция по ремонту автосцепного устройства", br: "Инструкция по ремонту тормозного оборудования вагонов", nk: "Үл эвдэх хяналтын заавар (НК)" };
const wear = (k, n, lim, fixTo, tool, o = {}) => Object.assign({ k, n, u: "мм", nom: 0.4, ok: [0, lim], fix: fixTo ? [0, fixTo] : undefined, side: 1, model: true, tool, d: 1 }, o);
const ndt = (k, n, ref, o = {}) => Object.assign({ k, n, kind: "ndt", ref, tool: "НК (соронзон, вихретоковый)" }, o);
const stand = (k, n, o = {}) => Object.assign({ k, n, kind: "go", txt: ["Тэнцсэн", "Тэнцээгүй"], ref: REF.br, tool: "Туршилтын стенд (АКП)" }, o);

function partsA() {
  return [
    { k: "car", fixed: true, crit: true, n: "Их бие ба рам", ru: "кузов и рама полувагона", info: "Гагнасан рам (хребтовая, шкворневая, поперечная, концевая балка, обвязка), хана, 14 люк. Пятник ба скользуноор тэрэгт тулна.",
      fixN: "Гагнах, засах", repN: "Солих", checks: [ndt("nk", "Рамын ан цав (хребтовая, шкворневая)", REF.dr), wear("pt", "Пятникийн элэгдэл", 4, 10, "Шаблон", { nom: 1 }),
        { k: "seat", n: "Пятник подпятникт бүрэн суусан, шкворень орсон", kind: "go", fix: true, txt: ["Суусан", "Суугаагүй"], on: "build", ref: REF.dr, tool: "Нүдэн үзлэг" }] },
    { k: "air", op: true, n: "Хашиж, кран хааж агаар гаргах", nb: "Кран нээж, тоормосыг турших", info: "Вагоныг хашиж «Стоп» дохио тавина; төгсгөлийн кран, салгах кран №372-ыг хааж нөөцийн сав, цилиндрээс агаар гаргана. Угсарсны дараа штокийн гаралтыг хэмжинэ.", dep: ["rod"],
      tool: { s: "Тормозной башмак, «Стоп» дохио", b: "Агаарын эх үүсвэр" }, fixN: "Авторегулятороор тохируулах", repN: "Хөшүүргийн дамжуулгыг тохируулах",
      checks: [{ k: "rod", n: "Цилиндрийн штокийн гаралт (композит колодк)", u: "мм", nom: 75, ok: [50, 100], fix: [30, 130], side: 0, on: "build", ref: REF.br, tool: "Хэмжих шугам", d: 0 }] },
    { k: "rod", op: true, n: "Тэрэгний тоормосны татуургыг салгах", nb: "Татуургыг холбох (шплинт шинэ)", info: "Их биеийн хөшүүргийн дамжуулгыг тэрэгний босоо хөшүүрэгтэй холбосон валикийг салгана. Угсрахдаа шплинтийг заавал шинээр тавина.", dep: ["jack"], tool: { s: "Алх, шплинт сугалагч", b: "Шинэ шплинт" }, fixN: "Втулка, валик солих",
      checks: [wear("vw", "Валик ба нүхний завсар", 3, 6, "Щуп", { nom: 0.6 })] },
    { k: "jack", op: true, n: "Их биеийг 4 домкратаар өргөх", nb: "Их биеийг тэрэг дээр буулгах", info: "4 домкратаар жигд, нэгэн зэрэг өргөж тэрэгнээс чөлөөлнө; буулгахдаа шкворень, пятникийг тааруулна. Буулгасны дараа скользуны завсар, холбогчийн өндрийг хэмжинэ.", dep: ["bg1", "bg2"], lift: { car: [0, 0.48, 0] },
      tool: { s: "Домкрат 4 × 25–40 т*", b: "Домкрат, щуп, шаблон" }, fixN: "Скользуны жийргэвчээр тохируулах", repN: "Их биеийг өргөж, пятник ба скользуныг засварлах",
      checks: [{ k: "sb", n: "Скользуны нийлбэр завсар", u: "мм", nom: 10, ok: [4, 20], fix: [0, 30], side: 0, on: "build", ref: REF.pte, tool: "Щуп", d: 0 },
        { k: "ch", n: "Холбогчийн тэнхлэгийн өндөр", u: "мм", nom: 1062, ok: [950, 1080], fix: [920, 1100], side: 0, on: "build", ref: REF.pte, tool: "Шаблон", d: 0 }] },
    ...[1, 2].map((i) => ({ k: "bg" + i, cls: "bg", n: "Тэрэг 18-100", ru: "тележка 18-100", info: "Хоёр тэнхлэгт тэрэг: 2 хажуугийн рам, рессорын дээд дам нуруу, пүрш, шаантаг, 2 дугуйн хос, тоормосны хөшүүрэг; бааз 1 850 мм, ~4.8 т.",
      dir: [i === 1 ? 2.4 : -2.4, 0, 0], slot: [i === 1 ? 8.7 : -8.7, -0.03, 0], repN: "Дугуйн хос солих",
      // вагоны нийтлэг хэмжигдэхүүн — хоёр дахь тэргийг өргөсний дараа нэг удаа хэмжинэ
      checks: i === 2 ? [{ k: "dd", n: "Вагоны дугуйн хосуудын Ø зөрүү", u: "мм", nom: 8, ok: [0, 40], side: 1, ref: REF.pte, tool: "Ø хэмжигч", d: 0 }] : [] })),
  ];
}
function partsB() {
  const pad = (i) => ({ k: "pad" + i, cls: "pad", n: "Тоормосны колодка", ru: "тормозная колодка (композиционная)", info: "Металл нуруутай композит колодка; дугуйн эргэлтийн гадаргууг үрж тоормосолно, чекаар башмакт бэхэлнэ. Гэмтэл: элэгдэл, хагарал.",
    dep: [i <= 2 ? "tri1" : "tri2"], dir: [i <= 2 ? -0.2 : 0.2, -0.55, 0], tool: { s: "Чека сугалагч", b: "Шинэ чека" }, fit: "Чека шинэ", repN: "Шинэ колодк",
    checks: [{ k: "th", n: "Колодкын зузаан", u: "мм", nom: 48, ok: [14, null], side: -1, ref: REF.pte, tool: "Шугам", d: 0 }] });
  const tri = (i) => ({ k: "tri" + i, cls: "tri", n: "Триангель", ru: "триангель с башмаками", info: "Хоёр колодкыг башмакаар барьж дугуйд шахна; цапфаараа хажуугийн рамын тавиурт тулж, өлгүүрээр өлгөгдөнө. Гэмтэл: ан цав, муруйлт, цапфын элэгдэл.",
    dep: ["sf1", "sf2"], dir: [0, -0.75, 0], tool: { s: "Хамгаалах тулгуур", b: "Хамгаалах тулгуур" }, fixN: "Цапфыг гагнаж сэргээх",
    checks: [ndt("nk", "Ан цав (НК)", REF.dr), wear("tr", "Цапфын элэгдэл", 2, 4, "Штангенциркуль")] });
  const wdg = (i) => ({ k: "wdg" + i, cls: "wdg", n: "Үрэлтийн шаантаг", ru: "фрикционный клин", info: "45°-ийн шаантаг; дам нурууны халаас ба рамын планкийн хооронд үрэлтээр пүршний хэлбэлзлийг унтраана. Гэмтэл: элэгдэл, хагарал.",
    dep: [i <= 2 ? "spr1" : "spr2"], dir: [[0.3, -0.3, 0.3, -0.3][i - 1], 0.6, 0],
    checks: [wear("w", "Гадаргуугийн элэгдэл", 3, 0, "Шаблон")] });
  const spr = (i) => ({ k: "spr" + i, cls: "spr", n: "Пүршний иж бүрдэл", ru: "рессорный комплект", info: "7 давхар (гадна ба дотор) цилиндр пүрш; дам нурууны ачааллыг хажуугийн рамд дамжуулна. Гэмтэл: суулт, хугарал, зэврэлт.",
    dep: [i === 1 ? "sf1" : "sf2"], dir: [0, 0.2, i === 1 ? -0.8 : 0.8], repN: "Пүрш солих",
    checks: [{ k: "h", n: "Чөлөөт өндөр", u: "мм", nom: 249, ok: [247, 256], side: -1, model: true, tool: "Шугам", d: 0 }, wear("dh", "Багц доторх өндрийн зөрүү", 4, 0, "Шугам", { nom: 1, d: 0 })] });
  const sf = (i) => ({ k: "sf" + i, cls: "sf", crit: true, n: "Хажуугийн рам", ru: "боковая рама", info: "Цутгамал ган рам: буксын нүхээр дугуйн хост, пүршний нүхээр пүрш ба дам нуруунд тулна. Аюултай бүс — буксын нүхний дотор булан R55. Ан цавтай бол гагнахгүй, солино.",
    dep: ["bol"], dir: [0, 0.15, i === 1 ? -1.2 : 1.2], tool: { s: "Кран", b: "Кран" }, fixN: "Планкийг гагнаж сэргээх", ...(i === 2 ? { repN: "Өөр рамаар тааруулж сонгох" } : {}),
    // хоёр рамын баазын зөрүү — хоёулаа салсны дараа нэг удаа (хоёр дахь рам дээр)
    checks: [ndt("nk", "Буксын нүхний R55 булан — ан цав", REF.dr), ...(i === 2 ? [{ k: "base", n: "Хоёр рамын баазын зөрүү", u: "мм", nom: 0.5, ok: [0, 2], side: 1, ref: REF.dr, tool: "Шаблон", d: 1 }] : []),
      { k: "op", n: "Буксын нүхний өргөн", u: "мм", nom: 336, ok: [335, 342], fix: [335, 350], side: 1, model: true, tool: "Штангенциркуль", d: 0 }] });
  const ws = (i) => ({ k: "ws" + i, cls: "ws", n: "Дугуйн хос букстай", ru: "колёсная пара с буксами", info: "РУ1Ш-957-Г дугуйн хос, хоёр буксаар хажуугийн рамд тулна; дэлгэрэнгүй хэмжилтийг «Дугуйн хос ба букс» ажлын байранд хийнэ.",
    dep: [], dir: [i === 1 ? 0.9 : -0.9, 0, 0], repN: "Хос солих",
    checks: i === 2 ? [{ k: "dd", n: "Нэг тэрэгний хосуудын Ø зөрүү", u: "мм", nom: 3, ok: [0, 20], side: 1, ref: REF.pte, tool: "Ø хэмжигч", d: 0 }] : [] });
  return [
    pad(1), pad(2), pad(3), pad(4),
    { k: "lev", n: "Босоо хөшүүрэг ба тэлэгч", ru: "вертикальные рычаги и распорка", info: "Цилиндрийн хүчийг хоёр триангельд хуваарилна; валик, втулкаар холбогдоно, шплинт шинэ. Гэмтэл: нүхний элэгдэл, ан цав.", dep: ["tri1", "tri2"], dir: [0, -1.0, 0],
      tool: { s: "Алх, шплинт сугалагч", b: "Шинэ шплинт" }, fit: "Шплинт шинэ", fixN: "Втулка солих", checks: [wear("gap", "Нүх ба валикийн завсар", 3, 6, "Щуп", { nom: 0.6 })] },
    tri(1), tri(2),
    { k: "shk", n: "Төв шон (шкворень)", ru: "шкворень", info: "Пятник ба подпятникийн төвд орж их бие, тэргийг хэвтээ чиглэлд холбоно; Ø55. Гэмтэл: муруйлт, элэгдэл, ан цав.", dep: ["opl"], dir: [0, 1.3, 0], checks: [wear("w", "Шкворены элэгдэл (Ø55)", 3, 0, "Штангенциркуль")] },
    { k: "opl", op: true, n: "Дам нурууг краноор өргөх", nb: "Дам нурууг пүрш дээр буулгах", info: "Рессорын дээд дам нурууг краноор өргөж шаантаг, пүршийг чөлөөлнө; буулгасны дараа шаантагны байрлалыг шалгана. Өргөсөн ачааны доор гар хийхгүй.",
      dep: ["wdg1", "wdg2", "wdg3", "wdg4"], lift: { bol: [0, 0.3, 0] }, tool: { s: "Кран, барьц", b: "Кран, шаблон" }, fixN: "Шаантаг, планк солих",
      checks: [{ k: "rise", n: "Шаантагны дээшлэлт (+) / доошлолт (−)", u: "мм", nom: 2, ok: [-12, 8], fix: [-24, 16], side: 0, on: "build", ref: REF.dr, tool: "Шаблон", d: 0 }] },
    wdg(1), wdg(2), wdg(3), wdg(4), spr(1), spr(2), sf(1), sf(2),
    { k: "bol", crit: true, n: "Рессорын дээд дам нуруу", ru: "надрессорная балка", info: "Цутгамал ган дам нуруу; подпятник (Ø302) ба скользуноор их биеийн ачааллыг авч пүршинд дамжуулна. Аюултай бүсэд ан цавтай бол солино.",
      dep: ["ws1", "ws2"], dir: [0, 0.75, 0], tool: { s: "Кран", b: "Кран" }, fixN: "Подпятникийг гагнаж сэргээх",
      checks: [ndt("nk", "Аюултай бүсийн ан цав", REF.dr), { k: "pd", n: "Подпятникийн диаметр", u: "мм", nom: 303, ok: [302, 308], fix: [302, 316], side: 1, model: true, tool: "Шаблон", d: 0 },
        { k: "pz", n: "Подпятникийн гүн", u: "мм", nom: 31, ok: [30, 36], fix: [30, 42], side: 1, model: true, tool: "Гүн хэмжигч", d: 0 }] },
    ws(1), ws(2),
  ];
}
function partsC() {
  const brg = (k, n, ru, dep) => ({ k, of: "box", n, ru, info: "Цилиндр роликт холхивч 130×250×80: гадна цагираг, ролик, сепаратор. Гэмтэл: хальсрал, хонхор, хэт халсан өнгө, сепараторын ан цав.", dep,
    dir: [k === "brf" ? 0.45 : 0.3, 0, 0], tool: { s: "Пресс", b: "Пресс" }, repN: "Холхивч солих",
    checks: [{ k: "rc", n: "Радиал завсар", u: "мм", nom: 0.12, ok: [0.09, 0.18], side: 1, model: true, tool: "Щуп", d: 2 }, { k: "vis", n: "Гадаргуу (хальсрал, хонхор, өнгө)", kind: "go", txt: ["Гэмтэлгүй", "Гэмтэлтэй"], ref: REF.bx, tool: "Нүдэн үзлэг, томруулагч" }] });
  return [
    { k: "icap", n: "Үзлэгийн таг", ru: "смотровая крышка", info: "Бэхэлгээний тагны голд 4 болт М12-оор бэхэлнэ; торцын бэхэлгээг үзэхэд авна. Жийргийг шинээр тавина.", dep: ["ccap"], dir: [0.55, 0, 0], tool: { s: "Түлхүүр S19", b: "Түлхүүр, шинэ жийрэг" }, fit: "4 × М12, жийрэг шинэ" },
    { k: "ccap", n: "Бэхэлгээний таг", ru: "крепительная крышка", info: "Буксын урд нүүрийг хааж, 4 болт М20-оор бэхэлнэ; тосыг хамгаалж, тоос орохоос сэргийлнэ.", dep: ["ecap"], dir: [0.45, 0, 0], tool: { s: "Түлхүүр S30", b: "Түлхүүр S30" }, fit: "4 × М20; тос ЛЗ-ЦНИИ 0.8–0.9 кг*" },
    { k: "ecap", n: "Торцын бэхэлгээ", ru: "торцевое крепление: шайба, болты М20, стопорная планка", info: "Тавган шайбыг 4 болт М20-оор тэнхлэгийн торцод бэхэлж холхивчийн дотор цагирагуудыг шахна; түгжих хавтанг шинээр тавина.", dep: ["box"], dir: [0.36, 0, 0],
      tool: { s: "Түлхүүр S30", b: "Момент түлхүүр" }, fit: "230–250 Н·м*, түгжих хавтан шинэ", fixN: "Тохируулах",
      checks: [{ k: "ax", n: "Тэнхлэг дагуух явалт", u: "мм", nom: 1.0, ok: [0.68, 1.38], fix: [0.4, 2.0], side: 0, on: "build", model: true, tool: "Индикатор", d: 2 }] },
    { k: "box", n: "Буксын их бие", ru: "корпус буксы", info: "Цутгамал их бие хоёр холхивчийн гадна цагирагийг барьж, хажуугийн рамаас ачаалал авна. Холхивчтойгоо нэгжээр сугалагчаар авна.", dep: ["irf"], dir: [0.3, 0, 0],
      tool: { s: "Сугалагч (съёмник)", b: "Сугалагч" }, repN: "Солих", checks: [{ k: "seat", n: "Холхивчийн суудлын Ø", u: "мм", nom: 250.02, ok: [250.0, 250.08], side: 1, model: true, tool: "Нутромер", d: 2 }, ndt("nk", "Их биеийн ан цав", REF.bx)] },
    brg("brf", "Урд холхивч", "передний подшипник 30-232726Е2М", ["brr"]), brg("brr", "Хойд холхивч", "задний подшипник 30-42726Е2М", []),
    { k: "irf", n: "Урд дотор цагираг, тулах цагираг", ru: "внутреннее кольцо переднего подшипника, упорное кольцо", info: "Хүзүүнд натягтай суусан; индукцийн халаагуураар 100–120 °C* халааж авна, суулгана.", dep: ["irr"], dir: [0.26, 0, 0],
      tool: { s: "Индукцийн халаагуур", b: "Индукцийн халаагуур 100–120 °C*" }, fit: "Халааж суулгана", checks: [{ k: "fit", n: "Суултын натяг", u: "мм", nom: 0.052, ok: [0.04, 0.065], side: -1, model: true, tool: "Микрометр", d: 3 }] },
    { k: "irr", n: "Хойд дотор цагираг", ru: "внутреннее кольцо заднего подшипника", info: "Хүзүүний арын хэсэгт натягтай суусан цагираг; халааж авна.", dep: ["lab"], dir: [0.2, 0, 0], tool: { s: "Индукцийн халаагуур", b: "Индукцийн халаагуур" }, fit: "Халааж суулгана",
      checks: [{ k: "vis", n: "Гадаргуу (хальсрал, ан цав)", kind: "go", txt: ["Гэмтэлгүй", "Гэмтэлтэй"], ref: REF.bx, tool: "Нүдэн үзлэг" }] },
    { k: "lab", n: "Лабиринт цагираг", ru: "лабиринтное кольцо", info: "Өмнөх суудалд халааж суулгаж, буксын арын лабиринт битүүмжлэлийг үүсгэнэ. Зөвхөн шаардлагатай үед авна.", dep: [], dir: [0.12, 0, 0], fit: "Халааж суулгана",
      checks: [{ k: "fit", n: "Суулт", kind: "go", txt: ["Чанга", "Суларсан"], model: true, tool: "Нүдэн үзлэг" }] },
    { k: "whl", fixed: true, crit: true, n: "Дугуйнууд", ru: "цельнокатаные колёса", info: "Цул цувимал дугуй, Ø957 (эргэлтийн тойргоор). Прокат, гребень хэтэрвэл обод хангалттай бол токарьдана, үгүй бол дугуйн хосыг солино.", fixN: "Токарьдах", repN: "Хос солих",
      checks: [{ k: "prk", n: "Прокат", u: "мм", nom: 1.5, ok: [0, 9], fix: [0, 16], fixModel: true, side: 1, ref: REF.pte, tool: "Абсолют шаблон", d: 1 },
        { k: "grb", n: "Гребенийн зузаан", u: "мм", nom: 32, ok: [24, 33], fix: [18, 33], fixModel: true, side: -1, ref: REF.pte, tool: "Абсолют шаблон", d: 1 },
        { k: "vpg", n: "Босоо зүсэгдэл", kind: "go", fix: true, ref: REF.pte, tool: "ВПГ шаблон" },
        { k: "plz", n: "Ползун", u: "мм", nom: 0.2, ok: [0, 1], fix: [0, 4], fixModel: true, side: 1, ref: REF.pte, tool: "Абсолют шаблон", d: 1 },
        { k: "obd", n: "Ободын зузаан", u: "мм", nom: 62, ok: [22, null], side: -1, ref: REF.pte, tool: "Толщиномер", d: 0 },
        { k: "run", n: "Эргэлтийн гадаргуугийн радиал цохилт", u: "мм", nom: 0.2, ok: [0, 0.5], fix: [0, 1.0], side: 1, on: "build", model: true, tool: "Индикатор", d: 2 }],
      rule: (v) => { if (!(v.obd >= 22)) return "rep"; const bad = v.prk > 9 || v.grb < 24 || v.grb > 33 || v.vpg !== 1 || v.plz > 1; if (!bad) return "ok"; return v.obd - (v.prk + 1) >= 24 ? "fix" : "rep"; } },
    { k: "axl", fixed: true, crit: true, n: "Тэнхлэг РУ1Ш", ru: "ось РУ1Ш", info: "Хүзүү Ø130, өмнөх суудал, дугуйн суудал. УЗД/МПК-аар ан цав шалгана; дотор талын зай ба дугуйн Ø зөрүүг хэмжинэ.", fixN: "Токарьдах", repN: "Дахин бүрдүүлэх",
      checks: [{ k: "ib", n: "Дугуйн дотор талын зай", u: "мм", nom: 1440, ok: [1437, 1443], side: 0, ref: REF.pte, tool: "Штихмас", d: 0 },
        { k: "dd", n: "Нэг тэнхлэгийн дугуйн Ø зөрүү", u: "мм", nom: 0.3, ok: [0, 1], fix: [0, 6], side: 1, ref: REF.pte, tool: "Ø хэмжигч", d: 1 },
        ndt("nk", "Тэнхлэгийн ан цав (УЗД/МПК)", REF.nk), { k: "jd", n: "Хүзүүний Ø130", u: "мм", nom: 130.045, ok: [130.025, 130.052], side: -1, model: true, tool: "Микрометр", d: 3 },
        { k: "rot", n: "Буксыг эргүүлэхэд жигд, дуугүй", kind: "go", fix: true, txt: ["Жигд", "Саатна, дуутай"], on: "build", ref: REF.bx, tool: "Гараар эргүүлэх" }] },
  ];
}
function partsD1() {
  return [
    { k: "chain", op: true, n: "Салгах хөшүүргийн гинжийг салгах", nb: "Гинжийг залгаж, уртыг тохируулах", info: "Салгах хөшүүргийн гинжийг өргөгчийн чихнээс салгана. Угсрахад гинжний сулыг тохируулж, механизм санамсаргүй салахгүйг шалгана.", dep: ["wb"], fixN: "Тохируулах",
      checks: [{ k: "sl", n: "Гинжний сул (унжилт)", u: "мм", nom: 25, ok: [15, 40], fix: [0, 60], side: 0, on: "build", model: true, tool: "Шугам", d: 0 }] },
    { k: "wb", n: "Шаантагны тулгуур болт, түгжих хавтан", ru: "болты, поддерживающие клин; запорная планка", info: "Хомутын шаантгийг доороос барих 2 болт М22* ба түгжих хавтан. Түгжих хавтанг шинээр тавина.", dep: ["wedge"], dir: [0, -0.35, 0.55], fit: "2 × М22*, түгжих хавтан шинэ", repN: "Шинээр солих",
      checks: [{ k: "th", n: "Резьб, түгжих хавтан", kind: "go", txt: ["Хэвийн", "Гэмтэлтэй"], model: true, tool: "Нүдэн үзлэг" }] },
    { k: "wedge", crit: true, n: "Зүтгэх хомутын шаантаг", ru: "клин тягового хомута", info: "Холбогчийн хвостовик ба зүтгэх хомутыг холбож зүтгэх хүчийг дамжуулна. Гэмтэл: муруйлт, элэгдэл, ан цав.", dep: ["body"], dir: [0, -0.8, 0],
      checks: [wear("bend", "Муруйлт", 3, 0, "Шугам"), { k: "th", n: "Зузаан (шинэ 32)", u: "мм", nom: 32, ok: [30, null], side: -1, model: true, tool: "Штангенциркуль", d: 1 },
        { k: "w", n: "Өргөн (шинэ 92)", u: "мм", nom: 92, ok: [88, null], side: -1, model: true, tool: "Штангенциркуль", d: 1 }, ndt("nk", "Ан цав (НК)", REF.cp)] },
    { k: "body", crit: true, n: "Автомат холбогч СА-3", ru: "корпус автосцепки СА-3 с механизмом", info: "Их бие механизмтайгаа (~200 кг) өргөгч, тэргэнцрээр авна; механизмыг «СА-3-ын механизм» ажлын байранд задална. Угсарсны дараа өндөр, унжилтыг шалгана.", dep: ["cbeam", "sup"], dir: [1.1, 0, 0],
      tool: { s: "Өргөгч, тэргэнцэр (~200 кг)", b: "Өргөгч, шаблон" }, fixN: "Тохируулах",
      checks: [{ k: "sag", n: "Толгойн унжилт (−) / өргөгдөлт (+)", u: "мм", nom: -2, ok: [-10, 3], fix: [-20, 8], side: 0, on: "build", ref: REF.cp, tool: "Шугам, шаблон", d: 0 },
        { k: "stop", n: "Упор — цохилтын розетка", u: "мм", nom: 75, ok: [60, 90], fix: [40, 110], side: 0, on: "build", ref: REF.cp, tool: "Шугам", d: 0 }] },
    { k: "cbeam", n: "Төвлөрүүлэгч дам нуруу, дүүжин өлгүүр", ru: "центрирующая балочка, маятниковые подвески", info: "Холбогчийн толгойг дунд байрлалд барьж, хажуу тийш хазайсны дараа буцаана. Гэмтэл: өлгүүр, тулах гадаргуугийн элэгдэл.", dep: [], dir: [0, -0.5, 0], fixN: "Гагнаж сэргээх (наплавка)",
      checks: [wear("w", "Элэгдэл", 3, 6, "Штангенциркуль")] },
    { k: "sup", n: "Тулгуур хавтан", ru: "поддерживающая планка", info: "Хребтовая балкын доор 8 болтоор бэхэлж, шингээгч аппарат ба хомутыг доороос барина.", dep: ["plate"], dir: [0, -0.55, 0], fit: "8 болт", fixN: "Гагнаж сэргээх (наплавка)",
      checks: [wear("w", "Элэгдэл", 3, 6, "Штангенциркуль")] },
    { k: "plate", n: "Тулах хавтан", ru: "упорная плита", info: "Хвостовик ба шингээгч аппаратын хооронд: шахахад хвостовикийн хүчийг аппаратад, зүтгэхэд аппаратын хүчийг урд упорт дамжуулна.", dep: ["gear"], dir: [0, -0.75, 0], fixN: "Гагнаж сэргээх (наплавка)",
      checks: [wear("w", "Элэгдэл", 3, 6, "Штангенциркуль")] },
    { k: "gear", n: "Шингээгч аппарат Ш-1-ТМ", ru: "поглощающий аппарат Ш-1-ТМ", info: "Пүрш ба үрэлтийн шаантгаар цохилт, зүтгэлтийн энергийг шингээнэ; явалт 70 мм. Гэмтэл: их биеийн ан цав, суулт.", dep: ["yoke"], dir: [0, -0.95, 0], tool: { s: "Тусгай тэргэнцэр", b: "Тусгай тэргэнцэр" }, fixN: "Жийрэг тавих",
      checks: [ndt("nk", "Их биеийн ан цав", "", { model: true }), { k: "set", n: "Суулт (урт багассан)", u: "мм", nom: 1, ok: [0, 5], fix: [0, 10], side: 1, model: true, tool: "Шугам", d: 0 }] },
    { k: "yoke", crit: true, n: "Зүтгэх хомут", ru: "тяговый хомут", info: "Шингээгч аппаратыг хүрээлж, зүтгэх хүчийг шаантгаар дамжуулна. Ан цавтай бол солино.", dep: [], dir: [0, -1.15, 0], checks: [ndt("nk", "Ан цав (НК)", REF.cp)] },
    { k: "end", fixed: true, n: "Вагоны төгсгөл (рам)", ru: "хребтовая и концевая балки, ударная розетка, упоры", info: "Хребтовая балкын төгсгөл: урд, арын упорын хооронд шингээгч аппарат; концевая балка ба цохилтын розетка. Ойрын ханыг сургалтын зорилгоор авсан." },
  ];
}
function partsD2() {
  const g940 = (k, n) => ({ k, n, kind: "go", on: "build", ref: REF.cp, tool: "Шаблон 940р" });
  return [
    { k: "bolt", n: "Валикийн бэхэлгээний болт", ru: "болт крепления валика подъёмника", info: "Өргөгчийн валикийг их биед түгжинэ (М10*). Гэмтэл: резьб, шплинт.", dep: ["val"], dir: [0, -0.25, 0.3], repN: "Шинэ болт", checks: [{ k: "th", n: "Резьб, шплинт", kind: "go", txt: ["Хэвийн", "Гэмтэлтэй"], model: true, tool: "Нүдэн үзлэг" }] },
    { k: "val", n: "Өргөгчийн валик", ru: "валик подъёмника", info: "Салгах хөшүүргээс өргөгчийг эргүүлнэ. Гэмтэл: муруйлт, дөрвөлжин хэсгийн элэгдэл.", dep: ["lock"], dir: [0, 0, 0.6], checks: [wear("b", "Муруйлт", 1, 0, "Шугам", { nom: 0.2 })] },
    { k: "lock", n: "Түгжээ", ru: "замок", info: "Холбогдсон үед зевийн дотор түгжинэ; доод дохионы улаан хошуу холбосон үед харагдахгүй. Хамгаалагчтайгаа гарна.", dep: ["lh"], dir: [0.1, 0.42, 0.05], fixN: "Гагнаж сэргээх (наплавка)",
      checks: [wear("w", "Түгжих гадаргуугийн элэгдэл", 3, 6, "Штангенциркуль")] },
    { k: "pred", of: "lock", n: "Өөрөө салахаас хамгаалагч", ru: "предохранитель замка от саморасцепа", info: "Түгжээ дээр өлгөгдөж, холбоо санамсаргүй салахаас хамгаална. Гэмтэл: муруйлт, өлгүүрийн элэгдэл.", dep: [], dir: [0.12, 0.18, 0], repN: "Шинээр солих",
      checks: [{ k: "g", n: "Муруйлт, элэгдэл", kind: "go", model: true, tool: "Шаблон" }] },
    { k: "lh", n: "Түгжээ баригч", ru: "замкодержатель", info: "Сарвуугаараа түгжээг салсан байрлалд барьж, эсрэг жингээрээ буцна.", dep: ["lift"], dir: [0.05, 0.34, -0.12], fixN: "Гагнаж сэргээх (наплавка)", checks: [wear("w", "Сарвууны элэгдэл", 3, 6, "Штангенциркуль")] },
    { k: "lift", n: "Өргөгч", ru: "подъёмник замка", info: "Валикаар эргэж түгжээг өргөн, холбоог салгана; хуруунуудаар түгжээ баригчийг түлхэнэ.", dep: [], dir: [0, 0.26, 0.14], fixN: "Гагнаж сэргээх (наплавка)", checks: [wear("w", "Хурууны элэгдэл", 2, 4, "Штангенциркуль")] },
    { k: "head", fixed: true, crit: true, n: "Холбогчийн толгой", ru: "голова корпуса: зев, большой и малый зубья", info: "Том ба жижиг шүд, зев (ам), цохилтын хана. Механизмын хөндийн дээд ханыг сургалтын зорилгоор авсан. Угсарсны дараа шаблон 940р-ээр шалгана.",
      checks: [ndt("nk", "Их бие, шүдний ан цав", REF.cp), g940("kon", "Холболтын хэлбэр (контур)"), g940("zev", "Амны өргөн"), g940("mz", "Жижиг шүдний урт"), g940("bz", "Том шүд — цохилтын ханын зай")] },
    { k: "mech", fixed: true, n: "Хвостовик ба механизмын үйлчлэл", ru: "хвостовик; проверка механизма шаблоном 940р", info: "Хвостовик — шаантагны нүхтэй. Угсарсны дараа механизмын үйлчлэлийг шаблон 940р-ээр шалгана.",
      checks: [ndt("nk", "Хвостовикийн ан цав", REF.cp), g940("lt", "Түгжээний зузаан"), g940("sr", "Өөрөө салахаас хамгаалах үйлчлэл"), g940("rs", "Салсан байрлалд барих"), g940("sg", "Дохионы хошуу харагдахгүй (холбосон)")] },
  ];
}
function partsE() {
  return [
    { k: "rel", op: true, n: "Магистралийг хааж, агаар гаргах", nb: "Агаар өгч, холболтын нягтралыг шалгах", info: "Төгсгөлийн кран, салгах кранг хааж нөөцийн сав, цилиндрээс агаарыг бүрэн гаргасны дараа хэрэгслийг салгана. Даралтын туршилт — «Вагоны агаарын тоормос» лабд.",
      dep: ["hose", "dmg", "ar", "sa", "res"], tool: { s: "Гаргах хавхлагын татуурга", b: "Агаарын эх үүсвэр, саван уусмал" }, fixN: "Холболтыг чангалах",
      checks: [{ k: "leak", n: "Холболтын нягтрал (саван уусмалаар)", kind: "go", fix: true, txt: ["Нягт", "Агаар алдана"], on: "build", ref: REF.br, tool: "Саван уусмал" }] },
    { k: "hose", n: "Холбох хоолой Р17Б", ru: "соединительный рукав Р17Б", info: "Вагон хоорондын магистралийг холбоно: резин хоолой, холбох толгой, жийрэг. Гэмтэл: ан цав, хавдалт, жийргийн элэгдэл, хугацаа хэтэрсэн.", dep: ["cock"], dir: [0.45, -0.2, 0], repN: "Шинэ хоолой",
      checks: [{ k: "vis", n: "Резин, толгой, жийрэг", kind: "go", txt: ["Хэвийн", "Гэмтэлтэй"], ref: REF.br, tool: "Нүдэн үзлэг" }] },
    { k: "cock", n: "Төгсгөлийн кран №190", ru: "концевой кран №190", info: "Магистралийн төгсгөлийг хаана, нээнэ; бариул магистралийн дагуу — нээлттэй. Стендэд нягтрал, бариулын түгжээг шалгана.", dep: [], dir: [0.35, -0.25, 0.15], checks: [stand("st", "Стендийн туршилт (нягтрал, бариул)")] },
    { k: "dmg", n: "Агаар хуваарилагчийн гол хэсэг №483", ru: "главная часть воздухораспределителя №483", info: "Тоормослох, суллах горимыг удирдана; хоёр камерт савны нүүрэнд 4 болтоор бэхэлнэ. Төлөвлөгөөт засварт төлөвөөс үл хамааран авч АКП-д шалгана.", dep: ["dm"], dir: [-0.35, -0.25, 0.3],
      fixN: "АКП-д засварлах", checks: [stand("st", "Стендийн туршилт (АКП)", { fix: true })] },
    { k: "dm", n: "Агаар хуваарилагчийн магистралийн хэсэг №483", ru: "магистральная часть воздухораспределителя №483", info: "Магистралийн даралтын өөрчлөлтийг мэдэрч гол хэсгийг удирдана; хоёр камерт савны эсрэг нүүрэнд бэхэлнэ.", dep: ["cut"], dir: [0.3, -0.25, 0.3],
      fixN: "АКП-д засварлах", checks: [stand("st", "Стендийн туршилт (АКП)", { fix: true })] },
    { k: "cut", n: "Салгах кран №372", ru: "разобщительный кран №372", info: "Магистралаас агаар хуваарилагч руу орох салаа хоолойг хаана; гэмтэлтэй тоормостой вагоныг унтраахад хэрэглэнэ.", dep: [], dir: [0, 0.05, 0.35], checks: [stand("st", "Стендийн туршилт (нягтрал)")] },
    { k: "ar", n: "Авторежим №265А-1", ru: "авторежим №265А-1", info: "Вагоны ачааллаас хамаарч цилиндрийн даралтыг автоматаар тохируулна; түлхүүрээр тэрэгний контакт хавтанд тулна.", dep: [], dir: [0, -0.35, 0.45], fixN: "Тохируулах",
      checks: [stand("st", "Стендийн туршилт"), { k: "gap", n: "Түлхүүр ба контакт хавтангийн завсар", u: "мм", nom: 1.5, ok: [0, 3], fix: [0, 10], side: 1, on: "build", ref: REF.br, tool: "Щуп", d: 1 }] },
    { k: "sa", n: "Авторегулятор №574Б", ru: "авторегулятор рычажной передачи №574Б", info: "Колодк элэгдэхэд хөшүүргийн дамжуулгын уртыг автоматаар тохируулж штокийн гаралтыг тогтмол барина. «А» хэмжээг угсарсны дараа хэмжинэ.", dep: ["hl"], dir: [0.2, -0.3, 0.45],
      fixN: "Тохируулах", checks: [stand("st", "Стендийн туршилт"), { k: "a", n: "«А» хэмжээ (хамгаалах хоолой — тэмдэг)", u: "мм", nom: 560, ok: [500, null], fix: [150, null], side: -1, on: "build", ref: REF.br, tool: "Хэмжих шугам", d: 0 }] },
    { k: "hl", n: "Хэвтээ хөшүүрэг", ru: "горизонтальный рычаг", info: "Цилиндрийн штокийн хүчийг авторегулятор ба татуургаар тэрэгний хөшүүрэгт дамжуулна; валик, шплинтээр холбогдоно.", dep: ["cyl"], dir: [0.3, -0.3, 0], fit: "Шплинт шинэ", fixN: "Втулка солих",
      checks: [wear("gap", "Нүх ба валикийн завсар", 3, 6, "Щуп", { nom: 0.6 })] },
    { k: "cyl", n: "Тоормосны цилиндр №188Б", ru: "тормозной цилиндр №188Б (Ø356)", info: "Агаарын даралтыг поршень, штокоор хүч болгож хөшүүргийн дамжуулгад өгнө; буцаах пүрштэй. Стендэд нягтрал, пүршийг шалгана.", dep: [], dir: [0, -0.35, -0.45],
      fixN: "Манжет, тос солих", checks: [stand("st", "Стендийн туршилт (нягтрал, пүрш)", { fix: true })] },
    { k: "res", n: "Нөөцийн сав 78 л", ru: "запасный резервуар Р7-78", info: "Тоормослоход цилиндрт өгөх агаарыг хадгална; 2 хомутаар рамд бэхэлнэ. Гэмтэл: хонхойлт, зэврэлт, туршилтын хугацаа хэтэрсэн.", dep: [], dir: [-0.4, -0.3, 0.35], repN: "Солих",
      checks: [{ k: "vis", n: "Гаднах байдал, туршилтын тамга", kind: "go", txt: ["Хэвийн", "Гэмтэлтэй"], model: true, tool: "Нүдэн үзлэг" }] },
    { k: "frame", fixed: true, n: "Рам ба тоормосны магистраль", ru: "рама, тормозная магистраль, двухкамерный резервуар", info: "Магистраль (Ø32), салаа хоолой, хоёр камерт сав (агаар хуваарилагчийн суурь), хэрэгслийн бэхэлгээ. Сургалтын загварт вагоны нэг төгсгөлийг үзүүлэв.",
      checks: [{ k: "mag", n: "Магистраль: бэхэлгээ, хонхойлт", kind: "go", txt: ["Хэвийн", "Гэмтэлтэй"], ref: REF.br, tool: "Нүдэн үзлэг" },
        { k: "fix", n: "Хэрэгслийн бэхэлгээ, хомут", kind: "go", fix: true, txt: ["Чанга", "Суларсан"], on: "build", ref: REF.br, tool: "Түлхүүр, нүдэн үзлэг" }] },
  ];
}

/* ======================= лаборатори ======================= */
function wagon(X) {
  const SG = window.SGPro, KA = window.SGProAsm;
  if (!SG || !SG.view || !KA) throw new Error("3D үзүүлэгч ачаалагдсангүй");
  const TITLE = "Хагас вагон 12-132: бүтэц, задлах ба угсрах";
  const V = SG.view(X, { title: TITLE, bg: ["#5c8ca6", "#21455a"], pattern: SG.pattern && SG.pattern.blueprint });
  const T = V.THREE, K = kit(V), MT = mats(V), lo = V.quality === "lo";
  const labels = [];
  const label = (text, parent, pos, o = {}) => { const a = new T.Object3D(); a.position.set(pos[0], pos[1], pos[2]); parent.add(a); const l = V.label(text, a, Object.assign({ group: "wl", size: 0.05, off: [0, 0.2, 0] }, o)); labels.push(l); return l; };
  // дэлхийн байрлалаар шошго: obj дотор (obj хөдлөхөд дагана)
  const labelW = (text, obj, world, o) => { obj.updateMatrixWorld(true); const p = obj.worldToLocal(new T.Vector3(world[0], world[1], world[2])); return label(text, obj, [p.x, p.y, p.z], o); };
  const pick0 = (g) => { g.traverse((m) => { m.userData.noPick = true; }); return g; };
  let hook = null, flags = null, chainP = null;
  const jacks = [], rods = [], cocks = [];

  const SCOPES = [
    { k: "A", n: "Вагон", y: FLOOR, dir: [0.85, 0.42, 1], area: { x: [-3, 3], z: [2.6, 4.6] },
      views: [{ k: "car", n: "Вагон", c: [0, 1.75, 0], h: [7.0, 1.75, 1.6], dir: [0.85, 0.42, 1] }, { k: "bogie", n: "Тэрэг ба рам", c: [4.4, 0.8, 0], h: [1.8, 0.7, 1.7], dir: [0.6, 0.3, 1] }],
      make(g) {
        g.add(pick0(track(K, MT, V, -10.6, 10.6)));
        const car = new T.Group(); car.name = "car"; const b = new K.Bag(); carInto(K, MT, b); b.bake(car);
        for (const s of [-1, 1]) { const c = couplerWhole(K, MT); c.position.set(s * 6.63, 1.06, 0); if (s < 0) c.rotation.y = Math.PI; car.add(c); }
        const rodG = new T.Group(); rodG.name = "rod";
        for (const s of [-1, 1]) { const p = new T.Group(); p.position.set(s * 3.05, 0.85, 0.06); const rb = new K.Bag(); rb.add(MT.paint, K.tube([[0, 0, 0], [s * 0.6, -0.07, 0], [s * 1.15, -0.13, 0]], 0.014, 10, 6)); rb.bake(p); rodG.add(p); rods.push({ p, s }); }
        car.add(rodG);
        const airG = new T.Group(); airG.name = "air";
        for (const s of [-1, 1]) { const p = new T.Group(); p.position.set(s * (HL + 0.2), 0.98, 0.37); const hb = new K.Bag(); hb.add(MT.red, K.box(0.025, 0.2, 0.03).translate(0, -0.1, 0)); hb.add(MT.red, K.cyl(0.02, 0.02, 0.03, 10).translate(0, -0.2, 0)); hb.bake(p); airG.add(p); cocks.push(p); }
        car.add(airG);
        const lab = (t, p, o) => label(t, car, p, o);
        lab("Төв дам нуруу (хребтовая)", [-2.7, 0.92, 0], { off: [0, -0.35, 0] }); lab("Шкворнийн дам нуруу (шкворневая)", [BX, 1.0, 1.2]); lab("Төгсгөлийн дам нуруу (концевая)", [HL - 0.1, 1.2, -1.2]);
        lab("Хөндлөн дам нуруу (поперечная)", [1.6, 1.08, 1.0], { off: [0, -0.3, 0] }); lab("Доод хүрээ (нижняя обвязка)", [-1.0, 1.15, 1.5], { off: [0, -0.35, 0] }); lab("Тулгуур (стойка)", [-2.24, 2.6, 1.56]);
        lab("Дээд бүслүүр", [0.5, 3.48, 1.5]); lab("Шалны люк (14)", [-1.6, 1.33, 1.2], { off: [0, -0.4, 0.2] }); lab("Төв тулгуур (пятник)", [-BX, 0.86, 0.15], { off: [0, -0.3, 0.3] });
        lab("Хажуугийн тулгуур (скользун)", [-BX, 0.93, 0.76], { off: [0, 0.3, 0.3] }); lab("Автомат холбогч СА-3", [HL + 0.45, 1.12, 0]); lab("Цохилтын розетка", [HL + 0.08, 1.28, 0.2], { off: [0, 0.3, 0] });
        lab("Төгсгөлийн хана", [HL - 0.1, 2.8, 0.6]); lab("Гар тоормос", [HL + 0.05, 2.35, -0.95]); lab("Тоормосны цилиндр", [1.2, 0.86, -0.5], { off: [0, -0.3, -0.3] }); lab("Нөөцийн сав", [-1.5, 0.86, 0.62], { off: [0, -0.35, 0.3] });
        const out = { car, rod: rodG, air: airG };
        for (const [k, x] of [["bg1", BX], ["bg2", -BX]]) { const bg = bogieWhole(K, MT, V, true); bg.position.x += x; out[k] = bg; labelW(k === "bg1" ? "Тэрэг 18-100" : "Дугуйн хос РУ1Ш-957-Г", bg, [x + (k === "bg1" ? 0 : AX), 0.85, 1.3]); }
        const jg = new T.Group(); jg.name = "jack";
        for (const x of [-4.95, 4.95]) for (const s of [-1, 1]) {
          const j = new T.Group(); j.position.set(x, FLOOR, s * 1.45); const jb = new K.Bag(); jb.add(MT.yellow, K.cyl(0.13, 0.17, 0.62, 18).translate(0, 0.31, 0)); jb.add(MT.paint, K.box(0.06, 0.05, 0.3).translate(0.16, 0.12, 0)); jb.bake(j);
          const ram = new T.Group(); const rb = new K.Bag(); rb.add(MT.steel, K.cyl(0.075, 0.075, 1.2, 16).translate(0, -0.6, 0)); rb.add(MT.steel, K.cyl(0.11, 0.11, 0.04, 16).translate(0, -0.02, 0)); rb.bake(ram);
          ram.position.y = 1.1 - FLOOR; j.add(ram); jg.add(j); jacks.push(ram);
        }
        g.add(jg); out.jack = jg;
        flags = new T.Group(); flags.name = "flags";
        for (const s of [-1, 1]) { const f = new T.Group(); f.position.set(s * 9.6, FLOOR, 1.6); const fb = new K.Bag(); fb.add(MT.paint, K.cyl(0.02, 0.02, 1.4, 8).translate(0, 0.7, 0)); fb.bake(f);
          const pnl = new T.Group(); pnl.position.y = 1.38; const pb = new K.Bag(); pb.add(MT.red, K.box(0.02, 0.36, 0.42).translate(0, -0.2, 0.22)); pb.bake(pnl); pnl.rotation.x = Math.PI / 2; f.add(pnl); f.userData.pnl = pnl; flags.add(f); }
        g.add(pick0(flags));
        return out;
      },
      parts: partsA() },
    { k: "B", n: "Тэрэг 18-100", y: FLOOR, dir: [0.75, 0.55, 1], area: { x: [-2.6, 2.6], z: [1.75, 5.0] },
      views: [{ k: "bogie", n: "Тэрэг 18-100", c: [0, 0.48, 0], h: [1.35, 0.5, 1.3], dir: [0.75, 0.55, 1] }, { k: "spring", n: "Пүрш ба шаантаг", c: [0, 0.55, 1.0], h: [0.42, 0.3, 0.32], dir: [0.3, 0.3, 1] },
        { k: "brake", n: "Тоормосны хөшүүрэг", c: [0, 0.45, 0], h: [0.95, 0.35, 1.0], dir: [0.3, 1.25, 0.5] }],
      make(g) {
        g.add(pick0(track(K, MT, V, -1.9, 1.9)));
        const P = bogieParts(K, MT, V, lo);
        const hb = new K.Bag(); hb.add(MT.yellow, K.torus(0.06, 0.014, 6, 18, 1.5 * Math.PI).translate(0, 1.18, 0)); hb.add(MT.steel, K.cyl(0.012, 0.012, 1.4, 8).translate(0, 1.95, 0));
        for (const s of [-1, 1]) hb.add(MT.steel, K.tube([[0, 1.15, 0], [0, 0.98, s * 0.35], [0, 0.8, s * 0.62]], 0.008, 10, 6));
        hook = new T.Group(); hb.bake(hook); hook.visible = false; g.add(pick0(hook));
        labelW("Хажуугийн рам", P.sf2, [-0.9, 0.8, JZ + 0.08]); labelW("Рессорын дээд дам нуруу", P.bol, [0, 0.8, 0.45]); labelW("Төв тулгуурын суурь (подпятник)", P.bol, [0, 0.83, 0.12], { off: [0, 0.32, 0] });
        labelW("Хажуугийн тулгуур (скользун)", P.bol, [0, 0.89, 0.76]); labelW("Пүршний иж бүрдэл", P.spr2, [0.095, 0.45, JZ + 0.18], { off: [0, -0.32, 0.25] }); labelW("Үрэлтийн шаантаг", P.wdg3, [0.19, 0.7, JZ + 0.1], { off: [0.15, 0.25, 0.2] });
        labelW("Төв шон (шкворень)", P.shk, [0, 0.95, 0]); labelW("Дугуйн хос", P.ws1, [AX, 0.95, 0.5]); labelW("Букс", P.ws2, [-AX, 0.66, 1.03]); labelW("Тоормосны триангель", P.tri1, [0.33, 0.47, -0.45], { off: [0, -0.3, 0] });
        labelW("Тоормосны колодка", P.pad2, [0.42, 0.48, 0.785], { off: [0, -0.32, 0.15] }); labelW("Босоо хөшүүрэг", P.lev, [-0.12, 0.2, 0], { off: [0, -0.3, 0] });
        return P;
      },
      parts: partsB() },
    { k: "C", n: "Дугуйн хос ба букс", y: FLOOR, dir: [0.75, 0.5, 1], area: { x: [-1.6, 1.6], z: [0.8, 2.8] },
      views: [{ k: "box", n: "Букс", c: [0.05, WR, 0], h: [0.55, 0.42, 0.42], dir: [0.9, 0.55, 1] }, { k: "ws", n: "Дугуйн хос", c: [-0.9, 0.5, 0], h: [1.3, 0.55, 0.55], dir: [0.35, 0.35, 1] }],
      make(g) {
        const tr = track(K, MT, V, -0.7, 0.7, true); tr.position.x = -0.9; g.add(pick0(tr));
        const P = boxNode(K, MT, V); g.add(pick0(P.far)); delete P.far;
        g.add(P.box); for (const k of ["brf", "brr"]) { P.box.updateMatrixWorld(true); P[k].updateMatrixWorld(true); P.box.attach(P[k]); }
        labelW("Буксын их бие", P.box, [0.12, WR + 0.17, -0.12]); labelW("Урд холхивч", P.brf, [0.17, WR - 0.1, 0.1], { off: [0.1, -0.3, 0.2] }); labelW("Хойд холхивч", P.brr, [0.08, WR - 0.1, 0.1], { off: [-0.05, -0.38, 0.2] });
        labelW("Бэхэлгээний таг", P.ccap, [0.24, WR + 0.12, 0.12]); labelW("Үзлэгийн таг", P.icap, [0.3, WR, 0.06], { off: [0.12, 0.2, 0.05] }); labelW("Лабиринт цагираг", P.lab, [0, WR - 0.1, 0.05], { off: [-0.1, -0.4, 0.2] });
        labelW("Сэрвээ (гребень)", P.whl, [-0.17, WR - 0.5, 0.06], { off: [0.1, -0.12, 0.25] }); labelW("Эргэлтийн гадаргуу", P.whl, [-0.1, WR, 0.478], { off: [0.15, 0.1, 0.25] }); labelW("Обод", P.whl, [-1.62, WR + 0.44, 0.1]);
        labelW("Тэнхлэгийн хүзүү (шейка) 130 мм", P.axl, [0.06, WR + 0.065, 0], { off: [0, 0.42, 0] }); labelW("Дугуйн диск", P.whl, [-0.15, WR + 0.3, 0.1], { off: [0, 0.2, 0.2] });
        return P;
      },
      parts: partsC() },
    { k: "D1", n: "Автомат холбогчийн төхөөрөмж", y: FLOOR, dir: [0.55, 0.3, 1], area: { x: [-1.7, 1.5], z: [1.3, 3.6] },
      views: [{ k: "cpl", n: "Автомат холбогч", c: [-0.35, 1.05, 0], h: [1.0, 0.35, 0.5], dir: [0.55, 0.3, 1] }, { k: "gear", n: "Шингээгч аппарат", c: [-0.7, 1.03, 0], h: [0.5, 0.25, 0.3], dir: [0.15, 0.22, 1] }],
      make(g) {
        const P = endNode(K, MT), cpl = couplerWhole(K, MT); cpl.position.set(0.2, 1.06, 0); P.body = cpl;
        const ch = new T.Group(); ch.name = "chain"; const lb = new K.Bag(); lb.add(MT.paint, K.cylZ(0.014, 1.2, 8).translate(0.1, 1.38, 0.65)); lb.add(MT.paint, K.box(0.03, 0.03, 0.18).translate(0.1, 1.38, 1.24)); lb.bake(ch);
        const piv = new T.Group(); piv.position.set(0.1, 1.38, 0.06); const cb = new K.Bag(); cb.add(MT.steel, K.tube([[0, 0, 0], [0.1, -0.12, -0.02], [0.17, -0.27, -0.04]], 0.008, 10, 6)); cb.bake(piv); ch.add(piv); chainP = piv;
        g.add(ch); P.chain = ch;
        labelW("Цохилтын розетка", P.end, [0.06, 1.3, 0.25], { off: [0, 0.3, 0.1] }); labelW("Урд тулгуур (упор)", P.end, [-0.5, 1.16, -0.17], { off: [0, 0.35, 0.3] }); labelW("Арын тулгуур (упор)", P.end, [-1.1, 1.16, -0.17], { off: [0, 0.35, 0.3] });
        labelW("Төгсгөлийн дам нуруу (концевая)", P.end, [-0.13, 1.33, -0.9]); labelW("Төв дам нуруу (хребтовая)", P.end, [-1.6, 1.21, 0]); labelW("Шингээгч аппарат Ш-1-ТМ", P.gear, [-0.79, 1.17, 0.1], { off: [0, 0.32, 0.25] });
        labelW("Зүтгэх хомут", P.yoke, [-0.95, 0.925, 0.06], { off: [0, -0.3, 0.25] }); labelW("Шаантаг", P.wedge, [-0.3, 0.88, 0.04], { off: [0.1, -0.25, 0.25] }); labelW("Салгах хөшүүрэг", ch, [0.1, 1.38, 1.0]);
        return P;
      },
      parts: partsD1() },
    { k: "D2", n: "СА-3-ын механизм", y: 0.85, dir: [0.55, 0.85, 0.9], area: { x: [-0.75, 0.75], z: [0.34, 0.86] },
      views: [{ k: "sa3", n: "СА-3", c: [0.0, 1.05, 0.15], h: [0.55, 0.2, 0.45], dir: [0.55, 0.85, 0.9] }, { k: "mech", n: "Механизм", c: [0.24, 1.03, 0], h: [0.14, 0.12, 0.14], dir: [0.3, 1.0, 0.5] }],
      make(g) {
        const bb = new K.Bag(); bb.add(MT.top, K.box(1.6, 0.05, 1.2).translate(0, 0.825, 0.28)); for (const x of [-0.72, 0.72]) for (const z of [-0.26, 0.82]) bb.add(MT.bench, K.box(0.06, 0.8, 0.06).translate(x, 0.4, z));
        bb.add(MT.bench, K.box(0.12, 0.12, 0.24).translate(-0.25, 0.91, 0)); bb.add(MT.bench, K.box(0.12, 0.07, 0.3).translate(0.3, 0.885, 0));
        const bench = new T.Group(); bb.bake(bench); g.add(pick0(bench));
        const P = couplerParts(K, MT, false), off = new T.Vector3(0.12, 1.07, 0);
        for (const k in P) P[k].position.add(off);
        labelW("Том шүд", P.head, [0.4, 1.07, -0.16], { off: [0.1, 0.25, -0.1] }); labelW("Жижиг шүд", P.head, [0.41, 1.07, 0.12], { off: [0.1, 0.25, 0.1] }); labelW("Зев (ам)", P.head, [0.33, 1.07, 0.02], { off: [0.2, 0.18, 0] });
        labelW("Сүүл (хвостовик)", P.mech, [-0.25, 1.17, 0]); labelW("Түгжээ", P.lock, [0.27, 1.13, 0.02], { off: [0, 0.2, 0.05] }); labelW("Түгжээ баригч", P.lh, [0.2, 1.1, -0.05], { off: [-0.05, 0.22, -0.1] });
        labelW("Өргөгч", P.lift, [0.2, 0.97, 0.01], { off: [0, -0.16, 0.18] }); labelW("Өргөгчийн валик", P.val, [0.2, 0.97, 0.2], { off: [0, -0.14, 0.15] });
        return P;
      },
      parts: partsD2() },
    { k: "E", n: "Тоормосны тоноглол", y: FLOOR, dir: [0.45, 0.2, 1], area: { x: [-1.7, 2.6], z: [1.35, 3.4] },
      views: [{ k: "brk", n: "Тоормосны тоноглол", c: [0.6, 0.85, 0.1], h: [2.6, 0.5, 0.9], dir: [0.45, 0.2, 1] }, { k: "dist", n: "Агаар хуваарилагч", c: [-0.45, 0.85, 0.65], h: [0.5, 0.25, 0.3], dir: [0.25, 0.15, 1] }],
      make(g) {
        const P = brakeNode(K, MT);
        labelW("Тоормосны магистраль", P.frame, [0.9, 0.98, 0.33], { off: [0, -0.3, 0.2] }); labelW("Хоёр камерт сав", P.frame, [-0.4, 0.97, 0.75], { off: [0, 0.25, 0.2] });
        labelW("Агаар хуваарилагч №483", P.dmg, [-0.62, 0.95, 0.86], { off: [-0.1, 0.3, 0.2] }); labelW("Нөөцийн сав", P.res, [-1.3, 0.75, 0.87], { off: [0, -0.3, 0.2] });
        labelW("Тоормосны цилиндр", P.cyl, [0, 0.82, -0.3], { off: [0, -0.35, 0.3] }); labelW("Авторегулятор №574Б", P.sa, [1.4, 0.82, 0.05], { off: [0, -0.3, 0.3] }); labelW("Ачааллын авторежим", P.ar, [1.9, 0.86, 0.83], { off: [0, 0.3, 0.2] });
        labelW("Салгах кран", P.cut, [-0.4, 0.99, 0.6], { off: [0.1, 0.3, 0.15] }); labelW("Төгсгөлийн кран", P.cock, [2.8, 0.98, 0.37], { off: [0, 0.3, 0.2] }); labelW("Холбох хоолой", P.hose, [3.15, 0.6, 0.31], { off: [0.1, -0.3, 0.2] });
        labelW("Хэвтээ хөшүүрэг", P.hl, [0.56, 0.82, -0.6], { off: [0, -0.3, 0] });
        return P;
      },
      parts: partsE() },
  ];
  // ажилбарын дүрслэл (run(t)): 0 — угсарсан, 1 — хийгдсэн
  const opRun = {
    air: (t) => { for (const c of cocks) c.rotation.z = (c.position.x > 0 ? 1 : -1) * t * Math.PI / 2; if (flags) for (const f of flags.children) f.userData.pnl.rotation.x = (1 - t) * Math.PI / 2; },
    rod: (t) => { for (const r of rods) r.p.rotation.z = -r.s * t * 0.5; },
    jack: (t) => { for (const r of jacks) r.position.y = 1.1 - FLOOR + 0.48 * t; },
    opl: (t) => { if (!hook) return; hook.visible = t > 0.01; hook.position.y = 0.3 * t; },
    chain: (t) => { if (chainP) chainP.rotation.x = -t * 1.1; },
  };
  for (const S of SCOPES) for (const p of S.parts) if (p.op && opRun[p.k]) p.run = opRun[p.k];

  let xr = false, A = null, mode = "view";
  const applyXr = () => { MT.wall.transparent = xr; MT.wall.opacity = xr ? 0.18 : 1; MT.wall.depthWrite = !xr; MT.wall.needsUpdate = true; V.root.traverse((m) => { if (m.isMesh && m.material === MT.wall) m.userData.noPick = xr; }); };
  const GROUND = { A: [24, 10], B: [8, 9], C: [5, 5], D1: [5, 5], D2: [4, 4], E: [7, 6] };
  const setGround = (k) => { try { V.ground({ size: GROUND[k] || [8, 8], y: k === "D2" ? 0 : FLOOR }); } catch {} };
  const lblOn = () => { try { V.labelGroup("wl", (A ? A.mode : mode) === "view"); } catch {} };
  A = KA.create(V, X, {
    scopes: SCOPES, seed: 11, title: TITLE, level: "ДР — деповской ремонт", defectRate: 0.25, minDefects: 2,
    intro: "«Задралын зэрэг»-ээр бүтцийг задалж, эд анги дээр дарж үүрэг, нормыг уншаарай. «Задлах дасгал» — технологийн дараалал ба хэмжилт, «Угсрах дасгал» — буцааж угсрах.",
    onChange(ev) {
      if (ev.type === "scope") { setGround(ev.scope); applyXr(); }
      if (ev.type === "mode") mode = ev.mode;
      if (ev.type === "mode" || ev.type === "scope" || ev.type === "sync") lblOn();
    },
  });
  setGround(A.scope); applyXr(); lblOn();
  return {
    title: TITLE,
    goal: "Хагас вагон 12-132-ын бүтэц ба ачааллын замыг судалж; тэрэг 18-100, дугуйн хос ба букс, автомат холбогч, тоормосны тоноглолыг технологийн дарааллаар задалж, эд анги бүрийг нормтой харьцуулан шийдвэр гаргаж, буцааж угсрах.",
    theory: `<h4>Вагоны бүтэц</h4><p>Хагас вагон 12-132: даац 70 т, таар 24 т, тэнхлэгийн ачаалал 23.5 тс, холбогчийн тэнхлэгээр урт 13 920 мм, вагоны бааз 8 650 мм, шалны 14 люк. Их бие нь <b>рам</b> (хребтовая — төв дам нуруу, шкворневая, поперечная, концевая балка, нижняя обвязка), хажуугийн ба төгсгөлийн ханаас тогтож, хоёр <b>18-100 тэрэг</b> дээр пятник ба скользуноор тулна.</p>
<h4>Ачааллын зам</h4><p>Их бие → пятник ба шкворень → <b>рессорын дээд дам нуруу</b> (надрессорная балка, подпятник) → пүршний иж бүрдэл ба үрэлтийн шаантаг → <b>хажуугийн рам</b> (боковая рама) → букс → дугуйн хосын хүзүү → дугуй → төмөр зам. Шаантаг пүршний хэлбэлзлийг үрэлтээр унтраана; скользун их биеийн хажуу тийш найгалтыг хязгаарлана.</p>
<h4>Дугуйн хос ба букс</h4><p>РУ1Ш-957-Г: тэнхлэг РУ1Ш, дугуйн Ø957 мм (эргэлтийн тойргоор), дотор талын зай 1440 ± 3 мм, хүзүү Ø130. Буксанд хоёр цилиндр роликт холхивч (30-232726Е2М, 30-42726Е2М; 130×250×80), торцын шайбаар бэхэлнэ; тос ЛЗ-ЦНИИ. Прокат, гребень, ползун, обод, босоо зүсэгдлийг шаблоноор хэмжинэ.</p>
<h4>Автомат холбогч СА-3</h4><p>Холбогчийн их бие ба механизм (түгжээ, хамгаалагч, түгжээ баригч, өргөгч, валик), зүтгэх хомут ба шаантаг, <b>шингээгч аппарат Ш-1-ТМ</b> (явалт 70 мм), тулах хавтан, төвлөрүүлэгч төхөөрөмж. Зүтгэх (татах) хүч: холбогчийн их бие → шаантаг → хомут → аппарат → тулах хавтан → <b>урд</b> упор; шахах хүч: их биеийн сүүл (хвостовик) → тулах хавтан → аппарат → <b>арын</b> упор.</p>
<h4>Тоормосны тоноглол</h4><p>Агаарын магистраль, холбох хоолой Р17Б, төгсгөлийн кран №190, салгах кран №372, агаар хуваарилагч №483 (гол ба магистралийн хэсэг), авторежим №265А-1, нөөцийн сав 78 л, тоормосны цилиндр №188Б (Ø356), авторегулятор №574Б, хөшүүргийн дамжуулга ба колодк. Төлөвлөгөөт засварт хэрэгслүүдийг төлөвөөс үл хамааран авч стендэд шалгадаг. Пневматик ажиллагааг «Вагоны агаарын тоормос» туршилтаас үзнэ.</p>
<h4>Шийдвэр</h4><p>Хэмжилт нормд бол <b>Тэнцсэн</b>; засварлаж болох мужид бол <b>Засварлах</b> (токарьдах, наплавка, тохируулах, АКП); хязгаараас гарсан, аюултай бүсийн ан цав, засагддаггүй эд анги (пүрш, колодк, холхивч, шплинт, түгжих хавтан) бол <b>Солих</b>. * тэмдэгтэй норм — сургалтын загвар; бодит засварт мөрдөж буй баримт бичгийг (ПТЭ, депогийн засварын удирдамж, 3-ЦВРК, автосцепк ба тоормосны засварын заавар) баримтална.</p>`,
    safety: "Вагоныг хашиж, тормозной башмак ба «Стоп» дохио тавина; төгсгөлийн ба салгах кранг хааж агаарыг бүрэн гаргасны дараа ажиллана. Их биеийг 4 домкратаар жигд өргөнө; краноор өргөсөн ачааны доор зогсохгүй, гар хийхгүй. Шплинт, түгжих хавтанг дахин ашиглахгүй. Шингээгч аппарат, хомут, холбогчийг өргөгч, тусгай тэргэнцрээр авна.",
    steps: ["«Ажлын байр»-аа сонгоно (Вагон, Тэрэг 18-100, Дугуйн хос ба букс, Автомат холбогч, СА-3-ын механизм, Тоормосны тоноглол)", "«Задралын зэрэг»-ээр бүтцийг үзэж, эд анги бүр дээр дарж үүрэг, нормыг уншина",
      "«Задлах дасгал»: зөв дарааллаар салгаж, хэмжилтийг нормтой харьцуулж Тэнцсэн / Засварлах / Солих гэж шийднэ", "Дефектийн акт ба протоколыг шалгана", "«Угсрах дасгал»: эсрэг дарааллаар угсарч, угсралтын хэмжилтийг шийднэ"],
    params: [...A.params(), { k: "xr", n: "Их биеийн ханыг тунгалаг", bool: true, v: false }],
    actions: A.actions(),
    chart: A.chart, cols: A.cols,
    reset() { A.reset(); },
    onParam(k, v) { if (A.onParam(k, v)) return; if (k === "xr") { xr = !!v; applyXr(); } },
    onAction(k, d) { A.onAction(k, d); },
    tick(dt) { A.tick(dt); },
    read: () => A.read(),
    busy: () => A.busy(),
    snap: () => A.snap(),
    load(s) { A.load(s); },
    dispose() {
      try { A.dispose(); } catch (err) { console.error(err); }
      for (const l of labels) try { l.remove(); } catch {}
      const seen = new Set();
      V.root.traverse((m) => { if (m.geometry && !seen.has(m.geometry)) { seen.add(m.geometry); m.geometry.dispose(); } for (const x of [].concat(m.material || [])) if (x && x.userData && x.userData.own && !seen.has(x)) { seen.add(x); x.dispose(); } });
      V.dispose();
    },
  };
}

L.sim("prw", (X) => wagon(X));
})();
