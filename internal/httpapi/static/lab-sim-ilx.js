/* surgalt.mn — лабораторийн хөдөлгүүр «ilx»: Илчит тэрэг 7–12 (ангилал «ilchit») — дизель илчит тэрэгний (2ТЭ116 төрлийн, 1520 мм) тоноглол.
   Тоон утга бүр — СУРГАЛТЫН УТГА (үйлдвэрийн ба ашиглалтын дүрмийн жишгээр ойролцоо), албан ёсны норм биш; итгэлтэй норм нь kit/theory-д тэмдэглэгдсэн.
   lube — тосолгоо: картер → үндсэн насос (Q = q·n − λ·p/ν) → хамгаалах хавхлага → бүдүүн шүүлтүүр → тос хөргөгч → нарийн шүүлтүүр (тойруу хавхлага)
          → гол магистраль → холхивч (Q ∝ h³·p/ν) ба поршень хөргөх цацлага (Q ∝ √p), төвөөс зугтах шүүлтүүр; ν(T) — Вальтерийн томьёо;
          урьдчилан тослох насос, асаах блокировк (тосны даралтын реле), бага даралтын хамгаалалт, тос/усны дулааны баланс
   brk  — тоормосны тэжээлийн тал: 2 шатлалт компрессор (бүтээмж ∝ n_д), даралтын зохицуулагч 7.5/9.0, гол резервуар 4×250 л, хамгаалах хавхлага,
          кран №395 (ТМ 5.0–5.2), №254 (ТЦ ≤ 3.8–4.0); сорил: бүтээмж (7→8), ажиллах мөчлөг (ПВ), ТМ ба ГР-ын нягт, туслах тоормосны шат; seed-ийн гэмтэл
   cab  — удирдлагын бүхээг: хянагч 0–15, реверсор, кран №395/№254, хурд хэмжүүр, манометрүүд, амперметр, вольтметр, T ус/тос, кабины дохио,
          сэрэмжлүүлгийн бариул, элс, дуут дохио; «Танилцах» ба «Шалгалт» (seed-ийн хэвийн бус заалт → «юу буруу байна?»)
   run  — явах анги: 3 тэнхлэгт тэрэг (рам, букс, пүрш, жийргэвч, резин-металл тулгуур, тэнхлэгт тулсан ТЭД, араа 75/17, Ø1050); 12 дугуйн жинлэлт,
          хатуу биеийн 3 чөлөөний (z, θ, φ) статик тэнцвэр, жийргэвчээр тэнхлэгийн ачааллыг жигдлэх (±3 %, ±4 %)
   elq  — цахилгаан тоноглол: дизель асаах дараалал (АБ → тос насос → тосны даралтын реле → асаах контактор → стартер-генератор → түлш → 75 В цэнэглэлт),
          контакторын хүснэгт, гүйдлийн зам; хамгаалалт: урвуу хугацааны хэт гүйдэл (сонгомол байдал), газардлага, хий эргэлт, ӨХК-ын түгжээ
   dgn  — техникийн оношилгоо: бортын систем (37 мэдрэгч), аяллын бүртгэл (seed) → тренд, алдааны код, жинхэнэ гэмтэл ↔ мэдрэгчийн гэмтэл, шийдвэр
   Гэрээ — lab.js-ийн эхэнд. 1 = 1 дм (том тоноглолыг масштабтай диорамаар). Кадр бүрд геометр/материал үүсгэхгүй; санамсаргүй тоо — зөвхөн
   seed-тэй mulberry32 (snap-д орно); канвас ≤ 10 Гц; dt ≤ 0.05 с. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180, PA = 1.033, GW = 9.81;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const num = (v, a, b, d) => clamp(fin(+v, d), a, b);
const oneOf = (v, list, d) => list.includes(v) ? v : d;
const rd = (v, d = 2) => +fin(v).toFixed(d);
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return (v < 0 ? "−" : "") + a.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0 });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; return m;
};
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
const isLow = () => innerWidth < 760 || (navigator.deviceMemory || 8) < 4;
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  f.i = (n) => Math.min(n - 1, Math.floor(f() * n));
  return f;
}
let SEQ = 0;
const newSeed = () => ((Date.now() + (++SEQ) * 0x9E3779B1) >>> 0) || 1;
const at = (m, x = 0, y = 0, z = 0) => (m.position.set(x, y, z), m);
// x / z тэнхлэгийн дагуух цилиндр (төв нь байрлал дээр)
const cylX = (X, r, len, c, o = {}) => { const m = X.cyl(r, r, len, c, o); m.geometry.translate(0, -len / 2, 0); m.rotation.z = Math.PI / 2; return m; };
const cylZ = (X, r, len, c, o = {}) => { const m = X.cyl(r, r, len, c, o); m.geometry.translate(0, -len / 2, 0); m.rotation.x = Math.PI / 2; return m; };
const tube = (X, pts, r, c, o) => { const m = X.tube(pts, r, c, o); X.g.add(m); return m; };
// InstancedMesh: list — [[x,y,z, sx,sy,sz, rx,ry,rz], …]
function inst(X, geo, m, list, cols, parent) {
  const im = new T.InstancedMesh(geo, m, Math.max(1, list.length)), o = new T.Object3D();
  list.forEach((q, i) => { o.position.set(q[0], q[1], q[2]); o.rotation.set(q[6] || 0, q[7] || 0, q[8] || 0); o.scale.set(q[3] ?? 1, q[4] ?? 1, q[5] ?? 1); o.updateMatrix();
    im.setMatrixAt(i, o.matrix); if (cols) im.setColorAt(i, X.col(cols[i % cols.length])); });
  im.instanceMatrix.needsUpdate = true; (parent || X.g).add(im); return im;
}
const _o = T ? new T.Object3D() : null, _v = T ? new T.Vector3() : null;
function iset(im, i, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) { _o.position.set(x, y, z); _o.rotation.set(rx, ry, rz); _o.scale.set(sx, sy, sz); _o.updateMatrix(); im.setMatrixAt(i, _o.matrix); }
const iupd = (im) => { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; };
// пүршний мушгиа (нэг удаа)
function helixGeo(r, h, turns, wr) { const p = [], N = turns * 14; for (let i = 0; i <= N; i++) { const a = i / 14 * TAU; p.push(new T.Vector3(Math.cos(a) * r, h * i / N, Math.sin(a) * r));
  } return new T.TubeGeometry(new T.CatmullRomCurve3(p), N * 2, wr, 6, false); }
// гэрэлт дохио: {mesh, set(on)}
function lamp(X, hex, r = 0.13) {
  const m = own(X, "#1f2937", { e: hex, ei: 0, r: 0.35 }), on = X.col(hex), off = X.col("#273142"), s = new T.Mesh(new T.SphereGeometry(r, 16, 12), m); let st = null;
  return { mesh: s, set(b) { b = !!b; if (b === st) return; st = b; m.emissiveIntensity = b ? 1.7 : 0; m.color.copy(b ? on : off); } };
}
/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const FM = (px) => `700 ${px}px ui-monospace, Menlo, Consolas, monospace`;
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function box2(c, x, y, w, h, fill, stroke, lw = 2) { if (fill) { c.fillStyle = fill; c.fillRect(x, y, w, h); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.strokeRect(x, y, w, h); } }
function line2(c, pts, col, lw = 2, dash) { c.strokeStyle = col; c.lineWidth = lw; if (dash) c.setLineDash(dash); c.beginPath();
  pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke(); if (dash) c.setLineDash([]); }
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
// заагч хэмжүүр (1 эсвэл 2 зүүтэй): {g, set(v, v2)}
function gauge(X, o = {}) {
  const r = o.r || 0.3, lo = o.min ?? 0, hi = o.max ?? 10, st = o.step || (hi - lo) / 5, g = new T.Group();
  const body = X.cyl(r, r, 0.12, o.body || "#1f2937", { m: 0.6, r: 0.35, seg: 32 }); body.rotation.x = Math.PI / 2; body.position.z = -0.06; g.add(body);
  const [cv, c] = canvas(256, 256); c.fillStyle = o.face || "#fbfbf7"; c.fillRect(0, 0, 256, 256); c.translate(128, 128);
  const ang = (v) => (-135 + 270 * (v - lo) / (hi - lo)) * D2R, ink = o.ink || "#111827";
  if (o.red != null) { c.strokeStyle = "#ef4444"; c.lineWidth = 9; c.beginPath(); c.arc(0, 0, 108, ang(o.red) - Math.PI / 2, ang(o.redTo ?? hi) - Math.PI / 2); c.stroke(); }
  if (o.green) { c.strokeStyle = "#16a34a"; c.lineWidth = 9; c.beginPath(); c.arc(0, 0, 108, ang(o.green[0]) - Math.PI / 2, ang(o.green[1]) - Math.PI / 2); c.stroke(); }
  for (let v = lo; v <= hi + 1e-9; v += st / 5) { const a = ang(v), maj = Math.abs((v - lo) / st - Math.round((v - lo) / st)) < 1e-6, l = maj ? 20 : 10; c.strokeStyle = ink;
    c.lineWidth = maj ? 3 : 1.4; c.beginPath(); c.moveTo(Math.sin(a) * 116, -Math.cos(a) * 116); c.lineTo(Math.sin(a) * (116 - l), -Math.cos(a) * (116 - l)); c.stroke(); }
  c.font = F(22, 800); c.fillStyle = ink; c.textAlign = "center"; c.textBaseline = "middle";
  for (let v = lo; v <= hi + 1e-9; v += st) { const a = ang(v); c.fillText(String(+v.toFixed(2)), Math.sin(a) * 80, -Math.cos(a) * 80); }
  c.font = F(19, 800); c.fillStyle = o.ink2 || "#334155"; c.fillText(o.unit || "кгс/см²", 0, 46); if (o.title) { c.font = F(18, 800); c.fillText(o.title, 0, 72); }
  const face = new T.Mesh(new T.CircleGeometry(r * 0.93, 40), new T.MeshBasicMaterial({ map: ctex(cv), toneMapped: false })); face.position.z = 0.063; g.add(face);
  const mk = (cc, z) => { const ng = new T.BoxGeometry(0.02 + r * 0.03, r * 0.8, 0.006); ng.translate(0, r * 0.8 / 2 - r * 0.1, 0); const n = new T.Mesh(ng, X.mat(cc, { r: 0.4 }));
    n.position.z = z; g.add(n); return n; };
  const n1 = mk(o.c1 || "#dc2626", 0.072), n2 = o.two ? mk(o.c2 || "#111827", 0.078) : null;
  const cl = (v) => clamp(fin(v, lo), lo - 0.02 * (hi - lo), hi + 0.04 * (hi - lo));
  return { g, set(v, v2) { n1.rotation.z = -ang(cl(v)); if (n2 && v2 != null) n2.rotation.z = -ang(cl(v2)); } };
}
// бөөмсийн систем (ShaderMaterial, GLSL ES 1.0): нэг draw call, бөөм бүр өөрийн өнгө, тунгалаг, хэмжээтэй
function ptsys(X, n, o = {}) {
  const geo = new T.BufferGeometry(), pos = new Float32Array(n * 3), pc = new Float32Array(n * 3), al = new Float32Array(n), sz = new Float32Array(n);
  geo.setAttribute("position", new T.BufferAttribute(pos, 3)); geo.setAttribute("pcol", new T.BufferAttribute(pc, 3)); geo.setAttribute("alpha", new T.BufferAttribute(al, 1));
    geo.setAttribute("psize", new T.BufferAttribute(sz, 1));
  const m = new T.ShaderMaterial({ uniforms: { uS: { value: o.scale || 700 } }, transparent: true, depthWrite: false, blending: o.add ? T.AdditiveBlending : T.NormalBlending,
    vertexShader: "attribute vec3 pcol; attribute float alpha; attribute float psize; uniform float uS; varying vec3 vC; varying float vA; void main(){ vC = pcol; vA = alpha; vec4 mv = " +
      "modelViewMatrix * vec4(position, 1.0); gl_PointSize = clamp(psize * uS / max(0.2, -mv.z), 1.0, 96.0); gl_Position = projectionMatrix * mv; }",
    fragmentShader: "varying vec3 vC; varying float vA; void main(){ vec2 d = gl_PointCoord - 0.5; float r = dot(d, d) * 4.0; if (r > 1.0) discard; gl_FragColor = vec4(vC, vA * (1.0 - r)); }" });
  const p = new T.Points(geo, m); p.frustumCulled = false; p.renderOrder = 6; (o.parent || X.g).add(p);
  return { p, pos, pc, al, sz, n, upd() { for (const k of ["position", "pcol", "alpha", "psize"]) geo.attributes[k].needsUpdate = true; } };
}
const hex3 = (h) => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
// polyline зам ба түүн дээрх цэг
function path(pts) { const v = pts.map((p) => new T.Vector3(p[0], p[1], p[2])), c = [0]; for (let i = 1; i < v.length; i++) c.push(c[i - 1] + v[i].distanceTo(v[i - 1]));
  return { v, c, L: Math.max(1e-3, c[c.length - 1]) }; }
function pathAt(pa, u, out) { const d = clamp(u, 0, 1) * pa.L; let i = 1; while (i < pa.c.length - 1 && pa.c[i] < d) i++; const t = (d - pa.c[i - 1]) / Math.max(1e-6, pa.c[i] - pa.c[i - 1]);
  return out.copy(pa.v[i - 1]).lerp(pa.v[i], t); }
// урсгалын бөөмс: зам бүрт n бөөм — set(k, хурд дм/с, "#hex") · upd(dt)
function flows(X, lines, n, o = {}) {
  const P = lines.map(path), N = P.length * n, ps = ptsys(X, N, { scale: o.scale || 520, add: o.add }), u = new Float32Array(N), sp = new Float32Array(P.length), cl = P.map(() => [1, 1, 1]);
  for (let i = 0; i < N; i++) { u[i] = ((i % n) + 0.5) / n; ps.sz[i] = o.size || 0.1; }
  const v = new T.Vector3();
  return { P, set(k, s, hex) { sp[k] = fin(s); if (hex) cl[k] = hex3(hex); },
    upd(dt) {
      for (let k = 0; k < P.length; k++) { const on = Math.abs(sp[k]) > 1e-3, c = cl[k];
        for (let j = 0; j < n; j++) { const i = k * n + j; if (on) u[i] = (((u[i] + sp[k] * dt / P[k].L) % 1) + 1) % 1; pathAt(P[k], u[i], v);
          ps.pos[i * 3] = v.x; ps.pos[i * 3 + 1] = v.y; ps.pos[i * 3 + 2] = v.z; ps.al[i] = on ? 0.92 : 0; ps.pc[i * 3] = c[0]; ps.pc[i * 3 + 1] = c[1]; ps.pc[i * 3 + 2] = c[2]; } }
      ps.upd(); } };
}
// дүгнэлт: [[ok, оноо, "текст"], …] → {sc, html} (текст — зөвхөн хөдөлгүүрийн өөрийн мөр, тоо)
function grade(items) {
  let sc = 0, mx = 0; const li = items.map(([ok, pts, t]) => { mx += pts; if (ok) sc += pts; return `<li>${ok ? "✓" : "✗"} ${t} <small>(${ok ? pts : 0}/${pts})</small></li>`; }).join("");
  return { sc: Math.round(100 * sc / Math.max(1, mx)), html: `<ul>${li}</ul>` };
}
// тэмдэглэл/дүгнэлтийн өнгө: ok — ногоон, үгүй — улаан (канвас)
const OKC = (ok) => ok ? "#4ade80" : "#f87171";

const M = {};

/* ======================= lube — тосолгооны систем ======================= */
// Вальтер: lg lg(ν + 0.7) = A − B·lg T_K; тохируулга ν40 ≈ 130, ν100 ≈ 14 мм²/с (SAE 40 ангиллын дизелийн тос — сургалтын)
const WA = 8.7952, WB = 3.3936;
const nuW = (t) => { const x = WA - WB * Math.log10(clamp(fin(t, 20), -45, 170) + 273.15); return Math.pow(10, Math.pow(10, Math.min(x, 0.85))) - 0.7; };
// q — насосны ажлын эзэлхүүн (л/с·эрг/мин), lam — дотоод алдагдал, Cb — холхивчийн дамжуулалт (h³/ν), Cj — цацлага, Ccf — төвөөс зугтах шүүлтүүр,
// Rs/Rf — бүдүүн шүүлтүүр+хөргөгч / нарийн шүүлтүүрийн эсэргүүцэл (ν = 30-д), prv — хамгаалах хавхлага, pby — тойруу хавхлага, Qpre — урьдчилан тослох насос
const LB = { q: 0.02, lam: 5.6, Cb: 19400, Cj: 2.13, Ccf: 0.57, Rs: 0.053, Rf: 0.0353, prv: 9.0, pby: 2.5, Qpre: 4.0, ppre: 3.0, C: 1500, UA: 30, Cw: 5000, pOk: 0.5 };
const lbTrip = (n) => n <= 600 ? 1.0 : 2.0; // бага даралтын хамгаалалтын босго (сургалтын)
function lbNet(n, t, h, cf, pre) {
  const nu = nuW(t), r = nu / 30, rs = LB.Rs * Math.pow(r, 0.6), rf = LB.Rf * Math.pow(r, 0.8) * (1 + 6 * cf), gb = LB.Cb * h * h * h / nu;
  const dpF = (Q) => Math.min(rf * Q, LB.pby + 0.01 * Q), qc = (pg) => gb * pg + LB.Cj * Math.sqrt(Math.max(0, pg));
  const pout = (pg) => { const Q = qc(pg); return pg + rs * Q + dpF(Q); };
  const avail = (po) => Math.max(0, LB.q * n - LB.lam * po / nu) + (pre ? LB.Qpre * clamp((LB.ppre + 0.2 - po) / 0.4, 0, 1) : 0);
  const need = (pg) => qc(pg) + (n > 0 || pre ? LB.Ccf * Math.sqrt(pout(pg)) * (n > 0 ? 1 : 0.3) : 0);
  let a = 0, b = 14;
  if (avail(0) <= 1e-6) return { nu, pg: 0, po: 0, Q: 0, Qb: 0, Qj: 0, Qcf: 0, Qrv: 0, Qp: 0, dpF: 0, dpS: 0, byp: false };
  for (let i = 0; i < 44; i++) { const m = (a + b) / 2; if (avail(pout(m)) - need(m) > 0) a = m; else b = m; }
  let pg = (a + b) / 2, Qrv = 0;
  if (pout(pg) > LB.prv) { a = 0; b = pg; for (let i = 0; i < 44; i++) { const m = (a + b) / 2; if (pout(m) < LB.prv) a = m; else b = m; } pg = (a + b) / 2; Qrv = Math.max(0, avail(LB.prv) - need(pg)); }
  const Q = qc(pg), po = Math.min(LB.prv, pout(pg)), Qcf = need(pg) - Q;
  return { nu, pg, po, Q, Qb: gb * pg, Qj: Q - gb * pg, Qcf, Qrv, Qp: Q + Qcf + Qrv, dpF: dpF(Q), dpS: rs * Q, byp: rf * Q > LB.pby };
}
// хоёр температурт гол магистралын даралт хамгаалалтын босготой тэнцэх холхивчийн завсар h* (сул эргэлтэд)
function lbCrit(t, cf) { let a = 0.06, b = 0.6; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (lbNet(350, t, m, cf, false).pg > lbTrip(350)) a = m; else b = m; } return (a + b) / 2; }
const OILC = ["#3b1d0b", "#5b2a0c", "#7c3a10", "#9a4a12", "#b45f14", "#c97a17", "#de951a", "#f5b21f"];
const oilHex = (t) => OILC[clamp(Math.round((fin(t) + 20) / 130 * 7), 0, 7)];

