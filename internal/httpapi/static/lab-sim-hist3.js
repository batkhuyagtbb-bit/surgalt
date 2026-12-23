/* surgalt.mn — «hist» хөдөлгүүрийн 3-р багц: эдийн түвшний мэргэжлийн 3D загвар (SGLab.histKit дээр, three r187 / SGPro).
   fat        — «Өөхөн эд»: цагаан өөхний блок (жинтэй Вороной хуваалтаар олон өнцөгт нэг дуслант эсүүд, бөөгнөрөл, таславч,
                судас, мэдрэл, хялгасан судасны сүлжээ, торлог ширхэг, стромын эс), хүрэн ба шаргал өөхтэй харьцуулалт,
                липидийн нөөцийн удирдлага (хооллосон ↔ өлсгөлөн), өөхний эсийн захын хэт томруулсан оруулга.
   connective — «Нягт холбогч эд»: шөрмөсний шатлал (тропоколлаген → фибрил → ширхэг → багц → шөрмөс), ачааллын муруй,
                холбоос, апоневроз, уян холбоос, нягт жигд бус ба сул холбогч эд, энтез ба булчин–шөрмөсний холбоос.
   organ      — «Эрхтний бичил нэгж»: элэгний дэлбэн, нефрон, уушгины цулцангууд, гэдэсний сэглэр.
   Энэ файл lab-sim-hist.js-ийн дараа (эсвэл өмнө) ачаалагдаж болно: SGLab.histKit оноогдох мөчид үзэгдлүүдээ бүртгэнэ.
   Нэгж: үзэгдэл бүр W.um-аар (1 нэгж = хэдэн мкм); томруулсан оруулга бүр өөрийн бүс (zone)-тэй. Санамсаргүй тоо — зөвхөн seed-тэй. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;

/* ======================= ерөнхий туслах ======================= */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const sstep = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const TAU = Math.PI * 2;
const RM = (() => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { return false; } })();
const fin = (v, d = 0) => { v = +v; return Number.isFinite(v) ? v : d; };
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return String(+v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2))); };
const fmtLen = (um) => (um >= 1000 ? nf(um / 1000) + " мм" : um >= 1 ? nf(um) + " мкм" : nf(um * 1000) + " нм");
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const U = () => L.histKit.util;
const md = () => ({ p: [], i: [] });
const flipMD = (d) => { for (let k = 0; k < d.i.length; k += 3) { const t = d.i[k + 1]; d.i[k + 1] = d.i[k + 2]; d.i[k + 2] = t; } return d; };
const nrm3 = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const add3 = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];

