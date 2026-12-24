/* surgalt.mn — Лаборатори «Автогрейдер»: задлах · хэмжих · угсрах (mgr.grt350 — том овор, mgr.c14 — дунд овор).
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

/* ======================= Автогрейдер: загварын хүснэгт (1 = 1 м; ангиллын сургалтын утга) ======================= */
// R, W, rr — дугуй; FX — урд гүүр; TX ± TS — тандем гүүр; TZ — дугуйн хагас мөр; AX — хугалагдах нугас; LB × MH — хутга; CR — цагираг;
// fr — урд рамын дам нуруу (h, w, top); cab, hood, eng — бүхээг, хөдөлгүүрийн тасалгаа, хөдөлгүүр; front — урд тоноглол; shanks — сэтэрчийн шүд
const SPEC = {
  grt350: { n: "GRT350", cls: "том оврын", mass: 26, P: 260, tire: "23.5R25", k: 1,
    pal: { paint: "#e98a17", paint2: "#2e3236", frame: "#e98a17", shell2: "#e98a17", shell: "#e98a17", rim: "#e98a17", rail: "#2e3236" },
    R: 0.8, W: 0.6, rr: 0.32, FX: 4.6, TX: -2.35, TS: 0.85, TZ: 1.3, AX: 0.3, LB: 4.88, MH: 0.74, CR: 0.9,
    fr: { h: 0.52, w: 0.44, top: 2.22 }, cab: { x0: -1.7, x1: 0.15, z: 0.76, y0: 1.52, y1: 3.5 },
    hood: { x0: -4.95, x1: -1.78, z: 0.66, y0: 0.95, yF: 2.4, yR: 2.4 }, eng: { x0: -4.4, x1: -2.55, y: 1.56, w: 0.95, h: 0.95 },
    front: "blade", shanks: 3, rz: 0.95, rails: 0.3 },
  c14: { n: "CAT 14", cls: "дунд оврын", mass: 19, P: 190, tire: "17.5R25", k: 0.9,
    pal: { paint: "#f2b10b", paint2: "#25282b", frame: "#f2b10b", shell2: "#f2b10b", shell: "#f2b10b", rim: "#f2b10b", rail: "#25282b" },
    R: 0.68, W: 0.46, rr: 0.32, FX: 4.15, TX: -2.25, TS: 0.76, TZ: 1.12, AX: 0.3, LB: 4.27, MH: 0.61, CR: 0.8,
    fr: { h: 0.42, w: 0.36, top: 1.98 }, cab: { x0: -1.58, x1: 0.1, z: 0.68, y0: 1.4, y1: 3.32 },
    hood: { x0: -4.62, x1: -1.66, z: 0.58, y0: 0.88, yF: 2.2, yR: 1.92 }, eng: { x0: -4.1, x1: -2.45, y: 1.42, w: 0.85, h: 0.82 },
    front: "block", shanks: 5, rz: 0.85, rails: 0.27 },
};

/* ======================= геометр ======================= */
function geo(S) {
  const g = { S };
  g.TF = { R: S.R, W: S.W, rr: S.rr };
  g.CX = S.AX + 0.42 * (S.FX - S.AX); g.CY = S.MH + 0.2; g.TH = -Math.PI / 6;           // хутганы өнцөг 30°
  const fh = S.fr.h;
  g.FP = [[S.AX + 0.08, 1.12], [S.AX + 0.78, S.fr.top - fh / 2], [S.FX - 0.85, 1.52 * S.k + 0.08], [S.FX + 0.45, 1.28 * S.k]];
  g.fy = (x) => { const P = g.FP; for (let i = 0; i + 1 < P.length; i++) if (x <= P[i + 1][0]) { const t = clamp((x - P[i][0]) / (P[i + 1][0] - P[i][0]), 0, 1); return P[i][1] + (P[i + 1][1] - P[i][1]) * t; }
    return P[P.length - 1][1]; };
  g.XS = S.AX + 0.95; g.YS = g.fy(g.XS) + fh / 2 + 0.12;                                       // өргөх бүлгийн эмээл
  g.BALL = [S.FX - 0.5, S.R + 0.2];
  g.kz = S.TZ - S.W / 2 - 0.08;                                                                // урд эргэх тэнхлэг
  g.tz = S.TZ - S.W / 2 - 0.14;                                                                // тандем хайрцаг
  g.TXS = [S.TX + S.TS, S.TX - S.TS];
  const c = Math.cos(g.TH), s = Math.sin(g.TH);
  g.mb = (p) => [g.CX + p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c];                     // хутганы локал → дэлхий
  g.MB = null;
  g.top = (x) => { const H = S.hood; return H.yF + ((H.yR - H.yF) * (H.x1 - x)) / (H.x1 - H.x0); };
  return g;
}

