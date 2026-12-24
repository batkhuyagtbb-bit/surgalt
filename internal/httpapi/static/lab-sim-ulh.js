/* surgalt.mn — Лаборатори «Далд уурхайн ачигч (LHD)»: Sandvik Toro LH410 · LH515i · LH517i, Epiroc ST14 ангиллын хугалагдах рамтай ачигчийг
   6 ажлын байраар (рам ба нугас · хөдөлгүүр · дамжуулга · гидравлик · цахилгаан · ажлын тоноглол ба бүхээг) задлах, хэмжих, угсрах;
   шанагын дүүргэлт, тээврийн мөчлөг, ээлжийн бүтээмж, малталтад багтах эсэхийн тооцоо (ulh.lh410, ulh.lh515i, ulh.lh517i, ulh.st14).
   3D — SGPro (lab-pro.js); задлах/угсрах — SGProAsm (lab-pro-asm.js). Нэг параметрт бүтээгч: dims(SPEC[горим]) — загвар бүрийн хэмжээ,
   дугуй, шанага, бүхээгийн төрөл, яндан, ирний хамгаалалт, автоматжуулалтын мэдрэгч ялгаатай.
   Координат (1 = 1 м): x — машины дагуу (+x урагш, шанага тал), y — дээш (газар y = 0), z — хөндлөн (+z баруун, бүхээгийн тал).
   Бүх хэмжээ, норм — сургалтын утга (үйлдвэрлэгчийн албан ёсны өгөгдөл биш). Санамсаргүй тоо ашиглахгүй. */
(() => {
"use strict";
const L = window.SGLab;
if (!L || !L.sim) return;

const TAU = Math.PI * 2;
const nf = (v, d) => (Number.isFinite(v) ? v.toFixed(d) : "—");
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp3 = (a, c, t) => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t, a[2] + (c[2] - a[2]) * t];
const lerp2 = (a, c, t) => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t];
const add2 = (a, dx, dy) => [a[0] + dx, a[1] + dy];

/* ======================= загварууд (нийтэд мэдэгдэх ойролцоо / ангиллын сургалтын утга) =======================
   pay — даац, т · V — шанага, м³ · P — хөдөлгүүр, кВт · m — ажлын масс, т · L, W, H — урт (шанагатай), өргөн, өндөр, м · wb — тэнхлэг хоорондын
   зай · td, tw — дугуйн гадна диаметр, өргөн · bw, bd, bh — шанагын өргөн, гүн, өндөр · cab — canopy (задгай халхавч) | cab | round ·
   auto — 0 мэдрэгчгүй, 1 лазер сканнер, 2 сканнер + 3D сканнер · ant — холбооны антен · exh — stack | dpf | muffler · get — flat | shroud | teeth */
const SPEC = {
  lh410: { n: "Sandvik Toro LH410", sn: "LH410", pay: 10, V: 4.6, P: 220, m: 26.5, L: 9.9, W: 2.45, H: 2.25, wb: 3.4, td: 1.36, tw: 0.45, tyre: "17.5R25",
    bw: 2.5, bd: 1.35, bh: 0.98, col: "#e2a814", roof: null, cab: "canopy", auto: 0, ant: 0, exh: "stack", get: "flat", drift: [4.0, 4.0], tread: 40, snork: 0 },
  lh515i: { n: "Sandvik Toro LH515i", sn: "LH515i", pay: 15, V: 7.0, P: 295, m: 40, L: 11.0, W: 2.85, H: 2.55, wb: 3.85, td: 1.72, tw: 0.68, tyre: "26.5R25",
    bw: 2.9, bd: 1.6, bh: 1.18, col: "#e8b41e", roof: "#3a3f45", cab: "cab", auto: 1, ant: 1, exh: "dpf", get: "shroud", drift: [4.5, 4.5], tread: 55, snork: 0 },
  lh517i: { n: "Sandvik Toro LH517i", sn: "LH517i", pay: 17, V: 8.0, P: 305, m: 43, L: 11.4, W: 3.0, H: 2.65, wb: 4.0, td: 1.86, tw: 0.75, tyre: "29.5R25",
    bw: 3.05, bd: 1.72, bh: 1.3, col: "#e6ae19", roof: "#eceff1", cab: "cab", auto: 2, ant: 1, exh: "dpf", get: "shroud", drift: [5.0, 5.0], tread: 60, snork: 1 },
  st14: { n: "Epiroc ST14", sn: "ST14", pay: 14, V: 7.0, P: 275, m: 38.5, L: 11.1, W: 2.8, H: 2.55, wb: 3.8, td: 1.72, tw: 0.68, tyre: "26.5R25",
    bw: 2.85, bd: 1.6, bh: 1.16, col: "#e27d17", roof: null, cab: "round", auto: 0, ant: 1, exh: "muffler", get: "teeth", drift: [4.5, 4.5], tread: 55, snork: 0 },
};

// Нэг параметрт бүтээгч: SPEC-ээс бүх гол цэг, хэмжээг гаргана
function dims(S) {
  const r = S.td / 2, tw = S.tw, W = S.W, sc = W / 2.85, wb = S.wb;
  const xF = wb / 2, xR = -wb / 2, fo = r + 0.45 * sc + S.bd, ro = S.L - wb - fo, xLip = xF + fo, xE = xR - ro;
  const zt = W / 2 - tw / 2 - 0.02, zin = zt - tw / 2 - 0.05, zb = zin - 0.1, zr = 0.42 * sc;
  const yD = r + 0.46 * sc, yH = Math.max(2 * r + 0.15, S.H - 0.62), yc0 = r + 0.12;
  const cabL = Math.min(1.6, xF - xR - 2 * r - 0.45), xc0 = xR + r + 0.1, xc1 = xc0 + cabL, cabW = 1.0 + 0.12 * sc, zc0 = W / 2 - cabW, zc1 = W / 2 - 0.02;
  const yBp = 1.84 * r, Pb = [xF - 0.45 * sc, yBp], x0 = xLip - S.bd, Pk = [x0 - 0.12, 0.4 * sc], Lk = [x0 - 0.1, S.bh * 0.78];
  const Pm = add2(lerp2(Pb, Pk, 0.55), 0, 0.12 * sc), Pz = add2(Pm, -0.05, 0.2 * sc), Zt = add2(Pz, -0.16 * sc, 0.42 * sc), Zb = add2(Pz, 0.18 * sc, -0.48 * sc);
  const Tc = [Pb[0] - 0.3 * sc, Pb[1] + 0.25 * sc], Lb = [xF - 0.35 * sc, r - 0.39 * sc], Lr = add2(Pm, 0.08 * sc, -0.18 * sc);
  const yU = r + 0.32 * sc, yL = r - 0.28 * sc;
  const xE0 = xE + 0.72 * sc, xE1 = xE0 + 1.3 * sc, yK = r + 0.05, xT0 = xE1 + 0.3 * sc, xT1 = xT0 + 0.65 * sc;
  return { r, tw, W, sc, wb, xF, xR, xLip, xE, x0, zt, zin, zb, zr, yD, yH, yc0, cabL, xc0, xc1, cabW, zc0, zc1, yBp, Pb, Pm, Pk, Lk, Pz, Zt, Zb, Tc, Lb, Lr,
    yU, yL, xE0, xE1, yK, xT0, xT1, H: S.H, L: S.L, Bw: S.bw, Bd: S.bd, Bh: S.bh, xS: xR - r - 0.1, yFt: r + 0.4 * sc, xN: xF + 0.95 * sc, xTw: xF - 1.05 * sc };
}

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
  // бэвэл бага бол сегмент цөөн: r < 1.5 см — энгийн хайрцаг (36 орой), r < 3 см — 1 сегмент (324), бусад нь hi-д 2 (900); харагдац бараг ижил
  const rbox = (w, h, d, r = 0.01) => { const rr = Math.min(r, w / 2.01, h / 2.01, d / 2.01);
    return G3.RoundedBoxGeometry && rr >= 0.015 ? new G3.RoundedBoxGeometry(w, h, d, hi && rr >= 0.03 ? 2 : 1, rr) : new T.BoxGeometry(w, h, d); };
  const cyl = (rt, rb, h, seg = 24, open = false) => new T.CylinderGeometry(rt, rb, h, q(seg), 1, open);
  const cylX = (r, h, seg = 16) => cyl(r, r, h, seg).rotateZ(-Math.PI / 2);
  const cylZ = (r, h, seg = 16) => cyl(r, r, h, seg).rotateX(Math.PI / 2);
  const lathe = (pts, seg = 32) => new T.LatheGeometry(pts.map((p) => new T.Vector2(p[0], p[1])), q(seg));
  const torus = (R, r, rs = 8, ts = 32, arc = TAU) => new T.TorusGeometry(R, r, q(rs), q(ts), arc);
  const tube = (pts, r, seg = 24, rad = 8) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(p[0], p[1], p[2])), false, "centripetal"), q(seg), r, q(rad), false);
  const sphere = (r, w = 18, h = 12) => new T.SphereGeometry(r, q(w), q(h));
  function shape(pts, holes = []) { const s = new T.Shape(pts.map((p) => new T.Vector2(p[0], p[1]))); for (const h of holes) s.holes.push(new T.Path(h.map((p) => new T.Vector2(p[0], p[1])))); return s; }
  const circ = (cx, cy, r, n = 32) => { const o = []; for (let i = 0; i < n; i++) { const a = (TAU * i) / n; o.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return o; };
  const arc = (cx, cy, r, a0, a1, n = 12) => { const o = []; for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; o.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return o; };
  const ext = (sh, depth, bev = 0.003, cs = 12) => new T.ExtrudeGeometry(sh, { depth, bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelSegments: 1, curveSegments: q(cs) }).translate(0, 0, -depth / 2);
  // нугалсан хавтан: шугамын дагуу t зузаантай (зүүн нормалын зүг) олон өнцөгт
  function bentPts(pts, t) {
    const n = pts.length, R = [];
    for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], c = pts[Math.min(n - 1, i + 1)], dx = c[0] - a[0], dy = c[1] - a[1], l = Math.hypot(dx, dy) || 1;
      R.push([pts[i][0] - (dy / l) * t, pts[i][1] + (dx / l) * t]); }
    return pts.concat(R.reverse());
  }
  // гүдгэр олон талт: нүүр бүрийг төвөөс гадагш харуулна (Newell-ийн нормаль)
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
  // x дагуу нарийссан шаантаг: x0 талд (h0, w0), x1 талд (h1, w1), төв (y, z)
  const taper = (x0, x1, h0, h1, w0, w1, y, z) => hexa([[x0, y - h0 / 2, z - w0 / 2], [x1, y - h1 / 2, z - w1 / 2], [x1, y - h1 / 2, z + w1 / 2], [x0, y - h0 / 2, z + w0 / 2],
    [x0, y + h0 / 2, z - w0 / 2], [x1, y + h1 / 2, z - w1 / 2], [x1, y + h1 / 2, z + w1 / 2], [x0, y + h0 / 2, z + w0 / 2]]);
  // z-y хавтгай дахь хавтан (x0..x1 дагуу)
  function slabZY(za, ya, zb, yb, t, x0, x1) { const dz = zb - za, dy = yb - ya, l = Math.hypot(dz, dy) || 1e-3;
    return box(x1 - x0, t, l).rotateX(Math.atan2(-dy, dz)).translate((x0 + x1) / 2, (ya + yb) / 2, (za + zb) / 2); }
  // хоёр цэгийн хоорондох цилиндр (r0 — a тал, r1 — b тал)
  const _up = new T.Vector3(0, 1, 0);
  function rodG(a, b, r0, r1 = r0, seg = 12) {
    const A = new T.Vector3(a[0], a[1], a[2]), d = new T.Vector3(b[0], b[1], b[2]).sub(A), l = d.length() || 1e-3;
    return cyl(r1, r0, l, seg).translate(0, l / 2, 0).applyQuaternion(new T.Quaternion().setFromUnitVectors(_up, d.normalize())).translate(A.x, A.y, A.z);
  }
  // Bag (+ нэмэлт объект)-ыг Group болгож хүрээний төвд төвлөрүүлнэ (эд ангийн position = төв)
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
  return { T, hi, q, mat, Bag, prep, merge, box, rbox, cyl, cylX, cylZ, lathe, torus, tube, sphere, shape, circ, arc, ext, bentPts, poly, hexa, taper, slabZY, rodG, grp };
}

/* ======================= материал ======================= */
function mats(V, S) {
  const M = V.M, T = V.THREE;
  const keep = (m) => { m.userData.own = true; m.userData.keep = true; return m; };
  const std = (c, r, mt, o = {}) => keep(new T.MeshStandardMaterial(Object.assign({ color: c, roughness: r, metalness: mt }, o)));
  const pnt = (hex, rough = 0.5) => M.paint(hex, { rough, metal: 0.3, clear: 0.12 });
  const phys = (hex, rough) => keep(new T.MeshPhysicalMaterial({ color: hex, roughness: rough, metalness: 0.3, clearcoat: 0.12, clearcoatRoughness: 0.3 }));
  const dk = "#" + new T.Color(S.col).multiplyScalar(0.8).getHexString();
  return {
    // рам, хаалт — keep: «Системийг өнгөөр ялгах» үед саарал болж системүүд тодорно
    frame: phys(S.col, 0.48), frameD: phys(dk, 0.52), roof: phys(S.roof || S.col, 0.45),
    // хаалт, таг, бүхээгийн хавтан — «тунгалаг» горимд нэвт харагдана (тусдаа материал)
    shell: std(S.col, 0.45, 0.3),
    dark: pnt("#2b2f33", 0.55), eng: M.paint("#5c6166", { rough: 0.5, metal: 0.4, clear: 0.05 }), engD: M.metal("#464b50", 0.5),
    iron: M.cast("#5d6165"), steel: M.steel(), chrome: M.chrome(), alu: M.alu(), wear: M.metal("#3b3e41", 0.6), rim: pnt("#5a5f64", 0.5),
    rubber: M.rubber(), black: M.plastic("#16181b", 0.6), optic: M.plastic("#1c3446", 0.15), filt: M.plastic("#dfe3e6", 0.45),
    glass: M.glass({ tint: "#c9dde8", opacity: 0.26 }), lamp: M.emissive("#fff3d6", 1.6), amber: M.emissive("#ffae1f", 2.2), red: pnt("#c0261d", 0.45),
    yellow: pnt("#f2c21b", 0.45), wood: M.plastic("#8a6238", 0.85), stand: pnt("#d0352a", 0.5), white: M.plastic("#eef1f3", 0.4), orange: M.plastic("#ff7a1a", 0.5),
    // системүүд (keep — «Системийг өнгөөр ялгах»-д өнгийг сольдог)
    hyd: std(0x3b4046, 0.45, 0.45), hydT: std(S.col, 0.45, 0.3), hose: std(0x15171a, 0.75, 0.05),
    ele: std(0x2c3035, 0.5, 0.2), cable: std(0x111214, 0.6, 0.05),
    cool: std(0xa9b0b6, 0.42, 0.55), cHose: std(0x15171a, 0.75, 0.05),
    fuel: std(S.col, 0.45, 0.3), fLine: std(0x15171a, 0.7, 0.1),
    dim: M.emissive("#ffd34d", 1.1),
  };
}
const SYS = { frame: "#a3aab0", frameD: "#8f979e", roof: "#b5bcc2", shell: "#a3aab0", hyd: "#f97316", hydT: "#f97316", hose: "#fb923c",
  ele: "#facc15", cable: "#fde047", cool: "#3b82f6", cHose: "#60a5fa", fuel: "#22c55e", fLine: "#4ade80" };

/* ======================= дугуй (орон нутгийн: төв 0, тэнхлэг z, гадна тал +z) ======================= */
function wheelInto(K, MT, b, D) {
  const r = D.r, w = D.tw, rr = 0.33, h = w / 2;
  const TY = [[rr + 0.005, -h * 0.82], [rr + 0.05, -h * 0.96], [r * 0.72, -h], [r * 0.9, -h * 0.95], [r - 0.035, -h * 0.8], [r - 0.035, h * 0.8], [r * 0.9, h * 0.95], [r * 0.72, h],
    [rr + 0.05, h * 0.96], [rr + 0.005, h * 0.82]];
  b.add(MT.rubber, K.lathe(TY, 56).rotateX(Math.PI / 2));
  // L-5 төрлийн гүн хээ: хоёр мөрөөс ээлжилсэн, налуу шавхруу
  const n = Math.max(12, Math.round((TAU * r) / (K.hi ? 0.24 : 0.34)));
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
    const a = ((i + (s > 0 ? 0.5 : 0)) * TAU) / n;
    b.add(MT.rubber, K.box(0.1, 0.06, w * 0.42).rotateY(s * 0.22).translate(0, r - 0.01, s * w * 0.22).rotateZ(a));
  }
  // обод: торх, хоёр хүрээ, түгжих цагираг, диск, гайк
  b.add(MT.rim, K.cyl(rr, rr, w * 0.86, 40, true).rotateX(Math.PI / 2));
  for (const s of [-1, 1]) b.add(MT.rim, K.torus(rr + 0.012, 0.02, 6, 40).translate(0, 0, s * w * 0.43));
  b.add(MT.steel, K.torus(rr + 0.03, 0.01, 4, 40).translate(0, 0, w * 0.45));
  b.add(MT.rim, K.lathe([[0.2, 0], [rr, 0], [rr, 0.03], [0.2, 0.03], [0.2, 0]], 40).rotateX(Math.PI / 2).translate(0, 0, h * 0.18));
  if (K.hi) for (let i = 0; i < 12; i++) { const a = (i * TAU) / 12; b.add(MT.steel, K.cylZ(0.02, 0.04, 6).translate(0.25 * Math.cos(a), 0.25 * Math.sin(a), h * 0.18 + 0.05)); }
  b.add(MT.steel, K.cylZ(0.008, 0.05, 6).translate(0, rr - 0.04, h * 0.18 + 0.05));
}

