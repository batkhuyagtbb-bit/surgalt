/* surgalt.mn — Лаборатори «Цахилгаан олсон экскаватор»: Bucyrus 495HR / Cat 7495HR ангиллын олсон экскаваторыг бүх үе шатаар задлах ·
   хэмжих · угсрах, бүтээмж ба өргөх олсны тооцоо (msh.hr495). 3D — SGPro (lab-pro.js); задлах/угсрах — SGProAsm (lab-pro-asm.js).
   Ажлын байр: A Гинжит явах анги · B Эргэх механизм, тулгуур бөгж · C Ажлын тоноглол (A-хүрээ, сум, бариул, шанага, олс) ·
   D Өргөх механизм, машины байр, бүхээг · E Цахилгаан систем (кабель → коллектор → трансформатор → хувиргагч → моторууд).
   Координат (1 = 1 м): x — машины дагуу (+x урагш, шанагын зүг), y — дээш (газар y = 0), z — хөндлөн (+z баруун тал).
   Бүх хэмжээ, норм — сургалтын утга (үйлдвэрлэгчийн албан ёсны өгөгдөл биш). Санамсаргүй тоо ашиглахгүй. */
(() => {
"use strict";
const L = window.SGLab;
if (!L || !L.sim) return;

const TAU = Math.PI * 2, D2R = Math.PI / 180;
const nf = (v, d) => (Number.isFinite(v) ? v.toFixed(d) : "—");
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp3 = (a, c, t) => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t, a[2] + (c[2] - a[2]) * t];

/* ======================= загвар (сургалтын утга) ======================= */
const SPEC = {
  hr495: { n: "Bucyrus 495HR / Cat 7495HR", V: 47, pay: 100, mass: 1380, boom: 20.4, kv: "6–7", rope: 89, teeth: 8 },
};

/* ======================= хэмжээ (сургалтын) ======================= */
// гинжит явах анги
const CZ = 5.0, SW = 2.4, PO = 0.22;
const TUM = { x: -4.9, y: 1.62, r: 1.0 }, IDL = { x: 4.9, y: 1.62, r: 1.0 };
const LRY = 0.87, LRR = 0.42, LRX = [-3.6, -2.4, -1.2, 0, 1.2, 2.4, 3.6];
// эргэх тулгуур, тавцан
const CBY = 3.45, RCR = 3.8, SWR = 4.7, RFY = CBY + 0.65, DECK = RFY + 1.2;
const SWA = [90, 210, 315].map((a) => a * D2R), HOOKA = [45, 135, 225, 315].map((a) => a * D2R);
// машины байр
const HX0 = -7.6, HX1 = 2.8, HZ = 5.2, HY = DECK + 5.0;
// ажлын тоноглол
const BF = [4.6, DECK + 0.6], BANG = 45 * D2R, BLEN = 20.4, BD = [Math.cos(BANG), Math.sin(BANG)], BN = [-BD[1], BD[0]];
const bp = (t, o = 0) => [BF[0] + BD[0] * BLEN * t + BN[0] * o, BF[1] + BD[1] * BLEN * t + BN[1] * o];
const bh = (t) => 1.95 - 0.6 * Math.min(1, t / 0.94), bw = (t) => 1.9 - 0.5 * Math.min(1, t / 0.94);
const BT = bp(1), SHR = 1.6, RSR = SHR - 0.03, SHZ = 0.45, SHP = bp(0.47);
const HANG = -52 * D2R, HD = [Math.cos(HANG), Math.sin(HANG)], HN = [-HD[1], HD[0]], HOF = 0.95, HTZ = 1.2;
const ha = (t, o = 0) => [SHP[0] + HN[0] * (HOF + o) + HD[0] * t, SHP[1] + HN[1] * (HOF + o) + HD[1] * t];
const HE = ha(9.6), HRR = ha(-3.2);
const APEX = [0.85, DECK + 10.5];
const DRUM = { x: 0.9, y: DECK + 2.0, r: 0.95, z0: -1.55, z1: 1.35 };
const DIP = { x0: HE[0] + 0.05, y0: 0.6, z: 2.1 }; DIP.x1 = DIP.x0 + 3.4; DIP.y1 = DIP.y0 + 4.4;
const EQ = [BT[0] + RSR, DIP.y1 + 3.1];
const MC = bp(0.33, 1.42); // түрэх мотор
const XY = (p, z) => [p[0], p[1], z];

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
    const r = m.roughness, mt = m.metalness, cls = m.bumpMap || m.userData.cast ? "cast" : m.isMeshPhysicalMaterial || (mt > 0.25 && mt <= 0.6) ? "paint"
      : mt > 0.6 ? (r < 0.12 ? "chrome" : "metal") : r < 0.7 ? "plastic" : "rubber";
    const key = cls + "|" + m.side;
    let c = VC.get(key);
    if (!c) {
      // том машин дэлгэцийг дүүргэдэг тул clearcoat (Physical) ба bump-гүй стандарт материал — програм хангамжийн рендерт ч хурдан
      c = new T.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, side: m.side, envMapIntensity: m.envMapIntensity ?? 1 }); c.userData = { own: true, vc: true };
      const P = { cast: [0.6, 0.7], chrome: [0.08, 1], metal: [0.38, 1], paint: [0.5, 0.3], plastic: [0.6, 0], rubber: [0.88, 0] }[cls]; c.roughness = P[0]; c.metalness = P[1];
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
  // тахир шугам (булангууд бага радиусаар бөөрөнхийлөгдөнө)
  function rpts(P, rr = 0.2) {
    if (P.length < 3) return P;
    const o = [P[0]];
    for (let i = 1; i < P.length - 1; i++) {
      const a = P[i - 1], b = P[i], c = P[i + 1], la = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1, lc = Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]) || 1;
      const ra = Math.min(rr, la * 0.4) / la, rc = Math.min(rr, lc * 0.4) / lc;
      o.push(lerp3(b, a, ra), lerp3(b, lerp3(a, c, 0.5), 0.12), lerp3(b, c, rc));
    }
    o.push(P[P.length - 1]); return o;
  }
  const pipe = (P, r, rad = 8, rr = 0.2) => { const Q = rpts(P, rr); let l = 0; for (let i = 1; i < Q.length; i++) l += Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1], Q[i][2] - Q[i - 1][2]);
    return tube(Q, r, Math.max(12, Math.min(220, Math.round(l * 5 + Q.length * 3))), rad); };
  function shape(pts, holes = []) { const s = new T.Shape(pts.map((p) => new T.Vector2(p[0], p[1]))); for (const h of holes) s.holes.push(new T.Path(h.map((p) => new T.Vector2(p[0], p[1])))); return s; }
  const circ = (cx, cy, r, n = 32) => { const o = []; for (let i = 0; i < n; i++) { const a = (TAU * i) / n; o.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return o; };
  const ext = (sh, depth, bev = 0.003, cs = 12) => new T.ExtrudeGeometry(sh, { depth, bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelSegments: 1, curveSegments: q(cs) }).translate(0, 0, -depth / 2);
  const XZ = new T.Matrix4().makeRotationX(Math.PI / 2);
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
  function loft(bot, top, y0, y1) {
    const n = bot.length, P = bot.map((p) => [p[0], y0, p[1]]).concat(top.map((p) => [p[0], y1, p[1]]));
    const F = [[...Array(n).keys()], [...Array(n).keys()].map((i) => n + i)];
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; F.push([i, j, n + j, n + i]); }
    return poly(P, F);
  }
  function slab(a, b, t, z0, z1) {
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = (-dy / l) * t, ny = (dx / l) * t;
    const Q = [[a[0], a[1]], [b[0], b[1]], [b[0] + nx, b[1] + ny], [a[0] + nx, a[1] + ny]];
    return hexa(Q.map((p) => [p[0], p[1], z0]).concat(Q.map((p) => [p[0], p[1], z1])));
  }
  const _up = new T.Vector3(0, 1, 0), _ex = new T.Vector3(1, 0, 0);
  function rodG(a, b, r0, r1 = r0, seg = 12) {
    const A = new T.Vector3(a[0], a[1], a[2]), d = new T.Vector3(b[0], b[1], b[2]).sub(A), l = d.length() || 1e-3;
    return cyl(r1, r0, l, seg).translate(0, l / 2, 0).applyQuaternion(new T.Quaternion().setFromUnitVectors(_up, d.normalize())).translate(A.x, A.y, A.z);
  }
  // хайрцаг огтлолтой дам a→b (w — хөндлөн, h — өндөр)
  function bar(a, b, w, h) {
    const A = new T.Vector3(a[0], a[1], a[2]), d = new T.Vector3(b[0], b[1], b[2]).sub(A), l = d.length() || 1e-3;
    return box(l, h, w).translate(l / 2, 0, 0).applyQuaternion(new T.Quaternion().setFromUnitVectors(_ex, d.normalize())).translate(A.x, A.y, A.z);
  }
  // xy хавтгайд нарийсдаг хайрцаг a→b: w — z өргөн, h — хөндлөн өндөр
  function taper(a, b, w0, h0, w1, h1, zc = 0) {
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, P = [];
    for (const [p, w, h] of [[a, w0, h0], [b, w1, h1]]) for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) P.push([p[0] + (nx * h * s) / 2, p[1] + (ny * h * s) / 2, zc + (t * w) / 2]);
    return hexa(P);
  }
  const ringY = (r0, r1, y0, y1, seg = 64) => lathe([[r0, y0], [r1, y0], [r1, y1], [r0, y1], [r0, y0]], seg);
  function gearPts(n, r0, r1) {
    const P = [], st = TAU / n;
    for (let i = 0; i < n; i++) { const a = i * st; for (const [f, r] of [[-0.5, r0 + (r0 - r1) * 0.03], [-0.27, r0], [-0.13, r1], [0.13, r1], [0.27, r0]]) P.push([r * Math.cos(a + f * st), r * Math.sin(a + f * st)]); }
    return P;
  }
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
  return { T, hi, q, mat, Bag, prep, merge, box, rbox, cyl, cylX, cylZ, lathe, torus, tube, pipe, shape, circ, ext, XZ, poly, hexa, loft, slab, rodG, bar, taper, ringY, gearPts, grp };
}

/* ======================= материал ======================= */
function mats(V) {
  const M = V.M, T = V.THREE;
  const keep = (m) => { m.userData.own = true; m.userData.keep = true; return m; };
  const own = (m, u) => { m.userData.own = true; Object.assign(m.userData, u); return m; };
  const std = (c, r, mt, o = {}) => keep(new T.MeshStandardMaterial(Object.assign({ color: c, roughness: r, metalness: mt }, o)));
  const P = (h, r = 0.5, m = 0.3) => M.paint(h, { rough: r, metal: m, clear: 0.05 });
  return {
    yel: P("#e2a31c"), yelD: P("#c2850f"), dark: P("#3b4046", 0.6, 0.35), white: P("#e4e7ea", 0.5, 0.2), red: P("#b3261e"), grey: P("#8d949b", 0.55, 0.3),
    stand: P("#3f5f7a", 0.55, 0.3), insul: M.plastic("#d9d0b8", 0.45),
    house: std(0xe2a31c, 0.52, 0.3), cabin: std(0xe4e7ea, 0.45, 0.2),
    steel: M.steel(), iron: M.metal("#55595d", 0.55), bright: M.metal("#c4cace", 0.22), wear: M.metal("#7a756c", 0.48),
    cast: own(new T.MeshStandardMaterial({ color: "#4a4d51", roughness: 0.6, metalness: 0.7 }), { cast: true }),
    rope: M.metal("#6a6e72", 0.4), copper: M.metal("#b8733a", 0.3), rubber: M.rubber(), black: M.plastic("#17191c", 0.62), wood: M.plastic("#8b6b45", 0.85),
    glass: std(0xbfe0f2, 0.05, 0, { transparent: true, opacity: 0.3, depthWrite: false, side: T.DoubleSide }), lamp: M.plastic("#f4f6f8", 0.2), lampG: M.plastic("#22c55e", 0.3),
    // системийн материал («Системийг өнгөөр ялгах» үед өнгө нь солигдоно)
    motor: std(0x5f6b76, 0.5, 0.35), ele: std(0x202326, 0.72, 0.1), eleBox: std(0xa7adb3, 0.5, 0.3), hyd: std(0x2a2d30, 0.6, 0.2), air: std(0x7d868d, 0.4, 0.8),
    flow: std(0x111111, 0.4, 0, { emissive: 0xffb020, emissiveIntensity: 2.4 }),
  };
}
const SYSC = { motor: "#facc15", ele: "#fde047", eleBox: "#eab308", hyd: "#f97316", air: "#22d3ee" };

