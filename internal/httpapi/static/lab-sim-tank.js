/* surgalt.mn — Лаборатори «Танк»: үндсэн байлдааны танкийн ерөнхий сургалтын загвар — бүтцийг задаргааны харагдацаар судлах,
   задлах/угсрах дасгал, засвар үйлчилгээний хэмжилт, газарт үзүүлэх хувийн даралт ба хувийн чадлын тооцоо (tank.mbt).
   3D — SGPro (lab-pro.js, three r187); задлах/угсрах — SGProAsm (lab-pro-asm.js).
   Ажлын байр: A Их бие, цамхаг · B Зэвсэг, онох төхөөрөмж · C Хөдөлгүүр-дамжуулга · D Явах анги.
   Координат (1 = 1 м): x — танкийн дагуу (+x урагш), y — дээш (газар y = 0), z — хөндлөн (+z баруун тал).
   Бүх хэмжээ, норм — сургалтын утга (тодорхой загвар, үйлдвэрлэгчийн өгөгдөл биш); зөвхөн бүтэц, үүргийг харуулна. Санамсаргүй тоо ашиглахгүй. */
(() => {
"use strict";
const L = window.SGLab;
if (!L || !L.sim) return;

const TAU = Math.PI * 2;
// явах анги
const TZ = 1.4, TW = 0.6, TH = 0.07, RW = 0.36, WY = TH + RW;
const WX = [2.15, 1.29, 0.43, -0.43, -1.29, -2.15];
const SPR = { x: -3.05, y: 0.62, r: 0.3 }, IDL = { x: 3.0, y: 0.55, r: 0.3 }, RR = { y: 0.93, r: 0.11, x: [1.72, 0, -1.72] };
const ARM = 0.38, PIVY = 0.6, AZ = 1.14;
// их бие
const HB = 0.47, HD = 1.45, SPY = 1.2, HWI = 1.03, HWO = 1.75, HXR = -3.45, BULK = -1.0, PT = 0.04;
const GN = [3.45, 0.92], GT = [2.25, 1.45];
const gx = (y) => GN[0] - ((y - GN[1]) * (GN[0] - GT[0])) / (GT[1] - GN[1]);
const SIDE_LO = [[-3.3, HB], [2.85, HB], GN, [gx(SPY), SPY], [HXR, SPY], [HXR, 0.62]];
// цамхаг (орон нутгийн: бөгжний төв, суурь y = 0)
const TX = 0.2, TY = 1.51, THT = 0.72, GUNY = 0.36, RING_R = 1.06, BY = 1.15;
const TPB = [[1.45, 0], [1.45, -0.36], [1.05, -1.2], [-1.3, -1.26], [-2.05, -1.06], [-2.05, 0], [-2.05, 1.06], [-1.3, 1.26], [1.05, 1.2], [1.45, 0.36]];
const TPT = [[1.25, 0], [1.25, -0.33], [0.82, -1.06], [-1.25, -1.12], [-1.95, -0.95], [-1.95, 0], [-1.95, 0.95], [-1.25, 1.12], [0.82, 1.06], [1.25, 0.33]];
// хөдөлгүүр
const EX0 = -2.38, EX1 = -1.42;

const nf = (v, d) => (Number.isFinite(v) ? v.toFixed(d) : "—");
const lerp3 = (a, c, t) => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t, a[2] + (c[2] - a[2]) * t];

/* ======================= геометрийн хэрэгсэл ======================= */
function kit(V) {
  const T = V.THREE, G3 = window.SG3D || {}, hi = V.quality !== "lo";
  const q = (n) => Math.max(3, Math.round(n * (hi ? 1 : 0.6)));
  const mat = (p = [0, 0, 0], r = [0, 0, 0], s = 1) => new T.Matrix4().compose(new T.Vector3(p[0], p[1], p[2]), new T.Quaternion().setFromEuler(new T.Euler(r[0], r[1], r[2])), typeof s === "number" ? new T.Vector3(s, s,
    s) : new T.Vector3(s[0], s[1], s[2]));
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
      const P = { chrome: [0.08, 1], metal: [0.38, 1], paint: [0.55, 0.3], plastic: [0.6, 0], rubber: [0.88, 0] }[cls]; if (P) { c.roughness = P[0]; c.metalness = P[1]; }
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
      if (vc) { const n = h.attributes.position.count, a = new Float32Array(n * 3), c = mt.color; for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } h.setAttribute("color",
        new T.BufferAttribute(a, 3)); mt = vc; }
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
  const lathe = (pts, seg = 32) => new T.LatheGeometry(pts.map((p) => new T.Vector2(p[0], p[1])), q(seg));
  const torus = (R, r, rs = 8, ts = 32, arc = TAU) => new T.TorusGeometry(R, r, q(rs), q(ts), arc);
  const tube = (pts, r, seg = 24, rad = 8) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(p[0], p[1], p[2])), false, "centripetal"), q(seg), r, q(rad), false);
  function shape(pts, holes = []) { const s = new T.Shape(pts.map((p) => new T.Vector2(p[0], p[1]))); for (const h of holes) s.holes.push(new T.Path(h.map((p) => new T.Vector2(p[0], p[1])))); return s; }
  const circ = (cx, cy, r, n = 32) => { const o = []; for (let i = 0; i < n; i++) { const a = (TAU * i) / n; o.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return o; };
  const ext = (sh, depth, bev = 0.003, cs = 12) => new T.ExtrudeGeometry(sh, { depth, bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelSegments: 1, curveSegments: q(cs) }).translate(0, 0, -depth / 2);
  // shape (x, z) хэвтээ, шахалт y дагуу
  const XZ = new T.Matrix4().makeRotationX(Math.PI / 2);
  // гүдгэр олон талт: нүүр бүрийг төвөөс гадагш харуулна (Newell-ийн нормаль)
  function poly(P, faces) {
    let cx = 0, cy = 0, cz = 0; for (const p of P) { cx += p[0]; cy += p[1]; cz += p[2]; } cx /= P.length; cy /= P.length; cz /= P.length;
    const out = [];
    for (const f of faces) {
      let nx = 0, ny = 0, nz = 0, fx = 0, fy = 0, fz = 0;
      for (let i = 0; i < f.length; i++) { const a = P[f[i]], b = P[f[(i + 1) % f.length]]; nx += (a[1] - b[1]) * (a[2] + b[2]); ny += (a[2] - b[2]) * (a[0] + b[0]); nz += (a[0] - b[0]) * (a[1] + b[1]); fx += a[0];
        fy += a[1]; fz += a[2]; }
      fx /= f.length; fy /= f.length; fz /= f.length;
      const g = nx * (fx - cx) + ny * (fy - cy) + nz * (fz - cz) >= 0 ? f : f.slice().reverse();
      for (let i = 1; i < g.length - 1; i++) for (const j of [g[0], g[i], g[i + 1]]) out.push(P[j][0], P[j][1], P[j][2]);
    }
    const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.Float32BufferAttribute(out, 3)); geo.computeVertexNormals(); return geo;
  }
  const hexa = (P) => poly(P, [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]);
  // хоёр олон өнцөгтийн (x, z) хооронд гүдгэр биет: доод y0, дээд y1
  function loft(bot, top, y0, y1) {
    const n = bot.length, P = bot.map((p) => [p[0], y0, p[1]]).concat(top.map((p) => [p[0], y1, p[1]]));
    const F = [[...Array(n).keys()], [...Array(n).keys()].map((i) => n + i)];
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; F.push([i, j, n + j, n + i]); }
    return poly(P, F);
  }
  // хавтан: x-y хавтгай дахь a→b хэрчмийн дагуу, зузаан t нь зүүн нормалын зүг (их биеийн дотогш), z0..z1
  function slab(a, b, t, z0, z1) {
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = (-dy / l) * t, ny = (dx / l) * t;
    const Q = [[a[0], a[1]], [b[0], b[1]], [b[0] + nx, b[1] + ny], [a[0] + nx, a[1] + ny]];
    return hexa(Q.map((p) => [p[0], p[1], z0]).concat(Q.map((p) => [p[0], p[1], z1])));
  }
  // хоёр цэгийн хоорондох цилиндр (r0 — a тал, r1 — b тал)
  const _up = new T.Vector3(0, 1, 0);
  function rodG(a, b, r0, r1 = r0, seg = 12) {
    const A = new T.Vector3(a[0], a[1], a[2]), d = new T.Vector3(b[0], b[1], b[2]).sub(A), l = d.length() || 1e-3;
    return cyl(r1, r0, l, seg).translate(0, l / 2, 0).applyQuaternion(new T.Quaternion().setFromUnitVectors(_up, d.normalize())).translate(A.x, A.y, A.z);
  }
  // шүдэт дугуйн хүрээ: r0 — ёроол, r1 — шүдний орой (r1 < r0 бол шүд дотогш)
  function gearPts(n, r0, r1) {
    const P = [], st = TAU / n;
    for (let i = 0; i < n; i++) { const a = i * st; for (const [f, r] of [[-0.5, r0 + (r0 - r1) * 0.03], [-0.27, r0], [-0.13, r1], [0.13, r1], [0.27, r0]]) P.push([r * Math.cos(a + f * st), r * Math.sin(a + f * st)]); }
    return P;
  }
  // Bag (+ нэмэлт объект)-ыг Group болгож хүрээний төвд төвлөрүүлнэ (эд ангийн position = төв)
  const _b = new T.Box3(), _bb = new T.Box3();
  function grp(bag, name, extra = []) {
    const g = new T.Group(); g.name = name; if (bag) bag.bake(g); for (const o of extra) g.add(o);
    g.updateMatrixWorld(true); _bb.makeEmpty();
    g.traverse((m) => { if (!m.isMesh) return; if (m.isInstancedMesh) { m.computeBoundingBox(); _b.copy(m.boundingBox); } else { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      _b.copy(m.geometry.boundingBox); } _bb.union(_b.applyMatrix4(m.matrixWorld)); });
    const c = _bb.getCenter(new T.Vector3());
    for (const ch of g.children) ch.position.sub(c);
    g.position.copy(c); return g;
  }
  return { T, hi, q, mat, Bag, prep, merge, box, rbox, cyl, cylX, cylZ, lathe, torus, tube, shape, circ, ext, XZ, poly, hexa, loft, slab, rodG, gearPts, grp };
}

/* ======================= материал ======================= */
function mats(V) {
  const M = V.M, T = V.THREE;
  const keep = (m) => { m.userData.own = true; m.userData.keep = true; return m; };
  const std = (c, r, mt, o = {}) => keep(new T.MeshStandardMaterial(Object.assign({ color: c, roughness: r, metalness: mt }, o)));
  const vol = (c) => std(c, 0.6, 0, { transparent: true, opacity: 0.22, depthWrite: false, side: T.DoubleSide });
  return {
    // хуягт хавтан — «тунгалаг» горимд нэвт харагдана (тусдаа материал)
    arm: std(0x5b6236, 0.8, 0.22),
    olive: std(0x60683a, 0.74, 0.2), dark: std(0x3b4128, 0.72, 0.25), optic: std(0x1c3446, 0.16, 0.35),
    cut: std(0xd9b98c, 0.7, 0.1, { side: T.DoubleSide }),
    steel: M.steel(), iron: M.metal("#55595d", 0.55), bright: M.metal("#c4cace", 0.22), track: M.metal("#4c4f52", 0.62),
    rubber: M.rubber(), black: M.plastic("#17191c", 0.62), lamp: M.plastic("#eef2f4", 0.2), crew: M.plastic("#6f7f95", 0.55),
    eng: M.paint("#717a80", { rough: 0.5, metal: 0.4, clear: 0.05 }), engD: M.metal("#4b5156", 0.5), rad: M.metal("#a3a9ad", 0.38),
    yellow: M.paint("#e0a526", { rough: 0.5, metal: 0.3, clear: 0.05 }), red: M.paint("#b3261e", { rough: 0.5, metal: 0.3, clear: 0.05 }),
    stand: M.paint("#3f5f7a", { rough: 0.55, metal: 0.3, clear: 0.05 }), canvas: M.plastic("#2c3120", 0.95),
    vD: vol(0x3b82f6), vF: vol(0xef4444), vE: vol(0xf59e0b),
  };
}
const Mx = (m, l) => (m ? m.clone().multiply(l) : l);

