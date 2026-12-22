/* surgalt.mn — лабораторийн хөдөлгүүр «prm»: зүтгүүрийн зүтгэх цахилгаан мотор (SGPro, three r187 дээр).
   motor — «Зүтгэх моторыг задлах, хэмжих, угсрах»: ЭД-118А төрлийн тогтмол гүйдлийн цуваа өдөөлттэй, тэнхлэгт тулсан
           (опорно-осевое) зүтгэх мотор (2ТЭ116). Хоёр ажлын байр (SGProAsm-ийн scope):
           K — «Дугуй-моторын блок»: дугуйн хос + араа z = 75 (суурь), МОП-ийн доторлогоо, шапка, польстер, кожух, дүүжлүүр, ТЭД нэгжээр;
           T — «ТЭД»: остов (суурь), шестерня, люк, сойз, бамбай, таг, якорь, сойз баригч, нэмэлт ба гол туйл; ажилбарууд.
           «Ажиллуулах» — хүлээн авах туршилтын загвар (хоёр чиглэлийн эргэлт, коммутаци, хэт хурд); якорь, араа эргэнэ;
           хөндлөн зүсэлтэд гол ба нэмэлт туйлын соронзон урсгал, якорийн дамжуулагчийн гүйдлийн чиглэл; n(I), M(I), F(v).
   Гэрээ — lab.js-ийн эхэнд; 3D — SGPro.view (lab-pro.js); задлах/угсрах, хэмжилт, протокол — SGProAsm (lab-pro-asm.js).
   Нэгж: 1 = 1 м. Дэлхийн тэнхлэг: x — дугуйн хосын тэнхлэгийн дагуу (+x — шүдэрт дамжуулгын тал), y — дээш, z — замын дагуу
   (+z — тэнхлэгийн тал, −z — моторын хамар). Моторын локал координат: гарал — якорийн тэнхлэг, (x, y, z) = (x, v, u);
   өнцөг θ — u (+z, тэнхлэг рүү)-ээс v (дээш) рүү. Санамсаргүй тоо — зөвхөн seed-тэй mulberry32; кадр бүрд геометр үүсгэхгүй. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;

/* ======================= ерөнхий туслах ======================= */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const sstep = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const D2R = Math.PI / 180, TAU = Math.PI * 2;
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const fin = (v, d = 0) => { v = +v; return Number.isFinite(v) ? v : d; };
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const pp = (th, r) => [r * Math.cos(th), r * Math.sin(th)];          // (u, v) — моторын хөндлөн огтлолын хавтгай
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/* ======================= зүтгэх моторын загвар (ЭД-118А, хүлээн авах туршилтын сургалтын загвар) =======================
   Паспорт: P = 305 кВт, U = 463 В, I = 720 А (үргэлжилсэн), U_max = 700 В, n = 585 эрг/мин, n_max = 2290 эрг/мин, η ≈ 91.5 %.
   Тэжээл — генераторын гипербол U = min(U_max, P_г / I), P_г = 463 · 720 ≈ 333 кВт (нэг моторт).
   E = U − I·ΣR − ΔU_сойз, n = E / cΦ(I_в), M = 9.549·cΦ(I_в)·I − M₀; cΦ — ханалттай: cΦ(I_в) = k·I_в / (I_в + I_k), I_в = β·I.
   ΣR = якорь 13.1 + нэмэлт туйл 8.5 + гол туйл 10.6 = 32.2 мОм; k ба M₀-ийг 463 В / 720 А → 585 эрг/мин, 4.98 кН·м-ээр тааруулна.
   Шүдэрт дамжуулга μ = 75/17 ≈ 4.41 (m = 10, a_w = 468.5 мм), η_ш = 0.975; дугуйн Ø1050 мм. */
const MOT = { Un: 463, In: 720, nn: 585, Pn: 305, nmax: 2290, Rs: 0.0322, dUb: 2, Ik: 450, zp: 17, zg: 75, etaG: 0.975, Dw: 1.05, Umax: 700, Imin: 150, Imax: 1200, Mn: 4980 };
MOT.mu = MOT.zg / MOT.zp; MOT.Pg = MOT.Un * MOT.In;
MOT.kF = (MOT.Un - MOT.In * MOT.Rs - MOT.dUb) / MOT.nn;            // cΦ(I_н), В/(эрг/мин)
MOT.kmax = MOT.kF * (MOT.In + MOT.Ik) / MOT.In;
MOT.M0 = 9.5493 * MOT.kF * MOT.In - MOT.Mn;                         // механик ба соронзон алдагдлын момент, Н·м
const kPhi = (If) => (If <= 0 ? 0 : MOT.kmax * If / (If + MOT.Ik));
const BETAS = [["1", "Бүрэн өдөөлт (100 %)"], ["0.6", "Сулруулах 1-р шат (60 %)"], ["0.36", "Сулруулах 2-р шат (36 %)"]];
// Ажлын цэг: I (А), β, чиглэл dir (±1), сойзны саармагаас хазайлтын нөлөө sh (урагш — урсгал суларч, ухрахад нэмэгдэнэ)
function opPoint(I, beta = 1, dir = 1, sh = 0) {
  I = clamp(fin(I, MOT.In), 1, 2000); beta = clamp(fin(beta, 1), 0.2, 1);
  const U = Math.min(MOT.Umax, MOT.Pg / I), kf = kPhi(beta * I) * (1 - dir * sh);
  const E = U - I * MOT.Rs - MOT.dUb, n = kf > 1e-6 && E > 0 ? E / kf : 0;
  const M = Math.max(0, 9.5493 * kf * I - MOT.M0), F = M * MOT.mu * MOT.etaG / (MOT.Dw / 2);
  const v = Math.PI * MOT.Dw * n / (60 * MOT.mu) * 3.6, P1 = U * I, P2 = M * TAU * n / 60;
  return { I, U, beta, kf, E, n, M, F, v, P1, P2, eta: P1 > 1 ? P2 / P1 : 0 };
}
// Коммутацийн (очлолын) зэрэг 0…1: нэмэлт туйл цуваа тул реактив ЭМХ-ийг гүйдэлтэй пропорциональ нөхнө; хэт ачаалал (нэмэлт туйлын
// ханалт), хүчтэй сулруулсан өдөөлттэй их гүйдэл, n_max-аас дээш эргэлт, угсралтын алдаа (def) нөхөлтийг алдагдуулна (сургалтын загвар)
function sparkOf(o, def = 0) {
  if (!o || o.n <= 0) return 0;
  const k = Math.max(0, o.I / MOT.In - 1.35) * 1.6 + Math.max(0, o.n / MOT.nmax - 1) * 3 + (o.beta < 0.5 ? Math.max(0, o.I / MOT.In - 0.95) * 1.2 : 0) + def;
  return clamp(k, 0, 1);
}
const SPARK_G = (s) => (s < 0.06 ? "1" : s < 0.25 ? "1¼" : s < 0.5 ? "1½" : s < 0.8 ? "2" : "3");
const SPARK_TXT = (s) => (s < 0.06 ? "1 — оч алга" : s < 0.25 ? "1¼ — сойзны ирмэгт сул оч" : s < 0.5 ? "1½ — ихэнх ирмэгт оч (зөвшөөрөгдөх дээд)" : s < 0.8 ? "2 — хүчтэй оч, коллектор харлана" : "3 — тойргийн гал авалцах аюул");

/* ======================= байрлал, хэмжээ (м) ======================= */
const RW = MOT.Dw / 2, AY = 0.705;                               // дугуйн радиус, тэнхлэгийн өндөр (гүйлгэх стенд дээр)
const AW = 0.4685, MDY = 0.05;                                    // төв хоорондын зай a_w (корригированное зацепление), моторын тэнхлэг тэнхлэгээс дээш
const MY = AY + MDY, MZ = -Math.sqrt(AW * AW - MDY * MDY);        // K: моторын тэнхлэг (дэлхийн y, z)
const AXU = -MZ, AXV = -MDY;                                       // дугуйн тэнхлэг моторын локал (u, v)-д
const TY = 0.85;                                                   // T: засварын стенд дээрх моторын тэнхлэгийн өндөр (z = 0)
const GX = 0.585, MEFF = 2 * AW / (MOT.zp + MOT.zg);              // шүдэрт дамжуулгын хавтгай; дүрслэлийн модуль (эхлэлийн тойрог шүргэнэ)
const RA = 0.2465, XC0 = -0.18, XC1 = 0.26, XCUT = 0.04;          // якорийн сердечник Ø493: радиус, урт; хөндлөн зүсэлтийн хавтгай
const XK0 = -0.44, XK1 = -0.305, RK = 0.2, NSEG = 216, NSLOT = 54; // коллектор Ø400: ажлын гадаргуу, ялтас, ховил
const BH_X = [-0.4075, -0.3375];                                   // сойз баригчийн 2 цонхны төв (x)
const BH_TH = [90, 0, 270, 180].map((a) => a * D2R);              // сойз баригч №1…4 (дээд, тэнхлэгийн тал, доод, хамрын тал)
const GAP_M = 0.007, GAP_A = 0.010;                                 // гол ба нэмэлт туйлын агаарын завсар
const MABX = [[-0.462, -0.278], [0.218, 0.402]], CAPX = [[-0.465, -0.275], [0.215, 0.405]]; // МОП: доторлогоо, шапка (x)
const XB = [-0.542, 0.462];                                        // якорийн роликийн холхивч (коллекторын, хөтлөх тал)
// их биеийн хөндлөн огтлол: гадна — бөөрөнхий найман өнцөгт (тэнхлэгийн тал хавтгай + тэнхлэгийн ховил), дотор — нэмэлт туйлын суудал 0.30, гол туйлынх 0.385
const OUT_AP = [0.355, 0.445, 0.40, 0.445, 0.40, 0.445, 0.40, 0.445], GRV = 0.125;
function rOut(th) { let s = 0; for (let k = 0; k < 8; k++) { const c = Math.cos(th - k * Math.PI / 4); if (c > 0) s += Math.pow(c / OUT_AP[k], 26); } return Math.pow(s, -1 / 26); }
function grooveR(th) { const c = Math.cos(th), s = Math.sin(th), p = AXU * c + AXV * s, q = AXU * s - AXV * c; return p > 0 && Math.abs(q) < GRV ? p - Math.sqrt(GRV * GRV - q * q) : Infinity; }
const rFrame = (th, d = 0) => Math.min(rOut(th) + d, grooveR(th));
function rIn(th) { const a = ((th % (Math.PI / 2)) + Math.PI / 2) % (Math.PI / 2), d = Math.min(a, Math.PI / 2 - a) / D2R; return 0.30 + 0.085 * sstep((d - 8) / 22); }
const HATCH = [[68 * D2R, 112 * D2R], [248 * D2R, 292 * D2R]], INLET = [128 * D2R, 162 * D2R], CABLE_TH = 205 * D2R;

/* ======================= геометрийн хэрэгсэл ======================= */
function kit(V) {
  const T = V.THREE, G3 = window.SG3D || {}, hi = V.quality !== "lo";
  const q = (n) => (n <= 8 ? Math.max(3, n) : Math.max(8, Math.round(n * (hi ? 1 : 0.55))));   // зургаан өнцөгт (боолт, гайка) lo-д ч хэвээр
  const mat = (p = [0, 0, 0], r = [0, 0, 0], s = 1) => new T.Matrix4().compose(new T.Vector3(p[0], p[1], p[2]), new T.Quaternion().setFromEuler(new T.Euler(r[0], r[1], r[2])), typeof s === "number" ? new T.Vector3(s, s, s) : new T.Vector3(s[0], s[1], s[2]));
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
  const merge = (gs) => (V.merge ? V.merge(gs) : G3.BufferGeometryUtils.mergeGeometries(gs, false));
  function flip(g) {
    if (g.index) { const a = g.index.array; for (let i = 0; i < a.length; i += 3) { const t = a[i + 1]; a[i + 1] = a[i + 2]; a[i + 2] = t; } g.index.needsUpdate = true; return g; }
    for (const k of Object.keys(g.attributes)) { const at = g.attributes[k], n = at.itemSize, a = at.array; for (let i = 0; i < at.count; i += 3) for (let c = 0; c < n; c++) { const t = a[(i + 1) * n + c]; a[(i + 1) * n + c] = a[(i + 2) * n + c]; a[(i + 2) * n + c] = t; } at.needsUpdate = true; }
    return g;
  }
  // Ижил гадаргуун бүлгийн (хром, металл, будаг, хуванцар, резин) тунгалаг бус материалыг оройн өнгөөр нэгтгэнэ — зурах дуудлага цөөрнө.
  // Орой бүрд зүсэлтийн өнгө (атрибут cc) — нэг зүсэлтийн материал бүх эд ангийн огтлолыг өөрийн өнгөөр (зэс, ган, тусгаарлага…) будна.
  const VC = new Map(), noHook = T.Material.prototype.onBeforeCompile, WHITE = new T.Color(1, 1, 1);
  const CAP_CLS = { chrome: "#c9cfd4", metal: "#b4bcc3", paint: "#a9b3bb", plastic: "#6b5a4c", rubber: "#2a2d31", cast: "#a9b3bb" };
  const clsOf = (m) => { const r = m.roughness, mt = m.metalness; return m.bumpMap ? "cast" : m.isMeshPhysicalMaterial || (mt > 0.25 && mt <= 0.6) ? "paint" : mt > 0.6 ? (r < 0.12 ? "chrome" : "metal") : r < 0.7 ? "plastic" : "rubber"; };
  function vcOf(m) {
    if (!m || !m.isMeshStandardMaterial || m.transparent || m.map || m.userData.keep || m.onBeforeCompile !== noHook || (m.emissive && m.emissive.getHex() !== 0)) return null;
    const cls = clsOf(m), key = cls + "|" + m.side;
    let c = VC.get(key);
    if (!c) {
      c = m.clone(); c.userData = { own: true, vc: true }; c.color.set(0xffffff); c.vertexColors = true;
      const P = { chrome: [0.06, 1], metal: [0.3, 1], paint: [0.42, 0.32], plastic: [0.5, 0], rubber: [0.86, 0] }[cls]; if (P) { c.roughness = P[0]; c.metalness = P[1]; }
      VC.set(key, c);
    }
    return c;
  }
  const CC = new Map();
  const capOf = (m) => { const hex = (m && m.userData && m.userData.cap) || (m && m.isMeshStandardMaterial ? CAP_CLS[clsOf(m)] : "") || "#9aa3aa"; let c = CC.get(hex); if (!c) CC.set(hex, (c = new T.Color(hex))); return c; };
  class Bag {
    constructor() { this.L = new Map(); }
    add(mt, g, m) {
      if (m) g.applyMatrix4(m); if (m && m.determinant() < 0) flip(g);
      const h = prep(g), n = h.attributes.position.count, vc = vcOf(mt), c = vc ? mt.color : WHITE, cc = capOf(mt);
      const a = new Float32Array(n * 3), b = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; b[i * 3] = cc.r; b[i * 3 + 1] = cc.g; b[i * 3 + 2] = cc.b; }
      h.setAttribute("color", new T.BufferAttribute(a, 3)); h.setAttribute("cc", new T.BufferAttribute(b, 3));
      const key = vc || mt; let L = this.L.get(key); if (!L) this.L.set(key, (L = [])); L.push(h); return this;
    }
    get empty() { return this.L.size === 0; }
    bake(parent, o = {}) {
      const out = [];
      for (const [mt, gs] of this.L) {
        const g = gs.length === 1 ? gs[0] : merge(gs); if (gs.length > 1) gs.forEach((x) => x.dispose());
        g.computeBoundingSphere(); g.computeBoundingBox(); const mesh = new T.Mesh(g, mt);
        if (o.name) mesh.name = o.name; if (o.noCap) mesh.userData.noCap = true;
        parent.add(mesh); out.push(mesh);
      }
      this.L.clear(); return out;
    }
  }
  const box = (w, h, d) => new T.BoxGeometry(w, h, d);
  const rbox = (w, h, d, r = 0.01, s = 2) => (G3.RoundedBoxGeometry ? new G3.RoundedBoxGeometry(w, h, d, hi ? s : 1, Math.min(r, w / 2.01, h / 2.01, d / 2.01)) : new T.BoxGeometry(w, h, d));
  const cyl = (rt, rb, h, seg = 24, open = false) => new T.CylinderGeometry(rt, rb, h, q(seg), 1, open);
  const lathe = (pts, seg = 32) => new T.LatheGeometry(pts.map((p) => new T.Vector2(Math.max(0, p[0]), p[1])), q(seg));
  // [r, x] — x тэнхлэгийг тойрсон; хаалттай профайлыг цагийн зүүний эсрэг (гадна тал руу харсан нормаль) болгоно
  const latheX = (pts, seg = 32) => { let a = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i], n = pts[(i + 1) % pts.length]; a += p[0] * n[1] - n[0] * p[1]; } return lathe(a < 0 ? pts.slice().reverse() : pts, seg).rotateZ(-Math.PI / 2); };
  const torus = (R, r, rs = 10, ts = 32, arc = TAU) => new T.TorusGeometry(R, r, q(rs), q(ts), arc);
  const sph = (r, ws = 16, hs = 12) => new T.SphereGeometry(r, q(ws), q(hs));
  const v3 = (a) => new T.Vector3(a[0], a[1], a[2]);
  const tube = (pts, r, seg = 48, rad = 10, closed = false) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(v3), closed, "centripetal"), q(seg), r, q(rad), closed);
  function shape(pts, holes = []) { const s = new T.Shape(pts.map((p) => new T.Vector2(p[0], p[1]))); for (const h of holes) s.holes.push(new T.Path(h.map((p) => new T.Vector2(p[0], p[1])))); return s; }
  const circ = (cx, cy, r, n = 32, a0 = 0, a1 = TAU) => { const o = []; const full = a1 - a0 >= TAU - 1e-6; for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / (full ? n : n - 1); o.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return o; };
  const rrect = (w, h, r, n = 5, cx = 0, cy = 0) => { const o = [], hw = w / 2 - r, hh = h / 2 - r; for (const [qx, qy, a] of [[hw, hh, 0], [-hw, hh, 90], [-hw, -hh, 180], [hw, -hh, 270]]) for (let i = 0; i <= n; i++) { const t = (a + 90 * i / n) * D2R; o.push([cx + qx + r * Math.cos(t), cy + qy + r * Math.sin(t)]); } return o; };
  // shape (u, v) → моторын (z, y), шахалт x тэнхлэгийн дагуу [x0, x1] (эргэлт, тусгал биш)
  const MX = new T.Matrix4().set(0, 0, -1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);
  function exX(sh, x0, x1, bev = 0.003, cs = 12) {
    const bt = Math.min(bev, (x1 - x0) / 4), d = Math.max(1e-4, x1 - x0 - 2 * bt);
    const g = new T.ExtrudeGeometry(sh, { depth: d, bevelEnabled: bt > 0, bevelThickness: bt, bevelSize: bt * 0.8, bevelSegments: hi ? 2 : 1, curveSegments: q(cs) });
    g.applyMatrix4(MX); g.translate(x1 - bt, 0, 0); return g;
  }
  // локал (x, t, r) → моторын (x, y, z): t — шүргэгч, r — радиаль (θ өнцөгт)
  const polar = (th, r0 = 0, x0 = 0) => { const c = Math.cos(th), s = Math.sin(th); return new T.Matrix4().set(1, 0, 0, x0, 0, c, s, r0 * s, 0, -s, c, r0 * c, 0, 0, 0, 1); };
  // shape (x, t)-ийг радиаль чиглэлд [r0, r1] шахна (θ өнцөгт) — ороомог, хавтан
  function exR(sh, th, r0, r1, bev = 0.003, cs = 8) {
    const bt = Math.min(bev, (r1 - r0) / 4), d = Math.max(1e-4, r1 - r0 - 2 * bt);
    const g = new T.ExtrudeGeometry(sh, { depth: d, bevelEnabled: bt > 0, bevelThickness: bt, bevelSize: bt * 0.8, bevelSegments: hi ? 2 : 1, curveSegments: q(cs) });
    g.translate(0, 0, r0 + bt); g.applyMatrix4(polar(th)); return g;
  }
  const pbox = (lx, lt, lr, th, rc, xc, rr = 0) => (rr > 0 ? rbox(lx, lt, lr, rr) : box(lx, lt, lr)).applyMatrix4(polar(th, rc, xc));
  const pcyl = (r, h, th, rc, xc, seg = 12) => cyl(r, r, h, seg).rotateX(Math.PI / 2).applyMatrix4(polar(th, rc, xc)); // радиаль тэнхлэгтэй цилиндр
  // цагираг сектор (u, v): θ0…θ1, гадна fo(θ), дотор fi(θ)
  function sector(a0, a1, fo, fi, n = 24, cu = 0, cv = 0) {
    const o = [];
    for (let i = 0; i <= n; i++) { const t = a0 + (a1 - a0) * i / n, p = pp(t, typeof fo === "function" ? fo(t) : fo); o.push([cu + p[0], cv + p[1]]); }
    for (let i = n; i >= 0; i--) { const t = a0 + (a1 - a0) * i / n, p = pp(t, typeof fi === "function" ? fi(t) : fi); o.push([cu + p[0], cv + p[1]]); }
    return o;
  }
  const ring = (fo, n = 128, cu = 0, cv = 0) => { const o = []; for (let i = 0; i < n; i++) { const t = TAU * i / n, p = pp(t, typeof fo === "function" ? fo(t) : fo); o.push([cu + p[0], cv + p[1]]); } return o; };
  function spring(R, wire, h, coils, seg = 140) {
    const c = new (class extends T.Curve { getPoint(t, o = new T.Vector3()) { const a = t * coils * TAU, e = 0.9 / coils; const y = t < e ? t * 0.35 : t > 1 - e ? 1 - (1 - t) * 0.35 : 0.35 * e + (t - e) * (1 - 0.7 * e) / (1 - 2 * e); return o.set(R * Math.cos(a), y * h, R * Math.sin(a)); } })();
    return new T.TubeGeometry(c, q(seg), wire, q(8), false);
  }
  // хаалттай хоёр тойргийн гүдгэр бүрхүүл (кожухын хөндлөн огтлол), цагийн зүүний эсрэг
  function hull2(c1, r1, c2, r2, n1 = 24, n2 = 72) {
    const dx = c2[0] - c1[0], dy = c2[1] - c1[1], d = Math.hypot(dx, dy), psi = Math.atan2(dy, dx), be = Math.acos(clamp((r1 - r2) / d, -1, 1)), o = [];
    for (let i = 0; i <= n2; i++) { const a = psi - be + 2 * be * i / n2; o.push([c2[0] + r2 * Math.cos(a), c2[1] + r2 * Math.sin(a)]); }
    for (let i = 1; i < n1; i++) { const a = psi + be + (TAU - 2 * be) * i / n1; o.push([c1[0] + r1 * Math.cos(a), c1[1] + r1 * Math.sin(a)]); }
    return o;
  }
  return { T, hi, q, mat, Bag, prep, merge, flip, box, rbox, cyl, lathe, latheX, torus, sph, tube, shape, circ, rrect, exX, exR, polar, pbox, pcyl, sector, ring, spring, hull2, v3 };
}
// Эвольвент шүдтэй дугуйн хөндлөн огтлол (z шүд, модуль m, α = 20°), шүд 0 нь a0 өнцөгт
function gearPts(z, m, a0 = 0, nInv = 5) {
  const r = m * z / 2, ra = r + m, rf = r - 1.25 * m, al = 20 * D2R, rb = r * Math.cos(al), inv = (a) => Math.tan(a) - a, pitch = TAU / z, pts = [];
  const r0 = Math.max(rf, rb), fl = [];
  for (let k = 0; k <= nInv; k++) { const R = r0 + (ra - r0) * k / nInv, aR = Math.acos(Math.min(1, rb / R)); fl.push([R, Math.PI / (2 * z) + inv(al) - inv(aR)]); }
  for (let i = 0; i < z; i++) {
    const c = a0 + i * pitch;
    pts.push(pp(c - pitch / 2, rf));
    if (rb > rf) pts.push(pp(c - fl[0][1], rf));
    for (const [R, ps] of fl) pts.push(pp(c - ps, R));
    for (let k = fl.length - 1; k >= 0; k--) pts.push(pp(c + fl[k][1], fl[k][0]));
    if (rb > rf) pts.push(pp(c + fl[0][1], rf));
  }
  return pts;
}
// Гүдгэр олон өнцөгтийн (цагийн зүүний эсрэг) v ≥ c (up) эсвэл v ≤ c хэсэг — нээлттэй гинж: орох огтлолцлоос гарах хүртэл
function halfChain(poly, c, up) {
  const inside = (p) => (up ? p[1] >= c : p[1] <= c), n = poly.length, out = [];
  let s = -1; for (let i = 0; i < n; i++) if (!inside(poly[i]) && inside(poly[(i + 1) % n])) { s = i; break; }
  if (s < 0) return poly.slice();
  for (let k = 0; k <= n; k++) {
    const a = poly[(s + k) % n], b = poly[(s + k + 1) % n], ia = inside(a), ib = inside(b);
    if (ia) out.push(a);
    if (ia !== ib) { const t = (c - a[1]) / (b[1] - a[1]); out.push([a[0] + (b[0] - a[0]) * t, c]); if (!ib && out.length > 1) break; }
  }
  return out;
}
// Зураасан бүтэц (canvas): сердечникийн ялтас, ороомгийн утас, урсгалын сум
function canvasTex(T, w, h, draw, srgb = true) { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); const t = new T.CanvasTexture(c); if (srgb) t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t; }

