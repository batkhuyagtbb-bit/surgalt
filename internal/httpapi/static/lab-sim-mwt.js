/* surgalt.mn — Лаборатори «Уурхайн усны машин»: задлах · хэмжих · угсрах (mwt.water).
   3D — SGPro (lab-pro.js); задлах/угсрах — SGProAsm (lab-pro-asm.js).
   Координат (1 = 1 м): x — машины дагуу (+x урагш), y — дээш (газар y = 0), z — хөндлөн. Бүх хэмжээ, норм — сургалтын утга. */
(() => {
"use strict";
const L = window.SGLab;
if (!L || !L.sim) return;

const TAU = Math.PI * 2;
const nf = (v, d) => (Number.isFinite(v) ? v.toFixed(d) : "—");
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp3 = (a, c, t) => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t, a[2] + (c[2] - a[2]) * t];
const SYS = { hyd: "sysH", ele: "sysE", cool: "sysC", fuel: "sysF", water: "sysW" };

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
  // x-y хавтгай дахь a→c хэрчмийн дагуух дөрвөлжин дам нуруу: өргөн w (z), өндөр h, z төвтэй
  function beam(a, c, w, h, z = 0, r = 0.02) { const dx = c[0] - a[0], dy = c[1] - a[1], l = Math.hypot(dx, dy) || 1e-3; return rbox(l, h, w, r).rotateZ(Math.atan2(dy,
      dx)).translate((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, z); }
  return { T, hi, q, mat, Bag, prep, merge, box, rbox, cyl, cylX, cylZ, lathe, torus, tube, shape, circ, ext, XZ, poly, hexa, loft, slab, rodG, gearPts, grp, beam };
}

/* ======================= материал ======================= */
// pal: { paint — үндсэн будаг, paint2 — хоёрдогч, frame — рам, shell — «тунгалаг» горимд нэвт харагдах хавтан, rim — обод }
function mats(V, pal) {
  const M = V.M, T = V.THREE;
  const keep = (m) => { m.userData.own = true; m.userData.keep = true; return m; };
  const std = (c, r, mt, o = {}) => keep(new T.MeshStandardMaterial(Object.assign({ color: c, roughness: r, metalness: mt }, o)));
  const P = (hex, r = 0.46, mt = 0.32) => M.paint(hex, { rough: r, metal: mt, clear: 0.2 });
  return {
    paint: P(pal.paint), paint2: P(pal.paint2 || "#30353a", 0.5, 0.3), frame: P(pal.frame || pal.paint, 0.5, 0.3), rimP: P(pal.rim || "#8b9399", 0.45, 0.35),
    shell: keep(new T.MeshPhysicalMaterial({ color: pal.shell || pal.paint, roughness: 0.46, metalness: 0.32, clearcoat: 0.2, side: T.DoubleSide })),
    shell2: keep(new T.MeshPhysicalMaterial({ color: pal.shell2 || pal.paint, roughness: 0.46, metalness: 0.32, clearcoat: 0.2, side: T.DoubleSide })),
    white: P("#e4e7ea", 0.5, 0.2), red: P("#b8231c"), rail: P(pal.rail || "#f0c22c"), hcyl: P(pal.hcyl || "#2c3034", 0.4, 0.4), grey: P("#8a9297"), eng: P(pal.eng || "#5d666c", 0.5, 0.4),
    steel: M.steel(), iron: M.metal("#5a5f64", 0.55), engD: M.metal("#454b51", 0.5), dark: M.metal("#363b40", 0.55), chrome: M.chrome(), cast: M.cast("#646b71"), alu: M.alu(),
    rad: M.metal("#9aa1a6", 0.4), copper: M.metal("#b8743a", 0.35), tread: M.metal("#6d7378", 0.5),
    tire: M.plastic("#1b1d20", 0.9), rubber: M.rubber(), hose: M.plastic("#15171a", 0.7), cable: M.plastic("#222529", 0.55), hv: M.plastic("#e46f1a", 0.5),
    plast: M.plastic("#33373c", 0.55), black: M.plastic("#1d2023", 0.6), seat: M.plastic("#24272b", 0.8),
    glass: M.glass({ tint: "#cfe5f0", opacity: 0.26 }), lamp: M.emissive("#fff3d6", 1.3), amber: M.emissive("#ffa41a", 1.5), redL: M.emissive("#ff3b2f", 1.1),
    sysH: std(0xf97316, 0.45, 0.25), sysE: std(0xfacc15, 0.45, 0.25), sysC: std(0x3b82f6, 0.45, 0.25), sysF: std(0x22c55e, 0.45, 0.25), sysW: std(0x22d3ee, 0.4, 0.2),
    stand: P("#3f5f7a"), prop: P("#c62828"), chock: P("#f59e0b"),
  };
}

/* ======================= нийтлэг эд ангийн геометр (дэлхийн координат; b — Bag) ======================= */
// Дугуй (шин + обод): тэнхлэг z, гадна тал +z, төв (0, 0, 0). w = { R, W, rr — обод, rim — материалын түлхүүр, dual — давхар дугуйн завсар (0 — дан) }
function wheelF(K, MT, b, w) {
  const h = w.R - w.rr, lh = Math.min(0.1, h * 0.17), R0 = w.R - lh, W = w.W, rr = w.rr, gap = w.dual || 0, RM = MT[w.rim || "rimP"];
  const zs = gap ? [-(W + gap) / 2, (W + gap) / 2] : [0];
  const tireG = K.lathe([[rr, -W * 0.41], [rr + h * 0.28, -W * 0.49], [rr + h * 0.7, -W * 0.5], [R0 - h * 0.07, -W * 0.46], [R0, -W * 0.37], [R0, W * 0.37], [R0 - h * 0.07, W * 0.46],
    [rr + h * 0.7, W * 0.5], [rr + h * 0.28, W * 0.49], [rr, W * 0.41]], 48).rotateX(Math.PI / 2);
  const rimG = K.lathe([[rr - 0.025, W * 0.45], [rr - 0.025, -W * 0.45], [rr + 0.045, -W * 0.45], [rr + 0.045, -W * 0.42], [rr, -W * 0.39], [rr, W * 0.39], [rr + 0.045, W * 0.42],
    [rr + 0.045, W * 0.45], [rr - 0.025, W * 0.45]], 40).rotateX(Math.PI / 2);
  const n = Math.max(12, Math.round((TAU * R0) / (K.hi ? 0.3 : 0.46))), tl = ((TAU * R0) / n) * 0.5;
  const lug = [-1, 1].map((s) => K.box(lh * 1.25, tl, W * 0.44).rotateX(s * 0.42).translate(R0 + lh * 0.38, 0, s * W * 0.24));
  for (const z of zs) {
    b.add(MT.tire, tireG.clone().translate(0, 0, z)); b.add(RM, rimG.clone().translate(0, 0, z));
    for (let i = 0; i < n; i++) for (const s of [0, 1]) b.add(MT.tire, lug[s].clone().rotateZ(((i + s * 0.5) / n) * TAU).translate(0, 0, z));
  }
  tireG.dispose(); rimG.dispose(); lug.forEach((g) => g.dispose());
  const zo = gap ? (W + gap) / 2 + W * 0.38 : W * 0.38;
  b.add(RM, K.cylZ(rr - 0.03, 0.04, 40).translate(0, 0, gap ? 0 : W * 0.06));
  b.add(MT.dark, K.cylZ(rr * 0.4, zo + W * 0.3, 28).translate(0, 0, (zo - W * 0.3) / 2));
  b.add(MT.steel, K.lathe([[rr * 0.3, 0], [rr * 0.3, 0.035], [rr * 0.18, 0.08], [0.001, 0.09]], 24).rotateX(Math.PI / 2).translate(0, 0, zo));
  const nb = K.hi ? 14 : 8;
  for (let i = 0; i < nb; i++) { const a = (i / nb) * TAU; b.add(MT.steel, K.cylZ(0.024, 0.05, 6).translate(rr * 0.33 * Math.cos(a), rr * 0.33 * Math.sin(a), zo)); }
  b.add(MT.steel, K.cylZ(0.012, 0.07, 6).translate(rr * 0.72, rr * 0.36, gap ? (W + gap) / 2 - W * 0.38 : W * 0.3));
}
// Гүүр: тэнхлэг z ∈ [−zL, zL] (x, y); r — их биеийн радиус; o: { dir — дифференциалын оролт (+1 урагш, −1 хойш, 0 — байхгүй), hub — захын редукторын радиус (0 — зурахгүй),
//   brk — тоормосны хайрцаг (false — зурахгүй), m }
function axleF(K, MT, b, x, y, zL, r, o = {}) {
  const m = o.m || MT.paint2, d = o.dir ?? 1;
  b.add(m, K.cylZ(r, 2 * zL, 20).translate(x, y, 0));
  b.add(m, K.torus(r * 1.6, r * 0.35, 8, 24).rotateY(Math.PI / 2).translate(x, y, 0));
  for (const s of [-1, 1]) {
    if (o.brk !== false) brkF(K, MT, b, x, y, s * (zL - 0.36), r * 1.28);
    if (o.hub !== 0) fdF(K, MT, b, x, y, s * (zL - 0.1), o.hub || r * 1.75);
  }
  if (d) diffF(K, MT, b, x, y, r, d);
}
const brkF = (K, MT, b, x, y, z, r) => { b.add(MT.paint2, K.cylZ(r, 0.18, 22).translate(x, y, z)); b.add(MT.steel, K.cyl(0.02, 0.02, 0.08, 6).translate(x, y + r + 0.02, z)); };
function fdF(K, MT, b, x, y, z, hr) {
  b.add(MT.cast, K.cylZ(hr, 0.26, 28).translate(x, y, z));
  b.add(MT.cast, K.cylZ(hr * 0.55, 0.32, 20).translate(x, y, z + Math.sign(z || 1) * 0.06));
  if (K.hi) for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; b.add(MT.steel, K.cylZ(0.016, 0.28, 6).translate(x + hr * 0.82 * Math.cos(a), y + hr * 0.82 * Math.sin(a), z)); }
}
function diffF(K, MT, b, x, y, r, d) {
  b.add(MT.cast, K.lathe([[0.001, -r * 1.1], [r * 1.5, -r * 0.9], [r * 2.0, 0], [r * 1.8, r * 0.9], [r * 1.0, r * 1.6], [r * 0.55, r * 1.9], [0.001, r * 1.95]], 28).rotateZ((-Math.PI / 2) * d)
    .translate(x, y, 0));
  b.add(MT.steel, K.cylX(r * 0.42, 0.14, 16).translate(x + d * r * 2.0, y, 0));
  if (K.hi) for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; b.add(MT.steel, K.cylX(0.016, 0.05, 6).translate(x + d * r * 0.25, y + r * 1.55 * Math.cos(a), r * 1.55 * Math.sin(a))); }
}
// Кардан гол: a → c, r
function shaftF(K, MT, b, a, c, r = 0.06) {
  b.add(MT.steel, K.rodG(lerp3(a, c, 0.08), lerp3(a, c, 0.92), r, r, 14));
  for (const t of [0, 1]) { const q = lerp3(a, c, t); b.add(MT.dark, K.rodG(lerp3(a, c, t === 0 ? 0 : 0.92), lerp3(a, c, t === 0 ? 0.08 : 1), r * 1.6, r * 1.6, 14)); b.add(MT.steel, K.cyl(r * 0.5,
      r * 0.5, r * 3.4, 8).translate(q[0], q[1], q[2])); }
  b.add(MT.dark, K.rodG(lerp3(a, c, 0.45), lerp3(a, c, 0.55), r * 1.25, r * 1.25, 14));
}
// Гидравлик цилиндр a (их бие) → c (шток); r — их биеийн радиус; o: { e — их биеийн хувь, eye — нүдний тэнхлэг "x"|"y"|"z", m }
function hcylF(K, MT, b, a, c, r, o = {}) {
  const e = o.e ?? 0.55, m = o.m || MT.hcyl, p = lerp3(a, c, e), eye = o.eye || "z";
  b.add(m, K.rodG(lerp3(a, c, 0.02), p, r, r, 16));
  b.add(MT.steel, K.rodG(lerp3(a, c, e - 0.035), p, r * 1.13, r * 1.13, 16));
  b.add(MT.chrome, K.rodG(p, lerp3(a, c, 0.97), r * 0.55, r * 0.55, 12));
  for (const q of [a, c]) { const g = eye === "y" ? K.cyl(r * 1.05, r * 1.05, r * 1.7, 12) : eye === "x" ? K.cylX(r * 1.05, r * 1.7, 12) : K.cylZ(r * 1.05, r * 1.7, 12); b.add(MT.dark, g.translate(q[0], q[1], q[2])); }
  const dy = Math.abs(c[1] - a[1]) / (Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]) || 1), off = dy > 0.75 ? [r * 1.2, 0, 0] : [0, r * 1.2, 0];
  const q0 = lerp3(a, c, 0.1), q1 = lerp3(a, c, e - 0.07);
  b.add(MT.hose, K.tube([[q0[0] + off[0], q0[1] + off[1], q0[2]], lerp3([q0[0] + off[0] * 1.5, q0[1] + off[1] * 1.5, q0[2]], [q1[0] + off[0] * 1.5, q1[1] + off[1] * 1.5, q1[2]], 0.5),
    [q1[0] + off[0], q1[1] + off[1], q1[2]]], r * 0.22, 10, 6));
}
const tubeF = (K, mt, b, pts, r) => b.add(mt, K.tube(pts, r, Math.max(10, pts.length * 7), 6));
// Дизель хөдөлгүүр: тэнхлэг x; o = { x0, x1, y — тахир гол, z, w, h, v — V хэлбэр, n — цилиндр, rev — нисдэг дугуй x1 талд }
function engineF(K, MT, b, o) {
  const L = o.x1 - o.x0, w = o.w, h = o.h, M4 = o.rev ? K.mat([o.x1, o.y, o.z], [0, 0, 0], [-1, 1, 1]) : K.mat([o.x0, o.y, o.z]), add = (mt, g) => b.add(mt, g, M4);
  add(MT.eng, K.rbox(L * 0.88, h * 0.46, w * 0.64, 0.03).translate(L * 0.52, -h * 0.02, 0));
  add(MT.engD, K.rbox(L * 0.74, h * 0.2, w * 0.5, 0.03).translate(L * 0.54, -h * 0.33, 0));
  const banks = o.v ? [-1, 1] : [0], nb = o.v ? o.n / 2 : o.n, cl = (L * 0.84) / nb;
  for (const s of banks) {
    const a = s * 0.6, oz = s * w * 0.17, oy = o.v ? h * 0.24 : h * 0.3, tY = oy + Math.cos(a) * h * 0.2, tZ = oz + Math.sin(a) * h * 0.2;
    add(MT.eng, K.rbox(L * 0.86, h * 0.36, o.v ? w * 0.3 : w * 0.5, 0.03).rotateX(a).translate(L * 0.52, oy, oz));
    for (let i = 0; i < nb; i++) add(MT.paint2, K.rbox(cl * 0.88, h * 0.08, o.v ? w * 0.22 : w * 0.34, 0.02).rotateX(a).translate(L * 0.1 + (i + 0.5) * cl, tY, tZ));
    const ez = o.v ? oz + s * w * 0.21 : w * 0.31, ey = o.v ? oy - h * 0.02 : oy;
    add(MT.iron, K.cylX(h * 0.05, L * 0.8, 10).translate(L * 0.5, ey, ez));
    if (K.hi) for (let i = 0; i < nb; i++) add(MT.iron, K.cylZ(h * 0.03, w * 0.08, 8).translate(L * 0.1 + (i + 0.5) * cl, ey, ez - Math.sign(ez || 1) * w * 0.05));
    if (!o.v) add(MT.engD, K.cylX(h * 0.07, L * 0.78, 12).translate(L * 0.5, oy, -w * 0.3));
  }
  add(MT.engD, K.lathe([[w * 0.47, 0], [w * 0.47, 0.06], [w * 0.4, 0.2], [w * 0.32, 0.24], [w * 0.3, 0.25]], 32).rotateZ(Math.PI / 2).translate(0, -h * 0.05, 0));
  add(MT.steel, K.cylX(h * 0.17, 0.07, 28).translate(L * 0.99, -h * 0.12, 0));
  add(MT.engD, K.cylX(h * 0.1, 0.16, 20).translate(L * 0.95, h * 0.13, 0));
  add(MT.black, K.box(0.05, h * 0.42, h * 0.08).translate(L * 1.0, 0, h * 0.12));
  add(MT.grey, K.cyl(h * 0.07, h * 0.07, h * 0.26, 16).translate(L * 0.3, -h * 0.12, -w * 0.42));
  add(MT.grey, K.cyl(h * 0.07, h * 0.07, h * 0.26, 16).translate(L * 0.42, -h * 0.12, -w * 0.42));
  add(MT.engD, K.rbox(L * 0.25, h * 0.14, w * 0.12, 0.02).translate(L * 0.6, h * 0.02, -w * 0.4));
  for (const x of [0.15, 0.85]) add(MT.steel, K.torus(h * 0.05, h * 0.014, 6, 12).translate(L * x, h * 0.6, 0));
}
// Турбо-цэнэглэгч: тэнхлэг z, p — төв, r — хэмжээ, s — компрессорын тал (±1)
function turboF(K, MT, b, p, r, s = 1) {
  const [x, y, z] = p;
  b.add(MT.iron, K.torus(r * 0.62, r * 0.38, 10, 22).translate(x, y, z));
  b.add(MT.iron, K.cylZ(r * 0.6, r * 0.7, 20).translate(x, y, z));
  b.add(MT.engD, K.cylZ(r * 0.38, r * 0.55, 16).translate(x, y, z + s * r * 0.6));
  b.add(MT.alu, K.cylZ(r * 0.9, r * 0.5, 24).translate(x, y, z + s * r * 1.1));
  b.add(MT.alu, K.cylZ(r * 0.5, r * 0.5, 18).translate(x, y, z + s * r * 1.55));
  b.add(MT.iron, K.cyl(r * 0.3, r * 0.3, r * 0.9, 14).translate(x + r * 0.55, y - r * 0.6, z));
  b.add(MT.alu, K.cyl(r * 0.28, r * 0.28, r * 0.8, 14).translate(x, y + r * 0.85, z + s * r * 1.1));
}
// Радиатор: o = { x, y0, y1, z0, z1, t }; нүүр x тэнхлэгт
function radF(K, MT, b, o) {
  const yc = (o.y0 + o.y1) / 2, zc = (o.z0 + o.z1) / 2, H = o.y1 - o.y0, W = o.z1 - o.z0, t = o.t || 0.16;
  b.add(MT.rad, K.box(t, H * 0.82, W * 0.9).translate(o.x, yc, zc));
  const n = Math.max(6, Math.round((H * 0.8) / (K.hi ? 0.05 : 0.09)));
  for (let i = 0; i < n; i++) b.add(MT.engD, K.box(t * 1.04, 0.01, W * 0.9).translate(o.x, o.y0 + H * 0.1 + ((i + 0.5) * H * 0.8) / n, zc));
  for (const y of [o.y0 + H * 0.045, o.y1 - H * 0.045]) b.add(MT.eng, K.rbox(t * 1.3, H * 0.09, W * 0.94, 0.02).translate(o.x, y, zc));
  for (const z of [o.z0 + 0.03, o.z1 - 0.03]) b.add(MT.dark, K.box(t * 1.4, H, 0.06).translate(o.x, yc, z));
  b.add(MT.steel, K.cyl(0.05, 0.05, 0.06, 14).translate(o.x, o.y1 + 0.02, o.z1 - W * 0.2));
  b.add(MT.hose, K.cylX(0.06, 0.25, 12).translate(o.x - Math.sign(o.f || 1) * 0.2, o.y1 - H * 0.12, zc));
  b.add(MT.hose, K.cylX(0.06, 0.25, 12).translate(o.x - Math.sign(o.f || 1) * 0.2, o.y0 + H * 0.12, zc - W * 0.15));
}
// Сэнс: тэнхлэг x, o = { x, y, z, r }
function fanF(K, MT, b, o) {
  const { x, y, z, r } = o;
  b.add(MT.dark, K.lathe([[r * 1.03, -0.05], [r * 1.1, -0.05], [r * 1.1, 0.05], [r * 1.03, 0.05], [r * 1.03, -0.05]], 40).rotateZ(Math.PI / 2).translate(x, y, z));
  b.add(MT.engD, K.cylX(r * 0.2, 0.16, 18).translate(x, y, z));
  const n = 9; for (let i = 0; i < n; i++) b.add(MT.black, K.box(0.014, r * 0.8, r * 0.26).rotateY(0.45).translate(0, r * 0.58, 0).rotateX((i * TAU) / n).translate(x, y, z));
}
// Сараалж / тор: x хавтгайд, y0..y1, z0..z1
function grilleF(K, MT, b, x, y0, y1, z0, z1, mt) {
  const m = mt || MT.dark, H = y1 - y0, W = z1 - z0, n = Math.max(4, Math.round(W / 0.12)), k = Math.max(3, Math.round(H / 0.18));
  for (let i = 0; i <= n; i++) b.add(m, K.box(0.04, H, 0.025).translate(x, (y0 + y1) / 2, z0 + (i * W) / n));
  for (let j = 0; j <= k; j++) b.add(m, K.box(0.05, 0.03, W).translate(x, y0 + (j * H) / k, (z0 + z1) / 2));
}
// ROPS/FOPS бүхээг: o = { x0, x1, z0, z1, y0, y1, sill — цонхны доод өндөр, door — хаалганы тал (±1), m }
function cabF(K, MT, b, o) {
  const { x0, x1, z0, z1, y0, y1 } = o, L = x1 - x0, W = z1 - z0, H = y1 - y0, xc = (x0 + x1) / 2, zc = (z0 + z1) / 2, p = 0.08, s = o.sill ?? H * 0.3, m = o.m || MT.paint;
  b.add(m, K.rbox(L, 0.08, W, 0.02).translate(xc, y0 + 0.04, zc));
  for (const x of [x0 + p / 2, x1 - p / 2]) for (const z of [z0 + p / 2, z1 - p / 2]) b.add(m, K.rbox(p, H, p, 0.02).translate(x, y0 + H / 2, z));
  b.add(m, K.rbox(L + 0.18, 0.12, W + 0.14, 0.04).translate(xc, y1 + 0.03, zc));
  b.add(MT.white, K.rbox(L + 0.06, 0.05, W + 0.02, 0.02).translate(xc, y1 + 0.11, zc));
  for (const z of [z0 + 0.015, z1 - 0.015]) b.add(m, K.box(L - p, s, 0.03).translate(xc, y0 + s / 2, z));
  b.add(m, K.box(0.03, s, W - p).translate(x0 + 0.015, y0 + s / 2, zc));
  b.add(MT.dark, K.box(0.03, 0.22, W - p).translate(x1 - 0.015, y0 + 0.11, zc));
  const gh = H - s - 0.1;
  for (const z of [z0 + 0.01, z1 - 0.01]) b.add(MT.glass, K.box(L - p, gh, 0.012).translate(xc, y0 + s + gh / 2, z));
  b.add(MT.glass, K.box(0.012, gh, W - p).translate(x0 + 0.01, y0 + s + gh / 2, zc));
  b.add(MT.glass, K.box(0.012, H - 0.32, W - p).translate(x1 - 0.01, y0 + 0.22 + (H - 0.32) / 2, zc));
  for (const z of [z0, z1]) { b.add(MT.black, K.box(L, 0.04, 0.04).translate(xc, y0 + s, z)); b.add(MT.black, K.box(L, 0.04, 0.04).translate(xc, y1 - 0.08, z)); }
  b.add(MT.black, K.box(0.04, 0.04, W).translate(x1, y0 + 0.22, zc)); b.add(MT.black, K.box(0.04, 0.04, W).translate(x0, y0 + s, zc));
  const dz = o.door === 1 ? z1 : z0;
  b.add(MT.black, K.box(0.04, H - 0.1, 0.045).translate(x0 + L * 0.45, y0 + (H - 0.1) / 2, dz));
  b.add(MT.steel, K.box(0.12, 0.025, 0.04).translate(x0 + L * 0.38, y0 + s + 0.12, dz + (o.door === 1 ? 0.03 : -0.03)));
  b.add(MT.rail, K.rodG([x0 + L * 0.42, y0 + s * 0.6, dz + (o.door === 1 ? 0.06 : -0.06)], [x0 + L * 0.42, y1 - 0.25, dz + (o.door === 1 ? 0.06 : -0.06)], 0.018));
  b.add(MT.black, K.box(0.03, 0.02, W * 0.4).rotateX(0.6).translate(x1 + 0.02, y0 + H * 0.45, zc));
}
// Суудал: p — суултын төв, f — урд чиглэл (±1 x)
function seatF(K, MT, b, p, f = 1) {
  const [x, y, z] = p;
  b.add(MT.dark, K.cyl(0.08, 0.1, 0.34, 14).translate(x, y - 0.2, z));
  b.add(MT.seat, K.rbox(0.48, 0.1, 0.5, 0.04).translate(x, y, z));
  b.add(MT.seat, K.rbox(0.1, 0.62, 0.48, 0.04).rotateZ(f * 0.12).translate(x - f * 0.25, y + 0.34, z));
  b.add(MT.seat, K.rbox(0.08, 0.16, 0.3, 0.03).translate(x - f * 0.26, y + 0.73, z));
  for (const s of [-1, 1]) b.add(MT.seat, K.rbox(0.36, 0.06, 0.07, 0.02).translate(x, y + 0.2, z + s * 0.27));
  b.add(MT.hv, K.box(0.03, 0.5, 0.05).rotateX(0.5).translate(x - f * 0.18, y + 0.3, z + 0.1));
}
// Жолооны хүрд ба самбар: p — хүрдний төв, f — урд чиглэл
function consoleF(K, MT, b, p, f = 1) {
  const [x, y, z] = p;
  b.add(MT.plast, K.rbox(0.3, 0.42, 0.7, 0.03).translate(x + f * 0.16, y - 0.42, z));
  b.add(MT.dark, K.rodG([x + f * 0.12, y - 0.3, z], [x, y, z], 0.03));
  b.add(MT.black, K.torus(0.17, 0.016, 8, 26).rotateY(Math.PI / 2).rotateZ(f * 0.5).translate(x, y, z));
  b.add(MT.plast, K.rbox(0.06, 0.18, 0.26, 0.015).rotateZ(-f * 0.35).translate(x + f * 0.18, y + 0.02, z - 0.28));
  b.add(MT.black, K.rbox(0.28, 0.18, 0.1, 0.02).translate(x - f * 0.25, y - 0.15, z + 0.38));
  b.add(MT.black, K.cyl(0.015, 0.015, 0.14, 8).translate(x - f * 0.25, y - 0.0, z + 0.38));
}
// Шат: a — доод, c — дээд төв; d — хагас өргөний вектор
function ladderF(K, MT, b, a, c, d, mt) {
  const m = mt || MT.dark, L = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]), n = Math.max(3, Math.round(L / 0.32));
  for (const s of [-1, 1]) b.add(m, K.rodG([a[0] + s * d[0], a[1], a[2] + s * d[2]], [c[0] + s * d[0], c[1], c[2] + s * d[2]], 0.028, 0.028, 8));
  for (let i = 0; i <= n; i++) { const q = lerp3(a, c, (i + 0.2) / (n + 0.4)); b.add(MT.tread, K.rodG([q[0] - d[0], q[1], q[2] - d[2]], [q[0] + d[0], q[1], q[2] + d[2]], 0.022, 0.022, 8)); }
  for (const s of [-1, 1]) b.add(MT.rail, K.rodG([a[0] + s * d[0] * 1.15, a[1] + 0.8, a[2] + s * d[2] * 1.15], [c[0] + s * d[0] * 1.15, c[1] + 0.95, c[2] + s * d[2] * 1.15], 0.02, 0.02, 8));
}
// Хашлага: pts — шалны цэгүүд, h — өндөр
function railF(K, MT, b, pts, h = 1.0) {
  for (const p of pts) b.add(MT.rail, K.rodG(p, [p[0], p[1] + h, p[2]], 0.022, 0.022, 8));
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i], c = pts[i + 1];
    for (const f of [1, 0.5]) b.add(MT.rail, K.rodG([a[0], a[1] + h * f, a[2]], [c[0], c[1] + h * f, c[2]], f === 1 ? 0.024 : 0.018, f === 1 ? 0.024 : 0.018, 8));
  }
}
// Тавцан (гишгүүрийн хээтэй хуудас): x0..x1, z0..z1, y — дээд гадарга
function deckF(K, MT, b, x0, x1, z0, z1, y, mt) {
  b.add(mt || MT.paint, K.box(x1 - x0, 0.05, z1 - z0).translate((x0 + x1) / 2, y - 0.025, (z0 + z1) / 2));
  if (!K.hi) return;
  const n = Math.max(2, Math.round((x1 - x0) / 0.25));
  for (let i = 0; i < n; i++) b.add(MT.tread, K.box(0.03, 0.012, (z1 - z0) * 0.94).translate(x0 + ((i + 0.5) * (x1 - x0)) / n, y + 0.006, (z0 + z1) / 2));
}
// Гэрэл: p — төв, f — нүүрний чиглэл [fx, fz] (нэгж), s — масштаб
function lightF(K, MT, b, p, f, s = 1) {
  const [x, y, z] = p, ax = Math.abs(f[0]) > 0.5, w = 0.22 * s, h = 0.14 * s, d = 0.11 * s;
  b.add(MT.black, ax ? K.rbox(d, h, w, 0.015) : K.rbox(w, h, d, 0.015), K.mat(p));
  b.add(MT.lamp, (ax ? K.box(0.012, h * 0.78, w * 0.86) : K.box(w * 0.86, h * 0.78, 0.012)).translate(x + f[0] * d * 0.5, y, z + f[1] * d * 0.5));
  b.add(MT.dark, K.box(ax ? 0.05 : 0.04, h * 0.5, ax ? 0.04 : 0.05).translate(x - f[0] * d * 0.65, y - h * 0.3, z - f[1] * d * 0.65));
}
function beaconF(K, MT, b, p) {
  const [x, y, z] = p;
  b.add(MT.black, K.cyl(0.08, 0.09, 0.06, 18).translate(x, y + 0.03, z));
  b.add(MT.amber, K.lathe([[0.065, 0], [0.065, 0.1], [0.045, 0.15], [0.001, 0.16]], 18).translate(x, y + 0.06, z));
}
function camF(K, MT, b, p, f) {
  const [x, y, z] = p, ax = Math.abs(f[0]) > 0.5;
  b.add(MT.black, ax ? K.rbox(0.12, 0.08, 0.1, 0.02) : K.rbox(0.1, 0.08, 0.12, 0.02), K.mat(p));
  b.add(MT.glass, (ax ? K.cylX(0.025, 0.02, 12) : K.cylZ(0.025, 0.02, 12)).translate(x + f[0] * 0.065, y, z + f[1] * 0.065));
  b.add(MT.dark, K.box(0.05, 0.06, 0.05).translate(x - f[0] * 0.06, y + 0.05, z - f[1] * 0.06));
}
// Батарейн хайрцаг: o = { x, y — суурь, z, n — батарей, ax — эгнээний тэнхлэг "x"|"z" }
function batF(K, MT, b, o) {
  const n = o.n || 4, ax = o.ax || "z", step = 0.3, len = n * step + 0.08;
  b.add(MT.dark, (ax === "z" ? K.box(0.6, 0.04, len) : K.box(len, 0.04, 0.6)).translate(o.x, o.y + 0.02, o.z));
  for (let i = 0; i < n; i++) {
    const t = (i - (n - 1) / 2) * step, x = ax === "x" ? o.x + t : o.x, z = ax === "z" ? o.z + t : o.z;
    b.add(MT.black, K.rbox(ax === "z" ? 0.52 : 0.26, 0.26, ax === "z" ? 0.26 : 0.52, 0.015).translate(x, o.y + 0.17, z));
    b.add(MT.red, K.cyl(0.018, 0.018, 0.04, 8).translate(x + (ax === "z" ? 0.18 : 0.05), o.y + 0.32, z + (ax === "z" ? 0.05 : 0.18)));
    b.add(MT.steel, K.cyl(0.018, 0.018, 0.04, 8).translate(x - (ax === "z" ? 0.18 : 0.05), o.y + 0.32, z - (ax === "z" ? 0.05 : 0.18)));
  }
  b.add(MT.cable, K.rodG([o.x - 0.18, o.y + 0.34, o.z - len / 2 + 0.1], [o.x + 0.18, o.y + 0.34, o.z + len / 2 - 0.1], 0.014));
}
// Гол таслуурын самбар: p — төв, f — нүүр [fx, fz]
function mswF(K, MT, b, p, f) {
  const [x, y, z] = p, ax = Math.abs(f[0]) > 0.5;
  b.add(MT.grey, ax ? K.rbox(0.06, 0.34, 0.3, 0.02) : K.rbox(0.3, 0.34, 0.06, 0.02), K.mat(p));
  b.add(MT.red, (ax ? K.cylX(0.05, 0.06, 16) : K.cylZ(0.05, 0.06, 16)).translate(x + f[0] * 0.05, y + 0.06, z + f[1] * 0.05));
  b.add(MT.red, (ax ? K.box(0.03, 0.02, 0.12) : K.box(0.12, 0.02, 0.03)).translate(x + f[0] * 0.09, y + 0.06, z + f[1] * 0.09));
  b.add(MT.red, (ax ? K.cylX(0.035, 0.05, 14) : K.cylZ(0.035, 0.05, 14)).translate(x + f[0] * 0.05, y - 0.09, z + f[1] * 0.05));
  b.add(MT.rail, (ax ? K.cylX(0.05, 0.02, 14) : K.cylZ(0.05, 0.02, 14)).translate(x + f[0] * 0.035, y - 0.09, z + f[1] * 0.035));
}
// Удирдлагын блок (ECU): p, f
function ecuF(K, MT, b, p, f) {
  const [x, y, z] = p, ax = Math.abs(f[0]) > 0.5;
  b.add(MT.alu, ax ? K.rbox(0.05, 0.22, 0.3, 0.01) : K.rbox(0.3, 0.22, 0.05, 0.01), K.mat(p));
  for (let i = 0; i < 5; i++) b.add(MT.alu, (ax ? K.box(0.03, 0.2, 0.01) : K.box(0.01, 0.2, 0.03)).translate(x + f[0] * 0.035 + (ax ? 0 : -0.1 + i * 0.05), y, z + f[1] * 0.035 + (ax ? -0.1 + i * 0.05 : 0)));
  for (const s of [-1, 1]) b.add(MT.black, (ax ? K.box(0.06, 0.05, 0.08) : K.box(0.08, 0.05, 0.06)).translate(x + (ax ? 0 : s * 0.08), y - 0.13, z + (ax ? s * 0.08 : 0)));
}
// Генератор (тэнхлэг x): p, r
function altF(K, MT, b, p, r = 0.1) {
  const [x, y, z] = p;
  b.add(MT.alu, K.cylX(r, r * 1.5, 20).translate(x, y, z));
  for (let i = 0; i < 4; i++) b.add(MT.alu, K.cylX(r * 1.06, 0.012, 20).translate(x - r * 0.5 + i * r * 0.33, y, z));
  b.add(MT.steel, K.cylX(r * 0.55, r * 0.3, 16).translate(x + r * 0.95, y, z));
  b.add(MT.red, K.cyl(0.012, 0.012, 0.04, 6).translate(x - r * 0.4, y + r, z));
}
// Асаагуур (тэнхлэг x): p, r
function starterF(K, MT, b, p, r = 0.08) {
  const [x, y, z] = p;
  b.add(MT.black, K.cylX(r, r * 3, 18).translate(x, y, z));
  b.add(MT.black, K.cylX(r * 0.55, r * 1.6, 14).translate(x + r * 0.4, y + r * 1.3, z));
  b.add(MT.steel, K.cylX(r * 0.6, r * 0.6, 14).translate(x + r * 1.75, y, z));
  b.add(MT.red, K.cyl(0.014, 0.014, 0.05, 6).translate(x, y + r * 1.9, z));
}
// Утасны багц: pts
function harnF(K, MT, b, pts, r = 0.022) {
  tubeF(K, MT.cable, b, pts, r);
  if (K.hi) for (let i = 1; i < pts.length - 1; i++) b.add(MT.dark, K.box(0.04, r * 3, r * 3).translate(pts[i][0], pts[i][1], pts[i][2]));
}
// Сав (тэгш өнцөгт): o = { x, y, z, l, h, w, m, cap — дүүргэх хүзүүний байрлал (x, z) }
function boxTankF(K, MT, b, o) {
  b.add(o.m || MT.paint, K.rbox(o.l, o.h, o.w, Math.min(0.06, o.h * 0.15)).translate(o.x, o.y, o.z));
  const c = o.cap || [o.x + o.l * 0.3, o.z];
  b.add(MT.dark, K.cyl(0.07, 0.07, 0.08, 16).translate(c[0], o.y + o.h / 2 + 0.03, c[1]));
  b.add(MT.steel, K.cyl(0.08, 0.08, 0.025, 16).translate(c[0], o.y + o.h / 2 + 0.08, c[1]));
  for (const t of [-0.3, 0.3]) b.add(MT.dark, K.box(0.05, o.h + 0.02, o.w + 0.02).translate(o.x + t * o.l, o.y, o.z));
}
// Цилиндр сав (агаар шүүгч, DPF, яндан): a → c тэнхлэг, r
function canF(K, MT, b, a, c, r, mt, cap) {
  b.add(mt || MT.paint2, K.rodG(a, c, r, r, 22));
  for (const t of [0.04, 0.96]) b.add(MT.steel, K.rodG(lerp3(a, c, t - 0.015), lerp3(a, c, t + 0.015), r * 1.04, r * 1.04, 22));
  if (cap) b.add(cap, K.rodG(c, lerp3(a, c, 1.08), r * 0.92, r * 0.6, 22));
}
// Гидравлик насос (тэнхлэг x): p, r, n — секц
function hpumpF(K, MT, b, p, r = 0.1, n = 2) {
  const [x, y, z] = p;
  for (let i = 0; i < n; i++) b.add(MT.cast, K.cylX(r, r * 1.4, 18).translate(x - i * r * 1.55, y, z));
  b.add(MT.dark, K.rbox(0.04, r * 2.4, r * 2.4, 0.01).translate(x + r * 0.75, y, z));
  for (let i = 0; i < n; i++) { b.add(MT.steel, K.cyl(r * 0.28, r * 0.28, r * 0.5, 10).translate(x - i * r * 1.55, y + r * 1.1, z)); b.add(MT.hose, K.cyl(r * 0.22, r * 0.22, r * 0.4,
      10).translate(x - i * r * 1.55, y + r * 1.5, z)); }
}
// Хуваарилагч (клапаны блок): o = { x, y, z, n, ax }
function valveF(K, MT, b, o) {
  const n = o.n || 4, ax = o.ax || "z", st = 0.09, len = n * st;
  for (let i = 0; i < n; i++) {
    const t = (i - (n - 1) / 2) * st, x = ax === "x" ? o.x + t : o.x, z = ax === "z" ? o.z + t : o.z;
    b.add(MT.cast, K.rbox(ax === "x" ? st * 0.94 : 0.26, 0.2, ax === "z" ? st * 0.94 : 0.26, 0.01).translate(x, o.y, z));
    b.add(MT.black, K.cyl(0.03, 0.03, 0.09, 10).translate(x, o.y + 0.14, z));
    b.add(MT.hose, (ax === "z" ? K.cylX(0.022, 0.08, 8) : K.cylZ(0.022, 0.08, 8)).translate(x + (ax === "z" ? 0.16 : 0), o.y, z + (ax === "x" ? 0.16 : 0)));
  }
  b.add(MT.cast, (ax === "z" ? K.rbox(0.28, 0.22, 0.06, 0.01) : K.rbox(0.06, 0.22, 0.28, 0.01)).translate(o.x + (ax === "x" ? len / 2 + 0.03 : 0), o.y, o.z + (ax === "z" ? len / 2 + 0.03 : 0)));
}
// Аккумулятор (босоо сав): p — суурь, r, h
function accF(K, MT, b, p, r = 0.1, h = 0.5) {
  const [x, y, z] = p;
  b.add(MT.paint2, K.lathe([[0.001, 0], [r * 0.6, 0], [r, r * 0.5], [r, h - r * 0.5], [r * 0.5, h], [r * 0.3, h + 0.04], [0.001, h + 0.04]], 20).translate(x, y, z));
  b.add(MT.steel, K.cyl(r * 0.25, r * 0.25, 0.06, 10).translate(x, y + h + 0.07, z));
}
// Галын хор: p — суурь
function extF(K, MT, b, p, h = 0.5) {
  const [x, y, z] = p;
  b.add(MT.red, K.lathe([[0.001, 0], [0.085, 0], [0.09, 0.02], [0.09, h - 0.06], [0.06, h], [0.03, h + 0.02], [0.001, h + 0.02]], 18).translate(x, y, z));
  b.add(MT.black, K.box(0.12, 0.04, 0.03).translate(x + 0.03, y + h + 0.05, z));
  b.add(MT.black, K.tube([[x + 0.03, y + h, z], [x + 0.11, y + h * 0.7, z], [x + 0.1, y + h * 0.3, z]], 0.012, 8, 6));
  b.add(MT.dark, K.box(0.03, 0.04, 0.22).translate(x - 0.09, y + h * 0.6, z));
}
// Агааржуулагч (дээвэр дээр): p — суурь төв
function acF(K, MT, b, p, l = 0.7, w = 0.6) {
  const [x, y, z] = p;
  b.add(MT.white, K.rbox(l, 0.2, w, 0.05).translate(x, y + 0.1, z));
  for (let i = 0; i < 6; i++) b.add(MT.dark, K.box(l * 0.12, 0.012, w * 0.8).translate(x - l * 0.33 + i * l * 0.13, y + 0.205, z));
}
// Толь: a — бэхэлгээ, c — толины төв
function mirrorF(K, MT, b, a, c) {
  b.add(MT.black, K.rodG(a, c, 0.018, 0.018, 8));
  b.add(MT.black, K.rbox(0.06, 0.32, 0.22, 0.02).translate(c[0], c[1], c[2]));
  b.add(MT.chrome, K.box(0.012, 0.28, 0.18).translate(c[0] - 0.035, c[1], c[2]));
}
// Антен / LiDAR төрлийн мэдрэгч
function antF(K, MT, b, p, h = 0.6) { b.add(MT.dark, K.cyl(0.04, 0.05, 0.06, 12).translate(p[0], p[1] + 0.03, p[2])); b.add(MT.black, K.cyl(0.008, 0.012, h, 6).translate(p[0], p[1] + h / 2 + 0.06, p[2])); }
function scanF(K, MT, b, p, f) {
  const [x, y, z] = p;
  b.add(MT.dark, K.rbox(0.16, 0.12, 0.16, 0.02).translate(x - f[0] * 0.05, y - 0.06, z - f[1] * 0.05));
  b.add(MT.black, K.cyl(0.07, 0.07, 0.14, 20).translate(x, y + 0.07, z));
  b.add(MT.glass, K.cyl(0.072, 0.072, 0.05, 20).translate(x, y + 0.08, z));
}