function comps(c, G) {
  const { K, MT, T, wheel } = c, S = G.S, CP = {}, add = (k, f, o = {}) => { CP[k] = Object.assign({ f }, o); };
  const H = S.hood, E = S.eng, CB = S.cab, R = S.R, FX = S.FX, TX = S.TX, AX = S.AX, fh = S.fr.h, fw = S.fr.w;
  G.MB = K.mat([G.CX, 0, 0], [0, G.TH, 0]);
  const mbA = (b, mt, g) => b.add(mt, g, G.MB);
  // --- хойд рам (суурь)
  add("frame", (b) => {
    const r = S.rails, xr0 = H.x0 + 0.8;
    for (const s of [-1, 1]) b.add(MT.frame, K.rbox(AX - xr0, 0.36, 0.18, 0.03).translate((AX + xr0) / 2, 0.78, s * r));
    for (const x of [xr0 + 0.1, TX + 0.3, -0.6]) b.add(MT.frame, K.box(0.16, 0.3, 2 * r).translate(x, 0.78, 0));
    b.add(MT.paint2, K.rbox(0.3, 0.12, 0.7, 0.02).translate(AX - 0.12, 0.66, 0)); b.add(MT.paint2, K.rbox(0.3, 0.12, 0.7, 0.02).translate(AX - 0.12, 1.42, 0));
    b.add(MT.frame, K.box(0.24, 0.9, 0.5).translate(AX - 0.3, 1.04, 0));
    axleF(K, MT, b, TX, R, G.tz - 0.1, 0.16, { dir: 0, hub: 0, brk: false });
    b.add(MT.frame, K.rbox(CB.x1 - CB.x0 + 0.08, 0.1, 2 * CB.z + 0.08, 0.02).translate((CB.x0 + CB.x1) / 2, CB.y0 - 0.06, 0));
    for (const s of [-1, 1]) b.add(MT.frame, K.box(0.12, CB.y0 - 0.9, 0.12).translate(CB.x0 + 0.2, (CB.y0 + 0.9) / 2, s * (CB.z - 0.1)));
    for (const s of [-1, 1]) b.add(MT.frame, K.box(0.12, CB.y0 - 0.9, 0.12).translate(CB.x1 - 0.2, (CB.y0 + 0.9) / 2, s * (CB.z - 0.1)));
    b.add(MT.paint2, K.rbox(0.12, 0.8, 1.1, 0.02).translate(H.x0 - 0.04, 0.88, 0));
    for (const s of [-1, 1]) b.add(MT.paint2, K.rbox(0.1, 0.5, 0.12, 0.02).translate(H.x0 - 0.12, 0.88, s * 0.42));
  });
  // --- явах анги: дугуй
  add("fw1", null, { o: () => wheel(G.TF, [FX, R, S.TZ], false) });
  add("fw2", null, { o: () => wheel(G.TF, [FX, R, -S.TZ], true) });
  [[1, 0, 1], [2, 1, 1], [3, 0, -1], [4, 1, -1]].forEach(([i, j, s]) => add("tw" + i, null, { o: () => wheel(G.TF, [G.TXS[j], R, s * S.TZ], s < 0) }));
  // урд гүүр, эргэх тэнхлэг, хазайлт
  add("fax", (b) => {
    b.add(MT.paint2, K.rbox(0.3, 0.26, 2 * G.kz - 0.12, 0.03).translate(FX, R + 0.14, 0)); b.add(MT.paint2, K.cylX(0.12, 0.42, 18).translate(FX, R + 0.24, 0));
    for (const s of [-1, 1]) {
      const z = s * G.kz;
      b.add(MT.cast, K.rbox(0.26, 0.6, 0.16, 0.03).translate(FX, R + 0.05, z)); b.add(MT.steel, K.cyl(0.07, 0.07, 0.72, 12).translate(FX, R + 0.06, z));
      b.add(MT.steel, K.cylZ(0.12, S.TZ - G.kz - S.W * 0.25, 16).translate(FX, R, s * (G.kz + (S.TZ - G.kz - S.W * 0.25) / 2)));
      b.add(MT.cast, K.rbox(0.42, 0.08, 0.1, 0.02).translate(FX - 0.24, R + 0.02, s * (G.kz - 0.06)));
      b.add(MT.cast, K.rodG([FX + 0.1, R + 0.28, z], [FX + 0.26, R + 0.2, s * (G.kz + 0.02)], 0.045, 0.045, 10));
    }
  });
  add("lbar", (b) => { b.add(MT.paint2, K.rodG([FX + 0.27, R + 0.2, -G.kz - 0.02], [FX + 0.27, R + 0.2, G.kz + 0.02], 0.042, 0.042, 12));
    for (const s of [-1, 1]) b.add(MT.dark, K.cylX(0.06, 0.12, 12).translate(FX + 0.27, R + 0.2, s * (G.kz + 0.02))); });
  add("lean", (b) => hcylF(K, MT, b, [FX + 0.14, R + 0.18, -0.3], [FX + 0.27, R + 0.2, G.kz * 0.62], 0.05, { eye: "y" }));
  add("stc1", (b) => hcylF(K, MT, b, [FX - 0.2, R + 0.16, 0.22], [FX - 0.45, R + 0.04, G.kz - 0.06], 0.05, { eye: "y" }));
  add("stc2", (b) => hcylF(K, MT, b, [FX - 0.2, R + 0.16, -0.22], [FX - 0.45, R + 0.04, -G.kz + 0.06], 0.05, { eye: "y" }));
  add("tie", (b) => { b.add(MT.dark, K.rodG([FX - 0.44, R - 0.02, -G.kz + 0.08], [FX - 0.44, R - 0.02, G.kz - 0.08], 0.035, 0.035, 10)); });
  // урд рам (дам нуруу), эмээл, бөмбөлөг холбоос
  add("ffr", (b) => {
    const P = G.FP;
    for (let i = 0; i + 1 < P.length; i++) b.add(MT.frame, K.beam(P[i], P[i + 1], fw, fh, 0, 0.04));
    for (let i = 1; i + 1 < P.length; i++) b.add(MT.frame, K.rbox(fh * 0.9, fh, fw, 0.04).translate(P[i][0], P[i][1], 0));
    b.add(MT.frame, K.rbox(0.5, fh * 1.1, fw + 0.1, 0.04).translate(P[3][0] - 0.05, P[3][1] - 0.02, 0));
    b.add(MT.frame, K.rbox(0.42, 0.34, 1.28, 0.04).translate(G.XS, G.YS - 0.14, 0));
    for (const s of [-1, 1]) b.add(MT.paint2, K.cylZ(0.08, 0.16, 14).translate(G.XS, G.YS, s * 0.56));
    b.add(MT.paint2, K.box(0.24, 0.4, 0.22).translate(G.BALL[0], (G.BALL[1] + G.fy(G.BALL[0])) / 2, 0)); b.add(MT.steel, new T.SphereGeometry(0.1, 14, 10).translate(G.BALL[0], G.BALL[1], 0));
    b.add(MT.paint2, K.rbox(0.3, 0.12, 0.6, 0.02).translate(AX + 0.12, 0.66, 0)); b.add(MT.paint2, K.rbox(0.3, 0.12, 0.6, 0.02).translate(AX + 0.12, 1.42, 0));
    b.add(MT.frame, K.box(0.26, 0.9, fw).translate(AX + 0.2, 1.04, 0));
    for (const s of [-1, 1]) b.add(MT.paint2, K.box(0.14, G.fy(AX + 0.55) - 1.25, 0.1).translate(AX + 0.55, (G.fy(AX + 0.55) + 1.25) / 2, s * 0.3));
  });
  add("apin", (b) => { b.add(MT.steel, K.cyl(0.075, 0.075, 0.98, 14).translate(AX, 1.04, 0)); for (const y of [0.56, 1.52]) b.add(MT.dark, K.cyl(0.11, 0.11, 0.05, 14).translate(AX, y, 0)); });
  add("ac1", (b) => hcylF(K, MT, b, [AX - 0.95, 0.98, 0.38], [AX + 0.55, 1.3, 0.3], 0.065, { eye: "y" }));
  add("ac2", (b) => hcylF(K, MT, b, [AX - 0.95, 0.98, -0.38], [AX + 0.55, 1.3, -0.3], 0.065, { eye: "y" }));
  // тандем хайрцаг (тунгалаг горимд гинж харагдана)
  for (const [k, s] of [["td1", 1], ["td2", -1]]) add(k, (b) => {
    const z = s * G.tz, L = 2 * S.TS + 0.56;
    b.add(MT.shell2, K.rbox(L, 0.56, 0.2, 0.08).translate(TX, R, z));
    for (const x of G.TXS) { b.add(MT.cast, K.cylZ(0.17, S.TZ - G.tz - S.W * 0.25 - 0.08, 18).translate(x, R, s * (G.tz + (S.TZ - G.tz - S.W * 0.25) / 2 + 0.04))); }
    b.add(MT.cast, K.cylZ(0.25, 0.06, 22).translate(TX, R, z - s * 0.12));
    if (K.hi) for (let i = 0; i < 12; i++) b.add(MT.steel, K.cylZ(0.016, 0.22, 6).translate(TX - L / 2 + 0.12 + (i * (L - 0.24)) / 11, R + 0.25, z));
  });
  // --- дамжуулга
  const TXB = { x0: E.x1 + 0.12, x1: E.x1 + 1.0, y: E.y - 0.3, h: 0.54, w: 0.62 };
  G.TXB = TXB;
  add("tx", (b) => { b.add(MT.cast, K.rbox(TXB.x1 - TXB.x0, TXB.h, TXB.w, 0.05).translate((TXB.x0 + TXB.x1) / 2, TXB.y, 0));
    for (let i = 0; i < 4; i++) b.add(MT.cast, K.box(0.05, TXB.h + 0.03, TXB.w + 0.03).translate(TXB.x0 + 0.15 + i * 0.22, TXB.y, 0)); });
  add("s1", (b) => { b.add(MT.steel, K.rodG([E.x1 - 0.02, E.y - 0.1, 0], [TXB.x0 + 0.04, TXB.y + 0.1, 0], 0.06, 0.06, 14)); b.add(MT.dark, K.cylX(0.16, 0.05, 18).translate(E.x1 + 0.03, E.y - 0.1, 0));
    b.add(MT.dark, K.cylX(0.12, 0.05, 16).translate(TXB.x0 - 0.01, TXB.y + 0.1, 0)); });
  add("tcv", (b) => { b.add(MT.cast, K.rbox(0.5, 0.12, 0.36, 0.02).translate((TXB.x0 + TXB.x1) / 2, TXB.y + TXB.h / 2 + 0.06, 0));
    for (let i = 0; i < 4; i++) b.add(MT.black, K.cyl(0.03, 0.03, 0.08, 10).translate(TXB.x0 + 0.3 + i * 0.12, TXB.y + TXB.h / 2 + 0.15, 0.1)); }, { sys: "hyd" });
  add("pbrk", (b) => { b.add(MT.steel, K.cylX(0.2, 0.03, 26).translate(TXB.x1 + 0.06, TXB.y - 0.12, 0)); b.add(MT.red, K.rbox(0.1, 0.14, 0.16, 0.02).translate(TXB.x1 + 0.06, TXB.y + 0.08, 0.12)); });
  add("diff", (b) => diffF(K, MT, b, TX, R, 0.15, 1));
  for (const [i, s] of [[1, 1], [2, -1]]) {
    add("fd" + i, (b) => { b.add(MT.cast, K.cylZ(0.23, 0.18, 22).translate(TX, R, s * (G.tz - 0.2))); b.add(MT.cast, K.cylZ(0.14, 0.1, 18).translate(TX, R, s * (G.tz - 0.06))); });
    add("ch" + i, (b) => {
      const z = s * G.tz;
      for (const [j, x1] of G.TXS.entries()) {
        const zz = z + (j ? 0.045 : -0.045), r = 0.19, xa = Math.min(TX, x1), xb = Math.max(TX, x1), pts = [];
        for (let a = 0; a <= 10; a++) { const t = -Math.PI / 2 + (Math.PI * a) / 10; pts.push([xb + r * Math.cos(t), R + r * Math.sin(t), zz]); }
        for (let a = 0; a <= 10; a++) { const t = Math.PI / 2 + (Math.PI * a) / 10; pts.push([xa + r * Math.cos(t), R + r * Math.sin(t), zz]); }
        pts.push(pts[0].slice());
        b.add(MT.dark, K.tube(pts, 0.022, 48, 6));
        for (const x of [TX, x1]) b.add(MT.steel, K.cylZ(r - 0.02, 0.035, 20).translate(x, R, zz));
      }
    });
  }
  [[1, 0, 1], [2, 1, 1], [3, 0, -1], [4, 1, -1]].forEach(([i, j, s]) => add("brk" + i, (b) => brkF(K, MT, b, G.TXS[j], R, s * (S.TZ - S.W * 0.28), 0.2)));
  // --- хөдөлгүүр, хөргөлт
  add("hood", (b) => {
    const hz = H.z, sh = K.shape([[H.x1, H.y0], [H.x0, H.y0], [H.x0, H.yR], [H.x1, H.yF]]);
    for (const s of [-1, 1]) b.add(MT.shell2, K.ext(sh, 0.04, 0.004).translate(0, 0, s * (hz - 0.02)));
    b.add(MT.shell2, K.beam([H.x1, H.yF + 0.02], [H.x0, H.yR + 0.02], 2 * hz + 0.04, 0.05, 0, 0.02));
    if (K.hi) for (let i = 0; i < 8; i++) for (const s of [-1, 1]) { const x = H.x0 + 0.5 + i * ((H.x1 - H.x0 - 0.9) / 7); b.add(MT.dark, K.box(0.2, 0.02, 0.012).translate(x, G.top(x) - 0.25, s * (hz + 0.005)));
      b.add(MT.dark, K.box(0.2, 0.02, 0.012).translate(x, G.top(x) - 0.33, s * (hz + 0.005))); }
    for (const s of [-1, 1]) b.add(MT.dark, K.box(0.012, H.yF - H.y0 - 0.2, 0.02).translate((H.x0 + H.x1) / 2, (H.y0 + H.yF) / 2, s * (hz + 0.01)));
  });
  const RD = { x: H.x0 + 0.22, y0: H.y0 + 0.1, y1: H.yR - 0.12, z0: -H.z + 0.1, z1: H.z - 0.1 };
  add("grille", (b) => { grilleF(K, MT, b, H.x0 - 0.01, H.y0 + 0.06, H.yR - 0.04, -H.z + 0.04, H.z - 0.04, MT.dark); b.add(MT.paint2, K.box(0.04, 0.08, 2 * H.z).translate(H.x0 - 0.02, H.y0 + 0.03, 0)); });
  add("rad", (b) => radF(K, MT, b, { x: RD.x, y0: RD.y0, y1: RD.y1, z0: RD.z0, z1: RD.z1, t: 0.14, f: -1 }), { sys: "cool" });
  add("cac", (b) => { b.add(MT.alu, K.box(0.07, (RD.y1 - RD.y0) * 0.36, (RD.z1 - RD.z0) * 0.86).translate(RD.x - 0.13, RD.y1 - (RD.y1 - RD.y0) * 0.2, 0));
    b.add(MT.hose, K.cylX(0.05, 0.18, 12).translate(RD.x - 0.05, RD.y1 - 0.1, RD.z1 - 0.12)); }, { sys: "cool" });
  const FN = { x: RD.x + 0.3, y: (RD.y0 + RD.y1) / 2, r: Math.min(0.42, (RD.y1 - RD.y0) * 0.42) };
  add("fan", (b) => fanF(K, MT, b, { x: FN.x, y: FN.y, z: 0, r: FN.r }), { sys: "cool" });
  add("shroud", (b) => { b.add(MT.dark, K.lathe([[FN.r * 1.12, 0], [FN.r * 1.18, 0], [FN.r * 1.18, 0.16], [FN.r * 1.12, 0.16]], 32).rotateZ(Math.PI / 2).translate(FN.x + 0.08, FN.y, 0));
    b.add(MT.dark, K.box(0.03, RD.y1 - RD.y0, 0.05).translate(FN.x - 0.12, FN.y, RD.z1)); b.add(MT.dark, K.box(0.03, RD.y1 - RD.y0, 0.05).translate(FN.x - 0.12, FN.y, RD.z0)); });
  add("eng", (b) => engineF(K, MT, b, { x0: E.x0, x1: E.x1, y: E.y, z: 0, w: E.w, h: E.h, v: false, n: 6, rev: true }));
  add("mount", (b) => { for (const x of [E.x0 + 0.3, E.x1 - 0.25]) for (const s of [-1, 1]) { b.add(MT.rubber, K.rbox(0.18, 0.1, 0.16, 0.02).translate(x, 1.02, s * S.rails));
    b.add(MT.engD, K.box(0.14, E.y - 1.2, 0.12).translate(x, (E.y + 0.9) / 2 + 0.12, s * (S.rails - 0.04))); } });
  const TC = [(E.x0 + E.x1) / 2 - 0.2, E.y + 0.32, H.z - 0.22];
  add("tc", (b) => turboF(K, MT, b, TC, 0.12, 1));
  const AF = [H.x1 - 0.42, G.top(H.x1 - 0.42), 0.34];
  add("af", (b) => { canF(K, MT, b, [AF[0], AF[1] + 0.02, AF[2]], [AF[0], AF[1] + 0.6, AF[2]], 0.17, MT.paint2, MT.black); b.add(MT.black, K.lathe([[0.001, 0], [0.12, 0], [0.12, 0.1], [0.06, 0.14],
      [0.001, 0.14]], 18).translate(AF[0], AF[1] + 0.7, AF[2])); });
  add("intake", (b) => tubeF(K, MT.black, b, [[AF[0], AF[1] + 0.05, AF[2]], [AF[0], AF[1] - 0.2, AF[2]], [AF[0] - 0.4, TC[1] + 0.15, TC[2] + 0.1], [TC[0] + 0.12, TC[1] + 0.12, TC[2] + 0.14]], 0.065));
  const EX = H.x1 - 1.05;
  add("exh", (b) => { canF(K, MT, b, [EX + 0.32, G.top(EX) - 0.18, -0.2], [EX - 0.32, G.top(EX) - 0.18, -0.2], 0.13, MT.iron);
    b.add(MT.iron, K.rodG([EX, G.top(EX) - 0.15, -0.2], [EX, G.top(EX) + 0.75, -0.2], 0.065, 0.065, 14)); b.add(MT.dark, K.cyl(0.09, 0.075, 0.04, 14).rotateZ(0.5).translate(EX + 0.03, G.top(EX) + 0.78, -0.2));
    tubeF(K, MT.iron, b, [[TC[0], TC[1] - 0.06, TC[2] - 0.1], [TC[0] + 0.1, TC[1] + 0.14, 0.2], [EX + 0.35, G.top(EX) - 0.2, -0.05], [EX + 0.32, G.top(EX) - 0.2, -0.2]], 0.055); });
  add("fuel", (b) => boxTankF(K, MT, b, { x: H.x0 + 0.42, y: 0.66, z: 0, l: 0.78, h: 0.44, w: 1.1, m: MT.paint, cap: [H.x0 + 0.2, 0.42] }), { sys: "fuel" });
  add("ff", (b) => { b.add(MT.engD, K.rbox(0.26, 0.08, 0.1, 0.02).translate(E.x0 + 0.65, E.y - 0.02, -0.5)); for (const dx of [-0.07, 0.07]) b.add(MT.white, K.cyl(0.045, 0.045, 0.22,
      14).translate(E.x0 + 0.65 + dx, E.y - 0.17, -0.5));
    tubeF(K, MT.hose, b, [[H.x0 + 0.6, 0.9, -0.3], [E.x0 + 0.3, 1.2, -0.5], [E.x0 + 0.6, E.y, -0.5]], 0.014); }, { sys: "fuel" });
  // --- ажлын тоноглол
  add("dbar", (b) => {
    const yb = G.CY + 0.14, xa = G.CX + 0.15, xy = G.CX - 0.28;
    for (const s of [-1, 1]) { b.add(MT.frame, K.rodG([G.BALL[0] - 0.05, G.BALL[1], s * 0.08], [xa, yb, s * 0.55], 0.075, 0.075, 12));
      b.add(MT.frame, K.rodG([xa, yb, s * 0.55], [xy, yb, s * 0.98], 0.07, 0.07, 12)); b.add(MT.paint2, K.cylZ(0.07, 0.14, 12).translate(xy, yb + 0.06, s * 1.0)); }
    b.add(MT.frame, K.rbox(0.18, 0.14, 2.0, 0.03).translate(xy, yb, 0)); b.add(MT.paint2, K.rbox(0.26, 0.16, 0.3, 0.03).translate(G.BALL[0] - 0.08, G.BALL[1], 0));
    b.add(MT.frame, K.rbox(G.CX + G.S.CR * 0.75 - xy, 0.1, 0.7, 0.02).translate((xy + G.CX + G.S.CR * 0.75) / 2, yb + 0.02, 0));
  });
  add("circ", (b) => {
    const CR = G.S.CR, sh = K.shape(K.circ(0, 0, CR + 0.06, 48), [K.gearPts(K.hi ? 60 : 40, CR - 0.04, CR - 0.1)]);
    b.add(MT.steel, K.ext(sh, 0.07, 0.004).applyMatrix4(K.XZ).translate(G.CX, G.CY, 0));
    for (const s of [-1, 1]) {
      const a = G.mb([-0.32, G.CY - 0.02, s * CR * 0.86]), d1 = G.mb([-0.32, G.S.MH * 0.92, s * CR * 0.86]), d2 = G.mb([-0.28, G.S.MH * 0.3, s * CR * 0.86]);
      b.add(MT.frame, K.rodG(a, d1, 0.06, 0.06, 10)); b.add(MT.frame, K.rodG(a, d2, 0.05, 0.05, 10)); b.add(MT.paint2, K.rbox(0.2, 0.1, 0.2, 0.02).translate(a[0], a[1], a[2]));
    }
  });
  add("cdrv", (b) => { const x = G.CX + G.S.CR * 0.72, y = G.CY + 0.22; b.add(MT.cast, K.rbox(0.32, 0.22, 0.3, 0.03).translate(x, y, 0.28)); b.add(MT.cast, K.cyl(0.08, 0.08, 0.26, 16).translate(x, y + 0.24, 0.28));
    b.add(MT.steel, K.cyl(0.07, 0.07, 0.2, 12).translate(x - 0.12, G.CY + 0.02, 0.28)); }, { sys: "hyd" });
  const MH = S.MH, LB = S.LB;
  add("mb", (b) => {
    const prof = [[0.04, 0.02], [-0.02, MH * 0.12], [-0.12, MH * 0.36], [-0.16, MH * 0.6], [-0.13, MH * 0.84], [-0.06, MH]];
    const sh = K.shape(prof.map((p) => [p[0] - 0.12, p[1]]).concat(prof.slice().reverse().map((p) => [p[0] - 0.155, p[1] - 0.005])));
    mbA(b, MT.paint, K.ext(sh, LB, 0.003));
    mbA(b, MT.paint, K.rbox(0.1, 0.12, LB * 0.96, 0.02).translate(-0.33, MH * 0.32, 0)); mbA(b, MT.paint, K.rbox(0.08, 0.1, LB * 0.9, 0.02).translate(-0.3, MH * 0.86, 0));
    for (const z of [-1.6, -0.7, 0.7, 1.6].map((v) => (v * LB) / 4.88)) mbA(b, MT.paint, K.box(0.14, MH * 0.8, 0.03).translate(-0.27, MH * 0.52, z));
    mbA(b, MT.chrome, K.cyl(0.035, 0.035, LB * 0.9, 12).rotateX(Math.PI / 2).translate(-0.38, MH * 0.86, 0));
    for (const s of [-1, 1]) mbA(b, MT.paint, K.box(0.2, MH * 0.96, 0.03).translate(-0.2, MH * 0.5, s * (LB / 2 - 0.015)));
  });
  add("edge", (b) => { mbA(b, MT.steel, K.box(0.03, 0.16, LB * 0.86).translate(-0.07, 0.1, 0)); if (K.hi) for (let i = 0; i < 16; i++) mbA(b, MT.dark, K.cylX(0.016, 0.02, 6).translate(-0.05, 0.12,
      -LB * 0.41 + (i * LB * 0.82) / 15)); });
  for (const [k, s] of [["eb1", 1], ["eb2", -1]]) add(k, (b) => { mbA(b, MT.steel, K.box(0.04, 0.22, LB * 0.07).translate(-0.07, 0.12, s * (LB / 2 - LB * 0.035)));
    mbA(b, MT.dark, K.cylX(0.018, 0.02, 6).translate(-0.05, 0.16, s * (LB / 2 - LB * 0.035))); });
  const YK = [G.CX - 0.28, G.CY + 0.2];
  add("lc1", (b) => hcylF(K, MT, b, [G.XS, G.YS, 0.56], [YK[0], YK[1], 1.0], 0.075, { e: 0.5 }));
  add("lc2", (b) => hcylF(K, MT, b, [G.XS, G.YS, -0.56], [YK[0], YK[1], -1.0], 0.075, { e: 0.5 }));
  add("csc", (b) => hcylF(K, MT, b, [G.XS + 0.05, G.YS - 0.22, -0.55], [YK[0] + 0.1, YK[1] - 0.02, 0.72], 0.06, { e: 0.5 }));
  add("ssc", (b) => hcylF(K, MT, b, G.mb([-0.42, MH * 0.98, -0.1]), G.mb([-0.42, MH * 0.98, LB * 0.3]), 0.055, { e: 0.55 }));
  add("tip", (b) => hcylF(K, MT, b, G.mb([-0.55, G.CY - 0.05, 0.42]), G.mb([-0.34, MH * 0.9, 0.42]), 0.05, { e: 0.5 }));
  // сэтэрч
  const RX0 = H.x0 - 0.1, RB = RX0 - 0.62, rz = S.rz;
  add("rip", (b) => {
    b.add(MT.paint2, K.rbox(0.12, 1.1, 0.95, 0.02).translate(RX0 + 0.02, 1.0, 0));
    for (const s of [-1, 1]) { b.add(MT.frame, K.rodG([RX0, 1.18, s * 0.42], [RB + 0.1, 0.98, s * 0.42], 0.06, 0.06, 10)); b.add(MT.frame, K.rodG([RX0, 0.6, s * 0.42], [RB + 0.1, 0.64, s * 0.42], 0.06, 0.06, 10)); }
    b.add(MT.frame, K.rbox(0.28, 0.36, 2 * rz, 0.03).translate(RB, 0.8, 0)); b.add(MT.paint2, K.box(0.3, 0.05, 2 * rz + 0.04).translate(RB, 0.99, 0));
  });
  add("rc", (b) => { for (const s of [-1, 1]) hcylF(K, MT, b, [RX0 - 0.02, 1.48, s * 0.24], [RB + 0.06, 1.0, s * 0.24], 0.065, { e: 0.55 }); }, { sys: "hyd" });
  const NS = S.shanks, sz = NS === 3 ? [0, 0.66, -0.66] : [0, 0.4, -0.4, 0.8, -0.8], shS = NS === 3 ? 1 : 0.78;
  G.shz = sz;
  sz.forEach((z, i) => add("sh" + (i + 1), (b) => {
    const w = 0.07 * shS, pts = [[RB + 0.02, 1.05], [RB + 0.02, 0.5], [RB + 0.1, 0.22], [RB + 0.26, 0.08]];
    for (let j = 0; j + 1 < pts.length; j++) b.add(MT.dark, K.beam(pts[j], pts[j + 1], w, 0.16 * shS, z, 0.01));
    b.add(MT.steel, K.beam([RB + 0.22, 0.1], [RB + 0.42 * shS + 0.06, 0.03], w * 1.1, 0.07, z, 0.01)); b.add(MT.steel, K.cylZ(0.03, w + 0.06, 8).translate(RB + 0.02, 0.88, z));
  }));
  // гидравлик
  add("pump", (b) => hpumpF(K, MT, b, [TXB.x0 + 0.25, TXB.y - 0.2, 0.46], 0.09, 2), { sys: "hyd" });
  add("htank", (b) => { boxTankF(K, MT, b, { x: (CB.x0 + CB.x1) / 2 - 0.2, y: 1.0, z: 0.66, l: 0.9, h: 0.62, w: 0.46, m: MT.paint, cap: [(CB.x0 + CB.x1) / 2 - 0.4, 0.66] });
    b.add(MT.glass, K.box(0.08, 0.28, 0.012).translate((CB.x0 + CB.x1) / 2, 1.0, 0.895)); }, { sys: "hyd" });
  const VB = [AX, 1.75 * S.k];
  G.VB = VB;
  add("valve", (b) => { valveF(K, MT, b, { x: VB[0], y: VB[1], z: 0, n: 8, ax: "z" }); b.add(MT.paint2, K.box(0.2, VB[1] - 1.5, 0.3).translate(VB[0], (VB[1] + 1.5) / 2 - 0.05, 0)); }, { sys: "hyd" });
  add("hose", (b) => {
    tubeF(K, MT.hose, b, [[TXB.x0 + 0.25, TXB.y - 0.06, 0.46], [TXB.x1, 1.05, 0.45], [-0.6, 1.1, 0.42], [AX - 0.1, 1.3, 0.2], [VB[0] - 0.1, VB[1] - 0.05, 0.25]], 0.028);
    for (const s of [-1, 1]) tubeF(K, MT.hose, b, [[VB[0] + 0.12, VB[1], s * 0.2], [G.XS - 0.3, G.fy(G.XS - 0.3) + fh / 2 + 0.05, s * 0.3], [G.XS - 0.05, G.YS + 0.12, s * 0.5]], 0.02);
    tubeF(K, MT.hose, b, [[VB[0] + 0.12, VB[1] - 0.05, 0], [G.XS + 0.4, G.fy(G.XS + 0.4) - fh / 2 - 0.02, 0.15], [G.CX + G.S.CR * 0.72, G.CY + 0.4, 0.3]], 0.02);
    tubeF(K, MT.hose, b, [[TXB.x0 + 0.2, TXB.y - 0.3, 0.4], [H.x0 + 0.3, 0.98, 0.35], [RX0 + 0.05, 1.45, 0.24]], 0.024);
  }, { sys: "hyd" });
  // --- цахилгаан
  add("bat", (b) => batF(K, MT, b, { x: CB.x0 + 0.75, y: 0.6, z: -0.72, n: 2, ax: "x" }), { sys: "ele" });
  add("msw", (b) => mswF(K, MT, b, [CB.x0 + 0.42, 1.12, -0.62], [0, -1]), { sys: "ele" });
  add("harn", (b) => { harnF(K, MT, b, [[CB.x0 + 0.75, 0.95, -0.72], [CB.x0 + 0.42, 1.05, -0.55], [CB.x0 - 0.05, 1.5, -0.3], [CB.x0 - 0.05, H.yF + 0.15, -0.3]]);
    harnF(K, MT, b, [[CB.x0 - 0.05, 1.5, -0.3], [E.x1, E.y + 0.45, -0.38], [E.x0, E.y + 0.45, -0.38], [H.x0 + 0.1, H.yR - 0.2, -0.45]]);
    harnF(K, MT, b, [[CB.x1 - 0.2, CB.y0, -0.3], [AX + 0.2, 1.5, -0.25], [G.XS, G.fy(G.XS) + fh / 2 + 0.03, -0.22], [FX - 0.4, G.fy(FX - 0.4) + fh / 2 + 0.03, -0.2], [FX + 0.4, G.fy(FX + 0.4), -0.25]], 0.016); },
  { sys: "ele" });
  add("ecu", (b) => ecuF(K, MT, b, [CB.x0 - 0.04, H.yF + 0.26, -0.35], [-1, 0]), { sys: "ele" });
  add("fuse", (b) => { b.add(MT.black, K.rbox(0.06, 0.28, 0.24, 0.02).translate(CB.x0 - 0.04, H.yF + 0.26, 0.05)); b.add(MT.grey, K.box(0.02, 0.24, 0.2).translate(CB.x0 - 0.075, H.yF + 0.26, 0.05)); },
    { sys: "ele" });
  add("alt", (b) => altF(K, MT, b, [E.x0 + 0.12, E.y + 0.18, -0.4], 0.1), { sys: "ele", att: "eng" });
  add("st", (b) => starterF(K, MT, b, [E.x1 - 0.3, E.y - 0.3, -0.42], 0.075), { sys: "ele", att: "eng" });
  for (const [k, s] of [["lt1", 1], ["lt2", -1]]) add(k, (b) => lightF(K, MT, b, [CB.x1 + 0.12, CB.y1 - 0.12, s * (CB.z - 0.18)], [1, 0], 0.9), { sys: "ele", att: "cab" });
  for (const [k, s] of [["lt3", 1], ["lt4", -1]]) add(k, (b) => lightF(K, MT, b, [H.x0 - 0.07, H.yR - 0.16, s * (H.z - 0.14)], [-1, 0], 0.9), { sys: "ele", att: "hood" });
  add("bcn", (b) => beaconF(K, MT, b, [(CB.x0 + CB.x1) / 2 + 0.3, CB.y1 + 0.14, 0]), { sys: "ele", att: "cab" });
  add("cam", (b) => camF(K, MT, b, [H.x0 - 0.06, H.yR - 0.02, 0], [-1, 0]), { sys: "ele", att: "hood" });
  add("horn", (b) => { b.add(MT.black, K.rbox(0.14, 0.12, 0.1, 0.02).translate(FX + 0.74, G.FP[3][1] - 0.05, 0.3)); b.add(MT.black, K.cylX(0.045, 0.05, 12).translate(FX + 0.83, G.FP[3][1] - 0.05, 0.3)); },
    { sys: "ele", att: "ffr" });
  add("ant", (b) => antF(K, MT, b, [CB.x0 + 0.35, CB.y1 + 0.14, -(CB.z - 0.2)], 0.6), { sys: "ele", att: "cab" });
  add("sens", (b) => { const p = [G.CX - 0.28, G.CY + 0.3, -0.62]; b.add(MT.rail, K.rbox(0.16, 0.12, 0.12, 0.02).translate(p[0], p[1], p[2])); b.add(MT.black, K.box(0.04, 0.04, 0.1).translate(p[0] + 0.1, p[1], p[2])); },
    { sys: "ele", att: "ffr" });
  // --- бүхээг ба гадна тоноглол
  add("cab", (b) => cabF(K, MT, b, { x0: CB.x0, x1: CB.x1, z0: -CB.z, z1: CB.z, y0: CB.y0, y1: CB.y1, sill: 0.32, door: -1 }));
  add("seat", (b) => seatF(K, MT, b, [CB.x0 + 0.62, CB.y0 + 0.5, 0], 1), { att: "cab" });
  add("cons", (b) => { consoleF(K, MT, b, [CB.x0 + 1.15, CB.y0 + 0.92, 0], 1); for (const s of [-1, 1]) { b.add(MT.plast, K.rbox(0.36, 0.5, 0.18, 0.03).translate(CB.x0 + 0.72, CB.y0 + 0.3, s * 0.38));
    for (let i = 0; i < 3; i++) b.add(MT.black, K.cyl(0.015, 0.015, 0.14, 8).translate(CB.x0 + 0.65 + i * 0.08, CB.y0 + 0.62, s * 0.38)); } }, { att: "cab" });
  add("door", (b) => { const z = -CB.z - 0.025, x0 = CB.x1 - 0.8, x1 = CB.x1 - 0.14; for (const y of [CB.y0 + 0.08, CB.y1 - 0.12]) b.add(MT.paint, K.box(x1 - x0, 0.06, 0.03).translate((x0 + x1) / 2, y, z));
    for (const x of [x0, x1]) b.add(MT.paint, K.box(0.06, CB.y1 - CB.y0 - 0.2, 0.03).translate(x, (CB.y0 + CB.y1) / 2 - 0.02, z)); b.add(MT.steel, K.box(0.14, 0.03, 0.04).translate(x0 + 0.12, CB.y0 + 0.9, z - 0.02)); },
    { att: "cab" });
  add("ac", (b) => acF(K, MT, b, [CB.x0 + 0.5, CB.y1 + 0.14, 0], 0.6, 0.62), { att: "cab" });
  add("wip", (b) => { b.add(MT.black, K.box(0.02, 0.62, 0.025).rotateX(0.55).translate(CB.x1 + 0.025, CB.y0 + 1.2, 0.2)); b.add(MT.black, K.cylX(0.04, 0.06, 10).translate(CB.x1 + 0.03, CB.y0 + 0.9, 0.35)); },
    { att: "cab" });
  for (const [k, s] of [["mir1", -1], ["mir2", 1]]) add(k, (b) => { b.add(MT.black, K.rodG([CB.x1, CB.y1 - 0.4, s * CB.z], [CB.x1 + 0.18, CB.y1 - 0.25, s * (CB.z + 0.28)], 0.016, 0.016, 8));
    b.add(MT.black, K.rbox(0.05, 0.3, 0.2, 0.02).translate(CB.x1 + 0.18, CB.y1 - 0.25, s * (CB.z + 0.3))); b.add(MT.chrome, K.box(0.01, 0.26, 0.16).translate(CB.x1 + 0.15, CB.y1 - 0.25, s * (CB.z + 0.3))); });
  const LX = CB.x1 - 0.12;
  add("lad", (b) => { ladderF(K, MT, b, [LX, 0.38, -(CB.z + 0.5)], [LX, CB.y0 - 0.04, -(CB.z + 0.06)], [0.17, 0, 0], MT.paint2); });
  add("rail", (b) => { for (const x of [LX - 0.22, LX + 0.22]) b.add(MT.rail, K.rodG([x, CB.y0 + 0.1, -(CB.z + 0.08)], [x, CB.y0 + 1.1, -(CB.z + 0.08)], 0.02, 0.02, 8));
    b.add(MT.rail, K.rodG([CB.x1 - 0.9, CB.y0 + 0.95, -(CB.z + 0.07)], [CB.x1 - 0.2, CB.y0 + 0.95, -(CB.z + 0.07)], 0.018, 0.018, 8));
    for (const x of [CB.x1 - 0.9, CB.x1 - 0.2]) b.add(MT.rail, K.box(0.03, 0.03, 0.08).translate(x, CB.y0 + 0.95, -(CB.z + 0.035))); });
  add("ext", (b) => extF(K, MT, b, [G.TXS[0] - 0.4, 2 * R + 0.16, -S.TZ], 0.45));
  add("fend", (b) => { for (const s of [-1, 1]) { const x0 = G.TXS[1] - R * 0.92, x1 = G.TXS[0] + R * 0.92, y = 2 * R + 0.12, z = s * S.TZ;
    b.add(MT.paint, K.rbox(x1 - x0 - 0.4, 0.04, S.W + 0.16, 0.015).translate((x0 + x1) / 2, y, z));
    b.add(MT.paint, K.beam([x0 + 0.2, y], [x0 - 0.1, y - 0.45], S.W + 0.16, 0.04, z, 0.015)); b.add(MT.paint, K.beam([x1 - 0.2, y], [x1 + 0.1, y - 0.45], S.W + 0.16, 0.04, z, 0.015));
    b.add(MT.paint2, K.box(0.08, y - R - 0.1, 0.08).translate((x0 + x1) / 2, (y + R + 0.1) / 2, s * (G.tz + 0.12))); } });
  add("front", (b) => {
    const nx = G.FP[3][0] + 0.25, ny = G.FP[3][1];
    if (S.front === "blade") {
      const bx = FX + 1.05, bw = 1.3, bh = 0.78, prof = [[0.06, 0.02], [0.0, bh * 0.2], [-0.07, bh * 0.55], [-0.04, bh * 0.85], [0.03, bh]];
      const sh = K.shape(prof.map((p) => [p[0], p[1]]).concat(prof.slice().reverse().map((p) => [p[0] - 0.035, p[1]])));
      b.add(MT.paint, K.ext(sh, 2 * bw, 0.003).translate(bx, 0.05, 0)); b.add(MT.steel, K.box(0.03, 0.12, 2 * bw - 0.1).translate(bx + 0.04, 0.1, 0));
      for (const s of [-1, 1]) { b.add(MT.paint, K.box(0.2, bh * 0.9, 0.03).translate(bx - 0.12, 0.05 + bh * 0.45, s * (bw - 0.02)));
        b.add(MT.frame, K.rodG([nx - 0.15, ny - 0.3, s * 0.3], [bx - 0.12, 0.42, s * 0.55], 0.06, 0.06, 10)); }
      hcylF(K, MT, b, [nx - 0.05, ny + 0.12, 0], [bx - 0.14, 0.62, 0], 0.06, { e: 0.55 });
    } else {
      b.add(MT.paint2, K.rbox(0.42, 0.62, 1.5, 0.05).translate(nx + 0.24, ny - 0.12, 0)); b.add(MT.paint2, K.box(0.08, 0.5, 0.4).translate(nx + 0.02, ny - 0.1, 0));
      for (const s of [-1, 1]) b.add(MT.steel, K.cylZ(0.04, 0.06, 10).translate(nx + 0.46, ny + 0.08, s * 0.5));
      b.add(MT.dark, K.box(0.02, 0.36, 1.3).translate(nx + 0.46, ny - 0.15, 0));
    }
  }, { att: "ffr" });
  // урд рамтай хамт хөдлөх тоноглол
  for (const k of ["dbar", "circ", "cdrv", "mb", "edge", "eb1", "eb2", "lc1", "lc2", "csc", "ssc", "tip", "valve"]) CP[k].att = "ffr";
  return CP;
}