/* ======================= бүрэлдэхүүн хэсгүүд (comp): түлхүүр → Bag-д зурах функц ======================= */
function comps(K, MT, D, S) {
  const { r, tw, W, sc, xF, xR, xLip, xE, x0, zt, zin, zb, zr, yD, yH, yc0, xc0, xc1, zc0, zc1, H, Pb, Pm, Pk, Lk, Pz, Zt, Zb, Tc, Lb, Lr, yU, yL, xE0, xE1, yK,
    xT0, xT1, Bw, Bd, Bh, xS, yFt, xN, xTw } = D;
  const C = {}, F = (k, fn) => { C[k] = { fill: fn }; };
  const beam = (b, mt, a, c, h, t, z, rr = 0.02) => { const dx = c[0] - a[0], dy = c[1] - a[1], l = Math.hypot(dx, dy); b.add(mt, K.rbox(l, h, t, rr).rotateZ(Math.atan2(dy, dx))
    .translate((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, z)); };
  const plate = (b, mt, pts, t, z, bev = 0.004) => b.add(mt, K.ext(K.shape(pts), t, bev).translate(0, 0, z));
  const tube = (b, mt, pts, rad, seg = 24) => b.add(mt, K.tube(pts, rad, seg, 6));
  const lamp = (b, p, d) => { b.add(MT.dark, K.rbox(0.08, 0.13, 0.24, 0.02).translate(p[0], p[1], p[2])); b.add(MT.lamp, K.box(0.012, 0.1, 0.2).translate(p[0] + d * 0.044, p[1], p[2]));
    b.add(MT.dark, K.box(0.12, 0.03, 0.05).translate(p[0] - d * 0.05, p[1] - 0.08, p[2])); };
  const fender = (b, x, z, w, a0 = 0.42, a1 = Math.PI - 0.18) => { const o = K.arc(x, r, r + 0.13, a0, a1, 14), i = K.arc(x, r, r + 0.08, a1, a0, 14); plate(b, MT.frame, o.concat(i), w, z, 0.004); };
  function hcyl(b, a, c, rb, rr, ax = "z") {
    const L = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]) || 1, f = 0.56, m = lerp3(a, c, f);
    const e0 = lerp3(a, c, Math.min(0.2, (rb * 1.3) / L)), e1 = lerp3(a, c, 1 - Math.min(0.15, (rr * 2.4) / L));
    b.add(MT.hyd, K.rodG(a, e0, rb * 0.72, rb * 0.72, 14)); b.add(MT.hyd, K.rodG(e0, m, rb, rb, 18));
    b.add(MT.hyd, K.rodG(lerp3(a, c, f - 0.06), m, rb * 1.12, rb * 1.12, 18)); b.add(MT.chrome, K.rodG(m, e1, rr, rr, 14)); b.add(MT.dark, K.rodG(e1, c, rr * 1.3, rr * 1.3, 12));
    const eye = (p, R) => b.add(MT.dark, (ax === "z" ? K.cylZ(R, R * 1.6, 14) : K.cyl(R, R, R * 1.6, 14)).translate(p[0], p[1], p[2]));
    eye(a, rb * 0.95); eye(c, rr * 1.7);
    for (const t of [0.12, f - 0.1]) { const p = lerp3(a, c, t); b.add(MT.steel, K.cyl(0.016, 0.016, rb * 2.4, 8).translate(p[0], p[1], p[2])); }
  }
  function shaft(b, a, c, rad) {
    const L = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]) || 1, k = Math.min(0.3, 0.09 / L);
    b.add(MT.dark, K.rodG(lerp3(a, c, k), lerp3(a, c, 1 - k), rad, rad, 14));
    for (const [p, o] of [[a, c], [c, a]]) { b.add(MT.steel, K.rodG(p, lerp3(p, o, k), rad * 1.9, rad * 1.5, 14)); b.add(MT.steel, K.rodG(lerp3(p, o, k * 0.3), lerp3(p, o, k * 0.6), rad * 2.3, rad * 2.3, 14)); }
  }
  const pod = (b, p, d, s = 1) => { b.add(MT.black, K.rbox(0.16 * s, 0.15 * s, 0.17 * s, 0.03).translate(p[0], p[1], p[2])); b.add(MT.optic, K.cyl(0.075 * s, 0.075 * s, 0.05 * s, 18)
    .translate(p[0], p[1] + 0.02, p[2])); b.add(MT.dark, K.box(0.05, 0.12, 0.05).translate(p[0] - d * 0.08, p[1] - 0.12 * s, p[2])); };
  const cam = (b, p, d) => { b.add(MT.black, K.rbox(0.1, 0.08, 0.09, 0.015).translate(p[0], p[1], p[2])); b.add(MT.optic, K.cylX(0.026, 0.02, 14).translate(p[0] + d * 0.055, p[1], p[2]));
    b.add(MT.black, K.box(0.06, 0.012, 0.1).translate(p[0] + d * 0.04, p[1] + 0.05, p[2])); };

  /* ---- рам ---- */
  F("rframe", (b) => {
    const prof = [[-0.3, r - 0.24 * sc], [xE + 0.3, r - 0.3 * sc], [xE + 0.3, yD], [-0.3, yD]];
    for (const s of [-1, 1]) plate(b, MT.frame, prof, 0.07, s * zr, 0.005);
    b.add(MT.frame, K.box(-0.3 - (xR + r + 0.05), 0.04, 2 * zr + 0.07).translate((-0.3 + xR + r + 0.05) / 2, yD - 0.02, 0));
    b.add(MT.frame, K.box(0.06, yU - yL + 0.32, 2 * zr).translate(-0.3, (yU + yL) / 2, 0));
    for (const y of [yU, yL]) for (const dy of [-0.085, 0.085]) { b.add(MT.frame, K.box(0.34, 0.05, 0.4).translate(-0.15, y + dy, 0)); b.add(MT.frame, K.cyl(0.14 * sc, 0.14 * sc, 0.05, 24).translate(0, y + dy, 0)); }
    for (const s of [-1, 1]) { b.add(MT.frame, K.box(0.22, 0.12, 0.55 * sc - zr + 0.04).translate(-0.95 * sc, r - 0.06, s * (zr + 0.55 * sc) / 2)); b.add(MT.frame, K.cyl(0.09, 0.09, 0.16, 16)
      .translate(-0.95 * sc, r - 0.06, s * 0.55 * sc)); }
    // бүхээгийн ба гидравлик савны консол
    b.add(MT.frame, K.box(xc1 - 0.05 - (xc0 - 0.02), 0.05, W / 2 - 0.02 - zr).translate((xc1 - 0.05 + xc0 - 0.02) / 2, yc0 - 0.085, (W / 2 - 0.02 + zr) / 2));
    b.add(MT.frame, K.box(1.05 * sc, 0.05, W / 2 - 0.04 - zr).translate(xc0 + 0.525 * sc, yc0 - 0.085, -(W / 2 - 0.04 + zr) / 2));
    for (const s of [-1, 1]) for (const x of [xc0 + 0.15, xc0 + 0.85 * sc]) plate(b, MT.frame, [[x - 0.05, yc0 - 0.11], [x + 0.05, yc0 - 0.11], [x + 0.05, r - 0.1]], 0.04, s * (zr + 0.3), 0.002);
    // хойд хэсэг: ёроол, доод хана, эсрэг жин, тавцангийн ирмэг, хаалт хана
    b.add(MT.frame, K.box(xS - xE - 0.3, 0.04, W - 0.06).translate((xS + xE + 0.3) / 2, 0.36, 0));
    const xt = xS - 1.05 * sc;
    for (const s of [-1, 1]) {
      b.add(MT.frame, K.box(xt - xE - 0.3, yD - 0.36, 0.04).translate((xt + xE + 0.3) / 2, (yD + 0.36) / 2, s * (W / 2 - 0.03)));
      b.add(MT.frameD, K.box(xS - xE, 0.04, 0.08).translate((xS + xE) / 2, yD, s * (W / 2 - 0.05)));
      fender(b, xR, s * zt, tw + 0.08, 0.45, Math.PI - 0.2);
      if (K.hi) for (let i = 0; i < 3; i++) b.add(MT.dark, K.rbox(0.22, 0.14, 0.02, 0.02).translate(xE + 0.65 + i * 0.36 * sc, 0.7, s * (W / 2 - 0.005)));
    }
    b.add(MT.frame, K.box(0.05, yD - 0.38, W - 0.1).translate(xS, (yD + 0.38) / 2, 0));
    b.add(MT.frame, K.rbox(0.34, 0.28, W - 0.04, 0.04).translate(xE + 0.17, 0.48, 0));
    b.add(MT.frameD, K.slabZY(-W / 2 + 0.02, 0.62, W / 2 - 0.02, 0.62, 0.03, xE, xE + 0.34));
    b.add(MT.dark, K.cylZ(0.05, 0.36, 12).translate(xE - 0.02, 0.48, 0));
    b.add(MT.dark, K.rbox(0.12, 0.14, 0.3, 0.02).translate(xE - 0.01, 0.48, 0));
    b.add(MT.dark, K.box(0.2, 0.06, 0.4).translate(-0.45, r + 0.04, -0.05));
  });
  F("hood", (b) => {
    const x0h = xE + 0.02, x1h = xS + 0.02, L = x1h - x0h, xm = (x0h + x1h) / 2, zo = W / 2 - 0.03, zi = W / 2 - 0.2;
    b.add(MT.shell, K.box(L, 0.03, 2 * zi).translate(xm, yH, 0));
    for (const s of [-1, 1]) {
      b.add(MT.shell, K.slabZY(s * zi, yH, s * zo, yH - 0.17, 0.03, x0h, x1h));
      b.add(MT.shell, K.box(L, yH - 0.17 - yD, 0.03).translate(xm, (yH - 0.17 + yD) / 2, s * zo));
      for (let i = 0; i < 6; i++) b.add(MT.dark, K.box(0.55 * sc, 0.025, 0.012).translate(xE + 0.45 * sc, yD + 0.12 + i * 0.07 * sc, s * (zo + 0.012)));
      for (const x of [x0h + 0.08, x1h - 0.1]) b.add(MT.frame, K.cyl(0.018, 0.018, 0.14, 8).translate(x, yH + 0.07, s * (zi - 0.05)));
      b.add(MT.frame, K.cylX(0.018, L - 0.15, 8).translate(xm, yH + 0.14, s * (zi - 0.05)));
    }
    b.add(MT.shell, K.box(0.03, yH - yD, W - 0.06).translate(x1h, (yH + yD) / 2, 0));
    for (let i = 0; i < 5; i++) b.add(MT.dark, K.box(0.04, 0.012, W * 0.5).translate(xE + 0.25 + i * 0.09, yH + 0.016, 0));
  });
  F("grille", (b) => {
    const y0 = 0.64, y1 = yH - 0.04, zw = W / 2 - 0.07;
    for (const s of [-1, 1]) b.add(MT.frameD, K.box(0.06, y1 - y0, 0.06).translate(xE + 0.03, (y0 + y1) / 2, s * zw));
    for (const y of [y0, y1]) b.add(MT.frameD, K.box(0.06, 0.05, 2 * zw).translate(xE + 0.03, y, 0));
    const n = Math.max(6, Math.round((y1 - y0) / 0.07));
    for (let i = 1; i < n; i++) b.add(MT.dark, K.box(0.05, 0.025, 2 * zw - 0.04).rotateZ(-0.5).translate(xE + 0.03, y0 + ((y1 - y0) * i) / n, 0));
  });
  F("fframe", (b) => {
    const prof = [[0.25, r - 0.22 * sc], [xN - 0.1, r - 0.3 * sc], [xN, r - 0.2 * sc], [xN, r + 0.28 * sc], [xTw, yFt], [0.25, yFt]];
    for (const s of [-1, 1]) plate(b, MT.frame, prof, 0.07, s * zr, 0.005);
    b.add(MT.frame, K.box(xN - 0.35, 0.05, 2 * zr).translate((xN + 0.15) / 2, r - 0.25 * sc, 0));
    b.add(MT.frame, K.box(xTw - 0.25, 0.04, 2 * zr + 0.07).translate((xTw + 0.25) / 2, yFt - 0.02, 0));
    b.add(MT.frame, K.rbox(0.08, 0.5 * sc, 2 * zr + 0.07, 0.02).translate(xN - 0.03, r + 0.04, 0));
    b.add(MT.frame, K.box(0.06, yU - yL + 0.1, 2 * zr).translate(0.27, (yU + yL) / 2, 0));
    for (const y of [yU, yL]) { b.add(MT.frame, K.box(0.3, 0.07, 0.34).translate(0.13, y, 0)); b.add(MT.frame, K.cyl(0.14 * sc, 0.14 * sc, 0.07, 24).translate(0, y, 0)); }
    // сумны тулгуур цамхаг (чих хоёр тал), хазайлгах цилиндрийн тулгуур
    const tw0 = [[xTw, yFt - 0.05], [xF - 0.1, r + 0.28 * sc], [Pb[0] + 0.22 * sc, Pb[1] + 0.02], [Pb[0] - 0.1 * sc, Pb[1] + 0.17 * sc], [Pb[0] - 0.34 * sc, Pb[1]]];
    for (const s of [-1, 1]) {
      for (const dz of [-0.09, 0.09]) plate(b, MT.frame, tw0, 0.05, s * zb + dz, 0.004);
      b.add(MT.frame, K.box(0.75 * sc, 0.05, zb + 0.09 - zr).translate(xF - 0.55 * sc, yFt - 0.02, s * (zr + zb + 0.09) / 2));
      b.add(MT.frame, K.cylZ(0.11 * sc, 0.28, 20).translate(Pb[0], Pb[1], s * zb));
      // өргөх цилиндрийн доод тулгуур
      plate(b, MT.frame, [[Lb[0] - 0.16, Lb[1] - 0.06], [Lb[0] + 0.16, Lb[1] - 0.06], [Lb[0] + 0.3, r - 0.2 * sc], [Lb[0] - 0.3, r - 0.2 * sc]], 0.05, s * (zb + 0.1), 0.003);
      b.add(MT.frame, K.box(0.5, 0.05, zb + 0.12 - zr).translate(Lb[0], r - 0.22 * sc, s * (zr + zb + 0.12) / 2));
      // жолооны цилиндрийн урд чих
      b.add(MT.frame, K.box(0.2, 0.12, 0.5 * sc - zr + 0.05).translate(0.75 * sc, r - 0.06, s * (zr + 0.5 * sc) / 2));
      b.add(MT.frame, K.cyl(0.085, 0.085, 0.16, 16).translate(0.75 * sc, r - 0.06, s * 0.5 * sc));
      // урд хаалт
      fender(b, xF, s * zt, tw + 0.08, 0.2, Math.PI - 0.35);
      plate(b, MT.frame, [[xF - 0.15, yFt - 0.05], [xF + 0.15, yFt - 0.05], [xF + 0.06, 2 * r + 0.08], [xF - 0.06, 2 * r + 0.08]], 0.04, s * (zt - tw / 2 - 0.02), 0.003);
    }
    for (const dz of [-0.11, 0.11]) plate(b, MT.frame, [[Tc[0] - 0.28 * sc, yFt - 0.02], [Tc[0] + 0.32 * sc, yFt - 0.02], [Tc[0] + 0.1 * sc, Tc[1] + 0.09], [Tc[0] - 0.12 * sc, Tc[1] + 0.09]], 0.04, dz, 0.003);
    b.add(MT.steel, K.cylZ(0.04, 0.32, 10).translate(Tc[0], Tc[1], 0));
  });
  F("hinge_u", (b) => { b.add(MT.steel, K.cyl(0.065 * sc, 0.065 * sc, 0.36, 18).translate(0, yU, 0)); b.add(MT.dark, K.rbox(0.2, 0.025, 0.16, 0.01).translate(0.04, yU + 0.19, 0));
    for (const z of [-0.05, 0.05]) b.add(MT.steel, K.cyl(0.018, 0.018, 0.03, 6).translate(0.09, yU + 0.21, z)); });
  F("hinge_l", (b) => { b.add(MT.steel, K.cyl(0.065 * sc, 0.065 * sc, 0.36, 18).translate(0, yL, 0)); b.add(MT.dark, K.rbox(0.2, 0.025, 0.16, 0.01).translate(0.04, yL - 0.19, 0));
    for (const z of [-0.05, 0.05]) b.add(MT.steel, K.cyl(0.018, 0.018, 0.03, 6).translate(0.09, yL - 0.21, z)); });

  /* ---- явах анги: гүүр, захын редуктор ---- */
  function axleInto(b, x, rear) {
    const ze = zt - tw / 2 - 0.05;
    b.add(MT.iron, K.cylZ(0.15 * sc, 2 * ze, 24).translate(x, r, 0));
    for (const s of [-1, 1]) { b.add(MT.iron, K.cylZ(0.21 * sc, 0.07, 24).translate(x, r, s * (ze - 0.04))); b.add(MT.iron, K.rodG([x, r, s * 0.25 * sc], [x, r, s * 0.55 * sc], 0.22 * sc, 0.15 * sc, 20)); }
    b.add(MT.iron, K.sphere(0.3 * sc, 22, 16).scale(1, 1, 0.8).translate(x, r, 0));
    b.add(MT.iron, K.cylX(0.12 * sc, 0.38 * sc, 18).translate(x - 0.25 * sc, r, 0));
    b.add(MT.steel, K.cylX(0.14 * sc, 0.04, 18).translate(x - 0.44 * sc, r, 0));
    if (!rear) for (const s of [-1, 1]) b.add(MT.iron, K.box(0.42 * sc, 0.12, 0.22).translate(x, r + 0.17 * sc, s * zr));
    else { b.add(MT.iron, K.rbox(0.7 * sc, 0.14, 0.5 * sc, 0.03).translate(x, r + 0.24 * sc, 0)); for (const s of [-1, 1]) b.add(MT.steel, K.cylX(0.11 * sc, 0.16, 16).translate(x + s * 0.42 * sc, r + 0.24 * sc, 0)); }
    b.add(MT.steel, K.cylZ(0.03, 0.04, 8).translate(x + 0.12, r - 0.2 * sc, 0.2 * sc));
  }
  F("axle_f", (b) => axleInto(b, xF, false));
  F("axle_r", (b) => axleInto(b, xR, true));
  const hub = (b, x, s) => {
    const m = K.mat([x, r, s * zt], [0, s > 0 ? 0 : Math.PI, 0]), h = tw / 2, R = 0.27 * sc;
    b.add(MT.iron, K.lathe([[0.15 * sc, -h - 0.04], [R, -h + 0.06], [R, h * 0.14], [R * 0.82, h * 0.18 + 0.05], [0.001, h * 0.18 + 0.07]], 32).rotateX(Math.PI / 2), m);
    b.add(MT.engD, K.cylZ(R + 0.035, 0.1, 28).translate(0, 0, -h * 0.55), m);
    if (K.hi) for (let i = 0; i < 8; i++) { const a = (i * TAU) / 8; b.add(MT.steel, K.cylZ(0.014, 0.03, 6).translate(R * 0.66 * Math.cos(a), R * 0.66 * Math.sin(a), h * 0.18 + 0.05), m); }
    b.add(MT.steel, K.cylZ(0.03, 0.03, 10).translate(0, -R * 0.5, h * 0.18 + 0.06), m);
  };
  F("hub1", (b) => hub(b, xF, 1)); F("hub2", (b) => hub(b, xF, -1)); F("hub3", (b) => hub(b, xR, 1)); F("hub4", (b) => hub(b, xR, -1));

  /* ---- хөдөлгүүр ба туслах систем ---- */
  const eL = xE1 - xE0, exc = (xE0 + xE1) / 2, ew = 0.55 * sc;
  F("eng", (b) => {
    b.add(MT.eng, K.rbox(eL * 0.92, 0.46 * sc, ew, 0.03).translate(exc + eL * 0.02, yK + 0.18 * sc, 0));
    b.add(MT.eng, K.rbox(eL * 0.86, 0.14 * sc, ew * 0.86, 0.03).translate(exc + eL * 0.03, yK + 0.48 * sc, 0));
    b.add(MT.engD, K.rbox(eL * 0.82, 0.08 * sc, ew * 0.6, 0.03).translate(exc + eL * 0.03, yK + 0.59 * sc, 0));
    b.add(MT.engD, K.rbox(eL * 0.7, 0.22 * sc, ew * 0.78, 0.03).translate(exc + eL * 0.06, yK - 0.15 * sc, 0));
    b.add(MT.engD, K.rbox(0.08, 0.5 * sc, ew * 0.95, 0.02).translate(xE0 + 0.02, yK + 0.15 * sc, 0));
    b.add(MT.steel, K.cylX(0.14 * sc, 0.06, 28).translate(xE0 - 0.04, yK + 0.02, 0));
    b.add(MT.engD, K.cylX(0.09 * sc, 0.05, 24).translate(xE0 - 0.04, yK + 0.3 * sc, 0.12 * sc));
    b.add(MT.rubber, K.torus(0.12 * sc, 0.012, 4, 24).rotateY(Math.PI / 2).translate(xE0 - 0.04, yK + 0.15 * sc, 0.06 * sc));
    b.add(MT.engD, K.lathe([[0.2 * sc, 0], [0.34 * sc, 0.02], [0.36 * sc, 0.14 * sc], [0.22 * sc, 0.16 * sc]], 32).rotateZ(-Math.PI / 2).translate(xE1 - 0.14 * sc, yK, 0));
    b.add(MT.iron, K.rbox(eL * 0.75, 0.09 * sc, 0.1, 0.02).translate(exc, yK + 0.4 * sc, -ew / 2 - 0.05));
    for (let i = 0; i < 6; i++) b.add(MT.iron, K.box(0.06, 0.07, 0.08).translate(xE0 + 0.15 * sc + i * eL * 0.13, yK + 0.4 * sc, -ew / 2 - 0.0));
    b.add(MT.engD, K.rbox(eL * 0.75, 0.1 * sc, 0.1, 0.02).translate(exc, yK + 0.42 * sc, ew / 2 + 0.04));
    b.add(MT.steel, K.cylX(0.016, eL * 0.7, 8).translate(exc, yK + 0.55 * sc, ew * 0.26));
    for (let i = 0; i < 6; i++) b.add(MT.steel, K.cyl(0.014, 0.014, 0.06, 6).translate(xE0 + 0.15 * sc + i * eL * 0.13, yK + 0.6 * sc, ew * 0.2));
    b.add(MT.filt, K.cyl(0.06 * sc, 0.06 * sc, 0.2 * sc, 16).translate(exc + 0.2, yK - 0.02, ew / 2 + 0.06));
    b.add(MT.engD, K.rbox(0.22 * sc, 0.18 * sc, 0.12, 0.02).translate(exc - 0.15, yK + 0.05, ew / 2 + 0.05));
    for (const x of [xE0 + 0.12, xE1 - 0.2]) b.add(MT.steel, K.torus(0.04, 0.01, 6, 12).translate(x, yK + 0.68 * sc, 0));
  });
  F("turbo", (b) => {
    const x = xE1 - 0.28 * sc, y = yK + 0.55 * sc, z = -0.38 * sc;
    b.add(MT.iron, K.cylZ(0.11 * sc, 0.1, 24).translate(x, y, z)); b.add(MT.alu, K.cylZ(0.1 * sc, 0.09, 24).translate(x, y, z + 0.13));
    b.add(MT.steel, K.cylZ(0.045, 0.06, 12).translate(x, y, z + 0.065)); b.add(MT.iron, K.rodG([x, y - 0.1 * sc, z], [x, yK + 0.42 * sc, -ew / 2 - 0.05], 0.045));
    b.add(MT.alu, K.cylX(0.045, 0.12, 12).translate(x - 0.1, y + 0.06, z + 0.13)); b.add(MT.iron, K.cylX(0.06, 0.1, 12).translate(x - 0.1, y, z - 0.02));
  });
  const dR = 0.19 * sc, dX0 = xE0 + 0.04, dX1 = xE0 + 0.04 + 0.75 * sc, dY = yK + 0.45 * sc + dR + 0.04, dZ = -0.42 * sc;
  F("dpf", (b) => {
    b.add(MT.steel, K.cylX(dR, dX1 - dX0 - 0.16, 28).translate((dX0 + dX1) / 2, dY, dZ));
    for (const [x, s] of [[dX0 + 0.04, -1], [dX1 - 0.04, 1]]) b.add(MT.steel, K.cyl(dR, dR * 0.35, 0.1, 24).rotateZ((-s * Math.PI) / 2).translate(x, dY, dZ));
    for (const x of [dX0 + 0.2, dX1 - 0.2]) b.add(MT.dark, K.torus(dR + 0.006, 0.012, 4, 28).rotateY(Math.PI / 2).translate(x, dY, dZ));
    for (const x of [dX0 + 0.25, dX1 - 0.25]) b.add(MT.dark, K.box(0.05, dY - yK - 0.4 * sc, 0.05).translate(x, (dY + yK + 0.4 * sc) / 2 - dR / 2, dZ));
    b.add(MT.iron, K.tube([[xE1 - 0.28 * sc, yK + 0.55 * sc, -0.4 * sc], [xE1 - 0.36 * sc, yK + 0.62 * sc, -0.42 * sc], [dX1 + 0.04, dY, dZ]], 0.05 * sc, 14, 8));
    b.add(MT.cable, K.cylX(0.01, 0.5, 6).translate((dX0 + dX1) / 2, dY + dR + 0.01, dZ));
  });
  F("expipe", (b) => {
    const p0 = [dX0 - 0.02, dY, dZ];
    if (S.exh === "stack") {
      b.add(MT.iron, K.tube([p0, [dX0 - 0.1, dY + 0.05, dZ], [dX0 - 0.1, yH, dZ - 0.05]], 0.06 * sc, 12, 8));
      b.add(MT.iron, K.cyl(0.065 * sc, 0.065 * sc, 0.5, 18).translate(dX0 - 0.1, yH + 0.25, dZ - 0.05));
      b.add(MT.iron, K.cyl(0.075 * sc, 0.075 * sc, 0.06, 18).translate(dX0 - 0.1, yH + 0.03, dZ - 0.05));
      b.add(MT.dark, K.box(0.16, 0.012, 0.13).rotateZ(0.5).translate(dX0 - 0.07, yH + 0.52, dZ - 0.05));
    } else if (S.exh === "muffler") {
      const y = yH + 0.2, x = dX0 + 0.3;
      b.add(MT.iron, K.tube([p0, [dX0 - 0.08, dY + 0.05, dZ], [dX0 - 0.08, y, dZ]], 0.055 * sc, 12, 8));
      b.add(MT.steel, K.cylX(0.15 * sc, 0.75 * sc, 24).translate(x, y, dZ));
      b.add(MT.alu, K.cyl(0.17 * sc, 0.17 * sc, 0.55 * sc, 24, true).rotateZ(-Math.PI / 2).translate(x, y + 0.02, dZ));
      for (let i = 0; i < 6; i++) b.add(MT.dark, K.torus(0.172 * sc, 0.006, 3, 24, Math.PI).rotateY(Math.PI / 2).translate(x - 0.24 * sc + i * 0.1 * sc, y + 0.02, dZ));
      b.add(MT.iron, K.tube([[x + 0.37 * sc, y, dZ], [x + 0.5 * sc, y + 0.02, dZ], [x + 0.62 * sc, y + 0.1, dZ - 0.05]], 0.05 * sc, 10, 8));
      for (const xx of [x - 0.25 * sc, x + 0.25 * sc]) b.add(MT.dark, K.box(0.05, 0.18, 0.06).translate(xx, yH + 0.07, dZ));
    } else {
      b.add(MT.iron, K.tube([p0, [dX0 - 0.09, dY + 0.06, dZ], [dX0 - 0.09, yH + 0.1, dZ], [dX0 - 0.2, yH + 0.2, dZ]], 0.055 * sc, 14, 8));
      b.add(MT.iron, K.cyl(0.075 * sc, 0.075 * sc, 0.05, 18).translate(dX0 - 0.09, yH + 0.02, dZ));
    }
  });
  const acX = xE + 1.45 * sc, acY = yH + 0.2 * sc, acZ = W / 2 - 0.45, acR = 0.17 * sc, acL = 0.72 * sc;
  F("aircl", (b) => {
    b.add(MT.dark, K.cylX(acR, acL, 28).translate(acX, acY, acZ));
    b.add(MT.black, K.cylX(acR + 0.008, 0.06, 28).translate(acX - acL / 2 + 0.03, acY, acZ));
    for (const s of [-1, 1]) { b.add(MT.steel, K.torus(acR + 0.008, 0.008, 4, 28).rotateY(Math.PI / 2).translate(acX + s * acL * 0.28, acY, acZ));
      b.add(MT.dark, K.box(0.05, acY - yH - acR * 0.6, 0.18).translate(acX + s * acL * 0.28, (acY - acR * 0.6 + yH) / 2, acZ)); }
    b.add(MT.dark, K.cyl(0.06, 0.06, 0.12, 14).translate(acX - acL * 0.2, acY + acR + 0.06, acZ));
    b.add(MT.filt, K.cyl(0.09, 0.07, 0.08, 18).translate(acX - acL * 0.2, acY + acR + 0.16, acZ));
    b.add(MT.rubber, K.cyl(0.03, 0.04, 0.06, 10).translate(acX - acL * 0.35, acY - acR - 0.02, acZ));
    if (S.snork) { b.add(MT.dark, K.cyl(0.07, 0.07, 0.5, 16).translate(acX + acL * 0.2, acY + acR + 0.25, acZ)); b.add(MT.dark, K.cyl(0.12, 0.09, 0.1, 18).translate(acX + acL * 0.2, acY + acR + 0.55, acZ)); }
  });
  F("intake", (b) => {
    const tx = xE1 - 0.28 * sc, ty = yK + 0.55 * sc;
    b.add(MT.black, K.tube([[acX + acL / 2, acY, acZ], [acX + acL / 2 + 0.12, acY - 0.04, acZ - 0.08], [acX + acL / 2 + 0.15, yH - 0.1, acZ - 0.25],
      [tx - 0.05, ty + 0.12, 0.05], [tx, ty, -0.25 * sc]], 0.065 * sc, 30, 10));
    b.add(MT.alu, K.tube([[tx - 0.1, ty + 0.06, -0.25 * sc], [tx - 0.35, ty + 0.25 * sc, 0.0], [xE + 0.55, yH - 0.25, 0.35 * W / 2], [xE + 0.42, yH - 0.2, 0.4 * W / 2]], 0.05 * sc, 24, 8));
    b.add(MT.alu, K.tube([[xE + 0.42, 0.95, 0.42 * W / 2], [xE + 0.55, 0.95, 0.4 * W / 2], [xE0 + 0.1, yK + 0.42 * sc, ew / 2 + 0.1], [exc, yK + 0.42 * sc, ew / 2 + 0.1]], 0.05 * sc, 24, 8));
    for (const p of [[acX + acL / 2 + 0.05, acY, acZ], [tx - 0.02, ty + 0.03, -0.24 * sc]]) b.add(MT.steel, K.torus(0.07 * sc, 0.008, 4, 16).translate(p[0], p[1], p[2]));
  });
  const rX = xE + 0.26, rY0 = 0.66, rY1 = yH - 0.1, rZ = W / 2 - 0.3;
  F("rad", (b) => {
    b.add(MT.cool, K.box(0.14, rY1 - rY0 - 0.16, 2 * rZ - 0.08).translate(rX, (rY0 + rY1) / 2, 0));
    if (K.hi) for (let i = 0; i < 14; i++) b.add(MT.engD, K.box(0.145, 0.008, 2 * rZ - 0.1).translate(rX, rY0 + 0.1 + ((rY1 - rY0 - 0.2) * i) / 13, 0));
    for (const y of [rY0 + 0.04, rY1 - 0.04]) b.add(MT.engD, K.rbox(0.18, 0.09, 2 * rZ, 0.02).translate(rX, y, 0));
    for (const s of [-1, 1]) b.add(MT.engD, K.box(0.18, rY1 - rY0, 0.05).translate(rX, (rY0 + rY1) / 2, s * rZ));
    b.add(MT.hyd, K.box(0.12, 0.16, 2 * rZ - 0.1).translate(rX, rY0 + 0.16, 0));
    b.add(MT.steel, K.cyl(0.04, 0.04, 0.06, 12).translate(rX, rY1 + 0.03, rZ - 0.2));
    b.add(MT.cHose, K.tube([[rX + 0.08, rY1 - 0.08, -rZ * 0.5], [xE + 0.55, rY1 - 0.06, -rZ * 0.4], [xE0 - 0.05, yK + 0.5 * sc, -0.1], [xE0 + 0.05, yK + 0.5 * sc, -0.08]], 0.045 * sc, 20, 8));
    b.add(MT.cHose, K.tube([[rX + 0.08, rY0 + 0.1, -rZ * 0.4], [xE + 0.55, rY0 + 0.05, -rZ * 0.3], [xE0 - 0.05, yK - 0.05, -0.12], [xE0 + 0.02, yK + 0.05, -0.1]], 0.045 * sc, 20, 8));
    b.add(MT.hose, K.tube([[rX + 0.08, rY0 + 0.16, rZ * 0.6], [xE + 0.7, rY0 + 0.1, rZ * 0.7], [xT0, r - 0.1, 0.3 * sc]], 0.025, 16, 6));
  });
  const fX = xE + 0.52, fY = (rY0 + rY1) / 2, Rf = Math.min(0.5 * sc, (rY1 - rY0) / 2 - 0.03);
  F("fan", (b) => {
    b.add(MT.engD, K.lathe([[Rf + 0.03, -0.09], [Rf + 0.06, -0.09], [Rf + 0.06, 0.06], [Rf + 0.03, 0.06], [Rf + 0.03, -0.09]], 40).rotateZ(-Math.PI / 2).translate(fX, fY, 0));
    b.add(MT.engD, K.box(0.04, rY1 - rY0 - 0.04, 2 * Rf + 0.2).translate(fX - 0.1, fY, 0).translate(0, 0, 0));
    b.add(MT.iron, K.cylX(0.08, 0.1, 16).translate(fX, fY, 0));
    for (let i = 0; i < 7; i++) b.add(MT.black, K.box(0.03, Rf * 0.86, 0.16 * sc).translate(0, Rf * 0.5, 0).rotateY(0.45).rotateX((i * TAU) / 7).translate(fX, fY, 0));
    b.add(MT.hyd, K.cylX(0.07 * sc, 0.16, 16).translate(fX + 0.12, fY, 0));
    for (const s of [-1, 1]) b.add(MT.hyd, K.box(0.04, 0.05, Rf * 0.95).translate(fX + 0.12, fY + s * 0.04, s * Rf * 0.48));
    b.add(MT.hose, K.tube([[fX + 0.2, fY, 0.05], [fX + 0.4, fY - 0.2, 0.15], [xT0 + 0.2, yK + 0.45 * sc, 0.2 * sc]], 0.02, 16, 6));
  });
  const ftX0 = xS - 1.05 * sc, ftX1 = xS - 0.04, ftZ0 = -W / 2 + 0.03, ftZ1 = -W / 2 + 0.55 * sc;
  F("ftank", (b) => {
    b.add(MT.fuel, K.rbox(ftX1 - ftX0, yD + 0.1 - 0.42, ftZ1 - ftZ0, 0.04).translate((ftX0 + ftX1) / 2, (yD + 0.1 + 0.42) / 2, (ftZ0 + ftZ1) / 2));
    b.add(MT.dark, K.cyl(0.05, 0.05, 0.12, 14).translate(ftX0 + 0.2, yD + 0.16, (ftZ0 + ftZ1) / 2));
    b.add(MT.black, K.cyl(0.065, 0.065, 0.04, 16).translate(ftX0 + 0.2, yD + 0.23, (ftZ0 + ftZ1) / 2));
    b.add(MT.glass, K.box(0.04, 0.3, 0.012).translate(ftX1 - 0.25, (yD + 0.42) / 2 + 0.05, ftZ0 - 0.005));
    for (const x of [ftX0 + 0.15, ftX1 - 0.15]) b.add(MT.dark, K.box(0.05, yD + 0.12 - 0.4, 0.012).translate(x, (yD + 0.52) / 2, ftZ0 - 0.008));
    b.add(MT.steel, K.cylZ(0.02, 0.03, 8).translate(ftX0 + 0.3, 0.46, ftZ0 - 0.01));
  });
  F("fsep", (b) => {
    const p = [xE0 + 0.45 * sc, yK + 0.05, -ew / 2 - 0.2];
    b.add(MT.dark, K.box(0.18, 0.04, 0.16).translate(p[0], p[1] + 0.2, p[2]));
    b.add(MT.fuel, K.cyl(0.06 * sc, 0.06 * sc, 0.22 * sc, 16).translate(p[0] - 0.04, p[1] + 0.06, p[2]));
    b.add(MT.glass, K.cyl(0.055 * sc, 0.045 * sc, 0.08, 14).translate(p[0] - 0.04, p[1] - 0.09 * sc, p[2]));
    b.add(MT.fuel, K.cyl(0.05 * sc, 0.05 * sc, 0.18 * sc, 16).translate(p[0] + 0.06, p[1] + 0.08, p[2]));
    b.add(MT.fLine, K.tube([[(ftX0 + ftX1) / 2, 0.5, ftZ1], [ftX0 - 0.1, 0.55, ftZ1 + 0.15], [p[0] + 0.2, p[1] - 0.05, p[2] - 0.05], [p[0] - 0.04, p[1] + 0.17, p[2]]], 0.014, 24, 6));
    b.add(MT.fLine, K.tube([[p[0] + 0.06, p[1] + 0.18, p[2]], [p[0] + 0.15, yK + 0.4 * sc, -ew / 2 - 0.08], [exc, yK + 0.55 * sc, -ew * 0.15], [exc + 0.3, yK + 0.56 * sc, ew * 0.2]], 0.012, 24, 6));
  });
  const mnt = (b, x) => { for (const s of [-1, 1]) { b.add(MT.dark, K.box(0.16, 0.06, zr - ew / 2 - 0.02).translate(x, yK + 0.02, s * (zr + ew / 2) / 2 - s * 0.02));
    b.add(MT.rubber, K.cyl(0.06, 0.06, 0.08, 16).translate(x, yK - 0.05, s * (zr - 0.08))); b.add(MT.dark, K.box(0.16, 0.04, 0.14).translate(x, yK - 0.11, s * (zr - 0.07))); } };
  F("mnt1", (b) => mnt(b, xE0 + 0.15)); F("mnt2", (b) => mnt(b, xE1 - 0.2 * sc));

  /* ---- дамжуулга ---- */
  F("tc", (b) => {
    b.add(MT.eng, K.lathe([[0.3 * sc, 0], [0.36 * sc, 0.04], [0.36 * sc, xT0 - xE1 - 0.05], [0.26 * sc, xT0 - xE1]], 32).rotateZ(-Math.PI / 2).translate(xE1, yK, 0));
    if (K.hi) for (let i = 0; i < 10; i++) { const a = (i * TAU) / 10; b.add(MT.steel, K.cylX(0.012, 0.03, 6).translate(xE1 + 0.03, yK + 0.34 * sc * Math.cos(a), 0.34 * sc * Math.sin(a))); }
    b.add(MT.steel, K.cyl(0.02, 0.02, 0.12, 8).translate(xE1 + 0.15 * sc, yK + 0.38 * sc, 0.12));
  });
  F("trans", (b) => {
    const xm = (xT0 + xT1) / 2, l = xT1 - xT0;
    b.add(MT.eng, K.rbox(l, 0.6 * sc, 0.66 * sc, 0.04).translate(xm, yK + 0.04, 0));
    b.add(MT.eng, K.rbox(0.4 * sc, yK - r + 0.32 * sc, 0.5 * sc, 0.03).translate(xT1 - 0.22 * sc, (yK - 0.26 * sc + r - 0.14) / 2, 0));
    b.add(MT.steel, K.cylX(0.1 * sc, 0.06, 18).translate(xT1 + 0.01, r - 0.02, 0));
    b.add(MT.steel, K.cylX(0.09 * sc, 0.06, 18).translate(xT1 + 0.01, yK + 0.26 * sc, -0.28 * sc));
    b.add(MT.engD, K.rbox(0.3 * sc, 0.1, 0.3 * sc, 0.02).translate(xm - 0.05, yK + 0.38 * sc, -0.12 * sc));
    b.add(MT.filt, K.cyl(0.06, 0.06, 0.2, 14).rotateX(Math.PI / 2).translate(xm, yK - 0.08, 0.38 * sc));
    b.add(MT.steel, K.cyl(0.012, 0.012, 0.3, 6).translate(xT0 + 0.1, yK + 0.45 * sc, 0.25 * sc));
  });
  F("pump", (b) => {
    const x = xT0 + 0.25 * sc, y = yK + 0.42 * sc, z = 0.16 * sc;
    b.add(MT.hyd, K.rbox(0.12, 0.2, 0.2, 0.02).translate(x - 0.12, y, z)); b.add(MT.hyd, K.cylX(0.1 * sc, 0.3 * sc, 18).translate(x + 0.06, y, z));
    b.add(MT.hyd, K.cylX(0.08 * sc, 0.18 * sc, 18).translate(x + 0.28 * sc, y, z)); b.add(MT.steel, K.cyl(0.035, 0.035, 0.08, 10).translate(x + 0.05, y + 0.12, z));
  });
  F("pbrake", (b) => {
    const x = xT1 + 0.06;
    b.add(MT.steel, K.cylX(0.17 * sc, 0.025, 28).translate(x, r - 0.02, 0));
    b.add(MT.red, K.rbox(0.08, 0.12, 0.16, 0.02).translate(x, r - 0.02 + 0.15 * sc, 0));
    b.add(MT.hose, K.tube([[x, r + 0.2 * sc, 0.05], [x - 0.15, yK + 0.2, 0.2], [xT0 + 0.2, yK + 0.3 * sc, 0.3 * sc]], 0.012, 12, 6));
  });
  const brg = [-0.45, r + 0.04, -0.05], pF = [xF - 0.44 * sc, r, 0], pR = [xR - 0.44 * sc, r, 0];
  F("shaft_f", (b) => shaft(b, brg, pF, 0.05 * sc));
  F("shaft_m", (b) => { shaft(b, [xT1 + 0.04, yK + 0.26 * sc, -0.28 * sc], brg, 0.05 * sc); b.add(MT.dark, K.rbox(0.12, 0.16, 0.22, 0.02).translate(brg[0] - 0.08, brg[1], brg[2])); });
  F("shaft_r", (b) => shaft(b, [xT1 + 0.09, r - 0.02, 0], pR, 0.055 * sc));

  /* ---- гидравлик ---- */
  const htX0 = xc0 + 0.05, htX1 = xc0 + 1.0 * sc, htZ0 = -W / 2 + 0.06, htZ1 = -zr - 0.03, htY0 = yc0 - 0.04, htY1 = yD + 0.42 * sc;
  F("htank", (b) => {
    b.add(MT.hydT, K.rbox(htX1 - htX0, htY1 - htY0, htZ1 - htZ0, 0.04).translate((htX0 + htX1) / 2, (htY0 + htY1) / 2, (htZ0 + htZ1) / 2));
    b.add(MT.glass, K.box(0.05, 0.28, 0.012).translate(htX0 + 0.25, (htY0 + htY1) / 2, htZ0 - 0.005));
    b.add(MT.hyd, K.box(0.03, 0.22, 0.014).translate(htX0 + 0.25, (htY0 + htY1) / 2 - 0.02, htZ0 - 0.004));
    b.add(MT.dark, K.cyl(0.04, 0.04, 0.1, 12).translate(htX1 - 0.2, htY1 + 0.05, (htZ0 + htZ1) / 2));
    b.add(MT.dark, K.cyl(0.07, 0.06, 0.06, 14).translate(htX1 - 0.2, htY1 + 0.12, (htZ0 + htZ1) / 2));
    b.add(MT.steel, K.cylZ(0.025, 0.04, 8).translate(htX0 + 0.12, htY0 + 0.06, htZ0 - 0.01));
  });
  F("hfilt", (b) => { const p = [htX0 + 0.32, htY1, (htZ0 + htZ1) / 2 + 0.1]; b.add(MT.dark, K.cyl(0.1, 0.1, 0.03, 18).translate(p[0], p[1] + 0.015, p[2]));
    b.add(MT.hyd, K.cyl(0.08, 0.08, 0.2, 18).translate(p[0], p[1] + 0.13, p[2])); b.add(MT.dark, K.cyl(0.085, 0.085, 0.04, 18).translate(p[0], p[1] + 0.25, p[2]));
    b.add(MT.red, K.cyl(0.02, 0.02, 0.04, 8).translate(p[0] + 0.06, p[1] + 0.28, p[2])); });
  const mvX = (0.3 + xTw) / 2 + 0.04, mvY = yFt + 0.12, mvZ = 0.05;
  F("mcv", (b) => {
    b.add(MT.hyd, K.rbox(0.42 * sc, 0.22, 0.34, 0.02).translate(mvX, mvY, mvZ));
    for (let i = 0; i < 3; i++) { const x = mvX - 0.13 * sc + i * 0.13 * sc; b.add(MT.engD, K.box(0.02, 0.24, 0.36).translate(x + 0.06 * sc, mvY, mvZ));
      for (const s of [-1, 1]) b.add(MT.chrome, K.cylZ(0.025, 0.07, 10).translate(x, mvY + 0.03, mvZ + s * 0.2)); }
    b.add(MT.dark, K.box(0.38 * sc, 0.04, 0.3).translate(mvX, yFt + 0.0, mvZ));
  });
  F("svalve", (b) => { const p = [-0.62, r + 0.2, 0.24 * sc]; b.add(MT.hyd, K.rbox(0.18, 0.14, 0.16, 0.02).translate(p[0], p[1], p[2])); b.add(MT.hyd, K.cylX(0.05, 0.1, 12).translate(p[0] + 0.12, p[1], p[2]));
    b.add(MT.dark, K.box(0.2, 0.03, 0.04).translate(p[0], p[1] - 0.09, zr - 0.05)); });
  const acc = (b, z) => { b.add(MT.hyd, K.cyl(0.075, 0.075, 0.3, 18).translate(-0.4, yD + 0.17, z)); b.add(MT.hyd, K.sphere(0.075, 16, 10).scale(1, 0.6, 1).translate(-0.4, yD + 0.32, z));
    b.add(MT.steel, K.cyl(0.02, 0.02, 0.05, 8).translate(-0.4, yD + 0.37, z)); b.add(MT.dark, K.box(0.16, 0.03, 0.04).translate(-0.4, yD + 0.12, z)); };
  F("acc1", (b) => acc(b, -0.32)); F("acc2", (b) => acc(b, -0.13));
  const cylL = (s) => [[Lb[0], Lb[1], s * zb], [Lr[0], Lr[1], s * zb]];
  F("lcyl1", (b) => hcyl(b, ...cylL(1), 0.1 * sc, 0.06 * sc)); F("lcyl2", (b) => hcyl(b, ...cylL(-1), 0.1 * sc, 0.06 * sc));
  F("tcyl", (b) => hcyl(b, [Tc[0], Tc[1], 0], [Zt[0], Zt[1], 0], 0.11 * sc, 0.065 * sc));
  const sE = (s) => [[-0.95 * sc, r - 0.06, s * 0.55 * sc], [0.75 * sc, r - 0.06, s * 0.5 * sc]];
  F("scyl1", (b) => hcyl(b, ...sE(1), 0.075 * sc, 0.045 * sc, "y")); F("scyl2", (b) => hcyl(b, ...sE(-1), 0.075 * sc, 0.045 * sc, "y"));
  const pumpP = [xT0 + 0.3 * sc, yK + 0.55 * sc, 0.16 * sc], hR = [-0.38, r + 0.16, 0.26], hF = [0.38, r + 0.16, 0.26];
  F("hose_p", (b) => {
    for (const [dz, dy] of [[0, 0], [0.05, 0.02], [-0.05, 0.03]]) tube(b, MT.hose, [[pumpP[0], pumpP[1] + dy, pumpP[2] + dz], [xT1, yD - 0.1 + dy, 0.25 + dz], [xR, yD - 0.08 + dy, 0.3 + dz],
      [hR[0] - 0.2, hR[1] + dy, hR[2] + dz], [hR[0], hR[1] + dy, hR[2] + dz]], 0.022, 30);
    tube(b, MT.hose, [[(htX0 + htX1) / 2, htY0 + 0.05, htZ1 - 0.05], [xc0 - 0.2, r, -0.2], [xT1 - 0.1, r + 0.1, 0.0], [pumpP[0] - 0.1, pumpP[1] - 0.15, pumpP[2]]], 0.04, 30);
    tube(b, MT.hose, [[-0.62 + 0.1, r + 0.2, 0.24 * sc], [-0.5, r + 0.1, 0.4], [-0.9 * sc, r - 0.02, 0.55 * sc]], 0.016, 16);
    tube(b, MT.hose, [[-0.62 + 0.1, r + 0.2, 0.24 * sc], [-0.5, r + 0.1, -0.35], [-0.9 * sc, r - 0.02, -0.55 * sc]], 0.016, 16);
  });
  F("hhose", (b) => {
    for (const [dz, dy] of [[0, 0], [0.05, 0.02], [-0.05, 0.03]]) tube(b, MT.hose, [[hR[0], hR[1] + dy, hR[2] + dz], [-0.12, hR[1] + 0.2 + dy, hR[2] + 0.06 + dz], [0.12, hF[1] + 0.2 + dy, hF[2] + 0.06 + dz],
      [hF[0], hF[1] + dy, hF[2] + dz]], 0.022, 20);
    tube(b, MT.cable, [[hR[0], hR[1] + 0.1, hR[2] - 0.12], [0, hR[1] + 0.32, hR[2] - 0.08], [hF[0], hF[1] + 0.1, hF[2] - 0.12]], 0.016, 16);
    b.add(MT.dark, K.rbox(0.08, 0.14, 0.24, 0.02).translate(hR[0], hR[1] + 0.03, hR[2] - 0.03)); b.add(MT.dark, K.rbox(0.08, 0.14, 0.24, 0.02).translate(hF[0], hF[1] + 0.03, hF[2] - 0.03));
  });
  F("hose_v", (b) => { for (const [dz, dy] of [[0, 0], [0.05, 0.02], [-0.05, 0.03]]) tube(b, MT.hose, [[hF[0], hF[1] + dy, hF[2] + dz],
    [hF[0] + 0.15, yFt + 0.05 + dy, 0.2 + dz], [mvX - 0.2, mvY, mvZ + 0.1 + dz]], 0.022, 16); });
  F("hose_w", (b) => {
    for (const s of [-1, 1]) for (const d of [0, 0.05]) tube(b, MT.hose, [[mvX + 0.1, mvY + 0.06, mvZ + s * 0.18], [mvX + 0.35, yFt + 0.05, s * (zr - 0.05)], [Lb[0] - 0.1, r - 0.15 * sc, s * (zr + 0.02 + d)],
      [Lb[0] + 0.08, Lb[1] + 0.06, s * (zb - 0.1 - d)]], 0.018, 24);
    for (const d of [-0.04, 0.04]) tube(b, MT.hose, [[mvX + 0.18, mvY + 0.1, mvZ + d], [Tc[0] - 0.2, Tc[1] - 0.25, d], [Tc[0] + 0.12, Tc[1] - 0.04, d]], 0.018, 16);
  });

  /* ---- цахилгаан ---- */
  const btX0 = xS - 0.95 * sc, btX1 = xS - 0.18, btZ = W / 2 - 0.28;
  const batt = (b, x) => { b.add(MT.black, K.rbox(0.3, 0.24, 0.42, 0.015).translate(x, 0.62, btZ)); b.add(MT.red, K.cyl(0.02, 0.02, 0.04, 8).translate(x - 0.08, 0.76, btZ + 0.13));
    b.add(MT.steel, K.cyl(0.02, 0.02, 0.04, 8).translate(x - 0.08, 0.76, btZ - 0.13)); b.add(MT.cable, K.tube([[x - 0.08, 0.78, btZ + 0.13], [x, 0.82, btZ + 0.15], [x + 0.08, 0.78, btZ + 0.13]], 0.012, 8, 6)); };
  F("batt1", (b) => batt(b, btX0 + 0.2)); F("batt2", (b) => batt(b, btX0 + 0.55));
  F("iso", (b) => { const p = [xS - 0.08, yD + 0.05, W / 2 - 0.02]; b.add(MT.ele, K.rbox(0.14, 0.18, 0.06, 0.015).translate(p[0], p[1], p[2])); b.add(MT.red, K.cylZ(0.035, 0.05, 14).translate(p[0], p[1], p[2] + 0.05));
    b.add(MT.red, K.box(0.12, 0.025, 0.03).translate(p[0], p[1], p[2] + 0.08)); });
  F("alt", (b) => { const p = [xE0 + 0.12 * sc, yK + 0.36 * sc, 0.25 * sc]; b.add(MT.ele, K.cylX(0.1 * sc, 0.18 * sc, 20).translate(p[0] + 0.1, p[1], p[2]));
    b.add(MT.steel, K.cylX(0.06 * sc, 0.04, 16).translate(xE0 - 0.04, p[1], p[2])); b.add(MT.engD, K.box(0.1, 0.05, 0.08).translate(p[0] + 0.1, p[1] - 0.12 * sc, p[2])); });
  F("start", (b) => { const p = [xE1 - 0.2 * sc, yK - 0.08, -0.33 * sc]; b.add(MT.ele, K.cylX(0.075 * sc, 0.3 * sc, 18).translate(p[0], p[1], p[2]));
    b.add(MT.ele, K.cylX(0.04 * sc, 0.16 * sc, 12).translate(p[0] - 0.05, p[1] + 0.1 * sc, p[2])); });
  const epX0 = xS + 0.12, epX1 = xS + 0.12 + 0.55 * sc, ecX0 = epX1 + 0.05, ecX1 = ecX0 + 0.34;
  F("epanel", (b) => { b.add(MT.ele, K.rbox(epX1 - epX0, 0.5, 0.42, 0.02).translate((epX0 + epX1) / 2, yD + 0.25, -0.05)); b.add(MT.engD, K.box(0.01, 0.42, 0.36).translate(epX1 + 0.005, yD + 0.25, -0.05));
    b.add(MT.steel, K.box(0.012, 0.08, 0.02).translate(epX1 + 0.012, yD + 0.25, 0.1)); });
  F("ecu", (b) => { b.add(MT.ele, K.rbox(ecX1 - ecX0, 0.26, 0.3, 0.02).translate((ecX0 + ecX1) / 2, yD + 0.13, -0.05)); for (let i = 0; i < 3; i++) b.add(MT.black, K.box(0.03, 0.04, 0.05)
    .translate(ecX1 + 0.01, yD + 0.18, -0.15 + i * 0.09)); });
  F("harn", (b) => {
    tube(b, MT.cable, [[btX0 + 0.2, 0.8, btZ], [btX1, 0.85, btZ], [xS - 0.08, yD + 0.02, W / 2 - 0.08]], 0.02, 16);
    tube(b, MT.cable, [[xS - 0.12, yD, W / 2 - 0.1], [xR, yD - 0.05, zr + 0.06], [xS + 0.05, yD - 0.06, zr + 0.06], [epX0 + 0.1, yD + 0.05, 0.12], [epX0 + 0.15, yD + 0.15, 0.1]], 0.018, 24);
    tube(b, MT.cable, [[ecX1, yD + 0.1, 0.05], [xc0, yD + 0.05, 0.1], [hR[0], hR[1] + 0.12, hR[2] - 0.12]], 0.014, 14);
    tube(b, MT.cable, [[btX0 + 0.2, 0.8, btZ - 0.1], [xE1, yK - 0.25, zr - 0.05], [xE1 - 0.2 * sc, yK - 0.08, -0.25 * sc]], 0.02, 20);
    tube(b, MT.cable, [[btX0, 0.78, btZ - 0.15], [xE0 + 0.3, yK + 0.1, zr - 0.06], [xE0 + 0.2, yK + 0.36 * sc, 0.25 * sc]], 0.014, 20);
    tube(b, MT.cable, [[btX0, 0.75, btZ - 0.2], [xE + 0.5, 0.7, 0.4 * W / 2], [xE + 0.15, 0.74, 0], [xE + 0.12, 0.74, -(W / 2 - 0.45)]], 0.012, 20);
  });
  F("harn_f", (b) => {
    tube(b, MT.cable, [[hF[0], hF[1] + 0.12, hF[2] - 0.12], [xTw, yFt + 0.02, zr - 0.04], [xF - 0.1, yFt + 0.05, zr + 0.1], [xF + 0.05, 2 * r + 0.1, zt - 0.1]], 0.014, 20);
    tube(b, MT.cable, [[xTw, yFt + 0.02, zr - 0.04], [xF - 0.2, yFt + 0.02, -zr + 0.04], [xF + 0.05, 2 * r + 0.1, -zt + 0.1]], 0.012, 20);
  });
  F("light_f", (b) => { for (const s of [-1, 1]) { const p = [xF + 0.12, 2 * r + 0.22, s * zt]; lamp(b, p, 1); b.add(MT.frame, K.box(0.06, 0.1, 0.06).translate(p[0] - 0.02, p[1] - 0.13, p[2])); } });
  F("light_r", (b) => { for (const s of [-1, 1]) lamp(b, [xE - 0.03, 0.74, s * (W / 2 - 0.45)], -1); });
  F("cam_f", (b) => cam(b, [Pb[0] + 0.05, Pb[1] + 0.3 * sc, zb + 0.12], 1));
  F("cam_r", (b) => cam(b, [xE - 0.04, 0.66, 0.0], -1));
  if (S.auto) {
    F("lidar1", (b) => { for (const s of [-1, 1]) pod(b, [xF + r + 0.12, 2 * r * 0.72, s * (W / 2 - 0.12)], 1);
      if (S.auto > 1) { b.add(MT.black, K.cyl(0.07, 0.08, 0.12, 18).translate(Pb[0] - 0.1, Pb[1] + 0.36 * sc, -zb - 0.08));
        b.add(MT.optic, K.sphere(0.07, 16, 10).translate(Pb[0] - 0.1, Pb[1] + 0.42 * sc, -zb - 0.08)); } });
    F("lidar2", (b) => { for (const s of [-1, 1]) pod(b, [xE + 0.05, 0.9, s * (W / 2 - 0.13)], -1); });
  }
  if (S.ant) F("ant", (b) => { const p = [xS - 0.3, yH, -(W / 2 - 0.3)]; b.add(MT.ele, K.rbox(0.2, 0.08, 0.16, 0.02).translate(p[0], p[1] + 0.04, p[2]));
    b.add(MT.black, K.cyl(0.012, 0.018, 0.5, 8).translate(p[0], p[1] + 0.33, p[2])); b.add(MT.black, K.sphere(0.03, 10, 8).translate(p[0], p[1] + 0.59, p[2]));
    if (S.auto) b.add(MT.white, K.cyl(0.06, 0.06, 0.05, 16).translate(p[0] + 0.15, p[1] + 0.1, p[2])); });
  const fgX = xc0 + 0.14;
  F("fagent", (b) => { for (const z of [-0.3, -0.08]) { b.add(MT.red, K.cyl(0.09, 0.09, 0.5, 18).translate(fgX, yD + 0.25, z)); b.add(MT.red, K.sphere(0.09, 16, 10).scale(1, 0.5, 1).translate(fgX, yD + 0.5, z));
    b.add(MT.steel, K.cyl(0.03, 0.03, 0.08, 10).translate(fgX, yD + 0.57, z)); } b.add(MT.dark, K.box(0.06, 0.04, 0.34).translate(fgX, yD + 0.3, -0.19));
    b.add(MT.steel, K.cyl(0.03, 0.03, 0.16, 10).translate(fgX + 0.1, yD + 0.38, -0.19)); b.add(MT.yellow, K.cyl(0.025, 0.025, 0.04, 10).translate(fgX + 0.1, yD + 0.48, -0.19)); });
  F("fdet", (b) => {
    const y = yK + 0.72 * sc, zz = 0.36 * sc;
    tube(b, MT.red, [[xE0 - 0.05, y, -zz], [xE1 + 0.05, y, -zz], [xE1 + 0.08, y, 0], [xE1 + 0.05, y, zz], [xE0 - 0.05, y, zz], [xE0 - 0.08, y, 0], [xE0 - 0.05, y - 0.01, -zz + 0.02]], 0.008, 40);
    tube(b, MT.red, [[fgX, yD + 0.6, -0.19], [xc0 - 0.1, yD - 0.04, -0.3], [xT1, yD - 0.12, -0.3], [xE1 + 0.1, y + 0.02, -0.1]], 0.012, 24);
    for (const x of [xE0 + 0.2, exc, xE1 - 0.15, xT0 + 0.1]) b.add(MT.steel, K.cyl(0.012, 0.025, 0.05, 8).translate(x, y - 0.03, 0));
    b.add(MT.red, K.rbox(0.14, 0.1, 0.1, 0.02).translate(fgX, yD + 0.66, -0.19));
  });

  /* ---- ажлын тоноглол ---- */
  F("boom", (b) => {
    const h = 0.3 * sc, t = 0.1;
    for (const s of [-1, 1]) {
      beam(b, MT.frame, Pb, Pm, h, t, s * zb); beam(b, MT.frame, Pm, Pk, h * 0.9, t, s * zb); b.add(MT.frame, K.cylZ(h * 0.5, t, 20).translate(Pm[0], Pm[1], s * zb));
      for (const p of [Pb, Pk]) { b.add(MT.frame, K.cylZ(0.12 * sc, t + 0.05, 20).translate(p[0], p[1], s * zb)); b.add(MT.steel, K.cylZ(0.055 * sc, t + 0.2, 12).translate(p[0], p[1], s * zb)); }
      plate(b, MT.frame, [[Lr[0] - 0.12, Lr[1] - 0.04], [Lr[0] + 0.12, Lr[1] - 0.04], [Pm[0] + 0.12, Pm[1]], [Pm[0] - 0.12, Pm[1]]], 0.05, s * zb, 0.003);
      for (const dz of [-0.07, 0.07]) plate(b, MT.frame, [[Pz[0] - 0.25 * sc, Pm[1] + 0.02], [Pz[0] + 0.25 * sc, Pm[1] + 0.02], [Pz[0] + 0.09, Pz[1] + 0.06], [Pz[0] - 0.09, Pz[1] + 0.06]], 0.04, s * 0.18 + dz, 0.003);
    }
    const cx = lerp2(Pb, Pm, 0.45); b.add(MT.frame, K.cylZ(0.11 * sc, 2 * zb, 22).translate(cx[0], cx[1], 0));
    const fx = lerp2(Pm, Pk, 0.62); b.add(MT.frame, K.rbox(0.22 * sc, 0.2 * sc, 2 * zb, 0.02).rotateZ(Math.atan2(Pk[1] - Pm[1], Pk[0] - Pm[0])).translate(fx[0], fx[1], 0));
    b.add(MT.frame, K.rbox(0.5 * sc, 0.1, 0.5, 0.02).translate(Pz[0], Pm[1] + 0.02, 0));
    b.add(MT.steel, K.cylZ(0.05 * sc, 0.5, 12).translate(Pz[0], Pz[1], 0));
  });
  F("bcrank", (b) => {
    const pts = [add2(Zt, -0.08, 0.06), add2(Zt, 0.08, 0.06), add2(Pz, 0.13, 0.02), add2(Zb, 0.09, -0.04), add2(Zb, -0.07, -0.07), add2(Pz, -0.13, -0.04)];
    for (const z of [-0.11, 0.11]) plate(b, MT.frame, pts, 0.05, z, 0.005);
    for (const p of [Zt, Pz, Zb]) { b.add(MT.frame, K.cylZ(0.085 * sc, 0.28, 18).translate(p[0], p[1], 0)); b.add(MT.steel, K.cylZ(0.04 * sc, 0.34, 10).translate(p[0], p[1], 0)); }
  });
  F("tlink", (b) => { beam(b, MT.frame, Zb, Lk, 0.13 * sc, 0.12, 0); for (const p of [Zb, Lk]) b.add(MT.frame, K.cylZ(0.08 * sc, 0.13, 16).translate(p[0], p[1], 0)); });
  F("bkt", (b) => {
    const path = [[xLip - 0.12, 0.07], [x0 + 0.32, 0.07], ...K.arc(x0 + 0.32, 0.35, 0.28, -Math.PI / 2, -Math.PI, 6).slice(1), [x0 + 0.04, Bh - 0.22],
      ...K.arc(x0 + 0.24, Bh - 0.22, 0.2, Math.PI, Math.PI / 2, 4).slice(1), [x0 + 0.62, Bh - 0.02]];
    b.add(MT.frame, K.ext(K.shape(K.bentPts(path, 0.04)), Bw - 0.1, 0.004));
    const side = [[xLip - 0.02, 0.02], [xLip - 0.02, 0.2], [x0 + 0.64, Bh + 0.02], [x0 + 0.12, Bh + 0.02], [x0 - 0.03, Bh - 0.18], [x0 - 0.03, 0.32], [x0 + 0.28, 0.02]];
    for (const s of [-1, 1]) { plate(b, MT.frame, side, 0.05, s * (Bw / 2 - 0.025), 0.004); b.add(MT.wear, K.slabZY(s * (Bw / 2 + 0.002), 0.2, s * (Bw / 2 + 0.002), 0.2, 0.012, xLip - 0.5, xLip - 0.03)); }
    for (let i = 0; i < 4; i++) b.add(MT.wear, K.box(Bd - 0.55, 0.03, 0.1).translate(xLip - 0.15 - (Bd - 0.55) / 2, 0.035, -Bw * 0.33 + (i * Bw * 0.66) / 3));
    b.add(MT.wear, K.box(0.08, 0.05, Bw - 0.04).translate(x0 + 0.62, Bh - 0.0, 0));
    const lug = [[x0 - 0.02, 0.12], [x0 - 0.02, 0.75 * sc], [Pk[0] - 0.1, Pk[1] + 0.13], [Pk[0] - 0.1, Pk[1] - 0.12]];
    for (const s of [-1, 1]) for (const dz of [-0.075, 0.075]) plate(b, MT.frame, lug, 0.04, s * zb + dz, 0.003);
    for (const dz of [-0.1, 0.1]) plate(b, MT.frame, [[x0 - 0.02, Lk[1] - 0.18], [x0 - 0.02, Lk[1] + 0.16], [Lk[0] - 0.08, Lk[1] + 0.06], [Lk[0] - 0.08, Lk[1] - 0.08]], 0.04, dz, 0.003);
  });
  F("lip", (b) => {
    b.add(MT.wear, K.box(0.16, 0.06, Bw - 0.06).translate(xLip - 0.06, 0.06, 0));
    if (S.get === "flat") { if (K.hi) for (let i = 0; i < 10; i++) b.add(MT.steel, K.cyl(0.018, 0.018, 0.02, 6).translate(xLip - 0.1, 0.1, -Bw / 2 + 0.2 + (i * (Bw - 0.4)) / 9)); }
    else if (S.get === "shroud") {
      const n = 7; for (let i = 0; i < n; i++) b.add(MT.wear, K.taper(xLip - 0.2, xLip + 0.05, 0.12, 0.05, 0.16, 0.14, 0.08, -Bw / 2 + 0.3 + (i * (Bw - 0.6)) / (n - 1)));
      for (const s of [-1, 1]) b.add(MT.wear, K.taper(xLip - 0.45, xLip + 0.02, 0.18, 0.06, 0.05, 0.05, 0.12, s * (Bw / 2 + 0.01)));
    } else {
      const n = 6; for (let i = 0; i < n; i++) { const z = -Bw / 2 + 0.3 + (i * (Bw - 0.6)) / (n - 1); b.add(MT.wear, K.taper(xLip - 0.18, xLip + 0.06, 0.13, 0.09, 0.15, 0.12, 0.07, z));
        b.add(MT.steel, K.taper(xLip + 0.06, xLip + 0.24, 0.09, 0.02, 0.12, 0.1, 0.07, z)); }
    }
  });

  /* ---- бүхээг ---- */
  const cL = xc1 - xc0, cW = zc1 - zc0, cxm = (xc0 + xc1) / 2, czm = (zc0 + zc1) / 2, roofY = H - 0.05, pt = S.cab === "canopy" ? 0.1 : 0.075;
  F("cab", (b) => {
    b.add(MT.dark, K.rbox(cL, 0.06, cW, 0.02).translate(cxm, yc0 + 0.03, czm));
    for (const x of [xc0 + pt / 2, xc1 - pt / 2]) for (const z of [zc0 + pt / 2, zc1 - pt / 2]) b.add(MT.frame, K.rbox(pt, roofY - yc0 - 0.04, pt, 0.015).translate(x, (yc0 + roofY) / 2, z));
    b.add(MT.roof, K.rbox(cL + 0.1, 0.09, cW + 0.08, S.cab === "round" ? 0.11 : 0.03).translate(cxm, roofY, czm));
    if (S.cab === "canopy") {
      for (const x of [xc0 + 0.03, xc1 - 0.03]) for (let i = 1; i < 6; i++) b.add(MT.dark, K.cyl(0.012, 0.012, roofY - yc0 - 0.7, 6).translate(x, (roofY + yc0 + 0.65) / 2, zc0 + (cW * i) / 6));
      for (let i = 1; i < 6; i++) b.add(MT.dark, K.cyl(0.012, 0.012, roofY - yc0 - 0.3, 6).translate(xc0 + (cL * i) / 6, (roofY + yc0 + 0.25) / 2, zc0 + 0.03));
      for (const y of [yc0 + 0.45, roofY - 0.1]) b.add(MT.dark, K.cylX(0.014, cL - 0.1, 6).translate(cxm, y, zc0 + 0.03));
      b.add(MT.shell, K.box(0.03, 0.42, cW - 2 * pt).translate(xc1 - 0.03, yc0 + 0.27, czm));
    } else {
      b.add(MT.shell, K.box(0.03, 0.42, cW - 2 * pt).translate(xc1 - 0.02, yc0 + 0.27, czm));
      b.add(MT.shell, K.box(0.03, 0.5, cW - 2 * pt).translate(xc0 + 0.02, yc0 + 0.31, czm));
      b.add(MT.shell, K.box(cL - 2 * pt, 0.42, 0.03).translate(cxm, yc0 + 0.27, zc0 + 0.02));
      const gy0 = yc0 + 0.48, gy1 = roofY - 0.06;
      b.add(MT.glass, K.box(0.012, gy1 - gy0, cW - 2 * pt).translate(xc1 - 0.02, (gy0 + gy1) / 2, czm));
      b.add(MT.glass, K.box(0.012, gy1 - gy0 - 0.08, cW - 2 * pt).translate(xc0 + 0.02, (gy0 + gy1 + 0.08) / 2, czm));
      b.add(MT.glass, K.box(cL - 2 * pt, gy1 - gy0, 0.012).translate(cxm, (gy0 + gy1) / 2, zc0 + 0.02));
      b.add(MT.black, K.box(0.012, 0.012, cW * 0.5).rotateX(0.6).translate(xc1 - 0.005, gy0 + 0.25, czm));
      if (S.cab === "round") { b.add(MT.roof, K.rbox(0.18, 0.04, cW + 0.04, 0.02).rotateZ(-0.25).translate(xc1 + 0.08, roofY - 0.06, czm)); for (const z of [zc0 + 0.02, zc1 - 0.02])
        b.add(MT.frame, K.rbox(0.1, 0.05, 0.05, 0.02).translate(cxm, roofY - 0.08, z)); }
    }
    b.add(MT.dark, K.cyl(0.06, 0.06, 0.03, 16).translate(xc0 + 0.2, roofY + 0.06, zc1 - 0.18)); b.add(MT.amber, K.cyl(0.045, 0.055, 0.08, 16).translate(xc0 + 0.2, roofY + 0.11, zc1 - 0.18));
    lamp(b, [xc1 + 0.02, roofY - 0.02, zc0 + 0.25], 1); lamp(b, [xc0 - 0.02, roofY - 0.02, zc0 + 0.25], -1);
    if (S.auto) for (const z of [zc0 + 0.15, zc1 - 0.15]) b.add(MT.lamp, K.box(0.1, 0.025, 0.05).translate(cxm, roofY + 0.055, z));
  });
  const sz = zc0 + cW * 0.62, sy = yc0 + 0.42;
  F("seat", (b) => {
    b.add(MT.dark, K.rbox(0.34, 0.3, 0.3, 0.02).translate(cxm, yc0 + 0.2, sz)); b.add(MT.black, K.rbox(0.48, 0.1, 0.46, 0.04).translate(cxm, sy + 0.02, sz));
    b.add(MT.black, K.rbox(0.48, 0.55, 0.1, 0.04).rotateX(0.15).translate(cxm, sy + 0.32, sz + 0.24)); b.add(MT.black, K.rbox(0.26, 0.15, 0.08, 0.03).translate(cxm, sy + 0.66, sz + 0.29));
    b.add(MT.orange, K.box(0.05, 0.45, 0.012).rotateZ(0.5).translate(cxm, sy + 0.28, sz + 0.17));
  });
  F("joy", (b) => {
    for (const s of [-1, 1]) { const x = cxm + s * 0.33; b.add(MT.black, K.rbox(0.13, 0.36, 0.38, 0.02).translate(x, yc0 + 0.25, sz + 0.02));
      b.add(MT.black, K.cyl(0.015, 0.02, 0.14, 8).translate(x, sy + 0.08, sz - 0.08)); b.add(MT.dark, K.sphere(0.03, 10, 8).scale(1, 1.4, 1).translate(x, sy + 0.17, sz - 0.08)); }
    b.add(MT.black, K.rbox(0.2, 0.14, 0.04, 0.01).rotateX(-0.3).translate(cxm, sy + 0.3, zc0 + 0.12)); b.add(MT.optic, K.box(0.17, 0.11, 0.01).rotateX(-0.3).translate(cxm, sy + 0.3, zc0 + 0.145));
  });
  F("door", (b) => {
    const dx0 = xc0 + pt + 0.02, dx1 = xc1 - pt - 0.02, dy0 = yc0 + 0.06, dy1 = roofY - 0.08, z = zc1 + 0.005, dxm = (dx0 + dx1) / 2;
    if (S.cab === "canopy") { for (const y of [yc0 + 0.5, yc0 + 0.85]) b.add(MT.yellow, K.cylX(0.02, cL - 0.1, 8).translate(cxm, y, zc1)); b.add(MT.red, K.box(0.05, 0.05, 0.05).translate(dx1, yc0 + 0.5, zc1)); return; }
    b.add(MT.shell, K.box(dx1 - dx0, 0.42, 0.03).translate(dxm, dy0 + 0.21, z));
    for (const x of [dx0, dx1]) b.add(MT.shell, K.box(0.04, dy1 - dy0, 0.035).translate(x, (dy0 + dy1) / 2, z));
    b.add(MT.shell, K.box(dx1 - dx0, 0.04, 0.035).translate(dxm, dy1, z));
    b.add(MT.glass, K.box(dx1 - dx0 - 0.04, dy1 - dy0 - 0.46, 0.01).translate(dxm, (dy0 + 0.44 + dy1) / 2, z));
    b.add(MT.steel, K.rbox(0.12, 0.025, 0.04, 0.01).translate(dx1 - 0.1, dy0 + 0.5, z + 0.03));
    for (const y of [dy0 + 0.2, dy1 - 0.2]) b.add(MT.dark, K.cyl(0.018, 0.018, 0.08, 8).translate(dx0 - 0.02, y, z));
  });
  F("cmnt", (b) => { for (const x of [xc0 + 0.12, xc1 - 0.12]) for (const z of [zc0 + 0.12, zc1 - 0.12]) { b.add(MT.rubber, K.cyl(0.06, 0.06, 0.05, 16).translate(x, yc0 - 0.035, z));
    b.add(MT.steel, K.cyl(0.075, 0.075, 0.012, 16).translate(x, yc0 - 0.008, z)); } });
  F("ladder", (b) => {
    const x = cxm + 0.15, z = W / 2 + 0.06, y1 = yc0 - 0.12;
    for (const y of [0.42, (0.42 + y1) / 2 + 0.02]) { b.add(MT.dark, K.box(0.42, 0.03, 0.2).translate(x, y, z));
      if (K.hi) for (let i = 0; i < 5; i++) b.add(MT.black, K.box(0.4, 0.032, 0.012).translate(x, y + 0.002, z - 0.08 + i * 0.04)); }
    for (const s of [-1, 1]) b.add(MT.dark, K.box(0.03, y1 - 0.38, 0.05).translate(x + s * 0.22, (y1 + 0.38) / 2, z - 0.07));
    b.add(MT.yellow, K.tube([[x + 0.3, yc0 + 0.1, W / 2 + 0.02], [x + 0.36, yc0 + 0.5, W / 2 + 0.06], [x + 0.36, yc0 + 1.05, W / 2 + 0.02]], 0.018, 12, 6));
  });

  // дугуй: нэг прототип, хуулбар (геометр хуваалцана)
  let WP = null;
  const wheelAt = (x, s) => { if (!WP) { const bg = new K.Bag(); wheelInto(K, MT, bg, D); WP = new K.T.Group(); bg.bake(WP); }
    const o = WP.clone(); o.position.set(x, r, s * zt); if (s < 0) o.rotation.y = Math.PI; return o; };
  C.wheel1 = { objs: () => [wheelAt(xF, 1)] }; C.wheel2 = { objs: () => [wheelAt(xF, -1)] }; C.wheel3 = { objs: () => [wheelAt(xR, 1)] }; C.wheel4 = { objs: () => [wheelAt(xR, -1)] };
  C._proto = () => WP;
  return C;
}

