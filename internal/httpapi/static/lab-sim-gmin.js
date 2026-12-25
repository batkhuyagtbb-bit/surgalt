/* surgalt.mn — лабораторийн хөдөлгүүр «gmin»: Газарзүйн лаборатори — эрдэс, чулуулаг, ашигт малтмал (SGGeoKit дээр; D = SGGeoData ашиглахгүй).
   ident   — үл мэдэгдэх 5 эрдсийг тодорхойлох түлхүүрээр таних: луп (гялбаа, хэлбэр), Моосын иж бүрдэл ба өдөр тутмын багаж, зураасны хавтан,
             гидростатик жинлэлт (нягт), HCl 10 %, соронз, алх (хагарал). Түлхүүр тохирох эрдсийг шүүнэ; «Тодорхойлох» — хариу шалгана.
   rock    — 9 гарын дээж: ширхэглэл, бүтэц, эрдсийн найрлага, HCl, шилэн хавтан, нягтаар магмын / тунамал / хувирмал гэж ангилж нэрлэх;
             чулуулгийн эргэлт — өгөршил, литификац, хувирал, хайлах, хөргөх процессоор дээжийг хувиргаж бүтэн тойрог хийх.
   igneous — хайлмалын эс: байрлал (батолит … огцом хөргөлт) → хөргөлтийн хурд → талстын хэмжээ; Боуэны урвалын цуваа; SiO₂-оор
             хэт суурилаг–хүчиллэг ангилал; порфир, цэврүүт, шилэн бүтэц; гарсан чулуулгийг нэрлэх; «талст ~ хурд» график.
   sed     — Хюльстрёмийн суваг (элэгдэл, зөөгдөл, тунах), тунах багана (Удден–Вентворт, Фергюсон–Чёрчийн хурд, усны температур),
             холимог асгаж үелсэн давхарлал, булагдлын нягтрал (Ати) ба цементжилт → литификац; үл мэдэгдэх ширхгийг хурдаар нь тодорхойлох.
   meta    — даралт–температурын эс: протолит, геотерм (бүсийн, контакт, субдукц) эсвэл чөлөөт P–T → хувирмал чулуулаг, хувирлын зэрэг,
             фаци, индекс эрдэс, Al₂SiO₅-ийн гурван хэлбэр, фолиац; P–T диаграмм дээр зам.
   ore     — зохиомол бүсийн 3D газрын зураг (субдукц, магмын нум, интрузи, шохойн чулууны бүс, хагарал, сав газар, гол): порфир, скарн,
             шороон алт, нүүрсний ордыг геохими, өрөмдлөгөөр илрүүлж ангилах, бүдүүвч зүсэлт, ордын тархалтыг тектоник бүтэцтэй харьцуулах. */
(() => {
"use strict";
const L = window.SGLab, GK = window.SGGeoKit; if (!L || !GK) return;
const KIT = window.SGLabKit, BIZ = window.SGBizKit, T = window.THREE; if (!KIT || !BIZ || !T) return;
const { clamp, lerp, nf, pack, seed0, esc } = KIT, { rx, hash } = BIZ;

/* ======================= нийтлэг туслахууд ======================= */
const TAU = Math.PI * 2, LG = Math.log10;
const num = (v, a, b, d) => (typeof v === "number" && Number.isFinite(v) ? clamp(v, a, b) : d);
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const okS = (s) => Number.isInteger(s) && s >= 1 && s < 2147483647;
const ok = (b) => (b ? "✓" : "✗");
const arr = (v, n) => (Array.isArray(v) ? v.slice(0, n) : []);
const FNT = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const hexRGB = (h) => { const n = parseInt(String(h).slice(1), 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const rgbS = (r, g, b, a = 1) => `rgba(${clamp(r, 0, 255) | 0},${clamp(g, 0, 255) | 0},${clamp(b, 0, 255) | 0},${a})`;
const jit = (h, R, a = 16) => { const [r, g, b] = hexRGB(h), d = (R() - 0.5) * 2 * a; return rgbS(r + d, g + d, b + d); };
const shade = (h, f, a = 1) => { const [r, g, b] = hexRGB(h); return rgbS(r * f, g * f, b * f, a); };
const wpick = (R, list) => { let s = 0; for (const q of list) s += q[1]; let u = R() * s; for (const q of list) { u -= q[1]; if (u <= 0) return q; } return list[list.length - 1]; };
// cline — канвас дээр текст (хэт урт бол жижигрүүлнэ)
function ctext(c, s, x, y, o = {}) {
  s = String(s ?? ""); let px = o.s || 24; c.font = FNT(px, o.w || 700); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle";
  if (o.max) { const m = c.measureText(s).width; if (m > o.max) { px = Math.max(px * 0.62, px * o.max / m); c.font = FNT(px, o.w || 700); } }
  c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); return px;
}
// res — горимын өөрийн текстур, материалыг цэвэрлэх жагсаалт
function res() {
  const Lx = [];
  return { add(o) { Lx.push(o); return o; },
    tex(w, h) { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; Lx.push(t);
      return { cv, ctx: cv.getContext("2d"), tex: t, W: w, H: h }; },
    dispose() { Lx.splice(0).forEach((o) => { try { o.dispose?.(); } catch {} }); } };
}
// pm — PBR материал (гялбаа: металл, шилэн, сувдан …); өнгө X.col-оор
function pm(X, RS, o = {}) {
  const m = RS.add(new T.MeshPhysicalMaterial({ color: X.col(o.c || "#ffffff"), roughness: o.r ?? 0.55, metalness: o.m ?? 0, clearcoat: o.cc ?? 0, clearcoatRoughness: o.ccr ?? 0.25,
    flatShading: !!o.flat }));
  if (o.op != null && o.op < 1) { m.transparent = true; m.opacity = o.op; }
  if (o.map) m.map = o.map; if (o.bump) { m.bumpMap = o.bump; m.bumpScale = o.bs ?? 0.02; } if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  m.envMapIntensity = o.env ?? 1; return m;
}
// гялбаа (luster) → материалын тохиргоо
const LUS = { met: { m: 0.95, r: 0.24, env: 1.5 }, sub: { m: 0.55, r: 0.42, env: 1.2 }, vit: { r: 0.06, cc: 1, ccr: 0.04, env: 1.6 }, ada: { r: 0.02, cc: 1, ccr: 0.02, env: 2.6 },
  prl: { r: 0.28, cc: 0.7, ccr: 0.35, env: 1.3 }, grs: { r: 0.24, cc: 0.45, ccr: 0.3, env: 1.1 }, res: { r: 0.18, cc: 0.6, ccr: 0.15, env: 1.2 }, slk: { r: 0.32, cc: 0.4, ccr: 0.45, env: 1.2 },
  dul: { r: 0.97, env: 0.6 } };
const LUN = { met: "металл", sub: "хагас металл", vit: "шилэн", ada: "алмазан", prl: "сувдан", grs: "тослог", res: "давирхайн", slk: "торгомсог", dul: "бүдэг (шороорхог)" };

/* ---------- 3D хэлбэр: чулуу (хагарлын хавтгайтай), талстын хэлбэрүүд ---------- */
function rockGeo(K, v) {
  return K.geo("gm-rock" + v, () => {
    const g = new T.SphereGeometry(1, 72, 44), P = g.attributes.position, N = GK.noise(101 + v * 17), R = rx(hash(77, v));
    const cuts = Array.from({ length: 3 + (v % 3) }, () => { const a = R() * TAU, b = (R() - 0.5) * 1.3; return [Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b), 0.7 + 0.18 * R()]; });
    const sx = 1.15 + 0.25 * R(), sy = 0.68 + 0.18 * R(), sz = 0.9 + 0.2 * R();
    for (let k = 0; k < P.count; k++) {
      const x = P.getX(k), y = P.getY(k), z = P.getZ(k);
      let r = 1 + 0.12 * N.fbm(x * 1.5 + z * 0.9 + 3, y * 1.5 - z * 0.7, { oct: 4 }) + 0.035 * N.n2(x * 6 + z * 3, y * 6 - z * 2);
      for (const [a, b, c, o] of cuts) { const d = x * a + y * b + z * c; if (d > 0.05) r = Math.min(r, o / d + 0.01 * N.n2(x * 9, z * 9)); }
      P.setXYZ(k, x * r * sx, y * r * sy, z * r * sz);
    }
    g.computeVertexNormals(); g.computeBoundingBox(); return g;
  });
}
// ромбо-додекаэдр (гранат): 12 ромб нүүр, хавтгай нормаль
function rhdodGeo(s) {
  const p = [], E = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) for (const si of [-1, 1]) for (const sj of [-1, 1]) {
    const k = 3 - i - j, A = [0, 0, 0], B = [0, 0, 0], C1 = [0, 0, 0], C2 = [0, 0, 0]; A[i] = 2 * si; B[j] = 2 * sj; C1[i] = C2[i] = si; C1[j] = C2[j] = sj; C1[k] = 1; C2[k] = -1;
    const tri = (a, b, c) => { const n = [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]),
      (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])], m = [(a[0] + b[0] + c[0]), (a[1] + b[1] + c[1]), (a[2] + b[2] + c[2])];
      const q = n[0] * m[0] + n[1] * m[1] + n[2] * m[2] > 0 ? [a, b, c] : [a, c, b]; for (const v of q) p.push(v[0] * s, v[1] * s, v[2] * s); };
    tri(A, C1, B); tri(A, B, C2);
  }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g;
}
// merge — хэд хэдэн геометрийг (position, normal, uv) нэг болгоно: part = [geo, x, y, z, {rx, ry, rz, sx, sy, sz}]
const _m4 = new T.Matrix4(), _q4 = new T.Quaternion(), _e4 = new T.Euler(), _p4 = new T.Vector3(), _s4 = new T.Vector3();
function merge(parts) {
  const Pp = [], Nn = [], Uu = [], Ii = []; let base = 0;
  for (const [g, x = 0, y = 0, z = 0, o = {}] of parts) {
    _m4.compose(_p4.set(x, y, z), _q4.setFromEuler(_e4.set(o.rx || 0, o.ry || 0, o.rz || 0)), _s4.set(o.sx || 1, o.sy || 1, o.sz || 1)); g.applyMatrix4(_m4);
    const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { Pp.push(p.getX(i), p.getY(i), p.getZ(i)); Nn.push(n.getX(i), n.getY(i), n.getZ(i)); Uu.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0); }
    if (g.index) for (let i = 0; i < g.index.count; i++) Ii.push(base + g.index.getX(i)); else for (let i = 0; i < p.count; i++) Ii.push(base + i);
    base += p.count; g.dispose();
  }
  const out = new T.BufferGeometry(); out.setAttribute("position", new T.Float32BufferAttribute(Pp, 3)); out.setAttribute("normal", new T.Float32BufferAttribute(Nn, 3));
  out.setAttribute("uv", new T.Float32BufferAttribute(Uu, 2)); out.setIndex(Ii); out.computeBoundingBox(); out.computeBoundingSphere(); return out;
}
const CY = (rt, rb, h, seg = 20) => new T.CylinderGeometry(rt, rb, h, seg).translate(0, h / 2, 0), CO = (r, h, seg = 16) => new T.ConeGeometry(r, h, seg).translate(0, h / 2, 0);
// habGeo — талстын хэлбэр (суурь y = 0, өндөр ≈ 1; uv-тэй — зураас, давхраа текстур наана)
function habGeo(K, hab) {
  return K.geo("gm-h-" + hab, () => {
    const R = rx(hash(31, hab)), H2 = Math.PI / 2;
    switch (hab) {
      case "hex": return merge([[CY(0.3, 0.3, 0.95, 6)], [CO(0.3, 0.42, 6), 0, 0.95, 0], [CY(0.17, 0.17, 0.55, 6), 0.36, 0, 0.12], [CO(0.17, 0.24, 6), 0.36, 0.55, 0.12]]);
      case "cube": return merge([[new T.BoxGeometry(0.78, 0.78, 0.78), 0, 0.39, 0], [new T.BoxGeometry(0.5, 0.5, 0.5), 0.38, 0.45, 0.3, { ry: 0.5, rx: 0.3 }]]);
      case "octa": return merge([[new T.OctahedronGeometry(0.62), 0, 0.6, 0], [new T.OctahedronGeometry(0.34), 0.5, 0.3, 0.25, { ry: 0.4 }]]);
      case "pyrito": return merge([[new T.DodecahedronGeometry(0.56), 0, 0.5, 0], [new T.DodecahedronGeometry(0.32), 0.5, 0.28, -0.2, { rx: 0.6 }]]);
      case "rhdod": return merge([[rhdodGeo(0.27), 0, 0.55, 0], [rhdodGeo(0.15), 0.52, 0.3, 0.2, { ry: 0.7 }]]);
      case "rhomb": { const g = new T.BoxGeometry(0.8, 0.62, 0.7); g.applyMatrix4(new T.Matrix4().set(1, 0.42, 0, 0, 0, 1, 0, 0, 0, 0.3, 1, 0, 0, 0, 0, 1)); return merge([[g, 0, 0.31, 0]]); }
      case "tab": return merge([[new T.BoxGeometry(1.05, 0.3, 0.72), 0, 0.15, 0], [new T.BoxGeometry(0.7, 0.24, 0.5), 0.12, 0.42, 0.05, { ry: 0.25 }]]);
      case "pris": return merge([[CY(0.27, 0.27, 1.0, 8), 0.5, 0.27, 0, { rz: H2 }], [CY(0.2, 0.2, 0.7, 8), 0.42, 0.62, 0.18, { rz: H2 + 0.25 }]]);
      case "pris6": return merge([[CY(0.2, 0.2, 1.25, 6), 0.62, 0.2, 0, { rz: H2 }], [CY(0.15, 0.15, 1.0, 6), 0.5, 0.46, 0.14, { rz: H2 + 0.12 }]]);
      case "pris8t": return merge([[CY(0.3, 0.3, 0.85, 8)], [CO(0.3, 0.22, 8), 0, 0.85, 0]]);
      case "barrel": return merge([[CY(0.36, 0.27, 0.45, 6)], [CY(0.27, 0.36, 0.45, 6), 0, 0.45, 0], [CY(0.27, 0.27, 0.04, 6), 0, 0.9, 0]]);
      case "book": return merge(Array.from({ length: 9 }, (_, k) => [CY(0.52 - k * 0.006, 0.52 - k * 0.006, 0.045, 6), (k % 3) * 0.012, k * 0.047, (k % 2) * 0.01, { ry: k * 0.025 }]));
      case "botry": return merge([[new T.SphereGeometry(0.55, 28, 16), 0, 0.05, 0, { sy: 0.45 }]].concat(Array.from({ length: 16 }, () => { const a = R() * TAU, r = 0.42 * Math.sqrt(R());
        return [new T.SphereGeometry(0.12 + 0.12 * R(), 22, 14), Math.cos(a) * r, 0.2 + 0.08 * R(), Math.sin(a) * r]; })));
      case "gran": return merge(Array.from({ length: 22 }, () => { const a = R() * TAU, r = 0.45 * Math.sqrt(R());
        return [new T.IcosahedronGeometry(0.11 + 0.07 * R(), 0), Math.cos(a) * r, 0.12 + 0.3 * R() * (1 - r), Math.sin(a) * r, { ry: R() * 3, rx: R() * 3 }]; }));
      case "tet": return merge([[new T.TetrahedronGeometry(0.55), 0, 0.42, 0, { rx: 0.62, rz: 0.78 }], [new T.TetrahedronGeometry(0.3), 0.45, 0.25, 0.2, { ry: 1.2, rx: 0.5 }]]);
      case "sheet": return merge(Array.from({ length: 3 }, (_, k) => [new T.BoxGeometry(0.42, 0.03, 0.34), k * 0.05, k * 0.035 + 0.015, k * 0.03, { ry: k * 0.3 }]));
      case "blk": return merge([[new T.BoxGeometry(0.42, 0.2, 0.22), 0, 0.1, 0]]);
      case "blk60": { const g = new T.BoxGeometry(0.42, 0.22, 0.22); g.applyMatrix4(new T.Matrix4().set(1, 0, 0, 0, 0, 1, 0.58, 0, 0, 0, 1, 0, 0, 0, 0, 1)); return merge([[g, 0, 0.11, 0]]); }
      default: { const g = rockGeo(K, 2).clone(); return merge([[g]]); }
    }
  });
}
/* ---------- ширхэглэлийн зураач (512 × 256; бөмбөрцгийн UV, хэвтээ чиглэлд давтагдана) ---------- */
function wrapX(W, x, r, fn) { fn(x); if (x < r) fn(x + W); if (x > W - r) fn(x - W); }
function blob(c, x, y, r, n, R, rot = 0, sx = 1) {
  c.beginPath(); for (let k = 0; k < n; k++) { const a = rot + k / n * TAU + (R() - 0.5) * 0.5, rr = r * (0.72 + 0.45 * R()), px = x + Math.cos(a) * rr * sx, py = y + Math.sin(a) * rr;
    if (k) c.lineTo(px, py); else c.moveTo(px, py); } c.closePath();
}
function speck(c, W, H, R, n, cols, s = 1.4, a = 16) { for (let i = 0; i < n; i++) { c.fillStyle = jit(wpick(R, cols)[0], R, a); const z = s * (0.5 + R()); c.fillRect(R() * W, R() * H, z, z); } }
// mineral crystals (phaneritic): cols [[hex, frac, shape]] shape: lath | blob | flake | prism | grt
function crystals(c, W, H, R, cols, g, n) {
  for (let i = 0; i < n; i++) {
    const q = wpick(R, cols), sh = q[2] || "blob", x = R() * W, y = R() * H, s = g * (0.55 + 0.8 * R()), rot = R() * Math.PI;
    wrapX(W, x, s * 1.6, (xx) => {
      c.save(); c.translate(xx, y); c.rotate(rot); c.fillStyle = jit(q[0], R, 14);
      c.strokeStyle = "rgba(0,0,0,.22)"; c.lineWidth = 0.8;
      if (sh === "lath") { c.fillRect(-s, -s * 0.42, s * 2, s * 0.84); c.strokeRect(-s, -s * 0.42, s * 2, s * 0.84); c.fillStyle = shade(q[0], 0.82, 0.5); c.fillRect(-s, s * 0.1, s * 2, s * 0.08); }
      else if (sh === "prism") { c.fillRect(-s * 0.9, -s * 0.22, s * 1.8, s * 0.44); c.strokeRect(-s * 0.9, -s * 0.22, s * 1.8, s * 0.44); }
      else if (sh === "flake") { blob(c, 0, 0, s * 0.45, 6, R); c.fill(); c.stroke(); c.fillStyle = "rgba(255,255,255,.35)"; c.fillRect(-s * 0.15, -s * 0.15, s * 0.12, s * 0.12); }
      else if (sh === "grt") { blob(c, 0, 0, s * 0.42, 8, R); c.fill(); c.stroke(); c.fillStyle = "rgba(255,255,255,.3)"; c.beginPath(); c.arc(-s * 0.12, -s * 0.12, s * 0.1, 0, TAU); c.fill(); }
      else { blob(c, 0, 0, s * 0.7, 7, R); c.fill(); c.stroke(); }
      c.restore();
    });
  }
}
function bands(c, W, H, R, list, amp, k = 2, th = [6, 18]) {
  let y = 0, q = 0; const ph = R() * TAU;
  while (y < H) { const t = th[0] + R() * (th[1] - th[0]), col = list[q % list.length]; c.fillStyle = jit(col, R, 10); c.beginPath(); c.moveTo(0, H + 10);
    for (let x = 0; x <= W; x += 8) c.lineTo(x, y + amp * Math.sin(x / W * TAU * k + ph + y * 0.03) + amp * 0.4 * Math.sin(x / W * TAU * (k * 2 + 1) + y * 0.11));
    c.lineTo(W, H + 10); c.closePath(); c.fill(); y += t; q++; }
}
// paintRock(c, W, H, sp, seed) — sp: {t, base, cols, g, ph, phN, ves, bed, gr}
function paintRock(c, W, H, sp, seed) {
  const f = W / 512, R = rx(hash(seed | 0, String(sp.t))), base = sp.base || "#888888", cols = sp.cols || [[base, 1]], g = (sp.g || 6) * f, A = W * H;
  c.save(); c.globalAlpha = 1; c.fillStyle = base; c.fillRect(0, 0, W, H);
  switch (sp.t) {
    case "phan": crystals(c, W, H, R, cols, g, Math.round(A / (g * g) * 1.5)); speck(c, W, H, R, A / 30, [["#000000", 1]], 1, 10); break;
    case "aph": case "porph": speck(c, W, H, R, A / 2.5, cols.length > 1 ? cols : [[base, 1]], 1.3, 14);
      if (sp.ph) crystals(c, W, H, R, sp.ph, (sp.phG || 7) * f, Math.round((sp.phN || 60) * f * f)); break;
    case "ves": speck(c, W, H, R, A / 3, cols, 1.3, 16);
      for (let i = 0; i < (sp.ves || 160) * f * f; i++) { const x = R() * W, y = R() * H, r = (1.5 + R() * (sp.vr || 6)) * f, sx = sp.vs || 1.2;
        wrapX(W, x, r * 2, (xx) => { c.fillStyle = "rgba(10,6,4,.78)"; c.beginPath(); c.ellipse(xx, y, r * sx, r, 0, 0, TAU); c.fill(); c.strokeStyle = "rgba(255,255,255,.18)"; c.lineWidth = 1;
          c.beginPath(); c.ellipse(xx, y + 0.6, r * sx, r, 0, 0.2, 2.6); c.stroke(); }); } break;
    case "pum": speck(c, W, H, R, A / 3, cols, 1.2, 10);
      for (let i = 0; i < 1400 * f * f; i++) { const x = R() * W, y = R() * H, r = (0.8 + R() * 3) * f; c.fillStyle = `rgba(60,55,48,${0.25 + R() * 0.4})`; c.beginPath();
        c.ellipse(x, y, r * 2.6, r * 0.7, 0.08, 0, TAU); c.fill(); } break;
    case "glass": { c.fillStyle = base; c.fillRect(0, 0, W, H); for (let i = 0; i < 40; i++) { c.strokeStyle = `rgba(120,120,130,${0.05 + R() * 0.08})`; c.lineWidth = 1 + R() * 2; c.beginPath();
        const y0 = R() * H; for (let x = 0; x <= W; x += 16) c.lineTo(x, y0 + 4 * Math.sin(x / W * TAU * 2 + i)); c.stroke(); }
      for (let i = 0; i < 26; i++) { c.strokeStyle = `rgba(200,205,215,${0.08 + R() * 0.12})`; c.lineWidth = 1.2; const x = R() * W, y = R() * H, r = 8 + R() * 30;
        for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(x, y, r + k * 4, 0.3, 1.9); c.stroke(); } } break; }
    case "sand": for (let i = 0; i < A / (g * g) * 1.3; i++) { const q = wpick(R, cols), x = R() * W, y = R() * H, r = g * (0.35 + 0.3 * R());
        wrapX(W, x, r, (xx) => { c.fillStyle = jit(q[0], R, 16); c.beginPath(); c.ellipse(xx, y, r * 1.15, r, R() * 3, 0, TAU); c.fill(); c.fillStyle = "rgba(255,255,255,.12)";
          c.fillRect(xx - r * 0.3, y - r * 0.4, r * 0.4, r * 0.3); }); }
      if (sp.bed) for (let y = 12; y < H; y += 14 + R() * 18) { c.fillStyle = "rgba(60,40,20,.13)"; c.fillRect(0, y, W, 1.5 + R() * 2); } break;
    case "cong": case "brec": speck(c, W, H, R, A / 2.5, [[base, 1]], 1.5, 18);
      for (let i = 0; i < (sp.n || 70) * f * f; i++) { const q = wpick(R, cols), x = R() * W, y = R() * H, r = (sp.pg || 14) * f * (0.5 + 0.8 * R()), rot = R() * 3;
        wrapX(W, x, r * 1.6, (xx) => { c.save(); c.translate(xx, y); c.rotate(rot);
          if (sp.t === "cong") { const gr = c.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r * 1.2); gr.addColorStop(0, jit(q[0], R, 30)); gr.addColorStop(1, shade(q[0], 0.62));
            c.fillStyle = gr; c.beginPath(); c.ellipse(0, 0, r * 1.25, r * 0.85, 0, 0, TAU); c.fill(); }
          else { c.fillStyle = jit(q[0], R, 18); c.beginPath(); const n = 4 + (R() * 3 | 0); for (let k = 0; k < n; k++) { const a = k / n * TAU + R() * 0.7, rr = r * (0.6 + 0.6 * R());
            if (k) c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); else c.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.closePath(); c.fill(); c.strokeStyle = "rgba(0,0,0,.3)"; c.stroke(); }
          c.restore(); }); } break;
    case "lam": bands(c, W, H, R, cols.map((q) => q[0]), 1.4 * f, 1, (sp.th || [2, 6]).map((v) => v * f)); speck(c, W, H, R, A / 6, [["#000000", 1], ["#ffffff", 0.3]], 1, 8);
      if (sp.foss) for (let i = 0; i < 6; i++) { c.strokeStyle = "rgba(230,225,210,.5)"; c.lineWidth = 1; c.beginPath(); c.ellipse(R() * W, R() * H, 6, 3, 0, 0, TAU); c.stroke(); } break;
    case "foss": speck(c, W, H, R, A / 2.6, cols, 1.4, 12);
      for (let i = 0; i < (sp.n || 46) * f * f; i++) { const x = R() * W, y = R() * H, s = (5 + R() * 11) * f, kd = R() * 4 | 0;
        wrapX(W, x, s * 2, (xx) => { c.save(); c.translate(xx, y); c.rotate(R() * TAU); c.strokeStyle = "rgba(70,60,50,.55)"; c.fillStyle = "rgba(245,240,228,.75)"; c.lineWidth = 1.1;
          if (kd === 0) { c.beginPath(); for (let a = 0; a < 12; a += 0.25) { const r = s * 0.1 * Math.exp(a * 0.2); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.stroke(); }
          else if (kd === 1) { c.beginPath(); c.moveTo(0, s * 0.6); c.arc(0, s * 0.6, s, -2.4, -0.74); c.closePath(); c.fill(); c.stroke(); for (let r = -2.2; r < -0.8; r += 0.28) { c.beginPath(); c.moveTo(0, s * 0.6);
            c.lineTo(Math.cos(r) * s, s * 0.6 + Math.sin(r) * s); c.stroke(); } }
          else if (kd === 2) { for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(k * s * 0.42, 0, s * 0.22, 0, TAU); c.fill(); c.stroke(); } }
          else { c.beginPath(); c.ellipse(0, 0, s * 0.8, s * 0.5, 0, 0, TAU); c.fill(); c.stroke(); c.beginPath(); c.moveTo(-s * 0.8, 0); c.lineTo(s * 0.8, 0); c.stroke(); }
          c.restore(); }); } break;
    case "coal": bands(c, W, H, R, ["#121214", "#26262b", "#0b0b0c", "#1c1c20"], f, 1, [3 * f, 9 * f]);
      for (let x = 0; x < W; x += 9 + R() * 16) { c.fillStyle = "rgba(160,160,170,.12)"; c.fillRect(x, 0, 1, H); } break;
    case "marb": case "qzt": crystals(c, W, H, R, cols, g, Math.round(A / (g * g) * 1.7));
      if (sp.t === "marb") for (let i = 0; i < 5; i++) { c.strokeStyle = `rgba(110,110,120,${0.15 + R() * 0.2})`; c.lineWidth = 1 + R() * 2.5; c.beginPath(); let x = R() * W, y = 0; c.moveTo(x, y);
        while (y < H) { x += (R() - 0.5) * 40; y += 12 + R() * 20; c.lineTo(x, y); } c.stroke(); }
      speck(c, W, H, R, A / 20, [["#ffffff", 1]], 1, 0); break;
    case "slate": case "phyl": speck(c, W, H, R, A / 2, cols, 1.2, 8);
      for (let y = 0; y < H; y += 2 + R() * 4) { c.fillStyle = `rgba(0,0,0,${0.05 + R() * 0.1})`; c.fillRect(0, y, W, 1); }
      if (sp.t === "phyl") for (let i = 0; i < 90; i++) { c.strokeStyle = `rgba(210,220,205,${0.12 + R() * 0.2})`; c.lineWidth = 1 + R(); c.beginPath(); const y0 = R() * H, x0 = R() * W;
        for (let x = 0; x < 120; x += 6) c.lineTo(x0 + x, y0 + 3 * Math.sin(x * 0.12)); c.stroke(); } break;
    case "schist": speck(c, W, H, R, A / 3, cols, 1.3, 12);
      for (let i = 0; i < 520; i++) { const q = wpick(R, sp.mica || [["#d8d8cf", 1]]); c.strokeStyle = jit(q[0], R, 22); c.globalAlpha = 0.45 + R() * 0.4; c.lineWidth = 1.2 + R() * 1.8; c.beginPath();
        const y0 = R() * H, x0 = R() * W, L0 = 10 + R() * 26; for (let x = 0; x < L0; x += 3) c.lineTo(x0 + x, y0 + 2.4 * Math.sin((x0 + x) / W * TAU * 6 + y0 * 0.05)); c.stroke(); }
      c.globalAlpha = 1; if (sp.ph) crystals(c, W, H, R, sp.ph, (sp.phG || 6) * f, Math.round((sp.phN || 40) * f * f)); break;
    case "gneiss": case "migm": bands(c, W, H, R, cols.map((q) => q[0]), (sp.t === "migm" ? 16 : 3) * f, sp.t === "migm" ? 3 : 2, (sp.th || [5, 14]).map((v) => v * f));
      speck(c, W, H, R, A / 3, [["#000000", 0.5], ["#ffffff", 0.5]], 1.6, 6); if (sp.ph) crystals(c, W, H, R, sp.ph, (sp.phG || 5) * f, Math.round((sp.phN || 50) * f * f)); break;
    case "horn": speck(c, W, H, R, A / 2, cols, 1.3, 10); for (let i = 0; i < 120; i++) { c.fillStyle = "rgba(15,12,10,.35)"; c.beginPath();
      c.ellipse(R() * W, R() * H, 2 + R() * 4, 1.5 + R() * 3, R() * 3, 0, TAU); c.fill(); } break;
    case "earth": speck(c, W, H, R, A / 2, cols, 2, 22); break;
    case "band": bands(c, W, H, R, cols.map((q) => q[0]), 2 * f, 1, (sp.th || [3, 8]).map((v) => v * f)); break;
    default: speck(c, W, H, R, A / 3, cols, 1.4, 14);
  }
  c.restore();
}
// specimen — гарын дээж: чулуун хэлбэр + канвас ширхэглэл (map + bump), өнгөлөг байдлыг тохируулна
function specimen(X, K, RS, o = {}) {
  const cw = o.cw || 512, c = RS.tex(cw, cw / 2), m = pm(X, RS, { c: "#ffffff", r: 0.85, map: c.tex, bump: c.tex, bs: 0.012 }), g = new T.Group(), mesh = new T.Mesh(rockGeo(K, o.v || 0), m);
  mesh.castShadow = mesh.receiveShadow = true; g.add(mesh); let key = "", v0 = o.v || 0;
  const S = { g, mesh, mat: m, cv: c.cv, s: o.s || 1,
    set(sp, seed, v) {
      if (v != null && v !== v0) { v0 = v; mesh.geometry = rockGeo(K, v); } const bb = mesh.geometry.boundingBox; mesh.position.y = -bb.min.y * S.s; mesh.scale.setScalar(S.s);
      const k = JSON.stringify(sp) + "|" + seed; if (k !== key) { key = k; paintRock(c.ctx, cw, cw / 2, sp, seed); c.tex.needsUpdate = true; }
      const cc = sp.cc ?? 0; if ((m.clearcoat > 0) !== (cc > 0)) m.needsUpdate = true; m.roughness = sp.r ?? 0.85; m.clearcoat = cc; m.clearcoatRoughness = sp.ccr ?? 0.3; m.metalness = sp.m ?? 0;
      m.bumpScale = sp.bs ?? 0.012; return S;
    },
    size(s) { S.s = s; const bb = mesh.geometry.boundingBox; mesh.position.y = -bb.min.y * s; mesh.scale.setScalar(s); return S; } };
  return S;
}
// secBox — бүдүүвч зүсэлтийн блок: урд нүүр (+z) ба дээд нүүр — канвас; бусад нүүр бараан
function secBox(X, K, RS, o) {
  const w = o.w, h = o.h, d = o.d, cw = o.cw || 1024, fr = RS.tex(cw, Math.round(cw * h / w)), tp = RS.tex(512, Math.max(64, Math.round(512 * d / w)));
  const side = K.own(o.side || "#5b4c3f", { r: 0.92 }), mf = K.own("#ffffff", { r: 0.86, map: fr.tex }), mt = K.own("#ffffff", { r: 0.9, map: tp.tex });
  const geo = K.geo(`gm-sb|${w}|${h}|${d}`, () => new T.BoxGeometry(w, h, d).translate(0, h / 2, 0)), m = new T.Mesh(geo, [side, side, mt, side, mf, side]);
  m.castShadow = m.receiveShadow = true; m.position.set(...o.at); X.g.add(m); m.userData.zoom = fr.cv;
  const B = { mesh: m, cv: fr.cv, W: fr.W, H: fr.H, w, h, d,
    draw(fn) { const c = fr.ctx; c.save(); try { fn(c, fr.W, fr.H); } catch (e) { console.error(e); } c.restore(); fr.tex.needsUpdate = true; },
    top(fn) { const c = tp.ctx; c.save(); try { fn(c, tp.W, tp.H); } catch (e) { console.error(e); } c.restore(); tp.tex.needsUpdate = true; } };
  if (o.tag) X.tag(m, o.tag, o.pick);
  return B;
}
// rulerMesh — мм хуваарьтай шугам (хэвтээ, урт len дм = len × 10 см)
function rulerMesh(X, RS, len, wd) {
  const t = RS.tex(1024, Math.max(32, Math.round(1024 * wd / len))), c = t.ctx, W = t.W, H = t.H, n = Math.round(len * 100); c.fillStyle = "#f3e3b3"; c.fillRect(0, 0, W, H);
  for (let q = 0; q <= n; q++) { const x = 4 + q / n * (W - 8), h = q % 10 === 0 ? H * 0.45 : q % 5 === 0 ? H * 0.32 : H * 0.2; c.fillStyle = "#3f2d14"; c.fillRect(x - (q % 10 ? 0.6 : 1.2), 0, q % 10 ? 1.2 : 2.4, h);
    if (q % 10 === 0 && q < n) ctext(c, String(q / 10), x + 3, H * 0.72, { s: Math.round(H * 0.3), c: "#3f2d14", w: 600 }); }
  ctext(c, "см", W - 8, H * 0.72, { s: Math.round(H * 0.28), c: "#3f2d14", a: "right" });
  const m = new T.Mesh(new T.PlaneGeometry(len, wd), pm(X, RS, { c: "#ffffff", r: 0.7, map: t.tex })); RS.add(m.geometry); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; return m;
}
// багажийн загварууд (K.sculpt — нэг геометр)
const TOOL = {
  pad: (K) => K.sculpt("gm-pad", (s) => s.rbox(2.6, 0.08, 1.9, 0.04, 0, 0, 0, "#25472f").rbox(2.7, 0.03, 2.0, 0.02, 0, 0, 0, "#1b2f22")),
  lens: (K) => K.sculpt("gm-lens", (s) => s.tor(0.32, 0.045, 0, 0.06, 0, "#1f2937", { rx: Math.PI / 2 }).cyl(0.035, 0.05, 0.75, 0.38, 0.03, 0, "#111827", { rz: -Math.PI / 2 + 0.05 })
    .cyl(0.31, 0.31, 0.02, 0, 0.05, 0, "#bcd7ea", { m: 1 })),
  magnet: (K) => K.sculpt("gm-mag", (s) => s.tor(0.26, 0.085, 0, 0.1, 0, "#dc2626", { rx: -Math.PI / 2, arc: Math.PI }).box(0.17, 0.17, 0.34, -0.26, 0.015, 0.17, "#dc2626")
    .box(0.17, 0.17, 0.34, 0.26, 0.015, 0.17, "#dc2626").box(0.18, 0.18, 0.1, -0.26, 0.01, 0.39, "#cbd5e1", { m: 1 }).box(0.18, 0.18, 0.1, 0.26, 0.01, 0.39, "#cbd5e1", { m: 1 })),
  hammer: (K) => K.sculpt("gm-ham", (s) => s.cyl(0.05, 0.06, 1.3, 0.65, 0.07, 0, "#7c4a24", { rz: Math.PI / 2 }).box(0.16, 0.16, 0.62, -0.62, 0, 0, "#64748b", { m: 1 })
    .cone(0.07, 0.3, -0.62, 0.08, -0.32, "#64748b", { m: 1, rx: -Math.PI / 2 })),
  plate: (K) => K.sculpt("gm-plate", (s) => s.rbox(1.15, 0.07, 0.7, 0.02, 0, 0, 0, "#f8fafc")),
  glass: (K) => K.sculpt("gm-glass", (s) => s.box(1.0, 0.04, 0.68, 0, 0, 0, "#c7e3ee")),
  coin: (K) => K.sculpt("gm-coin", (s) => s.cyl(0.17, 0.17, 0.035, 0, 0, 0, "#b8733a", { m: 1, seg: 28 })),
  nail: (K) => K.sculpt("gm-nail", (s) => s.cyl(0.025, 0.025, 0.8, 0.4, 0.03, 0, "#9ca3af", { m: 1, rz: Math.PI / 2 }).cyl(0.07, 0.07, 0.03, 0.4, 0.0, 0, "#9ca3af", { m: 1, rz: Math.PI / 2 })),
  balance: (K) => K.sculpt("gm-bal", (s) => s.rbox(1.6, 0.3, 1.5, 0.08, 0, 0, 0, "#e5e7eb").rbox(1.4, 0.06, 0.5, 0.03, 0, 0.3, 0.42, "#cbd5e1").cyl(0.45, 0.45, 0.04, 0, 0.3, -0.15, "#d1d5db", { m: 1 })
    .cyl(0.03, 0.03, 1.9, -0.62, 0.3, -0.55, "#94a3b8", { m: 1 }).cyl(0.025, 0.025, 0.75, -0.62, 2.18, -0.55, "#94a3b8", { m: 1, rz: -Math.PI / 2 })),
  dropper: (K) => K.sculpt("gm-drp", (s) => s.cyl(0.22, 0.22, 0.62, 0, 0, 0, "#7c3f12", { seg: 20 }).cyl(0.1, 0.16, 0.16, 0, 0.62, 0, "#7c3f12").cyl(0.06, 0.06, 0.28, 0, 0.76, 0, "#e2e8f0")
    .sph(0.085, 0, 1.08, 0, "#111827", { sy: 1.3 })),
  ruler: (K) => K.sculpt("gm-rul", (s) => s.box(2.2, 0.03, 0.32, 0, 0, 0, "#f5e6b8")),
};
const mkTool = (X, K, key, x, y, z, ry = 0, tag, fn) => { const m = TOOL[key](K); m.position.set(x, y, z); m.rotation.y = ry; X.g.add(m); if (tag) X.tag(m, tag, fn); return m; };
// жижиг дэлгэц (тоон заалт)
const lcd = (X, w, h, at, o = {}) => { const s = X.screen(w, h, { px: o.px || 320, bg: o.bg || "#0d1f18", fg: o.fg || "#7dffb2" }); s.mesh.position.set(...at); if (o.ry) s.mesh.rotation.y = o.ry;
  if (o.rx) s.mesh.rotation.x = o.rx; X.g.add(s.mesh); return s; };
