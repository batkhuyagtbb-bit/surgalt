/* surgalt.mn — Лаборатори «Дугуйт түрэгч»: BelAZ 78231 (хугалагдах рам, гидромеханик дамжуулга, 2 гүүр, захын планетар редуктор)
   дугуйт түрэгчийг бүх үе шатаар задлах · хэмжих · угсрах (mwd.b78231).
   3D — SGPro (lab-pro.js); задлах/угсрах — SGProAsm (lab-pro-asm.js).
   Ажлын байр: A Рам, гүүр, дугуй · B Хөдөлгүүр, хөргөлт · C Дамжуулга, гүүр, тоормос · D Гидравлик ба жолоо · E Цахилгаан систем · F Хутга, бүхээг, арын жин.
   Координат (1 = 1 м): x — машины дагуу (+x урагш, нугас x = 0), y — дээш (газар y = 0), z — хөндлөн (+z баруун тал).
   Бүх хэмжээ, норм — сургалтын утга (үйлдвэрлэгчийн өгөгдөл биш). Санамсаргүй тоо ашиглахгүй (kit-ийн seed). Лого, бичиг зурахгүй. */
(() => {
"use strict";
const L = window.SGLab;
if (!L || !L.sim) return;

const TAU = Math.PI * 2;
const nf = (v, d) => (Number.isFinite(v) ? v.toFixed(d) : "—");
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp3 = (a, c, t) => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t, a[2] + (c[2] - a[2]) * t];
const G9 = 9.81;

/* ======================= загвар (сургалтын ойролцоо утга) ======================= */
// x — урагш (+x урд рам, хутга), нугасны тэнхлэг x = 0. E — хөдөлгүүрийн хэсгийн координат x-ээр толин тусгалд (x' = −x):
// хөдөлгүүр ар талд, дугуй хүрд нь урагш (гидротрансформатор руу), радиатор хамгийн ард.
const SPEC = {
  b78231: {
    k: "b78231", nm: "BelAZ 78231", mass: 50, P: 450, eta: 0.7, vr: 12, t0: 0.1,
    paint: "#e0791d", roof: "#eceae4", engC: "#3a3e43", under: "#2e3033",
    AX: 1.95, AY: 1.0, WR: 1.0, TW: 0.89, WZ: 1.3, RR: 0.43,
    ff: [0.32, 3.05, 1.2, 1.85, 0.46], rf: [-4.76, -0.32, 1.2, 1.8, 0.5], fw: 0.14, hu: 1.62, hl: 0.86,
    cab: [-1.7, 0.05, 4.05, 0.82], plat: 2.18, deck: [-3.05, -0.4, 0.75, 1.8],
    ftk: [-2.95, -2.1, 2.2, 2.85, -1.72, -0.95], htk: [-2.95, -2.15, 2.2, 2.9, 0.95, 1.72], bbx: [-1.55, -0.95, -1.72, -1.18, 0.4],
    bl: { t: "su", W: 4.5, H: 1.55, x: 3.95, y: 0.18, wing: 0.36, wa: 0.32 },
    piv: [2.45, 0.95, 0.6], liftB: [2.6, 2.22, 0.66], tiltB: [3.08, 1.62, 0.32], st: [-0.95, 0.75, 1.45, 0.66],
    trn: [-1.15, -0.2, 0.62, 1.5, 0.36], cw: [-5.1, -4.76, 0.72, 1.95, 1.05],
    pmp: [-0.55, 1.62, 0.24], mcv: [1.15, 1.75, 2.0, 0], stv: [-0.45, 1.92, -0.3],
    E: { eng: "v12", en: [2.5, 4.1, 1.88, 0.4], tc: [2.12, 2.5, 2.18, 0.34], hood: [2.3, 4.66, 3.05, 0.72], rad: [4.36, 1.95, 2.95, 0.6], fan: [4.15, 2.45, 0.42],
      guard: [4.52, 4.76, 3.02, 0.76], rail: [0.32, 4.76, 1.2, 1.8, 0.5, 0.14], pre: [3.55, 0.34], stack: [2.95, -0.3, 3.85] },
  },
};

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
  // ижил гадаргуун бүлгийн тунгалаг бус материалыг оройн өнгөөр нэг материалд нийлүүлнэ (зурах дуудлага цөөн)
  const VC = new Map(), noHook = T.Material.prototype.onBeforeCompile;
  function vcOf(m) {
    if (!m || !m.isMeshStandardMaterial || m.transparent || m.map || m.userData.keep || m.onBeforeCompile !== noHook || (m.emissive && m.emissive.getHex() !== 0)) return null;
    const r = m.roughness, mt = m.metalness, cls = m.bumpMap ? "cast" : m.isMeshPhysicalMaterial || (mt > 0.25 && mt <= 0.6) ? "paint" : mt > 0.6 ? (r < 0.12 ? "chrome" : "metal") : r < 0.7 ? "plastic" : "rubber";
    const key = cls + "|" + m.side;
    let c = VC.get(key);
    if (!c) {
      c = m.clone(); c.userData = { own: true, vc: true }; c.color.set(0xffffff); c.vertexColors = true;
      const P = { chrome: [0.08, 1], metal: [0.4, 1], paint: [0.5, 0.3], plastic: [0.6, 0], rubber: [0.88, 0] }[cls]; if (P) { c.roughness = P[0]; c.metalness = P[1]; }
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
  // профиль (радиус, тэнхлэг) → z тэнхлэгтэй эргэлтийн бие
  const latheZ = (pts, seg = 32) => lathe(pts, seg).rotateX(Math.PI / 2);
  const latheX = (pts, seg = 32) => lathe(pts, seg).rotateZ(-Math.PI / 2);
  const torus = (R, r, rs = 8, ts = 32, arc = TAU) => new T.TorusGeometry(R, r, q(rs), q(ts), arc);
  const tube = (pts, r, seg = 24, rad = 8) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(p[0], p[1], p[2])), false, "centripetal"), q(seg), r, q(rad), false);
  const sphere = (r, ws = 16, hs = 12) => new T.SphereGeometry(r, q(ws), q(hs));
  function shape(pts, holes = []) { const s = new T.Shape(pts.map((p) => new T.Vector2(p[0], p[1]))); for (const h of holes) s.holes.push(new T.Path(h.map((p) => new T.Vector2(p[0], p[1])))); return s; }
  const circ = (cx, cy, r, n = 32) => { const o = []; for (let i = 0; i < n; i++) { const a = (TAU * i) / n; o.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return o; };
  const ext = (sh, depth, bev = 0.003, cs = 12) => new T.ExtrudeGeometry(sh, { depth, bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelSegments: 1, curveSegments: q(cs) }).translate(0, 0, -depth / 2);
  // x-y хавтгай дахь олон өнцөгтийг z дагуу шахаж, z-д байрлуулна
  const plate = (pts, t, z = 0, bev = 0.004) => ext(shape(pts), t, bev).translate(0, 0, z);
  const XZ = new T.Matrix4().makeRotationX(Math.PI / 2);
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
  // хоёр цэгийн хоорондох цилиндр (r0 — a тал, r1 — b тал)
  const _up = new T.Vector3(0, 1, 0);
  function rodG(a, b, r0, r1 = r0, seg = 12) {
    const A = new T.Vector3(a[0], a[1], a[2]), d = new T.Vector3(b[0], b[1], b[2]).sub(A), l = d.length() || 1e-3;
    return cyl(r1, r0, l, seg).translate(0, l / 2, 0).applyQuaternion(new T.Quaternion().setFromUnitVectors(_up, d.normalize())).translate(A.x, A.y, A.z);
  }
  // хоёр цэгийн хоорондох хайрцаг (h — «дээш» чиглэлийн, w — хөндлөн хэмжээ)
  const _bx = new T.Vector3(), _by = new T.Vector3(), _bz = new T.Vector3(), _bm = new T.Matrix4();
  function beam(a, c, w, h, up = [0, 1, 0], r = 0.015) {
    _bx.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]); const l = _bx.length() || 1e-3; _bx.divideScalar(l);
    _by.set(up[0], up[1], up[2]); _bz.crossVectors(_bx, _by); if (_bz.lengthSq() < 1e-6) { _by.set(1, 0, 0); _bz.crossVectors(_bx, _by); } _bz.normalize(); _by.crossVectors(_bz, _bx).normalize();
    _bm.makeBasis(_bx, _by, _bz).setPosition((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2);
    return rbox(l, h, w, Math.min(r, w * 0.3, h * 0.3)).applyMatrix4(_bm);
  }
  // шүдэт дугуйн хүрээ: r0 — ёроол, r1 — шүдний орой
  function gearPts(n, r0, r1) {
    const P = [], st = TAU / n;
    for (let i = 0; i < n; i++) { const a = i * st; for (const [f, r] of [[-0.5, r0], [-0.3, r0], [-0.12, r1], [0.12, r1], [0.3, r0]]) P.push([r * Math.cos(a + f * st), r * Math.sin(a + f * st)]); }
    return P;
  }
  // x тэнхлэгийн дагуух мушгиа пүрш (x ∈ [0, len])
  function helix(r, len, turns, wire) {
    const n = Math.max(24, Math.round(turns * (hi ? 14 : 8))), pts = [];
    for (let i = 0; i <= n; i++) { const t = i / n, a = t * turns * TAU; pts.push(new T.Vector3(t * len, r * Math.cos(a), r * Math.sin(a))); }
    return new T.TubeGeometry(new T.CatmullRomCurve3(pts), n * 2, wire, q(6), false);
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
  return { T, hi, q, mat, Bag, prep, merge, box, rbox, cyl, cylX, cylZ, lathe, latheZ, latheX, torus, tube, sphere, shape, circ, ext, plate, XZ, poly, hexa, rodG, beam, gearPts, helix, grp };
}

/* ======================= материал ======================= */
const SYSC = { hyd: [0x1f2226, 0xf97316], cabl: [0x26282b, 0xfacc15], cool: [0x2b2d30, 0x3b82f6], fuel: [0x2e3033, 0x22c55e] };
function mats(V, S) {
  const M = V.M, T = V.THREE;
  const keep = (m) => { m.userData.own = true; m.userData.keep = true; return m; };
  const std = (c, r, mt, o = {}) => keep(new T.MeshStandardMaterial(Object.assign({ color: c, roughness: r, metalness: mt }, o)));
  const pnt = (c, r = 0.45, mt = 0.3, cl = 0.3) => M.paint(c, { rough: r, metal: mt, clear: cl });
  return {
    paint: pnt(S.paint), roof: pnt(S.roof, 0.4, 0.25, 0.4), under: pnt(S.under, 0.6, 0.35, 0.05), eng: pnt(S.engC, 0.5, 0.35, 0.1),
    // таг, хөдөлгүүрийн хаалга, арын их бие — «тунгалаг» горимд нэвт харагдана (тусдаа материал)
    shell: std(S.paint, 0.45, 0.3),
    cast: M.cast("#62666b"), steel: M.steel(), iron: M.metal("#55595d", 0.55), bright: M.metal("#c4cace", 0.22), chrome: M.chrome(),
    track: M.metal("#45484b", 0.7), rail: M.metal("#8d9195", 0.42), rubber: M.rubber(), black: M.plastic("#17191c", 0.6), seat: M.plastic("#2a2d31", 0.85),
    glass: M.glass({ tint: "#9fc3d6", opacity: 0.3 }), lamp: M.plastic("#f3f6f8", 0.12), amber: M.plastic("#f59e0b", 0.3), red: pnt("#c0262d", 0.45, 0.3, 0.3),
    rad: M.metal("#a3a9ad", 0.38), grate: M.metal("#6d7175", 0.6), copper: M.metal("#b87333", 0.35), alu: M.alu(),
    stand: pnt("#3f5f7a", 0.55, 0.3, 0.05), tool: pnt("#2f6fb0", 0.5, 0.3, 0.1), wood: M.plastic("#9a7246", 0.9),
    hyd: std(SYSC.hyd[0], 0.62, 0), cabl: std(SYSC.cabl[0], 0.55, 0), cool: std(SYSC.cool[0], 0.6, 0), fuel: std(SYSC.fuel[0], 0.6, 0),
    flow: keep(new T.MeshBasicMaterial({ color: 0xffa62b, transparent: true, opacity: 0.95, depthTest: false, depthWrite: false })),
    dim: keep(new T.MeshBasicMaterial({ color: 0xf5b301 })),
  };
}

/* ======================= нийтлэг жижиг эд анги ======================= */
function helpers(K, MT) {
  // гидравлик цилиндр: a — гильзийн нүд, c — штокийн нүд; f — гильзийн эзлэх хэсэг; ax — нүдний тэнхлэг
  function cylAct(b, a, c, rb, rr, f = 0.56, barrel = MT.paint, m = null, ax = "z") {
    const p = lerp3(a, c, f), pin = (q, r, l) => (ax === "y" ? K.cyl(r, r, l, 12).translate(q[0], q[1], q[2]) : K.cylZ(r, l, 12).translate(q[0], q[1], q[2]));
    b.add(barrel, K.rodG(a, p, rb, rb, 18), m);
    b.add(MT.iron, K.rodG(lerp3(a, c, f - 0.03), lerp3(a, c, f + 0.01), rb * 1.12, rb * 1.12, 18), m);
    b.add(MT.chrome, K.rodG(p, c, rr, rr, 14), m);
    b.add(barrel, K.rodG(a, lerp3(a, c, 0.05), rb * 1.05, rb * 1.05, 18), m);
    b.add(MT.iron, pin(a, rb * 0.95, rb * 1.7), m); b.add(MT.iron, pin(c, rr * 1.5, rb * 1.5), m);
    b.add(MT.steel, pin(a, rb * 0.35, rb * 2.3), m); b.add(MT.steel, pin(c, rr * 0.6, rb * 2.1), m);
    for (const t of [0.12, f - 0.08]) { const q = lerp3(a, c, t); b.add(MT.steel, K.cyl(0.018, 0.018, rb * 0.9, 8).translate(q[0], q[1] + rb * 0.95, q[2]), m); }
  }
  // прожектор: p — төв, d = ±1 (x чиглэл)
  function lamp(b, p, d = 1, m = null, s = 1) {
    b.add(MT.black, K.rbox(0.12 * s, 0.13 * s, 0.17 * s, 0.02).translate(p[0], p[1], p[2]), m);
    b.add(MT.lamp, K.box(0.012, 0.1 * s, 0.14 * s).translate(p[0] + d * 0.062 * s, p[1], p[2]), m);
    b.add(MT.black, K.box(0.05, 0.05, 0.05).translate(p[0] - d * 0.06 * s, p[1] - 0.07 * s, p[2]), m);
  }
  const hose = (b, pts, r = 0.016, mt = MT.hyd, m = null) => { b.add(mt, K.tube(pts, r, Math.max(10, pts.length * 8), 8), m); for (const p of [pts[0], pts[pts.length - 1]]) b.add(MT.steel, K.sphere(r * 1.5, 8,
    6).translate(p[0], p[1], p[2]), m); };
  const bolts = (b, cx, cy, z, r, n, rr = 0.014, m = null, mt = MT.steel) => { if (!K.hi) return; for (let i = 0; i < n; i++) { const a = (i * TAU) / n; b.add(mt, K.cylZ(rr, 0.02, 6).translate(cx + r * Math.cos(a),
    cy + r * Math.sin(a), z), m); } };
  return { cylAct, lamp, hose, bolts };
}

/* ======================= толин тусгал (x' = −x) ======================= */
// хөдөлгүүрийн хэсгийн геометрийг x'-ээр барьж, дэлхийн координат руу толин тусгаж нэмнэ (гурвалжны эргэлтийг Bag засна)
const mirrorBag = (b, MX) => ({ add(mt, g, m) { b.add(mt, g, m ? MX.clone().multiply(m) : MX); return this; } });

/* ======================= рам, гүүр, дугуй (A) ======================= */
function fillRun(c) {
  const { K, MT, S, H, MIR, mx } = c, { AX, AY, WR, TW, WZ, RR } = S, hw = TW / 2;
  const [f0, f1, fy0, fy1, fz] = S.ff, [r0, r1, ry0, ry1, rz] = S.rf, t = S.fw, [px, py, pz] = S.piv;
  // дугуй: x — гүүрний байрлал, s = ±1 тал
  function wheel(b, x, s) {
    const m = s < 0 ? MIR : null, z = WZ;
    b.add(MT.rubber, K.latheZ([[RR + 0.02, -hw + 0.04], [0.74, -hw], [0.9, -hw + 0.01], [0.965, -hw + 0.05], [WR - 0.035, -hw + 0.12], [WR - 0.035, hw - 0.12], [0.965, hw - 0.05],
      [0.9, hw - 0.01], [0.74, hw], [RR + 0.02, hw - 0.04]], 48).translate(x, AY, z), m);
    const n = K.hi ? 28 : 18;
    for (let i = 0; i < n; i++) { const a = (i * TAU) / n; for (const sd of [-1, 1])
      b.add(MT.rubber, K.box(0.13, 0.075, hw * 0.9).rotateY(sd * 0.42).translate(0, WR - 0.025, sd * hw * 0.48).rotateZ(a + (sd * 0.25 * TAU) / n).translate(x, AY, z), m); }
    // обод (олон хэсэгтэй): ирмэг, диск, түгжих цагираг, хавхлага, самар
    b.add(MT.paint, K.latheZ([[RR - 0.06, -hw + 0.02], [RR + 0.03, -hw + 0.02], [RR + 0.03, -hw + 0.06], [RR - 0.005, -hw + 0.08], [RR - 0.005, hw - 0.08], [RR + 0.03, hw - 0.06],
      [RR + 0.03, hw - 0.02], [RR - 0.06, hw - 0.02]], 40).translate(x, AY, z), m);
    b.add(MT.paint, K.latheZ([[0.3, -0.03], [RR - 0.02, -0.03], [RR - 0.02, 0.03], [0.3, 0.03]], 40).translate(x, AY, z - 0.05), m);
    b.add(MT.steel, K.torus(RR + 0.012, 0.012, 6, 40).translate(x, AY, z + hw - 0.035), m);
    b.add(MT.steel, K.cylZ(0.012, 0.06, 8).translate(x + (RR - 0.04) * 0.7, AY - (RR - 0.04) * 0.7, z + hw - 0.07), m);
    H.bolts(b, x, AY, z - 0.015, 0.34, 18, 0.018, m);
  }
  // захын планетар редуктор (гүүрний үзүүр, дугуйны дотор)
  function hub(b, x, s) {
    const m = s < 0 ? MIR : null;
    b.add(MT.under, K.latheZ([[0.12, 0.74], [0.3, 0.74], [0.33, 0.78], [0.33, 1.17], [0.38, 1.18], [0.38, 1.24], [0.27, 1.25], [0.27, 1.33], [0.08, 1.35]], 36).translate(x, AY, 0), m);
    H.bolts(b, x, AY, 1.33, 0.2, 10, 0.014, m); b.add(MT.steel, K.cylZ(0.03, 0.02, 10).translate(x + 0.12, AY - 0.12, 1.35), m);
    if (K.hi) for (let i = 0; i < 6; i++) { const a = (i * TAU) / 6; b.add(MT.under, K.box(0.03, 0.08, 0.36).rotateZ(a).translate(x + 0.33 * Math.cos(a), AY + 0.33 * Math.sin(a), 0.97), m); }
  }
  // гүүрний их бие: дифференциалын товойлттой хоолой
  function axle(b, x, front) {
    b.add(MT.under, K.latheZ([[0.001, -0.74], [0.17, -0.74], [0.17, -0.5], [0.2, -0.42], [0.35, -0.17], [0.36, 0], [0.35, 0.17], [0.2, 0.42], [0.17, 0.5], [0.17, 0.74], [0.001, 0.74]], 40)
      .translate(x, AY, 0));
    for (const s of [-1, 1]) {
      if (front) { b.add(MT.under, K.rbox(0.5, fy0 - AY - 0.12, 0.18, 0.02).translate(x, (fy0 + AY + 0.12) / 2, s * fz)); }
      else b.add(MT.under, K.cylX(0.12, 0.14, 20).translate(x + s * 0.4, AY + 0.04, 0));
      b.add(MT.under, K.torus(0.18, 0.02, 6, 24).translate(x, AY, s * 0.74));
    }
  }
  function frame(b) {
    // урд рам
    for (const s of [-1, 1]) b.add(MT.paint, K.rbox(f1 - f0, fy1 - fy0, t, 0.02).translate((f0 + f1) / 2, (fy0 + fy1) / 2, s * fz));
    b.add(MT.paint, K.box(f1 - f0 - 0.35, 0.03, 2 * fz).translate((f0 + f1) / 2 + 0.12, fy1 - 0.015, 0));
    for (const x of [f1 - 0.06, AX + 0.36, 0.62]) b.add(MT.paint, K.box(0.12, fy1 - fy0 - 0.04, 2 * fz - t).translate(x, (fy0 + fy1) / 2, 0));
    b.add(MT.under, K.rbox(0.16, 0.62, 2 * fz + 0.5, 0.03).translate(f1 + 0.05, fy0 + 0.32, 0));
    for (const s of [-1, 1]) {
      // өргөх цилиндрийн цамхаг
      for (const dz of [-0.075, 0.075]) b.add(MT.paint, K.plate([[2.38, fy1 - 0.3], [2.82, fy1 - 0.3], [2.74, 2.36], [2.46, 2.36]], 0.04, s * (S.liftB[2] + dz)));
      b.add(MT.paint, K.box(0.3, 0.3, S.liftB[2] + 0.08 - fz).translate(2.6, fy1 - 0.15, s * (fz + (S.liftB[2] + 0.08 - fz) / 2)));
      b.add(MT.steel, K.cylZ(0.05, 0.24, 12).translate(S.liftB[0], S.liftB[1], s * S.liftB[2]));
      // түлхэх цацрагийн тулгуур
      for (const dz of [-0.09, 0.09]) b.add(MT.paint, K.plate([[px - 0.22, fy0 + 0.02], [px + 0.22, fy0 + 0.02], [px + 0.14, py - 0.1], [px - 0.14, py - 0.1]], 0.04, s * (pz + dz)));
      b.add(MT.paint, K.box(0.44, 0.08, pz + 0.1 - fz).translate(px, fy0 + 0.04, s * (fz + (pz + 0.1 - fz) / 2)));
      // урд далавч (дугуйн хаалт)
      const arc = []; for (let i = 0; i <= 16; i++) { const a = 0.28 + (i * (2.86 - 0.28)) / 16; arc.push([1.14 * Math.cos(a), 1.14 * Math.sin(a)]); }
      for (let i = 16; i >= 0; i--) { const a = 0.28 + (i * (2.86 - 0.28)) / 16; arc.push([1.1 * Math.cos(a), 1.1 * Math.sin(a)]); }
      b.add(MT.paint, K.ext(K.shape(arc), TW + 0.1, 0.004).translate(AX, AY, s * WZ));
      b.add(MT.paint, K.box(0.16, 0.05, WZ - hw - fz).translate(AX, AY + 1.08, s * (fz + (WZ - hw - fz) / 2)));
      b.add(MT.paint, K.box(0.1, 1.08 + AY - fy1 + 0.02, 0.05).translate(AX, (fy1 + AY + 1.08) / 2, s * (fz + 0.08)));
    }
    // нугасны урд хэл (дээд, доод) ба тулгуур хана
    for (const y of [S.hu, S.hl]) { b.add(MT.paint, K.rbox(0.56, 0.07, 0.4, 0.02).translate(0.2, y, 0)); b.add(MT.under, K.cyl(0.13, 0.13, 0.1, 24).translate(0, y, 0)); }
    b.add(MT.paint, K.box(0.08, fy1 - S.hu, 2 * fz).translate(f0 + 0.04, (fy1 + S.hu) / 2, 0));
    for (const s of [-1, 1]) b.add(MT.paint, K.plate([[0.3, fy0 + 0.02], [f0 + 0.35, fy0 + 0.02], [f0 + 0.35, S.hl - 0.03], [0.3, S.hl - 0.03]], 0.05, s * 0.17));
    for (const s of [-1, 1]) b.add(MT.paint, K.box(0.3, S.hu - fy0, 0.05).translate(f0 + 0.1, (S.hu + fy0) / 2, s * 0.17));
    // жолооны цилиндрийн чих (урд)
    for (const s of [-1, 1]) { b.add(MT.paint, K.box(0.24, 0.24, S.st[3] - fz).translate(S.st[1], S.st[2], s * (fz + (S.st[3] - fz) / 2))); b.add(MT.steel, K.cyl(0.04, 0.04, 0.34, 10).translate(S.st[1], S.st[2],
      s * S.st[3])); }
    // хойд рам
    for (const s of [-1, 1]) b.add(MT.paint, K.rbox(r1 - r0, ry1 - ry0, t, 0.02).translate((r0 + r1) / 2, (ry0 + ry1) / 2, s * rz));
    for (const x of [r1 - 0.06, -0.85, -AX - 0.7, -3.6, r0 + 0.06]) b.add(MT.paint, K.box(0.12, ry1 - ry0 - 0.04, 2 * rz - t).translate(x, (ry0 + ry1) / 2, 0));
    for (const y of [S.hu + 0.075, S.hu - 0.075, S.hl + 0.075, S.hl - 0.075]) b.add(MT.paint, K.rbox(0.5, 0.06, 0.52, 0.02).translate(-0.18, y, 0));
    for (const s of [-1, 1]) { b.add(MT.paint, K.plate([[r1 + 0.02, ry1], [-0.06, S.hu + 0.1], [-0.06, S.hl - 0.1], [r1 + 0.02, ry0]], 0.05, s * 0.28));
      b.add(MT.paint, K.box(0.24, 0.24, S.st[3] - rz).translate(S.st[0], S.st[2], s * (rz + (S.st[3] - rz) / 2))); b.add(MT.steel, K.cyl(0.04, 0.04, 0.34, 10).translate(S.st[0], S.st[2], s * S.st[3])); }
    // хойд тавцан (дугуйн хаалт), хажуугийн хүрээ, хойд далавч
    const [dx0, dx1, dz0, dz1] = S.deck, y = S.plat;
    for (const s of [-1, 1]) {
      b.add(MT.paint, K.box(dx1 - dx0, 0.035, dz1 - dz0).translate((dx0 + dx1) / 2, y - 0.0175, (s * (dz0 + dz1)) / 2));
      b.add(MT.paint, K.box(dx1 - dx0, 0.16, 0.03).translate((dx0 + dx1) / 2, y - 0.08, s * dz1));
      if (K.hi) for (let i = 0; i < 8; i++) b.add(MT.grate, K.box(0.22, 0.006, dz1 - dz0 - 0.14).translate(dx0 + 0.2 + (i * (dx1 - dx0 - 0.4)) / 7, y + 0.003, (s * (dz0 + dz1)) / 2));
      for (const [a0, a1] of [[0.25, 1.05], [2.1, 2.9]]) { const arc = []; for (let i = 0; i <= 8; i++) { const a = a0 + (i * (a1 - a0)) / 8; arc.push([1.13 * Math.cos(a), 1.13 * Math.sin(a)]); }
        for (let i = 8; i >= 0; i--) { const a = a0 + (i * (a1 - a0)) / 8; arc.push([1.09 * Math.cos(a), 1.09 * Math.sin(a)]); }
        b.add(MT.paint, K.ext(K.shape(arc), TW + 0.1, 0.003).translate(-AX, AY, s * WZ)); }
      for (const x of [dx0 + 0.1, -AX, dx1 - 0.1]) b.add(MT.under, K.box(0.08, y - ry1 - 0.03, dz0 - rz + 0.05).translate(x, (y + ry1) / 2, s * (rz + (dz0 - rz + 0.05) / 2)));
    }
    // хөдөлгүүр ба бүхээгийн хоорондох таг, бүхээгийн суурь
    b.add(MT.shell, K.box(0.62, 0.03, 2 * 0.74).translate(-2.0, y - 0.015, 0));
    b.add(MT.paint, K.box(S.cab[1] - S.cab[0] + 0.16, 0.05, 2 * S.cab[3] + 0.16).translate((S.cab[0] + S.cab[1]) / 2, y - 0.025, 0));
    for (const s of [-1, 1]) b.add(MT.shell, K.box(S.cab[1] - S.cab[0], y - ry1 - 0.05, 0.03).translate((S.cab[0] + S.cab[1]) / 2, (y + ry1) / 2, s * (S.cab[3] - 0.05)));
    // хөдөлгүүрийн тасалгааны доод хажуу хавтан, радиаторын хамгаалах хүрээ (x' координат)
    const E = S.E, [gx0, gx1, gtop, gh] = E.guard, w = mx(b);
    for (const s of [-1, 1]) {
      w.add(MT.under, K.box(E.hood[1] - E.hood[0], 0.16, 0.03).translate((E.hood[0] + E.hood[1]) / 2, ry1 + 0.06, s * (E.hood[3] - 0.01)));
      w.add(MT.paint, K.rbox(gx1 - gx0, gtop - ry0, 0.12, 0.02).translate((gx0 + gx1) / 2, (gtop + ry0) / 2, s * (gh - 0.06)));
    }
    w.add(MT.paint, K.rbox(gx1 - gx0 + 0.04, 0.14, 2 * gh, 0.02).translate((gx0 + gx1) / 2, gtop - 0.07, 0));
    w.add(MT.under, K.box(0.03, E.hood[2] - ry1 - 0.05, 2 * E.hood[3] - 0.04).translate(E.hood[0] + 0.015, (E.hood[2] + ry1) / 2 - 0.02, 0));
  }
  function trun(b) { // хойд гүүрний савлах тулгуур
    const x = -AX;
    for (const s of [-1, 1]) {
      const xs = x + s * 0.4;
      b.add(MT.under, K.cylX(0.15, 0.16, 22).translate(xs, AY + 0.04, 0)); b.add(MT.bright, K.cylX(0.06, 0.22, 12).translate(xs, AY + 0.04, 0));
      for (const dz of [-0.2, 0.2]) b.add(MT.under, K.plate([[xs - 0.12, AY + 0.1], [xs + 0.12, AY + 0.1], [xs + 0.18, ry0], [xs - 0.18, ry0]], 0.05, dz));
    }
    b.add(MT.under, K.rbox(1.0, 0.08, 2 * rz - t, 0.02).translate(x, ry0 - 0.04, 0));
  }
  function pin(b, y) {
    b.add(MT.bright, K.cyl(0.07, 0.07, 0.42, 18).translate(0, y, 0)); b.add(MT.under, K.cyl(0.12, 0.12, 0.03, 20).translate(0, y + 0.22, 0));
    b.add(MT.steel, K.sphere(0.105, 16, 10).translate(0, y, 0));
    for (let i = 0; i < 3; i++) { const a = (i * TAU) / 3; b.add(MT.steel, K.cyl(0.014, 0.014, 0.03, 6).translate(0.09 * Math.cos(a), y + 0.245, 0.09 * Math.sin(a))); }
    b.add(MT.amber, K.cyl(0.012, 0.012, 0.04, 6).translate(0.12, y + 0.04, 0));
  }
  const F = { frame, rtr: trun, hpu: (b) => pin(b, S.hu), hpl: (b) => pin(b, S.hl), fax: (b) => axle(b, AX, true), rax: (b) => axle(b, -AX, false) };
  [[AX, 1], [AX, -1], [-AX, 1], [-AX, -1]].forEach(([x, s], i) => { F["wh" + (i + 1)] = (b) => wheel(b, x, s); F["pfd" + (i + 1)] = (b) => hub(b, x, s); });
  return F;
}