M.lube = (X) => {
  const P = X.p, low = isLow(), RUN = ["зогссон", "асааж байна", "ажиллаж байна", "зогсож байна"];
  let S = null, Fl = null, R = null, hist = [];
  const g4 = gate(4), g2 = gate(2);
  /* ---- 3D: суурь, картер, блок, тахир гол, холхивч, магистраль, насос, шүүлтүүр, хөргөгч, самбар ---- */
  X.add(X.box(15.8, 0.25, 6.8, "#3f4650", { m: 0.35, r: 0.6 }), 0, 0, 0);
  const sump = X.add(X.box(8.4, 1.1, 2.6, own(X, "#94a3b8", { op: 0.2, r: 0.2 })), -3, 0.25, 0);
  X.tag(sump, "Картер (тосны сав): тос сорох шүүлтүүртэй хоолойгоор насос руу очиж, холхивч ба поршенээс урсаж буцна");
  const oil = X.add(X.box(8.2, 1, 2.4, own(X, "#7c2d12", { r: 0.25, m: 0.1, op: 0.85 })), -3, 0.27, 0); oil.scale.y = 0.62;
  X.add(X.box(8.4, 1.9, 2.2, own(X, "#cbd5e1", { op: 0.14, r: 0.3 })), -3, 1.35, 0);
  [-1, 1].forEach((s) => { const b = X.box(8.2, 1.0, 0.95, own(X, "#94a3b8", { op: 0.18 })); b.position.set(-3, 3.05, s * 0.55); b.rotation.x = -s * 0.42; X.g.add(b); });
  const crank = X.add(new T.Group(), -3, 1.8, 0);
  crank.add(cylX(X, 0.1, 8.6, "#9ca3af", { m: 0.85, r: 0.25 }));
  inst(X, new T.BoxGeometry(0.18, 0.46, 0.34), X.mat("#6b7280", { m: 0.7, r: 0.35 }), Array.from({ length: 8 },
    (_, i) => { const a = ((i * 3) % 8) * TAU / 8; return [-3.5 + i, Math.cos(a) * 0.14, Math.sin(a) * 0.14, 1, 1, 1, a, 0, 0]; }), null, crank);
  X.tag(crank, "Тахир гол (16 цилиндрт V дизель, 8 тохой): үндсэн ба бүлүүрийн холхивчид тос гол магистралаас өрөмдсөн сувгаар очно");
  const brg = inst(X, new T.BoxGeometry(0.34, 0.56, 1.2), own(X, "#ffffff", { m: 0.4, r: 0.4 }), Array.from({ length: 9 }, (_, i) => [-7 + i, 1.52, 0]), ["#16a34a"]);
  X.tag(brg, "Үндсэн холхивч (9): тосны давхаргын урсгал Q ∝ h³·Δp/ν — завсар h томрох тусам магистралын даралт огцом буурна (өнгө — даралтын нөөц)");
  const gal = X.add(cylX(X, 0.11, 9.4, "#b45309", { m: 0.5, r: 0.4 }), -2.65, 2.55, 1.25);
  X.tag(gal, "Гол магистраль: холхивч, турбо цэнэглэгч, поршень хөргөх цацлага руу тос түгээнэ (манометр — магистралын төгсгөлийн даралт)");
  inst(X, new T.CylinderGeometry(0.04, 0.04, 0.75, 8), X.mat("#b45309", { m: 0.5 }), Array.from({ length: 9 }, (_, i) => [-7 + i, 2.18, 0.92, 1, 1, 1, 0.75, 0, 0]));
  const turbo = X.add(new T.Mesh(new T.TorusGeometry(0.34, 0.15, 12, 26), X.mat("#8b8f96", { m: 0.75, r: 0.35 })), -7.55, 3.45, -0.3); turbo.rotation.y = Math.PI / 2;
  X.tag(turbo, "Турбо цэнэглэгчийн холхивч — магистралаас тосоор тэжээгдэнэ (дизель зогссоны дараа ч хэсэг хугацаа эргэдэг)");
  tube(X, [[-7.3, 2.55, 1.25], [-7.6, 3.0, 0.6], [-7.55, 3.3, -0.1]], 0.04, "#b45309");
  // насос (тунгалаг тагтай араа)
  const pump = X.add(X.rbox(1.2, 1.0, 0.9, 0.08, "#334155", { m: 0.5, r: 0.4 }), 2.9, 0.25, 1.6);
  X.tag(pump, "Үндсэн тос насос (араан): тахир голоос хөтлөгдөнө — бүтээмж эргэлтэд пропорциональ, дотоод алдагдал ∝ p/ν");
  const gears = [[2.66, 1], [3.14, -1]].map(([x, s]) => { const gm = X.add(X.cyl(0.24, 0.24, 0.1, "#cbd5e1", { m: 0.8, r: 0.3, seg: 12 }), x, 0.78, 2.08); gm.rotation.x = Math.PI / 2;
    gm.material = X.mat("#cbd5e1", { m: 0.8, r: 0.3, flat: true }); gm.userData.s = s; return gm; });
  const rv = X.add(X.cyl(0.16, 0.16, 0.95, "#475569", { m: 0.5 }), 3.9, 0.25, 1.6), rvStem = X.add(X.cyl(0.05, 0.05, 0.3, "#f59e0b", { m: 0.4 }), 3.9, 1.18, 1.6);
  X.tag(rv, "Хамгаалах хавхлага (насосны гаралт): 9.0 кгс/см²-аас дээш нээгдэж тосыг картер руу буцаана — хүйтэн тос, бөглөрсөн шүүлтүүрт ажиллана");
  X.tag(X.add(X.cyl(0.38, 0.38, 1.5, "#475569", { m: 0.45, r: 0.45 }), 4.9, 0.25, 1.6), "Бүдүүн шүүлтүүр (тор, хавтан): том хэсгийг барина, эсэргүүцэл нь урсгал ба зуурамтгай чанараас хамаарна");
  const cool = X.add(cylX(X, 0.52, 2.4, "#64748b", { m: 0.5, r: 0.4 }), 6.4, 0.85, 0.2);
  X.tag(cool, "Тос хөргөгч (ус-тосны дулаан солилцуур): тосны дулааныг хөргөлтийн ус руу өгнө; бохирдвол дулаан дамжуулалт (UA) буурч тос хэт халана");
  tube(X, [[5.4, 0.85, -0.3], [5.4, 0.9, -2.9]], 0.07, "#2563eb"); tube(X, [[7.4, 0.85, -0.3], [7.4, 0.9, -2.9]], 0.07, "#2563eb");
  const ff = [6.0, 6.8].map((x) => X.add(X.cyl(0.3, 0.3, 1.5, "#57534e", { m: 0.4, r: 0.5 }), x, 0.25, -1.7));
  X.tag(ff[0], "Нарийн шүүлтүүр (цаасан элемент): бөглөрөхөд Δp өсч, 2.5 кгс/см²-д тойруу хавхлага нээгдэнэ — шүүгдээгүй тос холхивч руу очно");
  const byL = lamp(X, "#ef4444", 0.12); X.add(byL.mesh, 6.4, 1.85, -1.7); X.tag(byL.mesh, "Нарийн шүүлтүүрийн тойруу хавхлага (гэрэлтвэл нээлттэй)");
  const cfg = X.add(new T.Group(), 4.55, 0.25, -1.7); cfg.add(X.cyl(0.42, 0.36, 1.3, "#6b7280", { m: 0.55, r: 0.35 })); cfg.add(at(X.box(0.08, 1.32, 0.86, "#facc15"), 0, 0, 0));
  X.tag(cfg, "Төвөөс зугтах шүүлтүүр (центрифуг): тосны 5–10 %-ийг эргэлтийн хүчээр цэвэрлэж картер руу буцаана (эргэлт ∝ √p)");
  const prM = X.add(cylX(X, 0.3, 0.9, "#1d4ed8", { m: 0.35 }), 2.55, 0.6, -1.7); X.add(X.rbox(0.6, 0.7, 0.6, 0.05, "#334155"), 3.35, 0.25, -1.7);
  X.tag(prM, "Урьдчилан тослох насос (цахилгаан): дизель асаахаас өмнө магистралыг тосоор дүүргэнэ — тосны даралтын реле ≥ 0.5 кгс/см²-д асаахыг зөвшөөрнө");
  const lines = [
    [[1.25, 0.75, 1.0], [2.0, 0.75, 1.6], [2.35, 0.75, 1.6]],
    [[3.5, 0.78, 1.6], [4.5, 0.78, 1.6], [4.9, 1.95, 1.6], [5.3, 1.95, 1.0], [5.3, 0.85, 0.2], [7.5, 0.85, 0.2], [7.5, 0.9, -1.0], [6.8, 1.9, -1.7], [6.0, 1.9, -1.7], [6.0, 2.25, -0.9],
      [5.4, 2.25, 1.15], [2.4, 2.45, 1.25], [1.9, 2.55, 1.25], [-7.3, 2.55, 1.25]],
    [[3.5, 0.78, 1.6], [3.9, 1.3, 1.6], [3.6, 1.3, 1.1], [1.25, 0.95, 0.9]],
    [[3.5, 0.6, 1.4], [3.8, 0.6, 0.2], [4.55, 0.6, -1.2], [4.55, 1.55, -1.7], [3.9, 1.2, -1.0], [1.25, 0.95, -0.8]],
    [[1.25, 0.75, -0.9], [3.35, 0.6, -1.7], [3.8, 0.65, -0.4], [4.5, 0.78, 1.6]],
  ];
  lines.forEach((l, i) => tube(X, l, i === 1 ? 0.07 : 0.05, i === 1 ? "#a16207" : "#78716c", { r: 0.4, m: 0.4 }));
  const fl = flows(X, lines, low ? 10 : 22, { size: 0.12 });
  // самбар: манометрүүд, гэрлэн дохио, дэлгэц
  const pnl = X.add(new T.Group(), 2.0, 1.05, -3.05);
  pnl.add(X.box(5.4, 3.7, 0.12, "#1f2937", { r: 0.5 })); [-2.4, 2.4].forEach((x) => pnl.add(at(X.box(0.14, 0.8, 0.14, "#475569", { m: 0.5 }), x, -0.8, 0)));
  const gPo = gauge(X, { r: 0.56, min: 0, max: 10, step: 2, title: "p насос", red: 9 }), gPg = gauge(X, { r: 0.56, min: 0, max: 10, step: 2, title: "p магистраль", red: 0, redTo: 1 });
  const gDp = gauge(X, { r: 0.56, min: 0, max: 4, step: 1, title: "Δp шүүлтүүр", red: 2.5 }), gT = gauge(X, { r: 0.56, min: -20, max: 120, step: 20, unit: "°C", title: "T тос", red: 95 });
  [gPo, gPg, gDp, gT].forEach((q, i) => { q.g.position.set(-1.95 + i * 1.3, 2.95, 0.08); pnl.add(q.g); });
  X.tag(gPg.g, "Гол магистралын манометр — хэвийн (халсан тос, сургалтын): сул эргэлтэд ≥ 1.5, нэрлэсэн эргэлтэд 4.5–6.5 кгс/см²");
  const LMP = [["#ef4444", "Тосны даралт бага"], ["#f59e0b", "Хамгаалах хавхлага нээлттэй"], ["#ef4444", "Тос хэт халсан (> 95 °C)"], ["#22c55e", "Дизель ажиллаж байна"], ["#38bdf8", "Урьдчилан тослох насос"]];
  const lmp = LMP.map(([c, n], i) => { const l = lamp(X, c, 0.12); l.mesh.position.set(-2.1 + i * 1.05, 2.05, 0.12); pnl.add(l.mesh); X.tag(l.mesh, n); return l; });
  const scr = X.screen(4.8, 1.45, { px: 768, bg: "#0b1220" }); scr.mesh.position.set(0, 1.0, 0.07); pnl.add(scr.mesh); X.tag(scr.mesh, "Хэмжилтийн дэлгэц: эргэлт, зуурамтгай чанар, урсгал, температур");
  X.label("Үндсэн насос", [2.9, 1.55, 1.9]); X.label("Нарийн шүүлтүүр", [6.4, 2.25, -1.7]); X.label("Тос хөргөгч", [6.4, 1.6, 0.6]); X.label("Гол магистраль", [-5.6, 2.95, 1.35]); X.label("Картер", [-3, 0.9, 1.4]);

  /* ---- загвар ---- */
  const H = () => num(P.h, 0.08, 0.5, 0.15), CF = () => num(P.cf, 0, 100, 0) / 100;
  const cG = X.col("#16a34a"), cY = X.col("#f59e0b"), cR = X.col("#dc2626"), cN = X.col("#64748b");
  function fresh() { const t0 = num(P.t0, -30, 40, 15); S = { run: 0, n: 0, T: t0, Tw: t0, Ta: t0, pre: false, pgL: 0, poL: 0, dpL: 0, tmr: 0, st: 0, tt: 0, th: 0 };
    Fl = { pre: false, sweep: false, cold: false, byp: false, trip: false, ns: [] }; }
  const solve = () => (R = lbNet(S.n, S.T, H(), CF(), S.pre));
  function thermal(d) {
    const on = S.run === 1 || S.run === 2, x = S.n / 1000, ua = LB.UA * (1 - num(P.foul, 0, 75, 0) / 100);
    const Ho = on ? 40 + 260 * x * x : 0, Hw = on ? 60 + 700 * x * x : 0, qx = ua * (S.T - S.Tw), rad = Math.max(0, 150 * (S.Tw - 70));
    S.T += d * (Ho - qx - 0.4 * (S.T - S.Ta)) / LB.C; S.Tw += d * (Hw + qx - rad - 0.6 * (S.Tw - S.Ta)) / LB.Cw;
  }
  function step(dt) {
    S.tt += dt; const nset = num(P.nset, 350, 1000, 350);
    if (S.run === 1) { S.st += dt; S.n = S.st < 1.2 ? Math.min(120, S.n + 160 * dt) : S.n + 220 * dt;
      if (S.n >= 350) { S.n = 350; S.run = 2; if (S.pre) { S.pre = false; X.note("Дизель асав — урьдчилан тослох насос автоматаар зогслоо"); } } }
    else if (S.run === 2) S.n += clamp(nset - S.n, -80 * dt, 80 * dt);
    else if (S.run === 3) { S.n = Math.max(0, S.n - 150 * dt); if (S.n <= 0) S.run = 0; }
    solve();
    const k = 1 - Math.exp(-dt / 0.6); S.pgL += (R.pg - S.pgL) * k; S.poL += (R.po - S.poL) * k; S.dpL += (R.dpF - S.dpL) * k;
    if (S.run === 2 && S.n > 340) { if (S.pgL < lbTrip(S.n)) { S.tmr += dt; if (S.tmr >= 3) trip(); } else S.tmr = 0; } else S.tmr = 0;
    let h = dt * oneOf(+P.tw, [1, 10, 60], 10); S.th += h; while (h > 1e-9) { const d = Math.min(h, 2); h -= d; thermal(d); }
    if (S.run === 2) { if (S.T <= 30 && !Fl.cold) { Fl.cold = true; X.step(2); } if (R.byp && !Fl.byp) { Fl.byp = true; X.step(3);
      X.note("Нарийн шүүлтүүрийн тойруу хавхлага нээгдлээ — тос шүүгдэлгүй холхивч руу очиж байна", true); } }
  }
  function trip() { S.run = 3; S.tmr = 0; Fl.trip = true; X.step(4); X.note(`Бага даралтын хамгаалалт: p = ${nf(S.pgL, 2)} < ${nf(lbTrip(S.n), 1)} кгс/см² (3 с) — дизель зогслоо`, true);
    record("хамгаалалт ажиллаж дизель зогсов"); }
  function start() {
    if (S.run === 1 || S.run === 2) return X.note("Дизель ажиллаж байна");
    if (S.run === 3) return X.note("Дизель зогсож дуусаагүй байна", true);
    if (S.pgL < LB.pOk) return X.note(`Магистралын даралт ${nf(S.pgL, 2)} < 0.5 кгс/см² — тосны даралтын реле асаалтыг хориглов. Эхлээд урьдчилан тосло.`, true);
    S.run = 1; S.st = 0; Fl.pre = true; X.step(0); X.note("Асааж байна: стартер тахир голыг эргүүлж, түлш өгнө");
  }
  function record(tag) {
    X.row([Math.round(S.n), rd(S.T, 1), +R.nu.toPrecision(3), rd(H(), 2), Math.round(CF() * 100), rd(S.poL), rd(S.pgL), rd(S.dpL), rd(R.Q, 1),
      tag || (R.byp ? "тойруу хавхлага нээлттэй" : R.Qrv > 0.05 ? "хамгаалах хавхлага нээлттэй" : S.run === 2 ? "хэвийн ажиллагаа" : RUN[S.run])]);
    if (S.run === 2) { const k = Math.round(S.n / 50) * 50; if (!Fl.ns.includes(k) && Fl.ns.length < 20) Fl.ns.push(k); if (Fl.ns.length >= 3) X.step(1); }
  }
  function sweep() {
    for (const n of [350, 500, 650, 800, 1000]) { const r = lbNet(n, S.T, H(), CF(), false);
      X.row([n, rd(S.T, 1), +r.nu.toPrecision(3), rd(H(), 2), Math.round(CF() * 100), rd(r.po), rd(r.pg), rd(r.dpF), rd(r.Q, 1),
        `тогтворжсон шинж${r.pg < lbTrip(n) ? " — хамгаалалтын босгоос бага" : ""}${r.byp ? ", тойруу" : ""}`]); }
    Fl.sweep = true; X.step(1); X.setParam("cv", "pn"); chart();
  }
  function chart() {
    const cv = oneOf(P.cv, ["t", "pn", "nu"], "t");
    if (cv === "t") { X.chartCfg({ x: "Хугацаа (загвар), мин", y: "p, кгс/см² · T/10, °C", type: "line", logy: false, xr: null, yr: [0, 12],
      series: [{ n: "p магистраль", c: "#2563eb" }, { n: "p насос", c: "#7c3aed" }, { n: "T тос / 10", c: "#dc2626" }], lines: [{ y: 1, n: "1.0", c: "#f59e0b" }, { y: 2, n: "2.0", c: "#f59e0b" }] });
      for (let i = 0; i < 3; i++) X.plotSet(i, hist.map((q) => [q[0], q[i + 1]])); return; }
    if (cv === "pn") { const ts = [50, 75, 95]; X.chartCfg({ x: "Дизелийн эргэлт n, эрг/мин", y: "p магистраль, кгс/см²", type: "line", logy: false, xr: [350, 1000], yr: [0, 10],
      series: ts.map((t, i) => ({ n: `T = ${t} °C`, c: ["#0891b2", "#16a34a", "#dc2626"][i] })), lines: [{ y: 1, n: "босго 1.0 (n ≤ 600)", c: "#f59e0b" }, { y: 2, n: "босго 2.0 (n > 600)", c: "#ea580c" }] });
      ts.forEach((t, i) => { const a = []; for (let n = 350; n <= 1000; n += 50) a.push([n, rd(lbNet(n, t, H(), CF(), false).pg, 3)]); X.plotSet(i, a); }); return; }
    X.chartCfg({ x: "Тосны температур T, °C", y: "ν, мм²/с (лог)", type: "line", logy: true, xr: [-20, 130], yr: [5, 1e5], series: [{ n: "ν(T) — Вальтер", c: "#7c3aed" }],
      lines: [{ x: rd(S.T, 1), n: "одоогийн T", c: "#dc2626" }, { y: 30, n: "30 мм²/с", c: "#64748b" }] });
    const a = []; for (let t = -20; t <= 130; t += 5) a.push([t, +nuW(t).toPrecision(4)]); X.plotSet(0, a);
  }
  function draw(dt) {
    const w = S.n / 60 * TAU / 18; crank.rotation.x += w * dt; gears.forEach((gm) => (gm.rotation.y += gm.userData.s * w * 2.2 * dt)); cfg.rotation.y += Math.sqrt(Math.max(0, S.poL)) * 2.4 * dt;
    rvStem.position.y = 1.18 + (R.Qrv > 0.05 ? 0.14 : 0); byL.set(R.byp && R.Q > 0.2); oil.scale.y = 0.62 - 0.12 * clamp(R.Q / 20, 0, 1);
    const tr = lbTrip(Math.max(350, S.n));
    for (let i = 0; i < 9; i++) { const p = S.pgL * (1 + 0.05 * (8 - i) / 8 * clamp(R.Q / 18, 0, 1)); brg.setColorAt(i, S.pgL < 0.05 ? cN : p < tr ? cR : p < tr + 0.6 ? cY : cG); } iupd(brg);
    const oc = oilHex(S.T), sc = 0.3;
    fl.set(0, sc * R.Qp, oc); fl.set(1, sc * R.Q, oc); fl.set(2, sc * R.Qrv * 1.5, oc); fl.set(3, sc * R.Qcf * 2.5, oc); fl.set(4, S.pre ? sc * Math.min(LB.Qpre, R.Qp) * 1.4 : 0, oc); fl.upd(dt);
    gPo.set(S.poL); gPg.set(S.pgL); gDp.set(S.dpL); gT.set(S.T);
    lmp[0].set(S.run === 2 && S.pgL < tr + 0.3); lmp[1].set(R.Qrv > 0.05); lmp[2].set(S.T > 95); lmp[3].set(S.run === 2); lmp[4].set(S.pre);
  }
  function screen() {
    scr.set((c, W, Hh) => {
      txt(c, `Дизель: ${RUN[S.run]}`, 24, 34, { f: F(30, 800), c: S.run === 2 ? "#4ade80" : "#fbbf24" }); txt(c, `n = ${nf(S.n, 0)} эрг/мин`, W - 24, 34, { f: F(30, 800), c: "#e2e8f0", a: "right" });
      txt(c, `ν = ${nf(R.nu, R.nu >= 100 ? 0 : 1)} мм²/с  ·  Q = ${nf(R.Q, 1)} л/с  ·  хамгаалах хавхлага ${nf(R.Qrv, 1)} л/с`, 24, 90, { f: F(26, 700), c: "#93c5fd" });
      txt(c, `T тос ${nf(S.T, 1)} °C  ·  T ус ${nf(S.Tw, 1)} °C  ·  босго ${nf(lbTrip(Math.max(350, S.n)), 1)} кгс/см²`, 24, 146, { f: F(26, 700), c: "#fde68a" });
      txt(c, S.tmr > 0 ? `ХАМГААЛАЛТ: ${nf(3 - S.tmr, 1)} с` : R.byp ? "ТОЙРУУ ХАВХЛАГА НЭЭЛТТЭЙ" : "", 24, 200, { f: F(28, 800), c: "#f87171" });
    });
  }
  function summary() {
    const hc = lbCrit(80, CF()), hc95 = lbCrit(95, CF()), nus = [nuW(40), nuW(100)];
    const g = grade([[Fl.pre, 20, "Урьдчилан тосолж (p ≥ 0.5 кгс/см²) дизелийг асаасан"], [Fl.sweep || Fl.ns.length >= 3, 20, "p(n) шинжийг ≥ 3 эргэлтэд бүртгэсэн"],
      [Fl.cold, 20, "Хүйтэн тос (T ≤ 30 °C) дээр ажиллуулж ν, насосны гаралтын даралт, хамгаалах хавхлагыг ажигласан"], [Fl.byp, 20, "Нарийн шүүлтүүрийн тойруу хавхлага нээгдэхийг ажигласан"],
      [Fl.trip, 20, "Холхивчийн элэгдэл/хэт халалтаар бага даралтын хамгаалалт ажиллахыг ажигласан"]]);
    X.step(4);
    X.result(`<b>Тосолгооны системийн дүгнэлт — ${g.sc}/100</b>${g.html}` +
      `Вальтерийн загвар: ν<sub>40</sub> = ${nf(nus[0], 0)}, ν<sub>100</sub> = ${nf(nus[1], 1)} мм²/с; одоо T = ${nf(S.T, 1)} °C → ν = ${nf(R.nu, 1)} мм²/с. ` +
      `Сул эргэлтэд (350 эрг/мин) магистралын даралт хамгаалалтын босгод (1.0 кгс/см²) хүрэх <b>холхивчийн эгзэгтэй завсар h* ≈ ${nf(hc, 3)} мм</b> (T = 80 °C), ${nf(hc95, 3)} мм (T = 95 °C); ` +
      `одоогийн h = ${nf(H(), 2)} мм ${H() < hc ? "✓ нөөцтэй" : "✗ — холхивчийг солих"}. Q<sub>холхивч</sub> ∝ h³ тул завсар 1.5 дахин томроход урсгал 3.4 дахин өснө. (Бүх норм — сургалтын.)`);
    return g.sc;
  }

  const I = {
    title: "Дизелийн тосолгооны систем: магистралын даралт, зуурамтгай чанар, хамгаалалт",
    goal: "Илчит тэрэгний дизелийн тосолгооны системийг (картер, үндсэн ба урьдчилан тослох насос, хамгаалах хавхлага, бүдүүн/нарийн/төвөөс зугтах шүүлтүүр, тос хөргөгч, гол магистраль, " +
      "холхивч) гидравлик сүлжээгээр загварчилж, <b>магистралын даралт p(n, T, h)</b>-ийн хамаарлыг хэмжих; тосны зуурамтгай чанарыг <b>Вальтерийн томьёогоор</b> тооцож хүйтэн асаалт ба хэт " +
      "халалтын нөлөөг харьцуулах; шүүлтүүр бөглөрөх, холхивчийн элэгдлийн үед <b>бага даралтын хамгаалалт</b> ажиллахыг ажиглаж холхивчийн эгзэгтэй завсрыг тодорхойлох.",
    kit: ["16 цилиндрт V дизель (2ТЭ116 төрлийн), тосолгооны системийн диорам (масштаб ≈ 1:10)", "Үндсэн араан насос: 20 л/с @ 1000 эрг/мин (сургалтын)",
      "Урьдчилан тослох цахилгаан насос: 4 л/с, 3 кгс/см² (сургалтын)", "Хамгаалах хавхлага 9.0, тойруу хавхлага Δp 2.5 кгс/см² (сургалтын)",
      "Тос: ν40 ≈ 130, ν100 ≈ 14 мм²/с (SAE 40 ангилал, сургалтын)", "Манометр: насосны гаралт, магистраль, шүүлтүүрийн Δp; тосны термометр",
      "Хамгаалалт: n ≤ 600 эрг/мин үед p < 1.0, n > 600 үед p < 2.0 кгс/см² — 3 с-ийн дараа дизель зогсоно (сургалтын)"],
    theory: "<p><b>Зуурамтгай чанар.</b> Вальтерийн (ASTM D341) томьёо: lg lg(ν + 0.7) = A − B·lg T, T — Кельвин. Хоёр цэгээр (ν<sub>40</sub>, ν<sub>100</sub>) A, B-г олно. Тос 80 °C-аас −10 " +
      "°C хүртэл хөрөхөд ν ≈ 25-аас 6000 гаруй мм²/с болж 200 дахин өснө — хүйтэн асаалтын гол асуудал.</p>" +
      "<p><b>Насос ба сүлжээ.</b> Араан насос: Q<sub>н</sub> = q·n − λ·p/ν (дотоод алдагдал нимгэн тосонд өснө). Насосны гаралт: p<sub>н</sub> = p<sub>м</sub> + Δp<sub>бүдүүн+хөргөгч</sub> + " +
        "Δp<sub>нарийн</sub>, Δp ≈ R·ν<sup>0.6…0.8</sup>·Q. Хэрэглэгч: холхивчийн нарийн завсрын ламинар урсгал Q<sub>х</sub> = C·h³·p<sub>м</sub>/ν (Пуазейлийн), поршень хөргөх цацлага " +
        "Q<sub>ц</sub> = C<sub>ц</sub>·√p<sub>м</sub>, төвөөс зугтах шүүлтүүр насосны гаралтаас. Тэнцвэр Q<sub>н</sub>(p<sub>н</sub>) = ΣQ-г хуваах аргаар бодно; p<sub>н</sub> &gt; 9.0 бол " +
        "хамгаалах хавхлага илүүдлийг картер руу буцаана; Δp<sub>нарийн</sub> &gt; 2.5 бол тойруу хавхлага нээгдэнэ.</p>" +
      "<p><b>Дулаан.</b> C·dT/dt = H(n) − UA·(T − T<sub>ус</sub>) − k·(T − T<sub>агаар</sub>), H = 40 + 260·(n/1000)² кВт — үрэлт ба поршень хөргөлт; хөргөгч бохирдвол UA буурч T өснө → ν " +
        "буурч даралт унана. Холхивч элэгдэж h томроход урсгал h³-аар өсөж магистралын даралт огцом буурна. Бүх тоо — сургалтын.</p>",
    safety: "Дизель ажиллаж байхад тосны шугам, шүүлтүүрийн тагийг онгойлгохгүй — халуун тос (80–90 °C) даралттай цацагдана. Шүүлтүүр солихдоо дизелийг зогсоож, даралтыг 0 болгоно. Хүйтэн үед " +
      "урьдчилан халааж, тосолсны дараа л асаана; бага даралтын дохио гарвал ачааллыг шууд бууруулж, дизелийг зогсооно. Асгарсан тосыг шууд арчина — гулсах, гал гарах аюултай.",
    steps: ["Урьдчилан тослох насосыг асааж магистралын даралт ≥ 0.5 кгс/см² болоход дизелийг асаа", "Эргэлтийг 350–1000 өөрчилж p(n)-ийг бүртгэ (эсвэл «p(n) шинж хэмжих»)",
      "Эхний температурыг −10…+10 °C болгож хүйтэн асаалтыг туршиж ν, хамгаалах хавхлагыг ажигла", "Нарийн шүүлтүүрийн бөглөрөлтийг нэмж Δp ба тойруу хавхлагын нээгдэлтийг ажигла",
      "Холхивчийн завсар эсвэл хөргөгчийн бохирдлыг нэмж хамгаалалт ажиллахыг ажиглаад дүгнэ"],
    params: [
      { k: "nset", n: "Дизелийн эргэлт (хянагчийн позиц)", u: "эрг/мин", min: 350, max: 1000, step: 50, v: 350 },
      { k: "t0", n: "Эхний температур (гадна агаар, тос, ус)", u: "°C", min: -30, max: 40, step: 5, v: 15 },
      { k: "h", n: "Холхивчийн завсар h", u: "мм", min: 0.1, max: 0.35, step: 0.01, v: 0.15 },
      { k: "cf", n: "Нарийн шүүлтүүрийн бөглөрөлт", u: "%", min: 0, max: 100, step: 5, v: 0 },
      { k: "foul", n: "Тос хөргөгчийн бохирдол (UA бууралт)", u: "%", min: 0, max: 75, step: 5, v: 0 },
      { k: "tw", n: "Дулааны процессын хурдасгал", opts: [[1, "×1 (бодит)"], [10, "×10"], [60, "×60"]], v: 10 },
      { k: "cv", n: "График", opts: [["t", "p(t), T(t)"], ["pn", "p магистраль (n) — 3 температурт"], ["nu", "ν(T) — Вальтерийн муруй"]], v: "t" },
    ],
    actions: [{ k: "pre", n: "Урьдчилан тослох насос (асаах/зогсоох)", icon: "drop" }, { k: "start", n: "Дизель асаах", icon: "play", pri: true }, { k: "stop", n: "Дизель зогсоох", icon: "stop" },
      { k: "rec", n: "Заалт бүртгэх", icon: "rec" }, { k: "sweep", n: "p(n) шинж хэмжих", icon: "zap" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Хугацаа (загвар), мин", y: "p, кгс/см² · T/10, °C", type: "line", series: [{ n: "p магистраль" }, { n: "p насос" }, { n: "T тос / 10" }] },
    cols: ["n, эрг/мин", "T тос, °C", "ν, мм²/с", "h, мм", "Бөглөрөлт, %", "p насос, кгс/см²", "p магистраль, кгс/см²", "Δp шүүлтүүр", "Q, л/с", "Тэмдэглэл"],
    view: { pos: [0.3, 11.4, 20.4], target: [0.2, 1.5, -0.3] },
    reset() { fresh(); hist = []; solve(); X.clearRows(); X.result(null); chart(); screen(); draw(0); },
    onParam(k) {
      if (k === "t0") { const t0 = num(P.t0, -30, 40, 15); S.T = S.Tw = S.Ta = t0; X.note(`Тос, ус, гадна агаар ${nf(t0, 0)} °C-аас эхэлнэ`); }
      solve(); if (k === "cv" || k === "h" || k === "cf") chart(); if (k === "cf" && +P.cf >= 60) X.step(3); screen();
    },
    onAction(k) {
      if (k === "pre") { if (S.run === 2) return X.note("Дизель ажиллаж байхад урьдчилан тослох насос шаардлагагүй"); S.pre = !S.pre;
        X.note(S.pre ? "Урьдчилан тослох насос асав — магистралын даралтыг ажигла" : "Урьдчилан тослох насос зогсов"); }
      else if (k === "start") start();
      else if (k === "stop") { if (S.run === 1 || S.run === 2) { S.run = 3; X.note("Дизелийг зогсоож байна"); } }
      else if (k === "rec") record();
      else if (k === "sweep") sweep();
      else if (k === "chk") summary();
      solve(); screen();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); step(dt); draw(dt);
      if (g2(dt)) { const q = [rd(S.th / 60, 3), rd(S.pgL, 3), rd(S.poL, 3), rd(S.T / 10, 3)]; hist.push(q); if (hist.length > 300) hist.shift();
        if (oneOf(P.cv, ["t", "pn", "nu"], "t") === "t") for (let i = 0; i < 3; i++) X.plot(i, q[0], q[i + 1]); }
      if (g4(dt)) screen();
    },
    read() {
      return [["Дизель", RUN[S.run]], ["Эргэлт n", nf(S.n, 0), "эрг/мин"], ["p магистраль", nf(S.pgL, 2), "кгс/см²"], ["p насосны гаралт", nf(S.poL, 2), "кгс/см²"],
        ["Δp нарийн шүүлтүүр", nf(S.dpL, 2) + (R.byp && R.Q > 0.2 ? " · тойруу нээлттэй" : ""), "кгс/см²"], ["T тос / T ус", `${nf(S.T, 1)} / ${nf(S.Tw, 1)}`, "°C"],
        ["ν (Вальтер)", nf(R.nu, R.nu >= 100 ? 0 : 1), "мм²/с"], ["Урсгал Q (холхивч + цацлага)", nf(R.Q, 1), "л/с"], ["Хамгаалах хавхлага", R.Qrv > 0.05 ? `нээлттэй · ${nf(R.Qrv, 1)} л/с` : "хаалттай"],
        ["Хамгаалалтын босго", nf(lbTrip(Math.max(350, S.n)), 1), "кгс/см²"]];
    },
    busy: () => S.run !== 0 || S.pre || Math.abs(S.T - S.Ta) > 0.5,
    snap: () => ({ S: { ...S }, F: { ...Fl, ns: Fl.ns.slice() } }),
    load(s) {
      if (!s || typeof s !== "object") return; const a = s.S || {}, f = s.F || {};
      S = { run: Math.round(num(a.run, 0, 3, 0)), n: num(a.n, 0, 1100, 0), T: num(a.T, -45, 170, 15), Tw: num(a.Tw, -45, 130, 15), Ta: num(a.Ta, -45, 50, 15), pre: !!a.pre,
        pgL: num(a.pgL, 0, 15, 0), poL: num(a.poL, 0, 15, 0), dpL: num(a.dpL, 0, 10, 0), tmr: num(a.tmr, 0, 3, 0), st: num(a.st, 0, 1e4, 0), tt: num(a.tt, 0, 1e9, 0), th: num(a.th, 0, 1e9, 0) };
      Fl = { pre: !!f.pre, sweep: !!f.sweep, cold: !!f.cold, byp: !!f.byp, trip: !!f.trip, ns: (Array.isArray(f.ns) ? f.ns : []).slice(0, 20).map((v) => num(v, 0, 1100, 350)) };
      solve(); screen(); draw(0);
    },
    dispose() {},
  };
  return I;
};

/* ======================= brk — илчит тэрэгний тоормосны тэжээлийн тал ======================= */
// V — гол резервуар 4×250 л (м³), Vbp — зүтгүүрийн тоормосны шугам, Vtr — 60 вагоны шугам + нөөц резервуар, Vbc — зүтгүүрийн тоормосны цилиндрүүд,
// Qn — компрессорын бүтээмж (м³/мин чөлөөт агаар @ n_д = 1000 эрг/мин), pTM — кран №395-ын II байрлалын даралт (бүгд сургалтын)
const BK = { V: 1.0, Vbp: 0.06, Vtr: 1.4, Vbc: 0.08, Qn: 5.7, psv: 10.0, pTM: 5.1 };
const K395 = [[1, "I — цэнэглэх, суллах"], [2, "II — галт тэрэгний (5.0–5.2)"], [3, "III — тэжээлгүй хаалт"], [4, "IV — тэжээлтэй хаалт"], [5, "V — үйлчилгээний тоормос"], [6, "VI — яаралтай тоормос"]];
const K254 = [[1, "I — зүтгүүрийн тоормос суллах"], [2, "II — галт тэрэгний"], [3, "III — 1-р шат"], [4, "IV — 2-р шат"], [5, "V — 3-р шат"], [6, "VI — бүрэн тоормос"]];
const BC254 = [0, 0, 1.0, 2.0, 3.0, 3.9];
// seed → нуугдмал төлөв: компрессорын элэгдэл, зохицуулагчийн тохиргоо, ТМ ба ГР-ын алдагдал (кгс/см²/мин)
function bkUnit(seed) {
  const r = rng(seed), f = { comp: r() < 0.4, gov: r() < 0.35, bp: r() < 0.4, mr: r() < 0.35 };
  return { f, cap: f.comp ? 0.64 + 0.1 * r() : 0.93 + 0.07 * r(), on: f.gov ? 7.0 + 0.12 * r() : 7.45 + 0.1 * r(), off: f.gov ? 9.35 + 0.2 * r() : 8.95 + 0.1 * r(),
    lbp: f.bp ? 0.3 + 0.2 * r() : 0.06 + 0.08 * r(), lmr: f.mr ? 0.12 + 0.07 * r() : 0.03 + 0.03 * r() };
}
const BKT = { prod: "Бүтээмж (ГР 7→8)", cyc: "Ажиллах мөчлөг (ПВ)", dbp: "ТМ-ийн нягт (1 мин)", dmr: "ГР-ын нягт (2.5 мин)", aux: "Туслах тоормос №254" };

M.brk = (X) => {
  const P = X.p, low = isLow();
  let seed = newSeed(), U = bkUnit(seed), S = null, hist = [], lastP = -1e9;
  const g4 = gate(4);
  /* ---- 3D: хөтлөгч гол, компрессор, завсрын хөргөгч, зохицуулагч, гол резервуар, ширээ (кран, манометр), тэрэгний тоормос ---- */
  X.add(X.box(15.8, 0.25, 6.8, "#3f4650", { m: 0.35, r: 0.6 }), 0, 0, 0);
  const CX = -4.7, CZ = -1.2, CY = 1.25;
  const shaft = X.add(new T.Group(), -7.0, CY, CZ); shaft.add(cylX(X, 0.09, 2.0, "#9ca3af", { m: 0.85, r: 0.25 })); shaft.add(cylX(X, 0.55, 0.14, "#475569", { m: 0.6 }));
    shaft.add(at(X.box(0.18, 0.22, 0.14, "#facc15"), 0, 0.36, 0));
  X.tag(shaft, "Хөтлөгч гол ба холбогч муфт: компрессор дизелийн голоос хөтлөгдөнө — эргэлт, бүтээмж нь дизелийн эргэлтэд пропорциональ");
  const comp = X.add(X.rbox(2.6, 1.05, 1.5, 0.1, "#334155", { m: 0.45, r: 0.45 }), CX, 0.25, CZ);
  X.tag(comp, "Компрессор (2 шатлалт, 3 цилиндр W): 2 нам даралтын (ЦНД) → завсрын хөргөгч → өндөр даралтын (ЦВД) цилиндр → гол резервуар");
  const cyls = [[-0.8, -0.6, 0.36, 0], [0, 0, 0.27, 2.1], [0.8, 0.6, 0.36, 4.2]].map(([dx, tl, r, ph]) => {
    const g = X.add(new T.Group(), CX + dx, CY, CZ); g.rotation.x = tl;
    g.add(at(X.cyl(r, r, 1.15, own(X, "#94a3b8", { op: 0.3, r: 0.3 }), { seg: 24 }), 0, 0.15, 0)); g.add(at(X.cyl(r + 0.06, r + 0.06, 0.2, "#475569", { m: 0.5 }), 0, 1.3, 0));
    const pis = at(X.cyl(r * 0.92, r * 0.92, 0.22, "#d1d5db", { m: 0.8, r: 0.3 }), 0, 0.5, 0); g.add(pis); return { pis, ph };
  });
  const ic = X.add(new T.Group(), CX, 2.75, CZ - 0.15); ic.add(X.box(2.3, 0.62, 0.5, "#475569", { m: 0.5 }));
  inst(X, new T.BoxGeometry(0.03, 0.7, 0.62), X.mat("#cbd5e1", { m: 0.7 }), Array.from({ length: 24 }, (_, i) => [-1.08 + i * 0.094, 0.3, 0]), null, ic);
  X.tag(ic, "Завсрын хөргөгч: 1-р шатаар шахсан агаарыг (≈ 2–3 кгс/см²) хөргөж 2-р шат руу өгнө — шахалтын ажил, температурыг бууруулна");
  tube(X, [[CX - 1.1, 2.4, CZ - 0.6], [CX - 1.0, 2.9, CZ - 0.2]], 0.06, "#64748b"); tube(X, [[CX + 1.1, 2.4, CZ - 0.6], [CX + 1.0, 2.9, CZ - 0.2]], 0.06, "#64748b");
  const govB = X.add(X.rbox(0.7, 0.9, 0.5, 0.05, "#1f4e3d", { m: 0.3 }), -2.6, 0.25, -2.7); const govL = lamp(X, "#22c55e", 0.1); X.add(govL.mesh, -2.6, 1.25, -2.7);
  X.tag(govB, "Даралтын зохицуулагч: ГР 7.5 кгс/см² хүртэл буурахад компрессорыг ачаалж, 9.0-д хоосон явалтад (сорох хавхлагыг онгойлгож) шилжүүлнэ (сургалтын)");
  const MRZ = [-2.75, -1.8, -0.85, 0.1];
  const mrs = MRZ.map((z) => X.add(cylX(X, 0.42, 4.2, "#4b5563", { m: 0.55, r: 0.4 }), 0.6, 0.72, z));
  inst(X, new T.SphereGeometry(0.42, 18, 12), X.mat("#4b5563", { m: 0.55, r: 0.4 }), MRZ.flatMap((z) => [[-1.5, 0.72, z, 0.3, 1, 1], [2.7, 0.72, z, 0.3, 1, 1]]));
  inst(X, new T.BoxGeometry(0.18, 0.32, 3.6), X.mat("#1f2937", { m: 0.4 }), [[-0.8, 0.25, -1.32], [2.0, 0.25, -1.32]]);
  mrs.forEach((m) => X.tag(m, "Гол резервуар (4×250 л = 1000 л): компрессорын агаарыг хадгалж хөргөнө, чийг конденсатыг доод краны хоолойгоор зайлуулна"));
  const sv = X.add(X.cyl(0.09, 0.12, 0.32, "#b91c1c", { m: 0.4 }), -1.0, 1.12, -2.75); X.tag(sv, "Хамгаалах хавхлага (ГР): 10.0 кгс/см²-аас дээш нээгдэнэ (зохицуулагч гэмтсэн үед)");
  const drn = X.add(X.cyl(0.08, 0.08, 0.3, "#f59e0b", { m: 0.5 }), 2.4, 0.25, 0.55); X.tag(drn, "Ус зайлуулах (хоослох) кран — бүтээмжийн сорилын өмнө ГР-ыг 7.0-оос доош буулгана");
  const DX = 5.6;
  X.add(X.rbox(3.9, 1.6, 1.7, 0.08, "#334155", { r: 0.5 }), DX, 0.25, -0.9); X.add(X.box(3.9, 1.95, 0.12, "#1f2937", { r: 0.5 }), DX, 1.85, -1.78);
  const crane = (x, col, name, k) => { X.add(X.cyl(0.36, 0.4, 0.36, "#475569", { m: 0.55, r: 0.4 }), x, 1.85, -0.55); const hd = X.add(new T.Group(), x, 2.25, -0.55);
    hd.add(at(X.box(0.09, 0.08, 0.78, "#111827", { m: 0.5 }), 0, 0, 0.3)); hd.add(at(X.sphere(0.12, col, { r: 0.3 }), 0, 0.04, 0.72));
    X.tag(hd, name, () => { const v = (num(P[k], 1, 6, 2) % 6) + 1; X.setParam(k, v); I.onParam(k, v); }); return hd; };
  const h395 = crane(4.75, "#dc2626", "Жолоочийн кран №395 — дарж дараагийн байрлал (I цэнэглэх · II галт тэрэгний 5.0–5.2 · III/IV хаалт · V үйлчилгээ · VI яаралтай)", "k395");
  const h254 = crane(6.45, "#2563eb", "Туслах тоормосны кран №254 — дарж дараагийн байрлал: зөвхөн зүтгүүрийн тоормосны цилиндрийг (≤ 3.8–4.0) удирдана", "k254");
  const gA = gauge(X, { r: 0.5, min: 0, max: 12, step: 2, two: true, title: "ГР · ТМ", c1: "#dc2626", c2: "#111827" }), gB = gauge(X, { r: 0.5, min: 0, max: 6, step: 1, title: "ТЦ", c1: "#2563eb" });
  const gC = gauge(X, { r: 0.5, min: 0, max: 6, step: 1, title: "завсрын", red: 4.5 });
  [gA, gB, gC].forEach((q, i) => { q.g.position.set(DX - 1.2 + i * 1.2, 3.22, -1.71); X.g.add(q.g); });
  X.tag(gA.g, "Хоёр зүүт манометр: улаан — гол резервуар (7.5–9.0), хар — тоормосны шугам (II байрлалд 5.0–5.2)");
  const scr = X.screen(3.6, 0.6, { px: 768, bg: "#0b1220" }); scr.mesh.position.set(DX, 2.22, -1.71); X.g.add(scr.mesh);
  X.add(X.box(8.2, 0.12, 0.24, "#a1a1aa", { m: 0.8, r: 0.35 }), -3.6, 0.25, 2.55);
  const WX = [-6.2, -3.6, -1.0]; WX.forEach((x) => { X.add(cylZ(X, 0.78, 0.16, "#374151", { m: 0.6, r: 0.4 }), x, 1.15, 2.55); X.add(cylZ(X, 0.12, 0.5, "#9ca3af", { m: 0.8 }), x, 1.15, 2.55); });
  const BCX = [-4.9, -2.3], bcs = BCX.map((x) => X.add(cylX(X, 0.21, 0.72, "#1e3a8a", { m: 0.4, r: 0.4 }), x, 1.95, 2.55));
  bcs.forEach((b) => X.tag(b, "Зүтгүүрийн тоормосны цилиндр: даралт → хөшүүргийн системээр колодкийг дугуйн дугуйралт руу шахна"));
  const rods = BCX.map((x) => X.add(cylX(X, 0.04, 1, "#d1d5db", { m: 0.8 }), x, 1.95, 2.55));
  const SH = [[-6.2, 1], [-3.6, -1], [-3.6, 1], [-1.0, -1]], shoes = SH.map(([x, s]) => X.add(X.box(0.12, 0.62, 0.2, "#78350f", { r: 0.8 }), x + s * 0.88, 0.84, 2.55));
  X.label("Компрессор", [CX, 3.55, CZ]); X.label("Гол резервуар 4×250 л", [0.6, 1.45, 0.4]); X.label("Кран №395", [4.75, 2.45, 0.35]); X.label("Кран №254", [6.45, 2.45, 0.35]);
    X.label("Тоормосны цилиндр", [-3.6, 2.3, 3.0]);
  const MR1 = [[CX, 2.65, CZ], [-3.1, 2.4, -1.6], [-1.6, 1.15, -2.75]], MRD = [[2.75, 0.72, -0.85], [3.9, 1.0, -0.9], [4.75, 1.85, -0.55]];
  const BPL = [[4.75, 1.95, -0.25], [4.5, 0.55, 1.7], [-0.5, 0.5, 2.05], [-7.4, 0.5, 2.05]], BCL = [[6.45, 1.95, -0.25], [6.2, 0.6, 2.2], [-2.3, 1.95, 2.2], [-4.9, 1.95, 2.2]];
  tube(X, MR1, 0.06, "#64748b"); tube(X, MRD, 0.06, "#64748b"); tube(X, BPL, 0.06, "#b91c1c"); tube(X, BCL, 0.05, "#1d4ed8");
  const fl = flows(X, [MR1, MRD.concat(BPL), MRD.concat(BCL), [[6.45, 2.25, -0.55], [6.5, 3.5, -0.1]], [[2.4, 0.55, 0.55], [2.7, 1.9, 1.5]], [[-1.0, 1.45, -2.75], [-1.0, 3.0, -2.5]],
    [[4.75, 2.25, -0.55], [4.7, 3.6, -0.1]]], low ? 9 : 18, { size: 0.11 });

  /* ---- загвар ---- */
  function fresh() { S = { pMR: 8.6, pBP: 5.1, pBC: 0, pIC: 0, load: false, cstop: false, cock: false, drain: false, hold: 5.1, ts: 0, Qc: 0, fBP: 0, fBC: 0, sv: false, th: 0, test: null,
    R: { prod: null, cyc: null, dbp: null, dmr: null, aux: null } }; }
  const ND = () => num(P.nd, 350, 1000, 400), POS = (k) => Math.round(num(P[k], 1, 6, 2));
  function gov(on) {
    S.load = on; const t = S.test; if (!t || t.k !== "cyc") return;
    if (!on && t.ph === 0) { t.a = S.ts; t.pOff = S.pMR; t.ph = 1; }
    else if (on && t.ph === 1) { t.b = S.ts; t.pOn = S.pMR; t.ph = 2; }
    else if (!on && t.ph === 2) { const ton = S.ts - t.b, toff = t.b - t.a, pv = 100 * ton / Math.max(1e-6, ton + toff), ok = Math.abs(t.pOn - 7.5) <= 0.2 && Math.abs(t.pOff - 9.0) <= 0.2 && pv <= 50;
      S.R.cyc = { on: rd(t.pOn, 3), off: rd(t.pOff, 3), ton: rd(ton, 1), toff: rd(toff, 1), pv: rd(pv, 1), ok }; S.test = null; X.step(2);
      X.row([BKT.cyc, ND(), `асах ${nf(t.pOn, 2)} / унтрах ${nf(t.pOff, 2)} кгс/см²`, `ажил ${nf(ton, 0)} с · зогсолт ${nf(toff, 0)} с · ПВ ${nf(pv, 0)} % ` +
        `· ${nf(3600 / (ton + toff), 1)} мөчлөг/ц`, "7.5±0.2 / 9.0±0.2; ПВ ≤ 50 %", ok ? "✓ хэвийн" : "✗ хэвийн бус"]); }
  }
  function sim(h) {
    const nd = ND(), tr = !!P.train, Vb = BK.Vbp + (tr ? BK.Vtr : 0), p395 = POS("k395"), p254 = POS("k254"), pb = S.pBP;
    if (!S.cstop) { if (S.load && S.pMR >= U.off) gov(false); else if (!S.load && S.pMR <= U.on) gov(true); }
    S.Qc = S.load && !S.cstop ? U.cap * BK.Qn * nd / 1000 * (1 - 0.02 * S.pMR) : 0;
    let dMR = PA * S.Qc / 60 / BK.V * h - U.lmr / 60 * (S.pMR / 8) * h, f = 0;
    if (!S.cock) { if (p395 === 1) f = 0.1 * Math.max(0, S.pMR - pb); else if (p395 === 2) f = pb < BK.pTM ? 0.09 * (BK.pTM - pb) : -0.006 * (pb - BK.pTM);
      else if (p395 === 4) f = 0.09 * Math.max(0, S.hold - pb); else if (p395 === 5) f = -0.004 * pb; else if (p395 === 6) f = -0.25 * pb; }
    if (f > 0) f = Math.min(f, 0.1 * Math.max(0, S.pMR - pb));
    const lk = (U.lbp * BK.Vbp + (tr ? 0.25 * BK.Vtr : 0)) / 60 * pb / 5;
    S.pBP = Math.max(0, pb + (f - lk) * h / Vb); S.fBP = f; if (f > 0) dMR -= f * h / BK.V;
    let tg = BC254[p254 - 1]; if (p254 !== 1) tg = Math.max(tg, clamp(2.5 * (BK.pTM - 0.15 - S.pBP), 0, 3.9)); tg = Math.min(tg, Math.max(0, S.pMR));
    if (S.pBC < tg) { const d = (tg - S.pBC) * (1 - Math.exp(-h / 1.2)); S.pBC += d; dMR -= d * BK.Vbc / BK.V; S.fBC = d / Math.max(1e-6, h); }
    else { S.pBC -= (S.pBC - tg) * (1 - Math.exp(-h / 4)); S.fBC = -(S.pBC - tg); }
    if (S.drain) { dMR -= 0.6 * h; if (S.pMR + dMR <= 6.8) S.drain = false; }
    S.sv = S.pMR > BK.psv; if (S.sv) dMR -= 1.5 * (S.pMR - BK.psv + 0.05) * h;
    S.pMR = clamp(S.pMR + dMR, 0, 12);
    const ti = S.Qc > 0 ? Math.sqrt((S.pMR + PA) * PA) * 1.06 - PA : 0; S.pIC += (ti - S.pIC) * (1 - Math.exp(-h / 0.6));
    S.ts += h; testStep(h);
  }
  function startTest(k) {
    if (S.test) { X.note(`«${BKT[S.test.k]}» сорил цуцлагдлаа`, true); endClean(); }
    if (k === "dbp") { if (P.train) return X.note("Зүтгүүрийн ТМ-ийн нягтыг галт тэрэг салгасан үед шалгана (параметрээс салга)", true);
      if (POS("k395") !== 2 || S.pBP < 4.9) return X.note("Кран №395-ыг II байрлалд тавьж ТМ-ийг 5.0–5.2 хүртэл цэнэглэ", true); S.cock = true; }
    if (k === "dmr") { if (S.pMR < 8.0) return X.note("ГР ≥ 8.0 кгс/см² болтол хүлээ (компрессор ачаалалтай)", true); S.cstop = true; S.cock = true; }
    if (k === "prod") { if (S.pMR > 6.8) S.drain = true; }
    if (k === "aux") { if (S.pMR < 6) return X.note("ГР-ын даралт хангалтгүй", true); X.setParam("k254", 2); }
    S.test = { k, ph: 0, t: 0, a: 0, b: 0, p0: k === "dbp" ? S.pBP : S.pMR, pOn: 0, pOff: 0, w: 0, tf: 0, tr: 0, mx: 0, st: [] };
    X.note(`Сорил: ${BKT[k]} — эхэллээ`);
  }
  function endClean() { const t = S.test; if (!t) return; if (t.k === "dbp" || t.k === "dmr") { S.cock = false; S.cstop = false; } if (t.k === "prod") S.drain = false; S.test = null; }
  function testStep(h) {
    const t = S.test; if (!t) return; t.t += h; const nd = ND();
    if (t.k === "prod") {
      if (t.ph === 0 && !S.drain) t.ph = 1; if (t.ph === 1 && S.pMR >= 7.0) { t.ph = 2; t.a = S.ts; }
      if (t.ph === 2 && S.pMR >= 8.0) { const tm = S.ts - t.a, Q = BK.V * 1.0 / PA / tm * 60, Qn = BK.Qn * nd / 1000 * 0.85, tn = BK.V / PA / (0.85 * Qn) * 60, ok = Q >= 0.85 * Qn;
        S.R.prod = { t: rd(tm, 2), Q: rd(Q, 3), Qn: rd(Qn, 3), ok }; S.test = null; X.step(1);
        X.row([BKT.prod, nd, `t(7→8) = ${nf(tm, 1)} с`, `Q = ${nf(Q, 2)} м³/мин (${nf(100 * Q / Qn, 0)} % нэрлэсэнээс)`, `≥ 85 % · t ≤ ${nf(tn, 1)} с`, ok ? "✓ хэвийн" : "✗ бүтээмж бага"]); }
      else if (t.t > 2400) { X.note("Бүтээмжийн сорил дуусахгүй байна (ГР дүүрэхгүй)", true); endClean(); }
    } else if (t.k === "dbp" && t.t >= 60) { const dp = t.p0 - S.pBP, ok = dp <= 0.2; S.R.dbp = { dp: rd(dp, 3), ok }; endClean(); X.step(3);
      X.row([BKT.dbp, nd, `${nf(t.p0, 2)} → ${nf(S.pBP, 2)} кгс/см²`, `Δp = ${nf(dp, 2)} кгс/см²/мин`, "≤ 0.2 кгс/см² / 1 мин", ok ? "✓ нягт" : "✗ алдагдал их"]);
    } else if (t.k === "dmr" && t.t >= 150) { const dp = t.p0 - S.pMR, ok = dp <= 0.2; S.R.dmr = { dp: rd(dp, 3), ok }; endClean(); X.step(3);
      X.row([BKT.dmr, nd, `${nf(t.p0, 2)} → ${nf(S.pMR, 2)} кгс/см²`, `Δp = ${nf(dp, 2)} кгс/см² / 2.5 мин`, "≤ 0.2 кгс/см² / 2.5 мин", ok ? "✓ нягт" : "✗ алдагдал их"]);
    } else if (t.k === "aux") {
      t.w += h; const go = (v, ph) => { X.setParam("k254", v); t.w = 0; t.a = S.ts; t.ph = ph; };
      if (t.ph === 0 && (S.pBC < 0.1 || t.w > 30)) go(6, 1);
      else if (t.ph === 1 && S.pBC >= 3.5) { t.tf = S.ts - t.a; t.ph = 2; t.w = 0; }
      else if (t.ph === 2 && t.w > 4) { t.mx = S.pBC; go(1, 3); }
      else if (t.ph === 3 && S.pBC <= 0.4) { t.tr = S.ts - t.a; go(3, 4); }
      else if (t.ph >= 4 && t.w > 6) { t.st.push(rd(S.pBC, 2)); if (t.ph < 6) go(t.ph, t.ph + 1); else {
        const ok = t.tf <= 4 && t.mx >= 3.8 && t.mx <= 4.0 && t.tr <= 13; S.R.aux = { tf: rd(t.tf, 2), tr: rd(t.tr, 2), mx: rd(t.mx, 2), st: t.st.slice(0, 3), ok }; X.setParam("k254", 2); S.test = null; X.step(4);
        X.row([BKT.aux, nd, `дүүрэх 0→3.5: ${nf(t.tf, 1)} с · max ${nf(t.mx, 2)}`, `суллах →0.4: ${nf(t.tr, 1)} с · III/IV/V: ${t.st.map((v) => nf(v, 2)).join(" / ")}`,
          "≤ 4 с; 3.8–4.0; ≤ 13 с", ok ? "✓ хэвийн" : "✗ хэвийн бус"]); } }
      if (S.test && t.t > 600) endClean();
    } else if (t.k === "cyc" && t.t > 4 * 3600) { X.note("Мөчлөгийн сорил хэт удаж байна — алдагдал маш бага; галт тэрэг холбож туршина уу", true); endClean(); }
  }
  function decide() {
    const d = [["d1", "comp", "Компрессорын бүтээмж", "prod"], ["d2", "gov", "Даралтын зохицуулагчийн тохиргоо", "cyc"], ["d3", "bp", "Тоормосны шугамын нягт", "dbp"], ["d4", "mr", "Гол резервуарын нягт", "dmr"]];
    const it = Object.keys(BKT).map((k) => [!!S.R[k], 8, `Сорил хийсэн: ${BKT[k]}`]);
    d.forEach(([pk, fk, n, tk]) => { const truth = U.f[fk] ? "bad" : "ok", ok = P[pk] === truth && !!S.R[tk];
      it.push([ok, 15, `${n}: бодит төлөв — <b>${U.f[fk] ? "хэвийн бус" : "хэвийн"}</b>${S.R[tk] ? "" : " (сорилгүйгээр шийдвэр тооцогдохгүй)"}`]); });
    const g = grade(it), pr = S.R.prod;
    X.result(`<b>Тоормосны тэжээлийн системийн дүгнэлт — ${g.sc}/100</b>${g.html}Компрессорын бодит бүтээмж ${nf(U.cap * 100, 0)} % (нэрлэсэн 5.7 м³/мин @ 1000 эрг/мин); ` +
      `зохицуулагч ${nf(U.on, 2)} / ${nf(U.off, 2)} кгс/см²; ` +
      `ТМ-ийн алдагдал ${nf(U.lbp, 2)} кгс/см²/мин, ГР ${nf(U.lmr, 2)} кгс/см²/мин.${pr ? ` Таны хэмжсэн бүтээмж ${nf(pr.Q, 2)} м³/мин.` : ""} Норм — сургалтын (ашиглалтын дүрмийн жишгээр).`);
  }
  function chart() { X.chartCfg({ x: "Хугацаа (загвар), с", y: "p, кгс/см²", type: "line", xr: null, yr: [0, 11],
    series: [{ n: "ГР", c: "#dc2626" }, { n: "ТМ", c: "#111827" }, { n: "ТЦ", c: "#2563eb" }, { n: "Завсрын", c: "#94a3b8" }], lines: [{ y: 7.5, n: "7.5", c: "#16a34a" }, { y: 9, n: "9.0", c: "#f59e0b" }] });
    for (let i = 0; i < 4; i++) X.plotSet(i, hist.map((q) => [q[0], q[i + 1]])); }
  const tLbl = () => { const t = S.test; if (!t) return "—"; if (t.k === "prod") return t.ph < 2 ? `${BKT.prod}: ГР-ыг 7.0 хүртэл буулгаж байна` : `${BKT.prod}: ${nf(S.ts - t.a, 1)} с`;
    if (t.k === "cyc") return `${BKT.cyc}: ${["унтрах мөчийг хүлээж байна", "асах мөчийг хүлээж байна", "дахин унтрахыг хүлээж байна"][t.ph] || ""}`;
    if (t.k === "dbp") return `${BKT.dbp}: ${nf(60 - t.t, 0)} с үлдсэн`; if (t.k === "dmr") return `${BKT.dmr}: ${nf(150 - t.t, 0)} с үлдсэн`; return `${BKT.aux}: шат ${Math.min(6, t.ph)}/6`; };
  function draw(dt) {
    const w = ND() / 60 * TAU / 12; shaft.rotation.x += w * dt; S.th = (S.th + w * dt) % TAU;
    cyls.forEach((c) => (c.pis.position.y = 0.42 + 0.22 * (1 - Math.cos(S.th + c.ph))));
    h395.rotation.y = 0.9 - (POS("k395") - 1) * 0.42; h254.rotation.y = 0.9 - (POS("k254") - 1) * 0.42; govL.set(S.load && !S.cstop);
    const e = clamp((S.pBC - 0.15) / 0.5, 0, 1); rods.forEach((r) => (r.scale.y = 0.5 + 0.6 * e)); shoes.forEach((s, i) => (s.position.x = SH[i][0] + SH[i][1] * (0.88 + 0.12 * (1 - e))));
    const air = "#bae6fd", ex = "#e2e8f0";
    fl.set(0, 1.1 * S.Qc, air); fl.set(1, clamp(S.fBP * 60, 0, 6), air); fl.set(2, clamp(S.fBC * 1.5, 0, 6), air); fl.set(3, S.fBC < -0.02 ? 3 : 0, ex);
    fl.set(4, S.drain ? 4 : 0, ex); fl.set(5, S.sv ? 5 : 0, ex); fl.set(6, S.fBP < -0.01 ? 4 : 0, ex); fl.upd(dt);
    gA.set(S.pMR, S.pBP); gB.set(S.pBC); gC.set(S.pIC);
  }
  function screen() {
    scr.set((c, W, H) => { txt(c, S.cstop ? "Компрессор: УНТРААСАН" : S.load ? `Компрессор: ачаалалтай · ${nf(S.Qc, 2)} м³/мин` : "Компрессор: хоосон явалт", 18, H * 0.3,
      { f: F(26, 800), c: S.load && !S.cstop ? "#4ade80" : "#fbbf24" });
      txt(c, tLbl(), 18, H * 0.74, { f: F(24, 700), c: S.test ? "#93c5fd" : "#64748b" }); });
  }
  const I = {
    title: "Илчит тэрэгний тоормосны тэжээлийн систем: компрессор, гол резервуар, кран №395 ба №254",
    goal: "Илчит тэрэгний шахсан агаарын <b>тэжээлийн талыг</b> (2 шатлалт компрессор, даралтын зохицуулагч, 4×250 л гол резервуар, хамгаалах хавхлага, жолоочийн кран №395, туслах тоормосны " +
      "кран №254, зүтгүүрийн тоормосны цилиндр) загварчилж депогийн сорилуудыг хийх: <b>компрессорын бүтээмж</b> (ГР 7→8 кгс/см² дүүргэх хугацаа), <b>ажиллах мөчлөг</b> (асах/унтрах даралт, " +
      "ПВ), <b>тоормосны шугам ба гол резервуарын нягт</b>, <b>туслах тоормосны шатлал</b>; seed-ээр өгөгдсөн зүтгүүрийн гэмтэлтэй зангилааг тогтоох.",
    kit: ["Компрессор: 2 шатлалт, 3 цилиндр (W), 5.7 м³/мин @ 1000 эрг/мин (сургалтын)", "Даралтын зохицуулагч: асаах 7.5, унтраах 9.0 кгс/см² (сургалтын)",
      "Гол резервуар 4×250 л, хамгаалах хавхлага 10.0 кгс/см²", "Жолоочийн кран №395 (ТМ 5.0–5.2), туслах тоормосны кран №254 (ТЦ ≤ 3.8–4.0)",
      "Хоёр зүүт манометр (ГР/ТМ), ТЦ-ийн манометр, завсрын хөргөгчийн манометр, секундомер", "Нормууд (сургалтын, ашиглалтын дүрмийн жишгээр): ТМ-ийн нягт ≤ 0.2 кгс/см² / 1 мин; ГР ≤ 0.2 / " +
      "2.5 мин; ПВ ≤ 50 %; ТЦ 0→3.5 ≤ 4 с, 3.8→0.4 ≤ 13 с"],
    theory: "<p><b>Бүтээмж.</b> Изотерм дүүргэлт: Q = V<sub>ГР</sub>·(p<sub>2</sub> − p<sub>1</sub>)/(p<sub>атм</sub>·t) (м³/мин чөлөөт агаар). 1000 л-ийн ГР-ыг 7→8 кгс/см² дүүргэх хугацаагаар " +
      "компрессорын бодит бүтээмжийг олж, нэрлэсэн утгын ≥ 85 %-тай харьцуулна. Компрессор дизелээс хөтлөгддөг тул бүтээмж ≈ Q<sub>н</sub>·n<sub>д</sub>/1000·η<sub>v</sub>(p), η<sub>v</sub> " +
      "даралт ихсэх тусам буурна.</p>" +
      "<p><b>2 шатлалт шахалт.</b> Шатны оновчтой харьцаа ε = √(p<sub>2</sub>/p<sub>1</sub>) (абсолют): 9 кгс/см²-д завсрын хөргөгчийн даралт ≈ √(10.03·1.03) − 1.03 ≈ 2.2 кгс/см². Завсрын " +
        "хөргөлт шахалтын ажил ба температурыг бууруулна.</p>" +
      "<p><b>Мөчлөг.</b> Зохицуулагч ГР-ын даралтыг 7.5–9.0-д барина: t<sub>ажил</sub> = V·Δp/(p<sub>атм</sub>·(Q − q<sub>алдагдал</sub>)), t<sub>зогсолт</sub> = " +
        "V·Δp/(p<sub>атм</sub>·q<sub>алдагдал</sub>), ПВ = t<sub>ажил</sub>/(t<sub>ажил</sub> + t<sub>зогсолт</sub>). Алдагдал (ТМ, ГР, галт тэрэг) ихсэх тусам ПВ өсч, компрессор халж " +
        "элэгдэнэ. Нягтын сорилд ТМ-ийг комбинацийн кранаар таслаад 1 минутын, ГР-ыг компрессор зогссон үед 2.5 минутын даралтын уналтыг хэмжинэ.</p>" +
      "<p><b>Туслах тоормос.</b> Кран №254 нь гол резервуараас зүтгүүрийн тоормосны цилиндрийг шууд (реле горимоор) дүүргэнэ: шат бүр (III–V) тогтмол даралт, VI — бүрэн 3.8–4.0; I байрлал нь " +
        "галт тэрэгний тоормос авсан үед ч зүтгүүрийн тоормосыг суллана. Бүх тоо — сургалтын.</p>",
    safety: "Ус зайлуулах краныг нээхдээ нүүрээ зайлуулж, хамгаалалтын нүдний шил зүүнэ — конденсат, тос даралттай цацагдана. Хамгаалах хавхлагын тохиргоог зөвхөн тусгай тавцан дээр, лац тавьж " +
      "өөрчилнө. Тоормосны цилиндр, хөшүүргийн системд ажиллахдаа туслах тоормосыг бүрэн суллаж, дугуйн доор тулгуур (башмак) тавина. Даралттай хоолой, резин холбоосыг салгахгүй.",
    steps: ["ГР 7.5–9.0, ТМ 5.0–5.2 (кран №395 II) хэвийн цэнэглэгдсэнийг шалга", "Бүтээмжийн сорил: ГР-ыг хоосолж 7→8 кгс/см² дүүргэх хугацааг хэмжиж бүтээмжийг тооцоол",
      "Ажиллах мөчлөгийн сорил: асах/унтрах даралт, ПВ-ийг хэмж (галт тэрэг холбож ачааллыг нэмж болно)", "ТМ (1 мин) ба ГР (2.5 мин)-ын нягтын сорил хий",
      "Туслах тоормосны сорил (кран №254): дүүрэх, суллах хугацаа, шатны даралт; дараа нь зангилаа бүрээр шийдвэр гаргаж шалга"],
    params: [
      { k: "nd", n: "Дизелийн эргэлт (компрессорын хөтлөгч)", u: "эрг/мин", min: 350, max: 1000, step: 50, v: 400 },
      { k: "k395", n: "Жолоочийн кран №395", opts: K395, v: 2 },
      { k: "k254", n: "Туслах тоормосны кран №254", opts: K254, v: 2 },
      { k: "train", n: "Галт тэрэг холбосон (60 вагон — ТМ-ийн эзэлхүүн, алдагдал)", bool: true, v: false },
      { k: "tw", n: "Хугацааны хурдасгал", opts: [[1, "×1 (бодит)"], [5, "×5"], [20, "×20"], [60, "×60 (мөчлөгийн сорилд)"]], v: 5 },
      { k: "d1", n: "Шийдвэр: компрессор", opts: [["ok", "Бүтээмж хэвийн"], ["bad", "Бүтээмж бага — засвар"]], v: "ok" },
      { k: "d2", n: "Шийдвэр: даралтын зохицуулагч", opts: [["ok", "Тохиргоо хэвийн"], ["bad", "Тохиргоо зөрүүтэй"]], v: "ok" },
      { k: "d3", n: "Шийдвэр: тоормосны шугам", opts: [["ok", "Нягт хэвийн"], ["bad", "Алдагдал их"]], v: "ok" },
      { k: "d4", n: "Шийдвэр: гол резервуар", opts: [["ok", "Нягт хэвийн"], ["bad", "Алдагдал их"]], v: "ok" },
    ],
    actions: [{ k: "prod", n: "Бүтээмжийн сорил (7→8)", icon: "timer", pri: true }, { k: "cyc", n: "Мөчлөгийн сорил (ПВ)", icon: "reset" }, { k: "dbp", n: "ТМ-ийн нягтын сорил", icon: "search" },
      { k: "dmr", n: "ГР-ын нягтын сорил", icon: "search" }, { k: "aux", n: "Туслах тоормосны сорил", icon: "stop" }, { k: "rec", n: "Заалт бүртгэх", icon: "rec" },
      { k: "chk", n: "Шийдвэр шалгах", icon: "check" }, { k: "new", n: "Шинэ зүтгүүр (seed)", icon: "shuffle" }],
    chart: { x: "Хугацаа (загвар), с", y: "p, кгс/см²", type: "line", series: [{ n: "ГР" }, { n: "ТМ" }, { n: "ТЦ" }, { n: "Завсрын" }] },
    cols: ["Сорил", "n_д, эрг/мин", "Хэмжилт", "Тооцоо", "Норм (сургалтын)", "Дүгнэлт"],
    view: { pos: [0.4, 10.6, 18.6], target: [0, 1.3, -0.2] },
    reset() { fresh(); hist = []; lastP = -1e9; X.clearRows(); X.result(null); chart(); screen(); draw(0); },
    onParam(k) {
      if (k === "k395" && POS("k395") === 4) S.hold = S.pBP;
      if (k === "k254" && S.test && S.test.k === "aux") { X.note("Туслах тоормосны сорил цуцлагдлаа (кран гараар өөрчлөгдсөн)", true); endClean(); }
      if (k === "train") X.note(P.train ? "60 вагоны ТМ холбогдлоо — ГР-ын агаарын хэрэглээ, ПВ өснө" : "Галт тэрэг салгалаа");
      if (k === "k395" || k === "k254") X.step(0); screen();
    },
    onAction(k) {
      if (BKT[k]) startTest(k);
      else if (k === "rec") X.row(["Заалт", ND(), `ГР ${nf(S.pMR, 2)} · ТМ ${nf(S.pBP, 2)} · ТЦ ${nf(S.pBC, 2)}`,
        `компрессор ${S.load && !S.cstop ? "ачаалалтай " + nf(S.Qc, 2) + " м³/мин" : "хоосон"} · завсрын ${nf(S.pIC, 2)}`, `№395 ${POS("k395")} · №254 ${POS("k254")}`, ""]);
      else if (k === "chk") decide();
      else if (k === "new") { seed = newSeed(); U = bkUnit(seed); I.reset(); X.note("Шинэ зүтгүүр: зангилаануудын төлөв шинэчлэгдлээ (seed)"); }
      screen();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); let h = dt * oneOf(+P.tw, [1, 5, 20, 60], 5);
      while (h > 1e-9) { const d = Math.min(h, 0.05); h -= d; sim(d); }
      draw(dt);
      if (S.ts - lastP >= Math.max(0.5, 0.25 * oneOf(+P.tw, [1, 5, 20, 60], 5))) { lastP = S.ts; const q = [rd(S.ts, 1), rd(S.pMR, 3), rd(S.pBP, 3), rd(S.pBC, 3), rd(S.pIC, 3)]; hist.push(q);
        if (hist.length > 400) hist.shift(); for (let i = 0; i < 4; i++) X.plot(i, q[0], q[i + 1]); }
      if (g4(dt)) screen();
    },
    read() {
      return [["ГР (гол резервуар)", nf(S.pMR, 2), "кгс/см²"], ["ТМ (тоормосны шугам)", nf(S.pBP, 2), "кгс/см²"], ["ТЦ (зүтгүүрийн цилиндр)", nf(S.pBC, 2), "кгс/см²"], ["Завсрын хөргөгч", nf(S.pIC, 2), "кгс/см²"],
        ["Компрессор", S.cstop ? "унтраасан (сорил)" : S.load ? `ачаалалтай · ${nf(S.Qc, 2)} м³/мин` : "хоосон явалт"], ["Хамгаалах хавхлага", S.sv ? "нээлттэй" : "хаалттай"],
          ["Сорил", tLbl()], ["Хугацаа (загвар)", nf(S.ts, 0), "с"]];
    },
    busy: () => true,
    snap: () => ({ sd: seed, S: JSON.parse(JSON.stringify(S)) }),
    load(s) {
      if (!s || typeof s !== "object") return; seed = Math.round(num(s.sd, 1, 4294967295, 1)) >>> 0; U = bkUnit(seed); fresh(); const a = s.S || {};
      for (const k of ["pMR", "pBP", "pBC", "pIC", "hold", "Qc", "fBP", "fBC"]) S[k] = num(a[k], -20, 20, S[k]);
      S.ts = num(a.ts, 0, 1e9, 0); S.th = num(a.th, 0, TAU, 0); for (const k of ["load", "cstop", "cock", "drain", "sv"]) S[k] = !!a[k];
      const t = a.test; if (t && typeof t === "object" && BKT[t.k]) { S.test = { k: t.k, ph: Math.round(num(t.ph, 0, 9, 0)), st: (Array.isArray(t.st) ? t.st : []).slice(0, 3).map((v) => num(v, 0, 10, 0)) };
        for (const k of ["t", "a", "b", "p0", "pOn", "pOff", "w", "tf", "tr", "mx"]) S.test[k] = num(t[k], -1e9, 1e9, 0); }
      const R = a.R || {}, ob = (o, ks) => { if (!o || typeof o !== "object") return null; const r = { ok: !!o.ok }; for (const k of ks) r[k] = num(o[k], -1e6, 1e6, 0); return r; };
      S.R = { prod: ob(R.prod, ["t", "Q", "Qn"]), cyc: ob(R.cyc, ["on", "off", "ton", "toff", "pv"]), dbp: ob(R.dbp, ["dp"]), dmr: ob(R.dmr, ["dp"]), aux: ob(R.aux, ["tf", "tr", "mx"]) };
      if (S.R.aux) S.R.aux.st = (Array.isArray(R.aux.st) ? R.aux.st : []).slice(0, 3).map((v) => num(v, 0, 10, 0));
      screen(); draw(0);
    },
    dispose() {},
  };
  return I;
};

