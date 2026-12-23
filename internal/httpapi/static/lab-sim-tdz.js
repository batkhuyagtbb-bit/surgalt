/* surgalt.mn — лабораторийн хөдөлгүүр «tdz»: вагон, илчит тэрэгний хөдөлгөөний динамик 5–8 (ангилал «traindyn»; их сургуулийн «Галт тэрэгний
   динамик», «Вагоны динамик ба бат бэх», «Зүтгэлтийн онол» хөтөлбөрийн түвшин; 1520 мм цариг). Тоон өгөгдөл, норм бүр — СУРГАЛТЫН УТГА
   (2ТЭ116, 12-132 хагас вагон, 18-100 тэрэг, купе вагоны жишээгээр; албан ёсны норм биш).
   cons — бүрэлдэхүүний дагуу динамик: илчит тэрэг (2 секц) + N = 10–70 вагоны масс–пүрш гинж; холбогчийн чөлөөт завсар ±δ, шингээгч аппаратын
          шугаман бус хатуулаг ба гистерезис (ачаалах/суллах салаа), хатуу тулгуур; хөдлөх (завсар сунах цохилт) ба тоормослох (тоормосны долгион w,
          цилиндр дүүргэх хугацаа t_ц) үеийн холбогчийн хүч S_i(t), бүрэлдэхүүний дагуух хамгийн их утгын муруй; хоосон вагоны байрлалын нөлөө
   enr  — түлш, эрчим хүч: дизель-генераторын стенд (усан реостат, түлшний хэмжүүрийн сав + секундомер) → позиц бүрийн P_e, B, g_e; түлшний
          зураглал g_e(n, P) ба позицийн шугам; Виллансын шугам; тэнцвэрийн хурдны горимд 10⁴ т·км брутто-д ногдох түлш e(v; Q, i), секц
          унтраах горим → оновчтой хурд; сул зогсолтыг автоматаар унтраах хэмнэлт (агаарын температураас)
   vib  — чичиргээ, доргилт: 4 чөлөөт хэмжээст босоо загвар (их бие z, φ; 2 тэрэг), замын санамсаргүй тэгш бус байдал (спектрээс, seed) ба
          25 м-ийн заадлын суулт → z̈(t), FFT → Sperling-ийн W (0.5 Гц-ийн зурвасаар), босоо динамик коэффициент k_д, хурдаар резонанс
   crv  — муруй зам: a_нп = v²/R − g·h/s, дугуйн босоо ачааллын дахин хуваарилалт (их биеийн хазайлт, салхи), үрэлтийн төвийн аргаар (creep
          ханалттай) тэргэнцрийн довтлох өнцөг α ба гребений хүч Y, замын хөндлөн шилжилтийн ΣY, шилжилтийн муруйн урт (f, ψ, i_h) → v_доп
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм (том биетийг масштабтай диорамаар). Кадр бүрд геометр, материал үүсгэхгүй; давтагдах
   биет — InstancedMesh; санамсаргүй тоо — зөвхөн seed-тэй mulberry32 (snap-д хадгална); канвас ≤ 10 Гц; хурдан динамикт тогтмол дэд алхам. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, GR = 9.81, D2R = Math.PI / 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const num = (v, a, b, d) => clamp(fin(+v, d), a, b);
const oneOf = (v, list, d) => list.includes(v) ? v : d;
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return (v < 0 && +a.toFixed(d ?? 2) !== 0 ? "−" : "") + a.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const grp = (v) => Number.isFinite(v) ? (v < 0 ? "−" : "") + String(Math.round(Math.abs(v))).replace(/\B(?=(\d{3})+(?!\d))/g, " ") : "—";
const rnd = (v, k) => { const f = 10 ** k; return Math.round(fin(v) * f) / f; };
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const isLow = () => (typeof innerWidth === "number" && innerWidth < 760) || (navigator.deviceMemory || 8) < 4;
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
const ok = (b) => b ? "✓" : "✗";
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  return f;
}
let seedN = 0;
const newSeed = () => ((Date.now() + 7919 * ++seedN) * 2654435761 >>> 0) || 1;
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0 });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; return m;
};
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
// x / z тэнхлэгийн дагуух цилиндр (төв нь байрлал дээр)
const cylX = (X, r, len, c, o = {}) => { const m = X.cyl(r, r, len, c, o); m.geometry.translate(0, -len / 2, 0); m.rotation.z = Math.PI / 2; return m; };
const cylZ = (X, r, len, c, o = {}) => { const m = X.cyl(r, r, len, c, o); m.geometry.translate(0, -len / 2, 0); m.rotation.x = Math.PI / 2; return m; };

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function line(c, x1, y1, x2, y2, col, w = 2, dash) { c.strokeStyle = col; c.lineWidth = w; c.setLineDash(dash || []); c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.setLineDash([]); }
function arr2(c, x1, y1, x2, y2, col, w = 5) {
  line(c, x1, y1, x2, y2, col, w); const an = Math.atan2(y2 - y1, x2 - x1), hl = 8 + w * 2.2; c.fillStyle = col; c.beginPath(); c.moveTo(x2, y2);
  c.lineTo(x2 - hl * Math.cos(an - 0.42), y2 - hl * Math.sin(an - 0.42)); c.lineTo(x2 - hl * Math.cos(an + 0.42), y2 - hl * Math.sin(an + 0.42)); c.closePath(); c.fill();
}

/* ---------- 3D туслах ---------- */
const _m4 = T ? new T.Matrix4() : null, _v = T ? new T.Vector3() : null, _q = T ? new T.Quaternion() : null, _s = T ? new T.Vector3() : null, _e = T ? new T.Euler() : null;
const UPV = T ? new T.Vector3(0, 1, 0) : null;
function imesh(X, geo, mt, n, parent, col) {
  const m = new T.InstancedMesh(geo, mt, Math.max(1, n)); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; (parent || X.g).add(m);
  for (let i = 0; i < Math.max(1, n); i++) hide(m, i); if (col) { const c = X.col(col); for (let i = 0; i < Math.max(1, n); i++) m.setColorAt(i, c); } return m;
}
function put(im, i, x, y, z, sx = 1, sy = 1, sz = 1, ry = 0) { _q.setFromAxisAngle(UPV, ry); _m4.compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz)); im.setMatrixAt(i, _m4); }
// put3 — эргэлт R_y(ry)·R_z(rz)·R_x(rx): зам дагуух хэрчмийг ry-ээр эргүүлж, өөрийн тэнхлэгээрээ (x) rx-ээр хазайлгана
function put3(im, i, x, y, z, sx, sy, sz, rx, ry, rz) { _e.set(rx, ry, rz, "YZX"); _q.setFromEuler(_e); _m4.compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz)); im.setMatrixAt(i, _m4); }
function hide(im, i) { _m4.makeScale(0, 0, 0); im.setMatrixAt(i, _m4); }
const U = (im) => { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; };
const boxG = (w, h, d, x = 0, y = 0, z = 0) => { const g = new T.BoxGeometry(w, h, d); g.translate(x, y + h / 2, z); return g; };
const cylG = (r, h, x = 0, y = 0, z = 0, seg = 12, r2) => { const g = new T.CylinderGeometry(r, r2 ?? r, h, seg); g.translate(x, y + h / 2, z); return g; };
// хөлтэй дэлгэц (X.screen): {g, scr}
function stand(X, w, h, y0, o = {}) {
  const g = new T.Group(), scr = X.screen(w, h, { px: o.px || 1024, bg: o.bg || "#0b1220" });
  const back = X.rbox(w + 0.16, h + 0.16, 0.08, 0.03, "#1f2937", { r: 0.5 }); back.position.set(0, y0 - 0.08, -0.05); g.add(back);
  scr.mesh.position.set(0, y0 + h / 2, 0); g.add(scr.mesh);
  if (y0 > 0.05) { [-1, 1].forEach((s) => { const leg = X.cyl(0.05, 0.06, y0, "#475569", { m: 0.5 }); leg.position.set(s * w * 0.38, 0, -0.06); g.add(leg); }); }
  return { g, scr };
}
// хүчний сум: гол + үзүүр; set(x,y,z, dx,dy,dz, урт) — эцэг объектын координатаар (геометр нэг удаа)
function arrow(X, hex, r = 0.025, parent) {
  const g = new T.Group(), m = own(X, hex, { e: hex, ei: 0.45, r: 0.4 });
  const sh = new T.Mesh(cylG(r, 1), m), hd = new T.Mesh(new T.ConeGeometry(r * 2.6, 1, 14), m); g.add(sh, hd); (parent || X.g).add(g);
  return { g, set(x, y, z, dx, dy, dz, len) {
    const l = Math.max(1e-3, len); g.position.set(x, y, z); _v.set(dx, dy, dz); if (_v.lengthSq() < 1e-9) _v.set(0, 1, 0); _v.normalize(); g.quaternion.setFromUnitVectors(UPV, _v);
    const hl = Math.min(l * 0.4, r * 7); sh.scale.set(1, Math.max(1e-3, l - hl), 1); hd.scale.set(1, hl, 1); hd.position.y = l - hl / 2; g.visible = len > 1e-3; } };
}
// бөөмсийн систем (ShaderMaterial, GLSL ES 1.0): нэг draw call, бөөм бүр өөрийн өнгө, тунгалаг, хэмжээтэй
function ptsys(X, n, o = {}) {
  const geo = new T.BufferGeometry(), pos = new Float32Array(n * 3), pc = new Float32Array(n * 3), al = new Float32Array(n), sz = new Float32Array(n);
  geo.setAttribute("position", new T.BufferAttribute(pos, 3)); geo.setAttribute("pcol", new T.BufferAttribute(pc, 3)); geo.setAttribute("alpha", new T.BufferAttribute(al, 1)); geo.setAttribute("psize",
    new T.BufferAttribute(sz, 1));
  const m = new T.ShaderMaterial({ uniforms: { uS: { value: o.scale || 700 } }, transparent: true, depthWrite: false, blending: T.NormalBlending,
    vertexShader: "attribute vec3 pcol; attribute float alpha; attribute float psize; uniform float uS; varying vec3 vC; varying float vA; void main(){ vC = pcol; vA = alpha; vec4 mv = modelViewMatrix * " +
      "vec4(position, 1.0); gl_PointSize = clamp(psize * uS / max(0.2, -mv.z), 1.0, 96.0); gl_Position = projectionMatrix * mv; }",
    fragmentShader: "varying vec3 vC; varying float vA; void main(){ vec2 d = gl_PointCoord - 0.5; float r = dot(d, d) * 4.0; if (r > 1.0) discard; gl_FragColor = vec4(vC, vA * (1.0 - r)); }" });
  const p = new T.Points(geo, m); p.frustumCulled = false; p.renderOrder = 6; X.g.add(p);
  return { p, pos, pc, al, sz, n, upd() { for (const k of ["position", "pcol", "alpha", "psize"]) geo.attributes[k].needsUpdate = true; } };
}
const hex3 = (h) => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
// өнгө холих (X.col-оос гаргасан өнгөнүүдийн хооронд) — out-д бичнэ
const mix = (out, a, b, t) => out.copy(a).lerp(b, clamp(t, 0, 1));

const M = {};

/* ======================= cons — бүрэлдэхүүний дагуух динамик: холбогчийн хүч ======================= */
// Шингээгч аппарат (нэг холболтод 2 аппарат цуваа): dmax — нийт явалт (м), F — явалтын төгсгөлийн статик хүч (Н), a — шугаман хэсгийн хувь,
// phi — гистерезис (ачаалахад F·(1+φ), суллахад F·(1−φ)); хатуу тулгуур 150 МН/м — бүгд сургалтын утга
const DGT = {
  fr: { n: "Пүрш-үрэлтийн (Ш-1-ТМ төрлийн)", sh: "пүрш-үрэлт", dmax: 0.14, F: 2.0e6, a: 0.25, phi: 0.6 },
  el: { n: "Эластомер (уян полимер)", sh: "эластомер", dmax: 0.18, F: 2.0e6, a: 0.5, phi: 0.7 },
  sp: { n: "Зөвхөн пүрштэй (үрэлтгүй, хуучин)", sh: "пүрш", dmax: 0.10, F: 1.2e6, a: 0.3, phi: 0.15 },
};
const CLIM = { ten: 1.0, cL: 2.5, cE: 1.0 }; // МН: суналт, шахалт (ачаатай / хоосон вагон) — сургалтын
const POSN = { head: "толгойд", tail: "сүүлд", mid: "дунд хэсэгт", mix: "холимог" };
function cpl(e, de, D, gp) {
  const ae = e < 0 ? -e : e; if (ae <= gp) return 0;
  const sg = e > 0 ? 1 : -1, d = ae - gp, xx = d / D.dmax;
  const Fs = xx <= 1 ? D.F * (D.a * xx + (1 - D.a) * xx * xx * xx) : D.F + 1.5e8 * (d - D.dmax);
  const f = Fs * (1 + D.phi * Math.tanh(sg * de / 0.1)) + 4e4 * sg * de;
  return f > 0 ? sg * f : 0;
}
const phiK = (v) => 0.36 * (v + 150) / (2 * v + 150); // композит колодкийн тооцоот үрэлт (v, км/ц)