// kfr — биетийг түлхүүр кадраар хөдөлгөнө: pts [[x, y, z, масштаб?] …] (эхний ба сүүлийн кадр — амрах байрлал; K.settle() → сүүлийн кадр)
const kfr = (K, o, pts, d, done) => K.tween(d, (t) => { const n = pts.length - 1, u = Math.min(n - 1e-6, t * n), i = Math.floor(u), f = u - i, a = pts[i], b = pts[i + 1];
  o.position.set(lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f)); if (a[3] != null) o.scale.setScalar(lerp(a[3], b[3] ?? a[3], f)); }, done, o);
// самбарын толгой
function boardHead(c, W, t, sub) { c.fillStyle = "#0f172a"; c.fillRect(0, 0, W, 54); ctext(c, t, 18, 28, { s: 27, c: "#f8fafc", max: W * 0.62 });
  if (sub) ctext(c, sub, W - 18, 28, { s: 21, c: "#93c5fd", a: "right", max: W * 0.36 }); }

const M = {};

/* ======================= эрдсийн лавлах өгөгдөл (Моосын хатуулаг, хувийн жин — эрдэс судлалын сурах бичгийн дундаж утга) ======================= */
const SKN = { wh: "цагаан", no: "зураасгүй — хавтанг зурна", gg: "саарал ногоон", gb: "ногоовтор хар", bk: "хар", rb: "улаан хүрэн", lg: "хар тугалгын саарал", py: "цайвар шаргал хүрэн",
  lgn: "цайвар ногоон", gk: "хар саарал" };
const SKC = { wh: "#dcdcd6", gg: "#97a28f", gb: "#2e3629", bk: "#151515", rb: "#8b3324", lg: "#4b5057", py: "#cfae6e", lgn: "#8fcf9e", gk: "#2f2f31" };
const CLN = ["хагаралгүй — хясаан / жигд бус хугарал", "1 чиглэлд (нимгэн хуудас)", "2 чиглэлд ≈ 90°", "2 чиглэлд 60° / 120°", "3 чиглэлд 90° (шоо)", "3 чиглэлд, 90° биш (ромбоэдр)",
  "4 чиглэлд (октаэдр)", "6 чиглэлд (додекаэдр)", "харагдахгүй (шороорхог масс)"];
const CLS3 = ["хясаан", "1 чигл.", "2 · 90°", "2 · 60/120°", "3 · 90°", "3 · ромбоэдр", "4 · октаэдр", "6 чигл.", "шороорхог"];
// k, n, f, h (Моос), sg (г/см³), sk (зураас), lu (гялбаа), cl (хагарал), ac (HCl: 0 үгүй, 1 хүчтэй, 2 зөвхөн нунтаг), mg (соронз), c (өнгө), cn, hab, op, sp (лупээр)
const MINS = [
  { k: "qtz", n: "Кварц", f: "SiO₂", h: 7, sg: 2.65, sk: "no", lu: "vit", cl: 0, ac: 0, mg: 0, c: "#e6edf2", cn: "өнгөгүй, цагаан", hab: "hex", op: 0.72, sp: "6 талт призм, оройдоо пирамид; хясаан хугарал" },
  { k: "orth", n: "Ортоклаз", f: "KAlSi₃O₈", h: 6, sg: 2.56, sk: "wh", lu: "vit", cl: 2, ac: 0, mg: 0, c: "#df9c84", cn: "ягаан", hab: "pris", sp: "тоосгон хэлбэр, 2 хагаралт хавтгай ≈ 90°" },
  { k: "plag", n: "Плагиоклаз", f: "(Na,Ca)Al(Si,Al)Si₂O₈", h: 6, sg: 2.65, sk: "wh", lu: "vit", cl: 2, ac: 0, mg: 0, c: "#e2e2dc", cn: "цагаан, саарал", hab: "tab", stri: 1,
    sp: "хагаралт хавтгай дээр нарийн зэрэгцээ зураас (ихэрлэлт)" },
  { k: "musc", n: "Мусковит", f: "KAl₂(AlSi₃O₁₀)(OH)₂", h: 2.5, sg: 2.83, sk: "wh", lu: "prl", cl: 1, ac: 0, mg: 0, c: "#d6cca8", cn: "мөнгөлөг шаргал", hab: "book", op: 0.86, sp: "нимгэн уян хуудсаар хуулагдана" },
  { k: "bio", n: "Биотит", f: "K(Mg,Fe)₃AlSi₃O₁₀(OH)₂", h: 2.5, sg: 3.05, sk: "wh", lu: "prl", cl: 1, ac: 0, mg: 0, c: "#2b2119", cn: "хар хүрэн", hab: "book", sp: "нимгэн уян хар хуудас" },
  { k: "aug", n: "Авгит (пироксен)", f: "(Ca,Na)(Mg,Fe,Al)(Si,Al)₂O₆", h: 5.5, sg: 3.3, sk: "gg", lu: "vit", cl: 2, ac: 0, mg: 0, c: "#252d23", cn: "бараан ногоон, хар", hab: "pris",
    sp: "8 талт богино призм, хагаралт ≈ 87° / 93°" },
  { k: "hbl", n: "Хорнбленд (амфибол)", f: "Ca₂(Mg,Fe)₄Al(Si₇Al)O₂₂(OH)₂", h: 5.5, sg: 3.2, sk: "gg", lu: "vit", cl: 3, ac: 0, mg: 0, c: "#1c241d", cn: "хар ногоон", hab: "pris6",
    sp: "урт 6 талт призм, хагаралт 56° / 124°" },
  { k: "oliv", n: "Оливин", f: "(Mg,Fe)₂SiO₄", h: 6.5, sg: 3.32, sk: "wh", lu: "vit", cl: 0, ac: 0, mg: 0, c: "#86972f", cn: "чидун ногоон", hab: "gran", op: 0.9, sp: "мөхлөгт бөөгнөрөл, хясаан хугарал" },
  { k: "grt", n: "Гранат (альмандин)", f: "Fe₃Al₂(SiO₄)₃", h: 7.5, sg: 4.2, sk: "no", lu: "vit", cl: 0, ac: 0, mg: 0, c: "#6e1420", cn: "бараан улаан", hab: "rhdod", sp: "12 ромб талт талст" },
  { k: "cal", n: "Кальцит", f: "CaCO₃", h: 3, sg: 2.71, sk: "wh", lu: "vit", cl: 5, ac: 1, mg: 0, c: "#f0ece1", cn: "өнгөгүй, цагаан", hab: "rhomb", op: 0.78,
    sp: "ромбоэдр; тунгалаг хэсгээр бичиг давхар харагдана (давхар хугарал)" },
  { k: "dol", n: "Доломит", f: "CaMg(CO₃)₂", h: 3.5, sg: 2.85, sk: "wh", lu: "vit", cl: 5, ac: 2, mg: 0, c: "#e8d2c4", cn: "цайвар ягаан", hab: "rhomb", sp: "муруй («эмээл») ромбоэдр" },
  { k: "gyp", n: "Гипс", f: "CaSO₄·2H₂O", h: 2, sg: 2.32, sk: "wh", lu: "prl", cl: 1, ac: 0, mg: 0, c: "#eee9da", cn: "өнгөгүй, цагаан", hab: "tab", op: 0.82, sp: "хавтгай талст, хумсаар зурагдана" },
  { k: "hal", n: "Галит", f: "NaCl", h: 2.5, sg: 2.17, sk: "wh", lu: "vit", cl: 4, ac: 0, mg: 0, c: "#f1efe9", cn: "өнгөгүй", hab: "cube", op: 0.8, sp: "шоо талст; усанд уусдаг" },
  { k: "flu", n: "Флюорит", f: "CaF₂", h: 4, sg: 3.18, sk: "wh", lu: "vit", cl: 6, ac: 0, mg: 0, c: "#8a5cc9", cn: "нил ягаан", hab: "cube", op: 0.84, sp: "шоо талст, булангаараа октаэдрээр хагарна" },
  { k: "talc", n: "Тальк", f: "Mg₃Si₄O₁₀(OH)₂", h: 1, sg: 2.75, sk: "wh", lu: "grs", cl: 1, ac: 0, mg: 0, c: "#d3e0c9", cn: "цайвар ногоон", hab: "mass", sp: "тослог, гулгамтгай; хумсаар амархан зурагдана" },
  { k: "pyr", n: "Пирит", f: "FeS₂", h: 6.5, sg: 5.0, sk: "gb", lu: "met", cl: 0, ac: 0, mg: 0, c: "#d3b654", cn: "гуулин шар", hab: "cube", stri: 1, sp: "шоо талстын нүүр бүрт зэрэгцээ зураас" },
  { k: "cpy", n: "Халькопирит", f: "CuFeS₂", h: 3.75, sg: 4.2, sk: "gb", lu: "met", cl: 0, ac: 0, mg: 0, c: "#c19b35", cn: "гуулин шар, солонгорсон өнгөр", hab: "mass", tarn: 1,
    sp: "өнгөр нь хөх-ягаан солонгорно; пиритээс зөөлөн" },
  { k: "gal", n: "Галенит", f: "PbS", h: 2.5, sg: 7.5, sk: "lg", lu: "met", cl: 4, ac: 0, mg: 0, c: "#8f959c", cn: "хар тугалгын саарал", hab: "cube", sp: "шоо хагаралт, гарт маш хүнд" },
  { k: "mag", n: "Магнетит", f: "Fe₃O₄", h: 6, sg: 5.18, sk: "bk", lu: "met", cl: 0, ac: 0, mg: 2, c: "#2c2d30", cn: "хар", hab: "octa", sp: "октаэдр талст" },
  { k: "hem", n: "Гематит", f: "Fe₂O₃", h: 6, sg: 5.26, sk: "rb", lu: "met", cl: 0, ac: 0, mg: 0, c: "#55494b", cn: "ган саарал, улаавтар", hab: "botry", sp: "бөөрөн хэлбэрийн гөлгөр бөмбөлгүүд" },
  { k: "sph", n: "Сфалерит", f: "ZnS", h: 3.75, sg: 4.05, sk: "py", lu: "res", cl: 7, ac: 0, mg: 0, c: "#6a4320", cn: "шар хүрэн, хар хүрэн", hab: "tet", sp: "давирхайн гялбаа, олон хагаралт хавтгай" },
  { k: "mal", n: "Малахит", f: "Cu₂CO₃(OH)₂", h: 3.75, sg: 3.9, sk: "lgn", lu: "slk", cl: 0, ac: 1, mg: 0, c: "#ffffff", cn: "тод ногоон, тойрог давхраатай", hab: "botry", bands: 1,
    sp: "бөөрөн хэлбэр, огтлолд цайвар-бараан ногоон тойрог давхраа" },
  { k: "gra", n: "Графит", f: "C", h: 1.5, sg: 2.2, sk: "gk", lu: "sub", cl: 1, ac: 0, mg: 0, c: "#3a3b3e", cn: "хар саарал", hab: "book", sp: "хуруу, цаасанд зурагдана; тослог" },
  { k: "cor", n: "Корунд", f: "Al₂O₃", h: 9, sg: 4.0, sk: "no", lu: "ada", cl: 0, ac: 0, mg: 0, c: "#5468a6", cn: "саарал хөх", hab: "barrel", sp: "торх хэлбэрийн 6 талт талст" },
  { k: "top", n: "Топаз", f: "Al₂SiO₄(F,OH)₂", h: 8, sg: 3.53, sk: "no", lu: "vit", cl: 1, ac: 0, mg: 0, c: "#e8bf6c", cn: "алтан шар", hab: "pris8t", op: 0.86, sp: "8 талт призм, суурийн нэг хагаралт" },
  { k: "kao", n: "Каолинит", f: "Al₂Si₂O₅(OH)₄", h: 2, sg: 2.6, sk: "wh", lu: "dul", cl: 8, ac: 0, mg: 0, c: "#ebe5d8", cn: "цагаан", hab: "mass", sp: "шороорхог, хуруунд наалдана, чийгтэй шавар үнэр" },
];
const MK = MINS.map((m) => m.k), MBY = Object.fromEntries(MINS.map((m) => [m.k, m]));
const MOHS = ["тальк", "гипс", "кальцит", "флюорит", "апатит", "ортоклаз", "кварц", "топаз", "корунд", "алмаз"];
const MOHC = ["#d9e4d1", "#efeadc", "#f2eee4", "#8a5cc9", "#4fae7a", "#df9c84", "#e6edf2", "#e8bf6c", "#5468a6", "#f1f5f9"];
const HT = [["nail", "Хумс", 2.5], ["cu", "Зэс зоос", 3.5], ["steel", "Ган хадаас", 5.5], ["glass", "Шил", 5.5], ["porc", "Шаазан хавтан", 6.5]]
  .concat(MOHS.map((n, i) => ["m" + (i + 1), `Моос ${i + 1} — ${n}`, i + 1]));
const HTB = Object.fromEntries(HT.map((q) => [q[0], q]));
const TESTS = [["lens", "Луп ×10 — гялбаа, хэлбэр"], ["hard", "Хатуулаг — багажаар зурах"], ["streak", "Зураасны хавтан"], ["dens", "Нягт — усанд жинлэх"], ["acid", "HCl 10 % — гадаргуу"],
  ["acidp", "HCl — нунтаг дээр"], ["mag", "Соронз"], ["cleave", "Алх — хагарал"]];
const TKS = TESTS.map((q) => q[0]), TNM = Object.fromEntries(TESTS);
const LETT = ["A", "B", "C", "D", "E"];
// эрдсийн материал: гялбаа → PBR; тусгай текстур (малахитын давхраа, пиритийн зураас, халькопиритийн өнгөр)
function auxTex(RS) {
  const mal = RS.tex(256, 256), c = mal.ctx, R = rx(5); for (let y = 0; y < 256; y += 3 + R() * 7) { c.fillStyle = jit(R() > 0.5 ? "#1e7d48" : "#58b07a", R, 14); c.fillRect(0, y, 256, 10); }
  const st = RS.tex(64, 64), d = st.ctx; d.fillStyle = "#808080"; d.fillRect(0, 0, 64, 64); for (let x = 0; x < 64; x += 4) { d.fillStyle = x % 8 ? "#5a5a5a" : "#b0b0b0"; d.fillRect(x, 0, 2, 64); }
  st.tex.wrapS = st.tex.wrapT = T.RepeatWrapping; st.tex.repeat.set(3, 3);
  const tn = RS.tex(256, 128), e = tn.ctx, R2 = rx(8); e.fillStyle = "#c19b35"; e.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 60; i++) { e.fillStyle = ["rgba(80,70,200,.45)", "rgba(170,60,170,.4)", "rgba(40,140,170,.35)", "rgba(220,170,60,.4)"][i % 4]; e.beginPath();
    e.ellipse(R2() * 256, R2() * 128, 6 + R2() * 22, 4 + R2() * 12, R2() * 3, 0, TAU); e.fill(); }
  return { mal: mal.tex, stri: st.tex, tarn: tn.tex };
}
function minMat(X, RS, m, aux) {
  const lu = LUS[m.lu] || LUS.vit, crys = !(m.hab === "botry" || m.hab === "mass");
  return pm(X, RS, Object.assign({}, lu, { c: m.tarn ? "#ffffff" : m.c, flat: crys, op: m.op, map: m.bands ? aux.mal : m.tarn ? aux.tarn : null, bump: m.stri ? aux.stri : null, bs: 0.04 }));
}
const HSC = (hab) => (hab === "mass" ? 0.5 : hab === "botry" ? 1.1 : 0.95);

/* ======================= ident — эрдэс тодорхойлох түлхүүр ======================= */
M.ident = (X, K, B, G) => {
  const RS = res(), P = X.p, SM = K.small, aux = auxTex(RS), MAT = {};
  const st = { seed: seed0(), set: [], mass: [], cur: 0, obs: [], ans: [], tries: [], tests: 0 };
  const matOf = (m) => (MAT[m.k] ||= minMat(X, RS, m, aux));
  const blank = () => ({ lu: 0, lk: "", hlo: 1, hhi: 10, sk: "", cl: -1, ma: 0, mw: 0, ac: -1, ap: -1, mg: -1, n: 0, u: [] });
  const mOf = (i) => MBY[st.set[i]] || MINS[0];
  function newSet() { const R = rx(hash(st.seed, 1)); st.set = R.shuffle(MK.slice()).slice(0, 5); st.mass = st.set.map(() => +(18 + R() * 50).toFixed(2)); st.obs = st.set.map(blank);
    st.ans = st.set.map(() => ""); st.tries = st.set.map(() => 0); st.cur = 0; }
  const sgOf = (o) => (o.ma > 0 && o.mw > 0 && o.ma > o.mw ? o.ma / (o.ma - o.mw) : NaN);
  function cands(o) {
    return MINS.filter((m) => {
      if (o.lu && ((m.lu === "met" || m.lu === "sub") ? 2 : 1) !== o.lu) return false;
      if (m.h < o.hlo - 0.3 || m.h > o.hhi + 0.3) return false;
      if (o.sk && m.sk !== o.sk) return false; if (o.cl >= 0 && m.cl !== o.cl) return false;
      const sg = sgOf(o); if (sg === sg && Math.abs(sg - m.sg) > 0.22) return false;
      if (o.ac >= 0 && (m.ac === 1 ? 1 : 0) !== o.ac) return false; if (o.ap >= 0 && (m.ac > 0 ? 1 : 0) !== o.ap) return false;
      if (o.mg >= 0 && (m.mg > 0 ? 1 : 0) !== o.mg) return false; return true;
    });
  }
  // дараагийн сорил: үлдсэн эрдсийг хамгийн олон бүлэгт хуваах (түлхүүрийн салаа)
  const OUT = { lens: (m) => (m.lu === "met" || m.lu === "sub" ? 1 : 0), streak: (m) => m.sk, hard: (m) => (m.h < 2.5 ? 0 : m.h < 3.5 ? 1 : m.h < 5.5 ? 2 : m.h < 6.5 ? 3 : 4),
    dens: (m) => Math.round(m.sg * 2), acid: (m) => (m.ac === 1 ? 1 : 0), acidp: (m) => (m.ac ? 1 : 0), mag: (m) => m.mg, cleave: (m) => m.cl };
  function suggest(o, cs) {
    if (cs.length <= 1) return ""; let best = "", bn = 1;
    for (const k of TKS) { if (o.u.includes(k) && k !== "hard") continue; const n = new Set(cs.map(OUT[k])).size; if (n > bn) { bn = n; best = k; } } return best;
  }
  /* ---------- 3D тайз ---------- */
  mkTool(X, K, "pad", 0, 0, 0.3, 0, "Эсгий дэвсгэр — шинжилж буй дээж");
  const spec = new T.Group(); spec.position.set(0, 0.08, 0.3); X.g.add(spec);
  const smesh = new T.Mesh(habGeo(K, "hex"), X.mat("#ffffff")); smesh.castShadow = smesh.receiveShadow = true; spec.add(smesh);
  X.tag(smesh, "Үл мэдэгдэх эрдэс — дарж сонгосон сорилыг хийнэ", () => doTest(P.test));
  const tray = X.add(X.rbox(4.4, 0.12, 0.95, 0.04, "#8b5a2b", { r: 0.75 }), 0, 0, 2.45); X.tag(tray, "Үл мэдэгдэх эрдсийн тавиур (A–E)");
  const minis = LETT.map((l, i) => { const m = new T.Mesh(habGeo(K, "hex"), X.mat("#ffffff")); m.castShadow = true; m.position.set(-1.7 + i * 0.85, 0.12, 2.38); X.g.add(m);
    X.tag(m, `Дээж ${l} — дарж сонгоно`, () => { X.setParam("smp", i); select(i); });
    const t = K.text(l, { h: 0.2, color: "#ffffff", bg: "#334155" }); t.rotation.x = -Math.PI / 2; t.position.set(-1.7 + i * 0.85, 0.125, 2.8); X.g.add(t); return m; });
  // Моосын иж бүрдэл
  const kit = X.add(X.rbox(2.9, 0.22, 1.15, 0.05, "#a0703f", { r: 0.7 }), -4.4, 0, -1.0); X.tag(kit, "Моосын хатуулгийн иж бүрдэл (1–10)");
  MOHS.forEach((n, i) => { const x = -5.5 + (i % 5) * 0.55, z = -1.25 + Math.floor(i / 5) * 0.5, m = new T.Mesh(rockGeo(K, i % 6), X.mat(MOHC[i], { r: i === 6 || i === 9 ? 0.12 : 0.5 }));
    m.scale.setScalar(0.13); m.position.set(x, 0.22 + 0.09, z); m.castShadow = true; X.g.add(m); X.tag(m, `Моос ${i + 1} — ${n}: дарж зурна`, () => { X.setParam("tool", "m" + (i + 1)); doTest("hard"); });
    const t = K.text(String(i + 1), { h: 0.13, color: "#fff7ed" }); t.rotation.x = -Math.PI / 2; t.position.set(x, 0.225, z + 0.2); X.g.add(t); });
  mkTool(X, K, "coin", -5.2, 0, 0.55, 0, "Зэс зоос (≈ 3.5) — дарж зурна", () => { X.setParam("tool", "cu"); doTest("hard"); });
  mkTool(X, K, "nail", -4.15, 0, 0.55, 0.3, "Ган хадаас (≈ 5.5) — дарж зурна", () => { X.setParam("tool", "steel"); doTest("hard"); });
  mkTool(X, K, "glass", -4.6, 0, 1.55, 0.1, "Шилэн хавтан (≈ 5.5) — дарж зурна", () => { X.setParam("tool", "glass"); doTest("hard"); });
  mkTool(X, K, "plate", -2.7, 0, 1.55, -0.1, "Зураасны хавтан (паалангүй шаазан, ≈ 6.5) — дарж зурна", () => doTest("streak"));
  const sMat = K.own("#ffffff", { r: 0.9 }), smark = X.add(new T.Mesh(K.boxGeo(), sMat), -2.7, 0.07, 1.55, -0.1); smark.scale.set(0.5, 0.004, 0.06); smark.visible = false;
  const ham = mkTool(X, K, "hammer", -2.2, 0, -1.7, 0.5, "Геологийн алх — дарж хагалана", () => doTest("cleave"));
  const lens = mkTool(X, K, "lens", 1.9, 0, 1.15, -0.4, "Луп ×10 — дарж ажиглана", () => doTest("lens"));
  const drp = mkTool(X, K, "dropper", 2.5, 0, -0.75, 0, "HCl 10 %-ийн дусаагуур — дарж дусаана", () => doTest(P.test === "acidp" ? "acidp" : "acid"));
  const dl = K.text("HCl 10 %", { h: 0.12, color: "#111827", bg: "#fef3c7" }); dl.position.set(0, 0.32, 0.225); drp.add(dl);
  const mgt = mkTool(X, K, "magnet", 3.3, 0, 1.25, 0.6, "Соронз — дарж ойртуулна", () => doTest("mag"));
  const bal = X.add(new T.Group(), 4.1, 0, -1.25); bal.add(X.rbox(1.6, 0.3, 1.45, 0.08, "#e5e7eb", { r: 0.4 }));
  const pan = X.cyl(0.46, 0.46, 0.04, "#cbd5e1", { m: 0.8, r: 0.25 }); pan.position.set(0, 0.3, -0.12); bal.add(pan);
  const rod = X.cyl(0.03, 0.03, 2.0, "#94a3b8", { m: 0.8 }); rod.position.set(0.62, 0.3, -0.55); bal.add(rod);
  const arm = X.cyl(0.025, 0.025, 1.0, "#94a3b8", { m: 0.8 }); arm.rotation.z = -Math.PI / 2; arm.position.set(0.62, 2.25, -0.55); bal.add(arm);
  X.tag(bal, "Электрон жин (0.01 г) — дарж гидростатик жинлэлт хийнэ", () => doTest("dens"));
  const bk = X.vessel("beaker", { r: 0.5, h: 1.1, level: 0.68, color: "#9fd3ff", op: 0.5 }); X.add(bk.g, 5.72, 0, -1.8); X.tag(bk.glass, "Устай аяга (20 °C, ρ = 0.998 г/см³)");
  const scr = lcd(X, 0.95, 0.28, [4.1, 0.34, -0.48], { rx: -0.9, px: 360 }); scr.set(["0.00 г"]);
  const thread = K.rod(0.006, "#e5e7eb"); X.g.add(thread); thread.visible = false;
  const frags = [0, 1, 2].map((q) => { const m = new T.Mesh(habGeo(K, "blk"), X.mat("#ffffff")); m.castShadow = true; m.visible = false; m.position.set(0.85 + q * 0.32, 0.1, 0.05 + q * 0.3); X.g.add(m); return m; });
  const powder = X.add(X.cyl(0.0, 0.12, 0.05, "#f5f5f4", { r: 1 }), -0.75, 0.08, 0.75); powder.visible = false;
  const fz = G.parts(SM ? 40 : 80, { size: 0.045, color: "#e0f2fe" }); let fzT = 0, fzOn = false, fzAt = [0, 0, 0];
  const lbl = K.label("", [0, 1.55, 0.3], { cls: "hot" });
  const brd = K.board({ w: 7.6, h: 3.3, at: [0, 0, -3.05], y: 1.0, px: 1200, title: "Тодорхойлох түлхүүр", draw: drawBoard });
  /* ---------- дээж сонгох, сорил ---------- */
  let sc = 0.8;
  function show(i) {
    const m = mOf(i); sc = HSC(m.hab); smesh.geometry = habGeo(K, m.hab); smesh.material = matOf(m); const bb = smesh.geometry.boundingBox;
    smesh.scale.setScalar(sc); smesh.position.y = -bb.min.y * sc; spec.rotation.set(0, 0.6, 0);
    minis.forEach((q, j) => { const mm = mOf(j), s2 = HSC(mm.hab) * 0.42; q.geometry = habGeo(K, mm.hab); q.material = matOf(mm); q.scale.setScalar(s2); q.position.y = 0.12 - q.geometry.boundingBox.min.y * s2;
      q.visible = j !== i; });
    frags.forEach((f) => (f.visible = false)); powder.visible = false; smark.visible = false; fzOn = false; for (let k = 0; k < fz.n; k++) fz.hide(k); fz.flush();
    const o = st.obs[i]; if (o.sk) showStreak(o.sk); if (o.cl >= 0) showFrags(m); lbl.set(`Дээж ${LETT[i]}`); brd.dirty();
  }
  function select(i) { K.settle(); st.cur = clamp(i | 0, 0, 4); show(st.cur); }
  const topY = () => spec.position.y + smesh.position.y + smesh.geometry.boundingBox.max.y * sc;
  function showStreak(sk) { smark.visible = true; if (sk === "no") { sMat.color.copy(X.col("#a8a29e")); smark.scale.set(0.42, 0.004, 0.012); } else { sMat.color.copy(X.col(SKC[sk]));
    smark.scale.set(0.5, 0.004, 0.07); } }
  function showFrags(m) {
    const g = { 4: "cube", 5: "rhomb", 1: "sheet", 2: "blk", 3: "blk60", 6: "octa", 7: "rhdod" }[m.cl] || "mass", s = g === "mass" ? 0.13 : g === "sheet" || g.startsWith("blk") ? 0.75 : 0.3;
    frags.forEach((f, q) => { f.geometry = habGeo(K, g); f.material = matOf(m); f.scale.setScalar(s * (1 - q * 0.15)); f.position.y = 0.09 - f.geometry.boundingBox.min.y * s * (1 - q * 0.15);
      f.rotation.y = q * 1.3; f.visible = true; });
  }
  const kf = (o, pts, d, done) => kfr(K, o, pts, d, done);
  const home = (o) => [o.position.x, o.position.y, o.position.z];
  function animate(k, m, rr) {
    const S0 = [0, 0.08, 0.3, 1], tp = topY();
    if (k === "lens") { const h = home(lens); kf(lens, [h, [0.2, tp + 0.55, 0.45], [0.2, tp + 0.55, 0.45], [0.2, tp + 0.55, 0.45], h], 1.8); }
    else if (k === "hard") kf(spec, [S0, [-0.2, 0.2, 0.3, 1], [0.2, 0.2, 0.3, 1], [-0.2, 0.2, 0.3, 1], S0], 1.0);
    else if (k === "streak") kf(spec, [S0, [-2.4, 0.4, 1.55, 0.6], [-2.95, 0.2, 1.55, 0.6], [-2.4, 0.2, 1.55, 0.6], [-2.95, 0.2, 1.55, 0.6], S0], 1.8, null);
    else if (k === "dens") { kf(spec, [S0, [4.1, 0.75, -1.37, 0.55], [4.1, 0.36, -1.37, 0.55], [4.1, 0.36, -1.37, 0.55], [5.72, 1.3, -1.8, 0.5], [5.72, 0.3, -1.8, 0.5], [5.72, 0.3, -1.8, 0.5], S0], 3.2,
      () => { thread.visible = false; }); thread.visible = true; }
    else if (k === "acid" || k === "acidp") { const h = home(drp), x = k === "acidp" ? -0.75 : 0, z = k === "acidp" ? 0.75 : 0.3, y = k === "acidp" ? 0.15 : tp;
      if (k === "acidp") powder.visible = true;
      kf(drp, [h, [x, y + 0.9, z], [x, y + 0.9, z], h], 1.6, null); K.tween(0.55, () => {}, () => X.drop([x, y + 0.85, z], y, "#fef9c3", () => { if (rr.fizz) { fzOn = true; fzT = 2.6; fzAt = [x, y, z]; } }), "drp-d"); }
    else if (k === "mag") { const h = home(mgt); kf(mgt, [h, [0.75, 0.15, 0.55], [0.75, 0.15, 0.55], h], 1.6); if (m.mg) kf(spec, [S0, [0.22, 0.08, 0.38, 1], [0.22, 0.08, 0.38, 1], S0], 1.6); }
    else if (k === "cleave") { const h = home(ham); kf(ham, [h, [0.7, 1.1, 0.4], [0.5, 0.45, 0.35], h], 0.9); }
  }
  function doTest(k) {
    k = oneOf(k, TKS, "lens"); const i = st.cur, m = mOf(i), o = st.obs[i]; K.settle();
    const R = rx(hash(st.seed, 9, i, o.n)); let res = "", inf = "", rr = {};
    if (k === "lens") { o.lu = m.lu === "met" || m.lu === "sub" ? 2 : 1; o.lk = m.lu; res = `${LUN[m.lu]} гялбаа; ${m.cn}; ${m.sp}`; inf = o.lu === 2 ? "металл гялбаатай" : "металл бус"; X.step(0); }
    else if (k === "hard") { const t = HTB[P.tool] || HTB.glass, d = t[2] - m.h;
      if (d > 0.3) { o.hhi = Math.min(o.hhi, t[2]); res = `${t[1]} дээжийг зурав`; inf = `H < ${nf(t[2], 1)}`; }
      else if (d < -0.3) { o.hlo = Math.max(o.hlo, t[2]); res = `${t[1]} зураас үлдээсэнгүй — дээж багажийг зурна`; inf = `H > ${nf(t[2], 1)}`; }
      else { o.hlo = Math.max(o.hlo, t[2] - 0.5); o.hhi = Math.min(o.hhi, t[2] + 0.5); res = `${t[1]} ба дээж бие биенээ сул зурна`; inf = `H ≈ ${nf(t[2], 1)}`; }
      if (o.hlo > o.hhi) o.hlo = o.hhi; X.step(1); }
    else if (k === "streak") { o.sk = m.sk; res = m.sk === "no" ? "Хавтан дээр зураас үлдсэнгүй, харин хавтан зурагдав" : `Зураасны өнгө: ${SKN[m.sk]}`; inf = m.sk === "no" ? "H > 6.5" : SKN[m.sk];
      showStreak(m.sk); X.step(2); }
    else if (k === "dens") { const ma = st.mass[i] + (R() - 0.5) * 0.02, V = st.mass[i] / m.sg, mw = st.mass[i] - V * 0.998 + (R() - 0.5) * 0.02; o.ma = +ma.toFixed(2); o.mw = +mw.toFixed(2);
      const sg = sgOf(o); res = `Агаарт ${nf(o.ma, 2)} г, усанд ${nf(o.mw, 2)} г → ρ = ${nf(o.ma, 2)} / (${nf(o.ma, 2)} − ${nf(o.mw, 2)}) = ${nf(sg, 2)} г/см³${m.k === "hal" ? " (усанд уусч эхэлсэн!)" : ""}`;
      inf = `ρ ≈ ${nf(sg, 2)}`; X.step(3); K.tween(0.4, () => {}, () => scr.set([nf(o.ma, 2) + " г"]), "scr1"); K.tween(2.1, () => {}, () => scr.set([nf(o.mw, 2) + " г (усанд)"]), "scr2"); }
    else if (k === "acid") { o.ac = m.ac === 1 ? 1 : 0; rr.fizz = m.ac === 1; res = m.ac === 1 ? "Хүчтэй буцалж, CO₂-ийн бөмбөлөг ялгарав" : m.ac === 2 ? "Гадаргуу дээр бараг урвалгүй" : "Урвалгүй";
      inf = m.ac === 1 ? "карбонат (хүчтэй)" : "гадаргуу урвалгүй"; X.step(3); }
    else if (k === "acidp") { o.ap = m.ac > 0 ? 1 : 0; rr.fizz = m.ac > 0; res = m.ac > 0 ? "Нунтаг бөмбөлөгтэй буцлав" : "Нунтаг урвалгүй"; inf = m.ac > 0 ? "карбонат" : "карбонат биш"; X.step(3); }
    else if (k === "mag") { o.mg = m.mg > 0 ? 1 : 0; res = m.mg ? "Соронзонд хүчтэй татагдав" : "Соронзонд татагдсангүй"; inf = m.mg ? "соронзон" : "соронзон биш"; X.step(3); }
    else if (k === "cleave") { o.cl = m.cl; res = `Хагаралт: ${CLN[m.cl]}`; inf = CLS3[m.cl]; showFrags(m); X.step(2); }
    o.n++; if (!o.u.includes(k)) o.u.push(k); st.tests++;
    const cs = cands(o); X.row([LETT[i], TNM[k], res, `${inf} · тохирох ${cs.length}`]); X.plot(i, o.n, cs.length); lbl.set(`${LETT[i]}: ${inf}`);
    animate(k, m, rr); brd.dirty();
  }
  function ident() {
    const i = st.cur, a = P.ans; if (!MBY[a]) { X.note("«Хариу»-гаас эрдсийн нэрийг сонгоно уу", true); return; }
    if (st.ans[i] === st.set[i]) { X.note(`Дээж ${LETT[i]} аль хэдийн зөв тодорхойлогдсон`); return; }
    st.ans[i] = a; st.tries[i]++; const okk = a === st.set[i];
    X.row([LETT[i], "Тодорхойлох", MBY[a].n, okk ? `зөв (${st.tries[i]} дэх оролдлого)` : "буруу — дахин шалгана уу"]); X.note(okk ? `✓ Дээж ${LETT[i]} — ${MBY[a].n}` : `✗ Дээж ${LETT[i]} ${MBY[a].n} биш`, !okk);
    X.step(4); brd.dirty();
  }
  function drawBoard(c, W, H) {
    const i = st.cur, o = st.obs[i] || blank(), cs = cands(o), nx = suggest(o, cs), sg = sgOf(o);
    boardHead(c, W, `Дээж ${LETT[i]} — тодорхойлох түлхүүр`, `Тохирох эрдэс: ${cs.length}`);
    const rows = [["1. Гялбаа", o.lu ? LUN[o.lk] : ""], ["2. Хатуулаг", o.hlo > 1 || o.hhi < 10 ? `${nf(o.hlo, 1)} … ${nf(o.hhi, 1)}` : ""], ["3. Зураас", o.sk ? SKN[o.sk] : ""],
      ["4. Хагарал", o.cl >= 0 ? CLS3[o.cl] : ""], ["5. Нягт, г/см³", sg === sg ? nf(sg, 2) : ""], ["6. HCl", o.ac >= 0 ? (o.ac ? "буцална" : "урвалгүй") : ""],
      ["7. HCl (нунтаг)", o.ap >= 0 ? (o.ap ? "буцална" : "урвалгүй") : ""], ["8. Соронз", o.mg >= 0 ? (o.mg ? "татагдана" : "татагдахгүй") : ""]];
    rows.forEach(([a, b], q) => { const y = 84 + q * 46; c.fillStyle = q % 2 ? "#f8fafc" : "#eef2f7"; c.fillRect(14, y - 21, 600, 42);
      ctext(c, a, 26, y, { s: 23, c: "#334155" }); ctext(c, b || "—", 250, y, { s: 23, c: b ? "#0f172a" : "#94a3b8", w: b ? 800 : 600, max: 355 }); });
    ctext(c, "Тохирох эрдсүүд", 640, 84, { s: 24, c: "#1e3a8a" });
    const show = cs.slice(0, 12); show.forEach((m, q) => { const x = 640 + (q % 2) * 275, y = 126 + Math.floor(q / 2) * 40; c.fillStyle = cs.length === 1 ? "#dcfce7" : "#e0e7ff"; c.fillRect(x - 6, y - 17, 262, 34);
      ctext(c, m.n, x, y, { s: 22, c: "#0f172a", max: 250 }); });
    if (cs.length > 12) ctext(c, `… бас ${cs.length - 12}`, 640, 126 + 6 * 40, { s: 21, c: "#64748b" });
    if (!cs.length) ctext(c, "Тохирох эрдэс алга — хэмжилтээ давтана уу", 640, 130, { s: 22, c: "#b91c1c", max: 540 });
    ctext(c, nx ? `Дараагийн сорил: ${TNM[nx]}` : cs.length === 1 ? `Түлхүүрийн хариу: ${cs[0].n}` : "", 640, H - 96, { s: 22, c: "#065f46", max: 545 });
    c.fillStyle = "#0f172a"; c.fillRect(0, H - 56, W, 56);
    LETT.forEach((l, q) => { const a = st.ans[q], okk = a && a === st.set[q], x = 18 + q * (W - 36) / 5; ctext(c, `${l}: ${a ? (okk ? "✓ " : "✗ ") + MBY[a].n : "?"}`, x, H - 28,
      { s: 21, c: q === i ? "#fde047" : okk ? "#86efac" : a ? "#fca5a5" : "#cbd5e1", max: (W - 36) / 5 - 10 }); });
  }
  function score() {
    const pts = st.set.map((k, i) => (st.ans[i] === k ? (st.tries[i] <= 1 ? 10 : 6) : 0)), p1 = pts.reduce((a, b) => a + b, 0);
    const dOk = st.obs.filter((o, i) => Math.abs(sgOf(o) - mOf(i).sg) <= 0.12).length, hOk = st.obs.filter((o) => o.hhi - o.hlo <= 2 && (o.hlo > 1 || o.hhi < 10)).length;
    const types = new Set(st.obs.flatMap((o) => o.u)).size, done = st.ans.filter(Boolean).length, avg = done ? st.obs.reduce((s, o, i) => s + (st.ans[i] ? o.n : 0), 0) / done : NaN;
    const c2 = dOk >= 3, c3 = hOk >= 3, c4 = types >= 6, c5 = done >= 3 && avg <= 6, sc0 = p1 + (c2 ? 15 : 0) + (c3 ? 15 : 0) + (c4 ? 10 : 0) + (c5 ? 10 : 0);
    const tb = st.set.map((k, i) => { const m = MBY[k], o = st.obs[i], a = st.ans[i], sg = sgOf(o);
      return `<br>${LETT[i]}: ${a ? esc(MBY[a]?.n || "") : "—"} ${a ? ok(a === k) : ""}${a ? ` (жинхэнэ: ${esc(m.n)}, H ${nf(m.h, 1)}, ρ ${nf(m.sg,
        2)})` : ""} · хэмжсэн ρ ${nf(sg, 2)}, H ${nf(o.hlo, 1)}–${nf(o.hhi, 1)}, ${o.n} сорил`; }).join("");
    X.result(`<b>Дүгнэлт — ${sc0}/100</b><br>${ok(p1 >= 30)} Зөв тодорхойлсон: ${pts.filter((v) => v > 0).length}/5 (эхний оролдлогоор 10, дахин 6 оноо) — ${p1}/50<br>` +
      `${ok(c2)} Нягтыг лавлах утгаас ±0.12 г/см³-ийн дотор хэмжсэн: ${dOk} дээж (≥ 3, 15)<br>${ok(c3)} Хатуулгийн мужийг ≤ 2 нэгж болтол нарийсгасан: ${hOk} дээж (≥ 3, 15)<br>` +
      `${ok(c4)} ${types} төрлийн сорил ашигласан (≥ 6, 10)<br>${ok(c5)} Нэг дээжинд дунджаар ${nf(avg, 1)} сорил (≤ 6 — түлхүүрийг үр ашигтай ашигласан, 10)${tb}`);
    X.step(5);
  }
  const L0 = () => LETT[st.cur];
  return {
    title: "Эрдэс тодорхойлох түлхүүр: гялбаа, хатуулаг, зураас, хагарал, нягт, HCl, соронз",
    goal: "Үл мэдэгдэх 5 эрдсийн <b>физик шинж</b>-ийг багажаар хэмжиж (Моосын хатуулаг, зураасны өнгө, гялбаа, хагаралт, гидростатик жинлэлтээр нягт, давсны хүчилд урвал, соронзон чанар), " +
      "<b>тодорхойлох түлхүүр</b>-ээр тохирох эрдсийг шүүж, эрдэс бүрийг хамгийн цөөн сорилоор таних.",
    kit: ["Үл мэдэгдэх 5 эрдэс (A–E)", "Луп ×10", "Моосын иж бүрдэл (1–10), хумс, зэс зоос, ган хадаас, шил", "Зураасны хавтан (паалангүй шаазан)", "Электрон жин 0.01 г, устай аяга, утас",
      "HCl 10 %-ийн дусаагуур", "Соронз", "Геологийн алх"],
    theory: "<b>Моосын шкал</b> (харьцангуй): 1 тальк · 2 гипс · 3 кальцит · 4 флюорит · 5 апатит · 6 ортоклаз · 7 кварц · 8 топаз · 9 корунд · 10 алмаз. Хумс ≈ 2.5, зэс зоос ≈ 3.5, " +
      "ган хадаас ба шил ≈ 5.5, шаазан ≈ 6.5. Хатуу нь зөөлнийгөө зурна.<br><b>Зураас</b> — нунтгийн өнгө (эрдсийн өнгөөс тогтвортой; гематит саарал ч зураас нь улаан хүрэн). H > 6.5 эрдэс хавтанг өөрөө зурна.<br>" +
      "<b>Гялбаа</b>: металл (пирит, галенит), шилэн (кварц), сувдан (мусковит), давирхайн (сфалерит), бүдэг (каолинит). <b>Хагарал</b> — тодорхой хавтгайгаар хуваагдах (тоо, өнцөг), " +
      "<b>хугарал</b> — жигд бус (кварцын хясаан хугарал).<br><b>Нягт</b> (Архимед): ρ = m<sub>агаар</sub> / (m<sub>агаар</sub> − m<sub>ус</sub>) · ρ<sub>ус</sub>.<br>" +
      "<b>HCl</b>: CaCO₃ + 2HCl → CaCl₂ + H₂O + CO₂↑ — кальцит хүчтэй буцална, доломит зөвхөн нунтаглахад. Магнетит соронзонд татагдана. Лавлах утга — эрдэс судлалын сурах бичгийн дундаж.",
    safety: "HCl 10 % нүд, арьсыг түлнэ — хамгаалалтын шил, бээлий; дусаасны дараа дээжийг усаар зайлна. Шилэн хавтанг ширээн дээр тавьж зурна (гарт барихгүй). " +
      "Эрдсийг амсаж, үнэрлэхгүй; галенит (хар тугалга)-тай ажилласны дараа гараа угаана. Алхаар хагалахдаа нүдний шил зүүж, хэлтэрхий үсрэх чиглэлд хүнгүй байлга.",
    steps: ["Тавиураас дээж (A–E) сонгож, лупээр гялбаа, хэлбэр, өнгийг ажиглана.", "Моосын иж бүрдэл, хумс, зоос, хадаас, шилээр зурж хатуулгийн мужийг нарийсгана.",
      "Зураасны хавтан ба алхаар зураасны өнгө, хагаралтыг тодорхойлно.", "Гидростатик жинлэлтээр нягтыг хэмжиж, HCl ба соронзоор шалгана.",
      "Түлхүүрийн үлдсэн эрдсээс хариугаа сонгож «Тодорхойлох» — 5 дээжийг бүгдийг.", "«Дүгнэлт» — оноо, лавлах утгатай харьцуулалт."],
    params: [
      { k: "smp", n: "Дээж", opts: LETT.map((l, i) => [i, "Дээж " + l]), v: 0 },
      { k: "test", n: "Сорил", opts: TESTS, v: "lens" },
      { k: "tool", n: "Хатуулгийн багаж", opts: HT.map((q) => [q[0], q[0].startsWith("m") ? q[1] : `${q[1]} (${nf(q[2], 1)})`]), v: "glass" },
      { k: "ans", n: "Хариу", opts: [["none", "— эрдэс сонгох —"]].concat(MINS.map((m) => [m.k, m.n])), v: "none" },
    ],
    actions: [{ k: "run", n: "Сорил хийх", icon: "search", pri: true }, { k: "id", n: "Тодорхойлох", icon: "tag" }, { k: "new", n: "Шинэ дээжүүд", icon: "shuffle" },
      { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Сорилын дугаар", y: "Тохирох эрдсийн тоо", type: "both", series: LETT.map((l, i) => ({ n: "Дээж " + l, c: KIT.PAL[i] })) },
    cols: ["Дээж", "Сорил", "Ажиглалт", "Түлхүүрийн дүгнэлт"],
    view: K.view({ w: SM ? 11 : 13.5, h: 7.4, target: [0, SM ? 1.9 : 1.3, 0.1], dir: [0, 0.95, 1] }),
    reset() { st.seed = seed0(); newSet(); X.clearRows(); X.result(null); X.plotClear(); X.setParam("smp", 0); select(0); scr.set(["0.00 г"]); },
    onParam(k, v) { if (k === "smp") select(+v); else if (k === "test") X.note("Сорил: " + (TNM[v] || "")); else if (k === "tool") lbl.set("Багаж: " + (HTB[v]?.[1] || "")); },
    onAction(k) {
      if (k === "run") doTest(P.test);
      else if (k === "id") ident();
      else if (k === "new") { st.seed = seed0(); newSet(); X.clearRows(); X.plotClear(); X.result(null); X.setParam("smp", 0); select(0); X.note("Шинэ 5 дээж (seed) авлаа"); }
      else if (k === "chk") score();
    },
    tick(dt, t) {
      dt = clamp(dt, 0, 0.05); if (!K.moving) spec.rotation.y += dt * 0.25;
      if (thread.visible) { const p = spec.position; K.seg(thread, [5.72, 2.25, -1.8], [p.x, p.y + 0.35, p.z], 0.006); thread.visible = p.x > 5; }
      if (fzOn) { fzT -= dt; const n = fz.n; for (let q = 0; q < n; q++) { const a = ((t * 0.9 + q / n) % 1), h = hash(q, 3) / 4294967296, r = 0.05 + 0.25 * h;
        fz.set(q, fzAt[0] + Math.cos(q * 2.4) * r, fzAt[1] + a * 0.55, fzAt[2] + Math.sin(q * 2.4) * r); } if (fzT <= 0) { fzOn = false; for (let q = 0; q < n; q++) fz.hide(q); } fz.flush(); }
    },
    read: () => { const o = st.obs[st.cur] || blank(), cs = cands(o), sg = sgOf(o), nOk = st.set.filter((k, i) => st.ans[i] === k).length;
      return [["Дээж", L0()], ["Хийсэн сорил", String(o.n)], ["Тохирох эрдэс", String(cs.length)], ["Хатуулаг (Моос)", `${nf(o.hlo, 1)} … ${nf(o.hhi, 1)}`],
        ["Нягт", nf(sg, 2), "г/см³"], ["Зөв тодорхойлсон", `${nOk}/5`]]; },
    busy: () => false,
    snap: () => pack({ seed: st.seed, cur: st.cur, tests: st.tests, ans: st.ans, tries: st.tries,
      obs: st.obs.map((o) => [o.lu, o.lk, o.hlo, o.hhi, o.sk, o.cl, o.ma, o.mw, o.ac, o.ap, o.mg, o.n, o.u.join(",")]) }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed) && s.seed !== st.seed) { st.seed = s.seed; newSet(); }
      const ob = arr(s.obs, 5); st.obs = st.set.map((_, i) => { const r = Array.isArray(ob[i]) ? ob[i] : [], o = blank();
        o.lu = oneOf(r[0], [0, 1, 2], 0); o.lk = oneOf(r[1], Object.keys(LUN), ""); o.hlo = num(r[2], 1, 10, 1); o.hhi = num(r[3], 1, 10, 10); o.sk = oneOf(r[4], Object.keys(SKN), "");
        o.cl = Math.round(num(r[5], -1, 8, -1)); o.ma = num(r[6], 0, 1000, 0); o.mw = num(r[7], 0, 1000, 0); o.ac = oneOf(r[8], [-1, 0, 1], -1); o.ap = oneOf(r[9], [-1, 0, 1], -1);
        o.mg = oneOf(r[10], [-1, 0, 1], -1); o.n = Math.round(num(r[11], 0, 1e4, 0)); o.u = typeof r[12] === "string" ? r[12].split(",").filter((q) => TKS.includes(q)).slice(0, 8) : []; return o; });
      const an = arr(s.ans, 5), tr = arr(s.tries, 5); st.ans = st.set.map((_, i) => (MBY[an[i]] ? an[i] : "")); st.tries = st.set.map((_, i) => Math.round(num(tr[i], 0, 1e3, 0)));
      st.tests = Math.round(num(s.tests, 0, 1e6, 0)); select(Math.round(num(s.cur, 0, 4, 0))); K.settle(); scr.set(["0.00 г"]);
    },
    dispose() { RS.dispose(); },
  };
};