/* ======================= ажилбарын дүрслэл (хаалт, тулгуур, LOTO, тавиур, манометр, кран) ======================= */
function propKit(K, MT, T) {
  const mk = (g, fill) => { const b = new K.Bag(); fill(b); const o = new T.Group(); b.bake(o); o.traverse((m) => { m.userData.noPick = true; m.userData.noBounds = true; }); o.visible = false; g.add(o); return o; };
  const vis = (o, t) => { o.visible = t > 0.01; };
  return {
    // дугуйн хаалт: [x, z — дугуйн төв, R, W]
    chocks(g, list) {
      const os = list.map(([x, z, R, W]) => { const o = mk(g, (b) => { for (const d of [-1, 1]) { const x0 = x + d * R * 0.45, Lw = R * 0.5, H = R * 0.32;
        b.add(MT.chock, K.ext(K.shape([[0, 0], [d * Lw, 0], [d * Lw, H]]), W * 0.8, 0.01).translate(x0, 0, z)); b.add(MT.black, K.box(0.03, H * 0.4, W * 0.82).translate(x0 + d * Lw, H * 0.3, z)); } });
        o.userData.s = z >= 0 ? 1 : -1; return o; });
      return { run(t) { for (const o of os) { vis(o, t); o.position.z = o.userData.s * (1 - t) * 1.4; } } };
    },
    // тулгуур (тавиур): [x, y — дээд, z]
    stands(g, list) {
      const o = mk(g, (b) => { for (const [x, y, z] of list) {
        b.add(MT.prop, K.cyl(0.07, 0.07, y - 0.1, 14).translate(x, (y - 0.1) / 2, z)); b.add(MT.dark, K.cyl(0.05, 0.05, 0.12, 12).translate(x, y - 0.06, z)); b.add(MT.dark, K.box(0.26, 0.04,
            0.14).translate(x, y - 0.02, z));
        for (let i = 0; i < 3; i++) { const a = (i * TAU) / 3 + 0.5; b.add(MT.prop, K.rodG([x, Math.min(0.6, y * 0.4), z], [x + 0.34 * Math.cos(a), 0.02, z + 0.34 * Math.sin(a)], 0.028)); } } });
      return { run(t) { vis(o, t); o.position.y = -(1 - t) * 0.6; } };
    },
    // LOTO: цоож ба пайз; p — түгжих цэг, s — масштаб
    tag(g, p, s = 1.6) {
      const piv = new T.Group(); piv.position.set(p[0], p[1], p[2]); piv.scale.setScalar(s); piv.visible = false; g.add(piv);
      const o = mk(piv, (b) => { b.add(MT.red, K.rbox(0.05, 0.045, 0.03, 0.006).translate(0, -0.05, 0)); b.add(MT.steel, K.torus(0.018, 0.005, 6, 12, Math.PI).translate(0, -0.026, 0));
        b.add(MT.red, K.box(0.08, 0.12, 0.006).translate(0, -0.15, 0)); b.add(MT.white, K.box(0.066, 0.04, 0.008).translate(0, -0.13, 0)); });
      o.visible = true;
      return { run(t) { vis(piv, t); piv.rotation.z = (1 - t) * 0.9; } };
    },
    // юүлэх тавиур сав: p — төв (y үл хамаарна), w × d, s — гулсаж орох тал (±1 z)
    tray(g, p, w, d, s = 1) {
      const o = mk(g, (b) => { b.add(MT.chock, K.rbox(w, 0.14, d, 0.02).translate(p[0], 0.07, p[2])); b.add(MT.black, K.box(w * 0.92, 0.01, d * 0.92).translate(p[0], 0.142, p[2]));
        b.add(MT.hose, K.tube([[p[0] + w * 0.3, 0.14, p[2]], [p[0] + w * 0.35, (p[1] + 0.14) / 2, p[2]], [p[0] + w * 0.2, p[1], p[2]]], 0.025, 12, 6)); });
      return { run(t) { vis(o, t); o.position.z = s * (1 - t) * (d + 1.2); } };
    },
    // манометр (даралт буурахад зүү эргэнэ): p — төв, face — нүүрний чиглэл: 1 (+x), −1 (−x), 2 (+z), −2 (−z)
    gauge(g, p, face = 1, s = 1.5) {
      const root = new T.Group(); root.position.set(p[0], p[1], p[2]); root.scale.setScalar(s); root.rotation.y = { 1: 0, "-1": Math.PI, 2: -Math.PI / 2, "-2": Math.PI / 2 }[face] || 0; root.visible = false; g.add(root);
      const body = mk(root, (b) => { b.add(MT.steel, K.cylX(0.09, 0.04, 24)); b.add(MT.white, K.cylX(0.08, 0.005, 24).translate(0.022, 0, 0)); b.add(MT.steel, K.cyl(0.015, 0.015, 0.14, 8).translate(0, -0.12, 0));
        b.add(MT.hose, K.tube([[0, -0.19, 0], [-0.1, -0.3, 0], [-0.25, -0.32, 0]], 0.012, 8, 6)); }); body.visible = true;
      const nd = mk(root, (b) => { b.add(MT.red, K.box(0.004, 0.066, 0.008).translate(0, 0.03, 0)); }); nd.position.x = 0.028; nd.visible = true;
      return { run(t) { vis(root, t); nd.rotation.x = 1.2 - 2.4 * t; } };
    },
    // түгжих баар (нугасны түгжээ): a → c
    bar(g, a, c, r = 0.05) {
      const o = mk(g, (b) => { b.add(MT.chock, K.rodG(a, c, r, r, 12)); for (let i = 0; i < 7; i += 2) b.add(MT.red, K.rodG(lerp3(a, c, i / 7), lerp3(a, c, (i + 1) / 7), r * 1.05, r * 1.05, 12));
        for (const q of [a, c]) b.add(MT.steel, K.cyl(r * 0.5, r * 0.5, r * 4, 10).translate(q[0], q[1], q[2])); });
      return { run(t) { vis(o, t); o.position.y = (1 - t) * 0.7; } };
    },
    // кран ба дүүжлүүр: p — дэгээ, ends — дүүжлүүрийн доод цэгүүд
    hook(g, p, ends) {
      const o = mk(g, (b) => { b.add(MT.chock, K.rbox(0.36, 0.32, 0.2, 0.03).translate(p[0], p[1] + 0.42, p[2])); b.add(MT.steel, K.cyl(0.02, 0.02, 3, 8).translate(p[0], p[1] + 2.08, p[2]));
        b.add(MT.chock, K.torus(0.11, 0.03, 8, 18, Math.PI * 1.5).rotateZ(Math.PI * 0.75).translate(p[0], p[1] + 0.14, p[2]));
        for (const e of ends) b.add(MT.steel, K.rodG([p[0], p[1] + 0.05, p[2]], e, 0.013, 0.013, 6)); });
      return { run(t) { vis(o, t); o.position.y = (1 - t) * 2.4; } };
    },
    // аюулгүйн тулгуур (кузов, хутга): pairs [a, c]; s — гулсаж орох тал
    props(g, pairs, s = 1) {
      const o = mk(g, (b) => { for (const [a, c] of pairs) { b.add(MT.prop, K.rodG(a, c, 0.06, 0.06, 12)); for (const q of [a, c]) b.add(MT.dark, K.box(0.2, 0.05, 0.2).translate(q[0], q[1], q[2])); } });
      return { run(t) { vis(o, t); o.position.z = s * (1 - t) * 1.5; } };
    },
  };
}

