/* surgalt.mn — Лаборатори «Далд уурхайн Jumbo өрмийн машин»: хоёр сумтай малталтын өрмийн машиныг 5 ажлын байраар (тээвэрлэгч ба тулгуур ·
   дизель ба дамжуулга · гидравлик станц, ус, агаар · цахилгаан систем · сум ба өрмийн тоноглол) задлах, хэмжих, угсрах;
   мөргөцгийн талбай, цооногийн тоо (тор), нэг тэсэлгээний ахиц, өрөмдөх хугацааны тооцоо (ujm.jumbo).
   3D — SGPro (lab-pro.js); задлах/угсрах — SGProAsm (lab-pro-asm.js). Нэг параметрт бүтээгч: dims(SPEC[горим]).
   Координат (1 = 1 м): x — машины дагуу (+x урагш, мөргөцөг тал), y — дээш (газар y = 0), z — хөндлөн (+z баруун, удирдлагын шүүгээний тал).
   Машин өрөмдөх байрлалд: тулгуур газарт, хоёр сум мөргөцөгт чиглэсэн. Бүх хэмжээ, норм — сургалтын утга. Санамсаргүй тоо ашиглахгүй. */
(() => {
"use strict";
const L = window.SGLab;
if (!L || !L.sim) return;

const TAU = Math.PI * 2;
const nf = (v, d) => (Number.isFinite(v) ? v.toFixed(d) : "—");
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp3 = (a, c, t) => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t, a[2] + (c[2] - a[2]) * t];
const add3 = (a, dx, dy, dz) => [a[0] + dx, a[1] + dy, a[2] + dz];

/* ======================= загвар (ангиллын ойролцоо сургалтын утга) =======================
   W, H — өргөн, халхавчны өндөр · m — масс, т · Pd — тээвэрлэх дизель, кВт · Pe — өрмийн цахилгаан мотор (2 ш), кВт · U — тэжээлийн хүчдэл, В ·
   td, tw — дугуй · wb — тэнхлэг хоорондын зай · Lb — сумны урт · feed — тэжээгчийн урт · rod — штанганы урт · bit — хошууны диаметр, мм · xFace — мөргөцгийн зай */
const SPEC = {
  jumbo: { n: "Хоёр сумтай Jumbo өрмийн машин", W: 2.5, H: 3.0, m: 28, Pd: 110, Pe: 55, U: 1000, td: 1.28, tw: 0.4, wb: 3.6, Lb: 3.5, feed: 6.1, rod: 4.9, bit: 48,
    xFace: 10.4, col: "#f0b323", drill: "#3a3f44", reach: [7.0, 6.5] },
};

function dims(S) {
  const r = S.td / 2, tw = S.tw, W = S.W, wb = S.wb, xF = 1.5, xR = xF - wb;
  const zt = W / 2 - tw / 2 - 0.03, zr = 0.42, yD = 1.15, yFD = 1.42, yPD = 1.45, xN = 3.35, xB = 3.2, yB = 1.35;
  const xc0 = 0.45, xc1 = 2.6, zc = 1.2, yRf = S.H;
  const RC = [-4.55, 2.24, 0], Rr = 0.74;
  const xFace = S.xFace, xf1 = xFace - 0.1, xf0 = xf1 - S.feed;
  // хоёр сумны тэжээгчийн тэнхлэг (өрөмдөх байрлал): 1 — баруун дээд, 2 — зүүн доод
  const FE = [{ y: 2.5, z: 1.2, s: 1 }, { y: 1.3, z: -1.0, s: -1 }].map((f) => {
    const P0 = [xB, yB, f.s * 0.6], dy = f.y - 0.36 - yB, dz = f.z - P0[2], dx = Math.sqrt(Math.max(1, S.Lb * S.Lb - dy * dy - dz * dz));
    return Object.assign(f, { P0, P1: [xB + dx, f.y - 0.36, f.z], yd: f.y + 0.24 });
  });
  return { r, tw, W, wb, xF, xR, zt, zr, yD, yFD, yPD, xN, xB, yB, xc0, xc1, zc, yRf, RC, Rr, xFace, xf0, xf1, FE, H: S.H,
    xE: -4.55, xe0: -3.22, xe1: -4.1, ye: 0.86, xt0: -2.8, xt1: -3.2, yU: 1.0, yL: 0.42 };
}

/* ======================= геометрийн хэрэгсэл ======================= */
function kit(V) {
  const T = V.THREE, G3 = window.SG3D || {}, hi = V.quality !== "lo";
  const q = (n) => Math.max(3, Math.round(n * (hi ? 1 : 0.6)));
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
  class Bag {
    constructor() { this.L = new Map(); }
    add(mt, g) {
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
  function shape(pts) { return new T.Shape(pts.map((p) => new T.Vector2(p[0], p[1]))); }
  const arc = (cx, cy, r, a0, a1, n = 12) => { const o = []; for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; o.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return o; };
  const ext = (sh, depth, bev = 0.003, cs = 12) => new T.ExtrudeGeometry(sh, { depth, bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelSegments: 1, curveSegments: q(cs) }).translate(0, 0, -depth / 2);
  const _up = new T.Vector3(0, 1, 0), _x = new T.Vector3(1, 0, 0);
  // хоёр цэгийн хоорондох цилиндр (r0 — a тал, r1 — b тал)
  function rodG(a, b, r0, r1 = r0, seg = 12) {
    const A = new T.Vector3(a[0], a[1], a[2]), d = new T.Vector3(b[0], b[1], b[2]).sub(A), l = d.length() || 1e-3;
    return cyl(r1, r0, l, seg).translate(0, l / 2, 0).applyQuaternion(new T.Quaternion().setFromUnitVectors(_up, d.normalize())).translate(A.x, A.y, A.z);
  }
  // хоёр цэгийн хоорондох тэгш өнцөгт хөндлөн огтлолтой цацраг (сум)
  function beamG(a, b, h, w, rr = 0.02) {
    const A = new T.Vector3(a[0], a[1], a[2]), d = new T.Vector3(b[0], b[1], b[2]).sub(A), l = d.length() || 1e-3;
    return rbox(l, h, w, rr).translate(l / 2, 0, 0).applyQuaternion(new T.Quaternion().setFromUnitVectors(_x, d.normalize())).translate(A.x, A.y, A.z);
  }
  const _b = new T.Box3(), _bb = new T.Box3();
  function grp(bag, name, extra = []) {
    const g = new T.Group(); g.name = name; if (bag) bag.bake(g); for (const o of extra) g.add(o);
    g.updateMatrixWorld(true); _bb.makeEmpty();
    g.traverse((m) => { if (!m.isMesh) return; if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); _bb.union(_b.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld)); });
    const c = _bb.isEmpty() ? new T.Vector3() : _bb.getCenter(new T.Vector3());
    for (const ch of g.children) ch.position.sub(c);
    g.position.copy(c); return g;
  }
  return { T, hi, q, Bag, prep, merge, box, rbox, cyl, cylX, cylZ, lathe, torus, tube, sphere, shape, arc, ext, rodG, beamG, grp };
}

/* ======================= материал ======================= */
function mats(V, S) {
  const M = V.M, T = V.THREE;
  const keep = (m) => { m.userData.own = true; m.userData.keep = true; return m; };
  const std = (c, r, mt, o = {}) => keep(new T.MeshStandardMaterial(Object.assign({ color: c, roughness: r, metalness: mt }, o)));
  const pnt = (hex, rough = 0.5) => M.paint(hex, { rough, metal: 0.3, clear: 0.12 });
  return {
    // рам — keep: «Системийг өнгөөр ялгах» үед саарал болж системүүд тодорно
    frame: keep(new T.MeshPhysicalMaterial({ color: S.col, roughness: 0.48, metalness: 0.3, clearcoat: 0.12, clearcoatRoughness: 0.3 })),
    frameD: pnt("#c8911a", 0.52), roof: pnt("#2f3337", 0.5), drill: pnt(S.drill, 0.45),
    shell: std(S.col, 0.45, 0.3), cab: std(0x8d969e, 0.45, 0.35),
    dark: pnt("#2b2f33", 0.55), eng: M.paint("#5c6166", { rough: 0.5, metal: 0.4, clear: 0.05 }), engD: M.metal("#464b50", 0.5),
    iron: M.cast("#5d6165"), steel: M.steel(), chrome: M.chrome(), alu: M.alu(), rim: pnt("#5a5f64", 0.5), wear: M.metal("#3b3e41", 0.6),
    rubber: M.rubber(), black: M.plastic("#16181b", 0.6), optic: M.plastic("#1c3446", 0.15), filt: M.plastic("#dfe3e6", 0.45), glass: M.glass({ tint: "#c9dde8", opacity: 0.26 }),
    lamp: M.emissive("#fff3d6", 1.6), amber: M.emissive("#ffae1f", 2.2), red: pnt("#c0261d", 0.45), yellow: pnt("#f2c21b", 0.45), wood: M.plastic("#8a6238", 0.85),
    stand: pnt("#d0352a", 0.5), white: M.plastic("#eef1f3", 0.4), orange: M.plastic("#ff7a1a", 0.5), green: M.plastic("#2e9e4f", 0.5),
    // системүүд (keep — «Системийг өнгөөр ялгах»-д өнгийг сольдог)
    hyd: std(0x3b4046, 0.45, 0.45), hydT: std(S.col, 0.45, 0.3), hose: std(0x15171a, 0.75, 0.05),
    ele: std(0x8d969e, 0.45, 0.35), mot: std(0x2f5f8a, 0.45, 0.35), cable: std(0x1a1b1d, 0.6, 0.05), pcab: std(0xe0661b, 0.6, 0.05),
    cool: std(0xa9b0b6, 0.42, 0.55), cHose: std(0x1f4f8a, 0.7, 0.05), fuel: std(S.col, 0.45, 0.3), fLine: std(0x15171a, 0.7, 0.1),
    dim: M.emissive("#ffd34d", 1.1),
  };
}
const SYS = { frame: "#a3aab0", shell: "#a3aab0", hyd: "#f97316", hydT: "#f97316", hose: "#fb923c", ele: "#facc15", mot: "#eab308", cable: "#fde047", pcab: "#fde047", cool: "#3b82f6", cHose: "#60a5fa",
  fuel: "#22c55e", fLine: "#4ade80" };

/* ======================= дугуй (орон нутгийн: төв 0, тэнхлэг z, гадна тал +z) ======================= */
function wheelInto(K, MT, b, D) {
  const r = D.r, w = D.tw, rr = 0.31, h = w / 2;
  const TY = [[rr + 0.005, -h * 0.82], [rr + 0.05, -h * 0.96], [r * 0.72, -h], [r * 0.9, -h * 0.95], [r - 0.03, -h * 0.8], [r - 0.03, h * 0.8], [r * 0.9, h * 0.95], [r * 0.72, h],
    [rr + 0.05, h * 0.96], [rr + 0.005, h * 0.82]];
  b.add(MT.rubber, K.lathe(TY, 48).rotateX(Math.PI / 2));
  const n = Math.max(12, Math.round((TAU * r) / (K.hi ? 0.2 : 0.3)));
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
    const a = ((i + (s > 0 ? 0.5 : 0)) * TAU) / n;
    b.add(MT.rubber, K.box(0.08, 0.045, w * 0.42).rotateY(s * 0.25).translate(0, r - 0.01, s * w * 0.22).rotateZ(a));
  }
  b.add(MT.rim, K.cyl(rr, rr, w * 0.86, 36, true).rotateX(Math.PI / 2));
  for (const s of [-1, 1]) b.add(MT.rim, K.torus(rr + 0.01, 0.017, 6, 36).translate(0, 0, s * w * 0.43));
  b.add(MT.rim, K.lathe([[0.17, 0], [rr, 0], [rr, 0.025], [0.17, 0.025], [0.17, 0]], 36).rotateX(Math.PI / 2).translate(0, 0, h * 0.2));
  b.add(MT.iron, K.lathe([[0.2, 0], [0.2, 0.08], [0.13, 0.12], [0.001, 0.13]], 28).rotateX(Math.PI / 2).translate(0, 0, h * 0.2));
  if (K.hi) for (let i = 0; i < 10; i++) { const a = (i * TAU) / 10; b.add(MT.steel, K.cylZ(0.016, 0.035, 6).translate(0.21 * Math.cos(a), 0.21 * Math.sin(a), h * 0.2 + 0.04)); }
}