/* ======================= чулуулгийн гарын дээж (ширхэглэл — канвас; нягт — сурах бичгийн дундаж, хөөсөн чулуу ба шлак — эзэлхүүний нягт) ======================= */
const KF = "#e0a089", QZ = "#cdcac4", PL = "#eeebe3", BT = "#1c1915", HB = "#1f2420", PX = "#2b3328", OL = "#77882f", MU = "#d8d0b2";
const PEB = [["#e8e4dc", 0.3], ["#5d5f62", 0.25], ["#c98a6a", 0.25], ["#2d2f31", 0.2]];
// n, c (ig | sed | met), sp (ширхэглэл), sg, grn (ширхэг, мм; 0 — шил), tx, min, ac (HCl), fo (фолиац), lay (давхарлал), hg (шил зурна), si (хайлмалын төрөл)
const ROCK = {
  granite: { n: "Гранит", c: "ig", sp: { t: "phan", base: "#cdbfb5", g: 9, cols: [[KF, 0.33, "lath"], [QZ, 0.3, "blob"], [PL, 0.25, "lath"], [BT, 0.12, "flake"]], r: 0.7 }, sg: 2.65, grn: 5,
    tx: "бүдүүн ширхэгт (фанерит), талст нүдээр харагдана", min: "кварц ≈ 30 %, калийн хээрийн жонш, плагиоклаз, биотит", hg: 1, si: "fel" },
  diorite: { n: "Диорит", c: "ig", sp: { t: "phan", base: "#9b9b98", g: 7, cols: [[PL, 0.55, "lath"], [HB, 0.38, "prism"], [BT, 0.07, "flake"]] }, sg: 2.85, grn: 3,
    tx: "дунд-бүдүүн ширхэгт, «давс-перец» өнгө", min: "плагиоклаз, хорнбленд, бага биотит", hg: 1, si: "int" },
  gabbro: { n: "Габбро", c: "ig", sp: { t: "phan", base: "#3a3d3a", g: 7, cols: [["#7d817e", 0.5, "lath"], [PX, 0.42, "blob"], [OL, 0.08, "blob"]] }, sg: 3.0, grn: 4,
    tx: "бүдүүн ширхэгт, бараан", min: "Ca-плагиоклаз, пироксен, оливин", hg: 1, si: "maf" },
  peridot: { n: "Перидотит", c: "ig", sp: { t: "phan", base: "#5d6b2a", g: 5, cols: [[OL, 0.85, "blob"], [PX, 0.15, "blob"]] }, sg: 3.3, grn: 3, tx: "бүдүүн ширхэгт, чидун ногоон",
    min: "оливин > 40 %, пироксен", hg: 1, si: "maf" },
  pegm: { n: "Пегматит", c: "ig", sp: { t: "phan", base: "#ddc9bd", g: 24, cols: [[KF, 0.5, "lath"], [QZ, 0.34, "blob"], [MU, 0.16, "flake"]], r: 0.65 }, sg: 2.6, grn: 40,
    tx: "маш бүдүүн ширхэгт (талст > 3 см)", min: "калийн хээрийн жонш, кварц, мусковит", hg: 1, si: "fel" },
  rhyol: { n: "Риолит", c: "ig", sp: { t: "porph", base: "#d6b3a4", cols: [["#d6b3a4", 0.7], ["#c49c8c", 0.3]], ph: [[QZ, 0.6, "blob"], [KF, 0.4, "lath"]], phN: 40, phG: 4 }, sg: 2.5,
    grn: 0.1, tx: "нарийн ширхэгт (афанит), цөөн жижиг талст", min: "кварц, калийн хээрийн жонш (бичил талст)", hg: 1, si: "fel" },
  andes: { n: "Андезит", c: "ig", sp: { t: "porph", base: "#7c7e80", cols: [["#7c7e80", 0.7], ["#6b6d70", 0.3]], ph: [[PL, 0.7, "lath"], [HB, 0.3, "prism"]], phN: 90, phG: 5 },
    sg: 2.65, grn: 0.1, tx: "порфир — нарийн үндсэн массад плагиоклазын талст", min: "плагиоклаз, хорнбленд, пироксен", hg: 1, si: "int" },
  basalt: { n: "Базальт", c: "ig", sp: { t: "aph", base: "#2f3133", cols: [["#2f3133", 0.7], ["#3c3e40", 0.3]], ph: [[OL, 1, "blob"]], phN: 25, phG: 3 }, sg: 2.95, grn: 0.05,
    tx: "нарийн ширхэгт, бараан, жигд", min: "плагиоклаз, пироксен (бичил), оливин", hg: 1, si: "maf" },
  obsid: { n: "Обсидиан", c: "ig", sp: { t: "glass", base: "#0d0d10", r: 0.04, cc: 1, ccr: 0.04, bs: 0.002 }, sg: 2.4, grn: 0, tx: "шилэн (талстгүй), хясаан хугарал",
    min: "галт уулын шил (SiO₂ ≈ 70–75 %)", hg: 1, si: "fel" },
  pumice: { n: "Хөөсөн чулуу (пемза)", c: "ig", sp: { t: "pum", base: "#d9d5ca", cols: [["#d9d5ca", 0.7], ["#c9c4b8", 0.3]], r: 0.97, bs: 0.03 }, sg: 0.6, grn: 0,
    tx: "олон жижиг цэврүүтэй, маш хөнгөн (усанд хөвнө)", min: "хийн бөмбөлөгт галт уулын шил", hg: 1, si: "fel" },
  scoria: { n: "Шлак (скориа)", c: "ig", sp: { t: "ves", base: "#4b2a22", cols: [["#4b2a22", 0.6], ["#3a201a", 0.4]], ves: 260, vr: 6, r: 0.95, bs: 0.035 }, sg: 1.8, grn: 0.05,
    tx: "том цэврүүтэй, улаан хар", min: "базальтын шил, пироксен", hg: 1, si: "maf" },
  sandst: { n: "Элсэн чулуу", c: "sed", sp: { t: "sand", base: "#c8a878", g: 3.2, bed: 1, cols: [["#d8bc8c", 0.5], ["#c49c64", 0.3], ["#e8dcc4", 0.2]], r: 0.95 }, sg: 2.3, grn: 0.4,
    tx: "элсний ширхэг (0.06–2 мм) цементээр барьцалдсан", min: "кварцын элс, хээрийн жонш, цемент", hg: 1, lay: 1, si: "fel" },
  congl: { n: "Конгломерат", c: "sed", sp: { t: "cong", base: "#b59a74", pg: 14, n: 70, cols: PEB }, sg: 2.5, grn: 15, tx: "бөөрөнхий хайрга (> 2 мм) элсэн дүүргэгчтэй",
    min: "кварц, янз бүрийн чулуулгийн хайрга", hg: 1, lay: 1, si: "fel" },
  brecc: { n: "Брекчи", c: "sed", sp: { t: "brec", base: "#9c8a74", pg: 14, n: 70, cols: PEB }, sg: 2.6, grn: 15, tx: "ирмэгтэй (өнцөгт) хэлтэрхий цементэд", min: "өнцөгт хэлтэрхий, цемент", hg: 1,
    si: "fel" },
  shale: { n: "Аргиллит", c: "sed", sp: { t: "lam", base: "#4d4f52", cols: [["#4d4f52", 1], ["#5c5e61", 1], ["#3f4144", 1]], th: [2, 5] }, sg: 2.4, grn: 0.002,
    tx: "маш нарийн (шавар < 0.004 мм), нимгэн давхаргатай", min: "шаврын эрдэс, кварцын тоос", lay: 1, si: "fel" },
  silt: { n: "Алевролит", c: "sed", sp: { t: "lam", base: "#8a7f70", cols: [["#8a7f70", 1], ["#9a8f80", 1], ["#7c7264", 1]], th: [3, 8] }, sg: 2.5, grn: 0.03,
    tx: "нарийн (тоосонцор 0.004–0.06 мм), давхаргатай", min: "кварцын тоосонцор, шавар", lay: 1, si: "fel" },
  limest: { n: "Шохойн чулуу", c: "sed", sp: { t: "foss", base: "#bdb8ab", cols: [["#bdb8ab", 0.7], ["#cbc6b9", 0.3]], n: 46 }, sg: 2.6, grn: 0.05,
    tx: "нарийн ширхэгт, хясааны чулуужсан үлдэгдэлтэй", min: "кальцит (CaCO₃), хясаа", ac: 1, lay: 1, si: "carb" },
  coal: { n: "Нүүрс", c: "sed", sp: { t: "coal", base: "#121214", r: 0.35, cc: 0.5, ccr: 0.4 }, sg: 1.35, grn: 0, tx: "хар, хөнгөн, гялгар ба бүдэг үетэй", min: "ургамлын гаралтай нүүрстөрөгч",
    lay: 1, si: "org" },
  slate: { n: "Шифер", c: "met", sp: { t: "slate", base: "#3e4550", cols: [["#3e4550", 0.6], ["#4a515c", 0.4]], r: 0.6, cc: 0.2 }, sg: 2.75, grn: 0.005,
    tx: "маш нарийн; хавтгай нимгэн хавтангаар хуваагдана (шиферлэг хуваагдал)", min: "шаврын эрдэс, бичил гялтгануур", fo: 1, si: "fel" },
  phyll: { n: "Филлит", c: "met", sp: { t: "phyl", base: "#5b6460", cols: [["#5b6460", 0.6], ["#6b746f", 0.4]], r: 0.45, cc: 0.5 }, sg: 2.75, grn: 0.05,
    tx: "торгомсог гялбаатай, долгионт фолиац", min: "серицит, хлорит, кварц", fo: 1, si: "fel" },
  schist: { n: "Талст занар (шист)", c: "met", sp: { t: "schist", base: "#77736a", cols: [["#77736a", 1]], mica: [["#d8d6cc", 0.6], ["#a9a398", 0.4]], ph: [["#7a1a22", 1, "grt"]],
    phN: 30, phG: 6, r: 0.42, cc: 0.55 }, sg: 2.85, grn: 1, tx: "гялтгануурын хуудас зэрэгцэн гялалзана (шистлэг), гранат порфиробласт", min: "мусковит, биотит, кварц, гранат",
    fo: 1, hg: 1, si: "fel" },
  gneiss: { n: "Гнейс", c: "met", sp: { t: "gneiss", base: "#9a948c", cols: [["#e6dfd5", 1], ["#2a2724", 1], ["#d9b8a6", 1], ["#3a3530", 1]], th: [4, 13] }, sg: 2.75, grn: 3,
    tx: "цайвар ба бараан эрдсийн зурвас (гнейсийн зурвасжилт)", min: "хээрийн жонш, кварц, биотит, хорнбленд", fo: 1, hg: 1, si: "fel" },
  migm: { n: "Мигматит", c: "met", sp: { t: "migm", base: "#8f877e", cols: [["#efe7dc", 1], ["#2c2825", 1], ["#e3c6b4", 1]], th: [6, 18] }, sg: 2.7, grn: 4,
    tx: "хэсэгчлэн хайлсан: цайвар (лейкосом) ба бараан (меланосом) мушгиа зурвас", min: "кварц, хээрийн жонш, биотит", fo: 1, hg: 1, si: "fel" },
  marble: { n: "Гантиг", c: "met", sp: { t: "marb", base: "#eeece6", g: 4, cols: [["#f2f0ea", 0.6, "blob"], ["#e4e1d9", 0.4, "blob"]], r: 0.4, cc: 0.4 }, sg: 2.7, grn: 1,
    tx: "элсэн чихэр мэт талстлаг, фолиацгүй", min: "кальцит (талстжсан)", ac: 1, si: "carb" },
  qtzite: { n: "Кварцит", c: "met", sp: { t: "qzt", base: "#e0cfc0", g: 3.4, cols: [["#e8d8ca", 0.5, "blob"], ["#d6bfae", 0.3, "blob"], ["#f2ebe4", 0.2, "blob"]], r: 0.45, cc: 0.35 },
    sg: 2.65, grn: 0.5, tx: "элсний ширхгүүд нийлж хайлсан мэт, маш хатуу, фолиацгүй", min: "кварц > 90 %", hg: 1, si: "fel" },
  hornf: { n: "Хорнфельс", c: "met", sp: { t: "horn", base: "#3a3836", cols: [["#3a3836", 0.6], ["#45423f", 0.4]] }, sg: 2.8, grn: 0.05,
    tx: "нарийн, нягт, хатуу, толботой (контакт хувирал), фолиацгүй", min: "кордиерит, андалузит, биотит", hg: 1, si: "fel" },
  grnsch: { n: "Ногоон занар", c: "met", sp: { t: "schist", base: "#4d6b4c", cols: [["#4d6b4c", 1]], mica: [["#8fb08a", 0.6], ["#6a8c66", 0.4]], r: 0.5, cc: 0.4 }, sg: 2.9, grn: 0.5,
    tx: "ногоон, фолиацтай", min: "хлорит, эпидот, актинолит, альбит", fo: 1, si: "maf" },
  amphib: { n: "Амфиболит", c: "met", sp: { t: "gneiss", base: "#2a2d2a", cols: [["#1f2320", 1], ["#d8d6cf", 0.6], ["#2a2e2b", 1]], th: [3, 7] }, sg: 3.0, grn: 2,
    tx: "хар-цагаан, бүдүүвтэр, сул фолиацтай", min: "хорнбленд, плагиоклаз", fo: 1, hg: 1, si: "maf" },
  blusch: { n: "Хөх занар", c: "met", sp: { t: "schist", base: "#4a5566", cols: [["#4a5566", 1]], mica: [["#7d8ca8", 0.6], ["#5b6880", 0.4]], r: 0.5, cc: 0.35 }, sg: 3.1, grn: 0.5,
    tx: "хөхөвтөр, нарийн фолиацтай (бага T, өндөр P)", min: "глаукофан, лавсонит, эпидот", fo: 1, si: "maf" },
  eclog: { n: "Эклогит", c: "met", sp: { t: "phan", base: "#3d5a3a", g: 6, cols: [["#4d6e44", 0.55, "blob"], ["#8a1f2a", 0.45, "grt"]], r: 0.5 }, sg: 3.4, grn: 3,
    tx: "ногоон суурьт улаан гранат, маш нягт", min: "гранат, омфацит (пироксен)", hg: 1, si: "maf" },
  granul: { n: "Гранулит", c: "met", sp: { t: "phan", base: "#6d6660", g: 4, cols: [["#a8a196", 0.5, "blob"], ["#3b3833", 0.3, "blob"], ["#7a2a2a", 0.2, "grt"]] }, sg: 3.0, grn: 2,
    tx: "мөхлөгт, усгүй эрдэстэй (өндөр T)", min: "пироксен, плагиоклаз, гранат", hg: 1, si: "maf" },
  serp: { n: "Серпентинит", c: "met", sp: { t: "band", base: "#3f5a3a", cols: [["#3f5a3a", 1], ["#5b7a4f", 1], ["#2c3f2a", 1]], th: [4, 12], r: 0.3, cc: 0.6 }, sg: 2.6, grn: 0.1,
    tx: "ногоон, лаавтар гялбаатай, гулгамтгай", min: "серпентин", si: "maf" },
  anthr: { n: "Антрацит", c: "met", sp: { t: "coal", base: "#16161a", r: 0.12, cc: 1, ccr: 0.1, m: 0.2 }, sg: 1.5, grn: 0, tx: "хар, хагас металл гялбаатай, хясаан хугарал",
    min: "нүүрстөрөгч > 90 %", si: "org" },
};
const RCN = { ig: "Магмын", sed: "Тунамал", met: "Хувирмал" }, RCC = { ig: "#dc2626", sed: "#ca8a04", met: "#7c3aed" };
const IGR = ["granite", "diorite", "gabbro", "peridot", "pegm", "rhyol", "andes", "basalt", "obsid", "pumice", "scoria"], SEDR = ["sandst", "congl", "brecc", "shale", "silt", "limest", "coal"];
const METR = ["slate", "phyll", "schist", "gneiss", "marble", "qtzite", "hornf"], RKS = Object.keys(ROCK);
const ROPT = IGR.concat(SEDR, METR).map((k) => [k, ROCK[k].n]);
const SEDN = { sand: "элс", mud: "шавар", grav: "хайрга", carb: "карбонатын лаг" }, MAGN = { fel: "хүчиллэг (риолит-гранитын)", int: "дунд (андезитын)", maf: "суурилаг (базальтын)" };