/* ======================= cab — удирдлагын бүхээг ======================= */
// [түлхүүр, нэр, зориулалт, хэвийн заалт] — хэвийн заалт бүр сургалтын (2ТЭ116 төрлийн илчит тэрэгний жишгээр)
const CABI = [
  ["km", "Жолоочийн хянагч", "Дизелийн эргэлт ба зүтгэх генераторын чадлыг 0–15 позицоор тохируулна; 0 — ачаалалгүй сул эргэлт.", "Хөдлөхдөө 1–2 позиц, дараа нь гүйдлийг хянаж дараалан нэмнэ"],
  ["rev", "Реверсор", "Зүтгэх моторын өдөөлтийн чиглэлийг сольж хөдөлгөөний чиглэлийг сонгоно; зөвхөн хянагч 0, илчит тэрэг зогссон үед сэлгэнэ.", "Урагш / Хойш; зогсоолд 0 (бариулыг авна)"],
  ["k395", "Жолоочийн кран №395", "Галт тэрэгний тоормосны шугамыг тэнцүүлэх резервуараар удирдана: I цэнэглэх, II галт тэрэгний, III–IV хаалт, V үйлчилгээ, VI яаралтай.", "II байрлалд ТМ 5.0–5.2 кгс/см²"],
  ["k254", "Туслах тоормосны кран №254", "Зөвхөн илчит тэрэгний тоормосны цилиндрийг удирдана (сэлгээ, зогсоол, бүрэлдэхүүнгүй явалт).", "II — ТЦ 0; VI — ТЦ 3.8–4.0 кгс/см²"],
  ["spd", "Хурд хэмжүүр", "Хурдыг харуулж, хурд, хугацаа, үйл явдлыг бүртгэнэ (хурд бүртгэгч).", "Тухайн хэсгийн зөвшөөрөгдсөн хурдаас хэтрэхгүй"],
  ["mrbp", "Манометр ГР · ТМ", "Улаан зүү — гол резервуар, хар зүү — тоормосны шугам.", "ГР 7.5–9.0, ТМ 5.0–5.2 кгс/см²"],
  ["erbc", "Манометр ТР · ТЦ", "Тэнцүүлэх резервуар (кран №395-ын удирдах эзэлхүүн) ба илчит тэрэгний тоормосны цилиндр.", "ТР = ТМ-ийн даалгавар; суллагдсан үед ТЦ = 0"],
  ["amp", "Амперметр (зүтгэх генератор)", "Зүтгэх моторуудын нийт гүйдэл — зүтгэх хүчний шууд хэмжүүр.", "Хөдлөхөд ≤ 6 кА, удаан хугацааны горим ≈ 4.5 кА"],
  ["volt", "Вольтметр (зүтгэх генератор)", "Шулуутгасан хүчдэл: хурд нэмэгдэхэд өснө, гүйдэл буурна (тогтмол чадал).", "≤ 700 В"],
  ["tw", "Усны термометр", "Дизелийн хөргөлтийн усны температур.", "75–88 °C; > 95 °C — дохио, ачаалал хасна"],
  ["to", "Тосны термометр", "Дизелийн тосны температур (тосны даралтыг дохионы гэрэл ба дэлгэцээр).", "70–85 °C; тосны даралт сул эргэлтэд ≥ 1.5, 15-р позицод ≥ 4.5 кгс/см²"],
  ["bat", "Аккумуляторын вольтметр", "Удирдлагын хэлхээний хүчдэл; дизель ажиллаж байхад туслах генератор цэнэглэнэ.", "Дизель ажиллахад ≈ 75 В, цэнэглэлтийн гүйдэл (+)"],
  ["alsn", "Кабины гэрлэн дохио", "Урд байгаа замын гэрлэн дохионы заалтыг бүхээгт давтана.", "Ногоон — чөлөөтэй; шар — бэлтгэ; улаан-шар — хурд бууруулж зогсоход бэлтгэ; улаан — хориглосон"],
  ["lamps", "Дохионы самбар", "Газардлага, хий эргэлт, ус хэт халсан, тосны даралт бага, ачаалал хасагдсан, РБ-ийн дохио.", "Хэвийн үед бүгд унтраалттай"],
  ["rb", "Сэрэмжлүүлгийн бариул (РБ)", "Жолоочийн сэрэмжийг үе үе шалгана: дохио гарснаас хойш 7 с-д дарахгүй бол автомат яаралтай тоормос ажиллана.", "Дохио гармагц дарна (сургалтын үе: 45 с)"],
  ["sand", "Элс өгөх товч", "Дугуйн доор элс цацаж барьцалдлагыг нэмнэ (хий эргэлт, огцом тоормос).", "Хий эргэлт эхлэхэд богино хугацаагаар"],
  ["horn", "Дуут дохио (тифон)", "Галт тэрэг ойртож байгааг анхааруулах дуут дохио.", "Гарам, ажилчид, дохиоллын дүрмийн дагуу"],
];
// шалгалтын нөхцөл: [түлхүүр, зөв хариу (тайлбар)]
const CABQ = [["ok", "Бүх заалт хэвийн"], ["mr", "Гол резервуарын даралт бага — компрессор / зохицуулагч"], ["bpo", "Тоормосны шугам хэт цэнэглэгдсэн"], ["bcs", "Илчит тэрэгний тоормос суллагдаагүй (ТЦ-д даралт)"],
  ["wt", "Хөргөлтийн ус хэт халсан"], ["op", "Дизелийн тосны даралт бага"], ["gnd", "Хүчний хэлхээний газардлага (ачаалал хасагдсан)"], ["slip", "Дугуйн хий эргэлт"],
  ["chg", "Аккумулятор цэнэглэгдэхгүй (туслах генератор)"], ["exc", "Зүтгэх генератор ачаалал авахгүй (өдөөлтгүй)"], ["spd", "Хурд хэмжүүрийн гэмтэл"], ["ot", "Дизелийн тосны температур өндөр"]];