/* ======================= урсгалын анимаци (кадр бүр зөвхөн байрлал солино) ======================= */
const FLC = { fuel: "#22c55e", mech: "#f97316", ele: "#facc15", hyd: "#fb923c", water: "#38bdf8", cool: "#60a5fa", air: "#e2e8f0" };
function flowKit(V, defs, r) {
  const T = V.THREE, g = new T.Group(), geo = new T.SphereGeometry(r, 10, 8), mm = {};
  g.name = "flow"; g.visible = false;
  const lines = defs.map((d) => {
    const cur = new T.CatmullRomCurve3(d.pts.map((p) => new T.Vector3(p[0], p[1], p[2])), false, "centripetal"), pts = cur.getSpacedPoints(120), len = Math.max(0.1, cur.getLength());
    const m = mm[d.c] || (mm[d.c] = V.M.emissive(FLC[d.c] || "#ffffff", 2.4)), n = d.n || Math.max(3, Math.round(len / (d.gap || 0.4))), dots = [];
    for (let i = 0; i < n; i++) { const s = new T.Mesh(geo, m); s.userData.noPick = true; s.userData.noShadow = true; s.scale.setScalar(d.s || 1); g.add(s); dots.push(s); }
    return { pts, len, n, dots, sp: d.sp || 1.4 };
  });
  V.root.add(g);
  let ph = 0;
  const place = () => {
    for (const L of lines) {
      const u0 = ((ph * L.sp) / L.len) % 1, N = L.pts.length - 1;
      for (let i = 0; i < L.n; i++) { const f = ((u0 + i / L.n) % 1) * N, j = Math.min(N - 1, Math.floor(f)), t = f - j, a = L.pts[j], c = L.pts[j + 1]; L.dots[i].position.set(a.x + (c.x - a.x) * t,
          a.y + (c.y - a.y) * t, a.z + (c.z - a.z) * t); }
    }
  };
  place();
  return { g, tick(dt) { ph += dt; place(); }, dispose() { g.removeFromParent(); geo.dispose(); } };
}
// шүршилтийн нум: p0 — хошуу, v — анхны хурд [vx, vy, vz] (м/с), газар хүртэл
function arcPts(p0, v, n = 9) {
  const g = 9.81, tf = (v[1] + Math.sqrt(v[1] * v[1] + 2 * g * p0[1])) / g, o = [];
  for (let i = 0; i <= n; i++) { const t = (tf * i) / n; o.push([p0[0] + v[0] * t, Math.max(0.02, p0[1] + v[1] * t - 0.5 * g * t * t), p0[2] + v[2] * t]); }
  return o;
}

/* ======================= эд анги, хэмжилт (нийтлэг сан) ======================= */
const num = (k, n, u, nom, ok, fix, tool, o = {}) => Object.assign({ k, n, u, nom, ok, tool, model: true }, fix ? { fix } : {}, o);
const go = (k, n, tool, o = {}) => Object.assign({ k, n, kind: "go", tool, model: true }, o);
const ndt = (k, n, tool, o = {}) => Object.assign({ k, n, kind: "ndt", tool, model: true }, o);
const pt = (k, n, ru, info, o = {}) => Object.assign({ k, n, ru, info }, o);
const opr = (k, n, nb, info, o = {}) => Object.assign({ k, op: true, n, nb, info }, o);
const AS = Object.assign;
const LIB = {
  /* B — хөдөлгүүр, хөргөлт */
  hood: (o) => pt("hood", "Хөдөлгүүрийн капот", "капот и боковины двигателя",
      "Хөдөлгүүрийн тасалгааг бүрхэх ган хавтан, агааржуулах сараалж, үйлчилгээний хаалгатай; тоос, бороо, гэмтлээс хамгаална. Түгжээ, нугас, резинийг шалгана.",
    AS({ tool: "Өргөгч, түлхүүрийн иж бүрдэл", checks: [go("lat", "Түгжээ, нугас, битүүмжлэх резин", "Нүдэн үзлэг", { fix: true, fixN: "Резин, түгжээ солих" })] }, o)),
  eng: (o) => pt("eng", "Дизель хөдөлгүүр", "дизельный двигатель",
      "Турбо-цэнэглэгчтэй, шингэн хөргөлттэй, шууд шүршилттэй дизель — машины чадлын эх үүсвэр. Засварт шахалт, тосны шинжилгээ хийнэ; краноор траверсаар өргөнө.",
    AS({ tool: { s: "Кран, траверс дүүжлүүр", b: "Кран, чиглүүлэх шон" }, fit: "Тулгуурын боолтыг нормын моментоор (сургалтын утга) загалмай дарааллаар чангална",
      checks: [num("comp", "Цилиндрийн шахалт (хамгийн бага)", "МПа", 3.0, [2.6, null], [2.2, null], "Компрессометр", { d: 1, fixN: "Хавхлага тохируулах, цагираг солих" }),
        go("oil", "Тосны шинжилгээ (металл, түлш, гликоль)", "Лабораторийн шинжилгээ", { fix: true, fixN: "Тос, шүүлтүүр солих" })] }, o)),
  mount: (o) => pt("mount", "Хөдөлгүүрийн тулгуур дэр", "опоры двигателя (резинометаллические)",
      "Хөдөлгүүрийг рамд суулгах резин-металл дэр: чичиргээ, цохилтыг шингээнэ. Хөдөлгүүр суухаас өмнө тавигдана; резин хагарах, суух нь түгээмэл гэмтэл.",
    AS({ checks: [num("sag", "Резин дэрний суулт", "мм", 2, [0, 4], null, "Шугам, щуп", { d: 1, repN: "Дэр солих" })] }, o)),
  tc: (o) => pt("tc", "Турбо-цэнэглэгч", "турбокомпрессор", "Яндангийн хийн энергиэр турбин эргэж, компрессор нь агаарыг шахаж цилиндрт өгнө. Роторын люфт, далбааны гэмтэл, тос гоожилтыг шалгана.",
    AS({ tool: "Түлхүүрийн иж бүрдэл", fit: "Шинэ жийрэг; тосны шугамыг урьдчилан тосоор дүүргэнэ", checks: [num("play", "Роторын радиал люфт", "мм", 0.3, [0, 0.5], null, "Индикатор", { d: 2,
        repN: "Турбо солих" })] }, o)),
  cac: (o) => pt("cac", "Цэнэглэх агаарын хөргөгч", "охладитель наддувочного воздуха", "Турбогоос гарсан халуун шахсан агаарыг хөргөж нягтыг нэмнэ — чадал өсөж, утаа багасна. Даралтын туршилтаар гоожилтыг шалгана.",
    AS({ sys: "cool", checks: [go("leak", "Даралтын туршилт (гоожилт)", "Даралтын туршилтын хэрэгсэл", { fix: true, fixN: "Гагнах, хомут солих" })] }, o)),
  af: (o) => pt("af", "Агаар шүүгч", "воздушный фильтр", "Циклон урьдчилсан цэвэрлэгч ба цаасан элементтэй: хөдөлгүүрт орох агаараас тоосыг ялгана. Эсэргүүцэл нормоос хэтэрвэл элементийг солино.",
    AS({ checks: [num("dp", "Шүүлтүүрийн эсэргүүцэл", "кПа", 3, [0, 6.2], null, "Вакуумметр", { d: 1, repN: "Элемент солих" })] }, o)),
  intake: (o) => pt("intake", "Агаар оруулах хоолой", "впускной воздуховод", "Шүүгчээс турбо руу агаар дамжуулах хоолой, хомут, резин холбоос: жижиг цоорхой ч шүүгдээгүй тоосыг хөдөлгүүрт оруулж элэгдлийг хурдасгана.",
    AS({ checks: [go("leak", "Хоолой, хомут, резин холбоос", "Нүдэн үзлэг", { fix: true, fixN: "Хомут чангалах, холбоос солих" })] }, o)),
  exh: (o) => pt("exh", "Яндан ба дуу намсгагч", "выпускная система и глушитель", "Турбогоос гарсан хийг дуу намсгагчаар дамжуулан гаргана; халуун тул дулаан тусгаарлагчтай. Гоожилт, бэхэлгээ, тусгаарлагчийг шалгана.",
    AS({ checks: [go("leak", "Холболт, жийрэг, тусгаарлагч", "Нүдэн үзлэг", { fix: true, fixN: "Жийрэг солих" })] }, o)),
  dpf: (o) => pt("dpf", "Яндангийн цэвэршүүлэгч (DPF)", "сажевый фильтр (DPF)", "Яндангийн хийн тортог, бөөмийг шүүж, далд уурхайн агаарын чанарыг хамгаална; хуримтлагдсан тортгийг шатааж сэргээнэ (регенерац).",
    AS({ checks: [num("dp", "Шүүлтүүрийн даралтын уналт", "кПа", 8, [0, 15], [0, 25], "Дифференциал манометр", { d: 0, fixN: "Сэргээх (регенерац)", repN: "Шүүлтүүр солих" })] }, o)),
  rad: (o) => pt("rad", "Хөргөлтийн радиатор", "радиатор системы охлаждения", "Хөдөлгүүрийн хөргөх шингэнийг агаараар хөргөнө; хавтангийн бохирдол хөргөлтийг эрс бууруулна. Даралтын туршилт, хөлдөх цэгийг шалгана.",
    AS({ sys: "cool", tool: "Кран, дүүжлүүр", checks: [go("leak", "Даралтын туршилт, хавтангийн бохирдол", "Даралтын туршилтын насос", { fix: true, fixN: "Угааж, гагнах" }),
      num("fr", "Хөргөх шингэний хөлдөх цэг", "°C", -40, [null, -35], [null, -25], "Рефрактометр", { d: 0, fixN: "Антифриз нэмэх" })] }, o)),
  fan: (o) => pt("fan", "Хөргөлтийн сэнс", "вентилятор системы охлаждения", "Радиатороор агаар татах олон далбаат сэнс; хөдөлгүүр эсвэл гидромотороор хөтлөгдөнө. Далбааны ан цав, холхивчийн люфтийг шалгана.",
    AS({ sys: "cool", checks: [go("blade", "Далбаа, холхивч, бэхэлгээ", "Нүдэн үзлэг", { fix: true, fixN: "Холхивч солих" })] }, o)),
  shroud: (o) => pt("shroud", "Сэнсний бүрхүүл ба хамгаалалт", "кожух и ограждение вентилятора",
      "Сэнсийг тойрсон бүрхүүл агаарыг радиатор руу чиглүүлж, тор нь эргэлдэх далбаанд гар хүрэхээс хамгаална. Хагарал, бэхэлгээг шалгана.",
    AS({ checks: [go("fix", "Бүрхүүл, тор, бэхэлгээ", "Нүдэн үзлэг", { fix: true, fixN: "Засварлах" })] }, o)),
  grille: (o) => pt("grille", "Радиаторын хамгаалалтын тор", "решётка радиатора", "Радиаторыг чулуу, мөргөлтөөс хамгаалах ган тор; агаар саадгүй орохын тулд тоос, шаврыг цэвэрлэнэ.",
    AS({ checks: [go("fix", "Тор, нугас, бэхэлгээ", "Нүдэн үзлэг", { fix: true, fixN: "Тэгшлэх" })] }, o)),
  fuel: (o) => pt("fuel", "Түлшний сав", "топливный бак", "Дизель түлшний сав: дүүргэх хүзүү, амьсгалуур, түвшин хэмжигч, ус юүлэх хавхлагатай. Гоожилт, бэхэлгээ, ёроолын тунадасыг шалгана.",
    AS({ sys: "fuel", tool: "Өргөгч, тавиур", checks: [go("leak", "Гоожилт, бэхэлгээ, тунадас", "Нүдэн үзлэг", { fix: true, fixN: "Цэвэрлэж, битүүмжлэх" })] }, o)),
  ff: (o) => pt("ff", "Түлшний шүүгч, ус ялгагч", "топливный фильтр и водоотделитель", "Түлшийг ус, бөөмөөс цэвэрлэж, өндөр даралтын насос ба шүршигчийг хамгаална. Даралтын уналт нормоос хэтэрвэл шүүгчийг солино.",
    AS({ sys: "fuel", checks: [num("dp", "Шүүгчийн даралтын уналт", "кПа", 25, [0, 60], null, "Манометр", { d: 0, repN: "Шүүгч солих" })] }, o)),
  eloto: (o) => opr("loto", "Хөдөлгүүрийг унтрааж, гол таслуурыг таслах (LOTO)", "Түгжээг авч, хөдөлгүүрийг асааж шалгах",
      "Ажил эхлэхийн өмнө хөдөлгүүрийг унтрааж, хөргөнө; гол таслуурыг таслан өөрийн цоож, пайзаар түгжинэ. Угсарсны дараа гоожилт, дуу чимээг шалгана.",
    AS({ tool: { s: "Цоож, пайз", b: "Хяналтын багаж" }, fixN: "Гоожилтыг засах", checks: [go("run", "Ажиллуулж шалгах: гоожилт, дуу, температур", "Хяналтын багаж", { fix: true, on: "build" })] }, o)),
  drain: (o) => opr("drain", "Хөргөх шингэн, тос юүлэх", "Хөргөх шингэн, тос дүүргэх, түвшинг шалгах",
      "Радиатор, хөдөлгүүрийг салгахаас өмнө хөргөх шингэн ба тосыг тавиур саванд юүлж, хаягдлыг тусад нь хадгална. Дүүргэсний дараа түвшинг шалгана.",
    AS({ tool: "Юүлэх тавиур сав, хоолой" }, o)),
  hook: (o) => opr("hook", "Кран, дүүжлүүр холбох", "Дүүжлүүрийг салгах", "Хүнд угсралтыг краноор өргөхөд өргөх чихэнд дүүжлүүр холбож, жигд өргөнө. Өргөсөн ачааны доор зогсохгүй, чиглүүлэх олс хэрэглэнэ.",
    AS({ tool: "Кран, дүүжлүүр, чиглүүлэх олс" }, o)),
  /* E — цахилгаан систем */
  loto: (o) => opr("loto", "Гол таслуурыг таслах, түгжиж пайз зүүх (LOTO)", "Түгжээг авч, тэжээл өгөх",
      "Цахилгааны эд ангид хүрэхээс өмнө хөдөлгүүрийг унтрааж, гол таслуурыг тасална; өөрийн цоож, пайзаар түгжинэ. Угсарсны дараа хүчдэлийг хэмжинэ.",
    AS({ tool: { s: "Цоож, пайз, мультиметр", b: "Мультиметр" }, fixN: "Холболтыг цэвэрлэж чангалах",
      checks: [num("u0", "Тэжээл өгсний дараах хүчдэл", "В", 25.4, [24.6, null], [23.5, null], "Мультиметр", { on: "build", d: 1 })] }, o)),
  bat: (o) => pt("bat", "Аккумуляторын батарей", "аккумуляторные батареи", "Цуваа холбосон 12 В-ын батарейнууд (24 В систем): асаагуур ба удирдлагын системийг тэжээнэ. Хүчдэл, клеммийн исэлдэлт, бэхэлгээг шалгана.",
    AS({ sys: "ele", tool: "Түлхүүр, батарей зөөх бариул", checks: [num("u", "Хүчдэл (нэг батарей, тайван үед)", "В", 12.7, [12.4, null], [11.8, null], "Мультиметр", { d: 2, fixN: "Цэнэглэх",
        repN: "Батарей солих" })] }, o)),
  msw: (o) => pt("msw", "Гол таслуур", "выключатель массы", "Батарейг бүх хэлхээнээс салгах түгжигддэг таслуур; LOTO-д цоож зүүгдэнэ. Контактын эсэргүүцэл ихсэвэл халж, хүчдэл унана.",
    AS({ sys: "ele", crit: true, checks: [num("r", "Контактын эсэргүүцэл", "мОм", 0.5, [0, 2], [0, 5], "Микроомметр", { d: 1, fixN: "Контакт цэвэрлэх" })] }, o)),
  harn: (o) => pt("harn", "Гол утасны багц", "основной жгут проводов", "Батарей, генератор, удирдлагын блок, мэдрэгч, гэрлийг холбох утасны багц: гофр хоолой, хавчаараар бэхлэгдэнэ. Тусгаарлагчийн эсэргүүцлийг хэмжинэ.",
    AS({ sys: "ele", checks: [num("ins", "Тусгаарлагчийн эсэргүүцэл (500 В)", "МОм", 50, [2, null], [0.5, null], "Мегаомметр", { d: 1, fixN: "Гэмтсэн хэсгийг засах" })] }, o)),
  ecu: (o) => pt("ecu", "Удирдлагын блок (ECU)", "электронный блок управления",
      "Хөдөлгүүр, дамжуулга, мэдрэгчийн дохиог боловсруулж түлш шүршилт, хурдны шилжилт, хамгаалалтыг удирдана. Оношилгоогоор алдааны кодыг уншина.",
    AS({ sys: "ele", checks: [go("diag", "Оношилгоо: идэвхтэй алдааны код", "Оношилгооны төхөөрөмж", { fix: true, fixN: "Холбогч цэвэрлэх, програм шинэчлэх" })] }, o)),
  alt: (o) => pt("alt", "Генератор (альтернатор)", "генератор переменного тока", "Хөдөлгүүрээс ремнээр хөтлөгдөж батарейг цэнэглэн, ажлын үеийн бүх хэрэглэгчийг тэжээнэ; хүчдэл зохицуулагчтай.",
    AS({ sys: "ele", checks: [num("uc", "Цэнэглэх хүчдэл (ажиллаж байхад)", "В", 28.2, [27.5, 28.8], [26.5, 29.5], "Мультиметр", { on: "build", d: 1, fixN: "Зохицуулагч солих" })] }, o)),
  st: (o) => pt("st", "Асаагуур (стартер)", "стартер", "Батарейн гүйдлээр нисдэг дугуйн титмийг эргүүлж хөдөлгүүрийг асаана; соленоид нь шүдэт дугуйг холбоно. Шүд, бэхэлгээ, кабелийг шалгана.",
    AS({ sys: "ele", checks: [go("pin", "Шүдэт дугуй, бэхэлгээ, кабель", "Нүдэн үзлэг", { fix: true, fixN: "Бендикс солих" })] }, o)),
  lt: (k, n, o) => pt(k, n || "Ажлын гэрэл (LED)", "светодиодная рабочая фара", "Шөнийн ажилд зам, ажлын бүсийг гэрэлтүүлэх LED гэрэл: битүүмжилсэн их бие, чичиргээнд тэсвэртэй хавчаартай.",
    AS({ sys: "ele", cls: "lt", checks: [go("lamp", "Гэрэлтэлт, шил, бэхэлгээ", "Нүдэн үзлэг", { fix: true, fixN: "Шил, холбогч солих" })] }, o)),
  bcn: (o) => pt("bcn", "Анхааруулах гэрэл (проблеск)", "проблесковый маячок", "Машин ажиллаж буйг харуулах шар анивчих гэрэл; уурхайн замын аюулгүй ажиллагааны заавал шаардлага.",
    AS({ sys: "ele", checks: [go("lamp", "Анивчилт, бүрхүүл", "Нүдэн үзлэг", { fix: true, fixN: "Бүрхүүл солих" })] }, o)),
  cam: (k, o) => pt(k, "Хяналтын камер", "камера обзора", "Харагдахгүй бүс (ар, хажуу)-ийг бүхээгийн дэлгэцэнд харуулна; линз цэвэр, бэхэлгээ чанга, кабель гэмтэлгүй байх ёстой.",
    AS({ sys: "ele", cls: "cam", checks: [go("img", "Дүрс, линз, бэхэлгээ", "Дэлгэц, нүдэн үзлэг", { fix: true, fixN: "Цэвэрлэх, холбогч солих" })] }, o)),
  horn: (o) => pt("horn", "Ухрах дохио, дуут дохио", "сигнал заднего хода", "Ухрах үед автоматаар дуугарч, машины ойр байгаа хүнийг сэрэмжлүүлнэ; уурхайн аюулгүй ажиллагааны заавал шаардлага.",
    AS({ sys: "ele", checks: [num("db", "Дууны түвшин (1 м зайд)", "дБ", 107, [97, null], null, "Дуу хэмжигч", { on: "build", d: 0, repN: "Дохио солих" })] }, o)),
  fuse: (o) => pt("fuse", "Гал хамгаалагч, релений самбар", "блок предохранителей и реле", "Хэлхээ бүрийг богино холболтоос хамгаалах гал хамгаалагч, реле; чийг, тоосноос битүүмжилсэн хайрцагт.",
    AS({ sys: "ele", checks: [go("ok", "Гал хамгаалагч, реле, исэлдэлт", "Мультиметр, нүдэн үзлэг", { fix: true, fixN: "Солих, цэвэрлэх" })] }, o)),
  ant: (o) => pt("ant", "Холбооны антен", "антенна радиосвязи", "Диспетчерийн радио, байрлал тогтоох ба өгөгдөл дамжуулах антен; кабелийн холбогч, газардуулгыг шалгана.",
    AS({ sys: "ele", checks: [num("swr", "Долгионы зогсонги харьцаа (КСВ)", "", 1.3, [1, 1.8], [1, 3], "КСВ хэмжигч", { d: 1, min: 1, fixN: "Холбогч солих" })] }, o)),
  /* F — бүхээг ба гадна тоноглол */
  cab: (o) => pt("cab", "ROPS/FOPS хамгаалалттай бүхээг", "кабина с защитой ROPS/FOPS",
      "Онхолдох (ROPS) ба унах зүйлээс (FOPS) хамгаалах хүрээтэй, дуу тусгаарласан бүхээг; резин дэр дээр суурилна. Хүрээг гагнах, өрөмдөхийг хориглоно.",
    AS({ crit: true, tool: { s: "Кран, дүүжлүүр", b: "Кран, момент түлхүүр" }, fit: "Тулгуурын боолтыг нормын моментоор чангална",
      checks: [ndt("crack", "Хүрээний гагнаас, тулгуур (НК)", "Соронзон нунтгийн НК"), num("tq", "Бэхэлгээний боолтын момент", "Н·м", 640, [600, 700], [450, 800], "Момент түлхүүр", { on: "build",
          d: 0, fixN: "Дахин чангалах" })] }, o)),
  seat: (o) => pt("seat", "Жолоочийн суудал, хамгаалах бүс", "сиденье оператора и ремень безопасности",
      "Агаарын түдгэлзүүртэй суудал ба бүс: онхолдох үед жолоочийг ROPS хүрээн дотор барина. Бүсний түгжээ, тууз, суудлын бэхэлгээг шалгана.",
    AS({ crit: true, checks: [go("belt", "Бүсний түгжээ, тууз, бэхэлгээ", "Нүдэн үзлэг", { repN: "Бүс солих" })] }, o)),
  door: (o) => pt("door", "Бүхээгийн хаалга", "дверь кабины", "Нугас, түгжээ, хий пүршин тулгууртай хаалга; битүүмжлэл муу бол бүхээгт тоос орж, илүү даралт буурна.",
    AS({ checks: [go("seal", "Нугас, түгжээ, битүүмжлэх резин", "Нүдэн үзлэг", { fix: true, fixN: "Резин солих" })] }, o)),
  cons: (o) => pt("cons", "Жолооны хүрд, удирдлагын самбар", "рулевое колесо и пульт управления",
      "Жолооны хүрд, джойстик, дэлгэц ба унтраалгууд: жолоо, тоормос, ажлын тоноглолыг удирдана. Люфт, дэлгэцийн заалтыг шалгана.",
    AS({ crit: true, checks: [num("play", "Жолооны хүрдний чөлөөт эргэлт", "°", 8, [0, 15], [0, 25], "Өнцөг хэмжигч", { d: 0, fixN: "Жолооны механизм тохируулах" })] }, o)),
  ac: (o) => pt("ac", "Агааржуулагч ба бүхээгийн шүүгч", "кондиционер и фильтр кабины", "Бүхээгийн агаарыг хөргөж, тоосыг шүүн бага зэргийн илүү даралт үүсгэнэ — уурхайн тоос жолоочид хүрэхгүй.",
    AS({ checks: [num("t", "Агаар гаргах хошууны температур", "°C", 8, [4, 12], [2, 18], "Термометр", { on: "build", d: 0, fixN: "Хөргөгч бодис нэмэх" })] }, o)),
  wip: (o) => pt("wip", "Шил арчигч, угаагч", "стеклоочиститель и омыватель", "Урд шилний арчигч ба угаагч: тоос, шавартай замд харагдацыг хангана. Резин, мотор, хошууг шалгана.",
    AS({ checks: [go("wipe", "Резин, мотор, угаагчийн хошуу", "Нүдэн үзлэг", { fix: true, fixN: "Резин солих" })] }, o)),
  mir: (o) => pt("mir", "Толь", "зеркала заднего вида", "Машины хажуу, урд доод хэсгийн харагдахгүй бүсийг харуулах толь; бэхэлгээ сул бол чичиргээнээс дүрс бүдгэрнэ.",
    AS({ checks: [go("fix", "Толь, бэхэлгээ, тохируулга", "Нүдэн үзлэг", { fix: true, fixN: "Тохируулах" })] }, o)),
  lad: (o) => pt("lad", "Шат, гишгүүр", "лестница и ступени", "Бүхээг ба тавцан руу гурван цэгээр баригдаж өгсөх шат; гулсахаас хамгаалсан гишгүүртэй. Хэв гажилт, бэхэлгээг шалгана.",
    AS({ checks: [go("st", "Гишгүүр, бэхэлгээ, хэв гажилт", "Нүдэн үзлэг", { fix: true, fixN: "Тэгшлэх, боолт солих" })] }, o)),
  rail: (o) => pt("rail", "Хашлага", "поручни и ограждения", "Тавцан ба шатны хашлага: өндөрт ажиллах үед унахаас хамгаална; гараар бариулын бэхэлгээ, ан цавыг шалгана.",
    AS({ checks: [go("fix", "Хашлага, бэхэлгээ, гагнаас", "Нүдэн үзлэг", { fix: true, fixN: "Гагнах" })] }, o)),
  ext: (o) => pt("ext", "Гар галын хор", "ручной огнетушитель", "Бүхээгийн ойролцоо бэхэлсэн нунтаг галын хор; даралт заагч ногоон бүсэд, лац бүтэн, хугацаа дуусаагүй байх ёстой.",
    AS({ checks: [num("p", "Даралт (заагч)", "МПа", 1.4, [1.2, 1.6], null, "Даралт заагч", { d: 2, repN: "Галын хор солих" })] }, o)),
  fss: (o) => pt("fss", "Автомат гал унтраах систем", "автоматическая система пожаротушения",
      "Хөдөлгүүрийн тасалгааны дулаан мэдрэгч галыг илрүүлж, савнаас унтраах бодисыг хоолой, хошуугаар шүршинэ; гараар идэвхжүүлэх товчтой.",
    AS({ crit: true, checks: [num("p", "Түлхэгч хийн баллоны даралт", "МПа", 12.5, [11.5, 13.8], null, "Манометр", { d: 1, repN: "Баллон солих" }),
      go("noz", "Хошуу, хоолой, тоосны таг", "Нүдэн үзлэг", { fix: true, fixN: "Таг солих, хоолой засах" })] }, o)),
};