/* ======================= материал (userData.cap — зүсэлтийн өнгө) ======================= */
function materials(V) {
  const M = V.M, T = V.THREE;
  const own = (m) => { m.userData.own = true; return m; };
  const cap = (m, hex) => { m.userData.cap = hex; return m; };
  // цахилгаан техникийн гангийн ялтас (сердечник): нарийн хөндлөн зураас
  const lam = canvasTex(T, 16, 128, (c, w, h) => { c.fillStyle = "#9aa3aa"; c.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 4) { c.fillStyle = y % 16 === 0 ? "#6b747b" : "#828b92"; c.fillRect(0, y, w, 1); } });
  lam.repeat.set(1, 3.2);
  // ороомгийн урд хэсгийн (лобовая часть) налуу утаснууд
  const strands = canvasTex(T, 64, 64, (c, w, h) => { c.fillStyle = "#4a2414"; c.fillRect(0, 0, w, h); c.strokeStyle = "#b9673a"; c.lineWidth = 9; for (let i = -2; i < 3; i++) { c.beginPath(); c.moveTo(i * 32, h); c.lineTo(i * 32 + 64, 0); c.stroke(); } c.strokeStyle = "rgba(20,8,2,.55)"; c.lineWidth = 2; for (let i = -2; i < 3; i++) { c.beginPath(); c.moveTo(i * 32 + 16, h); c.lineTo(i * 32 + 80, 0); c.stroke(); } });
  strands.repeat.set(NSLOT, 1);
  return {
    lam, strands,
    frame: cap(M.paint("#34424d", { rough: 0.55, metal: 0.3, clear: 0.12 }), "#aab4bd"),
    shield: cap(M.paint("#3a4853", { rough: 0.5, metal: 0.32, clear: 0.18 }), "#aab4bd"),
    core: cap(own(new T.MeshStandardMaterial({ color: 0xffffff, map: lam, metalness: 0.78, roughness: 0.4 })), "#8ea4ba"),
    endW: cap(own(new T.MeshStandardMaterial({ color: 0xffffff, map: strands, metalness: 0.35, roughness: 0.45 })), "#d88a4e"),
    pole: cap(own(new T.MeshStandardMaterial({ color: 0xffffff, map: lam, metalness: 0.7, roughness: 0.42 })), "#8ea4ba"),
    coilM: cap(M.paint("#7d2f1a", { rough: 0.3, metal: 0.15, clear: 0.7 }), "#d88a4e"),
    copper: cap(M.metal("#c27b48", 0.3), "#d88a4e"), braid: cap(M.metal("#b8743f", 0.55), "#d88a4e"),
    slotC: cap(M.plastic("#3d2416", 0.55), "#d88a4e"), wedge: cap(M.plastic("#7a5530", 0.5), "#b48a52"),
    band: cap(M.plastic("#d9cd98", 0.42), "#efe3b0"),
    comm: cap(M.metal("#c98a55", 0.24), "#e09a5e"), mica: cap(M.plastic("#3b2c20", 0.62), "#6b4a30"),
    steel: cap(M.steel(), "#c3cad0"), shaft: cap(M.metal("#aeb5bb", 0.22), "#d0d6db"), bolt: M.metal("#6c747b", 0.42), dark: M.metal("#4a5056", 0.45),
    brg: cap(M.metal("#ccd2d7", 0.14), "#dfe4e8"), cage: cap(M.metal("#b8933f", 0.35), "#d8b060"), brass: cap(M.metal("#b09050", 0.36), "#d8b060"),
    porcelain: cap(M.plastic("#efebe2", 0.18), "#f4f1ea"), brush: cap(M.plastic("#2b2d31", 0.78), "#4a4d52"),
    spring: M.paint("#3f6fae", { rough: 0.35, metal: 0.45, clear: 0.3 }), springS: M.metal("#5d6870", 0.35),
    gear: cap(M.metal("#a1a9b0", 0.28), "#c7d0d8"), gcase: cap(M.paint("#24292e", { rough: 0.6, metal: 0.26, clear: 0.1 }), "#8f99a2"),
    wheel: cap(M.paint("#2b3036", { rough: 0.55, metal: 0.4, clear: 0.15 }), "#c3cad0"), tread: cap(M.metal("#c4c9ce", 0.2), "#c3cad0"), axle: cap(M.metal("#8f979e", 0.3), "#c3cad0"),
    rubber: M.rubber(), stand: M.paint("#c9a227", { rough: 0.5, metal: 0.3, clear: 0.2 }), standD: M.paint("#3b4148", { rough: 0.6, metal: 0.3, clear: 0.1 }),
    bronze: cap(M.metal("#b5874a", 0.34), "#d0a050"), babbit: cap(M.metal("#c9ccd0", 0.3), "#e6e8ec"), felt: cap(M.plastic("#8a7a62", 0.9), "#b8a888"),
    card: cap(M.plastic("#a97f4c", 0.88), "#c9a06a"),
    red: M.plastic("#c62828", 0.4), yellow: M.plastic("#e0b020", 0.4), blue: M.plastic("#1e63c0", 0.4), white: M.plastic("#e8eaec", 0.35),
    plate: M.metal("#c9ced3", 0.25),
    oil: cap(own(new T.MeshStandardMaterial({ color: "#b07818", roughness: 0.15, metalness: 0, transparent: true, opacity: 0.72, depthWrite: false })), "#b07818"),
  };
}