/* ======================= эд анги ба ажлын байр ======================= */
function scopes(c, G) {
  const { PR } = c, S = G.S, R = S.R, FX = S.FX, TX = S.TX, CB = S.cab, H = S.hood, k = S.k;
  const AREA = { x: [-7, 7], z: [2.4, 9] };
  const tread = (o) => num("tread", "Хээний гүн", "мм", 34, [12, null], null, "Хээний гүн хэмжигч", AS({ d: 0, repN: "Шин солих" }, o));
  const press = num("p", "Хийн даралт", "кПа", 300, [280, 330], [240, 360], "Манометр", { on: "build", d: 0, fixN: "Даралт тохируулах" });
  const fwP = (i) => pt("fw" + i, "Урд дугуй", "переднее колесо",
    `${S.tire} ангиллын радиал шин ба обод: урд гүүрний эргэх тэнхлэгт суурилж жолоодно, хазайлтаар (lean) хутганы хажуугийн түлхэлтийг тэсвэрлэнэ. ` +
    "Хээ, даралтыг шалгана.", { cls: "fw", crit: true, dep: ["fax"], dir: [0.2, 0, i === 1 ? 1.8 : -1.8],
      tool: { s: "Дугуй зөөгч, гайк эргүүлэгч", b: "Дугуй зөөгч, момент түлхүүр" }, fit: "Гайкыг нормын моментоор загалмай дарааллаар чангална", checks: [tread(), press] });
  const twP = (i, dep, ch) => pt("tw" + i, "Тандем дугуй", "колесо балансира",
    "Тэнцүүлэгч хайрцгийн гол дээр суусан хойд дугуй: тандем хайрцаг дугуйг газрын тэгш бус байдлыг дагуулж, зүтгэлтийг тогтвортой барина.",
    { cls: "tw", crit: true, dep, dir: [i % 2 ? 0.4 : -0.4, 0, i <= 2 ? 1.8 : -1.8], tool: { s: "Дугуй зөөгч, гайк эргүүлэгч", b: "Дугуй зөөгч, момент түлхүүр" },
      fit: "Гайкыг нормын моментоор загалмай дарааллаар чангална", checks: ch });
  const A_ = [
    pt("frame", "Хойд рам ба суурилуулсан угсралтууд", "задняя рама с агрегатами", "Хөдөлгүүр, хайрцаг, бүхээг, тандем гүүр суух хойд рам. Хугалагдах нугасны хүзүү, гагнаасны ан цавыг шалгана.",
      { fixed: true, checks: [ndt("crack", "Нугасны хүзүү, рамын гагнаас (НК)", "Соронзон нунтгийн НК")] }),
    opr("chock", "Дугуйд хаалт тавьж, зогсоолын тоормос татах", "Хаалтыг авах", "Машиныг тэгш талбайд зогсоож, хутга ба сэтэрчийг газарт буулгаад зогсоолын тоормос татна; дугуйн урд, хойно хаалт тавина.",
      { dep: ["lock"], tool: "Дугуйн хаалт" }),
    opr("lock", "Нугасны түгжих баарыг суулгах", "Түгжих баарыг авч, байрлалд нь бэхлэх",
        "Урд, хойд рамыг холбох түгжих баар нь засварын үед машин гэнэт хугарч хавчихаас сэргийлнэ — хугалагдах машины хамгийн чухал аюулгүй ажилбар.",
      { dep: ["jack"], tool: "Түгжих баар, шплинт" }),
    opr("jack", "Рамыг домкратаар өргөж, тулгуурт суулгах", "Тулгуураас буулгах", "Урд рам ба хойд рамыг даацад тохирсон домкратаар өргөж, баталгаат тулгуур дээр суулгана; зөвхөн домкратад тулгаж ажиллахыг хориглоно.",
      { dep: ["fw1", "fw2", "tw1", "tw2", "tw3", "tw4"], tool: "Гидравлик домкрат, тулгуур (≥ 20 т)" }),
    fwP(1), fwP(2),
    twP(1, ["td1"], [tread()]), twP(2, ["td1"], [tread()]), twP(3, ["td2"], [tread()]), twP(4, ["td2"], [tread()]),
    pt("fax", "Урд гүүр ба эргэх тэнхлэг", "передний мост с поворотными цапфами",
        "Урд рамын хамарт голоороо савлах гүүр, эргэх тэнхлэг (king pin), дугуйн хазайлтын нугас. Эргэх тэнхлэгийн люфт, савлах голын втулкийг шалгана.",
      { crit: true, dep: ["ffr"], dir: [0.9, -0.2, 0], tool: { s: "Тусгай тэрэг, домкрат", b: "Тусгай тэрэг" },
        checks: [num("kp", "Эргэх тэнхлэгийн (king pin) люфт", "мм", 0.3, [0, 0.8], null, "Индикатор", { d: 1, repN: "Втулка солих" }),
          num("osc", "Савлах голын втулкийн завсар", "мм", 0.5, [0, 1.2], null, "Щуп", { d: 1, repN: "Втулка солих" })] }),
    ...[1, 2].map((i) => pt("stc" + i, "Жолооны цилиндр", "цилиндр рулевого управления", "Урд гүүрээс эргэх тэнхлэгийн хөшүүрэгт холбогдсон цилиндр: урд дугуйг эргүүлнэ. Нүдний люфт, штокийн гэмтэл, гоожилтыг шалгана.",
      { cls: "stc", crit: true, dep: ["fax"], dir: [-0.5, 0.2, i === 1 ? 0.6 : -0.6], checks: [go("play", "Нүдний люфт, шток, гоожилт", "Нүдэн үзлэг", { fix: true, fixN: "Втулка, битүүмжлэгч солих" })] })),
    pt("tie", "Хөндлөн татуурга", "поперечная рулевая тяга", "Хоёр эргэх тэнхлэгийг холбож, урд дугуйнуудыг зэрэгцээ эргүүлнэ. Нийлэлт (toe-in) ба бөмбөлөг холбоосын люфтийг хэмжинэ.",
      { crit: true, dep: ["fax"], dir: [-0.7, -0.2, 0], checks: [num("toe", "Нийлэлт (toe-in)", "мм", 3, [1, 6], [-2, 10], "Нийлэлт хэмжигч", { d: 0, fixN: "Татуургыг тохируулах" })] }),
    pt("lean", "Дугуйн хазайлтын цилиндр", "цилиндр наклона колёс", "Урд дугуйнуудыг хажуу тийш хазайлгаж (wheel lean) хутганы хажуугийн түлхэлтийг эсэргүүцэн, эргэлтийн радиусыг багасгана.",
      { dep: ["fax", "lbar"], dir: [0.3, 0.7, 0], checks: [go("leak", "Шток, битүүмжлэл, гоожилт", "Нүдэн үзлэг", { fix: true, fixN: "Битүүмжлэгч солих" })] }),
    pt("lbar", "Хазайлтын холбох баар", "тяга наклона колёс", "Хоёр эргэх тэнхлэгийн дээд хөшүүргийг холбож, дугуйнуудыг зэрэг хазайлгана. Нугасны элэгдлийг шалгана.",
      { dep: ["fax"], dir: [0.6, 0.9, 0], checks: [num("play", "Нугасны люфт", "мм", 0.4, [0, 1], null, "Индикатор", { d: 1, repN: "Холбоос солих" })] }),
    pt("ffr", "Урд рам (дам нуруу) ба тоноглол", "передняя рама (хобот) с навесным оборудованием",
        "Хайрцаг огтлолтой урд рам: хутга, цагираг, татах хүрээ, өргөх бүлгийг даана. Нугаснаас салгахад бүхэлд нь краноор өргөнө.",
      { dir: [1.6, 0.6, 0], tool: { s: "Кран, 2 салаа дүүжлүүр", b: "Кран, чиглүүлэх шон" },
        checks: [ndt("crack", "Рамын гагнаас, эмээлийн бэхэлгээ (НК)", "Соронзон нунтгийн НК")] }),
    pt("apin", "Хугалагдах нугасны гол ба холхивч", "шкворень и подшипники шарнира сочленения", "Урд, хойд рамыг холбох босоо гол ба конус холхивч: машин хугарч эргэнэ. Холхивчийн завсар, голын элэгдлийг хэмжинэ.",
      { crit: true, dep: ["ffr"], dir: [0, 1.4, 0], checks: [num("gap", "Холхивчийн тэнхлэгийн завсар", "мм", 0.15, [0, 0.35], [0, 0.6], "Индикатор", { d: 2, fixN: "Жийргээр тохируулах" })] }),
    ...[1, 2].map((i) => pt("ac" + i, "Хугалах цилиндр", "цилиндр сочленения рамы", "Нугасны хоёр талын цилиндр: урд рамыг хойд рамтай харьцуулан ±20° орчим хугалж эргэлтийн радиусыг багасгана.",
      { cls: "ac", dep: ["apin"], dir: [0, 0.3, i === 1 ? 1.2 : -1.2], checks: [go("leak", "Нүдний люфт, шток, гоожилт", "Нүдэн үзлэг", { fix: true, fixN: "Битүүмжлэгч солих" })] })),
    ...[1, 2].map((i) => pt("td" + i, "Тэнцүүлэгч (тандем) хайрцаг", "балансир (тандем)",
        "Хойд гүүрний захын редуктороос гинжээр хоёр дугуйг хөтлөх савлах хайрцаг; доторх тос гинжийг тосолно. Савлах холхивчийн завсрыг шалгана.",
      { cls: "td", dir: [0, 0.2, i === 1 ? 1.2 : -1.2], tool: { s: "Тусгай тэрэг, кран", b: "Тусгай тэрэг, кран" },
        checks: [num("gap", "Савлах холхивчийн завсар", "мм", 0.3, [0, 0.8], null, "Индикатор", { d: 1, repN: "Холхивч солих" })] })),
  ];
  const B_ = [
    pt("frame", "Хойд рам (хөдөлгүүрийн тасалгаа)", "задняя рама, моторный отсек", "Хөдөлгүүр, радиатор, түлшний сав суух хойд рамын хэсэг. Тулгуурын кронштейн, гагнаасыг шалгана.",
      { fixed: true, checks: [go("mnt", "Тулгуурын кронштейн, гагнаас", "Нүдэн үзлэг", { fix: true, fixN: "Гагнах" })] }),
    LIB.eloto({ dep: ["hood", "grille", "exh", "fuel", "ff", "af"] }), LIB.drain({ dep: ["rad", "eng", "cac"] }), LIB.hook({ dep: ["eng"] }),
    LIB.hood({ n: "Хөдөлгүүрийн бүрхүүл (капот)", dep: ["eng", "tc", "shroud", "intake"], dir: [0, 1.4, 0] }), LIB.grille({ n: "Арын хамгаалалтын тор", dep: ["rad", "cac"], dir: [-1.2, 0, 0] }),
    LIB.rad({ dir: [-1.0, 0.8, 0] }), LIB.cac({ dir: [-1.1, 1.3, 0] }), LIB.fan({ dep: ["eng"], dir: [-0.6, 0.5, 0] }), LIB.shroud({ dep: ["fan", "rad"], dir: [-0.8, 1.1, 0] }),
    LIB.eng({ dep: ["mount"], dir: [0, 2.0, 0], info: `Шугаман 6 цилиндртэй, турбо-цэнэглэгчтэй дизель (≈ ${S.P} кВт ангилал): хурдны хайрцаг, гидравлик насосыг хөтөлнө. Шахалт, тосны шинжилгээ хийнэ.` }),
    LIB.mount({ dir: [0, 0.4, 0] }), LIB.tc({ dep: ["eng"], dir: [0, 0.9, 0.9] }),
    LIB.af({ dir: [0, 1.0, 0.5] }), LIB.intake({ dep: ["af", "tc"], dir: [0, 1.2, 0.6] }), LIB.exh({ dep: ["tc"], dir: [0, 1.4, -0.7] }),
    LIB.fuel({ dir: [-0.9, -0.1, 0] }), LIB.ff({ dep: ["eng"], dir: [0, 0.2, -1.0] }),
  ];
  const C_ = [
    pt("frame", "Хойд рам ба гүүрний их бие", "задняя рама и картер моста", "Дамжуулгын эд анги суух хойд рам, хойд гүүрний их бие ба тэнцүүлэгч хайрцаг. Хайрцгийн тулгуур, гүүрний бэхэлгээг шалгана.",
      { fixed: true, checks: [go("mnt", "Хайрцгийн тулгуур, гүүрний бэхэлгээ", "Нүдэн үзлэг", { fix: true, fixN: "Боолт чангалах" })] }),
    opr("tloto", "Дугуйд хаалт тавьж, гол таслуурыг таслах", "Хаалтыг авч, тэжээл өгөх",
        "Дамжуулгыг салгахад машин өнхрөх эрсдэлтэй: хутгыг газарт буулгаж, дугуйд хаалт тавиад гол таслуурыг цоожилно. Угсарсны дараа шилжилтийг шалгана.",
      { dep: ["s1", "tcv", "pbrk", "tw1", "tw2", "tw3", "tw4"], tool: "Дугуйн хаалт, цоож, пайз", fixN: "Тохируулах", checks: [go("shift", "Хурдны шилжилт, гоожилт", "Оношилгооны төхөөрөмж",
          { on: "build", fix: true })] }),
    opr("tdrain", "Хайрцаг, тэнцүүлэгч хайрцгийн тос юүлэх", "Тос дүүргэж, түвшинг шалгах", "Хурдны хайрцаг, гүүр, тандем хайрцгийн тосыг тавиур саванд юүлж, соронзон таглааны металл үртсийг шалгана.",
      { dep: ["tx", "ch1", "ch2", "diff"], tool: "Юүлэх тавиур сав" }),
    opr("thook", "Кран, дүүжлүүр холбох", "Дүүжлүүрийг салгах", "Хурдны хайрцгийг краноор, тэнцвэржүүлэх траверсаар өргөнө; ачааны доор зогсохгүй.", { dep: ["tx"], tool: "Кран, траверс" }),
    pt("s1", "Оролтын холбоос (уян муфт)", "входная упругая муфта", "Хөдөлгүүрийн нисдэг дугуйг хурдны хайрцгийн оролтын голтой холбож чичиргээг сааруулна. Резин элементийн хагарлыг шалгана.",
      { dep: ["tx"], dir: [0.4, 0.6, 1.0], checks: [go("el", "Резин элемент, боолт", "Нүдэн үзлэг", { fix: true, fixN: "Элемент солих" })] }),
    pt("tx", "Хурдны хайрцаг (powershift)", "коробка передач powershift",
        "Планетар/босоо голтой, гидравлик муфтаар ачаалалтай үед шилждэг хайрцаг: 8 урагш, 6 ухрах шат (ангиллын сургалтын утга). Муфтын даралтыг хэмжинэ.",
      { dir: [0, 0.6, 1.9], tool: { s: "Кран, траверс", b: "Кран, чиглүүлэх шон" }, checks: [num("cp", "Муфтын даралт", "кПа", 2300, [2100, 2500], [1800, 2700], "Манометр", { d: 0, fixN: "Хавхлага тохируулах" }),
        go("oil", "Тосны шинжилгээ (металл хольц)", "Лабораторийн шинжилгээ", { fix: true, fixN: "Тос, шүүлтүүр солих" })] }),
    pt("tcv", "Хайрцгийн удирдлагын хавхлага", "блок управления коробкой", "Муфтуудыг соленоидоор удирдах хавхлагын блок. Соленоидын эсэргүүцэл, холбогчийг шалгана.",
      { sys: "hyd", dep: ["tx"], dir: [0, 1.0, 0.4], checks: [num("r", "Соленоидын эсэргүүцэл", "Ом", 8.5, [7, 10], null, "Мультиметр", { d: 1, repN: "Соленоид солих" })] }),
    pt("pbrk", "Зогсоолын тоормос", "стояночный тормоз", "Хайрцгийн гаралтын голд суусан пүршин үйлчилгээт дискэн тоормос; налуу дээр машиныг барина.",
      { crit: true, dep: ["tx"], dir: [0.6, 0.3, 0.8], checks: [num("pad", "Наалтын зузаан", "мм", 9, [5, null], null, "Штангенциркуль", { d: 1, repN: "Наалт солих" })] }),
    pt("diff", "Дифференциал (түгжигддэг)", "дифференциал с блокировкой", "Гол араа ба түгжигддэг дифференциал: гулгамтгай замд хоёр талын тандемийг зэрэг хөтлөнө. Араан завсарыг хэмжинэ.",
      { dir: [0, -0.2, 1.6], tool: { s: "Тусгай тэрэг", b: "Тусгай тэрэг" }, checks: [num("bl", "Гол арааны завсар", "мм", 0.3, [0.2, 0.45], [0.12, 0.6], "Индикатор", { d: 2, fixN: "Завсар тохируулах" })] }),
    ...[1, 2].map((i) => pt("fd" + i, "Захын (планетар) редуктор", "бортовой планетарный редуктор",
        "Дифференциалаас тандем хайрцгийн хөтлөх од руу моментыг бууруулж дамжуулна. Шүдний элэгдэл, холхивчийн завсрыг шалгана.",
      { cls: "fd", dep: ["diff"], dir: [0, 0.5, i === 1 ? 1.1 : -1.1], checks: [num("tooth", "Арааны шүдний элэгдэл", "мм", 0.2, [0, 0.5], null, "Шүдний хэмжигч", { d: 1, repN: "Араа солих" })] })),
    ...[1, 2].map((i) => pt("ch" + i, "Тандем хөтлөгч гинж ба од", "приводные цепи и звёздочки балансира",
        "Тэнцүүлэгч хайрцаг доторх хоёр гинж: захын редукторын одноос урд, хойд дугуйн одыг хөтөлнө. Гинжний суналтыг хэмжинэ.",
      { cls: "ch", dep: ["fd" + i], dir: [0, 0.9, i === 1 ? 0.9 : -0.9], checks: [num("el", "Гинжний суналт", "%", 1.2, [0, 2.5], [0, 3], "Хэмжих тууз (10 алхам)", { d: 1, repN: "Гинж солих" })] })),
    ...[1, 2, 3, 4].map((i) => pt("brk" + i, "Нойтон дисктэй тоормос", "многодисковый тормоз в масляной ванне", "Тандем дугуй бүрийн голд суусан, тосонд ажилладаг дискэн тоормос. Дискний багцын зузааныг хэмжинэ.",
      { cls: "brk", crit: true, dep: [i <= 2 ? "ch1" : "ch2"], dir: [i % 2 ? 0.3 : -0.3, 0.6, i <= 2 ? 1.2 : -1.2],
        checks: [num("disc", "Дискний багцын зузаан", "мм", 36, [32, null], null, "Штангенциркуль", { d: 1, repN: "Диск солих" })] })),
    twP(1, ["brk1"], [go("nut", "Гайк, шпилька, обод", "Нүдэн үзлэг", { fix: true, fixN: "Шпилька солих" })]), twP(2, ["brk2"], [go("nut", "Гайк, шпилька, обод", "Нүдэн үзлэг", { fix: true, fixN: "Шпилька солих" })]),
    twP(3, ["brk3"], [go("nut", "Гайк, шпилька, обод", "Нүдэн үзлэг", { fix: true, fixN: "Шпилька солих" })]), twP(4, ["brk4"], [go("nut", "Гайк, шпилька, обод", "Нүдэн үзлэг", { fix: true, fixN: "Шпилька солих" })]),
  ];
  const shP = G.shz.map((z, i) => pt("sh" + (i + 1), S.shanks === 3 ? "Сэтэрчийн шүд" : "Сэтэрчийн (скарификатор) шүд", "зуб рыхлителя",
    "Хатуу хөрс, мөсөн давхарга, хуучин хучилтыг сэтлэх шүд ба солигддог хошуу. Хошууны элэгдлийг хэмжиж, сэлгэн эргүүлнэ.",
    { cls: "sh", dep: ["rip"], dir: [-0.6, -0.1, z * 1.2 + (z === 0 ? 0.4 : 0)], checks: [num("tip", "Хошууны урт (элэгдэл)", "мм", 180, [110, null], null, "Хэмжих тууз", { d: 0, repN: "Хошуу солих" })] }));
  const D_ = [
    pt("frame", "Урд, хойд рам (тоноглолын суурь)", "рамы машины", "Ажлын тоноглол бэхлэгдэх урд рамын эмээл, бөмбөлөг холбоос ба хойд рамын сэтэрчийн кронштейн. Бөмбөлөг холбоосын элэгдлийг шалгана.",
      { fixed: true, checks: [num("ball", "Татах хүрээний бөмбөлөг холбоосын люфт", "мм", 0.6, [0, 1.5], null, "Индикатор", { d: 1, fixN: "Жийрэг хасах" })] }),
    opr("lower", "Хутгыг газарт буулгаж, татах хүрээг тулгуурт тавих", "Тулгуурыг авч, хутгыг өргөх",
        "Ажлын тоноглолыг салгахаас өмнө хутгыг газарт тулгаж, татах хүрээг баталгаат тулгуур дээр тавина — цилиндр салгахад унахгүй.",
      { dep: ["rblk"], tool: "Тулгуур (2)" }),
    opr("rblk", "Сэтэрчийг газарт буулгаж, тулгуураар бэхлэх", "Тулгуурыг авах", "Сэтэрчийг газарт буулгаж, хүрээг тулгуураар бэхэлнэ; өргөгдсөн сэтэрчийн доор ажиллахыг хориглоно.", { dep: ["depr"],
        tool: "Тулгуур (2)" }),
    opr("depr", "Гидравлик даралтыг бууруулах", "Гидравлик системийг ажиллуулж, агаарыг гаргах",
        "Хөдөлгүүрийг унтрааж, удирдлагын хөшүүргийг бүх байрлалд хөдөлгөн үлдэгдэл даралтыг гаргана; аккумуляторын даралтыг шалгана.",
      { dep: ["hose", "lc1", "lc2", "csc", "ssc", "tip", "rc", "cdrv"], tool: "Манометр", fixN: "Агаарыг дахин гаргах", checks: [go("fn", "Цилиндрүүдийн хөдөлгөөн, гоожилт", "Ажиллуулж шалгах",
          { on: "build", fix: true })] }),
    opr("hook", "Кран, дүүжлүүр холбох (хутга)", "Дүүжлүүрийг салгах", "Хутгыг хоёр өргөх цэгээр краноор жигд өргөнө; хутганы ирийн доор гар, хөл оруулахгүй.", { dep: ["mb"], tool: "Кран, дүүжлүүр" }),
    pt("dbar", "Татах хүрээ (drawbar)", "тяговая рама", "Урд рамын хамарт бөмбөлөг холбоосоор холбогдсон A хэлбэрийн хүрээ: цагираг ба хутгыг чирнэ. Цагирагийн гулсуурын завсарыг шалгана.",
      { dir: [0.6, -0.1, 1.5], tool: { s: "Кран, тэрэг", b: "Кран" }, checks: [num("shoe", "Цагирагийн гулсуурын завсар", "мм", 1.5, [0.5, 3], [0, 5], "Щуп", { d: 1, fixN: "Жийргээр тохируулах" })] }),
    pt("circ", "Эргэдэг цагираг (circle)", "поворотный круг", "Дотор шүдтэй цагираг: хутгыг 360° эргүүлж өнцгийг тохируулна. Шүдний элэгдэл, гулсуурын гадаргууг шалгана.",
      { dep: ["dbar"], dir: [0, 0.4, 2.0], checks: [num("tooth", "Шүдний элэгдэл", "мм", 0.8, [0, 2], null, "Шүдний хэмжигч", { d: 1, repN: "Цагираг солих" })] }),
    pt("cdrv", "Цагираг эргүүлэх хөтлөгч", "привод поворота круга", "Гидромотор ба өт араат редуктор: цагирагийн дотор шүдийг шүдэт дугуйгаар эргүүлнэ; хэт ачааллын хамгаалалттай.",
      { sys: "hyd", dep: ["circ"], dir: [0.6, 0.8, 0.4], checks: [num("bl", "Шүдэт дугуйн завсар", "мм", 0.6, [0.3, 1.2], null, "Щуп", { d: 1, fixN: "Тохируулах" })] }),
    pt("mb", "Хутга (moldboard)", "отвал", `${S.LB.toFixed(2)} × ${S.MH.toFixed(2)} м муруй хутга: хөрсийг зүсэж, өнхрүүлэн хажуу тийш шилжүүлнэ. Нуруун дахь гулсах баар дээр хажуу тийш шилждэг.`,
      { crit: true, dep: ["circ"], dir: [0.3, -0.2, 2.6], tool: { s: "Кран, дүүжлүүр", b: "Кран, дүүжлүүр" }, checks: [go("rail", "Гулсах баар, нүүрний хуудасны элэгдэл", "Нүдэн үзлэг", { fix: true,
          fixN: "Гагнаж сэргээх" })] }),
    pt("edge", "Зүсэх ир", "режущие кромки (ножи)", "Хутганы доод ирмэгт боолтоор бэхэлсэн хатуу гангийн ир: элэгдвэл хутганы хуудсыг хамгаалахын тулд эргүүлж эсвэл солино.",
      { dep: ["mb"], dir: [0.6, -0.3, 1.0], checks: [num("h", "Ирийн өндөр (элэгдэл)", "мм", 150, [100, null], null, "Хэмжих тууз", { d: 0, repN: "Ир солих" })] }),
    ...[1, 2].map((i) => pt("eb" + i, "Захын ир (end bit)", "концевой нож", "Хутганы хоёр захад суусан хамгаалах ир: захын хэсэг хамгийн хурдан элэгддэг. Элэгдлийг хэмжиж солино.",
      { cls: "eb", dep: ["mb"], dir: [0.5, -0.2, i === 1 ? 1.2 : -1.2], checks: [num("w", "Ирийн өргөн (элэгдэл)", "мм", 200, [140, null], null, "Хэмжих тууз", { d: 0, repN: "Ир солих" })] })),
    ...[1, 2].map((i) => pt("lc" + i, "Хутга өргөх цилиндр", "цилиндр подъёма отвала", "Урд рамын эмээлээс татах хүрээ рүү: хоёр цилиндрийг тус тусад нь удирдаж хутганы өндөр ба хөндлөн налууг тохируулна.",
      { cls: "lc", crit: true, dep: ["dbar"], dir: [0.2, 0.9, i === 1 ? 0.8 : -0.8],
        checks: [num("drift", "Цилиндрийн суулт (10 мин)", "мм", 4, [0, 10], [0, 20], "Хэмжих тууз, секундомер", { d: 0, fixN: "Битүүмжлэгч солих" })] })),
    pt("csc", "Төв шилжүүлэх цилиндр", "цилиндр выноса тяговой рамы", "Татах хүрээг хажуу тийш шилжүүлж хутгыг налуу, суваг дээр гаргана. Шток, нүдний люфтийг шалгана.",
      { dep: ["dbar"], dir: [0.3, 0.6, -0.9], checks: [go("leak", "Шток, нүд, гоожилт", "Нүдэн үзлэг", { fix: true, fixN: "Битүүмжлэгч солих" })] }),
    pt("ssc", "Хутга хажуу шилжүүлэх цилиндр", "цилиндр бокового выдвижения отвала", "Хутгыг гулсах баарын дагуу хажуу тийш шилжүүлнэ: машиныг шилжүүлэлгүй замын захыг цэвэрлэнэ.",
      { dep: ["mb"], dir: [-0.4, 0.5, 0.6], checks: [go("leak", "Шток, нүд, гоожилт", "Нүдэн үзлэг", { fix: true, fixN: "Битүүмжлэгч солих" })] }),
    pt("tip", "Хутганы хазайлтын (tip) цилиндр", "цилиндр изменения угла резания", "Хутганы зүсэх өнцгийг (урагш, хойш хазайлт) өөрчилнө: хатуу хөрс зүсэх ба холих горимд тохируулна.",
      { dep: ["mb"], dir: [-0.5, 0.7, 0.3], checks: [go("leak", "Шток, нүд, гоожилт", "Нүдэн үзлэг", { fix: true, fixN: "Битүүмжлэгч солих" })] }),
    pt("rip", "Сэтэрч (риппер) хүрээ", "рама рыхлителя", "Хойд рамын ар талын параллел хөшүүргэт хүрээ: шүдийг хатуу хөрсөнд босоо түвшинд оруулна. Нугасны втулкийн элэгдлийг шалгана.",
      { dir: [-1.3, 0.2, 0], tool: { s: "Кран, дүүжлүүр", b: "Кран" }, checks: [num("pin", "Нугасны голын люфт", "мм", 0.6, [0, 1.5], null, "Индикатор", { d: 1, repN: "Втулка солих" })] }),
    pt("rc", "Сэтэрч өргөх цилиндр (хос)", "цилиндры подъёма рыхлителя", "Сэтэрчийн хүрээг өргөж, шүдийг хөрсөнд түлхэнэ. Шток, гоожилтыг шалгана.",
      { sys: "hyd", dep: ["rip"], dir: [-0.6, 0.9, 0], checks: [go("leak", "Шток, нүд, гоожилт", "Нүдэн үзлэг", { fix: true, fixN: "Битүүмжлэгч солих" })] }),
    ...shP,
    pt("pump", "Гидравлик насос (хувьсах урсгалтай)", "аксиально-поршневой насос", "Хурдны хайрцгийн хөтлөгчөөс эргэх ачааллын мэдрэгчтэй (load sensing) насос: хэрэгцээтэй урсгалыг л өгч түлш хэмнэнэ.",
      { sys: "hyd", dir: [0.2, -0.2, 1.4], checks: [num("q", "Насосны урсгал (стенд)", "л/мин", 210, [190, null], [170, null], "Урсгал хэмжигч", { on: "build", d: 0, repN: "Насос солих" })] }),
    pt("htank", "Гидравлик сав", "гидробак", "Гидравлик тосны сав: шүүлтүүр, амьсгалуур, түвшний шил, температурын мэдрэгчтэй. Тосны цэвэршилтийг ISO кодоор хянана.",
      { sys: "hyd", dir: [0, -0.1, 1.2], checks: [num("iso", "Тосны цэвэршилт (ISO 4406, ≥4 мкм код)", "", 17, [0, 18], [0, 20], "Бөөмийн тоолуур", { d: 0, fixN: "Шүүж цэвэрлэх" })] }),
    pt("valve", "Удирдлагын хавхлагын блок", "секционный гидрораспределитель", "Бүхээгийн өмнө урд рам дээр суусан олон секцтэй хавхлага: өргөх, шилжүүлэх, хазайлгах, цагираг, сэтэрч, хазайлтын цилиндрт тос хуваарилна.",
      { sys: "hyd", dir: [0.3, 1.0, 0], checks: [num("rp", "Хамгаалах хавхлагын даралт", "МПа", 24, [23, 25], [21, 26.5], "Манометр", { on: "build", d: 1, fixN: "Хавхлага тохируулах" })] }),
    pt("hose", "Гидравлик шланг ба хоолой", "РВД и трубопроводы", "Насос, хавхлага, цилиндр, моторыг холбох өндөр даралтын шланг. Гадна давхаргын элэгдэл, холбогчийн гоожилтыг шалгана; даралттай үед гараар хайхгүй.",
      { sys: "hyd", dep: ["pump", "htank", "valve"], dir: [0, 1.2, 1.2], checks: [go("hose", "Гадна давхарга, холбогч", "Нүдэн үзлэг", { fix: true, fixN: "Шланг солих" })] }),
  ];
  const E_ = [
    pt("frame", "Машины их бие (цахилгааны суурь)", "шасси, точки массы", "Цахилгаан тоноглол бэхлэгдэх рам, бүхээг, капот; газардуулгын (масс) цэгүүд энд холбогдоно. Масс цэгийн эсэргүүцлийг хэмжинэ.",
      { fixed: true, checks: [num("gnd", "Масс цэгийн эсэргүүцэл", "мОм", 1, [0, 5], [0, 20], "Микроомметр", { d: 1, fixN: "Цэвэрлэж чангалах" })] }),
    LIB.loto({ dep: ["ecu", "fuse", "alt", "st", "lt1", "lt2", "lt3", "lt4", "bcn", "cam", "horn", "ant", "sens"] }),
    LIB.bat({ dir: [0, -0.2, -1.2] }), LIB.msw({ dep: ["bat"], dir: [0, 0, -0.8] }), LIB.harn({ dep: ["msw"], dir: [0, 1.2, -0.6] }),
    LIB.ecu({ dep: ["harn"], dir: [-0.6, 0.3, 0] }), LIB.fuse({ dep: ["harn"], dir: [-0.6, 0.1, 0.3] }), LIB.alt({ dep: ["harn"], dir: [0, 0.9, -0.7] }), LIB.st({ dep: ["harn"], dir: [0, -0.3, -0.9] }),
    LIB.lt("lt1", "Урд ажлын гэрэл", { dep: ["harn"], dir: [0.7, 0.2, 0.3] }), LIB.lt("lt2", "Урд ажлын гэрэл", { dep: ["harn"], dir: [0.7, 0.2, -0.3] }),
    LIB.lt("lt3", "Хойд ажлын гэрэл", { dep: ["harn"], dir: [-0.7, 0.1, 0.3] }), LIB.lt("lt4", "Хойд ажлын гэрэл", { dep: ["harn"], dir: [-0.7, 0.1, -0.3] }),
    LIB.bcn({ dep: ["harn"], dir: [0, 0.7, 0] }), LIB.cam("cam", { dep: ["harn"], dir: [-0.7, 0.3, 0] }), LIB.horn({ n: "Дуут дохио", dep: ["harn"], dir: [0.6, 0, 0.3] }),
    LIB.ant({ dep: ["harn"], dir: [0, 0.8, -0.3] }),
    pt("sens", "Хутганы налуугийн мэдрэгч", "датчик поперечного уклона отвала", "Татах хүрээн дээрх налуу мэдрэгч: хутганы хөндлөн налууг бүхээгийн дэлгэцэнд харуулж, налуу автоматаар барих системд дохио өгнө.",
      { sys: "ele", dep: ["harn"], dir: [0, 0.6, -0.8], checks: [num("cal", "Тэгийн шалгалт (тэгш гадаргуу дээр)", "°", 0.1, [-0.2, 0.2], [-0.6, 0.6], "Түвшин хэмжигч", { d: 1,
          fixN: "Тохируулга (калибровка) хийх" })] }),
  ];
  const F_ = [
    pt("frame", "Рам ба бүхээгийн суурь", "рама и основание кабины", "Бүхээг, шат, хаалт бэхлэгдэх хойд рамын тавцан; бүхээгийн резин дэрний суурийг шалгана.",
      { fixed: true, checks: [go("deck", "Бүхээгийн суурь, дэрний бэхэлгээ", "Нүдэн үзлэг", { fix: true, fixN: "Засварлах" })] }),
    opr("floto", "Хөдөлгүүрийг унтрааж, бүхээгийн тэжээлийг салгах", "Тэжээл өгч, бүхээгийн тоноглолыг шалгах",
      "Бүхээгийн эд ангид хүрэхээс өмнө хөдөлгүүрийг унтрааж, гол таслуурыг цоожилно; агааржуулагчийн бодисыг зөвхөн тусгай төхөөрөмжөөр гаргана.",
      { dep: ["seat", "cons", "door", "ac", "wip"], tool: "Цоож, пайз" }),
    opr("fhook", "Кран, дүүжлүүр холбох (бүхээг)", "Дүүжлүүрийг салгах", "Бүхээгийг дээврийн өргөх чихээр краноор өргөнө; шил хагарахаас сэргийлж жигд өргөнө.", { dep: ["cab"], tool: "Кран, дүүжлүүр" }),
    LIB.cab({ dir: [0, 1.9, 0] }), LIB.seat({ dep: ["cab"], dir: [0, 0.9, 0.9] }),
    LIB.cons({ n: "Жолооны хүрд, джойстик самбар", dep: ["cab"], dir: [0.5, 0.7, 0.9] }), LIB.door({ dep: ["cab"], dir: [0, 0, -1.1] }),
    LIB.ac({ dep: ["cab"], dir: [0, 0.8, 0] }), LIB.wip({ dep: ["cab"], dir: [0.6, 0.2, 0] }),
    LIB.mir({ k: "mir1", cls: "mir", dir: [0.4, 0.2, -0.5] }), LIB.mir({ k: "mir2", cls: "mir", dir: [0.4, 0.2, 0.5] }),
    LIB.lad({ dir: [0.2, 0, -0.9] }), LIB.rail({ n: "Бариул, хашлага", dir: [0, 0.6, -0.5] }), LIB.ext({ dir: [0, 0.4, -0.8] }),
    pt("fend", "Тандем дугуйн хаалт", "крылья колёс балансира", "Тандем дугуйн дээрх хаалт: шавар, чулуу бүхээг, хөдөлгүүр рүү цацахаас хамгаалж, шатны гишгүүр болно.",
      { dir: [0, 0.8, 0], checks: [go("fix", "Хаалт, бэхэлгээ, хагарал", "Нүдэн үзлэг", { fix: true, fixN: "Гагнах" })] }),
    S.front === "blade"
      ? pt("front", "Урд түлхэх хутга", "передний бульдозерный отвал", "Урд рамын хамарт суусан түлхэх хутга ба өргөх цилиндр: овоолго тэгшлэх, цас цэвэрлэхэд, мөн хутгыг ажиллуулахад урд гүүрийг ачаална.",
        { dir: [1.4, 0.2, 0], tool: { s: "Кран, дүүжлүүр", b: "Кран" }, checks: [num("edge", "Ирийн өндөр (элэгдэл)", "мм", 150, [100, null], null, "Хэмжих тууз", { d: 0, repN: "Ир солих" })] })
      : pt("front", "Урд түлхэх блок (жин тэнцүүлэгч)", "передний буфер-противовес",
          "Урд рамын хамарт суусан ган блок: урд гүүрийн ачааллыг нэмж жолоодлогыг сайжруулна, түлхэх үед хамгаална. Бэхэлгээний боолтыг шалгана.",
        { dir: [1.3, 0, 0], tool: { s: "Кран, дүүжлүүр", b: "Кран, момент түлхүүр" }, checks: [num("tq", "Бэхэлгээний боолтын момент", "Н·м", 800, [740, 860], [600, 950], "Момент түлхүүр",
            { on: "build", d: 0, fixN: "Дахин чангалах" })] }),
  ];
  const chocks = (g) => PR.chocks(g, [[FX, S.TZ, R, S.W], [FX, -S.TZ, R, S.W], [G.TXS[0], S.TZ, R, S.W], [G.TXS[1], -S.TZ, R, S.W]]);
  const v = (o) => Object.assign(o, { h: o.h.map((x) => x * k) });
  const VM = v({ k: "all", n: "Машин", c: [(H.x0 - 0.9 + FX + 1.15) / 2, 1.55 * k, 0], h: [5.4, 1.75, 2.0], dir: [0.8, 0.42, 1] });
  return [
    { k: "A", n: "Рам ба явах анги", dir: [0.8, 0.42, 1], area: AREA, parts: A_,
      views: [VM, v({ k: "front", n: "Урд гүүр, хазайлт", c: [FX, 0.95, 0.4], h: [0.9, 0.75, 1.5], dir: [0.8, 0.3, 1] }),
        v({ k: "tandem", n: "Тандем", c: [TX, 0.85, 0.9], h: [1.8, 0.9, 1.3], dir: [0.2, 0.3, 1] }), v({ k: "hinge", n: "Нугас", c: [S.AX, 1.2, 0.3], h: [0.9, 0.8, 0.8], dir: [0.4, 0.5, 1] }),
        v({ k: "ex", n: "Задаргаа", c: [0.2, 1.7, 0.8], h: [6.4, 2.3, 3.0], dir: [0.7, 0.5, 1] })],
      ops: { chock: chocks, lock: (g) => PR.bar(g, [S.AX - 0.55, 1.5, 0.34], [S.AX + 0.75, 1.62, 0.3]),
        jack: (g) => PR.stands(g, [[FX - 0.1, R + 0.02, 0.3], [FX - 0.1, R + 0.02, -0.3], [TX + 0.35, 0.6, 0.2], [TX + 0.35, 0.6, -0.2]]) },
      labels: [["Урд дугуй", "fw1", [FX, 2 * R + 0.05, S.TZ]], ["Тандем дугуй", "tw2", [G.TXS[1], 2 * R + 0.05, S.TZ]], ["Тандем хайрцаг", "td1", [TX, R + 0.3, G.tz], { off: [0, -0.6, 0.6], group: "wi" }],
        ["Урд рам", "ffr", [G.CX + 0.8, G.fy(G.CX + 0.8) + 0.3, 0], { off: [0, 0.6, 0.3] }], ["Хугалах цилиндр", "ac1", [S.AX - 0.2, 1.15, 0.36], { off: [0, -0.4, 0.6], group: "wi" }],
        ["Хазайлтын цилиндр", "lean", [FX + 0.08, R + 0.5, 0.2], { off: [0.4, 0.5, 0.3], group: "wi" }]] },
    { k: "B", n: "Хөдөлгүүр ба хөргөлт", dir: [-0.7, 0.55, 1], area: AREA, parts: B_,
      views: [v({ k: "bay", n: "Хөдөлгүүрийн тасалгаа", c: [(H.x0 + H.x1) / 2, 1.6, 0.3], h: [2.5, 1.3, 1.6], dir: [-0.6, 0.55, 1] }),
        v({ k: "rad", n: "Радиатор, сэнс", c: [H.x0, 1.6, 0], h: [0.6, 0.9, 1.0], dir: [-1, 0.35, 0.6] }), VM,
        v({ k: "ex", n: "Задаргаа", c: [(H.x0 + H.x1) / 2 - 0.3, 2.1, 0.4], h: [2.5, 1.8, 2.0], dir: [-0.6, 0.6, 1] })],
      ops: { loto: (g) => PR.tag(g, [CB.x0 + 0.42, 1.0, -0.68]), drain: (g) => PR.tray(g, [(H.x0 + H.x1) / 2, 1.1, 0], 1.4, 0.9, 1), hook: (g) => PR.hook(g, [(E_x(S)), 3.4 * k, 0], [[S.eng.x0 + 0.15,
          S.eng.y + 0.55, 0], [S.eng.x1 - 0.15, S.eng.y + 0.55, 0]]) },
      labels: [["Дизель хөдөлгүүр", "eng", [E_x(S), S.eng.y + 0.4, 0.3], { off: [0, 0.6, 0.4], group: "wi" }], ["Радиатор", "rad", [H.x0 + 0.2, H.yR - 0.2, 0.4], { off: [-0.5, 0.3, 0.3] }],
        ["Агаар шүүгч", "af", [H.x1 - 0.42, G.top(H.x1 - 0.42) + 0.6, 0.34], { off: [0.2, 0.4, 0.3] }], ["Капот", "hood", [(H.x0 + H.x1) / 2, H.yF, 0.5], { off: [0, 0.5, 0.4] }],
        ["Түлшний сав", "fuel", [H.x0 + 0.42, 0.75, 0.55], { off: [-0.4, -0.3, 0.5] }], ["Турбо-цэнэглэгч", "tc", [(S.eng.x0 + S.eng.x1) / 2 - 0.2, S.eng.y + 0.4, 0.5], { off: [0, 0.6, 0.4], group: "wi" }]] },
    { k: "C", n: "Дамжуулга ба тоормос", dir: [0.25, 0.3, 1], area: AREA, parts: C_,
      views: [v({ k: "drv", n: "Дамжуулга", c: [TX + 0.3, 1.05, 0.6], h: [2.0, 0.8, 1.2], dir: [0.3, 0.35, 1] }), v({ k: "tandem", n: "Тандем гинж", c: [TX, 0.85, G.tz], h: [1.5, 0.6, 0.6], dir: [0.1, 0.25, 1] }),
        VM, v({ k: "ex", n: "Задаргаа", c: [TX + 0.4, 1.4, 1.0], h: [2.6, 1.5, 2.6], dir: [0.3, 0.55, 1] })],
      ops: { tloto: chocks, tdrain: (g) => PR.tray(g, [TX, 0.6, 0], 1.6, 0.9, 1), thook: (g) => PR.hook(g, [(G.TXB.x0 + G.TXB.x1) / 2, 3.0 * k, 0], [[G.TXB.x0 + 0.1, G.TXB.y + 0.3, 0],
          [G.TXB.x1 - 0.1, G.TXB.y + 0.3, 0]]) },
      labels: [["Хурдны хайрцаг", "tx", [(G.TXB.x0 + G.TXB.x1) / 2, G.TXB.y, 0.32], { off: [0.2, -0.5, 0.6], group: "wi" }], ["Тандем гинж", "ch1", [TX, R + 0.2, G.tz], { off: [0, 0.5, 0.6], group: "wi" }],
        ["Дифференциал", "diff", [TX + 0.2, R + 0.2, 0.2], { off: [0, -0.5, 0.6], group: "wi" }], ["Тандем дугуй", "tw2", [G.TXS[1], 2 * R + 0.05, S.TZ]]] },
    { k: "D", n: "Ажлын тоноглол ба гидравлик", dir: [0.9, 0.4, 1], area: AREA, parts: D_,
      views: [v({ k: "blade", n: "Хутга, цагираг", c: [G.CX + 0.2, 0.9, 0.3], h: [2.8, 1.3, 2.6], dir: [0.85, 0.5, 1] }), v({ k: "rip", n: "Сэтэрч", c: [H.x0 - 0.5, 0.8, 0], h: [0.7, 0.8, 1.0], dir: [-1, 0.35, 0.7] }),
        v({ k: "hyd", n: "Гидравлик", c: [S.AX - 0.6, 1.3, 0.4], h: [1.6, 0.9, 1.0], dir: [0.5, 0.5, 1] }), VM, v({ k: "ex", n: "Задаргаа", c: [0.6, 1.4, 1.2], h: [5.4, 1.9, 3.2], dir: [0.7, 0.55, 1] })],
      ops: { lower: (g) => PR.stands(g, [[G.CX - 0.28, G.CY + 0.06, 1.0], [G.CX - 0.28, G.CY + 0.06, -1.0]]),
        rblk: (g) => PR.stands(g, [[H.x0 - 0.72, 0.6, 0.55], [H.x0 - 0.72, 0.6, -0.55]]),
        depr: (g) => PR.gauge(g, [G.VB[0], G.VB[1] + 0.25, 0.5], 2),
        hook: (g) => PR.hook(g, [G.CX + 0.3, 2.9 * k, 1.6], [G.mb([-0.3, S.MH, 1.3]), G.mb([-0.3, S.MH, -1.3])]) },
      labels: [["Хутга", "mb", G.mb([-0.1, S.MH, S.LB * 0.38]), { off: [0, 0.5, 0.4] }], ["Эргэдэг цагираг", "circ", [G.CX, G.CY, S.CR], { off: [0.3, -0.4, 0.6], group: "wi" }],
        ["Өргөх цилиндр", "lc1", [(G.XS + G.CX) / 2, (G.YS + G.CY) / 2 + 0.1, 0.78], { off: [0.2, 0.5, 0.4] }], ["Сэтэрч", "rip", [H.x0 - 0.72, 0.95, S.rz], { off: [-0.3, 0.5, 0.3] }],
        ["Татах хүрээ", "dbar", [(G.BALL[0] + G.CX) / 2, G.CY + 0.15, 0.3], { off: [0.3, 0.5, 0.5], group: "wi" }], ["Хавхлагын блок", "valve", [G.VB[0], G.VB[1] + 0.1, 0.36], { off: [0.3, 0.5, 0.4], group: "wi" }]] },
    { k: "E", n: "Цахилгаан систем", dir: [0.6, 0.45, -1], area: AREA, parts: E_,
      views: [Object.assign({}, VM, { dir: [0.75, 0.42, -1] }), v({ k: "cab", n: "Бүхээгийн ар тал", c: [CB.x0, 1.6, -0.5], h: [1.0, 1.0, 0.9], dir: [-0.5, 0.4, -1] }),
        v({ k: "ex", n: "Задаргаа", c: [-0.6, 1.9, -0.6], h: [5.8, 2.1, 2.6], dir: [0.6, 0.5, -1] })],
      ops: { loto: (g) => PR.tag(g, [CB.x0 + 0.42, 1.0, -0.68]) },
      labels: [["Батарей", "bat", [CB.x0 + 0.75, 0.95, -0.72], { off: [0.2, -0.3, -0.5] }], ["Гол таслуур", "msw", [CB.x0 + 0.42, 1.12, -0.66], { off: [-0.3, 0.3, -0.4] }],
        ["Удирдлагын блок", "ecu", [CB.x0 - 0.06, H.yF + 0.26, -0.35], { off: [-0.4, 0.3, -0.3], group: "wi" }], ["Налуугийн мэдрэгч", "sens", [G.CX - 0.28, G.CY + 0.3, -0.62], { off: [0.3, 0.4, -0.4] }],
        ["Анхааруулах гэрэл", "bcn", [(CB.x0 + CB.x1) / 2 + 0.3, CB.y1 + 0.3, 0]], ["Утасны багц", "harn", [S.eng.x1, S.eng.y + 0.45, -0.38], { off: [0, 0.5, -0.4], group: "wi" }]] },
    { k: "F", n: "Бүхээг ба гадна тоноглол", dir: [0.65, 0.4, -1], area: AREA, parts: F_,
      views: [v({ k: "cab", n: "Бүхээг", c: [(CB.x0 + CB.x1) / 2, 2.4, 0], h: [1.5, 1.4, 1.3], dir: [0.65, 0.4, -1] }), Object.assign({}, VM, { dir: [0.8, 0.42, -1] }),
        v({ k: "ex", n: "Задаргаа", c: [0.2, 2.0, -0.4], h: [5.6, 2.2, 2.6], dir: [0.6, 0.5, -1] })],
      ops: { fhook: (g) => PR.hook(g, [(CB.x0 + CB.x1) / 2, CB.y1 + 1.6, 0], [[CB.x0 + 0.1, CB.y1 + 0.1, -CB.z], [CB.x1 - 0.1, CB.y1 + 0.1, -CB.z], [CB.x0 + 0.1, CB.y1 + 0.1, CB.z], [CB.x1 - 0.1, CB.y1 + 0.1, CB.z]]) },
      labels: [["ROPS/FOPS бүхээг", "cab", [(CB.x0 + CB.x1) / 2, CB.y1 + 0.1, -CB.z], { off: [0, 0.5, -0.4] }], ["Шат", "lad", [CB.x1 - 0.12, 0.9, -(CB.z + 0.35)], { off: [0.3, -0.2, -0.5] }],
        ["Суудал", "seat", [CB.x0 + 0.6, CB.y0 + 0.9, 0], { group: "wi" }], [S.front === "blade" ? "Урд түлхэх хутга" : "Урд түлхэх блок", "front", [FX + 0.9, 0.85, 0], { off: [0.4, 0.4, -0.4] }],
        ["Тандем хаалт", "fend", [TX, 2 * R + 0.14, -S.TZ], { off: [0, 0.5, -0.4] }]] },
  ];
}
const E_x = (S) => (S.eng.x0 + S.eng.x1) / 2;