/* ======================= хөдөлгүүр, хөргөлт (B; x' координат) ======================= */
function fillEng(c) {
  const { K, MT, H } = c, S = c.S.E, mx = c.mx;
  const [x0, x1, yb, w] = S.en, Ln = x1 - x0, xc = (x0 + x1) / 2, fwY = S.tc ? S.tc[2] : yb + 0.32;
  const [hx0, hx1, htop, hh] = S.hood, [rx, ry0, ry1, rh] = S.rad, [fxx, fy, fr] = S.fan, ry1r = S.rail[3];
  const v12 = S.eng === "v12";
  function eng(b) {
    if (!v12) {
      b.add(MT.eng, K.rbox(Ln * 0.8, 0.26, 2 * w * 0.74, 0.03).translate(xc + 0.05, yb - 0.04, 0));
      b.add(MT.eng, K.rbox(Ln * 0.84, 0.6, 2 * w * 0.92, 0.03).translate(xc + 0.04, yb + 0.33, 0));
      b.add(MT.eng, K.rbox(Ln * 0.8, 0.2, 2 * w * 0.8, 0.02).translate(xc + 0.06, yb + 0.73, 0));
      b.add(MT.alu, K.rbox(Ln * 0.76, 0.12, 2 * w * 0.58, 0.035).translate(xc + 0.06, yb + 0.88, 0));
      for (let i = 0; i < 6; i++) { const x = x0 + 0.32 + (i * (Ln * 0.74)) / 5.4; b.add(MT.steel, K.cyl(0.02, 0.02, 0.08, 8).translate(x, yb + 0.97, 0.06));
        b.add(MT.iron, K.rodG([x, yb + 0.62, w + 0.02], [x, yb + 0.55, w + 0.1], 0.04, 0.04, 10)); }
      b.add(MT.iron, K.rbox(Ln * 0.72, 0.11, 0.1, 0.02).translate(xc, yb + 0.55, w + 0.12));
      b.add(MT.alu, K.rbox(Ln * 0.7, 0.13, 0.1, 0.03).translate(xc + 0.05, yb + 0.62, -w - 0.04));
    } else {
      b.add(MT.eng, K.rbox(Ln * 0.9, 0.55, 2 * w * 0.72, 0.03).translate(xc, yb + 0.22, 0));
      b.add(MT.eng, K.rbox(Ln * 0.84, 0.22, 2 * w * 0.55, 0.03).translate(xc, yb - 0.08, 0));
      for (const s of [-1, 1]) {
        const a = s * 0.52, uy = Math.cos(a), uz = Math.sin(a), q = (d) => [yb + 0.42 + uy * d, s * 0.2 + uz * d];
        let p = q(0.2); b.add(MT.eng, K.rbox(Ln * 0.86, 0.42, 0.36, 0.02).rotateX(a).translate(xc, p[0], p[1]));
        p = q(0.47); b.add(MT.eng, K.rbox(Ln * 0.84, 0.12, 0.38, 0.02).rotateX(a).translate(xc, p[0], p[1]));
        p = q(0.58); b.add(MT.alu, K.rbox(Ln * 0.8, 0.1, 0.3, 0.03).rotateX(a).translate(xc, p[0], p[1]));
        b.add(MT.iron, K.rbox(Ln * 0.8, 0.1, 0.1, 0.02).translate(xc, yb + 0.55, s * (w + 0.05)));
        for (let i = 0; i < 6; i++) { const x = x0 + 0.25 + (i * Ln * 0.8) / 5.5; b.add(MT.iron, K.rodG([x, yb + 0.66, s * (w - 0.1)], [x, yb + 0.58, s * (w + 0.04)], 0.035, 0.035, 8)); }
      }
      b.add(MT.alu, K.rbox(Ln * 0.8, 0.12, 0.24, 0.03).translate(xc, yb + 0.86, 0));
    }
    // дугуй хүрд, урд таг, усны насос, сэнсний хөтлөгч
    b.add(MT.eng, K.latheX([[0.08, x0], [S.tc ? S.tc[3] + 0.05 : 0.45, x0], [S.tc ? S.tc[3] + 0.05 : 0.45, x0 + 0.12], [0.3, x0 + 0.2], [0.08, x0 + 0.22]], 36).translate(0, fwY, 0));
    b.add(MT.eng, K.rbox(0.08, 0.6, 2 * w * 0.7, 0.03).translate(x1 - 0.04, yb + 0.35, 0));
    b.add(MT.steel, K.cylX(0.17, 0.06, 28).translate(x1 + 0.02, yb + 0.14, 0));
    b.add(MT.eng, K.cylX(0.12, 0.16, 20).translate(x1 - 0.02, yb + 0.45, -0.18));
    b.add(MT.steel, K.cylX(0.11, 0.05, 24).translate(x1 + 0.08, fy, 0)); b.add(MT.iron, K.rodG([x1 - 0.02, fy, 0], [fxx - 0.08, fy, 0], 0.045, 0.045, 12));
    b.add(MT.eng, K.rbox(0.12, 0.1, 0.14, 0.02).translate(x1 - 0.1, yb + 0.82, 0.12));
    b.add(MT.lamp, K.cyl(0.07, 0.07, 0.22, 18).translate(xc - 0.15, yb + 0.12, -w - 0.1)); b.add(MT.eng, K.cyl(0.08, 0.08, 0.04, 18).translate(xc - 0.15, yb + 0.25, -w - 0.1));
    b.add(MT.black, K.cyl(0.02, 0.02, 0.5, 8).translate(xc + 0.25, yb + 0.55, -w - 0.08));
  }
  function tur(b) {
    const list = v12 ? [[x0 + 0.32, yb + 1.0, 0.36], [x0 + 0.32, yb + 1.0, -0.36]] : [[x0 + 0.42, yb + 0.82, w + 0.12]];
    for (const p of list) {
      b.add(MT.iron, K.cylX(0.07, 0.14, 16).translate(p[0], p[1], p[2]));
      b.add(MT.iron, K.torus(0.1, 0.065, 10, 24).rotateY(Math.PI / 2).translate(p[0] - 0.12, p[1], p[2]));
      b.add(MT.alu, K.latheX([[0.06, 0], [0.15, 0.02], [0.15, 0.08], [0.09, 0.14], [0.06, 0.2]], 24).translate(p[0] + 0.06, p[1], p[2]));
      b.add(MT.iron, K.tube([[p[0] - 0.14, p[1] + 0.1, p[2]], [p[0] - 0.1, p[1] + 0.3, p[2] * 0.6], [S.stack[0], htop - 0.38, p[2] * 0.3]], 0.065, 16, 10));
    }
  }
  function acl(b) {
    const [px, pz] = S.pre, r = v12 ? 0.2 : 0.17, y = htop - 0.36;
    b.add(MT.paint, K.cylX(r, 0.62, 28).translate(px - 0.05, y, pz)); b.add(MT.black, K.cylX(r + 0.012, 0.05, 28).translate(px - 0.38, y, pz));
    for (const x of [px - 0.22, px + 0.12]) b.add(MT.steel, K.torus(r + 0.004, 0.008, 4, 28).rotateY(Math.PI / 2).translate(x, y, pz));
    b.add(MT.rubber, K.cyl(0.05, 0.03, 0.12, 12).translate(px + 0.15, y - r - 0.04, pz));
    const t0 = v12 ? [x0 + 0.48, yb + 1.0, 0.36] : [x0 + 0.62, yb + 0.82, w + 0.12];
    b.add(MT.rubber, K.tube([[px - 0.36, y, pz], [px - 0.6, y - 0.05, pz], [t0[0] + 0.2, t0[1] + 0.1, t0[2]], [t0[0], t0[1], t0[2]]], 0.06, 20, 10));
  }
  function pre(b) {
    const [px, pz] = S.pre, y = htop;
    b.add(MT.black, K.cyl(0.07, 0.07, 0.2, 14).translate(px, y + 0.1, pz)); b.add(MT.glass, K.cyl(0.19, 0.17, 0.2, 24).translate(px, y + 0.3, pz));
    b.add(MT.black, K.cyl(0.2, 0.2, 0.06, 24).translate(px, y + 0.43, pz)); b.add(MT.black, K.cyl(0.08, 0.2, 0.06, 24).translate(px, y + 0.49, pz));
    b.add(MT.black, K.cyl(0.08, 0.08, 0.06, 14).translate(px, y + 0.18, pz));
  }
  function muf(b) {
    const [sx, sz] = S.stack, r = v12 ? 0.22 : 0.17, y = htop - 0.24;
    b.add(MT.iron, K.cylZ(r, v12 ? 0.85 : 0.7, 28).translate(sx, y, 0)); for (const s of [-1, 1]) b.add(MT.steel, K.cylZ(r + 0.01, 0.03, 28).translate(sx, y, s * (v12 ? 0.42 : 0.35)));
    b.add(MT.steel, K.box(0.5, 0.01, v12 ? 0.8 : 0.66).translate(sx, y + r + 0.03, 0));
    b.add(MT.iron, K.rodG([sx, y + r * 0.6, sz], [sx, htop - 0.02, sz], 0.075, 0.075, 16));
  }
  function stk(b) {
    const [sx, sz, top] = S.stack, r = v12 ? 0.1 : 0.08;
    b.add(MT.iron, K.cyl(r, r, top - htop + 0.04, 20).translate(sx, (top + htop) / 2 - 0.02, sz));
    b.add(MT.black, K.cyl(r + 0.05, r + 0.05, 0.04, 20).translate(sx, htop + 0.02, sz));
    b.add(MT.iron, K.cyl(r + 0.01, r + 0.01, 0.06, 20).translate(sx, top - 0.03, sz));
    b.add(MT.iron, K.cyl(r + 0.03, r + 0.03, 0.012, 20).rotateZ(-0.45).translate(sx - 0.02, top + 0.04, sz));
  }
  function rad(b) {
    const hgt = ry1 - ry0, ym = (ry0 + ry1) / 2;
    b.add(MT.rad, K.box(0.14, hgt, 2 * rh).translate(rx, ym, 0));
    for (let i = 0; i < (K.hi ? 20 : 10); i++) b.add(MT.iron, K.box(0.145, 0.008, 2 * rh - 0.04).translate(rx, ry0 + 0.04 + (i * (hgt - 0.08)) / ((K.hi ? 20 : 10) - 1), 0));
    b.add(MT.under, K.rbox(0.2, 0.13, 2 * rh + 0.08, 0.02).translate(rx, ry1 + 0.06, 0)); b.add(MT.under, K.rbox(0.2, 0.1, 2 * rh + 0.08, 0.02).translate(rx, ry0 - 0.05, 0));
    for (const s of [-1, 1]) b.add(MT.under, K.box(0.2, hgt, 0.06).translate(rx, ym, s * (rh + 0.03)));
    b.add(MT.rad, K.box(0.09, hgt * 0.42, 2 * rh - 0.04).translate(rx + 0.13, ry1 - hgt * 0.24, 0));
    b.add(MT.steel, K.cyl(0.05, 0.05, 0.08, 14).translate(rx - 0.04, ry1 + 0.16, -rh * 0.5)); b.add(MT.black, K.cyl(0.065, 0.065, 0.03, 14).translate(rx - 0.04, ry1 + 0.21, -rh * 0.5));
  }
  function fan(b) {
    const n = 8;
    b.add(MT.iron, K.cylX(0.12, 0.1, 18).translate(fxx, fy, 0));
    for (let i = 0; i < n; i++) b.add(MT.black, K.box(0.02, fr * 0.78, 0.16).rotateY(0.42).translate(0, fr * 0.52, 0).rotateX((i * TAU) / n).translate(fxx, fy, 0));
  }
  function fsh(b) {
    const W2 = rh + 0.02, sh = K.shape([[-W2, ry0 - fy + 0.02], [W2, ry0 - fy + 0.02], [W2, ry1 - fy - 0.02], [-W2, ry1 - fy - 0.02]], [K.circ(0, 0, fr + 0.04, 40)]);
    b.add(MT.black, K.ext(sh, 0.02, 0).rotateY(Math.PI / 2).translate(rx - 0.09, fy, 0));
    b.add(MT.black, K.latheX([[fr + 0.04, 0], [fr + 0.07, 0], [fr + 0.07, 0.14], [fr + 0.04, 0.14]], 40).translate(rx - 0.23, fy, 0));
    for (let i = 0; i < 8; i++) b.add(MT.steel, K.box(0.012, fr + 0.05, 0.012).translate(0, (fr + 0.05) / 2, 0).rotateX((i * TAU) / 8 + 0.2).translate(fxx - 0.1, fy, 0));
    b.add(MT.steel, K.torus(fr * 0.6, 0.006, 4, 32).rotateY(Math.PI / 2).translate(fxx - 0.1, fy, 0));
  }
  function grl(b) {
    const [gx0, gx1, gtop, gh] = S.guard, n = K.hi ? 11 : 7;
    for (let i = 0; i < n; i++) b.add(MT.under, K.box(0.05, 0.05, 2 * gh - 0.14).translate(gx1 - 0.03, ry1r + 0.14 + (i * (gtop - ry1r - 0.36)) / (n - 1), 0));
    for (const z of [-0.3, 0.3]) b.add(MT.under, K.box(0.04, gtop - ry1r - 0.24, 0.05).translate(gx1 - 0.06, (gtop + ry1r) / 2 - 0.05, z));
    b.add(MT.grate, K.box(0.012, gtop - ry1r - 0.3, 2 * gh - 0.16).translate(gx0 + 0.04, (gtop + ry1r) / 2 - 0.05, 0));
  }
  function hood(b) {
    const fr2 = hx1 - 0.3;
    b.add(MT.shell, K.box(fr2 - hx0, 0.035, 2 * hh).translate((hx0 + fr2) / 2, htop - 0.017, 0));
    b.add(MT.shell, K.plate([[fr2, htop], [hx1, htop - 0.12], [hx1, htop - 0.155], [fr2, htop - 0.035]], 2 * hh, 0, 0));
    for (const s of [-1, 1]) b.add(MT.paint, K.box(hx1 - hx0, 0.03, 0.04).translate((hx0 + hx1) / 2, htop - 0.04, s * (hh - 0.01)));
    if (K.hi) for (let i = 0; i < 9; i++) b.add(MT.black, K.box(0.03, 0.006, hh * 1.1).translate(hx0 + 0.25 + i * 0.07, htop + 0.002, 0));
  }
  function door(b, s) {
    const y0 = ry1r + 0.14, y1 = htop - 0.06, x0d = hx0 + 0.06, x1d = hx1 - 0.08;
    b.add(MT.shell, K.box(x1d - x0d, y1 - y0, 0.025).translate((x0d + x1d) / 2, (y0 + y1) / 2, s * (hh + 0.012)));
    const n = K.hi ? 7 : 4;
    for (let i = 0; i < n; i++) b.add(MT.black, K.box((x1d - x0d) * 0.62, 0.025, 0.008).translate((x0d + x1d) / 2 + 0.08, y0 + 0.12 + (i * (y1 - y0 - 0.3)) / (n - 1), s * (hh + 0.026)));
    b.add(MT.steel, K.box(0.12, 0.03, 0.03).translate(x0d + 0.15, (y0 + y1) / 2, s * (hh + 0.035)));
  }
  function eml(b) {
    for (const x of [x0 + 0.24, x1 - 0.2]) for (const s of [-1, 1]) {
      const z = s * ((w + S.rail[4] - S.rail[5] / 2) / 2 + 0.03);
      b.add(MT.rubber, K.cyl(0.075, 0.075, 0.07, 16).translate(x, S.rail[3] + 0.035, z)); b.add(MT.under, K.rbox(0.16, 0.025, 0.16, 0.005).translate(x, S.rail[3] + 0.08, z));
      b.add(MT.eng, K.rbox(0.12, yb - S.rail[3] - 0.04, 0.05, 0.01).translate(x, (yb + S.rail[3]) / 2 + 0.06, s * (w - 0.01)));
    }
  }
  function chs(b) {
    c.H.hose(b, [[x1 - 0.08, yb + 0.86, 0.12], [x1 + 0.1, yb + 0.92, 0.14], [rx - 0.2, ry1 + 0.04, 0.16], [rx - 0.09, ry1 + 0.04, 0.16]], 0.045, MT.cool);
    c.H.hose(b, [[x1 - 0.02, yb + 0.45, -0.28], [x1 + 0.12, yb + 0.35, -0.3], [rx - 0.2, ry0 - 0.02, -0.3], [rx - 0.09, ry0 - 0.02, -0.3]], 0.05, MT.cool);
    for (const [x, y, z] of [[x1 + 0.02, yb + 0.9, 0.14], [rx - 0.14, ry1 + 0.04, 0.16], [rx - 0.14, ry0 - 0.02, -0.3]]) b.add(MT.steel, K.torus(0.05, 0.008, 4, 16).rotateY(Math.PI / 2).translate(x, y, z));
  }
  const F = { eng, tur, acl, pre, muf, stk, rad, fan, fsh, grl, hood, door_l: (b) => door(b, -1), door_r: (b) => door(b, 1), eml, chs };
  for (const k of Object.keys(F)) { const f = F[k]; F[k] = (b) => f(mx(b)); }
  return F;
}

/* ======================= түлш (B, дэлхийн координат) ======================= */
function fillFuel(c) {
  const { K, MT, S, H } = c, [a0, a1, y0, y1, z0, z1] = S.ftk, E = S.E, [ex0, ex1, yb, w] = E.en, xc = -(ex0 + ex1) / 2;
  const fp = [xc + 0.35, yb + 0.3, -w - 0.16]; // шүүр (хөдөлгүүрийн зүүн тал)
  return {
    ftk: (b) => { const xm = (a0 + a1) / 2, zm = (z0 + z1) / 2;
      b.add(MT.paint, K.rbox(a1 - a0, y1 - y0, z1 - z0, 0.05).translate(xm, (y0 + y1) / 2, zm));
      b.add(MT.paint, K.cyl(0.08, 0.08, 0.1, 18).translate(xm + 0.2, y1 + 0.04, zm - 0.15)); b.add(MT.black, K.cyl(0.095, 0.095, 0.04, 18).translate(xm + 0.2, y1 + 0.1, zm - 0.15));
      b.add(MT.black, K.box(0.05, (y1 - y0) * 0.6, 0.012).translate(xm - 0.15, (y0 + y1) / 2, z0 - 0.006)); b.add(MT.glass, K.box(0.03, (y1 - y0) * 0.55, 0.014).translate(xm - 0.15, (y0 + y1) / 2, z0 - 0.01));
      for (const x of [a0 + 0.15, a1 - 0.15]) b.add(MT.under, K.box(0.05, y1 - y0 + 0.03, z1 - z0 + 0.03).translate(x, (y0 + y1) / 2, zm));
      b.add(MT.steel, K.cyl(0.02, 0.02, 0.06, 8).translate(xm, y0 - 0.02, z1 - 0.1)); },
    ffl: (b) => {
      for (const dx of [0, -0.17]) { b.add(MT.lamp, K.cyl(0.06, 0.06, 0.22, 16).translate(fp[0] + dx, fp[1], fp[2])); b.add(MT.eng, K.rbox(0.13, 0.05, 0.13, 0.01).translate(fp[0] + dx, fp[1] + 0.13, fp[2])); }
      b.add(MT.glass, K.cyl(0.055, 0.05, 0.08, 14).translate(fp[0], fp[1] - 0.15, fp[2]));
      H.hose(b, [[(a0 + a1) / 2, y0 - 0.02, z1 - 0.1], [(a0 + a1) / 2, S.rf[3] + 0.1, -0.85], [fp[0] + 0.3, S.rf[3] + 0.05, -0.62], [fp[0], fp[1] - 0.2, fp[2]]], 0.012, MT.fuel);
      H.hose(b, [[fp[0] - 0.17, fp[1] + 0.15, fp[2]], [fp[0] - 0.3, fp[1] + 0.25, fp[2] + 0.06], [xc - 0.1, yb + 0.45, -w - 0.02]], 0.011, MT.fuel); },
  };
}

