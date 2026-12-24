/* surgalt.mn — Лаборатори «Гинжит бульдозер»: CAT D8 (өргөгдсөн хөтлөх од, гидротрансформатор + планетар powershift хайрцаг) ба
   Liebherr PR 776 (гидростатик дамжуулга: 2 насос, 2 гидромотор) бульдозерыг бүх үе шатаар задлах · хэмжих · угсрах (mdz.d8, mdz.pr776).
   3D — SGPro (lab-pro.js); задлах/угсрах — SGProAsm (lab-pro-asm.js).
   Ажлын байр: A Рам, явах анги · B Хөдөлгүүр, хөргөлт · C Дамжуулга · D Гидравлик · E Цахилгаан систем · F Хутга, сэтэрч, бүхээг.
   Координат (1 = 1 м): x — машины дагуу (+x урагш), y — дээш (газар y = 0), z — хөндлөн (+z баруун тал).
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

/* ======================= загварууд (сургалтын ойролцоо утга) ======================= */
// spr/idF/idR: [x, y, r] — од: r — втулкийн голын тойргийн радиус; чиглүүлэх дугуй, бул: r — гадаргуун радиус
const SPEC = {
  d8: {
    k: "d8", nm: "CAT D8", mass: 39, P: 250, eta: 0.72, vr: 7.0, t0: 0.12, elev: true, hs: false, eng: "i6", cyl: 6,
    paint: "#efb10f", roof: "#efb10f", engC: "#c99a12", under: "#2b2c2e",
    G: 2.08, b: 0.61, TH: 0.17, rz: 0.17, pitch: 0.216, Lc: 3.2,
    spr: [-0.98, 1.36, 0.45], idF: [1.72, 0.6, 0.42], idR: [-1.42, 0.57, 0.4], ro: [8, -1.02, 1.32, 0.13], ca: [], car: 0.11, bog: true,
    rf: [-1.7, 2.0, 0.44, 0.8, 0.3], ps: [-0.9, 0.8], eq: [1.0, 0.92],
    cx: [-1.76, -0.3], cy: [0.62, 1.66], cz: 0.68, rail: [-0.3, 2.62, 0.56, 0.92, 0.52, 0.18],
    en: [0.38, 1.95, 0.98, 0.36], hood: [0.22, 2.58, 2.36, 0.66], rad: [2.4, 0.98, 2.16, 0.6], guard: [2.58, 2.78, 2.26, 0.74], fan: [2.2, 1.56, 0.48],
    plat: 2.05, fdrY: 2.05, cab: [-1.62, 0.12, 3.55, 0.8], fdr: [-2.05, 0.36, 0.78, 1.42], ftk: [-2.3, -1.78, 1.56, 2.22, 0.95],
    bl: { t: "su", W: 3.94, H: 1.69, x: 3.62, y: 0.12, wing: 0.45, wa: 0.42, Ws: 3.94, Hs: 1.69, Wu: 4.26, Hu: 1.74 },
    trun: [0.1, 0.62, 1.5], liftB: [2.62, 2.02, 0.72], tiltB: [1.55, 0.92, 1.5], tilt2: false,
    rip: { n: 3, x: -2.9, sp: 0.88, m: -1.78, top: 1.42, lo: 0.6, zl: 0.3, zp: 0.78, zm: 0.54, bw: 2.2 }, stack: [1.28, -0.22, 3.08], pre: [1.9, 0.4],
    htk: [-0.32, 0.3, 0.9, 1.38, 0.62], bbx: [-0.22, 0.3, -1.38, -0.92, 0.38],
    tc: [-0.04, 0.38, 1.12, 0.36], trn: [-1.8, -1.3, 0.78, 1.36, 0.36], xs: 0.95, sbz: 0.46,
    mcv: [-0.8, -0.4, 1.78, 0.56], ipm: [0.12, 1.5, 0.28],
  },
  pr776: {
    k: "pr776", nm: "Liebherr PR 776", mass: 73, P: 565, eta: 0.68, vr: 6.5, t0: 0.05, elev: false, hs: true, eng: "v12", cyl: 12,
    paint: "#f5c518", roof: "#eceae4", engC: "#3a3e43", under: "#33363a",
    G: 2.5, b: 0.71, TH: 0.2, rz: 0.21, pitch: 0.26, Lc: 4.05,
    spr: [-2.25, 0.8, 0.58], idF: [2.2, 0.72, 0.52], idR: null, ro: [8, -1.62, 1.72, 0.155], ca: [-0.75, 0.85], car: 0.12, bog: false,
    rf: [-1.95, 2.42, 0.56, 0.98, 0.34], ps: [-1.65, 0.9], eq: [1.2, 1.08],
    cx: [-2.75, -1.15], cy: [0.72, 1.8], cz: 0.84, rail: [-1.15, 3.2, 0.66, 1.08, 0.6, 0.2],
    en: [-0.05, 2.05, 1.12, 0.5], hood: [-0.45, 3.05, 2.68, 0.82], rad: [2.86, 1.08, 2.5, 0.76], guard: [3.05, 3.28, 2.58, 0.9], fan: [2.64, 1.8, 0.6],
    plat: 2.12, fdrY: 1.72, cab: [-2.55, -0.5, 4.28, 0.95], fdr: [-3.05, -0.45, 0.95, 1.62], ftk: [-3.32, -2.78, 1.7, 2.5, 1.1],
    bl: { t: "u", W: 5.0, H: 2.15, x: 4.45, y: 0.12, wing: 0.62, wa: 0.52, Ws: 4.75, Hs: 2.1, Wu: 5.0, Hu: 2.15 },
    trun: [0.3, 0.75, 1.82], liftB: [3.12, 2.4, 0.86], tiltB: [1.9, 1.06, 1.82], tilt2: true,
    rip: { n: 1, x: -3.85, sp: 0, m: -2.78, top: 1.55, lo: 0.72, zl: 0.24, zp: 0.45, zm: 0.4, bw: 1.0 }, stack: [1.0, -0.3, 3.55], pre: [2.3, 0.4],
    htk: [-1.35, -0.55, 1.0, 1.58, 0.8], bbx: [-1.3, -0.65, -1.58, -1.0, 0.42],
    pto: [-0.6, -0.2, 1.42], xs: 0.8,
    mcv: [-1.08, -0.62, 1.6, 0.62], ipm: [-0.8, 1.7, -0.3],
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

/* ======================= гинж (хажуугаас харсан муруй, +x урагш) ======================= */
// тойргууд цагийн зүүний эсрэг (доод мөчир хойноос урагш); r — гинжний голын шугамын радиус
function trackPath(C) {
  const n = C.length, tg = [];
  for (let i = 0; i < n; i++) {
    const a = C[i], b = C[(i + 1) % n], dx = b.x - a.x, dy = b.y - a.y, D = Math.hypot(dx, dy) || 1e-6, ux = dx / D, uy = dy / D, s = (a.r - b.r) / D, c = Math.sqrt(Math.max(0, 1 - s * s));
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
// бульдозерын гинж: дэвсгэр (нэг шүдтэй грунтзацеп) + холбоосын хоёр төмөр зам + втулк. Орон нутаг: x — гинжний дагуу, +y — дотогш, z — хөндлөн
function trackKit(K, S, P) {
  const T = K.T, N = Math.max(12, Math.round(P.len / S.pitch)), st = P.len / N, w = S.b, h = S.TH, rz = S.rz;
  const shoe = [K.box(st * 0.97, 0.14 * h, w).translate(0, -0.17 * h, 0), K.box(0.045, 0.27 * h, w * 0.99).translate(-st * 0.16, -0.375 * h, 0)];
  if (K.hi) for (const s of [-1, 1]) for (const z of [rz - 0.03, rz + 0.03]) shoe.push(K.cyl(0.012, 0.012, 0.012, 6).translate(st * 0.18, -0.1 * h + 0.004, s * z));
  const rails = [K.cylZ(0.045, 2 * rz - 0.07, 12).translate(st / 2, 0.2 * h, 0)];
  for (const s of [-1, 1]) { rails.push(K.box(st * 0.97, 0.6 * h, 0.065).translate(0, 0.2 * h, s * rz)); rails.push(K.cylZ(0.032, 0.03, 10).translate(st / 2, 0.2 * h, s * (rz + 0.045))); }
  const gS = K.merge(shoe.map(K.prep)), gR = K.merge(rails.map(K.prep));
  const ax = new T.Vector3(0, 0, 1), one = new T.Vector3(1, 1, 1), qq = new T.Quaternion();
  const mats = (z) => { const o = []; for (let i = 0; i < N; i++) { const [x, y, th] = trackAt(P, i * st); qq.setFromAxisAngle(ax, th); o.push(new T.Matrix4().compose(new T.Vector3(x, y, z), qq, one)); } return o; };
  return { gS, gR, mats, N, st, len: P.len };
}
// явах ангийн тооцоолсон байрлал: бул, дэмжих бул, гинжний тойрог
function derive(S) {
  const h = S.TH, [n, x0, x1, R] = S.ro, RX = [];
  for (let i = 0; i < n; i++) RX.push(x0 + ((x1 - x0) * i) / (n - 1));
  const RY = h + R, F = S.idF, SP = S.spr;
  // дэмжих бул: од ба урд чиглүүлэх дугуйн дээд шүргэгч дээр (бага зэрэг өргөнө)
  const topF = F[1] + F[2] + h / 2, topS = SP[1] + SP[2] + 0.2 * h;
  const CA = S.ca.map((x) => { const t = (F[0] - x) / (F[0] - SP[0]), y = topF + (topS - topF) * t; return [x, y - S.car - h / 2 + 0.012, S.car]; });
  const C = RX.map((x) => ({ x, y: RY, r: R + h / 2 }));
  C.push({ x: F[0], y: F[1], r: F[2] + h / 2 });
  for (const c of CA.slice().reverse()) C.push({ x: c[0], y: c[1], r: c[2] + h / 2 });
  C.push({ x: SP[0], y: SP[1], r: SP[2] + 0.2 * h });
  if (S.idR) C.push({ x: S.idR[0], y: S.idR[1], r: S.idR[2] + h / 2 });
  return { RX, RY, CA, C, Z: S.G / 2 };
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

/* ======================= явах анги (+z тал; m — толин тусгал) ======================= */
function fillUC(c) {
  const { K, MT, S, D, H } = c, rz = S.rz, Z = D.Z, h = S.TH;
  const [fx0, fx1, fy0, fy1, fw] = S.rf;
  const xa = S.idR ? S.idR[0] + S.idR[2] * 0.95 : S.spr[0] + S.spr[2] + 0.14, xb = S.idF[0] - S.idF[2] - 0.04, ym = (fy0 + fy1) / 2;
  function spr(b, m) {
    const [x, y, R] = S.spr, n = Math.max(9, Math.round((TAU * R) / S.pitch));
    b.add(MT.rail, K.ext(K.shape(K.gearPts(n, R - 0.045, R + 0.075), [K.circ(0, 0, R * 0.6, 36)]), 0.075, 0.004).translate(x, y, Z), m);
    b.add(MT.under, K.cylZ(R * 0.64, 0.05, 36).translate(x, y, Z - 0.06), m);
    b.add(MT.under, K.cylZ(R * 0.5, 0.2, 32).translate(x, y, Z - 0.16), m);
    b.add(MT.under, K.latheZ([[R * 0.2, -0.04], [R * 0.42, -0.04], [R * 0.42, 0.01], [R * 0.3, 0.06], [0.001, 0.08]], 28).translate(x, y, Z + 0.04), m);
    for (let i = 0; i < 5; i++) { const a = (i * TAU) / 5 + 0.3; b.add(MT.black, K.box(0.012, R * 0.42, 0.08).translate(0, R * 0.8, 0).rotateZ(a).translate(x, y, Z), m); }
    H.bolts(b, x, y, Z + 0.042, R * 0.66, 10, 0.016, m);
  }
  function idl(b, m, P) {
    const [x, y, R] = P, a = rz;
    b.add(MT.under, K.latheZ([[R * 0.34, -(a + 0.09)], [R - 0.06, -(a + 0.09)], [R - 0.06, -(a + 0.04)], [R, -(a + 0.04)], [R, -(a - 0.035)], [R + 0.06, -(a - 0.06)], [R + 0.06, a - 0.06], [R, a - 0.035],
      [R, a + 0.04], [R - 0.06, a + 0.04], [R - 0.06, a + 0.09], [R * 0.34, a + 0.09]], 48).translate(x, y, Z), m);
    b.add(MT.rail, K.latheZ([[R - 0.004, -(a + 0.041)], [R + 0.004, -(a + 0.041)], [R + 0.004, -(a - 0.034)], [R - 0.004, -(a - 0.034)]], 48).translate(x, y, Z), m);
    b.add(MT.rail, K.latheZ([[R - 0.004, a - 0.034], [R + 0.004, a - 0.034], [R + 0.004, a + 0.041], [R - 0.004, a + 0.041]], 48).translate(x, y, Z), m);
    b.add(MT.under, K.cylZ(R * 0.36, 2 * (a + 0.1), 24).translate(x, y, Z), m);
    if (K.hi) for (let i = 0; i < 6; i++) { const t = (i * TAU) / 6; for (const s of [-1, 1]) b.add(MT.black, K.cylZ(R * 0.11, 0.01, 14).translate(x + R * 0.62 * Math.cos(t), y + R * 0.62 * Math.sin(t), Z + s * (a
      + 0.092)), m); }
    for (const s of [-1, 1]) { b.add(MT.under, K.rbox(0.26, 0.22, 0.09, 0.02).translate(x, y, Z + s * (a + 0.15)), m); b.add(MT.bright, K.cylZ(0.07, 0.03, 16).translate(x, y, Z + s * (a + 0.205)), m); }
  }
  function roll(b, m, x) {
    const R = S.ro[3], y = D.RY, a = rz;
    b.add(MT.under, K.latheZ([[0.075, -(a + 0.075)], [R + 0.045, -(a + 0.075)], [R + 0.045, -(a + 0.04)], [R, -(a + 0.034)], [R, -(a - 0.034)], [R - 0.025, -(a - 0.04)], [R - 0.025, a - 0.04], [R, a - 0.034],
      [R, a + 0.034], [R + 0.045, a + 0.04], [R + 0.045, a + 0.075], [0.075, a + 0.075]], 32).translate(x, y, Z), m);
    b.add(MT.steel, K.cylZ(0.045, 2 * (a + 0.13), 14).translate(x, y, Z), m);
    for (const s of [-1, 1]) {
      if (S.bog) b.add(MT.under, K.cylZ(0.07, 0.05, 16).translate(x, y, Z + s * (a + 0.1)), m);
      else { b.add(MT.under, K.rbox(0.2, fy0 - y + 0.06, 0.07, 0.015).translate(x, (fy0 + y) / 2 + 0.01, Z + s * (a + 0.11)), m); if (K.hi) for (const dx of [-0.06, 0.06]) b.add(MT.steel, K.cyl(0.016, 0.016, 0.03,
        6).translate(x + dx, fy0 + 0.01, Z + s * (a + 0.11)), m); }
    }
  }
  function carr(b, m, C) {
    const [x, y, R] = C, a = rz, zi = Z - (a + 0.16);
    b.add(MT.under, K.latheZ([[0.05, -(a + 0.06)], [R + 0.035, -(a + 0.06)], [R + 0.035, -(a + 0.03)], [R, -(a + 0.026)], [R, a + 0.034], [R + 0.03, a + 0.04], [R + 0.03, a + 0.07], [0.05, a + 0.07]], 28)
      .translate(x, y, Z), m);
    b.add(MT.steel, K.cylZ(0.04, 2 * a + 0.3, 12).translate(x, y, Z - 0.04), m);
    b.add(MT.under, K.rbox(0.16, y - fy1 + 0.1, 0.08, 0.015).translate(x, (y + fy1) / 2, zi), m);
    b.add(MT.bright, K.latheZ([[0.06, 0], [0.06, 0.03], [0.03, 0.05], [0.001, 0.055]], 14).translate(x, y, Z + a + 0.07), m);
  }
  function frame(b, m) {
    const zi = Z - fw / 2, zo = Z + fw / 2, t = 0.035;
    const side = [[xa, fy0 + 0.08], [xa + 0.12, fy0], [xb - 0.1, fy0], [xb, fy0 + 0.1], [xb, fy1], [xa, fy1]];
    b.add(MT.under, K.plate(side, t, zi + t / 2), m);
    b.add(MT.under, K.plate([[xa, fy0 + 0.08], [xa + 0.12, fy0], [xb - 0.95, fy0], [xb - 0.95, fy1], [xa, fy1]], t, zo - t / 2), m);
    b.add(MT.under, K.box(xb - xa, t, fw).translate((xa + xb) / 2, fy1 - t / 2, Z), m);
    b.add(MT.under, K.box(xb - xa - 0.1, t, fw).translate((xa + xb) / 2 + 0.05, fy0 + t / 2, Z), m);
    b.add(MT.under, K.box(0.95, 0.06, t).translate(xb - 0.475, fy0 + 0.03, zo - t / 2), m);
    // урд (ба хойд) чиглүүлэх дугуйн чиглүүлэгч хавтан
    const gz = rz + 0.21;
    for (const s of [-1, 1]) {
      b.add(MT.under, K.box(fx1 - xb + 0.12, 0.08, 0.04).translate((fx1 + xb) / 2 - 0.06, S.idF[1] - 0.12, Z + s * gz), m);
      b.add(MT.under, K.box(fx1 - xb + 0.12, 0.05, 0.04).translate((fx1 + xb) / 2 - 0.06, S.idF[1] + 0.13, Z + s * gz), m);
      if (S.idR) { b.add(MT.under, K.box(xa - fx0 + 0.1, 0.08, 0.04).translate((fx0 + xa) / 2 + 0.05, S.idR[1] - 0.12, Z + s * gz), m);
        b.add(MT.under, K.box(xa - fx0 + 0.1, 0.05, 0.04).translate((fx0 + xa) / 2 + 0.05, S.idR[1] + 0.13, Z + s * gz), m); }
    }
    // тэнхлэгийн голын хүрд, тэнцүүлэх баарны суурь
    b.add(MT.under, K.cylZ(0.15, fw + 0.06, 24).translate(S.ps[0], S.ps[1], Z), m);
    b.add(MT.under, K.rbox(0.3, 0.06, fw + 0.04, 0.02).translate(S.eq[0], fy1 + 0.02, Z), m);
    if (K.hi) for (let i = 0; i < 6; i++) b.add(MT.steel, K.cylZ(0.016, 0.02, 6).translate(xa + 0.2 + (i * (xb - xa - 1.3)) / 5, fy1 - 0.05, zo + 0.002), m);
  }
  function guard(b, m) {
    const z = Z + rz + 0.1, x0 = D.RX[0] - 0.14, x1 = D.RX[D.RX.length - 1] + 0.14, y0 = D.RY + 0.05, y1 = fy0 + 0.03;
    b.add(MT.under, K.box(x1 - x0, y1 - y0, 0.025).translate((x0 + x1) / 2, (y0 + y1) / 2, z), m);
    b.add(MT.under, K.box(x1 - x0, 0.025, rz * 2 + 0.2).translate((x0 + x1) / 2, y1, Z), m);
    for (const x of D.RX.slice(0, -1).map((v, i) => (v + D.RX[i + 1]) / 2)) b.add(MT.under, K.box(0.05, y1 - y0 + 0.04, 0.035).translate(x, (y0 + y1) / 2, z + 0.02), m);
  }
  function rec(b, m) {
    const x0 = xb - 0.9, x1 = xb - 0.08, r = Math.min(0.12, fw * 0.36), idx = S.idF[0] - 0.17;
    b.add(MT.red, K.helix(r, x1 - x0 - 0.06, 7, 0.024).translate(x0 + 0.03, ym, Z), m);
    for (const x of [x0 + 0.02, x1 - 0.02]) b.add(MT.under, K.cylX(r + 0.03, 0.04, 22).translate(x, ym, Z), m);
    b.add(MT.steel, K.cylX(0.03, x1 - x0, 10).translate((x0 + x1) / 2, ym, Z), m);
    b.add(MT.iron, K.rodG([x1, ym, Z], [idx - 0.18, ym, Z], 0.07, 0.07, 18), m);
    b.add(MT.chrome, K.rodG([idx - 0.2, ym, Z], [idx, S.idF[1], Z], 0.04, 0.04, 12), m);
    for (const s of [-1, 1]) b.add(MT.under, K.beam([idx - 0.05, ym, Z + s * 0.08], [S.idF[0] - 0.08, S.idF[1], Z + s * (rz + 0.15)], 0.05, 0.08), m);
    // тос шахах хошуу (татлагын цилиндр)
    b.add(MT.steel, K.cylZ(0.022, 0.05, 8).translate(x1 - 0.2, ym, Z + fw / 2 + 0.02), m); b.add(MT.amber, K.cylZ(0.014, 0.03, 8).translate(x1 - 0.2, ym, Z + fw / 2 + 0.06), m);
  }
  function bogie(b, m, i) {
    const xa2 = D.RX[2 * i], xc = D.RX[2 * i + 1], xm = (xa2 + xc) / 2, y = D.RY;
    for (const s of [-1, 1]) {
      b.add(MT.under, K.plate([[xa2 - 0.11, y - 0.06], [xc + 0.11, y - 0.06], [xc + 0.11, y + 0.07], [xm + 0.13, y + 0.16], [xm - 0.13, y + 0.16], [xa2 - 0.11, y + 0.07]], 0.04, Z + s * (rz + 0.135)), m);
    }
    b.add(MT.under, K.cylZ(0.075, 2 * (rz + 0.18), 18).translate(xm, y + 0.1, Z), m);
    b.add(MT.under, K.rbox(0.2, fy0 - y - 0.1, 0.16, 0.02).translate(xm, (fy0 + y + 0.1) / 2, Z), m);
    b.add(MT.bright, K.cylZ(0.04, 2 * (rz + 0.2), 10).translate(xm, y + 0.1, Z), m);
  }
  function side(b, m) {
    idl(b, m, S.idF); if (S.idR) idl(b, m, S.idR);
    for (const x of D.RX) roll(b, m, x); for (const C of D.CA) carr(b, m, C);
    frame(b, m); guard(b, m); rec(b, m); if (S.bog) for (let i = 0; i < D.RX.length / 2; i++) bogie(b, m, i);
  }
  const F = {
    trk: () => c.trackObjs(Z), spr: (b) => spr(b, null), idf: (b) => idl(b, null, S.idF), rfr: (b) => frame(b, null), gua: (b) => guard(b, null), rec: (b) => rec(b, null),
    eqb: (b) => {
      b.add(MT.under, K.rbox(0.26, 0.18, S.G + 0.32, 0.03).translate(S.eq[0], S.eq[1], 0));
      b.add(MT.under, K.cylX(0.13, 0.32, 24).translate(S.eq[0], S.eq[1], 0)); b.add(MT.bright, K.cylX(0.055, 0.38, 14).translate(S.eq[0], S.eq[1], 0));
      for (const s of [-1, 1]) { b.add(MT.under, K.rbox(0.3, 0.06, 0.26, 0.02).translate(S.eq[0], S.eq[1] - 0.11, s * Z)); b.add(MT.steel, K.cylZ(0.05, 0.3, 12).translate(S.eq[0], S.eq[1] - 0.04, s * Z)); }
    },
    psh: (b) => { b.add(MT.steel, K.cylZ(0.085, S.G + 0.44, 20).translate(S.ps[0], S.ps[1], 0)); for (const s of [-1, 1]) b.add(MT.under, K.cylZ(0.13, 0.05, 20).translate(S.ps[0], S.ps[1], s * (Z + S.rf[4] / 2
      + 0.06))); },
    ucL: (b) => side(b, c.MIR), sprL: (b) => spr(b, c.MIR),
    trkL: () => c.trackObjs(-Z),
  };
  if (S.idR) F.idr = (b) => idl(b, null, S.idR);
  D.RX.forEach((x, i) => { F["ro" + (i + 1)] = (b) => roll(b, null, x); });
  D.CA.forEach((C, i) => { F["ca" + (i + 1)] = (b) => carr(b, null, C); });
  if (S.bog) for (let i = 0; i < D.RX.length / 2; i++) F["bg" + (i + 1)] = (b) => bogie(b, null, i);
  return F;
}

/* ======================= үндсэн рам, их бие, далавч ======================= */
function fillFrame(c) {
  const { K, MT, S, D } = c;
  const [cx0, cx1] = S.cx, [cy0, cy1] = S.cy, cz = S.cz, t = 0.035;
  const [rx0, rx1, ry0, ry1, rzc, rw] = S.rail, [gx0, gx1, gtop, gh] = S.guard;
  function caseInto(b) {
    for (const s of [-1, 1]) b.add(MT.shell, K.box(cx1 - cx0, cy1 - cy0, t).translate((cx0 + cx1) / 2, (cy0 + cy1) / 2, s * (cz - t / 2)));
    b.add(MT.shell, K.box(cx1 - cx0, t, 2 * cz).translate((cx0 + cx1) / 2, cy1 - t / 2, 0));
    b.add(MT.shell, K.box(t, cy1 - cy0, 2 * cz).translate(cx0 + t / 2, (cy0 + cy1) / 2, 0));
    b.add(MT.under, K.box(cx1 - cx0, 0.05, 2 * cz).translate((cx0 + cx1) / 2, cy0 + 0.025, 0));
    b.add(MT.under, K.box(t, cy1 - cy0, 2 * cz).translate(cx1 - t / 2, (cy0 + cy1) / 2, 0));
    for (const s of [-1, 1]) { b.add(MT.under, K.box(cx1 - cx0 + 0.04, 0.05, 0.05).translate((cx0 + cx1) / 2, cy1 - 0.03, s * (cz + 0.02))); b.add(MT.under, K.box(cx1 - cx0 + 0.04, 0.05, 0.05).translate((cx0
      + cx1) / 2, cy0 + 0.04, s * (cz + 0.02))); }
  }
  function railsInto(b) {
    for (const s of [-1, 1]) b.add(MT.under, K.rbox(rx1 - rx0, ry1 - ry0, rw, 0.02).translate((rx0 + rx1) / 2, (ry0 + ry1) / 2, s * rzc));
    for (const x of [rx1 - 0.12, (rx0 + rx1) / 2, rx0 + 0.25]) b.add(MT.under, K.box(0.16, 0.16, 2 * rzc).translate(x, ry0 + 0.1, 0));
    b.add(MT.under, K.box(rx1 - rx0 - 0.2, 0.03, 2 * rzc + rw).translate((rx0 + rx1) / 2 + 0.05, ry0 - 0.02, 0));
    if (K.hi) for (let i = 0; i < 6; i++) b.add(MT.black, K.box(0.18, 0.005, 0.3).translate(rx0 + 0.4 + i * ((rx1 - rx0 - 0.8) / 5), ry0 - 0.037, 0));
    // радиаторын хамгаалах хүрээ, өргөх цилиндрийн чих
    for (const s of [-1, 1]) {
      b.add(MT.paint, K.rbox(gx1 - gx0, gtop - ry0, 0.12, 0.02).translate((gx0 + gx1) / 2, (gtop + ry0) / 2, s * (gh - 0.06)));
      b.add(MT.paint, K.plate([[gx0 - 0.1, S.liftB[1] - 0.18], [gx1, S.liftB[1] - 0.2], [gx1, S.liftB[1] + 0.12], [gx0 + 0.02, S.liftB[1] + 0.12]], 0.05, s * (S.liftB[2] + 0.1)));
      b.add(MT.paint, K.plate([[gx0 - 0.1, S.liftB[1] - 0.18], [gx1, S.liftB[1] - 0.2], [gx1, S.liftB[1] + 0.12], [gx0 + 0.02, S.liftB[1] + 0.12]], 0.05, s * (S.liftB[2] - 0.1)));
    }
    b.add(MT.paint, K.rbox(gx1 - gx0 + 0.04, 0.14, 2 * gh, 0.02).translate((gx0 + gx1) / 2, gtop - 0.07, 0));
    b.add(MT.paint, K.box(gx1 - gx0, 0.18, 2 * gh).translate((gx0 + gx1) / 2, ry0 + 0.05, 0));
    // түлхэх цацрагийн тулгуур (трунион)
    const [tx, ty, tz] = S.trun;
    for (const s of [-1, 1]) {
      b.add(MT.under, K.beam([tx, ty, s * (D.Z + S.rf[4] / 2 - 0.02)], [tx, ty, s * (tz - 0.08)], 0.2, 0.22, [1, 0, 0]));
      b.add(MT.under, K.sphere(0.13, 18, 12).translate(tx, ty, s * tz)); b.add(MT.under, K.cylZ(0.16, 0.06, 20).translate(tx, ty, s * (tz - 0.1)));
    }
    // хөдөлгүүрийн тасалгааны арын хана
    b.add(MT.under, K.box(0.03, S.hood[2] - ry1 - 0.05, 2 * S.hood[3] - 0.04).translate(S.hood[0] + 0.015, (S.hood[2] + ry1) / 2 - 0.02, 0));
  }
  function ripMountInto(b) {
    const R = S.rip;
    const yt = Math.min(R.top + 0.2, S.ftk[2] - 0.03);
    for (const s of [-1, 1]) for (const z of [R.zm - 0.12, R.zm + 0.12]) {
      b.add(MT.under, K.plate([[cx0 + 0.02, R.lo - 0.16], [R.m - 0.2, R.lo - 0.12], [R.m - 0.22, Math.min(R.top + 0.12, yt)], [cx0 + 0.02, yt]], 0.05, s * z));
    }
    for (const s of [-1, 1]) for (const y of [R.top, R.lo]) b.add(MT.steel, K.cylZ(0.05, 0.36, 12).translate(R.m - 0.12, y, s * R.zm));
  }
  function deckInto(b) {
    const [fx0, fx1, fz0, fz1] = S.fdr, y = S.fdrY, [kx0, kx1, , kh] = S.cab;
    for (const s of [-1, 1]) {
      b.add(MT.paint, K.box(fx1 - fx0, 0.035, fz1 - fz0).translate((fx0 + fx1) / 2, y + 0.0175, (s * (fz0 + fz1)) / 2));
      b.add(MT.paint, K.box(fx1 - fx0, 0.14, 0.03).translate((fx0 + fx1) / 2, y - 0.06, s * fz1));
      b.add(MT.paint, K.box(0.03, 0.14, fz1 - fz0).translate(fx0, y - 0.06, (s * (fz0 + fz1)) / 2));
      if (K.hi) for (let i = 0; i < 7; i++) b.add(MT.grate, K.box(0.24, 0.006, fz1 - fz0 - 0.12).translate(fx0 + 0.25 + (i * (fx1 - fx0 - 0.5)) / 6, y + 0.038, (s * (fz0 + fz1)) / 2));
      // далавчны урд налуу хаалт
      b.add(MT.paint, K.plate([[fx1, y + 0.035], [fx1 + 0.45, y - 0.32], [fx1 + 0.45, y - 0.36], [fx1, y - 0.02]], fz1 - fz0, (s * (fz0 + fz1)) / 2, 0));
    }
    b.add(MT.paint, K.box(kx1 - kx0 + 0.24, 0.04, 2 * kh + 0.12).translate((kx0 + kx1) / 2, S.plat + 0.02, 0));
    if (S.plat > S.fdrY + 0.05) { // кабины суурь (тавцан) — гидростатик насос, хоолой доор нь
      const hh = S.plat - S.fdrY;
      for (const s of [-1, 1]) b.add(MT.shell, K.box(kx1 - kx0 + 0.2, hh, 0.03).translate((kx0 + kx1) / 2, S.fdrY + hh / 2, s * (kh + 0.04)));
      b.add(MT.shell, K.box(0.03, hh, 2 * kh + 0.1).translate(kx1 + 0.1, S.fdrY + hh / 2, 0));
      b.add(MT.shell, K.box(0.03, hh, 2 * kh + 0.1).translate(kx0 - 0.1, S.fdrY + hh / 2, 0));
    }
    // хөдөлгүүрийн хажуугийн доод хавтан, тавцангийн тулгуур
    for (const s of [-1, 1]) b.add(MT.under, K.box(S.hood[1] - S.hood[0], 0.18, 0.03).translate((S.hood[0] + S.hood[1]) / 2, ry1 + 0.04, s * (S.hood[3] - 0.01)));
    // аккумуляторын хайрцгийн ёроол
    const B = S.bbx; b.add(MT.paint, K.box(B[1] - B[0], 0.03, B[3] - B[2]).translate((B[0] + B[1]) / 2, S.fdrY + 0.05, (B[2] + B[3]) / 2));
  }
  return { frame: (b) => { caseInto(b); railsInto(b); ripMountInto(b); deckInto(b); } };
}

/* ======================= хөдөлгүүр, хөргөлт (B) ======================= */
function fillEng(c) {
  const { K, MT, S, H } = c;
  const [x0, x1, yb, w] = S.en, Ln = x1 - x0, xc = (x0 + x1) / 2, fwY = S.tc ? S.tc[2] : yb + 0.32;
  const [hx0, hx1, htop, hh] = S.hood, [rx, ry0, ry1, rh] = S.rad, [fxx, fy, fr] = S.fan, ry1r = S.rail[3];
  const ftk = S.ftk, v12 = S.eng === "v12";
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
  function ftkF(b) {
    const [a0, a1, b0, b1, half] = ftk, xm = (a0 + a1) / 2;
    b.add(MT.paint, K.rbox(a1 - a0, b1 - b0, 2 * half, 0.05).translate(xm, (b0 + b1) / 2, 0));
    b.add(MT.paint, K.cyl(0.08, 0.08, 0.1, 18).translate(xm, b1 + 0.04, half * 0.55)); b.add(MT.black, K.cyl(0.095, 0.095, 0.04, 18).translate(xm, b1 + 0.1, half * 0.55));
    b.add(MT.black, K.box(0.012, (b1 - b0) * 0.6, 0.05).translate(a0 - 0.006, (b0 + b1) / 2, -half * 0.6)); b.add(MT.glass, K.box(0.014, (b1 - b0) * 0.55, 0.03).translate(a0 - 0.01, (b0 + b1) / 2, -half * 0.6));
    for (const z of [-half * 0.4, half * 0.15]) b.add(MT.under, K.box(a1 - a0 + 0.03, b1 - b0 + 0.03, 0.05).translate(xm, (b0 + b1) / 2, z));
    b.add(MT.steel, K.cyl(0.02, 0.02, 0.06, 8).translate(xm, b0 - 0.03, 0.2));
  }
  function ffl(b) {
    const p = [xc - 0.35, yb + 0.3, -w - 0.16];
    for (const dx of [0, 0.17]) { b.add(MT.lamp, K.cyl(0.06, 0.06, 0.22, 16).translate(p[0] + dx, p[1], p[2])); b.add(MT.eng, K.rbox(0.13, 0.05, 0.13, 0.01).translate(p[0] + dx, p[1] + 0.13, p[2])); }
    b.add(MT.glass, K.cyl(0.055, 0.05, 0.08, 14).translate(p[0], p[1] - 0.15, p[2]));
    c.H.hose(b, [[ftk[1], ftk[2] + 0.06, -0.5], [ftk[1] + 0.4, S.rail[3] + 0.04, -S.rail[4]], [p[0] - 0.4, S.rail[3] + 0.05, -S.rail[4]], [p[0], p[1] - 0.2, p[2]]], 0.012, MT.fuel);
    c.H.hose(b, [[p[0] + 0.17, p[1] + 0.15, p[2]], [p[0] + 0.3, p[1] + 0.25, p[2] + 0.06], [xc + 0.1, yb + 0.45, -w - 0.02]], 0.011, MT.fuel);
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
  return { eng, tur, acl, pre, muf, stk, rad, fan, fsh, grl, hood, door_l: (b) => door(b, -1), door_r: (b) => door(b, 1), ftk: ftkF, ffl, eml, chs };
}

/* ======================= дамжуулга (C) ======================= */
function fillDrive(c) {
  const { K, MT, S, D, H } = c, cz = S.cz, [sx, sy, sR] = S.spr, Z = D.Z;
  const F = {};
  // бортын редуктор ба хөвөгч битүүмжлэл (хоёр загварт)
  function fd(b, s) {
    const zi = s * cz, zo = s * (Z - 0.19), zc = (zi + zo) / 2, dz = Math.abs(zo - zi);
    if (S.elev) {
      const yl = S.xs, R = 0.38;
      b.add(MT.under, K.cylZ(R, dz, 36).translate(sx, sy, zc)); b.add(MT.under, K.cylZ(0.26, dz, 28).translate(sx, yl, zc));
      b.add(MT.under, K.box(0.5, sy - yl, dz).translate(sx, (sy + yl) / 2, zc));
      b.add(MT.under, K.cylZ(R + 0.03, 0.04, 36).translate(sx, sy, zo - s * 0.02)); H.bolts(b, sx, sy, zo, R - 0.02, 16, 0.014);
      b.add(MT.under, K.cylZ(0.29, 0.04, 28).translate(sx, yl, zi + s * 0.02));
    } else {
      b.add(MT.under, K.latheZ([[0.2, -dz / 2], [0.5, -dz / 2], [0.52, -dz / 2 + 0.05], [0.52, dz / 2 - 0.04], [0.4, dz / 2], [0.2, dz / 2]], 40).translate(sx, sy, zc));
      if (K.hi) for (let i = 0; i < 8; i++) b.add(MT.under, K.box(0.04, 0.14, dz * 0.8).translate(0, 0.52, 0).rotateZ((i * TAU) / 8).translate(sx, sy, zc));
      H.bolts(b, sx, sy, zo, 0.44, 18, 0.014);
    }
    b.add(MT.steel, K.cylZ(0.03, 0.02, 10).translate(sx + 0.2, sy - 0.18, zo + s * 0.01));
  }
  function fs(b, s) {
    const z = s * (Z - 0.165);
    b.add(MT.bright, K.torus(0.22, 0.024, 8, 40).translate(sx, sy, z)); b.add(MT.rubber, K.torus(0.2, 0.012, 6, 36).translate(sx, sy, z - s * 0.025));
  }
  F.fd1 = (b) => fd(b, 1); F.fd2 = (b) => fd(b, -1); F.fs1 = (b) => fs(b, 1); F.fs2 = (b) => fs(b, -1);
  if (!S.hs) {
    const [t0, t1, ty, tr] = S.tc, [n0, n1, ny0, ny1, nw] = S.trn, ny = (ny0 + ny1) / 2, nr = (ny1 - ny0) / 2, xs = S.xs, sbz = S.sbz;
    F.tc = (b) => { b.add(MT.eng, K.latheX([[0.09, t0], [tr * 0.6, t0], [tr * 0.95, t0 + 0.08], [tr, t0 + 0.14], [tr, t1 - 0.04], [tr + 0.03, t1], [0.12, t1]], 36).translate(0, ty, 0));
      b.add(MT.steel, K.cylX(0.07, 0.08, 14).translate(t0 - 0.04, ty, 0));
      if (K.hi) for (let i = 0; i < 12; i++) { const a = (i * TAU) / 12; b.add(MT.steel, K.cylX(0.014, 0.02, 6).translate(t1 + 0.01, ty + (tr - 0.012) * Math.cos(a), (tr - 0.012) * Math.sin(a))); } };
    F.tpm = (b) => { b.add(MT.eng, K.cylX(0.075, 0.2, 16).translate((t0 + t1) / 2, ty - tr + 0.02, 0.22)); b.add(MT.eng, K.rbox(0.12, 0.12, 0.14, 0.02).translate((t0 + t1) / 2 + 0.12, ty - tr + 0.04, 0.22));
      H.hose(b, [[(t0 + t1) / 2 - 0.1, ty - tr + 0.02, 0.22], [t0 - 0.2, ty - tr - 0.05, 0.3], [n1 + 0.2, ny0 + 0.05, 0.32], [n1, ny0 + 0.08, 0.3]], 0.018, MT.hyd); };
    F.dsh = (b) => { const a = [t0 - 0.08, ty, 0], m = [t0 - 0.45, ny1 - 0.08, 0], e = [n1 + 0.04, ny1 - 0.08, 0];
      b.add(MT.iron, K.rodG(a, m, 0.05, 0.05, 14)); b.add(MT.iron, K.rodG(m, e, 0.055, 0.055, 14));
      for (const p of [a, m, e]) { b.add(MT.steel, K.sphere(0.07, 12, 10).translate(p[0], p[1], p[2])); b.add(MT.steel, K.cylZ(0.022, 0.16, 8).translate(p[0], p[1], p[2])); } };
    F.trn = (b) => { b.add(MT.eng, K.latheX([[0.1, n0], [nr * 0.9, n0], [nr, n0 + 0.05], [nr, n1 - 0.06], [nr * 0.85, n1], [0.1, n1]], 36).translate(0, ny, 0));
      for (let i = 0; i < 3; i++) b.add(MT.iron, K.cylX(nr + 0.015, 0.03, 36).translate(n0 + 0.1 + i * ((n1 - n0 - 0.2) / 2), ny, 0));
      b.add(MT.eng, K.rbox(0.06, nr * 2.2, nw * 2, 0.02).translate(n0 - 0.02, ny, 0));
      b.add(MT.bright, K.rodG([n1, ny + 0.05, 0.12], [sx - 0.18, xs, 0.12], 0.05, 0.08, 14)); };
    F.tcv = (b) => { b.add(MT.alu, K.rbox(0.34, 0.1, 0.32, 0.02).translate((n0 + n1) / 2, ny1 + 0.05, 0.02));
      for (let i = 0; i < 4; i++) b.add(MT.black, K.cyl(0.03, 0.03, 0.1, 10).translate(n0 + 0.1 + i * 0.1, ny1 + 0.15, 0.1)); };
    F.tfl = (b) => { const p = [-0.62, S.cy[0] + 0.35, cz + 0.1]; b.add(MT.lamp, K.cyl(0.08, 0.08, 0.28, 18).translate(p[0], p[1], p[2])); b.add(MT.under, K.rbox(0.16, 0.06, 0.16, 0.01).translate(p[0], p[1] + 0.17,
      p[2]));
      b.add(MT.under, K.box(0.04, 0.2, 0.06).translate(p[0], p[1] + 0.05, p[2] - 0.08)); };
    F.toc = (b) => { const [rx, ry0] = S.rad, p = [rx + 0.17, ry0 + 0.12, -0.3]; b.add(MT.rad, K.box(0.06, 0.22, 0.52).translate(p[0], p[1], p[2])); b.add(MT.under, K.box(0.07, 0.24, 0.04).translate(p[0], p[1],
      p[2] - 0.27));
      H.hose(b, [[p[0], p[1] - 0.1, p[2] - 0.2], [p[0] - 0.3, S.rail[2] - 0.02, -S.rail[4] + 0.12], [S.cx[1] + 0.1, S.rail[2] - 0.02, -S.rail[4] + 0.12], [n1, ny0 + 0.06, -0.25]], 0.02, MT.hyd); };
    F.bev = (b) => { b.add(MT.bright, K.ext(K.shape(K.gearPts(K.hi ? 36 : 24, 0.27, 0.3), [K.circ(0, 0, 0.1, 16)]), 0.05, 0.003).translate(sx, xs, 0.12));
      b.add(MT.steel, K.cylZ(0.055, 2 * sbz - 0.15, 14).translate(sx, xs, 0)); for (const s of [-1, 1]) b.add(MT.iron, K.cylZ(0.12, 0.07, 20).translate(sx, xs, s * 0.22));
      b.add(MT.bright, K.cyl(0.05, 0.09, 0.12, 16).rotateZ(Math.PI / 2).translate(sx - 0.24, xs, 0.12)); };
    const sb = (b, s) => { b.add(MT.iron, K.cylZ(0.26, 0.18, 32).translate(sx, xs, s * sbz)); b.add(MT.under, K.torus(0.275, 0.02, 6, 32, Math.PI * 1.6).rotateZ(0.8).translate(sx, xs, s * sbz));
      b.add(MT.under, K.rbox(0.16, 0.14, 0.14, 0.02).translate(sx, xs + 0.34, s * sbz)); b.add(MT.steel, K.cylZ(0.06, 0.24, 12).translate(sx, xs, s * sbz)); };
    F.sb1 = (b) => sb(b, 1); F.sb2 = (b) => sb(b, -1);
  } else {
    const [p0, p1, py] = S.pto, pm = (p0 + p1) / 2;
    F.pto = (b) => { b.add(MT.eng, K.rbox(p1 - p0, 0.55, 0.9, 0.03).translate(pm, py, 0)); b.add(MT.eng, K.latheX([[0.1, p1], [0.46, p1], [0.46, p1 + 0.12], [0.1, p1 + 0.17]], 32).translate(0, py, 0));
      for (const [y, z] of [[py - 0.05, 0.27], [py - 0.05, -0.27], [py + 0.28, 0], [py + 0.28, -0.3]]) b.add(MT.iron, K.cylX(0.1, 0.03, 18).translate(p0 - 0.01, y, z));
      b.add(MT.black, K.cyl(0.02, 0.02, 0.2, 8).translate(pm, py + 0.36, 0.3)); };
    const hp = (b, s) => { const z = s * 0.27, y = py - 0.05; b.add(MT.eng, K.cylX(0.14, 0.42, 22).translate(p0 - 0.22, y, z)); b.add(MT.eng, K.rbox(0.12, 0.3, 0.3, 0.02).translate(p0 - 0.48, y, z));
      b.add(MT.black, K.rbox(0.12, 0.08, 0.12, 0.01).translate(p0 - 0.3, y + 0.18, z)); for (const dz of [-0.06, 0.06]) b.add(MT.steel, K.cyl(0.035, 0.035, 0.08, 10).translate(p0 - 0.33, y - 0.17, z + dz)); };
    F.hp1 = (b) => hp(b, 1); F.hp2 = (b) => hp(b, -1);
    F.chp = (b) => { b.add(MT.eng, K.cylX(0.09, 0.26, 16).translate(p0 - 0.14, py + 0.28, 0)); b.add(MT.eng, K.rbox(0.08, 0.16, 0.16, 0.02).translate(p0 - 0.3, py + 0.28, 0)); };
    const mz = (s) => s * (cz - 0.25);
    const hl = (b, s) => { for (const dz of [-0.05, 0.05]) H.hose(b, [[p0 - 0.33, py - 0.22, s * 0.27 + dz], [p0 - 0.6, py - 0.35, s * 0.32 + dz], [sx + 0.7, S.cy[0] + 0.3, s * 0.5 + dz], [sx + 0.22, sy + 0.1, mz(s)
      + dz]], 0.028, MT.hyd); };
    F.hl1 = (b) => hl(b, 1); F.hl2 = (b) => hl(b, -1);
    const hm = (b, s) => { const z = mz(s); b.add(MT.eng, K.cylZ(0.15, 0.36, 22).translate(sx, sy, z)); b.add(MT.eng, K.rbox(0.24, 0.16, 0.2, 0.02).translate(sx + 0.18, sy + 0.08, z));
      b.add(MT.iron, K.cylZ(0.17, 0.04, 22).translate(sx, sy, z + s * 0.18)); H.bolts(b, sx, sy, z + s * 0.2, 0.13, 8, 0.012); };
    F.hm1 = (b) => hm(b, 1); F.hm2 = (b) => hm(b, -1);
    F.pbk = (b) => { for (const s of [-1, 1]) { const z = s * (cz - 0.48); b.add(MT.iron, K.cylZ(0.17, 0.12, 24).translate(sx, sy, z)); b.add(MT.under, K.cylZ(0.12, 0.05, 20).translate(sx, sy, z - s * 0.08));
      b.add(MT.steel, K.cyl(0.02, 0.02, 0.12, 8).translate(sx, sy + 0.2, z)); } };
    F.hfl = (b) => { const p = [-1.7, S.cy[1] - 0.35, cz + 0.1]; b.add(MT.lamp, K.cyl(0.09, 0.09, 0.32, 18).translate(p[0], p[1], p[2])); b.add(MT.under, K.rbox(0.18, 0.07, 0.18, 0.01).translate(p[0], p[1] + 0.2, p[2]));
      b.add(MT.steel, K.cyl(0.02, 0.02, 0.05, 8).translate(p[0] + 0.06, p[1] + 0.26, p[2])); };
    F.hoc = (b) => { const [rx, ry0] = S.rad, p = [rx + 0.17, ry0 + 0.15, -0.36]; b.add(MT.rad, K.box(0.07, 0.28, 0.66).translate(p[0], p[1], p[2])); b.add(MT.under, K.box(0.08, 0.3, 0.04).translate(p[0], p[1],
      p[2] - 0.34));
      H.hose(b, [[p[0], p[1] - 0.12, p[2] - 0.25], [p[0] - 0.4, S.rail[2] - 0.02, -S.rail[4] + 0.14], [p0 + 0.1, S.rail[2] - 0.02, -S.rail[4] + 0.14], [p0 - 0.1, py - 0.25, -0.4]], 0.024, MT.hyd); };
    F.dcu = (b) => { const p = [S.cab[1] + 0.13, (S.fdrY + S.plat) / 2 + 0.02, -0.45]; b.add(MT.alu, K.rbox(0.06, 0.24, 0.34, 0.01).translate(p[0], p[1], p[2]));
      for (const dz of [-0.08, 0.08]) b.add(MT.black, K.box(0.04, 0.06, 0.1).translate(p[0] + 0.04, p[1] - 0.06, p[2] + dz)); if (K.hi) for (let i = 0; i < 6; i++) b.add(MT.alu, K.box(0.02, 0.2, 0.01).translate(p[0]
        + 0.035, p[1] + 0.02, p[2] - 0.15 + i * 0.06)); };
  }
  return F;
}

/* ======================= хутга, сэтэрчийн холбох цэгүүд ======================= */
function blade(S) {
  const B = S.bl, Wc = B.W - 2 * B.wing * Math.cos(B.wa), bx = B.x, by = B.y, H = B.H;
  const PF = [[0, 0], [-0.05, 0.2 * H], [-0.12, 0.42 * H], [-0.15, 0.6 * H], [-0.12, 0.78 * H], [-0.04, 0.91 * H], [0.08, H]];
  const R = S.rip, k = R.n > 1 ? 1 : 1.35;
  return {
    Wc, bx, by, H, PF, k,
    arm: (s) => [bx - 0.42, by + 0.28, s * (Wc / 2 - 0.12)], lift: (s) => [bx - 0.4, by + 0.72 * H, s * S.liftB[2]], tilt: (s) => [bx - 0.4, by + 0.86 * H, s * (Wc / 2 - 0.3)],
    // сэтэрч: хүрээний хуруу (машин тал), цацрагийн хуруу
    mt: [R.m - 0.12, R.top], ml: [R.m - 0.12, R.lo], bt: [R.x + 0.2, R.top - 0.1], bl: [R.x + 0.2, R.lo - 0.02], shz: (i) => (i - (R.n - 1) / 2) * R.sp,
  };
}

/* ======================= гидравлик (D) ======================= */
function fillHyd(c) {
  const { K, MT, S, H, BL } = c, R = S.rip;
  const [hx0, hx1, hz0, hz1, hhgt] = S.htk, hy = S.fdrY + 0.035, hxm = (hx0 + hx1) / 2, hzm = (hz0 + hz1) / 2;
  const [mx0, mx1, my, mz] = S.mcv, ip = S.ipm, [rx, ry0] = S.rad;
  const F = {
    htk: (b) => { b.add(MT.paint, K.rbox(hx1 - hx0, hhgt, hz1 - hz0, 0.04).translate(hxm, hy + hhgt / 2, hzm));
      b.add(MT.black, K.box(0.1, 0.16, 0.012).translate(hxm - 0.12, hy + hhgt * 0.45, hz1 + 0.004)); b.add(MT.glass, K.box(0.07, 0.12, 0.014).translate(hxm - 0.12, hy + hhgt * 0.45, hz1 + 0.008));
      b.add(MT.black, K.cyl(0.04, 0.05, 0.08, 12).translate(hx0 + 0.12, hy + hhgt + 0.04, hzm)); b.add(MT.steel, K.cyl(0.02, 0.02, 0.04, 8).translate(hxm, hy - 0.01, hzm + 0.12)); },
    hft: (b) => { b.add(MT.lamp, K.cyl(0.075, 0.075, 0.24, 18).translate(hxm + 0.1, hy + hhgt + 0.12, hzm)); b.add(MT.black, K.cyl(0.085, 0.085, 0.05, 18).translate(hxm + 0.1, hy + hhgt + 0.26, hzm)); },
    ipm: (b) => { b.add(MT.eng, K.cylX(0.11, 0.32, 20).translate(ip[0], ip[1], ip[2])); b.add(MT.eng, K.rbox(0.1, 0.2, 0.2, 0.02).translate(ip[0] - 0.2, ip[1], ip[2]));
      for (const dy of [-0.13, 0.13]) b.add(MT.steel, K.cyl(0.035, 0.035, 0.06, 10).translate(ip[0] + 0.02, ip[1] + dy, ip[2])); },
    mcv: (b) => { const n = 4, dx = (mx1 - mx0) / n; for (let i = 0; i < n; i++) { const x = mx0 + dx * (i + 0.5); b.add(MT.eng, K.rbox(dx * 0.92, 0.24, 0.36, 0.01).translate(x, my, mz));
      b.add(MT.steel, K.cylZ(0.022, 0.08, 10).translate(x, my + 0.03, mz + 0.22)); b.add(MT.black, K.rbox(0.05, 0.06, 0.05, 0.01).translate(x, my + 0.03, mz + 0.27));
      for (const dz of [-0.08, 0.08]) b.add(MT.steel, K.cyl(0.025, 0.025, 0.05, 8).translate(x, my + 0.14, mz + dz)); }
      b.add(MT.eng, K.rbox(0.08, 0.28, 0.4, 0.01).translate(mx0 - 0.03, my, mz)); b.add(MT.eng, K.rbox(0.08, 0.28, 0.4, 0.01).translate(mx1 + 0.03, my, mz)); },
    plv: (b) => { const x = mx0 - 0.2; b.add(MT.alu, K.rbox(0.18, 0.14, 0.16, 0.01).translate(x, my, mz)); for (let i = 0; i < 3; i++) b.add(MT.black, K.cyl(0.022, 0.022, 0.07, 8).translate(x - 0.06 + i * 0.06, my
      + 0.1, mz)); },
    acc: (b) => { const x = mx0 - 0.42; b.add(MT.red, K.cyl(0.07, 0.07, 0.22, 18).translate(x, my + 0.02, mz)); b.add(MT.red, K.sphere(0.07, 16, 8).translate(x, my + 0.13, mz)); b.add(MT.steel, K.cyl(0.02, 0.02,
      0.06, 8).translate(x, my - 0.12, mz)); },
    ioc: (b) => { const p = [rx + 0.17, ry0 + 0.13, 0.32]; b.add(MT.rad, K.box(0.06, 0.24, 0.5).translate(p[0], p[1], p[2])); b.add(MT.under, K.box(0.07, 0.26, 0.04).translate(p[0], p[1], p[2] + 0.26));
      H.hose(b, [[p[0], p[1] - 0.1, p[2] + 0.2], [p[0] - 0.3, S.rail[2] - 0.02, S.rail[4] - 0.12], [hx1 + 0.1, S.rail[2] - 0.02, S.rail[4] - 0.12], [hxm, hy - 0.02, hzm - 0.1]], 0.022, MT.hyd); },
    hhf: (b) => {
      const st = [mx1 + 0.04, my + 0.05, mz], up = S.rail[3] + 0.08;
      for (const s of [1, -1]) { const L2 = S.liftB.slice(); L2[2] *= s; for (const dz of [-0.03, 0.03]) H.hose(b, [st, [mx1 + 0.5, up + 0.1, S.rail[4] * 0.8], [L2[0] - 0.6, up + 0.25, s * 0.35 + dz], [L2[0] - 0.1,
        L2[1] - 0.25, L2[2] * 0.8 + dz], [L2[0] + 0.05, L2[1] - 0.05, L2[2] + dz * 2]], 0.017); }
      for (const s of S.tilt2 ? [1, -1] : [1]) { const T2 = S.tiltB.slice(); T2[2] *= s; for (const dz of [-0.03, 0.03]) H.hose(b, [st, [mx1 + 0.4, up, S.rail[4] * 0.9], [T2[0] - 0.4, T2[1] + 0.05,
        s * (T2[2] * s - 0.25) + dz], [T2[0], T2[1] + 0.04, T2[2] - s * 0.06 + dz]], 0.016); }
    },
    hhr: (b) => { const st = [mx0 - 0.02, my + 0.08, mz];
      for (const s of [1, -1]) { H.hose(b, [st, [S.cx[0] + 0.5, S.cy[1] + 0.1, s * 0.4], [R.m - 0.05, R.top + 0.2, s * R.zl], [R.m - 0.02, R.top + 0.08, s * R.zl]], 0.017);
        H.hose(b, [st, [S.cx[0] + 0.45, S.cy[1] + 0.08, s * 0.5], [R.m - 0.05, R.lo + 0.25, s * R.zp], [R.m - 0.05, R.lo + 0.14, s * R.zp]], 0.016); } },
    hps: (b) => { H.hose(b, [[hxm, hy + 0.04, hz0 + 0.06], [hxm + 0.2, hy - 0.3, hz0 - 0.2], [ip[0] - 0.3, ip[1] - 0.1, ip[2] + 0.1], [ip[0] - 0.24, ip[1], ip[2]]], 0.035);
      H.hose(b, [[ip[0] + 0.02, ip[1] + 0.14, ip[2]], [ip[0] - 0.2, ip[1] + 0.3, ip[2] + 0.1], [mx1 + 0.2, my + 0.2, mz], [mx1 - 0.02, my + 0.13, mz]], 0.022); },
  };
  const lc = (b, s) => H.cylAct(b, [S.liftB[0], S.liftB[1], s * S.liftB[2]], BL.lift(s), 0.085, 0.05, 0.56);
  F.lc1 = (b) => lc(b, 1); F.lc2 = (b) => lc(b, -1);
  const tcy = (b, s) => H.cylAct(b, [S.tiltB[0], S.tiltB[1], s * S.tiltB[2]], BL.tilt(s), 0.08, 0.048, 0.6);
  F.tc1 = (b) => tcy(b, 1); if (S.tilt2) F.tc2 = (b) => tcy(b, -1);
  const rl = (b, s) => H.cylAct(b, [R.m - 0.02, R.top + 0.08, s * R.zl], [BL.bl[0] + 0.06, BL.bl[1] + 0.1, s * R.zl], 0.085, 0.05, 0.55);
  const rp = (b, s) => H.cylAct(b, [R.m - 0.05, R.lo + 0.14, s * R.zp], [BL.bt[0] + 0.04, BL.bt[1] + 0.1, s * R.zp], 0.075, 0.045, 0.55);
  F.rl1 = (b) => rl(b, 1); F.rl2 = (b) => rl(b, -1); F.rp1 = (b) => rp(b, 1); F.rp2 = (b) => rp(b, -1);
  return F;
}

/* ======================= цахилгаан систем (E) ======================= */
function fillElec(c) {
  const { K, MT, S, H } = c;
  const [x0, x1, yb, w] = S.en, xc = (x0 + x1) / 2, [bx0, bx1, bz0, bz1, bh] = S.bbx, by = S.fdrY + 0.05, bzm = (bz0 + bz1) / 2;
  const [kx0, kx1, ktop, kh] = S.cab, ky = S.plat + 0.04, [gx0, , gtop, gh] = S.guard, ft = S.ftk, dsw = [bx1 + 0.03, by + bh * 0.55, bzm];
  const bat = (b, i) => { const zw = (bz1 - bz0) / 2 - 0.03, z = bz0 + 0.02 + zw / 2 + i * (zw + 0.02), x = (bx0 + bx1) / 2, hgt = bh - 0.12;
    b.add(MT.black, K.rbox(bx1 - bx0 - 0.06, hgt, zw, 0.01).translate(x, by + 0.02 + hgt / 2, z));
    b.add(MT.red, K.cyl(0.02, 0.022, 0.04, 10).translate(x + 0.15, by + 0.04 + hgt, z)); b.add(MT.black, K.cyl(0.02, 0.022, 0.04, 10).translate(x - 0.15, by + 0.04 + hgt, z));
    b.add(MT.red, K.rbox(0.07, 0.03, 0.06, 0.008).translate(x + 0.15, by + 0.07 + hgt, z)); };
  const F = {
    bt1: (b) => bat(b, 0), bt2: (b) => bat(b, 1),
    bbx: (b) => { b.add(MT.paint, K.rbox(bx1 - bx0 + 0.04, 0.04, bz1 - bz0 + 0.04, 0.012).translate((bx0 + bx1) / 2, by + bh + 0.02, bzm));
      for (const s of [-1, 1]) b.add(MT.paint, K.box(bx1 - bx0 + 0.02, bh, 0.02).translate((bx0 + bx1) / 2, by + bh / 2, s > 0 ? bz1 + 0.01 : bz0 - 0.01));
      b.add(MT.paint, K.box(0.02, bh, bz1 - bz0).translate(bx0 - 0.01, by + bh / 2, bzm)); b.add(MT.steel, K.box(0.03, 0.05, 0.08).translate(bx1 + 0.02, by + bh - 0.04, bzm + 0.12)); },
    dsw: (b) => { b.add(MT.black, K.rbox(0.03, 0.16, 0.16, 0.01).translate(dsw[0], dsw[1], dsw[2])); b.add(MT.black, K.cylX(0.04, 0.03, 16).translate(dsw[0] + 0.03, dsw[1], dsw[2]));
      b.add(MT.red, K.rbox(0.03, 0.12, 0.03, 0.01).translate(dsw[0] + 0.055, dsw[1], dsw[2])); },
    gnd: (b) => { b.add(MT.copper, K.tube([[x0 + 0.35, yb + 0.05, -w - 0.02], [x0 + 0.37, yb - 0.08, -w - 0.06], [x0 + 0.38, S.rail[3] - 0.02, -S.rail[4] + S.rail[5] / 2 + 0.01]], 0.012, 10, 6));
      for (const p of [[x0 + 0.35, yb + 0.05, -w - 0.02], [x0 + 0.38, S.rail[3] - 0.02, -S.rail[4] + S.rail[5] / 2 + 0.01]]) b.add(MT.steel, K.cylZ(0.022, 0.02, 8).translate(p[0], p[1], p[2])); },
    alt: (b) => { const p = [x1 - 0.14, yb + 0.55, -w - 0.12]; b.add(MT.alu, K.cylX(0.11, 0.2, 22).translate(p[0], p[1], p[2])); b.add(MT.steel, K.cylX(0.07, 0.04, 18).translate(p[0] + 0.13, p[1], p[2]));
      if (K.hi) for (let i = 0; i < 8; i++) b.add(MT.black, K.box(0.12, 0.012, 0.02).translate(0, 0.1, 0).rotateX((i * TAU) / 8).translate(p[0], p[1], p[2])); b.add(MT.red, K.cyl(0.015, 0.015, 0.04,
        8).translate(p[0] - 0.05, p[1] + 0.12, p[2])); },
    stm: (b) => { const p = [x0 + 0.42, yb + 0.12, -w - 0.12]; b.add(MT.black, K.cylX(0.085, 0.32, 18).translate(p[0], p[1], p[2])); b.add(MT.black, K.cylX(0.045, 0.18, 12).translate(p[0] + 0.02, p[1] + 0.12, p[2]));
      b.add(MT.steel, K.cylX(0.05, 0.05, 12).translate(p[0] - 0.18, p[1], p[2])); },
    ecm: (b) => { const p = [xc + 0.15, yb + 0.36, -w - 0.07]; b.add(MT.alu, K.rbox(0.36, 0.26, 0.04, 0.01).translate(p[0], p[1], p[2]));
      for (const dx of [-0.08, 0.08]) b.add(MT.black, K.box(0.1, 0.06, 0.04).translate(p[0] + dx, p[1] - 0.15, p[2] - 0.01)); if (K.hi) for (let i = 0; i < 7; i++) b.add(MT.alu, K.box(0.006, 0.22,
        0.02).translate(p[0] - 0.15 + i * 0.05, p[1], p[2] - 0.03)); },
    mcm: (b) => { const p = [kx0 + 0.12, ky + 0.42, -kh + 0.28]; b.add(MT.alu, K.rbox(0.05, 0.22, 0.32, 0.01).translate(p[0], p[1], p[2])); b.add(MT.black, K.box(0.04, 0.06, 0.1).translate(p[0] + 0.04, p[1] - 0.06,
      p[2])); },
    fus: (b) => { const p = [kx0 + 0.55, ky + 0.42, kh - 0.09]; b.add(MT.black, K.rbox(0.32, 0.22, 0.04, 0.01).translate(p[0], p[1], p[2]));
      const C = [MT.amber, MT.red, MT.lamp, MT.tool]; for (let i = 0; i < 12; i++) b.add(C[i % 4], K.box(0.02, 0.035, 0.012).translate(p[0] - 0.12 + (i % 6) * 0.045, p[1] + 0.04 - Math.floor(i / 6) * 0.07,
        p[2] - 0.026)); },
    hrn: (b) => { const r = 0.013, cb = MT.cabl, bt = [(bx0 + bx1) / 2, by + 0.06, bzm];
      H.hose(b, [bt, [bx1 - 0.05, by - 0.1, bzm], dsw.map((v, i) => (i === 0 ? v - 0.03 : v))], r, cb);
      H.hose(b, [[dsw[0], dsw[1] - 0.05, dsw[2]], [dsw[0] + 0.1, S.rail[3] + 0.3, -S.rail[4] - 0.05], [x0 + 0.42, yb + 0.12, -w - 0.22]], 0.018, cb);
      H.hose(b, [[dsw[0], dsw[1] + 0.05, dsw[2]], [kx1 - 0.2, ky - 0.05, -kh + 0.15], [kx0 + 0.55, ky + 0.2, kh - 0.2], [kx0 + 0.55, ky + 0.3, kh - 0.12]], r, cb);
      H.hose(b, [[kx0 + 0.6, ky + 0.3, kh - 0.12], [kx1 + 0.1, ky - 0.1, -0.3], [xc + 0.15, yb + 0.55, -w - 0.1], [xc + 0.15, yb + 0.22, -w - 0.08]], r, cb);
      H.hose(b, [[xc + 0.2, yb + 0.22, -w - 0.08], [x1 - 0.14, yb + 0.42, -w - 0.12], [x1 - 0.06, yb + 0.85, -0.2]], 0.01, cb);
      H.hose(b, [[xc, yb + 0.55, -w - 0.1], [S.hood[1] - 0.3, S.rail[3] + 0.2, -S.hood[3] + 0.06], [gx0 + 0.05, gtop - 0.2, -gh + 0.15], [gx0 + 0.1, gtop + 0.05, -gh + 0.15]], r, cb);
      H.hose(b, [[gx0 + 0.1, gtop + 0.05, -gh + 0.15], [gx0 + 0.05, gtop + 0.02, 0], [gx0 + 0.1, gtop + 0.05, gh - 0.15]], 0.01, cb);
      H.hose(b, [[kx0 + 0.5, ky + 0.3, kh - 0.12], [kx0 + 0.05, ky + 0.2, kh - 0.2], [ft[1] + 0.05, ft[3] - 0.2, ft[4] - 0.3], [ft[0] + 0.05, ft[3] - 0.1, ft[4] - 0.15]], r, cb);
      H.hose(b, [[kx0 + 0.1, ky + 0.3, kh - 0.15], [kx0 + 0.05, ktop - 0.12, kh - 0.1], [kx1 - 0.1, ktop - 0.1, kh - 0.12]], 0.01, cb); },
    lfr: (b) => { for (const s of [-1, 1]) { H.lamp(b, [gx0 + 0.1, gtop + 0.1, s * (gh - 0.15)], 1); H.lamp(b, [kx1 - 0.02, ktop + 0.04, s * (kh - 0.14)], 1, null, 0.9); } },
    lrr: (b) => { for (const s of [-1, 1]) { H.lamp(b, [kx0 + 0.02, ktop + 0.04, s * (kh - 0.14)], -1, null, 0.9); H.lamp(b, [ft[0] - 0.04, ft[3] - 0.1, s * (ft[4] - 0.14)], -1); } },
    bcn: (b) => { const p = [kx0 + 0.38, ktop + 0.02, -kh + 0.3]; b.add(MT.black, K.cyl(0.08, 0.09, 0.05, 18).translate(p[0], p[1] + 0.025, p[2])); b.add(MT.amber, K.cyl(0.065, 0.075, 0.13, 18).translate(p[0], p[1]
      + 0.115, p[2]));
      b.add(MT.amber, K.sphere(0.065, 16, 8).translate(p[0], p[1] + 0.18, p[2])); },
    bal: (b) => { const p = [ft[0] - 0.05, ft[2] + 0.08, 0.1]; b.add(MT.black, K.rbox(0.08, 0.12, 0.16, 0.015).translate(p[0], p[1], p[2])); if (K.hi) for (let i = 0; i < 4; i++) b.add(MT.grate, K.box(0.01, 0.012,
      0.12).translate(p[0] - 0.042, p[1] - 0.04 + i * 0.027, p[2])); },
    cam: (b) => { const p = [ft[0] + 0.06, ft[3] + 0.07, -0.25]; b.add(MT.black, K.rbox(0.1, 0.08, 0.1, 0.015).translate(p[0], p[1], p[2])); b.add(MT.glass, K.cylX(0.025, 0.02, 14).translate(p[0] - 0.055, p[1], p[2]));
      b.add(MT.black, K.box(0.12, 0.012, 0.12).translate(p[0], p[1] + 0.05, p[2])); },
    sen: (b) => { for (const p of [[x0 + 0.12, (S.tc ? S.tc[2] : yb + 0.3) - 0.32, -0.32], [x1 - 0.08, yb + 0.92, -0.08], [(S.htk[0] + S.htk[1]) / 2 - 0.1, S.fdrY + 0.15, S.htk[2] - 0.01], [S.cx[0] + 0.05, S.cy[0]
      + 0.3, 0.32]]) {
      b.add(MT.black, K.cyl(0.022, 0.022, 0.08, 10).translate(p[0], p[1], p[2])); b.add(MT.amber, K.rbox(0.04, 0.03, 0.04, 0.005).translate(p[0], p[1] + 0.05, p[2])); } },
    mon: (b) => { const p = [kx1 - 0.16, ky + 0.92, kh - 0.28]; b.add(MT.black, K.rbox(0.05, 0.2, 0.26, 0.01).rotateZ(-0.25).translate(p[0], p[1], p[2])); b.add(MT.glass, K.box(0.006, 0.15,
      0.2).rotateZ(-0.25).translate(p[0] - 0.03, p[1] + 0.01, p[2]));
      b.add(MT.black, K.cyl(0.015, 0.015, 0.3, 8).translate(p[0] + 0.02, p[1] - 0.2, p[2])); },
  };
  return F;
}

/* ======================= хутга, сэтэрч, бүхээг (F) ======================= */
function fillEquip(c) {
  const { K, MT, S, H, BL } = c, B = S.bl, R = S.rip, { Wc, bx, by, H: BH, PF, k } = BL;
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
      // холбох чих: түлхэх цацраг, өргөх ба хазайлгах цилиндр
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
  const pa = (b, s) => {
    const t = [S.trun[0], S.trun[1], s * S.trun[2]], a = BL.arm(s), tb = [S.tiltB[0], S.tiltB[1], s * S.tiltB[2]];
    b.add(MT.paint, K.beam([t[0] + 0.12, t[1], t[2]], [a[0] + 0.05, a[1], a[2]], 0.2, 0.32, [0, 1, 0], 0.03));
    b.add(MT.paint, K.cylZ(0.17, 0.2, 24).translate(t[0], t[1], t[2] + s * 0.02)); b.add(MT.steel, K.cylZ(0.06, 0.36, 12).translate(a[0], a[1], a[2]));
    const yA = t[1] + ((a[1] - t[1]) * (tb[0] - t[0])) / (a[0] - t[0]);
    b.add(MT.paint, K.plate([[tb[0] - 0.22, yA + 0.12], [tb[0] + 0.22, yA + 0.1], [tb[0] + 0.12, tb[1] + 0.08], [tb[0] - 0.1, tb[1] + 0.08]], 0.05, tb[2]));
    b.add(MT.steel, K.cylZ(0.05, 0.16, 12).translate(tb[0], tb[1], tb[2]));
  };
  const trb = (b) => { const a = [S.tiltB[0], S.tiltB[1], -S.tiltB[2]], e = BL.tilt(-1), m1 = lerp3(a, e, 0.45), m2 = lerp3(a, e, 0.6);
    b.add(MT.paint, K.rodG(a, m1, 0.065, 0.065, 16)); b.add(MT.bright, K.rodG(m1, m2, 0.04, 0.04, 12)); b.add(MT.paint, K.rodG(m2, e, 0.065, 0.065, 16));
    b.add(MT.iron, K.rodG(lerp3(a, e, 0.5), lerp3(a, e, 0.55), 0.075, 0.075, 6)); for (const p of [a, e]) b.add(MT.iron, K.cylZ(0.07, 0.12, 14).translate(p[0], p[1], p[2])); };
  function rbm(b) {
    const W2 = R.bw / 2, yc = (R.lo + R.top) / 2 - 0.05, hh = R.top - R.lo + 0.32;
    b.add(MT.paint, K.rbox(0.34, hh, R.bw, 0.03).translate(R.x, yc, 0));
    for (let i = 0; i < R.n; i++) b.add(MT.under, K.box(0.38, 0.16, 0.18 * k).translate(R.x, yc - hh / 2 + 0.12, BL.shz(i)));
    for (const s of [-1, 1]) {
      b.add(MT.paint, K.beam([BL.mt[0], BL.mt[1], s * R.zm], [BL.bt[0], BL.bt[1], s * R.zm], 0.12, 0.17, [0, 1, 0], 0.02));
      b.add(MT.paint, K.beam([BL.ml[0], BL.ml[1], s * R.zm], [BL.bl[0], BL.bl[1], s * R.zm], 0.12, 0.17, [0, 1, 0], 0.02));
      for (const p of [BL.bt, BL.bl]) b.add(MT.steel, K.cylZ(0.05, 0.22, 12).translate(p[0], p[1], s * R.zm));
      b.add(MT.paint, K.box(0.1, hh * 0.9, 0.05).translate(R.x + 0.2, yc, s * (W2 - 0.03)));
    }
  }
  const sh = (b, i) => {
    const z = BL.shz(i), x = R.x, yt = R.top + 0.32 * k, tt = 0.085 * k;
    const P = [[-0.1 * k, yt], [0.1 * k, yt], [0.1 * k, 0.62], [0.17 * k, 0.4], [0.3 * k, 0.21], [0.24 * k, 0.15], [0.06 * k, 0.32], [-0.06 * k, 0.52], [-0.1 * k, 0.8]].map(([dx, y]) => [x + dx, y]);
    b.add(MT.paint, K.plate(P, tt, z));
    b.add(MT.iron, K.plate([[0.19 * k, 0.37], [0.42 * k, 0.12], [0.36 * k, 0.07], [0.14 * k, 0.24]].map(([dx, y]) => [x + dx, y]), tt * 1.05, z));
    b.add(MT.iron, K.plate([[0.1 * k, 0.62], [0.17 * k, 0.4], [0.2 * k, 0.4], [0.13 * k, 0.64]].map(([dx, y]) => [x + dx, y]), tt * 1.1, z));
    b.add(MT.steel, K.cylZ(0.035, 0.22 * k, 10).translate(x, R.top - 0.05, z));
  };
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
    for (const s of [-1, 1]) { const zc = s * 0.34; b.add(MT.seat, K.rbox(0.52, 0.32, 0.18, 0.03).translate(x0 + 0.85, y0 + 0.3, zc));
      b.add(MT.black, K.cyl(0.018, 0.022, 0.16, 8).translate(x0 + 1.0, y0 + 0.53, zc)); b.add(MT.black, K.sphere(0.04, 12, 8).translate(x0 + 1.0, y0 + 0.63, zc)); }
    b.add(MT.black, K.cyl(0.006, 0.006, 0.5, 6).translate(x0 + 0.2, top + 0.25, kh - 0.2));
  }
  function sea(b) {
    const [x0] = S.cab, y0 = S.plat + 0.04, x = x0 + 0.72;
    b.add(MT.black, K.rbox(0.36, 0.26, 0.36, 0.02).translate(x, y0 + 0.13, 0)); b.add(MT.seat, K.rbox(0.5, 0.12, 0.5, 0.04).translate(x, y0 + 0.32, 0));
    b.add(MT.seat, K.rbox(0.12, 0.62, 0.48, 0.04).rotateZ(-0.16).translate(x - 0.28, y0 + 0.68, 0)); b.add(MT.seat, K.rbox(0.1, 0.18, 0.3, 0.03).translate(x - 0.34, y0 + 1.08, 0));
    b.add(MT.amber, K.box(0.03, 0.05, 0.42).translate(x + 0.02, y0 + 0.42, 0));
  }
  function stp(b) {
    const [fx0, fx1, , fz1] = S.fdr, y = S.fdrY, [, kx1, top, kh] = S.cab, Z = S.G / 2;
    b.add(MT.grate, K.box(0.3, 0.03, 0.26).translate(kx1 - 0.25, S.rf[3] + 0.03, -Z));
    b.add(MT.grate, K.box(0.3, 0.03, 0.24).translate(kx1 - 0.25, (S.rf[3] + y) / 2 + 0.05, -(fz1 + 0.1)));
    for (const dx of [-0.14, 0.14]) b.add(MT.paint, K.box(0.03, y - (S.rf[3] + y) / 2 - 0.02, 0.03).translate(kx1 - 0.25 + dx, (y + (S.rf[3] + y) / 2) / 2 + 0.02, -(fz1 + 0.1)));
    for (const s of [-1, 1]) {
      const zr = s * (fz1 - 0.04), pts = [[fx0 + 0.12, y + 0.45, zr], [(fx0 + fx1) / 2, y + 0.45, zr], [fx1 - 0.15, y + 0.45, zr]];
      b.add(MT.paint, K.tube(pts, 0.018, 12, 6)); for (const p of pts) b.add(MT.paint, K.cyl(0.016, 0.016, 0.45, 6).translate(p[0], y + 0.225, zr));
    }
    b.add(MT.paint, K.tube([[kx1 + 0.04, S.plat + 0.35, -kh - 0.05], [kx1 + 0.06, S.plat + 0.8, -kh - 0.05], [kx1 + 0.04, top - 0.5, -kh - 0.05]], 0.016, 10, 6));
  }
  function mir(b) {
    const [, x1, top, kh] = S.cab;
    for (const s of [-1, 1]) { const a = [x1 - 0.04, top - 0.45, s * kh], e = [x1 + 0.08, top - 0.52, s * (kh + 0.26)];
      b.add(MT.black, K.rodG(a, e, 0.012, 0.012, 8)); b.add(MT.black, K.rbox(0.04, 0.24, 0.16, 0.015).translate(e[0], e[1], e[2])); b.add(MT.chrome, K.box(0.006, 0.2, 0.13).translate(e[0] - 0.022, e[1], e[2])); }
  }
  function fex(b) {
    const p = [S.fdr[0] + 0.28, S.fdrY + 0.04, -(S.cab[3] + 0.2)];
    b.add(MT.red, K.cyl(0.07, 0.07, 0.42, 18).translate(p[0], p[1] + 0.24, p[2])); b.add(MT.red, K.sphere(0.07, 14, 8).translate(p[0], p[1] + 0.45, p[2]));
    b.add(MT.black, K.rbox(0.06, 0.06, 0.08, 0.01).translate(p[0], p[1] + 0.53, p[2])); b.add(MT.black, K.tube([[p[0], p[1] + 0.52, p[2] + 0.03], [p[0] + 0.06, p[1] + 0.4, p[2] + 0.08], [p[0] + 0.05, p[1] + 0.2,
      p[2] + 0.08]], 0.01, 8, 6));
    b.add(MT.steel, K.box(0.03, 0.4, 0.16).translate(p[0] - 0.08, p[1] + 0.25, p[2]));
  }
  const F = { bld, edg, eb1: (b) => eb(b, 1), eb2: (b) => eb(b, -1), pa1: (b) => pa(b, 1), pa2: (b) => pa(b, -1), rbm, cab, sea, stp, mir, fex };
  if (!S.tilt2) F.trb = trb;
  for (let i = 0; i < R.n; i++) F["sh" + (i + 1)] = (b) => sh(b, i);
  return F;
}

/* ======================= эд анги, хэмжилт ======================= */
const num = (k, n, u, nom, ok, fix, tool, o = {}) => Object.assign({ k, n, u, nom, ok, tool, model: true }, fix ? { fix } : {}, o);
const go = (k, n, tool, o = {}) => Object.assign({ k, n, kind: "go", tool, model: true }, o);
const ndt = (k, n, tool, o = {}) => Object.assign({ k, n, kind: "ndt", tool, model: true }, o);
const r1 = (v) => Math.round(v);

function partsA(S) {
  const RO = S.ro.slice(0, 1).flatMap((n) => [...Array(n).keys()].map((i) => "ro" + (i + 1))), CA = S.ca.map((_, i) => "ca" + (i + 1)), BG = S.bog ? ["bg1", "bg2", "bg3", "bg4"] : [];
  const p4 = r1(S.pitch * 4000), gr = S.k === "d8" ? 78 : 92, lh = S.k === "d8" ? 116 : 134, gc = S.k === "d8" ? 550 : 640, sp = S.k === "d8" ? 980 : 1150;
  const ro = (i) => ({ k: RO[i], cls: "ro", n: "Тулгуур бул", ru: "опорный каток", dep: S.bog ? ["bg" + (Math.floor(i / 2) + 1)] : ["rfr"], dir: [0, -0.3, 1.25],
    info: S.bog ? "Хос дугуйт тулгуур бул: машины жинг гинжинд дамжуулна. Тэнцвэржүүлэгч тэргэнд хосоороо суурилж, бартаат газар гинжийг газарт наалдуулна." :
      "Хос ирмэгтэй тулгуур бул: машины жинг гинжний холбоосын рельсэд дамжуулна; явах ангийн рамд хатуу бэхлэгдэж, дотроо тостой битүүмжлэлтэй.",
    repN: "Бул солих", checks: [num("tread", "Булны ободын элэгдэл (диаметрээр)", "мм", 2, [0, 8], [0, 14], "Штангенциркуль, шаблон", { d: 0, fixN: "Наплавка хийх" })] });
  return [
    { k: "frame", fixed: true, n: "Үндсэн рам ба арын их бие", ru: "основная рама и корпус заднего моста",
      info: "Урд рам (хөдөлгүүрийн суурь), радиаторын хүрээ, арын их бие ба трунион: явах анги, хутга, сэтэрч бүгд эндээс хүчээ авна. Нөгөө талын явах ангийг угсарсан хэвээр үзүүлэв.",
      checks: [ndt("crack", "Рам, трунионы суурийн ан цав", "Соронзон нунтгийн НК", { fixN: "Гагнаж засах" }), num("gc", "Газраас өндөр (клиренс)", "мм", gc, [gc - 30, gc + 30], [gc - 70, gc + 50], "Шугам", { d: 0,
        on: "build",
        fixN: "Гинж, булны элэгдлийг шалгах" })] },
    { k: "tens", op: true, n: "Гинжний татлагыг сулруулах (хавхлага ≤ 1 эргэлт)", nb: "Гинжийг татаж, унжилтыг тохируулах",
      info: "Татлагын цилиндрийн хавхлагыг 1 эргэлтээс илүүгүй сулруулж тосыг гаргана; хавхлагын урд зогсохгүй — даралттай тос, шахагдсан пүршний энерги аюултай.", dep: ["trk", "crib"],
      tool: { s: "Түлхүүр, тос цуглуулах сав", b: "Тос (солидол) шахагч" }, fixN: "Тос шахаж тохируулах",
      checks: [num("sag", "Гинжний унжилт (дээд мөчир)", "мм", 45, [30, 60], [0, 100], "Шугам, утас", { d: 0, on: "build" })] },
    { k: "crib", op: true, n: "Машиныг өргөж, модон дэр тавих", nb: "Дэрийг авч, машиныг буулгах",
      info: "Хутга ба сэтэрчээр машиныг өргөж, рамын доор хатуу модон дэр, тулгуур тавина. Зөвхөн домкрат, гидравликт найдаж доор нь орохгүй.", dep: ["trk", "eqb"], tool: "Гидравлик домкрат, модон дэр" },
    { k: "trk", crit: true, n: "Гинж (баруун)", ru: "гусеничная цепь с башмаками",
      info: `Хуруу ба втулкаар холбосон ${S.k === "d8" ? "≈44" : "≈42"} холбоос, нэг шүдтэй дэвсгэр (${Math.round(S.b * 1000)} мм): машины жинг газарт тарааж, зүтгэлийг бий болгоно. Мастер холбоосоор салгана.`,
      dep: ["spr", "idf", ...(S.idR ? ["idr"] : []), "gua", ...CA], dir: [0, -0.02, 2.7], tool: { s: "Гинжний пресс, кран", b: "Гинжний пресс, кран, тросс" },
      fit: "Мастер холбоосын боолтыг загалмай дарааллаар моментоор чангална",
      checks: [num("pitch", "Гинжний алхам (4 холбоосын урт)", "мм", p4, [p4, r1(p4 * 1.015)], [p4, r1(p4 * 1.03)], "Хэмжих тууз", { d: 0, fixN: "Хуруу, втулкийг эргүүлэх", repN: "Гинж солих" }),
        num("grs", "Дэвсгэрийн шүдний (грунтзацеп) өндөр", "мм", gr, [r1(gr * 0.6), null], [r1(gr * 0.35), null], "Гүн хэмжигч", { d: 0, fixN: "Шүд наплавка", repN: "Дэвсгэр солих" }),
        num("lnk", "Холбоосын рельсийн өндөр", "мм", lh, [lh - 6, null], [lh - 12, null], "Штангенциркуль", { d: 0, fixN: "Наплавка хийх", repN: "Холбоос солих" })] },
    { k: "spr", n: S.elev ? "Өргөгдсөн хөтлөх одны сегмент" : "Хөтлөх одны сегмент", ru: "сегменты ведущей звёздочки",
      info: S.elev ? "Бортын редукторын дээд хэсэгт, гинжний гурвалжны оройд суусан од: тулгуур ачаалал, цохилтоос хамгаалагдсан. 5 сегмент боолтоор бэхлэгдэнэ." :
        "Арын хэсэгт бортын редукторт суусан од: втулкийг шүдээрээ татаж гинжийг хөдөлгөнө. Элэгдсэн сегментийг гинжийг бүрэн салгалгүй сольж болно.",
      dep: [], dir: [-0.15, 0.3, 1.45], repN: "Сегмент солих", checks: [num("tw", "Шүдний элэгдэл (шаблон)", "мм", 1, [0, 6], null, "Шаблон", { d: 0 })] },
    { k: "idf", n: "Урд чиглүүлэх дугуй", ru: "передний направляющий каток (ленивец)",
      info: "Гинжийг урд талд чиглүүлж, татлагын механизмтай хамт гинжийг татна. Хөвөгч битүүмжлэлтэй, дотроо тостой; голын ирмэг холбоосын рельсүүдийн хооронд явна.", dep: ["rec"], dir: [0.55, 0.15, 1.5],
      checks: [num("rim", "Ободын элэгдэл (радиусаар)", "мм", 2, [0, 8], [0, 15], "Шаблон", { d: 0, fixN: "Наплавка хийх", repN: "Дугуй солих" }), go("seal", "Тосны гоожилт", "Нүдэн үзлэг", { fix: true,
        fixN: "Битүүмжлэл солих" })] },
    ...(S.idR ? [{ k: "idr", n: "Хойд чиглүүлэх дугуй", ru: "задний направляющий каток", info: "Өргөгдсөн одтой явах ангийн хойд доод дугуй: гинжний гурвалжны хойд оройг үүсгэж, газарт шүргэх уртыг ихэсгэнэ.",
      dep: ["rfr"], dir: [-0.6, 0.12, 1.5], checks: [num("rim", "Ободын элэгдэл (радиусаар)", "мм", 2, [0, 8], [0, 15], "Шаблон", { d: 0, fixN: "Наплавка хийх", repN: "Дугуй солих" })] }] : []),
    { k: "rec", crit: true, n: "Татлагын цилиндр ба буцаах пүрш", ru: "натяжное устройство и возвратная пружина",
      info: "Тосон цилиндр гинжийг татаж, хүчирхэг пүрш цохилтыг шингээнэ. Пүрш урьдчилан шахагдсан — зөвхөн тусгай пресс дээр задална.", dep: ["rfr"], dir: [0.35, 0.3, 1.05],
      tool: { s: "Кран, пүршний пресс", b: "Пүршний пресс" },
      checks: [num("free", "Пүршний чөлөөт урт", "мм", sp, [sp - 20, null], null, "Хэмжих тууз", { d: 0, repN: "Пүрш солих" }), go("leak", "Цилиндрийн гоожилт", "Нүдэн үзлэг", { fix: true, fixN: "Битүүмжлэл солих" })] },
    ...RO.map((_, i) => ro(i)),
    ...CA.map((k, i) => ({ k, cls: "ca", n: "Дэмжих бул", ru: "поддерживающий каток", info: "Гинжний дээд мөчрийг доороос барьж, унжилт ба савлалтыг багасгана; явах ангийн рамын дотор талд консолоор бэхлэгдэнэ.",
      dep: ["rfr"], dir: [0, 0.4, 1.2], repN: "Бул солих", checks: [num("tread", "Ободын элэгдэл", "мм", 1, [0, 6], [0, 10], "Штангенциркуль", { d: 0, fixN: "Наплавка хийх" })] })),
    ...BG.map((k) => ({ k, cls: "bg", n: "Тэнцвэржүүлэгч тэрэг", ru: "балансирная тележка катков",
      info: "Хоёр тулгуур булыг холбосон савлагч тэрэг: бартаат газар булнууд гинжийг газарт жигд дарж, зүтгэлт ба тав тухыг сайжруулна.", dep: ["rfr"], dir: [0, -0.15, 0.9],
      checks: [num("bush", "Тэнхлэгийн втулкийн завсар", "мм", 0.4, [0.2, 1.0], [0.2, 2.0], "Щуп, индикатор", { d: 1, fixN: "Втулк солих", repN: "Тэрэг солих" })] })),
    { k: "gua", n: "Булны хамгаалалт", ru: "защита катков", info: "Булны дээд хэсэг, рамын ёроолыг чулуу, шавраас хамгаалах ган хавтан; гинжийг булнаас мултрахаас сэргийлнэ.", dep: RO, dir: [0, -0.4, 1.7],
      checks: [go("bend", "Муруйлт, бэхэлгээ", "Нүдэн үзлэг, шугам", { fix: true, fixN: "Тэгшлэх" })] },
    { k: "rfr", n: "Явах ангийн рам (баруун)", ru: "рама гусеничной тележки",
      info: "Бул, чиглүүлэх дугуй, татлагын механизм суурилах хайрцаг хэлбэрийн рам: хойд талаараа тэнхлэгийн голд, урд талаараа тэнцүүлэх баарт тулна.", dep: ["psh"], dir: [0, 0.25, 0.75],
      tool: "Кран, тусгай траверс", checks: [ndt("crack", "Гагнаас, ан цав", "Соронзон нунтгийн НК", { fixN: "Гагнаж засах" })] },
    { k: "eqb", n: "Тэнцүүлэх баар", ru: "балансирная балка", info: "Хоёр талын явах ангийн рамыг урд талд холбох хөндлөн баар: төв хуруугаараа савлаж, рамууд бие биенээсээ үл хамааран хөдөлнө.", dep: ["rfr"],
      dir: [0.7, 0.5, 0], checks: [num("pin", "Төв хурууны втулкийн завсар", "мм", 0.5, [0.2, 1.2], [0.2, 2.5], "Щуп", { d: 1, fixN: "Втулк солих", repN: "Баар солих" })] },
    { k: "psh", n: "Тэнхлэгийн гол", ru: "ось качания рамы", info: "Арын их биеийг хөндлөн нэвтэлсэн гол: явах ангийн рамын хойд хэсэг үүн дээр савлана. Дотроо тостой, битүүмжлэлтэй.", dep: [], dir: [0, -0.3, 2.05],
      checks: [num("wear", "Голын холхивчийн хэсгийн элэгдэл (диаметрээр)", "мм", 0.1, [0, 0.5], [0, 1.0], "Микрометр", { d: 2, fixN: "Втулк солих", repN: "Гол солих" })] },
  ];
}
function partsB(S) {
  const v12 = S.eng === "v12";
  return [
    { k: "bay", fixed: true, n: "Хөдөлгүүрийн тасалгаа, урд рам", ru: "моторный отсек, передняя рама",
      info: "Хөдөлгүүр, хөргөлтийн систем суух урд рам ба радиаторын хамгаалах хүрээ. Ажилбар бүрийн өмнө хутга, сэтэрчийг газарт буулгаж, хөдөлгүүрийг хөргөнө.",
      checks: [ndt("crack", "Урд рам, радиаторын хүрээний ан цав", "Нүдэн үзлэг, НК", { fixN: "Гагнаж засах" }), go("run", "Хөдөлгүүрийг асааж шалгах (даралт, температур, гоожилт)", "Хяналтын самбар",
        { fix: true, on: "build", fixN: "Тохируулах" })] },
    { k: "loto_b", op: true, n: "Хөдөлгүүрийг унтрааж, гол таслуурыг таслах (LOTO)", nb: "Цоож, шошгыг авч, тэжээл өгөх",
      info: "Хутга, сэтэрчийг газарт буулгаж, зогсоолын тоормос тавина; гол таслуурыг таслан цоожилж, «Ажил явагдаж байна» шошго өлгөнө. Хөдөлгүүр хөрсний дараа ажиллана.",
      dep: ["drn", "hoist", "hood", "door_l", "door_r", "pre", "stk", "grl", "ffl"], tool: "Хувийн цоож, шошго" },
    { k: "drn", op: true, n: "Хөргөх шингэн, хөдөлгүүрийн тос юүлэх", nb: "Хөргөх шингэн, тос дүүргэх", info: "Радиатор, хоолой, хөдөлгүүрийг салгахаас өмнө шингэнийг тавиур саванд юүлж, хаягдлыг тусад нь хадгална.",
      dep: ["rad", "chs", "eng"], tool: "Юүлэх тавиур сав, хоолой", checks: [go("lvl", "Түвшин, гоожилт (дүүргэсний дараа)", "Хэмжих саваа, нүдэн үзлэг", { fix: true, on: "build", fixN: "Чангалж, нэмэх" })] },
    { k: "hoist", op: true, n: "Өргөгч кран, траверсыг хөдөлгүүрт холбох", nb: "Краны дүүжлүүрийг салгах",
      info: "Хөдөлгүүрийн өргөх чихэнд траверс холбож, краныг жигд татна. Өргөсөн ачааны доор зогсохгүй, чиглүүлэхдээ олс хэрэглэнэ.",
      dep: ["eng"], tool: "Кран, өргөх траверс" },
    { k: "hood", n: "Хөдөлгүүрийн дээд таг", ru: "капот (верхняя панель)", info: "Хөдөлгүүрийн тасалгааны дээд хавтан: урьдчилсан цэвэрлэгч, яндан нэвтэрнэ. Салгахаас өмнө эдгээрийг авна.",
      dep: ["eng", "tur", "muf", "acl", "rad", "fan", "fsh", "chs", "hoist"], dir: [0, 1.25, 0], tool: "Кран, дүүжлүүр", checks: [go("seal", "Таг, битүүмжлэл, бэхэлгээ", "Нүдэн үзлэг", { fix: true,
        fixN: "Засварлах" })] },
    { k: "door_l", n: "Хажуугийн хаалга (зүүн)", ru: "боковая дверца капота", info: "Хөдөлгүүрийн зүүн талын нугастай хаалга: шүүр, ECM, стартерт хүрэх; агаар оруулах нүхтэй.", dep: ["hood"], dir: [0, 0.1, -1.25],
      checks: [go("latch", "Нугас, түгжээ", "Нүдэн үзлэг", { fix: true, fixN: "Тохируулах" })] },
    { k: "door_r", n: "Хажуугийн хаалга (баруун)", ru: "боковая дверца капота", info: "Хөдөлгүүрийн баруун талын хаалга: турбо, агаар шүүгч, яндангийн коллекторт хүрэх.", dep: ["hood"], dir: [0, 0.1, 1.25],
      checks: [go("latch", "Нугас, түгжээ", "Нүдэн үзлэг", { fix: true, fixN: "Тохируулах" })] },
    { k: "pre", n: "Агаарын урьдчилсан цэвэрлэгч", ru: "предочиститель воздуха", info: "Тагны дээрх циклон аяга: агаарыг эргүүлж том ширхэгтэй тоосыг ялгана. Аяганы тоосыг тогтмол асгана.", dep: ["hood", "acl"],
      dir: [0, 0.9, 0.3],
      checks: [go("bowl", "Аяга дахь тоос, бүрэн бүтэн байдал", "Нүдэн үзлэг", { fix: true, fixN: "Цэвэрлэх" })] },
    { k: "stk", n: "Яндангийн хоолой", ru: "выхлопная труба", info: "Дуу намсгагчаас гарсан утааг дээш гаргах хоолой; дээрээ борооны тагтай. Тагны нүхэн дэх дулаан тусгаарлагчийг шалгана.", dep: ["hood", "muf"],
      dir: [0, 1.1, -0.2],
      checks: [go("crk", "Ан цав, борооны таг", "Нүдэн үзлэг", { fix: true, fixN: "Засварлах" })] },
    { k: "muf", n: "Дуу намсгагч", ru: "глушитель", info: "Турбо цэнэглэгчээс гарсан утааны дуу, оч саармагжуулна. Дулааны хамгаалалттай; эсрэг даралт ихсэх нь хөдөлгүүрийн чадлыг бууруулна.", dep: ["tur"], dir: [0,
      0.75, 0],
      checks: [num("bp", "Яндангийн эсрэг даралт", "кПа", 6, [0, 10], [0, 15], "Манометр", { d: 1, on: "build", fixN: "Цэвэрлэх", repN: "Солих" })] },
    { k: "acl", n: "Агаар шүүгч", ru: "воздушный фильтр", info: "Үндсэн ба аюулгүйн элементтэй шүүгч: турбо руу орох агаарыг цэвэрлэнэ. Эсэргүүцэл хэтэрвэл элементийг сольно.", dep: ["tur"], dir: [0.3, 0.75, 0.45],
      checks: [num("dp", "Шүүгчийн эсэргүүцэл", "кПа", 3.5, [0, 6.2], [0, 7.5], "Вакуумметр", { d: 1, fixN: "Элемент солих" })] },
    { k: "tur", n: v12 ? "Турбо цэнэглэгч (2)" : "Турбо цэнэглэгч", ru: "турбокомпрессор",
      info: `Утааны хийгээр эргэх турбин компрессорыг эргүүлж агаарыг шахна${v12 ? "; V хэлбэрийн мөр бүрт нэг" : ""}. Роторын люфт, тос гоожилтыг шалгана.`,
      dep: ["eng"], dir: [0, 0.55, 0.45], checks: [num("ax", "Роторын тэнхлэгийн люфт", "мм", 0.05, [0, 0.1], null, "Индикатор", { d: 2, repN: "Турбо солих" }), go("oil", "Компрессорын талын тос гоожилт", "Нүдэн үзлэг",
        { fix: true, fixN: "Шугам, битүүмжлэл засах" })] },
    { k: "eng", n: v12 ? "Дизель хөдөлгүүр (V12)" : "Дизель хөдөлгүүр (6 цилиндр, эгнээ)", ru: "дизельный двигатель",
      info: `${v12 ? "V хэлбэрийн 12" : "Эгнээ 6"} цилиндртэй турбо дизель, ≈${S.P} кВт (сургалтын): шууд түлш шахалт, агаар-агаар хөргөгчтэй. Дамжуулгын өмнө краноор өргөнө.`,
      dep: ["eml"], dir: [0, 1.05, 0], tool: { s: "Кран, өргөх траверс", b: "Кран, траверс, чиглүүлэх шон" }, fit: "Тулгуурын боолтыг моментоор чангалж, дамжуулгатай тэнхлэгийг тааруулна",
      checks: [num("oilp", "Тосны даралт (сул эргэлт)", "кПа", 250, [200, null], [140, null], "Манометр", { d: 0, fixN: "Насос, шүүр шалгах" }),
        num("lash", "Хавхлагын дулааны завсар (оролт)", "мм", 0.38, [0.33, 0.43], [0.2, 0.6], "Щуп", { d: 2, fixN: "Тохируулах" }), go("oil", "Тосны шинжилгээ (металлын хольц)", "Лабораторийн шинжилгээ",
          { fix: true, fixN: "Тос, шүүр солих" })] },
    { k: "eml", n: "Хөдөлгүүрийн тулгуур дэр", ru: "опоры двигателя", info: "Хөдөлгүүрийн 4 резинэн дэр: чичиргээг рамд дамжуулахгүй. Хагарсан, суусан дэр хөдөлгүүрийн тэнхлэгийг алдагдуулна.", dep: [], dir: [0, 0.4, 0],
      checks: [go("rub", "Резин дэрний хагарал, суулт", "Нүдэн үзлэг", { repN: "Дэр солих" })] },
    { k: "rad", n: "Радиатор ба агаар-агаар интеркулер", ru: "радиатор и охладитель наддувочного воздуха",
      info: "Хөргөх шингэн ба шахсан агаарыг хөргөх сэлтэст цөм: урд нь агаар-агаар хөргөгч, доор нь тос хөргөгчид. Хавтангийн бохирдол, гоожилтыг шалгана.", dep: [], dir: [0.9, 0.6, 0],
      tool: "Кран, дүүжлүүр", checks: [num("leak", "Даралтын туршилт (алдагдал)", "кПа/10 мин", 0, [0, 5], [0, 20], "Даралтын туршилтын төхөөрөмж", { d: 0, fixN: "Гагнаж засах", repN: "Цөм солих" }),
        num("frz", "Хөргөх шингэний хөлдөх цэг", "°C", -45, [null, -36], [null, -25], "Рефрактометр", { d: 0, fixN: "Концентрат нэмэх" })] },
    { k: "chs", n: "Хөргөлтийн хоолой", ru: "патрубки системы охлаждения", info: "Хөдөлгүүр ба радиаторыг холбох дээд, доод резин хоолой, хомут. Хатуурч хагарсан хоолой халалтын гол шалтгаан болно.", dep: ["eng", "rad"],
      dir: [0.4, 0.45, 0.2], checks: [go("hose", "Хоолой, хомутын хагарал", "Нүдэн үзлэг", { fix: true, fixN: "Хоолой солих" })] },
    { k: "fan", n: "Хөргөлтийн сэнс", ru: "вентилятор системы охлаждения", info: "Хөдөлгүүрээс хөтлөгдөх сэнс: радиатороор агаар татна. Далбаа гэмтсэн бол тэнцвэр алдагдаж холхивч эвдэрнэ.", dep: ["eng"], dir: [0.45,
      0.25, -0.6],
      checks: [num("tip", "Далбааны үзүүр ба бүрхүүлийн завсар", "мм", 20, [12, 30], [6, 40], "Шугам", { d: 0, fixN: "Тохируулах", repN: "Сэнс солих" })] },
    { k: "fsh", n: "Сэнсний бүрхүүл, тор", ru: "кожух и решётка вентилятора", info: "Сэнсний агаарыг радиатор руу чиглүүлэх бүрхүүл ба хуруу хамгаалах тор.", dep: ["fan", "rad"], dir: [0.35, 0.5, 0.75],
      checks: [go("guard", "Бүрхүүл, тор", "Нүдэн үзлэг", { fix: true, fixN: "Засварлах" })] },
    { k: "grl", n: "Радиаторын хамгаалах сараалж", ru: "решётка радиатора", info: "Радиаторыг чулуу, мөчрөөс хамгаалах хүнд сараалж ба торон шүүр.", dep: ["rad"], dir: [1.0, 0.2, 0],
      checks: [go("clog", "Сараалжийн муруйлт, бөглөрөл", "Нүдэн үзлэг", { fix: true, fixN: "Цэвэрлэх, тэгшлэх" })] },
    { k: "ftk", n: "Түлшний сав", ru: "топливный бак", info: "Арын түлшний сав: дүүргэх хүзүү, түвшний шил, ёроолын юүлэх хавхлагатай. Ус, тунадсыг ёроолоос тогтмол юүлнэ.", dep: [], dir: [-0.9, 0.4, 0],
      checks: [go("water", "Тунадас ба ус (ёроолоос)", "Нүдэн үзлэг", { fix: true, fixN: "Юүлж цэвэрлэх" })] },
    { k: "ffl", n: "Түлшний шүүр ба ус ялгагч", ru: "топливные фильтры, водоотделитель", info: "Ус ялгагч ба нарийн шүүр: шахах системийг ус, тоосноос хамгаална. Шугамыг савнаас шүүр хүртэл үзүүлэв.", dep: ["ftk",
      "eng"],
      dir: [0, 0.3, -0.7], checks: [num("dp", "Шүүрийн даралтын уналт", "кПа", 30, [0, 70], [0, 100], "Дифманометр", { d: 0, fixN: "Шүүр солих" })] },
  ];
}
function partsC(S) {
  const lock = { k: "lock_c", op: true, n: "Хутга, сэтэрчийг буулгаж, хөдөлгүүрийг унтраах, LOTO", nb: "LOTO-г авч, хөдөлгүүрийг асаах",
    info: "Машиныг тэгш газарт зогсоож, тоноглолыг газарт буулгана; хөдөлгүүрийг унтрааж, гол таслуурыг цоожилно. Дамжуулгын тос халуун байж болно.", tool: "Цоож, шошго" };
  const trk_c = { k: "trk_c", op: true, n: "Гинжийг салгаж, хөтлөх одыг чөлөөлөх", nb: "Гинжийг холбож, татлагыг тохируулах",
    info: "Гинжний татлагыг сулруулж мастер холбоосыг салгана; одыг чөлөөлсний дараа бортын редукторыг краноор авна.", dep: ["fd1", "fd2"], tool: "Гинжний пресс, кран" };
  const fd = (k, s) => ({ k, cls: "fd", n: `Бортын редуктор (${s > 0 ? "баруун" : "зүүн"})`, ru: "бортовой редуктор",
    info: S.elev ? "Хоёр шатлалт (цилиндр + планетар) редуктор: хөндлөн голын эргэлтийг бууруулж өргөгдсөн одонд дамжуулна; хэлбэр нь дусал мэт." :
      "Планетар редуктор: гидромоторын өндөр эргэлтийг бууруулж, моментыг өсгөн одонд дамжуулна; дотроо зогсоолын тоормостой.",
    dep: S.elev ? [s > 0 ? "sb1" : "sb2"] : [], dir: [0, 0.2, s * 1.0], tool: { s: "Кран, тусгай траверс", b: "Кран, тусгай траверс" }, fit: "Хөвөгч битүүмжлэлийн цагирагийг цэвэр тосоор тосолж суулгана",
    checks: [num("fe", "Тосны шинжилгээ: төмрийн хольц", "ppm", 120, [0, 250], [0, 500], "Лабораторийн шинжилгээ", { d: 0, fixN: "Угааж, тос солих", repN: "Редуктор засварлах" }),
      num("bl", "Араан завсар", "мм", 0.4, [0.25, 0.6], null, "Индикатор", { d: 2, repN: "Араа солих" })] });
  const fs = (k, of, s) => ({ k, of, n: `Хөвөгч битүүмжлэл (${s > 0 ? "баруун" : "зүүн"})`, ru: "плавающее уплотнение (торцевое)", dir: [0, 0.3, s * 0.45],
    info: "Хоёр ган цагираг ба резин тороос бүрдсэн торцевой битүүмжлэл: редукторын тосыг гадагш, шавар тоосыг дотогш оруулахгүй.",
    checks: [go("face", "Цагирагийн нүүрэн гадаргуу (зурлага, хагарал)", "Нүдэн үзлэг", { repN: "Хос цагираг солих" })] });
  if (!S.hs) return [
    { k: "case", fixed: true, crit: true, n: "Арын их бие (дамжуулгын хайрцаг)", ru: "корпус заднего моста",
      info: "Конусан араа, эргэлтийн муфт, тоормос, хурдны хайрцаг суух цутгамал их бие; хоёр талдаа бортын редукторыг барина.",
      checks: [go("vent", "Амьсгалуурын цэвэр, тосны түвшин", "Хэмжих саваа", { fix: true, fixN: "Цэвэрлэх, нэмэх" }), go("hold", "Тоормосны барилт (налуу дээр)", "Налуу, хяналтын самбар",
        { fix: true, on: "build", fixN: "Тохируулах" })] },
    Object.assign(lock, { dep: ["dr_c", "trk_c", "dsh"] }),
    { k: "dr_c", op: true, n: "Дамжуулга, бортын редукторын тос юүлэх", nb: "Тос дүүргэж, түвшинг шалгах",
      info: "Хурдны хайрцаг, арын их бие, бортын редукторын тосыг халуун үед нь юүлж, соронзон бөглөөн дээрх металлыг үзнэ.",
      dep: ["tfl", "toc", "tcv", "tpm", "trn", "fd1", "fd2"], tool: "Юүлэх тавиур сав", checks: [go("lvl", "Тосны түвшин, гоожилт", "Хэмжих саваа", { fix: true, on: "build", fixN: "Чангалж, нэмэх" })] },
    trk_c,
    { k: "tc", n: "Гидротрансформатор", ru: "гидротрансформатор", info: "Хөдөлгүүрийн дугуй хүрдэнд суусан насос–турбин–реактор: ачаалал ихсэхэд моментыг автоматаар өсгөж, хөдөлгүүрийг унтрахаас хамгаална.",
      dep: [], dir: [0.3, 0.55, 0], tool: "Кран, дүүжлүүр",
      checks: [num("stall", "Гацалтын эргэлт (stall)", "эрг/мин", 1750, [1680, 1820], [1580, 1900], "Тахометр", { d: 0, on: "build", fixN: "Хөдөлгүүр, ГТ тохируулах" }),
        num("out", "Гаралтын тосны даралт", "кПа", 450, [380, 520], [300, 600], "Манометр", { d: 0, fixN: "Хавхлага тохируулах" })] },
    { k: "tpm", n: "Дамжуулгын тосны насос", ru: "насос гидротрансмиссии", info: "Шүдэрт насос: гидротрансформатор ба хурдны хайрцгийн фрикционыг тосоор хангаж, тосолно.", dep: ["tc"], dir: [0, -0.3, 0.6],
      checks: [num("flow", "Насосны урсгал (их эргэлтэнд)", "л/мин", 190, [175, null], [160, null], "Урсгал хэмжигч", { d: 0, fixN: "Насос засварлах", repN: "Насос солих" })] },
    { k: "dsh", n: "Кардан гол (2 шарниртай)", ru: "карданный вал", info: "Гидротрансформаторын гаралтыг арын их биеийн доторх хурдны хайрцагт дамжуулна; хоёр загалмай шарниртай.", dep: ["tc", "trn"], dir: [0, 0.7, 0],
      checks: [num("uj", "Шарнирын люфт", "мм", 0.05, [0, 0.2], null, "Индикатор", { d: 2, repN: "Шарнир солих" })] },
    { k: "trn", n: "Планетар хурдны хайрцаг (powershift)", ru: "планетарная коробка передач",
      info: "3 урагш, 3 ухрах шатлалтай планетар хайрцаг: фрикционыг тосны даралтаар залгаж ачаалалтай үед шилжүүлнэ. Арын их биеэс хойш татаж авна.",
      dep: ["bev"], dir: [-1.15, 0.25, 0], tool: "Кран, тусгай тэрэг",
      checks: [num("clp", "Фрикционы тосны даралт", "кПа", 2550, [2400, 2700], [2150, 2850], "Манометр", { d: 0, on: "build", fixN: "Хавхлага тохируулах" }),
        num("disc", "Фрикционы дискний зузаан", "мм", 5.2, [4.7, null], null, "Микрометр", { d: 2, repN: "Диск солих" })] },
    { k: "tcv", n: "Дамжуулгын удирдлагын хавхлага", ru: "блок управления коробкой передач", info: "Электрогидравлик хавхлагын блок: машины хянагчийн дохиогоор соленоид фрикцион тус бүрийн даралтыг зохицуулна.",
      dep: ["trn"],
      dir: [-0.2, 0.6, 0], checks: [num("sol", "Соленоидын ороомгийн эсэргүүцэл", "Ом", 6, [5, 7], null, "Мультиметр", { d: 1, repN: "Соленоид солих" })] },
    { k: "tfl", n: "Дамжуулгын тосны шүүр", ru: "фильтр трансмиссионного масла", info: "Хурдны хайрцаг, гидротрансформаторын тосыг цэвэрлэх даралтын шүүр; соронзон тусгаарлагчтай.", dep: [], dir: [0, 0.2, 0.55],
      checks: [num("dp", "Шүүрийн даралтын уналт", "кПа", 60, [0, 100], [0, 170], "Дифманометр", { d: 0, fixN: "Шүүр солих" })] },
    { k: "toc", n: "Дамжуулгын тос хөргөгч", ru: "охладитель трансмиссионного масла", info: "Радиаторын урд доод хэсэгт суусан тос–агаар хөргөгч ба шугам.", dep: [], dir: [0.6, -0.1, -0.4],
      checks: [go("leak", "Даралтын туршилт (гоожилт)", "Даралтын туршилтын төхөөрөмж", { fix: true, fixN: "Гагнаж засах" })] },
    { k: "bev", n: "Конусан араа ба хөндлөн гол", ru: "главная (коническая) передача", info: "Хурдны хайрцгийн эргэлтийг 90° эргүүлж хөндлөн голд дамжуулна; араан завсар, шүдний ул мөрийг шимээр тохируулна.",
      dep: [], dir: [0, 0.9, 0], tool: "Кран, тусгай түлхүүр", fit: "Шүдний ул мөр, араан завсрыг шимээр тохируулна",
      checks: [num("bl", "Араан завсар (backlash)", "мм", 0.35, [0.25, 0.45], [0.2, 0.6], "Индикатор", { d: 2, fixN: "Шим тохируулах" })] },
    ...[1, -1].map((s, i) => ({ k: "sb" + (i + 1), cls: "sb", crit: true, n: `Эргэлтийн муфт ба тоормос (${s > 0 ? "баруун" : "зүүн"})`, ru: "бортовой фрикцион и тормоз",
      info: "Нойтон олон дисктэй муфт ба тоормос: нэг талын гинжийг салгаж тоормослон машиныг эргүүлнэ; пүршээр тоормосолдог тул тос алдагдахад зогсоно.", dep: ["bev"], dir: [0, 0.45, s * 0.6],
      checks: [num("disc", "Тоормосны дискний зузаан", "мм", 6.0, [5.2, null], null, "Микрометр", { d: 1, repN: "Диск солих" }), go("hold", "Тоормосны барилт", "Налуу дээрх туршилт", { on: "build", fix: true,
        fixN: "Тохируулах" })] })),
    fd("fd1", 1), fd("fd2", -1), fs("fs1", "fd1", 1), fs("fs2", "fd2", -1),
  ];
  return [
    { k: "case", fixed: true, crit: true, n: "Арын их бие (гидростатик хөтлөгчийн суурь)", ru: "корпус заднего моста",
      info: "Гидромотор, зогсоолын тоормос, бортын редуктор суух их бие. Механик хурдны хайрцаг, гидротрансформатор байхгүй — хүчийг тос дамжуулна.",
      checks: [go("vent", "Амьсгалуурын цэвэр, тосны түвшин", "Хэмжих саваа", { fix: true, fixN: "Цэвэрлэх, нэмэх" }), go("hold", "Зогсоолын тоормосны барилт (налуу)", "Налуу, хяналтын самбар",
        { fix: true, on: "build", fixN: "Тохируулах" })] },
    Object.assign(lock, { dep: ["hsp", "trk_c", "dcu"] }),
    { k: "hsp", op: true, n: "Гидростатик хэлхээний даралтыг бууруулж, тосыг хөргөх", nb: "Хэлхээг дүүргэж, агаарыг гаргах",
      info: "Хаалттай хэлхээнд хөдөлгүүр унтарсан ч даралт үлдэж болно: хэмжих цэгээр даралт 0 болохыг шалгаж, тос 40 °C-аас доош хөрсний дараа салгана.",
      dep: ["hl1", "hl2", "hfl", "hoc", "chp"], tool: "Манометр, хэмжих хоолой",
      checks: [num("chg", "Цэнэглэх даралт (ажиллаж байхад)", "кПа", 3000, [2800, 3400], [2400, 3600], "Манометр", { d: 0, on: "build", fixN: "Хавхлага тохируулах" })] },
    trk_c,
    { k: "pto", n: "Насосны хуваарилах хайрцаг", ru: "раздаточный редуктор привода насосов", info: "Хөдөлгүүрийн дугуй хүрдэнд залгаж, явах ангийн 2 насос, тоноглолын насос, цэнэглэх насосыг араагаар эргүүлнэ.", dep: [],
      dir: [0.2, 0.75, 0], tool: "Кран, дүүжлүүр", checks: [num("bl", "Араан завсар", "мм", 0.25, [0.15, 0.4], null, "Индикатор", { d: 2, repN: "Араа солих" }), go("oil", "Тосны түвшин, соронзон бөглөө", "Нүдэн үзлэг",
        { fix: true, fixN: "Цэвэрлэх, нэмэх" })] },
    ...[1, -1].map((s, i) => ({ k: "hp" + (i + 1), cls: "hp", n: `Явах ангийн насос (${s > 0 ? "баруун" : "зүүн"} хэлхээ)`, ru: "аксиально-поршневой насос хода",
      info: "Тохируулгат аксиаль поршент насос: налуу дискийн өнцгөөр урсгал ба чиглэлийг өөрчилж, нэг талын гинжийн хурдыг шаталгүй зохицуулна.", dep: ["pto"], dir: [-0.5, 0.3, s * 0.55],
      checks: [go("spl", "Тэнхлэгийн шлиц, холхивч", "Нүдэн үзлэг", { repN: "Насос засварлах" }), num("cd", "Корпусын гоожилтын урсгал", "л/мин", 2, [0, 4], null, "Урсгал хэмжигч", { d: 1, on: "build",
        repN: "Насос засварлах" })] })),
    { k: "chp", n: "Цэнэглэх ба удирдлагын насос", ru: "насос подпитки и управления", info: "Хаалттай хэлхээг гоожилтын хэмжээгээр тосоор нөхөж, хөргөнө; насосны удирдлагад даралт өгнө.", dep: ["pto"], dir: [-0.3,
      0.6, 0],
      checks: [num("q", "Насосны урсгал", "л/мин", 70, [60, null], [50, null], "Урсгал хэмжигч", { d: 0, fixN: "Насос засварлах", repN: "Насос солих" })] },
    ...[1, -1].map((s, i) => ({ k: "hl" + (i + 1), n: `Өндөр даралтын хоолой (${s > 0 ? "баруун" : "зүүн"} хэлхээ)`, ru: "РВД контура хода", dep: ["hp" + (i + 1), "hm" + (i + 1)], dir: [0, 0.55, s * 0.85],
      info: "Насос ба гидромоторыг холбох хаалттай хэлхээний хоёр хоолой (≈40 МПа хүртэл, сургалтын). Гадна давхарга элэгдсэн хоолойг заавал сольно.",
      checks: [go("hose", "Хоолойн гадна давхарга, холбогч", "Нүдэн үзлэг", { repN: "Хоолой солих" })] })),
    ...[1, -1].map((s, i) => ({ k: "hm" + (i + 1), cls: "hm", n: `Явах ангийн гидромотор (${s > 0 ? "баруун" : "зүүн"})`, ru: "гидромотор хода",
      info: "Тохируулгат аксиаль поршент мотор: тосны урсгалыг эргэлт болгон бортын редукторт өгнө; ачаалал ихсэхэд эзэлхүүнээ томруулж моментыг өсгөнө.", dep: ["pbk"], dir: [0, 0.35, s * 0.4],
      checks: [num("cd", "Корпусын гоожилтын урсгал", "л/мин", 1.5, [0, 3], null, "Урсгал хэмжигч", { d: 1, repN: "Мотор засварлах" })] })),
    { k: "pbk", crit: true, n: "Зогсоолын тоормос (олон дисктэй, пүршин)", ru: "стояночный тормоз",
      info: "Пүршээр тоормослож, тосны даралтаар суллагдана: хөдөлгүүр унтрах, даралт алдагдахад машин автоматаар зогсоно.", dep: ["fd1", "fd2"],
      dir: [0, 0.6, 0], checks: [num("disc", "Дискний багцын зузаан", "мм", 42, [39.5, null], null, "Штангенциркуль", { d: 1, repN: "Диск солих" }), go("rel", "Гидравлик суллалтын даралт", "Манометр",
        { on: "build", fix: true, fixN: "Тохируулах" })] },
    fd("fd1", 1), fd("fd2", -1), fs("fs1", "fd1", 1), fs("fs2", "fd2", -1),
    { k: "hfl", n: "Гидростатик хэлхээний шүүр", ru: "фильтр подпитки", info: "Цэнэглэх хэлхээний нарийн шүүр: насос, моторын нарийн завсрыг тоосноос хамгаална.", dep: ["chp"], dir: [0, 0.3, 0.55],
      checks: [num("dp", "Шүүрийн даралтын уналт", "кПа", 80, [0, 150], [0, 250], "Дифманометр", { d: 0, fixN: "Шүүр солих" })] },
    { k: "hoc", n: "Гидростатик тос хөргөгч", ru: "маслоохладитель гидростатики", info: "Радиаторын урд доод хэсгийн тос–агаар хөргөгч ба шугам; хаалттай хэлхээний тосыг хөргөнө.", dep: [], dir: [0.6, -0.1, -0.45],
      checks: [go("leak", "Даралтын туршилт (гоожилт)", "Даралтын туршилтын төхөөрөмж", { fix: true, fixN: "Гагнаж засах" })] },
    { k: "dcu", n: "Гидростатик хөтлөгчийн хянагч", ru: "контроллер гидростатического привода", info: "Жолоодлогын хөшүүрэг, хөдөлгүүрийн эргэлтийг уншиж насос, моторын өнцгийг тохируулна; ачаалал хамгаалалттай.",
      dep: [],
      dir: [0.4, 0.3, 0], checks: [go("diag", "Алдааны код, калибровк", "Оношлогооны компьютер", { fix: true, on: "build", fixN: "Калибровк хийх" })] },
  ];
}
function partsD(S) {
  const TC = S.tilt2 ? ["tc1", "tc2"] : ["tc1"], cyc = S.k === "d8" ? 2.4 : 2.9, mrv = S.k === "d8" ? 24 : 26, q = S.k === "d8" ? 300 : 520;
  const cylP = (k, cls, n, ru, info, dir, crit, checks) => ({ k, cls, n, ru, info, dir, crit, dep: [], checks });
  const drift = num("drift", "Цилиндрийн суулт (ачаатай, 10 мин)", "мм", 5, [0, 10], [0, 25], "Шугам", { d: 0, fixN: "Битүүмжлэл солих", repN: "Цилиндр засварлах" });
  const rod = go("rod", "Штокийн хромын гадаргуу", "Нүдэн үзлэг", { repN: "Шток солих" });
  return [
    { k: "bay_d", fixed: true, n: "Машины их бие", ru: "базовая машина", info: "Гидравлик тоноглолгүй машины их бие: рам, хөдөлгүүр, дамжуулга, хутга, сэтэрч. Цилиндр, хоолойг салгахын өмнө тоноглолыг газарт буулгана.",
      checks: [go("leak", "Гидравлик системийн гоожилт (бүх холболт)", "Нүдэн үзлэг", { fix: true, on: "build", fixN: "Холболт чангалах" }),
        num("cyc", "Хутга өргөх хугацаа (бүрэн өргөлт)", "с", cyc, [cyc - 0.4, cyc + 0.5], [cyc - 0.6, cyc + 1.2], "Секундомер", { d: 1, on: "build", fixN: "Насос, хавхлага тохируулах" })] },
    { k: "low", op: true, n: "Хутга, сэтэрчийг газарт буулгаж, хөдөлгүүрийг унтраах", nb: "Хөдөлгүүрийг асааж, тоноглолыг шалгах",
      info: "Өргөгдсөн хутга, сэтэрч цилиндрийн даралтаар л тогтоно: хоолой салгахаас өмнө заавал газарт буулгаж, хөдөлгүүрийг унтраана.", dep: ["prl", "lc1", "lc2", ...TC, "rl1", "rl2", "rp1", "rp2"],
      tool: "Удирдлагын хөшүүрэг" },
    { k: "prl", op: true, n: "Гидравлик даралтыг бууруулах", nb: "Тос дүүргэж, агаарыг гаргах",
      info: "Хөдөлгүүр унтарсны дараа удирдлагын хөшүүргийг бүх чиглэлд хөдөлгөж, савны амсрыг аажим сулруулна. Даралттай тосны цацраг арьс нэвтэлнэ.",
      dep: ["hhf", "hhr", "hps", "hft", "acc", "ioc"], tool: "Манометр, түлхүүр",
      checks: [num("mrv", "Гол хамгаалах хавхлагын даралт", "МПа", mrv, [mrv - 1, mrv + 1], [mrv - 4, mrv + 3], "Манометр", { d: 1, on: "build", fixN: "Хавхлага тохируулах" })] },
    { k: "htk", n: "Гидравлик тосны сав", ru: "гидробак", info: "Далавч дээрх сав: тосыг хадгалж, хөөсийг тунгааж, хөргөнө. Түвшний шил, амьсгалуур, буцах шүүртэй.", dep: [], dir: [0.2, 0.9, 0.55],
      tool: "Кран, дүүжлүүр",
      checks: [num("iso", "Тосны цэвэршилт (ISO 4406, ≥4 мкм код)", "код", 17, [0, 18], [0, 21], "Бөөмс тоологч", { d: 0, fixN: "Шүүж цэвэрлэх", repN: "Тос солих" })] },
    { k: "hft", n: "Буцах шугамын шүүр", ru: "сливной фильтр", info: "Савны дээрх шүүр: цилиндрээс буцах тосыг цэвэрлэнэ; бөглөрвөл тойруу хавхлага нээгдэж бохир тос эргэлдэнэ.", dep: ["htk"], dir: [0, 0.7, 0.3],
      checks: [num("dp", "Шүүрийн даралтын уналт", "кПа", 80, [0, 150], [0, 250], "Дифманометр", { d: 0, fixN: "Элемент солих" })] },
    { k: "ipm", n: "Ажлын тоноглолын насос", ru: "насос рабочего оборудования", info: "Хутга, сэтэрчийн цилиндрийг тосоор хангах насос; хөдөлгүүрээс араагаар хөтлөгдөнө.", dep: [], dir: [0, 0.6, 0.5],
      checks: [num("q", "Насосны урсгал (нэрлэсэн эргэлтэнд)", "л/мин", q, [r1(q * 0.92), null], [r1(q * 0.85), null], "Урсгал хэмжигч", { d: 0, fixN: "Тохируулах", repN: "Насос солих" })] },
    { k: "mcv", n: "Гол хуваарилагч", ru: "главный гидрораспределитель", info: "Секцүүдтэй золотник хуваарилагч: хутга өргөх, хазайлгах, сэтэрч өргөх, налуулах цилиндр рүү тосыг чиглүүлнэ; хамгаалах хавхлагатай.",
      dep: [],
      dir: [0, 0.5, 0.65], checks: [num("drift", "Хутганы суулт (10 мин, хөдөлгүүр унтраастай)", "мм", 8, [0, 20], [0, 40], "Шугам", { d: 0, on: "build", fixN: "Золотник тохируулах", repN: "Хуваарилагч солих" })] },
    { k: "plv", n: "Пилот удирдлагын блок", ru: "блок пилотного управления", info: "Бага даралтын (пилот) тосоор хуваарилагчийн золотникийг хөдөлгөх соленоид блок; жойстикийн дохиог хүлээн авна.", dep: [], dir: [0,
      0.45, 0.5],
      checks: [num("pp", "Пилот даралт", "МПа", 3.5, [3.2, 3.9], [2.8, 4.2], "Манометр", { d: 1, fixN: "Тохируулах" })] },
    { k: "acc", crit: true, n: "Пилот хэлхээний аккумулятор", ru: "гидроаккумулятор", info: "Азотын даралттай сав: хөдөлгүүр унтарсан ч хутгыг газарт буулгах тосны нөөц хадгална. Азотоор л цэнэглэнэ.", dep: ["plv"],
      dir: [0, 0.55, 0.4],
      checks: [num("n2", "Азотын урьдчилсан даралт", "МПа", 1.5, [1.3, 1.7], [1.0, 1.7], "Цэнэглэх төхөөрөмж", { d: 2, fixN: "Азот нэмэх", repN: "Аккумулятор солих" })] },
    { k: "ioc", n: "Гидравлик тос хөргөгч", ru: "маслоохладитель гидросистемы", info: "Радиаторын урд доод хэсгийн тос–агаар хөргөгч ба шугам: ажлын тосны температурыг барина.", dep: [], dir: [0.6, -0.1, 0.45],
      checks: [go("leak", "Даралтын туршилт (гоожилт)", "Даралтын туршилтын төхөөрөмж", { fix: true, fixN: "Гагнаж засах" })] },
    cylP("lc1", "lc", "Хутга өргөх цилиндр", "гидроцилиндр подъёма отвала", "Радиаторын хүрээний чихнээс хутганы ар руу: хутгыг өргөж, газарт дарна. Хутга газарт буусан үед л салгана.", [0.45, 0.45, 0.35], true,
      [drift, rod]),
    cylP("lc2", "lc", "Хутга өргөх цилиндр", "гидроцилиндр подъёма отвала", "Радиаторын хүрээний чихнээс хутганы ар руу: хутгыг өргөж, газарт дарна. Хутга газарт буусан үед л салгана.", [0.45, 0.45, -0.35], true,
      [drift, rod]),
    ...TC.map((k, i) => cylP(k, "tcy", "Хутга хазайлгах цилиндр", "гидроцилиндр перекоса отвала", S.tilt2 ? "Хоёр талын хазайлгах цилиндр: хутганы нэг үзүүрийг доошлуулж хатуу хөрсийг зүснэ, налууг тохируулна." :
      "Түлхэх цацрагаас хутганы дээд булан руу: хутгыг хажуу тийш хазайлгана; нөгөө талд нь механик тулгуур бий.", [0.3, 0.4, i ? -0.5 : 0.5], false, [drift])),
    ...[1, -1].map((s, i) => cylP("rl" + (i + 1), "rl", "Сэтэрч өргөх цилиндр", "гидроцилиндр подъёма рыхлителя", "Параллелограмм холбоосыг эргүүлж сэтэрчийг газарт шигтгэнэ, өргөнө.", [-0.4, 0.45, s * 0.35], false,
      [drift])),
    ...[1, -1].map((s, i) => cylP("rp" + (i + 1), "rp", "Сэтэрчийн налуулах цилиндр", "гидроцилиндр наклона рыхлителя", "Шүдний өнцгийг өөрчилж, чулуулгийг хагалах, шүдийг газраас гаргахад тусална.", [-0.4, 0.6,
      s * 0.55], false, [rod])),
    { k: "hhf", n: "Урд хоолойн багц (хутганы цилиндр)", ru: "РВД отвала", info: "Хуваарилагчаас хутганы өргөх, хазайлгах цилиндр хүртэлх өндөр даралтын хоолой.", dep: ["mcv", "lc1", "lc2", ...TC], dir: [0.3, 0.8, 0],
      checks: [go("hose", "Хоолойн элэгдэл, холбогч", "Нүдэн үзлэг", { repN: "Хоолой солих" })] },
    { k: "hhr", n: "Арын хоолойн багц (сэтэрчийн цилиндр)", ru: "РВД рыхлителя", info: "Хуваарилагчаас сэтэрчийн өргөх, налуулах цилиндр хүртэлх хоолой.", dep: ["mcv", "rl1", "rl2", "rp1", "rp2"], dir: [-0.4, 0.8, 0],
      checks: [go("hose", "Хоолойн элэгдэл, холбогч", "Нүдэн үзлэг", { repN: "Хоолой солих" })] },
    { k: "hps", n: "Насосны даралтын ба соруулах шугам", ru: "напорная и всасывающая магистрали", info: "Савнаас насос руу соруулах бүдүүн хоолой ба насосноос хуваарилагч руу даралтын хоолой.", dep: ["ipm", "mcv",
      "htk"], dir: [0, 0.6, 0.7],
      checks: [go("hose", "Хоолой, хомут, холбогч", "Нүдэн үзлэг", { repN: "Хоолой солих" })] },
  ];
}
function partsE() {
  const lamp = (k, n, ru, info, dir) => ({ k, n, ru, info, dep: ["hrn"], dir, checks: [go("lamp", "Гэрэл, шил, чиглэл", "Нүдэн үзлэг", { fix: true, fixN: "Чийдэн солих" })] });
  return [
    { k: "bay_e", fixed: true, n: "Машины их бие (цахилгаан тоноглолгүй)", ru: "базовая машина",
      info: "24 В-ын хасах туйл рамд холбогдсон систем. Цахилгаан эд ангид хүрэхийн өмнө гол таслуурыг таслан цоожилж, хүчдэлгүйг шалгана.",
      checks: [num("gnd", "Рам–хасах туйлын эсэргүүцэл", "мОм", 2, [0, 5], [0, 20], "Микроомметр", { d: 1, on: "build", fixN: "Холболт цэвэрлэх" }), go("dtc", "Алдааны код (оношлогоо)", "Оношлогооны компьютер",
        { on: "build", fix: true, fixN: "Алдааг засах" })] },
    { k: "loto", op: true, n: "Гол таслуурыг таслах, LOTO цоож ба шошго", nb: "Цоож, шошгыг авч, тэжээл өгөх",
      info: "Хөдөлгүүрийг унтрааж түлхүүрийг авна; гол таслуурыг таслан хувийн цоожоор түгжиж, нэр бүхий шошго өлгөнө. Түлхүүр ажилтанд үлдэнэ.",
      dep: ["vchk", "bbx", "lfr", "lrr", "bcn", "bal", "cam", "mon"], tool: "Хувийн цоож, шошго" },
    { k: "vchk", op: true, n: "Хүчдэлгүйг мультиметрээр шалгах", nb: "Хүчдэл, цэнэглэлтийг шалгах",
      info: "Аккумуляторын туйлаас утасны багц хүртэл хүчдэл 0 эсэхийг шалгана. Угсарсны дараа генераторын цэнэглэх хүчдэлийг хэмжинэ.",
      dep: ["hrn", "bt1", "bt2"], tool: "Мультиметр", checks: [num("chg", "Цэнэглэх хүчдэл (дунд эргэлтэнд)", "В", 28.0, [27.2, 28.8], [26.5, 29.5], "Мультиметр", { d: 1, on: "build", fixN: "Генератор шалгах" })] },
    { k: "bbx", n: "Аккумуляторын хайрцгийн таг", ru: "крышка аккумуляторного ящика", info: "Далавч дээрх хайрцгийн таг, хана: аккумуляторыг цохилт, шавраас хамгаалж агааржуулна.", dep: ["bt1", "bt2"], dir: [0, 0.7,
      -0.4],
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
      dir: [0.3, 0.25, -0.45], checks: [go("brg", "Холхивч, оосор", "Нүдэн үзлэг, чимээ", { fix: true, fixN: "Оосор солих", repN: "Генератор засварлах" })] },
    { k: "stm", n: "Стартер", ru: "стартер", info: "Цахилгаан соронзон реле ба араатай мотор: хөдөлгүүрийн дугуй хүрдний титмийг эргүүлж асаана.", dep: [], dir: [-0.2, -0.15, -0.5],
      checks: [num("i", "Асаах үеийн гүйдэл", "А", 650, [0, 900], null, "Гүйдлийн хавчаар", { d: 0, on: "build", repN: "Стартер засварлах" })] },
    { k: "ecm", n: "Хөдөлгүүрийн хянагч (ECM)", ru: "электронный блок управления двигателем", info: "Мэдрэгчийн дохиогоор түлш шахалтын хугацаа, хэмжээг тооцно; алдааны кодыг хадгална.", dep: [], dir: [0, 0.2, -0.55],
      checks: [go("con", "Холбогч, чийг, зэврэлт", "Нүдэн үзлэг", { fix: true, fixN: "Цэвэрлэж, битүүмжлэх" })] },
    { k: "mcm", n: "Машины хянагч (дамжуулга, тоноглол)", ru: "контроллер машины", info: "Дамжуулга, гидравлик, жойстикийн дохиог боловсруулж, хамгаалалт, оношлогоог хийнэ.", dep: [], dir: [-0.3, 0.2, -0.3],
      checks: [go("con", "Холбогч, чийг, зэврэлт", "Нүдэн үзлэг", { fix: true, fixN: "Цэвэрлэж, битүүмжлэх" })] },
    { k: "fus", n: "Гал хамгаалагч, релений самбар", ru: "блок предохранителей и реле", info: "Бүхээгийн баруун хананд: хэлхээ бүрийн гал хамгаалагч, реле.", dep: [], dir: [0, 0.2, 0.4],
      checks: [go("fuse", "Гал хамгаалагч, реле", "Мультиметр", { fix: true, fixN: "Гал хамгаалагч солих" })] },
    { k: "hrn", n: "Үндсэн утасны багц", ru: "основной жгут проводов", info: "Аккумулятор, таслуур, стартер, хянагч, мэдрэгч, гэрлийг холбох утас ба холбогч. Хурц ирмэгт үрэгдсэн газрыг шалгана.",
      dep: ["dsw", "gnd", "alt", "stm", "ecm", "mcm", "fus", "sen"], dir: [0, 0.9, 0],
      checks: [num("ins", "Тусгаарлагчийн эсэргүүцэл (500 В)", "МОм", 50, [10, null], [1, null], "Мегаомметр", { d: 0, fixN: "Гэмтсэн хэсгийг засах", repN: "Багц солих" })] },
    lamp("lfr", "Урд ажлын гэрэл", "передние рабочие фары", "Радиаторын хүрээ ба бүхээгийн урд дээд хэсгийн прожектор.", [0.4, 0.4, 0]),
    lamp("lrr", "Арын ажлын гэрэл", "задние рабочие фары", "Бүхээгийн ар ба түлшний сав дээрх прожектор: сэтэрчийн ажлын бүсийг гэрэлтүүлнэ.", [-0.4, 0.4, 0]),
    { k: "bcn", n: "Анхааруулах гэрэл (маяк)", ru: "проблесковый маячок", info: "Бүхээгийн дээрх шар анивчдаг гэрэл: машин ажиллаж буйг бусдад анхааруулна.", dep: ["hrn"], dir: [0, 0.5, -0.2],
      checks: [go("lamp", "Анивчилт, шил", "Нүдэн үзлэг", { fix: true, fixN: "Чийдэн солих" })] },
    { k: "bal", crit: true, n: "Ухрах дохио", ru: "звуковой сигнал заднего хода", info: "Ухрах үед автоматаар дуугарах дохио: ард байгаа хүнд анхааруулна. Дуу хангалтгүй бол машиныг ажиллуулахгүй.", dep: ["hrn"],
      dir: [-0.4, -0.1, 0],
      checks: [num("db", "Дууны түвшин (1 м зайд)", "дБ(А)", 102, [97, 112], null, "Дуу хэмжигч", { d: 0, on: "build", repN: "Дохио солих" })] },
    { k: "cam", n: "Арын камер", ru: "камера заднего вида", info: "Түлшний сав дээрх камер: сэтэрчийн ард байгаа хүн, саадыг бүхээгийн дэлгэцэд харуулна.", dep: ["hrn"], dir: [-0.3, 0.3, 0],
      checks: [go("img", "Дүрс, линз", "Дэлгэц", { fix: true, on: "build", fixN: "Цэвэрлэх, тохируулах" })] },
    { k: "sen", n: "Мэдрэгчүүд (эргэлт, температур, даралт)", ru: "датчики", info: "Хөдөлгүүрийн эргэлт, хөргөх шингэний температур, гидравлик тосны температур, дамжуулгын гаралтын эргэлтийн мэдрэгч.", dep: [],
      dir: [0, 0.3, -0.3], checks: [num("gap", "Эргэлтийн мэдрэгчийн завсар", "мм", 1.0, [0.5, 1.5], [0.3, 2.0], "Щуп", { d: 1, fixN: "Тохируулах" })] },
    { k: "mon", n: "Бүхээгийн дэлгэц", ru: "монитор оператора", info: "Хөдөлгүүр, дамжуулга, гидравликийн үзүүлэлт, анхааруулга, камерын дүрсийг харуулна.", dep: ["hrn"], dir: [0.2, 0.3, 0.2],
      checks: [go("disp", "Дэлгэц, товч", "Нүдэн үзлэг", { fix: true, fixN: "Тохируулах" })] },
  ];
}
function partsF(S) {
  const R = S.rip, SH = [...Array(R.n).keys()].map((i) => "sh" + (i + 1)), eh = S.k === "d8" ? 250 : 300, bt = S.k === "d8" ? 25 : 30;
  return [
    { k: "bay_f", fixed: true, n: "Тракторын их бие", ru: "базовый трактор", info: "Хутга, сэтэрч, бүхээггүй трактор: трунион, сэтэрчийн чих, тавцан. Цилиндрүүдийг (D ажлын байр) угсарсан хэвээр үзүүлэв.",
      checks: [ndt("trun", "Трунион, сэтэрчийн чихний ан цав", "Соронзон нунтгийн НК", { fixN: "Гагнаж засах" }), go("func", "Хутга, сэтэрчийн ажиллагаа", "Нүдэн үзлэг", { on: "build", fix: true,
        fixN: "Тохируулах" })] },
    { k: "bblk", op: true, n: "Хутга, сэтэрчийг модон дэр дээр буулгаж, хөдөлгүүрийг унтраах", nb: "Дэрийг авч, тоноглолыг өргөх",
      info: "Хутга, сэтэрчийн доор модон дэр тавьж буулгана: хуруу сугалахад тоноглол унахгүй. Хөдөлгүүрийг унтрааж, гидравлик даралтыг бууруулна.",
      dep: ["sling", "cyld", "edg", "eb1", "eb2", ...(S.tilt2 ? [] : ["trb"]), ...SH, "sea", "mir", "stp", "fex"], tool: "Модон дэр, кран" },
    { k: "cyld", op: true, n: "Өргөх, хазайлгах цилиндрийг хутганаас салгах", nb: "Цилиндрийг хутганд холбох",
      info: "Цилиндрийн штокийн хурууг сугалж, цилиндрийг дүүжлүүрээр тогтоож уяна; шток унжиж гэмтэхээс сэргийлнэ.", dep: ["bld"],
      tool: "Хуруу сугалагч, дүүжлүүр" },
    { k: "sling", op: true, n: "Бүхээгт краны дүүжлүүр холбох", nb: "Дүүжлүүрийг салгах", info: "Бүхээгийн 4 өргөх цагирагт дүүжлүүр холбоно; цахилгаан холбогч, агааржуулагчийн хоолойг өмнө нь салгана.",
      dep: ["cab"], tool: "Кран, 4 салаа дүүжлүүр" },
    { k: "bld", n: S.bl.t === "u" ? "Хутга (U хэлбэр)" : "Хутга (хагас U, SU)", ru: "отвал бульдозера",
      info: `${S.bl.t === "u" ? "Том далавчтай U" : "Богино далавчтай SU"} хутга, ≈${nf(S.bl.W, 2)} × ${nf(S.bl.H, 2)} м (сургалтын): далавч нь хөрсийг хутганы өмнө барьж, асгаралтыг багасгана.`,
      dep: ["pa1", "pa2"], dir: [1.7, 0.35, 0], tool: { s: "Кран, 2 салаа дүүжлүүр", b: "Кран, 2 салаа дүүжлүүр" },
      checks: [num("mold", "Хутганы нүүрэн хавтангийн зузаан", "мм", bt, [bt - 7, null], [bt - 13, null], "Хэт авиан зузаан хэмжигч", { d: 0, fixN: "Элэгдлийн хавтан гагнах", repN: "Хутга солих" }),
        ndt("crack", "Ан цав (арын бүтэц, чих)", "Соронзон нунтгийн НК", { fixN: "Гагнаж засах" })] },
    { k: "edg", n: "Зүсэх ир (дунд хэсэг)", ru: "ножи отвала", info: "Хутганы доод ирмэгийн 3 хэсэг солигддог ир: хоёр талдаа ирлэгдсэн тул элэгдэхэд эргүүлж тавина. Ир элэгдвэл хутганы ёроол элэгдэнэ.", dep: ["bld"],
      dir: [1.0, -0.1, 0], tool: "Түлхүүр, өргөгч", fit: "Хавтгай толгойт боолтыг моментоор чангална",
      checks: [num("h", "Ирний өндөр (үлдсэн)", "мм", eh, [r1(eh * 0.72), null], [r1(eh * 0.56), null], "Шугам", { d: 0, fixN: "Эргүүлж тавих", repN: "Ир солих" })] },
    ...[1, -1].map((s, i) => ({ k: "eb" + (i + 1), cls: "eb", n: "Захын хошуу (end bit)", ru: "угловой нож отвала", info: "Далавчны доод буланд суусан цутгамал хошуу: хутганы хамгийн их элэгддэг хэсэг.",
      dep: ["bld"], dir: [0.9, -0.1, s * 0.7],
      checks: [num("w", "Хошууны үлдсэн өндөр", "мм", 240, [170, null], null, "Шугам", { d: 0, repN: "Хошуу солих" })] })),
    ...[1, -1].map((s, i) => ({ k: "pa" + (i + 1), n: `Түлхэх цацраг (${s > 0 ? "баруун" : "зүүн"})`, ru: "толкающий брус",
      info: "Хутгыг явах ангийн трунионтой холбож түлхэх хүчийг дамжуулна; хазайлгах цилиндрийн чихтэй.", dep: [],
      dir: [0.5, 0.35, s * 0.9], tool: "Кран, дүүжлүүр",
      checks: [num("trun", "Трунионы холхивчийн завсар", "мм", 0.8, [0.3, 1.5], [0.3, 3.0], "Щуп", { d: 1, fixN: "Шим тохируулах", repN: "Холхивч солих" })] })),
    ...(S.tilt2 ? [] : [{ k: "trb", n: "Хазайлгах тулгуур (зүүн)", ru: "раскос отвала", info: "Зүүн түлхэх цацраг ба хутганы дээд буланг холбох эрэгт тулгуур: уртыг нь өөрчилж хутганы зүсэх өнцгийг тохируулна.",
      dep: ["bld"],
      dir: [0.4, 0.5, -0.6], checks: [go("thr", "Эрэг, хурууны элэгдэл", "Нүдэн үзлэг", { fix: true, fixN: "Цэвэрлэж, тослох", repN: "Тулгуур солих" })] }]),
    { k: "rbm", n: R.n > 1 ? "Сэтэрчийн хүрээ ба цацраг (3 шүдтэй)" : "Сэтэрчийн хүрээ ба цацраг (1 шүдтэй)", ru: "рама и балка рыхлителя",
      info: "Параллелограмм холбоос: сэтэрчийг өргөж буулгахад шүдний өнцгийг тогтвортой барина. Цацрагт шүд хуруугаар бэхлэгдэнэ.", dep: [], dir: [-0.9, 0.45, 0], tool: "Кран, дүүжлүүр",
      checks: [ndt("crack", "Ан цав (цацраг, чих)", "Соронзон нунтгийн НК", { fixN: "Гагнаж засах" }), num("pin", "Холбоосын хурууны завсар", "мм", 0.6, [0.2, 1.2], [0.2, 2.5], "Щуп", { d: 1, fixN: "Втулк солих" })] },
    ...SH.map((k, i) => ({ k, cls: "sh", n: "Сэтэрчийн шүд", ru: "стойка (зуб) рыхлителя", info: "Цацрагийн үүрэнд хуруугаар бэхлэгдсэн шүд ба солигддог хошуу, хамгаалалт: хатуу чулуулаг, хөлдүү хөрсийг хагална.",
      dep: ["rbm"],
      dir: [-0.6, -0.1, (i - (R.n - 1) / 2) * 0.5], checks: [num("tip", "Хошууны үлдсэн урт", "мм", R.n > 1 ? 330 : 420, [R.n > 1 ? 220 : 280, null], null, "Шугам", { d: 0, repN: "Хошуу солих" })] })),
    { k: "cab", crit: true, n: "ROPS/FOPS бүхээг", ru: "кабина ROPS/FOPS", info: "Онхолдох ба унах зүйлээс хамгаалах хүрээтэй, даралттай агаартай бүхээг. ROPS-ийг гагнах, өрөмдөхийг хориглоно.", dep: [], dir: [0,
      1.4, 0],
      tool: { s: "Кран, 4 салаа дүүжлүүр", b: "Кран, 4 салаа дүүжлүүр" }, fit: "ROPS-ийн боолтыг шинээр, заасан моментоор чангална",
      checks: [ndt("crack", "ROPS-ийн хүрээний ан цав, хэв гажилт", "Соронзон нунтгийн НК", { repN: "ROPS солих" }), num("tq", "ROPS бэхэлгээний боолтын момент", "Н·м", 1100, [1050, 1150], null, "Момент түлхүүр",
        { d: 0, on: "build", repN: "Боолт солих" })] },
    { k: "sea", crit: true, n: "Суудал ба хамгаалах бүс", ru: "сиденье и ремень безопасности", info: "Пүршин суудал ба 76 мм-ийн хамгаалах бүс: ROPS зөвхөн бүс зүүсэн үед л хамгаална.", dep: ["cab"], dir: [0, 0.9, 0.3],
      checks: [go("belt", "Хамгаалах бүсний оосор, түгжээ", "Нүдэн үзлэг, татах туршилт", { repN: "Бүс солих" })] },
    { k: "stp", n: "Шат, бариул, хашлага", ru: "ступени и поручни", info: "Гурван цэгийн холбоотой гарах, буух шат, далавчны хашлага: шавар, мөсийг цэвэрлэж байх ёстой.", dep: [], dir: [0, 0.3, -0.7],
      checks: [go("rail", "Бэхэлгээ, гулсахаас хамгаалах гадаргуу", "Нүдэн үзлэг", { fix: true, fixN: "Засварлах" })] },
    { k: "mir", n: "Толь", ru: "зеркала заднего вида", info: "Бүхээгийн хоёр талын толь: сэтэрч, гинжний орчмыг харуулна.", dep: ["cab"], dir: [0.3, 0.3, 0],
      checks: [go("mir", "Толь, бэхэлгээ", "Нүдэн үзлэг", { fix: true, fixN: "Тохируулах" })] },
    { k: "fex", n: "Гал унтраагуур", ru: "огнетушитель", info: "Далавч дээрх нунтаг гал унтраагуур: манометр ногоон бүсэд, лац бүтэн байх ёстой.", dep: [], dir: [-0.2, 0.4, -0.5],
      checks: [go("p", "Манометрийн заалт, лац", "Нүдэн үзлэг", { repN: "Цэнэглэх / солих" })] },
  ];
}

/* ======================= лаборатори ======================= */
const SOIL = {
  firm: { n: "Нягт шавранцар", phi: 0.9, K: 0.025, f: 0.04 },
  loose: { n: "Сул элс, хайрга", phi: 0.6, K: 0.05, f: 0.08 },
  rock: { n: "Сэтэрчээр хагалсан чулуулаг", phi: 0.55, K: 0.02, f: 0.05 },
};
const PRM = {
  d8: { m: [30, 50, 0.5], b: [0.51, 0.91, 0.01], L: [2.8, 3.6, 0.05], P: [180, 320, 5] },
  pr776: { m: [55, 90, 0.5], b: [0.61, 1.01, 0.01], L: [3.5, 4.5, 0.05], P: [450, 650, 5] },
};

function lab(X, mode) {
  const SG = window.SGPro, KA = window.SGProAsm;
  if (!SG || !SG.view || !KA) throw new Error("3D үзүүлэгч ачаалагдсангүй");
  const S = SPEC[mode], d8 = !S.hs;
  const TITLE = `Гинжит бульдозер ${S.nm}: задлах · хэмжих · угсрах`;
  const V = SG.view(X, { title: TITLE, bg: ["#a7b6c2", "#36414d"], pattern: SG.pattern && SG.pattern.blueprint });
  const T = V.THREE, K = kit(V), MT = mats(V, S), MIR = new T.Matrix4().makeScale(1, 1, -1);
  const D = derive(S), H = helpers(K, MT), BL = blade(S), TK = trackKit(K, S, trackPath(D.C));
  const trackObjs = (z) => [V.inst(TK.gS, MT.track, TK.mats(z)), V.inst(TK.gR, MT.rail, TK.mats(z))];
  const c = { K, MT, S, D, H, BL, MIR, trackObjs };
  const FILL = Object.assign({}, fillUC(c), fillFrame(c), fillEng(c), fillDrive(c), fillHyd(c), fillElec(c), fillEquip(c));
  const FK = Object.keys(FILL);

  /* ---- туслахууд ---- */
  const labels = [];
  const label = (text, parent, pos, o = {}) => { const a = new T.Object3D(); a.position.set(pos[0], pos[1], pos[2]); parent.add(a);
    const l = V.label(text, a, Object.assign({ group: "wl", size: 0.09, off: [0, 0.4, 0] }, o)); labels.push(l); return l; };
  const labelW = (text, obj, w, o) => { if (!obj) return null; obj.updateMatrixWorld(true); const p = obj.worldToLocal(new T.Vector3(w[0], w[1], w[2])); return label(text, obj, [p.x, p.y, p.z], o); };
  const pick0 = (g) => { g.traverse((m) => { m.userData.noPick = true; m.userData.noGhost = true; m.userData.noBounds = true; }); return g; };
  const build = (name, keys) => {
    const b = new K.Bag(), ex = [];
    for (const k of keys) { const f = FILL[k]; if (!f) continue; const r = f(b); if (Array.isArray(r)) ex.push(...r); }
    return K.grp(b, name, ex);
  };
  const vis = (name, fill, pos) => { const b = new K.Bag(); fill(b); const g = new T.Group(); g.name = name; b.bake(g); if (pos) g.position.set(pos[0], pos[1], pos[2]); g.visible = false; return pick0(g); };
  /* ажлын байрын суурь: тухайн байрын эд анги (ба absorb, loose)-аас бусад бүх FILL. FILL-ийг «аль ажлын байрт алгасагдах» гэсэн
     тэмдгээр бүлэглэж, бүлэг бүрийг нэг удаа нэгтгээд геометрийг нь бүх суурьт хуваалцана (машиныг 6 удаа биш ≈2 удаа барина);
     нэмэлт объект буцаадаг FILL (гинж — InstancedMesh) суурь бүрт шинээр үүснэ */
  const skipOf = (s) => new Set([...s.parts.filter((p) => !p.op && !p.fixed).map((p) => p.k), ...Object.values(s.absorb || {}).flat(), ...(s.loose || [])]);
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
  function makeParts(s, g, o) {
    const fx = s.parts.find((p) => p.fixed), own = s.parts.filter((p) => !p.op && !p.fixed).map((p) => p.k), AB = s.absorb || {}, LO = s.loose || [], P = {};
    P[fx.k] = K.grp(null, fx.k, baseOf(s));
    P[fx.k].traverse((m) => { if (m.isMesh && m.material === MT.shell) m.userData.shellBase = true; });
    for (const k of own) P[k] = build(k, [k, ...(AB[k] || [])]);
    o.LO = {};
    for (const k of LO) { const q = build(k, [k]); q.userData.z0 = q.position.z; o.LO[k] = q; g.add(pick0(q)); }
    return P;
  }

  /* ---- ажилбарын дүрслэл ---- */
  const B8 = S.bbx, bby = S.fdrY + 0.05, DSW = [B8[1] + 0.03, bby + B8[4] * 0.55, (B8[2] + B8[3]) / 2];
  const xbI = S.idF[0] - S.idF[2] - 0.04, ymR = (S.rf[2] + S.rf[3]) / 2;
  const trayF = (w, d) => (b) => { b.add(MT.tool, K.rbox(w, 0.12, d, 0.02).translate(0, 0.06, 0)); b.add(MT.black, K.box(w - 0.08, 0.01, d - 0.08).translate(0, 0.11, 0));
    b.add(MT.black, K.tube([[w * 0.25, 0.11, 0], [w * 0.4, 0.3, 0.05], [w * 0.45, 0.5, 0.08]], 0.025, 12, 6)); };
  const lockF = (b) => { b.add(MT.red, K.rbox(0.035, 0.08, 0.07, 0.01).translate(0.05, -0.06, 0)); b.add(MT.chrome, K.torus(0.025, 0.007, 6, 14, Math.PI).rotateY(Math.PI / 2).translate(0.05, -0.02, 0));
    b.add(MT.red, K.box(0.006, 0.17, 0.11).translate(0.07, -0.22, 0)); b.add(MT.lamp, K.box(0.007, 0.09, 0.08).translate(0.072, -0.2, 0)); };
  const blocksF = (list) => (b) => { for (const [x, z, w, h, d] of list) { const n = Math.max(1, Math.round(h / 0.15)), hh = h / n;
    for (let i = 0; i < n; i++) b.add(MT.wood, K.box(i % 2 ? d : w, hh * 0.94, i % 2 ? w : d).translate(x, hh * (i + 0.5), z)); } };
  const hookF = (eyes, len = 2.4) => (b) => {
    b.add(MT.amber, K.rbox(0.3, 0.28, 0.16, 0.03).translate(0, 0.35, 0)); b.add(MT.steel, K.cyl(0.015, 0.015, len, 8).translate(0, 0.49 + len / 2, 0));
    b.add(MT.amber, K.torus(0.09, 0.025, 8, 18, Math.PI * 1.5).rotateZ(Math.PI * 0.75).translate(0, 0.12, 0));
    for (const e of eyes) b.add(MT.steel, K.rodG([0, 0.04, 0], e, 0.01, 0.01, 6));
  };
  function gaugeG(p, nz = 1) {
    const g = vis("gauge", (b) => { b.add(MT.black, K.cylZ(0.075, 0.035, 24)); b.add(MT.lamp, K.cylZ(0.064, 0.005, 24).translate(0, 0, nz * 0.019));
      b.add(MT.steel, K.cyl(0.012, 0.012, 0.12, 8).translate(0, -0.13, 0)); b.add(MT.hyd, K.tube([[0, -0.19, 0], [0.04, -0.32, nz * 0.03], [0.02, -0.45, 0]], 0.01, 10, 6)); }, p);
    const nb = new K.Bag(); nb.add(MT.red, K.box(0.006, 0.055, 0.004).translate(0, 0.024, 0)); const nd = new T.Group(); nb.bake(nd); nd.position.z = nz * 0.024; g.add(pick0(nd));
    g.userData.needle = nd; return g;
  }
  function meterG(p) {
    const [bx0, bx1, bz0, bz1, bh] = B8, zw = (bz1 - bz0) / 2 - 0.03, ty = bby + 0.04 + bh - 0.12 + 0.03, x = (bx0 + bx1) / 2, z0 = bz0 + 0.02 + zw / 2;
    const g = vis("meter", (b) => { b.add(MT.amber, K.rbox(0.1, 0.17, 0.04, 0.012)); b.add(MT.black, K.box(0.07, 0.05, 0.006).translate(0, 0.04, -0.021));
      b.add(MT.black, K.cylZ(0.02, 0.01, 14).translate(0, -0.03, -0.021));
      H.hose(b, [[-0.03, -0.085, 0], [-0.05, -0.2, -0.05], [x + 0.15 - p[0], ty - p[1] + 0.1, z0 - p[2]], [x + 0.15 - p[0], ty - p[1], z0 - p[2]]], 0.005, MT.red);
      H.hose(b, [[0.03, -0.085, 0], [0.05, -0.22, -0.04], [x - 0.15 - p[0], ty - p[1] + 0.1, z0 - p[2]], [x - 0.15 - p[0], ty - p[1], z0 - p[2]]], 0.005, MT.black); }, p);
    g.userData.y0 = p[1]; return g;
  }
  const VIS = {
    A(g, P, o) {
      const gx = xbI - 0.28, z = D.Z + S.rf[4] / 2 + 0.08, wb = new K.Bag();
      wb.add(MT.red, K.box(0.42, 0.05, 0.02).translate(0.23, 0, 0)); wb.add(MT.steel, K.torus(0.035, 0.012, 6, 16));
      const inner = new T.Group(); wb.bake(inner); const w = new T.Group(); w.name = "wrench"; w.add(inner); w.userData.inner = inner; w.position.set(gx, ymR, z); w.visible = false; g.add(pick0(w)); o.wrench = w;
      o.blocks = vis("blocks", blocksF([[S.rail[1] - 0.7, 0, 0.45, S.rail[2] - 0.05, 0.9], [S.cx[0] + 0.35, 0, 0.45, S.cy[0] - 0.03, 0.9]])); g.add(o.blocks);
      // хэмжээсийн шугам: L ба b
      const xa = S.idR ? S.idR[0] : D.RX[0] - S.ro[3], xb = S.idF[0], zL = D.Z + S.b / 2 + 0.35, xw = S.idF[0] + S.idF[2] + 0.35, db = new K.Bag();
      db.add(MT.dim, K.box(xb - xa, 0.012, 0.025).translate((xa + xb) / 2, 0.012, zL));
      for (const x of [xa, xb]) db.add(MT.dim, K.box(0.025, 0.012, 0.42).translate(x, 0.012, zL - 0.17));
      db.add(MT.dim, K.box(0.025, 0.012, S.b).translate(xw, 0.012, D.Z)); for (const zz of [D.Z - S.b / 2, D.Z + S.b / 2]) db.add(MT.dim, K.box(0.22, 0.012, 0.025).translate(xw, 0.012, zz));
      const dg = new T.Group(); dg.name = "dim"; db.bake(dg); g.add(pick0(dg)); o.dim = dg;
      o.lblL = label("L", dg, [(xa + xb) / 2 - 0.4, 0.02, zL], { group: "dim", bg: "#7a5a06", prio: 4, off: [0, 0.25, 0.3] });
      o.lblB = label("b", dg, [xw, 0.02, D.Z + S.b / 2], { group: "dim", bg: "#7a5a06", prio: 4, off: [0.45, 0.3, 0.3] });
      updDim();
    },
    B(g, P, o) {
      o.lock = vis("lock", lockF, DSW); g.add(o.lock);
      o.trayX = (S.en[0] + S.en[1]) / 2 + 0.3; o.tray = vis("tray", trayF(1.2, Math.min(1.0, S.G - S.b - 0.3)), [o.trayX, 0, 0]); g.add(o.tray);
      const [x0, x1, yb] = S.en, xc = (x0 + x1) / 2, hy = S.hood[2] + 1.1, ey = yb + 0.97 - hy;
      o.hook = vis("hook", hookF([[x0 + 0.3 - xc, ey, 0.12], [x0 + 0.3 - xc, ey, -0.12], [x1 - 0.3 - xc, ey, 0.12], [x1 - 0.3 - xc, ey, -0.12]]), [xc, hy, 0]); g.add(o.hook);
      o.hookY = hy; o.hp = P.eng; o.hpY = P.eng.position.y;
    },
    C(g, P, o) {
      o.lock = vis("lock", lockF, DSW); g.add(o.lock);
      o.trayX = (S.cx[0] + S.cx[1]) / 2; o.tray = vis("tray", trayF(1.1, Math.min(1.0, S.G - S.b - 0.3)), [o.trayX, 0, 0]); g.add(o.tray);
      if (!d8) { o.gauge = gaugeG([S.cx[1] - 0.35, S.cy[1] - 0.25, S.cz + 0.08]); g.add(o.gauge); }
    },
    D(g, P, o) {
      const [hx0, hx1, , hz1, hh] = S.htk;
      o.gauge = gaugeG([(hx0 + hx1) / 2 + 0.22, S.fdrY + 0.035 + hh * 0.55, hz1 + 0.06]); g.add(o.gauge);
      o.tag = vis("tag", (b) => { b.add(MT.red, K.box(0.12, 0.2, 0.006)); b.add(MT.lamp, K.box(0.09, 0.08, 0.008).translate(0, 0.03, 0)); b.add(MT.black, K.cyl(0.004, 0.004, 0.08, 6).translate(0, 0.14, 0)); },
        [S.cab[1] - 0.06, S.plat + 1.0, S.cab[3] + 0.04]); g.add(o.tag);
    },
    E(g, P, o) {
      o.lock = vis("lock", lockF, DSW); g.add(o.lock);
      o.meter = meterG([B8[1] + 0.16, bby + 0.35, (B8[2] + B8[3]) / 2 - 0.1]); g.add(o.meter);
    },
    F(g, P, o) {
      const R = S.rip, by = S.bl.y, yb2 = (R.lo + R.top) / 2 - 0.05 - (R.top - R.lo + 0.32) / 2;
      o.blocks = vis("blocks", blocksF([[S.bl.x - 0.15, BL.Wc / 3, 0.4, by - 0.01, 0.5], [S.bl.x - 0.15, -BL.Wc / 3, 0.4, by - 0.01, 0.5],
        [R.x, Math.max(0.25, R.bw / 2 - 0.2), 0.36, yb2 - 0.02, 0.36], [R.x, -Math.max(0.25, R.bw / 2 - 0.2), 0.36, yb2 - 0.02, 0.36]])); g.add(o.blocks);
      const [k0, k1, top, kh] = S.cab, xm = (k0 + k1) / 2, hy = top + 1.25, ey = top - hy;
      o.hook = vis("hook", hookF([[k0 + 0.1 - xm, ey, kh - 0.1], [k0 + 0.1 - xm, ey, -kh + 0.1], [k1 - 0.1 - xm, ey, kh - 0.1], [k1 - 0.1 - xm, ey, -kh + 0.1]]), [xm, hy, 0]); g.add(o.hook);
      o.hookY = hy; o.hp = P.cab; o.hpY = P.cab.position.y;
    },
  };
  const O = {};
  const lockRun = (o, t) => { if (o && o.lock) { o.lock.visible = t > 0.01; o.lock.scale.setScalar(Math.max(0.01, t)); } };
  const trayRun = (o, t) => { if (o && o.tray) { o.tray.visible = t > 0.01; o.tray.position.x = o.trayX + (1 - t) * 1.4; } };
  const gaugeRun = (o, t) => { if (o && o.gauge) { o.gauge.visible = t > 0.01; o.gauge.userData.needle.rotation.z = 2.2 - 4.4 * (1 - 0.97 * t); } };
  const growRun = (b, t) => { if (b) { b.visible = t > 0.01; b.scale.y = Math.max(0.01, t); } };
  const opRun = {
    tens: (t) => { const w = O.A && O.A.wrench; if (w) { w.visible = t > 0.01; w.userData.inner.rotation.z = -t * 1.8; } },
    crib: (t) => growRun(O.A && O.A.blocks, t), bblk: (t) => growRun(O.F && O.F.blocks, t),
    loto_b: (t) => lockRun(O.B, t), lock_c: (t) => lockRun(O.C, t), loto: (t) => lockRun(O.E, t),
    drn: (t) => trayRun(O.B, t), dr_c: (t) => trayRun(O.C, t),
    hoist: (t) => { if (O.B) O.B.hookT = t; }, sling: (t) => { if (O.F) O.F.hookT = t; },
    trk_c: (t) => { const o = O.C; if (!o || !o.LO) return; for (const [k, s] of [["trk", 1], ["trkL", -1]]) { const q = o.LO[k]; if (q) q.position.z = q.userData.z0 + s * 0.9 * t; } },
    hsp: (t) => gaugeRun(O.C, t), prl: (t) => gaugeRun(O.D, t),
    low: (t) => { const o = O.D; if (o && o.tag) { o.tag.visible = t > 0.01; o.tag.scale.setScalar(Math.max(0.01, t)); } },
    vchk: (t) => { const o = O.E; if (o && o.meter) { o.meter.visible = t > 0.01; o.meter.position.y = o.meter.userData.y0 + (1 - t) * 0.4; } },
  };

  /* ---- шошго ---- */
  const mid = Math.ceil(D.RX.length / 2), RXm = D.RX[mid - 1];
  const LBL = {
    A(P) {
      labelW("Гинж", P.trk, [S.idF[0] - 0.9, S.idF[1] + S.idF[2] + S.TH, D.Z + S.b / 2], { off: [0, 0.35, 0.25] });
      labelW(S.elev ? "Өргөгдсөн хөтлөх од" : "Хөтлөх од", P.spr, [S.spr[0], S.spr[1] + S.spr[2], D.Z + 0.1], { off: [-0.25, 0.45, 0.3] });
      labelW("Чиглүүлэх дугуй", P.idf, [S.idF[0] + 0.2, S.idF[1], D.Z + 0.25], { off: [0.35, 0.4, 0.3] });
      labelW("Тулгуур бул", P["ro" + mid], [RXm, D.RY - 0.1, D.Z + 0.25], { off: [0, -0.5, 0.3] });
      labelW("Татлагын пүрш", P.rec, [xbI - 0.5, ymR, D.Z + 0.1], { off: [0.1, 0.4, 0.45] });
      if (S.bog) labelW("Тэнцвэржүүлэгч тэрэг", P.bg2, [(D.RX[2] + D.RX[3]) / 2, D.RY + 0.1, D.Z + 0.3], { off: [0, -0.55, 0.4] });
      else labelW("Дэмжих бул", P.ca1, [D.CA[0][0], D.CA[0][1], D.Z + 0.2], { off: [0, 0.4, 0.3] });
      labelW("Хутга", P.frame, [S.bl.x, S.bl.y + S.bl.H, 0.5], { off: [0.35, 0.4, 0] });
      labelW("Сэтэрч", P.frame, [S.rip.x, S.rip.top + 0.3, 0.3], { off: [-0.35, 0.45, 0] });
      labelW("ROPS бүхээг", P.frame, [(S.cab[0] + S.cab[1]) / 2, S.cab[2], 0.4], { off: [0, 0.4, 0] });
    },
    B(P) {
      const [x0, x1, yb, w] = S.en, xc = (x0 + x1) / 2;
      labelW("Дизель хөдөлгүүр", P.eng, [xc, yb + 0.6, w], { off: [0.2, 0.5, 0.45] }); labelW("Турбо цэнэглэгч", P.tur, [x0 + 0.4, yb + 0.9, d8 ? w + 0.12 : 0.36], { off: [-0.2, 0.45, 0.35] });
      labelW("Радиатор", P.rad, [S.rad[0], S.rad[2], S.rad[3]], { off: [0.35, 0.45, 0.2] }); labelW("Сэнс", P.fan, [S.fan[0], S.fan[1] + S.fan[2], 0.2], { off: [0.1, 0.45, 0.35] });
      labelW("Агаар шүүгч", P.acl, [S.pre[0], S.hood[2] - 0.2, S.pre[1]], { off: [0.25, 0.5, 0.3] }); labelW("Яндан", P.stk, [S.stack[0], S.stack[2], S.stack[1]], { off: [0, 0.35, 0] });
      labelW("Түлшний сав", P.ftk, [(S.ftk[0] + S.ftk[1]) / 2, S.ftk[3], S.ftk[4]], { off: [-0.2, 0.4, 0.3] }); labelW("Хөдөлгүүрийн таг", P.hood, [S.hood[0] + 0.5, S.hood[2], S.hood[3]], { off: [0, 0.45, 0.2] });
    },
    C(P) {
      labelW("Бортын редуктор", P.fd1, [S.spr[0], S.elev ? (S.spr[1] + S.xs) / 2 : S.spr[1] - 0.3, D.Z - 0.2], { off: [-0.3, -0.35, 0.5] });
      if (d8) {
        labelW("Гидротрансформатор", P.tc, [(S.tc[0] + S.tc[1]) / 2, S.tc[2] + S.tc[3], 0.2], { off: [0.25, 0.5, 0.3] }); labelW("Хурдны хайрцаг (powershift)", P.trn, [S.trn[0] + 0.2, S.trn[3], 0.2], { off: [-0.3,
          0.55, 0.3] });
        labelW("Конусан араа", P.bev, [S.spr[0], S.xs + 0.3, 0.15], { off: [0.1, 0.5, 0.35] }); labelW("Эргэлтийн муфт, тоормос", P.sb1, [S.spr[0], S.xs - 0.25, S.sbz], { off: [0.2, -0.5, 0.5] });
        labelW("Кардан гол", P.dsh, [S.tc[0] - 0.5, S.trn[3] - 0.08, 0], { off: [0, 0.45, 0.4] });
      } else {
        labelW("Насосны хайрцаг", P.pto, [(S.pto[0] + S.pto[1]) / 2, S.pto[2] + 0.28, 0.45], { off: [0.25, 0.5, 0.3] }); labelW("Явах ангийн насос", P.hp1, [S.pto[0] - 0.3, S.pto[2], 0.4], { off: [-0.2, 0.45, 0.4] });
        labelW("Гидромотор", P.hm1, [S.spr[0], S.spr[1] + 0.15, S.cz - 0.25], { off: [0.25, 0.45, 0.4] }); labelW("Өндөр даралтын хоолой", P.hl1, [S.spr[0] + 0.7, S.cy[0] + 0.3, 0.55], { off: [0.2, -0.45, 0.45] });
        labelW("Зогсоолын тоормос", P.pbk, [S.spr[0], S.spr[1] + 0.17, S.cz - 0.48], { off: [-0.1, 0.55, 0.2] });
      }
    },
    D(P) {
      labelW("Хутга өргөх цилиндр", P.lc1, BL.lift(1), { off: [0.2, 0.45, 0.35] }); labelW("Хазайлгах цилиндр", P.tc1, BL.tilt(1), { off: [0.3, -0.35, 0.45] });
      labelW("Сэтэрч өргөх цилиндр", P.rl1, [S.rip.m - 0.3, S.rip.top + 0.05, S.rip.zl], { off: [-0.2, 0.45, 0.35] }); labelW("Гол хуваарилагч", P.mcv, [S.mcv[0], S.mcv[2] + 0.12, S.mcv[3]], { off: [0, 0.5, 0.4] });
      labelW("Гидравлик сав", P.htk, [(S.htk[0] + S.htk[1]) / 2, S.fdrY + S.htk[4], S.htk[3]], { off: [0.1, 0.45, 0.3] }); labelW("Насос", P.ipm, S.ipm, { off: [0.2, -0.4, 0.45] });
    },
    E(P) {
      const [x0, x1, yb, w] = S.en;
      labelW("Аккумулятор", P.bt1, [(B8[0] + B8[1]) / 2, bby + B8[4] - 0.1, B8[2] + 0.1], { off: [0, 0.45, -0.3] }); labelW("Гол таслуур", P.dsw, DSW, { off: [0.3, 0.35, -0.25] });
      labelW("Генератор", P.alt, [x1 - 0.14, yb + 0.55, -w - 0.12], { off: [0.15, 0.4, -0.35] }); labelW("Стартер", P.stm, [x0 + 0.42, yb + 0.12, -w - 0.12], { off: [-0.1, -0.4, -0.35] });
      labelW("Хөдөлгүүрийн хянагч", P.ecm, [(x0 + x1) / 2 + 0.15, yb + 0.36, -w - 0.08], { off: [0, 0.5, -0.35] }); labelW("Ажлын гэрэл", P.lfr, [S.guard[0] + 0.1, S.guard[2] + 0.1, S.guard[3] - 0.15], { off: [0.3,
        0.35, 0.2] });
      labelW("Маяк", P.bcn, [S.cab[0] + 0.38, S.cab[2] + 0.2, -S.cab[3] + 0.3], { off: [0, 0.35, 0] }); labelW("Арын камер", P.cam, [S.ftk[0] + 0.06, S.ftk[3] + 0.07, -0.25], { off: [-0.3, 0.35, 0] });
    },
    F(P) {
      labelW(S.bl.t === "u" ? "U хутга" : "SU хутга", P.bld, [S.bl.x - 0.2, S.bl.y + S.bl.H, 0.4], { off: [0.3, 0.45, 0] }); labelW("Зүсэх ир", P.edg, [S.bl.x, S.bl.y + 0.1, 0.8], { off: [0.35, -0.3, 0.3] });
      labelW("Түлхэх цацраг", P.pa1, [(S.trun[0] + BL.arm(1)[0]) / 2, (S.trun[1] + BL.arm(1)[1]) / 2, S.trun[2]], { off: [0, -0.4, 0.45] });
      labelW("Сэтэрч", P.rbm, [S.rip.x, S.rip.top + 0.2, 0.2], { off: [-0.35, 0.45, 0.2] }); labelW("Сэтэрчийн шүд", P.sh1, [S.rip.x + 0.1, 0.3, BL.shz(0)], { off: [-0.3, -0.3, 0.4] });
      labelW("ROPS бүхээг", P.cab, [(S.cab[0] + S.cab[1]) / 2, S.cab[2], S.cab[3]], { off: [0, 0.45, 0.2] }); labelW("Шат, хашлага", P.stp, [S.fdr[0] + 0.3, S.fdrY + 0.45, -S.fdr[3]], { off: [-0.2, 0.4, -0.3] });
    },
  };

  /* ---- ажлын байр, харагдац ---- */
  const X0 = S.rip.x - 0.4, X1 = S.bl.x + 0.15, YT = S.cab[2] + 0.2, WZ = Math.max(S.bl.W / 2, D.Z + S.b / 2), CXM = (X0 + X1) / 2, HL = (X1 - X0) / 2;
  const AREA = { x: [X0 - 0.2, X1 + 0.2], z: [WZ + 0.7, WZ + 5.4] };
  const vAll = { k: "all", n: "Бульдозер", c: [CXM, YT / 2, 0], h: [HL, YT / 2, WZ], dir: [0.75, 0.42, 1] };
  const vEx = (c, h, dir = [0.4, 0.6, 1]) => ({ k: "ex", n: "Задаргаа", c, h, dir });
  const XR = S.idR ? S.idR[0] - S.idR[2] : S.spr[0] - S.spr[2];
  const mk = (sk) => (g) => { const s = SCOPES.find((q) => q.k === sk), o = (O[sk] = {}), P = makeParts(s, g, o); try { VIS[sk](g, P, o); LBL[sk](P); } catch (err) { console.error(err); } return P; };
  const SCOPES = [
    { k: "A", n: "Рам, явах анги", dir: [0.2, 0.3, 1], area: AREA, make: mk("A"), parts: partsA(S),
      views: [vAll, { k: "uc", n: "Явах анги", c: [(S.idF[0] + XR) / 2, 0.7, D.Z], h: [(S.idF[0] - XR) / 2 + 0.45, 0.75, 0.5], dir: [0.12, 0.28, 1] },
        { k: "spr", n: "Хөтлөх од", c: [S.spr[0], S.spr[1], D.Z], h: [S.spr[2] + 0.35, S.spr[2] + 0.3, 0.45], dir: [-0.45, 0.3, 1] },
        { k: "idl", n: "Чиглүүлэх дугуй, татлага", c: [S.idF[0] - 0.45, S.idF[1], D.Z], h: [0.95, 0.55, 0.45], dir: [0.5, 0.3, 1] },
        vEx([CXM + 0.3, 1.3, D.Z + 1.0], [HL, 1.6, 2.2], [0.3, 0.55, 1])] },
    { k: "B", n: "Хөдөлгүүр, хөргөлт", dir: [0.55, 0.6, 1], area: AREA, make: mk("B"), parts: partsB(S),
      views: [{ k: "bay", n: "Хөдөлгүүрийн тасалгаа", c: [(S.en[0] + S.guard[1]) / 2, (S.en[2] + S.hood[2]) / 2, 0], h: [(S.guard[1] - S.en[0]) / 2 + 0.2, (S.hood[2] - S.en[2]) / 2 + 0.55, S.hood[3] + 0.3],
        dir: [0.55, 0.6, 1] },
        { k: "eng", n: "Хөдөлгүүр", c: [(S.en[0] + S.en[1]) / 2, S.en[2] + 0.45, 0], h: [(S.en[1] - S.en[0]) / 2 + 0.15, 0.65, S.en[3] + 0.35], dir: [0.3, 0.5, 1] },
        { k: "cool", n: "Радиатор, сэнс", c: [S.rad[0] - 0.2, (S.rad[1] + S.rad[2]) / 2, 0], h: [0.6, (S.rad[2] - S.rad[1]) / 2 + 0.2, S.rad[3] + 0.2], dir: [1, 0.45, 0.65] },
        vAll, vEx([S.en[0] + 0.6, S.hood[2], 0.6], [HL * 0.7, 1.7, WZ + 0.4], [0.5, 0.6, 1])] },
    { k: "C", n: d8 ? "Дамжуулга (гидромеханик)" : "Дамжуулга (гидростатик)", dir: [-0.5, 0.55, 1], area: AREA, make: mk("C"), parts: partsC(S),
      absorb: { fd1: ["spr"], fd2: ["sprL"] }, loose: ["trk", "trkL"],
      views: [{ k: "case", n: "Арын их бие", c: [(S.cx[0] + S.cx[1]) / 2, (S.cy[0] + S.cy[1]) / 2, 0], h: [(S.cx[1] - S.cx[0]) / 2 + 0.6, (S.cy[1] - S.cy[0]) / 2 + 0.45, D.Z + 0.3], dir: [-0.5, 0.55, 1] },
        d8 ? { k: "front", n: "Гидротрансформатор", c: [(S.tc[0] + S.tc[1]) / 2 - 0.2, S.tc[2], 0], h: [0.9, 0.6, 0.7], dir: [0.25, 0.45, 1] }
          : { k: "front", n: "Насосны хайрцаг", c: [(S.pto[0] + S.pto[1]) / 2 - 0.25, S.pto[2], 0], h: [0.9, 0.6, 0.7], dir: [0.25, 0.45, 1] },
        { k: "fd", n: "Бортын редуктор", c: [S.spr[0], S.spr[1] - 0.15, D.Z - 0.35], h: [0.85, 0.8, 0.65], dir: [-0.3, 0.3, 1] },
        vAll, vEx([CXM - 0.4, 1.4, 0.8], [HL * 0.8, 1.6, WZ + 0.6], [-0.35, 0.6, 1])] },
    { k: "D", n: "Гидравлик систем", dir: [0.6, 0.55, 1], area: AREA, make: mk("D"), parts: partsD(S),
      views: [{ k: "hyd", n: "Гидравлик", c: [CXM, 1.3, 0], h: [HL, 1.4, WZ], dir: [0.6, 0.55, 1] },
        { k: "blade", n: "Хутганы цилиндр", c: [S.liftB[0] + 0.25, S.liftB[1] - 0.55, 0], h: [1.15, 1.05, S.bl.W / 2 + 0.1], dir: [0.9, 0.45, 0.8] },
        { k: "rip", n: "Сэтэрчийн цилиндр", c: [S.rip.m - 0.5, (S.rip.lo + S.rip.top) / 2, 0], h: [0.95, 0.75, 1.0], dir: [-0.9, 0.45, 0.8] },
        { k: "valve", n: "Хуваарилагч, сав", c: [(S.mcv[0] + S.htk[1]) / 2, (S.mcv[2] + S.fdrY) / 2 + 0.1, (S.mcv[3] + S.htk[3]) / 2], h: [0.9, 0.55, 0.75], dir: [0.3, 0.75, 1] },
        vEx([CXM, 1.5, 0.9], [HL, 1.7, WZ + 0.6])] },
    { k: "E", n: "Цахилгаан систем", dir: [0.45, 0.55, -1], area: AREA, make: mk("E"), parts: partsE(),
      views: [{ k: "elec", n: "Цахилгаан", c: [CXM + 0.4, YT / 2, 0], h: [HL * 0.85, YT / 2, WZ], dir: [0.45, 0.55, -1] },
        { k: "bat", n: "Аккумулятор, таслуур", c: [(B8[0] + B8[1]) / 2 + 0.1, bby + 0.25, (B8[2] + B8[3]) / 2], h: [0.6, 0.45, 0.55], dir: [0.3, 0.6, -1] },
        { k: "engs", n: "Генератор, стартер", c: [(S.en[0] + S.en[1]) / 2, S.en[2] + 0.35, -S.en[3]], h: [(S.en[1] - S.en[0]) / 2 + 0.1, 0.55, 0.5], dir: [0.15, 0.3, -1] },
        { k: "cab", n: "Бүхээг", c: [(S.cab[0] + S.cab[1]) / 2, S.plat + 0.9, 0], h: [(S.cab[1] - S.cab[0]) / 2 + 0.25, 0.95, S.cab[3] + 0.15], dir: [0.6, 0.5, 1] },
        vEx([CXM + 0.4, 1.6, -0.2], [HL, 1.8, WZ + 0.5], [0.4, 0.6, -1])] },
    { k: "F", n: "Хутга, сэтэрч, бүхээг", dir: [0.75, 0.42, 1], area: AREA, make: mk("F"), parts: partsF(S),
      views: [vAll, { k: "blade", n: "Хутга", c: [S.bl.x - 0.5, S.bl.y + S.bl.H / 2, 0], h: [0.9, S.bl.H / 2 + 0.25, S.bl.W / 2 + 0.1], dir: [1, 0.35, 0.55] },
        { k: "rip", n: "Сэтэрч", c: [S.rip.x + 0.4, (S.rip.top + 0.2) / 2 + 0.2, 0], h: [0.9, (S.rip.top + 0.6) / 2, Math.max(0.7, S.rip.bw / 2 + 0.2)], dir: [-0.9, 0.35, 0.7] },
        { k: "cab", n: "Бүхээг", c: [(S.cab[0] + S.cab[1]) / 2, (S.plat + S.cab[2]) / 2, 0], h: [(S.cab[1] - S.cab[0]) / 2 + 0.3, (S.cab[2] - S.plat) / 2 + 0.2, S.cab[3] + 0.3], dir: [0.6, 0.4, 1] },
        vEx([CXM, 1.7, 0.8], [HL + 0.3, 2.0, WZ + 0.6])] },
  ];
  for (const s of SCOPES) for (const p of s.parts) if (p.op && opRun[p.k]) p.run = opRun[p.k];

  /* ---- чадлын урсгал (байрлал л өөрчлөгдөнө) ---- */
  const FL = { g: null, sets: [], ph: 0 };
  {
    const [x0, x1, yb, w] = S.en, xc = (x0 + x1) / 2, ft = S.ftk, fp = [xc - 0.35, yb + 0.3, -w - 0.16], [sx, sy, sR] = S.spr, Z = D.Z;
    const fuel = [[[(ft[0] + ft[1]) / 2, (ft[2] + ft[3]) / 2, 0], [ft[1], ft[2] + 0.06, -0.5], [ft[1] + 0.4, S.rail[3] + 0.04, -S.rail[4]], [fp[0] - 0.4, S.rail[3] + 0.05, -S.rail[4]], fp,
      [xc, yb + 0.45, -w - 0.02], [xc, yb + 0.4, 0]]];
    const tail = (s, a) => [a, [sx, sy, s * (Z - 0.25)], [sx, sy, s * Z], [sx + sR * 0.6, sy - sR * 0.75, s * Z], [S.idF[0] - 0.3, S.TH * 0.5, s * Z]];
    let mech = [], hyd = [];
    if (d8) {
      const [t0, t1, ty] = S.tc, [n0, n1, ny0, ny1] = S.trn, ny = (ny0 + ny1) / 2, xs = S.xs;
      mech.push([[xc, yb + 0.4, 0], [x0, ty, 0], [(t0 + t1) / 2, ty, 0], [t0 - 0.08, ty, 0], [t0 - 0.45, ny1 - 0.08, 0], [n1 + 0.04, ny1 - 0.08, 0], [(n0 + n1) / 2, ny, 0], [n1, ny + 0.05, 0.12],
        [sx - 0.18, xs, 0.12], [sx, xs, 0]]);
      for (const s of [1, -1]) mech.push([[sx, xs, 0], [sx, xs, s * S.sbz], [sx, xs, s * (S.cz + 0.08)], ...tail(s, [sx, (sy + xs) / 2, s * (Z - 0.3)])]);
    } else {
      const [p0, p1, py] = S.pto, pm = (p0 + p1) / 2;
      mech.push([[xc, yb + 0.4, 0], [x0, py, 0], [pm, py, 0]]);
      for (const s of [1, -1]) {
        hyd.push([[pm, py, 0], [p0 - 0.22, py - 0.05, s * 0.27], [p0 - 0.33, py - 0.22, s * 0.27], [p0 - 0.6, py - 0.35, s * 0.32], [sx + 0.7, S.cy[0] + 0.3, s * 0.5], [sx + 0.22, sy + 0.1, s * (S.cz - 0.25)],
          [sx, sy, s * (S.cz - 0.25)]]);
        mech.push(tail(s, [sx, sy, s * (S.cz - 0.05)]).slice(0));
      }
    }
    const g = new T.Group(); g.name = "flow"; V.root.add(g); FL.g = g; g.visible = false;
    const geo = K.sphere(0.055, 10, 8);
    for (const [paths, col] of [[fuel, 0x22c55e], [mech, 0xa855f7], [hyd, 0xf97316]]) {
      if (!paths.length) continue;
      const P = paths.map((pts) => { const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]));
        const len = cum[cum.length - 1] || 1e-3; return { pts, cum, len, n: Math.max(3, Math.round(len / 0.32)) }; });
      const N = P.reduce((a, p) => a + p.n, 0), mat = new T.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.95, depthTest: false, depthWrite: false }); mat.userData.own = true;
      const im = V.inst(geo, mat, new Array(N).fill(0).map(() => ({ pos: [0, -50, 0] }))); im.renderOrder = 6; im.frustumCulled = false; g.add(im);
      FL.sets.push({ im, P });
    }
    pick0(g);
    const fl = (t, p, o = {}) => label(t, g, p, Object.assign({ group: "fl", bg: "#4c1d95", prio: 5, off: [0, 0.45, 0.2] }, o));
    fl("Түлш", [(ft[0] + ft[1]) / 2, ft[3], 0], { bg: "#166534" }); fl("Дизель хөдөлгүүр", [xc, yb + 0.9, 0]);
    if (d8) { fl("Гидротрансформатор", [(S.tc[0] + S.tc[1]) / 2, S.tc[2] + 0.3, 0], { off: [0.2, 0.65, 0.3] }); fl("Хурдны хайрцаг", [(S.trn[0] + S.trn[1]) / 2, S.trn[3], 0], { off: [-0.2, 0.6, 0.3] }); }
    else { fl("Насосны хайрцаг", [(S.pto[0] + S.pto[1]) / 2, S.pto[2] + 0.3, 0], { off: [0.2, 0.65, 0.3] }); fl("Насос → гидромотор (тос)", [sx + 0.7, S.cy[0] + 0.3, 0.5], { bg: "#9a3412", off: [0.3, -0.5, 0.5] }); }
    fl("Бортын редуктор → од → гинж", [sx, sy, Z], { off: [-0.3, -0.6, 0.5] });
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
  let xr = false, sys = false, flow = false, A = null, visKey = "", blT = S.bl.t, soil = "firm";
  const PR = Object.assign({}, ...Object.entries(PRM[mode]).map(([k, v]) => ({ [k]: v })), { D: [15, 120, 5], gr: [-20, 15, 1], v: [2, 6, 0.1] });
  const calc = { m: S.mass, b: S.b, L: S.Lc, P: S.P, D: 50, gr: 0, v: 3.5 };
  const applyXr = () => {
    if (MT.shell.transparent !== xr) { MT.shell.transparent = xr; MT.shell.opacity = xr ? 0.16 : 1; MT.shell.depthWrite = !xr; MT.shell.needsUpdate = true; }
    V.root.traverse((m) => { if (m.isMesh && m.userData.shellBase) m.userData.noPick = xr; });
  };
  const applySys = () => { for (const k of Object.keys(SYSC)) { const m = MT[k]; m.color.setHex(SYSC[k][sys ? 1 : 0]); m.emissive.setHex(sys ? SYSC[k][1] : 0); m.emissiveIntensity = sys ? 0.3 : 0; } };
  const GS = [Math.max(14, 2 * HL + 6), 2 * (WZ + 6)];
  const setGround = () => { try { V.ground({ size: GS, y: 0 }); } catch {} };
  const updDim = () => { const o = O.A; if (!o) return; try { if (o.lblL) o.lblL.set(`L = ${nf(calc.L, 2)} м — газарт шүргэх урт`); if (o.lblB) o.lblB.set(`b = ${nf(calc.b, 2)} м — дэвсгэрийн өргөн`); } catch {} };
  function res() {
    const { m, b, L: Lc, P, D: Dd, gr, v } = calc, so = SOIL[soil] || SOIL.firm, B = S.bl, su = blT === "su";
    const W = su ? B.Ws : B.Wu, Hh = su ? B.Hs : B.Hu, kb = su ? 0.8 : 0.93, gam = 1.6, mu = 0.6 + gr / 100;
    const p = (m * G9) / (2 * b * Lc), V0 = kb * W * Hh * Hh, loss = clamp(1 - 0.003 * Dd, 0.5, 1);
    const Fphi = so.phi * m * G9, Wr = m * G9 * (so.f + gr / 100);
    let Ve = V0, Fb = Ve * gam * G9 * mu, Tt = Fb + Wr, lim = false;
    if (Tt > 0.85 * Fphi) { lim = true; Ve = Math.max(0, (0.85 * Fphi - Wr) / (gam * G9 * mu)); Fb = Ve * gam * G9 * mu; Tt = Fb + Wr; }
    let i = 0;
    if (Tt > 0) { const r = clamp(Tt / Fphi, 0, 0.995), KL = so.K / Lc, fJ = (x) => 1 - (KL / x) * (1 - Math.exp(-x / KL)); let lo = 1e-6, hi = 1;
      for (let n = 0; n < 60; n++) { const md = (lo + hi) / 2; if (fJ(md) < r) lo = md; else hi = md; } i = (lo + hi) / 2; }
    const vP = Tt > 0 ? (3.6 * P * S.eta) / Tt : Infinity, vE = Math.min(v, vP), vA = vE * (1 - i);
    const tC = vA > 0.05 ? Dd / ((vA * 1000) / 60) + Dd / ((S.vr * 1000) / 60) + S.t0 : NaN;
    const Q = Number.isFinite(tC) && tC > 0 ? (60 * Ve * loss * 0.83) / tC : 0;
    return { m, b, Lc, P, Dd, gr, v, so, W, Hh, kb, gam, mu, p, V0, loss, Fphi, Wr, Ve, Fb, Tt, lim, i, vP, vE, vA, tC, Q };
  }
  function calcHtml() {
    const r = res(), su = blT === "su";
    return `<b>1. Газарт үзүүлэх даралт</b><br>p = m·g / (2·b·L) = ${nf(r.m, 1)}·9.81 / (2·${nf(r.b, 2)}·${nf(r.Lc, 2)}) = <b>${nf(r.p, 1)} кПа</b> (${nf(r.p / 98.0665, 2)} кгс/см²)<br>`
      + `<b>2. Хутганы эзэлхүүн</b> (${su ? "SU" : "U"}): V = k·W·H² = ${nf(r.kb, 2)}·${nf(r.W, 2)}·${nf(r.Hh, 2)}² = <b>${nf(r.V0, 1)} м³</b> (сул хөрс)<br>`
      + `<b>3. Зүтгэлт</b> (${r.so.n}, φ = ${nf(r.so.phi, 2)}): F<sub>φ</sub> = φ·m·g = <b>${nf(r.Fphi, 0)} кН</b>; эсэргүүцэл W = m·g·(f + i<sub>н</sub>) = ${nf(r.Wr, 0)} кН; `
      + `хөрс түрэх хүч F<sub>х</sub> = V·γ·g·(μ + i<sub>н</sub>) = ${nf(r.Ve, 1)}·${nf(r.gam, 1)}·9.81·${nf(r.mu, 2)} = ${nf(r.Fb, 0)} кН → T = <b>${nf(r.Tt, 0)} кН</b>`
      + (r.lim ? ` — зүтгэлийн хязгаарын 85 %-д тулсан тул хутганы ачааллыг V = ${nf(r.Ve, 1)} м³ болгож бууруулав` : "") + "<br>"
      + `<b>4. Гулсалт</b> (Janosi–Hanamoto, K = ${nf(r.so.K * 100, 1)} см): T/F<sub>φ</sub> = 1 − K/(i·L)·(1 − e<sup>−i·L/K</sup>) → <b>i = ${nf(r.i * 100, 1)} %</b><br>`
      + `<b>5. Хурд</b>: чадлаар хязгаарлагдах v = 3.6·P·η/T = 3.6·${nf(r.P, 0)}·${nf(S.eta, 2)}/${nf(r.Tt, 0)} = ${nf(r.vP, 2)} км/ц; тохируулсан ${nf(r.v, 1)} км/ц → бодит v = ${nf(r.vE, 2)}·(1 − i) = `
        + `<b>${nf(r.vA, 2)} км/ц</b><br>`
      + `<b>6. Бүтээмж</b>: мөчлөг t = D/v + D/v<sub>буц</sub> + t<sub>0</sub> = ${nf(r.Dd, 0)}/${nf((r.vA * 1000) / 60, 0)} + ${nf(r.Dd, 0)}/${nf((S.vr * 1000) / 60, 0)} + ${nf(S.t0, 2)} = ${nf(r.tC, 2)} мин; `
      + `асгаралт k<sub>а</sub> = ${nf(r.loss, 2)}, ашиглалт E = 0.83 → Q = 60·V·k<sub>а</sub>·E / t = <b>${nf(r.Q, 0)} м³/ц</b><br>`
      + `Харьцуулалт (сургалтын утга): гинжит бульдозерын даралт ихэвчлэн 60–130 кПа; түрэх зай 15–60 м-т бульдозер хамгийн үр ашигтай, түүнээс цааш ачигч-самосвалын хослол илүү.`;
  }
  function syncVis() {
    if (!A) return;
    const view = A.mode === "view", ex = A.ex, fShow = flow && view && ex < 0.05, k = [A.scope, view, ex < 0.05, xr, fShow].join("|");
    if (k !== visKey) {
      visKey = k;
      try { V.labelGroup("wl", view && !fShow); V.labelGroup("dim", view && ex < 0.05 && A.scope === "A"); V.labelGroup("fl", fShow); } catch {}
      if (O.A && O.A.dim) O.A.dim.visible = view && ex < 0.05;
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
    scopes: SCOPES, seed: d8 ? 11 : 13, title: TITLE, level: "Засвар үйлчилгээ — сургалтын загвар", defectRate: 0.25, minDefects: 2,
    intro: "«Задралын зэрэг»-ээр бульдозерыг задалж, эд анги дээр дарж нэр, үүргийг уншаарай. «Задлах дасгал» — аюулгүй ажилбар, зөв дараалал ба хэмжилт; «Угсрах дасгал» — буцааж угсрах. "
      + "Бүх норм — сургалтын утга.",
    onChange(ev) {
      if (ev.type === "scope") { setGround(); visKey = ""; }
      if (ev.type === "explode" && ev.t > 0.05) X.step(0);
      if (ev.type === "done") X.step(ev.mode === "strip" ? 2 : 3);
      if (ev.type === "mode" || ev.type === "scope" || ev.type === "sync" || ev.type === "explode") syncVis();
    },
  });
  setGround(); syncVis();
  const PN = { m: "Ажлын масс m", b: "Дэвсгэрийн өргөн b", L: "Газарт шүргэх урт L", P: "Хөдөлгүүрийн чадал P", D: "Түрэх зай D", gr: "Налуу (− уруу, + өгсүүр)", v: "Түрэх хурд (тохируулга)" };
  const PU = { m: "т", b: "м", L: "м", P: "кВт", D: "м", gr: "%", v: "км/ц" };
  return {
    title: TITLE,
    goal: `${S.nm} (≈${S.mass} т, ≈${S.P} кВт; сургалтын утга) гинжит бульдозерын бүтцийг ажлын 6 байраар — рам ба явах анги, хөдөлгүүр, ${d8 ? "гидромеханик" : "гидростатик"} дамжуулга, `
      + "гидравлик, цахилгаан систем, хутга ба сэтэрч, бүхээг — аюулгүй ажилбартай зөв дарааллаар задалж-угсран, засвар үйлчилгээний хэмжилтийг нормтой харьцуулж шийдвэр гаргах; "
      + "газарт үзүүлэх даралт, хутганы эзэлхүүн, зүтгэх хүч, гулсалт ба түрэлтийн бүтээмжийг тооцох.",
    kit: [`${S.nm} гинжит бульдозерын сургалтын 3D загвар`, "Кран, траверс, дүүжлүүр, модон дэр, гидравлик домкрат", "Гинжний пресс, пүршний пресс, тос шахагч",
      "Хэмжих хэрэгсэл: хэмжих тууз, штангенциркуль, микрометр, индикатор, щуп, шаблон, гүн хэмжигч", "Манометр, урсгал хэмжигч, мультиметр, мегаомметр, микроомметр",
      "Хувийн цоож, «Ажил явагдаж байна» шошго, юүлэх тавиур сав"],
    theory: `<h4>Ерөнхий бүтэц</h4><p>Гинжит бульдозер нь <b>гинжит трактор</b> (рам, явах анги, хөдөлгүүр, дамжуулга, бүхээг) ба <b>ажлын тоноглол</b>оос — урд талын <b>хутга</b>, ар талын <b>сэтэрч</b> — бүрдэнэ.
Хутгыг хоёр <b>түлхэх цацраг</b> явах ангийн <b>трунион</b>д холбож, өргөх ба хазайлгах <b>гидравлик цилиндр</b> удирдана. Сэтэрч параллелограмм холбоосоор хатуу хөрс, чулуулгийг хагална.</p>
<h4>Хоёр загварын ялгаа</h4><p><b>Өргөгдсөн хөтлөх одтой</b> загварт (d8) од бортын редукторын дээд хэсэгт суурилж, гинж <b>гурвалжин</b> хэлбэртэй болно: од газрын цохилт, шавраас хол, бортын редуктор
савлах ачааллаас хамгаалагдана. Хүч: хөдөлгүүр → <b>гидротрансформатор</b> → кардан → <b>планетар powershift хайрцаг</b> → конусан араа → <b>эргэлтийн муфт ба тоормос</b> → бортын редуктор → од.<br>
<b>Гидростатик</b> загварт (pr776) уламжлалт <b>зуйван</b> явах анги (од ар талд, доор) бөгөөд хөдөлгүүр → насосны хайрцаг → <b>2 тохируулгат насос</b> → хаалттай хэлхээ → <b>2 гидромотор</b> →
бортын редуктор → од. Тал бүрийн гинжний хурдыг шаталгүй тохируулж, эргэлтийн муфт, механик хайрцаг шаардлагагүй.</p>
<h4>Явах анги</h4><p>Гинж (холбоос, хуруу, втулк, нэг шүдтэй дэвсгэр), <b>тулгуур бул</b>, <b>дэмжих бул</b>, <b>чиглүүлэх дугуй</b>, <b>татлагын цилиндр ба буцаах пүрш</b>, явах ангийн рам, <b>тэнцүүлэх баар</b>.
Явах ангийн рам хойд талаараа тэнхлэгийн голд савлаж, урд талаараа тэнцүүлэх баарт тулна. Гинжний алхмын суналт, дэвсгэрийн шүд, холбоосын рельс, булны обод элэгдэхэд хэмжиж эргүүлэх, наплавка, солих шийдвэр гаргана.</p>
<h4>Системүүд</h4><p>Гидравлик: сав → насос → хуваарилагч (пилот удирдлагатай) → хутга, сэтэрчийн цилиндр → шүүр → хөргөгч → сав. Цахилгаан: 24 В (2 × 12 В цуваа), гол таслуур, генератор, стартер,
хөдөлгүүр ба машины хянагч, мэдрэгч, гэрэл, ухрах дохио, камер. «Системийг өнгөөр ялгах»: <span style="color:#f97316">■</span> гидравлик, <span style="color:#ca8a04">■</span> цахилгаан,
<span style="color:#3b82f6">■</span> хөргөлт, <span style="color:#22c55e">■</span> түлш.</p>
<h4>Тооцоо</h4><p>Газарт үзүүлэх даралт <b>p = m·g/(2·b·L)</b>. Хутганы эзэлхүүн <b>V = k·W·H²</b> (k ≈ 0.8 SU, ≈ 0.93 U). Зүтгэлийн хязгаар <b>F<sub>φ</sub> = φ·m·g</b>;
шаардлагатай хүч T = V·γ·g·(μ + i<sub>н</sub>) + m·g·(f + i<sub>н</sub>), T &gt; 0.85·F<sub>φ</sub> бол хутганы ачааллыг бууруулна. Гулсалт — Janosi–Hanamoto: T/F<sub>φ</sub> = 1 − K/(i·L)·(1 − e<sup>−i·L/K</sup>).
Хурд v = min(v<sub>тох</sub>, 3.6·P·η/T)·(1 − i); мөчлөг t = D/v + D/v<sub>буц</sub> + t<sub>0</sub>; бүтээмж <b>Q = 60·V·k<sub>а</sub>·E/t</b>.</p>
<h4>Засвар үйлчилгээний хэмжилт</h4><p>Ажлын байр бүрд эд ангийг салгасны дараа (элэгдэл, завсар, эсэргүүцэл, НК) ба угсарсны дараа (унжилт, даралт, хугацаа, хүчдэл) хэмжиж нормтой харьцуулна:
<b>Тэнцсэн</b> / <b>Засварлах</b> / <b>Солих</b>. Хэмжээ, норм — сургалтын утга; үйлдвэрлэгчийн албан ёсны өгөгдөл, засварын гарын авлага биш (* тэмдэгтэй). Бодит засварт тухайн машины
ашиглалт, засварын баримт бичгийг мөрдөнө.</p>`,
    safety: "Бульдозерыг тэгш, хатуу талбайд зогсоож, хутга ба сэтэрчийг газарт (модон дэр дээр) буулгана; зогсоолын тоормос тавьж, хөдөлгүүрийг унтраана. Гол таслуурыг таслан хувийн цоожоор түгжиж, "
      + "шошго өлгөнө. Гидравлик ба гидростатик хэлхээний даралтыг бууруулж, тос хөрсний дараа салгана. Гинжний татлагын хавхлагыг 1 эргэлтээс илүү сулруулахгүй, урд нь зогсохгүй; буцаах пүршийг зөвхөн "
      + "пресс дээр задална. Краноор өргөсөн хөдөлгүүр, бүхээгийн доор зогсохгүй. Электролит идэмхий, хөргөх шингэн, тос халуун — хамгаалах хэрэгсэл өмсөнө.",
    steps: ["«Ажлын байр»-аа сонгож (Рам, явах анги · Хөдөлгүүр · Дамжуулга · Гидравлик · Цахилгаан · Хутга, сэтэрч, бүхээг), «Задралын зэрэг»-ээр задлан эд анги бүрийн нэр, үүргийг уншина",
      "«Тунгалаг их бие», «Системийг өнгөөр ялгах», «Чадлын урсгал»-ыг асааж хөдөлгүүрээс гинж хүртэлх хүчний зам, гидравлик, цахилгаан, хөргөлт, түлшний шугамыг харна",
      "«Задлах дасгал»: аюулгүй ажилбараас эхлэн зөв дарааллаар салгаж, хэмжилтийг нормтой харьцуулан Тэнцсэн / Засварлах / Солих гэж шийднэ",
      "«Угсрах дасгал»: эсрэг дарааллаар угсарч, угсралтын дараах хэмжилтийг (гинжний унжилт, даралт, хугацаа, хүчдэл г.м.) шийднэ",
      "m, b, L, P, түрэх зай, налуу, хурд, хөрсийг өөрчилж «Тооцох»-ыг дарна: даралт, хутганы эзэлхүүн, зүтгэх хүч, гулсалт, бүтээмж"],
    params: [...A.params(),
      { k: "xr", n: "Тунгалаг их бие, таг", bool: true, v: false },
      { k: "sys", n: "Системийг өнгөөр ялгах", bool: true, v: false },
      { k: "flow", n: "Чадлын урсгалыг харуулах", bool: true, v: false },
      { k: "bl", n: "Хутганы төрөл (тооцоонд)", opts: [["su", "SU — хагас U хутга"], ["u", "U — том далавчтай хутга"]], v: S.bl.t },
      ...["m", "b", "L", "P", "D", "gr", "v"].map((k) => ({ k, n: PN[k], u: PU[k], min: PR[k][0], max: PR[k][1], step: PR[k][2], v: calc[k] })),
      { k: "soil", n: "Хөрс", opts: Object.keys(SOIL).map((k) => [k, SOIL[k].n]), v: "firm" }],
    actions: [...A.actions(), { k: "calc", n: "Тооцох: даралт, зүтгэлт, бүтээмж", icon: "check" }],
    chart: A.chart, cols: A.cols,
    reset() { A.reset(); X.result(null); visKey = ""; syncVis(); },
    onParam(k, v) {
      if (A.onParam(k, v)) { syncVis(); return; }
      if (k === "xr") { xr = !!v; visKey = ""; syncVis(); if (xr) X.step(1); }
      else if (k === "sys") { sys = !!v; applySys(); if (sys) X.step(1); }
      else if (k === "flow") { flow = !!v; visKey = ""; syncVis(); if (flow) X.step(1); }
      else if (k === "bl") { if (v === "su" || v === "u") blT = v; }
      else if (k === "soil") { if (Object.hasOwn(SOIL, v)) soil = v; }
      else if (Object.hasOwn(PR, k)) { const x = +v; if (Number.isFinite(x)) calc[k] = clamp(x, PR[k][0], PR[k][1]); updDim(); }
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
      return [...A.read(), ["Газарт үзүүлэх даралт p", nf(r.p, 1), "кПа"], ["Хутганы эзэлхүүн V", nf(r.V0, 1), "м³"], ["Зүтгэлийн хязгаар Fφ", nf(r.Fphi, 0), "кН"],
        ["Шаардлагатай зүтгэх хүч T", nf(r.Tt, 0), "кН"], ["Гулсалт i", nf(r.i * 100, 1), "%"], ["Түрэх хурд (бодит)", nf(r.vA, 2), "км/ц"], ["Мөчлөгийн хугацаа t", nf(r.tC, 2), "мин"],
        ["Бүтээмж Q", nf(r.Q, 0), "м³/ц"]];
    },
    busy: () => A.busy(),
    snap: () => Object.assign(A.snap(), { c: { ...calc, bl: blT, soil }, o: [xr ? 1 : 0, sys ? 1 : 0, flow ? 1 : 0] }),
    load(s) {
      A.load(s);
      if (s && typeof s === "object") {
        const cc = s.c;
        if (cc && typeof cc === "object") {
          for (const k of Object.keys(PR)) { const x = +cc[k]; if (Number.isFinite(x)) calc[k] = clamp(x, PR[k][0], PR[k][1]); }
          if (cc.bl === "su" || cc.bl === "u") blT = cc.bl;
          if (typeof cc.soil === "string" && Object.hasOwn(SOIL, cc.soil)) soil = cc.soil;
        }
        if (Array.isArray(s.o)) { xr = !!s.o[0]; sys = !!s.o[1]; flow = !!s.o[2]; applySys(); }
      }
      updDim(); visKey = ""; syncVis();
    },
    dispose() {
      try { A.dispose(); } catch (err) { console.error(err); }
      for (const l of labels) try { l.remove(); } catch {}
      const seen = new Set();
      V.root.traverse((m) => { if (m.geometry && !seen.has(m.geometry)) { seen.add(m.geometry); m.geometry.dispose(); }
        for (const x of [].concat(m.material || [])) if (x && x.userData && x.userData.own && !seen.has(x)) { seen.add(x); x.dispose(); } });
      for (const x of Object.values(MT)) if (x && x.userData && x.userData.own && !seen.has(x)) { seen.add(x); x.dispose(); }
      for (const g of [TK.gS, TK.gR]) if (!seen.has(g)) g.dispose();
      for (const L of GC.values()) for (const [geo] of L) if (!seen.has(geo)) { seen.add(geo); geo.dispose(); }
      GC.clear();
      V.dispose();
    },
  };
}

L.sim("mdz", (X, mode) => lab(X, Object.hasOwn(SPEC, mode) ? mode : "d8"));
})();
