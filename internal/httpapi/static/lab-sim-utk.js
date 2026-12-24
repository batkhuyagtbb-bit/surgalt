/* surgalt.mn — Лаборатори «Далд уурхайн хүдэр тээврийн машин»: задлах · хэмжих · угсрах (utk.th551i).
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

/* ======================= Далд уурхайн хүдэр тээврийн машин: хэмжээ (1 = 1 м; ангиллын сургалтын утга) ======================= */
const TF = { R: 0.93, W: 0.75, rr: 0.37 };                                  // 29.5R29 ангилал
const FXa = 3.15, RXa = -2.9, WZ = 1.25, R = TF.R, AX = 1.65;              // урд, хойд гүүр; дугуйн хагас мөр; хугалагдах нугас
const FR = { z: 0.42, y0: 1.15, y1: 1.55, x0: 2.4, x1: 5.55 };             // урд рам
const RR = { z: 0.5, y0: 1.12, y1: 1.5, x0: -5.0, x1: 1.05 };              // хойд рам
const CB = { x0: 4.25, x1: 5.55, z0: -1.62, z1: -0.53, y0: 0.95, y1: 2.75 }; // бүхээг (урд зүүн)
const HD = { x0: 2.25, x1: 5.32, z0: -0.35, z1: 1.0, y0: 1.55, y1: 2.7 };   // хөдөлгүүрийн бүрхүүл
const EN = { x0: 2.6, x1: 4.5, y: 2.05, z: 0.3, w: 0.95, h: 1.0, v: false, n: 6 };
const TXB = { x0: 1.85, x1: 2.3, y: 1.65, z: 0.25, h: 0.9, w: 0.6 };      // хурдны хайрцаг
const BD = { x0: -5.1, x1: 1.22, z: 1.63, yc: 1.6, ys: 1.98, top: 2.95 };  // кузов: голын шал, дугуйн дээрх шал, ирмэг

