/* surgalt.mn — Лаборатори «Уурхайн өрмийн машин»: тэсэлгээний цооногийн эргэлтийн (rotary) өрмийн машиныг бүх үе шатаар задлах ·
   хэмжих · угсрах, өрөмдлөгийн хурд ба ээлжийн бүтээмжийн тооцоо (mdr.blast). 3D — SGPro (lab-pro.js); задлах/угсрах — SGProAsm.
   Ажлын байр: A Явах анги, тулгуур домкрат · B Цамхаг ба өрмийн хэрэгсэл · C Хөдөлгүүр ба компрессор ·
   D Гидравлик ба тоос сорогч · E Цахилгаан ба бүхээг.
   Координат (1 = 1 м): x — машины дагуу (+x урагш, цамхгийн зүг), y — дээш (газар y = 0), z — хөндлөн (+z баруун тал, бүхээг).
   Бүх хэмжээ, норм — сургалтын утга (үйлдвэрлэгчийн албан ёсны өгөгдөл биш). Санамсаргүй тоо ашиглахгүй. */
(() => {
"use strict";
const L = window.SGLab;
if (!L || !L.sim) return;

const TAU = Math.PI * 2, D2R = Math.PI / 180, HP = Math.PI / 2;
const nf = (v, d) => (Number.isFinite(v) ? v.toFixed(d) : "—");
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp3 = (a, c, t) => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t, a[2] + (c[2] - a[2]) * t];

/* ======================= загвар (сургалтын утга) ======================= */
const SPEC = {
  blast: { n: "Тэсэлгээний цооногийн эргэлтийн өрмийн машин", D: 270, mast: 20, pipe: 12.7, Q: 75, W: 35, mass: 75 },
};

/* ======================= хэмжээ (сургалтын) ======================= */
const CZ = 2.15, SW = 0.9, PO = 0.09;
const SPR = { x: -3.35, y: 0.87, r: 0.48 }, IDL = { x: 3.35, y: 0.82, r: 0.44 };
const RY = 0.39, RR = 0.2, RX = [-2.4, -1.45, -0.5, 0.5, 1.45, 2.4], CRY = 1.18, CRR = 0.13, CRX = [1.1, -1.1];
const FY0 = 1.6, DK = 2.15, FX0 = -6.9, FX1 = 5.9, DZ = 2.55;
const HX0 = -6.2, HX1 = 0.6, HZ = 2.25, HY = 4.3;
const PIV = [4.3, 4.9], MX0 = 4.3, MX1 = 5.4, MZ = 0.53, MY0 = 2.2, MY1 = 22.2, PX = 5.15;
const HEADY = 14.0, PIPE = { y0: 0.55, y1: 13.2, r: 0.11 }, BIT_R = 0.135;
const MCB = (s) => [3.0, DK + 0.15, s * 0.72], MCA = 9.0, MCL = 3.7;
const JK = [[5.3, 2.35], [5.3, -2.35], [-6.55, 0]];
const CAB = { x0: 1.3, x1: 3.3, z0: 0.95, z1: 2.45, y0: DK, y1: DK + 2.45 };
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
    yel: P("#e0a526"), yelD: P("#c0870f"), dark: P("#3b4046", 0.6, 0.35), white: P("#e4e7ea", 0.5, 0.2), red: P("#b3261e"), grey: P("#8d949b", 0.55, 0.3),
    stand: P("#3f5f7a", 0.55, 0.3), engine: P("#5b6168", 0.5, 0.35),
    house: std(0xe0a526, 0.52, 0.3), cabin: std(0xe4e7ea, 0.45, 0.2),
    steel: M.steel(), iron: M.metal("#55595d", 0.55), bright: M.metal("#c4cace", 0.22), wear: M.metal("#7a756c", 0.48), chrome: M.metal("#dfe4e8", 0.12),
    cast: own(new T.MeshStandardMaterial({ color: "#4a4d51", roughness: 0.6, metalness: 0.7 }), { cast: true }),
    copper: M.metal("#b8733a", 0.3), rubber: M.rubber(), black: M.plastic("#17191c", 0.62), wood: M.plastic("#8b6b45", 0.85),
    glass: std(0xbfe0f2, 0.05, 0, { transparent: true, opacity: 0.3, depthWrite: false, side: T.DoubleSide }), lamp: M.plastic("#f4f6f8", 0.2), lampG: M.plastic("#22c55e", 0.3),
    // системийн материал («Системийг өнгөөр ялгах» үед өнгө нь солигдоно)
    hyd: std(0x24272a, 0.62, 0.2), hydM: std(0x6b737b, 0.45, 0.55), air: std(0x6f7880, 0.42, 0.7), airM: std(0x8a9299, 0.45, 0.45), cool: std(0x7d868d, 0.4, 0.6),
    fuel: std(0x50565c, 0.5, 0.4), ele: std(0x1d2023, 0.72, 0.1), eleBox: std(0xa7adb3, 0.5, 0.3),
    flow: std(0x111111, 0.4, 0, { emissive: 0xffb020, emissiveIntensity: 2.4 }), flowA: std(0x111111, 0.4, 0, { emissive: 0x38bdf8, emissiveIntensity: 2.4 }),
  };
}
const SYSC = { hyd: "#f97316", hydM: "#fb923c", air: "#22d3ee", airM: "#67e8f9", cool: "#3b82f6", fuel: "#22c55e", ele: "#fde047", eleBox: "#eab308" };

/* ======================= гинж ======================= */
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
const BELT = () => [...RX.map((x) => ({ x, y: RY, r: RR + PO })), { x: IDL.x, y: IDL.y, r: IDL.r + PO }, ...CRX.map((x) => ({ x, y: CRY, r: CRR + PO })), { x: SPR.x, y: SPR.y, r: SPR.r + PO }];
function shoeKit(K) {
  const T = K.T, P = beltPath(BELT()), N = Math.max(12, Math.round(P.len / 0.2)), st = P.len / N;
  const g = [K.box(st * 0.94, 0.05, SW).translate(0, -0.025, 0), K.box(st * 0.16, 0.045, SW * 0.96).translate(-st * 0.2, -0.07, 0),
    K.box(st * 0.86, PO, 0.07).translate(0, PO / 2, 0.2), K.box(st * 0.86, PO, 0.07).translate(0, PO / 2, -0.2), K.cylZ(0.028, 0.5, 8).translate(st * 0.47, PO * 0.45, 0)];
  const geo = K.merge(g.map(K.prep));
  const ax = new T.Vector3(0, 0, 1), one = new T.Vector3(1, 1, 1), qq = new T.Quaternion();
  const mats = (z) => { const o = []; for (let i = 0; i < N; i++) { const [x, y, th] = beltAt(P, i * st); qq.setFromAxisAngle(ax, th); o.push(new T.Matrix4().compose(new T.Vector3(x, y, z), qq, one)); } return o; };
  return { geo, mats, N };
}

/* ======================= туслах эд анги ======================= */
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
// гидравлик цилиндр a → b (r — их бие, урт нь lb хүртэл; шток — үлдсэн хэсэг)
function cylInto(K, MT, b, a, c, r, lb, m = MT.yel) {
  const L = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]) || 1, t = Math.min(0.95, lb / L), p = lerp3(a, c, t);
  b.add(m, K.rodG(a, p, r, r, 16)); b.add(MT.chrome, K.rodG(lerp3(a, c, Math.max(0, t - 0.05)), c, r * 0.55, r * 0.55, 12));
  b.add(MT.dark, K.rodG(lerp3(a, c, -0.02), lerp3(a, c, 0.03), r * 1.15, r * 1.15, 16));
}
// цооногийн хэрэгсэлд зориулсан тойрог гинжит холбоос (босоо)
function chainInto(K, MT, b, x, z, y0, y1) {
  const n = Math.max(2, Math.floor((y1 - y0) / 0.14));
  for (let i = 0; i < n; i++) { const y = y0 + (i + 0.5) * ((y1 - y0) / n); b.add(MT.iron, (i % 2 ? K.box(0.035, 0.15, 0.07) : K.box(0.07, 0.15, 0.035)).translate(x, y, z)); }
}

/* ======================= явах анги ======================= */
function tfInto(K, MT, b, s) {
  const z = s * CZ;
  b.add(MT.yel, K.ext(K.shape([[-3.05, 1.12], [2.95, 1.12], [2.75, 0.62], [-2.85, 0.62]]), 0.46, 0.02).translate(0, 0, z));
  for (const x of RX) for (const ss of [-1, 1]) b.add(MT.yelD, K.box(0.3, 0.26, 0.05).translate(x, 0.6, z + ss * 0.2));
  for (const x of CRX) b.add(MT.yelD, K.box(0.16, 0.12, 0.3).translate(x, 1.12, z - s * 0.15));
  b.add(MT.yel, K.rbox(0.7, 0.5, 0.5, 0.03).translate(SPR.x + 0.45, SPR.y, z - s * 0.15));
  b.add(MT.dark, K.box(5.4, 0.04, 0.12).translate(-0.05, 1.14, z));
}
function sprInto(K, MT, b, s) {
  const { x, y, r } = SPR, z = s * CZ;
  b.add(MT.cast, K.ext(K.shape(K.gearPts(11, r * 0.84, r + 0.02), [K.circ(0, 0, 0.16, 16)]), 0.12, 0.01).translate(x, y, z));
  b.add(MT.cast, K.cylZ(0.24, 0.3, 24).translate(x, y, z));
  if (K.hi) for (let i = 0; i < 8; i++) { const a = (i * TAU) / 8; b.add(MT.steel, K.cylZ(0.022, 0.34, 6).translate(x + 0.19 * Math.cos(a), y + 0.19 * Math.sin(a), z)); }
}
function idlInto(K, MT, b, s) {
  const { x, y, r } = IDL, z = s * CZ;
  b.add(MT.cast, K.lathe([[0.1, -0.24], [r, -0.24], [r, -0.12], [r - 0.04, -0.09], [r - 0.04, 0.09], [r, 0.12], [r, 0.24], [0.1, 0.24]], 36).rotateX(Math.PI / 2).translate(x, y, z));
  b.add(MT.iron, K.cylZ(0.1, 0.62, 16).translate(x, y, z));
}
function tensInto(K, MT, b, s) {
  const z = s * CZ;
  b.add(MT.yelD, K.rbox(0.36, 0.32, 0.5, 0.03).translate(IDL.x - 0.38, IDL.y, z));
  b.add(MT.chrome, K.cylX(0.06, 0.9, 12).translate(IDL.x - 1.0, IDL.y, z));
  b.add(MT.iron, K.cylX(0.1, 0.55, 14).translate(IDL.x - 1.7, IDL.y, z));
  b.add(MT.red, K.cyl(0.025, 0.025, 0.12, 8).translate(IDL.x - 1.65, IDL.y + 0.13, z));
}
function rolInto(K, MT, b, x, s) {
  const z = s * CZ;
  b.add(MT.cast, K.lathe([[0.05, -0.26], [0.17, -0.26], [RR, -0.22], [RR, -0.14], [0.16, -0.1], [0.16, 0.1], [RR, 0.14], [RR, 0.22], [0.17, 0.26], [0.05, 0.26]], 24).rotateX(Math.PI / 2)
    .translate(x, RY, z));
}
function carInto(K, MT, b, x, s) { const z = s * CZ; b.add(MT.cast, K.cylZ(CRR, 0.3, 20).translate(x, CRY, z)); b.add(MT.iron, K.cylZ(0.04, 0.4, 8).translate(x, CRY, z - s * 0.05)); }
function fdInto(K, MT, b, s) {
  const z = s * (CZ - 0.42);
  b.add(MT.yelD, K.cylZ(0.4, 0.34, 32).translate(SPR.x, SPR.y, z));
  b.add(MT.dark, K.cylZ(0.34, 0.06, 28).translate(SPR.x, SPR.y, z + s * 0.2));
  if (K.hi) for (let i = 0; i < 12; i++) { const a = (i * TAU) / 12; b.add(MT.steel, K.cylZ(0.02, 0.38, 6).translate(SPR.x + 0.33 * Math.cos(a), SPR.y + 0.33 * Math.sin(a), z)); }
  b.add(MT.red, K.cylZ(0.03, 0.4, 8).translate(SPR.x + 0.25, SPR.y - 0.25, z));
}
function tmInto(K, MT, b, s) {
  const z = s * (CZ - 0.85);
  b.add(MT.hydM, K.cylZ(0.21, 0.42, 24).translate(SPR.x, SPR.y, z));
  b.add(MT.hydM, K.rbox(0.3, 0.2, 0.18, 0.02).translate(SPR.x, SPR.y + 0.22, z - s * 0.08));
  for (const d of [-0.07, 0.07]) b.add(MT.hyd, K.pipe([[SPR.x + d, SPR.y + 0.3, z - s * 0.08], [SPR.x + d + 0.2, FY0 - 0.1, z - s * 0.25], [SPR.x + 1.3, FY0 - 0.08, s * 0.9]], 0.02, 6));
}
function jackInto(K, MT, b, i) {
  const [x, z] = JK[i];
  b.add(MT.yel, K.cyl(0.15, 0.15, 1.5, 20).translate(x, 1.72, z));
  b.add(MT.dark, K.cyl(0.18, 0.18, 0.12, 20).translate(x, 2.45, z));
  b.add(MT.yelD, K.box(0.3, 0.4, 0.3).translate(x - (i === 2 ? -0.22 : 0.2), DK - 0.25, z - (i === 2 ? 0 : Math.sign(z) * 0.05)));
  b.add(MT.hyd, K.pipe([[x, 2.45, z], [x - 0.3, 2.55, z * 0.92], [x - 0.6, DK + 0.05, z * 0.8]], 0.02, 6));
}
function jackRodInto(K, MT, b, i) {
  const [x, z] = JK[i];
  b.add(MT.chrome, K.cyl(0.09, 0.09, 1.36, 14).translate(x, 0.94, z));
  b.add(MT.dark, K.rbox(0.6, 0.08, 0.6, 0.02).translate(x, 0.24, z));
  b.add(MT.iron, K.cyl(0.12, 0.14, 0.08, 14).translate(x, 0.32, z));
}

/* ======================= рам, байр ======================= */
function frameInto(K, MT, b) {
  const xm = (FX0 + FX1) / 2, Lx = FX1 - FX0;
  for (const s of [-1, 1]) b.add(MT.yel, K.box(Lx, 0.5, 0.35).translate(xm, FY0 + 0.25, s * 1.05));
  b.add(MT.dark, K.box(Lx, 0.05, 2 * DZ).translate(xm, DK - 0.025, 0));
  for (const s of [-1, 1]) b.add(MT.yel, K.box(Lx, 0.3, 0.06).translate(xm, DK - 0.18, s * (DZ - 0.03)));
  for (const x of [FX0 + 0.03, FX1 - 0.03]) b.add(MT.yel, K.box(0.06, 0.3, 2 * DZ).translate(x, DK - 0.18, 0));
  for (const x of [-5.6, -3.2, -0.6, 2.0, 4.6]) b.add(MT.yel, K.box(0.22, 0.4, 2 * DZ - 0.12).translate(x, DK - 0.25, 0));
  for (const x of [-2.0, 1.6]) { b.add(MT.yel, K.box(0.5, 0.42, 2 * CZ - 0.5).translate(x, 0.86, 0)); b.add(MT.yel, K.box(0.5, FY0 - 1.05, 0.7).translate(x, (FY0 + 1.07) / 2, 0)); }
  // өрмийн ширээ, тулгуур цамхаг, цамхгийн хэвтүүлэх тулгуур
  b.add(MT.yel, K.box(1.3, FY0 - 0.15 > 0 ? DK - FY0 : 0.5, 1.8).translate(5.25, (FY0 + DK) / 2, 0));
  for (const s of [-1, 1]) {
    b.add(MT.yel, K.ext(K.shape([[3.55, DK], [5.05, DK], [4.62, PIV[1] + 0.3], [3.98, PIV[1] + 0.3]]), 0.1, 0.01).translate(0, 0, s * 0.72));
    b.add(MT.yelD, K.rbox(0.36, 0.3, 0.2, 0.03).translate(MCB(s)[0], DK + 0.15, s * 0.72));
  }
  b.add(MT.steel, K.cylZ(0.11, 1.7, 16).translate(PIV[0], PIV[1], 0));
  // хашлага
  const R = (P) => railInto(K, MT, b, P, 1.0);
  R([[FX0 + 0.12, DK, 2.5], [1.15, DK, 2.5]]); R([[FX0 + 0.12, DK, -2.5], [1.75, DK, -2.5]]); R([[FX0 + 0.12, DK, -2.45], [FX0 + 0.12, DK, 2.45]]);
  R([[3.75, DK, 2.5], [FX1 - 0.1, DK, 2.5], [FX1 - 0.1, DK, 1.2]]); R([[3.75, DK, -2.5], [FX1 - 0.1, DK, -2.5], [FX1 - 0.1, DK, -1.2]]);
  // аккумляторын хайрцаг, агаарын гол шугам (тавцангаар цамхаг хүртэл)
  b.add(MT.dark, K.box(0.6, 0.5, 0.95).translate(0.95, DK + 0.25, 2.03));
  b.add(MT.air, K.pipe([[0.6, DK + 0.35, -0.55], [3.2, DK + 0.12, -0.55], [4.4, DK + 0.12, -0.6], [4.55, DK + 0.25, -0.72]], 0.05, 8));
  for (const d of [0.1, 0.2, 0.3]) b.add(MT.hyd, K.pipe([[0.6, DK + 0.25, 0.3 + d], [3.6, DK + 0.06, 0.25 + d], [4.4, DK + 0.06, -0.3 - d], [4.5, DK + 0.25, -0.62 - d * 0.3]], 0.022, 6));
}
function houseInto(K, MT, b, cut) {
  const H = MT.house, t = 0.06, Lx = HX1 - HX0, xc = (HX0 + HX1) / 2, h = HY - DK, yc = (HY + DK) / 2;
  b.add(H, K.box(t, h, 2 * HZ).translate(HX1 - t / 2, yc, 0));
  // ар хана: хөргөгчийн агаар орох сараалжтай нүх (z ±1.55, y DK+0.3 … DK+1.8)
  const gy0 = DK + 0.3, gy1 = DK + 1.8, gz = 1.55, xw = HX0 + t / 2;
  b.add(H, K.box(t, HY - gy1, 2 * HZ).translate(xw, (HY + gy1) / 2, 0)); b.add(H, K.box(t, gy0 - DK, 2 * HZ).translate(xw, (gy0 + DK) / 2, 0));
  for (const s of [-1, 1]) b.add(H, K.box(t, gy1 - gy0, HZ - gz).translate(xw, (gy0 + gy1) / 2, s * (HZ + gz) / 2));
  for (let y = gy0 + 0.08; y < gy1 - 0.04; y += 0.15) b.add(MT.dark, K.box(0.12, 0.035, 2 * gz).rotateZ(-0.6).translate(HX0 - 0.02, y, 0));
  for (const z of [-0.52, 0.52]) b.add(MT.dark, K.box(0.06, gy1 - gy0, 0.05).translate(HX0 - 0.02, (gy0 + gy1) / 2, z));
  b.add(H, K.box(Lx, h, t).translate(xc, yc, -HZ + t / 2));
  if (!cut) b.add(H, K.box(Lx, h, t).translate(xc, yc, HZ - t / 2)); else b.add(H, K.box(Lx, 0.35, t).translate(xc, DK + 0.175, HZ - t / 2));
  const ribs = (z, sg) => { for (let x = HX0 + 0.7; x < HX1 - 0.3; x += 1.0) b.add(MT.yelD, K.box(0.07, h - 0.08, 0.04).translate(x, yc, z + sg * 0.05)); };
  ribs(-HZ, -1); if (!cut) ribs(HZ, 1);
  const doors = (z, sg) => { for (const x of [-4.6, -2.3]) { b.add(MT.dark, K.box(1.0, 1.7, 0.03).translate(x, DK + 0.95, z + sg * 0.02));
    b.add(MT.steel, K.box(0.06, 0.04, 0.04).translate(x + 0.38, DK + 1.0, z + sg * 0.05));
    if (K.hi) for (let i = 0; i < 5; i++) b.add(MT.black, K.box(0.8, 0.04, 0.03).translate(x, DK + 1.45 + i * 0.07, z + sg * 0.035)); } };
  doors(-HZ, -1); if (!cut) doors(HZ, 1);
  // цамхгийн хэвтүүлэх тулгуур
  for (const s of [-1, 1]) b.add(MT.yel, K.box(0.16, PIV[1] - 0.05 - DK, 0.16).translate(-5.6, (PIV[1] - 0.05 + DK) / 2, s * 2.38));
  b.add(MT.yel, K.box(0.22, 0.18, 4.92).translate(-5.6, PIV[1] - 0.14, 0));
  b.add(MT.rubber, K.box(0.3, 0.06, 1.3).translate(-5.6, PIV[1] - 0.02, 0));
}
function roofInto(K, MT, b) {
  const Lx = HX1 - HX0, xc = (HX0 + HX1) / 2;
  b.add(MT.house, K.box(Lx + 0.08, 0.06, 2 * HZ + 0.08).translate(xc, HY + 0.03, 0));
  for (let x = HX0 + 0.5; x < HX1; x += 1.1) b.add(MT.yelD, K.box(0.06, 0.05, 2 * HZ).translate(x, HY + 0.085, 0));
  for (const x of [-4.4, -1.6]) { b.add(MT.dark, K.rbox(1.2, 0.06, 1.3, 0.02).translate(x, HY + 0.1, 0.7)); b.add(MT.steel, K.box(0.04, 0.05, 0.2).translate(x + 0.5, HY + 0.15, 0.7)); }
  b.add(MT.dark, K.cyl(0.3, 0.3, 0.05, 20).translate(-2.9, HY + 0.08, -1.1));
}