/* ======================= эд анги, хэмжилт ======================= */
const num = (k, n, u, nom, ok, fix, tool, o = {}) => Object.assign({ k, n, u, nom, ok, tool, model: true }, fix ? { fix } : {}, o);
const go = (k, n, tool, o = {}) => Object.assign({ k, n, kind: "go", tool, model: true }, o);
const ndt = (k, n, tool, o = {}) => Object.assign({ k, n, kind: "ndt", tool, model: true }, o);
const SIDE = ["урд баруун", "урд зүүн", "хойд баруун", "хойд зүүн"];
const LOTO = (dep, extra = {}) => Object.assign({ k: "loto", op: true, n: "Хөдөлгүүрийг зогсоож, гол таслуурыг LOTO-оор түгжих", nb: "LOTO-г авч, тэжээл залгах",
  info: "Хөдөлгүүрийг унтрааж, гол таслуурыг салгаад цоож, хаягаар түгжинэ (LOTO); асаах оролдлогоор тэжээлгүйг шалгана. Түлхүүрийг ажилтан өөртөө авч явна.",
  dep, tool: "Цоож, LOTO хаяг, мультиметр" }, extra);

function partsA(S, sk) {
  const wh = (i) => ({ k: "wheel" + i, cls: "wheel", n: `Дугуй (${SIDE[i - 1]})`, ru: "колесо в сборе (шина, обод)",
    info: `${S.tyre} хэмжээтэй далд уурхайн гүн хээтэй дугуй, түгжих цагирагтай обод. Дугуйг салгахаас өмнө даралтыг бүрэн гаргаж, дугуйн тэргээр авна.`,
    dep: i <= 2 ? ["fframe"] : [], dir: [0, 0, i % 2 ? 1.5 : -1.5], tool: { s: "Дугуйн тэрэг, гайкны түлхүүр", b: "Дугуйн тэрэг, момент түлхүүр" }, fit: "Гайкийг загалмай дарааллаар 2–3 шатаар чангална",
    checks: [num("tread", "Хээний гүн (үлдсэн)", "мм", S.tread, [15, null], null, "Хээ хэмжигч", { d: 0, repN: "Дугуй солих" }), go("rim", "Обод, түгжих цагираг, хажуу хана", "Нүдэн үзлэг",
      { fix: true, fixN: "Цагираг солих" }), num("torq", "Обод бэхлэх гайкны момент", "Н·м", 900, [850, 950], [650, 1100], "Момент түлхүүр", { on: "build", d: 0, fixN: "Дахин чангалах" })] });
  const sc = (i) => ({ k: "scyl" + i, cls: "scyl", crit: true, n: `Жолооны цилиндр (${i === 1 ? "баруун" : "зүүн"})`, ru: "гидроцилиндр рулевого управления",
    info: "Урд, хойд рамыг нугасан дээр эргүүлж машиныг жолоодно. Хоёр цилиндр эсрэг ажиллана; хуруу, втулк, штокийн битүүмжлэлийг шалгана.", dep: ["hinge_u", "hinge_l"],
    dir: [0, -0.2, i === 1 ? 0.9 : -0.9], checks: [num("pin", "Хуруу ба втулкийн завсар", "мм", 0.3, [0, 0.8], [0, 1.5], "Щуп, индикатор", { d: 1, fixN: "Втулк солих" }),
      go("seal", "Шток, битүүмжлэл, гоожилт", "Нүдэн үзлэг", { fix: true, fixN: "Битүүмжлэгч солих" })] });
  const hp = (k, n, y) => ({ k, crit: true, n, ru: k === "hinge_u" ? "верхний шкворень шарнира" : "нижний шкворень шарнира",
    info: "Урд, хойд рамыг холбох босоо хуруу: машин эргэх тэнхлэг. Конус холхивч ба тохируулах жийргэвчтэй; завсар ихсэхэд рам савлаж, жолоо тогтворгүй болно.",
    dep: ["fframe"], dir: [0, y, 0], tool: { s: "Хуруу шахагч, тулгуур", b: "Хуруу шахагч, жийргэвч" }, fit: "Жийргэвчээр тэнхлэгийн завсрыг тохируулна",
    checks: [num("gap", "Хуруу ба холхивчийн завсар", "мм", 0.2, [0, 0.5], [0, 1.2], "Индикатор", { d: 2, fixN: "Холхивч, жийргэвч солих" })] });
  const all = ["rbase", "fframe", "wheel1", "wheel2", "wheel3", "wheel4", "scyl1", "scyl2", "hinge_u", "hinge_l", "shaft_f", "hhose"];
  return [
    { k: "rbase", fixed: true, n: "Хойд рам", ru: "задняя полурама", c: [],
      info: "Хөдөлгүүр, дамжуулга, бүхээг, сав суурилсан хойд хагас рам; нугасаар урд рамтай холбогдоно. Энэ ажлын байрт бусад системийг угсарсан хэвээр харуулав.",
      checks: [ndt("crack", "Хойд рамын гагнаас, нугасны чихний ан цав (НК)", "Соронзон нунтгийн НК"), num("bore", "Нугасны чихний нүхний элэгдэл", "мм", 0.2, [0, 0.6], [0, 1.5], "Нутромер",
        { d: 1, fixN: "Наплавка хийж, нүхийг засах" })] },
    { k: "hlock", op: true, n: "Нугасны түгжээг тавих", nb: "Нугасны түгжээг авах", dep: ["stand"], tool: "Нугасны түгжээний баар, хуруу",
      info: "Урд, хойд рамыг хатуу баараар түгжинэ: засварын үед рам эргэж хүн хавчихаас сэргийлнэ. Түгжээг бүх ажил дууссаны дараа сүүлд авна." },
    LOTO(["depr", "stand"]),
    { k: "depr", op: true, n: "Жолоо, тоормосны даралтыг бууруулах", nb: "Систем дүүргэж, агаар гаргах", dep: ["scyl1", "scyl2", "hhose"], tool: "Манометр, юүлэх хавхлага",
      info: "Хөдөлгүүр зогссоны дараа тоормосны аккумуляторыг юүлэх хавхлагаар хоосолж, жолооны хөшүүргийг хоёр тийш хөдөлгөнө: жолооны цилиндр, нугасны шланг даралтгүй болно.",
      checks: [go("air", "Агаар гаргасан, жолооны цилиндр гоожилтгүй", "Нүдэн үзлэг", { on: "build", fix: true, fixN: "Агаар гаргах" })] },
    { k: "stand", op: true, n: "Рамыг домкратаар өргөж, тулгуур тавих", nb: "Тулгуурыг авч, машиныг буулгах", dep: ["deflate", "scyl1", "scyl2", "hhose", "shaft_f"],
      lift: Object.fromEntries(all.map((k) => [k, [0, 0.14, 0]])), tool: "Гидравлик домкрат, даацтай тулгуур",
      info: "Урд, хойд рамыг домкратаар өргөж, даац нь баталгаатай тулгуур дээр буулгана. Зөвхөн домкратаар өргөсөн машины доор ажиллахыг хориглоно." },
    { k: "deflate", op: true, n: "Дугуйн даралтыг гаргах", nb: "Дугуйг хийлж, даралтыг шалгах", dep: ["wheel1", "wheel2", "wheel3", "wheel4"], tool: "Хавхлагын түлхүүр, даралт хэмжигч, хамгаалах тор",
      info: "Дугуйг салгахаас өмнө хавхлагын зүрхийг авч даралтыг бүрэн гаргана: түгжих цагираг тэсэрч гэмтээх аюултай. Хийлэхдээ хамгаалах торон дотор хийнэ.",
      checks: [num("p", "Дугуйн даралт (хүйтэн)", "кПа", 600, [570, 630], [450, 720], "Даралт хэмжигч", { on: "build", d: 0, fixN: "Даралтыг тохируулах" })] },
    wh(1), wh(2), wh(3), wh(4), sc(1), sc(2), hp("hinge_u", "Нугасны дээд хуруу", 0.6), hp("hinge_l", "Нугасны доод хуруу", -0.5),
    { k: "shaft_f", n: "Урд кардан гол", ru: "передний карданный вал", dep: ["hinge_u", "hinge_l"], dir: [0.6, -0.3, -0.9],
      info: "Нугасны тулгуур холхивчоос урд гүүрний гол араа руу эргэлт дамжуулна; хоёр үзүүрт хач (крестовин) ба шлицтэй. Нугас эргэхэд өнцгийг нөхнө.",
      checks: [num("play", "Хачийн (крестовины) люфт", "мм", 0.05, [0, 0.15], null, "Индикатор", { d: 2, repN: "Хач солих" })] },
    { k: "hhose", n: "Нугасны шланг, кабелийн багц", ru: "пакет рукавов и кабелей через шарнир", dep: ["hinge_u", "hinge_l"], dir: [0, 0.7, 0.5],
      info: "Нугасыг дамжин урд рамд даралтын тос, тэжээл дамжуулах уян шланг ба кабель. Эргэлтийн үед үрэгдэхгүй байхаар хавчаар, хамгаалалттай.",
      checks: [go("chafe", "Үрэлт, гоожилт, хавчаар", "Нүдэн үзлэг", { fix: true, fixN: "Хавчаар, хамгаалалт солих" })] },
    { k: "fframe", n: "Урд рам (тоноглол, урд гүүртэй)", ru: "передняя полурама в сборе", dir: [1.6, 0.25, 0],
      c: ["fframe", "axle_f", "hub1", "hub2", "boom", "bcrank", "tlink", "bkt", "lip", "lcyl1", "lcyl2", "tcyl", "light_f", "cam_f", "mcv", "hose_v", "hose_w", "harn_f"].concat(S.auto ? ["lidar1"] : []),
      tool: { s: "Кран, дүүжлүүр, тулгуур", b: "Кран, чиглүүлэх шон" },
      info: "Шанага, сум, өргөх ба хазайлгах цилиндр, урд гүүр суурилсан урд хагас рам. Нугасны хурууг авсны дараа тулгуур дээр түлхэж салгана.",
      checks: [ndt("crack", "Сумны тулгуур, нугасны чихний ан цав (НК)", "Соронзон нунтгийн НК")] },
  ];
}
function partsB() {
  return [
    { k: "bbase", fixed: true, n: "Рам ба хөдөлгүүрийн тасалгаа", ru: "рама и моторный отсек",
      info: "Хөдөлгүүр суух хойд рамын хэсэг: тулгуур дэрний суурь, хаалт хана, ёроол, эсрэг жин. Бусад систем угсарсан хэвээр харагдана.",
      checks: [go("leak", "Тасалгааны тос, түлшний гоожилт, цэвэр", "Нүдэн үзлэг", { fix: true, fixN: "Цэвэрлэж, гоожилтыг арилгах" }), go("run", "Хөдөлгүүрийг ажиллуулж шалгах (даралт, температур, утаа)",
        "Оношлогооны багаж", { fix: true, on: "build", fixN: "Тохируулах" })] },
    LOTO(["drain", "intake", "expipe", "crane"]),
    { k: "drain", op: true, n: "Хөргөх шингэн, тос, түлшийг юүлэх", nb: "Хөргөх шингэн, тос дүүргэх", dep: ["hood", "ftank"], tool: "Юүлэх тавиур сав, хоолой",
      info: "Радиатор, хөдөлгүүр, түлшний савыг салгахаас өмнө шингэнийг тавиур саванд юүлж, хаягдлыг тусад нь хадгална. Дүүргэсний дараа түвшин, гоожилтыг шалгана.",
      checks: [go("lvl", "Түвшин, гоожилт", "Хэмжих саваа, нүдэн үзлэг", { fix: true, on: "build", fixN: "Дүүргэж, чангалах" })] },
    { k: "crane", op: true, n: "Кран, дүүжлүүр холбох", nb: "Дүүжлүүрийг салгах", dep: ["eng"], tool: "Кран, хөдөлгүүрийн дүүжлүүр",
      info: "Хөдөлгүүрийн өргөх цагирагт дүүжлүүр холбож, краноор жигд өргөнө. Өргөсөн ачааны доор зогсохгүй, гараар чиглүүлэхдээ олс хэрэглэнэ." },
    { k: "hood", n: "Хөдөлгүүрийн таг, хажуу хаалт", ru: "капот и боковые панели", dep: ["dpf", "fsep", "grille"], dir: [0, 2.7, 0], tool: "Кран, дүүжлүүр",
      info: "Хөдөлгүүрийн тасалгааг дээрээс, хажуунаас хаах хавтан: агаар гаргах сараалж, бариултай. Тасалгаанд хүрэхийн тулд түгжээг тайлж өргөж авна.",
      checks: [go("latch", "Таг, түгжээ, дулаан тусгаарлагч", "Нүдэн үзлэг", { fix: true, fixN: "Засварлах" })] },
    { k: "grille", n: "Арын сараалж", ru: "задняя решётка радиатора", dep: ["fan"], dir: [-1.4, 0.2, 0],
      info: "Радиаторыг чулуу, цохилтоос хамгаалах арын сараалж; налуу хавтгай нь агаарыг доош чиглүүлж, тоос босгохгүй.",
      checks: [go("mesh", "Сараалж, бэхэлгээ", "Нүдэн үзлэг", { fix: true, fixN: "Тэгшилж, гагнах" })] },
    { k: "rad", n: "Радиатор (хөргөлтийн блок)", ru: "блок радиаторов", dep: ["eng"], dir: [-1.1, 1.5, 0.4],
      info: "Хөргөх шингэн, цэнэглэх агаар, гидравлик тосны хөргөгчийг нэгтгэсэн блок. Хавтан бөглөрөхөд хөдөлгүүр халж, чадал буурна.",
      checks: [num("clog", "Хөргөх хавтангийн бөглөрөл", "%", 5, [0, 15], [0, 40], "Нүдэн үзлэг, агаарын урсгал хэмжигч", { d: 0, fixN: "Угааж цэвэрлэх" }),
        go("leak", "Даралтын туршилт (гоожилт)", "Даралтын туршилтын багаж", { fix: true, fixN: "Гагнаж засах" })] },
    { k: "fan", n: "Сэнс ба бүрхүүл (гидромотортой)", ru: "вентилятор с гидроприводом", dep: ["rad"], dir: [-0.6, 1.4, 1.0],
      info: "Гидромотороор эргэх сэнс радиатороор агаар түлхэнэ; эргэлт нь температураас хамаарна. Далбааны хагарал, холхивчийн чимээг шалгана.",
      checks: [go("blade", "Далбаа, холхивч, гидромотор", "Нүдэн үзлэг", { fix: true, fixN: "Холхивч солих" })] },
    { k: "aircl", n: "Агаар цэвэрлэгч", ru: "воздухоочиститель", dep: ["hood"], dir: [0.2, 1.5, 1.2],
      info: "Хуурай төрлийн хоёр шатлалт агаар цэвэрлэгч: эхэнд циклон, дараа нь элемент. Эсэргүүцэл ихэссэн бол элементийг солино; далд уурхайд тоос их.",
      checks: [num("dp", "Шүүлтүүрийн эсэргүүцэл", "кПа", 2.5, [0, 5], [0, 7.5], "Вакуумметр", { d: 1, fixN: "Элемент солих" })] },
    { k: "intake", n: "Агаарын хоолой, цэнэглэх агаарын шугам", ru: "впускной тракт", dep: ["aircl", "turbo"], dir: [0.3, 1.3, 1.6],
      info: "Агаар цэвэрлэгчээс турбо руу, турбогоос хөргөгчөөр дамжин хөдөлгүүрт орох шугам. Хомут сул, хоолой цоорвол тоос шууд хөдөлгүүрт орно.",
      checks: [go("seal", "Хоолой, хомут, битүүмжлэл", "Нүдэн үзлэг", { fix: true, fixN: "Хомут, хоолой солих" })] },
    { k: "turbo", n: "Турбо-цэнэглэгч", ru: "турбокомпрессор", dep: ["eng"], dir: [0.5, 1.5, -1.0],
      info: "Яндангийн хийн энергиэр эргэх турбин компрессорыг эргүүлж, хөдөлгүүрт шахсан агаар өгнө. Роторын люфт, тос гоожилтыг шалгана.",
      checks: [num("rad", "Роторын радиаль люфт", "мм", 0.06, [0, 0.12], null, "Индикатор", { d: 2, repN: "Турбо солих" })] },
    { k: "dpf", n: "Яндангийн цэвэршүүлэгч (DPF)", ru: "сажевый фильтр", dep: ["turbo"], dir: [-0.2, 1.9, -1.1],
      info: "Исэлдүүлэх катализатор ба тортог шүүгч: далд уурхайн агаарт ялгарах тортог, CO-г бууруулна. Даралтын уналт ихсэхэд регенераци эсвэл цэвэрлэгээ хийнэ.",
      checks: [num("dp", "Шүүгчийн даралтын уналт", "кПа", 6, [0, 10], [0, 18], "Дифференциал манометр", { d: 1, fixN: "Цэвэрлэх (регенераци)" })] },
    { k: "expipe", n: "Яндангийн гаралт", ru: "выхлопная труба", dep: ["dpf", "hood"], dir: [-0.5, 2.3, -0.8],
      info: "Цэвэршүүлсэн хийг таг дээгүүр гаргах хоолой, дуу намсгагч, дулааны хамгаалалт. Гоожилт нь далд уурхайд ажилтны амьсгалын бүсэд хий оруулна.",
      checks: [go("leak", "Хоолой, жийрэг, дулааны хамгаалалт", "Нүдэн үзлэг", { fix: true, fixN: "Жийрэг солих" })] },
    { k: "ftank", n: "Түлшний сав", ru: "топливный бак", dir: [0, 0.1, -1.6],
      info: "Хойд рамын хажууд суурилсан түлшний сав: түвшний заагч, амьсгалуур, тунадас гаргах бөглөөтэй. Түлшийг юүлсний дараа салгана.",
      checks: [go("leak", "Гоожилт, амьсгалуур, тагны битүүмжлэл", "Нүдэн үзлэг", { fix: true, fixN: "Битүүмжлэх" })] },
    { k: "fsep", n: "Түлшний шүүлтүүр, ус ялгагч", ru: "топливный фильтр-водоотделитель", dep: ["eng"], dir: [0, 0.8, -1.4],
      info: "Түлшнээс ус, хольцыг ялгах шүүлтүүр: тунасан усыг тогтмол гаргана. Ус, хольц шахуурга ба форсункийг гэмтээнэ.",
      checks: [num("water", "Ус ялгагч дахь ус", "мл", 20, [0, 50], [0, 200], "Хэмжих сав", { d: 0, fixN: "Ус гаргаж, элемент солих" })] },
    { k: "eng", n: "Дизель хөдөлгүүр", ru: "дизельный двигатель", dep: ["mnt1", "mnt2"], dir: [0.2, 1.0, 2.2], tool: "Кран, хөдөлгүүрийн дүүжлүүр",
      info: `Шугаман 6 цилиндрт, турбо-цэнэглэгчтэй, шингэн хөргөлттэй дизель (≈${S0().P} кВт). Хөдөлгүүрийн эргэлт гидротрансформатороор хурдны хайрцагт дамжина.`,
      checks: [num("comp", "Цилиндрийн шахалт (хамгийн бага)", "МПа", 3.0, [2.6, null], [2.2, null], "Компрессометр", { d: 1, fixN: "Хавхлага тохируулах" }),
        go("oil", "Тосны шинжилгээ (металлын хольц)", "Лабораторийн шинжилгээ", { fix: true, fixN: "Тос, шүүлтүүр солих" }),
        num("lash", "Хавхлагын дулааны завсар (оролт)", "мм", 0.35, [0.3, 0.4], [0.2, 0.5], "Щуп", { on: "build", d: 2, fixN: "Хавхлага тохируулах" })] },
    { k: "mnt1", n: "Хөдөлгүүрийн урд тулгуур дэр", ru: "передние опоры двигателя", dir: [-0.4, 0.4, 1.3],
      info: "Хөдөлгүүрийн чичиргээг рамд дамжуулахгүй резин дэр. Резин хагарах, суух үед хөдөлгүүр савлаж, хоолой, яндан тасарна.",
      checks: [num("sag", "Резин дэрийн суулт", "мм", 2, [0, 4], null, "Шугам", { d: 1, repN: "Дэр солих" })] },
    { k: "mnt2", n: "Хөдөлгүүрийн хойд тулгуур дэр", ru: "задние опоры двигателя", dir: [0.4, 0.4, 1.3],
      info: "Нисэх дугуйн орон сууцны талын резин дэр: хөдөлгүүр ба гидротрансформаторын жинг даана. Суултыг шугамаар хэмжинэ.",
      checks: [num("sag", "Резин дэрийн суулт", "мм", 2, [0, 4], null, "Шугам", { d: 1, repN: "Дэр солих" })] },
  ];
}
let S0 = () => SPEC.lh410;
function partsC() {
  const wh = (i) => ({ k: "wheel" + i, cls: "wheel", n: `Дугуй (${SIDE[i - 1]})`, ru: "колесо в сборе", dep: ["hub" + i], dir: [0, 0, i % 2 ? 2.2 : -2.2],
    info: "Захын редуктор, тоормост хүрэхийн тулд дугуйг авна. Даралтыг гаргаж, дугуйн тэргээр салгана; хэмжилтийг «Рам, нугас, дугуй» ажлын байрт хийнэ.",
    tool: { s: "Дугуйн тэрэг", b: "Дугуйн тэрэг, момент түлхүүр" } });
  const hb = (i) => ({ k: "hub" + i, cls: "hub", crit: true, n: `Захын редуктор, тоормос (${SIDE[i - 1]})`, ru: "колёсный редуктор с тормозом", dep: [i <= 2 ? "axle_f" : "axle_r"],
    dir: [0, 0.1, i % 2 ? 1.25 : -1.25], info: "Планетар редуктор эргэлтийг бууруулж, хүчийг нэмнэ; дотроо тосонд ажиллах олон дисктэй (нойтон) тоормостой. Диск элэгдэхэд тоормосны зай уртасна.",
    checks: [num("disc", "Нойтон тоормосны дискний зузаан", "мм", 4.0, [3.4, null], null, "Микрометр", { d: 2, repN: "Диск солих" })] });
  const all = ["cbase", "wheel1", "wheel2", "wheel3", "wheel4", "hub1", "hub2", "hub3", "hub4", "axle_f", "axle_r", "shaft_f", "shaft_m", "shaft_r", "trans", "tc", "pbrake"];
  return [
    { k: "cbase", fixed: true, crit: true, n: "Рам ба хөдөлгүүр", ru: "рама с двигателем", c: [],
      info: "Дамжуулгын эд анги суурилах урд, хойд рам ба хөдөлгүүр. Угсралтын дараа налуу дээр зогсоолын ба ажлын тоормосыг туршина.",
      checks: [go("test", "Явж туршиж, тоормосны туршилт (налуу дээр)", "Туршилтын налуу, хурд хэмжигч", { on: "build", fix: true, fixN: "Тоормос тохируулах" })] },
    LOTO(["stand", "drain", "shaft_f", "shaft_r", "pbrake"], { n: "Гол таслуурыг таслах, LOTO" }),
    { k: "stand", op: true, n: "Рамыг домкратаар өргөж, тулгуур тавих", nb: "Тулгуурыг авч, машиныг буулгах", dep: ["wheel1", "wheel2", "wheel3", "wheel4"],
      lift: Object.fromEntries(all.map((k) => [k, [0, 0.14, 0]])), tool: "Гидравлик домкрат, даацтай тулгуур",
      info: "Дугуй авахаас өмнө машиныг домкратаар өргөж, даацтай тулгуур дээр тавина. Дугуйг тулгуургүйгээр хэзээ ч салгахгүй." },
    { k: "drain", op: true, n: "Хурдны хайрцаг, гүүрний тосыг юүлэх", nb: "Тос дүүргэж, түвшин шалгах", dep: ["trans", "tc", "hub1", "hub2", "hub3", "hub4"], tool: "Юүлэх тавиур сав",
      info: "Хурдны хайрцаг, гүүр, захын редукторын тосыг тавиур саванд юүлж, соронзон бөглөөний хогийг шалгана. Дүүргэсний дараа түвшинг бөглөөгөөр хянана.",
      checks: [go("lvl", "Тосны түвшин (хайрцаг, гүүр, захын редуктор)", "Түвшний бөглөө", { on: "build", fix: true, fixN: "Дүүргэх" })] },
    wh(1), wh(2), wh(3), wh(4), hb(1), hb(2), hb(3), hb(4),
    { k: "axle_f", n: "Урд гүүр", ru: "передний мост", dir: [0.3, -0.25, 0.55], tool: { s: "Гүүрний тэрэг, домкрат", b: "Гүүрний тэрэг" },
      info: "Урд рамд хатуу бэхлэгдсэн хөтлөх гүүр: гол араа, дифференциал (хязгаарлагдмал гулсалттай), хагас тэнхлэг. Гол арааны люфтийг индикатороор хэмжинэ.",
      checks: [num("bl", "Гол арааны люфт", "мм", 0.25, [0.15, 0.4], [0.1, 0.7], "Индикатор", { d: 2, fixN: "Тохируулах" })] },
    { k: "axle_r", n: "Хойд гүүр (савлах)", ru: "задний качающийся мост", dir: [-0.3, -0.25, 0.55], tool: { s: "Гүүрний тэрэг, домкрат", b: "Гүүрний тэрэг" },
      info: "Тэнхлэгийн дагуух тулгуурт савлаж дөрвөн дугуйг газарт шүргэлцүүлдэг хойд гүүр. Савлах тулгуурын втулкийн люфтийг шалгана.",
      checks: [num("bl", "Гол арааны люфт", "мм", 0.25, [0.15, 0.4], [0.1, 0.7], "Индикатор", { d: 2, fixN: "Тохируулах" }),
        num("osc", "Савлах тулгуурын люфт", "мм", 0.3, [0, 0.8], [0, 1.5], "Индикатор", { d: 1, fixN: "Втулк солих" })] },
    { k: "shaft_f", n: "Урд кардан гол", ru: "передний карданный вал", dep: ["shaft_m", "axle_f"], dir: [0.3, -0.2, -1.7],
      info: "Тулгуур холхивчоос урд гүүр рүү эргэлт дамжуулна; нугасыг дайрч өнгөрнө. Хачийн люфт, шлицийн элэгдлийг шалгана.",
      checks: [num("play", "Хачийн люфт", "мм", 0.05, [0, 0.15], null, "Индикатор", { d: 2, repN: "Хач солих" })] },
    { k: "shaft_m", n: "Завсрын кардан, тулгуур холхивч", ru: "промежуточный вал с опорой", dep: ["trans"], dir: [0, 0.5, -2.0],
      info: "Хурдны хайрцгаас нугасны тулгуур холхивч хүртэлх кардан: хойд гүүрний дээгүүр өнгөрнө. Тулгуур холхивчийн резин, холхивчийг шалгана.",
      checks: [num("play", "Хачийн люфт", "мм", 0.05, [0, 0.15], null, "Индикатор", { d: 2, repN: "Хач солих" })] },
    { k: "shaft_r", n: "Хойд кардан гол", ru: "задний карданный вал", dep: ["trans", "axle_r"], dir: [0, -0.1, 1.6],
      info: "Хурдны хайрцгийн доод гаралтаас хойд гүүр рүү эргэлт дамжуулах богино кардан. Хачийн люфт, фланцын боолтыг шалгана.",
      checks: [num("play", "Хачийн люфт", "мм", 0.05, [0, 0.15], null, "Индикатор", { d: 2, repN: "Хач солих" })] },
    { k: "trans", n: "Хурдны хайрцаг (дамжуулах хайрцагтай)", ru: "коробка передач с раздаточной коробкой", dep: ["tc"], dir: [0.3, 2.0, 0.3], tool: "Кран, тусгай дүүжлүүр",
      info: "Гидравлик удирдлагатай шүүрч авалтын (powershift) 4 шатлалт хайрцаг: урагш, ухрах шилжүүлнэ; доод дамжуулах хайрцаг урд, хойд гүүр рүү эргэлт хуваана.",
      checks: [go("oil", "Тос, шүүлтүүр, соронзон бөглөөний хог", "Нүдэн үзлэг", { fix: true, fixN: "Тос, шүүлтүүр солих" }),
        num("clp", "Шүүрч авалтын даралт", "кПа", 1700, [1550, 1850], [1300, 2000], "Манометр", { on: "build", d: 0, fixN: "Даралт тохируулах" })] },
    { k: "tc", n: "Гидротрансформатор", ru: "гидротрансформатор", dir: [-0.2, 1.4, 1.2], tool: "Кран, дүүжлүүр",
      info: "Хөдөлгүүрийн нисэх дугуйд холбогдох шингэн дамжуулга: шанагыг овоолго руу шахах үед моментыг ≈2–3 дахин өсгөнө. Зогсолтын эргэлтээр шалгана.",
      checks: [num("stall", "Зогсолтын эргэлт (stall)", "эрг/мин", 2100, [2000, 2200], [1850, 2300], "Тахометр", { on: "build", d: 0, fixN: "Хөдөлгүүр, ГТ-ийг тохируулах" })] },
    { k: "pbrake", crit: true, n: "Зогсоолын тоормос (SAHR)", ru: "стояночный тормоз", dep: ["trans"], dir: [0.6, -0.1, 1.3],
      info: "Пүршээр барьж, гидравликаар суллагдах тоормос: даралт алдагдахад автоматаар барина. Жийргэвчийн зузаан ба барих чадварыг шалгана.",
      checks: [num("lin", "Фрикцийн жийргэвчийн зузаан", "мм", 6, [4, null], null, "Штангенциркуль", { d: 1, repN: "Жийргэвч солих" }),
        go("hold", "Барих туршилт (зүтгэлтэй)", "Туршилт", { on: "build", fix: true, fixN: "Тохируулах" })] },
  ];
}
function partsD() {
  const lc = (i) => ({ k: "lcyl" + i, cls: "lcyl", n: `Өргөх цилиндр (${i === 1 ? "баруун" : "зүүн"})`, ru: "гидроцилиндр подъёма стрелы", dir: [0.4, -0.3, i === 1 ? 1.1 : -1.1],
    tool: { s: "Кран, хуруу шахагч", b: "Кран, хуруу шахагч" }, info: "Сумыг өргөх давхар үйлдэлтэй цилиндр. Штокийн хром, битүүмжлэл гэмтэхэд сум суух (дрейф), тос гоожих.",
    checks: [num("bend", "Штокийн муруйлт", "мм/м", 0.1, [0, 0.3], null, "Индикатор, призм", { d: 2, repN: "Шток солих" }), go("seal", "Битүүмжлэл, гоожилт", "Нүдэн үзлэг",
      { fix: true, fixN: "Битүүмжлэгч солих" })] });
  const ac = (i) => ({ k: "acc" + i, cls: "acc", crit: true, n: `Тоормосны аккумулятор №${i}`, ru: "гидроаккумулятор тормозной системы", dir: [0, 0.7, -0.4 - 0.25 * i],
    info: "Азотоор урьдчилан цэнэглэсэн аккумулятор: хөдөлгүүр зогссон ч тоормосыг хэд хэдэн удаа барих тосны нөөц хадгална. Азотын даралтыг тусгай багажаар шалгана.",
    checks: [num("n2", "Азотын урьдчилсан даралт", "МПа", 9, [8.5, 9.5], [6, 9.5], "Азот цэнэглэх багаж", { d: 1, fixN: "Азот цэнэглэх" })] });
  return [
    { k: "dbase", fixed: true, n: "Рам ба ажлын тоноглол", ru: "рама и рабочее оборудование", c: [],
      info: "Гидравлик системийн эд анги суурилах рам, сум, шанага. Угсарсны дараа үндсэн хамгаалах хавхлагын даралтыг манометрээр тохируулна.",
      checks: [go("oil", "Тосны шинжилгээ (бохирдол, ус)", "Лабораторийн шинжилгээ", { fix: true, fixN: "Тос, шүүлтүүр солих" }), num("relief", "Үндсэн хамгаалах хавхлагын даралт", "МПа", 25,
        [24, 26], [20, 28], "Манометр", { on: "build", d: 1, fixN: "Хавхлага тохируулах" })] },
    { k: "lower", op: true, n: "Шанагыг газарт буулгаж, сумыг дэвсгэр дээр тавих", nb: "Дэвсгэрийг авч, сумыг өргөж шалгах", dep: ["loto"], tool: "Модон дэвсгэр, удирдлагын хөшүүрэг",
      info: "Хөдөлгүүр ажиллаж байхад шанагыг газарт хавтгай буулгаж, сумын доор дэвсгэр тавина: цилиндр салгахад тоноглол унахгүй. Дараа нь хөдөлгүүрийг унтраана.",
      checks: [num("drift", "Сумны суулт (10 мин, ачаатай)", "мм", 10, [0, 25], [0, 60], "Шугам, цаг", { on: "build", d: 0, fixN: "Битүүмжлэл, хавхлага засах" })] },
    LOTO(["depr"]),
    { k: "depr", op: true, n: "Даралтыг бууруулах (аккумулятор, сав)", nb: "Систем дүүргэж, агаар гаргах", dep: ["hose_p", "hose_w", "acc1", "acc2", "hfilt"], tool: "Манометр, юүлэх хавхлага",
      info: "Тоормосны аккумуляторыг юүлэх хавхлагаар хоосолж, хөшүүргийг бүх чиглэлд хөдөлгөж үлдэгдэл даралтыг гаргана; савны тагийг аажуу онгойлгоно.",
      checks: [go("air", "Агаар гаргасан, гоожилтгүй", "Нүдэн үзлэг", { on: "build", fix: true, fixN: "Агаар гаргах" })] },
    { k: "htank", n: "Гидравлик сав", ru: "гидробак", dir: [0, 0.4, -1.1], tool: "Кран, дүүжлүүр",
      info: "Ажлын, жолооны, тоормосны тосны нийтлэг сав: түвшний шил, амьсгалуур, сорох шүүртэй. Амьсгалуур бөглөрвөл насос хөндийрч эвдэрнэ.",
      checks: [go("brth", "Амьсгалуур, түвшний шил, сорох шүүр", "Нүдэн үзлэг", { fix: true, fixN: "Цэвэрлэх, солих" })] },
    { k: "hfilt", n: "Буцах шугамын шүүлтүүр", ru: "фильтр сливной линии", dep: ["htank"], dir: [0, 0.7, -0.6],
      info: "Системээс буцах тосыг шүүнэ; бөглөрөхөд тойрох хавхлага онгойж бохир тос савд орно. Даралтын уналтаар солих хугацааг тогтооно.",
      checks: [num("dp", "Шүүлтүүрийн даралтын уналт", "кПа", 100, [0, 250], null, "Дифференциал манометр", { d: 0, repN: "Элемент солих" })] },
    { k: "pump", n: "Гидравлик насос (ажлын, жолооны)", ru: "гидронасос", dir: [0, 1.0, 0.6], tool: "Кран, дүүжлүүр",
      info: "Хурдны хайрцгийн хүчний гаралтаас хөтлөгдөх тандем насос: ажлын тоноглол, жолоо, тоормосыг тосоор хангана. Урсгалын туршилтаар АҮК-ийг тогтооно.",
      checks: [num("eff", "Эзэлхүүний АҮК (урсгалын туршилт)", "%", 95, [90, 100], [82, 100], "Урсгал хэмжигч", { d: 0, fixN: "Насосыг засварлах" })] },
    { k: "mcv", n: "Гол хуваарилагч", ru: "главный гидрораспределитель", dir: [0, 0.8, 0.5],
      info: "Сум өргөх, шанага эргүүлэх золотниктой хуваарилагч; удирдлага нь джойстикийн даралтаар. Золотникийн дотоод гоожилт сумыг суулгана.",
      checks: [go("leak", "Золотникийн гоожилт, ажиллагаа", "Туршилтын стенд", { fix: true, fixN: "Битүүмжлэгч солих" })] },
    { k: "svalve", crit: true, n: "Жолооны хуваарилагч", ru: "рулевой гидрораспределитель", dir: [0, 0.5, 0.6],
      info: "Жолооны тосны урсгалыг жолооны цилиндр рүү чиглүүлнэ; давуу эрхийн хавхлагатай. Гэмтвэл машин жолоодлогогүй болно.",
      checks: [go("steer", "Жолооны хуваарилагчийн ажиллагаа", "Туршилтын стенд", { fix: true, fixN: "Засварлах" })] },
    ac(1), ac(2), lc(1), lc(2),
    { k: "tcyl", n: "Хазайлгах (шанага эргүүлэх) цилиндр", ru: "гидроцилиндр поворота ковша", dir: [0, 0.8, 0.3], tool: { s: "Кран, хуруу шахагч", b: "Кран, хуруу шахагч" },
      info: "Z-хөшүүргээр дамжуулж шанагыг эргүүлэх цилиндр: ухах үед их хүчтэй. Штокийн гэмтэл, битүүмжлэлийг шалгана.",
      checks: [num("bend", "Штокийн муруйлт", "мм/м", 0.1, [0, 0.3], null, "Индикатор, призм", { d: 2, repN: "Шток солих" }), go("seal", "Битүүмжлэл, гоожилт", "Нүдэн үзлэг",
        { fix: true, fixN: "Битүүмжлэгч солих" })] },
    { k: "hose_p", n: "Даралтын ба буцах шланг (нугасны багцтай)", ru: "напорные и сливные рукава", c: ["hose_p", "hhose", "hose_v"], dep: ["pump", "mcv", "svalve", "htank"], dir: [0, 0.9, 0.9],
      info: "Насосоос хуваарилагч, жолооны хавхлага руу, буцаад сав руу тос дамжуулах өндөр даралтын шланг. Үрэгдсэн, хөөсөн шлангийг даруй солино.",
      checks: [go("hose", "Шлангийн гадаргуу, холбогч", "Нүдэн үзлэг")] },
    { k: "hose_w", n: "Цилиндрийн шланг", ru: "рукава гидроцилиндров", dep: ["mcv", "lcyl1", "lcyl2", "tcyl"], dir: [0.3, 0.6, 0.6],
      info: "Хуваарилагчаас өргөх ба хазайлгах цилиндр рүү тос дамжуулах шланг. Холбогчийг таглаж, бохирдлоос хамгаална.",
      checks: [go("hose", "Шлангийн гадаргуу, холбогч", "Нүдэн үзлэг")] },
  ];
}
function partsE(S) {
  const cm = (i) => ({ k: i === 1 ? "cam_f" : "cam_r", cls: "cam", n: `Камер (${i === 1 ? "урд" : "хойд"})`, ru: "видеокамера", dep: ["harn"], dir: [i === 1 ? 0.6 : -0.7, 0.5, 0],
    info: "Ажилтны харагдахгүй бүсийг дэлгэцэнд харуулах камер; далд уурхайн тоос, чийгнээс хамгаалсан. Линзийг тогтмол цэвэрлэнэ.",
    checks: [go("img", "Дүрс, линз, битүүмжлэл", "Дэлгэц, нүдэн үзлэг", { fix: true, fixN: "Цэвэрлэж, битүүмжлэх" })] });
  const bt = (i) => ({ k: "batt" + i, cls: "batt", n: `Аккумулятор 12 В №${i}`, ru: "аккумуляторная батарея", dir: [0, 0.3, 0.9],
    info: "Хоёр 12 В аккумулятор цуваа холбогдож 24 В тэжээл үүсгэнэ. Хүчдэл, хүйтэн асаалтын гүйдлийг тестерээр шалгана; электролит идэмхий.",
    checks: [num("u", "Хүчдэл (тайван үед)", "В", 12.7, [12.4, null], [11.8, null], "Мультиметр", { d: 1, fixN: "Цэнэглэх" }), num("cca", "Хүйтэн асаалтын гүйдэл", "А", 1000, [850, null], null,
      "Батарейн тестер", { d: 0, repN: "Батарей солих" })] });
  const lid = (i) => ({ k: "lidar" + i, cls: "lidar", n: `Лазер сканнер (${i === 1 ? "урд" : "хойд"})`, ru: "лазерный сканер", dep: ["harn"], dir: [i === 1 ? 0.7 : -0.7, 0.5, 0],
    info: "Малталтын ханыг хэмжиж автомат удирдлагад машины байрлал, зайг өгнө. Шил бохирдвол систем машиныг зогсооно; калибровкоор шалгана.",
    checks: [go("cal", "Шил, тохируулга (калибровк)", "Калибровкийн самбар", { fix: true, fixN: "Цэвэрлэж, калибровк хийх" })] });
  const elec = ["harn", "alt", "start", "ecu", "epanel", "light_f", "light_r", "cam_f", "cam_r"].concat(S.auto ? ["lidar1", "lidar2"] : [], S.ant ? ["ant"] : []);
  return [
    { k: "ebase", fixed: true, n: "Машины их бие", ru: "корпус машины", c: [],
      info: "Цахилгаан тоноглол суурилах рам, хөдөлгүүр, бүхээг. Угсарсны дараа массын холболтын эсэргүүцлийг хэмжиж, бүх хэлхээг туршина.",
      checks: [go("harn", "Утасны багцын бэхэлгээ, үрэлт", "Нүдэн үзлэг", { fix: true, fixN: "Хавчаар, хамгаалалт засах" }), num("gnd", "Массын холболтын эсэргүүцэл", "Ом", 0.05,
        [0, 0.1], [0, 0.5], "Микроомметр", { on: "build", d: 2, fixN: "Цэвэрлэж, чангалах" })] },
    LOTO(elec, { n: "Гол таслуурыг таслах, LOTO, хүчдэлгүйг шалгах" }),
    { k: "fsafe", op: true, n: "Гал унтраах системийн гар ажиллуулагчийг шпилькээр түгжих", nb: "Шпилькийг авч, системийг бэлэн болгох", dep: ["fdet", "fagent"], tool: "Хамгаалах шпилька, хаяг",
      info: "Засварын үед гал унтраах систем санамсаргүй ажиллахаас сэргийлж гар ажиллуулагч ба картриджийн түгжээнд шпилька, хаяг тавина." },
    { k: "iso", crit: true, n: "Гол таслуур (массын)", ru: "выключатель массы", dep: ["batt1", "batt2"], dir: [0.3, 0.3, 0.7],
      info: "Аккумуляторыг бүх хэлхээнээс таслах түлхүүрт таслуур; газраас хүрч болох газар байрлана. LOTO-ын цоож энд тавигдана.",
      checks: [num("dv", "Контактын хүчдэлийн уналт (200 А)", "мВ", 50, [0, 100], [0, 300], "Мультиметр", { d: 0, fixN: "Контакт цэвэрлэх" })] },
    bt(1), bt(2),
    { k: "alt", n: "Генератор (альтернатор) 24 В", ru: "генератор", dir: [-0.5, 0.7, 0.6],
      info: "Хөдөлгүүрийн оосроор эргэж аккумуляторыг цэнэглэж, хэрэглэгчдийг тэжээнэ. Цэнэглэх хүчдэлийг хөдөлгүүр ажиллаж байхад хэмжинэ.",
      checks: [go("brush", "Сойз, холхивч, оосор", "Нүдэн үзлэг", { fix: true, fixN: "Сойз, холхивч солих" }), num("uch", "Цэнэглэх хүчдэл", "В", 28.2, [27.6, 28.8], [26.5, 30],
        "Мультиметр", { on: "build", d: 1, fixN: "Хүчдэл тохируулагч солих" })] },
    { k: "start", n: "Асаагуур (стартер)", ru: "стартер", dir: [0.3, -0.3, -0.8],
      info: "Нисэх дугуйн титмийг эргүүлж хөдөлгүүрийг асаах цахилгаан мотор; соленоид реле хамт. Асаах гүйдэл их байвал сойз, холхивчийг шалгана.",
      checks: [num("i", "Асаах гүйдэл", "А", 600, [0, 800], [0, 1100], "Гүйдэл хэмжих хавчаар", { on: "build", d: 0, fixN: "Сойз, холхивч засах" })] },
    { k: "harn", n: "Гол утасны багц", ru: "основной жгут проводов", c: ["harn", "harn_f"], dep: ["iso", "epanel", "alt", "start"], dir: [0, 0.9, 0.5],
      info: "Аккумулятор, таслуур, самбар, хөдөлгүүр, гэрэл, мэдрэгчийг холбох утасны багц; нугасыг уян хэсгээр дайрна. Тусгаарлагчийг мегомметрээр шалгана.",
      checks: [num("ins", "Тусгаарлагчийн эсэргүүцэл", "МОм", 50, [10, null], [1, null], "Мегомметр (500 В)", { d: 0, fixN: "Гэмтсэн хэсгийг засах" })] },
    { k: "epanel", n: "Цахилгааны самбар (гал хамгаалагч, реле)", ru: "электрощит", dir: [0, 0.9, -0.3],
      info: "Гал хамгаалагч, реле, хэлхээ таслагчийг нэг хайрцагт битүүмжлэн байрлуулсан самбар. Чийг, тоос орвол зэвэрч хэлхээ тасарна.",
      checks: [go("fuse", "Гал хамгаалагч, реле, холбогч", "Нүдэн үзлэг, мультиметр", { fix: true, fixN: "Солих, цэвэрлэх" })] },
    { k: "ecu", n: "Машины хянагч (ECU)", ru: "контроллер машины", dep: ["harn"], dir: [0, 0.8, 0.5],
      info: "Хөдөлгүүр, хурдны хайрцаг, хяналтын системийн мэдээг боловсруулах хянагч; алдааны кодыг санадаг. Оношлогооны компьютерээр уншина.",
      checks: [go("dtc", "Алдааны код (оношлогоо)", "Оношлогооны компьютер", { fix: true, fixN: "Алдааг арилгаж, програм шинэчлэх" })] },
    { k: "light_f", n: "Урд гэрэл (LED)", ru: "передние фары", dep: ["harn"], dir: [0.6, 0.6, 0],
      info: "Урд хаалт дээрх LED ажлын гэрэл: далд уурхайн харанхуйд ачих талбайг гэрэлтүүлнэ. Шил, бэхэлгээ, чийгийн битүүмжлэлийг шалгана.",
      checks: [go("led", "LED, шил, бэхэлгээ", "Нүдэн үзлэг", { fix: true, fixN: "Гэрэл солих" })] },
    { k: "light_r", n: "Хойд гэрэл (LED)", ru: "задние фары", dep: ["harn"], dir: [-0.7, 0.4, 0],
      info: "Ар талын ажлын ба ухрах гэрэл. Ухрахад анхааруулах дохиотой хамт ажиллана.",
      checks: [go("led", "LED, шил, бэхэлгээ", "Нүдэн үзлэг", { fix: true, fixN: "Гэрэл солих" })] },
    cm(1), cm(2),
    { k: "fdet", crit: true, n: "Галын мэдрэгч шугам ба хянагч", ru: "система обнаружения пожара", dir: [0, 1.0, 0],
      info: "Хөдөлгүүрийн тасалгаа тойрсон дулааны мэдрэгч шугам: гал гарвал хянагч автоматаар гал унтраах бодисыг шүршинэ. Хянагчийн өөрийн шалгалтыг хийнэ.",
      checks: [go("test", "Мэдрэгч шугамын тест, хянагчийн шалгалт", "Тест хэрэгсэл", { fix: true, fixN: "Мэдрэгч шугам солих" })] },
    { k: "fagent", crit: true, n: "Гал унтраах бодисын сав, азотын картридж", ru: "баллоны огнетушащего вещества", dir: [0, 0.9, -0.6],
      info: "Хуурай нунтаг бүхий хоёр сав ба азотын картридж: идэвхжихэд шугамаар хөдөлгүүрийн тасалгаанд шүршинэ. Бодисын масс, картриджийг жинлэнэ.",
      checks: [num("loss", "Бодисын массын алдагдал", "%", 1, [0, 5], [0, 10], "Жин", { d: 1, fixN: "Цэнэглэх" })] },
  ].concat(S.auto ? [lid(1), lid(2)] : [], S.ant ? [{ k: "ant", n: "Холбооны антен, радио модуль", ru: "антенна и радиомодуль", dep: ["harn", "ecu"], dir: [0, 0.9, -0.5],
    info: S.auto ? "Уурхайн утасгүй сүлжээгээр автомат удирдлагын төв, алсын удирдлагын пульттай холбогдоно; дохио тасрахад машин аюулгүй зогсоно."
      : "Алсын удирдлагын пульт, уурхайн утасгүй сүлжээтэй холбогдох антен; дохио тасрахад машин аюулгүй зогсоно.",
    checks: [num("rssi", "Дохионы хүч", "дБм", -60, [-72, null], [-85, null], "Дохио хэмжигч", { d: 0, fixN: "Антенны холбогчийг засах" })] }] : []);
}
function partsF(S) {
  const canopy = S.cab === "canopy";
  return [
    { k: "fbase", fixed: true, n: "Урд ба хойд рам", ru: "полурамы", c: [],
      info: "Ажлын тоноглол ба бүхээг суурилах рам. Сумны тулгуурын нүхийг нутромероор хэмжиж, ан цавыг соронзон нунтгаар шалгана.",
      checks: [ndt("crack", "Сумны тулгуурын ан цав (НК)", "Соронзон нунтгийн НК"), num("bore", "Сумны тулгуурын нүхний элэгдэл", "мм", 0.2, [0, 0.8], [0, 2], "Нутромер",
        { d: 1, fixN: "Наплавка хийж, нүх засах" })] },
    { k: "lower", op: true, n: "Шанагыг газарт буулгаж, сумыг дэвсгэр дээр тавих", nb: "Дэвсгэрийг авч, тоноглолыг шалгах", dep: ["loto"], tool: "Модон дэвсгэр",
      info: "Шанагыг газарт хавтгай буулгаж, сумын доор модон дэвсгэр тавина: хуруу шахахад тоноглол унахгүй. Дараа нь хөдөлгүүрийг зогсооно.",
      checks: [go("func", "Өргөх, хазайлгах туршилт (бүрэн явалт)", "Нүдэн үзлэг", { on: "build", fix: true, fixN: "Тохируулах" })] },
    LOTO(["crane", "lip", "door", "ladder"]),
    { k: "crane", op: true, n: "Кран, дүүжлүүр холбох", nb: "Дүүжлүүрийг салгах", dep: ["bkt", "boom", "cab"], tool: "Кран, дүүжлүүр",
      info: "Шанага, сум, бүхээгийг краноор барьж байж хурууг шахна. Өргөсөн ачааны доор зогсохгүй, чиглүүлэх олс хэрэглэнэ." },
    { k: "lip", n: "Шанагын ир, хамгаалалт", ru: "режущая кромка и защита ковша", dep: ["bkt"], dir: [0.8, 0.1, 0],
      info: S.get === "teeth" ? "Ирэнд суусан шүдний адаптер ба солигдох шүд: хатуу овоолгод нэвтрэлтийг сайжруулна. Элэгдсэн шүдийг цохиж солино."
        : S.get === "shroud" ? "Ирийг хамгаалах солигдох малгай (shroud) ба хажуугийн хамгаалалт: ир өөрөө элэгдэхгүй. Элэгдсэн малгайг солино."
          : "Боолтоор суулгасан солигдох ир: шанагын ёроолыг элэгдлээс хамгаална. Үлдсэн өндрөөр солих хугацааг тогтооно.",
      checks: [num("h", "Ирний үлдсэн өндөр", "мм", 70, [35, null], null, "Шугам", { d: 0, repN: "Ир солих" })] },
    { k: "bkt", n: "Шанага", ru: "ковш", dep: ["boom", "tlink"], dir: [1.2, 0.4, 0], tool: { s: "Кран, хуруу шахагч", b: "Кран, хуруу шахагч" },
      info: `Далд уурхайн нам шанага (≈${S.V} м³): хажуу ба ёроолд элэгдлийн хавтантай. Ёроолын зузааныг хэт авиагаар хэмжинэ.`,
      checks: [num("floor", "Ёроолын хавтангийн зузаан", "мм", 30, [18, null], [10, null], "Хэт авианы зузаан хэмжигч", { d: 0, fixN: "Элэгдлийн хавтан наах" }),
        ndt("crack", "Хажуу хана, чихний ан цав (НК)", "Соронзон нунтгийн НК")] },
    { k: "tlink", n: "Түлхэх холбоос", ru: "тяга ковша", dep: ["bcrank"], dir: [0.5, 0.6, 0],
      info: "Z-хөшүүргийн доод үзүүрээс шанага руу хүч дамжуулах холбоос. Хоёр үзүүрийн хуруу, втулкийн элэгдлийг шалгана.",
      checks: [num("pin", "Хуруу ба втулкийн завсар", "мм", 0.5, [0, 1.5], [0, 3], "Щуп", { d: 1, fixN: "Втулк солих" })] },
    { k: "bcrank", n: "Z-хөшүүрэг (хазайлгах цилиндртэй)", ru: "коромысло с гидроцилиндром поворота", c: ["bcrank", "tcyl"], dep: ["boom"], dir: [0, 1.0, 0],
      info: "Хазайлгах цилиндрийн түлхэлтийг эргүүлж шанагад дамжуулах хөшүүрэг (Z-холбоос): ухах үед шанагын хүчийг нэмэгдүүлнэ.",
      checks: [num("pin", "Хуруу ба втулкийн завсар", "мм", 0.5, [0, 1.5], [0, 3], "Щуп", { d: 1, fixN: "Втулк солих" }), ndt("crack", "Хөшүүргийн ан цав (НК)", "Соронзон нунтгийн НК")] },
    { k: "boom", crit: true, n: "Сум (өргөх цилиндртэй)", ru: "стрела с гидроцилиндрами подъёма", c: ["boom", "lcyl1", "lcyl2"], dir: [0.6, 1.1, 0], tool: { s: "Кран, хуруу шахагч", b: "Кран, хуруу шахагч" },
      info: "Шанагыг өргөх хоёр хос гартай сум; урд рамын цамхагт хуруугаар тулна. Гагнаас, тулгуурын ан цав ачаалалтай үед аюултай.",
      checks: [ndt("crack", "Сумны гагнаас, ан цав (НК)", "Соронзон нунтгийн НК"), num("pin", "Тулгуур хурууны завсар", "мм", 0.4, [0, 1.0], [0, 2.0], "Щуп, индикатор",
        { d: 1, fixN: "Втулк солих" })] },
    { k: "cmnt", n: "Бүхээгийн уян тулгуур (4)", ru: "виброопоры кабины", dir: [0, -0.3, 0.9],
      info: "Бүхээгийг рамын чичиргээнээс тусгаарлах резин-металл тулгуур. Суусан, хагарсан тулгуур операторын чичиргээний ачааллыг нэмнэ.",
      checks: [num("sag", "Резин тулгуурын суулт", "мм", 3, [0, 6], null, "Шугам", { d: 1, repN: "Тулгуур солих" })] },
    { k: "cab", crit: true, n: canopy ? "Хамгаалах халхавч (ROPS/FOPS)" : "Бүхээг (ROPS/FOPS)", ru: canopy ? "защитный навес ROPS/FOPS" : "кабина ROPS/FOPS", dep: ["cmnt"], dir: [0, 1.2, 0.9],
      tool: { s: "Кран, дүүжлүүр", b: "Кран, момент түлхүүр" }, fit: "Бэхэлгээний боолтыг нормын моментоор чангална; ROPS бүтцэд гагнах, өрөмдөхийг хориглоно",
      info: canopy ? "Онхолдолт ба унах чулуунаас хамгаалах халхавч: хажуу тийш суусан операторын дээр. Гагнаас, бэхэлгээ гэмтвэл баталгаа хүчингүй."
        : "Онхолдолт (ROPS) ба унах чулуу (FOPS)-оос хамгаалах битүү бүхээг: хажуу тийш суудал, агааржуулалттай. Бүтцэд гагнах, өрөмдөхийг хориглоно.",
      checks: [go("rops", "ROPS/FOPS бүтэц, гагнаас, шошго", "Нүдэн үзлэг"), num("tq", "Бэхэлгээний боолтын момент", "Н·м", 600, [570, 630], [400, 700], "Момент түлхүүр",
        { on: "build", d: 0, fixN: "Дахин чангалах" })] },
    { k: "seat", of: "cab", crit: true, n: "Суудал, хамгаалах бүс", ru: "сиденье с ремнём безопасности", dir: [0, 0.6, 0.8],
      info: "Хажуу тийш суусан пүршин суудал: оператор урагш, хойш хоёуланг нь харна. Бүс, суудлын мэдрэгч ажиллахгүй бол машин хөдлөхгүй.",
      checks: [go("belt", "Хамгаалах бүс, түгжээ, суудлын мэдрэгч", "Нүдэн үзлэг", { fix: true, fixN: "Бүс солих" })] },
    { k: "joy", of: "cab", n: "Удирдлагын джойстик, дэлгэц", ru: "джойстики и дисплей", dir: [0.4, 0.5, 0.6],
      info: "Жолоо, хурд, сум ба шанагыг удирдах хоёр джойстик, хяналтын дэлгэц. Хаалтын хөшүүрэг удирдлагыг идэвхгүй болгодог.",
      checks: [go("joy", "Джойстик, хаалтын хөшүүрэг", "Нүдэн үзлэг, туршилт", { fix: true, fixN: "Засварлах" })] },
    { k: "door", n: canopy ? "Хажуугийн хамгаалах хаалт" : "Бүхээгийн хаалга", ru: canopy ? "боковое ограждение" : "дверь кабины", dep: ["cab"], dir: [0, 0.1, 1.0],
      info: canopy ? "Операторыг хажуу тийш унахаас сэргийлэх хаалт хөндлөвч; түгжээтэй." : "Шилтэй хаалга, түгжээ, битүүмжлэл: тоос, дуу чимээнээс хамгаална.",
      checks: [go("lock", "Хаалга, түгжээ, битүүмжлэл", "Нүдэн үзлэг", { fix: true, fixN: "Тохируулах" })] },
    { k: "ladder", n: "Шат, бариул", ru: "лестница и поручни", dir: [0, -0.2, 1.0],
      info: "Бүхээгт гурван цэгээр тулж гарах шат ба бариул. Гулгахгүй гадаргуу, бариулын бэхэлгээ бүрэн байх ёстой.",
      checks: [go("rail", "Шат, бариулын бүрэн бүтэн байдал", "Нүдэн үзлэг", { fix: true, fixN: "Гагнаж засах" })] },
  ];
}