/* ======================= бүрэлдэхүүн ======================= */
function comps(c) {
  const { K, MT, T, wheel } = c, CP = {}, add = (k, f, o = {}) => { CP[k] = Object.assign({ f }, o); };
  // --- хойд рам (суурь)
  add("frame", (b) => {
    for (const s of [-1, 1]) b.add(MT.frame, K.rbox(RR.x1 - RR.x0, RR.y1 - RR.y0, 0.2, 0.03).translate((RR.x0 + RR.x1) / 2, (RR.y0 + RR.y1) / 2, s * RR.z));
    for (const x of [-4.6, -1.5, 0.4]) b.add(MT.frame, K.box(0.18, 0.3, 2 * RR.z).translate(x, (RR.y0 + RR.y1) / 2, 0));
    for (const s of [-1, 1]) { b.add(MT.paint2, K.rbox(0.36, 0.3, 0.14, 0.02).translate(-4.75, 1.55, s * 0.62)); b.add(MT.paint2, K.rbox(0.3, 0.2, 0.36, 0.02).translate(RXa, R + 0.24, s * 0.62)); }
    b.add(MT.paint2, K.rbox(0.2, 0.5, 1.6, 0.03).translate(RR.x0 - 0.05, 1.25, 0));
    b.add(MT.frame, K.rbox(0.3, 0.12, 0.9, 0.02).translate(AX - 0.16, 0.85, 0)); b.add(MT.frame, K.rbox(0.3, 0.12, 0.9, 0.02).translate(AX - 0.16, 1.55, 0));
    for (const s of [-1, 1]) b.add(MT.frame, K.box(0.3, 0.8, 0.05).translate(AX - 0.3, 1.2, s * 0.44));
    for (const s of [-1, 1]) b.add(MT.paint2, K.box(0.14, 0.24, 0.24).translate(AX - 0.55, 1.22, s * 0.62));
    // урд рам
    for (const s of [-1, 1]) b.add(MT.frame, K.rbox(FR.x1 - FR.x0, FR.y1 - FR.y0, 0.18, 0.03).translate((FR.x0 + FR.x1) / 2, (FR.y0 + FR.y1) / 2, s * FR.z));
    for (const s of [-1, 1]) b.add(MT.frame, K.box(0.65, 0.8, 0.06).translate(AX + 0.5, 1.2, s * 0.62));
    b.add(MT.frame, K.rbox(0.3, 0.12, 1.24, 0.02).translate(AX + 0.16, 0.85, 0)); b.add(MT.frame, K.rbox(0.3, 0.12, 1.24, 0.02).translate(AX + 0.16, 1.55, 0));
    for (const x of [2.45, 4.1, 5.3]) b.add(MT.frame, K.box(0.16, 0.3, 2 * FR.z).translate(x, (FR.y0 + FR.y1) / 2, 0));
    b.add(MT.paint2, K.rbox(0.22, 0.7, 3.2, 0.04).translate(5.66, 0.95, 0));
    for (const s of [-1, 1]) b.add(MT.paint2, K.rbox(0.3, 0.2, 0.36, 0.02).translate(FXa, R + 0.24, s * 0.62));
    // дугуйн хаалт
    for (const s of [-1, 1]) { b.add(MT.paint, K.rbox(2.0, 0.05, 0.86, 0.015).translate(FXa, 1.98, s * WZ)); b.add(MT.paint, K.beam([FXa + 1.0, 1.98], [FXa + 1.15, 1.55], 0.86, 0.05, s * WZ, 0.015)); }
    // тунелийн бэхэлгээний пүүз (суурийн чулуу биш, рамын доод хамгаалалт)
    b.add(MT.dark, K.box(1.2, 0.04, 0.6).translate(3.6, FR.y0 - 0.03, 0));
  });
  // --- явах анги
  add("fw1", null, { o: () => wheel(TF, [FXa, R, WZ], false) }); add("fw2", null, { o: () => wheel(TF, [FXa, R, -WZ], true) });
  add("rw1", null, { o: () => wheel(TF, [RXa, R, WZ], false) }); add("rw2", null, { o: () => wheel(TF, [RXa, R, -WZ], true) });
  add("fax", (b) => axleF(K, MT, b, FXa, R, 1.05, 0.19, { dir: 0, brk: false }));
  add("rax", (b) => axleF(K, MT, b, RXa, R, 1.05, 0.19, { dir: 0, brk: false }));
  add("fdiff", (b) => diffF(K, MT, b, FXa, R, 0.19, -1), { att: "fax" });
  add("rdiff", (b) => diffF(K, MT, b, RXa, R, 0.19, 1), { att: "rax" });
  [["brk1", FXa, 1, "fax"], ["brk2", FXa, -1, "fax"], ["brk3", RXa, 1, "rax"], ["brk4", RXa, -1, "rax"]].forEach(([k, x, s, a]) => add(k, (b) => brkF(K, MT, b, x, R, s * 0.69, 0.25), { att: a }));
  for (const [k, s] of [["stc1", 1], ["stc2", -1]]) add(k, (b) => hcylF(K, MT, b, [AX + 0.95, 1.2, s * 0.78], [AX - 0.55, 1.22, s * 0.76], 0.08, { eye: "y" }));
  add("hpin1", (b) => { b.add(MT.steel, K.cyl(0.075, 0.075, 0.3, 14).translate(AX, 1.55, 0)); b.add(MT.dark, K.cyl(0.11, 0.11, 0.04, 14).translate(AX, 1.72, 0)); });
  add("hpin2", (b) => { b.add(MT.steel, K.cyl(0.075, 0.075, 0.3, 14).translate(AX, 0.85, 0)); b.add(MT.dark, K.cyl(0.11, 0.11, 0.04, 14).translate(AX, 0.68, 0)); });
  add("osc", (b) => { b.add(MT.cast, K.lathe([[0.2, 0], [0.33, 0], [0.33, 0.22], [0.2, 0.22], [0.2, 0]], 32).rotateZ(Math.PI / 2).translate(AX - 0.22, 1.0, 0));
    if (K.hi) for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; b.add(MT.steel, K.cylX(0.016, 0.26, 6).translate(AX - 0.33, 1.0 + 0.27 * Math.cos(a), 0.27 * Math.sin(a))); } });
  // --- хөдөлгүүр, хөргөлт
  add("hood", (b) => {
    const xc = (HD.x0 + HD.x1) / 2, L = HD.x1 - HD.x0, zc = (HD.z0 + HD.z1) / 2, W = HD.z1 - HD.z0;
    b.add(MT.shell2, K.rbox(L, 0.06, W, 0.03).translate(xc, HD.y1 - 0.03, zc));
    for (const z of [HD.z0, HD.z1]) b.add(MT.shell2, K.box(L, HD.y1 - HD.y0, 0.04).translate(xc, (HD.y0 + HD.y1) / 2, z));
    b.add(MT.shell2, K.box(0.04, HD.y1 - HD.y0, W).translate(HD.x0, (HD.y0 + HD.y1) / 2, zc));
    if (K.hi) for (let i = 0; i < 7; i++) b.add(MT.dark, K.box(0.2, 0.025, 0.012).translate(HD.x0 + 0.5 + i * 0.3, HD.y1 - 0.3, HD.z1 + 0.006));
    for (const x of [HD.x0 + 0.9, HD.x0 + 1.9]) b.add(MT.dark, K.box(0.012, HD.y1 - HD.y0 - 0.12, 0.02).translate(x, (HD.y0 + HD.y1) / 2, HD.z1 + 0.01));
  });
  add("grille", (b) => { grilleF(K, MT, b, HD.x1 + 0.01, HD.y0 + 0.05, HD.y1 - 0.06, HD.z0 + 0.04, HD.z1 - 0.04, MT.dark); b.add(MT.paint2, K.box(0.05, 0.08, HD.z1 - HD.z0).translate(HD.x1 + 0.02,
      HD.y0 + 0.03, (HD.z0 + HD.z1) / 2)); });
  const RD = { x: 5.18, y0: 1.65, y1: 2.6, z0: -0.3, z1: 0.95 };
  add("rad", (b) => radF(K, MT, b, { x: RD.x, y0: RD.y0, y1: RD.y1, z0: RD.z0, z1: RD.z1, t: 0.16, f: 1 }), { sys: "cool" });
  add("cac", (b) => { b.add(MT.alu, K.box(0.07, 0.36, 1.05).translate(5.03, RD.y1 - 0.22, 0.32)); b.add(MT.hose, K.cylX(0.05, 0.2, 12).translate(4.95, RD.y1 - 0.1, 0.85)); }, { sys: "cool" });
  add("fan", (b) => fanF(K, MT, b, { x: 4.86, y: 2.1, z: 0.32, r: 0.4 }), { sys: "cool" });
  add("shroud", (b) => { b.add(MT.dark, K.lathe([[0.44, 0], [0.48, 0], [0.48, 0.16], [0.44, 0.16]], 32).rotateZ(-Math.PI / 2).translate(4.86, 2.1, 0.32));
    b.add(MT.dark, K.box(0.03, 0.9, 0.05).translate(4.98, 2.1, RD.z0 + 0.02)); b.add(MT.dark, K.box(0.03, 0.9, 0.05).translate(4.98, 2.1, RD.z1 - 0.02)); });
  add("eng", (b) => engineF(K, MT, b, EN));
  add("mount", (b) => { for (const x of [EN.x0 + 0.3, EN.x1 - 0.25]) for (const s of [-1, 1]) { b.add(MT.rubber, K.rbox(0.18, 0.1, 0.16, 0.02).translate(x, FR.y1 + 0.05, s * FR.z));
    b.add(MT.engD, K.box(0.14, 0.2, 0.12).translate(x, FR.y1 + 0.2, s * 0.3 + EN.z * 0.5)); } });
  const TC = [3.25, 2.42, 0.78];
  add("tc", (b) => turboF(K, MT, b, TC, 0.12, 1));
  add("af", (b) => { canF(K, MT, b, [3.85, HD.y1 + 0.2, -0.16], [4.6, HD.y1 + 0.2, -0.16], 0.17, MT.paint2, MT.black); for (const x of [3.95, 4.5]) b.add(MT.dark, K.box(0.06, 0.06, 0.3).translate(x,
      HD.y1 + 0.03, -0.16)); });
  add("intake", (b) => tubeF(K, MT.black, b, [[3.85, HD.y1 + 0.2, -0.16], [3.6, HD.y1 + 0.05, -0.05], [3.4, 2.55, 0.5], [TC[0] + 0.05, TC[1] + 0.1, TC[2] + 0.14]], 0.065));
  add("dpf", (b) => { canF(K, MT, b, [3.75, 2.45, 0.78], [4.55, 2.45, 0.78], 0.16, MT.steel); b.add(MT.dark, K.box(0.1, 0.06, 0.06).translate(4.15, 2.62, 0.78)); });
  add("exh", (b) => { tubeF(K, MT.iron, b, [[TC[0] + 0.05, TC[1] - 0.08, TC[2]], [3.45, 2.42, 0.8], [3.76, 2.45, 0.78]], 0.055);
    tubeF(K, MT.iron, b, [[4.55, 2.45, 0.78], [4.64, 2.55, 0.84], [4.66, 2.98, 0.85]], 0.05); b.add(MT.dark, K.cyl(0.07, 0.06, 0.04, 12).rotateZ(-0.5).translate(4.64, 3.0, 0.85)); });
  add("fuel", (b) => boxTankF(K, MT, b, { x: 3.05, y: 2.25, z: -1.05, l: 1.85, h: 0.55, w: 1.1, m: MT.paint, cap: [2.35, -1.4] }), { sys: "fuel" });
  add("ff", (b) => { b.add(MT.engD, K.rbox(0.26, 0.08, 0.1, 0.02).translate(EN.x0 + 0.6, EN.y - 0.02, EN.z - 0.48)); for (const dx of [-0.07, 0.07]) b.add(MT.white, K.cyl(0.045, 0.045, 0.22,
      14).translate(EN.x0 + 0.6 + dx, EN.y - 0.17, EN.z - 0.48));
    tubeF(K, MT.hose, b, [[2.6, 2.0, -0.55], [EN.x0 + 0.3, 1.9, -0.25], [EN.x0 + 0.6, EN.y, EN.z - 0.46]], 0.014); }, { sys: "fuel" });
  // --- дамжуулга
  add("tq", (b) => { b.add(MT.cast, K.lathe([[0.25, 0], [0.38, 0.05], [0.4, 0.26], [0.28, 0.34]], 28).rotateZ(Math.PI / 2).translate(EN.x0, EN.y - 0.05, EN.z)); });
  add("tx", (b) => { b.add(MT.cast, K.rbox(TXB.x1 - TXB.x0, TXB.h, TXB.w, 0.05).translate((TXB.x0 + TXB.x1) / 2, TXB.y, TXB.z));
    b.add(MT.cast, K.rbox(0.4, 0.42, 0.5, 0.04).translate(2.08, 1.1, 0.08)); for (const x of [TXB.x0 + 0.1, TXB.x1 - 0.1]) b.add(MT.cast, K.box(0.04, TXB.h + 0.03, TXB.w + 0.03).translate(x, TXB.y, TXB.z));
    for (const x of [1.83, 2.27]) b.add(MT.steel, K.cylX(0.1, 0.06, 16).translate(x, 1.0, 0)); });
  add("tcv", (b) => { b.add(MT.cast, K.rbox(0.36, 0.12, 0.4, 0.02).translate((TXB.x0 + TXB.x1) / 2, TXB.y + TXB.h / 2 + 0.06, TXB.z));
    for (let i = 0; i < 3; i++) b.add(MT.black, K.cyl(0.03, 0.03, 0.08, 10).translate(TXB.x0 + 0.1 + i * 0.12, TXB.y + TXB.h / 2 + 0.15, TXB.z + 0.1)); }, { sys: "hyd" });
  add("pbrk", (b) => { b.add(MT.steel, K.cylX(0.18, 0.03, 26).translate(2.34, 1.0, 0)); b.add(MT.red, K.rbox(0.1, 0.12, 0.14, 0.02).translate(2.34, 1.2, 0.08)); });
  add("s1", (b) => shaftF(K, MT, b, [2.38, 1.0, 0], [FXa - 0.42, R, 0], 0.06));
  add("s2", (b) => { shaftF(K, MT, b, [1.8, 1.0, 0], [0.55, 0.98, 0], 0.065); shaftF(K, MT, b, [0.45, 0.98, 0], [RXa + 0.42, R, 0], 0.065); });
  add("cbr", (b) => { b.add(MT.cast, K.rbox(0.18, 0.2, 0.3, 0.02).translate(0.5, 0.98, 0)); b.add(MT.dark, K.box(0.1, 0.24, 0.6).translate(0.5, 1.14, 0)); });
  // --- кузов ба гидравлик
  add("body", (b) => {
    const L = BD.x1 - BD.x0, xc = (BD.x0 + BD.x1) / 2;
    b.add(MT.paint, K.box(L - 0.4, 0.06, 1.6).translate(xc + 0.2, BD.yc + 0.03, 0)); b.add(MT.paint, K.beam([BD.x0 + 0.4, BD.yc + 0.03], [BD.x0, BD.ys], 1.6, 0.06, 0, 0.01));
    for (const s of [-1, 1]) {
      b.add(MT.paint, K.box(L, 0.06, BD.z - 0.8).translate(xc, BD.ys + 0.03, s * (BD.z + 0.8) / 2)); b.add(MT.paint, K.box(L - 0.4, BD.ys - BD.yc, 0.05).translate(xc + 0.2, (BD.yc + BD.ys) / 2, s * 0.8));
      b.add(MT.paint, K.box(L, BD.top - BD.ys, 0.06).translate(xc, (BD.ys + BD.top) / 2, s * BD.z)); b.add(MT.paint2, K.rbox(L + 0.04, 0.14, 0.16, 0.03).translate(xc, BD.top, s * (BD.z + 0.02)));
      for (let i = 0; i < 6; i++) b.add(MT.paint, K.box(0.08, BD.top - BD.ys - 0.1, 0.06).translate(BD.x0 + 0.5 + i * ((L - 1.0) / 5), (BD.ys + BD.top) / 2, s * (BD.z + 0.05)));
    }
    b.add(MT.paint, K.box(0.06, BD.top + 0.08 - BD.yc, 2 * BD.z).translate(BD.x1, (BD.top + 0.08 + BD.yc) / 2, 0));
    b.add(MT.paint, K.rbox(0.4, 0.07, 2 * BD.z + 0.08, 0.02).translate(BD.x1 + 0.17, BD.top + 0.08, 0));
    for (const x of [-3.9, -2.2, -0.6]) b.add(MT.paint2, K.box(0.12, 0.16, 1.5).translate(x, BD.yc - 0.06, 0));
    for (const s of [-1, 1]) { b.add(MT.paint2, K.box(L - 0.6, 0.14, 0.12).translate(xc, BD.yc - 0.06, s * 0.62)); b.add(MT.paint2, K.rbox(0.3, 0.26, 0.1, 0.02).translate(-4.75, 1.62, s * 0.78)); }
  });
  for (const [k, s] of [["bpin1", 1], ["bpin2", -1]]) add(k, (b) => { b.add(MT.steel, K.cylZ(0.06, 0.34, 12).translate(-4.75, 1.58, s * 0.7)); b.add(MT.dark, K.cylZ(0.09, 0.03, 12).translate(-4.75, 1.58, s * 0.88)); });
  for (const [k, s] of [["hc1", 1], ["hc2", -1]]) add(k, (b) => hcylF(K, MT, b, [0.75, 1.3, s * 0.7], [-0.95, 1.52, s * 0.7], 0.1, { e: 0.55 }), { sys: "hyd" });
  add("pump", (b) => hpumpF(K, MT, b, [2.12, 2.25, 0.6], 0.09, 2), { sys: "hyd" });
  add("htank", (b) => { boxTankF(K, MT, b, { x: 4.75, y: 1.6, z: 1.28, l: 1.0, h: 1.0, w: 0.65, m: MT.paint, cap: [4.45, 1.28] }); b.add(MT.glass, K.box(0.08, 0.3, 0.012).translate(4.95, 1.6, 1.61)); },
    { sys: "hyd" });
  add("hf", (b) => { b.add(MT.dark, K.cyl(0.08, 0.08, 0.06, 14).translate(5.0, 2.13, 1.28)); b.add(MT.white, K.cyl(0.07, 0.07, 0.28, 14).translate(5.0, 2.3, 1.28)); }, { sys: "hyd" });
  add("hv", (b) => valveF(K, MT, b, { x: 2.0, y: 1.95, z: 0.95, n: 3, ax: "x" }), { sys: "hyd" });
  for (const [k, z] of [["acc1", 1.0], ["acc2", 1.25]]) add(k, (b) => accF(K, MT, b, [1.95, 1.18, z], 0.1, 0.45), { sys: "hyd" });
  add("hose", (b) => {
    tubeF(K, MT.hose, b, [[4.4, 1.2, 1.1], [3.0, 1.25, 0.75], [2.4, 1.6, 0.66], [2.12, 2.15, 0.6]], 0.03);
    tubeF(K, MT.hose, b, [[2.12, 2.35, 0.65], [2.05, 2.25, 0.85], [2.0, 2.1, 0.95]], 0.024);
    for (const s of [-1, 1]) tubeF(K, MT.hose, b, [[1.95, 1.9, 0.95], [1.6, 1.42, s * 0.75], [0.9, 1.35, s * 0.78], [0.75, 1.3, s * 0.82]], 0.02);
    for (const s of [-1, 1]) tubeF(K, MT.hose, b, [[1.9, 1.9, 0.9], [AX + 0.95, 1.35, s * 0.62], [AX + 0.9, 1.3, s * 0.52]], 0.018);
  }, { sys: "hyd" });
  // --- цахилгаан ба автоматжуулалт
  add("bat", (b) => batF(K, MT, b, { x: 2.0, y: 1.35, z: -1.05, n: 2, ax: "z" }), { sys: "ele" });
  add("msw", (b) => mswF(K, MT, b, [1.68, 1.9, -1.05], [-1, 0]), { sys: "ele" });
  add("harn", (b) => { harnF(K, MT, b, [[2.0, 1.7, -1.05], [2.2, 1.75, -0.6], [3.0, 1.65, -0.45], [4.1, 1.9, -0.5], [4.2, 2.15, -1.05]]);
    harnF(K, MT, b, [[3.0, 1.65, -0.45], [EN.x1 - 0.1, 1.75, -0.25], [5.25, 2.4, -0.3], [5.5, 2.5, -0.8]], 0.016);
    harnF(K, MT, b, [[2.0, 1.7, -0.9], [AX, 1.3, -0.3], [0.4, 1.55, -0.42], [-4.5, 1.55, -0.42], [RR.x0 - 0.05, 1.45, -0.3]], 0.016); }, { sys: "ele" });
  add("ecu", (b) => ecuF(K, MT, b, [4.21, 2.15, -1.2], [-1, 0]), { sys: "ele" });
  add("fuse", (b) => { b.add(MT.black, K.rbox(0.06, 0.28, 0.24, 0.02).translate(4.21, 2.15, -1.5)); b.add(MT.grey, K.box(0.02, 0.24, 0.2).translate(4.175, 2.15, -1.5)); }, { sys: "ele" });
  add("alt", (b) => altF(K, MT, b, [EN.x1 - 0.12, EN.y + 0.18, EN.z - 0.4], 0.1), { sys: "ele", att: "eng" });
  add("st", (b) => starterF(K, MT, b, [EN.x0 + 0.3, EN.y - 0.3, EN.z - 0.42], 0.075), { sys: "ele", att: "eng" });
  add("lt1", (b) => lightF(K, MT, b, [CB.x1 + 0.08, CB.y1 - 0.12, -1.3], [1, 0], 0.9), { sys: "ele", att: "cab" });
  add("lt2", (b) => lightF(K, MT, b, [HD.x1 + 0.08, HD.y1 - 0.15, 0.78], [1, 0], 0.9), { sys: "ele", att: "hood" });
  add("lt3", (b) => lightF(K, MT, b, [RR.x0 - 0.2, 1.3, 0.55], [-1, 0], 0.9), { sys: "ele" });
  add("lt4", (b) => lightF(K, MT, b, [RR.x0 - 0.2, 1.3, -0.55], [-1, 0], 0.9), { sys: "ele" });
  add("bcn", (b) => beaconF(K, MT, b, [4.55, CB.y1 + 0.14, -1.35]), { sys: "ele", att: "cab" });
  add("cam1", (b) => camF(K, MT, b, [CB.x1 + 0.07, CB.y1 - 0.12, -0.6], [1, 0]), { sys: "ele", att: "cab" });
  add("cam2", (b) => camF(K, MT, b, [RR.x0 - 0.2, 1.62, 0], [-1, 0]), { sys: "ele" });
  add("scn1", (b) => scanF(K, MT, b, [5.72, 1.36, -1.42], [1, 0]), { sys: "ele" });
  add("scn2", (b) => scanF(K, MT, b, [RR.x0 - 0.12, 1.56, 0.62], [-1, 0]), { sys: "ele" });
  add("ant", (b) => antF(K, MT, b, [5.15, CB.y1 + 0.14, -0.62], 0.4), { sys: "ele", att: "cab" });
  add("horn", (b) => { b.add(MT.black, K.rbox(0.14, 0.12, 0.1, 0.02).translate(5.82, 1.1, 0.55)); b.add(MT.black, K.cylX(0.045, 0.05, 12).translate(5.91, 1.1, 0.55)); }, { sys: "ele" });
  // --- бүхээг ба гал унтраах
  add("cab", (b) => { cabF(K, MT, b, Object.assign({ sill: 0.55, door: -1 }, CB)); b.add(MT.paint2, K.box(0.5, CB.y0 - 0.55, 0.12).translate(4.8, (CB.y0 + 0.55) / 2 + 0.2, -0.5)); });
  add("seat", (b) => seatF(K, MT, b, [4.78, CB.y0 + 0.5, -1.02], 1), { att: "cab" });
  add("cons", (b) => consoleF(K, MT, b, [5.22, CB.y0 + 0.9, -1.02], 1), { att: "cab" });
  add("door", (b) => { const z = CB.z0 - 0.025, x0 = 4.4, x1 = 5.05; for (const y of [CB.y0 + 0.08, CB.y1 - 0.12]) b.add(MT.paint, K.box(x1 - x0, 0.06, 0.03).translate((x0 + x1) / 2, y, z));
    for (const x of [x0, x1]) b.add(MT.paint, K.box(0.06, CB.y1 - CB.y0 - 0.2, 0.03).translate(x, (CB.y0 + CB.y1) / 2 - 0.02, z)); b.add(MT.paint, K.box(x1 - x0, 0.5, 0.03).translate((x0 + x1) / 2, CB.y0 + 0.32, z));
    b.add(MT.steel, K.box(0.14, 0.03, 0.04).translate(x1 - 0.12, CB.y0 + 0.75, z - 0.02)); }, { att: "cab" });
  add("ac", (b) => acF(K, MT, b, [4.75, HD.y1, 0.35], 0.6, 0.55));
  add("wip", (b) => { b.add(MT.black, K.box(0.02, 0.6, 0.025).rotateX(0.55).translate(CB.x1 + 0.025, CB.y0 + 1.0, -1.05)); b.add(MT.black, K.cylX(0.04, 0.06, 10).translate(CB.x1 + 0.03, CB.y0 + 0.7, -0.9)); },
    { att: "cab" });
  add("mir1", (b) => mirrorF(K, MT, b, [CB.x1 - 0.05, CB.y1 - 0.4, CB.z0], [CB.x1 + 0.1, CB.y1 - 0.25, CB.z0 - 0.28]));
  add("mir2", (b) => mirrorF(K, MT, b, [HD.x1 - 0.05, HD.y1 - 0.1, HD.z1 + 0.05], [HD.x1 + 0.08, HD.y1 + 0.05, HD.z1 + 0.32]));
  add("lad", (b) => { ladderF(K, MT, b, [4.6, 0.3, CB.z0 - 0.35], [4.6, CB.y0 - 0.03, CB.z0 - 0.04], [0.18, 0, 0], MT.paint2); });
  add("rail", (b) => { for (const x of [4.32, 5.48]) b.add(MT.rail, K.rodG([x, CB.y0 + 0.2, CB.z0 - 0.07], [x, CB.y0 + 1.2, CB.z0 - 0.07], 0.02, 0.02, 8));
    b.add(MT.rail, K.rodG([2.1, HD.y1 + 0.05, HD.z1 - 0.05], [3.6, HD.y1 + 0.05, HD.z1 - 0.05], 0.02, 0.02, 8)); });
  add("ext", (b) => extF(K, MT, b, [4.1, 1.98, -1.55], 0.45));
  add("fss", (b) => { b.add(MT.red, K.lathe([[0.001, 0], [0.12, 0], [0.13, 0.03], [0.13, 0.55], [0.07, 0.62], [0.001, 0.62]], 18).translate(4.12, 1.55, -0.72));
    b.add(MT.black, K.rbox(0.12, 0.1, 0.1, 0.02).translate(4.12, 2.24, -0.72));
    tubeF(K, MT.red, b, [[4.12, 2.28, -0.72], [3.9, 2.55, -0.4], [3.4, 2.62, 0.0], [2.7, 2.6, 0.35]], 0.014); for (const x of [2.9, 3.4, 4.0]) b.add(MT.red, K.cyl(0.025, 0.02, 0.06, 8).translate(x, 2.58, 0.1)); });
  return CP;
}