/* ======================= rock — чулуулгийн ангилал ба эргэлт ======================= */
M.rock = (X, K, B, G) => {
  const RS = res(), P = X.p, SM = K.small;
  const TR = [["lens", "Луп ×10 — ширхэглэл, эрдэс"], ["grain", "Ширхгийн хэмжээ (шугам)"], ["acid", "HCl 10 %"], ["glass", "Шил зурах (≈ 5.5)"], ["dens", "Нягт — жин, эзэлхүүн"],
    ["fol", "Фолиац / давхарлал"]], TRK = TR.map((q) => q[0]), TRN = Object.fromEntries(TR);
  const PR = [["erode", "Өгөршил, элэгдэл, хол зөөгдөл"], ["eroden", "Өгөршил, ойр зөөгдөл (хайрга)"], ["lith", "Булагдах, нягтрах, цементжих (литификац)"], ["meta", "Даралт, температур (хувирал)"],
    ["melt", "Хайлах"], ["coolS", "Гүнд удаан хөргөх"], ["coolF", "Гадаргад хурдан хөргөх"]], PRK = PR.map((q) => q[0]), PRN = Object.fromEntries(PR);
  const st = { seed: seed0(), set: [], cur: 0, obs: [], cls: [], nm: [], cy: null, best: { cls: 0, closed: 0, pr: 0 } };
  const rOf = (i) => ROCK[st.set[i]] || ROCK.granite;
  const blank = () => ({ u: [], n: 0, gm: NaN, rho: NaN });
  function newSet() { const R = rx(hash(st.seed, 2)), pk = (L0) => R.shuffle(L0.slice()).slice(0, 3); st.set = R.shuffle(pk(IGR).concat(pk(SEDR), pk(METR)));
    st.obs = st.set.map(blank); st.cls = st.set.map(() => ""); st.nm = st.set.map(() => ""); st.cur = 0; st.cy = null; }
  /* ---------- 3D ---------- */
  mkTool(X, K, "pad", 0, 0, 0.35, 0, "Эсгий дэвсгэр — шинжилж буй дээж");
  const work = specimen(X, K, RS, { v: 0, s: 0.48 }); work.g.position.set(0, 0.08, 0.35); X.g.add(work.g);
  X.tag(work.mesh, "Гарын дээж — дарж сонгосон сорилыг хийнэ", () => doTest(P.test));
  const sedM = X.add(X.cyl(0.05, 0.62, 0.42, "#c8a878", { r: 1, seg: 24 }), 0, 0.08, 0.35); sedM.visible = false; X.tag(sedM, "Хурдас (сул тунадас)");
  const magM = pm(X, RS, { c: "#7a1d06", r: 0.35, e: "#ff5a12", ei: 1.6 }), mag = new T.Mesh(rockGeo(K, 5), magM); mag.scale.set(0.42, 0.3, 0.42); mag.position.set(0, 0.3, 0.35);
  mag.visible = false; X.g.add(mag); X.tag(mag, "Магм (хайлмал)");
  const tray = X.add(X.rbox(3.5, 0.12, 2.5, 0.05, "#8b5a2b", { r: 0.75 }), -4.1, 0, 1.35); X.tag(tray, "Гарын дээжийн тавиур (1–9)");
  const minis = Array.from({ length: 9 }, (_, i) => { const s = specimen(X, K, RS, { v: i % 6, s: 0.2, cw: 256 }); s.g.position.set(-5.2 + (i % 3) * 1.1, 0.12, 0.6 + Math.floor(i / 3) * 0.78); X.g.add(s.g);
    X.tag(s.mesh, `Дээж ${i + 1} — дарж сонгоно`, () => { X.setParam("smp", i); select(i); });
    const t = K.text(String(i + 1), { h: 0.16, color: "#ffffff", bg: "#334155" }); t.rotation.x = -Math.PI / 2; t.position.set(-5.2 + (i % 3) * 1.1 + 0.42, 0.125, 0.85 + Math.floor(i / 3) * 0.78);
    X.g.add(t); return s; });
  const bins = ["ig", "sed", "met"].map((c, q) => { const x = -3.2 + q * 3.2, b = X.add(X.rbox(2.6, 0.14, 1.0, 0.05, "#e7e5e4", { r: 0.8 }), x, 0, -1.75);
    X.tag(b, `${RCN[c]} чулуулаг — ангилсан дээж`); const t = K.text(RCN[c], { h: 0.26, color: "#ffffff", bg: RCC[c] }); t.position.set(x, 0.32, -1.2); t.rotation.x = -0.5; X.g.add(t); return x; });
  const binS = Array.from({ length: 9 }, (_, i) => { const s = specimen(X, K, RS, { v: (i + 2) % 6, s: 0.16, cw: 256 }); s.g.visible = false; X.g.add(s.g); return s; });
  const lens = mkTool(X, K, "lens", 1.9, 0, 1.25, -0.4, "Луп ×10", () => doTest("lens"));
  const drp = mkTool(X, K, "dropper", 2.4, 0, -0.45, 0, "HCl 10 %-ийн дусаагуур", () => doTest("acid"));
  mkTool(X, K, "glass", 2.0, 0, 2.3, 0.2, "Шилэн хавтан (≈ 5.5)", () => doTest("glass"));
  const rul = rulerMesh(X, RS, 2.4, 0.34); rul.position.set(-0.15, 0.09, 1.55); X.g.add(rul); X.tag(rul, "Шугам (мм) — ширхгийн хэмжээ", () => doTest("grain"));
  const cyl = X.vessel("cyl", { r: 0.36, h: 1.7, level: 0.45, color: "#9fd3ff", op: 0.5, marks: 10 }); X.add(cyl.g, 4.0, 0, 0.2); X.tag(cyl.glass, "Хэмжээст цилиндр (эзэлхүүн) — дарж нягт хэмжинэ", () => doTest("dens"));
  const balS = mkTool(X, K, "plate", 4.0, 0, 1.6, 0, "Электрон жин", () => doTest("dens")); balS.scale.set(1.1, 3, 1.2);
  const scr = lcd(X, 0.9, 0.24, [4.0, 0.25, 2.03], { rx: -0.6, px: 340 }); scr.set(["0.0 г"]);
  const fz = G.parts(SM ? 36 : 70, { size: 0.045, color: "#e0f2fe" }); let fzT = 0, glow = 0;
  const lbl = K.label("", [0, 1.35, 0.35], { cls: "hot" });
  const brd = K.board({ w: 8.6, h: 3.1, at: [0, 0, -3.15], y: 1.05, px: 1300, title: "Чулуулгийн эргэлт", draw: drawBoard });
  /* ---------- сонгох, сорил ---------- */
  function paintMini(s, i, k) { const r = ROCK[k]; s.set(r.sp, hash(st.seed, 7, i), i % 6); }
  function show(i) {
    const k = st.set[i]; work.set(ROCK[k].sp, hash(st.seed, 7, i), i % 6); work.g.visible = true; sedM.visible = mag.visible = false; work.g.position.set(0, 0.08, 0.35);
    minis.forEach((s, j) => { paintMini(s, j, st.set[j]); s.g.visible = j !== i && !st.cls[j]; });
    binS.forEach((s, j) => { const c = st.cls[j]; s.g.visible = !!c && j !== i; if (!c) return; paintMini(s, j, st.set[j]); const n = st.cls.slice(0, j).filter((q) => q === c).length;
      s.g.position.set(bins[["ig", "sed", "met"].indexOf(c)] - 0.9 + (n % 4) * 0.6, 0.14, -1.95 + Math.floor(n / 4) * 0.45); });
    fzT = 0; for (let q = 0; q < fz.n; q++) fz.hide(q); fz.flush(); lbl.set(`Дээж ${i + 1}`); brd.dirty();
  }
  function select(i) { K.settle(); st.cur = clamp(i | 0, 0, 8); st.cy = null; show(st.cur); cyc3d(); }
  const kf = (o, pts, d, done) => kfr(K, o, pts, d, done);
  function doTest(k) {
    k = oneOf(k, TRK, "lens"); if (st.cy && st.cy.cur && !ROCK[st.cy.cur]) { X.note("Хурдас эсвэл магм дээр энэ сорилыг хийхгүй — эхлээд чулуулаг болгоно уу", true); return; }
    K.settle(); const i = st.cur, key = st.cy?.cur && ROCK[st.cy.cur] ? st.cy.cur : st.set[i], r = ROCK[key], o = st.obs[i], R = rx(hash(st.seed, 11, i, o.n)); let res = "";
    if (k === "lens") { res = `${r.tx}; эрдэс: ${r.min}`; const h = [lens.position.x, 0, lens.position.z]; kf(lens, [h, [0.25, 1.15, 0.5], [0.25, 1.15, 0.5], h], 1.6); X.step(0); }
    else if (k === "grain") { if (!r.grn) res = "Талст, ширхэг алга (шил эсвэл органик масс)"; else if (r.grn < 0.1) res = "Ширхэг нүдээр ялгагдахгүй (< 0.1 мм) — нарийн ширхэгт";
      else { o.gm = +(r.grn * (0.85 + 0.3 * R())).toFixed(r.grn < 1 ? 2 : 1); res = `Дундаж ширхэг ≈ ${nf(o.gm, o.gm < 1 ? 2 : 1)} мм`; } X.step(0); }
    else if (k === "acid") { res = r.ac ? "Хүчтэй буцлав (CaCO₃ + 2HCl → CO₂↑)" : "Урвалгүй"; if (r.ac) fzT = 2.4; const h = [drp.position.x, 0, drp.position.z]; kf(drp, [h, [0.1, 1.2, 0.4], [0.1, 1.2, 0.4], h], 1.4);
      X.step(1); }
    else if (k === "glass") { res = r.hg ? "Шилийг зурав — кварц/хээрийн жонш агуулна (H > 5.5)" : "Шилийг зурсангүй (H < 5.5)"; kf(work.g, [[0, 0.08, 0.35], [1.6, 0.3, 2.1], [2.3, 0.18, 2.3],
      [1.7, 0.18, 2.3], [0, 0.08, 0.35]], 1.6); X.step(1); }
    else if (k === "dens") { const m = 60 + R() * 140, V = m / r.sg; o.rho = +(m / V).toFixed(2); const fl = r.sg < 1;
      res = fl ? `m = ${nf(m, 1)} г; усанд хөвнө → ρ < 1 г/см³ (≈ ${nf(r.sg, 1)}, нүх сүвтэй)` : `m = ${nf(m, 1)} г, V = ${nf(V, 1)} см³ (усны түвшин өсөв) → ρ = ${nf(o.rho, 2)} г/см³`;
      scr.set([nf(m, 1) + " г"]); kf(work.g, [[0, 0.08, 0.35], [4.0, 0.5, 1.6], [4.0, 0.3, 1.6], [4.0, 2.3, 0.2], [4.0, fl ? 1.0 : 0.3, 0.2], [4.0, fl ? 1.0 : 0.3, 0.2], [0, 0.08, 0.35]], 3.0);
      K.tween(2.0, () => {}, () => cyl.setLevel(fl ? 0.5 : 0.45 + Math.min(0.4, V / 400)), "cyl"); K.tween(3.1, () => {}, () => cyl.setLevel(0.45), "cyl2"); X.step(1); }
    else if (k === "fol") { res = r.fo ? "Фолиацтай — эрдэс зэрэгцэн байрласан (хувирлын шинж)" : r.lay ? "Давхарлалтай — тунамал үе, ширхэгийн ялгаа" : "Чиглэлгүй, жигд бүтэцтэй"; X.step(1); }
    o.n++; if (!o.u.includes(k)) o.u.push(k); X.row([String(i + 1), TRN[k], res]); lbl.set(`${i + 1}: ${TRN[k].split(" —")[0]}`); brd.dirty();
  }
  function classify() {
    const i = st.cur; if (!RCN[P.cls]) { X.note("«Ангилал»-аас төрлийг сонгоно уу", true); return; } st.cls[i] = P.cls; st.nm[i] = ROCK[P.nm] ? P.nm : "";
    const r = rOf(i), c1 = r.c === P.cls, c2 = st.nm[i] === st.set[i];
    X.row([String(i + 1), "Ангилал", `${RCN[P.cls]}${st.nm[i] ? " · " + ROCK[st.nm[i]].n : ""}`]); X.note(`Дээж ${i + 1}: ${RCN[P.cls]} гэж ангилж тавиурт тавив`); X.step(2);
    void c1; void c2; const nx = st.cls.findIndex((q) => !q); if (nx >= 0) { X.setParam("smp", nx); select(nx); } else show(i);
  }
  /* ---------- чулуулгийн эргэлт ---------- */
  const clsOf = (s) => (ROCK[s] ? ROCK[s].c : s.startsWith("sed:") ? "sedm" : "mag");
  const nameOf = (s) => (ROCK[s] ? ROCK[s].n : s.startsWith("sed:") ? "Хурдас: " + (SEDN[s.slice(4)] || "") : "Магм: " + (MAGN[s.slice(4)] || ""));
  const META = { shale: "slate", silt: "slate", slate: "phyll", phyll: "schist", schist: "gneiss", gneiss: "migm", sandst: "qtzite", limest: "marble", congl: "gneiss", brecc: "qtzite",
    granite: "gneiss", rhyol: "gneiss", pegm: "gneiss", obsid: "gneiss", pumice: "gneiss", basalt: "grnsch", scoria: "grnsch", andes: "grnsch", grnsch: "amphib", gabbro: "amphib",
    diorite: "amphib", amphib: "granul", peridot: "serp", coal: "anthr", hornf: "gneiss", qtzite: "qtzite", marble: "marble", migm: "migm", granul: "granul", serp: "serp", anthr: "anthr",
    blusch: "eclog", eclog: "eclog" };
  function step(s, p) {
    const r = ROCK[s];
    if (p === "erode" || p === "eroden") { if (!r) return [null, "Өгөршил зөвхөн гадаргад гарсан чулуулагт үйлчилнэ"];
      const t = p === "eroden" ? "grav" : r.si === "carb" ? "carb" : ["fel"].includes(r.si) && r.grn >= 0.06 || s === "qtzite" ? "sand" : "mud"; return ["sed:" + t, ""]; }
    if (p === "lith") { if (!s.startsWith("sed:")) return [null, "Литификац зөвхөн сул хурдаст (элс, шавар, хайрга) явагдана"];
      return [{ sand: "sandst", mud: "shale", grav: "congl", carb: "limest" }[s.slice(4)], ""]; }
    if (p === "meta") { if (!r) return [null, "Хувирал хатуу чулуулагт явагдана (хурдас эхлээд литификац болно, магм хөргөнө)"]; const n = META[s] || s;
      return [n, n === s ? "Хувирлын хамгийн өндөр зэрэгт хүрсэн — цаашид хайлна" : ""]; }
    if (p === "melt") { if (!r) return s.startsWith("mag:") ? [null, "Аль хэдийн магм"] : [null, "Сул хурдас эхлээд булагдаж, чулуулаг болно"];
      if (r.si === "carb") return [null, "Карбонат хайлахын оронд задарч CO₂ ялгаруулна — өөр процесс сонгоно уу"]; if (r.si === "org") return [null, "Нүүрс хайлахгүй — шатна эсвэл антрацит болно"];
      return ["mag:" + r.si, ""]; }
    if (p === "coolS" || p === "coolF") { if (!s.startsWith("mag:")) return [null, "Хөргөх процесс магмд л үйлчилнэ"]; const m = s.slice(4);
      return [p === "coolS" ? { fel: "granite", int: "diorite", maf: "gabbro" }[m] : { fel: "rhyol", int: "andes", maf: "basalt" }[m], ""]; }
    return [null, ""];
  }
  function cycle() {
    const p = oneOf(P.proc, PRK, "erode"); K.settle();
    if (!st.cy) st.cy = { start: st.set[st.cur], cur: st.set[st.cur], path: [st.set[st.cur]], pr: [] };
    const [n, msg] = step(st.cy.cur, p); if (!n) { X.note(msg || "Энэ процесс боломжгүй", true); return; }
    const from = st.cy.cur; st.cy.cur = n; st.cy.path.push(n); st.cy.pr.push(p); if (st.cy.path.length > 24) { st.cy.path.shift(); st.cy.pr.shift(); }
    X.row([String(st.cur + 1), "Эргэлт: " + PRN[p], `${nameOf(from)} → ${nameOf(n)}`]); if (msg) X.note(msg); X.step(3); evalCycle(); cyc3d(true); brd.dirty();
  }
  function evalCycle() {
    const c = st.cy; if (!c) return; const cls = new Set(c.path.map((s) => ROCK[s]?.c).filter(Boolean)), cl0 = ROCK[c.start]?.c, closed = cls.size >= 3 && ROCK[c.cur]?.c === cl0 && c.path.length > 3;
    st.best.cls = Math.max(st.best.cls, cls.size); st.best.pr = Math.max(st.best.pr, new Set(c.pr).size); if (closed && !st.best.closed) { st.best.closed = 1; X.note("✓ Чулуулгийн эргэлтийн бүтэн тойрог!"); }
  }
  function cyc3d(anim) {
    const s = st.cy?.cur || st.set[st.cur], r = ROCK[s]; work.g.visible = !!r; sedM.visible = s.startsWith("sed:"); mag.visible = s.startsWith("mag:");
    if (r && st.cy) work.set(r.sp, hash(st.seed, 13, st.cy.path.length), st.cy.path.length % 6);
    if (sedM.visible) sedM.material = X.mat({ sand: "#d3b483", mud: "#6b6258", grav: "#9a8f80", carb: "#dcd8cc" }[s.slice(4)] || "#c8a878", { r: 1 });
    if (anim && r) { work.g.scale.setScalar(0.2); K.tween(0.6, (t) => work.g.scale.setScalar(0.2 + 0.8 * t), null, "grow"); } else work.g.scale.setScalar(1);
    glow = s.startsWith("mag:") ? 1 : 0; lbl.set(st.cy ? nameOf(s) : `Дээж ${st.cur + 1}`);
  }
  // самбар: зүүн — дээжийн сорилын товч, баруун — чулуулгийн эргэлтийн диаграмм
  const ND = { ig: [250, 215, "Магмын чулуулаг"], sedm: [650, 110, "Хурдас"], sed: [1080, 215, "Тунамал чулуулаг"], met: [900, 440, "Хувирмал чулуулаг"], mag: [420, 440, "Магм"] };
  const ED = [["ig", "sedm", "erode"], ["sed", "sedm", "erode"], ["met", "sedm", "erode"], ["sedm", "sed", "lith"], ["sed", "met", "meta"], ["ig", "met", "meta"], ["met", "mag", "melt"],
    ["mag", "ig", "cool"], ["sed", "mag", "melt"], ["ig", "mag", "melt"]];
  const EDN = { erode: "өгөршил, зөөгдөл", lith: "литификац", meta: "хувирал", melt: "хайлах", cool: "хөргөх" };
  function drawBoard(c, W, H) {
    boardHead(c, W, "Чулуулгийн эргэлт", `Ангилсан: ${st.cls.filter(Boolean).length}/9`);
    const cy = st.cy, used = new Set(), path = cy ? cy.path.map(clsOf) : [];
    for (let q = 1; q < path.length; q++) used.add(path[q - 1] + ">" + path[q]);
    for (const [a, b, p] of ED) { const A = ND[a], Bn = ND[b], on = used.has(a + ">" + b), mx = (A[0] + Bn[0]) / 2, my = (A[1] + Bn[1]) / 2 + (a === "ig" && b === "mag" ? 40 : a === "mag" ? -40 : 0);
      c.strokeStyle = on ? "#f97316" : "#cbd5e1"; c.lineWidth = on ? 7 : 3; c.beginPath(); c.moveTo(A[0], A[1]); c.quadraticCurveTo(mx, my, Bn[0], Bn[1]); c.stroke();
      const ang = Math.atan2(Bn[1] - my, Bn[0] - mx), ex = Bn[0] - Math.cos(ang) * 92, ey = Bn[1] - Math.sin(ang) * 40; c.fillStyle = c.strokeStyle; c.beginPath(); c.moveTo(ex, ey);
      c.lineTo(ex - Math.cos(ang - 0.4) * 22, ey - Math.sin(ang - 0.4) * 22); c.lineTo(ex - Math.cos(ang + 0.4) * 22, ey - Math.sin(ang + 0.4) * 22); c.fill();
      ctext(c, EDN[p], (A[0] + Bn[0] + mx * 2) / 4, (A[1] + Bn[1] + my * 2) / 4 - 12, { s: 19, c: on ? "#9a3412" : "#64748b", a: "center", w: 600 }); }
    const curC = cy ? clsOf(cy.cur) : ROCK[st.set[st.cur]]?.c;
    for (const [k, [x, y, t]] of Object.entries(ND)) { const on = k === curC; c.fillStyle = on ? "#fde68a" : "#f1f5f9"; c.strokeStyle = on ? "#f59e0b" : "#94a3b8"; c.lineWidth = on ? 5 : 2;
      c.beginPath(); c.ellipse(x, y, 132, 42, 0, 0, TAU); c.fill(); c.stroke(); ctext(c, t, x, y, { s: 24, a: "center", max: 250, w: 800 }); }
    if (cy) ctext(c, `${nameOf(cy.cur)} · ${cy.path.length - 1} алхам`, 30, H - 30, { s: 22, c: "#334155", max: 640 });
    ctext(c, st.best.closed ? "✓ Бүтэн тойрог хийсэн" : `Тойрог: ${st.best.cls}/3 ангийг дамжсан`, W - 30, H - 30, { s: 22, a: "right", c: st.best.closed ? "#15803d" : "#64748b" });
  }
  function score() {
    let c1 = 0, c2 = 0; st.set.forEach((k, i) => { if (st.cls[i] === ROCK[k].c) c1++; if (st.nm[i] === k) c2++; });
    const types = new Set(st.obs.flatMap((o) => o.u)).size, tested = st.obs.filter((o) => o.n >= 2).length, s1 = c1 * 3, s2 = c2 * 2, b3 = types >= 5, b4 = tested >= 6, b5 = !!st.best.closed, b6 = st.best.pr >= 4;
    const sc0 = s1 + s2 + (b3 ? 10 : 0) + (b4 ? 10 : 0) + (b5 ? 25 : 0) + (b6 ? 10 : 0);
    const tb = st.set.map((k, i) => `<br>${i + 1}: ${st.cls[i] ? esc(RCN[st.cls[i]]) + " " + ok(st.cls[i] === ROCK[k].c) : "—"}${st.nm[i] ? " · " + esc(ROCK[st.nm[i]].n) + " " + ok(st.nm[i] === k) : ""}` +
      (st.cls[i] ? ` (жинхэнэ: ${esc(RCN[ROCK[k].c])}, ${esc(ROCK[k].n)})` : "")).join("");
    X.result(`<b>Дүгнэлт — ${sc0}/100</b><br>${ok(c1 >= 7)} Ангиллыг зөв: ${c1}/9 (× 3 = ${s1})<br>${ok(c2 >= 5)} Нэрийг зөв: ${c2}/9 (× 2 = ${s2})<br>` +
      `${ok(b3)} ${types} төрлийн сорил (≥ 5, 10)<br>${ok(b4)} ${tested} дээжинд ≥ 2 сорил (≥ 6, 10)<br>${ok(b5)} Эргэлтийн бүтэн тойрог — магмын, тунамал, хувирмал гурвыг дамжиж эхний ангидаа буцсан (25)<br>` +
      `${ok(b6)} Эргэлтэд ${st.best.pr} өөр процесс ашигласан (≥ 4, 10)${tb}`);
    X.step(5);
  }
  return {
    title: "Чулуулгийн судалгаа: гарын дээжийг ангилах, чулуулгийн эргэлт",
    goal: "9 гарын дээжийн <b>ширхэглэл</b> (бүдүүн, нарийн, шилэн, цэврүүт, хэсэгт), <b>бүтэц</b> (давхарлал, фолиац) ба <b>эрдсийн найрлага</b>-ыг луп, шугам, HCl, шил, нягтаар шалгаж " +
      "магмын, тунамал, хувирмал гэж ангилан нэрлэх; <b>чулуулгийн эргэлт</b>-ийн процессоор (өгөршил, литификац, хувирал, хайлах, хөргөх) дээжийг хувиргаж бүтэн тойрог хийх.",
    kit: ["Гарын дээж 9 (магмын 3, тунамал 3, хувирмал 3)", "Луп ×10", "Шугам (мм)", "HCl 10 %-ийн дусаагуур", "Шилэн хавтан", "Электрон жин, хэмжээст цилиндр", "Ангиллын 3 тавиур"],
    theory: "<b>Магмын</b> — хайлмал хөрч талстжсан: бүдүүн ширхэгт (интрузив: гранит, габбро), нарийн (эффузив: базальт, риолит), порфир, шилэн (обсидиан), цэврүүт (хөөсөн чулуу, шлак).<br>" +
      "<b>Тунамал</b> — хэсэгт (конгломерат > 2 мм, элсэн чулуу 0.06–2 мм, алевролит, аргиллит < 0.004 мм), химийн/биоген (шохойн чулуу — HCl-д буцална, нүүрс); давхарлал, чулуужсан үлдэгдэл.<br>" +
      "<b>Хувирмал</b> — даралт, температурт хатуу төлөвт өөрчлөгдсөн: фолиацтай (шифер → филлит → шист → гнейс), фолиацгүй (гантиг, кварцит, хорнфельс).<br>" +
      "<b>Эргэлт</b>: өгөршил → зөөгдөл → тунах → литификац → хувирал → хайлах → хөргөх; аль ч чулуулаг өгөршиж, хувирч эсвэл хайлж болно.",
    safety: "HCl 10 %-тай ажиллахдаа нүдний шил, бээлий; дусаасны дараа дээжийг зайлж, хуурайшуулна. Шилэн хавтанг ширээн дээр тавьж зурна. " +
      "Хээрээс дээж авахдаа алхыг өөрөөсөө холдуулж цохиж, нүдний шил зүүнэ; дээж бүрд дугаар, байршил (GPS), огноог шошголно.",
    steps: ["Тавиураас дээж сонгож, лупээр ширхэглэл, эрдсийг ажиглана.", "Шугам, HCl, шил, нягт, фолиацын сорилоор нотолгоо цуглуулна.", "Ангилал, нэрийг сонгож «Ангилах» — дээж тавиурт орно (9-ийг бүгд).",
      "Чулуулгийн эргэлтийн процессыг сонгож «Эргэлт: хувиргах»-аар дээжийг хувиргана.", "Магмын, тунамал, хувирмал гурвыг дамжиж эхний ангидаа буцах бүтэн тойрог хийнэ.", "«Дүгнэлт» — оноо."],
    params: [
      { k: "smp", n: "Дээж", opts: Array.from({ length: 9 }, (_, i) => [i, "Дээж " + (i + 1)]), v: 0 },
      { k: "test", n: "Сорил", opts: TR, v: "lens" },
      { k: "cls", n: "Ангилал", opts: [["none", "— сонгох —"], ["ig", "Магмын"], ["sed", "Тунамал"], ["met", "Хувирмал"]], v: "none" },
      { k: "nm", n: "Нэр", opts: [["none", "— сонгох —"]].concat(ROPT), v: "none" },
      { k: "proc", n: "Эргэлтийн процесс", opts: PR, v: "erode" },
    ],
    actions: [{ k: "run", n: "Сорил хийх", icon: "search", pri: true }, { k: "cls", n: "Ангилах", icon: "tag" }, { k: "cyc", n: "Эргэлт: хувиргах", icon: "repeat" },
      { k: "new", n: "Шинэ дээжүүд", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Ангилал", y: "Дээжийн тоо", type: "line", series: [] },
    cols: ["Дээж", "Сорил / үйлдэл", "Ажиглалт"],
    view: K.view({ w: SM ? 11.5 : 14, h: 7.4, target: [0, SM ? 1.9 : 1.25, 0.1], dir: [0, 0.95, 1] }),
    reset() { st.seed = seed0(); newSet(); st.best = { cls: 0, closed: 0, pr: 0 }; X.clearRows(); X.result(null); X.setParam("smp", 0); select(0); bars(); },
    onParam(k, v) { if (k === "smp") select(+v); else if (k === "proc") X.note("Процесс: " + (PRN[v] || "")); },
    onAction(k) {
      if (k === "run") doTest(P.test); else if (k === "cls") { classify(); bars(); } else if (k === "cyc") cycle();
      else if (k === "new") { st.seed = seed0(); newSet(); st.best = { cls: 0, closed: 0, pr: 0 }; X.clearRows(); X.result(null); X.setParam("smp", 0); select(0); bars(); X.note("Шинэ 9 дээж"); }
      else if (k === "chk") score();
    },
    tick(dt, t) {
      dt = clamp(dt, 0, 0.05); if (!K.moving && work.g.visible) work.g.rotation.y += dt * 0.2;
      if (glow) { magM.emissiveIntensity = 1.3 + 0.4 * Math.sin(t * 3); mag.rotation.y += dt * 0.3; }
      if (fzT > 0) { fzT -= dt; const n = fz.n; for (let q = 0; q < n; q++) { const a = (t * 0.9 + q / n) % 1, r = 0.05 + 0.3 * (hash(q, 5) / 4294967296);
        fz.set(q, Math.cos(q * 2.4) * r, 0.5 + a * 0.6, 0.35 + Math.sin(q * 2.4) * r); } if (fzT <= 0) for (let q = 0; q < n; q++) fz.hide(q); fz.flush(); }
    },
    read: () => { const o = st.obs[st.cur] || blank(), s = st.cy?.cur || st.set[st.cur] || "granite";
      return [["Дээж", String(st.cur + 1)], ["Хийсэн сорил", String(o.n)], ["Ширхэг (хэмжсэн)", nf(o.gm, 2), "мм"], ["Нягт (хэмжсэн)", nf(o.rho, 2), "г/см³"],
        ["Ангилсан", `${st.cls.filter(Boolean).length}/9`], ["Эргэлтийн төлөв", st.cy ? nameOf(s) : "—"], ["Дамжсан анги", `${st.best.cls}/3`]]; },
    busy: () => false,
    snap: () => pack({ seed: st.seed, cur: st.cur, cls: st.cls, nm: st.nm, best: st.best, obs: st.obs.map((o) => [o.n, o.u.join(","), Number.isFinite(o.gm) ? o.gm : -1, Number.isFinite(o.rho) ? o.rho : -1]),
      cy: st.cy ? { start: st.cy.start, cur: st.cy.cur, path: st.cy.path, pr: st.cy.pr } : null }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed) && s.seed !== st.seed) { st.seed = s.seed; newSet(); }
      const ob = arr(s.obs, 9), cl = arr(s.cls, 9), nm = arr(s.nm, 9);
      st.obs = st.set.map((_, i) => { const r = Array.isArray(ob[i]) ? ob[i] : [], o = blank(); o.n = Math.round(num(r[0], 0, 1e4, 0));
        o.u = typeof r[1] === "string" ? r[1].split(",").filter((q) => TRK.includes(q)).slice(0, 6) : []; const g = num(r[2], -1, 100, -1), d = num(r[3], -1, 10, -1); o.gm = g >= 0 ? g : NaN;
          o.rho = d >= 0 ? d : NaN; return o; });
      st.cls = st.set.map((_, i) => oneOf(cl[i], ["ig", "sed", "met"], "")); st.nm = st.set.map((_, i) => (ROCK[nm[i]] ? nm[i] : ""));
      const b = s.best && typeof s.best === "object" ? s.best : {}; st.best = { cls: Math.round(num(b.cls, 0, 3, 0)), closed: b.closed ? 1 : 0, pr: Math.round(num(b.pr, 0, 7, 0)) };
      const okSt = (q) => typeof q === "string" && (ROCK[q] || /^sed:(sand|mud|grav|carb)$/.test(q) || /^mag:(fel|int|maf)$/.test(q));
      K.settle(); st.cur = Math.round(num(s.cur, 0, 8, 0)); st.cy = null; show(st.cur);
      const c = s.cy; if (c && typeof c === "object" && ROCK[c.start] && okSt(c.cur)) { const path = arr(c.path, 24).filter(okSt), pr = arr(c.pr, 24).filter((q) => PRK.includes(q));
        st.cy = { start: c.start, cur: c.cur, path: path.length ? path : [c.start], pr }; }
      cyc3d(); bars(); K.settle(); brd.dirty();
    },
    dispose() { RS.dispose(); },
  };
  function bars() { const n = (c) => st.cls.filter((q) => q === c).length; X.bars([["Магмын", n("ig"), RCC.ig], ["Тунамал", n("sed"), RCC.sed], ["Хувирмал", n("met"), RCC.met], ["Ангилаагүй", n(""), "#94a3b8"]]); }
};

/* ======================= igneous — хайлмалын хөргөлт, Боуэны цуваа, SiO₂-ийн ангилал ======================= */
Object.assign(ROCK, {
  grdior: { n: "Гранодиорит", c: "ig", sp: { t: "phan", base: "#b8b0a8", g: 8, cols: [[PL, 0.45, "lath"], [QZ, 0.25, "blob"], [KF, 0.12, "lath"], [HB, 0.1, "prism"], [BT, 0.08, "flake"]] },
    sg: 2.72, grn: 4, tx: "бүдүүн ширхэгт, саарал", min: "плагиоклаз, кварц, калийн хээрийн жонш, хорнбленд, биотит", hg: 1, si: "fel" },
  dacite: { n: "Дацит", c: "ig", sp: { t: "porph", base: "#a9a29b", cols: [["#a9a29b", 0.7], ["#9a938c", 0.3]], ph: [[PL, 0.7, "lath"], [QZ, 0.3, "blob"]], phN: 50, phG: 4 }, sg: 2.55,
    grn: 0.1, tx: "нарийн ширхэгт, цайвар саарал", min: "плагиоклаз, кварц (бичил)", hg: 1, si: "fel" },
  dolerite: { n: "Долерит (диабаз)", c: "ig", sp: { t: "phan", base: "#3b3f3d", g: 3, cols: [["#878b88", 0.5, "lath"], [PX, 0.5, "blob"]] }, sg: 2.95, grn: 1.5,
    tx: "дунд ширхэгт, бараан (гүехэн интрузи)", min: "плагиоклаз, пироксен", hg: 1, si: "maf" },
  komat: { n: "Коматиит", c: "ig", sp: { t: "aph", base: "#3f4a2b", cols: [["#3f4a2b", 0.7], ["#4d5a33", 0.3]] }, sg: 3.1, grn: 0.1, tx: "нарийн ширхэгт, ногоовтор (хэт суурилаг лаав)",
    min: "оливин, пироксен", hg: 1, si: "maf" },
  tachy: { n: "Тахилит (базальтын шил)", c: "ig", sp: { t: "glass", base: "#1a1712", r: 0.08, cc: 0.8, ccr: 0.1, bs: 0.002 }, sg: 2.7, grn: 0, tx: "хар шил, талстгүй", min: "базальтын шил",
    hg: 1, si: "maf" },
});
const IGN = ["peridot", "komat", "gabbro", "dolerite", "basalt", "diorite", "andes", "grdior", "dacite", "granite", "rhyol", "pegm", "obsid", "pumice", "scoria", "tachy"];
// эрдэс: Боуэны цуваа — талстжиж эхлэх T (°C, хуурай хайлмалын сургалтын утга), өнгө, хэлбэр
const BMN = { ol: ["Оливин", 1200, "#77882f", "blob"], px: ["Пироксен", 1100, "#2b3328", "blob"], hb: ["Амфибол", 1000, "#1f2420", "prism"], bt: ["Биотит", 900, "#1c1915", "flake"],
  pl: ["Плагиоклаз", 1180, "#e9e6de", "lath"], kf: ["К-хээрийн жонш", 820, "#e0a089", "lath"], mu: ["Мусковит", 760, "#d8d0b2", "flake"], qz: ["Кварц", 720, "#cdcac4", "blob"] };
const BMK = Object.keys(BMN);
// модаль найрлага (эзлэхүүний %) — SiO₂-ийн тулгуур цэгүүдээр шугаман интерполяц (ойролцоо, сургалтын утга)
const MODE = [[45, { ol: 45, px: 35, pl: 20 }], [50, { ol: 10, px: 40, pl: 50 }], [57, { px: 15, hb: 25, bt: 5, pl: 55 }], [65, { hb: 12, bt: 10, pl: 40, kf: 15, qz: 23 }],
  [72, { bt: 7, pl: 25, kf: 35, qz: 30, mu: 3 }], [77, { bt: 3, pl: 20, kf: 38, qz: 35, mu: 4 }]];
function modeOf(si) {
  si = clamp(si, 45, 77); let k = 0; while (k < MODE.length - 2 && si > MODE[k + 1][0]) k++; const [a, A] = MODE[k], [b, Bm] = MODE[k + 1], f = (si - a) / (b - a), o = {};
  for (const m of BMK) o[m] = (A[m] || 0) * (1 - f) + (Bm[m] || 0) * f; return o;
}
const SETS = [["bath", "Гүний батолит (≈ 10 км)", -3], ["stock", "Шток, дайк (≈ 2 км)", -1], ["sill", "Гүехэн силл (≈ 0.3 км)", 0.5], ["lava", "Лаавын урсгал (гадарга)", 3.5],
  ["quench", "Ус, агаарт огцом хөргөлт", 6]], SETK = SETS.map((q) => q[0]), SLR = Object.fromEntries(SETS.map((q) => [q[0], q[2]])), SETN = Object.fromEntries(SETS.map((q) => [q[0], q[1]]));
const siCls = (si) => (si < 45 ? 0 : si < 52 ? 1 : si < 63 ? 2 : si < 69 ? 3 : 4);
const SICN = ["хэт суурилаг", "суурилаг", "дунд", "дунд-хүчиллэг", "хүчиллэг"];
// igRock — хөргөлтийн үр дүн: талст L (мм), ширхэглэл, нэр (ROCK түлхүүр)
function igRock(si, h2o, set, two, vary = 1) {
  const lr = SLR[set] ?? 0, glassT = 5.6 - 0.06 * (si - 45), fl = 1 + 0.15 * h2o, L = 10 ** (0.1 - 0.3 * lr) * fl * vary, c = siCls(si), Lp = 10 ** (0.1 - 0.3 * -1.5) * fl * vary;
  const por = !!two && lr > 0; let tex, L2 = L, k;
  if (lr > glassT && !por) { tex = "glass"; L2 = 0; k = si >= 63 ? (h2o >= 3 ? "pumice" : "obsid") : h2o >= 2 ? "scoria" : "tachy"; }
  else if ((set === "lava" || set === "quench") && h2o >= 3 && !por) { tex = "ves"; k = si >= 63 ? "pumice" : "scoria"; if (set === "quench") L2 = 0; }
  else if (por) { tex = "porph"; L2 = lr > glassT ? 0.02 : L; k = ["komat", "basalt", "andes", "dacite", "rhyol"][c]; }
  else if (L >= 1) { tex = L >= 18 && si >= 63 ? "pegm" : L >= 5 ? "coarse" : "med"; k = tex === "pegm" ? "pegm" : c === 1 && L < 3 ? "dolerite" : ["peridot", "gabbro", "diorite", "grdior", "granite"][c]; }
  else { tex = "fine"; k = ["komat", "basalt", "andes", "dacite", "rhyol"][c]; }
  return { L: L2, Lp: por ? Lp : 0, tex, k, c, lr: por ? lr : lr };
}
const TEXN = { coarse: "бүдүүн ширхэгт (≥ 5 мм)", med: "дунд ширхэгт (1–5 мм)", fine: "нарийн ширхэгт, афанит (< 1 мм)", glass: "шилэн (талстгүй)", ves: "цэврүүт", porph: "порфир (том талст + нарийн масс)",
  pegm: "пегматит (маш бүдүүн)" };