/* ======================= ажлын байрын геометр ======================= */
// Эд анги бүр өөрийн бүрэлдэхүүнээс (COMP[k]); att — тэр эд анги энэ ажлын байрт байвал түүнд наалдана;
// бусад нь суурь (fixed) хэсэгт. Суурийн бүрэлдэхүүнийг «аль ажлын байруудын суурьт орох» гарын үсэг (+ систем)-ээр
// блок болгож, блок бүрийг нэг удаа нэгтгэн геометрийг нь ажлын байрууд хооронд хуваалцана — машиныг ажлын байр бүрт
// дахин барихгүй (gc — dispose-д нэг удаа чөлөөлөх кэш)
function scopeKit(K, T, COMP, defs) {
  const USED = new Map(defs.map((S) => [S.k, new Set(S.parts.filter((p) => !p.op && !p.fixed).map((p) => p.k))]));
  // null — энэ ажлын байрт алгасна, "" — суурь, бусад — наалдах эд ангийн түлхүүр
  const home = (S, ck) => {
    const c = COMP[ck], used = USED.get(S.k);
    if ((S.hide && S.hide.includes(ck)) || (c.only && !c.only.includes(S.k))) return null;
    return used.has(ck) ? ck : c.att && used.has(c.att) ? c.att : "";
  };
  const BLK = new Map(), gc = new Map();
  for (const ck of Object.keys(COMP)) {
    const c = COMP[ck]; if (!c.f) continue;
    const on = defs.filter((S) => home(S, ck) === "").map((S) => S.k); if (!on.length) continue;
    const key = (c.sys || "") + "|" + on.join(","); let e = BLK.get(key);
    if (!e) BLK.set(key, (e = { sys: c.sys || "", on: new Set(on), keys: [] })); e.keys.push(ck);
  }
  const meshes = (L) => L.map(([geo, mt]) => new T.Mesh(geo, mt));
  function shared(key, keys) {
    let L = gc.get(key);
    if (!L) { const b = new K.Bag(); for (const k of keys) COMP[k].f(b); L = b.list(); gc.set(key, L); }
    return meshes(L);
  }
  function build(S) {
    const fx = S.parts.find((p) => p.fixed), bags = new Map(), extra = [], P = {};
    const bag = (k) => { let e = bags.get(k); if (!e) bags.set(k, (e = { b: new K.Bag(), ex: [] })); return e; };
    for (const ck of Object.keys(COMP)) {
      const c = COMP[ck], t = home(S, ck);
      if (t === null) continue;
      if (t) { const e = bag(t); if (c.f) c.f(e.b); if (c.o) e.ex.push(...[].concat(c.o())); continue; }
      if (fx && c.o) extra.push(...[].concat(c.o()));
    }
    for (const p of S.parts) {
      if (p.op || p.fixed) continue;
      const e = bags.get(p.k); if (!e) { console.error(`${S.k}.${p.k}: геометр алга`); continue; }
      const o = K.grp(e.b, p.k, e.ex), sy = p.sys || (COMP[p.k] && COMP[p.k].sys); if (sy) o.userData.sys = sy; P[p.k] = o;
    }
    if (!fx) return P;
    const base = [], sysM = new Map();
    for (const [key, e] of BLK) {
      if (!e.on.has(S.k)) continue;
      const ms = shared(key, e.keys);
      if (!e.sys) { base.push(...ms); continue; }
      let a = sysM.get(e.sys); if (!a) sysM.set(e.sys, (a = [])); a.push(...ms);
    }
    const sg = [...sysM].map(([s, ms]) => { const g = new T.Group(); g.userData.sys = s; for (const m of ms) g.add(m); return g; });
    P[fx.k] = K.grp(null, fx.k, [...base, ...sg, ...extra]);
    return P;
  }
  return { build, gc };
}

/* ======================= лабораторийн ерөнхий бүтэц ======================= */
// D = { title, bg, pal, seed, intro, goal, kit, theory, safety, steps, comps(ctx), scopes(ctx), flows(ctx), flowR, ground, lsize, xrN, extra(ctx, calc),
//       calc: { v, pr, params, act, html(v), read(v) } }
function machineLab(X, D) {
  const SG = window.SGPro, KA = window.SGProAsm;
  if (!SG || !SG.view || !KA) throw new Error("3D үзүүлэгч ачаалагдсангүй");
  const V = SG.view(X, { title: D.title, bg: D.bg || ["#b9c3ca", "#3d4852"], pattern: SG.pattern && SG.pattern.blueprint });
  const T = V.THREE, K = kit(V), MT = mats(V, D.pal), PR = propKit(K, MT, T);
  const labels = [], wheelT = new Map(), store = {};
  const label = (text, parent, pos, o = {}) => { const a = new T.Object3D(); a.position.set(pos[0], pos[1], pos[2]); parent.add(a);
    const l = V.label(text, a, Object.assign({ group: "wl", size: D.lsize || 0.1, off: [0, 0.5, 0] }, o)); labels.push(l); return l; };
  const labelW = (text, obj, w, o) => { obj.updateMatrixWorld(true); const p = obj.worldToLocal(new T.Vector3(w[0], w[1], w[2])); return label(text, obj, [p.x, p.y, p.z], o); };
  const wheel = (w, p, left) => { let t = wheelT.get(w); if (!t) { const b = new K.Bag(); wheelF(K, MT, b, w); t = new T.Group(); b.bake(t); wheelT.set(w, t); }
    const o = t.clone(); o.position.set(p[0], p[1], p[2]); o.rotation.y = left ? Math.PI : 0; return o; };
  const ctx = { V, T, K, MT, PR, wheel, label, labelW };
  const COMP = D.comps(ctx), defs = D.scopes(ctx), SB = scopeKit(K, T, COMP, defs);
  let xr = false, sys = false, flow = false, A = null, visKey = "", FL = null, EX = null;
  const SCOPES = defs.map((S) => {
    for (const p of S.parts) if (p.op && S.ops && S.ops[p.k]) { const kk = p.k; p.run = (t) => { const o = store[S.k] && store[S.k][kk]; if (o) o.run(t); }; }
    return { k: S.k, n: S.n, dir: S.dir, area: S.area, views: S.views, y: 0, parts: S.parts,
      make(g) {
        const P = SB.build(S); store[S.k] = {};
        for (const [k, f] of Object.entries(S.ops || {})) try { store[S.k][k] = f(g); } catch (err) { console.error(err); }
        for (const L of S.labels || []) if (P[L[1]]) try { labelW(L[0], P[L[1]], L[2], L[3]); } catch (err) { console.error(err); }
        visKey = ""; return P;
      } };
  });
  const C = D.calc, calc = Object.assign({}, C.v);
  const applyXr = () => {
    for (const m of [MT.shell, MT.shell2]) if (m.transparent !== xr) { m.transparent = xr; m.opacity = xr ? 0.16 : 1; m.depthWrite = !xr; m.needsUpdate = true; }
    V.root.traverse((o) => { if (o.isMesh && (o.material === MT.shell || o.material === MT.shell2)) o.userData.noPick = xr; });
  };
  const applySys = () => {
    V.root.traverse((o) => {
      if (!o.userData.sys) return;
      const sm = MT[SYS[o.userData.sys]]; if (!sm) return;
      o.traverse((m) => {
        if (!m.isMesh) return;
        if (sys) { if (!m.userData.m0) { if (m.material && m.material.transparent) return; m.userData.m0 = m.material; } m.material = sm; }
        else if (m.userData.m0) { m.material = m.userData.m0; delete m.userData.m0; }
      });
    });
  };
  const setGround = () => { try { V.ground({ size: D.ground || [24, 16], y: 0 }); } catch {} };
  const ensureFlow = () => { if (!FL && D.flows) try { FL = flowKit(V, D.flows(ctx), D.flowR || 0.07); } catch (err) { console.error(err); } };
  function syncVis() {
    if (!A) return;
    const view = A.mode === "view", ex = A.ex, k = [A.scope, view, ex > 0.12, ex < 0.02, xr, sys].join("|");
    if (k !== visKey) {
      visKey = k;
      try { V.labelGroup("wl", view); V.labelGroup("wi", view && (xr || ex > 0.12)); V.labelGroup("dim", view && ex < 0.02); } catch {}
      applyXr(); applySys();
      if (EX && EX.vis) try { EX.vis(view && ex < 0.02, A.scope); } catch (err) { console.error(err); }
    }
    if (FL) FL.g.visible = flow && view && ex < 0.02;
  }
  const setCalc = (k, v) => { const x = +v; if (!C.pr[k] || !Number.isFinite(x)) return false; calc[k] = clamp(x, C.pr[k][0], C.pr[k][1]); if (EX && EX.calc) try { EX.calc(calc);
      } catch (err) { console.error(err); } return true; };
  A = KA.create(V, X, {
    scopes: SCOPES, seed: D.seed || 7, title: D.title, level: "Засвар үйлчилгээ — сургалтын загвар", defectRate: 0.25, minDefects: 2, intro: D.intro,
    onChange(ev) {
      if (ev.type === "scope") { setGround(); visKey = ""; }
      if (ev.type === "explode" && ev.t > 0.05) X.step(0);
      if (ev.type === "done") X.step(ev.mode === "strip" ? 1 : 2);
      if (ev.type === "mode" || ev.type === "scope" || ev.type === "sync" || ev.type === "explode") syncVis();
    },
  });
  if (D.extra) try { EX = D.extra(ctx, calc); } catch (err) { console.error(err); }
  setGround(); syncVis();
  return {
    title: D.title, goal: D.goal, kit: D.kit, theory: D.theory, safety: D.safety, steps: D.steps,
    params: [...A.params(), { k: "xr", n: D.xrN || "Их бие, бүхээгийг тунгалаг харуулах", bool: true, v: false }, { k: "sys", n: "Системийг өнгөөр ялгах", bool: true, v: false },
      { k: "flow", n: D.flowN || "Чадал, шингэний урсгалын анимаци", bool: true, v: false }, ...C.params],
    actions: [...A.actions(), { k: "calc", n: C.act, icon: "check" }],
    chart: A.chart, cols: A.cols,
    reset() { A.reset(); X.result(null); visKey = ""; syncVis(); },
    onParam(k, v) {
      if (A.onParam(k, v)) { syncVis(); return; }
      if (k === "xr") { xr = !!v; visKey = ""; syncVis(); }
      else if (k === "sys") { sys = !!v; visKey = ""; syncVis(); if (sys) X.step(3); }
      else if (k === "flow") { flow = !!v; if (flow) { ensureFlow(); X.step(3); } syncVis(); }
      else setCalc(k, v);
    },
    onAction(k, d) {
      if (A.onAction(k, d)) {
        const S = defs.find((x) => x.k === A.scope);
        if (S && (k === "a_explode" || k === "a_assemble")) try { const p = V.fly(k === "a_explode" ? "ex" : S.views[0].k, 1.4); if (p && p.catch) p.catch(() => {}); } catch {}
        syncVis(); return;
      }
      if (k === "calc") { X.result(C.html(calc)); X.step(4); }
    },
    tick(dt) { A.tick(dt); syncVis(); if (FL && FL.g.visible) FL.tick(dt); if (EX && EX.tick) EX.tick(dt); },
    read() { return [...A.read(), ...C.read(calc)]; },
    busy: () => A.busy(),
    snap: () => Object.assign(A.snap(), { mc: Object.fromEntries(Object.keys(C.pr).map((k) => [k, +(+calc[k]).toPrecision(6)])), mo: (xr ? 1 : 0) + (sys ? 2 : 0) + (flow ? 4 : 0) }),
    load(s) {
      A.load(s);
      if (s && typeof s === "object") {
        if (s.mc && typeof s.mc === "object") for (const k of Object.keys(C.pr)) if (s.mc[k] != null) setCalc(k, s.mc[k]);
        if (Number.isInteger(s.mo) && s.mo >= 0 && s.mo < 8) { xr = !!(s.mo & 1); sys = !!(s.mo & 2); flow = !!(s.mo & 4); if (flow) ensureFlow(); }
      }
      visKey = ""; syncVis();
    },
    dispose() {
      try { A.dispose(); } catch (err) { console.error(err); }
      for (const l of labels) try { l.remove(); } catch {}
      if (EX && EX.dispose) try { EX.dispose(); } catch {}
      if (FL) try { FL.dispose(); } catch {}
      const seen = new Set(), dm = (x) => { if (x && x.userData && x.userData.own && !seen.has(x)) { seen.add(x); x.dispose(); } };
      V.root.traverse((m) => { if (m.geometry && !seen.has(m.geometry)) { seen.add(m.geometry); m.geometry.dispose(); } for (const x of [].concat(m.material || [], m.userData.m0 || [])) dm(x); });
      for (const t of wheelT.values()) t.traverse((m) => { if (m.geometry && !seen.has(m.geometry)) { seen.add(m.geometry); m.geometry.dispose(); } for (const x of [].concat(m.material || [])) dm(x); });
      for (const x of Object.values(MT)) dm(x);
      for (const L of SB.gc.values()) for (const [geo] of L) if (!seen.has(geo)) { seen.add(geo); geo.dispose(); }
      SB.gc.clear(); V.dispose();
    },
  };
}

/* ======================= Уурхайн усны машин: хэмжээ (1 = 1 м; сургалтын утга) ======================= */
const TF = { R: 1.35, W: 0.72, rr: 0.63 }, TD = { R: 1.35, W: 0.72, rr: 0.63, dual: 0.12 };   // 27.00R49 ангилал
const FX = 2.25, RX = -2.35, WY = 1.35, FZ = 2.05, RZ = 1.86;
const RL = { z: 0.62, w: 0.24, y0: 1.7, y1: 2.3, x0: -4.75, x1: 3.95 };
const DK = 3.2;                                                              // дээд тавцан
const TK = { x0: -4.95, x1: 0.75, z: 2.15, y0: 2.85, y1: 5.3 };            // усны сав
const CB = { x0: 1.3, x1: 3.0, z0: -2.45, z1: -1.15, y0: DK, y1: 5.15 };  // бүхээг
const EN = { x0: 0.95, x1: 2.95, y: 2.6, z: 0, w: 1.15, h: 1.1, v: true, n: 12 };
const PU = [-4.38, 1.45, 0], BAR = { x: -5.12, y: 1.22 }, LN = { y: 1.63, z: 0.62 };
const TX0 = -1.25, TX1 = 0.15;                                               // хурдны хайрцаг