const NQ = 6;

M.cab = (X) => {
  const P = X.p, low = isLow();
  let S = null, E = null, D = null, known = new Set();
  const g10 = gate(10), g4 = gate(4), cc = { G: "#22c55e", Y: "#facc15", R: "#ef4444", W: "#f8fafc" };
  /* ---- 3D: шал, ширээ, хэмжүүрийн самбар (налуу), цонх, удирдлага ---- */
  X.add(X.box(15.8, 0.2, 6.8, "#2b2f36", { r: 0.8 }), 0, 0, 0);
  X.add(X.rbox(13.4, 2.0, 2.6, 0.12, "#4b5563", { r: 0.55 }), 0, 0.2, 0.7);
  const pan = X.add(new T.Group(), 0, 2.05, -0.62); pan.rotation.x = -0.5; pan.add(at(X.box(13.4, 2.8, 0.16, "#1f2937", { r: 0.5 }), 0, 0, -0.08));
  const obj = {}, G = {};
  const gg = (k, x, y, o) => { const q = gauge(X, o); q.g.position.set(x, y, 0.02); pan.add(q.g); obj[k] = q.g; return q; };
  G.mb = gg("mrbp", -4.2, 1.95, { r: 0.52, min: 0, max: 12, step: 2, two: true, title: "ГР · ТМ", c1: "#dc2626", c2: "#111827" });
  G.eb = gg("erbc", -2.9, 1.95, { r: 0.52, min: 0, max: 10, step: 2, two: true, title: "ТР · ТЦ", c1: "#dc2626", c2: "#111827" });
  G.s = gg("spd", -1.35, 1.75, { r: 0.72, min: 0, max: 160, step: 20, unit: "км/ц", title: "хурд", red: 120 });
  G.a = gg("amp", 0.2, 1.95, { r: 0.52, min: 0, max: 8, step: 2, unit: "кА", title: "I_г", red: 6.5 });
  G.v = gg("volt", 1.5, 1.95, { r: 0.52, min: 0, max: 800, step: 200, unit: "В", title: "U_г" });
  G.tw = gg("tw", 2.8, 1.95, { r: 0.52, min: 0, max: 120, step: 20, unit: "°C", title: "T ус", red: 95, green: [75, 88] });
  G.to = gg("to", 4.1, 1.95, { r: 0.52, min: 0, max: 120, step: 20, unit: "°C", title: "T тос", red: 90, green: [70, 85] });
  G.b = gg("bat", 5.4, 1.95, { r: 0.52, min: 0, max: 100, step: 20, unit: "В", title: "АБ", green: [70, 80] });
  const al = X.add(new T.Group(), 0, 0, 0); pan.add(al); al.position.set(-5.85, 1.45, 0.02); al.add(at(X.rbox(0.62, 1.4, 0.22, 0.06, "#111827"), 0, 0, -0.1)); obj.alsn = al;
  const AL = ["G", "Y", "R", "W"].map((c, i) => { const l = lamp(X, cc[c], 0.15); l.mesh.position.set(0, 1.18 - i * 0.32, 0.06); al.add(l.mesh); return l; });
  const LN = ["Газардлага", "Хий эргэлт", "Ус хэт халсан", "Тосны даралт бага", "Ачаалал хасагдсан", "РБ — сэрэмж"], lp = X.add(new T.Group(), 0, 0, 0); pan.add(lp); lp.position.set(-3.4, 0.55, 0.02); obj.lamps = lp;
  const LM = LN.map((n, i) => { const l = lamp(X, i === 5 ? "#facc15" : "#ef4444", 0.13); l.mesh.position.set(i * 0.78, 0.2, 0.04); lp.add(l.mesh);
    const t = X.text(n, { w: 0.72, size: 40, color: "#e5e7eb" }); t.position.set(i * 0.78, -0.2, 0.03); lp.add(t); return l; });
  const scr = X.screen(3.6, 0.95, { px: 768, bg: "#06140d" }); scr.mesh.position.set(3.3, 0.55, 0.03); pan.add(scr.mesh); X.tag(scr.mesh, "Бортын дэлгэц: дизелийн эргэлт, тосны даралт, хурдны хязгаар, РБ-ийн хугацаа");
  // цонх (замын харагдац)
  X.add(X.box(13.4, 0.25, 0.3, "#374151"), 0, 3.85, -2.9); X.add(X.box(13.4, 0.25, 0.3, "#374151"), 0, 6.75, -2.9);
  [-6.6, 0, 6.6].forEach((x) => X.add(X.box(0.3, 2.9, 0.3, "#374151"), x, 3.85, -2.9));
  const win = X.screen(12.9, 2.7, { px: 1024, bg: "#7dd3fc" }); win.mesh.position.set(0, 5.3, -2.95); X.g.add(win.mesh);
  // удирдлага (ширээн дээр)
  const kmG = X.add(new T.Group(), -4.6, 2.2, 0.55); kmG.add(X.rbox(1.0, 0.5, 1.0, 0.06, "#334155", { r: 0.5 }));
  const kmH = at(new T.Group(), 0, 0.55, 0); kmG.add(kmH); kmH.add(at(X.box(0.1, 0.1, 0.7, "#111827", { m: 0.5 }), 0, 0, 0.25)); kmH.add(at(X.sphere(0.13, "#dc2626", { r: 0.3 }), 0, 0.05, 0.6)); obj.km = kmG;
  const rvG = X.add(new T.Group(), -3.3, 2.2, 0.55); rvG.add(X.rbox(0.6, 0.4, 0.6, 0.05, "#334155")); const rvH = at(X.box(0.08, 0.45, 0.08, "#facc15", { m: 0.4 }), 0, 0.4, 0); rvG.add(rvH); obj.rev = rvG;
  const crane = (x, col) => { const g = X.add(new T.Group(), x, 2.2, 0.45); g.add(X.cyl(0.34, 0.38, 0.34, "#475569", { m: 0.55 })); const h = at(new T.Group(), 0, 0.4, 0); g.add(h);
    h.add(at(X.box(0.09, 0.08, 0.74, "#111827", { m: 0.5 }), 0, 0, 0.28)); h.add(at(X.sphere(0.12, col, { r: 0.3 }), 0, 0.04, 0.68)); return [g, h]; };
  const [c395, h395] = crane(3.5, "#dc2626"), [c254, h254] = crane(4.9, "#2563eb"); obj.k395 = c395; obj.k254 = c254;
  const rbB = X.add(X.cyl(0.3, 0.32, 0.22, own(X, "#facc15", { e: "#facc15", ei: 0, r: 0.4 })), 0.2, 2.2, 1.25); obj.rb = rbB;
  const sdB = X.add(X.cyl(0.2, 0.22, 0.18, "#a16207", { r: 0.5 }), 1.4, 2.2, 1.25); obj.sand = sdB;
  const hnB = X.add(new T.Group(), -1.2, 2.2, 1.2); hnB.add(X.box(0.3, 0.16, 0.3, "#334155")); hnB.add(at(X.box(0.06, 0.06, 0.5, "#9ca3af", { m: 0.8 }), 0, 0.18, 0.15)); obj.horn = hnB;
  CABI.forEach(([k, n, d], i) => { if (obj[k]) X.tag(obj[k], `${n} — ${d}`, () => select(i)); });
  const ring = X.add(new T.Mesh(new T.TorusGeometry(0.7, 0.045, 10, 48), own(X, "#facc15", { e: "#facc15", ei: 1.5 })), 0, 0, 0); ring.visible = false;
  X.label("Хянагч", [-4.6, 2.9, 1.3]); X.label("№395", [3.5, 2.75, 1.35]); X.label("№254", [4.9, 2.75, 1.35]); X.label("РБ", [0.2, 2.75, 1.7]);

  /* ---- загвар ---- */
  function fresh() { S = { v: 0, dist: 0, n: 350, mr: 8.4, bp: 5.1, er: 5.1, bc: 0, tw: 78, to: 74, ub: 75, ib: 6, load: false, rbT: 0, rbA: 0, emg: false, t: 0, sand: 0, horn: 0, slip: 0 }; }
  const KM = () => Math.round(num(P.km, 0, 15, 0)), POS = (k) => Math.round(num(P[k], 1, 6, 2)), EXAM = () => P.mode === "exam";
  const scn = () => (E && EXAM() && E.q < NQ ? E.order[E.q] : "ok");
  function sim(h) {
    const km = KM(), rv = P.rev, sc = scn(), cut = S.emg || rv === "0" || sc === "gnd" || sc === "exc";
    const nT = 350 + 650 * km / 15; S.n += clamp(nT - S.n, -60 * h, 60 * h);
    const Pg = km > 0 && !cut ? 2000 * Math.pow(km / 15, 1.5) * clamp(S.n / nT, 0, 1) : 0, Ug = Pg > 0 ? clamp(120 + 5.6 * S.v, 120, 700) : 0, Ig = Pg > 0 ? Math.min(6500, Pg * 1000 / Ug) : 0;
    S.Ug = Ug; S.Ig = Ig; S.Pg = Pg;
    const m = 1800, F = Pg > 0 ? Math.min(380, Pg * 0.85 * 3.6 / Math.max(S.v, 8)) : 0, W = m * GW * (1.2 + 0.01 * S.v + 0.00025 * S.v * S.v) / 1000;
    const B = 28 * S.bc + 320 * clamp((5.0 - S.bp) / 1.5, 0, 1), a = (F - (S.v > 0.05 ? W + B : Math.min(F, W + B))) / (m * 1.06);
    S.v = Math.max(0, S.v + a * 3.6 * h); S.dist += S.v / 3.6 * h;
    // пневматик
    if (S.load && S.mr >= 9.0) S.load = false; else if (!S.load && S.mr <= 7.5) S.load = true;
    S.mr += ((S.load ? 0.05 * S.n / 1000 : 0) - 0.0012) * h * 10;
    const p395 = S.emg ? 6 : POS("k395"); let et = S.er;
    if (p395 === 1) et = Math.min(S.mr, 5.8); else if (p395 === 2) et = 5.1; else if (p395 === 5) et = Math.max(0, S.er - 0.3 * h * 3); else if (p395 === 6) et = 0;
    S.er += (et - S.er) * (1 - Math.exp(-h / (p395 === 6 ? 0.4 : 1.2))); S.bp += (S.er - S.bp) * (1 - Math.exp(-h / (p395 === 6 ? 0.8 : 2.0)));
    let tg = BC254[POS("k254") - 1]; if (POS("k254") !== 1) tg = Math.max(tg, clamp(2.5 * (4.95 - S.bp), 0, 3.9)); S.bc += (tg - S.bc) * (1 - Math.exp(-h / (tg > S.bc ? 1.2 : 4)));
    S.tw += (78 + 7 * Pg / 2000 - S.tw) * (1 - Math.exp(-h / 120)); S.to += (S.tw + 3 + 4 * Pg / 2000 - S.to) * (1 - Math.exp(-h / 160));
    S.ib += (4 - S.ib) * (1 - Math.exp(-h / 60)); S.ub = 75;
    // РБ: хөдөлгөөнд 45 с тутам шалгана (шалгалтын горимд унтраалттай)
    if (!EXAM() && S.v > 3 && !S.emg) { S.rbT += h; if (S.rbT >= 45) { S.rbA += h; if (S.rbA >= 7) { S.emg = true; S.rbA = 0; S.rbT = 0;
      X.note("РБ-ийг 7 с-д дарсангүй — автомат яаралтай тоормос ажиллалаа! Зогссоны дараа кран №395-ыг II-т тавьж РБ дарна.", true); } } }
    else if (S.v <= 3) { S.rbT = 0; S.rbA = 0; }
    if (S.emg && S.v < 0.1 && POS("k395") === 2 && S.rbT === 0 && S.rbA === 0) S.emg = S.emg && S.v < 0.1 ? S.emg : false;
    S.t += h; if (E && EXAM()) E.qT += h;
  }
  function disp() {
    const sc = scn(), t = S.t, d = { spd: S.v, mr: S.mr, bp: S.bp, er: S.er, bc: S.bc, ig: S.Ig, ug: S.Ug, tw: S.tw, to: S.to, po: 1.6 + 4.0 * (S.n - 350) / 650 - 0.03 * (S.to - 75), ub: S.ub, ib: S.ib, n: S.n,
      L: [false, false, false, false, false, S.rbT >= 45 && Math.sin(t * 9) > -0.3], al: S.emg ? "R" : "G" };
    if (sc === "mr") d.mr = Math.max(4.8, 5.7 - 0.004 * E.qT); else if (sc === "bpo") d.bp = d.er = 5.9; else if (sc === "bcs") d.bc = 1.6;
    else if (sc === "wt") { d.tw = 101; d.L[2] = true; } else if (sc === "op") { d.po = 0.9; d.L[3] = true; } else if (sc === "gnd") { d.L[0] = d.L[4] = true; d.ig = d.ug = 0; }
    else if (sc === "slip") { d.ig = Math.max(0, S.Ig + 1400 * Math.sin(t * 7.3)); d.spd = S.v + 6 * Math.abs(Math.sin(t * 3.1)); d.L[1] = Math.sin(t * 7.3) > 0; } else if (sc === "chg") { d.ub = 61; d.ib = -24; }
    else if (sc === "exc") { d.ig = d.ug = 0; d.n = Math.min(1000, S.n + 120); } else if (sc === "spd") d.spd = 0; else if (sc === "ot") d.to = 93;
    return d;
  }
  function select(i) { i = clamp(Math.round(fin(i)), 0, CABI.length - 1); const it = CABI[i]; X.setParam("ins", it[0]); info(i); }
  function info(i) {
    const it = CABI[i], o = obj[it[0]]; known.add(it[0]); if (known.size >= 6) X.step(0); if (known.size >= CABI.length) X.step(1);
    X.ui(`<div class="lab-theory"><p><b>${esc(it[1])}</b></p><p>${esc(it[2])}</p><p><b>Хэвийн заалт:</b> ${esc(it[3])}</p><p><small>Танилцсан: ${known.size}/${CABI.length}</small></p></div>`);
    if (o) { o.updateWorldMatrix(true, false); o.getWorldPosition(_v); X.g.worldToLocal(_v); const flat = ["km", "rev", "k395", "k254", "rb", "sand", "horn"].includes(it[0]);
      ring.position.copy(_v); ring.position.y += flat ? 0.75 : 0; ring.position.z += flat ? 0 : 0.12; ring.rotation.set(flat ? -Math.PI / 2 : -0.5, 0, 0);
        ring.scale.setScalar(it[0] === "alsn" || it[0] === "lamps" ? 1.4 : it[0] === "spd" ? 1.15 : 0.85); ring.visible = true; }
  }
  function setQ() {
    const sc = scn(); S.v = 55; S.n = 350 + 650 * 8 / 15; S.mr = 8.4; S.bp = S.er = 5.1; S.bc = 0; S.tw = 80; S.to = 77; S.emg = false; S.rbT = S.rbA = 0; E.qT = 0;
    X.setParam("km", 8); X.setParam("rev", "f"); X.setParam("k395", 2); X.setParam("k254", 2); X.setParam("ans", "ok");
    X.note(`Асуулт ${E.q + 1}/${NQ}: заалтуудыг шалгаад «юу буруу байна?» гэдгийг сонго`); if (sc === "never") X.note("—");
  }
  function startExam() { const sd = newSeed(), r = rng(sd), ks = CABQ.map((q) => q[0]); for (let i = ks.length - 1; i > 0; i--) { const j = r.i(i + 1); [ks[i], ks[j]] = [ks[j], ks[i]]; }
    E = { sd, order: ks.slice(0, NQ), q: 0, ok: 0, ans: [], qT: 0 }; X.clearRows(); X.result(null); if (!EXAM()) X.setParam("mode", "exam"); setQ(); X.step(2); }
  function answer() {
    if (!EXAM() || !E || E.q >= NQ) return X.note("Шалгалтын горимд «Шинэ шалгалт» эхлүүлж хариулна", true);
    const truth = E.order[E.q], a = oneOf(P.ans, CABQ.map((q) => q[0]), "ok"), ok = a === truth, nm = (k) => CABQ.find((q) => q[0] === k)[1];
    if (ok) E.ok++; E.ans.push(a); X.row([E.q + 1, nm(truth), nm(a), ok ? "✓" : "✗", rd(E.qT, 0)]); X.note(ok ? "Зөв!" : `Буруу — зөв хариу: ${nm(truth)}`, !ok);
    E.q++; if (E.q < NQ) setQ(); else { X.step(3); summary(); }
  }
  function summary() {
    const ex = E && E.q > 0 ? Math.round(100 * E.ok / NQ) : 0, ln = Math.round(100 * known.size / CABI.length), sc = Math.round(0.4 * ln + 0.6 * ex); X.step(4);
    X.result(`<b>Бүхээгийн дасгал — ${sc}/100</b><ul><li>${ln >= 100 ? "✓" : "✗"} Танилцсан хэрэгсэл: ${known.size}/${CABI.length} (${ln} % → 40 %-ийн жинтэй)</li>` +
      `<li>${ex >= 80 ? "✓" : "✗"} Шалгалт: ${E ? E.ok : 0}/${NQ} зөв (${ex} % → 60 %-ийн жинтэй)${E && E.q < NQ ? ` — ${E.q}/${NQ} асуултад хариулсан` : ""}</li></ul>` +
      "Хэвийн заалтын муж (ГР 7.5–9.0, ТМ 5.0–5.2, ус 75–88 °C, тос 70–85 °C, 75 В цэнэглэлт) — сургалтын. Хэвийн бус заалт илэрвэл ачааллыг бууруулж, дүрмийн дагуу зогсож шалгана.");
  }
  function drawWin() {
    const d = D; win.set((c, W, H) => {
      const hy = H * 0.42, gr = c.createLinearGradient(0, 0, 0, hy); gr.addColorStop(0, "#60a5fa"); gr.addColorStop(1, "#dbeafe"); c.fillStyle = gr; c.fillRect(0, 0, W, hy);
      c.fillStyle = "#9ca37a"; c.fillRect(0, hy, W, H - hy); c.fillStyle = "#8b857a"; c.beginPath(); c.moveTo(W * 0.47, hy); c.lineTo(W * 0.53, hy); c.lineTo(W * 0.82, H); c.lineTo(W * 0.18, H); c.fill();
      const ph = (S.dist / 0.6) % 1; c.fillStyle = "#5b4636";
      for (let k = 0; k < 16; k++) { const z = 1 + k - ph; if (z <= 0.6) continue; const y = hy + (H - hy) * 0.9 / z, w = W * 0.3 / z; c.fillRect(W / 2 - w, y, 2 * w, Math.max(1, 10 / z)); }
      line2(c, [[W * 0.49, hy], [W * 0.31, H]], "#d4d4d8", 4); line2(c, [[W * 0.51, hy], [W * 0.69, H]], "#d4d4d8", 4);
      c.fillStyle = "#374151"; c.fillRect(W * 0.6, hy - 70, 6, 90); c.beginPath(); c.arc(W * 0.6 + 3, hy - 76, 9, 0, TAU); c.fillStyle = d.al === "R" ? "#ef4444" : "#22c55e"; c.fill();
      if (S.horn > 0) txt(c, "♪ дуут дохио", 30, 40, { f: F(34, 800), c: "#1e3a8a" }); if (S.sand > 0) txt(c, "элс өгч байна", W - 30, 40, { f: F(34, 800), c: "#78350f", a: "right" });
    });
  }
  function screen() {
    const d = D; scr.set((c, W, H) => {
      txt(c, `n_д ${nf(d.n, 0)} эрг/мин · p_тос ${nf(d.po, 2)} кгс/см²`, 20, H * 0.22, { f: FM(28), c: "#7dffb2" });
      txt(c, `Хязгаар 80 км/ц · позиц ${KM()} · ${P.rev === "f" ? "Урагш" : P.rev === "b" ? "Хойш" : "0"}`, 20, H * 0.5, { f: FM(28), c: "#7dffb2" });
      txt(c, S.emg ? "ЯАРАЛТАЙ ТООРМОС" : S.rbT >= 45 ? `РБ ДАР! ${nf(7 - S.rbA, 1)} с` : EXAM() && E && E.q < NQ ? `Шалгалт ${E.q + 1}/${NQ}` : "", 20, H * 0.8,
        { f: FM(30), c: S.emg || S.rbT >= 45 ? "#f87171" : "#fde68a" });
    });
  }
  function draw(dt) {
    D = disp(); const d = D;
    G.mb.set(d.mr, d.bp); G.eb.set(d.er, d.bc); G.s.set(d.spd); G.a.set(d.ig / 1000); G.v.set(d.ug); G.tw.set(d.tw); G.to.set(d.to); G.b.set(d.ub);
    AL[0].set(d.al === "G"); AL[1].set(false); AL[2].set(d.al === "R"); AL[3].set(false); d.L.forEach((b, i) => LM[i].set(b));
    kmH.rotation.y = -KM() * 0.09; rvH.rotation.z = P.rev === "f" ? -0.5 : P.rev === "b" ? 0.5 : 0; h395.rotation.y = 0.9 - (POS("k395") - 1) * 0.42; h254.rotation.y = 0.9 - (POS("k254") - 1) * 0.42;
    rbB.material.emissiveIntensity = S.rbT >= 45 ? 1.2 + Math.sin(S.t * 12) : 0; ring.rotation.z += dt * 1.5;
  }
  const I = {
    title: "Илчит тэрэгний удирдлагын бүхээг: хэрэгсэл, хэвийн заалт, гэмтлийг таних",
    goal: "Илчит тэрэгний жолоочийн бүхээгийн <b>удирдлагын хэрэгсэл ба хэмжүүрүүдтэй</b> танилцах: жолоочийн хянагч, реверсор, кран №395 ба №254, хурд хэмжүүр, манометрүүд (ГР/ТМ, ТР/ТЦ), " +
      "амперметр, вольтметр, ус/тосны термометр, аккумуляторын вольтметр, кабины гэрлэн дохио, дохионы самбар, сэрэмжлүүлгийн бариул, элс, дуут дохио — <b>зориулалт ба хэвийн заалт</b>. " +
      "«Шалгалт» горимд seed-ээр өгөгдсөн нөхцөлд заалтуудыг уншиж <b>юу буруу байгааг</b> тогтоох.",
    kit: ["Бүхээгийн удирдлагын самбарын 3D загвар (2ТЭ116 төрлийн илчит тэрэгний жишгээр)", "17 хэрэгсэл: хянагч (0–15), реверсор, кран №395, №254, 8 заагч хэмжүүр, кабины дохио, дохионы " +
      "самбар, РБ, элс, дуут дохио", "Хялбаршуулсан хөдөлгөөний загвар: галт тэрэг 1800 т, зүтгэх хүч ба эсэргүүцэл (сургалтын)", "Шалгалт: 12 нөхцлөөс seed-ээр 6 асуулт"],
    theory: "<p><b>Заалтын холбоо.</b> Хянагчийн позиц ↑ → дизелийн эргэлт ↑ → зүтгэх генераторын чадал P ↑. Тогтмол чадалд U·I ≈ const: хурд бага үед гүйдэл их (амперметр), хурд ихсэхэд " +
      "хүчдэл өсч (вольтметр) гүйдэл буурна. Тиймээс амперметр 0 боловч дизелийн эргэлт өндөр — өдөөлт (ачаалал) алга; амперметр огцом савлаж хурд «үсэрвэл» — хий эргэлт.</p>" +
      "<p><b>Тоормос.</b> Кран №395 нь тэнцүүлэх резервуарын (ТР) даралтыг тогтоож, реле хавхлага ТМ-ийг түүнд тэнцүүлнэ: ТР = ТМ = 5.0–5.2 (II). ТМ-ийн даралт буурахад агаар хуваарилагч " +
        "тоормосны цилиндрийг (ТЦ) дүүргэнэ. Кран №254 зөвхөн илчит тэрэгний ТЦ-ийг удирдана. ГР &lt; 7.5 удаан үргэлжилбэл компрессор/зохицуулагч гэмтэлтэй.</p>" +
      "<p><b>Сэрэмж.</b> Хурд &gt; 0 үед РБ-ийг үе үе дарах ёстой; дохионоос хойш 7 с-д дарахгүй бол автомат яаралтай тоормос (ТМ хоослогдоно). Сургалтын загварт шалгах үе 45 с. Бүх тоо — сургалтын.</p>",
    safety: "Хөдөлгөөний үед заалт ба замыг ээлжлэн хянана — хэмжүүрт хэт удаан анхаарахгүй. Реверсорыг зөвхөн илчит тэрэг зогссон, хянагч 0 үед сэлгэнэ. Хэвийн бус заалт (тосны даралт бага, " +
      "газардлага, ус хэт халсан) гарвал ачааллыг бууруулж, диспетчерт мэдэгдэж, дүрмийн дагуу зогсож шалгана. Бүхээгээс гарахдаа кран №254-ийг VI-д, реверсорын бариулыг авч, гараар тоормос татна.",
    steps: ["«Танилцах» горимд хэрэгсэл бүрийг сонгож (эсвэл 3D-д дарж) зориулалт, хэвийн заалттай танилц (≥ 6)",
      "17 хэрэгслийг бүгдийг нь үз; хянагчаар хөдөлж, РБ-ийн дохионд хариу үйлдэл хий", "«Шинэ шалгалт» эхлүүлж нөхцөл бүрд заалтыг уншиж хариулт сонго", "6 асуултад хариулж дуусга",
      "Дүгнэлт: танилцсан хэрэгсэл ба шалгалтын оноо"],
    params: [
      { k: "mode", n: "Горим", opts: [["learn", "Танилцах"], ["exam", "Шалгалт"]], v: "learn" },
      { k: "ins", n: "Хэрэгсэл (тайлбар харах)", opts: CABI.map((q) => [q[0], q[1]]), v: "km" },
      { k: "km", n: "Жолоочийн хянагчийн позиц", min: 0, max: 15, step: 1, v: 0 },
      { k: "rev", n: "Реверсор", opts: [["f", "Урагш"], ["0", "0"], ["b", "Хойш"]], v: "f" },
      { k: "k395", n: "Кран №395", opts: K395, v: 2 },
      { k: "k254", n: "Кран №254", opts: K254, v: 2 },
      { k: "ans", n: "Шалгалт: юу буруу байна?", opts: CABQ.map((q) => [q[0], q[1]]), v: "ok" },
    ],
    actions: [{ k: "info", n: "Тайлбар харах", icon: "info", pri: true }, { k: "rb", n: "РБ дарах", icon: "check" }, { k: "sand", n: "Элс (дарж байх)", icon: "drop", hold: true },
      { k: "horn", n: "Дуут дохио (дарж байх)", icon: "zap", hold: true },
      { k: "exam", n: "Шинэ шалгалт (seed)", icon: "shuffle" }, { k: "ansb", n: "Хариулах", icon: "arrow" }, { k: "chk", n: "Дүгнэлт", icon: "board" }],
    chart: { x: "Хугацаа, с", y: "v, км/ц · I_г, А/100", type: "line", series: [{ n: "Хурд", c: "#2563eb" }, { n: "I_г / 100", c: "#dc2626" }], yr: [0, 120] },
    cols: ["№", "Нөхцөл (зөв хариу)", "Таны хариу", "Үнэлгээ", "Хугацаа, с"],
    view: { pos: [0, 8.2, 14.6], target: [0, 3.0, -0.9] },
    reset() { fresh(); E = null; known = new Set(); X.clearRows(); X.result(null); X.ui(""); ring.visible = false; if (P.mode === "exam") X.setParam("mode", "learn"); draw(0); drawWin(); screen(); },
    onParam(k) {
      if (k === "ins") info(Math.max(0, CABI.findIndex((q) => q[0] === P.ins)));
      else if (k === "mode") { if (EXAM()) { if (!E || E.q >= NQ) startExam(); else setQ(); } else { X.note("Танилцах горим"); S.emg = false; } }
      else if (k === "rev" && (KM() > 0 || S.v > 0.5)) { X.note("Реверсорыг зөвхөн зогссон, хянагч 0 үед сэлгэнэ", true); X.setParam("rev", S.revL || "f"); }
      else if (k === "km" && KM() > 0) { if (P.rev === "0") X.note("Реверсор 0 — зүтгэлт өгөхгүй", true); X.step(1); }
      if (k === "rev") S.revL = P.rev;
      if (k === "k395" && POS("k395") === 2 && S.emg && S.v < 0.5) { S.emg = false; X.note("Яаралтай тоормосыг сэргээлээ: ТМ цэнэглэгдэж байна"); }
      draw(0); screen();
    },
    onAction(k, down) {
      if (k === "sand") { S.sand = down ? 1 : 0; return; } if (k === "horn") { S.horn = down ? 1 : 0; return; }
      if (k === "info") info(Math.max(0, CABI.findIndex((q) => q[0] === P.ins)));
      else if (k === "rb") { const was = S.rbT >= 45; S.rbT = 0; S.rbA = 0; if (S.emg && S.v < 0.5) { S.emg = false; } X.note(was ? "РБ дарлаа — сэрэмж баталгаажлаа" : "РБ дарлаа"); if (was) X.step(1); }
      else if (k === "exam") startExam();
      else if (k === "ansb") answer();
      else if (k === "chk") summary();
      draw(0); screen();
    },
    tick(dt, t) {
      dt = clamp(fin(dt), 0, 0.05); let h = dt; while (h > 1e-9) { const d = Math.min(h, 0.02); h -= d; sim(d); } draw(dt);
      if (g10(dt)) drawWin(); if (g4(dt)) { screen(); X.plot(0, rd(S.t, 1), rd(D.spd, 1)); X.plot(1, rd(S.t, 1), rd(D.ig / 100, 1)); }
    },
    read() {
      const d = D || disp();
      return [["Горим", EXAM() ? (E && E.q < NQ ? `Шалгалт ${E.q + 1}/${NQ}` : "Шалгалт дууссан") : "Танилцах"], ["Хурд", nf(d.spd, 0), "км/ц"],
        ["Хянагч / реверсор", `${KM()} / ${P.rev === "f" ? "Урагш" : P.rev === "b" ? "Хойш" : "0"}`],
        ["ГР / ТМ", `${nf(d.mr, 2)} / ${nf(d.bp, 2)}`, "кгс/см²"], ["ТР / ТЦ", `${nf(d.er, 2)} / ${nf(d.bc, 2)}`, "кгс/см²"], ["I_г / U_г", `${nf(d.ig, 0)} / ${nf(d.ug, 0)}`, "А / В"],
        ["T ус / T тос", `${nf(d.tw, 1)} / ${nf(d.to, 1)}`, "°C"], ["Тосны даралт", nf(d.po, 2), "кгс/см²"], ["Аккумулятор", `${nf(d.ub, 0)} В · ${nf(d.ib, 0)} А`],
        ["РБ", S.emg ? "яаралтай тоормос" : S.rbT >= 45 ? `ДАР! ${nf(7 - S.rbA, 1)} с` : S.v > 3 && !EXAM() ? `дараагийн шалгалт ${nf(45 - S.rbT, 0)} с` : "—"], ["Танилцсан", `${known.size}/${CABI.length}`]];
    },
    busy: () => S.v > 0.05 || EXAM(),
    snap: () => ({ S: { ...S }, E: E ? { ...E, order: E.order.slice(), ans: E.ans.slice() } : null, kn: [...known] }),
    load(s) {
      if (!s || typeof s !== "object") return; fresh(); const a = s.S || {};
      for (const k of Object.keys(S)) if (typeof S[k] === "number") S[k] = num(a[k], -1e9, 1e9, S[k]);
      S.v = clamp(S.v, 0, 200); S.load = !!a.load; S.emg = !!a.emg; S.revL = oneOf(a.revL, ["f", "0", "b"], "f");
      for (const k of ["Ug", "Ig", "Pg"]) S[k] = num(a[k], 0, 1e5, 0);
      const ks = CABQ.map((q) => q[0]), e = s.E;
      E = e && typeof e === "object" ? { sd: Math.round(num(e.sd, 0, 4294967295, 1)), order: (Array.isArray(e.order) ? e.order : []).slice(0, NQ).map((k) => oneOf(k, ks, "ok")), q: Math.round(num(e.q, 0, NQ, 0)),
        ok: Math.round(num(e.ok, 0, NQ, 0)), ans: (Array.isArray(e.ans) ? e.ans : []).slice(0, NQ).map((k) => oneOf(k, ks, "ok")), qT: num(e.qT, 0, 1e7, 0) } : null;
      if (E) while (E.order.length < NQ) E.order.push("ok");
      known = new Set((Array.isArray(s.kn) ? s.kn : []).slice(0, CABI.length).filter((k) => CABI.some((q) => q[0] === k)));
      const ii = CABI.findIndex((q) => q[0] === P.ins); if (known.size && ii >= 0) info(ii);
      draw(0); drawWin(); screen();
    },
    dispose() {},
  };
  return I;
};