/* ======================= лаборатори ======================= */
function lab(X, mode) {
  const SG = window.SGPro, KA = window.SGProAsm;
  if (!SG || !SG.view || !KA) throw new Error("3D үзүүлэгч ачаалагдсангүй");
  const S = SPEC[mode]; S0 = () => S;
  const D = dims(S), TITLE = `${S.n} ачигч: задлах, угсрах`;
  const V = SG.view(X, { title: TITLE, bg: ["#80868c", "#22262a"], pattern: SG.pattern && SG.pattern.blueprint });
  const T = V.THREE, K = kit(V), MT = mats(V, S), C = comps(K, MT, D, S), ALL = Object.keys(C).filter((k) => k[0] !== "_");
  const { r, W, sc, xF, xR, xLip, xE, zt, zb, yD, yH, yc0, xc0, xc1, zc0, zc1, H, Pk, xS, yFt, xE0, xE1, yK, xT0, xT1 } = D;
  const labels = [];
  const label = (text, parent, pos, o = {}) => { const a = new T.Object3D(); a.position.set(pos[0], pos[1], pos[2]); parent.add(a); const l = V.label(text, a, Object.assign({ group: "wl", size: 0.09,
    off: [0, 0.4, 0] }, o)); labels.push(l); return l; };
  const labelW = (text, obj, w, o) => { if (!obj) return null; obj.updateMatrixWorld(true); const p = obj.worldToLocal(new T.Vector3(w[0], w[1], w[2])); return label(text, obj, [p.x, p.y, p.z], o); };
  const pick0 = (g) => { g.traverse((m) => { m.userData.noPick = true; }); return g; };
  const build = (name, keys) => { const b = new K.Bag(), ex = []; for (const k of keys) { const c = C[k]; if (!c) continue; if (c.fill) c.fill(b); if (c.objs) ex.push(...c.objs()); } return K.grp(b, name, ex); };
  const vis = (fill, name) => { const b = new K.Bag(); fill(b); const g = new T.Group(); g.name = name; b.bake(g); g.visible = false; return pick0(g); };
  const OPV = {};
  const bx = (x0, x1, y0, y1, z0, z1) => ({ c: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], h: [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2] });
  const whole = bx(xE, xLip, 0, H, -W / 2, W / 2), exV = bx(xE - 0.6, xLip + 0.9, 0, H + 1.4, -W / 2 - 1.2, W / 2 + 1.4);

  /* ---- ажилбарын дүрслэл ---- */
  function opObjs(g, sk, keys) {
    const o = (OPV[sk] = {});
    const add = (k, obj) => { if (keys.includes(k)) { g.add(obj); o[k] = obj; } };
    if (keys.includes("hlock")) add("hlock", vis((b) => { b.add(MT.red, K.rbox(1.25, 0.08, 0.06, 0.02).translate(0, r + 0.15, -0.62 * sc)); for (const x of [-0.6, 0.6]) b.add(MT.steel, K.cyl(0.03, 0.03, 0.2, 10)
      .translate(x, r + 0.15, -0.62 * sc)); for (let i = 0; i < 4; i++) b.add(MT.yellow, K.box(0.12, 0.082, 0.062).translate(-0.45 + i * 0.3, r + 0.15, -0.62 * sc)); }, "hlock"));
    if (keys.includes("stand")) add("stand", vis((b) => { const yt = r - 0.3 * sc + 0.14; for (const x of [xF - 0.75 * sc, xS - 0.4, 0.55]) for (const s of [-1, 1]) {
      const z = s * 0.3 * sc; b.add(MT.stand, K.box(0.34, 0.03, 0.34).translate(x, 0.015, z)); b.add(MT.stand, K.cyl(0.05, 0.07, yt - 0.06, 12).translate(x, (yt - 0.06) / 2 + 0.03, z));
      b.add(MT.dark, K.box(0.18, 0.04, 0.14).translate(x, yt - 0.02, z)); for (const a of [0, 1, 2]) { const an = (a * TAU) / 3 + 0.3; b.add(MT.stand, K.rodG([x + 0.15 * Math.cos(an), 0.03,
        z + 0.15 * Math.sin(an)], [x, yt * 0.6, z], 0.012)); } } }, "stand"));
    if (keys.includes("deflate")) add("deflate", vis((b) => { for (const [x, s] of [[xF, 1], [xF, -1], [xR, 1], [xR, -1]]) { const z = s * (zt + D.tw * 0.18 + 0.12);
      b.add(MT.yellow, K.rbox(0.12, 0.12, 0.06, 0.02).translate(x, r + 0.33, z)); b.add(MT.black, K.tube([[x, r + 0.27, z], [x + 0.1, r + 0.1, z + s * 0.05], [x + 0.25, 0.2, z + s * 0.2]], 0.012, 10, 6));
      b.add(MT.white, K.cyl(0.04, 0.04, 0.012, 14).rotateX(Math.PI / 2).translate(x, r + 0.33, z + s * 0.032)); } }, "deflate"));
    if (keys.includes("loto")) add("loto", vis((b) => { const p = [xS - 0.08, yD + 0.05, W / 2 + 0.06]; b.add(MT.red, K.rbox(0.07, 0.09, 0.04, 0.01).translate(p[0], p[1] - 0.06, p[2]));
      b.add(MT.steel, K.torus(0.025, 0.006, 6, 14, Math.PI).translate(p[0], p[1] - 0.01, p[2])); b.add(MT.red, K.box(0.12, 0.18, 0.006).translate(p[0], p[1] - 0.22, p[2] + 0.02));
      b.add(MT.white, K.box(0.09, 0.05, 0.007).translate(p[0], p[1] - 0.18, p[2] + 0.022)); }, "loto"));
    if (keys.includes("drain")) add("drain", vis((b) => { b.add(MT.yellow, K.rbox(1.0, 0.12, 0.9, 0.02).translate(0, 0.06, 0)); b.add(MT.black, K.box(0.92, 0.01, 0.82).translate(0, 0.11, 0));
      b.add(MT.black, K.tube([[0.2, 0.11, 0], [0.35, 0.3, 0.05], [0.4, 0.5, 0.1]], 0.025, 12, 6)); }, "drain"));
    if (o.drain) o.drain.userData.x = sk === "B" ? (xE0 + xE1) / 2 : (xT0 + xT1) / 2;
    if (keys.includes("crane")) add("crane", vis((b) => { b.add(MT.yellow, K.rbox(0.3, 0.28, 0.16, 0.03).translate(0, 0.35, 0)); b.add(MT.steel, K.cyl(0.015, 0.015, 2.2, 8).translate(0, 1.6, 0));
      b.add(MT.yellow, K.torus(0.09, 0.025, 8, 18, Math.PI * 1.5).rotateZ(Math.PI * 0.75).translate(0, 0.12, 0));
      for (const e of [[0.45, -0.5, 0.25], [0.45, -0.5, -0.25], [-0.45, -0.5, 0.25], [-0.45, -0.5, -0.25]]) b.add(MT.steel, K.rodG([0, 0.04, 0], e, 0.01, 0.01, 6)); }, "crane"));
    if (o.crane) o.crane.userData.p = sk === "B" ? [(xE0 + xE1) / 2, yK + 0.75 * sc + 0.5, 0] : [Pk[0] - 0.3, D.Bh + 0.6, 0];
    if (keys.includes("depr")) add("depr", vis((b) => { b.add(MT.white, K.cylX(0.09, 0.03, 24).translate(0, 0, 0)); b.add(MT.dark, K.torus(0.09, 0.01, 6, 24).rotateY(Math.PI / 2));
      b.add(MT.steel, K.cyl(0.015, 0.015, 0.12, 8).translate(0, -0.14, 0)); b.add(MT.hose, K.tube([[0, -0.2, 0], [0.1, -0.35, 0.05], [0.25, -0.4, 0.1]], 0.012, 10, 6)); }, "depr"));
    if (o.depr) { o.depr.position.set(-0.4, yD + 0.75, -0.55); o.depr.visible = true; const nb = new K.Bag(); nb.add(MT.red, K.box(0.006, 0.07, 0.008).translate(0, 0.03, 0)); const nd = new T.Group();
      nb.bake(nd); nd.position.x = -0.02; o.depr.add(nd); o.depr.userData.n = nd; }
    if (keys.includes("lower")) add("lower", vis((b) => { for (const s of [-1, 1]) for (const dy of [0, 0.1]) b.add(MT.wood, K.box(0.5, 0.09, 0.22).rotateY(dy ? Math.PI / 2 : 0).translate(0, 0.045 + dy,
      s * zb)); }, "lower"));
    if (o.lower) o.lower.userData.x = Pk[0] + 0.05;
    if (keys.includes("fsafe")) add("fsafe", vis((b) => { const p = [xc0 + 0.24, yD + 0.48, -0.19]; b.add(MT.red, K.cylZ(0.008, 0.12, 6).translate(p[0], p[1], p[2]));
      b.add(MT.red, K.box(0.006, 0.16, 0.1).translate(p[0] + 0.02, p[1] - 0.1, p[2] + 0.06)); b.add(MT.white, K.box(0.007, 0.05, 0.07).translate(p[0] + 0.022, p[1] - 0.08, p[2] + 0.06)); }, "fsafe"));
  }
  function runOp(sk, k, t) {
    const o = OPV[sk] && OPV[sk][k]; if (!o) return;
    if (k === "depr") { if (o.userData.n) o.userData.n.rotation.x = (1 - t) * 4.2; return; }
    o.visible = t > 0.01;
    if (k === "hlock") o.position.z = -(1 - t) * 1.2;
    else if (k === "stand") o.scale.y = 0.35 + 0.65 * t;
    else if (k === "deflate") { o.visible = t > 0.02 && t < 0.98; o.scale.setScalar(Math.max(0.2, Math.sin(Math.PI * t))); }
    else if (k === "loto" || k === "fsafe") o.scale.setScalar(0.3 + 0.7 * t);
    else if (k === "drain") o.position.set(o.userData.x, 0, (1 - t) * (W / 2 + 1.5));
    else if (k === "crane") { const p = o.userData.p; o.position.set(p[0], p[1] + (1 - t) * 1.8, p[2]); }
    else if (k === "lower") { o.position.set(o.userData.x, 0, 0); for (const ch of o.children) ch.scale.z = 0.3 + 0.7 * t; o.scale.x = 0.3 + 0.7 * t; }
  }

  /* ---- ажлын байрууд ---- */
  const v = (k, n, b0, dir) => Object.assign({ k, n, dir }, b0);
  const SCOPES = [
    { k: "A", n: "Рам, нугас, дугуй", base: "rbase", parts: partsA(S, "A"), dir: [0.62, 0.42, 1],
      views: [v("lhd", "Ачигч", whole, [0.62, 0.42, 1]), v("hinge", "Нугас, жолооны цилиндр", bx(-1.3, 1.3, 0.2, 1.8, -W / 2, W / 2), [0.3, 0.95, 0.75]),
        v("wheel", "Дугуй, гүүр", bx(xF - r - 0.2, xF + r + 0.2, 0, 2 * r + 0.2, 0, W / 2 + 0.1), [0.35, 0.3, 1]), v("ex", "Задаргаа", exV, [0.55, 0.5, 1])] },
    { k: "B", n: "Хөдөлгүүр", base: "bbase", parts: partsB(), dir: [-0.55, 0.85, 0.8],
      views: [v("bay", "Хөдөлгүүрийн тасалгаа", bx(xE - 0.2, xS + 0.3, 0.3, yH + 0.6, -W / 2, W / 2), [-0.55, 0.85, 0.8]), v("eng", "Хөдөлгүүр", bx(xE0 - 0.3, xE1 + 0.3, yK - 0.4, yK + 0.9, -0.6, 0.6),
        [0.25, 0.75, 1]), v("rear", "Ар тал", bx(xE - 0.2, xE + 1.2, 0.3, yH + 0.5, -W / 2, W / 2), [-1, 0.45, 0.45]), v("ex", "Задаргаа", bx(xE - 1.2, xS + 0.6, 0, yH + 1.8, -W / 2 - 1.2, W / 2 + 1.2),
        [-0.45, 0.75, 0.9])] },
    { k: "C", n: "Дамжуулга, гүүр, тоормос", base: "cbase", parts: partsC(), dir: [0.3, 0.45, 1],
      views: [v("drive", "Дамжуулга", bx(xT0 - 0.5, xF + 0.6, 0, 1.6 * r + 0.4, -W / 2, W / 2), [0.25, 0.55, 1]), v("axle", "Хойд гүүр, хайрцаг", bx(xT0 - 0.3, xR + r + 0.3, 0, 2 * r, -W / 2, W / 2),
        [-0.3, 0.45, 1]), v("lhd", "Ачигч", whole, [0.62, 0.42, 1]), v("ex", "Задаргаа", exV, [0.4, 0.55, 1])] },
    { k: "D", n: "Гидравлик систем", base: "dbase", parts: partsD(), dir: [0.55, 0.6, 1],
      views: [v("hyd", "Гидравлик", whole, [0.55, 0.6, 1]), v("boom", "Сум, цилиндр", bx(xF - 1.3, xLip, 0, 2.1 * r, -W / 2, W / 2), [0.5, 0.5, 1]),
        v("tank", "Гидравлик сав", bx(xc0 - 0.3, xc1 + 0.3, yc0 - 0.3, yD + 0.9, -W / 2 - 0.1, 0.4), [0.3, 0.6, -1]), v("ex", "Задаргаа", exV, [0.5, 0.6, 1])] },
    { k: "E", n: "Цахилгаан систем", base: "ebase", parts: partsE(S), dir: [0.5, 0.5, 1],
      views: [v("ele", "Цахилгаан", whole, [0.5, 0.5, 1]), v("batt", "Аккумулятор, таслуур", bx(xS - 1.2, xS + 0.2, 0.3, yD + 0.4, 0, W / 2 + 0.1), [0.2, 0.4, 1]),
        v("deck", "Самбар, хянагч", bx(xS - 0.2, 0.1, yD - 0.2, yD + 0.9, -W / 2, W / 2), [0.2, 0.9, 0.7]), v("ex", "Задаргаа", exV, [0.5, 0.6, 1])] },
    { k: "F", n: "Ажлын тоноглол, бүхээг", base: "fbase", parts: partsF(S), dir: [0.7, 0.45, 1],
      views: [v("front", "Ажлын тоноглол", bx(xF - 1.7, xLip + 0.4, 0, 2.3 * r, -W / 2 - 0.3, W / 2 + 0.3), [0.7, 0.45, 1]), v("cab", "Бүхээг", bx(xc0 - 0.3, xc1 + 0.3, yc0 - 0.4, H + 0.1, 0, W / 2 + 0.2),
        [0.25, 0.4, 1]), v("lhd", "Ачигч", whole, [0.62, 0.42, 1]), v("ex", "Задаргаа", exV, [0.6, 0.5, 1])] },
  ];
  const LBL = {
    A: (P) => { labelW("Хойд рам", P.rbase, [xS - 0.5, yD, W / 2], { off: [0, 0.45, 0.3] }); labelW("Урд рам", P.fframe, [xF + 0.3, D.yFt, D.zr], { off: [0.2, 0.6, 0.4] });
      labelW("Нугасны хуруу", P.hinge_u, [0, D.yU + 0.2, 0], { off: [0, 0.55, 0.2] }); labelW("Жолооны цилиндр", P.scyl1, [-0.1, r - 0.06, 0.53 * sc], { off: [0, -0.5, 0.5] });
      labelW("Дугуй", P.wheel1, [xF, 2 * r, zt], { off: [0.2, 0.35, 0.3] }); labelW("Нугасны шланг", P.hhose, [0, D.yFt + 0.2, 0.3], { off: [-0.2, 0.5, 0.3] }); },
    B: (P) => { labelW("Дизель хөдөлгүүр", P.eng, [(xE0 + xE1) / 2, yK + 0.6 * sc, 0.2], { off: [0.2, 0.7, 0.4], group: "wi" }); labelW("Радиатор", P.rad, [xE + 0.26, yH - 0.2, 0.6], { off: [-0.3, 0.5, 0.3] });
      labelW("Агаар цэвэрлэгч", P.aircl, [xE + 1.45 * sc, yH + 0.35 * sc, W / 2 - 0.45], { off: [0.2, 0.4, 0.3] }); labelW("Таг", P.hood, [xS - 0.5, yH, 0.5], { off: [0.2, 0.5, 0.2] });
      labelW("Түлшний сав", P.ftank, [xS - 0.5, yD, -W / 2], { off: [0.1, 0.45, -0.3], group: "wi" }); labelW("Яндан", P.expipe, [xE0 - 0.1, yH + 0.2, -0.42 * sc], { off: [-0.2, 0.45, -0.2] });
      labelW("Турбо", P.turbo, [xE1 - 0.28 * sc, yK + 0.6 * sc, -0.38 * sc], { off: [0.3, 0.4, -0.3], group: "wi" }); labelW("DPF", P.dpf, [xE0 + 0.4, yK + 0.7 * sc, -0.42 * sc], { off: [0, 0.45, -0.3],
        group: "wi" }); },
    C: (P) => { labelW("Хурдны хайрцаг", P.trans, [(xT0 + xT1) / 2, yK + 0.34 * sc, 0], { off: [0, 0.6, 0.4], group: "wi" }); labelW("Гидротрансформатор", P.tc, [xE1 + 0.1, yK + 0.34 * sc, 0],
      { off: [-0.3, 0.7, 0.3], group: "wi" }); labelW("Урд гүүр", P.axle_f, [xF, r + 0.2, 0.4], { off: [0.3, -0.5, 0.4], group: "wi" }); labelW("Хойд гүүр", P.axle_r, [xR, r + 0.2, 0.4],
      { off: [0, -0.5, 0.4], group: "wi" }); labelW("Захын редуктор", P.hub1, [xF, r + 0.25, zt + 0.1], { off: [0.3, 0.45, 0.3] }); labelW("Кардан", P.shaft_f, [xF * 0.4, r + 0.05, 0],
      { off: [0, -0.45, 0.5], group: "wi" }); },
    D: (P) => { labelW("Гидравлик сав", P.htank, [xc0 + 0.5, yD + 0.42 * sc, -W / 2 + 0.3], { off: [0, 0.45, -0.3] }); labelW("Өргөх цилиндр", P.lcyl1, [D.Lr[0], D.Lr[1], zb], { off: [0.3, 0.4, 0.4] });
      labelW("Хазайлгах цилиндр", P.tcyl, [D.Zt[0] - 0.4, D.Zt[1], 0], { off: [0, 0.45, 0.2] }); labelW("Гол хуваарилагч", P.mcv, [0.6, D.yFt + 0.22, 0.05], { off: [-0.2, 0.55, 0.3] });
      labelW("Насос", P.pump, [xT0 + 0.3, yK + 0.5 * sc, 0.16 * sc], { off: [0, 0.5, 0.3], group: "wi" }); labelW("Аккумулятор", P.acc1, [-0.4, yD + 0.35, -0.32], { off: [0.2, 0.45, -0.2] }); },
    E: (P) => { labelW("Аккумулятор", P.batt1, [xS - 0.75 * sc, 0.74, W / 2 - 0.1], { off: [0, -0.4, 0.4] }); labelW("Гол таслуур", P.iso, [xS - 0.08, yD + 0.05, W / 2], { off: [0.2, 0.45, 0.3] });
      labelW("Цахилгааны самбар", P.epanel, [xS + 0.12 + 0.27 * sc, yD + 0.5, -0.05], { off: [0, 0.5, -0.2] }); labelW("Урд гэрэл", P.light_f, [xF + 0.12, 2 * r + 0.22, zt], { off: [0.3, 0.35, 0.2] });
      labelW("Гал унтраах сав", P.fagent, [xc0 + 0.14, yD + 0.55, -0.3], { off: [-0.2, 0.55, -0.3] }); if (P.lidar1) labelW("Лазер сканнер", P.lidar1, [xF + r + 0.12, 2 * r * 0.72, W / 2 - 0.12],
        { off: [0.3, 0.3, 0.3] }); if (P.ant) labelW("Антен", P.ant, [xS - 0.3, yH + 0.6, -(W / 2 - 0.3)], { off: [0, 0.3, -0.2] }); },
    F: (P) => { labelW("Шанага", P.bkt, [xLip - D.Bd * 0.4, D.Bh, D.Bw / 2], { off: [0.2, 0.45, 0.3] }); labelW("Сум", P.boom, [D.Pm[0], D.Pm[1] + 0.1, zb], { off: [0, 0.5, 0.4] });
      labelW("Z-хөшүүрэг", P.bcrank, [D.Zt[0], D.Zt[1] + 0.05, 0], { off: [-0.1, 0.45, 0.1] }); labelW(S.cab === "canopy" ? "Халхавч ROPS/FOPS" : "Бүхээг ROPS/FOPS", P.cab, [(xc0 + xc1) / 2, H, zc1],
        { off: [0, 0.4, 0.3] }); labelW("Шат", P.ladder, [(xc0 + xc1) / 2 + 0.15, 0.5, W / 2 + 0.06], { off: [0.2, -0.3, 0.4] }); labelW("Ир", P.lip, [xLip, 0.1, D.Bw / 2 - 0.3], { off: [0.4, -0.2, 0.3] }); },
  };
  /* ---- суурь = эд анги биш бүрэлдэхүүн + бусад ажлын байрын эд ангиуд. Бүрэлдэхүүнийг «аль ажлын байруудын
     суурьт орох» гарын үсгээр блок болгож, блок бүрийг нэг удаа нэгтгэн геометрийг нь ажлын байрууд хооронд
     хуваалцана (машиныг ажлын байр бүрт дахин барихгүй) ---- */
  const USED = new Map(SCOPES.map((Sc) => { const u = new Set(); for (const p of Sc.parts) if (!p.op && !p.fixed) for (const c of p.c || [p.k]) u.add(c); return [Sc.k, u]; }));
  const BLK = new Map(), GC = new Map();
  for (const k of ALL) {
    const on = SCOPES.filter((Sc) => !USED.get(Sc.k).has(k)).map((Sc) => Sc.k); if (!on.length) continue;
    const key = on.join(","); let e = BLK.get(key); if (!e) BLK.set(key, (e = { on: new Set(on), keys: [] })); e.keys.push(k);
  }
  function baseOf(sk) {
    const out = [];
    for (const [key, e] of BLK) {
      if (!e.on.has(sk)) continue;
      let L = GC.get(key);
      if (!L) { const b = new K.Bag(); for (const k of e.keys) if (C[k].fill) C[k].fill(b); L = b.list(); GC.set(key, L); }
      for (const [geo, mt] of L) out.push(new T.Mesh(geo, mt));
    }
    for (const k of ALL) if (C[k].objs && !USED.get(sk).has(k)) out.push(...C[k].objs());
    return out;
  }
  for (const Sc of SCOPES) {
    const sk = Sc.k, parts = Sc.parts, opKeys = parts.filter((p) => p.op).map((p) => p.k);
    Sc.y = 0; Sc.area = { x: [xE - 0.2, xLip + 0.2], z: [W / 2 + 1.1, W / 2 + 7.5] };
    Sc.make = (g) => {
      const P = {};
      P[Sc.base] = K.grp(null, Sc.base, baseOf(sk));
      for (const p of parts) if (!p.op && !p.fixed) P[p.k] = build(p.k, p.c || [p.k]);
      opObjs(g, sk, opKeys);
      try { LBL[sk](P); } catch (err) { console.error(err); }
      return P;
    };
    for (const p of parts) if (p.op) p.run = (t) => runOp(sk, p.k, t);
  }

  /* ---- чадлын урсгал, малталтын хүрээ ---- */
  const flowG = new T.Group(); flowG.name = "flow"; flowG.visible = false; V.root.add(pick0(flowG));
  const FP = [], dotG = K.sphere(0.07, 10, 8);
  const fmat = (hex) => { const m = new T.MeshBasicMaterial({ color: hex, depthTest: false, transparent: true, opacity: 0.95 }); m.userData.own = true; m.userData.keep = true; return m; };
  const FMP = fmat(0xff7a00), FMF = fmat(0x22e07a);
  const pth = (pts, mt) => { const seg = []; let len = 0; for (let i = 1; i < pts.length; i++) {
    const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]); seg.push(l); len += l; }
    const n = Math.max(3, Math.round(len / 0.28)), im = new T.InstancedMesh(dotG, mt, n); im.frustumCulled = false; im.renderOrder = 20; im.userData.noPick = true; im.userData.noBounds = true;
    flowG.add(im); FP.push({ pts, seg, len, n, im }); };
  const fc = (ftk) => [(D.xS - 1.05 * sc + D.xS) / 2, 0.9, -W / 2 + 0.3];
  pth([fc(), [xE0 + 0.45 * sc, yK + 0.2, -0.55 * sc], [(xE0 + xE1) / 2, yK + 0.55 * sc, -0.1]], FMF);
  const tm = [(xT0 + xT1) / 2, yK, 0];
  pth([[(xE0 + xE1) / 2, yK + 0.2, 0], [xE1, yK, 0], [xT0, yK, 0], tm, [xT1, r - 0.02, 0], [xR - 0.44 * sc, r, 0], [xR, r, 0], [xR, r, zt]], FMP);
  pth([[xR, r, 0], [xR, r, -zt]], FMP);
  pth([tm, [xT1 + 0.04, yK + 0.26 * sc, -0.28 * sc], [-0.45, r + 0.04, -0.05], [xF - 0.44 * sc, r, 0], [xF, r, 0], [xF, r, zt]], FMP);
  pth([[xF, r, 0], [xF, r, -zt]], FMP);
  let flowT = 0; const _m = new T.Matrix4(), _p = new T.Vector3(), _q = new T.Quaternion(), _s = new T.Vector3(1, 1, 1);
  function flowTick(dt) {
    flowT += dt * 0.9;
    for (const f of FP) for (let i = 0; i < f.n; i++) {
      let s = (((i / f.n) * f.len + flowT) % f.len + f.len) % f.len, j = 0; while (j < f.seg.length - 1 && s > f.seg[j]) { s -= f.seg[j]; j++; }
      const a = f.pts[j], c = f.pts[j + 1], t = f.seg[j] > 0 ? Math.min(1, s / f.seg[j]) : 0; _p.set(a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t, a[2] + (c[2] - a[2]) * t);
      f.im.setMatrixAt(i, _m.compose(_p, _q, _s));
    }
    for (const f of FP) f.im.instanceMatrix.needsUpdate = true;
  }
  flowTick(0);
  // малталтын хүрээ (нуман дээвэртэй): урд, хойд хүрээ ба шалны шугам
  const dimG = new T.Group(); dimG.name = "drift"; V.root.add(pick0(dimG));
  let dimMesh = null; const dLbl = [];
  // нуман дээвэр: сум f, радиус R, нумын төв (y = cy, z = 0); хүрээ ба багтах тооцоо хоёулаа үүнийг ашиглана
  function driftArc(w, h) { const f = Math.min(w / 4, h * 0.45), R = (w * w / 4 + f * f) / (2 * f); return { f, R, cy: h - R }; }
  function driftPts(w, h) { const { f, R, cy } = driftArc(w, h), a0 = Math.asin(Math.min(1, w / 2 / R)), o = [[0, -w / 2], [h - f, -w / 2]];
    for (let i = 1; i < 16; i++) { const a = -a0 + (2 * a0 * i) / 16; o.push([cy + R * Math.cos(a), R * Math.sin(a)]); } o.push([h - f, w / 2], [0, w / 2]); return o; }
  function updDrift() {
    if (dimMesh) { dimMesh.geometry.dispose(); dimG.remove(dimMesh); dimMesh = null; }
    const pr = driftPts(calc.dw, calc.dh), gs = [];
    for (const x of [xLip + 0.6, xE - 0.6]) gs.push(K.prep(K.tube(pr.map((p) => [x, p[0], p[1]]), 0.025, 48, 6)));
    for (const z of [-calc.dw / 2, calc.dw / 2]) gs.push(K.prep(K.rodG([xE - 0.6, 0.01, z], [xLip + 0.6, 0.01, z], 0.015, 0.015, 6)));
    dimMesh = new T.Mesh(K.merge(gs), MT.dim); gs.forEach((g) => g.dispose()); dimMesh.userData.noPick = true; dimMesh.userData.noBounds = true; dimG.add(dimMesh);
    const c = calcV(); try { if (dLbl[0]) dLbl[0].set(`Малталт ${nf(calc.dw, 1)} × ${nf(calc.dh, 1)} м`); if (dLbl[1]) dLbl[1].set(`Хажуугийн зай ${nf(c.cs, 2)} м · дээд зай ${nf(c.ct, 2)} м`); } catch {}
  }

  /* ---- төлөв, тооцоо ---- */
  let xr = false, sys = false, flow = false, drift = false, A = null, visKey = "";
  const calc = { rho: 2.8, ks: 1.5, kd: 0.9, Ld: 200, gr: 8, dw: S.drift[0], dh: S.drift[1], th: 7 };
  const PR = { rho: [2.0, 4.0], ks: [1.2, 1.8], kd: [0.7, 1.1], Ld: [50, 600], gr: [0, 20], dw: [3.0, 7.0], dh: [3.0, 7.0], th: [4, 10] };
  const ETA = 0.65, FR = 0.03, VMAX = 20, VDN = 12, TL = 45, TD = 20, TM = 30, KT = 0.8;
  function calcV() {
    const { rho, ks, kd, Ld, gr, dw, dh, th } = calc, mb = (S.V * rho * kd) / ks, util = (mb / S.pay) * 100, me = Math.min(mb, S.pay);
    const Gl = (S.m + me) * 9.81, Ge = S.m * 9.81, i = gr / 100;
    const vl = Math.min(VMAX, ((S.P * ETA) / (Gl * (i + FR))) * 3.6), ve = Math.min(gr > 0 ? VDN : VMAX, ((S.P * ETA) / (Ge * Math.max(FR, FR - i + 0.0001))) * 3.6);
    const tl = (Ld / (vl / 3.6)), te = (Ld / (ve / 3.6)), tc = TL + tl + TD + te + TM, Qh = (me * 3600 / tc) * KT, Qs = Qh * th;
    // багтах эсэх — машины дээд булангаар (W_м/2, H_м): дээд зай = нумын өндөр y(W_м/2) − H_м;
    // хажуугийн зай = H_м нумын эхлэлээс (H − f) дээш бол z_нум(H_м) − W_м/2, эс бөгөөс (B − W_м)/2
    const Wm = Math.max(S.W, S.bw), Hm = S.H, { f, R, cy } = driftArc(dw, dh), zc = Math.min(Wm / 2, dw / 2), onArc = Hm > dh - f;
    const ct = cy + Math.sqrt(Math.max(0, R * R - zc * zc)) - Hm, cs = onArc ? Math.sqrt(Math.max(0, R * R - (Hm - cy) ** 2)) - Wm / 2 : (dw - Wm) / 2;
    return { mb, util, me, vl, ve, tl, te, tc, Qh, Qs, cs, ct, Wm, f, R, cy, onArc };
  }
  const applyXr = () => {
    const on = xr;
    if (MT.shell.transparent !== on) { MT.shell.transparent = on; MT.shell.opacity = on ? 0.14 : 1; MT.shell.depthWrite = !on; MT.shell.needsUpdate = true; }
    V.root.traverse((m) => { if (m.isMesh && m.material === MT.shell) m.userData.noPick = on; });
  };
  const SYS0 = Object.fromEntries(Object.keys(SYS).map((k) => [k, "#" + MT[k].color.getHexString()]));
  const applySys = () => { for (const k of Object.keys(SYS)) MT[k].color.set(sys ? SYS[k] : SYS0[k]); };
  const GROUND = [S.L + 8, W + 16];
  const setGround = () => { try { V.ground({ size: GROUND, y: 0 }); } catch {} };
  function syncVis() {
    if (!A) return;
    const view = A.mode === "view", ex = A.ex, k = [A.scope, view, ex > 0.12, ex < 0.02, xr, flow, drift].join("|");
    if (k === visKey) return;
    visKey = k;
    try { V.labelGroup("wl", view); V.labelGroup("wi", view && (xr || ex > 0.12)); V.labelGroup("dim", view && ex < 0.02 && drift); } catch {}
    flowG.visible = flow && view && ex < 0.02; dimG.visible = drift && view && ex < 0.02;
    applyXr();
  }
  dLbl.push(label(" ", dimG, [xLip + 0.6, calc.dh, 0], { group: "dim", bg: "#7a5a06", prio: 4, off: [0.3, 0.35, 0] }));
  dLbl.push(label(" ", dimG, [xLip + 0.6, 0.05, calc.dw / 2], { group: "dim", bg: "#7a5a06", prio: 4, off: [0.3, -0.25, 0.3] }));
  updDrift();
  function calcHtml() {
    const c = calcV(), { rho, ks, kd, Ld, gr, dw, dh, th } = calc;
    const ok = (b) => (b ? "<b style=\"color:#16a34a\">тэнцэнэ</b>" : "<b style=\"color:#dc2626\">тэнцэхгүй</b>");
    return `<b>Шанагын ачаа</b>: m = V·ρ·K<sub>д</sub>/K<sub>с</sub> = ${nf(S.V, 1)}·${nf(rho, 2)}·${nf(kd, 2)}/${nf(ks, 2)} = <b>${nf(c.mb, 1)} т</b> — даацын ${nf(c.util, 0)} %`
      + (c.util > 100 ? " (хэт ачаалал: шанагыг дутуу дүүргэнэ, тооцоонд даацаар)" : "") + "<br>"
      + `<b>Хурд</b>: ачаатай өгсөхөд v = P·η/(G·(i + f)) = ${nf(c.vl, 1)} км/ц, хоосон уруудахад ${nf(c.ve, 1)} км/ц (i = ${nf(gr, 0)} %, f = ${nf(FR * 100, 0)} %, η = ${ETA})<br>`
      + `<b>Мөчлөг</b>: ачих ${TL} с + ачаатай ${nf(c.tl, 0)} с + буулгах ${TD} с + хоосон ${nf(c.te, 0)} с + маневр ${TM} с = <b>${nf(c.tc, 0)} с</b> (L = ${nf(Ld, 0)} м)<br>`
      + `<b>Бүтээмж</b>: Q = m·3600/t·K<sub>ц</sub> = ${nf(c.Qh, 0)} т/ц (K<sub>ц</sub> = ${KT}); ээлжид ${nf(th, 1)} ц → <b>${nf(c.Qs, 0)} т/ээлж</b><br>`
      + `<b>Малталт</b> ${nf(dw, 1)} × ${nf(dh, 1)} м, нуман дээвэр: f = ${nf(c.f, 2)} м, R = (B²/4 + f²)/(2f) = ${nf(c.R, 2)} м, төв y<sub>c</sub> = H − R = ${nf(c.cy, 2)} м; `
      + `машин ${nf(c.Wm, 2)} × ${nf(S.H, 2)} м — дээд булангаар шалгана:<br>`
      + `дээд зай y<sub>c</sub> + √(R² − (W<sub>м</sub>/2)²) − H<sub>м</sub> = ${nf(c.ct, 2)} м ${ok(c.ct >= 0.5)}, хажуугийн зай `
      + (c.onArc ? `√(R² − (H<sub>м</sub> − y<sub>c</sub>)²) − W<sub>м</sub>/2 (машины орой нуман хэсэгт)` : `(${nf(dw, 1)} − ${nf(c.Wm, 2)})/2`)
      + ` = ${nf(c.cs, 2)} м ${ok(c.cs >= 0.6)} (сургалтын шаардлага: хажуу тус бүр ≥ 0.6 м, дээд ≥ 0.5 м).`;
  }
  A = KA.create(V, X, {
    scopes: SCOPES, seed: 11, title: TITLE, level: "Засвар үйлчилгээ — сургалтын загвар", defectRate: 0.25, minDefects: 2,
    intro: "«Ажлын байр»-аа сонгож, «Задралын зэрэг»-ээр ачигчийг задлан эд анги дээр дарж нэр, үүргийг уншаарай. " +
      "«Задлах дасгал» — аюулгүй ажилбар, зөв дараалал ба хэмжилт; «Угсрах дасгал» — буцааж угсрах. Бүх норм — сургалтын утга.",
    onChange(ev) {
      if (ev.type === "scope") { setGround(); visKey = ""; }
      if (ev.type === "explode" && ev.t > 0.05) X.step(0);
      if (ev.type === "done") X.step(ev.mode === "strip" ? 2 : 3);
      if (ev.type === "mode" || ev.type === "scope" || ev.type === "sync" || ev.type === "explode") syncVis();
    },
  });
  setGround(); syncVis();
  const tyreN = { lh410: "17.5R25", lh515i: "26.5R25", lh517i: "29.5R25", st14: "26.5R25" }[mode];
  return {
    title: TITLE,
    goal: `${S.n} далд уурхайн ачигчийн (LHD, ≈${S.pay} т) бүтцийг рам ба нугас, хөдөлгүүр, дамжуулга, гидравлик, цахилгаан, ажлын тоноглол ба бүхээгийн 6 ажлын байраар судалж; ` +
      "аюулгүй ажилбар (нугасны түгжээ, LOTO, даралт бууруулах, шанагыг газарт буулгах)-тай зөв дарааллаар задалж угсран, засварын хэмжилтийг нормтой харьцуулах; шанагын дүүргэлт, " +
      "тээврийн мөчлөг, ээлжийн бүтээмж, малталтад багтах эсэхийг тооцох.",
    kit: [`${S.n} ангиллын далд уурхайн ачигчийн сургалтын 3D загвар`, "Кран, дүүжлүүр, гидравлик домкрат, даацтай тулгуур, нугасны түгжээ", "LOTO цоож, хаяг; гал унтраах системийн шпилька",
      "Хэмжих хэрэгсэл: штангенциркуль, микрометр, индикатор, щуп, хээ хэмжигч, хэт авианы зузаан хэмжигч", "Манометр, мегомметр, мультиметр, батарейн тестер, оношлогооны компьютер",
      "Шингэн юүлэх тавиур сав, модон дэвсгэр, дугуйн тэрэг, момент түлхүүр"],
    theory: `<h4>Далд уурхайн ачигч (LHD)</h4><p>LHD (load–haul–dump) нь овоолгоос шанагаар ачиж, ойрын зайд (ихэвчлэн 50–500 м) зөөж, хүдэр унагах нүх эсвэл автосамосвалд буулгадаг <b>нам, урт</b>
машин. Малталтын хэмжээнд багтахын тулд өндөр нь бага, бүхээг нь хажуу тийш суусан: оператор урагш, хойш хоёуланг нь эргэлгүй харна. Эргэлт нь <b>хугалагдах рам</b>-аар: урд ба хойд хагас рам босоо
хоёр <b>нугасны хуруу</b>-гаар холбогдож, хоёр <b>жолооны цилиндр</b> эргүүлнэ.</p>
<h4>Энэ загвар: ${S.n}</h4><p>Даац ≈${S.pay} т, шанага ≈${S.V} м³, хөдөлгүүр ≈${S.P} кВт, ажлын масс ≈${S.m} т, урт ≈${S.L} м, өргөн ≈${S.W} м, өндөр ≈${S.H} м, дугуй ${tyreN}.
${S.cab === "canopy" ? "Задгай хамгаалах халхавчтай (ROPS/FOPS)." : S.cab === "round" ? "Бөөрөнхий дээвэртэй битүү бүхээгтэй, алсын удирдлагад бэлтгэсэн антентай." : "Битүү бүхээгтэй."}
${S.auto ? "«i» загвар: малталтын ханыг хэмжих лазер сканнер, камер, утасгүй холбоогоор автомат ба алсын удирдлагад ажиллана." : ""}
Ирний хамгаалалт — ${S.get === "teeth" ? "шүдтэй" : S.get === "shroud" ? "солигдох малгайтай (shroud)" : "боолттой ир"}.
<i>Хэмжээ, норм — сургалтын утга; үйлдвэрлэгчийн албан ёсны өгөгдөл, засварын гарын авлага биш.</i></p>
<h4>Системүүд</h4><p><b>Чадлын урсгал</b>: түлш → дизель хөдөлгүүр → <b>гидротрансформатор</b> → <b>хурдны хайрцаг</b> (powershift, дамжуулах хайрцагтай) → кардан гол → урд ба хойд <b>гүүр</b> (дифференциал)
→ <b>захын планетар редуктор</b> → дугуй. Тоормос — захын редуктор доторх тосонд ажиллах <b>нойтон олон дискт</b>, аккумуляторын даралтаар; зогсоолын тоормос — пүршээр барьж, гидравликаар суллагдана (SAHR).
<b>Гидравлик</b>: насос → гол хуваарилагч → өргөх 2 цилиндр, хазайлгах цилиндр (<b>Z-хөшүүрэг</b>); жолооны хуваарилагч → жолооны цилиндр. <b>Цахилгаан</b>: 2 × 12 В аккумулятор (24 В) → гол таслуур
→ самбар → хянагч (ECU), гэрэл, камер, мэдрэгч. Хөдөлгүүрийн тасалгаанд <b>галын мэдрэгч шугам</b> ба хуурай нунтгийн <b>гал унтраах систем</b>, яндангийн <b>цэвэршүүлэгч (DPF)</b> бий — далд уурхайн агаарт заавал.</p>
<h4>Тооцоо</h4><p>Шанагын ачаа: <b>m = V·ρ·K<sub>д</sub>/K<sub>с</sub></b> (ρ — бүтэн чулуулгийн нягт, K<sub>с</sub> — сийрэгжилт, K<sub>д</sub> — дүүргэлт). Хурд: зүтгэлтийн чадал P·η ба нийт эсэргүүцэл
G·(i + f)-ээс <b>v = P·η / (G·(i + f))</b>, хязгаар ${VMAX} км/ц, уруудахад ${VDN} км/ц. Мөчлөг: <b>t = t<sub>ачих</sub> + L/v<sub>ач</sub> + t<sub>буулгах</sub> + L/v<sub>хоосон</sub> + t<sub>маневр</sub></b>.
Бүтээмж: <b>Q = m·3600/t·K<sub>ц</sub></b> т/ц, ээлжид Q·T. Малталтад багтах: малталт нуман дээвэртэй (сум f = min(B/4, 0.45·H), радиус R = (B²/4 + f²)/(2f),
төв y<sub>c</sub> = H − R) тул машины <b>дээд булангаар</b> шалгана: дээд зай <b>y<sub>c</sub> + √(R² − (W<sub>м</sub>/2)²) − H<sub>м</sub></b>; хажуугийн зай — машины орой ханын
хэсэгт (H<sub>м</sub> ≤ H − f) бол <b>(B − W<sub>м</sub>)/2</b>, нуман хэсэгт бол <b>√(R² − (H<sub>м</sub> − y<sub>c</sub>)²) − W<sub>м</sub>/2</b>.</p>
<h4>Засвар үйлчилгээний хэмжилт</h4><p>Хээний гүн, тоормосны дискний зузаан, нугасны хурууны завсар, хачийн люфт, азотын даралт, шүүлтүүрийн эсэргүүцэл, тусгаарлагчийн эсэргүүцэл, ир ба ёроолын элэгдэл
зэргийг нормтой харьцуулна: <b>Тэнцсэн</b> / <b>Засварлах</b> / <b>Солих</b>. Бүх норм — <b>сургалтын утга</b> (* тэмдэгтэй); бодит засварт тухайн машины ашиглалт, засварын баримт бичгийг мөрдөнө.</p>`,
    safety: "Машиныг тэгш, бат хөрстэй газарт зогсоож, шанагыг газарт хавтгай буулгана; зогсоолын тоормос тавьж, дугуйг тулгуурлана. Нугасны түгжээг тавьсны дараа л нугасны орчимд ажиллана. " +
      "Хөдөлгүүрийг унтрааж, гол таслуурыг LOTO-оор түгжиж, тэжээлгүйг шалгана. Гидравлик ба тоормосны аккумуляторын даралтыг бууруулна; даралттай шлангийг хэзээ ч бүү сал. " +
      "Дугуйг салгахын өмнө даралтыг бүрэн гаргана. Өргөсөн ачааны доор, зөвхөн домкратаар өргөсөн машины доор зогсохгүй. Гал унтраах системийг шпилькээр түгжинэ. Халуун тос, яндан — хамгаалах хэрэгсэлтэй.",
    steps: ["«Ажлын байр»-аа сонгож (Рам, нугас, дугуй · Хөдөлгүүр · Дамжуулга · Гидравлик · Цахилгаан · Ажлын тоноглол, бүхээг), «Задралын зэрэг»-ээр задлан эд анги бүр дээр дарж нэр, үүргийг уншина",
      "«Хаалт, бүхээгийг тунгалаг», «Системийг өнгөөр ялгах», «Чадлын урсгал»-ыг асааж систем бүрийн байрлал, урсгалыг харна",
      "«Задлах дасгал»: аюулгүй ажилбараас эхэлж зөв дарааллаар салгаж, хэмжилтийг нормтой харьцуулан Тэнцсэн / Засварлах / Солих гэж шийднэ",
      "«Угсрах дасгал»: эсрэг дарааллаар угсарч, угсралтын дараах туршилтыг (даралт, момент, тоормос) шийднэ",
      "ρ, K_с, K_д, L, i, малталтын хэмжээг өөрчилж «Мөчлөг, бүтээмжийг тооцох»-ыг дарна"],
    params: [...A.params(),
      { k: "xr", n: "Хаалт, бүхээгийг тунгалаг", bool: true, v: false },
      { k: "sys", n: "Системийг өнгөөр ялгах (гидравлик, цахилгаан, хөргөлт, түлш)", bool: true, v: false },
      { k: "flow", n: "Чадлын урсгалыг харуулах", bool: true, v: false },
      { k: "drift", n: "Малталтын хүрээг харуулах", bool: true, v: false },
      { k: "rho", n: "Хүдрийн нягт ρ (бүтэн)", u: "т/м³", min: 2.0, max: 4.0, step: 0.05, v: 2.8 },
      { k: "ks", n: "Сийрэгжилтийн коэффициент K_с", u: "", min: 1.2, max: 1.8, step: 0.05, v: 1.5 },
      { k: "kd", n: "Шанагын дүүргэлтийн коэффициент K_д", u: "", min: 0.7, max: 1.1, step: 0.05, v: 0.9 },
      { k: "Ld", n: "Тээврийн зай L", u: "м", min: 50, max: 600, step: 10, v: 200 },
      { k: "gr", n: "Замын налуу i (ачаатай өгсөх)", u: "%", min: 0, max: 20, step: 1, v: 8 },
      { k: "dw", n: "Малталтын өргөн B", u: "м", min: 3.0, max: 7.0, step: 0.1, v: S.drift[0] },
      { k: "dh", n: "Малталтын өндөр H", u: "м", min: 3.0, max: 7.0, step: 0.1, v: S.drift[1] },
      { k: "th", n: "Ээлжийн цэвэр ажлын цаг T", u: "ц", min: 4, max: 10, step: 0.5, v: 7 }],
    actions: [...A.actions(), { k: "calc", n: "Мөчлөг, бүтээмжийг тооцох", icon: "check" }],
    chart: A.chart, cols: A.cols,
    reset() { A.reset(); X.result(null); visKey = ""; syncVis(); },
    onParam(k, v0) {
      if (A.onParam(k, v0)) { syncVis(); return; }
      if (k === "xr") { xr = !!v0; visKey = ""; syncVis(); if (xr) X.step(1); }
      else if (k === "sys") { sys = !!v0; applySys(); if (sys) X.step(1); }
      else if (k === "flow") { flow = !!v0; visKey = ""; syncVis(); if (flow) X.step(1); }
      else if (k === "drift") { drift = !!v0; visKey = ""; syncVis(); if (drift) try { V.fly({ pos: [xLip + 10, calc.dh * 0.75 + 1.6, 3.6], target: [xF, calc.dh * 0.42, 0] }, 1.2); } catch {} }
      else if (PR[k]) { const x = +v0; if (Number.isFinite(x)) calc[k] = clamp(x, PR[k][0], PR[k][1]); if (k === "dw" || k === "dh") updDrift(); }
    },
    onAction(k, d) {
      if (A.onAction(k, d)) {
        const Sc = SCOPES.find((x) => x.k === A.scope);
        if (Sc && (k === "a_explode" || k === "a_assemble")) try { V.fly(k === "a_explode" ? "ex" : Sc.views[0].k, 1.4); } catch {}
        syncVis(); return;
      }
      if (k === "calc") { X.result(calcHtml()); X.step(4); }
    },
    tick(dt) { A.tick(dt); syncVis(); if (flowG.visible) flowTick(clamp(+dt || 0, 0, 0.1)); },
    read() {
      const c = calcV();
      return [...A.read(), ["Шанагын ачаа m = V·ρ·K_д/K_с", nf(c.mb, 1), "т"], ["Даацын ашиглалт", nf(c.util, 0), "%"], ["Ачаатай хурд (өгсөхөд)", nf(c.vl, 1), "км/ц"],
        ["Мөчлөгийн хугацаа", nf(c.tc, 0), "с"], ["Бүтээмж", nf(c.Qh, 0), "т/ц"], ["Ээлжийн бүтээмж", nf(c.Qs, 0), "т/ээлж"], ["Хажуугийн зай", nf(c.cs, 2), "м"], ["Дээд зай", nf(c.ct, 2), "м"]];
    },
    busy: () => A.busy(),
    snap: () => ({ ...A.snap(), c: { ...calc, xr: xr ? 1 : 0, sys: sys ? 1 : 0, fl: flow ? 1 : 0, dr: drift ? 1 : 0 } }),
    load(s) {
      A.load(s);
      const c = s && typeof s.c === "object" && s.c ? s.c : null;
      if (c) {
        for (const k of Object.keys(PR)) { const x = +c[k]; if (Number.isFinite(x)) calc[k] = clamp(x, PR[k][0], PR[k][1]); }
        xr = c.xr === 1; flow = c.fl === 1; drift = c.dr === 1; const sy = c.sys === 1; if (sy !== sys) { sys = sy; applySys(); }
        updDrift();
      }
      visKey = ""; syncVis();
    },
    dispose() {
      try { A.dispose(); } catch (err) { console.error(err); }
      for (const l of labels) try { l.remove(); } catch {}
      const seen = new Set();
      V.root.traverse((m) => { if (m.geometry && !seen.has(m.geometry)) { seen.add(m.geometry); m.geometry.dispose(); }
        for (const x of [].concat(m.material || [])) if (x && x.userData && x.userData.own && !seen.has(x)) { seen.add(x); x.dispose(); } });
      const wp = C._proto(); if (wp) wp.traverse((m) => { if (m.geometry && !seen.has(m.geometry)) { seen.add(m.geometry); m.geometry.dispose(); } for (const x of [].concat(m.material || [])) if (x && x.userData
        && x.userData.own && !seen.has(x)) { seen.add(x); x.dispose(); } });
      for (const x of Object.values(MT)) if (x && x.userData && x.userData.own && !seen.has(x)) { seen.add(x); x.dispose(); }
      for (const L of GC.values()) for (const [geo] of L) if (!seen.has(geo)) { seen.add(geo); geo.dispose(); }
      GC.clear(); if (!seen.has(dotG)) dotG.dispose();
      V.dispose();
    },
  };
}

L.sim("ulh", (X, mode) => lab(X, SPEC[mode] ? mode : "lh410"));
})();