/* ======================= эд анги ба ажлын байр ======================= */
const AREA = { x: [-6.5, 6.5], z: [2.6, 9] };
function scopes(c) {
  const { PR } = c;
  const tread = (o) => num("tread", "Хээний гүн", "мм", 40, [15, null], null, "Хээний гүн хэмжигч", AS({ d: 0, repN: "Шин солих" }, o));
  const wP = (k, n, dep, dir, ch) => pt(k, n, "колесо (шина, обод)", "29.5R29 ангиллын далд уурхайн шин ба обод: хурц чулуу, ус, шаварт ажиллана — хажуугийн зүсэлт, хээний гүн, даралтыг шалгана.",
    { cls: "w", crit: true, dep, dir, tool: { s: "Дугуй зөөгч, гайк эргүүлэгч", b: "Дугуй зөөгч, момент түлхүүр" }, fit: "Гайкыг нормын моментоор загалмай дарааллаар чангална", checks: ch });
  const press = num("p", "Хийн даралт", "кПа", 620, [590, 650], [520, 700], "Манометр", { on: "build", d: 0, fixN: "Даралт тохируулах" });
  const A_ = [
    pt("frame", "Хойд, урд рам ба суурилуулсан угсралтууд", "рамы с агрегатами", "Урд (тракторын) ба хойд (кузовын) хоёр рам: хөдөлгүүр, бүхээг, кузовыг даана. Нугасны хүзүү, гагнаасны ан цавыг шалгана.",
      { fixed: true, checks: [ndt("crack", "Нугасны хүзүү, рамын гагнаас (НК)", "Соронзон нунтгийн НК")] }),
    opr("chock", "Дугуйд хаалт тавьж, зогсоолын тоормос татах", "Хаалтыг авах", "Машиныг налуугүй, бэхэлгээтэй хэсэгт зогсоож, кузовыг буулгаад тоормос татна; дугуйн урд, хойно хаалт тавина.",
      { dep: ["lock"], tool: "Дугуйн хаалт" }),
    opr("lock", "Нугасны түгжих баарыг суулгах", "Түгжих баарыг авч, байрлалд нь бэхлэх", "Хугалагдах машин засварын үед хугарч хүнийг хавчих аюултай — нугасыг түгжих баараар заавал түгжинэ.",
      { dep: ["jack"], tool: "Түгжих баар, шплинт" }),
    opr("jack", "Рамыг домкратаар өргөж, тулгуурт суулгах", "Тулгуураас буулгах", "Даацад тохирсон домкратаар рамыг өргөж, баталгаат тулгуур дээр суулгана; зөвхөн домкратад тулгаж ажиллахыг хориглоно.",
      { dep: ["fw1", "fw2", "rw1", "rw2", "stc1", "stc2"], tool: "Гидравлик домкрат, тулгуур (≥ 50 т)" }),
    opr("bleed", "Тоормосны аккумуляторын даралтыг бууруулах", "Тоормосны агаарыг гаргаж, даралтыг шалгах",
      "Пүршин үйлчилгээт, гидравликаар суллагддаг (SAHR) тоормостой: гүүр салгахаас өмнө аккумуляторын даралтыг бууруулж, шугамыг таглана.",
      { dep: ["fax", "rax"], tool: "Даралт гаргах хэрэгсэл, таг", fixN: "Агаарыг дахин гаргах", checks: [go("brk", "Тоормосны даралт, гоожилт", "Манометр", { on: "build", fix: true })] }),
    wP("fw1", "Урд дугуй", ["fax"], [0.2, 0, 1.6], [tread(), press]), wP("fw2", "Урд дугуй", ["fax"], [0.2, 0, -1.6], [tread()]),
    wP("rw1", "Хойд дугуй", ["rax"], [-0.2, 0, 1.6], [tread(), press]), wP("rw2", "Хойд дугуй", ["rax"], [-0.2, 0, -1.6], [tread()]),
    pt("fax", "Урд гүүр", "передний мост", "Урд рамд хатуу бэхлэгдсэн гүүр: дифференциал, тэнхлэгийн гол, нойтон дисктэй тоормос, захын планетар редукторыг агуулна. Тосны түвшин, бэхэлгээг шалгана.",
      { dir: [0.4, -0.3, 0], tool: { s: "Тусгай тэрэг, кран", b: "Тусгай тэрэг" }, checks: [num("tq", "Гүүрний бэхэлгээний боолтын момент", "Н·м", 1350, [1250, 1450], [1000, 1600], "Момент түлхүүр",
          { on: "build", d: 0, fixN: "Дахин чангалах" })] }),
    pt("rax", "Хойд гүүр", "задний мост", "Хойд рамд бэхлэгдсэн гүүр: ачаатай үед машины жингийн ихэнхийг даана. Их биеийн ан цав, тосны түвшинг шалгана.",
      { dir: [-0.4, -0.3, 0], tool: { s: "Тусгай тэрэг, кран", b: "Тусгай тэрэг" }, checks: [ndt("crack", "Их биеийн ан цав (НК)", "Хэт авианы НК"),
        num("lvl", "Тосны түвшин (хяналтын нүхнээс доош)", "мм", 0, [-10, 5], [-35, 5], "Хэмжих саваа", { d: 0, fixN: "Тос нэмэх" })] }),
    ...[1, 2].map((i) => pt("stc" + i, "Жолооны (хугалах) цилиндр", "цилиндр рулевого управления", "Нугасны хоёр талын цилиндр: урд, хойд рамыг харьцуулан хугалж машиныг эргүүлнэ. Нүдний люфт, шток, гоожилтыг шалгана.",
      { cls: "stc", crit: true, dep: ["hpin1", "hpin2"], dir: [0, 0.3, i === 1 ? 1.1 : -1.1], checks: [go("play", "Нүдний люфт, шток, гоожилт", "Нүдэн үзлэг", { fix: true, fixN: "Втулка, битүүмжлэгч солих" })] })),
    ...[1, 2].map((i) => pt("hpin" + i, i === 1 ? "Нугасны дээд гол" : "Нугасны доод гол", "шкворень шарнира сочленения",
        "Урд, хойд рамыг холбох босоо гол ба конус холхивч: хугарах тэнхлэг. Холхивчийн завсар, голын элэгдлийг хэмжинэ.",
      { cls: "hpin", crit: true, dep: ["osc"], dir: [0, i === 1 ? 0.9 : -0.6, 0], checks: [num("gap", "Холхивчийн завсар", "мм", 0.15, [0, 0.35], [0, 0.6], "Индикатор", { d: 2, fixN: "Жийргээр тохируулах" })] })),
    pt("osc", "Савлах холхивч (oscillation)", "узел качания рам", "Хойд рам урд рамтай харьцуулан ±10° орчим савалж, тэгш бус замд дөрвөн дугуй газарт тулна. Холхивчийн завсар, тосолгоог шалгана.",
      { crit: true, dir: [-0.6, 0.5, 0], checks: [num("gap", "Тэнхлэгийн завсар", "мм", 0.3, [0, 0.8], [0, 1.2], "Индикатор", { d: 1, fixN: "Жийргээр тохируулах" })] }),
  ];
  const B_ = [
    pt("frame", "Урд рам (хөдөлгүүрийн тасалгаа)", "передняя рама, моторный отсек", "Хөдөлгүүр, радиатор, сав суух урд рамын хэсэг. Тулгуурын кронштейн, гагнаасыг шалгана.",
      { fixed: true, checks: [go("mnt", "Тулгуурын кронштейн, гагнаас", "Нүдэн үзлэг", { fix: true, fixN: "Гагнах" })] }),
    LIB.eloto({ dep: ["hood", "grille", "exh", "fuel", "ff", "af"] }), LIB.drain({ dep: ["rad", "eng", "cac"] }), LIB.hook({ dep: ["eng"] }),
    LIB.hood({ dep: ["eng", "tc", "shroud", "intake", "dpf"], dir: [0, 1.3, 0] }), LIB.grille({ dep: ["rad", "cac"], dir: [1.1, 0, 0] }),
    LIB.rad({ dir: [1.0, 0.7, 0] }), LIB.cac({ dir: [0.9, 1.2, 0] }), LIB.fan({ dep: ["eng"], dir: [0.6, 0.4, 0] }), LIB.shroud({ dep: ["fan", "rad"], dir: [0.8, 1.0, 0] }),
    LIB.eng({ dep: ["mount"], dir: [0, 2.0, 0.3], info: "Шугаман 6 цилиндртэй, турбо-цэнэглэгчтэй дизель (≈ 515 кВт ангилал): далд уурхайн агаарын чанарын шаардлагаар DPF-тэй. Шахалт, тосны шинжилгээ хийнэ." }),
    LIB.mount({ dir: [0, 0.4, 0] }), LIB.tc({ dep: ["eng"], dir: [0, 0.9, 0.8] }),
    LIB.af({ dir: [0, 0.9, -0.4] }), LIB.intake({ dep: ["af", "tc"], dir: [0, 1.1, -0.2] }), LIB.dpf({ dep: ["tc"], dir: [0.3, 1.2, 0.9] }), LIB.exh({ dep: ["dpf"], dir: [0.5, 0.5, 1.1] }),
    LIB.fuel({ dir: [0, 0.6, -1.0] }), LIB.ff({ dep: ["eng"], dir: [0, 0.3, -0.9] }),
  ];
  const C_ = [
    pt("frame", "Рам ба гүүрийн их бие", "рамы и картеры мостов", "Дамжуулгын эд анги суух урд, хойд рам ба гүүрний их бие. Хайрцгийн тулгуур, гүүрний бэхэлгээг шалгана.",
      { fixed: true, checks: [go("mnt", "Хайрцгийн тулгуур, гүүрний бэхэлгээ", "Нүдэн үзлэг", { fix: true, fixN: "Боолт чангалах" })] }),
    opr("tloto", "Дугуйд хаалт тавьж, гол таслуурыг таслах", "Хаалтыг авч, тэжээл өгөх", "Дамжуулгыг салгахад машин өнхрөх эрсдэлтэй: нугасыг түгжиж, дугуйд хаалт тавиад гол таслуурыг цоожилно.",
      { dep: ["s1", "s2", "tcv", "pbrk", "brk1", "brk2", "brk3", "brk4"], tool: "Дугуйн хаалт, цоож, пайз", fixN: "Тохируулах",
        checks: [go("shift", "Хурдны шилжилт, гоожилт", "Оношилгооны төхөөрөмж", { on: "build", fix: true })] }),
    opr("tdrain", "Хайрцаг, гүүрний тос юүлэх", "Тос дүүргэж, түвшинг шалгах", "Хурдны хайрцаг, гүүрний тосыг тавиур саванд юүлж, соронзон таглааны металл үртсийг шалгана.", { dep: ["tx", "fdiff",
        "rdiff"], tool: "Юүлэх тавиур сав" }),
    opr("thook", "Кран, дүүжлүүр холбох", "Дүүжлүүрийг салгах", "Хурдны хайрцгийг краноор, тэнцвэржүүлэх траверсаар өргөнө; ачааны доор зогсохгүй.", { dep: ["tx"], tool: "Кран, траверс" }),
    pt("tq", "Гидротрансформатор", "гидротрансформатор", "Хөдөлгүүрийн нисдэг дугуйнаас шингэнээр эргэлт дамжуулж, налуу өгсөхөд моментыг өсгөнө; түгжих муфттай. Гаралтын даралтыг шалгана.",
      { dir: [0, 0.8, 0.9], checks: [num("p", "Гаралтын даралт", "кПа", 480, [400, 560], [320, 640], "Манометр", { on: "build", d: 0, fixN: "Хавхлага тохируулах" })] }),
    pt("tx", "Хурдны хайрцаг (powershift) ба буулгах хайрцаг", "коробка передач с раздаточной коробкой",
        "Гидравлик муфтаар шилждэг хайрцаг ба буулгах араа: моментыг урд, хойд кардан руу хуваарилна. Муфтын даралтыг хэмжинэ.",
      { dep: ["tq"], dir: [-0.2, 0.9, 1.3], tool: { s: "Кран, траверс", b: "Кран, чиглүүлэх шон" },
        checks: [num("cp", "Муфтын даралт", "кПа", 1800, [1650, 1950], [1400, 2100], "Манометр", { d: 0, fixN: "Хавхлага тохируулах" }),
          go("oil", "Тосны шинжилгээ (металл хольц)", "Лабораторийн шинжилгээ", { fix: true, fixN: "Тос, шүүлтүүр солих" })] }),
    pt("tcv", "Хайрцгийн удирдлагын хавхлага", "блок управления коробкой", "Муфтуудыг соленоидоор удирдах хавхлагын блок; удирдлагын блокийн дохиогоор шилжинэ. Соленоидын эсэргүүцлийг хэмжинэ.",
      { sys: "hyd", dep: ["tx"], dir: [0, 0.9, 0.3], checks: [num("r", "Соленоидын эсэргүүцэл", "Ом", 8.5, [7, 10], null, "Мультиметр", { d: 1, repN: "Соленоид солих" })] }),
    pt("pbrk", "Зогсоолын тоормос", "стояночный тормоз", "Буулгах хайрцгийн гаралтын голд суусан пүршин үйлчилгээт дискэн тоормос: 1:7 налуу дээр ачаатай машиныг барина.",
      { crit: true, dep: ["tx"], dir: [0.4, -0.2, 0.8], checks: [num("pad", "Наалтын зузаан", "мм", 10, [6, null], null, "Штангенциркуль", { d: 1, repN: "Наалт солих" })] }),
    pt("s1", "Урд кардан гол", "передний карданный вал", "Буулгах хайрцгаас урд гүүрний дифференциал руу момент дамжуулна. Загалмайн люфтийг шалгана.",
      { dep: ["tx", "fdiff"], dir: [0.2, -0.3, 1.0], checks: [num("play", "Загалмайн люфт", "мм", 0.1, [0, 0.3], null, "Индикатор", { d: 2, repN: "Загалмай солих" })] }),
    pt("cbr", "Завсрын тулгуур холхивч", "промежуточная опора карданного вала", "Нугасыг дайрч гарах урт кардан голын завсрын тулгуур: хугарах, савлах үед голыг тэнхлэгт барина. Холхивчийн дуу, люфтийг шалгана.",
      { dir: [0, -0.4, 0.9], checks: [go("brg", "Холхивчийн дуу, резин тулгуур", "Нүдэн үзлэг, сонсох", { fix: true, repN: "Холхивч солих" })] }),
    pt("s2", "Хойд кардан гол (2 хэсэгтэй)", "задний карданный вал", "Буулгах хайрцгаас нугас, савлах холхивчийг дайрч хойд гүүр рүү момент дамжуулна. Шлиц, загалмайн люфтийг шалгана.",
      { dep: ["tx", "rdiff", "cbr"], dir: [0, -0.3, 1.4], checks: [num("play", "Загалмайн люфт", "мм", 0.1, [0, 0.3], null, "Индикатор", { d: 2, repN: "Загалмай солих" })] }),
    pt("fdiff", "Урд дифференциал", "передний дифференциал", "Гол араа ба хязгаарлагдмал гулсалттай (түгжигддэг) дифференциал: шавартай замд зүтгэлтийг хадгална. Араан завсарыг хэмжинэ.",
      { dir: [-0.6, 0, 1.4], checks: [num("bl", "Гол арааны завсар", "мм", 0.35, [0.25, 0.5], [0.15, 0.65], "Индикатор", { d: 2, fixN: "Завсар тохируулах" })] }),
    pt("rdiff", "Хойд дифференциал", "задний дифференциал", "Хойд гүүрний гол араа ба дифференциал: ачаатай үед хамгийн их моментыг дамжуулна. Араан завсар, тосны шинжилгээг хийнэ.",
      { dir: [0.6, 0, 1.4], checks: [num("bl", "Гол арааны завсар", "мм", 0.35, [0.25, 0.5], [0.15, 0.65], "Индикатор", { d: 2, fixN: "Завсар тохируулах" })] }),
    ...[1, 2, 3, 4].map((i) => pt("brk" + i, "Нойтон дисктэй тоормос (SAHR)", "многодисковый тормоз SAHR",
        "Пүршээр барьж, гидравликаар суллагддаг тосон дисктэй тоормос: даралт алдагдахад автоматаар барина. Дискний элэгдлийг хэмжинэ.",
      { cls: "brk", crit: true, dir: [0, 0.5, i % 2 ? 1.0 : -1.0], checks: [num("wear", "Дискний элэгдэл (заагчаар)", "мм", 1.0, [0, 2.5], null, "Элэгдлийн заагч", { d: 1, repN: "Диск солих" })] })),
  ];
  const D_ = [
    pt("frame", "Хойд рам (кузовын суурь)", "задняя рама", "Кузов, өргөх цилиндр, гүүр бэхлэгдэх хойд рам. Кузовын нугасны кронштейн, гагнаасыг шалгана.",
      { fixed: true, checks: [ndt("crack", "Кузовын нугасны кронштейн (НК)", "Соронзон нунтгийн НК")] }),
    opr("props", "Кузовыг тулгуураар бэхлэх", "Тулгуурыг авах", "Кузовын доор ажиллахаас өмнө тулгуураар бэхэлнэ; зөвхөн гидравлик цилиндрт найдахыг хориглоно.", { dep: ["depr"], tool: "Кузовын тулгуур (2)" }),
    opr("depr", "Гидравлик ба тоормосны даралтыг бууруулах", "Системийг ажиллуулж, агаарыг гаргах", "Хөдөлгүүрийг унтрааж, хөшүүргийг хөдөлгөн үлдэгдэл даралтыг гаргана; аккумуляторыг гаргах хавхлагаар хоосолно.",
      { dep: ["hose", "hc1", "hc2", "hv", "acc1", "acc2", "hf"], tool: "Манометр", fixN: "Агаарыг дахин гаргах", checks: [go("fn", "Кузовын өргөлт, гоожилт", "Ажиллуулж шалгах", { on: "build", fix: true })] }),
    opr("hook", "Кран, дүүжлүүр холбох (кузов)", "Дүүжлүүрийг салгах", "≈ 10 т кузовыг дөрвөн өргөх чихээр краноор жигд өргөнө; ачааны доор зогсохгүй.", { dep: ["body"], tool: "Кран, 4 салаа дүүжлүүр" }),
    pt("body", "Кузов (≈ 24 м³)", "кузов", "Элэгдэлд тэсвэртэй гангаар хийсэн кузов: голдоо гүн, дугуйн дээгүүр өргөн шалтай; нам өндөртэй далд уурхайн малталтад багтана. Шалны зузааныг хэмжинэ.",
      { crit: true, dir: [0, 2.0, 0], tool: { s: "Кран, 4 салаа дүүжлүүр", b: "Кран, чиглүүлэх олс" },
        checks: [num("t", "Шалны хуудасны зузаан", "мм", 18, [12, null], [10, null], "Хэт авианы зузаан хэмжигч", { d: 0, fixN: "Наалт гагнах", repN: "Шал солих" })] }),
    ...[1, 2].map((i) => pt("bpin" + i, "Кузовын нугасны гол", "ось шарнира кузова", "Кузовыг хойд рамд холбох хэвтээ гол: кузов эргэн өргөгдөнө. Голын элэгдэл, втулкийн завсрыг хэмжинэ.",
      { cls: "bpin", crit: true, dep: ["body"], dir: [-0.5, 0, i === 1 ? 0.8 : -0.8], checks: [num("gap", "Втулкийн завсар", "мм", 0.4, [0, 1], [0, 1.6], "Щуп", { d: 1, repN: "Втулка солих" })] })),
    ...[1, 2].map((i) => pt("hc" + i, "Кузов өргөх цилиндр", "цилиндр подъёма кузова", "Хоёр шатлалт цилиндр: кузовыг ≈ 70° хүртэл өргөж хүдрийг буулгана. Шток, суултыг шалгана.",
      { cls: "hc", crit: true, sys: "hyd", dep: ["body"], dir: [0, 0.4, i === 1 ? 1.2 : -1.2],
        checks: [num("drift", "Цилиндрийн суулт (10 мин)", "мм", 5, [0, 12], [0, 25], "Хэмжих тууз, секундомер", { d: 0, fixN: "Битүүмжлэгч солих" })] })),
    pt("pump", "Гидравлик насос", "гидронасос", "Буулгах хайрцгийн хөтлөгчөөс эргэх насос: жолоо, кузов, тоормосны системд тос өгнө.",
      { sys: "hyd", dir: [0, 0.7, 0.3], checks: [num("q", "Насосны урсгал (стенд)", "л/мин", 260, [235, null], [210, null], "Урсгал хэмжигч", { on: "build", d: 0, repN: "Насос солих" })] }),
    pt("htank", "Гидравлик сав", "гидробак", "Гидравлик тосны сав: амьсгалуур, түвшний шил, температур мэдрэгчтэй. Тосны цэвэршилтийг ISO кодоор хянана.",
      { sys: "hyd", dir: [0.3, 0.2, 0.9], checks: [num("iso", "Тосны цэвэршилт (ISO 4406, ≥4 мкм код)", "", 17, [0, 18], [0, 20], "Бөөмийн тоолуур", { d: 0, fixN: "Шүүж цэвэрлэх" })] }),
    pt("hf", "Буцах шугамын шүүлтүүр", "фильтр сливной линии", "Буцах тосыг цэвэрлэх шүүлтүүр, бөглөрлийн заагчтай. Даралтын уналтыг хэмжинэ.",
      { sys: "hyd", dep: ["htank"], dir: [0.3, 0.6, 0.3], checks: [num("dp", "Даралтын уналт", "кПа", 90, [0, 200], null, "Манометр", { d: 0, repN: "Элемент солих" })] }),
    pt("hv", "Кузов, жолооны хавхлага", "гидрораспределитель кузова и рулевого", "Кузовын өргөлт, жолооны цилиндрүүдэд тос хуваарилах хавхлагын блок; хамгаалах хавхлагатай.",
      { sys: "hyd", dir: [0, 0.6, 0.5], checks: [num("rp", "Хамгаалах хавхлагын даралт", "МПа", 21, [20, 22], [18, 23.5], "Манометр", { on: "build", d: 1, fixN: "Хавхлага тохируулах" })] }),
    ...[1, 2].map((i) => pt("acc" + i, "Тоормосны аккумулятор", "аккумулятор тормозной системы",
        "Азотоор цэнэглэсэн аккумулятор: насос зогссон ч тоормосыг хэд хэдэн удаа суллах нөөц даралтыг хадгална. Азотын даралтыг хэмжинэ.",
      { cls: "acc", crit: true, sys: "hyd", dir: [-0.4, 0.4, 0.2 * i], checks: [num("n2", "Азотын урьдчилсан даралт", "МПа", 9.0, [8.5, 9.5], [7.5, 10.5], "Цэнэглэх төхөөрөмж, манометр", { d: 1,
          fixN: "Азот цэнэглэх" })] })),
    pt("hose", "Гидравлик шланг ба хоолой", "РВД и трубопроводы",
        "Насос, хавхлага, цилиндр, аккумуляторыг холбох өндөр даралтын шланг. Гадна давхаргын элэгдэл, холбогчийн гоожилтыг шалгана; даралттай үед гараар хайхгүй.",
      { sys: "hyd", dep: ["pump", "htank", "hv"], dir: [0, 1.0, 0.8], checks: [go("hose", "Гадна давхарга, холбогч", "Нүдэн үзлэг", { fix: true, fixN: "Шланг солих" })] }),
  ];
  const E_ = [
    pt("frame", "Машины их бие (цахилгааны суурь)", "шасси, точки массы", "Цахилгаан тоноглол бэхлэгдэх рам, бүхээг, капот; газардуулгын (масс) цэгүүд энд холбогдоно. Масс цэгийн эсэргүүцлийг хэмжинэ.",
      { fixed: true, checks: [num("gnd", "Масс цэгийн эсэргүүцэл", "мОм", 1, [0, 5], [0, 20], "Микроомметр", { d: 1, fixN: "Цэвэрлэж чангалах" })] }),
    LIB.loto({ dep: ["ecu", "fuse", "alt", "st", "lt1", "lt2", "lt3", "lt4", "bcn", "cam1", "cam2", "scn1", "scn2", "ant", "horn"] }),
    LIB.bat({ dir: [0, -0.2, -1.0] }), LIB.msw({ dep: ["bat"], dir: [-0.7, 0.2, 0] }), LIB.harn({ dep: ["msw"], dir: [0, 1.0, -0.6] }),
    LIB.ecu({ dep: ["harn"], dir: [-0.6, 0.3, -0.3] }), LIB.fuse({ dep: ["harn"], dir: [-0.6, 0.1, 0] }), LIB.alt({ dep: ["harn"], dir: [0, 0.9, -0.7] }), LIB.st({ dep: ["harn"], dir: [0, -0.3, -0.9] }),
    LIB.lt("lt1", "Урд гэрэл (бүхээг)", { dep: ["harn"], dir: [0.7, 0.2, 0] }), LIB.lt("lt2", "Урд гэрэл (капот)", { dep: ["harn"], dir: [0.7, 0.2, 0.3] }),
    LIB.lt("lt3", "Хойд гэрэл", { dep: ["harn"], dir: [-0.7, 0, 0.3] }), LIB.lt("lt4", "Хойд гэрэл", { dep: ["harn"], dir: [-0.7, 0, -0.3] }),
    LIB.bcn({ dep: ["harn"], dir: [0, 0.7, 0] }), LIB.cam("cam1", { dep: ["harn"], dir: [0.7, 0.3, 0] }), LIB.cam("cam2", { dep: ["harn"], dir: [-0.7, 0.3, 0] }),
    ...[1, 2].map((i) => pt("scn" + i, i === 1 ? "Урд лазер сканнер" : "Хойд лазер сканнер", "лазерный сканер системы автоматизации",
      "Автомат удирдлагын системийн лазер сканнер: малталтын ханыг хэмжиж, машиныг замд нь барина, саадыг илрүүлнэ. Линзийг цэвэрлэж, тохируулгыг шалгана.",
      { cls: "scn", sys: "ele", dep: ["harn"], dir: [i === 1 ? 0.7 : -0.7, 0.3, 0], checks: [go("cal", "Линз, тохируулга, дохио", "Оношилгооны төхөөрөмж", { fix: true, fixN: "Цэвэрлэж тохируулах" })] })),
    LIB.ant({ n: "Холбоо, алсын удирдлагын антен", dep: ["harn"], dir: [0, 0.8, -0.3] }), LIB.horn({ n: "Дуут дохио", dep: ["harn"], dir: [0.6, 0, 0.3] }),
  ];
  const F_ = [
    pt("frame", "Урд рам ба бүхээгийн суурь", "передняя рама, основание кабины", "Бүхээг, шат, гал унтраах систем бэхлэгдэх урд рам; бүхээгийн резин дэрний суурийг шалгана.",
      { fixed: true, checks: [go("deck", "Бүхээгийн суурь, дэрний бэхэлгээ", "Нүдэн үзлэг", { fix: true, fixN: "Засварлах" })] }),
    opr("floto", "Хөдөлгүүрийг унтрааж, бүхээгийн тэжээлийг салгах", "Тэжээл өгч, бүхээгийн тоноглолыг шалгах",
      "Бүхээгийн эд ангид хүрэхээс өмнө хөдөлгүүрийг унтрааж, гол таслуурыг цоожилно; гал унтраах системийг санамсаргүй идэвхжихээс түгжинэ.",
      { dep: ["seat", "cons", "door", "wip", "fss"], tool: "Цоож, пайз, хамгаалах таг" }),
    opr("fhook", "Кран, дүүжлүүр холбох (бүхээг)", "Дүүжлүүрийг салгах", "Бүхээгийг дээврийн өргөх чихээр краноор жигд өргөнө.", { dep: ["cab"], tool: "Кран, дүүжлүүр" }),
    LIB.cab({ info: "Онхолдох (ROPS) ба унах чулуунаас (FOPS) хамгаалах намхан бүхээг; резин дэр дээр суурилна. Хүрээг гагнах, өрөмдөхийг хориглоно.", dir: [0.4, 1.4, -0.6] }),
    LIB.seat({ dep: ["cab"], dir: [0, 0.8, -0.8] }), LIB.cons({ dep: ["cab"], dir: [0.6, 0.6, -0.8] }), LIB.door({ dep: ["cab"], dir: [0, 0, -1.0] }),
    LIB.ac({ dir: [0, 0.8, 0.3] }), LIB.wip({ dep: ["cab"], dir: [0.6, 0.2, 0] }),
    LIB.mir({ k: "mir1", cls: "mir", dep: ["cab"], dir: [0.4, 0.2, -0.5] }), LIB.mir({ k: "mir2", cls: "mir", dep: ["cab"], dir: [0.4, 0.2, 0.5] }),
    LIB.lad({ dir: [0, 0, -0.9] }), LIB.rail({ n: "Бариул, хашлага", dir: [0, 0.6, -0.4] }), LIB.ext({ dir: [0, 0.4, -0.8] }), LIB.fss({ dir: [0, 0.8, -0.6] }),
  ];
  const chocks = (g) => PR.chocks(g, [[FXa, WZ, R, TF.W], [FXa, -WZ, R, TF.W], [RXa, WZ, R, TF.W], [RXa, -WZ, R, TF.W]]);
  const VM = { k: "all", n: "Машин", c: [0.3, 1.5, 0], h: [5.6, 1.6, 1.9], dir: [0.8, 0.45, 1] };
  return [
    { k: "A", n: "Рам, нугас ба явах анги", dir: [0.8, 0.45, 1], area: AREA, parts: A_,
      views: [VM, { k: "hinge", n: "Нугас", c: [AX, 1.15, 0.3], h: [0.9, 0.7, 0.9], dir: [0.4, 0.45, 1] }, { k: "axle", n: "Урд гүүр", c: [FXa, 1.0, 0.8], h: [1.1, 1.0, 1.0], dir: [0.4, 0.3, 1] },
        { k: "ex", n: "Задаргаа", c: [0.3, 1.6, 0.8], h: [6.0, 2.0, 2.8], dir: [0.7, 0.5, 1] }],
      ops: { chock: chocks, lock: (g) => PR.bar(g, [AX - 0.7, 1.62, 0.78], [AX + 0.75, 1.62, 0.72]),
        jack: (g) => PR.stands(g, [[FXa + 1.0, FR.y0, FR.z], [FXa + 1.0, FR.y0, -FR.z], [RXa - 1.1, RR.y0, RR.z], [RXa - 1.1, RR.y0, -RR.z]]),
        bleed: (g) => PR.gauge(g, [1.95, 1.75, 1.2], 2) },
      labels: [["Урд дугуй", "fw1", [FXa, 2 * R + 0.05, WZ]], ["Хойд дугуй", "rw1", [RXa, 2 * R + 0.05, WZ], { off: [0, 0.8, 0.4] }],
        ["Савлах холхивч", "osc", [AX - 0.22, 1.0, 0.3], { off: [-0.3, -0.5, 0.6], group: "wi" }], ["Жолооны цилиндр", "stc1", [AX + 0.2, 1.22, 0.78], { off: [0.2, -0.4, 0.6], group: "wi" }],
        ["Урд гүүр", "fax", [FXa, R - 0.1, 0.5], { off: [0.3, -0.5, 0.5], group: "wi" }]] },
    { k: "B", n: "Хөдөлгүүр ба DPF", dir: [0.6, 0.6, 1], area: AREA, parts: B_,
      views: [{ k: "bay", n: "Хөдөлгүүрийн тасалгаа", c: [3.7, 2.1, 0.3], h: [2.1, 1.0, 1.5], dir: [0.6, 0.6, 1] }, { k: "rad", n: "Радиатор", c: [5.2, 2.1, 0.3], h: [0.5, 0.7, 0.9], dir: [1, 0.35, 0.6] },
        VM, { k: "ex", n: "Задаргаа", c: [3.6, 2.6, 0.2], h: [2.6, 1.9, 2.2], dir: [0.6, 0.6, 1] }],
      ops: { loto: (g) => PR.tag(g, [1.6, 1.9, -1.05]), drain: (g) => PR.tray(g, [3.6, 1.5, 0.2], 1.6, 0.9, 1), hook: (g) => PR.hook(g, [3.55, 3.9, 0.3], [[2.75, 2.6, 0.3], [4.35, 2.6, 0.3]]) },
      labels: [["Дизель хөдөлгүүр", "eng", [3.5, 2.45, 0.3], { off: [0, 0.6, 0.4], group: "wi" }], ["DPF шүүлтүүр", "dpf", [4.15, 2.62, 0.78], { off: [0.2, 0.5, 0.4], group: "wi" }],
        ["Радиатор", "rad", [5.3, 2.4, 0.6], { off: [0.5, 0.3, 0.3] }], ["Агаар шүүгч", "af", [4.2, HD.y1 + 0.38, -0.16], { off: [0, 0.4, -0.2] }], ["Түлшний сав", "fuel", [3.05, 2.55, -1.05],
            { off: [-0.3, 0.4, -0.4] }]] },
    { k: "C", n: "Дамжуулга ба тоормос", dir: [0.3, 0.25, 1], area: AREA, parts: C_,
      views: [{ k: "drv", n: "Дамжуулга", c: [0.5, 1.2, 0.4], h: [3.0, 0.9, 1.2], dir: [0.3, 0.25, 1] }, { k: "tx", n: "Хурдны хайрцаг", c: [2.1, 1.5, 0.3], h: [0.8, 0.7, 0.7], dir: [0.4, 0.4, 1] },
        VM, { k: "ex", n: "Задаргаа", c: [0.4, 1.6, 1.0], h: [4.5, 1.6, 2.4], dir: [0.3, 0.5, 1] }],
      ops: { tloto: chocks, tdrain: (g) => PR.tray(g, [2.05, 0.6, 0], 1.2, 0.9, 1), thook: (g) => PR.hook(g, [2.08, 3.4, 0.25], [[1.9, 2.12, 0.25], [2.26, 2.12, 0.25]]) },
      labels: [["Хурдны хайрцаг", "tx", [2.08, 1.9, 0.56], { off: [0.2, 0.5, 0.5], group: "wi" }], ["Хойд кардан", "s2", [-0.8, 0.98, 0.07], { off: [0, -0.5, 0.6], group: "wi" }],
        ["Урд дифференциал", "fdiff", [FXa - 0.3, R + 0.2, 0.2], { off: [0.2, -0.5, 0.6], group: "wi" }], ["Хойд дифференциал", "rdiff", [RXa + 0.3, R + 0.2, 0.2], { off: [0, -0.5, 0.6], group: "wi" }]] },
    { k: "D", n: "Кузов ба гидравлик", dir: [-0.6, 0.55, 1], area: AREA, parts: D_,
      views: [{ k: "body", n: "Кузов", c: [-0.9, 1.9, 0.2], h: [5.0, 1.6, 2.4], dir: [-0.6, 0.55, 1] }, { k: "hyd", n: "Гидравлик", c: [2.6, 1.7, 0.9], h: [1.6, 0.8, 0.8], dir: [0.4, 0.45, 1] },
        VM, { k: "ex", n: "Задаргаа", c: [-0.5, 2.6, 0.6], h: [5.0, 2.6, 2.6], dir: [-0.5, 0.55, 1] }],
      ops: { props: (g) => PR.stands(g, [[-4.4, BD.ys - 0.04, 1.3], [-4.4, BD.ys - 0.04, -1.3]]), depr: (g) => PR.gauge(g, [2.0, 2.3, 1.2], 2),
        hook: (g) => PR.hook(g, [-1.9, 4.6, 0], [[-4.6, BD.top + 0.05, 1.5], [0.9, BD.top + 0.05, 1.5], [-4.6, BD.top + 0.05, -1.5], [0.9, BD.top + 0.05, -1.5]]) },
      labels: [["Кузов", "body", [-2.0, BD.top + 0.05, BD.z], { off: [0, 0.5, 0.3] }], ["Өргөх цилиндр", "hc1", [-0.1, 1.42, 0.7], { off: [0.2, -0.5, 0.6], group: "wi" }],
        ["Гидравлик сав", "htank", [4.75, 2.1, 1.6], { off: [0.3, 0.4, 0.4] }], ["Аккумулятор", "acc1", [1.95, 1.65, 1.0], { off: [-0.3, 0.5, 0.5], group: "wi" }],
        ["Кузовын нугас", "bpin1", [-4.75, 1.58, 0.88], { off: [-0.3, -0.4, 0.5], group: "wi" }]] },
    { k: "E", n: "Цахилгаан ба автоматжуулалт", dir: [0.6, 0.45, -1], area: AREA, parts: E_,
      views: [Object.assign({}, VM, { dir: [0.75, 0.45, -1] }), { k: "front", n: "Урд тал", c: [5.0, 1.8, -0.6], h: [0.9, 1.0, 1.2], dir: [1, 0.35, -0.5] },
        { k: "ex", n: "Задаргаа", c: [0.6, 1.8, -0.6], h: [6.0, 2.0, 2.4], dir: [0.6, 0.5, -1] }],
      ops: { loto: (g) => PR.tag(g, [1.6, 1.9, -1.05]) },
      labels: [["Батарей", "bat", [2.0, 1.7, -1.05], { off: [-0.2, 0.5, -0.5] }], ["Лазер сканнер", "scn1", [5.72, 1.5, -1.42], { off: [0.4, 0.3, -0.3] }],
        ["Удирдлагын блок", "ecu", [4.2, 2.15, -1.2], { off: [-0.4, 0.5, -0.3], group: "wi" }], ["Камер", "cam2", [RR.x0 - 0.2, 1.7, 0], { off: [-0.3, 0.4, -0.3] }],
        ["Антен", "ant", [5.15, CB.y1 + 0.5, -0.62]]] },
    { k: "F", n: "Бүхээг ба гал унтраах систем", dir: [0.7, 0.45, -1], area: AREA, parts: F_,
      views: [{ k: "cab", n: "Бүхээг", c: [4.9, 1.9, -1.0], h: [1.0, 1.0, 0.9], dir: [0.7, 0.45, -1] }, Object.assign({}, VM, { dir: [0.75, 0.45, -1] }),
        { k: "ex", n: "Задаргаа", c: [4.0, 2.2, -0.8], h: [2.4, 1.7, 2.2], dir: [0.6, 0.5, -1] }],
      ops: { fhook: (g) => PR.hook(g, [4.9, 4.4, -1.02], [[4.35, CB.y1 + 0.1, -1.55], [5.45, CB.y1 + 0.1, -1.55], [4.35, CB.y1 + 0.1, -0.5], [5.45, CB.y1 + 0.1, -0.5]]) },
      labels: [["ROPS/FOPS бүхээг", "cab", [4.9, CB.y1 + 0.1, CB.z0], { off: [0, 0.5, -0.4] }], ["Гал унтраах систем", "fss", [4.12, 2.2, -0.72], { off: [-0.4, 0.5, -0.4] }],
        ["Суудал", "seat", [4.75, CB.y0 + 0.95, -1.02], { group: "wi" }], ["Шат", "lad", [4.6, 0.55, CB.z0 - 0.25], { off: [0.3, -0.2, -0.5] }]] },
  ];
}