/* ======================= дамжуулга, гүүр, тоормос (C) ======================= */
function fillDrive(c) {
  const { K, MT, S, H, MIR, mx } = c, { AX, AY } = S, [t0, t1, ty, tr] = S.E.tc, [n0, n1, ny0, ny1, nz] = S.trn, [rz] = [S.rf[4]];
  const yF = 1.05, yR = 0.8, yI = 1.36, cb = [0.55, 1.1, 0], pinF = [AX - 0.47, AY, 0], pinR = [-AX + 0.47, AY, 0];
  const uj = (b, p) => { b.add(MT.steel, K.sphere(0.065, 12, 10).translate(p[0], p[1], p[2])); b.add(MT.steel, K.cylZ(0.02, 0.15, 8).translate(p[0], p[1], p[2])); b.add(MT.steel, K.cyl(0.02, 0.02, 0.15,
    8).translate(p[0], p[1], p[2])); };
  const shaft = (b, pts, r) => { for (let i = 1; i < pts.length; i++) b.add(MT.iron, K.rodG(pts[i - 1], pts[i], r, r, 14)); for (const p of pts) uj(b, p); };
  const dif = (b) => { // урд гүүрний дифференциал (хойдынх нь x-ээр толин тусгал)
    b.add(MT.under, K.latheX([[0.06, AX - 0.46], [0.11, AX - 0.44], [0.13, AX - 0.38], [0.2, AX - 0.27], [0.27, AX - 0.15], [0.28, AX - 0.1]], 28).translate(0, AY, 0));
    b.add(MT.steel, K.cylX(0.1, 0.04, 16).translate(AX - 0.47, AY, 0));
    b.add(MT.bright, K.ext(K.shape(K.gearPts(K.hi ? 36 : 24, 0.24, 0.27), [K.circ(0, 0, 0.1, 16)]), 0.05, 0.003).translate(AX, AY, 0.12));
    if (K.hi) for (let i = 0; i < 10; i++) { const a = (i * TAU) / 10; b.add(MT.steel, K.cylX(0.014, 0.02, 6).translate(AX - 0.11, AY + 0.25 * Math.cos(a), 0.25 * Math.sin(a))); }
  };
  const brk = (b, x, s) => { const m = s < 0 ? MIR : null;
    b.add(MT.iron, K.latheZ([[0.18, 0.43], [0.29, 0.43], [0.31, 0.45], [0.31, 0.57], [0.29, 0.59], [0.18, 0.59]], 32).translate(x, AY, 0), m);
    if (K.hi) for (let i = 0; i < 8; i++) { const a = (i * TAU) / 8; b.add(MT.steel, K.cylZ(0.014, 0.02, 6).translate(x + 0.27 * Math.cos(a), AY + 0.27 * Math.sin(a), 0.6), m); }
    H.hose(b, [[x, AY + 0.3, 0.52], [x + 0.05, AY + 0.45, 0.5], [x + 0.15, S.ff[2] - 0.02, 0.4]], 0.01, MT.hyd, m); b.add(MT.steel, K.cyl(0.015, 0.015, 0.05, 8).translate(x - 0.1, AY + 0.31, 0.5), m); };
  const F = {
    tc: (b) => { const w = mx(b); w.add(MT.eng, K.latheX([[0.09, t0], [tr * 0.6, t0], [tr * 0.95, t0 + 0.08], [tr, t0 + 0.14], [tr, t1 - 0.04], [tr + 0.03, t1], [0.12, t1]], 36).translate(0, ty, 0));
      w.add(MT.steel, K.cylX(0.07, 0.08, 14).translate(t0 - 0.04, ty, 0));
      if (K.hi) for (let i = 0; i < 12; i++) { const a = (i * TAU) / 12; w.add(MT.steel, K.cylX(0.014, 0.02, 6).translate(t1 + 0.01, ty + (tr - 0.012) * Math.cos(a), (tr - 0.012) * Math.sin(a))); } },
    dsh: (b) => shaft(b, [[-(t0 - 0.08), ty, 0], [-1.62, 1.72, 0], [n0 - 0.04, yI, 0]], 0.05),
    trn: (b) => {
      b.add(MT.eng, K.rbox(n1 - n0, ny1 - ny0, 2 * nz, 0.04).translate((n0 + n1) / 2, (ny0 + ny1) / 2, 0));
      for (const [y, z] of [[yI, 0], [ny1 - 0.22, 0.2], [ny1 - 0.22, -0.2], [yF, 0]]) b.add(MT.eng, K.cylX(0.17, n1 - n0 + 0.04, 28).translate((n0 + n1) / 2, y, z));
      b.add(MT.eng, K.rbox(n1 - n0 - 0.1, 0.12, 2 * nz - 0.1, 0.02).translate((n0 + n1) / 2, ny0 - 0.04, 0));
      if (K.hi) for (let i = 0; i < 5; i++) b.add(MT.eng, K.box(0.03, ny1 - ny0 - 0.1, 2 * nz + 0.03).translate(n0 + 0.1 + (i * (n1 - n0 - 0.2)) / 4, (ny0 + ny1) / 2, 0));
      for (const [x, y] of [[n0 - 0.02, yI], [n1 + 0.02, yF], [n0 - 0.02, yR]]) b.add(MT.steel, K.cylX(0.1, 0.04, 18).translate(x, y, 0));
      b.add(MT.steel, K.cyl(0.03, 0.03, 0.04, 10).translate(n0 + 0.2, ny0 - 0.11, 0.15)); },
    tpm: (b) => { const p = [n0 + 0.12, ny0 + 0.2, -nz - 0.1]; b.add(MT.eng, K.cylX(0.075, 0.22, 16).translate(p[0], p[1], p[2])); b.add(MT.eng, K.rbox(0.12, 0.12, 0.14, 0.02).translate(p[0] + 0.15, p[1], p[2]));
      H.hose(b, [[p[0] - 0.1, p[1], p[2]], [p[0] - 0.2, p[1] + 0.25, p[2] - 0.05], [n0 + 0.4, ny1 + 0.02, -0.2]], 0.018, MT.hyd); },
    tcv: (b) => { const z = nz + 0.03; b.add(MT.alu, K.rbox(0.38, 0.22, 0.06, 0.01).translate(-0.75, 1.2, z)); for (let i = 0; i < 4; i++) b.add(MT.black, K.cylZ(0.028, 0.1, 10).translate(-0.9 + i * 0.1, 1.24, z
      + 0.06)); },
    tfl: (b) => { const p = [-1.0, 1.42, -rz - 0.16]; b.add(MT.lamp, K.cyl(0.08, 0.08, 0.28, 18).translate(p[0], p[1], p[2])); b.add(MT.under, K.rbox(0.16, 0.06, 0.16, 0.01).translate(p[0], p[1] + 0.17, p[2]));
      b.add(MT.under, K.box(0.06, 0.2, 0.06).translate(p[0], p[1] + 0.05, p[2] + 0.1)); },
    toc: (b) => { const x = -(S.E.rad[0] + 0.07); b.add(MT.rad, K.box(0.05, 0.3, 0.44).translate(x, 2.14, -0.33)); b.add(MT.under, K.box(0.06, 0.32, 0.03).translate(x, 2.14, -0.56));
      H.hose(b, [[x + 0.02, 2.0, -0.5], [x + 0.4, S.rf[3] + 0.04, -rz + 0.12], [n0 - 0.3, S.rf[3] - 0.05, -rz + 0.12], [n0 + 0.1, ny1 - 0.05, -nz + 0.05]], 0.02, MT.hyd); },
    cfa: (b) => shaft(b, [[n1 + 0.15, yF, 0], cb, pinF], 0.055),
    cbr: (b) => { b.add(MT.under, K.cylX(0.1, 0.12, 20).translate(cb[0], cb[1], cb[2])); b.add(MT.rubber, K.torus(0.1, 0.025, 6, 20).rotateY(Math.PI / 2).translate(cb[0], cb[1], cb[2]));
      b.add(MT.under, K.rbox(0.1, S.ff[2] - cb[1] - 0.05, 0.42, 0.015).translate(cb[0], (S.ff[2] + cb[1] + 0.05) / 2, 0)); },
    cra: (b) => shaft(b, [[n0 - 0.06, yR, 0], pinR], 0.055),
    dif1: dif, dif2: (b) => dif(mx(b)),
    pbk: (b) => { const x = n1 + 0.07; b.add(MT.bright, K.cylX(0.2, 0.025, 30).translate(x, yF, 0)); b.add(MT.red, K.rbox(0.09, 0.14, 0.14, 0.02).translate(x, yF + 0.2, 0));
      b.add(MT.under, K.cyl(0.06, 0.06, 0.16, 14).translate(x, yF + 0.33, 0)); H.hose(b, [[x, yF + 0.41, 0], [x - 0.15, yF + 0.45, 0.1], [n1 - 0.2, ny1, 0.2]], 0.01, MT.hyd); },
  };
  [[AX, 1], [AX, -1], [-AX, 1], [-AX, -1]].forEach(([x, s], i) => { F["brk" + (i + 1)] = (b) => brk(b, x, s); });
  return F;
}

/* ======================= хутга, цацрагийн холбох цэг ======================= */
function blade(S) {
  const B = S.bl, Wc = B.W - 2 * B.wing * Math.cos(B.wa), bx = B.x, by = B.y, H = B.H;
  const PF = [[0, 0], [-0.05, 0.2 * H], [-0.12, 0.42 * H], [-0.15, 0.6 * H], [-0.12, 0.78 * H], [-0.04, 0.91 * H], [0.08, H]];
  return { Wc, bx, by, H, PF, arm: (s) => [bx - 0.42, by + 0.28, s * S.piv[2]], lift: (s) => [bx - 0.4, by + 0.72 * H, s * S.liftB[2]], tilt: (s) => [bx - 0.4, by + 0.86 * H, s * (Wc / 2 - 0.3)] };
}

/* ======================= гидравлик ба жолоо (D) ======================= */
function fillHyd(c) {
  const { K, MT, S, H, BL } = c, [a0, a1, y0, y1, z0, z1] = S.htk, hm = [(a0 + a1) / 2, y0, (z0 + z1) / 2], [mx0, mx1, my, mz] = S.mcv, [ppx, ppy, ppz] = S.pmp, sv = S.stv;
  const [sr, sf, sy, sz] = S.st, rx = -S.E.rad[0];
  const pump = (b, z) => { b.add(MT.eng, K.cylX(0.11, 0.3, 20).translate(ppx, ppy, z)); b.add(MT.eng, K.rbox(0.1, 0.2, 0.2, 0.02).translate(ppx - 0.2, ppy, z));
    for (const dy of [-0.13, 0.13]) b.add(MT.steel, K.cyl(0.035, 0.035, 0.06, 10).translate(ppx + 0.02, ppy + dy, z)); };
  const F = {
    htk: (b) => { b.add(MT.paint, K.rbox(a1 - a0, y1 - y0, z1 - z0, 0.04).translate(hm[0], (y0 + y1) / 2, hm[2]));
      b.add(MT.black, K.box(0.1, 0.16, 0.012).translate(hm[0] - 0.15, y0 + (y1 - y0) * 0.45, z1 + 0.004)); b.add(MT.glass, K.box(0.07, 0.12, 0.014).translate(hm[0] - 0.15, y0 + (y1 - y0) * 0.45, z1 + 0.008));
      b.add(MT.black, K.cyl(0.04, 0.05, 0.08, 12).translate(a0 + 0.12, y1 + 0.04, hm[2])); b.add(MT.steel, K.cyl(0.02, 0.02, 0.04, 8).translate(hm[0], y0 - 0.01, z0 + 0.1)); },
    hft: (b) => { b.add(MT.lamp, K.cyl(0.075, 0.075, 0.24, 18).translate(hm[0] + 0.15, y1 + 0.12, hm[2])); b.add(MT.black, K.cyl(0.085, 0.085, 0.05, 18).translate(hm[0] + 0.15, y1 + 0.26, hm[2])); },
    ipm: (b) => pump(b, ppz), spm: (b) => pump(b, -ppz),
    mcv: (b) => { const n = 3, dx = (mx1 - mx0) / n; for (let i = 0; i < n; i++) { const x = mx0 + dx * (i + 0.5); b.add(MT.eng, K.rbox(dx * 0.92, 0.24, 0.36, 0.01).translate(x, my, mz));
      b.add(MT.steel, K.cylZ(0.022, 0.08, 10).translate(x, my + 0.03, mz + 0.22)); b.add(MT.black, K.rbox(0.05, 0.06, 0.05, 0.01).translate(x, my + 0.03, mz + 0.27));
      for (const dz of [-0.08, 0.08]) b.add(MT.steel, K.cyl(0.025, 0.025, 0.05, 8).translate(x, my + 0.14, mz + dz)); }
      for (const x of [mx0 - 0.03, mx1 + 0.03]) b.add(MT.eng, K.rbox(0.08, 0.28, 0.4, 0.01).translate(x, my, mz)); },
    stv: (b) => { b.add(MT.eng, K.rbox(0.22, 0.18, 0.2, 0.02).translate(sv[0], sv[1], sv[2])); b.add(MT.steel, K.cyl(0.04, 0.04, 0.12, 12).translate(sv[0], sv[1] + 0.15, sv[2]));
      for (let i = 0; i < 4; i++) b.add(MT.steel, K.cylX(0.022, 0.05, 8).translate(sv[0] - 0.13, sv[1] - 0.04, sv[2] - 0.07 + i * 0.05)); },
    plv: (b) => { const x = mx0 - 0.22; b.add(MT.alu, K.rbox(0.18, 0.14, 0.16, 0.01).translate(x, my, mz)); for (let i = 0; i < 3; i++) b.add(MT.black, K.cyl(0.022, 0.022, 0.07, 8).translate(x - 0.06 + i * 0.06, my
      + 0.1, mz)); },
    acc: (b) => { const x = mx0 - 0.44; b.add(MT.red, K.cyl(0.07, 0.07, 0.22, 18).translate(x, my + 0.02, mz)); b.add(MT.red, K.sphere(0.07, 16, 8).translate(x, my + 0.13, mz)); b.add(MT.steel, K.cyl(0.02, 0.02,
      0.06, 8).translate(x, my - 0.12, mz)); },
    ioc: (b) => { const x = rx - 0.07; b.add(MT.rad, K.box(0.05, 0.3, 0.44).translate(x, 2.14, 0.33)); b.add(MT.under, K.box(0.06, 0.32, 0.03).translate(x, 2.14, 0.56));
      H.hose(b, [[x + 0.02, 2.0, 0.5], [x + 0.5, S.rf[3] + 0.04, S.rf[4] - 0.12], [a0 - 0.2, S.rf[3] + 0.1, S.rf[4] - 0.1], [hm[0], y0 - 0.02, z0 + 0.12]], 0.022, MT.hyd); },
    hhf: (b) => { const st = [mx1 + 0.04, my + 0.05, mz];
      for (const s of [1, -1]) { const L2 = [S.liftB[0], S.liftB[1], s * S.liftB[2]]; for (const dz of [-0.03, 0.03]) H.hose(b, [st, [mx1 + 0.3, my + 0.12, s * 0.25 + dz], [L2[0] - 0.25, L2[1] - 0.1, L2[2] * 0.85
        + dz], [L2[0] - 0.05, L2[1] - 0.04, L2[2] - s * 0.08 + dz]], 0.017); }
      const T2 = S.tiltB; for (const dz of [-0.03, 0.03]) H.hose(b, [st, [mx1 + 0.45, my - 0.05, 0.15 + dz], [T2[0] - 0.3, T2[1] + 0.1, T2[2] + dz], [T2[0] - 0.05, T2[1] + 0.03, T2[2] - 0.08 + dz]], 0.016); },
    hsh: (b) => { for (const s of [1, -1]) for (const [x, dy] of [[sr, 0.05], [sf, -0.05]]) H.hose(b, [[sv[0] - 0.05, sv[1] - 0.08, sv[2]], [sv[0] + 0.1, sy + 0.25, s * 0.3], [x - 0.12 * Math.sign(x), sy + 0.12 + dy,
      s * (sz - 0.05)],
      [x, sy + 0.06, s * sz]], 0.014); },
    hps: (b) => { H.hose(b, [[hm[0], y0 + 0.04, z0 + 0.06], [hm[0] + 0.3, S.rf[3] + 0.2, 0.75], [ppx - 0.4, ppy + 0.1, 0.4], [ppx - 0.2, ppy, ppz]], 0.035);
      H.hose(b, [[ppx - 0.2, ppy - 0.05, ppz], [ppx - 0.4, ppy - 0.12, 0.1], [ppx - 0.4, ppy - 0.12, -0.1], [ppx - 0.2, ppy - 0.05, -ppz]], 0.03);
      H.hose(b, [[ppx + 0.02, ppy + 0.14, ppz], [0.0, S.hu + 0.25, 0.25], [mx0 - 0.3, my + 0.1, 0.15], [mx0 + 0.05, my + 0.13, mz]], 0.022);
      H.hose(b, [[ppx + 0.02, ppy + 0.14, -ppz], [ppx + 0.1, ppy + 0.28, -0.3], [sv[0] + 0.12, sv[1], sv[2]]], 0.02); },
  };
  F.lc1 = (b) => H.cylAct(b, [S.liftB[0], S.liftB[1], S.liftB[2]], BL.lift(1), 0.085, 0.05, 0.56); F.lc2 = (b) => H.cylAct(b, [S.liftB[0], S.liftB[1], -S.liftB[2]], BL.lift(-1), 0.085, 0.05, 0.56);
  F.tcy = (b) => H.cylAct(b, S.tiltB, BL.tilt(1), 0.08, 0.048, 0.58);
  const sc = (b, s) => H.cylAct(b, [sr, sy, s * sz], [sf, sy, s * sz], 0.075, 0.045, 0.55, MT.paint, null, "y");
  F.sc1 = (b) => sc(b, 1); F.sc2 = (b) => sc(b, -1);
  return F;
}

/* ======================= цахилгаан систем (E) ======================= */
function fillElec(c) {
  const { K, MT, S, H, mx } = c, E = S.E, [ex0, ex1, yb, w] = E.en, xc = (ex0 + ex1) / 2;
  const [bx0, bx1, bz0, bz1, bh] = S.bbx, by = S.plat + 0.01, bzm = (bz0 + bz1) / 2, [kx0, kx1, ktop, kh] = S.cab, ky = S.plat + 0.04, dsw = [bx1 + 0.03, by + bh * 0.55, bzm];
  const gx = -E.guard[1], gtop = E.guard[2], cw = S.cw, [f0, f1, , fy1] = S.ff;
  const bat = (b, i) => { const zw = (bz1 - bz0) / 2 - 0.03, z = bz0 + 0.02 + zw / 2 + i * (zw + 0.02), x = (bx0 + bx1) / 2, hgt = bh - 0.12;
    b.add(MT.black, K.rbox(bx1 - bx0 - 0.06, hgt, zw, 0.01).translate(x, by + 0.02 + hgt / 2, z));
    b.add(MT.red, K.cyl(0.02, 0.022, 0.04, 10).translate(x + 0.15, by + 0.04 + hgt, z)); b.add(MT.black, K.cyl(0.02, 0.022, 0.04, 10).translate(x - 0.15, by + 0.04 + hgt, z));
    b.add(MT.red, K.rbox(0.07, 0.03, 0.06, 0.008).translate(x + 0.15, by + 0.07 + hgt, z)); };
  const F = {
    bt1: (b) => bat(b, 0), bt2: (b) => bat(b, 1),
    bbx: (b) => { b.add(MT.paint, K.rbox(bx1 - bx0 + 0.04, 0.04, bz1 - bz0 + 0.04, 0.012).translate((bx0 + bx1) / 2, by + bh + 0.02, bzm));
      for (const z of [bz1 + 0.01, bz0 - 0.01]) b.add(MT.paint, K.box(bx1 - bx0 + 0.02, bh, 0.02).translate((bx0 + bx1) / 2, by + bh / 2, z));
      b.add(MT.paint, K.box(0.02, bh, bz1 - bz0).translate(bx0 - 0.01, by + bh / 2, bzm)); b.add(MT.steel, K.box(0.03, 0.05, 0.08).translate(bx1 + 0.02, by + bh - 0.04, bzm + 0.12)); },
    dsw: (b) => { b.add(MT.black, K.rbox(0.03, 0.16, 0.16, 0.01).translate(dsw[0], dsw[1], dsw[2])); b.add(MT.black, K.cylX(0.04, 0.03, 16).translate(dsw[0] + 0.03, dsw[1], dsw[2]));
      b.add(MT.red, K.rbox(0.03, 0.12, 0.03, 0.01).translate(dsw[0] + 0.055, dsw[1], dsw[2])); },
    gnd: (b) => { const g = mx(b), p0 = [ex0 + 0.35, yb + 0.05, -w - 0.02], p1 = [ex0 + 0.38, E.rail[3] - 0.02, -E.rail[4] + E.rail[5] / 2 + 0.01];
      g.add(MT.copper, K.tube([p0, [ex0 + 0.37, yb - 0.08, -w - 0.06], p1], 0.012, 10, 6)); for (const p of [p0, p1]) g.add(MT.steel, K.cylZ(0.022, 0.02, 8).translate(p[0], p[1], p[2])); },
    alt: (b) => { const g = mx(b), p = [ex1 - 0.14, yb + 0.55, -w - 0.12]; g.add(MT.alu, K.cylX(0.11, 0.2, 22).translate(p[0], p[1], p[2])); g.add(MT.steel, K.cylX(0.07, 0.04, 18).translate(p[0] + 0.13, p[1], p[2]));
      if (K.hi) for (let i = 0; i < 8; i++) g.add(MT.black, K.box(0.12, 0.012, 0.02).translate(0, 0.1, 0).rotateX((i * TAU) / 8).translate(p[0], p[1], p[2])); g.add(MT.red, K.cyl(0.015, 0.015, 0.04,
        8).translate(p[0] - 0.05, p[1] + 0.12, p[2])); },
    stm: (b) => { const g = mx(b), p = [ex0 + 0.42, yb + 0.12, -w - 0.12]; g.add(MT.black, K.cylX(0.085, 0.32, 18).translate(p[0], p[1], p[2])); g.add(MT.black, K.cylX(0.045, 0.18, 12).translate(p[0] + 0.02, p[1]
      + 0.12, p[2]));
      g.add(MT.steel, K.cylX(0.05, 0.05, 12).translate(p[0] - 0.18, p[1], p[2])); },
    ecm: (b) => { const g = mx(b), p = [xc + 0.15, yb + 0.36, -w - 0.07]; g.add(MT.alu, K.rbox(0.36, 0.26, 0.04, 0.01).translate(p[0], p[1], p[2]));
      for (const dx of [-0.08, 0.08]) g.add(MT.black, K.box(0.1, 0.06, 0.04).translate(p[0] + dx, p[1] - 0.15, p[2] - 0.01)); if (K.hi) for (let i = 0; i < 7; i++) g.add(MT.alu, K.box(0.006, 0.22,
        0.02).translate(p[0] - 0.15 + i * 0.05, p[1], p[2] - 0.03)); },
    mcm: (b) => { const p = [kx0 + 0.12, ky + 0.42, -kh + 0.28]; b.add(MT.alu, K.rbox(0.05, 0.22, 0.32, 0.01).translate(p[0], p[1], p[2])); b.add(MT.black, K.box(0.04, 0.06, 0.1).translate(p[0] + 0.04, p[1] - 0.06,
      p[2])); },
    fus: (b) => { const p = [kx0 + 0.55, ky + 0.42, kh - 0.09]; b.add(MT.black, K.rbox(0.32, 0.22, 0.04, 0.01).translate(p[0], p[1], p[2]));
      const C = [MT.amber, MT.red, MT.lamp, MT.tool]; for (let i = 0; i < 12; i++) b.add(C[i % 4], K.box(0.02, 0.035, 0.012).translate(p[0] - 0.12 + (i % 6) * 0.045, p[1] + 0.04 - Math.floor(i / 6) * 0.07,
        p[2] - 0.026)); },
    hrn: (b) => { const r = 0.013, cb = MT.cabl, st = [-(ex0 + 0.42), yb + 0.12, -w - 0.22];
      H.hose(b, [[(bx0 + bx1) / 2, by + 0.06, bzm], [bx1 - 0.05, by - 0.06, bzm], [dsw[0] - 0.03, dsw[1], dsw[2]]], r, cb);
      H.hose(b, [[dsw[0], dsw[1] - 0.05, dsw[2]], [dsw[0] + 0.05, S.rf[3] + 0.1, -S.rf[4] - 0.1], [-2.2, S.rf[3] + 0.06, -S.rf[4] - 0.08], st], 0.018, cb);
      H.hose(b, [[st[0] + 0.1, st[1] + 0.1, st[2]], [-(ex1 - 0.3), yb + 0.4, -w - 0.18], [-(ex1 - 0.14), yb + 0.45, -w - 0.14]], 0.01, cb);
      H.hose(b, [[dsw[0], dsw[1] + 0.05, dsw[2]], [kx0 + 0.3, ky - 0.05, -kh + 0.1], [kx0 + 0.55, ky + 0.2, kh - 0.2], [kx0 + 0.55, ky + 0.3, kh - 0.12]], r, cb);
      H.hose(b, [[kx0 + 0.15, ky + 0.3, -kh + 0.28], [kx0 + 0.1, ky - 0.1, -0.4], [-2.6, S.rf[3] + 0.08, -0.55], [gx + 0.1, gtop - 0.15, -E.guard[3] + 0.15], [gx + 0.05, gtop + 0.05, -E.guard[3] + 0.15]], r, cb);
      H.hose(b, [[gx + 0.05, gtop + 0.05, -E.guard[3] + 0.15], [gx + 0.02, gtop + 0.02, 0], [gx + 0.05, gtop + 0.05, E.guard[3] - 0.15]], 0.01, cb);
      H.hose(b, [[gx + 0.1, gtop - 0.3, -0.3], [cw[1] + 0.05, cw[3] - 0.1, -0.2], [cw[0] + 0.05, cw[3] - 0.2, 0.25]], 0.01, cb);
      H.hose(b, [[kx0 + 0.1, ky + 0.3, kh - 0.15], [kx0 + 0.05, ktop - 0.12, kh - 0.1], [kx1 - 0.1, ktop - 0.1, kh - 0.12]], 0.01, cb); },
    hrx: (b) => { const cb = MT.cabl;
      H.hose(b, [[S.rf[1] - 0.1, S.rf[3] + 0.02, -0.32], [-0.15, S.hu + 0.12, -0.36], [0.15, S.hu + 0.12, -0.36], [f0 + 0.1, fy1 + 0.02, -0.3]], 0.022, cb);
      H.hose(b, [[f0 + 0.1, fy1 + 0.02, -0.3], [S.mcv[0] - 0.1, fy1 + 0.04, -0.3], [S.mcv[0] + 0.2, S.mcv[2] + 0.12, -0.15]], 0.012, cb);
      for (const s of [1, -1]) H.hose(b, [[S.mcv[0] - 0.1, fy1 + 0.04, -0.3], [2.3, fy1 + 0.06, s * 0.4], [2.6, 2.3, s * (S.liftB[2] - 0.1)], [2.6, 2.4, s * S.liftB[2]]], 0.01, cb);
      if (K.hi) for (const x of [-0.08, 0.08]) b.add(MT.black, K.box(0.03, 0.05, 0.05).translate(x, S.hu + 0.12, -0.36)); },
    lfr: (b) => { for (const s of [-1, 1]) { H.lamp(b, [2.6, 2.46, s * S.liftB[2]], 1); H.lamp(b, [kx1 - 0.02, ktop + 0.04, s * (kh - 0.14)], 1, null, 0.9); } },
    lrr: (b) => { for (const s of [-1, 1]) { H.lamp(b, [kx0 + 0.02, ktop + 0.04, s * (kh - 0.14)], -1, null, 0.9); H.lamp(b, [gx - 0.06, gtop + 0.1, s * (E.guard[3] - 0.15)], -1); } },
    bcn: (b) => { const p = [kx0 + 0.38, ktop + 0.02, -kh + 0.3]; b.add(MT.black, K.cyl(0.08, 0.09, 0.05, 18).translate(p[0], p[1] + 0.025, p[2])); b.add(MT.amber, K.cyl(0.065, 0.075, 0.13, 18).translate(p[0], p[1]
      + 0.115, p[2]));
      b.add(MT.amber, K.sphere(0.065, 16, 8).translate(p[0], p[1] + 0.18, p[2])); },
    bal: (b) => { const p = [cw[0] - 0.03, cw[3] - 0.25, 0.3]; b.add(MT.black, K.rbox(0.08, 0.12, 0.16, 0.015).translate(p[0], p[1], p[2])); if (K.hi) for (let i = 0; i < 4; i++) b.add(MT.grate, K.box(0.01, 0.012,
      0.12).translate(p[0] - 0.042, p[1] - 0.04 + i * 0.027, p[2])); },
    cam: (b) => { const p = [gx - 0.02, gtop + 0.08, 0]; b.add(MT.black, K.rbox(0.1, 0.08, 0.1, 0.015).translate(p[0], p[1], p[2])); b.add(MT.glass, K.cylX(0.025, 0.02, 14).translate(p[0] - 0.055, p[1], p[2]));
      b.add(MT.black, K.box(0.12, 0.012, 0.12).translate(p[0], p[1] + 0.05, p[2])); },
    sen: (b) => { for (const p of [[-(ex0 + 0.12), E.tc[2] - 0.32, -0.32], [-(ex1 - 0.08), yb + 0.92, -0.08], [(S.htk[0] + S.htk[1]) / 2 - 0.1, S.htk[2] + 0.12, S.htk[4] - 0.01], [S.trn[0] + 0.2, S.trn[2] + 0.3,
      -S.trn[4] - 0.02]]) {
      b.add(MT.black, K.cyl(0.022, 0.022, 0.08, 10).translate(p[0], p[1], p[2])); b.add(MT.amber, K.rbox(0.04, 0.03, 0.04, 0.005).translate(p[0], p[1] + 0.05, p[2])); } },
    mon: (b) => { const p = [kx1 - 0.16, ky + 0.92, kh - 0.28]; b.add(MT.black, K.rbox(0.05, 0.2, 0.26, 0.01).rotateZ(-0.25).translate(p[0], p[1], p[2])); b.add(MT.glass, K.box(0.006, 0.15,
      0.2).rotateZ(-0.25).translate(p[0] - 0.03, p[1] + 0.01, p[2]));
      b.add(MT.black, K.cyl(0.015, 0.015, 0.3, 8).translate(p[0] + 0.02, p[1] - 0.2, p[2])); },
  };
  return F;
}