/* ======================= хөдөлгүүр, компрессор ======================= */
const ENG = { x0: -4.75, x1: -2.45 }, EX = (ENG.x0 + ENG.x1) / 2;
function emountInto(K, MT, b) {
  for (const s of [-1, 1]) b.add(MT.yelD, K.box(2.6, 0.12, 0.14).translate(EX, DK + 0.06, s * 0.52));
  for (const x of [ENG.x0 + 0.3, ENG.x1 - 0.3]) for (const s of [-1, 1]) { b.add(MT.rubber, K.cyl(0.08, 0.09, 0.1, 14).translate(x, DK + 0.17, s * 0.52));
    b.add(MT.dark, K.box(0.2, 0.03, 0.2).translate(x, DK + 0.235, s * 0.52)); }
}
function engInto(K, MT, b) {
  const y = DK + 0.25;
  b.add(MT.engine, K.rbox(2.0, 0.32, 0.72, 0.04).translate(EX, y + 0.18, 0));
  b.add(MT.engine, K.rbox(2.2, 0.72, 0.95, 0.05).translate(EX, y + 0.7, 0));
  for (const s of [-1, 1]) {
    b.add(MT.engine, K.rbox(2.0, 0.34, 0.42, 0.04).rotateX(s * 0.5).translate(EX, y + 1.15, s * 0.36));
    b.add(MT.dark, K.rbox(1.9, 0.1, 0.34, 0.03).rotateX(s * 0.5).translate(EX, y + 1.33, s * 0.45));
    b.add(MT.steel, K.pipe([[ENG.x0 + 0.2, y + 0.98, s * 0.58], [EX, y + 0.95, s * 0.62], [ENG.x1 - 0.1, y + 1.05, s * 0.58]], 0.05, 8));
  }
  b.add(MT.grey, K.rbox(1.8, 0.16, 0.3, 0.03).translate(EX, y + 1.35, 0));
  b.add(MT.engine, K.cylX(0.48, 0.25, 32).translate(ENG.x1 + 0.12, y + 0.6, 0));
  b.add(MT.dark, K.cylX(0.22, 0.1, 24).translate(ENG.x0 - 0.06, y + 0.55, 0));
  b.add(MT.dark, K.cylX(0.17, 0.08, 20).translate(ENG.x0 - 0.06, y + 0.95, 0.2));
  b.add(MT.black, K.pipe([[ENG.x0 - 0.09, y + 0.35, 0.05], [ENG.x0 - 0.09, y + 1.05, 0.36], [ENG.x0 - 0.09, y + 0.85, 0.02]], 0.02, 6, 0.1));
  // турбо, яндан
  b.add(MT.steel, K.cylZ(0.16, 0.22, 20).translate(ENG.x1 - 0.3, y + 1.55, 0.05));
  b.add(MT.steel, K.pipe([[ENG.x1 - 0.3, y + 1.6, -0.06], [ENG.x1 - 0.35, y + 1.85, -0.5], [-2.9, HY - 0.05, -1.1]], 0.08, 10, 0.2));
  b.add(MT.cool, K.pipe([[ENG.x0 + 0.1, y + 1.2, 0], [ENG.x0 - 0.4, y + 1.35, 0], [-5.75, DK + 1.7, 0.3]], 0.05, 8));
  b.add(MT.cool, K.pipe([[ENG.x0 + 0.1, y + 0.35, -0.3], [-5.5, DK + 0.4, -0.5], [-5.75, DK + 0.35, -0.6]], 0.05, 8));
  b.add(MT.red, K.cyl(0.06, 0.06, 0.18, 12).translate(EX - 0.5, y + 0.45, 0.52));
  b.add(MT.dark, K.cyl(0.07, 0.07, 0.22, 12).translate(EX + 0.4, y + 0.35, -0.52));
}
function pdriveInto(K, MT, b) {
  b.add(MT.engine, K.rbox(0.45, 1.25, 1.4, 0.04).translate(-2.18, DK + 0.92, 0));
  for (let i = 0; i < 3; i++) b.add(MT.dark, K.box(0.47, 0.04, 1.42).translate(-2.18, DK + 0.5 + i * 0.4, 0));
  b.add(MT.dark, K.cyl(0.05, 0.05, 0.22, 10).translate(-2.25, DK + 1.62, 0.4));
}
const PUMPS = [[-1.68, DK + 1.25, 0.55], [-1.68, DK + 1.25, -0.55], [-1.68, DK + 0.5, 0.55]];
function pumpInto(K, MT, b, i) {
  const [x, y, z] = PUMPS[i];
  b.add(MT.hydM, K.cylX(0.15, 0.45, 20).translate(x, y, z));
  b.add(MT.hydM, K.rbox(0.18, 0.3, 0.3, 0.03).translate(x + 0.3, y, z));
  b.add(MT.dark, K.cylX(0.17, 0.05, 20).translate(x - 0.24, y, z));
  b.add(MT.hyd, K.cyl(0.035, 0.035, 0.12, 8).translate(x + 0.3, y + 0.2, z));
}
function compInto(K, MT, b) {
  b.add(MT.airM, K.rbox(1.25, 0.7, 0.64, 0.05).translate(-1.15, DK + 0.95, 0));
  for (const s of [-1, 1]) b.add(MT.airM, K.cylX(0.3, 1.1, 28).translate(-1.15, DK + 1.02, s * 0.13));
  b.add(MT.airM, K.cyl(0.15, 0.15, 0.3, 20).translate(-0.8, DK + 1.42, 0));
  b.add(MT.dark, K.cylX(0.36, 0.12, 28).translate(-1.82, DK + 1.0, 0));
  for (const s of [-1, 1]) b.add(MT.dark, K.box(1.0, 0.12, 0.14).translate(-1.15, DK + 0.56, s * 0.25));
  b.add(MT.air, K.pipe([[-0.8, DK + 1.57, 0], [-0.8, DK + 1.8, 0], [-2.9, DK + 1.9, 0.9], [-3.3, DK + 1.95, 1.1]], 0.07, 8));
}
const RCV = [0.1, -1.55];
function recvInto(K, MT, b) {
  const [x, z] = RCV;
  b.add(MT.airM, K.lathe([[0.001, DK + 0.12], [0.26, DK + 0.16], [0.38, DK + 0.32], [0.38, DK + 1.45], [0.26, DK + 1.62], [0.001, DK + 1.66]], 28).translate(x, 0, z));
  for (let k = 0; k < 3; k++) { const a = (k * TAU) / 3; b.add(MT.dark, K.box(0.06, 0.2, 0.06).translate(x + 0.32 * Math.cos(a), DK + 0.1, z + 0.32 * Math.sin(a))); }
  b.add(MT.red, K.cyl(0.04, 0.05, 0.16, 10).translate(x + 0.1, DK + 1.72, z));
  b.add(MT.air, K.cyl(0.07, 0.07, 0.16, 12).translate(x - 0.1, DK + 1.72, z));
  b.add(MT.glass, K.box(0.03, 0.2, 0.06).translate(x + 0.38, DK + 0.8, z));
  b.add(MT.air, K.pipe([[x - 0.1, DK + 1.8, z], [x + 0.3, DK + 1.85, z + 0.4], [HX1 - 0.05, DK + 0.35, -0.55]], 0.05, 8));
}
function dhoseInto(K, MT, b) { b.add(MT.air, K.pipe([[-0.5, DK + 1.1, -0.28], [-0.35, DK + 1.15, -0.9], [RCV[0] - 0.3, DK + 1.25, RCV[1] + 0.05]], 0.055, 8)); }
function coolerInto(K, MT, b) {
  b.add(MT.cool, K.box(0.28, 1.8, 3.1).translate(-5.97, DK + 1.05, 0));
  if (K.hi) for (let i = 0; i < 16; i++) b.add(MT.dark, K.box(0.3, 0.02, 3.0).translate(-5.97, DK + 0.25 + i * 0.11, 0));
  for (const y of [DK + 0.1, DK + 2.0]) b.add(MT.cool, K.box(0.34, 0.14, 3.15).translate(-5.97, y, 0));
  b.add(MT.dark, K.box(0.1, 1.8, 0.08).translate(-5.8, DK + 1.05, 1.55)); b.add(MT.dark, K.box(0.1, 1.8, 0.08).translate(-5.8, DK + 1.05, -1.55));
}
function fanInto(K, MT, b) {
  const c = [-5.6, DK + 1.05, 0];
  b.add(MT.dark, K.lathe([[0.78, -0.12], [0.84, -0.12], [0.84, 0.12], [0.8, 0.14]], 40).rotateZ(-Math.PI / 2).translate(...c));
  for (let i = 0; i < 8; i++) { const a = (i * TAU) / 8; b.add(MT.black, K.box(0.03, 0.6, 0.16).rotateX(a).translate(0, 0.42 * Math.cos(a), 0.42 * Math.sin(a)).rotateX(0).translate(...c)); }
  b.add(MT.hydM, K.cylX(0.14, 0.28, 18).translate(c[0] + 0.2, c[1], c[2]));
  for (const s of [-1, 1]) b.add(MT.dark, K.box(0.06, 0.06, 1.6).translate(c[0] + 0.2, c[1] + s * 0.55, 0));
}
function airfInto(K, MT, b) {
  for (const s of [-1, 1]) {
    b.add(MT.grey, K.cylX(0.2, 0.75, 22).translate(-3.3, DK + 1.95, s * 1.15));
    b.add(MT.dark, K.cylX(0.21, 0.06, 22).translate(-3.68, DK + 1.95, s * 1.15));
    b.add(MT.black, K.pipe([[-2.92, DK + 1.95, s * 1.15], [-2.7, DK + 1.9, s * 0.6], [-2.15, DK + 1.8, s * 0.12]], 0.07, 8));
  }
}
function muffInto(K, MT, b) {
  b.add(MT.steel, K.cyl(0.25, 0.25, 0.36, 22).translate(-2.9, HY + 0.24, -1.1));
  b.add(MT.dark, K.cyl(0.26, 0.26, 0.04, 22).translate(-2.9, HY + 0.43, -1.1));
  b.add(MT.steel, K.rodG([-2.9, HY + 0.4, -1.1], [-2.65, HY + 0.52, -1.1], 0.07, 0.07, 10));
}
function ftankInto(K, MT, b) {
  b.add(MT.fuel, K.rbox(2.0, 0.95, 0.65, 0.05).translate(-3.6, DK + 0.53, -1.82));
  b.add(MT.dark, K.cyl(0.07, 0.07, 0.1, 12).translate(-4.3, DK + 1.05, -1.82));
  b.add(MT.lamp, K.box(0.02, 0.4, 0.06).translate(-3.6, DK + 0.55, -1.49));
}
function flineInto(K, MT, b) {
  b.add(MT.fuel, K.pipe([[-3.0, DK + 0.35, -1.49], [-3.1, DK + 0.4, -1.0], [-3.4, DK + 0.9, -0.52]], 0.02, 6));
  b.add(MT.fuel, K.pipe([[-3.9, DK + 1.0, -0.52], [-3.9, DK + 0.7, -1.0], [-4.0, DK + 1.0, -1.49]], 0.016, 6));
  b.add(MT.fuel, K.cyl(0.07, 0.07, 0.24, 12).translate(-3.25, DK + 0.75, -1.05));
}

/* ======================= гидравлик, тоос сорогч ======================= */
function htankInto(K, MT, b) {
  b.add(MT.hydM, K.rbox(1.1, 1.35, 0.92, 0.04).translate(-0.2, DK + 0.68, 1.68));
  b.add(MT.glass, K.box(0.03, 0.4, 0.07).translate(0.36, DK + 0.75, 1.68));
  b.add(MT.dark, K.cyl(0.06, 0.06, 0.12, 12).translate(0.1, DK + 1.42, 1.95));
  b.add(MT.red, K.cyl(0.05, 0.05, 0.06, 12).translate(-0.6, DK + 1.39, 1.95));
}
function filtInto(K, MT, b) { for (const x of [-0.55, -0.25]) { b.add(MT.hydM, K.cyl(0.09, 0.09, 0.3, 16).translate(x, DK + 1.5, 1.6)); b.add(MT.dark, K.cyl(0.095, 0.095, 0.05, 16).translate(x, DK + 1.66, 1.6)); } }
function valveInto(K, MT, b) {
  for (let i = 0; i < 6; i++) b.add(MT.hydM, K.box(0.5, 0.36, 0.1).translate(0.22, DK + 0.75, 0.3 + i * 0.11));
  for (const z of [0.25, 0.92]) b.add(MT.hydM, K.box(0.52, 0.4, 0.08).translate(0.22, DK + 0.75, z));
  for (let i = 0; i < 6; i++) b.add(MT.chrome, K.cylX(0.02, 0.14, 8).translate(0.52, DK + 0.75, 0.3 + i * 0.11));
  b.add(MT.dark, K.box(0.5, 0.5, 0.8).translate(0.22, DK + 0.3, 0.6));
}
function accumInto(K, MT, b) { b.add(MT.hydM, K.lathe([[0.001, DK + 0.2], [0.09, DK + 0.22], [0.12, DK + 0.32], [0.12, DK + 0.75], [0.08, DK + 0.85], [0.03, DK + 0.88], [0.001, DK + 0.88]], 18).translate(0.3, 0, -0.25));
  b.add(MT.dark, K.box(0.3, 0.2, 0.3).translate(0.3, DK + 0.1, -0.25)); }
function hlinesInto(K, MT, b) {
  const H = (P, r = 0.025) => b.add(MT.hyd, K.pipe(P, r, 6, 0.15));
  for (const [x, y, z] of PUMPS) H([[x + 0.4, y, z], [x + 0.7, y + 0.15, z * 0.9], [0.0, DK + 1.05, 0.5 + z * 0.2], [0.05, DK + 0.85, 0.62]]);
  H([[0.45, DK + 0.75, 0.95], [0.5, DK + 0.6, 1.05], [0.55, DK + 0.4, 0.5]], 0.028);
  H([[0.2, DK + 0.55, 0.95], [0.1, DK + 0.5, 1.2], [-0.2, DK + 0.4, 1.22]], 0.03);
  H([[0.3, DK + 0.88, -0.25], [0.3, DK + 1.05, 0.1], [0.15, DK + 0.95, 0.3]], 0.02);
  for (const [x, y, z] of PUMPS) H([[x - 0.05, y - 0.17, z], [x + 0.2, DK + 0.25, z * 1.4], [-0.6, DK + 0.25, 1.25], [-0.6, DK + 0.4, 1.22]], 0.035);
}
const DCZ = [-1.75, 0];
function dcollInto(K, MT, b) {
  b.add(MT.grey, K.lathe([[0.06, DK + 0.25], [0.12, DK + 0.25], [0.42, DK + 0.85], [0.42, DK + 1.9], [0.2, DK + 2.0], [0.001, DK + 2.0]], 26).translate(2.2, 0, DCZ[0]));
  b.add(MT.grey, K.rbox(0.85, 1.75, 1.35, 0.04).translate(3.15, DK + 0.98, -1.72));
  b.add(MT.dark, K.box(0.03, 1.2, 0.95).translate(3.59, DK + 0.95, -1.72));
  for (const s of [-1, 1]) b.add(MT.steel, K.box(0.05, 0.05, 0.06).translate(3.61, DK + 0.95 + s * 0.4, -1.3));
  b.add(MT.grey, K.pipe([[2.45, DK + 1.7, -1.75], [2.75, DK + 1.7, -1.72]], 0.14, 10));
  b.add(MT.rubber, K.cyl(0.07, 0.1, 0.4, 14).translate(2.2, DK + 0.05, DCZ[0]));
  for (const [x, z] of [[1.85, -2.1], [2.55, -2.1], [1.85, -1.4], [2.55, -1.4]]) b.add(MT.dark, K.box(0.06, 0.6, 0.06).translate(x, DK + 0.3, z));
}
function dfanInto(K, MT, b) {
  b.add(MT.grey, K.cyl(0.3, 0.3, 0.3, 24).translate(3.15, DK + 2.03, -1.72));
  b.add(MT.hydM, K.cyl(0.11, 0.11, 0.28, 16).translate(3.15, DK + 2.32, -1.72));
  b.add(MT.grey, K.pipe([[3.4, DK + 2.03, -1.72], [3.7, DK + 2.05, -1.72], [3.75, DK + 2.3, -1.72]], 0.1, 10));
  for (const d of [-0.05, 0.05]) b.add(MT.hyd, K.pipe([[3.15 + d, DK + 2.45, -1.72], [3.0 + d, DK + 2.4, -1.2], [2.6, DK + 0.2, -0.9], [1.2, DK + 0.08, -0.6]], 0.016, 6));
}
function dfiltInto(K, MT, b) { for (const [x, z] of [[2.95, -2.05], [3.35, -2.05], [2.95, -1.4], [3.35, -1.4]]) { b.add(MT.white, K.cyl(0.13, 0.13, 0.75, 18).translate(x, DK + 1.55, z));
  b.add(MT.dark, K.cyl(0.14, 0.14, 0.05, 18).translate(x, DK + 1.94, z)); } }
const DUCT = [[PX, 1.0, -0.56], [5.0, 1.0, -1.5], [4.4, 1.15, -2.72], [3.1, 1.6, -2.75], [2.35, DK + 1.55, -2.6], [2.25, DK + 1.55, -2.17]];
function ductInto(K, MT, b) { b.add(MT.dark, K.pipe(DUCT, 0.12, 10, 0.3)); if (K.hi) for (let i = 1; i < 5; i++) { const p = DUCT[i]; b.add(MT.black, K.cyl(0.14, 0.14, 0.05, 14).translate(p[0], p[1], p[2])); } }
function wtankInto(K, MT, b) { b.add(MT.stand, K.rbox(0.95, 1.05, 0.95, 0.05).translate(1.25, DK + 0.53, -1.9)); b.add(MT.dark, K.cyl(0.08, 0.08, 0.08, 12).translate(1.0, DK + 1.09, -1.9));
  b.add(MT.lamp, K.box(0.03, 0.5, 0.05).translate(1.73, DK + 0.55, -1.9)); }
function wpumpInto(K, MT, b) {
  b.add(MT.hydM, K.cylX(0.08, 0.25, 14).translate(1.25, DK + 0.12, -1.2));
  b.add(MT.stand, K.rbox(0.18, 0.18, 0.18, 0.02).translate(1.48, DK + 0.12, -1.2));
  b.add(MT.stand, K.pipe([[1.6, DK + 0.12, -1.2], [3.6, DK + 0.06, -1.0], [4.5, DK + 0.06, -0.8], [4.7, 1.4, -0.7], [PX - 0.3, 1.35, -0.3]], 0.018, 6));
}