// бүтээгдэхүүний ширхэглэл: найрлага ба талстын хэмжээгээр
function igSpec(si, r) {
  const mo = modeOf(si), cols = BMK.filter((m) => mo[m] > 0.5).map((m) => [BMN[m][2], mo[m], BMN[m][3]]), ci = (mo.ol + mo.px + mo.hb + mo.bt) / 100;
  const base = KIT.mixc("#d9cfc4", "#24282a", clamp(ci * 1.25, 0, 1));
  if (r.tex === "glass") return { t: "glass", base: si >= 63 ? "#0d0d10" : "#1a1712", r: 0.05, cc: 1, ccr: 0.05, bs: 0.002 };
  if (r.tex === "ves") return r.k === "pumice" ? { t: "pum", base: "#d9d5ca", cols: [["#d9d5ca", 0.7], ["#c9c4b8", 0.3]], r: 0.97, bs: 0.03 }
    : { t: "ves", base: "#3a2a24", cols: [[base, 0.6], ["#3a201a", 0.4]], ves: 240, vr: 5, r: 0.95, bs: 0.035 };
  if (r.tex === "porph") return { t: "porph", base, cols: [[base, 0.7], [shadeHex(base, 0.9), 0.3]], ph: cols, phN: 70, phG: clamp(r.Lp * 0.8, 3, 9) };
  if (r.tex === "fine") return { t: "aph", base, cols: [[base, 0.7], [shadeHex(base, 0.88), 0.3]] };
  return { t: "phan", base, cols, g: clamp(r.L * 1.3, 2.4, 26), r: 0.7 };
}
const shadeHex = (h, f) => { const [r, g, b] = hexRGB(h); return "#" + [r, g, b].map((v) => clamp(Math.round(v * f), 0, 255).toString(16).padStart(2, "0")).join(""); };
const yrs = (y) => (!(y >= 0) ? "—" : y < 1 / 365 ? nf(y * 8766, 1) + " цаг" : y < 1 ? nf(y * 365, 0) + " хоног" : y < 1e3 ? nf(y, 0) + " жил" : y < 1e6 ? nf(y / 1e3, 1) + " мянган жил" : nf(y / 1e6, 2) + " сая жил");
function drawSection(c, W, H, sel) {
  const g = c.createLinearGradient(0, 0, 0, H * 0.2); g.addColorStop(0, "#9cc8ee"); g.addColorStop(1, "#d8ecfa"); c.fillStyle = g; c.fillRect(0, 0, W, H);
  const ys = H * 0.2, vx = W * 0.64; c.fillStyle = "#3b6aa0"; c.fillRect(W * 0.86, ys - 4, W * 0.14, H * 0.08);
  const LC = ["#a98c6a", "#8f775b", "#b89f7e", "#7d6650", "#9b8466", "#6e5a47"]; for (let k = 0; k < 6; k++) { c.fillStyle = LC[k]; c.fillRect(0, ys + k * H * 0.135, W, H * 0.14); }
  c.fillStyle = "#6b5a4a"; c.beginPath(); c.moveTo(vx - W * 0.2, ys); c.lineTo(vx - W * 0.035, H * 0.035); c.lineTo(vx + W * 0.035, H * 0.035); c.lineTo(vx + W * 0.2, ys); c.closePath(); c.fill();
  c.fillStyle = "#4a3426"; for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(vx - W * (0.18 - k * 0.04), ys - k * 8); c.lineTo(vx + W * (0.18 - k * 0.04), ys - k * 8); c.lineTo(vx, H * 0.06); c.fill(); }
  const hot = (k) => (k === sel ? "#ff7a18" : "#e06030"), mk = (k, path) => { c.fillStyle = hot(k); path(); c.fill(); if (k === sel) { c.save(); c.setLineDash([14, 8]); c.lineWidth = 6; c.strokeStyle = "#fde047";
    path(); c.stroke(); c.restore(); } };
  mk("bath", () => { c.beginPath(); c.ellipse(W * 0.34, H * 1.0, W * 0.28, H * 0.3, 0, Math.PI, TAU); c.closePath(); });
  mk("stock", () => { c.beginPath(); c.rect(W * 0.3, H * 0.42, W * 0.035, H * 0.3); });
  mk("sill", () => { c.beginPath(); c.ellipse(W * 0.44, H * 0.44, W * 0.11, H * 0.022, 0, 0, TAU); });
  c.fillStyle = "#e06030"; c.beginPath(); c.ellipse(vx, H * 0.72, W * 0.1, H * 0.08, 0, 0, TAU); c.fill(); c.fillRect(vx - 8, H * 0.06, 16, H * 0.62);
  mk("lava", () => { c.beginPath(); c.moveTo(vx + W * 0.03, H * 0.05); c.quadraticCurveTo(vx + W * 0.14, ys - 30, W * 0.86, ys - 6); c.lineTo(W * 0.86, ys + 4); c.quadraticCurveTo(vx + W * 0.14, ys - 14,
    vx + W * 0.03, H * 0.07); c.closePath(); });
  mk("quench", () => { c.beginPath(); c.ellipse(W * 0.9, ys + 6, W * 0.04, H * 0.03, 0, 0, TAU); });
  const T0 = [["bath", W * 0.34, H * 0.86, "батолит"], ["stock", W * 0.27, H * 0.56, "дайк"], ["sill", W * 0.44, H * 0.5, "силл"], ["lava", W * 0.8, ys - 40, "лаав"], ["quench", W * 0.92, ys + 46, "ус"]];
  for (const [k, x, y, t] of T0) ctext(c, t, x, y, { s: 30, a: "center", c: k === sel ? "#111827" : "#3f2d1d", w: 800 });
  ctext(c, "0 км", 12, ys + 18, { s: 24, c: "#1f2937" }); ctext(c, "≈ 2 км", 12, H * 0.5, { s: 24, c: "#1f2937" }); ctext(c, "≈ 10 км", 12, H * 0.92, { s: 24, c: "#f8fafc" });
  ctext(c, "Бүдүүвч (масштабгүй)", W - 16, H - 24, { s: 22, a: "right", c: "#f8fafc" });
}
M.igneous = (X, K, B, G) => {
  const RS = res(), P = X.p, SM = K.small, NC = SM || G.low ? 150 : 260;
  const st = { seed: seed0(), runs: [], run: null, named: 0, last: -1 };
  /* ---------- 3D ---------- */
  const sec = secBox(X, K, RS, { w: 4.4, h: 2.6, d: 1.1, at: [-4.3, 0, -0.9], cw: 1024, tag: "Магмын байрлалын бүдүүвч зүсэлт — дарж томоор харах" });
  sec.top((c, W, H) => { c.fillStyle = "#7a8a5a"; c.fillRect(0, 0, W, H); });
  X.add(K.sculpt("gm-furn", (s) => s.rbox(2.4, 0.5, 2.0, 0.08, 0, 0, 0, "#374151").cyl(1.0, 1.05, 0.12, 0, 0.5, 0, "#1f2937").box(0.5, 0.18, 0.04, 0.6, 0.15, 1.0, "#111827")), 0.2, 0, 0.1);
  const amp = X.cyl(0.95, 0.95, 1.75, X.glass(), { seg: 40 }); amp.position.set(0.2, 0.6, 0.1); X.g.add(amp); amp.renderOrder = 4;
  const meltM = pm(X, RS, { c: "#ff8a2a", r: 0.4, e: "#ff6a00", ei: 1.6, op: 0.72 }); meltM.depthWrite = false;
  const melt = X.add(new T.Mesh(K.geo("gm-melt", () => CY(0.88, 0.88, 1.35, 40)), meltM), 0.2, 0.62, 0.1); melt.renderOrder = 3; X.tag(melt, "Хайлмал (магм) — дотор нь талст ургана");
  const cr = K.inst(K.boxGeo(), NC, { r: 0.45 }); const CP = Array.from({ length: NC }, (_, q) => { const R = rx(hash(17, q)), a = R() * TAU, rr = 0.8 * Math.sqrt(R());
    return [0.2 + Math.cos(a) * rr, 0.66 + R() * 1.2, 0.1 + Math.sin(a) * rr, R() * TAU, R()]; });
  const probe = K.rod(0.025, "#cbd5e1"); X.g.add(probe); K.seg(probe, [0.75, 2.5, 0.45], [0.55, 1.0, 0.25], 0.025);
  const tcs = lcd(X, 1.3, 0.42, [0.2, 0.25, 1.12], { px: 420, bg: "#1a0d05", fg: "#ffb36b" }); tcs.set(["—"]);
  mkTool(X, K, "pad", 4.0, 0, 0.3, 0, "Хөргөлтийн дараах дээж");
  const prod = specimen(X, K, RS, { v: 1, s: 0.5 }); prod.g.position.set(4.0, 0.08, 0.3); X.g.add(prod.g); prod.g.visible = false; X.tag(prod.mesh, "Хөрч талстжсан чулуулаг (гарын дээж)");
  const rul = rulerMesh(X, RS, 2.0, 0.3); rul.position.set(4.0, 0.09, 1.45); X.g.add(rul); X.tag(rul, "Шугам (мм) — талстын хэмжээ");
  const lbl = K.label("", [4.0, 1.3, 0.3], { cls: "hot" }), lM = K.label("", [0.2, 2.75, 0.1]);
  const brd = K.board({ w: 8.2, h: 3.3, at: [0.3, 0, -3.1], y: 1.15, px: 1300, title: "Боуэны урвалын цуваа", draw: drawBoard });
  /* ---------- тооцоо ---------- */
  const tLiq = (si, w) => 1250 - 7 * (si - 45) - 20 * w, tSol = (si, w) => Math.max(640, 1100 - 13 * (si - 45) - 25 * w);
  // progress p (0…1) → T, талстжилт
  function stateAt(R0, p) {
    const T0 = tLiq(R0.si, R0.w) + 30, T1 = tSol(R0.si, R0.w) - 30, Tn = T0 - (T0 - T1) * p, Tl = T0 - 30, Ts = T1 + 30, mo = modeOf(R0.si), am = {};
    for (const m of BMK) { const ts = Math.min(BMN[m][1], Tl), pr = mo[m] > 0 ? clamp((ts - Tn) / Math.max(1, ts - Ts), 0, 1) : 0; am[m] = mo[m] * pr; }
    if (mo.ol < 0.5 && R0.si < 60) { const tr = clamp((1200 - Tn) / 80, 0, 1) * clamp((Tn - 1000) / 80, 0, 1); am.ol = 10 * (1 - (R0.si - 45) / 15) * tr; }
    const an = clamp(90 - (1200 - Tn) * 0.15 - (R0.si - 45) * 1.3, 5, 90), fc = clamp((Tl - Tn) / Math.max(1, Tl - Ts), 0, 1);
    return { T: Tn, am, an, fc, T0, T1, Tl, Ts };
  }
  const geoYr = (R0, s) => { const lr = SLR[R0.set], dT = s.T0 - s.T; if (R0.two && lr > 0) { const d1 = Math.min(dT, (s.Tl - s.Ts) * 0.3 + 30); return d1 / 10 ** -1.5 + Math.max(0, dT - d1) / 10 ** lr; }
    return dT / 10 ** lr; };
  let curS = null, curR = null;
  function preview() { const v = 0.9 + 0.2 * rx(hash(st.seed, 21, st.runs.length))(); curR = igRock(+P.sio2, +P.h2o, P.set, P.two, v); }
  function crystals3d(R0, s, r) {
    const tot = BMK.reduce((a, m) => a + modeOf(R0.si)[m], 0) || 1, mo = modeOf(R0.si), list = BMK.filter((m) => mo[m] > 0.3 || (m === "ol" && s.am.ol > 0));
    const Lv = (L) => 0.025 * (Math.max(L, 0.05) / 0.1) ** 0.42, n = r.L > 0 || r.Lp > 0 ? clamp(Math.round(40 + 180 * (1 - LG(Math.max(r.L || 0.05, 0.1) / 0.1) / 2.3)), 30, NC) : 0;
    let q = 0; const cum = []; let acc = 0; for (const m of list) { acc += (m === "ol" && mo.ol < 0.5 ? 10 : mo[m]) / tot; cum.push([m, acc]); }
    for (let i = 0; i < NC; i++) {
      const [x, y, z, ry, u] = CP[i], pick = cum.find((c0) => u * acc <= c0[1]) || cum[cum.length - 1], m = pick ? pick[0] : "pl";
      const ph = r.Lp > 0 && i < 26, big = ph ? Lv(r.Lp) : Lv(r.L), fr = mo[m] > 0 ? s.am[m] / Math.max(0.5, mo[m]) : clamp(s.am[m] / 10, 0, 1);
      if (i >= n || !(fr > 0.02) || (!ph && r.L === 0)) { cr.hide(i); continue; } const sz = big * Math.cbrt(fr), sh = BMN[m][3], ax = sh === "lath" || sh === "prism" ? 2.4 : 1;
      cr.set(i, x, y - sz * 0.4, z, sz * ax, sz * (sh === "flake" ? 0.35 : 0.8), sz, ry); cr.color(i, BMN[m][2]); q++;
    }
    return q;
  }
  function meltLook(s, done) {
    const f = clamp((s.T - 640) / 600, 0, 1); meltM.emissive.copy(X.col(KIT.mixc("#7a1500", "#ffb347", f))); meltM.emissiveIntensity = done ? 0 : 0.25 + 1.8 * f * (1 - s.fc * 0.6);
    meltM.color.copy(X.col(done ? "#3a3634" : KIT.mixc("#4a1a0a", "#ff8a2a", f))); meltM.opacity = done ? 0.55 : 0.72;
  }
  function apply() {
    const R0 = st.run || (st.last >= 0 ? runObj(st.runs[st.last]) : null);
    if (!R0) { preview(); for (let i = 0; i < NC; i++) cr.hide(i); meltLook({ T: tLiq(+P.sio2, +P.h2o) + 30, fc: 0 }, false); tcs.set([`${nf(tLiq(+P.sio2, +P.h2o) + 30, 0)} °C`, "хөргөхөд бэлэн"]);
      prod.g.visible = false; lbl.show(false); lM.set(`SiO₂ ${nf(+P.sio2, 0)} % · ${SICN[siCls(+P.sio2)]}`); brd.dirty(); return; }
    const p = st.run ? st.run.p : 1, s = stateAt(R0, p), r = igRock(R0.si, R0.w, R0.set, R0.two, R0.v); curS = s; curR = r; crystals3d(R0, s, r); meltLook(s, p >= 1);
    tcs.set([`${nf(s.T, 0)} °C`, `${yrs(geoYr(R0, s))} · ${nf(s.fc * 100, 0)} % талст`]); lM.set(`SiO₂ ${nf(R0.si, 0)} % · ${SICN[siCls(R0.si)]}`);
    if (p >= 1) { prod.set(igSpec(R0.si, r), hash(st.seed, 23, st.last), st.last % 6); prod.g.visible = true; lbl.show(true); lbl.set(r.L > 0 ? `талст ≈ ${nf(r.L, r.L < 1 ? 2 : 1)} мм` : TEXN[r.tex]); }
    else { prod.g.visible = false; lbl.show(false); } brd.dirty();
  }
  const runObj = (q) => ({ set: q[0], si: q[1], w: q[2], two: q[3], v: q[9] || 1, p: 1 });
  function start() {
    if (st.run) { X.note("Хөргөлт явагдаж байна — «Шууд дуусгах» эсвэл хүлээнэ үү", true); return; }
    const v = 0.9 + 0.2 * rx(hash(st.seed, 21, st.runs.length))(); st.run = { set: P.set, si: +P.sio2, w: +P.h2o, two: P.two ? 1 : 0, v: +v.toFixed(3), p: 0, nat: 1 };
    if (P.two && SLR[P.set] <= 0) X.note("Хоёр үе шат зөвхөн гүехэн/гадаргын байрлалд утгатай (гүнд эхэлж, дээш гарч хөрнө)"); X.step(0); apply();
  }
  function finish(nat) {
    const R0 = st.run; if (!R0) return; const r = igRock(R0.si, R0.w, R0.set, R0.two, R0.v), s = stateAt(R0, 1);
    st.runs.push([R0.set, R0.si, R0.w, R0.two, SLR[R0.set], +r.L.toFixed(3), r.tex, r.k, "", R0.v, nat && R0.nat ? 1 : 0]); if (st.runs.length > 30) st.runs.shift();
    st.last = st.runs.length - 1; st.run = null;
    if (r.L > 0) X.plot(r.c >= 3 ? 0 : r.c === 2 ? 1 : 2, SLR[R0.set], +r.L.toFixed(3));
    X.row([SETN[R0.set].split(" (")[0], nf(R0.si, 0), nf(R0.w, 1), r.L > 0 ? nf(r.L, r.L < 1 ? 2 : 1) : "—", TEXN[r.tex], yrs(geoYr(R0, s)), "?"]);
    X.step(r.tex === "porph" || r.tex === "glass" || r.tex === "ves" ? 3 : 1); apply(); X.note(`Хөрч дууслаа: ${TEXN[r.tex]}${r.L > 0 ? `, талст ≈ ${nf(r.L, r.L < 1 ? 2 : 1)} мм` : ""} — нэрийг нь сонгоно уу`);
  }
  function name() {
    if (st.last < 0) { X.note("Эхлээд хайлмалыг хөргөнө үү", true); return; } if (!ROCK[P.nm]) { X.note("«Нэр»-ээс чулуулгийг сонгоно уу", true); return; }
    const q = st.runs[st.last]; if (q[8]) { X.note("Энэ дээжийг аль хэдийн нэрлэсэн — шинээр хөргөнө үү"); return; } q[8] = P.nm; const okk = P.nm === q[7];
    X.row(["Нэрлэх", nf(q[1], 0), "", "", ROCK[P.nm].n, "", okk ? "✓ зөв" : `✗ (${ROCK[q[7]].n})`]); X.note(okk ? `✓ ${ROCK[P.nm].n}` : `✗ Энэ нь ${ROCK[q[7]].n}`, !okk); X.step(4);
  }
  function drawBoard(c, W, H) {
    const R0 = st.run || (st.last >= 0 ? runObj(st.runs[st.last]) : { si: +P.sio2, w: +P.h2o, set: P.set, two: P.two ? 1 : 0, p: 0 }), s = curS && (st.run || st.last >= 0) ? curS : stateAt(R0, 0);
    boardHead(c, W, "Боуэны урвалын цуваа", `T = ${nf(s.T, 0)} °C · Pl: An${nf(s.an, 0)}`);
    const y0 = 90, y1 = H - 70, Ty = (T) => y0 + (1250 - clamp(T, 650, 1250)) / 600 * (y1 - y0);
    c.fillStyle = "#fff7ed"; c.fillRect(110, y0 - 10, 700, y1 - y0 + 20);
    for (let T0 = 1200; T0 >= 700; T0 -= 100) { const y = Ty(T0); c.fillStyle = "#e2e8f0"; c.fillRect(110, y, 700, 1.5); ctext(c, T0 + " °C", 16, y, { s: 20, c: "#64748b" }); }
    const pos = { ol: [220, 1200], px: [270, 1100], hb: [320, 1000], bt: [370, 900], pl: [640, 1180], kf: [460, 820], mu: [460, 760], qz: [460, 715] }, mo = modeOf(R0.si);
    c.strokeStyle = "#94a3b8"; c.lineWidth = 4; c.beginPath(); c.moveTo(220, Ty(1200)); c.lineTo(370, Ty(900)); c.lineTo(460, Ty(840)); c.moveTo(640, Ty(1180)); c.lineTo(640, Ty(880)); c.lineTo(460, Ty(840));
    c.lineTo(460, Ty(715)); c.stroke();
    ctext(c, "Тасралттай салаа", 150, y0 + 6, { s: 20, c: "#475569", w: 600 }); ctext(c, "Тасралтгүй салаа", 560, y0 + 6, { s: 20, c: "#475569", w: 600 });
    for (const m of BMK) { const [x, T0] = pos[m], y = m === "pl" ? Ty(1180) : Ty(T0), a = s.am[m] || 0, on = a > 0.3, has = mo[m] > 0.3 || (m === "ol" && a > 0.3);
      c.fillStyle = on ? BMN[m][2] : has ? "#f1f5f9" : "#f8fafc"; c.strokeStyle = has ? "#334155" : "#cbd5e1"; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 15, 0, TAU); c.fill(); c.stroke();
      ctext(c, `${BMN[m][0]}${has ? ` ${nf(a, 0)} %` : ""}`, x + 24, y, { s: 21, c: has ? "#0f172a" : "#94a3b8", w: on ? 800 : 600, max: 190 }); }
    ctext(c, "Ca-плагиоклаз", 662, Ty(1150), { s: 18, c: "#64748b" }); ctext(c, "Na-плагиоклаз", 662, Ty(900), { s: 18, c: "#64748b" });
    c.fillStyle = "#dc2626"; c.fillRect(110, Ty(s.T) - 2, 700, 4); ctext(c, "T хайлмал", 812, Ty(s.T), { s: 19, c: "#dc2626", a: "right" });
    const bx = 860, bw = W - bx - 24; ctext(c, "SiO₂, % (масс)", bx, y0, { s: 22, c: "#1e3a8a" }); const SB = [[40, 45, "#14532d"], [45, 52, "#365314"], [52, 63, "#78716c"], [63, 69, "#d6a68a"], [69, 77, "#f2c4b0"]];
    for (const [a, b, col] of SB) { const xa = bx + (a - 40) / 37 * bw, xb = bx + (b - 40) / 37 * bw; c.fillStyle = col; c.fillRect(xa, y0 + 24, xb - xa, 38); }
    const xs = bx + (clamp(R0.si, 40, 77) - 40) / 37 * bw; c.fillStyle = "#dc2626"; c.beginPath(); c.moveTo(xs, y0 + 64); c.lineTo(xs - 10, y0 + 84); c.lineTo(xs + 10, y0 + 84); c.fill();
    ctext(c, `${nf(R0.si, 0)} % — ${SICN[siCls(R0.si)]}`, bx, y0 + 108, { s: 22, w: 800, max: bw });
    const r = st.run || st.last >= 0 ? igRock(R0.si, R0.w, R0.set, R0.two, R0.v || 1) : curR || igRock(R0.si, R0.w, R0.set, R0.two, 1);
    const lines = [`Байрлал: ${SETN[R0.set] || ""}`, `Хөргөлт: 10^${nf(SLR[R0.set], 1)} °C/жил`, `Талстжилт: ${nf(s.fc * 100, 0)} %`, st.run ? "Ширхэглэл: …" : `Ширхэглэл: ${TEXN[r.tex]}`,
      st.run ? "" : r.L > 0 ? `Талст ≈ ${nf(r.L, r.L < 1 ? 2 : 1)} мм` : ""];
    lines.forEach((t, q) => ctext(c, t, bx, y0 + 150 + q * 40, { s: 21, c: "#334155", max: bw }));
  }
  function score() {
    const R = st.runs, byC = {}; for (const q of R) { const c = siCls(q[1]); (byC[c] ||= []).push(q[5]); }
    const c2 = Object.values(byC).some((a) => a.some((L) => L >= 5) && a.some((L) => L > 0 && L < 1)), c3 = Object.keys(byC).length >= 3, c4 = R.some((q) => q[10]);
    const nOk = R.filter((q) => q[8] && q[8] === q[7]).length, c6 = R.some((q) => q[6] === "porph" || q[6] === "glass" || q[6] === "ves"), c7 = R.filter((q) => q[5] > 0).length >= 4;
    const sc0 = (R.length >= 4 ? 10 : 0) + (c2 ? 20 : 0) + (c3 ? 15 : 0) + (c4 ? 10 : 0) + Math.min(25, nOk * 5) + (c6 ? 10 : 0) + (c7 ? 10 : 0);
    const co = R.filter((q) => q[5] >= 5).map((q) => q[5]), fi = R.filter((q) => q[5] > 0 && q[5] < 1).map((q) => q[5]);
    X.result(`<b>Дүгнэлт — ${sc0}/100</b><br>${ok(R.length >= 4)} ${R.length} удаа хөргөсөн (≥ 4, 10)<br>${ok(c2)} Нэг найрлагад бүдүүн (≥ 5 мм) ба нарийн (< 1 мм) талст гаргасан — хөргөлтийн хурдны нөлөө (20)` +
      (co.length && fi.length ? ` — ${nf(Math.max(...co), 1)} мм ба ${nf(Math.min(...fi), 2)} мм` : "") + `<br>${ok(c3)} ${Object.keys(byC).length} SiO₂-ийн ангид туршсан (≥ 3, 15)<br>` +
      `${ok(c4)} Боуэны цувааг эхнээс нь дуустал ажигласан (10)<br>${ok(nOk >= 3)} Зөв нэрлэсэн: ${nOk} (× 5, ≤ 25)<br>${ok(c6)} Порфир, шилэн эсвэл цэврүүт ширхэглэл гаргасан (10)<br>` +
      `${ok(c7)} «Талст ~ хөргөлтийн хурд» графикт ≥ 4 цэг (10)<br>Лавлах: интрузив (гранит, габбро) — талст мм–см, эффузив (базальт, риолит) < 1 мм, обсидиан — шил.`);
    X.step(5);
  }
  const Ld = () => st.runs[st.last];
  return {
    title: "Магмын чулуулаг: хөргөлтийн хурд ба талст, Боуэны цуваа, SiO₂-ийн ангилал",
    goal: "Хайлмалыг өөр өөр <b>байрлал</b>-д (батолит, дайк, силл, лаав, огцом хөргөлт) хөргөж <b>хөргөлтийн хурд ба талстын хэмжээ</b>-ний холбоог хэмжих; <b>Боуэны урвалын цуваа</b>-аар эрдэс " +
      "талстжих дарааллыг ажиглах; <b>SiO₂</b>-ийн агуулгаар хэт суурилаг–хүчиллэг ангилж, интрузив ба эффузив хосыг (габбро–базальт, гранит–риолит) зөв нэрлэх.",
    kit: ["Хайлмалын эс (кварцан ампул, зуух)", "Термопар (°C)", "Магмын байрлалын бүдүүвч зүсэлт", "SiO₂ ба H₂O-ийн тохиргоо", "Шугам (мм), гарын дээж", "Боуэны цувааны самбар"],
    theory: "<b>Хөргөлтийн хурд</b>: удаан (гүнд, 10⁻³ °C/жил) — цөөн том талст (интрузив, фанерит); хурдан (лаав, 10³–10⁴ °C/жил) — олон жижиг талст (эффузив, афанит); огцом — шил. " +
      "Загвар: L ≈ 10<sup>0.1 − 0.3·lg v</sup>·(1 + 0.15·H₂O) мм (сургалтын утга). Хоёр үе шат — <b>порфир</b>.<br>" +
      "<b>Боуэны цуваа</b>: тасралттай — оливин → пироксен → амфибол → биотит; тасралтгүй — Ca-плагиоклаз → Na-плагиоклаз; дараа нь К-хээрийн жонш → мусковит → кварц. " +
      "Эрт талстжсан оливин хайлмалтай урвалд орж пироксен болдог.<br><b>SiO₂</b> (масс %): < 45 хэт суурилаг (перидотит/коматиит), 45–52 суурилаг (габбро/базальт), 52–63 дунд (диорит/андезит), " +
      "63–69 дунд-хүчиллэг (гранодиорит/дацит), > 69 хүчиллэг (гранит/риолит). Ус хайлмалын температурыг бууруулна. T, найрлага — ойролцоо, сургалтын утга.",
    safety: "Бодит хайлмалын туршилт (> 1000 °C) зөвхөн тусгай зуух, халуунд тэсвэртэй хувцас, нүүрний хамгаалалттай хийгдэнэ. Галт уулын идэвхтэй бүсэд хий (SO₂, CO₂), " +
      "лаавын урсгал, нурангийн аюултай — зөвхөн зөвшөөрөгдсөн зам, хамгаалах маск, багтайгаар ажиллана.",
    steps: ["Байрлал, SiO₂, H₂O-г сонгож «Хөргөх» — эрдэс Боуэны дарааллаар талстжихыг ажиглана.", "Нэг найрлагыг батолит ба лаавад хөргөж талстын хэмжээг харьцуулна.",
      "SiO₂-ийг 45 → 75 % хүртэл өөрчилж, суурилаг, дунд, хүчиллэг хайлмалыг хөргөнө.", "Хоёр үе шаттай (порфир) ба огцом хөргөлтийг (шил, цэврүүт) туршина.",
      "Гарсан чулуулгийн нэрийг сонгож «Нэрлэх».", "«Дүгнэлт» — оноо, «талст ~ хөргөлтийн хурд» график."],
    params: [
      { k: "set", n: "Байрлал", opts: SETS.map((q) => [q[0], q[1]]), v: "bath" },
      { k: "sio2", n: "SiO₂ агуулга", u: "%", min: 42, max: 76, step: 1, v: 72 },
      { k: "h2o", n: "Ус (H₂O)", u: "%", min: 0, max: 6, step: 0.5, v: 1 },
      { k: "two", n: "Хоёр үе шаттай хөргөлт (гүнд → гадарга)", bool: true, v: false },
      { k: "spd", n: "Үзүүлэх хурд", u: "×", min: 0.5, max: 4, step: 0.5, v: 1 },
      { k: "nm", n: "Нэр", opts: [["none", "— чулуулгийн нэр —"]].concat(IGN.map((k) => [k, ROCK[k].n])), v: "none" },
    ],
    actions: [{ k: "cool", n: "Хөргөх", icon: "play", pri: true }, { k: "fin", n: "Шууд дуусгах", icon: "zap" }, { k: "name", n: "Нэрлэх", icon: "tag" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Хөргөлтийн хурд, lg(°C/жил)", y: "Талстын хэмжээ, мм", type: "scatter", logy: true, xr: [-4, 6],
      series: [{ n: "Хүчиллэг (SiO₂ ≥ 63 %)", c: "#e11d48" }, { n: "Дунд", c: "#78716c" }, { n: "Суурилаг", c: "#15803d" }] },
    cols: ["Байрлал", "SiO₂, %", "H₂O, %", "Талст, мм", "Ширхэглэл", "Хугацаа", "Нэр"],
    view: K.view({ w: SM ? 13.5 : 15, h: 7.6, target: [0, SM ? 2.0 : 1.4, 0], dir: [0, 0.75, 1] }),
    reset() { st.seed = seed0(); st.runs = []; st.run = null; st.last = -1; X.clearRows(); X.result(null); X.plotClear(); sec.draw((c, W, H) => drawSection(c, W, H, P.set)); apply(); },
    onParam(k) { if (k === "set") { sec.draw((c, W, H) => drawSection(c, W, H, P.set)); if (!st.run) { st.last = -1; apply();
      } } else if (k === "sio2" || k === "h2o" || k === "two") { if (!st.run) { st.last = -1; apply(); } X.step(2); } },
    onAction(k) { if (k === "cool") start(); else if (k === "fin") { if (st.run) { st.run.nat = 0; finish(false); } else X.note("Хөргөлт эхлээгүй байна", true); } else if (k === "name") name();
      else if (k === "chk") score(); },
    tick(dt) {
      dt = clamp(dt, 0, 0.05); if (!st.run) return; st.run.p = Math.min(1, st.run.p + dt * +P.spd / 9); if (st.run.p >= 1) finish(true); else apply();
    },
    read: () => { const R0 = st.run || (st.last >= 0 ? runObj(st.runs[st.last]) : null), s = R0 ? stateAt(R0, st.run ? st.run.p : 1) : null, r = R0 ? igRock(R0.si, R0.w, R0.set, R0.two,
      R0.v) : curR || igRock(+P.sio2, +P.h2o, P.set, P.two, 1);
      return [["Температур", nf(s ? s.T : tLiq(+P.sio2, +P.h2o) + 30, 0), "°C"], ["Талстжилт", nf(s ? s.fc * 100 : 0, 0), "%"], ["Хөргөлтийн хурд", "10^" + nf(SLR[R0 ? R0.set : P.set], 1), "°C/жил"],
        ["Талстын хэмжээ", st.run || !R0 ? "—" : r.L > 0 ? nf(r.L, r.L < 1 ? 2 : 1) : "талстгүй", st.run || !R0 || !(r.L > 0) ? "" : "мм"], ["Ширхэглэл", st.run || !R0 ? "—" : TEXN[r.tex]],
        ["Хөргөсөн удаа", String(st.runs.length)], ["Сүүлийн нэр", Ld()?.[8] ? ROCK[Ld()[8]].n : "—"]]; },
    busy: () => !!st.run,
    snap: () => pack({ seed: st.seed, runs: st.runs, last: st.last, run: st.run }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed;
      st.runs = arr(s.runs, 30).filter((q) => Array.isArray(q) && q.length >= 11).map((q) => [oneOf(q[0], SETK, "bath"), num(q[1], 42, 76, 60), num(q[2], 0, 6, 0), q[3] ? 1 : 0, num(q[4], -4, 7, 0),
        num(q[5], 0, 100, 0), oneOf(q[6], Object.keys(TEXN), "fine"), oneOf(q[7], IGN, "basalt"), oneOf(q[8], IGN, ""), num(q[9], 0.8, 1.2, 1), q[10] ? 1 : 0]);
      st.last = Math.round(num(s.last, -1, st.runs.length - 1, st.runs.length - 1)); const r = s.run;
      st.run = r && typeof r === "object" ? { set: oneOf(r.set, SETK, "bath"), si: num(r.si, 42, 76, 60), w: num(r.w, 0, 6, 0), two: r.two ? 1 : 0, v: num(r.v, 0.8, 1.2, 1), p: num(r.p, 0, 0.999, 0),
        nat: r.nat ? 1 : 0 } : null;
      sec.draw((c, W, H) => drawSection(c, W, H, P.set)); apply();
    },
    dispose() { RS.dispose(); },
  };
};

/* ======================= sed — элэгдэл, зөөгдөл, тунах, давхарлал, литификац ======================= */
// Удден–Вентвортын ангилал: [түлхүүр, нэр, муж (мм), төлөөлөх D (мм), өнгө]
const WC = [["clay", "Шавар", "< 0.004", 0.002, "#7a6a5a"], ["silt", "Тоосонцор", "0.004–0.063", 0.03, "#9a8a76"], ["vfs", "Маш нарийн элс", "0.063–0.125", 0.09, "#c2ab88"],
  ["fs", "Нарийн элс", "0.125–0.25", 0.18, "#cfb48a"], ["ms", "Дунд элс", "0.25–0.5", 0.35, "#d6b98a"], ["cs", "Бүдүүн элс", "0.5–1", 0.7, "#c9a473"], ["vcs", "Маш бүдүүн элс", "1–2", 1.4, "#b8935f"],
  ["gran", "Сайр", "2–4", 3, "#a08466"], ["peb", "Хайрга", "4–64", 12, "#8d8378"]];
const WK = WC.map((q) => q[0]), WBY = Object.fromEntries(WC.map((q) => [q[0], q])), WB = [0, 0.004, 0.063, 0.125, 0.25, 0.5, 1, 2, 4, 64];
const wcOf = (D) => { for (let k = 0; k < WC.length; k++) if (D < WB[k + 1]) return WK[k]; return "peb"; };
const nuT = (T) => 1.79e-6 / (1 + 0.0337 * T + 0.000221 * T * T); // усны кинематик зуурамтгай чанар, м²/с (Пуазейль)
const wFC = (Dmm, T) => { const D = Dmm / 1000, R = 1.65, g = 9.81; return R * g * D * D / (18 * nuT(T) + Math.sqrt(0.75 * R * g * D ** 3)); }; // Фергюсон–Чёрч (2004), C₁ = 18, C₂ = 1
const wSt = (Dmm, T) => { const D = Dmm / 1000; return 1.65 * 9.81 * D * D / (18 * nuT(T)); };
const Uer = (D) => 25 * Math.sqrt((D / 0.3) ** -0.9 + D / 0.3), Udp = (D) => (D >= 2 ? 0.7 * Uer(D) : 0.7 * Uer(2) * (D / 2)); // Хюльстрём (1 м гүн), см/с — ойролцоо
const FLC = ["clay", "fs", "cs", "gran", "peb"];
const MIX = { river: [["Голын хурдас (элс, хайрга)", ""], { ms: 0.2, cs: 0.25, vcs: 0.2, gran: 0.2, peb: 0.15 }], fine: [["Нуурын хурдас (шавар, тоосонцор)", ""], { clay: 0.4, silt: 0.4, vfs: 0.2 }],
  all: [["Бүх ангилал тэнцүү", ""], Object.fromEntries(WK.map((k) => [k, 1 / 9]))] };