M.cons = (X) => {
  const P = X.p, H = 0.001, ZR = 1.35, Z0 = -1.85, XR = 7, RB = ZR / 2, ROW = 2 * XR, CYC = ROW + Math.PI * RB, G0 = 0.05, EXG = 7;
  const LOC = { m: 138e3, len: 18.15, K: 66 }, WLEN = 13.92;
  let seed = newSeed(), R = null, sc = null, runs = [], last = null, ks = 0.06, Stot = 10, dist0 = 0;

  /* ---- бүрэлдэхүүн ---- */
  function build() {
    const N = Math.round(num(P.n, 10, 70, 50)), n = N + 2, r = rng(seed), ne = Math.round(N * num(P.emp, 0, 60, 0) / 100), pos = oneOf(P.pos, Object.keys(POSN), "head");
    const emp = new Uint8Array(n);
    if (pos === "head") for (let i = 0; i < ne; i++) emp[2 + i] = 1;
    else if (pos === "tail") for (let i = 0; i < ne; i++) emp[n - 1 - i] = 1;
    else if (pos === "mid") { const i0 = 2 + Math.floor((N - ne) / 2); for (let i = 0; i < ne; i++) emp[i0 + i] = 1; }
    else { let c = 0, g = 0; while (c < ne && g++ < 9999) { const j = 2 + Math.floor(r() * N); if (!emp[j]) { emp[j] = 1; c++; } } }
    const m = new Float64Array(n), len = new Float64Array(n), K = new Float64Array(n), q0 = new Float64Array(n), dist = new Float64Array(n), L0 = new Float64Array(n - 1);
    const tcf = new Float64Array(n), tdl = new Float64Array(n);
    let s = 0;
    for (let i = 0; i < n; i++) {
      const lc = i < 2; m[i] = lc ? LOC.m : emp[i] ? 23e3 : 93e3; len[i] = lc ? LOC.len : WLEN; K[i] = (lc ? LOC.K : emp[i] ? 14 : 28) * GR * 1000;
      q0[i] = m[i] / 1000 / (lc ? 6 : 4); dist[i] = s + len[i] / 2; s += len[i];
      tcf[i] = clamp(1 + 0.08 * r.g(), 0.8, 1.2); tdl[i] = lc ? 0 : 0.12 * Math.abs(r.g());
    }
    for (let i = 0; i < n - 1; i++) L0[i] = (len[i] + len[i + 1]) / 2;
    R = { N, n, ne, emp, m, len, K, q0, dist, L0, tcf, tdl, Ltr: s, x: new Float64Array(n), v: new Float64Array(n), S: new Float64Array(n - 1),
      smax: new Float64Array(n - 1), smin: new Float64Array(n - 1), aT: 0, tTail: -1 };
    ks = Math.min(0.09, (4 * ROW + 3 * Math.PI * RB - 0.6 - (n - 1) * G0) / s); Stot = s * ks + (n - 1) * G0;
    layout(); setInit(0);
  }
  function setInit(v0) {
    const { n, x, v, dist } = R, gp = num(P.gap, 0, 25, 12) / 1000, e0 = P.init === "str" ? gp : P.init === "bunch" ? -gp : 0;
    for (let i = 0; i < n; i++) { x[i] = -dist[i] - i * e0; v[i] = v0; }
    R.smax.fill(0); R.smin.fill(0); R.aT = 0; R.tTail = -1; dist0 = 0; quant(); calcS();
  }
  // төлвийг тогтмол нарийвчлалд буулгана (snap ↔ load тэнцүү байх)
  function quant() { const { n, x, v, L0 } = R; const ex = new Float64Array(n - 1); for (let i = 0; i < n - 1; i++) ex[i] = rnd(x[i] - x[i + 1] - L0[i], 5);
    x[0] = rnd(x[0], 3); for (let i = 0; i < n - 1; i++) x[i + 1] = x[i] - L0[i] - ex[i]; for (let i = 0; i < n; i++) v[i] = rnd(v[i], 4);
    for (let i = 0; i < n - 1; i++) { R.smax[i] = Math.round(R.smax[i] / 100) * 100; R.smin[i] = Math.round(R.smin[i] / 100) * 100; } R.aT = rnd(R.aT, 2); R.tTail = rnd(R.tTail, 3); }
  function calcS() { const D = DGT[P.dg] || DGT.fr, gp = num(P.gap, 0, 25, 12) / 1000, { n, x, v, L0, S } = R; for (let i = 0; i < n - 1; i++) S[i] = cpl(x[i] - x[i + 1] - L0[i], v[i] - v[i + 1], D, gp); }

  /* ---- тооцоо: нэг дэд алхам (хагас имплицит Эйлер) ---- */
  function step(h) {
    const D = DGT[P.dg] || DGT.fr, gp = num(P.gap, 0, 25, 12) / 1000, { n, m, K, q0, L0, x, v, S, smax, smin, tcf, tdl, dist } = R;
    for (let i = 0; i < n - 1; i++) { const s = cpl(x[i] - x[i + 1] - L0[i], v[i] - v[i + 1], D, gp); S[i] = s; if (s > smax[i]) smax[i] = s; if (s < smin[i]) smin[i] = s; }
    const vk = Math.abs(v[0]) * 3.6, t = sc.t;
    let Ft = 0; if (sc.trac) { const Fch = Math.min(795e3 * (1 - 0.006 * vk), 3400e3 * 3.6 / Math.max(vk, 0.5)); Ft = Math.max(0, Math.min(num(P.ramp, 20, 600, 200) * 1e3 * t, num(P.F, 200, 795, 600) * 1e3, Fch)); }
    const pf = P.bt === "svc" ? 0.6 : 1, w = num(P.wb, 150, 350, 280), tc = num(P.tc, 4, 24, 18);
    const vt0 = v[n - 1];
    for (let i = 0; i < n; i++) {
      const Fa = (i ? S[i - 1] : 0) - (i < n - 1 ? S[i] : 0) + (i < 2 ? Ft / 2 : 0);
      let p = 0; if (sc.tb >= 0) { const tt = t - sc.tb - dist[i] / w - tdl[i]; if (tt > 0) p = pf * (1 - Math.exp(-3 * tt / (tc * tcf[i]))); }
      const vv = Math.abs(v[i]) * 3.6, B = K[i] * phiK(vv) * p;
      const wc = i < 2 ? 1.9 + 0.008 * vv + 0.00025 * vv * vv : 0.7 + (3 + 0.09 * vv + 0.002 * vv * vv) / q0[i];
      const W = wc * m[i] * GR / 1000, vi = v[i];
      if (vi > 1e-4 || vi < -1e-4) { const sg = vi > 0 ? 1 : -1, Fr = B + W; let nv = vi + (Fa - sg * Fr) / m[i] * h; if (nv * sg < 0 && Math.abs(Fa) <= Fr) nv = 0; v[i] = nv; }
      else { const Fr = B + (i < 2 ? 3.5 : 28 / (q0[i] + 7)) * m[i] * GR / 1000; v[i] = Math.abs(Fa) <= Fr ? 0 : (Fa - Math.sign(Fa) * Fr) / m[i] * h; }
    }
    const aT = Math.abs(v[n - 1] - vt0) / h; if (aT > R.aT) R.aT = aT;
    if (R.tTail < 0 && Math.abs(v[n - 1]) > 0.02) R.tTail = t;
    for (let i = 0; i < n; i++) x[i] += v[i] * h;
    sc.t += h;
  }
  const ext = (i) => R.x[i] - R.x[i + 1] - R.L0[i];
  function maxes() {
    const { n, S, smax, smin, emp } = R; let a = 0, ia = 0, b = 0, ib = 0, A = 0, iA = 0, B = 0, iB = 0, E = 0, iE = -1;
    for (let i = 0; i < n - 1; i++) {
      if (S[i] > a) { a = S[i]; ia = i; } if (S[i] < b) { b = S[i]; ib = i; }
      if (smax[i] > A) { A = smax[i]; iA = i; } if (smin[i] < B) { B = smin[i]; iB = i; }
      if ((emp[i] || emp[i + 1]) && smin[i] < E) { E = smin[i]; iE = i; }
    }
    return { a: a / 1e6, ia, b: b / 1e6, ib, A: A / 1e6, iA, B: B / 1e6, iB, E: E / 1e6, iE };
  }
  const cName = (i) => i === 0 ? "секц хооронд" : i === 1 ? "илчит тэрэг–1-р вагон" : `${i - 1}–${i}-р вагон`;
  const verdict = (mx) => { const v = []; if (mx.A > CLIM.ten) v.push("суналт > " + CLIM.ten); if (-mx.E > CLIM.cE) v.push("хоосон вагон " +
    "шахалт > " + CLIM.cE); if (-mx.B > CLIM.cL) v.push("шахалт > " + CLIM.cL); return v; };

  /* ---- 3D: могой хэлбэрийн зам (эгнээ + тойрог), вагонууд (InstancedMesh), холбогч, дэр мод ---- */
  const pp = { x: 0, z: 0, ry: 0 };
  function pathAt(s, o) {
    s = clamp(s, 0, 4 * CYC); const r = Math.floor(s / CYC), u = s - r * CYC, zr = Z0 + r * ZR, ev = r % 2 === 0;
    if (u < ROW) { o.x = ev ? XR - u : -XR + u; o.z = zr; o.ry = 0; return o; }
    const ph = (u - ROW) / RB, cz = zr + RB;
    if (ev) { o.x = -XR - RB * Math.sin(ph); o.z = cz - RB * Math.cos(ph); o.ry = Math.atan2(-Math.sin(ph), -Math.cos(ph)); }
    else { o.x = XR + RB * Math.sin(ph); o.z = cz - RB * Math.cos(ph); o.ry = Math.atan2(-Math.sin(ph), Math.cos(ph)); }
    return o;
  }
  const NS = 420, NRL = 560, SP = 0.17, SEG = 0.24;
  const balM = imesh(X, boxG(1, 1, 1), own(X, "#8b857a", { r: 0.95 }), NRL / 2), railM = imesh(X, boxG(1, 1, 1), own(X, "#a1a1aa", { m: 0.8, r: 0.35 }), NRL);
  const slpM = imesh(X, boxG(1, 1, 1), own(X, "#5b4636", { r: 0.9 }), NS);
  const NMX = 72, bodyM = imesh(X, boxG(1, 1, 1), own(X, "#ffffff", { r: 0.55, m: 0.15 }), NMX, null, "#a8a29e");
  const loadM = imesh(X, boxG(1, 1, 1), own(X, "#292524", { r: 0.95 }), NMX), bogM = imesh(X, boxG(1, 1, 1), own(X, "#1f2937", { r: 0.6 }), NMX * 2);
  const cplM = imesh(X, boxG(1, 1, 1), own(X, "#ffffff", { r: 0.4, m: 0.4 }), NMX, null, "#475569"), cabM = imesh(X, boxG(1, 1, 1), own(X, "#93c5fd", { r: 0.15, m: 0.3 }), 2);
  const waveM = new T.Mesh(boxG(0.05, 0.62, 0.62), own(X, "#facc15", { e: "#facc15", ei: 0.9, op: 0.55 })); waveM.visible = false; X.g.add(waveM);
  X.tag(bodyM, "Вагон: өнгө — холбогчийн хүч (улаан — суналт, цэнхэр — шахалт); хар ачаатай нь ачаатай вагон"); X.tag(cplM, "Холбогч (СА-3) ба шингээгч аппарат: завсрыг 7 дахин томруулж харуулав");
  X.tag(waveM, "Тоормосны долгион: агаар хуваарилагчид шугамын даралт буурах дохио w хурдаар тархана");
  const headO = new T.Object3D(), tailO = new T.Object3D(), maxO = new T.Object3D(); X.g.add(headO, tailO, maxO);
  const lbHead = X.label("Илчит тэрэг 2ТЭ116", headO), lbTail = X.label("Сүүл", tailO), lbMax = X.label("", maxO), lbWave = X.label("Тоормосны долгион", waveM);
  const scr = stand(X, 9.2, 2.55, 0.12, { px: 1000, bg: "#0b1220" }); X.add(scr.g, 0, 0, -3.05); scr.g.rotation.x = -0.18; X.tag(scr.scr.mesh, "Холбогчийн хүчний эпюр Sᵢ (бүрэлдэхүүний дагуу), МН");
  const cN = X.col("#a8a29e"), cE = X.col("#d6d3d1"), cT = X.col("#dc2626"), cC = X.col("#2563eb"), cL = X.col("#166534"), cK = X.col("#475569"), _c = X.col("#ffffff");
  function layout() {
    let k = 0, b = 0;
    for (let s = 0; s < Stot + 0.3 && k + 1 < NRL; s += SEG) {
      const a = pathAt(s, pp), x0 = a.x, z0 = a.z, b2 = pathAt(s + SEG, { x: 0, z: 0, ry: 0 }), ry = Math.atan2(-(b2.z - z0), b2.x - x0), mx = (x0 + b2.x) / 2, mz = (z0 + b2.z) / 2;
      const cz = Math.cos(ry), sx = Math.sin(ry);
      for (const sd of [-1, 1]) put(railM, k++, mx + sd * 0.055 * sx, 0.035, mz + sd * 0.055 * cz, SEG + 0.01, 0.018, 0.014, ry);
      if (b < NRL / 2) put(balM, b++, mx, 0, mz, SEG + 0.02, 0.035, 0.24, ry);
    }
    for (; k < NRL; k++) hide(railM, k); for (; b < NRL / 2; b++) hide(balM, b); U(railM); U(balM);
  }
  function draw() {
    const { n, emp, len } = R; let s = 0, kb = 0;
    const gp = num(P.gap, 0, 25, 12) / 1000;
    for (let i = 0; i < n; i++) {
      const Lv = len[i] * ks, lc = i < 2; pathAt(s + Lv / 2, pp);
      put(bodyM, i, pp.x, 0.06, pp.z, Lv * 0.96, lc ? 0.24 : 0.19, lc ? 0.2 : 0.21, pp.ry);
      const fS = Math.max(i ? Math.abs(R.S[i - 1]) : 0, i < n - 1 ? Math.abs(R.S[i]) : 0), sg = (i ? (Math.abs(R.S[i - 1]) >= fS ? R.S[i - 1] : R.S[i]) : R.S[0]) || 0;
      if (lc) bodyM.setColorAt(i, cL); else bodyM.setColorAt(i, mix(_c, emp[i] ? cE : cN, sg > 0 ? cT : cC, Math.abs(sg) / 1e6 / 1.0));
      if (!lc && !emp[i]) put(loadM, i, pp.x, 0.25, pp.z, Lv * 0.8, 0.045, 0.17, pp.ry); else hide(loadM, i);
      for (const f of [-0.32, 0.32]) { const q = pathAt(s + Lv / 2 + f * Lv, { x: 0, z: 0, ry: 0 }); put(bogM, kb++, q.x, 0.035, q.z, Lv * 0.16, 0.035, 0.15, q.ry); }
      if (i === 0) { const q = pathAt(s + Lv * 0.08, { x: 0, z: 0, ry: 0 }); put(cabM, 0, q.x, 0.2, q.z, Lv * 0.12, 0.06, 0.205, q.ry); headO.position.set(q.x, 0.75, q.z); }
      if (i === 1) { const q = pathAt(s + Lv * 0.92, { x: 0, z: 0, ry: 0 }); put(cabM, 1, q.x, 0.2, q.z, Lv * 0.12, 0.06, 0.205, q.ry); }
      if (i === n - 1) tailO.position.set(pp.x, 0.6, pp.z);
      s += Lv;
      if (i < n - 1) {
        const e = ext(i), gv = Math.max(0.004, G0 + e * ks * EXG); pathAt(s + gv / 2, pp);
        put(cplM, i, pp.x, 0.08, pp.z, gv, 0.035 + Math.min(0.05, Math.abs(R.S[i]) / 4e7), 0.035, pp.ry);
        const t = Math.abs(R.S[i]) / 1e6; cplM.setColorAt(i, Math.abs(e) <= gp + 1e-6 ? cK : mix(_c, cK, R.S[i] > 0 ? cT : cC, 0.35 + t));
        s += gv;
      }
    }
    for (let i = n; i < NMX; i++) { hide(bodyM, i); hide(loadM, i); hide(bogM, 2 * i); hide(bogM, 2 * i + 1); } for (let i = n - 1; i < NMX; i++) hide(cplM, i);
    U(bodyM); U(loadM); U(bogM); U(cplM); U(cabM);
    // дэр мод: бүрэлдэхүүнтэй харьцангуй гүйнэ
    const off = (((R.x[0] - dist0) * ks) % SP + SP) % SP; let k = 0;
    for (let s2 = off; s2 < Stot + 0.2 && k < NS; s2 += SP) { pathAt(s2, pp); put(slpM, k++, pp.x, 0.012, pp.z, 0.028, 0.014, 0.2, pp.ry); } for (; k < NS; k++) hide(slpM, k); U(slpM);
    // хамгийн их |S|, тоормосны долгион
    const mx = maxes(), big = Math.abs(mx.b) > mx.a ? mx.ib : mx.ia, val = Math.abs(mx.b) > mx.a ? mx.b : mx.a;
    if (Math.abs(val) > 0.02) { let s3 = 0; for (let i = 0; i <= big; i++) s3 += len[i] * ks + (i < big ? Math.max(0.004, G0 + ext(i) * ks * EXG) : 0); pathAt(s3, pp); maxO.position.set(pp.x, 0.55, pp.z);
      setL(lbMax, `${val > 0 ? "Суналт" : "Шахалт"} ${nf(Math.abs(val), 2)} МН`); lbMax.show(true); } else lbMax.show(false);
    const wv = sc && sc.tb >= 0 ? (sc.t - sc.tb) * num(P.wb, 150, 350, 280) : -1;
    if (wv >= 0 && wv < R.Ltr) { pathAt(wv * ks, pp); waveM.position.set(pp.x, 0, pp.z); waveM.rotation.y = pp.ry; waveM.visible = true; lbWave.show(true); } else { waveM.visible = false; lbWave.show(false); }
  }
  function drawScr() {
    const { n, S, emp } = R, mx = maxes();
    scr.scr.set((c, W, Hh) => {
      const L0 = 70, R0 = W - 24, top = 64, bot = Hh - 46, y0 = top + (bot - top) * 0.4, sy = (bot - top) * 0.4 / 1.25;
      txt(c, "Холбогчийн хүч Sᵢ, МН", 24, 30, { f: F(28, 800), c: "#e2e8f0" });
      const st = sc ? (sc.tb >= 0 ? "ТООРМОСЛОЛТ" : "ХӨДЛӨЛТ") + ` · t = ${nf(sc.t, 1)} с` : last ? "Дууссан: " + (last.k === "brake" ? "тоормослолт" : "хөдлөлт") : "Бэлэн";
      txt(c, st, W - 24, 30, { f: F(24, 800), c: sc ? "#fde68a" : "#93c5fd", a: "right" });
      const yv = (v) => clamp(y0 - v * sy, top - 4, bot + 4);
      [[CLIM.ten, "#f87171", `суналт ${CLIM.ten}`], [-CLIM.cE, "#60a5fa", `хоосон −${CLIM.cE}`], [-CLIM.cL, "#3b82f6", `шахалт −${CLIM.cL}`]].forEach(([v, col, t]) => {
        if (yv(v) > top - 2 && yv(v) < bot + 2) { line(c, L0, yv(v), R0, yv(v), col, 2, [10, 8]); txt(c, t, R0 - 4, yv(v) - 12, { f: F(18, 700), c: col, a: "right" }); } });
      line(c, L0, y0, R0, y0, "#64748b", 2);
      for (let v = -2; v <= 1; v++) txt(c, String(v), L0 - 10, yv(v), { f: F(17, 600), c: "#94a3b8", a: "right" });
      const bw = (R0 - L0) / Math.max(1, n - 1);
      for (let i = 0; i < n - 1; i++) {
        const v = S[i] / 1e6, x = L0 + i * bw, y = yv(v), lo = R.smin[i] / 1e6, hi = R.smax[i] / 1e6;
        c.fillStyle = "rgba(148,163,184,.18)"; c.fillRect(x + bw * 0.1, yv(hi), bw * 0.8, Math.max(1, yv(lo) - yv(hi)));
        c.fillStyle = v > 0 ? "#ef4444" : "#3b82f6"; c.fillRect(x + bw * 0.15, Math.min(y, y0), bw * 0.7, Math.max(1, Math.abs(y - y0)));
        if (emp[i + 1]) { c.fillStyle = "#e7e5e4"; c.fillRect(x + bw * 0.2, bot + 10, bw * 0.6, 8); }
      }
      txt(c, "илчит тэрэг →", L0, bot + 30, { f: F(17, 700), c: "#86efac" }); txt(c, "сүүл", R0, bot + 30, { f: F(17, 700), c: "#cbd5e1", a: "right" });
      txt(c, "□ хоосон вагон · саарал — ажлын туршид хамгийн их/бага", (L0 + R0) / 2, bot + 30, { f: F(17, 600), c: "#94a3b8", a: "center" });
      if (sc && sc.tb >= 0) { const wv = (sc.t - sc.tb) * num(P.wb, 150, 350, 280); if (wv < R.Ltr) { const xi = L0 + (R0 - L0) * wv / R.Ltr; line(c, xi, top, xi, bot, "#facc15", 3); } }
      txt(c, `S⁺max ${nf(mx.A, 2)} · S⁻max ${nf(-mx.B, 2)} МН`, L0 + 8, top + 8, { f: F(19, 700), c: "#cbd5e1" });
    });
  }

  /* ---- туршилтын явц ---- */
  function startRun(k) {
    if (k === "brake" && sc && sc.k === "start") { sc.k = "brake"; sc.trac = false; sc.tb = sc.t; sc.from = true; X.note("Хөдөлж байхад тоормослов: зүтгэлт тасарч, тоормосны долгион толгойгоос сүүл рүү " +
      "тархана"); return; }
    setInit(k === "brake" ? num(P.v0, 20, 90, 60) / 3.6 : 0); dist0 = R.x[0];
    sc = { k, t: 0, tb: k === "brake" ? 0 : -1, trac: k === "start", from: false, pl: 0 };
    if (P.cv !== "env") X.plotClear();
    X.step(k === "brake" ? 3 : 1);
  }
  function endRun() {
    quant(); calcS(); const mx = maxes(), k = sc.k, from = sc.from, D = DGT[P.dg] || DGT.fr;
    const ru = { k, N: R.N, emp: +P.emp, pos: R.ne ? P.pos : "—", dg: P.dg, gap: +P.gap, init: from ? "хөдөлгөөнд" : P.init, ramp: +P.ramp, F: +P.F, wb: +P.wb, tc: +P.tc, bt: P.bt,
      A: rnd(mx.A, 3), iA: mx.iA, B: rnd(mx.B, 3), iB: mx.iB, E: rnd(mx.E, 3), aT: rnd(R.aT, 1), t: rnd(sc.t, 1) };
    runs.push(ru); if (runs.length > 16) runs.shift(); last = ru;
    const vd = verdict(mx);
    X.row([k === "brake" ? (P.bt === "svc" ? "Тоормос (алба)" : "Тоормос (яаралтай)") : "Хөдлөлт", R.N, R.ne ? `${R.ne} хоосон ${POSN[P.pos] || ""}` : "бүгд ачаатай", D.sh, +P.gap,
      k === "brake" ? +P.wb : "—", k === "brake" ? +P.tc : +P.ramp, rnd(mx.A, 2), mx.iA, rnd(-mx.B, 2), mx.iB, R.ne ? rnd(-mx.E, 2) : "—", rnd(R.aT, 1), vd.length ? vd.join("; ") : "хязгаарт"]);
    X.note(`${k === "brake" ? "Тоормослолт" : "Хөдлөлт"} дууслаа: S⁺max = ${nf(mx.A, 2)} МН (№${mx.iA}), S⁻max = ${nf(-mx.B, 2)} МН (№${mx.iB})${vd.length ? " — " + vd.join("; ") : " — хязгаарт багтав"}`, vd.length > 0);
    sc = null; X.step(k === "brake" ? (R.ne ? 4 : 3) : 2); if (P.cv === "env") setChart();
  }
  function setChart(force) {
    if (P.cv === "env") {
      X.chartCfg({ x: "Холбогчийн № (илчит тэрэгнээс)", y: "S, МН", type: "line", series: [{ n: "Хамгийн их суналт", c: "#dc2626" }, { n: "Хамгийн их шахалт", c: "#2563eb" }],
        lines: [{ y: CLIM.ten, n: "суналт", c: "#ef4444" }, { y: -CLIM.cE, n: "хоосон", c: "#60a5fa" }, { y: 0, c: "#94a3b8" }], xr: [0, Math.max(1, R.n - 2)], yr: null });
      const a = [], b = []; for (let i = 0; i < R.n - 1; i++) { a.push([i, rnd(R.smax[i] / 1e6, 3)]); b.push([i, rnd(R.smin[i] / 1e6, 3)]); } X.plotSet(0, a); X.plotSet(1, b);
    } else if (force) {
      X.chartCfg({ x: "t, с", y: "S, МН (+ суналт)", type: "line", series: [{ n: `№1 (${cName(1)})`, c: "#16a34a" }, { n: "Дунд", c: "#f59e0b" }, { n: "Сүүл", c: "#7c3aed" }],
        lines: [{ y: CLIM.ten, n: "суналтын хязгаар", c: "#ef4444" }, { y: -CLIM.cE, n: "хоосон вагоны", c: "#60a5fa" }], xr: null, yr: null });
    }
  }
  const tri = () => [1, Math.floor((R.n - 1) / 2), R.n - 2];

  function summary() {
    const st = runs.filter((r) => r.k === "start"), br = runs.filter((r) => r.k === "brake");
    const c1 = st.some((a) => st.some((b) => (Math.abs(a.ramp - b.ramp) >= 150 && a.init === b.init) || a.init !== b.init || Math.abs(a.gap - b.gap) >= 8));
    const c2 = br.some((a) => br.some((b) => Math.abs(a.wb - b.wb) >= 80 || Math.abs(a.tc - b.tc) >= 8));
    const eh = br.find((r) => r.emp >= 20 && r.pos === "head"), et = br.find((r) => r.emp >= 20 && r.pos === "tail"), c3 = !!(eh && et);
    const ls = st[st.length - 1], lb = br[br.length - 1];
    const c4 = !!ls && ls.A <= CLIM.ten, c5 = !!lb && lb.A <= CLIM.ten && -lb.B <= CLIM.cL && -lb.E <= CLIM.cE;
    const sc_ = (c1 ? 20 : 0) + (c2 ? 20 : 0) + (c3 ? 20 : 0) + (c4 ? 20 : 0) + (c5 ? 20 : 0); X.step(5);
    const f = (r) => r ? `${nf(r.A, 2)} / ${nf(-r.B, 2)} МН` : "—";
    X.result(`<b>Бүрэлдэхүүний дагуух динамик — ${sc_}/100</b> (${runs.length} туршилт; хязгаар: суналт ≤ ${CLIM.ten}, шахалт ≤ ${CLIM.cL}, хоосон вагонд ≤ ${CLIM.cE} МН — сургалтын)<br>` +
      `${ok(c1)} Хөдлөлтийг 2 нөхцөлөөр (хүч нэмэх хурд / завсрын эхний төлөв / завсар) харьцуулсан${st.length ? `: S⁺max ${st.map((r) => nf(r.A, 2)).join(", ")} МН` : ""}.<br>` +
      `${ok(c2)} Тоормослолтыг долгионы хурд (≥ 80 м/с зөрүү) эсвэл цилиндр дүүргэх хугацаагаар (≥ 8 с) харьцуулсан${br.length ? `: S⁻max ${br.map((r) => nf(-r.B, 2)).join(", ")} МН` : ""}.<br>` +
      `${ok(c3)} Хоосон вагоныг толгойд ба сүүлд байрлуулж тоормосолсон${c3 ? `: толгойд — хоосон вагоны шахалт ${nf(-eh.E, 2)} МН, сүүлд — ${nf(-et.E, 2)} МН (суналт ${nf(et.A, 2)} МН)` : ""}.<br>` +
      `${ok(c4)} Сүүлийн хөдлөлт хязгаарт (S⁺/S⁻ = ${f(ls)}).<br>${ok(c5)} Сүүлийн тоормослолт хязгаарт (S⁺/S⁻ = ${f(lb)}${lb && lb.E < 0 ? `, хоосон вагонд ${nf(-lb.E, 2)}` : ""}).<br>` +
      `<small>Дүгнэлт: завсар шахагдсан бүрэлдэхүүнийг огцом ачаалахад завсар дараалан сунаж сүүлийн вагонууд цохилтоор татагдана; тоормосны долгион удаан, цилиндр хурдан дүүрэхэд сүүл толгой руу «гүйж» ` +
        `шахалт ихэснэ; хөнгөн (хоосон) вагоныг ачаатай вагонуудын өмнө байрлуулахад шахалт тэдгээрт ногдож шахагдан гарах аюултай.</small>`);
  }

  const g10 = gate(10), g4 = gate(4);
  const I = {
    title: "Бүрэлдэхүүний дагуух динамик: холбогчийн завсар, шингээгч аппарат, хөдлөх ба тоормослох үеийн холбогчийн хүч",
    goal: "Илчит тэрэг ба N вагоноос бүрдсэн ачааны галт тэрэгний <b>масс–пүрш гинжин загвараар</b> хөдлөх (завсар сунах) ба тоормослох (тоормосны долгион тархах) " +
      "үеийн <b>холбогчийн хүч S<sub>i</sub>(t)</b>-г тодорхойлох; хамгийн их суналт, шахалт бүрэлдэхүүний хаана үүсэхийг олох; холбогчийн завсар, шингээгч аппаратын төрөл, " +
      "хүч нэмэх хурд, тоормосны долгионы хурд, цилиндр дүүргэх хугацаа ба <b>хоосон вагоны байрлалын</b> нөлөөг хязгаартай (сургалтын 1.0–2.5 МН) харьцуулж дүгнэх.",
    kit: ["2ТЭ116 илчит тэрэг (2 секц × 138 т, хөдлөх хүч ≤ 795 кН)", "12-132 хагас вагон: ачаатай 93 т, хоосон 23 т, урт 13.92 м", "СА-3 холбогч, шингээгч аппарат (пүрш-үрэлтийн, эластомер, пүршин)",
      "Агаар хуваарилагч №483 (тэгш горим), тоормосны долгион 150–350 м/с", "Холбогч бүрийн хүчний «эпюр» самбар", "Тооцооны алхам 1 мс (хагас имплицит Эйлер), seed-ээр вагон тус бүрийн тоормосны тархалт"],
    theory: "<p><b>Загвар:</b> m<sub>i</sub>ẍ<sub>i</sub> = S<sub>i−1</sub> − S<sub>i</sub> + F<sub>k</sub> − B<sub>i</sub> − W<sub>i</sub>. Холбогчийн суналт e<sub>i</sub> = x<sub>i</sub> − x<sub>i+1</sub> − " +
      "l<sub>i</sub>; |e| ≤ δ үед (чөлөөт завсар) S = 0. " +
      "Завсар хаагдсаны дараа шингээгч аппарат: S = F(d)·(1 + φ·th(ḋ/v<sub>0</sub>)), F(d) = F<sub>max</sub>(a·ξ + (1 − a)ξ³), ξ = d/d<sub>max</sub>; ачаалах салаа (1 + φ), суллах салаа (1 − φ) — " +
        "гистерезисийн гогцоо энерги шингээнэ (η ≈ 2φ/(1 + φ)); явалт дуусахад хатуу тулгуур (150 МН/м).</p>" +
      "<p><b>Хөдлөх:</b> F<sub>k</sub> = min(dF/dt·t, F, F<sub>шинж</sub>(v)). Завсар шахагдсан бүрэлдэхүүнд вагон бүр өмнөхөөсөө хоцорч, завсар хаагдах мөчид харьцангуй хурд Δv-тэй «татагдана»: " +
      "цохилтын энерги ½m<sub>эк</sub>Δv² аппаратад шингэнэ; Δv нь сүүл рүү хуримтлагдана. <b>Тоормослох:</b> вагон i-ийн тоормос t<sub>i</sub> = x<sub>i</sub>/w хоцорч эхэлж, " +
      "p<sub>i</sub>(t) = p<sub>max</sub>(1 − e<sup>−3(t−t<sub>i</sub>)/t<sub>ц</sub></sup>); B<sub>i</sub> = K<sub>i</sub>·φ<sub>кр</sub>(v)·p<sub>i</sub>, φ<sub>кр</sub> = 0.36(v + 150)/(2v + 150). " +
      "Толгой түрүүлж удаашрахад сүүл «гүйж» шахалт үүснэ; хоосон вагон (ϑ ≈ 0.6) ачаатайгаас (ϑ ≈ 0.3) хүчтэй тоормослогдоно.</p>" +
      "<p>Хязгаар (сургалтын): суналт ≤ 1.0 МН (холбогчийн ядралт), шахалт ачаатай вагонд ≤ 2.5 МН, хоосон вагонд ≤ 1.0 МН (муруйд шахагдаж гарах). Холбогчийн дугаар №i — илчит тэрэгнээс тоолсон (№0 — секц " +
        "хооронд, №1 — илчит тэрэг–1-р вагон).</p>",
    safety: "Ачааны галт тэрэгийг хөдөлгөхдөө завсрыг аажмаар сунгаж (бага позицоор, хүчийг удаан нэмж), сүүлийн вагон хөдөлсний дараа л позицыг нэмнэ; огцом хөдлөх нь холбогч тасрах, " +
      "ачаа хөдлөхөд хүргэнэ. Яаралтай тоормослолтоос бусад үед бүрэлдэхүүнийг сунгасан байдалд тоормосолж, тоормосны дараа зүтгэлт өгөхгүй. Хоосон вагоныг хүнд бүрэлдэхүүний толгойд " +
      "бөөнөөр байрлуулахгүй (бүрдүүлэх дүрэм). Вагоны дунд холбогч засах, хоолой холбохдоо бүрэлдэхүүнийг тоормосолж, хөдлөхгүй байх баталгаа авна.",
    steps: ["Бүрэлдэхүүнийг тохируул: вагоны тоо, хоосон вагоны хувь ба байрлал, шингээгч аппарат, завсар", "Завсар шахагдсан бүрэлдэхүүнийг «Хөдлөх»-өөр огцом ачаалж S(t)-г бич",
      "Хүчийг удаан нэмж эсвэл завсрыг сунгасан төлвөөс хөдөлж харьцуул", "«Тоормослох»: долгионы хурд ба цилиндр дүүргэх хугацааг өөрчилж шахалтыг харьцуул",
      "Хоосон вагоныг толгойд, сүүлд байрлуулж тоормосло", "«Дүгнэлт» — хязгаартай харьцуулж үнэл"],
    params: [
      { k: "n", n: "Вагоны тоо N", u: "вагон", min: 10, max: 70, step: 1, v: 50 },
      { k: "emp", n: "Хоосон вагоны хувь", u: "%", min: 0, max: 60, step: 5, v: 0 },
      { k: "pos", n: "Хоосон вагоны байрлал", opts: [["head", "Толгойд (илчит тэрэгний ард)"], ["tail", "Сүүлд"], ["mid", "Дунд хэсэгт"], ["mix", "Холимог (санамсаргүй)"]], v: "head" },
      { k: "dg", n: "Шингээгч аппарат", opts: Object.entries(DGT).map(([k, d]) => [k, d.n]), v: "fr" },
      { k: "gap", n: "Холбогчийн чөлөөт завсар ±δ", u: "мм", min: 0, max: 25, step: 1, v: 12 },
      { k: "init", n: "Завсрын эхний төлөв", opts: [["bunch", "Шахагдсан (вагонууд шахалдсан)"], ["neu", "Дундаж"], ["str", "Сунасан (татагдсан)"]], v: "bunch" },
      { k: "F", n: "Зүтгэх хүч F (2 секц)", u: "кН", min: 200, max: 795, step: 5, v: 600 },
      { k: "ramp", n: "Хүч нэмэх хурд dF/dt", u: "кН/с", min: 20, max: 600, step: 10, v: 200 },
      { k: "v0", n: "Тоормослох эхний хурд v₀", u: "км/ц", min: 20, max: 90, step: 5, v: 60 },
      { k: "bt", n: "Тоормослолт", opts: [["emg", "Яаралтай (бүрэн шахалт)"], ["svc", "Албаны (≈60% шахалт)"]], v: "emg" },
      { k: "wb", n: "Тоормосны долгионы хурд w", u: "м/с", min: 150, max: 350, step: 10, v: 280 },
      { k: "tc", n: "Цилиндр дүүргэх хугацаа t_ц", u: "с", min: 4, max: 24, step: 1, v: 18 },
      { k: "spd", n: "Симуляцийн хурд", opts: [["0.25", "0.25× (удаашруулсан)"], ["1", "1× (бодит)"], ["4", "4× (хурдасгасан)"]], v: "1" },
      { k: "cv", n: "График", opts: [["t", "S(t) — 3 холбогч"], ["env", "S_max — бүрэлдэхүүний дагуу"]], v: "t" },
    ],
    actions: [{ k: "start", n: "Хөдлөх", icon: "play", pri: true }, { k: "brake", n: "Тоормослох", icon: "stop" }, { k: "rst", n: "Эхний байдалд", icon: "reset" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "t, с", y: "S, МН (+ суналт)", type: "line", series: [{ n: "№1", c: "#16a34a" }, { n: "Дунд", c: "#f59e0b" }, { n: "Сүүл", c: "#7c3aed" }] },
    cols: ["Туршилт", "N", "Хоосон", "Аппарат", "δ, мм", "w, м/с", "t_ц, с / dF/dt", "S⁺max, МН", "№", "S⁻max, МН", "№", "Хоосонд S⁻, МН", "Сүүлийн a_max, м/с²", "Дүгнэлт"],
    view: { pos: [0, 13.2, 12.4], target: [0, 0.2, -0.5] },
    reset() { seed = newSeed(); sc = null; runs = []; last = null; build(); setChart(true); draw(); drawScr(); X.clearRows(); X.result(null); X.plotClear(); },
    onParam(k) {
      if (k === "n" || k === "emp" || k === "pos") { sc = null; build(); X.step(0); }
      else if (k === "gap" || k === "init" || k === "dg") { if (!sc) { setInit(0); } X.step(0); }
      if (k === "cv") setChart(true); else if (!sc && P.cv === "env") setChart();
      draw(); drawScr();
    },
    onAction(k) {
      if (k === "start") startRun("start");
      else if (k === "brake") startRun("brake");
      else if (k === "rst") { sc = null; setInit(0); X.plotClear(); setChart(); }
      else if (k === "chk") summary();
      draw(); drawScr();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (sc) {
        const tt = dt * num(+P.spd, 0.25, 4, 1), ns = Math.min(240, Math.round(tt / H));
        for (let j = 0; j < ns && sc; j++) {
          step(H);
          if (sc.t - sc.pl >= 0.1 - 1e-9) { sc.pl = sc.t; if (P.cv !== "env") { const tr = tri(); tr.forEach((ci, si) => X.plot(si, rnd(sc.t, 2), rnd(R.S[ci] / 1e6, 3))); } }
          if (sc.k === "start" && (sc.t >= 60 || (R.tTail >= 0 && sc.t > Math.max(15, R.tTail + 10)))) { endRun(); break; }
          if (sc.k === "brake") { let mv = 0; for (let i = 0; i < R.n; i++) mv = Math.max(mv,
            Math.abs(R.v[i])); if (mv < 1e-4) { sc.st = (sc.st || 0) + H; if (sc.st > 1.5) { endRun(); break; } } else sc.st = 0; if (sc && sc.t - sc.tb > 150) { endRun(); break; } }
        }
        if (sc && P.cv === "env" && g4(dt)) setChart();
        draw(); if (g10(dt)) drawScr();
      } else if (g10(dt)) { drawScr(); }
    },
    read() {
      const mx = maxes(), vt = R.v[R.n - 1] * 3.6;
      return [["Хугацаа t", sc ? nf(sc.t, 1) : last ? nf(last.t, 1) : "0", "с"], ["Илчит тэрэгний хурд", nf(R.v[0] * 3.6, 1), "км/ц"], ["Сүүлийн вагоны хурд", nf(vt, 1), "км/ц"],
        ["Одоогийн хамгийн их суналт", `${nf(mx.a, 2)} (№${mx.ia})`, "МН"], ["Одоогийн хамгийн их шахалт", `${nf(-mx.b, 2)} (№${mx.ib})`, "МН"],
        ["Туршилтын S⁺max / S⁻max", `${nf(mx.A, 2)} / ${nf(-mx.B, 2)}`, "МН"], ["Хоосон вагон дээрх шахалт", R.ne ? nf(-mx.E, 2) : "—", "МН"],
        ["Сүүлийн вагоны хурдатгал (max)", nf(R.aT, 1), "м/с²"], ["Бүрэлдэхүүн", `${R.N} вагон · ${grp(R.m.reduce((a, b) => a + b, 0) / 1000)} т · ${grp(R.Ltr)} м`]];
    },
    busy: () => !!sc,
    snap() {
      const { n, x, v, L0 } = R, ex = [], vv = [];
      for (let i = 0; i < n - 1; i++) ex.push(rnd(x[i] - x[i + 1] - L0[i], 5)); for (let i = 0; i < n; i++) vv.push(rnd(v[i], 4));
      return { seed, x0: rnd(x[0], 3), d0: rnd(dist0, 3), ex, v: vv, mx: Array.from(R.smax, (s) => Math.round(s / 100)), mn: Array.from(R.smin, (s) => Math.round(s / 100)), aT: rnd(R.aT, 2), tT: rnd(R.tTail, 3),
        sc: sc ? { k: sc.k, t: rnd(sc.t, 4), tb: rnd(sc.tb, 4), trac: !!sc.trac, from: !!sc.from, pl: rnd(sc.pl, 4), st: rnd(sc.st || 0, 4) } : null, runs: runs.slice(-16), last: last ? runs.indexOf(last) : -1 };
    },
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = (num(s.seed, 1, 4294967295, seed) >>> 0) || 1; build();
      const { n, x, v, L0 } = R, ex = Array.isArray(s.ex) ? s.ex : [], vv = Array.isArray(s.v) ? s.v : [];
      if (ex.length === n - 1 && vv.length === n) {
        x[0] = num(s.x0, -1e6, 1e6, x[0]); for (let i = 0; i < n - 1; i++) x[i + 1] = x[i] - L0[i] - num(ex[i], -0.5, 0.5, 0); for (let i = 0; i < n; i++) v[i] = num(vv[i], -40, 40, 0);
        const mx = Array.isArray(s.mx) ? s.mx : [], mn = Array.isArray(s.mn) ? s.mn : [];
        for (let i = 0; i < n - 1; i++) { R.smax[i] = num(mx[i], 0, 1e6, 0) * 100; R.smin[i] = num(mn[i], -1e6, 0, 0) * 100; }
      }
      dist0 = num(s.d0, -1e6, 1e6, x[0]); R.aT = num(s.aT, 0, 1e4, 0); R.tTail = num(s.tT, -1, 1e4, -1);
      const q = s.sc && typeof s.sc === "object" ? s.sc : null;
      sc = q ? { k: oneOf(q.k, ["start", "brake"], "start"), t: num(q.t, 0, 400, 0), tb: num(q.tb, -1, 400, -1), trac: !!q.trac, from: !!q.from, pl: num(q.pl, 0, 400, 0), st: num(q.st, 0, 10, 0) } : null;
      runs = (Array.isArray(s.runs) ? s.runs.slice(-16) : []).filter((r) => r && typeof r === "object").map((r) => ({ k: oneOf(r.k, ["start", "brake"], "start"), N: num(r.N, 10, 70, 50),
        emp: num(r.emp, 0, 60, 0), pos: oneOf(r.pos, [...Object.keys(POSN), "—"], "—"), dg: oneOf(r.dg, Object.keys(DGT), "fr"), gap: num(r.gap, 0, 25, 12), init: oneOf(r.init, ["bunch", "neu", "str",
          "хөдөлгөөнд"], "bunch"),
        ramp: num(r.ramp, 20, 600, 200), F: num(r.F, 200, 795, 600), wb: num(r.wb, 150, 350, 280), tc: num(r.tc, 4, 24, 18), bt: oneOf(r.bt, ["emg", "svc"], "emg"),
        A: num(r.A, 0, 100, 0), iA: Math.round(num(r.iA, 0, 80, 0)), B: num(r.B, -100, 0, 0), iB: Math.round(num(r.iB, 0, 80, 0)), E: num(r.E, -100, 0, 0), aT: num(r.aT, 0, 1e4, 0), t: num(r.t, 0, 400, 0) }));
      const li = Math.round(num(s.last, -1, 99, -1)); last = li >= 0 && li < runs.length ? runs[li] : null;
      calcS(); if (P.cv === "env") setChart(); draw(); drawScr();
    },
    dispose() {},
  };
  return I;
};