/* ======================= урсгал ======================= */
function flows() {
  const o = [
    { c: "fuel", pts: [[3.05, 2.0, -1.05], [2.6, 2.0, -0.55], [EN.x0 + 0.3, 1.9, -0.25], [EN.x0 + 0.6, EN.y, EN.z - 0.46], [EN.x0 + 0.9, EN.y + 0.1, EN.z - 0.3]], sp: 0.7 },
    { c: "mech", pts: [[EN.x1, EN.y, EN.z], [EN.x0, EN.y, EN.z], [2.3, 1.9, 0.25], [2.05, 1.2, 0.1], [2.38, 1.0, 0], [FXa - 0.42, R, 0], [FXa, R, 0]], sp: 1.1 },
    { c: "mech", pts: [[2.05, 1.2, 0.1], [1.8, 1.0, 0], [0.5, 0.98, 0], [RXa + 0.42, R, 0], [RXa, R, 0]], sp: 1.3 },
    { c: "cool", pts: [[EN.x1, EN.y + 0.3, EN.z], [5.1, 2.5, 0.5], [5.18, 2.5, 0.6], [5.18, 1.75, 0.6], [4.9, 1.75, 0.3], [EN.x1 - 0.1, EN.y - 0.2, EN.z]], sp: 0.9 },
    { c: "air", pts: [[4.6, HD.y1 + 0.2, -0.16], [3.85, HD.y1 + 0.2, -0.16], [3.6, HD.y1 + 0.05, -0.05], [3.4, 2.55, 0.5], [3.3, 2.52, 0.92]], sp: 0.9 },
    { c: "ele", pts: [[2.0, 1.7, -1.05], [2.2, 1.75, -0.6], [3.0, 1.65, -0.45], [4.1, 1.9, -0.5], [4.2, 2.15, -1.05]], sp: 0.8 },
    { c: "hyd", pts: [[4.4, 1.2, 1.1], [3.0, 1.25, 0.75], [2.4, 1.6, 0.66], [2.12, 2.15, 0.6], [2.05, 2.25, 0.85], [2.0, 2.1, 0.95], [1.6, 1.42, 0.75], [0.75, 1.3, 0.82]], sp: 1.0 },
  ];
  for (const s of [-1, 1]) o.push({ c: "mech", pts: [[s > 0 ? FXa : RXa, R, 0], [s > 0 ? FXa : RXa, R, 0.6], [s > 0 ? FXa : RXa, R, WZ]], sp: 0.8 });
  return o;
}