/* ======================= бүрэлдэхүүн (COMP) ======================= */
function comps(c) {
  const { K, MT, wheel } = c, CP = {}, add = (k, f, o = {}) => { CP[k] = Object.assign({ f }, o); };
  // --- рам, тавцан
  add("frame", (b) => {
    for (const s of [-1, 1]) {
      b.add(MT.frame, K.rbox(RL.x1 - RL.x0, RL.y1 - RL.y0, RL.w, 0.03).translate((RL.x0 + RL.x1) / 2, (RL.y0 + RL.y1) / 2, s * RL.z));
      for (const x of [1.2, 3.7]) b.add(MT.frame, K.rodG([x, RL.y1 - 0.05, s * 0.72], [x, DK - 0.06, s * 2.3], 0.07, 0.07, 10));
      b.add(MT.paint, K.box(3.0, 0.36, 0.04).translate(2.5, DK - 0.22, s * 2.56));
      for (const x of [-4.4, -0.35]) b.add(MT.frame, K.box(0.34, 0.08, 0.95).translate(x, RL.y1 + 0.04, s * 1.0));
    }
    for (const x of [-4.65, -1.45, 3.6, 3.88]) b.add(MT.frame, K.box(0.2, 0.36, 2 * RL.z).translate(x, RL.y0 + 0.24, 0));
    b.add(MT.paint2, K.rbox(0.37, 0.74, 3.0, 0.04).translate(4.13, 1.49, 0));
    for (const s of [-1, 1]) { b.add(MT.steel, K.cylZ(0.06, 0.3, 12).translate(4.36, 1.2, s * 0.95)); b.add(MT.dark, K.box(0.12, 0.2, 0.08).translate(4.34, 1.2, s * 0.8)); }
    deckF(K, MT, b, 1.0, 4.02, -2.58, -0.98, DK); deckF(K, MT, b, 1.0, 4.02, 0.98, 2.58, DK); deckF(K, MT, b, 4.0, 4.8, -1.32, -0.62, DK);
    b.add(MT.paint, K.box(0.62, 0.05, 1.96).translate(3.79, 3.555, 0));
    b.add(MT.paint2, K.box(0.24, 0.6, 2.0).translate(RL.x0 - 0.1, 1.95, 0));
  });
  // --- явах анги
  add("fw1", null, { o: () => wheel(TF, [FX, WY, FZ], false) });
  add("fw2", null, { o: () => wheel(TF, [FX, WY, -FZ], true) });
  add("rw1", null, { o: () => wheel(TD, [RX, WY, RZ], false) });
  add("rw2", null, { o: () => wheel(TD, [RX, WY, -RZ], true) });
  const strut = (s) => (b) => {
    const z = s * 1.36;
    b.add(MT.paint2, K.rodG([FX + 0.05, 3.08, s * 1.32], [FX, 2.15, z], 0.17, 0.17, 18)); b.add(MT.steel, K.rodG([FX, 2.25, z], [FX, 2.1, z], 0.19, 0.19, 18));
    b.add(MT.chrome, K.rodG([FX, 2.15, z], [FX, 1.6, z], 0.1, 0.1, 14)); b.add(MT.cast, K.rbox(0.42, 0.34, 0.3, 0.04).translate(FX, 1.45, z));
    b.add(MT.steel, K.cylZ(0.15, 0.36, 18).translate(FX, WY, s * 1.56)); b.add(MT.steel, K.cylZ(0.46, 0.04, 32).translate(FX, WY, s * 1.66));
    b.add(MT.red, K.rbox(0.22, 0.2, 0.12, 0.02).translate(FX + 0.32, WY + 0.32, s * 1.66)); b.add(MT.cast, K.beam([FX, WY + 0.08], [FX - 0.58, WY + 0.12], 0.12, 0.14, s * 1.3));
    b.add(MT.paint2, K.rbox(0.4, 0.12, 0.42, 0.03).translate(FX + 0.05, 3.12, s * 1.32)); b.add(MT.hose, K.tube([[FX + 0.2, 2.9, s * 1.32], [FX + 0.35, 2.4, s * 1.2], [FX + 0.32, 1.7, s * 1.5]], 0.018, 10, 6));
  };
  add("fs1", strut(1)); add("fs2", strut(-1));
  add("sc1", (b) => hcylF(K, MT, b, [FX - 0.95, 1.86, 0.78], [FX - 0.56, WY + 0.14, 1.24], 0.075, { eye: "y" }));
  add("sc2", (b) => hcylF(K, MT, b, [FX - 0.95, 1.86, -0.78], [FX - 0.56, WY + 0.14, -1.24], 0.075, { eye: "y" }));
  add("tie", (b) => { b.add(MT.dark, K.rodG([FX - 0.62, WY + 0.08, -1.26], [FX - 0.62, WY + 0.08, 1.26], 0.05, 0.05, 12)); for (const s of [-1, 1]) b.add(MT.steel, K.cyl(0.07, 0.07, 0.1,
      12).translate(FX - 0.6, WY + 0.08, s * 1.26)); });
  add("rax", (b) => { axleF(K, MT, b, RX, WY, 1.62, 0.21, { dir: 0, hub: 0, brk: false }); for (const s of [-1, 1]) { b.add(MT.paint2, K.box(0.3, 0.2, 0.26).translate(RX, WY + 0.25, s * 0.92)); } });
  add("diff", (b) => diffF(K, MT, b, RX, WY, 0.21, 1), { att: "rax" });
  for (const s of [1, 2]) {
    const z = s === 1 ? 1 : -1;
    add("ash" + s, (b) => { b.add(MT.steel, K.rodG([RX, WY, z * 0.3], [RX, WY, z * 1.56], 0.07, 0.07, 12)); b.add(MT.steel, K.cylZ(0.16, 0.03, 18).translate(RX, WY, z * 1.58)); }, { att: "rax" });
    add("brk" + s, (b) => brkF(K, MT, b, RX, WY, z * 1.26, 0.27), { att: "rax" });
    add("fd" + s, (b) => fdF(K, MT, b, RX, WY, z * 1.52, 0.38), { att: "rax" });
    add("rs" + s, (b) => hcylF(K, MT, b, [RX - 0.05, 1.62, z * 0.92], [RX + 0.25, 2.28, z * 0.86], 0.13, { e: 0.6, m: MT.paint2 }));
  }
  add("afr", (b) => { for (const s of [-1, 1]) b.add(MT.paint2, K.rodG([RX + 0.15, 1.18, s * 0.95], [-1.0, 0.95, 0], 0.08, 0.08, 12)); b.add(MT.paint2, K.rodG([RX + 0.6, 1.16, -0.7], [RX + 0.6, 1.16,
      0.7], 0.06, 0.06, 10));
    b.add(MT.steel, new c.T.SphereGeometry(0.12, 16, 12).translate(-1.0, 0.95, 0)); b.add(MT.frame, K.box(0.3, 0.3, 0.4).translate(-1.0, 1.2, 0)); });
  add("pan", (b) => { b.add(MT.paint2, K.rodG([RX - 0.42, 1.5, -1.05], [RX - 0.42, 1.98, 0.7], 0.06, 0.06, 12)); for (const q of [[RX - 0.42, 1.5, -1.05], [RX - 0.42, 1.98, 0.7]]) b.add(MT.dark,
      K.cylX(0.09, 0.14, 12).translate(q[0], q[1], q[2])); });
  // --- хөдөлгүүр, хөргөлт
  add("hood", (b) => {
    const x0 = 1.02, x1 = 3.62, z = 0.98, y0 = 2.3, y1 = 3.58;
    b.add(MT.shell2, K.rbox(x1 - x0, 0.06, 2 * z, 0.03).translate((x0 + x1) / 2, y1 - 0.03, 0));
    for (const s of [-1, 1]) b.add(MT.shell2, K.box(x1 - x0, y1 - y0, 0.04).translate((x0 + x1) / 2, (y0 + y1) / 2, s * (z - 0.02)));
    if (K.hi) for (let i = 0; i < 9; i++) for (const s of [-1, 1]) b.add(MT.dark, K.box(0.16, 0.025, 0.012).translate(x0 + 0.45 + i * 0.22, y1 - 0.42, s * (z + 0.006)));
    for (const s of [-1, 1]) b.add(MT.dark, K.box(1.6, 0.012, 0.03).translate(2.3, y1 + 0.004, s * 0.6));
  });
  add("grille", (b) => { grilleF(K, MT, b, 3.98, 1.95, 3.52, -0.92, 0.92, MT.paint2); for (const s of [-1, 1]) b.add(MT.paint, K.box(0.08, 1.62, 0.1).translate(3.98, 2.74, s * 0.98)); });
  add("rad", (b) => radF(K, MT, b, { x: 3.74, y0: 2.32, y1: 3.48, z0: -0.88, z1: 0.88, t: 0.18 }), { sys: "cool" });
  add("fan", (b) => fanF(K, MT, b, { x: 3.42, y: 2.9, z: 0, r: 0.52 }), { sys: "cool" });
  add("shroud", (b) => {
    for (const y of [2.32, 3.48]) b.add(MT.dark, K.box(0.26, 0.03, 1.76).translate(3.53, y, 0));
    for (const s of [-1, 1]) b.add(MT.dark, K.box(0.26, 1.16, 0.03).translate(3.53, 2.9, s * 0.88));
    grilleF(K, MT, b, 3.27, 2.4, 3.4, -0.58, 0.58, MT.steel);
  });
  add("eng", (b) => engineF(K, MT, b, EN));
  add("mount", (b) => { for (const x of [EN.x0 + 0.22, EN.x1 - 0.3]) for (const s of [-1, 1]) { b.add(MT.rubber, K.rbox(0.2, 0.1, 0.18, 0.02).translate(x, RL.y1 + 0.05, s * RL.z));
    b.add(MT.engD, K.box(0.16, 0.18, 0.3).translate(x, RL.y1 + 0.17, s * 0.45)); } });
  for (const s of [1, 2]) add("tc" + s, (b) => turboF(K, MT, b, [EN.x0 + 0.32, EN.y + 0.62, (s === 1 ? 1 : -1) * 0.3], 0.13, s === 1 ? 1 : -1));
  for (const [s, x] of [[1, 2.4], [2, 2.95]]) add("af" + s, (b) => { canF(K, MT, b, [x, DK + 0.06, 1.95], [x, DK + 0.86, 1.95], 0.24, MT.paint2, MT.black); b.add(MT.black, K.cylZ(0.1, 0.2,
      14).translate(x, DK + 0.25, 1.68)); });
  add("intake", (b) => {
    tubeF(K, MT.black, b, [[2.4, DK + 0.25, 1.62], [2.2, DK + 0.22, 1.2], [1.6, 3.34, 0.72], [EN.x0 + 0.32, 3.34, 0.46]], 0.085);
    tubeF(K, MT.black, b, [[2.95, DK + 0.25, 1.62], [2.7, 3.4, 1.0], [1.8, 3.38, 0.0], [EN.x0 + 0.32, 3.34, -0.46]], 0.085);
  });
  add("exh", (b) => {
    canF(K, MT, b, [1.6, DK + 0.06, 1.58], [1.6, DK + 0.98, 1.58], 0.28, MT.iron); b.add(MT.iron, K.rodG([1.6, DK + 0.98, 1.58], [1.6, 4.78, 1.58], 0.09, 0.09, 14));
    b.add(MT.dark, K.cyl(0.13, 0.11, 0.05, 14).rotateZ(0.5).translate(1.64, 4.82, 1.58));
    tubeF(K, MT.iron, b, [[EN.x0 + 0.42, EN.y + 0.5, 0.3], [1.32, 3.42, 0.62], [1.45, 3.5, 1.15], [1.6, DK + 0.4, 1.32]], 0.075);
    tubeF(K, MT.iron, b, [[EN.x0 + 0.42, EN.y + 0.5, -0.3], [1.25, 3.5, 0.0], [1.4, 3.52, 1.0], [1.6, DK + 0.6, 1.32]], 0.075);
  });
  add("fuel", (b) => { boxTankF(K, MT, b, { x: -0.05, y: 1.25, z: -1.32, l: 1.6, h: 1.0, w: 1.06, m: MT.paint, cap: [0.5, -1.62] }); for (const x of [-0.6, 0.5]) b.add(MT.frame, K.box(0.12, 0.12,
      0.7).translate(x, 1.72, -1.05)); },
    { sys: "fuel" });
  add("ff", (b) => { b.add(MT.engD, K.rbox(0.3, 0.1, 0.12, 0.02).translate(1.6, 2.28, -0.84)); for (const dx of [-0.08, 0.08]) b.add(MT.white, K.cyl(0.055, 0.055, 0.26, 14).translate(1.6 + dx, 2.1, -0.84));
    tubeF(K, MT.hose, b, [[0.4, 1.75, -1.2], [0.9, 1.95, -0.9], [1.5, 2.28, -0.84]], 0.016); tubeF(K, MT.hose, b, [[1.7, 2.3, -0.84], [1.9, 2.4, -0.55]], 0.016); }, { sys: "fuel" });
  // --- дамжуулга
  add("tq", (b) => { b.add(MT.cast, K.lathe([[0.26, 0], [0.42, 0.05], [0.44, 0.3], [0.3, 0.4]], 32).rotateZ(Math.PI / 2).translate(0.95, EN.y - 0.05, 0)); b.add(MT.cast, K.cylX(0.18, 0.12,
      16).translate(0.52, EN.y - 0.14, 0)); });
  add("s1", (b) => shaftF(K, MT, b, [0.48, EN.y - 0.16, 0], [TX1 - 0.02, 1.98, 0], 0.055));
  add("tx", (b) => { b.add(MT.cast, K.rbox(TX1 - TX0, 0.78, 0.86, 0.05).translate((TX0 + TX1) / 2, 1.76, 0)); for (let i = 0; i < 5; i++) b.add(MT.cast, K.box(0.05, 0.8, 0.9).translate(TX0 + 0.2 + i * 0.25, 1.76, 0));
    b.add(MT.cast, K.cylX(0.2, 0.2, 18).translate(TX0 - 0.06, 1.5, 0)); b.add(MT.cast, K.cylX(0.2, 0.12, 18).translate(TX1 + 0.05, 1.98, 0)); });
  add("tcv", (b) => { b.add(MT.cast, K.rbox(0.56, 0.12, 0.4, 0.02).translate(-0.55, 2.21, 0)); for (let i = 0; i < 4; i++) b.add(MT.black, K.cyl(0.03, 0.03, 0.08, 10).translate(-0.75 + i * 0.13, 2.3,
      0.1)); }, { sys: "hyd" });
  add("pbrk", (b) => { b.add(MT.steel, K.cylX(0.24, 0.035, 28).translate(TX0 - 0.2, 1.5, 0)); b.add(MT.red, K.rbox(0.12, 0.16, 0.2, 0.02).translate(TX0 - 0.2, 1.74, 0)); });
  add("s2", (b) => shaftF(K, MT, b, [TX0 - 0.25, 1.5, 0], [RX + 0.44, WY, 0], 0.065));
  // --- усны систем
  add("tank", (b) => {
    const xc = (TK.x0 + TK.x1) / 2, Lt = TK.x1 - TK.x0, H = TK.y1 - TK.y0, yc = (TK.y0 + TK.y1) / 2;
    b.add(MT.shell, K.rbox(Lt, H, 2 * TK.z, 0.32).translate(xc, yc, 0)); b.add(MT.shell, K.rbox(5.1, 0.62, 1.9, 0.08).translate(-2.05, 2.62, 0));
    for (const x of [-4.35, -3.1, -1.85, -0.6, 0.45]) { for (const s of [-1, 1]) b.add(MT.paint, K.box(0.1, H - 0.55, 0.05).translate(x, yc, s * (TK.z + 0.02))); b.add(MT.paint, K.box(0.1, 0.05,
        2 * TK.z - 0.55).translate(x, TK.y1 + 0.02, 0)); }
    for (const x of [-4.4, -0.35]) for (const s of [-1, 1]) b.add(MT.paint2, K.box(0.34, 0.5, 0.86).translate(x, 2.6, s * 1.05));
    for (const s of [-1, 1]) railF(K, MT, b, [[-4.6, TK.y1 + 0.04, s * 1.9], [-1.6, TK.y1 + 0.04, s * 1.9], [0.45, TK.y1 + 0.04, s * 1.9]], 0.9);
    b.add(MT.glass, K.cyl(0.035, 0.035, 2.0, 10).translate(TK.x1 + 0.08, 4.0, 1.55)); for (const y of [3.0, 5.0]) b.add(MT.steel, K.box(0.12, 0.05, 0.05).translate(TK.x1 + 0.04, y, 1.55));
    ladderF(K, MT, b, [TK.x0 - 0.12, 2.45, -1.35], [TK.x0 - 0.12, TK.y1 + 0.02, -1.35], [0, 0, 0.22], MT.paint2);
  });
  const baf = (x) => (b) => { const sh = K.shape([[-2.0, 2.95], [2.0, 2.95], [2.0, 5.2], [-2.0, 5.2]], [K.circ(0, 3.9, 0.45, 24), K.circ(-1.25, 4.6, 0.24, 16), K.circ(1.25, 4.6, 0.24, 16)]);
    b.add(MT.steel, K.ext(sh, 0.03, 0).rotateY(Math.PI / 2).translate(x, 0, 0)); b.add(MT.steel, K.box(0.03, 0.5, 1.7).translate(x, 2.62, 0)); };
  add("baf1", baf(-3.05), { att: "tank" }); add("baf2", baf(-1.2), { att: "tank" });
  add("fill", (b) => { const p = [0.0, TK.y1, 1.0]; b.add(MT.steel, K.cyl(0.23, 0.23, 0.28, 24).translate(p[0], p[1] + 0.12, p[2])); b.add(MT.paint2, K.cyl(0.27, 0.27, 0.05, 24).translate(p[0], p[1] + 0.29, p[2]));
    b.add(MT.dark, K.box(0.08, 0.06, 0.2).translate(p[0] - 0.27, p[1] + 0.28, p[2])); b.add(MT.steel, K.torus(0.06, 0.012, 6, 12, Math.PI).translate(p[0] + 0.2, p[1] + 0.32, p[2])); }, { att: "tank", sys: "water" });
  add("hatch", (b) => { const p = [-1.6, TK.y1, 0]; b.add(MT.paint2, K.lathe([[0.3, 0], [0.38, 0], [0.38, 0.12], [0.3, 0.12], [0.3, 0]], 32).translate(p[0], p[1] - 0.02, p[2]));
    b.add(MT.paint2, K.cyl(0.36, 0.36, 0.05, 32).translate(p[0], p[1] + 0.13, p[2])); for (let i = 0; i < 6; i++) { const a = (i * TAU) / 6; b.add(MT.steel, K.cyl(0.02, 0.02, 0.05,
        6).translate(p[0] + 0.33 * Math.cos(a), p[1] + 0.16, p[2] + 0.33 * Math.sin(a))); }
    b.add(MT.dark, K.box(0.1, 0.07, 0.32).translate(p[0] - 0.4, p[1] + 0.12, p[2])); }, { att: "tank" });
  add("suct", (b) => { tubeF(K, MT.steel, b, [[-4.25, 2.34, 0], [-4.27, 2.05, 0], [-4.32, 1.8, 0]], 0.1); b.add(MT.red, K.cyl(0.15, 0.15, 0.08, 18).translate(-4.26, 2.12, 0));
    b.add(MT.red, K.box(0.04, 0.03, 0.3).translate(-4.26, 2.18, 0.18)); b.add(MT.hose, K.cyl(0.12, 0.12, 0.12, 16).translate(-4.29, 1.92, 0)); }, { sys: "water" });
  add("pump", (b) => { const [x, y, z] = PU; b.add(MT.cast, K.cylX(0.32, 0.26, 28).translate(x, y, z)); b.add(MT.cast, K.torus(0.3, 0.08, 10, 28).rotateY(Math.PI / 2).translate(x, y, z));
    b.add(MT.cast, K.rodG([x, y, z + 0.25], [x, y, z + 0.38], 0.09, 0.09, 14)); b.add(MT.cast, K.cylX(0.14, 0.14, 16).translate(x + 0.2, y, z)); b.add(MT.dark, K.box(0.5, 0.06, 0.7).translate(x, y - 0.34, z));
    for (const s of [-1, 1]) b.add(MT.dark, K.box(0.08, 0.6, 0.08).translate(x, 1.42, s * 0.42)); }, { sys: "water" });
  add("hm", (b) => { const [x, y, z] = PU; b.add(MT.cast, K.cylX(0.13, 0.3, 20).translate(x - 0.33, y, z)); b.add(MT.dark, K.cylX(0.17, 0.04, 20).translate(x - 0.17, y, z));
    for (const s of [-1, 1]) b.add(MT.steel, K.cyl(0.03, 0.03, 0.12, 8).translate(x - 0.36, y + 0.16, z + s * 0.06)); }, { sys: "hyd" });
  add("man", (b) => {
    tubeF(K, MT.steel, b, [[PU[0], PU[1], 0.38], [-4.62, 1.3, 0.46], [-4.95, BAR.y, 0.3], [BAR.x, BAR.y, 0.05]], 0.07);
    b.add(MT.steel, K.rodG([BAR.x, BAR.y, -2.02], [BAR.x, BAR.y, 2.02], 0.075, 0.075, 16)); for (const s of [-1, 1]) b.add(MT.dark, K.box(0.4, 0.06, 0.08).translate(BAR.x + 0.2, BAR.y + 0.08, s * 0.62));
    tubeF(K, MT.steel, b, [[PU[0], PU[1], 0.38], [-4.2, 1.55, 0.55], [-3.9, LN.y, LN.z], [3.6, LN.y, LN.z], [3.9, 1.2, LN.z], [4.05, 1.0, 0.6], [4.27, 0.97, 0.55]], 0.06);
    b.add(MT.steel, K.rodG([4.27, 0.95, -1.18], [4.27, 0.95, 1.18], 0.055, 0.055, 12));
    tubeF(K, MT.steel, b, [[3.3, LN.y, LN.z], [3.32, 1.75, 1.1], [3.4, 2.6, 1.18], [3.5, DK - 0.03, 1.33]], 0.055);
  }, { sys: "water" });
  for (const s of [1, 2]) {
    const z = s === 1 ? 1 : -1;
    add("sv" + s, (b) => { b.add(MT.cast, K.rbox(0.18, 0.16, 0.18, 0.02).translate(BAR.x, BAR.y, z * 0.7)); b.add(MT.black, K.cyl(0.05, 0.05, 0.14, 14).translate(BAR.x, BAR.y + 0.15, z * 0.7));
      b.add(MT.cable, K.tube([[BAR.x, BAR.y + 0.22, z * 0.7], [BAR.x + 0.25, BAR.y + 0.4, z * 0.66], [RL.x0, 1.9, z * 0.5]], 0.012, 10, 6)); }, { sys: "water" });
    add("nz" + s, (b) => { b.add(MT.cast, K.cylX(0.07, 0.16, 14).translate(BAR.x - 0.05, BAR.y - 0.02, z * 2.08)); b.add(MT.steel, K.box(0.04, 0.03, 0.3).rotateX(z * 0.4).translate(BAR.x - 0.16,
        BAR.y - 0.08, z * 2.1)); },
      { sys: "water" });
  }
  add("fnz", (b) => { for (const s of [-1, 1]) { b.add(MT.cast, K.cylX(0.06, 0.14, 12).translate(4.35, 0.92, s * 1.1)); b.add(MT.steel, K.box(0.04, 0.025, 0.24).rotateX(s * 0.4).translate(4.44, 0.88, s * 1.12)); } },
    { sys: "water" });
  add("can", (b) => { const [x, y, z] = [3.5, DK, 1.35]; b.add(MT.dark, K.cyl(0.16, 0.18, 0.12, 20).translate(x, y + 0.06, z)); b.add(MT.cast, K.cyl(0.1, 0.1, 0.32, 16).translate(x, y + 0.28, z));
    b.add(MT.red, K.rodG([x, y + 0.45, z], [x + 0.75, y + 0.72, z], 0.075, 0.05, 16)); b.add(MT.steel, K.rodG([x + 0.75, y + 0.72, z], [x + 0.85, y + 0.76, z], 0.05, 0.065, 14));
    b.add(MT.black, K.rbox(0.2, 0.16, 0.16, 0.02).translate(x - 0.08, y + 0.3, z + 0.18)); b.add(MT.black, K.rbox(0.16, 0.14, 0.14, 0.02).translate(x + 0.1, y + 0.48, z - 0.14)); }, { sys: "water" });
  add("hp", (b) => hpumpF(K, MT, b, [0.5, 1.98, 0.52], 0.1, 2), { sys: "hyd" });
  add("ht", (b) => { boxTankF(K, MT, b, { x: -0.3, y: 1.35, z: 1.3, l: 1.1, h: 0.9, w: 0.95, m: MT.paint, cap: [0.05, 1.3] }); b.add(MT.glass, K.box(0.012, 0.3, 0.08).translate(-0.3, 1.35, 1.785));
    b.add(MT.steel, K.cyl(0.07, 0.07, 0.16, 14).translate(-0.6, 1.88, 1.3)); }, { sys: "hyd" });
  add("hv", (b) => valveF(K, MT, b, { x: -1.1, y: 2.0, z: 0.9, n: 3, ax: "x" }), { sys: "hyd" });
  add("hose", (b) => {
    tubeF(K, MT.hose, b, [[-0.6, 1.0, 1.0], [0.0, 1.2, 0.8], [0.4, 1.7, 0.55], [0.45, 1.88, 0.52]], 0.035);
    tubeF(K, MT.hose, b, [[0.35, 2.1, 0.55], [0.1, 2.2, 0.85], [-0.6, 2.12, 0.9], [-0.95, 2.02, 0.9]], 0.026);
    tubeF(K, MT.hose, b, [[-1.15, 1.9, 0.94], [-1.3, 1.5, 0.86], [-1.6, 1.45, 0.6], [-2.0, 1.6, 0.45], [-4.0, 1.6, 0.45], [-4.55, 1.6, 0.2], [-4.74, 1.6, 0.06]], 0.026);
    tubeF(K, MT.hose, b, [[-1.15, 1.9, 0.84], [-1.32, 1.47, 0.78], [-1.62, 1.42, 0.52], [-2.0, 1.6, 0.38], [-4.0, 1.6, 0.38], [-4.55, 1.6, 0.08], [-4.74, 1.6, -0.06]], 0.022);
  }, { sys: "hyd" });
  // --- цахилгаан
  add("bat", (b) => batF(K, MT, b, { x: 3.55, y: DK, z: -1.9, n: 4, ax: "z" }), { sys: "ele" });
  add("msw", (b) => mswF(K, MT, b, [4.33, 1.5, -0.62], [1, 0]), { sys: "ele" });
  add("harn", (b) => { harnF(K, MT, b, [[3.55, DK + 0.38, -1.35], [3.2, DK + 0.08, -1.02], [1.35, DK + 0.08, -1.02], [1.26, 3.62, -1.5]]);
    harnF(K, MT, b, [[1.35, DK + 0.06, -1.02], [1.1, 2.9, -0.62], [0.5, 2.38, -0.62], [-2.0, 2.38, -0.62], [-4.6, 2.38, -0.6]]); harnF(K, MT, b, [[4.0, DK - 0.1, -1.0], [4.2, 1.9, -0.75], [4.3, 1.62,
        -0.66]], 0.016); }, { sys: "ele" });
  add("ecu", (b) => ecuF(K, MT, b, [1.27, 3.78, -1.72], [-1, 0]), { sys: "ele" });
  add("fuse", (b) => { b.add(MT.black, K.rbox(0.06, 0.3, 0.26, 0.02).translate(1.27, 3.78, -1.36)); b.add(MT.grey, K.box(0.02, 0.26, 0.22).translate(1.235, 3.78, -1.36)); }, { sys: "ele" });
  add("alt", (b) => altF(K, MT, b, [EN.x1 - 0.18, EN.y + 0.2, 0.5], 0.12), { sys: "ele", att: "eng" });
  add("st", (b) => starterF(K, MT, b, [EN.x0 + 0.3, EN.y - 0.36, -0.5], 0.085), { sys: "ele", att: "eng" });
  add("lt1", (b) => lightF(K, MT, b, [4.34, 1.64, 1.22], [1, 0], 1.1), { sys: "ele" });
  add("lt2", (b) => lightF(K, MT, b, [4.34, 1.64, -1.22], [1, 0], 1.1), { sys: "ele" });
  add("lt3", (b) => lightF(K, MT, b, [TK.x0 - 0.07, 3.1, 1.75], [-1, 0], 1.1), { sys: "ele", att: "tank" });
  add("lt4", (b) => lightF(K, MT, b, [TK.x0 - 0.07, 3.1, -1.75], [-1, 0], 1.1), { sys: "ele", att: "tank" });
  add("bcn", (b) => beaconF(K, MT, b, [2.5, CB.y1 + 0.14, -1.55]), { sys: "ele", att: "cab" });
  add("cam1", (b) => camF(K, MT, b, [TK.x0 - 0.06, 5.0, 0.5], [-1, 0]), { sys: "ele", att: "tank" });
  add("cam2", (b) => camF(K, MT, b, [4.0, DK + 1.08, 2.56], [0, 1]), { sys: "ele" });
  add("horn", (b) => { b.add(MT.black, K.rbox(0.16, 0.14, 0.12, 0.02).translate(RL.x0 - 0.3, 1.95, 0.55)); b.add(MT.black, K.cylX(0.05, 0.06, 12).translate(RL.x0 - 0.41, 1.95, 0.55)); }, { sys: "ele" });
  add("ant", (b) => antF(K, MT, b, [2.85, CB.y1 + 0.14, -2.3], 0.7), { sys: "ele", att: "cab" });
  // --- бүхээг ба гадна тоноглол
  add("cab", (b) => cabF(K, MT, b, Object.assign({ door: -1, sill: 0.62 }, CB)));
  add("seat", (b) => seatF(K, MT, b, [2.12, DK + 0.56, -1.8], 1), { att: "cab" });
  add("cons", (b) => consoleF(K, MT, b, [2.62, DK + 0.98, -1.8], 1), { att: "cab" });
  add("door", (b) => { const z = CB.z0 - 0.025, x0 = 1.42, x1 = 2.08; for (const y of [DK + 0.08, CB.y1 - 0.12]) b.add(MT.paint, K.box(x1 - x0, 0.06, 0.03).translate((x0 + x1) / 2, y, z));
    for (const x of [x0, x1]) b.add(MT.paint, K.box(0.06, CB.y1 - DK - 0.2, 0.03).translate(x, (DK + CB.y1) / 2 - 0.02, z)); b.add(MT.paint, K.box(x1 - x0, 0.56, 0.03).translate((x0 + x1) / 2, DK + 0.36, z));
    b.add(MT.steel, K.box(0.14, 0.03, 0.04).translate(x1 - 0.12, DK + 0.78, z - 0.02)); }, { att: "cab" });
  add("ac", (b) => acF(K, MT, b, [1.75, CB.y1 + 0.14, -1.8], 0.7, 0.62), { att: "cab" });
  add("wip", (b) => { b.add(MT.black, K.box(0.02, 0.7, 0.025).rotateX(0.55).translate(CB.x1 + 0.025, DK + 1.15, -1.75)); b.add(MT.black, K.cylX(0.04, 0.06, 10).translate(CB.x1 + 0.03, DK + 0.84, -1.6)); },
    { att: "cab" });
  add("mir1", (b) => mirrorF(K, MT, b, [4.0, DK + 0.95, -2.56], [4.18, DK + 1.3, -2.88]));
  add("mir2", (b) => mirrorF(K, MT, b, [4.0, DK + 0.95, 2.56], [4.18, DK + 1.3, 2.88]));
  add("lad", (b) => { ladderF(K, MT, b, [4.62, 0.48, 1.5], [4.62, DK - 0.04, -0.6], [0.22, 0, 0], MT.paint2); b.add(MT.paint2, K.box(0.5, 0.05, 0.45).translate(4.62, 0.46, 1.62)); });
  add("rail", (b) => { railF(K, MT, b, [[1.02, DK, -2.56], [4.0, DK, -2.56], [4.0, DK, -1.34], [4.78, DK, -1.32], [4.78, DK, -0.66]], 1.0); railF(K, MT, b, [[1.02, DK, 2.56], [4.0, DK, 2.56], [4.0, DK, 0.98]], 1.0); });
  add("ext", (b) => extF(K, MT, b, [1.12, DK, -2.28], 0.5));
  add("fss", (b) => { b.add(MT.red, K.lathe([[0.001, 0], [0.13, 0], [0.14, 0.03], [0.14, 0.62], [0.08, 0.7], [0.001, 0.7]], 18).translate(1.14, DK, 2.28)); b.add(MT.black, K.rbox(0.14, 0.12, 0.12,
      0.02).translate(1.14, DK + 0.78, 2.28));
    tubeF(K, MT.red, b, [[1.14, DK + 0.84, 2.28], [1.1, DK + 0.4, 1.6], [1.15, 3.4, 0.9], [2.0, 3.48, 0.5], [2.8, 3.46, 0.3]], 0.014); for (const x of [1.6, 2.3, 2.8]) b.add(MT.red, K.cyl(0.025, 0.02,
        0.06, 8).translate(x, 3.44, 0.36)); });
  return CP;
}