/* ======================= урсгал ======================= */
function flows(c, G) {
  const S = G.S, E = S.eng, H = S.hood, R = S.R, TX = S.TX, X = G.TXB;
  const o = [
    { c: "fuel", pts: [[H.x0 + 0.42, 0.9, 0.2], [H.x0 + 0.6, 1.0, -0.3], [E.x0 + 0.3, 1.2, -0.5], [E.x0 + 0.6, E.y, -0.5], [E.x0 + 0.9, E.y + 0.1, -0.3]], sp: 0.7 },
    { c: "mech", pts: [[E.x0, E.y, 0], [E.x1, E.y, 0], [X.x0 + 0.2, E.y, 0], [(X.x0 + X.x1) / 2, X.y - 0.1, 0], [TX + 0.1, R + 0.1, 0], [TX, R, 0]], sp: 1.0 },
    { c: "cool", pts: [[E.x0 + 0.2, E.y + 0.3, 0], [H.x0 + 0.35, H.yR - 0.2, 0.2], [H.x0 + 0.22, H.yR - 0.25, 0.3], [H.x0 + 0.22, H.y0 + 0.2, 0.3], [E.x0 + 0.1, E.y - 0.2, 0]], sp: 0.9 },
    { c: "ele", pts: [[S.cab.x0 + 0.75, 0.95, -0.72], [S.cab.x0 + 0.42, 1.05, -0.55], [S.cab.x0 - 0.05, 1.5, -0.3], [S.cab.x0 - 0.05, H.yF + 0.2, -0.3]], sp: 0.8 },
    { c: "hyd", pts: [[X.x0 + 0.25, X.y - 0.06, 0.46], [X.x1, 1.05, 0.45], [-0.6, 1.1, 0.42], [S.AX - 0.1, 1.3, 0.2], [G.VB[0] - 0.1, G.VB[1] - 0.05, 0.25]], sp: 1.1 },
  ];
  for (const s of [-1, 1]) {
    o.push({ c: "mech", pts: [[TX, R, 0], [TX, R, s * (G.tz - 0.1)], [TX, R + 0.19, s * G.tz], [G.TXS[0], R + 0.19, s * G.tz], [G.TXS[0], R, s * S.TZ]], sp: 0.8 });
    o.push({ c: "mech", pts: [[TX, R - 0.19, s * G.tz], [G.TXS[1], R - 0.19, s * G.tz], [G.TXS[1], R, s * S.TZ]], sp: 0.8 });
    o.push({ c: "hyd", pts: [[G.VB[0] + 0.12, G.VB[1], s * 0.2], [G.XS - 0.3, G.fy(G.XS - 0.3) + S.fr.h / 2 + 0.05, s * 0.3], [G.XS, G.YS, s * 0.56],
      [G.CX - 0.28, G.CY + 0.2, s * 1.0]], sp: 0.9 });
  }
  return o;
}