const HC = 1.0, TV = (t) => 0.6 + 1.2 * LG(1 + t), TR = (v) => 10 ** ((v - 0.6) / 1.2) - 1; // баганын өндөр (м) · дэлгэцийн хугацаа ↔ бодит хугацаа (лог)
M.sed = (X, K, B, G) => {
  const RS = res(), P = X.p, SM = K.small, NP = SM || G.low ? 90 : 160;
  const st = { seed: seed0(), meas: [], beds: [], fl: [], lith: [], ans: "", mv: 0, drop: null };
  const unkD = () => +(10 ** (LG(0.07) + rx(hash(st.seed, 31))() * (LG(8) - LG(0.07)))).toFixed(3);
  /* ---------- суваг (Хюльстрём) ---------- */
  X.add(K.sculpt("gm-flume", (s) => s.rbox(4.9, 0.55, 1.0, 0.04, 0, 0, 0, "#475569").box(4.8, 0.06, 0.82, 0, 0.55, 0, "#94a3b8").box(0.5, 0.5, 0.6, -2.7, 0, 0, "#1e3a8a")
    .cyl(0.05, 0.05, 0.6, -2.55, 0.5, 0, "#64748b", { rz: -Math.PI / 2 })), -0.4, 0, 0.5);
  [-0.4, 0.4].forEach((z) => { const w = X.box(4.8, 0.5, 0.025, X.glass()); w.position.set(-0.4, 0.61, 0.5 + z); w.renderOrder = 4; X.g.add(w); });
  const wat = X.add(X.box(4.78, 0.42, 0.78, "#5aa0d8", { op: 0.35, r: 0.1 }), -0.4, 0.61, 0.5); wat.renderOrder = 3; X.tag(wat, "Хюльстрёмийн суваг — урсгалын хурдыг гулсуураар өөрчилнө");
  const FG = K.inst(K.ballGeo(), FLC.length * 12, { r: 0.8 }), FD = FLC.map((k, c) => { const D = WBY[k][3], r = clamp(0.018 + 0.03 * LG(D / 0.002) / 3.8, 0.018, 0.07);
    return Array.from({ length: 12 }, (_, q) => { const R = rx(hash(41, c, q)); return { x0: -2.35 + c * 0.82 + R() * 0.55, z: 0.5 + (R() - 0.5) * 0.6, r, ph: R() }; }); });
  FLC.forEach((k, c) => { for (let q = 0; q < 12; q++) FG.color(c * 12 + q, WBY[k][4]); const t = K.text(WBY[k][1], { h: 0.12, color: "#f8fafc", bg: "#334155" }); t.rotation.x = -0.6;
    t.position.set(-2.1 + c * 0.82, 0.12, 1.03); X.g.add(t); });
  const flow = G.parts(SM ? 40 : 80, { size: 0.03, color: "#dbeafe" }), fU = lcd(X, 0.9, 0.26, [1.3, 0.3, 1.02], { px: 340 }); fU.set(["—"]);
  /* ---------- тунах багана ---------- */
  X.add(K.sculpt("gm-col", (s) => s.rbox(1.4, 0.16, 1.4, 0.05, 0, 0, 0, "#334155").cyl(0.03, 0.03, 4.9, -0.6, 0.16, -0.55, "#94a3b8", { m: 1 }).box(0.9, 0.06, 0.08, -0.25, 4.6, -0.55, "#94a3b8", { m: 1 })),
    -5.0, 0, -0.6);
  const tube = X.cyl(0.4, 0.4, 4.55, X.glass(), { seg: 32, open: true }); tube.position.set(-5.0, 0.16, -0.6); tube.renderOrder = 4; X.g.add(tube);
  const twM = K.own("#6fb2e6", { r: 0.1, op: 0.3 }), tw = X.add(new T.Mesh(K.geo("gm-tw", () => CY(0.38, 0.38, 4.3, 32)), twM), -5.0, 0.18, -0.6); tw.renderOrder = 3;
  X.tag(tw, "Тунах багана (ус, 1.00 м) — дарж сонгосон ширхгийг унагана", () => drop());
  const scl = rulerMesh(X, RS, 4.3, 0.3); scl.rotation.set(0, 0, Math.PI / 2); scl.position.set(-5.52, 2.33, -0.18); X.g.add(scl);
  const beds = K.inst(K.geo("gm-bed", () => CY(0.37, 0.37, 1, 32)), 60, { r: 0.95 }), fall = G.parts(NP, { size: 0.055, color: "#d6b98a" });
  const sw = lcd(X, 1.0, 0.3, [-3.85, 0.3, 0.55], { px: 360, rx: -0.5 }); sw.set(["0.0 с"]);
  /* ---------- булагдлын багана ---------- */
  X.add(K.sculpt("gm-core", (s) => s.rbox(1.3, 0.14, 1.3, 0.05, 0, 0, 0, "#3f3f46").rbox(1.2, 0.1, 1.2, 0.04, 0, 3.4, 0, "#71717a")), 5.1, 0, -0.6);
  const ram = X.add(X.cyl(0.42, 0.42, 0.3, "#52525b", { m: 0.7, r: 0.3 }), 5.1, 3.1, -0.6); X.tag(ram, "Булагдлын даралт (давхрагын жин)");
  [-0.55, 0.55].forEach((x) => { const r = X.cyl(0.04, 0.04, 3.3, "#a1a1aa", { m: 0.8 }); r.position.set(5.1 + x, 0.12, -0.6); X.g.add(r); });
  const core = K.inst(K.geo("gm-bed", () => CY(0.37, 0.37, 1, 32)), 60, { r: 0.9 }), zl = lcd(X, 1.1, 0.3, [5.1, 0.3, 0.12], { px: 380, rx: -0.4 }); zl.set(["0 км"]);
  const lbl = K.label("", [5.1, 3.6, -0.6], { cls: "hot" }), lT = K.label("", [-5.0, 5.1, -0.6]);
  const brd = K.board({ w: 7.8, h: 3.3, at: [0, 0, -3.25], y: 1.3, px: 1400, title: "Хюльстрём ба нягтрал", draw: drawBoard });
  /* ---------- тооцоо ---------- */
  const DOf = (k) => (k === "unk" ? unkD() : WBY[k]?.[3] || 0.35);
  const bedFr = (b, q) => { const base = MIX[b[0]]?.[1] || MIX.all[1], R = rx(hash(st.seed, 51, q)), o = {}; let s = 0; for (const k of WK) { const v = (base[k] || 0) * (0.7 + 0.6 * R()); o[k] = v; s += v; }
    for (const k of WK) o[k] /= s || 1; return o; };
  function bedInfo(fr, z, cem) {
    const sand = (fr.vfs || 0) + (fr.fs || 0) + (fr.ms || 0) + (fr.cs || 0) + (fr.vcs || 0) + (fr.gran || 0) + (fr.peb || 0), mud = (fr.clay || 0) + (fr.silt || 0);
    const p0 = 0.49 * sand + 0.63 * mud, c = 0.27 * sand + 0.51 * mud, ph = p0 * Math.exp(-c * z) * (1 - cem / 100), lith = ph < 0.15 || cem >= 50;
    const nm = (fr.gran || 0) + (fr.peb || 0) > 0.3 ? "congl" : mud > 0.5 ? ((fr.clay || 0) > (fr.silt || 0) ? "shale" : "silt") : "sandst";
    return { p0, ph, lith, nm, h: (1 - p0) / Math.max(0.02, 1 - ph) };
  }
  const allBeds = () => (st.beds.length ? st.beds : [["river", -1], ["fine", -2], ["river", -3]]);
  function coreAvg() { const bs = allBeds(); let ph = 0, n = 0, lith = 0; const nm = {}; bs.forEach((b, q) => { const i = bedInfo(bedFr(b, b[1] ?? q), +P.z, +P.cem); ph += i.ph; n++; if (i.lith) lith++;
    nm[i.nm] = (nm[i.nm] || 0) + 1; }); const top = Object.entries(nm).sort((a, b) => b[1] - a[1])[0]?.[0] || "sandst"; return { ph: n ? ph / n : 0, lith: n && lith === n, nm: top }; }
  function drawCore() {
    const bs = allBeds(); let y = 0.15, q = 0; for (let b = 0; b < bs.length && q < 60; b++) { const fr = bedFr(bs[b], bs[b][1] ?? b), inf = bedInfo(fr, +P.z, +P.cem);
      const ks = WK.slice().reverse().filter((k) => fr[k] > 0.01); for (const k of ks) { if (q >= 60) break; const hh = 0.42 * fr[k] / Math.max(0.6, inf.h * 0.9 + 0.1) * (1 - inf.p0) / Math.max(0.05, 1 - inf.ph);
        const col = KIT.mixc(WBY[k][4], inf.lith ? "#5b4a3a" : "#ffffff", inf.lith ? 0.35 : 0.0); core.set(q, 5.1, y, -0.6, 1, Math.max(0.01, hh * 0.85), 1);
          core.color(q, +P.cem > 0 ? KIT.mixc(col, { cal: "#f5f5f4", sil: "#e2e8f0", fe: "#b45309" }[P.ct] || "#ffffff", +P.cem / 250) : col); y += hh * 0.85; q++; } }
    for (; q < 60; q++) core.hide(q); ram.position.y = y + 0.02 + (3.1 - y) * 0; const a = coreAvg();
    zl.set([`${nf(+P.z, 2)} км`, `φ = ${nf(a.ph * 100, 0)} %`]); lbl.set(a.lith ? ROCK[a.nm].n : "сул хурдас"); return a;
  }
  // суваг: урсгалын хурд, төлөв (гистерезис — элэгдсэн ширхэг U ≥ Ud үед зөөгдсөөр)
  function flState() { const U = +P.U; let mv = st.mv; FLC.forEach((k, c) => { const D = WBY[k][3], bit = 1 << c; if (U >= Uer(D)) mv |= bit; else if (U < Udp(D)) mv &= ~bit; }); st.mv = mv;
    fU.set([`U = ${nf(U, 0)} см/с`]); }
  const stN = (c) => { const D = WBY[FLC[c]][3], U = +P.U, m = st.mv >> c & 1; return U >= Uer(D) ? "элэгдэнэ" : m ? "зөөгдөнө" : U < Udp(D) ? "тунана" : "хөдлөхгүй"; };
  function drop() {
    if (st.drop) { X.note("Ширхэг унаж байна — хүлээнэ үү", true); return; } const k = P.D, D = DOf(k), w = wFC(D, +P.T), t = HC / w, R = rx(hash(st.seed, 61, st.meas.length, st.beds.length));
    st.drop = { k, D: +D.toFixed(4), T: +P.T, t: +(t * (1 + (R() - 0.5) * 0.05) + (t < 20 ? 0.15 : 0)).toFixed(3), v: 0, mix: "" }; X.step(1); lT.set(k === "unk" ? "Үл мэдэгдэх ширхэг" : WBY[k][1]);
  }
  function pour() {
    if (st.drop) { X.note("Багана тогтоогүй байна — хүлээнэ үү", true); return; } if (st.beds.length >= 6) { X.note("Багана дүүрсэн (6 давхарга) — «Шинэ дээж»-ээр цэвэрлэнэ", true); return; }
    st.drop = { k: "mix", D: 0, T: +P.T, t: 0, v: 0, mix: P.mix }; X.step(2); lT.set(MIX[P.mix][0][0]);
  }
  const bedTop = () => { let y = 0.2; st.beds.forEach(() => (y += 0.26)); return y; };
  function drawBeds(extra) {
    let q = 0, y = 0.2; const add = (fr, vis) => { for (const k of WK.slice().reverse()) { if (!(fr[k] > 0.01) || q >= 60) continue; const h = 0.26 * fr[k]; if (vis && !vis(k)) continue;
      beds.set(q, -5.0, y, -0.6, 1, Math.max(0.006, h), 1); beds.color(q, WBY[k][4]); y += h; q++; } };
    st.beds.forEach((b) => add(bedFr(b, b[1]))); if (extra) add(extra.fr, extra.vis); for (let i = q; i < 60; i++) beds.hide(i);
  }
  function score() {
    const M0 = st.meas, cls = new Set(M0.filter((m) => m[0] !== "unk").map((m) => m[0])), good = M0.filter((m) => { const D = DOf(m[0]); return Math.abs(HC / m[2] / wFC(D, m[1]) - 1) <= 0.1; }).length;
    const temp = Object.values(M0.reduce((o, m) => { (o[m[0]] ||= new Set()).add(m[1]); return o; }, {})).some((s) => s.size >= 2), Us = new Set(st.fl.map((f) => f[0])).size, hyst = st.fl.some((f) => f[2]);
    const c3 = st.ans && st.ans === wcOf(unkD()), lithOk = st.lith.some((l) => l[3]), sc0 = (cls.size >= 4 ? 20 : 0) + (good >= 3 ? 10 : 0) + (c3 ? 15 : 0) + (Us >= 3 ? 15 : 0) + (hyst ? 10 : 0) +
      (st.beds.length >= 2 ? 10 : 0) + (lithOk ? 10 : 0) + (temp ? 10 : 0);
    X.result(`<b>Дүгнэлт — ${sc0}/100</b><br>${ok(cls.size >= 4)} Тунах хурдыг ${cls.size} ангилалд хэмжсэн (≥ 4, 20)<br>${ok(good >= 3)} Онолын (Фергюсон–Чёрч) утгаас ±10 %-д: ${good} хэмжилт (≥ 3, 10)<br>` +
      `${ok(c3)} Үл мэдэгдэх ширхгийг хурдаар нь ангилсан${st.ans ? ` — таны хариу: ${esc(WBY[st.ans]?.[1] || "")}, жинхэнэ: ${esc(WBY[wcOf(unkD())][1])} (D = ${nf(unkD(), 3)} мм)` : ""} (15)<br>` +
      `${ok(Us >= 3)} Сувагт ${Us} өөр хурдаар бүртгэсэн (≥ 3, 15)<br>${ok(hyst)} Элэгдлийн хурдаас бага ч зөөгдсөөр байгаа ширхэг (гистерезис) ажигласан (10)<br>` +
      `${ok(st.beds.length >= 2)} ${st.beds.length} холимог асгаж үелсэн давхарлал үүсгэсэн (≥ 2, 10)<br>${ok(lithOk)} Булагдал, цементжилтээр чулуулаг болгосон (φ < 15 % эсвэл цемент ≥ 50 %, 10)<br>` +
      `${ok(temp)} Нэг ангиллыг 2 өөр температурт хэмжсэн (зуурамтгай чанарын нөлөө, 10)<br>` +
        `Лавлах (20 °C): дунд элс 0.35 мм — ${nf(wFC(0.35, 20) * 100, 1)} см/с, тоосонцор 0.03 мм — ${nf(wFC(0.03, 20) * 1000, 2)} мм/с.`);
    X.step(5);
  }
  function drawBoard(c, W, H) {
    boardHead(c, W, "Хюльстрёмийн диаграмм ба нягтрал", `U = ${nf(+P.U, 0)} см/с`);
    const x0 = 90, x1 = 690, y0 = 80, y1 = H - 60, X0 = (lgD) => x0 + (lgD + 3) / 5 * (x1 - x0), Y0 = (lgU) => y1 - (lgU + 1) / 4 * (y1 - y0);
    c.fillStyle = "#f8fafc"; c.fillRect(x0, y0, x1 - x0, y1 - y0);
    const curve = (f, col, lw) => { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); for (let q = 0; q <= 100; q++) { const lg = -3 + q * 0.05, y = Y0(LG(f(10 ** lg))); if (q) c.lineTo(X0(lg), y);
      else c.moveTo(X0(lg), y); } c.stroke(); };
    c.save(); c.beginPath(); c.rect(x0, y0, x1 - x0, y1 - y0); c.clip(); curve(Uer, "#b91c1c", 4); curve(Udp, "#1d4ed8", 4);
    c.fillStyle = "#dc2626"; c.fillRect(x0, Y0(LG(+P.U)) - 2, x1 - x0, 4); c.restore();
    ctext(c, "Элэгдэл", X0(-0.6), Y0(2.6), { s: 22, c: "#b91c1c", a: "center" }); ctext(c, "Зөөгдөл", X0(-1.6), Y0(1.2), { s: 22, c: "#475569", a: "center" });
    ctext(c, "Тунах", X0(0.8), Y0(-0.4), { s: 22, c: "#1d4ed8", a: "center" });
    for (const [lg, t] of [[-3, "0.001"], [-2, "0.01"], [-1, "0.1"], [0, "1"], [1, "10"], [2, "100"]]) ctext(c, t, X0(lg), y1 + 18, { s: 18, a: "center", c: "#64748b" });
    for (const [lg, t] of [[-1, "0.1"], [0, "1"], [1, "10"], [2, "100"], [3, "1000"]]) ctext(c, t, x0 - 8, Y0(lg), { s: 18, a: "right", c: "#64748b" });
    ctext(c, "D, мм", x1, y1 + 40, { s: 19, a: "right", c: "#334155" }); ctext(c, "U, см/с", x0 - 8, y0 - 14, { s: 19, a: "right", c: "#334155" });
    FLC.forEach((k, ci) => { const D = WBY[k][3], s0 = stN(ci), col = s0 === "элэгдэнэ" ? "#dc2626" : s0 === "зөөгдөнө" ? "#f59e0b" : "#16a34a"; c.fillStyle = col; c.beginPath();
      c.arc(X0(LG(D)), Y0(LG(+P.U)), 11, 0, TAU); c.fill(); });
    const bx = 740, bw = W - bx - 24, by0 = 90, by1 = H - 160, ZX = (z) => bx + z / 5 * bw, PY = (p) => by1 - p / 0.7 * (by1 - by0);
    ctext(c, "Сүвшил φ ~ гүн (Ати: φ = φ₀·e^(−c·z))", bx, 76, { s: 21, c: "#1e3a8a", max: bw }); c.fillStyle = "#f8fafc"; c.fillRect(bx, by0, bw, by1 - by0);
    const ath = (p0, cc, col) => { c.strokeStyle = col; c.lineWidth = 4; c.beginPath(); for (let q = 0; q <= 50; q++) { const z = q / 10, x = ZX(z), y = PY(p0 * Math.exp(-cc * z)); if (q) c.lineTo(x, y);
      else c.moveTo(x, y); } c.stroke(); };
    ath(0.49, 0.27, "#ca8a04"); ath(0.63, 0.51, "#57534e"); const a = coreAvg(); c.fillStyle = "#dc2626"; c.beginPath(); c.arc(ZX(+P.z), PY(a.ph), 11, 0, TAU); c.fill();
    ctext(c, "элс", ZX(4.6), PY(0.49 * Math.exp(-0.27 * 4.6)) - 18, { s: 19, c: "#a16207" }); ctext(c, "шавар", ZX(1.6), PY(0.63 * Math.exp(-0.51 * 1.6)) - 18, { s: 19, c: "#44403c" });
    for (const z of [0, 1, 2, 3, 4, 5]) ctext(c, z + " км", ZX(z), by1 + 18, { s: 17, a: "center", c: "#64748b" });
    const d = st.drop, m = st.meas[st.meas.length - 1];
    ctext(c, d ? (d.k === "mix" ? "Холимог тунаж байна…" : "Ширхэг унаж байна…") : m ? `Сүүлд: ${m[0] === "unk" ? "үл мэдэгдэх" : WBY[m[0]][1]}, t = ${nf(m[2], 2)} с → w = ${nf(HC / m[2], 4)} м/с` : "",
      bx, H - 116, { s: 21, c: "#334155", max: bw });
    ctext(c, `Давхарга: ${st.beds.length} · φ = ${nf(a.ph * 100, 0)} % · ${a.lith ? ROCK[a.nm].n : "сул хурдас"}`, bx, H - 76, { s: 21, c: "#0f172a", w: 800, max: bw });
  }
  function tickDrop(dt) {
    const d = st.drop; if (!d) return; d.v += dt * Math.max(0.5, +P.spd || 1); const Ht = 4.3, top = 4.4;
    if (d.k !== "mix") { const tv = TV(d.t), f = clamp(d.v / tv, 0, 1), y = top - (top - bedTop()) * f; for (let q = 0; q < 24; q++) { const a = q * 2.4, r = 0.05 + 0.18 * (hash(q, 7) / 4294967296);
        fall.set(q, -5.0 + Math.cos(a) * r, y + (q % 5) * 0.02, -0.6 + Math.sin(a) * r); fall.col(q, d.k === "unk" ? "#e2c48d" : WBY[d.k][4]); } for (let q = 24; q < NP; q++) fall.hide(q); fall.flush();
      sw.set([`${nf(f < 1 ? TR(d.v) : d.t, d.t < 100 ? 2 : 0)} с`, f < 1 ? "унаж байна" : "ёроолд хүрэв"]); void Ht;
      if (f >= 1) { st.drop = null; for (let q = 0; q < NP; q++) fall.hide(q); fall.flush(); st.lastDrop = [d.k, d.T, d.t]; X.note(`Ёроолд хүрэв: t = ${nf(d.t, 2)} с — «Хэмжилт бүртгэх»`); brd.dirty(); } return; }
    const fr = bedFr([d.mix, st.beds.length], st.beds.length), per = Math.floor(NP / WK.length); let maxv = 0;
    WK.forEach((k, ci) => { const tv = TV(HC / wFC(WBY[k][3], d.T)); maxv = Math.max(maxv, tv); const f = clamp(d.v / tv, 0, 1);
      for (let q = 0; q < per; q++) { const i = ci * per + q; if (f >= 1 || !(fr[k] > 0.01)) { fall.hide(i); continue; } const a = i * 2.4, r = 0.05 + 0.28 * (hash(i, 9) / 4294967296);
        fall.set(i, -5.0 + Math.cos(a) * r, 4.4 - (4.4 - bedTop()) * f + (q % 7) * 0.03, -0.6 + Math.sin(a) * r); fall.col(i, WBY[k][4]); } });
    fall.flush(); const vis = (k) => d.v >= TV(HC / wFC(WBY[k][3], d.T)); drawBeds({ fr, vis }); twM.opacity = 0.3 + 0.35 * (fr.clay || 0) * (d.v < maxv ? 1 : 0);
    sw.set([`${nf(TR(d.v), 0)} с`, "тунаж байна"]);
    if (d.v >= maxv) { st.beds.push([d.mix, st.beds.length]); st.drop = null; twM.opacity = 0.3; drawBeds(); drawCore(); X.row(["Асгалт", MIX[d.mix][0][0], "", "", "", `${st.beds.length}-р давхарга`]);
      X.note("Үелсэн (градацлаг) давхарга: доор бүдүүн, дээр нарийн ширхэг"); brd.dirty(); }
  }
  const lastW = () => (st.lastDrop ? HC / st.lastDrop[2] : NaN);
  function plotTheory() { const fc = [], sk = []; for (let lg = -2.7; lg <= 1.25; lg += 0.1) { const D = 10 ** lg; fc.push([+lg.toFixed(2), wFC(D, +P.T)]); if (D <= 0.6) sk.push([+lg.toFixed(2), wSt(D, +P.T)]); }
    X.plotSet(1, fc); X.plotSet(2, sk); X.plotSet(0, st.meas.filter((m) => m[0] !== "unk").map((m) => [+LG(WBY[m[0]][3]).toFixed(3), HC / m[2]])); }
  return {
    title: "Тунамал чулуулаг: элэгдэл, зөөгдөл, тунах хурд, давхарлал, литификац",
    goal: "Хюльстрёмийн сувагт урсгалын хурдаар ширхгийн <b>элэгдэл, зөөгдөл, тунах</b>-ыг ажиглах; тунах баганад Удден–Вентвортын ангиллын ширхгийн <b>тунах хурд</b>-ыг хэмжиж онолтой " +
      "(Фергюсон–Чёрч, Стокс) харьцуулах, үл мэдэгдэх ширхгийг ангилах; холимог асгаж <b>үелсэн давхарлал</b> үүсгэх; булагдал ба <b>цементжилт</b>-ээр хурдсыг чулуулаг болгох.",
    kit: ["Хюльстрёмийн суваг (насос, 5–300 см/с)", "Тунах багана (ус, 1.00 м), секундомер", "Удден–Вентвортын 9 ангиллын ширхэг, үл мэдэгдэх ширхэг", "Термометр (усны T)",
      "Булагдлын багана (даралт, цемент)", "Хюльстрём ба Атигийн самбар"],
    theory: "<b>Удден–Вентворт</b>: шавар < 0.004 мм, тоосонцор 0.004–0.063, элс 0.063–2 (маш нарийн … маш бүдүүн), сайр 2–4, хайрга 4–64, чулуу > 64 мм.<br>" +
      "<b>Тунах хурд</b> (Фергюсон–Чёрч, 2004): w = R·g·D² / (C₁·ν + √(0.75·C₂·R·g·D³)), R = 1.65 (кварц), C₁ = 18, C₂ = 1; жижиг ширхэгт <b>Стоксын хууль</b> w = R·g·D²/(18ν). " +
      "Хүйтэн усны ν их → тунах удаан.<br><b>Хюльстрём</b>: элэгдлийн хурд 0.2–0.5 мм элсэнд хамгийн бага (≈ 30 см/с); шавар наалдамхай тул элэгдэхэд хүнд, гэхдээ хөвсөөр байна " +
      "(тунах хурд ≪ элэгдлийн). Муруй — ойролцоо (1 м гүнд).<br><b>Литификац</b>: нягтрал (Ати: элс φ₀ = 0.49, c = 0.27 км⁻¹; шавар 0.63, 0.51 км⁻¹ — Склейтер, Кристи 1980) ба " +
      "цементжилт (кальцит, цахиур, төмрийн исэл) → элсэн чулуу, конгломерат, алевролит, аргиллит.",
    safety: "Сувгийн насосыг усгүй ажиллуулахгүй; цахилгааныг устай хэсгээс хол, газардуулгатай. Шилэн баганыг тулгуурт бэхэлж, асгахдаа юүлүүр хэрэглэнэ. " +
      "Голын хээрийн хэмжилтэд аврах хантааз, хүзүүний олс; урсгалын хурд > 1 м/с, гүн > өвдөг бол гол руу орохгүй.",
    steps: ["Сувгийн урсгалын хурдыг 5 → 300 см/с хүртэл нэмж, ширхэг элэгдэх, зөөгдөх, тунахыг ажиглан «Урсгал бүртгэх».", "Ангиллыг сонгож «Ширхэг унагах», ёроолд хүрэхэд «Хэмжилт бүртгэх» (≥ 4 ангилал).",
      "Холимгийг асгаж үелсэн давхарлал үүсгэнэ (≥ 2 удаа).", "Үл мэдэгдэх ширхгийн хурдыг хэмжиж ангиллыг нь тодорхойлно.", "Булагдлын гүн, цементийг нэмж «Литификац».", "«Дүгнэлт» — оноо."],
    params: [
      { k: "U", n: "Урсгалын хурд (суваг)", u: "см/с", min: 5, max: 300, step: 5, v: 40 },
      { k: "D", n: "Ширхэг (унагах)", opts: WC.map((q) => [q[0], `${q[1]} (${q[2]} мм)`]).concat([["unk", "Үл мэдэгдэх ширхэг"]]), v: "ms" },
      { k: "T", n: "Усны температур", u: "°C", min: 0, max: 40, step: 5, v: 20 },
      { k: "mix", n: "Асгах холимог", opts: Object.entries(MIX).map(([k, v]) => [k, v[0][0]]), v: "river" },
      { k: "z", n: "Булагдлын гүн", u: "км", min: 0, max: 5, step: 0.25, v: 0 },
      { k: "cem", n: "Цементжилт (нүх сүвийг дүүргэх)", u: "%", min: 0, max: 100, step: 10, v: 0 },
      { k: "ct", n: "Цементийн төрөл", opts: [["cal", "Кальцит (CaCO₃)"], ["sil", "Цахиур (SiO₂)"], ["fe", "Төмрийн исэл"]], v: "cal" },
      { k: "spd", n: "Үзүүлэх хурд", u: "×", min: 0.5, max: 4, step: 0.5, v: 1 },
      { k: "ans", n: "Үл мэдэгдэх ширхгийн ангилал", opts: [["none", "— сонгох —"]].concat(WC.map((q) => [q[0], q[1]])), v: "none" },
    ],
    actions: [{ k: "drop", n: "Ширхэг унагах", icon: "drop", pri: true }, { k: "rec", n: "Хэмжилт бүртгэх", icon: "rec" }, { k: "pour", n: "Холимог асгах", icon: "flask" },
      { k: "fl", n: "Урсгал бүртгэх", icon: "timer" }, { k: "lith", n: "Литификац", icon: "zap" }, { k: "idu", n: "Үл мэдэгдэхийг ангилах", icon: "tag" }, { k: "new", n: "Шинэ дээж", icon: "shuffle" },
      { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "lg D (D, мм)", y: "Тунах хурд w, м/с", type: "both", logy: true,
      series: [{ n: "Хэмжсэн", c: "#e11d48" }, { n: "Фергюсон–Чёрч (онол)", c: "#2563eb" }, { n: "Стокс", c: "#94a3b8" }] },
    cols: ["Үйлдэл", "Ширхэг / холимог", "T, °C", "t, с", "w, м/с", "Дүгнэлт"],
    view: K.view({ w: SM ? 13 : 14.5, h: 7.8, target: [0, SM ? 2.3 : 1.8, 0], dir: [0, 0.55, 1] }),
    reset() { st.seed = seed0(); st.meas = []; st.beds = []; st.fl = []; st.lith = []; st.ans = ""; st.mv = 0; st.drop = null; st.lastDrop = null; X.clearRows(); X.result(null); X.plotClear();
      flState(); drawBeds(); drawCore(); plotTheory(); sw.set(["0.0 с"]); lT.set(""); for (let q = 0; q < NP; q++) fall.hide(q); fall.flush(); brd.dirty(); },
    onParam(k) { if (k === "U") { flState(); X.step(0); } else if (k === "T") plotTheory(); else if (k === "z" || k === "cem" || k === "ct") { drawCore(); X.step(4); } brd.dirty(); },
    onAction(k) {
      if (k === "drop") drop(); else if (k === "pour") pour();
      else if (k === "rec") { const L0 = st.lastDrop; if (!L0) { X.note("Эхлээд ширхэг унагаж, ёроолд хүрэхийг хүлээнэ үү", true); return; } const [kk, T0, t] = L0, w = HC / t, th = wFC(DOf(kk), T0);
        st.meas.push([kk, T0, t]); if (st.meas.length > 40) st.meas.shift(); st.lastDrop = null;
        X.row(["Тунах", kk === "unk" ? "Үл мэдэгдэх" : WBY[kk][1], nf(T0, 0), nf(t, 2), nf(w, 4), kk === "unk" ? "D = ?" : `онол ${nf(th, 4)} (${nf((w / th - 1) * 100, 1)} %)`]); plotTheory(); X.step(1); brd.dirty(); }
      else if (k === "fl") { const U = +P.U, mv = st.mv, hy = FLC.some((kk, c) => (mv >> c & 1) && U < Uer(WBY[kk][3])); st.fl.push([U, mv, hy ? 1 : 0]); if (st.fl.length > 40) st.fl.shift();
        X.row(["Урсгал", `U = ${nf(U, 0)} см/с`, "", "", "", FLC.map((kk, c) => `${WBY[kk][1]}: ${stN(c)}`).join("; ")]); X.step(0); }
      else if (k === "lith") { const a = drawCore(); st.lith.push([+P.z, +P.cem, +a.ph.toFixed(3), a.lith ? 1 : 0, P.ct]); if (st.lith.length > 30) st.lith.shift();
        X.row(["Литификац", `${nf(+P.z, 2)} км, цемент ${nf(+P.cem, 0)} %`, "", "", "", a.lith ? `${ROCK[a.nm].n} (φ = ${nf(a.ph * 100, 0)} %)` : `сул хурдас (φ = ${nf(a.ph * 100, 0)} %)`]); X.step(4); }
      else if (k === "idu") { if (!WBY[P.ans]) { X.note("Ангиллыг сонгоно уу", true); return; } if (!st.meas.some((m) => m[0] === "unk")) { X.note("Эхлээд үл мэдэгдэх ширхгийн хурдыг хэмжинэ үү", true); return; }
        st.ans = P.ans; const okk = P.ans === wcOf(unkD()); X.note(okk ? "✓ Зөв ангилал" : "✗ Буруу — хурдаа Фергюсон–Чёрчийн муруйтай харьцуулна уу", !okk); X.step(3);
        X.row(["Ангилах", "Үл мэдэгдэх", "", "", "", `${WBY[P.ans][1]} ${okk ? "✓" : "✗"}`]); }
      else if (k === "new") { this.reset(); X.note("Шинэ үл мэдэгдэх ширхэг, давхаргууд цэвэрлэгдэв"); }
      else if (k === "chk") score();
    },
    tick(dt, t) {
      dt = clamp(dt, 0, 0.05); tickDrop(dt); const U = +P.U, n = flow.n;
      for (let q = 0; q < n; q++) { const h = hash(q, 13) / 4294967296, x = -2.7 + ((t * U / 60 * (0.6 + 0.6 * h) + h * 4.6) % 4.6); flow.set(q, x, 0.66 + 0.34 * (hash(q, 14) / 4294967296), 0.5 + (h - 0.5) * 0.7); }
      flow.flush();
      FLC.forEach((k, c) => { const m = st.mv >> c & 1; FD[c].forEach((g, q) => { const i = c * 12 + q; let x = g.x0, y = 0.64 + g.r, z = g.z;
        if (m) { const sp = U / 120 * (1.2 - c * 0.15); x = -2.7 + ((g.x0 + 2.7 + t * sp + g.ph * 3) % 4.6); y += c === 0 ? 0.15 + 0.15 * Math.sin(t * 2 + g.ph * 9) : 0.03 * Math.abs(Math.sin(t * 6 + g.ph * 7)); }
        FG.set(i, x, y, z, g.r); }); });
    },
    read: () => { const a = coreAvg(), L0 = st.lastDrop, d = st.drop, el = FLC.filter((k) => +P.U >= Uer(WBY[k][3])).length;
      return [["Урсгалын хурд", nf(+P.U, 0), "см/с"], ["Элэгдэж буй анги (сувагт)", `${el}/5`], ["Унасан хугацаа", d && d.k !== "mix" ? "…" : L0 ? nf(L0[2], 2) : "—", d || !L0 ? "" : "с"],
        ["Тунах хурд", d || !L0 ? "—" : nf(lastW(), 4), d || !L0 ? "" : "м/с"], ["Давхарга", String(st.beds.length)], ["Сүвшил (булагдал)", nf(a.ph * 100, 1), "%"], ["Чулуулаг", a.lith ? ROCK[a.nm].n : "сул хурдас"]]; },
    busy: () => !!st.drop,
    snap: () => pack({ seed: st.seed, meas: st.meas, beds: st.beds, fl: st.fl, lith: st.lith, ans: st.ans, mv: st.mv, drop: st.drop, ld: st.lastDrop }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed; const KK = WK.concat(["unk"]);
      st.meas = arr(s.meas, 40).filter((m) => Array.isArray(m) && KK.includes(m[0])).map((m) => [m[0], num(m[1], 0, 40, 20), num(m[2], 1e-3, 1e8, 1)]);
      st.beds = arr(s.beds, 6).filter((b) => Array.isArray(b) && MIX[b[0]]).map((b, q) => [b[0], Math.round(num(b[1], -9, 99, q))]);
      st.fl = arr(s.fl, 40).filter(Array.isArray).map((f) => [num(f[0], 5, 300, 40), Math.round(num(f[1], 0, 31, 0)), f[2] ? 1 : 0]);
      st.lith = arr(s.lith, 30).filter(Array.isArray).map((l) => [num(l[0], 0, 5, 0), num(l[1], 0, 100, 0), num(l[2], 0, 1, 0.4), l[3] ? 1 : 0, oneOf(l[4], ["cal", "sil", "fe"], "cal")]);
      st.ans = WBY[s.ans] ? s.ans : ""; st.mv = Math.round(num(s.mv, 0, 31, 0)); const d = s.drop;
      st.drop = d && typeof d === "object" && (KK.includes(d.k) || d.k === "mix") ? { k: d.k, D: num(d.D, 0, 100, 0), T: num(d.T, 0, 40, 20), t: num(d.t, 0, 1e8, 1), v: num(d.v, 0, 1e3, 0),
        mix: oneOf(d.mix, Object.keys(MIX), "") } : null;
      const ld = s.ld; st.lastDrop = Array.isArray(ld) && KK.includes(ld[0]) ? [ld[0], num(ld[1], 0, 40, 20), num(ld[2], 1e-3, 1e8, 1)] : null;
      fU.set([`U = ${nf(+P.U, 0)} см/с`]); drawBeds(); drawCore(); plotTheory(); brd.dirty();
    },
    dispose() { RS.dispose(); },
  };
};

/* ======================= meta — хувирлын даралт, температур, зэрэг, фаци ======================= */
const FAC = { dia: ["Диагенез", "#e7e5e4"], zeo: ["Цеолит", "#fef3c7"], pp: ["Пренит–пумпеллиит", "#fde68a"], gs: ["Ногоон занар", "#bbf7d0"],
  amp: ["Амфиболит", "#86efac"],
  gran: ["Гранулит", "#fca5a5"], blu: ["Хөх занар", "#bfdbfe"], ecl: ["Эклогит", "#c4b5fd"], aeh: ["Альбит–эпидот хорнфельс", "#fed7aa"],
    hbh: ["Хорнбленд хорнфельс", "#fdba74"],
  pxh: ["Пироксен хорнфельс", "#fb923c"], san: ["Санидинит", "#f97316"] };
const FK = Object.keys(FAC);
// фаци (T °C, P кбар) — Винклер, Спирийн диаграммын ойролцоо хил (сургалтын утга)
function facOf(T, P) {
  if (T < 200) return "dia"; if (P < 2.2 && T >= 300) return T < 500 ? "aeh" : T < 650 ? "hbh" : T < 800 ? "pxh" : "san";
  if (P >= 12 && T >= 450) return "ecl"; if (T < 450 && P > 6 + (T - 200) * 0.012) return "blu";
  if (T < 280) return P < 3.5 ? "zeo" : "pp"; if (T < 350) return "pp"; if (T < 500) return "gs"; if (T < 700) return "amp"; return "gran";
}
// Al₂SiO₅: гурвалсан цэг 501 °C, 3.76 кбар (Холдавэй, 1971)
const alsOf = (T, P) => (T <= 501 ? (P > 3.76 + 0.0107 * (T - 501) ? "ky" : "and") : P > 3.76 + 0.0208 * (T - 501) ? "ky" : P < 3.76 - 0.015 * (T - 501) ? "and" : "sil");
const ALN = { ky: "кианит", and: "андалузит", sil: "силлиманит" };
const tSolW = (P) => 630 + 140 / (1 + P / 1.5); // устай гранитын солидус (ойролцоо)
const PROT = [["pel", "Аргиллит (шаварлаг — пелит)", "shale"], ["bas", "Базальт (суурилаг)", "basalt"], ["lim", "Шохойн чулуу", "limest"], ["san",
  "Кварцлаг элсэн чулуу", "sandst"],
  ["gra", "Гранит", "granite"]], PRK0 = PROT.map((q) => q[0]), PRB = Object.fromEntries(PROT.map((q) => [q[0], q]));
function metaOf(pr, T, P, stress, cont) {
  const f = facOf(T, P), hf = f === "aeh" || f === "hbh" || f === "pxh" || f === "san", sol = T >= tSolW(P), als = T >= 480 ? alsOf(T, P) : "";
  let rk, idx = [];
  if (pr === "pel") {
    if (T < 200) rk = "shale"; else if (sol && P >= 2) rk = "migm"; else if (hf || (cont && !stress && T >= 300)) rk = "hornf";
      else if (!stress && T >= 300) rk = "hornf";
    else rk = T < 320 ? (stress ? "slate" : "shale") : T < 420 ? "phyll" : T < 600 ? "schist" : "gneiss";
    if (T >= 250 && T < 470) idx.push("хлорит"); if (T >= 300 && T < 650) idx.push("мусковит"); if (T >= 420) idx.push("биотит");
      if (T >= 480 && P >= 2.5) idx.push("гранат");
    if (T >= 540 && T <= 650 && P >= 3 && P <= 9) idx.push("ставролит"); if (als && T >= 500) idx.push(ALN[als]);
      if (P < 3 && T > 500) idx.push("кордиерит"); if (T > 650) idx.push("К-хээрийн жонш");
  } else if (pr === "bas") {
    rk = { dia: "basalt", zeo: "basalt", pp: "basalt", gs: "grnsch", amp: "amphib", gran: "granul", blu: "blusch", ecl: "eclog" }[f] || "hornf";
    idx = { dia: ["—"], zeo: ["цеолит"], pp: ["пренит", "пумпеллиит"], gs: ["хлорит", "эпидот", "актинолит"], amp: ["хорнбленд", "плагиоклаз"],
      gran: ["пироксен", "плагиоклаз"],
      blu: ["глаукофан", "лавсонит"], ecl: ["гранат", "омфацит"] }[f] || ["хорнбленд", "пироксен"];
    if (!stress && (rk === "grnsch" || rk === "amphib" || rk === "blusch")) rk = "hornf";
  } else if (pr === "lim") { rk = T < 250 ? "limest" : "marble"; idx = T > 600 && P < 3 ? ["кальцит", "волластонит"] : ["кальцит"]; }
  else if (pr === "san") { rk = T < 250 ? "sandst" : "qtzite"; idx = ["кварц"]; }
  else { rk = sol && P >= 2 ? "migm" : stress && T >= 450 ? "gneiss" : "granite"; idx = T >= 450 ? ["К-хээрийн жонш", "кварц", "биотит"] : ["кварц",
    "хээрийн жонш"]; }
  const L = 10 ** clamp(-2.7 + 0.006 * (T - 200), -2.7, 1);
  return { f, rk, idx, als: pr === "pel" ? als : "", fo: !!ROCK[rk].fo, L, sol };
}
const GEO = [["reg", "Бүсийн хувирал (25 °C/км)"], ["sub", "Субдукц (10 °C/км)"], ["cont", "Контакт (интрузийн дэргэд)"], ["free", "Чөлөөт P–T"]],
  GEOK = GEO.map((q) => q[0]);