/* ======================= бүрэлдэхүүн хэсгүүд ======================= */
function comps(K, MT, D, S) {
  const { r, tw, W, xF, xR, zt, zr, yD, yFD, yPD, xN, xB, yB, xc0, xc1, zc, yRf, RC, Rr, xFace, xf0, xf1, FE, xE, xe0, xe1, ye, xt0, xt1, yU, yL } = D;
  const C = {}, F = (k, fn) => { C[k] = { fill: fn }; };
  const bx = (b, mt, x0, x1, y0, y1, z0, z1, rr = 0) => b.add(mt, (rr ? K.rbox(x1 - x0, y1 - y0, z1 - z0, rr) : K.box(x1 - x0, y1 - y0, z1 - z0)).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2));
  const plate = (b, mt, pts, t, z, bev = 0.004) => b.add(mt, K.ext(K.shape(pts), t, bev).translate(0, 0, z));
  const tube = (b, mt, pts, rad, seg = 24) => b.add(mt, K.tube(pts, rad, seg, 6));
  const lamp = (b, p, d) => { b.add(MT.dark, K.rbox(0.08, 0.12, 0.2, 0.02).translate(p[0], p[1], p[2])); b.add(MT.lamp, K.box(0.012, 0.09, 0.16).translate(p[0] + d * 0.044, p[1], p[2])); };
  const fender = (b, x, z, w, a0, a1) => { const o = K.arc(x, r, r + 0.12, a0, a1, 14), i = K.arc(x, r, r + 0.08, a1, a0, 14); plate(b, MT.frame, o.concat(i), w, z, 0.003); };
  function hcyl(b, a, c, rb, rr, ax = "z") {
    const L = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]) || 1, f = 0.56, m = lerp3(a, c, f);
    const e0 = lerp3(a, c, Math.min(0.2, (rb * 1.3) / L)), e1 = lerp3(a, c, 1 - Math.min(0.15, (rr * 2.4) / L));
    b.add(MT.hyd, K.rodG(a, e0, rb * 0.72, rb * 0.72, 12)); b.add(MT.hyd, K.rodG(e0, m, rb, rb, 16)); b.add(MT.chrome, K.rodG(m, e1, rr, rr, 12)); b.add(MT.dark, K.rodG(e1, c, rr * 1.3, rr * 1.3, 10));
    const eye = (p, R) => b.add(MT.dark, (ax === "z" ? K.cylZ(R, R * 1.6, 12) : ax === "x" ? K.cylX(R, R * 1.6, 12) : K.cyl(R, R, R * 1.6, 12)).translate(p[0], p[1], p[2]));
    eye(a, rb * 0.95); eye(c, rr * 1.7);
  }
  function shaft(b, a, c, rad) {
    const L = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]) || 1, k = Math.min(0.3, 0.08 / L);
    b.add(MT.dark, K.rodG(lerp3(a, c, k), lerp3(a, c, 1 - k), rad, rad, 12));
    for (const [p, o] of [[a, c], [c, a]]) { b.add(MT.steel, K.rodG(p, lerp3(p, o, k), rad * 1.9, rad * 1.5, 12)); b.add(MT.steel, K.rodG(lerp3(p, o, k * 0.3), lerp3(p, o, k * 0.6), rad * 2.3, rad * 2.3, 12)); }
  }
  const jackAt = (b, x, z) => {
    b.add(MT.frame, K.cyl(0.1, 0.1, 0.9, 18).translate(x, 0.75, z)); b.add(MT.dark, K.cyl(0.115, 0.115, 0.05, 18).translate(x, 1.2, z));
    b.add(MT.chrome, K.cyl(0.06, 0.06, 0.28, 14).translate(x, 0.17, z)); b.add(MT.dark, K.rbox(0.34, 0.05, 0.34, 0.015).translate(x, 0.03, z));
    b.add(MT.dark, K.cyl(0.07, 0.09, 0.05, 14).translate(x, 0.07, z));
    b.add(MT.hose, K.tube([[x, 1.12, z], [x - Math.sign(x) * 0.15, 1.22, z - Math.sign(z) * 0.1], [x - Math.sign(x) * 0.35, 1.18, z - Math.sign(z) * 0.25]], 0.014, 10, 6));
  };

  /* ---- рам ---- */
  F("rframe", (b) => {
    for (const s of [-1, 1]) {
      plate(b, MT.frame, [[-0.28, r - 0.26], [-4.48, r - 0.28], [-4.48, yD], [-0.28, yD]], 0.06, s * zr, 0.004);
      // хойд хэсгийн тавцан (цахилгаан шүүгээ, гидравлик сав), эрчим хүчний станцын тавцан (дугуйн дээр)
      for (const x of [-0.36, -1.42]) bx(b, MT.frame, x - 0.03, x + 0.03, 0.4, yD, s * 1.16, s * 1.22);
      bx(b, MT.frame, -1.42, -0.36, 0.36, 0.42, s * 0.42, s * 1.22);
      fender(b, xR, s * zt, tw + 0.06, 0.25, Math.PI - 0.25);
      bx(b, MT.frame, -1.42, -3.08, yPD - 0.3, yPD - 0.02, s * 1.17, s * 1.23);
      for (const x of [-1.45, -3.05]) bx(b, MT.frame, x - 0.04, x + 0.04, yD, yPD, s * 1.12, s * 1.2);
      // ороомгийн тулгуур
      bx(b, MT.frame, RC[0] - 0.07, RC[0] + 0.07, 0.9, RC[1] + 0.05, s * 0.62, s * 0.68);
      b.add(MT.frame, K.rodG([-3.9, yPD - 0.02, s * 0.65], [RC[0] + 0.05, RC[1] - 0.25, s * 0.65], 0.04, 0.04, 8));
      b.add(MT.dark, K.cylZ(0.11, 0.08, 18).translate(RC[0], RC[1], s * 0.66));
      // шат, бариул
      if (s > 0) { for (const y of [0.45, 0.8]) bx(b, MT.dark, -0.75, -0.35, y, y + 0.03, 1.22, 1.38); b.add(MT.yellow, K.tube([[-0.3, 1.2, 1.28], [-0.25, 1.9, 1.3], [-0.3, 2.5, 1.25]], 0.018, 10, 6)); }
    }
    bx(b, MT.frame, -0.3, -1.42, yD - 0.05, yD, -1.22, 1.22);
    bx(b, MT.frame, -1.42, -3.08, yPD - 0.05, yPD, -1.22, 1.22);
    bx(b, MT.frame, -3.08, -4.45, yD - 0.05, yD, -zr, zr);
    bx(b, MT.frame, -4.45, -4.6, 0.32, 0.62, -1.22, 1.22, 0.02);
    bx(b, MT.frame, -0.26, -0.32, yL - 0.2, yU + 0.25, -zr, zr);
    for (const y of [yU, yL]) for (const dy of [-0.085, 0.085]) { bx(b, MT.frame, -0.32, 0, y + dy - 0.025, y + dy + 0.025, -0.2, 0.2); b.add(MT.frame, K.cyl(0.12, 0.12, 0.05, 22).translate(0, y + dy, 0)); }
    for (const s of [-1, 1]) { bx(b, MT.frame, -0.9, -0.7, r - 0.1, r + 0.04, s * zr, s * 0.66); b.add(MT.frame, K.cyl(0.08, 0.08, 0.15, 14).translate(-0.8, r - 0.03, s * 0.62)); }
    // хойд тулгуурын консол
    for (const s of [-1, 1]) bx(b, MT.frame, -4.75, -4.45, 1.0, 1.12, s * 0.9, s * 1.2, 0.01);
    b.add(MT.dark, K.box(0.2, 0.06, 0.4).translate(-0.35, 0.72, -0.1));
  });
  F("fframe", (b) => {
    for (const s of [-1, 1]) plate(b, MT.frame, [[0.25, r - 0.24], [xN - 0.1, r - 0.28], [xN, r - 0.15], [xN, yD], [0.25, yD]], 0.06, s * zr, 0.004);
    bx(b, MT.frame, 0.28, 0.34, yL - 0.12, yU + 0.12, -zr, zr);
    for (const y of [yU, yL]) { bx(b, MT.frame, 0, 0.3, y - 0.035, y + 0.035, -0.17, 0.17); b.add(MT.frame, K.cyl(0.12, 0.12, 0.07, 22).translate(0, y, 0)); }
    // бүхээгийн тавцан ба түүний тулгуур
    bx(b, MT.frame, 0.35, 2.75, yFD - 0.05, yFD, -1.22, 1.22);
    for (const x of [0.4, 2.7]) for (const s of [-1, 1]) bx(b, MT.frame, x - 0.04, x + 0.04, yD, yFD, s * 0.85, s * 1.18);
    bx(b, MT.frame, 0.3, 2.8, yD - 0.04, yD, -zr - 0.05, zr + 0.05);
    for (const s of [-1, 1]) fender(b, xF, s * zt, tw + 0.06, 0.15, Math.PI - 0.15);
    // урд бампер ба сумны тулгуур (хоёр)
    bx(b, MT.frame, 2.95, xN, 0.42, yD, -1.22, 1.22, 0.02);
    for (const f of FE) {
      const z = f.s * 0.6;
      for (const dz of [-0.17, 0.17]) plate(b, MT.frame, [[2.9, yD - 0.02], [xN + 0.05, yD - 0.02], [xB + 0.12, yB + 0.2], [xB - 0.2, yB + 0.2]], 0.04, z + dz, 0.003);
      bx(b, MT.frame, 2.85, 3.0, 0.78, 0.98, z - 0.2, z + 0.2);
    }
    // урд тулгуурын консол, шат
    for (const s of [-1, 1]) bx(b, MT.frame, xN, xN + 0.3, 1.0, 1.12, s * 0.95, s * 1.22, 0.01);
    for (const y of [0.55, 0.95]) bx(b, MT.dark, 0.5, 0.85, y, y + 0.03, 1.22, 1.38);
    for (const s of [-1, 1]) { bx(b, MT.frame, 0.65, 0.85, r - 0.1, r + 0.04, s * zr, s * 0.6); b.add(MT.frame, K.cyl(0.08, 0.08, 0.15, 14).translate(0.75, r - 0.03, s * 0.58)); }
  });
  F("hinge_u", (b) => { b.add(MT.steel, K.cyl(0.06, 0.06, 0.34, 16).translate(0, yU, 0)); bx(b, MT.dark, -0.06, 0.12, yU + 0.17, yU + 0.195, -0.08, 0.08, 0.01); });
  F("hinge_l", (b) => { b.add(MT.steel, K.cyl(0.06, 0.06, 0.34, 16).translate(0, yL, 0)); bx(b, MT.dark, -0.06, 0.12, yL - 0.195, yL - 0.17, -0.08, 0.08, 0.01); });
  const scE = (s) => [[-0.8, r - 0.03, s * 0.62], [0.75, r - 0.03, s * 0.58]];
  F("scyl1", (b) => hcyl(b, ...scE(1), 0.065, 0.038, "y")); F("scyl2", (b) => hcyl(b, ...scE(-1), 0.065, 0.038, "y"));
  F("jack1", (b) => jackAt(b, xN + 0.16, 1.1)); F("jack2", (b) => jackAt(b, xN + 0.16, -1.1)); F("jack3", (b) => jackAt(b, -4.62, 1.05)); F("jack4", (b) => jackAt(b, -4.62, -1.05));

  /* ---- явах анги ---- */
  function axleInto(b, x, rear) {
    const ze = zt - tw / 2 - 0.04;
    b.add(MT.iron, K.cylZ(0.12, 2 * ze, 22).translate(x, r, 0));
    for (const s of [-1, 1]) { b.add(MT.iron, K.rodG([x, r, s * 0.2], [x, r, s * 0.48], 0.18, 0.12, 18)); b.add(MT.iron, K.cylZ(0.19, 0.1, 22).translate(x, r, s * (ze - 0.02)));
      b.add(MT.engD, K.cylZ(0.21, 0.05, 22).translate(x, r, s * (ze + 0.04))); }
    b.add(MT.iron, K.sphere(0.24, 20, 14).scale(1, 1, 0.8).translate(x, r, 0));
    b.add(MT.iron, K.cylX(0.1, 0.32, 16).translate(x - 0.22, r, 0)); b.add(MT.steel, K.cylX(0.12, 0.04, 16).translate(x - 0.38, r, 0));
    if (!rear) for (const s of [-1, 1]) bx(b, MT.iron, x - 0.18, x + 0.18, r + 0.1, r + 0.2, s * zr - 0.1, s * zr + 0.1);
    else { bx(b, MT.iron, x - 0.3, x + 0.3, r + 0.14, r + 0.24, -0.22, 0.22, 0.02); for (const s of [-1, 1]) b.add(MT.steel, K.cylX(0.09, 0.14, 14).translate(x + s * 0.36, r + 0.19, 0)); }
  }
  F("axle_f", (b) => axleInto(b, xF, false)); F("axle_r", (b) => axleInto(b, xR, true));
  const brg = [-0.35, 0.7, -0.1], tUp = [xt0, 0.95, -0.25], tLo = [xt0, r, 0];
  F("shaft_f", (b) => { shaft(b, tUp, brg, 0.042); shaft(b, brg, [xF - 0.36, r, 0], 0.042); bx(b, MT.dark, brg[0] - 0.14, brg[0] - 0.02, brg[1] - 0.08, brg[1] + 0.08, brg[2] - 0.1, brg[2] + 0.1, 0.02); });
  F("shaft_r", (b) => shaft(b, tLo, [xR - 0.36, r, 0], 0.045));
  F("hhose", (b) => {
    for (const [dz, dy] of [[0, 0], [0.05, 0.02], [-0.05, 0.03], [0.1, 0.01]]) tube(b, MT.hose, [[-0.45, 1.05 + dy, 0.25 + dz], [-0.12, 1.28 + dy, 0.3 + dz],
      [0.12, 1.28 + dy, 0.3 + dz], [0.45, 1.05 + dy, 0.25 + dz]], 0.02, 18);
    tube(b, MT.cHose, [[-0.45, 1.0, 0.05], [-0.1, 1.22, 0.1], [0.1, 1.22, 0.1], [0.45, 1.0, 0.05]], 0.018, 16);
    tube(b, MT.pcab, [[-0.45, 1.05, -0.12], [-0.1, 1.3, -0.1], [0.1, 1.3, -0.1], [0.45, 1.05, -0.12]], 0.022, 16);
    for (const x of [-0.45, 0.45]) bx(b, MT.dark, x - 0.04, x + 0.04, 0.95, 1.12, -0.2, 0.4, 0.015);
  });

  /* ---- бүхээг (халхавч) ---- */
  const cxm = (xc0 + xc1) / 2;
  F("canopy", (b) => {
    for (const x of [xc0 + 0.05, xc1 - 0.05]) for (const z of [-zc + 0.05, zc - 0.05]) bx(b, MT.frame, x - 0.05, x + 0.05, yFD, yRf - 0.06, z - 0.05, z + 0.05, 0.015);
    bx(b, MT.roof, xc0 - 0.05, xc1 + 0.1, yRf - 0.08, yRf, -zc - 0.04, zc + 0.04, 0.03);
    for (const z of [-zc + 0.05, zc - 0.05]) bx(b, MT.frame, xc0, xc1, yRf - 0.16, yRf - 0.08, z - 0.05, z + 0.05);
    // урд хамгаалах тор, арын хана
    for (let i = 1; i < 8; i++) b.add(MT.dark, K.cyl(0.01, 0.01, yRf - yFD - 1.0, 6).translate(xc1 - 0.05, (yRf + yFD + 0.95) / 2, -zc + (2 * zc * i) / 8));
    bx(b, MT.dark, xc1 - 0.07, xc1 - 0.03, yFD + 0.9, yFD + 0.94, -zc, zc);
    bx(b, MT.cab, xc0 + 0.02, xc0 + 0.06, yFD, yFD + 1.0, -zc + 0.1, zc - 0.1);
    b.add(MT.glass, K.box(0.012, yRf - yFD - 1.15, 2 * zc - 0.2).translate(xc0 + 0.04, (yRf + yFD + 0.95) / 2, 0));
    for (const s of [-1, 1]) for (const y of [yFD + 0.55, yFD + 0.95]) b.add(MT.yellow, K.cylX(0.018, xc1 - xc0 - 0.2, 8).translate(cxm, y, s * (zc - 0.05)));
    b.add(MT.dark, K.cyl(0.05, 0.05, 0.03, 14).translate(xc0 + 0.2, yRf + 0.015, zc - 0.2)); b.add(MT.amber, K.cyl(0.04, 0.05, 0.08, 14).translate(xc0 + 0.2, yRf + 0.07, zc - 0.2));
  });
  const sx = xc0 + 0.75, sy = yFD + 0.45;
  F("seat", (b) => {
    bx(b, MT.dark, sx - 0.15, sx + 0.15, yFD, sy - 0.04, -0.15, 0.15); b.add(MT.black, K.rbox(0.48, 0.1, 0.48, 0.04).translate(sx, sy, 0));
    b.add(MT.black, K.rbox(0.1, 0.6, 0.48, 0.04).rotateZ(0.15).translate(sx - 0.25, sy + 0.32, 0)); b.add(MT.black, K.rbox(0.08, 0.16, 0.26, 0.03).translate(sx - 0.3, sy + 0.7, 0));
    b.add(MT.orange, K.box(0.012, 0.42, 0.05).rotateX(0.5).translate(sx - 0.18, sy + 0.3, 0.12));
    b.add(MT.dark, K.rodG([sx + 0.62, yFD, 0], [sx + 0.5, sy + 0.35, 0], 0.03)); b.add(MT.black, K.torus(0.17, 0.014, 6, 24).rotateY(Math.PI / 2).rotateZ(0.5).translate(sx + 0.48, sy + 0.38, 0));
    for (const z of [-0.12, 0.12]) bx(b, MT.dark, sx + 0.55, sx + 0.7, yFD, yFD + 0.04, z - 0.05, z + 0.05);
  });
  const panel = (b, s) => {
    const z = s * 0.45;
    b.add(MT.black, K.rbox(0.5, 0.62, 0.22, 0.03).translate(sx + 0.35, yFD + 0.31, z));
    b.add(MT.black, K.rbox(0.42, 0.06, 0.26, 0.02).rotateZ(-0.25).translate(sx + 0.33, yFD + 0.66, z));
    for (let i = 0; i < 4; i++) { const x = sx + 0.2 + i * 0.08; b.add(MT.steel, K.cyl(0.008, 0.008, 0.16, 6).translate(x, yFD + 0.75, z));
      b.add(i === 0 ? MT.red : MT.dark, K.sphere(0.022, 8, 6).translate(x, yFD + 0.84, z)); }
    for (let i = 0; i < 3; i++) b.add(i % 2 ? MT.green : MT.yellow, K.cyl(0.015, 0.015, 0.02, 8).translate(sx + 0.25 + i * 0.08, yFD + 0.7, z + s * 0.08));
  };
  F("panel1", (b) => panel(b, 1)); F("panel2", (b) => panel(b, -1));
  F("disp", (b) => { b.add(MT.dark, K.rodG([xc1 - 0.15, yRf - 0.1, 0.3], [xc1 - 0.3, yRf - 0.75, 0.3], 0.02)); b.add(MT.black, K.rbox(0.04, 0.26, 0.36, 0.015).translate(xc1 - 0.32, yRf - 0.85, 0.3));
    b.add(MT.optic, K.box(0.006, 0.21, 0.31).translate(xc1 - 0.345, yRf - 0.85, 0.3)); });
  F("light_f", (b) => { for (const z of [-0.9, -0.35, 0.35, 0.9]) lamp(b, [xc1 + 0.12, yRf - 0.02, z], 1); for (const z of [-1.1, 1.1]) lamp(b, [xc0 - 0.1, yRf - 0.02, z], -1); });
  F("light_r", (b) => { for (const s of [-1, 1]) lamp(b, [-4.63, 0.75, s * 0.7], -1); });
  F("estop", (b) => {
    for (const p of [[xN + 0.01, 0.95, 0.85, 1], [-4.61, 0.5, 0.35, -1], [sx + 0.62, yFD + 0.72, -0.45, 1]]) { bx(b, MT.yellow, p[0] - p[3] * 0.03, p[0] + p[3] * 0.02, p[1] - 0.06, p[1] + 0.06, p[2] - 0.06, p[2] + 0.06);
      b.add(MT.red, K.cylX(0.04, 0.03, 14).translate(p[0] + p[3] * 0.035, p[1], p[2])); }
  });

  /* ---- дизель ба дамжуулга ---- */
  const ex = (xe0 + xe1) / 2, eL = xe0 - xe1;
  F("eng", (b) => {
    bx(b, MT.eng, xe1 + 0.05, xe0 - 0.05, ye - 0.22, ye + 0.22, -0.26, 0.26, 0.03);
    bx(b, MT.eng, xe1 + 0.08, xe0 - 0.1, ye + 0.22, ye + 0.34, -0.22, 0.22, 0.03);
    bx(b, MT.engD, xe1 + 0.1, xe0 - 0.12, ye + 0.34, ye + 0.42, -0.15, 0.15, 0.02);
    bx(b, MT.engD, xe1 + 0.12, xe0 - 0.15, ye - 0.4, ye - 0.22, -0.2, 0.2, 0.02);
    b.add(MT.engD, K.lathe([[0.18, 0], [0.3, 0.02], [0.3, 0.1], [0.2, 0.12]], 28).rotateZ(-Math.PI / 2).translate(xe0 - 0.1, ye - 0.05, 0));
    b.add(MT.steel, K.cylX(0.11, 0.05, 24).translate(xe1 + 0.02, ye - 0.08, 0));
    b.add(MT.rubber, K.torus(0.1, 0.01, 4, 20).rotateY(Math.PI / 2).translate(xe1 + 0.02, ye + 0.05, 0.05));
    bx(b, MT.iron, xe1 + 0.12, xe0 - 0.2, ye + 0.15, ye + 0.24, -0.34, -0.26);
    b.add(MT.iron, K.cylZ(0.08, 0.1, 18).translate(xe0 - 0.28, ye + 0.38, -0.3)); b.add(MT.alu, K.cylZ(0.075, 0.09, 18).translate(xe0 - 0.28, ye + 0.38, -0.2));
    b.add(MT.filt, K.cyl(0.05, 0.05, 0.18, 14).translate(ex, ye - 0.1, 0.32));
    for (const x of [xe1 + 0.1, xe0 - 0.2]) b.add(MT.steel, K.torus(0.035, 0.009, 6, 12).translate(x, ye + 0.46, 0));
    b.add(MT.fLine, K.tube([[-3.4, 0.85, 0.68], [-3.4, 0.95, 0.4], [ex, ye + 0.3, 0.2]], 0.01, 12, 6));
  });
  const mnt = (b, x) => { for (const s of [-1, 1]) { bx(b, MT.dark, x - 0.07, x + 0.07, ye - 0.15, ye - 0.1, s * 0.26, s * (zr - 0.03));
    b.add(MT.rubber, K.cyl(0.05, 0.05, 0.07, 14).translate(x, ye - 0.19, s * (zr - 0.07))); } };
  F("mnt1", (b) => mnt(b, xe1 + 0.15)); F("mnt2", (b) => mnt(b, xe0 - 0.2));
  F("trans", (b) => {
    bx(b, MT.eng, xt1, xt0, 0.62, 1.1, -0.3, 0.3, 0.04); b.add(MT.eng, K.cylX(0.24, 0.12, 24).translate(xt1 - 0.04, ye - 0.05, 0));
    bx(b, MT.eng, xt0 - 0.25, xt0, r - 0.18, 0.66, -0.2, 0.2, 0.03);
    b.add(MT.steel, K.cylX(0.08, 0.05, 16).translate(xt0 + 0.02, r, 0)); b.add(MT.steel, K.cylX(0.075, 0.05, 16).translate(xt0 + 0.02, 0.95, -0.25));
    b.add(MT.filt, K.cylZ(0.05, 0.16, 14).translate(xt0 - 0.2, 0.9, 0.36)); b.add(MT.steel, K.cyl(0.01, 0.01, 0.3, 6).translate(xt1 + 0.08, 1.2, 0.2));
  });
  F("start", (b) => { b.add(MT.ele, K.cylX(0.065, 0.26, 16).translate(xe0 - 0.2, ye - 0.15, -0.34)); b.add(MT.ele, K.cylX(0.035, 0.14, 12).translate(xe0 - 0.25, ye - 0.06, -0.36)); });
  const rX = -4.35;
  F("rad", (b) => {
    bx(b, MT.cool, rX - 0.06, rX + 0.06, 0.5, 1.3, -0.5, 0.5);
    if (K.hi) for (let i = 0; i < 10; i++) bx(b, MT.engD, rX - 0.065, rX + 0.065, 0.55 + i * 0.075, 0.56 + i * 0.075, -0.48, 0.48);
    for (const y of [0.47, 1.33]) bx(b, MT.engD, rX - 0.08, rX + 0.08, y - 0.04, y + 0.04, -0.55, 0.55, 0.015);
    b.add(MT.cHose, K.tube([[rX + 0.05, 1.25, -0.3], [-4.15, 1.25, -0.25], [xe1 + 0.05, ye + 0.3, -0.1]], 0.035, 14, 8));
    b.add(MT.cHose, K.tube([[rX + 0.05, 0.6, -0.3], [-4.15, 0.6, -0.2], [xe1 + 0.05, ye - 0.1, -0.12]], 0.035, 14, 8));
  });
  F("fan", (b) => {
    const x = -4.2, y = 0.9, R = 0.34;
    b.add(MT.engD, K.lathe([[R + 0.02, -0.05], [R + 0.05, -0.05], [R + 0.05, 0.05], [R + 0.02, 0.05], [R + 0.02, -0.05]], 32).rotateZ(-Math.PI / 2).translate(x, y, 0));
    b.add(MT.iron, K.cylX(0.06, 0.08, 14).translate(x, y, 0));
    for (let i = 0; i < 6; i++) b.add(MT.black, K.box(0.025, R * 0.85, 0.12).translate(0, R * 0.5, 0).rotateY(0.45).rotateX((i * TAU) / 6).translate(x, y, 0));
  });
  F("hood", (b) => {
    const x0 = -3.12, x1 = -4.47, xm = (x0 + x1) / 2, Lh = x0 - x1;
    b.add(MT.shell, K.box(Lh, 0.03, 1.2).translate(xm, 1.42, 0));
    for (const s of [-1, 1]) { b.add(MT.shell, K.box(Lh, 1.42 - yD + 0.4, 0.03).translate(xm, (1.42 + yD - 0.4) / 2, s * 0.6));
      for (let i = 0; i < 5; i++) bx(b, MT.dark, -3.5, -4.1, 0.85 + i * 0.08, 0.87 + i * 0.08, s * 0.61, s * 0.625); }
    b.add(MT.shell, K.box(0.03, 0.85, 1.2).translate(x1, 0.97, 0)); for (let i = 1; i < 9; i++) bx(b, MT.dark, x1 - 0.02, x1 + 0.02, 0.6 + i * 0.08, 0.62 + i * 0.08, -0.55, 0.55);
  });
  F("aircl", (b) => { const p = [-4.2, 0.9, 0.95]; b.add(MT.dark, K.cyl(0.15, 0.15, 0.6, 22).translate(p[0], p[1], p[2])); b.add(MT.black, K.cyl(0.155, 0.155, 0.06, 22).translate(p[0], p[1] + 0.28, p[2]));
    b.add(MT.rubber, K.cyl(0.03, 0.04, 0.06, 10).translate(p[0], p[1] - 0.33, p[2]));
    b.add(MT.black, K.tube([[p[0] + 0.12, p[1] + 0.15, p[2] - 0.05], [-4.0, 1.15, 0.6], [xe0 - 0.28, ye + 0.38, -0.12]], 0.05, 16, 8)); });
  F("dpf", (b) => { const y = 1.05, z = -0.95; b.add(MT.steel, K.cylX(0.15, 0.7, 22).translate(-3.4, y, z)); for (const [x, s] of [[-3.0, 1], [-3.8, -1]]) b.add(MT.steel, K.cyl(0.15, 0.06, 0.1, 18)
    .rotateZ((-s * Math.PI) / 2).translate(x, y, z)); b.add(MT.iron, K.tube([[-3.85, y, z], [-3.95, y + 0.1, -0.6], [xe0 - 0.28, ye + 0.38, -0.38]], 0.045, 14, 8));
    b.add(MT.iron, K.tube([[-2.95, y, z], [-2.85, y - 0.1, z - 0.05], [-2.85, 0.45, z - 0.1]], 0.045, 10, 8));
    for (const x of [-3.2, -3.6]) bx(b, MT.dark, x - 0.025, x + 0.025, y - 0.25, y - 0.12, z - 0.12, z + 0.12); });
  F("ftank", (b) => { bx(b, MT.fuel, -3.95, -2.85, 0.42, 1.2, 0.68, 1.2, 0.04); b.add(MT.dark, K.cyl(0.05, 0.05, 0.1, 14).translate(-3.1, 1.25, 1.0));
    b.add(MT.glass, K.box(0.04, 0.3, 0.012).translate(-3.6, 0.8, 1.205)); });

  /* ---- гидравлик станц, ус, агаар ---- */
  F("htank", (b) => { bx(b, MT.hydT, -1.38, -0.35, yD, 2.1, -1.2, -0.32, 0.04); b.add(MT.glass, K.box(0.05, 0.3, 0.012).translate(-0.6, 1.6, -1.205)); bx(b, MT.hyd, -0.62, -0.58, 1.48, 1.7, -1.22, -1.205);
    b.add(MT.dark, K.cyl(0.05, 0.05, 0.1, 12).translate(-1.2, 2.15, -0.8)); b.add(MT.dark, K.cyl(0.07, 0.06, 0.06, 14).translate(-1.2, 2.22, -0.8)); });
  F("hfilt", (b) => { const p = [-0.7, 2.1, -0.75]; b.add(MT.dark, K.cyl(0.1, 0.1, 0.03, 18).translate(p[0], p[1] + 0.015, p[2])); b.add(MT.hyd, K.cyl(0.08, 0.08, 0.22, 18).translate(p[0], p[1] + 0.14, p[2]));
    b.add(MT.red, K.cyl(0.02, 0.02, 0.04, 8).translate(p[0] + 0.06, p[1] + 0.27, p[2])); });
  const motAt = (b, z) => {
    const y = yPD + 0.3, x0 = -2.95, x1 = -2.15;
    b.add(MT.mot, K.cylX(0.27, x1 - x0, 32).translate((x0 + x1) / 2, y, z));
    if (K.hi) for (let i = 0; i < 9; i++) b.add(MT.mot, K.torus(0.272, 0.012, 4, 32).rotateY(Math.PI / 2).translate(x0 + 0.08 + i * 0.08, y, z));
    b.add(MT.dark, K.cylX(0.26, 0.1, 28).translate(x0 - 0.05, y, z)); for (let i = 0; i < 5; i++) b.add(MT.black, K.torus(0.05 + i * 0.045, 0.006, 3, 24).rotateY(Math.PI / 2).translate(x0 - 0.1, y, z));
    bx(b, MT.mot, -2.7, -2.4, y + 0.24, y + 0.4, z - 0.12, z + 0.12, 0.02);
    for (const x of [x0 + 0.12, x1 - 0.12]) bx(b, MT.mot, x - 0.06, x + 0.06, yPD, y - 0.2, z - 0.22, z + 0.22);
  };
  F("emot1", (b) => motAt(b, 0.6)); F("emot2", (b) => motAt(b, -0.6));
  const pumpAt = (b, z) => { const y = yPD + 0.3; b.add(MT.hyd, K.cyl(0.2, 0.15, 0.2, 22).rotateZ(-Math.PI / 2).translate(-2.05, y, z)); b.add(MT.hyd, K.cylX(0.13, 0.38, 20).translate(-1.76, y, z));
    bx(b, MT.hyd, -1.85, -1.62, y + 0.12, y + 0.26, z - 0.1, z + 0.1, 0.015); b.add(MT.steel, K.cyl(0.03, 0.03, 0.08, 10).translate(-1.7, y + 0.3, z)); };
  F("pump1", (b) => pumpAt(b, 0.6)); F("pump2", (b) => pumpAt(b, -0.6));
  F("hcool", (b) => {
    bx(b, MT.cool, -0.68, -0.56, yD + 0.15, yD + 0.82, -0.27, 0.27); for (const y of [yD + 0.12, yD + 0.85]) bx(b, MT.engD, -0.7, -0.54, y - 0.03, y + 0.03, -0.29, 0.29);
    b.add(MT.engD, K.lathe([[0.27, -0.04], [0.29, -0.04], [0.29, 0.06], [0.27, 0.06], [0.27, -0.04]], 28).rotateZ(-Math.PI / 2).translate(-0.8, yD + 0.48, 0));
    for (let i = 0; i < 5; i++) b.add(MT.black, K.box(0.02, 0.22, 0.08).translate(0, 0.13, 0).rotateY(0.45).rotateX((i * TAU) / 5).translate(-0.8, yD + 0.48, 0));
    b.add(MT.hyd, K.cylX(0.06, 0.14, 14).translate(-0.9, yD + 0.48, 0)); for (const s of [-1, 1]) bx(b, MT.engD, -0.95, -0.55, yD, yD + 0.05, s * 0.22 - 0.04, s * 0.22 + 0.04);
  });
  F("wpump", (b) => { const y = yPD + 0.16; b.add(MT.mot, K.cylX(0.11, 0.32, 18).translate(-2.75, y, 0)); b.add(MT.cool, K.cylZ(0.12, 0.1, 20).translate(-2.48, y, 0));
    b.add(MT.cool, K.cylX(0.04, 0.12, 10).translate(-2.38, y + 0.06, 0)); bx(b, MT.dark, -2.95, -2.4, yPD, yPD + 0.05, -0.15, 0.15); });
  F("wfilt", (b) => { const p = [-1.82, yPD, 0]; b.add(MT.cool, K.cyl(0.09, 0.09, 0.32, 18).translate(p[0], p[1] + 0.2, p[2])); b.add(MT.dark, K.cyl(0.1, 0.1, 0.05, 18).translate(p[0], p[1] + 0.38, p[2]));
    b.add(MT.dark, K.cylZ(0.035, 0.3, 10).translate(p[0], p[1] + 0.3, 0)); });
  F("comp", (b) => { bx(b, MT.cab, -1.3, -0.4, 0.42, 1.08, -1.15, -0.5, 0.03); b.add(MT.dark, K.cylX(0.14, 0.4, 18).translate(-0.85, 0.75, -0.82)); for (let i = 0; i < 6; i++) bx(b, MT.dark, -1.25, -0.45,
    0.5 + i * 0.09, 0.51 + i * 0.09, -1.155, -1.15); b.add(MT.steel, K.cyl(0.04, 0.04, 0.12, 10).translate(-0.6, 1.12, -0.7)); });
  const dvAt = (b, z) => { bx(b, MT.hyd, 2.66, 2.92, yFD, yFD + 0.26, z - 0.25, z + 0.25, 0.015); for (let i = 0; i < 4; i++) bx(b, MT.engD, 2.65, 2.93, yFD + 0.02, yFD + 0.24, z - 0.22 + i * 0.14,
    z - 0.21 + i * 0.14); for (let i = 0; i < 4; i++) b.add(MT.steel, K.cyl(0.02, 0.02, 0.06, 8).translate(2.79, yFD + 0.29, z - 0.18 + i * 0.12)); };
  F("dvalve1", (b) => dvAt(b, 0.6)); F("dvalve2", (b) => dvAt(b, -0.6));
  F("hose_p", (b) => {
    for (const s of [-1, 1]) for (const d of [0, 0.05]) tube(b, MT.hose, [[-1.7, yPD + 0.58, s * 0.6 + d], [-1.45, yPD + 0.3, s * 0.35 + d], [-1.0, yD + 0.05, s * 0.18 + d], [-0.45, 1.05, 0.25 + d * s],
      ], 0.02, 20);
    for (const s of [-1, 1]) for (const d of [0, 0.05]) tube(b, MT.hose, [[0.45, 1.05, 0.25 + d * s], [1.2, yD - 0.02, s * 0.2 + d], [2.3, yD - 0.02, s * 0.45 + d], [2.68, yFD + 0.1, s * 0.6 + d]], 0.02, 20);
    tube(b, MT.hose, [[-0.9, yD + 0.05, -0.32], [-1.4, yPD - 0.1, -0.35], [-2.05, yPD + 0.05, -0.6]], 0.035, 16);
    tube(b, MT.hose, [[-0.9, yD + 0.08, -0.32], [-1.4, yPD - 0.06, 0.3], [-2.05, yPD + 0.05, 0.6]], 0.035, 16);
    tube(b, MT.cHose, [[-2.38, yPD + 0.22, 0], [-2.1, yPD + 0.3, 0.05], [-1.82, yPD + 0.4, 0.05]], 0.018, 10);
    tube(b, MT.cHose, [[-1.82, yPD + 0.35, -0.12], [-1.2, yD + 0.05, -0.05], [-0.45, 1.0, 0.05]], 0.018, 16);
    tube(b, MT.cHose, [[0.45, 1.0, 0.05], [1.5, yD - 0.05, 0.0], [2.6, yD + 0.05, 0.0], [2.9, yFD + 0.1, 0]], 0.018, 16);
  });

  /* ---- цахилгаан ---- */
  const cbX0 = -1.38, cbX1 = -0.35, cbY0 = yD, cbY1 = 2.45, cbZ0 = 0.32, cbZ1 = 1.2;
  F("cabinet", (b) => {
    const t = 0.03; bx(b, MT.ele, cbX0, cbX1, cbY0, cbY0 + t, cbZ0, cbZ1); bx(b, MT.ele, cbX0, cbX1, cbY1 - t, cbY1, cbZ0, cbZ1 + 0.03); bx(b, MT.ele, cbX0, cbX0 + t, cbY0, cbY1, cbZ0, cbZ1);
    bx(b, MT.ele, cbX1 - t, cbX1, cbY0, cbY1, cbZ0, cbZ1); bx(b, MT.ele, cbX0, cbX1, cbY0, cbY1, cbZ0, cbZ0 + t); bx(b, MT.engD, cbX0 + 0.05, cbX1 - 0.05, cbY0 + 0.1, cbY1 - 0.1, cbZ0 + t, cbZ0 + t + 0.01);
    for (const y of [1.5, 2.15]) bx(b, MT.steel, cbX0 + 0.06, cbX1 - 0.06, y - 0.015, y + 0.015, cbZ0 + 0.04, cbZ0 + 0.08);
    for (const x of [cbX0 + 0.25, cbX1 - 0.25]) bx(b, MT.dark, x - 0.08, x + 0.08, cbY1, cbY1 + 0.06, cbZ0 + 0.2, cbZ1 - 0.2);
  });
  F("cdoor", (b) => { bx(b, MT.shell, cbX0, cbX1, cbY0, cbY1, cbZ1, cbZ1 + 0.025); bx(b, MT.dark, cbX0 + 0.05, cbX1 - 0.05, cbY1 - 0.45, cbY1 - 0.35, cbZ1 + 0.025, cbZ1 + 0.035);
    bx(b, MT.steel, cbX1 - 0.12, cbX1 - 0.08, 1.7, 1.9, cbZ1 + 0.025, cbZ1 + 0.06); bx(b, MT.yellow, cbX0 + 0.1, cbX0 + 0.3, 2.0, 2.15, cbZ1 + 0.025, cbZ1 + 0.03);
    for (const y of [cbY0 + 0.25, cbY1 - 0.25]) b.add(MT.dark, K.cyl(0.015, 0.015, 0.1, 8).translate(cbX0 - 0.01, y, cbZ1 + 0.01)); });
  F("mcb", (b) => { bx(b, MT.black, -0.85, -0.45, 1.85, 2.35, cbZ0 + 0.05, cbZ0 + 0.35, 0.02); b.add(MT.red, K.cylZ(0.05, 0.05, 16).translate(-0.65, 2.1, cbZ0 + 0.38));
    bx(b, MT.red, -0.67, -0.63, 2.04, 2.16, cbZ0 + 0.4, cbZ0 + 0.43); b.add(MT.pcab, K.tube([[-0.6, 1.85, cbZ0 + 0.2], [-0.6, 1.45, cbZ0 + 0.2], [-0.6, yD + 0.05, cbZ0 + 0.15]], 0.025, 10, 6)); });
  const softAt = (b, x0) => { bx(b, MT.white, x0, x0 + 0.22, 1.55, 2.25, cbZ0 + 0.05, cbZ0 + 0.3, 0.015); bx(b, MT.dark, x0 + 0.02, x0 + 0.2, 1.62, 1.72, cbZ0 + 0.3, cbZ0 + 0.31);
    b.add(MT.optic, K.box(0.12, 0.06, 0.005).translate(x0 + 0.11, 2.05, cbZ0 + 0.305)); };
  F("soft1", (b) => softAt(b, -1.08)); F("soft2", (b) => softAt(b, -1.33));
  F("plc", (b) => { bx(b, MT.dark, -0.95, -0.42, 1.25, 1.45, cbZ0 + 0.05, cbZ0 + 0.17); for (let i = 0; i < 6; i++) bx(b, MT.green, -0.93 + i * 0.085, -0.86 + i * 0.085, 1.3, 1.42, cbZ0 + 0.17, cbZ0 + 0.18);
    bx(b, MT.black, -1.33, -1.0, 1.25, 1.45, cbZ0 + 0.05, cbZ0 + 0.15); });
  F("xfmr", (b) => { bx(b, MT.ele, -1.3, -0.4, 0.42, 1.08, 0.5, 1.15, 0.03); for (let i = 0; i < 7; i++) bx(b, MT.engD, -1.25 + i * 0.12, -1.22 + i * 0.12, 0.48, 1.02, 1.15, 1.2);
    for (const x of [-1.05, -0.65]) b.add(MT.white, K.cyl(0.03, 0.04, 0.1, 10).translate(x, 1.12, 0.8)); });
  F("reel", (b) => {
    const [cx, cy] = RC;
    b.add(MT.frame, K.cylZ(0.36, 1.0, 32).translate(cx, cy, 0));
    for (const s of [-1, 1]) { b.add(MT.frame, K.cylZ(Rr, 0.025, 40).translate(cx, cy, s * 0.52)); if (K.hi) for (let i = 0; i < 6; i++) { const a = (i * TAU) / 6 + 0.3;
      b.add(MT.dark, K.cylZ(0.11, 0.03, 14).translate(cx + 0.55 * Math.cos(a), cy + 0.55 * Math.sin(a), s * 0.52)); } }
    if (K.hi) for (let i = 0; i < 19; i++) b.add(MT.pcab, K.torus(0.6, 0.026, 6, 40).translate(cx, cy, -0.45 + i * 0.05));
    else b.add(MT.pcab, K.cylZ(0.62, 0.96, 28).translate(cx, cy, 0));
    b.add(MT.steel, K.cylZ(0.06, 1.34, 14).translate(cx, cy, 0));
    b.add(MT.hyd, K.cylZ(0.11, 0.16, 18).translate(cx, cy, 0.78)); bx(b, MT.hyd, cx - 0.15, cx + 0.15, cy - 0.2, cy + 0.05, 0.7, 0.86, 0.02);
    // кабель хөтлөгч
    b.add(MT.frame, K.rodG([cx, 1.0, 0.55], [-5.35, 1.15, 0.3], 0.035, 0.035, 8)); b.add(MT.frame, K.rodG([cx, 1.0, -0.55], [-5.35, 1.15, -0.1], 0.035, 0.035, 8));
    b.add(MT.dark, K.cylZ(0.07, 0.5, 14).translate(-5.4, 1.18, 0.1));
  });
  F("slip", (b) => { const [cx, cy] = RC; b.add(MT.ele, K.cylZ(0.14, 0.14, 20).translate(cx, cy, -0.78)); bx(b, MT.ele, cx - 0.18, cx + 0.18, cy - 0.32, cy - 0.08, -0.86, -0.7, 0.02);
    b.add(MT.pcab, K.tube([[cx, cy - 0.32, -0.78], [cx + 0.3, 1.55, -0.78], [-3.2, yPD + 0.05, -0.9], [-1.4, yD + 0.3, -0.25]], 0.025, 24, 6)); });
  F("cable", (b) => {
    const [cx, cy] = RC, a = Math.PI * 1.15;
    tube(b, MT.pcab, [[cx + 0.6 * Math.cos(a), cy + 0.6 * Math.sin(a), 0.1], [-5.35, 1.26, 0.1], [-5.55, 0.8, 0.15], [-5.8, 0.05, 0.3], [-6.2, 0.04, 0.55], [-6.5, 0.05, 0.7]], 0.03, 30);
    b.add(MT.yellow, K.cylX(0.07, 0.3, 14).translate(-6.7, 0.07, 0.72)); b.add(MT.dark, K.cylX(0.075, 0.06, 14).translate(-6.85, 0.07, 0.72));
  });
  const batt = (b, x) => { bx(b, MT.black, x - 0.15, x + 0.15, 0.44, 0.7, -1.15, -0.72, 0.015); b.add(MT.red, K.cyl(0.02, 0.02, 0.04, 8).translate(x - 0.08, 0.72, -0.82));
    b.add(MT.steel, K.cyl(0.02, 0.02, 0.04, 8).translate(x - 0.08, 0.72, -1.05)); };
  F("batt1", (b) => batt(b, -3.12)); F("batt2", (b) => batt(b, -3.5));
  F("iso", (b) => { bx(b, MT.ele, -3.02, -2.88, 1.25, 1.39, 1.18, 1.23, 0.015); b.add(MT.red, K.cylZ(0.035, 0.05, 14).translate(-2.95, 1.32, 1.26)); bx(b, MT.red, -3.01, -2.89, 1.31, 1.33, 1.27, 1.3); });
  F("harn", (b) => {
    for (const s of [-1, 1]) tube(b, MT.pcab, [[-0.95, yD + 0.05, cbZ0 + 0.1], [-1.5, yPD + 0.05, s * 0.3 + 0.2], [-2.3, yPD + 0.62, s * 0.62], [-2.55, yPD + 0.68, s * 0.6]], 0.022, 20);
    tube(b, MT.cable, [[-0.4, yD + 0.1, 0.4], [-0.45, 1.1, 0.1], [0, 1.3, -0.05], [0.45, 1.1, -0.1], [1.5, yD - 0.05, -0.25], [sx + 0.3, yFD + 0.05, 0.2]], 0.016, 24);
    tube(b, MT.cable, [[sx + 0.3, yFD + 0.05, 0.2], [xc1 - 0.1, yFD + 0.1, 1.15], [xc1 - 0.05, yRf - 0.1, 1.15]], 0.012, 14);
    tube(b, MT.cable, [[-3.1, 0.75, -0.9], [-3.0, 1.0, -0.4], [xe0 - 0.2, ye - 0.1, -0.36]], 0.016, 14);
    tube(b, MT.cable, [[-3.1, 0.75, -0.75], [-2.9, 1.25, 0.2], [-2.95, 1.3, 1.18]], 0.014, 14);
    tube(b, MT.cable, [[-1.38, 1.3, 0.5], [-3.0, yD + 0.05, 0.2], [-4.4, 0.85, 0.5], [-4.6, 0.75, 0.7]], 0.012, 18);
    tube(b, MT.cable, [[2.3, yD - 0.05, -0.2], [xN - 0.05, 0.95, 0.6], [xN, 0.95, 0.85]], 0.012, 12);
  });

  /* ---- сум ба өрмийн тоноглол ---- */
  FE.forEach((f, i) => {
    const n = i + 1, { P0, P1, y: yF, z: zF, yd, s } = f, dir = [P1[0] - P0[0], P1[1] - P0[1], P1[2] - P0[2]], Lb = Math.hypot(...dir), u = dir.map((v) => v / Lb);
    const at = (t, dx = 0, dy = 0, dz = 0) => add3(lerp3(P0, P1, t), dx, dy, dz);
    F("boom" + n, (b) => {
      b.add(MT.frame, K.cyl(0.15, 0.15, 0.42, 22).translate(P0[0], P0[1], P0[2])); b.add(MT.steel, K.cylZ(0.06, 0.44, 12).translate(P0[0], P0[1], P0[2]));
      b.add(MT.frame, K.beamG(at(0.02), at(0.6), 0.3, 0.26)); b.add(MT.frame, K.beamG(at(0.55), add3(P1, -u[0] * 0.18, -u[1] * 0.18, -u[2] * 0.18), 0.24, 0.2));
      b.add(MT.wear, K.beamG(at(0.59), at(0.615), 0.31, 0.27, 0.005));
      bx(b, MT.frame, P1[0] - 0.22, P1[0] - 0.02, P1[1] - 0.16, P1[1] + 0.16, zF - 0.16, zF + 0.16, 0.02);
      hcyl(b, [2.92, 0.88, P0[2]], at(0.38, 0, -0.17, 0), 0.085, 0.05);
      hcyl(b, [3.05, yB, P0[2] - s * 0.3], at(0.3, 0, 0, -s * 0.14), 0.065, 0.04, "y");
      hcyl(b, at(0.66, 0, -0.14, 0), [P1[0] - 0.12, P1[1] - 0.12, zF], 0.05, 0.032);
      for (const [d, mt] of [[0, MT.hose], [0.05, MT.hose], [-0.05, MT.cHose]]) tube(b, mt, [[2.8, yFD + 0.28, P0[2] + d], [P0[0] - 0.1, yB + 0.3, P0[2] + d], at(0.4, 0, 0.24, d), at(0.85, 0, 0.2, d),
        [P1[0] - 0.35, yF + 0.05, zF + d + s * 0.18], [xf0 + 0.3, yd + 0.4, zF + d], [xf0 + 0.45, yd + 0.12, zF + d]], 0.02, 40);
      lamp(b, at(0.5, 0, 0.22, 0), 1);
    });
    F("rot" + n, (b) => {
      b.add(MT.drill, K.cylX(0.16, 0.42, 24).translate(P1[0] + 0.12, P1[1], zF)); b.add(MT.steel, K.torus(0.165, 0.012, 4, 24).rotateY(Math.PI / 2).translate(P1[0] + 0.02, P1[1], zF));
      bx(b, MT.drill, P1[0] - 0.4, P1[0] + 0.9, P1[1] + 0.12, yF - 0.1, zF - 0.14, zF + 0.14, 0.02);
      for (const x of [P1[0] - 0.35, P1[0] + 0.85]) bx(b, MT.wear, x - 0.05, x + 0.05, yF - 0.13, yF - 0.08, zF - 0.16, zF + 0.16);
      hcyl(b, [P1[0] - 0.3, P1[1] + 0.2, zF + 0.2], [P1[0] + 0.75, P1[1] + 0.2, zF + 0.2], 0.045, 0.028, "x");
    });
    F("feed" + n, (b) => {
      bx(b, MT.alu, xf0, xf1, yF - 0.09, yF + 0.09, zF - 0.12, zF + 0.12, 0.012);
      for (const dz of [-0.09, 0.09]) bx(b, MT.steel, xf0 + 0.05, xf1 - 0.05, yF + 0.09, yF + 0.11, zF + dz - 0.025, zF + dz + 0.025);
      for (const dz of [-0.125, 0.125]) bx(b, MT.dark, xf0 + 0.1, xf1 - 0.3, yF - 0.04, yF + 0.02, zF + dz - 0.005, zF + dz + 0.005);
      bx(b, MT.drill, xf0 - 0.04, xf0 + 0.04, yF - 0.12, yF + 0.2, zF - 0.14, zF + 0.14, 0.01); bx(b, MT.drill, xf1 - 0.05, xf1 + 0.03, yF - 0.12, yF + 0.14, zF - 0.14, zF + 0.14, 0.01);
      b.add(MT.hyd, K.cylX(0.07, 0.16, 16).translate(xf0 - 0.1, yF - 0.02, zF)); b.add(MT.steel, K.torus(0.2, 0.02, 6, 20, Math.PI).translate(xf0 + 0.2, yF + 0.12, zF));
      for (const dz of [-0.09, 0.09]) b.add(MT.steel, K.cyl(0.025, 0.005, 0.12, 8).rotateZ(-Math.PI / 2).translate(xf1 + 0.08, yF - 0.04, zF + dz));
    });
    const d0 = xf0 + 0.35, d1 = xf0 + 1.3;
    F("drill" + n, (b) => {
      bx(b, MT.dark, d0 - 0.05, d1 + 0.05, yF + 0.11, yF + 0.15, zF - 0.15, zF + 0.15, 0.01);
      bx(b, MT.drill, d0 + 0.1, d1 - 0.12, yd - 0.1, yd + 0.11, zF - 0.12, zF + 0.12, 0.03);
      b.add(MT.drill, K.cylX(0.085, 0.18, 18).translate(d0 + 0.02, yd, zF)); b.add(MT.hyd, K.cylX(0.06, 0.1, 14).translate(d0 - 0.1, yd + 0.02, zF));
      b.add(MT.hyd, K.sphere(0.07, 14, 10).translate(d0 + 0.45, yd + 0.14, zF)); b.add(MT.hyd, K.cyl(0.05, 0.05, 0.08, 12).translate(d0 + 0.65, yd + 0.13, zF));
      b.add(MT.drill, K.cylX(0.075, 0.12, 16).translate(d1 - 0.05, yd, zF)); b.add(MT.steel, K.cylX(0.055, 0.12, 14).translate(d1 + 0.07, yd, zF));
      b.add(MT.cool, K.cylX(0.06, 0.05, 14).translate(d1 + 0.05, yd, zF)); b.add(MT.chrome, K.cylX(0.035, 0.12, 12).translate(d1 + 0.18, yd, zF));
      for (const x of [d0 + 0.2, d0 + 0.3, d0 + 0.4]) b.add(MT.steel, K.cyl(0.018, 0.018, 0.06, 8).translate(x, yd + 0.13, zF + 0.06));
    });
    const r0 = d1 + 0.24, r1 = xFace - 0.2;
    F("rod" + n, (b) => { b.add(MT.steel, K.cylX(0.019, r1 - r0, 6).translate((r0 + r1) / 2, yd, zF)); b.add(MT.steel, K.cylX(0.03, 0.18, 14).translate(r0 + 0.09, yd, zF)); });
    F("bit" + n, (b) => { b.add(MT.steel, K.cyl(0.026, 0.021, 0.1, 16).rotateZ(-Math.PI / 2).translate(xFace - 0.15, yd, zF)); b.add(MT.wear, K.cylX(0.027, 0.06, 18).translate(xFace - 0.07, yd, zF));
      if (K.hi) for (let k = 0; k < 7; k++) { const a = (k * TAU) / 6, rr = k ? 0.017 : 0; b.add(MT.chrome, K.sphere(0.006, 8, 6).translate(xFace - 0.038, yd + rr * Math.sin(a), zF + rr * Math.cos(a))); } });
    F("cent" + n, (b) => { bx(b, MT.drill, xf1 - 0.32, xf1 - 0.08, yF + 0.09, yd - 0.04, zF - 0.13, zF + 0.13, 0.015); for (const dz of [-1, 1]) bx(b, MT.wear, xf1 - 0.3, xf1 - 0.1, yd - 0.05,
      yd + 0.05, zF + dz * 0.055 - 0.025, zF + dz * 0.055 + 0.025, 0.008); b.add(MT.hyd, K.cylZ(0.03, 0.3, 10).translate(xf1 - 0.2, yd + 0.08, zF)); });
  });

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
const LR = (i) => (i === 1 ? "баруун, дээд" : "зүүн, доод");
const LOTO = (dep, o = {}) => Object.assign({ k: "loto", op: true, n: "Тэжээлийг таслах, LOTO", nb: "LOTO-г авч, тэжээл залгах", dep, tool: "Цоож, LOTO хаяг, хүчдэл заагч",
  info: "Өрмийн моторуудыг зогсоож, шүүгээний гол таслуурыг салгаад цоож, хаягаар түгжинэ (LOTO); уурхайн хуваарилах самбар дээр ч таслана. Хүчдэлгүйг заагчаар шалгана." }, o);