/* ======================= тооцоо ======================= */
const M0 = 44;                                                               // хоосон масс, т (ангиллын сургалтын утга)
const CALC = {
  v: { ma: 51, G: 14.3, RR: 2.5, P: 515, eta: 0.8, L: 2.0, tl: 6, vr: 12, ts: 8 },
  pr: { ma: [30, 60], G: [5, 20], RR: [1, 5], P: [300, 600], eta: [0.6, 0.9], L: [0.5, 5], tl: [2, 15], vr: [5, 25], ts: [4, 10] },
  params: [{ k: "ma", n: "Ачаа m", u: "т", min: 30, max: 60, step: 1, v: 51 }, { k: "G", n: "Налуу G (1:7 = 14.3%)", u: "%", min: 5, max: 20, step: 0.1, v: 14.3 },
    { k: "RR", n: "Өнхрөх эсэргүүцэл RR", u: "%", min: 1, max: 5, step: 0.5, v: 2.5 }, { k: "P", n: "Хөдөлгүүрийн чадал P", u: "кВт", min: 300, max: 600, step: 5, v: 515 },
    { k: "eta", n: "Дамжуулгын АҮК η", u: "", min: 0.6, max: 0.9, step: 0.01, v: 0.8 }, { k: "L", n: "Налуу замын урт L", u: "км", min: 0.5, max: 5, step: 0.1, v: 2 },
    { k: "tl", n: "Ачих, буулгах, эргэх хугацаа", u: "мин", min: 2, max: 15, step: 0.5, v: 6 }, { k: "vr", n: "Хоосон буух хурд", u: "км/ц", min: 5, max: 25, step: 1, v: 12 },
    { k: "ts", n: "Ээлжийн цэвэр ажлын цаг", u: "ц", min: 4, max: 10, step: 0.5, v: 8 }],
  act: "Өгсөх хурд, бүтээмжийг тооцох",
  get(c) {
    const TR = c.G + c.RR, F = ((M0 + c.ma) * 9.81 * TR) / 100, v = (c.P * c.eta) / F, vk = v * 3.6, tu = (c.L / vk) * 60, td = (c.L / c.vr) * 60, T = c.tl + tu + td;
    const n = 60 / T, Q = c.ma * n, Qs = Q * c.ts, H = c.L * 1000 * Math.sin(Math.atan(c.G / 100));
    return { TR, F, v, vk, tu, td, T, n, Q, Qs, H };
  },
  html(c) {
    const r = CALC.get(c);
    return `<b>Нийт эсэргүүцэл</b> TR = G + RR = ${nf(c.G, 1)} + ${nf(c.RR, 1)} = <b>${nf(r.TR, 1)}%</b><br>`
      + `<b>Шаардлагатай зүтгэх хүч</b> F = (m<sub>0</sub> + m)·g·TR = (${M0} + ${nf(c.ma, 0)}) т · 9.81 · ${nf(r.TR / 100, 3)} = <b>${nf(r.F, 0)} кН</b><br>`
      + `<b>Өгсөх хурд</b> v = P·η / F = ${nf(c.P, 0)}·${nf(c.eta, 2)} / ${nf(r.F, 0)} = ${nf(r.v, 2)} м/с = <b>${nf(r.vk, 1)} км/ц</b><br>`
      + `Өгсөх ${nf(r.tu, 1)} мин + буух ${nf(r.td, 1)} мин + ачих/буулгах ${nf(c.tl, 1)} мин = мөчлөг <b>${nf(r.T, 1)} мин</b> (${nf(r.n, 2)} рейс/ц); өргөх өндөр ≈ ${nf(r.H, 0)} м<br>`
      + `<b>Бүтээмж</b> Q = m·60/T = <b>${nf(r.Q, 0)} т/ц</b>; ээлжид ${nf(c.ts, 1)} ц × Q = <b>${nf(r.Qs, 0)} т/ээлж</b><br>`
      + `Налуу 1:7 (14.3%) дээр ачаатай машины хурд чадлаар хязгаарлагдана; уруудахдаа хурдыг тоормос, гидротрансформатороор барина (сургалтын утга).`;
  },
  read(c) { const r = CALC.get(c); return [["Зүтгэх хүч F", nf(r.F, 0), "кН"], ["Өгсөх хурд v", nf(r.vk, 1), "км/ц"], ["Мөчлөг T", nf(r.T, 1), "мин"], ["Бүтээмж", nf(r.Q, 0), "т/ц"],
    ["Ээлжийн бүтээмж", nf(r.Qs, 0), "т/ээлж"]]; },
};

