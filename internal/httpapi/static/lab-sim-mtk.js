/* surgalt.mn — Лаборатори «Уурхайн автосамосвал (цахилгаан хөтлөгчтэй)»: бүтцийг задаргааны харагдацаар судлах, задлах/угсрах дасгал,
   засвар үйлчилгээний хэмжилт, дугуйн ачаалал · зүтгэх хүч · мөчлөг · бүтээмжийн тооцоо (mtk.930e, mtk.b75135, mtk.xde130, mtk.xde230,
   mtk.xde260). 3D — SGPro (lab-pro.js, three r187); задлах/угсрах — SGProAsm (lab-pro-asm.js).
   Ажлын байр: A Рам, явах анги · B Хөдөлгүүр · C Цахилгаан хөтлөгч · D Гидравлик, кузов · E Цахилгаан систем · F Бүхээг, тоноглол.
   Координат (1 = 1 м): x — машины дагуу (+x урагш), y — дээш (газар y = 0), z — хөндлөн (+z баруун тал; бүхээг −z, зүүн талд).
   Нэг параметрт бүтээгч + SPEC хүснэгт: хэмжээ, дугуй, бүхээгийн байрлал, кузовын хэлбэр, шат, хөдөлгүүрийн цилиндр/турбо, өнгө.
   Бүх хэмжээ, норм — сургалтын утга (үйлдвэрлэгчийн албан ёсны өгөгдөл биш); санамсаргүй тоо ашиглахгүй. */