/* ======================= run — явах анги: 3 тэнхлэгт тэрэг, тэнхлэгийн ачааллыг жигдлэх ======================= */
// нэг секц (сургалтын): масс 138 т, тэрэгний төв ±4.3 м, тэнхлэг ±1.85 м, буксын хөндлөн зай ±1.02 м, пүршгүй масс тэнхлэгт 4.0 т,
// буксын пүршний хатуулаг ≈ 1.0 кН/мм, жийргэвч 0–20 мм (алхам 1 мм); хүлцэл: тэнхлэг ±3 %, нэг тэнхлэгийн хоёр дугуйн зөрүү ≤ 4 %
const RN = { m: 138, mu: 4.0, xb: 4.3, xa: 1.85, yb: 1.02, k: 1.0, sMax: 20, s0: 4, tolA: 3, tolW: 4 };
const rnX = (i) => { const b = i / 6 | 0, a = (i % 6) >> 1; return (b ? -RN.xb : RN.xb) + (1 - a) * RN.xa; }, rnY = (i) => (i % 2 ? -RN.yb : RN.yb);
function rnUnit(seed) { const r = rng(seed); return { k: Array.from({ length: 12 }, () => RN.k * (1 + 0.04 * clamp(r.g(), -2, 2))),
  e: Array.from({ length: 12 }, () => clamp(2.8 * r.g(), -6.5, 6.5)), xc: 0.07 * clamp(r.g(), -2, 2), yc: 0.012 * clamp(r.g(), -2, 2) }; }
// хатуу биеийн тэнцвэр: F_i = k_i·(z + x_i·θ + y_i·φ + e_i + s_i), ΣF = W, ΣF·x = W·x_c, ΣF·y = W·y_c → (z, θ, φ)
function rnSolve(U, s) {
  const W = (RN.m - 6 * RN.mu) * GW, A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], b = [W, W * U.xc, W * U.yc];
  for (let i = 0; i < 12; i++) { const v = [1, rnX(i), rnY(i)], k = U.k[i], q = U.e[i] + s[i]; for (let r = 0; r < 3; r++) { b[r] -= k * v[r] * q; for (let c = 0; c < 3; c++) A[r][c] += k * v[r] * v[c]; } }
  const det = (M) => M[0][0] * (M[1][1] * M[2][2] - M[1][2] * M[2][1]) - M[0][1] * (M[1][0] * M[2][2] - M[1][2] * M[2][0]) + M[0][2] * (M[1][0] * M[2][1] - M[1][1] * M[2][0]);
  const D = det(A) || 1, sol = [0, 1, 2].map((c) => det(A.map((row, r) => row.map((v, j) => (j === c ? b[r] : v)))) / D);
  const F = Array.from({ length: 12 }, (_, i) => U.k[i] * (sol[0] + rnX(i) * sol[1] + rnY(i) * sol[2] + U.e[i] + s[i]));
  const Pw = F.map((f) => (f + RN.mu * GW / 2) / GW), ax = [0, 1, 2, 3, 4, 5].map((j) => Pw[2 * j] + Pw[2 * j + 1]), mean = RN.m / 6;
  const dA = ax.map((a) => 100 * (a - mean) / mean), dW = ax.map((a, j) => 100 * Math.abs(Pw[2 * j] - Pw[2 * j + 1]) / (a / 2));
  return { z: sol[0], th: sol[1], ph: sol[2], F, Pw, ax, dA, dW, mA: Math.max(...dA.map(Math.abs)), mW: Math.max(...dW), d0: W / U.k.reduce((p, q) => p + q, 0) };
}

M.run = (X) => {
  const P = X.p, EX = 0.05, SCL = 0.3; // EX — деформацийн дүрслэл (дм/мм, ≈ 15 дахин томруулсан), SCL — 1 дм дүрслэл = 0.3 м
  let seed = newSeed(), U = rnUnit(seed), sh = Array(12).fill(RN.s0), R = null, st = null;
  /* ---- 3D: зам, жин, дугуйн хос, букс, пүрш, жийргэвч, рам, резин-металл тулгуур, ТЭД, араа ---- */
  X.add(X.box(15.8, 0.05, 6.8, "#3f4650", { r: 0.8 }), 0, 0, 0);
  const ZW = 2.63, ZB = 3.4, YA = 2.05, AXS = [6.17, 0, -6.17];
  [-ZW, ZW].forEach((z) => X.add(X.box(15.8, 0.3, 0.3, "#a1a1aa", { m: 0.8, r: 0.35 }), 0, 0.05, z));
  const cells = inst(X, new T.BoxGeometry(1.7, 0.22, 1.1), own(X, "#ffffff", { m: 0.3, r: 0.5 }), AXS.flatMap((x) => [[x, 0.06, ZW], [x, 0.06, -ZW]]), ["#16a34a"]);
  X.tag(cells, "Дугуйн жин (тензо мэдрэгчтэй тавцан): дугуй бүрийн статик ачааллыг тонноор хэмжинэ");
  const spin = AXS.map((x, a) => {
    const g = X.add(new T.Group(), x, YA, 0); [-1, 1].forEach((s) => { g.add(at(cylZ(X, 1.75, 0.42, "#374151", { m: 0.6, r: 0.4, seg: 40 }), 0, 0, s * ZW));
      g.add(at(cylZ(X, 1.86, 0.1, "#4b5563", { m: 0.6, seg: 40 }), 0, 0, s * (ZW - 0.26))); });
    g.add(cylZ(X, 0.3, 7.2, "#9ca3af", { m: 0.85, r: 0.25 })); g.add(at(X.box(0.2, 1.4, 0.12, "#facc15"), 0, 0.55, ZW + 0.22));
    const gr = at(new T.Group(), 0, 0, -1.85); g.add(gr); gr.add(cylZ(X, 1.18, 0.26, "#b45309", { m: 0.6, r: 0.4, seg: 48 }));
    inst(X, new T.BoxGeometry(0.1, 0.16, 0.26), X.mat("#92400e", { m: 0.6 }), Array.from({ length: 75 }, (_, i) => { const t = i * TAU / 75;
      return [Math.cos(t) * 1.24, Math.sin(t) * 1.24, 0, 1, 1, 1, 0, 0, t]; }), null, gr);
    X.tag(g, `Дугуйн хос ${a + 1}: Ø1050 мм дугуй, тэнхлэг, араа z₂ = 75 — тэнхлэгт тулсан зүтгэх мотороос эргүүлнэ`); return g; });
  const dir = [1, 1, -1], pins = AXS.map((x, a) => { const xm = x + dir[a] * 1.53;
    const mo = X.add(cylZ(X, 0.95, 3.6, "#334155", { m: 0.45, r: 0.45 }), xm, YA, 0.1); X.tag(mo, "Зүтгэх мотор (ЭД-118А төрлийн): нэг талаараа тэнхлэг дээр мотор-тэнхлэгийн холхивчоор тулж, " +
      "нөгөө тал нь рамд хамар-түдгэлзүүлгээр өлгөгдөнө");
    X.add(X.box(0.5, 0.5, 0.7, "#1f2937", { m: 0.5 }), xm + dir[a] * 0.95, YA + 0.6, 0.1);
    const pg = X.add(new T.Group(), xm, YA, -1.85); pg.add(cylZ(X, 0.28, 0.28, "#cbd5e1", { m: 0.8, r: 0.3, seg: 20 }));
    inst(X, new T.BoxGeometry(0.1, 0.15, 0.28), X.mat("#e5e7eb", { m: 0.7 }), Array.from({ length: 17 }, (_, i) => { const t = i * TAU / 17;
      return [Math.cos(t) * 0.33, Math.sin(t) * 0.33, 0, 1, 1, 1, 0, 0, t]; }), null, pg);
    const cs = X.add(X.box(3.4, 2.9, 0.5, own(X, "#94a3b8", { op: 0.16 })), (x + xm) / 2, YA - 1.45, -1.85); X.tag(cs, "Арааны хайрцаг: шестерня z₁ = 17 → том араа z₂ = 75, i = 75/17 ≈ 4.41 (тунгалаг)"); return pg; });
  const boxes = inst(X, new T.BoxGeometry(1.1, 1.0, 0.8), X.mat("#475569", { m: 0.5, r: 0.45 }), AXS.flatMap((x) => [[x, YA, ZB], [x, YA, -ZB]]));
  X.tag(boxes, "Буксын зангилаа (бул холхивчтой): чиглүүлэгч саваагаар (поводок) рамд холбогдож, дээрээсээ буксын пүршийг тулгана");
  const shim = inst(X, new T.BoxGeometry(1.0, 1, 0.75), X.mat("#f59e0b", { m: 0.6, r: 0.35 }), Array.from({ length: 6 }, () => [0, 0, 0]));
  X.tag(shim, "Пүршний жийргэвч (дүрслэлд зузааныг томруулсан): нэмбэл тухайн буксын пүрш илүү шахагдаж ачаалал нь өснө");
  const spr = new T.InstancedMesh(helixGeo(0.27, 1.5, 6, 0.06), own(X, "#ffffff", { m: 0.6, r: 0.35 }), 12); spr.instanceMatrix.setUsage(T.DynamicDrawUsage); X.g.add(spr);
  X.tag(spr, "Буксын пүрш (2 ширхэг/букс): статик хотойлт ≈ 90–100 мм — өнгө нь дугуйн ачааллын хазайлтыг заана");
  const frame = X.add(new T.Group(), 0, 0, 0);
  [-ZB, ZB].forEach((z) => frame.add(at(X.box(15.2, 0.85, 0.55, "#1f2937", { m: 0.4, r: 0.5 }), 0, 0, z)));
  [-3.1, 3.1].forEach((x) => frame.add(at(X.box(0.7, 0.7, 6.3, "#1f2937", { m: 0.4 }), x, 0.05, 0))); [-7.45, 7.45].forEach((x) => frame.add(at(X.box(0.3, 0.7, 7.3, "#1f2937", { m: 0.4 }), x, 0.05, 0)));
  const rm = inst(X, new T.CylinderGeometry(0.36, 0.36, 0.55, 20), X.mat("#111827", { r: 0.9 }), [[-3.1, 1.12, ZB], [3.1, 1.12, ZB], [-3.1, 1.12, -ZB], [3.1, 1.12, -ZB]], null, frame);
  frame.add(at(X.box(15.6, 0.14, 7.3, "#78350f", { r: 0.7 }), 0, 1.4, 0));
  frame.add(at(X.cyl(0.4, 0.4, 0.9, "#64748b", { m: 0.6 }), 0, 0.5, 0));
  frame.add(at(X.box(15.6, 0.9, 7.3, own(X, "#b45309", { op: 0.16 })), 0, 1.54, 0));
  X.tag(frame, "Тэрэгний рам (тунгалаг их биеийн хэсэгтэй): их бие 4 резин-металл тулгуур ба шкворень (төв тулгуур)-аар тэргэн дээр тулна; хазайлтыг ≈ 15 дахин томруулж харуулав");
  X.tag(rm, "Резин-металл тулгуур (2-р шатлалын түдгэлзүүлэлт): их биеийн жинг тэрэгний рам руу дамжуулж, хөндлөн шилжилтийг уян барина");
  const ring = X.add(new T.Mesh(new T.TorusGeometry(0.72, 0.06, 10, 40), own(X, "#22d3ee", { e: "#22d3ee", ei: 1.6 })), 0, 0, 0); ring.rotation.x = Math.PI / 2;
  const lbl = Array.from({ length: 6 }, (_, j) => X.label("", [AXS[j >> 1], 0.45, j % 2 ? -ZW - 0.9 : ZW + 0.9]));
  for (let j = 0; j < 6; j++) X.tag(cells, "Дугуйн жин");
  const cG = X.col("#16a34a"), cY = X.col("#f59e0b"), cR = X.col("#dc2626");

  /* ---- загвар ---- */
  const BG = () => (+P.bg === 2 ? 1 : 0), WH = () => Math.round(num(P.w, 1, 12, 1)) - 1;
  function fresh() { st = { recs: 0, w0: false, moves: 0, used: 0, dirty: true, spin: false, th: 0, best: null, first: null }; }
  const solve = () => (R = rnSolve(U, sh));
  const side = (i) => (i % 2 ? "баруун" : "зүүн");
  function place() {
    const b = BG(), xc = b ? -RN.xb : RN.xb, dc = R.z + xc * R.th, mw = RN.m / 12;
    frame.position.set(0, 4.25 - EX * (dc - R.d0), 0); frame.rotation.set(Math.asin(clamp(EX * R.ph * SCL, -0.2, 0.2)), 0, Math.atan(-EX * R.th * SCL));
    for (let q = 0; q < 6; q++) { const i = b * 6 + q, a = q >> 1, xs = AXS[a], zs = q % 2 ? -ZB : ZB, s = sh[i] * EX, top0 = 2.55 + s;
      iset(shim, q, xs, 2.55, zs, 1, Math.max(0.002, s), 1);
      const d = R.z + rnX(i) * R.th + rnY(i) * R.ph;
      for (let k = 0; k < 2; k++) { const xx = xs + (k ? 0.42 : -0.42), yt = 4.25 - EX * (d - R.d0) - EX * R.th * SCL * (xx - xs); iset(spr, q * 2 + k, xx, top0, zs, 1, Math.max(0.2, (yt - top0) / 1.5), 1);
        const dv = Math.abs(R.Pw[i] - mw) / mw * 100; spr.setColorAt(q * 2 + k, dv <= 2 ? cG : dv <= 4 ? cY : cR); }
      const dw = R.dW[i >> 1], da = Math.abs(R.dA[i >> 1]); cells.setColorAt(q, da <= RN.tolA && dw <= RN.tolW ? cG : cR);
      lbl[q].set(`№${i + 1} · ${nf(R.Pw[i], 2)} т`); }
    iupd(shim); iupd(spr); iupd(cells);
    const w = WH(); if ((w / 6 | 0) === b) { const q = w % 6; ring.visible = true; ring.position.set(AXS[q >> 1], 3.4 + sh[w] * EX * 0.5, q % 2 ? -ZB : ZB); } else ring.visible = false;
  }
  function table() {
    const tr = [0, 1, 2, 3, 4, 5].map((j) => { const ok = Math.abs(R.dA[j]) <= RN.tolA && R.dW[j] <= RN.tolW;
      return `<tr><td>${j + 1}</td><td>${nf(R.Pw[2 * j], 2)}</td><td>${nf(R.Pw[2 * j + 1], 2)}</td><td>${nf(R.ax[j], 2)}</td><td>${nf(R.dA[j], 1)}</td><td>${nf(R.dW[j],
        1)}</td><td>${ok ? "✓" : "✗"}</td></tr>`; }).join("");
    X.ui(`<div class="lab-tbl"><table><thead><tr><th>Тэнхлэг</th><th>Зүүн, т</th><th>Баруун, т</th><th>Тэнхлэг, т</th><th>δ тэнхлэг, %</th><th>Δ дугуй, %</th><th></th></tr></thead><tbody>${tr}</tbody></table></div>`);
  }
  function chart() {
    if (P.cv === "wheel") { X.chartCfg({ x: "Тэнхлэг", y: "Хоёр дугуйн зөрүү, %", type: "line", series: [{ n: "%" }], lines: [{ y: RN.tolW, n: "≤ 4 %", c: "#dc2626" }], xr: null, yr: null });
      X.bars(R.dW.map((v, j) => [`Т${j + 1}`, rd(v, 2), v <= RN.tolW ? "#16a34a" : "#dc2626"])); return; }
    X.chartCfg({ x: "Тэнхлэг", y: "Тэнхлэгийн ачааллын хазайлт, %", type: "line", series: [{ n: "%" }], lines: [{ y: RN.tolA, n: "+3 %", c: "#dc2626" },
      { y: -RN.tolA, n: "−3 %", c: "#dc2626" }, { y: 0, c: "#64748b" }], xr: null, yr: null });
    X.bars(R.dA.map((v, j) => [`Т${j + 1}`, rd(v, 2), Math.abs(v) <= RN.tolA ? "#16a34a" : "#dc2626"]));
  }
  function upd() { solve(); place(); table(); chart(); }
  function shimBy(d) {
    const w = WH(), v = sh[w] + d; if (v < 0 || v > RN.sMax) return X.note(`Жийргэвч 0–${RN.sMax} мм-ийн хооронд байна (одоо ${sh[w]} мм)`, true);
    sh[w] = v; st.moves++; st.used += Math.abs(d); st.dirty = true; if (st.moves === 1) X.step(2); if (BG() !== (w / 6 | 0)) X.setParam("bg", (w / 6 | 0) + 1); upd();
    if (R.mA <= RN.tolA && R.mW <= RN.tolW) X.step(3);
  }
  function weigh() {
    st.recs++; if (st.moves === 0) st.w0 = true; st.dirty = false; if (!st.first) st.first = { a: rd(R.mA, 2), w: rd(R.mW, 2) }; X.step(st.moves === 0 ? 1 : 3);
    const ok = R.mA <= RN.tolA && R.mW <= RN.tolW;
    X.row([st.recs, R.ax.map((a) => nf(a, 2)).join(" · "), rd(R.mA, 2), rd(R.mW, 2), sh.reduce((p, q) => p + q, 0), st.moves, ok ? "✓ хүлцэлд" : "✗ жигдлэх шаардлагатай"]);
  }
  function worst() {
    const mw = RN.m / 12; let bi = 0, bv = -1; for (let i = 0; i < 12; i++) { const ideal = R.ax[i >> 1] / 2, v = Math.abs(R.Pw[i] - mw) + Math.abs(R.Pw[i] - ideal); if (v > bv) { bv = v; bi = i; } }
    X.setParam("w", bi + 1); I.onParam("w"); X.note(`Хамгийн их хазайлттай: дугуй №${bi + 1} (тэнхлэг ${(bi >> 1) + 1}, ${side(bi)}) — ${nf(R.Pw[bi], 2)} т, ` +
      `дундаж ${nf(mw, 2)} т; ${R.Pw[bi] > mw ? "жийргэвч хасах" : "жийргэвч нэмэх"}`);
  }
  function summary() {
    const okA = R.mA <= RN.tolA, okW = R.mW <= RN.tolW;
    const g = grade([[st.w0, 10, "Жийргэвч өөрчлөхөөс өмнө анхны жинлэлтийг бүртгэсэн"], [okA, 30, `Тэнхлэгийн ачааллын хазайлт max ${nf(R.mA, 2)} % ≤ ±3 %`],
      [okW, 30, `Нэг тэнхлэгийн хоёр дугуйн зөрүү max ${nf(R.mW, 2)} % ≤ 4 %`],
      [st.recs > 0 && !st.dirty, 10, "Сүүлийн өөрчлөлтийн дараа эцсийн жинлэлтийг бүртгэсэн"], [st.used <= 40, 10, `Жийргэвчийн нийт өөрчлөлт ${st.used} мм ≤ 40 мм (хэмнэлттэй)`],
        [st.moves > 0 && st.moves <= 30, 10, `Тохируулгын алхам ${st.moves} ≤ 30`]]);
    X.step(4);
    X.result(`<b>Тэнхлэгийн ачааллын жигдлэл (развеска) — ${g.sc}/100</b>${g.html}${st.first ? `Анхны: тэнхлэг ${nf(st.first.a, 2)} %, дугуй ${nf(st.first.w, 2)} % → одоо ${nf(R.mA, 2)} %, ${nf(R.mW, 2)} %. ` : ""}` +
      `Хүндийн төвийн шилжилт (seed): x<sub>c</sub> = ${nf(U.xc * 1000, 0)} мм, y<sub>c</sub> = ${nf(U.yc * 1000, 0)} мм; пүршний чөлөөт өндрийн хазайлт ` +
        `±${nf(Math.max(...U.e.map(Math.abs)), 1)} мм. Хүлцэл — сургалтын.`);
  }
  const I = {
    title: "Илчит тэрэгний явах анги: гурван тэнхлэгт тэрэг ба тэнхлэгийн ачааллын жигдлэл",
    goal: "Илчит тэрэгний <b>гурван тэнхлэгт тэрэгний бүтэцтэй</b> (рам, буксын зангилаа, буксын пүрш ба жийргэвч, резин-металл тулгуур, шкворень, тэнхлэгт тулсан зүтгэх мотор, араа 75/17, " +
      "Ø1050 дугуйн хос) танилцах; секцийн <b>12 дугуйг жинлэж</b> тэнхлэгийн статик ачааллыг тодорхойлох, хатуу биеийн <b>статик тэнцвэрийн тэгшитгэлээр</b> пүршний жийргэвчийг нэмж/хасах " +
      "замаар тэнхлэгийн ачааллыг ±3 %, нэг тэнхлэгийн хоёр дугуйн зөрүүг ≤ 4 % болгох (развеска).",
    kit: ["3 тэнхлэгт тэргний 3D загвар (масштаб 1:3, деформацийг ≈ 15 дахин томруулсан)", "12 дугуйн жин (тензо тавцан, 0.01 т)",
      "Буксын пүрш: k ≈ 1.0 кН/мм ±4 % (seed), чөлөөт өндрийн хазайлт ±3 мм (seed) — сургалтын", "Жийргэвч 1 мм-ийн алхамтай, 0–20 мм; эхэнд бүгд 4 мм",
      "Секц: 138 т, тэнхлэгийн дундаж ачаалал 23 т (сургалтын)", "Хүлцэл (сургалтын): тэнхлэг ±3 %, нэг тэнхлэгийн хоёр дугуйн зөрүү ≤ 4 %"],
    theory: "<p><b>Статик тэнцвэр.</b> Их бие ба тэрэгний рамыг нэг хатуу бие гэж үзвэл (сургалтын хялбаршуулалт) түүний байрлал 3 чөлөөтэй: суулт z, уртын хазайлт θ, хөндлөн хазайлт φ. Букс " +
      "i-ийн пүршний хүч F<sub>i</sub> = k<sub>i</sub>·(z + x<sub>i</sub>·θ + y<sub>i</sub>·φ + e<sub>i</sub> + s<sub>i</sub>), e<sub>i</sub> — пүршний чөлөөт өндрийн хазайлт, s<sub>i</sub> — " +
      "жийргэвч. Тэнцвэр: ΣF<sub>i</sub> = W, ΣF<sub>i</sub>x<sub>i</sub> = W·x<sub>c</sub>, ΣF<sub>i</sub>y<sub>i</sub> = W·y<sub>c</sub> — 3×3 шугаман систем. Дугуйн ачаалал P<sub>i</sub> = " +
      "F<sub>i</sub> + пүршгүй массын хагас.</p>" +
      "<p><b>Жийргэвчийн нөлөө.</b> 12 тулгуур 3 чөлөөтэй биеийг барьдаг тул систем статикийн хувьд тодорхойгүй: нэг пүршинд жийргэвч нэмэхэд түүний ачаалал ≈ k·Δs-ээр өсөж, хөрш, ялангуяа " +
        "диагоналийн эсрэг пүршний ачаалал буурна. Бүх жийргэвчийг ижил нэмэх нь хуваарилалтыг өөрчлөхгүй. Иймээс хамгийн их хазайлттайгаас нь эхэлж, тэнхлэгийн ба хөндлөн тэнцвэрийг ээлжлэн засна.</p>" +
      "<p><b>Араа.</b> Шестерня z<sub>1</sub> = 17, том араа z<sub>2</sub> = 75: i = 75/17 ≈ 4.41; мотор дугуйнаас 4.41 дахин хурдан эргэнэ. Дугуй Ø1050 мм үед v = π·D·n<sub>мотор</sub>·60/(i·1000) км/ц.</p>",
    safety: "Жинлэлтийн үед илчит тэрэг тэгш, хэвтээ жингийн зам дээр, тоормосгүй (суллагдсан), бүх тэнхлэг жин дээр байна. Жийргэвч солихдоо буксыг домкратаар өргөж, рамыг тулгуурт найдвартай " +
      "тулгана — өргөгдсөн ачааны доор гар, биеэ оруулахгүй. Пүршийг зөвхөн тусгай хавчаараар шахна.",
    steps: ["Тэрэгний бүтэцтэй танилц: рам, букс, пүрш, жийргэвч, ТЭД, араа (3D-д дарж)", "Анхны жинлэлт: 12 дугуйн ачаалал, тэнхлэгийн хазайлтыг бүртгэ",
      "Хамгийн их хазайлттай дугуйг сонгож жийргэвчийг нэмж/хасах", "Тэнхлэг ±3 %, дугуйн зөрүү ≤ 4 % хүрэх хүртэл давтаж, дахин жинлэ", "Дүгнэлт"],
    params: [
      { k: "bg", n: "Харуулах тэрэг", opts: [[1, "1-р тэрэг (тэнхлэг 1–3)"], [2, "2-р тэрэг (тэнхлэг 4–6)"]], v: 1 },
      { k: "w", n: "Сонгосон дугуй (букс) №", min: 1, max: 12, step: 1, v: 1, fmt: (v) => `${v} · тэнхлэг ${((v - 1) >> 1) + 1}, ${(v - 1) % 2 ? "баруун" : "зүүн"}` },
      { k: "cv", n: "График", opts: [["axle", "Тэнхлэгийн хазайлт, %"], ["wheel", "Хоёр дугуйн зөрүү, %"]], v: "axle" },
    ],
    actions: [{ k: "up", n: "Жийргэвч +1 мм", icon: "plus", pri: true }, { k: "dn", n: "Жийргэвч −1 мм", icon: "minus" }, { k: "wg", n: "Жинлэх (бүртгэх)", icon: "rec" },
      { k: "worst", n: "Хамгийн их хазайлттай дугуй", icon: "search" }, { k: "spin", n: "Араа эргүүлэх / зогсоох", icon: "reset" }, { k: "chk", n: "Дүгнэлт", icon: "check" },
        { k: "new", n: "Шинэ секц (seed)", icon: "shuffle" }],
    chart: { x: "Тэнхлэг", y: "%", type: "line", series: [{ n: "%" }] },
    cols: ["Жинлэлт", "Тэнхлэг 1–6, т", "Max тэнхлэг, %", "Max дугуйн зөрүү, %", "Жийргэвч нийт, мм", "Алхам", "Дүгнэлт"],
    view: { pos: [1.6, 12.8, 23.6], target: [0, 2.3, 0] },
    reset() { sh = Array(12).fill(RN.s0); fresh(); X.clearRows(); X.result(null); upd(); },
    onParam(k) { if (k === "w") { const w = WH(); if (BG() !== (w / 6 | 0)) X.setParam("bg", (w / 6 | 0) + 1); } if (k === "bg") X.step(0); place(); if (k === "cv") chart(); },
    onAction(k) {
      if (k === "up") shimBy(1); else if (k === "dn") shimBy(-1); else if (k === "wg") weigh(); else if (k === "worst") worst();
      else if (k === "spin") { st.spin = !st.spin; X.step(0); X.note(st.spin ? "Дугуйн хос, араа эргэж байна: мотор 4.41 дахин хурдан" : "Зогслоо"); }
      else if (k === "chk") summary(); else if (k === "new") { seed = newSeed(); U = rnUnit(seed); I.reset(); X.note("Шинэ секц: пүрш, хүндийн төв шинэчлэгдлээ (seed)"); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); if (st.spin) st.th = (st.th + dt * 1.2) % (TAU * 17);
      spin.forEach((g) => (g.rotation.z = -st.th)); pins.forEach((p, a) => (p.rotation.z = st.th * 75 / 17 + a * 0.2)); ring.rotation.z += dt * 1.5;
    },
    read() {
      const w = WH();
      return [["Харуулж буй", `${BG() + 1}-р тэрэг`], ["Сонгосон дугуй", `№${w + 1} · тэнхлэг ${(w >> 1) + 1}, ${side(w)}`], ["Дугуйн ачаалал", nf(R.Pw[w], 2), "т"], ["Жийргэвч", String(sh[w]), "мм"],
        ["Тэнхлэгийн max хазайлт", nf(R.mA, 2), "%"], ["Дугуйн max зөрүү", nf(R.mW, 2), "%"], ["Нийт жин", nf(R.ax.reduce((p, q) => p + q, 0), 2), "т"], ["Тохируулгын алхам", String(st.moves)]];
    },
    busy: () => st.spin,
    snap: () => ({ sd: seed, sh: sh.slice(), st: { ...st } }),
    load(s) {
      if (!s || typeof s !== "object") return; seed = Math.round(num(s.sd, 1, 4294967295, 1)) >>> 0; U = rnUnit(seed);
      sh = Array.from({ length: 12 }, (_, i) => Math.round(num(Array.isArray(s.sh) ? s.sh[i] : RN.s0, 0, RN.sMax, RN.s0))); fresh(); const a = s.st || {};
      st.recs = Math.round(num(a.recs, 0, 1e4, 0)); st.moves = Math.round(num(a.moves, 0, 1e5, 0)); st.used = Math.round(num(a.used, 0, 1e6, 0)); st.th = num(a.th, 0, TAU * 17, 0);
      st.w0 = !!a.w0; st.dirty = a.dirty !== false; st.spin = !!a.spin; st.first = a.first && typeof a.first === "object" ? { a: num(a.first.a, 0, 100, 0), w: num(a.first.w, 0, 100, 0) } : null;
      upd();
    },
    dispose() {},
  };
  return I;
};