/* ======================= малталтын хүрээ (зөвхөн дүрслэл) ======================= */
function tunnel(c) {
  const { K, MT, T, V } = c, g = new T.Group(), b = new K.Bag(), wz = 2.8, wh = 3.7, top = 5.3;
  const arch = []; for (let i = 0; i <= 16; i++) { const a = Math.PI * (i / 16); arch.push([0, wh + (top - wh) * Math.sin(a), wz * Math.cos(a)]); }
  const prof = [[0, 0.02, wz], [0, wh, wz], ...arch.slice(1, -1), [0, wh, -wz], [0, 0.02, -wz]];
  for (const x of [-7.6, 8.4]) b.add(MT.dark, K.tube(prof.map((p) => [x, p[1], p[2]]), 0.035, 60, 6));
  for (const z of [-wz, wz]) b.add(MT.dark, K.rodG([-7.6, 0.02, z], [8.4, 0.02, z], 0.03, 0.03, 6));
  b.bake(g);
  const tm = new T.MeshBasicMaterial({ color: "#46505a", transparent: true, opacity: 0.4, depthWrite: false });
  g.traverse((m) => { m.userData.noPick = true; m.userData.noBounds = true; if (m.isMesh) m.material = tm; }); g.visible = false; V.root.add(g);
  return { vis(on) { g.visible = !!on; }, dispose() { g.removeFromParent(); g.traverse((m) => { if (m.geometry) m.geometry.dispose(); }); tm.dispose(); } };
}