M.meta = (X, K, B, G) => {
  const RS = res(), P = X.p, SM = K.small;
  const st = { seed: seed0(), eq: null, an: null, recs: [], gs: [] }; let acc = 0;
  function PT() { const z = +P.depth, s = P.set;
    if (s === "reg") return { T: 10 + 25 * z, P: 0.27 * z, z }; if (s === "sub") return { T: 10 + 10 * z, P: 0.27 * z, z };
    if (s === "cont") { const zz = Math.min(z, 8), bg = 10 + 30 * zz; return { T: bg + (800 - bg) * Math.exp(-(+P.dist) / 0.6), P: 0.27 * zz, z: zz }; }
    return { T: +P.T, P: +P.Pk, z: +P.Pk / 0.27 }; }
  const ptc = () => { const q = PT(); q.T = clamp(q.T, 100, 1000); q.P = clamp(q.P, 0.1, 20); return q; };
  /* ---------- 3D: шахуурга + зуух (PZ — шахуургын z) ---------- */
  const PZ = 0.2, sY = 0.48, sH = 0.9;
  X.add(K.sculpt("gm-press", (s) => { s.rbox(2.6, 0.3, 2.0, 0.06, 0, 0, 0, "#334155"); for (const [x, z] of [[-1, -0.7], [1, -0.7], [-1, 0.7], [1,
    0.7]]) s.cyl(0.07, 0.07, 2.3, x, 0.3, z, "#cbd5e1", { m: 1 });
    s.rbox(2.6, 0.3, 2.0, 0.06, 0, 2.55, 0, "#334155").cyl(0.42, 0.42, 0.5, 0, 2.85, 0, "#1e40af", { m: 0.4 }).cyl(0.5, 0.5, 0.18, 0, 0.3, 0, "#64748b",
      { m: 1 }); }), 0, 0, PZ);
  const piston = X.add(X.cyl(0.3, 0.3, 1.1, "#94a3b8", { m: 0.9, r: 0.25 }), 0, 1.66, PZ); X.tag(piston, "Гидравлик бүлүүр — даралт (кбар)");
  const platen = X.add(X.cyl(0.55, 0.55, 0.14, "#64748b", { m: 1, r: 0.3 }), 0, 1.52, PZ);
  const furnM = pm(X, RS, { c: "#3b1d12", r: 0.5, e: "#ff5a12", ei: 0 }), tg = K.geo("gm-furn3", () => new T.TorusGeometry(0.66, 0.1, 12, 40).rotateX(Math.PI / 2));
  const furn = X.add(new T.Mesh(tg, furnM), 0, 1.12, PZ); X.add(new T.Mesh(tg, furnM), 0, 0.74, PZ); X.tag(furn, "Зуух (халаагч ороомог)");
  const ct = RS.tex(512, 256), coreM = pm(X, RS, { c: "#ffffff", r: 0.8, map: ct.tex, bump: ct.tex, bs: 0.012 }), coreG = K.geo("gm-mcore3",
    () => new T.CylinderGeometry(0.45, 0.45, sH, 40, 1).translate(0, sH / 2, 0));
  const core = X.add(new T.Mesh(coreG, coreM), 0, sY, PZ); core.castShadow = true; X.tag(core, "Дээж (цилиндр) — дарж хувиргана", () => equil());
  const PB = K.inst(K.geo("gm-pb", () => rhdodGeo(0.035)), 40, { r: 0.35 }), BL = K.inst(K.boxGeo(), 40, { r: 0.5 });
  const pbP = Array.from({ length: 40 }, (_, q) => { const R = rx(hash(71, q)), a = R() * TAU; return [Math.cos(a) * 0.455, sY + 0.06 + R() * (sH - 0.2),
    PZ + Math.sin(a) * 0.455, a]; });
  const gauge = X.screen(0.8, 0.8, { px: 300, bg: "#f8fafc" }); gauge.mesh.position.set(1.7, 2.0, PZ + 0.2); X.g.add(gauge.mesh);
    X.tag(gauge.mesh, "Даралтын манометр (кбар)");
  const tcs = lcd(X, 1.1, 0.34, [1.7, 1.25, PZ + 0.2], { px: 380, bg: "#1a0d05", fg: "#ffb36b" });
  mkTool(X, K, "pad", 4.3, 0, 0.5, 0, "Хувирсан чулуулаг (гарын дээж)"); const prod = specimen(X, K, RS, { v: 3, s: 0.5 });
    prod.g.position.set(4.3, 0.08, 0.5); X.g.add(prod.g);
  const BX = -4.4, blk = G.block({ w: 1.8, d: 1.3, at: [BX, 0, -0.5], cut: false, layers: [{ h: 1.2, color: "#6b6560", name: "Гранит-гнейс суурь", pat: "granite" },
    { h: 0.45, color: "#7a7f86", name: "Занар", pat: "shale" }, { h: 0.4, color: "#d8d2c2", name: "Шохойн чулуу", pat: "lime" }, { h: 0.35, color: "#c9a26b",
      name: "Элсэн чулуу", pat: "sand" }] });
  X.tag(blk.g, "Царцдасын багана (бүдүүвч): гүн 0–60 км");
  const dm = X.add(X.sphere(0.09, "#dc2626", { e: "#dc2626", ei: 0.5 }), BX, 1, 0.17); [0, 20, 40, 60].forEach((z) => { const t = K.text(z + " км",
    { h: 0.15, color: "#0f172a", bg: "#ffffff" });
    t.position.set(BX - 1.15, blk.H * (1 - z / 60), 0.15); X.g.add(t); });
  const lbl = K.label("", [4.3, 1.35, 0.5], { cls: "hot" }), lD = K.label("", [BX + (SM ? 0.6 : 0), 2.85, -0.5]);
  const brd = K.board({ w: 8.4, h: 3.2, at: [0.2, 0, -3.15], y: 2.0, px: 1300, title: "Даралт–температурын диаграмм", draw: drawBoard });
  /* ---------- харагдац ---------- */
  function dial(Pk) { gauge.set((c, W, H) => { const cx = W / 2, cy = H / 2 + 10, r = W * 0.4; c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, H);
    c.strokeStyle = "#0f172a"; c.lineWidth = 6; c.beginPath();
    c.arc(cx, cy, r, 0, TAU); c.stroke(); for (let q = 0; q <= 20; q += 2) { const a = Math.PI * 0.75 + q / 20 * Math.PI * 1.5; c.lineWidth = q % 10 ? 3 : 5;
      c.beginPath();
      c.moveTo(cx + Math.cos(a) * r * 0.82, cy + Math.sin(a) * r * 0.82); c.lineTo(cx + Math.cos(a) * r * 0.95, cy + Math.sin(a) * r * 0.95); c.stroke();
      if (q % 5 === 0) ctext(c, String(q), cx + Math.cos(a) * r * 0.64, cy + Math.sin(a) * r * 0.64, { s: 26, a: "center" }); }
    const a = Math.PI * 0.75 + clamp(Pk, 0, 20) / 20 * Math.PI * 1.5; c.strokeStyle = "#dc2626"; c.lineWidth = 6; c.beginPath(); c.moveTo(cx, cy);
      c.lineTo(cx + Math.cos(a) * r * 0.8, cy + Math.sin(a) * r * 0.8);
    c.stroke(); ctext(c, "кбар", cx, cy + r * 0.45, { s: 24, a: "center", c: "#334155" }); ctext(c, nf(Pk, 1), cx, 22, { s: 30, a: "center", c: "#0f172a",
      w: 800 }); }); }
  function sample(eq) {
    const pr = eq ? eq.pr : P.proto, rk = eq ? eq.rk : PRB[pr][2], r = ROCK[rk]; paintRock(ct.ctx, 512, 256, r.sp, hash(st.seed, 81, rk)); ct.tex.needsUpdate = true;
    const cc = r.sp.cc ?? 0; if ((coreM.clearcoat > 0) !== (cc > 0)) coreM.needsUpdate = true; coreM.roughness = r.sp.r ?? 0.85; coreM.clearcoat = cc;
    prod.set(r.sp, hash(st.seed, 83, rk), 3); lbl.set(r.n);
    const m = eq ? metaOf(pr, eq.T, eq.P, eq.s, eq.c) : null, idx = m ? m.idx : [], col = { "гранат": "#7a1a22", "ставролит": "#6b3a1e", "кианит": "#3b6fd1",
      "силлиманит": "#f1f5f9",
      "андалузит": "#d99a9a", "кордиерит": "#4b5a7a", "глаукофан": "#3a4f9a", "омфацит": "#3f7a3a" };
    let nG = 0, nB = 0; for (let q = 0; q < 40; q++) { const [x, y, z, a] = pbP[q];
      if (idx.includes("гранат") && q < 22) { PB.set(nG, x, y, z, 1 + (q % 3) * 0.3, undefined, undefined, a); PB.color(nG, "#7a1a22"); nG++; continue; }
      const bl = idx.find((n) => col[n] && n !== "гранат"); if (bl && q >= 22) { const big = bl === "силлиманит" ? 0.6 : 1;
        BL.set(nB, x, y, z, 0.025 * big, 0.14, 0.04 * big, a); BL.color(nB, col[bl]); nB++; } }
    for (let q = nG; q < 40; q++) PB.hide(q); for (let q = nB; q < 40; q++) BL.hide(q);
  }
  function scene() { const q = ptc(), heat = clamp((q.T - 100) / 800, 0, 1), d = st.an ? st.an.p : st.eq ? 1 : 0;
    furnM.emissiveIntensity = d * (0.3 + 2.2 * heat); furnM.emissive.copy(X.col(KIT.mixc("#a11500", "#ffd27a", heat)));
    platen.position.y = sY + sH + 0.14 - 0.14 * Math.min(1, d * 3); piston.position.y = platen.position.y + 0.14; dial(d > 0 ? q.P * Math.min(1, d * 3) : 0);
    tcs.set([`${nf(q.T, 0)} °C`, `${nf(q.P, 1)} кбар · ${nf(q.z, 0)} км`]); dm.position.y = blk.H * (1 - clamp(q.z, 0, 60) / 60);
      lD.set(GEO.find((g) => g[0] === P.set)[1]); brd.dirty(); }
  const same = (a, q) => a && Math.abs(a.T - q.T) < 0.5 && Math.abs(a.P - q.P) < 0.01 && a.pr === P.proto && a.s === (P.stress ? 1 : 0);
  function equil() { if (st.an) return; st.an = { p: 0 }; X.step(0); }
  function done() { const q = ptc(), m = metaOf(P.proto, q.T, q.P, !!P.stress, P.set === "cont"); st.an = null;
    st.eq = { pr: P.proto, T: +q.T.toFixed(1), P: +q.P.toFixed(2), s: P.stress ? 1 : 0, c: P.set === "cont" ? 1 : 0, rk: m.rk }; sample(st.eq); scene();
    X.note(`Хувирлын дараа: ${ROCK[m.rk].n}${m.idx.length ? " — " + m.idx.join(", ") : ""}`); }
  function rec() {
    const q = ptc(); if (!st.eq || !same(st.eq, q)) { X.note("Энэ нөхцөлд эхлээд «Хувиргах» — дээж тэнцвэржинэ", true); return;
      } const e = st.eq, m = metaOf(e.pr, e.T, e.P, !!e.s, !!e.c);
    st.recs.push([e.pr, e.T, e.P, e.rk, m.f, m.als, m.fo ? 1 : 0, P.set]); if (st.recs.length > 40) st.recs.shift(); X.plot(0, e.T, +m.L.toFixed(4));
    X.row([PRB[e.pr][1].split(" (")[0], nf(e.T, 0), nf(e.P, 1), ROCK[e.rk].n, m.idx.join(", "), m.fo ? "фолиацтай" : "фолиацгүй", nf(m.L,
      m.L < 0.1 ? 3 : 2)]); X.step(1); brd.dirty();
  }
  function guess() {
    if (!st.eq) { X.note("Эхлээд «Хувиргах»", true); return; } if (!FAC[P.fac]) { X.note("«Фаци (таамаг)»-аас сонгоно уу", true); return; }
    const f = facOf(st.eq.T, st.eq.P), okk = P.fac === f; st.gs.push([P.fac, f, okk ? 1 : 0]); if (st.gs.length > 30) st.gs.shift();
    X.note(okk ? `✓ ${FAC[f][0]} фаци` : `✗ Энэ нь ${FAC[f][0]} фаци`, !okk); X.row(["Фаци", nf(st.eq.T, 0), nf(st.eq.P, 1), FAC[P.fac][0],
      okk ? "✓" : "✗ " + FAC[f][0], "", ""]); X.step(3);
  }
  function drawBoard(c, W, H) {
    const q = ptc(); boardHead(c, W, "Даралт–температур: фаци ба хувирлын зэрэг", `${nf(q.T, 0)} °C · ${nf(q.P, 1)} кбар`);
    const x0 = 90, x1 = W - 300, y0 = 74, y1 = H - 50, TX = (T) => x0 + (T - 100) / 900 * (x1 - x0), PY = (p) => y0 + p / 18 * (y1 - y0);
    const nx = 90, ny = 44, cw = (x1 - x0) / nx, ch = (y1 - y0) / ny;
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const T = 100 + (i + 0.5) / nx * 900, p = (j + 0.5) / ny * 18;
      c.fillStyle = FAC[facOf(T, p)][1]; c.fillRect(x0 + i * cw, y0 + j * ch, cw + 1, ch + 1); }
    const LB = [["zeo", 230, 1.5], ["pp", 300, 5], ["gs", 420, 4.2], ["amp", 600, 7], ["gran", 830, 8], ["blu", 300, 11], ["ecl", 650, 15], ["aeh", 400,
      1.1], ["hbh", 575, 1.1], ["pxh", 725, 1.1]];
    for (const [k, T, p] of LB) ctext(c, FAC[k][0], TX(T), PY(p), { s: k.endsWith("h") ? 15 : 19, a: "center", c: "#1f2937", w: 700,
      max: k.endsWith("h") ? 140 : 210 });
    c.strokeStyle = "#111827"; c.lineWidth = 3; c.beginPath(); c.moveTo(TX(200), PY(3.76 + 0.0107 * (200 - 501))); c.lineTo(TX(501), PY(3.76));
      c.lineTo(TX(800), PY(3.76 + 0.0208 * 299));
    c.moveTo(TX(501), PY(3.76)); c.lineTo(TX(751), PY(0)); c.stroke();
    ctext(c, "Ky", TX(430), PY(5.4), { s: 18, c: "#111827" }); ctext(c, "And", TX(420), PY(2.4), { s: 18, c: "#111827" });
      ctext(c, "Sil", TX(640), PY(4.4), { s: 18, c: "#111827" });
    c.save(); c.setLineDash([12, 8]); c.strokeStyle = "#dc2626"; c.lineWidth = 3; c.beginPath(); for (let p = 0.5; p <= 18; p += 0.5) { const T = tSolW(p);
      if (p === 0.5) c.moveTo(TX(T), PY(p));
      else c.lineTo(TX(T), PY(p)); } c.stroke();
    c.strokeStyle = "#475569"; c.lineWidth = 2; for (const g of [10, 25, 50]) { c.beginPath(); c.moveTo(TX(100), PY(0.27 * (90 / g)));
      c.lineTo(TX(1000), PY(Math.min(18, 0.27 * (990 / g)))); c.stroke(); }
    c.restore(); ctext(c, "солидус (устай гранит)", TX(tSolW(14)) + 8, PY(14), { s: 16, c: "#b91c1c" });
    for (const g of [10, 25, 50]) { const T = Math.min(980, 10 + g * 18 / 0.27 * 0.85), p = 0.27 * (T - 10) / g; ctext(c, g + " °C/км", TX(T) - 6,
      PY(p) - 12, { s: 16, c: "#334155", a: "right" }); }
    c.strokeStyle = "#0f172a"; c.lineWidth = 2; c.strokeRect(x0, y0, x1 - x0, y1 - y0);
    for (let T = 100; T <= 1000; T += 100) ctext(c, String(T), TX(T), y1 + 18, { s: 16, a: "center", c: "#475569" }); for (let p = 0; p <= 18;
      p += 3) ctext(c, String(p), x0 - 8, PY(p), { s: 16, a: "right", c: "#475569" });
    ctext(c, "T, °C", x1, y1 + 38, { s: 17, a: "right", c: "#334155" }); ctext(c, "P, кбар", x0 - 8, y0 - 14, { s: 17, a: "right", c: "#334155" });
    c.strokeStyle = "#7c3aed"; c.lineWidth = 3; c.beginPath(); st.recs.forEach((r, k) => { const x = TX(r[1]), y = PY(r[2]); if (k) c.lineTo(x, y);
      else c.moveTo(x, y); }); c.stroke();
    for (const r of st.recs) { c.fillStyle = "#7c3aed"; c.beginPath(); c.arc(TX(r[1]), PY(r[2]), 7, 0, TAU); c.fill(); }
    c.fillStyle = st.eq ? "#dc2626" : "#f59e0b"; c.beginPath(); c.arc(TX(q.T), PY(q.P), 13, 0, TAU); c.fill(); c.strokeStyle = "#ffffff"; c.lineWidth = 3;
      c.stroke();
    const e = st.eq, m = e ? metaOf(e.pr, e.T, e.P, !!e.s, !!e.c) : null, bx = W - 284;
    const L0 = [`Протолит: ${PRB[P.proto][1].split(" (")[0]}`, e ? `Чулуулаг: ${ROCK[e.rk].n}` : "Чулуулаг: (хувиргаагүй)",
      m ? `Индекс эрдэс: ${m.idx.join(", ")}` : "",
      m ? (m.fo ? "Фолиацтай" : "Фолиацгүй") : "", m ? `Талст ≈ ${nf(m.L, m.L < 0.1 ? 3 : 2)} мм` : "", m && m.sol ? "Хэсэгчлэн хайлсан (мигматит)" : "",
        `Бүртгэл: ${st.recs.length}`];
    L0.forEach((t, k) => { if (t) ctext(c, t, bx, 96 + k * 50, { s: 20, c: "#0f172a", max: 270, w: k === 1 ? 800 : 600 }); });
  }
  function score() {
    const R = st.recs, fac = new Set(R.map((r) => r[4])), pel = new Set(R.filter((r) => r[0] === "pel").map((r) => r[3])), seq = ["slate", "phyll", "schist",
      "gneiss"].every((k) => pel.has(k));
    const al = new Set(R.map((r) => r[5]).filter(Boolean)), gOk = st.gs.filter((g) => g[2]).length, nf0 = R.some((r) => ["marble", "qtzite",
      "hornf"].includes(r[3])), hp = R.some((r) => r[4] === "blu" || r[4] === "ecl");
    const sc0 = (fac.size >= 4 ? 20 : 0) + (seq ? 20 : 0) + (al.size >= 3 ? 15 : 0) + (gOk >= 3 ? 20 : 0) + (nf0 ? 10 : 0) + (hp ? 15 : 0);
    X.result(`<b>Дүгнэлт — ${sc0}/100</b><br>${ok(fac.size >= 4)} ${fac.size} фацид бүртгэсэн (≥ 4, 20): ${[...fac].map((f) => esc(FAC[f][0])).join(", ") || "—"}<br>` +
      `${ok(seq)} Пелитийн зэрэг: шифер → филлит → шист → гнейс (20) — бүртгэсэн: ${[...pel].map((k) => esc(ROCK[k].n)).join(", ") || "—"}<br>` +
      `${ok(al.size >= 3)} Al₂SiO₅-ийн хэлбэр: ${[...al].map((a) => ALN[a]).join(", ") || "—"} (гурвуулаа, 15)<br>${ok(gOk >= 3)} Фацийг зөв тодорхойлсон: ${gOk}/${st.gs.length} (≥ 3, 20)<br>` +
      `${ok(nf0)} Фолиацгүй хувирмал (гантиг, кварцит, хорнфельс) гаргасан (10)<br>${ok(hp)} Өндөр даралт, бага температурын (хөх занар/эклогит) — субдукцын нөхцөл (15)<br>` +
      `Лавлах: Al₂SiO₅-ийн гурвалсан цэг ≈ 501 °C, 3.76 кбар (Холдавэй, 1971); бүсийн геотерм ≈ 25 °C/км, 1 кбар ≈ 3.7 км.`);
    X.step(5);
  }
  return {
    title: "Хувирмал чулуулаг: даралт, температур, хувирлын зэрэг, фаци, фолиац",
    goal: "Протолит (аргиллит, базальт, шохойн чулуу, элсэн чулуу, гранит)-ыг <b>даралт–температурын эс</b>-д бүсийн, субдукцын, контакт геотермээр эсвэл чөлөөт P–T-д хувиргаж " +
      "<b>хувирлын зэрэг</b> (шифер → филлит → шист → гнейс → мигматит), <b>фаци</b>, <b>индекс эрдэс</b> (хлорит, биотит, гранат, ставролит, кианит/андалузит/силлиманит) ба " +
      "<b>фолиац</b>-ыг тодорхойлох.",
    kit: ["Гидравлик шахуурга (0–20 кбар), манометр", "Зуух, термопар (°C)", "Протолитын цилиндр дээж (5 төрөл)", "Царцдасын багана (гүн 0–60 км)",
      "P–T диаграмм (фаци, Al₂SiO₅, солидус)", "Шугам, гарын дээж"],
    theory: "<b>Хувирал</b> — хатуу төлөвт (хайлахгүй) даралт, температур, флюидын нөлөөгөөр эрдэс, бүтэц өөрчлөгдөх. Литостатик даралт P ≈ ρ·g·z (ρ = 2.75 г/см³ → 1 кбар ≈ 3.7 км).<br>" +
      "<b>Геотерм</b>: субдукц ≈ 10 °C/км (өндөр P, бага T — хөх занар, эклогит), бүсийн ≈ 25 °C/км (Барроугийн бүс: хлорит → биотит → гранат → ставролит → кианит → силлиманит), " +
      "контакт — бага P, өндөр T (хорнфельс).<br><b>Фолиац</b> — чиглэлтэй даралтын (σ₁) эсрэг перпендикуляр хавтгай эрдэс зэрэгцэнэ (шиферлэг хуваагдал, шистлэг, гнейсийн зурвас); " +
      "чиглэлгүй даралтад гантиг, кварцит, хорнфельс.<br><b>Al₂SiO₅</b>: кианит (өндөр P), андалузит (бага P), силлиманит (өндөр T). Фацийн хил ба солидус — ойролцоо (сургалтын утга).",
    safety: "Бодит өндөр даралтын шахуурга (кбар) нь зөвхөн хамгаалах хаалт, даралтын хавхлагатай ажиллана; дээж хагарч үсэрч болно. Зуух > 800 °C — халуунд тэсвэртэй бээлий, " +
      "зуухыг бүрэн хөрөхөөс өмнө нээхгүй. Хээрт хувирмал чулуулгийн хадан цохионд нурангийн аюултай.",
    steps: ["Протолит ба геотермийг сонгож, гүнийг өөрчлөн «Хувиргах»-аар дээжийг тэнцвэржүүлнэ.",
      "Аргиллитыг бүсийн геотермээр 8 → 30 км хүртэл хувиргаж зэрэг бүрийг «Бүртгэх».",
      "Чөлөөт P–T-д Al₂SiO₅-ийн гурван хэлбэр, субдукцад хөх занар/эклогит гаргана.", "P–T диаграмаас фацийг уншиж «Фаци шалгах».",
        "Шохойн чулуу, элсэн чулууг хувиргаж фолиацгүй чулуулаг гаргана.",
      "«Дүгнэлт» — оноо."],
    params: [
      { k: "proto", n: "Протолит", opts: PROT.map((q) => [q[0], q[1]]), v: "pel" },
      { k: "set", n: "Нөхцөл (геотерм)", opts: GEO, v: "reg" },
      { k: "depth", n: "Гүн", u: "км", min: 1, max: 60, step: 1, v: 12 },
      { k: "dist", n: "Интрузээс зай (контакт)", u: "км", min: 0, max: 3, step: 0.1, v: 0.5 },
      { k: "T", n: "Температур (чөлөөт)", u: "°C", min: 150, max: 950, step: 10, v: 450 },
      { k: "Pk", n: "Даралт (чөлөөт)", u: "кбар", min: 0.5, max: 18, step: 0.5, v: 4 },
      { k: "stress", n: "Чиглэлтэй даралт (хавтгайлах)", bool: true, v: true },
      { k: "fac", n: "Фаци (таамаг)", opts: [["none", "— сонгох —"]].concat(FK.filter((k) => k !== "dia").map((k) => [k, FAC[k][0]])), v: "none" },
    ],
    actions: [{ k: "eq", n: "Хувиргах", icon: "fire", pri: true }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "gs", n: "Фаци шалгах", icon: "tag" },
      { k: "new", n: "Шинэ дээж", icon: "shuffle" },
      { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Температур, °C", y: "Талстын хэмжээ, мм", type: "scatter", logy: true, series: [{ n: "Бүртгэсэн дээж", c: "#7c3aed" }] },
    cols: ["Протолит", "T, °C", "P, кбар", "Чулуулаг", "Индекс эрдэс", "Бүтэц", "Талст, мм"],
    view: K.view({ w: SM ? 13 : 14, h: 7.8, target: [0, SM ? 2.4 : 2.0, -0.4], dir: [0, 0.6, 1] }),
    reset() { st.seed = seed0(); st.eq = null; st.an = null; st.recs = []; st.gs = []; X.clearRows(); X.result(null); X.plotClear(); vis(); sample(null); scene(); },
    onParam(k) { if (k === "set") vis(); if (k === "proto") { st.eq = null; sample(null); } if (k !== "fac") { scene();
      X.step(k === "set" || k === "depth" ? 0 : 2); } },
    onAction(k) {
      if (k === "eq") equil(); else if (k === "rec") rec(); else if (k === "gs") guess();
      else if (k === "new") { st.seed = seed0(); st.eq = null; st.an = null; sample(null); scene(); X.note("Шинэ протолит дээж"); } else if (k === "chk") score();
    },
    tick(dt) { dt = clamp(dt, 0, 0.05); if (!st.an) return; st.an.p = Math.min(1, st.an.p + dt / 1.8); acc += dt; if (st.an.p >= 1) done();
      else if (acc >= 0.1) { acc = 0; scene(); } },
    read: () => { const q = ptc(), e = st.eq, m = e ? metaOf(e.pr, e.T, e.P, !!e.s, !!e.c) : null, on = e && same(e, q);
      return [["Температур", nf(q.T, 0), "°C"], ["Даралт", nf(q.P, 1), "кбар"], ["Гүн", nf(q.z, 1), "км"], ["Чулуулаг",
        on ? ROCK[e.rk].n : st.an ? "хувирч байна…" : "—"],
        ["Индекс эрдэс", on && m.idx.length ? m.idx.join(", ") : "—"], ["Бүтэц", on ? (m.fo ? "фолиацтай" : "фолиацгүй") : "—"], ["Бүртгэл",
          String(st.recs.length)]]; },
    busy: () => !!st.an,
    snap: () => pack({ seed: st.seed, eq: st.eq, an: st.an, recs: st.recs, gs: st.gs }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed; const e = s.eq;
      st.eq = e && typeof e === "object" && PRK0.includes(e.pr) && ROCK[e.rk] ? { pr: e.pr, T: num(e.T, 100, 1000, 400), P: num(e.P, 0.1, 20, 4),
        s: e.s ? 1 : 0, c: e.c ? 1 : 0, rk: e.rk } : null;
      st.an = s.an && typeof s.an === "object" ? { p: num(s.an.p, 0, 0.999, 0) } : null;
      st.recs = arr(s.recs, 40).filter((r) => Array.isArray(r) && PRK0.includes(r[0]) && ROCK[r[3]]).map((r) => [r[0], num(r[1], 100, 1000, 400), num(r[2],
        0.1, 20, 4), r[3], oneOf(r[4], FK, "gs"),
        oneOf(r[5], ["", "ky", "and", "sil"], ""), r[6] ? 1 : 0, oneOf(r[7], GEOK, "reg")]);
      st.gs = arr(s.gs, 30).filter((g) => Array.isArray(g) && FAC[g[0]] && FAC[g[1]]).map((g) => [g[0], g[1], g[2] ? 1 : 0]); vis(); sample(st.eq); scene();
    },
    dispose() { RS.dispose(); },
  };
  function vis() { const s = P.set; X.paramVis("depth", s !== "free"); X.paramVis("dist", s === "cont"); X.paramVis("T", s === "free");
    X.paramVis("Pk", s === "free"); }
};

/* ======================= ore — ордын төрөл ба геологийн орчин (зохиомол бүс) ======================= */
const RW = 97, RH = 65, RC = 500; // нүд · нүдний хэмжээ, м → 48 × 32 км
const GU = [["Далай", "#d6e6f3"], ["Аккрецийн шаантаг (меланж)", "#a89f91"], ["Андезит, туф (галт уулын нум)", "#c7a2d6"], ["Гранодиорит порфир (интрузи)", "#ec7676"],
  ["Шохойн чулуу", "#8fb1c9"], ["Элсэн чулуу, занар (атираат бүс)", "#d8c48a"], ["Сав газрын хурдас (юра–цэрд)", "#f0dc96"], ["Нүүрстэй формаци", "#6e6a66"], ["Аллюви (дөрөвдөгч)", "#f7f2cf"]];
const DT = { por: ["Порфирын Cu–Mo(–Au)", "#dc2626"], skn: ["Скарны Cu–Fe", "#7c3aed"], plc: ["Шороон алт", "#eab308"], coal: ["Нүүрсний сав газар", "#111827"] }, DTK = Object.keys(DT);
const LAY = [["geo", "Геологийн зураг"], ["rel", "Рельеф (өндөр)"], ["cu", "Хөрсний Cu, ppm"], ["au", "Голын хурдасны Au, ppb"], ["mag", "Соронзон аномали, нТл"], ["tec", "Тектоникийн бүтэц"]],
  LAYK = LAY.map((q) => q[0]), BUD = 18;