/* ======================= цамхаг, өрмийн хэрэгсэл ======================= */
function mastInto(K, MT, b, lights) {
  const H = MY1 - MY0, yc = (MY0 + MY1) / 2, xr = MX0 + 0.07, xf = MX1 - 0.07;
  for (const x of [xr, xf]) for (const s of [-1, 1]) b.add(MT.yel, K.box(0.14, H, 0.14).translate(x, yc, s * MZ));
  for (const s of [-1, 1]) for (let y = MY0 + 0.4, i = 0; y < MY1 - 0.6; y += 1.0, i++) b.add(MT.yel, K.bar([i % 2 ? xr : xf, y, s * MZ], [i % 2 ? xf : xr, y + 1.0, s * MZ], 0.06, 0.06));
  for (let y = MY0 + 0.4; y < MY1; y += 1.5) b.add(MT.yel, K.box(0.07, 0.07, 2 * MZ).translate(xr, y, 0));
  for (let y = MY0 + 0.4, i = 0; y < MY1 - 1.5; y += 1.5, i++) b.add(MT.yel, K.bar([xr, y, (i % 2 ? 1 : -1) * MZ], [xr, y + 1.5, (i % 2 ? -1 : 1) * MZ], 0.05, 0.05));
  for (const y of [MY0 + 0.1, MY1 - 0.15]) b.add(MT.yel, K.box(0.07, 0.14, 2 * MZ).translate(xf, y, 0));
  b.add(MT.yelD, K.box(MX1 - MX0 + 0.1, 0.1, 2 * MZ + 0.2).translate((MX0 + MX1) / 2, MY1 + 0.05, 0));
  for (const s of [-1, 1]) { b.add(MT.bright, K.box(0.04, H - 1.2, 0.08).translate(xf + 0.09, yc, s * (MZ - 0.05))); b.add(MT.yelD, K.rbox(0.3, 0.3, 0.12, 0.02).translate(MX0 - 0.02, MCA, s * 0.66)); }
  b.add(MT.yelD, K.rbox(0.28, 0.4, 0.5, 0.03).translate(MX0 + 0.05, PIV[1], 0));
  b.add(MT.iron, K.lathe([[0.15, -0.08], [0.24, -0.08], [0.24, 0.08], [0.15, 0.08], [0.15, -0.08]], 24).translate(PX, MY0 + 0.3, 0));
  for (const s of [-1, 1]) b.add(MT.yel, K.bar([PX + 0.18, MY0 + 0.3, s * 0.12], [xf, MY0 + 0.3, s * MZ], 0.06, 0.06));
  if (K.hi) for (let y = MY0 + 1.2; y < MY1 - 1; y += 2.0) b.add(MT.dark, K.box(0.03, 0.12, 0.2).translate(xr - 0.08, y, 0));
  if (lights) for (const [y, s] of [[MY1 - 0.4, 1], [MY1 - 0.4, -1], [12.0, 1], [7.0, -1]]) lampInto(K, MT, b, [xf + 0.15, y, s * 0.7], s * 0.4, 0.6, 1.0);
}
function crownInto(K, MT, b) {
  b.add(MT.yelD, K.rbox(0.85, 0.3, 0.95, 0.03).translate(4.95, MY1 - 0.35, 0));
  for (const s of [-1, 1]) { b.add(MT.cast, K.lathe([[0.06, -0.05], [0.32, -0.05], [0.28, 0], [0.32, 0.05], [0.06, 0.05]], 26).rotateX(Math.PI / 2).translate(5.0, MY1 - 0.85, s * 0.3));
    b.add(MT.yelD, K.box(0.7, 0.5, 0.04).translate(5.0, MY1 - 0.75, s * 0.38)); }
  b.add(MT.steel, K.cylZ(0.05, 0.9, 10).translate(5.0, MY1 - 0.85, 0));
}
function fcylInto(K, MT, b) {
  b.add(MT.yel, K.cyl(0.13, 0.13, 8.2, 22).translate(4.72, 7.3, 0));
  b.add(MT.chrome, K.cyl(0.075, 0.075, 7.8, 16).translate(4.72, 15.3, 0));
  b.add(MT.dark, K.cyl(0.16, 0.16, 0.2, 20).translate(4.72, 11.4, 0));
  b.add(MT.yelD, K.rbox(0.3, 0.3, 0.8, 0.03).translate(4.78, 19.35, 0));
  for (const s of [-1, 1]) b.add(MT.cast, K.cylZ(0.22, 0.08, 22).translate(4.85, 19.35, s * 0.3));
  b.add(MT.yelD, K.rbox(0.3, 0.3, 0.4, 0.03).translate(4.72, 3.1, 0));
  for (const d of [-0.05, 0.05]) b.add(MT.hyd, K.pipe([[4.6 + d, 3.3, 0.1], [4.5 + d, 2.9, 0.4], [4.45, DK + 0.25, 0.62]], 0.02, 6));
}
function chainsInto(K, MT, b) {
  for (const s of [-1, 1]) {
    const z = s * 0.3;
    chainInto(K, MT, b, 5.0, z, HEADY + 0.65, MY1 - 1.17);
    chainInto(K, MT, b, 4.72, z, 19.6, MY1 - 1.17);
    chainInto(K, MT, b, 5.0, z, 2.95, HEADY - 0.65);
    b.add(MT.cast, K.cylZ(0.13, 0.08, 16).translate(4.86, 2.85, z));
    b.add(MT.yelD, K.box(0.4, 0.3, 0.05).translate(4.86, 2.85, z + s * 0.06));
  }
}
function rheadInto(K, MT, b) {
  b.add(MT.yelD, K.rbox(0.85, 1.2, 0.9, 0.06).translate(PX, HEADY, 0));
  b.add(MT.dark, K.box(0.87, 0.08, 0.92).translate(PX, HEADY + 0.2, 0));
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) b.add(MT.yelD, K.box(0.05, 0.85, 0.03).translate(PX - 0.3 + i * 0.2, HEADY - 0.15, s * 0.465));
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) b.add(MT.steel, K.cyl(0.025, 0.025, 0.03, 8).rotateX(Math.PI / 2).translate(PX - 0.34 + i * 0.17, HEADY + 0.2, s * 0.47));
  b.add(MT.iron, K.lathe([[0.06, HEADY + 0.6], [0.2, HEADY + 0.6], [0.2, HEADY + 0.68], [0.12, HEADY + 0.72], [0.06, HEADY + 0.72]], 22).translate(PX, 0, 0));
  b.add(MT.air, K.pipe([[PX, HEADY + 0.88, 0], [PX, HEADY + 1.05, 0], [PX - 0.05, HEADY + 1.2, -0.12]], 0.08, 10, 0.12));
  for (const s of [-1, 1]) for (const d of [-0.45, 0.45]) b.add(MT.wear, K.box(0.18, 0.3, 0.1).translate(MX1 - 0.04, HEADY + d, s * (MZ - 0.12)));
  b.add(MT.iron, K.cyl(0.12, 0.12, 0.35, 18).translate(PX, HEADY - 0.75, 0));
  b.add(MT.air, K.cyl(0.1, 0.1, 0.3, 16).translate(PX, HEADY + 0.75, 0));
  for (const s of [-1, 1]) for (const d of [-0.62, 0.62]) b.add(MT.dark, K.box(0.12, 0.1, 0.12).translate(5.0, HEADY + d, s * 0.3));
  b.add(MT.red, K.cyl(0.04, 0.04, 0.08, 10).translate(PX - 0.3, HEADY + 0.64, 0.35));
}
function rmotInto(K, MT, b, i) {
  const z = i ? -0.27 : 0.27;
  b.add(MT.hydM, K.cyl(0.14, 0.14, 0.42, 20).translate(4.92, HEADY + 0.82, z));
  b.add(MT.dark, K.cyl(0.17, 0.17, 0.06, 20).translate(4.92, HEADY + 0.63, z));
  b.add(MT.hydM, K.rbox(0.16, 0.12, 0.16, 0.02).translate(4.92, HEADY + 1.08, z));
}
function hoseInto(K, MT, b) {
  b.add(MT.air, K.pipe([[4.55, DK + 0.25, -0.72], [4.55, 6.0, -0.74], [4.62, 10.5, -0.78], [4.9, 15.3, -0.55], [PX, HEADY + 1.25, -0.2], [PX, HEADY + 0.95, 0]], 0.065, 8, 0.4));
  for (const d of [0.08, 0.16]) for (const s of [-1, 1]) b.add(MT.hyd, K.pipe([[4.5 + d * 0.2, DK + 0.25, -0.62 - d * 0.3], [4.45, 6.0, -0.62 - d], [4.5, 10.5, -0.66 - d], [4.75, 15.0, -0.45 - d],
    [4.9, HEADY + 1.2, s * 0.27], [4.92, HEADY + 1.1, s * 0.27]], 0.022, 6, 0.4));
  for (let y = 4; y < 11; y += 2.2) b.add(MT.dark, K.box(0.12, 0.08, 0.35).translate(4.45, y, -0.75));
}
const CAR = [4.86, -1.02];
function carouselInto(K, MT, b) {
  const [x, z] = CAR;
  for (const y of [3.7, 13.0]) { b.add(MT.yelD, K.cyl(0.44, 0.44, 0.08, 28).translate(x, y, z)); b.add(MT.yel, K.bar([x, y, z], [MX0 + 0.07, y, -MZ], 0.1, 0.12)); }
  b.add(MT.iron, K.cyl(0.07, 0.07, 9.5, 12).translate(x, 8.35, z));
  for (let k = 0; k < 3; k++) { const a = 0.6 + (k * TAU) / 4, rx = x + 0.28 * Math.cos(a), rz = z + 0.28 * Math.sin(a);
    b.add(MT.steel, K.cyl(PIPE.r, PIPE.r, 9.0, 18).translate(rx, 8.35, rz)); for (const y of [4.0, 12.7]) b.add(MT.iron, K.cyl(0.125, 0.125, 0.3, 18).translate(rx, y, rz)); }
  b.add(MT.hydM, K.cyl(0.08, 0.08, 0.25, 12).translate(x, 13.2, z));
}
function pipeInto(K, MT, b) {
  const { y0, y1, r } = PIPE;
  b.add(MT.steel, K.cyl(r, r, y1 - y0 - 0.6, 20).translate(PX, (y0 + y1) / 2, 0));
  b.add(MT.iron, K.cyl(0.125, 0.125, 0.32, 20).translate(PX, y1 - 0.16, 0));
  b.add(MT.iron, K.cyl(0.125, 0.125, 0.32, 20).translate(PX, y0 + 0.16, 0));
  for (const s of [-1, 1]) b.add(MT.dark, K.box(0.05, 0.22, 0.2).translate(PX + s * 0.105, y0 + 0.5, 0));
}
function bitInto(K, MT, b) {
  b.add(MT.dark, K.lathe([[0.001, 0.36], [0.1, 0.36], [BIT_R, 0.42], [0.12, 0.52], [0.08, 0.56], [0.001, 0.56]], 22).translate(PX, 0, 0));
  b.add(MT.iron, K.cyl(0.075, 0.08, 0.06, 18).translate(PX, 0.585, 0));
  for (let k = 0; k < 3; k++) { const a = (k * TAU) / 3, c = Math.cos(a), s = Math.sin(a);
    b.add(MT.wear, K.cyl(0.02, 0.078, 0.13, 14).rotateZ(-0.95).rotateY(-a).translate(PX + 0.06 * c, 0.27, 0.06 * s));
    b.add(MT.dark, K.box(0.05, 0.16, 0.06).rotateY(-a).translate(PX + 0.11 * c, 0.36, 0.11 * s)); }
}
function bushInto(K, MT, b) { b.add(MT.iron, K.lathe([[0.13, DK - 0.06], [0.32, DK - 0.06], [0.32, DK + 0.06], [0.13, DK + 0.06], [0.13, DK - 0.06]], 28).translate(PX, 0, 0));
  if (K.hi) for (let i = 0; i < 6; i++) { const a = (i * TAU) / 6; b.add(MT.steel, K.cyl(0.025, 0.025, 0.04, 8).translate(PX + 0.25 * Math.cos(a), DK + 0.075, 0.25 * Math.sin(a))); } }
function hoodInto(K, MT, b) {
  const x0 = 4.6, x1 = 5.7, z0 = -0.55, z1 = 0.55, y0 = 0.45, y1 = 1.5, yc = (y0 + y1) / 2, h = y1 - y0;
  b.add(MT.dark, K.box(0.04, h, z1 - z0).translate(x0, yc, 0)); b.add(MT.dark, K.box(0.04, h, z1 - z0).translate(x1, yc, 0));
  b.add(MT.dark, K.box(x1 - x0, h, 0.04).translate((x0 + x1) / 2, yc, z0)); b.add(MT.dark, K.box(x1 - x0, h, 0.04).translate((x0 + x1) / 2, yc, z1));
  for (const [cx, cz, w, d] of [[x0, 0, 0.05, z1 - z0], [x1, 0, 0.05, z1 - z0], [(x0 + x1) / 2, z0, x1 - x0, 0.05], [(x0 + x1) / 2, z1, x1 - x0, 0.05]]) b.add(MT.rubber, K.box(w, 0.4, d).translate(cx, 0.25, cz));
  for (const s of [-1, 1]) cylInto(K, MT, b, [x1 - 0.1, y1, s * 0.4], [x1 - 0.1, FY0 + 0.05, s * 0.4], 0.05, 0.12, MT.hydM);
}
function wrenchInto(K, MT, b) {
  b.add(MT.yelD, K.box(0.55, 0.08, 0.7).translate(5.6, DK + 0.04, 0));
  b.add(MT.iron, K.ext(K.shape([[-0.15, -0.3], [0.15, -0.3], [0.15, 0.3], [-0.15, 0.3], [-0.15, 0.14], [0.02, 0.14], [0.02, -0.14], [-0.15, -0.14]]), 0.06, 0.005).applyMatrix4(K.XZ)
    .translate(PX + 0.22, DK + 0.13, 0));
  cylInto(K, MT, b, [5.85, DK + 0.18, 0.28], [5.45, DK + 0.18, 0.24], 0.05, 0.25, MT.hydM);
}

/* ======================= цахилгаан, бүхээг ======================= */
function cabInto(K, MT, b) {
  const { x0, x1, z0, z1, y0, y1 } = CAB, xc = (x0 + x1) / 2, zc = (z0 + z1) / 2, hh = y1 - y0;
  b.add(MT.cabin, K.box(x1 - x0, 0.12, z1 - z0).translate(xc, y0 + 0.06, zc));
  b.add(MT.cabin, K.rbox(x1 - x0 + 0.06, 0.12, z1 - z0 + 0.06, 0.04).translate(xc, y1 - 0.06, zc));
  for (const [x, z] of [[x0, z0], [x0, z1], [x1, z0], [x1, z1]]) b.add(MT.yel, K.box(0.1, hh, 0.1).translate(x, y0 + hh / 2, z));
  b.add(MT.cabin, K.box(0.05, hh * 0.55, z1 - z0).translate(x0 + 0.02, y0 + hh * 0.3, zc));
  b.add(MT.glass, K.box(0.03, hh * 0.85, z1 - z0 - 0.1).translate(x1, y0 + hh * 0.52, zc));
  b.add(MT.glass, K.box(x1 - x0 - 0.1, hh * 0.6, 0.03).translate(xc, y0 + hh * 0.62, z0));
  b.add(MT.glass, K.box(x1 - x0 - 0.1, hh * 0.6, 0.03).translate(xc, y0 + hh * 0.62, z1));
  b.add(MT.cabin, K.box(x1 - x0, hh * 0.32, 0.04).translate(xc, y0 + hh * 0.17, z0)); b.add(MT.cabin, K.box(x1 - x0, hh * 0.32, 0.04).translate(xc, y0 + hh * 0.17, z1));
  b.add(MT.dark, K.box(0.04, hh * 0.85, 0.04).translate(xc + 0.2, y0 + hh * 0.5, z1 + 0.02));
  b.add(MT.black, K.rbox(0.5, 0.12, 0.5, 0.03).translate(xc - 0.1, y0 + 0.5, zc));
  b.add(MT.black, K.rbox(0.08, 0.6, 0.48, 0.03).rotateZ(0.15).translate(xc - 0.4, y0 + 0.85, zc));
  for (const s of [-1, 1]) { b.add(MT.dark, K.rbox(0.4, 0.45, 0.16, 0.03).translate(xc + 0.1, y0 + 0.42, zc + s * 0.42)); b.add(MT.black, K.cyl(0.02, 0.02, 0.15, 8).translate(xc + 0.2, y0 + 0.72, zc + s * 0.42)); }
  b.add(MT.dark, K.rbox(0.22, 0.35, 0.7, 0.03).rotateZ(-0.3).translate(x1 - 0.25, y0 + 1.05, zc));
  b.add(MT.black, K.box(0.02, 0.6, 0.02).rotateX(0.4).translate(x1 + 0.03, y0 + hh * 0.5, zc));
}
function hvacInto(K, MT, b) { b.add(MT.cabin, K.rbox(0.9, 0.22, 0.9, 0.04).translate(2.15, CAB.y1 + 0.11, 1.7));
  if (K.hi) for (let i = 0; i < 6; i++) b.add(MT.black, K.box(0.7, 0.02, 0.02).translate(2.15, CAB.y1 + 0.225, 1.4 + i * 0.12)); }
function ladderInto(K, MT, b) { stairInto(K, MT, b, [3.55, DK, 2.78], [4.95, 0.2, 2.78], 0.6); b.add(MT.dark, K.box(0.4, 0.05, 0.7).translate(3.4, DK - 0.02, 2.78)); }
function batInto(K, MT, b, i) {
  const z = i ? 2.25 : 1.8;
  b.add(MT.black, K.rbox(0.5, 0.26, 0.4, 0.02).translate(0.95, DK + 0.38, z));
  b.add(MT.red, K.cyl(0.03, 0.03, 0.05, 10).translate(0.78, DK + 0.53, z + 0.1)); b.add(MT.dark, K.cyl(0.03, 0.03, 0.05, 10).translate(1.12, DK + 0.53, z + 0.1));
  b.add(MT.ele, K.pipe([[0.78, DK + 0.56, z + 0.1], [0.72, DK + 0.75, z], [0.66, DK + 0.9, 1.95]], 0.02, 6));
}
function mdiscInto(K, MT, b) { b.add(MT.eleBox, K.rbox(0.1, 0.28, 0.24, 0.02).translate(0.66, DK + 1.0, 1.95)); b.add(MT.red, K.box(0.06, 0.12, 0.04).translate(0.74, DK + 1.0, 1.95)); }
function altInto(K, MT, b) { b.add(MT.grey, K.cylX(0.13, 0.26, 20).translate(ENG.x0 + 0.15, DK + 1.35, 0.55)); b.add(MT.dark, K.cylX(0.08, 0.05, 14).translate(ENG.x0 - 0.02, DK + 1.35, 0.55)); }
function startInto(K, MT, b) { b.add(MT.dark, K.cylX(0.1, 0.4, 18).translate(ENG.x1 + 0.0, DK + 0.55, -0.55)); b.add(MT.dark, K.cylX(0.05, 0.2, 12).translate(ENG.x1 - 0.05, DK + 0.7, -0.55)); }
function panelInto(K, MT, b) { cabinetInto(K, MT, b, 0.74, DK + 0.6, -0.52, 0.26, 1.3, 0.75, "+x"); }
function ecuInto(K, MT, b) { b.add(MT.eleBox, K.rbox(0.36, 0.26, 0.06, 0.02).translate(-3.7, DK + 1.0, -0.56)); b.add(MT.black, K.box(0.08, 0.06, 0.05).translate(-3.55, DK + 1.0, -0.6)); }
function dcmInto(K, MT, b) { b.add(MT.eleBox, K.rbox(0.25, 0.4, 0.5, 0.02).translate(1.5, DK + 1.0, 1.7)); b.add(MT.black, K.box(0.02, 0.25, 0.35).translate(1.63, DK + 1.0, 1.7)); }
function harnInto(K, MT, b) {
  const E = (P, r = 0.025) => b.add(MT.ele, K.pipe(P, r, 6, 0.15));
  E([[0.66, DK + 0.85, 1.95], [0.62, DK + 0.2, 1.4], [-1.0, DK + 0.1, 0.9], [ENG.x1 + 0.1, DK + 0.5, -0.6]], 0.03);
  E([[0.74, DK + 0.65, -0.2], [0.9, DK + 0.08, 0.3], [1.4, DK + 0.08, 1.1], [1.5, DK + 0.8, 1.6]]);
  E([[0.62, DK + 1.2, -0.52], [-1.5, HY - 0.15, -0.3], [-3.7, DK + 1.2, -0.56]]);
  E([[0.9, DK + 0.06, -0.2], [3.6, DK + 0.06, 0.2], [4.1, DK + 0.06, 0.6], [4.25, PIV[1] - 0.2, 0.75]]);
  E([[-1.5, HY - 0.15, -0.3], [-4.6, HY - 0.15, 0.4], [ENG.x0 + 0.15, DK + 1.5, 0.55]], 0.02);
  E([[1.5, DK + 0.06, 1.3], [3.3, CAB.y1 - 0.1, 1.0], [3.25, CAB.y1 + 0.05, 1.6]], 0.015);
}
function sensInto(K, MT, b) {
  b.add(MT.eleBox, K.rbox(0.15, 0.15, 0.08, 0.02).translate(PIV[0], PIV[1], 0.86));
  b.add(MT.eleBox, K.rbox(0.2, 0.06, 0.15, 0.02).translate(2.0, DK + 0.03, 0.6));
  b.add(MT.lampG, K.box(0.03, 0.02, 0.03).translate(2.05, DK + 0.065, 0.6));
}
function gpsInto(K, MT, b) { b.add(MT.dark, K.box(1.4, 0.04, 0.05).translate(2.3, CAB.y1 + 0.3, 1.0)); for (const x of [1.65, 2.95]) { b.add(MT.dark, K.cyl(0.02, 0.02, 0.3, 8).translate(x, CAB.y1 + 0.15, 1.0));
  b.add(MT.white, K.lathe([[0.001, 0], [0.09, 0], [0.08, 0.04], [0.04, 0.07], [0.001, 0.075]], 16).translate(x, CAB.y1 + 0.32, 1.0)); } }
function camInto(K, MT, b) { for (const [p, yaw] of [[[CAB.x1 + 0.05, CAB.y1 + 0.05, 1.3], 0.2], [[HX0 - 0.05, HY - 0.2, 0], Math.PI]]) { b.add(MT.dark, K.rbox(0.16, 0.1, 0.1, 0.02), K.mat(p, [0, yaw, -0.3]));
  b.add(MT.glass, K.box(0.02, 0.06, 0.06).translate(0.09, 0, 0), K.mat(p, [0, yaw, -0.3])); } }
function lightsInto(K, MT, b, mast) {
  for (const [x, z, yaw] of [[HX0 - 0.05, HZ - 0.2, Math.PI + 0.4], [HX0 - 0.05, -HZ + 0.2, Math.PI - 0.4], [FX1, 2.3, -0.3], [FX1, -2.3, 0.3]]) lampInto(K, MT, b, [x, x > 0 ? DK + 0.9 : HY - 0.2, z], yaw, 0.4, 0.9);
  lampInto(K, MT, b, [CAB.x1 + 0.1, CAB.y1 + 0.05, 2.25], -0.2, 0.3, 0.8);
  if (mast) for (const [y, s] of [[MY1 - 0.4, 1], [MY1 - 0.4, -1], [12.0, 1], [7.0, -1]]) lampInto(K, MT, b, [MX1 + 0.08, y, s * 0.7], s * 0.4, 0.6, 1.0);
}
function estopInto(K, MT, b) { for (const p of [[5.75, DK + 0.95, 2.4], [FX0 + 0.25, DK + 0.95, 2.4], [CAB.x1 - 0.3, CAB.y0 + 1.2, 1.45]]) { b.add(MT.yel, K.rbox(0.12, 0.14, 0.12, 0.02).translate(...p));
  b.add(MT.red, K.cyl(0.05, 0.04, 0.05, 14).rotateZ(-Math.PI / 2).translate(p[0] + 0.08, p[1], p[2])); } }