/* ======================= тооцоо ======================= */
function calcDef(S) {
  const C = {
    v: { Lb: S.LB, a: 30, e: 0.3, v: 6, eta: 0.8, Bz: 20, i: 3 },
    pr: { Lb: [3, 5.5], a: [0, 60], e: [0.2, 0.6], v: [2, 15], eta: [0.6, 0.9], Bz: [8, 30], i: [1, 6] },
    params: [{ k: "Lb", n: "Хутганы урт L", u: "м", min: 3, max: 5.5, step: 0.01, v: S.LB }, { k: "a", n: "Хутганы өнцөг α", u: "°", min: 0, max: 60, step: 1, v: 30 },
      { k: "e", n: "Давхцал e", u: "м", min: 0.2, max: 0.6, step: 0.05, v: 0.3 }, { k: "v", n: "Ажлын хурд v", u: "км/ц", min: 2, max: 15, step: 0.5, v: 6 },
      { k: "eta", n: "Ашиглалтын коэффициент η", u: "", min: 0.6, max: 0.9, step: 0.01, v: 0.8 }, { k: "Bz", n: "Замын өргөн B", u: "м", min: 8, max: 30, step: 1, v: 20 },
      { k: "i", n: "Хөндлөн налуу i", u: "%", min: 1, max: 6, step: 0.5, v: 3 }],
    act: "Хутганы ажлыг тооцох",
    get(c) {
      const ar = (c.a * Math.PI) / 180, be = c.Lb * Math.cos(ar) - c.e, P = 1000 * c.v * be * c.eta, km = P / (1000 * c.Bz), n = Math.ceil(c.Bz / be), side = c.Lb * Math.sin(ar);
      const dh = ((c.Bz / 2) * c.i) / 100, beta = (Math.atan(c.i / 100) * 180) / Math.PI, bh = c.Lb * Math.cos(ar) * Math.tan(Math.atan(c.i / 100));
      return { be, P, km, n, side, dh, beta, bh };
    },
    html(c) {
      const r = C.get(c);
      return `<b>Үр дүнтэй зүсэлтийн өргөн</b>: b = L·cos α − e = ${nf(c.Lb, 2)}·cos ${nf(c.a, 0)}° − ${nf(c.e, 2)} = <b>${nf(r.be, 2)} м</b><br>`
        + `<b>Хажуу тийш шилжилт</b> (нэг давалтанд хөрсийг шилжүүлэх зай): L·sin α = <b>${nf(r.side, 2)} м</b><br>`
        + `<b>Бүтээмж</b>: П = 1000·v·b·η = 1000·${nf(c.v, 1)}·${nf(r.be, 2)}·${nf(c.eta, 2)} = <b>${nf(r.P, 0)} м²/ц</b><br>`
        + `<b>Замын засвар</b>: ${nf(c.Bz, 0)} м өргөн замыг ${r.n} давалтаар хамарна; П / (1000·B) = <b>${nf(r.km, 2)} км/ц</b><br>`
        + `<b>Хөндлөн налуу</b> i = ${nf(c.i, 1)}%: тэнхлэгээс зах хүртэл Δh = B/2·i = <b>${nf(r.dh * 100, 0)} см</b>; хутганы хөндлөн хазайлт β = arctg(i) = <b>${nf(r.beta, 2)}°</b> `
        + `(хутганы хоёр захын өндрийн зөрүү ≈ ${nf(r.bh * 100, 0)} см).<br>`
        + `Өнцөг ихсэх тусам хөрс хажуу тийш сайн өнхөрч, зүсэлтийн өргөн буурна: тэгшлэхэд α ≈ 25–35°, зам засварт α ≈ 30–45° (сургалтын утга).`;
    },
    read(c) { const r = C.get(c); return [["Зүсэлтийн өргөн b = L·cos α − e", nf(r.be, 2), "м"], ["Бүтээмж П", nf(r.P, 0), "м²/ц"], ["Замын засвар", nf(r.km, 2), "км/ц"],
      ["Хажуу шилжилт L·sin α", nf(r.side, 2), "м"], ["Хутганы хөндлөн хазайлт β", nf(r.beta, 2), "°"]]; },
  };
  return C;
}