/* ======================= хутга, түлхэх цацраг, бүхээг (F) ======================= */
function fillEquip(c) {
  const { K, MT, S, BL } = c, B = S.bl, { Wc, bx, by, H: BH, PF } = BL;
  const band = PF.concat(PF.slice().reverse().map((p) => [p[0] - 0.035, p[1]]));
  const endP = PF.map(([x, y]) => [x + 0.02, y]).concat([[-0.46, 0.96 * BH], [-0.46, 0.04 * BH]]);
  const wingG = (g, s, z0) => g.translate(0, 0, s * z0).rotateY(s * B.wa).translate(bx, by, (s * Wc) / 2);
  function bld(b) {
    b.add(MT.rail, K.ext(K.shape(band), Wc, 0.004).translate(bx, by, 0));
    b.add(MT.paint, K.box(0.26, 0.2, Wc).translate(bx - 0.28, by + 0.83 * BH, 0)); b.add(MT.paint, K.box(0.3, 0.22, Wc).translate(bx - 0.27, by + 0.16 * BH, 0));
    b.add(MT.paint, K.box(0.03, 0.62 * BH, Wc).translate(bx - 0.4, by + 0.5 * BH, 0));
    const nr = 5; for (let i = 0; i < nr; i++) { const z = -Wc / 2 + 0.1 + (i * (Wc - 0.2)) / (nr - 1); b.add(MT.paint, K.plate([[-0.06, 0.05 * BH], [-0.42, 0.1 * BH], [-0.42, 0.93 * BH], [-0.08, 0.94 * BH], [-0.14,
      0.6 * BH]], 0.04, z).translate(bx, by, 0)); }
    for (const s of [-1, 1]) {
      b.add(MT.rail, wingG(K.ext(K.shape(band), B.wing, 0.004), s, B.wing / 2));
      b.add(MT.paint, wingG(K.plate(endP, 0.03, 0), s, B.wing - 0.015));
      b.add(MT.paint, wingG(K.box(0.26, 0.2, B.wing).translate(-0.28, 0.83 * BH, 0), s, B.wing / 2));
      const a = BL.arm(s), l = BL.lift(s), t = BL.tilt(s);
      for (const dz of [-0.1, 0.1]) { b.add(MT.paint, K.plate([[a[0] + 0.02, a[1] - 0.15], [a[0] + 0.36, a[1] - 0.2], [a[0] + 0.36, a[1] + 0.3], [a[0] + 0.02, a[1] + 0.12]], 0.04, a[2] + dz));
        b.add(MT.paint, K.plate([[l[0] - 0.02, l[1] - 0.1], [l[0] + 0.3, l[1] - 0.12], [l[0] + 0.3, l[1] + 0.12], [l[0] - 0.02, l[1] + 0.08]], 0.035, l[2] + dz));
        b.add(MT.paint, K.plate([[t[0] - 0.02, t[1] - 0.08], [t[0] + 0.3, t[1] - 0.1], [t[0] + 0.3, t[1] + 0.1], [t[0] - 0.02, t[1] + 0.07]], 0.035, t[2] + dz)); }
    }
  }
  function edg(b) {
    const n = 3, sw = Wc / n;
    for (let i = 0; i < n; i++) { const z = -Wc / 2 + sw * (i + 0.5); b.add(MT.steel, K.box(0.04, 0.26, sw - 0.012).translate(bx - 0.005, by + 0.12, z));
      if (K.hi) for (let j = 0; j < 4; j++) b.add(MT.black, K.cylX(0.018, 0.012, 6).translate(bx + 0.017, by + 0.17, z - sw / 2 + 0.15 + (j * (sw - 0.3)) / 3)); }
  }
  const eb = (b, s) => { b.add(MT.steel, wingG(K.plate([[0.01, -0.005], [0.06, 0.02], [0.02, 0.28], [-0.03, 0.28], [-0.03, -0.005]], B.wing * 0.98, 0), s, B.wing / 2));
    b.add(MT.steel, wingG(K.box(0.08, 0.1, 0.06).translate(0.0, 0.05, 0), s, B.wing - 0.03)); };
  const pa = (b, s) => { const p = [S.piv[0], S.piv[1], s * S.piv[2]], a = BL.arm(s);
    b.add(MT.paint, K.beam([p[0] + 0.1, p[1], p[2]], [a[0] + 0.05, a[1], a[2]], 0.18, 0.3, [0, 1, 0], 0.03));
    b.add(MT.paint, K.cylZ(0.13, 0.2, 22).translate(p[0], p[1], p[2])); b.add(MT.steel, K.cylZ(0.055, 0.34, 12).translate(p[0], p[1], p[2])); b.add(MT.steel, K.cylZ(0.06, 0.36, 12).translate(a[0], a[1], a[2]));
    b.add(MT.amber, K.cylZ(0.012, 0.03, 6).translate(p[0], p[1] + 0.1, p[2] + s * 0.11)); };
  const trb = (b) => { const a = [S.tiltB[0], S.tiltB[1], -S.tiltB[2]], e = BL.tilt(-1), m1 = lerp3(a, e, 0.45), m2 = lerp3(a, e, 0.6);
    b.add(MT.paint, K.rodG(a, m1, 0.065, 0.065, 16)); b.add(MT.bright, K.rodG(m1, m2, 0.04, 0.04, 12)); b.add(MT.paint, K.rodG(m2, e, 0.065, 0.065, 16));
    b.add(MT.iron, K.rodG(lerp3(a, e, 0.5), lerp3(a, e, 0.55), 0.075, 0.075, 6)); for (const p of [a, e]) b.add(MT.iron, K.cylZ(0.07, 0.12, 14).translate(p[0], p[1], p[2])); };
  function cab(b) {
    const [x0, x1, top, kh] = S.cab, y0 = S.plat + 0.04, yw = y0 + 0.42, yt = top - 0.15, xm = (x0 + x1) / 2;
    for (const xx of [x0 + 0.05, x1 - 0.05]) for (const s of [-1, 1]) b.add(MT.paint, K.rbox(0.1, yt - y0, 0.1, 0.02).translate(xx, (y0 + yt) / 2, s * (kh - 0.05)));
    for (const s of [-1, 1]) b.add(MT.paint, K.rbox(0.07, yt - y0, 0.07, 0.015).translate(xm - 0.05, (y0 + yt) / 2, s * (kh - 0.04)));
    b.add(MT.roof, K.rbox(x1 - x0 + 0.16, 0.15, 2 * kh + 0.16, 0.04).translate(xm, top - 0.075, 0));
    b.add(MT.roof, K.rbox(0.55, 0.14, 0.75, 0.03).translate(x0 + 0.38, top + 0.07, 0));
    b.add(MT.paint, K.box(0.03, yw - y0, 2 * kh - 0.1).translate(x1 - 0.03, (y0 + yw) / 2, 0)); b.add(MT.paint, K.box(0.03, yw - y0, 2 * kh - 0.1).translate(x0 + 0.03, (y0 + yw) / 2, 0));
    for (const s of [-1, 1]) b.add(MT.paint, K.box(x1 - x0 - 0.1, yw - y0 - 0.08, 0.03).translate(xm, (y0 + yw) / 2 - 0.04, s * (kh - 0.03)));
    b.add(MT.glass, K.box(0.012, yt - yw, 2 * kh - 0.16).translate(x1 - 0.04, (yw + yt) / 2, 0)); b.add(MT.glass, K.box(0.012, yt - yw, 2 * kh - 0.16).translate(x0 + 0.04, (yw + yt) / 2, 0));
    for (const s of [-1, 1]) b.add(MT.glass, K.box(x1 - x0 - 0.14, yt - yw + 0.08, 0.012).translate(xm, (yw + yt) / 2 - 0.04, s * (kh - 0.04)));
    b.add(MT.black, K.box(x1 - xm - 0.1, 0.03, 0.02).translate((xm + x1) / 2, (yw + yt) / 2, -kh + 0.02)); b.add(MT.steel, K.box(0.12, 0.03, 0.03).translate(xm + 0.15, yw + 0.1, -kh + 0.01));
    b.add(MT.black, K.box(0.015, 0.5, 0.025).rotateX(0.5).translate(x1 - 0.02, yw + 0.3, 0.1));
    // жолооны хүрд ба хөшүүрэг
    b.add(MT.black, K.torus(0.18, 0.018, 6, 24).rotateZ(Math.PI / 2 - 0.5).translate(x0 + 1.25, y0 + 0.85, 0)); b.add(MT.black, K.cyl(0.03, 0.04, 0.6, 10).rotateZ(-0.5).translate(x0 + 1.37, y0 + 0.6, 0));
    for (const s of [-1, 1]) { const zc = s * 0.38; b.add(MT.seat, K.rbox(0.42, 0.3, 0.16, 0.03).translate(x0 + 0.8, y0 + 0.3, zc));
      b.add(MT.black, K.cyl(0.018, 0.022, 0.16, 8).translate(x0 + 0.95, y0 + 0.53, zc)); b.add(MT.black, K.sphere(0.04, 12, 8).translate(x0 + 0.95, y0 + 0.63, zc)); }
    b.add(MT.black, K.cyl(0.006, 0.006, 0.5, 6).translate(x0 + 0.2, top + 0.25, kh - 0.2));
  }
  function sea(b) {
    const [x0] = S.cab, y0 = S.plat + 0.04, x = x0 + 0.72;
    b.add(MT.black, K.rbox(0.36, 0.26, 0.36, 0.02).translate(x, y0 + 0.13, 0)); b.add(MT.seat, K.rbox(0.5, 0.12, 0.5, 0.04).translate(x, y0 + 0.32, 0));
    b.add(MT.seat, K.rbox(0.12, 0.62, 0.48, 0.04).rotateZ(-0.16).translate(x - 0.28, y0 + 0.68, 0)); b.add(MT.seat, K.rbox(0.1, 0.18, 0.3, 0.03).translate(x - 0.34, y0 + 1.08, 0));
    b.add(MT.amber, K.box(0.03, 0.05, 0.42).translate(x + 0.02, y0 + 0.42, 0));
  }
  function stp(b) { // зүүн талын шат, хашлага
    const x = -0.62, z = -S.deck[3] + 0.08, y0 = 0.55, y1 = S.plat;
    for (const dx of [-0.2, 0.2]) b.add(MT.paint, K.box(0.04, y1 - y0, 0.05).translate(x + dx, (y0 + y1) / 2, z));
    for (let i = 0; i < 5; i++) b.add(MT.grate, K.box(0.38, 0.03, 0.2).translate(x, y0 + 0.05 + (i * (y1 - y0 - 0.15)) / 4, z + 0.08));
    const rl = (pts) => { b.add(MT.paint, K.tube(pts, 0.018, 12, 6)); for (const p of pts.slice(1, -1)) b.add(MT.paint, K.cyl(0.016, 0.016, 0.45, 6).translate(p[0], p[1] - 0.225, p[2])); };
    for (const s of [-1, 1]) rl([[S.deck[0] + 0.1, y1 + 0.95, s * (S.deck[3] - 0.04)], [-2.0, y1 + 0.95, s * (S.deck[3] - 0.04)], [S.deck[1] - 0.12, y1 + 0.95, s * (S.deck[3] - 0.04)]]);
    b.add(MT.paint, K.tube([[x - 0.2, y0 + 0.4, z - 0.02], [x - 0.22, y1 + 0.2, z - 0.02], [x - 0.3, y1 + 0.95, z + 0.05]], 0.016, 10, 6));
    b.add(MT.paint, K.tube([[x + 0.2, y0 + 0.4, z - 0.02], [x + 0.22, y1 + 0.2, z - 0.02], [x + 0.35, y1 + 0.95, z + 0.05]], 0.016, 10, 6));
  }
  function mir(b) {
    const [, x1, top, kh] = S.cab;
    for (const s of [-1, 1]) { const a = [x1 - 0.04, top - 0.45, s * kh], e = [x1 + 0.08, top - 0.52, s * (kh + 0.26)];
      b.add(MT.black, K.rodG(a, e, 0.012, 0.012, 8)); b.add(MT.black, K.rbox(0.04, 0.24, 0.16, 0.015).translate(e[0], e[1], e[2])); b.add(MT.chrome, K.box(0.006, 0.2, 0.13).translate(e[0] - 0.022, e[1], e[2])); }
  }
  function fex(b) {
    const p = [-1.95, S.plat + 0.01, -1.5];
    b.add(MT.red, K.cyl(0.07, 0.07, 0.42, 18).translate(p[0], p[1] + 0.24, p[2])); b.add(MT.red, K.sphere(0.07, 14, 8).translate(p[0], p[1] + 0.45, p[2]));
    b.add(MT.black, K.rbox(0.06, 0.06, 0.08, 0.01).translate(p[0], p[1] + 0.53, p[2])); b.add(MT.black, K.tube([[p[0], p[1] + 0.52, p[2] + 0.03], [p[0] + 0.06, p[1] + 0.4, p[2] + 0.08], [p[0] + 0.05, p[1] + 0.2,
      p[2] + 0.08]], 0.01, 8, 6));
    b.add(MT.steel, K.box(0.16, 0.4, 0.03).translate(p[0], p[1] + 0.25, p[2] - 0.08));
  }
  function cwt(b) { // арын жин, чирэх чих
    const [x0, x1, y0, y1, hz] = S.cw;
    b.add(MT.paint, K.rbox(x1 - x0, y1 - y0, 2 * hz, 0.06).translate((x0 + x1) / 2, (y0 + y1) / 2, 0));
    b.add(MT.paint, K.plate([[x0, y0 + 0.25], [x0 + 0.1, y0], [x1, y0], [x1, y0 + 0.3]], 2 * hz - 0.1, 0, 0));
    for (const s of [-1, 1]) b.add(MT.black, K.box(0.012, 0.32, 0.4).translate(x0 - 0.004, y0 + 0.55, s * 0.6));
    b.add(MT.under, K.box(0.14, 0.12, 0.34).translate(x0 - 0.05, y0 + 0.2, 0)); b.add(MT.steel, K.cyl(0.04, 0.04, 0.26, 12).translate(x0 - 0.08, y0 + 0.2, 0));
    if (K.hi) for (let i = 0; i < 4; i++) b.add(MT.steel, K.cylX(0.02, 0.03, 8).translate(x1 + 0.01, y0 + 0.25 + (i % 2) * 0.7, (i < 2 ? -1 : 1) * 0.35));
  }
  return { bld, edg, eb1: (b) => eb(b, 1), eb2: (b) => eb(b, -1), pa1: (b) => pa(b, 1), pa2: (b) => pa(b, -1), trb, cab, sea, stp, mir, fex, cwt };
}

/* ======================= эд анги, хэмжилт ======================= */
const num = (k, n, u, nom, ok, fix, tool, o = {}) => Object.assign({ k, n, u, nom, ok, tool, model: true }, fix ? { fix } : {}, o);
const go = (k, n, tool, o = {}) => Object.assign({ k, n, kind: "go", tool, model: true }, o);
const ndt = (k, n, tool, o = {}) => Object.assign({ k, n, kind: "ndt", tool, model: true }, o);
const SIDE = ["урд баруун", "урд зүүн", "хойд баруун", "хойд зүүн"];