/* ======================= машин (суурь) ======================= */
function compList() {
  // v(o) — o-оос (cut, noMast) хамаардаг бүрэлдэхүүний хувилбарын түлхүүр (суурийн геометрийг хувилбар бүрээр хуваалцна)
  const C = [], add = (k, f, v) => C.push([k, f, v]), VC = (o) => (o.cut ? "c" : ""), VN = (o) => (o.noMast ? "n" : "");
  add("frame", frameInto);
  for (const s of [-1, 1]) {
    const S = s > 0 ? "R" : "L";
    add("tf" + S, (K, MT, b) => tfInto(K, MT, b, s)); add("spr" + S, (K, MT, b) => sprInto(K, MT, b, s)); add("idl" + S, (K, MT, b) => idlInto(K, MT, b, s));
    add("tens" + S, (K, MT, b) => tensInto(K, MT, b, s)); add("fd" + S, (K, MT, b) => fdInto(K, MT, b, s)); add("tm" + S, (K, MT, b) => tmInto(K, MT, b, s));
    RX.forEach((x, i) => add("rol" + S + i, (K, MT, b) => rolInto(K, MT, b, x, s))); CRX.forEach((x, i) => add("car" + S + i, (K, MT, b) => carInto(K, MT, b, x, s)));
  }
  for (let i = 0; i < 3; i++) { add("jack" + (i + 1), (K, MT, b) => jackInto(K, MT, b, i)); add("jrod" + (i + 1), (K, MT, b) => jackRodInto(K, MT, b, i)); }
  add("house", (K, MT, b, o) => houseInto(K, MT, b, !!o.cut), VC); add("roof", roofInto);
  add("emount", emountInto); add("eng", engInto); add("pdrive", pdriveInto); for (let i = 0; i < 3; i++) add("pump" + (i + 1), (K, MT, b) => pumpInto(K, MT, b, i));
  add("comp", compInto); add("recv", recvInto); add("dhose", dhoseInto); add("cooler", coolerInto); add("fan", fanInto); add("airf", airfInto); add("muff", muffInto);
  add("ftank", ftankInto); add("fline", flineInto); add("htank", htankInto); add("filt", filtInto); add("valve", valveInto); add("accum", accumInto); add("hlines", hlinesInto);
  add("dcoll", dcollInto); add("dfan", dfanInto); add("dfilt", dfiltInto); add("duct", ductInto); add("wtank", wtankInto); add("wpump", wpumpInto);
  add("mast", (K, MT, b) => mastInto(K, MT, b, false)); add("crown", crownInto); add("fcyl", fcylInto); add("chain", chainsInto); add("rhead", rheadInto);
  add("rmot1", (K, MT, b) => rmotInto(K, MT, b, 0)); add("rmot2", (K, MT, b) => rmotInto(K, MT, b, 1)); add("hose", hoseInto); add("carousel", carouselInto);
  add("pipe", pipeInto); add("bit", bitInto); add("bush", bushInto); add("hood", hoodInto); add("wrench", wrenchInto);
  add("mcyl1", (K, MT, b) => cylInto(K, MT, b, MCB(1), [MX0 - 0.02, MCA, 0.72], 0.14, MCL)); add("mcyl2", (K, MT, b) => cylInto(K, MT, b, MCB(-1), [MX0 - 0.02, MCA, -0.72], 0.14, MCL));
  add("cab", cabInto); add("hvac", hvacInto); add("ladder", ladderInto); add("bat1", (K, MT, b) => batInto(K, MT, b, 0)); add("bat2", (K, MT, b) => batInto(K, MT, b, 1));
  add("mdisc", mdiscInto); add("alt", altInto); add("start", startInto); add("panel", panelInto); add("ecu", ecuInto); add("dcm", dcmInto); add("harn", harnInto);
  add("sens", sensInto); add("gps", gpsInto); add("cam", camInto); add("lights", (K, MT, b, o) => lightsInto(K, MT, b, !o.noMast), VN); add("estop", estopInto);
  return C;
}
const COMP = compList();
// битүү байрны дотор — «Тунгалаг» үед л зурна
const INTERIOR = new Set(["emount", "eng", "pdrive", "pump1", "pump2", "pump3", "comp", "recv", "dhose", "cooler", "fan", "airf", "ftank", "fline", "htank", "filt", "valve", "accum",
  "hlines", "alt", "start", "ecu"]);
const MASTK = ["mast", "crown", "fcyl", "chain", "rhead", "rmot1", "rmot2", "hose", "carousel", "pipe", "bit", "bush", "hood", "wrench", "mcyl1", "mcyl2"];

/* ======================= эд анги, хэмжилт ======================= */
const num = (k, n, u, nom, ok, fix, tool, o = {}) => Object.assign({ k, n, u, nom, ok, tool, model: true }, fix ? { fix } : {}, o);
const go = (k, n, tool, o = {}) => Object.assign({ k, n, kind: "go", tool, model: true }, o);
const ndt = (k, n, tool, o = {}) => Object.assign({ k, n, kind: "ndt", tool, model: true }, o);
const LEAK = (n) => num("leak", n || "Дотоод алдагдал (дренажийн урсгал)", "л/мин", 1.2, [0, 3], [0, 5], "Урсгал хэмжигч", { d: 1, fixN: "Битүүмжлэл солих" });
const FE = () => num("fe", "Тосон дахь төмрийн агууламж", "ppm", 40, [0, 100], [0, 200], "Тосны шинжилгээ", { d: 0, fixN: "Тос солих, шүүх" });
const HOSE = () => go("hose", "Шланг, холбоосын гадна байдал", "Нүдэн үзлэг", { fix: true, fixN: "Шланг солих" });