function partsA() {
  const wh = (i) => ({ k: "wheel" + i, cls: "wheel", n: `Дугуй (${SIDE[i - 1]})`, ru: "колесо в сборе", dep: i <= 2 ? ["fframe"] : [], dir: [0, 0, i % 2 ? 1.6 : -1.6],
    tool: { s: "Дугуйн тэрэг, гайкны түлхүүр", b: "Дугуйн тэрэг, момент түлхүүр" }, info: "Далд уурхайн гүн хээтэй дугуй, обод. Даралтыг бүрэн гаргасны дараа дугуйн тэргээр салгана.",
    checks: [num("tread", "Хээний гүн (үлдсэн)", "мм", 30, [12, null], null, "Хээ хэмжигч", { d: 0, repN: "Дугуй солих" }), num("torq", "Обод бэхлэх гайкны момент", "Н·м", 650, [620, 680],
      [450, 800], "Момент түлхүүр", { on: "build", d: 0, fixN: "Дахин чангалах" })] });
  const jk = (i) => ({ k: "jack" + i, cls: "jack", n: `Тулгуур домкрат (${SIDE[i - 1]})`, ru: "гидравлический опорный домкрат", dep: i <= 2 ? ["fframe"] : [],
    dir: [i <= 2 ? 0.7 : -0.7, 0.15, i % 2 ? 1.1 : -1.1], tool: { s: "Кран, түлхүүр", b: "Кран, момент түлхүүр" },
    info: "Өрөмдөх үед машиныг 4 цэгээр газарт тулгаж, сумны урвал хүчийг дугуй биш, тулгуураар даалгана. Түгжих хавхлага нь хоолой тасарсан ч тулгуурыг суулгахгүй.",
    checks: [num("drift", "Суулт (ачаатай, 10 мин)", "мм", 1, [0, 3], [0, 8], "Шугам, цаг", { d: 0, fixN: "Түгжих хавхлага, битүүмжлэгч засах" }), go("seal", "Шток, битүүмжлэл, гоожилт", "Нүдэн үзлэг",
      { fix: true, fixN: "Битүүмжлэгч солих" })] });
  const all = ["abase", "fframe", "wheel1", "wheel2", "wheel3", "wheel4", "jack1", "jack2", "jack3", "jack4", "hinge_u", "hinge_l", "scyl1", "scyl2", "shaft_f", "hhose", "canopy", "panel1", "panel2"];
  const hp = (k, y) => ({ k, crit: true, n: k === "hinge_u" ? "Нугасны дээд хуруу" : "Нугасны доод хуруу", ru: k === "hinge_u" ? "верхний шкворень" : "нижний шкворень", dep: ["fframe"],
    dir: [0, y, 0], info: "Урд, хойд рамыг холбох босоо хуруу, конус холхивчтой. Завсар ихсэхэд рам савлаж, өрөмдөх үед байрлал алдагдана.",
    checks: [num("gap", "Хуруу ба холхивчийн завсар", "мм", 0.2, [0, 0.5], [0, 1.2], "Индикатор", { d: 2, fixN: "Жийргэвч, холхивч солих" })] });
  const sc = (i) => ({ k: "scyl" + i, cls: "scyl", crit: true, n: `Жолооны цилиндр (${i === 1 ? "баруун" : "зүүн"})`, ru: "гидроцилиндр рулевого управления", dep: ["hinge_u", "hinge_l"],
    dir: [0, 0.5, i === 1 ? 1.3 : -1.3], info: "Хугалагдах рамыг нугасан дээр эргүүлж машиныг жолоодно. Хуруу, втулк, битүүмжлэлийг шалгана.",
    checks: [num("pin", "Хуруу ба втулкийн завсар", "мм", 0.3, [0, 0.8], [0, 1.5], "Щуп", { d: 1, fixN: "Втулк солих" })] });
  const pn = (i) => ({ k: "panel" + i, cls: "panel", n: `Сумны удирдлагын пульт (${i === 1 ? "баруун" : "зүүн"})`, ru: "пульт управления стрелой", dep: ["fframe"], dir: [0.3, 1.1, i === 1 ? 1.1 : -1.1],
    info: "Сум, тэжээгч, перфораторыг удирдах хөшүүрэг ба товчтой пульт: нэг оператор хоёр сумыг зэрэг удирдана. Хөшүүрэг тэг байрлалдаа буцах ёстой.",
    checks: [go("lev", "Хөшүүргийн тэг байрлал, товч", "Нүдэн үзлэг, туршилт", { fix: true, fixN: "Пүрш, мэдрэгч солих" })] });
  return [
    { k: "abase", fixed: true, n: "Хойд рам (станц, шүүгээ, ороомогтой)", ru: "задняя полурама", c: [],
      info: "Дизель, эрчим хүчний станц, цахилгаан шүүгээ, кабелийн ороомог суурилсан хойд хагас рам; нугасаар урд рамтай холбогдоно.",
      checks: [ndt("crack", "Нугасны чих, тулгуурын консолын ан цав (НК)", "Соронзон нунтгийн НК"), num("bore", "Нугасны чихний нүхний элэгдэл", "мм", 0.2, [0, 0.6], [0, 1.5], "Нутромер",
        { d: 1, fixN: "Наплавка хийж засах" })] },
    { k: "hlock", op: true, n: "Нугасны түгжээг тавих", nb: "Нугасны түгжээг авах", dep: ["stand"], tool: "Нугасны түгжээний баар",
      info: "Урд, хойд рамыг хатуу баараар түгжинэ: засварын үед рам эргэж хүн хавчихаас сэргийлнэ. Бүх ажил дууссаны дараа сүүлд авна." },
    LOTO(["depr", "stand"], { n: "Дизель ба цахилгаан тэжээлийг таслах, LOTO", tool: "Цоож, LOTO хаяг, хүчдэл заагч",
      info: "Дизелийг унтрааж массын таслуурыг, цахилгаан шүүгээний гол таслуурыг салгаад цоож, хаягаар түгжинэ: тулгуур, жолооны насос санамсаргүй асахгүй. Асаах оролдлогоор шалгана." }),
    { k: "depr", op: true, n: "Тулгуур, жолооны даралтыг бууруулах", nb: "Систем дүүргэж, агаар гаргах", dep: ["scyl1", "scyl2", "hhose", "jack1", "jack2", "jack3", "jack4"],
      tool: "Манометр, юүлэх хавхлага", info: "Тулгуурыг тээврийн байрлалд татаж, түгжих хавхлага ба жолооны шугамын даралтыг юүлэх хавхлагаар бууруулна. Даралттай холбогч сулруулахгүй.",
      checks: [go("air", "Агаар гаргасан, тулгуур, жолоо гоожилтгүй", "Нүдэн үзлэг", { on: "build", fix: true, fixN: "Агаар гаргах" })] },
    { k: "stand", op: true, n: "Рамыг тулгуур дээр тавих", nb: "Тулгуурыг авч, машиныг буулгах", dep: ["deflate", "scyl1", "scyl2", "hhose", "shaft_f", "jack1", "jack2", "jack3", "jack4"],
      lift: Object.fromEntries(all.map((k) => [k, [0, 0.12, 0]])), tool: "Гидравлик домкрат, даацтай тулгуур",
      info: "Машиныг домкратаар өргөж даацтай тулгуур дээр буулгана; тулгуур домкратыг салгахаас өмнө заавал. Зөвхөн домкратаар өргөсөн машины доор ажиллахгүй." },
    { k: "deflate", op: true, n: "Дугуйн даралтыг гаргах", nb: "Дугуйг хийлж, даралтыг шалгах", dep: ["wheel1", "wheel2", "wheel3", "wheel4"], tool: "Хавхлагын түлхүүр, даралт хэмжигч",
      info: "Дугуйг салгахаас өмнө хавхлагын зүрхийг авч даралтыг бүрэн гаргана. Хийлэхдээ хамгаалах торон дотор хийнэ.",
      checks: [num("p", "Дугуйн даралт", "кПа", 650, [620, 680], [500, 750], "Даралт хэмжигч", { on: "build", d: 0, fixN: "Даралт тохируулах" })] },
    wh(1), wh(2), wh(3), wh(4), jk(1), jk(2), jk(3), jk(4), hp("hinge_u", 1.2), hp("hinge_l", -0.3), sc(1), sc(2),
    { k: "shaft_f", n: "Урд кардан гол, тулгуур холхивч", ru: "передний карданный вал с опорой", dep: ["hinge_u", "hinge_l"], dir: [0.3, -0.2, -1.5],
      info: "Хурдны хайрцгаас нугасны тулгуур холхивчоор урд гүүр рүү эргэлт дамжуулна. Хачийн люфт, шлицийн элэгдлийг шалгана.",
      checks: [num("play", "Хачийн люфт", "мм", 0.05, [0, 0.15], null, "Индикатор", { d: 2, repN: "Хач солих" })] },
    { k: "hhose", n: "Нугасны шланг, кабелийн багц", ru: "пакет рукавов и кабелей через шарнир", dep: ["hinge_u", "hinge_l"], dir: [0, 1.4, 0.6],
      info: "Нугасыг дамжин урд рам руу тос, ус, хүчний ба удирдлагын кабель дамжуулах уян багц. Үрэгдэхгүй байхаар хавчаар, хамгаалалттай.",
      checks: [go("chafe", "Үрэлт, гоожилт, хавчаар", "Нүдэн үзлэг", { fix: true, fixN: "Хамгаалалт солих" })] },
    { k: "canopy", crit: true, n: "Хамгаалах халхавч (FOPS), суудал", ru: "защитный навес FOPS", c: ["canopy", "seat", "light_f", "disp"], dep: ["panel1", "panel2"], dir: [0, 2.2, 0],
      tool: { s: "Кран, дүүжлүүр", b: "Кран, момент түлхүүр" }, fit: "Бэхэлгээний боолтыг нормын моментоор; FOPS бүтцэд гагнах, өрөмдөхийг хориглоно",
      info: "Нурж унах чулуунаас хамгаалах халхавч (FOPS), урд хамгаалах тор, суудал, жолооны хүрд, дэлгэц, ажлын гэрэл. Оператор сумнаас аюулгүй зайд суух ёстой.",
      checks: [go("fops", "FOPS бүтэц, гагнаас, шошго", "Нүдэн үзлэг"), num("tq", "Бэхэлгээний боолтын момент", "Н·м", 420, [400, 440], [300, 500], "Момент түлхүүр",
        { on: "build", d: 0, fixN: "Дахин чангалах" })] },
    pn(1), pn(2),
    { k: "fframe", n: "Урд рам (сум, тэжээгчтэй)", ru: "передняя полурама с бурильным оборудованием", dir: [2.4, 0.3, 0], tool: { s: "Кран, тулгуур, дүүжлүүр", b: "Кран, чиглүүлэх шон" },
      c: ["fframe", "axle_f", "dvalve1", "dvalve2"].concat(...[1, 2].map((n) => ["boom", "rot", "feed", "drill", "rod", "bit", "cent"].map((k) => k + n))),
      info: "Хоёр сум, тэжээгч, перфоратор, урд гүүр ба бүхээгийн тавцан суурилсан урд хагас рам. Нугасны хурууг авсны дараа тулгуур дээр түлхэж салгана.",
      checks: [ndt("crack", "Сумны тулгуур, нугасны чихний ан цав (НК)", "Соронзон нунтгийн НК")] },
  ];
}
function partsB(S) {
  return [
    { k: "bbase", fixed: true, n: "Хойд рам ба тээвэрлэгч", ru: "рама шасси", c: [],
      info: "Тээвэрлэх дизель хөдөлгүүр ба дамжуулга суурилах хойд рам. Дизель нь зөвхөн машиныг шилжүүлэхэд; өрөмдлөг цахилгаанаар явагдана.",
      checks: [go("run", "Явж туршиж, тоормосны туршилт", "Туршилтын налуу", { on: "build", fix: true, fixN: "Тоормос тохируулах" })] },
    { k: "loto", op: true, n: "Дизелийг зогсоож, массын таслуурыг LOTO-оор түгжих", nb: "LOTO-г авч, массын таслуурыг залгах", dep: ["drain", "crane"], tool: "Цоож, LOTO хаяг",
      info: "Дизелийг унтрааж, аккумуляторын массын таслуурыг салгаад цоож, хаягаар түгжинэ. Асаах оролдлогоор тэжээлгүйг шалгана." },
    { k: "drain", op: true, n: "Хөргөх шингэн, тос, түлшийг юүлэх", nb: "Шингэн дүүргэх, түвшин шалгах", dep: ["hood", "aircl", "dpf", "start", "ftank", "shaft_r", "rad"], tool: "Юүлэх тавиур сав",
      info: "Радиатор, хөдөлгүүр, хурдны хайрцаг, түлшний савны шингэнийг тавиур саванд юүлж, хаягдлыг тусад нь хадгална.",
      checks: [go("lvl", "Түвшин, гоожилт", "Хэмжих саваа, нүдэн үзлэг", { on: "build", fix: true, fixN: "Дүүргэж, чангалах" })] },
    { k: "crane", op: true, n: "Кран, дүүжлүүр холбох", nb: "Дүүжлүүрийг салгах", dep: ["eng", "trans"], tool: "Кран, хөдөлгүүрийн дүүжлүүр",
      info: "Хөдөлгүүр, хурдны хайрцгийн өргөх цагирагт дүүжлүүр холбож жигд өргөнө. Кабелийн ороомгийг мөргөхгүй чиглүүлнэ; өргөсөн ачааны доор зогсохгүй." },
    { k: "hood", n: "Хөдөлгүүрийн хаалт, арын сараалж", ru: "капот и решётка", dep: ["eng", "fan"], dir: [0.3, 0.4, 1.9],
      info: "Хөдөлгүүрийн тасалгааг хаах хажуу, дээд хавтан ба радиаторын сараалж. Түгжээг тайлж хажуу тийш авна (дээр нь кабелийн ороомог бий).",
      checks: [go("latch", "Хаалт, түгжээ, тусгаарлагч", "Нүдэн үзлэг", { fix: true, fixN: "Засварлах" })] },
    { k: "rad", n: "Радиатор", ru: "радиатор", dir: [-1.3, 0.2, 0],
      info: "Хөдөлгүүрийн хөргөх шингэний радиатор. Тоос, шавраар бөглөрөхөд хөдөлгүүр халж, чадал буурна.",
      checks: [num("clog", "Хавтангийн бөглөрөл", "%", 5, [0, 15], [0, 40], "Нүдэн үзлэг", { d: 0, fixN: "Угааж цэвэрлэх" })] },
    { k: "fan", n: "Сэнс ба бүрхүүл", ru: "вентилятор", dep: ["rad", "eng"], dir: [-0.8, 0.3, 1.3],
      info: "Хөдөлгүүрийн оосроор эргэх сэнс радиатороор агаар татна. Далбааны хагарал, оосрын чангыг шалгана.",
      checks: [go("blade", "Далбаа, оосор, холхивч", "Нүдэн үзлэг", { fix: true, fixN: "Оосор солих" })] },
    { k: "aircl", n: "Агаар цэвэрлэгч", ru: "воздухоочиститель", dir: [-0.3, 0.4, 1.5],
      info: "Хуурай төрлийн агаар цэвэрлэгч, тоос гаргах хавхлагатай. Эсэргүүцэл ихэссэн бол элементийг солино.",
      checks: [num("dp", "Шүүлтүүрийн эсэргүүцэл", "кПа", 2.5, [0, 5], [0, 7.5], "Вакуумметр", { d: 1, fixN: "Элемент солих" })] },
    { k: "dpf", n: "Яндан, цэвэршүүлэгч (катализатор, шүүгч)", ru: "выхлопная система с нейтрализатором", dep: ["eng"], dir: [0, 0.4, -1.6],
      info: "Исэлдүүлэх катализатор ба тортог шүүгч: далд уурхайн агаарт ялгарах CO, тортгийг бууруулна. Яндан доош, ханаас холдуулж гаргана.",
      checks: [num("dp", "Даралтын уналт", "кПа", 6, [0, 10], [0, 18], "Дифференциал манометр", { d: 1, fixN: "Цэвэрлэх" })] },
    { k: "ftank", n: "Түлшний сав", ru: "топливный бак", dir: [0.9, 0, 1.3],
      info: "Түлшний сав: түвшний заагч, амьсгалуур, тунадас гаргах бөглөөтэй. Түлшийг юүлсний дараа салгана.",
      checks: [go("leak", "Гоожилт, амьсгалуур", "Нүдэн үзлэг", { fix: true, fixN: "Битүүмжлэх" })] },
    { k: "start", n: "Асаагуур", ru: "стартер", dep: ["eng"], dir: [0.3, 0.3, -1.4],
      info: "Дизелийг асаах 24 В цахилгаан мотор, соленоид реле. Асаах гүйдлээр сойз, холхивчийн төлөвийг үнэлнэ.",
      checks: [num("i", "Асаах гүйдэл", "А", 450, [0, 600], [0, 850], "Гүйдэл хэмжих хавчаар", { on: "build", d: 0, fixN: "Сойз, холхивч засах" })] },
    { k: "eng", n: "Дизель хөдөлгүүр (тээвэрлэх)", ru: "дизельный двигатель", dep: ["mnt1", "mnt2", "trans"], dir: [0.1, 1.0, 2.2], tool: "Кран, хөдөлгүүрийн дүүжлүүр",
      info: `Шингэн хөргөлттэй, турбо-цэнэглэгчтэй дизель (≈${S.Pd} кВт): зөвхөн машиныг шилжүүлэх, байрлуулахад. Өрөмдөх үед унтарсан байна.`,
      checks: [num("comp", "Цилиндрийн шахалт (хамгийн бага)", "МПа", 3.0, [2.6, null], [2.2, null], "Компрессометр", { d: 1, fixN: "Хавхлага тохируулах" }),
        go("oil", "Тосны шинжилгээ", "Лабораторийн шинжилгээ", { fix: true, fixN: "Тос, шүүлтүүр солих" })] },
    { k: "mnt1", n: "Хөдөлгүүрийн хойд дэр", ru: "задние опоры двигателя", dir: [-0.4, 0.3, 1.2],
      info: "Чичиргээ шингээх резин дэр. Суусан, хагарсан дэр хоолой, яндан тасрахад хүргэнэ.", checks: [num("sag", "Суулт", "мм", 2, [0, 4], null, "Шугам", { d: 1, repN: "Дэр солих" })] },
    { k: "mnt2", n: "Хөдөлгүүрийн урд дэр", ru: "передние опоры двигателя", dir: [0.4, 0.3, 1.2],
      info: "Нисэх дугуйн талын резин дэр: хөдөлгүүрийн жинг даана.", checks: [num("sag", "Суулт", "мм", 2, [0, 4], null, "Шугам", { d: 1, repN: "Дэр солих" })] },
    { k: "trans", n: "Хурдны хайрцаг, гидротрансформатор", ru: "коробка передач с гидротрансформатором", dir: [0.3, 0.9, 1.4], tool: "Кран, дүүжлүүр",
      info: "Гидротрансформатор ба powershift хурдны хайрцаг: урд, хойд гүүр рүү эргэлт хуваана. Шүүрч авалтын даралтыг манометрээр шалгана.",
      checks: [num("clp", "Шүүрч авалтын даралт", "кПа", 1600, [1450, 1750], [1200, 1900], "Манометр", { on: "build", d: 0, fixN: "Тохируулах" })] },
    { k: "shaft_r", n: "Хойд кардан гол", ru: "задний карданный вал", dep: ["trans"], dir: [0, -0.1, -1.3],
      info: "Хурдны хайрцгийн доод гаралтаас хойд гүүрний гол араа руу эргэлт дамжуулна.", checks: [num("play", "Хачийн люфт", "мм", 0.05, [0, 0.15], null, "Индикатор", { d: 2, repN: "Хач солих" })] },
  ];
}
function partsC() {
  const em = (i) => ({ k: "emot" + i, cls: "emot", crit: true, n: `Өрмийн цахилгаан мотор №${i}`, ru: "электродвигатель насосной станции", dir: [0, 0.9, i === 1 ? 1.6 : -1.6],
    tool: { s: "Кран, дүүжлүүр", b: "Кран, тэгшлэгч багаж" }, fit: "Насостой тэнхлэгийг тэгшилж, холбогчийн завсрыг тохируулна",
    info: "Гурван фазын асинхрон мотор (≈55 кВт): гидравлик насосыг эргүүлнэ. Ороомгийн тусгаарлагч, холхивчийн чичиргээг хэмжинэ.",
    checks: [num("ins", "Ороомгийн тусгаарлагчийн эсэргүүцэл", "МОм", 200, [10, null], [2, null], "Мегомметр (1000 В)", { d: 0, fixN: "Хатааж, лакдах" }),
      num("vib", "Холхивчийн чичиргээ", "мм/с", 2.0, [0, 4.5], [0, 7.1], "Чичиргээ хэмжигч", { d: 1, fixN: "Холхивч солих" })] });
  const pp = (i) => ({ k: "pump" + i, cls: "pump", n: `Гидравлик насос №${i}`, ru: "аксиально-поршневой насос", dep: ["emot" + i], dir: [0.8, 0.9, i === 1 ? 1.0 : -1.0],
    info: "Хувьсах эзэлхүүнтэй тэнхлэгийн поршент насос: перфоратор, тэжээгч, сумыг тосоор хангана. Урсгалын туршилтаар эзэлхүүний АҮК-ийг тогтооно.",
    checks: [num("eff", "Эзэлхүүний АҮК", "%", 95, [90, 100], [82, 100], "Урсгал хэмжигч", { d: 0, fixN: "Насосыг засварлах" })] });
  const dv = (i) => ({ k: "dvalve" + i, cls: "dvalve", n: `Өрмийн хуваарилагч №${i}`, ru: "гидрораспределитель бурения", dir: [0.6, 0.9, i === 1 ? 0.7 : -0.7],
    info: "Перфораторын цохилт, эргэлт, тэжээлт, сумны хөдөлгөөнийг удирдах хавхлагын блок. Дотоод гоожилт тэжээлтийн хүчийг бууруулна.",
    checks: [go("leak", "Золотникийн гоожилт, ажиллагаа", "Туршилтын стенд", { fix: true, fixN: "Битүүмжлэгч солих" })] });
  return [
    { k: "cbase", fixed: true, n: "Машины их бие", ru: "корпус машины", c: [],
      info: "Гидравлик станц, ус, агаарын систем суурилах рам. Угсарсны дараа цохилтын ба тэжээлтийн даралтыг тохируулна.",
      checks: [num("pp", "Цохилтын даралт (өрөмдөх үед)", "МПа", 20, [18, 22], [15, 24], "Манометр", { on: "build", d: 1, fixN: "Хавхлага тохируулах" })] },
    LOTO(["depr"]),
    { k: "depr", op: true, n: "Даралтыг бууруулах (тос, ус, агаар)", nb: "Систем дүүргэж, агаар гаргах", dep: ["hose_p", "hfilt", "wfilt", "comp"], tool: "Манометр, юүлэх хавхлага",
      info: "Перфораторын аккумулятор, тос, усны шугам, компрессорын савны даралтыг юүлэх хавхлагаар бууруулна. Даралттай холбогч сулруулахгүй.",
      checks: [go("air", "Агаар гаргасан, гоожилтгүй", "Нүдэн үзлэг", { on: "build", fix: true, fixN: "Агаар гаргах" })] },
    { k: "htank", n: "Гидравлик сав", ru: "гидробак", dir: [0, 0.6, -1.6], tool: "Кран, дүүжлүүр",
      info: "Гидравлик тосны сав: түвшний шил, температур мэдрэгч, амьсгалуур, сорох шүүртэй. Тосны цэвэр байдал перфораторын насжилтыг тодорхойлно.",
      checks: [go("brth", "Амьсгалуур, түвшин, сорох шүүр", "Нүдэн үзлэг", { fix: true, fixN: "Цэвэрлэх, солих" })] },
    { k: "hfilt", n: "Буцах шугамын шүүлтүүр", ru: "фильтр сливной линии", dep: ["htank"], dir: [0, 1.3, -0.9],
      info: "Буцах тосыг шүүнэ; бөглөрөхөд тойрох хавхлага онгойж бохир тос савд орно.",
      checks: [num("dp", "Даралтын уналт", "кПа", 100, [0, 250], null, "Дифференциал манометр", { d: 0, repN: "Элемент солих" })] },
    em(1), em(2), pp(1), pp(2),
    { k: "hcool", n: "Тосны хөргөгч (сэнстэй)", ru: "маслоохладитель", dir: [0, 1.6, 0],
      info: "Перфораторын ажлын тосыг хөргөх агаарын хөргөгч, гидромотортой сэнс. Тос 60 °C-ээс халвал зуурамтгай чанар алдагдана.",
      checks: [num("dt", "Тосны температурын уналт (орох − гарах)", "°C", 10, [6, null], [3, null], "Термометр", { d: 0, fixN: "Хавтан цэвэрлэх" })] },
    { k: "wpump", n: "Усны даралт нэмэгч насос", ru: "водяной бустерный насос", dir: [-0.3, 1.4, 0],
      info: "Уурхайн усны шугамын даралтыг нэмж, штангаар дамжуулан цооногийг угаана: өрмийн нунтгийг гаргаж, тоосыг дарна.",
      checks: [num("p", "Угаах усны даралт", "бар", 15, [12, 20], [8, 24], "Манометр", { on: "build", d: 0, fixN: "Насос засварлах" })] },
    { k: "wfilt", n: "Усны шүүлтүүр", ru: "водяной фильтр", dir: [0.5, 1.4, 0.3],
      info: "Угаах усны хольцыг шүүнэ: хольц перфораторын угаах хошуу, штангийн сувгийг бөглөнө.",
      checks: [num("dp", "Даралтын уналт", "бар", 0.3, [0, 0.8], null, "Манометр", { d: 1, repN: "Элемент солих" })] },
    { k: "comp", n: "Агаарын компрессор", ru: "воздушный компрессор", dir: [0, 0, -1.6],
      info: "Перфораторын бариулыг тосолгооны агаараар хангах шураг компрессор. Агаарын даралт, тосны түвшинг шалгана.",
      checks: [num("p", "Агаарын даралт", "бар", 7, [6, 8], [5, 9], "Манометр", { on: "build", d: 1, fixN: "Тохируулах" })] },
    dv(1), dv(2),
    { k: "hose_p", n: "Даралтын шланг, усны шугам", ru: "напорные рукава и водяная линия", dep: ["pump1", "pump2", "dvalve1", "dvalve2", "htank", "hcool", "wpump"], dir: [0, 2.2, 0.3],
      info: "Насосоос хуваарилагч руу тос, даралт нэмэгчээс сум руу ус дамжуулах шланг. Үрэгдсэн, хөөсөн шлангийг даруй солино.",
      checks: [go("hose", "Шлангийн гадаргуу, холбогч", "Нүдэн үзлэг")] },
  ];
}
function partsD(S) {
  const sf = (i) => ({ k: "soft" + i, cls: "soft", n: `Моторын зөөлөн асаагуур №${i}`, ru: "устройство плавного пуска", dep: ["cabinet"], dir: [-0.2 * i, 0.4 + 0.3 * i, 1.2],
    info: "Өрмийн моторыг гүйдлийн огцом өсөлтгүйгээр асаана; дулааны хамгаалалттай. Контактын хэт халалтыг дулааны камераар шалгана.",
    checks: [num("t", "Контактын температур (ачаалалтай)", "°C", 45, [0, 70], [0, 90], "Дулааны камер", { d: 0, fixN: "Контакт чангалах" })] });
  const bt = (i) => ({ k: "batt" + i, cls: "batt", n: `Аккумулятор 12 В №${i}`, ru: "аккумуляторная батарея", dir: [-0.3 * (i - 1), 0, -1.3 - 0.3 * i],
    info: "Хоёр 12 В аккумулятор 24 В тэжээл үүсгэнэ: дизелийг асааж, гэрэл, удирдлагыг тэжээнэ.",
    checks: [num("u", "Хүчдэл (тайван үед)", "В", 12.7, [12.4, null], [11.8, null], "Мультиметр", { d: 1, fixN: "Цэнэглэх" })] });
  return [
    { k: "dbase", fixed: true, n: "Машины их бие", ru: "корпус машины", c: [],
      info: "Цахилгаан тоноглол суурилах рам, станц. Угсарсны дараа газардуулгын эсэргүүцэл ба газардуулгын хяналтын релег шалгана.",
      checks: [num("pe", "Газардуулгын (PE) дамжуулагчийн эсэргүүцэл", "Ом", 0.3, [0, 1], [0, 3], "Микроомметр", { on: "build", d: 2, fixN: "Холболт цэвэрлэх" })] },
    LOTO(["cable", "slip", "cdoor", "disp", "light_f", "light_r", "estop"], { n: `Тэжээлийн кабелийг (${S.U} В) самбараас таслах, LOTO` }),
    { k: "cable", crit: true, n: "Тэжээлийн уян кабель", ru: "гибкий питающий кабель", dep: ["reel"], dir: [-1.1, 0.1, 0.9],
      info: `Уурхайн хуваарилах самбараас машиныг ${S.U} В-оор тэжээх уян, хуягласан кабель. Гэмтсэн бүрхүүлтэй кабелийг ашиглахыг хориглоно.`,
      checks: [num("ins", "Тусгаарлагчийн эсэргүүцэл", "МОм", 500, [100, null], [20, null], "Мегомметр (2500 В)", { d: 0, fixN: "Муфтаар засах" }), go("sheath", "Бүрхүүл, залгуур", "Нүдэн үзлэг",
        { fix: true, fixN: "Залгуур солих" })] },
    { k: "slip", n: "Ороомгийн гулсах цагираг", ru: "токосъёмник барабана", dep: ["reel"], dir: [0, 0.2, -1.3],
      info: "Эргэх ороомгоос суурин шүүгээ рүү гүйдэл дамжуулах цагираг ба сойз. Сойз элэгдэхэд оч үсэрч, контакт халана.",
      checks: [num("brush", "Сойзны үлдсэн урт", "мм", 18, [8, null], null, "Штангенциркуль", { d: 0, repN: "Сойз солих" })] },
    { k: "reel", n: "Кабелийн ороомог (гидромотортой)", ru: "кабельный барабан", dir: [-0.7, 1.4, 0], tool: { s: "Кран, дүүжлүүр", b: "Кран, дүүжлүүр" },
      info: "Машин урагшлахад кабелийг тавьж, ухрахад гидромотороор ороох ороомог; кабель сул унжих, татагдахаас сэргийлнэ. Тоормос, хурцадмалыг шалгана.",
      checks: [go("tens", "Ороох хүч, тоормос, хөтлөгч", "Туршилт", { fix: true, fixN: "Тохируулах" })] },
    { k: "cdoor", n: "Шүүгээний хаалга", ru: "дверь электрошкафа", dep: ["mcb", "soft1", "soft2", "plc"], dir: [0, 0, 1.5],
      info: "Тоос, ус нэвтрэхгүй битүүмжлэлтэй хаалга (IP хамгаалалт); гол таслуурын бариул хаалган дээр. Хүчдэлтэй үед хаалгыг онгойлгохгүй түгжээтэй.",
      checks: [go("gask", "Жийрэг, түгжээ", "Нүдэн үзлэг", { fix: true, fixN: "Жийрэг солих" })] },
    { k: "mcb", crit: true, n: "Гол автомат таслуур", ru: "главный автоматический выключатель", dep: ["cabinet"], dir: [0.2, 0.3, 1.1],
      info: "Машины бүх хүчний хэлхээг тасладаг автомат, газардуулгын хамгаалалттай. LOTO-ын цоож бариул дээр тавигдана.",
      checks: [go("trip", "Хамгаалалтын туршилт (тест товч)", "Туршилт", { on: "build", fix: true, fixN: "Таслуур солих" })] },
    sf(1), sf(2),
    { k: "plc", n: "Удирдлагын хянагч (PLC), холбооны модуль", ru: "контроллер управления", dep: ["cabinet"], dir: [0.3, -0.1, 1.2],
      info: "Сум, перфоратор, мэдрэгчийн дохиог боловсруулж хавхлагуудыг удирдана; алдааны бүртгэлтэй. Оношлогооны компьютерээр уншина.",
      checks: [go("dtc", "Алдааны бүртгэл", "Оношлогооны компьютер", { fix: true, fixN: "Алдааг арилгах" })] },
    { k: "cabinet", n: "Цахилгаан шүүгээ (их бие)", ru: "электрошкаф", dir: [0, 1.4, 1.0], tool: { s: "Кран, дүүжлүүр", b: "Кран, дүүжлүүр" },
      info: "Хүчний ба удирдлагын тоноглолын битүү шүүгээ, чичиргээ шингээх тулгууртай.",
      checks: [go("vib", "Тулгуур, кабель оруулагч", "Нүдэн үзлэг", { fix: true, fixN: "Чангалах" })] },
    { k: "xfmr", n: "Удирдлагын трансформатор", ru: "трансформатор цепей управления", dir: [0, 0, 1.4],
      info: `${S.U} В-ыг удирдлага, гэрэлтүүлгийн 400/230/24 В болгоно. Ороомгийн температур, тусгаарлагчийг шалгана.`,
      checks: [num("ins", "Тусгаарлагчийн эсэргүүцэл", "МОм", 200, [10, null], [2, null], "Мегомметр", { d: 0, fixN: "Хатаах" })] },
    bt(1), bt(2),
    { k: "iso", crit: true, n: "Массын таслуур (24 В)", ru: "выключатель массы", dep: ["batt1", "batt2"], dir: [0.2, 0.4, 1.0],
      info: "Аккумуляторыг 24 В-ын бүх хэлхээнээс тасална; дизелийн LOTO энд тавигдана.",
      checks: [num("dv", "Контактын хүчдэлийн уналт", "мВ", 50, [0, 100], [0, 300], "Мультиметр", { d: 0, fixN: "Контакт цэвэрлэх" })] },
    { k: "harn", n: "Хүчний ба удирдлагын кабелийн багц", ru: "силовые и контрольные кабели", dep: ["cabinet", "iso", "xfmr"], dir: [0, 1.9, 0.2],
      info: "Шүүгээнээс мотор, ороомог, бүхээгийн пульт, гэрэл, мэдрэгч рүү очих кабель. Нугасыг уян хэсгээр дайрна.",
      checks: [num("ins", "Тусгаарлагчийн эсэргүүцэл", "МОм", 100, [10, null], [1, null], "Мегомметр", { d: 0, fixN: "Гэмтсэн хэсгийг засах" })] },
    { k: "disp", n: "Операторын дэлгэц", ru: "дисплей оператора", dep: ["harn"], dir: [0.6, 1.1, 0],
      info: "Цооногийн тор, сумны байрлал, даралт, алдааг харуулах дэлгэц.", checks: [go("img", "Дэлгэц, товч", "Нүдэн үзлэг", { fix: true, fixN: "Холбогч засах" })] },
    { k: "light_f", n: "Ажлын гэрэл (халхавч, сум)", ru: "рабочие фары", dep: ["harn"], dir: [0.9, 1.2, 0],
      info: "Мөргөцөг ба ажлын бүсийг гэрэлтүүлэх LED гэрэл.", checks: [go("led", "LED, шил", "Нүдэн үзлэг", { fix: true, fixN: "Гэрэл солих" })] },
    { k: "light_r", n: "Хойд гэрэл", ru: "задние фары", dep: ["harn"], dir: [-1.0, 0.4, 0],
      info: "Ухрах ба тээвэрлэх үеийн хойд гэрэл, анхааруулах дохио.", checks: [go("led", "LED, шил", "Нүдэн үзлэг", { fix: true, fixN: "Гэрэл солих" })] },
    { k: "estop", crit: true, n: "Яаралтай зогсоох товчлуурууд", ru: "кнопки аварийной остановки", dep: ["harn"], dir: [0.5, 0.6, 1.0],
      info: "Урд, хойд, пульт дээрх улаан товч: дарахад бүх хөдөлгөөн, моторыг шууд зогсооно. Товч бүрийг туршина.",
      checks: [go("test", "Товч бүрийн туршилт", "Туршилт", { on: "build", fix: true, fixN: "Товч солих" })] },
  ];
}
function partsE(S) {
  const two = (fn) => [fn(1), fn(2)];
  const up = (i, a, b) => (i === 1 ? a : b);
  return [
    { k: "ebase", fixed: true, n: "Тээвэрлэгч (урд рамын сумны тулгууртай)", ru: "шасси с кронштейнами стрел", c: [],
      info: "Сумны тулгуур, удирдлагын пульт суурилсан тээвэрлэгч. Угсарсны дараа сумыг мөргөцгийн торын цэг бүрд байрлуулж тохируулна.",
      checks: [num("pos", "Сумны байрлалын алдаа (торын цэгт)", "мм", 20, [0, 50], [0, 100], "Хэмжих тор, лазер заагч", { on: "build", d: 0, fixN: "Мэдрэгч калибровк хийх" })] },
    { k: "park", op: true, n: "Сумыг доош буулгаж, тэжээгчийг тулгуур дээр тавих", nb: "Тулгуурыг авч, сумыг шалгах", dep: ["loto"], tool: "Модон тулгуур, удирдлагын хөшүүрэг",
      info: "Мотор ажиллаж байхад тэжээгчийг доош буулгаж модон тулгуур дээр тавина: хуруу шахахад сум унахгүй. Дараа нь моторыг зогсооно." },
    LOTO(["crane", "bit1", "bit2"]),
    { k: "crane", op: true, n: "Кран, дүүжлүүр холбох", nb: "Дүүжлүүрийг салгах", dep: ["drill1", "drill2", "cent1", "cent2", "feed1", "feed2", "rot1", "rot2", "boom1", "boom2"], tool: "Кран, дүүжлүүр",
      info: "Перфоратор, тэжээгч, сумыг краноор барьж байж бэхэлгээг сулруулна. Урт тэжээгчийг хоёр цэгээр дүүжилнэ." },
    ...two((i) => ({ k: "bit" + i, cls: "bit", n: `Өрмийн хошуу (${LR(i)})`, ru: "буровая коронка", dep: ["rod" + i], dir: [1.0, up(i, 2.9, 0.8), up(i, 2.4, -2.9)], tool: "Хошуу салгах түлхүүр",
      info: `Карбид товчтой хошуу (⌀≈${S.bit} мм): цохилтоор чулууг бутлана. Товч хавтгайрахад өрөмдөх хурд буурч, цооног нарийсна — хурцлах эсвэл солих.`,
      checks: [num("dia", "Хошууны диаметр (элэгдсэн)", "мм", S.bit, [S.bit - 3, null], null, "Цагираг шаблон", { d: 1, repN: "Хошуу солих" }), num("flat", "Товчны хавтгайрал", "мм", 2, [0, 4],
        [0, 8], "Товчны шаблон", { d: 1, fixN: "Хурцлах" })] })),
    ...two((i) => ({ k: "rod" + i, cls: "rod", n: `Өрмийн штанга (${LR(i)})`, ru: "буровая штанга", dep: ["drill" + i, "cent" + i], dir: [0.3, up(i, 2.8, 0.8), up(i, 2.4, -2.9)],
      info: `Зургаан талт, төв нүхтэй (угаах ус) штанга (≈${S.rod} м): цохилт ба эргэлтийг хошуунд дамжуулна. Муруйсан штанга цооногийг хазайлгана.`,
      checks: [num("bend", "Муруйлт", "мм/м", 0.3, [0, 1], null, "Шугам, щуп", { d: 1, repN: "Штанга солих" }), go("thr", "Сүвний (резьб) элэгдэл, ан цав", "Сүвний шаблон", { fix: false })] })),
    ...two((i) => ({ k: "cent" + i, cls: "cent", n: `Штангийн чиглүүлэгч (${LR(i)})`, ru: "люнет (центратор штанги)", dep: ["feed" + i], dir: [0.5, up(i, 2.3, 0.6), up(i, 2.0, -2.4)],
      info: "Тэжээгчийн урд хэсэгт штангийг тэнхлэгт нь барьж, цооног эхлүүлэхэд хазайлтаас сэргийлнэ.",
      checks: [num("bush", "Втулкийн элэгдэл", "мм", 1, [0, 3], null, "Штангенциркуль", { d: 1, repN: "Втулк солих" })] })),
    ...two((i) => ({ k: "drill" + i, cls: "drill", crit: true, n: `Гидравлик перфоратор (${LR(i)})`, ru: "гидравлический перфоратор", dep: ["feed" + i], dir: [-0.3, up(i, 2.4, 0.6), up(i, 2.1, -2.5)],
      tool: { s: "Кран, дүүжлүүр", b: "Кран, момент түлхүүр" },
      info: "Поршень шанкийг цохиж, долгион штангаар хошуунд хүрнэ; тусдаа мотор эргүүлнэ. Аккумуляторын азотын даралт, шанкийн элэгдлийг шалгана.",
      checks: [num("n2", "Аккумуляторын азотын даралт", "МПа", 5.5, [5.0, 6.0], [3.5, 6.0], "Азот цэнэглэх багаж", { d: 1, fixN: "Азот цэнэглэх" }), num("shank", "Шанкийн шлицийн элэгдэл", "мм", 0.5,
        [0, 1.5], null, "Шаблон", { d: 1, repN: "Шанк солих" })] })),
    ...two((i) => ({ k: "feed" + i, cls: "feed", n: `Тэжээгч (${LR(i)})`, ru: "податчик", dep: ["rot" + i], dir: [0.4, up(i, 1.8, 0.4), up(i, 1.7, -2.0)], tool: { s: "Кран, хоёр цэгийн дүүжлүүр", b: "Кран" },
      info: `Хөнгөн цагаан профилтой тэжээгч (≈${S.feed} м): перфораторыг гулсуураар урагшлуулж, тэжээлтийн хүч өгнө. Шулуун байдал, гулсуурын завсрыг шалгана.`,
      checks: [num("str", "Профилийн шулуун байдал", "мм/3 м", 1, [0, 2], [0, 4], "Шугам, щуп", { d: 1, fixN: "Тэгшлэх" }), num("slide", "Гулсуурын завсар", "мм", 1, [0, 2], [0, 3], "Щуп",
        { d: 1, fixN: "Гулсуур солих" })] })),
    ...two((i) => ({ k: "rot" + i, cls: "rot", n: `Эргүүлэх механизм, тэжээгчийн бэхэлгээ (${LR(i)})`, ru: "вращатель податчика", dep: ["boom" + i], dir: [0.6, up(i, 1.3, 0.3), up(i, 1.3, -1.5)],
      info: "Тэжээгчийг сумны тэнхлэгийн эргэн тойронд эргүүлж (360°), хазайлгана; дээвэр, хананы цооногийг гаргана. Шүдний люфтийг шалгана.",
      checks: [num("bl", "Шүдний люфт", "град", 0.5, [0, 1.0], [0, 2.0], "Индикатор", { d: 1, fixN: "Тохируулах" })] })),
    ...two((i) => ({ k: "boom" + i, crit: true, n: `Сум (${LR(i)})`, ru: "стрела бурильной установки", dep: [], dir: [0.3, up(i, 0.9, 0.2), up(i, 0.9, -1.0)], tool: { s: "Кран, хуруу шахагч", b: "Кран, хуруу шахагч" },
      info: "Телескоп сум: өргөх, хажуу тийш эргүүлэх цилиндр ба параллел механизмтай. Гагнаас, хурууны завсрыг шалгана; ачаалалтай гагнаасны ан цав аюултай.",
      checks: [ndt("crack", "Сумны гагнаас, тулгуурын ан цав (НК)", "Соронзон нунтгийн НК"), num("pin", "Тулгуур хурууны завсар", "мм", 0.4, [0, 1.0], [0, 2.0], "Щуп", { d: 1, fixN: "Втулк солих" })] })),
  ];
}