function partsA() {
  const WH = [0, 1, 2, 3].map((i) => "wh" + (i + 1)), HB = [0, 1, 2, 3].map((i) => "pfd" + (i + 1)), zs = [1, -1, 1, -1];
  return [
    { k: "frame", fixed: true, n: "Урд ба хойд рам, хугалагдах нугас", ru: "передняя и задняя полурамы, шарнир сочленения",
      info: "Хоёр хагас рам босоо нугасаар холбогдож, жолооны 2 цилиндрээр хугалагдан эргэнэ. Урд рам хутга, урд гүүрийг; хойд рам хөдөлгүүр, дамжуулга, бүхээгийг даана.",
      checks: [ndt("crack", "Нугасны чих, рамын гагнаасны ан цав", "Соронзон нунтгийн НК", { fixN: "Гагнаж засах" }), num("art", "Хугалалтын өнцөг (нэг тийш)", "°", 40, [38, 42], [35, 43],
        "Өнцөг хэмжигч", { d: 0, on: "build", fixN: "Хязгаарлагч тохируулах" })] },
    { k: "alk", op: true, n: "Хугалагдах нугасны түгжээг тавих", nb: "Нугасны түгжээг авч, хадгалах байранд бэхлэх",
      info: "Хоёр рамын хооронд түгжих гулдмайг хуруугаар бэхэлнэ: машин гэнэт хугарч, хоёр рамын завсарт хавчуулах аюулыг арилгана.", dep: ["jack"], tool: "Түгжих гулдмай, хуруу" },
    { k: "jack", op: true, n: "Машиныг домкратаар өргөж, тулгуур тавих", nb: "Тулгуурыг авч, машиныг буулгах",
      info: "Хутгыг газарт тулгаж, рам бүрийн доор гидравлик домкрат ба тулгуур (стенд) тавина. Зөвхөн домкратад найдаж дугуйны доор орохгүй.", dep: ["defl", "hpu", "hpl"],
      tool: "Гидравлик домкрат (≥ 30 т), тулгуур" },
    { k: "defl", op: true, n: "Дугуйн даралтыг бүрэн гаргах", nb: "Хамгаалах торонд дугуйг хийлж, даралтыг тохируулах",
      info: "Олон хэсэгтэй обод: түгжих цагираг даралттай үед тасарч ниснэ. Хавхлагын урд биш, хажууд зогсож даралтыг 0 болгоод хавхлагын зүрхийг авна.", dep: WH,
      tool: { s: "Хавхлагын түлхүүр, урт хоолой", b: "Хийлэх тор, урт хоолойтой манометр" } },
    ...WH.map((k, i) => ({ k, cls: "wh", crit: true, n: "Дугуй ба олон хэсэгтэй обод", ru: "колесо в сборе (шина, обод, замочное кольцо)",
      info: `Том оврын шорооны дугуй (≈2.0 м, сургалтын), олон хэсэгтэй обод ба түгжих цагираг; ${SIDE[i]} байрлал. Кран эсвэл дугуй барих хэрэгслээр л салгана.`,
      dep: [HB[i]], dir: [0, 0.15, zs[i] * 1.7], tool: { s: "Дугуй барих хэрэгсэл, кран", b: "Дугуй барих хэрэгсэл, момент түлхүүр" }, fit: "Самрыг загалмай дарааллаар 2–3 шаттай моментоор чангална",
      checks: [num("tread", "Хээний гүн (төв хэсэгт)", "мм", 70, [30, null], null, "Гүн хэмжигч", { d: 0, repN: "Дугуй солих" }),
        go("rim", "Обод, түгжих цагирагийн ан цав, хэв гажилт", "Нүдэн үзлэг, НК", { repN: "Обод, цагираг солих" }),
        num("pr", "Дугуйн даралт (хүйтэн)", "кПа", 450, [430, 470], [380, 500], "Урт хоолойтой манометр", { d: 0, on: "build", fixN: "Даралт тохируулах" }),
        num("tq", "Дугуйн самрын момент", "Н·м", 1500, [1450, 1550], null, "Момент түлхүүр", { d: 0, on: "build", repN: "Боолт, самар солих" })] })),
    ...HB.map((k, i) => ({ k, cls: "pfd", n: "Захын планетар редуктор", ru: "колёсный планетарный редуктор",
      info: `Дугуйн ступицад суусан планетар араа: гүүрний голын эргэлтийг бууруулж, моментыг өсгөнө (${SIDE[i]}). Дотроо тостой, ступицын холхивчтой.`,
      dep: [i < 2 ? "fax" : "rax"], dir: [0, 0.1, zs[i] * 1.15], tool: "Кран, тусгай траверс",
      checks: [num("fe", "Тосны шинжилгээ: төмрийн хольц", "ppm", 150, [0, 300], [0, 600], "Лабораторийн шинжилгээ", { d: 0, fixN: "Угааж, тос солих", repN: "Редуктор засварлах" }),
        num("play", "Ступицын холхивчийн тэнхлэгийн люфт", "мм", 0.1, [0, 0.25], [0, 0.5], "Индикатор", { d: 2, fixN: "Холхивч тохируулах", repN: "Холхивч солих" })] })),
    { k: "fax", n: "Урд гүүр (рамд хатуу бэхлэгдсэн)", ru: "передний мост (жёстко закреплён)", info: "Урд хагас рамд хатуу боолтлогдсон гүүр: дифференциал, тоормос, хагас гол. Хутганы түлхэлт, ачааллыг даана.",
      dep: [], dir: [0, -0.75, 0], tool: "Гүүр буулгах тэрэг, домкрат",
      checks: [ndt("crack", "Гүүрний их биеийн ан цав", "Соронзон нунтгийн НК", { fixN: "Гагнаж засах" }), num("tq", "Гүүр бэхлэх боолтын момент", "Н·м", 2700, [2600, 2800], null, "Момент түлхүүр",
        { d: 0, on: "build", repN: "Боолт солих" })] },
    { k: "rax", n: "Хойд гүүр (савлагч)", ru: "задний мост (качающийся)", info: "Хойд гүүр тулгуур дээр хөндлөн савлаж (±12° орчим, сургалтын), бартаат газар дөрвөн дугуй газартай шүргэнэ.",
      dep: ["rtr"], dir: [0, -0.75, 0], tool: "Гүүр буулгах тэрэг, домкрат",
      checks: [ndt("crack", "Гүүрний их биеийн ан цав", "Соронзон нунтгийн НК", { fixN: "Гагнаж засах" }), num("osc", "Савлалтын өнцөг (нэг тийш)", "°", 12, [11, 13], [9, 14], "Өнцөг хэмжигч",
        { d: 0, on: "build", fixN: "Хязгаарлагч тохируулах" })] },
    { k: "rtr", n: "Хойд гүүрний савлах тулгуур", ru: "опоры качания заднего моста", info: "Хойд рамын доорх хоёр холхивчит тулгуур: гүүр үүн дээр савлана. Втулк элэгдвэл гүүр мөргөж, рам цохилт авна.", dep: [],
      dir: [0, -0.45, 0], checks: [num("bush", "Тулгуурын втулкийн завсар", "мм", 0.5, [0.2, 1.0], [0.2, 2.0], "Щуп, индикатор", { d: 1, fixN: "Втулк солих", repN: "Тулгуур солих" })] },
    ...[["hpu", "Нугасны дээд хуруу ба холхивч", "верхний шкворень сочленения"], ["hpl", "Нугасны доод хуруу ба холхивч", "нижний шкворень сочленения"]].map(([k, n, ru], i) => ({
      k, n, ru, crit: true, info: "Бөмбөлөг холхивчтой босоо хуруу: хоёр рамын ачааллыг дамжуулж, эргэлтийн тэнхлэг болно. Тосолгоо тасарвал холхивч гацаж, рам ан цавтана.", dep: [],
      dir: [0, i ? -0.6 : 0.7, 0], tool: "Хуруу шахагч, кран",
      checks: [num("gap", "Хуруу ба холхивчийн завсар", "мм", 0.3, [0.1, 0.6], [0.1, 1.2], "Индикатор", { d: 2, fixN: "Шим, втулк солих", repN: "Холхивч, хуруу солих" }),
        go("lube", "Тосолгооны суваг, тос шахах хошуу", "Нүдэн үзлэг", { fix: true, fixN: "Цэвэрлэж, тослох" })] })),
  ];
}
function partsB() {
  return [
    { k: "bay", fixed: true, n: "Хойд рам, хөдөлгүүрийн тасалгаа", ru: "задняя полурама, моторный отсек",
      info: "Хөдөлгүүр, хөргөлтийн систем суух хойд рам ба радиаторын хамгаалах хүрээ. Ажилбарын өмнө хутгыг газарт буулгаж, нугасыг түгжиж, хөдөлгүүрийг хөргөнө.",
      checks: [ndt("crack", "Хойд рам, радиаторын хүрээний ан цав", "Нүдэн үзлэг, НК", { fixN: "Гагнаж засах" }), go("run", "Хөдөлгүүрийг асааж шалгах (даралт, температур, гоожилт)", "Хяналтын самбар",
        { fix: true, on: "build", fixN: "Тохируулах" })] },
    { k: "loto_b", op: true, n: "Хөдөлгүүрийг унтрааж, гол таслуурыг таслах (LOTO)", nb: "Цоож, шошгыг авч, тэжээл өгөх",
      info: "Хутгыг газарт буулгаж, зогсоолын тоормос тавьж, нугасыг түгжинэ; гол таслуурыг таслан цоожилж, «Ажил явагдаж байна» шошго өлгөнө. Хөдөлгүүр хөрсний дараа ажиллана.",
      dep: ["drn", "hoist", "hood", "door_l", "door_r", "pre", "stk", "grl", "ffl"], tool: "Хувийн цоож, шошго" },
    { k: "drn", op: true, n: "Хөргөх шингэн, хөдөлгүүрийн тос юүлэх", nb: "Хөргөх шингэн, тос дүүргэх", info: "Радиатор, хоолой, хөдөлгүүрийг салгахаас өмнө шингэнийг тавиур саванд юүлж, хаягдлыг тусад нь хадгална.",
      dep: ["rad", "chs", "eng"], tool: "Юүлэх тавиур сав, хоолой", checks: [go("lvl", "Түвшин, гоожилт (дүүргэсний дараа)", "Хэмжих саваа, нүдэн үзлэг", { fix: true, on: "build", fixN: "Чангалж, нэмэх" })] },
    { k: "hoist", op: true, n: "Өргөгч кран, траверсыг хөдөлгүүрт холбох", nb: "Краны дүүжлүүрийг салгах",
      info: "Хөдөлгүүрийн өргөх чихэнд траверс холбож, краныг жигд татна. Өргөсөн ачааны доор зогсохгүй, чиглүүлэхдээ олс хэрэглэнэ.",
      dep: ["eng"], tool: "Кран, өргөх траверс" },
    { k: "hood", n: "Хөдөлгүүрийн дээд таг", ru: "капот (верхняя панель)", info: "Хөдөлгүүрийн тасалгааны дээд хавтан: урьдчилсан цэвэрлэгч, яндан нэвтэрнэ. Салгахаас өмнө эдгээрийг авна.",
      dep: ["eng", "tur", "muf", "acl", "rad", "fan", "fsh", "chs", "hoist"], dir: [0, 1.25, 0], tool: "Кран, дүүжлүүр", checks: [go("seal", "Таг, битүүмжлэл, бэхэлгээ", "Нүдэн үзлэг", { fix: true,
        fixN: "Засварлах" })] },
    { k: "door_l", n: "Хажуугийн хаалга (зүүн)", ru: "боковая дверца капота", info: "Хөдөлгүүрийн зүүн талын нугастай хаалга: шүүр, ECM, стартер, генераторт хүрэх; агаар оруулах нүхтэй.", dep: ["hood"], dir: [0, 0.1,
      -1.25],
      checks: [go("latch", "Нугас, түгжээ", "Нүдэн үзлэг", { fix: true, fixN: "Тохируулах" })] },
    { k: "door_r", n: "Хажуугийн хаалга (баруун)", ru: "боковая дверца капота", info: "Хөдөлгүүрийн баруун талын хаалга: турбо, агаар шүүгч, яндангийн коллекторт хүрэх.", dep: ["hood"], dir: [0, 0.1, 1.25],
      checks: [go("latch", "Нугас, түгжээ", "Нүдэн үзлэг", { fix: true, fixN: "Тохируулах" })] },
    { k: "pre", n: "Агаарын урьдчилсан цэвэрлэгч", ru: "предочиститель воздуха", info: "Тагны дээрх циклон аяга: агаарыг эргүүлж том ширхэгтэй тоосыг ялгана. Аяганы тоосыг тогтмол асгана.", dep: ["hood", "acl"],
      dir: [0, 0.9, 0.3],
      checks: [go("bowl", "Аяга дахь тоос, бүрэн бүтэн байдал", "Нүдэн үзлэг", { fix: true, fixN: "Цэвэрлэх" })] },
    { k: "stk", n: "Яндангийн хоолой", ru: "выхлопная труба", info: "Дуу намсгагчаас гарсан утааг дээш гаргах хоолой; дээрээ борооны тагтай.", dep: ["hood", "muf"], dir: [0, 1.1, -0.2],
      checks: [go("crk", "Ан цав, борооны таг", "Нүдэн үзлэг", { fix: true, fixN: "Засварлах" })] },
    { k: "muf", n: "Дуу намсгагч", ru: "глушитель", info: "Турбо цэнэглэгчээс гарсан утааны дуу, оч саармагжуулна. Эсрэг даралт ихсэх нь хөдөлгүүрийн чадлыг бууруулна.", dep: ["tur"], dir: [0, 0.75, 0],
      checks: [num("bp", "Яндангийн эсрэг даралт", "кПа", 6, [0, 10], [0, 15], "Манометр", { d: 1, on: "build", fixN: "Цэвэрлэх", repN: "Солих" })] },
    { k: "acl", n: "Агаар шүүгч", ru: "воздушный фильтр", info: "Үндсэн ба аюулгүйн элементтэй шүүгч: турбо руу орох агаарыг цэвэрлэнэ. Эсэргүүцэл хэтэрвэл элементийг сольно.", dep: ["tur"], dir: [-0.3, 0.75, 0.45],
      checks: [num("dp", "Шүүгчийн эсэргүүцэл", "кПа", 3.5, [0, 6.2], [0, 7.5], "Вакуумметр", { d: 1, fixN: "Элемент солих" })] },
    { k: "tur", n: "Турбо цэнэглэгч (2)", ru: "турбокомпрессоры", info: "Утааны хийгээр эргэх турбин компрессорыг эргүүлж агаарыг шахна; V хэлбэрийн мөр бүрт нэг. Роторын люфт, тос гоожилтыг шалгана.",
      dep: ["eng"], dir: [0, 0.55, 0.45], checks: [num("ax", "Роторын тэнхлэгийн люфт", "мм", 0.05, [0, 0.1], null, "Индикатор", { d: 2, repN: "Турбо солих" }), go("oil", "Компрессорын талын тос гоожилт", "Нүдэн үзлэг",
        { fix: true, fixN: "Шугам, битүүмжлэл засах" })] },
    { k: "eng", n: "Дизель хөдөлгүүр (V12)", ru: "дизельный двигатель",
      info: "V хэлбэрийн 12 цилиндртэй турбо дизель, ≈450 кВт (ангиллын сургалтын утга): дугуй хүрд нь урагш, гидротрансформатор руу харсан. Краноор өргөнө.",
      dep: ["eml"], dir: [0, 1.05, 0], tool: { s: "Кран, өргөх траверс", b: "Кран, траверс, чиглүүлэх шон" }, fit: "Тулгуурын боолтыг моментоор чангалж, гидротрансформатортой тэнхлэгийг тааруулна",
      checks: [num("oilp", "Тосны даралт (сул эргэлт)", "кПа", 250, [200, null], [140, null], "Манометр", { d: 0, fixN: "Насос, шүүр шалгах" }),
        num("lash", "Хавхлагын дулааны завсар (оролт)", "мм", 0.38, [0.33, 0.43], [0.2, 0.6], "Щуп", { d: 2, fixN: "Тохируулах" }), go("oil", "Тосны шинжилгээ (металлын хольц)", "Лабораторийн шинжилгээ",
          { fix: true, fixN: "Тос, шүүр солих" })] },
    { k: "eml", n: "Хөдөлгүүрийн тулгуур дэр", ru: "опоры двигателя", info: "Хөдөлгүүрийн 4 резинэн дэр: чичиргээг рамд дамжуулахгүй. Хагарсан, суусан дэр хөдөлгүүрийн тэнхлэгийг алдагдуулна.", dep: [], dir: [0, 0.4, 0],
      checks: [go("rub", "Резин дэрний хагарал, суулт", "Нүдэн үзлэг", { repN: "Дэр солих" })] },
    { k: "rad", n: "Радиатор ба агаар хөргөгч", ru: "радиатор и охладитель наддувочного воздуха", info: "Машины хамгийн ард суусан хөргөх цөм ба агаар-агаар хөргөгч: сэнс агаарыг хөдөлгүүрээс радиатор руу үлээнэ.",
      dep: [],
      dir: [-0.9, 0.6, 0], tool: "Кран, дүүжлүүр", checks: [num("leak", "Даралтын туршилт (алдагдал)", "кПа/10 мин", 0, [0, 5], [0, 20], "Даралтын туршилтын төхөөрөмж", { d: 0, fixN: "Гагнаж засах", repN: "Цөм солих" }),
        num("frz", "Хөргөх шингэний хөлдөх цэг", "°C", -45, [null, -36], [null, -25], "Рефрактометр", { d: 0, fixN: "Концентрат нэмэх" })] },
    { k: "chs", n: "Хөргөлтийн хоолой", ru: "патрубки системы охлаждения", info: "Хөдөлгүүр ба радиаторыг холбох дээд, доод резин хоолой, хомут. Хатуурч хагарсан хоолой халалтын гол шалтгаан болно.", dep: ["eng", "rad"],
      dir: [-0.4, 0.45, 0.2], checks: [go("hose", "Хоолой, хомутын хагарал", "Нүдэн үзлэг", { fix: true, fixN: "Хоолой солих" })] },
    { k: "fan", n: "Хөргөлтийн сэнс", ru: "вентилятор системы охлаждения", info: "Хөдөлгүүрээс хөтлөгдөх сэнс. Далбаа гэмтсэн бол тэнцвэр алдагдаж холхивч эвдэрнэ.", dep: ["eng"], dir: [-0.45, 0.25, -0.6],
      checks: [num("tip", "Далбааны үзүүр ба бүрхүүлийн завсар", "мм", 20, [12, 30], [6, 40], "Шугам", { d: 0, fixN: "Тохируулах", repN: "Сэнс солих" })] },
    { k: "fsh", n: "Сэнсний бүрхүүл, тор", ru: "кожух и решётка вентилятора", info: "Сэнсний агаарыг радиатор руу чиглүүлэх бүрхүүл ба хуруу хамгаалах тор.", dep: ["fan", "rad"], dir: [-0.35, 0.5, 0.75],
      checks: [go("guard", "Бүрхүүл, тор", "Нүдэн үзлэг", { fix: true, fixN: "Засварлах" })] },
    { k: "grl", n: "Арын хамгаалах сараалж", ru: "задняя решётка радиатора", info: "Радиаторыг чулуу, мөчрөөс хамгаалах хүнд сараалж ба торон шүүр; ухрахад мөргөлтөөс хамгаална.", dep: ["rad"], dir: [-1.0, 0.2, 0],
      checks: [go("clog", "Сараалжийн муруйлт, бөглөрөл", "Нүдэн үзлэг", { fix: true, fixN: "Цэвэрлэх, тэгшлэх" })] },
    { k: "ftk", n: "Түлшний сав", ru: "топливный бак", info: "Зүүн тавцан дээрх түлшний сав: дүүргэх хүзүү, түвшний шил, ёроолын юүлэх хавхлагатай. Ус, тунадсыг тогтмол юүлнэ.", dep: [], dir: [0, 0.6, -0.8],
      checks: [go("water", "Тунадас ба ус (ёроолоос)", "Нүдэн үзлэг", { fix: true, fixN: "Юүлж цэвэрлэх" })] },
    { k: "ffl", n: "Түлшний шүүр ба ус ялгагч", ru: "топливные фильтры, водоотделитель", info: "Ус ялгагч ба нарийн шүүр: шахах системийг ус, тоосноос хамгаална. Шугамыг савнаас шүүр хүртэл үзүүлэв.", dep: ["ftk",
      "eng"],
      dir: [0, 0.3, -0.7], checks: [num("dp", "Шүүрийн даралтын уналт", "кПа", 30, [0, 70], [0, 100], "Дифманометр", { d: 0, fixN: "Шүүр солих" })] },
  ];
}
function partsC() {
  const BR = ["brk1", "brk2", "brk3", "brk4"];
  return [
    { k: "chas", fixed: true, crit: true, n: "Рам ба гүүрний их бие", ru: "рама и картеры мостов",
      info: "Хоёр хагас рам, гүүрний их бие, захын редуктор, дугуй. Гидромеханик дамжуулга: хөдөлгүүр → гидротрансформатор → хурдны хайрцаг → 2 кардан → 2 гүүр.",
      checks: [go("vent", "Гүүр, хайрцгийн амьсгалуур, тосны түвшин", "Хэмжих саваа", { fix: true, fixN: "Цэвэрлэх, нэмэх" }), go("brk", "Тоормосны туршилт (налуу, зогсох зай)", "Налуу, хэмжих тууз",
        { fix: true, on: "build", fixN: "Тохируулах" })] },
    { k: "lock_c", op: true, n: "Хөдөлгүүрийг унтрааж, гол таслуурыг таслах (LOTO)", nb: "LOTO-г авч, хөдөлгүүрийг асаах", dep: ["chk"],
      info: "Машиныг тэгш газарт зогсоож, хутгыг газарт буулгаж, нугасыг түгжинэ; гол таслуурыг цоожилно. Дамжуулгын тос халуун байж болно.", tool: "Цоож, шошго" },
    { k: "chk", op: true, n: "Дугуйнд шаантаг тавих", nb: "Шаантгийг авах", dep: ["dr_c", "cfa", "cra", "pbk"],
      info: "Зогсоолын тоормос кардан дээр ажилладаг: карданыг салгамагц машин чөлөөтэй өнхөрнө. Тиймээс дөрвөн дугуйны урд, хойно шаантаг тавина.", tool: "Дугуйн шаантаг (4 хос)" },
    { k: "dr_c", op: true, n: "Дамжуулга, гүүрний тос юүлэх", nb: "Тос дүүргэж, түвшинг шалгах", info: "Хурдны хайрцаг, гүүрний тосыг халуун үед нь юүлж, соронзон бөглөөн дээрх металлыг үзнэ.",
      dep: ["tfl", "toc", "tcv", "trn", "tpm", "dsh", "dif1", "dif2", ...BR], tool: "Юүлэх тавиур сав", checks: [go("lvl", "Тосны түвшин, гоожилт", "Хэмжих саваа", { fix: true, on: "build", fixN: "Чангалж, нэмэх" })] },
    { k: "tc", n: "Гидротрансформатор", ru: "гидротрансформатор", info: "Хөдөлгүүрийн дугуй хүрдэнд суусан насос–турбин–реактор: хутга ачаалал авахад моментыг автоматаар өсгөнө. Гидравлик насосны хөтлөгчтэй.",
      dep: [], dir: [-0.3, 0.6, 0], tool: "Кран, дүүжлүүр",
      checks: [num("stall", "Гацалтын эргэлт (stall)", "эрг/мин", 1800, [1720, 1880], [1620, 1950], "Тахометр", { d: 0, on: "build", fixN: "Хөдөлгүүр, ГТ тохируулах" }),
        num("out", "Гаралтын тосны даралт", "кПа", 450, [380, 520], [300, 600], "Манометр", { d: 0, fixN: "Хавхлага тохируулах" })] },
    { k: "tpm", n: "Дамжуулгын тосны насос", ru: "насос гидротрансмиссии", info: "Хайрцагт суусан шүдэрт насос: гидротрансформатор ба фрикционыг тосоор хангаж, тосолно.", dep: ["trn"], dir: [0, -0.3, -0.6],
      checks: [num("flow", "Насосны урсгал (их эргэлтэнд)", "л/мин", 210, [190, null], [175, null], "Урсгал хэмжигч", { d: 0, fixN: "Насос засварлах", repN: "Насос солих" })] },
    { k: "dsh", n: "Гидротрансформатор — хайрцгийн кардан", ru: "карданный вал ГТ — КП", info: "Гидротрансформаторын гаралтыг бүхээгийн доорх хурдны хайрцагт дамжуулна; хоёр загалмай шарниртай.", dep: ["tc", "trn"],
      dir: [0, 0.75, 0],
      checks: [num("uj", "Шарнирын люфт", "мм", 0.05, [0, 0.2], null, "Индикатор", { d: 2, repN: "Шарнир солих" })] },
    { k: "trn", n: "Хурдны хайрцаг (powershift, эсрэг голт)", ru: "коробка передач с гидроподжимными муфтами",
      info: "Ачаалалтай үед фрикционоор шилжих 3 урагш, 3 ухрах хайрцаг: урд, хойд гүүрт тус тусын гаралттай. Бүхээгийн доороос буулгана.",
      dep: [], dir: [0, -0.9, 0], tool: "Кран, тусгай тэрэг",
      checks: [num("clp", "Фрикционы тосны даралт", "кПа", 2400, [2250, 2550], [2000, 2700], "Манометр", { d: 0, on: "build", fixN: "Хавхлага тохируулах" }),
        num("disc", "Фрикционы дискний зузаан", "мм", 5.0, [4.5, null], null, "Микрометр", { d: 2, repN: "Диск солих" })] },
    { k: "tcv", n: "Хайрцгийн удирдлагын хавхлага", ru: "блок управления коробкой передач", info: "Электрогидравлик хавхлагын блок: хянагчийн дохиогоор соленоид фрикцион тус бүрийн даралтыг зохицуулна.",
      dep: ["trn"], dir: [0, 0.2, 0.6],
      checks: [num("sol", "Соленоидын ороомгийн эсэргүүцэл", "Ом", 6, [5, 7], null, "Мультиметр", { d: 1, repN: "Соленоид солих" })] },
    { k: "tfl", n: "Дамжуулгын тосны шүүр", ru: "фильтр трансмиссионного масла", info: "Хайрцаг, гидротрансформаторын тосыг цэвэрлэх даралтын шүүр; хойд рамын зүүн талд.", dep: [], dir: [0, 0.2, -0.55],
      checks: [num("dp", "Шүүрийн даралтын уналт", "кПа", 60, [0, 100], [0, 170], "Дифманометр", { d: 0, fixN: "Шүүр солих" })] },
    { k: "toc", n: "Дамжуулгын тос хөргөгч", ru: "охладитель трансмиссионного масла", info: "Радиаторын урд талын тос–агаар хөргөгч ба урт шугам.", dep: [], dir: [-0.5, 0.3, -0.5],
      checks: [go("leak", "Даралтын туршилт (гоожилт)", "Даралтын туршилтын төхөөрөмж", { fix: true, fixN: "Гагнаж засах" })] },
    { k: "pbk", crit: true, n: "Зогсоолын тоормос (дискэн, пүршин)", ru: "стояночный тормоз на валу",
      info: "Хайрцгийн урд гаралтын гол дээрх диск ба пүршин хавчаар: даралт алдагдахад автоматаар тоормослоно. Кардантай хамт ажиллана.", dep: ["trn"],
      dir: [0.3, 0.5, 0], checks: [num("disc", "Дискний зузаан", "мм", 25, [22, null], null, "Штангенциркуль", { d: 1, repN: "Диск солих" }), go("hold", "Барилтын туршилт (налуу)", "Налуу",
        { on: "build", fix: true, fixN: "Тохируулах" })] },
    { k: "cfa", n: "Урд кардан гол (нугасаар дамжих)", ru: "передний карданный вал", info: "Хайрцгийн урд гаралтаас дунд тулгуураар нугасны тэнхлэгийг дайрч урд гүүрт хүрнэ; хугалахад шарнир өнцгөө нөхнө.",
      dep: ["trn", "cbr", "dif1"],
      dir: [0, -0.5, 0.5], checks: [num("uj", "Шарнирын люфт", "мм", 0.05, [0, 0.2], null, "Индикатор", { d: 2, repN: "Шарнир солих" }), go("spl", "Шлицийн элэгдэл, тосолгоо", "Нүдэн үзлэг",
        { fix: true, fixN: "Тослох" })] },
    { k: "cbr", n: "Карданы дунд тулгуур", ru: "промежуточная опора карданного вала", info: "Урд рамд бэхлэгдсэн холхивчтой тулгуур: урт карданы чичиргээг багасгана.", dep: [], dir: [0, -0.45, 0.4],
      checks: [go("brg", "Холхивч, резин дэр", "Нүдэн үзлэг, чимээ", { repN: "Тулгуур солих" })] },
    { k: "cra", n: "Хойд кардан гол", ru: "задний карданный вал", info: "Хайрцгийн хойд гаралтыг хойд гүүрний дифференциалтай холбох богино кардан.", dep: ["trn", "dif2"], dir: [0, -0.45, 0.45],
      checks: [num("uj", "Шарнирын люфт", "мм", 0.05, [0, 0.2], null, "Индикатор", { d: 2, repN: "Шарнир солих" })] },
    ...[["dif1", "урд"], ["dif2", "хойд"]].map(([k, s]) => ({ k, n: `Дифференциал (${s} гүүр)`, ru: "главная передача с дифференциалом", dep: [], dir: [s === "урд" ? -0.35 : 0.35, 0.65, 0],
      info: "Конусан араа ба дифференциал: карданы эргэлтийг 90° эргүүлж хагас голуудад хуваана. Араан завсар, шүдний ул мөрийг шимээр тохируулна.", tool: "Кран, дүүжлүүр",
      fit: "Шүдний ул мөр, араан завсрыг шимээр тохируулна",
      checks: [num("bl", "Араан завсар (backlash)", "мм", 0.35, [0.25, 0.45], [0.2, 0.6], "Индикатор", { d: 2, fixN: "Шим тохируулах" })] })),
    ...BR.map((k, i) => ({ k, cls: "brk", crit: true, n: "Ажлын тоормос (нойтон, олон дисктэй)", ru: "рабочий тормоз (мокрый многодисковый)",
      info: `Дифференциалын хажууд суусан тостой дискэн тоормос (${SIDE[i]}): тос хөргөж, элэгдэл бага. Дискний зузаан, барилтыг шалгана.`,
      dep: [i < 2 ? "dif1" : "dif2"], dir: [0, 0.5, (i % 2 ? -1 : 1) * 0.45],
      checks: [num("wear", "Дискний багцын элэгдэл (индикатороор)", "мм", 1.0, [0, 2.5], null, "Элэгдлийн шаблон", { d: 1, repN: "Диск солих" }),
        go("hold", "Даралтын туршилт (гоожилт)", "Манометр", { on: "build", fix: true, fixN: "Агаар гаргах, битүүмжлэл солих" })] })),
  ];
}
function partsD() {
  const drift = num("drift", "Цилиндрийн суулт (ачаатай, 10 мин)", "мм", 5, [0, 10], [0, 25], "Шугам", { d: 0, fixN: "Битүүмжлэл солих", repN: "Цилиндр засварлах" });
  const rod = go("rod", "Штокийн хромын гадаргуу", "Нүдэн үзлэг", { repN: "Шток солих" });
  const cyl = (k, cls, n, ru, info, dir, crit, checks) => Object.assign({ k, n, ru, info, dir, crit, dep: [] }, cls ? { cls } : {}, { checks });
  return [
    { k: "bay_d", fixed: true, n: "Машины их бие", ru: "базовая машина", info: "Гидравлик тоноглолгүй машин: хоёр рам, хөдөлгүүр, дамжуулга, хутга. Цилиндр, хоолойг салгахын өмнө хутгыг газарт буулгаж, нугасыг түгжинэ.",
      checks: [go("leak", "Гидравлик системийн гоожилт (бүх холболт)", "Нүдэн үзлэг", { fix: true, on: "build", fixN: "Холболт чангалах" }),
        num("steer", "Жолооны бүрэн эргэлтийн хугацаа (зүүнээс баруун)", "с", 4.0, [3.5, 4.6], [3.0, 5.5], "Секундомер", { d: 1, on: "build", fixN: "Насос, хавхлага тохируулах" })] },
    { k: "low", op: true, n: "Хутгыг газарт буулгаж, хөдөлгүүрийг унтраах", nb: "Хөдөлгүүрийг асааж, хутга, жолоог шалгах", dep: ["alk2", "prl"],
      info: "Өргөгдсөн хутга цилиндрийн даралтаар л тогтоно: хоолой салгахаас өмнө заавал газарт буулгаж, хөдөлгүүрийг унтраана.", tool: "Удирдлагын хөшүүрэг" },
    { k: "alk2", op: true, n: "Хугалагдах нугасны түгжээг тавих", nb: "Нугасны түгжээг авах", dep: ["sc1", "sc2"],
      info: "Жолооны цилиндрийг салгахаас өмнө хоёр рамыг түгжих гулдмайгаар бэхэлнэ: эс тэгвээс рам чөлөөтэй хугарч, хавчуулна.", tool: "Түгжих гулдмай, хуруу" },
    { k: "prl", op: true, n: "Гидравлик даралтыг бууруулах", nb: "Тос дүүргэж, агаарыг гаргах", dep: ["hhf", "hsh", "hps", "hft", "acc", "ioc"],
      info: "Хөдөлгүүр унтарсны дараа хөшүүрэг, жолооны хүрдийг бүх чиглэлд хөдөлгөж, савны амсрыг аажим сулруулна. Даралттай тосны цацраг арьс нэвтэлнэ.", tool: "Манометр, түлхүүр",
      checks: [num("mrv", "Гол хамгаалах хавхлагын даралт", "МПа", 24, [23, 25], [20, 27], "Манометр", { d: 1, on: "build", fixN: "Хавхлага тохируулах" })] },
    { k: "htk", n: "Гидравлик тосны сав", ru: "гидробак", info: "Баруун тавцан дээрх сав: тосыг хадгалж, хөөсийг тунгааж, хөргөнө. Түвшний шил, амьсгалуур, буцах шүүртэй.", dep: [], dir: [0, 0.7, 0.75],
      tool: "Кран, дүүжлүүр",
      checks: [num("iso", "Тосны цэвэршилт (ISO 4406, ≥4 мкм код)", "код", 17, [0, 18], [0, 21], "Бөөмс тоологч", { d: 0, fixN: "Шүүж цэвэрлэх", repN: "Тос солих" })] },
    { k: "hft", n: "Буцах шугамын шүүр", ru: "сливной фильтр", info: "Савны дээрх шүүр: цилиндрээс буцах тосыг цэвэрлэнэ; бөглөрвөл тойруу хавхлага нээгдэж бохир тос эргэлдэнэ.", dep: ["htk"], dir: [0, 0.7, 0.3],
      checks: [num("dp", "Шүүрийн даралтын уналт", "кПа", 80, [0, 150], [0, 250], "Дифманометр", { d: 0, fixN: "Элемент солих" })] },
    { k: "ipm", n: "Ажлын тоноглолын насос", ru: "насос рабочего оборудования", info: "Хайрцгийн насосны хөтлөгчид суусан насос: хутганы цилиндрийг тосоор хангана.", dep: [], dir: [0, -0.5, 0.55],
      checks: [num("q", "Насосны урсгал (нэрлэсэн эргэлтэнд)", "л/мин", 330, [305, null], [280, null], "Урсгал хэмжигч", { d: 0, fixN: "Тохируулах", repN: "Насос солих" })] },
    { k: "spm", n: "Жолооны насос", ru: "насос рулевого управления", info: "Жолооны хавхлага, цилиндрийг тосоор хангах тусдаа насос; ачааллаас үл хамааран жолоодлогыг хангана.", dep: [], dir: [0, -0.5, -0.55],
      checks: [num("q", "Насосны урсгал (нэрлэсэн эргэлтэнд)", "л/мин", 220, [200, null], [185, null], "Урсгал хэмжигч", { d: 0, fixN: "Тохируулах", repN: "Насос солих" })] },
    { k: "mcv", n: "Гол хуваарилагч", ru: "главный гидрораспределитель", info: "Урд рам дээрх секцтэй золотник хуваарилагч: хутга өргөх, хазайлгах цилиндр рүү тосыг чиглүүлнэ; хамгаалах хавхлагатай.", dep: [],
      dir: [0, 0.55, 0.6],
      checks: [num("drift", "Хутганы суулт (10 мин, хөдөлгүүр унтраастай)", "мм", 8, [0, 20], [0, 40], "Шугам", { d: 0, on: "build", fixN: "Золотник тохируулах", repN: "Хуваарилагч солих" })] },
    { k: "stv", crit: true, n: "Жолооны хавхлага (тунлагч насос)", ru: "насос-дозатор рулевого управления",
      info: "Жолооны хүрдний эргэлтийг тосны тунгаар цилиндрт дамжуулна; насос зогсоход гар аргаар жолоодох нөөцтэй.", dep: [], dir: [0, 0.45, -0.5],
      checks: [num("free", "Жолооны хүрдний сул эргэлт", "°", 8, [0, 15], [0, 25], "Өнцөг хэмжигч", { d: 0, on: "build", fixN: "Тохируулах", repN: "Хавхлага солих" })] },
    { k: "plv", n: "Пилот удирдлагын блок", ru: "блок пилотного управления", info: "Бага даралтын тосоор хуваарилагчийн золотникийг хөдөлгөх блок; жойстикийн дохиог хүлээн авна.", dep: [], dir: [0, 0.45, 0.5],
      checks: [num("pp", "Пилот даралт", "МПа", 3.5, [3.2, 3.9], [2.8, 4.2], "Манометр", { d: 1, fixN: "Тохируулах" })] },
    { k: "acc", crit: true, n: "Пилот хэлхээний аккумулятор", ru: "гидроаккумулятор", info: "Азотын даралттай сав: хөдөлгүүр унтарсан ч хутгыг газарт буулгах тосны нөөц хадгална. Азотоор л цэнэглэнэ.", dep: ["plv"],
      dir: [0, 0.55, 0.4],
      checks: [num("n2", "Азотын урьдчилсан даралт", "МПа", 1.5, [1.3, 1.7], [1.0, 1.7], "Цэнэглэх төхөөрөмж", { d: 2, fixN: "Азот нэмэх", repN: "Аккумулятор солих" })] },
    { k: "ioc", n: "Гидравлик тос хөргөгч", ru: "маслоохладитель гидросистемы", info: "Радиаторын урд талын тос–агаар хөргөгч ба шугам: ажлын тосны температурыг барина.", dep: [], dir: [-0.5, 0.3, 0.5],
      checks: [go("leak", "Даралтын туршилт (гоожилт)", "Даралтын туршилтын төхөөрөмж", { fix: true, fixN: "Гагнаж засах" })] },
    cyl("lc1", "lc", "Хутга өргөх цилиндр", "гидроцилиндр подъёма отвала", "Урд рамын цамхгаас хутганы ар руу: хутгыг өргөж, газарт дарна. Хутга газарт буусан үед л салгана.", [0.3, 0.55, 0.35], true, [drift, rod]),
    cyl("lc2", "lc", "Хутга өргөх цилиндр", "гидроцилиндр подъёма отвала", "Урд рамын цамхгаас хутганы ар руу: хутгыг өргөж, газарт дарна. Хутга газарт буусан үед л салгана.", [0.3, 0.55, -0.35], true, [drift, rod]),
    cyl("tcy", "", "Хутга хазайлгах цилиндр", "гидроцилиндр перекоса отвала", "Урд рамаас хутганы баруун дээд булан руу: хутгыг хажуу тийш хазайлгана; нөгөө талд нь эрэгт тулгуур.", [0.45, 0.5, 0.3], false, [drift]),
    cyl("sc1", "sc", "Жолооны цилиндр", "гидроцилиндр рулевого управления", "Хоёр рамыг холбож, нэг нь шахагдаж нөгөө нь сунахад машин нугасаараа хугарч эргэнэ.", [0, 0.35, 0.55], true, [drift, rod]),
    cyl("sc2", "sc", "Жолооны цилиндр", "гидроцилиндр рулевого управления", "Хоёр рамыг холбож, нэг нь шахагдаж нөгөө нь сунахад машин нугасаараа хугарч эргэнэ.", [0, 0.35, -0.55], true, [drift, rod]),
    { k: "hhf", n: "Урд хоолойн багц (хутганы цилиндр)", ru: "РВД отвала", info: "Хуваарилагчаас хутга өргөх, хазайлгах цилиндр хүртэлх өндөр даралтын хоолой.", dep: ["mcv", "lc1", "lc2", "tcy"], dir: [0.3, 0.8, 0],
      checks: [go("hose", "Хоолойн элэгдэл, холбогч", "Нүдэн үзлэг", { repN: "Хоолой солих" })] },
    { k: "hsh", n: "Жолооны хоолой", ru: "РВД рулевого управления", info: "Жолооны хавхлагаас хоёр цилиндр хүртэлх хоолой: нугасыг дайрч уян байдлаар суурилна.", dep: ["stv", "sc1", "sc2"], dir: [0, 0.7, 0],
      checks: [go("hose", "Хоолойн элэгдэл, үрэлт", "Нүдэн үзлэг", { repN: "Хоолой солих" })] },
    { k: "hps", n: "Насосны даралтын ба соруулах шугам", ru: "напорные и всасывающие магистрали", info: "Савнаас насос руу соруулах бүдүүн хоолой ба насосноос хуваарилагч, жолооны хавхлага руу даралтын хоолой.",
      dep: ["ipm", "spm", "mcv", "stv", "htk"],
      dir: [0, 0.6, 0.6], checks: [go("hose", "Хоолой, хомут, холбогч", "Нүдэн үзлэг", { repN: "Хоолой солих" })] },
  ];
}
function partsE() {
  const lamp = (k, n, ru, info, dir) => ({ k, n, ru, info, dep: ["hrn", "hrx"], dir, checks: [go("lamp", "Гэрэл, шил, чиглэл", "Нүдэн үзлэг", { fix: true, fixN: "Чийдэн солих" })] });
  return [
    { k: "bay_e", fixed: true, n: "Машины их бие (цахилгаан тоноглолгүй)", ru: "базовая машина",
      info: "24 В-ын хасах туйл рамд холбогдсон систем. Цахилгаан эд ангид хүрэхийн өмнө гол таслуурыг таслан цоожилж, хүчдэлгүйг шалгана.",
      checks: [num("gnd", "Рам–хасах туйлын эсэргүүцэл", "мОм", 2, [0, 5], [0, 20], "Микроомметр", { d: 1, on: "build", fixN: "Холболт цэвэрлэх" }), go("dtc", "Алдааны код (оношлогоо)", "Оношлогооны компьютер",
        { on: "build", fix: true, fixN: "Алдааг засах" })] },
    { k: "loto", op: true, n: "Гол таслуурыг таслах, LOTO цоож ба шошго", nb: "Цоож, шошгыг авч, тэжээл өгөх",
      info: "Хөдөлгүүрийг унтрааж түлхүүрийг авна; гол таслуурыг таслан хувийн цоожоор түгжиж, нэр бүхий шошго өлгөнө.",
      dep: ["vchk", "bbx", "lfr", "lrr", "bcn", "bal", "cam", "mon"], tool: "Хувийн цоож, шошго" },
    { k: "vchk", op: true, n: "Хүчдэлгүйг мультиметрээр шалгах", nb: "Хүчдэл, цэнэглэлтийг шалгах",
      info: "Аккумуляторын туйлаас утасны багц хүртэл хүчдэл 0 эсэхийг шалгана. Угсарсны дараа генераторын цэнэглэх хүчдэлийг хэмжинэ.",
      dep: ["hrn", "hrx", "bt1", "bt2"], tool: "Мультиметр", checks: [num("chg", "Цэнэглэх хүчдэл (дунд эргэлтэнд)", "В", 28.0, [27.2, 28.8], [26.5, 29.5], "Мультиметр", { d: 1, on: "build",
        fixN: "Генератор шалгах" })] },
    { k: "bbx", n: "Аккумуляторын хайрцгийн таг", ru: "крышка аккумуляторного ящика", info: "Зүүн тавцан дээрх хайрцгийн таг, хана: аккумуляторыг цохилт, шавраас хамгаалж агааржуулна.", dep: ["bt1", "bt2", "vchk"],
      dir: [0, 0.7, -0.4],
      checks: [go("lid", "Таг, түгжээ, агааржуулалт", "Нүдэн үзлэг", { fix: true, fixN: "Засварлах" })] },
    ...[0, 1].map((i) => ({ k: "bt" + (i + 1), cls: "bt", n: "Аккумулятор 12 В", ru: "аккумуляторная батарея",
      info: "Хоёр 12 В-ын аккумуляторыг цуваа холбож 24 В авна. Электролит идэмхий, цэнэглэх үед устөрөгч ялгарна.",
      dep: ["dsw"], dir: [0, 0.45, -0.3 - i * 0.25], checks: [num("u", "Хүчдэл (тайван үед)", "В", 12.7, [12.45, null], [12.0, null], "Мультиметр", { d: 2, fixN: "Цэнэглэх", repN: "Аккумулятор солих" }),
        num("cca", "Хүйтэн эхлүүлэх гүйдэл (туршилт)", "А", 1000, [850, null], null, "Аккумулятор шалгагч", { d: 0, repN: "Аккумулятор солих" })] })),
    { k: "dsw", n: "Гол таслуур (масс таслуур)", ru: "выключатель массы", info: "Аккумуляторын хасах туйлыг рамаас салгах түлхүүрт таслуур; LOTO-ийн цоож энд суулгана.", dep: [], dir: [0.35, 0, -0.25],
      checks: [num("rc", "Контактын эсэргүүцэл", "мОм", 0.3, [0, 1], [0, 3], "Микроомметр", { d: 2, fixN: "Цэвэрлэх", repN: "Таслуур солих" })] },
    { k: "gnd", n: "Газардуулгын утас", ru: "провод массы", info: "Хөдөлгүүр ба рамыг холбох сүлжмэл зэс утас: хөдөлгүүр резин дэр дээр суусан тул заавал хэрэгтэй.", dep: [], dir: [0, -0.2, -0.4],
      checks: [num("r", "Эсэргүүцэл", "мОм", 1, [0, 3], [0, 10], "Микроомметр", { d: 1, fixN: "Цэвэрлэж, чангалах" })] },
    { k: "alt", n: "Генератор (альтернатор) 24 В", ru: "генератор", info: "Хөдөлгүүрээс оосроор эргэх, дотроо шулуутгагч, хүчдэл тохируулагчтай генератор: аккумуляторыг цэнэглэж, хэрэглэгчдийг тэжээнэ.", dep: [],
      dir: [-0.3, 0.25, -0.45], checks: [go("brg", "Холхивч, оосор", "Нүдэн үзлэг, чимээ", { fix: true, fixN: "Оосор солих", repN: "Генератор засварлах" })] },
    { k: "stm", n: "Стартер", ru: "стартер", info: "Цахилгаан соронзон реле ба араатай мотор: хөдөлгүүрийн дугуй хүрдний титмийг эргүүлж асаана.", dep: [], dir: [0.2, -0.15, -0.5],
      checks: [num("i", "Асаах үеийн гүйдэл", "А", 700, [0, 950], null, "Гүйдлийн хавчаар", { d: 0, on: "build", repN: "Стартер засварлах" })] },
    { k: "ecm", n: "Хөдөлгүүрийн хянагч (ECM)", ru: "электронный блок управления двигателем", info: "Мэдрэгчийн дохиогоор түлш шахалтын хугацаа, хэмжээг тооцно; алдааны кодыг хадгална.", dep: [], dir: [0, 0.2, -0.55],
      checks: [go("con", "Холбогч, чийг, зэврэлт", "Нүдэн үзлэг", { fix: true, fixN: "Цэвэрлэж, битүүмжлэх" })] },
    { k: "mcm", n: "Машины хянагч (дамжуулга, тоноглол)", ru: "контроллер машины", info: "Хурдны хайрцаг, гидравлик, жойстикийн дохиог боловсруулж, хамгаалалт, оношлогоог хийнэ.", dep: [], dir: [-0.3, 0.2, -0.3],
      checks: [go("con", "Холбогч, чийг, зэврэлт", "Нүдэн үзлэг", { fix: true, fixN: "Цэвэрлэж, битүүмжлэх" })] },
    { k: "fus", n: "Гал хамгаалагч, релений самбар", ru: "блок предохранителей и реле", info: "Бүхээгийн баруун хананд: хэлхээ бүрийн гал хамгаалагч, реле.", dep: [], dir: [0, 0.2, 0.4],
      checks: [go("fuse", "Гал хамгаалагч, реле", "Мультиметр", { fix: true, fixN: "Гал хамгаалагч солих" })] },
    { k: "hrn", n: "Хойд рамын утасны багц", ru: "жгут проводов задней полурамы", info: "Аккумулятор, таслуур, стартер, хянагч, мэдрэгч, арын гэрлийг холбох утас ба холбогч. Хурц ирмэгт үрэгдсэн газрыг шалгана.",
      dep: ["dsw", "gnd", "alt", "stm", "ecm", "mcm", "fus", "sen"], dir: [0, 0.9, 0],
      checks: [num("ins", "Тусгаарлагчийн эсэргүүцэл (500 В)", "МОм", 50, [10, null], [1, null], "Мегаомметр", { d: 0, fixN: "Гэмтсэн хэсгийг засах", repN: "Багц солих" })] },
    { k: "hrx", n: "Нугасаар дамжих уян кабель, урд рамын багц", ru: "гибкий жгут через шарнир",
      info: "Хугалагдах нугасыг тойрон гогцоолсон уян кабель: урд гэрэл, хуваарилагчийн соленоид руу. Хугалах бүрд нугардаг тул элэгдэл их.",
      dep: ["hrn"], dir: [0.3, 0.6, -0.3], checks: [go("flex", "Кабелийн гадуурын элэгдэл, хавчаар", "Нүдэн үзлэг", { fix: true, fixN: "Хавчаар засах", repN: "Кабель солих" })] },
    lamp("lfr", "Урд ажлын гэрэл", "передние рабочие фары", "Урд рамын цамхаг ба бүхээгийн урд дээд хэсгийн прожектор: хутганы ажлын бүсийг гэрэлтүүлнэ.", [0.4, 0.4, 0]),
    lamp("lrr", "Арын ажлын гэрэл", "задние рабочие фары", "Бүхээгийн ар ба арын сараалж дээрх прожектор: ухрах бүсийг гэрэлтүүлнэ.", [-0.4, 0.4, 0]),
    { k: "bcn", n: "Анхааруулах гэрэл (маяк)", ru: "проблесковый маячок", info: "Бүхээгийн дээрх шар анивчдаг гэрэл: машин ажиллаж буйг бусдад анхааруулна.", dep: ["hrn"], dir: [0, 0.5, -0.2],
      checks: [go("lamp", "Анивчилт, шил", "Нүдэн үзлэг", { fix: true, fixN: "Чийдэн солих" })] },
    { k: "bal", crit: true, n: "Ухрах дохио", ru: "звуковой сигнал заднего хода", info: "Ухрах үед автоматаар дуугарах дохио: дугуйт түрэгч хурдан ухардаг тул ард байгаа хүнд анхааруулах нь чухал.", dep: ["hrn"],
      dir: [-0.4, -0.1, 0],
      checks: [num("db", "Дууны түвшин (1 м зайд)", "дБ(А)", 102, [97, 112], null, "Дуу хэмжигч", { d: 0, on: "build", repN: "Дохио солих" })] },
    { k: "cam", n: "Арын камер", ru: "камера заднего вида", info: "Арын сараалж дээрх камер: машины ард байгаа хүн, саадыг бүхээгийн дэлгэцэд харуулна.", dep: ["hrn"], dir: [-0.3, 0.3, 0],
      checks: [go("img", "Дүрс, линз", "Дэлгэц", { fix: true, on: "build", fixN: "Цэвэрлэх, тохируулах" })] },
    { k: "sen", n: "Мэдрэгчүүд (эргэлт, температур, даралт)", ru: "датчики", info: "Хөдөлгүүрийн эргэлт, хөргөх шингэн, гидравлик тосны температур, хайрцгийн гаралтын эргэлтийн мэдрэгч.", dep: [],
      dir: [0, 0.3, -0.3], checks: [num("gap", "Эргэлтийн мэдрэгчийн завсар", "мм", 1.0, [0.5, 1.5], [0.3, 2.0], "Щуп", { d: 1, fixN: "Тохируулах" })] },
    { k: "mon", n: "Бүхээгийн дэлгэц", ru: "монитор оператора", info: "Хөдөлгүүр, дамжуулга, гидравликийн үзүүлэлт, анхааруулга, камерын дүрсийг харуулна.", dep: ["hrn"], dir: [0.2, 0.3, 0.2],
      checks: [go("disp", "Дэлгэц, товч", "Нүдэн үзлэг", { fix: true, fixN: "Тохируулах" })] },
  ];
}
function partsF() {
  return [
    { k: "bay_f", fixed: true, n: "Машины их бие", ru: "базовая машина", info: "Хутга, бүхээг, арын жингүй машин: хоёр рам, цамхаг, түлхэх цацрагийн тулгуур. Цилиндрүүдийг (D ажлын байр) угсарсан хэвээр үзүүлэв.",
      checks: [ndt("tow", "Цамхаг, цацрагийн тулгуурын ан цав", "Соронзон нунтгийн НК", { fixN: "Гагнаж засах" }), go("func", "Хутганы ажиллагаа", "Нүдэн үзлэг", { on: "build", fix: true, fixN: "Тохируулах" })] },
    { k: "bblk", op: true, n: "Хутгыг модон дэр дээр буулгаж, хөдөлгүүрийг унтраах", nb: "Дэрийг авч, хутгыг өргөх",
      info: "Хутганы доор модон дэр тавьж буулгана: хуруу сугалахад хутга унахгүй. Хөдөлгүүрийг унтрааж, нугасыг түгжиж, гидравлик даралтыг бууруулна.",
      dep: ["sling", "cyld", "edg", "eb1", "eb2", "trb", "sea", "mir", "stp", "fex", "cwt"], tool: "Модон дэр, кран" },
    { k: "cyld", op: true, n: "Өргөх, хазайлгах цилиндрийг хутганаас салгах", nb: "Цилиндрийг хутганд холбох", info: "Штокийн хурууг сугалж, цилиндрийг дүүжлүүрээр тогтоож уяна; шток унжиж гэмтэхээс сэргийлнэ.",
      dep: ["bld"],
      tool: "Хуруу сугалагч, дүүжлүүр" },
    { k: "sling", op: true, n: "Бүхээгт краны дүүжлүүр холбох", nb: "Дүүжлүүрийг салгах", info: "Бүхээгийн 4 өргөх цагирагт дүүжлүүр холбоно; цахилгаан холбогч, агааржуулагчийн хоолойг өмнө нь салгана.",
      dep: ["cab"], tool: "Кран, 4 салаа дүүжлүүр" },
    { k: "bld", n: "Хутга (хагас U)", ru: "отвал", info: "≈4.5 × 1.55 м (ангиллын сургалтын утга) хагас U хутга: далавч нь хөрсийг хутганы өмнө барина. Түлхэх цацрагаар урд рамд холбогдоно.",
      dep: ["pa1", "pa2"], dir: [1.5, 0.35, 0], tool: { s: "Кран, 2 салаа дүүжлүүр", b: "Кран, 2 салаа дүүжлүүр" },
      checks: [num("mold", "Хутганы нүүрэн хавтангийн зузаан", "мм", 25, [18, null], [12, null], "Хэт авиан зузаан хэмжигч", { d: 0, fixN: "Элэгдлийн хавтан гагнах", repN: "Хутга солих" }),
        ndt("crack", "Ан цав (арын бүтэц, чих)", "Соронзон нунтгийн НК", { fixN: "Гагнаж засах" })] },
    { k: "edg", n: "Зүсэх ир (дунд хэсэг)", ru: "ножи отвала", info: "Хутганы доод ирмэгийн 3 хэсэг солигддог ир: хоёр талдаа ирлэгдсэн тул элэгдэхэд эргүүлж тавина.", dep: ["bld"],
      dir: [1.0, -0.1, 0], tool: "Түлхүүр, өргөгч", fit: "Хавтгай толгойт боолтыг моментоор чангална",
      checks: [num("h", "Ирний өндөр (үлдсэн)", "мм", 250, [180, null], [140, null], "Шугам", { d: 0, fixN: "Эргүүлж тавих", repN: "Ир солих" })] },
    ...[1, -1].map((s, i) => ({ k: "eb" + (i + 1), cls: "eb", n: "Захын хошуу (end bit)", ru: "угловой нож отвала", info: "Далавчны доод буланд суусан цутгамал хошуу: хутганы хамгийн их элэгддэг хэсэг.",
      dep: ["bld"], dir: [0.9, -0.1, s * 0.7],
      checks: [num("w", "Хошууны үлдсэн өндөр", "мм", 240, [170, null], null, "Шугам", { d: 0, repN: "Хошуу солих" })] })),
    ...[1, -1].map((s, i) => ({ k: "pa" + (i + 1), n: `Түлхэх цацраг (${s > 0 ? "баруун" : "зүүн"})`, ru: "толкающий брус",
      info: "Хутгыг урд рамын доод тулгууртай холбож түлхэх хүчийг дамжуулна; хоёр үзүүртээ хуруу, втулктай.", dep: [],
      dir: [0.5, -0.3, s * 0.6], tool: "Кран, дүүжлүүр",
      checks: [num("pin", "Хуруу ба втулкийн завсар", "мм", 0.6, [0.2, 1.2], [0.2, 2.5], "Щуп", { d: 1, fixN: "Втулк солих", repN: "Хуруу солих" })] })),
    { k: "trb", n: "Хазайлгах тулгуур (зүүн)", ru: "раскос отвала", info: "Урд рам ба хутганы зүүн дээд буланг холбох эрэгт тулгуур: уртыг нь өөрчилж хутганы зүсэх өнцгийг тохируулна.", dep: ["bld"],
      dir: [0.4, 0.5, -0.6], checks: [go("thr", "Эрэг, хурууны элэгдэл", "Нүдэн үзлэг", { fix: true, fixN: "Цэвэрлэж, тослох", repN: "Тулгуур солих" })] },
    { k: "cab", crit: true, n: "ROPS/FOPS бүхээг", ru: "кабина ROPS/FOPS", info: "Онхолдох ба унах зүйлээс хамгаалах хүрээтэй, даралттай агаартай бүхээг. ROPS-ийг гагнах, өрөмдөхийг хориглоно.", dep: [], dir: [0,
      1.4, 0],
      tool: { s: "Кран, 4 салаа дүүжлүүр", b: "Кран, 4 салаа дүүжлүүр" }, fit: "ROPS-ийн боолтыг шинээр, заасан моментоор чангална",
      checks: [ndt("crack", "ROPS-ийн хүрээний ан цав, хэв гажилт", "Соронзон нунтгийн НК", { repN: "ROPS солих" }), num("tq", "ROPS бэхэлгээний боолтын момент", "Н·м", 1100, [1050, 1150], null, "Момент түлхүүр",
        { d: 0, on: "build", repN: "Боолт солих" })] },
    { k: "sea", crit: true, n: "Суудал ба хамгаалах бүс", ru: "сиденье и ремень безопасности", info: "Пүршин суудал ба 76 мм-ийн хамгаалах бүс: ROPS зөвхөн бүс зүүсэн үед л хамгаална.", dep: ["cab"], dir: [0, 0.9, 0.3],
      checks: [go("belt", "Хамгаалах бүсний оосор, түгжээ", "Нүдэн үзлэг, татах туршилт", { repN: "Бүс солих" })] },
    { k: "stp", n: "Шат, бариул, хашлага", ru: "лестница и поручни", info: "Зүүн талын шат ба тавцангийн хашлага: гурван цэгийн холбоогоор гарч, буух; шавар, мөсийг цэвэрлэж байна.", dep: [], dir: [0, 0.3, -0.7],
      checks: [go("rail", "Бэхэлгээ, гулсахаас хамгаалах гадаргуу", "Нүдэн үзлэг", { fix: true, fixN: "Засварлах" })] },
    { k: "mir", n: "Толь", ru: "зеркала заднего вида", info: "Бүхээгийн хоёр талын толь: дугуй, ар талын орчмыг харуулна.", dep: ["cab"], dir: [0.3, 0.3, 0],
      checks: [go("mir", "Толь, бэхэлгээ", "Нүдэн үзлэг", { fix: true, fixN: "Тохируулах" })] },
    { k: "fex", n: "Гал унтраагуур", ru: "огнетушитель", info: "Тавцан дээрх нунтаг гал унтраагуур: манометр ногоон бүсэд, лац бүтэн байх ёстой.", dep: [], dir: [0, 0.4, -0.5],
      checks: [go("p", "Манометрийн заалт, лац", "Нүдэн үзлэг", { repN: "Цэнэглэх / солих" })] },
    { k: "cwt", n: "Арын жин ба чирэх чих", ru: "противовес и тяговая серьга", info: "Хутганы түлхэлтийг тэнцвэржүүлж, хойд дугуйн наалдлагыг нэмнэ; чирэх чих ба ухрах дохиотой. Краноор л авна.", dep: [], dir: [-1.0,
      0.1, 0],
      tool: "Кран, 2 салаа дүүжлүүр", checks: [num("tq", "Бэхэлгээний боолтын момент", "Н·м", 2200, [2100, 2300], null, "Момент түлхүүр", { d: 0, on: "build", repN: "Боолт солих" })] },
  ];
}