function partsA() {
  const rol = (i) => ({ k: "rol" + i, cls: "rol", n: "Доод бул " + i, ru: "опорный каток", dep: ["tframe"], dir: [0, -0.1, 2.6],
    info: "Гинжит рамын доорх ганц бул: машины жинг гинжинд дамжуулна, хоёр реборд нь гинжийг чиглүүлнэ. Тосны алдагдал, гадаргуугийн элэгдлийг хэмжинэ.",
    repN: "Бул солих", checks: [num("dia", "Булны гадаргуун диаметр", "мм", 400, [385, null], null, "Штангенциркуль", { d: 0 })] });
  const car = (i) => ({ k: "car" + i, cls: "car", n: "Дээд бул " + i, ru: "поддерживающий каток", dep: ["tframe"], dir: [0, 0.6, 2.4],
    info: "Гинжний дээд мөчрийг барих жижиг бул: унжилтыг багасгаж, гинж рамд үрэгдэхээс сэргийлнэ.", repN: "Бул солих",
    checks: [go("turn", "Чөлөөтэй эргэлт, тосны алдагдал", "Гараар эргүүлэх", { fix: true, fixN: "Битүүмжлэл солих" })] });
  const jack = (i, nm) => ({ k: "jack" + i, cls: "jack", n: "Тулгуур домкрат " + i, ru: "выносная опора (домкрат)", dir: i === 3 ? [-2.0, 0.4, 0] : [1.2, 0.4, i === 1 ? 2.2 : -2.2],
    info: `${nm}: өрөмдлөгийн үед машиныг тэгшилж, гинжийг ачааллаас чөлөөлнө. Штокийн гадаргуу, барих (drift) чадварыг шалгана.`, tool: "Кран, дүүжлүүр",
    fixN: "Битүүмжлэл солих", checks: [num("drift", "Штокийн суулт (10 мин, ачаалалтай)", "мм", 2, [0, 5], [0, 12], "Шугам, цаг", { d: 1 }), go("rod", "Штокийн гадаргуу (зураас, зэв)", "Нүдэн үзлэг",
      { fix: true, fixN: "Шток өнгөлөх" })] });
  return [
    { k: "base", fixed: true, n: "Машины их бие (рам, байр, цамхаг)", ru: "рама, машинное отделение, мачта",
      info: "Гол рам, машины байр, бүхээг, цамхаг ба зүүн гинжит хэсэг угсарсан хэвээр. Баруун гинжит хэсэг, тулгуур домкратуудыг задална.",
      checks: [ndt("crack", "Гол рам, тэнхлэгийн холболтын гагнаас", "Соронзон нунтгийн НК"), go("run", "Явах туршилт: хазайлт, чимээ, гоожилт", "Нүдэн үзлэг", { fix: true, on: "build", fixN: "Тохируулах" })] },
    { k: "jdn", op: true, n: "Тулгуур домкратаар машиныг өргөх", nb: "Машиныг буулгаж, домкратыг татах", dep: ["block"],
      lift: { base: [0, 0.3, 0], track: [0, 0.3, 0], spr: [0, 0.3, 0], idl: [0, 0.3, 0], tensr: [0, 0.3, 0], fdrive: [0, 0.3, 0], tmotor: [0, 0.3, 0], tframe: [0, 0.3, 0],
        rol1: [0, 0.3, 0], rol2: [0, 0.3, 0], rol3: [0, 0.3, 0], rol4: [0, 0.3, 0], rol5: [0, 0.3, 0], rol6: [0, 0.3, 0], car1: [0, 0.3, 0], car2: [0, 0.3, 0],
        jack1: [0, 0.3, 0], jack2: [0, 0.3, 0], jack3: [0, 0.3, 0] },
      info: "Тэгш, хатуу талбайд гурван тулгуур домкратыг буулгаж машиныг гинжнээс 0.3 м өргөнө. Өргөх үед машины доор хүн байхгүй, дохиологч хянана.", tool: "Удирдлагын самбар, дохиологч" },
    { k: "block", op: true, n: "Рамын доор модон тулгуур дэр тавих", nb: "Тулгуур дэрийг авах", dep: ["loto", "track", "tframe"],
      info: "Өргөсөн машины гол рамын доор 4 цэгт модон тулгуур дэр давхарлан тавьж ачааллыг шилжүүлнэ. Зөвхөн гидравлик домкратад найдаж доор нь ажиллахгүй.",
      tool: "Модон тулгуур дэр" },
    { k: "loto", op: true, n: "Хөдөлгүүрийг зогсоож LOTO, даралтыг гаргах", nb: "LOTO-г авч, хөдөлгүүр асаах", dep: ["tmotor", "fdrive", "tens", "jack1", "jack2", "jack3"],
      info: "Ачааллыг тулгуур дэрэнд шилжүүлсний дараа хөдөлгүүрийг зогсоож аккумляторын салгуурыг цоожлох, шошго өлгөх; явах, домкратын хэлхээний даралтыг гаргаж манометрээр 0 болохыг шалгана.",
      tool: { s: "Цоож, шошго, манометр", b: "Цоож авах зөвшөөрөл" }, fixN: "Тохируулах",
      checks: [go("test", "Явах, домкратын хэлхээний туршилт", "Удирдлагын дэлгэц", { fix: true, on: "build" })] },
    { k: "tens", op: true, n: "Гинжний татлагыг сулруулах", nb: "Гинжийг татаж, унжилтыг тохируулах", dep: ["track"],
      info: "Татлагын цилиндрийн хавхлагаар тосон тосыг (grease) аажмаар гаргаж чиглүүлэх дугуйг хойш шилжүүлнэ. Хавхлагын урд зогсохгүй — даралттай тос цацарна.",
      tool: { s: "Түлхүүр, хамгаалах нүдний шил", b: "Тосон тос шахагч" }, fixN: "Тосоор тохируулах",
      checks: [num("sag", "Гинжний унжилт (дээд мөчир)", "мм", 40, [25, 60], [10, 90], "Шугам", { on: "build", d: 0 })] },
    { k: "track", n: "Гинж (хавтан, холбоос)", ru: "гусеничная цепь с башмаками", dep: ["spr", "idl", "rol1", "rol2", "rol3", "rol4", "rol5", "rol6", "car1", "car2"], dir: [0, 0, 3.6],
      info: "Битүүмжилсэн холбоос, хуруу, ган хавтангаас бүрдсэн тасралтгүй тууз: машины жинг тарааж зүтгэлийг бий болгоно. Мастер хурууг шахаж гаргаад задална.",
      tool: { s: "Хуруу шахагч, кран", b: "Кран, хуруу шахагч" }, fixN: "Хавтан солих", repN: "Гинж солих",
      checks: [num("pitch", "Гинжний алхам (4 холбоосын урт / 4)", "мм", 203, [203, 210], [203, 216], "Хэмжих тууз", { d: 1 }), num("gr", "Хавтангийн шүдний (grouser) өндөр", "мм", 35, [18, null],
        [10, null], "Шугам", { d: 0, fixN: "Шүд гагнах" })] },
    { k: "spr", n: "Хөтлөх од", ru: "ведущая звёздочка", dep: ["fdrive"], dir: [-1.4, 0, 2.6],
      info: "Явах редукторын гаралтын нэвт (hub) дээр боолтоор суусан сегмент од: холбоосын бутыг түлхэж гинжийг хөдөлгөнө.", repN: "Од солих",
      checks: [num("tooth", "Шүдний элэгдэл (шаблоноор)", "мм", 3, [0, 8], null, "Шүдний шаблон", { d: 0 })] },
    { k: "idl", n: "Чиглүүлэх дугуй", ru: "направляющее колесо", dep: ["tensr"], dir: [1.4, 0, 2.6],
      info: "Гинжит рамын урд үзүүрийн дугуй: татлагын цилиндрийн тулгуур дээр гулсаж, гинжийг чиглүүлнэ.", fixN: "Наплавка хийх", repN: "Дугуй солих",
      checks: [num("tread", "Гадаргуугийн элэгдэл (радиус)", "мм", 2, [0, 6], [0, 12], "Шаблон", { d: 0 })] },
    { k: "tensr", n: "Татлагын цилиндр, пүрш", ru: "натяжитель с амортизатором", dep: ["tframe"], dir: [0.8, 0.6, 2.2],
      info: "Тосон тос (grease) шахдаг цилиндр ба буфер пүрш: гинжний татлагыг тохируулж, цохилтыг шингээнэ.", fixN: "Битүүмжлэл солих",
      checks: [go("hold", "Тос барих (сулрахгүй байх)", "Манометр, 24 ц ажиглалт", { fix: true })] },
    ...[1, 2, 3, 4, 5, 6].map(rol), ...[1, 2].map(car),
    { k: "fdrive", n: "Явах редуктор (планетар)", ru: "бортовой редуктор", dep: ["tframe"], dir: [-1.0, 0.4, 1.6],
      info: "Хоёр шатлалт планетар редуктор: гидромоторын хурдыг бууруулж моментыг өсгөн хөтлөх одыг эргүүлнэ; дотроо олон дисктэй зогсоолын тоормостой.",
      tool: "Кран, дүүжлүүр", fixN: "Тос солих", checks: [FE(), num("bl", "Гаралтын люфт", "град", 0.5, [0, 1.2], [0, 2.0], "Индикатор", { d: 1 })] },
    { k: "tmotor", n: "Явах гидромотор", ru: "гидромотор хода", dep: ["fdrive"], dir: [-0.4, 0.8, 1.2],
      info: "Тэнхлэгийн поршент гидромотор: насосны даралтат тосоор эргэж редукторыг хөтөлнө. Дренажийн урсгал ихсэх нь дотоод элэгдлийн шинж.", repN: "Мотор солих",
      checks: [LEAK(), HOSE()] },
    { k: "tframe", n: "Гинжит рам (баруун)", ru: "рама гусеницы", dir: [0, 0.4, 1.8],
      info: "Хайрцаг хэлбэрийн рам: бул, дугуй, редукторыг барьж, хөндлөн тэнхлэгээр гол рамтай холбогдоно.", tool: { s: "Кран, домкрат", b: "Кран" }, fixN: "Тэгшлэх",
      checks: [num("bow", "Рамын муруйлт", "мм", 1, [0, 4], [0, 10], "Утас, шугам", { d: 0 })] },
    jack(1, "Урд баруун тулгуур домкрат"), jack(2, "Урд зүүн тулгуур домкрат"), jack(3, "Хойд тулгуур домкрат"),
  ];
}
function partsB() {
  return [
    { k: "base", fixed: true, n: "Машин (цамхаггүй)", ru: "буровой станок без мачты",
      info: "Гол рам, цамхгийн тулгуур (A-хэлбэрийн хавтан, тэнхлэг), хэвтүүлэх тулгуур ба машины байр. Цамхаг, өрмийн хэрэгслийг энэ ажлын байрт задална.",
      checks: [num("pin", "Цамхгийн тэнхлэгийн завсар", "мм", 0.5, [0, 1.5], [0, 3], "Щуп", { d: 1, fixN: "Втулка солих" })] },
    { k: "mdn", op: true, n: "Цамхгийг хэвтээ байрлалд буулгах", nb: "Цамхгийг босгож түгжих", dep: ["prs", "slack", "mast", "mcyl1", "mcyl2", "rhead", "crown", "carousel", "chain", "fcyl", "rmot1", "rmot2", "hose"],
      info: "Өрмийн хоолой, хошууг салгасны дараа цамхгийн түгжээг суллаж, хоёр цилиндрээр цамхгийг хойш хэвтүүлэх тулгуур дээр буулгана. Цамхгийн доор хүн байхгүй.",
      tool: "Удирдлагын самбар, дохиологч", fixN: "Түгжээ тохируулах",
      checks: [go("lock", "Цамхгийн түгжээ, босоо байрлал (налуу)", "Налуу хэмжигч", { fix: true, on: "build" })] },
    { k: "prs", op: true, n: "Хөдөлгүүрийг зогсоож LOTO, гидравлик даралтыг гаргах", nb: "LOTO-г авч, даралт өгөх", dep: ["hose", "rmot1", "rmot2", "fcyl", "mcyl1", "mcyl2", "wrench"],
      info: "Цамхгийг буулгасны дараа хөдөлгүүрийг зогсоож аккумляторын салгуурыг цоожилно; хэлхээний даралтыг гаргаж, аккумуляторыг цэнэггүйжүүлж манометрээр шалгана.",
      tool: { s: "Цоож, шошго, манометр", b: "Цоож авах зөвшөөрөл" } },
    { k: "slack", op: true, n: "Тэжээх гинжийг сулруулах", nb: "Гинжийг татаж тохируулах", dep: ["chain"],
      info: "Гинжний татах боолтыг сулруулж, гинжийг толгойноос салгахад бэлтгэнэ. Угсарсны дараа хоёр гинжний татлагыг тэнцүүлнэ.", tool: "Түлхүүр, гинжний хэмжүүр",
      fixN: "Тэнцүүлэх", checks: [num("eq", "Хоёр гинжний унжилтын зөрүү", "мм", 4, [0, 10], [0, 20], "Шугам", { on: "build", d: 0 })] },
    { k: "bitl", op: true, n: "Эргэлт, тэжээлийг зогсоож удирдлагыг түгжих (хошуу солих)", nb: "Түгжээг авч, эргэлтийг сэргээх", dep: ["bit"],
      info: "Хошууг салгахын өмнө эргэлт, тэжээлийг зогсоож самбарыг хошуу солих горимд түгжин шошго өлгөнө; хошууг сагсанд (bit basket) суулгаж, гараар барихгүй.",
      tool: "Удирдлагын самбар, шошго, хошууны сагс" },
    { k: "bit", n: "Шарошкан хошуу (tricone)", ru: "шарошечное долото", dep: ["pipe"], dir: [0.8, -0.2, 1.6],
      info: "Гурван конус шарошкатай хошуу: эргэлт ба тэжээх хүчээр чулууг бутлана; агаар хошууны сувгаар гарч өрмийн нунтгийг цооногоос үлээнэ.",
      tool: "Салгах түлхүүр (breakout)", repN: "Хошуу солих",
      checks: [num("gauge", "Хошууны диаметр (gauge) элэгдэл", "мм", 1, [0, 3], null, "Цагираг шаблон", { d: 1 }), num("brg", "Шарошкийн холхивчийн люфт", "мм", 0.5, [0, 1.5], null, "Гараар, щуп", { d: 1 })] },
    { k: "pipe", n: "Өрмийн хоолой (штанга)", ru: "буровая штанга", dep: ["rhead", "bush", "hood", "mdn"], dir: [0.4, 0, 2.6],
      info: "Ø219 мм (сургалтын) хөндий ган хоолой: эргэлт, тэжээх хүч, агаарыг хошуунд дамжуулна. Хананы зузаан, сүвний элэгдлийг хэмжинэ.", tool: "Цамхгийн кран, сэрээ",
      fixN: "Сүв засах", repN: "Хоолой солих",
      checks: [num("wall", "Хананы зузаан", "мм", 25, [19, null], null, "Хэт авианы зузаан хэмжигч", { d: 1 }), num("thr", "Сүвний (thread) элэгдэл", "мм", 0.3, [0, 1.0], [0, 2.0], "Сүвний шаблон", { d: 1 })] },
    { k: "bush", n: "Тавцангийн втулка", ru: "направляющая втулка стола", dir: [0.8, 0.4, 0.9],
      info: "Өрмийн ширээний нүхэнд суусан солигддог втулка: хоолойг төвд нь чиглүүлж ширээг элэгдлээс хамгаална.", repN: "Втулка солих",
      checks: [num("id", "Дотоод диаметрийн элэгдэл", "мм", 2, [0, 6], null, "Нутромер", { d: 0 })] },
    { k: "wrench", n: "Салгах түлхүүр (breakout)", ru: "ключ развинчивания", dir: [1.4, 0.3, 0.6],
      info: "Ширээн дээрх гидравлик сэрээ: хоолойн хавтгай хэсгийг барьж сүвийг мушгиж салгана.", fixN: "Эрүү солих",
      checks: [num("jaw", "Эрүүний элэгдэл", "мм", 1, [0, 3], [0, 6], "Штангенциркуль", { d: 1 })] },
    { k: "hood", n: "Тоосны бүрхүүл (хөшиг)", ru: "пылезаборный колпак", dir: [1.0, -0.2, 1.8],
      info: "Ширээний доор цооногийн амыг бүрхэх резин хөшигтэй бүрхүүл: өрмийн нунтгийг тоос сорогч руу чиглүүлнэ. Хөшиг урагдвал тоос ихэснэ.", fixN: "Хөшиг солих",
      checks: [go("skirt", "Резин хөшигний бүрэн бүтэн байдал", "Нүдэн үзлэг", { fix: true })] },
    { k: "rhead", n: "Эргүүлэх толгой", ru: "вращатель", dep: ["mast"], dir: [0.8, 0, 1.6],
      info: "Цамхгийн замаар гулсдаг араат редуктор: гидромоторын эргэлтийг хоолойд дамжуулж, дээд талын эргэх холбоосоор (swivel) агаарыг хоолой руу оруулна.",
      tool: "Кран, дүүжлүүр", fixN: "Гулсагч наалт солих", checks: [FE(), num("shoe", "Гулсагч наалтын (wear pad) зузаан", "мм", 12, [6, null], [3, null], "Штангенциркуль", { d: 1 })] },
    ...[1, 2].map((i) => ({ k: "rmot" + i, cls: "rmot", n: "Эргүүлэх гидромотор " + i, ru: "гидромотор вращателя", dep: ["rhead"], dir: [-0.4, 0.8, i === 1 ? 0.8 : -0.8],
      info: "Толгойн дээрх гидромотор: эргэлтийн хурд, моментыг үүсгэнэ. Дренажийн урсгалаар дотоод элэгдлийг үнэлнэ.", repN: "Мотор солих", checks: [LEAK()] })),
    { k: "hose", n: "Агаар, гидравлик шлангийн боодол", ru: "пакет рукавов", dep: ["rmot1", "rmot2"], dir: [-0.6, 0, -1.6],
      info: "Тавцангаас толгой хүртэлх агаарын том шланг ба моторын гидравлик шлангууд: толгой дээш доош явахад гулзайлт даана.", fixN: "Шланг солих",
      checks: [HOSE(), num("age", "Шлангийн ашиглалтын хугацаа", "жил", 2, [0, 4], [0, 6], "Шошго (огноо)", { d: 0 })] },
    { k: "chain", n: "Тэжээх гинж (2)", ru: "цепи подачи", crit: true, dep: ["crown", "fcyl", "rhead"], dir: [0.8, 0, -1.4],
      info: "Тэжээх цилиндрийн хөдөлгөөнийг толгойд дамжуулах хос гинж: толгойг өргөж, хоолойд тэжээх хүч өгнө. Тасарвал толгой унана.",
      tool: "Кран, гинж задлагч", repN: "Гинж солих", checks: [num("el", "Гинжний сунал", "%", 1.0, [0, 2.0], null, "Хэмжих тууз", { d: 1 })] },
    { k: "fcyl", n: "Тэжээх цилиндр", ru: "гидроцилиндр подачи", dep: ["mast"], dir: [-0.6, 0, 1.4],
      info: "Цамхгийн дотор урт гидравлик цилиндр: штокийн үзүүрийн дугуйгаар гинжийг татаж толгойг дээш доош хөдөлгөнө.", tool: "Кран", fixN: "Битүүмжлэл солих",
      checks: [num("drift", "Штокийн суулт (ачаалалтай, 10 мин)", "мм", 3, [0, 8], [0, 15], "Шугам, цаг", { d: 1 })] },
    { k: "crown", n: "Цамхгийн оройн дугуй", ru: "кронблок мачты", dep: ["mast"], dir: [0.4, 0.4, 1.2],
      info: "Цамхгийн оройн хос дугуй: тэжээх гинжийг эргүүлэн чиглүүлнэ.", repN: "Дугуй солих",
      checks: [num("brg", "Холхивчийн люфт", "мм", 0.2, [0, 0.6], null, "Индикатор", { d: 2 })] },
    { k: "carousel", n: "Хоолой солигч (карусель)", ru: "кассета штанг", dep: ["mast"], dir: [0, 0, -1.8],
      info: "Цамхгийн хажуугийн эргэдэг тавиур: нэмэлт хоолойг хадгалж, гүн цооног өрөмдөхөд толгой доор оруулна.", fixN: "Тохируулах",
      checks: [go("index", "Эргэлт, түгжээ (индекс)", "Туршилтын горим", { fix: true })] },
    { k: "mast", n: "Цамхаг (мачта)", ru: "мачта", crit: true, dir: [0, 1.2, 0],
      info: "Торон ган цамхаг (≈20 м): толгойн зам, гинж, тэжээх цилиндрийг барина. Гагнаас, шулуун байдлыг шалгана; хэвтээ байрлалд задална.",
      tool: { s: "Хоёр кран", b: "Хоёр кран" }, fixN: "Гагнаж засах",
      checks: [ndt("crack", "Хөндлөвч, хавтангийн гагнаас", "Соронзон нунтгийн НК"), num("str", "Замын шулуун байдал", "мм", 3, [0, 8], [0, 15], "Лазер, утас", { d: 0 })] },
    ...[1, 2].map((i) => ({ k: "mcyl" + i, cls: "mcyl", n: "Цамхаг өргөх цилиндр " + i, ru: "гидроцилиндр подъёма мачты", dep: ["mast"], dir: [-0.8, 0.2, i === 1 ? 1.4 : -1.4],
      info: "Цамхгийг босгож, хэвтүүлэх хос цилиндр: тэнцүү хурдтай ажиллах ёстой — нэг нь суувал цамхаг мушгирна.", fixN: "Битүүмжлэл солих",
      checks: [num("drift", "Штокийн суулт (10 мин)", "мм", 2, [0, 6], [0, 12], "Шугам, цаг", { d: 1 })] })),
  ];
}
function partsC() {
  return [
    { k: "base", fixed: true, n: "Машин (хөдөлгүүргүй)", ru: "станок без силовой установки",
      info: "Гол рам, машины байрны хана, цамхаг. Хөдөлгүүр, насосны редуктор, компрессор, хөргөгч, түлшний системийг энэ ажлын байрт задална.",
      checks: [go("vib", "Хөдөлгүүрийн дэрний суурь, хүрээ", "Нүдэн үзлэг", { fix: true, fixN: "Боолт чангалах" })] },
    { k: "loto", op: true, n: "Хөдөлгүүрийг зогсоож LOTO", nb: "LOTO-г авч, хөдөлгүүр асаах", dep: ["roof", "muff", "eng", "comp", "fan", "pdrive", "blow", "drain"],
      info: "Хөдөлгүүрийг зогсоож хөргөнө; аккумляторын салгуурыг цоожилж шошго өлгөнө. Халуун яндан, хөргөлтийн шингэнд түлэгдэхээс сэргийлнэ.",
      tool: { s: "Цоож, шошго", b: "Цоож авах зөвшөөрөл" }, fixN: "Тохируулах",
      checks: [go("run", "Хөдөлгүүр асаах туршилт: даралт, температур", "Удирдлагын дэлгэц", { fix: true, on: "build" })] },
    { k: "blow", op: true, n: "Компрессорын савны даралтыг гаргах", nb: "Гаргах хавхлагыг хаах", dep: ["recv", "dhose", "comp"],
      info: "Тусгаарлагч савны гаргах хавхлагыг нээж даралтыг 0 болтол гаргана; манометрээр шалгаад, хавхлагыг нээлттэй үлдээнэ.", tool: "Манометр, хамгаалах чихэвч" },
    { k: "drain", op: true, n: "Тос, хөргөлтийн шингэн, түлшийг сулгах", nb: "Сав, шингэнийг дүүргэх", dep: ["eng", "cooler", "ftank", "fline", "pdrive"],
      info: "Мотор, редукторын тос, хөргөлтийн шингэн, түлшийг тэмдэглэгээтэй саванд сулгана; асгаралтыг шингээгчээр цэвэрлэж хог хаягдлыг тусад нь хадгална.", tool: "Сав, шингээгч" },
    { k: "roof", n: "Байрны дээвэр", ru: "крыша машинного отделения", dep: ["eng", "comp", "cooler", "airf"], dir: [0, 2.0, 0],
      info: "Боолттой дээврийн хавтан ба таг: хөдөлгүүр, компрессорыг дээш нь гаргахад авна.", tool: "Кран", fixN: "Битүүмжлэгч солих",
      checks: [go("seal", "Хавтан, тагны битүүмжлэл", "Нүдэн үзлэг", { fix: true })] },
    { k: "muff", n: "Утаа намсгагч", ru: "глушитель", dep: ["roof", "eng"], dir: [0, 1.6, -0.8],
      info: "Дээвэр дээрх утаа намсгагч ба яндан: дуу чимээ, оч гарахыг бууруулна. Цамхгийг хэвтүүлэхэд цамхгаас доор байхаар намхан суурилна.", repN: "Солих",
      checks: [go("crack", "Их бие, бэхэлгээний ан цав", "Нүдэн үзлэг", { fix: true, fixN: "Гагнах" })] },
    { k: "emount", n: "Хөдөлгүүрийн дэр", ru: "опоры двигателя", dir: [0, -0.2, 2.2],
      info: "Резин-металл чичиргээ шингээгч дэр ба тулгуур төмөр: хөдөлгүүрийн чичиргээг рамд дамжуулахгүй.", repN: "Дэр солих",
      checks: [num("sag", "Дэрний суулт", "мм", 2, [0, 5], null, "Шугам", { d: 0 })] },
    { k: "eng", n: "Дизель хөдөлгүүр", ru: "дизельный двигатель", crit: true, dep: ["emount"], dir: [0, 1.4, 2.4],
      info: "V хэлбэрийн турботой дизель: компрессор, гидравлик насосыг насосны редуктороор хөтөлнө. Шахалт, тосны шинжилгээ, утааны өнгөөр төлөвийг үнэлнэ.",
      tool: { s: "Кран, хөдөлгүүрийн дүүжлүүр", b: "Кран, дүүжлүүр" }, fit: "Дэрний боолтыг нормын моментоор", fixN: "Засвар (их засвар)",
      checks: [num("comp", "Цилиндрийн шахалт (хамгийн бага)", "бар", 28, [24, null], [20, null], "Шахалт хэмжигч", { d: 1 }), FE()] },
    { k: "pdrive", n: "Насосны редуктор", ru: "редуктор привода насосов", dep: ["eng"], dir: [0.6, 0.6, 2.0],
      info: "Хөдөлгүүрийн маховикоос хөтлөгдөх араат хайрцаг: гидравлик насосуудыг хөтөлж, компрессорыг шууд холбоно. Насосуудтай нь хамт салгана.", fixN: "Тос солих",
      checks: [FE(), num("temp", "Ажлын температур", "°C", 75, [0, 95], [0, 110], "Дулааны мэдрэгч", { on: "build", d: 0 })] },
    { k: "comp", n: "Шурган компрессор", ru: "винтовой компрессор", crit: true, dep: ["pdrive"], dir: [0.6, 1.0, 1.6],
      info: "Хоёр шурган роторт агаар шахагч: ≈75 м³/мин (сургалтын) агаарыг хоолойгоор хошуунд хүргэж, өрмийн нунтгийг цооногоос үлээнэ.",
      tool: "Кран", fixN: "Холхивч солих", checks: [num("p", "Гаргах даралт", "бар", 7.5, [6.9, 8.6], [6.0, 9.0], "Манометр", { on: "build", d: 1 }), FE()] },
    { k: "recv", n: "Тусгаарлагч сав (ресивер)", ru: "ресивер-маслоотделитель", crit: true, dir: [0.6, 0.6, -1.0],
      info: "Шахсан агаараас тосыг ялгах босоо сав: дотор нь тусгаарлагч элемент, дээрээ аюулгүйн хавхлагатай. Даралттай сав — хананы зузааныг хэмжинэ.",
      tool: "Кран", repN: "Сав солих", checks: [num("t", "Хананы зузаан", "мм", 12, [10, null], null, "Хэт авианы зузаан хэмжигч", { d: 1 }), go("psv", "Аюулгүйн хавхлагын ажиллагаа", "Туршилтын стенд",
        { fix: true, fixN: "Хавхлага солих" })] },
    { k: "dhose", n: "Компрессорын гаргах шланг", ru: "напорный рукав компрессора", dep: ["comp", "recv"], dir: [0.4, 0.8, 0.4],
      info: "Компрессор ба савыг холбох халуунд тэсвэртэй шланг: дотор нь тос, агаарын холимог урсана.", repN: "Шланг солих", checks: [HOSE()] },
    { k: "cooler", n: "Хөргөгч (радиатор, тосны хөргүүр)", ru: "блок радиаторов", dir: [-1.4, 0.4, 0],
      info: "Хөдөлгүүрийн шингэн, компрессорын тос, гидравлик тосны хөргүүрүүд нэг блокт: сэрвээ бөглөрвөл хэт халалт үүснэ.", fixN: "Үлээж цэвэрлэх",
      checks: [num("dt", "Хөргөлтийн шингэний температурын ялгаа", "°C", 8, [5, 15], [3, 25], "Дулааны мэдрэгч", { on: "build", d: 0 }), go("fin", "Сэрвээний бөглөрөл", "Нүдэн үзлэг", { fix: true })] },
    { k: "fan", n: "Хөргөлтийн сэнс (гидромотортой)", ru: "вентилятор охлаждения", dep: ["cooler"], dir: [-0.6, 0.6, 1.4],
      info: "Гидромотороор эргэх сэнс: температураас хамаарч хурдаа өөрчилнө. Далбааны ан цав, тэнцвэрийг шалгана.", repN: "Сэнс солих",
      checks: [go("blade", "Далбааны ан цав, хэлбэр", "Нүдэн үзлэг", { fix: true, fixN: "Тэнцвэржүүлэх" })] },
    { k: "airf", n: "Агаар шүүгч (2)", ru: "воздушные фильтры", dep: ["eng"], dir: [0, 1.2, 1.6],
      info: "Тоостой орчинд ажиллах хоёр шатлалт агаар шүүгч: хөдөлгүүр ба компрессорын оролтыг тоосноос хамгаална.", fixN: "Элемент солих",
      checks: [num("dp", "Шүүгчийн эсэргүүцэл", "кПа", 3.5, [0, 6.2], [0, 9], "Даралтын ялгаа хэмжигч", { d: 1 })] },
    { k: "ftank", n: "Түлшний сав", ru: "топливный бак", dir: [0, 0.4, -2.2],
      info: "Байрны хажуугийн түлшний сав: ээлжийн хэрэгцээнд хүрэлцэхүйц багтаамжтай. Ус, лаг хуримтлагдсан эсэхийг шалгана.", fixN: "Цэвэрлэх",
      checks: [go("water", "Ус, лагийн хуримтлал", "Сорьц авах", { fix: true })] },
    { k: "fline", n: "Түлшний шугам, шүүгч", ru: "топливопроводы и фильтр", dep: ["ftank", "eng"], dir: [0, 0.8, -1.4],
      info: "Сав → тос ус ялгагч шүүгч → хөдөлгүүрийн шугам ба буцах шугам. Гоожилт ба шүүгчийн бөглөрлийг шалгана.", fixN: "Шүүгч солих",
      checks: [HOSE()] },
  ];
}
function partsD() {
  const pump = (i, nm) => ({ k: "pump" + i, cls: "pump", n: "Гидравлик насос " + i, ru: "гидронасос", dir: [0.4, 0.6, i === 2 ? -1.6 : 1.6],
    info: `${nm}: насосны редуктороор хөтлөгдөнө. Урсгал, дотоод алдагдлаар элэгдлийг үнэлнэ.`, repN: "Насос солих",
    checks: [num("q", "Урсгалын бууралт (нэрлэснээс)", "%", 3, [0, 10], null, "Урсгал хэмжигч", { d: 0 })] });
  return [
    { k: "base", fixed: true, n: "Машин (гидравлик ба тоос сорогчгүй)", ru: "станок без гидросистемы и пылеуловителя",
      info: "Гол рам, байр, хөдөлгүүр, цамхаг. Гидравлик сав, насос, хуваарилагч, шугам ба тоос сорогчийн системийг энэ ажлын байрт задална.",
      checks: [go("clean", "Тосны цэвэршилт (ISO код)", "Тоосонцор тоологч", { fix: true, fixN: "Шүүж цэвэрлэх" })] },
    { k: "prs", op: true, n: "Хөдөлгүүрийг зогсоож LOTO, даралтыг гаргах", nb: "LOTO-г авч, даралт өгөх",
      dep: ["drain_h", "hlines", "accum", "valve", "pump1", "pump2", "pump3", "filt", "dfan", "dfilt", "duct", "dcoll", "wpump", "wtank"],
      info: "Хөдөлгүүрийг зогсоож цоожилно; бүх хэлхээний даралтыг гаргаж, аккумуляторыг хий талаас нь биш тосон талаас цэнэггүйжүүлж манометрээр шалгана.",
      tool: { s: "Цоож, шошго, манометр", b: "Цоож авах зөвшөөрөл" }, fixN: "Даралт тохируулах",
      checks: [num("relief", "Гол хамгаалах хавхлагын даралт", "бар", 250, [240, 260], [220, 275], "Манометр", { on: "build", d: 0 })] },
    { k: "drain_h", op: true, n: "Гидравлик тосыг сулгах", nb: "Тос дүүргэж, агааржуулах", dep: ["htank", "filt"],
      info: "Савны тосыг шүүлтүүртэй тэрэг рүү сулгана; задлах холбоосны доор тавиур тавьж, задгай нүхийг таглаж бохирдлоос хамгаална.", tool: "Тос шүүх тэрэг, таглаа" },
    { k: "htank", n: "Гидравлик сав", ru: "гидробак", dir: [0, 0.6, 2.0],
      info: "Тосны нөөц, агаар ялгах, хөргөх зориулалттай сав: түвшний шил, амьсгалуур, буцах шүүгчтэй.", fixN: "Цэвэрлэх",
      checks: [go("sludge", "Савны ёроолын лаг, ус", "Нүдэн үзлэг, сорьц", { fix: true })] },
    pump(1, "Толгой эргүүлэх насос"), pump(2, "Тэжээх, явах насос"), pump(3, "Туслах (домкрат, сэнс) насос"),
    { k: "valve", n: "Хуваарилах хавхлагын блок", ru: "гидрораспределитель", dir: [1.0, 0.6, 0.8],
      info: "Секцлэсэн хавхлагын блок: жойстикийн командаар тосыг эргүүлэх, тэжээх, явах, домкрат, цамхгийн хэлхээнд хуваарилна.", fixN: "Битүүмжлэл солих",
      checks: [LEAK("Хаалттай байрлал дахь алдагдал")] },
    { k: "filt", n: "Буцах шүүгч (2)", ru: "сливные фильтры", dep: ["htank"], dir: [0, 1.0, 0.8],
      info: "Буцах шугамын нарийн шүүгч: элэгдлийн тоосонцрыг барина. Бөглөрлийн заагч улаан болбол солино.", fixN: "Элемент солих",
      checks: [num("dp", "Шүүгчийн даралтын уналт", "бар", 1.2, [0, 2.5], [0, 4], "Заагч, манометр", { d: 1 })] },
    { k: "hlines", n: "Гидравлик шугам, шланг", ru: "гидролинии и рукава", dep: ["pump1", "pump2", "pump3", "valve", "htank", "accum"], dir: [0.6, 1.0, 1.4],
      info: "Насосоос хуваарилагч, сав, хэрэглэгч хүртэлх шланг, хоолой: өндөр даралттай тос цацарвал арьсанд нэвтэрч гэмтээнэ — гоожилтыг гараар бүү шалга.",
      fixN: "Шланг солих", checks: [HOSE()] },
    { k: "accum", n: "Аккумулятор (азоттой)", ru: "пневмогидроаккумулятор", dir: [1.0, 0.4, -0.6],
      info: "Азоттай даралтат сав: даралтын хэлбэлзлийг тогтворжуулж, яаралтай үед тоормос, цамхгийн түгжээнд нөөц тос өгнө.", fixN: "Азот цэнэглэх",
      checks: [num("n2", "Азотын урьдчилсан даралт", "бар", 90, [80, 100], [60, 110], "Цэнэглэх хэрэгсэл", { d: 0 })] },
    { k: "dcoll", n: "Тоос сорогч (циклон, шүүгчийн хайрцаг)", ru: "пылеуловитель", dir: [0, 0.6, -2.0],
      info: "Цооногоос үлээгдсэн нунтгийг циклоноор их хэсгийг нь, шүүгчээр нарийн тоосыг ялгана. Өрмийн нунтгийн дээжийг эндээс авдаг.", fixN: "Цэвэрлэх",
      checks: [go("seal", "Хайрцгийн битүүмжлэл, хаалга", "Нүдэн үзлэг", { fix: true })] },
    { k: "dfan", n: "Тоос сорох сэнс", ru: "вентилятор пылеуловителя", dep: ["dcoll"], dir: [0, 1.2, -1.2],
      info: "Гидромоторт сэнс: бүрхүүл дотор сорох даралт үүсгэж тоосыг шүүгч рүү татна.", repN: "Сэнс солих",
      checks: [num("vib", "Чичиргээ (RMS)", "мм/с", 3, [0, 7.1], [0, 11], "Чичиргээ хэмжигч", { d: 1, fixN: "Тэнцвэржүүлэх" })] },
    { k: "dfilt", n: "Шүүгчийн хайрцаг (4)", ru: "фильтрующие картриджи", dep: ["dcoll"], dir: [0, 1.6, -0.6],
      info: "Даралтат агаарын импульсээр цэвэрлэгддэг шүүгч хайрцагнууд: урагдвал тоос сэнс рүү орж элэгдүүлнэ.", repN: "Шүүгч солих",
      checks: [num("dp", "Шүүгчийн эсэргүүцэл", "кПа", 1.5, [0, 2.5], null, "Даралтын ялгаа хэмжигч", { d: 1 })] },
    { k: "duct", n: "Тоосны хоолой (бүрхүүл → циклон)", ru: "пылевой рукав", dep: ["dcoll"], dir: [0.4, -0.2, -1.4],
      info: "Цооногийн бүрхүүлээс циклон хүртэлх уян хоолой: элэгдэл, нүх гарвал тоос гадагш алдана.", repN: "Хоолой солих",
      checks: [go("wear", "Хоолойн элэгдэл, нүх", "Нүдэн үзлэг", { fix: true, fixN: "Нөхөх" })] },
    { k: "wtank", n: "Ус шахах сав", ru: "бак водяной системы", dir: [-0.6, 0.6, -1.6],
      info: "Тоосыг дарах ус шахах системийн сав: агаарт бага хэмжээний ус нэмж цооногийн хана, тоосыг чийглэнэ.", fixN: "Цэвэрлэх",
      checks: [go("leak", "Сав, хавхлагын гоожилт", "Нүдэн үзлэг", { fix: true })] },
    { k: "wpump", n: "Ус шахах насос", ru: "водяной насос", dep: ["wtank"], dir: [-0.4, 0.8, -0.4],
      info: "Усыг агаарын гол шугамд шахах жижиг насос: хүйтэнд сав, насосыг хоослохгүй бол хөлдөж гэмтэнэ.", repN: "Насос солих",
      checks: [num("p", "Гаргах даралт", "бар", 10, [8, 14], [6, 16], "Манометр", { on: "build", d: 0 })] },
  ];
}
function partsE() {
  const bat = (i) => ({ k: "bat" + i, cls: "bat", n: "Аккумлятор " + i, ru: "аккумуляторная батарея", dep: ["mdisc"], dir: [0.6, 0.8, i === 1 ? 0.4 : 0.9],
    info: "12 В (сургалтын) хүчлийн аккумлятор: хоёр нь цуваа холбогдож 24 В өгнө. Цэнэг, электролит, клеммийн исэлдэлтийг шалгана.", fixN: "Цэнэглэх", repN: "Солих",
    checks: [num("v", "Тайван үеийн хүчдэл", "В", 12.6, [12.4, null], [11.8, null], "Мультиметр", { d: 2 })] });
  return [
    { k: "base", fixed: true, n: "Машин (цахилгаан, бүхээггүй)", ru: "станок без электрооборудования и кабины",
      info: "Гол рам, байр, хөдөлгүүр, цамхаг. Аккумлятор, салгуур, удирдлагын модуль, мэдрэгч, гэрэлтүүлэг, бүхээгийг энэ ажлын байрт задална.",
      checks: [num("rg", "Их бие — аккумляторын хасах туйлын эсэргүүцэл", "Ом", 0.02, [0, 0.1], [0, 0.5], "Микроомметр", { d: 2, fixN: "Газардуулга цэвэрлэх" })] },
    { k: "loto", op: true, n: "Аккумляторын салгуурыг тасалж LOTO", nb: "LOTO-г авч, салгуурыг залгах", dep: ["test"],
      info: "Хөдөлгүүрийг зогсоож аккумляторын үндсэн салгуурыг тасалж цоожилно, түлхүүрийг хүн бүр өөрийн цоожоор түгжинэ.", tool: { s: "Цоож, шошго", b: "Цоож авах зөвшөөрөл" },
      fixN: "Тохируулах", checks: [go("test", "Бүх хэлхээний ажиллагаа (асаах, гэрэл, дохио)", "Удирдлагын дэлгэц", { fix: true, on: "build" })] },
    { k: "test", op: true, n: "Хүчдэлгүйг шалгах", nb: "Шалгалтыг дуусгах",
      dep: ["bat1", "bat2", "mdisc", "alt", "start", "ecu", "panel", "dcm", "harn", "cab", "hvac", "sens", "gps", "cam", "lights", "estop"],
      info: "Асаах товчийг дарж хөдөлгүүр эргэхгүйг, самбар дээр хүчдэл 0 В болохыг мультиметрээр баталгаажуулна; аккумляторын хасах туйлыг эхэлж салгана.", tool: "Мультиметр" },
    bat(1), bat(2),
    { k: "mdisc", n: "Аккумляторын үндсэн салгуур", ru: "выключатель массы", dep: ["harn"], dir: [0.6, 0.6, 0.6],
      info: "Түлхүүртэй гол салгуур: аккумляторыг бүх хэрэглэгчээс тусгаарлана; LOTO-гийн цоожийг үүн дээр тавина.", repN: "Солих",
      checks: [num("rc", "Хаалттай үеийн контактын эсэргүүцэл", "мОм", 0.3, [0, 1.0], null, "Микроомметр", { d: 2 })] },
    { k: "alt", n: "Генератор", ru: "генератор", dep: ["harn"], dir: [-0.6, 0.8, 1.2],
      info: "Хөдөлгүүрийн оосроор эргэх 28 В (сургалтын) генератор: аккумляторыг цэнэглэж хэрэглэгчдийг тэжээнэ.", fixN: "Сойз, холхивч солих",
      checks: [num("u", "Цэнэглэх хүчдэл", "В", 28, [27.4, 28.8], [26, 30], "Мультиметр", { on: "build", d: 1 })] },
    { k: "start", n: "Асаагуур", ru: "стартер", dep: ["harn"], dir: [0.4, -0.2, -1.2],
      info: "Маховикийн титмийг эргүүлж хөдөлгүүрийг асаах цахилгаан мотор: соленоид ба шүдэнцэртэй.", repN: "Солих",
      checks: [num("i", "Асаах гүйдэл", "А", 650, [0, 900], null, "Гүйдлийн хавчаар", { on: "build", d: 0 })] },
    { k: "panel", n: "Цахилгааны гол самбар", ru: "главный электрощит", dep: ["harn"], dir: [1.0, 0.4, 0],
      info: "Гал хамгаалагч, реле, тэжээлийн хуваарилалт: бүх хэлхээний хамгаалалт. Чийг, тоос орохоос хамгаалсан битүү шүүгээ.", fixN: "Цэвэрлэх, реле солих",
      checks: [go("relay", "Реле, гал хамгаалагчийн төлөв", "Мультиметр", { fix: true })] },
    { k: "ecu", n: "Хөдөлгүүрийн удирдлагын блок", ru: "блок управления двигателем", dep: ["harn"], dir: [0, 0.6, -1.0],
      info: "Түлш шахалт, эргэлт, хамгаалалтыг удирддаг блок: алдааны кодыг оношлогооны төхөөрөмжөөр уншина.", fixN: "Программ шинэчлэх",
      checks: [go("codes", "Идэвхтэй алдааны код", "Оношлогооны төхөөрөмж", { fix: true })] },
    { k: "dcm", n: "Өрмийн удирдлагын модуль", ru: "контроллер бурения", dep: ["cab", "panel"], dir: [0.4, 0.6, 0.8],
      info: "Өрөмдлөгийн хянагч: гүн, хурд, даралтыг тооцож автомат тэжээх, тэгшлэх, цооногийн бүртгэлийг хийнэ.", fixN: "Тохируулах",
      checks: [go("io", "Оролт/гаралтын тест", "Шалгах программ", { fix: true, on: "build" })] },
    { k: "harn", n: "Үндсэн утасны боодол", ru: "основной жгут проводов", dir: [0, 1.2, 0],
      info: "Аккумлятор, салгуур, самбар, хөдөлгүүр, цамхаг, бүхээгийг холбох утасны боодол: үрэгдэл, халалт, холбогчийн исэлдэлтийг шалгана.", fixN: "Утас засах",
      checks: [num("ir", "Тусгаарлагчийн эсэргүүцэл (500 В)", "МОм", 50, [10, null], [2, null], "Мегомметр 500 В", { d: 0 })] },
    { k: "sens", n: "Мэдрэгчүүд (налуу, цамхгийн өнцөг)", ru: "датчики наклона и угла мачты", dep: ["harn"], dir: [0.6, 0.8, 0.8],
      info: "Машины налуу, цамхгийн өнцгийн мэдрэгч: тэгшилгээ ба цооногийн налууг тооцоход ашиглана.", fixN: "Калибрлах",
      checks: [num("err", "Налуугийн алдаа (калибраас)", "°", 0.1, [0, 0.3], [0, 1.0], "Налуу хэмжигч", { d: 2 })] },
    { k: "gps", n: "Байршлын антенн (2)", ru: "антенны позиционирования", dep: ["cab", "dcm"], dir: [0, 1.2, 0.4],
      info: "Хоёр антенн: машин, цооногийн байршил ба чиглэлийг тооцож өрөмдлөгийн төлөвлөгөөтэй тулгана.", fixN: "Холбогч засах",
      checks: [go("fix", "Байршлын засварын (fix) чанар", "Удирдлагын дэлгэц", { fix: true, on: "build" })] },
    { k: "cam", n: "Камер (2)", ru: "видеокамеры", dep: ["harn"], dir: [0.4, 0.8, 0],
      info: "Тавцан, ар талыг харах камер: оператор бүхээгээс сохор бүсийг харна.", fixN: "Цэвэрлэх, тохируулах",
      checks: [go("view", "Дүрсний тод байдал", "Дэлгэц", { fix: true })] },
    { k: "lights", n: "Гэрэлтүүлэг", ru: "освещение", dep: ["harn"], dir: [0, 1.4, 0],
      info: "Цамхаг, тавцан, байрны LED гэрэл: шөнийн ээлжид өрмийн ширээ, шат, тойргийг гэрэлтүүлнэ.", fixN: "Гэрэл солих",
      checks: [go("lamp", "Гэрэл бүрийн ажиллагаа", "Нүдэн үзлэг", { fix: true, on: "build" })] },
    { k: "estop", n: "Яаралтай зогсоох товч (3)", ru: "аварийные выключатели", crit: true, dep: ["harn"], dir: [0.6, 0.8, 0.6],
      info: "Бүхээг, тавцангийн урд ба хойд талын улаан товч: дарахад хөдөлгүүр зогсож, бүх хөдөлгөөн тасарна. Тогтмол шалгана.", repN: "Товч солих",
      checks: [go("stop", "Товч бүрээр хөдөлгүүр зогсох эсэх", "Туршилт", { on: "build" })] },
    { k: "cab", n: "Операторын бүхээг (ROPS)", ru: "кабина оператора", crit: true, dir: [0.4, 1.4, 1.2],
      info: "Хамгаалах хүрээтэй (ROPS/FOPS) битүү бүхээг: цамхаг, ширээ рүү харсан цонх, суудал, жойстик, дэлгэцтэй. Хүрээний гагнаас, шилийг шалгана.",
      tool: { s: "Кран", b: "Кран" }, fixN: "Шил, битүүмжлэгч солих",
      checks: [ndt("rops", "Хамгаалах хүрээний гагнаас", "Соронзон нунтгийн НК"), num("noise", "Бүхээгийн дуу чимээ", "дБА", 74, [0, 80], [0, 85], "Дуу хэмжигч", { on: "build", d: 0 })] },
    { k: "hvac", n: "Агааржуулагч, даралтжуулагч", ru: "кондиционер и фильтровентиляция", dep: ["cab"], dir: [0, 1.0, 0.4],
      info: "Бүхээгийг хөргөж, шүүсэн агаараар даралтжуулна: тоос дотогш орохоос сэргийлнэ.", fixN: "Шүүгч солих",
      checks: [num("dp", "Бүхээгийн илүүдэл даралт", "Па", 60, [25, null], [10, null], "Даралт хэмжигч", { on: "build", d: 0 })] },
    { k: "ladder", n: "Шат, гишгүүр", ru: "лестница доступа", dir: [1.2, 0, 1.2],
      info: "Газраас тавцан руу гарах шат: хашлага, гишгүүр нь бат бөх; 3 цэгийн барилтаар өгсөж уруудна.", fixN: "Засварлах",
      checks: [go("rail", "Хашлага, гишгүүр, бэхэлгээ", "Нүдэн үзлэг", { fix: true })] },
  ];
}