/* ======================= эд анги ба ажлын байр ======================= */
const AREA = { x: [-6.5, 6.5], z: [3.6, 11] };
function scopes(c) {
  const { PR } = c;
  const fw = (i) => pt("fw" + i, "Урд дугуй", "переднее колесо (шина, обод)",
      "27.00R49 ангиллын радиал шин ба олон хэсэгт обод: машины жинг даана, жолоодно. Хээний гүн, хажуугийн гэмтэл, даралтыг шалгана; гайкыг загалмай дарааллаар чангална.",
    { cls: "fw", crit: true, dep: ["fs" + i], dir: [0.3, 0, i === 1 ? 2.6 : -2.6], tool: { s: "Дугуй зөөгч (tire handler), гайк эргүүлэгч", b: "Дугуй зөөгч, момент түлхүүр" },
        fit: "Гайкыг нормын моментоор загалмай дарааллаар 2–3 удаа давтан чангална",
      checks: [num("tread", "Хээний гүн", "мм", 62, [20, null], null, "Хээний гүн хэмжигч", { d: 0, repN: "Шин солих" }), num("p", "Хийн даралт (хүйтэн)", "кПа", 650, [620, 690], [550, 760],
          "Манометр", { on: "build", d: 0, fixN: "Даралт тохируулах" })] });
  const rw = (i) => pt("rw" + i, "Хойд давхар дугуй", "задние сдвоенные колёса",
      "Хос шин, обод: хойд гүүрний захын редукторт суурилж, зүтгэх хүчийг газарт дамжуулна. Хос шины диаметр тэнцүү байх ёстой — зөрүү нь нэг шинийг хэт ачаална.",
    { cls: "rw", crit: true, dir: [-0.3, 0, i === 1 ? 3.2 : -3.2], tool: { s: "Дугуй зөөгч, гайк эргүүлэгч", b: "Дугуй зөөгч, момент түлхүүр" }, fit: "Гайкыг нормын моментоор загалмай дарааллаар чангална" });
  const A_ = [
    pt("frame", "Рам ба суурилуулсан угсралтууд", "рама с установленными агрегатами",
        "Хоёр уртааш хайрцаг дам нуруу, хөндлөвч бүхий гагнамал рам: хөдөлгүүр, усны сав, бүхээгийг даана. Гагнаасны ан цав, мушгиралтыг шалгана.",
      { fixed: true, checks: [ndt("crack", "Рамын гагнаас (НК)", "Соронзон нунтгийн НК"), num("tw", "Рамын мушгиралт (диагональ зөрүү)", "мм", 3, [0, 6], [0, 12], "Хэмжих тууз, лазер", { d: 0, fixN: "Тэгшлэх" })] }),
    opr("chock", "Дугуйд хаалт тавьж, зогсоолын тоормос татах", "Хаалтыг авах", "Машиныг тэгш, хатуу талбайд зогсоож, зогсоолын тоормос татаад дугуй бүрийн урд, хойно хаалт тавина — өнхрөхөөс сэргийлнэ.",
      { dep: ["defl"], tool: "Дугуйн хаалт (2 × 4)" }),
    opr("defl", "Дугуйн хийг гаргах (хавхлагын зүрхийг авах)", "Дугуйг нормын даралтаар хийлэх (алсын хийлэгчээр)",
        "Дугуйг салгахын өмнө хийг бүрэн гаргаж, шин дэлбэрэх эрсдэлийг арилгана. Хийлэхдээ хүн хажууд нь зогсохгүй, алсын хийлэгч хэрэглэнэ.",
      { dep: ["jack"], tool: { s: "Хавхлагын түлхүүр, манометр", b: "Алсын хийлэгч, манометр" } }),
    opr("jack", "Рамыг домкратаар өргөж, тулгуурт суулгах", "Тулгуураас буулгах", "Даацад тохирсон домкратаар рамыг өргөж, баталгаат тулгуур дээр суулгана; зөвхөн домкратад тулгаж ажиллахыг хориглоно.",
      { dep: ["fw1", "fw2", "rw1", "rw2"], tool: "Гидравлик домкрат, тулгуур (≥ 50 т)" }),
    opr("bleed", "Тоормосны даралтыг бууруулах, шугамыг салгах", "Тоормосны агаарыг гаргаж, даралтыг шалгах",
        "Аккумуляторын даралтыг бууруулсны дараа тоормосны шугамыг салгаж, нүхийг таглана. Угсарсны дараа агаарыг гаргаж, тоормосны үйлчилгээг шалгана.",
      { dep: ["fs1", "fs2", "rax"], tool: "Даралт гаргах хэрэгсэл, таг", fixN: "Агаарыг дахин гаргах", checks: [go("brk", "Тоормосны даралт, гоожилт", "Манометр", { on: "build", fix: true })] }),
    opr("prop", "Кардан голын фланцыг салгах", "Кардан голыг холбох", "Хойд гүүрийг салгахаас өмнө гол кардан голын фланцыг салгаж, голыг уяж бэхэлнэ.", { dep: ["rax"], tool: "Түлхүүрийн иж бүрдэл, уях олс" }),
    fw(1), fw(2), AS(rw(1), { dep: ["rax"], checks: [num("tread", "Хээний гүн", "мм", 62, [20, null], null, "Хээний гүн хэмжигч", { d: 0, repN: "Шин солих" }), num("dd",
        "Хос шины гадна диаметрийн зөрүү", "мм", 4, [0, 10], null, "Хэмжих тууз", { d: 0, repN: "Шин тааруулж солих" })] }),
    AS(rw(2), { dep: ["rax"], checks: [num("tread", "Хээний гүн", "мм", 62, [20, null], null, "Хээний гүн хэмжигч", { d: 0, repN: "Шин солих" })] }),
    ...[1, 2].map((i) => pt("fs" + i, "Урд түдгэлзүүрийн цилиндр ба эргэх тэнхлэг", "передний цилиндр подвески с поворотной цапфой",
        "Азот-тостой түдгэлзүүрийн цилиндр ба эргэх тэнхлэг (spindle), урд тоормос нэг угсралт: дугуйг барьж, цохилтыг шингээнэ. Цэнэгийн өндрийг хэмжинэ.",
      { cls: "fs", crit: true, dir: [0, 0.6, i === 1 ? 1.5 : -1.5], tool: { s: "Кран, азот гаргах хэрэгсэл", b: "Кран, азот цэнэглэх хэрэгсэл" },
        checks: [num("h", "Цилиндрийн цэнэгийн өндөр", "мм", 230, [215, 245], [195, 265], "Шугам", { on: "build", d: 0, fixN: "Азот, тос нэмж тохируулах" })] })),
    ...[1, 2].map((i) => pt("sc" + i, "Жолооны цилиндр", "цилиндр рулевого управления",
        "Рамаас эргэх тэнхлэгийн хөшүүрэгт холбогдсон давхар үйлчилгээт цилиндр: дугуйг эргүүлнэ. Нүдний втулкийн люфт, штокийн гэмтэл, гоожилтыг шалгана.",
      { cls: "sc", crit: true, dep: ["fs" + i], dir: [-0.4, 0.4, i === 1 ? 1.0 : -1.0], checks: [go("play", "Нүдний втулкийн люфт, шток, гоожилт", "Нүдэн үзлэг, хөшүүрэг", { fix: true,
          fixN: "Втулка, битүүмжлэгч солих" })] })),
    pt("tie", "Хөндлөн татуурга", "поперечная рулевая тяга", "Хоёр эргэх тэнхлэгийн хөшүүргийг холбож, дугуйнуудыг зэрэгцээ эргүүлнэ. Бөмбөлөг холбоосын люфт ба нийлэлт (toe-in)-ийг шалгана.",
      { crit: true, dep: ["fs1", "fs2"], dir: [-0.7, -0.2, 0], checks: [num("play", "Бөмбөлөг холбоосын люфт", "мм", 0.5, [0, 1.5], null, "Индикатор", { d: 1, repN: "Холбоос солих" })] }),
    pt("rax", "Хойд гүүрний их бие", "картер заднего моста", "Дифференциал, тэнхлэгийн гол, тоормос, захын редукторыг агуулсан цутгамал их бие; А-хүрээ, түдгэлзүүрийн цилиндрээр рамд холбогдоно.",
      { dir: [0, -0.2, 0], tool: { s: "Тусгай тэрэг, кран", b: "Тусгай тэрэг, кран" }, checks: [ndt("crack", "Их биеийн ан цав (НК)", "Хэт авианы НК"),
        num("lvl", "Тосны түвшин (хяналтын нүхнээс доош)", "мм", 0, [-10, 5], [-35, 5], "Хэмжих саваа", { d: 0, fixN: "Тос нэмэх" })] }),
    pt("afr", "А-хүрээ (татах хүрээ)", "А-образная тяга", "Хойд гүүрийг рамын бөмбөлөг холбоосонд холбож, уртааш хүч ба тоормослох моментыг дамжуулна. Бөмбөлөг холбоосын элэгдлийг шалгана.",
      { dep: ["rax"], dir: [0.9, -0.5, 0], checks: [num("play", "Бөмбөлөг холбоосын люфт", "мм", 0.8, [0, 2], null, "Индикатор", { d: 1, repN: "Холбоос солих" })] }),
    ...[1, 2].map((i) => pt("rs" + i, "Хойд түдгэлзүүрийн цилиндр", "задний цилиндр подвески",
        "Азот-тостой цилиндр: ачаатай, хоосон үед гүүрний цохилтыг шингээнэ. Азотын даралт бага бол цилиндр «суугаад» рам, гүүр гэмтэнэ.",
      { cls: "rs", dep: ["rax"], dir: [0, 0.9, i === 1 ? 0.8 : -0.8], checks: [num("h", "Цилиндрийн цэнэгийн өндөр", "мм", 180, [165, 195], [145, 215], "Шугам", { on: "build", d: 0,
          fixN: "Азот, тос нэмж тохируулах" })] })),
    pt("pan", "Хөндлөн тогтворжуулах татуурга", "поперечная тяга (тяга Панара)", "Хойд гүүрийг хажуу тийш шилжихээс барих хөндлөн татуурга; хоёр үзүүрт резин-металл втулктай.",
      { dep: ["rax"], dir: [-0.8, 0.2, 0], checks: [go("bush", "Втулка, бэхэлгээ", "Нүдэн үзлэг", { fix: true, fixN: "Втулка солих" })] }),
  ];
  const B_ = [
    pt("frame", "Рам, тавцан (хөдөлгүүрийн тасалгаа)", "рама, платформа, моторный отсек",
        "Хөдөлгүүрийн тасалгааны суурь: рамын урд хэсэг, хажуугийн тавцан, тулгуурын кронштейн. Тулгуурын дэр суух гадаргуу, гагнаасыг шалгана.",
      { fixed: true, checks: [go("mnt", "Тулгуурын кронштейн, гагнаас", "Нүдэн үзлэг", { fix: true, fixN: "Гагнах" })] }),
    LIB.eloto({ dep: ["hood", "grille", "exh", "fuel", "ff"] }), LIB.drain({ dep: ["rad", "eng"] }), LIB.hook({ dep: ["eng"] }),
    LIB.hood({ dep: ["eng", "tc1", "tc2", "shroud", "intake"], dir: [0, 1.6, 0] }), LIB.grille({ dep: ["rad"], dir: [1.2, 0, 0] }),
    LIB.rad({ dir: [1.0, 0.9, 0] }), LIB.fan({ dep: ["eng"], dir: [0.6, 0.5, 0] }), LIB.shroud({ dep: ["fan", "rad"], dir: [0.8, 1.4, 0] }),
    LIB.eng({ dep: ["mount"], dir: [0, 2.4, 0],
        info: "V хэлбэрийн 12 цилиндртэй, турбо-цэнэглэгчтэй дизель (≈ 700 кВт ангилал): машины чадлын эх үүсвэр. Засварт шахалт, тосны шинжилгээ хийнэ; краноор траверсаар өргөнө." }),
    LIB.mount({ dir: [0, 0.4, 0] }),
    LIB.tc({ k: "tc1", cls: "tc", dep: ["eng"], dir: [-0.3, 1.0, 0.9] }), LIB.tc({ k: "tc2", cls: "tc", dep: ["eng"], dir: [-0.3, 1.0, -0.9] }),
    LIB.af({ k: "af1", cls: "af", dir: [0, 1.0, 0.6] }), LIB.af({ k: "af2", cls: "af", dir: [0.4, 1.0, 0.6] }),
    LIB.intake({ dep: ["af1", "af2", "tc1", "tc2"], dir: [0, 1.3, 0.4] }), LIB.exh({ dep: ["tc1", "tc2"], dir: [-0.4, 1.2, 1.0] }),
    LIB.fuel({ dir: [0, -0.2, -1.6] }), LIB.ff({ dep: ["eng"], dir: [0, 0.3, -1.0] }),
  ];
  const C_ = [
    pt("frame", "Рам ба хойд гүүрний их бие", "рама и картер заднего моста", "Дамжуулгын эд анги суух рам, хөндлөвч ба хойд гүүрний их бие. Хайрцгийн тулгуур, гүүрний бэхэлгээний боолтыг шалгана.",
      { fixed: true, checks: [go("mnt", "Хайрцгийн тулгуур, гүүрний бэхэлгээ", "Нүдэн үзлэг", { fix: true, fixN: "Боолт чангалах" })] }),
    opr("tloto", "Дугуйд хаалт тавьж, гол таслуурыг таслах", "Хаалтыг авч, тэжээл өгөх",
        "Дамжуулгыг салгахад машин өнхрөх эрсдэлтэй: дугуйд хаалт тавьж, гол таслуурыг цоожилно. Угсарсны дараа хурдны шилжилтийг шалгана.",
      { dep: ["s1", "tcv", "pbrk", "s2", "rw1", "rw2"], tool: "Дугуйн хаалт, цоож, пайз", fixN: "Тохируулах", checks: [go("shift", "Хурдны шилжилт, гоожилт", "Оношилгооны төхөөрөмж", { on: "build", fix: true })] }),
    opr("tdrain", "Хайрцаг, гүүрний тос юүлэх", "Тос дүүргэж, түвшинг шалгах", "Хурдны хайрцаг, гидротрансформатор, гүүрний тосыг тавиур саванд юүлж, соронзон таглааны металл үртсийг шалгана.",
        { dep: ["tx", "diff"], tool: "Юүлэх тавиур сав" }),
    opr("thook", "Кран, дүүжлүүр холбох", "Дүүжлүүрийг салгах", "Хурдны хайрцгийг краноор, тэнцвэржүүлэх траверсаар өргөнө; ачааны доор зогсохгүй.", { dep: ["tx"], tool: "Кран, траверс" }),
    pt("tq", "Гидротрансформатор", "гидротрансформатор", "Хөдөлгүүрийн нисдэг дугуйнаас шингэнээр эргэлт дамжуулж, ачаалал ихсэхэд моментыг өсгөнө; түгжих муфттай. Гаралтын даралтыг шалгана.",
      { dir: [0.2, -0.2, 2.6], checks: [num("p", "Гаралтын даралт (ажиллаж байхад)", "кПа", 450, [380, 520], [300, 600], "Манометр", { on: "build", d: 0, fixN: "Хавхлага тохируулах" })] }),
    pt("s1", "Оролтын кардан гол", "входной карданный вал", "Гидротрансформаторыг хурдны хайрцагтай холбох богино кардан гол; хоёр загалмайтай. Загалмайн люфтийг шалгана.",
      { dep: ["tq", "tx"], dir: [0.3, 0.6, 1.3], checks: [num("play", "Загалмайн люфт", "мм", 0.1, [0, 0.3], null, "Индикатор", { d: 2, repN: "Загалмай солих" })] }),
    pt("tx", "Хурдны хайрцаг (planetary powershift)", "коробка передач (планетарная, powershift)",
        "Планетар араатай, гидравлик муфтаар шилждэг олон шатны хайрцаг: эргэлтийг хурд, моментоор хувиргана. Муфтын даралт, тосны шинжилгээг хийнэ.",
      { dir: [0, -0.3, 2.4], tool: { s: "Кран, траверс", b: "Кран, чиглүүлэх шон" }, checks: [num("cp", "Муфтын даралт", "кПа", 2400, [2200, 2600], [1900, 2800], "Манометр", { d: 0, fixN: "Хавхлага тохируулах" }),
        go("oil", "Тосны шинжилгээ (металл хольц)", "Лабораторийн шинжилгээ", { fix: true, fixN: "Тос, шүүлтүүр солих" })] }),
    pt("tcv", "Хайрцгийн удирдлагын хавхлага", "блок управления коробкой передач", "Хурдны муфтуудыг соленоидоор удирдах хавхлагын блок; удирдлагын блокийн дохиогоор шилжилтийг хийнэ.",
      { sys: "hyd", dep: ["tx"], dir: [0, 1.1, 0.5], checks: [go("sol", "Соленоидын эсэргүүцэл, холбогч", "Мультиметр", { fix: true, fixN: "Соленоид солих" })] }),
    pt("pbrk", "Зогсоолын тоормос", "стояночный тормоз", "Хайрцгийн гаралтын голд суусан пүршин үйлчилгээт, гидравликаар суллагддаг дискэн тоормос; налуу дээр ачаатай машиныг барина.",
      { crit: true, dep: ["tx"], dir: [-0.5, 0.6, 0.9], checks: [num("pad", "Наалтын зузаан", "мм", 12, [6, null], null, "Штангенциркуль", { d: 1, repN: "Наалт солих" })] }),
    pt("s2", "Гол кардан гол", "главный карданный вал", "Хурдны хайрцгийн гаралтыг хойд гүүрний дифференциалд дамжуулна. Загалмайн люфт, шлицний элэгдлийг шалгана.",
      { dep: ["tx", "diff"], dir: [-0.2, 0.6, 1.6], checks: [num("play", "Загалмайн люфт", "мм", 0.1, [0, 0.3], null, "Индикатор", { d: 2, repN: "Загалмай солих" })] }),
    pt("diff", "Дифференциал ба гол араа", "дифференциал и главная передача", "Кардан голын эргэлтийг 90° эргүүлж бууруулна, эргэх үед хоёр талын дугуйн хурдны ялгааг зөвшөөрнө. Араан завсарыг шалгана.",
      { dir: [1.3, 0, 0], tool: { s: "Тусгай тэрэг", b: "Тусгай тэрэг" }, checks: [num("bl", "Гол арааны завсар", "мм", 0.35, [0.25, 0.5], [0.15, 0.65], "Индикатор", { d: 2, fixN: "Завсар тохируулах" })] }),
    ...[1, 2].map((i) => pt("ash" + i, "Тэнхлэгийн гол", "полуось", "Дифференциалаас захын редуктор руу момент дамжуулах шлицтэй гол. Муруйлт, шлицний элэгдлийг шалгана.",
      { cls: "ash", dep: ["diff"], dir: [0, 0, i === 1 ? 2.2 : -2.2], checks: [num("run", "Голын цохилт (муруйлт)", "мм", 0.1, [0, 0.3], null, "Индикатор, призм", { d: 2, repN: "Гол солих" })] })),
    ...[1, 2].map((i) => pt("brk" + i, "Нойтон дисктэй тоормос", "многодисковый тормоз в масляной ванне",
        "Тосонд ажилладаг олон дисктэй үйлчилгээний тоормос: урт уруудах замд халахгүй, элэгдэл бага. Дискний багцын зузааныг хэмжинэ.",
      { cls: "brk", crit: true, dep: ["ash" + i], dir: [0, 0.4, i === 1 ? 1.7 : -1.7], checks: [num("disc", "Фрикцион дискний багцын зузаан", "мм", 42, [38, null], null, "Штангенциркуль", { d: 1,
          repN: "Диск солих" })] })),
    ...[1, 2].map((i) => pt("fd" + i, "Захын (планетар) редуктор", "бортовой планетарный редуктор",
        "Дугуйн ступицад суусан планетар араа: эргэлтийг дахин бууруулж, моментыг өсгөнө. Шүдний элэгдэл, тосны түвшинг шалгана.",
      { cls: "fd", dep: ["brk" + i], dir: [0, 0.8, i === 1 ? 1.3 : -1.3], checks: [num("tooth", "Арааны шүдний элэгдэл", "мм", 0.2, [0, 0.6], null, "Шүдний хэмжигч", { d: 1, repN: "Араа солих" })] })),
    AS(rw(1), { dep: ["fd1"], checks: [go("nut", "Гайк, шпилька, обод", "Нүдэн үзлэг", { fix: true, fixN: "Шпилька солих" })] }),
    AS(rw(2), { dep: ["fd2"], checks: [go("nut", "Гайк, шпилька, обод", "Нүдэн үзлэг", { fix: true, fixN: "Шпилька солих" })] }),
  ];
  const D_ = [
    pt("frame", "Рам ба машины суурь", "рама и шасси", "Усны сав, насос, шүршилтийн тоноглол суух рам ба машины суурь. Савны тулгуур (седло)-ын бэхэлгээний боолтыг шалгана.",
      { fixed: true, checks: [go("sad", "Савны тулгуур, бэхэлгээний боолт", "Нүдэн үзлэг", { fix: true, fixN: "Боолт чангалах" })] }),
    opr("wdrain", "Усны савыг хоослох, хавхлагыг хаах", "Савыг дүүргэж, гоожилтыг шалгах",
        "Насос, хоолой, хошууг салгахаас өмнө савыг юүлэх хавхлагаар хоослож, сорох хавхлагыг хаана. Угсарсны дараа дүүргэж, гоожилтыг шалгана.",
      { dep: ["suct", "nz1", "nz2", "fnz", "can", "fill", "hatch"], tool: "Юүлэх хоолой", fixN: "Холболтыг чангалах", checks: [go("leak", "Гоожилт (дүүргэсний дараа)", "Нүдэн үзлэг", { on: "build", fix: true })] }),
    opr("depr", "Гидравлик даралтыг бууруулах", "Гидравлик системийг ажиллуулж, агаарыг гаргах", "Хөдөлгүүрийг унтрааж, удирдлагын хөшүүргийг хэд хэдэн удаа хөдөлгөн үлдэгдэл даралтыг гаргана; савны тагийг аажуу нээнэ.",
      { dep: ["hose"], tool: "Манометр, хамгаалах бээлий" }),
    opr("whook", "Кран, дүүжлүүр холбох (усны сав)", "Дүүжлүүрийг салгах", "Хоосон савыг дөрвөн өргөх чихээр краноор жигд өргөнө; салхитай үед өргөхгүй, чиглүүлэх олс хэрэглэнэ.", { dep: ["tank"],
        tool: "Кран, 4 салаа дүүжлүүр" }),
    pt("tank", "Усны сав", "цистерна для воды", "≈ 60 м³ ангиллын гагнамал ган сав: дотроо долгион сааруулагч хаалт ханатай, дээд люк, дүүргэх хүзүү, түвшний заагчтай. Бүрхүүл, гагнаасыг шалгана.",
      { sys: "water", dir: [0, 3.4, 0], tool: { s: "Кран, 4 салаа дүүжлүүр", b: "Кран, чиглүүлэх олс" }, checks: [go("coat", "Дотор бүрхүүл, зэв", "Нүдэн үзлэг (люкээр)", { fix: true, fixN: "Бүрхүүл сэргээх" }),
        ndt("crack", "Тулгуурын гагнаас (НК)", "Соронзон нунтгийн НК")] }),
    ...[1, 2].map((i) => pt("baf" + i, "Долгион сааруулагч хаалт хана", "волнорез (перегородка цистерны)", "Савны доторх нүхтэй хөндлөн хана: тоормослох, эргэх үед усны цохилтыг сааруулж, машины тогтворжилтыг хангана.",
      { cls: "baf", of: "tank", sys: "water", dir: [0, 0, i === 1 ? 3.0 : -3.0], checks: [go("weld", "Гагнаас, бэхэлгээ", "Нүдэн үзлэг", { fix: true, fixN: "Гагнах" })] })),
    pt("fill", "Дүүргэх хүзүү ба таг", "заливная горловина с крышкой", "Савыг дээрээс дүүргэх том диаметртэй хүзүү, шүүлтүүр тор ба нугастай таг; тоос, чулуу орохоос сэргийлнэ.",
      { sys: "water", dep: ["tank"], dir: [0, 1.0, 0.5], checks: [go("seal", "Таг, жийрэг, тор", "Нүдэн үзлэг", { fix: true, fixN: "Жийрэг солих" })] }),
    pt("hatch", "Үзлэгийн люк", "смотровой люк", "Савны дотор үзлэг, цэвэрлэгээнд орох люк; битүү орчинд орохдоо агаарыг шалгаж, хамгаалагчтай ажиллана.",
      { dep: ["tank"], dir: [0, 1.0, 0], checks: [go("seal", "Жийрэг, боолт", "Нүдэн үзлэг", { fix: true, fixN: "Жийрэг солих" })] }),
    pt("suct", "Сорох хоолой ба хаалтын хавхлага", "всасывающий трубопровод и задвижка", "Савны хонхроос насос руу ус өгөх хоолой, эрвээхэй хавхлага, уян холбоос. Хавхлагын битүүмжлэл, жийргийг шалгана.",
      { sys: "water", dep: ["tank", "pump"], dir: [0, 0.4, 1.0], checks: [go("valve", "Хавхлагын битүүмжлэл, жийрэг", "Нүдэн үзлэг", { fix: true, fixN: "Жийрэг солих" })] }),
    pt("pump", "Төвөөс зугтах усны насос", "центробежный водяной насос", "Гидромотороор хөтлөгдөх төвөөс зугтах насос: савнаас усыг сорж, шүршигч хошуу, их бууны хошуунд даралттай өгнө.",
      { sys: "water", dir: [-0.6, -0.1, 1.6], checks: [num("q", "Насосны урсгал (стенд)", "л/мин", 3800, [3400, null], [3000, null], "Урсгал хэмжигч", { on: "build", d: 0, fixN: "Сэнсний завсар тохируулах" }),
        go("seal", "Механик битүүмжлэл (гоожилт)", "Нүдэн үзлэг", { fix: true, fixN: "Битүүмжлэл солих" })] }),
    pt("hm", "Насосны гидромотор", "гидромотор привода насоса", "Гидравлик насосны урсгалаар эргэж усны насосыг хөтөлнө; эргэлтийг хавхлагаар тохируулна. Дренажийн гоожилтыг хэмжинэ.",
      { sys: "hyd", dep: ["pump"], dir: [-1.0, 0.2, 0], checks: [num("leak", "Дренажийн гоожилт", "л/мин", 0.6, [0, 1.5], [0, 2.5], "Хэмжих сав, секундомер", { d: 1, fixN: "Битүүмжлэл солих" })] }),
    pt("man", "Даралтын коллектор ба шугам", "напорный коллектор и трубопроводы", "Насосны даралтыг хойд шүршилтийн хоолой, урд хошуу, их бууны хошуу руу хуваарилах ган шугам, хавчаар, уян холбоос.",
      { sys: "water", dep: ["pump"], dir: [0, 0.6, 2.6], checks: [go("leak", "Шугам, хавчаар, холбоос", "Нүдэн үзлэг", { fix: true, fixN: "Холбоос солих" })] }),
    ...[1, 2].map((i) => pt("sv" + i, "Шүршилтийн соленоид хавхлага", "электромагнитный клапан распыления",
        "Бүхээгийн удирдлагаас цахилгаан дохиогоор нээгдэж хошуу бүрийн шүршилтийг асааж, унтраана. Ороомгийн эсэргүүцлийг хэмжинэ.",
      { cls: "sv", sys: "water", dep: ["man"], dir: [-0.6, 0.6, i === 1 ? 0.6 : -0.6], checks: [num("r", "Ороомгийн эсэргүүцэл", "Ом", 9.5, [8, 11], null, "Мультиметр", { d: 1, repN: "Ороомог солих" })] })),
    ...[1, 2].map((i) => pt("nz" + i, "Хойд шүршигч хошуу", "задняя распылительная форсунка", "Сэнс хэлбэрээр ус цацах хошуу: замын өргөнийг жигд чийглэнэ. Бөглөрөл, цацалтын дүрсийг шалгана.",
      { cls: "nz", sys: "water", dep: ["sv" + i], dir: [-0.8, 0, i === 1 ? 0.8 : -0.8], checks: [go("pat", "Цацалтын дүрс, бөглөрөл", "Туршилт, нүдэн үзлэг", { fix: true, fixN: "Хошуу цэвэрлэх" })] })),
    pt("fnz", "Урд шүршигч хошуу (хос)", "передние форсунки", "Урд бамперын доорх хос хошуу: машины өмнөх замыг чийглэж, дугуйнаас босох тоосыг дарна.",
      { sys: "water", dep: ["man"], dir: [0.9, -0.1, 0], checks: [go("pat", "Цацалтын дүрс, бөглөрөл", "Туршилт, нүдэн үзлэг", { fix: true, fixN: "Хошуу цэвэрлэх" })] }),
    pt("can", "Их бууны хошуу (water cannon)", "водяная пушка (лафетный ствол)", "Бүхээгээс алсаар удирддаг эргэдэг хошуу: овоолго, зам, гал гарсан үед хол зайд ус цацна; эргэлт, өргөлтийн мотортой.",
      { sys: "water", dep: ["man"], dir: [0.6, 1.2, 0.4], checks: [go("rot", "Эргэлт, өргөлт, битүүмжлэл", "Ажиллуулж шалгах", { fix: true, fixN: "Тохируулах" })] }),
    pt("hp", "Гидравлик насос", "гидронасос", "Гидротрансформаторын хөтлөгчөөс эргэх араат насос: усны насосны гидромотор ба удирдлагын системд тос өгнө.",
      { sys: "hyd", dir: [0.2, 0.5, 1.2], checks: [num("q", "Насосны урсгал (стенд)", "л/мин", 160, [145, null], [130, null], "Урсгал хэмжигч", { on: "build", d: 0, repN: "Насос солих" })] }),
    pt("ht", "Гидравлик сав", "гидробак", "Гидравлик тосны сав: шүүлтүүр, амьсгалуур, түвшний шил, температур мэдрэгчтэй. Тосны цэвэршилтийг ISO кодоор хянана.",
      { sys: "hyd", dir: [0, -0.1, 1.5], checks: [num("iso", "Тосны цэвэршилт (ISO 4406, ≥4 мкм код)", "", 18, [0, 19], [0, 21], "Бөөмийн тоолуур", { d: 0, fixN: "Шүүж цэвэрлэх" })] }),
    pt("hv", "Удирдлагын хавхлага", "гидрораспределитель", "Гидромоторын эргэлт, их бууны хошууны хөдөлгөөнийг удирдах соленоидтой хавхлагын блок.",
      { sys: "hyd", dir: [0, 0.6, 1.2], checks: [go("sol", "Соленоид, гоожилт", "Мультиметр, нүдэн үзлэг", { fix: true, fixN: "Соленоид солих" })] }),
    pt("hose", "Гидравлик шланг", "рукава высокого давления", "Насос, хавхлага, гидромотор, савыг холбох өндөр даралтын шланг. Гадна давхаргын элэгдэл, холбогчийн гоожилтыг шалгана; даралттай үед гараар хайхгүй.",
      { sys: "hyd", dep: ["hp", "ht", "hv", "hm"], dir: [0, 1.2, 1.4], checks: [go("hose", "Гадна давхарга, холбогч", "Нүдэн үзлэг", { fix: true, fixN: "Шланг солих" })] }),
  ];
  const E_ = [
    pt("frame", "Машины их бие (цахилгааны суурь)", "шасси, точки массы", "Цахилгаан тоноглол бэхлэгдэх рам, тавцан, бүхээгийн хана; газардуулгын (масс) цэгүүд энд холбогдоно. Масс цэгийн эсэргүүцлийг хэмжинэ.",
      { fixed: true, checks: [num("gnd", "Масс цэгийн эсэргүүцэл", "мОм", 1, [0, 5], [0, 20], "Микроомметр", { d: 1, fixN: "Цэвэрлэж чангалах" })] }),
    LIB.loto({ dep: ["ecu", "fuse", "alt", "st", "lt1", "lt2", "lt3", "lt4", "bcn", "cam1", "cam2", "horn", "ant"] }),
    LIB.bat({ dir: [0.6, 0.9, -0.6] }), LIB.msw({ dep: ["bat"], dir: [0.7, 0, 0] }), LIB.harn({ dep: ["msw"], dir: [0, 1.4, -0.4] }),
    LIB.ecu({ dep: ["harn"], dir: [-0.6, 0.4, 0] }), LIB.fuse({ dep: ["harn"], dir: [-0.6, 0.1, 0] }), LIB.alt({ dep: ["harn"], dir: [0.3, 1.0, 0.6] }), LIB.st({ dep: ["harn"], dir: [0, -0.4, -1.0] }),
    LIB.lt("lt1", "Урд гэрэл", { dep: ["harn"], dir: [0.7, 0, 0.3] }), LIB.lt("lt2", "Урд гэрэл", { dep: ["harn"], dir: [0.7, 0, -0.3] }),
    LIB.lt("lt3", "Хойд гэрэл", { dep: ["harn"], dir: [-0.7, 0, 0.3] }), LIB.lt("lt4", "Хойд гэрэл", { dep: ["harn"], dir: [-0.7, 0, -0.3] }),
    LIB.bcn({ dep: ["harn"], dir: [0, 0.7, 0] }), LIB.cam("cam1", { dep: ["harn"], dir: [-0.7, 0.3, 0] }), LIB.cam("cam2", { dep: ["harn"], dir: [0, 0.4, 0.7] }),
    LIB.horn({ dep: ["harn"], dir: [-0.7, 0, 0.3] }), LIB.ant({ dep: ["harn"], dir: [0, 0.8, -0.3] }),
  ];
  const F_ = [
    pt("frame", "Тавцан ба бүхээгийн суурь", "платформа и основание кабины", "Бүхээг, шат, хашлага бэхлэгдэх дээд тавцан: гулсалтаас хамгаалсан гадаргуутай. Тавцангийн хуудас, бүхээгийн дэрний суурийг шалгана.",
      { fixed: true, checks: [go("deck", "Тавцангийн хуудас, гулсалтаас хамгаалах гадаргуу", "Нүдэн үзлэг", { fix: true, fixN: "Засварлах" })] }),
    opr("floto", "Хөдөлгүүрийг унтрааж, бүхээгийн тэжээлийг салгах", "Тэжээл өгч, бүхээгийн тоноглолыг шалгах",
        "Бүхээгийн эд ангид хүрэхээс өмнө хөдөлгүүрийг унтрааж, гол таслуурыг цоожилно; агааржуулагчийн хөргөгч бодисыг зөвхөн тусгай төхөөрөмжөөр гаргана.",
      { dep: ["seat", "cons", "door", "ac", "wip"], tool: "Цоож, пайз" }),
    opr("fhook", "Кран, дүүжлүүр холбох (бүхээг)", "Дүүжлүүрийг салгах", "Бүхээгийг дээврийн өргөх чихээр краноор өргөнө; шил хагарахаас сэргийлж жигд өргөнө.", { dep: ["cab"], tool: "Кран, дүүжлүүр" }),
    LIB.cab({ dir: [0, 2.2, -0.6] }), LIB.seat({ dep: ["cab"], dir: [0, 0.9, -1.3] }), LIB.cons({ dep: ["cab"], dir: [0.6, 0.7, -1.3] }), LIB.door({ dep: ["cab"], dir: [0, 0, -1.2] }),
    LIB.ac({ dep: ["cab"], dir: [0, 0.8, 0] }), LIB.wip({ dep: ["cab"], dir: [0.6, 0.2, 0] }),
    LIB.mir({ k: "mir1", cls: "mir", dir: [0.5, 0.3, -0.5] }), LIB.mir({ k: "mir2", cls: "mir", dir: [0.5, 0.3, 0.5] }),
    LIB.lad({ dir: [1.2, 0, 0], info: "Урд талын налуу шат: газраас дээд тавцан руу гурван цэгээр баригдаж өгсөнө; гулсахаас хамгаалсан гишгүүр, хашлагатай. Хэв гажилт, бэхэлгээг шалгана." }),
    LIB.rail({ dir: [0, 1.2, 0] }), LIB.ext({ dir: [0, 0.5, -0.8] }),
    LIB.fss({ dir: [0, 0.6, 1.0], info: "Хөдөлгүүрийн тасалгааны дулаан мэдрэгч галыг илрүүлж, тавцан дээрх савнаас унтраах бодисыг хоолой, хошуугаар шүршинэ; гараар идэвхжүүлэх товчтой." }),
  ];
  const chocks = (g) => PR.chocks(g, [[FX, FZ, TF.R, TF.W], [FX, -FZ, TF.R, TF.W], [RX, RZ, TD.R, 2 * TD.W + TD.dual], [RX, -RZ, TD.R, 2 * TD.W + TD.dual]]);
  return [
    { k: "A", n: "Рам ба явах анги", dir: [0.75, 0.38, 1], area: AREA, parts: A_,
      views: [{ k: "truck", n: "Машин", c: [-0.3, 2.9, 0], h: [4.95, 3.0, 2.7], dir: [0.75, 0.36, 1] }, { k: "front", n: "Урд явах анги", c: [FX - 0.2, 1.6, 1.2], h: [1.5, 1.3, 1.5], dir: [0.45, 0.22, 1] },
        { k: "rear", n: "Хойд гүүр", c: [RX + 0.2, 1.4, 0.9], h: [1.7, 1.2, 1.9], dir: [-0.4, 0.22, 1] }, { k: "ex", n: "Задаргаа", c: [-0.2, 2.6, 1.6], h: [5.2, 2.7, 3.4], dir: [0.7, 0.45, 1] }],
      ops: { chock: chocks, defl: (g) => PR.gauge(g, [FX + 0.55, 0.5, FZ + 0.55], 2), jack: (g) => PR.stands(g, [[FX - 0.85, RL.y0, RL.z], [FX - 0.85, RL.y0, -RL.z], [RX + 1.15, RL.y0, RL.z],
          [RX + 1.15, RL.y0, -RL.z]]) },
      labels: [["Урд дугуй", "fw1", [FX, 2.65, FZ + 0.3]], ["Хойд давхар дугуй", "rw1", [RX, 2.65, RZ + 0.75]], ["Түдгэлзүүрийн цилиндр", "fs1", [FX, 2.4, 1.36], { off: [0.4, -0.3, 0.9], group: "wi" }],
        ["Хойд гүүр", "rax", [RX, WY + 0.2, 1.1], { off: [0, -0.6, 0.6] }], ["Жолооны цилиндр", "sc1", [FX - 0.75, 1.6, 1.0], { off: [-0.2, -0.6, 0.5], group: "wi" }],
        ["А-хүрээ", "afr", [-1.5, 1.12, 0.3], { off: [0, -0.5, 0.6], group: "wi" }], ["Рам", "frame", [-3.8, 2.3, 0.75], { off: [0, -0.4, 0.4], group: "wi" }]] },
    { k: "B", n: "Хөдөлгүүр ба хөргөлт", dir: [0.6, 0.7, 1], area: AREA, parts: B_,
      views: [{ k: "bay", n: "Хөдөлгүүрийн тасалгаа", c: [2.3, 2.95, 0.4], h: [2.6, 1.5, 2.3], dir: [0.6, 0.7, 1] }, { k: "rad", n: "Радиатор, сэнс", c: [3.65, 2.75, 0], h: [0.6, 0.9, 1.1], dir: [1, 0.35, 0.55] },
        { k: "truck", n: "Машин", c: [-0.3, 2.9, 0], h: [4.95, 3.0, 2.7], dir: [0.75, 0.36, 1] }, { k: "ex", n: "Задаргаа", c: [2.0, 3.6, 0.6], h: [2.6, 2.0, 2.4], dir: [0.6, 0.65, 1] }],
      ops: { loto: (g) => PR.tag(g, [4.42, 1.56, -0.62]), drain: (g) => PR.tray(g, [1.95, 1.9, 0], 1.6, 1.0, 1), hook: (g) => PR.hook(g, [1.95, 4.2, 0], [[1.25, 3.08, 0], [2.65, 3.08, 0]]) },
      labels: [["Дизель хөдөлгүүр", "eng", [1.95, 3.0, 0.3], { off: [0.2, 0.7, 0.3], group: "wi" }], ["Радиатор", "rad", [3.8, 2.6, 0.5], { off: [0.7, -0.2, 0.5] }], ["Агаар шүүгч", "af1", [2.4, DK + 0.9, 1.95]],
        ["Дуу намсгагч", "exh", [1.6, 4.4, 1.58], { off: [-0.2, 0.5, 0.2] }], ["Капот", "hood", [2.2, 3.58, 0.6], { off: [0, 0.5, 0.3] }],
        ["Турбо-цэнэглэгч", "tc1", [EN.x0 + 0.32, EN.y + 0.62, 0.5], { off: [-0.2, 0.6, 0.3], group: "wi" }], ["Сэнс", "fan", [3.42, 3.3, 0], { group: "wi" }]] },
    { k: "C", n: "Дамжуулга ба тоормос", dir: [0.25, 0.2, 1], area: AREA, parts: C_,
      views: [{ k: "drv", n: "Дамжуулга", c: [-0.9, 1.7, 0.6], h: [2.4, 0.9, 2.0], dir: [0.25, 0.2, 1] }, { k: "axle", n: "Хойд гүүр", c: [RX, 1.4, 1.1], h: [0.9, 1.4, 1.6], dir: [-0.45, 0.2, 1] },
        { k: "tx", n: "Хурдны хайрцаг", c: [-0.4, 1.9, 0], h: [1.2, 0.6, 0.6], dir: [0.3, 0.35, 1] }, { k: "ex", n: "Задаргаа", c: [-0.9, 2.0, 1.4], h: [3.0, 1.6, 3.4], dir: [0.3, 0.55, 1] }],
      ops: { tloto: chocks, tdrain: (g) => PR.tray(g, [-0.6, 1.3, 0], 1.6, 1.0, 1), thook: (g) => PR.hook(g, [-0.55, 3.0, 0], [[TX0 + 0.2, 2.15, 0], [TX1 - 0.2, 2.15, 0]]) },
      labels: [["Хурдны хайрцаг", "tx", [-0.55, 1.9, 0.45], { off: [0, -0.6, 0.6], group: "wi" }], ["Гидротрансформатор", "tq", [0.75, EN.y - 0.05, 0.44], { off: [0.3, -0.5, 0.5], group: "wi" }],
        ["Кардан гол", "s2", [-1.7, 1.42, 0.07], { off: [0, -0.5, 0.6], group: "wi" }], ["Дифференциал", "diff", [RX + 0.3, WY + 0.3, 0.2], { off: [0, 0.6, 0.6], group: "wi" }],
        ["Захын редуктор", "fd1", [RX, WY + 0.4, 1.52], { off: [0, 0.6, 0.4], group: "wi" }], ["Хойд давхар дугуй", "rw1", [RX, 2.65, RZ + 0.75]]] },
    { k: "D", n: "Усны систем ба гидравлик", dir: [-0.7, 0.45, 1], area: AREA, parts: D_,
      views: [{ k: "water", n: "Усны систем", c: [-1.8, 3.1, 0], h: [3.7, 2.4, 2.6], dir: [-0.7, 0.45, 1] }, { k: "rear", n: "Насос, шүршилт", c: [-4.75, 1.45, 0.4], h: [0.8, 0.7, 2.2], dir: [-1, 0.35, 0.65] },
        { k: "can", n: "Их бууны хошуу", c: [3.7, 3.7, 1.4], h: [0.8, 0.6, 0.7], dir: [1, 0.5, 0.75] }, { k: "hyd", n: "Гидравлик", c: [-0.7, 1.75, 1.0], h: [1.5, 0.6, 0.8], dir: [0.3, 0.3, 1] },
        { k: "ex", n: "Задаргаа", c: [-1.6, 4.0, 1.6], h: [3.9, 3.4, 3.6], dir: [-0.6, 0.5, 1] }],
      ops: { wdrain: (g) => PR.tray(g, [-4.0, 1.5, 0], 1.2, 1.0, 1), depr: (g) => PR.gauge(g, [-0.3, 2.05, 1.85], 2), whook: (g) => PR.hook(g, [-2.1, 6.6, 0], [[-4.4, 5.35, 1.6], [0.2, 5.35, 1.6],
          [-4.4, 5.35, -1.6], [0.2, 5.35, -1.6]]) },
      labels: [["Усны сав", "tank", [-2.1, 5.3, 1.0], { off: [0, 0.6, 0.3] }], ["Усны насос", "pump", [PU[0], PU[1] + 0.3, 0.3], { off: [-0.3, -0.6, 0.6], group: "wi" }],
        ["Хойд шүршигч", "nz1", [BAR.x, BAR.y, 2.08], { off: [-0.3, -0.5, 0.4] }], ["Их бууны хошуу", "can", [3.9, DK + 0.75, 1.35], { off: [0.3, 0.5, 0.2] }],
        ["Гидравлик сав", "ht", [-0.3, 1.8, 1.78], { off: [0, 0.5, 0.4] }], ["Долгион сааруулагч", "baf1", [-3.05, 4.6, 1.4], { group: "wi" }], ["Соленоид хавхлага", "sv1", [BAR.x, BAR.y + 0.2, 0.7],
            { off: [-0.3, 0.5, 0.4], group: "wi" }]] },
    { k: "E", n: "Цахилгаан систем", dir: [0.75, 0.45, 1], area: AREA, parts: E_,
      views: [{ k: "all", n: "Машин", c: [-0.3, 3.0, 0], h: [4.95, 3.0, 2.7], dir: [0.75, 0.42, 1] }, { k: "deck", n: "Тавцан, бүхээг", c: [2.5, 3.9, -1.6], h: [1.9, 1.3, 1.2], dir: [0.55, 0.55, -1] },
        { k: "front", n: "Урд бампер", c: [4.2, 1.7, -0.3], h: [0.5, 0.6, 1.4], dir: [1, 0.3, 0.25] }, { k: "ex", n: "Задаргаа", c: [0, 3.4, 0.6], h: [5.2, 2.8, 3.0], dir: [0.7, 0.5, 1] }],
      ops: { loto: (g) => PR.tag(g, [4.42, 1.56, -0.62]) },
      labels: [["Батарей", "bat", [3.55, DK + 0.35, -1.9], { off: [0.3, 0.5, -0.3] }], ["Гол таслуур", "msw", [4.36, 1.56, -0.62], { off: [0.4, -0.3, 0] }], ["Удирдлагын блок", "ecu", [1.24, 3.78,
          -1.72], { off: [-0.4, 0.3, -0.3] }],
        ["Генератор", "alt", [EN.x1 - 0.18, EN.y + 0.32, 0.5], { group: "wi" }], ["Утасны багц", "harn", [-2.0, 2.4, -0.62], { off: [0, 0.4, -0.5], group: "wi" }], ["Камер", "cam1", [TK.x0 - 0.06, 5.05, 0.5]],
        ["Анхааруулах гэрэл", "bcn", [2.5, CB.y1 + 0.3, -1.55]]] },
    { k: "F", n: "Бүхээг ба гадна тоноглол", dir: [0.65, 0.45, -1], area: AREA, parts: F_,
      views: [{ k: "cab", n: "Бүхээг", c: [2.4, 4.05, -1.3], h: [1.9, 1.3, 1.5], dir: [0.65, 0.45, -1] }, { k: "front", n: "Урд шат", c: [4.4, 2.2, 0], h: [0.6, 1.6, 2.3], dir: [1, 0.4, 0.35] },
        { k: "truck", n: "Машин", c: [-0.3, 2.9, 0], h: [4.95, 3.0, 2.7], dir: [0.75, 0.36, -1] }, { k: "ex", n: "Задаргаа", c: [2.4, 4.4, -0.3], h: [2.8, 2.2, 3.0], dir: [0.6, 0.5, -1] }],
      ops: { fhook: (g) => PR.hook(g, [2.15, 7.0, -1.8], [[1.4, CB.y1 + 0.1, -2.4], [2.9, CB.y1 + 0.1, -2.4], [1.4, CB.y1 + 0.1, -1.2], [2.9, CB.y1 + 0.1, -1.2]]) },
      labels: [["ROPS/FOPS бүхээг", "cab", [2.1, CB.y1 + 0.1, -2.45], { off: [0, 0.6, -0.4] }], ["Суудал", "seat", [2.0, DK + 1.0, -1.8], { group: "wi" }], ["Урд шат", "lad", [4.62, 1.8, 0.4], { off: [0.4, 0.3, 0.3] }],
        ["Хашлага", "rail", [3.0, DK + 1.0, -2.56], { off: [0, 0.4, -0.4] }], ["Гал унтраах систем", "fss", [1.14, DK + 0.85, 2.28], { off: [0, 0.5, 0.4] }], ["Толь", "mir1", [4.18, DK + 1.45, -2.88]]] },
  ];
}