/* ======================= гинж (хажуугаас харсан муруй) ======================= */
// тойргууд цагийн зүүний эсрэг: доод мөчир хойноос урагш, чиглүүлэх дугуй, дээд мөчир, хөтлөх од
function beltPath(C) {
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
function beltAt(P, s) {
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
const BELT = () => { const C = LRX.map((x) => ({ x, y: LRY, r: LRR + PO })); C.push({ x: IDL.x, y: IDL.y, r: IDL.r + PO }, { x: TUM.x, y: TUM.y, r: TUM.r + PO }); return C; };
// гинжний хавтан: орон нутгийн x — гинжний дагуу, +y — дотогш (дугуй тал), z — хөндлөн
function shoeKit(K) {
  const T = K.T, P = beltPath(BELT()), N = Math.max(12, Math.round(P.len / 0.62)), st = P.len / N;
  const g = [K.rbox(st * 0.93, 0.18, SW, 0.035).translate(0, -0.08, 0), K.box(st * 0.82, 0.16, 0.36).translate(0, PO - 0.08, 0.48), K.box(st * 0.82, 0.16, 0.36).translate(0, PO - 0.08, -0.48),
    K.box(st * 0.3, 0.2, 0.38).translate(-st * 0.06, PO - 0.1, 0), K.cylZ(0.085, SW * 0.84, 10).translate(st * 0.47, 0.02, 0)];
  for (const x of [-0.25, 0.25]) g.push(K.box(st * 0.15, 0.06, SW * 0.9).translate(st * x, -0.2, 0));
  const geo = K.merge(g.map(K.prep));
  const ax = new T.Vector3(0, 0, 1), one = new T.Vector3(1, 1, 1), qq = new T.Quaternion();
  const mats = (z) => { const o = []; for (let i = 0; i < N; i++) { const [x, y, th] = beltAt(P, i * st); qq.setFromAxisAngle(ax, th); o.push(new T.Matrix4().compose(new T.Vector3(x, y, z), qq, one)); } return o; };
  return { geo, mats, N };
}

/* ======================= туслах эд анги ======================= */
// цахилгаан мотор: p — төв, ax — тэнхлэг, sd — гол гарах тал (±1)
function motorInto(K, MT, b, p, ax, r, len, sd = 1, m = MT.motor) {
  const R = ax === "x" ? (g) => g.rotateZ(-Math.PI / 2) : ax === "z" ? (g) => g.rotateX(Math.PI / 2) : (g) => g;
  const put = (g, u) => R(g.translate(0, u, 0)).translate(p[0], p[1], p[2]);
  b.add(m, put(K.cyl(r, r, len * 0.74, 32), 0));
  const nr = K.hi ? Math.max(3, Math.round(len * 5)) : 3;
  for (let i = 0; i < nr; i++) b.add(m, put(K.cyl(r * 1.07, r * 1.07, len * 0.025, 28), -len * 0.33 + (i * len * 0.66) / (nr - 1)));
  for (const s of [-1, 1]) b.add(MT.dark, put(K.cyl(r * 0.88, r, len * 0.1, 28), s * len * 0.41));
  b.add(MT.steel, put(K.cyl(r * 0.2, r * 0.2, len * 0.14, 16), sd * len * 0.53));
  b.add(MT.dark, put(K.cyl(r * 0.94, r * 0.94, len * 0.08, 28), -sd * len * 0.5));
  const tb = ax === "x" ? K.rbox(len * 0.26, r * 0.5, r * 0.6, 0.02).translate(0, r * 1.15, 0) : ax === "z" ? K.rbox(r * 0.6, r * 0.5, len * 0.26, 0.02).translate(0, r * 1.15, 0)
    : K.rbox(r * 0.5, len * 0.24, r * 0.6, 0.02).translate(r * 1.15, len * 0.12, 0);
  b.add(m, tb.translate(p[0], p[1], p[2]));
}
// цахилгаан шүүгээ: (cx, y0, cz) — суурийн төв, sx × h × sz, face — хаалганы тал ("+x" | "-x" | "+z" | "-z")
function cabinetInto(K, MT, b, cx, y0, cz, sx, h, sz, face, m = MT.eleBox) {
  b.add(m, K.rbox(sx, h, sz, 0.025).translate(cx, y0 + h / 2, cz));
  b.add(MT.dark, K.box(sx + 0.03, 0.08, sz + 0.03).translate(cx, y0 + 0.04, cz));
  const fx = face[1] === "x", sg = face[0] === "-" ? -1 : 1, W = fx ? sz : sx;
  const P = (u, v, o = 0.008) => (fx ? [cx + sg * (sx / 2 + o), y0 + v, cz + u] : [cx + u, y0 + v, cz + sg * (sz / 2 + o)]);
  const fb = (hu, hv, t) => (fx ? K.box(t, hv, hu) : K.box(hu, hv, t));
  const nd = Math.max(1, Math.round(W / 0.75)), dw = W / nd;
  for (let i = 0; i < nd; i++) {
    const u = -W / 2 + dw * (i + 0.5);
    if (i) b.add(MT.dark, fb(0.014, h * 0.9, 0.014).translate(...P(u - dw / 2, h * 0.5)));
    b.add(MT.steel, fb(0.035, 0.2, 0.04).translate(...P(u + dw * 0.36, h * 0.52, 0.02)));
    b.add(MT.dark, fb(dw * 0.55, 0.3, 0.012).translate(...P(u, h * 0.18)));
    if (K.hi) for (let j = 0; j < 4; j++) b.add(MT.black, fb(dw * 0.5, 0.025, 0.02).translate(...P(u, h * 0.1 + j * 0.065, 0.014)));
  }
  b.add(MT.lampG, fb(0.05, 0.05, 0.02).translate(...P(-W / 2 + 0.14, h * 0.86, 0.012)));
  b.add(MT.red, fb(0.05, 0.05, 0.02).translate(...P(-W / 2 + 0.24, h * 0.86, 0.012)));
}
// хашлага: P — тулгуурын цэгүүд (доод), h — өндөр
function railInto(K, MT, b, P, h = 1.1, m = MT.yel, r = 0.03) {
  for (const f of [1, 0.5]) b.add(m, K.pipe(P.map((p) => [p[0], p[1] + h * f, p[2]]), r, 6, 0.05));
  for (const p of P) b.add(m, K.cyl(r, r, h, 6).translate(p[0], p[1] + h / 2, p[2]));
}
// шат: a — дээд, c — доод (налуу), w — өргөн (z)
function stairInto(K, MT, b, a, c, w, m = MT.yel) {
  const n = Math.max(3, Math.round((a[1] - c[1]) / 0.24));
  for (const s of [-1, 1]) b.add(m, K.bar([a[0], a[1], a[2] + (s * w) / 2], [c[0], c[1], c[2] + (s * w) / 2], 0.05, 0.2));
  for (let i = 1; i < n; i++) { const p = lerp3(a, c, i / n); b.add(MT.dark, K.box(0.26, 0.04, w - 0.06).translate(p[0], p[1], p[2])); }
  for (const s of [-1, 1]) { const o = [0, 1.0, (s * w) / 2]; b.add(m, K.rodG([a[0] + o[0], a[1] + o[1], a[2] + o[2]], [c[0] + o[0], c[1] + o[1], c[2] + o[2]], 0.025));
    for (const t of [0.05, 0.5, 0.95]) { const p = lerp3(a, c, t); b.add(m, K.cyl(0.022, 0.022, 1.0, 6).translate(p[0], p[1] + 0.5, p[2] + (s * w) / 2)); } }
}
// гэрэлтүүлэгч: p — байрлал, yaw — хэвтээ эргэлт, pitch — доош налалт
function lampInto(K, MT, b, p, yaw = 0, pitch = 0.3, s = 1) {
  const m = K.mat(p, [0, yaw, -pitch]);
  b.add(MT.dark, K.rbox(0.26 * s, 0.22 * s, 0.34 * s, 0.03).translate(0, 0, 0), m);
  b.add(MT.lamp, K.box(0.02, 0.17 * s, 0.28 * s).translate(0.135 * s, 0, 0), m);
  b.add(MT.dark, K.box(0.06, 0.06, 0.06).translate(-0.16 * s, -0.1 * s, 0), m);
}

/* ======================= явах анги ======================= */
function cbInto(K, MT, b) {
  const oct = (r) => [...Array(8).keys()].map((i) => { const a = ((i + 0.5) * TAU) / 8; return [r * Math.cos(a), r * Math.sin(a)]; });
  b.add(MT.dark, K.loft(oct(3.35), oct(3.05), 1.25, CBY - 0.1));
  b.add(MT.dark, K.cyl(3.98, 3.98, 0.1, 48).translate(0, CBY - 0.05, 0));
  for (const s of [-1, 1]) {
    b.add(MT.dark, K.rbox(4.6, 1.1, 1.6, 0.06).translate(0, 2.0, s * 3.55));
    for (const x of [-1.6, 0, 1.6]) b.add(MT.dark, K.box(0.12, 0.9, 1.5).translate(x, 2.0, s * 3.55));
    if (K.hi) for (let i = 0; i < 10; i++) b.add(MT.steel, K.cylZ(0.04, 0.05, 6).translate(-2.0 + i * 0.44, 2.42, s * 4.33));
  }
  b.add(MT.dark, K.rbox(0.9, 0.5, 1.2, 0.04).translate(-3.55, 1.85, 0));
  b.add(MT.iron, K.cyl(0.42, 0.42, 1.2, 20).translate(0, 1.9, 0));
}
function cfInto(K, MT, b, s) {
  const z = s * CZ;
  b.add(MT.dark, K.ext(K.shape([[-4.3, 2.58], [4.3, 2.58], [3.85, 1.3], [-3.85, 1.3]]), 1.4, 0.03).translate(0, 0, z));
  for (const zz of [-0.48, 0.48]) b.add(MT.steel, K.box(8.5, 0.04, 0.3).translate(0, 2.6, z + zz));
  for (let i = 0; i < 9; i++) { const x = -3.6 + i * 0.9; for (const ss of [-1, 1]) b.add(MT.dark, K.box(0.08, 1.1, 0.05).translate(x, 1.95, z + ss * 0.72)); }
  for (const [x, w] of [[IDL.x, IDL], [TUM.x, TUM]]) for (const ss of [-1, 1]) {
    b.add(MT.dark, K.rbox(1.5, 1.0, 0.14, 0.03).translate(x - Math.sign(x) * 0.45, w.y + 0.1, z + ss * 0.8));
    b.add(MT.iron, K.rbox(0.62, 0.62, 0.2, 0.03).translate(x, w.y, z + ss * 0.82));
  }
  for (let i = 0; i < 3; i++) b.add(MT.steel, K.box(0.04, 0.5, 0.5).translate(IDL.x - 0.42 - i * 0.05, IDL.y, z + s * 0.82));
}
function tumInto(K, MT, b, s) {
  const { x, y, r } = TUM, z = s * CZ;
  b.add(MT.cast, K.ext(K.shape(K.gearPts(7, r * 0.84, r), [K.circ(0, 0, 0.3, 20)]), 0.46, 0.02).translate(x, y, z));
  for (const ss of [-1, 1]) b.add(MT.cast, K.lathe([[0.3, -0.13], [0.9, -0.13], [0.9, 0.13], [0.3, 0.13], [0.3, -0.13]], 40).rotateX(Math.PI / 2).translate(x, y, z + ss * 0.43));
  b.add(MT.iron, K.cylZ(0.34, 1.36, 24).translate(x, y, z));
  b.add(MT.steel, K.cylZ(0.22, 0.6, 16).translate(x, y, z + s * 0.95));
}
function idlInto(K, MT, b, s) {
  const { x, y, r } = IDL, z = s * CZ;
  b.add(MT.cast, K.lathe([[0.32, -0.62], [r, -0.62], [r, -0.3], [r * 0.88, -0.24], [r * 0.88, 0.24], [r, 0.3], [r, 0.62], [0.32, 0.62]], 44).rotateX(Math.PI / 2).translate(x, y, z));
  b.add(MT.iron, K.cylZ(0.34, 1.32, 24).translate(x, y, z));
  if (K.hi) for (let i = 0; i < 6; i++) { const a = (i * TAU) / 6; for (const ss of [-1, 1]) b.add(MT.dark, K.cylZ(0.12, 0.05, 12).translate(x + 0.6 * Math.cos(a), y + 0.6 * Math.sin(a), z + ss * 0.62)); }
}
function rolInto(K, MT, b, x, s) {
  const z = s * CZ;
  b.add(MT.cast, K.lathe([[0.12, -0.66], [0.38, -0.66], [LRR, -0.62], [LRR, -0.3], [0.35, -0.26], [0.35, 0.26], [LRR, 0.3], [LRR, 0.62], [0.38, 0.66], [0.12, 0.66]], 32)
    .rotateX(Math.PI / 2).translate(x, LRY, z));
  for (const ss of [-1, 1]) { b.add(MT.dark, K.rbox(0.56, 0.62, 0.13, 0.03).translate(x, LRY + 0.18, z + ss * 0.74)); b.add(MT.steel, K.cylZ(0.1, 0.16, 12).translate(x, LRY, z + ss * 0.8)); }
}
const PGZ = (s) => s * (CZ + 1.52);
function pgInto(K, MT, b, s) {
  const z = PGZ(s);
  b.add(MT.yel, K.rbox(2.3, 2.3, 0.6, 0.1).translate(TUM.x, TUM.y + 0.45, z));
  b.add(MT.dark, K.cylZ(0.66, 0.7, 36).translate(TUM.x, TUM.y, z));
  b.add(MT.yel, K.rbox(0.6, 0.9, 0.5, 0.06).translate(TUM.x + 1.05, TUM.y + 1.2, z));
  if (K.hi) for (let i = 0; i < 12; i++) { const a = (i * TAU) / 12; b.add(MT.steel, K.cylZ(0.035, 0.74, 6).translate(TUM.x + 0.56 * Math.cos(a), TUM.y + 0.56 * Math.sin(a), z)); }
  b.add(MT.red, K.cylZ(0.05, 0.62, 8).translate(TUM.x - 0.8, TUM.y - 0.55, z));
  b.add(MT.dark, K.cyl(0.04, 0.04, 0.3, 8).translate(TUM.x - 0.6, TUM.y + 1.75, z));
}
const PMP = (s) => [TUM.x + 1.95, TUM.y + 1.2, PGZ(s)];
function pmInto(K, MT, b, s) { motorInto(K, MT, b, PMP(s), "x", 0.42, 1.7, -1); b.add(MT.dark, K.rbox(0.5, 0.36, 0.5, 0.03).translate(TUM.x + 1.3, TUM.y + 0.65, PGZ(s))); }
function pbInto(K, MT, b, s) {
  const p = PMP(s), x = p[0] + 1.02;
  b.add(MT.dark, K.cylX(0.36, 0.34, 28).translate(x, p[1], p[2]));
  b.add(MT.red, K.cylX(0.22, 0.1, 20).translate(x + 0.21, p[1], p[2]));
  b.add(MT.air, K.cyl(0.11, 0.11, 0.26, 14).translate(x, p[1] + 0.46, p[2]));
  b.add(MT.air, K.pipe([[x, p[1] + 0.58, p[2]], [x - 0.6, p[1] + 0.7, p[2] - s * 0.1], [x - 1.8, p[1] + 0.6, p[2] - s * 0.4]], 0.02, 6));
}

/* ======================= эргэх тулгуур ======================= */
function sgearInto(K, MT, b) {
  b.add(MT.iron, K.ext(K.shape(K.gearPts(K.hi ? 110 : 72, 4.16, 4.38), [K.circ(0, 0, 3.98, 72)]), 0.3, 0), K.mat([0, CBY - 0.15, 0]).multiply(K.XZ));
}
function lrailInto(K, MT, b) { b.add(MT.steel, K.lathe([[3.45, CBY], [4.05, CBY], [4.05, CBY + 0.15], [3.58, CBY + 0.15], [3.58, CBY + 0.08], [3.45, CBY + 0.08], [3.45, CBY]], 72)); }
function rcircInto(K, MT, b) {
  const n = K.hi ? 44 : 28, y = CBY + 0.325;
  for (let i = 0; i < n; i++) { const a = (i * TAU) / n, c = Math.cos(a), s = Math.sin(a); b.add(MT.steel, K.rodG([3.58 * c, y, 3.58 * s], [4.02 * c, y, 4.02 * s], 0.165, 0.175, 14)); }
  for (const r of [3.52, 4.08]) b.add(MT.dark, K.torus(r, 0.035, 6, 72).rotateX(Math.PI / 2).translate(0, y, 0));
}
function urailInto(K, MT, b) { b.add(MT.steel, K.ringY(3.58, 4.05, CBY + 0.5, CBY + 0.65, 72)); }
function pintleInto(K, MT, b) {
  b.add(MT.steel, K.cyl(0.3, 0.3, DECK - 2.2 + 0.4, 24).translate(0, (2.2 + DECK + 0.4) / 2, 0));
  b.add(MT.iron, K.cyl(0.58, 0.58, 0.32, 6).translate(0, DECK + 0.22, 0));
  b.add(MT.dark, K.cyl(0.66, 0.66, 0.06, 24).translate(0, DECK + 0.03, 0));
}
function hookInto(K, MT, b, a) {
  const c = Math.cos(a), s = Math.sin(a), at = (r, y) => [r * c, y, r * s];
  b.add(MT.dark, K.rbox(0.5, RFY - CBY + 0.35, 0.5, 0.04).rotateY(-a).translate(...at(3.18, (RFY + CBY - 0.35) / 2)));
  b.add(MT.steel, K.rodG(at(3.3, CBY - 0.1), at(3.58, CBY - 0.1), 0.13, 0.13, 14));
}
const SWP = (i) => [SWR * Math.cos(SWA[i]), SWR * Math.sin(SWA[i])];
function sgcInto(K, MT, b, i) {
  const [x, z] = SWP(i);
  b.add(MT.yel, K.cyl(0.62, 0.62, 0.7, 32).translate(x, DECK + 0.35, z));
  b.add(MT.dark, K.cyl(0.66, 0.66, 0.06, 32).translate(x, DECK + 0.72, z));
  b.add(MT.yel, K.cyl(0.4, 0.4, RFY - CBY + 0.1, 24).translate(x, (RFY + CBY) / 2, z));
  b.add(MT.iron, K.ext(K.shape(K.gearPts(13, 0.27, 0.34), [K.circ(0, 0, 0.1, 12)]), 0.3, 0.01), K.mat([x, CBY - 0.15, z]).multiply(K.XZ));
  if (K.hi) for (let k = 0; k < 10; k++) { const a = (k * TAU) / 10; b.add(MT.steel, K.cyl(0.03, 0.03, 0.08, 6).translate(x + 0.56 * Math.cos(a), DECK + 0.76, z + 0.56 * Math.sin(a))); }
}
function smotInto(K, MT, b, i) { const [x, z] = SWP(i); motorInto(K, MT, b, [x, DECK + 1.45, z], "y", 0.45, 1.3, -1); }
function sbrkInto(K, MT, b, i) {
  const [x, z] = SWP(i);
  b.add(MT.dark, K.cyl(0.38, 0.4, 0.3, 28).translate(x, DECK + 2.26, z));
  b.add(MT.red, K.cyl(0.18, 0.18, 0.12, 20).translate(x, DECK + 2.47, z));
  b.add(MT.air, K.cyl(0.08, 0.08, 0.24, 10).translate(x + 0.32, DECK + 2.3, z));
}

/* ======================= дээд хэсэг ======================= */
const RFS = [[-8.8, -5.0], [-8.4, -5.6], [3.2, -5.6], [5.6, -3.2], [5.6, 3.2], [3.2, 5.6], [-8.4, 5.6], [-8.8, 5.0]];
function rfInto(K, MT, b) {
  b.add(MT.yel, K.ext(K.shape(RFS), DECK - RFY - 0.08, 0.03), K.mat([0, (RFY + DECK - 0.08) / 2, 0]).multiply(K.XZ));
  b.add(MT.dark, K.ext(K.shape(RFS), 0.08, 0), K.mat([0, DECK - 0.04, 0]).multiply(K.XZ));
  urailInto(K, MT, b);
  b.add(MT.yel, K.cyl(3.4, 3.6, 0.35, 48).translate(0, RFY - 0.12, 0));
  for (const s of [-1, 1]) {
    b.add(MT.yel, K.rbox(1.4, 1.4, 0.3, 0.05).translate(BF[0] - 0.1, DECK + 0.25, s * 1.42));
    b.add(MT.steel, K.cylZ(0.24, 0.5, 16).translate(BF[0], BF[1], s * 1.42));
  }
  // эсрэг жин
  b.add(MT.yel, K.rbox(1.25, 3.7, 9.6, 0.08).translate(-8.2, RFY - 0.1 + 1.85, 0));
  b.add(MT.dark, K.box(1.3, 0.1, 9.7).translate(-8.2, RFY + 3.6, 0));
  // хажуугийн гишгүүр ба хашлага
  const ed = [[3.2, DECK, 5.55], [-8.3, DECK, 5.55]], el = [[3.2, DECK, -5.55], [-8.3, DECK, -5.55]], fr = [[5.5, DECK, 3.1], [5.5, DECK, 1.9]], fl = [[5.5, DECK, -3.1], [5.5, DECK, -1.9]];
  for (const P of [ed, el, fr, fl]) railInto(K, MT, b, P, 1.05);
  railInto(K, MT, b, [[3.2, DECK, 5.55], [5.5, DECK, 3.15]], 1.05); railInto(K, MT, b, [[3.2, DECK, -5.55], [5.5, DECK, -3.15]], 1.05);
}
function houseInto(K, MT, b, cut) {
  const H = MT.house, t = 0.08, Lx = HX1 - HX0, xc = (HX0 + HX1) / 2, h = HY - DECK, yc = (HY + DECK) / 2;
  b.add(H, K.box(t, h, 2 * HZ).translate(HX1 - t / 2, yc, 0));
  b.add(H, K.box(t, h, 2 * HZ).translate(HX0 + t / 2, yc, 0));
  b.add(H, K.box(Lx, h, t).translate(xc, yc, -HZ + t / 2));
  if (!cut) b.add(H, K.box(Lx, h, t).translate(xc, yc, HZ - t / 2));
  else b.add(H, K.box(Lx, 0.5, t).translate(xc, DECK + 0.25, HZ - t / 2));
  // хавирга, хаалга, сараалж
  const ribs = (z, s) => { for (let x = HX0 + 0.9; x < HX1 - 0.4; x += 1.3) b.add(MT.yelD, K.box(0.1, h - 0.1, 0.06).translate(x, yc, z + s * 0.07)); };
  ribs(-HZ, -1); if (!cut) ribs(HZ, 1);
  for (let z = -HZ + 0.8; z < HZ - 0.4; z += 1.3) b.add(MT.yelD, K.box(0.06, h - 0.1, 0.1).translate(HX1 + 0.04, yc, z));
  for (const z of [-3.2, 0, 3.2]) { b.add(MT.dark, K.box(0.06, 1.6, 2.2).translate(HX0 - 0.03, DECK + 2.6, z)); if (K.hi) for (let i = 0; i < 9; i++) b.add(MT.black, K.box(0.08, 0.05, 2.1).translate(HX0 - 0.06,
    DECK + 1.95 + i * 0.16, z)); }
  if (!cut) for (const x of [-4.8, -0.6]) { b.add(MT.dark, K.box(1.0, 2.1, 0.04).translate(x, DECK + 1.05, HZ + 0.03)); b.add(MT.steel, K.box(0.08, 0.04, 0.05).translate(x + 0.35, DECK + 1.1, HZ + 0.06)); }
  b.add(MT.dark, K.box(1.0, 2.1, 0.04).translate(-2.0, DECK + 1.05, -HZ - 0.03));
}
function roofInto(K, MT, b) {
  const Lx = HX1 - HX0, xc = (HX0 + HX1) / 2;
  b.add(MT.house, K.box(Lx + 0.1, 0.1, 2 * HZ + 0.1).translate(xc, HY + 0.05, 0));
  for (let x = HX0 + 0.6; x < HX1; x += 1.4) b.add(MT.yelD, K.box(0.08, 0.06, 2 * HZ).translate(x, HY + 0.13, 0));
  b.add(MT.dark, K.rbox(3.0, 0.12, 2.6, 0.03).translate(DRUM.x - 0.4, HY + 0.16, -0.1));
  for (const z of [-3.4, 3.4]) { b.add(MT.yel, K.rbox(1.6, 1.0, 1.3, 0.06).translate(-5.4, HY + 0.6, z)); b.add(MT.dark, K.box(0.04, 0.6, 1.0).translate(-4.58, HY + 0.6, z)); }
  railInto(K, MT, b, [[HX1 - 0.15, HY + 0.1, HZ - 0.15], [HX0 + 0.15, HY + 0.1, HZ - 0.15], [HX0 + 0.15, HY + 0.1, -HZ + 0.15], [HX1 - 0.15, HY + 0.1, -HZ + 0.15]], 1.05);
}
function roofBeamsInto(K, MT, b) { for (const x of [-6.0, -3.0, -0.2]) b.add(MT.yelD, K.box(0.2, 0.3, 2 * HZ).translate(x, HY - 0.15, 0));
  b.add(MT.yelD, K.box(HX1 - HX0, 0.3, 0.2).translate((HX0 + HX1) / 2, HY - 0.15, -HZ + 0.12)); }
function craneInto(K, MT, b) {
  for (const z of [-3.6, 3.6]) b.add(MT.yelD, K.box(HX1 - HX0 - 0.4, 0.3, 0.25).translate((HX0 + HX1) / 2, HY - 0.55, z));
  b.add(MT.yel, K.box(0.45, 0.4, 7.4).translate(-1.4, HY - 0.85, 0));
  b.add(MT.dark, K.rbox(0.7, 0.45, 0.7, 0.04).translate(-1.4, HY - 1.15, -1.0));
}
// бүхээг (баруун урд)
const CAB = { x0: 2.95, x1: 4.75, z0: 2.55, z1: 4.45, y0: DECK + 1.9, y1: DECK + 4.6 };
function cabInto(K, MT, b) {
  const { x0, x1, z0, z1, y0, y1 } = CAB, xc = (x0 + x1) / 2, zc = (z0 + z1) / 2, hh = y1 - y0;
  b.add(MT.yel, K.rbox(1.9, y0 - DECK, 1.9, 0.05).translate(xc, (DECK + y0) / 2, zc));
  b.add(MT.cabin, K.rbox(x1 - x0, hh, z1 - z0, 0.1).translate(xc, y0 + hh / 2, zc));
  b.add(MT.glass, K.box(0.03, hh * 0.62, z1 - z0 - 0.2).translate(x1 + 0.01, y0 + hh * 0.56, zc));
  b.add(MT.glass, K.box(x1 - x0 - 0.3, hh * 0.55, 0.03).translate(xc + 0.05, y0 + hh * 0.58, z1 + 0.01));
  b.add(MT.glass, K.box(x1 - x0 - 0.5, hh * 0.55, 0.03).translate(xc + 0.15, y0 + hh * 0.58, z0 - 0.01));
  b.add(MT.dark, K.box(0.5, 0.06, z1 - z0 + 0.3).translate(x1 + 0.12, y1 - 0.08, zc));
  b.add(MT.black, K.rbox(0.5, 0.12, 0.5, 0.03).translate(xc - 0.2, y0 + 0.5, zc));
  b.add(MT.black, K.rbox(0.08, 0.6, 0.48, 0.03).translate(xc - 0.48, y0 + 0.85, zc));
  for (const s of [-1, 1]) b.add(MT.dark, K.rbox(0.36, 0.5, 0.18, 0.03).translate(xc + 0.1, y0 + 0.45, zc + s * 0.42));
  b.add(MT.dark, K.rbox(0.25, 0.3, 0.6, 0.03).translate(x1 - 0.3, y0 + 0.9, zc));
  b.add(MT.black, K.box(0.02, 0.5, 0.02).rotateX(0.5).translate(x1 + 0.03, y0 + hh * 0.4, zc));
  b.add(MT.cabin, K.rbox(0.8, 0.6, 0.8, 0.05).translate(x0 + 0.4, y1 + 0.3, zc));
  railInto(K, MT, b, [[x1 + 0.4, y0, z1 + 0.35], [x0 - 0.1, y0, z1 + 0.35]], 1.05);
  b.add(MT.dark, K.box(x1 - x0 + 0.5, 0.08, 0.5).translate(xc + 0.15, y0 - 0.04, z1 + 0.2));
  stairInto(K, MT, b, [x0 - 0.3, y0, z1 + 0.2], [x0 - 2.2, DECK, z1 + 0.2], 0.7);
}
function ladderInto(K, MT, b) {
  b.add(MT.dark, K.box(1.0, 0.08, 1.0).translate(-8.3, DECK - 0.04, 5.25));
  stairInto(K, MT, b, [-8.75, DECK, 5.25], [-11.4, 0.55, 5.25], 0.8);
  b.add(MT.dark, K.box(0.9, 0.08, 1.0).translate(-11.8, 0.5, 5.25));
}
function compInto(K, MT, b) {
  b.add(MT.grey, K.rbox(1.4, 1.2, 1.0, 0.05).translate(1.65, DECK + 0.6, 2.95));
  motorInto(K, MT, b, [1.0, DECK + 0.55, 2.95], "x", 0.3, 0.8, 1);
  b.add(MT.dark, K.box(1.4, 0.06, 1.0).translate(1.65, DECK + 1.23, 2.95));
  b.add(MT.air, K.pipe([[2.2, DECK + 1.1, 2.95], [2.2, DECK + 1.5, 3.4], [2.2, DECK + 1.3, 4.0]], 0.05, 8));
}
function atankInto(K, MT, b) {
  for (const z of [4.05, 4.75]) { b.add(MT.air, K.lathe([[0.001, -1.0], [0.22, -0.98], [0.3, -0.9], [0.3, 0.9], [0.22, 0.98], [0.001, 1.0]], 24).rotateZ(Math.PI / 2).translate(1.6, DECK + 0.55, z));
    for (const x of [1.0, 2.2]) b.add(MT.dark, K.box(0.12, 0.3, 0.5).translate(x, DECK + 0.15, z)); }
  b.add(MT.red, K.cyl(0.05, 0.05, 0.2, 8).translate(1.6, DECK + 0.95, 4.4));
}
function lubeInto(K, MT, b) {
  for (const z of [-4.5, -3.8]) { b.add(MT.red, K.cyl(0.32, 0.32, 0.95, 20).translate(1.4, DECK + 0.48, z)); b.add(MT.dark, K.cyl(0.33, 0.33, 0.05, 20).translate(1.4, DECK + 0.97, z)); }
  b.add(MT.grey, K.rbox(0.6, 0.9, 0.5, 0.04).translate(2.25, DECK + 0.45, -4.15));
  b.add(MT.hyd, K.pipe([[2.25, DECK + 0.95, -4.15], [2.25, HY - 0.5, -4.15], [-1.0, HY - 0.5, -4.15]], 0.03, 6));
  b.add(MT.hyd, K.pipe([[2.25, DECK + 0.6, -3.85], [2.75, DECK + 0.6, -3.0], [3.3, DECK + 0.2, -2.5], [BF[0], BF[1], -1.6]], 0.03, 6));
}

/* ======================= өргөх механизм ======================= */
function drumInto(K, MT, b) {
  const { x, y, r, z0, z1 } = DRUM, zc = (z0 + z1) / 2, L = z1 - z0;
  b.add(MT.iron, K.cylZ(r, L, 48).translate(x, y, zc));
  if (K.hi) for (let i = 1; i < 14; i++) b.add(MT.dark, K.torus(r + 0.004, 0.012, 4, 48).translate(x, y, z0 + (i * L) / 14));
  for (const z of [z0, z1]) b.add(MT.dark, K.cylZ(r + 0.18, 0.1, 48).translate(x, y, z));
  b.add(MT.dark, K.cylZ(r * 0.6, 0.12, 32).translate(x, y, zc));
  b.add(MT.iron, K.ext(K.shape(K.gearPts(K.hi ? 84 : 56, 1.6, 1.7), [K.circ(0, 0, 0.5, 24)]), 0.32, 0.01).translate(x, y, -2.15));
  b.add(MT.steel, K.cylZ(0.28, 4.6, 20).translate(x, y, -0.55));
  b.add(MT.yel, K.rbox(0.8, 1.6, 0.5, 0.05).translate(x, y - 0.95 + 0.4, 1.85));
}
function hgearInto(K, MT, b) {
  b.add(MT.yel, K.rbox(6.0, 3.9, 0.82, 0.1).translate(-0.4, DECK + 1.95, -2.15));
  b.add(MT.yelD, K.cylZ(1.85, 0.88, 48).translate(DRUM.x, DRUM.y, -2.15));
  for (const x of [-2.6, -0.95]) b.add(MT.yelD, K.cylZ(0.6, 0.9, 28).translate(x, DECK + 1.1, -2.15));
  b.add(MT.dark, K.cyl(0.05, 0.05, 0.4, 8).translate(-1.6, DECK + 4.05, -2.15));
  b.add(MT.dark, K.box(6.1, 0.06, 0.9).translate(-0.4, DECK + 2.6, -2.15));
  b.add(MT.lamp, K.cylZ(0.08, 0.9, 12).translate(-3.0, DECK + 0.6, -2.15));
}
const HMZ = [-3.6, -0.8];
function hmotInto(K, MT, b, i) { motorInto(K, MT, b, [-2.6, DECK + 1.1, HMZ[i]], "z", 0.7, 1.8, i ? -1 : 1); }
function hbrkInto(K, MT, b, i) {
  const z = i ? HMZ[1] + 1.07 : HMZ[0] - 1.07;
  b.add(MT.dark, K.cylZ(0.62, 0.3, 32).translate(-2.6, DECK + 1.1, z));
  for (const s of [-1, 1]) b.add(MT.red, K.rbox(0.36, 0.4, 0.34, 0.04).translate(-2.6 + s * 0.6, DECK + 1.5, z));
  b.add(MT.air, K.cyl(0.1, 0.1, 0.4, 12).translate(-2.6, DECK + 1.9, z));
}

/* ======================= ажлын тоноглол ======================= */
function aframeInto(K, MT, b) {
  for (const s of [-1, 1]) {
    b.add(MT.yel, K.bar([3.4, DECK, s * 2.2], [APEX[0] + 0.3, APEX[1] - 0.35, s * 1.75], 0.62, 0.62));
    b.add(MT.yel, K.bar([-6.4, DECK, s * 2.2], [APEX[0] - 0.3, APEX[1] - 0.35, s * 1.75], 0.48, 0.48));
    for (const x of [3.4, -6.4]) b.add(MT.dark, K.box(1.1, 0.12, 1.0).translate(x, DECK + 0.06, s * 2.2));
    b.add(MT.yel, K.bar(lerp3([3.4, DECK, s * 2.2], [APEX[0] + 0.3, APEX[1] - 0.35, s * 1.75], 0.62), lerp3([-6.4, DECK, s * 2.2], [APEX[0] - 0.3, APEX[1] - 0.35, s * 1.75], 0.7), 0.3, 0.3));
  }
  b.add(MT.yel, K.bar([3.4 - 2.7 * 0.62 + 0.3, DECK + 6.3, -1.95], [3.4 - 2.7 * 0.62 + 0.3, DECK + 6.3, 1.95], 0.35, 0.35));
  b.add(MT.yel, K.rbox(1.15, 0.85, 4.2, 0.08).translate(APEX[0], APEX[1], 0));
  for (const s of [-1, 1]) { b.add(MT.dark, K.cylZ(0.28, 0.32, 20).translate(APEX[0] + 0.55, APEX[1] + 0.25, s * 0.95)); b.add(MT.steel, K.cylZ(0.12, 0.6, 12).translate(APEX[0] + 0.55, APEX[1] + 0.25, s * 0.95)); }
  railInto(K, MT, b, [[APEX[0] + 0.5, APEX[1] + 0.42, 2.0], [APEX[0] + 0.5, APEX[1] + 0.42, -2.0]], 1.0);
  b.add(MT.red, K.cyl(0.09, 0.09, 0.16, 12).translate(APEX[0], APEX[1] + 0.52, 0));
  for (let i = 0; i < 26; i++) { const p = lerp3([3.4, DECK, 2.55], [APEX[0] + 0.3, APEX[1] - 0.35, 2.1], (i + 0.5) / 26); b.add(MT.dark, K.box(0.04, 0.04, 0.42).translate(p[0] + 0.3, p[1], p[2])); }
}
const PA = (s) => [APEX[0] + 0.55, APEX[1] + 0.25, s * 0.95], PB = (s) => XY(bp(0.985, 1.05), s * 0.98);
function pendInto(K, MT, b, s) {
  const a = PA(s), c = PB(s);
  for (const d of [-0.11, 0.11]) b.add(MT.rope, K.rodG([a[0], a[1], a[2] + d], [c[0], c[1], c[2] + d], 0.055, 0.055, 10));
  for (const t of [0, 0.97]) { const p = lerp3(a, c, t), e = lerp3(a, c, t + 0.03); b.add(MT.iron, K.rodG(p, e, 0.16, 0.12, 14)); }
}
function boomInto(K, MT, b) {
  b.add(MT.yel, K.taper(bp(0), bp(0.94), bw(0), bh(0), bw(0.94), bh(0.94)));
  for (let i = 1; i < 9; i++) { const t = 0.04 + i * 0.1; b.add(MT.yelD, K.taper(bp(t - 0.004), bp(t + 0.004), bw(t) + 0.05, bh(t) + 0.05, bw(t) + 0.05, bh(t) + 0.05)); }
  for (const s of [-1, 1]) {
    b.add(MT.yel, K.cylZ(0.48, 0.3, 28).translate(BF[0], BF[1], s * 1.12));
    b.add(MT.yel, K.taper(bp(0.84), BT, 0.09, bh(0.84), 0.09, 3.9, s * 0.92));
    b.add(MT.yel, K.cylZ(1.95, 0.09, 48).translate(BT[0], BT[1], s * 0.92));
    b.add(MT.dark, K.cylZ(0.42, 0.12, 24).translate(BT[0], BT[1], s * 0.99));
    b.add(MT.yel, K.cylZ(0.56, 0.22, 28).translate(SHP[0], SHP[1], s * (bw(0.47) / 2 + 0.1)));
  }
  b.add(MT.steel, K.cylZ(0.22, 2.1, 16).translate(BT[0], BT[1], 0));
  // гишгүүр ба хашлага
  const o = (t) => bh(t) / 2 + 0.03;
  b.add(MT.dark, K.taper(bp(0.04, o(0.04)), bp(0.84, o(0.84)), 0.7, 0.05, 0.7, 0.05));
  const P = (s) => [0.06, 0.2, 0.32, 0.6, 0.72, 0.83].map((t) => XY(bp(t, o(t)), s * 0.62));
  for (const s of [-1, 1]) railInto(K, MT, b, P(s), 1.0, MT.yel, 0.028);
  lampInto(K, MT, b, XY(bp(0.62, -bh(0.62) / 2 - 0.2), 0.75), 0, 1.25, 1.2);
  lampInto(K, MT, b, XY(bp(0.62, -bh(0.62) / 2 - 0.2), -0.75), 0, 1.25, 1.2);
}
function sheaveInto(K, MT, b) {
  for (const s of [-1, 1]) {
    const z = s * SHZ;
    b.add(MT.cast, K.lathe([[0.32, -0.17], [SHR + 0.07, -0.17], [SHR + 0.07, -0.1], [SHR - 0.01, -0.06], [SHR - 0.05, 0], [SHR - 0.01, 0.06], [SHR + 0.07, 0.1], [SHR + 0.07, 0.17], [0.32, 0.17]], 64)
      .rotateX(Math.PI / 2).translate(BT[0], BT[1], z));
    b.add(MT.dark, K.cylZ(0.38, 0.4, 24).translate(BT[0], BT[1], z));
    if (K.hi) for (let i = 0; i < 6; i++) { const a = (i * TAU) / 6 + 0.3; b.add(MT.black, K.cylZ(0.28, 0.36, 16).translate(BT[0] + 0.95 * Math.cos(a), BT[1] + 0.95 * Math.sin(a), z)); }
  }
}
function shipInto(K, MT, b) {
  b.add(MT.steel, K.cylZ(0.25, 3.3, 24).translate(SHP[0], SHP[1], 0));
  for (const s of [-1, 1]) { b.add(MT.iron, K.ext(K.shape(K.gearPts(13, 0.48, 0.58), [K.circ(0, 0, 0.24, 16)]), 0.42, 0.01).translate(SHP[0], SHP[1], s * HTZ)); b.add(MT.dark, K.cylZ(0.3, 0.1, 16).translate(SHP[0],
    SHP[1], s * 1.68)); }
}
function saddleInto(K, MT, b) {
  for (const s of [-1, 1]) {
    const c = ha(0.1, -0.42);
    b.add(MT.yelD, K.rbox(1.95, 1.75, 0.94, 0.1).rotateZ(HANG).translate(c[0], c[1], s * HTZ));
    b.add(MT.dark, K.rbox(1.75, 0.08, 0.96, 0.02).rotateZ(HANG).translate(...XY(ha(0.1, 0.42), s * HTZ)));
  }
}
function crowdInto(K, MT, b) {
  motorInto(K, MT, b, XY(MC, 0), "z", 0.5, 1.3, -1);
  b.add(MT.yel, K.taper(bp(0.355, bh(0.355) / 2 + 0.42), bp(0.47, bh(0.47) / 2 + 0.42), 1.0, 0.84, 1.0, 0.84));
  b.add(MT.yel, K.cylZ(0.95, 1.0, 40).translate(SHP[0], SHP[1], 0));
  b.add(MT.dark, K.taper(bp(0.3, 1.45), bp(0.375, 1.25), 0.24, 0.95, 0.24, 0.8, -0.82));
  b.add(MT.dark, K.cylZ(0.42, 0.3, 28).translate(MC[0], MC[1], 0.82));
  b.add(MT.red, K.cylZ(0.2, 0.1, 20).translate(MC[0], MC[1], 1.0));
}
function handleInto(K, MT, b) {
  for (const s of [-1, 1]) {
    b.add(MT.yel, K.rodG(XY(HRR, s * HTZ), XY(HE, s * HTZ), 0.36, 0.36, 28));
    b.add(MT.dark, K.cylX(0.38, 0.08, 24).rotateZ(HANG).translate(...XY(HRR, s * HTZ)));
    const n = K.hi ? 34 : 18;
    for (let i = 0; i < n; i++) { const t = -2.7 + (i * 10.2) / n; b.add(MT.iron, K.box(0.13, 0.12, 0.32).rotateZ(HANG).translate(...XY(ha(t, -0.4), s * HTZ))); }
    b.add(MT.yel, K.bar(XY(HE, s * HTZ), [DIP.x0 + 0.03, DIP.y1 - 0.45, s * HTZ], 0.34, 0.55));
    b.add(MT.yel, K.rodG(XY(ha(8.3), s * HTZ), [DIP.x0 + 0.02, DIP.y0 + 1.3, s * HTZ], 0.13, 0.13, 14));
    for (const p of [XY(ha(8.3), s * HTZ), [DIP.x0 + 0.02, DIP.y0 + 1.3, s * HTZ]]) b.add(MT.dark, K.cylZ(0.17, 0.3, 14).translate(...p));
  }
  b.add(MT.yel, K.cylZ(0.3, 2 * HTZ + 0.5, 20).translate(...XY(HE, 0)));
  b.add(MT.yel, K.cylZ(0.2, 2 * HTZ, 16).translate(...XY(ha(5.5), 0)));
  b.add(MT.yel, K.cylZ(0.2, 2 * HTZ, 16).translate(...XY(ha(-2.0), 0)));
}
function tripInto(K, MT, b) {
  const c = ha(5.5, 0.48);
  b.add(MT.grey, K.rbox(0.62, 0.48, 0.55, 0.04).rotateZ(HANG).translate(c[0], c[1], 0));
  b.add(MT.motor, K.cylX(0.17, 0.5, 16).rotateZ(HANG).translate(c[0] + 0.05, c[1] + 0.32, 0.32));
  b.add(MT.rope, K.pipe([XY(ha(5.8, 0.4), 0.15), [17.55, 5.75, 0.15], [DIP.x0 - 0.12, 4.2, 0.15], [DIP.x0 - 0.1, DIP.y0 + 0.2, 0.15], [DIP.x0 + 1.4, DIP.y0 - 0.2, 0.15], [DIP.x1 - 0.5, DIP.y0 - 0.16,
    0.15]], 0.025, 6, 0.25));
}
const DSIDE = () => { const { x0, x1, y0, y1 } = DIP; return [[x0, y0 + 0.35], [x0 + 0.35, y0], [x1 - 0.2, y0], [x1, y0 + 0.25], [x1 - 0.55, y1], [x0 + 0.5, y1], [x0, y1 - 0.5]]; };
function dipperInto(K, MT, b) {
  const { x0, x1, y0, y1, z } = DIP, xc = (x0 + x1) / 2;
  for (const s of [-1, 1]) {
    b.add(MT.yel, K.ext(K.shape(DSIDE()), 0.14, 0.02).translate(0, 0, s * (z - 0.07)));
    b.add(MT.cast, K.ext(K.shape([[x1 - 1.0, y0], [x1 - 0.2, y0], [x1, y0 + 0.25], [x1 - 0.18, y0 + 1.0], [x1 - 1.0, y0 + 0.6]]), 0.06, 0).translate(0, 0, s * (z + 0.02)));
    b.add(MT.yelD, K.box(2.4, 0.16, 0.08).translate(xc - 0.1, y1 - 0.9, s * (z + 0.03)));
    b.add(MT.dark, K.cylZ(0.3, 0.16, 20).translate(x1 - 0.9, y1 - 0.5, s * (z + 0.08)));
  }
  b.add(MT.yel, K.box(0.14, y1 - y0 - 0.85, 2 * z).translate(x0 + 0.07, (y0 + y1) / 2 - 0.075, 0));
  b.add(MT.yel, K.slab([x0, y1 - 0.5], [x0 + 0.5, y1], 0.14, -z, z)); b.add(MT.yel, K.slab([x0 + 0.35, y0], [x0, y0 + 0.35], 0.14, -z, z));
  b.add(MT.yel, K.box(x1 - x0 - 1.05, 0.14, 2 * z).translate(x0 + 0.5 + (x1 - x0 - 1.05) / 2, y1 - 0.07, 0));
  b.add(MT.cast, K.slab([x1 - 0.55, y1], [x1 - 0.2, y1 - 0.55], 0.12, -z, z));
  b.add(MT.cast, K.box(0.55, 0.42, 2 * z + 0.12).translate(x1 - 0.18, y0 + 0.2, 0));
  for (const s of [-1, 1]) for (const y of [y1 - 0.45, y0 + 1.3]) b.add(MT.yelD, K.rbox(0.3, 0.42, 0.24, 0.03).translate(x0 - 0.1, y, s * HTZ));
}
const TZS = (i) => -1.84 + (i * 3.68) / 7;
function toothInto(K, MT, b, i) {
  const { x1, y0 } = DIP, z = TZS(i);
  b.add(MT.cast, K.rbox(0.5, 0.42, 0.34, 0.04).translate(x1 + 0.12, y0 + 0.26, z));
  b.add(MT.wear, K.hexa([[x1 + 0.35, y0 + 0.08, z - 0.16], [x1 + 0.35, y0 + 0.08, z + 0.16], [x1 + 0.35, y0 + 0.48, z + 0.16], [x1 + 0.35, y0 + 0.48, z - 0.16],
    [x1 + 0.98, y0 + 0.1, z - 0.09], [x1 + 0.98, y0 + 0.1, z + 0.09], [x1 + 0.98, y0 + 0.2, z + 0.09], [x1 + 0.98, y0 + 0.2, z - 0.09]]));
  b.add(MT.steel, K.cylZ(0.045, 0.38, 8).translate(x1 + 0.22, y0 + 0.28, z));
}
function doorInto(K, MT, b) {
  const { x0, x1, y0, z } = DIP, L = x1 - x0 - 0.85, xc = x0 + 0.32 + L / 2;
  b.add(MT.yel, K.rbox(L, 0.16, 2 * z - 0.16, 0.04).translate(xc, y0 - 0.02, 0));
  for (const zz of [-1.4, -0.47, 0.47, 1.4]) b.add(MT.yelD, K.box(L - 0.2, 0.14, 0.1).translate(xc, y0 - 0.15, zz));
  for (const s of [-1, 1]) { b.add(MT.dark, K.cylZ(0.12, 0.4, 14).translate(x0 + 0.32, y0 + 0.05, s * 1.3)); b.add(MT.dark, K.rodG([x0 + 0.5, y0 + 0.1, s * (z - 0.2)], [x0 + 1.1, y0 + 0.45, s * (z - 0.2)], 0.07)); }
  b.add(MT.iron, K.box(0.26, 0.12, 0.6).translate(x1 - 0.6, y0 - 0.14, 0));
}
const BPIN = (s) => [DIP.x1 - 0.9, DIP.y1 - 0.5, s * (DIP.z + 0.2)];
function bailInto(K, MT, b) {
  for (const s of [-1, 1]) { b.add(MT.yelD, K.rodG(BPIN(s), [EQ[0], EQ[1] - 0.3, s * 0.72], 0.14, 0.14, 16)); b.add(MT.dark, K.cylZ(0.22, 0.22, 16).translate(...BPIN(s))); }
  b.add(MT.yelD, K.cylZ(0.15, 1.6, 14).translate(EQ[0], EQ[1] - 0.3, 0));
  b.add(MT.yel, K.rbox(0.6, 0.55, 1.5, 0.06).translate(EQ[0], EQ[1], 0));
  for (const s of [-1, 1]) b.add(MT.iron, K.cyl(0.08, 0.16, 0.5, 14).translate(EQ[0], EQ[1] + 0.5, s * SHZ));
}
// өргөх олсны зам: хүрднээс дугуйн оройгоор, урд талаар доош тэнцүүлэгч рүү
function ropePts(s) {
  const r1 = DRUM.r + 0.045, c1 = [DRUM.x, DRUM.y], c2 = BT, dx = c2[0] - c1[0], dy = c2[1] - c1[1], D = Math.hypot(dx, dy), ux = dx / D, uy = dy / D, sn = (r1 - RSR) / D, cs = Math.sqrt(1 - sn * sn);
  const nx = -cs * uy + sn * ux, ny = cs * ux + sn * uy, z = s * SHZ;
  const P = [[c1[0] + r1 * nx, c1[1] + r1 * ny, z]];
  const T2 = [c2[0] + RSR * nx, c2[1] + RSR * ny];
  for (const t of [0.33, 0.66]) P.push([P[0][0] + (T2[0] - P[0][0]) * t, P[0][1] + (T2[1] - P[0][1]) * t, z]);
  const a0 = Math.atan2(ny, nx);
  for (let i = 0; i <= 8; i++) { const a = a0 * (1 - i / 8); P.push([c2[0] + RSR * Math.cos(a), c2[1] + RSR * Math.sin(a), z]); }
  for (const y of [BT[1] - 3, (BT[1] + EQ[1]) / 2, EQ[1] + 0.75]) P.push([EQ[0], y, z]);
  return P;
}
function ropeInto(K, MT, b, s) {
  b.add(MT.rope, K.tube(ropePts(s), 0.045, K.hi ? 140 : 80, 8));
  for (let i = 0; i < 5; i++) b.add(MT.rope, K.torus(DRUM.r + 0.045, 0.045, 6, 40).translate(DRUM.x, DRUM.y, s * SHZ + s * (0.11 + i * 0.1)));
}
// сольж буй олсны ороомог (салгасан үед)
function coilInto(K, MT, b, s) {
  const c = [EQ[0] + 2.2, 1.0, s * 2.6];
  b.add(MT.wood, K.cylX(1.0, 0.1, 32).translate(c[0] - 0.62, c[1], c[2])); b.add(MT.wood, K.cylX(1.0, 0.1, 32).translate(c[0] + 0.62, c[1], c[2]));
  b.add(MT.rope, K.cylX(0.78, 1.14, 32).translate(c[0], c[1], c[2]));
  if (K.hi) for (let i = 0; i < 10; i++) b.add(MT.dark, K.torus(0.785, 0.012, 4, 32).rotateY(Math.PI / 2).translate(c[0] - 0.52 + i * 0.115, c[1], c[2]));
  b.add(MT.steel, K.cylX(0.12, 1.5, 12).translate(c[0], c[1], c[2]));
}

/* ======================= цахилгаан систем ======================= */
const CPL = [-3.95, 1.9, 0];
function couplerInto(K, MT, b) {
  b.add(MT.eleBox, K.rbox(0.7, 0.62, 0.9, 0.04).translate(CPL[0], CPL[1], CPL[2]));
  b.add(MT.dark, K.cylX(0.18, 0.4, 16).translate(CPL[0] - 0.5, CPL[1] - 0.12, CPL[2]));
  b.add(MT.red, K.box(0.04, 0.12, 0.25).translate(CPL[0] - 0.36, CPL[1] + 0.18, CPL[2]));
  b.add(MT.dark, K.box(0.5, 0.6, 0.12).translate(CPL[0] + 0.3, CPL[1] - 0.3, CPL[2] + 0.4));
}
const CABLE = (full) => {
  const P = [[CPL[0] - 0.7, CPL[1] - 0.12, 0], [-5.0, 0.9, -0.2], [-5.8, 0.09, -0.6], [-8.5, 0.09, -1.6], [-12.0, 0.09, -3.4]];
  return full ? P.concat([[-15.5, 0.09, -6.0], [-18.5, 0.09, -7.6], [-21.5, 0.09, -9.8], [-23.3, 0.5, -11.2]]) : P.concat([[-14.0, 0.09, -4.8]]);
};
function tcableInto(K, MT, b, full) { b.add(MT.ele, K.tube(CABLE(full), 0.065, full ? 120 : 60, 10)); }
const SUB = [-25.0, 0, -12.2];
function subInto(K, MT, b) {
  const [x, , z] = SUB;
  b.add(MT.white, K.rbox(3.2, 2.4, 2.3, 0.06).translate(x, 1.45, z));
  b.add(MT.dark, K.box(3.6, 0.25, 2.6).translate(x, 0.125, z));
  for (const s of [-1, 1]) b.add(MT.dark, K.box(4.2, 0.18, 0.25).translate(x, 0.09, z + s * 1.0));
  b.add(MT.dark, K.box(1.0, 1.9, 0.04).translate(x - 0.6, 1.35, z + 1.17)); b.add(MT.dark, K.box(1.0, 1.9, 0.04).translate(x + 0.6, 1.35, z + 1.17));
  b.add(MT.red, K.box(0.5, 0.3, 0.02).translate(x - 0.6, 2.0, z + 1.2));
  b.add(MT.eleBox, K.rbox(0.6, 0.7, 0.6, 0.04).translate(x + 1.85, 1.0, z + 0.4));
  b.add(MT.copper, K.cyl(0.03, 0.03, 1.0, 8).translate(x + 2.2, 0.3, z - 1.4));
}
const COLY = DECK + 0.45;
function collInto(K, MT, b) {
  b.add(MT.iron, K.cyl(0.16, 0.16, 0.7, 16).translate(0, COLY + 0.35, 0));
  for (let i = 0; i < 5; i++) { b.add(MT.copper, K.cyl(0.34, 0.34, 0.06, 32).translate(0, COLY + 0.08 + i * 0.11, 0)); b.add(MT.insul, K.cyl(0.27, 0.27, 0.05, 24).translate(0, COLY + 0.135 + i * 0.11, 0)); }
  for (let k = 0; k < 3; k++) { const a = (k * TAU) / 3 + 0.4, x = 0.48 * Math.cos(a), z = 0.48 * Math.sin(a);
    b.add(MT.insul, K.box(0.06, 0.62, 0.06).translate(x, COLY + 0.3, z));
    for (let i = 0; i < 5; i++) b.add(MT.black, K.box(0.1, 0.05, 0.06).rotateY(-a).translate(0.4 * Math.cos(a), COLY + 0.08 + i * 0.11, 0.4 * Math.sin(a))); }
  b.add(MT.eleBox, K.cyl(0.55, 0.55, 0.04, 32).translate(0, COLY + 0.68, 0));
  b.add(MT.ele, K.pipe([[0, COLY + 0.7, 0], [-0.7, COLY + 0.8, 0], [-1.5, COLY + 0.9, 0]], 0.06, 8));
}
// шүүгээний эгнээ (хойд ханын дагуу, хаалга +x): [k, z0, z1]
const LINE = [["plc", 4.4, 3.6], ["invp", 3.5, 2.6], ["invs", 2.5, 1.6], ["invc", 1.5, 0.6], ["invh", 0.5, -0.9], ["dcbus", -1.0, -1.9], ["afe", -2.0, -3.2], ["hvcab", -3.3, -4.6]];
const LX = -7.05, LD = 0.8, LH = 2.3;
const lzc = (k) => { const r = LINE.find((x) => x[0] === k); return (r[1] + r[2]) / 2; };
function lineInto(K, MT, b, k) {
  const r = LINE.find((x) => x[0] === k), w = r[1] - r[2], zc = (r[1] + r[2]) / 2;
  cabinetInto(K, MT, b, LX, DECK, zc, LD, LH, w - 0.04, "+x");
  if (k === "hvcab") { b.add(MT.red, K.box(0.02, 0.25, 0.5).translate(LX + LD / 2 + 0.02, DECK + 1.9, zc)); b.add(MT.insul, K.cyl(0.07, 0.07, 0.3, 10).translate(LX, DECK + LH + 0.15, zc)); }
  if (k === "dcbus" && K.hi) for (let i = 0; i < 4; i++) b.add(MT.black, K.cyl(0.08, 0.08, 0.3, 12).translate(LX + 0.1, DECK + LH + 0.15, zc - 0.3 + i * 0.2));
  if (k === "plc") b.add(MT.black, K.box(0.02, 0.3, 0.4).translate(LX + LD / 2 + 0.02, DECK + 1.5, zc));
  b.add(MT.ele, K.cyl(0.07, 0.07, 0.5, 10).translate(LX - 0.1, DECK + LH + 0.25, zc));
}
function mtransInto(K, MT, b) {
  const x = -5.7, z = -3.85;
  b.add(MT.eleBox, K.rbox(1.4, 1.8, 1.9, 0.04).translate(x, DECK + 0.9, z));
  for (const s of [-1, 1]) for (let i = 0; i < (K.hi ? 8 : 4); i++) b.add(MT.grey, K.box(1.2, 1.4, 0.03).translate(x, DECK + 0.85, z + s * (0.98 + i * 0.0)) .translate(0, 0, 0));
  for (let i = 0; i < 6; i++) b.add(MT.grey, K.box(0.04, 1.4, 1.6).translate(x - 0.72 - i * 0.0, DECK + 0.85, z));
  for (let i = 0; i < 3; i++) { b.add(MT.insul, K.cyl(0.07, 0.09, 0.34, 12).translate(x - 0.35 + i * 0.35, DECK + 1.97, z - 0.4)); if (K.hi) for (let j = 0; j < 3; j++) b.add(MT.insul, K.torus(0.1,
    0.02, 4, 12).rotateX(Math.PI / 2).translate(x - 0.35 + i * 0.35, DECK + 1.88 + j * 0.08, z - 0.4)); }
  b.add(MT.eleBox, K.rbox(0.5, 0.4, 0.6, 0.03).translate(x + 0.4, DECK + 2.0, z + 0.4));
  b.add(MT.dark, K.box(1.5, 0.12, 2.0).translate(x, DECK + 0.06, z));
}
function atransInto(K, MT, b) {
  const x = -5.8, z = -2.1;
  b.add(MT.eleBox, K.rbox(1.0, 1.3, 1.0, 0.04).translate(x, DECK + 0.65, z));
  for (let i = 0; i < 5; i++) b.add(MT.grey, K.box(0.03, 1.0, 0.8).translate(x + 0.52, DECK + 0.62, z - 0.0 + 0));
  b.add(MT.insul, K.cyl(0.05, 0.06, 0.2, 10).translate(x, DECK + 1.4, z));
}
function gndInto(K, MT, b) {
  b.add(MT.copper, K.box(0.08, 0.04, 9.0).translate(LX + 0.5, DECK + 0.1, -0.1));
  b.add(MT.eleBox, K.rbox(0.3, 0.4, 0.5, 0.03).translate(-6.4, DECK + 1.6, -4.95));
  b.add(MT.lampG, K.box(0.02, 0.06, 0.06).translate(-6.24, DECK + 1.7, -4.95));
  b.add(MT.copper, K.pipe([[-6.4, DECK + 1.4, -4.95], [-6.4, DECK + 0.1, -4.95], [LX + 0.5, DECK + 0.1, -4.4]], 0.025, 6));
  b.add(MT.copper, K.pipe([[CPL[0] + 0.3, CPL[1] - 0.3, 0.3], [-3.4, 1.3, 0.6], [-2.0, 1.3, 0.6]], 0.025, 6));
}
function lightsInto(K, MT, b) {
  for (const [x, z, yaw] of [[HX1 + 0.1, HZ - 0.3, -0.3], [HX1 + 0.1, -HZ + 0.3, 0.3], [HX0 - 0.1, HZ - 0.3, Math.PI + 0.3], [HX0 - 0.1, -HZ + 0.3, Math.PI - 0.3]]) lampInto(K, MT, b, [x, HY - 0.3, z], yaw, 0.35, 1.3);
  for (const s of [-1, 1]) lampInto(K, MT, b, [5.2, DECK + 0.3, s * 2.6], 0, 0.15, 1.0);
  for (const s of [-1, 1]) lampInto(K, MT, b, [-6.0, RFY - 0.25, s * 5.5], s * Math.PI / 2, 0.6, 0.9);
  lampInto(K, MT, b, [CAB.x1 + 0.2, CAB.y1 + 0.05, CAB.z0 + 0.3], 0, 0.3, 0.8);
}
// дотоод кабель ба тавиур
const CBL = {
  hv: [[-1.5, COLY + 0.9, 0], [-1.5, HY - 0.5, 0], [-6.3, HY - 0.5, -0.4], [-6.3, HY - 0.5, -3.95], [LX - 0.1, DECK + LH + 0.4, lzc("hvcab")]],
  hoist: [[LX - 0.1, DECK + LH + 0.4, lzc("invh")], [-6.3, HY - 0.65, -0.2], [-2.6, HY - 0.65, -1.2], [-2.6, HY - 0.65, -2.6], [-2.6, DECK + 1.95, HMZ[0] + 0.3]],
  swing: [[LX - 0.1, DECK + LH + 0.4, lzc("invs")], [-6.3, HY - 0.8, 2.05], [-1.5, HY - 0.8, 3.5], [0, HY - 0.8, SWR], [0, DECK + 2.1, SWR]],
  crowd: [[LX - 0.1, DECK + LH + 0.4, lzc("invc")], [-6.3, HY - 0.95, 1.05], [1.2, HY - 0.95, 0.9], [HX1 + 0.4, HY - 1.6, 0.9], bp(0.08, bh(0.08) / 2 + 0.1).concat([0.75]),
    bp(0.28, bh(0.28) / 2 + 0.1).concat([0.75]), [MC[0] + 0.1, MC[1] + 0.3, 0.75]],
  propel: [[LX - 0.1, DECK + LH + 0.4, lzc("invp")], [-6.3, DECK + 0.15, 3.05], [-0.8, DECK + 0.15, 0.6], [-0.4, CBY - 0.4, 0.4], [-3.3, 2.6, 2.8], [-3.2, 2.9, PGZ(1) - 0.45]],
};
function traysInto(K, MT, b) {
  for (const k of Object.keys(CBL)) b.add(MT.ele, K.pipe(CBL[k], 0.055, 8, 0.25));
  b.add(MT.iron, K.box(5.0, 0.05, 0.5).translate(-3.8, HY - 0.42, -0.2));
  b.add(MT.iron, K.box(0.5, 0.05, 4.6).translate(-6.3, HY - 0.42, 0.8));
  b.add(MT.eleBox, K.rbox(0.4, 0.5, 0.3, 0.03).translate(HX1 + 0.3, HY - 1.7, 0.9));
}

/* ======================= машин (суурь) ======================= */
function compList() {
  // v(o) — o-оос (cut, sub) хамаардаг бүрэлдэхүүний хувилбарын түлхүүр (суурийн геометрийг хувилбар бүрээр хуваалцна)
  const C = [], VS = (o) => (o.sub ? "s" : ""), VC = (o) => (o.cut ? "c" : "");
  const add = (k, f, v) => C.push([k, f, v]);
  add("cbody", cbInto);
  for (const s of [-1, 1]) {
    const S = s > 0 ? "R" : "L";
    add("cf" + S, (K, MT, b) => cfInto(K, MT, b, s)); add("tum" + S, (K, MT, b) => tumInto(K, MT, b, s)); add("idl" + S, (K, MT, b) => idlInto(K, MT, b, s));
    LRX.forEach((x, i) => add("rol" + S + i, (K, MT, b) => rolInto(K, MT, b, x, s)));
    add("pg" + S, (K, MT, b) => pgInto(K, MT, b, s)); add("pm" + S, (K, MT, b) => pmInto(K, MT, b, s)); add("pb" + S, (K, MT, b) => pbInto(K, MT, b, s));
  }
  add("sgear", sgearInto); add("rail", lrailInto); add("rcirc", rcircInto); add("pintle", pintleInto);
  HOOKA.forEach((a, i) => add("hook" + (i + 1), (K, MT, b) => hookInto(K, MT, b, a)));
  add("coupler", couplerInto); add("tcable", (K, MT, b, o) => tcableInto(K, MT, b, !!o.sub), VS); add("sub", (K, MT, b, o) => { if (o.sub) subInto(K, MT, b); }, VS);
  const lower = C.length;
  add("rframe", rfInto); add("house", (K, MT, b, o) => houseInto(K, MT, b, !!o.cut), VC);
  add("roof", (K, MT, b, o) => (o.cut ? roofBeamsInto(K, MT, b) : roofInto(K, MT, b)), VC); add("crane", (K, MT, b, o) => { if (o.cut) craneInto(K, MT, b); }, VC);
  add("cab", cabInto); add("ladder", ladderInto);
  for (let i = 0; i < 3; i++) { add("sgc" + (i + 1), (K, MT, b) => sgcInto(K, MT, b, i)); add("smot" + (i + 1), (K, MT, b) => smotInto(K, MT, b, i)); add("sbrk" + (i + 1), (K, MT, b) => sbrkInto(K, MT, b, i)); }
  add("aframe", aframeInto); add("pend1", (K, MT, b) => pendInto(K, MT, b, 1)); add("pend2", (K, MT, b) => pendInto(K, MT, b, -1));
  add("boom", boomInto); add("sheave", sheaveInto); add("shipper", shipInto); add("saddle", saddleInto); add("crowd", crowdInto); add("handle", handleInto); add("trip", tripInto);
  add("dipper", dipperInto); add("door", doorInto); add("bail", bailInto); for (let i = 0; i < 8; i++) add("tooth" + (i + 1), (K, MT, b) => toothInto(K, MT, b, i));
  add("rope1", (K, MT, b) => ropeInto(K, MT, b, 1)); add("rope2", (K, MT, b) => ropeInto(K, MT, b, -1));
  add("drum", drumInto); add("hgear", hgearInto); add("hmot1", (K, MT, b) => hmotInto(K, MT, b, 0)); add("hmot2", (K, MT, b) => hmotInto(K, MT, b, 1));
  add("hbrk1", (K, MT, b) => hbrkInto(K, MT, b, 0)); add("hbrk2", (K, MT, b) => hbrkInto(K, MT, b, 1)); add("comp", compInto); add("atank", atankInto); add("lube", lubeInto);
  add("coll", collInto); add("mtrans", mtransInto); add("atrans", atransInto); for (const r of LINE) add(r[0], (K, MT, b) => lineInto(K, MT, b, r[0]));
  add("gnd", gndInto); add("lights", lightsInto); add("trays", traysInto);
  return { C, LOWER: new Set(C.slice(0, lower).map((x) => x[0])) };
}
const COMP = compList();
// битүү байрны дотор (хана тунгалаг биш үед харагдахгүй) — тусдаа бүлэгт, зөвхөн «Тунгалаг» үед зурна
const INTERIOR = new Set(["drum", "hgear", "hmot1", "hmot2", "hbrk1", "hbrk2", "comp", "atank", "lube", "coll", "mtrans", "atrans", "trays", "smot1", "smot2", "sbrk1", "sbrk2",
  ...LINE.map((r) => r[0])]);

/* ======================= эд анги, хэмжилт ======================= */
const num = (k, n, u, nom, ok, fix, tool, o = {}) => Object.assign({ k, n, u, nom, ok, tool, model: true }, fix ? { fix } : {}, o);
const go = (k, n, tool, o = {}) => Object.assign({ k, n, kind: "go", tool, model: true }, o);
const ndt = (k, n, tool, o = {}) => Object.assign({ k, n, kind: "ndt", tool, model: true }, o);
const IR = (n, o = {}) => num("ir", n || "Ороомгийн тусгаарлагчийн эсэргүүцэл", "МОм", 500, [100, null], [20, null], "Мегомметр 1 кВ", Object.assign({ d: 0, fixN: "Хатааж, лак шингээх" }, o));
const VIB = () => num("vib", "Холхивчийн чичиргээ (RMS)", "мм/с", 2.2, [0, 4.5], [0, 7.1], "Чичиргээ хэмжигч", { d: 1, fixN: "Холхивч солих" });
const FE = () => num("fe", "Тосон дахь төмрийн агууламж", "ppm", 45, [0, 100], [0, 200], "Тосны шинжилгээ", { d: 0, fixN: "Тос солих, шүүх" });

function partsA() {
  const rol = (i) => ({ k: "rol" + i, cls: "rol", n: "Доод бул " + i, ru: "опорный каток", dep: ["cfr"], dir: [0, -0.15, 4.2],
    info: "Гинжит рамын доор суурилсан цутгамал бул: машины жинг гинжний хавтанд дамжуулна; хоёр реборд нь гинжийг хажуу тийш гулсахаас сэргийлнэ.",
    fixN: "Наплавка хийх", repN: "Бул солих", checks: [num("dia", "Булны гадаргуун диаметр", "мм", 840, [815, null], [790, null], "Том штангенциркуль", { d: 0 })] });
  return [
    { k: "base", fixed: true, n: "Доод рам ба машины бусад хэсэг", ru: "нижняя рама и поворотная платформа",
      info: "Төв доод рам (carbody), зүүн гинжит хэсэг, эргэх тавцан ба ажлын тоноглол угсарсан хэвээр. Баруун гинжит хэсгийг бүрэн задална.",
      checks: [ndt("crack", "Доод рамын гагнаасны ан цав", "Соронзон нунтгийн НК"), go("run", "Явах туршилт: гинжний хазайлт, чимээ", "Нүдэн үзлэг, сонсох", { fix: true, on: "build", fixN: "Тохируулах" })] },
    { k: "loto", op: true, n: "Тэжээлийг таслах, LOTO", nb: "LOTO-г авч, тэжээл өгөх", dep: ["pm", "pb"],
      info: "Дэд станц дээр экскаваторын тэжээлийг таслаж цоожлох, шошго өлгөх (LOTO), хүчдэлгүйг шалгана. Явах мотор, тоормосыг үүний дараа л салгана.",
      tool: { s: "Цоож, шошго, хүчдэл заагч", b: "Цоож авах зөвшөөрөл, шалгах самбар" }, fixN: "Холболт засах",
      checks: [go("test", "Тэжээл өгч, явах моторын туршилт", "Удирдлагын дэлгэц", { fix: true, on: "build" })] },
    { k: "jack", op: true, n: "Шанагаар тулж өргөөд, тулгуур дэр тавих", nb: "Тулгуурыг авч, гинжин дээр буулгах", dep: ["track", "cfr"],
      info: "Шанагаар газарт түлхэж баруун талын гинжит хэсгийг өргөөд, доод рамын доор модон тулгуур дэр (cribbing) давхарлан тавина. Өргөсөн машины доор орохгүй.",
      tool: "Модон тулгуур дэр, шанага (оператор)" },
    { k: "tens", op: true, n: "Гинжний татлагыг сулруулах", nb: "Гинжийг татаж, унжилтыг тохируулах", dep: ["track"],
      info: "Чиглүүлэх дугуйн холхивчийн блокийг гидравлик домкратаар түлхэж, тохируулгын жийргийг авна. Угсарсны дараа дээд мөчрийн унжилтыг хэмжинэ.",
      tool: { s: "Гидравлик домкрат", b: "Гидравлик домкрат, жийрэг" }, fixN: "Жийргээр тохируулах",
      checks: [num("sag", "Гинжний унжилт (дээд мөчир)", "мм", 120, [75, 200], [40, 300], "Утас, шугам", { on: "build", d: 0 })] },
    { k: "track", n: "Гинж (хавтан, хуруу)", ru: "гусеничная лента (траки, пальцы)", dep: ["tum", "idl", "rol1", "rol2", "rol3", "rol4", "rol5", "rol6", "rol7"], dir: [0, 0, 7.5],
      info: "Хуруугаар холбосон цутгамал хавтангийн тасралтгүй тууз: машины жинг газарт тарааж зүтгэлийг бий болгоно. Нэг хурууг шахаж гаргаад задлана.",
      tool: { s: "Хуруу шахагч, кран", b: "Кран, хуруу шахагч" }, fixN: "Хавтан солих", repN: "Гинж солих",
      checks: [num("pitch", "Гинжний алхам (хурууны төв хооронд)", "мм", 620, [620, 636], [620, 650], "Хэмжих тууз", { d: 0 }), num("pin", "Хурууны диаметр", "мм", 120, [115, null], [110, null], "Микрометр",
        { d: 1, fixN: "Хуруу солих" })] },
    { k: "tum", n: "Хөтлөх од (tumbler)", ru: "ведущее колесо (тумблер)", dep: ["cfr"], dir: [-1.5, 0, 4.4],
      info: "Явах редукторын гаралтын голд суурилсан 7 иртэй цутгамал од: хавтангийн дунд шүдийг (lug) түлхэж гинжийг хөдөлгөнө.",
      fixN: "Наплавка хийх", repN: "Од солих", checks: [num("lug", "Ирний элэгдэл", "мм", 4, [0, 12], [0, 25], "Шаблон", { d: 0 })] },
    { k: "idl", n: "Чиглүүлэх дугуй (idler)", ru: "направляющее колесо", dep: ["cfr"], dir: [1.5, 0, 4.4],
      info: "Гинжит рамын урд үзүүрт суурилсан дугуй: гинжийг чиглүүлж, холхивчийн блокийн жийргээр гинжний татлагыг тохируулна.",
      fixN: "Наплавка хийх", repN: "Дугуй солих", checks: [num("tread", "Гадаргуугийн элэгдэл (радиус)", "мм", 3, [0, 10], [0, 20], "Шаблон", { d: 0 })] },
    ...[1, 2, 3, 4, 5, 6, 7].map(rol),
    { k: "pg", n: "Явах редуктор", ru: "редуктор хода (бортовая передача)", dep: ["tum"], dir: [-1.6, 0.4, 6.3],
      info: "Гинжний гадна талд бэхлэгдсэн олон шатлалт редуктор: моторын эргэлтийг бууруулж, хүчийг өсгөн хөтлөх одыг эргүүлнэ. Тосны түвшин, шинжилгээг хянана.",
      tool: "Кран, дүүжлүүр", fit: "Фланцын боолтыг загалмай дарааллаар чангална", checks: [FE(), num("bl", "Гаралтын арааны люфт", "мм", 0.6, [0.3, 1.2], [0.3, 2.0], "Индикатор", { d: 2,
        fixN: "Тохируулах" })] },
    { k: "pm", n: "Явах цахилгаан мотор", ru: "электродвигатель хода", dep: ["pg"], dir: [0.4, 1.6, 6.0],
      info: "Хувьсах гүйдлийн (AC) асинхрон мотор: давтамж хувиргагчаас тэжээгдэж редукторыг хөтөлнө. Тусгаарлагч ба холхивчийн чичиргээг хэмжинэ.",
      tool: "Кран, дүүжлүүр", checks: [IR(), VIB()] },
    { k: "pb", n: "Явах тоормос", ru: "тормоз хода", crit: true, dep: ["pm"], dir: [1.8, 1.2, 5.6],
      info: "Пүршээр хаагдаж, шахсан агаараар суллагддаг дисктэй тоормос: зогсоол ба яаралтай үед машиныг барина. Наалтын зузааныг хэмжинэ.",
      repN: "Наалт солих", checks: [num("lin", "Тоормосны наалтын зузаан", "мм", 12, [7, null], null, "Штангенциркуль", { d: 1 })] },
    { k: "cfr", n: "Гинжит рам (баруун)", ru: "гусеничная рама", dir: [0, 0.3, 2.4],
      info: "Доод рамын хажуу тэнхлэгт боолтоор бэхлэгдэх хайрцаг хэлбэрийн рам: бул, дугуй, одыг барьж, гинжний дээд мөчрийг гулсуулна.",
      tool: { s: "Кран, домкрат", b: "Кран, домкрат" }, fit: "Тэнхлэгийн боолтыг нормын моментоор", fixN: "Тэгшлэх",
      checks: [num("bow", "Рамын муруйлт (утсаар)", "мм", 2, [0, 6], [0, 15], "Утас, шугам", { d: 0 })] },
  ];
}
function partsB() {
  const trio = (k, cls, n, ru, info, dep, dir, ch, o = {}) => [1, 2, 3].map((i) => Object.assign({ k: k + i, cls, n: n + " " + i, ru, info, dep: dep(i), dir, checks: ch() }, o));
  return [
    { k: "lower", fixed: true, n: "Доод рам, гинжит явах анги", ru: "нижняя рама с гусеничным ходом",
      info: "Эргэх тулгуурын доод хэсэг: доод рам (carbody), хоёр гинжит хэсэг. Тулгуур бөгжийн доод зам, шүдэт титэм энд суурилна.",
      checks: [num("flat", "Доод замын суурийн хавтгайн хазайлт", "мм", 0.6, [0, 1.5], [0, 3], "Нивелир", { d: 1, fixN: "Жийргээр тэгшлэх" })] },
    { k: "upper", fixed: true, n: "Эргэх тавцан ба дээд хэсэг", ru: "поворотная платформа",
      info: "Эргэх тавцан, машины байр, A-хүрээ, сум, шанага угсарсан хэвээр. Тулгуур бөгжийг солихын тулд домкратаар өргөнө.",
      checks: [ndt("crack", "Тавцангийн гагнаас, дээд зам орчмын ан цав", "Хэт авианы НК")] },
    { k: "loto", op: true, n: "Тэжээлийг таслах, LOTO", nb: "LOTO-г авч, тэжээл өгөх", dep: ["smot1", "smot2", "smot3", "sbrk1", "sbrk2", "sbrk3"],
      info: "Эргүүлэх моторуудын хувиргагчийг таслах, дэд станцад цоож, шошго тавих. Эргэлтийг түгжээгээр бэхэлнэ.", tool: { s: "Цоож, шошго, эргэлтийн түгжээ", b: "Шалгах самбар" },
      fixN: "Тохируулах", checks: [go("swing", "Эргэлтийн туршилт: гүйдэл, чимээ", "Удирдлагын дэлгэц", { fix: true, on: "build" })] },
    ...trio("sbrk", "sbrk", "Эргэх тоормос", "тормоз поворота", "Моторын дээд талын пүршит дисктэй тоормос: агаараар суллагдана. Завсар, наалтыг хэмжинэ.", (i) => ["smot" + i], [0, 1.6, 0],
      () => [num("gap", "Тоормосны завсар", "мм", 1.0, [0.6, 1.6], [0.4, 2.2], "Щуп", { d: 2, fixN: "Завсар тохируулах" })], { crit: true }),
    ...trio("smot", "smot", "Эргүүлэх мотор", "двигатель поворота", "Босоо байрлалтай AC мотор: планетар редуктороор шүдэнцрийг эргүүлж, эргэх тавцанг шүдэт титмийн дагуу эргүүлнэ.", (i) => ["sgc" + i],
      [0, 2.6, 0], () => [IR()]),
    ...trio("sgc", "sgc", "Эргэх редуктор, шүдэнцэр", "редуктор поворота с шестернёй", "Планетар редуктор: тавцангийн нүхээр доош гарсан голын үзүүрт шүдэнцэр суурилж, доод рамын шүдэт титэмтэй хазална.",
      () => ["jacku"], [0, 3.6, 0], () => [num("bl", "Шүдэнцэр — титмийн люфт", "мм", 1.6, [0.8, 3.0], [0.8, 4.5], "Хар тугалган утас", { d: 1, fixN: "Хазалт тохируулах", repN: "Шүдэнцэр солих" })]),
    { k: "pintle", n: "Төв тэнхлэг (гол хадаас)", ru: "центральная цапфа", dep: ["jacku"], dir: [0, 4.0, 0],
      info: "Доод рам ба эргэх тавцанг төвд нь холбох хөндий ган тэнхлэг: хэвтээ хүчийг дааж, дотуур нь цахилгааны коллектор руу кабель гарна.",
      tool: "Кран, том түлхүүр", fit: "Самрыг нормын моментоор, түгжинэ", checks: [num("play", "Тэнхлэгийн радиаль завсар", "мм", 0.8, [0, 2], [0, 3.5], "Индикатор", { d: 1, fixN: "Втулка солих" })] },
    ...[1, 2, 3, 4].map((i) => ({ k: "hook" + i, cls: "hook", n: "Дэгээ бул " + i, ru: "захватный ролик", dep: ["jacku"], dir: [0, -0.2, 0],
      info: "Тавцангаас доош унжсан бул: доод замын дотор ирмэгийг доороос барьж, ачаалал ихтэй үед тавцанг өргөгдөхөөс сэргийлнэ.",
      checks: [num("gap", "Булны зам хүртэлх завсар", "мм", 3, [1.5, 6], [1.5, 10], "Щуп", { d: 1, fixN: "Жийргээр тохируулах" })] })),
    { k: "jacku", op: true, n: "Эргэх тавцанг домкратаар өргөх", nb: "Тавцанг буулгах", dep: ["rcirc", "rail", "sgear"], lift: { upper: [0, 1.3, 0] },
      info: "Тавцангийн доор 4 гидравлик домкрат, модон дэр тавьж дээд хэсгийг жигд өргөнө. Өргөсөн хэсгийн доор зөвхөн тулгуур тавьсны дараа орно.", tool: "4 гидравлик домкрат, модон дэр" },
    { k: "rcirc", n: "Тулгуур бөгжийн бул (roller circle)", ru: "роликовый круг", dep: ["rail"], dir: [0, 2.6, 7.0],
      info: "Доод ба дээд замын хооронд тойрог үүсгэн тусгаарлагч бөгжинд суусан конус булууд: дээд хэсгийн бүх жинг доод рамд дамжуулна.",
      tool: "Кран, бөгжийн дүүжлүүр", repN: "Бул солих", checks: [num("dd", "Булны диаметрийн ялгаа (их − бага)", "мм", 0.3, [0, 1.0], null, "Микрометр", { d: 2 })] },
    { k: "rail", n: "Доод зам (lower rail)", ru: "нижний рельсовый круг", dir: [0, 1.6, 9.2],
      info: "Доод рамын дээд тавцанд боолтоор бэхлэгдсэн хатууруулсан ган зам: булууд үүн дээр өнхөрнө. Элэгдэл, хагарлыг хэмжинэ.",
      tool: "Кран", fixN: "Жийргээр тэгшлэх", repN: "Зам солих", checks: [num("wear", "Замын элэгдэл", "мм", 1, [0, 4], [0, 8], "Шугам, щуп", { d: 1 })] },
    { k: "sgear", n: "Эргэх шүдэт титэм", ru: "зубчатый венец поворота", dir: [0, 0.6, 11.0],
      info: "Доод рамын захад бэхлэгдсэн гадна шүдтэй том титэм: эргэх шүдэнцрүүд түүнийг дагуулан алхаж тавцанг эргүүлнэ.",
      tool: "Кран", fit: "Сегментийн боолтыг загалмай дарааллаар", repN: "Титэм (сегмент) солих", checks: [num("tooth", "Шүдний элэгдэл (хуваах тойрогт)", "мм", 0.8, [0, 3], null, "Шүдний хэмжигч", { d: 1 })] },
  ];
}
function partsC() {
  return [
    { k: "base", fixed: true, n: "Эргэх тавцан, машины байр", ru: "поворотная платформа и машинное отделение",
      info: "Тавцан, машины байр, өргөх хүрд, доод хэсэг угсарсан хэвээр. Ажлын тоноглолыг (A-хүрээнээс шүд хүртэл) зөв дарааллаар задлана.",
      checks: [num("foot", "Сумын өсгий хурууны завсар", "мм", 1.2, [0.5, 2.5], [0.5, 4], "Щуп", { d: 1, fixN: "Втулка солих" })] },
    { k: "loto", op: true, n: "Тэжээлийг таслах, LOTO", nb: "LOTO-г авч, тэжээл өгөх", dep: ["crowd", "trip"],
      info: "Түрэх ба хаалга нээх моторын хэлхээг тасалж, цоож, шошго тавина; өргөх, түрэх тоормосыг хаагдсан эсэхийг шалгана.", tool: { s: "Цоож, шошго, хүчдэл заагч", b: "Шалгах самбар" },
      fixN: "Тохируулах", checks: [go("dig", "Ухах мөчлөгийн туршилт (сул)", "Удирдлагын дэлгэц", { fix: true, on: "build" })] },
    { k: "rest", op: true, n: "Шанагыг тулгуур дээр тавьж, олсыг сулруулах", nb: "Олсыг татаж, тулгуурыг авах",
      dep: ["rope1", "rope2", "dipper", "door", "bail", "tooth1", "tooth2", "tooth3", "tooth4", "tooth5", "tooth6", "tooth7", "tooth8"],
      info: "Шанагыг тэгш газарт модон дэр дээр тавьж, өргөх олсыг сулруулна. Шүд, хаалга, олс солихдоо шанага өлгөөтэй байхад ойртохгүй.",
      tool: "Модон дэр, дохиологч", fixN: "Хязгаарлагч тохируулах", checks: [go("lim", "Өргөх, түрэх хязгаарлагчийн тохиргоо", "Удирдлагын дэлгэц", { fix: true, on: "build" })] },
    { k: "crib", op: true, n: "Сумыг тулгуур цамхгаар бэхлэх", nb: "Сумын тулгуур цамхгийг авах", dep: ["pend1", "pend2", "boom"],
      info: "Тулгуур олсыг салгахаас өмнө сумын доор тулгуур цамхаг тавьж ачааллыг шилжүүлнэ. Сумыг краноор барьсан байна.", tool: "Тулгуур цамхаг, том кран",
      fixN: "Олсыг тэгшлэх", checks: [num("eq", "Хоёр тулгуур олсны татлагын зөрүү", "%", 2, [0, 5], [0, 10], "Хэвжилт хэмжигч", { on: "build", d: 1 })] },
    { k: "aframe", n: "A-хүрээ (gantry)", ru: "двуногая стойка (А-рама)", crit: true, dir: [-2.0, 4.5, 0],
      info: "Тавцан дээр суусан урд ба хойд хөлтэй хүрээ: оройн тэнцүүлэгчид тулгуур олс холбогдож, сумын жинг тавцанд дамжуулна.",
      tool: "Том кран", checks: [ndt("crack", "Хөл, оройн гагнаасны ан цав", "Соронзон нунтгийн НК")] },
    ...[1, 2].map((i) => ({ k: "pend" + i, cls: "pend", crit: true, n: "Тулгуур олс " + i, ru: "подвесные канаты стрелы", dep: ["boom", "aframe"], dir: [0, 3.4, (i === 1 ? 1 : -1) * 2.2],
      info: "Тогтмол урттай хос ган олс (гутал, хуруутай): сумын үзүүрийг A-хүрээний оройд өлгөж барина. Суналт, гутлын ан цавыг хянана.",
      repN: "Олс солих", checks: [num("len", "Олсны суналт (тэмдэг хооронд)", "%", 0.08, [0, 0.25], null, "Хэмжих тууз", { d: 2 }), ndt("sock", "Гутлын (socket) ан цав", "Соронзон нунтгийн НК")] })),
    { k: "boom", n: "Сум", ru: "стрела", crit: true, dir: [3.0, 2.0, 0],
      info: "Хайрцаг огтлолтой гагнасан сум (≈20 м): өсгий хуруугаар тавцанд, үзүүрээрээ тулгуур олсонд барина. Дунд хэсэгт шипперийн гол, оройд дугуй суурилна.",
      tool: { s: "Хоёр кран, тулгуур цамхаг", b: "Хоёр кран" }, fit: "Өсгий хурууг тослож, түгжинэ", fixN: "Гагнаж засах",
      checks: [ndt("crack", "Гагнаасны ан цав (хэт авиан)", "Хэт авианы НК"), num("str", "Хажуугийн муруйлт", "мм", 6, [0, 15], [0, 30], "Лазер, утас", { d: 0 })] },
    { k: "sheave", n: "Сумын үзүүрийн дугуй (2)", ru: "головные блоки стрелы", dep: ["boom"], dir: [2.4, 2.4, 0],
      info: "Сумын оройн хос ховилтой дугуй: өргөх олсыг шанага руу чиглүүлнэ. Ховилын хэлбэр олстой тохирох ёстой — элэгдсэн ховил олсыг хурдан гэмтээнэ.",
      fixN: "Ховилыг зүсэж засах", repN: "Дугуй солих",
      checks: [num("gr", "Ховилын элэгдэл (шаблоноос)", "мм", 1, [0, 3], [0, 6], "Ховилын шаблон", { d: 1 }), num("brg", "Холхивчийн радиаль люфт", "мм", 0.3, [0, 0.8], [0, 1.5], "Индикатор", { d: 2 })] },
    { k: "shipper", n: "Шипперийн гол, түрэх шүдэнцэр", ru: "напорный вал с шестернями", dep: ["boom"], dir: [0, 0, 3.6],
      info: "Сумын дундуур хөндлөн гарсан гол: хоёр үзүүрийн шүдэнцэр бариулын шүдэт рейкийг хазаж түрэх хүчийг дамжуулна; эмээл блок үүн дээр эргэнэ.",
      fixN: "Втулка солих", checks: [num("bush", "Голын втулкийн завсар", "мм", 1.0, [0.5, 2.0], [0.5, 3.5], "Щуп", { d: 1 })] },
    { k: "saddle", n: "Эмээл блок (2)", ru: "седловые подшипники", dep: ["shipper"], dir: [0, 1.0, 3.0],
      info: "Шипперийн голын хоёр үзүүрт эргэх эмээл: бариулын хоолойг тэврэн чиглүүлж, рейк ба шүдэнцрийн хазалтыг барина. Дотор жийргэвч солигдоно.",
      fixN: "Жийргэвч солих", checks: [num("liner", "Жийргэвчийн (liner) зузаан", "мм", 25, [15, null], [8, null], "Штангенциркуль", { d: 0 })] },
    { k: "crowd", n: "Түрэх механизм (мотор, редуктор)", ru: "напорный механизм", dep: ["shipper"], dir: [-1.2, 2.6, 0],
      info: "Сумын дээр суурилсан AC мотор, бүсэн дамжуулга ба редуктор: шипперийн голыг эргүүлж бариулыг урагш түрж, хойш татна.",
      tool: "Кран", checks: [IR(), num("belt", "Бүсний хазайлт (татлага)", "мм", 12, [8, 16], [5, 22], "Татлага хэмжигч", { d: 0, fixN: "Татлага тохируулах" })] },
    { k: "handle", n: "Бариул (хос хоолой)", ru: "рукоять ковша", dep: ["saddle"], dir: [2.4, 2.2, 0],
      info: "Сумыг хоёр талаас нь тэврэх хос хоолой бариул: доод талын шүдэт рейкээр түрэх хүчийг авч шанагыг нүүрэнд түлхэнэ.",
      tool: { s: "Хоёр кран", b: "Хоёр кран" }, fixN: "Рейкийг наплавка", checks: [ndt("crack", "Хоолой ба холбоосын ан цав", "Хэт авианы НК"), num("rack", "Рейкийн шүдний элэгдэл", "мм", 1, [0, 4],
        [0, 8], "Шүдний хэмжигч", { d: 1 })] },
    { k: "trip", n: "Хаалга нээх механизм", ru: "механизм открывания днища", dep: ["handle", "door"], dir: [0.8, 1.6, 0],
      info: "Бариул дээрх жижиг мотор ба ороох хүрд: олсоор хаалганы түгжээг татаж ачааг буулгана.", fixN: "Тохируулах",
      checks: [go("trip", "Хаалга нээх туршилт", "Удирдлагын дэлгэц", { fix: true, on: "build" })] },
    { k: "dipper", n: "Шанага", ru: "ковш", dep: ["handle"], dir: [3.4, 0, 0],
      info: "Цутгамал хошуу, элэгдлийн хавтантай гагнасан хайрцаг (≈47 м³, сургалтын): урд ам нь нүүрийг огтолж, ёроолын хаалгаар ачааг суллана.",
      tool: { s: "Кран, тулгуур", b: "Кран" }, fixN: "Наплавка, элэгдлийн хавтан", checks: [num("lip", "Хошууны (lip) зузаан", "мм", 280, [240, null], [215, null], "Хэт авианы зузаан хэмжигч", { d: 0 }),
        ndt("crack", "Хошуу, хажуугийн ан цав", "Соронзон нунтгийн НК")] },
    { k: "bail", n: "Олсны тэнцүүлэгч, bail", ru: "дужка ковша с уравнительным блоком", dep: ["dipper"], dir: [1.6, 2.4, 0],
      info: "Шанагын хажуугаас өргөх олсонд холбогдох U хэлбэрийн бариул ба тэнцүүлэгч: хоёр олсны ачааллыг тэнцүүлнэ.",
      repN: "Хуруу солих", checks: [num("pin", "Bail-ийн хурууны диаметр", "мм", 180, [176, null], null, "Микрометр", { d: 1 })] },
    ...[1, 2].map((i) => ({ k: "rope" + i, cls: "rope", crit: true, n: "Өргөх олс " + i, ru: "подъёмный канат", dep: ["sheave", "bail"], dir: [0, 0, (i === 1 ? 1 : -1) * 3.2],
      info: "Ø89 мм (сургалтын) ган олс: хүрднээс сумын дугуйгаар дамжин шанагыг өргөнө. Диаметрийн багасалт, тасарсан утсыг хэмжинэ; засварлахгүй — солино.",
      tool: { s: "Олс татагч, кран", b: "Шинэ олсны ороомог, олс татагч" }, fit: "Хүрдэнд дор хаяж 3 ороо үлдэнэ", repN: "Олс солих",
      checks: [num("dia", "Олсны диаметр", "мм", 89, [86.3, null], null, "Олсны штангенциркуль", { d: 1 }), num("bw", "Тасарсан утас (6d урт дээр)", "ш", 1, [0, 5], null, "Нүдэн үзлэг", { d: 0 })] })),
    { k: "door", n: "Ёроолын хаалга", ru: "днище ковша", dep: ["dipper"], dir: [0, -0.2, 5.0],
      info: "Шанагын ёроолын нугастай хаалга: түгжээгээр хаагдаж, түгжээг татахад өөрийн жингээр нээгдэнэ; сааруулагч цохилтыг зөөлрүүлнэ.",
      fixN: "Нугасны втулка солих", checks: [num("hinge", "Нугасны хурууны завсар", "мм", 2, [0, 5], [0, 9], "Щуп", { d: 1 })] },
    ...[1, 2, 3, 4, 5, 6, 7, 8].map((i) => ({ k: "tooth" + i, cls: "tooth", n: "Шүд " + i, ru: "зуб ковша", dep: ["dipper"], dir: [2.0, -0.2, 0],
      info: "Хошууны адаптерт хуруугаар суусан солигддог шүд: нүүрийг эхэлж огтолно. Үлдэгдэл урт нормоос богиносвол солино.", tool: "Хуруу шахагч, алх",
      repN: "Шүд солих", checks: [num("len", "Шүдний үлдэгдэл урт", "мм", 520, [380, null], null, "Шугам", { d: 0 })] })),
  ];
}
function partsD() {
  const two = (k, cls, n, ru, info, dep, dir, ch, o = {}) => [1, 2].map((i) => Object.assign({ k: k + i, cls, n: n + " " + i, ru, info, dep: dep(i), dir: dir(i), checks: ch() }, o));
  return [
    { k: "base", fixed: true, n: "Машины байр (зүсэлттэй)", ru: "машинное отделение (в разрезе)",
      info: "Тавцан, ханын хүрээ, байрны дамжуургын кран. Сургалтын загварт баруун ханыг авч өргөх механизм, компрессор, тосолгооны станцыг харуулав.",
      checks: [go("seal", "Байрны битүүмжлэл, даралтжуулах сэнс", "Нүдэн үзлэг, даралт хэмжигч", { fix: true, fixN: "Битүүмжлэх" })] },
    { k: "loto", op: true, n: "Тэжээлийг таслах, LOTO, агаарыг гаргах", nb: "LOTO-г авч, тэжээл өгөх", dep: ["hmot1", "hmot2", "hbrk1", "hbrk2", "comp", "atank", "lube"],
      info: "Өргөх хувиргагч, компрессорыг тасалж цоож, шошго тавина. Шанага газар дээр, олс сул байх ёстой; агаарын савны хавхлагыг нээж даралтыг 0 бар хүртэл гаргана.",
      tool: { s: "Цоож, шошго, хүчдэл заагч", b: "Шалгах самбар" },
      fixN: "Тохируулах", checks: [go("hoist", "Өргөх туршилт (сул, ачаатай)", "Удирдлагын дэлгэц", { fix: true, on: "build" })] },
    { k: "unsp", op: true, n: "Өргөх олсыг хүрднээс суллах", nb: "Олсыг хүрдэнд ороож бэхлэх", dep: ["drum"],
      info: "Олсны үзүүрийн хавчаарыг сулруулж олсыг хүрднээс газар руу аажуу тайлна. Хүрдийг салгахын өмнө олс бүрэн чөлөөлөгдсөн байна.", tool: "Олс татагч, хавчаарын түлхүүр" },
    { k: "crane", op: true, n: "Байрны кран, дүүжлүүр бэлтгэх", nb: "Краныг зогсоолд тавих", dep: ["drum", "hgear", "hmot1", "hmot2"],
      info: "Байрны дамжуургын кранд дүүжлүүр зүүж, даацыг шалгана. Хүрд, редуктор, моторыг зөвхөн кранаар, дохиологчтой өргөнө.", tool: "Байрны кран, дүүжлүүр" },
    { k: "roof", n: "Байрны дээврийн хавтан", ru: "крыша машинного отделения", dep: ["drum", "hgear"], dir: [0, 3.2, 0],
      info: "Боолтоор бэхлэгдсэн дээврийн хавтан ба даралтжуулах шүүлтүүр: хүрд, редукторыг дээшээ гаргахад авна.",
      tool: "Кран", fixN: "Битүүмжлэгч солих", checks: [go("seal", "Хавтангийн битүүмжлэл", "Нүдэн үзлэг", { fix: true })] },
    { k: "drum", n: "Өргөх хүрд", ru: "подъёмный барабан", crit: true, dep: ["hgear"], dir: [0, 2.6, 2.6],
      info: "Ховилтой ган хүрд ба том шүдэт титэм: хоёр өргөх олсыг ороож шанагыг өргөнө. Ховилын элэгдэл, гагнаасыг шалгана.",
      tool: "Байрны кран", fixN: "Ховилыг засах", checks: [num("groove", "Ховилын элэгдэл", "мм", 1, [0, 3], [0, 6], "Ховилын шаблон", { d: 1 }), ndt("crack", "Хүрд, титмийн ан цав", "Соронзон нунтгийн НК")] },
    { k: "hgear", n: "Өргөх редуктор", ru: "редуктор подъёма", dir: [0, 2.2, -1.2],
      info: "Хоёр шатлалт араат дамжуулгын их бие: моторын эргэлтийг бууруулж хүрдний титэмд дамжуулна. Люфт ба тосны шинжилгээг хянана.",
      tool: "Байрны кран", fixN: "Тохируулах", checks: [num("bl", "Арааны люфт", "мм", 1.2, [0.8, 2.0], [0.8, 3.0], "Индикатор", { d: 1 }), FE()] },
    ...two("hmot", "hmot", "Өргөх мотор", "двигатель подъёма", "AC мотор: хоёулаа нэг редукторыг хөтөлнө. Тусгаарлагч, холхивчийн чичиргээг хэмжинэ.", () => ["hgear"],
      (i) => [0, 1.8, i === 1 ? -1.6 : 1.6], () => [IR(), VIB()], { tool: "Байрны кран" }),
    ...two("hbrk", "hbrk", "Өргөх тоормос", "тормоз подъёма", "Моторын гадна үзүүрийн пүршит дисктэй тоормос: шанагыг өлгөөтэй барина. Наалт ба барих моментыг шалгана.", (i) => ["hmot" + i],
      (i) => [0, 1.2, i === 1 ? -1.4 : 1.4], () => [num("lin", "Наалтын зузаан", "мм", 14, [8, null], null, "Штангенциркуль", { d: 1, repN: "Наалт солих" }), num("hold", "Барих моментын туршилт (нэрлэснээс)",
        "%", 160, [130, null], [110, null], "Туршилтын горим", { on: "build", d: 0, fixN: "Пүрш тохируулах" })], { crit: true }),
    { k: "comp", n: "Агаарын компрессор", ru: "воздушный компрессор", dir: [0.8, 1.2, 2.2],
      info: "Цахилгаан моторт компрессор: тоормос, тосолгоо, дуут дохионы шахсан агаарыг үйлдвэрлэнэ.",
      fixN: "Хавхлага тохируулах", checks: [num("p", "Ажлын даралт", "бар", 8.3, [7.6, 9.0], [7.0, 9.6], "Манометр", { d: 1 })] },
    { k: "atank", n: "Агаарын сав (2)", ru: "воздушные ресиверы", dep: ["comp"], dir: [1.0, 1.2, 2.8],
      info: "Шахсан агаарын хоёр сав: тоормосыг суллах агаарын нөөц. Хананы зузаан, аюулгүйн хавхлагыг тогтмол шалгана.",
      repN: "Сав солих", checks: [num("t", "Хананы зузаан", "мм", 10, [8.5, null], null, "Хэт авианы зузаан хэмжигч", { d: 1 })] },
    { k: "lube", n: "Төвлөрсөн тосолгооны станц", ru: "станция централизованной смазки", dir: [1.2, 1.4, -2.0],
      info: "Насос, тосны торх, хуваарилагч: хурууны холхивч, шүдэт титэм, рейк зэрэгт тосыг хугацаатай шахна.",
      fixN: "Шүршигч цэвэрлэх", checks: [num("p", "Шугамын даралт", "бар", 180, [140, 240], [100, 280], "Манометр", { d: 0 }), go("inj", "Тарилгын хошуу (injector)", "Нүдэн үзлэг", { fix: true })] },
    { k: "cab", n: "Операторын бүхээг", ru: "кабина оператора", crit: true, dir: [2.2, 1.6, 1.4],
      info: "Чичиргээ сааруулагч дэр дээрх битүү бүхээг: суудал, жойстик, дэлгэц, агааржуулагчтай. Шил, хамгаалах хүрээ, дуу чимээг шалгана.",
      tool: "Кран", fixN: "Шил, битүүмжлэгч солих", checks: [go("glass", "Шил, битүүмжлэл, хаалга", "Нүдэн үзлэг", { fix: true }), num("noise", "Бүхээгийн дуу чимээ", "дБА", 72, [0, 80], [0, 85],
        "Дуу хэмжигч", { on: "build", d: 0 })] },
    { k: "ladder", n: "Шат, гишгүүр", ru: "лестница доступа", dir: [-1.6, 0, 2.6],
      info: "Тавцан руу гарах налуу шат: хашлага, гишгүүр нь найдвартай бэхлэгдсэн байх ёстой. 3 цэгийн барилтаар өгсөнө.", fixN: "Засварлах",
      checks: [go("rail", "Хашлага, гишгүүр, бэхэлгээ", "Нүдэн үзлэг", { fix: true })] },
  ];
}
function partsE() {
  const inv = (k, n, dep, dz) => ({ k, n, ru: "инвертор привода", dep, dir: [2.6, 0.4, dz], info: "IGBT модульт инвертер: DC шингээс мотор бүрийн хурд, моментыг давтамжаар удирдана. Чадлын модуль, хөргөлтийг шалгана.",
    fixN: "Модуль солих", checks: [go("igbt", "Чадлын модулийн туршилт (диодын тест)", "Мультиметр, шалгах программ", { fix: true })] });
  return [
    { k: "base", fixed: true, n: "Машин (цахилгаангүй)", ru: "экскаватор без электрооборудования",
      info: "Цахилгаан тоноглолыг салгасан экскаватор: моторууд байрандаа (өөр ажлын байрт задлагдана), кабелийн суваг, тавиур үлдэнэ.",
      checks: [go("cable", "Кабелийн суваг, тавиур, бэхэлгээ", "Нүдэн үзлэг", { fix: true, fixN: "Бэхлэх" })] },
    { k: "sub", op: true, n: "Дэд станцад таслах, LOTO", nb: "LOTO-г авч, хүчдэл өгөх", dep: ["tcable", "coupler", "test"],
      info: "Хээрийн дэд станцын таслуурыг тасалж, газардуулгын салаа тавин цоож, шошго өлгөнө. Кабелийн залгуурыг зөвхөн үүний дараа салгана.",
      tool: { s: "Цоож, шошго, газардуулгын салаа", b: "Цоож авах зөвшөөрөл" }, fixN: "Хамгаалалт тохируулах",
      checks: [go("ir", "Хүчдэл өгөхийн өмнөх тусгаарлагчийн хяналт", "Газардуулгын хяналтын реле", { fix: true, on: "build" })] },
    { k: "test", op: true, n: "Хүчдэлгүйг шалгаж, газардуулах", nb: "Газардуулгыг авах", dep: ["hvcab", "mtrans", "atrans", "coll", "gnd", "lights", "dis"],
      info: "Өндөр хүчдэлийн заагчаар гурван фазад хүчдэлгүйг шалгаж, газардуулгын утсыг холбоно. Тусгаарлагч бээлий, нүүрний хаалт өмсөнө.", tool: "ӨХ заагч, газардуулгын утас, бээлий" },
    { k: "dis", op: true, n: "DC шинийг цэнэггүйжүүлэх", nb: "Цэнэггүйжүүлэгчийг авах", dep: ["afe", "dcbus", "invh", "invc", "invs", "invp", "plc"],
      info: "Конденсаторын цэнэг гарахыг хүлээж (≥ 5 мин), DC шинд 0 В болохыг хэмжиж, цэнэггүйжүүлэх саваа холбоно.", tool: "Цэнэггүйжүүлэх саваа, хүчдэл заагч 1 кВ" },
    { k: "tcable", n: "Өндөр хүчдэлийн чирэх кабель", ru: "гибкий высоковольтный кабель", crit: true, dep: ["coupler"], dir: [0, 0.6, -4.0],
      info: "Дэд станцаас экскаватор хүртэл газраар чирэгдэх 3 фаз + газардуулга + хяналтын судалтай уян кабель. Бүрээсний гэмтэл үхлийн аюултай.",
      tool: "Кабель өргөгч дэгээ, бээлий", fixN: "Муфтаар засах", repN: "Кабель солих",
      checks: [num("ir", "Тусгаарлагчийн эсэргүүцэл (5 кВ)", "МОм", 2000, [500, null], [100, null], "Мегомметр 5 кВ", { d: 0 }), go("jacket", "Гадна бүрээс, механик гэмтэл", "Нүдэн үзлэг", { fix: true })] },
    { k: "coupler", n: "Кабелийн залгуур, оруулга", ru: "кабельная муфта-соединитель", dep: [], dir: [-2.6, 0.6, 0],
      info: "Доод рамын ард кабелийг залгах хайрцаг: пилот контакт нь залгуур бүрэн суугаагүй үед тэжээлийг таслана.", fixN: "Контакт цэвэрлэх",
      checks: [go("pins", "Контакт, пилот контакт", "Нүдэн үзлэг", { fix: true }), num("rc", "Контактын эсэргүүцэл", "мкОм", 50, [0, 150], [0, 300], "Микроомметр", { d: 0 })] },
    { k: "coll", n: "Цагираган коллектор", ru: "кольцевой токосъёмник", dep: [], dir: [0, 2.2, 2.4],
      info: "Төв тэнхлэг дээрх зэс цагираг ба сойз: тавцан эргэх үед доод рамаас ӨХ, газардуулга, хяналтын хэлхээг тасралтгүй дамжуулна.", repN: "Сойз солих",
      checks: [num("brush", "Сойзны урт", "мм", 30, [15, null], [8, null], "Штангенциркуль", { d: 0, fixN: "Сойз солих" }), num("ir", "Цагиргийн тусгаарлагч", "МОм", 1000, [200, null], [50, null], "Мегомметр 5 кВ",
        { d: 0, fixN: "Цэвэрлэж хатаах" })] },
    { k: "gnd", n: "Газардуулгын шин, хяналтын реле", ru: "шина заземления и реле контроля", dep: [], dir: [1.0, 0.8, -1.6],
      info: "Их биеийг кабелийн газардуулгын судалтай холбох зэс шин ба газардуулгын хяналтын реле: тасарвал тэжээлийг автоматаар таслана.", fixN: "Холболт чангалах",
      checks: [num("rg", "Их бие — газардуулгын судлын эсэргүүцэл", "Ом", 0.3, [0, 1.0], [0, 2.0], "Микроомметр", { d: 2 })] },
    { k: "hvcab", n: "Өндөр хүчдэлийн шүүгээ", ru: "шкаф высокого напряжения", crit: true, dep: ["coll", "gnd"], dir: [2.8, 0.4, -1.0],
      info: "Вакуум таслуур, салгуур, хамгаалалтын реле: газардуулгын алдаа, хэт гүйдэлд тэжээлийг таслана. Хаалга нь түгжээтэй.", repN: "Таслуур солих",
      checks: [num("vac", "Вакуум камерын контактын элэгдэл", "мм", 0.5, [0, 2.0], null, "Элэгдлийн тэмдэг", { d: 1 }), go("gfr", "Газардуулгын хамгаалалтын туршилт", "Туршилтын төхөөрөмж",
        { fix: true, on: "build", fixN: "Реле тохируулах" })] },
    { k: "mtrans", n: "Гол трансформатор", ru: "главный трансформатор", dep: ["hvcab"], dir: [2.6, 0.6, -2.0],
      info: "Хуурай төрлийн гол трансформатор: дэд станцын 6–7 кВ хүчдэлийг хувиргагчийн хүчдэлд бууруулна. Ороомгийн тусгаарлагч, температурыг хянана.",
      tool: "Кран", fixN: "Цэвэрлэж хатаах", checks: [num("ir", "Ороомгийн тусгаарлагч", "МОм", 1500, [300, null], [100, null], "Мегомметр 5 кВ", { d: 0 }), num("temp", "Ороомгийн температур (ачаалалтай)", "°C",
        95, [0, 130], [0, 155], "Дулааны мэдрэгч", { d: 0 })] },
    { k: "atrans", n: "Туслах трансформатор", ru: "трансформатор собственных нужд", dep: ["hvcab"], dir: [2.4, 0.4, -0.6],
      info: "Компрессор, тосолгоо, агааржуулалт, гэрэлтүүлгийн 400/230 В хүчдэлийг өгнө.", fixN: "Салаа тохируулах",
      checks: [num("u", "Хоёрдогч шугамын хүчдэл", "В", 400, [380, 420], [360, 440], "Мультиметр", { on: "build", d: 0 })] },
    { k: "afe", n: "Идэвхтэй шулуутгагч (AFE)", ru: "активный выпрямитель", dep: ["mtrans"], dir: [2.6, 0.4, -0.8],
      info: "Хувьсах гүйдлийг DC шинд шулуутгана; сааруулах үед моторын эрчим хүчийг сүлжээнд буцаана (рекуперац).", fixN: "Модуль солих",
      checks: [go("igbt", "Чадлын модулийн туршилт", "Мультиметр, шалгах программ", { fix: true })] },
    { k: "dcbus", n: "DC шин, конденсатор", ru: "звено постоянного тока", dep: ["afe"], dir: [2.6, 0.6, -0.4],
      info: "Шулуутгагч ба инвертерүүдийг холбох тогтмол гүйдлийн шин, шүүх конденсаторын батерей. Тасалсны дараа ч цэнэг үлддэг — аюултай.", repN: "Конденсатор солих",
      checks: [num("c", "Багтаамж (нэрлэснээс)", "%", 100, [92, null], null, "LCR хэмжигч", { d: 0 })] },
    inv("invh", "Инвертер — өргөх", ["dcbus"], 0), inv("invc", "Инвертер — түрэх", ["invh"], 0.4), inv("invs", "Инвертер — эргүүлэх", ["invc"], 0.8), inv("invp", "Инвертер — явах", ["invs"], 1.2),
    { k: "plc", n: "Удирдлагын шүүгээ (PLC)", ru: "шкаф управления (ПЛК)", dep: ["invp"], dir: [2.6, 0.6, 1.6],
      info: "Программчлагдах хянагч, оролт/гаралтын модуль, холбооны сүлжээ: жойстикийн командыг хувиргагчуудад дамжуулж, хамгаалалтыг хянана.", fixN: "Модуль солих",
      checks: [go("io", "Оролт/гаралтын тест", "Шалгах программ", { fix: true, on: "build" })] },
    { k: "lights", n: "Гэрэлтүүлэг", ru: "освещение", dep: ["atrans"], dir: [0, 2.0, 0],
      info: "Байр, тавцан, сум, бүхээгийн гэрэлтүүлэгчид: шөнийн ээлжид шанага, автосамосвал, шатыг гэрэлтүүлнэ.", fixN: "Чийдэн солих",
      checks: [go("lamp", "Гэрэл бүрийн ажиллагаа", "Нүдэн үзлэг", { fix: true, on: "build" })] },
  ];
}

/* ======================= лаборатори ======================= */
function lab(X, mode) {
  const S0 = SPEC[mode];
  const SG = window.SGPro, KA = window.SGProAsm;
  if (!SG || !SG.view || !KA) throw new Error("3D үзүүлэгч ачаалагдсангүй");
  const TITLE = "Цахилгаан олсон экскаватор " + S0.n + ": задлах, угсрах";
  const V = SG.view(X, { title: TITLE, bg: ["#c9b48f", "#5b4a35"], pattern: SG.pattern && SG.pattern.blueprint });
  const T = V.THREE, K = kit(V), MT = mats(V);
  const SK = shoeKit(K);
  const belt = (s) => V.inst(SK.geo, MT.cast, SK.mats(s * CZ));
  const labels = [];
  const label = (text, parent, pos, o = {}) => { const a = new T.Object3D(); a.position.set(pos[0], pos[1], pos[2]); parent.add(a); const l = V.label(text, a, Object.assign({ group: "wl", size: 0.3,
    off: [0, 1.2, 0] }, o)); labels.push(l); return l; };
  const labelW = (text, obj, w, o) => { obj.updateMatrixWorld(true); const p = obj.worldToLocal(new T.Vector3(w[0], w[1], w[2])); return label(text, obj, [p.x, p.y, p.z], o); };
  const pick0 = (g) => { g.traverse((m) => { m.userData.noPick = true; }); return g; };
  const part = (name, fill, extra) => { const b = new K.Bag(); fill(b); return K.grp(b, name, extra); };
  const clone = (o, dx, dz) => { const c = o.clone(); c.position.x += dx; if (dz != null) c.position.z += dz; return c; };
  /* ---- суурь = COMP-ийн бүрэлдэхүүн (skip-д ороогүй; o.only — шүүлт, o.closed — дотор талгүй). Бүрэлдэхүүнийг «аль ажлын байрын эд анги вэ» (SKIP), дотор тал (INTERIOR), доод хэсэг (LOWER)-ээр нь
     блок болгож, блок бүрийн геометрийг нэг удаа нэгтгээд ажлын байр хооронд хуваалцана (машиныг 5 удаа биш ≈2 удаа барина).
     o-оос хамаардаг бүрэлдэхүүн (v) — хувилбар бүрээр тусдаа блок. Том эд анги (SOLO) — дангаараа блок: эд ангийн өөрийнх нь геометр бусад
     ажлын байрын суурьтай нэг байна (давхардахгүй). Кэшийн түлхүүр = блок дахь бүрэлдэхүүний жагсаалт ---- */
  const SKIP = {
    A: ["cfR", "tumR", "idlR", "pgR", "pmR", "pbR", ...LRX.map((_, i) => "rolR" + i)],
    B: ["sgear", "rail", "rcirc", "pintle", "hook1", "hook2", "hook3", "hook4", "smot1", "smot2", "smot3", "sbrk1", "sbrk2", "sbrk3", "sgc1", "sgc2", "sgc3"],
    C: ["aframe", "pend1", "pend2", "boom", "sheave", "shipper", "saddle", "crowd", "handle", "trip", "dipper", "door", "bail", "rope1", "rope2",
      ...[1, 2, 3, 4, 5, 6, 7, 8].map((i) => "tooth" + i)],
    D: ["roof", "drum", "hgear", "hmot1", "hmot2", "hbrk1", "hbrk2", "comp", "atank", "lube", "cab", "ladder", "rope1", "rope2"],
    E: ["coupler", "tcable", "coll", "hvcab", "mtrans", "atrans", "afe", "dcbus", "invh", "invc", "invs", "invp", "plc", "gnd", "lights"],
  };
  const SOLO = new Set(["drum", "boom", "roof", "rope1", "rope2", "rcirc", "cab", "sheave", "lights", "cfR", "sgear", "pmR", "crowd", "comp", "coll", "mtrans",
    "hmot1", "hmot2", "handle", "aframe", "lube"]);
  const CF = new Map(COMP.C.map(([k, f, v]) => [k, [f, v]]));
  const BKEY = new Map(COMP.C.map(([k, , v]) => [k, v || SOLO.has(k) ? "v:" + k
    : Object.keys(SKIP).filter((sc) => SKIP[sc].includes(k)).join("") + "|" + (INTERIOR.has(k) ? "i" : "") + (COMP.LOWER.has(k) ? "l" : "")]));
  const GC = new Map();
  const shared = (key, fill) => { let L = GC.get(key); if (!L) { const b = new K.Bag(); fill(b); L = b.list(); GC.set(key, L); } return L.map(([geo, mt]) => new T.Mesh(geo, mt)); };
  // skip-д ороогүй, o.only-д тэнцсэн (o.closed бол дотор талгүй) бүрэлдэхүүн — хуваалцсан геометртэй Mesh-үүд
  function machineMeshes(skip, o = {}) {
    const B = new Map(), out = [];
    for (const [k, f, v] of COMP.C) {
      if (skip.has(k) || (o.only && !o.only(k)) || (o.closed && INTERIOR.has(k))) continue;
      const bk = BKEY.get(k); let e = B.get(bk); if (!e) B.set(bk, (e = { ks: [], fs: [] }));
      e.ks.push(v ? k + ":" + v(o) : k); e.fs.push(f);
    }
    for (const e of B.values()) out.push(...shared(e.ks.join(","), (b) => { for (const f of e.fs) f(K, MT, b, o); }));
    return out;
  }
  const basePart = (name, skip, o, extra = []) => K.grp(null, name, [...machineMeshes(skip, o), ...extra]);
  // нэг бүрэлдэхүүний Mesh-үүд (суурийн блоктой ижил түлхүүр) ба түүнээс бүрдэх эд анги
  const compMeshes = (k, o = {}) => { const [f, v] = CF.get(k); return shared(v ? k + ":" + v(o) : k, (b) => f(K, MT, b, o)); };
  const cpart = (name, k) => K.grp(null, name, compMeshes(k));
  const XRI = [];
  const interior = (sc, base, skip) => { const g = new T.Group(); for (const m of machineMeshes(skip, { only: (k) => INTERIOR.has(k) })) g.add(m);
    base.updateMatrixWorld(true); g.position.copy(base.position).negate(); g.visible = false; g.traverse((m) => { m.userData.noGhost = true; m.userData.noBounds = true; }); base.add(g); XRI.push({ sc, g }); };
  const viz = (fill, p = [0, 0, 0]) => { const b = new K.Bag(); fill(b); const g = new T.Group(); b.bake(g); g.position.set(p[0], p[1], p[2]); g.visible = false; return pick0(g); };
  // хэлбэр хувирдаг эд анги: TILT — суусан үед налуу, салгасан үед хэвтээ; SWAP — суусан/салгасан үеийн хэлбэр
  const TILT = [], SWAP = [], FLOW = [], OPV = {};
  const tiltPart = (sc, k, hinge, ang) => {
    const inner = new T.Group(); for (const m of compMeshes(k)) inner.add(m);
    inner.position.set(-hinge[0], -hinge[1], -hinge[2]);
    const rot0 = new T.Group(); rot0.rotation.z = -ang; rot0.add(inner);
    const piv = new T.Group(); piv.position.set(hinge[0], hinge[1], hinge[2]); piv.add(rot0);
    const o = K.grp(null, k, [piv]), t = { sc, k, piv, ang, cur: 0 }; TILT.push(t);
    GF[sc + "." + k] = () => ghostGeo(o, inner, () => { piv.rotation.z = ang; }, () => { piv.rotation.z = t.cur; });
    return { obj: o, inner };
  };
  const swapPart = (sc, k, fillOff) => {
    const on = new T.Group(), off = new T.Group(), b2 = new K.Bag(); fillOff(b2); b2.bake(off); for (const m of compMeshes(k)) on.add(m);
    off.traverse((m) => { m.userData.noGhost = true; });
    on.visible = false; const o = K.grp(null, k, [on, off]); SWAP.push({ sc, k, on, off });
    GF[sc + "." + k] = () => ghostGeo(o, on, () => {}, () => {}); return o;
  };
  // угсрах дасгалын сүнс (суух байр): asm сүнсийг харагдаж буй (салгасан) хэлбэрээс барьдаг тул суусан хэлбэрээр нь сольно
  const GF = {}, _mi = new T.Matrix4();
  function ghostGeo(o, root, set, back) {
    set(); o.updateMatrixWorld(true); _mi.copy(o.matrixWorld).invert(); const gs = [];
    root.traverse((m) => { if (!m.isMesh || !m.geometry || m.userData.noGhost) return; const h = new T.BufferGeometry(); h.setAttribute("position", m.geometry.attributes.position.clone());
      if (m.geometry.attributes.normal) h.setAttribute("normal", m.geometry.attributes.normal.clone()); if (m.geometry.index) h.setIndex(m.geometry.index.clone());
      h.applyMatrix4(new T.Matrix4().multiplyMatrices(_mi, m.matrixWorld)); gs.push(h); });
    back(); o.updateMatrixWorld(true);
    let geo = null; try { if (gs.length) geo = V.merge(gs); } catch (err) { console.error(err); } gs.forEach((x) => x.dispose()); return geo;
  }
  function fixGhosts() {
    const g = A.group(); if (!g) return;
    for (const m of g.children) {
      const k = m.userData && m.userData.asmGhost; if (k == null || m.userData._gv) continue;
      const f = GF[A.scope + "." + k]; if (!f) continue;
      const geo = f(); if (geo) { m.geometry.dispose(); m.geometry = geo; } m.userData._gv = 1;
    }
  }
  // ажилбарын дүрслэл
  const tagViz = (p) => viz((b) => {
    b.add(MT.yel, K.cyl(0.05, 0.05, 1.6, 8).translate(0, 0.8, 0)); b.add(MT.dark, K.box(0.5, 0.06, 0.5).translate(0, 0.03, 0));
    b.add(MT.red, K.box(0.7, 0.5, 0.04).translate(0, 1.4, 0)); b.add(MT.white, K.box(0.62, 0.12, 0.045).translate(0, 1.4, 0));
    b.add(MT.yel, K.rbox(0.16, 0.2, 0.08, 0.03).translate(0, 1.0, 0.05)); b.add(MT.steel, K.torus(0.06, 0.015, 6, 12, Math.PI).translate(0, 1.12, 0.05));
  }, p);
  const cribViz = (P, h, w = 1.2) => viz((b) => { for (const p of P) for (let i = 0; i * 0.2 < h; i++) { const r = i % 2 ? [0, 0, 0] : [0, Math.PI / 2, 0]; b.add(MT.wood, K.box(w, 0.19, 0.25).translate(0, 0.1 + i * 0.2,
    -w * 0.3).applyMatrix4(K.mat([0, 0, 0], r)).translate(p[0], 0, p[2])); b.add(MT.wood, K.box(w, 0.19, 0.25).translate(0, 0.1 + i * 0.2, w * 0.3).applyMatrix4(K.mat([0, 0, 0], r)).translate(p[0], 0,
    p[2])); } });
  const rise = (g, h) => (t) => { if (!g) return; g.visible = t > 0.01; g.position.y = (g.userData.y0 ?? (g.userData.y0 = g.position.y)) - (1 - t) * h; };
  const OPS = {};
  // чадлын урсгал (цэгүүд кабелийн дагуу)
  const flowObj = (paths) => {
    const P = paths.map((pts) => { const c = [0]; for (let i = 1; i < pts.length; i++) c.push(c[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]));
      return { pts, c, L: c[c.length - 1] }; });
    const SP = 0.9, N = P.reduce((a, p) => a + Math.max(2, Math.floor(p.L / SP)), 0);
    const im = new T.InstancedMesh(new T.SphereGeometry(0.11, 10, 8), MT.flow, N); im.frustumCulled = false; im.visible = false; im.userData.noPick = true; im.userData.noBounds = true; im.userData.noGhost = true;
    const m4 = new T.Matrix4(), v = new T.Vector3();
    const at = (p, s) => { let i = 1; while (i < p.c.length - 1 && p.c[i] < s) i++; const t = (s - p.c[i - 1]) / Math.max(1e-6, p.c[i] - p.c[i - 1]); const a = p.pts[i - 1], b = p.pts[i];
      return v.set(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t); };
    const upd = (ph) => { let j = 0; for (const p of P) { const n = Math.max(2, Math.floor(p.L / SP)); for (let k = 0; k < n; k++) { const s = (((k * p.L) / n + ph) % p.L + p.L) % p.L;
      const u = at(p, s); m4.makeTranslation(u.x, u.y, u.z);
      im.setMatrixAt(j++, m4); } } im.instanceMatrix.needsUpdate = true; };
    upd(0); return { im, upd, ph: 0 };
  };
  const FLOWP = () => [[[SUB[0] + 1.6, 1.4, SUB[2] + 0.4]].concat(CABLE(true).slice().reverse()).concat([[CPL[0], CPL[1], 0], [-0.6, 2.2, 0], [0, COLY + 0.3, 0]]).concat(CBL.hv)
      .concat([[LX + 0.6, DECK + 2.0, -3.85], [-5.7, DECK + 2.1, -3.85], [LX + 0.5, DECK + 2.0, lzc("afe")], [LX + 0.5, DECK + 2.0, lzc("dcbus")], [LX + 0.5, DECK + 2.0, lzc("invh")]]),
    CBL.hoist, CBL.swing, CBL.crowd, CBL.propel];
  const addFlow = (sc, g) => { const f = flowObj(FLOWP()); g.add(f.im); FLOW.push(Object.assign(f, { sc })); };

  const skipOf = (keys) => new Set(keys);
  const SCOPES = [
    { k: "A", n: "Гинжит явах анги", y: 0, dir: [0.55, 0.32, 1], area: { x: [-10, 10], z: [9.5, 26] },
      views: [{ k: "all", n: "Экскаватор", c: [6.5, 10.2, 0], h: [16, 10.8, 7], dir: [0.75, 0.35, 1] }, { k: "crawl", n: "Явах анги", c: [0, 1.8, 5.2], h: [6.6, 1.9, 1.9], dir: [0.3, 0.32, 1] },
        { k: "prop", n: "Явах хөтлөгч", c: [-4.0, 2.3, 6.3], h: [2.4, 1.5, 1.1], dir: [-0.45, 0.35, 1] }, { k: "ex", n: "Задаргаа", c: [0, 2.6, 8.8], h: [8.4, 3.6, 5.6], dir: [0.3, 0.55, 1] }],
      make(g) {
        const P = {}, R = SKIP.A;
        P.base = basePart("base", skipOf(R), { closed: true }, [belt(-1)]); interior("A", P.base, skipOf(R));
        P.track = K.grp(null, "track", [belt(1)]);
        P.cfr = cpart("cfr", "cfR");
        P.tum = part("tum", (b) => tumInto(K, MT, b, 1)); P.idl = part("idl", (b) => idlInto(K, MT, b, 1));
        const r1 = part("rol1", (b) => rolInto(K, MT, b, LRX[0], 1)); LRX.forEach((x, i) => { P["rol" + (i + 1)] = i ? clone(r1, x - LRX[0]) : r1; });
        P.pg = part("pg", (b) => pgInto(K, MT, b, 1)); P.pm = cpart("pm", "pmR"); P.pb = part("pb", (b) => pbInto(K, MT, b, 1));
        const tg = tagViz([CPL[0] - 1.6, 0, 2.2]); g.add(tg); OPS.A_loto = rise(tg, 1.6);
        const cr = cribViz([[-2.2, 0, 3.0], [2.2, 0, 3.0]], 1.2); g.add(cr); OPS.A_jack = rise(cr, 1.3);
        const jk = viz((b) => { b.add(MT.red, K.cylX(0.16, 0.7, 16).translate(IDL.x - 0.95, IDL.y, CZ + 0.82)); b.add(MT.bright, K.cylX(0.07, 0.4, 10).translate(IDL.x - 0.45, IDL.y, CZ + 0.82));
          b.add(MT.hyd, K.pipe([[IDL.x - 1.3, IDL.y, CZ + 0.82], [IDL.x - 1.8, IDL.y - 1.0, CZ + 1.6], [IDL.x - 2.2, 0.1, CZ + 2.4]], 0.025, 6)); }); g.add(jk);
        OPS.A_tens = (t) => { jk.visible = t > 0.01; jk.position.x = -(1 - t) * 0.3; };
        labelW("Гинж", P.track, [-1.2, 3.1, CZ + 1.1], { off: [0, 1.0, 0.8] }); labelW("Хөтлөх од", P.tum, [TUM.x, TUM.y + 0.5, CZ + 0.7], { off: [-0.6, 1.2, 0.8] });
        labelW("Чиглүүлэх дугуй", P.idl, [IDL.x, IDL.y + 0.5, CZ + 0.7], { off: [0.6, 1.3, 0.8] }); labelW("Доод бул", P.rol4, [0, LRY, CZ + 0.7], { off: [0, -0.8, 1.2] });
        labelW("Явах редуктор", P.pg, [TUM.x, TUM.y + 1.2, PGZ(1) + 0.3], { off: [-0.4, 1.0, 0.8] }); labelW("Явах мотор", P.pm, [PMP(1)[0], PMP(1)[1] + 0.4, PMP(1)[2]], { off: [0.2, 1.1, 0.6] });
        labelW("Тоормос", P.pb, [PMP(1)[0] + 1.0, PMP(1)[1] + 0.4, PMP(1)[2]], { off: [0.6, 0.9, 0.6] }); labelW("Гинжит рам", P.cfr, [2.5, 2.6, CZ], { off: [0, 1.1, 0.4] });
        labelW("Доод рам (carbody)", P.base, [0, 2.4, 2.8], { off: [0.4, 0.9, 1.2] }); labelW("Сум", P.base, XY(bp(0.6), 0), { off: [0.6, 0.8, 0.6] });
        labelW("Шанага", P.base, [DIP.x1 - 0.6, DIP.y1, DIP.z], { off: [0.8, 0.8, 0.6] }); labelW("A-хүрээ", P.base, [APEX[0], APEX[1] + 0.4, 1.8], { off: [0, 1.0, 0.6] });
        labelW("Машины байр", P.base, [-3, HY, HZ], { off: [0, 1.1, 0.6] }); labelW("Бүхээг", P.base, [CAB.x1, CAB.y1, CAB.z1], { off: [0.6, 0.9, 0.6] });
        labelW("Өргөх олс", P.base, [EQ[0], 14, SHZ], { off: [0.8, 0.4, 0.6] });
        return P;
      },
      parts: partsA() },
    { k: "B", n: "Эргэх механизм, тулгуур бөгж", y: 0, dir: [0.6, 0.5, 1], area: { x: [-9, 9], z: [9.5, 24] },
      views: [{ k: "ring", n: "Тулгуур бөгж", c: [0, 3.7, 0], h: [4.4, 0.6, 4.4], dir: [1, 0.07, 0.4] }, { k: "swing", n: "Эргүүлэх механизм", c: [-0.8, 6.0, 0], h: [5.6, 2.4, 5.4], dir: [0.45, 0.85, 1] },
        { k: "all", n: "Экскаватор", c: [6.5, 10.2, 0], h: [16, 10.8, 7], dir: [0.75, 0.35, 1] }, { k: "ex", n: "Задаргаа", c: [0, 6.5, 4.5], h: [7.5, 5, 7.5], dir: [0.4, 0.65, 1] }],
      make(g) {
        const P = {}, R = SKIP.B;
        P.lower = basePart("lower", skipOf(R), { only: (k) => COMP.LOWER.has(k) }, [belt(1), belt(-1)]);
        P.upper = basePart("upper", skipOf(R), { only: (k) => !COMP.LOWER.has(k), cut: true });
        P.sgear = cpart("sgear", "sgear"); P.rail = part("rail", (b) => lrailInto(K, MT, b)); P.rcirc = cpart("rcirc", "rcirc");
        P.pintle = part("pintle", (b) => pintleInto(K, MT, b));
        HOOKA.forEach((a, i) => { P["hook" + (i + 1)] = part("hook" + (i + 1), (b) => hookInto(K, MT, b, a)); });
        for (let i = 0; i < 3; i++) { P["sgc" + (i + 1)] = part("sgc" + (i + 1), (b) => sgcInto(K, MT, b, i)); P["smot" + (i + 1)] = part("smot" + (i + 1), (b) => smotInto(K, MT, b, i));
          P["sbrk" + (i + 1)] = part("sbrk" + (i + 1), (b) => sbrkInto(K, MT, b, i)); }
        const tg = tagViz([-10.0, 0, 3.0]); g.add(tg); OPS.B_loto = rise(tg, 1.6);
        const JP = [[5.0, 2.4], [5.0, -2.4], [-7.4, 3.6], [-7.4, -3.6]], jb = new T.Group(), jr = new T.Group();
        { const b1 = new K.Bag(), b2 = new K.Bag();
          for (const [x, z] of JP) { for (let i = 0; i < 9; i++) b1.add(MT.wood, K.box(i % 2 ? 1.2 : 0.3, 0.19, i % 2 ? 0.3 : 1.2).translate(x, 0.1 + i * 0.2, z));
            b1.add(MT.red, K.cyl(0.32, 0.32, 1.1, 20).translate(x, 2.35, z));
            b2.add(MT.bright, K.cyl(0.2, 0.2, 1.3, 16).translate(x, 3.25, z)); b2.add(MT.dark, K.cyl(0.3, 0.3, 0.08, 16).translate(x, 3.92, z)); }
          b1.bake(jb); b2.bake(jr); jb.add(jr); jb.visible = false; g.add(pick0(jb)); }
        OPS.B_jacku = (t) => { jb.visible = t > 0.01; jr.position.y = 1.3 * t - 0.65 * (1 - t); };
        labelW("Эргүүлэх мотор", P.smot1, [0, DECK + 2.2, SWR], { off: [0, 1.0, 0.6] }); labelW("Эргэх тоормос", P.sbrk3, [SWP(2)[0], DECK + 2.45, SWP(2)[1]], { off: [0.4, 0.9, -0.2] });
        labelW("Эргэх редуктор, шүдэнцэр", P.sgc1, [0, RFY - 0.2, SWR + 0.3], { off: [0, -0.7, 1.0] }); labelW("Эргэх шүдэт титэм", P.sgear, [3.0, CBY - 0.15, 3.0], { off: [0.8, -0.8, 1.0] });
        labelW("Тулгуур бөгжийн бул", P.rcirc, [2.7, CBY + 0.33, 2.7], { off: [0.6, -0.2, 1.2] }); labelW("Төв тэнхлэг", P.pintle, [0, DECK + 0.4, 0], { off: [0.5, 1.0, 0.6] });
        labelW("Доод зам", P.rail, [-2.9, CBY + 0.15, 2.4], { off: [-0.6, -0.6, 1.0] }); labelW("Дэгээ бул", P.hook1, [2.4, CBY - 0.1, 2.4], { off: [0, -1.0, 0.8] });
        return P;
      },
      parts: partsB() },
    { k: "C", n: "Ажлын тоноглол (сум, бариул, шанага)", y: 0, dir: [0.4, 0.3, 1], area: { x: [-10, 27], z: [10, 40] },
      views: [{ k: "front", n: "Ажлын тоноглол", c: [11, 10.6, 0], h: [11, 11, 3], dir: [0.35, 0.22, 1] }, { k: "dipper", n: "Шанага", c: [20.1, 3.2, 0], h: [2.6, 2.8, 2.6], dir: [0.75, 0.32, 1] },
        { k: "point", n: "Сумын үзүүр", c: [19.0, 19.6, 0], h: [2.6, 2.6, 1.6], dir: [0.55, 0.15, 1] }, { k: "crowd", n: "Түрэх механизм", c: [10.4, 13.0, 0], h: [3.0, 2.6, 2.0], dir: [0.15, 0.55, 1] },
        { k: "ex", n: "Задаргаа", c: [10, 11, 3], h: [13, 11, 5], dir: [0.3, 0.3, 1] }],
      make(g) {
        const P = {}, R = SKIP.C;
        P.base = basePart("base", skipOf(R), { closed: true }, [belt(1), belt(-1)]); interior("C", P.base, skipOf(R));
        P.aframe = cpart("aframe", "aframe");
        const pg = Math.atan2(PB(1)[1] - PA(1)[1], PB(1)[0] - PA(1)[0]);
        const pd1 = tiltPart("C", "pend1", PA(1), pg), pd2 = tiltPart("C", "pend2", PA(-1), pg); P.pend1 = pd1.obj; P.pend2 = pd2.obj;
        const bm = tiltPart("C", "boom", XY(BF, 0), BANG); P.boom = bm.obj;
        P.sheave = cpart("sheave", "sheave"); P.shipper = part("shipper", (b) => shipInto(K, MT, b)); P.saddle = part("saddle", (b) => saddleInto(K, MT, b));
        P.crowd = cpart("crowd", "crowd");
        const hd = tiltPart("C", "handle", XY(HE, 0), HANG); P.handle = hd.obj;
        P.trip = part("trip", (b) => tripInto(K, MT, b)); P.dipper = part("dipper", (b) => dipperInto(K, MT, b)); P.door = part("door", (b) => doorInto(K, MT, b)); P.bail = part("bail", (b) => bailInto(K, MT, b));
        const t1 = part("tooth1", (b) => toothInto(K, MT, b, 0)); for (let i = 0; i < 8; i++) P["tooth" + (i + 1)] = i ? clone(t1, 0, TZS(i) - TZS(0)) : t1;
        P.rope1 = swapPart("C", "rope1", (b) => coilInto(K, MT, b, 1)); P.rope2 = swapPart("C", "rope2", (b) => coilInto(K, MT, b, -1));
        const tg = tagViz([-10.0, 0, 3.0]); g.add(tg); OPS.C_loto = rise(tg, 1.6);
        const cr = cribViz([[DIP.x0 + 0.9, 0, -1.2], [DIP.x0 + 0.9, 0, 1.2], [DIP.x1 - 0.9, 0, -1.2], [DIP.x1 - 0.9, 0, 1.2]], 0.35, 1.0); g.add(cr); OPS.C_rest = rise(cr, 0.5);
        const tw = viz((b) => { const c = bp(0.62), h = c[1] - bh(0.62) * 0.71 - 0.2; for (const s of [-1, 1]) for (const d of [-1, 1]) b.add(MT.stand, K.box(0.22, h, 0.22).translate(c[0] + d * 0.9, h / 2, s * 1.1));
          for (let y = 1.5; y < h; y += 1.8) { b.add(MT.stand, K.box(2.0, 0.12, 0.12).translate(c[0], y, 1.1)); b.add(MT.stand, K.box(2.0, 0.12, 0.12).translate(c[0], y, -1.1)); b.add(MT.stand, K.box(0.12, 0.12,
            2.4).translate(c[0] + 0.9, y, 0)); } b.add(MT.dark, K.box(2.4, 0.2, 2.6).translate(c[0], h + 0.1, 0)); b.add(MT.wood, K.box(1.8, 0.25, 1.8).translate(c[0], h + 0.3, 0)); });
        g.add(tw); OPS.C_crib = rise(tw, 12);
        labelW("A-хүрээ", P.aframe, [APEX[0], APEX[1] + 0.4, 2.0], { off: [0, 1.0, 0.6] }); label("Тулгуур олс", pd1.inner, lerp3(PA(1), PB(1), 0.45), { off: [0, 1.0, 0.6] });
        label("Сум", bm.inner, XY(bp(0.6, bh(0.6) / 2), 0.9), { off: [0.6, 0.6, 0.8] }); labelW("Сумын үзүүрийн дугуй", P.sheave, [BT[0], BT[1] + SHR, 0.5], { off: [0.4, 1.0, 0.6] });
        labelW("Түрэх механизм", P.crowd, [MC[0], MC[1] + 0.5, 0.6], { off: [-0.6, 1.0, 0.6] }); labelW("Эмээл блок", P.saddle, XY(ha(0.1, -0.4), HTZ + 0.5), { off: [0.4, -0.8, 0.8] });
        labelW("Шипперийн гол", P.shipper, XY(SHP, 1.6), { off: [-0.6, -0.9, 0.6] }); label("Бариул", hd.inner, XY(ha(4.5), HTZ + 0.3), { off: [0.8, 0.4, 0.6] });
        labelW("Шанага", P.dipper, [DIP.x1 - 1.0, DIP.y1, DIP.z], { off: [0.8, 0.8, 0.6] }); labelW("Шүд", P.tooth8, [DIP.x1 + 0.9, DIP.y0 + 0.2, TZS(7)], { off: [0.8, -0.4, 0.6] });
        labelW("Ёроолын хаалга", P.door, [DIP.x0 + 1.5, DIP.y0 - 0.1, DIP.z], { off: [-0.4, -0.7, 0.8] }); labelW("Олсны тэнцүүлэгч", P.bail, [EQ[0], EQ[1], 0.8], { off: [0.8, 0.5, 0.6] });
        labelW("Хаалга нээх механизм", P.trip, XY(ha(5.5, 0.6), 0.3), { off: [-0.6, 0.8, 0.6] });
        label("Өргөх олс", P.rope1.children.find((c) => c.visible === false) || P.rope1, [EQ[0], 14.0, SHZ], { off: [0.8, 0.3, 0.6] });
        return P;
      },
      parts: partsC() },
    { k: "D", n: "Өргөх механизм, машины байр, бүхээг", y: 0, dir: [0.35, 0.75, 1], area: { x: [-12, 8], z: [9.5, 24] },
      views: [{ k: "house", n: "Машины байр", c: [-2.4, 7.4, 0], h: [5.8, 2.6, 5.6], dir: [0.3, 0.3, 1] }, { k: "hoist", n: "Өргөх механизм", c: [-1.2, 7.0, -1.9], h: [3.4, 2.0, 2.4], dir: [0.12, 0.3, 1] },
        { k: "cab", n: "Бүхээг", c: [3.8, 8.6, 3.5], h: [1.6, 1.8, 1.3], dir: [0.85, 0.3, 0.75] }, { k: "ex", n: "Задаргаа", c: [-2, 8.5, 4], h: [7, 4.5, 7], dir: [0.3, 0.7, 1] }],
      make(g) {
        const P = {}, R = SKIP.D;
        P.base = basePart("base", skipOf(R), { cut: true }, [belt(1), belt(-1)]);
        const rp = pick0(K.grp(null, "ropes", [...compMeshes("rope1"), ...compMeshes("rope2")])); g.add(rp);
        OPS.D_unsp = (t) => { rp.visible = t < 0.5; };
        P.roof = cpart("roof", "roof"); P.drum = cpart("drum", "drum"); P.hgear = part("hgear", (b) => hgearInto(K, MT, b));
        P.hmot1 = cpart("hmot1", "hmot1"); P.hmot2 = cpart("hmot2", "hmot2");
        P.hbrk1 = part("hbrk1", (b) => hbrkInto(K, MT, b, 0)); P.hbrk2 = part("hbrk2", (b) => hbrkInto(K, MT, b, 1));
        P.comp = cpart("comp", "comp"); P.atank = part("atank", (b) => atankInto(K, MT, b)); P.lube = cpart("lube", "lube");
        P.cab = cpart("cab", "cab"); P.ladder = part("ladder", (b) => ladderInto(K, MT, b));
        const tg = tagViz([-10.0, 0, 3.0]); g.add(tg); OPS.D_loto = rise(tg, 1.6);
        const hk = viz((b) => { b.add(MT.yel, K.rbox(0.45, 0.4, 0.3, 0.04).translate(0, 0.3, 0)); b.add(MT.steel, K.cyl(0.02, 0.02, 3.0, 6).translate(0, 1.95, 0));
          b.add(MT.yel, K.torus(0.14, 0.04, 8, 18, Math.PI * 1.5).rotateZ(Math.PI * 0.75).translate(0, 0.02, 0)); }, [-1.4, DECK + 3.2, -1.0]); g.add(hk);
        OPS.D_crane = (t) => { hk.visible = t > 0.01; hk.position.y = DECK + 6.0 - 2.8 * t; };
        labelW("Өргөх хүрд", P.drum, [DRUM.x, DRUM.y + DRUM.r, 1.0], { off: [0.5, 1.0, 0.8] }); labelW("Өргөх редуктор", P.hgear, [-1.8, DECK + 3.9, -2.15], { off: [0, 0.9, 0.5] });
        labelW("Өргөх мотор", P.hmot2, [-2.6, DECK + 1.8, HMZ[1]], { off: [-0.5, 0.9, 0.8] }); labelW("Өргөх тоормос", P.hbrk2, [-2.6, DECK + 1.9, HMZ[1] + 1.07], { off: [-0.6, 0.6, 0.9] });
        labelW("Компрессор", P.comp, [1.65, DECK + 1.2, 2.95], { off: [0.4, 0.8, 0.6] }); labelW("Агаарын сав", P.atank, [1.6, DECK + 0.85, 4.75], { off: [0.4, 0.8, 0.8] });
        labelW("Тосолгооны станц", P.lube, [1.4, DECK + 1.0, -4.5], { off: [0.4, 0.8, -0.4] }); labelW("Бүхээг", P.cab, [CAB.x1, CAB.y1, CAB.z1], { off: [0.6, 0.9, 0.6] });
        labelW("Шат", P.ladder, [-10.0, 2.4, 5.6], { off: [-0.4, 0.8, 0.8] }); labelW("Дээвэр", P.roof, [-3.0, HY + 0.2, HZ], { off: [0, 0.9, 0.6] });
        return P;
      },
      parts: partsD() },
    { k: "E", n: "Цахилгаан систем", y: 0, dir: [0.6, 0.5, 1], area: { x: [-12, 8], z: [9.5, 22] },
      views: [{ k: "elec", n: "Цахилгааны өрөө", c: [-5.2, 7.0, 0], h: [2.8, 2.6, 5.2], dir: [0.75, 0.45, 0.85] }, { k: "path", n: "Тэжээлийн зам", c: [-10, 4.0, -4], h: [16, 5, 9], dir: [0.15, 0.75, 1] },
        { k: "coll", n: "Коллектор", c: [0, DECK + 0.6, 0], h: [1.3, 0.9, 1.3], dir: [-0.45, 0.22, 1] }, { k: "all", n: "Экскаватор", c: [6.5, 10.2, 0], h: [16, 10.8, 7], dir: [0.75, 0.35, 1] },
        { k: "ex", n: "Задаргаа", c: [-4, 6.5, 2], h: [8, 4, 7], dir: [0.6, 0.6, 1] }],
      make(g) {
        const P = {}, R = SKIP.E;
        P.base = basePart("base", skipOf(R), { cut: true, sub: true }, [belt(1), belt(-1)]);
        P.tcable = part("tcable", (b) => tcableInto(K, MT, b, true)); P.coupler = part("coupler", (b) => couplerInto(K, MT, b)); P.coll = cpart("coll", "coll");
        P.gnd = part("gnd", (b) => gndInto(K, MT, b)); P.mtrans = cpart("mtrans", "mtrans"); P.atrans = part("atrans", (b) => atransInto(K, MT, b));
        for (const r of LINE) P[r[0]] = part(r[0], (b) => lineInto(K, MT, b, r[0]));
        P.lights = cpart("lights", "lights");
        const tg = tagViz([SUB[0] + 2.4, 0, SUB[2] + 2.0]); g.add(tg); OPS.E_sub = rise(tg, 1.6);
        const gr = viz((b) => { for (let i = 0; i < 3; i++) b.add(MT.copper, K.pipe([[LX + LD / 2 + 0.05, DECK + 1.6, lzc("hvcab") - 0.3 + i * 0.3], [LX + 1.0, DECK + 0.9, lzc("hvcab") - 0.2 + i * 0.2],
          [LX + 1.2, DECK + 0.05, lzc("hvcab")]], 0.02, 6)); b.add(MT.yel, K.rbox(0.3, 0.12, 0.3, 0.03).translate(LX + 1.2, DECK + 0.06, lzc("hvcab"))); }); g.add(gr);
        OPS.E_test = (t) => { gr.visible = t > 0.5; };
        const ds = viz((b) => { b.add(MT.yel, K.rodG([LX + LD / 2 + 0.05, DECK + 1.9, lzc("dcbus")], [LX + 1.4, DECK + 1.2, lzc("dcbus") + 0.2], 0.025)); b.add(MT.red, K.cyl(0.04, 0.04, 0.25, 8)
          .translate(LX + 1.45, DECK + 1.1, lzc("dcbus") + 0.2)); b.add(MT.copper, K.pipe([[LX + 1.45, DECK + 1.0, lzc("dcbus") + 0.2], [LX + 1.2, DECK + 0.05, lzc("dcbus") + 0.6]], 0.015, 6)); }); g.add(ds);
        OPS.E_dis = (t) => { ds.visible = t > 0.5; };
        addFlow("E", g);
        labelW("Чирэх кабель", P.tcable, [-12.0, 0.1, -3.4], { off: [0, 1.0, 0.8] }); labelW("Кабелийн залгуур", P.coupler, [CPL[0], CPL[1] + 0.3, 0.45], { off: [-0.6, 0.9, 0.8] });
        labelW("Цагираган коллектор", P.coll, [0, COLY + 0.7, 0.4], { off: [0.6, 0.9, 0.8] }); labelW("ӨХ шүүгээ", P.hvcab, [LX + 0.4, DECK + LH, lzc("hvcab")], { off: [0.6, 0.7, -0.4] });
        labelW("Гол трансформатор", P.mtrans, [-5.7, DECK + 1.9, -3.4], { off: [0.6, 0.9, -0.3] }); labelW("Туслах трансформатор", P.atrans, [-5.8, DECK + 1.3, -2.1], { off: [0.8, 0.6, 0.4] });
        labelW("Шулуутгагч (AFE)", P.afe, [LX + 0.4, DECK + LH, lzc("afe")], { off: [0.7, 0.5, 0] }); labelW("DC шин", P.dcbus, [LX + 0.4, DECK + LH, lzc("dcbus")], { off: [0.7, 0.9, 0] });
        labelW("Инвертерүүд", P.invc, [LX + 0.4, DECK + LH, lzc("invc")], { off: [0.7, 0.7, 0.3] }); labelW("PLC", P.plc, [LX + 0.4, DECK + LH, lzc("plc")], { off: [0.7, 0.7, 0.3] });
        labelW("Газардуулгын хяналт", P.gnd, [-6.4, DECK + 1.8, -4.95], { off: [0.5, 0.9, 0] }); labelW("Дэд станц", P.base, [SUB[0], 2.65, SUB[2]], { off: [0, 1.0, 0.6] });
        labelW("Гэрэлтүүлэг", P.lights, [HX1 + 0.1, HY - 0.3, HZ - 0.3], { off: [0.6, 0.8, 0.6] });
        return P;
      },
      parts: partsE() },
  ];
  for (const S of SCOPES) for (const p of S.parts) if (p.op) p.run = (t) => { OPV[S.k + "_" + p.k] = t; const f = OPS[S.k + "_" + p.k]; if (f) f(t); };

  let xr = false, sys = false, flow = false, A = null, visKey = "", ph = 0;
  const calc = { V: S0.V, kd: 0.9, t: 32, ks: 1.4, rho: 2.6, md: 65, fb: 5500, kdyn: 1.5, truck: 290 };
  const PR = { V: [30, 70], kd: [0.6, 1.2], t: [20, 50], ks: [1.1, 1.8], rho: [1.5, 3.5], md: [30, 100], fb: [2000, 9000], kdyn: [1.0, 2.5] };
  const TRUCKS = [["110", "110 т (BelAZ 75135 ангилал)"], ["220", "220 т (XDE230 ангилал)"], ["240", "240 т (XDE260 ангилал)"], ["290", "290 т (930E-4SE ангилал)"]];
  const SYS0 = Object.keys(SYSC).map((k) => [MT[k], MT[k].color.getHex()]);
  const applyXr = () => {
    for (const m of [MT.house, MT.cabin]) { if (m.transparent !== xr) { m.transparent = xr; m.opacity = xr ? 0.2 : 1; m.depthWrite = !xr; m.needsUpdate = true; } }
    V.root.traverse((m) => { if (m.isMesh && (m.material === MT.house || m.material === MT.cabin)) m.userData.noPick = xr; });
  };
  const applySys = () => { Object.keys(SYSC).forEach((k, i) => { const m = MT[k]; m.color.set(sys ? SYSC[k] : SYS0[i][1]); m.emissive.set(sys ? SYSC[k] : 0x000000); m.emissiveIntensity = sys ? 0.35 : 0; }); };
  const GROUND = { A: [44, 34], B: [40, 34], C: [60, 52], D: [44, 34], E: [64, 40] };
  const setGround = (k) => { try { V.ground({ size: GROUND[k] || [44, 34], y: 0 }); } catch {} };
  // хэлбэр хувирдаг эд ангийн байрлал (snap — шууд)
  function poseParts(dt, snap) {
    if (!A) return;
    const sc = A.scope;
    for (const t of TILT) if (t.sc === sc) { const goal = A.isIn(t.k) ? t.ang : 0; if (snap) t.cur = goal; else { const st = dt * 1.4; t.cur += clamp(goal - t.cur, -st, st); } t.piv.rotation.z = t.cur; }
    for (const s of SWAP) if (s.sc === sc) { const on = A.isIn(s.k); s.on.visible = on; s.off.visible = !on; }
  }
  function syncVis() {
    if (!A) return;
    const view = A.mode === "view", k = [A.scope, view, xr, flow].join("|");
    if (k !== visKey) {
      visKey = k;
      try { V.labelGroup("wl", view && !flow); } catch {}
      for (const f of FLOW) f.im.visible = flow && view && f.sc === A.scope;
      for (const x of XRI) x.g.visible = xr && x.sc === A.scope;
      applyXr();
    }
  }
  const pass = () => { const { V: v, kd, ks, rho } = calc; return (v * kd * rho) / ks; };
  // ачих шанагын тоо: n·m ≤ 1.1·m_ам нөхцөлийг хангах хамгийн их n (≥ 1); дүүргэлт % = n·m/m_ам
  const passN = (truck, mp) => (mp > 0 ? Math.max(1, Math.floor((1.1 * truck) / mp + 1e-9)) : NaN);
  function calcHtml() {
    const { V: v, kd, t, ks, rho, md, fb, kdyn, truck } = calc;
    const Ql = (3600 * v * kd) / t, Q = Ql / ks, mp = pass(), Tst = ((md + mp) * 9.81) / 2, Td = Tst * kdyn, sf = fb / Td;
    const n = passN(truck, mp), fill = (n * mp * 100) / truck, tl = n * t + 30;
    const fv = fill > 110 ? "ХЭТ АЧААЛАЛ: нэг шанага ч даацын 110 %-иас их — шанагыг дутуу дүүргэ" : fill >= 90 ? "сайн тохирол (дүүргэлт 90–110 %)"
      : "дутуу ачаалал (< 90 %) — даац бүрэн ашиглагдахгүй";
    const nv = n < 3 ? "шанагын тоо цөөн (ердийн 3–5)" : n <= 5 ? "шанагын тоо ердийн (3–5)" : "шанага жижиг — их ачааны машинд тохиромжгүй";
    return `<b>Цагийн техникийн бүтээмж</b><br>Q = 3600·V·K<sub>д</sub>/(t<sub>мөч</sub>·K<sub>с</sub>) = 3600·${nf(v, 0)}·${nf(kd, 2)}/(${nf(t, 0)}·${nf(ks, 2)}) = <b>${nf(Q, 0)} м³/ц</b>`
      + ` (цул); сийрэг ${nf(Ql, 0)} м³/ц ≈ ${nf(Q * rho, 0)} т/ц<br>`
      + `<b>Нэг шанагын ачаа</b>: m = V·K<sub>д</sub>·ρ/K<sub>с</sub> = ${nf(mp, 1)} т<br>`
      + `<b>Өргөх олс</b> (2 олс): T<sub>ст</sub> = (m<sub>ш</sub> + m)·g/2 = (${nf(md, 0)} + ${nf(mp, 1)})·9.81/2 = ${nf(Tst, 0)} кН; динамик T = ${nf(kdyn, 2)}·T<sub>ст</sub> = ${nf(Td, 0)} кН;`
      + ` аюулгүйн коэффициент n = F<sub>тас</sub>/T = ${nf(fb, 0)}/${nf(Td, 0)} = <b>${nf(sf, 2)}</b>`
      + ` ${sf >= 5 ? "— хангалттай (≥ 5)" : sf >= 3.5 ? "— хязгаарт ойр (сургалтын норм ≥ 5)" : "— ХАНГАЛТГҮЙ: ачаа, хурдатгалыг багасга"}<br>`
      + `<b>Автосамосвалын тохирол</b>: n = ⌊1.1·${nf(truck, 0)}/${nf(mp, 1)}⌋ → <b>${n} шанага</b>, дүүргэлт n·m/m<sub>ам</sub> = <b>${nf(fill, 0)} %</b>, `
      + `ачих хугацаа ≈ ${nf(tl, 0)} с (${nf(tl / 60, 1)} мин) — ${fv}; ${nv}.<br>`
      + `Хэмжээ, норм — сургалтын утга; бодит машины ашиглалтын баримт бичгийг мөрдөнө.`;
  }
  A = KA.create(V, X, {
    scopes: SCOPES, seed: 11, title: TITLE, level: "Засвар үйлчилгээ — сургалтын загвар", defectRate: 0.25, minDefects: 2, gap: 0.5,
    intro: "«Задралын зэрэг»-ээр экскаваторыг задалж, эд анги дээр дарж нэр, үүргийг уншаарай. "
      + "«Задлах дасгал» — аюулгүй байдлын ажилбар, зөв дараалал, хэмжилт; «Угсрах дасгал» — буцааж угсрах. Бүх норм — сургалтын утга.",
    onChange(ev) {
      if (ev.type === "scope") { setGround(ev.scope); visKey = ""; poseParts(0, true); }
      if (ev.type === "explode" && ev.t > 0.05) X.step(0);
      if (ev.type === "done") X.step(ev.mode === "strip" ? 2 : 3);
      if (ev.type === "mode" || ev.type === "scope" || ev.type === "sync" || ev.type === "explode") syncVis();
    },
  });
  setGround(A.scope); poseParts(0, true); syncVis();
  return {
    title: TITLE,
    goal: `${S0.n} төрлийн цахилгаан олсон экскаваторын бүтцийг таван ажлын байраар (явах анги, эргэх механизм, ажлын тоноглол, өргөх механизм ба машины байр, цахилгаан систем) задаргааны харагдацаар судалж; `
      + "аюулгүй байдлын ажилбартайгаар зөв дарааллаар задалж-угсран, засвар үйлчилгээний хэмжилтийг нормтой харьцуулж шийдвэр гаргах; "
      + "өндөр хүчдэлийн тэжээлийн замыг мөшгих; бүтээмж, өргөх олсны аюулгүйн коэффициент, автосамосвалын тохирлыг тооцох.",
    kit: [`${S0.n} ангиллын цахилгаан олсон экскаваторын сургалтын 3D загвар`,
      "Кран, байрны дамжуургын кран, дүүжлүүр, гидравлик домкрат, модон тулгуур дэр", "Цоож, шошго (LOTO), өндөр хүчдэлийн заагч, газардуулгын салаа",
      "Мегомметр 1 кВ ба 5 кВ, микроомметр, мультиметр, чичиргээ хэмжигч", "Олсны штангенциркуль, ховилын шаблон, щуп, индикатор, хэт авианы зузаан хэмжигч, соронзон НК"],
    theory: `<h4>Ерөнхий бүтэц</h4><p>${S0.n} нь ≈${S0.pay} т ачааны ангиллын цахилгаан олсон экскаватор (масс ≈${S0.mass} т, шанага ≈${S0.V} м³, сум ≈${S0.boom} м — сургалтын утга). Bucyrus 495HR ба Cat 7495HR
нь нэг машин: үйлдвэрлэгч нэгдсэний дараа загварын нэр өөрчлөгдсөн. Машин нь <b>доод хэсэг</b> (гинжит явах анги, доод рам), <b>эргэх тулгуур</b> (тулгуур бөгжийн бул, шүдэт титэм, төв тэнхлэг),
<b>дээд хэсэг</b> (эргэх тавцан, машины байр, эсрэг жин, бүхээг) ба <b>ажлын тоноглол</b>оос (A-хүрээ, тулгуур олс, сум, шипперийн гол, бариул, шанага, өргөх олс) бүрдэнэ.</p>
<h4>Ухах мөчлөг ба механизм</h4><p><b>Өргөх</b>: 2 AC мотор → редуктор → хүрд → олс → сумын үзүүрийн дугуй → шанага. <b>Түрэх</b>: сумын дээрх мотор → редуктор → шипперийн гол → шүдэнцэр ба рейк → бариул
(загвараас хамааран олс, шүдэт эсвэл гидравлик хувилбар байдаг; энд шүдэт хэлбэрээр үзүүлэв). <b>Эргүүлэх</b>: 3 босоо мотор → планетар редуктор → шүдэнцэр → шүдэт титэм. <b>Явах</b>: хоёр AC мотор →
явах редуктор → хөтлөх од → гинж. <b>Хаалга нээх</b> механизм олсоор ёроолын хаалганы түгжээг татна.</p>
<h4>Цахилгаан систем</h4><p>Хээрийн дэд станц (${S0.kv} кВ, сургалтын) → <b>өндөр хүчдэлийн чирэх кабель</b> → <b>кабелийн залгуур</b> → <b>цагираган коллектор</b> (тавцан эргэхэд тасралтгүй дамжуулна) →
<b>ӨХ шүүгээ</b> (вакуум таслуур, газардуулгын хамгаалалт) → <b>гол трансформатор</b> → <b>идэвхтэй шулуутгагч</b> → <b>DC шин</b> → <b>инвертерүүд</b> → өргөх, түрэх, эргүүлэх, явах моторууд.
Сааруулах үед моторууд генератор болж эрчим хүчийг сүлжээнд буцаана. Туслах трансформатор компрессор, тосолгоо, гэрэлтүүлгийг тэжээнэ. Их бие кабелийн газардуулгын судлаар газардуулагдаж,
хяналтын реле тасралтыг илрүүлбэл тэжээлийг таслана.</p>
<h4>Тооцоо</h4><p>Цагийн техникийн бүтээмж: <b>Q = 3600·V·K<sub>д</sub>/(t<sub>мөч</sub>·K<sub>с</sub>)</b> (м³/ц, цул); V — шанагын багтаамж, K<sub>д</sub> — дүүргэлтийн коэффициент,
t<sub>мөч</sub> — мөчлөгийн хугацаа (с), K<sub>с</sub> — сийрэгжилтийн коэффициент. Нэг шанагын ачаа m = V·K<sub>д</sub>·ρ/K<sub>с</sub>. Өргөх олсны статик татах хүч T = (m<sub>ш</sub> + m)·g/2,
динамик коэффициентоор үржүүлж, тасрах хүчтэй харьцуулан аюулгүйн коэффициентыг олно. Автосамосвалд ачих шанагын тоо n = ⌊1.1·m<sub>ам</sub>/m⌋ (n ≥ 1; нийт ачаа
даацын 110 %-иас хэтрэхгүй), дүүргэлт n·m/m<sub>ам</sub>: 90–110 % — сайн тохирол, 110 %-иас их — хэт ачаалал; ердийн 3–5 шанага.</p>
<h4>Засвар үйлчилгээний хэмжилт</h4><p>Олсны диаметр ба тасарсан утас, ховилын элэгдэл, шүдний үлдэгдэл урт, хошууны зузаан, эмээлийн жийргэвч, тоормосны наалт ба завсар, булны диаметр, гинжний алхам,
моторын ороомгийн тусгаарлагч (МОм), кабель ба коллекторын тусгаарлагч, газардуулгын эсэргүүцэл, конденсаторын багтаамж зэргийг нормтой харьцуулна: <b>Тэнцсэн</b> / <b>Засварлах</b> / <b>Солих</b>.
<b>Хэмжээ, норм — сургалтын утга; үйлдвэрлэгчийн албан ёсны өгөгдөл, засварын гарын авлага биш.</b> Бодит засварт тухайн машины ашиглалт, засварын баримт бичгийг мөрдөнө.</p>`,
    safety: "Цахилгаан олсон экскаватор өндөр хүчдэлээр тэжээгддэг: аливаа ажлын өмнө дэд станцад тэжээлийг таслаж цоожлох, шошго өлгөх (LOTO), өндөр хүчдэлийн заагчаар хүчдэлгүйг шалгаж газардуулна. "
      + "Хувиргагчийн DC шинд конденсаторын цэнэг үлддэг — цэнэггүйжүүлэлтийг хэмжиж баталгаажуулна. Чирэх кабелийг зөвхөн тусгаарлагч бээлий, дэгээгээр зөөнө. Шанагыг газарт тавьж олсыг сулруулалгүйгээр "
      + "шүд, хаалга, олс солихгүй; өргөсөн ачаа, сум, тавцангийн доор зогсохгүй, тулгуур дэр, цамхаг тавина. Өндөрт ажиллахдаа хамгаалах бүс зүүнэ; шат, тавцанд 3 цэгийн барилт хийнэ.",
    steps: ["«Ажлын байр»-аа сонгож «Задралын зэрэг»-ээр задлан эд анги бүр дээр дарж нэр, үүргийг уншина (Явах анги · Эргэх механизм · Ажлын тоноглол · Өргөх механизм, байр · Цахилгаан)",
      "«Цахилгаан систем» ажлын байрт «Чадлын урсгал», «Системийг өнгөөр ялгах»-ыг асааж дэд станцаас моторууд хүртэлх тэжээлийн замыг мөшгинө",
      "«Задлах дасгал»: аюулгүй байдлын ажилбарыг (LOTO, шанагыг тавих, сумыг бэхлэх, домкратаар өргөх) хийж, зөв дарааллаар салгаад хэмжилтийг нормтой харьцуулан шийднэ",
      "«Угсрах дасгал»: урвуу дарааллаар угсарч, угсралтын дараах туршилт, хэмжилтийг (гинжний унжилт, тоормосны барих момент, газардуулгын хамгаалалт г.м.) шийднэ",
      "Шанагын багтаамж, коэффициентууд, олсны тасрах хүч, автосамосвалын даацыг өөрчилж «Бүтээмж, олсны хүчийг тооцох»-ыг дарна"],
    params: [...A.params(),
      { k: "xr", n: "Машины байр, бүхээгийг тунгалаг", bool: true, v: false },
      { k: "sys", n: "Системийг өнгөөр ялгах (цахилгаан — шар, тосолгоо — улбар, агаар — цэнхэр)", bool: true, v: false },
      { k: "flow", n: "Чадлын урсгал (цахилгаан систем)", bool: true, v: false },
      { k: "V", n: "Шанагын багтаамж V", u: "м³", min: 30, max: 70, step: 1, v: S0.V },
      { k: "kd", n: "Дүүргэлтийн коэффициент K_д", u: "", min: 0.6, max: 1.2, step: 0.05, v: 0.9 },
      { k: "t", n: "Мөчлөгийн хугацаа t", u: "с", min: 20, max: 50, step: 1, v: 32 },
      { k: "ks", n: "Сийрэгжилтийн коэффициент K_с", u: "", min: 1.1, max: 1.8, step: 0.05, v: 1.4 },
      { k: "rho", n: "Цул нягт ρ", u: "т/м³", min: 1.5, max: 3.5, step: 0.05, v: 2.6 },
      { k: "md", n: "Шанага, bail-ийн масс m_ш", u: "т", min: 30, max: 100, step: 1, v: 65 },
      { k: "fb", n: "Нэг олсны тасрах хүч F_тас", u: "кН", min: 2000, max: 9000, step: 100, v: 5500 },
      { k: "kdyn", n: "Динамик коэффициент", u: "", min: 1.0, max: 2.5, step: 0.05, v: 1.5 },
      { k: "truck", n: "Автосамосвалын даац", opts: TRUCKS, v: "290" }],
    actions: [...A.actions(), { k: "calc", n: "Бүтээмж, олсны хүчийг тооцох", icon: "check" }],
    chart: A.chart, cols: A.cols,
    reset() { A.reset(); X.result(null); visKey = ""; poseParts(0, true); syncVis(); },
    onParam(k, v) {
      if (A.onParam(k, v)) { syncVis(); return; }
      if (k === "xr") { xr = !!v; visKey = ""; syncVis(); }
      else if (k === "sys") { sys = !!v; applySys(); }
      else if (k === "flow") { flow = !!v; visKey = ""; syncVis(); if (flow) X.step(1); }
      else if (k === "truck") { const x = +v; if ([110, 220, 240, 290].includes(x)) calc.truck = x; }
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
      A.tick(dt); poseParts(dt, false); syncVis();
      if (A.mode === "build") fixGhosts();
      if (flow && A.mode === "view") { ph += dt * 3.2; for (const f of FLOW) if (f.sc === A.scope) f.upd(ph); }
    },
    read() {
      const { V: v, kd, t, ks, md, fb, kdyn, truck } = calc, mp = pass(), Q = (3600 * v * kd) / (t * ks), Td = (((md + mp) * 9.81) / 2) * kdyn, n = passN(truck, mp);
      return [...A.read(), ["Бүтээмж Q (цул)", nf(Q, 0), "м³/ц"], ["Нэг шанагын ачаа", nf(mp, 1), "т"], ["Олсны татах хүч (динамик)", nf(Td, 0), "кН"],
        ["Олсны аюулгүйн коэффициент", nf(fb / Td, 2), ""], ["Автосамосвалд шанага", nf(n, 0), "ш"], ["Автосамосвалын дүүргэлт", nf((n * mp * 100) / truck, 0), "%"]];
    },
    busy: () => A.busy(),
    snap: () => Object.assign(A.snap(), { c: { ...calc }, o: [xr ? 1 : 0, sys ? 1 : 0, flow ? 1 : 0] }),
    load(s) {
      A.load(s);
      if (s && typeof s.c === "object" && s.c) { for (const k of Object.keys(PR)) { const x = +s.c[k]; if (Number.isFinite(x)) calc[k] = clamp(x, PR[k][0], PR[k][1]); }
        const tr = +s.c.truck; if ([110, 220, 240, 290].includes(tr)) calc.truck = tr; }
      if (s && Array.isArray(s.o)) { xr = s.o[0] === 1; const ns = s.o[1] === 1; if (ns !== sys) { sys = ns; applySys(); } flow = s.o[2] === 1; }
      visKey = ""; poseParts(0, true); syncVis();
    },
    dispose() {
      try { A.dispose(); } catch (err) { console.error(err); }
      for (const l of labels) try { l.remove(); } catch {}
      const seen = new Set();
      V.root.traverse((m) => { if (m.geometry && !seen.has(m.geometry)) { seen.add(m.geometry); m.geometry.dispose(); }
        for (const x of [].concat(m.material || [])) if (x && x.userData && x.userData.own && !seen.has(x)) { seen.add(x); x.dispose(); } });
      for (const x of Object.values(MT)) if (x && x.userData && x.userData.own && !seen.has(x)) { seen.add(x); x.dispose(); }
      for (const L of GC.values()) for (const [geo] of L) if (!seen.has(geo)) { seen.add(geo); geo.dispose(); }
      GC.clear();
      if (!seen.has(SK.geo)) SK.geo.dispose();
      V.dispose();
    },
  };
}

L.sim("msh", (X, mode) => lab(X, SPEC[mode] ? mode : "hr495"));
})();