/* ======================= лаборатори ======================= */
function lab(X, mode) {
  const S0 = SPEC[mode];
  const SG = window.SGPro, KA = window.SGProAsm;
  if (!SG || !SG.view || !KA) throw new Error("3D үзүүлэгч ачаалагдсангүй");
  const TITLE = "Уурхайн өрмийн машин: задлах, угсрах";
  const V = SG.view(X, { title: TITLE, bg: ["#c9b48f", "#5b4a35"], pattern: SG.pattern && SG.pattern.blueprint });
  const T = V.THREE, K = kit(V), MT = mats(V);
  const SK = shoeKit(K);
  const belt = (s) => V.inst(SK.geo, MT.cast, SK.mats(s * CZ));
  const labels = [];
  const label = (text, parent, pos, o = {}) => { const a = new T.Object3D(); a.position.set(pos[0], pos[1], pos[2]); parent.add(a); const l = V.label(text, a, Object.assign({ group: "wl", size: 0.3,
    off: [0, 0.8, 0] }, o)); labels.push(l); return l; };
  const labelW = (text, obj, w, o) => { obj.updateMatrixWorld(true); const p = obj.worldToLocal(new T.Vector3(w[0], w[1], w[2])); return label(text, obj, [p.x, p.y, p.z], o); };
  const pick0 = (g) => { g.traverse((m) => { m.userData.noPick = true; }); return g; };
  const part = (name, fill, extra) => { const b = new K.Bag(); fill(b); return K.grp(b, name, extra); };
  const clone = (o, dx) => { const c = o.clone(); c.position.x += dx; return c; };
  const viz = (fill, p = [0, 0, 0]) => { const b = new K.Bag(); fill(b); const g = new T.Group(); b.bake(g); g.position.set(p[0], p[1], p[2]); g.visible = false; return pick0(g); };
  const skipOf = (keys) => new Set(keys);
  /* ---- суурь = COMP-ийн бүрэлдэхүүн (skip-д ороогүй; o.only — шүүлт, o.closed — дотор талгүй). Бүрэлдэхүүнийг «аль ажлын байрын эд анги вэ» (SKIP) ба дотор тал (INTERIOR)-аар нь блок болгож,
     блок бүрийн геометрийг нэг удаа нэгтгээд ажлын байр хооронд хуваалцана (машиныг 5 удаа биш ≈2 удаа барина).
     o-оос хамаардаг бүрэлдэхүүн (v) — хувилбар бүрээр тусдаа блок. Кэшийн түлхүүр = блок дахь бүрэлдэхүүний жагсаалт ---- */
  const SKIP = {
    A: ["tfR", "sprR", "idlR", "tensR", "fdR", "tmR", ...RX.map((_, i) => "rolR" + i), ...CRX.map((_, i) => "carR" + i), "jack1", "jack2", "jack3", "jrod1", "jrod2", "jrod3"],
    B: MASTK,
    C: ["roof", "muff", "emount", "eng", "pdrive", "comp", "recv", "dhose", "cooler", "fan", "airf", "ftank", "fline", "pump1", "pump2", "pump3"],
    D: ["htank", "pump1", "pump2", "pump3", "valve", "filt", "hlines", "accum", "dcoll", "dfan", "dfilt", "duct", "wtank", "wpump"],
    E: ["bat1", "bat2", "mdisc", "alt", "start", "panel", "ecu", "dcm", "harn", "sens", "gps", "cam", "lights", "estop", "cab", "hvac", "ladder"],
  };
  const BKEY = new Map(COMP.map(([k, , v]) => [k, v ? "v:" + k : Object.keys(SKIP).filter((sc) => SKIP[sc].includes(k)).join("") + "|" + (INTERIOR.has(k) ? "i" : "")]));
  const GC = new Map();
  const shared = (key, fill) => { let L = GC.get(key); if (!L) { const b = new K.Bag(); fill(b); L = b.list(); GC.set(key, L); } return L.map(([geo, mt]) => new T.Mesh(geo, mt)); };
  // skip-д ороогүй, o.only-д тэнцсэн (o.closed бол дотор талгүй) бүрэлдэхүүн — хуваалцсан геометртэй Mesh-үүд
  function machineMeshes(skip, o = {}) {
    const B = new Map(), out = [];
    for (const [k, f, v] of COMP) {
      if (skip.has(k) || (o.only && !o.only(k)) || (o.closed && INTERIOR.has(k))) continue;
      const bk = BKEY.get(k); let e = B.get(bk); if (!e) B.set(bk, (e = { ks: [], fs: [] }));
      e.ks.push(v ? k + ":" + v(o) : k); e.fs.push(f);
    }
    for (const e of B.values()) out.push(...shared(e.ks.join(","), (b) => { for (const f of e.fs) f(K, MT, b, o); }));
    return out;
  }
  const basePart = (name, skip, o, extra = []) => K.grp(null, name, [...machineMeshes(skip, o), ...extra]);
  const OPV = {}, OPS = {}, XRI = [], FLOW = [], FOL = [], JR = [], MC = [], GF = {};
  const opv = (k) => OPV[k] || 0;
  // битүү байрны дотор (тусдаа бүлэг, «Тунгалаг» үед)
  const interior = (sc, base, skip, o = {}) => { const g = new T.Group(); for (const m of machineMeshes(skip, Object.assign({}, o, { only: (k) => INTERIOR.has(k) }))) g.add(m);
    base.updateMatrixWorld(true); g.position.copy(base.position).negate(); g.visible = false; g.traverse((m) => { m.userData.noGhost = true; m.userData.noBounds = true; }); base.add(g); XRI.push({ sc, g }); };
  // цамхагт суусан эд анги: суусан үед цамхгийн тэнхлэгийг тойрон M өнцгөөр эргэнэ; салгасан үед n0 (хэвтээ эсвэл босоо)
  const folPart = (k, fill, n0) => {
    const b = new K.Bag(); fill(b);
    const inner = new T.Group(); b.bake(inner); inner.position.set(-PIV[0], -PIV[1], 0);
    const rot0 = new T.Group(); rot0.rotation.z = n0; rot0.add(inner);
    const piv = new T.Group(); piv.position.set(PIV[0], PIV[1], 0); piv.add(rot0);
    const o = K.grp(null, k, [piv]); const f = { k, piv, n0, cur: 0, inner }; FOL.push(f);
    GF["B." + k] = { geo: () => ghostGeo(o, inner, () => { piv.rotation.z = mastG() - n0; }, () => { piv.rotation.z = f.cur; }), ver: () => mastQ() };
    return { obj: o, inner };
  };
  // цамхаг өргөх цилиндр: суурь B, цамхгийн цэг P(M) рүү чиглэнэ; салгасан үед хэвтээ, хураагдсан
  const mcylPart = (k, s) => {
    const B = MCB(s), aim = new T.Group(), bar = new T.Group(), rod = new T.Group(), b1 = new K.Bag(), b2 = new K.Bag();
    b1.add(MT.yel, K.cylX(0.14, MCL, 18).translate(MCL / 2, 0, 0)); b1.add(MT.dark, K.cylX(0.16, 0.12, 18).translate(0.02, 0, 0)); b1.add(MT.dark, K.cylX(0.17, 0.1, 18).translate(MCL - 0.05, 0, 0));
    b1.add(MT.hyd, K.pipe([[0.3, 0.16, 0], [1.5, 0.22, 0], [MCL - 0.3, 0.16, 0]], 0.02, 6));
    b2.add(MT.chrome, K.cylX(0.075, MCL, 14).translate(MCL / 2, 0, 0)); b2.add(MT.dark, K.cylX(0.12, 0.12, 14).translate(MCL, 0, 0));
    b1.bake(bar); b2.bake(rod); aim.add(bar, rod); aim.position.set(B[0], B[1], B[2]); rod.position.x = 0.15;
    const o = K.grp(null, k, [aim]); const c = { k, s, aim, rod, B };
    MC.push(c);
    GF["B." + k] = { geo: () => ghostGeo(o, aim, () => aimCyl(c, mastG()), () => aimCyl(c, null)), ver: () => mastQ() };
    return o;
  };
  const mastPt = (M) => [PIV[0] - (MCA - PIV[1]) * Math.sin(M) - 0.02 * Math.cos(M), PIV[1] + (MCA - PIV[1]) * Math.cos(M) - 0.02 * Math.sin(M)];
  function aimCyl(c, M) {
    if (M == null) { c.aim.rotation.set(0, 0, 0); c.rod.position.x = 0.15; return; }
    const P = mastPt(M), dx = P[0] - c.B[0], dy = P[1] - c.B[1], L = Math.hypot(dx, dy);
    c.aim.rotation.set(0, 0, Math.atan2(dy, dx)); c.rod.position.x = Math.max(0.15, L - MCL);
  }
  const mastM = () => (A && A.scope === "B" ? HP * opv("B_mdn") : 0);
  // сүнсний хувилбар: зөвхөн ажилбар тогтсон үед (0 — босоо, 1 — хэвтээ); шилжилтийн үед null — кадр бүр дахин барихгүй
  const mastQ = () => { if (!A || A.scope !== "B") return 0; const t = opv("B_mdn"); return t <= 1e-3 ? 0 : t >= 1 - 1e-3 ? 1 : null; };
  const mastG = () => { const q = mastQ(); return q == null ? mastM() : HP * q; };
  // сүнсний (суулгах байр) геометр — суусан төлөвөөр
  const _mi = new T.Matrix4();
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
      const k = m.userData && m.userData.asmGhost; if (k == null) continue;
      const f = GF[A.scope + "." + k]; if (!f) continue;
      if (!m.visible) continue; // далд сүнсийг харагдах үед нь шинэчилнэ
      const v = f.ver(); if (v == null || m.userData._gv === v) continue;
      const geo = f.geo(); if (geo) { m.geometry.dispose(); m.geometry = geo; } m.userData._gv = v;
    }
  }
  // ажилбарын дүрслэл
  const tagViz = (p) => viz((b) => {
    b.add(MT.yel, K.cyl(0.04, 0.04, 1.4, 8).translate(0, 0.7, 0)); b.add(MT.dark, K.box(0.4, 0.05, 0.4).translate(0, 0.025, 0));
    b.add(MT.red, K.box(0.55, 0.4, 0.03).translate(0, 1.22, 0)); b.add(MT.white, K.box(0.48, 0.1, 0.035).translate(0, 1.22, 0));
    b.add(MT.yel, K.rbox(0.13, 0.16, 0.07, 0.02).translate(0, 0.9, 0.04)); b.add(MT.steel, K.torus(0.05, 0.012, 6, 12, Math.PI).translate(0, 1.0, 0.04));
  }, p);
  const rise = (g, h) => (t) => { if (!g) return; g.visible = t > 0.01; g.position.y = (g.userData.y0 ?? (g.userData.y0 = g.position.y)) - (1 - t) * h; };
  const panViz = (P) => viz((b) => { for (const [x, z, w, d] of P) { b.add(MT.dark, K.box(w, 0.05, d).translate(x, 0.025, z)); b.add(MT.black, K.box(w - 0.06, 0.02, d - 0.06).translate(x, 0.05, z)); } });
  // урсгалын цэгүүд
  const flowObj = (paths, mat) => {
    const P = paths.map((pts) => { const c = [0]; for (let i = 1; i < pts.length; i++) c.push(c[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]));
      return { pts, c, L: c[c.length - 1] }; });
    const SP = 0.45, N = P.reduce((a, p) => a + Math.max(2, Math.floor(p.L / SP)), 0);
    const im = new T.InstancedMesh(new T.SphereGeometry(0.075, 8, 6), mat, N); im.frustumCulled = false; im.visible = false; im.userData.noPick = true; im.userData.noBounds = true; im.userData.noGhost = true;
    const m4 = new T.Matrix4(), v = new T.Vector3();
    const at = (p, s) => { let i = 1; while (i < p.c.length - 1 && p.c[i] < s) i++; const t = (s - p.c[i - 1]) / Math.max(1e-6, p.c[i] - p.c[i - 1]); const a = p.pts[i - 1], q = p.pts[i];
      return v.set(a[0] + (q[0] - a[0]) * t, a[1] + (q[1] - a[1]) * t, a[2] + (q[2] - a[2]) * t); };
    const upd = (ph) => { let j = 0; for (const p of P) { const n = Math.max(2, Math.floor(p.L / SP)); for (let k = 0; k < n; k++) { const s = (((k * p.L) / n + ph) % p.L + p.L) % p.L;
      const u = at(p, s); m4.makeTranslation(u.x, u.y, u.z);
      im.setMatrixAt(j++, m4); } } im.instanceMatrix.needsUpdate = true; };
    upd(0); return { im, upd };
  };
  const HYDP = () => [[[PUMPS[0][0] + 0.4, PUMPS[0][1], PUMPS[0][2]], [0.0, DK + 1.05, 0.6], [0.3, DK + 0.75, 0.9], [0.55, DK + 0.4, 0.5], [0.6, DK + 0.25, 0.5], [3.6, DK + 0.06, 0.45],
    [4.4, DK + 0.06, -0.5], [4.5, DK + 0.25, -0.68], [4.45, 6.0, -0.72], [4.5, 10.5, -0.76], [4.75, 15.0, -0.55], [4.9, HEADY + 1.2, 0.27]],
  [[PUMPS[1][0] + 0.4, PUMPS[1][1], PUMPS[1][2]], [0.0, DK + 1.05, 0.4], [0.3, DK + 0.75, 0.6], [0.6, DK + 0.25, 0.4], [3.6, DK + 0.06, 0.35], [4.4, DK + 0.06, -0.4], [4.45, DK + 0.25, 0.62],
    [4.5, 2.9, 0.4], [4.6, 3.3, 0.1]]];
  const AIRP = () => [[[-0.8, DK + 1.42, 0], [-0.5, DK + 1.1, -0.28], [RCV[0] - 0.3, DK + 1.25, RCV[1] + 0.05], [RCV[0], DK + 1.7, RCV[1]], [RCV[0] + 0.3, DK + 1.85, RCV[1] + 0.4],
    [HX1 - 0.05, DK + 0.35, -0.55], [3.2, DK + 0.12, -0.55], [4.4, DK + 0.12, -0.6], [4.55, DK + 0.25, -0.72], [4.55, 6.0, -0.74], [4.62, 10.5, -0.78], [4.9, 15.3, -0.55], [PX, HEADY + 1.25, -0.2],
    [PX, HEADY + 0.9, 0], [PX, PIPE.y1, 0], [PX, PIPE.y0, 0], [PX, 0.3, 0]]];
  const addFlow = (sc, g, hyd) => { const f = flowObj(hyd ? HYDP() : AIRP(), hyd ? MT.flow : MT.flowA); g.add(f.im); FLOW.push(Object.assign(f, { sc })); };

  const SCOPES = [
    { k: "A", n: "Явах анги, тулгуур домкрат", y: 0, dir: [0.55, 0.32, 1], area: { x: [-7, 7], z: [3.9, 14] },
      views: [{ k: "all", n: "Өрмийн машин", c: [-0.5, 11.2, 0], h: [6.8, 11.2, 3.2], dir: [0.75, 0.25, 1] }, { k: "track", n: "Явах анги", c: [0, 1.0, 2.2], h: [4.2, 1.0, 0.7], dir: [0.3, 0.3, 1] },
        { k: "jack", n: "Тулгуур домкрат", c: [5.3, 1.2, 2.3], h: [0.7, 1.2, 0.7], dir: [0.8, 0.3, 1] }, { k: "ex", n: "Задаргаа", c: [0, 2.2, 3.4], h: [6.2, 2.4, 3.6], dir: [0.3, 0.5, 1] }],
      make(g) {
        const P = {}, R = SKIP.A;
        P.base = basePart("base", skipOf(R), { closed: true }, [belt(-1)]); interior("A", P.base, skipOf(R));
        P.track = K.grp(null, "track", [belt(1)]);
        P.tframe = part("tframe", (b) => tfInto(K, MT, b, 1)); P.spr = part("spr", (b) => sprInto(K, MT, b, 1)); P.idl = part("idl", (b) => idlInto(K, MT, b, 1));
        P.tensr = part("tensr", (b) => tensInto(K, MT, b, 1)); P.fdrive = part("fdrive", (b) => fdInto(K, MT, b, 1)); P.tmotor = part("tmotor", (b) => tmInto(K, MT, b, 1));
        const r1 = part("rol1", (b) => rolInto(K, MT, b, RX[0], 1)); RX.forEach((x, i) => { P["rol" + (i + 1)] = i ? clone(r1, x - RX[0]) : r1; });
        const c1 = part("car1", (b) => carInto(K, MT, b, CRX[0], 1)); CRX.forEach((x, i) => { P["car" + (i + 1)] = i ? clone(c1, x - CRX[0]) : c1; });
        for (let i = 0; i < 3; i++) { const rod = new T.Group(), b = new K.Bag(); jackRodInto(K, MT, b, i); b.bake(rod); P["jack" + (i + 1)] = part("jack" + (i + 1), (bb) => jackInto(K, MT, bb, i), [rod]);
          JR.push({ k: "jack" + (i + 1), rod }); }
        const tg = tagViz([2.6, 0, 3.4]); g.add(tg); OPS.A_loto = rise(tg, 1.4);
        const cr = viz((b) => { for (const x of [-4.6, -0.9, 3.9]) for (const z of [-1.05, 1.05]) for (let i = 0; i * 0.19 < FY0 + 0.28; i++) b.add(MT.wood, K.box(i % 2 ? 0.7 : 0.22, 0.18, i % 2 ? 0.22 : 0.7)
          .translate(x, 0.09 + i * 0.19, z)); }); g.add(cr); OPS.A_block = rise(cr, 1.0);
        const gg = viz((b) => { b.add(MT.red, K.rbox(0.12, 0.3, 0.12, 0.02).translate(IDL.x - 1.65, IDL.y + 0.45, CZ + 0.35)); b.add(MT.black, K.pipe([[IDL.x - 1.65, IDL.y + 0.3, CZ + 0.35],
          [IDL.x - 1.65, IDL.y + 0.2, CZ + 0.1], [IDL.x - 1.65, IDL.y + 0.15, CZ]], 0.012, 6)); b.add(MT.dark, K.box(0.4, 0.05, 0.3).translate(IDL.x - 1.65, 0.025, CZ + 0.8)); }); g.add(gg);
        OPS.A_tens = (t) => { gg.visible = t > 0.01; };
        labelW("Гинж", P.track, [-1.0, 1.5, CZ + 0.45], { off: [0, 0.8, 0.6] }); labelW("Хөтлөх од", P.spr, [SPR.x, SPR.y + 0.3, CZ + 0.1], { off: [-0.5, 0.8, 0.6] });
        labelW("Чиглүүлэх дугуй", P.idl, [IDL.x, IDL.y + 0.3, CZ + 0.2], { off: [0.5, 0.9, 0.6] }); labelW("Доод бул", P.rol3, [RX[2], RY, CZ + 0.25], { off: [0, -0.6, 0.8] });
        labelW("Дээд бул", P.car1, [CRX[0], CRY, CZ + 0.15], { off: [0.3, 0.7, 0.6] }); labelW("Явах редуктор", P.fdrive, [SPR.x, SPR.y + 0.4, CZ - 0.42], { off: [-0.6, 0.9, 0.2] });
        labelW("Явах гидромотор", P.tmotor, [SPR.x, SPR.y + 0.2, CZ - 0.85], { off: [-0.8, 0.7, 0] }); labelW("Татлагын цилиндр", P.tensr, [IDL.x - 1.2, IDL.y + 0.1, CZ + 0.25], { off: [0.2, 0.7, 0.6] });
        labelW("Гинжит рам", P.tframe, [0.6, 1.12, CZ], { off: [0.2, 0.9, 0.4] }); labelW("Тулгуур домкрат", P.jack1, [JK[0][0], 2.3, JK[0][1]], { off: [0.6, 0.6, 0.4] });
        labelW("Цамхаг", P.base, [MX1, 15, 0.5], { off: [0.8, 0.4, 0.4] }); labelW("Бүхээг", P.base, [CAB.x1, CAB.y1, CAB.z1], { off: [0.5, 0.6, 0.4] });
        labelW("Машины байр", P.base, [-3, HY, HZ], { off: [0, 0.8, 0.4] }); labelW("Тоос сорогч", P.base, [2.2, DK + 2.0, -1.75], { off: [0, 0.8, -0.4] });
        return P;
      },
      parts: partsA() },
    { k: "B", n: "Цамхаг ба өрмийн хэрэгсэл", y: 0, dir: [0.6, 0.35, 1], area: { x: [-14, 12], z: [3.9, 22] },
      views: [{ k: "mast", n: "Цамхаг", c: [4.6, 12.2, 0], h: [1.6, 10.4, 1.2], dir: [0.85, 0.22, 1] }, { k: "head", n: "Эргүүлэх толгой", c: [5.0, 14.3, 0], h: [1.1, 1.6, 1.1], dir: [0.8, 0.2, 1] },
        { k: "deck", n: "Өрмийн ширээ, хошуу", c: [5.15, 1.2, 0], h: [0.9, 1.3, 1.0], dir: [0.9, 0.3, 1] }, { k: "crown", n: "Цамхгийн орой", c: [4.95, 21.4, 0], h: [0.7, 0.9, 0.7], dir: [0.7, 0.2, 1] },
        { k: "ex", n: "Задаргаа", c: [-1, 7.5, 3.0], h: [9, 7, 4], dir: [0.3, 0.45, 1] }],
      make(g) {
        const P = {};
        P.base = basePart("base", skipOf(SKIP.B), { closed: true, noMast: true }, [belt(1), belt(-1)]); interior("B", P.base, skipOf(SKIP.B));
        const F = (k, fill, n0) => { const r = folPart(k, fill, n0); P[k] = r.obj; return r; };
        const ms = F("mast", (b) => mastInto(K, MT, b, true), HP), cw = F("crown", (b) => crownInto(K, MT, b), 0), fc = F("fcyl", (b) => fcylInto(K, MT, b), HP);
        const ch = F("chain", (b) => chainsInto(K, MT, b), HP), rh = F("rhead", (b) => rheadInto(K, MT, b), 0), m1 = F("rmot1", (b) => rmotInto(K, MT, b, 0), 0);
        F("rmot2", (b) => rmotInto(K, MT, b, 1), 0); const hs = F("hose", (b) => hoseInto(K, MT, b), HP), ca = F("carousel", (b) => carouselInto(K, MT, b), HP);
        const pp = F("pipe", (b) => pipeInto(K, MT, b), HP), bt = F("bit", (b) => bitInto(K, MT, b), 0);
        P.bush = part("bush", (b) => bushInto(K, MT, b)); P.hood = part("hood", (b) => hoodInto(K, MT, b)); P.wrench = part("wrench", (b) => wrenchInto(K, MT, b));
        P.mcyl1 = mcylPart("mcyl1", 1); P.mcyl2 = mcylPart("mcyl2", -1);
        const tg = tagViz([2.6, 0, 3.4]); g.add(tg); OPS.B_prs = rise(tg, 1.4);
        const tb = tagViz([6.6, 0, 3.4]); g.add(tb); OPS.B_bitl = rise(tb, 1.4);
        label("Цамхаг", ms.inner, [MX0, 17.5, MZ], { off: [-0.6, 0.4, 0.6] }); label("Оройн дугуй", cw.inner, [5.0, MY1 - 0.5, 0.4], { off: [0.6, 0.5, 0.4] });
        label("Тэжээх цилиндр", fc.inner, [4.72, 8.0, 0.13], { off: [-0.7, 0.3, 0.6] }); label("Тэжээх гинж", ch.inner, [5.0, 17.5, 0.3], { off: [0.7, 0.4, 0.6] });
        label("Эргүүлэх толгой", rh.inner, [PX + 0.4, HEADY, 0.45], { off: [0.7, 0.3, 0.6] }); label("Гидромотор", m1.inner, [4.92, HEADY + 1.05, 0.35], { off: [-0.5, 0.6, 0.5] });
        label("Шлангийн боодол", hs.inner, [4.55, 7.0, -0.75], { off: [-0.6, 0.3, -0.6] }); label("Хоолой солигч", ca.inner, [CAR[0], 9.5, CAR[1] - 0.4], { off: [0.5, 0.3, -0.6] });
        label("Өрмийн хоолой", pp.inner, [PX + 0.1, 5.0, 0.1], { off: [0.7, 0.2, 0.6] }); label("Шарошкан хошуу", bt.inner, [PX + 0.13, 0.4, 0.1], { off: [0.6, -0.2, 0.6] });
        labelW("Тавцангийн втулка", P.bush, [PX, DK + 0.06, 0.3], { off: [0.4, 0.6, 0.6] }); labelW("Тоосны бүрхүүл", P.hood, [5.7, 1.0, 0.55], { off: [0.6, -0.2, 0.6] });
        labelW("Салгах түлхүүр", P.wrench, [5.6, DK + 0.1, 0.35], { off: [0.7, 0.4, 0.4] }); labelW("Өргөх цилиндр", P.mcyl1, [3.6, 5.6, 0.72], { off: [-0.6, 0.3, 0.7] });
        return P;
      },
      parts: partsB() },
    { k: "C", n: "Хөдөлгүүр ба компрессор", y: 0, dir: [0.35, 0.45, 1], area: { x: [-8, 6], z: [3.9, 12] },
      views: [{ k: "engine", n: "Хөдөлгүүр", c: [-2.9, 3.4, 0], h: [3.4, 1.3, 2.3], dir: [0.25, 0.35, 1] }, { k: "comp", n: "Компрессор", c: [-0.9, 3.1, -0.3], h: [1.6, 1.0, 1.4], dir: [0.3, 0.12, 1] },
        { k: "cool", n: "Хөргөгч", c: [-5.6, 3.2, 0], h: [0.7, 1.2, 1.8], dir: [-0.9, 0.3, 0.6] }, { k: "all", n: "Өрмийн машин", c: [-0.5, 11.2, 0], h: [6.8, 11.2, 3.2], dir: [0.75, 0.25, 1] },
        { k: "ex", n: "Задаргаа", c: [-2.5, 3.6, 1.8], h: [4.5, 2.0, 3.5], dir: [0.3, 0.55, 1] }],
      make(g) {
        const P = {}, R = SKIP.C.filter((k) => !/^pump/.test(k)); // насос — pdrive эд ангид
        P.base = basePart("base", skipOf(SKIP.C), { cut: true }, [belt(1), belt(-1)]);
        const fill = { roof: roofInto, muff: muffInto, emount: emountInto, eng: engInto, comp: compInto, recv: recvInto, dhose: dhoseInto, cooler: coolerInto, fan: fanInto, airf: airfInto,
          ftank: ftankInto, fline: flineInto, pdrive: (KK, M, b) => { pdriveInto(KK, M, b); for (let i = 0; i < 3; i++) pumpInto(KK, M, b, i); } };
        for (const k of R) P[k] = part(k, (b) => fill[k](K, MT, b));
        const tg = tagViz([2.6, 0, 3.4]); g.add(tg); OPS.C_loto = rise(tg, 1.4);
        const pn = panViz([[EX, 3.25, 1.4, 0.8], [-5.9, 3.25, 0.7, 0.8], [-3.6, -3.25, 1.0, 0.7]]);
        { const b = new K.Bag(), s = (z) => Math.sign(z);
          for (const [a, c] of [[[EX, DK + 0.3, 0.45], [EX, 0.35, 3.25]], [[-5.97, DK + 0.12, 1.5], [-5.9, 0.35, 3.25]], [[-3.6, DK + 0.1, -2.15], [-3.6, 0.35, -3.25]]])
            b.add(MT.black, K.pipe([a, [a[0], a[1] - 0.05, s(c[2]) * 2.62], [c[0], 0.9, c[2] - s(c[2]) * 0.2], c], 0.025, 6, 0.15));
          b.bake(pn); pick0(pn); }
        g.add(pn); OPS.C_drain = (t) => { pn.visible = t > 0.01; };
        const bl = viz((b) => { b.add(MT.yel, K.box(0.06, 0.3, 0.2).translate(RCV[0] + 0.42, DK + 0.4, RCV[1])); b.add(MT.red, K.box(0.2, 0.05, 0.05).translate(RCV[0] + 0.5, DK + 0.25, RCV[1])); }); g.add(bl);
        OPS.C_blow = (t) => { bl.visible = t > 0.01; bl.rotation.y = 0; };
        addFlow("C", g, false);
        labelW("Дизель хөдөлгүүр", P.eng, [EX, DK + 1.6, 0.4], { off: [0, 0.8, 0.6] }); labelW("Насосны редуктор", P.pdrive, [-2.18, DK + 1.55, 0.5], { off: [0.2, 0.7, 0.6] });
        labelW("Компрессор", P.comp, [-1.15, DK + 1.3, 0.3], { off: [0.4, 0.8, 0.6] }); labelW("Тусгаарлагч сав", P.recv, [RCV[0], DK + 1.66, RCV[1]], { off: [0.5, 0.7, 0] });
        labelW("Хөргөгч", P.cooler, [-5.97, DK + 1.9, 1.2], { off: [-0.4, 0.8, 0.6] }); labelW("Сэнс", P.fan, [-5.6, DK + 1.6, 0.7], { off: [-0.2, 0.8, 0.6] });
        labelW("Агаар шүүгч", P.airf, [-3.3, DK + 2.1, 1.15], { off: [0, 0.7, 0.6] }); labelW("Түлшний сав", P.ftank, [-3.6, DK + 1.0, -1.82], { off: [0, 0.8, -0.3] });
        labelW("Утаа намсгагч", P.muff, [-2.9, HY + 0.45, -1.1], { off: [0, 0.7, -0.3] }); labelW("Дээвэр", P.roof, [-1.0, HY + 0.06, HZ], { off: [0, 0.7, 0.4] });
        labelW("Хөдөлгүүрийн дэр", P.emount, [ENG.x0 + 0.3, DK + 0.2, 0.52], { off: [-0.4, -0.4, 0.8] }); labelW("Түлшний шугам", P.fline, [-3.1, DK + 0.4, -1.0], { off: [-0.4, -0.4, 0.6] });
        return P;
      },
      parts: partsC() },
    { k: "D", n: "Гидравлик ба тоос сорогч", y: 0, dir: [0.4, 0.45, 1], area: { x: [-7, 7], z: [3.9, 12] },
      views: [{ k: "hyd", n: "Гидравлик", c: [-0.6, 3.1, 0.6], h: [1.6, 1.1, 1.6], dir: [0.35, 0.4, 1] }, { k: "dust", n: "Тоос сорогч", c: [2.9, 3.2, -1.8], h: [1.1, 1.3, 1.0], dir: [0.5, 0.35, -1] },
        { k: "hood", n: "Цооногийн бүрхүүл", c: [4.6, 1.2, -1.2], h: [1.4, 1.0, 1.6], dir: [0.8, 0.25, -1] }, { k: "all", n: "Өрмийн машин", c: [-0.5, 11.2, 0], h: [6.8, 11.2, 3.2], dir: [0.75, 0.25, 1] },
        { k: "ex", n: "Задаргаа", c: [0.5, 3.4, 0.5], h: [4.5, 2.0, 3.5], dir: [0.35, 0.55, 1] }],
      make(g) {
        const P = {}, R = SKIP.D;
        P.base = basePart("base", skipOf(R), { cut: true }, [belt(1), belt(-1)]);
        const fill = { htank: htankInto, valve: valveInto, filt: filtInto, hlines: hlinesInto, accum: accumInto, dcoll: dcollInto, dfan: dfanInto, dfilt: dfiltInto, duct: ductInto, wtank: wtankInto,
          wpump: wpumpInto };
        for (const k of R) P[k] = /^pump/.test(k) ? part(k, (b) => pumpInto(K, MT, b, +k.slice(4) - 1)) : part(k, (b) => fill[k](K, MT, b));
        const tg = tagViz([2.6, 0, 3.4]); g.add(tg); OPS.D_prs = rise(tg, 1.4);
        const pn = panViz([[-0.2, 3.25, 1.2, 0.8]]);
        { const b = new K.Bag(); b.add(MT.black, K.pipe([[-0.2, DK + 0.1, 2.15], [-0.2, DK + 0.05, 2.62], [-0.2, 0.9, 3.05], [-0.2, 0.35, 3.25]], 0.03, 6, 0.15)); b.bake(pn); pick0(pn); }
        g.add(pn); OPS.D_drain_h = (t) => { pn.visible = t > 0.01; };
        addFlow("D", g, true);
        labelW("Гидравлик сав", P.htank, [-0.2, DK + 1.35, 2.1], { off: [-0.3, 0.7, 0.6] }); labelW("Насос", P.pump1, [PUMPS[0][0], PUMPS[0][1] + 0.15, PUMPS[0][2]], { off: [-0.5, 0.7, 0.5] });
        labelW("Хуваарилагч", P.valve, [0.22, DK + 0.95, 0.9], { off: [0.4, 0.7, 0.6] }); labelW("Буцах шүүгч", P.filt, [-0.4, DK + 1.66, 1.6], { off: [-0.2, 0.7, 0.4] });
        labelW("Аккумулятор", P.accum, [0.3, DK + 0.88, -0.25], { off: [0.4, 0.7, -0.2] }); labelW("Гидравлик шугам", P.hlines, [0.0, DK + 1.05, 0.6], { off: [-0.5, 0.9, 0.4] });
        labelW("Тоос сорогч", P.dcoll, [2.2, DK + 2.0, -1.75], { off: [-0.3, 0.7, -0.5] }); labelW("Сорох сэнс", P.dfan, [3.15, DK + 2.45, -1.72], { off: [0.3, 0.6, -0.4] });
        labelW("Шүүгч хайрцаг", P.dfilt, [3.35, DK + 1.95, -1.4], { off: [0.5, 0.5, -0.3] }); labelW("Тоосны хоолой", P.duct, [4.4, 1.15, -2.72], { off: [0.4, -0.3, -0.6] });
        labelW("Ус шахах сав", P.wtank, [1.25, DK + 1.05, -2.35], { off: [-0.4, 0.6, -0.5] });
        return P;
      },
      parts: partsD() },
    { k: "E", n: "Цахилгаан ба бүхээг", y: 0, dir: [0.6, 0.4, 1], area: { x: [-7, 7], z: [3.9, 12] },
      views: [{ k: "cab", n: "Бүхээг", c: [2.3, 3.5, 1.7], h: [1.2, 1.4, 0.9], dir: [0.6, 0.35, 1] }, { k: "bat", n: "Аккумлятор, салгуур", c: [0.9, 2.75, 2.0], h: [0.55, 0.55, 0.55], dir: [0.15, 0.45, 1] },
        { k: "all", n: "Өрмийн машин", c: [-0.5, 11.2, 0], h: [6.8, 11.2, 3.2], dir: [0.75, 0.25, 1] }, { k: "ex", n: "Задаргаа", c: [0, 3.6, 1.6], h: [5.0, 2.2, 3.2], dir: [0.45, 0.5, 1] }],
      make(g) {
        const P = {}, R = SKIP.E;
        P.base = basePart("base", skipOf(R), { closed: true }, [belt(1), belt(-1)]); interior("E", P.base, skipOf(R));
        const fill = { mdisc: mdiscInto, alt: altInto, start: startInto, panel: panelInto, ecu: ecuInto, dcm: dcmInto, harn: harnInto, sens: sensInto, gps: gpsInto, cam: camInto,
          lights: (KK, M, b) => lightsInto(KK, M, b, true), estop: estopInto, cab: cabInto, hvac: hvacInto, ladder: ladderInto };
        for (const k of R) P[k] = /^bat/.test(k) ? part(k, (b) => batInto(K, MT, b, +k.slice(3) - 1)) : part(k, (b) => fill[k](K, MT, b));
        const tg = tagViz([2.6, 0, 3.4]); g.add(tg); OPS.E_loto = rise(tg, 1.4);
        const mm = viz((b) => { b.add(MT.yel, K.rbox(0.1, 0.18, 0.05, 0.01).translate(1.3, DK + 0.75, 2.6)); b.add(MT.red, K.pipe([[1.3, DK + 0.66, 2.6], [1.1, DK + 0.6, 2.4], [0.8, DK + 0.56, 1.9]], 0.006, 4));
          b.add(MT.black, K.pipe([[1.32, DK + 0.66, 2.6], [1.2, DK + 0.6, 2.4], [1.12, DK + 0.56, 1.9]], 0.006, 4)); }); g.add(mm); OPS.E_test = (t) => { mm.visible = t > 0.5; };
        labelW("Аккумлятор", P.bat2, [0.95, DK + 0.53, 2.25], { off: [0.3, 0.6, 0.6] }); labelW("Гол салгуур", P.mdisc, [0.7, DK + 1.12, 1.95], { off: [-0.3, 0.6, 0.6] });
        labelW("Гол самбар", P.panel, [0.87, DK + 1.9, -0.52], { off: [0.4, 0.5, -0.3] }); labelW("Бүхээг", P.cab, [CAB.x1, CAB.y1, CAB.z1], { off: [0.5, 0.6, 0.4] });
        labelW("Өрмийн удирдлагын модуль", P.dcm, [1.5, DK + 1.2, 1.7], { off: [-0.4, 0.8, 0.4] }); labelW("Антенн", P.gps, [2.95, CAB.y1 + 0.4, 1.0], { off: [0.3, 0.5, 0] });
        labelW("Агааржуулагч", P.hvac, [2.15, CAB.y1 + 0.22, 1.7], { off: [-0.4, 0.5, 0.3] }); labelW("Яаралтай зогсоох", P.estop, [5.8, DK + 0.95, 2.4], { off: [0.5, 0.5, 0.4] });
        labelW("Шат", P.ladder, [4.4, 0.9, 2.78], { off: [0.5, 0.3, 0.6] }); labelW("Гэрэлтүүлэг", P.lights, [MX1 + 0.08, 12.0, 0.7], { off: [0.6, 0.3, 0.4] });
        labelW("Генератор", P.alt, [ENG.x0 + 0.15, DK + 1.5, 0.55], { off: [-0.4, 0.6, 0.6] }); labelW("Мэдрэгч", P.sens, [PIV[0], PIV[1] + 0.1, 0.86], { off: [0.4, 0.5, 0.4] });
        labelW("Утасны боодол", P.harn, [2.2, DK + 0.06, 0.0], { off: [0, 0.6, 0.6] });
        return P;
      },
      parts: partsE() },
  ];
  for (const S of SCOPES) for (const p of S.parts) if (p.op) p.run = (t) => { OPV[S.k + "_" + p.k] = t; const f = OPS[S.k + "_" + p.k]; if (f) f(t); };

  let xr = false, sys = false, flow = false, A = null, visKey = "", ph = 0;
  const calc = { D: 270, W: S0.W, N: 90, f: 8, a: 7, b: 8, H: 15, J: 1.5, Q: S0.Q, d: 219, ki: 0.7, ta: 6 };
  const PR = { W: [10, 60], N: [40, 150], f: [4, 20], a: [4, 10], b: [4, 12], H: [8, 20], J: [0.5, 3], Q: [30, 110], d: [140, 273], ki: [0.5, 0.85], ta: [3, 12] };
  const BITS = [["200", "200 мм"], ["229", "229 мм"], ["251", "251 мм"], ["270", "270 мм"], ["311", "311 мм"]];
  const SYS0 = Object.keys(SYSC).map((k) => [MT[k], MT[k].color.getHex()]);
  const applyXr = () => {
    for (const m of [MT.house, MT.cabin]) { if (m.transparent !== xr) { m.transparent = xr; m.opacity = xr ? 0.2 : 1; m.depthWrite = !xr; m.needsUpdate = true; } }
    V.root.traverse((m) => { if (m.isMesh && (m.material === MT.house || m.material === MT.cabin)) m.userData.noPick = xr; });
  };
  const applySys = () => { Object.keys(SYSC).forEach((k, i) => { const m = MT[k]; m.color.set(sys ? SYSC[k] : SYS0[i][1]); m.emissive.set(sys ? SYSC[k] : 0x000000); m.emissiveIntensity = sys ? 0.35 : 0; }); };
  const GROUND = { A: [30, 26], B: [44, 40], C: [30, 26], D: [30, 26], E: [30, 26] };
  const setGround = (k) => { try { V.ground({ size: GROUND[k] || [30, 26], y: 0 }); } catch {} };
  function poseParts(dt, snap) {
    if (!A) return;
    const sc = A.scope;
    if (sc === "B") {
      const M = mastM();
      for (const f of FOL) { const goal = (A.isIn(f.k) ? M : f.n0) - f.n0; if (snap) f.cur = goal; else { const st = dt * 1.6; f.cur += clamp(goal - f.cur, -st, st); } f.piv.rotation.z = f.cur; }
      for (const c of MC) aimCyl(c, A.isIn(c.k) ? M : null);
    }
    if (sc === "A") { const t = opv("A_jdn"); for (const j of JR) j.rod.position.y = A.isIn(j.k) ? -0.5 * t : 0; }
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
  function model() {
    const { D, W, N, f, a, b, H, J, Q, ki, ta } = calc, d = Math.min(calc.d, D - 20);
    const sig = 10 * f, S = sig / 6.895, Din = D / 25.4, Wk = W * 2.2046;
    const prf = Math.max(0, 61 - 28 * Math.log10(S)) * (Wk / Din) * (N / 300), v = prf * 0.3048;
    const Lh = H + J, th = v > 0 ? (Lh / v) * 60 + ta : Infinity, holes = th > 0 && Number.isFinite(th) ? (12 * 60 * ki) / th : 0, msh = holes * Lh, vol = a * b * H, m3 = holes * vol;
    const Aan = (Math.PI / 4) * ((D / 1000) ** 2 - (d / 1000) ** 2), bav = Aan > 0 ? Q / 60 / Aan : 0, wpi = Wk / Din;
    return { D, d, sig, S, prf, v, Lh, th, holes, msh, vol, m3, spec: Lh / vol, bav, wpi };
  }
  function calcHtml() {
    const c = calc, m = model();
    return `<b>Механик өрөмдлөгийн хурд</b> (эргэлтийн өрмийн эмпирик томьёо, сургалтын): v = (61 − 28·lg S)·(W/D)·(N/300), S = σ<sub>ш</sub>/6.895 (кфунт/инч²), σ<sub>ш</sub> = 10·f = ${nf(m.sig, 0)} МПа;`
      + ` W/D = ${nf(c.W * 2.2046, 1)} кфунт / ${nf(m.D / 25.4, 2)} инч = ${nf(m.wpi, 2)}, N = ${nf(c.N, 0)} эрг/мин → <b>${nf(m.prf, 1)} фут/ц = ${nf(m.v, 1)} м/ц</b><br>`
      + `${m.wpi > 8 ? "Анхаар: W/D > 8 кфунт/инч — хошууны холхивчийн ачаалал их, хошууны нөөц багасна. " : ""}`
      + `<b>Цооног</b>: L = H + J = ${nf(c.H, 1)} + ${nf(c.J, 1)} = ${nf(m.Lh, 1)} м; хугацаа t = L/v·60 + t<sub>т</sub> = ${nf(m.th, 1)} мин<br>`
      + `<b>Ээлжийн бүтээмж</b> (12 ц, K<sub>и</sub> = ${nf(c.ki, 2)}): ${nf(m.holes, 1)} цооног · ${nf(m.msh, 0)} м/ээлж;`
      + ` нэг цооногийн тэсэлгээний эзэлхүүн a·b·H = ${nf(c.a, 1)}·${nf(c.b, 1)}·${nf(c.H, 1)} = ${nf(m.vol, 0)} м³`
      + ` → <b>${nf(m.m3, 0)} м³/ээлж</b>; хувийн өрөмдлөг ${nf(m.spec * 1000, 1)} м/1000 м³<br>`
      + `<b>Агаар үлээх хурд</b> (хошуу D = ${nf(m.D, 0)} мм, хоолой d = ${nf(m.d, 0)} мм): v<sub>а</sub> = Q/A`
      + ` = ${nf(c.Q / 60, 2)} / ${nf((Math.PI / 4) * ((m.D / 1000) ** 2 - (m.d / 1000) ** 2), 4)} = <b>${nf(m.bav, 1)} м/с</b>`
      + ` — ${m.bav < 25 ? "ХАНГАЛТГҮЙ (≥ 25 м/с): нунтаг цооногт үлдэж хошуу дахин бутлана" : m.bav > 60 ? "хэт их (> 60 м/с): хоолой, цооногийн хана элэгдэнэ" : "тохиромжтой (25–60 м/с)"}.<br>`
      + `Хэмжээ, норм — сургалтын утга; бодит ажилд тухайн машин, хошууны ашиглалтын баримт бичгийг мөрдөнө.`;
  }
  A = KA.create(V, X, {
    scopes: SCOPES, seed: 23, title: TITLE, level: "Засвар үйлчилгээ — сургалтын загвар", defectRate: 0.25, minDefects: 2, gap: 0.4,
    intro: "«Задралын зэрэг»-ээр өрмийн машиныг задалж, эд анги дээр дарж нэр, үүргийг уншаарай. "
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
    goal: "Тэсэлгээний цооногийн эргэлтийн өрмийн машины бүтцийг таван ажлын байраар (явах анги ба тулгуур, цамхаг ба өрмийн хэрэгсэл, хөдөлгүүр ба компрессор, гидравлик ба тоос сорогч, "
      + "цахилгаан ба бүхээг) задаргааны харагдацаар судалж; аюулгүй байдлын ажилбартайгаар зөв дарааллаар задалж-угсран, засвар үйлчилгээний хэмжилтийг нормтой харьцуулж шийдвэр гаргах; "
      + "өрөмдлөгийн хурд, ээлжийн бүтээмж, агаар үлээх хурдыг тооцох.",
    kit: ["Тэсэлгээний цооногийн эргэлтийн өрмийн машины сургалтын 3D загвар (Ø200–311 мм хошуу, ≈20 м цамхаг)", "Кран, дүүжлүүр, модон тулгуур дэр, хуруу шахагч", "Цоож, шошго (LOTO), манометр, мультиметр",
      "Урсгал хэмжигч, тосны шинжилгээ, хэт авианы зузаан хэмжигч, соронзон НК", "Цагираг шаблон, сүвний шаблон, щуп, индикатор, налуу хэмжигч"],
    theory: `<h4>Ерөнхий бүтэц</h4><p>Ил уурхайд тэсэлгээний цооногийг (Ø200–311 мм, гүн 8–20 м) <b>эргэлтийн өрөмдлөгөөр</b> өрөмддөг: шарошкан хошууг эргүүлж, түүн дээр хүнд тэжээх хүч (≈${S0.W} т, сургалтын)
өгч чулууг бутлах ба шахсан агаараар нунтгийг цооногоос үлээнэ. Машин нь <b>явах анги</b> (гинж, бул, од, явах редуктор, гидромотор, гурван тулгуур домкрат), <b>гол рам ба машины байр</b>,
<b>цамхаг</b> (≈${S0.mast} м, тэжээх цилиндр ба гинж, эргүүлэх толгой, хоолой солигч), <b>хүчний байгууламж</b> (дизель, насосны редуктор, шурган компрессор, хөргөгч),
<b>гидравлик систем</b>, <b>тоос сорогч</b>, <b>цахилгаан ба бүхээг</b>оос бүрдэнэ.</p>
<h4>Ажиллах зарчим ба урсгал</h4><p><b>Хүч</b>: дизель → насосны редуктор → гидравлик насосууд → хуваарилагч → эргүүлэх толгойн гидромотор (эргэлт), тэжээх цилиндр ба гинж (тэжээх хүч),
явах гидромотор, домкрат, цамхаг өргөх цилиндр. <b>Агаар</b>: дизель → шурган компрессор → тусгаарлагч сав → агаарын шланг → толгойн эргэх холбоос → хоолой → хошуу → цооногийн цагираг зай
→ гадаргуу → бүрхүүл → тоос сорогч. Өрөмдлөгийн өмнө машиныг домкратаар тэгшилж, цамхгийг босоо (эсвэл налуу) түгжинэ; шилжихдээ цамхгийг хэвтүүлнэ.</p>
<h4>Тооцоо</h4><p>Механик хурд (эргэлтийн өрмийн эмпирик томьёо, сургалтын): <b>v = (61 − 28·lg S)·(W/D)·(N/300)</b> фут/ц, S — чулууны шахалтын бат бэх (кфунт/инч²), σ<sub>ш</sub> ≈ 10·f МПа,
f — бат бэхийн коэффициент, W — тэжээх хүч (кфунт), D — хошууны диаметр (инч), N — эргэлт (эрг/мин). Цооногийн урт L = H + J (J — доод өрөмдлөг), нэг цооногийн хугацаа t = L/v + t<sub>т</sub>.
Агаар үлээх хурд v<sub>а</sub> = Q / (π/4·(D² − d²)) нь 25 м/с-ээс их байх ёстой (хүнд нунтагт 35 м/с орчим), хэт их бол хоолой, цооногийн хана элэгдэнэ.</p>
<h4>Засвар үйлчилгээний хэмжилт</h4><p>Хошууны диаметрийн (gauge) элэгдэл, шарошкийн люфт, хоолойн хана ба сүв, гинжний сунал, гинжит явах ангийн алхам ба хавтангийн шүд, гидромоторын дренажийн урсгал,
цилиндрийн суулт, шүүгчийн эсэргүүцэл, тусгаарлагч савны хананы зузаан, аккумуляторын азотын даралт, аккумляторын хүчдэл зэргийг нормтой харьцуулна: <b>Тэнцсэн</b> / <b>Засварлах</b> / <b>Солих</b>.
<b>Хэмжээ, норм — сургалтын утга; үйлдвэрлэгчийн албан ёсны өгөгдөл, засварын гарын авлага биш.</b> Бодит засварт тухайн машины ашиглалт, засварын баримт бичгийг мөрдөнө.</p>`,
    safety: "Засварын өмнө машиныг тэгш талбайд тавьж, цамхгийг буулгах эсвэл түгжиж, хөдөлгүүрийг зогсоож аккумляторын салгуурыг цоожилно (LOTO). Гидравлик ба агаарын даралтыг гаргаж "
      + "манометрээр 0 болохыг шалгана — даралттай тос арьсанд нэвтэрч, даралттай агаар хэсгийг шидэх аюултай. Өргөсөн машин, цамхаг, толгойн доор тулгуур дэргүйгээр орохгүй; гинжний татлагыг "
      + "сулруулахдаа хавхлагын урд зогсохгүй. Өндөрт (цамхаг, дээвэр) хамгаалах бүс зүүнэ; өрөмдлөгийн үед ширээ, эргэлдэх хоолойд ойртохгүй, чихэвч, тоосны амны хаалт хэрэглэнэ.",
    steps: ["«Ажлын байр»-аа сонгож «Задралын зэрэг»-ээр задлан эд анги бүр дээр дарж нэр, үүргийг уншина (Явах анги · Цамхаг · Хөдөлгүүр · Гидравлик ба тоос · Цахилгаан ба бүхээг)",
      "«Хөдөлгүүр ба компрессор» ажлын байрт агаарын, «Гидравлик ба тоос сорогч»-т тосны урсгалыг («Урсгалыг харуулах») мөшгиж, «Системийг өнгөөр ялгах»-аар системүүдийг ялгана",
      "«Задлах дасгал»: аюулгүй байдлын ажилбарыг (домкратаар өргөх, тулгуур дэр, цамхгийг хэвтүүлэх, LOTO, даралт гаргах) хийж, зөв дарааллаар салгаад хэмжилтийг нормтой харьцуулан шийднэ",
      "«Угсрах дасгал»: урвуу дарааллаар угсарч, угсралтын дараах туршилт, хэмжилтийг (гинжний унжилт, хамгаалах хавхлагын даралт, яаралтай зогсоох товч г.м.) шийднэ",
      "Хошууны диаметр, тэжээх хүч, эргэлт, чулууны бат бэх, торын хэмжээ, агаарын зарцуулгыг өөрчилж «Өрөмдлөгийн бүтээмжийг тооцох»-ыг дарна"],
    params: [...A.params(),
      { k: "xr", n: "Машины байр, бүхээгийг тунгалаг", bool: true, v: false },
      { k: "sys", n: "Системийг өнгөөр ялгах (гидравлик — улбар, агаар — цэнхэр, хөргөлт — хөх, түлш — ногоон, цахилгаан — шар)", bool: true, v: false },
      { k: "flow", n: "Урсгалыг харуулах (агаар, гидравлик тос)", bool: true, v: false },
      { k: "D", n: "Хошууны диаметр D", opts: BITS, v: "270" },
      { k: "W", n: "Тэжээх хүч W", u: "т", min: 10, max: 60, step: 1, v: S0.W },
      { k: "N", n: "Эргэлт N", u: "эрг/мин", min: 40, max: 150, step: 5, v: 90 },
      { k: "f", n: "Чулууны бат бэхийн коэффициент f", u: "", min: 4, max: 20, step: 0.5, v: 8 },
      { k: "a", n: "Цооног хоорондын зай a", u: "м", min: 4, max: 10, step: 0.5, v: 7 },
      { k: "b", n: "Эгнээ хоорондын зай b", u: "м", min: 4, max: 12, step: 0.5, v: 8 },
      { k: "H", n: "Шатын өндөр H", u: "м", min: 8, max: 20, step: 0.5, v: 15 },
      { k: "J", n: "Доод өрөмдлөг J", u: "м", min: 0.5, max: 3, step: 0.1, v: 1.5 },
      { k: "Q", n: "Компрессорын зарцуулга Q", u: "м³/мин", min: 30, max: 110, step: 1, v: S0.Q },
      { k: "d", n: "Хоолойн гадна диаметр d", u: "мм", min: 140, max: 273, step: 1, v: 219 },
      { k: "ki", n: "Ашиглалтын коэффициент K_и", u: "", min: 0.5, max: 0.85, step: 0.01, v: 0.7 },
      { k: "ta", n: "Туслах хугацаа (цооног бүрд) t_т", u: "мин", min: 3, max: 12, step: 0.5, v: 6 }],
    actions: [...A.actions(), { k: "calc", n: "Өрөмдлөгийн бүтээмжийг тооцох", icon: "check" }],
    chart: A.chart, cols: A.cols,
    reset() { A.reset(); X.result(null); visKey = ""; poseParts(0, true); syncVis(); },
    onParam(k, v) {
      if (A.onParam(k, v)) { syncVis(); return; }
      if (k === "xr") { xr = !!v; visKey = ""; syncVis(); }
      else if (k === "sys") { sys = !!v; applySys(); }
      else if (k === "flow") { flow = !!v; visKey = ""; syncVis(); if (flow) X.step(1); }
      else if (k === "D") { const x = +v; if ([200, 229, 251, 270, 311].includes(x)) calc.D = x; }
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
      if (flow && A.mode === "view") { ph += dt * 1.6; for (const f of FLOW) if (f.sc === A.scope) f.upd(ph); }
    },
    read() {
      const m = model();
      return [...A.read(), ["Механик хурд", nf(m.v, 1), "м/ц"], ["Нэг цооногийн хугацаа", Number.isFinite(m.th) ? nf(m.th, 0) : "—", "мин"], ["Ээлжид өрөмдөх", nf(m.msh, 0), "м"],
        ["Ээлжийн тэсэлгээний эзэлхүүн", nf(m.m3, 0), "м³"], ["Агаар үлээх хурд", nf(m.bav, 1), "м/с"]];
    },
    busy: () => A.busy(),
    snap: () => Object.assign(A.snap(), { c: { ...calc }, o: [xr ? 1 : 0, sys ? 1 : 0, flow ? 1 : 0] }),
    load(s) {
      A.load(s);
      if (s && typeof s.c === "object" && s.c) { for (const k of Object.keys(PR)) { const x = +s.c[k]; if (Number.isFinite(x)) calc[k] = clamp(x, PR[k][0], PR[k][1]); }
        const dd = +s.c.D; if ([200, 229, 251, 270, 311].includes(dd)) calc.D = dd; }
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

L.sim("mdr", (X, mode) => lab(X, SPEC[mode] ? mode : "blast"));
})();