/* ======================= эд ангиуд (моторын локал координатаар, B — Bag) ======================= */
// Остов (их бие): цутгамал ган — соронзон хэлхээний ярмо; тэнхлэгийн ховил, коллекторын камер (люк, агаар оруулах нүх), МОП-ийн суудал, хамар, рым
function buildFrame(K, MT, B) {
  const n = K.hi ? 240 : 132, oct = K.ring(rFrame, n), inn = K.ring(rIn, n);
  // хүзүү (холхивчийн бамбай суух нүх Ø670)
  for (const [x0, x1] of [[-0.50, -0.46], [0.38, 0.42]]) B.add(MT.frame, K.exX(K.shape(oct, [K.circ(0, 0, 0.335, 72)]), x0, x1, 0.004));
  // коллекторын камер: люкийн (дээд, доод) ба агаар оруулах нүхний завсартай
  const gaps = [HATCH[0], INLET, HATCH[1]].map((g) => g.slice()).sort((a, b) => a[0] - b[0]);
  for (let i = 0; i < gaps.length; i++) {
    const a0 = gaps[i][1], a1 = i + 1 < gaps.length ? gaps[i + 1][0] : gaps[0][0] + TAU;
    B.add(MT.frame, K.exX(K.shape(K.sector(a0, a1, rFrame, rIn, Math.max(8, Math.round((a1 - a0) / TAU * n)))), -0.46, -0.27, 0.003));
  }
  // үндсэн хэсэг (туйлуудын бүс)
  B.add(MT.frame, K.exX(K.shape(oct, [inn]), -0.27, 0.38, 0.004));
  // цутгамал бүс (ирмэг)
  const rib = (x0, x1, d) => B.add(MT.frame, K.exX(K.shape(K.ring((t) => rFrame(t, d), n), [K.ring((t) => rFrame(t) - 0.02, n)]), x0, x1, 0.003));
  rib(-0.505, -0.485, 0.014); rib(-0.285, -0.262, 0.01); rib(0.405, 0.425, 0.014);
  // люк ба агаарын нүхний хүрээ
  for (const [g, h] of [[HATCH[0], 0.012], [HATCH[1], 0.012], [INLET, 0.02]]) {
    const fo = (t) => rOut(t) + h, fi = (t) => rOut(t) - 0.012;
    B.add(MT.frame, K.exX(K.shape(K.sector(g[0] - 4 * D2R, g[0], fo, fi, 4)), -0.465, -0.265, 0.002));
    B.add(MT.frame, K.exX(K.shape(K.sector(g[1], g[1] + 4 * D2R, fo, fi, 4)), -0.465, -0.265, 0.002));
    for (const [x0, x1] of [[-0.465, -0.448], [-0.282, -0.265]]) B.add(MT.frame, K.exX(K.shape(K.sector(g[0], g[1], fo, fi, 16)), x0, x1, 0.002));
  }
  // МОП-ийн суудал (2): тэнхлэгийг тойрсон хагас цагираг (остовын тал) + шапка бэхлэх тавцан
  const boss = [[AXU, AXV + 0.119], [AXU, AXV + 0.215], [AXU - 0.06, AXV + 0.215], [AXU - 0.06, AXV + 0.159]];
  for (let i = 0; i <= 20; i++) { const a = (110.7 + (249.3 - 110.7) * i / 20) * D2R; boss.push([AXU + 0.17 * Math.cos(a), AXV + 0.17 * Math.sin(a)]); }
  boss.push([AXU - 0.06, AXV - 0.159], [AXU - 0.06, AXV - 0.215], [AXU, AXV - 0.215], [AXU, AXV - 0.119]);
  for (let i = 0; i <= 20; i++) { const a = (270 - 180 * i / 20) * D2R; boss.push([AXU + 0.119 * Math.cos(a), AXV + 0.119 * Math.sin(a)]); }
  for (const [x0, x1] of CAPX) B.add(MT.frame, K.exX(K.shape(boss), x0, x1, 0.004));
  // кожух бэхлэх чих (2)
  for (const v of [0.2, -0.26]) B.add(MT.frame, K.rbox(0.13, 0.05, 0.06, 0.01), K.mat([0.44, v, 0.33]));
  // хамар (дүүжлүүрийн чих) ба хамгаалалтын тулгуур
  B.add(MT.frame, K.rbox(0.32, 0.13, 0.22, 0.03, 3), K.mat([0.04, 0, -0.47]));
  B.add(MT.frame, K.rbox(0.22, 0.06, 0.12, 0.02), K.mat([0.04, -0.17, -0.44]));
  for (const s of [-1, 1]) B.add(MT.frame, K.rbox(0.03, 0.2, 0.14, 0.01), K.mat([0.04 + s * 0.13, -0.05, -0.44]));
  // өргөх рым (2)
  for (const x of [-0.18, 0.24]) { B.add(MT.steel, K.torus(0.034, 0.012, 10, 28), K.mat([x, 0.448, -0.02])); B.add(MT.frame, K.rbox(0.08, 0.03, 0.06, 0.008), K.mat([x, 0.405, -0.02])); }
  // туйлын боолтын толгой: гол туйл (диагональ), нэмэлт туйл (хавтгай)
  const hex = K.cyl(0.019, 0.019, 0.016, 6), rx = new K.T.Matrix4().makeRotationX(Math.PI / 2);
  for (let k = 0; k < 4; k++) {
    const th = Math.PI / 4 + k * Math.PI / 2, ti = k * Math.PI / 2;
    for (const x of [-0.06, 0.14]) B.add(MT.bolt, hex.clone(), K.polar(th, rOut(th) + 0.006, x).multiply(rx));
    if (k !== 0) for (const x of [-0.04, 0.12]) B.add(MT.bolt, hex.clone().scale(0.8, 1, 0.8), K.polar(ti, rOut(ti) + 0.006, x).multiply(rx));
  }
  hex.dispose();
  // кабелийн гаргалгааны хайрцаг (4 резин втулка) ба гаргалгааны кабель (өнгөт тэмдэглэгээ), бэхлэх скоба
  B.add(MT.frame, K.pbox(0.17, 0.13, 0.05, CABLE_TH, rOut(CABLE_TH) + 0.012, -0.365, 0.012));
  for (let i = 0; i < 4; i++) {
    B.add(MT.rubber, K.pcyl(0.024, 0.03, CABLE_TH, rOut(CABLE_TH) + 0.045, -0.42 + i * 0.036, 16));
    const p0 = pp(CABLE_TH, rOut(CABLE_TH) + 0.06), p1 = pp(CABLE_TH, rOut(CABLE_TH) + 0.13), x0 = -0.42 + i * 0.036, xe = -0.2 + i * 0.045;
    const P = [[x0, p0[1], p0[0]], [x0, p1[1], p1[0]], [x0 + 0.04, -0.12, -0.53], [(x0 + xe) / 2, 0.1, -0.5], [xe, 0.27, -0.455], [xe, 0.36, -0.44]];
    B.add(MT.rubber, K.tube(P, 0.016, 48, 10));
    B.add(MT[["red", "red", "blue", "blue"][i]], K.cyl(0.019, 0.019, 0.04, 14), K.mat([xe, 0.35, -0.44]));
    B.add(MT.copper, K.rbox(0.03, 0.05, 0.008, 0.003), K.mat([xe, 0.39, -0.44]));
  }
  B.add(MT.steel, K.rbox(0.22, 0.02, 0.15, 0.006), K.mat([-0.13, 0.27, -0.41]));
  // агааржуулалтын патрубок (агаар оруулах нүхэн дээрх бүрээс ба хоолойн эхлэл)
  { const tc = (INLET[0] + INLET[1]) / 2, rc = rOut(tc) + 0.02, p0 = pp(tc, rc + 0.03), x = -0.365;
    B.add(MT.frame, K.pbox(0.2, 0.27, 0.05, tc, rc + 0.025, x, 0.012));
    B.add(MT.frame, K.tube([[x, p0[1], p0[0]], [x, 0.4, -0.41], [x, 0.5, -0.4]], 0.085, 24, 20));
    B.add(MT.frame, K.cyl(0.12, 0.12, 0.02, 32), K.mat([x, 0.5, -0.4])); }
  // хаягийн хавтан
  B.add(MT.plate, K.pbox(0.16, 0.09, 0.004, 135 * D2R, rOut(135 * D2R) + 0.002, 0.14, 0.002));
}
// Ороомог хоорондын цуваа холболт (зэс кабель, коллекторын талд) — «conn» ажилбарын үзэгдэх хэсэг
function buildConn(K, MT, B) {
  const arc = (a0, a1, r, x) => { const o = []; for (let i = 0; i <= 8; i++) { const p = pp(a0 + (a1 - a0) * i / 8, r); o.push([x, p[1], p[0]]); } return o; };
  for (let k = 0; k < 3; k++) B.add(MT.copper, K.tube(arc(Math.PI / 4 + k * Math.PI / 2 + 0.25, Math.PI / 4 + (k + 1) * Math.PI / 2 - 0.25, 0.29, -0.232), 0.007, 24, 8));
  for (let k = 0; k < 4; k++) B.add(MT.copper, K.tube(arc(k * Math.PI / 2 + 0.12, k * Math.PI / 2 + 0.55, 0.283, -0.215), 0.005, 16, 6));
}
// Гол туйл (k: 45°, 135°, 225°, 315°): ялтсан сердечник, туйлын хошуу (агаарын завсар 7 мм), цуваа өдөөлтийн ороомог (зэс тууз, лакдсан)
function buildMainPole(K, MT, B, k) {
  const th = Math.PI / 4 + k * Math.PI / 2, coil = K.shape(K.rrect(0.53, 0.22, 0.05, 4, 0.04), [K.rrect(0.43, 0.152, 0.012, 3, 0.04)]);
  B.add(MT.pole, K.exX(K.shape(K.sector(th - 31 * D2R, th + 31 * D2R, 0.272, RA + GAP_M, 24)), XC0 + 0.01, XC1 - 0.01, 0.002));
  B.add(MT.pole, K.pbox(0.42, 0.15, 0.116, th, 0.327, 0.04));
  B.add(MT.coilM, K.exR(coil, th, 0.282, 0.35, 0.006));
  B.add(MT.copper, K.pbox(0.05, 0.03, 0.008, th, 0.346, -0.245));
  B.add(MT.plate, K.pbox(0.03, 0.02, 0.002, th, 0.351, 0.2));       // туйлын дугаарын хавтан (байранд нь буцаана)
}
// Нэмэлт туйл (k: 0°, 90°, 180°, 270° — геометр саармаг дээр): нарийн сердечник, соронзон бус жийргэвч, зэс туузан ороомог (6 ороодос)
function buildComPole(K, MT, B, k) {
  const th = k * Math.PI / 2, turn = K.shape(K.rrect(0.44, 0.088, 0.03, 4, 0.04), [K.rrect(0.395, 0.044, 0.012, 3, 0.04)]);
  B.add(MT.pole, K.pbox(0.38, 0.052, 0.009, th, RA + GAP_A + 0.0045, 0.04, 0.002));
  B.add(MT.pole, K.pbox(0.36, 0.034, 0.036, th, 0.278, 0.04));
  B.add(MT.brass, K.pbox(0.36, 0.05, 0.003, th, 0.2975, 0.04));
  for (let i = 0; i < 6; i++) B.add(MT.copper, K.exR(turn, th, 0.2665 + i * 0.0049, 0.2665 + i * 0.0049 + 0.0041, 0.0012));
  B.add(MT.copper, K.pbox(0.04, 0.02, 0.006, th, 0.292, -0.2));
}
// Якорь: гол (конус 1:10), ялтсан сердечник Ø493 (54 ховил, агааржуулалтын суваг), ховил дахь ороомог ба шаантаг, урд хэсэг ба шилэн бандаж,
// коллектор Ø400 (216 зэс ялтас, микант, «петушки»), холхивчийн дотор цагираг
function buildArmature(K, MT, B) {
  B.add(MT.shaft, K.latheX([[0, -0.62], [0.054, -0.62], [0.06, -0.614], [0.06, -0.585], [0.07, -0.582], [0.07, -0.512], [0.08, -0.508], [0.08, -0.47], [0.085, -0.465],
    [0.085, 0.42], [0.08, 0.425], [0.08, 0.428], [0.07, 0.432], [0.07, 0.492], [0.0655, 0.5], [0.058, 0.648], [0.045, 0.652], [0.045, 0.69], [0.04, 0.695], [0, 0.695]], 40));
  B.add(MT.steel, K.latheX([[0.085, -0.3], [0.112, -0.3], [0.112, 0.3], [0.085, 0.3], [0.085, -0.3]], 48));
  const out = [], ws = 0.0124, rb = RA - 0.046, dt = Math.asin(ws / 2 / RA);
  for (let i = 0; i < NSLOT; i++) {
    const c = i * TAU / NSLOT, er = [Math.cos(c), Math.sin(c)], et = [-Math.sin(c), Math.cos(c)], rt = Math.sqrt(RA * RA - ws * ws / 4);
    const P = (r, t) => [er[0] * r + et[0] * t, er[1] * r + et[1] * t];
    out.push(P(rt, -ws / 2), P(rb, -ws / 2), P(rb, ws / 2), P(rt, ws / 2));
    const a0 = c + dt, a1 = c + TAU / NSLOT - dt;
    for (let k = 1; k <= 2; k++) out.push(pp(a0 + (a1 - a0) * k / 3, RA));
  }
  const holes = [K.circ(0, 0, 0.112, 48).reverse()];
  for (let i = 0; i < 18; i++) { const a = (i + 0.5) * TAU / 18; holes.push(K.circ(0.158 * Math.cos(a), 0.158 * Math.sin(a), 0.0135, 14).reverse()); }
  B.add(MT.core, K.exX(K.shape(out, holes), XC0, XC1, 0.0015, 4));
  for (const [x0, x1] of [[XC0 - 0.024, XC0], [XC1, XC1 + 0.024]]) B.add(MT.steel, K.latheX([[0.112, x0], [0.198, x0], [0.198, x1], [0.112, x1], [0.112, x0]], 48));
  for (let i = 0; i < NSLOT; i++) {
    const th = i * TAU / NSLOT;
    B.add(MT.slotC, K.pbox(XC1 - XC0 + 0.03, 0.0112, 0.0196, th, RA - 0.0352, (XC0 + XC1) / 2));
    B.add(MT.slotC, K.pbox(XC1 - XC0 + 0.03, 0.0112, 0.0196, th, RA - 0.0138, (XC0 + XC1) / 2));
    B.add(MT.wedge, K.pbox(XC1 - XC0, 0.0124, 0.0034, th, RA - 0.0019, (XC0 + XC1) / 2));
  }
  B.add(MT.endW, K.latheX([[0.2005, XC1 + 0.002], [0.2445, XC1 + 0.002], [0.2445, 0.33], [0.238, 0.356], [0.222, 0.37], [0.19, 0.372], [0.174, 0.36], [0.171, 0.3], [0.184, 0.276], [0.2005, XC1 + 0.002]], 72));
  B.add(MT.endW, K.latheX([[0.2005, XC0 - 0.002], [0.185, -0.19], [0.174, -0.22], [0.19, -0.256], [0.215, -0.272], [0.236, -0.272], [0.24, -0.262], [0.2445, -0.236], [0.2445, XC0 - 0.002], [0.2005, XC0 - 0.002]], 72));
  for (const [x0, x1] of [[0.288, 0.31], [0.322, 0.344], [-0.214, -0.194], [-0.252, -0.232]]) B.add(MT.band, K.latheX([[0.2440, x0], [0.2492, x0 + 0.002], [0.2492, x1 - 0.002], [0.2440, x1], [0.2440, x0]], 72));
  // коллектор: микант суурь (ховилын гүн 1.3 мм), 216 ялтас, «петушки», нажимной конус ба гайка
  B.add(MT.mica, K.latheX([[0.12, XK0], [RK - 0.0013, XK0], [RK - 0.0013, XK1 + 0.004], [0.12, XK1 + 0.004], [0.12, XK0]], 96));
  const segs = [], ris = [], seg = K.box(XK1 - XK0, 0.005, 0.019), riser = K.box(0.03, 0.0038, 0.033);
  for (let i = 0; i < NSEG; i++) { const th = (i + 0.5) * TAU / NSEG; segs.push(K.prep(seg.clone().applyMatrix4(K.polar(th, RK - 0.0095, (XK0 + XK1) / 2)))); ris.push(K.prep(riser.clone().applyMatrix4(K.polar(th, RK + 0.0145, XK1 + 0.013)))); }
  seg.dispose(); riser.dispose();
  B.add(MT.comm, K.merge(segs)); B.add(MT.comm, K.merge(ris)); segs.forEach((g) => g.dispose()); ris.forEach((g) => g.dispose());
  B.add(MT.steel, K.latheX([[0.085, XK0 - 0.032], [0.15, XK0 - 0.032], [0.19, XK0 - 0.012], [0.19, XK0], [0.085, XK0], [0.085, XK0 - 0.032]], 64));
  B.add(MT.dark, K.latheX([[0.093, XK0 - 0.046], [0.125, XK0 - 0.046], [0.125, XK0 - 0.032], [0.093, XK0 - 0.032], [0.093, XK0 - 0.046]], 6));
  for (const x0 of XB) B.add(MT.brg, K.latheX([[0.07, x0 - 0.025], [0.088, x0 - 0.025], [0.088, x0 + 0.025], [0.07, x0 + 0.025], [0.07, x0 - 0.025]], 48));
}
// Роликийн холхивчийн гадна цагираг, 16 цилиндр ролик, гуулин сепаратор (бамбайд шахагдсан) — x0 төв
function buildBearingOuter(K, MT, B, x0) {
  const h = 0.025;
  B.add(MT.brg, K.latheX([[0.106, x0 - h], [0.125, x0 - h], [0.125, x0 + h], [0.106, x0 + h], [0.106, x0 + h - 0.006], [0.104, x0 + h - 0.008], [0.104, x0 - h + 0.008], [0.106, x0 - h + 0.006], [0.106, x0 - h]], 64));
  const rl = [], one = K.cyl(0.0085, 0.0085, 0.034, 14).rotateZ(-Math.PI / 2);
  for (let i = 0; i < 16; i++) { const p = pp(i * TAU / 16, 0.0965); rl.push(K.prep(one.clone().translate(x0, p[1], p[0]))); }
  one.dispose(); B.add(MT.brg, K.merge(rl)); rl.forEach((g) => g.dispose());
  for (const s of [-1, 1]) B.add(MT.cage, K.latheX([[0.09, x0 + s * 0.019], [0.103, x0 + s * 0.019], [0.103, x0 + s * 0.023], [0.09, x0 + s * 0.023], [0.09, x0 + s * 0.019]], 48));
}
// хөтлөх талыг коллекторын талын тусгалаар: x' = −x − 0.08
const mirrorD = (K) => new K.T.Matrix4().makeScale(-1, 1, 1).premultiply(new K.T.Matrix4().makeTranslation(-0.08, 0, 0));
// Холхивчийн бамбай (подшипниковый щит): заточка Ø670, фланц, хүнхэр бие + хавирга, холхивчийн үүр (s = −1 коллекторын, +1 хөтлөх тал)
function buildShield(K, MT, B, s) {
  const m = s < 0 ? null : mirrorD(K), add = (mt, g) => B.add(mt, g, m ? m.clone() : undefined);
  add(MT.shield, K.latheX([[0.125, -0.505], [0.16, -0.505], [0.305, -0.465], [0.335, -0.465], [0.335, -0.5], [0.37, -0.5], [0.37, -0.52], [0.3, -0.525], [0.175, -0.555], [0.165, -0.575], [0.125, -0.575], [0.125, -0.505]], 72));
  for (let i = 0; i < 8; i++) { const th = (i + 0.5) * TAU / 8; add(MT.shield, K.box(0.03, 0.014, 0.135).rotateY(0.235).applyMatrix4(K.polar(th, 0.245, -0.545))); }
  const hex = K.cyl(0.014, 0.014, 0.012, 6).rotateZ(-Math.PI / 2);
  for (let i = 0; i < 12; i++) { const p = pp((i + 0.5) * TAU / 12, 0.353); add(MT.bolt, hex.clone().translate(-0.526, p[1], p[0])); }
  hex.dispose();
  add(MT.brass, K.pcyl(0.008, 0.035, Math.PI / 2, 0.175, -0.54, 8));
  add(MT.red, K.pcyl(0.01, 0.01, Math.PI / 2, 0.195, -0.54, 10));
  if (s > 0) for (const th of [100, 180, 260]) {
    add(MT.dark, K.box(0.012, 0.11, 0.1).rotateY(0.235).applyMatrix4(K.polar(th * D2R, 0.25, -0.546)));
    for (let k = 0; k < 4; k++) add(MT.shield, K.box(0.02, 0.12, 0.008).rotateY(0.235).applyMatrix4(K.polar(th * D2R, 0.215 + k * 0.024, -0.556 + k * 0.006)));
  }
  buildBearingOuter(K, MT, B, s < 0 ? XB[0] : XB[1]);
}
// Холхивчийн таг (крышка): лабиринттай диск, 6 боолт
function buildBearingCap(K, MT, B, s) {
  const m = s < 0 ? null : mirrorD(K), add = (mt, g) => B.add(mt, g, m ? m.clone() : undefined);
  add(MT.shield, K.latheX([[0.064, -0.598], [0.162, -0.598], [0.168, -0.592], [0.168, -0.575], [0.08, -0.575], [0.08, -0.584], [0.064, -0.584], [0.064, -0.598]], 64));
  const hex = K.cyl(0.011, 0.011, 0.01, 6).rotateZ(-Math.PI / 2);
  for (let i = 0; i < 6; i++) { const p = pp(i * TAU / 6 + 0.3, 0.135); add(MT.bolt, hex.clone().translate(-0.603, p[1], p[0])); }
  hex.dispose();
}
// Сойз баригч (θ өнцөгт): гуулин их бие (2 цонх, коллектороос 3 мм), даралтын хуруу ба пүрш, кронштейн, шаазан изолятор, гаргалгаа
function buildBrushHolder(K, MT, B, th) {
  const P = (g) => g.applyMatrix4(K.polar(th)), r0 = RK + 0.003, rc = r0 + 0.0225, x0 = BH_X[0] - 0.0282, x1 = BH_X[1] + 0.0282, xc = (x0 + x1) / 2;
  const add = (mt, lx, lt, lr, x, t, r, rr = 0) => B.add(mt, P((rr ? K.rbox(lx, lt, lr, rr) : K.box(lx, lt, lr)).translate(x, t, r)));
  for (const t of [-0.0131, 0.0131]) add(MT.brass, x1 - x0, 0.006, 0.045, xc, t, rc, 0.002);
  for (const x of [x0 + 0.004, (BH_X[0] + BH_X[1]) / 2, x1 - 0.004]) add(MT.brass, 0.008, 0.032, 0.045, x, 0, rc, 0.002);
  add(MT.brass, x1 - x0, 0.012, 0.016, xc, 0.024, r0 + 0.05, 0.004);
  for (const x of BH_X) {
    add(MT.steel, 0.03, 0.022, 0.005, x, 0.004, RK + 0.054, 0.002);
    B.add(MT.springS, P(K.spring(0.008, 0.0016, 0.026, 5, 60).rotateZ(Math.PI / 2).translate(x + 0.013, 0.02, r0 + 0.062)));
  }
  add(MT.brass, 0.03, 0.05, 0.03, -0.318, 0, r0 + 0.06, 0.004);
  add(MT.steel, 0.08, 0.05, 0.012, -0.282, 0, r0 + 0.074, 0.003);
  for (const x of [-0.297, -0.265]) { B.add(MT.porcelain, P(K.cyl(0.011, 0.011, 0.016, 16).rotateX(Math.PI / 2).translate(x, 0, r0 + 0.088))); B.add(MT.bolt, P(K.cyl(0.006, 0.006, 0.01, 6).rotateX(Math.PI / 2).translate(x, 0, r0 + 0.069))); }
  B.add(MT.copper, P(K.tube([[-0.435, -0.02, r0 + 0.05], [-0.445, -0.03, r0 + 0.068], [-0.36, -0.04, r0 + 0.075], [-0.3, -0.03, r0 + 0.08]], 0.004, 16, 6)));
}
// Сойзны багц (θ өнцөгт): 2 цонхонд хуваагдсан электрографит сойз 2×(10×40)×60 мм (h — одоогийн өндөр), шунт ба үзүүр
function buildBrushes(K, MT, B, th, h = 0.048) {
  const P = (g) => g.applyMatrix4(K.polar(th));
  for (const x of BH_X) {
    for (const t of [-0.00505, 0.00505]) B.add(MT.brush, P(K.rbox(0.040, 0.0098, h, 0.0012).translate(x, t, RK + h / 2 + 0.0003)));
    for (const t of [-0.004, 0.004]) B.add(MT.braid, P(K.tube([[x - 0.01, t, RK + h], [x - 0.018, t - 0.008, RK + h + 0.012], [x - 0.026, -0.018, RK + 0.056], [x - 0.026, -0.02, RK + 0.051]], 0.0022, 14, 6)));
    B.add(MT.bolt, P(K.cyl(0.004, 0.004, 0.006, 6).rotateX(Math.PI / 2).translate(x - 0.026, -0.02, RK + 0.05)));
  }
}
// Коллекторын люкийн таг (дээд/доод): нугалсан ган хавтан, резин жийргэвч, түгжээ
function buildHatch(K, MT, B, g) {
  const fo = (t) => rOut(t) + 0.024, fi = (t) => rOut(t) + 0.014;
  B.add(MT.frame, K.exX(K.shape(K.sector(g[0] - 3 * D2R, g[1] + 3 * D2R, fo, fi, 18)), -0.468, -0.262, 0.003));
  B.add(MT.rubber, K.exX(K.shape(K.sector(g[0] - 2.5 * D2R, g[1] + 2.5 * D2R, (t) => rOut(t) + 0.0142, (t) => rOut(t) + 0.0122, 18)), -0.466, -0.264, 0.001));
  const tc = (g[0] + g[1]) / 2, rc = rOut(tc) + 0.024;
  B.add(MT.steel, K.pcyl(0.022, 0.014, tc, rc + 0.007, -0.365, 20));
  B.add(MT.steel, K.pbox(0.012, 0.07, 0.012, tc, rc + 0.02, -0.365, 0.004));
  for (const x of [-0.45, -0.28]) B.add(MT.dark, K.pcyl(0.009, 0.01, tc + (x < -0.36 ? 1 : -1) * 0.07, rOut(tc) + 0.03, x, 10));
}
// Хөтлөх араа (шестерня) z = 17: конус нүх 1:10; гайка ба түгжих шайб (nut) тусдаа
function buildPinion(K, MT, B) {
  const a0 = Math.atan2(AXV, AXU);
  B.add(MT.gear, K.exX(K.shape(gearPts(MOT.zp, MEFF, a0), [K.circ(0, 0, 0.063, 40).reverse()]), 0.52, GX + 0.063, 0.002, 4));
}
function buildNut(K, MT, B) {
  B.add(MT.steel, K.latheX([[0.045, 0.652], [0.074, 0.652], [0.074, 0.676], [0.045, 0.676], [0.045, 0.652]], 6));
  B.add(MT.dark, K.latheX([[0.045, 0.648], [0.08, 0.648], [0.08, 0.652], [0.045, 0.652], [0.045, 0.648]], 32));
}
// Хөтлөгдөх араа z = 75 (дугуйн хосын тэнхлэгт халуунаар суулгасан) — тэнхлэгийн локал координатаар (төв — тэнхлэг)
function buildGear(K, MT, B) {
  const a0 = Math.PI + Math.atan2(AXV, AXU) + Math.PI / MOT.zg;
  B.add(MT.gear, K.exX(K.shape(gearPts(MOT.zg, MEFF, a0, 4), [K.circ(0, 0, 0.335, 96).reverse()]), GX - 0.06, GX + 0.06, 0.002, 4));
  const web = [K.circ(0, 0, 0.165, 48).reverse()];
  for (let i = 0; i < 6; i++) { const a = (i + 0.5) * TAU / 6; web.push(K.circ(0.25 * Math.cos(a), 0.25 * Math.sin(a), 0.042, 24).reverse()); }
  B.add(MT.gear, K.exX(K.shape(K.circ(0, 0, 0.34, 96), web), GX - 0.032, GX + 0.032, 0.003));
  B.add(MT.gear, K.latheX([[0.117, GX - 0.075], [0.165, GX - 0.075], [0.175, GX - 0.06], [0.175, GX + 0.06], [0.165, GX + 0.075], [0.117, GX + 0.075], [0.117, GX - 0.075]], 56));
}
// Дугуйн хос: тэнхлэг (буксын хүзүүвч, дугуйн суудал, МОП-ийн хүзүүвч Ø201), 2 дугуй Ø1050 (дайралтын гадаргуу, нуруу), тэнцвэрийн нүхтэй диск
function buildWheelset(K, MT, B) {
  const T = K.T;
  B.add(MT.axle, K.latheX([[0, -1.1], [0.072, -1.1], [0.085, -1.088], [0.085, -0.93], [0.1, -0.915], [0.117, -0.905], [0.117, -0.7], [0.105, -0.69], [0.105, -0.475], [0.1005, -0.47], [0.1005, -0.27],
    [0.105, -0.265], [0.105, 0.205], [0.1005, 0.21], [0.1005, 0.41], [0.105, 0.415], [0.105, 0.51], [0.117, 0.515], [0.117, 0.905], [0.1, 0.915], [0.085, 0.93], [0.085, 1.088], [0.072, 1.1], [0, 1.1]], 48));
  for (const s of [-1, 1]) {
    const m = s < 0 ? new T.Matrix4().makeScale(-1, 1, 1) : null, add = (mt, g) => B.add(mt, g, m ? m.clone() : undefined);
    add(MT.tread, K.latheX([[0.455, 0.86], [0.51, 0.86], [0.516, 0.854], [0.5205, 0.83], [0.525, 0.79], [0.527, 0.756], [0.533, 0.741], [0.546, 0.731], [0.554, 0.725], [0.553, 0.72], [0.47, 0.72], [0.455, 0.73], [0.455, 0.86]], 96));
    add(MT.wheel, K.latheX([[0.116, 0.7], [0.116, 0.905], [0.185, 0.905], [0.196, 0.893], [0.205, 0.84], [0.215, 0.822], [0.215, 0.79], [0.205, 0.76], [0.19, 0.712], [0.16, 0.7], [0.116, 0.7]], 64));
    add(MT.wheel, K.latheX([[0.44, 0.735], [0.458, 0.735], [0.458, 0.85], [0.44, 0.84], [0.42, 0.805], [0.42, 0.765], [0.44, 0.735]], 96));
    const web = [K.circ(0, 0, 0.212, 48).reverse()];
    for (let i = 0; i < 6; i++) { const a = (i + 0.5) * TAU / 6; web.push(K.circ(0.315 * Math.cos(a), 0.315 * Math.sin(a), 0.05, 24).reverse()); }
    add(MT.wheel, K.exX(K.shape(K.circ(0, 0, 0.425, 96), web), 0.77, 0.8, 0.004));
    add(MT.white, K.box(0.004, 0.014, 0.09).translate(0.8615, 0, 0.47));
    add(MT.red, K.box(0.004, 0.014, 0.04).translate(0.8615, 0, 0.2));
    add(MT.steel, K.latheX([[0, 1.1], [0.07, 1.1], [0.07, 1.12], [0, 1.12]], 6));
  }
}
// МОП-ийн доторлогоо (вкладыш): хүрэл бүрхүүл, баббит давхарга, бурт — тэнхлэгийн төвд; cap = шапкийн тал (польстерийн цонхтой)
function buildLiner(K, MT, B, side, cap) {
  const [x0, x1] = MABX[side], R0 = 0.1012, R1 = 0.1037, R2 = 0.119, S = (a0, a1, ro, ri, n) => K.shape(K.sector(a0 * D2R, a1 * D2R, ro, ri, n, AXU, AXV));
  const arcs = cap ? [[-90, -22], [22, 90]] : [[90, 270]];
  for (const [a0, a1] of arcs) { const n = Math.round((a1 - a0) / 8); B.add(MT.bronze, K.exX(S(a0, a1, R2, R1, n), x0, x1, 0.002)); B.add(MT.babbit, K.exX(S(a0, a1, R1, R0, n), x0, x1, 0.001)); }
  if (cap) for (const [xa, xb] of [[x0, x0 + 0.03], [x1 - 0.03, x1]]) B.add(MT.bronze, K.exX(S(-22, 22, R2, R0, 6), xa, xb, 0.001));
  const [b0, b1] = cap ? [-90, 90] : [90, 270];
  for (const x of [x0 - 0.006, x1 + 0.006]) B.add(MT.bronze, K.exX(S(b0, b1, 0.142, R0, 18), x - 0.006, x + 0.006, 0.002));
}
// МОП-ийн шапка (side 0 — №1 коллекторын тал, 1 — №2 хөтлөх тал): тэнхлэгийн гадна хагас (польстерийн цонхтой), тосны камер, таг, 4×М36
function buildCap(K, MT, B, side) {
  const [x0, x1] = CAPX[side], xm = (x0 + x1) / 2, half = (sg) => {
    const o = [[AXU, AXV + sg * 0.119], [AXU, AXV + sg * 0.215], [AXU + 0.06, AXV + sg * 0.215], [AXU + 0.06, AXV + sg * 0.159]];
    for (let i = 0; i <= 12; i++) { const a = (69.3 - 49.3 * i / 12) * D2R; o.push([AXU + 0.17 * Math.cos(a), AXV + sg * 0.17 * Math.sin(a)]); }
    for (let i = 0; i <= 12; i++) { const a = (20 + 70 * i / 12) * D2R; o.push([AXU + 0.119 * Math.cos(a), AXV + sg * 0.119 * Math.sin(a)]); }
    return K.shape(o);
  };
  for (const sg of [1, -1]) B.add(MT.frame, K.exX(half(sg), x0, x1, 0.004));
  for (const [xa, xb] of [[x0, x0 + 0.03], [x1 - 0.03, x1]]) B.add(MT.frame, K.exX(K.shape(K.sector(-21 * D2R, 21 * D2R, 0.17, 0.119, 6, AXU, AXV)), xa, xb, 0.002));
  // тосны камер (хөндий): ёроол, гадна хана, хоёр үзүүр; таг нугастай
  const L = x1 - x0, u0 = AXU + 0.135, u1 = AXU + 0.245, v0 = AXV - 0.125, v1 = AXV + 0.05;
  B.add(MT.frame, K.rbox(L, 0.012, u1 - u0, 0.004), K.mat([xm, v0 + 0.006, (u0 + u1) / 2]));
  B.add(MT.frame, K.rbox(L, v1 - v0, 0.012, 0.004), K.mat([xm, (v0 + v1) / 2, u1 - 0.006]));
  for (const x of [x0 + 0.006, x1 - 0.006]) B.add(MT.frame, K.rbox(0.012, v1 - v0, u1 - u0, 0.004), K.mat([x, (v0 + v1) / 2, (u0 + u1) / 2]));
  B.add(MT.frame, K.rbox(L - 0.02, 0.012, u1 - u0 + 0.01, 0.004), K.mat([xm, v1 + 0.006, (u0 + u1) / 2]));
  B.add(MT.steel, K.cyl(0.006, 0.006, L - 0.04, 8).rotateZ(Math.PI / 2), K.mat([xm, v1 + 0.008, u0 - 0.004]));
  B.add(MT.yellow, K.rbox(0.05, 0.014, 0.03, 0.004), K.mat([xm, v1 + 0.018, u1 - 0.02]));
  const hex = K.cyl(0.017, 0.017, 0.014, 6).rotateX(Math.PI / 2);
  for (const v of [AXV + 0.187, AXV - 0.187]) for (const dx of [-0.05, 0.05]) B.add(MT.bolt, hex.clone(), K.mat([xm + dx, v, AXU + 0.068]));
  hex.dispose();
  B.add(MT.white, K.box(0.05, 0.03, 0.002).translate(xm, AXV - 0.06, u1 + 0.001));        // шапкийн дугаар (№1 / №2)
}
// Камер дахь тос (oil ажилбар — юүлсэн үед нуугдана)
function buildOil(K, MT, B, side) {
  const [x0, x1] = CAPX[side], xm = (x0 + x1) / 2;
  B.add(MT.oil, K.box(x1 - x0 - 0.026, 0.07, 0.085).translate(xm, AXV - 0.083, AXU + 0.19));
}
// Польстер: ноосон зулхай (хүзүүвчинд шахагдсан), хайрцаг, 2 пүрш, тос сорох сүүл, бариул
function buildPol(K, MT, B, side) {
  const [x0, x1] = MABX[side], xm = (x0 + x1) / 2;
  B.add(MT.felt, K.rbox(0.11, 0.056, 0.05, 0.006), K.mat([xm, AXV, AXU + 0.1265]));
  B.add(MT.steel, K.rbox(0.12, 0.07, 0.05, 0.004), K.mat([xm, AXV, AXU + 0.172]));
  for (const dx of [-0.035, 0.035]) B.add(MT.springS, K.spring(0.012, 0.0022, 0.04, 5, 60).rotateX(Math.PI / 2).translate(xm + dx, AXV, AXU + 0.197));
  B.add(MT.felt, K.box(0.09, 0.085, 0.01).translate(xm, AXV - 0.075, AXU + 0.19));
  B.add(MT.steel, K.torus(0.018, 0.0035, 6, 20), K.mat([xm, AXV + 0.05, AXU + 0.172]));
}
// Арааны бүрхүүлийн хагас (кожух; up — дээд): гүдгэр бүрхүүл, хоёр хана, лабиринт битүүмжлэл, хуваах фланц; доод хагаст боолт ба бөглөө
const GC_SPLIT = -0.025;
function buildGearCaseHalf(K, MT, B, up) {
  const o = K.hull2([0, 0], 0.125, [AXU, AXV], 0.428), i = K.hull2([0, 0], 0.113, [AXU, AXV], 0.416);
  const oc = halfChain(o, GC_SPLIT, up), ic = halfChain(i, GC_SPLIT, up), sg = up ? 1 : -1;
  B.add(MT.gcase, K.exX(K.shape(oc.concat(ic.slice().reverse())), 0.508, 0.677, 0.003));
  B.add(MT.gcase, K.exX(K.shape(oc), 0.498, 0.51, 0.003));
  B.add(MT.gcase, K.exX(K.shape(oc), 0.675, 0.687, 0.003));
  const a0 = up ? 0 : 180;
  for (const [x0, x1] of [[0.482, 0.498], [0.687, 0.703]]) B.add(MT.gcase, K.exX(K.shape(K.sector(a0 * D2R, (a0 + 180) * D2R, 0.16, 0.112, 20, AXU, AXV)), x0, x1, 0.003));
  const ends = [-0.152, AXU + 0.446];
  for (const u of ends) B.add(MT.gcase, K.rbox(0.19, 0.022, 0.058, 0.006), K.mat([0.5925, GC_SPLIT + sg * 0.011, u]));
  if (up) {
    B.add(MT.gcase, K.rbox(0.03, 0.06, 0.07, 0.01), K.mat([0.495, 0.2, 0.33]));
    B.add(MT.gcase, K.cyl(0.035, 0.035, 0.06, 20), K.mat([0.6, AXV + 0.43, AXU - 0.12]));
    B.add(MT.yellow, K.cyl(0.04, 0.04, 0.015, 20), K.mat([0.6, AXV + 0.465, AXU - 0.12]));
  } else {
    B.add(MT.gcase, K.rbox(0.03, 0.06, 0.07, 0.01), K.mat([0.495, -0.26, 0.33]));
    B.add(MT.bolt, K.cyl(0.014, 0.014, 0.02, 6).rotateZ(Math.PI / 2), K.mat([0.69, AXV - 0.27, AXU + 0.1]));
    for (const u of ends) for (const x of [0.53, 0.5925, 0.655]) { B.add(MT.bolt, K.cyl(0.011, 0.011, 0.07, 6), K.mat([x, GC_SPLIT, u])); B.add(MT.bolt, K.cyl(0.017, 0.017, 0.012, 6), K.mat([x, GC_SPLIT + 0.03, u])); }
  }
}
// Пүршин дүүжлүүр: тэрэгний рамын кронштейн (хэсэг), босоо боолт, дээд ба доод пүрш, тавгууд, гайка
function buildSusp(K, MT, B) {
  const xs = 0.04, us = -0.52;
  B.add(MT.springS, K.cyl(0.02, 0.02, 0.6, 16), K.mat([xs, 0.03, us]));
  B.add(MT.spring, K.spring(0.056, 0.014, 0.15, 4.5), K.mat([xs, 0.07, us]));
  B.add(MT.spring, K.spring(0.056, 0.014, 0.15, 4.5), K.mat([xs, -0.22, us]));
  for (const v of [0.068, 0.222, -0.068, -0.222]) B.add(MT.steel, K.cyl(0.074, 0.074, 0.012, 28), K.mat([xs, v, us]));
  for (const v of [0.26, -0.26]) B.add(MT.dark, K.rbox(0.24, 0.03, 0.22, 0.008), K.mat([xs, v, us - 0.03]));
  B.add(MT.dark, K.rbox(0.24, 0.55, 0.03, 0.008), K.mat([xs, 0, us - 0.14]));
  B.add(MT.dark, K.rbox(0.34, 0.14, 0.08, 0.01), K.mat([xs, 0.33, us - 0.12]));
  for (const v of [0.29, -0.29]) B.add(MT.bolt, K.cyl(0.032, 0.032, 0.03, 6), K.mat([xs, v, us]));
}
// Дугуй-моторын блокийг гүйлгэх стенд (дэлхийн): дугуй бүр 2 ролик дээр, суурь рам, холхивчийн гэр
const ROLL = { r: 0.1, z: 0.28 }; ROLL.y = AY - Math.sqrt((RW + ROLL.r) ** 2 - ROLL.z ** 2);
const ROLL_X = [-0.795, 0.795];
function buildRollerStand(K, MT, B) {
  for (const x of ROLL_X) {
    B.add(MT.standD, K.rbox(0.42, 0.06, 1.25, 0.008), K.mat([x, 0.03, 0]));
    for (const z of [-ROLL.z, ROLL.z]) for (const dx of [-0.135, 0.135]) { B.add(MT.stand, K.rbox(0.06, ROLL.y + 0.04, 0.13, 0.008), K.mat([x + dx, (ROLL.y + 0.04) / 2, z])); B.add(MT.dark, K.cyl(0.035, 0.035, 0.07, 20).rotateZ(Math.PI / 2), K.mat([x + dx, ROLL.y, z])); }
  }
  for (const z of [-0.55, 0.55]) B.add(MT.standD, K.rbox(1.95, 0.05, 0.12, 0.008), K.mat([0, 0.025, z]));
}
function buildRoller(K, MT, B) { B.add(MT.tread, K.cyl(ROLL.r, ROLL.r, 0.2, 40).rotateZ(Math.PI / 2)); B.add(MT.dark, K.cyl(0.03, 0.03, 0.27, 12).rotateZ(Math.PI / 2)); for (const dx of [-0.1, 0.1]) B.add(MT.dark, K.cyl(0.06, 0.06, 0.012, 24).rotateZ(Math.PI / 2).translate(dx, 0, 0)); }
// ТЭД-ийн засварын стенд (дэлхийн, моторын тэнхлэг (0, TY, 0)): 2 эмээл, резин дэвсгэр, суурь
function buildMotorStand(K, MT, B) {
  const top = TY - 0.40;
  for (const x of [-0.06, 0.26]) {
    B.add(MT.stand, K.rbox(0.12, top - 0.02, 0.5, 0.01), K.mat([x, (top - 0.02) / 2, -0.02]));
    B.add(MT.rubber, K.box(0.13, 0.02, 0.46).translate(x, top - 0.01, -0.02));
  }
  B.add(MT.standD, K.rbox(0.6, 0.04, 0.7, 0.008), K.mat([0.1, 0.02, -0.02]));
}