/* ======================= лаборатори ======================= */
function lab(X) {
  return machineLab(X, {
    title: "Sandvik Toro TH551i далд уурхайн машин: задлах, хэмжих, угсрах", bg: ["#8a949b", "#22282d"], seed: 37, ground: [18, 12], lsize: 0.1, flowR: 0.06,
    pal: { paint: "#e5ac10", paint2: "#2b2f33", frame: "#e5ac10", shell2: "#e5ac10", shell: "#e5ac10", rim: "#e5ac10", rail: "#2b2f33" },
    xrN: "Хөдөлгүүрийн бүрхүүлийг тунгалаг харуулах", flowN: "Урсгалын анимаци (түлш, агаар, чадал, гидравлик)",
    comps, scopes, flows, calc: CALC, extra: (c) => tunnel(c),
    intro: "«Ажлын байр»-аар үе шатыг сонгож, «Задралын зэрэг»-ээр задлан эд анги бүр дээр дарж нэр, үүргийг уншина. " +
      "«Задлах дасгал» — аюулгүй ажилбар, зөв дараалал, хэмжилт; «Угсрах дасгал» — эсрэг дараалал. Бүх норм — сургалтын утга.",
    goal: "Sandvik Toro TH551i ангиллын (≈ 51 т даац, ≈ 515 кВт — ангиллын сургалтын утга) далд уурхайн хугалагдах хүдэр тээврийн машиныг рам ба нугас, хөдөлгүүр ба DPF, " +
      "дамжуулга, кузов ба гидравлик, цахилгаан ба автоматжуулалт, бүхээг ба гал унтраах систем гэсэн бүх үе шатаар зөв дарааллаар задалж-угсран, засвар үйлчилгээний " +
      "хэмжилтийг нормтой харьцуулж шийдвэр гаргах; налуу замаар өгсөх хурд, мөчлөг, бүтээмжийг тооцох.",
    kit: ["Sandvik Toro TH551i ангиллын далд уурхайн машины сургалтын 3D загвар (ангиллын ерөнхий загвар)", "Кран, дүүжлүүр, дугуй зөөгч, гидравлик домкрат, тулгуур, нугасны түгжих баар",
      "Кузовын тулгуур, дугуйн хаалт, цоож ба пайз (LOTO), юүлэх тавиур сав", "Хэмжих хэрэгсэл: штангенциркуль, индикатор, щуп, хээний гүн хэмжигч, хэт авианы зузаан хэмжигч",
      "Манометр, азот цэнэглэх төхөөрөмж, урсгал хэмжигч, мультиметр, мегаомметр, оношилгооны төхөөрөмж", "Соронзон нунтгийн ба хэт авианы НК-ын хэрэгсэл"],
    theory: `<h4>Бүтэц</h4><p>Далд уурхайн хүдэр тээврийн машин нь нам өндөртэй, <b>хугалагдах</b> хоёр рамтай: урд (трактор) хэсэгт хөдөлгүүр, хурдны хайрцаг, бүхээг, хойд
хэсэгт <b>кузов</b> ба өргөх цилиндр суурилна. Нугасны босоо голоор машин хугарч эргэх ба <b>савлах холхивчоор</b> хойд рам ±10° орчим савалж дөрвөн дугуй газарт тулна.
Хоёр гүүр хоёулаа хөтлөгч, дугуйн захад <b>нойтон дисктэй SAHR тоормос</b> (пүршээр барьж, гидравликаар суллагдана) ба планетар редуктортой.</p>
<h4>Далд уурхайн онцлог</h4><p>Яндангийн хийг <b>DPF</b> шүүлтүүрээр цэвэрлэж малталтын агаарыг хамгаална; <b>автомат гал унтраах систем</b>, ROPS/FOPS бүхээг, камер, лазер
сканнер, алсын болон автомат удирдлагын антен суурилна. Машины өргөн, өндөр малталтын хэмжээнд багтах ёстой.</p>
<h4>Тооцоо</h4><p>Нийт эсэргүүцэл <b>TR = G + RR</b> (налуу ба өнхрөх эсэргүүцэл, %). Зүтгэх хүч <b>F = (m<sub>0</sub> + m)·g·TR</b>, өгсөх хурд <b>v = P·η/F</b>, мөчлөг
<b>T = t<sub>ачих</sub> + L/v + L/v<sub>буух</sub></b>, бүтээмж <b>Q = m·60/T</b> т/ц. Хоосон масс m<sub>0</sub> ≈ ${M0} т (ангиллын сургалтын утга).</p>
<h4>Засвар үйлчилгээ</h4><p>Шин, гүүрний бэхэлгээ, нугасны холхивчийн завсар, тоормосны дискний элэгдэл, аккумуляторын азотын даралт, кузовын шалны зузаан, цилиндрийн суулт,
DPF-ийн даралтын уналт, тусгаарлагчийн эсэргүүцлийг хэмжиж <b>Тэнцсэн / Засварлах / Солих</b> шийдвэр гаргана. Хэмжээ, норм — <b>сургалтын утга</b>; үйлдвэрлэгчийн
албан ёсны өгөгдөл, засварын гарын авлага биш.</p>`,
    safety: "Машиныг налуугүй, бэхэлгээтэй хэсэгт зогсоож кузовыг буулгана; нугасыг түгжих баараар түгжиж, дугуйд хаалт тавина. Хөдөлгүүрийг унтрааж, гол таслуурыг цоож, " +
      "пайзаар түгжинэ (LOTO); гал унтраах системийг санамсаргүй идэвхжихээс хамгаална. Тоормосны аккумулятор, гидравлик, азотын даралтыг бууруулсны дараа л холболтыг салгана. " +
      "Өргөгдсөн кузовын доор зөвхөн тулгуураар бэхэлсний дараа орно; DPF, яндан халуун — хөргөсний дараа ажиллана.",
    steps: ["«Ажлын байр»-аа сонгож (Рам ба нугас · Хөдөлгүүр ба DPF · Дамжуулга · Кузов ба гидравлик · Цахилгаан ба автоматжуулалт · Бүхээг), «Задралын зэрэг»-ээр эд анги бүрийн нэр, үүргийг уншина",
      "«Задлах дасгал»: аюулгүй ажилбараас (хаалт, нугасны түгжээ, LOTO, даралт бууруулах, кузовын тулгуур) эхлэн зөв дарааллаар салгаж, хэмжилтийг нормтой харьцуулна",
      "«Угсрах дасгал»: эсрэг дарааллаар угсарч, угсралтын дараах хэмжилтийг (даралт, урсгал, хүчдэл г.м.) шийднэ",
      "«Системийг өнгөөр ялгах», «Урсгалын анимаци»-г асааж түлш → хөдөлгүүр → хайрцаг → урд/хойд гүүр, насос → хавхлага → өргөх цилиндр урсгалыг мөрдөнө",
      "m, G, RR, P, η, L-г өөрчилж «Өгсөх хурд, бүтээмжийг тооцох»-ыг дарна: F = (m₀ + m)·g·(G + RR), v = P·η/F, Q = m·60/T"],
  });
}

L.sim("utk", (X) => lab(X));
})();