/* ======================= enr — түлш, эрчим хүч: дизель-генераторын стенд, түлшний зураглал, 10⁴ т·км-ийн зарцуулалт ======================= */
// 2ТЭ116-ийн секц: 1А-5Д49 (V16, 2250 кВт @ 1000 эрг/мин, 15 позиц, сул явалт 350); g_i — индикаторын хувийн зарцуулалт, механик ба туслах алдагдал,
// эргэлтийн моментын хязгаар P_max(n) (утааны хязгаар) — бүгд сургалтын утга
const DE = { nn: 1000, n0: 350, np: 15, Pn: 2250, Pm: 205, gi: 178 };
const enN = (k) => k <= 0 ? DE.n0 : DE.n0 + (DE.nn - DE.n0) * k / DE.np;
const enPpos = (k) => k <= 0 ? 0 : DE.Pn * Math.pow(enN(k) / DE.nn, 2.3);
const enPmax = (n) => DE.Pn * (n / DE.nn) * (0.62 + 0.38 * n / DE.nn);
const enLoss = (n) => DE.Pm * Math.pow(n / DE.nn, 1.7) + 25 + 15 * n / DE.nn;
function enB(n, Pe) {
  const Pl = enLoss(n), Pi = Math.max(0, Pe) + Pl, Pim = enPmax(n) + Pl, q = Pe / enPmax(n), x = (n - 780) / 420;
  const gi = DE.gi * (1 + 0.05 * x * x + 0.35 * Math.pow(Math.max(0, 1 - Pi / Pim), 4) + 0.04 * Math.pow(Math.max(0, (q - 0.85) / 0.15), 2));
  return gi * Pi / 1000; // кг/ц
}
const enNofP = (Pw) => Pw <= 0 ? DE.n0 : clamp(DE.nn * Math.pow(Pw / DE.Pn, 1 / 2.3), DE.n0, DE.nn);
const SECN = { both: "2 секц ажиллана", one: "Бага ачаалалд 1 секц (нөгөө нь сул явалт)", off: "Бага ачаалалд 1 секц (нөгөөг унтраана)" };