/* ======================= лаборатори ======================= */
// хөрс: φ, f — дугуйн; cphi, K, cf — харьцуулах гинжит бульдозерын
const SOIL = {
  firm: { n: "Нягт шавранцар", phi: 0.6, f: 0.03, cphi: 0.9, K: 0.025, cf: 0.04 },
  loose: { n: "Сул элс, хайрга", phi: 0.45, f: 0.1, cphi: 0.6, K: 0.05, cf: 0.08 },
  rock: { n: "Тэсэлсэн чулуулаг", phi: 0.5, f: 0.04, cphi: 0.55, K: 0.02, cf: 0.05 },
};
const PR = { m: [40, 60, 0.5], P: [350, 550, 5], D: [15, 150, 5], gr: [-20, 15, 1], v: [3, 10, 0.1] };
const CR = { v: 3.5, vr: 7, eta: 0.72, t0: 0.1 }; // ижил масс, чадал, хутгатай гинжит бульдозер (харьцуулах загвар)

function lab(X, mode) {
  const SG = window.SGPro, KA = window.SGProAsm;
  if (!SG || !SG.view || !KA) throw new Error("3D үзүүлэгч ачаалагдсангүй");
  const S = SPEC[mode], E = S.E, { AX, AY, WR, WZ: WHZ } = S;
  const TITLE = `Дугуйт түрэгч ${S.nm}: задлах · хэмжих · угсрах`;
  const V = SG.view(X, { title: TITLE, bg: ["#a7b6c2", "#36414d"], pattern: SG.pattern && SG.pattern.blueprint });
  const T = V.THREE, K = kit(V), MT = mats(V, S), MIR = new T.Matrix4().makeScale(1, 1, -1), MX = new T.Matrix4().makeScale(-1, 1, 1);
  const H = helpers(K, MT), BL = blade(S);
  const c = { K, MT, S, H, BL, MIR, MX, mx: (b) => mirrorBag(b, MX) };
  const FILL = Object.assign({}, fillRun(c), fillEng(c), fillFuel(c), fillDrive(c), fillHyd(c), fillElec(c), fillEquip(c));
  const FK = Object.keys(FILL);

  /* ---- туслахууд ---- */
  const labels = [];
  const label = (text, parent, pos, o = {}) => { const a = new T.Object3D(); a.position.set(pos[0], pos[1], pos[2]); parent.add(a);
    const l = V.label(text, a, Object.assign({ group: "wl", size: 0.09, off: [0, 0.4, 0] }, o)); labels.push(l); return l; };
  const labelW = (text, obj, w, o) => { if (!obj) return null; obj.updateMatrixWorld(true); const p = obj.worldToLocal(new T.Vector3(w[0], w[1], w[2]));
    return label(text, obj, [p.x, p.y, p.z], o); };
  const pick0 = (g) => { g.traverse((m) => { m.userData.noPick = true; m.userData.noGhost = true; m.userData.noBounds = true; }); return g; };
  const build = (name, keys) => {
    const b = new K.Bag(), ex = [];
    for (const k of keys) { const f = FILL[k]; if (!f) continue; const r = f(b); if (Array.isArray(r)) ex.push(...r); }
    return K.grp(b, name, ex);
  };
  const vis = (name, fill, pos) => { const b = new K.Bag(); fill(b); const g = new T.Group(); g.name = name; b.bake(g); if (pos) g.position.set(pos[0], pos[1], pos[2]);
    g.visible = false; return pick0(g); };
  /* ажлын байрын суурь: тухайн байрын эд анги (ба absorb)-аас бусад бүх FILL. FILL-ийг «аль ажлын байрт алгасагдах» гэсэн тэмдгээр
     бүлэглэж, бүлэг бүрийг нэг удаа нэгтгээд геометрийг нь бүх суурьт хуваалцана (машиныг 6 удаа биш ≈2 удаа барина);
     нэмэлт объект буцаадаг FILL байвал тэр объект суурь бүрт шинээр үүснэ */
  const skipOf = (s) => new Set([...s.parts.filter((p) => !p.op && !p.fixed).map((p) => p.k), ...Object.values(s.absorb || {}).flat()]);
  const GC = new Map(), EXK = new Set(); let BLK = null;
  function shared(sg) {
    let L = GC.get(sg); const ex = [];
    if (!L) {
      const b = new K.Bag(); for (const k of BLK.get(sg)) { const r = FILL[k](b); if (Array.isArray(r)) { EXK.add(k); ex.push(...r); } }
      L = b.list(); GC.set(sg, L);
    } else for (const k of BLK.get(sg)) if (EXK.has(k)) ex.push(...FILL[k](new K.Bag()));
    return [...L.map(([geo, mt]) => new T.Mesh(geo, mt)), ...ex];
  }
  function baseOf(s) {
    if (!BLK) {
      BLK = new Map(); const SK = SCOPES.map((q) => [q.k, skipOf(q)]);
      for (const k of FK) { const sg = SK.filter(([, z]) => z.has(k)).map(([sk]) => sk).join(""); if (!BLK.has(sg)) BLK.set(sg, []); BLK.get(sg).push(k); }
    }
    return [...BLK.keys()].filter((sg) => !sg.includes(s.k)).flatMap(shared);
  }
  // эд анги бүр — өөрийн FILL (+absorb)
  function makeParts(s) {
    const fx = s.parts.find((p) => p.fixed), own = s.parts.filter((p) => !p.op && !p.fixed).map((p) => p.k), AB = s.absorb || {}, P = {};
    P[fx.k] = K.grp(null, fx.k, baseOf(s));
    P[fx.k].traverse((m) => { if (m.isMesh && m.material === MT.shell) m.userData.shellBase = true; });
    for (const k of own) P[k] = build(k, [k, ...(AB[k] || [])]);
    return P;
  }

  /* ---- ажилбарын дүрслэл ---- */
  const B8 = S.bbx, bby = S.plat + 0.01, DSW = [B8[1] + 0.03, bby + B8[4] * 0.55, (B8[2] + B8[3]) / 2];
  const xe = -(E.en[0] + E.en[1]) / 2, ybE = E.en[2], wE = E.en[3];
  const trayF = (w, d) => (b) => { b.add(MT.tool, K.rbox(w, 0.12, d, 0.02).translate(0, 0.06, 0)); b.add(MT.black, K.box(w - 0.08, 0.01, d - 0.08).translate(0, 0.11, 0));
    b.add(MT.black, K.tube([[w * 0.25, 0.11, 0], [w * 0.4, 0.3, 0.05], [w * 0.45, 0.5, 0.08]], 0.025, 12, 6)); };
  const lockF = (b) => { b.add(MT.red, K.rbox(0.035, 0.08, 0.07, 0.01).translate(0.05, -0.06, 0));
    b.add(MT.chrome, K.torus(0.025, 0.007, 6, 14, Math.PI).rotateY(Math.PI / 2).translate(0.05, -0.02, 0));
    b.add(MT.red, K.box(0.006, 0.17, 0.11).translate(0.07, -0.22, 0)); b.add(MT.lamp, K.box(0.007, 0.09, 0.08).translate(0.072, -0.2, 0)); };
  const blocksF = (list) => (b) => { for (const [x, z, w, h, d] of list) { const n = Math.max(1, Math.round(h / 0.15)), hh = h / n;
    for (let i = 0; i < n; i++) b.add(MT.wood, K.box(i % 2 ? d : w, hh * 0.94, i % 2 ? w : d).translate(x, hh * (i + 0.5), z)); } };
  // гидравлик тулгуур (стенд): [x, z, өндөр]
  const standF = (list) => (b) => { for (const [x, z, h] of list) {
    b.add(MT.stand, K.cyl(0.07, 0.24, 0.32, 4).rotateY(Math.PI / 4).translate(x, 0.16, z)); b.add(MT.stand, K.cyl(0.055, 0.055, h - 0.4, 14).translate(x, 0.3 + (h - 0.4) / 2, z));
    b.add(MT.bright, K.cyl(0.04, 0.04, 0.12, 12).translate(x, h - 0.12, z)); b.add(MT.stand, K.rbox(0.24, 0.05, 0.16, 0.01).translate(x, h - 0.035, z));
    b.add(MT.red, K.cylZ(0.012, 0.16, 6).translate(x, h - 0.32, z)); } };
  // дугуйн шаантаг: дугуй бүрийн урд, хойно
  const chockF = (b) => { for (const x0 of [AX, -AX]) for (const s of [1, -1]) for (const d of [1, -1]) {
    const pts = d > 0 ? [[0, 0], [0.4, 0], [0, 0.3]] : [[0, 0], [0, 0.3], [-0.4, 0]];
    b.add(MT.amber, K.plate(pts, 0.36, 0, 0.01).translate(x0 + d * 0.73, 0, s * WHZ)); b.add(MT.black, K.box(0.02, 0.02, 0.37).translate(x0 + d * 0.73, 0.28, s * WHZ)); } };
  const hookF = (eyes, len = 2.4) => (b) => {
    b.add(MT.amber, K.rbox(0.3, 0.28, 0.16, 0.03).translate(0, 0.35, 0)); b.add(MT.steel, K.cyl(0.015, 0.015, len, 8).translate(0, 0.49 + len / 2, 0));
    b.add(MT.amber, K.torus(0.09, 0.025, 8, 18, Math.PI * 1.5).rotateZ(Math.PI * 0.75).translate(0, 0.12, 0));
    for (const e of eyes) b.add(MT.steel, K.rodG([0, 0.04, 0], e, 0.01, 0.01, 6));
  };
  // хугалагдах нугасны түгжих гулдмай (баруун талд)
  const barG = () => { const g = vis("bar", (b) => { b.add(MT.red, K.rbox(1.2, 0.1, 0.04, 0.01)); for (const x of [-0.52, 0.52]) { b.add(MT.steel, K.cylZ(0.035, 0.12, 12).translate(x, 0, 0));
    b.add(MT.amber, K.cylZ(0.012, 0.03, 6).translate(x, 0.05, 0.05)); } if (K.hi) for (let i = 0; i < 4; i++) b.add(MT.lamp, K.box(0.12, 0.08, 0.005).translate(-0.3 + i * 0.2, 0, 0.022)); },
    [0, 1.5, 0.66]); g.userData.z0 = 0.66; return g; };
  function gaugeG(p, nz = 1) {
    const g = vis("gauge", (b) => { b.add(MT.black, K.cylZ(0.075, 0.035, 24)); b.add(MT.lamp, K.cylZ(0.064, 0.005, 24).translate(0, 0, nz * 0.019));
      b.add(MT.steel, K.cyl(0.012, 0.012, 0.12, 8).translate(0, -0.13, 0)); b.add(MT.hyd, K.tube([[0, -0.19, 0], [0.04, -0.32, nz * 0.03], [0.02, -0.45, 0]], 0.01, 10, 6)); }, p);
    const nb = new K.Bag(); nb.add(MT.red, K.box(0.006, 0.055, 0.004).translate(0, 0.024, 0)); const nd = new T.Group(); nb.bake(nd); nd.position.z = nz * 0.024; g.add(pick0(nd));
    g.userData.needle = nd; return g;
  }
  function meterG(p) {
    const [bx0, bx1, bz0, bz1, bh] = B8, zw = (bz1 - bz0) / 2 - 0.03, ty = bby + 0.06 + bh - 0.12, x = (bx0 + bx1) / 2, z0 = bz0 + 0.02 + zw / 2;
    const g = vis("meter", (b) => { b.add(MT.amber, K.rbox(0.1, 0.17, 0.04, 0.012)); b.add(MT.black, K.box(0.07, 0.05, 0.006).translate(0, 0.04, -0.021));
      b.add(MT.black, K.cylZ(0.02, 0.01, 14).translate(0, -0.03, -0.021));
      H.hose(b, [[-0.03, -0.085, 0], [-0.05, -0.2, -0.05], [x + 0.15 - p[0], ty - p[1] + 0.1, z0 - p[2]], [x + 0.15 - p[0], ty - p[1], z0 - p[2]]], 0.005, MT.red);
      H.hose(b, [[0.03, -0.085, 0], [0.05, -0.22, -0.04], [x - 0.15 - p[0], ty - p[1] + 0.1, z0 - p[2]], [x - 0.15 - p[0], ty - p[1], z0 - p[2]]], 0.005, MT.black); }, p);
    g.userData.y0 = p[1]; return g;
  }
  const VIS = {
    A(g, P, o) {
      o.bar = barG(); g.add(o.bar);
      const [, , fy0] = S.ff, rz = S.rf[4], fz = S.ff[4];
      o.stands = vis("stands", standF([[1.05, fz, fy0], [1.05, -fz, fy0], [2.85, fz, fy0], [2.85, -fz, fy0], [-0.9, rz, S.rf[2]], [-0.9, -rz, S.rf[2]], [-3.5, rz, S.rf[2]], [-3.5, -rz, S.rf[2]]]));
      g.add(o.stands);
      o.gauge = gaugeG([AX + 0.55, AY - 0.2, WHZ + S.TW / 2 + 0.12]); g.add(o.gauge);
    },
    B(g, P, o) {
      o.lock = vis("lock", lockF, DSW); g.add(o.lock);
      o.trayX = xe; o.tray = vis("tray", trayF(1.2, 0.9), [o.trayX, 0, 0]); g.add(o.tray);
      const x0 = -E.en[1], x1 = -E.en[0], hy = E.hood[2] + 1.1, ey = ybE + 0.97 - hy;
      o.hook = vis("hook", hookF([[x0 + 0.3 - xe, ey, 0.12], [x0 + 0.3 - xe, ey, -0.12], [x1 - 0.3 - xe, ey, 0.12], [x1 - 0.3 - xe, ey, -0.12]]), [xe, hy, 0]); g.add(o.hook);
      o.hookY = hy; o.hp = P.eng; o.hpY = P.eng.position.y;
    },
    C(g, P, o) {
      o.lock = vis("lock", lockF, DSW); g.add(o.lock);
      o.trayX = (S.trn[0] + S.trn[1]) / 2; o.tray = vis("tray", trayF(1.1, 0.8), [o.trayX, 0, 0]); g.add(o.tray);
      o.chocks = vis("chocks", chockF); g.add(o.chocks);
    },
    D(g, P, o) {
      const [hx0, hx1, hy0, hy1, , hz1] = S.htk;
      o.gauge = gaugeG([(hx0 + hx1) / 2 + 0.22, hy0 + (hy1 - hy0) * 0.55, hz1 + 0.06]); g.add(o.gauge);
      o.bar = barG(); g.add(o.bar);
      o.tag = vis("tag", (b) => { b.add(MT.red, K.box(0.12, 0.2, 0.006)); b.add(MT.lamp, K.box(0.09, 0.08, 0.008).translate(0, 0.03, 0));
        b.add(MT.black, K.cyl(0.004, 0.004, 0.08, 6).translate(0, 0.14, 0)); }, [S.cab[1] - 0.06, S.plat + 1.0, S.cab[3] + 0.04]); g.add(o.tag);
    },
    E(g, P, o) {
      o.lock = vis("lock", lockF, DSW); g.add(o.lock);
      o.meter = meterG([B8[1] + 0.16, bby + 0.35, (B8[2] + B8[3]) / 2 - 0.1]); g.add(o.meter);
    },
    F(g, P, o) {
      const by = S.bl.y, bh = Math.max(0.05, by - 0.01);
      o.blocks = vis("blocks", blocksF([[S.bl.x - 0.15, BL.Wc / 3, 0.4, bh, 0.5], [S.bl.x - 0.15, -BL.Wc / 3, 0.4, bh, 0.5], [S.bl.x - 0.15, 0, 0.4, bh, 0.5]])); g.add(o.blocks);
      const [k0, k1, top, kh] = S.cab, xm = (k0 + k1) / 2, hy = top + 1.25, ey = top - hy;
      o.hook = vis("hook", hookF([[k0 + 0.1 - xm, ey, kh - 0.1], [k0 + 0.1 - xm, ey, -kh + 0.1], [k1 - 0.1 - xm, ey, kh - 0.1], [k1 - 0.1 - xm, ey, -kh + 0.1]]), [xm, hy, 0]);
      g.add(o.hook); o.hookY = hy; o.hp = P.cab; o.hpY = P.cab.position.y;
    },
  };
  const O = {};
  const lockRun = (o, t) => { if (o && o.lock) { o.lock.visible = t > 0.01; o.lock.scale.setScalar(Math.max(0.01, t)); } };
  const trayRun = (o, t) => { if (o && o.tray) { o.tray.visible = t > 0.01; o.tray.position.x = o.trayX + (1 - t) * 1.4; } };
  const gaugeRun = (o, t) => { if (o && o.gauge) { o.gauge.visible = t > 0.01; o.gauge.userData.needle.rotation.z = 2.2 - 4.4 * (1 - 0.97 * t); } };
  const growRun = (b, t) => { if (b) { b.visible = t > 0.01; b.scale.y = Math.max(0.01, t); } };
  const barRun = (o, t) => { if (o && o.bar) { o.bar.visible = t > 0.01; o.bar.position.z = o.bar.userData.z0 + (1 - t) * 0.7; } };
  const opRun = {
    alk: (t) => barRun(O.A, t), alk2: (t) => barRun(O.D, t), jack: (t) => growRun(O.A && O.A.stands, t), defl: (t) => gaugeRun(O.A, t),
    loto_b: (t) => lockRun(O.B, t), lock_c: (t) => lockRun(O.C, t), loto: (t) => lockRun(O.E, t),
    drn: (t) => trayRun(O.B, t), dr_c: (t) => trayRun(O.C, t), chk: (t) => growRun(O.C && O.C.chocks, t), bblk: (t) => growRun(O.F && O.F.blocks, t),
    hoist: (t) => { if (O.B) O.B.hookT = t; }, sling: (t) => { if (O.F) O.F.hookT = t; }, prl: (t) => gaugeRun(O.D, t),
    low: (t) => { const o = O.D; if (o && o.tag) { o.tag.visible = t > 0.01; o.tag.scale.setScalar(Math.max(0.01, t)); } },
    vchk: (t) => { const o = O.E; if (o && o.meter) { o.meter.visible = t > 0.01; o.meter.position.y = o.meter.userData.y0 + (1 - t) * 0.4; } },
  };

  /* ---- шошго ---- */
  const LBL = {
    A(P) {
      labelW("Дугуй", P.wh1, [AX, AY + WR, WHZ + 0.2], { off: [0, 0.4, 0.3] });
      labelW("Захын планетар редуктор", P.pfd1, [AX, AY + 0.3, 1.3], { off: [0.35, 0.45, 0.45] });
      labelW("Урд гүүр", P.fax, [AX - 0.3, AY + 0.3, 0.3], { off: [0.2, -0.5, 0.4] }); labelW("Хойд гүүр (савлагч)", P.rax, [-AX + 0.3, AY + 0.3, 0.3], { off: [-0.2, -0.5, 0.4] });
      labelW("Савлах тулгуур", P.rtr, [-AX + 0.4, AY + 0.2, 0.2], { off: [0.3, 0.45, 0.45] }); labelW("Хугалагдах нугас", P.hpu, [0, S.hu + 0.25, 0], { off: [0, 0.55, 0.45] });
      labelW("Хутга", P.frame, [S.bl.x, S.bl.y + S.bl.H, 0.5], { off: [0.35, 0.4, 0] }); labelW("ROPS бүхээг", P.frame, [(S.cab[0] + S.cab[1]) / 2, S.cab[2], 0.4], { off: [0, 0.4, 0] });
      labelW("Хөдөлгүүр", P.frame, [xe, E.hood[2], 0.4], { off: [0, 0.4, 0] });
    },
    B(P) {
      labelW("Дизель хөдөлгүүр (V12)", P.eng, [xe, ybE + 0.6, wE], { off: [0.2, 0.5, 0.45] }); labelW("Турбо цэнэглэгч", P.tur, [-(E.en[0] + 0.32), ybE + 1.0, 0.36], { off: [0.2, 0.45, 0.35] });
      labelW("Радиатор", P.rad, [-E.rad[0], E.rad[2], E.rad[3]], { off: [-0.35, 0.45, 0.2] }); labelW("Сэнс", P.fan, [-E.fan[0], E.fan[1] + E.fan[2], 0.2], { off: [-0.1, 0.45, 0.35] });
      labelW("Агаар шүүгч", P.acl, [-E.pre[0], E.hood[2] - 0.2, E.pre[1]], { off: [0.25, 0.5, 0.3] }); labelW("Яндан", P.stk, [-E.stack[0], E.stack[2], E.stack[1]], { off: [0, 0.35, 0] });
      labelW("Түлшний сав", P.ftk, [(S.ftk[0] + S.ftk[1]) / 2, S.ftk[3], S.ftk[4]], { off: [0.2, 0.4, -0.3] });
      labelW("Хөдөлгүүрийн таг", P.hood, [-(E.hood[0] + 0.5), E.hood[2], E.hood[3]], { off: [0, 0.45, 0.2] });
    },
    C(P) {
      const [n0, n1, , ny1, nz] = S.trn;
      labelW("Гидротрансформатор", P.tc, [-(E.tc[0] + E.tc[1]) / 2, E.tc[2] + E.tc[3], 0.2], { off: [0.25, 0.5, 0.3] });
      labelW("Хурдны хайрцаг (powershift)", P.trn, [(n0 + n1) / 2, ny1, nz], { off: [0.2, 0.5, 0.35] }); labelW("Урд кардан", P.cfa, [0.55, 1.1, 0], { off: [0.2, -0.45, 0.45] });
      labelW("Дифференциал", P.dif1, [AX, AY + 0.28, 0.12], { off: [0.3, 0.45, 0.35] }); labelW("Нойтон тоормос", P.brk1, [AX, AY + 0.31, 0.5], { off: [0.25, -0.45, 0.45] });
      labelW("Зогсоолын тоормос", P.pbk, [n1 + 0.07, 1.25, 0], { off: [0.15, 0.5, 0.3] }); labelW("Хойд кардан", P.cra, [(n0 - AX + 0.41) / 2, 0.9, 0], { off: [-0.2, -0.45, 0.4] });
    },
    D(P) {
      const st = S.st, L1 = lerp3(S.liftB, BL.lift(1), 0.5), T1 = lerp3(S.tiltB, BL.tilt(1), 0.5);
      labelW("Хутга өргөх цилиндр", P.lc1, L1, { off: [0.2, 0.45, 0.35] }); labelW("Хазайлгах цилиндр", P.tcy, T1, { off: [0.3, -0.35, 0.45] });
      labelW("Жолооны цилиндр", P.sc1, [(st[0] + st[1]) / 2, st[2], st[3]], { off: [0, 0.45, 0.4] });
      labelW("Гол хуваарилагч", P.mcv, [(S.mcv[0] + S.mcv[1]) / 2, S.mcv[2] + 0.12, S.mcv[3]], { off: [0, 0.5, 0.4] });
      labelW("Гидравлик сав", P.htk, [(S.htk[0] + S.htk[1]) / 2, S.htk[3], S.htk[5]], { off: [0.1, 0.45, 0.3] }); labelW("Насос", P.ipm, S.pmp, { off: [0.2, -0.4, 0.45] });
      labelW("Жолооны хавхлага", P.stv, S.stv, { off: [-0.2, 0.45, -0.3] });
    },
    E(P) {
      labelW("Аккумулятор", P.bt1, [(B8[0] + B8[1]) / 2, bby + B8[4] - 0.1, B8[2] + 0.1], { off: [0, 0.45, -0.3] }); labelW("Гол таслуур", P.dsw, DSW, { off: [0.3, 0.35, -0.25] });
      labelW("Генератор", P.alt, [-(E.en[1] - 0.14), ybE + 0.55, -wE - 0.12], { off: [0.15, 0.4, -0.35] }); labelW("Стартер", P.stm, [-(E.en[0] + 0.42), ybE + 0.12, -wE - 0.12], { off: [-0.1, -0.4, -0.35] });
      labelW("Хөдөлгүүрийн хянагч", P.ecm, [xe - 0.15, ybE + 0.36, -wE - 0.08], { off: [0, 0.5, -0.35] }); labelW("Ажлын гэрэл", P.lfr, [2.6, 2.46, -S.liftB[2]], { off: [0.3, 0.35, -0.2] });
      labelW("Маяк", P.bcn, [S.cab[0] + 0.38, S.cab[2] + 0.2, -S.cab[3] + 0.3], { off: [0, 0.35, 0] }); labelW("Арын камер", P.cam, [-E.guard[1] - 0.02, E.guard[2] + 0.08, 0], { off: [-0.3, 0.35, 0] });
      labelW("Нугасны уян кабель", P.hrx, [0, S.hu + 0.12, -0.36], { off: [0, 0.45, -0.35] });
    },
    F(P) {
      labelW("Хагас U хутга", P.bld, [S.bl.x - 0.2, S.bl.y + S.bl.H, 0.4], { off: [0.3, 0.45, 0] }); labelW("Зүсэх ир", P.edg, [S.bl.x, S.bl.y + 0.1, 0.8], { off: [0.35, -0.3, 0.3] });
      labelW("Түлхэх цацраг", P.pa1, lerp3([S.piv[0], S.piv[1], S.piv[2]], BL.arm(1), 0.5), { off: [0, -0.4, 0.45] });
      labelW("Хазайлгах тулгуур", P.trb, lerp3([S.tiltB[0], S.tiltB[1], -S.tiltB[2]], BL.tilt(-1), 0.5), { off: [0.2, 0.45, -0.3] });
      labelW("ROPS бүхээг", P.cab, [(S.cab[0] + S.cab[1]) / 2, S.cab[2], S.cab[3]], { off: [0, 0.45, 0.2] }); labelW("Шат, хашлага", P.stp, [-0.62, 1.4, -S.deck[3]], { off: [-0.2, 0.4, -0.3] });
      labelW("Арын жин", P.cwt, [(S.cw[0] + S.cw[1]) / 2, S.cw[3], S.cw[4]], { off: [-0.3, 0.4, 0.2] });
    },
  };

  /* ---- ажлын байр, харагдац ---- */
  const X0 = S.cw[0] - 0.1, X1 = S.bl.x + 0.15, YT = S.cab[2] + 0.3, WZ = Math.max(S.bl.W / 2, WHZ + S.TW / 2), CXM = (X0 + X1) / 2, HL = (X1 - X0) / 2;
  const AREA = { x: [X0 - 0.2, X1 + 0.2], z: [WZ + 0.7, WZ + 5.4] };
  const vAll = { k: "all", n: "Дугуйт түрэгч", c: [CXM, YT / 2, 0], h: [HL, YT / 2, WZ], dir: [0.75, 0.42, 1] };
  const vEx = (cc, h, dir = [0.4, 0.6, 1]) => ({ k: "ex", n: "Задаргаа", c: cc, h, dir });
  const mk = (sk) => (g) => { const s = SCOPES.find((q) => q.k === sk), o = (O[sk] = {}), P = makeParts(s); try { VIS[sk](g, P, o); LBL[sk](P); } catch (err) { console.error(err); } return P; };
  const SCOPES = [
    { k: "A", n: "Рам, гүүр, дугуй", dir: [0.2, 0.3, 1], area: AREA, make: mk("A"), parts: partsA(),
      absorb: { fax: ["dif1", "brk1", "brk2"], rax: ["dif2", "brk3", "brk4"] },
      views: [vAll, { k: "wheel", n: "Дугуй, захын редуктор", c: [AX, AY, WHZ * 0.6], h: [1.25, 1.1, 1.0], dir: [0.3, 0.25, 1] },
        { k: "hinge", n: "Хугалагдах нугас", c: [0, 1.3, 0], h: [0.9, 0.8, 0.8], dir: [0.35, 0.45, 1] },
        { k: "rear", n: "Хойд гүүр, савлах тулгуур", c: [-AX, AY, 0], h: [1.2, 0.8, 1.9], dir: [-0.35, 0.3, 1] },
        vEx([CXM + 0.3, 1.3, 1.0], [HL, 1.6, 2.2], [0.3, 0.55, 1])] },
    { k: "B", n: "Хөдөлгүүр, хөргөлт", dir: [-0.55, 0.6, 1], area: AREA, make: mk("B"), parts: partsB(),
      views: [{ k: "bay", n: "Хөдөлгүүрийн тасалгаа", c: [-3.45, 2.45, 0], h: [1.45, 1.35, 1.0], dir: [-0.55, 0.6, 1] },
        { k: "eng", n: "Хөдөлгүүр", c: [xe, ybE + 0.45, 0], h: [(E.en[1] - E.en[0]) / 2 + 0.2, 0.7, wE + 0.4], dir: [-0.3, 0.5, 1] },
        { k: "cool", n: "Радиатор, сэнс", c: [-E.rad[0] + 0.2, (E.rad[1] + E.rad[2]) / 2, 0], h: [0.6, (E.rad[2] - E.rad[1]) / 2 + 0.2, E.rad[3] + 0.2], dir: [-1, 0.45, 0.65] },
        vAll, vEx([xe + 0.4, 2.6, 0.6], [2.2, 1.8, WZ + 0.4], [-0.4, 0.6, 1])] },
    { k: "C", n: "Дамжуулга, гүүр, тоормос", dir: [-0.3, 0.2, 1], area: AREA, make: mk("C"), parts: partsC(),
      views: [{ k: "drive", n: "Дамжуулга", c: [-0.5, 1.2, 0], h: [2.9, 1.1, 1.4], dir: [-0.3, 0.2, 1] },
        { k: "tc", n: "Гидротрансформатор, хайрцаг", c: [-1.4, 1.6, 0], h: [1.2, 0.75, 0.7], dir: [0.2, 0.45, 1] },
        { k: "axle", n: "Урд гүүр, тоормос", c: [AX, AY, 0], h: [1.0, 0.65, 1.1], dir: [0.4, 0.35, 1] },
        vAll, vEx([CXM - 0.2, 1.5, 0.8], [HL * 0.8, 1.6, WZ + 0.6], [-0.35, 0.6, 1])] },
    { k: "D", n: "Гидравлик ба жолоо", dir: [0.6, 0.55, 1], area: AREA, make: mk("D"), parts: partsD(),
      views: [{ k: "hyd", n: "Гидравлик", c: [0.2, 1.9, 0], h: [3.6, 1.4, WZ], dir: [0.6, 0.55, 1] },
        { k: "blade", n: "Хутганы цилиндр", c: [3.05, 1.75, 0], h: [0.95, 0.9, 1.4], dir: [0.9, 0.45, 0.8] },
        { k: "steer", n: "Жолооны цилиндр, нугас", c: [-0.1, 1.5, 0], h: [1.3, 0.6, 1.0], dir: [0.15, 0.8, 1] },
        { k: "tank", n: "Сав, насос", c: [-1.5, 2.0, 0.7], h: [1.6, 0.9, 1.1], dir: [0.3, 0.6, 1] },
        vEx([CXM, 1.6, 0.9], [HL, 1.7, WZ + 0.6])] },
    { k: "E", n: "Цахилгаан систем", dir: [0.45, 0.55, -1], area: AREA, make: mk("E"), parts: partsE(),
      views: [{ k: "elec", n: "Цахилгаан", c: [CXM, YT / 2, 0], h: [HL * 0.9, YT / 2, WZ], dir: [0.45, 0.55, -1] },
        { k: "bat", n: "Аккумулятор, таслуур", c: [(B8[0] + B8[1]) / 2 + 0.1, bby + 0.25, (B8[2] + B8[3]) / 2], h: [0.6, 0.45, 0.55], dir: [0.3, 0.6, -1] },
        { k: "engs", n: "Генератор, стартер", c: [xe, ybE + 0.35, -wE - 0.1], h: [(E.en[1] - E.en[0]) / 2 + 0.1, 0.55, 0.5], dir: [-0.15, 0.3, -1] },
        { k: "cab", n: "Бүхээг", c: [(S.cab[0] + S.cab[1]) / 2, S.plat + 0.9, 0], h: [(S.cab[1] - S.cab[0]) / 2 + 0.25, 0.95, S.cab[3] + 0.15], dir: [0.6, 0.5, 1] },
        vEx([CXM, 1.7, -0.2], [HL, 1.8, WZ + 0.5], [0.4, 0.6, -1])] },
    { k: "F", n: "Хутга, бүхээг, арын жин", dir: [0.75, 0.42, 1], area: AREA, make: mk("F"), parts: partsF(),
      views: [vAll, { k: "blade", n: "Хутга", c: [S.bl.x - 0.6, S.bl.y + S.bl.H / 2, 0], h: [1.0, S.bl.H / 2 + 0.25, S.bl.W / 2 + 0.1], dir: [1, 0.35, 0.55] },
        { k: "cab", n: "Бүхээг", c: [(S.cab[0] + S.cab[1]) / 2, (S.plat + S.cab[2]) / 2, 0], h: [(S.cab[1] - S.cab[0]) / 2 + 0.3, (S.cab[2] - S.plat) / 2 + 0.2, S.cab[3] + 0.3], dir: [0.6, 0.4, 1] },
        { k: "cwt", n: "Арын жин", c: [(S.cw[0] + S.cw[1]) / 2 + 0.1, (S.cw[2] + S.cw[3]) / 2, 0], h: [0.6, 0.75, 1.15], dir: [-1, 0.4, 0.6] },
        vEx([CXM, 1.7, 0.8], [HL + 0.3, 2.0, WZ + 0.6])] },
  ];
  for (const s of SCOPES) for (const p of s.parts) if (p.op && opRun[p.k]) p.run = opRun[p.k];

  /* ---- чадлын урсгал (байрлал л өөрчлөгдөнө) ---- */
  const FL = { g: null, sets: [], ph: 0 };
  {
    const ft = S.ftk, ftm = [(ft[0] + ft[1]) / 2, (ft[2] + ft[3]) / 2, (ft[4] + ft[5]) / 2], fp = [xe + 0.35, ybE + 0.3, -wE - 0.16], eC = [xe, ybE + 0.4, 0];
    const fuel = [[ftm, [ftm[0], ft[2] - 0.02, ft[5] - 0.1], [ftm[0], S.rf[3] + 0.1, -0.85], [fp[0] + 0.3, S.rf[3] + 0.05, -0.62], fp, [xe - 0.1, ybE + 0.45, -wE - 0.02], eC]];
    const [t0, t1, ty] = E.tc, [n0, n1, ny0, ny1] = S.trn, tm = [(n0 + n1) / 2, (ny0 + ny1) / 2, 0];
    const mech = [[eC, [-E.en[0], ty, 0], [-(t0 + t1) / 2, ty, 0], [-(t0 - 0.08), ty, 0], [-1.62, 1.72, 0], [n0 - 0.04, 1.36, 0], tm],
      [tm, [n1 + 0.15, 1.05, 0], [0.55, 1.1, 0], [AX - 0.47, AY, 0], [AX, AY, 0]], [tm, [n0 - 0.06, 0.8, 0], [-AX + 0.47, AY, 0], [-AX, AY, 0]]];
    for (const x of [AX, -AX]) for (const s of [1, -1]) mech.push([[x, AY, 0], [x, AY, s * 0.74], [x, AY, s * 1.25], [x, 0.1, s * WHZ], [x + 0.9, 0.1, s * WHZ]]);
    const [a0, a1, y0, , z0] = S.htk, hm0 = (a0 + a1) / 2, [ppx, ppy, ppz] = S.pmp, [mx0, mx1, my, mz] = S.mcv;
    const hyd = [[[hm0, y0 + 0.04, z0 + 0.06], [hm0 + 0.3, S.rf[3] + 0.2, 0.75], [ppx - 0.4, ppy + 0.1, 0.4], [ppx - 0.2, ppy, ppz], [ppx + 0.02, ppy + 0.14, ppz], [0, S.hu + 0.25, 0.25],
      [mx0 - 0.3, my + 0.1, 0.15], [mx0 + 0.05, my + 0.13, mz], [mx1 + 0.04, my + 0.05, mz], [mx1 + 0.3, my + 0.12, 0.25], [S.liftB[0] - 0.25, S.liftB[1] - 0.1, S.liftB[2] * 0.85],
      [S.liftB[0], S.liftB[1], S.liftB[2]], BL.lift(1)]];
    const g = new T.Group(); g.name = "flow"; V.root.add(g); FL.g = g; g.visible = false;
    const geo = K.sphere(0.055, 10, 8);
    for (const [paths, col] of [[fuel, 0x22c55e], [mech, 0xa855f7], [hyd, 0xf97316]]) {
      const P = paths.map((pts) => { const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]));
        const len = cum[cum.length - 1] || 1e-3; return { pts, cum, len, n: Math.max(3, Math.round(len / 0.32)) }; });
      const N = P.reduce((a, p) => a + p.n, 0), mat = new T.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.95, depthTest: false, depthWrite: false }); mat.userData.own = true;
      const im = V.inst(geo, mat, new Array(N).fill(0).map(() => ({ pos: [0, -50, 0] }))); im.renderOrder = 6; im.frustumCulled = false; g.add(im);
      FL.sets.push({ im, P });
    }
    pick0(g);
    const fl = (t, p, o = {}) => label(t, g, p, Object.assign({ group: "fl", bg: "#4c1d95", prio: 5, off: [0, 0.45, 0.2] }, o));
    fl("Түлш", [ftm[0], ft[3], ftm[2]], { bg: "#166534", off: [0, 0.4, -0.3] }); fl("Дизель хөдөлгүүр", [xe, ybE + 0.9, 0]);
    fl("Гидротрансформатор", [-(t0 + t1) / 2, ty + 0.3, 0], { off: [0.1, 0.6, 0.3] }); fl("Хурдны хайрцаг", [tm[0], ny1, 0], { off: [0.1, 0.55, 0.35] });
    fl("Кардан → дифференциал", [0.55, 1.1, 0], { off: [0.2, -0.5, 0.45] }); fl("Захын редуктор → дугуй", [AX, AY, WHZ], { off: [0.3, -0.6, 0.5] });
    fl("Насос → хуваарилагч → цилиндр (тос)", [mx1, my, 0.3], { bg: "#9a3412", off: [0.2, 0.55, 0.45] });
  }
  const _m4 = new T.Matrix4();
  function flowTick(dt) {
    FL.ph = (FL.ph + dt * 0.7) % 1000;
    for (const st of FL.sets) {
      let j = 0;
      for (const p of st.P) for (let i = 0; i < p.n; i++) {
        const s = ((i / p.n) * p.len + FL.ph) % p.len; let k = 1; while (k < p.cum.length - 1 && p.cum[k] < s) k++;
        const a = p.pts[k - 1], b = p.pts[k], seg = p.cum[k] - p.cum[k - 1] || 1e-6, u = clamp((s - p.cum[k - 1]) / seg, 0, 1);
        st.im.setMatrixAt(j++, _m4.makeTranslation(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u));
      }
      st.im.instanceMatrix.needsUpdate = true;
    }
  }

  /* ---- төлөв, тооцоо ---- */
  let xr = false, sys = false, flow = false, A = null, visKey = "", soil = "firm";
  const calc = { m: S.mass, P: S.P, D: 60, gr: 0, v: 6 };
  const applyXr = () => {
    if (MT.shell.transparent !== xr) { MT.shell.transparent = xr; MT.shell.opacity = xr ? 0.16 : 1; MT.shell.depthWrite = !xr; MT.shell.needsUpdate = true; }
    V.root.traverse((m) => { if (m.isMesh && m.userData.shellBase) m.userData.noPick = xr; });
  };
  const applySys = () => { for (const k of Object.keys(SYSC)) { const m = MT[k]; m.color.setHex(SYSC[k][sys ? 1 : 0]); m.emissive.setHex(sys ? SYSC[k][1] : 0); m.emissiveIntensity = sys ? 0.3 : 0; } };
  const GS = [Math.max(14, 2 * HL + 6), 2 * (WZ + 6)];
  const setGround = () => { try { V.ground({ size: GS, y: 0 }); } catch {} };
  function res() {
    const { m, P, D: Dd, gr, v } = calc, so = SOIL[soil] || SOIL.firm, B = S.bl, kb = 0.8, gam = 1.6, mu = 0.6 + gr / 100, mg = m * G9;
    const V0 = kb * B.W * B.H * B.H, loss = clamp(1 - 0.003 * Dd, 0.5, 1), Lc = 3.4 * Math.cbrt(m / 50), KL = so.K / Lc;
    const one = (phi, f, eta, vSet, vr, t0, slip) => {
      const Fphi = phi * mg, Wr = mg * (f + gr / 100);
      let Ve = V0, Fb = Ve * gam * G9 * mu, Tt = Fb + Wr, lim = false;
      if (Tt > 0.85 * Fphi) { lim = true; Ve = Math.max(0, (0.85 * Fphi - Wr) / (gam * G9 * mu)); Fb = Ve * gam * G9 * mu; Tt = Fb + Wr; }
      const i = Tt > 0 ? slip(clamp(Tt / Fphi, 0, 0.995)) : 0;
      const vP = Tt > 0 ? (3.6 * P * eta) / Tt : Infinity, vE = Math.min(vSet, vP), vA = vE * (1 - i);
      const tC = vA > 0.05 ? Dd / ((vA * 1000) / 60) + Dd / ((vr * 1000) / 60) + t0 : NaN;
      const Q = Number.isFinite(tC) && tC > 0 ? (60 * Ve * loss * 0.83) / tC : 0;
      return { phi, f, eta, vSet, vr, t0, Fphi, Wr, Ve, Fb, Tt, lim, i, vP, vE, vA, tC, Q };
    };
    const slipT = (r) => -0.08 * Math.log(1 - r);
    const slipC = (r) => { const fJ = (x) => 1 - (KL / x) * (1 - Math.exp(-x / KL)); let lo = 1e-6, hi = 1;
      for (let n = 0; n < 60; n++) { const md = (lo + hi) / 2; if (fJ(md) < r) lo = md; else hi = md; } return (lo + hi) / 2; };
    const w = one(so.phi, so.f, S.eta, v, S.vr, S.t0, slipT), cr = one(so.cphi, so.cf, CR.eta, CR.v, CR.vr, CR.t0, slipC);
    return { m, P, Dd, gr, v, so, kb, gam, mu, V0, loss, Lc, w, cr, ratio: cr.Q > 0 ? w.Q / cr.Q : NaN };
  }
  function calcHtml() {
    const r = res(), w = r.w, cr = r.cr, q = r.ratio;
    const verdict = !Number.isFinite(q) ? "гинжит бульдозер энэ нөхцөлд хөрс түрж чадахгүй (зүтгэл хүрэлцэхгүй)"
      : q >= 1.1 ? "дугуйт түрэгч хурдаараа давуу (хатуу хөрс, урт зай)" : q <= 0.9 ? "гинжит бульдозер зүтгэлтээрээ давуу (сул хөрс, өгсүүр)" : "хоёулаа ойролцоо";
    const limT = (x) => (x.lim ? ` — зүтгэлийн хязгаарын 85 %-д тулсан тул хутганы ачааллыг V = ${nf(x.Ve, 1)} м³ болгож бууруулав` : "");
    return `<b>1. Хутганы эзэлхүүн</b> (хагас U): V = k·W·H² = ${nf(r.kb, 2)}·${nf(S.bl.W, 2)}·${nf(S.bl.H, 2)}² = <b>${nf(r.V0, 1)} м³</b> (сул хөрс)<br>`
      + `<b>2. Зүтгэлт</b> (${r.so.n}, дугуйн наалдлага φ = ${nf(w.phi, 2)}; бүх дугуй хөтлөгч тул наалдлагын жин = машины жин): F<sub>φ</sub> = φ·m·g = ${nf(w.phi, 2)}·${nf(r.m, 1)}·9.81 = `
      + `<b>${nf(w.Fphi, 0)} кН</b>; өнхрөх эсэргүүцэл W = m·g·(f + i<sub>н</sub>) = ${nf(w.Wr, 0)} кН (f = ${nf(w.f, 2)}); `
      + `хөрс түрэх хүч F<sub>х</sub> = V·γ·g·(μ + i<sub>н</sub>) = ${nf(w.Ve, 1)}·${nf(r.gam, 1)}·9.81·${nf(r.mu, 2)} = ${nf(w.Fb, 0)} кН → T = <b>${nf(w.Tt, 0)} кН</b>${limT(w)}<br>`
      + `<b>3. Дугуйн гулсалт</b> (хялбаршуулсан): i = −0.08·ln(1 − T/F<sub>φ</sub>) = <b>${nf(w.i * 100, 1)} %</b><br>`
      + `<b>4. Хурд</b>: чадлаар хязгаарлагдах v = 3.6·P·η/T = 3.6·${nf(r.P, 0)}·${nf(w.eta, 2)}/${nf(w.Tt, 0)} = ${nf(w.vP, 2)} км/ц; тохируулсан ${nf(r.v, 1)} км/ц → `
      + `бодит v = ${nf(w.vE, 2)}·(1 − i) = <b>${nf(w.vA, 2)} км/ц</b><br>`
      + `<b>5. Бүтээмж</b>: t = D/v + D/v<sub>буц</sub> + t<sub>0</sub> = ${nf(r.Dd, 0)}/${nf((w.vA * 1000) / 60, 0)} + ${nf(r.Dd, 0)}/${nf((S.vr * 1000) / 60, 0)} + ${nf(S.t0, 2)} = `
      + `${nf(w.tC, 2)} мин; асгаралт k<sub>а</sub> = ${nf(r.loss, 2)}, ашиглалт E = 0.83 → Q = 60·V·k<sub>а</sub>·E/t = <b>${nf(w.Q, 0)} м³/ц</b><br>`
      + `<b>6. Гинжит бульдозертой харьцуулалт</b> (ижил масс, чадал, хутга; φ = ${nf(cr.phi, 2)}, f = ${nf(cr.f, 2)}, Janosi–Hanamoto K = ${nf(r.so.K * 100, 1)} см, `
      + `L ≈ ${nf(r.Lc, 2)} м; түрэх ${nf(CR.v, 1)}, буцах ${nf(CR.vr, 1)} км/ц): F<sub>φ</sub> = <b>${nf(cr.Fphi, 0)} кН</b> (дугуйтынхаас ${nf(cr.Fphi / w.Fphi, 2)}×), `
      + `T = ${nf(cr.Tt, 0)} кН, i = ${nf(cr.i * 100, 1)} %, v = ${nf(cr.vA, 2)} км/ц, t = ${nf(cr.tC, 2)} мин, Q = <b>${nf(cr.Q, 0)} м³/ц</b>${limT(cr)}<br>`
      + `Харьцаа Q<sub>дугуйт</sub>/Q<sub>гинжит</sub> = <b>${nf(q, 2)}</b> — ${verdict}. Дугуйт түрэгч талбай хооронд 20–30 км/ц-аар өөрөө шилжинэ; `
      + `гинжит бульдозер ≈10 км/ц, холын зайд чиргүүлээр зөөгдөнө (сургалтын утга).`;
  }
  function syncVis() {
    if (!A) return;
    const view = A.mode === "view", ex = A.ex, fShow = flow && view && ex < 0.05, k = [A.scope, view, ex < 0.05, xr, fShow].join("|");
    if (k !== visKey) {
      visKey = k;
      try { V.labelGroup("wl", view && !fShow); V.labelGroup("fl", fShow); } catch {}
      if (FL.g) FL.g.visible = fShow;
      applyXr();
    }
    for (const sk of ["B", "F"]) {
      const o = O[sk]; if (!o || !o.hook) continue; const t = o.hookT || 0;
      o.hook.visible = t > 0.01;
      if (o.hook.visible) { let dy = 0; if (view && o.hp && o.hp.parent) dy = o.hp.position.y - o.hpY; o.hook.position.y = o.hookY + (1 - t) * 1.4 + dy; }
    }
  }
  A = KA.create(V, X, {
    scopes: SCOPES, seed: 17, title: TITLE, level: "Засвар үйлчилгээ — сургалтын загвар", defectRate: 0.25, minDefects: 2,
    intro: "«Задралын зэрэг»-ээр дугуйт түрэгчийг задалж, эд анги дээр дарж нэр, үүргийг уншаарай. «Задлах дасгал» — аюулгүй ажилбар, зөв дараалал ба хэмжилт; "
      + "«Угсрах дасгал» — буцааж угсрах. Бүх норм — сургалтын утга.",
    onChange(ev) {
      if (ev.type === "scope") { setGround(); visKey = ""; }
      if (ev.type === "explode" && ev.t > 0.05) X.step(0);
      if (ev.type === "done") X.step(ev.mode === "strip" ? 2 : 3);
      if (ev.type === "mode" || ev.type === "scope" || ev.type === "sync" || ev.type === "explode") syncVis();
    },
  });
  setGround(); syncVis();
  const PN = { m: "Ажлын масс m", P: "Хөдөлгүүрийн чадал P", D: "Түрэх зай D", gr: "Налуу (− уруу, + өгсүүр)", v: "Түрэх хурд (тохируулга)" };
  const PU = { m: "т", P: "кВт", D: "м", gr: "%", v: "км/ц" };
  return {
    title: TITLE,
    goal: `${S.nm} (≈${S.mass} т, ≈${S.P} кВт; сургалтын утга) дугуйт түрэгчийн бүтцийг ажлын 6 байраар — хугалагдах рам, гүүр ба дугуй, хөдөлгүүр, гидромеханик дамжуулга ба тоормос, `
      + "гидравлик ба жолоо, цахилгаан систем, хутга ба бүхээг — аюулгүй ажилбартай зөв дарааллаар задалж-угсран, засвар үйлчилгээний хэмжилтийг нормтой харьцуулж шийдвэр гаргах; "
      + "дугуйн наалдлагаар хязгаарлагдах зүтгэх хүч, гулсалт, түрэлтийн бүтээмжийг тооцож гинжит бульдозертой харьцуулах.",
    kit: [`${S.nm} дугуйт түрэгчийн сургалтын 3D загвар`, "Кран, траверс, дүүжлүүр, гидравлик домкрат, тулгуур (стенд), модон дэр, дугуйн шаантаг",
      "Нугасны түгжих гулдмай, дугуй барих хэрэгсэл, дугуй хийлэх хамгаалах тор, урт хоолойтой манометр",
      "Хэмжих хэрэгсэл: гүн хэмжигч, штангенциркуль, микрометр, индикатор, щуп, өнцөг хэмжигч, момент түлхүүр", "Манометр, урсгал хэмжигч, тахометр, мультиметр, мегаомметр, микроомметр",
      "Хувийн цоож, «Ажил явагдаж байна» шошго, юүлэх тавиур сав"],
    theory: `<h4>Ерөнхий бүтэц</h4><p>Дугуйт түрэгч нь <b>хугалагдах рамтай</b> дөрвөн дугуйт тягач ба урд талын <b>хутга</b>аас бүрдэнэ: урд ба хойд хагас рам дээд, доод <b>нугасны хуруу</b>
(бөмбөлөг холхивч)-аар холбогдож, хоёр <b>жолооны цилиндр</b> рамуудыг хугалж эргүүлнэ. Урд гүүр рамд хатуу бэхлэгдэж хутганы түлхэлтийг даана; хойд гүүр <b>савлах тулгуур</b> дээр
хөндлөн савлаж, бартаат газар дөрвөн дугуй газартай шүргэнэ. Хутгыг хоёр <b>түлхэх цацраг</b> урд рамын доод тулгууртай холбож, өргөх ба хазайлгах цилиндр удирдана.</p>
<h4>Хүчний дамжуулга</h4><p>Хөдөлгүүр (ар талд, дугуй хүрд нь урагш) → <b>гидротрансформатор</b> → кардан → <b>powershift хурдны хайрцаг</b> (бүхээгийн доор) → урд ба хойд <b>кардан</b> →
<b>дифференциал</b> (конусан араа) → хагас гол → <b>захын планетар редуктор</b> → дугуй. Ажлын тоормос — гүүр бүрийн <b>нойтон олон дисктэй</b> тоормос; зогсоолын тоормос — хайрцгийн
гаралтын гол дээр (кардан салгавал машин чөлөөтэй өнхөрнө — дугуйнд шаантаг тавина).</p>
<h4>Гинжит бульдозертой харьцуулалт</h4><p>Давуу тал: хурд (түрэлт 5–8, шилжилт 20–30 км/ц — сургалтын), талбай хооронд өөрөө шилжинэ, явах ангийн засвар бага, зам эвдэхгүй.
Сул тал: дугуйн наалдлага φ гинжнийхээс бага (≈0.45–0.6 ба 0.6–0.9), газарт үзүүлэх даралт өндөр, хурц чулуунд дугуй зүсэгдэнэ. Тиймээс дугуйт түрэгчийг ачилтын талбай, овоолго
цэвэрлэх, зам засвар, хатуу хөрсөнд урт зайд түрэхэд; гинжит бульдозерыг сул хөрс, эгц налуу, хүнд түрэлт ба сэтэрчээр хагалахад ашиглана.</p>
<h4>Системүүд</h4><p>Гидравлик: сав → ажлын ба жолооны насос → гол хуваарилагч (пилот удирдлагатай) / жолооны хавхлага → цилиндрүүд → хөргөгч → шүүр → сав. Цахилгаан: 24 В (2 × 12 В цуваа),
гол таслуур, генератор, стартер, хөдөлгүүр ба машины хянагч, мэдрэгч, нугасаар дамжих уян кабель, гэрэл, ухрах дохио, камер. «Системийг өнгөөр ялгах»:
<span style="color:#f97316">■</span> гидравлик, <span style="color:#ca8a04">■</span> цахилгаан, <span style="color:#3b82f6">■</span> хөргөлт, <span style="color:#22c55e">■</span> түлш.</p>
<h4>Тооцоо</h4><p>Хутганы эзэлхүүн <b>V = k·W·H²</b> (k ≈ 0.8). Бүх дугуй хөтлөгч тул зүтгэлийн хязгаар <b>F<sub>φ</sub> = φ·m·g</b>; шаардлагатай хүч
T = V·γ·g·(μ + i<sub>н</sub>) + m·g·(f + i<sub>н</sub>), T &gt; 0.85·F<sub>φ</sub> бол хутганы ачааллыг бууруулна. Дугуйн гулсалт (хялбаршуулсан): i = −0.08·ln(1 − T/F<sub>φ</sub>);
гинжит бульдозерынх — Janosi–Hanamoto. Хурд v = min(v<sub>тох</sub>, 3.6·P·η/T)·(1 − i); мөчлөг t = D/v + D/v<sub>буц</sub> + t<sub>0</sub>; бүтээмж <b>Q = 60·V·k<sub>а</sub>·E/t</b>.</p>
<h4>Засвар үйлчилгээний хэмжилт</h4><p>Ажлын байр бүрд эд ангийг салгасны дараа (элэгдэл, завсар, эсэргүүцэл, НК) ба угсарсны дараа (даралт, момент, хугацаа, хүчдэл) хэмжиж нормтой харьцуулна:
<b>Тэнцсэн</b> / <b>Засварлах</b> / <b>Солих</b>. Хэмжээ, норм — сургалтын утга; үйлдвэрлэгчийн албан ёсны өгөгдөл, засварын гарын авлага биш. Бодит засварт тухайн машины
ашиглалт, засварын баримт бичгийг мөрдөнө.</p>`,
    safety: "Түрэгчийг тэгш, хатуу талбайд зогсоож, хутгыг газарт буулгана; зогсоолын тоормос тавьж, дугуйнд шаантаг тавина. Хугалагдах нугасыг түгжих гулдмайгаар заавал түгжинэ — "
      + "хоёр рамын завсар хамгийн аюултай бүс. Гол таслуурыг таслан хувийн цоожоор түгжиж, шошго өлгөнө. Дугуйн даралтыг бүрэн гаргахаас өмнө обод, түгжих цагирагийг сулруулахгүй; "
      + "хийлэхдээ зөвхөн хамгаалах торонд, хажуунаас урт хоолойгоор. Гидравлик ба аккумуляторын даралтыг бууруулна. Краноор өргөсөн хөдөлгүүр, бүхээг, дугуйн доор зогсохгүй. "
      + "Электролит идэмхий, хөргөх шингэн, тос халуун — хамгаалах хэрэгсэл өмсөнө.",
    steps: ["«Ажлын байр»-аа сонгож (Рам, гүүр, дугуй · Хөдөлгүүр · Дамжуулга · Гидравлик ба жолоо · Цахилгаан · Хутга, бүхээг), «Задралын зэрэг»-ээр задлан эд анги бүрийн нэр, үүргийг уншина",
      "«Тунгалаг их бие», «Системийг өнгөөр ялгах», «Чадлын урсгал»-ыг асааж хөдөлгүүрээс дөрвөн дугуй хүртэлх хүчний зам, гидравлик, цахилгаан, хөргөлт, түлшний шугамыг харна",
      "«Задлах дасгал»: аюулгүй ажилбараас эхлэн зөв дарааллаар салгаж, хэмжилтийг нормтой харьцуулан Тэнцсэн / Засварлах / Солих гэж шийднэ",
      "«Угсрах дасгал»: эсрэг дарааллаар угсарч, угсралтын дараах хэмжилтийг (дугуйн даралт, момент, хугалалтын өнцөг, хүчдэл г.м.) шийднэ",
      "m, P, түрэх зай, налуу, хурд, хөрсийг өөрчилж «Тооцох»-ыг дарна: зүтгэх хүч, гулсалт, бүтээмж ба гинжит бульдозертой харьцуулалт"],
    params: [...A.params(),
      { k: "xr", n: "Тунгалаг их бие, таг", bool: true, v: false },
      { k: "sys", n: "Системийг өнгөөр ялгах", bool: true, v: false },
      { k: "flow", n: "Чадлын урсгалыг харуулах", bool: true, v: false },
      ...["m", "P", "D", "gr", "v"].map((k) => ({ k, n: PN[k], u: PU[k], min: PR[k][0], max: PR[k][1], step: PR[k][2], v: calc[k] })),
      { k: "soil", n: "Хөрс", opts: Object.keys(SOIL).map((k) => [k, SOIL[k].n]), v: "firm" }],
    actions: [...A.actions(), { k: "calc", n: "Тооцох: зүтгэлт, бүтээмж, харьцуулалт", icon: "check" }],
    chart: A.chart, cols: A.cols,
    reset() { A.reset(); X.result(null); visKey = ""; syncVis(); },
    onParam(k, v) {
      if (A.onParam(k, v)) { syncVis(); return; }
      if (k === "xr") { xr = !!v; visKey = ""; syncVis(); if (xr) X.step(1); }
      else if (k === "sys") { sys = !!v; applySys(); if (sys) X.step(1); }
      else if (k === "flow") { flow = !!v; visKey = ""; syncVis(); if (flow) X.step(1); }
      else if (k === "soil") { if (Object.hasOwn(SOIL, v)) soil = v; }
      else if (Object.hasOwn(PR, k)) { const x = +v; if (Number.isFinite(x)) calc[k] = clamp(x, PR[k][0], PR[k][1]); }
    },
    onAction(k, d) {
      if (A.onAction(k, d)) {
        const s = SCOPES.find((q) => q.k === A.scope);
        if (s && (k === "a_explode" || k === "a_assemble")) try { V.fly(k === "a_explode" ? "ex" : s.views[0].k, 1.4); } catch {}
        syncVis(); return;
      }
      if (k === "calc") { X.result(calcHtml()); X.step(4); }
    },
    tick(dt) { A.tick(dt); syncVis(); if (FL.g && FL.g.visible) flowTick(dt); },
    read() {
      const r = res();
      return [...A.read(), ["Хутганы эзэлхүүн V", nf(r.V0, 1), "м³"], ["Зүтгэлийн хязгаар Fφ (дугуйт)", nf(r.w.Fphi, 0), "кН"], ["Шаардлагатай зүтгэх хүч T", nf(r.w.Tt, 0), "кН"],
        ["Дугуйн гулсалт i", nf(r.w.i * 100, 1), "%"], ["Түрэх хурд (бодит)", nf(r.w.vA, 2), "км/ц"], ["Мөчлөгийн хугацаа t", nf(r.w.tC, 2), "мин"], ["Бүтээмж Q (дугуйт)", nf(r.w.Q, 0), "м³/ц"],
        ["Бүтээмж Q (гинжит, ижил масс)", nf(r.cr.Q, 0), "м³/ц"], ["Харьцаа Q дугуйт / гинжит", nf(r.ratio, 2), ""]];
    },
    busy: () => A.busy(),
    snap: () => Object.assign(A.snap(), { c: { ...calc, soil }, o: [xr ? 1 : 0, sys ? 1 : 0, flow ? 1 : 0] }),
    load(s) {
      A.load(s);
      if (s && typeof s === "object") {
        const cc = s.c;
        if (cc && typeof cc === "object") {
          for (const k of Object.keys(PR)) { const x = +cc[k]; if (Number.isFinite(x)) calc[k] = clamp(x, PR[k][0], PR[k][1]); }
          if (typeof cc.soil === "string" && Object.hasOwn(SOIL, cc.soil)) soil = cc.soil;
        }
        if (Array.isArray(s.o)) { xr = !!s.o[0]; sys = !!s.o[1]; flow = !!s.o[2]; applySys(); }
      }
      visKey = ""; syncVis();
    },
    dispose() {
      try { A.dispose(); } catch (err) { console.error(err); }
      for (const l of labels) try { l.remove(); } catch {}
      const seen = new Set();
      V.root.traverse((m) => { if (m.geometry && !seen.has(m.geometry)) { seen.add(m.geometry); m.geometry.dispose(); }
        for (const x of [].concat(m.material || [])) if (x && x.userData && x.userData.own && !seen.has(x)) { seen.add(x); x.dispose(); } });
      for (const x of Object.values(MT)) if (x && x.userData && x.userData.own && !seen.has(x)) { seen.add(x); x.dispose(); }
      for (const L of GC.values()) for (const [geo] of L) if (!seen.has(geo)) { seen.add(geo); geo.dispose(); }
      GC.clear(); V.dispose();
    },
  };
}

L.sim("mwd", (X, mode) => lab(X, Object.hasOwn(SPEC, mode) ? mode : "b78231"));
})();