/* ======================= урсгал ======================= */
function flows() {
  const o = [
    { c: "fuel", pts: [[-0.05, 1.7, -1.3], [0.6, 1.95, -0.85], [1.55, 2.3, -0.84], [1.9, 2.45, -0.5]], sp: 0.8 },
    { c: "mech", pts: [[EN.x1, EN.y, 0], [EN.x0, EN.y, 0], [0.7, EN.y - 0.1, 0], [0.3, 2.1, 0], [TX0, 1.5, 0], [RX + 0.44, WY, 0], [RX, WY, 0]], sp: 1.2 },
    { c: "mech", pts: [[RX, WY, 0], [RX, WY, 1.0], [RX, WY, RZ]], sp: 1.0 }, { c: "mech", pts: [[RX, WY, 0], [RX, WY, -1.0], [RX, WY, -RZ]], sp: 1.0 },
    { c: "cool", pts: [[2.9, 2.95, 0.3], [3.4, 3.45, 0.4], [3.74, 3.36, 0.5], [3.74, 2.45, 0.5], [3.3, 2.4, 0.2], [2.95, 2.5, 0]], sp: 1.0 },
    { c: "hyd", pts: [[-0.3, 1.8, 1.3], [0.35, 2.0, 0.55], [-0.95, 2.05, 0.9], [-1.3, 1.5, 0.86], [-2.0, 1.6, 0.45], [-4.0, 1.6, 0.45], [-4.7, 1.6, 0.06]], sp: 1.3 },
    { c: "ele", pts: [[3.55, DK + 0.35, -1.9], [3.2, DK + 0.1, -1.02], [1.35, DK + 0.1, -1.02], [1.27, 3.78, -1.6]], sp: 1.0 },
    { c: "water", pts: [[-4.2, 2.5, 0], [-4.28, 1.9, 0], [PU[0], PU[1], 0.38], [-4.95, BAR.y, 0.3], [BAR.x, BAR.y, 0.05]], sp: 1.6 },
    { c: "water", pts: [[PU[0], PU[1], 0.38], [-3.9, LN.y, LN.z], [3.6, LN.y, LN.z], [3.9, 1.2, LN.z], [4.27, 0.97, 0.55]], sp: 2.2, gap: 0.6 },
  ];
  for (const s of [-1, 1]) {
    o.push({ c: "water", pts: [[BAR.x, BAR.y, 0.05], [BAR.x, BAR.y, s * 1.0], [BAR.x, BAR.y, s * 2.08]], sp: 1.6 });
    o.push({ c: "water", pts: arcPts([BAR.x - 0.15, BAR.y - 0.08, s * 2.1], [-1.4, 0.9, s * 3.2]), sp: 3.0, gap: 0.3, s: 0.8 });
    o.push({ c: "water", pts: arcPts([BAR.x - 0.15, BAR.y - 0.08, s * 0.7], [-2.6, 0.3, s * 1.6]), sp: 2.8, gap: 0.3, s: 0.8 });
    o.push({ c: "water", pts: arcPts([4.45, 0.88, s * 1.12], [2.6, 0.2, s * 1.4]), sp: 2.6, gap: 0.3, s: 0.8 });
  }
  o.push({ c: "water", pts: [[3.3, LN.y, LN.z], [3.32, 1.75, 1.1], [3.4, 2.6, 1.18], [3.5, DK + 0.45, 1.35], [4.35, DK + 0.76, 1.35]], sp: 2.0 });
  o.push({ c: "water", pts: arcPts([4.35, DK + 0.76, 1.35], [7.5, 3.0, 0]), sp: 5.0, gap: 0.55 });
  return o;
}