M.enr = (X) => {
  const P = X.p, RHO = 0.84, LOCP = 276, ETA = 0.80, PAUX = 60, FP = 3600, CO2 = 3.17, Q0W = 23.25;
  let seed = newSeed(), dv = [0, 0, 0, 0], ms = null, meas = [], mapOn = false, recE = [], vSel = null, aesOn = false, nMs = 0, refill = 0, mapDirty = true, monDirty = true;
  const st = { n: DE.n0, P: 0 };
  const dev = (n) => dv[0] * Math.sin(n / 90 + dv[1]) + dv[2] * Math.sin(n / 37 + dv[3]);
  const unitB = (n, Pe) => enB(n, Pe) * (1 + dev(n));
  function initSeed() { const r = rng(seed); dv = [0.012 * (0.6 + 0.4 * r()), r() * TAU, 0.006 * (0.5 + r()), r() * TAU]; mapDirty = true; monDirty = true; }
  const kPos = () => Math.round(num(P.pos, 0, 15, 8));
  function target() { const k = kPos(), n = enN(k), ld = num(P.ld, 30, 115, 100) / 100, Pw = enPpos(k) * ld, Pm = enPmax(n); return { k, n, P: k > 0 ? Math.min(Pw, Pm) : 0, lim: k > 0 && Pw > Pm + 0.5 }; }
  const stable = () => { const tg = target(); return Math.abs(st.n - tg.n) < 3 && Math.abs(st.P - tg.P) < 0.01 * Math.max(tg.P, 50); };
  function stStep(h) {
    const tg = target(), dn = tg.n - st.n; st.n = Math.abs(dn) < 0.05 ? tg.n : st.n + clamp(dn * Math.min(1, h / 0.6), -60 * h, 60 * h);
    const Pt = tg.k > 0 ? Math.min(tg.P, enPmax(st.n)) : 0, dp = Pt - st.P; st.P = Math.abs(dp) < 0.05 ? Pt : st.P + dp * Math.min(1, h / 2.5);
  }
  // галт тэрэг: тэнцвэрийн хурдны горим (w₀′, w₀″ — ПТР-ийн хэлбэр, үргэлжилсэн гагнасан зам)
  function trainAt(v, Q = num(P.Q, 2000, 7000, 5000), i = num(P.i, 0, 8, 0), sec = oneOf(P.sec, Object.keys(SECN), "both")) {
    const wl = 1.9 + 0.008 * v + 0.00025 * v * v, ww = 0.7 + (3 + 0.09 * v + 0.002 * v * v) / Q0W;
    const Fk = (LOCP * wl + Q * ww + (LOCP + Q) * i) * GR / 1000, Pw = Math.max(0, Fk) * v / 3.6, need = Pw / ETA;
    const nw = sec !== "both" && need + PAUX <= 0.9 * DE.Pn ? 1 : 2, Pe = need / nw + PAUX, okk = Pe <= DE.Pn + 1e-6, Pc = Math.min(Pe, DE.Pn), n = enNofP(Pc);
    let B = nw * unitB(n, Pc); if (nw === 1 && sec === "one") B += unitB(DE.n0, 0);
    return { v, Q, i, sec, F: Fk, Pw, Pe, nw, n, B, e: v > 0 ? B / (Q * v) * 1e4 : NaN, ok: okk, ge: Pc > 5 ? unitB(n, Pc) * 1000 / Pc : NaN };
  }
  function vOpt(Q, i, sec) { let b = null; for (let v = 10; v <= 100 + 1e-9; v += 0.5) { const r = trainAt(v, Q, i, sec); if (r.ok && (!b || r.e < b.e)) b = { v, e: r.e }; } return b; }
  function idle() {
    const hrs = num(P.idl, 0, 16, 6), T0 = num(P.T0, -40, 30, -15), Bi = 2 * unitB(DE.n0, 0), foff = clamp((T0 + 45) / 50, 0.12, 0.92);
    const starts = hrs * (T0 < 0 ? 1 + -T0 / 12 : 0.5), day = P.aes ? Math.max(0, hrs * Bi * foff - starts * 0.35) : 0;
    return { hrs, T0, Bi, foff, starts, day, year: day * 365 / 1000, money: day * 365 * FP / 1e6, co2: day * 365 * CO2 / 1000 };
  }

  /* ---- 3D: стенд — дизель V16, маховик, генератор, усан реостат, түлшний хэмжүүрийн сав, пульт, зураглалын дэлгэц ---- */
  const EX0 = -4.3, EZ = -1.25, EY = 0.22, low = isLow();
  X.add(X.box(9.4, EY, 2.4, "#52525b", { r: 0.85 }), -2.7, 0, EZ);
  const blk = X.box(4.6, 0.95, 1.25, "#24525e", { r: 0.5, m: 0.3 }); X.add(blk, EX0, EY, EZ); X.tag(blk, "Дизель 1А-5Д49 (16 цилиндр, V 45°, 2250 кВт @ 1000 эрг/мин — сургалтын)");
  const covM = imesh(X, boxG(1, 1, 1), own(X, "#a8b3c2", { r: 0.4, m: 0.5 }), 16);
  [-1, 1].forEach((sd, b) => { const th = sd * 0.39, bank = X.box(4.4, 0.6, 0.5, "#2c6371", { r: 0.45, m: 0.3 }); bank.position.set(EX0, EY + 0.9, EZ + sd * 0.22); bank.rotation.x = th; X.g.add(bank);
    for (let j = 0; j < 8; j++) put3(covM, b * 8 + j, EX0 - 1.89 + j * 0.54, EY + 0.9 + 0.6 * Math.cos(th), EZ + sd * 0.22 + 0.6 * Math.sin(th), 0.42, 0.13, 0.4, th, 0, 0); });
  U(covM); X.tag(covM, "Цилиндрийн толгойн таг (2 эгнээ × 8)");
  const man = cylX(X, 0.1, 4.3, "#78716c", { m: 0.6, r: 0.4 }); X.add(man, EX0, EY + 1.62, EZ);
  const turbo = cylX(X, 0.3, 0.6, "#a3a3a3", { m: 0.8, r: 0.3 }); X.add(turbo, EX0 - 2.55, EY + 1.35, EZ); X.tag(turbo, "Турбо цэнэглэгч");
  const stack = X.cyl(0.13, 0.15, 1.5, "#57534e", { m: 0.5, r: 0.5 }); X.add(stack, EX0 - 2.55, EY + 1.6, EZ); X.tag(stack, "Яндан");
  const flyG = new T.Group(); flyG.position.set(EX0 + 2.45, EY + 0.75, EZ); X.g.add(flyG);
  flyG.add(cylX(X, 0.62, 0.14, "#374151", { m: 0.7, r: 0.35, seg: 36 })); const mk = X.box(0.03, 0.42, 0.12, "#f59e0b"); mk.position.set(0.075, 0.12, 0); flyG.add(mk);
  const gen = cylX(X, 0.72, 1.7, "#334155", { m: 0.5, r: 0.45, seg: 36 }); X.add(gen, EX0 + 3.55, EY + 0.75, EZ); X.tag(gen, "Синхрон зүтгэх генератор (η_г ≈ 0.95) → шулуутгагч → усан реостат");
  X.add(X.box(0.6, 0.35, 0.6, "#1f2937"), EX0 + 3.6, EY + 1.47, EZ);
  // усан реостат
  const TX = 4.7, TZ = 1.75;
  const tank = X.box(2.6, 1.15, 1.4, "#64748b", { r: 0.6, m: 0.3 }); X.add(tank, TX, 0, TZ); X.tag(tank, "Усан реостат: хавтан усанд живэх тусам эсэргүүцэл буурч генераторын ачаалал өснө");
  X.add(X.box(2.44, 0.02, 1.24, "#38bdf8", { op: 0.75, r: 0.1 }), TX, 1.13, TZ);
  [-1.15, 1.15].forEach((dx) => X.add(X.box(0.1, 2.2, 0.1, "#334155", { m: 0.5 }), TX + dx, 0, TZ));
  X.add(X.box(2.5, 0.12, 0.16, "#334155", { m: 0.5 }), TX, 2.2, TZ);
  const plM = imesh(X, boxG(1, 1, 1), own(X, "#cbd5e1", { m: 0.8, r: 0.3 }), 3);
  X.wire([EX0 + 3.6, EY + 1.8, EZ], [TX - 1.0, 2.2, TZ], "#111827", { sag: 0.8, r: 0.05 }); X.wire([EX0 + 3.5, EY + 1.8, EZ + 0.1], [TX - 0.9, 2.2, TZ + 0.1], "#b91c1c", { sag: 0.9, r: 0.05 });
  // түлшний хэмжүүрийн сав
  const VX = -1.4, VZ = 1.95, VH = 1.7, VY = 0.3;
  X.add(X.box(0.8, VY, 0.8, "#334155", { r: 0.6 }), VX, 0, VZ);
  const vglass = X.cyl(0.21, 0.21, VH, X.glass(), { seg: 28 }); vglass.renderOrder = 2; X.add(vglass, VX, VY, VZ); X.tag(vglass,
    "Түлшний хэмжүүрийн сав: дээд ба доод тэмдгийн хоорондох V литр түлш зарцуулагдах хугацааг секундомероор хэмжинэ");
  const fuel = X.cyl(0.19, 0.19, 1, "#f59e0b", { op: 0.82, r: 0.2, seg: 24 }); X.add(fuel, VX, VY + 0.02, VZ);
  const MKT = VY + 1.55, MKB = VY + 0.2;
  [MKT, MKB].forEach((y) => { const r = new T.Mesh(new T.TorusGeometry(0.215, 0.014, 6, 32), own(X, "#dc2626", { r: 0.5 })); r.rotation.x = Math.PI / 2; X.add(r, VX, y, VZ); });
  X.add(X.tube([[VX, VY + 0.02, VZ - 0.22], [VX, 0.08, VZ - 0.6], [EX0 + 2.0, 0.08, EZ + 0.95], [EX0 + 1.6, EY + 0.3, EZ + 0.63]], 0.035, "#a16207"), 0, 0, 0);
  // пульт
  const con = X.device({ w: 2.2, h: 1.5, d: 1.0, color: "#e2e8f0", screen: { w: 1.85, h: 0.85, y: 0.95, px: 512, bg: "#04130c", fg: "#7dffb2" }, label: "Стендийн пульт" });
  X.add(con.g, 1.55, 0, 2.15); X.tag(con.g.children[0], "Стендийн пульт: позиц, эргэлт, чадал (ваттметр), хэмжилтийн секундомер");
  // зураглалын дэлгэц
  const mon = X.monitor({ w: 4.6, h: 2.9 }); X.add(mon.g, 4.35, 0, -1.8, -0.3); X.tag(mon.mesh, "Түлшний зураглал g_e(n, P_e): хэмжсэн цэг, позицийн шугам, утааны хязгаар; «Зураглал байгуулах»-ын дараа изолинууд");
  // утаа, уур
  const NP = low ? 50 : 140, ps = ptsys(X, NP, { scale: 520 }), pd = []; for (let i = 0; i < NP; i++) pd.push({ a: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, l: 1, k: 0 });
  let pAcc = 0, pi = 0; const prr = rng(12345), cSm = hex3("#6b7280"), cBl = hex3("#1f2937"), cSt = hex3("#e2e8f0");
  X.label("Дизель V16", [EX0, 2.55, EZ]); X.label("Генератор", [EX0 + 3.55, 2.15, EZ]); X.label("Усан реостат", [TX, 1.5, TZ + 0.8]); X.label("Хэмжүүрийн сав", [VX, VY + VH + 0.45, VZ]);

  function draw3(dt) {
    flyG.rotation.x += st.n / 60 * TAU * dt * 0.05;
    const im = clamp(st.P / 2400, 0, 1);
    for (let j = 0; j < 3; j++) put(plM, j, TX - 0.7 + j * 0.7, 1.2 - im * 0.8, TZ, 0.06, 1.0, 1.15); U(plM);
    const lv = ms ? clamp(1 - ms.vol / ms.V, 0, 1) : clamp(refill, 0, 1), hh = (MKB - VY) + lv * (MKT - MKB) + 0.02; fuel.scale.set(1, Math.max(0.01, hh), 1);
    // утаа: зарцуулалтаар, утааны хязгаарт бараан
    const B = unitB(st.n, st.P), lim = target().lim; pAcc += dt * (4 + B / 14) * (low ? 0.5 : 1);
    while (pAcc >= 1) { pAcc -= 1; const q = pd[pi]; pi = (pi + 1) % NP; q.k = 0; q.a = 0; q.l = 2.2 + prr(); q.x = EX0 - 2.55 + (prr() - 0.5) * 0.1; q.y = EY + 3.1; q.z = EZ + (prr() - 0.5) * 0.1;
      q.vx = 0.15 + prr() * 0.15; q.vy = 0.5 + B / 600 + prr() * 0.2; q.vz = (prr() - 0.5) * 0.15; q.dark = lim;
      if (st.P > 900 && prr() < 0.4) { const r = pd[pi]; pi = (pi + 1) % NP; r.k = 1; r.a = 0; r.l = 1.6 + prr();
        r.x = TX + (prr() - 0.5) * 2; r.y = 1.2; r.z = TZ + (prr() - 0.5) * 1.1; r.vx = 0; r.vy = 0.35 + prr() * 0.2; r.vz = 0; } }
    for (let i = 0; i < NP; i++) {
      const q = pd[i]; q.a += dt; const on = q.a < q.l; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt;
      ps.pos[i * 3] = q.x; ps.pos[i * 3 + 1] = on ? q.y : -50; ps.pos[i * 3 + 2] = q.z; const c = q.k ? cSt : q.dark ? cBl : cSm;
      ps.pc[i * 3] = c[0]; ps.pc[i * 3 + 1] = c[1]; ps.pc[i * 3 + 2] = c[2]; ps.al[i] = on ? (q.k ? 0.35 : 0.5) * (1 - q.a / q.l) : 0; ps.sz[i] = (q.k ? 0.35 : 0.28) + q.a * 0.35;
    }
    ps.upd();
  }
  function drawCon() {
    const tg = target(), B = ms ? (ms.vol > 0 ? ms.vol * RHO / ms.t * 3600 : 0) : 0;
    con.scr.set([`Позиц ${tg.k === 0 ? "0 (сул)" : tg.k}   n ${nf(st.n, 0)} эрг/мин`, `P_e ${nf(st.P, 0)} кВт${tg.lim ? "  УТААНЫ ХЯЗГААР" : ""}`,
      ms ? `Хэмжилт ${nf(ms.t, 1)} с  ${nf(ms.vol, 2)}/${ms.V} л` : stable() ? "Тогтвортой — хэмжиж болно" : "Тогтворжиж байна…", ms ? `≈ ${nf(B, 0)} кг/ц` : ""]);
  }
  // зураглал: дулааны зураг (нэг удаа), изолин (marching squares), позицийн шугам, P_max, хэмжсэн цэгүүд
  const AX = { n0: 330, n1: 1030, p0: 0, p1: 2450 };
  let heat = null;
  function mkHeat(W, H, x0, x1, y0, y1) {
    const [cv, c] = canvas(W, H), cs = 10, nx = Math.ceil((x1 - x0) / cs), ny = Math.ceil((y1 - y0) / cs), G = [];
    for (let j = 0; j <= ny; j++) { const row = []; for (let i = 0; i <= nx; i++) {
      const n = lerp(AX.n0, AX.n1, (i * cs) / (x1 - x0)), Pv = lerp(AX.p1, AX.p0, (j * cs) / (y1 - y0)); row.push(Pv > 40 && Pv <= enPmax(n) ? unitB(n, Pv) * 1000 / Pv : NaN); } G.push(row); }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const g = G[j][i]; if (!Number.isFinite(g)) continue; const t = clamp((g - 198) / 62, 0, 1);
      c.fillStyle = `hsl(${Math.round(135 * (1 - t))},62%,${Math.round(30 + 12 * t)}%)`; c.fillRect(x0 + i * cs, y0 + j * cs, cs + 0.5, cs + 0.5); }
    c.lineWidth = 2; c.strokeStyle = "rgba(255,255,255,.85)"; c.font = F(17, 800); c.fillStyle = "#ffffff"; c.textAlign = "center"; c.textBaseline = "middle";
    for (const lvl of [200, 203, 207, 212, 220, 235, 260]) {
      let lab = 0;
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const a = G[j][i], b = G[j][i + 1], cc = G[j + 1][i + 1], d = G[j + 1][i]; if (![a, b, cc, d].every(Number.isFinite)) continue;
        const pts = [], X0 = x0 + i * cs, Y0 = y0 + j * cs, cut = (p, q) => (lvl - p) / (q - p);
        if ((a > lvl) !== (b > lvl)) pts.push([X0 + cs * cut(a, b), Y0]); if ((b > lvl) !== (cc > lvl)) pts.push([X0 + cs, Y0 + cs * cut(b, cc)]);
        if ((d > lvl) !== (cc > lvl)) pts.push([X0 + cs * cut(d, cc), Y0 + cs]); if ((a > lvl) !== (d > lvl)) pts.push([X0, Y0 + cs * cut(a, d)]);
        for (let k = 0; k + 1 < pts.length; k += 2) { c.beginPath(); c.moveTo(pts[k][0], pts[k][1]); c.lineTo(pts[k + 1][0], pts[k + 1][1]); c.stroke(); }
        if (pts.length >= 2 && lab++ === 6) { c.fillStyle = "rgba(15,23,42,.75)"; c.fillRect(pts[0][0] - 22, pts[0][1] - 11, 44, 22); c.fillStyle = "#fff"; c.fillText(String(lvl), pts[0][0], pts[0][1]); }
      }
    }
    return cv;
  }
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H, x0 = 92, x1 = W - 30, y0 = 70, y1 = H - 64;
    const xn = (n) => x0 + (n - AX.n0) / (AX.n1 - AX.n0) * (x1 - x0), yp = (p) => y1 - (p - AX.p0) / (AX.p1 - AX.p0) * (y1 - y0);
    c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
    txt(c, "Түлшний зураглал g_e(n, P_e), г/кВт·ц", 24, 32, { f: F(30, 800), c: "#e2e8f0" });
    txt(c, mapOn ? "изолин — загварын зураглал" : `хэмжсэн цэг ${meas.filter((m) => m.P > 5).length} · зураглал байгуулаагүй`, W - 24, 32, { f: F(21, 700), c: mapOn ? "#86efac" : "#fbbf24", a: "right" });
    if (mapOn) { if (mapDirty || !heat) { heat = mkHeat(W, H, x0, x1, y0, y1); mapDirty = false; } c.drawImage(heat, 0, 0); }
    c.strokeStyle = "#334155"; c.lineWidth = 1;
    for (let n = 400; n <= 1000; n += 100) { line(c, xn(n), y0, xn(n), y1, "rgba(148,163,184,.22)", 1); txt(c, String(n), xn(n), y1 + 20, { f: F(18, 600), c: "#94a3b8", a: "center" }); }
    for (let p = 0; p <= 2400; p += 400) { line(c, x0, yp(p), x1, yp(p), "rgba(148,163,184,.22)", 1); txt(c, String(p), x0 - 10, yp(p), { f: F(18, 600), c: "#94a3b8", a: "right" }); }
    txt(c, "n, эрг/мин", (x0 + x1) / 2, H - 16, { f: F(19, 700), c: "#cbd5e1", a: "center" }); c.save(); c.translate(22, (y0 + y1) / 2); c.rotate(-Math.PI / 2); txt(c, "P_e, кВт", 0, 0, { f: F(19, 700),
      c: "#cbd5e1", a: "center" }); c.restore();
    c.strokeStyle = "#f87171"; c.lineWidth = 4; c.setLineDash([12, 8]); c.beginPath(); for (let n = 350; n <= 1000; n += 10) { const y = yp(enPmax(n)); n === 350 ? c.moveTo(xn(n), y) : c.lineTo(xn(n),
      y); } c.stroke(); c.setLineDash([]);
    txt(c, "утааны хязгаар P_max(n)", xn(560), yp(enPmax(560)) - 22, { f: F(18, 800), c: "#fca5a5", a: "center" });
    c.strokeStyle = "#e2e8f0"; c.lineWidth = 3; c.beginPath(); for (let k = 0; k <= 15; k++) { const x = xn(enN(k)), y = yp(enPpos(k)); k ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
    for (let k = 0; k <= 15; k++) { c.fillStyle = "#e2e8f0"; c.beginPath(); c.arc(xn(enN(k)), yp(enPpos(k)), 5, 0, TAU); c.fill(); if (k % 3 === 0) txt(c, String(k), xn(enN(k)) + 10, yp(enPpos(k)) + 14,
      { f: F(16, 800), c: "#e2e8f0" }); }
    for (const m of meas) { if (!(m.P > 5) || !Number.isFinite(m.ge)) continue; const t = clamp((m.ge - 198) / 62, 0, 1);
      c.fillStyle = `hsl(${Math.round(135 * (1 - t))},80%,55%)`; c.strokeStyle = "#0f172a"; c.lineWidth = 2; c.beginPath(); c.arc(xn(m.n), yp(m.P), 10, 0, TAU); c.fill(); c.stroke();
      txt(c, String(Math.round(m.ge)), xn(m.n) + 13, yp(m.P) - 12, { f: F(17, 800), c: "#f8fafc" }); }
    c.strokeStyle = "#facc15"; c.lineWidth = 3; c.beginPath(); c.arc(xn(st.n), yp(st.P), 15, 0, TAU); c.stroke(); line(c, xn(st.n) - 22, yp(st.P), xn(st.n) + 22, yp(st.P), "#facc15", 2); line(c, xn(st.n),
      yp(st.P) - 22, xn(st.n), yp(st.P) + 22, "#facc15", 2);
    mon.refresh(); monDirty = false;
  }

  /* ---- хэмжилт ---- */
  function msStart() {
    if (ms) { X.note("Хэмжилт явагдаж байна"); return; }
    const tg = target(), r = rng((seed ^ Math.imul(0x9E3779B1, ++nMs)) >>> 0);
    ms = { t: 0, vol: 0, Pi: 0, ni: 0, k: tg.k, ld: num(P.ld, 30, 115, 100), V: num(+P.vol, 0.2, 2, 0.5), stab: stable(), e1: 0.15 * r.g(), e2: 0.15 * r.g(), ew: 0.004 * r.g() };
    if (!ms.stab) X.note("Анхаар: горим тогтворжоогүй байхад хэмжилт эхэллээ — үр дүн буруу гарч болно", true);
    X.step(0);
  }
  function msEnd() {
    const t = Math.max(0.3, ms.t + ms.e2 - ms.e1), B = ms.V * RHO / t * 3600, Pm = ms.Pi / Math.max(1e-6, ms.t) * (1 + ms.ew), n = ms.ni / Math.max(1e-6, ms.t), ge = Pm > 5 ? B * 1000 / Pm : NaN;
    const m = { k: ms.k, ld: ms.ld, n: rnd(n, 1), P: rnd(Pm, 1), B: rnd(B, 2), ge: Number.isFinite(ge) ? rnd(ge, 1) : NaN, t: rnd(t, 2), V: ms.V, ok: ms.stab };
    meas.push(m); if (meas.length > 40) meas.shift();
    X.row(["Стенд", ms.k === 0 ? "сул явалт" : `${ms.k} (${ms.ld}%)`, Math.round(n), Math.round(Pm), ms.V, rnd(t, 1), rnd(B, 1), Number.isFinite(ge) ? Math.round(ge) : "—", "—",
      !ms.stab ? "тогтворжоогүй" : t < 10 ? "хугацаа богино (< 10 с)" : "тогтвортой"]);
    X.note(`B = V·ρ/t = ${ms.V}·${RHO}/${nf(t, 1)} с·3600 = ${nf(B, 1)} кг/ц${Number.isFinite(ge) ? `, g_e = ${nf(ge, 0)} г/кВт·ц` : " (сул явалт)"}`);
    ms = null; refill = 0; monDirty = true; X.step(meas.length >= 6 ? 1 : 0); setChart();
  }
  function buildMap() {
    const good = meas.filter((m) => m.P > 5 && m.ok), off = good.filter((m) => Math.abs(m.ld - 100) >= 15);
    if (good.length < 6 || off.length < 2) { X.note(`Зураглалд дор хаяж 6 тогтвортой цэг (одоо ${good.length}), үүнээс позицийн шугамаас гадуур (ачаалал ≤ 85% эсвэл ≥ 115%) 2 цэг (одоо ${off.length}) ` +
      `хэрэгтэй`, true); return; }
    mapOn = true; mapDirty = true; monDirty = true; X.step(2); setChart();
    const pl = []; for (let k = 1; k <= 15; k++) pl.push([enPpos(k), unitB(enN(k), enPpos(k)) * 1000 / enPpos(k)]); const mn = pl.reduce((a, b) => b[1] < a[1] ? b : a);
    X.note(`Зураглал байгуулав: позицийн шугам дээр g_e,min ≈ ${nf(mn[1], 0)} г/кВт·ц (${nf(mn[0], 0)} кВт); арлын төв нь шугамаас дээш — бага эргэлт, их ачаалал`);
  }
  function recTrain() {
    const v = num(P.v, 20, 100, 50), r = trainAt(v);
    if (!r.ok) { X.note(`${v} км/ц-д тэнцвэрийн горим боломжгүй: шаардлагатай ${nf(r.Pe, 0)} кВт > ${DE.Pn} кВт (секц тутамд)`, true); return; }
    recE = recE.filter((q) => !(q.v === v && q.Q === r.Q && q.i === r.i && q.sec === r.sec)); recE.push({ v, Q: r.Q, i: r.i, sec: r.sec, e: rnd(r.e, 3) }); if (recE.length > 30) recE.shift();
    X.row(["Галт тэрэг", `v = ${v} км/ц`, Math.round(r.n), Math.round(r.Pe * r.nw), "—", "—", rnd(r.B, 1), Number.isFinite(r.ge) ? Math.round(r.ge) : "—", rnd(r.e, 2), `Q ${r.Q} т, i ${r.i}‰, ${r.nw} секц ажиллав`]);
    X.step(3); setChart();
  }
  function pickOpt() {
    const v = num(P.v, 20, 100, 50), Q = num(P.Q, 2000, 7000, 5000), i = num(P.i, 0, 8, 0), sec = oneOf(P.sec, Object.keys(SECN), "both"), b = vOpt(Q, i, sec);
    vSel = { v, Q, i, sec }; X.step(4); setChart();
    if (b) X.note(`Сонгосон хурд ${v} км/ц: e = ${nf(trainAt(v).e, 2)} кг/10⁴ т·км (оновчтой ${nf(b.v, 1)} км/ц, e_min = ${nf(b.e, 2)})`, Math.abs(v - b.v) > 5);
  }
  function setChart() {
    const cv = P.cv;
    if (cv === "B") {
      X.chartCfg({ x: "P_e, кВт", y: "B, кг/ц", type: "scatter", fit: true, legend: true, series: [{ n: "Хэмжсэн B (Виллансын шугам)", c: "#dc2626" }], lines: [], xr: [0, 2400], yr: null });
      X.plotSet(0, meas.filter((m) => m.ok).map((m) => [m.P, m.B]).sort((a, b) => a[0] - b[0]));
    } else if (cv === "e") {
      const Q = num(P.Q, 2000, 7000, 5000), i = num(P.i, 0, 8, 0), sec = oneOf(P.sec, Object.keys(SECN), "both"), mine = recE.filter((q) => q.Q === Q && q.i === i && q.sec === sec).sort((a, b) => a.v - b.v);
      const lines = [{ x: num(P.v, 20, 100, 50), n: "v", c: "#64748b" }]; if (vSel && vSel.Q === Q && vSel.i === i && vSel.sec === sec) { const b = vOpt(Q, i, sec); if (b) lines.push({ x: b.v, n: "v_опт",
        c: "#16a34a" }); }
      X.chartCfg({ x: "v, км/ц", y: "e, кг/10⁴ т·км брутто", type: "both", fit: false, series: [{ n: "Бүртгэсэн", c: "#2563eb" }, { n: "Загвар (≥ 4 цэгийн дараа)", c: "#94a3b8" }], lines, xr: [10, 100], yr: null });
      X.plotSet(0, mine.map((q) => [q.v, q.e]));
      const mdl = []; if (mine.length >= 4) for (let v = 10; v <= 100; v += 5) { const r = trainAt(v, Q, i, sec); if (r.ok) mdl.push([v, rnd(r.e, 3)]); } X.plotSet(1, mdl);
    } else {
      X.chartCfg({ x: "P_e, кВт", y: "g_e, г/кВт·ц", type: "both", fit: false, series: [{ n: "Позицийн шугам дээр", c: "#2563eb" }, { n: "Бусад ачаалал", c: "#f59e0b" }, { n: "Позицийн шугам (загвар)",
        c: "#94a3b8" }], lines: [], xr: [0, 2400], yr: null });
      X.plotSet(0, meas.filter((m) => m.ok && m.P > 5 && Math.abs(m.ld - 100) < 15 && Number.isFinite(m.ge)).map((m) => [m.P, m.ge]).sort((a, b) => a[0] - b[0]));
      X.plotSet(1, meas.filter((m) => m.ok && m.P > 5 && Math.abs(m.ld - 100) >= 15 && Number.isFinite(m.ge)).map((m) => [m.P, m.ge]).sort((a, b) => a[0] - b[0]));
      const mdl = []; if (mapOn) for (let k = 1; k <= 15; k++) mdl.push([rnd(enPpos(k), 1), rnd(unitB(enN(k), enPpos(k)) * 1000 / enPpos(k), 1)]); X.plotSet(2, mdl);
    }
  }
  function summary() {
    const good = meas.filter((m) => m.ok), ks = new Set(good.map((m) => m.k)), c1 = ks.size >= 6 && ks.has(0);
    const c2 = good.length >= 3 && good.filter((m) => m.t >= 10).length >= 0.8 * good.length, c3 = mapOn;
    const b = vSel ? vOpt(vSel.Q, vSel.i, vSel.sec) : null, c4 = !!(b && Math.abs(vSel.v - b.v) <= 5);
    const c5 = new Set(recE.map((q) => q.v)).size >= 4, id = idle(), c6 = aesOn;
    const sc = (c1 ? 25 : 0) + (c2 ? 10 : 0) + (c3 ? 15 : 0) + (c4 ? 25 : 0) + (c5 ? 15 : 0) + (c6 ? 10 : 0); X.step(5);
    const ln = []; for (let k = 1; k <= 15; k++) ln.push(unitB(enN(k), enPpos(k)) * 1000 / enPpos(k)); const gmin = Math.min(...ln), kmin = ln.indexOf(gmin) + 1;
    const idl = good.find((m) => m.k === 0);
    X.result(`<b>Түлш, эрчим хүчний дүгнэлт — ${sc}/100</b> (${meas.length} стендийн хэмжилт, ${recE.length} тэнцвэрийн горим)<br>` +
      `${ok(c1)} Сул явалт ба дор хаяж 5 позицийг тогтвортой горимд хэмжсэн (${ks.size} позиц)${idl ? `; сул явалт B = ${nf(idl.B, 1)} кг/ц` : ""}.<br>` +
      `${ok(c2)} Хэмжилтийн ≥ 80% нь t ≥ 10 с (секундомерын ±0.2 с алдаа ≤ 2%).<br>` +
      `${ok(c3)} Түлшний зураглал байгуулсан: позицийн шугам дээр g_e,min ≈ ${nf(gmin, 0)} г/кВт·ц (${kmin}-р позиц), бүрэн чадалд ${nf(ln[14], 0)} г/кВт·ц.<br>` +
      `${ok(c4)} Оновчтой хурд: ${vSel ? `сонгосон ${vSel.v} км/ц, тооцоолсон ${b ? nf(b.v, 1) : "—"} км/ц (Q = ${vSel.Q} т, i = ${vSel.i}‰, ${esc(SECN[vSel.sec])})` : "сонгоогүй"}.<br>` +
      `${ok(c5)} e(v) муруйг ≥ 4 хурдаар бүртгэсэн.<br>${ok(c6)} Сул зогсолтыг автоматаар унтраах систем: ${aesOn ? `${nf(id.year, 1)} т/жил хэмнэлт (${nf(id.money, 0)} сая ₮, CO₂ ${nf(id.co2,
        0)} т)` : "үнэлээгүй"}.<br>` +
      `<small>Тайлбар: бага ачаалалд механик ба туслах алдагдал харьцангуй их тул g_e өснө; тэнцвэрийн хурд бага үед тогтмол алдагдал, их үед эсэргүүцлийн v² гишүүн давамгайлж e(v) хотгор хэлбэртэй. Бага ` +
        `ачаалалд нэг секцээр ажиллах нь g_e-г бууруулна.</small>`);
  }

  const g5 = gate(5), g4 = gate(4);
  const I = {
    title: "Түлш, эрчим хүч: дизель-генераторын стенд, түлшний зураглал, 10⁴ т·км брутто-д ногдох түлш",
    goal: "Дизель-генераторын <b>стенд дээр</b> (усан реостатаар ачаалж, түлшийг хэмжүүрийн сав ба секундомероор хэмжиж) позиц бүрийн чадал P<sub>e</sub>, цагийн зарцуулалт B, " +
      "<b>хувийн зарцуулалт g<sub>e</sub></b>-г тодорхойлж <b>түлшний зураглал</b> байгуулах; сул явалтын зарцуулалтыг хэмжих; галт тэрэгний жин Q ба өгсүүр i-д тэнцвэрийн хурдны горимд " +
      "<b>10⁴ т·км брутто-д ногдох түлш e(v)</b>-г тооцож оновчтой хурдыг олох; бага ачаалалд секц унтраах ба сул зогсолтыг автоматаар унтраах хэмнэлтийг үнэлэх.",
    kit: ["2ТЭ116-ийн секцийн дизель-генератор: 1А-5Д49 (V16, 2250 кВт @ 1000 эрг/мин), 15 позиц", "Усан реостат (ачааллын хавтан), ваттметр (±0.4%)", "Түлшний хэмжүүрийн сав 0.2–2 л, секундомер (±0.15 с)",
      "Дизель түлш ρ = 0.84 кг/л (сургалтын)", "Галт тэрэг: 2ТЭ116 (276 т) + 12-132 ачаатай вагон (q₀ = 23.25 т/тэнхлэг)", "Түлшний үнэ 3 600 ₮/кг, CO₂ 3.17 кг/кг (сургалтын)"],
    theory: "<p><b>Стенд:</b> B = V·ρ·3600/t (кг/ц), g<sub>e</sub> = 1000·B/P<sub>e</sub> (г/кВт·ц). Позиц k-д n<sub>k</sub> = 350 + 650k/15 эрг/мин, P<sub>k</sub> ≈ 2250(n<sub>k</sub>/1000)<sup>2.3</sup> кВт " +
      "(позицийн шугам). " +
      "Чадлыг усан реостатаар өөрчилж позицийн шугамаас гадуурх цэгүүдийг авна. Зарцуулалт B = g<sub>i</sub>(n, P)·(P<sub>e</sub> + P<sub>м</sub>(n))/1000 — механик ба туслах алдагдал P<sub>м</sub> ∝ n<sup>1.7</sup> " +
      "нь бага ачаалалд g<sub>e</sub>-г өсгөнө; P<sub>max</sub>(n) (утааны хязгаар)-т ойртоход агаарын илүүдэл λ буурч g<sub>i</sub> өснө. B(P<sub>e</sub>) бараг шулуун (<b>Виллансын шугам</b>): огтлол — сул " +
        "явалтын алдагдал.</p>" +
      "<p><b>Галт тэрэг:</b> тэнцвэрийн хурдад F<sub>k</sub> = [P·w′<sub>0</sub> + Q·w″<sub>0</sub> + (P + Q)·i]·g/1000 кН; w′<sub>0</sub> = 1.9 + 0.008v + 0.00025v², " +
      "w″<sub>0</sub> = 0.7 + (3 + 0.09v + 0.002v²)/q<sub>0</sub> Н/кН (ПТР-ийн хэлбэр). Дизелийн чадал P<sub>e</sub> = F<sub>k</sub>·v/(3.6·η<sub>д</sub>) + P<sub>туслах</sub> (η<sub>д</sub> = 0.80, 60 кВт/секц); " +
      "<b>e = 10⁴·B/(Q·v)</b> кг/10⁴ т·км брутто. Бага хурдад тогтмол алдагдал, их хурдад v² эсэргүүцэл давамгайлж e(v) хамгийн бага утгатай (оновчтой хурд). Бүх коэффициент сургалтын.</p>" +
      "<p><b>Сул зогсолт:</b> хоёр секцийн сул явалт 2·B<sub>0</sub>; автомат систем T<sub>агаар</sub>-аас хамааран хугацааны f<sub>off</sub> хэсэгт унтрааж, хөргөх шингэнийг халаахаар дахин асаана (асаалт " +
        "бүр ≈ 0.35 кг).</p>",
    safety: "Стендийн туршилтыг зөвхөн тоосон хашлагатай талбайд хийнэ: эргэлдэх маховик, гол, сэнсний ойролцоо зогсохгүй; усан реостат 1 кВ хүртэлх хүчдэлтэй тул хавтанд хүрэхгүй, " +
      "газардлагыг шалгана; яндангийн хий, уурын ойролцоо ажиллахдаа агааржуулалтыг асаана; түлшний хэмжүүрийн савыг дүүргэхдээ ил гал, оч гаргахгүй, асгарсан түлшийг шууд арчина; " +
      "утааны хязгаарт удаан ажиллуулахгүй (цилиндр хэт халах).",
    steps: ["Позиц бүрд горим тогтворжсны дараа «Түлш хэмжих»: сул явалт ба 5+ позиц", "Ачааллыг 70% / 115% болгож позицийн шугамаас гадуурх 2+ цэг хэмжиж «Зураглал байгуулах»",
      "g_e(P) ба B(P) (Виллансын шугам) графикийг шинжил", "Галт тэрэгний Q, i-г сонгож 4+ хурдаар «Тэнцвэрийн горимыг бүртгэх»",
        "e(v)-ийн хамгийн бага цэгийг олж «Оновчтой хурд гэж сонгох»; секц унтраах горимтой харьцуул",
      "Сул зогсолтын автомат унтраалтыг асааж хэмнэлтийг үнэлээд «Дүгнэлт»"],
    params: [
      { k: "pos", n: "Хянагчийн позиц", u: "", min: 0, max: 15, step: 1, v: 8 },
      { k: "ld", n: "Реостатын ачаалал (позицийн нэрлэсэн чадлаас)", u: "%", min: 30, max: 115, step: 5, v: 100 },
      { k: "vol", n: "Хэмжүүрийн савны эзэлхүүн V", opts: [["0.2", "0.2 л"], ["0.5", "0.5 л"], ["1", "1 л"], ["2", "2 л"]], v: "0.5" },
      { k: "spd", n: "Хугацааны хурдасгал", opts: [["1", "1× (бодит)"], ["5", "5×"], ["20", "20×"]], v: "5" },
      { k: "Q", n: "Галт тэрэгний жин Q (брутто)", u: "т", min: 2000, max: 7000, step: 100, v: 5000 },
      { k: "i", n: "Өгсүүр i", u: "‰", min: 0, max: 8, step: 0.5, v: 0 },
      { k: "v", n: "Тэнцвэрийн хурд v", u: "км/ц", min: 20, max: 100, step: 1, v: 50 },
      { k: "sec", n: "Секцийн горим", opts: Object.entries(SECN), v: "both" },
      { k: "idl", n: "Сул зогсолт (хоногт)", u: "ц", min: 0, max: 16, step: 0.5, v: 6 },
      { k: "T0", n: "Агаарын температур", u: "°C", min: -40, max: 30, step: 1, v: -15 },
      { k: "aes", n: "Сул зогсолтыг автоматаар унтраах систем", bool: true, v: false },
      { k: "cv", n: "График", opts: [["ge", "g_e(P_e) — хувийн зарцуулалт"], ["B", "B(P_e) — Виллансын шугам"], ["e", "e(v) — 10⁴ т·км-ийн түлш"]], v: "ge" },
    ],
    actions: [{ k: "meas", n: "Түлш хэмжих", icon: "timer", pri: true }, { k: "map", n: "Зураглал байгуулах", icon: "chart" }, { k: "rec", n: "Тэнцвэрийн горимыг бүртгэх", icon: "rec" },
      { k: "opt", n: "Оновчтой хурд гэж сонгох", icon: "target" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "P_e, кВт", y: "g_e, г/кВт·ц", type: "both", series: [{ n: "Позицийн шугам дээр" }, { n: "Бусад ачаалал" }, { n: "Позицийн шугам (загвар)" }] },
    cols: ["Төрөл", "Позиц / v", "n, эрг/мин", "P_e, кВт", "V, л", "t, с", "B, кг/ц", "g_e, г/кВт·ц", "e, кг/10⁴ т·км", "Тайлбар"],
    view: { pos: [0.3, 9.2, 17.2], target: [0, 1.1, -0.2] },
    reset() { seed = newSeed(); initSeed(); ms = null; meas = []; mapOn = false; recE = []; vSel = null; aesOn = !!P.aes; nMs = 0; refill = 1; const tg = target(); st.n = tg.n; st.P = tg.P;
      X.clearRows(); X.result(null); setChart(); drawMon(); drawCon(); },
    onParam(k) {
      if ((k === "pos" || k === "ld") && ms) { ms = null; refill = 0; X.note("Позиц / ачаалал өөрчлөгдсөн тул хэмжилт тасарлаа — горим тогтворжсны дараа дахин хэмжинэ", true); }
      if (k === "aes" && P.aes && num(P.idl, 0, 16, 6) > 0) { aesOn = true; X.step(5); }
      if (k === "cv" || k === "Q" || k === "i" || k === "sec" || k === "v") setChart();
      monDirty = true; drawCon();
    },
    onAction(k) {
      if (k === "meas") msStart(); else if (k === "map") buildMap(); else if (k === "rec") recTrain(); else if (k === "opt") pickOpt(); else if (k === "chk") summary();
      monDirty = true; drawCon();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); const sp = num(+P.spd, 1, 20, 5), tt = dt * sp, ns = Math.max(1, Math.ceil(tt / 0.02)), h = tt / ns;
      const n0 = st.n, p0 = st.P;
      for (let j = 0; j < ns; j++) { stStep(h); if (ms) { const B = unitB(st.n, st.P); ms.vol += B / RHO / 3600 * h; ms.t += h; ms.Pi += st.P * h; ms.ni += st.n * h; if (ms.vol >= ms.V) { msEnd(); } } }
      if (!ms && refill < 1) refill = Math.min(1, refill + dt / 1.5);
      if (st.n !== n0 || st.P !== p0) monDirty = true;
      draw3(dt); if (g5(dt)) drawCon(); if (monDirty && g4(dt)) drawMon();
    },
    read() {
      const tg = target(), lm = meas[meas.length - 1], v = num(P.v, 20, 100, 50), r = trainAt(v), id = idle();
      return [["Позиц / ачаалал", tg.k === 0 ? "сул явалт" : `${tg.k} · ${num(P.ld, 30, 115, 100)}%`], ["Эргэлт n", nf(st.n, 0), "эрг/мин"], ["Чадал P_e (ваттметр)", nf(st.P,
        0) + (tg.lim ? " — утааны хязгаар" : ""), "кВт"],
        ["Хэмжилт", ms ? `${nf(ms.t, 1)} с · ${nf(ms.vol, 2)}/${ms.V} л` : stable() ? "бэлэн" : "горим тогтворжиж байна"],
        ["Сүүлийн хэмжилт B / g_e", lm ? `${nf(lm.B, 1)} кг/ц · ${Number.isFinite(lm.ge) ? nf(lm.ge, 0) + " г/кВт·ц" : "сул явалт"}` : "—"],
        ["Тэнцвэрийн горим F_k / P_e", r.ok ? `${nf(r.F, 0)} кН · ${nf(r.Pe, 0)} кВт × ${r.nw} секц` : `боломжгүй (${nf(r.Pe, 0)} кВт/секц)`],
        ["e (10⁴ т·км брутто)", r.ok ? nf(r.e, 2) : "—", "кг"], ["100 км-т: хугацаа · түлш", r.ok ? `${nf(6000 / v, 0)} мин · ${nf(r.B * 100 / v, 0)} кг` : "—"],
        ["Сул зогсолтын хэмнэлт", P.aes ? `${nf(id.year, 1)} т/жил · ${nf(id.money, 0)} сая ₮` : `систем унтраалттай (сул явалт ${nf(id.Bi, 1)} кг/ц)`]];
    },
    busy: () => !!ms,
    snap: () => ({ seed, n: rnd(st.n, 2), P: rnd(st.P, 2), ms: ms ? { t: rnd(ms.t, 3), vol: rnd(ms.vol, 5), Pi: rnd(ms.Pi, 1), ni: rnd(ms.ni, 1), k: ms.k, ld: ms.ld, V: ms.V, stab: ms.stab, e1: rnd(ms.e1, 4),
      e2: rnd(ms.e2, 4), ew: rnd(ms.ew, 5) } : null,
      meas: meas.map((m) => [m.k, m.ld, m.n, m.P, m.B, Number.isFinite(m.ge) ? m.ge : -1, m.t, m.V, m.ok ? 1 : 0]), map: mapOn, rec: recE.map((q) => [q.v, q.Q, q.i, q.sec, q.e]), sel: vSel ? [vSel.v, vSel.Q,
        vSel.i, vSel.sec] : null,
      aes: aesOn, nMs, rf: rnd(refill, 3) }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = (num(s.seed, 1, 4294967295, seed) >>> 0) || 1; initSeed();
      st.n = num(s.n, DE.n0, DE.nn, DE.n0); st.P = num(s.P, 0, 2500, 0); nMs = Math.round(num(s.nMs, 0, 1e6, 0)); refill = num(s.rf, 0, 1, 1);
      const q = s.ms && typeof s.ms === "object" ? s.ms : null;
      ms = q ? { t: num(q.t, 0, 1e4, 0), vol: num(q.vol, 0, 3, 0), Pi: num(q.Pi, 0, 1e8, 0), ni: num(q.ni, 0, 1e8, 0), k: Math.round(num(q.k, 0, 15, 0)), ld: num(q.ld, 30, 115, 100),
        V: num(q.V, 0.2, 2, 0.5), stab: !!q.stab, e1: num(q.e1, -1, 1, 0), e2: num(q.e2, -1, 1, 0), ew: num(q.ew, -0.05, 0.05, 0) } : null;
      meas = (Array.isArray(s.meas) ? s.meas.slice(-40) : []).filter(Array.isArray).map((a) => ({ k: Math.round(num(a[0], 0, 15, 0)), ld: num(a[1], 30, 115, 100), n: num(a[2], 0, 1200, 350),
        P: num(a[3], 0, 3000, 0), B: num(a[4], 0, 1000, 0), ge: num(a[5], -1, 5000, -1) < 0 ? NaN : num(a[5], 0, 5000, 0), t: num(a[6], 0, 1e4, 0), V: num(a[7], 0.2, 2, 0.5), ok: !!a[8] }));
      mapOn = !!s.map; aesOn = !!s.aes;
      recE = (Array.isArray(s.rec) ? s.rec.slice(-30) : []).filter(Array.isArray).map((a) => ({ v: num(a[0], 20, 100, 50), Q: num(a[1], 2000, 7000, 5000), i: num(a[2], 0, 8, 0), sec: oneOf(a[3],
        Object.keys(SECN), "both"), e: num(a[4], 0, 1e4, 0) }));
      const sl = Array.isArray(s.sel) ? s.sel : null; vSel = sl ? { v: num(sl[0], 20, 100, 50), Q: num(sl[1], 2000, 7000, 5000), i: num(sl[2], 0, 8, 0), sec: oneOf(sl[3], Object.keys(SECN), "both") } : null;
      mapDirty = true; monDirty = true; setChart(); drawMon(); drawCon();
    },
    dispose() {},
  };
  return I;
};