/* ======================= дэвсгэр: моторын хөндлөн огтлол, арааны шугаман зураг ======================= */
function drawPattern(c, w, h) {
  const R = rng(11), step = Math.max(160, Math.min(w, h) / 3.4);
  c.save(); c.strokeStyle = "rgba(220,240,255,0.07)"; c.lineWidth = 1.3; c.lineJoin = "round";
  for (let y = -step / 2, r = 0; y < h + step; y += step * 0.85, r++) for (let x = (r % 2) * step * 0.5 - step / 2; x < w + step; x += step) {
    c.save(); c.translate(x + (R() - 0.5) * 30, y + (R() - 0.5) * 30); c.rotate((R() - 0.5) * 1.2); const s = step / 200; c.scale(s, s);
    if (R() < 0.6) {
      c.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + Math.PI / 8; c.lineTo(62 * Math.cos(a), 62 * Math.sin(a)); } c.closePath(); c.stroke();
      c.beginPath(); c.arc(0, 0, 30, 0, TAU); c.stroke(); c.beginPath(); c.arc(0, 0, 8, 0, TAU); c.stroke();
      for (let k = 0; k < 4; k++) { c.save(); c.rotate(Math.PI / 4 + k * Math.PI / 2); c.strokeRect(34, -10, 18, 20); c.restore(); }
    } else {
      c.beginPath(); for (let i = 0; i < 34; i++) { const a = i * TAU / 34, rr = i % 2 ? 40 : 46; c.lineTo(rr * Math.cos(a), rr * Math.sin(a)); } c.closePath(); c.stroke();
      c.beginPath(); c.arc(0, 0, 14, 0, TAU); c.stroke(); c.beginPath(); c.arc(70, 0, 12, 0, TAU); c.stroke();
    }
    c.restore();
  }
  c.restore();
}

/* ======================= харагдац (scope бүрд); cut — [нормаль, d]: n·p + d ≥ 0 хэсэг үлдэнэ ======================= */
const VIEWS = {
  K: [
    { k: "k_kmb", n: "Дугуй-моторын блок", dir: [-0.78, 0.52, -0.62], c: [0, 0.6, -0.3], h: [1.0, 0.62, 0.86], m: 0.94 },
    { k: "k_gear", n: "Шүдэрт дамжуулга", dir: [1, 0.22, 0.1], c: [GX, AY + 0.02, -0.22], h: [0.06, 0.47, 0.68], m: 0.92, cut: [[-1, 0, 0], GX + 0.07] },
    { k: "k_mab", n: "МОП ба польстер", dir: [-1, 0.22, 0.18], c: [-0.37, MY - 0.03, -0.14], h: [0.05, 0.46, 0.62], m: 0.92, cut: [[1, 0, 0], 0.37] },
  ],
  T: [
    { k: "t_ted", n: "ТЭД", dir: [-0.78, 0.5, -0.66], c: [0.02, TY - 0.1, -0.02], h: [0.72, 0.56, 0.52], m: 0.94 },
    { k: "t_cut", n: "Хөндлөн зүсэлт", dir: [1, 0.1, 0.06], c: [XCUT, TY, -0.03], h: [0.04, 0.47, 0.52], m: 0.95, cut: [[-1, 0, 0], XCUT] },
    { k: "t_comm", n: "Коллектор ба сойз", dir: [-1, 0.2, -0.16], c: [-0.335, TY + 0.01, 0], h: [0.04, 0.39, 0.39], m: 0.92, cut: [[1, 0, 0], 0.335] },
  ],
};
const VIEW_BTN = { K: ["Блок", "Шүдэрт дамжуулга", "МОП ба польстер"], T: ["ТЭД", "Хөндлөн зүсэлт", "Коллектор ба сойз"] };
const AREA = { K: { x: [-2.1, 2.1], z: [1.15, 3.7] }, T: { x: [-1.9, 1.9], z: [0.95, 3.35] } };

/* ======================= зүсэлт: тайрсан нүүрийг оройн cc өнгөөр, техникийн зургийн налуу зураасаар ======================= */
function capMaterial(T, plane) {
  const m = new T.MeshBasicMaterial({ color: 0xffffff, side: T.BackSide, clippingPlanes: [plane] });
  m.userData.own = true;
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec3 cc;\nvarying vec3 vCC;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvCC = cc;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vCC;")
      .replace("#include <color_fragment>", "diffuseColor.rgb = vCC * (0.9 + 0.1 * step(0.5, fract((gl_FragCoord.x + gl_FragCoord.y) / 9.0)));");
  };
  m.customProgramCacheKey = () => "prm-cap";
  return m;
}


/* ======================= ертөнц: SGPro үзүүлэгч; ажлын байр бүрийг kit-ийн make(g)-ээр залхуу барина ======================= */
const HELP = "<p><b>Ажлын байр</b> (параметр): «Дугуй-моторын блок» — гүйлгэх стенд дээрх блок; «ТЭД» — засварын стенд дээрх мотор.</p>" +
  "<p><b>Задлах дасгал:</b> эд анги эсвэл ажилбарыг зөв дарааллаар сонгож салгана; хэмжилттэй эд ангийн картаас «Тэнцсэн / Засварлах / Солих» шийдвэр гаргана. <b>Угсрах дасгал:</b> шалан дээрх эд ангийг тунгалаг ногоон байранд нь чирнэ (эсвэл сонгоод «Сонгосныг суулгах»).</p>" +
  "<p><b>Харагдац:</b> «Хөндлөн зүсэлт», «Коллектор ба сойз», «Шүдэрт дамжуулга», «МОП ба польстер» руу шилжихэд огтлол автоматаар гарна; камерыг эргүүлж холдвол огтлол арилна. <b>Ажиллуулах</b> — бүрэн угсарсан үед (ТЭД-д хүлээн авах туршилт). Буруу «Тэнцсэн» шийдвэр туршилтад илэрнэ.</p>";
function makeWorld(X, onPlay) {
  const SG = window.SGPro; if (!SG || !SG.view) throw new Error("SGPro үзүүлэгч ачаалагдсангүй");
  const V = SG.view(X, { title: "Зүтгэх мотор ЭД-118А", bg: ["#4f7f99", "#1d3b4d"], pattern: drawPattern, onPlay, playing: false, help: HELP });
  const T = V.THREE, MT = materials(V);
  if (V.renderer) V.renderer.localClippingEnabled = true;
  try { V.ground({ y: 0 }); } catch {}
  const W = { V, T, K: kit(V), KD: kit(V), MT, own: [MT.lam, MT.strands], S: {}, caps: [], clipMats: new Set(), cut: null };
  W.plane = new T.Plane(new T.Vector3(-1, 0, 0), XCUT);
  W.capMat = capMaterial(T, W.plane); W.own.push(W.capMat);
  W.clip = (cut) => {
    const on = !!cut; W.cut = cut || null;
    if (on) { W.plane.normal.set(cut[0][0], cut[0][1], cut[0][2]); W.plane.constant = cut[1]; }
    for (const m of W.clipMats) { const has = !!(m.clippingPlanes && m.clippingPlanes.length); if (has !== on) { m.clippingPlanes = on ? [W.plane] : null; m.clipShadows = true; m.needsUpdate = true; } }
    for (const c of W.caps) c.visible = on;
  };
  W.dispose = () => {
    const seen = new Set();
    for (const S of Object.values(W.S)) S.root.traverse((m) => { if (m.geometry && !seen.has(m.geometry)) { seen.add(m.geometry); m.geometry.dispose(); } for (const x of [].concat(m.material || [])) if (x && x.userData && x.userData.own && !seen.has(x)) { seen.add(x); if (x.map) x.map.dispose(); x.dispose(); } });
    for (const x of W.own) try { x.dispose(); } catch {}
    try { if (V.renderer) V.renderer.localClippingEnabled = false; } catch {}
  };
  return W;
}
const wBake = (K, g, fn) => { const B = new K.Bag(); fn(B); B.bake(g); return g; };
const wGroup = (T, name, pos, parent) => { const g = new T.Group(); g.name = name; if (pos) g.position.set(pos[0], pos[1], pos[2]); if (parent) parent.add(g); return g; };
// Ажлын байр барьсны дараа: зүсэлтийн таг — зөвхөн тухайн ажлын байрын зүсэх хавтгайг огтолдог mesh-д (геометр хуваалцана); жижиг mesh-д сүүдэргүй
function finishScope(W, S) {
  const T = W.T, planes = VIEWS[S.k].filter((v) => v.cut).map((v) => [new T.Vector3(v.cut[0][0], v.cut[0][1], v.cut[0][2]), v.cut[1]]);
  const bb = new T.Box3(), c = new T.Vector3(), e = new T.Vector3();
  S.root.updateMatrixWorld(true);
  for (const g of Object.values(S.obj)) g.traverse((m) => {
    if (!m.isMesh || m.userData.cap) return;
    const ms = [].concat(m.material); for (const x of ms) W.clipMats.add(x);
    if (ms.some((x) => x.transparent)) { m.userData.noGhost = true; m.userData.noShadow = true; return; }
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
    bb.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld); bb.getCenter(c); bb.getSize(e).multiplyScalar(0.5);
    if (!planes.some(([n, d]) => Math.abs(n.dot(c) + d) < Math.abs(n.x) * e.x + Math.abs(n.y) * e.y + Math.abs(n.z) * e.z)) return;
    const cp = new T.Mesh(m.geometry, W.capMat); cp.name = "cap"; cp.visible = !!W.cut; cp.userData = { cap: true, noGhost: true, noBounds: true, noShadow: true };
    m.add(cp); W.caps.push(cp);
  });
  S.root.traverse((m) => { if (!m.isMesh || !m.geometry || m.userData.cap) return; const g = m.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); if (g.boundingSphere.radius * m.matrixWorld.getMaxScaleOnAxis() < 0.12) m.userData.noShadow = true; });
  W.clip(W.cut);
}
/* --- K: дугуй-моторын блок (гүйлгэх стенд дээр). cls эд анги (ub, lb, pol) — №1-ийн геометрийг бүлгийн байрлалаар №2 руу шилжүүлнэ --- */
function buildK(W, root) {
  const { T, K, KD, MT } = W, S = { k: "K", root, obj: {}, spin: {}, oil: [], rollers: [] }, MC = [0, MY, MZ], DX = MABX[1][0] - MABX[0][0];
  const bake = (g, fn) => wBake(K, g, fn), P = (k, pos = MC) => (S.obj[k] = wGroup(T, k, pos, root));
  S.spin.ws = bake(wGroup(T, "ws-spin", null, P("ws", [0, AY, 0])), (B) => { buildWheelset(K, MT, B); buildGear(K, MT, B); });
  for (const s of [0, 1]) {
    const at = [s * DX, MY, MZ];
    bake(P("ub" + (s + 1), at), (B) => buildLiner(K, MT, B, 0, false));
    bake(P("lb" + (s + 1), at), (B) => buildLiner(K, MT, B, 0, true));
    bake(P("pol" + (s + 1), at), (B) => buildPol(K, MT, B, 0));
    const g = bake(P("cap" + (s + 1)), (B) => buildCap(K, MT, B, s));
    S.oil.push(bake(wGroup(T, "oil", null, g), (B) => buildOil(K, MT, B, s)));
  }
  bake(P("sus"), (B) => buildSusp(K, MT, B));
  const mot = bake(P("mot"), (B) => {
    buildFrame(K, MT, B); buildConn(K, MT, B);
    for (let i = 0; i < 4; i++) { buildMainPole(K, MT, B, i); buildComPole(K, MT, B, i); buildBrushHolder(K, MT, B, BH_TH[i]); buildBrushes(K, MT, B, BH_TH[i]); }
    for (const s of [-1, 1]) { buildShield(K, MT, B, s); buildBearingCap(K, MT, B, s); }
    for (const g of HATCH) buildHatch(K, MT, B, g);
  });
  S.spin.arm = bake(wGroup(T, "arm-spin", null, mot), (B) => buildArmature(K, MT, B));
  S.spin.pin = bake(wGroup(T, "pin-spin", null, mot), (B) => { buildPinion(K, MT, B); buildNut(K, MT, B); });
  bake(P("gcu"), (B) => buildGearCaseHalf(K, MT, B, true));
  bake(P("gcl"), (B) => buildGearCaseHalf(K, MT, B, false));
  const dec = wGroup(T, "decor-K", null, root);
  wBake(KD, dec, (B) => buildRollerStand(KD, MT, B));
  for (const x of ROLL_X) for (const z of [-ROLL.z, ROLL.z]) S.rollers.push(wBake(KD, wGroup(T, "roller", [x, ROLL.y, z], dec), (B) => buildRoller(KD, MT, B)));
  S.dec = dec; W.S.K = S; finishScope(W, S);
  return S.obj;
}
/* --- T: ТЭД (засварын стенд дээр). cls эд анги (mp, ap, bh, br) — №1-ийн геометрийг тэнхлэгийг тойруулан эргүүлж байрлуулна --- */
function buildT(W, root) {
  const { T, K, KD, MT } = W, S = { k: "T", root, obj: {}, spin: {} }, MC = [0, TY, 0];
  const bake = (g, fn) => wBake(K, g, fn), P = (k, pos = MC, par = root) => (S.obj[k] = wGroup(T, k, pos, par));
  const rotP = (k, a) => { const g = P(k); g.rotation.x = a; return g; };   // θ → θ − a (локал θ өнцгийг дэлхийн байрлал руу)
  const frame = bake(P("frame"), (B) => buildFrame(K, MT, B));
  S.conn = bake(wGroup(T, "conn", null, frame), (B) => buildConn(K, MT, B));
  S.sling = bake(wGroup(T, "sling", null, frame), (B) => buildSling(K, MT, B)); S.sling.visible = false;
  for (let i = 0; i < 4; i++) { bake(rotP("mp" + (i + 1), -i * Math.PI / 2), (B) => buildMainPole(K, MT, B, 0)); bake(rotP("ap" + (i + 1), -i * Math.PI / 2), (B) => buildComPole(K, MT, B, 0)); }
  const arm = P("arm");
  S.spin.arm = bake(wGroup(T, "arm-spin", null, arm), (B) => buildArmature(K, MT, B));
  S.sleeve = bake(wGroup(T, "sleeve", null, S.spin.arm), (B) => buildSleeve(K, MT, B)); S.sleeve.visible = false;
  bake(P("shd", [0, 0, 0], arm), (B) => buildShield(K, MT, B, 1));
  bake(P("shc"), (B) => buildShield(K, MT, B, -1));
  bake(P("capc"), (B) => buildBearingCap(K, MT, B, -1));
  bake(P("capd"), (B) => buildBearingCap(K, MT, B, 1));
  for (let i = 0; i < 4; i++) { const a = BH_TH[0] - BH_TH[i]; bake(rotP("bh" + (i + 1), a), (B) => buildBrushHolder(K, MT, B, BH_TH[0])); bake(rotP("br" + (i + 1), a), (B) => buildBrushes(K, MT, B, BH_TH[0])); }
  bake(P("hat1"), (B) => buildHatch(K, MT, B, HATCH[0]));
  bake(P("hat2"), (B) => buildHatch(K, MT, B, HATCH[1]));
  S.spin.pin = bake(wGroup(T, "pin-spin", null, P("pin")), (B) => buildPinion(K, MT, B));
  S.nut = bake(wGroup(T, "nut", null, S.spin.pin), (B) => buildNut(K, MT, B));
  const dec = wGroup(T, "decor-T", null, root); wBake(KD, dec, (B) => buildMotorStand(KD, MT, B)); S.dec = dec;
  W.S.T = S; buildFx(W); finishScope(W, S);
  return S.obj;
}
// Кантовка (tilt ажилбар): кранын дэгээ ба остовын хоёр рымд зүүсэн гинжин оосор; коллекторыг хамгаалах картон бүрээс
function buildSling(K, MT, B) {
  const top = 0.95, hx = 0.03, z = -0.02;
  B.add(MT.yellow, K.rbox(0.14, 0.12, 0.08, 0.014), K.mat([hx, top + 0.12, z]));
  B.add(MT.dark, K.cyl(0.009, 0.009, 0.6, 8), K.mat([hx, top + 0.48, z]));
  B.add(MT.steel, K.torus(0.04, 0.011, 8, 20, Math.PI * 1.5), K.mat([hx, top + 0.02, z], [0, 0, Math.PI * 0.75]));
  for (const x of [-0.18, 0.24]) { const dx = x - hx, dy = 0.47 - top, L = Math.hypot(dx, dy); B.add(MT.dark, K.cyl(0.006, 0.006, L, 6), K.mat([(x + hx) / 2, (0.47 + top) / 2, z], [0, 0, Math.atan2(-dx, dy)])); }
}
function buildSleeve(K, MT, B) {
  B.add(MT.card, K.latheX([[RK + 0.002, XK0 - 0.006], [RK + 0.007, XK0 - 0.006], [RK + 0.007, XK1 + 0.006], [RK + 0.002, XK1 + 0.006], [RK + 0.002, XK0 - 0.006]], 64));
}
/* ======================= FX (ТЭД-ийн хөндлөн зүсэлт): соронзон урсгал, дамжуулагчийн гүйдэл, сойзны оч ======================= */
// 2D муруйгаас камер руу (+x) харсан тууз: u — уртын дагуу (сумны алхам), v — өргөн
function ribbon(T, pts, w, x, step) {
  const n = pts.length, pos = new Float32Array(n * 6), uv = new Float32Array(n * 4), idx = [];
  let s = 0;
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], tu = b[0] - a[0], tv = b[1] - a[1], l = Math.hypot(tu, tv) || 1, nu = -tv / l * w / 2, nv = tu / l * w / 2;
    if (i) s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    const p = pts[i]; pos.set([x, p[1] + nv, p[0] + nu, x, p[1] - nv, p[0] - nu], i * 6); uv.set([s / step, 1, s / step, 0], i * 4);
    if (i < n - 1) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(pos, 3)); g.setAttribute("uv", new T.BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}