/* ======================= лаборатори ======================= */
function lab(X, mode) {
  const SG = window.SGPro, KA = window.SGProAsm;
  if (!SG || !SG.view || !KA) throw new Error("3D үзүүлэгч ачаалагдсангүй");
  const S = SPEC[mode], D = dims(S), TITLE = "Jumbo өрмийн машин: задлах, угсрах";
  const V = SG.view(X, { title: TITLE, bg: ["#80868c", "#22262a"], pattern: SG.pattern && SG.pattern.blueprint });
  const T = V.THREE, K = kit(V), MT = mats(V, S), C = comps(K, MT, D, S), ALL = Object.keys(C).filter((k) => k[0] !== "_");
  const { r, W, xF, xR, zt, yD, yFD, yPD, xN, xc0, xc1, RC, xFace, FE, xe0, xe1, ye, xt0 } = D;
  const labels = [];
  const label = (text, parent, pos, o = {}) => { const a = new T.Object3D(); a.position.set(pos[0], pos[1], pos[2]); parent.add(a); const l = V.label(text, a, Object.assign({ group: "wl", size: 0.09,
    off: [0, 0.4, 0] }, o)); labels.push(l); return l; };
  const labelW = (text, obj, w, o) => { if (!obj) return null; obj.updateMatrixWorld(true); const p = obj.worldToLocal(new T.Vector3(w[0], w[1], w[2])); return label(text, obj, [p.x, p.y, p.z], o); };
  const pick0 = (g) => { g.traverse((m) => { m.userData.noPick = true; }); return g; };
  const build = (name, keys) => { const b = new K.Bag(), ex = []; for (const k of keys) { const c = C[k]; if (!c) continue; if (c.fill) c.fill(b); if (c.objs) ex.push(...c.objs()); } return K.grp(b, name, ex); };
  const vis = (fill, name) => { const b = new K.Bag(); fill(b); const g = new T.Group(); g.name = name; b.bake(g); g.visible = false; return pick0(g); };
  const bx = (x0, x1, y0, y1, z0, z1) => ({ c: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], h: [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2] });
  const faceB = bx(xFace - 0.3, xFace + 0.1, 0, 5.2, -2.6, 2.6), whole = bx(-5.4, xFace, 0, 3.0, -1.4, 1.4), carrier = bx(-5.0, 3.6, 0, 3.0, -1.3, 1.3), exV = bx(-6.0, xFace + 1.0, 0, 5.0, -3.5, 3.5);
  const OPV = {};

  /* ---- ажилбарын дүрслэл ---- */
  const LOTOP = { B: [-2.95, 1.32, 1.3], C: [-0.65, 2.1, 1.28], D: [-0.65, 2.1, 1.28], E: [-0.65, 2.1, 1.28] };
  function opObjs(g, sk, keys) {
    const o = (OPV[sk] = {}), has = (k) => keys.includes(k), add = (k, obj) => { g.add(obj); o[k] = obj; };
    if (has("hlock")) add("hlock", vis((b) => { b.add(MT.red, K.rbox(1.2, 0.08, 0.06, 0.02).translate(0, 0.85, 0.55)); for (let i = 0; i < 4; i++) b.add(MT.yellow, K.box(0.12, 0.082, 0.062)
      .translate(-0.45 + i * 0.3, 0.85, 0.55)); }, "hlock"));
    if (has("stand")) add("stand", vis((b) => { const yt = r - 0.26 + 0.12; for (const x of [2.5, 0.6, -1.0, -3.6]) for (const s of [-1, 1]) { const z = s * 0.3;
      b.add(MT.stand, K.box(0.3, 0.03, 0.3).translate(x, 0.015, z)); b.add(MT.stand, K.cyl(0.045, 0.06, yt - 0.06, 12).translate(x, (yt - 0.06) / 2 + 0.03, z));
      b.add(MT.dark, K.box(0.16, 0.04, 0.12).translate(x, yt - 0.02, z)); } }, "stand"));
    if (has("deflate")) add("deflate", vis((b) => { for (const [x, s] of [[xF, 1], [xF, -1], [xR, 1], [xR, -1]]) { const z = s * (zt + 0.18);
      b.add(MT.yellow, K.rbox(0.1, 0.1, 0.05, 0.02).translate(x, r + 0.26, z)); b.add(MT.black, K.tube([[x, r + 0.2, z], [x + 0.1, r + 0.05, z + s * 0.05], [x + 0.22, 0.15, z + s * 0.2]], 0.01, 10, 6)); } },
      "deflate"));
    if (has("loto")) { add("loto", vis((b) => { b.add(MT.red, K.rbox(0.07, 0.09, 0.04, 0.01).translate(0, -0.06, 0)); b.add(MT.steel, K.torus(0.025, 0.006, 6, 14, Math.PI).translate(0, -0.01, 0));
      b.add(MT.red, K.box(0.12, 0.18, 0.006).translate(0, -0.22, 0.02)); b.add(MT.white, K.box(0.09, 0.05, 0.007).translate(0, -0.18, 0.022)); }, "loto")); o.loto.position.set(...(LOTOP[sk] || LOTOP.C)); }
    if (has("drain")) add("drain", vis((b) => { b.add(MT.yellow, K.rbox(1.1, 0.1, 0.8, 0.02).translate(0, 0.05, 0)); b.add(MT.black, K.box(1.0, 0.01, 0.7).translate(0, 0.095, 0)); }, "drain"));
    if (has("crane")) { add("crane", vis((b) => { b.add(MT.yellow, K.rbox(0.28, 0.26, 0.15, 0.03).translate(0, 0.35, 0)); b.add(MT.steel, K.cyl(0.015, 0.015, 2.4, 8).translate(0, 1.7, 0));
      b.add(MT.yellow, K.torus(0.08, 0.022, 8, 18, Math.PI * 1.5).rotateZ(Math.PI * 0.75).translate(0, 0.12, 0));
      for (const e of [[0.4, -0.7, 0.2], [0.4, -0.7, -0.2], [-0.4, -0.7, 0.2], [-0.4, -0.7, -0.2]]) b.add(MT.steel, K.rodG([0, 0.04, 0], e, 0.01, 0.01, 6)); }, "crane"));
      o.crane.userData.p = sk === "B" ? [-3.5, 2.25, 0.25] : [FE[0].P1[0] - 0.4, FE[0].y + 1.0, FE[0].z]; }
    if (has("depr")) { add("depr", vis((b) => { b.add(MT.white, K.cylX(0.09, 0.03, 24)); b.add(MT.dark, K.torus(0.09, 0.01, 6, 24).rotateY(Math.PI / 2));
      b.add(MT.steel, K.cyl(0.015, 0.015, 0.12, 8).translate(0, -0.14, 0)); }, "depr")); o.depr.position.set(-1.6, yPD + 0.75, 0.25); o.depr.visible = true;
      const nb = new K.Bag(); nb.add(MT.red, K.box(0.006, 0.07, 0.008).translate(0, 0.03, 0)); const nd = new T.Group(); nb.bake(nd); nd.position.x = 0.02; o.depr.add(nd); o.depr.userData.n = nd; }
    if (has("park")) add("park", vis((b) => { for (const f of FE) { const x = xFace - 1.3, yt = f.y - 0.09; for (const dx of [-0.2, 0.2]) b.add(MT.wood, K.box(0.12, yt, 0.12).translate(x + dx, yt / 2, f.z));
      b.add(MT.wood, K.box(0.6, 0.1, 0.3).translate(x, yt - 0.05, f.z)); b.add(MT.wood, K.box(0.7, 0.08, 0.5).translate(x, 0.04, f.z)); } }, "park"));
  }
  function runOp(sk, k, t) {
    const o = OPV[sk] && OPV[sk][k]; if (!o) return;
    if (k === "depr") { if (o.userData.n) o.userData.n.rotation.x = (1 - t) * 4.2; return; }
    o.visible = t > 0.01;
    if (k === "hlock") o.position.z = (1 - t) * 1.2;
    else if (k === "stand") o.scale.y = 0.35 + 0.65 * t;
    else if (k === "deflate") { o.visible = t > 0.02 && t < 0.98; }
    else if (k === "loto") o.scale.setScalar(0.3 + 0.7 * t);
    else if (k === "drain") o.position.set((xe0 + xe1) / 2 + 0.3, 0, (1 - t) * 2.5);
    else if (k === "crane") { const p = o.userData.p; o.position.set(p[0], p[1] + (1 - t) * 1.8, p[2]); }
    else if (k === "park") o.scale.y = 0.4 + 0.6 * t;
  }

  /* ---- ажлын байрууд ---- */
  const v = (k, n, b0, dir) => Object.assign({ k, n, dir }, b0);
  const SCOPES = [
    { k: "A", n: "Тээвэрлэгч, тулгуур, бүхээг", base: "abase", parts: partsA(), dir: [0.45, 0.42, 1],
      views: [v("jumbo", "Өрмийн машин", whole, [0.45, 0.42, 1]), v("car", "Тээвэрлэгч", carrier, [0.4, 0.5, 1]), v("hinge", "Нугас, тулгуур", bx(-1.2, 1.2, 0.2, 1.8, -1.3, 1.3), [0.3, 0.9, 0.8]),
        v("face", "Мөргөцөг, цооногийн тор", faceB, [-1, 0.35, 0.22]),
        v("ex", "Задаргаа", exV, [0.4, 0.55, 1])] },
    { k: "B", n: "Дизель, дамжуулга", base: "bbase", parts: partsB(S), dir: [-0.6, 0.6, 1],
      views: [v("eng", "Хөдөлгүүрийн тасалгаа", bx(-4.8, -2.6, 0.2, 2.2, -1.3, 1.3), [-0.6, 0.6, 1]), v("car", "Тээвэрлэгч", carrier, [-0.4, 0.5, 1]),
        v("ex", "Задаргаа", bx(-6.0, -1.5, 0, 3.6, -2.8, 3.4), [-0.4, 0.6, 1])] },
    { k: "C", n: "Гидравлик станц, ус, агаар", base: "cbase", parts: partsC(), dir: [0.2, 0.7, 1],
      views: [v("pack", "Эрчим хүчний станц", bx(-3.2, -0.2, 0.3, 2.6, -1.3, 1.3), [0.2, 0.7, 1]), v("car", "Тээвэрлэгч", carrier, [0.4, 0.5, 1]),
        v("tank", "Сав, компрессор", bx(-1.6, -0.2, 0.3, 2.4, -1.3, 0), [0.25, 0.55, -1]), v("ex", "Задаргаа", bx(-3.6, 3.4, 0, 4.4, -2.6, 2.6), [0.3, 0.6, 1])] },
    { k: "D", n: "Цахилгаан систем", base: "dbase", parts: partsD(S), dir: [0.2, 0.45, 1],
      views: [v("cab", "Цахилгаан шүүгээ", bx(-1.6, -0.1, 0.3, 2.6, 0, 1.3), [0.2, 0.45, 1]), v("reel", "Кабелийн ороомог", bx(-7.0, -3.4, 0, 3.0, -1.3, 1.3), [-0.5, 0.5, 1]),
        v("car", "Тээвэрлэгч", carrier, [0.4, 0.5, 1]), v("ex", "Задаргаа", bx(-7.0, 3.6, 0, 4.6, -2.4, 2.8), [0.3, 0.6, 1])] },
    { k: "E", n: "Сум ба өрмийн тоноглол", base: "ebase", parts: partsE(S), dir: [0.5, 0.45, 1],
      views: [v("boom", "Сум, тэжээгч", bx(2.6, xFace, 0, 3.2, -1.5, 1.5), [0.5, 0.45, 1]), v("drill", "Перфоратор", bx(D.xf0 - 0.3, D.xf0 + 2.2, 0.9, 3.0, -1.4, 1.5), [0.25, 0.55, 1]),
        v("bit", "Хошуу, чиглүүлэгч", bx(xFace - 1.2, xFace + 0.1, 1.0, 3.0, -1.3, 1.4), [0.5, 0.35, 1]), v("face", "Мөргөцөг, цооногийн тор", faceB, [-1, 0.35, 0.22]),
        v("ex", "Задаргаа", bx(2.6, xFace + 1.2, 0, 6.2, -4.2, 4.2), [0.4, 0.6, 1])] },
  ];
  const f1 = FE[0], f2 = FE[1];
  const LBL = {
    A: (P) => { labelW("Хойд рам", P.abase, [-1.6, yPD, 1.2], { off: [0, 0.5, 0.3] }); labelW("Урд рам", P.fframe, [3.1, yD, 1.0], { off: [0.2, 0.45, 0.4] });
      labelW("Тулгуур домкрат", P.jack1, [xN + 0.16, 0.6, 1.1], { off: [0.3, -0.3, 0.4] }); labelW("Халхавч FOPS", P.canopy, [(xc0 + xc1) / 2, 3.0, 1.0], { off: [0, 0.4, 0.3] });
      labelW("Дугуй", P.wheel1, [xF, 2 * r, zt], { off: [0.2, 0.3, 0.3] }); labelW("Нугас", P.hinge_u, [0, D.yU + 0.2, 0], { off: [0, 0.5, 0.4] }); },
    B: (P) => { labelW("Дизель хөдөлгүүр", P.eng, [(xe0 + xe1) / 2, ye + 0.4, 0.2], { off: [0.1, 0.6, 0.5], group: "wi" }); labelW("Радиатор", P.rad, [-4.35, 1.3, 0.4], { off: [-0.3, 0.4, 0.3] });
      labelW("Түлшний сав", P.ftank, [-3.4, 1.2, 1.2], { off: [0.2, 0.35, 0.3] }); labelW("Хурдны хайрцаг", P.trans, [xt0 - 0.2, 1.1, 0.25], { off: [0.3, 0.5, 0.4], group: "wi" });
      labelW("Агаар цэвэрлэгч", P.aircl, [-4.2, 1.2, 0.95], { off: [-0.2, 0.45, 0.3] }); },
    C: (P) => { labelW("Цахилгаан мотор", P.emot1, [-2.55, yPD + 0.57, 0.6], { off: [0, 0.4, 0.3] }); labelW("Насос", P.pump1, [-1.76, yPD + 0.43, 0.6], { off: [0.3, 0.45, 0.3] });
      labelW("Гидравлик сав", P.htank, [-0.9, 2.1, -0.8], { off: [0.1, 0.45, -0.2] }); labelW("Тосны хөргөгч", P.hcool, [-0.62, yD + 0.85, 0], { off: [0.2, 0.55, 0.1] });
      labelW("Усны насос", P.wpump, [-2.6, yPD + 0.28, 0], { off: [-0.2, 0.55, 0.1] }); labelW("Өрмийн хуваарилагч", P.dvalve1, [2.8, yFD + 0.26, 0.6], { off: [0.2, 0.45, 0.4] }); },
    D: (P) => { labelW("Цахилгаан шүүгээ", P.cabinet, [-0.85, 2.45, 0.8], { off: [0, 0.4, 0.3] }); labelW("Кабелийн ороомог", P.reel, [RC[0], RC[1] + 0.74, 0.3], { off: [0, 0.35, 0.3] });
      labelW("Тэжээлийн кабель", P.cable, [-6.2, 0.05, 0.55], { off: [0, 0.45, 0.4] }); labelW("Трансформатор", P.xfmr, [-0.85, 1.0, 1.15], { off: [0.2, -0.3, 0.4] });
      labelW("Гол таслуур", P.mcb, [-0.65, 2.1, 0.72], { off: [0.2, 0.3, 0.5], group: "wi" }); labelW("Яаралтай зогсоох", P.estop, [xN, 0.95, 0.85], { off: [0.3, 0.3, 0.3] }); },
    E: (P) => { labelW("Сум", P.boom1, lerp3(f1.P0, f1.P1, 0.5), { off: [0, 0.5, 0.3] }); labelW("Тэжээгч", P.feed1, [D.xf0 + 2.5, f1.y + 0.1, f1.z], { off: [0, 0.45, 0.3] });
      labelW("Перфоратор", P.drill1, [D.xf0 + 0.8, f1.yd + 0.1, f1.z], { off: [-0.2, 0.45, 0.3] }); labelW("Штанга", P.rod2, [xFace - 2.2, f2.yd, f2.z], { off: [0, -0.4, -0.3] });
      labelW("Хошуу", P.bit1, [xFace - 0.05, f1.yd, f1.z], { off: [0.3, 0.35, 0.3] }); labelW("Эргүүлэх механизм", P.rot2, [f2.P1[0] + 0.1, f2.P1[1], f2.z], { off: [0.1, -0.45, -0.3] }); },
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
    Sc.y = 0; Sc.area = { x: [-5.5, xFace], z: [W / 2 + 1.3, W / 2 + 8] };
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

  /* ---- урсгал: цахилгаан (шар), тос (улбар шар), ус (цэнхэр) ---- */
  const flowG = new T.Group(); flowG.name = "flow"; flowG.visible = false; V.root.add(pick0(flowG));
  const fmat = (hex) => { const m = new T.MeshBasicMaterial({ color: hex, depthTest: false, transparent: true, opacity: 0.95 }); m.userData.own = true; m.userData.keep = true; return m; };
  const FME = fmat(0xffd21f), FMH = fmat(0xff7a00), FMW = fmat(0x38a3ff), dotG = K.sphere(0.06, 10, 8), FP = [];
  const pth = (pts, mt) => { const seg = []; let len = 0; for (let i = 1; i < pts.length; i++) {
    const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]); seg.push(l); len += l; }
    const n = Math.max(3, Math.round(len / 0.3)), im = new T.InstancedMesh(dotG, mt, n); im.frustumCulled = false; im.renderOrder = 20; im.userData.noPick = true; im.userData.noBounds = true;
    flowG.add(im); FP.push({ pts, seg, len, n, im }); };
  const cab = [-0.9, 1.9, 0.75];
  pth([[-6.6, 0.08, 0.72], [-5.8, 0.06, 0.3], [-5.5, 0.8, 0.15], [-5.35, 1.26, 0.1], [RC[0] - 0.45, RC[1] - 0.45, 0.1], [RC[0], RC[1] - 0.3, -0.78], [-3.2, yPD + 0.05, -0.9], [-1.4, yD + 0.3, -0.25], cab], FME);
  for (const s of [-1, 1]) pth([cab, [-1.5, yPD + 0.05, s * 0.3 + 0.2], [-2.3, yPD + 0.62, s * 0.62], [-2.55, yPD + 0.3, s * 0.6]], FME);
  FE.forEach((f, i) => {
    const s = f.s, pp = [-1.76, yPD + 0.3, s * 0.6];
    pth([pp, [-1.45, yPD + 0.3, s * 0.35], [-0.45, 1.05, 0.25], [0.45, 1.05, 0.25], [2.3, yD, s * 0.45], [2.75, yFD + 0.15, s * 0.6], [f.P0[0], f.P0[1] + 0.3, f.P0[2]],
      add3(lerp3(f.P0, f.P1, 0.5), 0, 0.25, 0), [f.P1[0] - 0.35, f.y + 0.05, f.z + s * 0.18], [D.xf0 + 0.35, f.yd + 0.1, f.z]], FMH);
    pth([[-2.48, yPD + 0.16, 0], [-1.82, yPD + 0.4, 0.05], [-0.45, 1.0, 0.05], [0.45, 1.0, 0.05], [2.9, yFD + 0.1, 0], [f.P0[0], f.P0[1] + 0.32, f.P0[2] - 0.05],
      add3(lerp3(f.P0, f.P1, 0.6), 0, 0.22, -0.05), [D.xf0 + 1.5, f.yd, f.z], [xFace - 0.05, f.yd, f.z]], FMW);
  });
  let flowT = 0; const _m = new T.Matrix4(), _p = new T.Vector3(), _q = new T.Quaternion(), _s = new T.Vector3(1, 1, 1);
  function flowTick(dt) {
    flowT += dt * 0.9;
    for (const f of FP) {
      for (let i = 0; i < f.n; i++) {
        let s = (((i / f.n) * f.len + flowT) % f.len + f.len) % f.len, j = 0; while (j < f.seg.length - 1 && s > f.seg[j]) { s -= f.seg[j]; j++; }
        const a = f.pts[j], c = f.pts[j + 1], t = f.seg[j] > 0 ? Math.min(1, s / f.seg[j]) : 0; _p.set(a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t, a[2] + (c[2] - a[2]) * t);
        f.im.setMatrixAt(i, _m.compose(_p, _q, _s));
      }
      f.im.instanceMatrix.needsUpdate = true;
    }
  }
  flowTick(0);

  /* ---- мөргөцөг ба цооногийн тор ---- */
  const faceG = new T.Group(); faceG.name = "face"; V.root.add(pick0(faceG));
  const rockM = new T.MeshStandardMaterial({ color: 0x6b6259, roughness: 0.95, metalness: 0, side: T.DoubleSide, transparent: true, opacity: 0.72, depthWrite: false });
  rockM.userData.own = true; rockM.userData.keep = true;
  const hm = (hex) => { const m = new T.MeshBasicMaterial({ color: hex }); m.userData.own = true; m.userData.keep = true; return m; };
  const HM = [hm(0xe23b2e), hm(0xffd34d), hm(0xf3f4f6), hm(0x60a5fa)], holeG = K.cylX(0.065, 0.03, 12), NMAX = 240;
  const HI = HM.map((m) => { const im = new T.InstancedMesh(holeG, m, NMAX); im.count = 0; im.frustumCulled = false; im.userData.noPick = true; im.userData.noBounds = true; faceG.add(im); return im; });
  let faceMesh = null, faceLine = null; const fLbl = [];
  const calc = { Wd: 5.0, Hd: 5.0, fp: 10, l: 4.3, eta: 0.9, vp: 2.0, taux: 0.8, rho: 2.7 };
  const PR = { Wd: [3.5, 7.0], Hd: [3.5, 6.5], fp: [4, 18], l: [2.0, 4.8], eta: [0.8, 0.95], vp: [1.0, 3.5], taux: [0.3, 2.0], rho: [2.4, 3.2] };
  function profile(w, h) { // [y, z] хүрээ: хана + нуман дээвэр (сум f = W/4)
    const f = w / 4, R = (w * w / 4 + f * f) / (2 * f), cy = h - R, a0 = Math.asin(Math.min(1, w / 2 / R)), o = [[0, -w / 2], [h - f, -w / 2]];
    for (let i = 1; i < 20; i++) { const a = -a0 + (2 * a0 * i) / 20; o.push([cy + R * Math.cos(a), R * Math.sin(a)]); } o.push([h - f, w / 2], [0, w / 2]); return o;
  }
  function calcV() {
    const { Wd, Hd, fp, l, eta, vp, taux, rho } = calc, f = Wd / 4, R = (Wd * Wd / 4 + f * f) / (2 * f), th = 2 * Math.asin(Math.min(1, Wd / (2 * R)));
    const S = Wd * (Hd - f) + (R * R / 2) * (th - Math.sin(th)), N = Math.round(3.3 * Math.cbrt(fp * S * S)), adv = l * eta, Vr = S * adv, Q = Vr * rho, Lt = N * l;
    const th1 = l / vp + taux, Tm = (N * th1) / 2, q = Lt / Math.max(0.01, Vr);
    return { S, N, adv, Vr, Q, Lt, th1, Tm, q };
  }
  // цооногийн байрлал (детерминист): out[2] тойргийн (хана ба нуман дээврийн дагуу) + ёроолын (lifter), out[0] цөм (cut), out[1] бутлах (туслах),
  // out[3] хоосон цөмийн цооног. Цэнэглэх цооног out[0..2] нийт N: бутлах цооногоор N-д хүргэнэ; хоосон цооног N-д орохгүй.
  function holes(w, h, N) {
    const out = [[], [], [], []], pr = profile(w, h), y0 = 0.25;
    // хүрээ: зүүн ханы ёроолын цооногийн түвшнээс (y0) дээш → нуман дээвэр → баруун ханы y0 хүртэл
    const per = [[y0, -w / 2]].concat(pr.slice(1, -1), [[y0, w / 2]]);
    let pl = 0; const segL = []; for (let i = 1; i < per.length; i++) { const d = Math.hypot(per[i][0] - per[i - 1][0], per[i][1] - per[i - 1][1]); segL.push(d); pl += d; }
    const nc = Math.max(8, Math.round(pl / 0.65)), nl = Math.max(3, Math.round(w / 0.9) + 1), ins = (p, k) => { const yc = h * 0.45; return [p[0] + (yc - p[0]) * k, p[1] * (1 - k)]; };
    // хоёр үзүүр нь ёроолын булангийн цооногтой давхцах тул алгасна
    for (let i = 1; i < nc; i++) { let s = (pl * i) / nc, j = 0; while (j < segL.length - 1 && s > segL[j]) { s -= segL[j]; j++; } const a = per[j], b = per[j + 1], t = segL[j] ? s / segL[j] : 0;
      out[2].push(ins([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], 0.04)); }
    for (let i = 0; i < nl; i++) out[2].push([y0, -w / 2 + 0.2 + ((w - 0.4) * i) / (nl - 1)]);
    const yc = h * 0.42; for (const [dy, dz] of [[0.18, 0.18], [0.18, -0.18], [-0.18, 0.18], [-0.18, -0.18]]) out[0].push([yc + dy, dz]); out[3].push([yc, 0]);
    const np = Math.max(0, N - out[2].length - out[0].length);
    if (!np) return out;
    // бутлах цооног: дотоод талбайд төвлөрсөн тор; алхмыг багасгаж np-ээс цөөнгүй цэг олоод, жигд түүвэрлэж яг np болгоно
    const f = w / 4, R = (w * w / 4 + f * f) / (2 * f), zm = w / 2 - 0.6, top = (z) => h - R + Math.sqrt(Math.max(0, R * R - z * z)) - 0.55;
    const grid = (sp) => { const o = [], nz = Math.floor((2 * zm) / sp + 1e-6) + 1, z0 = -((nz - 1) * sp) / 2;
      for (let y = 0.85; y < h - 0.55; y += sp) for (let i = 0; i < nz; i++) { const z = z0 + i * sp; if (Math.abs(y - yc) < 0.5 && Math.abs(z) < 0.5) continue; if (y <= top(z)) o.push([y, z]); }
      return o; };
    let sp = Math.sqrt((2 * zm * (h - 1.4)) / np), cand = grid(sp);
    for (let it = 0; it < 40 && cand.length < np && sp > 0.2; it++) { sp *= 0.94; cand = grid(sp); }
    const n = Math.min(np, cand.length); for (let i = 0; i < n; i++) out[1].push(cand[Math.floor(((i + 0.5) * cand.length) / n)]);
    return out;
  }
  function updFace() {
    const pr = profile(calc.Wd, calc.Hd), x = xFace + 0.02;
    if (faceMesh) { faceMesh.geometry.dispose(); faceG.remove(faceMesh); }
    if (faceLine) { faceLine.geometry.dispose(); faceG.remove(faceLine); }
    const sh = new T.Shape(pr.map((p) => new T.Vector2(-p[1], p[0]))); const g = new T.ShapeGeometry(sh, K.q(16)).rotateY(Math.PI / 2).translate(x + 0.01, 0, 0);
    faceMesh = new T.Mesh(g, rockM); faceMesh.userData.noPick = true; faceMesh.userData.noBounds = true; faceG.add(faceMesh);
    const gs = [K.prep(K.tube(pr.map((p) => [x - 0.01, p[0], p[1]]), 0.025, 60, 6))];
    for (const z of [-calc.Wd / 2, calc.Wd / 2]) gs.push(K.prep(K.rodG([-6.0, 0.01, z], [x, 0.01, z], 0.015, 0.015, 6)));
    faceLine = new T.Mesh(K.merge(gs), MT.dim); gs.forEach((q) => q.dispose()); faceLine.userData.noPick = true; faceLine.userData.noBounds = true; faceG.add(faceLine);
    const c = calcV(), H = holes(calc.Wd, calc.Hd, c.N), m4 = new T.Matrix4();
    H.forEach((list, k) => { const im = HI[k]; im.count = Math.min(NMAX, list.length); for (let i = 0; i < im.count; i++) im.setMatrixAt(i, m4.makeTranslation(x - 0.005, list[i][0], list[i][1]));
      if (k === 3) for (let i = 0; i < im.count; i++) im.setMatrixAt(i, m4.makeScale(1, 2, 2).setPosition(x - 0.005, list[i][0], list[i][1])); im.instanceMatrix.needsUpdate = true; });
    try { if (fLbl[0]) fLbl[0].set(`S = ${nf(c.S, 1)} м² · N ≈ ${c.N} цооног`); if (fLbl[1]) fLbl[1].set(`${nf(calc.Wd, 1)} × ${nf(calc.Hd, 1)} м`); } catch {}
  }

  const flyFace = () => { try { V.fly({ pos: [xFace - 8.5, 5.4, 2.2], target: [xFace, calc.Hd * 0.45, 0] }, 1.2); } catch {} };
  /* ---- төлөв ---- */
  let xr = false, sys = false, flow = false, face = true, A = null, visKey = "";
  const applyXr = () => {
    for (const m of [MT.shell, MT.cab]) if (m.transparent !== xr) { m.transparent = xr; m.opacity = xr ? 0.14 : 1; m.depthWrite = !xr; m.needsUpdate = true; }
    V.root.traverse((o) => { if (o.isMesh && (o.material === MT.shell || o.material === MT.cab)) o.userData.noPick = xr; });
  };
  const SYS0 = Object.fromEntries(Object.keys(SYS).map((k) => [k, "#" + MT[k].color.getHexString()]));
  const applySys = () => { for (const k of Object.keys(SYS)) MT[k].color.set(sys ? SYS[k] : SYS0[k]); };
  const setGround = () => { try { V.ground({ size: [26, 18], y: 0 }); } catch {} };
  function syncVis() {
    if (!A) return;
    const view = A.mode === "view", ex = A.ex, k = [A.scope, view, ex > 0.12, ex < 0.02, xr, flow, face].join("|");
    if (k === visKey) return;
    visKey = k;
    try { V.labelGroup("wl", view); V.labelGroup("wi", view && (xr || ex > 0.12)); V.labelGroup("face", view && ex < 0.02 && face); } catch {}
    flowG.visible = flow && view && ex < 0.02; faceG.visible = face && view && ex < 0.02;
    applyXr();
  }
  fLbl.push(label(" ", faceG, [xFace, 3.6, 0], { group: "face", bg: "#7a5a06", prio: 4, off: [0.2, 0.6, 0.6] }));
  fLbl.push(label(" ", faceG, [xFace, 0.05, -1.6], { group: "face", bg: "#7a5a06", prio: 4, off: [0.3, -0.3, -0.3] }));
  updFace();
  function calcHtml() {
    const c = calcV(), { Wd, Hd, fp, l, eta, vp, taux, rho } = calc, rodOk = l <= S.rod - 0.3;
    return `<b>Мөргөцгийн талбай</b>: S = B·(H − f) + сегмент = ${nf(Wd, 1)}·(${nf(Hd, 1)} − ${nf(Wd / 4, 2)}) + сегмент = <b>${nf(c.S, 1)} м²</b> (нуман дээврийн өндөр f = B/4)<br>`
      + `<b>Цооногийн тоо</b>: N = 3.3·∛(f<sub>П</sub>·S²) = 3.3·∛(${nf(fp, 0)}·${nf(c.S, 1)}²) ≈ <b>${c.N}</b> (f<sub>П</sub> — чулуулгийн бат бэхийн коэффициент)<br>`
      + `<b>Нэг тэсэлгээний ахиц</b>: l·η = ${nf(l, 1)}·${nf(eta, 2)} = <b>${nf(c.adv, 2)} м</b>; бутласан эзэлхүүн S·l·η = ${nf(c.Vr, 0)} м³ (бүтэн), ${nf(c.Q, 0)} т (ρ = ${nf(rho, 2)} т/м³)<br>`
      + `<b>Өрөмдлөг</b>: нийт урт N·l = ${nf(c.Lt, 0)} м, хувийн өрөмдлөг ${nf(c.q, 2)} м/м³; нэг цооног l/v + t<sub>т</sub> = ${nf(l, 1)}/${nf(vp, 1)} + ${nf(taux, 1)} = ${nf(c.th1, 2)} мин<br>`
      + `<b>Хоёр сумаар өрөмдөх хугацаа</b>: T = N·(l/v + t<sub>т</sub>)/2 = <b>${nf(c.Tm, 0)} мин</b> (${nf(c.Tm / 60, 2)} ц)<br>`
      + (rodOk ? `Цооногийн гүн ${nf(l, 1)} м — штанга (${nf(S.rod, 1)} м)-д багтана.`
        : `<b style="color:#dc2626">Цооногийн гүн ${nf(l, 1)} м — штанга (${nf(S.rod, 1)} м)-гаас 0.3 м-ээр бага байх ёстой: урт штанга, тэжээгч хэрэгтэй.</b>`)
      + " Томъёо, коэффициент — сургалтын ойролцоо утга.";
  }
  A = KA.create(V, X, {
    scopes: SCOPES, seed: 23, title: TITLE, level: "Засвар үйлчилгээ — сургалтын загвар", defectRate: 0.25, minDefects: 2,
    intro: "«Ажлын байр»-аа сонгож, «Задралын зэрэг»-ээр машиныг задлан эд анги дээр дарж нэр, үүргийг уншаарай. " +
      "«Задлах дасгал» — аюулгүй ажилбар, зөв дараалал ба хэмжилт; «Угсрах дасгал» — буцааж угсрах. Бүх норм — сургалтын утга.",
    onChange(ev) {
      if (ev.type === "scope") { setGround(); visKey = ""; }
      if (ev.type === "explode" && ev.t > 0.05) X.step(0);
      if (ev.type === "done") X.step(ev.mode === "strip" ? 2 : 3);
      if (ev.type === "mode" || ev.type === "scope" || ev.type === "sync" || ev.type === "explode") syncVis();
    },
  });
  setGround(); syncVis();
  return {
    title: TITLE,
    goal: "Хоёр сумтай Jumbo өрмийн машины бүтцийг тээвэрлэгч ба тулгуур, дизель ба дамжуулга, гидравлик станц (ус, агаар), цахилгаан систем, сум ба өрмийн тоноглолын 5 ажлын байраар судалж; " +
      "аюулгүй ажилбар (нугасны түгжээ, LOTO, даралт бууруулах, сумыг тулгуурлах)-тай зөв дарааллаар задалж угсран, хэмжилтийг нормтой харьцуулах; мөргөцгийн цооногийн тор, " +
      "нэг тэсэлгээний ахиц, хоёр сумаар өрөмдөх хугацааг тооцох.",
    kit: ["Хоёр сумтай Jumbo өрмийн машины сургалтын 3D загвар", "Кран, дүүжлүүр, гидравлик домкрат, даацтай тулгуур, нугасны түгжээ, модон тулгуур", "LOTO цоож, хаяг, хүчдэл заагч",
      "Хэмжих хэрэгсэл: штангенциркуль, индикатор, щуп, шугам, хошууны шаблон, сүвний шаблон", "Манометр, азот цэнэглэх багаж, мегомметр, микроомметр, чичиргээ хэмжигч, дулааны камер, оношлогооны компьютер"],
    theory: `<h4>Jumbo өрмийн машин</h4><p>Малталтын мөргөцөгт тэсэлгээний цооног өрөмдөх өөрөө явагч машин. Хугалагдах рамтай <b>тээвэрлэгч</b> дизелиэр шилжиж, өрөмдөх байрандаа 4 <b>тулгуур домкрат</b>-аар
газарт тулна. Өрөмдлөгийг <b>${S.U} В</b>-ын уян <b>кабель</b>-аар тэжээгдэх <b>цахилгаан мотор</b>-ууд (2 × ≈${S.Pe} кВт) ба <b>гидравлик насос</b>-оор гүйцэтгэнэ — дизель унтарсан, утаагүй.
Кабелийг машин урагшлахад тавьж, ухрахад гидромотортой <b>ороомог</b> ороодог.</p>
<h4>Сум ба өрмийн тоноглол</h4><p>Сум бүр: телескоп <b>сум</b> (өргөх, хажуу тийш эргүүлэх цилиндр) → <b>эргүүлэх механизм</b> (тэжээгчийг 360° эргүүлнэ) → хөнгөн цагаан <b>тэжээгч</b> (≈${S.feed} м) →
гулсуур дээрх <b>гидравлик перфоратор</b> → <b>штанга</b> (≈${S.rod} м, зургаан талт, төв нүхтэй) → <b>хошуу</b> (⌀≈${S.bit} мм, карбид товчтой). Перфораторын поршень шанкийг минутад олон мянга удаа
цохиж, <b>цохилтын долгион</b> штангаар хошуунд хүрнэ; тусдаа мотор хошууг эргүүлж (<b>эргэлт</b>), тэжээгч түлхэж (<b>тэжээлт</b>), штангийн төв нүхээр ус шахаж нунтгийг гаргана (<b>угаалга</b>).
Урд талын <b>чиглүүлэгч</b> цооног эхлүүлэхэд штангийг тэнхлэгт нь барина.</p>
<h4>Тооцоо</h4><p>Мөргөцгийн талбай: <b>S = B·(H − f) + сегмент</b>, нуман дээврийн өндөр f = B/4. Цооногийн тоо (Покровскийн ойролцоо томъёо): <b>N = 3.3·∛(f<sub>П</sub>·S²)</b>, f<sub>П</sub> —
чулуулгийн бат бэхийн коэффициент. Нэг тэсэлгээний ахиц <b>l·η</b> (η — цооногийн ашиглалтын коэффициент), бутласан эзэлхүүн <b>S·l·η</b>. Өрөмдөх хугацаа хоёр сумаар
<b>T = N·(l/v + t<sub>т</sub>)/2</b> (v — өрөмдөх хурд, t<sub>т</sub> — нэг цооногийн туслах хугацаа: байрлуулах, эхлүүлэх, буцаах). Мөргөцөг дээр: <b style="color:#e23b2e">цөм</b> (cut) — тэсэлгээний
эхний хөндий, <b style="color:#b38600">бутлах</b>, <b>тойргийн ба ёроолын</b> цооног (цайвар), <b style="color:#3b82f6">хоосон</b> цөмийн цооног. Тойргийн цооног хана ба нуман дээврийн
дагуу ≈0.65 м алхамтай; цэнэглэх цооногийн нийт тоо N (хоосон цооног N-д орохгүй).
<i>Хэмжээ, норм — сургалтын утга; үйлдвэрлэгчийн албан ёсны өгөгдөл, засварын гарын авлага биш.</i></p>
<h4>Засвар үйлчилгээний хэмжилт</h4><p>Хошууны диаметр ба товчны хавтгайрал, штангийн муруйлт, перфораторын аккумуляторын азотын даралт, тэжээгчийн шулуун байдал, тулгуурын суулт, моторын тусгаарлагч
ба чичиргээ, кабелийн тусгаарлагч, яаралтай зогсоох товчийг нормтой харьцуулж: <b>Тэнцсэн</b> / <b>Засварлах</b> / <b>Солих</b>.</p>`,
    safety: "Өрөмдөхөөс өмнө мөргөцөг ба дээврийг шалгаж, сул чулууг буулгана (бэхэлгээгүй дээврийн доор зогсохгүй). Машиныг 4 тулгуураар тэгш тулгана. Сумны ажлын бүсэд хүн оруулахгүй. " +
      `Засварын өмнө моторуудыг зогсоож, ${S.U} В-ын тэжээлийг самбар дээр таслан LOTO хийж, хүчдэлгүйг шалгана. Гидравлик ба перфораторын аккумулятор, усны даралтыг бууруулна. ` +
      "Кабелийг гэмтээхгүй, дугуйн доор оруулахгүй. Сумыг тулгуур дээр буулгасны дараа л хуруу, бэхэлгээг сулруулна. Чихэвч, нүдний шил, тоосны хамгаалалт заавал.",
    steps: ["«Ажлын байр»-аа сонгож (Тээвэрлэгч · Дизель · Гидравлик станц · Цахилгаан · Сум ба өрмийн тоноглол), «Задралын зэрэг»-ээр задлан эд анги бүр дээр дарж нэр, үүргийг уншина",
      "«Хаалт, шүүгээг тунгалаг», «Системийг өнгөөр ялгах», «Цахилгаан, тос, усны урсгал»-ыг асааж системийн замыг харна",
      "«Задлах дасгал»: аюулгүй ажилбараас эхэлж зөв дарааллаар салгаж, хэмжилтийг нормтой харьцуулан Тэнцсэн / Засварлах / Солих гэж шийднэ",
      "«Угсрах дасгал»: эсрэг дарааллаар угсарч, угсралтын дараах туршилтыг (даралт, товч, байрлал) шийднэ",
      "Малталтын хэмжээ, чулуулгийн бат бэх, цооногийн гүн, өрөмдөх хурдыг өөрчилж «Цооногийн тор, хугацааг тооцох»-ыг дарна"],
    params: [...A.params(),
      { k: "xr", n: "Хаалт, шүүгээг тунгалаг", bool: true, v: false },
      { k: "sys", n: "Системийг өнгөөр ялгах (гидравлик, цахилгаан, ус, түлш)", bool: true, v: false },
      { k: "flow", n: "Цахилгаан, тос, усны урсгал", bool: true, v: false },
      { k: "face", n: "Мөргөцөг ба цооногийн торыг харуулах", bool: true, v: true },
      { k: "Wd", n: "Малталтын өргөн B", u: "м", min: 3.5, max: 7.0, step: 0.1, v: 5.0 },
      { k: "Hd", n: "Малталтын өндөр H", u: "м", min: 3.5, max: 6.5, step: 0.1, v: 5.0 },
      { k: "fp", n: "Чулуулгийн бат бэх f_П", u: "", min: 4, max: 18, step: 1, v: 10 },
      { k: "l", n: "Цооногийн гүн l", u: "м", min: 2.0, max: 4.8, step: 0.1, v: 4.3 },
      { k: "eta", n: "Цооногийн ашиглалтын коэффициент η", u: "", min: 0.8, max: 0.95, step: 0.01, v: 0.9 },
      { k: "vp", n: "Өрөмдөх хурд v", u: "м/мин", min: 1.0, max: 3.5, step: 0.1, v: 2.0 },
      { k: "taux", n: "Нэг цооногийн туслах хугацаа t_т", u: "мин", min: 0.3, max: 2.0, step: 0.1, v: 0.8 },
      { k: "rho", n: "Чулуулгийн нягт ρ", u: "т/м³", min: 2.4, max: 3.2, step: 0.05, v: 2.7 }],
    actions: [...A.actions(), { k: "calc", n: "Цооногийн тор, хугацааг тооцох", icon: "check" }],
    chart: A.chart, cols: A.cols,
    reset() { A.reset(); X.result(null); visKey = ""; syncVis(); },
    onParam(k, v0) {
      if (A.onParam(k, v0)) { syncVis(); return; }
      if (k === "xr") { xr = !!v0; visKey = ""; syncVis(); if (xr) X.step(1); }
      else if (k === "sys") { sys = !!v0; applySys(); if (sys) X.step(1); }
      else if (k === "flow") { flow = !!v0; visKey = ""; syncVis(); if (flow) X.step(1); }
      else if (k === "face") { face = !!v0; visKey = ""; syncVis(); if (face) flyFace(); }
      else if (PR[k]) { const x = +v0; if (Number.isFinite(x)) calc[k] = clamp(x, PR[k][0], PR[k][1]); updFace(); }
    },
    onAction(k, d) {
      if (A.onAction(k, d)) {
        const Sc = SCOPES.find((x) => x.k === A.scope);
        if (Sc && (k === "a_explode" || k === "a_assemble")) try { V.fly(k === "a_explode" ? "ex" : Sc.views[0].k, 1.4); } catch {}
        syncVis(); return;
      }
      if (k === "calc") { X.result(calcHtml()); X.step(4); if (face && A.mode === "view" && A.ex < 0.02) flyFace(); }
    },
    tick(dt) { A.tick(dt); syncVis(); if (flowG.visible) flowTick(clamp(+dt || 0, 0, 0.1)); },
    read() {
      const c = calcV();
      return [...A.read(), ["Мөргөцгийн талбай S", nf(c.S, 1), "м²"], ["Цооногийн тоо N", String(c.N), "ш"], ["Нэг тэсэлгээний ахиц l·η", nf(c.adv, 2), "м"],
        ["Бутласан эзэлхүүн", nf(c.Vr, 0), "м³"], ["Нийт өрөмдлөг N·l", nf(c.Lt, 0), "м"], ["Өрөмдөх хугацаа (2 сум)", nf(c.Tm, 0), "мин"]];
    },
    busy: () => A.busy(),
    snap: () => ({ ...A.snap(), c: { ...calc, xr: xr ? 1 : 0, sys: sys ? 1 : 0, fl: flow ? 1 : 0, fc: face ? 1 : 0 } }),
    load(s) {
      A.load(s);
      const c = s && typeof s.c === "object" && s.c ? s.c : null;
      if (c) {
        for (const k of Object.keys(PR)) { const x = +c[k]; if (Number.isFinite(x)) calc[k] = clamp(x, PR[k][0], PR[k][1]); }
        xr = c.xr === 1; flow = c.fl === 1; face = c.fc !== 0; const sy = c.sys === 1; if (sy !== sys) { sys = sy; applySys(); }
        updFace();
      }
      visKey = ""; syncVis();
    },
    dispose() {
      try { A.dispose(); } catch (err) { console.error(err); }
      for (const l of labels) try { l.remove(); } catch {}
      const seen = new Set(), dsp = (m) => { if (m.geometry && !seen.has(m.geometry)) { seen.add(m.geometry); m.geometry.dispose(); }
        for (const x of [].concat(m.material || [])) if (x && x.userData && x.userData.own && !seen.has(x)) { seen.add(x); x.dispose(); } };
      V.root.traverse(dsp);
      const wp = C._proto(); if (wp) wp.traverse(dsp);
      for (const x of Object.values(MT).concat([rockM, ...HM, FME, FMH, FMW])) if (x && x.userData && x.userData.own && !seen.has(x)) { seen.add(x); x.dispose(); }
      for (const L of GC.values()) for (const [geo] of L) if (!seen.has(geo)) { seen.add(geo); geo.dispose(); }
      GC.clear(); for (const g of [dotG, holeG]) if (!seen.has(g)) g.dispose();
      V.dispose();
    },
  };
}

L.sim("ujm", (X, mode) => lab(X, SPEC[mode] ? mode : "jumbo"));
})();