/* ======================= vib — чичиргээ, доргилт: 4 чөлөөт хэмжээст босоо загвар, Sperling-ийн W, k_д ======================= */
// mc — пүршин дээрх их биеийн масс [хоосон, ачаатай] (кг), Lc — их биеийн урт, L — тэргэнцрийн төв хоорондын зайн хагас, a — тэргэнцрийн
// тэнхлэг хоорондын зайн хагас (м), mb — тэргэнцрийн масс, k1/c1 — 1-р шатлал (тэргэнцэр бүрд), k2 — 2-р шатлалын хатуулаг [хоосон, ачаатай] (Н/м);
// W — Sperling-ийн үнэлгээний босго [сайн, хангалттай, хязгаар], kd — k_д-ийн хязгаар, sc — загварын масштаб (м/дм) — бүгд сургалтын утга
const VC = {
  pas: { n: "Купе вагон (2 шатлалт пүрш)", sh: "купе вагон", ld: ["хоосон", "зорчигчидтой"], mc: [42e3, 48e3], Lc: 26.0, L: 8.5, a: 1.2, mb: 6.5e3, k1: 4.0e6, c1: 4e4,
    k2: [1.6e6, 1.6e6], vmax: 160, W: [2.5, 3.0, 3.5], kd: 0.25, sc: 2.45 },
  frt: { n: "Хагас вагон 12-132 (18-100 тэрэг)", sh: "хагас вагон", ld: ["хоосон", "ачаатай"], mc: [12.5e3, 84e3], Lc: 13.9, L: 4.325, a: 0.925, mb: 4.8e3, k1: 30e6, c1: 6e4,
    k2: [4.0e6, 8.0e6], vmax: 120, W: [3.25, 3.75, 4.0], kd: 0.5, sc: 1.6 },
};
const TQ = { ideal: ["Идеал (зөвхөн заадал)", 0], good: ["Сайн", 0.2095], mid: ["Дунд", 0.5376], poor: ["Муу", 1.0181] }; // A_v, см²·рад/м (сургалтын)
const VLP = 2000, VDX = 0.1, VNP = 20000;
// замын босоо тэгш бус байдлын нэгж профайл (A_v = 1): үелэх (2000 м), долгионы урт 2–120 м, S(Ω) = 0.25·A_v·Ω_c²/(Ω²(Ω² + Ω_c²))
function vProfile(seed) {
  const r = rng(seed), Oc = 0.8245, K = 64, ms = []; let last = 0;
  for (let k = 0; k < K; k++) { let m = Math.round(17 * Math.pow(1000 / 17, k / (K - 1))); if (m <= last) m = last + 1; ms.push(m); last = m; }
  const comp = ms.map((m, k) => { const Om = TAU * m / VLP, dO = TAU * ((ms[Math.min(K - 1, k + 1)] - ms[Math.max(0, k - 1)]) / (k === 0 || k === K - 1 ? 1 : 2)) / VLP;
    const S = 0.25 * Oc * Oc / (Om * Om * (Om * Om + Oc * Oc)); return [Om, Math.sqrt(2 * S * dO) / 100, r() * TAU]; });
  const pr = new Float32Array(VNP + 1);
  for (let j = 0; j <= VNP; j++) { const s = j * VDX; let w = 0; for (const c of comp) w += c[1] * Math.sin(c[0] * s + c[2]); pr[j] = w; }
  return pr;
}
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = -TAU / len, wr = Math.cos(ang), wi = Math.sin(ang), h = len >> 1;
    for (let i = 0; i < n; i += len) { let cr = 1, ci = 0; for (let j = 0; j < h; j++) { const a = i + j, b = a + h, xr = re[b] * cr - im[b] * ci, xi = re[b] * ci + im[b] * cr;
      re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } }
  }
}
const FW = (f) => f < 5.9 ? 0.325 * f * f : f < 20 ? 400 / (f * f) : 1; // Sperling-ийн босоо жинлэх функц
// Sperling: 0.5 Гц-ийн зурвас бүрийн далайц a_b (см/с²) → W = 0.896·(Σ a_b³·F(f)/f)^0.1
function sperling(acc, fs) {
  const N = acc.length, re = new Float64Array(N), im = new Float64Array(N); let mean = 0; for (let i = 0; i < N; i++) mean += acc[i]; mean /= N;
  for (let i = 0; i < N; i++) re[i] = acc[i] - mean; fft(re, im);
  const df = fs / N, bands = []; let S = 0, pk = 0, fpk = 0;
  for (let b = 0; b < 59; b++) { const f0 = 0.5 + b * 0.5; let e = 0;
    for (let k = Math.ceil(f0 / df); k * df < f0 + 0.5 && k < N / 2; k++) { const am = 2 * Math.hypot(re[k], im[k]) / N; e += am * am; if (am > pk) { pk = am; fpk = k * df; } }
    const ab = Math.sqrt(e) * 100, fm = f0 + 0.25; S += ab * ab * ab * FW(fm) / fm; bands.push(ab); }
  return { W: S > 0 ? 0.896 * Math.pow(S, 0.1) : 0, bands, fpk };
}