(() => {
"use strict";
const L = window.SGLab;
if (!L || !L.sim) return;

const TAU = Math.PI * 2;
const nf = (v, d) => (Number.isFinite(v) ? v.toFixed(d) : "—");
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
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
  const sphere = (r, ws = 16, hs = 12) => new T.SphereGeometry(r, q(ws), q(hs));
  function shape(pts, holes = []) { const s = new T.Shape(pts.map((p) => new T.Vector2(p[0], p[1]))); for (const h of holes) s.holes.push(new T.Path(h.map((p) => new T.Vector2(p[0], p[1])))); return s; }
  const circ = (cx, cy, r, n = 32) => { const o = []; for (let i = 0; i < n; i++) { const a = (TAU * i) / n; o.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return o; };
  const ext = (sh, depth, bev = 0.003, cs = 12) => new T.ExtrudeGeometry(sh, { depth, bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelSegments: 1, curveSegments: q(cs) }).translate(0, 0, -depth / 2);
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
  // дөрвөн өнцөгт призм: Q — x-y хавтгайд (z0..z1 шахалт) · prismX: Q — [z, y] хос (x0..x1 шахалт)
  const prismZ = (Q, z0, z1) => hexa(Q.map((p) => [p[0], p[1], z0]).concat(Q.map((p) => [p[0], p[1], z1])));
  const prismX = (Q, x0, x1) => hexa(Q.map((p) => [x0, p[1], p[0]]).concat(Q.map((p) => [x1, p[1], p[0]])));
  // хавтан: x-y хавтгай дахь a→b хэрчмийн дагуу, зузаан t нь зүүн нормалын зүг, z0..z1
  function slab(a, b, t, z0, z1) {
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = (-dy / l) * t, ny = (dx / l) * t;
    return prismZ([[a[0], a[1]], [b[0], b[1]], [b[0] + nx, b[1] + ny], [a[0] + nx, a[1] + ny]], z0, z1);
  }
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
  return { T, hi, q, mat, Bag, prep, merge, box, rbox, cyl, cylX, cylZ, lathe, torus, tube, sphere, shape, circ, ext, XZ, poly, hexa, prismZ, prismX, slab, rodG, grp };
}

/* ======================= материал ======================= */
function mats(V, S) {
  const M = V.M, T = V.THREE;
  const keep = (m) => { m.userData.own = true; m.userData.keep = true; return m; };
  const std = (c, r, mt, o = {}) => keep(new T.MeshStandardMaterial(Object.assign({ color: c, roughness: r, metalness: mt }, o)));
  const pt = (c, r = 0.5) => M.paint(c, { rough: r, metal: 0.3, clear: 0.1 });
  return {
    // «тунгалаг» горимд нэвт харагдах (тусдаа материал): кузов, бүхээг, тавцан
    bodyP: std(S.bodyC, 0.55, 0.25), bodyD: std(0x2e3135, 0.6, 0.3), cabP: std(S.cabC, 0.42, 0.15), deckP: std(S.deckC, 0.5, 0.25),
    // «системийг өнгөөр ялгах» горимд өнгө солигдох
    sysH: std(0x1d2024, 0.72, 0.05), sysE: std(0x202327, 0.6, 0.05), sysC: std(0x30353a, 0.6, 0.2), sysF: std(0x30353a, 0.6, 0.2),
    tankF: std(S.frameC, 0.55, 0.3), tankH: std(S.frameC, 0.55, 0.3), radC: std(0x80878c, 0.45, 0.6),
    frame: pt(S.frameC, 0.55), deck: pt(S.deckC), rail: pt(S.railC, 0.45), yellow: pt("#e8b10f"), red: pt("#c0261d"), white: pt("#e6e6e0"),
    grey: pt("#8a9096"), lgrey: pt("#b9bec3"), dkgrey: pt("#4a4f55", 0.55), rim: pt(S.rimC || "#c9cbc6"), cab2: pt(S.cabC, 0.42),
    eng: M.paint("#5d6670", { rough: 0.5, metal: 0.45, clear: 0.05 }), engD: M.metal("#3d4247", 0.5), cast: M.cast("#6c7279"),
    steel: M.steel(), iron: M.metal("#55595d", 0.55), chrome: M.chrome(), alu: M.alu(), copper: M.metal("#b87333", 0.35),
    tyre: M.rubber(), rubber: M.plastic("#24272b", 0.86), black: M.plastic("#17191c", 0.6), lamp: M.plastic("#eef2f4", 0.15),
    amber: M.plastic("#f59e0b", 0.3), redL: M.plastic("#d61f1f", 0.3), greenL: M.plastic("#16a34a", 0.3), seat: M.plastic("#2b2f36", 0.75),
    glass: M.glass({ tint: "#bcd6e6", opacity: 0.3 }), mirror: M.metal("#dfe6ec", 0.05),
    vest: M.plastic("#f97316", 0.6), skin: M.plastic("#c99b76", 0.6), helmet: M.plastic("#f2f2f0", 0.35), pants: M.plastic("#24324a", 0.8),
    dim: M.plastic("#f5b400", 0.4), stand: pt("#e3a91a"),
  };
}
// системийн өнгө: [унтраалттай, асаалттай]
const SYSC = (S) => ({ sysH: [0x1d2024, 0xf97316], sysE: [0x202327, 0xfacc15], sysC: [0x30353a, 0x3b82f6], sysF: [0x30353a, 0x22c55e], tankF: [S.frameC, 0x4ade80],
  tankH: [S.frameC, 0xfb923c], radC: [0x80878c, 0x7fb4f5] });

/* ======================= загварууд (сургалтын ≈ утга) ======================= */
// pay — даац т, m0 — хоосон масс т, P — хөдөлгүүр кВт, Pret — цахилгаан тормозын чадал кВт, vmax км/ц, D — дугуйн гадна диаметр м, Tw — өргөн м,
// tcap — нэг дугуйн даац т, L/H/W — урт/өндөр/өргөн м, WB — тэнхлэг хоорондын зай, fo — урд унжилт, ftz/rtz — урд/хойд(хос) дугуйн төвийн z,
// deck — тавцангийн өндөр, cap — кузовын багтаамж м³ (овоолготой), f0/f1 — урд тэнхлэгт ногдох хувь (хоосон/ачаатай), kpa — дугуйн даралт
const SPEC = {
  "930e": { name: "Komatsu 930E-4SE", pay: 290, m0: 211, P: 2700, Pret: 4600, cyl: 18, turbo: 4, vmax: 64, tyre: "53/80R63", D: 4.03, Tw: 1.47, tcap: 92,
    L: 15.6, H: 7.4, W: 9.1, WB: 6.35, fo: 3.55, ftz: 3.35, rtz: 2.66, deck: 4.5, cap: 211, f0: 0.47, f1: 0.33, kpa: 700, fuel: 4920,
    body: "flat", stair: "diagR", cab: "mid", fans: 2, heat: false, grille: "h",
    deckC: "#e1a315", bodyC: "#e1a315", cabC: "#f2f2ee", railC: "#2b2e33", frameC: "#d99c12", rimC: "#c9cbc6" },
  b75135: { name: "BelAZ 75135", pay: 110, m0: 85, P: 1190, Pret: 1800, cyl: 16, turbo: 2, vmax: 64, tyre: "33.00R51", D: 3.07, Tw: 0.9, tcap: 37,
    L: 11.5, H: 5.9, W: 6.4, WB: 5.3, fo: 2.85, ftz: 2.4, rtz: 1.85, deck: 3.45, cap: 71, f0: 0.48, f1: 0.33, kpa: 650, fuel: 1900,
    body: "rib", stair: "ladderL", cab: "fwd", fans: 1, heat: true, grille: "v",
    deckC: "#d8661c", bodyC: "#d8661c", cabC: "#f2f2ee", railC: "#f4d03f", frameC: "#2f3236", rimC: "#d6d8d2" },
  xde130: { name: "XCMG XDE130", pay: 120, m0: 92, P: 1050, Pret: 1600, cyl: 12, turbo: 2, vmax: 55, tyre: "36.00R51", D: 3.18, Tw: 0.98, tcap: 41,
    L: 11.8, H: 6.1, W: 6.9, WB: 5.4, fo: 2.9, ftz: 2.55, rtz: 1.95, deck: 3.55, cap: 78, f0: 0.47, f1: 0.33, kpa: 650, fuel: 1800,
    body: "box", stair: "ladderL", cab: "fwd", fans: 1, heat: true, grille: "hv",
    deckC: "#f0c419", bodyC: "#f2f2ee", cabC: "#f2f2ee", railC: "#d8661c", frameC: "#33363a", rimC: "#c9cbc6" },
  xde230: { name: "XCMG XDE230", pay: 220, m0: 163, P: 1800, Pret: 3000, cyl: 16, turbo: 2, vmax: 56, tyre: "46/90R57", D: 3.6, Tw: 1.2, tcap: 70,
    L: 14.0, H: 7.0, W: 8.5, WB: 6.1, fo: 3.35, ftz: 3.1, rtz: 2.35, deck: 4.1, cap: 145, f0: 0.47, f1: 0.33, kpa: 700, fuel: 3400,
    body: "v", stair: "diagL", cab: "mid", fans: 2, heat: false, grille: "h",
    deckC: "#f2f2ee", bodyC: "#f0c419", cabC: "#f2f2ee", railC: "#f0c419", frameC: "#33363a", rimC: "#c9cbc6" },
  xde260: { name: "XCMG XDE260", pay: 240, m0: 172, P: 1900, Pret: 3300, cyl: 16, turbo: 4, vmax: 56, tyre: "50/80R57", D: 3.66, Tw: 1.3, tcap: 75,
    L: 14.5, H: 7.2, W: 8.8, WB: 6.3, fo: 3.45, ftz: 3.2, rtz: 2.45, deck: 4.2, cap: 160, f0: 0.47, f1: 0.33, kpa: 700, fuel: 3600,
    body: "dual", stair: "diagR", cab: "mid", fans: 2, heat: false, grille: "v",
    deckC: "#f0c419", bodyC: "#e36f1e", cabC: "#f2f2ee", railC: "#2b2e33", frameC: "#33363a", rimC: "#d6d8d2" },
};

// Хэмжээсүүд (s — 4.03 м дугуйтай харьцуулсан масштаб): рам, тавцан, кузов, хөдөлгүүр, бүхээг, сав, цилиндрийн тулгуур цэгүүд
function dims(S) {
  const s = S.D / 4.03, R = S.D / 2, g = { s, R };
  g.rr = 0.41 * R;
  g.xf = S.WB / 2; g.xr = -S.WB / 2; g.xF = g.xf + S.fo; g.xB = g.xF - S.L;
  g.dg = 0.1 * s; g.rzi = S.rtz - (S.Tw + g.dg) / 2; g.rzo = S.rtz + (S.Tw + g.dg) / 2; g.zHe = g.rzi - S.Tw / 2 - 0.08 * s;
  g.fz = 0.95 * s; g.fw = 0.3 * s; g.yF0 = 1.3 * s; g.yF1 = 2.45 * s; g.yR0 = R + 0.8 * s; g.yR1 = R + 1.55 * s;
  g.xT0 = g.xf - R - 0.3 * s; g.xT1 = g.xr + R + 0.45 * s; g.xFe = g.xr - 1.5 * s; g.xFr = g.xF - 0.6 * s; g.yBu = g.yF0 + 0.85 * s;
  g.yD = S.deck; g.dT = 0.1 * s; g.zDk = S.ftz + S.Tw / 2 + 0.14 * s; g.xDr = g.xf - R - 0.15 * s;
  g.yB = 2 * R + 0.2 * s; g.xBF = g.xf - R - 0.5 * s; g.xh = g.xr - 1.25 * s; g.yh = g.yR1 + 0.12 * s; g.W2 = S.W / 2; g.zSd = g.W2 - 0.12 * s;
  g.xW1 = g.xBF + 0.25 * s; g.yCan = S.H - 0.24 * s; g.yTF = S.H - 0.78 * s; g.xCan = g.xF - 0.2 * s;
  g.yTR = g.yB + (g.yTF - g.yB) * (S.body === "dual" ? 0.78 : 0.68);
  g.rise = { flat: 0.9, rib: 0.8, box: 0.75, v: 0.9, dual: 1.35 }[S.body] * s; g.xK = g.xh + (S.body === "dual" ? 1.0 : 0.6) * s; g.xBc = (g.xB + g.xCan) / 2;
  g.zS = S.ftz - S.Tw / 2 - 0.42 * s;
  g.xRad = g.xF - 0.5 * s; g.engL = ((S.cyl / 2) * 0.36 + 0.7) * s; g.xE1 = g.xRad - 1.2 * s; g.xE0 = g.xE1 - g.engL; g.yC = g.yF1 + 0.12 * s; g.yK = g.yC + 0.35 * s;
  g.radY0 = g.yF0 + 0.95 * s; g.radY1 = g.yD - 0.2 * s; g.radZ = 1.35 * s;
  g.xA1 = g.xE0 - 0.05 * s; g.xA0 = g.xA1 - 1.3 * s; g.rA = 0.66 * s; g.yA = g.yK;
  g.zH = g.fz + g.fw / 2 + 0.2 * s; g.xHl = g.xr + R + 0.55 * s; g.yHl = g.yR0 - 0.75 * s; g.xHu = g.xHl - 0.3 * s; g.yHu = g.yB - 0.35 * s;
  const f = 0.6 + 0.4 * s;
  g.cw = 2.0 * f; g.cl = 2.2 * f; g.ch = Math.min(2.2 * f, S.H - S.deck - 0.62 * s);
  g.xc = S.cab === "fwd" ? g.xf + 0.45 * s : g.xf - 0.25 * s; g.xc0 = g.xc - g.cl / 2; g.xc1 = g.xc + g.cl / 2;
  g.zc0 = -g.zDk + 0.55 * s; g.zc1 = g.zc0 + g.cw; g.zc = (g.zc0 + g.zc1) / 2;
  g.zI0 = g.zc1 + 0.15 * s; g.zI1 = g.zI0 + 1.7 * s; g.zG0 = g.zI1 + 0.2 * s; g.zG1 = Math.min(g.zDk - 0.35 * s, g.zG0 + 2.4 * s);
  g.xI0 = g.xDr + 0.15 * s; g.xI1 = g.xI0 + 2.2 * s; g.xG0 = g.xDr + 0.3 * s; g.xG1 = g.xE1 - 1.25 * s;
  g.xH0 = g.xE1 - 1.2 * s; g.xH1 = g.xE1 + 0.2 * s; g.zHh = 0.95 * s;
  g.xAF0 = g.xE1 + 0.35 * s; g.xAF1 = g.xF - 0.35 * s; g.yAF = g.yD + 0.38 * s; g.zAF = 1.05 * s; g.rAF = 0.3 * s;
  g.xM = g.xE1 + 0.75 * s; g.zM = g.zDk - 0.9 * s;
  g.xTk0 = g.xr + R + 0.15 * s; g.xTk1 = g.xf - R - 0.25 * s; g.zTk0 = g.zH + 0.6 * s; g.zTk1 = S.ftz + S.Tw / 2 - 0.25 * s; g.yTk0 = 1.5 * s; g.yTk1 = g.yR0 + 0.1 * s;
  g.xP = g.xT1 - 0.65 * s; g.yP = R + 0.15 * s;
  return g;
}

const num = (k, n, u, nom, ok, fix, tool, o = {}) => Object.assign({ k, n, u, nom, ok, tool, model: true }, fix ? { fix } : {}, o);
const go = (k, n, tool, o = {}) => Object.assign({ k, n, kind: "go", tool, model: true }, o);
const ndt = (k, n, tool, o = {}) => Object.assign({ k, n, kind: "ndt", tool, model: true }, o);
const r0 = (v) => Math.round(v);

/* ======================= лаборатори ======================= */
function lab(X, mode) {
  const SG = window.SGPro, KA = window.SGProAsm;
  if (!SG || !SG.view || !KA) throw new Error("3D үзүүлэгч ачаалагдсангүй");
  const S = SPEC[mode], G = dims(S), s = G.s, R = G.R, w = S.Tw;
  const TITLE = `Уурхайн автосамосвал ${S.name}: задлах, хэмжих, угсрах`;
  const V = SG.view(X, { title: TITLE, bg: ["#c8b89f", "#4a3d31"], pattern: SG.pattern && SG.pattern.blueprint });
  const T = V.THREE, K = kit(V), MT = mats(V, S), UP = new T.Vector3(0, 1, 0);
  const labels = [];
  const label = (text, parent, pos, o = {}) => { const a = new T.Object3D(); a.position.set(pos[0], pos[1], pos[2]); parent.add(a); const l = V.label(text, a, Object.assign({ group: "wl", size: 0.08, off: [0, 0.35, 0] },
    o)); labels.push(l); return l; };
  const labelW = (text, obj, wp, o) => { obj.updateMatrixWorld(true); const p = obj.worldToLocal(new T.Vector3(wp[0], wp[1], wp[2])); return label(text, obj, [p.x, p.y, p.z], o); };
  const pick0 = (g) => { g.traverse((m) => { m.userData.noPick = true; }); return g; };
  const part = (name, fill, extra) => { const b = new K.Bag(); fill(b); return K.grp(b, name, extra); };
  // ажлын байр хооронд хуваалцах геометр: түлхүүр бүрийн Bag-ийг нэг удаа нэгтгэж, ажлын байр бүрд зөвхөн Mesh шинээр үүсгэнэ
  const GC = new Map();
  const shared = (key, fill) => { let L = GC.get(key); if (!L) { const b = new K.Bag(); fill(b); L = b.list(); GC.set(key, L); } return L.map(([geo, mt]) => new T.Mesh(geo, mt)); };
  const sharedIn = (key, fill, parent) => { for (const m of shared(key, fill)) parent.add(m); return parent; };

  /* ---- зурах туслах (дэлхийн координат) ---- */
  const bx = (b, mt, x0, x1, y0, y1, z0, z1, r = 0) => {
    const W = Math.abs(x1 - x0), H = Math.abs(y1 - y0), D = Math.abs(z1 - z0); if (W < 1e-4 || H < 1e-4 || D < 1e-4) return;
    b.add(mt, (r > 0 ? K.rbox(W, H, D, r) : K.box(W, H, D)).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2));
  };
  const bz = (b, mt, x0, x1, y0, y1, z0, z1, r = 0) => { bx(b, mt, x0, x1, y0, y1, z0, z1, r); bx(b, mt, x0, x1, y0, y1, -z1, -z0, r); };
  const cX = (b, mt, r, x0, x1, y, z, seg = 20) => b.add(mt, K.cylX(r, Math.abs(x1 - x0), seg).translate((x0 + x1) / 2, y, z));
  const cY = (b, mt, r, y0, y1, x, z, seg = 20) => b.add(mt, K.cyl(r, r, Math.abs(y1 - y0), seg).translate(x, (y0 + y1) / 2, z));
  const cZ = (b, mt, r, z0, z1, x, y, seg = 20) => b.add(mt, K.cylZ(r, Math.abs(z1 - z0), seg).translate(x, y, (z0 + z1) / 2));
  const rod = (b, mt, a, c, r, seg = 12) => b.add(mt, K.rodG(a, c, r, r, seg));
  const tb = (b, mt, pts, r, seg = 24, rad = 8) => b.add(mt, K.tube(pts, r, seg, rad));
  // рамын лонжероны доод (lo) / дээд ирмэгийн өндөр x цэгт
  const railY = (x, lo) => { const a = lo ? G.yF0 : G.yF1, c = lo ? G.yR0 : G.yR1; if (x >= G.xT0) return a; if (x <= G.xT1) return c; return a + ((G.xT0 - x) / (G.xT0 - G.xT1)) * (c - a); };
  // хашлага (1.05 м): A, C — [x, z]; gaps — хэсгийн завсар (шат орох)
  const RH = 1.05, RT = 0.024;
  function railSeg(b, mt, A, C, y0) {
    const l = Math.hypot(C[0] - A[0], C[1] - A[1]), n = Math.max(1, Math.round(l / 1.4));
    for (let i = 0; i <= n; i++) { const t = i / n; cY(b, mt, RT, y0, y0 + RH, A[0] + (C[0] - A[0]) * t, A[1] + (C[1] - A[1]) * t, 8); }
    for (const f of [0.5, 1]) rod(b, mt, [A[0], y0 + RH * f, A[1]], [C[0], y0 + RH * f, C[1]], RT, 8);
  }
  const segs = (a, c, gaps) => { let out = [[a, c]]; for (const [g0, g1] of gaps) out = out.flatMap(([p, q]) => (g1 <= p || g0 >= q ? [[p, q]] : [[p, g0], [g1, q]].filter(([u, v]) => v - u > 0.2))); return out; };
  const railX = (b, mt, z, x0, x1, y0, gaps = []) => segs(x0, x1, gaps).forEach(([a, c]) => railSeg(b, mt, [a, z], [c, z], y0));
  const railZ = (b, mt, x, z0, z1, y0, gaps = []) => segs(z0, z1, gaps).forEach(([a, c]) => railSeg(b, mt, [x, a], [x, c], y0));
  function ladder(b, mt, p0, p1, ax, wd) {
    const off = (p, d) => (ax === "x" ? [p[0] + d, p[1], p[2]] : [p[0], p[1], p[2] + d]);
    for (const d of [-wd / 2, wd / 2]) rod(b, mt, off(p0, d), off(p1, d), 0.03, 8);
    const n = Math.max(2, Math.round((p1[1] - p0[1]) / 0.3));
    for (let i = 1; i < n; i++) { const p = lerp3(p0, p1, i / n); rod(b, MT.dkgrey, off(p, -wd / 2), off(p, wd / 2), 0.02, 6); }
  }

  /* ---- дугуй: радиаль уурхайн дугуй (хээтэй), обод, диск ---- */
  const rr = G.rr, th = R - rr, Rb = R - 0.022 * S.D;
  const TP = [[rr, -0.4 * w], [rr + 0.12 * th, -0.47 * w], [rr + 0.5 * th, -0.5 * w], [rr + 0.82 * th, -0.48 * w], [R - 0.06 * th, -0.43 * w], [Rb, -0.37 * w], [Rb, 0.37 * w],
    [R - 0.06 * th, 0.43 * w], [rr + 0.82 * th, 0.48 * w], [rr + 0.5 * th, 0.5 * w], [rr + 0.12 * th, 0.47 * w], [rr, 0.4 * w], [rr, -0.4 * w]];
  const LUG = (() => {
    const N = K.hi ? 34 : 22, d = 0.024 * S.D, pitch = (TAU * Rb) / N, gs = [];
    for (let i = 0; i < N; i++) for (const sd of [-1, 1]) {
      const a = ((i + (sd > 0 ? 0.5 : 0)) * TAU) / N;
      gs.push(K.prep(K.box(d, pitch * 0.5, 0.4 * w).rotateX(sd * 0.32).translate(Rb + d / 2 - 0.002 * S.D, 0, sd * 0.21 * w).rotateZ(a)));
    }
    return K.merge(gs);
  })();
  const RIMP = [[0.93 * rr, -0.45 * w], [rr + 0.045 * R, -0.45 * w], [rr + 0.045 * R, -0.39 * w], [rr, -0.36 * w], [rr, 0.36 * w], [rr + 0.045 * R, 0.39 * w],
    [rr + 0.045 * R, 0.45 * w], [0.93 * rr, 0.45 * w], [0.93 * rr, -0.45 * w]];
  const DISCP = [[0.3 * rr, 0.1 * w], [0.94 * rr, 0.1 * w], [0.94 * rr, 0.18 * w], [0.3 * rr, 0.18 * w], [0.3 * rr, 0.1 * w]];
  function wheelInto(b, x, z, sd, front) {
    const rot = sd > 0 ? Math.PI / 2 : -Math.PI / 2;
    b.add(MT.tyre, K.lathe(TP, 56).rotateX(Math.PI / 2).translate(x, R, z));
    b.add(MT.tyre, LUG.clone().translate(x, R, z));
    b.add(MT.rim, K.lathe(RIMP, 44).rotateX(rot).translate(x, R, z));
    b.add(MT.rim, K.lathe(DISCP, 36).rotateX(rot).translate(x, R, z));
    if (front) b.add(MT.cast, K.lathe([[0.3 * rr, 0], [0.3 * rr, 0.06 * w], [0.2 * rr, 0.15 * w], [0.001, 0.17 * w]], 28).rotateX(rot).translate(x, R, z + sd * 0.18 * w));
    if (K.hi) for (let i = 0; i < 18; i++) { const a = (i * TAU) / 18; b.add(MT.steel, K.cylZ(0.025 * s, 0.05 * s, 6).translate(x + 0.36 * rr * Math.cos(a), R + 0.36 * rr * Math.sin(a), z + sd * 0.2 * w)); }
    b.add(MT.steel, K.cylZ(0.015 * s, 0.09 * s, 6).translate(x + 0.8 * rr, R, z + sd * 0.2 * w));
  }

  /* ======================= нэгжийн бүтээгчид (BU[нэгж](bag)) ======================= */
  const BU = {};
  // --- рам ---
  BU.frame = (b) => {
    const { fz, fw, yF0, yF1, yR0, yR1, xT0, xT1, xFe, xFr } = G, zi = fz - fw / 2, zo = fz + fw / 2;
    const prof = [[xFr, yF0], [xFr, yF1], [xT0, yF1], [xT1, yR1], [xFe, yR1], [xFe, yR0], [xT1, yR0], [xT0, yF0]];
    for (const sd of [-1, 1]) {
      b.add(MT.frame, K.ext(K.shape(prof), fw, 0.012 * s).translate(0, 0, sd * fz));
      // нугасны чих, тулгуурууд
      bx(b, MT.frame, G.xh - 0.22 * s, G.xh + 0.22 * s, yR1 - 0.05 * s, G.yh + 0.17 * s, sd * zi, sd * zo, 0.03 * s);
      const yb = railY(G.xHl, 1);
      bx(b, MT.frame, G.xHl - 0.2 * s, G.xHl + 0.2 * s, G.yHl - 0.17 * s, yb + 0.25 * s, sd * zo, sd * (zo + 0.1 * s), 0.02 * s);
      bx(b, MT.frame, G.xHl - 0.2 * s, G.xHl + 0.2 * s, G.yHl - 0.17 * s, yb + 0.25 * s, sd * (G.zH + 0.2 * s), sd * (G.zH + 0.3 * s), 0.02 * s);
      bx(b, MT.frame, G.xHl - 0.2 * s, G.xHl + 0.2 * s, yb, yb + 0.25 * s, sd * zo, sd * (G.zH + 0.3 * s), 0.02 * s);
      cZ(b, MT.steel, 0.07 * s, sd * zo, sd * (G.zH + 0.32 * s), G.xHl, G.yHl, 12);
      bx(b, MT.frame, G.xf - 0.35 * s, G.xf + 0.35 * s, yF1 + 0.55 * s, yF1 + 0.95 * s, sd * zi, sd * (G.zS + 0.32 * s), 0.04 * s);
      bx(b, MT.frame, G.xf - 0.3 * s, G.xf + 0.3 * s, yF1 - 0.05 * s, yF1 + 0.6 * s, sd * zi, sd * (zo + 0.05 * s), 0.03 * s);
      bx(b, MT.frame, G.xf + 1.1 * s, G.xf + 1.4 * s, R, R + 0.3 * s, sd * zo, sd * (zo + 0.16 * s), 0.02 * s);
    }
    const cross = (x, y0, y1, d) => bx(b, MT.frame, x - d / 2, x + d / 2, y0, y1, -zi, zi);
    cross(xFr + 0.2 * s, yF0, yF0 + 0.55 * s, 0.35 * s); cross(G.xf, yF0, yF0 + 0.45 * s, 0.4 * s);
    cross(G.xP, yR0 - 0.05 * s, yR1 - 0.1 * s, 0.45 * s); cross(G.xr - 0.85 * s, yR0, yR1 + 0.4 * s, 0.5 * s); cross(xFe + 0.2 * s, yR0, yR1, 0.4 * s);
    bx(b, MT.frame, G.xP - 0.28 * s, G.xP + 0.28 * s, G.yP + 0.18 * s, yR0, -0.42 * s, 0.42 * s, 0.03 * s);
    bx(b, MT.frame, G.xr - 0.57 * s, G.xr - 0.33 * s, yR0 - 0.2 * s, yR0 + 0.05 * s, zi, zo);
    if (K.hi) for (const sd of [-1, 1]) for (let x = xFe + 0.4 * s; x < xFr - 0.2 * s; x += 0.9 * s)
      bx(b, MT.frame, x - 0.04 * s, x + 0.04 * s, railY(x, 1) + 0.08 * s, railY(x, 0) - 0.08 * s, sd * zo, sd * (zo + 0.02 * s));
  };
  // --- тавцан, бампер, «морины хомут» ---
  const ST = (() => {
    const t = S.stair, sd = t === "diagR" ? 1 : -1;
    if (t === "ladderL") return { t, gapF: [[-G.zDk, -G.zDk + 0.95 * s], [G.zDk - 0.95 * s, G.zDk]] };
    const zA = sd * (G.zDk - 0.45 * s), zT = -sd * (G.zDk - 1.25 * s);
    return { t, sd, zA, zT, x0: G.xF + 0.14 * s, x1: G.xF + 0.86 * s, gapF: [[zT - 0.45 * s, zT + 0.45 * s]] };
  })();
  const E2 = { side: S.stair === "diagL" ? -1 : 1, vert: S.stair !== "ladderL" };
  const e2gap = (sd) => (E2.vert && E2.side === sd ? [[G.xDr + 0.05 * s, G.xDr + 0.7 * s]] : []);
  BU.deck = (b) => {
    const { xDr, xF, yD, dT, zDk, xH0, xH1, zHh, xFr } = G, P = MT.deckP;
    bx(b, MT.deck, xFr, xF + 0.1 * s, G.yF0 - 0.1 * s, G.yBu, -(zDk - 0.25 * s), zDk - 0.25 * s, 0.06 * s);
    for (const sd of [-1, 1]) {
      bx(b, MT.dkgrey, xF + 0.1 * s, xF + 0.3 * s, G.yF0 + 0.15 * s, G.yF0 + 0.45 * s, sd * 0.7 * s - 0.13 * s, sd * 0.7 * s + 0.13 * s);
      cY(b, MT.steel, 0.05 * s, G.yF0 + 0.1 * s, G.yF0 + 0.5 * s, xF + 0.24 * s, sd * 0.7 * s, 10);
    }
    bx(b, P, xDr, xH0, yD - dT, yD, -zDk, zDk); bx(b, P, xH1, xF, yD - dT, yD, -zDk, zDk);
    bx(b, P, xH0, xH1, yD - dT, yD, zHh, zDk); bx(b, P, xH0, xH1, yD - dT, yD, -zDk, -zHh);
    bx(b, P, xF - 0.05 * s, xF, yD - 0.32 * s, yD - dT, -zDk, zDk); bz(b, P, xDr, xF, yD - 0.32 * s, yD - dT, zDk - 0.05 * s, zDk);
    for (const x of [xDr + 0.18 * s, G.xRad - 0.62 * s]) {
      bx(b, MT.frame, x - 0.14 * s, x + 0.14 * s, yD - 0.34 * s, yD - dT, -(zDk - 0.05 * s), zDk - 0.05 * s);
      bz(b, MT.frame, x - 0.14 * s, x + 0.14 * s, G.yF1 - 0.3 * s, yD - 0.34 * s, 1.15 * s, 1.45 * s);
      bz(b, MT.frame, x - 0.14 * s, x + 0.14 * s, G.yF1 - 0.3 * s, G.yF1 + 0.05 * s, G.fz + G.fw / 2, 1.15 * s);
    }
    for (const z of [zDk - 0.16 * s, 1.3 * s]) bz(b, MT.frame, xDr, xF - 0.1 * s, yD - 0.3 * s, yD - dT, z - 0.1 * s, z + 0.1 * s);
    bz(b, MT.frame, G.xRad - 0.3 * s, xF - 0.12 * s, G.radY0 - 0.1 * s, yD - 0.3 * s, G.radZ + 0.12 * s, G.radZ + 0.18 * s);
    bz(b, MT.rubber, xDr - 0.04 * s, xDr, 0.9 * s, yD - 0.32 * s, S.ftz - w / 2, S.ftz + w / 2);
    if (K.hi) for (let i = 1; i < 12; i++) { const x = xDr + ((xF - xDr) * i) / 12; if (x > xH0 - 0.1 * s && x < xH1 + 0.1 * s) continue;
      bx(b, MT.deck, x - 0.015 * s, x + 0.015 * s, yD, yD + 0.012 * s, -zDk + 0.1 * s, zDk - 0.1 * s); }
    railX(b, MT.rail, zDk - 0.06 * s, xDr + 0.1 * s, xF - 0.12 * s, yD, e2gap(1));
    railZ(b, MT.rail, xDr + 0.06 * s, G.zI0, zDk - 0.06 * s, yD);
  };
  // --- явах анги ---
  BU.ft1 = (b) => wheelInto(b, G.xf, -S.ftz, -1, true); BU.ft2 = (b) => wheelInto(b, G.xf, S.ftz, 1, true);
  BU.rt1 = (b) => wheelInto(b, G.xr, -G.rzi, -1, false); BU.rt2 = (b) => wheelInto(b, G.xr, -G.rzo, -1, false);
  BU.rt3 = (b) => wheelInto(b, G.xr, G.rzi, 1, false); BU.rt4 = (b) => wheelInto(b, G.xr, G.rzo, 1, false);
  const fhubInto = (b, sd) => {
    const z = sd * S.ftz;
    b.add(MT.cast, K.cylZ(0.78 * rr, 0.5 * w, 32).translate(G.xf, R, z - sd * 0.12 * w));
    b.add(MT.engD, K.cylZ(0.9 * rr, 0.12 * w, 32).translate(G.xf, R, z - sd * 0.38 * w));
    b.add(MT.steel, K.cylZ(0.28 * rr, 0.18 * w, 20).translate(G.xf, R, z + sd * 0.18 * w));
    for (let i = 0; i < 10; i++) { const a = (i * TAU) / 10; b.add(MT.steel, K.cylZ(0.03 * s, 0.05 * s, 6).translate(G.xf + 0.55 * rr * Math.cos(a), R + 0.55 * rr * Math.sin(a), z + sd * 0.13 * w)); }
    tb(b, MT.sysH, [[G.xf + 0.5 * rr, R + 0.6 * rr, z - sd * 0.42 * w], [G.xf + 0.4 * rr, R + 0.95 * rr, z - sd * 0.55 * w], [G.xf + 0.2 * s, R + 0.6 * s, sd * (G.zS + 0.2 * s)]], 0.025 * s, 12, 6);
  };
  BU.fhub1 = (b) => fhubInto(b, -1); BU.fhub2 = (b) => fhubInto(b, 1);
  const fsusInto = (b, sd) => {
    const x = G.xf, zs = sd * G.zS, yb = R + 0.55 * s, yt = G.yF1 + 0.95 * s;
    cY(b, MT.dkgrey, 0.27 * s, yb, yt - 0.1 * s, x, zs, 24); cY(b, MT.engD, 0.31 * s, yt - 0.12 * s, yt, x, zs, 24);
    cY(b, MT.chrome, 0.17 * s, R + 0.1 * s, yb + 0.05 * s, x, zs, 18);
    b.add(MT.cast, K.rodG([x, R, zs], [x, R, sd * (S.ftz - 0.36 * w)], 0.2 * s, 0.17 * s, 18));
    bx(b, MT.cast, x - 0.3 * s, x + 0.3 * s, R - 0.22 * s, R + 0.2 * s, zs - 0.25 * s, zs + 0.25 * s, 0.04 * s);
    rod(b, MT.cast, [x, R + 0.05 * s, zs], [x + 0.62 * s, R + 0.05 * s, zs - sd * 0.12 * s], 0.08 * s);
    rod(b, MT.cast, [x, R - 0.12 * s, zs], [x - 0.75 * s, R - 0.15 * s, zs - sd * 0.15 * s], 0.08 * s);
    cY(b, MT.steel, 0.04 * s, yt, yt + 0.09 * s, x + 0.16 * s, zs, 8);
  };
  BU.fsus1 = (b) => fsusInto(b, -1); BU.fsus2 = (b) => fsusInto(b, 1);
  const steerInto = (b, sd) => {
    const a = [G.xf + 0.62 * s, R + 0.05 * s, sd * (G.zS - 0.12 * s)], c = [G.xf + 1.25 * s, R + 0.15 * s, sd * (G.fz + G.fw / 2 + 0.1 * s)], m = lerp3(a, c, 0.45);
    b.add(MT.dkgrey, K.rodG(m, c, 0.11 * s, 0.11 * s, 16)); b.add(MT.chrome, K.rodG(a, m, 0.055 * s, 0.055 * s, 10));
    for (const p of [a, c]) cY(b, MT.cast, 0.09 * s, p[1] - 0.08 * s, p[1] + 0.08 * s, p[0], p[2], 12);
    tb(b, MT.sysH, [[c[0] - 0.05 * s, c[1] + 0.1 * s, c[2] + sd * 0.05 * s], [c[0] - 0.15 * s, c[1] + 0.45 * s, c[2]], [c[0] - 0.3 * s, G.yF1 - 0.1 * s, sd * (G.fz + G.fw / 2)]], 0.025 * s, 12, 6);
  };
  BU.steer1 = (b) => steerInto(b, -1); BU.steer2 = (b) => steerInto(b, 1);
  BU.tierod = (b) => {
    const x = G.xf - 0.75 * s, y = R - 0.15 * s, z = G.zS - 0.15 * s;
    b.add(MT.dkgrey, K.rodG([x, y, -z + 0.1 * s], [x, y, z - 0.1 * s], 0.075 * s, 0.075 * s, 14));
    for (const sd of [-1, 1]) { b.add(MT.cast, K.sphere(0.1 * s, 14, 10).translate(x, y, sd * z)); cZ(b, MT.steel, 0.09 * s, sd * (z - 0.45 * s), sd * (z - 0.3 * s), x, y, 12); }
  };
  BU.raxle = (b) => {
    const x0 = G.xr - 0.75 * s, x1 = G.xr + 0.75 * s, y0 = R - 0.55 * s, y1 = R + 0.45 * s, zE = G.zHe;
    bx(b, MT.frame, x0, x1, y0, y1, -zE, zE, 0.14 * s);
    for (const sd of [-1, 1]) {
      cZ(b, MT.cast, 0.64 * rr, sd * (zE - 0.12 * s), sd * zE, G.xr, R, 32);
      const xa = x1 - 0.05 * s, xn = G.xP + 0.35 * s, Q = [[xa, R - 0.28 * s, sd * 0.5 * s], [xa, R - 0.28 * s, sd * 1.0 * s], [xn, G.yP - 0.18 * s, sd * 0.3 * s], [xn, G.yP - 0.18 * s, sd * 0.08 * s]];
      b.add(MT.frame, K.hexa(Q.concat(Q.map((p) => [p[0], p[1] + (p[0] === xa ? 0.56 : 0.36) * s, p[2]]))));
      bx(b, MT.frame, G.xr + 0.03 * s, G.xr + 0.27 * s, y1 - 0.02 * s, y1 + 0.14 * s, sd * 0.4 * s, sd * 0.7 * s);
    }
    bx(b, MT.frame, G.xP - 0.02 * s, G.xP + 0.45 * s, G.yP - 0.2 * s, G.yP + 0.18 * s, -0.32 * s, 0.32 * s, 0.05 * s);
    cX(b, MT.cast, 0.45 * s, x0 - 0.1 * s, x0, R, 0, 28);
    if (K.hi) for (let i = 0; i < 12; i++) { const a = (i * TAU) / 12; b.add(MT.steel, K.cylX(0.025 * s, 0.04 * s, 6).translate(x0 - 0.12 * s, R + 0.38 * s * Math.cos(a), 0.38 * s * Math.sin(a))); }
    cY(b, MT.cast, 0.17 * s, G.yP + 0.15 * s, G.yP + 0.26 * s, G.xP + 0.22 * s, 0, 16);
  };
  BU.pivot = (b) => {
    b.add(MT.steel, K.sphere(0.19 * s, 20, 14).translate(G.xP, G.yP, 0));
    cY(b, MT.cast, 0.25 * s, G.yP - 0.1 * s, G.yP + 0.06 * s, G.xP, 0, 22);
    bx(b, MT.cast, G.xP - 0.27 * s, G.xP + 0.27 * s, G.yP + 0.06 * s, G.yP + 0.19 * s, -0.31 * s, 0.31 * s, 0.03 * s);
  };
  const rsusInto = (b, sd) => {
    const lo = [G.xr + 0.15 * s, R + 0.5 * s, sd * 0.55 * s], up = [G.xr - 0.85 * s, G.yR1 + 0.25 * s, sd * 0.55 * s], m = lerp3(lo, up, 0.42);
    b.add(MT.dkgrey, K.rodG(m, up, 0.21 * s, 0.21 * s, 22)); b.add(MT.chrome, K.rodG(lo, lerp3(lo, up, 0.5), 0.13 * s, 0.13 * s, 16));
    for (const p of [lo, up]) cZ(b, MT.cast, 0.14 * s, p[2] - 0.12 * s, p[2] + 0.12 * s, p[0], p[1], 16);
    const v = lerp3(lo, up, 0.88); rod(b, MT.steel, v, [v[0] + 0.12 * s, v[1] + 0.06 * s, v[2]], 0.03 * s, 8);
  };
  BU.rsus1 = (b) => rsusInto(b, -1); BU.rsus2 = (b) => rsusInto(b, 1);
  BU.panh = (b) => {
    const x = G.xr - 0.45 * s, a = [x, R + 0.32 * s, -(G.zHe - 0.15 * s)], c = [x, G.yR0 - 0.05 * s, G.fz];
    b.add(MT.dkgrey, K.rodG(a, c, 0.085 * s, 0.085 * s, 14));
    for (const p of [a, c]) cX(b, MT.cast, 0.12 * s, x - 0.1 * s, x + 0.1 * s, p[1], p[2], 14);
  };
  // --- мотор-дугуй (хойд гүүрийн төгсгөлд), планетар редуктор, нойтон дисктэй тоормос ---
  const wmInto = (b, sd) => {
    const z0 = sd * G.zHe, z1 = sd * (G.rzo + 0.14 * w);
    b.add(MT.cast, K.cylZ(0.6 * rr, Math.abs(z1 - z0), 36).translate(G.xr, R, (z0 + z1) / 2));
    b.add(MT.engD, K.cylZ(0.86 * rr, 0.1 * w, 36).translate(G.xr, R, sd * (G.rzi + 0.14 * w)));
    b.add(MT.engD, K.cylZ(0.86 * rr, 0.1 * w, 36).translate(G.xr, R, sd * (G.rzo + 0.12 * w)));
    if (K.hi) for (let i = 0; i < 5; i++) b.add(MT.cast, K.torus(0.6 * rr, 0.028 * s, 6, 36).translate(G.xr, R, sd * (G.zHe + 0.35 * w + i * 0.14 * s)));
    bx(b, MT.dkgrey, G.xr - 0.25 * s, G.xr + 0.25 * s, R + 0.6 * rr - 0.05 * s, R + 0.6 * rr + 0.15 * s, sd * (G.zHe + 0.05 * s), sd * (G.zHe + 0.4 * s), 0.02 * s);
  };
  BU.wm1 = (b) => wmInto(b, -1); BU.wm2 = (b) => wmInto(b, 1);
  const plInto = (b, sd) => {
    const rot = sd > 0 ? Math.PI / 2 : -Math.PI / 2, z = sd * (G.rzo + 0.17 * w);
    b.add(MT.cast, K.lathe([[0.58 * rr, 0], [0.58 * rr, 0.08 * w], [0.45 * rr, 0.2 * w], [0.2 * rr, 0.27 * w], [0.001, 0.28 * w]], 36).rotateX(rot).translate(G.xr, R, z));
    if (K.hi) for (let i = 0; i < 16; i++) { const a = (i * TAU) / 16; b.add(MT.steel, K.cylZ(0.022 * s, 0.05 * s, 6).translate(G.xr + 0.52 * rr * Math.cos(a), R + 0.52 * rr * Math.sin(a), z + sd * 0.06 * w)); }
    b.add(MT.steel, K.cylZ(0.04 * s, 0.05 * s, 8).translate(G.xr + 0.25 * rr, R - 0.2 * rr, z + sd * 0.22 * w));
  };
  BU.pl1 = (b) => plInto(b, -1); BU.pl2 = (b) => plInto(b, 1);
  const rbrkInto = (b, sd) => {
    const z = sd * (G.zHe + 0.05 * s + 0.11 * w);
    b.add(MT.engD, K.cylZ(0.8 * rr, 0.22 * w, 36).translate(G.xr, R, z));
    if (K.hi) for (let i = 0; i < 4; i++) b.add(MT.cast, K.torus(0.8 * rr, 0.02 * s, 5, 36).translate(G.xr, R, z - sd * 0.08 * w + sd * i * 0.055 * w));
    tb(b, MT.sysH, [[G.xr - 0.3 * rr, R + 0.75 * rr, z], [G.xr - 0.4 * s, R + 0.95 * rr, sd * (G.zHe - 0.1 * s)], [G.xr - 0.5 * s, R + 0.4 * s, sd * (G.zHe - 0.3 * s)]], 0.03 * s, 12, 6);
  };
  BU.rbrk1 = (b) => rbrkInto(b, -1); BU.rbrk2 = (b) => rbrkInto(b, 1);

  // --- дизель хөдөлгүүр (V хэлбэр), тулгуур, турбо, агаар шүүгч, яндан, хөргөлт, түлш ---
  const yT = G.yK + 1.12 * s, turboXZ = (i) => [G.xE1 - (i <= 2 ? 0.38 : 0.98) * s, (i % 2 ? -1 : 1) * 0.3 * s];
  BU.eng = (b) => {
    const { xE0, xE1, yK } = G, l = xE1 - xE0, xc = (xE0 + xE1) / 2, n = S.cyl / 2;
    bx(b, MT.eng, xE0, xE1, yK - 0.25 * s, yK + 0.3 * s, -0.62 * s, 0.62 * s, 0.05 * s);
    bx(b, MT.engD, xE0 + 0.2 * s, xE1 - 0.3 * s, yK - 0.62 * s, yK - 0.25 * s, -0.45 * s, 0.45 * s, 0.04 * s);
    for (const sd of [-1, 1]) {
      const a = sd * 0.6, uy = Math.cos(0.6), uz = sd * Math.sin(0.6), at = (d) => [yK + 0.15 * s + uy * d, sd * 0.12 * s + uz * d];
      { const [y, z] = at(0.5 * s); b.add(MT.eng, K.rbox(l * 0.97, 0.95 * s, 0.56 * s, 0.04 * s).rotateX(a).translate(xc, y, z)); }
      for (let i = 0; i < n; i++) { const x = xE0 + ((i + 0.5) * l) / n, [y, z] = at(1.03 * s); b.add(MT.engD, K.rbox((l / n) * 0.82, 0.12 * s, 0.44 * s, 0.03 * s).rotateX(a).translate(x, y, z)); }
      const [ym, zm] = at(0.72 * s), ze = zm + sd * 0.34 * s;
      cX(b, MT.iron, 0.085 * s, xE0 + 0.1 * s, xE1 - 0.1 * s, ym, ze, 14);
      for (let i = 0; i < n; i++) { const x = xE0 + ((i + 0.5) * l) / n; rod(b, MT.iron, [x, ym, ze], [x, ym - 0.04 * s, zm + sd * 0.18 * s], 0.045 * s, 8); }
      cX(b, MT.eng, 0.14 * s, xE1, xE1 + 0.18 * s, yK + 0.25 * s, sd * 0.42 * s, 16);
    }
    cX(b, MT.engD, 0.12 * s, xE0 + 0.15 * s, xE1 - 0.15 * s, yK + 0.85 * s, 0, 16);
    cX(b, MT.engD, 0.42 * s, xE1, xE1 + 0.12 * s, yK, 0, 32); cX(b, MT.steel, 0.3 * s, xE1 + 0.12 * s, xE1 + 0.2 * s, yK, 0, 28);
    bx(b, MT.eng, xE1 - 0.1 * s, xE1 + 0.12 * s, yK + 0.65 * s, yK + 0.95 * s, -0.2 * s, 0.2 * s, 0.03 * s);
    cX(b, MT.cast, 0.66 * s, xE0 - 0.05 * s, xE0 + 0.15 * s, yK, 0, 36);
    for (const x of [xE1 - 0.25 * s, xE0 + 0.35 * s]) bz(b, MT.cast, x - 0.15 * s, x + 0.15 * s, G.yC, yK - 0.05 * s, 0.6 * s, G.fz + 0.1 * s);
    for (let i = 0; i < 3; i++) cY(b, MT.white, 0.09 * s, yK - 0.12 * s, yK + 0.22 * s, xE0 + 0.9 * s + i * 0.24 * s, 0.76 * s, 14);
    bx(b, MT.black, xc - 0.3 * s, xc + 0.3 * s, yK - 0.2 * s, yK + 0.15 * s, -0.7 * s, -0.63 * s, 0.02 * s);
  };
  BU.emount = (b) => { for (const x of [G.xE1 - 0.25 * s, G.xE0 + 0.35 * s]) for (const sd of [-1, 1]) {
    cY(b, MT.rubber, 0.13 * s, G.yF1, G.yF1 + 0.1 * s, x, sd * G.fz, 18); cY(b, MT.steel, 0.15 * s, G.yF1 + 0.1 * s, G.yC, x, sd * G.fz, 18); } };
  const turboInto = (b, i) => {
    const [x, z] = turboXZ(i), y = yT;
    b.add(MT.alu, K.cylX(0.2 * s, 0.22 * s, 22).translate(x + 0.12 * s, y, z)); b.add(MT.iron, K.cylX(0.19 * s, 0.2 * s, 20).translate(x - 0.12 * s, y, z));
    cX(b, MT.steel, 0.09 * s, x - 0.02 * s, x + 0.02 * s, y, z, 12); cX(b, MT.alu, 0.11 * s, x + 0.23 * s, x + 0.32 * s, y, z, 16);
    cY(b, MT.iron, 0.09 * s, y + 0.12 * s, y + 0.26 * s, x - 0.12 * s, z, 14);
    rod(b, MT.iron, [x - 0.12 * s, y - 0.15 * s, z], [x - 0.12 * s, G.yK + 0.78 * s, z * 2.4], 0.07 * s, 10);
  };
  for (let i = 1; i <= 4; i++) BU["turbo" + i] = (b) => turboInto(b, i);
  const airfInto = (b, sd) => {
    const z = sd * G.zAF, y = G.yAF, r = G.rAF;
    cX(b, MT.grey, r, G.xAF0, G.xAF1, y, z, 28); cX(b, MT.black, r * 0.78, G.xAF1, G.xAF1 + 0.1 * s, y, z, 24);
    for (const x of [G.xAF0 + 0.2 * s, G.xAF1 - 0.2 * s]) { b.add(MT.steel, K.torus(r + 0.004, 0.016 * s, 4, 28).rotateY(Math.PI / 2).translate(x, y, z));
      bx(b, MT.dkgrey, x - 0.06 * s, x + 0.06 * s, G.yD, y - r * 0.6, z - r * 0.8, z + r * 0.8); }
    cY(b, MT.amber, 0.03 * s, y + r, y + r + 0.08 * s, G.xAF0 + 0.12 * s, z, 8);
  };
  BU.airf1 = (b) => airfInto(b, -1); BU.airf2 = (b) => airfInto(b, 1);
  BU.intake = (b) => {
    for (const sd of [-1, 1]) {
      const zf = sd * G.zAF, [xt, zt] = turboXZ(sd < 0 ? 1 : 2);
      tb(b, MT.grey, [[G.xAF0 + 0.02 * s, G.yAF, zf], [G.xAF0 - 0.22 * s, G.yAF - 0.1 * s, zf], [G.xAF0 - 0.3 * s, G.yD - 0.25 * s, zf * 0.7],
        [xt + 0.62 * s, yT + 0.05 * s, zt], [xt + 0.3 * s, yT, zt]], 0.11 * s, 26, 10);
      cX(b, MT.rubber, 0.125 * s, xt + 0.3 * s, xt + 0.4 * s, yT, zt, 14);
      if (S.turbo === 4) { const [x2] = turboXZ(sd < 0 ? 3 : 4);
        tb(b, MT.grey, [[xt + 0.5 * s, yT + 0.08 * s, zt], [xt + 0.3 * s, yT + 0.32 * s, zt], [x2 + 0.5 * s, yT + 0.3 * s, zt], [x2 + 0.3 * s, yT, zt]], 0.08 * s, 18, 8); }
    }
  };
  BU.exh = (b) => {
    const yu = G.yD - 0.3 * s, xa = turboXZ(1)[0] - 0.12 * s;
    for (let i = 1; i <= S.turbo; i++) { const [x, z] = turboXZ(i); cY(b, MT.iron, 0.09 * s, yT + 0.24 * s, yu, x - 0.12 * s, z, 14); }
    for (const x of S.turbo === 4 ? [xa, turboXZ(3)[0] - 0.12 * s] : [xa]) rod(b, MT.iron, [x, yu, -0.38 * s], [x, yu, 0.38 * s], 0.1 * s, 14);
    if (S.turbo === 4) rod(b, MT.iron, [turboXZ(3)[0] - 0.12 * s, yu, 0], [xa, yu, 0], 0.1 * s, 14);
    if (!S.heat) {
      tb(b, MT.iron, [[xa, yu, 0.3 * s], [xa, yu, 0.9 * s], [G.xM, yu, G.zM - 0.5 * s], [G.xM, yu + 0.05 * s, G.zM], [G.xM, G.yD + 0.15 * s, G.zM]], 0.12 * s, 26, 10);
      cY(b, MT.black, 0.36 * s, G.yD + 0.12 * s, G.yD + 1.15 * s, G.xM, G.zM, 24);
      b.add(MT.black, K.cyl(0.13 * s, 0.36 * s, 0.18 * s, 24).translate(G.xM, G.yD + 1.24 * s, G.zM));
      cY(b, MT.iron, 0.13 * s, G.yD + 1.3 * s, G.yD + 1.75 * s, G.xM, G.zM, 16);
      bx(b, MT.dkgrey, G.xM - 0.3 * s, G.xM + 0.3 * s, G.yD, G.yD + 0.12 * s, G.zM - 0.3 * s, G.zM + 0.3 * s);
    } else {
      tb(b, MT.iron, [[xa, yu, 0.3 * s], [G.xH0 - 0.2 * s, yu, 0.3 * s], [G.xDr + 0.15 * s, yu, 0.3 * s], [G.xDr - 0.15 * s, G.yD - 0.05 * s, 0.3 * s], [G.xBF - 0.3 * s, G.yB + 0.32 * s, 0.3 * s]], 0.12 * s, 30, 10);
    }
  };
  BU.hood = (b) => {
    const { xH0, xH1, zHh } = G, y = G.yD;
    bx(b, MT.deckP, xH0 + 0.01 * s, xH1 - 0.01 * s, y - G.dT, y + 0.05 * s, -zHh + 0.01 * s, zHh - 0.01 * s, 0.02 * s);
    for (const x of [xH0 + 0.3 * s, xH1 - 0.3 * s]) for (const sd of [-1, 1]) {
      bx(b, MT.steel, x - 0.18 * s, x + 0.18 * s, y + 0.12 * s, y + 0.15 * s, sd * 0.6 * s - 0.015 * s, sd * 0.6 * s + 0.015 * s);
      for (const dx of [-0.17, 0.17]) bx(b, MT.steel, x + dx * s - 0.015 * s, x + dx * s + 0.015 * s, y + 0.05 * s, y + 0.15 * s, sd * 0.6 * s - 0.015 * s, sd * 0.6 * s + 0.015 * s);
    }
    if (K.hi) for (let i = 1; i < 8; i++) bx(b, MT.deck, xH0 + 0.1 * s, xH1 - 0.1 * s, y + 0.05 * s, y + 0.065 * s, -zHh + (i * 2 * zHh) / 8 - 0.015 * s, -zHh + (i * 2 * zHh) / 8 + 0.015 * s);
  };
  BU.rad = (b) => {
    const x0 = G.xRad - 0.18 * s, x1 = G.xRad + 0.18 * s, { radY0, radY1, radZ } = G;
    bx(b, MT.radC, x0, x1, radY0 + 0.15 * s, radY1 - 0.15 * s, -radZ, radZ);
    bx(b, MT.sysC, x0 - 0.02 * s, x1 + 0.02 * s, radY1 - 0.15 * s, radY1, -radZ - 0.05 * s, radZ + 0.05 * s, 0.03 * s);
    bx(b, MT.sysC, x0 - 0.02 * s, x1 + 0.02 * s, radY0, radY0 + 0.15 * s, -radZ - 0.05 * s, radZ + 0.05 * s, 0.03 * s);
    bz(b, MT.dkgrey, x0 - 0.03 * s, x1 + 0.03 * s, radY0, radY1, radZ, radZ + 0.1 * s);
    if (K.hi) for (let i = 1; i < 22; i++) { const z = -radZ + (i * 2 * radZ) / 22; bx(b, MT.dkgrey, x1, x1 + 0.012 * s, radY0 + 0.15 * s, radY1 - 0.15 * s, z - 0.008 * s, z + 0.008 * s); }
    cY(b, MT.steel, 0.07 * s, radY1, radY1 + 0.07 * s, x0 + 0.06 * s, 0.6 * s, 12);
  };
  BU.fan = (b) => {
    const x = G.xRad - 0.42 * s, { radY0, radY1, radZ } = G, yc = (radY0 + radY1) / 2, fr = Math.min(0.95 * s, (radY1 - radY0) / 2 - 0.06 * s);
    b.add(MT.dkgrey, K.lathe([[fr, -0.12 * s], [fr + 0.05 * s, -0.12 * s], [fr + 0.05 * s, 0.12 * s], [fr, 0.12 * s], [fr, -0.12 * s]], 48).rotateZ(-Math.PI / 2).translate(x, yc, 0));
    b.add(MT.dkgrey, K.ext(K.shape([[-radZ, radY0], [radZ, radY0], [radZ, radY1], [-radZ, radY1]], [K.circ(0, yc, fr + 0.04 * s, 40)]), 0.03 * s, 0).rotateY(Math.PI / 2).translate(G.xRad - 0.21 * s, 0, 0));
    for (let k = 0; k < 8; k++) b.add(MT.alu, K.box(0.035 * s, fr * 0.8, 0.26 * s).rotateY(0.45).translate(0, fr * 0.5, 0).rotateX((k * TAU) / 8).translate(x, yc, 0));
    cX(b, MT.engD, 0.2 * s, x - 0.1 * s, x + 0.1 * s, yc, 0, 20); cX(b, MT.eng, 0.15 * s, x - 0.38 * s, x - 0.1 * s, yc, 0, 18);
    for (const a of [0.6, 2.2, 4.0]) rod(b, MT.dkgrey, [x - 0.25 * s, yc, 0], [x - 0.12 * s, yc + (fr + 0.02 * s) * Math.cos(a), (fr + 0.02 * s) * Math.sin(a)], 0.025 * s, 6);
    tb(b, MT.sysH, [[x - 0.35 * s, yc + 0.12 * s, 0.1 * s], [x - 0.6 * s, yc + 0.3 * s, 0.4 * s], [G.xE1 + 0.1 * s, G.yK + 0.5 * s, 0.5 * s]], 0.025 * s, 12, 6);
  };
  BU.hosec = (b) => {
    const x0 = G.xRad - 0.2 * s, { radY0, radY1 } = G, r = 0.075 * s;
    tb(b, MT.sysC, [[x0, radY1 - 0.08 * s, 1.15 * s], [G.xRad - 0.75 * s, radY1 - 0.12 * s, 1.15 * s], [G.xE1 + 0.3 * s, G.yK + 0.85 * s, 0.5 * s], [G.xE1 + 0.12 * s, G.yK + 0.8 * s, 0.15 * s]], r, 24, 10);
    for (const sd of [-1, 1]) tb(b, MT.sysC, [[x0, radY0 + 0.08 * s, sd * 1.15 * s], [G.xRad - 0.75 * s, radY0 + 0.1 * s, sd * 1.15 * s], [G.xE1 + 0.35 * s, G.yK + 0.2 * s, sd * 0.6 * s],
      [G.xE1 + 0.18 * s, G.yK + 0.25 * s, sd * 0.42 * s]], r, 24, 10);
  };
  BU.grille = (b) => {
    const x0 = G.xF - 0.22 * s, x1 = G.xF - 0.12 * s, y0 = G.yF0 + 0.9 * s, y1 = G.yD - 0.12 * s, z1 = 1.45 * s;
    bx(b, MT.deck, x0, x1, y0, y0 + 0.09 * s, -z1, z1); bx(b, MT.deck, x0, x1, y1 - 0.09 * s, y1, -z1, z1); bz(b, MT.deck, x0, x1, y0, y1, z1 - 0.09 * s, z1);
    if (S.grille !== "v") for (let y = y0 + 0.2 * s; y < y1 - 0.12 * s; y += 0.17 * s) bx(b, MT.dkgrey, x0 + 0.01 * s, x1 - 0.01 * s, y - 0.035 * s, y + 0.035 * s, -z1 + 0.09 * s, z1 - 0.09 * s);
    if (S.grille !== "h") for (let z = -z1 + 0.22 * s; z < z1 - 0.12 * s; z += 0.2 * s) bx(b, MT.dkgrey, x0 + 0.02 * s, x1, y0 + 0.09 * s, y1 - 0.09 * s, z - 0.03 * s, z + 0.03 * s);
  };
  BU.fuelt = (b) => {
    const { xTk0, xTk1, yTk0, yTk1, zTk0, zTk1 } = G, z0 = -zTk1, z1 = -zTk0;
    bx(b, MT.tankF, xTk0, xTk1, yTk0, yTk1, z0, z1, 0.12 * s);
    for (const x of [xTk0 + 0.35 * s, xTk1 - 0.35 * s]) {
      bx(b, MT.steel, x - 0.04 * s, x + 0.04 * s, yTk1, yTk1 + 0.02 * s, z0 + 0.05 * s, z1 - 0.05 * s); bx(b, MT.steel, x - 0.04 * s, x + 0.04 * s, yTk0 + 0.1 * s, yTk1, z0 - 0.02 * s, z0);
    }
    for (const x of [xTk0 + 0.05 * s, xTk1 - 0.35 * s]) bx(b, MT.frame, x - 0.1 * s, x + 0.1 * s, yTk1 - 0.25 * s, yTk1 + 0.05 * s, z1, -(G.fz + G.fw / 2));
    cY(b, MT.black, 0.1 * s, yTk1, yTk1 + 0.12 * s, xTk1 - 0.45 * s, z0 + 0.35 * s, 14);
    bx(b, MT.black, xTk1 - 0.75 * s, xTk1 - 0.6 * s, yTk0 + 0.25 * s, yTk1 - 0.2 * s, z0 - 0.03 * s, z0); bx(b, MT.amber, xTk1 - 0.72 * s, xTk1 - 0.63 * s, yTk0 + 0.3 * s, yTk0 + 0.7 * s, z0 - 0.035 * s, z0 - 0.02 * s);
  };
  const fpX0 = G.xE0 + 1.3 * s, fpX1 = G.xE0 + 1.9 * s;
  BU.fpump = (b) => {
    const y = G.yK;
    bx(b, MT.cast, fpX0, fpX1, y - 0.1 * s, y + 0.25 * s, -0.86 * s, -0.62 * s, 0.03 * s);
    for (let i = 0; i < 2; i++) cY(b, MT.white, 0.08 * s, y - 0.45 * s, y - 0.12 * s, fpX0 + 0.15 * s + i * 0.25 * s, -0.78 * s, 14);
    for (let i = 0; i < 3; i++) tb(b, MT.steel, [[fpX0 + 0.1 * s + i * 0.15 * s, y + 0.25 * s, -0.7 * s], [fpX0 + 0.1 * s + i * 0.15 * s, y + 0.45 * s, -0.55 * s],
      [fpX0 + 0.1 * s + i * 0.2 * s, G.yK + 0.7 * s, -0.4 * s]], 0.015 * s, 8, 5);
  };
  BU.fline = (b) => {
    const { xTk1, yTk0, zTk0 } = G;
    tb(b, MT.sysF, [[xTk1 - 0.1 * s, yTk0 + 0.25 * s, -zTk0 + 0.02 * s], [xTk1 + 0.25 * s, yTk0 + 0.3 * s, -zTk0 + 0.2 * s],
      [fpX0 - 0.1 * s, G.yK - 0.5 * s, -0.95 * s], [fpX0 + 0.15 * s, G.yK - 0.45 * s, -0.8 * s]], 0.03 * s, 24, 6);
    tb(b, MT.sysF, [[fpX1, G.yK, -0.75 * s], [fpX1 + 0.4 * s, G.yK - 0.35 * s, -1.0 * s], [xTk1 + 0.15 * s, yTk0 + 0.55 * s, -zTk0 + 0.2 * s], [xTk1 - 0.1 * s, yTk0 + 0.6 * s, -zTk0 + 0.02 * s]], 0.025 * s, 24, 6);
  };
  // --- цахилгаан хөтлөгч: зүтгэх генератор, үлээгч, хувиргагчийн шүүгээ, тормозны резистор, кабель ---
  BU.alt = (b) => {
    const { xA0, xA1, yA, rA } = G;
    cX(b, MT.grey, rA, xA0, xA1, yA, 0, 40);
    for (let i = 1; i < 6; i++) b.add(MT.dkgrey, K.torus(rA, 0.03 * s, 6, 40).rotateY(Math.PI / 2).translate(xA0 + (i * (xA1 - xA0)) / 6, yA, 0));
    cX(b, MT.cast, rA * 1.05, xA1 - 0.12 * s, xA1, yA, 0, 40); cX(b, MT.cast, rA * 0.9, xA0, xA0 + 0.1 * s, yA, 0, 36);
    bx(b, MT.grey, xA1 - 0.6 * s, xA1 - 0.15 * s, yA + rA - 0.1 * s, yA + rA + 0.25 * s, -0.55 * s, 0.05 * s, 0.03 * s);
    for (const sd of [-1, 1]) bx(b, MT.cast, xA0 + 0.2 * s, xA1 - 0.25 * s, yA - 0.5 * s, yA - 0.3 * s, sd * 0.5 * s, sd * (G.fz - G.fw / 2));
  };
  BU.blower = (b) => {
    const x0 = G.xA0 - 0.5 * s, x1 = G.xA0 - 0.02 * s, yc = G.yA;
    cX(b, MT.grey, 0.55 * s, x0, x1, yc, 0, 36); cX(b, MT.black, 0.42 * s, x0 - 0.06 * s, x0, yc, 0, 30);
    if (K.hi) for (let i = 0; i < 6; i++) bx(b, MT.dkgrey, x0 - 0.07 * s, x0 - 0.05 * s, yc - 0.4 * s, yc + 0.4 * s, -0.36 * s + i * 0.144 * s - 0.01 * s, -0.36 * s + i * 0.144 * s + 0.01 * s);
    b.add(MT.rubber, K.rodG([x0 + 0.22 * s, yc - 0.5 * s, 0], [G.xP + 0.22 * s, G.yP + 0.24 * s, 0], 0.18 * s, 0.16 * s, 18));
  };
  BU.inv = (b) => {
    const { xI0, xI1, zI0, zI1 } = G, y0 = G.yD, y1 = G.yD + 1.9 * s;
    bx(b, MT.lgrey, xI0, xI1, y0 + 0.08 * s, y1, zI0, zI1, 0.04 * s);
    bx(b, MT.dkgrey, xI0 - 0.03 * s, xI1 + 0.03 * s, y0, y0 + 0.08 * s, zI0 - 0.03 * s, zI1 + 0.03 * s);
    for (let i = 1; i < 3; i++) { const z = zI0 + (i * (zI1 - zI0)) / 3; bx(b, MT.dkgrey, xI1, xI1 + 0.012 * s, y0 + 0.15 * s, y1 - 0.1 * s, z - 0.01 * s, z + 0.01 * s); }
    for (let i = 0; i < 3; i++) { const z = zI0 + ((i + 0.85) * (zI1 - zI0)) / 3; bx(b, MT.black, xI1, xI1 + 0.04 * s, y0 + 0.9 * s, y0 + 1.15 * s, z - 0.02 * s, z + 0.02 * s); }
    for (let i = 1; i < 4; i++) { const x = xI0 + (i * (xI1 - xI0)) / 4; bx(b, MT.dkgrey, x - 0.01 * s, x + 0.01 * s, y0 + 0.15 * s, y1 - 0.1 * s, zI1, zI1 + 0.012 * s); }
    bx(b, MT.grey, xI0 + 0.3 * s, xI1 - 0.3 * s, y1, y1 + 0.18 * s, zI0 + 0.2 * s, zI1 - 0.2 * s, 0.03 * s);
    if (K.hi) for (let i = 0; i < 6; i++) bx(b, MT.dkgrey, xI0 + 0.4 * s + i * 0.25 * s, xI0 + 0.45 * s + i * 0.25 * s, y1 + 0.18 * s, y1 + 0.19 * s, zI0 + 0.3 * s, zI1 - 0.3 * s);
    bx(b, MT.yellow, xI1 + 0.004 * s, xI1 + 0.014 * s, y1 - 0.55 * s, y1 - 0.3 * s, zI0 + 0.2 * s, zI0 + 0.45 * s);
  };
  BU.grid = (b) => {
    const { xG0, xG1, zG0, zG1 } = G, y0 = G.yD + 0.06 * s, y1 = G.yD + 1.25 * s;
    bx(b, MT.grey, xG0, xG1, y0, y1, zG0, zG1, 0.04 * s);
    bx(b, MT.dkgrey, xG0 - 0.03 * s, xG1 + 0.03 * s, G.yD, y0 + 0.02 * s, zG0 - 0.03 * s, zG1 + 0.03 * s);
    const n = Math.max(4, Math.round((y1 - y0) / (0.12 * s)));
    for (let i = 1; i < n; i++) {
      const y = y0 + (i * (y1 - y0)) / n;
      bx(b, MT.dkgrey, xG0 + 0.1 * s, xG1 - 0.1 * s, y - 0.025 * s, y + 0.025 * s, zG1, zG1 + 0.03 * s); bx(b, MT.dkgrey, xG1, xG1 + 0.03 * s, y - 0.025 * s, y + 0.025 * s, zG0 + 0.1 * s, zG1 - 0.1 * s);
    }
  };
  const fanC = (i) => { const f = S.fans === 1 ? 0.5 : i === 1 ? 0.28 : 0.72; return [G.xG0 + (G.xG1 - G.xG0) * f, (G.zG0 + G.zG1) / 2]; };
  const fanR = Math.min(0.62 * s, (G.zG1 - G.zG0) / 2 - 0.1 * s, (S.fans === 1 ? (G.xG1 - G.xG0) / 2 : (G.xG1 - G.xG0) / 4) - 0.06 * s);
  const grfInto = (b, i) => {
    const [x, z] = fanC(i), r = fanR, y0 = G.yD + 1.25 * s, y1 = y0 + 0.3 * s;
    b.add(MT.dkgrey, K.lathe([[r, 0], [r + 0.04 * s, 0], [r + 0.04 * s, y1 - y0], [r, y1 - y0], [r, 0]], 40).translate(x, y0, z));
    cY(b, MT.engD, 0.15 * s, y0, y0 + 0.24 * s, x, z, 18);
    for (let k = 0; k < 7; k++) b.add(MT.alu, K.box(r * 0.8, 0.012 * s, 0.14 * s).rotateX(0.4).translate(r * 0.45, 0, 0).rotateY((k * TAU) / 7).translate(x, y0 + 0.2 * s, z));
    for (const a of [0, Math.PI / 2]) b.add(MT.dkgrey, K.box(2 * r, 0.02 * s, 0.03 * s).rotateY(a).translate(x, y1, z));
    b.add(MT.dkgrey, K.torus(r * 0.6, 0.012 * s, 4, 32).rotateX(Math.PI / 2).translate(x, y1, z));
  };
  BU.grf1 = (b) => grfInto(b, 1); BU.grf2 = (b) => grfInto(b, 2);
  const zIc = (G.zI0 + G.zI1) / 2;
  BU.hvc1 = (b) => {
    for (let k = -1; k <= 1; k++) tb(b, MT.sysE, [[G.xA1 - 0.38 * s + k * 0.1 * s, G.yA + G.rA + 0.25 * s, -0.25 * s], [G.xA1 - 0.1 * s + k * 0.1 * s, G.yA + G.rA + 0.6 * s, -0.3 * s],
      [G.xDr + 0.3 * s, G.yD - 0.35 * s, zIc - 0.2 * s + k * 0.1 * s], [G.xI0 + 0.3 * s, G.yD - 0.15 * s, zIc + k * 0.12 * s], [G.xI0 + 0.3 * s, G.yD + 0.1 * s, zIc + k * 0.12 * s]], 0.045 * s, 26, 8);
  };
  BU.hvc2 = (b) => {
    const zl = -(G.fz - G.fw / 2 - 0.12 * s);
    for (let k = -1; k <= 1; k++) tb(b, MT.sysE, [[G.xI0 + 0.65 * s, G.yD + 0.1 * s, zIc - 0.4 * s + k * 0.1 * s], [G.xI0 + 0.65 * s, G.yD - 0.25 * s, zIc - 0.4 * s + k * 0.1 * s],
      [G.xT0 - 0.2 * s, railY(G.xT0 - 0.2 * s, 0) + 0.05 * s, zl + k * 0.08 * s], [G.xT1 - 0.2 * s, G.yR1 + 0.06 * s, zl + k * 0.08 * s], [G.xP + 0.6 * s, G.yR0 - 0.1 * s, zl * 0.6 + k * 0.08 * s],
      [G.xP + 0.55 * s, G.yP + 0.25 * s, zl * 0.4 + k * 0.08 * s]], 0.04 * s, 36, 8);
  };
  BU.rd1 = (b) => { BU.rt1(b); BU.rt2(b); }; BU.rd2 = (b) => { BU.rt3(b); BU.rt4(b); };
  // --- гидравлик ---
  const pY = G.yA + G.rA + 0.16 * s, pZ = 0.3 * s, vX0 = G.xHl + 0.45 * s, vX1 = G.xHl + 1.05 * s, vY0 = G.yHl + 0.1 * s, vY1 = G.yHl + 0.55 * s, vZ0 = G.fz + G.fw / 2, vZ1 = vZ0 + 0.32 * s;
  BU.hpump = (b) => {
    const x0 = G.xA0 + 0.15 * s, x1 = G.xA0 + 0.85 * s;
    cX(b, MT.cast, 0.15 * s, x0, x1, pY, pZ, 18); bx(b, MT.cast, x1 - 0.2 * s, x1, pY - 0.18 * s, pY + 0.18 * s, pZ - 0.18 * s, pZ + 0.18 * s, 0.02 * s);
    cX(b, MT.cast, 0.12 * s, x0 - 0.25 * s, x0, pY, pZ, 16); bx(b, MT.cast, x0 + 0.1 * s, x1 - 0.25 * s, pY - 0.2 * s, pY - 0.12 * s, pZ - 0.12 * s, pZ + 0.12 * s);
  };
  BU.htank = (b) => {
    const x0 = G.xTk0 + 0.35 * s, x1 = G.xTk1 - 0.05 * s, y0 = G.yTk0 + 0.25 * s, y1 = G.yTk1, z0 = G.zTk0, z1 = G.zTk1;
    bx(b, MT.tankH, x0, x1, y0, y1, z0, z1, 0.08 * s);
    bx(b, MT.black, x1 - 0.5 * s, x1 - 0.38 * s, y0 + 0.25 * s, y1 - 0.2 * s, z1, z1 + 0.025 * s); bx(b, MT.amber, x1 - 0.47 * s, x1 - 0.41 * s, y0 + 0.3 * s, (y0 + y1) / 2, z1 + 0.025 * s, z1 + 0.035 * s);
    cY(b, MT.black, 0.06 * s, y1, y1 + 0.18 * s, x0 + 0.3 * s, z1 - 0.3 * s, 10);
    for (const x of [x0 + 0.25 * s, x1 - 0.3 * s]) bx(b, MT.frame, x - 0.1 * s, x + 0.1 * s, y1 - 0.25 * s, y1 + 0.05 * s, z0, G.fz + G.fw / 2);
    for (const x of [x0 + 0.25 * s, x1 - 0.3 * s]) bx(b, MT.steel, x - 0.04 * s, x + 0.04 * s, y1, y1 + 0.02 * s, z0 + 0.05 * s, z1 - 0.05 * s);
  };
  BU.hfilt = (b) => { for (const k of [0, 1]) { const x = G.xTk1 - 0.45 * s - k * 0.42 * s, z = G.zTk0 + 0.4 * s;
    cY(b, MT.white, 0.15 * s, G.yTk1, G.yTk1 + 0.52 * s, x, z, 18); cY(b, MT.cast, 0.17 * s, G.yTk1 + 0.5 * s, G.yTk1 + 0.6 * s, x, z, 18); cY(b, MT.amber, 0.03 * s, G.yTk1 + 0.6 * s, G.yTk1 + 0.68 * s, x, z, 8); } };
  BU.hpipe = (b) => {
    const xs = G.xA0 + 0.2 * s;
    tb(b, MT.sysH, [[G.xTk0 + 0.7 * s, G.yTk0 + 0.45 * s, G.zTk0 + 0.02 * s], [xs + 0.2 * s, G.yTk0 + 0.4 * s, 1.1 * s], [xs + 0.1 * s, G.yTk0 + 0.45 * s, 0.74 * s], [xs + 0.05 * s, pY - 0.3 * s, 0.72 * s],
      [xs, pY, pZ + 0.14 * s]], 0.055 * s, 28, 8);
    tb(b, MT.sysH, [[G.xA0 + 0.75 * s, pY + 0.14 * s, pZ], [G.xA0 + 0.95 * s, pY + 0.2 * s, 0.6 * s],
      [vX0 + 0.4 * s, railY(vX0 + 0.4 * s, 0) + 0.12 * s, G.fz + 0.05 * s], [vX0 + 0.3 * s, vY1, vZ1 - 0.05 * s]], 0.04 * s, 24, 8);
    tb(b, MT.sysH, [[vX1 - 0.1 * s, vY0 + 0.1 * s, vZ1], [vX1 + 0.1 * s, vY0, vZ1 + 0.3 * s],
      [G.xTk0 + 1.05 * s, G.yTk1 - 0.15 * s, G.zTk0 - 0.1 * s], [G.xTk0 + 1.05 * s, G.yTk1 - 0.25 * s, G.zTk0 + 0.02 * s]], 0.045 * s, 18, 8);
  };
  BU.hvalve = (b) => {
    bx(b, MT.cast, vX0, vX1, vY0, vY1, vZ0, vZ1, 0.03 * s);
    for (let i = 0; i < 3; i++) cZ(b, MT.steel, 0.045 * s, vZ1, vZ1 + 0.06 * s, vX0 + 0.12 * s + i * 0.18 * s, vY1 - 0.12 * s, 10);
    cZ(b, MT.black, 0.06 * s, vZ1, vZ1 + 0.11 * s, vX1 - 0.1 * s, vY0 + 0.12 * s, 12);
  };
  BU.hhose = (b) => {
    for (const sd of [-1, 1]) for (const k of [0, 1]) {
      const v = [vX0 + 0.05 * s + k * 0.1 * s, vY0 + 0.2 * s, vZ1 - 0.04 * s], e = [G.xHl + 0.1 * s, G.yHl + 0.08 * s + k * 0.1 * s, sd * (G.zH - 0.06 * s)];
      tb(b, MT.sysH, sd > 0 ? [v, [vX0 - 0.15 * s, vY0 - 0.05 * s + k * 0.05 * s, vZ1 + 0.05 * s], e] :
        [v, [vX0 - 0.1 * s, G.yHl - 0.3 * s + k * 0.08 * s, 0.6 * s], [G.xHl + 0.25 * s, G.yHl - 0.32 * s + k * 0.08 * s, -0.6 * s], e],
        0.035 * s, 18, 6);
    }
  };
  BU.accum = (b) => { for (const x of [G.xT0 - 0.3 * s, G.xT0 - 0.72 * s]) { const z = -(G.fz + G.fw / 2 + 0.22 * s);
    cY(b, MT.dkgrey, 0.17 * s, G.yF0 + 0.25 * s, G.yF0 + 1.2 * s, x, z, 20); b.add(MT.dkgrey, K.sphere(0.17 * s, 20, 10).translate(x, G.yF0 + 1.2 * s, z));
    cY(b, MT.steel, 0.04 * s, G.yF0 + 1.33 * s, G.yF0 + 1.45 * s, x, z, 8); bx(b, MT.steel, x - 0.05 * s, x + 0.05 * s, G.yF0 + 1.0 * s, G.yF0 + 1.1 * s, z, -(G.fz + G.fw / 2)); } };
  BU.bpad = (b) => { for (const x of [G.xT1 - 0.3 * s, (G.xT1 + G.xh) / 2, G.xh + 0.55 * s]) bz(b, MT.rubber, x - 0.25 * s, x + 0.25 * s, G.yR1, G.yR1 + 0.06 * s, G.fz - G.fw / 2, G.fz + G.fw / 2); };
  const bpinInto = (b, sd) => { const zo = G.fz + G.fw / 2; cZ(b, MT.chrome, 0.1 * s, sd * (G.fz - G.fw / 2 - 0.06 * s), sd * (zo + 0.28 * s), G.xh, G.yh, 16);
    cZ(b, MT.steel, 0.16 * s, sd * (zo + 0.24 * s), sd * (zo + 0.3 * s), G.xh, G.yh, 16); };
  BU.bpin1 = (b) => bpinInto(b, -1); BU.bpin2 = (b) => bpinInto(b, 1);
  // --- 24 В цахилгаан систем ---
  const BB = { x0: G.xf + R + 0.12 * s, x1: G.xFr - 0.02 * s, y0: G.yF1 - 0.1 * s, y1: G.yF1 + 0.55 * s, z0: -(G.zDk - 0.1 * s), z1: -(G.radZ + 0.22 * s) };
  const MS = [G.xF + 0.1 * s, G.yF0 + 0.45 * s, -(G.zDk - 1.2 * s)];
  BU.batbox = (b) => { const { x0, x1, y0, y1, z0, z1 } = BB;
    bx(b, MT.dkgrey, x0, x1, y0, y0 + 0.05 * s, z0, z1); bx(b, MT.dkgrey, x0, x0 + 0.04 * s, y0, y1, z0, z1); bx(b, MT.dkgrey, x0, x1, y0, y1, z0, z0 + 0.04 * s); bx(b, MT.dkgrey, x0, x1, y0, y1, z1 - 0.04 * s, z1);
    bx(b, MT.dkgrey, x1 - 0.04 * s, x1, y0, y0 + 0.16 * s, z0, z1); bx(b, MT.frame, x0 + 0.1 * s, x1 - 0.1 * s, y1, G.yD - 0.34 * s, z1 + 0.05 * s, z1 + 0.12 * s); };
  const batInto = (b, i) => { const { x0, x1, y0, z0, z1 } = BB, w4 = (z1 - z0) / 4, zc = z0 + w4 * (i - 0.5), xc = (x0 + x1) / 2, h = 0.42 * s;
    bx(b, MT.black, x0 + 0.08 * s, x1 - 0.08 * s, y0 + 0.05 * s, y0 + 0.05 * s + h, zc - w4 * 0.42, zc + w4 * 0.42, 0.02 * s);
    cY(b, MT.redL, 0.035 * s, y0 + 0.05 * s + h, y0 + 0.1 * s + h, xc - 0.15 * s, zc, 8); cY(b, MT.lgrey, 0.035 * s, y0 + 0.05 * s + h, y0 + 0.1 * s + h, xc + 0.15 * s, zc, 8); };
  for (let i = 1; i <= 4; i++) BU["bat" + i] = (b) => batInto(b, i);
  BU.batcab = (b) => {
    const { x0, x1, y0, z0, z1 } = BB, w4 = (z1 - z0) / 4, yt = y0 + 0.5 * s, xc = (x0 + x1) / 2;
    for (let i = 1; i < 4; i++) tb(b, MT.black, [[xc + 0.15 * s, yt, z0 + w4 * (i - 0.5)], [xc, yt + 0.12 * s, z0 + w4 * i], [xc - 0.15 * s, yt, z0 + w4 * (i + 0.5)]], 0.025 * s, 8, 6);
    tb(b, MT.redL, [[xc - 0.15 * s, yt, z0 + w4 * 0.5], [x1 + 0.05 * s, yt + 0.1 * s, z0 + w4 * 0.5], [MS[0] - 0.05 * s, MS[1] + 0.3 * s, MS[2]], [MS[0], MS[1] + 0.15 * s, MS[2]]], 0.03 * s, 20, 6);
    tb(b, MT.black, [[xc + 0.15 * s, yt, z1 - w4 * 0.5], [x0 - 0.1 * s, yt - 0.3 * s, z1 - w4 * 0.5], [x0 - 0.3 * s, G.yF1 - 0.15 * s, -(G.fz + G.fw / 2)]], 0.03 * s, 16, 6);
  };
  BU.mainsw = (b) => { const [x, y, z] = MS; bx(b, MT.yellow, x, x + 0.14 * s, y - 0.2 * s, y + 0.2 * s, z - 0.17 * s, z + 0.17 * s, 0.02 * s); cX(b, MT.redL, 0.07 * s, x + 0.14 * s, x + 0.2 * s, y, z, 14);
    bx(b, MT.redL, x + 0.2 * s, x + 0.24 * s, y - 0.02 * s, y + 0.02 * s, z - 0.09 * s, z + 0.09 * s); };
  const zLi = -(G.fz - G.fw / 2 - 0.04 * s);
  BU.harn = (b) => {
    tb(b, MT.sysE, [[BB.x0 + 0.1 * s, BB.y0 + 0.3 * s, BB.z1 + 0.05 * s], [G.xf + 0.9 * s, G.yF1 - 0.1 * s, zLi], [G.xT0, G.yF1 - 0.1 * s, zLi],
      [G.xT1, G.yR1 - 0.1 * s, zLi], [G.xFe + 0.3 * s, G.yR1 - 0.1 * s, zLi]], 0.035 * s, 40, 6);
    tb(b, MT.sysE, [[G.xc0 + 0.35 * s, G.yF1 - 0.1 * s, zLi], [G.xc0 + 0.35 * s, G.yD - 0.6 * s, (zLi + G.zc) / 2], [G.xc0 + 0.35 * s, G.yD - 0.12 * s, G.zc]], 0.04 * s, 14, 6);
    tb(b, MT.sysE, [[BB.x1, BB.y1, BB.z1], [G.xF - 0.15 * s, G.yD - 0.25 * s, -0.6 * s], [G.xF - 0.15 * s, G.yD - 0.25 * s, G.zDk - 0.8 * s]], 0.03 * s, 16, 6);
  };
  BU.ecu = (b) => { bx(b, MT.dkgrey, G.xc0 - 0.45 * s, G.xc0 - 0.1 * s, G.yD, G.yD + 0.7 * s, G.zc - 0.35 * s, G.zc + 0.35 * s, 0.03 * s);
    if (K.hi) for (let i = 0; i < 5; i++) bx(b, MT.black, G.xc0 - 0.48 * s, G.xc0 - 0.45 * s, G.yD + 0.15 * s + i * 0.1 * s, G.yD + 0.19 * s + i * 0.1 * s, G.zc - 0.25 * s, G.zc + 0.25 * s);
    const yt = G.yD + 0.1 * s + 0.42 * (G.ch - 0.1 * s); bx(b, MT.black, G.xc1 - 0.42 * s, G.xc1 - 0.38 * s, yt + 0.1 * s, yt + 0.32 * s, G.zc - 0.5 * s, G.zc - 0.15 * s); };
  BU.altl = (b) => { const x0 = G.xE1 + 0.02 * s, x1 = G.xE1 + 0.27 * s, y = G.yK + 0.55 * s, z = 0.55 * s; cX(b, MT.alu, 0.14 * s, x0, x1, y, z, 18); cX(b, MT.black, 0.06 * s, x1, x1 + 0.05 * s, y, z, 10);
    b.add(MT.black, K.torus(0.32 * s, 0.02 * s, 4, 28).rotateY(Math.PI / 2).translate(G.xE1 + 0.24 * s, G.yK + 0.28 * s, 0.28 * s)); };
  const startInto = (b, sd) => { const x0 = G.xE0 + 0.6 * s, x1 = G.xE0 + 1.1 * s, y = G.yK - 0.2 * s, z = sd * 0.74 * s;
    cX(b, MT.black, 0.12 * s, x0, x1, y, z, 16); cX(b, MT.alu, 0.07 * s, x0 + 0.1 * s, x1 - 0.1 * s, y + 0.17 * s, z, 12); };
  BU.start1 = (b) => startInto(b, -1); BU.start2 = (b) => startInto(b, 1);
  BU.lights = (b) => { for (const z of [-(G.zDk - 1.15 * s), -0.55 * s, 0.55 * s, G.zDk - 1.15 * s]) { const x = G.xF, y = G.yD - 0.22 * s;
    bx(b, MT.black, x - 0.12 * s, x + 0.04 * s, y - 0.1 * s, y + 0.1 * s, z - 0.22 * s, z + 0.22 * s, 0.02 * s); bx(b, MT.lamp, x + 0.04 * s, x + 0.06 * s, y - 0.07 * s, y + 0.07 * s, z - 0.19 * s, z + 0.19 * s); } };
  BU.rlights = (b) => { const x = G.xFe, zo = G.fz + G.fw / 2; bx(b, MT.frame, x - 0.1 * s, x + 0.05 * s, G.yR0 + 0.1 * s, G.yR1 - 0.05 * s, -zo, zo);
    for (const sd of [-1, 1]) { bx(b, MT.redL, x - 0.14 * s, x - 0.1 * s, G.yR1 - 0.32 * s, G.yR1 - 0.12 * s, sd * (G.fz - 0.15 * s), sd * (G.fz + 0.1 * s));
      bx(b, MT.lamp, x - 0.14 * s, x - 0.1 * s, G.yR0 + 0.15 * s, G.yR0 + 0.3 * s,
      sd * (G.fz - 0.15 * s), sd * (G.fz + 0.1 * s)); } };
  BU.cam = (b) => {
    const cam = (x, y, z, dx, dz) => { bx(b, MT.black, x - 0.08 * s, x + 0.08 * s, y - 0.07 * s, y + 0.07 * s, z - 0.08 * s, z + 0.08 * s, 0.02 * s);
      bx(b, MT.glass, x + dx * 0.08 * s, x + dx * 0.1 * s, y - 0.04 * s, y + 0.04 * s,
      z - 0.04 * s + dz * 0.1 * s, z + 0.04 * s + dz * 0.1 * s); };
    cam(G.xF + 0.18 * s, G.yF0 + 0.62 * s, 0, 1, 0); cam(G.xF - 0.6 * s, G.yD - 0.2 * s, G.zDk + 0.09 * s, 0, 1); cam(G.xFe - 0.2 * s, G.yR1 + 0.14 * s, 0, -1, 0);
    bx(b, MT.black, G.xF + 0.1 * s, G.xF + 0.18 * s, G.yF0 + 0.18 * s, G.yF0 + 0.36 * s, -0.5 * s, -0.2 * s, 0.02 * s);
  };
  BU.sens = (b) => {
    const sn = (p, q) => { cY(b, MT.black, 0.04 * s, p[1], p[1] + 0.1 * s, p[0], p[2], 8); tb(b, MT.sysE, [[p[0], p[1] + 0.1 * s, p[2]], lerp3(p, q, 0.5), q], 0.012 * s, 8, 4); };
    for (const sd of [-1, 1]) { sn([G.xf + 0.32 * s, G.yF1 + 0.95 * s, sd * G.zS], [G.xf + 0.2 * s, G.yF1 + 0.7 * s, sd * G.fz]);
      sn([G.xr - 0.85 * s, G.yR1 + 0.45 * s, sd * 0.3 * s], [G.xr - 0.6 * s, G.yR1, sd * G.fz]); }
    sn([G.xE1 - 0.6 * s, G.yK + 0.3 * s, 0.66 * s], [G.xE1 - 1.0 * s, G.yK + 0.25 * s, 0.66 * s]); sn([G.xE1 + 0.05 * s, G.yK + 0.95 * s, 0], [G.xE1 - 0.3 * s, G.yK + 0.9 * s, 0]);
  };
  BU.horn = (b) => { for (const k of [0, 1]) { const z = G.zDk - 1.0 * s - k * 0.3 * s, y = G.yD - 0.45 * s;
    b.add(MT.dkgrey, K.lathe([[0.03 * s, 0], [0.05 * s, 0.25 * s], [0.13 * s, 0.38 * s], [0.125 * s, 0.39 * s]], 16).rotateZ(-Math.PI / 2).translate(G.xF - 0.55 * s, y, z)); }
    bx(b, MT.black, G.xFe + 0.1 * s, G.xFe + 0.3 * s, G.yR0 - 0.15 * s, G.yR0, -0.15 * s, 0.15 * s, 0.02 * s); };
  BU.payld = (b) => { for (const sd of [-1, 1]) { const x = G.xDr + 0.25 * s, z = sd * (G.zDk - 0.02 * s);
    bx(b, MT.black, x - 0.1 * s, x + 0.1 * s, G.yD + 0.12 * s, G.yD + 0.62 * s, z - 0.06 * s, z + 0.06 * s, 0.02 * s);
    [MT.greenL, MT.amber, MT.redL].forEach((m, i) => cZ(b, m, 0.055 * s, z, z + sd * 0.075 * s, x, G.yD + 0.22 * s + i * 0.15 * s, 12)); } };
  BU.gnd = (b) => {
    const z = zLi, x0 = G.xA0 + 0.2 * s, x1 = G.xE0 + 0.6 * s, y = railY((x0 + x1) / 2, 1) + 0.1 * s;
    bx(b, MT.copper, x0, x1, y - 0.03 * s, y + 0.03 * s, z - 0.02 * s, z + 0.02 * s);
    tb(b, MT.copper, [[x0 + 0.3 * s, y, z], [x0 + 0.35 * s, y + 0.15 * s, z + 0.1 * s], [x0 + 0.4 * s, G.yA - G.rA * 0.6, -G.rA * 0.78]], 0.02 * s, 10, 5);
    tb(b, MT.copper, [[x1 - 0.2 * s, y, z], [x1 - 0.2 * s, y + 0.1 * s, z + 0.08 * s], [x1 - 0.15 * s, G.yK - 0.15 * s, -0.62 * s]], 0.02 * s, 10, 5);
  };
  // --- бүхээг (ROPS/FOPS), суудал, агааржуулагч, толь, шат, хашлага, гал унтраах ---
  const CB = (() => { const y0 = G.yD + 0.1 * s, y1 = G.yD + G.ch; return { y0, y1, yt: y0 + 0.42 * (y1 - y0), x0: G.xc0, x1: G.xc1, z0: G.zc0, z1: G.zc1, xs: G.xc1 - 0.3 * s }; })();
  BU.cabmt = (b) => { const { x0, x1, z0, z1 } = CB; for (const x of [x0 + 0.2 * s, x1 - 0.2 * s]) for (const z of [z0 + 0.2 * s, z1 - 0.2 * s]) {
    cY(b, MT.rubber, 0.1 * s, G.yD, G.yD + 0.07 * s, x, z, 14); cY(b, MT.steel, 0.12 * s, G.yD + 0.07 * s, G.yD + 0.1 * s, x, z, 14); } };
  BU.cab = (b) => {
    const { y0, y1, yt, x0, x1, z0, z1, xs } = CB, P = MT.cabP, pw = 0.09 * s, dx1 = x0 + 0.92 * s;
    bx(b, P, x0, x1, y0, yt, z0, z1, 0.04 * s); bx(b, MT.dkgrey, x0 + 0.05 * s, x1 - 0.05 * s, y0 - 0.04 * s, y0, z0 + 0.05 * s, z1 - 0.05 * s);
    for (const z of [z0 + pw / 2, z1 - pw / 2]) { b.add(P, K.slab([x1, yt], [xs, y1], pw, z - pw / 2, z + pw / 2)); bx(b, P, x0, x0 + pw, yt, y1, z - pw / 2, z + pw / 2); }
    bx(b, P, dx1, dx1 + pw, yt, y1, z0, z0 + pw); bx(b, P, x0 + 1.1 * s, x0 + 1.1 * s + pw, yt, y1, z1 - pw, z1);
    bx(b, P, x0 - 0.06 * s, xs + 0.08 * s, y1, y1 + 0.12 * s, z0 - 0.06 * s, z1 + 0.06 * s, 0.04 * s);
    bx(b, P, x0, x0 + 0.06 * s, yt, y1, z0, z1); bx(b, MT.glass, x0 - 0.012 * s, x0, yt + 0.25 * s, y1 - 0.15 * s, z0 + 0.3 * s, z1 - 0.3 * s);
    const sideQ = (xa) => [[xa, yt + 0.03 * s], [x1 - 0.05 * s, yt + 0.03 * s], [xs - 0.02 * s, y1 - 0.03 * s], [xa, y1 - 0.03 * s]];
    b.add(MT.glass, K.prismZ(sideQ(x0 + pw), z1 - 0.02 * s, z1 - 0.005 * s)); b.add(MT.glass, K.prismZ(sideQ(dx1 + pw), z0 + 0.005 * s, z0 + 0.02 * s));
    bx(b, MT.dkgrey, x1 - 0.4 * s, x1 - 0.06 * s, yt - 0.15 * s, yt + 0.12 * s, z0 + 0.1 * s, z1 - 0.1 * s, 0.02 * s);
    const sz = G.zc - 0.35, sx = G.xc + 0.05 + 0.55;
    rod(b, MT.black, [x1 - 0.15 * s, yt, sz], [sx, yt + 0.25, sz], 0.03, 8); b.add(MT.black, K.torus(0.2, 0.018, 6, 24).rotateX(Math.PI / 2).rotateZ(0.5).translate(sx, yt + 0.27, sz));
    for (const sd of [-1, 1]) bx(b, MT.amber, xs - 0.05 * s, xs + 0.05 * s, y1 + 0.12 * s, y1 + 0.2 * s, G.zc + sd * 0.6 * s - 0.06 * s, G.zc + sd * 0.6 * s + 0.06 * s, 0.02 * s);
    bx(b, MT.rail, x0 + 0.1 * s, x0 + 0.8 * s, yt - 0.05 * s, yt - 0.02 * s, z0 - 0.08 * s, z0 - 0.05 * s);
  };
  BU.door = (b) => {
    const { y0, y1, yt, x0, z0 } = CB, d0 = x0 + 0.14 * s, d1 = x0 + 0.92 * s, z = z0 - 0.03 * s, P = MT.cabP, h = 0.025 * s;
    bx(b, P, d0, d1, y0 + 0.05 * s, yt, z - h, z + h, 0.02 * s);
    bx(b, P, d0, d0 + 0.06 * s, yt, y1 - 0.05 * s, z - h, z + h); bx(b, P, d1 - 0.06 * s, d1, yt, y1 - 0.05 * s, z - h, z + h); bx(b, P, d0, d1, y1 - 0.11 * s, y1 - 0.05 * s, z - h, z + h);
    bx(b, MT.glass, d0 + 0.06 * s, d1 - 0.06 * s, yt, y1 - 0.11 * s, z - 0.012 * s, z + 0.012 * s);
    bx(b, MT.steel, d1 - 0.22 * s, d1 - 0.08 * s, yt - 0.13 * s, yt - 0.09 * s, z - 0.06 * s, z - h);
  };
  BU.glass = (b) => { const { y1, yt, x1, z0, z1, xs } = CB; b.add(MT.glass, K.slab([x1 + 0.006 * s, yt + 0.03 * s], [xs + 0.006 * s, y1 - 0.03 * s], 0.02 * s, z0 + 0.08 * s, z1 - 0.08 * s));
    b.add(MT.black, K.slab([x1 + 0.004 * s, yt + 0.01 * s], [x1 + 0.004 * s - 0.02 * s, yt + 0.06 * s], 0.03 * s, z0 + 0.08 * s, z1 - 0.08 * s)); };
  const seatInto = (b, x, z, k) => {
    const y0 = CB.y0, m = K.mat([x, y0, z], [0, 0, 0], k);
    b.add(MT.dkgrey, K.box(0.34, 0.36, 0.34).translate(0, 0.18, 0), m); b.add(MT.seat, K.rbox(0.52, 0.15, 0.54, 0.04).translate(0, 0.43, 0), m);
    b.add(MT.seat, K.rbox(0.14, 0.75, 0.52, 0.04).rotateZ(0.18).translate(-0.3, 0.86, 0), m); b.add(MT.seat, K.rbox(0.1, 0.22, 0.3, 0.03).translate(-0.36, 1.36, 0), m);
    for (const sd of [-1, 1]) b.add(MT.seat, K.box(0.36, 0.07, 0.07).translate(-0.06, 0.66, sd * 0.3), m);
    b.add(MT.amber, K.box(0.02, 0.55, 0.05).rotateX(0.5).translate(-0.2, 0.82, 0.12), m);
  };
  BU.seat = (b) => seatInto(b, G.xc + 0.05, G.zc - 0.35, 1);
  BU.seat2 = (b) => seatInto(b, G.xc - 0.15, G.zc + 0.5, 0.85);
  BU.hvac = (b) => { const { y1, x0, z0, z1 } = CB;
    bx(b, MT.white, x0 + 0.08 * s, x0 + 0.9 * s, y1 + 0.12 * s, y1 + 0.36 * s, z0 + 0.15 * s, z1 - 0.15 * s, 0.04 * s);
    for (const sd of [-1, 1]) cY(b, MT.dkgrey, 0.17 * s, y1 + 0.36 * s, y1 + 0.375 * s, x0 + 0.5 * s, G.zc + sd * 0.42 * s, 20);
    if (K.hi) for (let i = 0; i < 4; i++) bx(b, MT.dkgrey, x0 + 0.9 * s, x0 + 0.91 * s, y1 + 0.16 * s + i * 0.05 * s, y1 + 0.18 * s + i * 0.05 * s, z0 + 0.3 * s, z1 - 0.3 * s); };
  BU.wiper = (b) => { const { yt, y1, x1, xs } = CB; for (const zz of [G.zc - 0.45 * s, G.zc + 0.35 * s]) {
    const p0 = [x1 + 0.03 * s, yt + 0.06 * s, zz], p1 = lerp3([x1, yt, zz], [xs, y1, zz], 0.62); p1[0] += 0.03 * s;
      rod(b, MT.black, p0, p1, 0.014 * s, 6); cZ(b, MT.black, 0.02 * s, zz - 0.04 * s, zz + 0.04 * s, p0[0], p0[1], 8); } };
  const mirInto = (b, sd) => { const z = sd * (G.zDk - 0.08 * s), base = [G.xF - 0.12 * s, G.yD + 0.95, z], tip = [G.xF + 0.45 * s, G.yD + 1.45, z + sd * 0.45 * s];
    rod(b, MT.rail, [G.xF - 0.12 * s, G.yD, z], base, 0.035, 8); rod(b, MT.rail, base, tip, 0.03, 8);
    bx(b, MT.black, tip[0] - 0.06, tip[0] + 0.06, tip[1] - 0.05, tip[1] + 0.6, tip[2] - 0.22, tip[2] + 0.22, 0.03); bx(b, MT.mirror, tip[0] - 0.075, tip[0] - 0.06, tip[1], tip[1] + 0.55, tip[2] - 0.19, tip[2] + 0.19); };
  BU.mirl = (b) => mirInto(b, -1); BU.mirr = (b) => mirInto(b, 1);
  function inclLadder(b, sd) {
    const za = sd * (G.zDk - 0.15 * s), zb = sd * (G.zDk - 0.85 * s), p0 = [G.xF + 0.62 * s, 0.45, 0], p1 = [G.xF + 0.04 * s, G.yD, 0];
    for (const z of [za, zb]) { rod(b, MT.rail, [p0[0], p0[1], z], [p1[0], p1[1], z], 0.035, 8); rod(b, MT.rail, [p1[0], p1[1], z], [p1[0] - 0.05, p1[1] + RH, z], 0.03, 8);
      rod(b, MT.rail, [p0[0] - 0.05, p0[1] + RH, z], [p1[0] - 0.05, p1[1] + RH, z], 0.025, 8); cY(b, MT.rail, 0.025, p0[1], p0[1] + RH, p0[0] - 0.05, z, 8); }
    const n = Math.max(4, Math.round((p1[1] - p0[1]) / 0.3));
    for (let i = 1; i < n; i++) { const p = lerp3(p0, p1, i / n); bx(b, MT.dkgrey, p[0] - 0.07, p[0] + 0.07, p[1] - 0.025, p[1] + 0.01, Math.min(za, zb), Math.max(za, zb)); }
  }
  BU.stair = (b) => {
    if (ST.t === "ladderL") { inclLadder(b, -1); return; }
    const { zA, zT, x0, x1 } = ST, yA = G.yBu, yD = G.yD, dy = yD - yA, dz = zT - zA;
    for (const [a, c] of [[x0, x0 + 0.07 * s], [x1 - 0.07 * s, x1]]) b.add(MT.deck, K.prismX([[zA, yA - 0.22 * s], [zT, yD - 0.22 * s], [zT, yD], [zA, yA]], a, c));
    const n = Math.max(6, Math.round(dy / 0.2));
    for (let i = 1; i < n; i++) { const y = yA + (dy * i) / n, z = zA + (dz * i) / n; bx(b, MT.dkgrey, x0 + 0.07 * s, x1 - 0.07 * s, y - 0.04, y, z - 0.14, z + 0.14); }
    bx(b, MT.dkgrey, G.xF - 0.02 * s, x1, yD - 0.06, yD, zT - 0.45 * s, zT + 0.45 * s); bx(b, MT.dkgrey, x0, x1, yA - 0.06, yA, zA - 0.35 * s, zA + 0.35 * s);
    for (const x of [x0 - 0.02, x1 + 0.02]) { rod(b, MT.rail, [x, yA + RH, zA], [x, yD + RH, zT], RT, 8); rod(b, MT.rail, [x, yA + RH * 0.5, zA], [x, yD + RH * 0.5, zT], RT, 8);
      for (const t of [0, 0.5, 1]) { const y = yA + dy * t, z = zA + dz * t; cY(b, MT.rail, RT, y, y + RH, x, z, 8); } }
    const xl = x0 + 0.36 * s; ladder(b, MT.rail, [xl, 0.5, zA], [xl, yA + 0.9, zA], "z", 0.55);
  };
  BU.rail1 = (b) => railZ(b, MT.rail, G.xF - 0.06 * s, -(G.zDk - 0.06 * s), G.zDk - 0.06 * s, G.yD, ST.gapF);
  BU.rail2 = (b) => railX(b, MT.rail, -(G.zDk - 0.06 * s), G.xDr + 0.1 * s, G.xF - 0.12 * s, G.yD, e2gap(-1));
  BU.ladder2 = (b) => {
    if (!E2.vert) { inclLadder(b, 1); return; }
    const z = E2.side * (G.zDk + 0.07 * s), xc = G.xDr + 0.38 * s;
    ladder(b, MT.rail, [xc, 0.6, z], [xc, G.yD + RH, z], "x", 0.5);
    for (const d of [-0.25, 0.25]) bx(b, MT.rail, xc + d - 0.02, xc + d + 0.02, G.yD - 0.3 * s, G.yD - 0.25 * s, z, E2.side * (G.zDk - 0.05 * s));
  };
  BU.fire = (b) => {
    const z = G.zc0 + 0.25 * s;
    for (const k of [0, 1]) { const x = G.xDr + 0.25 * s + k * 0.32 * s; cY(b, MT.red, 0.13 * s, G.yD, G.yD + 0.85 * s, x, z, 18); b.add(MT.red, K.sphere(0.13 * s, 18, 8).translate(x, G.yD + 0.85 * s, z));
      cY(b, MT.steel, 0.04 * s, G.yD + 0.95 * s, G.yD + 1.05 * s, x, z, 8); }
    tb(b, MT.red, [[G.xDr + 0.25 * s, G.yD + 1.05 * s, z], [G.xDr + 0.2 * s, G.yD + 1.1 * s, z + 0.25 * s], [G.xDr + 0.05 * s, G.yD - 0.2 * s, z + 0.6 * s], [G.xE0 + 0.5 * s, G.yD - 0.25 * s, -0.6 * s],
      [G.xE1 - 0.3 * s, G.yD - 0.25 * s, -0.6 * s]], 0.022 * s, 30, 5);
    bx(b, MT.red, G.xF - 0.32 * s, G.xF - 0.2 * s, G.yD + 0.8, G.yD + 1.0, -(G.zDk - 0.3 * s), -(G.zDk - 0.18 * s), 0.01);
  };
  // --- кузов (нугасаар эргэх), өргөх цилиндр, чулуу цохигч, кузов халаах суваг ---
  function bodyInto(b) {
    const P = MT.bodyP, { xB, xBF, xK, yB, rise, yTR, yTF, xW1, yCan, xCan, zSd, W2, xh } = G, Hh = S.H, t = 0.06 * s, yc1 = Hh - 0.12 * s, yv = yB + 0.45 * s;
    const side = [[xBF, yB], [xK, yB], [xB, yB + rise], [xB, yTR], [xW1, yTF]];
    for (const sd of [-1, 1]) b.add(P, K.ext(K.shape(side), t, 0).translate(0, 0, sd * (zSd - t / 2)));
    if (S.body === "v") for (const sd of [-1, 1]) {
      b.add(P, K.prismX([[0, yB], [sd * zSd, yv], [sd * zSd, yv + 0.07 * s], [0, yB + 0.07 * s]], xK, xBF));
      const Q = [[xK, yB, 0], [xK, yv, sd * zSd], [xB, yB + rise, sd * zSd], [xB, yB + rise, 0]]; b.add(P, K.hexa(Q.concat(Q.map((p) => [p[0], p[1] + 0.07 * s, p[2]]))));
    } else { b.add(P, K.slab([xK, yB], [xBF, yB], 0.07 * s, -zSd, zSd)); b.add(P, K.slab([xB, yB + rise], [xK, yB], 0.07 * s, -zSd, zSd)); }
    b.add(P, K.slab([xBF, yB], [xW1, yCan], 0.07 * s, -zSd, zSd));
    b.add(P, K.slab([xW1, yCan], [xCan, yc1], 0.1 * s, -W2, W2));
    for (const z of [0.6 * s, W2 - 0.4 * s]) for (const sd of [-1, 1]) b.add(P, K.slab([xW1, yCan], [xCan - 0.15 * s, yc1 - 0.01 * s], -0.22 * s, sd * z - 0.07 * s, sd * z + 0.07 * s));
    bx(b, P, xCan - 0.1 * s, xCan, yc1 - 0.28 * s, yc1 + 0.1 * s, -W2, W2);
    for (const sd of [-1, 1]) b.add(P, K.slab([xW1, yCan], [xCan, yc1], -0.18 * s, sd * W2 - 0.05 * s, sd * W2));
    const yt = (x) => yTR + ((x - xB) / (xW1 - xB)) * (yTF - yTR), yb = (x) => (x >= xK ? yB : yB + ((xK - x) / (xK - xB)) * rise);
    for (const sd of [-1, 1]) {
      b.add(P, K.slab([xB, yTR], [xW1, yTF], 0.16 * s, sd * (zSd - 0.04 * s), sd * (zSd + 0.14 * s)));
      const n = S.body === "rib" ? 9 : S.body === "flat" ? 3 : 4, xa = xB + 0.35 * s, xz = xBF - 0.3 * s;
      for (let i = 1; i <= n; i++) { const x = xa + ((xz - xa) * (i - 0.5)) / n; bx(b, P, x - 0.07 * s, x + 0.07 * s, yb(x) + 0.05 * s, yt(x) - 0.02 * s, sd * zSd, sd * (zSd + 0.12 * s)); }
      if (S.body === "box") for (const f of [0.35, 0.68]) { const ya = (x) => yb(x) + (yt(x) - yb(x)) * f; b.add(P, K.slab([xB + 0.1 * s, ya(xB + 0.1 * s)], [xBF + 0.05 * s, ya(xBF + 0.05 * s)], 0.12 * s,
        sd * zSd, sd * (zSd + 0.1 * s))); }
      if (S.body === "dual") b.add(MT.bodyD, K.slab([xB + 0.2 * s, yTR + 0.15 * s], [xW1 - 0.3 * s, yTF + 0.15 * s], 0.42 * s, sd * (zSd - 0.02 * s), sd * (zSd + 0.06 * s)));
      if (S.body === "v") b.add(P, K.slab([xK, yB - 0.02 * s], [xBF, yB - 0.02 * s], -0.3 * s, sd * (zSd - 0.02 * s), sd * (zSd + 0.1 * s)));
      bx(b, P, xh - 0.2 * s, xh + 0.2 * s, G.yh - 0.2 * s, G.yR1 + 0.5 * s, sd * (G.fz + G.fw / 2 + 0.02 * s), sd * (G.fz + G.fw / 2 + 0.2 * s), 0.03 * s);
      cZ(b, MT.cast, 0.15 * s, sd * (G.fz + G.fw / 2 + 0.02 * s), sd * (G.fz + G.fw / 2 + 0.2 * s), xh, G.yh, 18);
      bx(b, P, G.xHu - 0.2 * s, G.xHu + 0.2 * s, G.yHu - 0.16 * s, yB, sd * (G.fz + G.fw / 2), sd * (G.zH + 0.26 * s), 0.02 * s);
    }
    if (S.body === "box") b.add(P, K.slab([xB, yB + rise], [xB - 0.35 * s, yB + rise + 0.35 * s], 0.07 * s, -zSd, zSd));
    bz(b, P, xh - 0.1 * s, G.xT1 + 0.4 * s, G.yR1 + 0.06 * s, yB, G.fz - G.fw / 2, G.fz + G.fw / 2);
    const nr = Math.max(4, Math.round((xBF - xK) / (1.1 * s)));
    for (let i = 0; i <= nr; i++) { const x = xK + ((xBF - xK) * i) / nr;
      if (S.body === "v") for (const sd of [-1, 1]) b.add(P, K.prismX([[0, yB - 0.18 * s], [sd * zSd, yB - 0.18 * s], [sd * zSd, yv], [0, yB]], x - 0.08 * s, x + 0.08 * s));
      else bx(b, P, x - 0.08 * s, x + 0.08 * s, yB - 0.18 * s, yB, -zSd, zSd); }
    for (let i = 1; i < 3; i++) { const f = i / 3, x = xK + (xB - xK) * f, y = yB + rise * f; b.add(P, K.prismX([[-zSd, y - 0.18 * s], [zSd, y - 0.18 * s], [zSd, y], [-zSd, y]], x - 0.08 * s, x + 0.08 * s)); }
    if (K.hi) for (let i = 1; i < 4; i++) { const z = -zSd + (i * 2 * zSd) / 4; b.add(P, K.slab([xBF - 0.02 * s, yB + 0.1 * s], [xW1 - 0.02 * s, yCan - 0.1 * s], -0.1 * s, z - 0.06 * s, z + 0.06 * s)); }
  }
  const rejInto = (b, sd) => { const z = sd * S.rtz, x = G.xr - 0.15 * s, y1 = R + 0.95 * s;
    bx(b, MT.bodyP, x - 0.3 * s, x + 0.3 * s, G.yB - 0.17 * s, G.yB, z - 0.1 * s, z + 0.1 * s);
    rod(b, MT.steel, [x, G.yB - 0.15 * s, z], [x - 0.15 * s, y1, z], 0.025 * s, 8); bx(b, MT.dkgrey, x - 0.4 * s, x + 0.05 * s, y1 - 0.08 * s, y1 + 0.08 * s, z - 0.025 * s, z + 0.025 * s); };
  const bheatInto = (b) => {
    const P = MT.bodyP; bx(b, MT.cast, G.xBF - 0.3 * s, G.xBF, G.yB + 0.12 * s, G.yB + 0.52 * s, 0.08 * s, 0.55 * s, 0.03 * s);
    for (const sd of [-1, 1]) { bx(b, P, G.xK, G.xBF, G.yB, G.yB + 0.25 * s, sd * G.zSd, sd * (G.zSd + 0.14 * s));
      b.add(P, K.slab([G.xB + 0.2 * s, G.yB + G.rise], [G.xK, G.yB], 0.25 * s, sd * G.zSd, sd * (G.zSd + 0.14 * s)));
      cX(b, MT.iron, 0.07 * s, G.xB - 0.05 * s, G.xB + 0.25 * s, G.yB + G.rise + 0.12 * s, sd * (G.zSd + 0.07 * s), 10); }
  };
  function hoistObj(name, sd) {
    const z = sd * G.zH, pl = new T.Vector3(G.xHl, G.yHl, z), pu = new T.Vector3(G.xHu, G.yHu, z), L0 = pl.distanceTo(pu);
    const pv = new T.Group(), st2 = new T.Group(), st3 = new T.Group();
    sharedIn(name + ".1", (b1) => {
      b1.add(MT.dkgrey, K.cyl(0.19 * s, 0.19 * s, L0 - 0.2 * s, 24).translate(0, (L0 - 0.2 * s) / 2 + 0.05 * s, 0)); b1.add(MT.cast, K.cylZ(0.13 * s, 0.32 * s, 16));
      b1.add(MT.dkgrey, K.cyl(0.215 * s, 0.215 * s, 0.08 * s, 24).translate(0, L0 - 0.19 * s, 0)); b1.add(MT.sysH, K.cylX(0.04 * s, 0.12 * s, 8).translate(0.2 * s, 0.25 * s, 0));
    }, pv);
    sharedIn(name + ".2", (b2) => {
      b2.add(MT.chrome, K.cyl(0.15 * s, 0.15 * s, L0 - 0.35 * s, 20).translate(0, 0.1 * s + (L0 - 0.35 * s) / 2, 0)); b2.add(MT.dkgrey, K.cyl(0.165 * s, 0.165 * s, 0.05 * s, 20).translate(0, L0 - 0.27 * s, 0));
    }, st2);
    sharedIn(name + ".3", (b3) => {
      b3.add(MT.chrome, K.cyl(0.11 * s, 0.11 * s, L0 - 0.27 * s, 18).translate(0, 0.15 * s + (L0 - 0.27 * s) / 2, 0)); b3.add(MT.cast, K.cylZ(0.11 * s, 0.3 * s, 16).translate(0, L0, 0));
      b3.add(MT.cast, K.cyl(0.125 * s, 0.125 * s, 0.14 * s, 16).translate(0, L0 - 0.1 * s, 0));
    }, st3);
    pv.add(st2, st3);
    pv.position.copy(pl); pv.quaternion.setFromUnitVectors(UP, pu.clone().sub(pl).normalize());
    const o = K.grp(null, name, [pv]); o.userData.hz = { pv, st2, st3, pl, u0: pu.clone().sub(new T.Vector3(G.xh, G.yh, z)), L0, z }; return o;
  }
  const _hp = new T.Vector3();
  function setHoist(o, a) {
    const h = o.userData.hz; if (!h) return;
    const c = Math.cos(a), sn = Math.sin(a);
    _hp.set(G.xh + h.u0.x * c - h.u0.y * sn, G.yh + h.u0.x * sn + h.u0.y * c, h.z).sub(h.pl);
    const l = _hp.length(); h.pv.quaternion.setFromUnitVectors(UP, _hp.normalize());
    const e = Math.max(0, l - h.L0); h.st2.position.y = e / 2; h.st3.position.y = e;
  }
  function tiltObjs() {
    const tp = (name, fill) => { const core = sharedIn(name, fill, new T.Group()); core.position.set(-G.xh, -G.yh, 0);
      const inner = new T.Group(); inner.add(core); inner.position.set(G.xh, G.yh, 0); const o = K.grp(null, name, [inner]); o.userData.inner = inner; return o; };
    const O = { body: tp("body", bodyInto), hoist1: hoistObj("hoist1", -1), hoist2: hoistObj("hoist2", 1), rej1: tp("rej1", (b) => rejInto(b, -1)), rej2: tp("rej2", (b) => rejInto(b, 1)) };
    if (S.heat) O.bheat = tp("bheat", bheatInto);
    return O;
  }
  const TILTU = ["body", "hoist1", "hoist2", "rej1", "rej2", "bheat"];
  // хүний дүрс (1.8 м) — масштаб
  function human(g, x, z) {
    const m = K.mat([x, 0, z]), CG = (r, l) => (T.CapsuleGeometry ? new T.CapsuleGeometry(r, l, 4, 10) : K.cyl(r, r, l + 2 * r, 10));
    const o = sharedIn("human" + x + "," + z, (b) => {
      for (const sd of [-1, 1]) b.add(MT.pants, CG(0.075, 0.72).translate(0, 0.46, sd * 0.11), m);
      b.add(MT.vest, CG(0.17, 0.42).translate(0, 1.16, 0), m);
      for (const sd of [-1, 1]) b.add(MT.vest, CG(0.055, 0.5).rotateX(sd * 0.12).translate(0, 1.12, sd * 0.24), m);
      b.add(MT.skin, K.sphere(0.11, 14, 10).translate(0, 1.64, 0), m); b.add(MT.helmet, new T.SphereGeometry(0.125, 14, 8, 0, TAU, 0, Math.PI / 2).translate(0, 1.67, 0), m);
      b.add(MT.lamp, K.box(0.02, 0.05, 0.36).translate(0.17, 1.22, 0), m);
    }, new T.Group());
    o.name = "human"; g.add(pick0(o)); return o;
  }
  const UNITS = ["frame", "deck", "eng", "emount", ...[1, 2, 3, 4].slice(0, S.turbo).map((i) => "turbo" + i), "airf1", "airf2", "intake", "exh", "rad", "fan", "hosec", "grille", "hood", "fuelt", "fpump", "fline",
    "alt", "blower", "inv", "grid", "grf1", ...(S.fans > 1 ? ["grf2"] : []), "hvc1", "hvc2", "ft1", "ft2", "rt1", "rt2", "rt3", "rt4", "fhub1", "fhub2", "fsus1", "fsus2", "rsus1", "rsus2", "raxle", "pivot",
    "panh", "steer1", "steer2", "tierod", "wm1", "wm2", "pl1", "pl2", "rbrk1", "rbrk2", "hpump", "htank", "hfilt", "hpipe", "hvalve", "hhose", "accum", "bpad", "bpin1", "bpin2", "batbox", "bat1", "bat2",
    "bat3", "bat4", "batcab", "mainsw", "harn", "ecu", "altl", "start1", "start2", "lights", "rlights", "cam", "sens", "horn", "payld", "gnd", "cabmt", "cab", "door", "glass", "seat", "seat2", "hvac",
    "wiper", "mirl", "mirr", "stair", "rail1", "rail2", "ladder2", "fire"];

  /* ======================= эд анги, ажилбар, хэмжилт ======================= */
  const side = (sd) => (sd < 0 ? "зүүн" : "баруун");
  const TK = [1, 2, 3, 4].slice(0, S.turbo).map((i) => "turbo" + i), GF = S.fans > 1 ? ["grf1", "grf2"] : ["grf1"];
  const wheelTool = { s: "Дугуй бариулагч, гидравлик түлхүүр", b: "Дугуй бариулагч, моментын түлхүүр" }, wheelFit = "Обод боолтыг загалмай дарааллаар 2–3 шатаар моментоор чангална";
  const tread = () => num("tread", "Хээний гүн (төв)", "мм", r0(80 * s), [r0(30 * s), null], null, "Хээний гүн хэмжигч", { d: 0, repN: "Дугуй солих" });
  function partsA() {
    const ft = (i, sd) => ({ k: "ft" + i, cls: "ft", n: `Урд дугуй (${side(sd)})`, ru: "переднее колесо (шина, обод)", dep: ["fhub" + i], dir: [0, sd > 0 ? 0.4 * s : 0, sd * 2.6 * s],
      info: `Радиаль уурхайн дугуй ${S.tyre}, обод ба түгжих цагирагтай. Хээний гүн, хажуугийн зүсэлт, даралтыг хянана; солихдоо дугуй бариулагч хэрэглэнэ.`, tool: wheelTool, fit: wheelFit,
      checks: [tread(), go("cut", "Хажуугийн зүсэлт, хөөлт", "Нүдэн үзлэг", { repN: "Дугуй солих" })] });
    const rt = (i, sd, outer) => ({ k: "rt" + i, cls: "rt", n: `Хойд дугуй (${side(sd)}, ${outer ? "гадна" : "дотор"})`, ru: "заднее колесо (сдвоенное)", dep: outer ? ["rt" + (i - 1)] : ["raxle"],
      dir: [0, sd > 0 ? 0.4 * s : 0, sd * (outer ? 4.4 : 2.6) * s], tool: wheelTool, fit: wheelFit,
      info: "Хос дугуйн нэг: мотор-дугуйн ступицад обод, тусгаарлах цагирагаар бэхэлнэ. Хос дугуйн диаметрийн зөрүү ихсэхэд нэг нь хэт ачаалалтай болно.", checks: [tread()] });
    const fh = (i, sd) => ({ k: "fhub" + i, crit: true, n: `Урд ступица, тоормос (${side(sd)})`, ru: "ступица переднего колеса с тормозом", dep: ["fsus" + i], dir: [0.3 * s, 0, sd * 1.6 * s],
      info: "Холхивч дээр эргэх ступица ба нойтон дисктэй тоормосны блок: дугуйг шпиндельд холбож, тоормосны моментыг дамжуулна. Люфт, дискний элэгдлийг хэмжинэ.",
      tool: "Ступица татагч, кран", fit: "Холхивчийн урьдчилсан чангаралтыг тохируулна",
      checks: [num("play", "Холхивчийн тэнхлэгийн люфт", "мм", 0.1, [0, 0.25], [0, 0.6], "Индикатор", { d: 2, fixN: "Холхивч тохируулах" }),
        num("disc", "Тоормосны дискний элэгдэл", "мм", 0.6, [0, 1.5], null, "Элэгдлийн хэмжигч", { d: 1, repN: "Дискний багц солих" })] });
    const fs = (i, sd) => ({ k: "fsus" + i, n: `Урд түдгэлзүүрийн цилиндр (${side(sd)})`, ru: "передний цилиндр подвески (гидропневматический)", dir: [0, 1.4 * s, sd * 1.0 * s], tool: "Кран, тусгай түлхүүр",
      info: "Азот-тосон цилиндр: доод хэсэгт шпиндель, хөшүүргүүд; дээд хэсэг рамын тулгуурт бэхэлнэ. Цохилтыг шингээж, урд дугуйн эргэх тэнхлэг болно.",
      checks: [num("ext", "Штокны цухуйлт (хоосон)", "мм", r0(230 * s), [r0(205 * s), r0(255 * s)], [r0(150 * s), r0(320 * s)], "Шугам", { d: 0, fixN: "Азот, тос цэнэглэх" })] });
    const rs = (i, sd) => ({ k: "rsus" + i, n: `Хойд түдгэлзүүрийн цилиндр (${side(sd)})`, ru: "задний цилиндр подвески", dep: ["raxle"], dir: [0, 1.0 * s, sd * 1.4 * s],
      info: "Хойд гүүр ба рамын хооронд суух азот-тосон цилиндр: ачааны цохилтыг шингээнэ. Даралтын мэдрэгч нь ачааны жинг тооцоход оролцоно.",
      checks: [num("ext", "Штокны цухуйлт (хоосон)", "мм", r0(200 * s), [r0(175 * s), r0(225 * s)], [r0(120 * s), r0(290 * s)], "Шугам", { d: 0, fixN: "Азот, тос цэнэглэх" })] });
    const sr = (i, sd) => ({ k: "steer" + i, crit: true, n: `Жолооны цилиндр (${side(sd)})`, ru: "цилиндр рулевого управления", dep: ["fsus" + i], dir: [1.0 * s, 0.4 * s, sd * 0.8 * s],
      info: "Давхар үйлчилгээтэй гидравлик цилиндр: рам ба шпиндельний хөшүүргийг холбож урд дугуйг эргүүлнэ. Бөмбөлөг холбоосын люфт, гоожилтыг шалгана.",
      checks: [num("play", "Бөмбөлөг холбоосын люфт", "мм", 0.2, [0, 0.6], [0, 1.2], "Индикатор", { d: 1, fixN: "Холбоос солих" }), go("leak", "Штокны гоожилт", "Нүдэн үзлэг", { fix: true,
        fixN: "Битүүмжлэгч солих" })] });
    return [
      { k: "frame", fixed: true, crit: true, n: "Рам (бусад угсралттай)", ru: "рама",
        info: "Гагнасан хайрцаг огтлолтой хоёр лонжерон, хөндлөвч, тавцангийн тулгуур: хөдөлгүүр, кузов, түдгэлзүүрийн ачааллыг даана. Ан цавыг гагнаасны орчимд НК-аар шалгана.",
        checks: [ndt("crack", "Гагнаасны ан цав (НК)", "Соронзон / хэт авианы НК"), num("diag", "Рамын диагоналийн зөрүү", "мм", 2, [0, 6], [0, 15], "Хэмжих тууз", { d: 0, fixN: "Рам тэгшлэх" })] },
      { k: "jack", op: true, crit: true, n: "Машиныг өргөж, тулгуур (стенд) тавих", nb: "Тулгуурыг авч, машиныг буулгах",
        info: "Хоосон машиныг тэгш, хатуу талбайд зогсоож, өргөгчөөр рамыг өргөөд гүүр, рамын доор даацтай тулгуур тавина. Өргөсөн машины доор тулгуургүй орохгүй.",
        dep: ["ft1", "ft2", "rt2", "rt4", "rsus1", "rsus2", "fsus1", "fsus2"], tool: "Гидравлик өргөгч, тулгуур (стенд)" },
      { k: "deflate", op: true, crit: true, n: "Дугуйн даралтыг гаргах", nb: "Дугуйг азотоор хийлж, даралт тохируулах",
        info: "Дугуйг салгахын өмнө хавхлагын цөмийг авч даралтыг бүрэн гаргана — дэлбэрэх аюултай. Угсарсны дараа азотоор хийлж, хүйтэн үеийн даралтыг тохируулна.",
        dep: ["ft1", "ft2", "rt2", "rt4"], tool: { s: "Хавхлагын түлхүүр, манометр", b: "Азотын баллон, манометр, хамгаалах тор" }, fixN: "Даралт тохируулах",
        checks: [num("p", "Дугуйн хүйтэн даралт", "кПа", S.kpa, [S.kpa - 25, S.kpa + 25], [S.kpa - 200, S.kpa + 100], "Манометр", { on: "build", d: 0, repN: "Дугуйг шалгаж солих" })] },
      { k: "spress", op: true, crit: true, n: "Жолооны гидравлик даралтыг бууруулах", nb: "Жолооны системд даралт өгч, агаар гаргах",
        info: "Хөдөлгүүрийг зогсоож жолоог хоёр тийш эргүүлэн аккумуляторын даралтыг гаргана; манометр 0 болсны дараа л жолооны цилиндр, тягыг салгана — дугуй гэнэт эргэж болзошгүй.",
        dep: ["steer1", "steer2", "tierod"], tool: { s: "Манометр, даралт гаргах хавхлага", b: "Тос дүүргэх насос, манометр" } },
      ft(1, -1), ft(2, 1), rt(1, -1, false), rt(2, -1, true), rt(3, 1, false), rt(4, 1, true), fh(1, -1), fh(2, 1), fs(1, -1), fs(2, 1), rs(1, -1), rs(2, 1),
      { k: "raxle", u: ["raxle", "wm1", "wm2", "pl1", "pl2", "rbrk1", "rbrk2"], n: "Хойд гүүр (мотор-дугуйтай)", ru: "задний мост с мотор-колёсами", dep: ["pivot"], dir: [-2.6 * s, 0, 0],
        info: "Хоёр мотор-дугуй, планетар редуктор, тоормосыг агуулах хайрцаг хэлбэрийн гүүр: урдаа A-хүрээгээр бөмбөлөг тулгуурт, хойно түдгэлзүүр ба хөндлөн тягад бэхэлнэ.",
        tool: { s: "Гүүр зөөх тэрэг, кран", b: "Гүүр зөөх тэрэг, кран" }, checks: [ndt("crack", "A-хүрээ, гагнаасны ан цав (НК)", "Соронзон НК")] },
      { k: "pivot", crit: true, n: "A-хүрээний бөмбөлөг тулгуур", ru: "сферический шарнир A-рамы", dir: [0.6 * s, -0.5 * s, 0],
        info: "A-хүрээний урд үзүүрийг рамд холбох бөмбөлөг холхивч: гүүрийг дээш доош, хажуу тийш хэлбэлзэх боломж олгоно. Люфт ихсэхэд гүүр цохилно.",
        checks: [num("play", "Бөмбөлөг холхивчийн люфт", "мм", 0.3, [0, 0.8], [0, 1.6], "Индикатор", { d: 1, fixN: "Втулка солих" })] },
      { k: "panh", n: "Хөндлөн тяга (панар)", ru: "поперечная тяга (тяга Панара)", dep: ["raxle"], dir: [-1.2 * s, -0.3 * s, 0],
        info: "Гүүрийг рамтай хөндлөн чиглэлд холбож, хажуу тийш шилжихээс сэргийлнэ; хоёр үзүүрт резин втулка эсвэл бөмбөлөг холбоостой.",
        checks: [num("play", "Холбоосын люфт", "мм", 0.3, [0, 1.0], [0, 2.0], "Индикатор, хөшүүрэг", { d: 1, fixN: "Втулка солих" })] },
      sr(1, -1), sr(2, 1),
      { k: "tierod", crit: true, n: "Холбох тяга (жолоо)", ru: "рулевая тяга (поперечная)", dep: ["fsus1", "fsus2"], dir: [-0.9 * s, -0.25 * s, 0], tool: "Гар багаж, тохируулгын ханцуй",
        info: "Хоёр шпиндельний хойд хөшүүргийг холбож, урд дугуйнуудыг зэрэг эргүүлнэ. Угсарсны дараа дугуйн нийлэлтийг (toe-in) тохируулна.", fixN: "Нийлэлт тохируулах",
        checks: [num("toe", "Урд дугуйн нийлэлт", "мм", 3, [0, 6], [-10, 15], "Нийлэлтийн шугам", { on: "build", d: 0, min: -25, max: 30 })] },
    ];
  }
  function partsB() {
    const tbo = (i) => ({ k: "turbo" + i, cls: "turbo", n: "Турбокомпрессор", ru: "турбокомпрессор", dep: ["eng"], dir: [0, 1.7 * s, (i % 2 ? -1 : 1) * 0.6 * s], tool: "Гар багаж",
      info: "Яндангийн хийн энергиэр эргэх турбин ба компрессор: хөдөлгүүрт шахсан агаар өгч чадлыг нэмэгдүүлнэ. Роторын люфт, тосны гоожилтыг шалгана.", fit: "Тосны шугамыг холбохын өмнө турбог тосоор дүүргэнэ",
      checks: [num("play", "Роторын радиаль люфт", "мм", 0.35, [0, 0.6], null, "Индикатор", { d: 2, repN: "Турбо солих" })] });
    const af = (i, sd) => ({ k: "airf" + i, cls: "airf", n: `Агаар шүүгч (${side(sd)})`, ru: "воздушный фильтр", dir: [0.4 * s, 1.2 * s, sd * 0.9 * s],
      info: "Хоёр шатлалт хуурай шүүлтүүр (циклон урьдчилсан цэвэрлэгээтэй): уурхайн тоосноос хөдөлгүүрийг хамгаална. Эсэргүүцлийн заагчаар солих үеийг тогтооно.",
      checks: [num("dp", "Шүүлтүүрийн эсэргүүцэл", "кПа", 3, [0, 6.2], [0, 9], "Дифманометр", { d: 1, fixN: "Шүүлтүүр солих" })] });
    return [
      { k: "bframe", fixed: true, n: "Рам, тавцан (хөдөлгүүрийн хэсэг)", ru: "рама и платформа",
        info: "Хөдөлгүүрийн тулгуур, радиаторын хүрээ, тавцангийн дам нуруу бэхлэгдэх рамын урд хэсэг. Бусад угсралтыг угсарсан хэвээр үзүүлэв.",
        checks: [go("mount", "Тулгуурын суурь, боолтын ан цав", "Нүдэн үзлэг", { fix: true, fixN: "Боолт солих" }), go("run", "Хөдөлгүүрийг ажиллуулж шалгах (гоожилт, чичиргээ)", "Оношилгооны төхөөрөмж",
          { fix: true, on: "build", fixN: "Тохируулах" })] },
      { k: "lotob", op: true, crit: true, n: "Хөдөлгүүрийг унтрааж, LOTO түгжээ тавих", nb: "Түгжээг авч, хөдөлгүүрийг асааж шалгах",
        info: "Хөдөлгүүрийг унтрааж, гол таслуурыг таслан өөрийн цоож, шошгыг (LOTO) тавина; хөдөлгүүр хөрөхийг хүлээнэ. Угсарсны дараа цоожийг авч асааж шалгана.",
        dep: ["hood", "grille", "fline", "exh", "intake", "hosec", "fan"], tool: "LOTO цоож, шошго" },
      { k: "drainb", op: true, n: "Хөргөх шингэн, тосыг юүлэх", nb: "Хөргөх шингэн, тос дүүргэх", dep: ["rad", "hosec", "eng"],
        info: "Тавиур сав тавьж, хөргөх шингэн ба хөдөлгүүрийн тосыг юүлнэ; хаягдлыг тусад нь цуглуулна. Угсарсны дараа дүүргэж, хөлдөх цэгийг шалгана.",
        tool: { s: "Юүлэх тавиур сав", b: "Дүүргэх насос, рефрактометр" }, fixN: "Концентрат нэмэх",
        checks: [num("frz", "Хөргөх шингэний хөлдөх цэг", "°C", -42, [-50, -36], [-50, -20], "Рефрактометр", { on: "build", d: 0, min: -60, max: 0, repN: "Шингэн солих" })] },
      { k: "hood", n: "Хөдөлгүүрийн дээд люк (тавцангийн хавтан)", ru: "крышка моторного отсека", dep: TK, dir: [0, 1.6 * s, 0], tool: "Кран, гар багаж",
        info: "Тавцангийн хөдөлгүүр дээрх салдаг хавтан: турбо, хавхлагын таг, форсункад хүрэхэд авна. Битүүмжлэх резин нь тоос, бороо орохоос хамгаална.",
        checks: [go("seal", "Битүүмжлэх резин, түгжээ", "Нүдэн үзлэг", { fix: true, fixN: "Резин солих" })] },
      { k: "grille", n: "Радиаторын сараалж", ru: "решётка радиатора", dep: ["rad"], dir: [1.3 * s, 0, 0],
        info: "Радиаторыг чулуу, том хог хаягдлаас хамгаалах ган сараалж; агаарын урсгалыг хаахгүй, цэвэр байх ёстой." },
      { k: "rad", n: "Радиатор", ru: "радиатор системы охлаждения", dep: ["eng"], dir: [2.0 * s, 0.3 * s, 0], tool: "Кран, дүүжлүүр",
        info: "Хөдөлгүүрийн хөргөх шингэнийг агаараар хөргөх сүлжээ, дээд доод сав. Даралтын туршилтаар алдагдлыг, сүлжээний бөглөрлийг шалгана.",
        checks: [num("leak", "Даралтын туршилт: 10 минутын уналт", "кПа", 2, [0, 5], [0, 15], "Даралтын туршилтын насос", { d: 0, fixN: "Гагнаж засах", repN: "Радиатор солих" }),
          go("core", "Сүлжээний бөглөрөл, хавтасны гэмтэл", "Нүдэн үзлэг", { fix: true, fixN: "Угааж цэвэрлэх" })] },
      { k: "fan", n: "Хөргөлтийн сэнс, хүрээ", ru: "вентилятор системы охлаждения с диффузором", dep: ["rad", "eng"], dir: [1.1 * s, 1.3 * s, 0],
        info: "Гидромотороор эргэх том сэнс ба агаар чиглүүлэх хүрээ: радиатороор агаар татна. Далбааны ан цав, тэнцвэр алдагдвал чичиргээ үүснэ.",
        checks: [go("blade", "Далбааны ан цав, тэнцвэр", "Нүдэн үзлэг", { repN: "Сэнс солих" })] },
      { k: "hosec", n: "Хөргөлтийн хоолой", ru: "патрубки системы охлаждения", dep: ["rad", "eng"], dir: [0.8 * s, 1.0 * s, 0.6 * s],
        info: "Радиатор ба хөдөлгүүрийг холбох резин хоолой, хавчаар: халуун шингэнийг хөргөлтөд, хөрсөн шингэнийг насосонд дамжуулна.",
        checks: [go("hose", "Хоолойн хагарал, хавдалт, хавчаар", "Нүдэн үзлэг", { repN: "Хоолой солих" })] },
      { k: "eng", n: `Дизель хөдөлгүүр (${S.cyl} цилиндр, V)`, ru: "дизельный двигатель", dep: ["emount"], dir: [0, 0.3 * s, -6.4 * s],
        info: `Дөрвөн шатлалт, турбо цэнэглэлттэй V хэлбэрийн дизель (≈${S.P} кВт): зүтгэх генераторыг шууд эргүүлнэ. Компресс, тосны даралтаар элэгдлийг үнэлнэ.`,
        tool: { s: "Кран, хөдөлгүүр өргөх траверс", b: "Кран, траверс, тэнхлэгжүүлэх хэрэгсэл" }, fit: "Генератортой тэнхлэгжүүлж, тулгуурын боолтыг моментоор чангална",
        checks: [num("comp", "Компрессийн даралт (хамгийн бага цилиндр)", "МПа", 3.2, [2.8, 3.8], [2.4, 3.8], "Компрессометр", { d: 1, fixN: "Цилиндр-поршень засах", repN: "Хөдөлгүүр солих" }),
          num("oilp", "Тосны даралт (сул эргэлтэд)", "кПа", 260, [200, 420], [140, 420], "Манометр", { d: 0, fixN: "Тосны насос засах" })] },
      { k: "emount", n: "Хөдөлгүүрийн тулгуур дэр", ru: "опоры двигателя", dir: [0, 0, -2.8 * s],
        info: "Хөдөлгүүрийг рамд бэхлэх резин-металл дэр (4): чичиргээг сааруулна. Резин хагарах, суух үед хөдөлгүүр-генераторын тэнхлэг алдагдана.",
        checks: [num("sag", "Дэрийн суулт", "мм", 2, [0, 5], null, "Шугам", { d: 0, repN: "Дэр солих" })] },
      ...TK.map((k, i) => tbo(i + 1)), af(1, -1), af(2, 1),
      { k: "intake", n: "Сорох агаарын хоолой", ru: "впускной воздуховод", dep: ["airf1", "airf2", ...TK], dir: [0.6 * s, 1.9 * s, 0],
        info: "Агаар шүүгчээс турбо руу цэвэр агаар дамжуулах хоолой, резин холбогч, хавчаар. Бага зэрэг агаар алдахад тоос орж хөдөлгүүрийн элэгдлийг хурдасгана.",
        checks: [go("seal", "Холбогч, хавчаарын битүүмжлэл", "Утааны туршилт, нүдэн үзлэг", { fix: true, fixN: "Хавчаар чангалах" })] },
      { k: "exh", n: S.heat ? "Яндан (кузов халаах)" : "Яндан ба дуу намсгагч", ru: "система выпуска", dep: TK, dir: [0, 2.1 * s, 0.6 * s],
        info: S.heat ? "Турбогийн яндангийн хийг кузовын урд хананы оролт руу дамжуулна: хүйтэнд кузовыг халааж, хөрс наалдахаас сэргийлнэ."
          : "Турбогийн яндангийн хийг тавцан дээрх дуу намсгагч руу дамжуулна; дулаан тусгаарлагчтай. Ан цав, хий алдалтыг шалгана.",
        checks: [go("crack", "Ан цав, хий алдалт", "Нүдэн үзлэг", { fix: true, fixN: "Жийрэг солих" })] },
      { k: "fuelt", n: "Түлшний сав", ru: "топливный бак", dir: [0, 0, -3.0 * s],
        info: `Рамын зүүн талд суусан ≈${S.fuel} л-ийн сав: түвшний заагч, амьсгалуур, шавхах бөглөөтэй. Бэхэлгээ, гоожилт, ёроолын лагийг шалгана.`,
        checks: [go("leak", "Сав, бэхэлгээ, гоожилт", "Нүдэн үзлэг", { fix: true, fixN: "Бэхэлгээ засах" })] },
      { k: "fpump", n: "Түлшний насос, шүүлтүүр", ru: "топливный насос и фильтры", dep: ["eng"], dir: [0, 0.3 * s, -1.8 * s],
        info: "Түлшийг савнаас сорж, шүүлтүүрээр цэвэрлэн форсункад өндөр даралтаар өгнө. Шүүлтүүрийн даралтын уналтаар бөглөрлийг илрүүлнэ.",
        checks: [num("dp", "Шүүлтүүрийн даралтын уналт", "кПа", 20, [0, 50], [0, 90], "Манометр", { d: 0, fixN: "Шүүлтүүр солих" })] },
      { k: "fline", n: "Түлшний шугам", ru: "топливопроводы", dep: ["fuelt", "fpump"], dir: [0.3 * s, -0.4 * s, -1.4 * s],
        info: "Түлшний сав, насос, хөдөлгүүрийг холбох нийлүүлэх ба буцах шугам. Угсарсны дараа агаарыг гаргаж, гоожилтыг шалгана.",
        checks: [go("air", "Агаар гаргах, гоожилт", "Нүдэн үзлэг", { fix: true, on: "build", fixN: "Холболт чангалах" })] },
    ];
  }
  function partsC() {
    const grf = (i) => ({ k: "grf" + i, cls: "grf", n: "Резисторын хөргөх сэнс", ru: "вентилятор тормозных резисторов", dep: ["grid"], dir: [0, 2.9 * s, 0],
      info: "Цахилгаан моторт сэнс: цахилгаан тормозны үед халсан резисторын элементийг хүчээр хөргөнө. Эргэлт, холхивчийн чимээг шалгана.",
      checks: [go("run", "Эргэлт, холхивчийн чимээ", "Чагнуур, нүдэн үзлэг", { fix: true, fixN: "Холхивч солих" })] });
    const rd = (i, sd) => ({ k: "rd" + i, cls: "rd", u: sd < 0 ? ["rt1", "rt2"] : ["rt3", "rt4"], n: `Хойд хос дугуй (${side(sd)})`, ru: "сдвоенные задние колёса", dep: ["wm" + i],
      dir: [0, sd > 0 ? 0.4 * s : 0, sd * 4.2 * s], tool: wheelTool, fit: wheelFit,
      info: "Мотор-дугуйд хүрэхийн тулд хос дугуйг обод, тусгаарлах цагирагтай нь хамт тусгай бариулагчаар салгана. Гүүрийг өргөж, даралтыг гаргасны дараа л салгана." });
    const wm = (i, sd) => ({ k: "wm" + i, n: `Мотор-дугуй (${side(sd)})`, ru: "мотор-колесо (тяговый электродвигатель)", dir: [0, 0, sd * 2.8 * s],
      info: "Гүүрийн үзүүрт суусан хувьсах гүйдлийн асинхрон зүтгэх мотор: инвертерийн гүйдлээр дугуйг эргүүлж, тормозлох үед генератор болж ажиллана.",
      tool: { s: "Мотор-дугуй зөөх тэрэг, кран", b: "Мотор-дугуй зөөх тэрэг, кран" }, fit: "Фланцын боолтыг моментоор чангалж, редукторт тос дүүргэнэ",
      checks: [num("ins", "Ороомгийн тусгаарлагч (1 кВ)", "МОм", 400, [50, null], [10, null], "Мегаомметр", { d: 0, fixN: "Хатааж, лак түрхэх", repN: "Мотор солих" }),
        num("vib", "Холхивчийн чичиргээ", "мм/с", 2.5, [0, 4.5], [0, 7.1], "Чичиргээ хэмжигч", { d: 1, fixN: "Холхивч солих" })] });
    const pl = (i, sd) => ({ k: "pl" + i, of: "wm" + i, n: `Планетар редуктор (${side(sd)})`, ru: "планетарный редуктор мотор-колеса", dir: [0, 0, sd * 1.2 * s],
      info: "Моторын өндөр эргэлтийг бууруулж моментыг өсгөх хоёр шатлалт планетар араа; тосонд ажиллана. Тосон дахь металлын тоосонцроор элэгдлийг хянана.",
      checks: [num("fe", "Тосон дахь төмрийн агууламж", "ppm", 60, [0, 150], [0, 300], "Тосны шинжилгээ", { d: 0, fixN: "Тос солих, араа шалгах", repN: "Редуктор засварт" })] });
    const rb = (i, sd) => ({ k: "rbrk" + i, of: "wm" + i, crit: true, n: `Хойд тоормос (нойтон диск, ${side(sd)})`, ru: "задний многодисковый тормоз в масле", dir: [0, 0, -sd * 0.9 * s],
      info: "Тосонд ажиллах олон дисктэй үйлчилгээний ба зогсоолын тоормос: цахилгаан тормоз бага хурдад суларсны дараа машиныг бүрэн зогсооно.",
      checks: [num("wear", "Дискний багцын элэгдэл", "мм", 0.8, [0, 2.0], null, "Элэгдлийн хэмжигч", { d: 1, repN: "Дискний багц солих" })] });
    return [
      { k: "cframe", fixed: true, n: "Рам, тавцан (хөтлөгчийн хэсэг)", ru: "рама и платформа",
        info: "Генераторын тулгуур, шүүгээ, резисторын суурь бэхлэгдэх рам ба тавцан. Бусад угсралтыг угсарсан хэвээр үзүүлэв.",
        checks: [go("selft", "Хөтлөгчийн системийн өөрийгөө шалгах тест", "Оношилгооны төхөөрөмж", { fix: true, on: "build", fixN: "Алдааг засаж, дахин шалгах" })] },
      { k: "hvlock", op: true, crit: true, n: "Өндөр хүчдэлийг салгаж, цэнэггүй болгох", nb: "Газардуулгыг авч, өндөр хүчдэлийг сэргээх",
        info: "Хөдөлгүүрийг зогсоож, тусгаарлах таслуурыг таслан LOTO тавина. Тогтмол гүйдлийн шинийн конденсатор цэнэггүй болсныг хэмжээд газардуулах штанг холбоно.",
        dep: ["inv", "hvc1", "hvc2", "grid", ...GF, "blower", "wm1", "wm2"], tool: "Өндөр хүчдэлийн индикатор, газардуулах штанг, LOTO",
        checks: [go("dcv", "Тогтмол гүйдлийн шинийн хүчдэл ≤ 50 В", "Өндөр хүчдэлийн индикатор", { fix: true, fixN: "Цэнэггүй болтол хүлээж, дахин хэмжих", txt: ["≤ 50 В — аюулгүй", "> 50 В — цэнэгтэй"] })] },
      { k: "jackc", op: true, crit: true, n: "Хойд гүүрийг өргөж, тулгуур (стенд) тавих", nb: "Тулгуурыг авч, гүүрийг буулгах",
        info: "Хоосон машиныг тэгш, хатуу талбайд зогсоож, хойд гүүрийг өргөгчөөр өргөөд гүүрийн доор даацтай тулгуур тавина. Өргөсөн машины доор тулгуургүй орохгүй.",
        dep: ["rd1", "rd2"], tool: "Гидравлик өргөгч, тулгуур (стенд)" },
      { k: "deflc", op: true, crit: true, n: "Хойд дугуйн даралтыг гаргах", nb: "Дугуйг азотоор хийлж, даралт тохируулах",
        info: "Хос дугуйг салгахын өмнө дугуй бүрийн хавхлагын цөмийг авч даралтыг бүрэн гаргана — дэлбэрэх аюултай. Угсарсны дараа азотоор хийлж, даралтыг тохируулна.",
        dep: ["rd1", "rd2"], tool: { s: "Хавхлагын түлхүүр, манометр", b: "Азотын баллон, манометр, хамгаалах тор" }, fixN: "Даралт тохируулах",
        checks: [num("p", "Хойд дугуйн хүйтэн даралт", "кПа", S.kpa, [S.kpa - 25, S.kpa + 25], [S.kpa - 200, S.kpa + 100], "Манометр", { on: "build", d: 0, repN: "Дугуйг шалгаж солих" })] },
      { k: "alt", n: "Зүтгэх генератор (альтернатор)", ru: "тяговый генератор (альтернатор)", dir: [0, 0.2 * s, -5.6 * s],
        info: "Хөдөлгүүрийн маховикт шууд холбогдсон гурван фазын синхрон генератор: шулуутгагч, инвертерт цахилгаан өгнө. Тусгаарлагч, сойзны элэгдлийг хэмжинэ.",
        tool: { s: "Кран, траверс", b: "Кран, траверс, тэнхлэгжүүлэх хэрэгсэл" }, fit: "Хөдөлгүүртэй тэнхлэгжүүлж, фланцын боолтыг моментоор чангална",
        checks: [num("ins", "Статорын тусгаарлагч (2.5 кВ)", "МОм", 800, [100, null], [20, null], "Мегаомметр", { d: 0, fixN: "Хатааж цэвэрлэх", repN: "Ороомог засварт" }),
          num("brush", "Сойзны үлдэгдэл урт", "мм", 32, [18, 40], null, "Штангенциркуль", { d: 0, repN: "Сойз солих" })] },
      { k: "blower", n: "Хөтлөгчийн хөргөлтийн үлээгч", ru: "вентилятор охлаждения тягового привода", dep: ["alt"], dir: [-1.0 * s, 0, -3.4 * s],
        info: "Генераторын тэнхлэгт суусан үлээгч: генератор ба A-хүрээний сувгаар мотор-дугуйнд хөргөх агаар үлээнэ. Суваг цоорох нь мотор халахад хүргэнэ.",
        checks: [go("duct", "Далбаа, суваг, резин холбогч", "Нүдэн үзлэг", { fix: true, fixN: "Холбогч солих" })] },
      { k: "inv", crit: true, n: "Хувиргагчийн шүүгээ (шулуутгагч, IGBT инвертер)", ru: "шкаф управления (выпрямитель, инверторы IGBT)", dir: [0, 2.4 * s, 0], tool: "Кран, дүүжлүүр",
        info: "Генераторын хувьсах гүйдлийг шулуутгаж, IGBT инвертероор хувьсах давтамжтай гүйдэл болгон моторт өгнө; удирдлагын блок, конденсатор агуулна.",
        checks: [num("ins", "Шин — их биеийн тусгаарлагч", "МОм", 300, [50, null], [10, null], "Мегаомметр", { d: 0, fixN: "Цэвэрлэж хатаах" }),
          go("filt", "Агаарын шүүлтүүр, хөргөлтийн суваг", "Нүдэн үзлэг", { fix: true, fixN: "Цэвэрлэх" })] },
      { k: "grid", n: "Тормозны резисторын шүүгээ", ru: "блок тормозных резисторов", dir: [0, 2.0 * s, 0.6 * s],
        info: "Цахилгаан тормозны үед мотор-дугуйн үүсгэсэн энергийг дулаан болгон ялгаруулах резисторын элементүүд; сэнсээр хүчээр хөргөнө.",
        checks: [num("dr", "Элементийн эсэргүүцлийн зөрүү (нэрлэсэнтэй)", "%", 0, [-5, 5], null, "Микроомметр", { d: 1, min: -30, max: 30, repN: "Элемент солих" })] },
      ...GF.map((k, i) => grf(i + 1)),
      { k: "hvc1", n: "Өндөр хүчдэлийн кабель (генератор — шүүгээ)", ru: "силовой кабель генератор — шкаф", dep: ["alt", "inv"], dir: [-0.3 * s, 1.4 * s, -1.4 * s],
        info: "Генераторын гурван фазыг шүүгээнд дамжуулах зузаан тусгаарлагчтай кабель, холбогч. Дулааны ул мөр, тусгаарлагчийн гэмтлийг шалгана.",
        checks: [num("ins", "Кабелийн тусгаарлагч", "МОм", 1000, [200, null], [50, null], "Мегаомметр", { d: 0, fixN: "Холбогч цэвэрлэх", repN: "Кабель солих" })] },
      { k: "hvc2", n: "Өндөр хүчдэлийн кабель (шүүгээ — мотор-дугуй)", ru: "силовые кабели к мотор-колёсам", dep: ["inv", "wm1", "wm2"], dir: [-0.5 * s, 1.0 * s, -1.8 * s],
        info: "Инвертерээс мотор-дугуй хүртэл рамын дагуу, A-хүрээний дотуур явах кабелийн багц. Үрэлт, хавчаарын бэхэлгээг шалгана.",
        checks: [go("chafe", "Үрэлт, хавчаар, холбогчийн дулаан", "Нүдэн үзлэг, дулааны камер", { fix: true, fixN: "Хавчаар солих" })] },
      rd(1, -1), rd(2, 1), wm(1, -1), wm(2, 1), pl(1, -1), pl(2, 1), rb(1, -1), rb(2, 1),
    ];
  }
  function partsD() {
    const hz = (i, sd) => ({ k: "hoist" + i, cls: "hoist", crit: true, n: `Кузов өргөх цилиндр (${side(sd)})`, ru: "телескопический цилиндр подъёма кузова", dir: [0, 0.8 * s, sd * 2.6 * s],
      info: "Гурван шатлалт телескоп гидравлик цилиндр: кузовыг ≈45° хүртэл өргөнө. Штокны гадаргуу, битүүмжлэгчийн гоожилт, дотоод алдагдлыг шалгана.",
      tool: { s: "Кран, дүүжлүүр", b: "Кран, дүүжлүүр" }, fit: "Тэнхлэгийн цоожийг суулгаж, тослоно",
      checks: [go("rod", "Штокны гадаргуу, битүүмжлэгч", "Нүдэн үзлэг", { fix: true, fixN: "Битүүмжлэгч солих" }),
        num("drift", "Цилиндрийн суулт (10 мин, ачаатай)", "мм", 5, [0, 15], [0, 40], "Шугам, цаг", { d: 0, fixN: "Битүүмжлэгч солих", repN: "Цилиндр солих" })] });
    const bp = (i, sd) => ({ k: "bpin" + i, cls: "bpin", crit: true, n: `Кузовын нугасны тэнхлэг (${side(sd)})`, ru: "ось шарнира кузова", dep: ["body"], dir: [0, 0, sd * 1.4 * s],
      info: "Кузовыг рамын арын чихэнд нугасаар холбох тэнхлэг, втулка: кузов өргөхөд эргэлтийн тэнхлэг болно. Втулкийн завсар ихсэхэд кузов цохилно.",
      checks: [num("gap", "Тэнхлэг ба втулкийн завсар", "мм", 0.5, [0.2, 1.0], [0.2, 2.0], "Щуп, индикатор", { d: 1, fixN: "Втулка солих" })] });
    const rj = (i, sd) => ({ k: "rej" + i, cls: "rej", n: `Чулуу цохигч (${side(sd)})`, ru: "камнеотбойник", dep: ["body"], dir: [-0.4 * s, 0.6 * s, sd * 4.8 * s],
      info: "Кузовын доороос хос дугуйн завсар руу унжсан ган саваа: дугуйн завсарт хавчигдсан чулууг цохиж унагаана, дугуйг гэмтлээс хамгаална.",
      checks: [go("fix", "Саваа, бэхэлгээ", "Нүдэн үзлэг", { fix: true, fixN: "Бэхэлгээ засах" })] });
    return [
      { k: "dframe", fixed: true, n: "Рам (кузовын суурь)", ru: "рама",
        info: "Кузовын нугасны чих, өргөх цилиндрийн доод тулгуур, тулгуур дэвсгэрийн суурь бүхий рамын арын хэсэг. Бусад угсралтыг угсарсан хэвээр үзүүлэв.",
        checks: [ndt("lug", "Нугасны чихний ан цав (НК)", "Соронзон НК"), go("cycle", "Кузов өргөх, буулгах туршилт", "Нүдэн үзлэг, цаг", { fix: true, on: "build", fixN: "Хавхлага тохируулах" })] },
      { k: "hpress", op: true, crit: true, n: "Гидравлик даралтыг бууруулах", nb: "Системийг дүүргэж, агаар гаргах",
        info: "Кузовыг бүрэн буулгаж хөдөлгүүрийг зогсооно; жолоог хоёр тийш эргүүлж аккумуляторын даралтыг гаргаад манометр 0 болсныг шалгана.",
        dep: ["hhose", "hpipe", "hvalve", "accum", "hfilt", "hpump"], tool: { s: "Манометр, даралт гаргах хавхлага", b: "Тос дүүргэх насос" } },
      { k: "crane", op: true, n: "Кузовыг краноор дүүжлэх", nb: "Дүүжлүүрийг салгах", dep: ["body", "bpin1", "bpin2"], tool: "Кран, дөрвөн салаа дүүжлүүр",
        info: "Кузовын дөрвөн өргөх чихэнд дүүжлүүр холбож краноор барина. Өргөсөн кузовын доор зөвхөн аюулгүйн тулгуур, олс тавьсны дараа орно." },
      { k: "body", crit: true, n: "Кузов", ru: "кузов (платформа)", dep: ["hoist1", "hoist2", "bpad"], dir: [0, 3.6 * s, 0], slot: [G.xBc, 0, -(S.W + 1.5)],
        info: `Элэгдэлд тэсвэртэй ган хавтангаар гагнасан ≈${S.cap} м³ кузов: шал, хана, урд хана, бүхээгийн дээрх халхавч. Шалны зузаан, хөндлөвчийн ан цавыг шалгана.`,
        tool: { s: "Кран, дөрвөн салаа дүүжлүүр", b: "Кран, чиглүүлэх олс" }, fit: "Нугасны тэнхлэгийг тосолж, цоожийг суулгана",
        checks: [num("floor", "Шалны хавтангийн зузаан", "мм", r0(26 * s + 4), [r0(16 * s + 2), r0(32 * s + 4)], [r0(10 * s + 2), r0(32 * s + 4)], "Хэт авианы зузаан хэмжигч",
          { d: 0, fixN: "Элэгдлийн хавтан наах", repN: "Шал солих" }), ndt("crack", "Хөндлөвчийн гагнаасны ан цав (НК)", "Соронзон НК")] },
      hz(1, -1), hz(2, 1),
      { k: "hhose", n: "Өргөх цилиндрийн уян хоолой", ru: "рукава высокого давления", dep: ["hoist1", "hoist2", "hvalve"], dir: [0.3 * s, 0.9 * s, 0.8 * s],
        info: "Хавхлагаас өргөх цилиндр рүү өндөр даралтын тос дамжуулах арматуртай резин хоолой. Үрэлт, хавдалт, гоожилттой бол солино.",
        checks: [go("hose", "Үрэлт, хавдалт, гоожилт", "Нүдэн үзлэг", { repN: "Хоолой солих" })] },
      { k: "hvalve", n: "Өргөлтийн хуваарилагч хавхлага", ru: "гидрораспределитель подъёма", dir: [0.5 * s, 0, 1.8 * s],
        info: "Кузовыг өргөх, барих, буулгах, хөвүүлэх горимыг сонгох хавхлага; хамгаалах хавхлага нь системийн даралтыг хязгаарлана.",
        checks: [num("relief", "Хамгаалах хавхлагын тохируулга", "МПа", 17.2, [16.5, 18.0], [14.0, 20.0], "Манометр", { on: "build", d: 1, fixN: "Тохируулах" })] },
      { k: "hpump", n: "Гидравлик насос (тандем)", ru: "гидронасос (тандемный)", dir: [0, 1.2 * s, 0.9 * s],
        info: "Генераторын араас хөтлөгдөх насос: өргөлт, жолоо, тоормосны системд тос өгнө. Эзэлхүүний АҮК буурах нь дотоод элэгдлийг илтгэнэ.",
        checks: [num("eff", "Насосны эзэлхүүний АҮК", "%", 93, [85, 100], null, "Урсгал хэмжигч", { d: 0, max: 100, repN: "Насос солих" })] },
      { k: "htank", n: "Гидравлик сав", ru: "гидробак", dir: [0, 0, 2.8 * s],
        info: "Рамын баруун талд суусан тосны сав: түвшний шил, амьсгалуур, сорох шүүлтүүртэй. Тос хөөсрөх, усжих эсэхийг шалгана.",
        checks: [go("tank", "Сав, амьсгалуур, түвшний шил", "Нүдэн үзлэг", { fix: true, fixN: "Амьсгалуур солих" })] },
      { k: "hfilt", n: "Гидравлик шүүлтүүр", ru: "гидрофильтры", dep: ["htank"], dir: [0, 1.4 * s, 0.6 * s],
        info: "Буцах ба даралтын шугамын шүүлтүүр: тосыг цэвэр байлгаж, насос, хавхлагын элэгдлийг багасгана. Цэвэршилтийг тоосонцрын тооны кодоор үнэлнэ.",
        checks: [num("iso", "Тосны цэвэршилтийн код (≥4 мкм тоосонцор)", "код", 16, [14, 18], [14, 21], "Тоосонцор тоологч", { d: 0, min: 12, max: 24, fixN: "Шүүлтүүр солих, тос шүүх",
          repN: "Тос солих" })] },
      { k: "hpipe", n: "Даралтын ба буцах хоолой", ru: "напорные и сливные трубопроводы", dep: ["htank", "hpump", "hvalve"], dir: [0, 0.6 * s, 1.3 * s],
        info: "Сав — насос — хавхлага — сав хооронд тос дамжуулах ган хоолой, хавчаар. Гоожилт, хавчаар сулрахыг шалгана.",
        checks: [go("leak", "Гоожилт, хавчаар", "Нүдэн үзлэг", { fix: true, fixN: "Холболт чангалах" })] },
      { k: "accum", crit: true, n: "Жолоо, тоормосны аккумулятор", ru: "гидроаккумуляторы рулевого и тормозов", dir: [0, 0, -2.2 * s],
        info: "Азотын урьдчилсан даралттай сав: хөдөлгүүр зогссон үед ч жолоо, тоормосыг хэд хэдэн удаа ажиллуулах нөөц даралт хадгална.",
        checks: [num("n2", "Азотын урьдчилсан даралт", "МПа", 9.7, [9.2, 10.2], [6.0, 10.2], "Цэнэглэх хэрэгсэл, манометр", { d: 1, fixN: "Азот цэнэглэх" })] },
      { k: "bpad", n: "Кузовын тулгуур дэвсгэр", ru: "подушки опоры кузова", dir: [0, 0.7 * s, 0],
        info: "Рамын дээр суусан резин дэвсгэр: буусан кузовын жинг тэгш тарааж, цохилтыг шингээнэ. Хагарсан, нимгэрсэн дэвсгэр рамд ан цав үүсгэнэ.",
        checks: [num("th", "Дэвсгэрийн зузаан", "мм", 50, [40, 55], null, "Штангенциркуль", { d: 0, repN: "Дэвсгэр солих" })] },
      bp(1, -1), bp(2, 1), rj(1, -1), rj(2, 1),
      ...(S.heat ? [{ k: "bheat", n: "Кузов халаах хийн суваг", ru: "канал обогрева кузова выхлопными газами", dep: ["body"], dir: [0.8 * s, 0.8 * s, 0],
        info: "Яндангийн халуун хийг кузовын шал, хажуугийн хөндий сувгаар дамжуулж хүйтэнд хөрс наалдах, хөлдөхөөс сэргийлнэ; уян холбогчтой." }] : []),
    ];
  }
  function partsE() {
    const bat = (i) => ({ k: "bat" + i, cls: "bat", n: "Аккумулятор 12 В", ru: "аккумуляторная батарея 12 В", dep: ["batbox"], dir: [0, 1.0 * s, -1.4 * s], tool: "Батарей өргөх бариул",
      info: "Хар тугалган хүчлийн 12 В батарей: цуваа-зэрэгцээ холбож 24 В систем болгоно. Задгай хүчдэлээр цэнэглэлтийг үнэлнэ; электролит идэмхий.",
      checks: [num("ocv", "Задгай хүчдэл", "В", 12.65, [12.4, 12.9], [11.8, 12.9], "Мультиметр", { d: 2, min: 0, max: 14, fixN: "Цэнэглэх", repN: "Батарей солих" })] });
    const st = (i, sd) => ({ k: "start" + i, cls: "start", n: "Асаагуур (24 В)", ru: "стартер 24 В", dir: [0, -0.2 * s, sd * 1.6 * s],
      info: "Маховикийн шүдэт титмийг эргүүлж хөдөлгүүрийг асаах цахилгаан мотор ба соленоид; том хөдөлгүүрт хоёр асаагуур зэрэг ажиллана.",
      checks: [num("brush", "Сойзны урт", "мм", 16, [10, 22], null, "Штангенциркуль", { d: 0, repN: "Сойз солих" })] });
    return [
      { k: "eframe", fixed: true, n: "Рам, тавцан (цахилгааны хэсэг)", ru: "рама и платформа", info: "Цахилгааны тоноглол бэхлэгдэх рам, тавцан, бүхээгийн хэсэг. Бусад угсралтыг угсарсан хэвээр үзүүлэв.",
        checks: [go("lamps", "Бүх гэрэл, дохиоллыг асааж шалгах", "Нүдэн үзлэг", { fix: true, on: "build", fixN: "Гэмтэлтэйг засах" })] },
      { k: "lotoe", op: true, crit: true, n: "Гол таслуурыг таслах, LOTO", nb: "Гол таслуурыг залгаж шалгах", tool: "LOTO цоож, шошго, мультиметр",
        info: "Хөдөлгүүрийг унтрааж, гол таслуурыг таслан өөрийн цоож, шошгыг тавина. Хэлхээнд хүчдэлгүйг мультиметрээр шалгаад ажлыг эхэлнэ.",
        dep: ["batcab", "harn", "ecu", "altl", "start1", "start2", "lights", "rlights", "cam", "sens", "horn", "payld", "gnd", "mainsw"] },
      { k: "batbox", n: "Аккумуляторын хайрцаг", ru: "аккумуляторный ящик", dir: [0, 0, -2.4 * s],
        info: "Тавцангийн доор, урд зүүн буланд суусан агааржуулгатай хайрцаг: батарейг чичиргээ, шороо, цохилтоос хамгаална.",
        checks: [go("box", "Хайрцаг, бэхэлгээ, агааржуулалт", "Нүдэн үзлэг", { fix: true, fixN: "Бэхэлгээ засах" })] },
      bat(1), bat(2), bat(3), bat(4),
      { k: "batcab", n: "Аккумуляторын кабель", ru: "аккумуляторные кабели", dep: ["bat1", "bat2", "bat3", "bat4", "mainsw"], dir: [0.6 * s, 0.7 * s, -0.6 * s],
        info: "Батарейнуудыг цуваа холбох ба гол таслуур, асаагуур руу явах зузаан кабель, клемм. Исэлдсэн клемм асаалтыг хүндрүүлнэ.",
        checks: [go("clamp", "Клемм, исэлдэлт, тусгаарлагч", "Нүдэн үзлэг", { fix: true, fixN: "Цэвэрлэж тослох" })] },
      { k: "mainsw", n: "Гол таслуур", ru: "выключатель массы (главный)", dir: [1.0 * s, 0, -0.4 * s],
        info: "Бамперын зүүн талд, газраас хүрэх өндөрт суусан эргэдэг таслуур: бүх 24 В хэлхээг тасална; LOTO цоож зүүх нүхтэй.",
        checks: [num("vd", "Контактын хүчдэлийн уналт (100 А)", "мВ", 20, [0, 50], [0, 120], "Мультиметр", { d: 0, fixN: "Контакт цэвэрлэх", repN: "Таслуур солих" })] },
      { k: "harn", n: "Утасны үндсэн багц", ru: "основной жгут проводов", dep: ["mainsw"], dir: [0, -0.3 * s, -1.6 * s],
        info: "Рамын дагуу, тавцан, бүхээг хүртэл явах утасны багц, холбогч: гэрэл, мэдрэгч, хянах блокийг холбоно. Үрэлт, исэлдсэн холбогчийг шалгана.",
        checks: [num("ins", "24 В хэлхээний тусгаарлагч", "МОм", 20, [1, null], [0.5, null], "Мегаомметр (500 В)", { d: 1, fixN: "Гэмтэлтэй хэсгийг засах", repN: "Багц солих" })] },
      { k: "ecu", n: "Хянах блок (ECU) ба дэлгэц", ru: "блок управления и дисплей", dep: ["harn"], dir: [-0.8 * s, 1.2 * s, 0],
        info: "Хөдөлгүүр, хөтлөгч, ачааны жинг хянах блок ба бүхээгийн дэлгэц: мэдрэгчийн дохиог боловсруулж, алдааны кодыг хадгална.",
        checks: [go("dtc", "Алдааны кодын санах ой", "Оношилгооны төхөөрөмж", { fix: true, fixN: "Алдааг засаж, код арилгах" })] },
      { k: "altl", n: "Цэнэглэх генератор (24 В)", ru: "генератор 24 В", dir: [1.0 * s, 0.7 * s, 0.6 * s],
        info: "Хөдөлгүүрийн урд талд оосроор эргэх генератор: батарейг цэнэглэж, 24 В хэрэглэгчдийг тэжээнэ. Угсарсны дараа цэнэглэх хүчдэлийг хэмжинэ.",
        checks: [num("vch", "Цэнэглэх хүчдэл", "В", 28.0, [27.5, 28.8], [26.0, 30.0], "Мультиметр", { on: "build", d: 1, fixN: "Хүчдэл тохируулагч солих" })] },
      st(1, -1), st(2, 1),
      { k: "lights", n: "Урд гэрэл (LED)", ru: "фары (светодиодные)", dep: ["harn"], dir: [1.4 * s, 0, 0],
        info: "Тавцангийн урд ирмэгт суусан LED гэрэл: шөнийн ажилд замыг гэрэлтүүлнэ. Шил, тусгалын чиглэлийг шалгана.",
        checks: [go("aim", "Шил, тусгалын чиглэл", "Гэрлийн самбар", { fix: true, fixN: "Тохируулах" })] },
      { k: "rlights", n: "Хойд гэрэл, тоормосны дохио", ru: "задние фонари", dep: ["harn"], dir: [-1.2 * s, 0, 0], info: "Рамын арын хөндлөвчид суусан гэрэл: тоормос, ухрах, габарит дохио өгнө.",
        checks: [go("lamp", "Гэрэл, шил", "Нүдэн үзлэг", { fix: true, fixN: "Гэрэл солих" })] },
      { k: "cam", n: "Камер, ойртолтын радар", ru: "камеры и радар обнаружения", dep: ["harn"], dir: [0.5 * s, 1.0 * s, 0],
        info: "Урд, баруун, хойд талын камер ба урд радар: том машины харагдахгүй бүсийг жолоочид дэлгэцээр харуулна.",
        checks: [go("view", "Дүрс, линзний цэвэр", "Дэлгэц", { fix: true, fixN: "Цэвэрлэх" })] },
      { k: "sens", n: "Мэдрэгчүүд (даралт, температур)", ru: "датчики давления и температуры", dep: ["harn"], dir: [0, 0.8 * s, -0.8 * s],
        info: "Түдгэлзүүрийн цилиндрийн даралт, хөдөлгүүрийн тос, хөргөх шингэний температурын мэдрэгч: ECU-д 4–20 мА дохио өгнө.",
        checks: [num("ma", "Даралтын мэдрэгчийн дохио (0 даралтад)", "мА", 4.0, [3.8, 4.2], null, "Мультиметр", { d: 2, min: 0, max: 24, repN: "Мэдрэгч солих" })] },
      { k: "horn", n: "Дуут дохио, ухрах дохио", ru: "звуковой сигнал и сигнал заднего хода", dep: ["harn"], dir: [1.0 * s, 0.4 * s, 0.5 * s],
        info: "Урд дуут дохио ба ухрах үеийн автомат дохио: машин хөдлөхийн өмнө ойр байгаа хүмүүст анхааруулна.",
        checks: [num("db", "Дууны түвшин (7 м)", "дБ", 112, [105, 120], null, "Дуу хэмжигч", { d: 0, repN: "Дохио солих" })] },
      { k: "payld", n: "Ачааны жин хэмжих систем", ru: "система взвешивания груза", dep: ["harn"], dir: [0, 0.9 * s, 0],
        info: "Түдгэлзүүрийн даралтаар ачааны жинг тооцоолж, тавцангийн гэрлээр ачигч операторт дүүргэлтийг харуулна. Хоосон үед тэгийг тохируулна.",
        checks: [num("zero", "Хоосон үеийн заалт", "т", 0, [-2, 2], [-10, 10], "Дэлгэц", { on: "build", d: 1, min: -30, max: 30, fixN: "Тэг тохируулах" })] },
      { k: "gnd", crit: true, n: "Газардуулгын шин, кабель", ru: "шина заземления", dir: [0, -0.4 * s, -1.2 * s],
        info: "Рам, хөдөлгүүр, генераторыг нэг цэгт холбох зэс шин ба уян холбоос: хүчдэлийн зөрүү, хуурамч дохио, холхивчийн гүйдлээс сэргийлнэ.",
        checks: [num("r", "Газардуулгын эсэргүүцэл (их бие — шин)", "мОм", 2, [0, 5], [0, 20], "Микроомметр", { d: 1, fixN: "Холболт цэвэрлэж чангалах" })] },
    ];
  }
  function partsF() {
    return [
      { k: "fframe", fixed: true, n: "Рам, тавцан (бүхээгийн хэсэг)", ru: "рама и платформа", info: "Бүхээг, шат, хашлага бэхлэгдэх тавцан ба рам. Бусад угсралтыг угсарсан хэвээр үзүүлэв.",
        checks: [go("deck", "Тавцангийн хавтан, гулсалтын эсрэг гадаргуу", "Нүдэн үзлэг", { fix: true, fixN: "Засах" }), go("walk", "Шат, хашлага, яаралтай гарцын шалгалт", "Нүдэн үзлэг",
          { fix: true, on: "build", fixN: "Засах" })] },
      { k: "chock", op: true, crit: true, n: "Дугуйн доор шаантаг тавих, зогсоолын тоормос", nb: "Шаантгийг авах", tool: "Дугуйн шаантаг",
        info: "Машиныг тэгш талбайд зогсоож зогсоолын тоормос тавина; хойд дугуйн урд, ард шаантаг тавьж хөдөлгүүрийг унтраана. Тавцан дээр хамгаалах бүс зүүнэ.",
        dep: ["door", "wiper", "hvac", "seat", "seat2", "stair", "ladder2", "rail1", "rail2", "fire", "mirl", "mirr"] },
      { k: "cabmt", n: "Бүхээгийн тулгуур дэр", ru: "виброизолирующие опоры кабины", dir: [0, 0.4 * s, -1.8 * s],
        info: "Бүхээгийг тавцанд бэхлэх резин-шингэн дэр (4): чичиргээ, дуу чимээг бууруулна. Суулт, хагарлыг шалгана.",
        checks: [num("sag", "Дэрийн суулт", "мм", 3, [0, 6], null, "Шугам", { d: 0, repN: "Дэр солих" })] },
      { k: "cab", crit: true, n: "ROPS/FOPS бүхээг", ru: "кабина ROPS/FOPS", dep: ["cabmt"], dir: [0, 2.6 * s, -1.0 * s], tool: { s: "Кран, дүүжлүүр", b: "Кран, дүүжлүүр" },
        info: "Онхолдох ба унах эдээс хамгаалах бүтэцтэй бүхээг: багана, дээвэр гэрчилгээжсэн. Ан цав, хэв гажилттай ROPS-ыг гагнаж засахыг хориглоно.", fit: "Тулгуурын боолтыг моментоор чангална",
        checks: [ndt("rops", "ROPS баганын ан цав, хэв гажилт", "Нүдэн үзлэг, НК"), num("noise", "Бүхээгийн доторх дуу чимээ", "дБ(А)", 72, [0, 78], [0, 85], "Дуу хэмжигч", { on: "build", d: 0,
          fixN: "Битүүмжлэл засах" })] },
      { k: "door", n: "Бүхээгийн хаалга", ru: "дверь кабины", dep: ["cab"], dir: [0, 0.2 * s, -1.8 * s],
        info: "Зүүн талын хаалга: түгжээ, битүүмжлэх резин, бариултай. Битүүмжлэл алдагдвал тоос, дуу чимээ орно.",
        checks: [go("seal", "Түгжээ, битүүмжлэх резин", "Нүдэн үзлэг", { fix: true, fixN: "Резин солих" })] },
      { k: "glass", n: "Салхины шил", ru: "лобовое стекло", dep: ["cab"], dir: [1.2 * s, 0.5 * s, 0],
        info: "Давхар хамгаалалттай салхины шил: ан цав нь харагдах байдлыг муутгаж, чулуу цохиход хагарах эрсдэлтэй.", checks: [go("crack", "Ан цав, харагдах байдал", "Нүдэн үзлэг", { repN: "Шил солих" })] },
      { k: "seat", crit: true, n: "Жолоочийн суудал (агаарын түдгэлзүүртэй)", ru: "сиденье оператора с пневмоподвеской", dep: ["cab"], dir: [0.2 * s, 0.6 * s, -2.6 * s],
        info: "Агаарын түдгэлзүүртэй, тохируулгатай суудал ба хамгаалах бүс: онхолдох үед жолоочийг ROPS дотор барина.", checks: [go("belt", "Хамгаалах бүс, түгжээ", "Нүдэн үзлэг, татах туршилт",
          { repN: "Бүс солих" })] },
      { k: "seat2", n: "Сургагчийн суудал", ru: "сиденье инструктора", dep: ["cab"], dir: [0.6 * s, 1.4 * s, 0], info: "Сургалт, хяналтын үед хоёр дахь хүн суух эвхэгддэг суудал, хамгаалах бүстэй." },
      { k: "hvac", n: "Агааржуулагч (кондиционер)", ru: "кондиционер кабины", dep: ["cab"], dir: [0, 1.6 * s, 0],
        info: "Бүхээгийн дээвэр дээрх хөргөх, халаах, шүүх төхөөрөмж: бүхээгт цэвэр агаар өгч даралт үүсгэн тоос орохоос сэргийлнэ.",
        checks: [num("tout", "Гаргах агаарын температур", "°C", 6, [3, 10], [3, 20], "Термометр", { d: 0, min: -5, max: 40, fixN: "Хөргөгч бодис нэмэх" })] },
      { k: "wiper", n: "Шил арчигч", ru: "стеклоочиститель", dep: ["glass"], dir: [1.2 * s, 0.8 * s, 0], info: "Салхины шилний арчигч, шил угаагч: тоос, шавар, бороонд харагдах байдлыг хангана.",
        checks: [go("blade", "Арчигчийн резин", "Нүдэн үзлэг", { fix: true, fixN: "Резин солих" })] },
      { k: "mirl", n: "Толь (зүүн)", ru: "зеркало заднего вида", dir: [0.8 * s, 0.4 * s, -0.8 * s], info: "Тавцангийн урд буланд урт хөшүүрэгт суусан том толь: хажуу, ард харагдахгүй бүсийг багасгана.",
        checks: [go("adj", "Бэхэлгээ, тохируулга", "Нүдэн үзлэг", { fix: true, fixN: "Тохируулах" })] },
      { k: "mirr", n: "Толь (баруун)", ru: "зеркало заднего вида", dir: [0.8 * s, 0.4 * s, 0.8 * s], info: "Баруун урд буланд суусан толь: баруун хажуугийн харагдахгүй бүсийг жолоочид харуулна.",
        checks: [go("adj", "Бэхэлгээ, тохируулга", "Нүдэн үзлэг", { fix: true, fixN: "Тохируулах" })] },
      { k: "stair", crit: true, n: ST.t === "ladderL" ? "Урд налуу шат" : "Диагональ шат (урд)", ru: "лестница доступа", dir: [1.8 * s, 0, 0],
        info: "Газраас тавцан хүртэл гарах үндсэн шат: гулсалтын эсрэг гишгүүр, хоёр талын бариул. Гурван цэгийн барилтаар өгсөж уруудна.",
        checks: [go("step", "Гишгүүр, бариул, бэхэлгээ", "Нүдэн үзлэг", { fix: true, fixN: "Засах" })] },
      { k: "rail1", n: "Урд хашлага", ru: "передние поручни", dir: [1.0 * s, 0.6 * s, 0], info: "Тавцангийн урд ирмэгийн хамгаалах хашлага (≈1.05 м): тавцангаас унахаас хамгаална." },
      { k: "rail2", n: "Зүүн талын хашлага", ru: "боковые поручни", dir: [0, 0.5 * s, -1.2 * s], info: "Бүхээгийн хажуугийн явган замын хашлага: хаалга руу аюулгүй хүрэх зам." },
      { k: "ladder2", crit: true, n: "Яаралтай буух шат", ru: "аварийная лестница", dir: [0, 0, E2.side * 1.4 * s],
        info: "Үндсэн шатнаас эсрэг талд суусан нөөц шат: гал, утаа зэрэг яаралтай үед тавцангаас буух зам.", checks: [go("step", "Гишгүүр, бэхэлгээ", "Нүдэн үзлэг", { fix: true, fixN: "Засах" })] },
      { k: "fire", crit: true, n: "Гал унтраах систем", ru: "система пожаротушения", dir: [-0.5 * s, 1.0 * s, -0.7 * s],
        info: "Хөдөлгүүрийн тасалгаа руу унтраах бодис цацах баллон, хоолой, хошуу, гар ба автомат идэвхжүүлэгч. Баллоны даралтыг шалгана.",
        checks: [num("p", "Баллоны даралт", "бар", 17, [15, 19], [10, 19], "Манометр", { d: 0, fixN: "Цэнэглэх" })] },
    ];
  }

  /* ======================= ажилбарын дүрслэл (run(t): 0 — угсарсан, 1 — хийгдсэн) ======================= */
  const OV = {}, TL = {}, zLr = -(G.fz - G.fw / 2 - 0.12 * s), VD = Math.min(S.vmax, 40);
  let hookT = 0, dimG = null;
  const vis0 = (name, fill, g) => { const b = new K.Bag(); fill(b); const o = new T.Group(); o.name = name; b.bake(o); o.visible = false; g.add(pick0(o)); return o; };
  const dial = (b, x, y, z, sd) => { cZ(b, MT.steel, 0.1 * s, z - sd * 0.02 * s, z + sd * 0.03 * s, x, y, 20); cZ(b, MT.white, 0.085 * s, z + sd * 0.03 * s, z + sd * 0.036 * s, x, y, 20); };
  const needle = (o, x, y, z) => {
    const b = new K.Bag(); b.add(MT.redL, K.box(0.012 * s, 0.075 * s, 0.006 * s).translate(0, 0.032 * s, 0)); b.add(MT.black, K.cylZ(0.012 * s, 0.01 * s, 8));
    const n = new T.Group(); b.bake(n); n.position.set(x, y, z); o.add(pick0(n)); return n;
  };
  const standInto = (b, x, z, yt) => {
    bx(b, MT.stand, x - 0.32 * s, x + 0.32 * s, 0, 0.05 * s, z - 0.32 * s, z + 0.32 * s, 0.01 * s); cY(b, MT.stand, 0.13 * s, 0.05 * s, yt - 0.14 * s, x, z, 16);
    cY(b, MT.steel, 0.09 * s, yt - 0.3 * s, yt - 0.1 * s, x, z, 14); bx(b, MT.stand, x - 0.2 * s, x + 0.2 * s, yt - 0.1 * s, yt, z - 0.16 * s, z + 0.16 * s, 0.01 * s);
  };
  // дугуйн хавхлагад (vx, R, vz) залгасан манометр — даралт гаргах ажилбар
  const gaugeVis = (O, g, vx, vz) => {
    const gx = vx + 0.35 * s, gy = R - 0.55 * s, gz = vz - 0.56 * w;
    O.gauge = vis0("op-gauge", (b) => { tb(b, MT.rubber, [[vx, R, vz], [vx + 0.12 * s, R - 0.2 * s, (vz + gz) / 2], [gx, gy + 0.12 * s, gz]], 0.014 * s, 14, 6); dial(b, gx, gy, gz, -1); }, g);
    O.needle = needle(O.gauge, gx, gy, gz - 0.04 * s);
  };
  function opVis(k, g, P) {
    const O = (OV[k] = {});
    if (k === "A") {
      const xs = G.xf + 0.3 * s, zr = G.zHe - 0.45 * s;
      O.jack = vis0("op-jack", (b) => { for (const sd of [-1, 1]) { standInto(b, xs, sd * G.fz, G.yF0); standInto(b, G.xr, sd * zr, R - 0.55 * s); } }, g);
      gaugeVis(O, g, G.xf + 0.8 * rr, -S.ftz - 0.24 * w);
      // жолооны шугамын манометр: зүүн жолооны цилиндрийн рамын үзүүрээс урд дугуйн өмнө
      const cz = -(G.fz + G.fw / 2 + 0.1 * s), sx = G.xf + R + 0.3 * s, sy = R + 0.3 * s, sz = cz - 0.15 * s;
      O.smano = vis0("op-smano", (b) => { tb(b, MT.rubber, [[G.xf + 1.25 * s, R + 0.25 * s, cz], [G.xf + R, R + 0.05 * s, cz - 0.08 * s], [sx, sy - 0.12 * s, sz]], 0.014 * s, 14, 6);
        dial(b, sx, sy, sz, -1); }, g);
      O.sneedle = needle(O.smano, sx, sy, sz - 0.04 * s);
    }
    if (k === "B" || k === "E") {
      const [x, y, z] = MS, X0 = x + 0.22 * s;
      O.lock = vis0("op-lock", (b) => {
        b.add(MT.steel, K.torus(0.04 * s, 0.01 * s, 6, 16, Math.PI).translate(X0, y - 0.02 * s, z));
        bx(b, MT.red, X0 - 0.055 * s, X0 + 0.055 * s, y - 0.17 * s, y - 0.02 * s, z - 0.035 * s, z + 0.035 * s, 0.012 * s);
        rod(b, MT.black, [X0, y - 0.17 * s, z], [X0 + 0.02 * s, y - 0.26 * s, z], 0.004 * s, 4);
        bx(b, MT.red, X0 + 0.01 * s, X0 + 0.02 * s, y - 0.52 * s, y - 0.26 * s, z - 0.08 * s, z + 0.08 * s);
        bx(b, MT.white, X0 + 0.02 * s, X0 + 0.023 * s, y - 0.45 * s, y - 0.33 * s, z - 0.06 * s, z + 0.06 * s);
      }, g);
    }
    if (k === "B") {
      const x0 = G.xE0 + 0.2 * s, x1 = G.xE1 - 0.2 * s, xc = (x0 + x1) / 2, h = 0.22 * s, d = 0.75 * s, t = 0.03 * s;
      O.tray = vis0("op-tray", (b) => {
        bx(b, MT.dkgrey, x0, x1, 0, t, -d, d); bz(b, MT.dkgrey, x0, x1, 0, h, d - t, d); bx(b, MT.dkgrey, x0, x0 + t, 0, h, -d, d); bx(b, MT.dkgrey, x1 - t, x1, 0, h, -d, d);
        bx(b, MT.black, x0 + t, x1 - t, t, 0.12 * s, -d + t, d - t);
        tb(b, MT.rubber, [[xc, G.yK - 0.62 * s, 0.1 * s], [xc + 0.1 * s, G.yK - 1.2 * s, 0.3 * s], [xc + 0.2 * s, 0.3 * s, 0.4 * s]], 0.03 * s, 14, 6);
      }, g);
    }
    if (k === "C") {
      const z = G.zI0 + 0.45 * s, p0 = [G.xI1 + 0.95 * s, G.yD + 0.02, z], p1 = [G.xI1 + 0.06 * s, G.yD + 1.45 * s, z], pa = lerp3(p0, p1, 0.35), pb = lerp3(p0, p1, 0.55);
      O.stick = vis0("op-stick", (b) => {
        rod(b, MT.yellow, p0, pa, 0.022 * s, 10); rod(b, MT.black, pa, pb, 0.022 * s, 10); rod(b, MT.yellow, pb, p1, 0.018 * s, 10);
        b.add(MT.copper, K.torus(0.05 * s, 0.012 * s, 6, 14, Math.PI * 1.4).rotateY(Math.PI / 2).translate(p1[0], p1[1] + 0.04 * s, z));
        tb(b, MT.greenL, [[p1[0] + 0.05 * s, p1[1] - 0.05 * s, z], [p1[0] + 0.45 * s, G.yD + 0.5 * s, z - 0.2 * s], [p0[0] + 0.2 * s, G.yD + 0.05, z - 0.5 * s]], 0.012 * s, 18, 5);
        bx(b, MT.copper, p0[0] + 0.1 * s, p0[0] + 0.3 * s, G.yD, G.yD + 0.04 * s, z - 0.58 * s, z - 0.42 * s);
      }, g);
      O.jack = vis0("op-jackc", (b) => { for (const sd of [-1, 1]) standInto(b, G.xr, sd * (G.zHe - 0.45 * s), R - 0.55 * s); }, g);
      gaugeVis(O, g, G.xr + 0.8 * rr, -G.rzo - 0.24 * w);
    }
    if (k === "D") {
      const gx = vX1 + 0.2 * s, gy = vY1 + 0.35 * s, gz = vZ1 + 0.12 * s;
      O.mano = vis0("op-mano", (b) => { tb(b, MT.rubber, [[vX0 + 0.12 * s, vY1 - 0.12 * s, vZ1 + 0.06 * s], [vX0 + 0.3 * s, vY1 + 0.1 * s, vZ1 + 0.15 * s], [gx, gy - 0.12 * s, gz]], 0.012 * s, 14, 6);
        dial(b, gx, gy, gz, 1); }, g);
      O.mneedle = needle(O.mano, gx, gy, gz + 0.04 * s);
      const H0 = [G.xBc, S.H + 2.4 * s, 0], LP = [[G.xW1 - 0.25 * s, G.yTF + 0.12 * s], [G.xB + 0.45 * s, G.yTR + 0.12 * s]];
      O.hook = vis0("op-hook", (b) => {
        b.add(MT.yellow, K.rbox(0.45 * s, 0.5 * s, 0.3 * s, 0.05 * s).translate(0, 0.55 * s, 0)); cY(b, MT.steel, 0.025 * s, 0.8 * s, 9 * s, 0, 0, 8);
        b.add(MT.yellow, K.torus(0.14 * s, 0.04 * s, 8, 18, Math.PI * 1.5).rotateZ(Math.PI * 0.75).translate(0, 0.18 * s, 0));
        for (const [x, y] of LP) for (const sd of [-1, 1]) b.add(MT.steel, K.rodG([0, 0.05 * s, 0], [x - H0[0], y - H0[1], sd * (G.zSd - 0.05 * s)], 0.018 * s, 0.018 * s, 6));
      }, g);
      O.h0 = H0; O.body = P.body || null; O.bh = P.body ? P.body.position.clone() : null;
    }
    if (k === "F") {
      O.chock = vis0("op-chock", (b) => { for (const sd of [-1, 1]) for (const d of [-1, 1]) {
        const x = G.xr, Q = [[x + d * 0.45 * R, 0], [x + d * 1.15 * R, 0], [x + d * 0.86 * R, 0.33 * R], [x + d * 0.78 * R, 0.33 * R]];
        b.add(MT.yellow, K.prismZ(Q, sd * G.rzo - 0.3 * w, sd * G.rzo + 0.3 * w)); } }, g);
    }
  }
  const lockRun = (O, t) => { if (!O || !O.lock) return; O.lock.visible = t > 0.01; O.lock.position.y = (1 - t) * 0.6; };
  const standRun = (O, t) => { const o = O && O.jack; if (!o) return; o.visible = t > 0.01; o.scale.y = Math.max(0.05, t); };
  const gaugeRun = (O, t) => { if (!O || !O.gauge) return; O.gauge.visible = t > 0.01; O.needle.rotation.z = -1.2 + 2.6 * t; };
  const opRun = {
    jack: (t) => standRun(OV.A, t), jackc: (t) => standRun(OV.C, t), deflate: (t) => gaugeRun(OV.A, t), deflc: (t) => gaugeRun(OV.C, t),
    spress: (t) => { const O = OV.A; if (!O || !O.smano) return; O.smano.visible = t > 0.01; O.sneedle.rotation.z = -1.2 + 2.6 * t; },
    lotob: (t) => lockRun(OV.B, t), lotoe: (t) => lockRun(OV.E, t),
    drainb: (t) => { const o = OV.B && OV.B.tray; if (!o) return; o.visible = t > 0.01; o.position.z = -(1 - t) * 4 * s; },
    hvlock: (t) => { const o = OV.C && OV.C.stick; if (!o) return; o.visible = t > 0.01; o.position.x = (1 - t) * 1.2 * s; },
    hpress: (t) => { const O = OV.D; if (!O || !O.mano) return; O.mano.visible = t > 0.01; O.mneedle.rotation.z = 1.2 - 2.6 * t; },
    crane: (t) => { hookT = t; },
    chock: (t) => { const o = OV.F && OV.F.chock; if (!o) return; o.visible = t > 0.01; o.position.y = (1 - t) * 0.8; },
  };
  const DEFS = { A: partsA(), B: partsB(), C: partsC(), D: partsD(), E: partsE(), F: partsF() };
  for (const k of Object.keys(DEFS)) for (const p of DEFS[k]) if (p.op && opRun[p.k]) p.run = opRun[p.k];

  /* ======================= шошго, хэмжээсийн шугам ======================= */
  function labelsFor(k, P) {
    const lw = (t, key, p, o = {}) => { const ob = P[key]; if (ob) labelW(t, ob, p, Object.assign({ off: [0, 0.55, -0.45] }, o)); };
    const wi = (t, key, p, o = {}) => lw(t, key, p, Object.assign({ group: "wi" }, o));
    const zo = G.fz + G.fw / 2;
    if (k === "A") {
      lw("Рам", "frame", [G.xT1 - 0.6 * s, G.yR1, -zo]); lw("Урд дугуй", "ft1", [G.xf, 2 * R, -S.ftz]); lw("Хойд хос дугуй", "rt2", [G.xr, 2 * R, -G.rzo]);
      wi("Урд түдгэлзүүр", "fsus1", [G.xf, G.yF1 + 0.9 * s, -G.zS], { off: [0.3, 0.5, -0.4] }); wi("Хойд гүүр", "raxle", [G.xr + 0.6 * s, R + 0.45 * s, 0], { off: [0, 0.7, -0.6] });
      wi("Жолооны цилиндр", "steer1", [G.xf + 0.9 * s, R + 0.1 * s, -(G.zS - 0.4 * s)], { off: [0.4, -0.5, -0.5] }); wi("A-хүрээний тулгуур", "pivot", [G.xP, G.yP, 0], { off: [0.2, -0.6, -0.6] });
    } else if (k === "B") {
      wi("Дизель хөдөлгүүр", "eng", [(G.xE0 + G.xE1) / 2, G.yK + 0.3 * s, -0.62 * s], { off: [0, -0.5, -0.6] }); lw("Радиатор", "rad", [G.xRad, G.radY1, -G.radZ], { off: [0.4, 0.4, -0.4] });
      lw("Агаар шүүгч", "airf1", [(G.xAF0 + G.xAF1) / 2, G.yAF + G.rAF, -G.zAF]); wi("Турбо", "turbo1", [turboXZ(1)[0], yT + 0.2 * s, turboXZ(1)[1]], { off: [0, 0.5, -0.3] });
      lw("Түлшний сав", "fuelt", [(G.xTk0 + G.xTk1) / 2, G.yTk1, -G.zTk1], { off: [0, -0.6, -0.5] });
      lw(S.heat ? "Яндан → кузов халаах" : "Дуу намсгагч", "exh", S.heat ? [G.xBF - 0.3 * s, G.yB + 0.32 * s, 0.3 * s] : [G.xM, G.yD + 1.75 * s, G.zM], { off: [0, 0.5, 0.3] });
    } else if (k === "C") {
      wi("Зүтгэх генератор", "alt", [(G.xA0 + G.xA1) / 2, G.yA + G.rA, -0.3 * s], { off: [0, -0.6, -0.7] });
      lw("Хувиргагчийн шүүгээ (IGBT)", "inv", [(G.xI0 + G.xI1) / 2, G.yD + 1.9 * s, G.zI0], { off: [0, 0.6, -0.3] });
      lw("Тормозны резистор", "grid", [(G.xG0 + G.xG1) / 2, G.yD + 1.25 * s, G.zG1], { off: [0, 0.8, 0.3] }); wi("Мотор-дугуй", "wm1", [G.xr, R + 0.6 * rr, -(G.zHe + 0.3 * s)], { off: [0, 0.6, -0.5] });
      lw("Хойд хос дугуй", "rd1", [G.xr, 2 * R, -G.rzo]); wi("Өндөр хүчдэлийн кабель", "hvc2", [G.xT1, G.yR1, zLr], { off: [0, -0.6, -0.6] });
    } else if (k === "D") {
      if (P.body && P.body.userData.inner) labelW("Кузов", P.body.userData.inner, [G.xBc, S.H - 0.4 * s, -G.W2], { off: [0, 0.6, -0.5] });
      wi("Өргөх цилиндр", "hoist1", [G.xHl, G.yHl + 1.0 * s, -G.zH], { off: [0.2, 0.5, -0.6] }); lw("Гидравлик сав", "htank", [(G.xTk0 + G.xTk1) / 2, G.yTk1, G.zTk1], { off: [0, 0.6, 0.5] });
      wi("Хуваарилагч хавхлага", "hvalve", [(vX0 + vX1) / 2, vY1, vZ1], { off: [0, 0.5, 0.4] });
      wi("Аккумулятор (азот)", "accum", [G.xT0 - 0.3 * s, G.yF0 + 1.4 * s, -(zo + 0.22 * s)], { off: [0, 0.5, -0.5] });
      lw("Нугасны тэнхлэг", "bpin1", [G.xh, G.yh, -(zo + 0.28 * s)], { off: [-0.3, -0.6, -0.5] });
    } else if (k === "E") {
      wi("Аккумулятор", "bat1", [(BB.x0 + BB.x1) / 2, BB.y0 + 0.5 * s, BB.z0 + 0.4 * s], { off: [0.4, 0.4, -0.5] }); lw("Гол таслуур", "mainsw", MS, { off: [0.4, -0.4, -0.4] });
      lw("Урд гэрэл", "lights", [G.xF, G.yD - 0.22 * s, -(G.zDk - 1.15 * s)], { off: [0.5, 0.3, -0.2] }); lw("Хянах блок", "ecu", [G.xc0 - 0.3 * s, G.yD + 0.7 * s, G.zc], { off: [-0.3, 0.6, -0.4] });
      wi("Утасны багц", "harn", [G.xT0, G.yF1 - 0.1 * s, zLi], { off: [0, -0.6, -0.6] }); lw("Ачааны жингийн гэрэл", "payld", [G.xDr + 0.25 * s, G.yD + 0.62 * s, -G.zDk], { off: [-0.3, 0.5, -0.4] });
    } else if (k === "F") {
      lw("ROPS/FOPS бүхээг", "cab", [G.xc0, CB.y1 + 0.1, G.zc0], { off: [-0.3, 0.6, -0.4] });
      lw("Шат", "stair", [G.xF + 0.4 * s, G.yD * 0.6, ST.t === "ladderL" ? -(G.zDk - 0.5 * s) : (ST.zA + ST.zT) / 2], { off: [0.5, 0, -0.3] });
      lw("Яаралтай шат", "ladder2", E2.vert ? [G.xDr + 0.38 * s, G.yD * 0.5, E2.side * (G.zDk + 0.07 * s)] : [G.xF + 0.4 * s, G.yD * 0.6, G.zDk - 0.5 * s], { off: [0, 0.4, E2.side * 0.5] });
      lw("Гал унтраах баллон", "fire", [G.xDr + 0.25 * s, G.yD + 0.95 * s, G.zc0 + 0.25 * s], { off: [-0.3, 0.5, -0.4] }); lw("Толь", "mirl", [G.xF + 0.45 * s, G.yD + 1.75, -(G.zDk + 0.37 * s)]);
      wi("Суудал", "seat", [G.xc + 0.05, CB.y0 + 0.9, G.zc - 0.35], { off: [0, 0.4, -0.4] });
    }
  }
  function dimsInto(g) {
    const db = new K.Bag(), zL = -(G.W2 + 0.55), zW = -(G.W2 + 1.15), t2 = 0.025, y2 = 0.024, xh = G.xF + 1.0, zh = -(G.W2 + 0.2);
    bx(db, MT.dim, G.xB, G.xF, 0, y2, zL - t2, zL + t2); for (const x of [G.xB, G.xF]) bx(db, MT.dim, x - t2, x + t2, 0, y2, zL - 0.25, zL + 0.25);
    bx(db, MT.dim, G.xr, G.xf, 0, y2, zW - t2, zW + t2); for (const x of [G.xr, G.xf]) bx(db, MT.dim, x - t2, x + t2, 0, y2, zW - 0.25, zW + 0.25);
    cY(db, MT.dim, t2, 0, S.H, xh, zh, 8); for (const yy of [0, S.H]) bx(db, MT.dim, xh - 0.25, xh + 0.25, yy - t2, yy + t2, zh - t2, zh + t2);
    dimG = new T.Group(); dimG.name = "dim"; db.bake(dimG); g.add(pick0(dimG));
    const o = { group: "dim", bg: "#7a5a06", prio: 4, off: [0, 0.3, -0.35] };
    label(`L ≈ ${nf(S.L, 1)} м — бүтэн урт`, dimG, [(G.xB + G.xF) / 2 - 1.5, 0.03, zL], o);
    label(`Тэнхлэг хоорондын зай ≈ ${nf(S.WB, 2)} м`, dimG, [0, 0.03, zW], Object.assign({}, o, { off: [0, 0.3, -0.6] }));
    label(`H ≈ ${nf(S.H, 1)} м`, dimG, [xh, S.H * 0.55, zh], Object.assign({}, o, { off: [0.45, 0, -0.3] }));
    label(`Дугуй ${S.tyre}, D ≈ ${nf(S.D, 2)} м`, dimG, [G.xf, S.D + 0.05, -(S.ftz + w / 2)], Object.assign({}, o, { off: [0.4, 0.6, -0.5], prio: 3 }));
  }

  /* ======================= ажлын байрыг барих ======================= */
  // суурь (fixed) = бусад ажлын байрын эд анги + хаана ч эд анги болдоггүй нэгж. Нэгжийг «аль ажлын байруудад эд анги вэ»-гээр нь блок болгож,
  // блок бүрийн геометрийг нэг удаа нэгтгээд бүх ажлын байрын суурьт хуваалцана (машиныг 6 удаа биш ≈2 удаа барина)
  const USED = {};
  for (const k of Object.keys(DEFS)) { USED[k] = new Set(); for (const p of DEFS[k]) if (!p.op && !p.fixed) for (const u of p.u || [p.k]) USED[k].add(u); }
  const BLK = new Map();
  for (const u of UNITS) {
    if (!BU[u]) continue;
    const o = Object.keys(DEFS).filter((k) => USED[k].has(u)).join("|");
    if (!BLK.has(o)) BLK.set(o, []); BLK.get(o).push(u);
  }
  function makeScope(k, g) {
    const defs = DEFS[k], P = {}, used = USED[k], base = [];
    const fx = defs.find((p) => p.fixed);
    for (const [o, us] of BLK) if (!us.some((u) => used.has(u))) base.push(...shared("u:" + o, (b) => { for (const u of us) BU[u](b); }));
    P[fx.k] = K.grp(null, fx.k, base);
    const TO = tiltObjs();
    for (const p of defs) {
      if (p.op || p.fixed) continue;
      P[p.k] = TO[p.k] || part(p.k, (b) => { for (const u of p.u || [p.k]) if (BU[u]) BU[u](b); });
    }
    const objs = [];
    for (const [kk, o] of Object.entries(TO)) if (!P[kk]) { g.add(pick0(o)); objs.push(o); }
    TL[k] = { inner: Object.values(TO).map((o) => o.userData.inner).filter(Boolean), hoist: [TO.hoist1, TO.hoist2], objs, a: 0 };
    human(g, G.xF + 1.3, -(G.zDk - 0.6));
    opVis(k, g, P);
    labelsFor(k, P);
    if (k === "A") dimsInto(g);
    return P;
  }
  const vw = (k, n, c, h, dir) => ({ k, n, c, h, dir });
  const xm = (G.xB + G.xF) / 2, xIG = Math.max(G.xI1, G.xG1);
  const vTruck = (dir) => vw("truck", "Машин бүтнээр", [xm, S.H / 2, 0], [S.L / 2 + 0.3, S.H / 2 + 0.2, G.W2 + 0.3], dir);
  // задаргааны харагдац: ажлын байрын эд ангийн шилжилтийн (dir) хүрээгээр
  const vEx = (k) => { let up = 0, zn = 0, zp = 0; for (const p of DEFS[k]) if (!p.op && !p.fixed && Array.isArray(p.dir)) { up = Math.max(up, p.dir[1]); zn = Math.max(zn, -p.dir[2]); zp = Math.max(zp, p.dir[2]); }
    return vw("ex", "Задаргаа", [xm, (S.H + up) / 2, (zp - zn) / 2], [S.L / 2 + 0.4 * s, (S.H + up) / 2 + 0.2, G.W2 + (zp + zn) / 2 + 0.2], [0.5, 0.72, -0.85]); };
  const AREA = { x: [G.xB - 0.5, G.xF + 0.8], z: [G.W2 + 1.5, G.W2 + 11] };
  const SC0 = (k, n, dir, views) => ({ k, n, dir, views: [...views, vEx(k)], area: AREA, parts: DEFS[k], make: (g) => makeScope(k, g) });
  const SCOPES = [
    SC0("A", "Рам, явах анги", [0.9, 0.42, -1], [vTruck([0.9, 0.42, -1]),
      vw("gear", "Явах анги", [0, R, -G.W2 * 0.4], [S.WB / 2 + R + 0.4, R + 0.4, G.W2 * 0.7], [0.3, 0.3, -1]),
      vw("rear", "Хойд гүүр, A-хүрээ", [G.xr + 0.6 * s, R + 0.3 * s, 0], [R + 1.4 * s, R + 0.6 * s, G.W2], [-0.8, 0.5, -0.65])]),
    SC0("B", "Хөдөлгүүр", [1, 0.5, -0.6], [vw("front", "Хөдөлгүүрийн хэсэг", [(G.xE0 + G.xF) / 2, G.yD * 0.62, 0], [(G.xF - G.xE0) / 2 + 0.5, G.yD * 0.62 + 0.4, G.zDk + 0.2], [1, 0.5, -0.6]),
      vw("eng", "Хөдөлгүүр", [(G.xE0 + G.xE1) / 2, G.yK + 0.3 * s, 0], [G.engL / 2 + 0.8 * s, 1.4 * s, 1.5 * s], [0.3, 0.7, -1]), vTruck([0.9, 0.42, -1])]),
    SC0("C", "Цахилгаан хөтлөгч", [0.15, 0.42, -1], [vTruck([0.15, 0.42, -1]), vw("wm", "Мотор-дугуй", [G.xr, R, -G.rzo], [R + 0.4, R + 0.3, w + 0.8], [-0.35, 0.35, -1]),
      vw("deck", "Шүүгээ, резистор", [(G.xI0 + xIG) / 2, G.yD + 0.9 * s, (G.zI0 + G.zG1) / 2], [(xIG - G.xI0) / 2 + 0.6 * s, 1.4 * s, (G.zG1 - G.zI0) / 2 + 0.6 * s], [0.75, 0.9, -0.4])]),
    SC0("D", "Гидравлик, кузов", [-0.9, 0.5, -0.8], [vw("rear", "Кузов, өргөх цилиндр", [G.xr - 0.5 * s, S.H / 2, 0], [S.L / 2 - 1, S.H / 2 + 0.3, G.W2 + 0.3], [-0.9, 0.5, -0.8]),
      vw("hyd", "Гидравлик (баруун тал)", [(G.xHl + G.xTk1) / 2, G.yR0, G.zTk1 * 0.7], [(G.xTk1 - G.xHl) / 2 + 0.8, 1.6 * s, 1.6 * s], [0.25, 0.45, 1]), vTruck([0.9, 0.42, -1])]),
    SC0("E", "Цахилгаан систем", [1, 0.42, -0.55], [vw("front", "Урд хэсэг", [G.xF - 2 * s, G.yD * 0.55, 0], [2.6 * s, G.yD * 0.55 + 0.5, G.zDk + 0.2], [1, 0.42, -0.55]),
      vw("bat", "Аккумулятор", [(BB.x0 + BB.x1) / 2, (BB.y0 + BB.y1) / 2, (BB.z0 + BB.z1) / 2], [1.2 * s, 0.8 * s, 1.5 * s], [1, 0.55, -0.9]), vTruck([0.9, 0.42, -1])]),
    SC0("F", "Бүхээг, тоноглол", [0.8, 0.45, -1], [vw("cab", "Бүхээг", [G.xc, G.yD + G.ch / 2, G.zc], [G.cl / 2 + 0.9, G.ch / 2 + 0.9, G.cw / 2 + 0.9], [0.8, 0.45, -1]),
      vw("deck", "Тавцан, шат", [(G.xDr + G.xF) / 2 + 0.5, G.yD * 0.7, 0], [(G.xF - G.xDr) / 2 + 1.2, G.yD * 0.7 + 1, G.zDk + 0.5], [1, 0.55, -0.45]), vTruck([0.9, 0.42, -1])]),
  ];

  /* ======================= энергийн урсгал (зөвхөн байрлал хөдөлнө), системийн шошго ======================= */
  const flowG = new T.Group(), dG = new T.Group(), rG = new T.Group(); flowG.name = "flow"; flowG.add(dG, rG); flowG.visible = false; flowG.userData.noBounds = true; V.root.add(pick0(flowG));
  const FLG = K.sphere(0.07 * s, 10, 8), FLOWS = [], gxC = (G.xG0 + G.xG1) / 2, gzC = (G.zG0 + G.zG1) / 2;
  const hv2 = (sd) => [[G.xI0 + 0.65 * s, G.yD + 0.9 * s, zIc - 0.4 * s], [G.xI0 + 0.65 * s, G.yD - 0.25 * s, zIc - 0.4 * s], [G.xT0 - 0.2 * s, railY(G.xT0 - 0.2 * s, 0) + 0.05 * s, zLr],
    [G.xT1 - 0.2 * s, G.yR1 + 0.06 * s, zLr], [G.xP + 0.6 * s, G.yR0 - 0.1 * s, zLr * 0.6], [G.xP + 0.55 * s, G.yP + 0.25 * s, zLr * 0.4], [G.xr + 0.3 * s, R + 0.35 * s, sd * (G.zHe - 0.6 * s)],
    [G.xr, R + 0.1 * s, sd * (G.zHe + 0.6 * s)]];
  const FLP = [
    [dG, 0x22c55e, false, [[G.xTk1 - 0.1 * s, G.yTk0 + 0.25 * s, -G.zTk0 + 0.02 * s], [G.xTk1 + 0.25 * s, G.yTk0 + 0.3 * s, -G.zTk0 + 0.2 * s], [fpX0 - 0.1 * s, G.yK - 0.5 * s, -0.95 * s],
      [fpX0 + 0.15 * s, G.yK - 0.45 * s, -0.8 * s], [fpX0 + 0.3 * s, G.yK + 0.4 * s, -0.7 * s], [fpX0 + 0.5 * s, G.yK + 0.75 * s, -0.4 * s]], "Түлш"],
    [dG, 0xe5e7eb, false, [[G.xE1 - 0.3 * s, G.yK + 0.1 * s, 0], [(G.xE0 + G.xE1) / 2, G.yK + 0.1 * s, 0], [G.xE0, G.yK, 0], [G.xA1 - 0.3 * s, G.yA, 0], [G.xA0 + 0.2 * s, G.yA, 0]],
      "Хөдөлгүүр → генератор (эргэлт)"],
    [dG, 0xfacc15, false, [[G.xA1 - 0.38 * s, G.yA + G.rA + 0.25 * s, -0.25 * s], [G.xA1 - 0.1 * s, G.yA + G.rA + 0.6 * s, -0.3 * s], [G.xDr + 0.3 * s, G.yD - 0.35 * s, zIc - 0.2 * s],
      [G.xI0 + 0.3 * s, G.yD - 0.15 * s, zIc], [G.xI0 + 0.3 * s, G.yD + 0.1 * s, zIc], [G.xI0 + 0.5 * s, G.yD + 0.9 * s, zIc]], "Генератор → шулуутгагч (3 фазын гүйдэл)"],
    [dG, 0xfacc15, false, hv2(-1), "Инвертер → мотор-дугуй"], [dG, 0xfacc15, false, hv2(1), null],
    [rG, 0xf97316, true, hv2(-1), "Мотор-дугуй (генератор горим) → инвертер"], [rG, 0xf97316, true, hv2(1), null],
    [rG, 0xef4444, false, [[G.xI1 - 0.25 * s, G.yD + 1.0 * s, zIc + 0.3 * s], [G.xI1 - 0.25 * s, G.yD + 1.1 * s, G.zI1 - 0.05 * s], [gxC, G.yD + 0.9 * s, G.zG0 + 0.3 * s],
      [gxC, G.yD + 0.9 * s, gzC], [gxC, G.yD + 1.9 * s, gzC]], "Резистор: энерги → дулаан"],
  ];
  for (const [grp, c, rev, pts, lb] of FLP) {
    const curve = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(p[0], p[1], p[2])), false, "centripetal"), len = curve.getLength(), n = Math.max(8, Math.min(40, Math.round(len / (0.5 * s))));
    const mat = new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.95, depthTest: false, depthWrite: false, toneMapped: false }); mat.userData.own = true;
    const mesh = new T.InstancedMesh(FLG, mat, n); mesh.frustumCulled = false; mesh.renderOrder = 60; Object.assign(mesh.userData, { noPick: true, noBounds: true, noShadow: true }); grp.add(mesh);
    FLOWS.push({ grp, curve, len: Math.max(0.1, len), n, rev, mesh });
    if (lb) { const p = curve.getPointAt(0.5); label(lb, grp, [p.x, p.y, p.z], { group: "flow", bg: "#" + c.toString(16).padStart(6, "0"), color: "#0b1220", bgOpacity: 0.92, prio: 3, off: [0, 0.6, -0.6] }); }
  }
  let flowPh = 0;
  const _m4 = new T.Matrix4(), _fp = new T.Vector3();
  function updFlow(all) {
    for (const f of FLOWS) {
      if (!all && !f.grp.visible) continue;
      for (let i = 0; i < f.n; i++) { let u = ((flowPh * 2.2) / f.len + i / f.n) % 1; if (f.rev) u = 1 - u; f.curve.getPointAt(clamp(u, 0, 1), _fp); f.mesh.setMatrixAt(i, _m4.makeTranslation(_fp.x, _fp.y, _fp.z)); }
      f.mesh.instanceMatrix.needsUpdate = true;
    }
  }
  updFlow(true);
  const sysG = new T.Group(); sysG.name = "sys"; sysG.visible = false; sysG.userData.noBounds = true; V.root.add(sysG);
  const sl = (t, p, bg) => label(t, sysG, p, { group: "sys", bg, bgOpacity: 0.92, prio: 3, off: [0, 0.6, -0.5] });
  sl("Гидравлик", [(G.xTk0 + G.xTk1) / 2, G.yTk1 + 0.1, G.zTk1], "#c2410c"); sl("Цахилгаан (өндөр хүчдэлийн кабель)", [G.xT1, G.yR1 + 0.1, zLr], "#a16207");
  sl("Хөргөлт", [G.xRad, G.radY1, -G.radZ], "#1d4ed8"); sl("Түлш", [(G.xTk0 + G.xTk1) / 2, G.yTk1 + 0.1, -G.zTk1], "#15803d");

  /* ======================= төлөв, харагдац ======================= */
  let xr = false, sys = false, flow = "0", tiltT = 0, tiltA = 0, A = null, visKey = "";
  const calc = { q: S.pay, gr: 8, rr: 2.5, dist: 3, eta: 0.82, tf: 4 };
  const PR = { q: [0, Math.round(1.15 * S.pay)], gr: [0, 15], rr: [1, 8], dist: [0.5, 8], eta: [0.7, 0.92], tf: [2, 10] };
  const XRM = [MT.bodyP, MT.bodyD, MT.cabP, MT.deckP], SCC = SYSC(S);
  // тунгалаг: xr асаалттай, эсвэл D-ээс бусад ажлын байрын дасгалд кузов (эд анги биш) ажлыг халхлахгүй
  const applyXr = () => {
    const bodyOn = xr || (!!A && A.mode !== "view" && A.scope !== "D"), on = (m) => (m === MT.bodyP || m === MT.bodyD ? bodyOn : xr);
    for (const m of XRM) { const v = on(m); if (m.transparent !== v) { m.transparent = v; m.opacity = v ? 0.15 : 1; m.depthWrite = !v; m.needsUpdate = true; } }
    V.root.traverse((o) => { if (!o.isMesh || !XRM.includes(o.material)) return; if (o.userData.np0 == null) o.userData.np0 = !!o.userData.noPick; o.userData.noPick = on(o.material) || o.userData.np0; });
  };
  const applySys = () => { for (const [kk, v] of Object.entries(SCC)) { const m = MT[kk]; if (!m) continue;
    m.color.set(sys ? v[1] : v[0]); m.emissive.set(sys ? v[1] : 0x000000); m.emissiveIntensity = sys ? 0.18 : 0; } };
  const setGround = () => { try { V.ground({ size: [S.L * 2.6, S.W * 4], y: 0 }); } catch {} };
  function syncVis() {
    if (!A) return;
    const view = A.mode === "view", ex = A.ex, asm = ex < 0.02, k = [A.scope, view, ex > 0.12, asm, xr, sys, flow].join("|");
    if (k !== visKey) {
      visKey = k;
      try { V.labelGroup("wl", view); V.labelGroup("wi", view && (xr || ex > 0.12)); V.labelGroup("dim", true); } catch {}
      if (dimG) dimG.visible = view && asm;
      applyXr(); applySys();
      sysG.visible = sys && view && asm;
      flowG.visible = flow !== "0" && view && asm; dG.visible = flow === "d"; rG.visible = flow === "r";
      for (const [sk, t] of Object.entries(TL)) if (sk !== "D") for (const o of t.objs) o.visible = !(view && ex > 0.12);
    }
    const O = OV.D;
    if (O && O.hook) {
      O.hook.visible = A.scope === "D" && hookT > 0.01;
      if (O.hook.visible && O.body && O.bh) { const b = O.body.position; O.hook.position.set(b.x - O.bh.x, b.y - O.bh.y + (1 - hookT) * 2.5, b.z - O.bh.z).add(_hk.set(O.h0[0], O.h0[1], O.h0[2])); }
    }
  }
  const _hk = new T.Vector3();
  function tickTilt(dt) {
    const ok = !!A && A.mode === "view" && A.ex < 0.02, tg = ok ? tiltT : 0;
    if (!ok) tiltA = 0;
    else if (Math.abs(tg - tiltA) > 1e-5) { const st = (Math.PI / 6) * Math.min(0.1, Math.max(0, +dt || 0)); tiltA = tg > tiltA ? Math.min(tg, tiltA + st) : Math.max(tg, tiltA - st); }
    for (const t of Object.values(TL)) if (t.a !== tiltA) { t.a = tiltA; for (const i of t.inner) i.rotation.z = tiltA; for (const h of t.hoist) setHoist(h, tiltA); }
  }

  /* ======================= тээвэрлэлтийн тооцоо ======================= */
  function haul() {
    const c = calc, g = 9.81, m0 = S.m0, m = m0 + c.q, kq = (S.f1 * (m0 + S.pay) - S.f0 * m0) / S.pay;
    const Gf = m0 * S.f0 + c.q * kq, Gr = m - Gf, F = (m * g * (c.gr + c.rr)) / 100, vRaw = (S.P * c.eta) / F, vUp = Math.min(S.vmax, vRaw * 3.6);
    const Fe = (m0 * g * (c.rr - c.gr)) / 100;
    const vE = Fe > 1e-6 ? Math.min(S.vmax, ((S.P * c.eta) / Fe) * 3.6) : Fe < -1e-6 ? Math.min(VD, (S.Pret / -Fe) * 3.6) : S.vmax;
    const Fd = (m * g * (c.gr - c.rr)) / 100, vRet = Fd > 1e-6 ? Math.min(VD, (S.Pret / Fd) * 3.6) : NaN;
    const tUp = (60 * c.dist) / vUp, tE = (60 * c.dist) / vE, cyc = c.tf + tUp + tE, Q = (c.q * 60 * 0.83) / cyc;
    return { m, kq, Gf, Gr, tF: Gf / 2, tR: Gr / 4, F, vRaw, vUp, vCap: vRaw * 3.6 > S.vmax, adh: 0.35 * Gr * g, Fe, vE, vRet, tUp, tE, cyc, Q };
  }
  function calcHtml() {
    const c = calc, h = haul(), pf = (h.tF / S.tcap) * 100, pr = (h.tR / S.tcap) * 100, warn = (p) => (p > 100 ? " — <b>даацаас хэтэрсэн!</b>" : "");
    return `<b>Тэнхлэгийн ачаалал</b>: хоосон m₀ ≈ ${nf(S.m0, 0)} т, ачаа q = ${nf(c.q, 0)} т, нийт m = ${nf(h.m, 0)} т; ачааны урд тэнхлэгт ногдох хувь k = ${nf(h.kq, 3)}<br>`
      + `Урд: G<sub>f</sub> = m₀·${nf(S.f0, 2)} + q·k = <b>${nf(h.Gf, 1)} т</b> → нэг дугуйд ${nf(h.tF, 1)} т (${nf(pf, 0)}% даацын)${warn(pf)}<br>`
      + `Хойд: G<sub>r</sub> = m − G<sub>f</sub> = <b>${nf(h.Gr, 1)} т</b> → хос дугуйн нэгд ${nf(h.tR, 1)} т (${nf(pr, 0)}%)${warn(pr)}<br>`
      + `Хоосон үед: урд дугуйд ${nf((S.m0 * S.f0) / 2, 1)} т, хойд дугуйд ${nf((S.m0 * (1 - S.f0)) / 4, 1)} т; нэг дугуйн даац (сургалтын) ≈ ${nf(S.tcap, 0)} т<br>`
      + `<b>Ачаатай өгсөх</b>: F = m·g·(GR + RR)/100 = ${nf(h.m, 0)}·9.81·(${nf(c.gr, 1)} + ${nf(c.rr, 1)})/100 = <b>${nf(h.F, 0)} кН</b>; `
      + `v = P·η/F = ${nf(S.P, 0)}·${nf(c.eta, 2)}/${nf(h.F, 0)} = ${nf(h.vRaw, 2)} м/с → <b>${nf(h.vUp, 1)} км/ц</b>${h.vCap ? " (дээд хурдаар хязгаарлав)" : ""}<br>`
      + `Наалдалт: 0.35·G<sub>r</sub>·g = ${nf(h.adh, 0)} кН — ${h.F <= h.adh ? "зүтгэлт хүрэлцэнэ" : "<b>дугуй буксуурдах эрсдэлтэй</b> (налуу, ачааг багасга)"}<br>`
      + `<b>Хоосон буцах</b>: F<sub>e</sub> = m₀·g·(RR − GR)/100 = ${nf(h.Fe, 0)} кН → `
      + `${h.Fe < -1e-6 ? `цахилгаан тормоз: v = P<sub>т</sub>/|F<sub>e</sub>| (≤ ${VD} км/ц уруу замын хязгаар)` : "зүтгэлтээр: v = P·η/F<sub>e</sub>"} = <b>${nf(h.vE, 1)} км/ц</b><br>`
      + `<b>Ачаатай уруудах</b> (цахилгаан тормоз P<sub>т</sub> ≈ ${nf(S.Pret, 0)} кВт): `
      + `${Number.isFinite(h.vRet) ? `v = P<sub>т</sub> / (m·g·(GR − RR)/100) = <b>${nf(h.vRet, 1)} км/ц</b>` : "GR ≤ RR — тормозлох шаардлагагүй"}<br>`
      + `<b>Мөчлөг</b>: ачих + буулгах + эргэх ${nf(c.tf, 1)} мин + өгсөх ${nf(h.tUp, 1)} мин + буцах ${nf(h.tE, 1)} мин = <b>${nf(h.cyc, 1)} мин</b><br>`
      + `<b>Бүтээмж</b>: Q = q·60·0.83 / T = <b>${nf(h.Q, 0)} т/ц</b> (цагийн ашиглалт 0.83 ≈ 50 мин/ц); 11 цагийн ээлжид ≈ ${nf((h.Q * 11) / 1000, 1)} мянган т`;
  }

  A = KA.create(V, X, {
    scopes: SCOPES, seed: 11, title: TITLE, level: "Засвар үйлчилгээ — сургалтын загвар", defectRate: 0.25, minDefects: 2, gap: 0.45,
    intro: "«Задралын зэрэг»-ээр автосамосвалыг задалж, эд анги дээр дарж нэр, үүргийг уншаарай. «Задлах дасгал» — аюулгүйн ажилбар, зөв дараалал ба хэмжилт, «Угсрах дасгал» — " +
      "буцааж угсрах. Бүх норм — сургалтын утга.",
    onChange(ev) {
      if (ev.type === "scope") { setGround(); visKey = ""; }
      if (ev.type === "explode" && ev.t > 0.05) X.step(0);
      if (ev.type === "done") X.step(ev.mode === "strip" ? 2 : 3);
      if (ev.type === "mode" || ev.type === "scope" || ev.type === "sync" || ev.type === "explode") syncVis();
    },
  });
  setGround(); syncVis();
  const BODYN = { flat: "хавтгай шалтай, хажуу хана нь цөөн босоо хавиргатай", rib: "олон босоо хавиргатай, яндангийн хийгээр халаадаг",
    box: "хажуудаа хайрцаг хэлбэрийн хөндлөн хүрээтэй, яндангийн хийгээр халаадаг", v: "V хэлбэрийн (төв рүү налуу) шалтай — ачаа төвлөрч, асгаралт багасна",
    dual: "өндөр, давхар хажуу хавтантай — хөнгөн ачаанд эзэлхүүн их" };
  const STN = { diagR: "урд талын диагональ шат", diagL: "урд талын диагональ шат (эсрэг чиглэлтэй)", ladderL: "зүүн урд буланд налуу шат" };
  const pct = (f) => Math.round(f * 100);
  return {
    title: TITLE,
    goal: `${S.name} (≈${S.pay} т) дизель-цахилгаан хөтлөгчтэй уурхайн автосамосвалын рам, явах анги, хөдөлгүүр, цахилгаан хөтлөгч, гидравлик, кузов, 24 В систем, бүхээгийг ` +
      "задаргааны харагдацаар судалж; аюулгүйн ажилбартайгаар зөв дарааллаар задалж-угсран засвар үйлчилгээний хэмжилтийг нормтой харьцуулах; дугуйн ачаалал, зүтгэх хүч, " +
      "мөчлөг ба бүтээмж, цахилгаан тормозоор уруудах хурдыг тооцох.",
    kit: [`${S.name} — уурхайн автосамосвалын сургалтын 3D загвар (ерөнхий)`, "Кран, дүүжлүүр, гидравлик өргөгч, тулгуур (стенд)",
      "Дугуй бариулагч, моментын түлхүүр, азотын баллон, манометр", "Мегаомметр, мультиметр, микроомметр, өндөр хүчдэлийн индикатор, газардуулах штанг",
      "Хэмжих хэрэгсэл: индикатор, щуп, штангенциркуль, хээний гүн хэмжигч, хэт авианы зузаан хэмжигч", "LOTO цоож, шошго, дугуйн шаантаг, тос юүлэх тавиур сав"],
    theory: `<h4>Ерөнхий бүтэц</h4><p>Хоёр тэнхлэгтэй, 6 дугуйтай (хойд тэнхлэгт хос дугуй), хатуу рамтай автосамосвал. Урд <b>гарааны тавцан</b> дээр зүүн талд <b>ROPS/FOPS бүхээг</b>,
баруун талд <b>хувиргагчийн шүүгээ</b> ба <b>тормозны резистор</b>; тавцангийн доор дизель хөдөлгүүр, зүтгэх генератор, радиатор. Кузов рамын арын <b>нугасны тэнхлэг</b>ээр эргэж,
хоёр телескоп <b>өргөх цилиндр</b>ээр өргөгдөнө.</p>
<p>Энэ загвар: даац ≈ ${S.pay} т, хоосон масс ≈ ${S.m0} т, хөдөлгүүр ≈ ${S.P} кВт (${S.cyl} цилиндр, ${S.turbo} турбо), дугуй ${S.tyre} (D ≈ ${S.D} м), урт ≈ ${S.L} м, өндөр ≈ ${S.H} м,
өргөн ≈ ${S.W} м, тэнхлэг хоорондын зай ≈ ${S.WB} м, кузов ≈ ${S.cap} м³ — ${BODYN[S.body]}; бүхээг ${S.cab === "fwd" ? "урд тэнхлэгээс урагш" : "урд тэнхлэгийн дээр"}, шат — ${STN[S.stair]}.</p>
<h4>Дизель-цахилгаан хөтлөгч</h4><p>Дизель → <b>зүтгэх генератор</b> (3 фазын синхрон, маховикт шууд холбоотой) → <b>шулуутгагч</b> (тогтмол гүйдлийн шин) → <b>IGBT инвертер</b>
(хувьсах давтамж) → хойд гүүрийн 2 <b>мотор-дугуй</b> (асинхрон мотор ба 2 шатлалт <b>планетар редуктор</b>). Механик хурдны хайрцаг, кардан, дифференциалгүй; хоёр мотор тус тусдаа
удирдагдаж эргэлтэд хурдыг ялгана. Генераторын тэнхлэгт суусан <b>үлээгч</b> генератор ба мотор-дугуйг A-хүрээний сувгаар хөргөнө.</p>
<h4>Тормоз</h4><p>Үндсэн тормоз — <b>цахилгаан динамик</b>: моторууд генератор горимд шилжиж, энергийг <b>тормозны резистор</b>т дулаан болгон (сэнсээр хөргөнө) ялгаруулна — элэгдэлгүй,
урт уруудалд найдвартай. Бага хурдад ба зогсоолд <b>нойтон дисктэй тоормос</b> (урд ступицад, хойд мотор-дугуйд) ажиллана.</p>
<h4>Явах анги, түдгэлзүүр, жолоо</h4><p>4 <b>азот-тосон түдгэлзүүрийн цилиндр</b>: урд хоёр нь шпиндельтэй; хойд гүүр <b>A-хүрээ</b>гээр бөмбөлөг тулгуурт, <b>хөндлөн тяга</b>гаар рамд
бэхлэгдэнэ. Жолоо — 2 гидравлик цилиндр ба холбох тяга; аккумулятор хөдөлгүүр зогссон үед ч жолоо, тоормосыг ажиллуулна.</p>
<h4>24 В систем</h4><p>4 аккумулятор (12 В, цуваа-зэрэгцээ) → гол таслуур → утасны багц → хянах блок (ECU), гэрэл, камер, мэдрэгч, ачааны жин хэмжих систем; цэнэглэх генератор,
2 асаагуур, газардуулгын шин.</p>
<h4>Тооцоо</h4><p>Тэнхлэгийн ачаалал: хоосон үед урд тэнхлэгт ≈ ${pct(S.f0)}%, ачаатай ≈ ${pct(S.f1)}%; ачааны урд тэнхлэгт ногдох хувь k = (f<sub>1</sub>·(m<sub>0</sub> + q<sub>н</sub>) −
f<sub>0</sub>·m<sub>0</sub>)/q<sub>н</sub>. Зүтгэх хүч <b>F = m·g·(GR + RR)/100</b> (кН, m — т), хурд <b>v = P·η/F</b> (м/с, P — кВт), дээд хурдаар хязгаарлана. Уруудахад
F<sub>e</sub> = m·g·(GR − RR)/100 &gt; 0 бол цахилгаан тормоз (P<sub>т</sub> ≈ ${S.Pret} кВт): v = P<sub>т</sub>/F<sub>e</sub>, уруу замын хурдны хязгаар ${VD} км/ц (сургалтын).
Мөчлөг T = t<sub>ачих+буулгах</sub> + 60·L/v<sub>өгсөх</sub> + 60·L/v<sub>буцах</sub> (мин), бүтээмж <b>Q = q·60·0.83/T</b> (т/ц).</p>
<h4>Засвар үйлчилгээний хэмжилт</h4><p>Дугуйн хээ ба даралт, холхивчийн люфт, тоормосны дискний элэгдэл, түдгэлзүүрийн штокны цухуйлт, компресс, тосны даралт, тусгаарлагчийн эсэргүүцэл (МОм),
газардуулга (мОм), батарейн хүчдэл, хавхлагын тохируулга, кузовын шалны зузааныг нормтой харьцуулна: <b>Тэнцсэн</b> / <b>Засварлах</b> / <b>Солих</b>.
Хэмжээ, норм — сургалтын утга; үйлдвэрлэгчийн албан ёсны өгөгдөл, засварын гарын авлага биш.</p>`,
    safety: "Машиныг тэгш, хатуу талбайд зогсоож, кузовыг бүрэн буулгаж, зогсоолын тоормос тавин дугуйн доор шаантаг тавина. Хөдөлгүүрийг унтрааж, гол таслуурыг таслан өөрийн LOTO " +
      "цоож, шошгыг тавина. Цахилгаан хөтлөгчийн тогтмол гүйдлийн шин, конденсатор унтарсны дараа ч цэнэгтэй байж болно — хүчдэлгүйг хэмжиж, газардуулсны дараа хүрнэ. Өргөсөн " +
      "кузовын доор аюулгүйн түгжээ, олс тавьсны дараа л орно. Дугуйг салгахын өмнө даралтыг бүрэн гаргана; азотоор хийлэхдээ хамгаалах торонд хийнэ. Гидравлик ба түдгэлзүүрийн " +
      "даралтыг бууруулж, халуун тос, хөргөх шингэнээс болгоомжил. Тавцан дээр гурван цэгийн барилт, унахаас хамгаалах бүс хэрэглэнэ.",
    steps: ["«Ажлын байр»-аа сонгож (Рам, явах анги · Хөдөлгүүр · Цахилгаан хөтлөгч · Гидравлик, кузов · Цахилгаан систем · Бүхээг, тоноглол), «Задралын зэрэг»-ээр задлан эд анги бүр " +
      "дээр дарж нэр, үүргийг уншина",
      "«Тунгалаг кузов, бүхээг», «Системийг өнгөөр ялгах», «Энергийн урсгал»-аар дизель → генератор → инвертер → мотор-дугуйн зам ба цахилгаан тормозыг, «Кузов өргөх өнцөг»-өөр " +
      "өргөх цилиндрийн ажиллагааг харна",
      "«Задлах дасгал»: аюулгүйн ажилбараас (LOTO, даралт бууруулах, тулгуур, шаантаг) эхлэн зөв дарааллаар салгаж, хэмжилтийг нормтой харьцуулан Тэнцсэн / Засварлах / Солих гэж шийднэ",
      "«Угсрах дасгал»: эсрэг дарааллаар угсарч, угсралтын дараах хэмжилтийг (дугуйн даралт, нийлэлт, цэнэглэх хүчдэл, хавхлагын тохируулга …) шийднэ",
      "Ачаа, налуу, өнхрөх эсэргүүцэл, зай, η, ачих-буулгах хугацааг өөрчилж «Тээвэрлэлтийг тооцох»-ыг дарна: дугуйн ачаалал, F = m·g·(GR+RR)/100, v = P·η/F, мөчлөг, т/ц"],
    params: [...A.params(),
      { k: "xr", n: "Тунгалаг кузов, бүхээг, тавцан", bool: true, v: false },
      { k: "sys", n: "Системийг өнгөөр ялгах", bool: true, v: false },
      { k: "flow", n: "Энергийн урсгал", opts: [["0", "Харуулахгүй"], ["d", "Зүтгэлт: түлш → хөдөлгүүр → генератор → инвертер → мотор-дугуй"],
        ["r", "Цахилгаан тормоз: мотор-дугуй → инвертер → резистор"]], v: "0" },
      { k: "tilt", n: "Кузов өргөх өнцөг", u: "°", min: 0, max: 45, step: 1, v: 0 },
      { k: "q", n: "Ачаа q", u: "т", min: PR.q[0], max: PR.q[1], step: 1, v: S.pay },
      { k: "gr", n: "Замын налуу GR", u: "%", min: 0, max: 15, step: 0.5, v: 8 },
      { k: "rr", n: "Өнхрөх эсэргүүцэл RR", u: "%", min: 1, max: 8, step: 0.5, v: 2.5 },
      { k: "dist", n: "Тээврийн зай (нэг тал)", u: "км", min: 0.5, max: 8, step: 0.1, v: 3 },
      { k: "eta", n: "Хөтлөгчийн АҮК η", min: 0.7, max: 0.92, step: 0.01, v: 0.82 },
      { k: "tf", n: "Ачих, буулгах, эргэх хугацаа", u: "мин", min: 2, max: 10, step: 0.5, v: 4 }],
    actions: [...A.actions(), { k: "calc", n: "Тээвэрлэлтийг тооцох", icon: "check" }],
    chart: A.chart, cols: A.cols,
    reset() { A.reset(); X.result(null); visKey = ""; syncVis(); },
    onParam(k, v) {
      if (A.onParam(k, v)) { syncVis(); return; }
      if (k === "xr") { xr = !!v; visKey = ""; syncVis(); if (xr) X.step(1); }
      else if (k === "sys") { sys = !!v; visKey = ""; syncVis(); if (sys) X.step(1); }
      else if (k === "flow") { const f = String(v); flow = f === "d" || f === "r" ? f : "0"; visKey = ""; syncVis(); if (flow !== "0") X.step(1); }
      else if (k === "tilt") { const x = +v; tiltT = ((Number.isFinite(x) ? clamp(x, 0, 45) : 0) * Math.PI) / 180; if (tiltT > 0) X.step(1); }
      else if (PR[k]) { const x = +v; if (Number.isFinite(x)) calc[k] = clamp(x, PR[k][0], PR[k][1]); }
    },
    onAction(k, d) {
      if (A.onAction(k, d)) {
        const sc = SCOPES.find((x) => x.k === A.scope);
        if (sc && (k === "a_explode" || k === "a_assemble")) try { V.fly(k === "a_explode" ? "ex" : sc.views[0].k, 1.4); } catch {}
        syncVis(); return;
      }
      if (k === "calc") { X.result(calcHtml()); X.step(4); }
    },
    tick(dt) {
      A.tick(dt); tickTilt(dt); syncVis();
      if (flowG.visible) { flowPh += Math.min(0.1, Math.max(0, +dt || 0)); updFlow(false); }
    },
    read() {
      const h = haul();
      return [...A.read(), ["Урд дугуйн ачаалал (ачаатай)", nf(h.tF, 1), "т"], ["Хойд дугуйн ачаалал (ачаатай)", nf(h.tR, 1), "т"], ["Зүтгэх хүч F (өгсөх)", nf(h.F, 0), "кН"],
        ["Ачаатай өгсөх хурд", nf(h.vUp, 1), "км/ц"], ["Хоосон буцах хурд", nf(h.vE, 1), "км/ц"], ["Ачаатай уруудах хурд (тормоз)", nf(h.vRet, 1), "км/ц"],
        ["Мөчлөгийн хугацаа", nf(h.cyc, 1), "мин"], ["Бүтээмж", nf(h.Q, 0), "т/ц"]];
    },
    busy: () => A.busy(),
    snap: () => ({ ...A.snap(), c: { ...calc }, vz: { xr, sys, flow, tilt: Math.round((tiltT * 180) / Math.PI) } }),
    load(s) {
      A.load(s);
      if (s && typeof s === "object") {
        const c = s.c && typeof s.c === "object" ? s.c : null;
        if (c) for (const k of Object.keys(PR)) { const x = +c[k]; if (Number.isFinite(x)) calc[k] = clamp(x, PR[k][0], PR[k][1]); }
        const z = s.vz && typeof s.vz === "object" ? s.vz : null;
        if (z) { xr = z.xr === true; sys = z.sys === true; flow = z.flow === "d" || z.flow === "r" ? z.flow : "0"; const t = +z.tilt; tiltT = ((Number.isFinite(t) ? clamp(t, 0, 45) : 0) * Math.PI) / 180; }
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
      GC.clear();
      for (const g of [LUG, FLG]) if (!seen.has(g)) g.dispose();
      V.dispose();
    },
  };
}

L.sim("mtk", (X, mode) => lab(X, SPEC[mode] ? mode : "930e"));
})();