// бүс үүсгэх: баруунаас зүүн тийш — хонхор → аккрецийн шаантаг → магмын нум (шток) → шохойн чулуу → атираат бүс → хагарал → сав газар
function region(seed) {
  const R = rx(hash(seed, 401)), N = GK.noise(hash(seed, 402)), ph = R() * TAU, ph2 = R() * TAU, n = RW * RH;
  const xC = (j) => 11 + 2.2 * Math.sin(j / RH * 5 + ph), xL = (j) => 45 + 3 * Math.sin(j / RH * 4 + ph2), xF = (j) => 59 + 2.5 * Math.sin(j / RH * 3 + ph) + (j - RH / 2) * 0.06;
  const xB = (j) => 79 + 2 * Math.sin(j / RH * 3.5 + ph2), js = 22 + R() * 18;
  const stk = [{ i: 26 + R() * 5, j: 9 + R() * 10, r: 3.3 + R() * 0.8, m: 1 }, { i: 31 + R() * 5, j: 42 + R() * 12, r: 3.4 + R() * 0.8, m: 1 }, { i: xL(js) - 1.2, j: js, r: 3.8 + R() * 0.6, m: 2 }];
  { let b = { i: 28, j: 31, r: 2.3, m: 0 }; for (let t = 0; t < 30; t++) { const c = { i: 23 + R() * 16, j: 6 + R() * 52, r: 2.3, m: 0 }; if (stk.every((s) => Math.hypot(s.i - c.i, s.j - c.j) > 11)) { b = c;
    break; } } stk.push(b); }
  const z = GK.grid(RW, RH, 0, RC), U = new Uint8Array(n), sd = (s, i, j) => Math.hypot(i - s.i, j - s.j);
  for (let j = 0; j < RH; j++) for (let i = 0; i < RW; i++) {
    const k = j * RW + i, d = i - xC(j), n1 = N.fbm(i / 16, j / 16, { oct: 5 }), n2 = N.ridged(i / 9, j / 9, { oct: 4 }); let h;
    if (d < 0) h = -120 + 45 * d - 900 * Math.exp(-((d + 7) ** 2) / 6) + 40 * n1;
    else if (i < xL(j) + 2) { const a = clamp(d / 10, 0, 1), c = (xC(j) + xL(j)) / 2 + 2, b = Math.exp(-(((i - c) / 12) ** 2)); h = 40 + 260 * a + 1250 * b * a + 380 * n2 * a + 110 * n1; }
    else if (i < xF(j)) h = 780 - 18 * (i - xL(j)) + 220 * n2 + 80 * n1; else h = 420 - 3 * (i - xF(j)) + 30 * n1;
    let u = d < 0 ? 0 : d < 9 + 1.5 * n1 ? 1 : i < xL(j) ? 2 : i < xL(j) + 5 + 1.2 * n1 ? 4 : i < xF(j) ? 5 : Math.abs(i - xB(j)) < 4.5 + n1 ? 7 : 6;
    for (const s of stk) { const q = sd(s, i, j); if (d > 0) h += 170 * Math.exp(-((q / s.r) ** 2)); if (q <= s.r && d > 2) u = 3; }
    z.a[k] = h; U[k] = u;
  }
  const f = GK.fill(z), dir = GK.d8(f), A = GK.acc(f, dir), dep = [], cell = (i, j) => U[j * RW + i];
  stk.filter((s) => s.m === 1).forEach((s) => dep.push({ t: "por", i: s.i, j: s.j, r: s.r * 0.8 }));
  { const s = stk[2]; let bst = null, bd = 1e9; for (let j = 1; j < RH - 1; j++) for (let i = 1; i < RW - 1; i++) { const q = sd(s, i, j); if (cell(i, j) === 4 && q > s.r && q < bd) { bd = q; bst = [i, j]; } }
    if (bst) dep.push({ t: "skn", i: bst[0], j: bst[1], r: 1.8 }); }
  for (const p of dep.filter((q) => q.t === "por")) { const P = GK.flowPath(dir, f, Math.round(p.i), Math.round(p.j)); let k0 = -1;
    for (let k = 6; k < P.length - 6; k++) { const [i, j] = P[k], kk = j * RW + i; if (A.a[kk] >= 40 && z.a[kk] > 0 && z.a[kk] < 820) { k0 = k; break; } }
    if (k0 < 0) k0 = Math.min(P.length - 1, 8); const cs = P.slice(k0, k0 + 7).filter(([i, j]) => z.a[j * RW + i] > 0); if (cs.length) dep.push({ t: "plc", i: cs[0][0], j: cs[0][1], r: 1.3, cs }); }
  { const j0 = Math.round(10 + R() * (RH - 34)), cs = []; for (let j = j0; j < j0 + 18; j++) cs.push([Math.round(xB(j)), j]); dep.push({ t: "coal", i: cs[8][0], j: cs[8][1], r: 2.4, cs }); }
  const S = GK.streams(A, 40); for (let k = 0; k < n; k++) if (S[k] && z.a[k] > 0 && (U[k] === 5 || U[k] === 6 || U[k] === 7 || (A.a[k] > 150 && U[k] !== 3))) U[k] = 8;
  for (const d of dep) if (d.t === "plc") for (const [i, j] of d.cs) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const ii = clamp(i + a, 0, RW - 1), jj = clamp(j + b, 0, RH - 1);
    if (z.a[jj * RW + ii] > 0) U[jj * RW + ii] = 8; }
  const inD = (d, i, j) => (d.cs ? d.cs.some(([a, b]) => Math.hypot(a - i, b - j) <= d.r) : Math.hypot(d.i - i, d.j - j) <= d.r);
  const cu = new Float32Array(n), mg = new Float32Array(n), au = new Float32Array(n).fill(NaN);
  for (let j = 0; j < RH; j++) for (let i = 0; i < RW; i++) { const k = j * RW + i, u = U[k], e = N.n2(i / 3.1 + 40, j / 3.1), e2 = N.n2(i / 7 - 20, j / 7);
    let c = (u === 2 || u === 3 ? 45 : u === 4 ? 12 : u === 7 ? 25 : 20) * Math.exp(0.35 * e), m = (u === 2 ? 60 : u === 3 ? 30 : u >= 6 ? -40 : u === 0 ? 0 : -15) + 90 * e2;
    for (const d of dep) { const q = Math.hypot(d.i - i, d.j - j); if (d.t === "por") { c += 1500 * Math.exp(-((q / (d.r * 1.7)) ** 2));
      m += 320 * Math.exp(-((q / 2.2) ** 2)) - 130 * Math.exp(-(((q - d.r * 1.3) / 1.5) ** 2)); }
      if (d.t === "skn") { c += 700 * Math.exp(-((q / 2.6) ** 2)); m += 950 * Math.exp(-((q / 2) ** 2)); } }
    cu[k] = z.a[k] > 0 ? c : NaN; mg[k] = m; }
  const src = dep.filter((d) => d.t === "por" || d.t === "plc"); for (let k = 0; k < n; k++) if (S[k] && z.a[k] > 0) au[k] = 2 * Math.exp(0.3 * N.n2(k % RW / 4, (k / RW | 0) / 4));
  for (const d of src) { const P = GK.flowPath(dir, f, Math.round(d.i), Math.round(d.j)); P.forEach(([i, j], s) => { const k = j * RW + i;
    if (au[k] === au[k]) au[k] += (d.t === "por" ? 140 : 70) * Math.exp(-s / 30); }); }
  return { z, f, dir, A, S, U, dep, stk, cu, mg, au, inD, xC, xL, xF, xB };
}
M.ore = (X, K, B, G) => {
  const RS = res(), P = X.p, SM = K.small, low = GK.isLow();
  const st = { seed: seed0(), holes: [], cls: [], seen: 0, ana: 0, cur: [48, 32], dr: null, sel: -1 };
  let Rg = region(st.seed);
  const T0 = G.terrain(Rg.z, { size: 8.8, hx: 3, at: [1.0, 0, 0.15], sea: 0, color: "elev", pick: (i, j) => pick(i, j), tag: "Зохиомол бүсийн газрын зураг — дарж өрөмдөх цэг сонгоно" });
  const OV = document.createElement("canvas"); OV.width = low ? 512 : 960; OV.height = Math.round(OV.width * (RH - 1) / (RW - 1)); const oc = OV.getContext("2d");
  const SC = document.createElement("canvas"); SC.width = RW; SC.height = RH; const sc = SC.getContext("2d"), sim = sc.createImageData(RW, RH), sx = OV.width / (RW - 1), sy = OV.height / (RH - 1);
  const cur = T0.mark(48, 32, "#06b6d4", 1.3), holeM = [];
  const rig = K.sculpt("gm-rig", (s) => s.box(0.34, 0.06, 0.22, 0, 0, 0, "#f59e0b").box(0.12, 0.1, 0.14, -0.1, 0.06, 0, "#1f2937").cyl(0.012, 0.012, 0.62, 0.06, 0.06, 0, "#e5e7eb", { m: 1 })
    .box(0.05, 0.03, 0.05, 0.06, 0.66, 0, "#ef4444")); T0.g.add(rig); rig.visible = false;
  const rod = X.cyl(0.008, 0.008, 0.5, "#94a3b8", { m: 1 }); rig.add(rod); rod.position.set(0.06, 0.06, 0);
  const sec = secBox(X, K, RS, { w: 3.1, h: 2.2, d: 0.7, at: [-5.75, 0, -0.9], cw: 1024, tag: "Ордын загварын бүдүүвч зүсэлт — дарж томоор харах" });
  sec.top((c, W, H) => { c.fillStyle = "#5b4c3f"; c.fillRect(0, 0, W, H); });
  const lH = K.label("", [0, 0, 0], { cls: "hot" }).at(rig).show(false), lS = K.label("", [-5.75, 2.5, -0.9]);
  const brd = K.board({ w: 7.6, h: 2.5, at: [1.0, 0, -3.3], y: 1.7, px: 1300, title: "Хайгуулын самбар", draw: drawBoard });
  const km = (i, j) => `${nf(i * RC / 1000, 1)}, ${nf(j * RC / 1000, 1)} км`, kOf = (i, j) => j * RW + i;
  const hcol = (k) => (k >= 0 ? DT[Rg.dep[k].t][1] : "#9ca3af");
  /* ---------- давхарга зурах ---------- */
  function raster(fn, smooth) { const d = sim.data; for (let k = 0; k < RW * RH; k++) { const c = fn(k); d[k * 4] = c[0]; d[k * 4 + 1] = c[1]; d[k * 4 + 2] = c[2]; d[k * 4 + 3] = 255; }
    sc.putImageData(sim, 0, 0); oc.imageSmoothingEnabled = smooth; oc.drawImage(SC, -sx / 2, -sy / 2, RW * sx, RH * sy); }
  const px = (i) => i * sx, py = (j) => j * sy, hx2 = (h) => GK.h2r(h);
  function strline(fx, col, lw, dash) { oc.save(); oc.strokeStyle = col; oc.lineWidth = lw; if (dash) oc.setLineDash(dash); oc.beginPath(); for (let j = 0; j < RH; j++) { const x = px(fx(j)), y = py(j);
    if (j) oc.lineTo(x, y); else oc.moveTo(x, y); }
    oc.stroke(); oc.restore(); }
  function rivers(col, wf) { oc.save(); oc.strokeStyle = col; oc.lineCap = "round"; for (let k = 0; k < RW * RH; k++) { if (!Rg.S[k] || Rg.z.a[k] <= 0) continue; const d = Rg.dir[k]; if (d < 0) continue;
    const i = k % RW, j = k / RW | 0, i2 = i + GK.D8[d][0], j2 = j + GK.D8[d][1]; oc.lineWidth = wf ? wf(k) : 1 + 0.9 * LG(Rg.A.a[k] / 40 + 1) * sx / 4; oc.beginPath(); oc.moveTo(px(i), py(j));
      oc.lineTo(px(i2), py(j2)); oc.stroke(); }
    oc.restore(); }
  function brick() { oc.save(); oc.strokeStyle = "rgba(30,58,95,.55)"; oc.lineWidth = 1.2; for (let j = 0; j < RH; j++) for (let i = 0; i < RW; i++) { if (Rg.U[kOf(i, j)] !== 4) continue;
    const x = px(i), y = py(j); oc.beginPath(); oc.moveTo(x - sx / 2, y); oc.lineTo(x + sx / 2, y); oc.moveTo(x + ((i + j) % 2 ? -sx / 4 : sx / 4), y - sy / 2); oc.lineTo(x + ((i + j) % 2 ? -sx / 4 : sx / 4), y);
      oc.stroke(); }
    oc.restore(); }
  function teeth(fx, col, side) { oc.save(); oc.fillStyle = col; for (let j = 2; j < RH - 2; j += 4) { const x = px(fx(j)), y = py(j), s = sx * 0.9; oc.beginPath(); oc.moveTo(x, y - s); oc.lineTo(x, y + s);
    oc.lineTo(x + side * s * 1.3, y); oc.closePath(); oc.fill(); } oc.restore(); }
  function frame() { const W = OV.width, H = OV.height, b = 5000 / RC * sx; oc.fillStyle = "rgba(255,255,255,.85)"; oc.fillRect(W - b - 40, H - 46, b + 30, 36); oc.fillStyle = "#111827";
    oc.fillRect(W - b - 25, H - 22, b, 6);
    ctext(oc, "5 км", W - 25 - b / 2, H - 34, { s: 15, a: "center" }); oc.fillStyle = "#111827"; oc.beginPath(); oc.moveTo(W - 30, 14); oc.lineTo(W - 40, 40); oc.lineTo(W - 20, 40); oc.closePath(); oc.fill();
    ctext(oc, "Х", W - 30, 52, { s: 15, a: "center" }); }
  function layer() {
    const L = P.lay, Z = Rg.z.a, U = Rg.U, sea = [214, 230, 243], gray = (k) => { const v = 170 + clamp(Z[k] / 30, 0, 60); return [v, v, v + 4]; };
    const zmx = Rg.zmx || (Rg.zmx = GK.gstats(Rg.z).max), zmn = Rg.zmn || (Rg.zmn = GK.gstats(Rg.z).min);
    oc.fillStyle = "#e5e7eb"; oc.fillRect(0, 0, OV.width, OV.height);
    if (L === "rel") { raster((k) => (Z[k] <= 0 ? GK.cmap("bathy", clamp(1 - Z[k] / zmn, 0, 1)) : GK.cmap("elev", clamp(Z[k] / zmx, 0, 1))), true); rivers("#1d4ed8", () => 1.5); }
    else if (L === "geo") { raster((k) => hx2(GU[U[k]][1]), true); brick(); rivers("#2563eb"); strline(Rg.xF, "#111827", 3.5); teeth(Rg.xF, "#111827", -1); }
    else if (L === "cu") { raster((k) => (Z[k] <= 0 ? sea : GK.cmap("heat", clamp((LG(Rg.cu[k]) - 1) / 2.5, 0, 1))), true);
      oc.fillStyle = "rgba(17,24,39,.45)"; for (let j = 1; j < RH; j += 3) for (let i = 1; i < RW; i += 3) if (Z[kOf(i, j)] > 0) oc.fillRect(px(i) - 1.5, py(j) - 1.5, 3, 3); }
    else if (L === "au") { raster((k) => (Z[k] <= 0 ? sea : gray(k)), true); rivers("#475569", () => 1);
      oc.save(); oc.lineCap = "round"; for (let k = 0; k < RW * RH; k++) { const v = Rg.au[k]; if (!(v === v) || Rg.dir[k] < 0) continue; const i = k % RW, j = k / RW | 0, d = Rg.dir[k];
        oc.strokeStyle = GK.cmapHex("heat", clamp(LG(v) / 2.3, 0, 1)); oc.lineWidth = 2.5 + 2 * LG(Rg.A.a[k] / 40 + 1); oc.beginPath(); oc.moveTo(px(i), py(j));
          oc.lineTo(px(i + GK.D8[d][0]), py(j + GK.D8[d][1])); oc.stroke(); }
      oc.restore(); }
    else if (L === "mag") raster((k) => GK.cmap("div", clamp(Rg.mg[k] / 600, -1, 1)), true);
    else { raster((k) => { const c = hx2(GU[U[k]][1]); return U[k] === 0 ? sea : c.map((v) => Math.round(v * 0.45 + 140)); }, false);
      strline((j) => Rg.xC(j) - 7, "#1e3a8a", 4); teeth((j) => Rg.xC(j) - 7, "#1e3a8a", 1); strline(Rg.xF, "#111827", 3.5); teeth(Rg.xF, "#111827", -1);
      strline((j) => (Rg.xC(j) + Rg.xL(j)) / 2 + 2, "#dc2626", 3, [14, 10]); strline(Rg.xB, "#92400e", 3, [4, 6]);
      oc.strokeStyle = "#b91c1c"; oc.lineWidth = 2.5; for (const s of Rg.stk) { oc.beginPath(); oc.arc(px(s.i), py(s.j), s.r * sx, 0, TAU); oc.stroke(); }
      oc.fillStyle = "#1e3a8a"; for (const j of [16, 48]) { const x = px(2), y = py(j); oc.fillRect(x, y - 3, sx * 5, 6); oc.beginPath(); oc.moveTo(x + sx * 6.5, y); oc.lineTo(x + sx * 5, y - 9);
        oc.lineTo(x + sx * 5, y + 9); oc.fill(); }
      const T1 = [["Далайн хавтан", 3, 6], ["Хонхор", Rg.xC(30) - 7, 30], ["Магмын нум", (Rg.xC(4) + Rg.xL(4)) / 2 + 2, 4], ["Атираат-түлхэцийн бүс", (Rg.xL(60) + Rg.xF(60)) / 2, 60],
        ["Сав газар (синклинал)", Rg.xB(6), 6]];
      for (const [t, i, j] of T1) { oc.font = FNT(19, 800); const w = oc.measureText(t).width, x = clamp(px(i), w / 2 + 8, OV.width - w / 2 - 8), y = clamp(py(j), 18, OV.height - 18);
        oc.fillStyle = "rgba(255,255,255,.82)"; oc.fillRect(x - w / 2 - 6, y - 14, w + 12, 28); ctext(oc, t, x, y, { s: 19, a: "center", c: "#111827", w: 800 }); } }
    frame(); T0.overlay(OV);
  }
  /* ---------- зүсэлтийн бүдүүвч ---------- */
  function drawSec() {
    const t = P.typ; lS.set(t === "none" ? "Бүсийн зүсэлт (курсорын мөрөөр)" : DT[t][0]);
    sec.draw((c, W, H) => {
      c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, H); const top = 70, g0 = top + 50; c.fillStyle = "#0f172a"; c.fillRect(0, 0, W, 54);
      ctext(c, t === "none" ? "Баруун → зүүн зүсэлт (бүдүүвч)" : DT[t][0] + " — ордын загвар", 16, 28, { s: 28, c: "#f8fafc", max: W - 30 });
      const lay = (y0, y1, col) => { c.fillStyle = col; c.fillRect(0, y0, W, y1 - y0); }, lab = (s, x, y, o = {}) => ctext(c, s, x, y, Object.assign({ s: 22, w: 700, c: "#111827" }, o));
      if (t === "none") { const j = st.cur[1], Z = Rg.z.a, U = Rg.U, yZ = (h) => 300 - h * 0.1;
        for (let i = 0; i < RW; i++) { const x0 = i / RW * W, x1 = (i + 1) / RW * W, h = Z[kOf(i, j)], u = U[kOf(i, j)]; c.fillStyle = GU[u === 8 ? 6 : u][1];
          c.fillRect(x0, yZ(Math.max(h, -1200)), x1 - x0 + 1, H - yZ(h));
          if (h < 0) { c.fillStyle = "#93c5fd"; c.fillRect(x0, yZ(0), x1 - x0 + 1, yZ(h) - yZ(0)); } }
        c.fillStyle = "#4b5563"; c.beginPath(); c.moveTo(0, yZ(-1300)); c.lineTo(W * 0.62, H); c.lineTo(0, H); c.fill(); lab("Субдукц хийж буй далайн хавтан", 14, H - 60, { c: "#f8fafc", s: 20 });
        c.fillStyle = "#ef4444"; for (let q = 0; q < 3; q++) { const x = W * (0.3 + q * 0.025); c.fillRect(x, yZ(600) + 40, 6, H - yZ(600) - 140); } lab("магма", W * 0.33, H - 120, { c: "#b91c1c" });
        c.strokeStyle = "#111827"; c.lineWidth = 4; const xf = Rg.xF(j) / RW * W; c.beginPath(); c.moveTo(xf, yZ(500)); c.lineTo(xf - 60, H); c.stroke(); lab("хагарал", xf + 8, H - 40, { s: 20 });
        lab(`Мөр: ${nf(j * RC / 1000, 1)} км (хойд захаас)`, W - 14, top + 10, { a: "right", s: 20, c: "#475569" }); return; }
      if (t === "por") { lay(g0, H, "#b89ac4"); c.fillStyle = "#ec7676"; c.beginPath(); c.moveTo(W * 0.36, H); c.lineTo(W * 0.42, g0 + 150); c.quadraticCurveTo(W * 0.5, g0 + 70, W * 0.58, g0 + 150);
        c.lineTo(W * 0.64, H); c.fill();
        const ring = (r, col, lw) => { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.ellipse(W * 0.5, g0 + 260, r * 1.15, r, 0, Math.PI, TAU); c.stroke(); };
        ring(330, "#4d7c0f", 60); ring(230, "#facc15", 60); ring(140, "#fb923c", 70); c.save(); c.setLineDash([10, 8]); ring(185, "#991b1b", 26); c.restore();
        lay(g0, g0 + 36, "#d6d3d1"); lay(g0 + 36, g0 + 64, "#b45309"); lab("Уусгагдсан бүрхүүл (лимонит)", 14, g0 + 18, { s: 19 }); lab("Хоёрдогч баяжилтын бүс (халькоцит)", 14, g0 + 50, { s: 19, c: "#fef3c7" });
        lab("Пропилит (хлорит, эпидот)", 14, H - 30, { s: 20, c: "#f8fafc" }); lab("Филлит (кварц-серицит-пирит)", W - 14, g0 + 140, { a: "right", s: 20 });
        lab("Калийн (К-жонш, биотит)", W * 0.5, g0 + 230, { a: "center", s: 20 }); lab("Cu–Mo хүдрийн бүрхүүл 0.3–1 % Cu", W * 0.5, H - 30, { a: "center", s: 21, c: "#7f1d1d" });
        lab("Гранодиорит порфир шток", W * 0.5, g0 + 300, { a: "center", s: 19, c: "#7f1d1d" }); }
      else if (t === "skn") { for (let q = 0; q < 9; q++) { const y = g0 + q * 50; c.fillStyle = q % 2 ? "#6f9ad6" : "#5b8fd1"; c.fillRect(0, y, W, 50); c.strokeStyle = "rgba(15,23,42,.35)"; c.lineWidth = 2;
          for (let x = (q % 2) * 40; x < W; x += 80) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 50); c.stroke(); } }
        c.fillStyle = "#f1f5f9"; c.beginPath(); c.ellipse(W * 0.32, H, W * 0.3, H * 0.62, 0, Math.PI, TAU); c.fill(); c.fillStyle = "#8a6d3b"; c.beginPath();
          c.ellipse(W * 0.32, H, W * 0.22, H * 0.52, 0, Math.PI, TAU); c.fill();
        c.fillStyle = "#ec7676"; c.beginPath(); c.ellipse(W * 0.32, H, W * 0.17, H * 0.44, 0, Math.PI, TAU); c.fill();
        c.fillStyle = "#111827"; for (const [x, y] of [[0.49, 0.62], [0.47, 0.5], [0.42, 0.42]]) { c.beginPath(); c.ellipse(W * x, H * y, 26, 14, 0.7, 0, TAU); c.fill(); }
        lab("Интрузи (гранодиорит)", W * 0.32, H - 40, { a: "center", s: 21 }); lab("Гранат–пироксен скарн", W * 0.52, H - 80, { s: 20, c: "#fef3c7" });
          lab("Магнетит, халькопирит", W * 0.56, H * 0.52, { s: 20, c: "#111827" });
        lab("Гантиг (хувирсан шохойн чулуу)", W * 0.62, H * 0.38, { s: 20 }); lab("Шохойн чулуу", W - 14, g0 + 24, { a: "right", s: 21, c: "#f8fafc" }); }
      else if (t === "plc") { lay(g0, H, "#7c6f64"); c.fillStyle = "#c9b38a"; c.beginPath(); c.moveTo(W * 0.12, g0); c.quadraticCurveTo(W * 0.5, H * 0.95, W * 0.88, g0); c.fill();
        c.fillStyle = "#a08452"; c.beginPath(); c.moveTo(W * 0.22, g0 + 140); c.quadraticCurveTo(W * 0.5, H * 0.95, W * 0.78, g0 + 140); c.quadraticCurveTo(W * 0.5, H * 0.82, W * 0.22, g0 + 140); c.fill();
        c.fillStyle = "#facc15"; const R = rx(hash(7, 3)); for (let q = 0; q < 60; q++) { const u = R(), x = W * (0.3 + 0.4 * u), y = H * 0.9 - 30 * Math.sin(u * Math.PI) - R() * 26; c.beginPath();
          c.arc(x, y, 3 + R() * 3, 0, TAU); c.fill(); }
        c.fillStyle = "#60a5fa"; c.fillRect(W * 0.4, g0 - 4, W * 0.2, 14); lab("Гол", W * 0.5, g0 - 18, { a: "center", s: 20, c: "#1d4ed8" }); lab("Хайрга, элс (аллюви)", W * 0.5, g0 + 70, { a: "center", s: 21 });
        lab("Алт ёроолын чулуулгийн дээр баяжина (нягт 19.3 г/см³)", W * 0.5, H - 14, { a: "center", s: 19, c: "#fef3c7", max: W - 20 }); lab("Үндсэн чулуулаг", 14, H - 60, { s: 20, c: "#f8fafc" });
        lab("Хуучин дэнж", W * 0.04, g0 + 26, { s: 19 }); }
      else { const yS = (x, k) => g0 + 40 + k * 46 + 120 * Math.sin(Math.PI * x / W);
        for (let k = 0; k < 9; k++) { c.fillStyle = k % 3 === 2 ? "#1f2937" : k % 2 ? "#d9c27e" : "#b9a37a"; c.beginPath(); c.moveTo(0, yS(0, k)); for (let x = 0; x <= W; x += 16) c.lineTo(x, yS(x, k));
          for (let x = W; x >= 0; x -= 16) c.lineTo(x, yS(x, k + (k % 3 === 2 ? 0.35 : 1))); c.fill(); }
        c.fillStyle = "#f1f5f9"; c.fillRect(0, g0, W, 40); c.strokeStyle = "#111827"; c.lineWidth = 4; c.beginPath(); c.moveTo(W * 0.12, g0); c.lineTo(W * 0.04, H); c.stroke();
        c.strokeStyle = "#dc2626"; c.setLineDash([10, 8]); c.beginPath(); c.moveTo(W * 0.32, g0); c.lineTo(W * 0.4, g0 + 160); c.lineTo(W * 0.6, g0 + 160); c.lineTo(W * 0.68, g0); c.stroke(); c.setLineDash([]);
        lab("Нүүрсний үе давхарга", W * 0.5, g0 + 250, { a: "center", s: 21, c: "#fef3c7" }); lab("Ил уурхайн хил", W * 0.5, g0 + 140, { a: "center", s: 19, c: "#991b1b" });
          lab("Синклинал сав газар", W - 14, g0 + 22, { a: "right", s: 20 });
        lab("Хагарал", W * 0.13, H - 30, { s: 20, c: "#f8fafc" }); }
      lab("бүдүүвч, масштабгүй", W - 14, H - 14, { a: "right", s: 16, c: "#64748b" });
    });
  }
  /* ---------- самбар ---------- */
  function logBar(c, f, l0, l1, ticks, x, y, w, h, unit) { for (let q = 0; q < 64; q++) { c.fillStyle = GK.r2h(f((q + 0.5) / 64)); c.fillRect(x + w * q / 64, y, w / 64 + 0.8, h); }
    c.strokeStyle = "#334155"; c.lineWidth = 1.5; c.strokeRect(x, y, w, h); for (const v of ticks) { const tx = x + (LG(v) - l0) / (l1 - l0) * w; c.beginPath(); c.moveTo(tx, y + h); c.lineTo(tx, y + h + 8); c.stroke();
      ctext(c, String(v), tx, y + h + 22, { s: 17, a: "center", c: "#334155" }); } ctext(c, unit + " (лог)", x + w + 12, y + h / 2, { s: 17, c: "#334155" }); }
  function drawBoard(c, W, H) {
    const fd = found(), nd = Rg.dep.length; boardHead(c, W, `Хайгуул: ${LAY.find((q) => q[0] === P.lay)[1]}`, `Цооног ${st.holes.length}/${BUD} · олдсон орд ${fd.size}/${nd}`);
    const L = P.lay, x0 = 24, y0 = 80;
    if (L === "geo" || L === "tec") GU.forEach((u, k) => { const x = x0 + (k % 2) * 300, y = y0 + (k >> 1) * 44; c.fillStyle = u[1]; c.fillRect(x, y, 34, 26); c.strokeStyle = "#475569"; c.lineWidth = 1;
      c.strokeRect(x, y, 34, 26);
      ctext(c, u[0], x + 42, y + 13, { s: 18, max: 250 }); });
    if (L === "tec") { ctext(c, "▲ хонхор / түлхэц · ‒ ‒ магмын нумын тэнхлэг · ○ шток · ··· синклиналын тэнхлэг", x0, H - 26, { s: 17, c: "#334155", max: 600 }); }
    else if (L === "cu") { logBar(c, (t) => GK.cmap("heat", t), 1, 3.5, [10, 100, 1000], x0, y0 + 20, 520, 30, "ppm"); ctext(c, "Хөрсний дээж 1.5 км тор (лог хуваарь, сургалтын утга)", x0, y0 + 100, { s: 18,
      c: "#334155" }); }
    else if (L === "au") { logBar(c, (t) => GK.cmap("heat", t), 0, 2.3, [1, 10, 100], x0, y0 + 20, 520, 30, "ppb"); ctext(c, "Голын хурдасны Au: эх үүсвэрээс урсгалын дагуу буурна", x0, y0 + 100, { s: 18,
      c: "#334155" }); }
    else if (L === "mag") { GK.legendBar(c, "div", -600, 600, x0, y0 + 20, 520, 30, "нТл", { s: 18 }); ctext(c, "Магнетиттэй скарн, порфирын калийн цөм — эерэг аномали", x0, y0 + 100, { s: 18, c: "#334155" }); }
    else if (L === "rel") { const s0 = GK.gstats(Rg.z); GK.legendBar(c, "elev", 0, s0.max, x0, y0 + 20, 520, 30, "м", { s: 18 });
      ctext(c, `Хамгийн өндөр ${nf(s0.max, 0)} м · далайн гүн ${nf(-s0.min, 0)} м`, x0, y0 + 100, { s: 18, c: "#334155" }); }
    const bx = 660; ctext(c, "Илэрсэн орд", bx, 90, { s: 22, w: 800 }); let y = 126;
    Rg.dep.forEach((d, k) => { if (!fd.has(k)) return; const cl = st.cls[k]; c.fillStyle = "#475569"; c.beginPath(); c.arc(bx + 10, y, 9, 0, TAU); c.fill();
      ctext(c, `Орд ${k + 1} · ${km(Math.round(d.i), Math.round(d.j))} · ${cl ? DT[cl][0] : "ангилаагүй"}`, bx + 28, y, { s: 19, max: W - bx - 40, c: cl ? "#0f172a" : "#b45309" }); y += 36; });
    if (!fd.size) ctext(c, "— одоогоор илрээгүй. Давхаргуудыг харьцуулж цооног өрөмдөнө үү.", bx, y, { s: 18, c: "#64748b", max: W - bx - 20 });
  }
  /* ---------- үйлдэл ---------- */
  const found = () => new Set(st.holes.filter((h) => h[2] >= 0).map((h) => h[2]));
  const depAt = (i, j) => Rg.dep.findIndex((d) => Rg.inD(d, i, j));
  function grade(k, i, j) { const d = Rg.dep[k], r = rx(hash(st.seed, 77, i, j))(), q = Math.hypot(d.i - i, d.j - j) / Math.max(1, d.r);
    return d.t === "por" ? `Cu ${nf(0.9 - 0.5 * q + 0.15 * r, 2)} %, Mo ${nf(0.01 + 0.03 * r, 3)} %` : d.t === "skn" ? `Cu ${nf(0.9 + r, 1)} %, Fe ${nf(28 + 15 * r, 0)} %`
      : d.t === "plc" ? `Au ${nf(0.4 + 1.6 * r, 1)} г/м³ (хайрганд)` : `Нүүрс ${nf(3 + 9 * r, 1)} м зузаан үе`; }
  function pick(i, j) { if (st.dr) return; st.cur = [i, j]; T0.place(cur, i, j); X.setParam("ci", i * RC / 1000); X.setParam("cj", j * RC / 1000); X.step(1); if (P.typ === "none") drawSec(); }
  function drill() {
    if (st.dr) return; const [i, j] = st.cur; if (st.holes.length >= BUD) { X.note(`Өрөмдлөгийн төсөв (${BUD} цооног) дууссан — «Дүгнэлт»`, true); return; }
    if (Rg.z.a[kOf(i, j)] <= 0) { X.note("Далайд өрөмдөхгүй — эх газар дээр цэг сонгоно уу", true); return; }
    if (st.holes.some((h) => h[0] === i && h[1] === j)) { X.note("Энэ цэгт аль хэдийн өрөмдсөн", true); return; }
    st.dr = { p: 0 }; T0.place(rig, i, j); rig.visible = true; lH.show(false); X.step(2);
  }
  function addMark(h) { const m = T0.mark(h[0], h[1], hcol(h[2]), h[2] >= 0 ? 1 : 0.7); holeM.push(m); }
  function done() {
    const [i, j] = st.cur, k = depAt(i, j), fresh = k >= 0 && !found().has(k); st.dr = null; rod.position.y = 0.06; const h = [i, j, k]; st.holes.push(h); addMark(h);
    if (k >= 0) st.sel = k; const u = Rg.U[kOf(i, j)], g = k >= 0 ? grade(k, i, j) : "тархалтын агуулга";
    X.row([String(st.holes.length), km(i, j), GU[u][0], k >= 0 ? (fresh ? `Орд ${k + 1} илэрлээ` : `Орд ${k + 1}`) : "хүдэржилтгүй", g]);
    lH.set(k >= 0 ? `Орд ${k + 1}: ${g}` : "Хүдэржилтгүй").show(true); X.note(k >= 0 ? `Хүдэржилт! ${g}${fresh ? " — шинэ орд, төрлийг нь ангилна уу" : ""}` : "Хоосон цооног — бусад давхаргыг харьцуулна уу", k < 0);
    plotDisc(); brd.dirty(); X.step(fresh ? 3 : 2);
  }
  function plotDisc() { const land = Rg.z.a.reduce((s, v) => s + (v > 0 ? 1 : 0), 0), fr = Rg.fr || (Rg.fr = Rg.dep.map((d) => { let c = 0; for (let k = 0; k < RW * RH;
    k++) if (Rg.z.a[k] > 0 && Rg.inD(d, k % RW, k / RW | 0)) c++;
    return c / land; }));
    const a = [], b = [], s = new Set(); st.holes.forEach((h, n) => { if (h[2] >= 0) s.add(h[2]); a.push([n + 1, s.size]); b.push([n + 1, +fr.reduce((t, f) => t + 1 - (1 - f) ** (n + 1), 0).toFixed(3)]); });
    X.plotSet(0, a); X.plotSet(1, b); }
  function classify() {
    const t = P.typ; if (st.sel < 0) { X.note("Эхлээд цооногоор орд илрүүлнэ үү", true); return; } if (!DT[t]) { X.note("«Ордын төрөл»-өөс сонгоно уу", true); return; }
    st.cls[st.sel] = t; X.row(["—", `Орд ${st.sel + 1}`, "Ангилал", DT[t][0], ""]); X.note(`Орд ${st.sel + 1} → ${DT[t][0]}`); brd.dirty(); X.step(4);
  }
  function analyse() {
    const fd = [...found()]; if (fd.length < 2) { X.note("Шинжилгээнд дор хаяж 2 орд илрүүлсэн байх шаардлагатай", true); return; }
    const Z = Rg.z.a, U = Rg.U, nearS = (i, j, b) => Rg.stk.some((s) => Math.hypot(s.i - i, s.j - j) <= s.r + b);
    const ZN = [["Интрузийн орчим (≤ 2 км)", (i, j) => nearS(i, j, 4), "#dc2626"], ["Шохойн чулуу–интрузийн контакт", (i, j) => U[kOf(i, j)] === 4 && nearS(i, j, 3), "#7c3aed"],
      ["Аллюви (голын хөндий)", (i, j) => U[kOf(i, j)] === 8, "#eab308"], ["Нүүрстэй формаци", (i, j) => U[kOf(i, j)] === 7, "#111827"]];
    let land = 0; const ar = ZN.map(() => 0); for (let j = 0; j < RH; j++) for (let i = 0; i < RW; i++) { if (Z[kOf(i, j)] <= 0) continue; land++; ZN.forEach((z, q) => { if (z[1](i, j)) ar[q]++; }); }
    const bars = [], txt = []; ZN.forEach((z, q) => { const n = fd.filter((k) => { const d = Rg.dep[k]; return z[1](Math.round(d.i), Math.round(d.j)); }).length, a = ar[q] / land * 100, b = n / fd.length * 100;
      bars.push([z[0].split(" (")[0] + " — талбай %", +a.toFixed(1), "#94a3b8"], [z[0].split(" (")[0] + " — орд %", +b.toFixed(0), z[2]]); if (n) txt.push(`${z[0]}: талбайн ${nf(a, 1)} %, ордын ${nf(b, 0)} %`); });
    X.bars(bars); st.ana = 1; X.note("Ордууд тектоник бүтэцтэй холбоотой цөөн бүсэд төвлөрнө: " + txt.join("; ")); X.step(4);
  }
  function score() {
    const fd = found(), nd = Rg.dep.length, ok2 = [...fd].filter((k) => st.cls[k] === Rg.dep[k].t).length, nh = st.holes.length, hit = st.holes.filter((h) => h[2] >= 0).length, ns = [0, 1, 2, 3, 4,
      5].filter((q) => st.seen >> q & 1).length;
    const sF = Math.round(30 * fd.size / nd), sC = Math.round(30 * ok2 / nd), eff = nh >= 4 ? hit / nh : 0, sE = eff >= 0.5 ? 10 : eff >= 0.3 ? 5 : 0, sL = ns >= 5 ? 15 : ns >= 3 ? 8 : 0, sA = st.ana ? 15 : 0,
      sc0 = sF + sC + sE + sL + sA;
    const tl = Rg.dep.map((d, k) => `Орд ${k + 1} — ${DT[d.t][0]}${fd.has(k) ? (st.cls[k] ? (st.cls[k] === d.t ? " ✓" : " ✗ (" + DT[st.cls[k]][0] + ")") : " (ангилаагүй)") : " (илрээгүй)"}`);
    X.result(`<b>Дүгнэлт — ${sc0}/100</b><br>${ok(fd.size === nd)} Илрүүлсэн орд: ${fd.size}/${nd} (${sF}/30)<br>${ok(ok2 === nd)} Зөв ангилсан: ${ok2}/${nd} (${sC}/30)<br>` +
      `${ok(sA)} Орон зайн шинжилгээ — орд ба тектоник бүтэц (${sA}/15)<br>${ok(sE === 10)} Өрөмдлөгийн үр ашиг: ${hit}/${nh} цооног хүдэртэй (${sE}/10)<br>` +
      `${ok(sL === 15)} Харьцуулсан давхарга: ${ns}/6 (${sL}/15)<br><span style="font-size:.92em">${tl.map(esc).join("<br>")}</span>`);
    X.step(5);
  }
  function rebuild() { holeM.forEach((m) => m.parent && m.parent.remove(m)); holeM.length = 0; st.holes.forEach(addMark); T0.place(cur, st.cur[0], st.cur[1]);
    const lh = st.holes[st.holes.length - 1], rp = st.dr ? st.cur : lh; rig.visible = !!rp; if (rp) T0.place(rig, rp[0], rp[1]);
    lH.show(false); layer(); drawSec(); X.plotClear(); plotDisc(); brd.dirty(); }
  function regen(s) { st.seed = s; Rg = region(s); T0.set(Rg.z, { rebase: true }); }
  return {
    title: "Ашигт малтмалын орд: порфир, скарн, шороон алт, нүүрсний сав газар ба тектоник орчин",
    goal: "Зохиомол бүсийн (48 × 32 км) <b>геологийн, геохимийн, геофизикийн</b> давхаргуудыг харьцуулж, " + BUD + " цооногоор <b>орд илрүүлэх</b>, төрлийг нь " +
      "(<b>порфир, скарн, шороон алт, нүүрс</b>) ангилах, ашигт малтмалын тархалтыг <b>тектоник бүтэц</b>тэй (магмын нум, контакт, голын хөндий, сав газар) харьцуулах.",
    kit: ["Зохиомол бүсийн 3D газрын зураг (500 м нүд)", "6 давхарга: геологи, рельеф, хөрсний Cu, голын хурдасны Au, соронзон, тектоник", "Өрмийн машин (төсөв " + BUD + " цооног)",
      "Ордын загварын бүдүүвч зүсэлт", "Хайгуулын самбар (тайлбар, илэрсэн орд)"],
    theory: "<b>Металлогени</b> — ордууд тектоникийн тодорхой орчинд үүснэ. Далайн хавтан субдукц хийж <b>магмын нум</b> үүсгэнэ: гранодиорит порфир штокын дээд хэсэгт " +
      "<b>порфирын Cu–Mo(–Au)</b> орд (калийн → филлит → пропилит хувирлын бүс, тархмал хүдэр 0.3–1 % Cu); шток <b>шохойн чулуутай шүргэлцсэн</b> контактад гранат-пироксен " +
      "<b>скарн</b> (магнетит, халькопирит). Үндсэн ордоос элэгдсэн алт нягт (19.3 г/см³) тул гол уулаас гарч налуу багасах хөндийд <b>шороон алт</b> болон хуримтлагдана. " +
      "Нумын ар талын нам дор <b>сав газарт</b> намгийн ургамал булагдаж нүүрсжинэ.<br><b>Хайгуулын шинж</b>: хөрсний Cu-ийн гало, голын хурдасны Au урсгалын дагуу эх үүсвэр рүү ихэснэ, " +
      "магнетиттэй скарн эерэг соронзон аномали өгнө. Жишээ: Монголын Эрдэнэт, Оюу толгой (порфир). Утгууд — ойролцоо, сургалтын.",
    safety: "Хээрийн хайгуулд: өрмийн машины эргэх хэсэг, өндөр даралтын шингэнээс зайтай, дуулга, бээлий, нүдний шил; хуучин уурхайн нүх, ил уурхайн хажуу налууд ойртохгүй. " +
      "Голын хөндийд үерийн аюулыг тооцно.",
    steps: ["Давхаргуудыг ээлжлэн сонгож геологи, Cu, Au, соронзон, тектоникийг харьцуулна.", "Газрын зураг дээр дарж цэг сонгоно (цэнхэр тэмдэг).",
      "«Өрөмдөх» — цооногийн үр дүнг хүснэгтээс уншина.", "Илэрсэн ордын төрлийг сонгож «Ангилах»; зүсэлтээс загварыг шалгана.", "«Шинжилгээ» — ордын тархалтыг тектоник бүсийн талбайтай харьцуулна.",
      "«Дүгнэлт» — оноо."],
    params: [
      { k: "lay", n: "Давхарга", opts: LAY, v: "geo" },
      { k: "typ", n: "Ордын төрөл (ангилах, зүсэлт)", opts: [["none", "— бүсийн зүсэлт —"]].concat(DTK.map((t) => [t, DT[t][0]])), v: "none" },
      { k: "ci", n: "Курсор, баруунаас", u: "км", min: 0, max: (RW - 1) * RC / 1000, step: 0.5, v: 24 },
      { k: "cj", n: "Курсор, хойдоос", u: "км", min: 0, max: (RH - 1) * RC / 1000, step: 0.5, v: 16 },
    ],
    actions: [{ k: "drill", n: "Өрөмдөх", icon: "arrow", pri: true }, { k: "cls", n: "Ангилах", icon: "tag" }, { k: "ana", n: "Шинжилгээ", icon: "search" }, { k: "new", n: "Шинэ бүс", icon: "shuffle" },
      { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Цооногийн дугаар", y: "Илэрсэн ордын тоо", series: [{ n: "Таны хайгуул", c: "#dc2626" }, { n: "Санамсаргүй (хүлээгдэх)", c: "#94a3b8" }] },
    cols: ["№", "Байрлал", "Геологи", "Үр дүн", "Агуулга"],
    view: K.view({ w: SM ? 13 : 15, h: 7.8, target: [SM ? -1.1 : -0.7, 0.9, -0.3], dir: [0, 1.15, 1] }),
    reset() { regen(seed0()); st.holes = []; st.cls = []; st.ana = 0; st.dr = null; st.sel = -1; st.cur = [48, 32]; st.seen = 1 << LAYK.indexOf(P.lay); X.clearRows(); X.result(null); rebuild(); },
    onParam(k) {
      if (k === "lay") { st.seen |= 1 << LAYK.indexOf(P.lay); layer(); brd.dirty(); X.step(0); }
      else if (k === "typ") drawSec();
      else if (k === "ci" || k === "cj") pick(clamp(Math.round(+P.ci * 1000 / RC), 0, RW - 1), clamp(Math.round(+P.cj * 1000 / RC), 0, RH - 1));
    },
    onAction(k) { if (k === "drill") drill(); else if (k === "cls") classify(); else if (k === "ana") analyse(); else if (k === "new") { this.reset(); X.note("Шинэ зохиомол бүс"); } else if (k === "chk") score(); },
    tick(dt) { dt = clamp(dt, 0, 0.05); if (!st.dr) return; st.dr.p = Math.min(1, st.dr.p + dt / 1.6); rod.position.y = 0.06 - 0.45 * st.dr.p; rod.rotation.y += dt * 12; if (st.dr.p >= 1) done(); },
    read: () => { const [i, j] = st.cur, k = kOf(i, j), z = Rg.z.a[k], L = P.lay, v = L === "cu" ? Rg.cu[k] : L === "au" ? Rg.au[k] : L === "mag" ? Rg.mg[k] : NaN;
      return [["Курсор", km(i, j)], ["Өндөр", nf(z, 0), "м"], ["Геологи", GU[Rg.U[k]][0]], ["Давхаргын утга", v === v ? nf(v, 0) : "—", v === v ? { cu: "ppm", au: "ppb", mag: "нТл" }[L] : ""],
        ["Цооног", `${st.holes.length}/${BUD}`], ["Илэрсэн орд", `${found().size}/${Rg.dep.length}`]]; },
    busy: () => !!st.dr,
    snap: () => pack({ seed: st.seed, holes: st.holes, cls: st.cls.map((t) => t || ""), seen: st.seen, ana: st.ana, cur: st.cur, dr: st.dr, sel: st.sel }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed) && s.seed !== st.seed) regen(s.seed);
      const nd = Rg.dep.length, ij = (a) => [clamp(Math.round(num(a?.[0], 0, RW - 1, 48)), 0, RW - 1), clamp(Math.round(num(a?.[1], 0, RH - 1, 32)), 0, RH - 1)];
      st.holes = arr(s.holes, BUD).filter(Array.isArray).map((h) => { const [i, j] = ij(h); return [i, j, depAt(i, j)]; });
      st.cls = arr(s.cls, nd).map((t) => (DT[t] ? t : "")); st.seen = Math.round(num(s.seen, 0, 63, 1)); st.ana = s.ana ? 1 : 0; st.cur = ij(s.cur);
      st.dr = s.dr && typeof s.dr === "object" ? { p: num(s.dr.p, 0, 0.999, 0) } : null; st.sel = Math.round(num(s.sel, -1, nd - 1, -1)); rebuild();
    },
    dispose() { RS.dispose(); },
  };
};

GK.engine("gmin", M);
})();