M.vib = (X) => {
  const P = X.p, H = 0.002, FS = 100, NREC = 1024, VE = 40;
  let seed = newSeed(), PR = vProfile(seed), runs = [], sw = null, ans = null, rec = null, spec = null, lastR = null;
  const S = { s: 0, zc: 0, vc: 0, ph: 0, wp: 0, z1: 0, v1: 0, z2: 0, v2: 0, w1: 0, w2: 0, ac: 0, F2a: 0, F2b: 0, ang: 0 };
  const ring = new Float32Array(600); let rp = 0, sub = 0;
  const car = () => VC[oneOf(P.car, Object.keys(VC), "pas")];
  function cfg() {
    const V = car(), li = P.ld === "e" ? 0 : 1, mc = V.mc[li], k2 = V.k2[li] * num(P.kx, 50, 200, 100) / 100, zt = num(P.zt, 5, 50, 15) / 100;
    return { V, li, mc, k2, c2: 2 * zt * Math.sqrt(k2 * mc / 2), k1: V.k1, c1: V.c1, mb: V.mb, L: V.L, a: V.a, J: mc * (V.Lc * V.Lc / 12 + 1) * 0.85,
      Av: TQ[oneOf(P.q, Object.keys(TQ), "good")][1], jt: !!P.jt, jd: num(P.jd, 1, 10, 5) };
  }
  const prof = (s, C) => {
    const u = ((s % VLP) + VLP) % VLP / VDX, j = Math.floor(u), f = u - j; let w = Math.sqrt(C.Av) * (PR[j] + (PR[j + 1] - PR[j]) * f);
    if (C.jt) { const xj = ((s % 25) + 25) % 25, d = Math.min(xj, 25 - xj); if (d < 2.5) w -= C.jd * 1e-3 * 0.5 * (1 + Math.cos(Math.PI * d / 2.5)); }
    return w;
  };
  const wIn = (s, C) => (prof(s + C.a, C) + prof(s - C.a, C)) / 2;
  function sInit(Q, C, s0) { Q.s = s0; Q.w1 = wIn(s0 + C.L, C); Q.w2 = wIn(s0 - C.L, C); Q.z1 = Q.w1; Q.z2 = Q.w2; Q.zc = (Q.w1 + Q.w2) / 2; Q.ph = (Q.w1 - Q.w2) / (2 * C.L); Q.vc = Q.wp = Q.v1 = Q.v2 = 0; }
  function vstep(Q, C, v, h) {
    Q.s += v * h; const w1 = wIn(Q.s + C.L, C), w2 = wIn(Q.s - C.L, C), d1 = (w1 - Q.w1) / h, d2 = (w2 - Q.w2) / h; Q.w1 = w1; Q.w2 = w2;
    const F2a = C.k2 * (Q.zc + C.L * Q.ph - Q.z1) + C.c2 * (Q.vc + C.L * Q.wp - Q.v1), F2b = C.k2 * (Q.zc - C.L * Q.ph - Q.z2) + C.c2 * (Q.vc - C.L * Q.wp - Q.v2);
    const F1a = C.k1 * (Q.z1 - w1) + C.c1 * (Q.v1 - d1), F1b = C.k1 * (Q.z2 - w2) + C.c1 * (Q.v2 - d2);
    const ac = (-F2a - F2b) / C.mc; Q.vc += ac * h; Q.wp += C.L * (-F2a + F2b) / C.J * h; Q.v1 += (F2a - F1a) / C.mb * h; Q.v2 += (F2b - F1b) / C.mb * h;
    Q.zc += Q.vc * h; Q.ph += Q.wp * h; Q.z1 += Q.v1 * h; Q.z2 += Q.v2 * h; Q.ac = ac; Q.F2a = F2a; Q.F2b = F2b;
  }
  // бичлэгээс үзүүлэлт: W, k_д, Δ₂ (2-р шатлалын динамик суулт), a_max, давамгай давтамж
  function metrics(acc, C, d2, fm) { const sp = sperling(acc, FS); let am = 0; for (let i = 0; i < acc.length; i++) am = Math.max(am, Math.abs(acc[i]));
    return { W: sp.W, kd: fm / (C.mc * GR / 2), d2: d2 * 1000, am, fd: sp.fpk, bands: sp.bands }; }
  // 2-р шатлалын пүршний динамик суулт (их бие ба тэргэнцрийн харьцангуй шилжилт), м
  const dyn2 = (Q, C) => Math.max(Math.abs(Q.zc + C.L * Q.ph - Q.z1), Math.abs(Q.zc - C.L * Q.ph - Q.z2));
  function runAt(vk, C, s0) {
    const Q = { s: 0, zc: 0, vc: 0, ph: 0, wp: 0, z1: 0, v1: 0, z2: 0, v2: 0, w1: 0, w2: 0, ac: 0, F2a: 0, F2b: 0 }, v = vk / 3.6, nsub = Math.round(1 / FS / H);
    sInit(Q, C, s0); for (let i = 0; i < 3000; i++) vstep(Q, C, v, H);
    const acc = new Float64Array(NREC); let d2 = 0, fm = 0;
    for (let k = 0; k < NREC; k++) { for (let j = 0; j < nsub; j++) { vstep(Q, C, v, H); fm = Math.max(fm, Math.abs(Q.F2a), Math.abs(Q.F2b)); d2 = Math.max(d2, dyn2(Q, C)); } acc[k] = Q.ac; }
    return metrics(acc, C, d2, fm);
  }
  const natf = (C) => { const ke = C.k1 * C.k2 / (C.k1 + C.k2); return { fz: Math.sqrt(2 * ke / C.mc) / TAU, fp: Math.sqrt(2 * ke * C.L * C.L / C.J) / TAU }; };
  const ckey = () => [P.car, P.ld, P.kx, P.zt, P.q, P.jt ? 1 : 0, P.jd].join("|");
  const rate = (W, V) => W <= V.W[0] ? "сайн" : W <= V.W[1] ? "хангалттай" : W <= V.W[2] ? "зөвшөөрөгдөх" : "хязгаараас хэтэрсэн";

  /* ---- 3D: зам (дэр мод, зам төмөр — профайлаар), заадал, 2 загвар (купе / хагас вагон), тэргэнцэр, пүрш, мэдрэгч ---- */
  X.add(X.box(16.2, 0.18, 1.7, "#8b857a", { r: 0.95 }), 0, 0, 0);
  const NSL = 80, NRS = 66, RSL = 16 / NRS;
  const slM = imesh(X, boxG(1, 1, 1), own(X, "#5b4636", { r: 0.9 }), NSL), rlM = imesh(X, boxG(1, 1, 1), own(X, "#a1a1aa", { m: 0.8, r: 0.35 }), NRS * 2);
  const jtM = imesh(X, boxG(1, 1, 1), own(X, "#111827", { r: 0.5, m: 0.5 }), 8); X.tag(jtM, "Зам төмрийн заадал (25 м тутамд): суулт — далайцыг томруулав");
  X.tag(rlM, "Зам төмөр: босоо тэгш бус байдал ба шилжилтийг ≈ 40 дахин томруулж харуулав"); const RY = 0.3, GZ = 0.34;
  function mkCar(key) {
    const V = VC[key], sc = V.sc, root = new T.Group(); X.g.add(root);
    const rw = 0.475 / sc, Lb = V.L / sc, ab = V.a / sc, yw = RY + rw, bodyG = new T.Group(); root.add(bodyG);
    const bogs = [], wheels = [], springs = [], dampers = [];
    const helix = []; for (let i = 0; i <= 56; i++) { const a = i / 56 * TAU * 5; helix.push([Math.cos(a) * 0.07, i / 56, Math.sin(a) * 0.07]); }
    const spG = new T.TubeGeometry(new T.CatmullRomCurve3(helix.map((p) => new T.Vector3(...p))), 120, 0.014, 6, false), spM = own(X, "#f59e0b", { m: 0.5, r: 0.4 });
    for (const sd of [1, -1]) {
      const bg = new T.Group(); bg.position.set(sd * Lb, yw, 0); root.add(bg); bogs.push(bg);
      const fr = X.box(2 * ab + rw * 1.6, 0.12, GZ * 2 + 0.2, "#1f2937", { r: 0.6, m: 0.3 }); fr.position.y = -0.06; bg.add(fr);
      for (const ax of [-ab, ab]) { const ws = new T.Group(); ws.position.set(ax, 0, 0); bg.add(ws); wheels.push(ws);
        ws.add(cylZ(X, 0.035, GZ * 2 + 0.3, "#64748b", { m: 0.7 }));
        for (const z of [-GZ, GZ]) { const w = cylZ(X, rw, 0.06, "#334155", { m: 0.75, r: 0.35, seg: 24 }); w.position.z = z; ws.add(w); const sp = X.box(rw * 1.6, 0.03, 0.065, "#cbd5e1"); sp.position.set(0,
          -0.015, z); ws.add(sp); } }
      for (const z of [-GZ - 0.05, GZ + 0.05]) { const s = new T.Mesh(spG, spM); s.position.set(0, 0.06, z); s.userData.h0 = 0.2; bg.add(s); springs.push({ m: s, bg, z });
        const d = X.cyl(0.03, 0.03, 0.2, "#111827", { m: 0.4 }); d.position.set(0.16, 0.06, z); bg.add(d); dampers.push(d); }
      X.tag(fr, key === "pas" ? "Тэргэнцэр: 1-р шатлал (буксын пүрш), 2-р шатлал (бүлүүрийн пүрш ба гидравлик унтраагч)" : "18-100 тэрэг: бүлүүрийн пүршний бүлэг ба үрэлтийн шаантаг (энд — эквивалент унтралт)");
    }
    let load = null; const yb = yw + 0.27;
    if (key === "pas") {
      const L = V.Lc / sc, bd = X.rbox(L, 1.35, 1.27, 0.12, "#166534", { r: 0.5, m: 0.2 }); bd.position.y = yb; bodyG.add(bd);
      for (const z of [-0.64, 0.64]) { const w = X.box(L * 0.86, 0.36, 0.02, "#1e3a5f", { r: 0.15, m: 0.4 }); w.position.set(0, yb + 0.68, z); bodyG.add(w); const st = X.box(L * 0.98, 0.05, 0.02,
        "#facc15"); st.position.set(0, yb + 0.5, z); bodyG.add(st); }
      const rf = X.box(L * 0.98, 0.14, 1.1, "#94a3b8", { r: 0.6 }); rf.position.y = yb + 1.35; bodyG.add(rf); X.tag(bd, "Купе вагоны их бие (пүршин масс m_к, хазайх инерц J)");
    } else {
      const L = V.Lc / sc, fl = X.box(L, 0.18, 1.95, "#3f3f46", { r: 0.6 }); fl.position.y = yb; bodyG.add(fl);
      for (const z of [-0.95, 0.95]) { const w = X.box(L, 1.2, 0.06, "#7c2d12", { r: 0.6, m: 0.2 }); w.position.set(0, yb + 0.18, z); bodyG.add(w); }
      for (const x of [-L / 2, L / 2]) { const w = X.box(0.06, 1.2, 1.95, "#7c2d12", { r: 0.6 }); w.position.set(x, yb + 0.18, 0); bodyG.add(w); }
      const rib = imesh(X, boxG(1, 1, 1), own(X, "#9a3412", { r: 0.6 }), 26, bodyG); for (let i = 0; i < 13; i++) for (const z of [-1, 1]) put(rib, i * 2 + (z > 0 ? 1 : 0), -L / 2 + 0.3 + i * (L - 0.6) / 12,
        yb + 0.18, z * 0.99, 0.07, 1.2, 0.05); U(rib);
      load = X.box(L - 0.2, 0.9, 1.8, "#292524", { r: 0.95 }); load.position.y = yb + 0.5; bodyG.add(load); X.tag(fl, "Хагас вагон 12-132: их биеийн пүршин масс — хоосон 12.5 т, ачаатай 84 т");
    }
    const sens = X.box(0.18, 0.12, 0.12, "#facc15", { e: "#facc15", ei: 0.25 }); sens.position.set(0, yb + 0.2, key === "pas" ? 0.66 : 1.0); bodyG.add(sens); X.tag(sens, "Хурдатгал мэдрэгч (их биеийн шалны төв): z̈(t)");
    return { key, V, sc, root, bodyG, bogs, wheels, springs, dampers, load, rw, yw, yb, Lb, sens };
  }
  const MD = { pas: mkCar("pas"), frt: mkCar("frt") };
  const sensO = new T.Object3D(); X.g.add(sensO); X.label("z̈ мэдрэгч", sensO);
  const scr = stand(X, 10.4, 2.6, 2.75, { px: 1000, bg: "#0b1220" }); X.add(scr.g, 0, 0, -2.7); X.tag(scr.scr.mesh, "Хурдатгалын бичлэг z̈(t), спектр (0.5 Гц-ийн зурвас) ба Sperling-ийн жинлэх функц");
  function draw3(dt) {
    const C = cfg(), md = MD[C.V === VC.pas ? "pas" : "frt"], other = MD[md.key === "pas" ? "frt" : "pas"], sc = md.sc, v = num(P.v, 20, 160, 80) / 3.6;
    md.root.visible = true; other.root.visible = false; if (md.load) md.load.visible = C.li === 1;
    // дүрслэлийн тулгуур — вагоны доорх замын хөвч (урт долгионы налууг хасаж, харьцангуй хөдөлгөөнийг томруулна)
    const m0 = (S.w1 + S.w2) / 2, ps = (S.w1 - S.w2) / (2 * C.L), ty = (s) => VE / sc * (prof(s, C) - m0 - ps * (s - S.s));
    let k = 0; const sp = 0.55 / sc, off = ((S.s / sc) % sp + sp) % sp;
    for (let x = -8 - off; x <= 8 && k < NSL; x += sp) { put(slM, k++, x + sp, 0.18 + ty(S.s + (x + sp) * sc), 0, 0.1, 0.06, 1.15); } for (; k < NSL; k++) hide(slM, k);
    for (let i = 0; i < NRS; i++) { const x = -8 + (i + 0.5) * RSL, y = 0.24 + ty(S.s + x * sc); put(rlM, i * 2, x, y, -GZ, RSL + 0.01, 0.06, 0.05); put(rlM, i * 2 + 1, x, y, GZ, RSL + 0.01, 0.06, 0.05); }
    let j = 0; if (C.jt) { const s0 = S.s - 8 * sc, k0 = Math.ceil(s0 / 25); for (let q = k0; q * 25 < S.s + 8 * sc && j < 8; q++) { const x = (q * 25 - S.s) / sc, y = 0.24 + ty(q * 25);
      for (const z of [-GZ, GZ]) put(jtM, j++, x, y + 0.005, z, 0.16, 0.05, 0.075); } } for (; j < 8; j++) hide(jtM, j);
    U(slM); U(rlM); U(jtM);
    const wb = [S.z1 - S.w1, S.z2 - S.w2]; md.bogs.forEach((bg, i) => { bg.position.y = md.yw + VE / sc * wb[i]; });
    md.bodyG.position.y = VE / sc * (S.zc - m0); md.bodyG.rotation.z = clamp(VE * (S.ph - ps), -0.12, 0.12);
    S.ang -= v / 0.475 * dt * 0.12; md.wheels.forEach((w) => { w.rotation.z = S.ang; });
    md.springs.forEach((q, i) => { const bi = i < 2 ? 0 : 1, xb = (bi ? -1 : 1) * md.Lb, top = md.yb + md.bodyG.position.y + Math.sin(md.bodyG.rotation.z) * xb - 0.01, bot = q.bg.position.y + 0.06;
      q.m.scale.y = clamp((top - bot) / 0.2, 0.3, 2) * 0.2; });
    md.dampers.forEach((d, i) => { d.scale.y = md.springs[i].m.scale.y / 0.2; });
    sensO.position.set(0, md.yb + 0.6 + md.bodyG.position.y, md.key === "pas" ? 0.7 : 1.05);
  }
  function drawScr() {
    const C = cfg(), V = C.V;
    scr.scr.set((c, W, Hh) => {
      txt(c, "Их биеийн хурдатгал z̈(t), м/с²", 18, 26, { f: F(25, 800), c: "#e2e8f0" });
      txt(c, rec ? `БИЧЛЭГ ${nf(rec.k / FS, 1)} / ${nf(NREC / FS, 2)} с` : `${num(P.v, 20, 160, 80)} км/ц · ${V.sh}, ${V.ld[C.li]}`, W - 18, 26, { f: F(22, 800), c: rec ? "#f87171" : "#93c5fd", a: "right" });
      const x0 = 58, x1 = W * 0.55, y0 = 54, y1 = Hh - 30, ym = (y0 + y1) / 2; let mx = 0.3; for (let i = 0; i < 600; i++) mx = Math.max(mx, Math.abs(ring[i]));
      mx = Math.ceil(mx * 10) / 10; line(c, x0, ym, x1, ym, "#475569", 2); txt(c, `+${nf(mx, 1)}`, x0 - 6, y0 + 8, { f: F(18, 700), c: "#94a3b8", a: "right" }); txt(c, `−${nf(mx, 1)}`, x0 - 6, y1 - 8,
        { f: F(18, 700), c: "#94a3b8", a: "right" });
      c.strokeStyle = "#4ade80"; c.lineWidth = 2.5; c.beginPath(); for (let i = 0; i < 600; i++) { const v = ring[(rp + i) % 600], x = x0 + (x1 - x0) * i / 599,
        y = ym - v / mx * (y1 - y0) / 2; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
      txt(c, "сүүлийн 6 с", x1, y1 + 16, { f: F(17, 700), c: "#94a3b8", a: "right" });
      const sx0 = W * 0.6, sx1 = W - 18, sy0 = 66, sy1 = Hh - 58;
      txt(c, "Спектр (0.5 Гц) ба F(f)", sx0, 50, { f: F(20, 800), c: "#cbd5e1" });
      if (spec) { let bm = 1; for (const b of spec) bm = Math.max(bm, b); const bw = (sx1 - sx0) / 40;
        for (let i = 0; i < 40; i++) { const h = (sy1 - sy0) * spec[i] / bm; c.fillStyle = "#38bdf8"; c.fillRect(sx0 + i * bw + 1, sy1 - h, bw - 2, h); }
        c.strokeStyle = "#f59e0b"; c.lineWidth = 2.5; c.beginPath(); for (let i = 0; i < 40; i++) { const f = 0.75 + i * 0.5, y = sy1 - (sy1 - sy0) * FW(f) / 11.4; i ? c.lineTo(sx0 + (i + 0.5) * bw,
          y) : c.moveTo(sx0 + (i + 0.5) * bw, y); } c.stroke();
        for (const f of [1, 5, 10, 20]) txt(c, `${f}`, sx0 + (f - 0.5) / 0.5 * bw, sy1 + 15, { f: F(17, 700), c: "#94a3b8", a: "center" }); txt(c, "Гц", sx1, sy1 + 15, { f: F(17, 700), c: "#94a3b8", a: "right" }); }
      else txt(c, "«Хэмжилт»-ийн дараа", (sx0 + sx1) / 2, (sy0 + sy1) / 2, { f: F(20, 700), c: "#64748b", a: "center" });
      if (lastR) { const col = lastR.W <= V.W[1] ? "#4ade80" : lastR.W <= V.W[2] ? "#fbbf24" : "#f87171";
        txt(c, `W = ${nf(lastR.W, 2)} (${rate(lastR.W, V)}) · k_д = ${nf(lastR.kd, 2)} · ${lastR.v} км/ц`, (sx0 + sx1) / 2, Hh - 18, { f: F(21, 800), c: col, a: "center" }); }
    });
  }

  /* ---- туршилт ---- */
  function startRec() { if (rec) { X.note("Бичлэг явагдаж байна"); return; } rec = { k: 0, acc: new Float64Array(NREC), d2: 0, fm: 0, v: num(P.v, 20, 160, 80), key: ckey() }; X.step(0); }
  function endRec() {
    const C = cfg(), m = metrics(rec.acc, C, rec.d2, rec.fm), r = { v: rec.v, car: P.car, ld: P.ld, kx: +P.kx, zt: +P.zt, q: P.q, jt: !!P.jt, jd: +P.jd, key: rec.key,
      W: rnd(m.W, 3), kd: rnd(m.kd, 3), d2: rnd(m.d2, 2), am: rnd(m.am, 3), fd: rnd(m.fd, 2) };
    runs.push(r); if (runs.length > 24) runs.shift(); lastR = r; spec = m.bands.map((b) => rnd(b, 2)); rec = null;
    X.row([r.v, C.V.sh, C.V.ld[C.li], r.kx, r.zt, TQ[P.q] ? TQ[P.q][0] : "—", P.jt ? `${r.jd} мм` : "гагнасан", rnd(r.W, 2), rate(r.W, C.V), rnd(r.kd, 2), rnd(r.d2, 1), rnd(r.am, 2), rnd(r.fd, 2)]);
    X.note(`W = ${nf(r.W, 2)} (${rate(r.W, C.V)}), k_д = ${nf(r.kd, 2)}, Δ₂ = ${nf(r.d2, 1)} мм, давамгай давтамж ${nf(r.fd, 2)} Гц`, r.W > C.V.W[2] || r.kd > C.V.kd);
    X.step(1); if (runs.some((a) => a.car === r.car && a.ld !== r.ld)) X.step(3); if (runs.some((a) => a.car === r.car && a.jt !== r.jt)) X.step(3); setChart();
  }
  function sweep() {
    const C = cfg(), V = C.V, out = { key: ckey(), v: [], W: [], d2: [], kd: [] };
    for (let vk = 20; vk <= V.vmax + 1e-9; vk += 10) { const m = runAt(vk, C, 137 + vk * 3.1); out.v.push(vk); out.W.push(rnd(m.W, 3)); out.d2.push(rnd(m.d2, 2)); out.kd.push(rnd(m.kd, 3)); }
    sw = out; X.step(2); if (P.cv === "a") X.setParam("cv", "z"); setChart();
    const iz = out.d2.indexOf(Math.max(...out.d2)), iw = out.W.indexOf(Math.max(...out.W));
    X.note(`Хурдны шинжилгээ: Δ₂ хамгийн их ${out.v[iz]} км/ц-д (${nf(out.d2[iz], 1)} мм), W хамгийн их ${out.v[iw]} км/ц-д (${nf(out.W[iw], 2)})`);
  }
  const resV = () => { if (!sw || sw.key !== ckey()) return null; const iz = sw.d2.indexOf(Math.max(...sw.d2)); return sw.v[iz]; };
  function check() {
    if (P.q !== "ideal" || !P.jt) { X.note("Резонансыг тодорхой харахын тулд замыг «Идеал (зөвхөн заадал)», заадалтай болгоод «Хурдны шинжилгээ» хийнэ үү", true); return; }
    const vr = resV(); if (vr == null) { X.note("Эхлээд энэ тохиргоонд «Хурдны шинжилгээ» хийнэ үү", true); return; }
    const u = num(P.vr, 30, 160, 80), C = cfg(), nfq = natf(C), ok_ = Math.abs(u - vr) <= 10; ans = { u, vr, ok: ok_, fz: rnd(nfq.fz, 3), key: ckey() }; setChart();
    X.note(`Таны резонансын хурд ${u} км/ц, хэмжсэн оргил ${vr} км/ц ${ok_ ? "✓" : "✗"}; онол: v_р = 3.6·25·f_z/k = ${[1, 2, 3].map((k) => nf(90 * nfq.fz / k, 0)).join(" / ")} км/ц (k = 1, 2, 3)`, !ok_);
    X.step(2);
  }
  function setChart() {
    const cv = P.cv, V = car();
    if (cv === "W" || cv === "z") {
      const mine = runs.filter((r) => r.key === ckey()).sort((a, b) => a.v - b.v), has = sw && sw.key === ckey();
      if (cv === "W") { X.chartCfg({ x: "v, км/ц", y: "W (Sperling)", type: "both", series: [{ n: "Хурдны шинжилгээ", c: "#2563eb" }, { n: "Хэмжилт", c: "#dc2626" }],
        lines: [{ y: V.W[0], n: "сайн", c: "#16a34a" }, { y: V.W[2], n: "хязгаар", c: "#dc2626" }], xr: [20, V.vmax], yr: null });
        X.plotSet(0, has ? sw.v.map((v, i) => [v, sw.W[i]]) : []); X.plotSet(1, mine.map((r) => [r.v, r.W])); }
      else { X.chartCfg({ x: "v, км/ц", y: "Δ₂, мм", type: "both", series: [{ n: "Δ₂ — хурдны шинжилгээ", c: "#7c3aed" }, { n: "Хэмжилт", c: "#dc2626" }],
        lines: ans && ans.key === ckey() ? [{ x: ans.u, n: "таны v_р", c: "#f59e0b" }] : [], xr: [20, V.vmax], yr: null });
        X.plotSet(0, has ? sw.v.map((v, i) => [v, sw.d2[i]]) : []); X.plotSet(1, mine.map((r) => [r.v, r.d2])); }
    } else {
      X.chartCfg({ x: "t, с", y: "z̈, м/с²", type: "line", series: [{ n: "z̈ (их бие)", c: "#16a34a" }], lines: [], xr: null, yr: null });
    }
  }
  function summary() {
    const V = car(), c1 = new Set(runs.map((r) => r.v)).size >= 4, c2 = !!(ans && ans.ok);
    const c3 = runs.some((a) => runs.some((b) => a.car === b.car && a.ld !== b.ld)), c4 = runs.some((a) => runs.some((b) => a.car === b.car && a.jt !== b.jt));
    const good = runs.filter((r) => { const V_ = VC[r.car === "frt" ? "frt" : "pas"];
      return (r.q === "mid" || r.q === "poor") && r.jt && r.v >= (r.car === "frt" ? 80 : 100) && r.W <= V_.W[1] && r.kd <= V_.kd; }), c5 = good.length > 0;
    const sc = (c1 ? 20 : 0) + (c2 ? 20 : 0) + (c3 ? 20 : 0) + (c4 ? 20 : 0) + (c5 ? 20 : 0); X.step(4);
    const C = cfg(), nfq = natf(C), g = good[good.length - 1];
    X.result(`<b>Чичиргээ, доргилтын дүгнэлт — ${sc}/100</b> (${runs.length} хэмжилт; ${esc(V.sh)}: W ≤ ${V.W[0]} сайн, ≤ ${V.W[1]} хангалттай, ≤ ${V.W[2]} хязгаар; k_д ≤ ${V.kd} — сургалтын)<br>` +
      `${ok(c1)} Дор хаяж 4 өөр хурдаар хэмжсэн (${[...new Set(runs.map((r) => r.v))].sort((a, b) => a - b).join(", ") || "—"} км/ц).<br>` +
      `${ok(c2)} Резонансын хурдыг тогтоосон${ans ? `: таны ${ans.u}, хэмжсэн оргил ${ans.vr} км/ц` : ""}; одоогийн тохиргоонд f_z = ${nf(nfq.fz, 2)} Гц, f_φ = ${nf(nfq.fp,
        2)} Гц → v_р = 3.6·25·f = ${nf(90 * nfq.fz, 0)} / ${nf(90 * nfq.fp, 0)} км/ц.<br>` +
      `${ok(c3)} Хоосон ба ачаатай төлвийг харьцуулсан.<br>${ok(c4)} Заадалтай ба гагнасан замыг харьцуулсан.<br>` +
      `${ok(c5)} Дунд/муу, заадалтай замд өндөр хурдад (купе ≥ 100, ачааны ≥ 80 км/ц) нормыг хангасан тохиргоо${g ? `: ${g.v} км/ц, k₂ ${g.kx}%, ζ ${g.zt}% → W = ${nf(g.W, 2)}, k_д = ${nf(g.kd, 2)}` : " олоогүй"}.<br>` +
      `<small>Тайлбар: заадлын давтамж f = v/(3.6·25) нь их биеийн босоо (f_z) эсвэл хазайх (f_φ) хувийн давтамжтай давхцахад резонанс үүснэ; унтралт ζ-г нэмэх нь резонансын оргилыг бууруулж, хатуулгийг ` +
        `багасгах нь f_z-ийг бууруулна. Хоосон ачааны вагон пүршин масс бага тул доргилт их.</small>`);
  }

  const g10 = gate(10);
  const I = {
    title: "Чичиргээ, доргилт: босоо динамик, Sperling-ийн жигд байдлын индекс, резонансын хурд",
    goal: "Вагоны <b>4 чөлөөт хэмжээст босоо загвараар</b> (их биеийн дээш-доош z ба хазайлт φ, 2 тэргэнцэр) замын санамсаргүй тэгш бус байдал ба 25 м-ийн <b>заадлын суултаас</b> үүсэх " +
      "их биеийн хурдатгал z̈(t)-г бичиж, спектрээс <b>Sperling-ийн W</b>, пүршний <b>босоо динамик коэффициент k<sub>д</sub></b>-г тодорхойлох; хурдаар <b>резонанс</b> үүсэхийг олох; " +
      "хоосон/ачаатай, пүршний хатуулаг, унтралт, замын төлөвийн нөлөөг харьцуулж нормтой (сургалтын) тулгах.",
    kit: ["Купе вагон: 2 шатлалт пүрш, гидравлик унтраагч (m_к 42–48 т, статик суулт ≈ 0.22 м)", "Хагас вагон 12-132, 18-100 тэрэг: бүлүүрийн пүршний бүлэг (m_к 12.5 / 84 т)",
      "Замын тэгш бус байдлын спектр (4 ангилал, seed) ба 25 м-ийн заадлын суулт 1–10 мм",
      "Хурдатгал мэдрэгч, 100 Гц, 1024 цэг (10.24 с)", "FFT, 0.5 Гц-ийн зурвас, Sperling-ийн жинлэх функц F(f)", "Тооцооны алхам 2 мс"],
    theory: "<p><b>Загвар:</b> m<sub>к</sub>z̈ = −F<sub>2,1</sub> − F<sub>2,2</sub>; Jφ̈ = L(−F<sub>2,1</sub> + F<sub>2,2</sub>); m<sub>т</sub>z̈<sub>i</sub> = F<sub>2,i</sub> − F<sub>1,i</sub>; " +
      "F<sub>2,i</sub> = k<sub>2</sub>(z ± Lφ − z<sub>i</sub>) + c<sub>2</sub>(…), F<sub>1,i</sub> = k<sub>1</sub>(z<sub>i</sub> − η<sub>i</sub>) + c<sub>1</sub>(…), η<sub>i</sub> — тэргэнцрийн 2 тэнхлэгийн " +
        "доорх профайлын дундаж. " +
      "c<sub>2</sub> = 2ζ√(k<sub>2</sub>m<sub>к</sub>/2). Хувийн давтамж: f<sub>z</sub> = (1/2π)√(2k<sub>э</sub>/m<sub>к</sub>), f<sub>φ</sub> = (1/2π)√(2k<sub>э</sub>L²/J), k<sub>э</sub> = " +
        "k<sub>1</sub>k<sub>2</sub>/(k<sub>1</sub> + k<sub>2</sub>).</p>" +
      "<p><b>Заадал:</b> 25 м тутамд давтагдах өдөөлт f = v/(3.6·l<sub>з</sub>); f = f<sub>z</sub> эсвэл f<sub>φ</sub> (мөн f<sub>z</sub>/2, f<sub>z</sub>/3 — гармоник) үед резонанс: <b>v<sub>р</sub> = " +
        "3.6·l<sub>з</sub>·f</b>. " +
      "<b>Sperling:</b> W = 0.896·(Σ a<sub>i</sub>³·F(f<sub>i</sub>)/f<sub>i</sub>)<sup>0.1</sup>, a — см/с²; F(f) = 0.325f² (0.5–5.9 Гц), 400/f² (5.9–20 Гц), 1 (&gt; 20 Гц); энд 0.5 Гц-ийн зурвасын далайцаар " +
        "(сургалтын хялбаршуулга). " +
      "<b>k<sub>д</sub></b> = max|F<sub>2,дин</sub>| / F<sub>2,ст</sub>; <b>Δ<sub>2</sub></b> = max|z ± Lφ − z<sub>i</sub>| — 2-р шатлалын пүршний динамик суулт (резонансын үед огцом өснө). Үнэлгээ " +
        "(сургалтын): купе W ≤ 2.5 сайн … 3.5 хязгаар, k<sub>д</sub> ≤ 0.25; ачааны W ≤ 3.25 … 4.0, k<sub>д</sub> ≤ 0.5.</p>",
    safety: "Хурдатгал мэдрэгчийг зөвхөн галт тэрэг зогссон үед суурилуулж, кабелийг хөдөлгөөнт хэсэгт ороолдохгүй бэхэлнэ; туршилтын явалтыг хөдөлгөөний зөвшөөрөлтэй, " +
      "хурдны хязгаарт хийнэ; k<sub>д</sub> их (дугуйн ачаалал буурах) илэрвэл хурдыг бууруулж, зам ба пүршийг шалгуулна; хагарсан пүрш, ажиллахгүй унтраагчтай вагоныг ашиглахгүй.",
    steps: ["Вагон, ачаалал, хурдыг сонгож «Хэмжилт (10 с)» — W, k_д", "Хурдыг өөрчилж (≥ 4 хурд) хэмжилтийг давт",
      "Замыг «Идеал (зөвхөн заадал)» болгож «Хурдны шинжилгээ» — Δ₂(v)-ийн хамгийн их оргилын хурдыг оруулж шалгуул",
      "Хоосон ↔ ачаатай, заадалтай ↔ гагнасан замыг харьцуул", "Дунд/муу, заадалтай замд пүршний хатуулаг, унтралтыг тааруулж өндөр хурдад нормыг хангаад «Дүгнэлт»"],
    params: [
      { k: "car", n: "Вагон", opts: Object.entries(VC).map(([k, v]) => [k, v.n]), v: "pas" },
      { k: "ld", n: "Ачаалал", opts: [["e", "Хоосон"], ["f", "Ачаатай / зорчигчидтой"]], v: "f" },
      { k: "v", n: "Хурд v", u: "км/ц", min: 20, max: 160, step: 5, v: 80 },
      { k: "kx", n: "2-р шатлалын пүршний хатуулаг", u: "% нэрлэсэн", min: 50, max: 200, step: 10, v: 100 },
      { k: "zt", n: "Унтралт ζ", u: "%", min: 5, max: 50, step: 5, v: 15 },
      { k: "q", n: "Замын төлөв (тэгш бус байдал)", opts: Object.entries(TQ).map(([k, v]) => [k, v[0]]), v: "good" },
      { k: "jt", n: "Заадалтай зам (25 м)", bool: true, v: true },
      { k: "jd", n: "Заадлын суулт", u: "мм", min: 1, max: 10, step: 0.5, v: 5 },
      { k: "vr", n: "Таны тогтоосон резонансын хурд", u: "км/ц", min: 30, max: 160, step: 5, v: 80 },
      { k: "cv", n: "График", opts: [["a", "z̈(t) — шууд бичлэг"], ["W", "W(v) — Sperling"], ["z", "Δ₂(v) — резонанс"]], v: "a" },
    ],
    actions: [{ k: "rec", n: "Хэмжилт (10 с)", icon: "rec", pri: true }, { k: "sw", n: "Хурдны шинжилгээ", icon: "chart" }, { k: "ans", n: "Резонансын хурдыг шалгах", icon: "target" }, { k: "chk",
      n: "Дүгнэлт", icon: "check" }],
    chart: { x: "t, с", y: "z̈, м/с²", type: "line", series: [{ n: "z̈ (их бие)", c: "#16a34a" }] },
    cols: ["v, км/ц", "Вагон", "Ачаалал", "k₂, %", "ζ, %", "Зам", "Заадал", "W", "Үнэлгээ", "k_д", "Δ₂, мм", "a_max, м/с²", "f, Гц"],
    view: { pos: [0, 5.4, 18.6], target: [0, 1.9, -0.6] },
    reset() { seed = newSeed(); PR = vProfile(seed); runs = []; sw = null; ans = null; rec = null; spec = null; lastR = null; ring.fill(0); sInit(S, cfg(),
      50); X.clearRows(); X.result(null); setChart(); X.plotClear(); drawScr(); },
    onParam(k) {
      if (rec && k !== "cv" && k !== "vr") { rec = null; X.note("Тохиргоо өөрчлөгдсөн тул бичлэг тасарлаа", true); }
      if (k === "car" || k === "ld" || k === "kx" || k === "zt") sInit(S, cfg(), S.s);
      if (k !== "vr" || P.cv === "z") setChart(); if (k === "cv" && P.cv === "a") X.plotClear();
      drawScr();
    },
    onAction(k) { if (k === "rec") startRec(); else if (k === "sw") sweep(); else if (k === "ans") check(); else if (k === "chk") summary(); drawScr(); },
    tick(dt, t) {
      dt = clamp(fin(dt), 0, 0.05); const C = cfg(), v = num(P.v, 20, 160, 80) / 3.6, ns = Math.max(1, Math.round(dt / H));
      for (let j = 0; j < ns; j++) {
        vstep(S, C, v, H); if (++sub >= 5) { sub = 0; ring[rp] = S.ac; rp = (rp + 1) % 600;
          if (rec) { rec.acc[rec.k++] = S.ac; if (rec.k >= NREC) { endRec(); } else if (P.cv === "a" && rec.k % 4 === 0) X.plot(0, rnd(rec.k / FS, 2), rnd(S.ac, 3)); } }
        if (rec) { rec.fm = Math.max(rec.fm, Math.abs(S.F2a), Math.abs(S.F2b)); rec.d2 = Math.max(rec.d2, dyn2(S, C)); }
      }
      if (S.s > 1e6) S.s -= 1e6 - (1e6 % VLP);
      draw3(dt); if (g10(dt)) drawScr(); void t;
    },
    read() {
      const C = cfg(), nfq = natf(C), r = lastR;
      return [["Хувийн давтамж f_z / f_φ", `${nf(nfq.fz, 2)} / ${nf(nfq.fp, 2)}`, "Гц"], ["Заадлын өдөөлтийн давтамж", nf(num(P.v, 20, 160, 80) / 3.6 / 25, 2), "Гц"],
        ["Статик суулт (2-р шатлал)", nf(C.mc * GR / 2 / C.k2 * 1000, 0), "мм"], ["Бичлэг", rec ? `${nf(rec.k / FS, 1)} / 10.24 с` : "—"],
        ["Сүүлийн W", r ? `${nf(r.W, 2)} (${rate(r.W, VC[r.car === "frt" ? "frt" : "pas"])})` : "—"], ["Сүүлийн k_д", r ? nf(r.kd, 2) : "—"], ["Сүүлийн Δ₂ (2-р шатлал)", r ? nf(r.d2, 1) : "—", "мм"],
        ["Давамгай давтамж", r ? nf(r.fd, 2) : "—", "Гц"], ["Хурдны шинжилгээ", sw && sw.key === ckey() ? `оргил ${resV()} км/ц` : "хийгээгүй"]];
    },
    busy: () => !!rec,
    snap: () => ({ seed, runs: runs.map((r) => [r.v, r.car, r.ld, r.kx, r.zt, r.q, r.jt ? 1 : 0, r.jd, r.W, r.kd, r.d2, r.am, r.fd]), sw: sw ? { key: sw.key, v: sw.v, W: sw.W, d2: sw.d2, kd: sw.kd } : null,
      ans: ans ? [ans.u, ans.vr, ans.ok ? 1 : 0, ans.fz, ans.key] : null, spec: spec || null, last: lastR ? runs.indexOf(lastR) : -1, rec: rec ? { k: rec.k, v: rec.v } : null }),
    load(s) {
      if (!s || typeof s !== "object") return;
      const ns = (num(s.seed, 1, 4294967295, seed) >>> 0) || 1; if (ns !== seed || !PR) { seed = ns; PR = vProfile(seed); }
      const key = (r) => [r.car, r.ld, r.kx, r.zt, r.q, r.jt ? 1 : 0, r.jd].join("|");
      runs = (Array.isArray(s.runs) ? s.runs.slice(-24) : []).filter(Array.isArray).map((a) => { const r = { v: num(a[0], 20, 160, 80), car: oneOf(a[1], Object.keys(VC), "pas"), ld: oneOf(a[2], ["e", "f"], "f"),
        kx: num(a[3], 50, 200, 100), zt: num(a[4], 5, 50, 15), q: oneOf(a[5], Object.keys(TQ), "good"), jt: !!a[6], jd: num(a[7], 1, 10, 5), W: num(a[8], 0, 20, 0), kd: num(a[9], 0, 20, 0),
        d2: num(a[10], 0, 1e3, 0), am: num(a[11], 0, 1e3, 0), fd: num(a[12], 0, 50, 0) }; r.key = key(r); return r; });
      const w = s.sw && typeof s.sw === "object" ? s.sw : null, arr = (a, lo, hi) => (Array.isArray(a) ? a.slice(0, 30) : []).map((x) => num(x, lo, hi, 0));
      sw = w ? { key: String(w.key || "").slice(0, 80), v: arr(w.v, 0, 200), W: arr(w.W, 0, 20), d2: arr(w.d2, 0, 1e3), kd: arr(w.kd, 0, 20) } : null;
      if (sw && !(sw.v.length && sw.v.length === sw.W.length && sw.v.length === sw.d2.length && sw.v.length === sw.kd.length)) sw = null;
      const a = Array.isArray(s.ans) ? s.ans : null; ans = a ? { u: num(a[0], 30, 160, 100), vr: num(a[1], 0, 200, 0), ok: !!a[2], fz: num(a[3], 0, 20, 0), key: String(a[4] || "").slice(0, 80) } : null;
      spec = Array.isArray(s.spec) ? s.spec.slice(0, 59).map((x) => num(x, 0, 1e5, 0)) : null; if (spec && spec.length < 40) spec = null;
      const li = Math.round(num(s.last, -1, 99, -1)); lastR = li >= 0 && li < runs.length ? runs[li] : null;
      const q = s.rec && typeof s.rec === "object" ? s.rec : null; rec = q ? { k: Math.round(num(q.k, 0, NREC - 1, 0)), acc: new Float64Array(NREC), d2: 0, fm: 0, v: num(q.v, 20, 160, 80), key: ckey() } : null;
      setChart(); drawScr();
    },
    dispose() {},
  };
  return I;
};

/* ======================= crv — муруй зам: a_нп, дугуйн ачааллын хуваарилалт, довтлох өнцөг, гребений хүч, шилжилтийн муруй ======================= */
// m — бүдүүн жин (кг), hc — хүндийн төвийн өндөр (м, зам төмрийн толгойноос), a — тэргэнцрийн тэнхлэг хоорондын зайн хагас, L — тэргэнцрийн төвийн зайн хагас,
// Lc — их биеийн урт, A — хажуугийн талбай (м²), hw — салхины хүчний өндөр, kr — их биеийн хазайх мэдрэмж (θ = kr·(a_нп + F_с/m)/g), lim — a_нп-ийн хязгаар,
// vmax — замын/вагоны дээд хурд — бүгд сургалтын утга
const CRV = {
  gl: { n: "Хагас вагон 12-132, ачаатай (93 т)", sh: "ачаатай хагас вагон", m: 93e3, hc: 2.05, a: 0.925, L: 4.325, Lc: 13.92, A: 37, hw: 2.3, kr: 0.12, fr: true, lim: 0.3, vmax: 120 },
  ge: { n: "Хагас вагон 12-132, хоосон (23 т)", sh: "хоосон хагас вагон", m: 23e3, hc: 1.35, a: 0.925, L: 4.325, Lc: 13.92, A: 37, hw: 2.3, kr: 0.05, fr: true, lim: 0.3, vmax: 120 },
  pas: { n: "Купе вагон (58 т)", sh: "купе вагон", m: 58e3, hc: 1.75, a: 1.2, L: 8.5, Lc: 26.0, A: 80, hw: 2.6, kr: 0.3, fr: false, lim: 0.7, vmax: 160 },
};
// s — хүрэлцэх цэгүүдийн зай, SIG — гребений нийт завсар, γ — эквивалент конус, Z0 — гулсалтын ханалтын хэмжээ, CW — салхины эсэргүүцлийн коэффициент (сургалтын)
const S2 = 1.6, SIG = 0.014, R0W = 0.475, GAM = 0.05, Z0C = 0.0015, BW = 0.79, CW = 1.4, RHO = 1.225, NEG = -0.3, DQL = 0.6, FL = 35, PSL = 0.6, IHL = 1;
const MODE = { free: "чөлөөт", chord: "хөвч", outer2: "хүчтэй шахалт", none: "гребень хүрэлцээгүй" };
const MODEL = { free: "арын тэнхлэг завсарт чөлөөтэй", chord: "арын тэнхлэг дотор төмөрт шахагдсан", outer2: "хоёр тэнхлэг гадна төмөрт шахагдсан", none: "тэргүүлэх тэнхлэгийн гребень хүрэлцээгүй" };
// Тэргэнцрийн муруйд орох хэвийн байрлал (үрэлтийн төвийн арга, гулсалтын ханалттай): тэргүүлэх тэнхлэг гадна төмөрт (σ/2), үрэлтийн төв x_p-г
// гребений цэгийн эргэн тойрон моментын тэнцвэрээс; H — тэргэнцэрт ногдох хөндлөн хүч (гадагш +). Буцаана: α, Y₁, Y₂, ΣY, Tγ, хүч F[i] = [Fx, Fy, x, y]
function heum(a, R, mu, Qo, Qi, H) {
  const b = BW, W = [[a, -b, Qo, 0], [a, b, Qi, 0], [-a, -b, Qo, 1], [-a, b, Qi, 1]], F = W.map(() => [0, 0, 0, 0, 0]);
  const fr = (xp) => {
    const al = (a - xp) / R, dt = clamp(SIG / 2 - 2 * a * (al - a / R), -SIG / 2, SIG / 2);
    for (let i = 0; i < 4; i++) { const w = W[i], d = w[3] ? dt : SIG / 2, cx = (w[1] < 0 ? 1 : -1) * (-GAM * d / R0W), zx = -w[1] / R + cx, zy = (w[0] - xp) / R;
      const z = Math.hypot(zx, zy) || 1e-12, T_ = mu * w[2] * (1 - Math.exp(-z / Z0C)); F[i][0] = -T_ * zx / z; F[i][1] = -T_ * zy / z; F[i][2] = w[0]; F[i][3] = w[1]; F[i][4] = T_ * z; }
    return dt;
  };
  const mom = (xp) => { fr(xp); let m = a * H; for (const f of F) m += (f[2] - a) * f[1] - (f[3] + b) * f[0]; return m; };
  const xch = -SIG * R / (2 * a); let lo = xch, hi = 0, xp, mode = "free"; const ml = mom(lo), mh = mom(hi);
  if (ml * mh > 0) { if (Math.abs(ml) < Math.abs(mh)) { xp = lo; mode = "chord"; } else { xp = hi; mode = "outer2"; } }
  else { let fl = ml; for (let k = 0; k < 44; k++) { const m = (lo + hi) / 2, fm = mom(m); if (fl * fm <= 0) hi = m; else { lo = m; fl = fm; } } xp = (lo + hi) / 2; }
  const dt = fr(xp); let sFy = 0, Mf = a * H; for (const f of F) { sFy += f[1]; Mf += (f[2] - a) * f[1] - (f[3] + b) * f[0]; }
  let Y1, Y2 = 0; if (mode === "free") Y1 = H - sFy; else { const s2 = mode === "outer2" ? 1 : -1; Y2 = Mf / (2 * a) * s2; Y1 = H - sFy - s2 * Y2; }
  if (Y1 < 0) { Y1 = 0; mode = "none"; }
  return { xp, dt, mode, al: (a - xp) / R, Y1, Y2, SY: Y1 + F[0][1] + F[1][1], Tg: F[0][4] + F[1][4], F: F.map((f) => f.slice(0, 4)) };
}

// дугуйн ачааллын шилжилт ΔQ (Н): хөндлөн хурдатгал, салхи, пүршин дээрх их биеийн хазайлтаас (хүндийн төв гадагш шилжинэ)
const dQof = (V, anp, Fw) => { const th = V.kr * (anp + Fw / V.m) / GR; return (V.m * anp * V.hc + Fw * V.hw + V.m * GR * th * Math.max(0.2, V.hc - 0.6)) / (4 * S2); };
const windF = (C) => 0.5 * RHO * C.w * C.w * CW * C.V.A * (C.wd === "in" ? -1 : 1);

M.crv = (X) => {
  const P = X.p, XS = 2.8, G = 1.52 / XS, CV = 3, AS = 0.1, LV = 4.0, AVX = 8, YB = 0.14, YR = YB + 0.035;
  const car = () => CRV[oneOf(P.car, Object.keys(CRV), "gl")];
  const cfg = () => ({ V: car(), R: num(P.R, 150, 2000, 600), h: num(P.h, 0, 150, 90), Lt: num(P.Lt, 20, 200, 100), mu: num(P.mu, 0.1, 0.4, 0.25), w: num(P.w, 0, 35, 0), wd: P.wd === "in" ? "in" : "out" });
  function calc(C, vk) {
    const V = C.V, v = vk / 3.6, ac = v * v / C.R, gh = GR * C.h / 1000 / S2, anp = ac - gh, Fw = windF(C), th = V.kr * (anp + Fw / V.m) / GR, Q0 = V.m * GR / 8, dQ = dQof(V, anp, Fw);
    const Qo = Q0 + dQ, Qi = Q0 - dQ, H = (V.m * anp + Fw) / 2, hm = heum(V.a, C.R, C.mu, Math.max(0, Qo), Math.max(0, Qi), H), Pk = V.m * GR / 4000, SYl = 0.85 * (10 + Pk / 3);
    const f = C.h * v / C.Lt, psi = Math.abs(anp) * v / C.Lt, ih = C.h / C.Lt, dq = Math.abs(dQ) / Q0;
    const ok_ = { a: anp <= V.lim && (!V.fr || anp >= NEG), q: dq <= DQL, y: hm.SY / 1000 <= SYl, f: f <= FL, p: psi <= PSL };
    return { vk, ac, anp, gh, Fw, th, Qo, Qi, Q0, dq, H, hm, SYl, f, psi, ih, ok: ok_, all: ok_.a && ok_.q && ok_.y && ok_.f && ok_.p };
  }
  // зөвшөөрөгдөх хурдны муж: тэнцвэрийн хурдаас эхлэн бүх нөхцөл хангагдах [v_min, v_max] (1 км/ц алхмаар, v ≤ vmax)
  function band(C, st = 1) {
    const vb = 3.6 * Math.sqrt(GR * C.h / 1000 / S2 * C.R), v0 = Math.min(C.V.vmax, Math.round(vb / st) * st);
    let lo = null; for (let d = 0; d <= C.V.vmax; d += st) { for (const vk of d ? [v0 - d, v0 + d] : [v0]) if (vk >= 0 && vk <= C.V.vmax && lo == null && calc(C, vk).all) lo = vk; if (lo != null) break; }
    if (lo == null) return null; let a = lo, b = lo; while (a - st >= 0 && calc(C, a - st).all) a -= st; while (b + st <= C.V.vmax && calc(C, b + st).all) b += st;
    let lim = "дээд хурд"; if (b + st <= C.V.vmax) { const r = calc(C, b + st); lim = !r.ok.a ? "a_нп" : !r.ok.q ? "ΔQ/Q" : !r.ok.y ? "ΣY" : !r.ok.f ? "f" : "ψ"; }
    return { vmin: a, vmax: b, vb, lim };
  }

  /* ---- зам: шулуун → шилжилтийн муруй (клотоид) → тойрог (диорама; R ба өргөлтийг томруулж харуулна) ---- */
  const TH0 = -22 * D2R, LS = 0.3, LTV = 3.0, RV = 8, LA = 4.8, LTOT = LS + LTV + LA, SCAR = 5.6, PX0 = 0.2, PZ0 = 3.3, DS = 0.02, NPT = Math.ceil(LTOT / DS) + 2;
  const PXa = new Float32Array(NPT), PZa = new Float32Array(NPT), PTa = new Float32Array(NPT), PFa = new Float32Array(NPT);
  { let x = PX0, z = PZ0, th = TH0; for (let i = 0; i < NPT; i++) { const u = i * DS, k = u < LS ? 0 : u < LS + LTV ? (u - LS) / LTV : 1;
    PXa[i] = x; PZa[i] = z; PTa[i] = th; PFa[i] = k; th += k / RV * DS; x += Math.sin(th) * DS; z -= Math.cos(th) * DS; } }
  const at = (s) => { const u = clamp(s / DS, 0, NPT - 1.001), j = Math.floor(u), f = u - j; return [lerp(PXa[j], PXa[j + 1], f), lerp(PZa[j], PZa[j + 1], f), lerp(PTa[j], PTa[j + 1], f), lerp(PFa[j], PFa[j + 1], f)]; };
  const eq = new T.Euler(), qq = new T.Quaternion(), vv = new T.Vector3();
  let rv = 0; // харуулах өргөлтийн өнцөг (CV дахин)
  function tp(s, lx, ly, lz) { const [x, z, th, fr] = at(s), r = fr * rv; eq.set(r, Math.PI / 2 - th, 0, "YZX"); qq.setFromEuler(eq); vv.set(lx, ly,
    lz).applyQuaternion(qq); vv.x += x; vv.y += YR; vv.z += z; return [vv.x, vv.y, vv.z, r, th]; }
  X.add(X.box(15.6, 0.04, 7.6, "#6b7d4f", { r: 0.95 }), 0, 0, 0);
  const DB = 0.24, NB = Math.ceil(LTOT / DB), DSL = 0.15, NSL = Math.ceil(LTOT / DSL), DRL = 0.2, NRL = Math.ceil(LTOT / DRL);
  const blM = imesh(X, boxG(1, 1, 1), own(X, "#9a958c", { r: 0.95 }), NB), slM = imesh(X, boxG(1, 1, 1), own(X, "#5b4636", { r: 0.9 }), NSL), rlM = imesh(X, boxG(1, 1, 1), own(X, "#b6bcc6", { m: 0.8, r: 0.3 }), NRL * 2);
  X.tag(rlM, "Зам төмөр: гадна төмрийг h-аар өргөсөн (харуулахдаа 3 дахин томруулав); шилжилтийн муруйд өргөлт шугаман өснө");
  X.tag(slM, "Шилжилтийн муруй (клотоид): муруйлт 0 → 1/R, өргөлт 0 → h урт L_ш-д");
  function buildTrack() {
    rv = CV * Math.asin(clamp(num(P.h, 0, 150, 90) / 1000 / S2, 0, 0.2));
    for (let i = 0; i < NB; i++) { const s = (i + 0.5) * DB, p = tp(s, 0, -0.035 - 0.45, 0); put3(blM, i, p[0], p[1], p[2], DB * 1.05, 0.45, 1.25, p[3], Math.PI / 2 - p[4], 0); }
    for (let i = 0; i < NSL; i++) { const s = (i + 0.5) * DSL, p = tp(s, 0, -0.035, 0); put3(slM, i, p[0], p[1], p[2], 0.07, 0.035, 0.95, p[3], Math.PI / 2 - p[4], 0); }
    for (let i = 0; i < NRL; i++) for (const sd of [0, 1]) { const s = (i + 0.5) * DRL, p = tp(s, 0, 0, (sd ? 1 : -1) * G / 2); put3(rlM, i * 2 + sd, p[0], p[1], p[2], DRL * 1.04, 0.06, 0.035, p[3],
      Math.PI / 2 - p[4], 0); }
    U(blM); U(slM); U(rlM);
  }
  const mk = (s, y, txt_) => { const p = tp(s, 0, 0, -G / 2 - 0.55); const o = new T.Object3D(); o.position.set(p[0], y, p[2]); X.g.add(o);
    const post = X.cyl(0.025, 0.025, y - 0.1, "#e5e7eb"); post.position.set(p[0], 0.05, p[2]); X.g.add(post); return X.label(txt_, o); };
  mk(LS, 0.85, "ШМ эхлэл: h = 0, 1/R = 0"); const lbArc = mk(LS + LTV, 1.1, "Тойрог муруй");

  /* ---- вагон: carG (чиглэл) → cantG (өргөлт) → тэргэнцэр (эргэлт, α) + bodyG (пүршин дээрх хазайлт) ---- */
  const carG = new T.Group(), cantG = new T.Group(), bodyG = new T.Group(); X.g.add(carG); carG.add(cantG); bodyG.position.y = 0.32; cantG.add(bodyG);
  const RW = 0.475 / XS, bogs = [], wsets = [];
  for (const sd of [1, -1]) {
    const bg = new T.Group(); cantG.add(bg); bogs.push(bg);
    const sf = imesh(X, boxG(1, 1, 1), own(X, "#1f2937", { r: 0.6, m: 0.3 }), 3, bg); put(sf, 0, 0, 0.1, -G / 2 - 0.04, 0.95, 0.12, 0.05); put(sf, 1, 0, 0.1, G / 2 + 0.04, 0.95, 0.12, 0.05); put(sf, 2, 0,
      0.24, 0, 0.16, 0.08, G + 0.1); U(sf);
    const row = []; for (const ax of [1, -1]) { const ws = new T.Group(); bg.add(ws); row.push(ws);
      const axl = cylZ(X, 0.03, G + 0.2, "#64748b", { m: 0.7 }); axl.position.y = RW; ws.add(axl);
      for (const z of [-G / 2, G / 2]) { const w = cylZ(X, RW, 0.05, "#334155", { m: 0.75, r: 0.35, seg: 22 }); w.position.set(0, RW, z); ws.add(w); } void ax; }
    wsets.push(row); X.tag(sf, sd > 0 ? "Тэргүүлэх тэргэнцэр: довтлох өнцөг α-г 8 дахин томруулж харуулав; гадна дугуйны гребень гадна төмрийг шахна (Y)" : "Арын тэргэнцэр");
  }
  const gon = new T.Group(), pas = new T.Group(); bodyG.add(gon, pas);
  { const fl = X.box(LV, 0.08, 1.12, "#3f3f46", { r: 0.6 }); fl.position.y = 0.06; gon.add(fl);
    for (const z of [-0.54, 0.54]) { const w = X.box(LV, 0.8, 0.04, "#7c2d12", { r: 0.6, m: 0.2 }); w.position.set(0, 0.12, z); gon.add(w); }
    for (const x of [-LV / 2, LV / 2]) { const w = X.box(0.04, 0.8, 1.12, "#7c2d12", { r: 0.6 }); w.position.set(x, 0.12, 0); gon.add(w); }
    const rib = imesh(X, boxG(1, 1, 1), own(X, "#9a3412", { r: 0.6 }), 22, gon); for (let i = 0; i < 11; i++) for (const z of [-1, 1]) put(rib, i * 2 + (z > 0 ? 1 : 0), -LV / 2 + 0.2 + i * (LV - 0.4) / 10,
      0.12, z * 0.565, 0.05, 0.8, 0.03); U(rib);
    X.tag(fl, "Хагас вагон: хүндийн төв — ачаатай 2.05 м, хоосон 1.35 м (зам төмрийн толгойноос)"); }
  const load = X.box(LV - 0.1, 0.62, 1.04, "#292524", { r: 0.95 }); load.position.y = 0.3; gon.add(load);
  { const bd = X.rbox(LV, 1.18, 1.1, 0.1, "#166534", { r: 0.5, m: 0.2 }); bd.position.y = 0.04; pas.add(bd);
    for (const z of [-0.555, 0.555]) { const w = X.box(LV * 0.86, 0.3, 0.02, "#1e3a5f", { r: 0.15, m: 0.4 }); w.position.set(0, 0.62, z); pas.add(w); }
    const rf = X.box(LV * 0.98, 0.1, 0.96, "#94a3b8", { r: 0.6 }); rf.position.y = 1.2; pas.add(rf); X.tag(bd, "Купе вагон: хүндийн төв 1.75 м, хажуугийн талбай их — салхинд мэдрэмтгий"); }
  const cg = new T.Mesh(new T.SphereGeometry(0.07, 16, 12), own(X, "#facc15", { e: "#facc15", ei: 0.6 })); bodyG.add(cg); X.tag(cg, "Хүндийн төв (ХТ): хүндийн хүч mg, төвөөс зугтах хүч m·v²/R, тэдгээрийн нийлбэр");
  const aG = arrow(X, "#2563eb", 0.03, carG), aC = arrow(X, "#f97316", 0.03, carG), aR = arrow(X, "#7c3aed", 0.034, carG), aN = arrow(X, "#dc2626", 0.032, cantG);
  const lbC = X.label("mv²/R", new T.Object3D()), lbN = X.label("a_нп", new T.Object3D());
  const aY = arrow(X, "#dc2626", 0.03, bogs[0]), aW = arrow(X, "#0891b2", 0.024, carG); const lbY = X.label("Y", new T.Object3D()), lbW = X.label("салхи", new T.Object3D());
  // хүчний сумыг их биеийн дундуур харагдуулна (схем)
  for (const o of [cg, aG.g, aC.g, aR.g, aN.g, aY.g, aW.g]) o.traverse((m) => { if (m.material) { m.material.depthTest = false; m.renderOrder = 8; } });
  const qbM = imesh(X, cylG(0.07, 1), own(X, "#16a34a", { r: 0.5 }), 2, cantG, "#16a34a"); X.tag(qbM, "Дугуйн босоо ачаалал Q_г (гадна) ба Q_д (дотор), арын тэргэнцэр");
  const qo3 = new T.Object3D(), qi3 = new T.Object3D(); cantG.add(qo3, qi3); const lbQo = X.label("Q_г", qo3), lbQi = X.label("Q_д", qi3);
  const cG = X.col("#16a34a"), cA = X.col("#f59e0b"), cR = X.col("#dc2626"), cT = new T.Color();
  [lbC, lbN, lbY, lbW].forEach((l) => X.g.add(l.obj));
  const wp = new T.Vector3(), lpos = (l, from, x, y, z) => { l.obj.position.copy(X.g.worldToLocal(from.localToWorld(wp.set(x, y, z)))); };
  let sCar = SCAR;
  const sm = { r: 0, th: 0, ac: 0, an: 0, fw: 0, Y: 0, qo: 1, qi: 1, al: 0, ready: false };

  /* ---- дэлгэц: тэргүүлэх тэргэнцэр дээрээс (хөндлөн шилжилт ба муруйлтыг 20 дахин томруулсан) ---- */
  const scr = stand(X, 5.0, 3.0, 0.9, { px: 900, bg: "#0b1220" }); X.add(scr.g, 3.7, 0, -1.9); scr.g.rotation.y = -0.2;
  X.tag(scr.scr.mesh, "Тэргүүлэх тэргэнцэр муруйд (дээрээс): үрэлтийн төв, гулсалтын хүч, гребений хүч Y, тэргэнцэрт ногдох хөндлөн хүч H");
  function drawScr() {
    const C = cfg(), V = C.V, r = calc(C, num(P.v, 0, 160, 80)), hm = r.hm;
    scr.scr.set((c, W, Hh) => {
      txt(c, "Тэргүүлэх тэргэнцэр, дээрээс (хөндлөн ×20) → явах чиглэл", 18, 26, { f: F(23, 800), c: "#e2e8f0" });
      const KX = 150, EX = 20, cx = 300, cy = 268, sp = S2 * KX, yc = (x) => cy + EX * KX * x * x / (2 * C.R), x0 = 24, x1 = 580;
      for (const sd of [-1, 1]) { c.strokeStyle = "#94a3b8"; c.lineWidth = 7; c.beginPath(); for (let px = x0; px <= x1; px += 8) { const xm = (px - cx) / KX,
        y = yc(xm) + sd * sp / 2; px === x0 ? c.moveTo(px, y) : c.lineTo(px, y); } c.stroke(); }
      txt(c, "Гадна төмөр", x0 + 4, yc((x0 - cx) / KX) - sp / 2 - 20, { f: F(17, 700), c: "#cbd5e1" }); txt(c, "Дотор төмөр", x0 + 4, yc((x0 - cx) / KX) + sp / 2 + 22, { f: F(17, 700), c: "#cbd5e1" });
      txt(c, `R ${C.R} м · h ${C.h} мм · ${num(P.v, 0, 160, 80)} км/ц`, x1, cy + sp / 2 + 50, { f: F(18, 800), c: "#93c5fd", a: "right" });
      const a = V.a, dl = SIG / 2, dt = hm.dt, ax = [[a, dl], [-a, dt]], pt = (xm, d, side) => [cx + xm * KX, yc(xm) - EX * KX * d + side * sp / 2];
      c.strokeStyle = "#475569"; c.lineWidth = 3; c.beginPath(); const p1 = pt(a + 0.35, dl + (dl - dt) * 0.35 / (2 * a), -0.62), p2 = pt(a + 0.35, dl + (dl - dt) * 0.35 / (2 * a), 0.62), p3 = pt(-a - 0.35,
        dt - (dl - dt) * 0.35 / (2 * a), 0.62), p4 = pt(-a - 0.35, dt - (dl - dt) * 0.35 / (2 * a), -0.62);
      c.moveTo(...p1); c.lineTo(...p2); c.lineTo(...p3); c.lineTo(...p4); c.closePath(); c.stroke();
      for (const [xm, d] of ax) { const o = pt(xm, d, -1), i = pt(xm, d, 1); line(c, o[0], o[1], i[0], i[1], "#64748b", 5); for (const q of [o, i]) { c.fillStyle = "#e2e8f0"; c.fillRect(q[0] - 26, q[1] - 7, 52, 14); } }
      const kF = 1.3; hm.F.forEach((f) => { const q = pt(f[2], f[2] > 0 ? dl : dt, f[3] < 0 ? -1 : 1); if (Math.hypot(f[0], f[1]) > 500) arr2(c, q[0], q[1], q[0] + f[0] / 1000 * kF, q[1] + f[1] / 1000 * kF,
        "#38bdf8", 3); });
      const pq = pt(a, dl, -1), yl = Math.min(80, hm.Y1 / 1000 * 0.9); if (hm.Y1 > 200) { arr2(c, pq[0], pq[1] - 12 - yl, pq[0], pq[1] - 10, "#f87171", 6); txt(c, `Y = ${nf(hm.Y1 / 1000, 1)} кН`, pq[0] + 12,
        pq[1] - 16 - yl * 0.5, { f: F(20, 800), c: "#f87171" }); }
      const hc_ = pt(0, (dl + dt) / 2, 0), hl = clamp(r.H / 1000 * kF, -120, 120); if (Math.abs(hl) > 4) { arr2(c, hc_[0], hc_[1], hc_[0], hc_[1] - hl, "#fb923c", 5); txt(c, "H", hc_[0] + 10,
        hc_[1] - hl * 0.6, { f: F(19, 800), c: "#fb923c" }); }
      const xp = clamp(hm.xp, -(cx - x0 - 10) / KX, (x1 - cx - 10) / KX), pp = pt(xp, dl - (dl - dt) * (a - xp) / (2 * a), 0);
      c.fillStyle = "#facc15"; c.beginPath(); c.arc(pp[0], pp[1], 8, 0, TAU); c.fill(); txt(c, xp !== hm.xp ? `← x_p = ${nf(hm.xp, 1)} м` : "үрэлтийн төв", pp[0] + 12, pp[1] + 20, { f: F(16, 700), c: "#facc15" });
      const tx = 612, rows = [["α (довтлох өнцөг)", `${nf(hm.al * 1000, 1)} мрад`], ["Y (гребень)", `${nf(hm.Y1 / 1000, 1)} кН`], ["Y/Q", nf(r.Qo > 0 ? hm.Y1 / r.Qo : 0, 2)],
        ["ΣY / зөвш.", `${nf(hm.SY / 1000, 1)} / ${nf(r.SYl, 0)} кН`], ["Tγ (элэгдэл)", `${nf(hm.Tg, 0)} Н`], ["Q_г / Q_д", `${nf(r.Qo / 1000, 0)} / ${nf(r.Qi / 1000, 0)} кН`]];
      rows.forEach(([k, v], i) => { txt(c, k, tx, 74 + i * 44, { f: F(17, 600), c: "#94a3b8" }); txt(c, v, W - 18, 96 + i * 44 - 4, { f: F(21, 800), c: "#e2e8f0", a: "right" }); });
      txt(c, `Байрлал: ${MODE[hm.mode]}`, tx, 74 + 6 * 44 + 6, { f: F(16, 700), c: "#a5b4fc" });
      const ck = [["a_нп", r.ok.a], ["ΔQ/Q", r.ok.q], ["ΣY", r.ok.y], ["f", r.ok.f], ["ψ", r.ok.p]];
      ck.forEach(([k, b], i) => { const x = 30 + i * 172; rr(c, x, Hh - 52, 158, 38, 9); c.fillStyle = b ? "#14532d" : "#7f1d1d"; c.fill(); txt(c, `${ok(b)} ${k}`, x + 79, Hh - 33, { f: F(20, 800),
        c: b ? "#bbf7d0" : "#fecaca", a: "center" }); });
    });
  }

  /* ---- хөдөлгөөн ба 3D шинэчлэл ---- */
  function place(dt) {
    const C = cfg(), V = C.V, vk = num(P.v, 0, 160, 80), Lb = LV / 2 * V.L / (V.Lc / 2), mv = !!P.mv;
    if (mv && vk > 0) { sCar += clamp(vk / 3.6 / XS * 0.12, 0.15, 0.8) * dt; if (sCar > LTOT - LV / 2 - 0.15) sCar = LV / 2 + 0.15; }
    const s1 = sCar + Lb, s2 = sCar - Lb, A1 = at(s1), A2 = at(s2), A0 = at(sCar), thc = Math.atan2(A1[0] - A2[0], -(A1[1] - A2[1]));
    carG.position.set((A1[0] + A2[0]) / 2, YR + 0.06, (A1[1] + A2[1]) / 2); carG.rotation.set(0, Math.PI / 2 - thc, 0);
    const fr = A0[3], half = Math.hypot(A1[0] - A2[0], A1[1] - A2[1]) / 2, v = vk / 3.6;
    // орон нутгийн муруйлт ба өргөлт (шилжилтийн муруйд шугаман)
    const ac = v * v * fr / C.R, gh = GR * C.h / 1000 / S2 * fr, anp = ac - gh, Fw = windF(C);
    const k = sm.ready ? 1 - Math.exp(-dt * 4) : 1; sm.ready = true;
    sm.r = lerp(sm.r, fr * rv, k); sm.th = lerp(sm.th, V.kr * (anp + Fw / V.m) / GR, k); sm.ac = lerp(sm.ac, ac, k); sm.an = lerp(sm.an, anp, k); sm.fw = lerp(sm.fw, Fw / V.m, k);
    cantG.rotation.x = sm.r; bodyG.rotation.x = clamp(-sm.th * 4, -0.25, 0.25);
    const hm = fr > 0.02 ? calc(C, vk).hm : null, Q0 = V.m * GR / 8, dQ = dQof(V, anp, Fw), qo = 1 + dQ / Q0, qi = 1 - dQ / Q0;
    sm.Y = lerp(sm.Y, hm ? hm.Y1 * fr : 0, k); sm.al = lerp(sm.al, hm ? hm.al * fr : 0, k); sm.qo = lerp(sm.qo, qo, k); sm.qi = lerp(sm.qi, qi, k);
    bogs.forEach((bg, i) => { const Ai = i ? A2 : A1; bg.position.set(i ? -half : half, 0, 0); bg.rotation.y = (thc - Ai[2]) + (i ? 0 : sm.al * AVX); });
    const aw = V.a / XS; wsets.forEach((row) => { row[0].position.x = aw; row[1].position.x = -aw; });
    gon.visible = V !== CRV.pas; pas.visible = !gon.visible; load.visible = V === CRV.gl;
    const hcg = V.hc / XS; cg.position.set(0, hcg - 0.32, 0);
    const cy_ = hcg * Math.cos(sm.r), cz_ = hcg * Math.sin(sm.r), gl = AS * GR, hl = AS * CV * sm.ac;
    aG.set(0, cy_, cz_, 0, -1, 0, gl); aC.set(0, cy_, cz_, 0, 0, -Math.sign(hl || 1), Math.abs(hl)); aR.set(0, cy_, cz_, 0, -gl, -hl, Math.hypot(gl, hl));
    const av = AS * CV * sm.an; aN.set(0, hcg - 0.18, 0, 0, 0, -Math.sign(av || 1), Math.abs(av));
    const wl = AS * CV * sm.fw, yw = V.hw / XS; aW.set(0, yw, Math.sign(wl) * 0.95 + wl, 0, 0, -Math.sign(wl || 1), Math.abs(wl));
    carG.updateMatrixWorld(true); X.g.updateMatrixWorld(true);
    lpos(lbC, carG, 0, cy_ + 0.06, cz_ - hl - 0.12); lpos(lbN, cantG, 0, hcg - 0.3, -av - 0.1 * Math.sign(av || 1)); lpos(lbW, carG, 0, yw + 0.12, Math.sign(wl) * 0.95 + wl);
    const yl = sm.Y / 1000 * 0.006; aY.set(aw, RW, -G / 2 - 0.08 - yl, 0, 0, 1, yl); lpos(lbY, bogs[0], aw, RW + 0.12, -G / 2 - 0.12 - yl);
    lbY.show(yl > 0.02); lbN.show(Math.abs(av) > 0.03); lbC.show(Math.abs(hl) > 0.12); lbW.show(Math.abs(wl) > 0.02);
    const qh = (q) => clamp(q, 0, 2.2) * 0.6, xq = -half; put(qbM, 0, xq, 0, -G / 2 - 0.85, 1, qh(sm.qo), 1); put(qbM, 1, xq, 0, G / 2 + 0.85, 1, qh(sm.qi), 1);
    const dqn = Math.abs(sm.qo - sm.qi) / 2; mix(cT, dqn < 0.4 ? cG : cA, dqn < 0.4 ? cA : cR, dqn < 0.4 ? dqn / 0.4 : (dqn - 0.4) / 0.2); qbM.setColorAt(0, cT); qbM.setColorAt(1, cT); U(qbM);
    qo3.position.set(xq, qh(sm.qo) + 0.14, -G / 2 - 0.85); qi3.position.set(xq, qh(sm.qi) + 0.14, G / 2 + 0.85);
    return { Q0 };
  }
  const g10 = gate(8);
  function labels(Q0) { setL(lbQo, `Q_г ${nf(sm.qo * Q0 / 1000, 0)} кН`); setL(lbQi, `Q_д ${nf(sm.qi * Q0 / 1000, 0)} кН`); setL(lbY, `Y ${nf(sm.Y / 1000, 0)} кН`); setL(lbN, `a_нп ${nf(sm.an, 2)}`); }

  /* ---- туршилт ---- */
  let runs = [], ans = null, lastR = null;
  const key = (C) => [P.car, C.R, C.h, C.mu, C.w, C.wd].join("|");
  function record() {
    const C = cfg(), vk = num(P.v, 0, 160, 80), r = calc(C, vk), hm = r.hm;
    const o = { car: oneOf(P.car, Object.keys(CRV), "gl"), R: C.R, h: C.h, v: vk, Lt: C.Lt, mu: C.mu, w: C.w, wd: C.wd, a: rnd(r.anp, 3), qo: rnd(r.Qo / 1000, 1), qi: rnd(r.Qi / 1000, 1), dq: rnd(r.dq, 3),
      al: rnd(hm.al * 1000, 2), Y: rnd(hm.Y1 / 1000, 1), SY: rnd(hm.SY / 1000, 1), SYl: rnd(r.SYl, 1), Tg: rnd(hm.Tg, 0), f: rnd(r.f, 1), psi: rnd(r.psi, 3), ih: rnd(r.ih, 2), all: r.all ? 1 : 0 };
    o.key = [o.car, o.R, o.h, o.mu, o.w, o.wd].join("|"); runs.push(o); if (runs.length > 24) runs.shift(); lastR = o; addRow(o);
    const bad = Object.entries(r.ok).filter(([, b]) => !b).map(([k]) => ({ a: "a_нп", q: "ΔQ/Q", y: "ΣY", f: "f", p: "ψ" }[k]));
    X.note(`a_нп = ${nf(r.anp, 2)} м/с², Q_г/Q_д = ${nf(r.Qo / 1000, 0)}/${nf(r.Qi / 1000, 0)} кН, α = ${nf(hm.al * 1000, 1)} мрад, Y = ${nf(hm.Y1 / 1000,
      1)} кН` + (bad.length ? ` — хэтэрсэн: ${bad.join(", ")}` : " — бүх нөхцөл хангагдсан"), !r.all);
    X.step(0); const same = runs.filter((q) => q.key === o.key); if (same.some((q) => q.a < 0) && same.some((q) => q.a > 0)) X.step(1);
    if (runs.some((q) => q.car === o.car && Math.abs(q.R - o.R) >= 300)) X.step(2); if (o.car === "ge" && o.w >= 20) X.step(4); setChart();
  }
  function addRow(o) { X.row([CRV[o.car].sh, o.R, o.h, o.v, rnd(o.a, 2), `${rnd(o.qo, 0)} / ${rnd(o.qi, 0)}`, rnd(o.dq, 2), rnd(o.al, 1), rnd(o.Y, 1), `${rnd(o.SY, 1)} / ${rnd(o.SYl, 0)}`, o.Tg, o.f,
    rnd(o.psi, 2), o.all ? "✓" : "✗"]); }
  function check() {
    const C = cfg(), b = band(C), u = num(P.vu, 20, 160, 60);
    if (!b) { ans = { u, vd: -1, ok: false, key: key(C) + "|" + C.Lt }; X.note("Энэ нөхцөлд аль ч хурдад шаардлага хангагдахгүй — хөдөлгөөнийг хориглоно (салхи, өргөлтийг шалга)", true); X.step(3); return; }
    const ok_ = Math.abs(u - b.vmax) <= 5; ans = { u, vd: b.vmax, ok: ok_, key: key(C) + "|" + C.Lt };
    X.note(`Таны хариу ${u} км/ц, тооцоо v_доп = ${b.vmax} км/ц (хязгаарлагч: ${b.lim})${b.vmin > 0 ? `, v_min = ${b.vmin} км/ц` : ""} ${ok(ok_)}`, !ok_); X.step(3); setChart();
  }
  function setChart() {
    const C = cfg(), V = C.V, cv = oneOf(P.cv, ["a", "q", "y", "R"], "a"), mine = runs.filter((q) => q.key === key(C)).sort((p, q) => p.v - q.v);
    if (cv === "R") {
      const va = [], vb = []; for (let R = 150; R <= 2000; R += 50) { const Cr = Object.assign({}, C, { R }), b = band(Cr, 2); va.push([R, rnd(Math.min(V.vmax,
        3.6 * Math.sqrt(R * (V.lim + GR * C.h / 1000 / S2))), 1)]); vb.push([R, b ? b.vmax : 0]); }
      X.chartCfg({ x: "R, м", y: "v_доп, км/ц", type: "line", series: [{ n: "a_нп-ээр", c: "#94a3b8" }, { n: "бүх нөхцөлөөр", c: "#2563eb" }], lines: [{ x: C.R, n: "одоогийн R", c: "#f59e0b" }], xr: [150,
        2000], yr: [0, V.vmax + 10] });
      X.plotSet(0, va); X.plotSet(1, vb); return;
    }
    const pts = []; for (let v = 0; v <= 160; v += 5) pts.push(calc(C, v));
    if (cv === "a") { X.chartCfg({ x: "v, км/ц", y: "a_нп, м/с²", type: "both", series: [{ n: "a_нп(v)", c: "#2563eb" }, { n: "Хэмжилт", c: "#dc2626" }],
      lines: [{ y: V.lim, n: "хязгаар", c: "#dc2626" }, { y: 0, n: "тэнцвэр", c: "#64748b" }].concat(V.fr ? [{ y: NEG, n: "илүүдэл өргөлт", c: "#f59e0b" }] : []), xr: [0, 160], yr: null });
      X.plotSet(0, pts.map((r) => [r.vk, rnd(r.anp, 3)])); X.plotSet(1, mine.map((q) => [q.v, q.a])); }
    else if (cv === "q") { X.chartCfg({ x: "v, км/ц", y: "ΔQ/Q", type: "both", series: [{ n: "ΔQ/Q(v)", c: "#7c3aed" }, { n: "Хэмжилт", c: "#dc2626" }], lines: [{ y: DQL, n: "хязгаар", c: "#dc2626" }],
      xr: [0, 160], yr: [0, 1] });
      X.plotSet(0, pts.map((r) => [r.vk, rnd(Math.min(r.dq, 1), 3)])); X.plotSet(1, mine.map((q) => [q.v, Math.min(q.dq, 1)])); }
    else { X.chartCfg({ x: "v, км/ц", y: "хүч, кН", type: "both", series: [{ n: "Y (гребень)", c: "#dc2626" }, { n: "ΣY (тэнхлэг)", c: "#2563eb" }, { n: "Хэмжилт ΣY", c: "#16a34a" }],
      lines: [{ y: rnd(pts[0].SYl, 1), n: "ΣY зөвш.", c: "#dc2626" }], xr: [0, 160], yr: null });
      X.plotSet(0, pts.map((r) => [r.vk, rnd(r.hm.Y1 / 1000, 2)])); X.plotSet(1, pts.map((r) => [r.vk, rnd(r.hm.SY / 1000, 2)])); X.plotSet(2, mine.map((q) => [q.v, q.SY])); }
  }
  function summary() {
    const by = {}; runs.forEach((q) => { (by[q.key] = by[q.key] || []).push(q); });
    const c1 = Object.values(by).some((g) => new Set(g.map((q) => q.v)).size >= 3 && g.some((q) => q.a < 0) && g.some((q) => q.a > 0));
    const c2 = runs.some((p) => runs.some((q) => p.car === q.car && Math.abs(p.R - q.R) >= 300)), c3 = !!(ans && ans.ok);
    const wr = runs.filter((q) => q.car === "ge" && q.w >= 20), c4 = wr.length > 0;
    const tr = runs.filter((q) => { const V = CRV[q.car], va = Math.min(V.vmax,
      3.6 * Math.sqrt(q.R * (V.lim + GR * q.h / 1000 / S2))); return q.f <= FL && q.psi <= PSL && q.ih <= IHL && q.h >= 30 && q.v >= 0.95 * va - 0.5; }), c5 = tr.length > 0;
    const sc = (c1 ? 20 : 0) + (c2 ? 20 : 0) + (c3 ? 20 : 0) + (c4 ? 20 : 0) + (c5 ? 20 : 0); X.step(4);
    const w = wr[wr.length - 1], t = tr[tr.length - 1];
    X.result(`<b>Муруй замын дүгнэлт — ${sc}/100</b> (${runs.length} хэмжилт; a_нп ≤ 0.7 (зорчигч) / 0.3 (ачаа), ≥ −0.3; ΔQ/Q ≤ ${DQL}; ΣY ≤ 0.85(10 + P/3) кН; f ≤ ${FL} мм/с; ψ ≤ ${PSL} м/с³; i ≤ ${IHL}‰ — ` +
      `сургалтын)<br>` +
      `${ok(c1)} Нэг муруйд тэнцвэрийн хурдаас бага ба их хурдад (≥ 3 хурд) хэмжсэн — a_нп-ийн тэмдэг солигдоно.<br>` +
      `${ok(c2)} Радиусыг ≥ 300 м өөрчилж α, ΣY-г харьцуулсан (жижиг радиуст α ба гребений хүч өснө).<br>` +
      `${ok(c3)} Зөвшөөрөгдөх хурдыг зөв тооцсон${ans ? `: таны ${ans.u}, тооцоо ${ans.vd >= 0 ? ans.vd : "—"} км/ц` : ""}.<br>` +
      `${ok(c4)} Хоосон вагоныг хүчтэй салхинд (≥ 20 м/с) шалгасан${w ? `: ${w.w} м/с, ${w.v} км/ц → ΔQ/Q = ${nf(w.dq, 2)}, нөөц ${nf(1 - w.dq, 2)}` : ""}.<br>` +
      `${ok(c5)} Шилжилтийн муруй хурдыг хязгаарлахгүй (f, ψ, i хангасан, v ≥ 0.95·v(a_нп))${t ? `: L_ш ${t.Lt} м, h ${t.h} мм, ${t.v} км/ц → f = ${nf(t.f, 1)} мм/с, ψ = ${nf(t.psi, 2)} м/с³` : ""}.<br>` +
      `<small>Тайлбар: өргөлт h нь тэнцвэрийн хурд v<sub>т</sub> = 3.6√(g·h·R/s)-д төвөөс зугтах хүчийг бүрэн тэнцүүлнэ; удаан ачааны галт тэргэнд илүүдэл өргөлт дотор төмрийг элэгдүүлж, хурдан зорчигчийн ` +
        `галт тэргэнд дутагдал a<sub>нп</sub> гадна төмрийг ачаална. Хоосон вагон хүчтэй салхинд, ялангуяа өргөлттэй муруйд зогсох үед дотогшоо онхолдох эрсдэлтэй.</small>`);
  }

  const I = {
    title: "Муруй зам: төвөөс зугтах хурдатгал, дугуйн ачаалал, довтлох өнцөг, гребений хүч",
    goal: "Муруйн радиус R, өргөлт h, хурд v-ээс <b>тэнцвэржээгүй хурдатгал a<sub>нп</sub> = v²/R − g·h/s</b>-г тооцоолж, вагоны хүндийн төв ба салхинаас <b>дугуйн босоо ачааллын дахин хуваарилалт</b> " +
      "(Q<sub>г</sub>/Q<sub>д</sub>, онхолдох нөөц)-ыг, " +
      "үрэлтийн төвийн аргаар тэргэнцрийн <b>довтлох өнцөг α</b>, <b>гребений хүч Y</b>, тэнхлэгийн <b>хөндлөн хүч ΣY</b>, гишгүүрийн элэгдлийн индекс Tγ-г тодорхойлох; " +
      "<b>шилжилтийн муруйн</b> уртаас өргөлтийн хурд f ба a<sub>нп</sub>-ийн өөрчлөлтийн хурд ψ-г шалгаж, <b>зөвшөөрөгдөх хурдыг</b> тооцох.",
    kit: ["Муруйн диорама: шулуун → шилжилтийн муруй (клотоид) → тойрог; өргөлт ба R-г томруулж харуулсан", "Хагас вагон 12-132 (ачаатай / хоосон), купе вагон",
      "Тэргэнцрийн загвар: 2 тэнхлэг, гребений завсар 14 мм, эквивалент конус 0.05",
      "Дугуйн ачааллын мэдрэгч (арын тэргэнцэр), хөндлөн хүчний тооцоо (үрэлтийн төвийн арга)", "Салхины даралт: q = ρv²/2, C = 1.4 (сургалтын)"],
    theory: "<p><b>Тэнцвэржээгүй хурдатгал:</b> a<sub>нп</sub> = v²/R − g·h/s (v — м/с, s = 1.6 м). Тэнцвэрийн хурд v<sub>т</sub> = 3.6√(g·h·R/s). Хязгаар (сургалтын): зорчигч ≤ 0.7, ачаа ≤ 0.3, илүүдэл ≥ " +
      "−0.3 м/с².</p>" +
      "<p><b>Дугуйн ачаалал:</b> ΔQ = [m·a<sub>нп</sub>·h<sub>ц</sub> + F<sub>с</sub>·h<sub>с</sub> + m·g·θ(h<sub>ц</sub> − 0.6)]/(4s), Q<sub>г,д</sub> = mg/8 ± ΔQ; θ — пүршин дээрх их биеийн хазайлт. " +
      "Онхолдох нөөц 1 − ΔQ/Q, ΔQ/Q ≤ 0.6 (сургалтын). Салхи: F<sub>с</sub> = 0.5ρv<sub>с</sub>²·C·A.</p>" +
      "<p><b>Тэргэнцрийн байрлал:</b> тэргүүлэх тэнхлэг гадна төмөрт шахагдаж, тэргэнцэр үрэлтийн төв x<sub>p</sub>-ийн эргэн тойрон эргэлддэг гэж үзэж (үрэлтийн төвийн арга), дугуйн гулсалтын хүч T = μQ·(1 − " +
        "e<sup>−ζ/ζ₀</sup>)-ийн моментын тэнцвэрээс x<sub>p</sub>-г олно. " +
      "Довтлох өнцөг α = (a − x<sub>p</sub>)/R; гребений хүч Y = H − ΣT<sub>y</sub>; тэнхлэгийн хөндлөн хүч ΣY ≤ 0.85(10 + P/3) кН (P — тэнхлэгийн ачаалал, кН). Элэгдлийн индекс Tγ = Σ T·ζ.</p>" +
      "<p><b>Шилжилтийн муруй</b> (урт L<sub>ш</sub>): өргөлтийн өсөх хурд f = h·v/L<sub>ш</sub> ≤ 35 мм/с; ψ = |a<sub>нп</sub>|·v/L<sub>ш</sub> ≤ 0.6 м/с³; налуу i = h/L<sub>ш</sub> ≤ 1‰ (сургалтын). " +
      "Зөвшөөрөгдөх хурд v<sub>доп</sub> — тэнцвэрийн хурдаас дээш бүх нөхцөл хангагдах хамгийн их хурд.</p>",
    safety: "Муруйд хурдны хязгаарыг заавал мөрдөнө; өргөлт, шилжилтийн муруйн уртыг зөвхөн зам засварын төслөөр өөрчилнө. Хүчтэй салхины үед хоосон вагонтой галт тэргийг өндөр далан, гүүр, өргөлттэй муруйд " +
      "зогсоохоос зайлсхийнэ; " +
      "гадна төмрийн хажуугийн элэгдэл, гребений элэгдэл ихэссэн бол тосолгоо (μ ↓) ба хурдны хязгаарыг шалгана.",
    steps: ["Вагон, R, h-ийг сонгоод «Хэмжилт» — a_нп, Q_г/Q_д, α, Y-г унш", "Нэг муруйд тэнцвэрийн хурдаас бага ба их хурдад хэмжиж харьцуул (a_нп < 0 ба > 0)", "Радиусыг ≥ 300 м өөрчилж α, ΣY-г харьцуул",
      "L_ш-ийг тааруулж зөвшөөрөгдөх хурдыг тооцоолоод оруулж «Хурдыг шалгах»", "Хоосон вагон, салхи ≥ 20 м/с: онхолдох нөөцийг шалгаад «Дүгнэлт»"],
    params: [
      { k: "car", n: "Вагон", opts: Object.entries(CRV).map(([k, v]) => [k, v.n]), v: "gl" },
      { k: "R", n: "Муруйн радиус R", u: "м", min: 150, max: 2000, step: 25, v: 600 },
      { k: "h", n: "Гадна төмрийн өргөлт h", u: "мм", min: 0, max: 150, step: 5, v: 90 },
      { k: "v", n: "Хурд v", u: "км/ц", min: 0, max: 160, step: 5, v: 80 },
      { k: "Lt", n: "Шилжилтийн муруйн урт L_ш", u: "м", min: 20, max: 200, step: 10, v: 100 },
      { k: "mu", n: "Дугуй–төмрийн үрэлт μ (тосолгоо ↓)", min: 0.1, max: 0.4, step: 0.05, v: 0.25 },
      { k: "w", n: "Хажуугийн салхи", u: "м/с", min: 0, max: 35, step: 1, v: 0 },
      { k: "wd", n: "Салхины чиглэл", opts: [["out", "Муруйн гадагш"], ["in", "Муруйн дотогш"]], v: "out" },
      { k: "mv", n: "Вагоныг замаар явуулах", bool: true, v: false },
      { k: "vu", n: "Таны тооцсон зөвшөөрөгдөх хурд", u: "км/ц", min: 20, max: 160, step: 5, v: 60 },
      { k: "cv", n: "График", opts: [["a", "a_нп(v)"], ["q", "ΔQ/Q(v) — дугуйн ачаалал"], ["y", "Y, ΣY(v) — хөндлөн хүч"], ["R", "v_доп(R)"]], v: "a" },
    ],
    actions: [{ k: "rec", n: "Хэмжилт", icon: "rec", pri: true }, { k: "ans", n: "Хурдыг шалгах", icon: "target" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "v, км/ц", y: "a_нп, м/с²", type: "both", series: [{ n: "a_нп(v)", c: "#2563eb" }, { n: "Хэмжилт", c: "#dc2626" }] },
    cols: ["Вагон", "R, м", "h, мм", "v, км/ц", "a_нп, м/с²", "Q_г / Q_д, кН", "ΔQ/Q", "α, мрад", "Y, кН", "ΣY / зөвш., кН", "Tγ, Н", "f, мм/с", "ψ, м/с³", "Нөхцөл"],
    view: { pos: [0.6, 5.6, 9.4], target: [1.2, 1.0, -1.4] },
    reset() { runs = []; ans = null; lastR = null; sCar = SCAR; sm.ready = false; buildTrack(); X.clearRows(); X.result(null); setChart(); drawScr(); lbArc.set(`Тойрог муруй: R ${num(P.R, 150, 2000,
      600)} м, h ${num(P.h, 0, 150, 90)} мм`); },
    onParam(k) {
      if (k === "h") buildTrack(); if (k === "mv" && !P.mv) { sCar = SCAR; }
      if (k === "R" || k === "h") lbArc.set(`Тойрог муруй: R ${num(P.R, 150, 2000, 600)} м, h ${num(P.h, 0, 150, 90)} мм`);
      if (k !== "vu" && k !== "mv") { setChart(); drawScr(); }
    },
    onAction(k) { if (k === "rec") record(); else if (k === "ans") check(); else if (k === "chk") summary(); },
    tick(dt) { dt = clamp(fin(dt), 0, 0.05); const o = place(dt); if (g10(dt)) labels(o.Q0); },
    read() {
      const C = cfg(), V = C.V, r = calc(C, num(P.v, 0, 160, 80)), hm = r.hm, vb = 3.6 * Math.sqrt(GR * C.h / 1000 / S2 * C.R);
      return [["a_нп = v²/R − g·h/s", `${nf(r.anp, 2)} (≤ ${V.lim})`, "м/с²"], ["Тэнцвэрийн хурд v_т", nf(vb, 0), "км/ц"], ["Q_г / Q_д", `${nf(r.Qo / 1000, 1)} / ${nf(r.Qi / 1000, 1)}`, "кН"],
        ["ΔQ/Q · онхолдох нөөц", `${nf(r.dq, 2)} · ${nf(1 - r.dq, 2)}`], ["Довтлох өнцөг α", nf(hm.al * 1000, 1), "мрад"], ["Гребений хүч Y · Y/Q", `${nf(hm.Y1 / 1000, 1)} · ${nf(r.Qo > 0 ? hm.Y1 / r.Qo : 0, 2)}`, "кН"],
        ["ΣY / зөвшөөрөгдөх", `${nf(hm.SY / 1000, 1)} / ${nf(r.SYl, 0)}`, "кН"], ["Элэгдлийн индекс Tγ", nf(hm.Tg, 0), "Н"], ["f · ψ · i", `${nf(r.f, 0)} мм/с · ${nf(r.psi, 2)} м/с³ · ${nf(r.ih, 2)}‰`],
        ["Салхины хүч", nf(Math.abs(r.Fw) / 1000, 1), "кН"], ["Тэргэнцрийн байрлал", MODEL[hm.mode]]];
    },
    busy: () => false,
    snap: () => ({ runs: runs.map((q) => [q.car, q.R, q.h, q.v, q.Lt, q.mu, q.w, q.wd, q.a, q.qo, q.qi, q.dq, q.al, q.Y, q.SY, q.SYl, q.Tg, q.f, q.psi, q.ih, q.all]),
      ans: ans ? [ans.u, ans.vd, ans.ok ? 1 : 0, ans.key] : null, last: lastR ? runs.indexOf(lastR) : -1 }),
    load(s) {
      if (!s || typeof s !== "object") return;
      runs = (Array.isArray(s.runs) ? s.runs.slice(-24) : []).filter(Array.isArray).map((a) => {
        const o = { car: oneOf(a[0], Object.keys(CRV), "gl"), R: num(a[1], 150, 2000, 600), h: num(a[2], 0, 150, 90), v: num(a[3], 0, 160, 80), Lt: num(a[4], 20, 200, 100), mu: num(a[5], 0.1, 0.4, 0.25),
          w: num(a[6], 0, 35, 0), wd: a[7] === "in" ? "in" : "out", a: num(a[8], -20, 20, 0), qo: num(a[9], -1e3, 1e3, 0), qi: num(a[10], -1e3, 1e3, 0), dq: num(a[11], 0, 10, 0), al: num(a[12], -100, 100, 0),
          Y: num(a[13], 0, 1e3, 0), SY: num(a[14], -1e3, 1e3, 0), SYl: num(a[15], 0, 1e3, 0), Tg: num(a[16], 0, 1e5, 0), f: num(a[17], 0, 1e3, 0), psi: num(a[18], 0, 100, 0), ih: num(a[19], 0, 10, 0),
            all: a[20] ? 1 : 0 };
        o.key = [o.car, o.R, o.h, o.mu, o.w, o.wd].join("|"); return o; });
      X.clearRows(); runs.forEach(addRow);
      const a = Array.isArray(s.ans) ? s.ans : null; ans = a ? { u: num(a[0], 20, 160, 60), vd: num(a[1], -1, 200, -1), ok: !!a[2], key: String(a[3] || "").slice(0, 80) } : null;
      const li = Math.round(num(s.last, -1, 99, -1)); lastR = li >= 0 && li < runs.length ? runs[li] : null;
      buildTrack(); setChart(); drawScr(); lbArc.set(`Тойрог муруй: R ${num(P.R, 150, 2000, 600)} м, h ${num(P.h, 0, 150, 90)} мм`);
    },
    dispose() {},
  };
  buildTrack();
  return I;
};

L.sim("tdz", (X, mode, sub) => (M[mode] || M.cons)(X, sub));
})();