/* ======================= elq — цахилгаан тоноглол: асаах хэлхээ ба хамгаалалт ======================= */
// аккумулятор 64 В, 450 А·ц (сургалтын); стартер-генератор: E = 0.32·n В, асах эргэлт ≥ 90 эрг/мин, асаах реле 220 эрг/мин, цэнэглэх 75 В
const EQF = [["none", "Гэмтэлгүй"], ["soc", "Аккумулятор сул цэнэгтэй (эргүүлэх эргэлт хүрэхгүй)"], ["rdm", "Тосны даралтын релеийн контакт залгахгүй"], ["d2", "Асаах контактор Д2-ын ороомог тасарсан"],
  ["fuel", "Түлш дамжуулах насосны контактор (КТН) залгахгүй"], ["reg", "Хүчдэл зохицуулагч — цэнэглэхгүй"]];
const EQK = ["АБ", "УА", "КТН", "КМН", "РВ", "РДМ", "Д1", "Д2", "ЭТ", "РП", "РОТ"];
const EQKN = { АБ: "аккумуляторын таслуур", УА: "удирдлагын автомат", КТН: "түлшний насосны контактор", КМН: "тос насосны контактор", РВ: "хугацааны реле (3 с, сургалтын)", РДМ: "тосны даралтын реле (≥ 0.3)",
  Д1: "асаах контактор 1", Д2: "асаах контактор 2", ЭТ: "түлшний соронзон хавхлага", РП: "асаах реле (n ≥ 220 — Д1/Д2-ыг тасална)", РОТ: "урвуу гүйдлийн реле (цэнэглэлт)" };
const PT = [["start", "Асаалтын гүйдэл: ТЭД бүрт 1100 А, 40 с (хэвийн)"], ["br", "ТЭД-3 салааны богино холболт"], ["bus", "Шулуутгагчийн гаралтын богино холболт 14 кА"], ["gnd", "Хүчний хэлхээний газардлага"],
  ["wet", "Чийгтэй тусгаарлагч (гэмтэл биш)"], ["slip", "Дугуйн хий эргэлт"], ["dia", "Дугуйн диаметрийн зөрүү (хэвийн)"], ["door", "ӨХК-ын хаалгыг өдөөлттэй үед нээх"]];
const tInv = (M, tms) => (M > 1.05 ? Math.max(0.04, tms * 13.5 / (M - 1)) : Infinity); // маш урвуу шинж (IEC «very inverse»)
const ftS = (t) => (Number.isFinite(t) ? nf(t, t < 10 ? 2 : 1) + " с" : "∞");
function eqUnit(seed) { const r = rng(seed), u = r(), f = u < 0.25 ? "none" : EQF[1 + Math.min(4, Math.floor((u - 0.25) / 0.15))][0];
  return { f, soc: f === "soc" ? 0.3 + 0.08 * r() : 0.85 + 0.1 * r(), If: 4000 + 1000 * r(), Rf: 2 + 10 * r(), Rw: 150 + 250 * r(), dUs: 35 + 25 * r(), dUn: 4 + 5 * r() }; }