// Цилиндр (a → b), r0/r1 — хоёр үзүүрийн радиус; open — үзүүрийн таггүй (үе мөчний бөмбөлөг хаадаг сүлжээнд)
function cylMD(a, b, r0, r1, rad, open) {
  const d = md(), t = nrm3([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), u = nrm3(crs(t, Math.abs(t[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), w = crs(t, u);
  for (const [c, r] of [[a, r0], [b, r1]]) for (let j = 0; j < rad; j++) { const q = (j / rad) * TAU, cs = Math.cos(q) * r, sn = Math.sin(q) * r; d.p.push(c[0] + u[0] * cs + w[0] * sn, c[1] + u[1] * cs + w[1] * sn, c[2] + u[2] * cs + w[2] * sn); }
  for (let j = 0; j < rad; j++) { const j1 = (j + 1) % rad; d.i.push(j, j1, rad + j1, j, rad + j1, rad + j); }
  if (open) return d;
  const ca = d.p.length / 3; d.p.push(...a); const cb = ca + 1; d.p.push(...b);
  for (let j = 0; j < rad; j++) { const j1 = (j + 1) % rad; d.i.push(ca, j1, j, cb, rad + j, rad + j1); }
  return d;
}
// Хугаралтай шугамын дагуух хаалттай хоолой (зэрэгцээ шилжүүлэлтийн хүрээ): rf — тоо эсвэл (t)=>r; closed — гогцоо
function polyTube(pts, rf, rad, closed) {
  const n = pts.length, d = md(), R = typeof rf === "number" ? () => rf : rf;
  const tg = pts.map((p, k) => { const a = pts[closed ? (k - 1 + n) % n : Math.max(0, k - 1)], b = pts[closed ? (k + 1) % n : Math.min(n - 1, k + 1)]; return nrm3([b[0] - a[0], b[1] - a[1], b[2] - a[2]]); });
  let N = nrm3(crs(crs(tg[0], Math.abs(tg[0][1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]), tg[0]));
  for (let k = 0; k < n; k++) {
    const t = tg[k], dp = dot3(N, t); N = nrm3([N[0] - t[0] * dp, N[1] - t[1] * dp, N[2] - t[2] * dp]); const B = crs(t, N), r = R(n > 1 ? k / (n - 1) : 0), p = pts[k];
    for (let j = 0; j < rad; j++) { const q = (j / rad) * TAU, cs = Math.cos(q) * r, sn = Math.sin(q) * r; d.p.push(p[0] + N[0] * cs + B[0] * sn, p[1] + N[1] * cs + B[1] * sn, p[2] + N[2] * cs + B[2] * sn); }
  }
  const segs = closed ? n : n - 1;
  for (let k = 0; k < segs; k++) { const k1 = (k + 1) % n; for (let j = 0; j < rad; j++) { const j1 = (j + 1) % rad, a = k * rad + j, b = k * rad + j1, c = k1 * rad + j, e = k1 * rad + j1; d.i.push(a, b, e, a, e, c); } }
  if (!closed) { const c0 = d.p.length / 3; d.p.push(...pts[0]); const c1 = c0 + 1; d.p.push(...pts[n - 1]); for (let j = 0; j < rad; j++) { const j1 = (j + 1) % rad; d.i.push(c0, j1, j, c1, (n - 1) * rad + j, (n - 1) * rad + j1); } }
  return d;
}
// Хаалттай профилийн цагираг эргэлтийн бие (prof [[r, y], …] — (r, y) хавтгайд цагийн зүүний эсрэг)
function ringLatheMD(prof, rad) {
  const d = md(), n = prof.length;
  for (const [r, y] of prof) for (let j = 0; j < rad; j++) { const a = (j / rad) * TAU; d.p.push(Math.cos(a) * r, y, Math.sin(a) * r); }
  for (let k = 0; k < n; k++) { const k1 = (k + 1) % n; for (let j = 0; j < rad; j++) { const j1 = (j + 1) % rad, a0 = k * rad + j, a1 = k * rad + j1, b0 = k1 * rad + j, b1 = k1 * rad + j1; d.i.push(a0, b0, a1, a1, b0, b1); } }
  return d;
}
// Нэгж бөмбөрцгийн тор (икосаэдр, давхардсан оройгүй) — det бүрээр нэг удаа
const SPH = new Map();
function sphTpl(T, BGU, det) {
  let s = SPH.get(det); if (s) return s;
  const d = U().fromThree(T, new T.IcosahedronGeometry(1, det), BGU), p = Float32Array.from(d.p);
  for (let k = 0; k < p.length; k += 3) { const l = Math.hypot(p[k], p[k + 1], p[k + 2]) || 1; p[k] /= l; p[k + 1] /= l; p[k + 2] /= l; }
  s = { p, i: d.i, n: p.length / 3 }; SPH.set(det, s); return s;
}
const ellMD = (T, BGU, det, rx, ry, rz, c = [0, 0, 0]) => { const s = sphTpl(T, BGU, det), d = { p: new Array(s.p.length), i: s.i.slice() }; for (let k = 0; k < s.p.length; k += 3) { d.p[k] = c[0] + s.p[k] * rx; d.p[k + 1] = c[1] + s.p[k + 1] * ry; d.p[k + 2] = c[2] + s.p[k + 2] * rz; } return d; };
// Октаэдр (8 гурвалжин) — алсаас харагдах жижиг бөмбөлөг (lo түвшинд үе мөч, варикоз)
const octMD = (r, c = [0, 0, 0]) => ({ p: [c[0] + r, c[1], c[2], c[0] - r, c[1], c[2], c[0], c[1] + r, c[2], c[0], c[1] - r, c[2], c[0], c[1], c[2] + r, c[0], c[1], c[2] - r], i: [0, 2, 4, 2, 1, 4, 1, 3, 4, 3, 0, 4, 2, 0, 5, 1, 2, 5, 3, 1, 5, 0, 3, 5] });
// капсул (y тэнхлэгийн дагуу, нийт урт h, радиус r)
const capsProf = (r, h, n = 5) => { const o = [[0, -h / 2]]; for (let i = 1; i <= n; i++) { const a = (i / n) * Math.PI / 2; o.push([Math.sin(a) * r, -h / 2 + r - Math.cos(a) * r]); } for (let i = n; i >= 1; i--) { const a = (i / n) * Math.PI / 2; o.push([Math.sin(a) * r, h / 2 - r + Math.cos(a) * r]); } o.push([0, h / 2]); return o; };

/* ======================= гүдгэр олон талст: хагас огторгуйгаар хайрцгийг тайрах ======================= */
// planes — [nx, ny, nz, d] (n·p ≤ d). Буцаах: талууд (гаднаас харахад цагийн зүүний эсрэг дараалсан оройн жагсаалт)
function convexPoly(b0, b1, planes) {
  const [x0, y0, z0] = b0, [x1, y1, z1] = b1;
  let F = [[[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]],
    [[x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0]], [[x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [x1, y0, z0]], [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]]];
  for (const [nx, ny, nz, dd] of planes) {
    const nF = [], cut = [];
    for (const f of F) {
      const out = [], m = f.length;
      for (let i = 0; i < m; i++) {
        const a = f[i], b = f[(i + 1) % m], da = nx * a[0] + ny * a[1] + nz * a[2] - dd, db = nx * b[0] + ny * b[1] + nz * b[2] - dd;
        if (da <= 0) out.push(a);
        if ((da <= 0) !== (db <= 0)) { const t = da / (da - db), p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; out.push(p); cut.push(p); }
      }
      if (out.length >= 3) nF.push(out);
    }
    if (cut.length >= 3) {
      const c = [0, 0, 0]; for (const p of cut) { c[0] += p[0]; c[1] += p[1]; c[2] += p[2]; } c[0] /= cut.length; c[1] /= cut.length; c[2] /= cut.length;
      const n = [nx, ny, nz], u = nrm3(crs(n, Math.abs(ny) < 0.9 ? [0, 1, 0] : [1, 0, 0])), v = crs(n, u);
      const srt = cut.map((p) => { const q = [p[0] - c[0], p[1] - c[1], p[2] - c[2]]; return [Math.atan2(dot3(q, v), dot3(q, u)), p]; }).sort((a, b) => a[0] - b[0]);
      const poly = []; for (const [, p] of srt) { const l = poly[poly.length - 1]; if (!l || Math.hypot(l[0] - p[0], l[1] - p[1], l[2] - p[2]) > 1e-9) poly.push(p); }
      if (poly.length > 2 && Math.hypot(poly[0][0] - poly[poly.length - 1][0], poly[0][1] - poly[poly.length - 1][1], poly[0][2] - poly[poly.length - 1][2]) < 1e-9) poly.pop();
      // u × v = n тул өнцгөөр эрэмбэлсэн нь n-ээс харахад цагийн зүүний эсрэг
      if (poly.length >= 3) nF.push(poly);
    }
    F = nF; if (!F.length) break;
  }
  return F;
}
// Талуудаас давхардсан оройгүй хаалттай тор
function polyMD(F) {
  const d = md(), mp = new Map(), id = (p) => { const k = Math.round(p[0] * 1e7) + "," + Math.round(p[1] * 1e7) + "," + Math.round(p[2] * 1e7); let i = mp.get(k); if (i === undefined) { i = d.p.length / 3; d.p.push(p[0], p[1], p[2]); mp.set(k, i); } return i; };
  for (const f of F) { const ix = f.map(id); for (let k = 1; k < ix.length - 1; k++) if (ix[0] !== ix[k] && ix[k] !== ix[k + 1] && ix[0] !== ix[k + 1]) d.i.push(ix[0], ix[k], ix[k + 1]); }
  return d;
}
const polyVol = (F) => { let v = 0; for (const f of F) for (let k = 1; k < f.length - 1; k++) v += dot3(f[0], crs(f[k], f[k + 1])); return v / 6; };
// Бөмбөрцгийн чиглэл d-д зөөлөн (soft-min) олон талстын радиус: pl — [nx, ny, nz, h, …] (төвөөс хавтгай хүртэлх зай h > 0)
function polyR(dx, dy, dz, pl, sh) {
  let m = Infinity; const n = pl.length;
  for (let k = 0; k < n; k += 4) { const c = pl[k] * dx + pl[k + 1] * dy + pl[k + 2] * dz; if (c > 1e-4) { const t = pl[k + 3] / c; if (t < m) m = t; } }
  if (!(m < Infinity)) return 0;
  const kk = sh / m; let s = 0;
  for (let k = 0; k < n; k += 4) { const c = pl[k] * dx + pl[k + 1] * dy + pl[k + 2] * dz; if (c > 1e-4) { const t = pl[k + 3] / c; if (t - m < 8 / kk) s += Math.exp(-kk * (t - m)); } }
  return m - Math.log(s) / kk;
}

/* ======================= үзэгдлийн нийтлэг суурь ======================= */
function base(W) {
  const T = W.T, u = U();
  const v3 = (x, y, z) => new T.Vector3(x, y, z), M4 = () => new T.Matrix4();
  const qUp = (n) => new T.Quaternion().setFromUnitVectors(v3(0, 1, 0), v3(n[0], n[1], n[2]).normalize());
  const mat = (p, q, s) => M4().compose(v3(p[0], p[1], p[2]), q || new T.Quaternion(), typeof s === "number" ? v3(s, s, s) : v3(...(s || [1, 1, 1])));
  const geo = (d) => (d.isBufferGeometry ? d : u.toGeo(T, d));
  // key, md|geo, материал, {ms (instancing), level, grp, noCap, noClip, parent, sec (огтлолын нарийн геометр), proxy, m4, dir, S}
  const addM = (key, d, p, o = {}) => {
    if (o.ms && !o.ms.length) return null;
    const g = geo(d), set = W.mats(Object.assign({ level: o.level || 0 }, p, o.noClip ? { noClip: true } : null, o.dir ? { dir: o.dir } : null));
    let mesh;
    if (o.ms) { mesh = new T.InstancedMesh(g, set.f, o.ms.length); o.ms.forEach((m, i) => mesh.setMatrixAt(i, m)); mesh.instanceMatrix.needsUpdate = true; mesh.computeBoundingSphere(); mesh.computeBoundingBox(); }
    else mesh = new T.Mesh(g, set.f);
    if (o.m4) o.m4.decompose(mesh.position, mesh.quaternion, mesh.scale);
    if (o.noClip) mesh.userData.noClip = true;
    const S = W.add(key, mesh, { set, level: o.level || 0, grp: o.grp || "", noCap: o.noCap, parent: o.parent, sec: o.sec ? geo(o.sec) : null, proxy: o.proxy ? geo(o.proxy) : null });
    if (o.S) Object.assign(S, o.S);
    return S;
  };
  // InstancedMesh-ийн хувилбаруудыг шинэчлэх (огтлолын эх матриц ч шинэчлэгдэнэ)
  const setInst = (S, ms) => { if (!S) return; const m = S.mesh; for (let i = 0; i < ms.length && i < m.count; i++) m.setMatrixAt(i, ms[i]); m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere(); m.computeBoundingBox(); m.updateMatrixWorld(true);
    if (S.src && S.src[0]) S.src[0].ms = ms.slice(0, m.count).map((a) => M4().multiplyMatrices(m.matrixWorld, a)); };
  const recutAll = () => W.planes.forEach((Pl, i) => Pl && W.dirty.add(i));
  return { T, v3, M4, qUp, mat, geo, addM, setInst, recutAll };
}
// Өөр лабораториос шилжиж ирсэн бол бүтцийг тодруулж «Буцах» товч гаргана (kit-ийн takeFocus-ийн хуулбар; key нь бүтэц эсвэл үзэгдлийн хувилбар)
function takeFocus(W, scene, onKey) {
  const F = L.histFocus; if (!F || F.scene !== scene) return; L.histFocus = null;
  if (F.back && (!L.current || F.back.id !== L.current.id || F.back.e !== L.current.e)) W.backTo(F.back);
  if (!F.key) return;
  if (onKey && onKey(F.key)) return;
  if (W.S.get(F.key)) setTimeout(() => { if (W.dead) return; W.expose && W.expose(F.key); W.focus(F.key); W.select(F.key, W.S.get(F.key).at || W.anchorOf(F.key)); }, 350);
}
// хэмжилтийн туслах: камерын харах талбайн өргөн (мкм)
const fieldW = (V, W) => { const d = V.cc ? V.cc.distance : 5, cam = V.camera, z = W.zoneAt(); return 2 * d * Math.tan(((cam.fov || 35) * Math.PI) / 360) * (cam.aspect || 1) * (z ? z.um : W.um); };

/* ======================= 2. ӨӨХӨН ЭД (hist.fat) ======================= */
// [монгол нэр, латин нэр, үүрэг, хэмжээ]
const FAT_INFO = {
  "ad.cell": ["Цагаан өөхний эс (адипоцит)", "adipocytus albus (unilocularis)", "Нэг том липидийн дусалтай олон өнцөгт эс: цитоплазм нь дуслыг тойрсон 1–2 мкм нимгэн хүрээ, гадна талдаа гадна ялтас (lamina externa) ба торлог ширхгийн «сагс». Триглицерид хадгалж, лептин, адипонектин зэрэг адипокин ялгаруулна.", ["Диаметр ≈ 50–150 мкм", "Эзлэхүүний ≈ 90 % — липид"]],
  "ad.drop": ["Липидийн дусал", "gutta lipidica (vacuola adiposa)", "Триглицерид ба холестерины эфирийн нэг том дусал. Мембрангүй — гадаргуу нь фосфолипидийн нэг давхар ба перилипин уургаар бүрхэгдэнэ. Парафин бэлдмэлд липид уусаж, эс «хоосон» харагдана.", ["Эсийн эзлэхүүний 85–95 %"]],
  "ad.nuc": ["Цөм («тамгатай бөгж» хэлбэр)", "nucleus adipocyti", "Липидийн дусалд эсийн зах руу шахагдаж хавтгайрсан, хавирган сар хэлбэрийн цөм. Зүсэлтэд цөм бүхий эс тамгатай бөгж мэт харагдана.", ["≈ 10–20 × 3–5 мкм"]],
  "ad.ret": ["Торлог ширхэг («сагс»)", "fibrae reticulares (collagenum III)", "Өөхний эс бүрийг гадна ялтасных нь гадуур ороосон III хэвийн коллагены нарийн ширхэг: эсүүдийг бөөгнөрөлд барьж, хялгасан судсыг тогтооно. Мөнгөөр будахад хар өнгөтэй.", ["Зузаан ≈ 0.5–2 мкм"]],
  "ad.cap": ["Хялгасан судас", "vasa capillaria", "Өөхний эс бүр дор хаяж нэг хялгасан судастай шүргэлцэнэ: эсүүдийн хоорондох ирмэгийн дагуу явах тасралтгүй эндотелитэй торон сүлжээ. Эндотелийн гадаргуу дээрх липопротейн липаз (LPL) хиломикрон, ЯНБЛП-ийн триглицеридийг задалж, тосны хүчлийг эсэд өгнө.", ["Диаметр ≈ 5–8 мкм"]],
  "ad.str": ["Завсрын холбогч эд", "textus connectivus interstitialis", "Эсүүдийн хоорондох нимгэн сул холбогч эд: үндсэн бодис (протеогликан, гиалуроны хүчил), нарийн коллаген, эд хоорондын шингэн. Эс багасах (өлсгөлөн) үед өргөсөж тод харагдана.", ["Эс хоорондын зай ≈ 0.5–2 мкм"]],
  "ad.sep": ["Бөөгнөрөл хоорондын таславч", "septum interlobulare", "Өөхөн эдийг бөөгнөрөлд (lobuli) хуваах холбогч эдийн хана: коллагены багц, фибробласт; артериол, венул, тунгалгийн судас, мэдрэл энэ замаар орж ирээд бөөгнөрөл дотор салаална.", ["Зузаан ≈ 20–100 мкм", "Бөөгнөрөл ≈ 1–3 мм"]],
  "ad.art": ["Артериол", "arteriola", "Таславчаар явах 1–2 эгнээ гөлгөр булчинт жижиг артери: бөөгнөрөл рүү салаалж, урьдал хялгасан судсаар хялгасан судасны сүлжээг тэжээнэ. Симпатик мэдрэл судасны тэлэлтийг зохицуулна.", ["Диаметр ≈ 30–100 мкм"]],
  "ad.ven": ["Венул", "venula", "Хялгасан судасны цусыг цуглуулах нимгэн ханатай, өргөн хөндийтэй судас; артериолтой зэрэгцэж таславчаар явна. Өөхний эсээс ялгарсан тосны хүчил (альбуминтай), глицерол, адипокин энэ замаар эргэлтэд орно.", ["Диаметр ≈ 30–100 мкм"]],
  "ad.blood": ["Цус", "sanguis (erythrocyti)", "Судасны хөндий дэх цус: эритроцит, лейкоцит, тромбоцит, плазм.", ["Эритроцит ≈ 7.5 мкм"]],
  "ad.lym": ["Тунгалгийн судас", "vas lymphaticum", "Нэг эгнээ маш нимгэн эндотелитэй, жигд бус өргөн хөндийтэй судас: эдийн илүүдэл шингэн, уураг, эсийг цуглуулна. Таславчид байрлана.", ["Диаметр ≈ 20–80 мкм"]],
  "ad.nrv": ["Мэдрэлийн багц", "fasciculus nervi", "Таславчаар артериолын дагуу явах жижиг мэдрэлийн багц: голдуу миелингүй симпатик постганглионы ширхэг, цөөн мэдрэхүйн ширхэг.", ["≈ 20–50 мкм"]],
  "ad.symp": ["Симпатик мэдрэлийн төгсгөл", "varicositates nervorum sympathicorum", "Хялгасан судасны дагуух миелингүй ширхэгийн бүдүүрэл (варикоз) норадреналин ялгаруулна: β-адренорецептор → цАМФ → PKA → липолиз (цагаан өөх), UCP1-ийн идэвхжил ба дулаан ялгаруулалт (хүрэн өөх).", ["Ширхэг ≈ 0.2–1 мкм", "Варикоз ≈ 1–2 мкм"]],
  "ad.mast": ["Шигүү мөхлөгт эс", "mastocytus", "Судасны орчмын, гистамин ба гепаринтай базофиль том мөхлөгөөр дүүрсэн эс: судасны нэвчилт, үрэвсэл, харшлын урвалд оролцоно.", ["≈ 10–15 мкм"]],
  "ad.mac": ["Макрофаг", "macrophagus", "Эдийн оршин суугч фагоцит. Таргалалтад тоо нь эрс нэмэгдэж, үхсэн өөхний эсийг «титэм» мэт тойрон (crown-like structure) үрэвслийн цитокин (TNF-α, IL-6) ялгаруулж, инсулины эсэргүүцэлд нөлөөлнө.", ["≈ 15–20 мкм"]],
  "ad.pre": ["Преадипоцит (стромын эс)", "praeadipocytus (cellula stromalis)", "Хялгасан судасны орчмын, фибробласт төст урт эс — өөхний эсийн урьдал эс. Шинэ өөхний эс үүсгэж (гиперплази) эдийг сэргээнэ.", ["≈ 20–30 мкм урт"]],
  "ad.bcell": ["Хүрэн өөхний эс", "adipocytus fuscus (multilocularis)", "Олон жижиг липидийн дусалтай, төвдөө бөөрөнхий цөмтэй, митохондриор маш баялаг олон өнцөгт эс (цитохромын улмаас хүрэн өнгөтэй). Митохондрийн дотор мембраны UCP1 (термогенин) протоныг АТФ нийлэгжүүлэлгүйгээр матрикс руу буцааж дулаан ялгаруулна — чичиргээгүй термогенез.", ["Диаметр ≈ 20–40 мкм"]],
  "ad.beige": ["Шаргал (beige) өөхний эс", "adipocytus «beige» (brite)", "Цагаан өөхөн эд дотор хүйтэн, симпатик (β3) дохиогоор үүсэх олон дуслант, UCP1 агуулсан эс («браунинг»). Хүрэн өөхний эстэй төстэй боловч өөр удамшлын эх үүсвэртэй; дохио арилахад цагаан хэлбэр рүүгээ буцаж болно.", ["Диаметр ≈ 30–60 мкм"]],
  "ad.mdrop": ["Олон жижиг липидийн дусал", "guttae lipidicae multiplices", "Олон дуслант эсийн цитоплазм дахь жижиг дуслууд: гадаргуу нь их тул липолизоор чөлөөлөгдсөн тосны хүчил митохондрид хурдан очно.", ["≈ 1–10 мкм"]],
  "ad.bnuc": ["Төв бөөрөнхий цөм", "nucleus centralis", "Олон дуслант (хүрэн, шаргал) эсийн цөм эсийн голд, бөөрөнхий — цагаан өөхний захын хавтгай цөмөөс ялгах гол шинж.", ["≈ 7–10 мкм"]],
  "rm.pm": ["Плазмын мембран", "plasmalemma adipocyti", "Өөхний эсийн мембран: гадаргуугийн ≈ 30 % нь кавеол. Инсулины рецептор, GLUT4, тосны хүчлийн тээвэрлэгч (CD36, FATP) энд байрлана.", ["Зузаан ≈ 8–10 нм"]],
  "rm.cav": ["Кавеол", "caveolae", "Кавеолин-1 ба кавин уургаар тогтсон колбо хэлбэрийн жижиг хонхорхой — өөхний эсэд хамгийн олон. Тосны хүчил шингээх, инсулины дохиолол, эс томроход мембраны нөөц болно. Загварт томруулсан.", ["Диаметр ≈ 50–100 нм"]],
  "rm.el": ["Гадна ялтас", "lamina externa (basalis)", "Өөхний эс бүрийг бүрхсэн суурь ялтас төст давхарга: IV хэвийн коллаген, ламинин, перлекан. Эсийг торлог ширхэгт бэхэлнэ.", ["Зузаан ≈ 50–100 нм"]],
  "rm.ret": ["Торлог ширхэг (ойроос)", "fibrae reticulares", "Гадна ялтасны гадуур эсийг ороосон III хэвийн коллагены нарийн ширхэг.", ["≈ 0.5–2 мкм"]],
  "rm.cyt": ["Цитоплазмын нимгэн хүрээ", "cytoplasma marginalis", "Дусал ба мембраны хоорондох нимгэн давхарга: митохондри, гөлгөр ЭТ, рибосом, GLUT4 цэврүү, липаз агуулна; цөмийн орчимд зузаарна.", ["≈ 1–2 мкм"]],
  "rm.mito": ["Митохондри", "mitochondrion", "Цагаан өөхний эсэд цөөн, жижиг: тосны хүчлийн β-исэлдэлт, триглицерид нийлэгжүүлэхэд шаардах АТФ ба глицерол-3-фосфатын нийлэгжилтэд оролцоно.", ["≈ 0.3–0.5 × 1–2 мкм"]],
  "rm.ser": ["Гөлгөр эндоплазмын тор", "reticulum endoplasmaticum nongranulosum", "Триглицерид нийлэгжүүлэх ферментүүд (GPAT, DGAT) байрлах гуурс: шинэ липид дусал руу шилжинэ.", ["Гуурс ≈ 50 нм"]],
  "rm.ir": ["Инсулины рецептор", "receptor insulini", "α₂β₂ тетрамер тирозин киназ рецептор: инсулин холбогдоход IRS → PI3K → Akt дохио GLUT4-ийг мембран руу шилжүүлж, липолизыг дарна (фосфодиэстераза 3B). Загварт томруулж харуулсан.", ["≈ 10–15 нм"]],
  "rm.glut": ["GLUT4 тээвэрлэгч", "transporter glucosi GLUT4", "Инсулин-мэдрэг глюкоз тээвэрлэгч. Хоолны дараа (инсулин өндөр) мембранд гарч глюкоз оруулна; өлсгөлөнд эсийн доторх цэврүүнд буцаж хадгалагдана. Загварт томруулсан.", ["≈ 5 нм"]],
  "rm.gsv": ["GLUT4-ийн хадгалалтын цэврүү", "vesiculae GLUT4 (GSV)", "Инсулин бага үед GLUT4-ийг мембраны доор хадгалах жижиг цэврүү; инсулинаар мембрантай нийлнэ (экзоцитоз).", ["≈ 50–70 нм"]],
  "rm.hsl": ["Даавар-мэдрэг липаз (HSL)", "lipasum hormonosensibile (HSL)", "Өлсгөлөн, симпатик (норадреналин) дохиогоор PKA фосфоржуулж, цитозолоос дуслын гадаргуу руу шилжинэ: фосфоржсон перилипинтэй холбогдож диглицеридийг задална (эхний алхам — ATGL). Инсулин үүнийг дарна. Загварт томруулсан.", ["≈ 84 кДа уураг"]],
  "rm.plin": ["Перилипин бүрхүүл", "perilipinum 1 (PLIN1)", "Дуслын гадаргууг бүрхэх уураг: тайван үед липазаас хамгаална; PKA-аар фосфоржвол HSL-ийг татаж, ATGL-ийн идэвхжүүлэгч CGI-58-ыг чөлөөлж липолизыг эхлүүлнэ.", ["≈ 10–20 нм давхарга"]],
  "rm.mono": ["Фосфолипидийн нэг давхар", "monostratum phospholipidicum", "Липидийн дусал мембраны давхар үегүй, нэг давхар фосфолипидээр бүрхэгдэнэ: гидрофоб сүүл нь триглицерид рүү, гидрофиль толгой нь цитозол руу харна.", ["≈ 2–3 нм"]],
  "rm.drop": ["Триглицеридийн цөм", "nucleus lipidicus guttae", "Дуслын дотор хэсэг: триглицерид (≈ 90 %) ба холестерины эфир — эрчим хүчний хамгийн нягт нөөц (≈ 9 ккал/г).", ["Нэг эсэд ≈ 0.2–1 мкг липид"]],
  "rm.nuc": ["Хавтгайрсан цөм (ойроос)", "nucleus compressus", "Дуслын шахалтаар мембраны доор хавтгайрсан цөм; түүний орчимд цитоплазм зузаарч эрхтэнцэр төвлөрнө.", ["≈ 3–5 мкм зузаан"]],
  "bc.mito": ["Митохондри (UCP1)", "mitochondria cum thermogenino (UCP1)", "Хүрэн өөхний эсийн цитоплазмыг дүүргэсэн том, бөөрөнхий, нягт хөндлөн кристтэй митохондри. Дотор мембраны UCP1 протоны градиентыг «богино холбож» исэлдэлтийн энергийг дулаан болгоно; тосны хүчил UCP1-ийг идэвхжүүлнэ.", ["≈ 1–2 мкм", "Эсийн эзлэхүүний ≈ 30–40 %"]],
  "bc.cell": ["Олон дуслант эс (ойроос)", "adipocytus multilocularis", "Эсийн мембраныг тунгалаг харуулсан: төв цөм, олон жижиг дусал, митохондриор дүүрсэн цитоплазм.", ["Диаметр ≈ 30–40 мкм"]],
  "bc.drop": ["Жижиг липидийн дусал (ойроос)", "guttae lipidicae", "Митохондрийн дунд тархсан олон жижиг дусал.", ["≈ 1–8 мкм"]],
  "bc.nuc": ["Төв цөм (ойроос)", "nucleus centralis", "Эсийн голд байрлах бөөрөнхий цөм.", ["≈ 8 мкм"]],
  "bc.cap": ["Хялгасан судас (ойроос)", "vas capillare", "Хүрэн өөхөнд хялгасан судас маш олон — үүссэн дулааныг цусаар тараана.", ["≈ 6 мкм"]],
  "bc.symp": ["Симпатик варикоз (ойроос)", "varicositas sympathica", "Хүрэн өөхний эс бүр шууд симпатик төгсгөлтэй шүргэлцэнэ (цагаан өөхөнд — голдуу судасны орчимд).", ["≈ 1–2 мкм"]],
};
// материал (мм): pat, c1 үндсэн, c2 цөм/мөхлөг, c3 хил/ширхэг, s — хээний алхам, k/k2 — шэйдерийн тохиргоо
const FAT_MAT = {
  cell: { pat: 0, c1: "#ecc3b6", c2: "#d79c95", s: 0.004, k: [0.45, 0, 0, 0], rim: "#fff0e6", rimK: 0.3, ghost: 0.1 },
  drop: { pat: 0, c1: "#f7dc84", c2: "#ecca5e", s: 0.025, k: [0.35, 0, 0, 0], rough: 0.32, rim: "#fff6cf", rimK: 0.35, ghost: 0.08 },
  nuc: { pat: 0, c1: "#7a4fb4", c2: "#3a1f66", s: 0.0016, k: [0.85, 0, 0, 0], rim: "#e6d6ff" },
  str: { pat: 2, c1: "#f3cbd3", c2: "#4a2a78", c3: "#fde9ee", s: 0.005, k: [0.55, 0.9, 0.12, 2.4], k2: [1, 0.12, 1, 0.3], dir: [0, 0, 0] },
  sep: { pat: 2, c1: "#e7a0b2", c2: "#4a2a78", c3: "#f8d3dc", s: 0.009, k: [0.5, 0.55, 0.16, 1.5], k2: [1, 0.12, 1, 0.45], dir: [0, 0, 0], ghost: 0.1 },
  cap: { pat: 0, c1: "#cf4a63", c2: "#a12f49", s: 0.004, k: [0.45, 0, 0, 0], rim: "#ff9cb0", rimK: 0.4 },
  art: { pat: 4, c1: "#d05a6d", c2: "#47205e", c3: "#ec98a5", s: 0.0035, k: [0.55, 0, 0.35, 0.0112], rim: "#ff8fa0", rimK: 0.3 },
  ven: { pat: 4, c1: "#6178c2", c2: "#2b2a6e", c3: "#9aaee0", s: 0.004, k: [0.72, 0, 0.2, 0], rim: "#a9bcff", rimK: 0.3 },
  bld: { pat: 11, c1: "#cf2340", c3: "#f2b8c2", s: 0.0085, rough: 0.3 },
  lym: { pat: 4, c1: "#eaf2f8", c2: "#7d97b8", c3: "#dce8f2", s: 0.004, k: [1.2, 0, 0.1, 0.0148], rim: "#e8f4ff", rimK: 0.4 },
  nrv: { pat: 8, c1: "#f0d48a", c2: "#8a5d1c", c3: "#fff6d8", s: 0.0028, k: [0.25, 0.75, 0, 0], k2: [1, 0.1, 1, 0], rim: "#fff0b0", rimK: 0.35 },
  symp: { pat: 0, c1: "#ffcf4a", c2: "#e0a62a", s: 0.003, k: [0.4, 0, 0, 0], rim: "#fff3b8", rimK: 0.5 },
  ret: { pat: 0, c1: "#9a86d6", c2: "#6c58b0", s: 0.004, k: [0.3, 0, 0, 0], rim: "#e6dcff", rimK: 0.4 },
  mast: { pat: 0, c1: "#a56bc2", c2: "#3c1462", s: 0.0012, k: [1.0, 0, 0, 0], rim: "#f0d8ff" },
  mac: { pat: 0, c1: "#c9a07a", c2: "#7a5236", s: 0.0016, k: [0.7, 0, 0, 0], rim: "#ffe6cc" },
  pre: { pat: 0, c1: "#b086cc", c2: "#6a4690", s: 0.002, k: [0.6, 0, 0, 0], rim: "#eedcff" },
  // олон дуслант эс: огтлолд олон жижиг вакуоль (хээ 9 — бөөрөнхий «хонхор»; c2 = c3 тул цөмгүй), 3D-д цөөн том дусал тусдаа
  bcell: { pat: 9, c1: "#b8694c", c2: "#f7ead0", c3: "#f7ead0", s: 0.0042, k: [0.36, 0.12, 0, 0], rim: "#ffd6c0", rimK: 0.3, ghost: 0.1 },
  beige: { pat: 9, c1: "#cf9670", c2: "#f9eed4", c3: "#f9eed4", s: 0.0048, k: [0.36, 0.3, 0, 0], rim: "#ffe2c8", rimK: 0.3, ghost: 0.1 },
  mdrop: { pat: 0, c1: "#f9e6a2", c2: "#efd27a", s: 0.004, k: [0.3, 0, 0, 0], rough: 0.32, rim: "#fff8dc", rimK: 0.35, ghost: 0.1 },
  bnuc: { pat: 0, c1: "#6c46ab", c2: "#341a63", s: 0.0012, k: [0.85, 0, 0, 0], rim: "#e6d6ff" },
  // оруулга (1 нэгж = 5 мкм / 10 мкм)
  rpm: { pat: 0, c1: "#f0b9cb", c2: "#d48ea8", s: 0.06, k: [0.3, 0, 0, 0], rim: "#fff0f6", rimK: 0.35 },
  rcav: { pat: 0, c1: "#c8628c", c2: "#9a3d66", s: 0.02, k: [0.3, 0, 0, 0], rim: "#ffd0e4" },
  rel: { pat: 2, c1: "#9fd6c6", c2: "#3e7f70", c3: "#d5f2ea", s: 0.05, k: [0.5, 0.8, 0, 3.0], dir: [0, 0, 0], rim: "#e6fff8", rimK: 0.35 },
  rret: { pat: 0, c1: "#9a86d6", c2: "#6c58b0", s: 0.05, k: [0.3, 0, 0, 0], rim: "#e6dcff", rimK: 0.4 },
  rcyt: { pat: 0, c1: "#f5e3ec", c2: "#dcbccc", s: 0.08, k: [0.4, 0, 0, 0], ghost: 0.16, rim: "#fff4fa" },
  rmito: { pat: 13, c1: "#f6bca0", c2: "#8b3a22", c3: "#cf4b31", s: 0.5, k: [0.45, 0.2, 0.15, 0.6], dir: [0, 1, 0], rim: "#ffd6c4", rimK: 0.3 },
  rser: { pat: 0, c1: "#82d0c6", c2: "#4fa79c", s: 0.05, k: [0.3, 0, 0, 0], rim: "#e6fffb" },
  rir: { pat: 0, c1: "#3f7fe0", c2: "#2556a8", s: 0.02, k: [0.3, 0, 0, 0], rim: "#dbe8ff", rimK: 0.4 },
  rglut: { pat: 0, c1: "#2fb38a", c2: "#1d7a5c", s: 0.02, k: [0.3, 0, 0, 0], rim: "#d6fff0", rimK: 0.4 },
  rgsv: { pat: 0, c1: "#9fe3c8", c2: "#5cb894", s: 0.02, k: [0.3, 0, 0, 0], rim: "#f0fff8", rimK: 0.4 },
  rhsl: { pat: 0, c1: "#ff7a3d", c2: "#d4501c", s: 0.02, k: [0.3, 0, 0, 0], rim: "#ffe0cc", rimK: 0.5 },
  rplin: { pat: 0, c1: "#e0782e", c2: "#b4541a", s: 0.02, k: [0.3, 0, 0, 0], rim: "#ffd8b8" },
  rmono: { pat: 0, c1: "#fbeec2", c2: "#efd98e", s: 0.05, k: [0.3, 0, 0, 0], rim: "#fffbe8", rimK: 0.4 },
  rdrop: { pat: 0, c1: "#f6d66c", c2: "#e9c24e", s: 0.18, k: [0.35, 0, 0, 0], rough: 0.3, rim: "#fff4c6", rimK: 0.35 },
  rnuc: { pat: 0, c1: "#7a52b2", c2: "#3a1f66", s: 0.04, k: [0.9, 0, 0, 0], rim: "#e6d6ff" },
  bmito: { pat: 13, c1: "#e9a07e", c2: "#6e2414", c3: "#b33a24", s: 0.5, k: [0.45, 0.12, 0.2, 0.75], dir: [0, 1, 0], rim: "#ffcdb8", rimK: 0.3 },
};
// Эдийн төрөл: G — блокийн масштаб; r0..r1 — эсийн «жин» радиус (мм); t1/t2 — таславчийн зузаан; capP — ирмэгт хялгасан судас тавих магадлал; symP — симпатик ширхэгтэй ирмэг
// ves — таславчийн судас, мэдрэл: [таславчийн хавтгайд гүн e (мм), гадна радиус, дотор радиус]. Байхгүй бол цагаан өөхний байрлал × G.
//   Хүрэн өөхний блок жижиг (G = 0.38) ч судас нь картын бодит хэмжээтэй (Ø ≥ 20–30 мкм) тул өөрийн нягт байрлалтай, таславч өргөн
const FAT_CFG = {
  white: { G: 1, r0: 0.03, r1: 0.056, pack: 0.92, t1: 0.075, t2: 0.04, capP: 0.5, capR: 0.0032, symP: 0.14, gap: 0.0006, seed: 31 },
  beige: { G: 1, r0: 0.03, r1: 0.056, pack: 0.92, t1: 0.075, t2: 0.04, capP: 0.55, capR: 0.0032, symP: 0.24, gap: 0.0006, seed: 37, beige: true },
  brown: { G: 0.38, r0: 0.0118, r1: 0.0175, pack: 0.9, t1: 0.045, t2: 0.016, capP: 0.78, capR: 0.0025, symP: 0.45, gap: 0.0005, seed: 41, multi: true,
    ves: { nrv: [-0.016, 0.01], art: [-0.058, 0.0155, 0.009], ven: [-0.107, 0.0165, 0.0145], lym: [-0.138, 0.011] } },
};
const FAT_SH = 16; // эсийн булангийн бөөрөнхийлөлт (soft-min хурц байдал)

function fatLab(X) {
  const K = L.histKit, u = K.util, P = X.p;
  let animOn = false;
  const IN = [4.4, -0.2, 0];
  const W = K.world(X, { title: "Өөхөн эд: эс, бөөгнөрөл, судас", um: 1000, minD: 0.003, maxD: 18, info: FAT_INFO, onPlay: (on) => setAnim(on), zones: [] });
  const V = W.V, T = W.T, hi = W.hi, BGU = W.BGU;
  const { v3, M4, qUp, mat, addM, setInst, recutAll } = base(W);
  W.focusDir = [0.3, 0.25, 1];
  let C = null, ty = "", zf = 0.3, yt = 0, fUm = 0, tUm = 0, store = 0.9, xray = false, he = false, ovr = {}, built = false, qOn = false, stLo = 1, stHi = 0;
  const picked = new Set();
  // липидийн нөөц (0 — удаан өлсгөлөн, 1 — хоолны дараа/гипертрофи) → эсийн шугаман хэмжээ. Эсийн тоо тогтмол тул эд бүхэлдээ
  // (эс, завсар, таславч) жигд томорч/багасна: блокийн бүх бүтэц «blk» бүлэгт (локал координат = хооллосон үеийн хэмжээ), бүлгийн масштаб = s
  const sScale = (v) => lerp(0.72, 1.0, v), dropK = (v) => lerp(0.45, 1, v);
  const blk = new T.Group(); blk.name = "fat-blk"; W.root.add(blk);
  const sNow = () => blk.scale.x;

  /* ---- эсийн үр (жинтэй Вороной), бөөгнөрөл, хавтгайнууд ---- */
  function gen(cfg) {
    const G = cfg.G, R = rng(cfg.seed), BX = 0.3 * G, YB = -0.42 * G, MG = 0.035 * G;
    const d0 = [-BX - MG, YB, -BX - MG], d1 = [BX + MG, MG, BX + MG];
    const N1 = nrm3([0.92, 0.1, -0.38]), P1 = [-0.06 * G, 0, 0], N2 = nrm3([0.12, 1, 0.22]), P2 = [0.1 * G, -0.21 * G, 0];
    const t1 = cfg.t1, t2 = cfg.t2, c1 = dot3(N1, P1), c2 = dot3(N2, P2), nN1 = N1.map((v) => -v), nN2 = N2.map((v) => -v);
    const lobOf = (p) => (dot3(N1, p) - c1 < 0 ? 0 : dot3(N2, p) - c2 > 0 ? 1 : 2);
    const LP = [[[N1, c1 - t1 / 2]], [[nN1, -(c1 + t1 / 2)], [nN2, -(c2 + t2 / 2)]], [[nN1, -(c1 + t1 / 2)], [N2, c2 - t2 / 2]]];
    const CB = [0.12 * G, -0.15 * G, 0.14 * G];
    const kindAt = (p) => (cfg.multi ? "m" : cfg.beige && Math.hypot(p[0] - CB[0], p[1] - CB[1], p[2] - CB[2]) < 0.15 * G ? "m" : "u");
    const rAt = (k) => (k === "m" && !cfg.multi ? lerp(0.016, 0.023, R()) : lerp(cfg.r0, cfg.r1, Math.pow(R(), 0.85)));
    const gs = cfg.r1 * 2, G3 = new Map(), key = (i, j, k) => (i * 512 + j) * 512 + k, cells = [], gi = (v, a) => Math.floor((v - a) / gs);
    for (let t = 0; t < 45000; t++) {
      const p = [lerp(d0[0], d1[0], R()), lerp(d0[1], d1[1], R()), lerp(d0[2], d1[2], R())], kind = kindAt(p), r = rAt(kind), lob = lobOf(p);
      if (LP[lob].some(([n, d]) => d - dot3(n, p) < r * 0.62 + 0.002 * G)) continue;
      const ci = gi(p[0], d0[0]), cj = gi(p[1], d0[1]), ck = gi(p[2], d0[2]); let bad = false;
      for (let a = -1; a <= 1 && !bad; a++) for (let b = -1; b <= 1 && !bad; b++) for (let c = -1; c <= 1 && !bad; c++) { const Lq = G3.get(key(ci + a, cj + b, ck + c)); if (Lq) for (const q of Lq) if (Math.hypot(p[0] - q.p[0], p[1] - q.p[1], p[2] - q.p[2]) < (r + q.r) * cfg.pack) { bad = true; break; } }
      if (bad) continue;
      const c = { p, r, kind, lob, i: cells.length }, kk = key(ci, cj, ck); cells.push(c); if (!G3.has(kk)) G3.set(kk, []); G3.get(kk).push(c);
    }
    // хөрш → чадлын (power) хавтгай; яг олон талст (ирмэг, эзлэхүүн) ба зөөлөн хавтгай (завсартай)
    const edges = new Map(), qk = (p) => Math.round(p[0] * 1e5) + "," + Math.round(p[1] * 1e5) + "," + Math.round(p[2] * 1e5);
    for (const c of cells) {
      const ci = gi(c.p[0], d0[0]), cj = gi(c.p[1], d0[1]), ck = gi(c.p[2], d0[2]), pl = [];
      for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) for (let e = -3; e <= 3; e++) { const Lq = G3.get(key(ci + a, cj + b, ck + e)); if (!Lq) continue;
        for (const q of Lq) { if (q === c) continue; const dx = q.p[0] - c.p[0], dy = q.p[1] - c.p[1], dz = q.p[2] - c.p[2], D = Math.hypot(dx, dy, dz); if (D > (c.r + q.r) * 2.7) continue; pl.push(dx / D, dy / D, dz / D, (D * D + c.r * c.r - q.r * q.r) / (2 * D)); } }
      for (const [n, d] of LP[c.lob]) pl.push(n[0], n[1], n[2], d - dot3(n, c.p));
      pl.push(1, 0, 0, d1[0] - c.p[0], -1, 0, 0, c.p[0] - d0[0], 0, 1, 0, d1[1] - c.p[1], 0, -1, 0, c.p[1] - d0[1], 0, 0, 1, d1[2] - c.p[2], 0, 0, -1, c.p[2] - d0[2]);
      const wp = []; for (let k = 0; k < pl.length; k += 4) wp.push([pl[k], pl[k + 1], pl[k + 2], pl[k + 3] + pl[k] * c.p[0] + pl[k + 1] * c.p[1] + pl[k + 2] * c.p[2]]);
      const F = convexPoly(d0, d1, wp); c.vol = Math.max(1e-12, polyVol(F)); c.req = Math.cbrt((c.vol * 3) / (4 * Math.PI));
      for (const f of F) for (let k = 0; k < f.length; k++) { const a = f[k], b = f[(k + 1) % f.length], ka = qk(a), kb = qk(b); if (ka === kb) continue; const ek = ka < kb ? ka + "|" + kb : kb + "|" + ka; let E = edges.get(ek); if (!E) edges.set(ek, (E = { a, b, cs: [] })); if (!E.cs.includes(c.i)) E.cs.push(c.i); }
      const sp = Float64Array.from(pl); for (let k = 0; k < sp.length; k += 4) sp[k + 3] = Math.max(sp[k + 3] - cfg.gap / 2, c.r * 0.25); c.sp = sp;
    }
    return { cfg, G, BX, YB, MG, d0, d1, N1, P1, N2, P2, t1, t2, c1, c2, LP, cells, edges, CB, R };
  }

  /* ---- эсийн бүрхүүл ба дусал: бөмбөрцгийн торыг зөөлөн олон талст руу түлхэнэ (бүх эс — нэг геометр) ---- */
  function shell(list, det, drop) {
    const tp = sphTpl(T, BGU, det), n = tp.n, NV = list.length * n, pos = new Float32Array(NV * 3), ck = det + ":" + list.length + ":" + (list[0] ? list[0].i : 0), rc0 = C.rrc.get(ck), rr = rc0 || new Float32Array(NV), rim = drop ? new Float32Array(NV) : null;
    const idx = new (NV > 65535 ? Uint32Array : Uint16Array)(list.length * tp.i.length); let o = 0;
    list.forEach((c, ci) => {
      const b = ci * n;
      for (let v = 0; v < n; v++) {
        const dx = tp.p[v * 3], dy = tp.p[v * 3 + 1], dz = tp.p[v * 3 + 2];
        if (!rc0) rr[b + v] = polyR(dx, dy, dz, c.sp, FAT_SH) * (1 + 0.045 * (u.fbm3(dx * 1.7 + c.i * 3.1, dy * 1.7, dz * 1.7, 5, 2) - 0.5));
        if (drop) { let rm = C.rimB; if (c.un) { const cc = dx * c.un[0] + dy * c.un[1] + dz * c.un[2]; rm += C.nbT * sstep((cc - c.ca) / (1 - c.ca)); } rim[b + v] = rm; }
      }
      for (let k = 0; k < tp.i.length; k++) idx[o++] = tp.i[k] + b;
    });
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(pos, 3)); g.setIndex(new T.BufferAttribute(idx, 1));
    if (!rc0) C.rrc.set(ck, rr); const G = { g, rr, rim, n, list, tp }; updShell(G, 1); g.computeVertexNormals(); g.computeBoundingBox();
    return G;
  }
  function updShell(G, s) {
    const pos = G.g.attributes.position.array, tp = G.tp.p, n = G.n, rr = G.rr, rim = G.rim;
    for (let ci = 0; ci < G.list.length; ci++) {
      const c = G.list[ci], b = ci * n, px = c.p[0], py = c.p[1], pz = c.p[2];
      for (let v = 0; v < n; v++) { const r = rr[b + v], R0 = rim ? Math.max(r * 0.18, s * r - rim[b + v]) : s * r, k = (b + v) * 3; pos[k] = px + tp[v * 3] * R0; pos[k + 1] = py + tp[v * 3 + 1] * R0; pos[k + 2] = pz + tp[v * 3 + 2] * R0; }
    }
    G.g.attributes.position.needsUpdate = true; G.g.computeBoundingSphere();
  }
  // олон дуслант эсийн дусал: нөөцөөс хамаарч эсээсээ илүү хурдан багасна (локал)
  const mdropM = (q, v) => { const k = q.rd * dropK(v); return M4().compose(v3(q.c.p[0] + q.off[0], q.c.p[1] + q.off[1], q.c.p[2] + q.off[2]), new T.Quaternion(), v3(k, k, k)); };
  const bAdd = (key, d, p, o = {}) => { const S = addM(key, d, p, Object.assign({ parent: blk }, o)); if (S) S.blk = true; return S; };
  const blobMD2 = (sd, amp) => u.blobMD(T, BGU, 1, hi ? 2 : 1, sd, amp);

  /* ---- барих ---- */
  function build(k) {
    const t0 = performance.now();
    W.clear(); ty = FAT_CFG[k] ? k : "white"; const cfg = FAT_CFG[ty];
    C = gen(cfg); C.rimB = 0.0012; C.nbT = 0.0042; C.dyn = []; C.rrc = new Map(); C.arcs = null; C.uni = []; C.mul = []; C.mdrops = [];
    const { BX, YB, cells, R } = C;
    blk.scale.setScalar(sScale(store)); blk.updateMatrixWorld(true);
    W.clipBox = new T.Box3(v3(-BX, YB, -BX), v3(BX, 0, BX));
    const uni = cells.filter((c) => c.kind === "u"), mul = cells.filter((c) => c.kind === "m");
    const dV = hi ? 2 : 1, dS = hi ? 3 : 2;
    // нэг дуслант эс: цөмийн чиглэл (дусал тэр талдаа хонхойно). Урд нүүрэнд огтлогдох эсийн ихэнхэд цөм нүүрэн дээр таарна —
    // бэлдмэл дээрх шиг «тамгатай бөгж» хэлбэр олон харагдана (бусад эсэд санамсаргүй)
    for (const c of uni) {
      const dz = BX - c.p[2], onF = dz < c.req * 0.8 && R() < 0.55;
      const un = onF ? (() => { const z = clamp(dz / (0.93 * c.req), -0.85, 0.85), a = R() * TAU, q = Math.sqrt(1 - z * z); return [Math.cos(a) * q, Math.sin(a) * q * 0.8, z]; })() : nrm3([R() - 0.5, (R() - 0.5) * 0.8, R() - 0.5]);
      c.un = nrm3(un); c.rUn = polyR(c.un[0], c.un[1], c.un[2], c.sp, FAT_SH);
      if (onF) { const d = c.rUn - 0.0028, z = clamp(dz / Math.max(d, 1e-3), -0.9, 0.9), q = Math.hypot(c.un[0], c.un[1]) || 1, k = Math.sqrt(1 - z * z) / q; c.un = nrm3([c.un[0] * k, c.un[1] * k, z]); c.rUn = polyR(c.un[0], c.un[1], c.un[2], c.sp, FAT_SH); }
      const ang = Math.asin(Math.min(0.9, 0.0085 / Math.max(c.rUn, 0.01))); c.ca = Math.cos(ang);
      c.nq = new T.Quaternion().setFromUnitVectors(v3(0, 1, 0), v3(...c.un)).multiply(new T.Quaternion().setFromAxisAngle(v3(0, 1, 0), R() * TAU));
    }
    if (uni.length) {
      const cV = shell(uni, dV, false), cS = shell(uni, dS, false), dVg = shell(uni, dV, true), dSg = shell(uni, dS, true);
      C.dyn.push(cV, cS, dVg, dSg); C.uni = uni;
      bAdd("ad.cell", cV.g, FAT_MAT.cell, { sec: cS.g, level: 1, grp: "cell", S: { qv: "face" } });
      bAdd("ad.drop", dVg.g, FAT_MAT.drop, { sec: dSg.g, level: 2, grp: "cell", S: { qv: "face" } });
      bAdd("ad.nuc", ellMD(T, BGU, hi ? 1 : 0, 1, 1, 1), FAT_MAT.nuc, { ms: uni.map((c) => nucM(c)), sec: ellMD(T, BGU, hi ? 2 : 1, 1, 1, 1), level: 3, grp: "cell", S: { qv: "face" } });
    }
    // олон дуслант эс (хүрэн / шаргал): төв цөм, олон жижиг дусал
    if (mul.length) {
      const key = cfg.multi ? "ad.bcell" : "ad.beige", dm = cfg.multi ? (hi ? 2 : 1) : dV;
      const cV = shell(mul, dm, false), cS = shell(mul, cfg.multi ? dm : dS, false); C.dyn.push(cV, cS); C.mul = mul;
      bAdd(key, cV.g, cfg.multi ? FAT_MAT.bcell : FAT_MAT.beige, { sec: cS.g, level: 1, grp: "cell", S: { qv: "face" } });
      const nd = hi ? 3 : 2, drops = [];
      for (const c of mul) {
        c.nr = Math.min(0.0035, c.req * 0.28);
        for (let j = 0, tr = 0; j < nd && tr < 60; tr++) {
          const d = nrm3([R() - 0.5, R() - 0.5, R() - 0.5]), rmax = polyR(d[0], d[1], d[2], c.sp, FAT_SH), rd = c.req * lerp(0.2, 0.33, R()), f = lerp(c.nr + rd * 1.05, rmax * 0.92 - rd, R());
          if (f < c.nr + rd) continue;
          const off = [d[0] * f, d[1] * f, d[2] * f]; if (drops.some((q) => q.c === c && Math.hypot(q.off[0] - off[0], q.off[1] - off[1], q.off[2] - off[2]) < (q.rd + rd) * 1.02)) continue;
          drops.push({ c, off, rd }); j++;
        }
      }
      C.mdrops = drops;
      bAdd("ad.mdrop", ellMD(T, BGU, hi ? 1 : 0, 1, 1, 1), FAT_MAT.mdrop, { ms: drops.map((q) => mdropM(q, store)), sec: ellMD(T, BGU, 2, 1, 1, 1), level: 2, grp: "cell", S: { qv: "face" } });
      bAdd("ad.bnuc", ellMD(T, BGU, hi ? 1 : 0, 1, 1, 1), FAT_MAT.bnuc, { ms: mul.map((c) => mat(c.p, null, [c.nr, c.nr * 0.92, c.nr])), level: 3, grp: "cell", S: { qv: "face" } });
    }
    addStroma(); addSepta(); addVessels(); addCaps(); addArcs(); addStromaCells(); addInset();
    // зүсэлтийн хавтгай: хажуу (0, 1), урд (2 — хөдөлгөөнт), ар (3), дээд (4 — хөдөлгөөнт)
    fUm = fin(P.front, 0); tUm = fin(P.top, 0); setBounds();
    // гулсуурын дээд хязгаар — эдийн төрлөөр (setFront/setTop-ийн хязгаартай ижил: цагаан 390/300, хүрэн 145/110 мкм)
    const pm = U().paramMax; if (pm) { pm(FRONT_P, cutMax(BX * 1000 * 1.3)); pm(TOP_P, cutMax(300 * C.G)); }
    setFront(fUm, true); setTop(tUm, true); syncCut(); W.recut(true);
    addLabels(); followFace(); focusSetup(); setViews(); setLegend(); applyVis(); applyHE();
    W.buildMs = performance.now() - t0; built = true;
    W.reveal();
  }
  const nucM = (c) => { const d = c.rUn - 0.0028; return M4().compose(v3(c.p[0] + c.un[0] * d, c.p[1] + c.un[1] * d, c.p[2] + c.un[2] * d), c.nq, v3(0.0078, 0.0021, 0.006)); };

  /* ---- завсрын холбогч эд (зөвхөн огтлолын нүүр ба доод тал), таславч ---- */
  function addStroma() {
    const { BX, YB, G } = C, e = 0.004 * G;
    bAdd("ad.str", polyMD(convexPoly([-BX - e, YB - 0.002 * G, -BX - e], [BX + e, e, BX + e], [])), FAT_MAT.str, { level: 0, grp: "str", S: { qv: "face", noFind: true } });
  }
  function addSepta() {
    const { d0, d1, N1, N2, c1, c2, t1, t2 } = C, nN1 = N1.map((v) => -v), nN2 = N2.map((v) => -v), sm = md();
    const add = (F) => { const d = polyMD(F), b = sm.p.length / 3; sm.p.push(...d.p); for (const i of d.i) sm.i.push(i + b); };
    add(convexPoly(d0, d1, [[...N1, c1 + t1 / 2], [...nN1, -(c1 - t1 / 2)]]));
    add(convexPoly(d0, d1, [[...N2, c2 + t2 / 2], [...nN2, -(c2 - t2 / 2)], [...nN1, -c1]]));
    bAdd("ad.sep", sm, FAT_MAT.sep, { level: 1, grp: "sep", S: { qv: "sep" } });
  }
  /* ---- таславчийн судас, мэдрэл (локал y — судасны тэнхлэг: шэйдерийн цагираг хээ) ---- */
  function addVessels() {
    const { G, N1, P1, BX, MG } = C, D1 = nrm3([-N1[2], 0, N1[0]]), E1 = nrm3(crs(D1, N1)), q = qUp(D1), Lh = ((BX + MG) / Math.abs(D1[2])) * 1.04;
    const at = (e) => add3(P1, E1, e * G), seg = [[0, -Lh, 0], [0, Lh, 0]], rad = hi ? 36 : 20;
    const tb = (ro, ri) => u.tubeMD(T, seg, () => ro, ri == null ? null : () => ri, 3, rad);
    const VL = C.cfg.ves, VS = VL ? Object.fromEntries(Object.entries(VL).map(([k, [e, ro, ri]]) => [k, ri == null ? { c: add3(P1, E1, e), ro } : { c: add3(P1, E1, e), ro, ri }]))
      : { art: { c: at(-0.165), ro: 0.018 * G, ri: 0.0104 * G }, ven: { c: at(-0.235), ro: 0.022 * G, ri: 0.0194 * G }, lym: { c: at(-0.305), ro: 0.0155 * G }, nrv: { c: at(-0.11), ro: 0.0105 * G } };
    C.ves = VS; C.D1 = D1; C.E1 = E1;
    const one = (c, s) => [mat(c, q, s || 1)], A = FAT_MAT.art, Ly = FAT_MAT.lym;
    bAdd("ad.art", tb(VS.art.ro, VS.art.ri), Object.assign({}, A, { k: [A.k[0], 0, A.k[2], VS.art.ri * 1.1], s: 0.0035 * Math.max(0.6, G) }), { ms: one(VS.art.c), level: 2, grp: "ves", S: { qv: "sep" } });
    bAdd("ad.ven", tb(VS.ven.ro, VS.ven.ri), FAT_MAT.ven, { ms: one(VS.ven.c), level: 2, grp: "ves", S: { qv: "sep" } });
    bAdd("ad.blood", tb(1, null), FAT_MAT.bld, { ms: [mat(VS.art.c, q, [VS.art.ri, 1, VS.art.ri]), mat(VS.ven.c, q, [VS.ven.ri, 1, VS.ven.ri])], level: 3, grp: "ves", S: { qv: "sep" } });
    bAdd("ad.lym", tb(VS.lym.ro, null), Object.assign({}, Ly, { k: [Ly.k[0], 0, Ly.k[2], VS.lym.ro * 0.93], k2: [1, 0.12, 1, 1e-4] }), { ms: one(VS.lym.c), level: 2, grp: "ves", S: { qv: "sep" } });
    bAdd("ad.nrv", tb(VS.nrv.ro, null), Object.assign({}, FAT_MAT.nrv, { s: 0.0028 * Math.max(0.6, G) }), { ms: one(VS.nrv.c), level: 2, grp: "nv", dir: [0, 1, 0], S: { qv: "sep" } });
  }
  /* ---- хялгасан судас: эсийн (Вороной) ирмэгийн дагуух сүлжээ; эс бүрт ≥ 1 ---- */
  function addCaps() {
    const { BX, YB, cells, edges, cfg, R, G } = C, m = 0.004 * G, inB = (p) => Math.abs(p[0]) < BX + m && Math.abs(p[2]) < BX + m && p[1] > YB && p[1] < m;
    const cand = [...edges.values()].filter((E) => E.cs.length >= 2 && inB([(E.a[0] + E.b[0]) / 2, (E.a[1] + E.b[1]) / 2, (E.a[2] + E.b[2]) / 2]) && Math.hypot(E.a[0] - E.b[0], E.a[1] - E.b[1], E.a[2] - E.b[2]) > 0.002 * G);
    const sel = [], has = new Uint8Array(cells.length), used = new Set();
    for (const E of cand) if (R() < cfg.capP) { sel.push(E); used.add(E); for (const i of E.cs) has[i] = 1; }
    for (const E of cand) if (!used.has(E) && E.cs.some((i) => !has[i])) { sel.push(E); used.add(E); for (const i of E.cs) has[i] = 1; }
    C.capE = sel;
    const d = md(), rc = cfg.capR, rad = hi ? 7 : 4, joints = new Map(), jk = (p) => Math.round(p[0] * 1e5) + "," + Math.round(p[1] * 1e5) + "," + Math.round(p[2] * 1e5);
    const put = (dst, s) => { const b = dst.p.length / 3; for (const v of s.p) dst.p.push(v); for (const i of s.i) dst.i.push(i + b); };
    for (const E of sel) {
      const t = nrm3([E.b[0] - E.a[0], E.b[1] - E.a[1], E.b[2] - E.a[2]]);
      put(d, cylMD(E.a, E.b, rc, rc, rad, true)); joints.set(jk(E.a), E.a); joints.set(jk(E.b), E.b);
    }
    for (const p of joints.values()) put(d, hi ? ellMD(T, BGU, 0, rc * 1.08, rc * 1.08, rc * 1.08, p) : octMD(rc * 1.2, p));
    // урьдал хялгасан судас: таславчийн артериолоос бөөгнөрөл рүү
    const VA = C.ves.art, jl = [...joints.values()];
    for (const sx of [-0.18, 0.02, 0.2]) {
      const c = add3(VA.c, C.D1, sx * G); let best = null, bd = Infinity;
      for (const p of jl) { const dd = Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]); if (dd < bd && dd > 0.04 * G) { bd = dd; best = p; } }
      if (best && bd < 0.13 * G) { const t = nrm3([best[0] - c[0], best[1] - c[1], best[2] - c[2]]); put(d, cylMD(add3(c, t, VA.ro * 0.8), best, rc * 1.25, rc, rad, true)); }
    }
    C.joints = jl;
    bAdd("ad.cap", d, FAT_MAT.cap, { level: 3, grp: "cap", S: { qv: "net" } });
    // симпатик ширхэг ба варикоз: зарим хялгасан судасны дагуу (хүрэн өөхөнд олон)
    const sy = md(), rs = 0.00055 * Math.max(0.7, G), vb = 0.0012 * Math.max(0.8, G);
    for (const E of sel) {
      if (R() > cfg.symP) continue;
      const t = nrm3([E.b[0] - E.a[0], E.b[1] - E.a[1], E.b[2] - E.a[2]]), w = nrm3(crs(t, Math.abs(t[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), o = rc + rs + 0.0006, a = add3(E.a, w, o), b = add3(E.b, w, o);
      put(sy, cylMD(a, b, rs, rs, hi ? 4 : 3, true));
      const L2 = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), nb = Math.max(1, Math.floor(L2 / (0.011 * Math.max(0.5, G))));
      for (let j = 1; j <= nb; j++) { const c = add3(a, t, (L2 * j) / (nb + 1)); put(sy, hi ? ellMD(T, BGU, 0, vb, vb * 1.25, vb, c) : octMD(vb * 1.15, c)); }
    }
    if (sy.i.length) bAdd("ad.symp", sy, FAT_MAT.symp, { level: 4, grp: "nv", noCap: true, S: { qv: "net", noFind: true } });
  }
  /* ---- торлог ширхгийн «сагс»: эс бүрийн гадаргууг ороосон гогцоо (эстэй хамт томорч/багасна) ---- */
  function addArcs() {
    const { cells, R, G } = C, na = hi && !C.cfg.multi ? 2 : 1, np = hi ? 22 : 12, rf = 0.00042 * Math.max(0.75, G), d = md(), own = [], rel = [];
    for (const c of cells) for (let a = 0; a < na; a++) {
      const m = nrm3([R() - 0.5, R() - 0.5, R() - 0.5]), uu = nrm3(crs(m, Math.abs(m[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), vv = crs(m, uu), pts = [];
      for (let k = 0; k < np; k++) { const q = (k / np) * TAU, w = 0.12 * Math.sin(3 * q), dir = nrm3([Math.cos(q) * uu[0] + Math.sin(q) * vv[0] + m[0] * w, Math.cos(q) * uu[1] + Math.sin(q) * vv[1] + m[1] * w, Math.cos(q) * uu[2] + Math.sin(q) * vv[2] + m[2] * w]); const r = polyR(dir[0], dir[1], dir[2], c.sp, FAT_SH) * 1.012 + rf; pts.push([dir[0] * r, dir[1] * r, dir[2] * r]); }
      const t = polyTube(pts, rf, 3, true), b = rel.length / 3;
      for (let k = 0; k < t.p.length; k += 3) { rel.push(t.p[k], t.p[k + 1], t.p[k + 2]); own.push(c.i); }
      for (const i of t.i) d.i.push(i + b);
    }
    d.p = new Float32Array(rel.length);
    const g = u.toGeo(T, d); C.arcs = { g, rel: Float32Array.from(rel), own: Uint16Array.from(own) }; updArcs(1); g.computeVertexNormals();
    bAdd("ad.ret", g, FAT_MAT.ret, { level: 4, grp: "ret", noCap: true, S: { qv: "net", noFind: true } });
  }
  function updArcs(s) {
    const A = C.arcs; if (!A) return; const pos = A.g.attributes.position.array, cells = C.cells;
    for (let v = 0; v < A.own.length; v++) { const c = cells[A.own[v]].p, k = v * 3; pos[k] = c[0] + A.rel[k] * s; pos[k + 1] = c[1] + A.rel[k + 1] * s; pos[k + 2] = c[2] + A.rel[k + 2] * s; }
    A.g.attributes.position.needsUpdate = true; A.g.computeBoundingSphere();
  }
  /* ---- стромын эсүүд: шигүү мөхлөгт эс (судасны орчим), макрофаг, преадипоцит (хялгасан судасны дагуу) ---- */
  function addStromaCells() {
    const { R, G, ves, D1, E1, N1, BX, YB } = C, inB = (p) => Math.abs(p[0]) < BX * 0.97 && Math.abs(p[2]) < BX * 0.97 && p[1] < -0.01 * G && p[1] > YB * 0.95;
    const ms = [];
    for (const sx of [-0.2, -0.07, 0.05, 0.17, 0.26]) { const side = R() < 0.5 ? -1 : 1, p = add3(add3(add3(ves.art.c, D1, sx * G), E1, side * (ves.art.ro + 0.0075)), N1, (R() - 0.5) * 0.012 * G); if (inB(p)) ms.push(mat(p, new T.Quaternion().setFromEuler(new T.Euler(R() * 3, R() * 3, 0)), [0.0058, 0.0048, 0.0056])); }
    bAdd("ad.mast", blobMD2(3, 0.16), FAT_MAT.mast, { ms, level: 4, grp: "sc", S: { qv: "sep", noFind: true } });
    const js = C.joints.filter((p) => inB(p)), mc = [];
    for (let i = 0; i < (hi ? 9 : 6) && js.length; i++) { const p = js[Math.floor(R() * js.length)]; mc.push(mat(p, new T.Quaternion().setFromEuler(new T.Euler(R() * 3, R() * 3, R() * 3)), [0.0072, 0.0042, 0.0058])); }
    bAdd("ad.mac", blobMD2(7, 0.3), FAT_MAT.mac, { ms: mc, level: 4, grp: "sc", S: { qv: "face", noFind: true } });
    const pe = [];
    for (const E of C.capE) { if (pe.length >= (hi ? 14 : 9)) break; if (R() > 0.12) continue; const mid = [(E.a[0] + E.b[0]) / 2, (E.a[1] + E.b[1]) / 2, (E.a[2] + E.b[2]) / 2]; if (!inB(mid)) continue;
      const t = nrm3([E.b[0] - E.a[0], E.b[1] - E.a[1], E.b[2] - E.a[2]]), w = nrm3(crs(t, [0.3, 1, 0.2])); pe.push(mat(add3(mid, w, C.cfg.capR + 0.0022), qUp(t), [0.0028, 0.0115, 0.0022])); }
    bAdd("ad.pre", blobMD2(11, 0.12), FAT_MAT.pre, { ms: pe, level: 4, grp: "sc", S: { qv: "face", noFind: true } });
  }

  /* ---- томруулсан оруулга: цагаан өөхний эсийн зах (1 нэгж = 5 мкм) эсвэл олон дуслант эс (1 нэгж = 10 мкм) ---- */
  const inset = new T.Group(); inset.position.set(...IN); W.root.add(inset);
  function addInset() {
    inset.clear(); C.rim = null;
    if (C.cfg.multi || C.cfg.beige) { W.zones = [{ c: IN, r: 3.4, um: 10, n: "× 100 — олон дуслант эс" }]; buildBcell(); }
    else { W.zones = [{ c: IN, r: 2.8, um: 5, n: "× 200 — эсийн зах" }]; buildRim(); }
  }
  const iAdd = (key, d, p, o = {}) => addM(key, d, p, Object.assign({ noCap: true, noClip: true, parent: inset, level: 2, grp: "in" }, o));
  const putM = (dst, s, m4) => { const b = dst.p.length / 3; if (m4) { const e = m4.elements; for (let k = 0; k < s.p.length; k += 3) { const x = s.p[k], y = s.p[k + 1], z = s.p[k + 2]; dst.p.push(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]); } } else for (const v of s.p) dst.p.push(v); for (const i of s.i) dst.i.push(i + b); return dst; };
  function buildRim() {
    const R = rng(77), X0 = -1.4, X1 = 1.4, Z0 = -0.8, Z1 = 0.8, nx = hi ? 56 : 32, nz = hi ? 32 : 18;
    // цөмийн орчимд цитоплазм зузаарч дусал хонхойно: хонхор нь ≈ 3.2 мкм зузаан цөмийг (rm.nuc, карт 3–5 мкм) бүрэн багтаана
    const nq = (x, z) => Math.max(0, 1 - ((x + 0.78) / 0.75) ** 2 - (z / 0.66) ** 2);
    const yD = (x, z) => -0.34 - 0.42 * sstep(nq(x, z) * 1.5) + 0.012 * Math.sin(x * 4.1 + z * 2.3);
    const slab = (top, bot, x0 = X0, x1 = X1, z0 = Z0, z1 = Z1, a = nx, b = nz) => { const s = u.slabMD(x0, x1, z0, z1, a, b, top, bot, true); const iw = s.iw.slice(); for (let k = 0; k < iw.length; k += 3) { const t = iw[k + 1]; iw[k + 1] = iw[k + 2]; iw[k + 2] = t; } return { p: s.p, i: s.it.concat(s.ib, iw) }; }; // хананы гурвалжныг гадагш эргүүлнэ
    iAdd("rm.drop", slab((x, z) => yD(x, z), () => -1.45), FAT_MAT.rdrop, { S: { qv: "rim" } });
    iAdd("rm.mono", slab((x, z) => yD(x, z) + 0.014, (x, z) => yD(x, z)), FAT_MAT.rmono, { S: { qv: "rim" } });
    iAdd("rm.cyt", slab(() => -0.017, (x, z) => yD(x, z) + 0.015), FAT_MAT.rcyt, { S: { qv: "rim", noFind: true } });
    iAdd("rm.pm", slab((x, z) => 0.0015 * Math.sin(x * 9 + z * 5), () => -0.017), FAT_MAT.rpm, { S: { qv: "rim" } });
    iAdd("rm.nuc", ellMD(T, BGU, hi ? 4 : 3, 0.64, 0.32, 0.57, [-0.78, -0.37, 0]), FAT_MAT.rnuc, { S: { qv: "rim" } });
    // перилипин: дуслын гадаргуу дээрх уургийн бөөм
    const pl = [], st = hi ? 0.068 : 0.1; for (let x = X0 + 0.04; x < X1; x += st) for (let z = Z0 + 0.04; z < Z1; z += st) { const xx = x + (R() - 0.5) * 0.03, zz = z + (R() - 0.5) * 0.03; pl.push(mat([xx, yD(xx, zz) + 0.026, zz], null, 0.017)); }
    iAdd("rm.plin", ellMD(T, BGU, 0, 1, 0.7, 1), FAT_MAT.rplin, { ms: pl, S: { qv: "rim" } });
    // кавеол: мембраны доор унжсан колбо, дээд талд нь нүх
    const cav = u.latheMD([[0, -0.078], [0.013, -0.074], [0.02, -0.056], [0.016, -0.036], [0.008, -0.018], [0.013, 0.0], [0.011, 0.004], [0, 0.004]], hi ? 8 : 6);
    const cm = []; for (let i = 0; i < (hi ? 240 : 110); i++) cm.push(mat([lerp(-0.1, X1 - 0.05, R()), 0, lerp(Z0 + 0.05, Z1 - 0.02, R())], null, 1));
    iAdd("rm.cav", cav, FAT_MAT.rcav, { ms: cm, S: { qv: "rim" } });
    // гадна ялтас (ар талд, урд ирмэг нь хуулагдаж эргэсэн) ба торлог ширхэг
    const curl = (z) => 0.09 * sstep((z + 0.22) / 0.22);
    iAdd("rm.el", slab((x, z) => 0.016 + curl(z), (x, z) => 0.002 + curl(z), X0, X1, Z0, -0.02, nx, 14), FAT_MAT.rel, { S: { qv: "rim" } });
    const rt = md(); for (let j = 0; j < 4; j++) { const z0 = lerp(-0.72, -0.3, j / 3), pts = []; for (let x = X0; x <= X1 + 1e-6; x += 0.1) pts.push([x, 0.05 + 0.02 * Math.sin(x * 3 + j), z0 + 0.06 * Math.sin(x * 2.2 + j * 1.7)]); putM(rt, polyTube(pts, 0.032 + 0.008 * j, hi ? 10 : 6, false)); }
    iAdd("rm.ret", rt, FAT_MAT.rret, { S: { qv: "rim" } });
    // инсулины рецептор (α₂β₂): хоёр α хэсэг мембраны гадна, β хэсэг нэвт, киназын домэйн дотор
    const ir = md();
    for (const sx of [-1, 1]) { putM(ir, ellMD(T, BGU, 1, 0.017, 0.022, 0.016, [sx * 0.015, 0.04, 0])); putM(ir, cylMD([sx * 0.008, 0.024, 0], [sx * 0.008, -0.04, 0], 0.0055, 0.0055, 6)); putM(ir, ellMD(T, BGU, 1, 0.013, 0.011, 0.012, [sx * 0.012, -0.05, 0])); }
    const irm = []; for (let i = 0; i < 12; i++) irm.push(mat([lerp(-0.05, X1 - 0.1, R()), 0, lerp(0.08, Z1 - 0.08, R())], new T.Quaternion().setFromAxisAngle(v3(0, 1, 0), R() * TAU), 1.6));
    iAdd("rm.ir", ir, FAT_MAT.rir, { ms: irm, S: { qv: "rim" } });
    // GLUT4, хадгалалтын цэврүү, HSL — липидийн нөөцөөс хамаарч байрлал нь шилжинэ
    const gl = [], gs = [], hs = [];
    for (let i = 0; i < 20; i++) { const x = lerp(-0.05, X1 - 0.08, R()), z = lerp(0.02, Z1 - 0.06, R()); gl.push({ a: [x, -0.008, z], b: [x + (R() - 0.5) * 0.04, -0.13 - R() * 0.06, z + (R() - 0.5) * 0.04] }); }
    for (let i = 0; i < 12; i++) gs.push([lerp(0.0, X1 - 0.12, R()), -0.12 - R() * 0.07, lerp(0.0, Z1 - 0.08, R())]);
    for (let i = 0; i < 26; i++) { const x = lerp(-0.05, X1 - 0.08, R()), z = lerp(Z0 + 0.1, Z1 - 0.06, R()); hs.push({ a: [x, lerp(yD(x, z) + 0.07, -0.07, R()), z], b: [x, yD(x, z) + 0.05, z] }); }
    iAdd("rm.glut", cylMD([0, -0.017, 0], [0, 0.017, 0], 0.011, 0.011, 8), FAT_MAT.rglut, { ms: gl.map((g) => mat(g.a, null, 1)), S: { qv: "rim", noFind: true } });
    iAdd("rm.gsv", ellMD(T, BGU, 1, 0.026, 0.026, 0.026), FAT_MAT.rgsv, { ms: gs.map((p) => mat(p, null, 1)), S: { qv: "rim", noFind: true } });
    iAdd("rm.hsl", u.blobMD(T, BGU, 0.016, 1, 21, 0.25), FAT_MAT.rhsl, { ms: hs.map((h) => mat(h.a, null, 1)), S: { qv: "rim", noFind: true } });
    // митохондри, гөлгөр ЭТ (нимгэн цитоплазмд)
    const mi = []; for (const [x, z, a] of [[0.05, 0.42, 0.3], [0.55, -0.2, 1.2], [0.95, 0.45, -0.4], [0.32, -0.58, 2.0], [1.15, -0.05, 0.9]]) mi.push(mat([x, -0.17, z], new T.Quaternion().setFromEuler(new T.Euler(0, a, Math.PI / 2)), [0.95, 1, 0.8]));
    iAdd("rm.mito", u.latheMD(capsProf(0.075, 0.34), hi ? 14 : 9), FAT_MAT.rmito, { ms: mi, S: { qv: "rim" } });
    const se = md(); for (const [x0, z0] of [[0.2, 0.1], [0.75, 0.25], [0.6, -0.5]]) { const pts = []; for (let k = 0; k <= 8; k++) pts.push([x0 + k * 0.045, -0.09 - 0.05 * Math.sin(k * 0.9), z0 + 0.06 * Math.sin(k * 1.3)]); putM(se, polyTube(pts, 0.014, 6, false)); }
    iAdd("rm.ser", se, FAT_MAT.rser, { S: { qv: "rim" } });
    C.rim = { gl, gs, hs, yD };
    updRim(store);
  }
  function buildBcell() {
    const R = rng(83), S0 = 1.75, pl = [];
    // зөөлөн 14 талт (тайрсан октаэдр) — хөршүүдээр шахагдсан олон өнцөгт эс
    for (const n of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) pl.push(...n, S0);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) pl.push(...nrm3([sx, sy, sz]), S0 * 0.93);
    const sp = Float64Array.from(pl), tp = sphTpl(T, BGU, hi ? 4 : 3), d = { p: [], i: tp.i.slice() };
    for (let v = 0; v < tp.n; v++) { const dx = tp.p[v * 3], dy = tp.p[v * 3 + 1], dz = tp.p[v * 3 + 2], r = polyR(dx, dy, dz, sp, 7) * (1 + 0.03 * (u.fbm3(dx * 2, dy * 2, dz * 2, 3, 2) - 0.5)); d.p.push(dx * r, dy * r, dz * r); }
    iAdd("bc.cell", d, Object.assign({}, FAT_MAT.bcell, { s: 0.12, ghost: 0.13 }), { S: { qv: "bcell" } });
    const NR = 0.42; iAdd("bc.nuc", ellMD(T, BGU, hi ? 3 : 2, NR, NR * 0.94, NR), Object.assign({}, FAT_MAT.bnuc, { s: 0.06 }), { S: { qv: "bcell" } });
    const inside = (p, m) => { const L2 = Math.hypot(...p); if (L2 < 1e-6) return false; const r = polyR(p[0] / L2, p[1] / L2, p[2] / L2, sp, 7); return L2 < r - m; };
    const occ = [], free = (p, r) => Math.hypot(...p) > NR + r + 0.04 && occ.every((o) => Math.hypot(p[0] - o.p[0], p[1] - o.p[1], p[2] - o.p[2]) > o.r + r + 0.015);
    const dr = []; for (let t = 0; t < 600 && dr.length < (hi ? 16 : 11); t++) { const r = lerp(0.1, 0.36, R() * R()), p = [lerp(-1.6, 1.6, R()), lerp(-1.6, 1.6, R()), lerp(-1.6, 1.6, R())]; if (inside(p, r + 0.06) && free(p, r)) { occ.push({ p, r }); dr.push(mat(p, null, r)); } }
    iAdd("bc.drop", ellMD(T, BGU, hi ? 2 : 1, 1, 1, 1), Object.assign({}, FAT_MAT.mdrop, { s: 0.08 }), { ms: dr, S: { qv: "bcell" } });
    const mi = []; for (let t = 0; t < 9000 && mi.length < (hi ? 190 : 90); t++) { const p = [lerp(-1.7, 1.7, R()), lerp(-1.7, 1.7, R()), lerp(-1.7, 1.7, R())]; if (!inside(p, 0.1) || !free(p, 0.07)) continue; occ.push({ p, r: 0.07 }); mi.push(mat(p, new T.Quaternion().setFromEuler(new T.Euler(R() * 3, R() * 3, R() * 3)), [1, lerp(0.9, 1.5, R()), 1])); }
    iAdd("bc.mito", u.latheMD(capsProf(0.06, 0.15), hi ? 10 : 7), FAT_MAT.bmito, { ms: mi, S: { qv: "bcell" } });
    // хялгасан судас (эсийн хоёр ирмэгээр) ба симпатик варикоз (эсийн гадаргуу дээр)
    const cp = md(); for (const [a, b] of [[[1.5, 1.5, -1.9], [1.5, 1.5, 1.9]], [[-1.95, -1.45, 1.4], [1.95, -1.45, 1.4]]]) putM(cp, cylMD(a, b, 0.3, 0.3, hi ? 20 : 12));
    iAdd("bc.cap", cp, Object.assign({}, FAT_MAT.cap, { s: 0.12 }), { S: { qv: "bcell" } });
    const sy = md(), sp2 = []; for (let k = 0; k <= 14; k++) { const q = -1.2 + k * 0.2, dir = nrm3([q, 0.85, 1]), r = polyR(dir[0], dir[1], dir[2], sp, 7) + 0.06; sp2.push([dir[0] * r, dir[1] * r, dir[2] * r]); }
    putM(sy, polyTube(sp2, 0.025, 6, false));
    for (let k = 2; k < sp2.length - 1; k += 3) putM(sy, ellMD(T, BGU, 1, 0.07, 0.07, 0.07, sp2[k]));
    iAdd("bc.symp", sy, Object.assign({}, FAT_MAT.symp, { s: 0.05 }), { S: { qv: "bcell" } });
  }

  /* ---- шошго: урд зүсэлтийн нүүрийг дагана. Тооцоо локал (blk) координатад, байрлал = локал × s ---- */
  const FZ = []; let stL = null;
  const zl = () => zf / sNow(), ytl = () => yt / sNow(), toW = (p) => (p ? [p[0] * sNow(), p[1] * sNow(), p[2] * sNow()] : null);
  // эсийн огтлолд (урд хавтгай) төвөөс (dx, dy) чиглэлд мембраны дотор талын цэг; frac — радиусын хувь
  function facePt(c, dx, dy, frac) {
    const z0 = zl(), dz = z0 - c.p[2]; let lo = 0, hi2 = c.req * 1.6;
    for (let it = 0; it < 18; it++) { const t = (lo + hi2) / 2, x = dx * t, y = dy * t, L2 = Math.hypot(x, y, dz), r = polyR(x / L2, y / L2, dz / L2, c.sp, FAT_SH) * frac; if (L2 < r) lo = t; else hi2 = t; }
    return [c.p[0] + dx * lo, c.p[1] + dy * lo, z0];
  }
  function repCell(list, tx, tyy) {
    const { BX, G } = C, z0 = zl(), y0 = ytl(); let best = null, bs = Infinity;
    for (const c of list) { const dz = Math.abs(c.p[2] - z0); if (dz > c.req * 0.5 || Math.abs(c.p[0]) > BX - c.req * 0.8 || c.p[1] > y0 - c.req * 0.8 || c.p[1] < C.YB + c.req) continue; const sc = (dz / c.req) ** 2 * 2 + ((c.p[0] - tx) ** 2 + (c.p[1] - tyy) ** 2) / (0.12 * G) ** 2; if (sc < bs) { bs = sc; best = c; } }
    return best;
  }
  function nucOnFace() {
    const G = C.G, z0 = zl(), y0 = ytl(); let b = null, bs = Infinity;
    for (const c of C.uni) { const d = c.rUn - 0.0028, p = [c.p[0] + c.un[0] * d, c.p[1] + c.un[1] * d, c.p[2] + c.un[2] * d]; if (Math.abs(p[2] - z0) > 0.0018 || Math.abs(p[0]) > C.BX * 0.85 || p[1] > y0 - 0.03 * G || p[1] < C.YB * 0.85) continue; const sc = (p[0] - 0.05 * G) ** 2 + (p[1] + 0.12 * G) ** 2; if (sc < bs) { bs = sc; b = [p[0], p[1], z0]; } }
    return b;
  }
  function addLabels() {
    FZ.length = 0; stL = null;
    const G = C.G, ov = { near: 0.85 * G, far: 3.2, px: 13, prio: 6 }, mid = { near: 0, far: 1.25 * G, px: 12, prio: 4 }, cl = { near: 0, far: 0.45 * G, px: 12, prio: 5 };
    // noClip: шошго яг зүсэлтийн нүүрэн дээр (локал → дэлхийн хөрвүүлэлтийн бага зөрүүгээр нуугдахгүй)
    const fl = (txt, k, f, off, q) => { const l = W.lab(txt, [0, 0, 0], Object.assign({ k, off, nrm: [0, 0, 1], noClip: true }, q)); l.f = f; FZ.push(l); return l; };
    const sepPt = (y) => { const { N1, c1 } = C, z0 = zl(); return [(c1 - N1[1] * y - N1[2] * z0) / N1[0], y, z0]; };
    const vPt = (V0) => add3(V0.c, C.D1, (zl() - V0.c[2]) / C.D1[2]);
    const multi = C.cfg.multi;
    fl("Бөөгнөрөл (lobulus)", null, () => [-0.19 * G, -0.13 * G, zl()], [-0.07 * G, 0.18 * G, 0], ov);
    fl("Таславч", "ad.sep", () => sepPt(-0.05 * G), [0.1 * G, 0.14 * G, 0], ov);
    fl("Артериол", "ad.art", () => vPt(C.ves.art), [-0.2 * G, 0.03 * G, 0], ov);
    fl("Венул", "ad.ven", () => vPt(C.ves.ven), [-0.2 * G, -0.04 * G, 0], ov);
    fl("Тунгалгийн судас", "ad.lym", () => vPt(C.ves.lym), [-0.18 * G, -0.1 * G, 0], ov);
    fl("Мэдрэл", "ad.nrv", () => vPt(C.ves.nrv), [0.16 * G, 0.07 * G, 0], ov);
    if (C.uni.length) {
      fl("Өөхний эс", "ad.cell", () => { const c = repCell(C.uni, 0.12 * G, -0.27 * G); return c ? facePt(c, 0.7, 0.71, 0.995) : null; }, [0.16 * G, 0.13 * G, 0], ov);
      fl("Липидийн дусал", "ad.drop", () => { const c = repCell(C.uni, -0.2 * G, -0.3 * G); return c ? [c.p[0], c.p[1], zl()] : null; }, [-0.12 * G, -0.12 * G, 0], ov);
      fl("Цөм («тамгатай бөгж»)", "ad.nuc", () => nucOnFace(), [0.06 * G, -0.06 * G, 0], mid);
      fl("Цитоплазмын нимгэн хүрээ", "ad.cell", () => { const c = repCell(C.uni, 0.05 * G, -0.22 * G); return c ? facePt(c, -0.6, 0.8, 0.995) : null; }, [-0.012 * G, 0.014 * G, 0], cl);
    }
    if (C.mul.length) {
      const k = multi ? "ad.bcell" : "ad.beige";
      fl(multi ? "Хүрэн өөхний эс" : "Шаргал (beige) эсүүд", k, () => { const c = repCell(C.mul, multi ? 0.1 * G : 0.14 * G, multi ? -0.27 * G : -0.16 * G); return c ? facePt(c, 0.7, 0.71, 0.97) : null; }, [0.15 * G, 0.12 * G, 0], ov);
      fl("Олон жижиг дусал", "ad.mdrop", () => { const z0 = zl(), y0 = ytl(); let b = null, bs = Infinity; for (const q of C.mdrops) { const z = q.c.p[2] + q.off[2]; if (Math.abs(z - z0) > q.rd * dropK(store) * 0.5) continue; const x = q.c.p[0] + q.off[0], y = q.c.p[1] + q.off[1]; if (Math.abs(x) > C.BX * 0.85 || y > y0 - 0.02 * G) continue; const sc = (x + 0.15 * G) ** 2 + (y + 0.25 * G) ** 2; if (sc < bs) { bs = sc; b = [x, y, z0]; } } return b; }, [-0.12 * G, -0.1 * G, 0], multi ? ov : mid);
      fl("Төв бөөрөнхий цөм", "ad.bnuc", () => { const z0 = zl(), y0 = ytl(); let b = null, bs = Infinity; for (const c of C.mul) { if (Math.abs(c.p[2] - z0) > c.nr * 0.6 || Math.abs(c.p[0]) > C.BX * 0.85 || c.p[1] > y0 - 0.02 * G) continue; const sc = (c.p[0] - 0.05 * G) ** 2 + (c.p[1] + 0.1 * G) ** 2; if (sc < bs) { bs = sc; b = [c.p[0], c.p[1], z0]; } } return b; }, [0.1 * G, -0.1 * G, 0], mid);
    }
    fl("Хялгасан судас", "ad.cap", () => { const z0 = zl(), y0 = ytl(); let b = null, bs = Infinity; for (const E of C.capE) { if ((E.a[2] - z0) * (E.b[2] - z0) > 0) continue; const t = (z0 - E.a[2]) / (E.b[2] - E.a[2]), p = [lerp(E.a[0], E.b[0], t), lerp(E.a[1], E.b[1], t), z0]; if (Math.abs(p[0]) > C.BX * 0.85 || p[1] > y0 - 0.03 * G || p[1] < C.YB * 0.85) continue; const sc = (p[0] - 0.02 * G) ** 2 + (p[1] + 0.2 * G) ** 2; if (sc < bs) { bs = sc; b = p; } } return b; }, [0.03 * G, -0.035 * G, 0], mid);
    // анимацийн төлөв (блокийн дээр)
    stL = W.lab(" ", [0, 0.02 * G, 0], { off: [0, 0.12 * G, 0], px: 13, prio: 9, near: 0, far: 6, noClip: true, bg: "#1f3d5c", line: "#9fd0ff" }); stL.on = false;
    // оруулгын шошго (ойроос л)
    const il = { near: 0, far: 6, px: 12, prio: 4, noClip: true }, ip = (x, y, z) => [IN[0] + x, IN[1] + y, IN[2] + z];
    const lst = C.rim ? [["Гадна ялтас", "rm.el", ip(-0.9, 0.03, -0.5), [-0.5, 0.35, 0]], ["Торлог ширхэг", "rm.ret", ip(0.9, 0.08, -0.6), [0.55, 0.35, 0]], ["Плазмын мембран", "rm.pm", ip(-0.55, 0, 0.75), [-0.3, 0.3, 0]], ["Кавеол", "rm.cav", ip(0.62, -0.04, 0.72), [0.25, -0.3, 0.2]],
      ["Инсулины рецептор", "rm.ir", ip(0.3, 0.05, 0.4), [0.15, 0.4, 0]], ["GLUT4", "rm.glut", ip(1.05, -0.02, 0.5), [0.45, 0.25, 0]], ["GLUT4-ийн цэврүү", "rm.gsv", ip(0.9, -0.14, 0.3), [0.7, -0.15, 0.3]], ["HSL", "rm.hsl", ip(0.7, -0.26, 0.2), [0.7, -0.35, 0.3]],
      ["Митохондри", "rm.mito", ip(0.05, -0.17, 0.42), [-0.25, -0.45, 0.3]], ["Гөлгөр ЭТ", "rm.ser", ip(0.35, -0.11, 0.12), [-0.05, 0.4, 0.3]], ["Хавтгайрсан цөм", "rm.nuc", ip(-0.9, -0.37, 0.5), [-0.5, -0.25, 0]],
      ["Перилипин", "rm.plin", ip(0.1, -0.31, 0.7), [-0.2, -0.5, 0.2]], ["Фосфолипидийн нэг давхар", "rm.mono", ip(0.95, -0.33, 0.79), [0.05, -0.5, 0]], ["Липидийн дусал (триглицерид)", "rm.drop", ip(-0.35, -0.75, 0.8), [-0.35, -0.3, 0]],
      ["Эсийн гадна орчин", null, ip(0.95, 0.4, -0.3), [0.15, 0.25, 0]], ["Цитоплазм (≈ 1–2 мкм)", "rm.cyt", ip(1.05, -0.12, 0.78), [0.2, -0.25, 0]]]
      : [["Олон дуслант эс", "bc.cell", ip(1.2, 1.2, 0.9), [0.6, 0.5, 0]], ["Төв цөм", "bc.nuc", ip(0, 0.4, 0.2), [-0.9, 0.9, 0]], ["Митохондри (UCP1)", "bc.mito", ip(0.9, -0.6, 0.6), [0.9, -0.6, 0]], ["Жижиг липидийн дусал", "bc.drop", ip(-0.7, -0.5, 0.5), [-0.9, -0.7, 0]],
        ["Хялгасан судас", "bc.cap", ip(1.5, 1.5, 1.2), [0.6, 0.4, 0]], ["Симпатик варикоз", "bc.symp", ip(-0.5, 1.1, 1.2), [-0.7, 0.5, 0]]];
    for (const [t, k, p, off] of lst) W.lab(t, p, Object.assign({ k, off }, il));
  }
  function followFace() { const s = sNow(); for (const l of FZ) { const p = l.f(); l.on = !!p; if (p) l.a.position.set(p[0] * s, p[1] * s, p[2] * s); } }

  /* ---- харагдац, ойртох хүрээ, жагсаалт (дэлхийн координат) ---- */
  function setViews() {
    const { G, BX, YB } = C, s = sNow(), c = repCell(C.uni.length ? C.uni : C.mul, 0.05 * G, -0.22 * G), sp = (() => { const { N1, c1 } = C, y = -0.2 * G; return [((c1 - N1[1] * y - N1[2] * zl()) / N1[0]) * s, y * s]; })();
    const cx = c ? c.p[0] * s : 0, cy = c ? c.p[1] * s : -0.2 * G * s, cr = c ? c.req * s : 0.045;
    // «Таславч ба судас»: бүх судас, мэдрэл багтана (хүрэн өөхөнд судас блоктой харьцуулахад том)
    const vh = Math.max(0.13 * G, ...Object.values(C.ves).map((v) => Math.abs(v.c[1] + 0.2 * G) + v.ro + 0.004));
    const list = [
      { k: "all", n: "Ерөнхий", dir: [0.62, 0.5, 1], c: [0, (YB * s + yt) / 2, 0], h: [BX * s, (yt - YB * s) / 2, BX * s], m: 0.92 },
      { k: "face", n: "Зүсэлтийн нүүр (ойроос)", dir: [0.12, 0.1, 1], c: [cx, cy, zf], h: [0.13 * G * s, 0.09 * G * s, 0.004], m: 0.9 },
      { k: "cell", n: C.uni.length ? "Нэг өөхний эс" : "Олон дуслант эс", dir: [0.1, 0.08, 1], c: [cx, cy, zf], h: [cr * 1.25, cr * 1.1, 0.003], m: 0.88 },
      { k: "sep", n: "Таславч ба судас", dir: [0.12, 0.1, 1], c: [sp[0], sp[1], zf], h: [0.1 * G * s, vh * s, 0.004], m: 0.9 },
      { k: "top", n: "Дээрээс (хэвтээ зүсэлт)", dir: [0.18, 1, 0.42], c: [0, yt, 0], h: [BX * s, 0.01, BX * s], m: 0.92 },
      { k: "net", n: "Хялгасан судасны сүлжээ (дотор)", dir: [0.55, 0.4, 1], c: [0.06 * G * s, -0.21 * G * s, 0.06 * G * s], h: [0.12 * G * s, 0.1 * G * s, 0.12 * G * s], m: 0.9 },
    ];
    if (C.rim) list.push({ k: "rim", n: "Эсийн зах (× 200)", dir: [0.3, 0.75, 1], c: [IN[0] + 0.05, IN[1] - 0.25, IN[2]], h: [1.35, 0.4, 0.8], m: 0.92 });
    else list.push({ k: "bcell", n: "Олон дуслант эс (× 100)", dir: [0.5, 0.42, 1], c: [IN[0], IN[1], IN[2]], h: [1.9, 1.9, 1.9], m: 0.92 });
    W.views(list);
  }
  function focusSetup() {
    const G = C.G, s = sNow(), f = [0.15, 0.12, 1];
    const at = (k, p, h) => { const S = W.S.get(k); if (!S || !p) return; S.focus = { c: p, h: [h, h, h * 0.2] }; S.dir = f; S.at = new T.Vector3(p[0], p[1], p[2]); };
    const c = repCell(C.uni.length ? C.uni : C.mul, 0.05 * G, -0.22 * G);
    if (c) { const p = [c.p[0] * s, c.p[1] * s, zf], r = c.req * s; at("ad.cell", p, r * 1.3); at("ad.drop", p, r * 1.2); at("ad.bcell", p, r * 1.5); at("ad.beige", p, r * 1.5); at("ad.str", p, r * 2.2); }
    at("ad.nuc", toW(nucOnFace()), 0.025 * G * s);
    for (const l of FZ) if (l.k && l.on && ["ad.cap", "ad.mdrop", "ad.bnuc", "ad.sep", "ad.art", "ad.ven", "ad.lym", "ad.nrv"].includes(l.k)) at(l.k, [l.a.position.x, l.a.position.y, l.a.position.z], (l.k === "ad.sep" ? 0.09 : l.k === "ad.cap" || l.k === "ad.mdrop" || l.k === "ad.bnuc" ? 0.02 : 0.05) * G * s);
    const blood = W.S.get("ad.blood"), art = W.S.get("ad.art"); if (blood && art && art.focus) { blood.focus = art.focus; blood.dir = f; blood.at = art.at; }
    // 3D бүтэц (зүсэлтийн нүүрэнд биш): блок дотор
    for (const k of ["ad.ret", "ad.symp", "ad.mac", "ad.pre", "ad.mast"]) { const S = W.S.get(k); if (!S) continue; const p = new T.Vector3(0.06 * G, -0.21 * G, 0.06 * G); if (S.mesh.isInstancedMesh && S.mesh.count) { S.mesh.getMatrixAt(0, _m4); p.setFromMatrixPosition(_m4); } p.multiplyScalar(s); S.focus = { c: [p.x, p.y, p.z], h: [0.03 * G * s, 0.03 * G * s, 0.03 * G * s] }; S.dir = [0.5, 0.4, 1]; S.at = p; }
    // оруулга блокийн тайрах хүрээнээс гадна тул ойртох хүрээг өөрийн геометрээс (kit-ийн boxOf clipBox-оор огтолно)
    for (const S of W.list) if (/^(rm|bc)\./.test(S.key)) {
      const m = S.mesh; m.updateWorldMatrix(true, false); if (m.isInstancedMesh) m.computeBoundingBox(); else if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      _bx.copy(m.isInstancedMesh ? m.boundingBox : m.geometry.boundingBox).applyMatrix4(m.matrixWorld); const c = _bx.getCenter(new T.Vector3()), sz = _bx.getSize(_p);
      S.focus = { c: [c.x, c.y, c.z], h: [Math.max(sz.x / 2, 0.3), Math.max(sz.y / 2, 0.3), Math.max(sz.z / 2, 0.3)] }; S.at = c; S.dir = C.rim ? [0.3, 0.6, 1] : [0.5, 0.42, 1];
    }
  }
  const CELLK = ["ad.cell", "ad.bcell", "ad.beige"], DROPK = ["ad.drop", "ad.mdrop"], INNER = ["ad.ret", "ad.symp", "ad.mac", "ad.pre", "ad.cap"];
  function setLegend() {
    const it = [];
    if (W.S.get("ad.cell")) it.push({ k: "ad.cell", n: "Цагаан өөхний эс", c: FAT_MAT.cell.c1 });
    if (W.S.get("ad.beige")) it.push({ k: "ad.beige", n: "Шаргал өөхний эс", c: FAT_MAT.beige.c1 });
    if (W.S.get("ad.bcell")) it.push({ k: "ad.bcell", n: "Хүрэн өөхний эс", c: FAT_MAT.bcell.c1 });
    it.push({ k: "g.dr", n: "Липидийн дусал", c: FAT_MAT.drop.c1, ks: DROPK.filter((k) => W.S.get(k)) }, { k: "g.nu", n: "Цөм", c: FAT_MAT.nuc.c1, ks: ["ad.nuc", "ad.bnuc"].filter((k) => W.S.get(k)) }, { k: "ad.cap", n: "Хялгасан судас", c: FAT_MAT.cap.c1 }, { k: "ad.ret", n: "Торлог ширхэг", c: FAT_MAT.ret.c1 },
      { k: "ad.sep", n: "Таславч", c: FAT_MAT.sep.c1 }, { k: "ad.str", n: "Завсрын холбогч эд", c: FAT_MAT.str.c1 }, { k: "g.ve", n: "Артериол, венул, тунгалгийн", c: FAT_MAT.art.c1, ks: ["ad.art", "ad.ven", "ad.blood", "ad.lym"] },
      { k: "g.nv", n: "Мэдрэл, симпатик төгсгөл", c: FAT_MAT.nrv.c1, ks: ["ad.nrv", "ad.symp"].filter((k) => W.S.get(k)) }, { k: "g.sc", n: "Стромын эсүүд", c: FAT_MAT.mast.c1, ks: ["ad.mast", "ad.mac", "ad.pre"].filter((k) => W.S.get(k)) },
      { k: "g.in", n: C.rim ? "Эсийн зах (× 200)" : "Олон дуслант эс (× 100)", c: FAT_MAT.rhsl.c1, ks: W.list.filter((S) => /^(rm|bc)\./.test(S.key)).map((S) => S.key) });
    W.legend(it, "Эс, бүтэц");
  }
  W.onLayer = (keys, st) => { for (const k of keys) ovr[k] = st; };
  const baseSt = (k) => (k === "rm.cyt" || k === "bc.cell" ? 1 : !xray ? 0 : CELLK.includes(k) || DROPK.includes(k) || k === "ad.sep" ? 1 : k === "ad.str" ? 2 : 0);
  function applyVis() { if (!C) return; W.xray = xray; for (const S of W.list) { if (S.fading) continue; const st = ovr[S.key] ?? baseSt(S.key); if (S.state !== st) W.state(S.key, st); } W.syncLegend(); }
  W.expose = (key) => { if (!C) return; delete ovr[key]; if (INNER.includes(key)) { for (const k of CELLK.concat(DROPK, ["ad.sep"])) if (W.S.get(k) && ovr[k] !== 2) ovr[k] = 1; ovr["ad.str"] = 2; } applyVis(); };
  function applyHE() {
    const set = (k, a, b) => { const S = W.S.get(k); if (S) { S.set.u.hC1.value.set(a); S.set.u.hC2.value.set(b); } };
    set("ad.drop", he ? "#faf6f4" : FAT_MAT.drop.c1, he ? "#eee4e2" : FAT_MAT.drop.c2); set("ad.mdrop", he ? "#faf6f4" : FAT_MAT.mdrop.c1, he ? "#eee4e2" : FAT_MAT.mdrop.c2);
    set("ad.cell", he ? "#e28fae" : FAT_MAT.cell.c1, he ? "#c76f92" : FAT_MAT.cell.c2);
  }
  // блокийн хажуу (0, 1), ар (3) хавтгай ба хүрээ — эдийн масштабаар
  function setBounds() {
    const { BX, YB } = C, s = sNow();
    W.plane(0, [-1, 0, 0], BX * s); W.plane(1, [1, 0, 0], BX * s); W.plane(3, [0, 0, 1], BX * s);
    W.clipBox.min.set(-BX * s, YB * s, -BX * s); W.clipBox.max.set(BX * s, yt, zf);
  }
  // урд зүсэлт: блокийн урд гадаргуугаас (um мкм) — эдийн масштабаас үл хамааран. Дээд хязгаар нь гулсуурын алхамд (5 мкм) буухаар
  // доош бүхэлчилсэн (хүрэн өөх: 145 / 110 мкм) — syncCut() хязгаарласан утгыг гулсуурт буцааж бичнэ
  const cutMax = (v) => Math.floor(v / 5 + 1e-6) * 5;
  function setFront(um, quiet) {
    const { BX } = C, s = sNow(); fUm = clamp(fin(um, 0), 0, cutMax(BX * 1000 * 1.3)); zf = BX * s - fUm / 1000; W.plane(2, [0, 0, -1], zf); W.clipBox.max.z = zf;
    if (!quiet && built) { followFace(); focusSetup(); setViews(); }
  }
  function setTop(um, quiet) {
    const { G } = C; tUm = clamp(fin(um, 0), 0, cutMax(300 * G)); yt = -tUm / 1000; W.plane(4, [0, -1, 0], yt); W.clipBox.max.y = yt;
    if (stL) stL.a.position.y = yt + 0.02 * G;
    if (!quiet && built) { followFace(); focusSetup(); setViews(); }
  }
  // гулсуур загвартай ижил гүнийг харуулна (хүрэн өөхний жижиг блокт хязгаарлагдсан бол)
  const syncCut = () => { if (fin(P.front, 0) !== fUm) X.setParam("front", fUm); if (fin(P.top, 0) !== tUm) X.setParam("top", tUm); };
  // липидийн нөөц: эдийн масштаб (blk), олон дуслант эсийн дусал, оруулгын молекулууд; огтлолын эх матрицыг шинэчилж дахин тайрна
  const _m4 = new T.Matrix4(), _p = new T.Vector3(), _s = new T.Vector3(), _q = new T.Quaternion(), _bx = new T.Box3();
  function syncSrc(S) { const m = S.mesh, src = S.src && S.src[0]; if (!src) return; m.updateMatrixWorld(true); if (m.isInstancedMesh) { for (let i = 0; i < m.count && i < src.ms.length; i++) { m.getMatrixAt(i, _m4); src.ms[i].multiplyMatrices(m.matrixWorld, _m4); } } else if (src.ms[0]) src.ms[0].copy(m.matrixWorld); }
  function applyStore(v) {
    if (!C) return; store = clamp(v, 0, 1); const s = sScale(store);
    blk.scale.setScalar(s); blk.updateMatrixWorld(true);
    if (C.mdrops.length) { const k = dropK(store); setInstF(W.S.get("ad.mdrop"), (i, m) => { const q = C.mdrops[i]; _p.set(q.c.p[0] + q.off[0], q.c.p[1] + q.off[1], q.c.p[2] + q.off[2]); _s.setScalar(q.rd * k); m.compose(_p, _q.identity(), _s); }); }
    for (const S of W.list) if (S.blk) syncSrc(S);
    setBounds(); setFront(fUm, true); setTop(tUm, true);
    updRim(store); recutAll(); followFace();
    if (!animOn) { focusSetup(); setViews(); }
    stLo = Math.min(stLo, store); stHi = Math.max(stHi, store); if (stHi - stLo >= 0.5) X.step(3);
  }
  const setInstF = (S, fill) => { if (!S) return; const m = S.mesh, src = S.src && S.src[0]; m.updateMatrixWorld(true); for (let i = 0; i < m.count; i++) { fill(i, _m4); m.setMatrixAt(i, _m4); if (src && src.ms[i]) src.ms[i].multiplyMatrices(m.matrixWorld, _m4); } m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere(); };
  // оруулга: GLUT4 (мембран ↔ цэврүү), хадгалалтын цэврүү, HSL (цитозол ↔ дуслын гадаргуу)
  function updRim(v) {
    const Rm = C && C.rim; if (!Rm) return; const f = sstep((v - 0.3) / 0.5); // 1 — хоолны дараа (инсулин), 0 — өлсгөлөн (липолиз)
    setInstF(W.S.get("rm.glut"), (i, m) => { const g = Rm.gl[i]; m.makeTranslation(lerp(g.b[0], g.a[0], f), lerp(g.b[1], g.a[1], f), lerp(g.b[2], g.a[2], f)); });
    setInstF(W.S.get("rm.gsv"), (i, m) => { const p = Rm.gs[i], k = lerp(1, 0.2, f); m.makeScale(k, k, k).setPosition(p[0], p[1], p[2]); });
    setInstF(W.S.get("rm.hsl"), (i, m) => { const h = Rm.hs[i]; m.makeTranslation(lerp(h.b[0], h.a[0], f), lerp(h.b[1], h.a[1], f), lerp(h.b[2], h.a[2], f)); });
  }
  const stateTxt = (v) => (v >= 0.75 ? "Хоолны дараа: инсулин ↑ — липогенез, GLUT4 мембранд" : v >= 0.4 ? "Хоол хоорондын тэнцвэр" : "Өлсгөлөн: норадреналин, глюкагон ↑ — липолиз (HSL дусал дээр)");

  /* ---- анимаци: хооллолт ↔ өлсгөлөн (липогенез ↔ липолиз). Огтлол дахин тооцох тул алхам ~0.25 с ---- */
  let ph = 0, acc = 0, lastTxt = "";
  function setAnim(on) {
    animOn = !!on; if (V.playing !== animOn) V.playing = animOn;
    if (animOn) { ph = Math.acos(clamp((store - 0.55) / 0.45, -1, 1)) / TAU; acc = 1; X.step(3); }
    else if (C && built) { focusSetup(); setViews(); }
    if (stL) { stL.on = animOn; lastTxt = ""; }
    X.act("anim", { n: animOn ? "Анимацийг зогсоох" : "Хооллолт ↔ өлсгөлөн", on: animOn });
  }
  // алхам бүр бүх огтлолыг дахин тооцно: сүүлийн тооцооны хугацаанаас (W.cutMs) хамааруулж алхмыг сунгана — сул CPU-тэй утсанд
  // огтлол үндсэн урсгалын ≈ 25 %-иас ихийг эзлэхгүй (хурдан төхөөрөмжид 0.2 / 0.3 с хэвээр)
  function stepAnim(dt) {
    if (!animOn || !C) return;
    ph = (ph + dt / (RM ? 40 : 18)) % 1; acc += dt; if (acc < clamp(fin(W.cutMs, 0) * 0.004, hi ? 0.2 : 0.3, 1.2)) return; acc = 0;
    const v = 0.55 + 0.45 * Math.cos(ph * TAU); applyStore(v); X.setParam("store", Math.round(v * 100));
    const t = stateTxt(v); if (stL && t !== lastTxt) { lastTxt = t; stL.h.set(t); }
  }

  /* ---- шалгалт ---- */
  W.alias = { "ad.bcell": ["bc.cell"], "ad.mdrop": ["bc.drop"], "ad.bnuc": ["bc.nuc"], "ad.cap": ["bc.cap"], "ad.symp": ["bc.symp"], "ad.ret": ["rm.ret"], "ad.nuc": ["rm.nuc"], "ad.drop": ["rm.drop"] };
  W.jumps = { "rm.mito": ["cell", "Митохондрийг эсийн түвшинд харах", "mito"], "bc.mito": ["cell", "Митохондрийг эсийн түвшинд харах", "mito"], "rm.ser": ["cell", "Гөлгөр ЭТ-ийг эсийн түвшинд харах", "ser"], "rm.pm": ["cell", "Мембраныг эсийн түвшинд харах", "pm"] };
  const DUP = new Set(["bc.cell", "bc.drop", "bc.nuc", "bc.cap", "bc.symp", "rm.ret"]);
  const POOL = () => Object.keys(FAT_INFO).filter((k) => W.S.get(k) && !DUP.has(k));
  W.prepQuiz = (k, type) => {
    const S = W.S.get(k); if (!S) return;
    for (const S2 of W.list) {
      if (S2.fading) continue; let st = baseSt(S2.key);
      if (type === "name" && S2.key !== k) st = S2.key === "ad.str" ? 2 : st === 2 ? 2 : 1;
      if (type === "find" && INNER.includes(k)) { if (CELLK.includes(S2.key) || DROPK.includes(S2.key) || S2.key === "ad.sep") st = 1; else if (S2.key === "ad.str") st = 2; }
      if (S2.state !== st) W.state(S2.key, st);
    }
    W.syncLegend();
    if (type === "find") W.fly(S.qv || "all", 0.9);
  };
  W.onQuiz = (on) => { qOn = on; if (!on) applyVis(); };
  W.step = (what, v) => {
    if (what === "pick") { X.step(0); picked.add(v); if ((picked.has("ad.nuc") || picked.has("ad.bnuc")) && (picked.has("ad.drop") || picked.has("ad.mdrop"))) X.step(1); }
    else if (what === "quiz" && v >= 70) X.step(6);
  };
  function startQuiz() { if (animOn) setAnim(false); for (const [k, v] of [["front", 0], ["top", 0], ["xray", false]]) if (X.p[k] !== v) X.setParam(k, v); xray = false; ovr = {}; setFront(0); setTop(0); applyVis(); W.quiz.start(POOL()); }
  let inZone = false;
  const PART_OPTS = [["", "— бүтэц сонгох —"]].concat(Object.keys(FAT_INFO).filter((k) => !DUP.has(k)).map((k) => [k, FAT_INFO[k][0]]));
  // max — эдийн төрлөөр (build → paramMax)
  const FRONT_P = { k: "front", n: "Урд зүсэлтийн гүн", u: "мкм", min: 0, max: 390, step: 5, v: 0 }, TOP_P = { k: "top", n: "Хэвтээ (дээд) зүсэлтийн гүн", u: "мкм", min: 0, max: 300, step: 5, v: 0 };
  const TY = { white: 1, brown: 1, beige: 1 };

  return {
    title: "Өөхөн эдийн бичил бүтэц: цагаан, хүрэн, шаргал өөх — эс, бөөгнөрөл, судас, липидийн солилцоо (3D)",
    goal: "Цагаан өөхөн эдийн бодит харьцаатай 3D блок дээр <b>нэг дуслант олон өнцөгт адипоцит</b>, «тамгатай бөгж» цөм, <b>бөөгнөрөл ба таславч</b>, таславчийн артериол, венул, тунгалгийн судас, мэдрэл, эс бүрийг тойрох <b>хялгасан судасны сүлжээ</b>, торлог ширхэг, стромын эсийг таньж хэмжээг мэдэх; <b>хооллосон ↔ өлсгөлөн</b> үеийн эсийн хэмжээ, липолизийн молекул механизмыг (перилипин, HSL, GLUT4) ажиглаж, <b>хүрэн ба шаргал</b> өөхтэй харьцуулан «Шалгах» горимоор бататгах.",
    kit: ["Цагаан өөхний 0.6 × 0.6 × 0.42 мм блок (≈ 250 эс), хүрэн өөхний 0.23 мм блок, шаргал өөх («браунинг»)", "Урд ба хэвтээ зүсэлт, рентген, давхарга тус бүрийг нуух/тунгалаг болгох", "Липидийн нөөцийн удирдлага: эсийн диаметр, дуслын хувь, липидийн хэмжээ (шууд заалт)", "Өөхний эсийн зах × 200: кавеол, инсулины рецептор, GLUT4, HSL, перилипин", "Олон дуслант эс × 100: UCP1-тэй митохондри", "«Шалгах» горим: 10 асуулт, оноо, цуврал, алдаа"],
    theory: "<p><b>Өөхөн эд</b> (textus adiposus) — өөхний эс (адипоцит) зонхилсон тусгай холбогч эд. <b>Цагаан өөх</b> насанд хүрэгчдийн биеийн жингийн ≈ 15–25 %: эрчим хүч (триглицерид) хадгалах, дулаан тусгаарлах, механик зөөлрүүлэх, дотоод шүүрлийн (лептин, адипонектин, резистин) үүрэгтэй.</p>" +
      "<p><b>Цагаан өөхний эс:</b> 50–150 мкм, <b>нэг том липидийн дусал</b> (unilocular) эзлэхүүний ≈ 90 %-ийг эзэлж, цөмийг захад шахна («тамгатай бөгж»). Дусал мембрангүй — фосфолипидийн нэг давхар ба перилипинээр бүрхэгдэнэ. Эс бүр гадна ялтас ба торлог (III хэвийн коллаген) ширхгийн «сагсаар» хүрээлэгдэж, дор хаяж нэг хялгасан судастай шүргэлцэнэ. Эд нь таславчаар <b>бөөгнөрөлд</b> хуваагдаж, том судас, мэдрэл таславчаар явна.</p>" +
      "<p><b>Липидийн солилцоо.</b> Хоолны дараа инсулин GLUT4-ийг мембранд гаргаж глюкоз оруулна, эндотелийн LPL хиломикрон ба ЯНБЛП-ийн триглицеридийг задалж тосны хүчлийг эсэд өгнө → дахин эфиржин дусалд хуримтлагдана (<b>липогенез</b>). Өлсгөлөн, бие махбодын ачаалалд норадреналин (β-рецептор) ба глюкагон → цАМФ → PKA перилипин ба HSL-ийг фосфоржуулна → ATGL, HSL, MGL триглицеридийг тосны хүчил ба глицерол болгон задална (<b>липолиз</b>); инсулин үүнийг дарна.</p>" +
      "<p><b>Эсийн тоо ба хэмжээ.</b> Насанд хүрэгчдэд өөхний эсийн тоо харьцангуй тогтвортой (жилд ≈ 10 % шинэчлэгдэнэ): жин нэмэхэд эс голдуу <b>томорно</b> (гипертрофи), хэт таргалалтад преадипоцитоос шинэ эс үүснэ (гиперплази). Хэт томорсон эс хүчилтөрөгчийн дутагдал, макрофагийн «титэм», үрэвсэл, инсулины эсэргүүцэлтэй холбоотой.</p>" +
      "<p><b>Бүс нутгийн ялгаа.</b> Арьсан доорх өөх (хэвлий, өгзөг, гуя) — нийт өөхний ≈ 80 %, зузаан нь бүсээс хамааран хэдэн мм – хэдэн см; <b>дотор эрхтний (висцерал)</b> өөх (их, бага булчирхайн, гэдэсний хөндийн) эсүүд жижиг, судас ба мэдрэл, дархлааны эс ихтэй, липолиз нь идэвхтэй, тосны хүчлийг хаалганы венээр шууд элэгт өгдөг тул бодисын солилцооны эрсдэлтэй илүү холбоотой.</p>" +
      "<p><b>Хүрэн өөх</b> (multilocular): 20–40 мкм олон өнцөгт эс, <b>олон жижиг дусал</b>, төв бөөрөнхий цөм, UCP1 (термогенин)-тэй маш олон митохондри; хялгасан судас ба симпатик мэдрэлжүүлэлт цагаан өөхнөөс олон дахин их. Нярайд хүзүү, далны хооронд, бөөрний орчимд их; насанд хүрэгчдэд хүзүү, эгэмний дээд хэсэг, нуруу нугасны орчимд бага хэмжээгээр үлдэнэ. <b>Шаргал (beige)</b> эс цагаан өөх дотор хүйтэн ба β3-адренерг дохиогоор үүсдэг, UCP1-тэй олон дуслант эс.</p>",
    steps: ["Бүтэц дээр дарж (товшиж) монгол ба латин нэр, үүрэг, бодит хэмжээг унших",
      "Зүсэлтийн нүүрээс «тамгатай бөгж» хэлбэрийн цөм ба липидийн дуслыг олж сонгох",
      "«Рентген» горимд хялгасан судасны сүлжээ эс бүрийг хэрхэн тойрч байгааг ажиглах",
      "«Липидийн нөөц»-ийг хооллосон ↔ өлсгөлөн хооронд шилжүүлж (эсвэл анимаци) эсийн диаметр, дуслын хувийг харьцуулах",
      "«Эсийн зах (× 200)» харагдацаар перилипин, кавеол, GLUT4, HSL-ийн байрлалыг хоёр төлөвт ажиглах",
      "«Эдийн төрөл»-өөр цагаан, хүрэн, шаргал өөхийг харьцуулах (эсийн хэмжээ, дусал, цөм, судас)",
      "«Шалгах» горимд 70 %-иас дээш оноо авах"],
    params: [
      { k: "ty", n: "Эдийн төрөл", opts: [["white", "Цагаан өөх (нэг дуслант)"], ["brown", "Хүрэн өөх (олон дуслант)"], ["beige", "Шаргал өөх («браунинг»)"]], v: "white" },
      { k: "store", n: "Липидийн нөөц (0 — өлсгөлөн, 100 — хооллосон)", u: "%", min: 0, max: 100, step: 1, v: 90 },
      FRONT_P,
      TOP_P,
      { k: "xray", n: "Рентген: эсийг тунгалаг болгох (сүлжээ харах)", bool: true, v: false },
      { k: "he", n: "Бэлдмэл мэт — липид уусч хоосон (H&E)", bool: true, v: false },
      { k: "part", n: "Бүтэц сонгох (жагсаалтаас)", opts: PART_OPTS, v: "" },
      { k: "lbl", n: "Шошго", bool: true, v: true },
    ],
    actions: [{ k: "anim", n: "Хооллолт ↔ өлсгөлөн", icon: "play", pri: true }, { k: "zoom", n: "Эсийн зах (ойроос)", icon: "arrow" }, { k: "quiz", n: "Шалгах", icon: "check" }],
    chart: null,
    view: { pos: [1.2, 0.8, 1.9], target: [0, -0.2, 0] },
    reset() {
      if (animOn) setAnim(false);
      store = clamp(fin(P.store, 90) / 100, 0, 1); xray = !!P.xray; he = !!P.he;
      if (!built || ty !== (TY[P.ty] ? P.ty : "white")) build(P.ty);
      else { ovr = {}; setFront(fin(P.front, 0), true); setTop(fin(P.top, 0), true); applyStore(store); followFace(); focusSetup(); setViews(); applyVis(); applyHE(); }
      V.labels && V.labels(P.lbl !== false); W.fly(u.smallStage(V) ? "cell" : "all", 0);
      takeFocus(W, "fat", (key) => { if (TY[key]) { if (ty !== key) { X.setParam("ty", key); build(key); } W.fly("all", 0.6); return true; } if (key === "rim" || key === "bcell") { setTimeout(() => !W.dead && W.fly(C.rim ? "rim" : "bcell", 1.2), 300); return true; } return false; });
    },
    onParam(k, v) {
      if (k === "ty") { const was = ty; if (animOn) setAnim(false); ovr = {}; build(v); W.fly("all", 0.8); if (was && was !== ty) X.step(5); }
      else if (k === "store") { if (!animOn) applyStore(fin(v, 90) / 100); }
      else if (k === "front") { setFront(v); syncCut(); }
      else if (k === "top") { setTop(v); syncCut(); }
      else if (k === "xray") { xray = !!v; for (const kk of CELLK.concat(DROPK, ["ad.sep", "ad.str"])) delete ovr[kk]; applyVis(); if (xray) X.step(2); }
      else if (k === "he") { he = !!v; applyHE(); }
      else if (k === "lbl") V.labels && V.labels(!!v);
      else if (k === "part" && v) {
        if (W.quiz.on) W.quiz.answer(v);
        else if (W.S.get(v)) { W.expose(v); W.select(v, W.S.get(v).at || W.anchorOf(v)); W.focus(v); W.step("pick", v); }
        else X.note("Энэ бүтэц одоогийн загварт байхгүй (" + (FAT_INFO[v] ? FAT_INFO[v][0] : v) + ") — «Эдийн төрөл»-өөс сонгоно уу", true);
        setTimeout(() => X.setParam("part", ""), 0);
      }
    },
    onAction(k) {
      if (k === "anim") setAnim(!animOn);
      else if (k === "zoom") W.fly(C && C.rim ? "rim" : "bcell", 1.6);
      else if (k === "quiz") { if (W.quiz.on) W.quiz.stop(); else startQuiz(); }
    },
    tick(dt) {
      dt = Math.min(fin(dt, 0), 0.1); W.tick(dt); stepAnim(dt);
      const z = W.zoneAt(); if (!!z !== inZone) { inZone = !!z; if (inZone) X.step(4); }
    },
    read() {
      if (!C) return [];
      const s = sScale(store), list = C.uni.length ? C.uni : C.mul, n = list.length || 1; let dm = 0, vc = 0, vd = 0;
      for (const c of list) { const R1 = s * c.req, Rd = C.uni.length ? Math.max(0, R1 - C.rimB * s) : 0; dm += 2 * R1; vc += R1 ** 3; vd += Rd ** 3; }
      // олон дуслант эс: 3D-д цөөн төлөөлөх дусал л зурсан (огтлолын хээнд олон жижиг дусал) тул липидийн хэмжээг эсийн эзлэхүүний
      // нэрлэсэн хувиар (хооллосон үед хүрэн ≈ 40 %, шаргал ≈ 25 %) тооцож, дуслын адил нөөцөөр (dropK³) багасгана
      const k43 = (4 / 3) * Math.PI, Vc = (k43 * vc) / n, Vd = C.uni.length ? (k43 * vd) / n : Vc * (C.cfg.multi ? 0.4 : 0.25) * dropK(store) ** 3;
      return [["Эдийн төрөл", ty === "brown" ? "Хүрэн (олон дуслант)" : ty === "beige" ? "Шаргал («браунинг»)" : "Цагаан (нэг дуслант)"], ["Эсийн дундаж диаметр", "≈ " + nf((dm / n) * 1000, 0), "мкм"], ["Эсийн дундаж эзлэхүүн", "≈ " + nf(Vc * 1e6, 0), "пл"],
        ["Липидийн эзлэх хувь", "≈ " + nf((Vd / Vc) * 100, 0), "%"], ["Липид нэг эсэд", "≈ " + nf(Vd * 900, Vd * 900 < 0.01 ? 4 : 3), "мкг"], ["Төлөв", stateTxt(store)],
        ["Хялгасан судасны сегмент (эс тутамд)", nf(C.capE.length / (C.cells.length || 1), 1)], ["Сонгосон бүтэц", W.sel && FAT_INFO[W.sel] ? FAT_INFO[W.sel][0] : "—"], ["Харах талбайн өргөн", fmtLen(fieldW(V, W))]];
    },
    busy: () => animOn,
    snap: () => ({ s: W.sel || null, q: W.quiz.snap(), o: ovr }),
    load(s) {
      if (!s || typeof s !== "object") return;
      if (s.o && typeof s.o === "object") { ovr = {}; for (const [k, v] of Object.entries(s.o)) if (W.S.get(k) && (v === 0 || v === 1 || v === 2)) ovr[k] = v; applyVis(); }
      if (typeof s.s === "string" && W.S.get(s.s)) W.select(s.s, W.S.get(s.s).at || W.anchorOf(s.s)); else if (s.s === null) W.select(null);
      W.quiz.load(s.q && typeof s.q === "object" ? s.q : null, POOL());
    },
    dispose() { animOn = false; W.dispose(); },
  };
}

/* ======================= «connective» — нягт холбогч эд: шөрмөсний шатлал, харьцуулалт, холбоос ======================= */
const CT_INFO = {
  // шөрмөс (1 нэгж = 1 мм)
  "ct.para": ["Паратенон", "paratenon", "Шөрмөсийг гаднаас нь бүрхсэн сул холбогч эдийн бүрхүүл (синовиал бүрээсгүй шөрмөсөнд): судас, мэдрэл агуулж, шөрмөсийг орчны эдэд гулсуулна. Бүрээстэй шөрмөсөнд (сарвууны нугалагч) оронд нь синовиал бүрээс байна.", ["Зузаан ≈ 0.1–0.3 мм"]],
  "ct.epi": ["Эпитенон", "epitenon", "Шөрмөсийг бүхэлд нь шууд бүрхсэн нягт холбогч эдийн нимгэн бүрхүүл; дотогшоо эндотенон болж үргэлжилнэ. Судас, тунгалгийн судас, мэдрэл агуулна.", ["Зузаан ≈ 0.05–0.1 мм"]],
  "ct.endo": ["Эндотенон (багц хоорондын матриц)", "endotenon", "Багц бүрийг хүрээлж, хооронд нь холбосон сул холбогч эд: судас, мэдрэл, тунгалгийн судсыг шөрмөсний гүн рүү дамжуулна; багцуудыг бие биенээсээ гулсуулна (энерги хадгалах шөрмөсөнд онцгой).", ["Багц хоорондын зай ≈ 10–100 мкм"]],
  "ct.f3": ["Гуравдагч багц", "fasciculus tertius", "Хэдэн хоёрдогч багцыг эндотеноны зузаан таславч хүрээлж нэгтгэсэн том багц; шөрмөс хэдэн гуравдагч багцаас тогтоно.", ["Диаметр ≈ 1–3 мм"]],
  "ct.f2": ["Хоёрдогч багц", "fasciculus secundus", "Хэдэн анхдагч багцыг эндотенон нэгтгэсэн дунд түвшний багц.", ["Диаметр ≈ 150–1000 мкм"]],
  "ct.f1": ["Анхдагч багц (дэд багц)", "fasciculus primus", "Коллагены ширхэг ба тэдгээрийн хоорондох шөрмөсний эсүүдийн (теноцит) эгнээнээс тогтсон хамгийн жижиг багц; гадна талаараа эндотенонтой.", ["Диаметр ≈ 15–400 мкм"]],
  "ct.art": ["Артериол", "arteriola", "Эндотеноны таславчаар шөрмөсний уртын дагуу явж, багцуудын хооронд хялгасан судас өгнө. Шөрмөсний цусан хангамж харьцангуй бага — эдгэрэлт удаан.", ["Диаметр ≈ 30–80 мкм"]],
  "ct.ven": ["Венул", "venula", "Эндотенон ба эпитеноны венийн гуурс — артериолтой зэрэгцэн явна.", ["Диаметр ≈ 40–100 мкм"]],
  "ct.nrv": ["Мэдрэлийн салаа", "ramus nervi", "Эндотенон ба паратеноноор орж, проприоцептор (Гольджийн шөрмөсний эрхтэн, голдуу булчин–шөрмөсний уулзварт) ба өвдөлтийн төгсгөл өгнө.", ["Диаметр ≈ 20–60 мкм"]],
  // анхдагч багц (1 нэгж = 50 мкм)
  "fa.fib": ["Коллагены ширхэг (I хэв)", "fibra collagenosa", "Олон фибрилээс тогтсон, шөрмөсний уртын дагуу зэрэгцээ ширхэг. Тайван үед долгион хэлбэрийн «атираатай» (crimp) — сунахад эхлээд энэ атираа тэгширнэ (муруйн «хөлийн» хэсэг).", ["Диаметр ≈ 1–20 мкм", "Атирааны үе ≈ 20–100 мкм, өнцөг ≈ 6–20°"]],
  "fa.ten": ["Шөрмөсний эс (теноцит)", "tenocytus", "Коллагены ширхгийн хоорондох эгнээнд урт тэнхлэгийн дагуу байрласан фибробласт төрлийн эс: сунасан цөм, нимгэн далавч хэлбэрийн цухуйлтаар ширхгийг ороож, хөрш эсүүдтэйгээ завсрын холбоос (коннексин 43)-оор холбогдоно. I хэвийн коллаген ба матрицыг нийлэгжүүлж, механик ачааллыг мэдэрнэ.", ["Цөм ≈ 10–20 × 2–4 мкм"]],
  "fa.wing": ["Далавч хэлбэрийн цухуйлт", "processus aliformes tenocyti", "Теноцитын хавтгай цитоплазмын «далавч»: хөрш ширхгүүдийн хооронд сунаж, эсүүдийг гурван хэмжээст сүлжээ болгон холбоно.", ["Зузаан < 1 мкм"]],
  "fa.endo": ["Эндотенон (анхдагч багцын бүрхүүл)", "endotenon", "Анхдагч багцыг хүрээлсэн сул холбогч эдийн нимгэн давхарга; хялгасан судас ба мэдрэлийн утас агуулна.", ["Зузаан ≈ 5–20 мкм"]],
  "fa.cap": ["Хялгасан судас", "vas capillare", "Эндотеноны хялгасан судас: багцад хүчилтөрөгч, шим тэжээл өгнө. Багцын дотор судас бараг байхгүй — эсүүд тархалтаар хооллоно.", ["Диаметр ≈ 5–8 мкм"]],
  // фибрил (1 нэгж = 0.5 мкм)
  "fb.fbl": ["Коллагены фибрил", "fibrilla collagenosa", "Тропоколлагены молекулууд дөрөвний нэгээр шилжин (quarter-stagger) эгнэсэн 50–500 нм зузаантай утаслаг; электрон микроскопт 67 нм тутамд давтагдах хөндлөн зураас (D-үе) харагдана. Шөрмөсөнд зузаан ба нимгэн фибрил холилдоно (хоёр модаль тархалт).", ["Диаметр ≈ 50–500 нм", "D-үе = 67 нм"]],
  "fb.pg": ["Декорин (протеогликан)", "decorinum", "Жижиг лейцинээр баялаг протеогликан: фибрилийн «завсрын» (gap) бүсэд холбогдож, гликозаминогликан гинжээрээ хөрш фибрилүүдийг холбоно; фибрилийн зузааныг зохицуулна.", ["Уургийн цөм ≈ 40 кДа", "ГАГ гинж ≈ 20–60 нм"]],
  // бичил фибрил (1 нэгж = 10 нм)
  "mf.tc": ["Тропоколлагены молекул", "tropocollagenum", "Гурван α-гинжийн гурвалсан спираль, 300 нм урт, 1.5 нм зузаан. Фибрилд молекулууд D (67 нм)-ээр шилжиж эгнэх тул молекулын төгсгөлүүдийн хооронд «завсар» үлдэнэ.", ["300 нм × 1.5 нм", "≈ 4.4 D"]],
  "mf.gap": ["Завсрын бүс (gap)", "zona lacunaris", "Эгнээнд дараалсан хоёр молекулын хоорондох зай (≈ 0.54 D ≈ 36 нм): нягт бага тул сөрөг будалтад бараан зураас болно; эрдэсжилтийн (ясанд гидроксиапатит) эхлэх цэг.", ["≈ 36 нм"]],
  "mf.ovl": ["Давхцлын бүс (overlap)", "zona superpositionis", "Таван эгнээний бүх молекул давхцсан хэсэг (≈ 0.46 D ≈ 31 нм): нягт ихтэй тул сөрөг будалтад цайвар.", ["≈ 31 нм"]],
  "mf.xl": ["Ковалент хөндлөн холбоо", "nexus covalens (lysyl oxidase)", "Лизилоксидаза молекулын төгсгөлийн (телопептид) лизин/гидроксилизиныг альдегид болгож, хөрш молекултай ковалент холбоо үүсгэнэ — фибрилийн суналтын бат бөхийн гол эх үүсвэр. Cu²⁺ шаардлагатай; латиризмд алдагдана.", ["Телопептид ≈ 9–25 үлдэгдэл"]],
  "mf.d": ["D-үе (67 нм)", "periodus D", "Молекулын урт (≈ 4.46 D) ба нэг эгнээний давталт (5 D) — зэргэлдээ эгнээнүүд D-ээр шилжсэнээс фибрилийн хөндлөн зураас үүснэ.", ["67 нм (шөрмөс, хуурай ≈ 64–65 нм)"]],
  // гурвалсан спираль (1 нэгж = 0.25 нм)
  "th.a1": ["α1(I) гинж", "catena α1(I)", "I хэвийн коллаген нь хоёр α1 ба нэг α2 гинжтэй гетеротример. Гинж бүр полипролин II хэлбэрийн зүүн гарын спираль (нэг эргэлтэд ≈ 3.3 үлдэгдэл); гурвуулаа хоорондоо баруун гарын «супер спираль» үүсгэнэ.", ["≈ 1050 үлдэгдэл, урт ≈ 300 нм"]],
  "th.a2": ["α2(I) гинж", "catena α2(I)", "I хэвийн коллагены гурав дахь (ялгаатай) гинж; α1 гинжүүдээс амин хүчлийн дараалал нь ялгаатай.", ["≈ 1040 үлдэгдэл"]],
  "th.gly": ["Глицин (Gly)", "glycinum", "(Gly–X–Y)ₙ давталтын гурав дахь үлдэгдэл бүр глицин — хамгийн жижиг амин хүчил тул спиралийн голд таарч, гурван гинжийг нягт ороох боломж олгоно. Gly-ийн солилцлоос (жишээ нь osteogenesis imperfecta) спираль эвдэрнэ.", ["3 үлдэгдэл тутамд 1"]],
  "th.pro": ["Пролин (X байрлал)", "prolinum", "X байрлалд элбэг: цагираг бүтэц нь гинжийг полипролин II хэлбэрт хатуу барина.", ["≈ 0.286 нм үлдэгдэл бүрийн өргөгдөл"]],
  "th.hyp": ["4-гидроксипролин (Y байрлал)", "hydroxyprolinum", "Пролил-4-гидроксилаза (C аминдэм, Fe²⁺ шаардлагатай) пролиныг гидроксилжуулж, усан гүүрээр спиралийг тогтворжуулна. C аминдэмийн дутагдалд (цинга — scurvy) коллаген сул болно.", ["Y байрлалд ≈ 40 %"]],
  // харьцуулалт (1 нэгж = 100 мкм)
  "cmp.ten": ["Нягт жигд холбогч эд — шөрмөс", "textus connectivus collagenosus compactus ordinatus (tendo)", "Зэрэгцээ коллагены (I) багц, хоорондоо эгнэсэн теноцит; эс, судас цөөн. Нэг чиглэлийн суналтад маш бат бөх.", ["Коллаген ≈ 65–80 % (хуурай жин)", "Эластин ≈ 1–2 %"]],
  "cmp.lig": ["Холбоос (ligamentum)", "ligamentum", "Ясыг ястай холбоно: шөрмөсөөс ширхэг нь бага зэрэг долгионтой, чиглэл нь тодорхой хэмжээнд олон янз, эс ба эластин, протеогликан арай их; III хэвийн коллаген нэмэгдэнэ.", ["Эластин ≈ 1–5 %"]],
  "cmp.apo": ["Апоневроз / гүн фасци — давхарга", "aponeurosis, fascia profunda", "Хавтгай шөрмөс: зэрэгцээ ширхэгт давхаргууд ээлжилж, хөрш давхаргын ширхгийн чиглэл өнцөг үүсгэнэ — олон чиглэлд ачаалал даана (жишээ нь фасция лата, хэвлийн булчингийн апоневроз).", ["Давхарга ≈ 20–200 мкм"]],
  "cmp.apo2": ["Апоневрозын хөндлөн давхарга", "stratum transversum aponeurosis", "Хөрш давхаргаасаа өөр (энд ≈ 90°) чиглэлтэй ширхэгт давхарга.", ["Давхарга ≈ 20–200 мкм"]],
  "cmp.ela": ["Уян холбоос (lig. flavum)", "ligamentum flavum (textus elasticus)", "Зузаан, зэрэгцээ эластин ширхэг зонхилсон (≈ 70–80 %) холбогч эд: сунаад анхны хэлбэртээ буцна, шар өнгөтэй. Нугаламын нумуудыг холбож, нугасны сувгийн ар ханыг бүрдүүлнэ; дуу хоолойн холбоос ба шилний холбоос (lig. nuchae, амьтад) мөн уян.", ["Эластин ≈ 70–80 %", "Ширхэг ≈ 5–10 мкм"]],
  "cmp.dir": ["Нягт жигд бус холбогч эд", "textus connectivus collagenosus compactus irregularis", "Коллагены зузаан багцууд гурван хэмжээст сүлжилдсэн — бүх чиглэлийн ачаалалд тэсвэртэй: арьсны торлог давхарга (dermis reticularis), эрхтний капсул, хатуу хальс, склер.", ["Коллаген (I) зонхилно"]],
  "cmp.are": ["Сул (хөвсгөр) холбогч эд — үндсэн бодис", "textus connectivus laxus (substantia fundamentalis)", "Эс, ширхэг харьцангуй сийрэг, үндсэн бодис (гиалуронан, протеогликан, гликопротеин, ус) элбэг: хучуур эдийн доор, судас, мэдрэлийн орчим. Шингэн ба эсийн шилжилт, дархлааны хамгаалалтын гол орчин.", ["Ус ≈ 60–70 %"]],
  "are.col": ["Коллагены ширхэг", "fibra collagenosa", "Долгионтой, салаалахгүй, ягаан (эозинофил) ширхэг — суналтад бат бөх.", ["≈ 1–10 мкм"]],
  "are.ela": ["Эластин ширхэг", "fibra elastica", "Нарийн, салаалж нийлдэг, шулуун ширхэг: эластин цөм + фибриллин бичил фибрил. Сунаад (≈ 150 % хүртэл) буцна. Орцеин, Верхофф будгаар бараан.", ["≈ 0.2–1 мкм"]],
  "are.ret": ["Торлог ширхэг (III хэв)", "fibra reticularis", "III хэвийн коллагены нарийн, торлог ширхэг: мөнгөөр (аргирофил) хар, PAS эерэг. Судас, булчингийн ширхэг, өөхний эс, лимфийн эрхтний «араг».", ["≈ 0.5–2 мкм"]],
  "are.fib": ["Фибробласт", "fibroblastus", "Хамгийн элбэг эс: ширхэг ба үндсэн бодисыг нийлэгжүүлнэ. Идэвхтэй үед сэрвээтэй, том зууван цөмтэй; тайван (фиброцит) үед нарийн, бараан цөмтэй.", ["Урт ≈ 20–50 мкм"]],
  "are.mac": ["Макрофаг (гистиоцит)", "macrophagus", "Моноцитоос үүссэн, жигд бус хэлбэрийн, хуурамч хөлтэй залгигч эс: бичил биет ба эсийн үлдэгдлийг шингээж, эсрэгтөрөгчийг танилцуулна.", ["≈ 15–25 мкм"]],
  "are.mast": ["Шигүү мөхлөгт эс", "mastocytus", "Гепарин, гистамин агуулсан метахромат мөхлөгөөр дүүрэн зууван эс; IgE-ээр идэвхжиж, харшил, үрэвслийн хурц урвалыг эхлүүлнэ. Судасны дагуу олон.", ["≈ 20–30 мкм"]],
  "are.plas": ["Плазмын эс", "plasmocytus", "B лимфоцитоос ялгарсан, эсрэгбие шүүрүүлэгч эс: захдаа байрласан «цагийн нүүр» хэлбэрийн цөм, цөмийн орчимд цайвар Гольджийн бүс, базофил цитоплазм (их мөхлөгт ЭТ).", ["≈ 10–20 мкм"]],
  "are.adi": ["Өөхний эс", "adipocytus", "Сул холбогч эдэд ганц нэгээр эсвэл бөөгнөрлөөр тохиолдох нэг дуслант өөхний эс.", ["≈ 50–150 мкм"]],
  "are.cap": ["Хялгасан судас", "vas capillare", "Сул холбогч эдийн гол үүргийн нэг — хялгасан судасны орчмын шингэн солилцоо.", ["≈ 5–8 мкм"]],
  "are.lym": ["Лимфоцит", "lymphocytus", "Бага хэмжээний цитоплазмтай, бараан бөөрөнхий цөмтэй жижиг эс: дархлааны хариу урвалд оролцоно, үрэвслийн үед олширно.", ["≈ 7–10 мкм"]],
  // энтез (1 нэгж = 100 мкм)
  "ent.ten": ["Шөрмөс", "tendo", "Энтезийн дээд хэсэг: зэрэгцээ коллагены ширхэг ба теноцитын эгнээ.", ["—"]],
  "ent.ufc": ["Шохойжоогүй фибриозон мөгөөрс", "fibrocartilago non calcificata", "Эгнэсэн мөгөөрсний эсүүд (хонхорхойд) ба шөрмөсний ширхэг үргэлжилсэн бүс: II хэвийн коллаген, аггрекан агуулж, ширхгийн нугаралтыг зөөлрүүлнэ.", ["Зузаан ≈ 0.1–0.5 мм"]],
  "ent.tm": ["Шохойжилтын хил (tidemark)", "linea calcificationis", "Шохойжоогүй ба шохойжсон фибриозон мөгөөрсний хоорондох базофил, нарийн, харьцангуй шулуун хил — зөөлөн ба хатуу эдийн механик шилжилтийн шугам.", ["≈ 5–10 мкм"]],
  "ent.cfc": ["Шохойжсон фибриозон мөгөөрс", "fibrocartilago calcificata", "Эрдэсжсэн матриц дахь мөгөөрсний эсүүд; ястай жигд бус, «эрээ» хэлбэрээр шигтгэлдэж холбогдоно — зүсэлтийн хүчийг тараана.", ["Зузаан ≈ 0.1–0.3 мм"]],
  "ent.cem": ["Цементийн шугам", "linea cementalis", "Шохойжсон мөгөөрс ба ясны хоорондох нимгэн, жигд бус хил.", ["≈ 1–5 мкм"]],
  "ent.bone": ["Яс (ясны ялтас)", "os (lamellae)", "Ясны эс (остеоцит) хонхорхойд байрласан эрдэсжсэн матриц — энтезийн суурь.", ["—"]],
  // булчин–шөрмөсний уулзвар (1 нэгж = 10 мкм)
  "mtj.mus": ["Хөндлөн судалт булчингийн ширхэг", "myofibra striata", "Булчингийн ширхгийн төгсгөл: миофибрил хүчийг сарколеммаар дамжуулан шөрмөсөнд өгнө.", ["Диаметр ≈ 10–100 мкм"]],
  "mtj.fing": ["Хуруу хэлбэрийн нугалаас", "plicae juncturae myotendineae", "Булчингийн ширхгийн төгсгөлийн мембран гүн атираа үүсгэж, шүргэлцэх талбайг 10–20 дахин ихэсгэнэ: хүч мембранд перпендикуляр биш, шүргэгч (зүсэлтийн) чиглэлд дамжина. Актин → талин/винкулин → интегрин α7β1 ба дистрофин–гликопротеины цогцолбор → ламинин → коллаген.", ["Нугаласын гүн ≈ 5–10 мкм"]],
  "mtj.col": ["Шөрмөсний коллагены ширхэг", "fibrae collagenosae tendinis", "Нугалааны хонхорт орж, суурь ялтастай холбогдоно.", ["≈ 1–5 мкм"]],
  "mtj.bl": ["Суурь ялтас", "lamina basalis", "Сарколеммын гадна талын ламинин, IV хэвийн коллагены давхарга — нугалаасыг дагаж, шөрмөсний коллагентай холбогдоно.", ["≈ 50–100 нм"]],
};
const CT_MAT = {
  para: { pat: 2, c1: "#f4dde3", c2: "#5a3a86", c3: "#fff2f5", s: 0.012, k: [0.35, 0.9, 0.05, 1.2], dir: [0, 0, 0], ghost: 0.12, rim: "#fff6f8" },
  epi: { pat: 2, c1: "#e9b3c0", c2: "#4a2a78", c3: "#f8d8e0", s: 0.008, k: [0.55, 0.5, 0.1, 1.6], dir: [0, 0, 0], ghost: 0.12 },
  endo: { pat: 2, c1: "#f6e1e6", c2: "#5a3a86", c3: "#fff4f6", s: 0.01, k: [0.3, 0.9, 0.12, 1.2], dir: [0, 0, 0] },
  f3: { pat: 2, c1: "#efcbd4", c2: "#4a2a78", c3: "#fbe6eb", s: 0.01, k: [0.35, 0.7, 0.08, 1.4], dir: [0, 0, 0] },
  f2: { pat: 2, c1: "#e8bcc7", c2: "#4a2a78", c3: "#f6dbe2", s: 0.01, k: [0.35, 0.6, 0.08, 1.4], dir: [0, 0, 0] },
  f1: { pat: 2, c1: "#e9a3b4", c2: "#3e2470", c3: "#f9d3dc", s: 0.006, k: [0.6, 0.25, 0.16, 2.2], k2: [1, 0.12, 1, 0], dir: [1, 0, 0] },
  art: { pat: 4, c1: "#d05a6d", c2: "#47205e", c3: "#ec98a5", s: 0.004, k: [0.55, 0, 0.35, 0.01], rim: "#ff8fa0" },
  ven: { pat: 4, c1: "#6178c2", c2: "#2b2a6e", c3: "#9aaee0", s: 0.004, k: [0.72, 0, 0.2, 0], rim: "#a9bcff" },
  nrv: { pat: 8, c1: "#f0d48a", c2: "#8a5d1c", c3: "#fff6d8", s: 0.003, k: [0.25, 0.75, 0, 0], rim: "#fff0b0" },
  // анхдагч багц
  fib: { pat: 0, c1: "#f1a9ba", c2: "#d98399", s: 0.35, k: [0.35, 0, 0, 0], rim: "#ffe0e8", rimK: 0.35, rough: 0.45 },
  ten: { pat: 0, c1: "#5b3a9a", c2: "#2e1760", s: 0.05, k: [0.8, 0, 0, 0], rim: "#d8c8ff" },
  wing: { pat: 0, c1: "#b79ad8", c2: "#8b6cb8", s: 0.1, k: [0.3, 0, 0, 0], rim: "#efe4ff", rimK: 0.4, ghost: 0.2 },
  fendo: { pat: 0, c1: "#fbe9ee", c2: "#f0d0da", s: 0.3, k: [0.3, 0, 0, 0], ghost: 0.12, rim: "#ffffff" },
  fcap: { pat: 0, c1: "#cf4a63", c2: "#a12f49", s: 0.2, k: [0.4, 0, 0, 0], rim: "#ff9cb0" },
  // фибрил: D-зураас (хээ 6 — тэнхлэгийн дагуух хөндлөн зураас, локал y)
  fbl: { pat: 6, c1: "#f4cfd8", c2: "#f4cfd8", c3: "#f4cfd8", s: 40, k: [0.001, 0.134, 0.42, 0], k2: [1, 0, 1, 0], dir: [0, 1, 0], rim: "#fff4f7", rimK: 0.3, rough: 0.4 },
  pg: { pat: 0, c1: "#5aa7d6", c2: "#2f78a8", s: 0.05, k: [0.3, 0, 0, 0], rim: "#e0f4ff", rimK: 0.4 },
  // бичил фибрил
  tc: { pat: 0, c1: "#e58aa2", c2: "#c86a85", s: 0.5, k: [0.25, 0, 0, 0], rim: "#ffe0ea", rimK: 0.35 },
  gap: { pat: 0, c1: "#3b4f7a", c2: "#2b3b60", s: 1, k: [0.2, 0, 0, 0], ghost: 0.22, rim: "#9fb6e8" },
  ovl: { pat: 0, c1: "#f3e3b0", c2: "#e7d08a", s: 1, k: [0.2, 0, 0, 0], ghost: 0.16, rim: "#fff6d8" },
  xl: { pat: 0, c1: "#ffd23f", c2: "#e0a800", s: 0.2, k: [0.3, 0, 0, 0], rim: "#fff4b8", rimK: 0.5 },
  dbar: { pat: 0, c1: "#9fe0ff", c2: "#6bbbe0", s: 1, k: [0.1, 0, 0, 0], rim: "#e8f8ff", rimK: 0.5 },
  // гурвалсан спираль
  a1: { pat: 0, c1: "#e45d7d", c2: "#c03d5e", s: 2, k: [0.25, 0, 0, 0], rim: "#ffd0dc", rimK: 0.35 },
  a2: { pat: 0, c1: "#4f8fe0", c2: "#2f62b0", s: 2, k: [0.25, 0, 0, 0], rim: "#d6e6ff", rimK: 0.35 },
  gly: { pat: 0, c1: "#f4f4f4", c2: "#d8d8d8", s: 1, k: [0.1, 0, 0, 0], rim: "#ffffff" },
  pro: { pat: 0, c1: "#f0a040", c2: "#c87818", s: 1, k: [0.15, 0, 0, 0], rim: "#ffe6c0" },
  hyp: { pat: 0, c1: "#c83a3a", c2: "#8e2020", s: 1, k: [0.15, 0, 0, 0], rim: "#ffc8c8" },
  // харьцуулалт (1 нэгж = 100 мкм): хээний алхам 0.05 = 5 мкм
  cten: { pat: 2, c1: "#e59aac", c2: "#3e2470", c3: "#fbe4ea", s: 0.11, k: [0.95, 0.15, 0.22, 1.5], k2: [1, 0.12, 1, 0], dir: [1, 0, 0] },
  clig: { pat: 2, c1: "#e3a0b0", c2: "#3e2470", c3: "#fbe4ea", s: 0.11, k: [0.85, 0.7, 0.26, 1.4], k2: [1, 0.12, 1, 0.25], dir: [1, 0, 0] },
  capo: { pat: 2, c1: "#e298aa", c2: "#3e2470", c3: "#fbe4ea", s: 0.11, k: [0.95, 0.2, 0.16, 1.5], dir: [1, 0, 0] },
  capo2: { pat: 2, c1: "#d68ea2", c2: "#3e2470", c3: "#f8dce3", s: 0.11, k: [0.95, 0.2, 0.16, 1.5], dir: [0, 0, 1] },
  cela: { pat: 2, c1: "#f2d2b8", c2: "#3e2470", c3: "#4b2b6a", s: 0.1, k: [0.85, 0.35, 0.08, 1.7], dir: [1, 0, 0] },
  cdir: { pat: 2, c1: "#e096a8", c2: "#3e2470", c3: "#fbe4ea", s: 0.13, k: [0.9, 1.0, 0.12, 1.3], k2: [1, 0.12, 1, 0.2], dir: [0, 0, 0] },
  care: { pat: 0, c1: "#e6eef8", c2: "#d4e0ee", s: 0.4, k: [0.2, 0, 0, 0], ghost: 0.1, rim: "#ffffff" },
  acol: { pat: 0, c1: "#ee9fb2", c2: "#d97f96", s: 0.05, k: [0.35, 0, 0, 0], rim: "#ffe2ea", rimK: 0.35 },
  aela: { pat: 0, c1: "#4a2b6e", c2: "#2e1748", s: 0.05, k: [0.3, 0, 0, 0], rim: "#c8b0ff", rimK: 0.4 },
  aret: { pat: 0, c1: "#2c2c3a", c2: "#15151f", s: 0.05, k: [0.2, 0, 0, 0], rim: "#a0a0c0", rimK: 0.4 },
  afib: { pat: 0, c1: "#c7a6e0", c2: "#6a46a0", s: 0.03, k: [0.55, 0, 0, 0], rim: "#f2e8ff" },
  amac: { pat: 0, c1: "#c9a07a", c2: "#7a5236", s: 0.025, k: [0.7, 0, 0, 0], rim: "#ffe6cc" },
  amast: { pat: 0, c1: "#8e4bb4", c2: "#3c1462", s: 0.012, k: [1.0, 0, 0, 0], rim: "#f0d8ff" },
  aplas: { pat: 0, c1: "#7a68c8", c2: "#4a3a9a", s: 0.03, k: [0.5, 0, 0, 0], rim: "#e0dcff" },
  aadi: { pat: 0, c1: "#f7dc84", c2: "#ecca5e", s: 0.3, k: [0.3, 0, 0, 0], rim: "#fff6cf", rimK: 0.35 },
  acap: { pat: 0, c1: "#cf4a63", c2: "#a12f49", s: 0.05, k: [0.4, 0, 0, 0], rim: "#ff9cb0" },
  alym: { pat: 0, c1: "#3e2a8a", c2: "#24145c", s: 0.02, k: [0.6, 0, 0, 0], rim: "#d8ccff" },
  // энтез
  eten: { pat: 2, c1: "#e9a3b4", c2: "#3e2470", c3: "#f9d3dc", s: 0.06, k: [0.6, 0.25, 0.2, 2.4], dir: [0, 1, 0] },
  eufc: { pat: 9, c1: "#d8c2e2", c2: "#4a2a78", c3: "#f6eef8", s: 0.16, k: [0.22, 0.25, 0, 0], k2: [1, 0.12, 2.4, 0] },
  etm: { pat: 0, c1: "#3a2a7a", c2: "#24185a", s: 0.05, k: [0.4, 0, 0, 0], rim: "#b8a8ff" },
  ecfc: { pat: 9, c1: "#9c86c6", c2: "#3a2266", c3: "#e8dcf2", s: 0.16, k: [0.2, 0.3, 0, 0] },
  ecem: { pat: 0, c1: "#5a3a8a", c2: "#3a2266", s: 0.05, k: [0.3, 0, 0, 0] },
  ebone: { pat: 9, c1: "#e7a7b0", c2: "#5a2a5a", c3: "#f3d6da", s: 0.2, k: [0.14, 0.1, 0, 0] },
  // булчин–шөрмөсний уулзвар (1 нэгж = 10 мкм)
  mmus: { pat: 6, c1: "#c9485e", c2: "#4a2a78", c3: "#e07a8c", s: 0.9, k: [0.06, 0.25, 0.4, 0], k2: [1, 0.12, 1, 0], dir: [0, 1, 0], rim: "#ffb0bc" },
  mfing: { pat: 0, c1: "#d4566c", c2: "#b03a52", s: 0.2, k: [0.3, 0, 0, 0], rim: "#ffc0cc", rimK: 0.35 },
  mcol: { pat: 0, c1: "#f3c1cd", c2: "#e2a0b2", s: 0.2, k: [0.3, 0, 0, 0], rim: "#fff0f4", rimK: 0.3 },
  mbl: { pat: 0, c1: "#9fd6c6", c2: "#6cb8a4", s: 0.2, k: [0.2, 0, 0, 0], ghost: 0.25, rim: "#e6fff8" },
};
// суналт (%) → хүчдэл (МПа): хөлийн (атираа тэгширнэ), шугаман (E ≈ 1.5 ГПа), бичил тасрал, тасрал
const ctStress = (e) => (e <= 0 ? 0 : e < 2 ? 0.212 * (Math.exp(1.828 * e) - 1) : e < 6 ? 8 + 15 * (e - 2) : e < 8 ? 68 + 15 * (e - 6) - 2 * (e - 6) ** 2 : 90 * (1 - sstep((e - 8) / 1.5)));
const ctRegion = (e) => (e < 2 ? "Хөлийн хэсэг (атираа тэгширнэ)" : e < 6 ? "Шугаман (уян) хэсэг" : e < 8 ? "Бичил тасрал (фибрил гулсана)" : e < 9.5 ? "Тасрал (макро)" : "Бүрэн тасарсан");

/* ---- 2D гүдгэр олон өнцөгт (шөрмөсний хөндлөн огтлолын шатлалт Вороной) ---- */
function clip2(P, nx, ny, d) { const out = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], da = nx * a[0] + ny * a[1] - d, db = nx * b[0] + ny * b[1] - d; if (da <= 0) out.push(a); if ((da <= 0) !== (db <= 0)) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } return out; }
const area2 = (P) => { let s = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
const cent2 = (P) => { let x = 0, y = 0; for (const p of P) { x += p[0]; y += p[1]; } return [x / (P.length || 1), y / (P.length || 1)]; };
const inPoly2 = (P, q, m = 0) => { for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], ex = b[0] - a[0], ey = b[1] - a[1], l = Math.hypot(ex, ey) || 1; if ((ey * (q[0] - a[0]) - ex * (q[1] - a[1])) / l > -m) return false; } return true; };
// гүдгэр (цагийн зүүний эсрэг) олон өнцөгтийг дотогшоо g-ээр жижигрүүлэх
function inset2(P, g) { let Q = P; for (let i = 0; i < P.length && Q.length >= 3; i++) { const a = P[i], b = P[(i + 1) % P.length], ex = b[0] - a[0], ey = b[1] - a[1], l = Math.hypot(ex, ey); if (l < 1e-9) continue; const nx = ey / l, ny = -ex / l; Q = clip2(Q, nx, ny, nx * a[0] + ny * a[1] - g); } return Q; }
// эх олон өнцөгт дотор n үр (Ллойд 2 удаа) → хүүхэд нүднүүд (хоорондоо gap зайтай)
function vor2(P, n, gap, R) {
  const A = Math.abs(area2(P)), md0 = Math.sqrt(A / n) * 0.75, S = []; let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const p of P) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
  for (let t = 0; t < 4000 && S.length < n; t++) { const q = [lerp(x0, x1, R()), lerp(y0, y1, R())]; if (!inPoly2(P, q, md0 * 0.3)) continue; if (S.some((s) => Math.hypot(s[0] - q[0], s[1] - q[1]) < md0)) continue; S.push(q); }
  const cells = (g) => S.map((s, i) => { let C = P; for (let j = 0; j < S.length && C.length >= 3; j++) { if (j === i) continue; const dx = S[j][0] - s[0], dy = S[j][1] - s[1], l = Math.hypot(dx, dy) || 1, nx = dx / l, ny = dy / l; C = clip2(C, nx, ny, nx * (s[0] + S[j][0]) / 2 + ny * (s[1] + S[j][1]) / 2 - g / 2); } return C; });
  for (let it = 0; it < 2; it++) { const Cs = cells(0); Cs.forEach((C, i) => { if (C.length >= 3) S[i] = cent2(C); }); }
  return { seeds: S, cells: cells(gap).filter((C) => C.length >= 3 && Math.abs(area2(C)) > 1e-6) };
}
// 2D олон өнцөгтийг x тэнхлэгийн дагуу шахсан призм (хана гадагш харна)
function prismMD(P, x0, x1) {
  const d = md(), n = P.length, c = cent2(P);
  for (const x of [x0, x1]) for (const p of P) d.p.push(x, p[0], p[1]);
  const tri = (a, b, e) => { const A = [d.p[a * 3], d.p[a * 3 + 1], d.p[a * 3 + 2]], B = [d.p[b * 3], d.p[b * 3 + 1], d.p[b * 3 + 2]], E = [d.p[e * 3], d.p[e * 3 + 1], d.p[e * 3 + 2]];
    const nn = crs([B[0] - A[0], B[1] - A[1], B[2] - A[2]], [E[0] - A[0], E[1] - A[1], E[2] - A[2]]), m = [(A[0] + B[0] + E[0]) / 3 - (x0 + x1) / 2, (A[1] + B[1] + E[1]) / 3 - c[0], (A[2] + B[2] + E[2]) / 3 - c[1]];
    if (dot3(nn, m) < 0) d.i.push(a, e, b); else d.i.push(a, b, e); };
  for (let k = 0; k < n; k++) { const k1 = (k + 1) % n; tri(k, k1, n + k1); tri(k, n + k1, n + k); }
  for (let k = 1; k < n - 1; k++) { tri(0, k, k + 1); tri(n, n + k, n + k + 1); }
  return d;
}
const boxMD = (x0, y0, z0, x1, y1, z1) => polyMD(convexPoly([x0, y0, z0], [x1, y1, z1], []));