/* ======================= гинж (хажуугаас харсан муруй, +x урагш) ======================= */
// тойргуудыг цагийн зүүний эсрэг дарааллаар (доод мөчир хойноос урагш): гадна шүргэгч ба нумууд
function trackPath() {
  const r = TH / 2, C = WX.slice().reverse().map((x) => ({ x, y: WY, r: RW + r }));
  C.push({ x: IDL.x, y: IDL.y, r: IDL.r + r });
  for (const x of RR.x) C.push({ x, y: RR.y, r: RR.r + r });
  C.push({ x: SPR.x, y: SPR.y, r: SPR.r + r });
  const n = C.length, tg = [];
  for (let i = 0; i < n; i++) {
    const a = C[i], b = C[(i + 1) % n], dx = b.x - a.x, dy = b.y - a.y, D = Math.hypot(dx, dy), ux = dx / D, uy = dy / D, s = (a.r - b.r) / D, c = Math.sqrt(Math.max(0, 1 - s * s));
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
// холбоос: орон нутгийн x — гинжний дагуу, +y — дотогш (дугуй тал), z — хөндлөн
function trackKit(K) {
  const T = K.T, P = trackPath(), N = Math.max(8, Math.round(P.len / 0.16)), st = P.len / N, w = TW;
  const steel = [K.box(st * 0.8, 0.05, w * 0.92).translate(-st * 0.06, 0.005, 0), K.cylZ(0.024, w * 0.86, 10).translate(st * 0.4, 0.005, 0), K.box(0.06, 0.08, 0.05).translate(-st * 0.05, 0.07, 0)];
  for (const s of [-1, 1]) steel.push(K.box(0.07, 0.056, 0.04).translate(st * 0.4, 0.005, s * (w / 2 - 0.02)));
  const pads = [-1, 1].map((s) => K.box(st * 0.62, 0.02, w * 0.34).translate(-st * 0.06, -0.028, s * w * 0.25));
  const gS = K.merge(steel.map(K.prep)), gP = K.merge(pads.map(K.prep));
  const ax = new T.Vector3(0, 0, 1), one = new T.Vector3(1, 1, 1), q = new T.Quaternion();
  const mats = (z) => { const o = []; for (let i = 0; i < N; i++) { const [x, y, th] = trackAt(P, i * st); q.setFromAxisAngle(ax, th); o.push(new T.Matrix4().compose(new T.Vector3(x, y, z), q, one)); } return o; };
  return { gS, gP, mats, N, st, len: P.len };
}

/* ======================= явах ангийн эд анги (+z тал, m — толин тусгал) ======================= */
const RWD = [[0.07, -0.065], [0.3, -0.065], [0.3, 0.065], [0.27, 0.065], [0.14, 0.03], [0.07, 0.03], [0.07, -0.065]];
const RWT = [[0.3, -0.06], [0.345, -0.06], [0.36, -0.045], [0.36, 0.045], [0.345, 0.06], [0.3, 0.06], [0.3, -0.06]];
const IDP = [[0.08, -0.05], [0.28, -0.05], [0.28, 0.05], [0.26, 0.05], [0.13, 0.018], [0.08, 0.018], [0.08, -0.05]];
const CAP = [[0.085, 0], [0.085, 0.03], [0.06, 0.055], [0.001, 0.06]];
function rwInto(K, MT, b, m, x) {
  for (const s of [1, -1]) {
    const z = TZ + s * 0.105, rot = (g) => g.rotateX((s * Math.PI) / 2).translate(x, WY, z);
    b.add(MT.olive, rot(K.lathe(RWD, 40)), m); b.add(MT.rubber, rot(K.lathe(RWT, 40)), m);
  }
  b.add(MT.dark, K.cylZ(0.075, 0.34, 18).translate(x, WY, TZ), m);
  b.add(MT.steel, K.lathe(CAP, 18).rotateX(Math.PI / 2).translate(x, WY, TZ + 0.17), m);
  if (K.hi) for (let i = 0; i < 6; i++) { const a = (i * TAU) / 6; b.add(MT.steel, K.cylZ(0.012, 0.02, 6).translate(x + 0.11 * Math.cos(a), WY + 0.11 * Math.sin(a), TZ + 0.17), m); }
}
function armInto(K, MT, b, m, x) {
  const p = [x + ARM, PIVY], w = [x, WY], l = Math.hypot(w[0] - p[0], w[1] - p[1]), an = Math.atan2(w[1] - p[1], w[0] - p[0]);
  b.add(MT.dark, K.box(l, 0.085, 0.08).rotateZ(an).translate((p[0] + w[0]) / 2, (p[1] + w[1]) / 2, AZ), m);
  b.add(MT.dark, K.cylZ(0.07, 0.12, 16).translate(p[0], p[1], AZ), m);
  b.add(MT.dark, K.cylZ(0.06, 0.1, 16).translate(w[0], w[1], AZ), m);
  b.add(MT.steel, K.cylZ(0.042, 0.14, 14).translate(w[0], w[1], AZ + 0.11), m);
}
function tbInto(K, MT, b, m, x) {
  const X = x + ARM;
  b.add(MT.steel, K.cylZ(0.028, 2.08, 12).translate(X, PIVY, 0.06), m);
  b.add(MT.iron, K.cylZ(0.045, 0.08, 12).translate(X, PIVY, 1.06), m);
  b.add(MT.iron, K.cylZ(0.045, 0.08, 12).translate(X, PIVY, -0.94), m);
  b.add(MT.dark, K.box(0.12, 0.12, 0.05).translate(X, PIVY, -0.99), m);
}
const SHK = (x) => [[x + 0.2, 0.53, 1.09], [x + 0.06, 1.0, 1.09]];
function shkInto(K, MT, b, m, x) {
  const [a, c] = SHK(x);
  b.add(MT.dark, K.rodG(lerp3(a, c, 0.38), c, 0.045, 0.045, 16), m);
  b.add(MT.bright, K.rodG(a, lerp3(a, c, 0.42), 0.02, 0.02, 10), m);
  for (const p of [a, c]) b.add(MT.dark, K.cylZ(0.035, 0.08, 12).translate(p[0], p[1], p[2]), m);
}
function rrInto(K, MT, b, m, x) {
  for (const s of [1, -1]) {
    const z = TZ + s * 0.07;
    b.add(MT.olive, K.cylZ(0.095, 0.055, 24).translate(x, RR.y, z), m);
    b.add(MT.rubber, K.lathe([[0.095, -0.03], [0.11, -0.03], [0.11, 0.03], [0.095, 0.03], [0.095, -0.03]], 28).rotateX(Math.PI / 2).translate(x, RR.y, z), m);
  }
  b.add(MT.steel, K.cylZ(0.03, 0.5, 12).translate(x, RR.y, 1.25), m);
  b.add(MT.dark, K.box(0.12, 0.14, 0.08).translate(x, RR.y, 1.07), m);
}
function sprInto(K, MT, b, m) {
  const { x, y } = SPR, holes = K.hi ? [0, 1, 2, 3, 4, 5].map((i) => K.circ(0.235 * Math.cos((i * TAU) / 6), 0.235 * Math.sin((i * TAU) / 6), 0.035, 12)) : [];
  const ring = () => K.ext(K.shape(K.gearPts(13, 0.3, 0.348), [K.circ(0, 0, 0.17, 28)].concat(holes)), 0.045, 0.004);
  for (const s of [1, -1]) b.add(MT.steel, ring().translate(x, y, TZ + s * 0.1), m);
  b.add(MT.olive, K.cylZ(0.2, 0.26, 28).translate(x, y, TZ - 0.02), m);
  b.add(MT.olive, K.cylZ(0.25, 0.03, 32).translate(x, y, TZ - 0.135), m);
  b.add(MT.dark, K.cylZ(0.12, 0.06, 20).translate(x, y, TZ + 0.14), m);
  if (K.hi) for (let i = 0; i < 8; i++) { const a = (i * TAU) / 8; b.add(MT.steel, K.cylZ(0.014, 0.02, 6).translate(x + 0.16 * Math.cos(a), y + 0.16 * Math.sin(a), TZ + 0.115), m); }
}
function idlInto(K, MT, b, m) {
  const { x, y } = IDL;
  for (const s of [1, -1]) {
    const rot = (g) => g.rotateX((s * Math.PI) / 2).translate(x, y, TZ + s * 0.09);
    b.add(MT.olive, rot(K.lathe(IDP, 40)), m);
    b.add(MT.steel, rot(K.lathe([[0.28, -0.05], [0.3, -0.05], [0.3, 0.05], [0.28, 0.05], [0.28, -0.05]], 40)), m);
  }
  b.add(MT.dark, K.cylZ(0.07, 0.3, 16).translate(x, y, TZ), m);
  b.add(MT.steel, K.lathe(CAP, 16).rotateX(Math.PI / 2).translate(x, y, TZ + 0.14), m);
}
const TNS = [[2.3, 0.88, 1.12], [2.85, 0.665, 1.12]];
function tensInto(K, MT, b, m) {
  const [a, c] = TNS, mid = lerp3(a, c, 0.55);
  b.add(MT.dark, K.rodG(a, mid, 0.045, 0.045, 14), m);
  b.add(MT.bright, K.rodG(mid, c, 0.022, 0.022, 10), m);
  b.add(MT.iron, K.rodG(lerp3(a, c, 0.53), lerp3(a, c, 0.63), 0.05, 0.05, 6), m);
  for (const p of [a, c]) b.add(MT.dark, K.cylZ(0.035, 0.09, 12).translate(p[0], p[1], p[2]), m);
}
// их биеийн хажуун дахь суурь: тохой (кривошип), бортын редукторын хүрд, хязгаарлагч, бэхэлгээ
function frameInto(K, MT, b, m) {
  const p = [2.7, 0.78], w = [IDL.x, IDL.y], l = Math.hypot(w[0] - p[0], w[1] - p[1]), an = Math.atan2(w[1] - p[1], w[0] - p[0]);
  b.add(MT.dark, K.box(l, 0.09, 0.07).rotateZ(an).translate((p[0] + w[0]) / 2, (p[1] + w[1]) / 2, 1.13), m);
  b.add(MT.dark, K.cylZ(0.075, 0.12, 16).translate(p[0], p[1], 1.09), m);
  b.add(MT.steel, K.cylZ(0.045, 0.2, 12).translate(w[0], w[1], 1.22), m);
  b.add(MT.dark, K.box(0.14, 0.12, 0.06).translate(2.28, 0.9, 1.06), m);
  b.add(MT.olive, K.cylZ(0.2, 0.22, 28).translate(SPR.x, SPR.y, 1.14), m);
  for (const x of [WX[0], WX[5]]) b.add(MT.rubber, K.box(0.12, 0.08, 0.1).translate(x + 0.12, 0.8, 1.08), m);
  for (const x of [WX[1], WX[4]]) b.add(MT.dark, K.box(0.12, 0.1, 0.08).translate(x + 0.06, 1.02, 1.07), m);
}
function gearInto(K, MT, b, m) {
  for (const x of WX) { rwInto(K, MT, b, m, x); armInto(K, MT, b, m, x); }
  for (const x of RR.x) rrInto(K, MT, b, m, x);
  for (const x of [WX[1], WX[4]]) shkInto(K, MT, b, m, x);
  sprInto(K, MT, b, m); idlInto(K, MT, b, m); tensInto(K, MT, b, m); frameInto(K, MT, b, m);
}

/* ======================= их бие ======================= */
function hullInto(K, MT, b) {
  const A = MT.arm, t = PT;
  b.add(A, K.box(2.85 + 3.3, t, 2 * HWI).translate((2.85 - 3.3) / 2, HB + t / 2, 0));
  for (const s of [-1, 1]) b.add(A, K.ext(K.shape(SIDE_LO), t, 0).translate(0, 0, s * (HWI - t / 2)));
  b.add(A, K.slab([2.85, HB], GN, t, -HWI, HWI));
  b.add(A, K.slab(GN, [gx(SPY), SPY], t, -HWI, HWI));
  b.add(A, K.slab([gx(SPY), SPY], GT, t, -HWO, HWO));
  b.add(A, K.slab([HXR, 0.62], [-3.3, HB], t, -HWI, HWI));
  b.add(A, K.box(t, SPY - 0.62, 2 * HWI).translate(HXR + t / 2, (SPY + 0.62) / 2, 0));
  b.add(A, K.box(t, HD - SPY, 2 * HWO).translate(HXR + t / 2, (HD + SPY) / 2, 0));
  for (const s of [-1, 1]) {
    b.add(A, K.box(gx(SPY) - HXR, t, HWO - HWI).translate((gx(SPY) + HXR) / 2, SPY + t / 2, (s * (HWI + HWO)) / 2));
    b.add(A, K.ext(K.shape([[HXR, SPY], [gx(SPY), SPY], [GT[0], HD], [HXR, HD]]), t, 0).translate(0, 0, s * (HWO - t / 2)));
  }
  b.add(A, K.ext(K.shape([[GT[0], -HWO], [GT[0], HWO], [BULK, HWO], [BULK, -HWO]], [K.circ(TX, 0, RING_R, 56)]), t, 0), K.mat([0, HD - t / 2, 0]).multiply(K.XZ));
  b.add(A, K.box(t, HD - HB - 0.08, 2 * HWI - 0.06).translate(BULK, (HD + HB) / 2 - 0.02, 0));
}
// гадна тоноглол: далавч, долгион хаалт, арын хавтангийн сараалж, гэрэл, дэгээ
function hullExtInto(K, MT, b) {
  for (const s of [-1, 1]) {
    b.add(MT.olive, K.slab([gx(SPY) - 0.02, SPY], [3.62, 1.1], 0.02, s * 1.04, s * 1.77));
    b.add(MT.olive, K.slab([-3.62, 1.16], [HXR, SPY], 0.02, s * 1.04, s * 1.77));
    b.add(MT.rubber, K.box(0.015, 0.16, 0.6).translate(3.61, 1.02, s * 1.4));
    b.add(MT.dark, K.box(0.05, 0.26, 0.5).translate(HXR - 0.02, 1.02, s * 0.75));
    for (let i = 0; i < 5; i++) b.add(MT.black, K.box(0.03, 0.025, 0.46).translate(HXR - 0.05, 0.92 + i * 0.05, s * 0.75));
    b.add(MT.red, K.box(0.03, 0.06, 0.1).translate(HXR - 0.02, 1.33, s * 1.55));
    b.add(MT.iron, K.torus(0.06, 0.018, 6, 14, Math.PI * 1.6).rotateY(Math.PI / 2).rotateX(0.4).translate(HXR - 0.08, 0.72, s * 0.62));
    b.add(MT.dark, K.box(0.08, 0.12, 0.12).translate(HXR - 0.03, 0.72, s * 0.62));
  }
  b.add(MT.olive, K.slab([3.0, 1.1], [3.08, 1.24], 0.015, -0.98, 0.98));
  b.add(MT.olive, K.rbox(0.24, 0.32, 0.78, 0.02).translate(HXR - 0.13, 1.22, 0));
}
function deckInto(K, MT, b) {
  b.add(MT.arm, K.box(BULK - HXR, PT, 2 * HWO).translate((BULK + HXR) / 2, HD - PT / 2, 0));
  for (const s of [-1, 1]) {
    b.add(MT.dark, K.box(0.94, 0.02, 0.72).translate(-2.85, HD + 0.01, s * 0.5));
    for (let i = 0; i < 10; i++) b.add(MT.black, K.box(0.035, 0.03, 0.66).translate(-3.25 + i * 0.089, HD + 0.03, s * 0.5));
    b.add(MT.olive, K.rbox(1.5, 0.22, 0.26, 0.02).translate(-2.25, HD + 0.11, s * 1.56));
    b.add(MT.dark, K.box(1.46, 0.015, 0.03).translate(-2.25, HD + 0.2, s * 1.43));
    b.add(MT.dark, K.cylX(0.025, 0.35, 8).translate(-1.2, HD + 0.025, s * 0.85));
  }
  b.add(MT.dark, K.box(0.5, 0.02, 1.16).translate(-1.45, HD + 0.01, 0));
  for (let i = 0; i < 9; i++) b.add(MT.black, K.box(0.46, 0.03, 0.04).translate(-1.45, HD + 0.03, -0.48 + i * 0.12));
  for (const z of [-1.0, 0, 1.0]) b.add(MT.steel, K.torus(0.045, 0.009, 6, 12, Math.PI).translate(-2.0, HD, z));
}
function driverInto(K, MT, b) {
  b.add(MT.black, K.rbox(0.36, 0.06, 0.4, 0.02).translate(2.12, 0.6, 0));
  b.add(MT.black, K.rbox(0.05, 0.36, 0.38, 0.02).rotateZ(0.35).translate(1.93, 0.8, 0));
  for (const s of [-1, 1]) b.add(MT.steel, K.rodG([2.42, 0.52, s * 0.17], [2.36, 0.9, s * 0.2], 0.014));
  b.add(MT.black, K.rbox(0.18, 0.12, 0.5, 0.02).translate(2.58, 1.02, 0));
}

/* ======================= хөдөлгүүр-дамжуулгын тасалгаа (дэлхийн координат) ======================= */
function engInto(K, MT, b) {
  const xc = (EX0 + EX1) / 2, l = EX1 - EX0;
  b.add(MT.eng, K.rbox(l, 0.34, 0.62, 0.03).translate(xc, 0.73, 0));
  b.add(MT.engD, K.rbox(l * 0.9, 0.12, 0.46, 0.02).translate(xc, 0.53, 0));
  for (const s of [-1, 1]) {
    const a = s * 0.55, uy = Math.cos(a), uz = Math.sin(a);
    b.add(MT.eng, K.rbox(l * 0.96, 0.34, 0.21, 0.02).rotateX(a).translate(xc, 0.9 + uy * 0.12, s * 0.17 + uz * 0.12));
    b.add(MT.engD, K.rbox(l * 0.9, 0.07, 0.24, 0.02).rotateX(a).translate(xc, 0.9 + uy * 0.32, s * 0.17 + uz * 0.32));
    b.add(MT.iron, K.cylX(0.035, l * 0.9, 12).translate(xc, 0.98, s * 0.44));
    if (K.hi) for (let i = 0; i < 6; i++) b.add(MT.iron, K.cylZ(0.022, 0.08, 8).translate(EX0 + 0.12 + (i * l) / 6.3, 0.99, s * 0.39));
    b.add(MT.bright, K.cylX(0.1, 0.12, 20).translate(EX0 + 0.08, 1.17, s * 0.3));
    b.add(MT.iron, K.cylX(0.085, 0.1, 18).translate(EX0 + 0.2, 1.17, s * 0.3));
  }
  b.add(MT.engD, K.rbox(l * 0.8, 0.1, 0.16, 0.02).translate(xc, 1.12, 0));
  b.add(MT.eng, K.rbox(0.22, 0.14, 0.14, 0.02).translate(EX1 - 0.17, 1.05, 0));
  b.add(MT.engD, K.cylX(0.33, 0.07, 32).translate(EX0 - 0.035, 0.73, 0));
  b.add(MT.steel, K.cylX(0.14, 0.04, 24).translate(EX1 + 0.025, 0.75, 0));
  b.add(MT.steel, K.cylX(0.07, 0.04, 16).translate(EX1 + 0.025, 1.0, -0.26));
  b.add(MT.eng, K.cylX(0.09, 0.2, 18).translate(EX1 - 0.09, 1.0, -0.26));
  b.add(MT.yellow, K.cyl(0.055, 0.055, 0.16, 14).translate(EX1 - 0.3, 0.68, 0.36));
  for (const x of [EX0 + 0.12, EX1 - 0.12]) for (const s of [-1, 1]) b.add(MT.rubber, K.box(0.12, 0.06, 0.1).translate(x, 0.5, s * 0.36));
}
function gbxInto(K, MT, b) {
  b.add(MT.eng, K.rbox(0.82, 0.5, 1.5, 0.04).translate(-2.88, 0.77, 0));
  b.add(MT.engD, K.cylX(0.3, 0.1, 30).translate(-2.45, 0.73, 0));
  for (const s of [-1, 1]) { b.add(MT.engD, K.cylZ(0.13, 0.06, 20).translate(SPR.x, SPR.y, s * 0.77)); b.add(MT.engD, K.rbox(0.36, 0.3, 0.05, 0.02).translate(-2.7, 0.82, s * 0.76)); }
  for (let i = 0; i < 5; i++) b.add(MT.engD, K.box(0.03, 0.04, 1.3).translate(-3.2 + i * 0.15, 1.04, 0));
  b.add(MT.black, K.rbox(0.22, 0.12, 0.3, 0.02).translate(-2.68, 1.07, 0.32));
}
function fdInto(K, MT, b, s) {
  b.add(MT.engD, K.cylZ(0.21, 0.14, 28).translate(SPR.x, SPR.y, s * 0.93));
  b.add(MT.engD, K.cylZ(0.12, 0.2, 20).translate(SPR.x, SPR.y, s * 0.93));
  for (let i = 0; i < 8; i++) { const a = (i * TAU) / 8; b.add(MT.steel, K.cylZ(0.014, 0.16, 6).translate(SPR.x + 0.17 * Math.cos(a), SPR.y + 0.17 * Math.sin(a), s * 0.93)); }
}
const FAN = (z) => [-2.85, 1.17, z];
function fanInto(K, MT, b, z) {
  const c = FAN(z);
  b.add(MT.engD, K.lathe([[0.29, -0.05], [0.33, -0.05], [0.33, 0.05], [0.29, 0.05], [0.29, -0.05]], 40).translate(c[0], c[1], c[2]));
  b.add(MT.iron, K.cyl(0.07, 0.07, 0.08, 16).translate(c[0], c[1], c[2]));
  for (let i = 0; i < 7; i++) b.add(MT.rad, K.box(0.21, 0.012, 0.08).rotateX(0.45).translate(0.18, 0, 0).rotateY((i * TAU) / 7).translate(c[0], c[1], c[2]));
  b.add(MT.engD, K.cyl(0.035, 0.035, 0.12, 10).translate(c[0], c[1] - 0.1, c[2]));
  b.add(MT.engD, K.box(0.64, 0.025, 0.05).translate(c[0], c[1] - 0.04, c[2]));
}
function radInto(K, MT, b, z) {
  b.add(MT.rad, K.box(0.84, 0.12, 0.66).translate(-2.85, 1.31, z));
  for (let i = 0; i < 12; i++) b.add(MT.engD, K.box(0.012, 0.125, 0.64).translate(-3.23 + i * 0.07, 1.31, z));
  for (const x of [-3.3, -2.4]) b.add(MT.engD, K.box(0.06, 0.14, 0.7).translate(x, 1.31, z));
  b.add(MT.engD, K.cylX(0.025, 0.3, 8).translate(-2.25, 1.3, z * 0.7));
}
function airfInto(K, MT, b) {
  b.add(MT.olive, K.cyl(0.15, 0.15, 0.42, 28).translate(-1.17, 0.95, 0.42));
  b.add(MT.dark, K.cyl(0.16, 0.16, 0.04, 28).translate(-1.17, 1.18, 0.42));
  b.add(MT.engD, K.tube([[-1.2, 1.1, 0.29], [-1.33, 1.14, 0.12], [-1.55, 1.14, 0.03]], 0.05, 16, 10));
  for (const y of [0.82, 1.08]) b.add(MT.steel, K.torus(0.152, 0.006, 4, 28).rotateX(Math.PI / 2).translate(-1.17, y, 0.42));
}
function exhInto(K, MT, b) {
  for (const s of [-1, 1]) {
    b.add(MT.iron, K.tube([[EX0 + 0.02, 1.2, s * 0.3], [-2.45, 1.08, s * 0.7], [-2.62, 1.0, s * 0.9], [-3.0, 1.0, s * 0.88], [-3.43, 1.0, s * 0.86]], 0.05, 30, 10));
    b.add(MT.engD, K.cylX(0.07, 0.05, 14).translate(-3.42, 1.0, s * 0.86));
  }
}
function fuelInto(K, MT, b, z) {
  b.add(MT.olive, K.rbox(1.75, 0.17, 0.6, 0.03).translate(-2.02, 1.325, z));
  b.add(MT.dark, K.cyl(0.05, 0.05, 0.02, 14).translate(-2.02, 1.415, z));
  b.add(MT.engD, K.cylZ(0.015, 0.1, 8).translate(-1.2, 1.28, z - Math.sign(z) * 0.33));
}
function batInto(K, MT, b) {
  b.add(MT.dark, K.box(0.3, 0.03, 0.52).translate(-1.17, 0.545, -0.55));
  for (const z of [-0.43, -0.67]) {
    b.add(MT.black, K.rbox(0.26, 0.22, 0.2, 0.01).translate(-1.17, 0.67, z));
    b.add(MT.red, K.cyl(0.016, 0.016, 0.03, 8).translate(-1.12, 0.795, z + 0.05));
    b.add(MT.steel, K.cyl(0.016, 0.016, 0.03, 8).translate(-1.22, 0.795, z - 0.05));
  }
}

/* ======================= цамхаг (орон нутгийн координат, m — суурь) ======================= */
const BAR = [[0.062, 0.95], [0.128, 0.95], [0.128, 1.25], [0.112, 1.32], [0.107, 1.8], [0.1, 3.3], [0.096, 4.1], [0.091, 5.2], [0.088, 6.1], [0.102, 6.12], [0.102, 6.3], [0.062, 6.3], [0.062, 6.0]];
const RACE = [[0.94, -0.05], [1.03, -0.05], [1.03, 0], [0.94, 0], [0.94, -0.05]];
const tsc = (p, k = 0.93) => [-0.3 + (p[0] + 0.3) * k, p[1] * k];
function shellSolidInto(K, MT, b, m) {
  b.add(MT.arm, K.loft(TPB, TPT, 0, THT), m);
  b.add(MT.dark, K.lathe(RACE, 48), m);
}
// зүсэлттэй бүрхүүл: зөвхөн зүүн (−z) хана, дээврийн зүүн тал
function shellCutInto(K, MT, b, m) {
  for (const [i, j] of [[1, 2], [2, 3], [3, 4], [4, 5]]) {
    const B0 = TPB[i], B1 = TPB[j], T0 = TPT[i], T1 = TPT[j], b0 = tsc(B0), b1 = tsc(B1), t0 = tsc(T0), t1 = tsc(T1);
    b.add(MT.arm, K.hexa([[B0[0], 0, B0[1]], [B1[0], 0, B1[1]], [b1[0], 0, b1[1]], [b0[0], 0, b0[1]], [T0[0], THT, T0[1]], [T1[0], THT, T1[1]], [t1[0], THT, t1[1]], [t0[0], THT, t0[1]]]), m);
  }
  const R = TPT.slice(0, 6); b.add(MT.arm, K.loft(R, R, THT - 0.05, THT), m);
  b.add(MT.cut, K.box(3.18, 0.05, 0.006).translate(-0.35, THT - 0.025, 0.004), m);
  b.add(MT.dark, K.lathe(RACE, 48), m);
}
function mantletInto(K, MT, b, m) {
  b.add(MT.olive, K.rbox(0.38, 0.52, 0.82, 0.05).translate(1.6, GUNY, 0), m);
  b.add(MT.olive, K.rbox(0.2, 0.3, 0.3, 0.03).translate(1.84, GUNY, 0), m);
  b.add(MT.black, K.cylX(0.03, 0.06, 12).translate(1.8, GUNY - 0.13, 0.3), m);
  b.add(MT.optic, K.box(0.04, 0.09, 0.13).translate(1.8, GUNY + 0.14, -0.28), m);
}
function cradleInto(K, MT, b, m) {
  b.add(MT.dark, K.rbox(0.55, 0.3, 0.34, 0.02).translate(1.2, GUNY, 0), m);
  b.add(MT.steel, K.cylZ(0.06, 1.5, 16).translate(1.2, GUNY, 0), m);
  for (const s of [-1, 1]) b.add(MT.dark, K.rbox(0.2, 0.22, 0.12, 0.02).translate(1.2, GUNY, s * 0.74), m);
}
function barrelInto(K, MT, b, m) { b.add(MT.olive, K.lathe(BAR, 36).rotateZ(-Math.PI / 2).translate(0, GUNY, 0), m); b.add(MT.black, K.cylX(0.062, 0.01, 16).translate(6.0, GUNY, 0), m); }
function sleeveInto(K, MT, b, m) {
  for (const [a, c] of [[1.96, 3.3], [4.1, 5.15], [5.25, 6.05]]) {
    b.add(MT.olive, K.cylX(0.118, c - a, 28).translate((a + c) / 2, GUNY, 0), m);
    for (const x of [a + 0.025, c - 0.025]) b.add(MT.dark, K.cylX(0.124, 0.035, 28).translate(x, GUNY, 0), m);
  }
}
function evacInto(K, MT, b, m) {
  b.add(MT.olive, K.lathe([[0.1, 3.3], [0.135, 3.34], [0.152, 3.42], [0.152, 3.96], [0.135, 4.04], [0.098, 4.1]], 32).rotateZ(-Math.PI / 2).translate(0, GUNY, 0), m);
  b.add(MT.dark, K.cylX(0.157, 0.03, 32).translate(3.68, GUNY, 0), m);
}
function breechInto(K, MT, b, m) {
  b.add(MT.iron, K.rbox(0.68, 0.42, 0.46, 0.03).translate(0.62, GUNY, 0), m);
  for (const s of [-1, 1]) b.add(MT.iron, K.rbox(0.14, 0.08, 0.1, 0.015).translate(0.55, GUNY + 0.25, s * 0.15), m);
  b.add(MT.steel, K.tube([[0.5, GUNY - 0.1, 0.24], [0.42, GUNY - 0.2, 0.34], [0.3, GUNY - 0.2, 0.36]], 0.016, 10, 6), m);
  b.add(MT.yellow, K.box(0.06, 0.05, 0.05).translate(0.29, GUNY - 0.2, 0.36), m);
}
function wedgeInto(K, MT, b, m) { b.add(MT.bright, K.rbox(0.08, 0.34, 0.3, 0.015).translate(0.26, GUNY, 0), m); }
function recInto(K, MT, b, m, s) {
  const y = GUNY + 0.27, z = s * 0.15, r = s > 0 ? 0.055 : 0.065;
  b.add(MT.dark, K.cylX(r, 0.88, 20).translate(1.02, y, z), m);
  b.add(MT.iron, K.cylX(r + 0.007, 0.05, 20).translate(1.44, y, z), m);
  b.add(MT.bright, K.cylX(0.022, 0.12, 10).translate(0.53, y, z), m);
  if (s > 0) b.add(MT.yellow, K.cyl(0.015, 0.015, 0.05, 8).translate(1.3, y + 0.07, z), m);
  else { b.add(MT.dark, K.cyl(0.035, 0.035, 0.03, 16).translate(1.1, y + 0.08, z), m); b.add(MT.lamp, K.cyl(0.03, 0.03, 0.005, 16).translate(1.1, y + 0.097, z), m); }
}
function coaxInto(K, MT, b, m) {
  const y = GUNY - 0.13, z = 0.3;
  b.add(MT.black, K.rbox(0.5, 0.11, 0.09, 0.01).translate(1.2, y, z), m);
  b.add(MT.iron, K.cylX(0.016, 0.36, 10).translate(1.63, y, z), m);
  b.add(MT.olive, K.rbox(0.2, 0.16, 0.12, 0.01).translate(1.05, y - 0.12, z + 0.08), m);
}
function gpsHeadInto(K, MT, b, m) {
  const x = 0.8, z = -0.72;
  b.add(MT.olive, K.rbox(0.36, 0.26, 0.3, 0.03).translate(x, THT + 0.13, z), m);
  b.add(MT.optic, K.box(0.02, 0.14, 0.22).translate(x + 0.18, THT + 0.14, z), m);
  b.add(MT.dark, K.box(0.05, 0.03, 0.3).translate(x + 0.17, THT + 0.24, z), m);
}
function gpsBodyInto(K, MT, b, m) {
  const x = 0.78, z = -0.72;
  b.add(MT.dark, K.rbox(0.28, 0.48, 0.22, 0.02).translate(x, THT - 0.24, z), m);
  b.add(MT.black, K.cylX(0.035, 0.14, 12).translate(x - 0.2, THT - 0.32, z), m);
  b.add(MT.rubber, K.rbox(0.05, 0.08, 0.14, 0.02).translate(x - 0.29, THT - 0.32, z), m);
}
function lrfInto(K, MT, b, m) {
  b.add(MT.dark, K.rbox(0.18, 0.14, 0.12, 0.015).translate(0.8, THT - 0.3, -0.55), m);
  b.add(MT.optic, K.cylX(0.03, 0.02, 14).translate(0.9, THT - 0.3, -0.55), m);
}
function cpsInto(K, MT, b, m, inner) {
  const x = -0.1, z = -0.35;
  b.add(MT.dark, K.cyl(0.17, 0.17, 0.06, 28).translate(x, THT + 0.03, z), m);
  b.add(MT.olive, K.cyl(0.13, 0.14, 0.22, 28).translate(x, THT + 0.17, z), m);
  b.add(MT.optic, K.box(0.03, 0.09, 0.16).translate(x + 0.13, THT + 0.18, z), m);
  b.add(MT.dark, K.cyl(0.14, 0.13, 0.03, 28).translate(x, THT + 0.295, z), m);
  if (inner) { b.add(MT.dark, K.cyl(0.06, 0.06, 0.34, 14).translate(x, THT - 0.17, z), m); b.add(MT.black, K.cylX(0.03, 0.1, 10).translate(x - 0.1, THT - 0.25, z), m); }
}
function gyroInto(K, MT, b, m) {
  b.add(MT.dark, K.rbox(0.32, 0.2, 0.16, 0.015).translate(0.25, 0.46, -0.96), m);
  b.add(MT.black, K.cylZ(0.022, 0.05, 10).translate(0.15, 0.46, -0.86), m);
  b.add(MT.yellow, K.box(0.12, 0.05, 0.006).translate(0.28, 0.5, -0.878), m);
}
const EDR = [[0.82, -0.08, -0.3], [1.12, GUNY - 0.15, -0.12]];
function edrvInto(K, MT, b, m) {
  const [a, c] = EDR;
  b.add(MT.dark, K.rodG(a, lerp3(a, c, 0.6), 0.05, 0.05, 14), m);
  b.add(MT.bright, K.rodG(lerp3(a, c, 0.55), c, 0.024, 0.024, 10), m);
  b.add(MT.dark, K.rbox(0.22, 0.12, 0.16, 0.015).translate(0.8, -0.15, -0.33), m);
  b.add(MT.steel, K.cylZ(0.03, 0.08, 10).translate(c[0], c[1], c[2]), m);
  b.add(MT.dark, K.torus(0.08, 0.01, 6, 20).rotateY(Math.PI / 2).translate(0.66, -0.08, -0.33), m);
}
function tdrvInto(K, MT, b, m) {
  const x = 0.45, z = -0.82;
  b.add(MT.dark, K.rbox(0.22, 0.14, 0.22, 0.02).translate(x, 0.0, z), m);
  b.add(MT.eng, K.cyl(0.08, 0.08, 0.26, 20).translate(x, 0.2, z), m);
  b.add(MT.steel, K.cyl(0.05, 0.05, 0.05, 12).translate(x, -0.1, z), m);
  b.add(MT.dark, K.torus(0.09, 0.01, 6, 20).rotateY(Math.PI / 2).translate(x - 0.14, 0.05, z + 0.05), m);
}
function ammoInto(K, MT, b, m) {
  b.add(MT.olive, K.rbox(0.52, 0.52, 1.6, 0.02).translate(-1.56, 0.33, 0), m);
  for (const s of [-1, 1]) { b.add(MT.dark, K.box(0.012, 0.44, 0.74).translate(-1.295, 0.33, s * 0.39), m); b.add(MT.yellow, K.box(0.03, 0.12, 0.03).translate(-1.28, 0.33, s * 0.08), m); }
}
function seatInto(K, MT, b, m, p) {
  b.add(MT.black, K.rbox(0.3, 0.06, 0.3, 0.02).translate(p[0], p[1], p[2]), m);
  b.add(MT.black, K.rbox(0.05, 0.3, 0.28, 0.02).translate(p[0] - 0.16, p[1] + 0.17, p[2]), m);
  b.add(MT.dark, K.cyl(0.02, 0.02, p[1] + 0.62, 8).translate(p[0], (p[1] - 0.62) / 2, p[2]), m);
}
function basketInto(K, MT, b, m, floor = true) {
  if (floor) b.add(MT.dark, K.cyl(0.95, 0.95, 0.03, 40).translate(0, -0.62, 0), m);
  for (let i = 0; i < 8; i++) { const a = (i * TAU) / 8 + 0.2; b.add(MT.dark, K.cyl(0.018, 0.018, 0.62, 8).translate(0.95 * Math.cos(a), -0.31, 0.95 * Math.sin(a)), m); }
  b.add(MT.dark, K.torus(0.95, 0.012, 6, 48).rotateX(Math.PI / 2).translate(0, -0.3, 0), m);
  for (const p of [[0.25, -0.25, -0.5], [-0.55, 0.0, -0.62], [-0.35, -0.35, 0.6]]) seatInto(K, MT, b, m, p);
}
// дээврийн жижиг эд анги, арын тавиур (A, D-ийн бүтэн цамхагт)
function roofInto(K, MT, b, m) {
  b.add(MT.dark, K.lathe([[0.12, 0], [0.12, 0.04], [0.08, 0.08], [0.001, 0.09]], 20).translate(-0.3, THT, 0.15), m);
  for (const s of [-1, 1]) { b.add(MT.dark, K.cyl(0.04, 0.05, 0.08, 12).translate(-1.6, THT + 0.04, s * 0.7), m); b.add(MT.black, K.cyl(0.006, 0.01, 1.6, 6).translate(-1.6, THT + 0.88, s * 0.7), m); }
  for (const [x, z] of [[0.6, 0.92], [0.6, -0.92], [-1.5, 0.86], [-1.5, -0.86]]) b.add(MT.dark, K.torus(0.045, 0.012, 6, 14).translate(x, THT + 0.05, z), m);
  const rail = [[-1.0, 0, 1.33], [-1.7, 0, 1.22], [-2.2, 0, 0.85], [-2.24, 0, 0], [-2.2, 0, -0.85], [-1.7, 0, -1.22], [-1.0, 0, -1.33]];
  for (const y of [0.24, 0.6]) b.add(MT.dark, K.tube(rail.map((p) => [p[0], y, p[2]]), 0.014, 36, 6), m);
  for (const p of rail) b.add(MT.dark, K.cyl(0.014, 0.014, 0.4, 6).translate(p[0], 0.42, p[2]), m);
  b.add(MT.canvas, K.cylZ(0.13, 1.3, 16).translate(-2.1, 0.42, 0), m);
  b.add(MT.dark, K.cyl(0.015, 0.015, 0.45, 6).translate(-1.85, THT + 0.22, 0), m);
  b.add(MT.dark, K.cyl(0.04, 0.04, 0.05, 12).translate(-1.85, THT + 0.46, 0), m);
}
function cupolaInto(K, MT, b, m) {
  const c = [-0.75, THT, -0.62];
  b.add(MT.olive, K.lathe([[0.27, 0], [0.38, 0], [0.38, 0.1], [0.34, 0.17], [0.27, 0.17], [0.27, 0]], 36).translate(c[0], c[1], c[2]), m);
  for (let i = 0; i < 6; i++) b.add(MT.optic, K.box(0.03, 0.06, 0.12).translate(0.355, 0.11, 0).rotateY((i * TAU) / 6 + 0.3).translate(c[0], c[1], c[2]), m);
  b.add(MT.olive, K.cyl(0.29, 0.29, 0.045, 32).translate(c[0], c[1] + 0.19, c[2]), m);
  b.add(MT.dark, K.box(0.1, 0.05, 0.3).translate(c[0] - 0.28, c[1] + 0.19, c[2]), m);
  b.add(MT.steel, K.torus(0.05, 0.008, 6, 12, Math.PI).translate(c[0] + 0.1, c[1] + 0.215, c[2]), m);
}
function mgInto(K, MT, b, m) {
  const p = [-0.48, THT + 0.17, -0.42];
  b.add(MT.dark, K.cyl(0.035, 0.04, 0.2, 12).translate(p[0], p[1] + 0.1, p[2]), m);
  b.add(MT.black, K.rbox(0.5, 0.11, 0.09, 0.01).translate(p[0] + 0.05, p[1] + 0.26, p[2]), m);
  b.add(MT.iron, K.cylX(0.02, 0.75, 10).translate(p[0] + 0.66, p[1] + 0.27, p[2]), m);
  b.add(MT.iron, K.cylX(0.03, 0.08, 10).translate(p[0] + 1.0, p[1] + 0.27, p[2]), m);
  b.add(MT.olive, K.rbox(0.2, 0.16, 0.1, 0.01).translate(p[0], p[1] + 0.2, p[2] + 0.1), m);
  b.add(MT.black, K.box(0.05, 0.08, 0.03).translate(p[0] + 0.1, p[1] + 0.34, p[2]), m);
  for (const s of [-1, 1]) b.add(MT.black, K.rodG([p[0] - 0.2, p[1] + 0.26, p[2] + s * 0.04], [p[0] - 0.3, p[1] + 0.2, p[2] + s * 0.08], 0.012), m);
}
function hatchLInto(K, MT, b, m) {
  const c = [-0.55, THT, 0.6];
  b.add(MT.dark, K.lathe([[0.25, 0], [0.31, 0], [0.31, 0.04], [0.25, 0.04], [0.25, 0]], 32).translate(c[0], c[1], c[2]), m);
  b.add(MT.olive, K.cyl(0.27, 0.27, 0.04, 32).translate(c[0], c[1] + 0.06, c[2]), m);
  b.add(MT.dark, K.box(0.09, 0.05, 0.26).translate(c[0] - 0.3, c[1] + 0.06, c[2]), m);
  b.add(MT.steel, K.torus(0.05, 0.008, 6, 12, Math.PI).translate(c[0] + 0.1, c[1] + 0.08, c[2]), m);
}
function smkInto(K, MT, b, m, s) {
  b.add(MT.dark, K.rbox(0.62, 0.1, 0.08, 0.015).translate(0.47, 0.34, s * 1.19), m);
  const d = [0.28, 0.7, s * 0.66], l = Math.hypot(d[0], d[1], d[2]), u = d.map((v) => v / l);
  for (let i = 0; i < 4; i++) {
    const p0 = [0.25 + i * 0.145, 0.38, s * 1.22], p1 = [p0[0] + u[0] * 0.24, p0[1] + u[1] * 0.24, p0[2] + u[2] * 0.24];
    b.add(MT.olive, K.rodG(p0, p1, 0.042, 0.042, 14), m);
    b.add(MT.black, K.rodG(p1, [p1[0] + u[0] * 0.01, p1[1] + u[1] * 0.01, p1[2] + u[2] * 0.01], 0.036, 0.036, 14), m);
  }
}
function turretFullInto(K, MT, b, m, inner) {
  shellSolidInto(K, MT, b, m); mantletInto(K, MT, b, m); barrelInto(K, MT, b, m); sleeveInto(K, MT, b, m); evacInto(K, MT, b, m);
  gpsHeadInto(K, MT, b, m); cpsInto(K, MT, b, m, inner); roofInto(K, MT, b, m);
  if (inner) { cradleInto(K, MT, b, m); breechInto(K, MT, b, m); wedgeInto(K, MT, b, m); recInto(K, MT, b, m, 1); recInto(K, MT, b, m, -1); coaxInto(K, MT, b, m); gpsBodyInto(K, MT, b, m); basketInto(K, MT, b, m, false);
    }
}

/* ======================= их биеийн гадна эд анги (A) ======================= */
function hatchDInto(K, MT, b) {
  const c = [1.92, HD, 0];
  b.add(MT.dark, K.lathe([[0.22, 0], [0.28, 0], [0.28, 0.035], [0.22, 0.035], [0.22, 0]], 32).translate(c[0], c[1], c[2]));
  b.add(MT.olive, K.cyl(0.25, 0.25, 0.05, 32).translate(c[0], c[1] + 0.06, c[2]));
  b.add(MT.dark, K.box(0.26, 0.06, 0.1).translate(c[0] - 0.08, c[1] + 0.06, c[2] + 0.27));
  b.add(MT.steel, K.torus(0.05, 0.008, 6, 12, Math.PI).translate(c[0] + 0.1, c[1] + 0.09, c[2]));
}
function periInto(K, MT, b) { for (const z of [-0.26, 0, 0.26]) { b.add(MT.dark, K.rbox(0.11, 0.1, 0.18, 0.015).translate(2.19, HD + 0.04, z)); b.add(MT.optic, K.box(0.012, 0.06, 0.15).translate(2.246, HD + 0.05, z));
  } }
function lightsInto(K, MT, b) {
  for (const s of [-1, 1]) {
    const p = [2.5, 1.42, s * 1.45];
    b.add(MT.dark, K.box(0.1, 0.06, 0.08).translate(p[0] - 0.05, p[1] - 0.05, p[2]));
    b.add(MT.olive, K.cylX(0.07, 0.12, 20).translate(p[0], p[1], p[2]));
    b.add(MT.lamp, K.cylX(0.062, 0.01, 20).translate(p[0] + 0.065, p[1], p[2]));
    b.add(MT.dark, K.torus(0.075, 0.008, 6, 18).rotateY(Math.PI / 2).translate(p[0] + 0.1, p[1], p[2]));
  }
}
function skirtInto(K, MT, b, s) {
  const z = s * 1.785, y0 = 0.66, y1 = 1.2;
  const PN = [[[-3.3, y0], [-1.97, y0], [-1.97, y1], [-3.3, y1]], [[-1.93, y0], [-0.6, y0], [-0.6, y1], [-1.93, y1]], [[-0.56, y0], [0.77, y0], [0.77, y1], [-0.56, y1]],
    [[0.81, y0], [2.11, y0], [2.11, y1], [0.81, y1]], [[2.15, y0], [2.95, y0], [3.45, y1 - 0.06], [3.45, y1], [2.15, y1]]];
  for (const pts of PN) {
    b.add(MT.olive, K.ext(K.shape(pts), 0.03, 0.004).translate(0, 0, z));
    if (K.hi) for (const x of [pts[0][0] + 0.12, pts[1][0] - 0.12]) b.add(MT.steel, K.cylZ(0.016, 0.04, 6).translate(x, y1 - 0.05, z));
  }
  b.add(MT.dark, K.box(6.78, 0.035, 0.05).translate(0.08, y1 - 0.015, z - s * 0.01));
}
function towInto(K, MT, b, s) {
  const p = [3.28, 0.79, s * 0.62];
  b.add(MT.dark, K.rbox(0.12, 0.14, 0.16, 0.015).translate(p[0] - 0.03, p[1], p[2]));
  b.add(MT.iron, K.torus(0.07, 0.022, 8, 16, Math.PI * 1.65).rotateZ(Math.PI * 0.6).translate(p[0] + 0.1, p[1], p[2]));
  b.add(MT.steel, K.cylZ(0.015, 0.2, 8).translate(p[0] + 0.03, p[1] + 0.05, p[2]));
}
function ringInto(K, MT, b) {
  b.add(MT.dark, K.lathe([[0.98, 0], [1.14, 0], [1.14, 0.04], [1.1, 0.05], [1.1, 0.08], [0.98, 0.08], [0.98, 0]], 64).translate(TX, 1.43, 0));
  b.add(MT.steel, K.torus(1.085, 0.008, 4, 64).rotateX(Math.PI / 2).translate(TX, 1.475, 0));
  b.add(MT.steel, K.ext(K.shape(K.circ(0, 0, 1.0, 64), [K.gearPts(K.hi ? 90 : 60, 0.975, 0.94)]), 0.04, 0), K.mat([TX, 1.42, 0]).multiply(K.XZ));
}

/* ======================= эд анги, хэмжилт ======================= */
const num = (k, n, u, nom, ok, fix, tool, o = {}) => Object.assign({ k, n, u, nom, ok, tool, model: true }, fix ? { fix } : {}, o);
const go = (k, n, tool, o = {}) => Object.assign({ k, n, kind: "go", tool, model: true }, o);
const ndt = (k, n, tool, o = {}) => Object.assign({ k, n, kind: "ndt", tool, model: true }, o);

function partsA() {
  return [
    { k: "hull", fixed: true, crit: true, n: "Хуягт их бие", ru: "бронекорпус",
      info: "Гагнаж угсарсан хуягт хавтангуудын их бие: урд налуу хавтан, хажуу, ар, ёроол, дээвэр. Дотор нь урдаас хойш жолоочийн, байлдааны, хөдөлгүүр-дамжуулгын тасалгаатай.",
      checks: [num("ring", "Бөгжний суудлын хавтгайн хазайлт", "мм", 0.1, [0, 0.3], [0, 0.6], "Индикатор, тусгай шугам", { d: 2 }), go("weld", "Гагнаас, гадаргуу", "Нүдэн үзлэг, томруулагч", { fix: true,
        fixN: "Гагнаж засах" })] },
    { k: "power", op: true, n: "Цахилгааныг салгах (массын түлхүүр)", nb: "Цахилгаан холбож, хэлхээг шалгах",
      info: "Гадна цахилгаан хэрэгслийг салгахаас өмнө массын түлхүүрээр тэжээлийг тасална. Угсарсны дараа гэрэл, гранат харвагчийн хэлхээг хяналтын гэрлээр шалгана.",
      dep: ["lights", "smk1", "smk2"], tool: { s: "Массын түлхүүр", b: "Хяналтын гэрэл, мультиметр" }, fixN: "Холболтыг засах",
      checks: [go("circ", "Цахилгаан хэлхээ, хяналтын гэрэл", "Хяналтын гэрэл, мультиметр", { fix: true, on: "build" })] },
    { k: "crane", op: true, n: "Кран, дүүжлүүр холбох", nb: "Дүүжлүүрийг салгах",
      info: "Цамхагийн дөрвөн өргөх цагирагт дүүжлүүр холбож, краноор жигд өргөнө. Өргөсөн ачааны доор зогсохгүй, гараар чиглүүлэхдээ олс хэрэглэнэ.", dep: ["turret"], tool: "Кран, дөрвөн салаа дүүжлүүр" },
    { k: "mg_aa", n: "Зенитийн пулемёт", ru: "зенитный пулемёт", info: "Командирын цамхагч дээрх эргэдэг тавиурт суурилсан пулемёт; агаарын бай руу чиглүүлэх зориулалттай. Буулгахаасаа өмнө хоосон эсэхийг шалгана.",
      dep: ["cupola"], dir: [0.3, 2.1, -1.35],
      tool: "Гар багаж", checks: [go("mount", "Тавиурын бэхэлгээ, эргэлт", "Нүдэн үзлэг", { fix: true, fixN: "Тосолж, тохируулах" })] },
    { k: "cupola", n: "Командирын цамхагч", ru: "командирская башенка", info: "Командирын люк ба тойрон харах призмт ажиглах хэрэгслүүдтэй эргэдэг цамхагч; дээрээ зенитийн пулемётын тавиуртай.", dep: ["turret"],
      dir: [-0.3, 1.75, -0.85],
      checks: [go("per", "Призм, битүүмжлэл", "Нүдэн үзлэг", { fix: true, fixN: "Призм солих" })] },
    { k: "hatch_l", n: "Цэнэглэгчийн люк", ru: "люк заряжающего", info: "Цамхагийн дээвэр дэх цэнэглэгчийн орох-гарах люк: нугас, түгжээ, битүүмжлэх резинтэй.", dep: ["turret"], dir: [0, 2.0, 0.6],
      checks: [go("seal", "Битүүмжлэх резин, нугас", "Нүдэн үзлэг", { fix: true, fixN: "Резин солих" })] },
    { k: "smk1", n: "Утаан хөшигний гранат харвагч (баруун)", ru: "гранатомёты системы дымовых завес",
      info: "Цамхагийн хажууд бэхэлсэн хоолойн багц: утаан хөшиг үүсгэх гранатыг харвана. Засварт цахилгаан холболтыг салгаж, хоолой хоосон эсэхийг шалгана.", dep: ["turret"], dir: [0.3, 1.6, 0.7],
      checks: [go("tube", "Хоолой, холбогч, цахилгаан холболт", "Нүдэн үзлэг, мультиметр", { fix: true, fixN: "Холбогч засах" })] },
    { k: "smk2", n: "Утаан хөшигний гранат харвагч (зүүн)", ru: "гранатомёты системы дымовых завес", info: "Цамхагийн зүүн хажуун дахь хоолойн багц; баруун талынхтай ижил үүрэгтэй, толин тусгал хэлбэртэй.",
      dep: ["turret"], dir: [0.3, 1.6, -0.7],
      checks: [go("tube", "Хоолой, холбогч, цахилгаан холболт", "Нүдэн үзлэг, мультиметр", { fix: true, fixN: "Холбогч засах" })] },
    { k: "turret", n: "Цамхаг", ru: "башня", info: "Их буу, онох ба ажиглах төхөөрөмж, багийн хэсэг гишүүдийг агуулсан эргэдэг хуягт бүхээг. Бөгжин холхивч дээр 360° эргэнэ; краноор өргөж авна.", dep: ["ring"], dir: [0,
      1.2, 0],
      tool: { s: "Кран, дөрвөн салаа дүүжлүүр", b: "Кран, чиглүүлэх шон" }, fit: "Бөгжний боолтыг загалмай дарааллаар чангална",
      checks: [go("seal", "Бөгжний битүүмжлэх резин", "Нүдэн үзлэг", { fix: true, fixN: "Резин солих" }), num("torq", "Гараар эргүүлэх хүч (бариул дээр)", "Н", 120, [0, 200], [0, 350], "Динамометр", { on: "build",
        fixN: "Бөгжийг тосолж, тохируулах" })] },
    { k: "ring", n: "Цамхагийн бөгжин холхивч", ru: "погон башни (шариковая опора)",
      info: "Цамхагийг их биед тулгаж эргэх боломж олгох том диаметртэй бөмбөлөгт холхивч; дотор талын шүдэт титэмд эргүүлэх механизмын араа хамгаалагдана.", dep: [], dir: [0, 0.55, 0],
      fixN: "Тосолж, тохируулах", checks: [num("play", "Тэнхлэгийн люфт", "мм", 0.3, [0, 0.8], [0, 1.6], "Индикатор"), go("race", "Бөмбөлөг, замын гадаргуу", "Нүдэн үзлэг", { repN: "Холхивч солих" })] },
    { k: "hatch_d", n: "Жолоочийн люк", ru: "люк механика-водителя", info: "Их биеийн урд дээвэр дэх жолоочийн люк: бага зэрэг өргөөд хажуу тийш эргэж нээгдэнэ; битүүмжлэх резин, түгжээтэй.", dep: [], dir: [0, 0.7, 0],
      checks: [go("seal", "Битүүмжлэх резин, түгжээ", "Нүдэн үзлэг", { fix: true, fixN: "Резин солих" })] },
    { k: "peri", n: "Жолоочийн ажиглах призм (3)", ru: "смотровые приборы механика-водителя",
      info: "Жолоочийн люкийн өмнөх гурван призмт ажиглах хэрэгсэл; дундахыг шөнийн хэрэгслээр сольж болно. Шил цэвэр, бүрэн бүтэн байх ёстой.", dep: [], dir: [0.4, 0.6, 0],
      checks: [go("glass", "Шил, битүүмжлэл", "Нүдэн үзлэг", { fix: true, fixN: "Призм солих" })] },
    { k: "lights", n: "Гэрэлтүүлгийн хэрэгсэл", ru: "фары и габаритные огни", info: "Урд гэрэл ба габарит гэрэл, хамгаалах тортой. Цахилгаан тэжээлийг тасалсны дараа салгана.", dep: [], dir: [0.6, 0.25, 0],
      checks: [go("lamp", "Чийдэн, шил, тор", "Нүдэн үзлэг", { fix: true, fixN: "Чийдэн солих" })] },
    { k: "skirt1", n: "Хажуугийн хаалт (баруун)", ru: "бортовой экран (правый)", info: "Явах ангийн дээд хэсэг, гинжний дээд мөчрийг шавар, тоосноос халхална; хэд хэдэн хавтангаас бүрдэж боолтоор бэхлэгдэнэ.", dir: [0,
      0, 0.9],
      checks: [num("bend", "Хаалтын муруйлт", "мм", 5, [0, 15], [0, 45], "Шугам", { fixN: "Тэгшлэх" })] },
    { k: "skirt2", n: "Хажуугийн хаалт (зүүн)", ru: "бортовой экран (левый)", info: "Зүүн талын хаалт: баруун талынхтай ижил бүтэцтэй, хавтан тус бүр нь тусдаа солигдоно.", dir: [0, 0, -0.9],
      checks: [num("bend", "Хаалтын муруйлт", "мм", 5, [0, 15], [0, 45], "Шугам", { fixN: "Тэгшлэх" })] },
    { k: "tow1", n: "Чирэх дэгээ (баруун)", ru: "буксирный крюк", info: "Урд доод хавтан дахь чирэх дэгээ: чирэх троссыг холбоно; гарахаас сэргийлэх түгжээтэй.", dir: [0.5, 0, 0.15] },
    { k: "tow2", n: "Чирэх дэгээ (зүүн)", ru: "буксирный крюк", info: "Урд доод хавтан дахь хоёр дахь чирэх дэгээ; хоёр дэгээнд тросс зэрэг холбож чирнэ.", dir: [0.5, 0, -0.15] },
  ];
}
function partsB() {
  return [
    { k: "tshell", fixed: true, n: "Цамхагийн их бие (зүсэлттэй)", ru: "корпус башни, люлька, цапфы, корзина",
      info: "Цамхагийн хуягт их бие, их бууны люлька ба цапф, маска, сагс, багийн суудал. Сургалтын загварт баруун хана, дээврийн баруун талыг авч дотор талыг харуулав.",
      checks: [num("trun", "Цапфын холхивчийн люфт", "мм", 0.1, [0, 0.25], [0, 0.5], "Индикатор", { d: 2, fixN: "Холхивч тохируулах" })] },
    { k: "safe", op: true, n: "Буу, пулемёт хоосон эсэхийг шалгах", nb: "Бууг тээврийн түгжээнд түгжих",
      info: "Ажил эхлэхээс өмнө их буу, пулемётын хонгил хоосон эсэхийг нүдээр шалгаж, буудах хэлхээг тасална. Угсарсны дараа бууг тээврийн түгжээнд түгжинэ.",
      dep: ["coax", "sleeve", "evac", "ammo"], tool: "Нүдэн үзлэг, гар чийдэн" },
    { k: "pwr", op: true, n: "Тогтворжуулагч, хөтлүүрийн тэжээлийг салгах", nb: "Тэжээл өгч, тогтворжуулагчийг шалгах",
      info: "Хөтлүүр, хараа, гироскопын блокийг салгахаас өмнө тэжээлийг тасалж, гидравлик даралтыг гаргана. Угсарсны дараа тогтворжуулагчийн шилжилтийг хэмжинэ.",
      dep: ["gyro", "edrv", "tdrv", "gps", "cps"], tool: { s: "Массын түлхүүр, даралт гаргах хавхлага", b: "Шалгах самбар" }, fixN: "Тохируулах",
      checks: [num("drift", "Тогтворжуулагчийн шилжилт", "мрад/мин", 0.5, [0, 1], [0, 3], "Шалгах самбар", { on: "build" })] },
    { k: "sleeve", n: "Дулааны хамгаалалтын бүрхүүл", ru: "теплозащитный кожух ствола",
      info: "Голын гадна нимгэн бүрхүүл: нар, салхи, бороонд гол нэг талаасаа жигд бус халж, хөрөхийг багасгаж, голын шулуун байдлыг хадгална.", dep: ["barrel"], dir: [0, 0.55, 0.5],
      checks: [go("fix", "Бүрхүүл, бэхэлгээний хомут", "Нүдэн үзлэг", { fix: true, fixN: "Хомут солих" })] },
    { k: "evac", n: "Утаа соруулагч (эжектор)", ru: "эжектор (продувочное устройство)",
      info: "Голын дунд хэсэгт суурилсан цилиндр сав: буудсаны дараа голоос хий, утааг урагш соруулж, байлдааны тасалгаа руу орохоос сэргийлнэ.", dep: ["barrel"], dir: [0, 0.4, 0.85],
      checks: [go("valve", "Хавхлага, нүхнүүдийн цэвэр", "Нүдэн үзлэг", { fix: true, fixN: "Цэвэрлэх" })] },
    { k: "barrel", crit: true, n: "Их бууны гол", ru: "ствол пушки",
      info: "Урт ган гол: сумыг чиглүүлнэ. Засварт дотор гадаргууг цэвэрлэж, элэгдэл, ан цавыг хэмждэг; амны хэсэгт голын хазайлтыг хянах тусгал хэрэгсэлтэй.", dep: ["breech"], dir: [0.9, 0, 0],
      tool: { s: "Кран, гол татах хэрэгсэл", b: "Кран, гол татах хэрэгсэл" }, repN: "Гол солих",
      checks: [num("wear", "Голын сувгийн элэгдэл (диаметрийн өсөлт)", "мм", 0.3, [0, 1.2], null, "Голын хэмжигч", { d: 2 }), ndt("crack", "Ан цав (НК)", "Соронзон / хэт авианы НК")] },
    { k: "breech", crit: true, n: "Казён ба шаантаг затвор", ru: "казённик и клиновой затвор",
      info: "Голын арын хэсэг: босоо гулсдаг шаантаг затвор хонгилыг битүүлнэ. Буцалтын төхөөрөмж казёнд холбогдоно; затворын завсар, ажиллагааг шалгана.", dep: [], dir: [-0.9, 0.1, 1.05],
      tool: "Кран, тусгай түлхүүр", fixN: "Тохируулах",
      checks: [num("gap", "Шаантаг ба үүрний завсар", "мм", 0.15, [0.05, 0.4], [0.05, 0.8], "Щуп", { d: 2 }), go("lock", "Затворын ажиллагаа (нээх, хаах)", "Гар хөшүүрэг", { fix: true, on: "build" })] },
    { k: "rec1", n: "Буцалт сааруулагч цилиндр", ru: "тормоз отката", info: "Буудах үед гол ба казёны буцах хөдөлгөөнийг шингэний эсэргүүцлээр сааруулж, буцалтын уртыг хязгаарлана. Шингэний хэмжээ, гоожилтыг шалгана.",
      dep: ["breech"], dir: [0.2, 0.6, 0.85],
      checks: [num("oil", "Шингэний хэмжээ", "л", 6.5, [6.2, 6.8], [5.5, 7.5], "Хэмжих сав", { d: 1, fixN: "Шингэн нэмэх / гаргах" }), go("leak", "Гоожилт", "Нүдэн үзлэг", { fix: true, fixN: "Битүүмжлэгч солих" })] },
    { k: "rec2", n: "Буцааж түлхэгч (накатник)", ru: "накатник", info: "Буцалтын үед шахагдсан азотын даралтаар гол, казёнг анхны байрлал руу нь буцааж түлхэнэ. Даралтыг манометрээр шалгана.", dep: ["breech"], dir: [0.2,
      0.95, 0.35],
      checks: [num("n2", "Азотын даралт", "МПа", 4.5, [4.2, 5.0], [3.5, 5.0], "Манометр", { d: 1, fixN: "Азот нэмэх" })] },
    { k: "coax", n: "Хос пулемёт", ru: "спаренный пулемёт", info: "Их буутай нэг люльканд суурилж, бууны хамт чиглэдэг пулемёт. Угсарсны дараа тэнхлэгийг бууны тэнхлэгтэй тааруулна.", dep: [], dir: [0.4, -0.15, 1.05],
      checks: [num("ax", "Тэнхлэгийн зөрүү (бууны тэнхлэгтэй)", "мрад", 0.2, [0, 0.5], [0, 2], "Тааруулах хэрэгсэл", { on: "build", d: 1, fixN: "Тэнхлэг тааруулах" })] },
    { k: "gps", n: "Буучны үндсэн хараа", ru: "основной прицел наводчика",
      info: "Өдөр, дулааны сувагтай, тогтворжуулсан толины хараа; дотроо лазер зай хэмжигчтэй. Угсарсны дараа харааны тэнхлэгийг бууны тэнхлэгтэй тааруулна.", dep: [], dir: [0.3, 0.9, 0],
      checks: [go("opt", "Гадаргуу, линз, битүүмжлэл", "Нүдэн үзлэг", { fix: true, fixN: "Цэвэрлэж, битүүмжлэх" }), num("align", "Харааны ба бууны тэнхлэгийн зөрүү", "мрад", 0.1, [0, 0.3], [0, 2], "Тааруулах хэрэгсэл",
        { on: "build", d: 1, fixN: "Тэнхлэг тааруулах" })] },
    { k: "lrf", of: "gps", n: "Лазер зай хэмжигч", ru: "лазерный дальномер", info: "Харааны дотор суурилсан хэрэгсэл: харж буй объект хүртэлх зайг лазер цацрагаар хэмжиж, тооцоолуурт дамжуулна. Цацраг нүдэнд аюултай.",
      dir: [0.25, 0.2, 0.35],
      checks: [go("bench", "Стендийн шалгалт", "Шалгах стенд", { fix: true, fixN: "Тохируулах" })] },
    { k: "cps", n: "Командирын тойрон харах хараа", ru: "панорамный прицел командира", info: "Цамхагаас үл хамааран 360° эргэж ажиглах командирын хараа; өдөр, дулааны сувагтай.", dep: [], dir: [0, 0.75, 0.1],
      checks: [go("rot", "Эргэлт, шил", "Нүдэн үзлэг", { fix: true, fixN: "Тосолж, цэвэрлэх" })] },
    { k: "gyro", n: "Тогтворжуулагчийн гироскопын блок", ru: "блок гироскопов стабилизатора", info: "Цамхаг ба бууны өнцгийн хурдыг мэдэрч, явж байх үед бууг өгөгдсөн чиглэлд барих хөтлүүрүүдэд дохио өгнө.", dep: [],
      dir: [0, 0.2, 1.15],
      checks: [go("bit", "Өөрийгөө шалгах тест", "Шалгах самбар", { fix: true, fixN: "Тохируулах" })] },
    { k: "edrv", n: "Өндөрлөгийн хөтлүүр", ru: "привод вертикального наведения", info: "Бууг босоо хавтгайд өргөж, буулгадаг цахилгаан-гидравлик хөтлүүр; гар хөтлөгчтэй. Шток, холболтын гоожилт, люфтийг шалгана.",
      dep: [], dir: [0.25, -0.35, 1.05],
      checks: [go("leak", "Гоожилт, люфт", "Нүдэн үзлэг", { fix: true, fixN: "Битүүмжлэгч солих" })] },
    { k: "tdrv", n: "Цамхаг эргүүлэх механизм", ru: "механизм поворота башни", info: "Цахилгаан мотор ба редуктор: бөгжний шүдэт титмийг араагаар эргүүлж цамхагийг хэвтээ хавтгайд чиглүүлнэ; гар бариултай.", dep: [],
      dir: [-0.2, -0.15, 1.45],
      checks: [num("bl", "Арааны люфт", "мм", 0.2, [0, 0.5], [0, 1.0], "Индикатор", { d: 2, fixN: "Тохируулах" })] },
    { k: "ammo", n: "Сумны тасаг (цамхагийн ар)", ru: "боеукладка в кормовой нише башни",
      info: "Цамхагийн арын хэсэг дэх битүү тасаг, гулсдаг хаалгатай. Загварт ерөнхий хэлбэрээр үзүүлэв; засварт хаалга, бэхэлгээг шалгана.", dep: [], dir: [-1.0, 0, 0.85],
      checks: [go("door", "Хаалганы ажиллагаа, битүүмжлэл", "Нүдэн үзлэг", { fix: true, fixN: "Тохируулах" })] },
  ];
}
function partsC() {
  return [
    { k: "ehull", fixed: true, n: "Хөдөлгүүр-дамжуулгын тасалгаа", ru: "моторно-трансмиссионное отделение",
      info: "Их биеийн арын тасалгаа: тусгаарлах хана, хөдөлгүүрийн тулгуур, түлш, тос, хөргөлтийн шугамууд. Тасалгаанд хүрэхийн тулд дээд тагийг авна.",
      checks: [go("mount", "Хөдөлгүүрийн тулгуурын резин дэр", "Нүдэн үзлэг", { fix: true, fixN: "Дэр солих" }), go("run", "Хөдөлгүүр-дамжуулгыг ажиллуулж шалгах", "Хяналтын багаж", { fix: true, on: "build",
        fixN: "Тохируулах" })] },
    { k: "prep", op: true, n: "Цахилгаан, түлшийг салгах", nb: "Түлш, цахилгааныг холбох",
      info: "Массын түлхүүрээр батарейг тасалж, түлшний савны хаалтыг хаана. Угсарсны дараа түлшний системийн агаарыг гаргаж, гоожилтыг шалгана.", dep: ["bat", "fuel1", "fuel2"],
      tool: "Массын түлхүүр, түлхүүрийн иж бүрдэл", fixN: "Холболтыг чангалах", checks: [go("fuel", "Түлшний систем: агаар, гоожилт", "Нүдэн үзлэг", { fix: true, on: "build" })] },
    { k: "drain", op: true, n: "Хөргөх шингэн, тос юүлэх", nb: "Хөргөх шингэн, тос дүүргэх",
      info: "Радиатор, хөдөлгүүрийг авахаас өмнө хөргөх шингэн ба тосыг тавиур саванд юүлнэ. Дүүргэсний дараа түвшин, гоожилтыг шалгана.", dep: ["rad1", "rad2", "eng"],
      tool: "Юүлэх тавиур сав, хоолой", fixN: "Холболтыг чангалах", checks: [go("lvl", "Түвшин, гоожилт", "Хэмжих саваа, нүдэн үзлэг", { fix: true, on: "build" })] },
    { k: "deck", n: "Хөдөлгүүрийн тасалгааны таг", ru: "крыша МТО с жалюзи", info: "Хөдөлгүүр-дамжуулгын тасалгааны дээд хуягт таг: агаар оруулах, гаргах сараалжтай. Тасалгаанд хүрэхийн тулд краноор өргөж авна.",
      dep: ["rad1", "rad2", "airf", "exh", "gbx", "fuel1", "fuel2", "bat"], dir: [0.6, 1.3, -2.6], tool: "Кран, дүүжлүүр",
      checks: [go("grille", "Сараалж, нугас, битүүмжлэл", "Нүдэн үзлэг", { fix: true, fixN: "Засварлах" })] },
    { k: "rad1", cls: "rad", n: "Радиатор (баруун)", ru: "радиатор системы охлаждения",
      info: "Хөдөлгүүрийн хөргөх шингэн ба тосыг агаараар хөргөнө; сэнсний татсан агаар сараалжаар гарна. Хавтангийн бохирдол, гоожилтыг шалгана.", dep: ["fan1"], dir: [0, 1.1, 0.3],
      checks: [go("leak", "Битүүмжлэл, хавтангийн бохирдол", "Нүдэн үзлэг", { fix: true, fixN: "Угааж, гагнах" })] },
    { k: "rad2", cls: "rad", n: "Радиатор (зүүн)", ru: "радиатор системы охлаждения", info: "Зүүн талын радиатор: баруун талынхтай ижил, сольж болно. Хавтангийн бохирдол, гоожилтыг шалгана.", dep: ["fan2"], dir: [0, 1.1,
      -0.3],
      checks: [go("leak", "Битүүмжлэл, хавтангийн бохирдол", "Нүдэн үзлэг", { fix: true, fixN: "Угааж, гагнах" })] },
    { k: "fan1", cls: "fan", n: "Хөргөлтийн сэнс (баруун)", ru: "вентилятор системы охлаждения",
      info: "Хөдөлгүүрээс хөтлөгдөх сэнс: радиатороор агаар татаж, тасалгааг хөргөнө; эргэлт нь температураас хамааран зохицуулагдана.", dep: ["eng", "gbx"], dir: [0, 0.75, 0.2],
      checks: [go("blade", "Далбаа, холхивч", "Нүдэн үзлэг", { fix: true, fixN: "Холхивч солих" })] },
    { k: "fan2", cls: "fan", n: "Хөргөлтийн сэнс (зүүн)", ru: "вентилятор системы охлаждения", info: "Зүүн талын сэнс: баруун талынхтай ижил бүтэцтэй, сольж болно.", dep: ["eng", "gbx"], dir: [0, 0.75, -0.2],
      checks: [go("blade", "Далбаа, холхивч", "Нүдэн үзлэг", { fix: true, fixN: "Холхивч солих" })] },
    { k: "airf", n: "Агаар цэвэрлэгч", ru: "воздухоочиститель", info: "Хөдөлгүүрт орох агаарыг тоос шорооноос цэвэрлэнэ; циклон ба шүүлтүүр элементтэй. Эсэргүүцэл ихэссэн бол элементийг цэвэрлэх эсвэл солино.",
      dep: ["eng"], dir: [0.35, 0.95, 0.25],
      checks: [num("dp", "Шүүлтүүрийн эсэргүүцэл", "кПа", 2.5, [0, 5], [0, 9], "Вакуумметр", { d: 1, fixN: "Элементийг цэвэрлэх" })] },
    { k: "exh", n: "Яндангийн хоолой", ru: "выпускной тракт", info: "Турбо-цэнэглэгчээс гарсан утааны хийг арын хавтангийн гаралт руу дамжуулна; халуун тул тусгаарлагчтай.", dep: ["eng"], dir: [-0.6, 0.8, 0],
      checks: [go("leak", "Холболт, жийрэг", "Нүдэн үзлэг", { fix: true, fixN: "Жийрэг солих" })] },
    { k: "gbx", n: "Хурдны хайрцаг ба эргэлтийн механизм", ru: "коробка передач и механизм поворота",
      info: "Хөдөлгүүрийн эргэлтийг хурд, хүчээр хувиргаж, хоёр талын гинжний хурдыг ялгаж танкийг эргүүлнэ; гидравлик удирдлагатай.", dep: ["eng", "fd1", "fd2"], dir: [-0.9, 0.9, 0],
      tool: "Кран, тусгай дүүжлүүр", repN: "Диск солих", checks: [num("disc", "Фрикционы дискний зузаан", "мм", 6.0, [5.2, null], null, "Штангенциркуль", { d: 1 })] },
    { k: "fd1", cls: "fd", n: "Бортын редуктор (баруун)", ru: "бортовая передача", info: "Хурдны хайрцгаас ирэх эргэлтийг бууруулж, хүчийг өсгөн хөтлөх одонд дамжуулна; их биеийн хажуу ханан дээр бэхлэгдэнэ.",
      dir: [-0.15, 0.75, 0.45],
      repN: "Араа солих", checks: [num("tooth", "Арааны шүдний элэгдэл", "мм", 0.2, [0, 0.8], null, "Шүдний хэмжигч", { d: 1 })] },
    { k: "fd2", cls: "fd", n: "Бортын редуктор (зүүн)", ru: "бортовая передача", info: "Зүүн талын бортын редуктор: баруун талынхтай ижил бүтэцтэй, зүүн гинжийг хөтөлнө.", dir: [-0.15, 0.75, -0.45],
      repN: "Араа солих", checks: [num("tooth", "Арааны шүдний элэгдэл", "мм", 0.2, [0, 0.8], null, "Шүдний хэмжигч", { d: 1 })] },
    { k: "eng", n: "Дизель хөдөлгүүр", ru: "дизельный двигатель", info: "V хэлбэрийн, турбо-цэнэглэгчтэй, шингэн хөргөлттэй олон цилиндрт дизель: танкийг хөдөлгөх чадлыг өгнө. Хурдны хайрцгийн дараа краноор өргөж авна.",
      dep: [], dir: [0, 1.0, 0],
      tool: "Кран, тусгай дүүжлүүр",
      checks: [num("comp", "Цилиндрийн шахалт (хамгийн бага)", "МПа", 3.2, [2.6, null], [2.2, null], "Компрессометр", { d: 1, fixN: "Хавхлага тохируулах" }), go("oil", "Тосны шинжилгээ (металлын хольц)",
        "Лабораторийн шинжилгээ", { fix: true, fixN: "Тос, шүүлтүүр солих" })] },
    { k: "fuel1", cls: "fuel", n: "Түлшний сав (баруун)", ru: "топливный бак", info: "Их биеийн далавчинд (гинжний дээрх зайд) байрлах түлшний сав; бусад савтай шугамаар нэгдсэн.", dir: [0, 0.7, 0.55],
      checks: [go("leak", "Гоожилт, бэхэлгээ", "Нүдэн үзлэг", { fix: true, fixN: "Битүүмжлэх" })] },
    { k: "fuel2", cls: "fuel", n: "Түлшний сав (зүүн)", ru: "топливный бак", info: "Зүүн далавч дахь түлшний сав: баруун талынхтай ижил бүтэцтэй.", dir: [0, 0.7, -0.55],
      checks: [go("leak", "Гоожилт, бэхэлгээ", "Нүдэн үзлэг", { fix: true, fixN: "Битүүмжлэх" })] },
    { k: "bat", n: "Аккумуляторын батарей", ru: "аккумуляторные батареи", info: "Хөдөлгүүрийг асаах, унтарсан үед хэрэглэгчдийг тэжээх батарейнууд; тусгай тавиурт. Хүчдэл, электролитийн нягтыг шалгана.", dir: [0.4, 0.85,
      -0.3],
      fixN: "Цэнэглэх", repN: "Батарей солих", checks: [num("u", "Хүчдэл (нэг батарей)", "В", 12.7, [12.4, null], [11.6, null], "Мультиметр", { d: 1 })] },
  ];
}
function partsD() {
  const rw = (i) => ({ k: "rw" + i, cls: "rw", n: "Тулгуур дугуй " + i, ru: "опорный каток", info: "Хос дисктэй, резин бандажтай дугуй: танкийн жинг гинжинд дамжуулна. Тэнцүүлэгчийн тэнхлэгт холхивчоор суурилна.",
    dep: ["arm" + i], dir: [0, 0, 1.4],
    repN: "Бандаж солих", checks: [num("rub", "Резин бандажийн зузаан", "мм", 42, [28, null], null, "Штангенциркуль", { d: 0 })] });
  const arm = (i) => ({ k: "arm" + i, cls: "arm", n: "Тэнцүүлэгч " + i, ru: "балансир", info: "Торсион гол ба тулгуур дугуйг холбох хөшүүрэг: дугуйн босоо хөдөлгөөнийг торсионд дамжуулж мушгина.", dep: ["tb" + i],
    dir: [0, 0, 0.75] });
  const tb = (i) => ({ k: "tb" + i, cls: "tb", n: "Торсион гол " + i, ru: "торсионный вал",
    info: "Их биеийн ёроолоор хөндлөн байрлах ган гол: мушгирахдаа пүрш шиг ажиллаж, дугуйн цохилтыг зөөлрүүлнэ; эсрэг хананд шлицээр бэхлэгдэнэ.", dir: [0, -0.4, 1.05],
    repN: "Торсион солих", checks: [num("set", "Торсионы суулт (тэнцүүлэгчийн өнцөг)", "°", 0.5, [0, 3], null, "Өнцөг хэмжигч", { d: 1 })] });
  const rr = (i) => ({ k: "rr" + i, cls: "rr", n: "Дэмжих бул " + i, ru: "поддерживающий каток", info: "Гинжний дээд мөчрийг доороос барьж, унжилт ба хэлбэлзлийг багасгана; их биеийн хажуу дахь тэнхлэгт суурилна.",
    dir: [0, 0.25, 1.0],
    repN: "Бандаж солих", checks: [num("rub", "Резин бандажийн зузаан", "мм", 20, [12, null], null, "Штангенциркуль", { d: 0 })] });
  const shk = (i, a) => ({ k: "shk" + i, cls: "shk", n: "Амортизатор " + i, ru: "гидроамортизатор", info: "Тэнцүүлэгчийн хэлбэлзлийг шингэний эсэргүүцлээр унтраана; урд, хойд хэсгийн тулгуур дугуйнуудад суурилна.",
    dep: [a], dir: [0, 0.35, 0.8],
    repN: "Амортизатор солих", checks: [go("leak", "Гоожилт, резин втулк", "Нүдэн үзлэг")] });
  return [
    { k: "dhull", fixed: true, n: "Их бие ба явах ангийн суурь", ru: "корпус, кронштейны ходовой части",
      info: "Явах ангийн эд анги бэхлэгдэх их биеийн хажуу: тохойн тулгуур, торсионы нүх, хязгаарлагч, бортын редукторын хүрд. Нөгөө талыг угсарсан хэвээр үзүүлэв.",
      checks: [num("gc", "Газраас өндөр (клиренс)", "мм", 470, [440, 500], [400, 520], "Шугам", { on: "build", d: 0, fixN: "Торсионы тохируулга" })] },
    { k: "tens", op: true, n: "Гинжний татлагыг сулруулах", nb: "Гинжийг татаж, унжилтыг тохируулах",
      info: "Чиглүүлэх дугуйн тохируулгын механизмаар гинжийг аажуу сулруулна. Угсарсны дараа дээд мөчрийн унжилтыг хэмжиж тохируулна.", dep: ["track"],
      tool: "Гинж татах түлхүүр", fixN: "Тохируулах", checks: [num("sag", "Гинжний унжилт (дээд мөчир)", "мм", 40, [25, 55], [0, 90], "Шугам, утас", { on: "build", d: 0 })] },
    { k: "track", crit: true, n: "Гинж", ru: "гусеница (траки, пальцы)",
      info: "Хуруугаар холбосон ган холбоос (трак)-уудын тасралтгүй тууз: танкийн жинг газарт тарааж, зүтгэлийг бий болгоно; резин дэвсгэр, чиглүүлэх шүдтэй.",
      dep: ["rw1", "rw2", "rw3", "rw4", "rw5", "rw6", "spr", "idl", "rr1", "rr2", "rr3"], dir: [0, -0.02, 2.6], tool: { s: "Хуруу шахагч, тросс", b: "Гинж татах хэрэгсэл, тросс" },
      checks: [num("pitch", "Гинжний алхам (10 холбоосын урт)", "мм", 1600, [1600, 1640], [1600, 1660], "Хэмжих тууз", { d: 0, fixN: "Нэг холбоос хасах", repN: "Гинж солих" }),
        num("pin", "Хурууны диаметр", "мм", 25, [24, null], null, "Микрометр", { d: 1, repN: "Хуруу солих" })] },
    { k: "spr", n: "Хөтлөх од", ru: "ведущее колесо", info: "Арын хэсэгт бортын редукторт суусан шүдэт дугуй: гинжний холбоосыг шүдээрээ татаж танкийг хөдөлгөнө. Шүдний обод солигддог.", dir: [-0.35, 0, 1.0],
      checks: [num("tw", "Шүдний элэгдэл", "мм", 1, [0, 5], [0, 9], "Шаблон", { d: 0, fixN: "Обод эргүүлж тавих", repN: "Обод солих" })] },
    { k: "tensr", n: "Гинж татах механизм", ru: "механизм натяжения гусеницы", info: "Чиглүүлэх дугуйн тохойг эргүүлж гинжний татлагыг тохируулах эрэгт механизм; хүрэлцэх нөөц явалт үлдсэн байх ёстой.", dir: [0.1, 0.25,
      0.75],
      fixN: "Цэвэрлэж, тослох", checks: [num("res", "Тохируулгын нөөц явалт", "мм", 60, [20, null], [8, null], "Шугам", { d: 0 })] },
    { k: "idl", n: "Чиглүүлэх дугуй", ru: "направляющее колесо", info: "Урд хэсэгт тохой дээр суусан дугуй: гинжийг чиглүүлж, татах механизмтай хамт гинжний татлагыг тохируулна.", dep: ["tensr"], dir: [0.35, 0, 1.0],
      checks: [num("rim", "Ободын элэгдэл", "мм", 1, [0, 4], [0, 8], "Шаблон", { d: 0, fixN: "Наплавка хийх" })] },
    ...[1, 2, 3, 4, 5, 6].map(rw), ...[1, 2, 3, 4, 5, 6].map(arm), ...[1, 2, 3, 4, 5, 6].map(tb), shk(1, "arm2"), shk(2, "arm5"), ...[1, 2, 3].map(rr),
  ];
}

/* ======================= лаборатори ======================= */
function tankLab(X) {
  const SG = window.SGPro, KA = window.SGProAsm;
  if (!SG || !SG.view || !KA) throw new Error("3D үзүүлэгч ачаалагдсангүй");
  const TITLE = "Үндсэн байлдааны танк: бүтэц, задаргаа";
  const V = SG.view(X, { title: TITLE, bg: ["#7d8f78", "#2c3a2c"], pattern: SG.pattern && SG.pattern.blueprint });
  const T = V.THREE, K = kit(V), MT = mats(V), MIR = new T.Matrix4().makeScale(1, 1, -1);
  const TK = trackKit(K);
  const trackObjs = (z) => [V.inst(TK.gS, MT.track, TK.mats(z)), V.inst(TK.gP, MT.rubber, TK.mats(z))];
  const labels = [];
  const label = (text, parent, pos, o = {}) => { const a = new T.Object3D(); a.position.set(pos[0], pos[1], pos[2]); parent.add(a); const l = V.label(text, a, Object.assign({ group: "wl", size: 0.08, off: [0, 0.35, 0] },
    o)); labels.push(l); return l; };
  const labelW = (text, obj, w, o) => { obj.updateMatrixWorld(true); const p = obj.worldToLocal(new T.Vector3(w[0], w[1], w[2])); return label(text, obj, [p.x, p.y, p.z], o); };
  const pick0 = (g) => { g.traverse((m) => { m.userData.noPick = true; }); return g; };
  const part = (name, fill, extra) => { const b = new K.Bag(); fill(b); return K.grp(b, name, extra); };
  const clone = (o, dx, dz) => { const c = o.clone(); c.position.x += dx; if (dz != null) c.position.z = dz; return c; };
  const MA = K.mat([TX, TY, 0]), MB = K.mat([0, BY, 0]);
  let hook = null, hookT = 0, tObj = null, tHomeY = 0, wedge = null, tray = null, wrench = null, dimG = null, cmpG = null, ldG = null, alG = null, lblL = null, lblB = null;

  const SCOPES = [
    { k: "A", n: "Их бие, цамхаг", y: 0, dir: [0.75, 0.38, 1], area: { x: [-4.5, 6.5], z: [2.8, 7.5] },
      views: [{ k: "tank", n: "Танк", c: [1.45, 1.25, 0], h: [5.2, 1.3, 1.9], dir: [0.75, 0.38, 1] }, { k: "turret", n: "Цамхаг", c: [0.5, 2.0, 0], h: [2.2, 0.6, 1.4], dir: [0.55, 0.6, 1] },
        { k: "cmp", n: "Тасалгаанууд", c: [0, 1.1, 0], h: [3.6, 0.8, 1.8], dir: [0, 1, 0.42] }, { k: "gear", n: "Явах анги", c: [0, 0.6, 1.5], h: [3.7, 0.6, 0.4], dir: [0.15, 0.2, 1] },
        { k: "ex", n: "Задаргаа", c: [1.2, 2.2, 0.4], h: [5.3, 2.3, 2.3], dir: [0.75, 0.32, 1] }],
      make(g) {
        const P = {};
        P.hull = part("hull", (b) => { hullInto(K, MT, b); hullExtInto(K, MT, b); deckInto(K, MT, b); driverInto(K, MT, b); engInto(K, MT, b); gbxInto(K, MT, b); exhInto(K, MT, b); airfInto(K, MT, b); batInto(K, MT, b);
          for (const s of [-1, 1]) { fdInto(K, MT, b, s); fanInto(K, MT, b, s * 0.5); radInto(K, MT, b, s * 0.5); fuelInto(K, MT, b, s * 1.39); }
          gearInto(K, MT, b, null); gearInto(K, MT, b, MIR); }, [...trackObjs(TZ), ...trackObjs(-TZ)]);
        P.turret = part("turret", (b) => turretFullInto(K, MT, b, MA, true));
        tObj = P.turret; tHomeY = P.turret.position.y;
        P.ring = part("ring", (b) => ringInto(K, MT, b));
        P.cupola = part("cupola", (b) => cupolaInto(K, MT, b, MA));
        P.mg_aa = part("mg_aa", (b) => mgInto(K, MT, b, MA));
        P.hatch_l = part("hatch_l", (b) => hatchLInto(K, MT, b, MA));
        P.smk1 = part("smk1", (b) => smkInto(K, MT, b, MA, 1));
        P.smk2 = part("smk2", (b) => smkInto(K, MT, b, MA, -1));
        P.hatch_d = part("hatch_d", (b) => hatchDInto(K, MT, b));
        P.peri = part("peri", (b) => periInto(K, MT, b));
        P.lights = part("lights", (b) => lightsInto(K, MT, b));
        P.skirt1 = part("skirt1", (b) => skirtInto(K, MT, b, 1));
        P.skirt2 = part("skirt2", (b) => skirtInto(K, MT, b, -1));
        P.tow1 = part("tow1", (b) => towInto(K, MT, b, 1));
        P.tow2 = part("tow2", (b) => towInto(K, MT, b, -1));
        { // кран (ажилбарын дүрслэл)
          const hb = new K.Bag();
          hb.add(MT.yellow, K.rbox(0.3, 0.28, 0.16, 0.03).translate(0, 0.35, 0)); hb.add(MT.steel, K.cyl(0.015, 0.015, 1.8, 8).translate(0, 1.39, 0));
          hb.add(MT.yellow, K.torus(0.09, 0.025, 8, 18, Math.PI * 1.5).rotateZ(Math.PI * 0.75).translate(0, 0.12, 0));
          for (const e of [[0.6, -1.12, 0.92], [0.6, -1.12, -0.92], [-1.5, -1.12, 0.86], [-1.5, -1.12, -0.86]]) hb.add(MT.steel, K.rodG([0, 0.04, 0], e, 0.01, 0.01, 6));
          hook = new T.Group(); hook.name = "hook"; hb.bake(hook); hook.position.set(TX, 3.4, 0); hook.visible = false; g.add(pick0(hook));
        }
        { // тасалгаа ба баг
          cmpG = new T.Group(); cmpG.name = "cmp"; const vb = new K.Bag();
          vb.add(MT.vD, K.ext(K.shape([[1.0, 0.52], [2.82, 0.52], [3.36, 0.92], [2.3, 1.4], [1.0, 1.4]]), 1.94, 0));
          vb.add(MT.vF, K.box(1.98, 0.88, 1.94).translate(0.0, 0.96, 0));
          vb.add(MT.vF, K.loft(TPB.map((p) => tsc(p, 0.9)), TPT.map((p) => tsc(p, 0.9)), 0.02, THT - 0.05), MA);
          vb.add(MT.vE, K.box(2.36, 0.88, 1.94).translate(-2.21, 0.96, 0));
          vb.bake(cmpG);
          const man = (b, p, yaw, lean) => {
            const m = K.mat(p, [0, yaw, 0]), CG = T.CapsuleGeometry ? (r, l) => new T.CapsuleGeometry(r, l, 4, 10) : (r, l) => K.cyl(r, r, l + 2 * r, 10);
            b.add(MT.crew, CG(0.15, 0.3).rotateZ(lean).translate(-Math.sin(lean) * 0.33, 0.33, 0), m);
            b.add(MT.crew, new T.SphereGeometry(0.1, 14, 10).translate(-Math.sin(lean) * 0.72, 0.7, 0), m);
            b.add(MT.dark, new T.SphereGeometry(0.112, 14, 8, 0, TAU, 0, Math.PI / 2).translate(-Math.sin(lean) * 0.72, 0.72, 0), m);
            for (const s of [-1, 1]) b.add(MT.crew, CG(0.06, 0.28).rotateZ(Math.PI / 2).translate(0.22, 0.06, s * 0.09), m);
          };
          const cb = new K.Bag(); man(cb, [2.15, 0.56, 0], 0, 0.45); man(cb, [TX + 0.25, TY - 0.22, -0.5], 0, 0.15); man(cb, [TX - 0.55, TY + 0.03, -0.62], 0, 0.1);
          const crewG = new T.Group(); cb.bake(crewG); cmpG.add(crewG);
          ldG = new T.Group(); const lb = new K.Bag(); man(lb, [TX - 0.35, TY - 0.32, 0.6], -Math.PI / 2, 0.1); lb.bake(ldG); cmpG.add(ldG);
          alG = new T.Group(); const ab = new K.Bag();
          ab.add(MT.yellow, K.lathe([[0.62, 0], [1.0, 0], [1.0, 0.03], [0.62, 0.03], [0.62, 0]], 48).translate(TX, 0.52, 0));
          for (let i = 0; i < 22; i++) { const a = (i * TAU) / 22; ab.add(MT.dark, K.box(0.3, 0.12, 0.1).translate(0.81, 0.61, 0).rotateY(a).translate(TX, 0, 0)); }
          ab.bake(alG); cmpG.add(alG);
          cmpG.visible = false; g.add(pick0(cmpG));
          const cl = (t, p, bg, o = {}) => label(t, cmpG, p, Object.assign({ group: "cmp", bg, bgOpacity: 0.92, prio: 3, off: [0, 0.45, 0.25] }, o));
          cl("Жолоочийн тасалгаа", [2.3, 1.2, 0.9], "#1d4ed8"); cl("Байлдааны тасалгаа", [0.1, 1.2, 1.0], "#b91c1c", { off: [0, 0.75, 0.6] }); cl("Хөдөлгүүр-дамжуулгын тасалгаа", [-2.3, 1.2, 0.9], "#b45309");
          const crl = (t, par, p) => label(t, par, p, { group: "cmp", prio: 2, off: [0, 0.32, 0.2] });
          crl("Жолооч", crewG, [2.15 - 0.3, 1.27, 0]); crl("Буучин", crewG, [TX + 0.2, TY + 0.48, -0.5]); crl("Командир", crewG, [TX - 0.62, TY + 0.73, -0.62]);
          crl("Цэнэглэгч", ldG, [TX - 0.35, TY + 0.38, 0.6]); crl("Автомат цэнэглэгч", alG, [TX + 0.9, 0.62, 0.3]);
        }
        labelW("Цамхаг", P.turret, [TX - 1.6, TY + THT, 0.9]); labelW("Их бууны гол", P.turret, [TX + 4.8, TY + GUNY + 0.1, 0]); labelW("Маска", P.turret, [TX + 1.75, TY + GUNY - 0.2, 0.4], { off: [0.2, -0.45, 0.3] });
        labelW("Утаа соруулагч", P.turret, [TX + 3.7, TY + GUNY + 0.15, 0], { off: [0, 0.3, 0.2] });
        labelW("Командирын цамхагч", P.cupola, [TX - 0.75, TY + THT + 0.22, -0.62], { off: [0, 0.45, 0] }); labelW("Зенитийн пулемёт", P.mg_aa, [TX + 0.3, TY + THT + 0.44, -0.42], { off: [0.2, 0.35, 0] });
        labelW("Утаан гранат харвагч", P.smk1, [TX + 0.5, TY + 0.5, 1.3], { off: [0.1, 0.3, 0.3] }); labelW("Жолоочийн люк", P.hatch_d, [1.92, HD + 0.08, 0.1], { off: [0.3, 0.45, 0.2] });
        labelW("Хажуугийн хаалт", P.skirt1, [-1.2, 1.0, 1.8], { off: [0, 0.3, 0.3] }); labelW("Гэрэл", P.lights, [2.55, 1.42, 1.45], { off: [0.3, 0.25, 0.2] }); labelW("Чирэх дэгээ", P.tow1, [3.35, 0.79, 0.62],
          { off: [0.3, -0.3, 0.3] });
        labelW("Хөтлөх од", P.hull, [SPR.x, SPR.y, 1.6], { off: [-0.2, -0.5, 0.4] }); labelW("Чиглүүлэх дугуй", P.hull, [IDL.x, IDL.y, 1.6], { off: [0.25, -0.45, 0.4] });
        labelW("Тулгуур дугуй", P.hull, [0.43, 0.25, 1.6], { off: [0, -0.45, 0.4] }); labelW("Гинж", P.hull, [-1.5, 0.03, 1.7], { off: [0, -0.3, 0.4] });
        labelW("Хөдөлгүүрийн тасалгааны сараалж", P.hull, [-2.85, HD + 0.03, 0.5], { off: [0, 0.4, 0.3] });
        return P;
      },
      parts: partsA() },
    { k: "B", n: "Зэвсэг, онох төхөөрөмж", y: 0, dir: [0.35, 0.45, 1], area: { x: [-3.0, 6.5], z: [1.9, 5.5] },
      views: [{ k: "cut", n: "Цамхаг (зүсэлт)", c: [0.3, 1.4, 0], h: [2.2, 0.9, 1.3], dir: [0.32, 0.24, 1] }, { k: "gun", n: "Их буу", c: [2.7, 1.5, 0], h: [3.7, 0.35, 0.6], dir: [0.2, 0.35, 1] },
        { k: "breech", n: "Казён, буцалтын төхөөрөмж", c: [0.85, 1.6, 0.1], h: [0.8, 0.4, 0.5], dir: [-0.15, 0.4, 1] }, { k: "sight", n: "Хараа, тогтворжуулагч", c: [0.4, 1.7, -0.55], h: [0.9, 0.55, 0.55], dir: [0.3,
          0.3, 1] },
        { k: "ex", n: "Задаргаа", c: [1.5, 1.65, 0.6], h: [3.9, 1.2, 1.7], dir: [0.3, 0.38, 1] }],
      make(g) {
        { // тавиур
          const sb = new K.Bag();
          for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + (i * Math.PI) / 2; sb.add(MT.stand, K.box(0.1, BY - 0.1, 0.1).translate(1.25 * Math.cos(a), (BY - 0.1) / 2, 1.25 * Math.sin(a))); sb.add(MT.stand,
            K.box(0.3, 0.05, 0.08).translate(1.12, BY - 0.075, 0).rotateY(-a)); }
          sb.add(MT.stand, K.torus(1.2, 0.04, 8, 48).rotateX(Math.PI / 2).translate(0, BY - 0.075, 0));
          const st = new T.Group(); st.name = "stand"; sb.bake(st); g.add(pick0(st));
        }
        const P = {};
        P.tshell = part("tshell", (b) => { shellCutInto(K, MT, b, MB); mantletInto(K, MT, b, MB); cradleInto(K, MT, b, MB); basketInto(K, MT, b, MB); cupolaInto(K, MT, b, MB);
          b.add(MT.steel, K.tube([[0.3, GUNY - 0.26, 0.3], [-0.2, GUNY - 0.26, 0.32], [-0.45, GUNY - 0.26, 0.1], [-0.45, GUNY - 0.26, -0.1], [-0.2, GUNY - 0.26, -0.32], [0.3, GUNY - 0.26, -0.3]], 0.016, 30, 6), MB); });
        P.barrel = part("barrel", (b) => barrelInto(K, MT, b, MB));
        P.sleeve = part("sleeve", (b) => sleeveInto(K, MT, b, MB));
        P.evac = part("evac", (b) => evacInto(K, MT, b, MB));
        { const wb = new K.Bag(); wedgeInto(K, MT, wb, MB); wedge = new T.Group(); wedge.name = "wedge"; wb.bake(wedge); P.breech = part("breech", (b) => breechInto(K, MT, b, MB), [wedge]);
          wedge.userData.y0 = wedge.position.y; }
        P.rec1 = part("rec1", (b) => recInto(K, MT, b, MB, 1));
        P.rec2 = part("rec2", (b) => recInto(K, MT, b, MB, -1));
        P.coax = part("coax", (b) => coaxInto(K, MT, b, MB));
        P.gps = part("gps", (b) => { gpsHeadInto(K, MT, b, MB); gpsBodyInto(K, MT, b, MB); });
        P.lrf = part("lrf", (b) => lrfInto(K, MT, b, MB));
        P.cps = part("cps", (b) => cpsInto(K, MT, b, MB, true));
        P.gyro = part("gyro", (b) => gyroInto(K, MT, b, MB));
        P.edrv = part("edrv", (b) => edrvInto(K, MT, b, MB));
        P.tdrv = part("tdrv", (b) => tdrvInto(K, MT, b, MB));
        P.ammo = part("ammo", (b) => ammoInto(K, MT, b, MB));
        const w = (x, y, z) => [x, y + BY, z];
        labelW("Маска", P.tshell, w(1.75, GUNY + 0.2, 0.42), { off: [0.15, 0.4, 0.2] }); labelW("Люлька, цапф", P.tshell, w(1.2, GUNY - 0.15, 0.17), { off: [0, -0.5, 0.4] }); labelW("Сагс", P.tshell, w(0.6, -0.62, 0.7),
          { off: [0, -0.3, 0.4] });
        labelW("Их бууны гол", P.barrel, w(2.5, GUNY - 0.08, 0.05), { off: [0, -0.35, 0.3] }); labelW("Дулааны бүрхүүл", P.sleeve, w(2.7, GUNY + 0.12, 0.05), { off: [0, 0.3, 0.2] }); labelW("Утаа соруулагч", P.evac,
          w(3.7, GUNY + 0.15, 0), { off: [0, 0.45, 0.2] });
        labelW("Казён, затвор", P.breech, w(0.45, GUNY - 0.15, 0.23), { off: [-0.1, -0.4, 0.4] }); labelW("Буцалт сааруулагч", P.rec1, w(1.0, GUNY + 0.3, 0.15), { off: [0.1, 0.35, 0.3] });
        labelW("Буцааж түлхэгч", P.rec2, w(1.25, GUNY + 0.34, -0.15), { off: [0.2, 0.4, 0] }); labelW("Хос пулемёт", P.coax, w(1.5, GUNY - 0.13, 0.3), { off: [0.25, -0.35, 0.35] });
        labelW("Буучны хараа", P.gps, w(0.8, THT + 0.26, -0.72), { off: [0.1, 0.35, 0] }); labelW("Командирын хараа", P.cps, w(-0.1, THT + 0.3, -0.35), { off: [0, 0.4, 0.1] });
        labelW("Гироскопын блок", P.gyro, w(0.25, 0.46, -0.88), { off: [0, 0.3, 0.4] }); labelW("Өндөрлөгийн хөтлүүр", P.edrv, w(0.95, 0.05, -0.2), { off: [0.1, -0.35, 0.5] });
        labelW("Эргүүлэх механизм", P.tdrv, w(0.45, 0.25, -0.82), { off: [-0.2, -0.5, 0.5] }); labelW("Сумны тасаг", P.ammo, w(-1.4, 0.55, 0.5), { off: [0, 0.35, 0.3] });
        labelW("Лазер зай хэмжигч", P.lrf, w(0.85, THT - 0.3, -0.5), { off: [0.25, -0.2, 0.45] });
        return P;
      },
      parts: partsB() },
    { k: "C", n: "Хөдөлгүүр-дамжуулга", y: 0, dir: [-0.5, 0.95, 0.75], area: { x: [-4.5, 1.2], z: [2.4, 6.0] },
      views: [{ k: "mto", n: "Хөдөлгүүрийн тасалгаа", c: [-2.2, 1.0, 0], h: [1.35, 0.55, 1.85], dir: [-0.55, 0.95, 0.75] }, { k: "eng", n: "Хөдөлгүүр", c: [-1.9, 0.9, 0], h: [0.62, 0.42, 0.55], dir: [0.3, 0.75, 1] },
        { k: "rear", n: "Ар тал", c: [-3.0, 0.95, 0], h: [0.75, 0.6, 1.8], dir: [-1, 0.5, 0.4] },
        { k: "ex", n: "Задаргаа", c: [-2.4, 1.5, 0.1], h: [2.0, 1.1, 2.0], dir: [-0.45, 0.85, 0.85] }],
      make(g) {
        const P = {};
        P.ehull = part("ehull", (b) => { hullInto(K, MT, b); hullExtInto(K, MT, b); driverInto(K, MT, b); hatchDInto(K, MT, b); periInto(K, MT, b); lightsInto(K, MT, b);
          for (const s of [-1, 1]) { skirtInto(K, MT, b, s); towInto(K, MT, b, s); }
          ringInto(K, MT, b); b.add(MT.canvas, K.cyl(1.1, 1.1, 0.02, 48).translate(TX, 1.52, 0));
          gearInto(K, MT, b, null); gearInto(K, MT, b, MIR); }, [...trackObjs(TZ), ...trackObjs(-TZ)]);
        P.deck = part("deck", (b) => deckInto(K, MT, b));
        P.eng = part("eng", (b) => engInto(K, MT, b));
        P.gbx = part("gbx", (b) => gbxInto(K, MT, b));
        P.fd1 = part("fd1", (b) => fdInto(K, MT, b, 1)); P.fd2 = clone(P.fd1, 0, -P.fd1.position.z);
        P.fan1 = part("fan1", (b) => fanInto(K, MT, b, 0.5)); P.fan2 = clone(P.fan1, 0, -P.fan1.position.z);
        P.rad1 = part("rad1", (b) => radInto(K, MT, b, 0.5)); P.rad2 = clone(P.rad1, 0, -P.rad1.position.z);
        P.fuel1 = part("fuel1", (b) => fuelInto(K, MT, b, 1.39)); P.fuel2 = clone(P.fuel1, 0, -P.fuel1.position.z);
        P.airf = part("airf", (b) => airfInto(K, MT, b));
        P.exh = part("exh", (b) => exhInto(K, MT, b));
        P.bat = part("bat", (b) => batInto(K, MT, b));
        { // юүлэх тавиур (ажилбарын дүрслэл)
          const tb = new K.Bag(); tb.add(MT.yellow, K.rbox(0.7, 0.12, 1.2, 0.02).translate(0, 0.06, 0)); tb.add(MT.black, K.box(0.62, 0.01, 1.1).translate(0, 0.1, 0));
          tb.add(MT.black, K.tube([[0.2, 0.11, 0], [0.45, 0.25, 0.05], [0.55, 0.45, 0.1]], 0.025, 12, 6));
          tray = new T.Group(); tray.name = "tray"; tb.bake(tray); tray.position.set(-4.0, 0, 0); tray.visible = false; g.add(pick0(tray));
        }
        const wi = { group: "wi" };
        labelW("Хөдөлгүүрийн тасалгааны таг", P.deck, [-2.2, HD + 0.2, 1.56], { off: [0, 0.4, 0.3] });
        labelW("Дизель хөдөлгүүр", P.eng, [-1.9, 1.15, 0.3], Object.assign({ off: [0.3, 0.55, 0.3] }, wi)); labelW("Хурдны хайрцаг", P.gbx, [-2.88, 0.9, 0.75], Object.assign({ off: [0, -0.2, 0.5] }, wi));
        labelW("Радиатор", P.rad1, [-2.6, 1.37, 0.5], Object.assign({ off: [0.2, 0.4, 0.2] }, wi)); labelW("Сэнс", P.fan2, [-2.85, 1.22, -0.5], Object.assign({ off: [-0.2, 0.45, 0] }, wi));
        labelW("Агаар цэвэрлэгч", P.airf, [-1.17, 1.2, 0.42], Object.assign({ off: [0.3, 0.45, 0.2] }, wi)); labelW("Яндан", P.exh, [-3.0, 1.0, 0.88], Object.assign({ off: [-0.2, 0.4, 0.3] }, wi));
        labelW("Түлшний сав", P.fuel1, [-1.6, 1.41, 1.4], Object.assign({ off: [0.3, 0.4, 0.3] }, wi)); labelW("Батарей", P.bat, [-1.17, 0.78, -0.55], Object.assign({ off: [0.4, 0.5, 0] }, wi));
        labelW("Бортын редуктор", P.fd1, [SPR.x, SPR.y, 0.93], Object.assign({ off: [-0.3, -0.2, 0.6] }, wi)); labelW("Тусгаарлах хана", P.ehull, [BULK, 1.1, -0.6], Object.assign({ off: [0.3, 0.5, 0] }, wi));
        return P;
      },
      parts: partsC() },
    { k: "D", n: "Явах анги", y: 0, dir: [0.2, 0.22, 1], area: { x: [-4.0, 4.0], z: [2.6, 6.0] },
      views: [{ k: "gear", n: "Явах анги", c: [0, 0.62, 1.4], h: [3.6, 0.6, 0.45], dir: [0.2, 0.22, 1] }, { k: "spr", n: "Хөтлөх од", c: [-2.85, 0.62, 1.35], h: [0.65, 0.48, 0.45], dir: [-0.5, 0.25, 1] },
        { k: "idl", n: "Чиглүүлэх дугуй, татах механизм", c: [2.7, 0.66, 1.3], h: [0.75, 0.45, 0.45], dir: [0.5, 0.25, 1] }, { k: "susp", n: "Түдгэлзүүр", c: [1.0, 0.55, 1.2], h: [1.0, 0.45, 0.45], dir: [0.25, 0.3, 1] },
        { k: "ex", n: "Задаргаа", c: [0, 0.5, 2.5], h: [3.8, 0.7, 1.9], dir: [0.15, 0.8, 1] }],
      make(g) {
        const P = {};
        P.dhull = part("dhull", (b) => { hullInto(K, MT, b); hullExtInto(K, MT, b); deckInto(K, MT, b); hatchDInto(K, MT, b); periInto(K, MT, b); lightsInto(K, MT, b); ringInto(K, MT, b);
          for (const s of [-1, 1]) towInto(K, MT, b, s); skirtInto(K, MT, b, -1);
          turretFullInto(K, MT, b, MA, false); cupolaInto(K, MT, b, MA); mgInto(K, MT, b, MA); hatchLInto(K, MT, b, MA); smkInto(K, MT, b, MA, 1); smkInto(K, MT, b, MA, -1);
          gearInto(K, MT, b, MIR); frameInto(K, MT, b, null); }, trackObjs(-TZ));
        P.track = K.grp(null, "track", trackObjs(TZ));
        P.spr = part("spr", (b) => sprInto(K, MT, b, null));
        P.idl = part("idl", (b) => idlInto(K, MT, b, null));
        P.tensr = part("tensr", (b) => tensInto(K, MT, b, null));
        const rw = part("rw1", (b) => rwInto(K, MT, b, null, WX[0])), am = part("arm1", (b) => armInto(K, MT, b, null, WX[0])), tb = part("tb1", (b) => tbInto(K, MT, b, null, WX[0]));
        WX.forEach((x, i) => { const d = x - WX[0]; P["rw" + (i + 1)] = i ? clone(rw, d) : rw; P["arm" + (i + 1)] = i ? clone(am, d) : am; P["tb" + (i + 1)] = i ? clone(tb, d) : tb; });
        const sk = part("shk1", (b) => shkInto(K, MT, b, null, WX[1])); P.shk1 = sk; P.shk2 = clone(sk, WX[4] - WX[1]);
        const rr = part("rr1", (b) => rrInto(K, MT, b, null, RR.x[0])); RR.x.forEach((x, i) => { P["rr" + (i + 1)] = i ? clone(rr, x - RR.x[0]) : rr; });
        { // гинж татах түлхүүр (ажилбарын дүрслэл)
          const [a, c] = TNS, mid = lerp3(a, c, 0.58), wb = new K.Bag();
          wb.add(MT.red, K.box(0.04, 0.05, 0.5).translate(0, 0, 0.27)); wb.add(MT.steel, K.torus(0.05, 0.014, 6, 16).rotateY(Math.PI / 2));
          const inner = new T.Group(); wb.bake(inner); wrench = new T.Group(); wrench.add(inner); wrench.userData.inner = inner;
          wrench.position.set(mid[0], mid[1], mid[2]); wrench.quaternion.setFromUnitVectors(new T.Vector3(1, 0, 0), new T.Vector3(c[0] - a[0], c[1] - a[1], 0).normalize());
          wrench.visible = false; g.add(pick0(wrench));
        }
        { // хэмжээсийн шугам: L ба b
          const db = new K.Bag(), zL = TZ + TW / 2 + 0.35;
          db.add(MT.yellow, K.box(WX[0] - WX[5], 0.012, 0.025).translate(0, 0.012, zL));
          for (const x of [WX[0], WX[5]]) db.add(MT.yellow, K.box(0.025, 0.012, 0.42).translate(x, 0.012, zL - 0.17));
          db.add(MT.yellow, K.box(0.025, 0.012, TW).translate(2.62, 0.012, TZ));
          for (const z of [TZ - TW / 2, TZ + TW / 2]) db.add(MT.yellow, K.box(0.22, 0.012, 0.025).translate(2.62, 0.012, z));
          dimG = new T.Group(); dimG.name = "dim"; db.bake(dimG); g.add(pick0(dimG));
          lblL = label("L", dimG, [-0.6, 0.02, zL], { group: "dim", bg: "#7a5a06", prio: 4, off: [0, 0.25, 0.25] });
          lblB = label("b", dimG, [2.62, 0.02, TZ + TW / 2], { group: "dim", bg: "#7a5a06", prio: 4, off: [0.45, 0.3, 0.3] });
          updDim();
        }
        labelW("Гинж", P.track, [-0.85, 1.11, TZ + 0.2], { off: [0, 0.35, 0.2] }); labelW("Хөтлөх од", P.spr, [SPR.x, SPR.y + 0.3, TZ + 0.15], { off: [-0.2, 0.4, 0.2] });
        labelW("Чиглүүлэх дугуй", P.idl, [IDL.x, IDL.y + 0.25, TZ + 0.15], { off: [0.25, 0.45, 0.2] }); labelW("Гинж татах механизм", P.tensr, [2.6, 0.78, 1.12], { off: [0.1, -0.6, 0.7] });
        labelW("Тулгуур дугуй", P.rw3, [0.43, WY, TZ + 0.2], { off: [0, -0.55, 0.3] }); labelW("Дэмжих бул", P.rr2, [0, RR.y + 0.1, TZ + 0.1], { off: [0, 0.35, 0.3] });
        labelW("Тэнцүүлэгч", P.arm4, [-0.43 + 0.19, 0.52, AZ], { off: [0.1, -0.55, 0.7] }); labelW("Торсион гол", P.tb4, [-0.43 + ARM, PIVY, 0.7], { off: [0.15, -0.6, 0.9] });
        labelW("Амортизатор", P.shk2, [WX[4] + 0.13, 0.77, 1.09], { off: [0, 0.45, 0.6] });
        return P;
      },
      parts: partsD() },
  ];
  // ажилбарын дүрслэл (run(t)): 0 — угсарсан, 1 — хийгдсэн
  const opRun = {
    crane: (t) => { hookT = t; },
    safe: (t) => { if (wedge) wedge.position.y = wedge.userData.y0 - 0.14 * t; },
    drain: (t) => { if (!tray) return; tray.visible = t > 0.01; tray.position.x = -4.0 - (1 - t) * 0.9; },
    tens: (t) => { if (!wrench) return; wrench.visible = t > 0.01; wrench.userData.inner.rotation.x = t * 1.6; },
  };
  for (const S of SCOPES) for (const p of S.parts) if (p.op && opRun[p.k]) p.run = opRun[p.k];

  let xr = false, cmp = false, crew = 4, A = null, visKey = "";
  const calc = { m: 46, b: 0.6, L: 4.3, P: 830 }, PR = { m: [30, 70], b: [0.4, 0.8], L: [3.5, 5.2], P: [400, 1200] };
  const applyXr = () => {
    const on = xr || (cmp && !!A && A.scope === "A");
    if (MT.arm.transparent !== on) { MT.arm.transparent = on; MT.arm.opacity = on ? 0.16 : 1; MT.arm.depthWrite = !on; MT.arm.needsUpdate = true; }
    V.root.traverse((m) => { if (m.isMesh && m.material === MT.arm) m.userData.noPick = on; });
  };
  const GROUND = { A: [16, 12], B: [12, 8], C: [10, 8], D: [12, 9] };
  const setGround = (k) => { try { V.ground({ size: GROUND[k] || [10, 8], y: 0 }); } catch {} };
  const updDim = () => {
    try { if (lblL) lblL.set(`L = ${nf(calc.L, 2)} м — газарт шүргэх урт (тооцоонд)`); if (lblB) lblB.set(`b = ${nf(calc.b, 2)} м — гинжний өргөн`); } catch {}
  };
  function syncVis() {
    if (!A) return;
    const view = A.mode === "view", ex = A.ex, k = [A.scope, view, ex > 0.12, ex < 0.02, xr, cmp, crew].join("|");
    if (k !== visKey) {
      visKey = k;
      try { V.labelGroup("wl", view && !cmp); V.labelGroup("wi", view && !cmp && (xr || ex > 0.12)); V.labelGroup("cmp", cmp); V.labelGroup("dim", true); } catch {}
      if (cmpG) cmpG.visible = cmp; if (ldG) ldG.visible = crew === 4; if (alG) alG.visible = crew === 3;
      if (dimG) dimG.visible = view && ex < 0.02;
      applyXr();
    }
    if (hook && A.scope === "A") {
      hook.visible = hookT > 0.01;
      if (hook.visible) { let dy = 0; if (view && tObj && tObj.parent) dy = tObj.position.y - tHomeY; hook.position.y = 3.4 + (1 - hookT) * 1.6 + dy; }
    }
  }
  function calcHtml() {
    const { m, b, L: Lc, P } = calc, S = 2 * b * Lc, p = (m * 9.81) / S, N = P / m, p2 = (m * 9.81) / (2 * (b + 0.1) * Lc);
    return `<b>Газарт үзүүлэх хувийн даралт</b><br>p = m·g / (2·b·L) = ${nf(m, 1)}·9.81 / (2·${nf(b, 2)}·${nf(Lc, 2)}) = <b>${nf(p, 1)} кПа</b> (${nf(p / 98.0665, 2)} кгс/см²); шүргэлтийн талбай 2·b·L = ${nf(S,
      2)} м²<br>`
      + `<b>Хувийн чадал</b>: P / m = ${nf(P, 0)} / ${nf(m, 1)} = <b>${nf(N, 1)} кВт/т</b> (${nf(N * 1.3596, 1)} м.х/т)<br>`
      + `Гинжийг ${nf(b + 0.1, 2)} м болговол p = ${nf(p2, 1)} кПа — өргөн гинж зөөлөн хөрс, цасанд суултыг багасгана.<br>`
      + `Харьцуулалт (сургалтын утга): явган хүн ≈ 20–40 кПа, суудлын автомашины дугуй ≈ 200–250 кПа; гинжит хүнд техник ихэвчлэн 60–110 кПа, хувийн чадал 15–20 кВт/т орчим.`;
  }
  A = KA.create(V, X, {
    scopes: SCOPES, seed: 7, title: TITLE, level: "Засвар үйлчилгээ — сургалтын загвар", defectRate: 0.25, minDefects: 2,
    intro: "«Задралын зэрэг»-ээр танкийг задалж, эд анги дээр дарж нэр, үүргийг уншаарай. «Задлах дасгал» — зөв дараалал ба хэмжилт, «Угсрах дасгал» — буцааж угсрах. Бүх норм — сургалтын утга.",
    onChange(ev) {
      if (ev.type === "scope") { setGround(ev.scope); visKey = ""; }
      if (ev.type === "explode" && ev.t > 0.05) X.step(0);
      if (ev.type === "done") X.step(ev.mode === "strip" ? 2 : 3);
      if (ev.type === "mode" || ev.type === "scope" || ev.type === "sync" || ev.type === "explode") syncVis();
    },
  });
  setGround(A.scope); updDim(); syncVis();
  return {
    title: TITLE,
    goal: "Үндсэн байлдааны танкийн ерөнхий бүтцийг тасалгаа, эд ангиар нь задаргааны харагдацаар судалж; цамхаг, зэвсэг ба онох төхөөрөмж, хөдөлгүүр-дамжуулга, явах ангийг зөв дарааллаар задалж-угсран, засвар " +
      "үйлчилгээний хэмжилтийг нормтой харьцуулж шийдвэр гаргах; газарт үзүүлэх хувийн даралт, хувийн чадлыг тооцох.",
    kit: ["Үндсэн байлдааны танкийн сургалтын 3D загвар (ерөнхий)", "Кран, дүүжлүүр, цамхагийн тавиур", "Гинж задлах, татах хэрэгсэл", "Хэмжих хэрэгсэл: штангенциркуль, индикатор, шаблон, хэмжих тууз, щуп",
      "Мультиметр, манометр, компрессометр", "Тос, шингэн юүлэх тавиур сав"],
    theory: `<h4>Ерөнхий зохион байгуулалт</h4><p>Үндсэн байлдааны танк нь <b>хуягт их бие</b>, эргэдэг <b>цамхаг</b>, гинжит <b>явах анги</b>аас бүрдэнэ. Их биеийг урдаас хойш гурван тасалгаанд хуваадаг:
<b>жолоочийн</b> (удирдлагын) тасалгаа — урд, <b>байлдааны</b> тасалгаа — дунд (цамхаг ба түүний доорх сагс), <b>хөдөлгүүр-дамжуулгын</b> тасалгаа — ар. Хөдөлгүүрийн тасалгааг багийн хэсгээс тусгаарлах хана
тусгаарлана.</p>
<h4>Баг</h4><p>4 гишүүнтэй хувилбар: <b>командир</b> — ажиглалт, удирдлага, холбоо; <b>буучин</b> — онох төхөөрөмжөөр бууг чиглүүлэх; <b>цэнэглэгч</b> — их бууг цэнэглэх, холбооны хэрэгслийг ажиллуулахад
туслах; <b>жолооч</b> — танкийг жолоодох, хөдөлгүүр, явах ангийн үйлчилгээ. 3 гишүүнтэй хувилбарт цэнэглэгчийн оронд байлдааны тасалгааны шалан дээрх <b>автомат цэнэглэгч</b> механизм ажилладаг тул цамхаг
жижиг, багийн эзлэх зай бага болдог.</p>
<h4>Цамхаг ба их буу</h4><p>Цамхаг бөмбөлөгт <b>бөгжин холхивч</b> дээр 360° эргэж, <b>эргүүлэх механизм</b>аар чиглэнэ. Их буу люльканд цапфаар суурилж, <b>өндөрлөгийн хөтлүүр</b>ээр босоо хавтгайд хөдөлнө. Их
бууны үндсэн хэсэг: <b>гол</b>, <b>утаа соруулагч</b>, <b>дулааны бүрхүүл</b>, <b>казён ба шаантаг затвор</b>, <b>буцалтын төхөөрөмж</b> (буцалт сааруулагч ба буцааж түлхэгч). Бууны хажууд <b>хос пулемёт</b>,
командирын цамхагч дээр <b>зенитийн пулемёт</b>, цамхагийн хажууд <b>утаан хөшигний гранат харвагч</b>.</p>
<h4>Онох ба ажиглах төхөөрөмж</h4><p>Буучны үндсэн хараа (өдөр, дулааны суваг, лазер зай хэмжигч), командирын тойрон харах хараа, <b>тогтворжуулагч</b> (гироскопын блок ба хөтлүүрүүд) нь танк явж байх үед ч
бууг өгөгдсөн чиглэлд барина. Жолооч, командир призмт ажиглах хэрэгслээр ажиглана.</p>
<h4>Хөдөлгүүр-дамжуулга</h4><p>Дизель хөдөлгүүр → <b>хурдны хайрцаг ба эргэлтийн механизм</b> → хоёр <b>бортын редуктор</b> → <b>хөтлөх од</b> → гинж. Хөргөлтийн систем (радиатор, сэнс), агаар цэвэрлэгч,
түлшний сав, яндан, аккумуляторын батарей хөдөлгүүрийн ажиллагааг хангана. Эргэхдээ хоёр талын гинжний хурдыг ялгана.</p>
<h4>Явах анги</h4><p>Тал бүрд: хойно <b>хөтлөх од</b>, урд <b>чиглүүлэх дугуй</b> ба <b>гинж татах механизм</b>, 6 <b>тулгуур дугуй</b>, 3 <b>дэмжих бул</b>. Тулгуур дугуй бүр <b>тэнцүүлэгч</b>ээр <b>торсион
гол</b>д холбогдоно; урд, хойд хэсгийн дугуйнд <b>амортизатор</b> бий. <b>Гинж</b> нь хуруугаар холбосон трак (холбоос)-уудаас тогтоно.</p>
<h4>Тооцоо</h4><p>Газарт үзүүлэх хувийн даралт: <b>p = m·g / (2·b·L)</b>; m — байлдааны масс, g = 9.81 м/с², b — гинжний өргөн, L — газарт шүргэх урт (эхний ба сүүлийн тулгуур дугуйн тэнхлэгийн хоорондох зай
орчим). Хувийн чадал: <b>N = P / m</b> (кВт/т; 1 кВт ≈ 1.36 м.х). Даралт бага байх тусам зөөлөн хөрс, цасанд суулт бага; хувийн чадал их байх тусам хурдатгал, гүйлт сайн.</p>
<h4>Засвар үйлчилгээний хэмжилт</h4><p>Гинжний алхам (суналт), хурууны элэгдэл, тулгуур дугуйн резин, хөтлөх одны шүд, торсионы суулт, гинжний унжилт, затворын завсар, буцалтын төхөөрөмж, тэнхлэг тааруулах
зэргийг хэмжиж нормтой харьцуулна: <b>Тэнцсэн</b> / <b>Засварлах</b> / <b>Солих</b>. Энд үзүүлсэн бүх хэмжээ, норм — <b>сургалтын утга</b> (* тэмдэгтэй); бодит засварт тухайн техникийн ашиглалт, засварын баримт
бичгийг мөрдөнө.</p>`,
    safety: "Танкийг тэгш талбайд зогсоож, зогсоолын тоормос тавьж, гинжний доор тулгуур тавина; хөдөлгүүрийг унтрааж, массын түлхүүрээр цахилгааныг тасална. Ажил эхлэхээс өмнө их буу, пулемёт хоосон эсэхийг " +
      "шалгаж, бууг тээврийн түгжээнд түгжинэ. Краноор өргөсөн цамхаг, хөдөлгүүрийн доор зогсохгүй. Гинжний татлагыг аажуу сулруулна. Хөргөх шингэн халуун, батарейн электролит идэмхий — хамгаалах хэрэгсэл " +
      "өмсөнө.",
    steps: ["«Ажлын байр»-аа сонгож (Их бие, цамхаг · Зэвсэг, онох төхөөрөмж · Хөдөлгүүр-дамжуулга · Явах анги), «Задралын зэрэг»-ээр задлан эд анги бүр дээр дарж нэр, үүргийг уншина",
      "«Тасалгаа ба багийг харуулах»-ыг асааж жолоочийн, байлдааны, хөдөлгүүр-дамжуулгын тасалгаа ба багийн байрлалыг харна (4 эсвэл 3 гишүүн)",
      "«Задлах дасгал»: зөв дарааллаар салгаж, хэмжилтийг нормтой харьцуулан Тэнцсэн / Засварлах / Солих гэж шийднэ",
      "«Угсрах дасгал»: эсрэг дарааллаар угсарч, угсралтын дараах хэмжилтийг (гинжний унжилт, тэнхлэг тааруулах г.м.) шийднэ",
      "m, b, L, P-г өөрчилж «Даралт, чадлыг тооцох»-ыг дарна: p = m·g/(2·b·L), хувийн чадал P/m"],
    params: [...A.params(),
      { k: "xr", n: "Хуягт их бие, цамхагийг тунгалаг", bool: true, v: false },
      { k: "cmp", n: "Тасалгаа ба багийг харуулах", bool: true, v: false },
      { k: "crew", n: "Багийн бүрэлдэхүүн", opts: [["4", "4 гишүүн (цэнэглэгчтэй)"], ["3", "3 гишүүн (автомат цэнэглэгчтэй)"]], v: "4" },
      { k: "m", n: "Байлдааны масс m", u: "т", min: 30, max: 70, step: 0.5, v: 46 },
      { k: "b", n: "Гинжний өргөн b", u: "м", min: 0.4, max: 0.8, step: 0.01, v: 0.6 },
      { k: "L", n: "Газарт шүргэх урт L", u: "м", min: 3.5, max: 5.2, step: 0.05, v: 4.3 },
      { k: "P", n: "Хөдөлгүүрийн чадал P", u: "кВт", min: 400, max: 1200, step: 10, v: 830 }],
    actions: [...A.actions(), { k: "calc", n: "Даралт, чадлыг тооцох", icon: "check" }],
    chart: A.chart, cols: A.cols,
    reset() { A.reset(); X.result(null); visKey = ""; syncVis(); },
    onParam(k, v) {
      if (A.onParam(k, v)) { syncVis(); return; }
      if (k === "xr") { xr = !!v; visKey = ""; syncVis(); }
      else if (k === "cmp") { cmp = !!v; visKey = ""; syncVis(); if (cmp) X.step(1); }
      else if (k === "crew") { crew = String(v) === "3" ? 3 : 4; visKey = ""; syncVis(); }
      else if (PR[k]) { const x = +v; if (Number.isFinite(x)) calc[k] = Math.min(PR[k][1], Math.max(PR[k][0], x)); updDim(); }
    },
    onAction(k, d) {
      if (A.onAction(k, d)) {
        const S = SCOPES.find((x) => x.k === A.scope);
        if (S && (k === "a_explode" || k === "a_assemble")) try { V.fly(k === "a_explode" ? "ex" : S.views[0].k, 1.4); } catch {}
        syncVis(); return;
      }
      if (k === "calc") { X.result(calcHtml()); X.step(4); }
    },
    tick(dt) { A.tick(dt); syncVis(); },
    read() {
      const { m, b, L: Lc, P } = calc, p = (m * 9.81) / (2 * b * Lc);
      return [...A.read(), ["Хувийн даралт p = m·g/(2·b·L)", nf(p, 1), "кПа"], ["Хувийн даралт", nf(p / 98.0665, 2), "кгс/см²"], ["Шүргэлтийн талбай 2·b·L", nf(2 * b * Lc, 2), "м²"],
        ["Хувийн чадал P/m", nf(P / m, 1), "кВт/т"], ["Хувийн чадал", nf((P * 1.3596) / m, 1), "м.х/т"]];
    },
    busy: () => A.busy(),
    snap: () => A.snap(),
    load(s) { A.load(s); visKey = ""; syncVis(); },
    dispose() {
      try { A.dispose(); } catch (err) { console.error(err); }
      for (const l of labels) try { l.remove(); } catch {}
      const seen = new Set();
      V.root.traverse((m) => { if (m.geometry && !seen.has(m.geometry)) { seen.add(m.geometry); m.geometry.dispose();
        } for (const x of [].concat(m.material || [])) if (x && x.userData && x.userData.own && !seen.has(x)) { seen.add(x); x.dispose(); } });
      for (const x of Object.values(MT)) if (x && x.userData && x.userData.own && !seen.has(x)) { seen.add(x); x.dispose(); }
      for (const g of [TK.gS, TK.gP]) if (!seen.has(g)) g.dispose();
      V.dispose();
    },
  };
}

L.sim("tank", (X) => tankLab(X));
})();