M.elq = (X) => {
  const P = X.p, low = isLow();
  let seed = newSeed(), U = eqUnit(seed), Z = null, PR = {}, last = null, uiK = "";
  const g4 = gate(4), g8 = gate(8);
  /* ---- 3D: аккумулятор, дизель + стартер-генератор, насос, ӨХК (контактор, реле), хэмжүүр, схемийн дэлгэц ---- */
  X.add(X.box(15.8, 0.25, 6.8, "#3f4650", { m: 0.35, r: 0.6 }), 0, 0, 0);
  const cells = inst(X, new T.BoxGeometry(0.5, 0.8, 0.55), X.mat("#1f2937", { r: 0.6 }), Array.from({ length: 16 }, (_, i) => [-7.0 + (i % 8) * 0.56, 0.65, 1.45 + (i >> 3) * 0.66]));
  inst(X, new T.CylinderGeometry(0.06, 0.06, 0.12, 10), X.mat("#dc2626", { m: 0.6 }), Array.from({ length: 16 }, (_, i) => [-7.1 + (i % 8) * 0.56, 1.1, 1.45 + (i >> 3) * 0.66]));
  X.tag(cells, "Аккумуляторын батарей (сургалтын 64 В, 450 А·ц): асаах үед стартер-генераторыг 2–3 кА гүйдлээр тэжээнэ, дизель ажиллахад 75 В-оор цэнэглэгдэнэ");
  X.add(X.box(4.0, 2.0, 2.0, "#4b5563", { m: 0.4, r: 0.5 }), -5.6, 0.25, -2.2);
  const fw = X.add(new T.Group(), -3.4, 1.35, -2.2); fw.add(cylX(X, 1.0, 0.25, "#6b7280", { m: 0.6 })); fw.add(at(X.box(0.27, 0.3, 0.3, "#facc15"), 0, 0.75, 0));
  X.tag(fw, "Дизель ба маховик — асаахад стартер эргүүлж, ≥ 90 эрг/мин-д түлш өгөхөд асна (сургалтын)");
  const sg = X.add(new T.Group(), -2.2, 1.35, -2.2); sg.add(cylX(X, 0.7, 1.6, "#1e3a5f", { m: 0.45, r: 0.45 })); sg.add(at(X.box(0.2, 0.25, 0.25, "#e5e7eb"), 0.85, 0.5, 0));
  X.tag(sg, "Стартер-генератор: асаахад цуваа ороомгоор мотор, дизель асмагц хүчдэл зохицуулагчтай генератор болж 75 В-оор цэнэглэнэ");
  const mn = X.add(new T.Group(), -1.6, 0.7, 0.9); mn.add(cylX(X, 0.3, 0.9, "#1d4ed8", { m: 0.35 })); X.tag(mn, "Тос насосны мотор (МН): асаахаас өмнө тосны даралт өгнө");
  const tn = X.add(new T.Group(), -1.6, 0.7, 2.0); tn.add(cylX(X, 0.25, 0.8, "#15803d", { m: 0.35 })); X.tag(tn, "Түлш дамжуулах насосны мотор (ТН)");
  [mn, tn].forEach((m) => m.add(at(X.box(0.1, 0.3, 0.1, "#facc15"), 0, 0.25, 0)));
  const cab = X.add(X.box(2.6, 4.3, 1.3, own(X, "#334155", { op: 0.45, r: 0.5 })), 6.5, 0.25, -2.55);
  X.tag(cab, "Өндөр хүчдэлийн камер (ӨХК): контактор, реле; хаалга нь түгжээтэй — өдөөлттэй үед нээгдвэл генераторын өдөөлт тасарна");
  const door = X.add(new T.Group(), 5.2, 0.25, -1.88); door.add(at(X.box(2.6, 4.3, 0.08, own(X, "#64748b", { op: 0.35, r: 0.4 })), 1.3, 0, 0)); X.tag(door, "ӨХК-ын хаалга (түгжээтэй)");
  const KX = (i) => [5.75 + (i % 3) * 0.75, 3.85 - ((i / 3) | 0) * 0.78, -2.3];
  inst(X, new T.BoxGeometry(0.5, 0.5, 0.35), X.mat("#0f172a", { r: 0.5 }), EQK.map((_, i) => KX(i)));
  const arm = inst(X, new T.BoxGeometry(0.4, 0.14, 0.12), own(X, "#ffffff", { r: 0.4 }), EQK.map(() => [0, 0, 0]), ["#64748b"]);
  X.tag(arm, "Контактор, релений зангуу: залгагдахад ногоон болж урагш татагдана (хүснэгтийг самбарт)");
  const RL = ["Салаа", "Генератор", "Газардлага", "Хий эргэлт", "Түгжээ"], rp = X.add(new T.Group(), 6.0, 0.25, 1.7); rp.add(X.rbox(3.4, 0.9, 0.7, 0.06, "#1f2937", { r: 0.5 }));
  const flags = RL.map((n, i) => { const l = lamp(X, "#ef4444", 0.14); l.mesh.position.set(-1.36 + i * 0.68, 0.95, 0.1); rp.add(l.mesh);
    const t = X.text(n, { w: 0.62, size: 40, color: "#e5e7eb" }); t.position.set(-1.36 + i * 0.68, 0.5, 0.36); rp.add(t);
    X.tag(l.mesh, `Реле «${n}» — улаан бол сүүлийн туршилтад ажилласан`); return l; });
  X.tag(rp, "Хамгаалалтын релений заагч (flag): сүүлийн туршилтад ажилласан реле улаанаар асна");
  const gst = X.add(new T.Group(), 1.9, 0.25, 1.5); gst.add(at(X.box(4.2, 2.0, 0.12, "#1f2937"), 0, 0.15, -0.3));
  const gU = gauge(X, { r: 0.46, min: 0, max: 100, step: 20, unit: "В", title: "U_АБ", green: [70, 80] }), gI = gauge(X, { r: 0.46, min: -500, max: 3500, step: 1000, unit: "А", title: "I_АБ", red: 3000 });
  const gN = gauge(X, { r: 0.46, min: 0, max: 1000, step: 200, unit: "эрг/мин", title: "n" }), gP = gauge(X, { r: 0.46, min: 0, max: 3, step: 0.5, title: "p тос", red: 0, redTo: 0.3 });
  [gU, gI, gN, gP].forEach((q, i) => { q.g.position.set(-1.5 + i * 1.0, 1.25, -0.22); gst.add(q.g); });
  X.tag(gI.g, "Аккумуляторын амперметр: + цэнэг зарцуулалт (асаахад 2–3 кА), − цэнэглэлт");
  const scr = X.screen(6.2, 3.4, { px: 1024, bg: "#0b1220" }); scr.mesh.position.set(1.9, 2.65, -2.9); X.g.add(scr.mesh); X.add(X.box(6.4, 3.6, 0.1, "#111827"), 1.9, 0.85, -2.98);
  [-1.0, 4.8].forEach((x) => X.add(X.box(0.14, 0.9, 0.14, "#475569"), x, 0, -2.98));
  X.tag(scr.mesh, "Хэлхээний схем: гүйдэлтэй хэсэг гэрэлтэнэ (асаах хэлхээ) / хамгаалалтын нэг шугамын схем");
  const C1 = [[-6.9, 1.15, 1.45], [-6.0, 1.6, 0.2], [2.2, 0.9, -0.9], [5.3, 1.2, -1.9]], C2 = [[5.3, 1.2, -1.9], [1.5, 0.5, -1.5], [-2.2, 0.6, -1.4], [-2.2, 1.0, -2.0]];
  tube(X, C1, 0.06, "#b91c1c"); tube(X, C2, 0.06, "#b91c1c");
  const fl = flows(X, [C1.concat(C2.slice(1))], low ? 14 : 28, { size: 0.12, add: true });
  X.label("Аккумулятор", [-5.0, 1.75, 1.8]); X.label("Стартер-генератор", [-2.2, 2.4, -2.2]); X.label("ӨХК", [6.5, 4.9, -2.5]);

  /* ---- асаах хэлхээ ---- */
  function zFresh() { Z = { n: 0, pf: 0, po: 0, rv: 0, soc: U.soc, fired: false, run: false, held: false, t: 0, ub: 0, ib: 0, ich: 0, k: {}, seq: false, cranks: 0, started: false, ok: null };
    EQK.forEach((k) => (Z.k[k] = false)); }
  function ev(txt0) { X.row([rd(Z.t, 1), txt0, EQK.filter((k) => Z.k[k]).join(" ") || "—", `${nf(Z.ub, 1)} · ${nf(Z.ib, 0)}`, `n ${nf(Z.n, 0)}`, ""]); }
  function zStep(h) {
    const f = U.f, k = Z.k, prev = { ...k }, uoc = 64 * (0.8 + 0.2 * Z.soc), ri = 0.012 + 0.02 * (1 - Z.soc);
    k.АБ = !!P.ab; k.УА = k.АБ && !!P.ua; k.КТН = k.УА && !!P.tn && f !== "fuel";
    k.КМН = k.УА && Z.held && Z.n < 220; Z.rv = k.КМН ? Z.rv + h : 0; k.РВ = Z.rv >= 3; k.РДМ = Z.po >= 0.3 && f !== "rdm"; k.РП = Z.n >= 220;
    k.Д1 = k.УА && Z.held && k.РДМ && k.РВ && !k.РП; k.Д2 = k.Д1 && f !== "d2"; const crank = k.Д1 && k.Д2; k.ЭТ = k.УА && (crank || Z.fired);
    Z.pf += ((k.КТН ? 2.0 : 0) - Z.pf) * (1 - Math.exp(-h / 1.0)); Z.po += ((k.КМН ? 0.8 : 0) + (Z.fired ? 2.0 * clamp(Z.n / 350, 0, 1) : 0.6 * clamp(Z.n / 150, 0, 1)) - Z.po) * (1 - Math.exp(-h / 1.0));
    const Ic = crank ? Math.max(0, (uoc - 0.32 * Z.n) / (ri + 0.008)) : 0, Ia = (k.УА ? 8 : 0) + (k.КМН ? 60 : 0) + (k.КТН ? 15 : 0);
    if (crank && !Z.fired && Z.n >= 90 && k.ЭТ && Z.pf >= 1.0) { Z.fired = true; Z.started = true; ev("Дизель асав (n ≥ 90, түлш ≥ 1.0)"); X.step(2); }
    if (Z.fired && !k.ЭТ) { Z.fired = false; Z.run = false; ev("Түлшний соронзон хавхлага тасарч дизель зогсов"); }
    if (Z.fired) Z.n += clamp(350 - Z.n, -150 * h, 150 * h); else Z.n = Math.max(0, Z.n + (crank ? 0.12 * Ic - 100 - 0.6 * Z.n : -(60 + 0.8 * Z.n)) * h);
    Z.run = Z.fired && Z.n >= 300; const ug = Z.run ? (f === "reg" ? 62.5 : 75) : 0; k.РОТ = Z.run && ug > uoc + 0.5;
    Z.ich = k.РОТ ? (ug - uoc) / 0.15 : 0; const Id = Ic + (k.РОТ ? 0 : Ia);
    Z.soc = clamp(Z.soc + (Z.ich - Id) * h / (450 * 3600) * 10, 0.05, 1); Z.ub = !k.АБ ? 0 : k.РОТ ? ug - 0.4 : uoc - Id * ri; Z.ib = k.АБ ? Id - Z.ich : 0; Z.Ic = Ic; Z.t += h;
    if (crank && !prev.Д2) { Z.cranks++; if (Z.cranks === 1) Z.seq = !!P.tn && Z.pf >= 1.0; X.step(1); }
    for (const q of EQK) if (k[q] !== prev[q] && q !== "РВ" && q !== "ЭТ") ev(`${q} ${k[q] ? "залгав" : "тасрав"} — ${EQKN[q]}`);
    if (k.РВ && !prev.РВ) ev("РВ: тослох хугацаа дууслаа"); if (k.РОТ && !prev.РОТ) X.step(3);
  }
  function drawStart(c, W, H) {
    const k = Z.k, on = "#facc15", off = "#334155", hot = "#fb923c", crank = k.Д1 && k.Д2;
    const L = (pts, a, w = 3) => line2(c, pts, a ? on : off, w), B = (x, y, s, a, red) => { rr(c, x - 46, y - 18, 92, 36, 8); c.fillStyle = a ? (red ? "#7f1d1d" : "#14532d") : "#1e293b";
      c.fill(); c.strokeStyle = a ? on : "#475569"; c.lineWidth = 2; c.stroke(); txt(c, s, x, y, { f: F(20, 800), c: "#e2e8f0", a: "center" }); };
    const bus = k.АБ, ctl = k.УА;
    txt(c, "Дизель асаах хэлхээ (хялбаршуулсан)", 24, 28, { f: F(24, 800), c: "#93c5fd" });
    L([[70, 70], [990, 70]], bus, 4); L([[70, 520], [990, 520]], bus, 4); B(70, 300, "АБ", bus); L([[70, 90], [70, 282]], bus, 4); L([[70, 318], [70, 520]], bus, 4);
    L([[200, 70], [200, 132]], bus); B(200, 150, "УА", ctl); L([[200, 168], [200, 190], [760, 190]], ctl);
    L([[290, 190], [290, 232]], ctl); B(290, 250, "ТН ⏻", ctl && !!P.tn); L([[290, 268], [290, 312]], ctl && !!P.tn); B(290, 330, "КТН", k.КТН); L([[290, 348], [290, 520]], k.КТН);
    L([[410, 190], [410, 232]], ctl); B(410, 250, "Пуск", ctl && Z.held); L([[410, 268], [410, 312]], ctl && Z.held); B(410, 330, "КМН", k.КМН); B(410, 400, "РВ", k.РВ);
      L([[410, 348], [410, 382]], k.КМН); L([[410, 418], [410, 520]], k.КМН);
    L([[540, 190], [540, 232]], ctl && Z.held); B(540, 250, "РДМ", k.РДМ); L([[540, 268], [540, 292]], k.РДМ); B(540, 310, "РП ⊣", !k.РП && k.РДМ); L([[540, 328], [540, 372]], k.Д1);
      B(540, 390, "Д1·Д2", k.Д1, !k.Д2 && k.Д1); L([[540, 408], [540, 520]], k.Д1);
    L([[660, 190], [660, 312]], k.ЭТ); B(660, 330, "ЭТ", k.ЭТ); L([[660, 348], [660, 520]], k.ЭТ);
    L([[760, 190], [760, 312]], Z.run); B(760, 330, "РН 75 В", Z.run); L([[760, 348], [760, 520]], Z.run);
    line2(c, [[880, 70], [880, 150]], crank ? hot : off, crank ? 9 : 4); B(880, 168, "Д1", k.Д1); line2(c, [[880, 186], [880, 262]], crank ? hot : off, crank ? 9 : 4);
    c.beginPath(); c.arc(880, 300, 38, 0, TAU); c.fillStyle = crank ? "#7c2d12" : Z.run ? "#14532d" : "#1e293b"; c.fill(); c.strokeStyle = crank ? hot : Z.run ? "#4ade80" : "#475569";
      c.lineWidth = 3; c.stroke(); txt(c, "СГ", 880, 300, { f: F(24, 800), c: "#fff", a: "center" });
    line2(c, [[880, 338], [880, 414]], crank ? hot : off, crank ? 9 : 4); B(880, 432, "Д2", k.Д2); line2(c, [[880, 450], [880, 520]], crank ? hot : off, crank ? 9 : 4);
    line2(c, [[918, 300], [970, 300], [970, 160]], k.РОТ ? "#4ade80" : off, 4); B(970, 140, "РОТ", k.РОТ); line2(c, [[970, 122], [970, 70]], k.РОТ ? "#4ade80" : off, 4);
    txt(c, `U_АБ ${nf(Z.ub, 1)} В   I_АБ ${nf(Z.ib, 0)} А   n ${nf(Z.n, 0)} эрг/мин   p_тос ${nf(Z.po, 2)}   p_түлш ${nf(Z.pf, 2)} кгс/см²`, 24, 548, { f: F(21, 700), c: "#cbd5e1" });
  }
  /* ---- хамгаалалт ---- */
  const S1 = () => num(P.is1, 800, 2000, 1000), M1 = () => num(P.tm1, 0.05, 1, 0.2), S2 = () => num(P.is2, 4000, 12000, 6000), M2 = () => num(P.tm2, 0.05, 1, 0.5);
  function ptRun(k) {
    const is1 = S1(), tm1 = M1(), is2 = S2(), tm2 = M2(), gs = +P.gs, ss = +P.ss; let r;
    if (k === "start") { const tb = tInv(1100 / is1, tm1), tu = tInv(6600 / is2, tm2); r = { ok: tb > 40 && tu > 40, t: Math.min(tb, tu), fl: [tb <= 40, tu <= 40],
      who: tb <= 40 ? "салааны реле — худал ажиллав" : tu <= 40 ? "генераторын реле — худал ажиллав" : "ажиллаагүй ✓", det: `салаа ${ftS(tb)} · ген. ${ftS(tu)}` }; }
    else if (k === "br") { const tb = tInv(U.If / is1, tm1), tu = tInv((U.If + 4500) / is2, tm2), ok = Number.isFinite(tb) && tu - tb >= 0.3;
      r = { ok, t: Math.min(tb, tu), fl: [tb <= tu, tu < tb], who: tb <= tu ? "ТЭД-3 салааны реле" : "генераторын реле (сонгомол бус)",
      det: `I_салаа ${nf(U.If, 0)} А: салаа ${ftS(tb)} · ген. ${ftS(tu)} (Δt ${Number.isFinite(tu - tb) ? nf(tu - tb, 2) + " с" : "∞"} ≥ 0.3)` }; }
    else if (k === "bus") { const tb = tInv(900 / is1, tm1), tu = tInv(14000 / is2, tm2); r = { ok: tu <= 1.0 && !(tb < tu), t: Math.min(tb, tu), fl: [tb < tu, tu <= tb],
      who: tu <= tb && Number.isFinite(tu) ? "генераторын реле" : "ажиллаагүй", det: `ген. ${ftS(tu)} (≤ 1.0 с)` }; }
    else if (k === "gnd" || k === "wet") { const R = k === "gnd" ? U.Rf : U.Rw, I = 600 / (R + 1), tr = I >= gs;
      r = { ok: k === "gnd" ? tr : !tr, t: tr ? 0.1 : Infinity, fl: [false, false, tr], who: tr ? "газардлагын реле" : "ажиллаагүй", det: `R = ${nf(R, 1)} кОм → I = ${nf(I, 1)} мА (тохиргоо ${gs} мА)` }; }
    else if (k === "slip" || k === "dia") { const dU = k === "slip" ? U.dUs : U.dUn, tr = dU >= ss; r = { ok: k === "slip" ? tr : !tr, t: tr ? 0.05 : Infinity, fl: [false, false, false, tr],
      who: tr ? "хий эргэлтийн реле → өдөөлт бууруулж, элс өгнө" : "ажиллаагүй", det: `ΔU = ${nf(dU, 1)} В (тохиргоо ${ss} В)` }; }
    else { const lk = !!P.lock; r = { ok: lk, t: lk ? 0.02 : Infinity, fl: [false, false, false, false, lk], who: lk ? "түгжээ — өдөөлт тасарлаа" : "АЮУЛ: хүчдэлтэй хэсэг нээлттэй",
      det: lk ? "хаалганы блок-контакт → өдөөлтийн хэлхээ тасарна" : "түгжээ унтраастай" }; }
    PR[k] = { ok: r.ok, t: Number.isFinite(r.t) ? rd(r.t, 3) : -1, fl: r.fl.map((b) => !!b) }; last = k; flagsSet(r.fl);
    X.row([PT.findIndex((q) => q[0] === k) + 1, PT.find((q) => q[0] === k)[1], r.who, "", r.det, r.ok ? "✓" : "✗"]); return r;
  }
  function flagsSet(fl) { flags.forEach((l, i) => l.set(!!(fl || [])[i])); }
  function drawProt(c, W, H) {
    txt(c, "Хамгаалалт: зүтгэх генератор → шулуутгагч → 6 ТЭД-ийн салаа", 24, 28, { f: F(24, 800), c: "#93c5fd" });
    const fl = last && PR[last] ? PR[last].fl : [];
    c.beginPath(); c.arc(90, 150, 42, 0, TAU); c.strokeStyle = "#94a3b8"; c.lineWidth = 3; c.stroke(); txt(c, "Г", 90, 150, { f: F(28, 800), c: "#e2e8f0", a: "center" });
    box2(c, 160, 125, 90, 50, "#1e293b", "#94a3b8"); txt(c, "Ш", 205, 150, { f: F(24, 800), c: "#e2e8f0", a: "center" }); line2(c, [[132, 150], [160, 150]], "#94a3b8", 3);
    box2(c, 270, 128, 120, 44, fl[1] ? "#7f1d1d" : "#1e293b", "#f59e0b"); txt(c, `РМ-ген ${nf(S2() / 1000, 1)} кА`, 330, 150, { f: F(18, 800), c: "#fde68a", a: "center" });
      line2(c, [[250, 150], [270, 150]], "#94a3b8", 3);
    line2(c, [[390, 150], [960, 150]], "#94a3b8", 5);
    for (let i = 0; i < 6; i++) { const x = 440 + i * 100, bad = i === 2 && fl[0]; line2(c, [[x, 150], [x, 200]], "#94a3b8", 3);
      box2(c, x - 40, 200, 80, 40, bad ? "#7f1d1d" : "#1e293b", "#f59e0b"); txt(c, `РМ${i + 1}`, x, 220, { f: F(18, 800), c: "#fde68a", a: "center" });
      line2(c, [[x, 240], [x, 280]], "#94a3b8", 3); c.beginPath(); c.arc(x, 305, 25, 0, TAU); c.strokeStyle = "#94a3b8"; c.stroke(); txt(c, `М${i + 1}`, x, 305, { f: F(16, 800), c: "#e2e8f0", a: "center" }); }
    txt(c, `Салаа: I_s ${nf(S1(), 0)} А, TMS ${nf(M1(), 2)} · Ген.: I_s ${nf(S2(), 0)} А, TMS ${nf(M2(), 2)} · Газардлага ${P.gs} мА · Хий эргэлт ΔU ${P.ss} В · ` +
      `Түгжээ ${P.lock ? "идэвхтэй" : "УНТРААСТАЙ"}`, 24, 362, { f: F(18, 700), c: "#cbd5e1" });
    PT.forEach(([k, n], i) => { const r = PR[k], y = 398 + (i % 4) * 36, x = i < 4 ? 24 : 520; txt(c, `${r ? (r.ok ? "✓" : "✗") : "·"} ${i + 1}. ${n}`.slice(0, 46), x, y,
      { f: F(18, 700), c: r ? OKC(r.ok) : "#64748b" }); });
  }
  function chart() {
    if (P.part === "prot") { X.chartCfg({ x: "Релегээр гүйх гүйдэл I, кА", y: "Ажиллах хугацаа t, с (лог)", type: "line", logy: true, xr: [0, 16], yr: [0.01, 1000],
      series: [{ n: "Салааны реле", c: "#2563eb" }, { n: "Генераторын реле", c: "#dc2626" }],
      lines: [{ x: 1.1, n: "асаалт", c: "#16a34a" }, { x: rd(U.If / 1000, 2), n: "салааны б.х.", c: "#7c3aed" }, { x: 14, n: "шин", c: "#f59e0b" }, { y: 1, n: "1 с", c: "#64748b" },
        { y: 40, n: "40 с", c: "#64748b" }] });
      const a = [], b = []; for (let i = 0.2; i <= 16.001; i += 0.2) { const t1 = tInv(i * 1000 / S1(), M1()), t2 = tInv(i * 1000 / S2(), M2());
        if (t1 <= 1000) a.push([rd(i, 1), +t1.toPrecision(4)]); if (t2 <= 1000) b.push([rd(i, 1), +t2.toPrecision(4)]); }
      X.plotSet(0, a); X.plotSet(1, b); return; }
    X.chartCfg({ x: "t, с", y: "n/10 · U_АБ, В · I_АБ/50", type: "line", logy: false, xr: null, yr: null, lines: [{ y: 9, n: "90 эрг/мин", c: "#94a3b8" }],
      series: [{ n: "n/10", c: "#7c3aed" }, { n: "U_АБ", c: "#2563eb" }, { n: "I_АБ/50", c: "#dc2626" }] });
  }
  function ui() {
    if (P.part === "prot") { if (uiK !== "p") { uiK = "p"; X.ui(""); } return; }
    const key = EQK.map((k) => (Z.k[k] ? 1 : 0)).join(""); if (key === uiK) return; uiK = key;
    X.ui(`<div class="lab-tbl"><table><thead><tr><th>Элемент</th><th>Төлөв</th><th>Зориулалт</th></tr></thead><tbody>${EQK.map((k) => `<tr><td>${esc(k)}</td><td>${Z.k[k] ? "● залгаатай" : "○ " +
      "тасархай"}</td><td>${esc(EQKN[k])}</td></tr>`).join("")}</tbody></table></div>`);
  }
  function summary() {
    const okD = Z.ok === true, n = PT.filter(([k]) => PR[k] && PR[k].ok).length;
    const it = [[Z.seq, 15, "Асаах дараалал: АБ → УА → ТН (түлшний даралт) → Пуск (тослож, дараа нь асаах контактор)"],
      [okD, 25, `Асаах хэлхээний төлөв/гэмтлийг зөв тогтоосон${Z.ok === null ? " (шийдвэр шалгаагүй)" : ""}`]];
    PT.forEach(([k, nm]) => it.push([!!(PR[k] && PR[k].ok), 7.5, `Хамгаалалт: ${nm}`]));
    const g = grade(it); X.step(4);
    X.result(`<b>Цахилгаан тоноглолын дүгнэлт — ${g.sc}/100</b>${g.html}Хамгаалалтын ${n}/8 туршилт тэнцсэн. Сонгомол байдал: салааны богино холболтод салааны реле генераторын релеэс ≥ 0.3 с ` +
      `түрүүлж, шингэн асаалтын гүйдэлд аль нь ч ажиллахгүй, шинийн богино холболтыг генераторын реле ≤ 1 с-д таслах ёстой. Тохиргоо, хугацаа — сургалтын.`);
  }
  const I = {
    title: "Илчит тэрэгний цахилгаан тоноглол: дизель асаах хэлхээ ба хамгаалалтын реле",
    goal: "Илчит тэрэгний <b>дизель асаах хэлхээний</b> дарааллыг (аккумуляторын таслуур → удирдлагын автомат → түлшний насос → «Пуск»: тос насос ба хугацааны реле → тосны даралтын реле → " +
      "асаах контактор Д1, Д2 → стартер-генератор → түлшний соронзон хавхлага → асаах реле → туслах генератор 75 В-оор цэнэглэлт) контакторын төлөвийн хүснэгт, гүйдлийн замаар судалж, seed-ээр " +
      "өгөгдсөн <b>гэмтлийг тогтоох</b>; <b>хамгаалалтын реленүүдийн</b> (урвуу хугацааны хэт гүйдэл, газардлага, хий эргэлт, ӨХК-ын түгжээ) тохиргоог сонгож гэмтлийн туршилтуудад <b>сонгомол, " +
      "мэдрэмжтэй</b> ажиллахыг шалгах.",
    kit: ["Аккумулятор 64 В, 450 А·ц (сургалтын), стартер-генератор, тос ба түлшний насосны мотор", "Контактор, реле: КТН, КМН, РВ (3 с — сургалтын, бодитоор 60–90 с), РДМ (≥ 0.3 кгс/см²), Д1, " +
      "Д2, ЭТ, РП (220 эрг/мин), РОТ", "Хэмжүүр: U_АБ, I_АБ, эргэлт, тосны даралт", "Хамгаалалт: салааны (ТЭД) ба генераторын хэт гүйдлийн реле — маш урвуу шинж t = TMS·13.5/(I/I_s − 1)",
      "Газардлагын реле (2–100 мА), хий эргэлтийн реле (ΔU 3–80 В), ӨХК-ын хаалганы түгжээ"],
    theory: "<p><b>Асаалт.</b> Стартер-генератор цуваа ороомогтой мотороор ажиллахад гүйдэл I = (U<sub>0</sub> − c·n)/(R<sub>АБ</sub> + R<sub>СГ</sub>): эхэндээ 2–3 кА, эргэлт өсөх тусам эсрэг " +
      "ЦХХ-ээр буурна. Аккумуляторын дотоод эсэргүүцэл цэнэг багасахад өсөж, хүчдэл огцом унана — эргүүлэх эргэлт 90 эрг/мин хүрэхгүй бол дизель асахгүй. Асаах контакторыг зөвхөн тосны даралт " +
      "≥ 0.3 (РДМ) ба тослох хугацаа (РВ) дууссаны дараа залгадаг нь холхивчийг хуурай эргэлтээс хамгаална.</p>" +
      "<p><b>Цэнэглэлт.</b> Дизель асмагц стартер-генератор хүчдэл зохицуулагчтайгаар 75 В өгч, урвуу гүйдлийн реле (РОТ) генераторыг аккумулятортай холбоно: I<sub>цэн</sub> ≈ (75 − U<sub>0</sub>)/R.</p>" +
      "<p><b>Сонгомол хамгаалалт.</b> Урвуу хугацааны реле: t = TMS·13.5/(M − 1), M = I/I<sub>s</sub>. Салааны реле нь зөвхөн өөрийн ТЭД-ийн гүйдлийг, генераторын реле нийт гүйдлийг мэдэрнэ. " +
        "Шаардлага (сургалтын): асаалтын гүйдэлд (1100 А/салаа, 40 с) ажиллахгүй; салааны богино холболтод салааны реле генераторын релеэс Δt ≥ 0.3 с түрүүлнэ; шинийн богино холболтод " +
        "генераторын реле ≤ 1 с. Газардлагын реле: I = U/(R<sub>гэм</sub> + R<sub>реле</sub>) — хатуу газардлагад ажиллаж, чийгтэй тусгаарлагчид (R ≥ 150 кОм) ажиллахгүй. Хий эргэлтийн реле " +
        "моторуудын хүчдлийн зөрүүгээр (ΔU) ажиллана: дугуйн диаметрийн хэвийн зөрүүгээс их, хий эргэлтээс бага тохиргоо сонгоно.</p>",
    safety: "ӨХК-д зөвхөн дизель зогссон, генераторын өдөөлт тасарсан, газардуулах саваагаар хүчний хэлхээг газардуулсны дараа түгжээний түлхүүрээр орно. Түгжээг унтраах, хамгаалалтын " +
      "тохиргоог дур мэдэн өөрчлөхийг хориглоно. Аккумуляторын клеммд металл багаж хөндлөн тавихгүй — богино холболтын гүйдэл хэдэн мянган ампер.",
    steps: ["«Асаах хэлхээ»: АБ, УА, ТН-ийг дарааллаар залгаж «Пуск»-ийг дарж барь", "Контакторын хүснэгт ба гүйдлийн замыг ажиглаж эргүүлэх гүйдэл, хүчдлийн уналтыг бүртгэ",
      "Дизель асаж, Д1/Д2 тасарч байгааг (эсвэл юу саад болж байгааг) тогтоо", "Цэнэглэлтийг (РОТ, 75 В) шалгаж асаах хэлхээний шийдвэрээ гарга", "«Хамгаалалт»: тохиргоог сонгож 8 туршилтыг хийгээд дүгнэ"],
    params: [
      { k: "part", n: "Хэсэг", opts: [["start", "Асаах хэлхээ"], ["prot", "Хамгаалалтын реле"]], v: "start" },
      { k: "ab", n: "Аккумуляторын таслуур (АБ)", bool: true, v: false },
      { k: "ua", n: "Удирдлагын автомат (УА)", bool: true, v: false },
      { k: "tn", n: "Түлш дамжуулах насос (ТН)", bool: true, v: false },
      { k: "dg", n: "Шийдвэр: асаах хэлхээний төлөв", opts: EQF, v: "none" },
      { k: "is1", n: "Салааны реле I_s", u: "А", min: 800, max: 2000, step: 50, v: 1000 },
      { k: "tm1", n: "Салааны реле TMS", min: 0.05, max: 1, step: 0.05, v: 0.2 },
      { k: "is2", n: "Генераторын реле I_s", u: "А", min: 4000, max: 12000, step: 500, v: 6000 },
      { k: "tm2", n: "Генераторын реле TMS", min: 0.05, max: 1, step: 0.05, v: 0.5 },
      { k: "gs", n: "Газардлагын реле", opts: [[2, "2 мА"], [5, "5 мА"], [10, "10 мА"], [20, "20 мА"], [50, "50 мА"], [100, "100 мА"]], v: 2 },
      { k: "ss", n: "Хий эргэлтийн реле ΔU", opts: [[3, "3 В"], [5, "5 В"], [10, "10 В"], [20, "20 В"], [40, "40 В"], [80, "80 В"]], v: 40 },
      { k: "lock", n: "ӨХК-ын хаалганы түгжээ идэвхтэй", bool: true, v: true },
      { k: "ft", n: "Туршилт (гэмтэл)", opts: PT.map(([k, n], i) => [k, `${i + 1}. ${n}`]), v: "start" },
    ],
    actions: [{ k: "start", n: "Пуск (дарж барих)", icon: "play", hold: true, pri: true }, { k: "stop", n: "Дизель зогсоох", icon: "stop" }, { k: "dec", n: "Асаах хэлхээ: шийдвэр шалгах", icon: "check" },
      { k: "fire", n: "Туршилт хийх", icon: "zap" }, { k: "all", n: "Бүх 8 туршилт", icon: "bolt" }, { k: "chk", n: "Дүгнэлт", icon: "board" }, { k: "new", n: "Шинэ илчит тэрэг (seed)", icon: "shuffle" }],
    chart: { x: "t, с", y: "n/10 · U_АБ · I_АБ/50", type: "line", series: [{ n: "n/10" }, { n: "U_АБ" }, { n: "I_АБ/50" }] },
    cols: ["t, с / №", "Үйл явдал / туршилт", "Залгаатай / ажилласан", "U_АБ, В · I_АБ, А", "n / хугацаа, тайлбар", "Дүгнэлт"],
    view: { pos: [0, 10.6, 19.6], target: [0.1, 1.9, -0.6] },
    reset() { zFresh(); PR = {}; last = null; uiK = ""; flagsSet(null); X.clearRows(); X.result(null); chart(); ui(); I.tick(0); },
    onParam(k) {
      if (k === "part") { chart(); uiK = ""; ui(); X.step(P.part === "prot" ? 4 : 0); }
      if (["is1", "tm1", "is2", "tm2"].includes(k) && P.part === "prot") chart();
      if (k === "ab" || k === "ua" || k === "tn") X.step(0);
      if (k === "lock" && !P.lock) X.note("Түгжээг унтраах нь зөвхөн сургалтын туршилтад — бодит илчит тэрэгт хориотой!", true);
    },
    onAction(k, down) {
      if (k === "start") { Z.held = !!down; if (down && !P.ab) X.note("Аккумуляторын таслуур (АБ) салгаатай байна", true); else if (down && !P.ua) X.note("Удирдлагын автомат (УА) салгаатай", true); return; }
      if (k === "stop") { if (Z.fired) { Z.fired = false; Z.run = false; ev("Дизелийг зогсоов (ЭТ тасарсан)"); } return; }
      if (k === "dec") { const ok = P.dg === U.f; Z.ok = ok; X.step(3); const nm = EQF.find((q) => q[0] === U.f)[1];
        X.note(ok ? `Зөв: ${nm}` : `Буруу. Бодит төлөв: ${nm}`, !ok); X.row(["—", "Шийдвэр (асаах хэлхээ)", EQF.find((q) => q[0] === P.dg)[1], "",
          Z.started ? "дизель асаж байсан" : "дизель асаагүй", ok ? "✓" : "✗"]); return; }
      if (k === "fire") { const r = ptRun(oneOf(P.ft, PT.map((q) => q[0]), "start")); X.note(`${r.ok ? "✓" : "✗"} ${r.who}`, !r.ok); }
      else if (k === "all") { PT.forEach(([q]) => ptRun(q)); const n = PT.filter(([q]) => PR[q].ok).length; X.note(`Хамгаалалт: ${n}/8 туршилт тэнцлээ`, n < 8); }
      else if (k === "chk") summary();
      else if (k === "new") { seed = newSeed(); U = eqUnit(seed); I.reset(); X.note("Шинэ илчит тэрэг (seed): асаах хэлхээний төлөв, туршилтын утгууд шинэчлэгдлээ"); }
      if (k === "fire" || k === "all") { if (P.part !== "prot") { X.setParam("part", "prot"); I.onParam("part"); } X.step(4); chart(); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); let h = dt; while (h > 1e-9) { const d = Math.min(h, 0.01); h -= d; zStep(d); }
      const w = Z.n / 60 * TAU / 8; fw.rotation.x += w * dt; sg.rotation.x += w * 2.2 * dt; if (Z.k.КМН) mn.rotation.x += 25 * dt; if (Z.k.КТН) tn.rotation.x += 25 * dt;
      door.rotation.y = last === "door" && PR.door ? (PR.door.ok ? -0.15 : -1.1) : 0;
      EQK.forEach((k, i) => { const p = KX(i); iset(arm, i, p[0], p[1] + 0.18, p[2] + (Z.k[k] ? 0.32 : 0.2)); arm.setColorAt(i, X_ON[Z.k[k] ? 1 : 0]); }); iupd(arm);
      fl.set(0, (Z.Ic || 0) > 1 ? 6 : Z.k.РОТ ? -3 : 0, (Z.Ic || 0) > 1 ? "#fb923c" : "#4ade80"); fl.upd(dt);
      gU.set(Z.ub); gI.set(Z.ib); gN.set(Z.n); gP.set(Z.po);
      if (g8(dt)) scr.set((c, W, H) => (P.part === "prot" ? drawProt(c, W, H) : drawStart(c, W, H)));
      if (g4(dt)) { ui(); if (P.part !== "prot" && (Z.k.АБ || Z.n > 0)) { const t = rd(Z.t, 1); X.plot(0, t, rd(Z.n / 10, 2)); X.plot(1, t, rd(Z.ub, 2)); X.plot(2, t, rd(Z.ib / 50, 2)); } }
    },
    read() {
      if (P.part === "prot") { const r = last && PR[last]; return [["Хэсэг", "Хамгаалалтын реле"], ["Сүүлийн туршилт", last ? PT.find((q) => q[0] === last)[1] : "—"],
        ["Ажилласан хугацаа", r ? (r.t >= 0 ? nf(r.t, 2) + " с" : "∞ (ажиллаагүй)") : "—"],
        ["Үр дүн", r ? (r.ok ? "✓ шаардлага хангасан" : "✗ хангаагүй") : "—"], ["Тэнцсэн туршилт", `${PT.filter(([k]) => PR[k] && PR[k].ok).length}/${PT.length}`]]; }
      return [["Хэсэг", "Асаах хэлхээ"], ["U_АБ", nf(Z.ub, 1), "В"], ["I_АБ (+ зарцуулалт)", nf(Z.ib, 0), "А"], ["Эргэлт n", nf(Z.n, 0), "эрг/мин"], ["p тос / p түлш", `${nf(Z.po, 2)} / ${nf(Z.pf, 2)}`, "кгс/см²"],
        ["Залгаатай", EQK.filter((k) => Z.k[k]).join(" ") || "—"], ["Цэнэглэлт", Z.k.РОТ ? `${nf(Z.ich, 0)} А` : "—"],
          ["Дизель", Z.run ? "ажиллаж байна" : Z.fired ? "асаж байна" : Z.k.Д1 && Z.k.Д2 ? "эргүүлж байна" : "зогссон"]];
    },
    busy: () => Z.held || Z.n > 0 || Z.k.КМН,
    snap: () => ({ sd: seed, Z: JSON.parse(JSON.stringify(Z)), PR: JSON.parse(JSON.stringify(PR)), last }),
    load(s) {
      if (!s || typeof s !== "object") return; seed = Math.round(num(s.sd, 1, 4294967295, 1)) >>> 0; U = eqUnit(seed); zFresh(); const a = s.Z || {};
      for (const k of ["n", "pf", "po", "rv", "soc", "t", "ub", "ib", "ich", "Ic"]) Z[k] = num(a[k], -1e5, 1e9, Z[k] || 0);
      Z.cranks = Math.round(num(a.cranks, 0, 1e5, 0)); for (const k of ["fired", "run", "held", "seq", "started"]) Z[k] = !!a[k]; Z.ok = a.ok === true ? true : a.ok === false ? false : null;
      const kk = a.k || {}; EQK.forEach((k) => (Z.k[k] = !!kk[k]));
      PR = {}; const pr = s.PR || {}; PT.forEach(([k]) => { const r = pr[k]; if (r && typeof r === "object") PR[k] = { ok: !!r.ok, t: num(r.t, -1, 1e6, -1),
        fl: (Array.isArray(r.fl) ? r.fl : []).slice(0, 5).map((b) => !!b) }; });
      last = PT.some((q) => q[0] === s.last) && PR[s.last] ? s.last : null; flagsSet(last ? PR[last].fl : null); uiK = ""; chart(); ui();
    },
    dispose() {},
  };
  const X_ON = [X.col("#64748b"), X.col("#22c55e")];
  return I;
};

/* ======================= dgn — бортын оношилгоо: аяллын бүртгэл, тренд, алдааны код, шийдвэр ======================= */
const DGS = (() => { const a = [["tw", "T ус (дизелийн гаралт)", "°C"], ["to", "T тос", "°C"], ["po", "p тос", "кгс/см²"], ["pk", "p цэнэглэлт", "кгс/см²"], ["n", "n дизель", "эрг/мин"]];
  for (let i = 1; i <= 16; i++) a.push([`g${i}`, `T яндан хий, цилиндр ${i}`, "°C"]); for (let i = 1; i <= 6; i++) a.push([`i${i}`, `I ТЭД-${i}`, "А"]);
  for (let i = 1; i <= 6; i++) a.push([`m${i}`, `T ТЭД-${i} (тооцоо)`, "°C"]); a.push(["ri", "R тусгаарлагч", "МОм"], ["v", "Хурд", "км/ц"], ["lw", "Усны түвшин", "%"], ["ug", "U генератор", "В"]); return a; })();
const NS = DGS.length, SI = Object.fromEntries(DGS.map((d, i) => [d[0], i])), DGN = 361, DGDT = 20; // 361 бичлэг × 20 с = 120 мин
const DGF = [["none", "Гэмтэлгүй (хэвийн аялал)"], ["turbo", "Турбо цэнэглэгчийн гэмтэл"], ["inj", "Цацагчийн гэмтэл (нэг цилиндр)"], ["leak", "Хөргөлтийн ус алдагдал"], ["ted", "ТЭД хэт халах (хөргөлтийн агаар)"],
  ["gnd", "Хүчний хэлхээний газардлага"], ["sensor", "Мэдрэгчийн гэмтэл (тасарсан)"]];
const DGD = [["cont", "Үргэлжлүүлэх (депод мэдэгдэх)"], ["lim", "Чадлыг хязгаарлаж аяллыг дуусгаад депод шалгуулах"], ["stop", "Зогсоож дизелийг унтраах, тусламж дуудах"]];
const DGOK = { none: "cont", turbo: "lim", inj: "lim", leak: "stop", ted: "lim", gnd: "lim", sensor: "cont" };
const DGC = [["E101", "Усны температур өндөр", "T ус > 95 °C"], ["E102", "Тосны температур өндөр", "T тос > 88 °C"], ["E103", "Тосны даралт бага", "< 1.0 (n ≤ 600) / < 2.0 кгс/см²"],
  ["E104", "Цэнэглэлтийн даралт бага", "< 70 % хүлээгдэхээс (P > 500 кВт)"], ["E110", "Цилиндрүүдийн яндан хийн T зөрүү", "|T_i − дундаж| > 70 °C"], ["E111", "Яндан хийн T өндөр", "> 560 °C"],
  ["E120", "Усны түвшин бага", "< 50 %"], ["E201", "ТЭД-ийн гүйдлийн тэнцвэргүй байдал", "> 10 %"], ["E202", "ТЭД хэт халсан", "> 160 °C"], ["E301", "Тусгаарлагчийн эсэргүүцэл бага", "< 0.5 МОм"],
  ["E401", "Мэдрэгчийн дохио боломжгүй", "хүрээнээс гадуур эсвэл > 15 °C/20 с үсрэлт"]];
const dgP = (n) => 2250 * Math.pow(clamp((n - 350) / 650, 0, 1), 1.4);
const dgPk = (P) => 0.05 + 2.1 * Math.pow(P / 2250, 1.1);
function dgTrip(seed) {
  const r = rng(seed), L = new Float32Array(DGN * NS), fk = DGF[Math.min(6, Math.floor(r() * 7))][0];
  const F = { k: fk, t0: 30 + 45 * r(), c: 1 + r.i(16), m: 1 + r.i(6), s: r() < 0.5 ? "tw" : "to" };
  const seg = [[3 + 2 * r(), 0]], POS = [15, 12, 10, 8, 6, 15, 12, 0]; let tt = seg[0][0]; while (tt < 125) { const d = 6 + 16 * r(), k = POS[r.i(POS.length)]; seg.push([d, k]); tt += d; }
  const kAt = (tm) => { let a = 0; for (const [d, k] of seg) { a += d; if (tm < a) return k; } return 8; };
  const dg = Array.from({ length: 16 }, () => 12 * clamp(r.g(), -2, 2)), ei = Array.from({ length: 6 }, () => 0.012 * clamp(r.g(), -2, 2)), ted = Array(6).fill(30);
  let n = 350, v = 0, tw = 72, to = 70, lw = 85, pk = 0.05;
  for (let j = 0; j < DGN; j++) {
    const tm = j * DGDT / 60, k = kAt(tm), f = clamp((tm - F.t0) / 3, 0, 1), on = (x) => (F.k === x ? f : 0), o = j * NS, nT = 350 + 650 * k / 15;
    n += (nT - n) * 0.86; const P = k > 0 ? 2250 * Math.pow(k / 15, 1.4) : 0, x = P / 2250;
    v = Math.max(0, v + ((k > 0 ? 25 + 4.8 * k : Math.max(0, v - 6)) - v) * 0.065);
    const trip = on("gnd") > 0.5 && r() < 0.3; let ug = P > 0 && !trip ? clamp(150 + 6 * v, 150, 700) : 0, It = ug > 0 ? Math.min(5400, P * 930 / ug) : 0;
    if (on("leak") > 0) lw = Math.max(10, lw - 0.9 * DGDT / 60);
    tw += (74 + 8 * x + 3 * on("turbo") + (lw < 45 ? (45 - lw) * 1.1 : 0) - tw) * 0.064; to += (tw - 3 + 4 * x - to) * 0.049;
    pk += ((P > 0 ? dgPk(P) * (1 - 0.42 * on("turbo")) : 0.05) - pk) * 0.8;
    L[o + SI.n] = n + 3 * r.g(); L[o + SI.tw] = tw + 0.3 * r.g(); L[o + SI.to] = to + 0.3 * r.g(); L[o + SI.po] = 1.6 + 4.2 * (n - 350) / 650 - 0.03 * (to - 75) + 0.04 * r.g();
      L[o + SI.pk] = Math.max(0, pk + 0.02 * r.g());
    for (let i = 0; i < 16; i++) L[o + SI.g1 + i] = 150 + 330 * Math.pow(x, 0.8) + dg[i] + 85 * on("turbo") * x + (F.k === "inj" ? (i === F.c - 1 ? -150 * f * Math.min(1, x * 3) : 8 * f) : 0) + 4 * r.g();
    for (let i = 0; i < 6; i++) { const I = It / 6 * (1 + ei[i]); L[o + SI.i1 + i] = Math.max(0, I + 5 * clamp(r.g(), -2, 2) * (I > 0 ? 1 : 0)); const hf = F.k === "ted" && i === F.m - 1 ? f : 0;
      ted[i] += (Math.min(220, 35 + 150 * Math.pow(I / 750, 2) * (1 + 0.5 * hf) + 115 * hf) - ted[i]) * 0.022; L[o + SI.m1 + i] = ted[i] + 0.5 * r.g(); }
    L[o + SI.ri] = on("gnd") > 0 ? 0.06 + 0.12 * r() : 4.5 + 1.5 * Math.sin(tm / 20) + 0.15 * r.g(); L[o + SI.v] = v; L[o + SI.lw] = lw + 0.2 * r.g(); L[o + SI.ug] = ug;
    if (F.k === "sensor" && f > 0) L[o + SI[F.s]] = F.s === "tw" ? 150 : -50;
  }
  return { L, F };
}
// бичлэг j-ийн идэвхтэй кодууд: [[код, мэдрэгчийн индекс, утга], …]
function dgCodes(L, j) {
  const o = j * NS, g = (k) => L[o + SI[k]], out = [], n = g("n"), P = dgP(n);
  const bad = (k) => g(k) > 130 || g(k) < -45 || (j > 0 && Math.abs(g(k) - L[o - NS + SI[k]]) > 15);
  if (!bad("tw") && g("tw") > 95) out.push(["E101", SI.tw, g("tw")]); if (!bad("to") && g("to") > 88) out.push(["E102", SI.to, g("to")]);
  if (n > 300 && g("po") < (n <= 600 ? 1.0 : 2.0)) out.push(["E103", SI.po, g("po")]); if (P > 500 && g("pk") < 0.7 * dgPk(P)) out.push(["E104", SI.pk, g("pk")]);
  let m = 0, mx = -1e9, mi = 0, dv = 0, di = 0; for (let i = 0; i < 16; i++) { const t = L[o + SI.g1 + i]; m += t / 16; if (t > mx) { mx = t; mi = i; } }
  for (let i = 0; i < 16; i++) { const d = Math.abs(L[o + SI.g1 + i] - m); if (d > dv) { dv = d; di = i; } }
  if (P > 300 && dv > 70) out.push(["E110", SI.g1 + di, L[o + SI.g1 + di]]); if (mx > 560) out.push(["E111", SI.g1 + mi, mx]); if (g("lw") < 50) out.push(["E120", SI.lw, g("lw")]);
  let im = 0; for (let i = 0; i < 6; i++) im += L[o + SI.i1 + i] / 6; if (im > 400) { let w = 0, wi = 0; for (let i = 0; i < 6; i++) { const d = Math.abs(L[o + SI.i1 + i] - im) / im;
    if (d > w) { w = d; wi = i; } } if (w > 0.1) out.push(["E201", SI.i1 + wi, L[o + SI.i1 + wi]]); }
  let tm = -1e9, ti = 0; for (let i = 0; i < 6; i++) if (L[o + SI.m1 + i] > tm) { tm = L[o + SI.m1 + i]; ti = i; } if (tm > 160) out.push(["E202", SI.m1 + ti, tm]);
  if (g("ri") < 0.5) out.push(["E301", SI.ri, g("ri")]);
  for (const k of ["tw", "to"]) if (bad(k)) out.push(["E401", SI[k], g(k)]);
  return out;
}