/* ======================= тооцоо ======================= */
const CALC = {
  v: { V: 60, q: 0.8, B: 14, v: 12, E: 0.4, tf: 20 },
  pr: { V: [20, 90], q: [0.3, 2], B: [6, 25], v: [4, 30], E: [0.1, 1.5], tf: [5, 60] },
  params: [{ k: "V", n: "Савны багтаамж V", u: "м³", min: 20, max: 90, step: 1, v: 60 }, { k: "q", n: "Шүршилтийн норм q", u: "л/м²", min: 0.3, max: 2, step: 0.05, v: 0.8 },
    { k: "B", n: "Шүршилтийн өргөн B", u: "м", min: 6, max: 25, step: 0.5, v: 14 }, { k: "v", n: "Шүршиж явах хурд v", u: "км/ц", min: 4, max: 30, step: 1, v: 12 },
    { k: "E", n: "Ууршилтын хурд E", u: "мм/ц", min: 0.1, max: 1.5, step: 0.05, v: 0.4 }, { k: "tf", n: "Дүүргэх ба очих хугацаа t_д", u: "мин", min: 5, max: 60, step: 1, v: 20 }],
  act: "Шүршилтийг тооцох",
  get(c) {
    const Lm = (c.V * 1000) / (c.q * c.B), Q = (c.q * c.B * c.v * 1000) / 60, tsp = (c.V * 1000) / Q, td = c.q / c.E, Tc = tsp + c.tf, Lk = (Lm / 1000) * ((td * 60) / Tc), W = (c.V * 60) / Tc;
    return { Lm, Q, tsp, td, Tc, Lk, W };
  },
  html(c) {
    const r = CALC.get(c), over = r.Q > 3800;
    return `<b>Нэг савны хамрах замын урт</b><br>L = V / (q·B) = ${nf(c.V * 1000, 0)} л / (${nf(c.q, 2)} л/м² · ${nf(c.B, 1)} м) = <b>${nf(r.Lm, 0)} м</b> (${nf(r.Lm / 1000, 2)} км)<br>`
      + `<b>Насосны шаардлагатай урсгал</b>: Q = q·B·v = ${nf(c.q, 2)} · ${nf(c.B, 1)} · ${nf((c.v * 1000) / 60, 0)} м/мин = <b>${nf(r.Q, 0)}
л/мин</b>${over ? " — насосны ≈3800 л/мин чадлаас хэтэрсэн: хурд эсвэл нормыг бууруулна" : ""}<br>`
      + `Сав хоослох хугацаа t<sub>ш</sub> = V/Q = <b>${nf(r.tsp, 1)} мин</b>; мөчлөг T = t<sub>ш</sub> + t<sub>д</sub> = ${nf(r.Tc, 1)} мин; усны хэрэглээ ≈ ${nf(r.W, 1)} м³/ц<br>`
      + `<b>Давтан шүршилтийн хугацаа</b>: 1 л/м² = 1 мм усны үе тул t = q / E = ${nf(c.q, 2)} / ${nf(c.E, 2)} = <b>${nf(r.td, 1)} ц</b><br>`
      + `<b>Нэг машины хангах замын урт</b>: L<sub>х</sub> = L · t / T = <b>${nf(r.Lk, 1)} км</b> — замыг энэ хугацаанд дахин чийглэж амжина.<br>`
      + `Халуун, салхитай өдөр E ≈ 0.6–1.0 мм/ц хүрч давтамж эрс өснө; хэт их ус (q > 1.5 л/м²) замыг гулгамтгай болгож, дугуйн гулсалт, осолд хүргэнэ (сургалтын утга).`;
  },
  read(c) { const r = CALC.get(c); return [["Нэг савны хамрах урт L = V/(q·B)", nf(r.Lm / 1000, 2), "км"], ["Насосны урсгал Q = q·B·v", nf(r.Q, 0), "л/мин"], ["Сав хоослох хугацаа", nf(r.tsp, 1), "мин"],
    ["Давтан шүршилтийн хугацаа q/E", nf(r.td, 1), "ц"], ["Нэг машины хангах зам", nf(r.Lk, 1), "км"]]; },
};

/* ======================= лаборатори ======================= */
function lab(X) {
  return machineLab(X, {
    title: "Уурхайн усны машин: задлах, хэмжих, угсрах", bg: ["#c7cfd4", "#465058"], seed: 11, ground: [26, 18], lsize: 0.11, flowR: 0.08,
    pal: { paint: "#e3a514", paint2: "#33383d", frame: "#3a3f44", shell: "#e7e9eb", rim: "#9aa2a8" },
    xrN: "Усны сав, капотыг тунгалаг харуулах", flowN: "Урсгалын анимаци (түлш, чадал, ус, гидравлик)",
    intro: "«Ажлын байр»-аар үе шатыг сонгож, «Задралын зэрэг»-ээр задлан эд анги бүр дээр дарж нэр, үүргийг уншина. " +
      "«Задлах дасгал» — аюулгүй ажилбар, зөв дараалал, хэмжилт; «Угсрах дасгал» — эсрэг дараалал. Бүх норм — сургалтын утга.",
    goal: "Автосамосвалын суурь дээрх уурхайн усны машиныг (≈ 90 т ангиллын суурь, ≈ 60 м³ сав — сургалтын утга) " +
      "рам ба явах анги, хөдөлгүүр, дамжуулга, усны систем ба гидравлик, цахилгаан, бүхээг гэсэн бүх үе шатаар зөв дарааллаар задалж-угсран, " +
      "засвар үйлчилгээний хэмжилтийг нормтой харьцуулж шийдвэр гаргах; шүршилтийн норм, нэг савны хамрах зам, давтан шүршилтийн хугацааг тооцох.",
    kit: ["Уурхайн усны машины сургалтын 3D загвар (ангиллын ерөнхий загвар)", "Кран, дүүжлүүр, дугуй зөөгч, гидравлик домкрат, тулгуур", "Дугуйн хаалт, цоож ба пайз (LOTO), юүлэх тавиур сав",
      "Хэмжих хэрэгсэл: штангенциркуль, индикатор, щуп, хээний гүн хэмжигч, хэмжих тууз", "Манометр, урсгал хэмжигч, мультиметр, мегаомметр, микроомметр", "Соронзон нунтгийн ба хэт авианы НК-ын хэрэгсэл"],
    theory: `<h4>Зориулалт ба бүтэц</h4><p>Уурхайн усны машин нь ил уурхайн замын <b>тоосжилтыг</b> дарж, жолоочийн харагдац, агаарын чанар, дугуй ба шүүлтүүрийн элэгдлийг сайжруулна. Ихэвчлэн механик дамжуулгатай
<b>автосамосвалын суурь</b> дээр кузовын оронд <b>усны сав</b> суурилуулдаг: рам, урд түдгэлзүүрийн цилиндр ба эргэх тэнхлэг, хойд гүүр ба давхар дугуй, V хэлбэрийн дизель, гидротрансформатор,
планетар хурдны хайрцаг, кардан,
дифференциал, захын редуктор.</p>
<h4>Усны систем</h4><p>Сав (дотроо <b>долгион сааруулагч</b> хаалт ханатай) → сорох хоолой ба хавхлага → <b>төвөөс зугтах насос</b> (гидромотороор хөтлөгдөнө) → даралтын коллектор → <b>соленоид хавхлага</b> → хойд, урд
<b>шүршигч хошуу</b>, <b>их бууны хошуу</b>. Жолооч бүхээгээс хошуу бүрийг асааж, хурдаас хамааран урсгалыг тохируулна.</p>
<h4>Тооцоо</h4><p>Шүршилтийн норм <b>q</b> (л/м²) нь газрын гадаргуу дээрх усны үеийн зузаантай тэнцүү: 1 л/м² = 1 мм. Нэг савны хамрах зам <b>L = V/(q·B)</b>, насосны урсгал <b>Q = q·B·v</b>,
давтан шүршилтийн хугацаа ойролцоогоор <b>t = q/E</b> (E — ууршилтын хурд, мм/ц). Нэг машины хангах зам <b>L<sub>х</sub> = L·t/T</b>, T — сав хоослох ба дүүргэх, очих хугацааны нийлбэр.</p>
<h4>Засвар үйлчилгээ</h4><p>Шин (хээний гүн, даралт, хос шины тохирол), түдгэлзүүрийн цилиндрийн цэнэгийн өндөр, тоормосны диск, араан завсар, насосны урсгал, хавхлагын ороомог, тусгаарлагчийн эсэргүүцэл, ROPS
хүрээний НК зэргийг хэмжиж <b>Тэнцсэн / Засварлах / Солих</b> шийдвэр гаргана. Хэмжээ, норм — <b>сургалтын утга</b>; үйлдвэрлэгчийн албан ёсны өгөгдөл, засварын гарын авлага биш.</p>`,
    safety: "Машиныг тэгш талбайд зогсоож, зогсоолын тоормос татан дугуйд хаалт тавина; хөдөлгүүрийг унтрааж, гол таслуурыг цоож, пайзаар түгжинэ (LOTO). Гидравлик, тоормос, азотын даралтыг бууруулсны дараа л " +
      "холболтыг салгана. Шин дэлбэрэх аюултай — хийг гаргасны дараа салгаж, хийлэхдээ алсын хийлэгч хэрэглэнэ. Краноор өргөсөн ачааны доор зогсохгүй; өндөрт хашлага, гурван цэгийн барилт мөрдөнө; савны дотор " +
      "орохдоо битүү орчны зөвшөөрөлтэй ажиллана.",
    steps: ["«Ажлын байр»-аа сонгож (Рам ба явах анги · Хөдөлгүүр · Дамжуулга · Усны систем · Цахилгаан · Бүхээг), «Задралын зэрэг»-ээр задлан эд анги бүрийн нэр, үүргийг уншина",
      "«Задлах дасгал»: аюулгүй ажилбараас эхлэн зөв дарааллаар салгаж, хэмжилтийг нормтой харьцуулан Тэнцсэн / Засварлах / Солих гэж шийднэ",
      "«Угсрах дасгал»: эсрэг дарааллаар угсарч, угсралтын дараах хэмжилтийг (даралт, урсгал, хүчдэл г.м.) шийднэ",
      "«Системийг өнгөөр ялгах», «Урсгалын анимаци»-г асааж түлш → хөдөлгүүр → хайрцаг → дугуй, сав → насос → хошуу урсгалыг мөрдөнө",
      "V, q, B, v, E, t_д-г өөрчилж «Шүршилтийг тооцох»-ыг дарна: L = V/(q·B), Q = q·B·v, t = q/E"],
    comps, scopes, flows, calc: CALC,
  });
}

L.sim("mwt", (X) => lab(X));
})();