/* ======================= лаборатори ======================= */
function lab(X, mode) {
  const S = SPEC[mode], G = geo(S), other = mode === "grt350" ? SPEC.c14 : SPEC.grt350;
  const title = `${S.n} автогрейдер: задлах, хэмжих, угсрах`;
  return machineLab(X, {
    title, bg: ["#cbd2d6", "#47515a"], seed: mode === "grt350" ? 23 : 29, ground: [20, 14], lsize: 0.095, flowR: 0.06, pal: S.pal,
    xrN: "Капот, тандем хайрцгийг тунгалаг харуулах", flowN: "Урсгалын анимаци (түлш, чадал, гидравлик)",
    comps: (c) => comps(c, G), scopes: (c) => scopes(c, G), flows: (c) => flows(c, G), calc: calcDef(S),
    intro: "«Ажлын байр»-аар үе шатыг сонгож, «Задралын зэрэг»-ээр задлан эд анги бүр дээр дарж нэр, үүргийг уншина. " +
      "«Задлах дасгал» — аюулгүй ажилбар, зөв дараалал, хэмжилт; «Угсрах дасгал» — эсрэг дараалал. Бүх норм — сургалтын утга.",
    goal: `${S.n} (${S.cls}, ≈ ${S.mass} т, ≈ ${S.P} кВт, хутга ${S.LB.toFixed(2)} м — ангиллын сургалтын утга) автогрейдерыг рам ба явах анги, хөдөлгүүр, дамжуулга, ` +
      "ажлын тоноглол ба гидравлик, цахилгаан, бүхээг гэсэн бүх үе шатаар зөв дарааллаар задалж-угсран, засвар үйлчилгээний хэмжилтийг нормтой харьцуулж шийдвэр гаргах; " +
      "хутганы өнцөг, зүсэлтийн өргөн, бүтээмж, хөндлөн налууг тооцох.",
    kit: [`${S.n} автогрейдерын сургалтын 3D загвар (${S.cls}, ангиллын ерөнхий загвар)`, "Кран, дүүжлүүр, дугуй зөөгч, гидравлик домкрат, тулгуур, нугасны түгжих баар",
      "Дугуйн хаалт, цоож ба пайз (LOTO), юүлэх тавиур сав", "Хэмжих хэрэгсэл: штангенциркуль, индикатор, щуп, хээний гүн хэмжигч, нийлэлт хэмжигч",
      "Манометр, урсгал хэмжигч, мультиметр, мегаомметр, түвшин хэмжигч", "Соронзон нунтгийн НК-ын хэрэгсэл"],
    theory: `<h4>Бүтэц</h4><p>Автогрейдер нь <b>хугалагдах рамтай</b>: урд рам (хайрцаг огтлолтой дам нуруу) урд гүүрийг ба ажлын тоноглолыг, хойд рам нь бүхээг, хөдөлгүүр,
хурдны хайрцаг, <b>тандем гүүрийг</b> даана. Урд дугуйнууд <b>хазайдаг</b> (wheel lean) — хутганы хажуугийн түлхэлтийг эсэргүүцнэ. Хойд гүүрний захын редуктороос
<b>тэнцүүлэгч (тандем) хайрцаг</b> доторх гинжээр хоёр дугуйг хөтөлнө; хайрцаг савалж дөрвөн дугуй газарт жигд тулна.</p>
<h4>Ажлын тоноглол</h4><p>Урд рамын хамарт бөмбөлөг холбоосоор <b>татах хүрээ</b> (drawbar) холбогдож, түүн дээр дотор шүдтэй <b>эргэдэг цагираг</b> (circle), цагирагт <b>хутга</b>
(moldboard) ба <b>зүсэх ир</b> суурилна. Хоёр <b>өргөх цилиндр</b> хутганы өндөр ба хөндлөн налууг, төв шилжүүлэх цилиндр хүрээг, хажуу шилжүүлэх цилиндр хутгыг хажуу тийш,
tip цилиндр зүсэх өнцгийг тохируулна. Ард нь <b>сэтэрч</b> (риппер), урд нь ${S.front === "blade" ? "түлхэх хутга" : "түлхэх блок"} суудаг.</p>
<h4>Загварын ялгаа</h4><p>${S.n} — ${S.cls} (хутга ${S.LB.toFixed(2)} м, дугуй ${S.tire}, ${S.shanks} шүдтэй сэтэрч); ${other.n} — ${other.cls} (хутга ${other.LB.toFixed(2)} м,
дугуй ${other.tire}, ${other.shanks} шүдтэй). Том овор нь урт тэнхлэг хоорондын зай, өндөр рам, том хутгаар өргөн замыг цөөн давалтаар засна.</p>
<h4>Тооцоо</h4><p>Үр дүнтэй зүсэлтийн өргөн <b>b = L·cos α − e</b> (L — хутганы урт, α — хутганы өнцөг, e — давалтын давхцал), хажуу шилжилт <b>L·sin α</b>, бүтээмж
<b>П = 1000·v·b·η</b> (м²/ц), замын засвар <b>П/(1000·B)</b> км/ц. Хөндлөн налуу i%: <b>Δh = B/2·i</b>, хутганы хазайлт <b>β = arctg i</b>.</p>
<h4>Засвар үйлчилгээ</h4><p>Эргэх тэнхлэгийн люфт, нийлэлт, нугасны холхивч, тандем гинжний суналт, тоормосны диск, ирийн элэгдэл, цагирагийн гулсуурын завсар, насосны урсгал,
хавхлагын даралт, тусгаарлагчийн эсэргүүцлийг хэмжиж <b>Тэнцсэн / Засварлах / Солих</b> шийдвэр гаргана. Хэмжээ, норм — <b>сургалтын утга</b>; үйлдвэрлэгчийн албан ёсны өгөгдөл,
засварын гарын авлага биш.</p>`,
    safety: "Машиныг тэгш талбайд зогсоож, хутга ба сэтэрчийг газарт буулгаад зогсоолын тоормос татна; хугалагдах нугасыг түгжих баараар заавал түгжинэ. Хөдөлгүүрийг унтрааж, " +
      "гол таслуурыг цоож, пайзаар түгжинэ (LOTO). Гидравлик даралтыг бууруулсны дараа л цилиндр, шланг салгана. Өргөгдсөн хутга, сэтэрчийн доор орохгүй; хүнд угсралтыг " +
      "краноор өргөж, ачааны доор зогсохгүй; хутганы ир хурц — хамгаалах бээлий өмсөнө.",
    steps: ["«Ажлын байр»-аа сонгож (Рам ба явах анги · Хөдөлгүүр · Дамжуулга · Ажлын тоноглол · Цахилгаан · Бүхээг), «Задралын зэрэг»-ээр задлан эд анги бүрийн нэр, үүргийг уншина",
      "«Задлах дасгал»: аюулгүй ажилбараас (хаалт, нугасны түгжээ, LOTO, даралт бууруулах) эхлэн зөв дарааллаар салгаж, хэмжилтийг нормтой харьцуулна",
      "«Угсрах дасгал»: эсрэг дарааллаар угсарч, угсралтын дараах хэмжилтийг (даралт, урсгал, хүчдэл г.м.) шийднэ",
      "«Системийг өнгөөр ялгах», «Урсгалын анимаци»-г асааж хөдөлгүүр → хайрцаг → гүүр → тандем гинж → дугуй, насос → хавхлага → цилиндр урсгалыг мөрдөнө",
      "L, α, e, v, η, B, i-г өөрчилж «Хутганы ажлыг тооцох»-ыг дарна: b = L·cos α − e, П = 1000·v·b·η, Δh = B/2·i"],
  });
}

L.sim("mgr", (X, mode) => lab(X, SPEC[mode] ? mode : "grt350"));
})();