function ctLab(X) {
  const K = L.histKit, u = K.util, P = X.p;
  let animOn = false;
  const W = K.world(X, { title: "Нягт холбогч эд: шөрмөсний шатлал", um: 1000, minD: 0.002, maxD: 170, info: CT_INFO, onPlay: (on) => setAnim(on), zones: [] });
  const V = W.V, T = W.T, hi = W.hi, BGU = W.BGU;
  const { v3, M4, qUp, mat, addM, recutAll } = base(W);
  W.focusDir = [0.45, 0.3, 1];
  let C = null, model = "", strain = 0, xc = 5, longCut = false, xray = false, ovr = {}, built = false, qOn = false, zSeen = new Set();
  const picked = new Set();
  const FP = [-12, 0, 0], BP = [-24, 0, 0], MP = [-46, 0, 0], HP = [-88, 0, 0], NP = [10, 0, 0];
  const grp = (p) => { const g = new T.Group(); g.position.set(p[0], p[1], p[2]); W.root.add(g); return g; };
  const gF = grp(FP), gB = grp(BP), gM = grp(MP), gH = grp(HP), gN = grp(NP);
  const iAdd = (g, key, d, p, o = {}) => addM(key, d, p, Object.assign({ noCap: true, noClip: true, parent: g, level: 2 }, o));
  const yx = new T.Quaternion().setFromAxisAngle(v3(0, 0, 1), -Math.PI / 2); // локал y → x
  const rot = (p, q, s) => mat(p, q, s);
  const _m4 = new T.Matrix4(), _p = new T.Vector3(), _s = new T.Vector3(), _q = new T.Quaternion(), _bx = new T.Box3();
  const setInstF = (S, fill) => { if (!S) return; const m = S.mesh; for (let i = 0; i < m.count; i++) { fill(i, _m4); m.setMatrixAt(i, _m4); } m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere(); };

  /* ======== 1) шөрмөс: хөндлөн огтлолын шатлал (1 нэгж = 1 мм) ======== */
  function buildTendon() {
    const R = rng(53), RT = 2.45, Rc = 2.41, X0 = -5, X1 = 5.2;
    const disk = []; for (let k = 0; k < 72; k++) { const a = (k / 72) * TAU; disk.push([Math.cos(a) * Rc, Math.sin(a) * Rc]); }
    // гуравдагч: эхлээд завсаргүй нүднээс судасны байрлал (гурвалсан огтлолцол)
    const t0 = vor2(disk, 5, 0, R), vs = [];
    const allV = []; t0.cells.forEach((Cl) => Cl.forEach((p) => { if (Math.hypot(p[0], p[1]) < Rc - 0.15) allV.push(p); }));
    for (const p of allV) if (!vs.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.2)) vs.push(p);
    const ter = vor2(disk, 5, 0.075, rng(53)).cells.map((Cl) => { let Q = inset2(Cl, 0.0); const c = cent2(Q); for (const v of vs) { const dx = c[0] - v[0], dy = c[1] - v[1], l = Math.hypot(dx, dy) || 1, nx = -dx / l, ny = -dy / l; Q = clip2(Q, nx, ny, nx * v[0] + ny * v[1] - 0.1); } return Q; }).filter((Q) => Q.length >= 3);
    const sec = [], pri = [];
    for (const Tp of ter) { const inner = inset2(Tp, 0.012), n2 = Math.max(3, Math.round(Math.abs(area2(inner)) / 0.42)); for (const S2 of vor2(inner, n2, 0.026, R).cells) { sec.push(S2); const in2 = inset2(S2, 0.004), n1 = Math.max(2, Math.round(Math.abs(area2(in2)) / 0.075)); for (const S1 of vor2(in2, n1, 0.008, R).cells) pri.push(S1); } }
    const merge = (list) => { const d = md(); for (const Pp of list) { const s = prismMD(Pp, X0, X1), b = d.p.length / 3; d.p.push(...s.p); for (const i of s.i) d.i.push(i + b); } return d; };
    const lat = (prof) => { const d = ringLatheMD(prof, hi ? 96 : 56); return d; };
    const rz = M4().makeRotationZ(-Math.PI / 2);
    addM("ct.endo", lat([[0, X0], [RT, X0], [RT, X1], [0, X1]]), CT_MAT.endo, { level: 0, grp: "endo", m4: rz, S: { qv: "face" } });
    addM("ct.f3", merge(ter), CT_MAT.f3, { level: 1, grp: "fas", S: { qv: "face" } });
    addM("ct.f2", merge(sec), CT_MAT.f2, { level: 2, grp: "fas", S: { qv: "face" } });
    addM("ct.f1", merge(pri), CT_MAT.f1, { level: 3, grp: "fas", S: { qv: "face" } });
    addM("ct.epi", lat([[RT, X0], [2.56, X0], [2.56, 3.6], [RT, 3.6]]), CT_MAT.epi, { level: 1, grp: "sheath", m4: rz, S: { qv: "all" } });
    addM("ct.para", lat([[2.6, X0], [2.76, X0], [2.76, 1.6], [2.6, 1.6]]), CT_MAT.para, { level: 1, grp: "sheath", m4: rz, S: { qv: "all" } });
    // эндотеноны судас, мэдрэл: гуравдагч багцын уулзварт (+ эпитенонд)
    const seg = [[0, X0, 0], [0, X1, 0]], rad = hi ? 24 : 14, tb = (ro, ri) => u.tubeMD(T, seg, () => ro, ri == null ? null : () => ri, 3, rad);
    const A = [], Vn = [], N = [], vp = [];
    vs.forEach((v, i) => { const a = R() * TAU, o = 0.045; vp.push({ a: [v[0] + Math.cos(a) * o, v[1] + Math.sin(a) * o], v: [v[0] - Math.cos(a) * o, v[1] - Math.sin(a) * o], n: i % 2 === 0 ? [v[0] + Math.cos(a + 1.6) * 0.05, v[1] + Math.sin(a + 1.6) * 0.05] : null }); A.push(rot([0, v[0] + Math.cos(a) * o, v[1] + Math.sin(a) * o], yx, [1, 1, 1])); Vn.push(rot([0, v[0] - Math.cos(a) * o, v[1] - Math.sin(a) * o], yx, [1, 1, 1])); if (i % 2 === 0) N.push(rot([0, v[0] + Math.cos(a + 1.6) * 0.05, v[1] + Math.sin(a + 1.6) * 0.05], yx, [1, 1, 1])); });
    for (const a of [0.6, 2.6, 4.4]) { const r = 2.5; A.push(rot([0, Math.cos(a) * r, Math.sin(a) * r], yx, [0.8, 1, 0.8])); Vn.push(rot([0, Math.cos(a + 0.05) * r, Math.sin(a + 0.05) * r], yx, [0.8, 1, 0.8])); }
    addM("ct.art", tb(0.03, 0.017), Object.assign({}, CT_MAT.art, { k: [0.55, 0, 0.35, 0.0185] }), { ms: A, level: 4, grp: "ves", S: { qv: "face" } });
    addM("ct.ven", tb(0.04, 0.034), CT_MAT.ven, { ms: Vn, level: 4, grp: "ves", S: { qv: "face" } });
    addM("ct.nrv", tb(0.026, null), CT_MAT.nrv, { ms: N, level: 4, grp: "ves", dir: [0, 1, 0], S: { qv: "face" } });
    C.ten = { ter, sec, pri, vs, vp, RT };
    buildFas(); buildFibril(); buildMicro(); buildHelix();
    W.zones = [{ c: FP, r: 6, um: 50, n: "× 20 — анхдагч багц" }, { c: BP, r: 6.5, um: 0.5, n: "× 2000 — ширхэг ба фибрил" }, { c: MP, r: 19, um: 0.01, n: "× 100 000 — бичил фибрил" }, { c: HP, r: 34, um: 0.00025, n: "× 4 000 000 — гурвалсан спираль" }];
  }

  /* ---- анхдагч багц (1 нэгж = 50 мкм): атираатай ширхэг, теноцитын эгнээ ---- */
  const LAM = 1.2, A0 = 0.075; // атирааны үе 60 мкм, далайц 3.75 мкм (өнцөг ≈ 21°)
  const crimpA = (e) => A0 * (1 - sstep(e / 2.6));
  function buildFas() {
    const R = rng(61), sp = hi ? 0.3 : 0.36, rf = sp * 0.38, fib = [];
    for (let a = -8; a <= 8; a++) for (let b = -8; b <= 8; b++) { const y = (a + b * 0.5) * sp, z = b * sp * 0.866, r = Math.hypot(y, z); if (r < 1.8) fib.push({ y: y + (R() - 0.5) * 0.04, z: z + (R() - 0.5) * 0.04, r: rf * lerp(0.8, 1.15, R()), ph: (R() - 0.5) * 0.35, br: R() < 0.45, bx: (R() - 0.5) * 1.2 }); }
    const nr = hi ? 61 : 41, ns = hi ? 8 : 5, nv = nr * ns + 2, tot = fib.length * nv, pos = new Float32Array(tot * 3), idx = [];
    fib.forEach((f, fi) => { const b = fi * nv; for (let k = 0; k < nr - 1; k++) for (let j = 0; j < ns; j++) { const j1 = (j + 1) % ns, a0 = b + k * ns + j, a1 = b + k * ns + j1, c0 = a0 + ns, c1 = a1 + ns; idx.push(a0, a1, c0, a1, c1, c0); }
      const s0 = b + nr * ns, s1 = s0 + 1; for (let j = 0; j < ns; j++) { const j1 = (j + 1) % ns; idx.push(s0, b + j1, b + j, s1, b + (nr - 1) * ns + j, b + (nr - 1) * ns + j1); } });
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(pos, 3)); g.setIndex(idx);
    C.fas = { fib, nr, ns, nv, g, cells: [], wings: [] };
    fillFas(strain); g.computeVertexNormals();
    iAdd(gF, "fa.fib", g, CT_MAT.fib, { S: { qv: "fasc" } });
    // теноцит: хөрш гурван ширхгийн хоорондох завсарт, уртын дагуу эгнээ
    const cells = [];
    for (let i = 0; i < fib.length; i++) for (let j = i + 1; j < fib.length; j++) { const a = fib[i], bq = fib[j]; if (Math.hypot(a.y - bq.y, a.z - bq.z) > sp * 1.15) continue; if (R() > 0.33) continue;
      const my = (a.y + bq.y) / 2, mz = (a.z + bq.z) / 2, ny = -(bq.z - a.z), nz = bq.y - a.y, l = Math.hypot(ny, nz) || 1, o = sp * 0.29 * (R() < 0.5 ? 1 : -1), y = my + (ny / l) * o, z = mz + (nz / l) * o; if (Math.hypot(y, z) > 1.75) continue;
      for (let x = -2.6 + R() * 0.6; x < 2.6; x += lerp(0.7, 1.0, R())) cells.push({ x, y, z, ph: a.ph, ang: Math.atan2(nz, ny) }); }
    C.fas.cells = cells;
    iAdd(gF, "fa.ten", ellMD(T, BGU, hi ? 2 : 1, 1, 1, 1), CT_MAT.ten, { ms: cells.map(() => M4()), S: { qv: "fasc" } });
    const wg = boxMD(-0.5, -0.5, -0.5, 0.5, 0.5, 0.5);
    iAdd(gF, "fa.wing", wg, CT_MAT.wing, { ms: cells.flatMap(() => [M4(), M4(), M4()]), S: { qv: "fasc" } });
    placeTen(strain);
    // эндотенон (тунгалаг) ба хялгасан судас
    const sh = ringLatheMD([[1.92, -3.3], [2.0, -3.3], [2.0, 3.3], [1.92, 3.3]], hi ? 64 : 40);
    iAdd(gF, "fa.endo", sh, CT_MAT.fendo, { m4: M4().makeRotationZ(-Math.PI / 2), S: { qv: "fasc" } });
    const cp = []; for (let k = 0; k <= 24; k++) { const x = -3.3 + k * 0.275; cp.push([x, 2.1 * Math.cos(1.1 + 0.12 * Math.sin(x)), 2.1 * Math.sin(1.1 + 0.12 * Math.sin(x))]); }
    iAdd(gF, "fa.cap", polyTube(cp, 0.09, hi ? 10 : 6, false), CT_MAT.fcap, { S: { qv: "fasc" } });
  }
  // ширхгийн оройнууд: x-ийн дагуу цагираг, y-д атираа (бүх ширхэг ижил фазтай — багц даяар зураас мэт харагдана)
  function fillFas(e) {
    const F = C.fas, pos = F.g.attributes.position.array, a = crimpA(e), sx = 1 + e / 100, ns = F.ns, nr = F.nr, w = (TAU / LAM);
    const gapW = e >= 8 ? (e - 8) * 0.35 : 0;
    F.fib.forEach((f, fi) => {
      const b = fi * F.nv;
      for (let k = 0; k < nr; k++) {
        let x = -3 + (6 * k) / (nr - 1);
        if (gapW > 0 && f.br && Math.abs(x - f.bx) < gapW / 2) x = x < f.bx ? f.bx - gapW / 2 : f.bx + gapW / 2;
        const y = f.y + a * Math.sin(w * x + f.ph), dy = a * w * Math.cos(w * x + f.ph), l = Math.hypot(1, dy), Ny = 1 / l, Nx = -dy / l, xs = x * sx;
        const pull = gapW > 0 && f.br && Math.abs(x - f.bx) <= gapW / 2 + 1e-6 ? 0.35 : 1; // тасарсан үзүүр нарийснa
        for (let j = 0; j < ns; j++) { const q = (j / ns) * TAU, cs = Math.cos(q) * f.r * pull, sn = Math.sin(q) * f.r * pull, o = (b + k * ns + j) * 3; pos[o] = xs + Nx * cs; pos[o + 1] = y + Ny * cs; pos[o + 2] = f.z + sn; }
      }
      const s0 = (b + nr * ns) * 3; pos[s0] = -3 * sx; pos[s0 + 1] = f.y + a * Math.sin(-w * 3 + f.ph); pos[s0 + 2] = f.z; pos[s0 + 3] = 3 * sx; pos[s0 + 4] = f.y + a * Math.sin(w * 3 + f.ph); pos[s0 + 5] = f.z;
    });
    F.g.attributes.position.needsUpdate = true; F.g.computeBoundingSphere();
  }
  function placeTen(e) {
    const F = C.fas, a = crimpA(e), sx = 1 + e / 100, w = TAU / LAM;
    setInstF(W.S.get("fa.ten"), (i, m) => { const c = F.cells[i], y = c.y + a * Math.sin(w * c.x + c.ph), ang = Math.atan(a * w * Math.cos(w * c.x + c.ph)); _q.setFromAxisAngle(_p.set(0, 0, 1), ang); m.compose(_p.set(c.x * sx, y, c.z), _q, _s.set(0.17 * (1 + e / 60), 0.026, 0.034)); });
    setInstF(W.S.get("fa.wing"), (i, m) => { const c = F.cells[(i / 3) | 0], k = i % 3, y = c.y + a * Math.sin(w * c.x + c.ph), ang = c.ang + (k * TAU) / 3 + 0.5; _q.setFromAxisAngle(_p.set(1, 0, 0), ang); _p.set(c.x * sx, y + Math.cos(ang) * 0.07, c.z + Math.sin(ang) * 0.07); m.compose(_p, _q, _s.set(0.36 * (1 + e / 60), 0.12, 0.008)); });
  }

  /* ---- ширхэг ба фибрил (1 нэгж = 0.5 мкм): D-зураастай фибрилүүд, декорин ---- */
  function buildFibril() {
    const R = rng(67), fb = [];
    for (let t = 0; t < 9000 && fb.length < (hi ? 140 : 90); t++) { const big = R() < 0.4, r = big ? lerp(0.17, 0.3, R()) : lerp(0.06, 0.12, R()), a = R() * TAU, d = Math.sqrt(R()) * (2.35 - r), y = Math.cos(a) * d, z = Math.sin(a) * d; if (fb.some((f) => Math.hypot(f.y - y, f.z - z) < f.r + r + 0.025)) continue; fb.push({ y, z, r, sh: (R() - 0.5) * 1.4 }); }
    const cyl = u.latheMD([[0, -3], [1, -3], [1, 3], [0, 3]], hi ? 18 : 10);
    iAdd(gB, "fb.fbl", cyl, CT_MAT.fbl, { ms: fb.map((f) => rot([f.sh, f.y, f.z], yx, [f.r, 1, f.r])), S: { qv: "fibril" } });
    const pg = []; for (const f of fb) { if (Math.hypot(f.y, f.z) < 1.55) continue; const a = Math.atan2(f.z, f.y); for (let x = -2.9; x < 2.9; x += 0.268) { const xx = x + f.sh; if (Math.abs(xx) > 3.2) continue; const aa = a + (R() - 0.5) * 1.2; pg.push(rot([xx, f.y + Math.cos(aa) * (f.r + 0.02), f.z + Math.sin(aa) * (f.r + 0.02)], null, [0.02, 0.05, 0.05])); } }
    iAdd(gB, "fb.pg", octMD(1), CT_MAT.pg, { ms: pg, S: { qv: "fibril" } });
    C.fbl = fb;
  }

  /* ---- бичил фибрил (1 нэгж = 10 нм): дөрөвний нэгийн шилжилт, завсар/давхцал ---- */
  const DD = 6.7, LM = 30, WX = 2 * DD;
  function buildMicro() {
    const tcs = md(), xls = [], base0 = -WX - 5 * DD, rows = [];
    // Ходж–Петрушка: 5 эгнээ нэг хавтгайд, эгнээ бүр D-ээр шилжсэн
    for (let i = 0; i < 5; i++) {
      const y = (i - 2) * 0.42, z = 0; rows.push([y, z]);
      for (let k = -1; k < 4; k++) { const s = base0 + i * DD + k * 5 * DD, e = s + LM, a = Math.max(s, -WX), b = Math.min(e, WX); if (b - a < 0.4) continue;
        const d = cylMD([a, y, z], [b, y, z], 0.12, 0.12, hi ? 10 : 6), o = tcs.p.length / 3; tcs.p.push(...d.p); for (const q of d.i) tcs.i.push(q + o);
        if (s > -WX) xls.push(mat([s - 0.12, y, z], null, 0.16)); if (e < WX) xls.push(mat([e + 0.12, y, z], null, 0.16)); }
    }
    iAdd(gM, "mf.tc", tcs, CT_MAT.tc, { S: { qv: "micro" } });
    iAdd(gM, "mf.xl", ellMD(T, BGU, 1, 1, 1, 1), CT_MAT.xl, { ms: xls, S: { qv: "micro" } });
    const gp = md(), ov = md(), put = (dst, s) => { const o = dst.p.length / 3; dst.p.push(...s.p); for (const q of s.i) dst.i.push(q + o); };
    for (let m = -6; m < 8; m++) { const g0 = base0 + LM + m * DD, g1 = g0 + (5 * DD - LM), o1 = g0 + DD;
      const ga = Math.max(g0, -WX), gb = Math.min(g1, WX), oa = Math.max(g1, -WX), ob = Math.min(o1, WX);
      if (gb - ga > 0.05) put(gp, boxMD(ga, -1.08, -0.3, gb, 1.08, 0.3)); if (ob - oa > 0.05) put(ov, boxMD(oa, -1.08, -0.3, ob, 1.08, 0.3)); }
    iAdd(gM, "mf.gap", gp, CT_MAT.gap, { S: { qv: "micro" } });
    iAdd(gM, "mf.ovl", ov, CT_MAT.ovl, { S: { qv: "micro" } });
    const g0 = base0 + LM + 7 * DD; let x0 = g0; while (x0 > -WX + 0.5) x0 -= DD; x0 += DD;
    const db = md(); put(db, boxMD(x0, 1.5, -0.04, x0 + DD, 1.56, 0.04)); put(db, boxMD(x0 - 0.04, 1.3, -0.04, x0 + 0.04, 1.75, 0.04)); put(db, boxMD(x0 + DD - 0.04, 1.3, -0.04, x0 + DD + 0.04, 1.75, 0.04));
    iAdd(gM, "mf.d", db, CT_MAT.dbar, { S: { qv: "micro" } });
    C.micro = { x0 };
  }

  /* ---- гурвалсан спираль (1 нэгж = 0.25 нм): α1, α1, α2; (Gly–X–Y)ₙ ---- */
  function buildHelix() {
    const Lh = 24, Ph = 34.4, Rh = 1.8, rise = 1.144, a1 = md(), a2 = md(), gl = [], pr = [], hy = [];
    const ctr = (c, x) => { const ph = (TAU * x) / Ph + (c * TAU) / 3, w = (-TAU * x) / 3.76; return [x, Rh * Math.cos(ph) + 0.3 * Math.cos(w + c), Rh * Math.sin(ph) + 0.3 * Math.sin(w + c)]; };
    for (let c = 0; c < 3; c++) {
      const pts = []; for (let x = -Lh; x <= Lh + 1e-6; x += 0.3) pts.push(ctr(c, x));
      const d = polyTube(pts, 0.42, hi ? 10 : 7, false), dst = c === 2 ? a2 : a1, o = dst.p.length / 3; dst.p.push(...d.p); for (const q of d.i) dst.i.push(q + o);
      for (let n = 0, x = -Lh + c * (rise / 3) + 0.5; x < Lh - 0.5; n++, x += rise) {
        const p = ctr(c, x), r = Math.hypot(p[1], p[2]) || 1, uy = p[1] / r, uz = p[2] / r, t = (n + c) % 3;
        if (t === 0) gl.push(mat([x, p[1] - uy * 0.62, p[2] - uz * 0.62], null, 0.36));
        else { const o2 = 0.75, q = [x, p[1] + uy * o2, p[2] + uz * o2]; (t === 1 ? pr : hy).push(mat(q, null, 0.5)); }
      }
    }
    iAdd(gH, "th.a1", a1, CT_MAT.a1, { S: { qv: "helix" } });
    iAdd(gH, "th.a2", a2, CT_MAT.a2, { S: { qv: "helix" } });
    iAdd(gH, "th.gly", ellMD(T, BGU, 1, 1, 1, 1), CT_MAT.gly, { ms: gl, S: { qv: "helix" } });
    iAdd(gH, "th.pro", ellMD(T, BGU, 1, 1, 1, 1), CT_MAT.pro, { ms: pr, S: { qv: "helix" } });
    iAdd(gH, "th.hyp", ellMD(T, BGU, 1, 1, 1, 1), CT_MAT.hyp, { ms: hy, S: { qv: "helix" } });
  }

  /* ======== 2) харьцуулалт (1 нэгж = 100 мкм) ======== */
  const CMP = [["cmp.ten", -3.2, 1.5], ["cmp.lig", 0, 1.5], ["cmp.apo", 3.2, 1.5], ["cmp.ela", -3.2, -1.6], ["cmp.dir", 0, -1.6], ["cmp.are", 3.2, -1.6]];
  function buildCompare() {
    const bx = (cx, cz, y0, y1) => boxMD(cx - 1.3, y0, cz - 1, cx + 1.3, y1, cz + 1);
    addM("cmp.ten", bx(-3.2, 1.5, -1.2, 0), CT_MAT.cten, { noCap: true, S: { qv: "c.ten" } });
    addM("cmp.lig", bx(0, 1.5, -1.2, 0), CT_MAT.clig, { noCap: true, S: { qv: "c.lig" } });
    const ap = md(), put = (dst, s) => { const o = dst.p.length / 3; dst.p.push(...s.p); for (const q of s.i) dst.i.push(q + o); };
    put(ap, bx(3.2, 1.5, -1.2, -0.82)); put(ap, bx(3.2, 1.5, -0.4, 0));
    addM("cmp.apo", ap, CT_MAT.capo, { noCap: true, S: { qv: "c.apo" } });
    addM("cmp.apo2", bx(3.2, 1.5, -0.82, -0.4), CT_MAT.capo2, { noCap: true, S: { qv: "c.apo" } });
    addM("cmp.ela", bx(-3.2, -1.6, -1.2, 0), CT_MAT.cela, { noCap: true, S: { qv: "c.ela" } });
    addM("cmp.dir", bx(0, -1.6, -1.2, 0), CT_MAT.cdir, { noCap: true, S: { qv: "c.dir" } });
    addM("cmp.are", bx(3.2, -1.6, -1.2, 0), CT_MAT.care, { noCap: true, S: { qv: "c.are" } });
    // сул холбогч эдийн агуулга
    const R = rng(71), cx = 3.2, cz = -1.6, rp = () => [cx + (R() - 0.5) * 2.3, -1.15 + R() * 1.1, cz + (R() - 0.5) * 1.8];
    const inB = (p) => [clamp(p[0], cx - 1.25, cx + 1.25), clamp(p[1], -1.17, -0.03), clamp(p[2], cz - 0.95, cz + 0.95)];
    const fibs = (n, r, wav, segs, rad) => { const d = md(); for (let i = 0; i < n; i++) { const a = rp(), dir = nrm3([R() - 0.5, (R() - 0.5) * 0.5, R() - 0.5]), nn = nrm3(crs(dir, [0, 1, 0.3])), pts = [], len = lerp(1.6, 2.8, R()), ph = R() * 6; for (let k = 0; k <= segs; k++) { const t = (k / segs - 0.5) * len, w = wav * Math.sin(t * 9 + ph); pts.push(inB([a[0] + dir[0] * t + nn[0] * w, a[1] + dir[1] * t + nn[1] * w, a[2] + dir[2] * t + nn[2] * w])); } const s = polyTube(pts, r, rad, false), o = d.p.length / 3; d.p.push(...s.p); for (const q of s.i) d.i.push(q + o); } return d; };
    addM("are.col", fibs(hi ? 9 : 7, 0.04, 0.05, 40, hi ? 8 : 5), CT_MAT.acol, { noCap: true, S: { qv: "c.are" } });
    addM("are.ela", fibs(hi ? 8 : 6, 0.011, 0.004, 24, 4), CT_MAT.aela, { noCap: true, S: { qv: "c.are" } });
    addM("are.ret", fibs(hi ? 12 : 8, 0.006, 0.03, 20, 3), CT_MAT.aret, { noCap: true, S: { qv: "c.are" } });
    const cp = []; for (let k = 0; k <= 30; k++) { const t = k / 30; cp.push([cx - 1.25 + 2.5 * t, -0.55 + 0.25 * Math.sin(t * 5), cz + 0.5 * Math.cos(t * 4)]); }
    addM("are.cap", polyTube(cp, 0.035, hi ? 10 : 6, false), CT_MAT.acap, { noCap: true, S: { qv: "c.are" } });
    addM("are.adi", ellMD(T, BGU, hi ? 3 : 2, 0.36, 0.36, 0.36, [cx + 0.8, -0.75, cz - 0.5]), CT_MAT.aadi, { noCap: true, S: { qv: "c.are" } });
    const blob = (sd, amp) => u.blobMD(T, BGU, 1, hi ? 2 : 1, sd, amp), qr = () => new T.Quaternion().setFromEuler(new T.Euler(R() * 3, R() * 3, R() * 3));
    const cellsAt = (n, s, f) => { const o = []; for (let i = 0; i < n; i++) o.push(mat(f ? f(i) : rp(), qr(), s)); return o; };
    addM("are.fib", blob(5, 0.12), CT_MAT.afib, { noCap: true, ms: cellsAt(5, [0.24, 0.035, 0.06]), S: { qv: "c.are" } });
    addM("are.mac", blob(9, 0.35), CT_MAT.amac, { noCap: true, ms: cellsAt(3, [0.1, 0.085, 0.09]), S: { qv: "c.are" } });
    addM("are.mast", blob(13, 0.08), CT_MAT.amast, { noCap: true, ms: cellsAt(3, [0.11, 0.075, 0.08], (i) => [cp[6 + i * 9][0], cp[6 + i * 9][1] + 0.1, cp[6 + i * 9][2] + 0.06]), S: { qv: "c.are" } });
    addM("are.plas", blob(17, 0.06), CT_MAT.aplas, { noCap: true, ms: cellsAt(3, [0.075, 0.055, 0.06]), S: { qv: "c.are" } });
    addM("are.lym", ellMD(T, BGU, 1, 1, 1, 1), CT_MAT.alym, { noCap: true, ms: cellsAt(4, 0.04), S: { qv: "c.are" } });
  }

  /* ======== 3) холбоос: энтез (1 нэгж = 100 мкм), булчин–шөрмөсний уулзвар (1 нэгж = 10 мкм) ======== */
  const slabX = (top, bot, x0 = -1.5, x1 = 1.5, z0 = -1, z1 = 1) => { const s = u.slabMD(x0, x1, z0, z1, hi ? 60 : 36, hi ? 40 : 24, top, bot, true); const iw = s.iw.slice(); for (let k = 0; k < iw.length; k += 3) { const t = iw[k + 1]; iw[k + 1] = iw[k + 2]; iw[k + 2] = t; } return { p: s.p, i: s.it.concat(s.ib, iw) }; };
  // энтезийн бүсүүд (картын хэмжээтэй тохирно): шөрмөс 0.9…2.2, шохойжоогүй ФМ ≈ 180 мкм, tidemark 7 мкм (ETM), шохойжсон ФМ ≈ 110–155 мкм,
  // цементийн шугам ≈ 2 мкм, яс −3.0 хүртэл
  const bB = (x, z) => -2.35 + 0.13 * Math.sin(5 * x + 1) * Math.cos(4 * z) + 0.07 * Math.sin(13 * x + 3 * z), tmY = (x, z) => -1.0 + 0.025 * Math.sin(3 * x + z), ETM = 0.07, UT = 0.9;
  function buildJunction() {
    addM("ent.bone", slabX((x, z) => bB(x, z), () => -3.0), CT_MAT.ebone, { noCap: true, S: { qv: "ent" } });
    addM("ent.cem", slabX((x, z) => bB(x, z) + 0.022, (x, z) => bB(x, z)), CT_MAT.ecem, { noCap: true, S: { qv: "tm" } });
    addM("ent.cfc", slabX((x, z) => tmY(x, z), (x, z) => bB(x, z) + 0.022), CT_MAT.ecfc, { noCap: true, S: { qv: "tm" } });
    addM("ent.tm", slabX((x, z) => tmY(x, z) + ETM, (x, z) => tmY(x, z)), CT_MAT.etm, { noCap: true, S: { qv: "tm" } });
    addM("ent.ufc", slabX(() => UT, (x, z) => tmY(x, z) + ETM), CT_MAT.eufc, { noCap: true, S: { qv: "ent" } });
    addM("ent.ten", slabX(() => 2.2, () => UT), CT_MAT.eten, { noCap: true, S: { qv: "ent" } });
    // булчин–шөрмөсний уулзвар
    const R = rng(79), FR = 2.1, fc = [[-2.3, -2.3], [2.3, -2.3], [-2.3, 2.3], [2.3, 2.3]], mus = md(), put = (dst, s) => { const o = dst.p.length / 3; dst.p.push(...s.p); for (const q of s.i) dst.i.push(q + o); };
    for (const [x, z] of fc) { const s = u.latheMD([[0, -8], [FR, -8], [FR, -0.15], [FR * 0.96, 0], [0, 0]], hi ? 40 : 24); for (let k = 0; k < s.p.length; k += 3) { s.p[k] += x; s.p[k + 2] += z; } put(mus, s); }
    iAdd(gN, "mtj.mus", mus, CT_MAT.mmus, { S: { qv: "mtj" } });
    const fg = [], bl = [], cl = [], sp = 0.72, mj = { fg: [], cl: [] };
    for (const [x, z] of fc) for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) { const px = (a + b * 0.5) * sp, pz = b * sp * 0.866; if (Math.hypot(px, pz) > FR - 0.3) continue; const h = lerp(0.8, 1.4, R());
      fg.push(mat([x + px, 0, z + pz], null, [1, h, 1])); mj.fg.push([x + px, z + pz, h]); bl.push(mat([x + px, 0, z + pz], null, [1.18, h * 1.06, 1.18]));
      if (R() < 0.8) { const cx2 = x + px + sp * 0.5, cz2 = z + pz + sp * 0.29; if (Math.hypot(cx2 - x, cz2 - z) < FR - 0.35) mj.cl.push([cx2, cz2]), cl.push(mat([cx2, lerp(0.25, 0.6, R()), cz2], null, [0.08, lerp(7, 8, R()), 0.08])); } }
    const fing = u.latheMD(capsProf(0.27, 2), hi ? 10 : 7); for (let k = 1; k < fing.p.length; k += 3) fing.p[k] += 1; // 0..2 өндөр
    iAdd(gN, "mtj.fing", fing, CT_MAT.mfing, { ms: fg.map((m) => m.multiply(M4().makeScale(1, 0.5, 1))), S: { qv: "fing" } });
    iAdd(gN, "mtj.bl", fing, CT_MAT.mbl, { ms: bl.map((m) => m.multiply(M4().makeScale(1, 0.5, 1))), S: { qv: "fing" } });
    iAdd(gN, "mtj.col", u.latheMD([[0, 0], [1, 0], [1, 1], [0, 1]], hi ? 8 : 5), CT_MAT.mcol, { ms: cl, S: { qv: "fing" } });
    C.mj = mj;
    W.zones = [{ c: NP, r: 9, um: 10, n: "× 10 — булчин–шөрмөсний уулзвар" }];
  }

  /* ---- барих ---- */
  const MODELS = { tendon: 1, compare: 1, junction: 1 };
  const modelOf = (k) => (/^(ct|fa|fb|mf|th)\./.test(k) ? "tendon" : /^(cmp|are)\./.test(k) ? "compare" : /^(ent|mtj)\./.test(k) ? "junction" : null);
  function build(m) {
    const t0 = performance.now();
    W.clear(); model = MODELS[m] ? m : "tendon"; C = {}; W.zones = []; curZ = null;
    if (model === "tendon") { W.um = 1000; W.clipBox = new T.Box3(v3(-5.3, -3, -3), v3(5.3, 3, 3)); buildTendon(); setCut(true); }
    else { W.um = 100; W.clipBox = null; W.plane(0, [-1, 0, 0], 0, false); W.plane(1, [0, 0, -1], 0, false); if (model === "compare") buildCompare(); else buildJunction(); }
    W.recut(true); addLabels(); setViews(); focusSetup(); setLegend(); applyVis();
    W.buildMs = performance.now() - t0; built = true; W.reveal();
  }
  function setCut(quiet) {
    xc = 4.95 - clamp(fin(P.cut, 0), 0, 9.5); longCut = !!P.long;
    W.plane(0, [-1, 0, 0], xc); W.plane(1, [0, 0, -1], 0, longCut);
    if (W.clipBox) { W.clipBox.max.x = xc; W.clipBox.max.z = longCut ? 0 : 3; }
    for (const l of FL) l.a.position.x = xc;
    if (!quiet && built) { setViews(); focusSetup(); }
  }

  /* ---- шошго ---- */
  const FL = []; let curZ = null;
  const ZN = { fasc: FP, fibril: BP, micro: MP, helix: HP, mtj: NP };
  function addLabels() {
    FL.length = 0;
    const inZ = (c) => () => curZ && curZ.c === c, noZ = () => !curZ;
    const lab = (t, k, p, off, q) => { const l = W.lab(t, p, Object.assign({ k, off, px: 12, prio: 4 }, q)); return l; };
    if (model === "tendon") {
      const D = C.ten, cf = (Pp) => cent2(Pp), ov = { near: 0, far: 40, prio: 6 };
      const fl = (t, k, yz, off) => { const l = lab(t, k, [xc, yz[0], yz[1]], off, Object.assign({ nrm: [1, 0, 0], noClip: true }, ov)); l.vf = noZ; FL.push(l); };
      const tq = D.ter.slice().sort((a, b) => cf(b)[1] - cf(a)[1])[0], c3 = cf(tq);
      fl("Гуравдагч багц", "ct.f3", c3, [0.2, 0.9, 1.0]);
      const s2 = D.sec.slice().sort((a, b) => cf(a)[0] - cf(b)[0])[0]; fl("Хоёрдогч багц", "ct.f2", cf(s2), [0.2, -0.6, -1.4]);
      const p1 = D.pri.slice().sort((a, b) => (cf(a)[0] + cf(a)[1]) - (cf(b)[0] + cf(b)[1]))[0]; fl("Анхдагч багц", "ct.f1", cf(p1), [0.2, -1.3, -0.4]);
      const v0 = D.vs.slice().sort((a, b) => b[0] - a[0])[0] || [0, 0];
      const far1 = { near: 1.7, far: 40, prio: 6 };
      const fl1 = (t, k, yz, off) => { const l = lab(t, k, [xc, yz[0], yz[1]], off, Object.assign({ nrm: [1, 0, 0], noClip: true }, far1)); l.vf = noZ; FL.push(l); };
      fl1("Эндотенон (таславч)", "ct.endo", [v0[0] + 0.11, v0[1] - 0.07], [0.2, 0.6, -1.6]);
      fl1("Артериол", "ct.art", v0, [0.2, 1.4, 0.2]); fl1("Венул", "ct.ven", v0, [0.2, 0.9, -0.9]);
      // ойрын шатлал (судасны харагдац): жижиг зайтай шошго
      const vq = D.vp[0], cl = { near: 0, far: 1.7, prio: 7 };
      const fc = (t, k, yz, off) => { const l = lab(t, k, [xc, yz[0], yz[1]], off, Object.assign({ nrm: [1, 0, 0], noClip: true }, cl)); l.vf = noZ; FL.push(l); };
      if (vq) { const w0 = D.vs[0];
        // шошгыг уулзварын төвөөс радиаль чиглэлд түлхэнэ (хоорондоо огтлолцохгүй)
        const rad = (p, d) => { const dy = p[0] - w0[0], dz = p[1] - w0[1], l = Math.hypot(dy, dz) || 1; return [0.02, (dy / l) * d, (dz / l) * d]; };
        fc("Артериол (булчингийн давхарга)", "ct.art", vq.a, rad(vq.a, 0.1)); fc("Венул", "ct.ven", vq.v, rad(vq.v, 0.1));
        if (vq.n) fc("Мэдрэлийн багц", "ct.nrv", vq.n, rad(vq.n, 0.09));
        const pe = [w0[0] + 0.13, w0[1] - 0.12]; fc("Эндотенон (сул холбогч эд)", "ct.endo", pe, rad(pe, 0.05)); }
      lab("Эпитенон", "ct.epi", [2.6, 1.8, 1.8], [0, 0.9, 0.5], ov).vf = noZ;
      lab("Паратенон", "ct.para", [0.2, 1.97, 1.97], [0, 0.9, 0.5], ov).vf = noZ;
      lab("Шөрмөс (уртын тэнхлэг)", null, [-3.5, 2.8, 0], [0, 0.6, 0], ov).vf = noZ;
      // оруулгууд
      const zf = (c) => ({ near: 0, far: 1e3, prio: 5, noClip: true }), A = (g, x, y, z) => [g[0] + x, g[1] + y, g[2] + z];
      const il = (t, k, g, p, off) => { const l = lab(t, k, A(g, ...p), off, zf(g)); l.vf = inZ(g); };
      il("Анхдагч багц (1 нэгж = 50 мкм)", null, FP, [0, 2.4, 0], [0, 0.5, 0]);
      il("Коллагены ширхэг (атираатай)", "fa.fib", FP, [-1.2, 1.3, 0.6], [-0.6, 1.0, 0]);
      const c0 = C.fas.cells[(C.fas.cells.length / 2) | 0]; if (c0) il("Теноцит (эгнээ)", "fa.ten", FP, [c0.x, c0.y, c0.z], [0.8, -1.6, 0.6]);
      il("Далавч хэлбэрийн цухуйлт", "fa.wing", FP, c0 ? [c0.x + 0.4, c0.y, c0.z] : [0, 0, 0], [1.4, -0.9, 0.4]);
      il("Эндотенон", "fa.endo", FP, [-2.5, 1.95, -0.4], [-0.6, 0.6, 0]);
      il("Хялгасан судас", "fa.cap", FP, [2.2, 2.1 * Math.cos(1.1), 2.1 * Math.sin(1.1)], [0.6, 0.5, 0]);
      il("Ширхэг → фибрил (1 нэгж = 0.5 мкм)", null, BP, [0, 2.9, 0], [0, 0.5, 0]);
      il("Коллагены фибрил (D-зураас)", "fb.fbl", BP, [2.6, 1.2, 1.6], [1.0, 1.0, 0]);
      il("Декорин", "fb.pg", BP, [-2.2, 1.7, 1.4], [-0.8, 0.9, 0]);
      il("Бичил фибрил: дөрөвний нэгийн шилжилт (1 нэгж = 10 нм)", null, MP, [0, 2.6, 0], [0, 0.8, 0]);
      il("Тропоколлаген (300 × 1.5 нм)", "mf.tc", MP, [8.5, -0.84, 0.1], [1, -2.0, 0]);
      il("D = 67 нм", "mf.d", MP, [C.micro.x0 + DD / 2, 1.56, 0], [0, 0.9, 0]);
      il("Завсрын бүс (0.54 D)", "mf.gap", MP, [C.micro.x0 + 1.7, -1.08, 0.3], [0.3, -2.0, 0]);
      il("Давхцлын бүс (0.46 D)", "mf.ovl", MP, [C.micro.x0 + 5.1, -1.08, 0.3], [2.2, -1.6, 0]);
      il("Ковалент хөндлөн холбоо", "mf.xl", MP, [10.02, 0.84, 0.1], [1.2, 1.8, 0]);
      il("Гурвалсан спираль (1 нэгж = 0.25 нм)", null, HP, [-8, 5, 0], [0, 1.5, 0]);
      il("α1(I) гинж", "th.a1", HP, [-14, 1.8, 0], [-2, 3.5, 0]); il("α2(I) гинж", "th.a2", HP, [-4, -1.8, 0], [0, -4, 0]);
      il("Глицин (голд)", "th.gly", HP, [-8, 0, 0], [-4, -4.5, 0]); il("Пролин (X)", "th.pro", HP, [-11, 2.5, 0.5], [-3, 4.2, 0]); il("Гидроксипролин (Y)", "th.hyp", HP, [-2, -2.5, 0.5], [3, -4, 0]);
    } else if (model === "compare") {
      const ov = { near: 0, far: 60, prio: 6 };
      const T2 = { "cmp.ten": "Шөрмөс (нягт жигд)", "cmp.lig": "Холбоос", "cmp.apo": "Апоневроз (давхарга)", "cmp.ela": "Уян холбоос (lig. flavum)", "cmp.dir": "Нягт жигд бус", "cmp.are": "Сул (хөвсгөр) холбогч эд" };
      for (const [k, x, z] of CMP) lab(T2[k], k, [x, 0.02, z], [0, 0.55, 0], ov);
      const cl = { near: 0, far: 5.5, prio: 4 }, cx = 3.2, cz = -1.6;
      const at = (k) => { const S = W.S.get(k); if (!S) return null; if (S.mesh.isInstancedMesh) { S.mesh.getMatrixAt(0, _m4); return _p.setFromMatrixPosition(_m4).toArray(); } const g = S.mesh.geometry; if (!g.boundingBox) g.computeBoundingBox(); return g.boundingBox.getCenter(_p).toArray(); };
      for (const [t, k, off] of [["Фибробласт", "are.fib", [0.5, 0.6, 0]], ["Макрофаг", "are.mac", [-0.5, 0.6, 0]], ["Шигүү мөхлөгт эс", "are.mast", [0.4, 0.7, 0]], ["Плазмын эс", "are.plas", [-0.4, 0.7, 0]], ["Лимфоцит", "are.lym", [0.5, -0.5, 0]], ["Өөхний эс", "are.adi", [0.6, 0.5, 0]], ["Хялгасан судас", "are.cap", [-0.6, -0.4, 0]]]) { const p = at(k); if (p) lab(t, k, p, off, cl); }
      lab("Коллаген (ягаан, долгионтой)", "are.col", [cx - 1.0, -0.15, cz + 0.98], [-0.4, 0.55, 0.3], cl);
      lab("Эластин (нарийн, салаалсан)", "are.ela", [cx - 0.2, -0.1, cz + 0.98], [0.1, 0.75, 0.3], cl);
      lab("Торлог (III хэв)", "are.ret", [cx + 0.6, -0.3, cz + 0.98], [0.5, 0.5, 0.3], cl);
    } else {
      // «Энтез» харагдац (y ≈ −2.85…1.15) ба «Ерөнхий» харагдацын аль алинд багтана: шөрмөсний шошго туузын доод хэсэгт (хажуу тийш), ясных — цементийн шугамын дор
      const ov = { near: 0, far: 40, prio: 6 }, nz = () => !curZ, eL = (...a) => { lab(...a).vf = nz; };
      eL("Шөрмөс", "ent.ten", [1.5, 1.2, 1], [0.6, 0, 0.3], ov); eL("Шохойжоогүй фибриозон мөгөөрс", "ent.ufc", [1.5, -0.1, 1], [0.9, 0.3, 0.3], ov);
      eL("Шохойжилтын хил (tidemark)", "ent.tm", [1.5, tmY(1.5, 1) + ETM / 2, 1], [1.0, -0.05, 0.3], ov); eL("Шохойжсон фибриозон мөгөөрс", "ent.cfc", [1.5, -1.7, 1], [0.9, -0.2, 0.3], ov);
      eL("Цементийн шугам", "ent.cem", [-1.5, bB(-1.5, 1) + 0.01, 1], [-0.9, 0.05, 0.3], ov); eL("Яс", "ent.bone", [1.5, -2.55, 1], [0.6, -0.1, 0.3], ov);
      lab("Энтез (фибриозон мөгөөрсөн, 1 нэгж = 100 мкм)", null, [0, 2.25, 0], [0, 0.5, 0], ov).vf = () => !curZ;
      const zq = { near: 0, far: 1e3, prio: 5, noClip: true }, A = (x, y, z) => [NP[0] + x, NP[1] + y, NP[2] + z];
      const zn = () => curZ && curZ.c === NP, zo = Object.assign({}, zq, { near: 10 }), zc = Object.assign({}, zq, { far: 10, prio: 6 });
      // ойрын шатлал (нугалаас): камерт хамгийн ойр нугалаас, коллагенд жижиг зайтай шошго
      const vd = nrm3([0.5, 0.3, 1]), best = (arr, f) => arr.reduce((m, q) => (f(q) > f(m) ? q : m), arr[0]);
      const f0 = C.mj.fg.length && best(C.mj.fg.filter((q) => Math.hypot(q[0] - 2.3, q[1] - 2.3) < 2), (q) => q[0] * vd[0] + q[1] * vd[2]);
      const c0 = C.mj.cl.length && best(C.mj.cl.filter((q) => Math.hypot(q[0] - 2.3, q[1] - 2.3) < 2), (q) => q[0] * vd[0] + q[1] * vd[2]);
      if (f0) { W.lab("Хуруу хэлбэрийн нугалаас (булчин)", A(f0[0], f0[2] * 0.55, f0[1] + 0.27), Object.assign({ k: "mtj.fing", off: [0.7, -0.35, 0.3], px: 12 }, zc)).vf = zn;
        W.lab("Суурь ялтас (ламинин)", A(f0[0] - 0.3, f0[2] * 0.9, f0[1] + 0.12), Object.assign({ k: "mtj.bl", off: [-0.8, 0.45, 0.2], px: 12 }, zc)).vf = zn; }
      if (c0) W.lab("Коллагены ширхэг (шөрмөс)", A(c0[0], 2.1, c0[1] + 0.08), Object.assign({ k: "mtj.col", off: [0.6, 0.45, 0.2], px: 12 }, zc)).vf = zn;
      W.lab("Саркомер (хөндлөн судал)", A(2.3 + 0.9, -1.1, 2.3 + 1.9), Object.assign({ k: "mtj.mus", off: [0.5, -0.5, 0.3], px: 12 }, zc)).vf = zn;
      for (const [t, k, p, off] of [["Булчин–шөрмөсний уулзвар (1 нэгж = 10 мкм)", null, [0, 8.5, 0], [0, 1, 0]], ["Булчингийн ширхэг (хөндлөн судалт)", "mtj.mus", [4.4, -4, 2.3], [3, 0, 0]], ["Хуруу хэлбэрийн нугалаас", "mtj.fing", [2.3, 1.1, 4.2], [3.2, 0.6, 1]], ["Суурь ялтас", "mtj.bl", [-2.3, 1.2, 4.2], [-3, 0.3, 1]], ["Шөрмөсний коллаген", "mtj.col", [2.3, 5, 2.3], [3.2, 0.8, 0]]]) { const l = W.lab(t, A(...p), Object.assign({ k, off, px: 12 }, zo)); l.vf = zn; }
    }
  }

  /* ---- харагдац, ойртох хүрээ, жагсаалт ---- */
  function setViews() {
    let list;
    if (model === "tendon") {
      const D = C.ten, c3 = cent2(D.ter[0]), v0 = D.vs[0] || [0, 0];
      list = [{ k: "all", n: "Шөрмөс (ерөнхий)", dir: [0.95, 0.55, 1], c: [0, 0, 0], h: [5.2, 2.8, 2.8], m: 0.9 },
        { k: "face", n: "Хөндлөн огтлол", dir: [1, 0.22, 0.3], c: [xc, 0, longCut ? -1.3 : 0], h: [0.01, 2.75, longCut ? 1.4 : 2.75], m: 0.92 },
        { k: "f3", n: "Багцын шатлал (ойроос)", dir: [1, 0.2, 0.25], c: [xc, c3[0], c3[1]], h: [0.01, 0.9, 0.9], m: 0.9 },
        { k: "ves", n: "Эндотеноны судас", dir: [1, 0.2, 0.25], c: [xc, v0[0], v0[1]], h: [0.01, 0.22, 0.22], m: 0.9 },
        { k: "fasc", n: "Анхдагч багц (× 20)", dir: [0.35, 0.5, 1], c: FP, h: [3.3, 2.2, 2.2], m: 0.9 },
        { k: "fibril", n: "Ширхэг ба фибрил (× 2000)", dir: [0.75, 0.45, 1], c: BP, h: [3.4, 2.5, 2.5], m: 0.9 },
        { k: "micro", n: "Бичил фибрил (× 100 000)", dir: [0.06, 0.16, 1], c: [MP[0], MP[1] + 0.3, MP[2]], h: [WX, 2.2, 0.4], m: 0.92 },
        { k: "helix", n: "Гурвалсан спираль (× 4 сая)", dir: [0.15, 0.35, 1], c: [HP[0] - 7, HP[1], HP[2]], h: [13, 4.5, 3], m: 0.9 }];
    } else if (model === "compare") {
      list = [{ k: "all", n: "Бүх эд (харьцуулалт)", dir: [0.25, 0.95, 1], c: [0, -0.6, 0], h: [4.6, 0.6, 2.7], m: 0.95 }];
      const N2 = { "cmp.ten": ["c.ten", "Шөрмөс"], "cmp.lig": ["c.lig", "Холбоос"], "cmp.apo": ["c.apo", "Апоневроз"], "cmp.ela": ["c.ela", "Уян холбоос"], "cmp.dir": ["c.dir", "Нягт жигд бус"], "cmp.are": ["c.are", "Сул холбогч эд"] };
      for (const [k, x, z] of CMP) list.push({ k: N2[k][0], n: N2[k][1], dir: [0.45, 0.6, 1], c: [x, -0.6, z], h: [1.3, 0.6, 1], m: 0.85 });
    } else {
      list = [{ k: "all", n: "Холбоос (ерөнхий)", dir: [0.55, 0.3, 1], c: [0, -0.4, 0], h: [1.6, 2.65, 1.1], m: 0.92 },
        { k: "ent", n: "Энтез", dir: [0.45, 0.2, 1], c: [0, -0.85, 0.9], h: [1.6, 2.0, 0.2], m: 0.9 },
        { k: "tm", n: "Шохойжилтын хил (ойроос)", dir: [0.3, 0.15, 1], c: [0.4, -1.0, 1], h: [0.45, 0.4, 0.05], m: 0.9 },
        { k: "mtj", n: "Булчин–шөрмөсний уулзвар", dir: [0.6, 0.35, 1], c: [NP[0], NP[1] - 1, NP[2]], h: [4.6, 6.5, 4.6], m: 0.9 },
        { k: "fing", n: "Нугалаас (ойроос)", dir: [0.5, 0.3, 1], c: [NP[0] + 2.3, NP[1] + 0.8, NP[2] + 2.3], h: [1.6, 1.4, 1.6], m: 0.85 }];
    }
    W.views(list);
  }
  function focusSetup() {
    const fd = [1, 0.22, 0.3];
    const at = (k, p, h, dir) => { const S = W.S.get(k); if (!S || !p) return; S.focus = { c: p, h: Array.isArray(h) ? h : [h, h, h] }; S.dir = dir || fd; S.at = new T.Vector3(p[0], p[1], p[2]); };
    if (model === "tendon") {
      const D = C.ten, c3 = cent2(D.ter[0]), c2 = cent2(D.sec[0]), c1 = cent2(D.pri[0]), v0 = D.vs[0] || [0, 0];
      at("ct.f3", [xc, c3[0], c3[1]], [0.01, 0.9, 0.9]); at("ct.f2", [xc, c2[0], c2[1]], [0.01, 0.45, 0.45]); at("ct.f1", [xc, c1[0], c1[1]], [0.01, 0.22, 0.22]);
      at("ct.endo", [xc, v0[0], v0[1]], [0.01, 0.4, 0.4]); at("ct.art", [xc, v0[0], v0[1]], [0.01, 0.16, 0.16]); at("ct.ven", [xc, v0[0], v0[1]], [0.01, 0.16, 0.16]); at("ct.nrv", [xc, v0[0], v0[1]], [0.01, 0.2, 0.2]);
      at("ct.epi", [2.6, 1.8, 1.8], [1.2, 1, 1], [0.6, 0.6, 1]); at("ct.para", [0.2, 1.97, 1.97], [1.5, 1.2, 1.2], [0.4, 0.6, 1]);
    }
    // оруулга ба харьцуулах блок (тайрахгүй): геометрийн хүрээгээр
    for (const S of W.list) {
      if (S.key.startsWith("ct.")) continue;
      const m = S.mesh; m.updateWorldMatrix(true, false); if (m.isInstancedMesh) m.computeBoundingBox(); else if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      _bx.copy(m.isInstancedMesh ? m.boundingBox : m.geometry.boundingBox).applyMatrix4(m.matrixWorld); const c = _bx.getCenter(new T.Vector3()), sz = _bx.getSize(_p);
      const mn = model === "tendon" ? (S.key.startsWith("th.") ? 3 : S.key.startsWith("mf.") ? 1.2 : 0.6) : model === "compare" ? 0.35 : S.key.startsWith("mtj") ? 1.2 : 0.4;
      const zq = /^(fa|fb|mf|th|mtj)\./.test(S.key) ? S.qv : null, Z = zq && W.viewList().find((v) => v.k === zq);
      S.focus = { c: [c.x, c.y, c.z], h: [Math.min(Math.max(sz.x / 2, mn), Z ? Z.h[0] : 1e9), Math.min(Math.max(sz.y / 2, mn), Z ? Z.h[1] : 1e9), Math.min(Math.max(sz.z / 2, mn), Z ? Z.h[2] : 1e9)] };
      S.at = c; S.dir = Z ? Z.dir : [0.45, 0.55, 1];
    }
  }
  function setLegend() {
    let it;
    if (model === "tendon") it = [{ k: "ct.para", n: "Паратенон", c: CT_MAT.para.c1 }, { k: "ct.epi", n: "Эпитенон", c: CT_MAT.epi.c1 }, { k: "ct.endo", n: "Эндотенон", c: CT_MAT.endo.c1 }, { k: "ct.f3", n: "Гуравдагч багц", c: CT_MAT.f3.c1 }, { k: "ct.f2", n: "Хоёрдогч багц", c: CT_MAT.f2.c1 }, { k: "ct.f1", n: "Анхдагч багц", c: CT_MAT.f1.c1 },
      { k: "g.v", n: "Судас, мэдрэл", c: CT_MAT.art.c1, ks: ["ct.art", "ct.ven", "ct.nrv"] }, { k: "g.f", n: "Анхдагч багц (× 20)", c: CT_MAT.fib.c1, ks: ["fa.fib", "fa.ten", "fa.wing", "fa.endo", "fa.cap"] }, { k: "g.b", n: "Фибрил (× 2000)", c: CT_MAT.fbl.c1, ks: ["fb.fbl", "fb.pg"] },
      { k: "g.m", n: "Бичил фибрил", c: CT_MAT.tc.c1, ks: ["mf.tc", "mf.gap", "mf.ovl", "mf.xl", "mf.d"] }, { k: "g.h", n: "Гурвалсан спираль", c: CT_MAT.a1.c1, ks: ["th.a1", "th.a2", "th.gly", "th.pro", "th.hyp"] }];
    else if (model === "compare") it = [{ k: "cmp.ten", n: "Шөрмөс", c: CT_MAT.cten.c1 }, { k: "cmp.lig", n: "Холбоос", c: CT_MAT.clig.c1 }, { k: "g.a", n: "Апоневроз", c: CT_MAT.capo.c1, ks: ["cmp.apo", "cmp.apo2"] }, { k: "cmp.ela", n: "Уян холбоос", c: CT_MAT.cela.c3 }, { k: "cmp.dir", n: "Нягт жигд бус", c: CT_MAT.cdir.c1 }, { k: "cmp.are", n: "Сул: үндсэн бодис", c: "#c8d6ea" },
      { k: "g.w", n: "Сул: ширхэгүүд", c: CT_MAT.acol.c1, ks: ["are.col", "are.ela", "are.ret"] }, { k: "g.c", n: "Сул: эсүүд, судас", c: CT_MAT.afib.c1, ks: ["are.fib", "are.mac", "are.mast", "are.plas", "are.lym", "are.adi", "are.cap"] }];
    else it = [{ k: "ent.ten", n: "Шөрмөс", c: CT_MAT.eten.c1 }, { k: "ent.ufc", n: "Шохойжоогүй ФМ", c: CT_MAT.eufc.c1 }, { k: "ent.tm", n: "Tidemark", c: CT_MAT.etm.c1 }, { k: "ent.cfc", n: "Шохойжсон ФМ", c: CT_MAT.ecfc.c1 }, { k: "ent.cem", n: "Цементийн шугам", c: CT_MAT.ecem.c1 }, { k: "ent.bone", n: "Яс", c: CT_MAT.ebone.c1 },
      { k: "mtj.mus", n: "Булчингийн ширхэг", c: CT_MAT.mmus.c1 }, { k: "mtj.fing", n: "Нугалаас", c: CT_MAT.mfing.c1 }, { k: "mtj.bl", n: "Суурь ялтас", c: CT_MAT.mbl.c1 }, { k: "mtj.col", n: "Коллаген", c: CT_MAT.mcol.c1 }];
    W.legend(it.filter((x) => (x.ks ? x.ks.some((k) => W.S.get(k)) : W.S.get(x.k))).map((x) => (x.ks ? Object.assign({}, x, { ks: x.ks.filter((k) => W.S.get(k)) }) : x)), "Бүтэц");
  }
  W.onLayer = (keys, st) => { for (const k of keys) ovr[k] = st; };
  const GHOST0 = new Set(["fa.endo", "mf.gap", "mf.ovl", "mtj.bl", "cmp.are"]), XR = new Set(["ct.para", "ct.epi", "ct.endo", "ct.f3", "ct.f2", "ent.ten", "ent.ufc"]);
  const baseSt = (k) => (GHOST0.has(k) ? 1 : xray && XR.has(k) ? 1 : 0);
  function applyVis() { if (!C) return; W.xray = xray; for (const S of W.list) { if (S.fading) continue; const st = ovr[S.key] ?? baseSt(S.key); if (S.state !== st) W.state(S.key, st); } W.syncLegend(); }
  W.expose = (key) => { if (!C) return; delete ovr[key]; if (key === "ct.art" || key === "ct.ven" || key === "ct.nrv") { /* огтлолд харагдана */ } applyVis(); };

  /* ---- суналт: атираа, теноцит, график ---- */
  const curve = (() => { const o = []; for (let e = 0; e <= 10.001; e += 0.1) o.push([+e.toFixed(2), +ctStress(e).toFixed(2)]); return o; })();
  function setStrain(e, fromAnim) {
    strain = clamp(fin(e, 0), 0, 10);
    if (C && C.fas) { fillFas(strain); placeTen(strain); }
    X.plotSet(1, [[strain, ctStress(strain)]]);
    if (strain >= 3) X.step(3);
  }
  let ph = 0, acc = 0;
  function setAnim(on) {
    animOn = !!on; if (V.playing !== animOn) V.playing = animOn;
    if (animOn) { ph = Math.acos(clamp(1 - strain / 2.6, -1, 1)) / TAU; acc = 1; if (model === "tendon") W.fly("fasc", 1); }
    X.act("anim", { n: animOn ? "Ачааллыг зогсоох" : "Ачаалал (суналт ↔ сулрал)", on: animOn });
  }
  function stepAnim(dt) {
    if (!animOn) return;
    ph = (ph + dt / (RM ? 14 : 6)) % 1; acc += dt; if (acc < 0.08) return; acc = 0;
    const e = 2.6 * (1 - Math.cos(ph * TAU)); setStrain(e, true); X.setParam("strain", +e.toFixed(1));
  }

  /* ---- шалгалт ---- */
  const POOL = () => Object.keys(CT_INFO).filter((k) => W.S.get(k));
  // «…-г ол»: асуусан бүтэц тунгалаг (GHOST0) бол дарагдахгүй (noPick) тул түүнийг харагдах төлөвт оруулна; дараагийн асуулт / onQuiz(false) сэргээнэ
  W.prepQuiz = (k, type) => { const S = W.S.get(k); if (!S) return; for (const S2 of W.list) { if (S2.fading) continue; let st = baseSt(S2.key); if (type === "find" && S2.key === k) st = 0; if (S2.state !== st) W.state(S2.key, st); } W.syncLegend(); if (type === "find") W.fly(S.qv || "all", 0.9); };
  W.onQuiz = (on) => { qOn = on; if (!on) applyVis(); };
  W.step = (what, v) => {
    if (what === "pick") { X.step(0); picked.add(v); if (picked.has("ct.f1") && (picked.has("ct.f2") || picked.has("ct.f3"))) X.step(1); if (v.startsWith("are.")) X.step(4); if (v === "ent.tm" || v === "mtj.fing") X.step(5); }
    else if (what === "quiz" && v >= 70) X.step(6);
  };
  function startQuiz() { if (animOn) setAnim(false); xray = false; if (X.p.xray) X.setParam("xray", false); ovr = {}; applyVis(); W.quiz.start(POOL()); }
  const PART_OPTS = [["", "— бүтэц сонгох —"]].concat(Object.keys(CT_INFO).map((k) => [k, CT_INFO[k][0] + " · " + (modelOf(k) === "tendon" ? "шөрмөс" : modelOf(k) === "compare" ? "харьцуулалт" : "холбоос")]));
  const LOD = [[gF, 40], [gB, 42], [gM, 52], [gH, 78]];
  const ZOOM = ["all", "face", "fasc", "fibril", "micro", "helix"]; let zi = 0;
  const VIEWK = { fasc: "tendon", fibril: "tendon", micro: "tendon", helix: "tendon", face: "tendon", ent: "junction", tm: "junction", mtj: "junction", fing: "junction" };
  function ensure(m) { if (model !== m) { if (animOn) setAnim(false); X.setParam("model", m); ovr = {}; build(m); } }

  return {
    title: "Нягт холбогч эд: шөрмөсний шатлал (тропоколлагенаас шөрмөс хүртэл), ачааллын муруй, харьцуулалт, энтез (3D)",
    goal: "Шөрмөсний <b>шатлалт бүтцийг</b> — гурвалсан спираль → тропоколлаген → <b>дөрөвний нэгийн шилжилттэй бичил фибрил (D = 67 нм)</b> → фибрил → атираатай ширхэг → <b>анхдагч, хоёрдогч, гуравдагч багц</b> → эндотенон, эпитенон, паратенон — бодит хэмжээгээр нь томруулж харах; суналтаар <b>атираа тэгширч</b> хүчдэл–суналтын муруйн хөл, шугаман, тасралын хэсэгт хэрхэн шилжихийг ажиглах; шөрмөсийг холбоос, апоневроз, уян холбоос, нягт жигд бус ба сул холбогч эдтэй харьцуулж, <b>энтез</b> ба <b>булчин–шөрмөсний уулзварыг</b> таньж «Шалгах» горимоор бататгах.",
    kit: ["Шөрмөсний 3D загвар (Ø 5 мм): ≈ 5 гуравдагч, ≈ 40 хоёрдогч, ≈ 250 анхдагч багц, эндотеноны судас", "Томруулсан 4 түвшин: анхдагч багц (× 20), фибрил (× 2000), бичил фибрил (× 100 000), гурвалсан спираль (× 4 сая) — тус бүр өөрийн масштабтай", "Суналтын удирдлага (0–10 %) ба хүчдэл–суналтын муруй", "Харьцуулах 6 эд: шөрмөс, холбоос, апоневроз, уян холбоос, нягт жигд бус, сул холбогч эд (эс, ширхэг)", "Энтез (4 бүс) ба булчин–шөрмөсний уулзвар", "«Шалгах» горим: 10 асуулт"],
    theory: "<p><b>Нягт жигд холбогч эд</b> (шөрмөс, холбоос, апоневроз) — эс цөөн, I хэвийн коллагены зэрэгцээ ширхэг зонхилсон эд. <b>Шатлал:</b> гурван α-гинж (Gly–X–Y давталт; X нь ихэвчлэн пролин, Y нь гидроксипролин) баруун гарын гурвалсан спираль үүсгэж <b>тропоколлаген</b> (300 × 1.5 нм) болно → эсийн гадна проколлагены пропептид тасарч, молекулууд <b>D (67 нм)</b>-ээр шилжин эгнэж бичил фибрил ба <b>фибрил</b> (50–500 нм) үүсгэнэ; молекулын урт ≈ 4.46 D тул эгнээ бүрт ≈ 0.54 D завсар үлдэнэ — электрон микроскопт хөндлөн зураас. Лизилоксидазын ковалент холбоо бат бөхийг өгнө → фибрилүүд <b>ширхэг</b> (1–20 мкм) → теноцитын эгнээтэй <b>анхдагч багц</b> → <b>хоёрдогч</b> → <b>гуравдагч багц</b>; багц бүрийг <b>эндотенон</b>, шөрмөсийг бүхэлд нь <b>эпитенон</b>, гаднаас нь <b>паратенон</b> (эсвэл синовиал бүрээс) бүрхэнэ.</p>" +
      "<p><b>Механик.</b> Тайван шөрмөсний ширхэг долгион хэлбэрийн <b>атираатай</b> (crimp, үе 20–100 мкм). Суналтын эхний ≈ 2 %-д атираа тэгширч хүчдэл аажим өснө (<b>хөлийн хэсэг</b>); 2–4(6) %-д фибрилүүд шууд сунаж <b>шугаман</b> (Юнгийн модуль ≈ 1–2 ГПа); ≈ 6–8 %-д фибрил хоорондын гулсалт, бичил тасрал, ≈ 8–10 %-д макро <b>тасрал</b> (суналтын бат бөх ≈ 50–100 МПа). Шөрмөсний цусан хангамж бага, теноцит цөөн тул гэмтэл удаан эдгэрнэ.</p>" +
      "<p><b>Харьцуулалт.</b> <b>Холбоос</b> — ширхэг нь бага зэрэг олон чиглэлтэй, эластин, протеогликан, эс арай их. <b>Апоневроз ба гүн фасци</b> — чиглэл нь ээлжилсэн давхаргууд. <b>Уян холбоос</b> (lig. flavum, дуу хоолойн холбоос) — эластин ≈ 70–80 %. <b>Нягт жигд бус</b> (арьсны торлог давхарга, эрхтний капсул) — багцууд сүлжилдсэн. <b>Сул холбогч эд</b> — үндсэн бодис элбэг; фибробласт, макрофаг, шигүү мөхлөгт, плазмын эс, лимфоцит, өөхний эс; коллаген, эластин, торлог ширхэг; хялгасан судас.</p>" +
      "<p><b>Шилжилтийн бүс.</b> <b>Фибриозон мөгөөрсөн энтез</b>: шөрмөс → шохойжоогүй фибриозон мөгөөрс → <b>шохойжилтын хил (tidemark)</b> → шохойжсон фибриозон мөгөөрс → цементийн шугам → яс; уян чанарын огцом өөрчлөлтийг зөөлрүүлж ачааллыг тараана (ихэнх том шөрмөсний бэхэлгээ; фиброз энтез — шөрмөс ясны хальсаар дамжин бэхэлдэг). <b>Булчин–шөрмөсний уулзвар</b>: булчингийн ширхгийн төгсгөлийн мембраны хуруу хэлбэрийн гүн нугалаас шүргэлцэх талбайг 10–20 дахин ихэсгэж, хүчийг зүсэлтийн чиглэлд дамжуулна; энд хамгийн их гэмтэл (булчин «татах») тохиолдоно.</p>",
    steps: ["Бүтэц дээр дарж нэр, үүрэг, бодит хэмжээг унших", "Хөндлөн огтлолоос анхдагч ба хоёрдогч/гуравдагч багцыг олж сонгох", "«Томруулах» товчоор фибрил, бичил фибрил, гурвалсан спираль хүртэл томруулах", "«Суналт»-ыг 3 %-иас дээш өсгөж атираа тэгширч, муруй шугаман хэсэгт орохыг ажиглах", "«Загвар → Харьцуулалт»: сул холбогч эдийн эсүүдийг таних", "«Загвар → Холбоос»: шохойжилтын хил эсвэл нугалаасыг олох", "«Шалгах» горимд 70 %-иас дээш оноо авах"],
    params: [
      { k: "model", n: "Загвар", opts: [["tendon", "Шөрмөсний шатлал"], ["compare", "Харьцуулалт: 6 холбогч эд"], ["junction", "Энтез ба булчин–шөрмөсний уулзвар"]], v: "tendon" },
      { k: "strain", n: "Суналт (шөрмөс)", u: "%", min: 0, max: 10, step: 0.1, v: 0 },
      { k: "cut", n: "Хөндлөн зүсэлт (үзүүрээс)", u: "мм", min: 0, max: 9.5, step: 0.05, v: 0 },
      { k: "long", n: "Уртааш зүсэлт (хагасыг авах)", bool: true, v: false },
      { k: "xray", n: "Рентген: бүрхүүл, таславчийг тунгалаг болгох", bool: true, v: false },
      { k: "part", n: "Бүтэц сонгох (жагсаалтаас)", opts: PART_OPTS, v: "" },
      { k: "lbl", n: "Шошго", bool: true, v: true },
    ],
    actions: [{ k: "anim", n: "Ачаалал (суналт ↔ сулрал)", icon: "play", pri: true }, { k: "zoom", n: "Томруулах (дараагийн түвшин)", icon: "arrow" }, { k: "quiz", n: "Шалгах", icon: "check" }],
    chart: { x: "Суналт, %", y: "Хүчдэл, МПа", type: "line", series: [{ n: "σ–ε муруй (шөрмөс)", c: "#e45d7d" }, { n: "Одоогийн төлөв", c: "#ffd166" }], xr: [0, 10], yr: [0, 100], lines: [{ x: 2, n: "хөл | шугаман", c: "#9fb6d6" }, { x: 6, n: "бичил тасрал", c: "#e0b060" }, { x: 8, n: "тасрал", c: "#e06060" }] },
    view: { pos: [9, 5, 10], target: [0, 0, 0] },
    reset() {
      if (animOn) setAnim(false);
      xray = !!P.xray; ovr = {};
      if (!built || model !== (MODELS[P.model] ? P.model : "tendon")) build(P.model); else { if (model === "tendon") setCut(true); applyVis(); setViews(); focusSetup(); }
      setStrain(fin(P.strain, 0)); X.plotSet(0, curve);
      V.labels && V.labels(P.lbl !== false); W.fly("all", 0);
      takeFocus(W, "connective", (key) => {
        if (MODELS[key]) { ensure(key); W.fly("all", 0.6); return true; }
        if (VIEWK[key]) { ensure(VIEWK[key]); setTimeout(() => !W.dead && W.fly(key, 1.2), 300); return true; }
        const m = modelOf(key); if (m) ensure(m); return false;
      });
    },
    onParam(k, v) {
      if (k === "model") { if (animOn) setAnim(false); ovr = {}; build(v); W.fly("all", 0.8); zi = 0; }
      else if (k === "strain") { if (!animOn) setStrain(v); }
      else if (k === "cut" || k === "long") { if (model === "tendon") setCut(); }
      else if (k === "xray") { xray = !!v; for (const kk of XR) delete ovr[kk]; applyVis(); }
      else if (k === "lbl") V.labels && V.labels(!!v);
      else if (k === "part" && v) {
        if (W.quiz.on) W.quiz.answer(v);
        else { const m = modelOf(v); if (m) ensure(m); if (W.S.get(v)) { W.expose(v); W.select(v, W.S.get(v).at || W.anchorOf(v)); W.focus(v); W.step("pick", v); } }
        setTimeout(() => X.setParam("part", ""), 0);
      }
    },
    onAction(k) {
      if (k === "anim") { if (!animOn) ensure("tendon"); setAnim(!animOn); }
      else if (k === "zoom") { ensure("tendon"); zi = (zi + 1) % ZOOM.length; W.fly(ZOOM[zi], 1.4); }
      else if (k === "quiz") { if (W.quiz.on) W.quiz.stop(); else startQuiz(); }
    },
    tick(dt) {
      dt = Math.min(fin(dt, 0), 0.1); curZ = W.zoneAt(); W.tick(dt); stepAnim(dt);
      // алс оруулгыг нууна (нүүрэн харагдацад ар талаас цухуйхгүй, сонгогдохгүй)
      if (model === "tendon") { const cp = V.camera.position; for (const z of LOD) z[0].visible = cp.distanceTo(z[0].position) < z[1]; }
      if (curZ && curZ.um <= 0.5 && !zSeen.has(curZ.c)) { zSeen.add(curZ.c); X.step(2); }
    },
    read() {
      const s = ctStress(strain), a = crimpA(strain), ang = (Math.atan((TAU * a) / LAM) * 180) / Math.PI;
      return [["Загвар", model === "compare" ? "Харьцуулалт" : model === "junction" ? "Энтез, уулзвар" : "Шөрмөсний шатлал"], ["Суналт", nf(strain, 1), "%"], ["Хүчдэл", nf(s, 1), "МПа"], ["Бүс", ctRegion(strain)],
        ["Атирааны өнцөг", nf(ang, 1), "°"], ["Атирааны үе", nf(LAM * 50 * (1 + strain / 100), 0), "мкм"], ["Шөрмөсний хүч (A ≈ 18.9 мм²)", nf(s * Math.PI * 2.45 * 2.45, 0), "Н"],
        ["Сонгосон бүтэц", W.sel && CT_INFO[W.sel] ? CT_INFO[W.sel][0] : "—"], ["Масштаб", curZ ? curZ.n : model === "tendon" ? "× 1 (1 нэгж = 1 мм)" : "1 нэгж = 100 мкм"], ["Харах талбайн өргөн", fmtLen(fieldW(V, W))]];
    },
    busy: () => animOn,
    snap: () => ({ s: W.sel || null, q: W.quiz.snap(), o: ovr }),
    load(s) {
      if (!s || typeof s !== "object") return;
      if (s.o && typeof s.o === "object") { ovr = {}; for (const [k, v] of Object.entries(s.o)) if (W.S.get(k) && (v === 0 || v === 1 || v === 2)) ovr[k] = v; applyVis(); }
      if (typeof s.s === "string" && W.S.get(s.s)) W.select(s.s, W.S.get(s.s).at || W.anchorOf(s.s)); else if (s.s === null) W.select(null);
      W.quiz.load(s.q && typeof s.q === "object" ? s.q : null, POOL());
    },
    dispose() { animOn = false; W.dispose(); },
  };
}

/* ======================= бүртгэл ======================= */
// SGLab.histKit аль хэдийн байвал шууд, үгүй бол оноогдох мөчид (lab-sim-hist.js хожуу ачаалагдвал) үзэгдлүүдээ нэмнэ
const MINE = { fat: fatLab, connective: ctLab };
const reg = (kit) => { if (kit && kit.scenes) for (const k in MINE) kit.scenes[k] = MINE[k]; };
if (L.histKit) reg(L.histKit);
else {
  // өөр багц (lab-sim-hist3b.js) setter тавьсан бол түүнийг хадгалж гинжлэнэ
  const d0 = Object.getOwnPropertyDescriptor(L, "histKit");
  let kv;
  try { Object.defineProperty(L, "histKit", { configurable: true, enumerable: true, get: () => (d0 && d0.get ? d0.get() : kv), set: (v) => { if (d0 && d0.set) d0.set(v); else kv = v; reg(v); } }); } catch { /* тодорхойлж чадахгүй бол kit өөрөө ачаалагдсаны дараа дахин дуудагдана */ }
}
L.hist3 = MINE;
})();