function closedLoop(T, pts, N) {
  const c = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(0, p[1], p[0])), true, "centripetal");
  const o = c.getSpacedPoints(N).map((v) => [v.z, v.y]); return o;
}
function buildFx(W) {
  const { T, V } = W, S = W.S.T, fx = new T.Group(); fx.name = "fx"; fx.position.set(0, TY, 0); fx.visible = false; S.root.add(fx);
  const XF = XCUT + 0.004, own = (x) => { W.own.push(x); return x; };
  const arrowTex = own(canvasTex(T, 64, 16, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = "rgba(255,255,255,0.55)"; c.fillRect(0, 6, w, 4); c.fillStyle = "#ffffff"; c.beginPath(); c.moveTo(20, 0); c.lineTo(50, 8); c.lineTo(20, 16); c.lineTo(28, 8); c.closePath(); c.fill(); }));
  arrowTex.wrapT = T.ClampToEdgeWrapping;
  const texMain = arrowTex, texCom = own(arrowTex.clone()); texCom.needsUpdate = true;
  const fxMat = (tex, col) => { const m = new T.MeshBasicMaterial({ map: tex, color: col, transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false }); m.userData.own = true; return m; };
  const P2 = (th, r) => pp(th, r);
  // гол урсгал: 4 гогцоо × 3 (N туйл → агаарын завсар → якорь → S туйл → ярмо)
  const main = [], com = [];
  for (let c4 = 0; c4 < 4; c4++) {
    const pc = c4 * Math.PI / 2, mir = c4 % 2 ? -1 : 1;
    for (let k = 0; k < 3; k++) {
      const a = [36, 45, 54][k] * D2R, ra = [0.19, 0.163, 0.136][k], f = [0.3, 0.5, 0.7][k], ry = (th) => { const ri = rIn(th), ro = rFrame(th); return ri + (ro - ri) * f; };
      const at = (ps) => pc + mir * ps, pts = [];
      for (let i = 0; i <= 6; i++) pts.push(P2(at(a), lerp(ry(at(a)), ra, i / 6)));
      for (let i = 1; i < 10; i++) pts.push(P2(at(a - 2 * a * i / 10), ra));
      for (let i = 0; i <= 6; i++) pts.push(P2(at(-a), lerp(ra, ry(at(-a)), i / 6)));
      for (let i = 1; i < 10; i++) { const ps = -a + 2 * a * i / 10; pts.push(P2(at(ps), ry(at(ps)))); }
      main.push(ribbon(T, closedLoop(T, pts, 160), 0.0062, XF, 0.045));
    }
    // нэмэлт туйлын урсгал (хоёр талд): туйлаас якорийн шүдний бүс рүү, туйл хоорондын зайгаар ярмо руу буцна
    for (const sg of [-1, 1]) {
      const at = (ps) => pc + sg * ps * D2R, pts = [[1.5, 0.312], [1.5, 0.258], [2.5, 0.234], [7, 0.229], [12, 0.232], [14, 0.25], [14.5, 0.29], [11, 0.312], [6, 0.318]].map(([ps, r]) => P2(at(ps), r));
      com.push({ g: ribbon(T, closedLoop(T, c4 % 2 ? pts : pts.slice().reverse(), 90), 0.0048, XF + 0.0005, 0.03) });
    }
  }
  const mainMesh = new T.Mesh(W.K.merge(main), fxMat(texMain, "#38bdf8")); main.forEach((g) => g.dispose());
  const comMesh = new T.Mesh(W.K.merge(com.map((x) => x.g)), fxMat(texCom, "#fb923c")); com.forEach((x) => x.g.dispose());
  for (const m of [mainMesh, comMesh]) { m.renderOrder = 3; m.userData.noPick = true; m.userData.noShadow = true; m.userData.noBounds = true; fx.add(m); }
  // дамжуулагчийн гүйдэл: улаан цэг — бидэн рүү (+x), цэнхэр загалмай — биднээс; шар — коммутацийн бүс
  const symTex = (cross) => own(canvasTex(T, 64, 64, (c) => { c.clearRect(0, 0, 64, 64); c.fillStyle = "rgba(0,0,0,0.35)"; c.beginPath(); c.arc(32, 32, 30, 0, TAU); c.fill(); c.strokeStyle = "#fff"; c.lineWidth = 6; c.beginPath(); c.arc(32, 32, 25, 0, TAU); c.stroke(); c.fillStyle = "#fff";
    if (cross) { c.lineWidth = 6; c.beginPath(); c.moveTo(17, 17); c.lineTo(47, 47); c.moveTo(47, 17); c.lineTo(17, 47); c.stroke(); } else { c.beginPath(); c.arc(32, 32, 8, 0, TAU); c.fill(); } }));
  const symGeo = new T.PlaneGeometry(1, 1).rotateY(Math.PI / 2);
  const inst = (cross, n) => { const m = new T.InstancedMesh(symGeo, fxMat(symTex(cross), "#ffffff"), n); m.renderOrder = 4; m.userData.noPick = true; m.userData.noShadow = true; m.userData.noBounds = true; m.frustumCulled = false; return m; };
  const spin = new T.Group(); spin.name = "fx-spin"; fx.add(spin);
  const NC = NSLOT * 2, cDot = inst(false, NC), cX = inst(true, NC); spin.add(cDot, cX);
  const cond = []; for (let i = 0; i < NSLOT; i++) for (const r of [RA - 0.0352, RA - 0.0138]) { const th = i * TAU / NSLOT, p = pp(th, r); cond.push({ th, y: p[1], z: p[0] }); }
  const fDot = inst(false, 16), fX = inst(true, 16); fx.add(fDot, fX);
  const coils = []; // [θ, t, r, s] — s: +1 = +t талд бидэн рүү (N туйл), гол туйлын ороомог (main) эсвэл нэмэлт туйлынх
  for (let k = 0; k < 4; k++) { const th = Math.PI / 4 + k * Math.PI / 2, s = k % 2 ? -1 : 1; for (const t of [0.093, -0.093]) coils.push({ th, t, r: 0.316, s: s * Math.sign(t), main: true }); }
  for (let k = 0; k < 4; k++) { const th = k * Math.PI / 2, s = k % 2 ? 1 : -1; for (const t of [0.033, -0.033]) coils.push({ th, t, r: 0.281, s: s * Math.sign(t), main: false }); }
  const m4 = new T.Matrix4(), q = new T.Quaternion(), v1 = new T.Vector3(), sc = new T.Vector3(), Z = new T.Vector3(0, 0, 0), col = new T.Color();
  const put = (m, i, x, y, z, s) => { m.setMatrixAt(i, m4.compose(v1.set(x, y, z), q, s > 0 ? sc.set(s, s, s) : Z)); };
  const C_IN = new T.Color("#ef4444"), C_OUT = new T.Color("#3b82f6"), C_COM = new T.Color("#facc15");
  // сойзны оч (Points): сойз бүрийн гарах ирмэг
  const glow = own(canvasTex(T, 32, 32, (c) => { const g = c.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.35, "rgba(255,230,140,0.85)"); g.addColorStop(1, "rgba(255,160,40,0)"); c.fillStyle = g; c.fillRect(0, 0, 32, 32); }));
  const spk = []; for (const th of BH_TH) for (const x of BH_X) for (const dx of [-0.014, 0, 0.014]) spk.push({ th, x: x + dx });
  const sGeo = new T.BufferGeometry(), sPos = new Float32Array(spk.length * 3), sCol = new Float32Array(spk.length * 3);
  sGeo.setAttribute("position", new T.BufferAttribute(sPos, 3)); sGeo.setAttribute("color", new T.BufferAttribute(sCol, 3));
  const sMat = new T.PointsMaterial({ size: 0.04, map: glow, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }); sMat.userData.own = true;
  const sparks = new T.Points(sGeo, sMat); sparks.position.set(0, TY, 0); sparks.frustumCulled = false; sparks.userData.noPick = true; sparks.userData.noBounds = true; sparks.visible = false; S.root.add(sparks);
  const R = rng(97);
  S.fx = {
    group: fx, sparks,
    // phi — якорийн өнцөг, dir — эргэлтийн чиглэл, kf — урсгалын харьцаа (Φ/Φн), ki — гүйдлийн харьцаа (I/Iн)
    update(dt, phi, dir, kf, ki, show) {
      fx.visible = show; if (!show) return;
      texMain.offset.x -= dt * 0.9 * kf * dir; texCom.offset.x -= dt * 1.1 * ki;
      mainMesh.material.opacity = clamp(0.35 + 0.65 * kf, 0, 1); comMesh.material.opacity = clamp(0.3 + 0.7 * ki, 0, 1);
      spin.rotation.x = -phi;
      for (let i = 0; i < NC; i++) {
        const c = cond[i], s = Math.sin(2 * (c.th + phi));
        if (s > 0.22) { put(cDot, i, XF + 0.001, c.y, c.z, 0.0105); put(cX, i, XF, c.y, c.z, 0); cDot.setColorAt(i, C_IN); }
        else if (s < -0.22) { put(cX, i, XF + 0.001, c.y, c.z, 0.0105); put(cDot, i, XF, c.y, c.z, 0); cX.setColorAt(i, C_OUT); }
        else { put(cDot, i, XF + 0.001, c.y, c.z, 0.0095); put(cX, i, XF, c.y, c.z, 0); cDot.setColorAt(i, C_COM); }
        if (!cX.instanceColor) cX.setColorAt(i, C_OUT);
      }
      for (const m of [cDot, cX]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
      coils.forEach((c, i) => {
        const s = c.main ? c.s * dir : c.s, cs = Math.cos(c.th), sn = Math.sin(c.th), y = cs * c.t + sn * c.r, z = -sn * c.t + cs * c.r;
        put(fDot, i, XF + 0.001, y, z, s > 0 ? 0.016 : 0); put(fX, i, XF + 0.001, y, z, s < 0 ? 0.016 : 0);
        fDot.setColorAt(i, C_IN); fX.setColorAt(i, C_OUT);
      });
      for (const m of [fDot, fX]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
    },
    spark(level, dir, on) {
      sparks.visible = on && level > 0.02; if (!sparks.visible) return;
      spk.forEach((p, i) => {
        const lit = R() < 0.25 + level * 0.7, b = lit ? (0.35 + 0.65 * R()) * Math.min(1, level * 1.6 + 0.15) : 0, t = dir * (0.0105 + 0.004 * R()), r = RK + 0.002 + 0.006 * R() * level;
        const cs = Math.cos(p.th), sn = Math.sin(p.th);
        sPos[i * 3] = p.x + (R() - 0.5) * 0.008; sPos[i * 3 + 1] = cs * t + sn * r; sPos[i * 3 + 2] = -sn * t + cs * r;
        sCol[i * 3] = b; sCol[i * 3 + 1] = b * 0.9; sCol[i * 3 + 2] = b * 0.6;
      });
      sGeo.attributes.position.needsUpdate = true; sGeo.attributes.color.needsUpdate = true;
    },
  };
  W.own.push(symGeo, sGeo);
  void V;
}

/* ======================= SGProAsm v2-ийн тодорхойлолт (scopes, cls, of, op, fixed, checks ok/fix, kind, on, ref/model) ======================= */
const radial = (th, r, dx = 0) => [dx, +(Math.sin(th) * r).toFixed(3), +(Math.cos(th) * r).toFixed(3)];
const ALL4 = (p) => [1, 2, 3, 4].map((i) => p + i);
// якорийн засвар — товч/карт дээр ерөнхий нэр (зөв хариуг илчлэхгүй), шийдвэрийн дараах мэдэгдэл, протокол, актад хэмжилт тус бүрийн засвар (motorLab-ийн armSub)
const ARM_FIX = "Якорийг засварлах";
function partsK() {
  const ws = { k: "ws", n: "Дугуйн хос ба хөтлөгдөх араа", ru: "колёсная пара с зубчатым колесом z = 75", fixed: true, crit: true,
    info: "Тэнхлэг, Ø1050 мм дугуй, тэнхлэгт халуунаар суулгасан араа z = 75 (m = 10), МОП-ийн хүзүүвч Ø201 мм. Гэмтэл: шүдний питтинг, ан цав, хүзүүвчийн зураас.",
    checks: [{ k: "crk", n: "Арааны шүдний ан цав (МПК)", kind: "ndt", tool: "соронзон нунтгийн дефектоскоп", ref: "ан цавтай араа — солино (засварын дүрэм)" },
      { k: "pit", n: "Шүдний питтинг (гадаргуугийн хэсэг)", u: "%", nom: 4, ok: [0, 15], d: 0, side: 1, min: 0, max: 100, tool: "харж үзэх, тор", model: true }], repN: "Арааг солих" };
  const ub = (i) => ({ k: "ub" + i, cls: "ub", n: "Остовын доторлогоо", ru: "вкладыш МОП (остовная половина)", dep: [], dir: [0, 0.3, -0.3],
    info: "Хүрэл бүрхүүл, баббит давхарга, бурттай хагас. Тэнхлэгийн хүзүүвчинд тосон үе үүсгэж моторын жингийн хагасыг тэнхлэгт дамжуулна.", tool: "гараар, цэвэр даавуу" });
  const lb = (i) => ({ k: "lb" + i, cls: "lb", n: "Шапкийн доторлогоо", ru: "вкладыш МОП (шапочная половина, с окном)", dep: ["mot"], dir: [0, 0.22, 0.34],
    info: "Польстерийн цонхтой хагас — тос зулхайгаар цонхоор хүзүүвчинд очно. Гэмтэл: баббит хуулрах, хайлах, хүзүүвч зураастай болох.", tool: "гараар",
    checks: [{ k: "bab", n: "Баббитын хуулралт (талбайн хэсэг)", u: "%", nom: 2, ok: [0, 5], fix: [0, 25], d: 0, fixModel: true, side: 1, min: 0, max: 100, tool: "харж үзэх, тогшиж шалгах", model: true }], fixN: "Баббитыг дахин цутгах", repN: "Шинэ доторлогоо" });
  const cap = (i) => ({ k: "cap" + i, n: i === 1 ? "МОП-ийн шапка №1 (коллекторын тал)" : "МОП-ийн шапка №2 (хөтлөх тал)", ru: "шапка моторно-осевого подшипника", dep: ["lb" + i], dir: [0, 0.2, 0.62],
    info: "Остовтой хамт цооноглосон тул зөвхөн өөрийн дугаартай талд тавина — буруу талд тавих нь алдаа. Тосны камер, польстер, тагтай.", tool: "4×М36 боолт, түлхүүр", fit: "4×М36 ээлжлэн чангална, ~1300 Н·м (сургалтын загвар)" });
  const pol = (i) => ({ k: "pol" + i, cls: "pol", n: "Польстер", ru: "польстер (фитильная подбивка)", dep: ["cap" + i], dir: [0, 0.55, 0.62],
    info: "Пүршээр хүзүүвчинд шахагдсан ноосон зулхай камерын тосыг сорж хүзүүвчийг тосолно. Гэмтэл: зулхай элэгдэх, шатах, пүрш суларах.", tool: "гараар (камерын таг нээнэ)",
    checks: [{ k: "wk", n: "Зулхайн цухуйлт", u: "мм", nom: 22, ok: [15, 30], d: 0, side: -1, min: 0, tool: "шугам", model: true }], repN: "Шинэ зулхай" });
  return [
    { k: "oil", op: true, n: "Тос юүлэх", nb: "Тос цэнэглэх", ru: "слив / заправка осевого масла", dep: ["pol1", "pol2", "gcl"],
      info: "МОП-ийн камер ба кожухаас тосыг юүлнэ / шинэ тос цэнэглэж түвшинг шалгана. Асгарсан тосыг шууд арчина — хальтирна.",
      // цэнэглэсний дараа түвшний заагуураар — «Солих» бүсгүй: дутуу бол нэмнэ, илүү бол юүлж тааруулна (gen нь «Солих» хүсэлтэд засварлах бүсийн утга өгнө)
      checks: [{ k: "lvl", n: "Тосны түвшин (заагуураар)", u: "мм", nom: 50, ok: [40, 60], fix: [0, 100], d: 0, fixModel: true, side: 0, min: 0, max: 100, on: "build",
        tool: "тосны түвшний заагуур (щуп)", model: true, gen: (R, z) => (z === "rep" ? (R() < 0.5 ? 8 + 22 * R() : 72 + 22 * R()) : NaN) }],
      fixN: "Тос нэмэх / юүлж тааруулах" },
    pol(1), pol(2),
    { k: "gcl", n: "Арааны бүрхүүлийн доод хагас", ru: "кожух зубчатой передачи (нижняя половина)", dep: ["gcu"], dir: [0.62, -0.12, 0.12],
      info: "Тосны банн — араа тосонд дүрэгдэнэ; бөглөөтэй, хуваах фланцын боолтоор дээд хагастай нийлнэ. Гэмтэл: ан цав, хагарал, гоожилт.", tool: "М20 боолт, түлхүүр",
      checks: [{ k: "leak", n: "Ан цав, гоожилт", kind: "ndt", fix: true, tool: "харж үзэх, керосины сорил", model: true }], fixN: "Гагнаж битүүмжлэх" },
    { k: "gcu", n: "Арааны бүрхүүлийн дээд хагас", ru: "кожух зубчатой передачи (верхняя половина)", dep: ["mot"], dir: [0.62, 0.5, 0.12],
      info: "Шүдэрт дамжуулгыг шороо, уснаас хамгаална; моторын остовын чихэнд бэхлэгдэнэ, дүүргэх хүзүүтэй.", tool: "М20 боолт, түлхүүр" },
    cap(1), cap(2), lb(1), lb(2),
    { k: "sus", n: "Пүршин дүүжлүүр", ru: "траверсное (пружинное) подвешивание", dep: ["mot"], dir: [0, 0.62, -0.95],
      info: "Моторын хамрыг тэрэгний рамд хоёр пүршээр дүүжилнэ — жингийн нөгөө хагас пүршээр тулж, цохилт зөөлөрнө. Гэмтэл: пүрш суух, хугарах.", tool: "домкрат, түлхүүр",
      checks: [{ k: "h", n: "Пүршний чөлөөт өндөр", u: "мм", nom: 150, ok: [146, 156], d: 0, side: -1, tool: "шугам", model: true }], repN: "Шинэ пүрш" },
    { k: "mot", n: "Зүтгэх мотор ЭД-118А (нэгжээр)", ru: "тяговый электродвигатель", dep: ["ub1", "ub2"], dir: [0, 0.62, -0.6],
      info: "Тогтмол гүйдлийн цуваа өдөөлттэй, 305 кВт, ~3100 кг. МОП-оор тэнхлэгт, хамраараа пүршин дүүжлүүрт тулна. Засварыг «ТЭД» ажлын байранд.", tool: "кран ≥5 т, траверс",
      checks: [{ k: "mab", n: "МОП-ийн радиал завсар", u: "мм", nom: 0.7, ok: [0.5, 1.0], fix: [0.3, 2.0], d: 2, fixModel: true, on: "build", tool: "щуп", model: true },
        { k: "ax", n: "Тэнхлэг дагуух явалт", u: "мм", nom: 1.8, ok: [1.0, 2.6], fix: [0.5, 4.0], d: 1, fixModel: true, min: 0, on: "build", tool: "щуп, индикатор", model: true },
        { k: "bl", n: "Шүдний хажуугийн завсар", u: "мм", nom: 0.8, ok: [0.4, 1.5], d: 2, on: "build", tool: "хар тугалганы хэвлэл", model: true }], fixN: "Доторлогоог тааруулах", repN: "Араа ба шестернийг солих" },
    ub(1), ub(2), ws,
  ];
}
function partsT() {
  const br = (i) => ({ k: "br" + i, cls: "br", n: "Сойзны багц", ru: "щётки ЭГ-61А (разрезные)", dep: ["capc", "bh" + i], dir: radial(BH_TH[i - 1], 0.5, -0.05),
    info: "Электрографит хуваасан сойз 2×(10×40) мм, шинэ өндөр 60 мм; коллектороос якорийн ороомогт гүйдэл дамжуулна. Гэмтэл: элэгдэх, ирмэг цуурах, шунт тасрах.", tool: "гараар (люкээр)",
    checks: [{ k: "h", n: "Сойзны өндөр", u: "мм", nom: 46, ok: [25, 60], d: 0, side: -1, min: 0, max: 60, tool: "штангенциркуль", model: true },
      { k: "p", n: "Сойзны даралт", u: "Н", nom: 45, ok: [42, 48], fix: [30, 60], d: 1, fixModel: true, on: "build", tool: "динамометр", model: true }], fixN: "Пүршийг тохируулах", repN: "Шинэ сойз, тааруулж үрэх" });
  const bh = (i) => ({ k: "bh" + i, cls: "bh", n: "Сойз баригч", ru: "щёткодержатель", dep: ["conn"], dir: radial(BH_TH[i - 1], 0.25, -0.95),
    info: "Гуулин их бие, даралтын хуруу ба пүрш; шаазан изолятортой кронштейнд бэхлэгдэнэ. Гэмтэл: цонх элэгдэх, гал авалцаж хайлах.", tool: "түлхүүр",
    checks: [{ k: "win", n: "Сойз–цонхны завсар", u: "мм", nom: 0.2, ok: [0.05, 0.35], d: 2, min: 0, tool: "щуп", model: true },
      { k: "gap", n: "Коллектор хүртэлх зай", u: "мм", nom: 3, ok: [2, 4], fix: [0.5, 8], d: 1, fixModel: true, min: 0, on: "build", tool: "щуп, шаблон", model: true }], fixN: "Кронштейнийг тохируулах", repN: "Шинэ сойз баригч" });
  const ap = (i) => ({ k: "ap" + i, cls: "ap", n: "Нэмэлт туйл", ru: "добавочный полюс", dep: ALL4("mp"), dir: radial((i - 1) * Math.PI / 2, 0.28, -0.55),
    info: "Нарийн сердечник, зэс туузан ороомог, соронзон бус жийргэвч; коммутацийн бүсэд реактив ЭМХ-ийг нөхөж оч дарна. Гэмтэл: ороомгийн тусгаарлага муудах.", tool: "соронзон бус жийргийн тоо, зузааныг хадгална",
    checks: [{ k: "gap", n: "Агаарын завсар", u: "мм", nom: 10, ok: [9.5, 10.5], fix: [8, 12], d: 1, fixModel: true, on: "build", tool: "шаблон (щуп)", model: true }], fixN: "Жийргэвчээр тохируулах", repN: "Жийргэвчийн багцыг солих" });
  const mp = (i) => ({ k: "mp" + i, cls: "mp", n: "Гол туйл", ru: "главный полюс", dep: [], dir: radial(Math.PI / 4 + (i - 1) * Math.PI / 2, 0.3, 0.55),
    info: "Ялтсан сердечник, цуваа өдөөлтийн ороомог. ТР-3-д зөвхөн гэмтэлтэй үед авч, тэмдэглээд байранд нь буцаана. Боолтыг цохиж суларсныг шалгана.", tool: "боолтыг цохиж шалгана",
    checks: [{ k: "gap", n: "Агаарын завсар", u: "мм", nom: 7, ok: [6.6, 7.4], fix: [5.5, 8.5], d: 1, fixModel: true, on: "build", tool: "шаблон (щуп)", model: true }], fixN: "Жийргэвчээр тохируулах", repN: "Жийргэвчийн багцыг солих" });
  return [
    { k: "nut", op: true, n: "Шестернийн гайкийг сулруулах", nb: "Шестернийн гайкийг чангалж түгжих", ru: "гайка шестерни", dep: ["pin"],
      info: "Гайкийг 2–3 ороолт үлдээж сулруулна: гидросъёмникоор шахахад араа үсэрч гарах тул гайка барина. Угсрахад шинэ түгжих хавтан тавина." },
    { k: "pin", n: "Хөтлөх араа z = 17 (шестерня)", ru: "шестерня", crit: true, dep: ["capd"], dir: [0.85, 0, 0],
      info: "Голын 1:10 конуст халуунаар (≤180 °C) суулгаж тэнхлэг дагуу 1.3–1.5 мм шилжүүлнэ. Гэмтэл: шүд хугарах, ан цав, конусын наалдац муудах.",
      tool: { s: "гидросъёмник", b: "индукцийн халаагуур (≤180 °C)" }, fit: "конус 1:10; халуунаар 1.3–1.5 мм шилжүүлж, гайкийг чангалж түгжинэ",
      checks: [{ k: "crk", n: "Ан цав, шүдний хугарал (МПК)", kind: "ndt", tool: "соронзон нунтгийн дефектоскоп", ref: "ан цав, хугарсан шүд — солино (засварын дүрэм)" },
        { k: "cone", n: "Конусын наалдац", u: "%", nom: 85, ok: [75, 100], fix: [50, 100], d: 0, fixModel: true, side: -1, min: 0, max: 100, tool: "будгаар шалгах", model: true },
        { k: "push", n: "Тэнхлэг дагуух шилжилт (халуунаар)", u: "мм", nom: 1.4, ok: [1.3, 1.5], fix: [1.0, 2.0], d: 2, fixModel: true, on: "build", tool: "индикатор", model: true }], fixN: "Конусыг тааруулж үрэх" },
    { k: "hat1", n: "Коллекторын люкийн таг (дээд)", ru: "крышка коллекторного люка (верхняя)", dep: ALL4("br"), dir: [-0.6, 0.42, 0],
      info: "Коллекторын камерыг шороо, чийгээс хамгаална; резин жийргэвчтэй, түгжээтэй. Нээж сойз, коллекторыг үзнэ.", tool: "түгжээ; жийргэвч шинэ" },
    { k: "hat2", n: "Коллекторын люкийн таг (доод)", ru: "крышка коллекторного люка (нижняя)", dep: ALL4("br"), dir: [-0.6, -0.3, 0],
      info: "Доод люк — коллекторын камерыг шороо, чийгээс хамгаална; резин жийргэвчтэй, түгжээтэй. Доод сойзыг үүгээр үзнэ.", tool: "түгжээ; жийргэвч шинэ" },
    br(1), br(2), br(3), br(4),
    { k: "capc", n: "Холхивчийн таг (коллекторын тал)", ru: "крышка подшипника (сторона коллектора)", dep: ["shc"], dir: [-0.4, 0, 0],
      info: "Холхивчийн тосолгооны камерыг хааж, лабиринтаар тос гоожихоос хамгаална; 6 боолт.", tool: "түлхүүр" },
    { k: "shc", n: "Холхивчийн бамбай (коллекторын тал)", ru: "подшипниковый щит (сторона коллектора)", dep: ["tilt"], dir: [-0.75, 0, 0],
      info: "Якорийг роликийн холхивчоор барина; остовын Ø670 суудалд заточкоор сууна. Гэмтэл: суудал элэгдэх, холхивчийн завсар ихсэх.", tool: "шахах боолтоор жигд, ээлжлэн",
      checks: [{ k: "rc", n: "Холхивчийн радиал завсар", u: "мм", nom: 0.13, ok: [0.09, 0.2], d: 2, tool: "щуп, индикатор", model: true }], repN: "Холхивчийг солих" },
    { k: "tilt", op: true, n: "Остовыг босгох (кантователь)", nb: "Остовыг хэвтүүлэх", ru: "кантовка остова", dep: ["arm"],
      info: "Рым-болтоор өргөнө. Коллекторыг картоноор ороож хамгаална; якорийг босоогоор, зөвхөн голын хүзүүгээр барьж тавина.",
      checks: [{ k: "ax", n: "Якорийн тэнхлэг дагуух явалт", u: "мм", nom: 0.3, ok: [0.15, 0.45], fix: [0.05, 0.8], d: 2, fixModel: true, min: 0, on: "build", tool: "индикатор", model: true }], fixN: "Жийргэвчээр тохируулах", repN: "Холхивчийг солих" },
    { k: "capd", n: "Холхивчийн таг (хөтлөх тал)", ru: "крышка подшипника (сторона шестерни)", dep: ["arm"], dir: [0.5, 0, 0],
      info: "Хөтлөх талын холхивчийн камерыг хаана; шестернийн ар талд байрлана, лабиринтаар тос гоожихоос хамгаална.", tool: "түлхүүр" },
    { k: "arm", n: "Якорь", ru: "якорь", crit: true, dep: ALL4("bh"), dir: [0, 1.25, 0],
      info: "Ялтсан сердечник Ø493, 54 ховилд ороомог, шилэн бандаж, коллектор Ø400 (216 ялтас). Гэмтэл: тусгаарлага муудах, коллектор элэгдэх, цохилт, голын ан цав.",
      tool: { s: "кран, босоогоор өргөнө", b: "кран, босоогоор буулгана" }, fit: "хөтлөх талын бамбайтай хамт нэгжээр",
      checks: [{ k: "ins", n: "Тусгаарлагын эсэргүүцэл (1000 В)", u: "МОм", nom: 150, ok: [20, null], fix: [2, null], d: 0, fixModel: true, side: -1, min: 0, fixN: "Хатаах, шингээх", tool: "мегаомметр 1000 В", model: true },
        { k: "kd", n: "Коллекторын Ø", u: "мм", nom: 396, ok: [384, 400], d: 1, side: -1, max: 400, tool: "микрометр", model: true },
        { k: "ro", n: "Коллекторын цохилт", u: "мм", nom: 0.02, ok: [0, 0.04], fix: [0, 0.5], d: 2, fixModel: true, side: 1, min: 0, fixN: "Коллекторыг токарьдах", tool: "индикатор", model: true },
        { k: "wr", n: "Коллекторын гадаргуун элэгдэл", u: "мм", nom: 0.06, ok: [0, 0.2], fix: [0, 1.5], d: 2, fixModel: true, side: 1, min: 0, fixN: "Коллекторыг токарьдах", tool: "шугам, щуп", model: true },
        { k: "mu", n: "Микантын ховилын гүн", u: "мм", nom: 1.3, ok: [0.5, 1.5], fix: [0, 1.5], d: 1, fixModel: true, side: -1, min: 0, fixN: "Микантыг ховилдох", gen: (R, z) => (z === "rep" ? 0.1 + 0.3 * R() : NaN), tool: "гүн хэмжигч", model: true },
        { k: "r", n: "Ороомгийн эсэргүүцэл (20 °C)", u: "мОм", nom: 13.1, ok: [11.8, 14.4], d: 1, tool: "микроомметр", model: true },
        { k: "crk", n: "Голын ан цав (УЗД)", kind: "ndt", tool: "хэт авиан дефектоскоп", model: true }],
      fixN: ARM_FIX, repN: "Якорийг солих" },
    { k: "shd", of: "arm", n: "Холхивчийн бамбай (хөтлөх тал)", ru: "подшипниковый щит (сторона шестерни)", dep: [], dir: [0.42, 0, 0],
      info: "Якорьтой хамт нэгжээр гарч, дараа нь прессээр салгана. Агаар гаргах жалюзтай. Гэмтэл: холхивчийн суудал элэгдэх.", tool: "пресс",
      checks: [{ k: "seat", n: "Холхивчийн суудлын элэгдэл", u: "мм", nom: 0.02, ok: [0, 0.05], fix: [0, 0.3], d: 2, fixModel: true, side: 1, min: 0, tool: "нутромер", model: true }], fixN: "Наплавка хийж нүхлэх" },
    bh(1), bh(2), bh(3), bh(4),
    { k: "conn", op: true, n: "Ороомог хоорондын холболтыг салгах", nb: "Ороомог хоорондын холболтыг холбох", ru: "межкатушечные соединения", dep: ALL4("ap"),
      info: "Салгахын өмнө үзүүр бүрийг тэмдэглэнэ. Холбосны дараа гол ба нэмэлт туйлын туйлшрал N–S ээлжилж байгааг луужингаар шалгана.",
      checks: [{ k: "pol", n: "Туйлшрал N–S ээлжлэх (луужин)", kind: "go", fix: true, on: "build", tool: "луужин", ref: "засварын дүрэм" }], fixN: "Холболтыг зөв болгох" },
    ap(1), ap(2), ap(3), ap(4), mp(1), mp(2), mp(3), mp(4),
    { k: "frame", n: "Остов", ru: "остов", fixed: true, crit: true,
      info: "Цутгамал ган — соронзон хэлхээний ярмо; туйл, МОП-ийн суудал, хамар, люк, агааржуулалт. Гэмтэл: хамар, МОП-ийн хүзүүвч, бамбайн суудлын ан цав.",
      checks: [{ k: "crk", n: "Ан цав (хамар, МОП, бамбайн суудал)", kind: "ndt", tool: "соронзон нунтгийн дефектоскоп", model: true },
        { k: "neck", n: "Бамбайн суудлын Ø (горловина)", u: "мм", nom: 670.03, ok: [670, 670.08], fix: [670, 670.5], d: 2, fixModel: true, side: 1, min: 670, tool: "нутромер", model: true }], fixN: "Наплавка хийж нүхлэх", repN: "Остовыг гологдуулах" },
  ];
}
// Харагдац: VIEWS + «Задарсан» (kit «Талбай»-г өөрөө нэмнэ)
const EXV = {
  K: { k: "k_ex", n: "Задарсан", dir: [-0.7, 0.55, -0.75], c: [0.05, 0.95, -0.5], h: [1.0, 0.8, 1.15], m: 0.95 },
  T: { k: "t_ex", n: "Задарсан", dir: [-0.62, 0.42, 0.9], c: [0.05, 1.3, 0], h: [1.55, 1.05, 0.75], m: 0.95 },
};
const scopeViews = (k) => [...VIEWS[k].map((v) => ({ k: v.k, n: v.n, dir: v.dir, c: v.c, h: v.h, m: v.m })), EXV[k]];
function asmDef(W, onChange) {
  const pk = partsK(), pt = partsT();
  const runOf = (list, k, fn) => { const p = list.find((x) => x.k === k); if (p) p.run = (t) => fn(clamp(fin(t), 0, 1)); };
  // ажилбарын дүрслэл: t = 0 — угсарсан төлөв, 1 — ажилбар хийгдсэн (задалсан) төлөв; ажлын байр баригдаагүй бол алгасна
  runOf(pk, "oil", (t) => { const S = W.S.K; if (S) for (const o of S.oil) { o.scale.y = Math.max(0.001, 1 - t); o.visible = t < 0.999; } });
  runOf(pt, "nut", (t) => { const S = W.S.T; if (S) { S.nut.position.x = 0.012 * t; S.nut.rotation.x = -t * 2.5 * TAU; } });
  runOf(pt, "conn", (t) => { const S = W.S.T; if (S) S.conn.visible = t < 0.5; });
  runOf(pt, "tilt", (t) => { const S = W.S.T; if (S) { S.sling.visible = t > 0.02; S.sling.position.y = 0.45 * (1 - t); S.sleeve.visible = t > 0.5; } });
  return {
    scopes: [
      { k: "K", n: "Дугуй-моторын блок", parts: pk, area: AREA.K, dir: VIEWS.K[0].dir, views: scopeViews("K"), make: (g) => buildK(W, g) },
      { k: "T", n: "ТЭД", parts: pt, area: AREA.T, dir: VIEWS.T[0].dir, views: scopeViews("T"), make: (g) => buildT(W, g) },
    ],
    seed: 118, title: "Зүтгэх мотор ЭД-118А", level: "ТР-3", defectRate: 0.25, minDefects: 2, onChange,
    intro: "Задлах дасгал — дараалал ба хэмжилт, угсрах дасгал — угсралтын хэмжилт. Эд анги дээр дарж үүргийг нь уншина уу.",
  };
}

/* ======================= лаборатори: задлах · хэмжих · угсрах (SGProAsm) + хүлээн авах туршилт ======================= */
const TEST = [
  { n: "Урагш эргэлт, нэрлэсэн горим (463 В, 720 А)", d: 3.2, I: MOT.In, dir: 1 },
  { n: "Ухрах эргэлт, нэрлэсэн горим", d: 3.2, I: MOT.In, dir: -1 },
  { n: "Коммутаци 1.5·Iн = 1080 А", d: 2.6, I: 1.5 * MOT.In, dir: 1 },
  { n: "Хэт хурд 2863 эрг/мин (1.25·nmax), 2 мин", d: 3.6, I: 0, dir: 1, over: true },
];
const SH0 = 0.004;                                   // сойз саармаг дээр: хоёр чиглэлийн эргэлтийн зөрүү ≈ 0.8 %
const LGROUPS = ["K0", "K1", "K2", "T0", "T1", "T2", "run", "legend"];
const BAD_RE = /^[KT]\.[a-z][a-z0-9_]{0,15}\.[sb]$/;
const THEORY = "<p><b>Ажиллах зарчим.</b> Якорийн ороомгийн дамжуулагч гол туйлын соронзон оронд байрлах тул Ампер хүч үүснэ; коллектор ба сойз туйлын доорх дамжуулагчийн гүйдлийн чиглэлийг тогтмол байлгаж моментыг нэг чиглэлтэй болгоно. Эргэх якорьт ЭМХ индукцлэгдэнэ: <b>E = c<sub>e</sub>Φn</b>, момент <b>M = c<sub>м</sub>ΦI − M₀</b> (c<sub>м</sub> = 9.55·c<sub>e</sub>). Хүчдэлийн тэгшитгэлээс <b>n = (U − IΣR − ΔU<sub>сойз</sub>) / c<sub>e</sub>Φ</b>, ΣR = 32.2 мОм, ΔU<sub>сойз</sub> ≈ 2 В.</p>" +
  "<p><b>Цуваа өдөөлт.</b> Өдөөлтийн ороомог якорьтой цуваа тул Φ = f(I): бага гүйдэлд Φ ∝ I, M ∝ I²; их гүйдэлд соронзон хэлхээ ханаж M ∝ I. Шинж нь «зөөлөн» — ачаалал ихсэхэд эргэлт буурч, зүтгэх хүч өснө; хөдлөх үед их момент өгч, дизель-генераторын чадлыг өргөн хурдны мужид ашиглана. Ачаалалгүй үед эргэлт хэт өсөх тул моторыг сул ажиллуулахыг хориглоно.</p>" +
  "<p><b>Тэжээл.</b> Дизель-генератор тогтмол чадалд ажиллана: U·I = P<sub>г</sub> (гипербол), хүчдэл U<sub>max</sub> = 700 В-оор хязгаарлагдана — <b>U = min(700, P<sub>г</sub>/I)</b>, P<sub>г</sub> ≈ 333 кВт нэг моторт.</p>" +
  "<p><b>Өдөөлт сулруулах.</b> Өдөөлтийн ороомгийг резистороор шунтлахад I<sub>в</sub> = β·I (β = 0.60 ба 0.36) болж Φ буурна → ижил гүйдэлд эргэлт, хурд өснө. Генераторын хүчдэл U<sub>max</sub>-д хүрсний дараа хурдыг цааш нэмэх арга.</p>" +
  "<p><b>Нэмэлт туйл ба коммутаци.</b> Сойзоор богиноссон секцийн гүйдэл чиглэлээ солих үед реактив ЭМХ ба якорийн урвалын ЭМХ оч гаргана. Геометр саармаг дээрх нэмэлт туйл (ороомог нь якорьтой цуваа) тэдгээрийг гүйдэлтэй пропорциональ нөхнө; моторын нэмэлт туйлын туйлшрал эргэлтийн чиглэлд араас нь ирэх гол туйлынхтай ижил. Жийргэвч, агаарын завсар өөрчлөгдвөл нөхөлт алдагдаж оч гарна. Коммутацийн зэрэг 1, 1¼, 1½, 2, 3; хүлээн авахад ≤ 1½.</p>" +
  "<p><b>Зүтгэх хүч ба хурд.</b> F = M·μ·η<sub>ш</sub>/R<sub>д</sub>, v = πD<sub>д</sub>n/(60μ)·3.6 км/ц, μ = 75/17 = 4.41 (m = 10, a<sub>w</sub> = 468.5 мм), D<sub>д</sub> = 1050 мм. Нэрлэсэн горимд (463 В, 720 А): n = 585 эрг/мин, M ≈ 4.98 кН·м, P₂ ≈ 305 кВт, η ≈ 91.5 %, v ≈ 26 км/ц, F ≈ 41 кН нэг тэнхлэгт (6 тэнхлэгт ≈ 245 кН).</p>" +
  "<p><b>Тэнхлэгт тулсан дүүжлэлт.</b> Мотор нэг талаараа моторын тэнхлэгийн холхивчоор (МОП) дугуйн хосын тэнхлэгт, нөгөө талаараа хамраараа тэрэгний рамд пүршээр тулна: жингийн тал орчим нь пүршгүй — энгийн, найдвартай, араа хоорондын зай тогтмол боловч замын цохилт мотор ба тэнхлэгт шууд ирнэ. МОП баббитан доторлогоотой, польстероор (ноосон зулхай) тосолно.</p>" +
  "<p><b>Засварын дэг.</b> Туйлын ороомгийн үзүүрийг салгахын өмнө тэмдэглэж, туйлыг байранд нь буцаана — агаарын завсар, жийргэвч, туйлшрал хадгалагдана; угсарсны дараа N–S ээлжлэлтийг луужингаар шалгана. МОП-ийн шапка остовтой хамт цооноглогдсон тул зөвхөн өөрийн дугаартай талд тавина. Шестернийг халуунаар (≤ 180 °C) конуст суулгана. Буруу «Тэнцсэн» шийдвэр хүлээн авах туршилтад илэрнэ: сойз баригчийн зай, нэмэлт туйлын завсар буруу бол оч; туйлшрал буруу бол мотор эргэхгүй.</p>" +
  "<p><small>* тэмдэгтэй хязгаар — сургалтын загварын утга. Бодит засварт мөрдөж буй баримт бичгийг (ТЭД-ийн засварын дүрэм, техникийн нөхцөл) баримтална.</small></p>";
function motorLab(X) {
  const KA = window.SGProAsm; if (!KA || !(KA.version >= 2)) throw new Error("SGProAsm v2 (lab-pro-asm.js) ачаалагдсангүй");
  const P = X.p;
  let run = false, test = null, phi = 0, nVis = 0, scope = "", zone = "", zKey = "", zT = 0, lastBars = null, labT = 0, runTxt = "", fxT = 0, sparkLvl = 0, polBad = false,
    chartT = 0, lastMode = "view", inCache = null, polDir = 1, exScope = "", exActs = 0, lastSc = "";
  const bad = new Set();                              // буруу «Тэнцсэн»-ээр мотор дотор үлдсэн гэмтэл: "T.bh2.b" (ажлын байр.эд анги.үе шат)
  const W = makeWorld(X, (b) => toggleRun(b == null ? !run : !!b));
  const V = W.V, T = W.T;
  // kit-ийн хэмжилтийн bars-ийг зөвхөн «Хэмжилтийн нормын ашиглалт» графикт харуулна (моторын шинжийн графиктай нэг талбай)
  const XA = Object.create(X);
  XA.bars = (l) => { lastBars = Array.isArray(l) && l.length ? l.slice(0, 40) : null; if (P.graph === "dev") X.bars(lastBars || []); };
  // Якорийн «Засварлах» нь хэмжилтээс хамаарна (хатаах / токарьдах / ховилдох): товч ба картад ерөнхий нэр (хариуг илчлэхгүй),
  // шийдвэр гарсны дараах мэдэгдэл, протоколын мөр, дефектийн актад засварлах бүсэд орсон хэмжилт бүрийн засварыг нэрлэнэ.
  let AK = null;
  const ARM_C = partsT().find((p) => p.k === "arm").checks;
  const inR = (r, v) => Array.isArray(r) && v >= (r[0] == null ? -Infinity : r[0]) - 1e-9 && v <= (r[1] == null ? Infinity : r[1]) + 1e-9;
  function armFix() {
    let st = null; try { st = AK && AK.state("T.arm"); } catch { st = null; }
    if (!st || !st.vals) return "";
    const out = [];
    for (const c of ARM_C) { const v = st.vals[c.k]; if (c.fixN && Number.isFinite(v) && !inR(c.ok, v) && inR(c.fix, v) && !out.includes(c.fixN)) out.push(c.fixN); }
    return out.join("; ");
  }
  const armSub = (t) => { if (typeof t !== "string" || !t.includes(ARM_FIX)) return t; const r = armFix(); return r ? t.split(ARM_FIX).join(r) : t; };
  XA.row = (cells) => X.row(Array.isArray(cells) ? cells.map(armSub) : cells);
  XA.note = (m, b) => X.note(armSub(m), b);
  XA.result = (h) => X.result(armSub(h));
  const KEYS = { K: partsK().filter((p) => !p.fixed), T: partsT().filter((p) => !p.fixed) };
  const KNOWN = new Set([...KEYS.K.map((p) => "K." + p.k), ...KEYS.T.map((p) => "T." + p.k), "K.ws", "T.frame"]);
  const DEF = asmDef(W, onAsm), A = KA.create(V, XA, DEF);
  AK = A;
  const DEV = (() => { try { return !!window.__LD || /[?&]labdev\b/.test(location.search); } catch { return false; } })();
  if (DEV) window.__prm = { V, A, W, def: DEF };                // зөвхөн ?labdev: харнессын draw call / mesh хэмжилтэд
  const stOf = (k) => { try { const s = A.state(k); return s && Number.isInteger(s.st) ? s.st : 0; } catch { return 0; } };
  const missing = () => KEYS[scope].filter((p) => stOf(p.k) !== 0).map((p) => `«${p.op ? p.nb : p.n}»`);
  const allIn = () => { if (inCache == null) inCache = missing().length === 0; return inCache; };
  const hasBad = (k, ph) => bad.has(`${scope}.${k}.${ph}`);
  function defects() {
    const D = { spark: 0, sh: SH0, pol: false, arm: false };
    if (scope !== "T") return D;
    for (let i = 1; i <= 4; i++) {
      if (hasBad("bh" + i, "s")) D.spark += 0.15;
      if (hasBad("bh" + i, "b")) { D.spark += 0.35; D.sh += 0.006; }
      if (hasBad("br" + i, "s")) D.spark += 0.2;
      if (hasBad("br" + i, "b")) D.spark += 0.3;
      if (hasBad("ap" + i, "b")) { D.spark += 0.3; D.sh += 0.008; }
      if (hasBad("mp" + i, "b")) D.sh += 0.012;
    }
    if (hasBad("arm", "s")) { D.spark += 0.3; D.arm = true; }
    if (hasBad("shc", "s") || hasBad("shd", "s") || hasBad("tilt", "b")) D.spark += 0.1;
    D.pol = hasBad("conn", "b");
    return D;
  }
  const kWarn = () => {
    const w = [];
    if (bad.has("K.mot.b")) w.push("МОП ба шүдний завсар нормоос гадуур — халах, шуугих");
    if (bad.has("K.lb1.s") || bad.has("K.lb2.s")) w.push("МОП-ийн баббит гэмтэлтэй — халах эрсдэл");
    if (bad.has("K.pol1.s") || bad.has("K.pol2.s")) w.push("Польстер элэгдсэн — тосолгоо хангалтгүй");
    if (bad.has("K.ws.s")) w.push("Арааны шүд гэмтэлтэй — шуугиан, цохилт");
    if (bad.has("K.gcl.s")) w.push("Кожухаас тос гоожиж байна");
    if (bad.has("K.sus.s")) w.push("Дүүжлүүрийн пүрш суусан");
    if (bad.has("K.oil.b")) w.push("Тосны түвшин нормоос гадуур — дутуу бол МОП ба араа халах, илүү бол лабиринтаар гоожих");
    return w;
  };
  const clearBad = (sk, ph) => { for (const x of [...bad]) if (x.startsWith(sk + ".") && (!ph || x.endsWith("." + ph))) bad.delete(x); };

  /* --- камер --- */
  const fly = (k, sec = 1.2) => { try { const r = V.fly(k, sec); if (r && r.catch) r.catch(() => {}); } catch {} };

  /* --- шошго (бүс тус бүрийн бүлэг; зөвхөн тухайн харагдацад, угсарсан, задраагүй үед) --- */
  const LB = (t, at, g, o = {}) => V.label(t, at, Object.assign({ group: g, px: 12 }, o));
  const xm = -0.385, xg = GX + 0.075, xc = XCUT + 0.01, xk = -0.345, RPIN = MEFF * MOT.zp / 2;
  LB("ТЭД ЭД-118А", [0, MY + 0.45, MZ - 0.02], "K0", { off: [0, 0.14, 0], prio: 2 }); LB("Дугуйн хос Ø1050", [-0.86, AY + 0.42, 0.25], "K0", { off: [0, 0.14, 0] });
  LB("Арааны бүрхүүл (кожух)", [0.6, AY + 0.4, 0.05], "K0", { off: [0.05, 0.14, 0] });
  LB("Пүршин дүүжлүүр", [0.04, MY + 0.33, MZ - 0.52], "K0", { off: [0, 0.14, 0] }); LB("Коллекторын люк", [-0.37, MY + 0.47, MZ], "K0", { off: [-0.12, 0.12, 0] });
  LB("Гүйлгэх стенд", [-0.795, ROLL.y + 0.06, -ROLL.z], "K0", { off: [0, 0.16, -0.12] });
  LB("Хөтлөх араа z = 17", [xg, MY + RPIN, MZ], "K1", { off: [0, 0.14, -0.1], prio: 2 }); LB("Хөтлөгдөх араа z = 75", [xg, AY + 0.32, 0.05], "K1", { off: [0, 0.16, 0.05], prio: 2 });
  LB("Кожух — тосны банн", [xg, AY - 0.4, 0.06], "K1", { off: [0, -0.1, 0.18] }); LB("Дугуйн хосын тэнхлэг", [xg, AY, 0], "K1", { off: [0, -0.04, 0.22] });
  LB("a_w = 468.5 мм · μ = 75/17 = 4.41", [xg, MY + 0.2, MZ], "K1", { off: [0, 0.3, 0.1], bg: "#0f172a", bgOpacity: 0.86, line: "#9fb3c8" });
  LB("Тэнхлэгийн хүзүүвч Ø201", [xm, AY, 0], "K2", { off: [0, 0.05, -0.02], prio: 2 }); LB("Остовын доторлогоо", [xm, AY + 0.07, -0.08], "K2", { off: [0, 0.16, -0.12] });
  LB("Шапкийн доторлогоо", [xm, AY + 0.08, 0.075], "K2", { off: [0, 0.18, 0.08] }); LB("Польстер", [xm, AY, 0.125], "K2", { off: [0, -0.07, 0.2] });
  LB("Тосны камер", [xm, AY - 0.06, 0.2], "K2", { off: [0, 0.02, 0.2] }); LB("Коллектор ба сойз", [xm, MY + 0.21, MZ], "K2", { off: [0, 0.14, 0] });
  LB("Остов", [0.12, TY + 0.44, 0.02], "T0", { off: [0, 0.12, 0], prio: 2 }); LB("Коллекторын люк", [-0.37, TY + 0.47, 0], "T0", { off: [-0.1, 0.12, 0] });
  LB("Холхивчийн бамбай", [-0.57, TY + 0.22, -0.2], "T0", { off: [-0.12, 0.1, -0.05] }); { const p = pp(CABLE_TH, rOut(CABLE_TH) + 0.05); LB("Гаргалгааны кабель", [-0.36, TY + p[1], p[0]], "T0", { off: [0, -0.12, -0.1] }); }
  LB("Хамар (дүүжлүүрийн чих)", [0.04, TY + 0.02, -0.58], "T0", { off: [0, 0.12, -0.1] }); LB("Засварын стенд", [-0.06, TY - 0.6, -0.27], "T0", { off: [-0.1, -0.06, -0.1] });
  const poleL = [0, 1, 2, 3].map((k) => { const p = pp(Math.PI / 4 + k * Math.PI / 2, 0.33); return LB("Гол туйл", [xc, TY + p[1], p[0]], "T1", { off: [0, 0.06 * Math.sign(p[1]), 0.06 * Math.sign(p[0])], prio: 2 }); });
  LB("Нэмэлт туйл", [xc, TY + 0.28, 0], "T1", { off: [0, 0.2, 0.02] }); LB("Якорь (сердечник Ø493)", [xc, TY + 0.06, 0.05], "T1", { off: [0, 0.02, 0.02] });
  { const p = pp(200 * D2R, 0.22); LB("Ховил дахь ороомог", [xc, TY + p[1], p[0]], "T1", { off: [0, -0.14, -0.15] }); }
  LB("Остов — ярмо", [xc, TY - 0.36, -0.02], "T1", { off: [0, -0.1, 0.12] });
  { const p = pp(30 * D2R, RA + 0.004); LB("Агаарын завсар 7 / 10 мм", [xc, TY + p[1], p[0]], "T1", { off: [0, 0.1, 0.12] }); }
  { const p = pp(225 * D2R, RK - 0.01); LB("Коллектор Ø400 (216 ялтас)", [xk, TY + p[1], p[0]], "T2", { off: [0, -0.1, -0.1], prio: 2 }); }
  LB("Сойз ЭГ-61А", [xk, TY + RK + 0.03, 0.005], "T2", { off: [0, 0.16, -0.05] }); LB("Сойз баригч", [xk, TY + 0.01, RK + 0.03], "T2", { off: [0, 0.12, 0.12] });
  LB("Даралтын пүрш", [xk, TY - RK - 0.06, 0.02], "T2", { off: [0, -0.1, 0.1] }); LB("Якорийн гол", [xk, TY, 0], "T2", { off: [0, 0.03, -0.12] });
  const runA = new T.Object3D(); V.root.add(runA);
  const runLab = V.label(" ", runA, { group: "run", px: 12, prio: 9, off: [0, 0, 0], bg: "#0f172a", bgOpacity: 0.88, color: "#ffffff", maxWidth: 2.4 });
  LB("Сум: цэнхэр — гол туйлын урсгал, улбар шар — нэмэлт туйлынх\nГүйдэл: улаан цэг — бидэн рүү, цэнхэр загалмай — биднээс, шар — коммутаци", [xc, TY - 0.36, 0], "legend", { px: 11, prio: 8, off: [0, 0, 0], bg: "#0f172a", bgOpacity: 0.86, color: "#e2e8f0", maxWidth: 2.6 });
  const polT = (dir) => { polDir = dir; const n = dir > 0 ? ["N", "S", "N", "S"] : ["S", "N", "S", "N"]; poleL.forEach((l, i) => l.set(`Гол туйл ${n[i]}`)); };

  /* --- ажлын байр, бүс (зүсэлт, шошго, FX) --- */
  function applyScope(k, force) {
    const nk = k === "T" ? "T" : "K"; if (nk === scope && !force) return;
    scope = nk; inCache = null;
    if (run) setRun(false, true);
    zone = ""; zKey = ""; W.clip(null);
    VIEW_BTN[scope].forEach((n, i) => { try { X.act("v" + (i + 1), { n }); } catch {} });
    syncZone(true);
  }
  // ажиллагааны шошгын байр (харагдац бүрийн дээд булан); бусад үед моторын дээр
  const RUNPOS = { t_cut: [XCUT + 0.02, TY + 0.4, -0.36], t_comm: [-0.36, TY + 0.31, 0.27], k_gear: [GX + 0.1, AY + 0.42, -0.72], k_mab: [-0.4, MY + 0.32, 0.32] };
  const tv = new T.Vector3(), cp = new T.Vector3(), dv = new T.Vector3();
  function detectZone() {
    if (!V.cc || !V.cc.getTarget) return "";
    V.cc.getTarget(tv); cp.copy(V.camera.position).sub(tv); const d = cp.length(); if (d < 1e-6) return ""; cp.divideScalar(d);
    for (const v of VIEWS[scope]) if (v.cut) { dv.set(v.dir[0], v.dir[1], v.dir[2]).normalize(); if (Math.hypot(tv.x - v.c[0], tv.y - v.c[1], tv.z - v.c[2]) < 0.14 && cp.dot(dv) > 0.62) return v.k; }
    const o = VIEWS[scope][0]; return Math.hypot(tv.x - o.c[0], tv.y - o.c[1], tv.z - o.c[2]) < 0.45 ? o.k : "";
  }
  const atRest = () => (A.mode === "view" || A.done) && !A.pending && A.ex < 0.001 && allIn();
  function syncZone(force) {
    zone = detectZone();
    const rest = atRest(), vi = VIEWS[scope].findIndex((v) => v.k === zone), cut = rest && vi >= 0 && P.cut !== false ? VIEWS[scope][vi].cut || null : null;
    const fx = scope === "T" && run && zone === "t_cut" && !!cut && !polBad && P.fx !== false;
    const key = [scope, zone, rest, !!cut, run, fx].join("|");
    if (!force && key === zKey) return; zKey = key;
    W.clip(cut);
    const rp = RUNPOS[zone]; if (rp) runA.position.set(rp[0], rp[1], rp[2]); else runA.position.set(0, (scope === "K" ? MY : TY) + 0.62, scope === "K" ? MZ : 0);
    const want = new Set(); if (rest && vi >= 0) want.add(scope + vi); if (run) want.add("run"); if (fx) want.add("legend");
    for (const g of LGROUPS) V.labelGroup(g, want.has(g));
    if (rest && (zone === "k_gear" || zone === "k_mab")) X.step(0);
  }

  /* --- ажиллуулах, хүлээн авах туршилт --- */
  const dirOf = () => (P.dir === "r" ? -1 : 1), betaOf = () => clamp(fin(P.beta, 1), 0.36, 1);
  function curOp() {
    const D = defects(), s = test && TEST[test.st];
    if (s && !s.over) return opPoint(s.I, 1, s.dir, D.sh);
    return opPoint(clamp(fin(P.I, MOT.In), MOT.Imin, MOT.Imax), betaOf(), dirOf(), D.sh);
  }
  const setPlayBtn = () => { try { X.act("run", { n: run ? "Зогсоох" : "Ажиллуулах", icon: run ? "pause" : "play", on: run }); } catch {} try { V.playing = run; } catch {} };
  function setRun(on, quiet) {
    run = !!on; if (!run) { test = null; polBad = false; }
    setPlayBtn(); zKey = ""; runTxt = "";
    if (!quiet && !run) X.note("Мотор зогслоо");
  }
  function toggleRun(on) {
    if (!on) { if (run) setRun(false); else setPlayBtn(); return; }
    if (run) return;
    if (A.mode !== "view" && !A.done) { X.note("Эхлээд задлах / угсрах дасгалыг дуусгана уу (эсвэл «Угсрах» товчоор дасгалаас гарна)", true); setPlayBtn(); return; }
    if (A.pending) { X.note("Эхлээд хэмжилтийн шийдвэрийг гаргана уу", true); setPlayBtn(); return; }
    inCache = null; const miss = missing();
    if (miss.length) { X.note("Бүрэн угсраагүй тул ажиллуулах боломжгүй — дутуу: " + (miss.length > 4 ? miss.slice(0, 4).join(", ") + ` (+${miss.length - 4})` : miss.join(", ")), true); setPlayBtn(); return; }
    if (A.ex > 0.001) try { A.explodeTo(0, 1); } catch {}
    polBad = defects().pol; run = true;
    if (scope === "T") { test = { st: 0, t: 0, res: [] }; X.result(null); X.note("Хүлээн авах туршилт эхэллээ: " + TEST[0].n); }
    else { const w = kWarn(); X.note(w.length ? "Гүйлгэх стенд: " + w[0] : "Дугуй-моторын блокийг гүйлгэх стенд дээр эргүүлж байна (обкатка)", w.length > 0); }
    if (polBad) X.note("Мотор эргэхгүй байна — гол туйлын туйлшрал буруу (ороомог хоорондын холболтыг шалгана уу)", true);
    setPlayBtn(); zKey = "";
  }
  function stageDone() {
    if (polBad) { finishTest(); test = null; setRun(false, true); return; }   // туйлшрал буруу — эргээгүй тул бусад шалгуур хийгдэхгүй
    const s = TEST[test.st], D = defects();
    if (s.over) test.res.push(D.arm ? 0 : 1);
    else if (test.st === 2) test.res.push(+sparkOf(opPoint(s.I, 1, 1, D.sh), D.spark).toFixed(3));
    else test.res.push(+opPoint(s.I, 1, s.dir, D.sh).n.toFixed(1));
    test.st++; test.t = 0;
    if (test.st < TEST.length) { X.note(TEST[test.st].n); return; }
    finishTest(); test = null;
  }
  function finishTest() {
    if (polBad) {
      X.result("<b>Хүлээн авах туршилт — ТЭНЦЭЭГҮЙ</b><br>Мотор эргэсэнгүй: гол туйлын туйлшрал N–S ээлжлээгүй (ороомог хоорондын холболт буруу) ✗<br>Холболтыг засаж, туйлшралыг луужингаар шалгаад дахин угсарна уу — бусад шалгуурыг хийх боломжгүй.");
      X.note("Хүлээн авах туршилт тэнцсэнгүй — мотор эргэсэнгүй (туйлшрал буруу)", true); X.step(4); return;
    }
    const [nF, nR, s15, os] = test.res, D = defects(), s1 = sparkOf(opPoint(MOT.In, 1, 1, D.sh), D.spark);
    const diff = Math.abs(nF - nR) / Math.max(1, (nF + nR) / 2) * 100, cal = Math.abs(nF / MOT.nn - 1) * 100;
    const ok0 = cal <= 3, ok1 = diff <= 4, ok2 = s1 < 0.5 && s15 < 0.5, ok3 = os === 1, all = ok0 && ok1 && ok2 && ok3;
    const m = (b) => (b ? "✓" : "✗");
    X.result(`<b>Хүлээн авах туршилт — ${all ? "ТЭНЦЛЭЭ" : "ТЭНЦЭЭГҮЙ"}</b><br>` +
      `1. Нэрлэсэн горим (463 В, 720 А): n = ${nF.toFixed(0)} эрг/мин, паспорт 585 ±3 % — зөрүү ${cal.toFixed(1)} % ${m(ok0)}<br>` +
      `2. Хоёр чиглэлийн эргэлт: урагш ${nF.toFixed(0)}, ухрах ${nR.toFixed(0)} эрг/мин — зөрүү ${diff.toFixed(1)} % (≤ 4 %*) ${m(ok1)}<br>` +
      `3. Коммутаци: I<sub>н</sub> — ${SPARK_G(s1)}, 1.5·I<sub>н</sub> — ${SPARK_G(s15)} балл (≤ 1½) ${m(ok2)}<br>` +
      `4. Хэт хурд 2863 эрг/мин, 2 мин: ${ok3 ? "бандаж, коллектор хэвийн" : "коллекторын ялтас хөдөлсөн — якорийг засварт буцаана"} ${m(ok3)}<br>` +
      `<small>* сургалтын загвар. Мотор цааш параметрийн (гүйдэл, өдөөлт, чиглэл) ажлын цэгт эргэлдэнэ.</small>`);
    X.note(all ? "Хүлээн авах туршилт амжилттай — мотор ашиглалтад тэнцлээ" : "Хүлээн авах туршилт тэнцсэнгүй — дүгнэлтийг харна уу", !all);
    X.step(4);
  }
  function setSpin(dt) {
    const S = W.S[scope]; if (!S) return;
    const D = defects(), s = test && TEST[test.st];
    let target = 0, o = null;
    if (run && !polBad) { if (s && s.over) target = 1.25 * MOT.nmax; else { o = curOp(); target = o.n; } }
    nVis += (target - nVis) * (1 - Math.exp(-dt / (target > nVis ? 0.9 : 0.6))); if (!run && nVis < 0.5) nVis = 0;
    const dir = s ? s.dir : dirOf(), slow = clamp(fin(P.slow, 0.04), 0.01, 1);
    if (dir !== polDir) { polDir = dir; polT(dir); }
    phi = (phi + nVis / 60 * TAU * slow * dt * dir) % (TAU * MOT.zg);
    S.spin.arm.rotation.x = -phi; S.spin.pin.rotation.x = -phi;
    if (scope === "K") { const w = phi * MOT.zp / MOT.zg; S.spin.ws.rotation.x = w; for (const r of S.rollers) r.rotation.x = -w * RW / ROLL.r; return; }
    const op = o || curOp(), kf = clamp(op.kf / MOT.kF, 0, 1.6), ki = s && s.over ? 0 : clamp(op.I / MOT.In, 0, 1.8);
    const lvl = run && !polBad && !(s && s.over) ? sparkOf(op, D.spark) : 0;
    sparkLvl = lvl;
    const rest = atRest(), fxOn = run && !polBad && zone === "t_cut" && rest && P.cut !== false && P.fx !== false;
    S.fx.update(dt, phi, dir, kf, ki, fxOn);
    // сойзны оч — зөвхөн дефекттэй (эсвэл зөвшөөрөгдөх хязгаарт ойртсон) үед
    S.fx.spark(lvl, dir, run && rest && nVis > 20 && (D.spark > 0.001 || lvl >= 0.25));
    if (fxOn) { fxT += dt; if (fxT > 2) X.step(6); }
  }
  function updRunLabel(dt) {
    labT += dt; if (labT < 0.25 || !run) return; labT = 0;
    const o = curOp(), s = test && TEST[test.st], ov = !!(s && s.over), w = scope === "K" ? kWarn() : [];
    const t = (s ? `Туршилт ${test.st + 1}/${TEST.length}: ${s.n}\n` : "") + (polBad ? "Эргэхгүй — туйлшрал буруу" :
      `n = ${nVis.toFixed(0)} эрг/мин · U = ${ov ? 0 : o.U.toFixed(0)} В · I = ${ov ? 0 : o.I.toFixed(0)} А\nM = ${ov ? "0.00" : (o.M / 1000).toFixed(2)} кН·м · v = ${(nVis * o.v / Math.max(1, o.n)).toFixed(1)} км/ц · F = ${ov ? "0.0" : (o.F / 1000).toFixed(1)} кН` +
      (scope === "T" ? `\nКоммутаци: ${ov ? "—" : SPARK_G(sparkLvl) + " балл"}` : w.length ? `\nАнхаар: ${w[0]}` : "") +
      (!ov && o.n > MOT.nmax ? `\nn > n_max (${MOT.nmax}) — хориотой горим` : ""));
    if (t !== runTxt) { runTxt = t; runLab.set(t); }
  }

  /* --- график --- */
  function chartCfg() {
    const g = P.graph || "nI";
    if (g === "dev") { X.chartCfg(Object.assign({ type: "line", series: [], logy: false, xr: null }, A.chart)); X.bars(lastBars || []); return; }
    X.bars(null);
    const ser = [{ n: "β = 100 %", c: "#2563eb" }, { n: "β = 60 %", c: "#0d9488" }, { n: "β = 36 %", c: "#d97706" }, { n: "Ажлын цэг", c: "#dc2626" }];
    const cfg = g === "MI" ? { x: "I, А", y: "M, кН·м", xr: [100, 1200], yr: [0, 11], lines: [{ x: MOT.In, n: "I_н", c: "#64748b" }] }
      : g === "Fv" ? { x: "v, км/ц", y: "F, кН (нэг тэнхлэг)", xr: [0, 130], yr: [0, 90], lines: [{ x: 100, n: "v_max", c: "#64748b" }] }
      : { x: "I, А", y: "n, эрг/мин", xr: [100, 1200], yr: [0, 3200], lines: [{ y: MOT.nmax, n: "n_max", c: "#dc2626" }, { x: MOT.In, n: "I_н", c: "#64748b" }] };
    X.chartCfg(Object.assign({ type: "line", logy: false, series: ser }, cfg));
    [1, 0.6, 0.36].forEach((b, si) => {
      const pts = [];
      for (let I = MOT.Imin; I <= MOT.Imax + 1e-6; I += 25) {
        const o = opPoint(I, b); if (g === "nI" ? o.n > 3200 : g === "Fv" ? o.v > 130 : false) continue;
        const p = g === "MI" ? [I, o.M / 1000] : g === "Fv" ? [o.v, o.F / 1000] : [I, o.n]; pts.push([+p[0].toFixed(2), +p[1].toFixed(3)]);
      }
      X.plotSet(si, pts);
    });
    chartPt();
  }
  function chartPt() {
    const g = P.graph || "nI"; if (g === "dev") return;
    const o = curOp(), p = g === "MI" ? [o.I, o.M / 1000] : g === "Fv" ? [o.v, o.F / 1000] : [o.I, o.n];
    X.plotSet(3, [[+p[0].toFixed(2), +p[1].toFixed(3)]]);
  }

  /* --- kit-ийн үзэгдэл --- */
  function onAsm(ev) {
    if (!ev || typeof ev !== "object") return;
    inCache = null; zKey = "";
    const sk = ev.scope === "T" ? "T" : "K";
    if (ev.type === "scope") applyScope(ev.k);
    else if (ev.type === "mode") {
      const m = String(ev.mode);
      // өөр ажлын байрт дасгал эхэлбэл kit өмнөхийг цуцалж угсарсан болгоно — тэр ажлын байрын тэмдэглэлийг цэвэрлэнэ
      if (m !== "view" && lastMode !== "view" && lastSc && lastSc !== sk) clearBad(lastSc, null);
      if (m === "strip") clearBad(sk, null);                         // шинэ задлах дасгал — шинэ seed
      else if (m === "build") clearBad(sk, lastMode === "strip" && lastSc === sk ? "b" : null);
      lastMode = m; if (m !== "view") lastSc = sk; exScope = m === "view" ? "" : sk; exActs = 0;
      if (m !== "view") { if (run) { setRun(false, true); X.note("Мотор зогслоо — дасгал эхэллээ"); } if (P.graph !== "dev") { X.setParam("graph", "dev"); chartCfg(); } }
    } else if (ev.type === "verdict") {
      const key = `${sk}.${String(ev.k)}.${A.mode === "build" ? "b" : "s"}`;
      if (BAD_RE.test(key)) { if (ev.code === "ok" && ev.ok === false) bad.add(key); else bad.delete(key); }
    } else if (ev.type === "explode") { if (run && fin(ev.t, 0) > 0.001) { setRun(false, true); X.note("Мотор зогслоо — задралын харагдац"); } }
    else if (ev.type === "remove" || ev.type === "place") { if (sk === exScope) exActs++; }
    else if (ev.type === "done" && sk === exScope && exActs > 0) X.step(ev.mode === "build" ? 3 : sk === "T" ? 2 : 1);
  }

  /* --- гэрээ --- */
  const I = {
    title: "Зүтгэх мотор ЭД-118А: дугуй-моторын блок ба ТЭД-ийг задлах, хэмжих, угсрах, хүлээн авах туршилт",
    goal: "Тэнхлэгт тулсан дүүжлэлттэй <b>дугуй-моторын блок</b> ба <b>ЭД-118А зүтгэх моторыг</b> технологийн дарааллаар задалж, эд анги бүрийн техникийн хяналтын хэмжилтээр <b>Тэнцсэн / Засварлах / Солих</b> шийдвэр гаргах; буцааж угсарч угсралтын хэмжилт (агаарын завсар, сойзны даралт, туйлшрал, МОП-ийн завсар, шүдний завсар) хийх; <b>хүлээн авах туршилт</b>-аар моторыг шалгаж, цуваа өдөөлттэй моторын <b>n(I), M(I)</b> шинж, нэмэлт туйлын үүрэг, өдөөлт сулруулахын нөлөөг судлах.",
    kit: ["ЭД-118А зүтгэх мотор (2ТЭ116), дугуйн хос Ø1050 мм, араа 75/17", "Гүйлгэх стенд, засварын стенд, кантователь, кран ≥ 5 т", "Мегаомметр 1000 В, микроомметр, индикатор, щуп, штангенциркуль, динамометр", "Гидросъёмник, индукцийн халаагуур, соронзон нунтгийн ба хэт авиан дефектоскоп"],
    theory: THEORY,
    safety: "Ажлын өмнө зүтгүүрийг бэхэлж, хүчний хэлхээний хүчдэлийг тасалж газардуулга тавина, аккумуляторын батарейг салгана. Кран, траверсаар өргөхөд ачааны доор бүү зогс; рым-болтыг бүрэн шургуулна. Шестернийг халаахад (≤ 180 °C) халуунаас хамгаалах бээлий өмсөнө. Мегаомметрийн (1000 В) хэмжилтийн дараа ороомгийг газардуулж цэнэгийг гаргана. Коллекторын нүүрсний тоосноос амьсгалын хамгаалалт хэрэглэнэ. Туршилтын стенд дээр эргэлдэх хэсгийн хашлагыг хааж, хэт хурдны туршилтын үед хүн ойртуулахгүй.",
    steps: ["«Шүдэрт дамжуулга», «МОП ба польстер» огтлолоор дугуй-моторын блокийн бүтцийг танин мэдэх",
      "Дугуй-моторын блокийг тос юүлэхээс эхлэн задалж, хэмжилтээр шийдвэр гаргах",
      "«ТЭД» ажлын байранд моторыг задалж якорь, бамбай, сойз баригч, сойзыг хэмжих",
      "Угсрах дасгал: угсралтын хэмжилт (агаарын завсар, сойзны даралт, туйлшрал, явалт) хийх",
      "«Ажиллуулах» — ТЭД-ийн хүлээн авах туршилт: хоёр чиглэлийн эргэлт, коммутаци, хэт хурд",
      "Гүйдэл ба өдөөлт сулруулах шатыг өөрчилж n(I), M(I), F(v) шинжийг судлах",
      "«Хөндлөн зүсэлт»-д гол ба нэмэлт туйлын соронзон урсгал, якорийн гүйдлийн чиглэлийг ажиглах"],
    params: [
      ...A.params(),
      { k: "I", n: "Якорийн гүйдэл I", u: "А", min: MOT.Imin, max: MOT.Imax, step: 10, v: MOT.In },
      { k: "beta", n: "Өдөөлт сулруулах", opts: BETAS, v: "1" },
      { k: "dir", n: "Эргэлтийн чиглэл", opts: [["f", "Урагш"], ["r", "Ухрах (реверс)"]], v: "f" },
      { k: "graph", n: "График", opts: [["nI", "n(I) — эргэлтийн шинж"], ["MI", "M(I) — моментийн шинж"], ["Fv", "F(v) — зүтгэх шинж"], ["dev", "Хэмжилтийн нормын ашиглалт"]], v: "nI" },
      { k: "slow", n: "Эргэлтийн дүрслэл", opts: [["0.04", "Удаашруулсан ×0.04"], ["0.15", "Удаашруулсан ×0.15"], ["1", "Бодит хурд"]], v: "0.04" },
      { k: "cut", n: "Огтлол (харагдацад)", bool: true, v: true },
      { k: "fx", n: "Соронзон урсгал ба гүйдэл (зүсэлтэд)", bool: true, v: true },
      { k: "lbl", n: "Шошго", bool: true, v: true },
    ],
    actions: [...A.actions(), { k: "run", n: "Ажиллуулах", icon: "play", pri: true },
      { k: "v1", n: VIEW_BTN.K[0], icon: "eye" }, { k: "v2", n: VIEW_BTN.K[1], icon: "eye" }, { k: "v3", n: VIEW_BTN.K[2], icon: "eye" }],
    chart: { x: "I, А", y: "n, эрг/мин", type: "line", series: [{ n: "β = 100 %", c: "#2563eb" }, { n: "β = 60 %", c: "#0d9488" }, { n: "β = 36 %", c: "#d97706" }, { n: "Ажлын цэг", c: "#dc2626" }] },
    cols: A.cols,
    reset() {
      if (run) setRun(false, true);
      try { A.reset(); } catch (err) { console.error(err); }
      bad.clear(); test = null; phi = 0; nVis = 0; inCache = null; lastMode = "view"; polT(dirOf()); try { V.labels(P.lbl !== false); } catch {}
      applyScope(A.scope, true); setPlayBtn(); fly(VIEWS[scope][0].k, 0.8); chartCfg();
    },
    onParam(k, v) {
      if (A.onParam(k, v)) { inCache = null; zKey = ""; if (A.scope !== scope) applyScope(A.scope); return; }
      if (k === "I" || k === "beta" || k === "dir") {
        if (k === "dir") polT(dirOf()); chartCfg(); X.step(5);
        const o = curOp(); if (k !== "dir" && o.n > MOT.nmax) X.note(`n = ${o.n.toFixed(0)} эрг/мин > n_max ${MOT.nmax} — хориотой горим: гүйдлийг нэмэх эсвэл өдөөлт сулруулахыг багасгана уу`, true);
      }
      else if (k === "graph") chartCfg();
      else if (k === "cut" || k === "fx") zKey = "";
      else if (k === "lbl") try { V.labels(!!v); } catch {}
    },
    onAction(k, down) {
      if (k === "a_explode" || k === "a_assemble") { A.onAction(k, down); inCache = null; zKey = ""; fly(k === "a_explode" ? EXV[scope].k : VIEWS[scope][0].k, 1.4); return; }
      if (A.onAction(k, down)) { inCache = null; zKey = ""; return; }
      if (k === "run") toggleRun(!run);
      else if (k === "v1" || k === "v2" || k === "v3") fly(VIEWS[scope][+k[1] - 1].k, 1.3);
    },
    tick(dt) {
      dt = clamp(fin(dt, 0), 0, 0.1);
      try { A.tick(dt); } catch (err) { console.error(err); }
      if (A.scope !== scope) applyScope(A.scope);
      if (run && ((A.mode !== "view" && !A.done) || A.pending || !allIn())) { setRun(false, true); X.note("Мотор зогслоо — угсралт өөрчлөгдсөн", true); }
      if (test) { test.t += dt; if (test.t >= TEST[test.st].d) stageDone(); }
      zT += dt; if (zT > 0.12) { zT = 0; syncZone(false); }
      setSpin(dt); updRunLabel(dt);
      if (run) { chartT += dt; if (chartT > 0.3) { chartT = 0; chartPt(); } }
    },
    read() {
      const o = curOp(), s = test && TEST[test.st], ov = !!(s && s.over);
      return [...A.read(), ["Хүчдэл U", nf(o.U, 0), "В"], ["Гүйдэл I", nf(ov ? 0 : o.I, 0), "А"], ["ЭМХ E", nf(o.E, 0), "В"], ["Эргэлт n", nf(run ? nVis : o.n, 0), "эрг/мин"],
        ["Момент M", nf(ov ? 0 : o.M / 1000, 2), "кН·м"], ["Чадал P₂", nf(ov ? 0 : o.P2 / 1000, 0), "кВт"], ["АҮК η", nf(o.eta * 100, 1), "%"], ["Хурд v", nf(o.v, 1), "км/ц"],
        ["Зүтгэх хүч F (нэг тэнхлэг)", nf(ov ? 0 : o.F / 1000, 1), "кН"],
        ["Эргэлтийн хязгаар", ov ? "хэт хурдны сорил (1.25·n_max)" : o.n > MOT.nmax ? `n > n_max (${MOT.nmax}) — хориотой горим` : `n ≤ n_max (${MOT.nmax}) — зөвшөөрөгдөх`],
        ["Коммутаци", run && scope === "T" && !polBad && !ov ? SPARK_TXT(sparkLvl) : "—"],
        ["Мотор", run ? (polBad ? "Эргэхгүй (туйлшрал буруу)" : test ? `Хүлээн авах туршилт ${test.st + 1}/${TEST.length}` : "Ажиллаж байна") : "Зогссон"]];
    },
    busy: () => run || !!A.busy(),
    snap: () => {
      const s = { a: A.snap(), r: run ? 1 : 0 };
      if (bad.size) s.b = [...bad].sort();
      if (test) { s.ts = test.st; s.tt = +test.t.toFixed(2); s.tr = test.res.slice(); }
      return s;
    },
    load(s) {
      if (!s || typeof s !== "object") return;
      if (s.a && typeof s.a === "object") try { A.load(s.a); } catch (err) { console.error(err); }
      if (A.scope !== scope) applyScope(A.scope);
      inCache = null; zKey = "";
      // дасгал аль ажлын байрт явагдаж буйг kit-ийн snap.x-ээс (одоогийн ажлын байр «зөвхөн үзэх» байж болно)
      let ax = null; try { ax = A.snap(); } catch { ax = null; }
      const am = ax && (ax.m === 1 || ax.m === 2) ? ax.m : 0;
      lastMode = am === 1 ? "strip" : am === 2 ? "build" : "view"; lastSc = exScope = am ? ["K", "T"][ax.x] || "" : ""; exActs = 0;
      bad.clear(); if (Array.isArray(s.b)) for (const x of s.b.slice(0, 120)) if (typeof x === "string" && BAD_RE.test(x) && KNOWN.has(x.slice(0, -2))) bad.add(x);
      const want = s.r === 1 || s.r === true;
      if (want && !run && (A.mode === "view" || A.done) && !A.pending && allIn()) { run = true; polBad = defects().pol; setPlayBtn(); }
      else if (!want && run) setRun(false, true);
      test = null;
      if (run && scope === "T" && Number.isInteger(s.ts) && s.ts >= 0 && s.ts < TEST.length && Array.isArray(s.tr) && s.tr.length === s.ts) {
        const tr = s.tr.map((x) => fin(x, -1));
        if (tr.every((x) => x >= 0 && x <= 10000)) test = { st: s.ts, t: clamp(fin(s.tt, 0), 0, TEST[s.ts].d), res: tr };
      }
      if (run) { const s2 = test && TEST[test.st]; nVis = polBad ? 0 : s2 && s2.over ? 1.25 * MOT.nmax : curOp().n; } // заалт snap-ийн дараа ижил
    },
    dispose() { if (DEV && window.__prm && window.__prm.V === V) delete window.__prm; try { A.dispose(); } catch {} try { runLab.remove(); runA.removeFromParent(); } catch {} W.dispose(); try { V.dispose(); } catch {} },
  };
  applyScope(A.scope, true);
  polT(1);
  return I;
}
L.sim("prm", (X, mode) => motorLab(X, mode));
})();