M.dgn = (X) => {
  const P = X.p, PG = [["dsl", "Дизель"], ["cyl", "Цилиндр (яндан хий)"], ["ted", "ТЭД"], ["ins", "Тусгаарлагч, хурд, түвшин"], ["alm", "Алдааны жагсаалт"]];
  let seed = newSeed(), TR = dgTrip(seed), AL = null, S = null, rounds = [], dirty = true;
  const g6 = gate(6), g4 = gate(4);
  /* ---- 3D: секцийн диорам (дизель, 16 цилиндр, турбо, радиатор, 6 ТЭД, рам) + бүхээгийн дэлгэц ---- */
  X.add(X.box(15.8, 0.2, 6.8, "#3f4650", { m: 0.35, r: 0.6 }), 0, 0, 0);
  const AXD = [-7.1, -6.3, -5.5, -2.7, -1.9, -1.1]; [-6.3, -1.9].forEach((x) => X.add(X.box(2.6, 0.08, 2.0, "#1f2937", { m: 0.5 }), x, 0.72, 0));
  inst(X, new T.CylinderGeometry(0.3, 0.3, 0.1, 22), X.mat("#374151", { m: 0.75, r: 0.35 }), AXD.flatMap((x) => [[x, 0.5, 0.85, 1, 1, 1, Math.PI / 2], [x, 0.5, -0.85, 1, 1, 1, Math.PI / 2]]));
  inst(X, new T.CylinderGeometry(0.05, 0.05, 1.9, 8), X.mat("#9ca3af", { m: 0.8, r: 0.3 }), AXD.map((x) => [x, 0.5, 0, 1, 1, 1, Math.PI / 2]));
  const ted = inst(X, new T.CylinderGeometry(0.25, 0.25, 1.15, 20), own(X, "#ffffff", { m: 0.4, r: 0.45 }), AXD.map((x) => [x, 0.5, 0, 1, 1, 1, Math.PI / 2, 0, 0]), ["#16a34a"]);
  X.tag(ted, "Зүтгэх мотор (6): өнгө — ороомгийн тооцоолсон температур (ногоон хэвийн, улаан > 160 °C)");
  const frM = own(X, "#374151", { m: 0.4, r: 0.5, e: "#ef4444", ei: 0 }); X.add(X.box(7.6, 0.3, 2.9, frM), -4.1, 0.8, 0);
  X.tag(X.add(X.box(7.6, 2.7, 2.9, own(X, "#94a3b8", { op: 0.12, r: 0.3 })), -4.1, 1.1, 0), "Илчит тэрэгний секц (тунгалаг их бие): мэдрэгчүүд — дизель, турбо, радиатор, ТЭД, тусгаарлагч");
  X.tag(X.add(X.box(3.4, 1.0, 1.3, "#4b5563", { m: 0.45 }), -4.5, 1.1, 0), "Дизель (16 цилиндрт V): эргэлт, тосны даралт/температур, яндан хийн температур цилиндр бүрээр");
  const cyl = inst(X, new T.BoxGeometry(0.34, 0.3, 0.42), own(X, "#ffffff", { m: 0.5, r: 0.4 }), Array.from({ length: 16 }, (_, i) => [-5.95 + (i % 8) * 0.41, 2.12, i < 8 ? 0.34 : -0.34]), ["#16a34a"]);
  X.tag(cyl, "Цилиндрийн толгой (16): яндан хийн термопар — ногоон хэвийн, улаан — өндөр, цэнхэр — бага (цацагч ажиллахгүй)");
  const tb = X.add(new T.Mesh(new T.TorusGeometry(0.3, 0.13, 12, 26), own(X, "#9ca3af", { m: 0.7, r: 0.35 })), -6.75, 2.5, 0); tb.rotation.y = Math.PI / 2;
  X.tag(tb, "Турбо цэнэглэгч: цэнэглэлтийн даралтын мэдрэгч — хүлээгдэх утгаас 30 %-иар бага бол E104");
  X.add(X.box(0.9, 2.3, 2.5, "#64748b", { m: 0.4 }), -1.0, 1.1, 0); const tank = X.add(X.box(0.5, 1.0, 0.5, own(X, "#e2e8f0", { op: 0.3 })), -1.0, 3.45, 0.9);
  const wl = X.add(X.box(0.42, 0.96, 0.42, own(X, "#38bdf8", { r: 0.2, op: 0.85 })), -1.0, 3.47, 0.9); X.tag(tank, "Өргөтгөлийн сав (усны түвшний мэдрэгч) ба радиатор");
  const SP = [[-1.0, 2.2, 1.3, "tw"], [-4.0, 1.6, 0.7, "to"], [-3.4, 1.4, 0.7, "po"], [-6.75, 2.9, 0, "pk"], [-4.1, 1.0, 1.5, "ri"], [-6.3, 0.9, 1.25, "v"], [-1.0, 4.0, 0.9, "lw"], [-2.6, 1.0, 1.3, "ug"]];
  const sp = inst(X, new T.SphereGeometry(0.12, 14, 10), own(X, "#ffffff", { e: "#ffffff", ei: 0.2 }), SP.map((q) => [q[0], q[1], q[2]]), ["#22c55e"]);
  X.tag(sp, "Мэдрэгчийн цэгүүд: ногоон — хэвийн, улаан — алдааны код идэвхтэй, шар — мэдрэгчийн гэмтэл (E401)");
  const mon = X.add(new T.Group(), 3.9, 0.2, -0.6); mon.add(at(X.rbox(7.0, 4.6, 0.3, 0.1, "#0f172a", { r: 0.5 }), 0, 0.5, -0.2)); mon.add(at(X.box(0.5, 0.5, 0.4, "#334155"), 0, 0, -0.2));
  const scr = X.screen(6.6, 3.9, { px: 1024, bg: "#04122b" }); scr.mesh.position.set(0, 2.82, 0.0); mon.add(scr.mesh); X.tag(scr.mesh, "Бортын микропроцессорын системийн дэлгэц (бүхээг): хуудас, идэвхтэй код");
  PG.forEach(([k, n], i) => { const b = X.add(X.rbox(1.15, 0.28, 0.5, 0.05, "#1e293b", { r: 0.4 }), 3.9 - 2.6 + i * 1.3, 0.2, 0.3);
    X.tag(b, `Дэлгэцийн товч: ${n}`, () => { X.setParam("grp", k); I.onParam("grp"); }); });
  const strip = X.screen(6.6, 0.36, { px: 1024, bg: "#0f172a" }); strip.mesh.position.set(3.9, 0.66, 0.06); X.g.add(strip.mesh);
  X.label("Турбо", [-6.75, 3.15, 0]); X.label("Радиатор", [-1.0, 4.4, 0.0]); X.label("ТЭД", [-6.3, 0.15, 1.5]); X.label("Дизель, 16 цилиндр", [-4.5, 2.75, 0.9]); X.label("Бортын дэлгэц", [3.9, 5.2, -0.6]);
  const cG = X.col("#16a34a"), cR = X.col("#dc2626"), cB = X.col("#2563eb"), cY = X.col("#facc15");

  /* ---- бүртгэл, код, дэлгэц ---- */
  function alarms() {
    const A = {}; for (let j = 0; j < DGN; j++) for (const [c, s, v] of dgCodes(TR.L, j)) { const a = A[c] || (A[c] = { j, s, v, n: 0 }); a.n++; }
    AL = Object.entries(A).sort((a, b) => a[1].j - b[1].j);
  }
  const J = () => clamp(Math.round(S.pos * 60 / DGDT), 0, DGN - 1), val = (k, j = J()) => TR.L[j * NS + SI[k]];
  const mmss = (min) => `${String(Math.floor(min)).padStart(2, "0")}:${String(Math.floor((min % 1) * 60)).padStart(2, "0")}`;
  function fresh() { S = { pos: 0, play: false, done: false, codes: false, last: null }; alarms(); dirty = true; }
  function chart() {
    const g = oneOf(P.grp, PG.map((q) => q[0]), "dsl"), pts = (fn) => { const a = []; for (let j = 0; j < DGN; j += 3) a.push([rd(j * DGDT / 60, 2), rd(fn(j), 2)]); return a; },
      ln = [{ x: rd(S.pos, 2), n: "заагч", c: "#0f172a" }];
    if (g === "cyl") { const c = Math.round(num(P.dk, 1, 16, 1)); X.chartCfg({ x: "Хугацаа, мин", y: "T яндан хий, °C", type: "line", logy: false, xr: [0, 120], yr: null, lines: ln,
      series: [{ n: "дундаж", c: "#64748b" }, { n: "min", c: "#2563eb" }, { n: "max", c: "#dc2626" }, { n: `цилиндр ${c}`, c: "#f59e0b" }] });
      const at3 = (j, f) => { let r = f === "m" ? 0 : f === "lo" ? 1e9 : -1e9; for (let i = 0; i < 16; i++) { const t = TR.L[j * NS + SI.g1 + i];
        r = f === "m" ? r + t / 16 : f === "lo" ? Math.min(r, t) : Math.max(r, t); } return r; };
      X.plotSet(0, pts((j) => at3(j, "m"))); X.plotSet(1, pts((j) => at3(j, "lo"))); X.plotSet(2, pts((j) => at3(j, "hi"))); X.plotSet(3, pts((j) => TR.L[j * NS + SI.g1 + c - 1])); return; }
    if (g === "ted") { X.chartCfg({ x: "Хугацаа, мин", y: "T ТЭД (тооцоо), °C", type: "line", logy: false, xr: [0, 120], yr: null, lines: ln.concat([{ y: 160, n: "160 °C", c: "#dc2626" }]),
      series: [1, 2, 3, 4, 5, 6].map((i) => ({ n: `ТЭД-${i}` })) });
      for (let i = 0; i < 6; i++) X.plotSet(i, pts((j) => TR.L[j * NS + SI.m1 + i])); return; }
    if (g === "ins") { X.chartCfg({ x: "Хугацаа, мин", y: "R, МОм · түвшин/10, % · v/10", type: "line", logy: false, xr: [0, 120], yr: null,
      lines: ln.concat([{ y: 0.5, n: "0.5 МОм", c: "#dc2626" }]), series: [{ n: "R тусгаарлагч", c: "#7c3aed" }, { n: "Усны түвшин / 10", c: "#0891b2" }, { n: "Хурд / 10", c: "#16a34a" }] });
      X.plotSet(0, pts((j) => val("ri", j))); X.plotSet(1, pts((j) => val("lw", j) / 10)); X.plotSet(2, pts((j) => val("v", j) / 10)); return; }
    if (g === "alm") { X.chartCfg({ x: "Хугацаа, мин", y: "Идэвхтэй кодын тоо", type: "line", logy: false, xr: [0, 120], yr: [0, 5], lines: ln, series: [{ n: "кодын тоо", c: "#dc2626" }] });
      X.plotSet(0, pts((j) => dgCodes(TR.L, j).length)); return; }
    X.chartCfg({ x: "Хугацаа, мин", y: "T, °C · p тос ×10 · p цэнэглэлт ×20", type: "line", logy: false, xr: [0, 120], yr: null, lines: ln,
      series: [{ n: "T ус", c: "#2563eb" }, { n: "T тос", c: "#dc2626" }, { n: "p тос ×10", c: "#16a34a" }, { n: "p цэнэглэлт ×20", c: "#7c3aed" }] });
    X.plotSet(0, pts((j) => val("tw", j))); X.plotSet(1, pts((j) => val("to", j))); X.plotSet(2, pts((j) => val("po", j) * 10)); X.plotSet(3, pts((j) => val("pk", j) * 20));
  }
  function screen() {
    const j = J(), g = oneOf(P.grp, PG.map((q) => q[0]), "dsl"), cs = dgCodes(TR.L, j), n = val("n", j), k = Math.round(clamp((n - 350) / 650 * 15, 0, 15));
    scr.set((c, W, H) => {
      box2(c, 0, 0, W, 64, "#0b2a5b"); txt(c, `${mmss(S.pos)}   позиц ${k}   ${nf(val("v", j), 0)} км/ц   n ${nf(n, 0)}`, 20, 32, { f: FM(30), c: "#e0f2fe" });
      txt(c, PG.find((q) => q[0] === g)[1], W - 20, 32, { f: F(28, 800), c: "#fde68a", a: "right" });
      const tile = (x, y, w, nm, v, u, bad) => { box2(c, x, y, w, 110, bad ? "#450a0a" : "#0b1f3f", bad ? "#ef4444" : "#1e3a8a", 3); txt(c, nm, x + 14, y + 26, { f: F(22, 700), c: "#93c5fd" });
        txt(c, `${v} ${u}`, x + 14, y + 74, { f: FM(40), c: bad ? "#fca5a5" : "#7dffb2" }); };
      const bad = (code) => cs.some((q) => q[0] === code);
      if (g === "dsl") { tile(20, 84, 320, "T ус", nf(val("tw", j), 1), "°C", bad("E101")); tile(352, 84, 320, "T тос", nf(val("to", j), 1), "°C", bad("E102"));
        tile(684, 84, 320, "p тос", nf(val("po", j), 2), "кгс/см²", bad("E103"));
        tile(20, 206, 320, "p цэнэглэлт", nf(val("pk", j), 2), "кгс/см²", bad("E104")); tile(352, 206, 320, "n дизель", nf(n, 0), "эрг/мин", false);
          tile(684, 206, 320, "Усны түвшин", nf(val("lw", j), 0), "%", bad("E120")); }
      else if (g === "cyl") { let m = 0; for (let i = 0; i < 16; i++) m += TR.L[j * NS + SI.g1 + i] / 16; const y0 = 330, sc = 0.42;
        line2(c, [[20, y0 - m * sc], [W - 20, y0 - m * sc]], "#94a3b8", 2, [8, 6]);
        for (let i = 0; i < 16; i++) { const t = TR.L[j * NS + SI.g1 + i], x = 30 + i * 61, d = t - m; box2(c, x, y0 - Math.max(0, t) * sc, 46, Math.max(0, t) * sc,
          Math.abs(d) > 70 ? (d < 0 ? "#2563eb" : "#dc2626") : t > 560 ? "#dc2626" : "#16a34a"); txt(c, String(i + 1), x + 23, y0 + 18, { f: F(18, 800), c: "#cbd5e1", a: "center" }); }
        txt(c, `дундаж ${nf(m, 0)} °C`, W - 24, 90, { f: F(22, 700), c: "#cbd5e1", a: "right" }); }
      else if (g === "ted") for (let i = 0; i < 6; i++) { const I = TR.L[j * NS + SI.i1 + i], t = TR.L[j * NS + SI.m1 + i], x = 24 + i * 166;
        box2(c, x, 84, 150, 240, t > 160 ? "#450a0a" : "#0b1f3f", t > 160 ? "#ef4444" : "#1e3a8a", 3);
        txt(c, `ТЭД-${i + 1}`, x + 75, 110, { f: F(24, 800), c: "#93c5fd", a: "center" }); txt(c, `${nf(I, 0)} А`, x + 75, 170, { f: FM(32), c: "#7dffb2", a: "center" });
          txt(c, `${nf(t, 0)} °C`, x + 75, 240, { f: FM(32), c: t > 160 ? "#fca5a5" : "#fde68a", a: "center" }); }
      else if (g === "ins") { tile(20, 84, 490, "R тусгаарлагч", nf(val("ri", j), 2), "МОм", bad("E301")); tile(520, 84, 484, "U генератор", nf(val("ug", j), 0), "В", false);
        tile(20, 206, 490, "Хурд", nf(val("v", j), 0), "км/ц", false); tile(520, 206, 484, "Усны түвшин", nf(val("lw", j), 0), "%", bad("E120")); }
      else { txt(c, "Код   Анх илэрсэн   Тоо   Нэр", 24, 92, { f: FM(24), c: "#93c5fd" }); (AL || []).slice(0,
        7).forEach(([cd, a], i) => txt(c, `${cd}  ${mmss(a.j * DGDT / 60)}  ${String(a.n).padStart(4)}   ${DGC.find((q) => q[0] === cd)[1]}`.slice(0, 64), 24, 130 + i * 30,
        { f: FM(22), c: a.j <= j ? "#fca5a5" : "#475569" }));
        if (!AL || !AL.length) txt(c, "Алдааны код бүртгэгдээгүй", 24, 140, { f: F(26, 700), c: "#4ade80" }); }
      strip.set((c2, W2, H2) => PG.forEach(([k, n], i) => { const x = (i * 1.3 + 0.7) / 6.6 * W2; box2(c2, x - 84, 4, 168, H2 - 8, k === g ? "#1d4ed8" : "#1e293b");
        txt(c2, n.split(" ")[0].replace(",", ""), x, H2 / 2, { f: F(21, 800), c: k === g ? "#ffffff" : "#cbd5e1", a: "center" }); }));
      box2(c, 0, H - 52, W, 52, cs.length ? "#450a0a" : "#052e16"); txt(c, cs.length ? `ИДЭВХТЭЙ: ${[...new Set(cs.map((q) => q[0]))].join("  ")}` : "Идэвхтэй алдаа байхгүй", 20, H - 26,
        { f: FM(28), c: cs.length ? "#fecaca" : "#86efac" });
    });
  }
  function draw() {
    const j = J(), o = j * NS; let m = 0; for (let i = 0; i < 16; i++) m += TR.L[o + SI.g1 + i] / 16;
    for (let i = 0; i < 16; i++) { const d = TR.L[o + SI.g1 + i] - m; cyl.setColorAt(i, d > 70 || TR.L[o + SI.g1 + i] > 560 ? cR : d < -70 ? cB : cG); } iupd(cyl);
    for (let i = 0; i < 6; i++) ted.setColorAt(i, TR.L[o + SI.m1 + i] > 160 ? cR : cG); iupd(ted);
    const cs = dgCodes(TR.L, j); SP.forEach((q, i) => { const hit = cs.filter((c) => c[1] === SI[q[3]]); sp.setColorAt(i, hit.some((c) => c[0] === "E401") ? cY : hit.length ? cR : cG); }); iupd(sp);
    const pk = val("pk", j), pe = dgPk(dgP(val("n", j))); tb.material.color.copy(pe > 0.3 && pk < 0.7 * pe ? cR : cG); frM.emissiveIntensity = val("ri", j) < 0.5 ? 0.8 : 0;
    wl.scale.y = clamp(val("lw", j) / 100, 0.05, 1); wl.position.y = 3.47;
  }
  function refresh(ch) { dirty = false; screen(); draw(); if (ch) chart(); else X.chartCfg({ lines: [{ x: rd(S.pos, 2), n: "заагч",
    c: "#0f172a" }].concat(P.grp === "ted" ? [{ y: 160, n: "160 °C", c: "#dc2626" }] : P.grp === "ins" ? [{ y: 0.5, n: "0.5 МОм", c: "#dc2626" }] : []) }); }
  function codes() { if (S.codes) return X.note("Энэ аяллын алдааны кодын хүснэгт аль хэдийн гарсан"); S.codes = true; X.step(2); if (!AL.length) { X.row(["—", "—", "Алдааны код бүртгэгдээгүй", "—", "—", "—"]); return; }
    AL.forEach(([cd, a]) => { const d = DGC.find((q) => q[0] === cd); X.row([mmss(a.j * DGDT / 60), cd, d[1], DGS[a.s][1], `${nf(a.v, 2)} ${DGS[a.s][2]}`, `${d[2]} · ${a.n} удаа`]); }); }
  function decide() {
    if (S.done) return X.note("Энэ аялалд шийдвэр аль хэдийн илгээсэн — «Шинэ аялал»", true);
    const F0 = TR.F, dx = oneOf(P.dx, DGF.map((q) => q[0]), "none"), dc = oneOf(P.dc, DGD.map((q) => q[0]), "cont"), dk = Math.round(num(P.dk, 1, 16, 1));
    const need = F0.k === "inj" ? F0.c : F0.k === "ted" ? F0.m : 0, okX = dx === F0.k, okC = dc === DGOK[F0.k], okK = !need || (okX && dk === need);
    const sc = (okX ? 60 : 0) + (okC ? 25 : 0) + (okK ? 15 : 0); S.done = true; X.step(3);
    rounds.push({ f: F0.k, dx, dc, dk, sc, cd: S.codes }); if (rounds.length > 10) rounds.shift();
    const nm = (L0, k) => L0.find((q) => q[0] === k)[1], comp = need ? ` (${F0.k === "inj" ? "цилиндр" : "ТЭД"} №${need})` : F0.k === "sensor" ? ` (${F0.s === "tw" ? "усны" : "тосны"} температурын мэдрэгч)` : "";
    X.row([`#${rounds.length}`, "Шийдвэр", `${nm(DGF, dx)}${need ? ` №${dk}` : ""} · ${nm(DGD, dc)}`, `бодит: ${nm(DGF, F0.k)}${comp}`, F0.k === "none" ? "—" : `эхэлсэн ≈ ${mmss(F0.t0)}`, `${sc}/100`]);
    X.note(okX && okC ? `Зөв: ${nm(DGF, F0.k)}${comp} — ${nm(DGD, DGOK[F0.k])}` : `Бодит: ${nm(DGF, F0.k)}${comp}; зөв шийдвэр — ${nm(DGD, DGOK[F0.k])}`, !(okX && okC));
  }
  function summary() {
    const n = rounds.length, avg = n ? Math.round(rounds.reduce((p, q) => p + q.sc, 0) / n) : 0, cdOk = S.codes || rounds.some((r) => r.cd), sc = Math.round(0.85 * avg + (cdOk ? 15 : 0)); X.step(4);
    X.result(`<b>Техникийн оношилгоо — ${sc}/100</b><ul><li>${cdOk ? "✓" : "✗"} Алдааны кодын бүртгэлийг уншиж хүснэгтэд гаргасан (15)</li><li>${n ? "✓" : "✗"} Оношилсон аялал: ${n}, ` +
      `дундаж ${avg}/100 (85 %-ийн жинтэй)</li></ul>` +
      (n ? `<ul>${rounds.map((r, i) => `<li>#${i + 1}: ${esc(DGF.find((q) => q[0] === r.f)[1])} → ${r.sc}/100</li>`).join("")}</ul>` : "") +
      "Мэдрэгчийн гэмтэл ба жинхэнэ гэмтлийг ялгах: физик боломжгүй утга эсвэл огцом үсрэлт (E401) гарч, холбоотой мэдрэгчүүд (тос ↔ ус, ачаалал) өөрчлөгдөөгүй бол мэдрэгч гэмтсэн. Босго, кодууд — сургалтын.");
  }
  const I = {
    title: "Илчит тэрэгний техникийн оношилгоо: бортын систем, тренд, алдааны код",
    goal: "Илчит тэрэгний <b>бортын микропроцессорын системийн</b> 37 мэдрэгчийн (ус, тос, цилиндр бүрийн яндан хий, тосны ба цэнэглэлтийн даралт, ТЭД-ийн гүйдэл ба температур, тусгаарлагч, " +
      "хурд, усны түвшин) <b>аяллын бүртгэлийг</b> тренд ба бүхээгийн дэлгэцээр шинжилж, <b>алдааны кодын хүснэгтээр</b> (код, нэр, босго) гэмтлийг тогтоох: турбо, цацагч, ус алдагдал, ТЭД хэт " +
      "халалт, газардлага — <b>мэдрэгчийн гэмтлийг жинхэнэ гэмтлээс ялгаж</b>, шийдвэр (үргэлжлүүлэх / хязгаарлах / зогсох) гаргах.",
    kit: ["Бортын микропроцессорын систем: 37 мэдрэгч, 20 с тутмын бичлэг, 120 мин аялал (seed)", "Бүхээгийн дэлгэц: Дизель · Цилиндр · ТЭД · Тусгаарлагч · Алдааны жагсаалт",
      "Алдааны кодын хүснэгт: E101–E401 (босго — сургалтын)", "Чадлын профиль: хянагчийн позиц 0–15, 2ТЭ116 төрлийн секц 2250 кВт"],
    theory: "<p><b>Оношлох зарчим.</b> Нэг мэдрэгчийн утга биш, <b>хамааралтай мэдрэгчдийн уялдааг</b> шалгана: ачаалал (позиц, n) ↑ → яндан хийн T, цэнэглэлтийн даралт p<sub>k</sub>, ТЭД-ийн " +
      "гүйдэл ↑. Хүлээгдэх p<sub>k</sub>(P)-ээс 30 % бага, бүх цилиндрийн яндан хийн T өндөр бол турбо (агаар хүрэлцэхгүй). Нэг цилиндрийн T бусдаас 70 °C-аас их бага бол тэр цилиндрийн " +
      "цацагч. Усны түвшин аажим буурч, дараа нь T ус өсвөл алдагдал. Нэг ТЭД-ийн температур гүйдэл ижил байхад илүү өсвөл хөргөлтийн агаар (сэнс, суваг). Тусгаарлагчийн эсэргүүцэл огцом буурч " +
      "ачаалал тасалдвал газардлага.</p>" +
      "<p><b>Мэдрэгчийн гэмтэл.</b> Тасарсан/богино холбогдсон мэдрэгч физик боломжгүй утга (−50 эсвэл 150 °C) эсвэл боломжгүй хурдтай өөрчлөлт (&gt; 15 °C/20 с) өгнө (E401); тосны ба усны " +
        "температур бие биенээ дагадаг тул нэг нь л «үсэрвэл» мэдрэгч гэмтсэн. Энэ үед хөдөлгөөнийг үргэлжлүүлж, депод мэдэгдэнэ.</p>" +
      "<p><b>Шийдвэр.</b> Турбо, цацагч, ТЭД, газардлага — чадлыг хязгаарлаж (гэмтэлтэй ТЭД-ийг салгаж) аяллыг дуусгаад депод шалгуулна; ус алдагдаж түвшин эгзэгтэй буурвал дизелийг хэт " +
        "халахаас өмнө зогсооно. Бүх босго — сургалтын.</p>",
    safety: "Бортын системийн анхааруулгыг үл тоомсорлохгүй; гэмтлийн кодыг устгах (reset) нь гэмтлийг арилгахгүй. Хамгаалалтын тохиргоог унтраахыг хориглоно. Хөдөлгөөний үед дэлгэцийн хуудас " +
      "солихдоо замын нөхцөлөөс анхаарал сарниулахгүй — зогсоолд эсвэл туслахаар шалгуулна.",
    steps: ["Дэлгэцийн хуудсуудыг (Дизель, Цилиндр, ТЭД, Тусгаарлагч) үзэж аяллын бүртгэлийг тоглуул", "Трендээс хэвийн бус өөрчлөлт эхэлсэн мөчийг ол (заагчийг хөдөлгө)",
      "«Алдааны код унших» — код, анх илэрсэн хугацаа, мэдрэгч, утга, босгыг хүснэгтэд гарга", "Гэмтэл (цилиндр/ТЭД №) ба шийдвэрийг сонгож илгээ", "Хэд хэдэн аялал (seed) оношилж дүгнэлт гарга"],
    params: [
      { k: "grp", n: "Дэлгэцийн хуудас / тренд", opts: PG, v: "dsl" },
      { k: "pos", n: "Бүртгэлийн заагч (хугацаа)", u: "мин", min: 0, max: 120, step: 1, v: 0 },
      { k: "dk", n: "Цилиндр / ТЭД №", min: 1, max: 16, step: 1, v: 1 },
      { k: "dx", n: "Онош", opts: DGF, v: "none" },
      { k: "dc", n: "Шийдвэр", opts: DGD, v: "cont" },
    ],
    actions: [{ k: "play", n: "Бүртгэл тоглуулах / зогсоох", icon: "play", pri: true }, { k: "codes", n: "Алдааны код унших", icon: "search" }, { k: "dec", n: "Шийдвэр илгээх", icon: "check" },
      { k: "new", n: "Шинэ аялал (seed)", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "board" }],
    chart: { x: "Хугацаа, мин", y: "Утга", type: "line", series: [{ n: "T ус" }, { n: "T тос" }, { n: "p тос ×10" }, { n: "p цэнэглэлт ×20" }] },
    cols: ["Хугацаа", "Код", "Нэр / онош", "Мэдрэгч / бодит", "Утга / эхэлсэн", "Босго / оноо"],
    view: { pos: [-1.0, 9.6, 19.4], target: [-0.6, 1.9, -0.3] },
    reset() { fresh(); X.clearRows(); X.result(null); refresh(true); },
    onParam(k) {
      if (k === "pos") { S.pos = num(P.pos, 0, 120, 0); S.play = false; X.step(1); refresh(false); }
      else if (k === "grp" || k === "dk") { if (k === "grp") X.step(0); refresh(true); }
    },
    onAction(k) {
      if (k === "play") { S.play = !S.play; if (S.play && S.pos >= 119.9) S.pos = 0; X.step(0); }
      else if (k === "codes") codes(); else if (k === "dec") decide(); else if (k === "chk") summary();
      else if (k === "new") { seed = newSeed(); TR = dgTrip(seed); fresh(); X.setParam("pos", 0); refresh(true); X.note("Шинэ аялал: бүртгэл ачаалагдлаа (seed)"); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (S.play) { S.pos = Math.min(120, S.pos + dt * 4); if (S.pos >= 120) S.play = false; dirty = true; }
      if (g4(dt) && S.play) X.setParam("pos", Math.round(S.pos));
      if (dirty && g6(dt)) refresh(false);
    },
    read() {
      const j = J(), cs = [...new Set(dgCodes(TR.L, j).map((q) => q[0]))]; let m = 0, lo = 1e9, hi = -1e9; for (let i = 0; i < 16; i++) { const t = TR.L[j * NS + SI.g1 + i]; m += t / 16;
        lo = Math.min(lo, t); hi = Math.max(hi, t); }
      let im = 0; for (let i = 0; i < 6; i++) im += TR.L[j * NS + SI.i1 + i] / 6;
      return [["Аялал", `#${rounds.length + (S.done ? 0 : 1)}${S.play ? " · тоглож байна" : ""}`], ["Хугацаа", mmss(S.pos)], ["n / хурд", `${nf(val("n", j), 0)} эрг/мин · ${nf(val("v", j), 0)} км/ц`],
        ["T ус / T тос", `${nf(val("tw", j), 1)} / ${nf(val("to", j), 1)}`, "°C"], ["p тос / p цэнэглэлт", `${nf(val("po", j), 2)} / ${nf(val("pk", j), 2)}`, "кгс/см²"],
        ["T яндан: дундаж (min–max)", `${nf(m, 0)} (${nf(lo, 0)}–${nf(hi, 0)})`, "°C"], ["I ТЭД дундаж", nf(im, 0), "А"], ["R тусгаарлагч", nf(val("ri", j), 2), "МОм"],
        ["Идэвхтэй код", cs.join(" ") || "—"], ["Шийдвэр", S.done ? "илгээсэн" : "—"]];
    },
    busy: () => S.play,
    snap: () => ({ sd: seed, S: { ...S }, R: rounds.map((r) => ({ ...r })) }),
    load(s) {
      if (!s || typeof s !== "object") return; const ns = Math.round(num(s.sd, 1, 4294967295, 1)) >>> 0; if (ns !== seed) { seed = ns; TR = dgTrip(seed); } fresh(); const a = s.S || {};
      S.pos = num(a.pos, 0, 120, 0); S.play = !!a.play; S.done = !!a.done; S.codes = !!a.codes;
      const fk = DGF.map((q) => q[0]), dk = DGD.map((q) => q[0]);
      rounds = (Array.isArray(s.R) ? s.R : []).slice(0, 10).filter((r) => r && typeof r === "object").map((r) => ({ f: oneOf(r.f, fk, "none"), dx: oneOf(r.dx, fk, "none"),
        dc: oneOf(r.dc, dk, "cont"), dk: Math.round(num(r.dk, 1, 16, 1)), sc: Math.round(num(r.sc, 0, 100, 0)), cd: !!r.cd }));
      refresh(true);
    },
    dispose() {},
  };
  return I;
};

L.sim("ilx", (X, mode, sub) => (M[mode] || M.lube)(X, sub));
})();
