/* surgalt.mn — лабораторийн хөдөлгүүр «garm»: хувцас үйлдвэрлэлийн технологи, загвар зохион бүтээлт (ангилал «garment»).
   pattern — шулуун банзалны суурь эсгүүрийг хэмжээнээс (ЕМКО СЭВ-ийн маягаар) алхам алхмаар зурах: ташаа, бүсэлхийн чөлөө, нийт сэжүүр
             ба түүний хуваарилалт, хажуугийн оёдлын шилжилт; эсгүүрийг хэмжиж шалгах; цэг бүрийн шатлалын дүрэм (Δx, Δy)-ийг хэмжээний
             ялгавраар тооцож хэмжээний үүр (nest) гаргах
   3d      — 2D эсгүүрээс 3D угсралт: оёдлын хос (мөр, хажуу, суугаа ↔ ханцуйн толгой, зах ↔ тууз)-ын уртыг тулгах, ханцуйн толгойн
             чөлөө, оёдлын зах үлдээх (ирмэг бүрд өөр өргөнтэй офсет олон өнцөгт), эсгэх талбай, хэсгүүдийг манекен дээр ороож угсрах
   mat     — хувцасны материалын сорил: угаалгын агшилт (ISO 6330, ISO 5077, ISO 3759 тэмдэглэгээ) ба эсгүүрийн нөхвөр, оёдлын гулсалт
             (ISO 13936-2, тогтмол ачаалал), үрэлтийн өнгөний тогтвор (ISO 105-X12 кроккметр, ISO 105-A03 будагдалтын саарал шатлал)
   sew     — оёдлын технологи: ISO 4915 оёдлын төрөл (301, 401, 504, 514, 516, 406, 607), ISO 4916 оёдлын анги, нягт, утасны Tex →
             оёдлын бат бөх (SPI·T·k), оёдлын үр ашиг, сунах чадвар, утасны зарцуулалт; хэрэглээний шаардлагад тохирох эсэх
   seq     — оёдлын дараалал: бүтээгдэхүүний үйлдлийн задаргаа (SMV, машин, бүрэлдэхүүн), дарааллын диаграммаар зөв дараалал зохиох,
             эрт/хожуу эхлэл, нөөц хугацаа, эгзэгтэй зам, машины ачааллын бүтэц
   size    — хэмжээний стандарт: ISO 8559-1 хэмжээс, 8559-2 үндсэн хэмжээс, 8559-3 хэмжээний хүснэгт — антропометрийн түүврээс (3D скан)
             интервал сонгож хэмжээний сүлжээ, хамрах хувь, хоёрдогч хэмжээсийн регресс, хэмжээний тэмдэглэгээ
   fit     — нэг загварыг шатласан хэмжээгээр таван аватарт өмсгөх: биеийн хэлбэр, шатлалын алхам, чөлөө, даавууны сунах чадвараар
             түвшин бүрийн чөлөө ба суналт, таталтын зураг (өнгөт контур), хэмжээний хүрээний тохирц
   line    — оёдлын цехийн зохион байгуулалтын систем: багцын дэвшилтэт (PBS), нэгж үйлдвэрлэлийн өлгүүрт (UPS), модуль/баг (Toyota Sewing
             System) — 8 цагийн ээлжийн симуляц, багцын хэмжээ ↔ WIP ба дамжих хугацаа (Литтлийн хууль), бариулын алдагдал, ажилтны ур чадварын
             матриц ба гүйцэтгэлийн %, олон ур чадвартай ажилтан, тасалдлын (ажилтан тасалсан, машин эвдэрсэн) нөлөө
   qc      — бэлэн бүтээгдэхүүний шалгалт: ISO 2859-1 код үсэг, түүврийн хэмжээ, Ac/Re (сумны дүрэм), согогийн ангилал (ноцтой, их, бага),
             ширхэг шалгаж ангилах, багцын шийдвэр, OC муруй
   cost    — өртөг ба бүтээмж: маркерын үр ашгаас даавууны зарцуулалт, минутын өртөг (CPM), CM, FOB үнэ, суралцах муруйгаар өдрийн үр ашиг
             ба гарц, хүргэлтийн хугацаа, тэнцэх цэг
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм; хүний биеийг масштабтай (дм/см) аватараар, тооцоог см, мин, Н, ₮-өөр хийнэ.
   Кадр бүрд геометр, материал үүсгэхгүй; канвасыг өөрчлөгдсөн үед ≤ 10 Гц; санамсаргүй тоо — seed-тэй mulberry32 (snap/load-д хадгална). */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const num = (v, d, a, b) => clamp(fin(+v, d), a, b);
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : a >= 1 ? 2 : 3)); };
const grp = (v) => Number.isFinite(v) ? String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, " ") : "—";
const mnt = (v) => !Number.isFinite(v) ? "—" : Math.abs(v) >= 1e6 ? nf(v / 1e6, 2) + " сая ₮" : grp(v) + " ₮";
const own = (o, k) => typeof k === "string" && Object.prototype.hasOwnProperty.call(o, k);
const pickK = (o, k, d) => own(o, k) ? k : d;
const mean = (a) => a.length ? a.reduce((s, v) => s + v, 0) / a.length : NaN;
const sdev = (a) => { if (a.length < 2) return 0; const m = mean(a); return Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / (a.length - 1)); };
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
// seed-тэй санамсаргүй тоо (mulberry32); f.g() — стандарт хэвийн тархалт
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  return f;
}
const newSeed = () => ((Math.random() * 2 ** 31) >>> 0) || 1;
const seedOf = (v, d) => (+v >>> 0) || d;
const isLow = () => innerWidth < 760 || (navigator.deviceMemory || 8) < 4;
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
// чөлөөлөх жагсаалт: B(x) — dispose()-д чөлөөлөгдөх материал/текстур/геометр
function bag() { const a = []; const f = (x) => (a.push(x), x); f.free = () => { for (const x of a) try { x?.dispose?.(); } catch {} a.length = 0; }; return f; }
// хоёр гишүүнт тархалт: P(X ≤ c | n, p)
function binCdf(c, n, p) { if (c < 0) return 0; if (p <= 0) return 1; if (p >= 1) return c >= n ? 1 : 0; let t = Math.pow(1 - p, n), s = t; for (let k = 0; k < c && k < n; k++) { t *= (n - k) / (k + 1) * p / (1 - p); s += t; } return clamp(s, 0, 1); }
const plen = (a) => { let s = 0; for (let i = 1; i < a.length; i++) s += Math.hypot(a[i][0] - a[i - 1][0], a[i][1] - a[i - 1][1]); return s; };
// олон өнцөгтийн талбай (shoelace) ба периметр
const parea = (a) => { let s = 0; for (let i = 0; i < a.length; i++) { const p = a[i], q = a[(i + 1) % a.length]; s += p[0] * q[1] - q[0] * p[1]; } return s / 2; };

/* ---------- 2D канвас ---------- */
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(20); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; if (o.mw) { const m = c.measureText(s).width; if (m > o.mw) c.font = (o.f || F(20)).replace(/(\d+)px/, (_, p) => Math.max(14, Math.floor(p * o.mw / m)) + "px"); } c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
// мөр–утга жагсаалт (самбарт): [[нэр, утга, өнгө?],…]
function kv(c, Ls, x, y, w, dy = 34, o = {}) { for (const [a, v, col] of Ls) { txt(c, a, x, y, { f: F(o.fs || 19, 600), c: o.kc || "#94a3b8", mw: w * 0.54 }); txt(c, v, x + w, y, { f: F(o.fv || 20), c: col || o.vc || "#f8fafc", a: "right", mw: w * 0.44 }); y += dy; } return y; }
// мини график: ser [{pts:[[x,y],…], c, lw, dot}], xr/yr — муж, o.hl [{y,c}] · o.vl [{x,c}] — лавлах шугам
function mini(c, x0, y0, w, h, ser, xr, yr, o = {}) {
  c.fillStyle = o.bg || "#0f172a"; c.fillRect(x0, y0, w, h); c.strokeStyle = "#334155"; c.lineWidth = 1;
  for (let i = 1; i < 4; i++) { const yy = y0 + h * i / 4; c.beginPath(); c.moveTo(x0, yy); c.lineTo(x0 + w, yy); c.stroke(); }
  const PX = (v) => clamp(x0 + (v - xr[0]) / ((xr[1] - xr[0]) || 1) * w, x0, x0 + w), PY = (v) => clamp(y0 + h - (v - yr[0]) / ((yr[1] - yr[0]) || 1) * h, y0, y0 + h);
  c.setLineDash([8, 6]); c.lineWidth = 2;
  for (const l of o.hl || []) { c.strokeStyle = l.c; c.beginPath(); c.moveTo(x0, PY(l.y)); c.lineTo(x0 + w, PY(l.y)); c.stroke(); }
  for (const l of o.vl || []) { c.strokeStyle = l.c; c.beginPath(); c.moveTo(PX(l.x), y0); c.lineTo(PX(l.x), y0 + h); c.stroke(); }
  c.setLineDash([]);
  for (const s of ser) { if (!s.pts.length) continue; c.strokeStyle = c.fillStyle = s.c; c.lineWidth = s.lw || 3;
    if (s.dot) for (const p of s.pts) { c.beginPath(); c.arc(PX(p[0]), PY(p[1]), s.dot, 0, TAU); c.fill(); }
    else { c.beginPath(); s.pts.forEach((p, i) => (i ? c.lineTo(PX(p[0]), PY(p[1])) : c.moveTo(PX(p[0]), PY(p[1])))); c.stroke(); } }
  if (o.xl) txt(c, o.xl, x0 + w - 8, y0 + h - 16, { a: "right", f: F(17, 600), c: "#94a3b8" });
  if (o.yl) txt(c, o.yl, x0 + 8, y0 + 16, { f: F(17, 600), c: "#94a3b8" });
}

/* ---------- 3D туслах ---------- */
const _m4 = T ? new T.Matrix4() : null, _v = T ? new T.Vector3() : null, _q = T ? new T.Quaternion() : null, _s = T ? new T.Vector3() : null, _e = T ? new T.Euler() : null, _c = T ? new T.Color() : null;
function imesh(X, geo, mt, n, parent) { const m = new T.InstancedMesh(geo, mt, n); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; (parent || X.g).add(m); return m; }
function put(im, i, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) { _e.set(rx, ry, rz); _q.setFromEuler(_e); _m4.compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz)); im.setMatrixAt(i, _m4); }
function hide(im, i) { _m4.makeScale(0, 0, 0); im.setMatrixAt(i, _m4); }
const imUpd = (im) => { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; };
// z (эсвэл x) тэнхлэгийн дагуух төвтэй цилиндр
function rod(X, r, len, hex, ax = "z", o = {}) { const g = new T.CylinderGeometry(r, r, len, o.seg || 20); if (ax === "z") g.rotateX(Math.PI / 2); else if (ax === "x") g.rotateZ(Math.PI / 2); return new T.Mesh(g, o.mat || X.mat(hex, { m: o.m ?? 0.8, r: o.r ?? 0.3 })); }
// урьдчилан хуваарилсан буфертэй шугам: a — Float32Array (n·3), upd(m) — шинэчилсний дараа
function pline(X, n, hex, o = {}) {
  const g = new T.BufferGeometry(), a = new Float32Array(n * 3); g.setAttribute("position", new T.BufferAttribute(a, 3)); g.setDrawRange(0, 0);
  const ln = new (o.seg ? T.LineSegments : T.Line)(g, new T.LineBasicMaterial({ color: X.col(hex), transparent: o.op != null, opacity: o.op ?? 1, toneMapped: false })); ln.frustumCulled = false; ln.renderOrder = 3; (o.parent || X.g).add(ln);
  return { ln, a, n, upd(m) { g.attributes.position.needsUpdate = true; g.setDrawRange(0, Math.min(n, m ?? n)); } };
}
// хөлтэй дэлгэц (X.screen): {g, scr}
function stand(X, w, h, y0, o = {}) {
  const g = new T.Group(), scr = X.screen(w, h, { px: o.px || 1024, bg: o.bg || "#0b1220" });
  const back = X.rbox(w + 0.16, h + 0.16, 0.08, 0.03, "#1f2937", { r: 0.5 }); back.position.set(0, y0 - 0.08, -0.05); g.add(back);
  scr.mesh.position.set(0, y0 + h / 2, 0); g.add(scr.mesh);
  if (y0 > 0.05) { const leg = X.cyl(0.05, 0.06, y0, "#475569", { m: 0.5 }); leg.position.z = -0.06; g.add(leg); const ft = X.box(Math.min(1.2, w * 0.5), 0.04, 0.5, "#334155"); ft.position.z = -0.06; g.add(ft); }
  return { g, scr };
}
// заагчийн цохилт: ptr.hit(obj) — сүүлийн даралтын туяагаар объектыг (InstancedMesh-ийн instanceId-тай) огтолно
function ptrTrack(X) {
  const P = { e: null, rc: new T.Raycaster() }, h = (e) => { P.e = { clientX: e.clientX, clientY: e.clientY }; };
  addEventListener("pointerdown", h, true); addEventListener("pointerup", h, true);
  P.hit = (obj) => { if (!P.e) return null; const r = X.ray(P.e); if (!r) return null; P.rc.ray.copy(r); return P.rc.intersectObject(obj, false)[0] || null; };
  P.off = () => { removeEventListener("pointerdown", h, true); removeEventListener("pointerup", h, true); };
  return P;
}
// өөрийн (хуваалцдаггүй) материал — tick-д өөрчлөх материалыг үүгээр үүсгэнэ
function mtl(X, hex, o = {}) {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0 });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; if (o.vc) m.vertexColors = true; return m;
}
// канвас текстуртай хавтгай: {mesh, cv, c, tex, mat}
function cplane(X, B, w, h, W, H, o = {}) {
  const [cv, c] = canvas(W, H), tex = B(ctex(cv)), mt = B(new T.MeshStandardMaterial({ map: tex, roughness: o.r ?? 0.85, side: T.DoubleSide, transparent: !!o.tr }));
  const geo = B(new T.PlaneGeometry(w, h, o.sx || 1, o.sy || 1)), mesh = new T.Mesh(geo, mt); return { mesh, cv, c, tex, mat: mt, geo };
}
// ширээ (тавцан дээр): w × d, өндөр h
function table(X, w, d, h, top = "#d6c7a8") {
  const g = new T.Group(), t = X.rbox(w, 0.07, d, 0.02, top, { r: 0.75 }); t.position.y = h - 0.07; g.add(t);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const l = X.box(0.07, h - 0.07, 0.07, "#475569", { m: 0.5 }); l.position.set(sx * (w / 2 - 0.12), 0, sz * (d / 2 - 0.12)); g.add(l); }
  return g;
}
// оёдлын машин (1 зүүт түгжээт оёдлын машины хэлбэр): {g, nb — зүүний тулгуур, wh — дугуй}
function sewMachine(X, c = "#e5e7eb") {
  const g = new T.Group();
  g.add(X.rbox(1.5, 0.16, 0.62, 0.04, c, { r: 0.35 }));
  const pil = X.rbox(0.3, 0.86, 0.46, 0.05, c, { r: 0.35 }); pil.position.set(0.5, 0.16, 0); g.add(pil);
  const arm = X.rbox(1.42, 0.26, 0.4, 0.06, c, { r: 0.35 }); arm.position.set(-0.04, 0.92, 0); g.add(arm);
  const head = X.rbox(0.3, 0.46, 0.4, 0.05, c, { r: 0.35 }); head.position.set(-0.6, 0.66, 0); g.add(head);
  const nb = X.cyl(0.022, 0.022, 0.42, "#94a3b8", { m: 0.85, r: 0.25 }); nb.position.set(-0.6, 0.26, 0.08); g.add(nb);
  const wh = rod(X, 0.2, 0.07, "#334155", "x"); wh.position.set(0.7, 1.04, 0); g.add(wh);
  return { g, nb, wh };
}

/* ---------- биеийн загвар (ISO 8559-1-ийн хэмжээсээр) ---------- */
// хөндлөн огтлол — эллипс (гүн/өргөн = EK); EP — эллипсийн периметр/их хагас тэнхлэг (Рамануджан)
const EK = 0.78, EP = Math.PI * (3 * (1 + EK) - Math.sqrt((3 + EK) * (1 + 3 * EK)));
const gr = (girth) => girth / EP;
// их биеийн түвшин: [өндөр, тойрог] (см) — m: {h, b, w, p} — өндөр, цээж, бүсэлхий, ташаа (сургалтын харьцаа)
function bodyRings(m) {
  const H = m.h, b = m.b, w = m.w, p = m.p;
  return [[0.455, p * 0.62], [0.475, p * 0.9], [0.52, p], [0.565, (p + w) / 2 + 1.5], [0.62, w], [0.685, w + (b - w) * 0.55], [0.72, b], [0.745, b * 0.97], [0.785, b * 0.9], [0.81, b * 0.66], [0.825, 38], [0.845, 35], [0.87, 33]].map(([f, g]) => [H * f, g]);
}
function torsoGeo(m, s, seg = 28) {
  const R = bodyRings(m), pts = [new T.Vector2(0.0005, R[0][0] * s - 0.001)];
  for (const [y, g] of R) pts.push(new T.Vector2(gr(g) * s, y * s));
  pts.push(new T.Vector2(0.0005, R[R.length - 1][0] * s + 0.001));
  return new T.LatheGeometry(pts, seg);
}
// аватар (их бие, толгой, хөл, гар) эсвэл манекен (form: их бие + тулгуур); s — дм/см
function avatar(X, B, m, s, hex = "#e8c4a8", o = {}) {
  const g = new T.Group(), mt = o.mat || B(mtl(X, hex, { r: 0.72 })), parts = [];
  const torso = new T.Mesh(B(torsoGeo(m, s)), mt); torso.scale.z = EK; g.add(torso); parts.push(torso);
  if (o.form) {
    const y0 = m.h * 0.455 * s, pole = X.cyl(0.05, 0.05, y0, "#64748b", { m: 0.7, r: 0.3 }); g.add(pole);
    for (let k = 0; k < 3; k++) { const f = X.box(0.9, 0.05, 0.08, "#475569", { m: 0.5 }); f.rotation.y = k * TAU / 3; f.position.y = 0; f.geometry.translate(0.42, 0, 0); g.add(f); }
    const cap = X.cyl(gr(33) * s * 0.9, gr(33) * s * 0.9, 0.06, "#94a3b8", { m: 0.5 }); cap.position.y = m.h * 0.87 * s; g.add(cap);
  } else {
    const head = new T.Mesh(B(new T.SphereGeometry(9.5 * s, 16, 12)), mt); head.position.y = m.h * 0.935 * s; head.scale.set(0.86, 1.12, 0.95); g.add(head); parts.push(head);
    const lg = B(new T.CylinderGeometry(m.p * 0.58 / TAU * s, 3.6 * s, m.h * 0.44 * s, 14)); lg.translate(0, m.h * 0.25 * s, 0);
    for (const sx of [-1, 1]) { const l = new T.Mesh(lg, mt); l.position.x = sx * gr(m.p) * 0.48 * s; g.add(l); parts.push(l); }
    const ag = B(new T.CylinderGeometry(4.6 * s, 3.0 * s, m.h * 0.34 * s, 10)); ag.translate(0, -m.h * 0.17 * s, 0);
    for (const sx of [-1, 1]) { const a = new T.Mesh(ag, mt); a.position.set(sx * (gr(m.b) * 1.0 + 2) * s, m.h * 0.8 * s, 0); a.rotation.z = sx * 0.16; g.add(a); parts.push(a); }
  }
  return { g, torso, mt, parts };
}

/* ---------- бүтээгдэхүүний үйлдлийн задаргаа (seq, line, cost хуваалцана) ---------- */
// машин: [нэр, өнгө]; үйлдэл: [№, нэр, бүрэлдэхүүн, машин, SMV (мин, сургалтын утга), [өмнөх үйлдлүүд]] — дарааллын (топологийн) эрэмбээр
const MCH = { SN: ["1 зүүт түгжээт (301)", "#2563eb"], DN: ["2 зүүт, давхар оёдол", "#7c3aed"], OL: ["Оверлок (504/514)", "#16a34a"], FL: ["Хучих (406)", "#0891b2"], BH: ["Товчны нүх", "#d97706"], BS: ["Товч хадах", "#a16207"], IR: ["Индүү", "#dc2626"], MN: ["Гар ажил", "#64748b"] };
const PROD = {
  tee: { n: "Футболк (сүлжмэл)", area: 0.78, comps: ["Их бие", "Зах", "Ханцуй", "Угсралт", "Төгсгөл"], ops: [
    [1, "Мөр холбох, тууз хавчуулах", 0, "OL", 0.45, []], [2, "Захын туузыг цагираглах", 1, "SN", 0.2, []], [3, "Зах суулгах", 1, "OL", 0.55, [1, 2]],
    [4, "Арын захын тууз оёх", 1, "SN", 0.5, [3]], [5, "Захын дээгүүр хучих", 1, "FL", 0.4, [4]], [6, "Ханцуйн доод нугалаас", 2, "FL", 0.5, []],
    [7, "Ханцуй суулгах", 3, "OL", 0.9, [1, 6]], [8, "Хэмжээний шошго хадах", 1, "SN", 0.25, [4]], [9, "Хажуу ба ханцуйн доод оёх", 3, "OL", 0.95, [7]],
    [10, "Доод нугалаас хучих", 3, "FL", 0.6, [9]], [11, "Утас тайрах, шалгах", 4, "MN", 0.6, [8, 10]], [12, "Индүүдэх, эвхэх", 4, "IR", 0.7, [11]] ] },
  shirt: { n: "Эрэгтэй цамц (нэхмэл)", area: 1.62, comps: ["Зах", "Хумсаа", "Энгэр", "Ар", "Ханцуй", "Угсралт", "Төгсгөл"], ops: [
    [1, "Захыг оёж эргүүлэх", 0, "SN", 0.85, []], [2, "Захыг индүүдэх", 0, "IR", 0.7, [1]], [3, "Захын дээгүүр оёх", 0, "SN", 0.65, [2]],
    [4, "Захын суурь холбох", 0, "SN", 0.95, [3]], [5, "Хумсаа оёж эргүүлэх", 1, "SN", 0.9, []], [6, "Хумсааны дээгүүр оёх", 1, "SN", 0.6, [5]],
    [7, "Энгэрийн товчлуурын тууз", 2, "SN", 1.1, []], [8, "Халаас бэлтгэх, хадах", 2, "SN", 1.2, [7]], [9, "Арын нуруувч холбох", 3, "DN", 0.9, []],
    [10, "Мөр холбох (нуруувч)", 5, "DN", 0.85, [8, 9]], [11, "Ханцуйн ан цав", 4, "SN", 1.3, []], [12, "Ханцуй суулгах", 5, "DN", 1.6, [10, 11]],
    [13, "Хажуу ба ханцуйн доод", 5, "DN", 1.4, [12]], [14, "Хумсаа суулгах", 5, "SN", 1.3, [6, 13]], [15, "Зах суулгах", 5, "SN", 1.4, [4, 10]],
    [16, "Захын суурь бөглөх", 5, "SN", 1.0, [15]], [17, "Доод нугалаас", 5, "SN", 0.8, [13]], [18, "Товчны нүх гаргах", 6, "BH", 0.7, [14, 16, 17]],
    [19, "Товч хадах", 6, "BS", 0.65, [18]], [20, "Утас тайрах, шалгах", 6, "MN", 1.2, [19]], [21, "Индүүдэх, эвхэх, савлах", 6, "IR", 1.6, [20]] ] },
};
// дарааллын диаграмм: өмнөх/дараах, эрт/хожуу эхлэл (CPM), түвшин, RPW (өөрийн + бүх дараах үйлдлийн SMV)
function cpm(ops) {
  const n = ops.length, id = new Map(ops.map((o, i) => [o[0], i])), pre = ops.map((o) => o[5].map((p) => id.get(p)).filter((v) => v != null)), suc = ops.map(() => []);
  pre.forEach((ps, i) => ps.forEach((p) => suc[p].push(i)));
  const ES = new Float64Array(n), EF = new Float64Array(n), lvl = new Int16Array(n);
  for (let i = 0; i < n; i++) { let e = 0, l = 0; for (const p of pre[i]) { e = Math.max(e, EF[p]); l = Math.max(l, lvl[p] + 1); } ES[i] = e; EF[i] = e + ops[i][4]; lvl[i] = l; }
  let cp = 0; for (let i = 0; i < n; i++) cp = Math.max(cp, EF[i]);
  const LF = new Float64Array(n).fill(cp), LS = new Float64Array(n);
  for (let i = n - 1; i >= 0; i--) { for (const s of suc[i]) LF[i] = Math.min(LF[i], LS[s]); LS[i] = LF[i] - ops[i][4]; }
  const desc = ops.map(() => new Set()); for (let i = n - 1; i >= 0; i--) for (const s of suc[i]) { desc[i].add(s); for (const d of desc[s]) desc[i].add(d); }
  const rpw = ops.map((o, i) => { let s = o[4]; for (const d of desc[i]) s += ops[d][4]; return s; });
  let tot = 0; for (const o of ops) tot += o[4];
  return { n, id, pre, suc, ES, EF, LS, LF, lvl, cp, rpw, tot };
}

const M = {};

/* ======================= pattern — шулуун банзалны суурь эсгүүр, шалгалт, шатлал ======================= */
M.pattern = (X) => {
  const P = X.p, B = bag(), g10 = gate(10), S = 0.03;
  // хэмжээ (өндөр 164 см, сургалтын хүснэгт): хэмжээ → [От — бүсэлхийн тойрог, Об — ташааны тойрог]; цээж = 2·хэмжээ
  const SZ = { "42": [66, 92], "44": [70, 96], "46": [74, 100], "48": [78, 104], "50": [82, 108], "52": [86, 112], "54": [90, 116] }, SK = Object.keys(SZ);
  const DIST = { a: [0.45, 0.4, 0.15], b: [0.5, 0.35, 0.15], c: [0.4, 0.4, 0.2], d: [0.6, 0.3, 0.1] };
  const NEST = ["#2563eb", "#16a34a", "#dc2626", "#9333ea", "#ea580c", "#0891b2", "#ca8a04"];
  const STEPS = ["Тэгш өнцөгт: урт × ½(Об+Пб)", "Ташааны ба хажуугийн шугам", "Сэжүүрийн нийт хэмжээ, хуваарилалт", "Хажуугийн оёдлын муруй", "Ар, урдын сэжүүр", "Бүсэлхийн муруй", "Гүйцэт контур, утасны чиглэл"];
  const GP = [["A", "Арын дунд, бүсэлхий"], ["S1", "Хажуу (ар), бүсэлхий"], ["S2", "Хажуу (урд), бүсэлхий"], ["C", "Урдын дунд, бүсэлхий"], ["Ab", "Арын сэжүүрийн орой"], ["Fb", "Урдын сэжүүрийн орой"], ["Hs", "Ташаа, хажуу"], ["H1", "Ташаа, урдын дунд"], ["Ns", "Доод, хажуу"], ["N1", "Доод, урдын дунд"]];
  let seed = 1, meas = null, mT = -1, drawK = -1, dT = 0, graded = false, chk = null, dirty = true, paintD = true;
  const sz = () => pickK(SZ, P.sz, "46");
  const mOf = (k = 0) => { const [W0, H0] = meas || SZ[sz()]; return { W: W0 + +P.dW * k, H: H0 + +P.dH * k, L: +P.L + 0.5 * k, hd: +P.hd + 0.2 * k, ew: +P.ew, eh: +P.eh, d: DIST[pickK(DIST, P.dist, "a")], nb: P.nb === "1" ? 1 : 2 }; };
  // суурь зураг (см): x — арын дундаас урдын дунд руу, y — бүсэлхийн шугамаас доош
  function draft(m) {
    const Wh = (m.H + m.eh) / 2, xs = Wh / 2 - 1, St = Math.max(0, Wh - (m.W + m.ew) / 2), [ps, pb, pf] = m.d, nb = m.nb;
    return { m, Wh, xs, St, Ss: St * ps, Sb: St * pb, Sf: St * pf, nb, lb: clamp(m.hd - 4, 11, 15.5), lf: clamp(m.hd - 9, 7, 10), bx: nb === 2 ? [xs * 0.33, xs * 0.64] : [xs * 0.46], xf: Wh - (Wh - xs) * 0.42, L: m.L, hd: m.hd };
  }
  function geom(d) {
    const xbs = d.xs - d.Ss / 2, xfs = d.xs + d.Ss / 2, yB = (x) => 1 - 2 * (x / xbs) ** 2, yF = (x) => -((1 - (x - xfs) / (d.Wh - xfs)) ** 2);
    const seg = (x0, x1, f) => { const a = []; for (let i = 0; i <= 12; i++) { const x = lerp(x0, x1, i / 12); a.push([x, f(x)]); } return a; };
    const gaps = d.bx.map((x) => [x - d.Sb / d.nb / 2, x + d.Sb / d.nb / 2, x, d.lb, yB]); gaps.push([d.xf - d.Sf / 2, d.xf + d.Sf / 2, d.xf, d.lf, yF]);
    const wl = []; let x = 0; for (const gp of gaps.slice(0, d.nb)) { wl.push(seg(x, gp[0], yB)); x = gp[1]; } wl.push(seg(x, xbs, yB));
    const gf = gaps[d.nb]; wl.push(seg(xfs, gf[0], yF)); wl.push(seg(gf[1], d.Wh, yF));
    const darts = gaps.map(([a, b, xc, l, f]) => { const ya = f(a), yb = f(b), xa = b - a > 1e-6 ? ((b * b - a * a) + (l - yb) ** 2 - (l - ya) ** 2) / (2 * (b - a)) : xc; return [[a, ya], [xa, l], [b, yb]]; });
    const bez = (p0, q, p1) => { const a = []; for (let i = 0; i <= 16; i++) { const t = i / 16, u = 1 - t; a.push([u * u * p0[0] + 2 * u * t * q[0] + t * t * p1[0], u * u * p0[1] + 2 * u * t * q[1] + t * t * p1[1]]); } return a; };
    const sB = bez([xbs, -1], [d.xs, d.hd * 0.4], [d.xs, d.hd]), sF = bez([xfs, -1], [d.xs, d.hd * 0.4], [d.xs, d.hd]);
    return { xbs, xfs, wl, darts, sB, sF, wNet: wl.reduce((s, a) => s + plen(a), 0), lsB: plen(sB) + d.L - d.hd, lsF: plen(sF) + d.L - d.hd, legs: darts.map(([l, a, r]) => [Math.hypot(a[0] - l[0], a[1] - l[1]), Math.hypot(a[0] - r[0], a[1] - r[1])]) };
  }
  const keyPts = (d, G) => ({ A: [0, 1], S1: [G.xbs, -1], S2: [G.xfs, -1], C: [d.Wh, 0], Ab: [d.bx[0], d.lb], Fb: [d.xf, d.lf], Hs: [d.xs, d.hd], H1: [d.Wh, d.hd], Ns: [d.xs, d.L], N1: [d.Wh, d.L] });
  function evaluate(d, G) {
    const m = d.m, tgt = (m.W + m.ew) / 2, dw = G.wNet - tgt, sd = G.lsB - G.lsF, legd = Math.max(...G.legs.map(([a, b]) => Math.abs(a - b))), sb = d.Sb / d.nb;
    const C = [
      [Math.abs(dw) <= 0.5, `Бүсэлхий: эсгүүр ${nf(G.wNet, 1)} / зорилт ${nf(tgt, 1)} см`], [Math.abs(sd) <= 0.3, `Хажуугийн оёдол ар/урд ${nf(G.lsB, 1)} / ${nf(G.lsF, 1)} см`],
      [legd <= 0.1, `Сэжүүрийн хөл тэгшилсэн (зөрүү ${nf(legd, 2)} см)`], [sb <= 3.5, `Арын сэжүүр ${nf(sb, 1)} см (≤ 3.5)`], [d.Sf <= 2.5, `Урдын сэжүүр ${nf(d.Sf, 1)} см (≤ 2.5)`],
      [d.Ss / 2 <= 3.2, `Хажуугийн хасалт хэсэг бүрд ${nf(d.Ss / 2, 1)} см (≤ 3.2)`], [m.eh >= 2, `Ташааны чөлөө ${nf(m.eh, 1)} см (≥ 2)`], [m.ew <= 2, `Бүсэлхийн чөлөө ${nf(m.ew, 1)} см (≤ 2)`],
      [!(d.L >= 58 && !P.slit), d.L >= 58 ? (P.slit ? "Алхах чөлөө: арын ан цавтай" : "Алхах чөлөө: ан цав шаардлагатай") : "Алхах чөлөө: богино банзал"]];
    return { C, ok: C.filter((c) => c[0]).length, tgt };
  }
  const nest = () => { const n = clamp(+P.ns | 0, 1, 7), h = (n - 1) >> 1, i0 = SK.indexOf(sz()), a = []; for (let k = -h; k <= n - 1 - h; k++) if (i0 + k >= 0 && i0 + k < SK.length) a.push(k); return a; };

  /* ---- 3D: эсгүүрийн ширээ (цаас), манекен, хэмжих тууз, харандаа, L-өнцөгт, муруй шугам, самбар ---- */
  X.add(X.box(6.7, 0.012, 6.7, "#a8a29e"), 1.4, 0, 0);
  const pap = cplane(X, B, 6.4, 6.4, 1024, 1024, { r: 0.92 }); pap.mesh.rotation.x = -Math.PI / 2; X.add(pap.mesh, 1.4, 0.014, 0); X.tag(pap.mesh, "Эсгүүрийн цаас (тор 5 см)");
  const PX0 = 70, PY0 = 90; let SC = 12;
  const w3 = (p) => [1.4 - 3.2 + (PX0 + p[0] * SC) / 1024 * 6.4, -3.2 + (PY0 + p[1] * SC) / 1024 * 6.4];
  const sq = X.box(0.32, 0.02, 5.6, "#facc15", { m: 0.3 }); X.add(sq, 5.0, 0.02, 0.3); const sq2 = X.box(3.0, 0.02, 0.32, "#facc15", { m: 0.3 }); X.add(sq2, 6.35, 0.02, 2.95); X.tag(sq, "L-өнцөгт шугам (60 см)");
  const hc = X.tube([[5.6, 0.03, -2.6], [6.2, 0.03, -1.6], [6.5, 0.03, -0.2], [6.55, 0.03, 1.2]], 0.07, "#93c5fd", { r: 0.4 }); hc.scale.y = 0.3; X.g.add(hc); X.tag(hc, "Ташааны муруй шугам");
  const pen = new T.Group(); X.add(pen, 2, 0, 0); const pb = X.cyl(0.04, 0.04, 1.0, "#f59e0b", { r: 0.5 }); pb.position.y = 0.06; pen.add(pb); pen.rotation.set(0.5, 0, -0.35); X.tag(pb, "Харандаа");
  const fMat = B(mtl(X, "#f1f5f9", { r: 0.72 }));
  let body = null, form = null, pFrom = [2, 0], pTo = [2, 0];
  const tape = new T.Mesh(B(new T.TorusGeometry(1, 0.025, 6, 48)), B(mtl(X, "#facc15", { r: 0.5 }))); tape.rotation.x = Math.PI / 2; tape.visible = false; X.add(tape, 6.3, 0, -1.3);
  const vt = X.box(0.05, 1, 0.012, "#facc15"); vt.visible = false; X.add(vt, 6.3, 0, -1.3);
  function buildForm() {
    if (form) { X.g.remove(form.g); form.g.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); }
    const [w, p] = SZ[sz()]; body = { h: 164, b: 2 * +sz(), w, p }; form = avatar(X, B, body, S, "#f1f5f9", { form: true, mat: fMat }); X.add(form.g, 6.3, 0, -1.3); X.tag(form.torso, `Манекен, хэмжээ ${sz()} (От ${w}, Об ${p} см)`);
  }
  const { g: sg, scr } = stand(X, 4.2, 2.8, 0.25); X.add(sg, -4.5, 0, -2.0); sg.rotation.y = 0.34;

  function outline(c, d, col, lw) {
    const G = geom(d), sp = (p) => [PX0 + p[0] * SC, PY0 + p[1] * SC];
    const poly = (a) => { c.beginPath(); a.forEach((p, i) => { const [x, y] = sp(p); i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke(); };
    c.strokeStyle = col; c.lineWidth = lw; G.wl.forEach(poly); G.darts.forEach(poly); poly(G.sB); poly(G.sF);
    poly([[d.xs, d.hd], [d.xs, d.L]]); poly([[0, 1], [0, d.L], [d.Wh, d.L], [d.Wh, 0]]);
    if (P.slit && d.L >= 40) poly([[0, d.L - 18], [-4, d.L - 16], [-4, d.L], [0, d.L]]);
    return G;
  }
  function paint() {
    const c = pap.c, ks = nest(), dmx = draft(mOf(Math.max(0, ...ks))), d = draft(mOf(0)), G = geom(d), k = drawK;
    SC = Math.min((1024 - PX0 - 60) / (dmx.Wh + 3), (1024 - PY0 - 40) / (dmx.L + 2));
    c.fillStyle = "#fbf7ee"; c.fillRect(0, 0, 1024, 1024); c.strokeStyle = "#d9cdb4"; c.lineWidth = 1.5;
    for (let v = 0; PX0 + v * SC < 1024; v += 5) { c.beginPath(); c.moveTo(PX0 + v * SC, 0); c.lineTo(PX0 + v * SC, 1024); c.stroke(); }
    for (let v = -5; PY0 + v * SC < 1024; v += 5) { c.beginPath(); c.moveTo(0, PY0 + v * SC); c.lineTo(1024, PY0 + v * SC); c.stroke(); }
    const sp = (p) => [PX0 + p[0] * SC, PY0 + p[1] * SC], ink = "#1e293b", aux = "#94a3b8";
    const poly = (a, col, lw, dash) => { c.strokeStyle = col; c.lineWidth = lw; c.setLineDash(dash || []); c.beginPath(); a.forEach((p, i) => { const [x, y] = sp(p); i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke(); c.setLineDash([]); };
    const lab = (s, p, dx = 6, dy = -14, col = "#334155") => { const [x, y] = sp(p); txt(c, s, x + dx, y + dy, { f: F(18, 700), c: col }); };
    if (graded) ks.forEach((kk, i) => { if (kk) outline(c, draft(mOf(kk)), NEST[i % 7], 2); });
    if (k >= 0) { poly([[0, 0], [d.Wh, 0], [d.Wh, d.L], [0, d.L], [0, 0]], aux, 2); lab(`½(Об+Пб) = ${nf(d.Wh, 1)} см`, [d.Wh * 0.28, 0], 0, -30); lab(`Дю = ${nf(d.L, 0)}`, [0, d.L * 0.55], 8, 0); }
    if (k >= 1) { poly([[0, d.hd], [d.Wh, d.hd]], aux, 2, [10, 8]); poly([[d.xs, d.hd], [d.xs, d.L]], ink, 3); lab("Т", [0, d.hd]); lab("Т₁", [d.Wh, d.hd], -26); lab(`хажуу: ½·${nf(d.Wh, 1)} − 1`, [d.xs, (d.hd + d.L) / 2], 8, 0); }
    if (k >= 2) { for (const p of [[G.xbs, -1], [G.xfs, -1]]) { const [x, y] = sp(p); c.fillStyle = "#be185d"; c.beginPath(); c.arc(x, y, 6, 0, TAU); c.fill(); }
      lab(`ΣВ = ${nf(d.St, 1)}: хажуу ${nf(d.Ss, 1)} · ар ${nf(d.Sb, 1)} · урд ${nf(d.Sf, 1)}`, [d.Wh * 0.05, d.hd], 0, 30, "#be185d"); }
    if (k >= 3) { poly(G.sB, ink, 3); poly(G.sF, ink, 3); }
    if (k >= 4) G.darts.forEach((a) => poly(a, "#be185d", 3));
    if (k >= 5) G.wl.forEach((a) => poly(a, ink, 3));
    if (k >= 6) { outline(c, d, ink, 4.5);
      for (const x of [d.xs * 0.5, (d.xs + d.Wh) / 2]) { poly([[x, d.hd + 6], [x, d.L - 6]], "#475569", 2); const [ax, ay] = sp([x, d.hd + 6]); c.fillStyle = "#475569"; c.beginPath(); c.moveTo(ax, ay - 10); c.lineTo(ax - 7, ay + 4); c.lineTo(ax + 7, ay + 4); c.fill(); }
      lab("АР", [d.xs * 0.42, d.L - 8], 0, 0, "#0f172a"); lab("УРД", [(d.xs + d.Wh) / 2 - 3, d.L - 8], 0, 0, "#0f172a"); lab("2 ш (нугалаагаар)", [d.Wh * 0.6, d.L - 3], 0, 0, "#64748b"); }
    pap.tex.needsUpdate = true;
  }
  function draw() {
    const d = draft(mOf(0)), G = geom(d), [W0, H0] = SZ[sz()];
    scr.set((c, W, H) => {
      txt(c, `Шулуун банзалны суурь эсгүүр · хэмжээ ${sz()} · өндөр 164`, 22, 30, { f: F(24), c: "#e2e8f0", mw: W - 44 });
      if (graded) {
        txt(c, `Шатлалын дүрэм: нэг хэмжээ (От +${+P.dW}, Об +${+P.dH} см)`, 22, 72, { f: F(20, 600), c: "#fbbf24", mw: W - 44 });
        const d1 = draft(mOf(1)), K0 = keyPts(d, G), K1 = keyPts(d1, geom(d1)); let y = 110;
        txt(c, "Цэг", 22, y, { f: F(18, 600), c: "#94a3b8" }); txt(c, "Δx, см", W - 200, y, { f: F(18, 600), c: "#94a3b8", a: "right" }); txt(c, "Δy, см", W - 30, y, { f: F(18, 600), c: "#94a3b8", a: "right" }); y += 34;
        for (const [k, n] of GP) { txt(c, n, 22, y, { f: F(19, 600), c: "#e2e8f0", mw: W - 300 }); txt(c, nf(K1[k][0] - K0[k][0], 2), W - 200, y, { f: F(20), c: "#7dd3fc", a: "right" }); txt(c, nf(K1[k][1] - K0[k][1], 2), W - 30, y, { f: F(20), c: "#7dd3fc", a: "right" }); y += 31; }
        return;
      }
      let y = kv(c, [["От / Об (" + (meas ? "хэмжсэн" : "хүснэгтийн") + ")", `${nf(meas ? meas[0] : W0, 1)} / ${nf(meas ? meas[1] : H0, 1)} см`], ["Пт / Пб (чөлөө)", `${+P.ew} / ${+P.eh} см`], ["½(Об + Пб) — эсгүүрийн өргөн", `${nf(d.Wh, 1)} см`],
        ["ΣВ = ½(Об+Пб) − ½(От+Пт)", `${nf(d.St, 1)} см`], ["Хажуу / ар / урд", `${nf(d.Ss, 1)} / ${nf(d.Sb, 1)} / ${nf(d.Sf, 1)} см`], ["Сэжүүрийн урт ар / урд", `${nf(d.lb, 1)} / ${nf(d.lf, 1)} см`]], 22, 74, W - 44, 36);
      if (chk) { y += 6; for (const [ok, s] of chk.C) { txt(c, (ok ? "✓ " : "✗ ") + s, 22, y, { f: F(19, 600), c: ok ? "#86efac" : "#fca5a5", mw: W - 44 }); y += 29; } }
      else { y += 8; STEPS.forEach((s, i) => { txt(c, `${i + 1}. ${s}`, 22, y, { f: F(19, 600), c: i <= drawK ? "#86efac" : "#64748b", mw: W - 44 }); y += 30; }); }
    });
  }
  function check() {
    if (drawK < 6) { X.note("Эхлээд суурь эсгүүрийг бүтэн зур", true); return; }
    const d = draft(mOf(0)), G = geom(d); chk = evaluate(d, G); X.step(3);
    X.row([sz(), `${nf(d.m.W, 1)} / ${nf(d.m.H, 1)}`, nf(d.Wh, 1), nf(d.St, 1), `${nf(d.Ss / 2, 1)} / ${nf(d.Sb / d.nb, 1)} / ${nf(d.Sf, 1)}`, `${nf(G.wNet, 1)} / ${nf(chk.tgt, 1)}`, `${chk.ok}/${chk.C.length}`]);
    const bad = chk.C.filter((x) => !x[0]).map((x) => x[1]);
    X.result(`<b>Суурь эсгүүрийн шалгалт:</b> ${chk.ok}/${chk.C.length} шалгуур хангав. ${bad.length ? "Засах: " + esc(bad.join("; ")) + "." : "Эсгүүр хэмжээ, сэжүүр, чөлөөний шаардлагыг хангаж байна — шатлал хийж болно."}`);
    dirty = true;
  }
  function grade() {
    if (drawK < 6) { X.note("Эхлээд суурь эсгүүрийг зур", true); return; }
    graded = true; X.step(4); X.plotClear(); const ks = nest(), i0 = SK.indexOf(sz()); let worst = 0;
    for (const k of ks) { const d = draft(mOf(k)), G = geom(d), e = evaluate(d, G), s = SK[i0 + k];
      X.row([s, `${nf(d.m.W, 1)} / ${nf(d.m.H, 1)}`, nf(d.Wh, 1), nf(d.St, 1), `${nf(d.Ss / 2, 1)} / ${nf(d.Sb / d.nb, 1)} / ${nf(d.Sf, 1)}`, `${nf(G.wNet, 1)} / ${nf(e.tgt, 1)}`, `${e.ok}/${e.C.length}`]);
      X.plot(0, +s, +(d.Ss / 2).toFixed(2)); X.plot(1, +s, +(d.Sb / d.nb).toFixed(2)); X.plot(2, +s, +d.Sf.toFixed(2)); worst = Math.max(worst, d.Sb / d.nb - 3.5, d.Sf - 2.5, d.Ss / 2 - 3.2); }
    X.step(5); const dW = +P.dW, dH = +P.dH;
    X.result(`<b>Шатлал:</b> ${ks.length} хэмжээ (${SK[i0 + ks[0]]}–${SK[i0 + ks[ks.length - 1]]}), арын дундын бүсэлхийн цэгээс тулгав. Нэг хэмжээнд ½(Об+Пб) ${nf(dH / 2, 1)} см, ΣВ ${nf((dH - dW) / 2, 1)} см өөрчлөгдөнө. ${dW !== dH ? "От ба Об-ийн шатлал ялгаатай тул сэжүүрийн хэмжээ хэмжээ бүрд өөр — " : "Сэжүүрийн хэмжээ тогтмол — "}${worst > 0 ? "<b>хязгаараас давсан хэмжээ бий</b>: тэр хэмжээнд сэжүүрийг хувааж эсвэл хуваарилалтыг өөрчил." : "бүх хэмжээнд сэжүүр хязгаарт багтав."}`);
    dirty = paintD = true;
  }
  const I = {
    title: "Хувцасны эсгүүр зохион бүтээх: шулуун банзалны суурь эсгүүр ба хэмжээний шатлал",
    goal: "Манекенаас <b>бүсэлхий (От), ташааны (Об) тойргийг хэмжиж</b>, чөлөө (Пт, Пб)-г сонгон шулуун банзалны <b>суурь эсгүүрийг алхам алхмаар</b> зурах: эсгүүрийн өргөн ½(Об+Пб), нийт сэжүүр ΣВ ба хажуу, ар, урдын <b>хуваарилалт</b>, хажуугийн оёдлын шилжилт, бүсэлхийн муруй. Эсгүүрийг <b>хэмжиж шалгаж</b>, цэг бүрийн <b>шатлалын дүрэм (Δx, Δy)</b>-ийг хэмжээний ялгавраар тооцон хэмжээний үүр гаргах.",
    kit: ["Даавуун манекен (хэмжээ 42–54), хэмжих тууз", "Эсгүүрийн цаас, L-өнцөгт шугам, ташааны муруй шугам, харандаа", "Хэмжээний хүснэгт (өндөр 164 см)", "Шатлалын хүснэгт, CAD эсгүүрийн програм (харьцуулах)"],
    theory: "<p><b>Суурь тор:</b> эсгүүрийн өргөн = ½(Об + Пб), урт = Дю, ташааны шугам бүсэлхийнээс 0.11·өндөр орчим (16–22 см). Хажуугийн шугамыг ½ өргөнөөс 1 см ар тийш шилжүүлнэ (урд хэсэг ар хэсгээс 2 см өргөн).</p>" +
      "<p><b>Сэжүүрийн нийт хэмжээ:</b> ΣВ = ½(Об + Пб) − ½(От + Пт); хажуу, ар, урдад хувааж (жишээ 45/40/15 %) нэг сэжүүрийн хэмжээ арын хувьд ≤ 3–3.5 см, урдын хувьд ≤ 2.5 см байх (эс бөгөөс хоёр сэжүүр). Арын дундыг 1 см буулгаж, хажуугийн цэгийг 1 см өргөснөөр бүсэлхийн муруй биеийн хэлбэрт нийцнэ.</p>" +
      "<p><b>Шатлал (grading):</b> цэг бүрийн шилжилт Δ = f(m + Δm) − f(m) — томьёо шугаман тул шатлалын дүрэм хэмжээ бүрд тогтмол. Хэмжээний үүрийг нэг лавлах цэгээс (арын дунд, бүсэлхий) тулгана. Хэмжээний хүснэгт, чөлөөний утгууд сургалтын.</p>",
    safety: "Хайч, хутгыг ирийг доош харуулж тавь; цаас эсгэхэд хуруугаа хутганы замаас холдуул. Манекенийг тулгуурт бэхэлж, хэмжих туузыг чангалж татахгүй (хэмжилт буурна).",
    steps: ["Манекенаас От, Об-ийг хэмжинэ", "Суурь эсгүүрийг алхам алхмаар зурна", "Чөлөө, сэжүүрийн хуваарилалтыг сонгоно", "Эсгүүрийг хэмжиж шалгана", "Шатлалын дүрэм тооцож хэмжээний үүр гаргана", "Хэмжээ бүрийн сэжүүрийг харьцуулж дүгнэнэ"],
    params: [
      { k: "sz", n: "Суурь хэмжээ (От / Об)", opts: SK.map((k) => [k, `${k}: ${SZ[k][0]} / ${SZ[k][1]} см`]), v: "46" },
      { k: "L", n: "Банзалны урт (Дю)", u: "см", min: 45, max: 80, step: 1, v: 60 },
      { k: "hd", n: "Ташааны гүн", u: "см", min: 16, max: 22, step: 0.5, v: 18.5 },
      { k: "ew", n: "Бүсэлхийн чөлөө (Пт)", u: "см", min: 0, max: 3, step: 0.5, v: 1 },
      { k: "eh", n: "Ташааны чөлөө (Пб)", u: "см", min: 0, max: 6, step: 0.5, v: 2 },
      { k: "dist", n: "Сэжүүрийн хуваарилалт (хажуу/ар/урд)", opts: [["a", "45 / 40 / 15 %"], ["b", "50 / 35 / 15 %"], ["c", "40 / 40 / 20 %"], ["d", "60 / 30 / 10 %"]], v: "a" },
      { k: "nb", n: "Арын сэжүүрийн тоо (тал бүрд)", opts: [["2", "2"], ["1", "1"]], v: "2" },
      { k: "slit", n: "Арын ан цав (шлиц)", bool: true, v: true },
      { k: "dW", n: "Шатлал: бүсэлхий", u: "см", min: 2, max: 6, step: 1, v: 4 },
      { k: "dH", n: "Шатлал: ташаа", u: "см", min: 2, max: 6, step: 1, v: 4 },
      { k: "ns", n: "Үүрэнд хэмжээний тоо", u: "", min: 3, max: 7, step: 2, v: 5 },
    ],
    actions: [{ k: "meas", n: "Манекен хэмжих", icon: "search" }, { k: "draw", n: "Суурь зурах", pri: true, icon: "rec" }, { k: "check", n: "Эсгүүр шалгах", icon: "check" }, { k: "grade", n: "Шатлах (үүр)", icon: "board" }],
    chart: { x: "Хэмжээ", y: "Сэжүүр, см", type: "both", series: [{ n: "Хажуу (хэсэг бүрд)", c: "#2563eb" }, { n: "Ар (нэг сэжүүр)", c: "#be185d" }, { n: "Урд", c: "#16a34a" }], lines: [{ y: 3.5, n: "Арын хязгаар", c: "#dc2626" }, { y: 2.5, n: "Урдын хязгаар", c: "#f59e0b" }] },
    cols: ["Хэмжээ", "От / Об, см", "½(Об+Пб), см", "ΣВ, см", "Хажуу / ар / урд, см", "Бүсэлхий: эсгүүр / зорилт", "Шалгуур"],
    view: { pos: [0.4, 8.8, 9.6], target: [0.8, 0.9, -0.4] },
    reset() { seed = newSeed(); meas = null; mT = -1; drawK = 6; dT = 0; graded = false; chk = null; tape.visible = vt.visible = false; buildForm(); X.plotClear(); X.clearRows(); X.result(null); dirty = paintD = true; },
    onParam(k) { if (k === "sz") { meas = null; buildForm(); } chk = null; if (k !== "ns") graded = false; else if (graded) grade(); X.step(2); dirty = paintD = true; },
    onAction(k) {
      if (k === "meas") { if (mT < 0) { mT = 0; X.note("Хэмжих тууз: бүсэлхий → ташаа → урт"); } }
      else if (k === "draw") { if (dT > 0 && drawK < 6) return; drawK = 0; dT = 0.01; graded = false; chk = null; X.step(1); paintD = true; }
      else if (k === "check") check();
      else if (k === "grade") grade();
      dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (mT >= 0) { mT += dt; const fz = form.g.position, [w, p] = SZ[sz()], ph = mT < 1.3 ? 0 : mT < 2.6 ? 1 : 2;
        if (ph < 2) { const g = ph ? p : w, y = body.h * (ph ? 0.52 : 0.62) * S, r = gr(g) * S * 1.03; tape.visible = true; vt.visible = false; tape.position.set(fz.x, y, fz.z); tape.scale.set(r, r * EK, r); }
        else { tape.visible = false; vt.visible = true; vt.position.set(fz.x + gr(p) * S * 1.05, body.h * 0.62 * S - +P.L * S, fz.z); vt.scale.y = +P.L * S; }
        if (mT > 3.4) { mT = -1; tape.visible = vt.visible = false; const r = rng(seed); meas = [+(w + r.g() * 0.3).toFixed(1), +(p + r.g() * 0.3).toFixed(1)]; X.step(0); X.note(`Хэмжсэн: От ${meas[0]} см, Об ${meas[1]} см`); chk = null; dirty = paintD = true; } }
      if (dT > 0 && drawK < 6) { dT += dt; if (dT > 0.9) { dT = 0.01; drawK++; paintD = dirty = true; if (drawK >= 6) { dT = 0; X.note("Суурь эсгүүр бэлэн — «Эсгүүр шалгах»"); } } }
      if (drawK >= 0) { const d = draft(mOf(0)), G = geom(d), K = keyPts(d, G), tg = [K.N1, K.Ns, K.S1, K.Hs, K.Ab, K.C, K.A][clamp(drawK, 0, 6)], [wx, wz] = w3(tg);
        pen.position.x += (wx - pen.position.x) * Math.min(1, dt * 6); pen.position.z += (wz - pen.position.z) * Math.min(1, dt * 6); }
      if ((dirty || paintD) && g10(dt)) { if (paintD) { paintD = false; paint(); } dirty = false; draw(); }
    },
    read() { const d = draft(mOf(0)); return [["½(Об+Пб)", nf(d.Wh, 1), "см"], ["ΣВ", nf(d.St, 1), "см"], ["Алхам", drawK < 0 ? "—" : `${drawK + 1}/7`]]; },
    busy: () => mT >= 0 || (dT > 0 && drawK < 6),
    snap: () => ({ seed, ms: meas, k: drawK, g: graded ? 1 : 0, c: chk ? 1 : 0 }),
    load(s) {
      if (!s) return; seed = seedOf(s.seed, seed);
      meas = Array.isArray(s.ms) && s.ms.length === 2 ? [num(s.ms[0], 70, 40, 140), num(s.ms[1], 96, 60, 160)] : null;
      const k = clamp(fin(+s.k, -1) | 0, -1, 6); if (k !== drawK) { drawK = k; dT = 0; }
      graded = !!s.g && drawK >= 6; chk = s.c && drawK >= 6 ? evaluate(draft(mOf(0)), geom(draft(mOf(0)))) : null; dirty = paintD = true;
    },
    dispose() { B.free(); },
  };
  return I;
};

/* ======================= 3d — 2D эсгүүрээс 3D угсралт: оёдлын хос, ханцуйн толгойн чөлөө, оёдлын зах ======================= */
M["3d"] = (X) => {
  const P = X.p, B = bag(), g10 = gate(8), S = 0.034, BD = { h: 164, b: 96, w: 78, p: 104 }, EASE = 8, LB = 62, NW = 8, SH = 12, SLOPE = 0.35, SL = 12;
  const NX = 16, NY = 18, NV = (NX + 1) * (NY + 1);
  const woven = () => P.fab !== "knit";
  // квадрат эллипсийн нуман урт (Рамануджан/4)
  const qe = (a, b) => Math.PI / 4 * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b)));
  const arc = (f, a, b, n = 48) => { let s = 0, p = f(a); for (let i = 1; i <= n; i++) { const q = f(lerp(a, b, i / n)); s += Math.hypot(q[0] - p[0], q[1] - p[1]); p = q; } return s; };
  // эсгүүрийн хэлбэр (см): урд/ар хэсэг (бүтэн), ханцуй; ирмэг бүрийн төрөл: s — гол оёдол, h — нугалаас, n — зах
  function shapes() {
    const W2 = (BD.b + EASE) / 4, ad = +P.ad, bw = +P.bw, ch = +P.ch, bd = woven() && !P.dart ? 0.12 * (BD.b - 88) + 2.2 : 0;
    const body = (nd, sh, side) => {
      const sx = NW + sh * Math.cos(SLOPE), sy = sh * Math.sin(SLOPE), half = [];
      for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI / 2; half.push([NW * Math.sin(a), nd * Math.cos(a), i < 8 ? "n" : "s"]); }
      half.push([sx, sy, "s"]);
      for (let i = 1; i <= 10; i++) { const f = i / 10 * Math.PI / 2; half.push([sx + (W2 - sx) * (1 - Math.cos(f)), sy + (ad - sy) * Math.sin(f), "s"]); }
      half.push([W2, LB + side, "h"]);
      // толин тусгал: цэг бүрийн төрөл — тэндээс дараагийн цэг хүртэлх ирмэгийнх (−hᵢ → −hᵢ₋₁ ирмэг нь hᵢ₋₁ → hᵢ-тэй ижил)
      const pts = []; for (let i = half.length - 1; i >= 1; i--) pts.push([-half[i][0], half[i][1], half[i - 1][2]]); for (const p of half) pts.push(p.slice());
      return { pts, sx, sy, W2, arm: arc((f) => [sx + (W2 - sx) * (1 - Math.cos(f)), sy + (ad - sy) * Math.sin(f)], 0, Math.PI / 2), side: LB + side - ad, neck: qe(nd, NW) };
    };
    const fr = body(9, SH, bd), bk = body(2.2, SH + +P.bse, 0);
    const capF = (x) => [x, ch * (1 - (1 + Math.cos(Math.PI * x / (bw / 2))) / 2)];
    const sl = []; for (let i = 0; i <= 20; i++) { const p = capF(lerp(-bw / 2, bw / 2, i / 20)); sl.push([p[0], p[1], "s"]); }
    sl.push([bw / 2 - 1.5, ch + SL, "h"]); sl.push([-bw / 2 + 1.5, ch + SL, "s"]);
    const cap = arc(capF, -bw / 2, bw / 2, 80);
    return { fr, bk, sl, cap, arm: fr.arm + bk.arm, neck: 2 * (fr.neck + bk.neck), bd, ch, bw, ad, W2 };
  }
  // ирмэг бүрт өөрийн өргөнтэй офсет (огтлолцох шугамаар, mitre)
  function offset(pts, dist) {
    const n = pts.length, A = parea(pts), sg = A > 0 ? 1 : -1, L = [];
    for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1, d = dist(p[2]); const nx = sg * dy / l, ny = -sg * dx / l; L.push([p[0] + nx * d, p[1] + ny * d, dx / l, dy / l]); }
    const out = [];
    for (let i = 0; i < n; i++) { const a = L[(i - 1 + n) % n], b = L[i], cr = a[2] * b[3] - a[3] * b[2];
      if (Math.abs(cr) < 0.02) { out.push([b[0], b[1]]); continue; }
      const t = ((b[0] - a[0]) * b[3] - (b[1] - a[1]) * b[2]) / cr; out.push([a[0] + a[2] * t, a[1] + a[3] * t]); }
    return out;
  }
  const saOf = (k) => (k === "h" ? +P.hem : k === "n" ? 0.7 : +P.sa);

  /* ---- 3D: аватар, хэсгүүд (тор хавтгай → ороосон хэлбэр), оёдлын шугам, самбар ---- */
  const av = avatar(X, B, BD, S, "#e2c3a6"); X.add(av.g, 0, 0, -0.6); X.tag(av.torso, "Аватар (хэмжээ 48: цээж 96, бүсэлхий 78, ташаа 104 см)");
  const rings = bodyRings(BD), gAt = (y) => { if (y <= rings[0][0]) return rings[0][1]; for (let i = 1; i < rings.length; i++) if (y <= rings[i][0]) return lerp(rings[i - 1][1], rings[i][1], (y - rings[i - 1][0]) / (rings[i][0] - rings[i - 1][0])); return rings[rings.length - 1][1]; };
  const YT = BD.h * 0.825, COL = { fr: "#93c5fd", bk: "#7dd3fc", sl: "#a5b4fc", nb: "#f9a8d4" };
  const PCS = [{ k: "fr", n: "Урд хэсэг", fx: -3.9, fz: 1.3 }, { k: "bk", n: "Ар хэсэг", fx: 3.9, fz: 1.3 }, { k: "sl", n: "Ханцуй (зүүн)", fx: -6.2, fz: 0.3, sd: -1 }, { k: "sl", n: "Ханцуй (баруун)", fx: 6.2, fz: 0.3, sd: 1 }, { k: "nb", n: "Захын тууз", fx: 0, fz: 2.7 }];
  for (const pc of PCS) {
    const geo = B(new T.PlaneGeometry(1, 1, NX, NY)), [cv, c] = canvas(256, 256), tex = B(ctex(cv));
    const mt = B(new T.MeshStandardMaterial({ map: tex, side: T.DoubleSide, transparent: true, alphaTest: 0.35, roughness: 0.85, emissive: X.col("#000000") }));
    pc.mesh = new T.Mesh(geo, mt); pc.mesh.frustumCulled = false; X.g.add(pc.mesh); pc.cv = cv; pc.c = c; pc.tex = tex; pc.mt = mt; pc.F = new Float32Array(NV * 3); pc.W = new Float32Array(NV * 3); X.tag(pc.mesh, pc.n);
  }
  const SEAMS = ["sh", "sd", "ar", "ua", "nk"], SL3 = {}; for (const k of SEAMS) SL3[k] = pline(X, 160, "#22c55e", { seg: true });
  const { g: sg, scr } = stand(X, 3.6, 2.4, 0.25); X.add(sg, -4.3, 0, -2.4); sg.rotation.y = 0.38;
  let sh = null, pairs = [], pi = 0, tM = 0, tT = 0, cut = null, dirty = true, built = false;

  function pairList(s) {
    const W = woven(), bse = +P.bse, nbr = +P.nb, ease = s.cap - s.arm, band = s.neck * nbr / 100;
    return [
      { n: "Мөр: урд ↔ ар", a: SH, b: SH + bse, ok: W ? bse >= 0 && bse <= 1.0 : bse <= 0.4, tol: W ? "ар 0…1 см шахна" : "≤ 0.4 см", k: "sh" },
      { n: "Хажуу: урд ↔ ар", a: s.fr.side, b: s.bk.side, ok: Math.abs(s.fr.side - s.bk.side) <= 0.3, tol: "±0.3 см", k: "sd" },
      { n: "Суугаа ↔ ханцуйн толгой", a: s.arm, b: s.cap, ok: W ? ease >= 1.5 && ease <= 4 : ease >= -0.5 && ease <= 1, tol: W ? "чөлөө 1.5…4 см" : "чөлөө −0.5…1 см", k: "ar", d: ease },
      { n: "Ханцуйн доод оёдол", a: Math.hypot(1.5, SL), b: Math.hypot(1.5, SL), ok: true, tol: "±0.3 см", k: "ua" },
      { n: "Зах ↔ тууз", a: s.neck, b: band, ok: W ? nbr >= 97 : nbr >= 85 && nbr <= 92, tol: W ? "тууз 97…100 %" : "тууз 85…92 % (сунгаж оёно)", k: "nk", d: band - s.neck },
    ];
  }
  // хэсгийн тор: хавтгай (ширээн дээр) ба ороосон (аватар дээр) байрлал
  function build() {
    sh = shapes(); pairs = pairList(sh); const Rg = (yc) => { const g = gAt(yc), ga = yc < YT - sh.ad ? BD.b + EASE : g; return Math.max(gr(g) + 0.5, gr(ga)); };
    const rS = sh.bw / TAU;
    for (const pc of PCS) {
      let bx0, by0, w, h, wrap;
      if (pc.k === "fr" || pc.k === "bk") { w = sh.W2 * 2 + 8; h = LB + 8; bx0 = -w / 2; by0 = -4; const th0 = pc.k === "fr" ? 0 : Math.PI;
        wrap = (xc, yc) => { const yw = YT - yc, R = Rg(yw), th = th0 + (pc.k === "fr" ? 1 : -1) * xc / (R * (1 + EK) / 2); return [Math.sin(th) * R * S, yw * S, Math.cos(th) * R * EK * S - 0.6]; }; }
      else if (pc.k === "sl") { w = sh.bw + 6; h = sh.ch + SL + 6; bx0 = -w / 2; by0 = -3; const sd = pc.sd, ax = sd * (gr(BD.b) + 2) * S, ay = BD.h * 0.8 * S, dx = sd * Math.sin(0.16), dy = -Math.cos(0.16), e2x = -dy * sd, e2y = dx * sd;
        wrap = (xc, yc) => { const t = (yc - sh.ch * 0.55) * S, ph = xc / rS, r = rS * 1.15 * S; return [ax + dx * t + Math.sin(ph) * r * e2x * sd, ay + dy * t + Math.sin(ph) * r * e2y * sd, Math.cos(ph) * r - 0.6]; }; }
      else { w = sh.neck * +P.nb / 100 + 4; h = 10; bx0 = -2; by0 = -3; const L0 = w - 4, R = gr(37) * 1.06;
        wrap = (xc, yc) => { const th = (xc / Math.max(1, L0)) * TAU, yw = BD.h * 0.832 - yc * 0.3; return [Math.sin(th) * R * S, yw * S, Math.cos(th) * R * EK * S - 0.6]; }; }
      pc.bx0 = bx0; pc.by0 = by0; pc.w = w; pc.h = h;
      const fs = pc.k === "nb" ? 0.6 : 1;
      for (let iy = 0, k = 0; iy <= NY; iy++) for (let ix = 0; ix <= NX; ix++, k++) {
        const u = ix / NX, v = iy / NY, xc = bx0 + u * w, yc = by0 + v * h;
        pc.F[k * 3] = pc.fx + (u - 0.5) * w * S * fs * 1.25; pc.F[k * 3 + 1] = 0.02 + (pc.k === "nb" ? 0 : 0.004); pc.F[k * 3 + 2] = pc.fz + (v - 0.5) * h * S * fs * 1.25;
        const q = wrap(xc, yc); pc.W[k * 3] = q[0]; pc.W[k * 3 + 1] = q[1]; pc.W[k * 3 + 2] = q[2];
      }
      paintPiece(pc);
    }
    seams(); morph(tM, true); built = true;
  }
  function paintPiece(pc) {
    const c = pc.c, Wp = 256, sx = (x) => (x - pc.bx0) / pc.w * Wp, sy = (y) => (y - pc.by0) / pc.h * Wp; c.clearRect(0, 0, Wp, Wp);
    let net = null;
    if (pc.k === "fr") net = sh.fr.pts; else if (pc.k === "bk") net = sh.bk.pts; else if (pc.k === "sl") net = sh.sl; else { const Lb = pc.w - 4; net = [[0, 0, "s"], [Lb, 0, "n"], [Lb, 4, "s"], [0, 4, "n"]]; }
    const poly = (a) => { c.beginPath(); a.forEach((p, i) => (i ? c.lineTo(sx(p[0]), sy(p[1])) : c.moveTo(sx(p[0]), sy(p[1])))); c.closePath(); };
    if (cut) { poly(offset(net, saOf)); c.fillStyle = "#e2e8f0"; c.fill(); c.setLineDash([6, 4]); c.strokeStyle = "#475569"; c.lineWidth = 2; c.stroke(); c.setLineDash([]); }
    poly(net); c.fillStyle = COL[pc.k]; c.fill(); c.strokeStyle = "#1e3a8a"; c.lineWidth = 3; c.stroke();
    if (pc.k === "fr" && woven() && P.dart) { const y0 = sh.ad + 5; c.strokeStyle = "#be185d"; c.lineWidth = 3; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(sx(s * sh.W2), sy(y0)); c.lineTo(sx(s * (sh.W2 - 9)), sy(y0 + 1.5)); c.lineTo(sx(s * sh.W2), sy(y0 + 3)); c.stroke(); } }
    c.strokeStyle = "#0f172a"; c.lineWidth = 2; const gx = pc.k === "nb" ? null : 0; if (gx != null) { c.beginPath(); c.moveTo(sx(gx), sy(pc.by0 + pc.h * 0.3)); c.lineTo(sx(gx), sy(pc.by0 + pc.h * 0.8)); c.stroke(); }
    pc.tex.needsUpdate = true;
  }
  function seams() {
    const col = (k) => { const p = pairs.find((q) => q.k === k); return X.col(!p ? "#22c55e" : p.ok ? "#22c55e" : "#ef4444"); };
    const yU = (YT - sh.ad) * S, yH = (YT - LB) * S, R = (gr(BD.b + EASE) + 0.3) * S;
    const sd = SL3.sd, a = sd.a; let k = 0; for (const s of [-1, 1]) { a.set([s * R, yH, -0.6, s * R, yU, -0.6], k); k += 6; } sd.upd(4); sd.ln.material.color.copy(col("sd"));
    const ringAt = (P3, cx, cy, cz, r, ax) => { let m = 0; for (let i = 0; i < 40; i++) { const t0 = i / 40 * TAU, t1 = (i + 1) / 40 * TAU;
      if (ax === "y") P3.a.set([cx + Math.sin(t0) * r, cy, cz + Math.cos(t0) * r * EK, cx + Math.sin(t1) * r, cy, cz + Math.cos(t1) * r * EK], m); else P3.a.set([cx, cy + Math.sin(t0) * r, cz + Math.cos(t0) * r, cx, cy + Math.sin(t1) * r, cz + Math.cos(t1) * r], m); m += 6; } return m / 3; };
    SL3.nk.upd(ringAt(SL3.nk, 0, BD.h * 0.83 * S, -0.6, gr(37) * 1.08 * S, "y")); SL3.nk.ln.material.color.copy(col("nk"));
    let m = 0; for (const s of [-1, 1]) { const n = ringAt({ a: { set: (v, o) => SL3.ar.a.set(v, o + m * 3) } }, s * (gr(BD.b) + 2.2) * S, BD.h * 0.79 * S, -0.6, sh.bw / TAU * 1.2 * S, "x"); m += n; } SL3.ar.upd(m); SL3.ar.ln.material.color.copy(col("ar"));
    const ys = BD.h * 0.815 * S, sa = SL3.sh.a; m = 0; for (const s of [-1, 1]) { sa.set([s * gr(38) * 1.05 * S, ys + 0.05, -0.6, s * (gr(BD.b) + 2) * S, ys - 0.12, -0.6], m); m += 6; } SL3.sh.upd(4); SL3.sh.ln.material.color.copy(col("sh"));
    SL3.ua.upd(0);
  }
  function morph(t, nrm) {
    const e = t * t * (3 - 2 * t), lift = Math.sin(Math.PI * e) * 1.4;
    for (const pc of PCS) { const a = pc.mesh.geometry.attributes.position.array; for (let i = 0; i < NV * 3; i += 3) { a[i] = lerp(pc.F[i], pc.W[i], e); a[i + 1] = lerp(pc.F[i + 1], pc.W[i + 1], e) + lift; a[i + 2] = lerp(pc.F[i + 2], pc.W[i + 2], e); }
      pc.mesh.geometry.attributes.position.needsUpdate = true; if (nrm) { pc.mesh.geometry.computeVertexNormals(); pc.mesh.geometry.computeBoundingSphere(); } }
    for (const k of SEAMS) SL3[k].ln.visible = t > 0.98;
  }
  function chartUpd() {
    const pts = []; const bw = +P.bw; for (let ch = 8; ch <= 18.001; ch += 0.5) { const f = (x) => [x, ch * (1 - (1 + Math.cos(Math.PI * x / (bw / 2))) / 2)]; pts.push([ch, +(arc(f, -bw / 2, bw / 2, 60) - sh.arm).toFixed(2)]); }
    X.plotSet(0, pts); X.plotSet(1, [[+P.ch, +(sh.cap - sh.arm).toFixed(2)]]);
    X.chartCfg({ lines: woven() ? [{ y: 1.5, n: "Доод (нэхмэл)", c: "#16a34a" }, { y: 4, n: "Дээд (нэхмэл)", c: "#dc2626" }] : [{ y: -0.5, n: "Доод (сүлжмэл)", c: "#16a34a" }, { y: 1, n: "Дээд (сүлжмэл)", c: "#dc2626" }] });
  }
  function draw() {
    scr.set((c, W, H) => {
      txt(c, `Оёдлын хос · ${woven() ? "нэхмэл цамц" : "сүлжмэл цамц"} · хэмжээ 48`, 20, 30, { f: F(23), c: "#e2e8f0", mw: W - 40 });
      let y = 74; pairs.forEach((p, i) => { const on = i < pi; txt(c, `${on ? (p.ok ? "✓" : "✗") : "·"} ${p.n}`, 20, y, { f: F(19, 600), c: !on ? "#64748b" : p.ok ? "#86efac" : "#fca5a5", mw: W * 0.55 }); txt(c, on ? `${nf(p.a, 1)} ↔ ${nf(p.b, 1)} см` : p.tol, W - 20, y, { f: F(19), c: on ? "#f8fafc" : "#64748b", a: "right", mw: W * 0.4 }); y += 36; });
      y += 6; y = kv(c, [["Ханцуйн толгой / суугаа", `${nf(sh.cap, 1)} / ${nf(sh.arm, 1)} см`], ["Толгойн чөлөө", `${nf(sh.cap - sh.arm, 2)} см`, (pairs[2].ok ? "#86efac" : "#fca5a5")], ["Эсгэх талбай (зах үлдээсэн)", cut ? `${grp(cut.cut)} см² (+${nf(cut.pct, 1)} %)` : "«Зах үлдээх»"]], 20, y, W - 40, 34);
    });
  }
  function seamAllow() {
    const ps = [[sh.fr.pts, 1], [sh.bk.pts, 1], [sh.sl, 2]]; let net = 0, ct = 0;
    for (const [p, k] of ps) { net += Math.abs(parea(p)) * k; ct += Math.abs(parea(offset(p, saOf))) * k; }
    const bl = sh.neck * +P.nb / 100; net += bl * 2; ct += (bl + 1.4) * (2 + 1.4);
    cut = { net, cut: ct, pct: (ct / net - 1) * 100 }; X.step(3);
    X.row(["Зах үлдээх (бүх хэсэг)", `${grp(net)} см²`, `${grp(ct)} см²`, `+${nf(cut.pct, 1)} %`, `оёдол ${+P.sa}, нугалаас ${+P.hem}, зах 0.7 см`, "—"]);
    for (const pc of PCS) paintPiece(pc); dirty = true;
  }
  function assembled() { while (pi < pairs.length) { const p = pairs[pi++]; X.row([p.n, `${nf(p.a, 2)} см`, `${nf(p.b, 2)} см`, `${nf(p.b - p.a, 2)} см`, p.tol, p.ok ? "тохирсон" : "засах"]); } X.step(5); verdict(); }
  function verdict() {
    const bad = pairs.filter((p) => !p.ok);
    X.result(`<b>3D угсралт:</b> ${pairs.length - bad.length}/${pairs.length} оёдлын хос тохирсон. Ханцуйн толгойн чөлөө <b>${nf(sh.cap - sh.arm, 2)} см</b> (${woven() ? "нэхмэлд 1.5–4" : "сүлжмэлд −0.5–1"} см). ${bad.length ? "<b>Засах:</b> " + esc(bad.map((p) => `${p.n} (${nf(p.a, 1)} ↔ ${nf(p.b, 1)} см, ${p.tol})`).join("; ")) + " — 3D-д улаан оёдол нь атираа, таталт үүсгэнэ." : "Бүх хос тохирсон — дээжийг оёж болно."}${cut ? ` Эсгэх талбай ${grp(cut.cut)} см², зах үлдээлт цэвэр талбайн +${nf(cut.pct, 1)} %.` : ""}`);
  }
  const I = {
    title: "Хувцасны 3D загварчлал: 2D эсгүүрээс угсралт, оёдлын хос ба зах үлдээх",
    goal: "Цамцны урд, ар, ханцуй, захын туузны 2D эсгүүрээс <b>оёдлын хосыг</b> (мөр, хажуу, суугаа ↔ ханцуйн толгой, ханцуйн доод, зах ↔ тууз) тодорхойлж <b>уртыг тулгах</b>, ханцуйн толгойн <b>чөлөөг</b> материал (нэхмэл, сүлжмэл)-д тохируулах, ирмэг бүрт <b>оёдлын зах</b> үлдээж эсгэх талбайг тооцох, хэсгүүдийг аватар дээр <b>3D-ээр угсарч</b> тохироогүй оёдлыг илрүүлэх.",
    kit: ["3D хувцасны CAD (виртуал угсралт), аватар (хэмжээ 48)", "Эсгүүрийн хэсгүүд: урд, ар, 2 ханцуй, захын тууз", "Муруй хэмжигч (эсгүүрийн тууз)", "Оёдлын захын хүснэгт"],
    theory: "<p><b>Оёдлын хос:</b> хоёр ирмэгийн оёдлын шугамын урт тэнцүү (±0.3 см) эсвэл зориудын шахалттай байна: арын мөр урдаасаа 0.5–1 см урт (мөрний товойлтод шахна), ханцуйн толгой суугаанаас урт. Хөхний сэжүүргүй нэхмэл урд хэсгийн хажуу нь сэжүүрийн хэмжээгээр урт болно.</p>" +
      "<p><b>Ханцуйн толгойн чөлөө:</b> E = L<sub>толгой</sub> − L<sub>суугаа</sub>; толгойн урт өндөр h ба өргөн b-ээс: L = ∫√(1 + y′²)dx. Нэхмэлд 1.5–4 см, сүлжмэлд −0.5…1 см (сургалтын). Захын туузыг сүлжмэлд 85–92 %-иар богино эсгэж сунгаж оёно.</p>" +
      "<p><b>Оёдлын зах:</b> ирмэг бүрийг өөрийн өргөнөөр (оёдол 1, нугалаас 2.5, зах 0.7 см) гадагш шилжүүлж буланд огтлолцуулна (mitre); эсгэх талбай A<sub>эсгэх</sub> ≈ A + Σ lᵢ·sᵢ + булангийн нэмэлт — даавууны зарцуулалт ба маркерт ордог.</p>",
    safety: "Дэлгэцийн ажилд 20–20–20 дүрмээр нүдээ амраа. Бодит дээж оёхдоо зүүний хамгаалалт, хайчийг хаалттай тавих.",
    steps: ["Материал, ханцуйн хэмжээсийг сонгоно", "Оёдлын хосыг нэг нэгээр тулгана", "Ханцуйн толгойн чөлөөг тохируулна", "Оёдлын зах үлдээж эсгэх талбайг тооцно", "Хэсгүүдийг 3D-ээр угсарна", "Тохироогүй хосыг засаж дүгнэнэ"],
    params: [
      { k: "fab", n: "Материал", opts: [["wov", "Нэхмэл (поплин)"], ["knit", "Сүлжмэл (жерси)"]], v: "wov" },
      { k: "ad", n: "Суугааны гүн (мөрөөс)", u: "см", min: 19, max: 27, step: 0.5, v: 23 },
      { k: "ch", n: "Ханцуйн толгойн өндөр", u: "см", min: 8, max: 18, step: 0.5, v: 14 },
      { k: "bw", n: "Ханцуйн өргөн (бугалга)", u: "см", min: 28, max: 40, step: 0.5, v: 33 },
      { k: "dart", n: "Хөхний сэжүүр (урд)", bool: true, v: true },
      { k: "bse", n: "Арын мөрний шахалт", u: "см", min: 0, max: 1.5, step: 0.1, v: 0.7 },
      { k: "nb", n: "Захын туузны урт (захын %)", u: "%", min: 80, max: 100, step: 1, v: 100 },
      { k: "sa", n: "Оёдлын зах", u: "см", min: 0.5, max: 1.5, step: 0.1, v: 1 },
      { k: "hem", n: "Нугалаасны зах", u: "см", min: 1.5, max: 4, step: 0.5, v: 2.5 },
    ],
    actions: [{ k: "pair", n: "Дараагийн хос тулгах", pri: true, icon: "search" }, { k: "sa", n: "Зах үлдээх", icon: "rec" }, { k: "sew", n: "3D угсрах", icon: "play" }, { k: "flat", n: "Задлах", icon: "reset" }],
    chart: { x: "Ханцуйн толгойн өндөр, см", y: "Толгойн чөлөө, см", type: "both", series: [{ n: "Чөлөө E(h)", c: "#2563eb" }, { n: "Одоогийн", c: "#be185d" }], lines: [{ y: 1.5, n: "Доод", c: "#16a34a" }, { y: 4, n: "Дээд", c: "#dc2626" }] },
    cols: ["Хос / үйлдэл", "Ирмэг А", "Ирмэг Б", "Зөрүү", "Хүлцэл", "Дүгнэлт"],
    view: { pos: [0, 6.6, 12.6], target: [0, 1.9, -0.2] },
    reset() { pi = 0; tM = 0; tT = 0; cut = null; X.plotClear(); X.clearRows(); X.result(null); build(); chartUpd(); dirty = true; },
    onParam() { pi = 0; cut = null; build(); chartUpd(); X.step(0); if (tM === 1 && tT === 1) { X.clearRows(); assembled(); } dirty = true; },
    onAction(k) {
      if (k === "pair") { if (pi >= pairs.length) { X.note("Бүх хос тулгагдсан — «3D угсрах»"); return; } const p = pairs[pi++]; X.step(1); if (p.k === "ar") X.step(2);
        X.row([p.n, `${nf(p.a, 2)} см`, `${nf(p.b, 2)} см`, `${nf(p.b - p.a, 2)} см`, p.tol, p.ok ? "тохирсон" : "засах"]); X.note(`${p.n}: ${p.ok ? "тохирсон" : "тохироогүй"}`, !p.ok); for (const pc of PCS) pc.mt.emissive.copy(X.col("#000000")); }
      else if (k === "sa") seamAllow();
      else if (k === "sew") { tT = 1; X.step(4); if (tM === 1) assembled(); }
      else if (k === "flat") tT = 0;
      dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (tM !== tT) { const s = Math.sign(tT - tM); tM = clamp(tM + s * dt / 2.2, 0, 1); if ((s > 0 && tM >= tT) || (s < 0 && tM <= tT)) { tM = tT; morph(tM, true); if (tM === 1) assembled(); } else morph(tM, false); dirty = true; }
      if (dirty && g10(dt)) { dirty = false; draw(); }
    },
    read() { return sh ? [["Толгойн чөлөө", nf(sh.cap - sh.arm, 2), "см"], ["Хос", `${pi}/${pairs.length}`], ["Угсралт", `${nf(tM * 100, 0)} %`]] : []; },
    busy: () => tM !== tT,
    snap: () => ({ pi, t: tT, c: cut ? 1 : 0 }),
    load(s) { if (!s) return; pi = clamp(fin(+s.pi) | 0, 0, pairs.length); const t = s.t ? 1 : 0; if (t !== tT) tT = t; if (s.c && !cut) seamAllow(); else if (!s.c && cut) { cut = null; for (const pc of PCS) paintPiece(pc); } dirty = true; },
    dispose() { B.free(); },
  };
  return I;
};

/* ======================= mat — материалын сорил: агшилт, оёдлын гулсалт, үрэлтийн өнгөний тогтвор ======================= */
M.mat = (X) => {
  const P = X.p, B = bag(), g10 = gate(10), gP = gate(10);
  // даавуу (сургалтын утга): gsm — г/м², sh — 5 угаалгын дараах хэмжээний өөрчлөлт [гол, хөндлөн] % (40 °C, өлгөж хатаасан),
  // slip — гулсалтын коэффициент, rub — будгийн гадаргуугийн үрэгдэх хандлага, knit — сүлжмэл
  const FB = {
    cot: { n: "Хөвөн поплин", gsm: 120, sh: [-2.6, -1.0], slip: 0.6, rub: 1.0, col: "#1e3a8a" }, jer: { n: "Хөвөн жерси (сүлжмэл)", gsm: 180, sh: [-5.5, 1.5], slip: 0.3, rub: 1.1, col: "#0f766e", knit: 1 },
    vis: { n: "Вискоз сатин", gsm: 110, sh: [-4.2, -2.4], slip: 1.6, rub: 0.9, col: "#9a3412" }, pes: { n: "Полиэстер шифон", gsm: 90, sh: [-0.6, -0.4], slip: 2.0, rub: 0.5, col: "#6d28d9" },
    wol: { n: "Ноос (хөвсгөрдөг)", gsm: 230, sh: [-3.8, -3.4], slip: 0.8, rub: 0.8, col: "#374151", felt: 1 }, den: { n: "Жинс (индиго)", gsm: 380, sh: [-2.6, -1.6], slip: 0.25, rub: 2.2, col: "#1e3a8a" },
  };
  const TN = { shr: "Угаалгын агшилт (ISO 5077)", slip: "Оёдлын гулсалт (ISO 13936-2)", rub: "Үрэлтийн тогтвор (ISO 105-X12)" };
  // ISO 105-A03 будагдалтын саарал шатлал: [үнэлгээ, ΔE*ab]
  const GS = [[5, 0], [4.5, 2.2], [4, 4.3], [3.5, 6.0], [3, 8.5], [2.5, 12.0], [2, 16.9], [1.5, 24.0], [1, 34.1]];
  const gsOf = (dE) => { let best = GS[0]; for (const g of GS) if (Math.abs(g[1] - dE) < Math.abs(best[1] - dE)) best = g; return best[0]; };
  const gsN = (g) => (g % 1 ? `${Math.floor(g)}–${Math.ceil(g)}` : String(g));
  const fb = () => FB[pickK(FB, P.fb, "cot")], tk = () => pickK(TN, P.t, "shr");
  let seed = 1, nSp = 0, run = 0, rT = 0, res = { shr: null, slip: null, rub: null }, cur = null, dirty = true, redraw = true;

  /* ---- загварууд ---- */
  function shrinkModel(f, n) {
    const T0 = +P.tmp, dr = P.dry, fT = f.felt ? 1 + 0.06 * (T0 - 30) * (dr === "tum" ? 1.6 : 1) : 1 + 0.015 * (T0 - 40), fD = dr === "tum" ? (f.knit ? 1.5 : 1.3) : dr === "flat" ? 0.9 : 1;
    const fN = (1 - Math.exp(-1.1 * n)) / (1 - Math.exp(-5.5));
    return f.sh.map((s) => s * Math.max(0.2, fT) * fD * fN);
  }
  const loadN = (f) => (f.gsm <= 220 ? 60 : 120);
  const gapAt = (f, F, dir) => f.slip * 2.2 * Math.pow(F / 60, 1.6) * Math.pow(5 / +P.spc, 0.6) * Math.pow(12 / Math.max(4, +P.sa), 0.4) * (dir ? 1.25 : 1);
  const rubDE = (f, wet, r) => 1.6 * f.rub * Math.pow(+P.dd, 0.75) * (wet ? 2.1 : 1) * (P.fx ? 0.55 : 1) * (1 + 0.08 * r.g());

  /* ---- 3D: угаалгын машин (ISO 6330 A төрөл), дээжийн самбар, CRE (гулсалт), кроккметр, самбар ---- */
  const wsh = new T.Group(); X.add(wsh, -5.2, 0, -1.2);
  wsh.add(X.rbox(2.4, 2.9, 2.3, 0.12, "#f1f5f9", { r: 0.4 }));
  const ring = new T.Mesh(B(new T.TorusGeometry(0.78, 0.09, 10, 40)), X.mat("#94a3b8", { m: 0.7, r: 0.3 })); ring.position.set(0, 1.45, 1.16); wsh.add(ring);
  const drum = rod(X, 0.7, 0.1, "#64748b", "z", { mat: B(mtl(X, "#9ca3af", { m: 0.75, r: 0.35 })) }); drum.position.set(0, 1.45, 1.1); wsh.add(drum);
  for (let i = 0; i < 3; i++) { const lf = X.box(0.08, 0.5, 0.06, "#cbd5e1"); lf.geometry.translate(0, 0.2, 0); lf.rotation.z = i * TAU / 3; drum.add(lf); lf.position.z = 0.06; }
  const glass = new T.Mesh(B(new T.CircleGeometry(0.72, 32)), B(mtl(X, "#bae6fd", { op: 0.35, r: 0.05 }))); glass.position.set(0, 1.45, 1.2); wsh.add(glass);
  const pnl = X.screen(1.2, 0.34, { px: 256, bg: "#0b1220", fg: "#7dd3fc" }); pnl.mesh.position.set(0.3, 2.55, 1.16); wsh.add(pnl.mesh); X.tag(wsh.children[0], "Угаалгын машин (ISO 6330, A төрөл — урдаас ачаалдаг)");
  const spec = cplane(X, B, 3.0, 3.0, 512, 512, { r: 0.9 }); spec.mesh.rotation.x = -Math.PI / 2; X.add(spec.mesh, -0.6, 0.02, 0.6); X.tag(spec.mesh, "Дээж 500×500 мм, ISO 3759 тэмдэг 350 мм");
  const rule = X.box(3.4, 0.02, 0.28, "#e5e7eb", { m: 0.6, r: 0.3 }); X.add(rule, -0.6, 0.02, 2.5); X.tag(rule, "Ган шугам 0.5 мм хуваарьтай");
  // CRE суналтын машин
  const cre = new T.Group(); X.add(cre, 0.2, 0, -0.6);
  cre.add(X.rbox(2.6, 0.5, 1.4, 0.06, "#334155", { m: 0.4 })); for (const s of [-1, 1]) { const c = X.cyl(0.1, 0.1, 5.2, "#cbd5e1", { m: 0.8, r: 0.25 }); c.position.x = s * 1.05; cre.add(c); }
  const xh = X.rbox(2.5, 0.34, 0.8, 0.05, "#475569", { m: 0.5 }); cre.add(xh); const jU = X.box(0.9, 0.34, 0.5, "#1f2937", { m: 0.6 }); cre.add(jU); const jL = X.box(0.9, 0.34, 0.5, "#1f2937", { m: 0.6 }); jL.position.y = 0.6; cre.add(jL);
  const sU = cplane(X, B, 0.8, 1.2, 128, 192), sL = cplane(X, B, 0.8, 1.2, 128, 192); cre.add(sU.mesh); cre.add(sL.mesh); sL.mesh.position.set(0, 1.55, 0.26); X.tag(cre.children[0], "Суналтын машин (CRE), ачааллын мэдрэгч 1 кН");
  const lc = X.screen(1.2, 0.5, { px: 256, bg: "#0b1220", fg: "#fde68a" }); lc.mesh.position.set(0, 0.25, 0.71); cre.add(lc.mesh);
  // кроккметр
  const crk = new T.Group(); X.add(crk, 0.2, 0, 0.0);
  crk.add(X.rbox(3.2, 0.4, 1.4, 0.06, "#e5e7eb", { r: 0.5 })); const bed = cplane(X, B, 1.6, 0.8, 256, 128); bed.mesh.rotation.x = -Math.PI / 2; bed.mesh.position.set(0, 0.41, 0); crk.add(bed.mesh);
  const arm = new T.Group(); crk.add(arm); const fing = X.cyl(0.08, 0.08, 0.45, "#64748b", { m: 0.7 }); fing.position.y = 0.42; arm.add(fing); const wt = X.cyl(0.18, 0.18, 0.3, "#1f2937", { m: 0.6 }); wt.position.y = 0.85; arm.add(wt);
  const bar = X.box(1.6, 0.12, 0.12, "#94a3b8", { m: 0.7 }); bar.position.set(0.9, 0.95, 0); arm.add(bar);
  const crank = rod(X, 0.35, 0.1, "#334155", "z"); crank.position.set(1.75, 0.95, 0.12); crk.add(crank);
  const cloth = new T.Mesh(B(new T.PlaneGeometry(0.22, 0.22)), B(mtl(X, "#ffffff", { r: 0.9 }))); cloth.rotation.x = -Math.PI / 2; cloth.position.set(-1.0, 0.43, 0.75); crk.add(cloth); X.tag(crk.children[0], "Кроккметр (ISO 105-X12): хуруу Ø16 мм, 9 Н, 104 мм зам");
  const { g: sg, scr } = stand(X, 3.8, 2.6, 0.25); X.add(sg, 4.6, 0, -1.4); sg.rotation.y = -0.4;

  function scene() { const t = tk(); spec.mesh.visible = rule.visible = t === "shr"; cre.visible = t === "slip"; crk.visible = t === "rub"; wsh.position.x = t === "shr" ? -5.2 : -6.4; }
  function paintSpec() {
    const c = spec.c, W = 512, f = fb(), D = [0, 0];
    c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, W);
    const fw = W * 0.9 * (1 + 3 * D[1] / 100), fh = W * 0.9 * (1 + 3 * D[0] / 100), x0 = (W - fw) / 2, y0 = (W - fh) / 2;
    c.fillStyle = f.col; c.globalAlpha = 0.85; c.fillRect(x0, y0, fw, fh); c.globalAlpha = 1;
    c.strokeStyle = "rgba(255,255,255,0.12)"; c.lineWidth = 1; for (let i = 0; i < fw; i += 6) { c.beginPath(); c.moveTo(x0 + i, y0); c.lineTo(x0 + i, y0 + fh); c.stroke(); }
    const mk = (x, y) => { c.fillStyle = "#fde047"; c.beginPath(); c.arc(x, y, 6, 0, TAU); c.fill(); };
    for (let k = 0; k < 3; k++) { const a = x0 + fw * (0.25 + k * 0.25), m = fh * 0.15; mk(a, y0 + m); mk(a, y0 + fh - m); const b = y0 + fh * (0.25 + k * 0.25), mm = fw * 0.15; mk(x0 + mm, b); mk(x0 + fw - mm, b); }
    txt(c, "гол ↕", 18, W / 2, { f: F(22), c: "#334155" }); spec.tex.needsUpdate = true;
  }
  function paintSlip(gmm) {
    const f = fb();
    for (const [pl, top] of [[sU, 1], [sL, 0]]) { const c = pl.c; c.fillStyle = f.col; c.fillRect(0, 0, 128, 192); c.strokeStyle = "rgba(255,255,255,0.18)"; for (let i = 0; i < 128; i += 5) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 192); c.stroke(); }
      c.fillStyle = "#fde68a"; for (let x = 6; x < 128; x += 128 / (+P.spc * 2.6)) c.fillRect(x, top ? 186 : 0, 5, 6); pl.tex.needsUpdate = true; }
    const gap = Math.min(0.5, gmm * 0.04); sU.mesh.position.set(0, 1.55 + 1.2 + gap + 0.02, 0.26);
  }
  function paintBed(dE) { const c = bed.c, f = fb(); c.fillStyle = f.col; c.fillRect(0, 0, 256, 128); c.fillStyle = "rgba(255,255,255,0.15)"; c.fillRect(40, 54, 176, 20); bed.tex.needsUpdate = true;
    const k = clamp((dE || 0) / 34, 0, 1); cloth.material.color.copy(X.col("#ffffff")).lerp(X.col(f.col), k * 0.9); }
  function draw() {
    const t = tk(), f = fb();
    scr.set((c, W, H) => {
      txt(c, `${TN[t]} · ${f.n}`, 20, 30, { f: F(23), c: "#e2e8f0", mw: W - 40 });
      let y = 72;
      if (t === "shr") { const D5 = shrinkModel(f, +P.n), r = res.shr;
        y = kv(c, [["Угаалга / хатаалт", `${+P.tmp} °C · ${{ line: "өлгөж", flat: "дэлгэж", tum: "хүрдэнд" }[pickK({ line: 1, flat: 1, tum: 1 }, P.dry, "line")]} · ${+P.n} удаа`], ["Хэмжсэн D гол / хөндлөн", r ? `${nf(r.D[0], 1)} / ${nf(r.D[1], 1)} %` : "—", r && r.ok ? "#86efac" : r ? "#fca5a5" : null],
          ["Хүлцэл", f.knit ? "±5 % (сүлжмэл)" : "±3 % (нэхмэл)"], ["Эсгүүрийн нөхвөр (урт 70 см)", r ? `${nf(70 / (1 + r.D[0] / 100), 1)} см` : "—"], ["Эсгүүрийн нөхвөр (өргөн 52 см)", r ? `${nf(52 / (1 + r.D[1] / 100), 1)} см` : "—"]], 20, y, W - 40, 36);
        const pw = [], pf = []; for (let n = 1; n <= 5; n++) { const d = shrinkModel(f, n); pw.push([n, d[0]]); pf.push([n, d[1]]); }
        mini(c, 20, y + 6, W - 40, H - y - 16, [{ pts: pw, c: "#38bdf8" }, { pts: pf, c: "#f472b6" }], [1, 5], [Math.min(-8, ...D5) , 3], { hl: [{ y: f.knit ? -5 : -3, c: "#ef4444" }], xl: "угаалгын тоо", yl: "D, % (цэнхэр — гол)" }); }
      else if (t === "slip") { const r = res.slip;
        y = kv(c, [["Тогтмол ачаалал", `${loadN(f)} Н (${f.gsm} г/м²)`], ["Оёдол", `301, ${+P.spc} оёдол/см, зах ${+P.sa} мм`], ["Ангархай гол / хөндлөн", r ? `${nf(r.g[0], 1)} / ${nf(r.g[1], 1)} мм` : "—", r && r.ok ? "#86efac" : r ? "#fca5a5" : null], ["Шалгуур", "≤ 6 мм, зах сугарахгүй"]], 20, y, W - 40, 36);
        const c0 = [], c1 = []; for (let F0 = 0; F0 <= loadN(f) + 0.1; F0 += loadN(f) / 20) { c0.push([F0, gapAt(f, F0, 0)]); c1.push([F0, gapAt(f, F0, 1)]); }
        mini(c, 20, y + 6, W - 40, H - y - 16, [{ pts: c0, c: "#38bdf8" }, { pts: c1, c: "#f472b6" }], [0, loadN(f)], [0, Math.max(8, gapAt(f, loadN(f), 1) * 1.1)], { hl: [{ y: 6, c: "#ef4444" }], xl: "F, Н", yl: "ангархай, мм" }); }
      else { const r = res.rub;
        y = kv(c, [["Нөхцөл", `${P.rm === "wet" ? "нойтон (95–100 % шингээлт)" : "хуурай"} · 10 мөчлөг · 9 Н`], ["Будгийн гүн / бэхжүүлэлт", `${+P.dd} % · ${P.fx ? "бэхжүүлсэн" : "бэхжүүлээгүй"}`], ["Хуурай ΔE / үнэлгээ", r && r.d ? `${nf(r.d[0], 1)} / ${gsN(r.d[1])}` : "—"], ["Нойтон ΔE / үнэлгээ", r && r.w ? `${nf(r.w[0], 1)} / ${gsN(r.w[1])}` : "—"], ["Шаардлага", "хуурай ≥ 4, нойтон ≥ 3"]], 20, y, W - 40, 36);
        GS.forEach((g, i) => { const x = 20 + i * (W - 40) / 9, k = g[1] / 34; c.fillStyle = `rgb(${Math.round(255 - k * 180)},${Math.round(255 - k * 180)},${Math.round(255 - k * 150)})`; c.fillRect(x, y + 10, (W - 40) / 9 - 6, 50); txt(c, gsN(g[0]), x + 4, y + 80, { f: F(18), c: "#e2e8f0" }); }); }
    });
    pnl.set(run && tk() === "shr" ? [`${+P.tmp} °C ${nf(rT, 0)} с`] : ["ISO 6330 4N"]);
  }
  function start() {
    if (run) return; const t = tk(), f = fb(), r = rng(seed ^ (++nSp * 7919)); rT = 0; run = 1; X.step(1); spec.mesh.scale.set(1, 1, 1);
    if (t === "shr") { const Dm = shrinkModel(f, +P.n), L0 = [], L1 = []; for (let i = 0; i < 6; i++) { const d = i < 3 ? 0 : 1, l0 = 350 + r.g() * 0.4, S0 = Dm[d] + r.g() * 0.25; L0.push(l0); L1.push(l0 * (1 + S0 / 100) + r.g() * 0.4); }
      const D = [0, 1].map((d) => mean([0, 1, 2].map((k) => (L1[d * 3 + k] - L0[d * 3 + k]) / L0[d * 3 + k] * 100))); cur = { t, L0, L1, D, dur: 1.2 + 0.9 * +P.n }; }
    else if (t === "slip") { const g = [0, 1].map((d) => Math.max(0.2, gapAt(f, loadN(f), d) * (1 + 0.07 * r.g()))); cur = { t, g, dur: 4 }; X.plotClear(); }
    else { const wet = P.rm === "wet", dE = Math.max(0.1, rubDE(f, wet, r)); cur = { t, wet, dE, gs: gsOf(dE), dur: 3.4 }; }
  }
  function finish() {
    run = 0; const t = cur.t, f = fb(); X.step(2);
    if (t === "shr") { const tol = f.knit ? 5 : 3, ok = cur.D.every((d) => Math.abs(+d.toFixed(1)) <= tol); res.shr = { D: cur.D, ok };
      X.row([TN.shr, `${f.n}, ${+P.tmp} °C, ${+P.n}×`, `гол ${nf(cur.D[0], 1)} %`, `хөндлөн ${nf(cur.D[1], 1)} %`, `±${tol} %`, ok ? "тэнцсэн" : "тэнцээгүй"]);
      X.plot(0, +P.n, +cur.D[0].toFixed(2)); X.plot(1, +P.n, +cur.D[1].toFixed(2));
      X.result(`<b>Агшилт (ISO 5077):</b> 3 хос тэмдгийн дундаж — гол ${nf(cur.D[0], 1)} %, хөндлөн ${nf(cur.D[1], 1)} % → ${ok ? "<b>хүлцэлд багтсан</b>" : "<b>хүлцлээс хэтэрсэн</b>"} (±${tol} %). Эсгүүрийг урт ×${nf(1 / (1 + cur.D[0] / 100), 3)}, өргөн ×${nf(1 / (1 + cur.D[1] / 100), 3)}-аар нөхнө${!ok ? "; эсвэл даавууг урьдчилан агшаах (санфоризаци, компакт)." : "."}`); }
    else if (t === "slip") { const sa = +P.sa, pull = cur.g.some((g) => g > sa * 0.8), ok = cur.g.every((g) => g <= 6) && !pull; res.slip = { g: cur.g, ok };
      X.row([TN.slip, `${f.n}, ${+P.spc}/см, зах ${sa} мм`, `гол ${nf(cur.g[0], 1)} мм`, `хөндлөн ${nf(cur.g[1], 1)} мм`, `≤ 6 мм @ ${loadN(f)} Н`, ok ? "тэнцсэн" : pull ? "зах сугарсан" : "тэнцээгүй"]);
      X.result(`<b>Оёдлын гулсалт (ISO 13936-2, ${loadN(f)} Н):</b> ангархай гол ${nf(cur.g[0], 1)} мм, хөндлөн ${nf(cur.g[1], 1)} мм → ${ok ? "<b>тэнцсэн</b>" : pull ? "<b>оёдлын зах сугарсан</b> — захыг өргөсгө" : "<b>6 мм-ээс их</b> — нягтыг нэмэх, захыг өргөсгөх, 2 зүүт эсвэл давхар оёдол хэрэглэ"}.`); }
    else { const r0 = res.rub || {}, ent = [cur.dE, cur.gs]; if (cur.wet) r0.w = ent; else r0.d = ent; const need = cur.wet ? 3 : 4, ok = cur.gs >= need; r0.ok = (!r0.d || r0.d[1] >= 4) && (!r0.w || r0.w[1] >= 3); res.rub = r0;
      X.row([TN.rub, `${f.n}, ${+P.dd} %${P.fx ? ", бэхж." : ""}`, cur.wet ? "нойтон" : "хуурай", `ΔE ${nf(cur.dE, 1)}`, `≥ ${need}`, `${gsN(cur.gs)} ${ok ? "тэнцсэн" : "тэнцээгүй"}`]);
      X.bars([["Хуурай", r0.d ? r0.d[1] : 0, "#2563eb"], ["Нойтон", r0.w ? r0.w[1] : 0, "#0891b2"]]);
      X.result(`<b>Үрэлтийн тогтвор (ISO 105-X12):</b> ${cur.wet ? "нойтон" : "хуурай"} үрэлтээр цагаан даавуу ΔE*ab = ${nf(cur.dE, 1)} → саарал шатлал (ISO 105-A03) <b>${gsN(cur.gs)}</b> (шаардлага ≥ ${need}) — ${ok ? "тэнцсэн" : "тэнцээгүй: савантай угаалга, катион бэхжүүлэгч эсвэл будгийн гүнийг бууруул"}.`); }
    redraw = dirty = true;
  }
  function chartFor() {
    const t = tk(); X.plotClear();
    if (t === "shr") X.chartCfg({ x: "Угаалгын тоо", y: "Хэмжээний өөрчлөлт D, %", type: "both", series: [{ n: "Гол", c: "#2563eb" }, { n: "Хөндлөн", c: "#db2777" }], lines: [{ y: fb().knit ? -5 : -3, n: "Хүлцэл", c: "#dc2626" }], xr: [0, 6], yr: null });
    else if (t === "slip") X.chartCfg({ x: "Ачаалал F, Н", y: "Оёдлын ангархай, мм", type: "line", series: [{ n: "Гол", c: "#2563eb" }, { n: "Хөндлөн", c: "#db2777" }], lines: [{ y: 6, n: "Шалгуур 6 мм", c: "#dc2626" }], xr: [0, loadN(fb())], yr: null });
    else X.chartCfg({ x: "Үрэлт", y: "Саарал шатлал (1–5)", type: "line", series: [{ n: "Үнэлгээ", c: "#2563eb" }], lines: [{ y: 4, n: "Хуурай ≥ 4", c: "#16a34a" }, { y: 3, n: "Нойтон ≥ 3", c: "#f59e0b" }], xr: null, yr: [0, 5] });
  }
  const I = {
    title: "Хувцасны материалын шинжилгээ: угаалгын агшилт, оёдлын гулсалт, үрэлтийн өнгөний тогтвор",
    goal: "Хувцас оёхын өмнө даавууны <b>угаалгын агшилтыг</b> (ISO 6330 угаалга, ISO 3759 тэмдэглэгээ, ISO 5077 тооцоо) хэмжиж <b>эсгүүрийн нөхвөр</b> тогтоох, <b>оёдлын гулсалтыг</b> тогтмол ачааллаар (ISO 13936-2) оёдлын нягт ба захын өргөнөөр шалгах, <b>үрэлтийн өнгөний тогтворыг</b> (ISO 105-X12) хуурай, нойтон нөхцөлд саарал шатлалаар үнэлж материалыг үйлдвэрлэлд <b>батлах эсэхийг</b> шийдэх.",
    kit: ["Угаалгын машин ISO 6330 A төрөл, хатаагч", "Тэмдэглэх загвар 350 мм, ган шугам", "Суналтын машин (CRE) ба хавчаар", "Кроккметр, үрэх цагаан даавуу 50×50 мм", "Саарал шатлал ISO 105-A03, гэрлийн хайрцаг D65"],
    theory: "<p><b>Агшилт:</b> D = (L₁ − L₀)/L₀·100 %; 3 хос тэмдгийн дундаж, гол ба хөндлөн тус тусад. Агшилт угаалга бүрд аажим нэмэгдэж (сулрал + нягтрал) тогтворжино: D(n) ≈ D∞·(1 − e<sup>−kn</sup>). Эсгүүрийн нөхвөр L<sub>эсгүүр</sub> = L/(1 + D/100). Хүрдэнд хатаах нь сүлжмэлийн агшилтыг ихэсгэнэ; ноос 40 °C-ээс дээш хөвсгөрнө.</p>" +
      "<p><b>Оёдлын гулсалт:</b> оёдол бүхий 100 мм өргөн дээжийг ≤ 220 г/м² даавуунд 60 Н, хүнд даавуунд 120 Н-оор татаж оёдлын ангархайг хэмжинэ. Ангархай ачаалал, утасны үрэлт, оёдлын нягтаас хамаарна (сургалтын загвар g ∝ F<sup>1.6</sup>·(5/n)<sup>0.6</sup>). Шалгуур ≤ 6 мм (сургалтын).</p>" +
      "<p><b>Үрэлтийн тогтвор:</b> 9 Н ачаалалтай Ø16 мм хуруугаар 10 мөчлөг үрж цагаан даавууны будагдалтыг ISO 105-A03 саарал шатлалаар (ΔE*ab: 4–5 → 2.2, 4 → 4.3, 3 → 8.5, 2 → 16.9, 1 → 34.1) үнэлнэ. Нойтон үрэлт хуурайгаас 1 шатаар доогуур байдаг.</p>",
    safety: "Угаалгын машины хаалгыг ус бүрэн шавхагдаж түгжээ тайлагдсаны дараа нээ. Суналтын машинд хавчаарын хооронд гар бүү оруул; хамгаалалтын хаалт. Угаалгын нунтаг (ECE, 4 г/л)-тай ажиллахад бээлий.",
    steps: ["Сорил ба даавууг сонгоно", "Дээж бэлтгэж сорилыг явуулна", "Хэмжиж үр дүнг бүртгэнэ", "Нөхцөлийг өөрчилж давтана", "Гурван сорилын дүнгээр материалыг батлах эсэхийг шийднэ"],
    params: [
      { k: "t", n: "Сорил", opts: Object.keys(TN).map((k) => [k, TN[k]]), v: "shr" },
      { k: "fb", n: "Даавуу", opts: Object.keys(FB).map((k) => [k, `${FB[k].n} (${FB[k].gsm} г/м²)`]), v: "cot" },
      { k: "tmp", n: "Угаалгын температур", opts: [["30", "30 °C"], ["40", "40 °C"], ["60", "60 °C"]], v: "40" },
      { k: "dry", n: "Хатаалт", opts: [["line", "Өлгөж (A)"], ["flat", "Дэлгэж (C)"], ["tum", "Хүрдэнд (F)"]], v: "line" },
      { k: "n", n: "Угаалгын тоо", u: "", min: 1, max: 5, step: 1, v: 3 },
      { k: "spc", n: "Оёдлын нягт", u: "оёдол/см", min: 3, max: 6, step: 0.5, v: 4.5 },
      { k: "sa", n: "Оёдлын зах", u: "мм", min: 5, max: 15, step: 1, v: 10 },
      { k: "rm", n: "Үрэлт", opts: [["dry", "Хуурай"], ["wet", "Нойтон"]], v: "dry" },
      { k: "dd", n: "Будгийн гүн", u: "% owf", min: 0.5, max: 6, step: 0.5, v: 3 },
      { k: "fx", n: "Бэхжүүлэгч боловсруулалт", bool: true, v: false },
    ],
    actions: [{ k: "run", n: "Сорил явуулах", pri: true, icon: "play" }, { k: "dec", n: "Материал батлах", icon: "check" }, { k: "new", n: "Шинэ дээж", icon: "shuffle" }],
    chart: { x: "Угаалгын тоо", y: "Хэмжээний өөрчлөлт D, %", type: "both", series: [{ n: "Гол", c: "#2563eb" }, { n: "Хөндлөн", c: "#db2777" }], lines: [{ y: -3, n: "Хүлцэл", c: "#dc2626" }] },
    cols: ["Сорил", "Нөхцөл", "Үр дүн 1", "Үр дүн 2", "Шалгуур", "Дүгнэлт"],
    view: { pos: [0.4, 5.6, 11.6], target: [0, 1.6, -0.4] },
    reset() { seed = newSeed(); nSp = 0; run = 0; cur = null; res = { shr: null, slip: null, rub: null }; X.clearRows(); X.result(null); spec.mesh.scale.set(1, 1, 1); scene(); chartFor(); paintSpec(); paintSlip(0); paintBed(0); redraw = dirty = true; },
    onParam(k) { if (run) { run = 0; cur = null; X.note("Сорил зогсов — параметр өөрчлөгдсөн"); } if (k === "t" || k === "fb") { scene(); chartFor(); } spec.mesh.scale.set(1, 1, 1); paintSpec(); paintSlip(0); paintBed(0); X.step(0); redraw = dirty = true; },
    onAction(k) {
      if (k === "run") start();
      else if (k === "new") { seed = newSeed(); nSp = 0; X.note("Шинэ дээж (ижил даавууны өөр ороомог)"); }
      else if (k === "dec") { const n = Object.values(res).filter(Boolean).length; if (n < 3) { X.note("Гурван сорилыг бүгдийг нь хий (сорил сонголтоор)", true); return; } X.step(4);
        const bad = Object.keys(res).filter((q) => !res[q].ok).map((q) => TN[q]);
        X.result(`<b>Материалын шийдвэр (${esc(fb().n)}):</b> ${bad.length ? "<b>батлахгүй</b> — тэнцээгүй: " + esc(bad.join(", ")) + ". Нөхвөр, боловсруулалт эсвэл оёдлын аргыг өөрчилж дахин шалга." : "<b>үйлдвэрлэлд батлав</b> — агшилт, оёдлын гулсалт, үрэлтийн тогтвор шаардлага хангасан."}`); }
      dirty = true;
    },
    tick(dt, t) {
      dt = clamp(fin(dt), 0, 0.05);
      if (run && cur) { rT += dt; const k = clamp(rT / cur.dur, 0, 1);
        if (cur.t === "shr") { drum.rotation.z += dt * (k < 0.85 ? 4 : 14); if (k > 0.5) { const D = cur.D.map((d) => d * (k - 0.5) * 2); spec.mesh.scale.set(1 + 3 * D[1] / 100, 1 + 3 * D[0] / 100, 1); } }
        else if (cur.t === "slip") { const f = fb(), F0 = loadN(f) * Math.min(1, k * 1.25), g0 = gapAt(f, F0, 0) * cur.g[0] / gapAt(f, loadN(f), 0), g1 = gapAt(f, F0, 1) * cur.g[1] / gapAt(f, loadN(f), 1);
          xh.position.y = 3.6 + k * 0.4 + g0 * 0.04; jU.position.y = xh.position.y - 0.34; sU.mesh.position.y = 2.77 + Math.min(0.5, g0 * 0.04);
          if (gP(dt)) { X.plot(0, +F0.toFixed(1), +g0.toFixed(2)); X.plot(1, +F0.toFixed(1), +g1.toFixed(2)); lc.set([`${nf(F0, 1)} Н`, `${nf(g0, 1)} мм`]); } }
        else { const ph = rT / cur.dur * 10 * TAU; arm.position.x = -0.52 * Math.cos(ph); crank.rotation.z = ph; cloth.material.color.copy(X.col("#ffffff")).lerp(X.col(fb().col), clamp(cur.dE / 34, 0, 1) * 0.9 * k); }
        if (rT >= cur.dur) finish(); dirty = true; }
      else { xh.position.y = 3.6; jU.position.y = 3.26; }
      if (dirty && g10(dt)) { dirty = false; if (redraw) { redraw = false; if (!run) paintSpec(); } draw(); }
    },
    read() { const f = fb(); return [["Даавуу", f.n], ["Сорил", run ? `${nf(rT, 1)} с` : "бэлэн"], ["Шийдсэн сорил", `${Object.values(res).filter(Boolean).length}/3`]]; },
    busy: () => !!run,
    snap: () => ({ seed, ns: nSp, r: res }),
    load(s) {
      if (!s) return; seed = seedOf(s.seed, seed); nSp = clamp(fin(+s.ns) | 0, 0, 1e6); const r = s.r && typeof s.r === "object" ? s.r : {};
      const arr = (a, n) => Array.isArray(a) && a.length === n ? a.map((v) => num(v, 0, -50, 50)) : null;
      res.shr = r.shr && arr(r.shr.D, 2) ? { D: arr(r.shr.D, 2), ok: !!r.shr.ok } : null; res.slip = r.slip && arr(r.slip.g, 2) ? { g: arr(r.slip.g, 2), ok: !!r.slip.ok } : null;
      res.rub = r.rub && typeof r.rub === "object" ? { d: arr(r.rub.d, 2), w: arr(r.rub.w, 2), ok: !!r.rub.ok } : null; redraw = dirty = true;
    },
    dispose() { B.free(); },
  };
  return I;
};

/* ======================= sew — оёдлын технологи: ISO 4915 оёдлын төрөл, ISO 4916 оёдлын анги, нягт, бат бөх ======================= */
M.sew = (X) => {
  const P = X.p, B = bag(), g10 = gate(10), LEN = 6.4, MAG = 8, NI = 320;
  // хэрэглээ (сургалтын): Ff — даавууны атгалтын бат бөх (Н), F — оёдлын шаардлагатай бат бөх (Н), ext — оёдлын сунах шаардлага (%), cls — зөвшөөрөх анги,
  // clean — ирмэг цэвэрлэх шаардлага, flat — хавтгай оёдол, L — бүтээгдэхүүн дэх оёдлын урт (см), knit — сүлжмэл
  const APP = {
    jout: { n: "Жинсний гадна хажуу", Ff: 650, F: 250, ext: 15, cls: [1], clean: 1, L: 220, c: "#1e3a8a" }, jin: { n: "Жинсний дотор хажуу", Ff: 650, F: 250, ext: 15, cls: [2], clean: 1, L: 150, c: "#1e3a8a" },
    tee: { n: "Футболкийн хажуу оёдол", Ff: 300, F: 120, ext: 60, cls: [1], clean: 1, L: 110, c: "#0f766e", knit: 1 }, hem: { n: "Сүлжмэлийн доод нугалаас", Ff: 300, F: 80, ext: 60, cls: [6], L: 100, c: "#0f766e", knit: 1 },
    shirt: { n: "Цамцны хажуу (хавчмал)", Ff: 380, F: 150, ext: 12, cls: [2], clean: 1, L: 140, c: "#e2e8f0" }, sport: { n: "Спорт хувцасны хавтгай оёдол", Ff: 260, F: 100, ext: 100, cls: [4], clean: 1, flat: 1, L: 160, c: "#7c3aed", knit: 1 },
  };
  // ISO 4915 оёдлын төрөл: ext — 4 оёдол/см-д сунах чадвар %, k — бат бөхийн коэффициент (SPI·T·k), ratio — утасны зарцуулалт (см утас / см оёдол), nd — зүүний тоо
  const ST = {
    "301": { n: "301 — түгжээт", ext: 30, k: 1.5, ratio: 2.5, nd: 1 }, "401": { n: "401 — гинжин, 2 утас", ext: 55, k: 1.7, ratio: 5.5, nd: 1 },
    "504": { n: "504 — оверлок, 3 утас", ext: 120, k: 1.3, ratio: 14, nd: 1, ov: 1, clean: 1 }, "514": { n: "514 — оверлок, 4 утас", ext: 110, k: 1.6, ratio: 18, nd: 2, ov: 1, clean: 1 },
    "516": { n: "516 — аюулгүйн (401 + 504)", ext: 55, k: 1.9, ratio: 20, nd: 1, ov: 1, ch: 1, clean: 1 }, "406": { n: "406 — хучих, 2 зүү", ext: 120, k: 1.5, ratio: 18, nd: 2, cov: 1 },
    "607": { n: "607 — хавтгай хучих, 4 зүү", ext: 150, k: 1.6, ratio: 32, nd: 4, cov: 1, flat: 1, clean: 1 },
  };
  const SC = { "1": "1 — давхарлах (SSa)", "2": "2 — давхцуулж хавчих (LSc)", "3": "3 — хүрээлэх (BSb)", "4": "4 — хавтгай залгах (FSa)", "6": "6 — ирмэг нугалах (EFb)" };
  const TEX = [24, 30, 40, 60, 80];
  const app = () => APP[pickK(APP, P.app, "jout")], st = () => ST[pickK(ST, P.st, "301")], cls = () => +pickK(SC, P.cls, "1");
  let seed = 1, sewP = 1, sewing = false, tst = null, tT = 0, last = null, dirty = true, nT = 0;

  /* ---- загвар ---- */
  function calc() {
    const A = app(), S = st(), c = cls(), spc = +P.spc, tex = +P.tex, T0 = tex * 0.45, spi = spc * 2.54, F0 = spi * T0 * S.k * (c === 2 ? 1.25 : 1) * (S.nd > 1 && !S.ov ? 1.2 : 1);
    const dmg = 0.04 * Math.max(0, spc - 4.5) * (A.knit ? 2 : 1) + (tex >= 60 && A.Ff < 400 ? 0.06 : 0), Ffab = A.Ff * (1 - dmg), eta = Math.min(F0, Ffab) / A.Ff * 100;
    const ext = S.ext * Math.sqrt(spc / 4) * (c === 2 && !S.cov ? 0.8 : 1), thr = S.ratio * (1 + 0.06 * (spc - 4)) * A.L / 100 * 1.15;
    const puck = !A.knit && A.Ff < 500 && (spc - 4) * 0.5 + (tex / 40 - 1) > 0.9;
    const C = [
      [F0 >= A.F, `Бат бөх ${nf(F0, 0)} Н ≥ ${A.F} Н`], [ext >= A.ext * 1.2, `Сунах чадвар ${nf(ext, 0)} % ≥ ${nf(A.ext * 1.2, 0)} %`], [A.cls.includes(c), `Оёдлын анги ${c} (шаардлага: ${A.cls.join(", ")})`],
      [!A.clean || S.clean || c === 2 || c === 3, A.clean ? "Ирмэг цэвэрлэгээ (оверлок, хавчмал эсвэл хүрээ)" : "Ирмэг цэвэрлэгээ шаардлагагүй"], [!A.flat || (S.flat && c === 4), A.flat ? "Хавтгай оёдол (607, анги 4)" : "Хавтгай байх шаардлагагүй"],
      [!puck, puck ? "Атираа үүсэх эрсдэл: нягт, утас хэт их" : "Атираагүй"], [eta >= 80, `Оёдлын үр ашиг ${nf(eta, 0)} % (≥ 80 %)`]];
    return { A, S, c, spc, tex, T0, F0, Ffab, eta, ext, thr, C, ok: C.filter((x) => x[0]).length, fail: F0 < Ffab ? "оёдол (утас) тасарна" : "оёдлын хажуугаар даавуу урагдана" };
  }

  /* ---- 3D: томруулсан оёдлын дээж (×8), утасны оёдол (InstancedMesh), зүү, хавчаар, самбар ---- */
  X.add(X.rbox(7.4, 0.12, 4.6, 0.04, "#cbd5e1", { r: 0.3, op: 0.6 }), 0, 0, 0.2);
  const root = new T.Group(); X.add(root, 0, 0.14, 0.2);
  const plyG = new T.Group(); root.add(plyG);
  const sm = B(new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 })), sti = imesh(X, B(new T.BoxGeometry(1, 0.035, 0.035)), sm, NI, root); X.tag(sti, "Оёдол (утас) — ×8 томруулсан");
  const wrapM = imesh(X, B(new T.TorusGeometry(0.16, 0.018, 5, 12, Math.PI)), sm, 60, root);
  const zz = pline(X, 400, "#fde68a", { parent: root });
  const ndl = X.cyl(0.02, 0.012, 1.4, "#e5e7eb", { m: 0.9, r: 0.2 }); root.add(ndl); const foot = X.box(0.5, 0.06, 0.4, "#94a3b8", { m: 0.7 }); root.add(foot); X.tag(foot, "Даралтын хөл");
  for (const s of [-1, 1]) { const cl = X.box(0.5, 0.5, 4.2, "#334155", { m: 0.5 }); cl.position.set(s * 3.55, -0.1, 0); root.add(cl); }
  const { g: sg, scr } = stand(X, 3.9, 2.6, 0.25); X.add(sg, -4.6, 0, -2.4); sg.rotation.y = 0.35;
  const mach = sewMachine(X); X.add(mach.g, 5.4, 0, -2.2); mach.g.scale.setScalar(1.4); X.tag(mach.g.children[0], "Оёдлын машин (хэрэглээнд тохирох төрөл)");
  let lines = [], wrapAt = null, plies = [];
  const cR = X.col("#ef4444"), cY = X.col("#fde68a");
  function buildPlies() {
    while (plyG.children.length) { const o = plyG.children.pop(); o.geometry.dispose(); }
    const A = app(), c = cls(), t = 0.09, mA = X.mat(A.c, { r: 0.85 }), mB = X.mat(A.c === "#e2e8f0" ? "#cbd5e1" : A.c, { r: 0.7 }), mBd = X.mat("#f59e0b", { r: 0.7 });
    const bx = (z0, z1, y0, m) => { const b = new T.Mesh(new T.BoxGeometry(LEN, t, z1 - z0), m); b.position.set(0, y0 + t / 2, (z0 + z1) / 2); b.userData.z0 = b.position.z; plyG.add(b); return b; };
    plies = [];
    if (c === 1) { plies.push(bx(-2, 0, 0, mA), bx(-2, 0, t, mB)); lines = [-0.3]; wrapAt = 0; }
    else if (c === 2) { plies.push(bx(-2, 0.3, 0, mA), bx(-0.3, 0.3, 2 * t, mA), bx(-0.3, 2, t, mB), bx(-0.3, 0.3, -t, mB)); lines = [-0.22, 0.22]; wrapAt = null; }
    else if (c === 3) { plies.push(bx(-2, 0, 0, mA), bx(-2, 0, t, mB)); bx(-0.45, 0.06, 2 * t, mBd); bx(-0.45, 0.06, -t, mBd); bx(0, 0.06, -t, mBd).scale.y = 4; lines = [-0.3]; wrapAt = null; }
    else if (c === 4) { plies.push(bx(-2, 0, 0, mA), bx(0, 2, 0, mB)); lines = [-0.36, -0.12, 0.12, 0.36]; wrapAt = null; }
    else { plies.push(bx(-2, 0, 0, mA), bx(-0.55, 0, -t, mA), bx(-0.55, -0.12, -2 * t, mA)); lines = [-0.35]; wrapAt = null; }
    const S = st(); if (S.nd === 2 && lines.length === 1) lines = S.ov ? [lines[0] + 0.1, lines[0] - 0.08] : [lines[0] - 0.16, lines[0] + 0.16];
    if (S.nd === 4 && lines.length < 4) lines = [-0.36, -0.12, 0.12, 0.36].map((z) => z + (lines[0] || 0) * 0.3);
    if (S.ch && lines.length === 1) lines = [lines[0] - 0.12];
    if (S.ov && wrapAt == null) wrapAt = c === 4 ? null : 0;
  }
  const yTop = () => { let m = 0; for (const p of plyG.children) m = Math.max(m, p.position.y + 0.045 * p.scale.y); return m + 0.02; };
  function layout(prog, eps, broken) {
    const spc = +P.spc, sl = 10 / spc / 10 * MAG, n = Math.min(Math.floor(LEN / sl), Math.floor(NI / Math.max(1, lines.length))), y = yTop(), xe = -LEN / 2 + LEN * prog; let k = 0;
    for (const z of lines) for (let i = 0; i < n; i++) { const x = -LEN / 2 + (i + 0.5) * sl; if (x > xe || k >= NI) { continue; } const br = broken && i % 3 === 1; if (br) hide(sti, k); else put(sti, k, x, y, z, sl * 0.78, 1, 1); sti.setColorAt(k, broken ? cR : cY); k++; }
    for (; k < NI; k++) hide(sti, k); imUpd(sti);
    const S = st(); let w = 0; if (S.ov && wrapAt != null) for (let i = 0; i < n && w < 60; i++) { const x = -LEN / 2 + (i + 0.5) * sl; if (x > xe) continue; put(wrapM, w, x, y * 0.5, wrapAt, 1, 1, 1, 0, Math.PI / 2, Math.PI / 2); wrapM.setColorAt(w, broken ? cR : cY); w++; }
    for (; w < 60; w++) hide(wrapM, w); imUpd(wrapM);
    let m = 0; if (S.cov && lines.length > 1) { const z0 = Math.min(...lines), z1 = Math.max(...lines), yc = S.flat ? y + 0.01 : -0.2; for (let i = 0; i < n && m < 398; i++) { const x = -LEN / 2 + (i + 0.5) * sl; if (x > xe) break; zz.a.set([x, yc, i % 2 ? z1 : z0], m * 3); m++; } }
    zz.upd(m); zz.ln.material.color.copy(broken ? cR : cY);
    root.scale.x = 1 + eps; ndl.position.set(xe, y + 0.1 + Math.abs(Math.sin(prog * 80)) * 0.3, lines[0] || 0); foot.position.set(xe, y, (lines[0] || 0)); ndl.visible = foot.visible = prog < 1;
  }
  function draw() {
    const r = calc();
    scr.set((c, W, H) => {
      txt(c, `${r.A.n} · ${r.S.n}`, 20, 30, { f: F(22), c: "#e2e8f0", mw: W - 40 });
      let y = kv(c, [["Анги (ISO 4916)", SC[String(r.c)]], ["Нягт / утас", `${r.spc} оёдол/см (${nf(r.spc * 2.54, 1)} SPI) · Tex ${r.tex} (${nf(r.T0, 1)} Н)`], ["Оёдлын бат бөх SPI·T·k", `${nf(r.F0, 0)} Н`], ["Үр ашиг / сунах чадвар", `${nf(r.eta, 0)} % / ${nf(r.ext, 0)} %`], ["Утас нэг бүтээгдэхүүнд", `${nf(r.thr, 1)} м`]], 20, 70, W - 40, 34);
      y += 4; for (const [ok, s] of r.C) { txt(c, (ok ? "✓ " : "✗ ") + s, 20, y, { f: F(18, 600), c: ok ? "#86efac" : "#fca5a5", mw: W - 40 }); y += 27; }
    });
  }
  function chartUpd() { const r = calc(), pts = []; for (let s = 2; s <= 7.01; s += 0.25) { const sp = s * 2.54, F0 = sp * r.T0 * r.S.k * (r.c === 2 ? 1.25 : 1) * (r.S.nd > 1 && !r.S.ov ? 1.2 : 1); pts.push([+s.toFixed(2), +F0.toFixed(0)]); }
    X.plotSet(0, pts); X.plotSet(1, [[r.spc, +r.F0.toFixed(0)]]); X.chartCfg({ lines: [{ y: r.A.F, n: "Шаардлага", c: "#dc2626" }, { y: r.A.Ff, n: "Даавууны бат бөх", c: "#16a34a" }] }); }
  function rebuild() { buildPlies(); sewP = 1; tst = null; root.scale.x = 1; layout(1, 0, false); chartUpd(); dirty = true; }
  const I = {
    title: "Оёдлын технологи: ISO 4915 оёдлын төрөл, ISO 4916 оёдлын анги, нягт ба оёдлын бат бөх",
    goal: "Хувцасны оёдол бүрийн <b>хэрэглээний шаардлагад</b> (бат бөх, сунах чадвар, ирмэг цэвэрлэгээ, хавтгай байдал) тохирох <b>оёдлын төрөл (ISO 4915)</b>, <b>оёдлын анги (ISO 4916)</b>, <b>нягт</b> ба <b>утасны нарийн (Tex)</b>-ыг сонгож, оёдлын бат бөх (SPI·T·k), оёдлын <b>үр ашиг</b>, сунах чадвар, утасны <b>зарцуулалтыг</b> тооцон томруулсан дээж дээр сунгалт ба бат бөхийн сорилоор шалгах.",
    kit: ["Оёдлын машинууд: 301, 401, 504/514, 516, 406, 607", "Утас: полиэстер ороомог (core-spun) Tex 24–80", "Суналтын машин (ISO 13935-2 атгалтын арга)", "Оёдлын нягт хэмжих томруулдаг шил, шугам"],
    theory: "<p><b>ISO 4915</b> оёдлыг 6 ангид: 100 — нэг утасны гинжин, 200 — гар, 300 — түгжээт (301), 400 — олон утасны гинжин (401, 406), 500 — ирмэгийн оверлок (504, 514, 516), 600 — хавтгай хучих (607). <b>ISO 4916</b> оёдлын ангилал: 1 — давхарлах, 2 — давхцуулах, 3 — хүрээлэх, 4 — хавтгай залгах, 5 — чимэг, 6 — ирмэг боловсруулах, 7 — хавсаргах, 8 — нэг хэсэг.</p>" +
      "<p><b>Оёдлын бат бөх</b> (эмпирик): F ≈ SPI·T·k, SPI = оёдол/см·2.54, T — утасны тасрах хүч (Tex·0.45 Н), k ≈ 1.5 (301), 1.7 (401) — сургалтын. <b>Үр ашиг</b> η = min(F<sub>оёдол</sub>, F<sub>даавуу</sub>)/F<sub>даавуу</sub>; хэт нягт оёдол зүүгээр даавууг гэмтээнэ.</p>" +
      "<p><b>Сунах чадвар</b> нь утасны нөөцөөс хамаарна: 301 ≈ 30 %, 401 ≈ 55 %, оверлок ба хучих 110–150 % (√(n/4)-аар нягтад өснө). Сүлжмэлд оёдол даавууны сунах хэмжээнээс 20 %-иар их сунах ёстой. <b>Утасны зарцуулалт</b> = харьцаа·оёдлын урт·1.15 (хаягдал).</p>",
    safety: "Зүүний хамгаалалт, нүдний хамгаалалт (зүү хугарахад). Утас солих, зүү сольхдоо машиныг унтраа. Оверлокийн хутганаас хуруугаа холдуул.",
    steps: ["Хэрэглээ (оёдол)-г сонгоно", "Оёдлын төрөл, анги, нягт, утсыг сонгоно", "Дээжийг оёно", "Сунгалтын сорил хийнэ", "Бат бөхийн сорил хийнэ", "Шаардлагатай тулгаж дүгнэнэ"],
    params: [
      { k: "app", n: "Хэрэглээ", opts: Object.keys(APP).map((k) => [k, APP[k].n]), v: "jout" },
      { k: "st", n: "Оёдлын төрөл (ISO 4915)", opts: Object.keys(ST).map((k) => [k, ST[k].n]), v: "516" },
      { k: "cls", n: "Оёдлын анги (ISO 4916)", opts: Object.keys(SC).map((k) => [k, SC[k]]), v: "1" },
      { k: "spc", n: "Оёдлын нягт", u: "оёдол/см", min: 2, max: 7, step: 0.5, v: 4 },
      { k: "tex", n: "Утасны нарийн", opts: TEX.map((t) => [String(t), `Tex ${t}`]), v: "60" },
    ],
    actions: [{ k: "sew", n: "Дээж оёх", pri: true, icon: "play" }, { k: "str", n: "Сунгалтын сорил", icon: "zap" }, { k: "brk", n: "Бат бөхийн сорил", icon: "bolt" }, { k: "eval", n: "Дүгнэх", icon: "check" }],
    chart: { x: "Оёдлын нягт, оёдол/см", y: "Оёдлын бат бөх, Н", type: "both", series: [{ n: "F = SPI·T·k", c: "#2563eb" }, { n: "Сонгосон", c: "#be185d" }], lines: [] },
    cols: ["Хэрэглээ", "Оёдол / анги", "Нягт, Tex", "Бат бөх, Н", "Үр ашиг, %", "Сунах, %", "Утас, м", "Дүгнэлт"],
    view: { pos: [0.6, 6.4, 8.6], target: [0, 0.4, 0.1] },
    reset() { seed = newSeed(); nT = 0; last = null; X.clearRows(); X.result(null); rebuild(); },
    onParam(k) { rebuild(); X.step(k === "app" ? 0 : 1); },
    onAction(k) {
      if (tst || sewing) { if (k !== "eval") return; }
      const r = calc();
      if (k === "sew") { sewP = 0; sewing = true; root.scale.x = 1; X.step(2); }
      else if (k === "str") { tst = { k: "str", eps: r.A.ext / 100, br: r.ext < r.A.ext }; tT = 0; X.step(3); }
      else if (k === "brk") { const rr = rng(seed ^ (++nT * 104729)), Fm = Math.min(r.F0, r.Ffab) * (1 + 0.06 * rr.g()); tst = { k: "brk", F: Fm, seamFail: r.F0 < r.Ffab }; tT = 0; X.step(4); }
      else if (k === "eval") { X.step(5); last = r;
        X.row([r.A.n, `${pickK(ST, P.st, "301")} / ${r.c}`, `${r.spc}/см, Tex ${r.tex}`, nf(r.F0, 0), nf(r.eta, 0), nf(r.ext, 0), nf(r.thr, 1), `${r.ok}/${r.C.length}`]);
        const bad = r.C.filter((x) => !x[0]).map((x) => x[1]);
        X.result(`<b>${esc(r.A.n)}:</b> ${esc(r.S.n)}, анги ${r.c}, ${r.spc} оёдол/см, Tex ${r.tex} → бат бөх <b>${nf(r.F0, 0)} Н</b>, үр ашиг ${nf(r.eta, 0)} %, сунах ${nf(r.ext, 0)} %, утас ${nf(r.thr, 1)} м/ш. ${bad.length ? "<b>Тохирохгүй:</b> " + esc(bad.join("; ")) + "." : "<b>Шаардлагыг бүрэн хангав</b> — технологийн картад бичнэ."}`); }
      dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (sewing) { sewP = Math.min(1, sewP + dt / 2.5); layout(sewP, 0, false); mach.wh.rotation.x += dt * 20; mach.nb.position.y = 0.26 + Math.sin(sewP * 120) * 0.06; if (sewP >= 1) { sewing = false; X.note("Дээж оёгдлоо — сорил хий"); } }
      if (tst) { tT += dt; const k = clamp(tT / 2, 0, 1);
        if (tst.k === "str") { const r = calc(), e = tst.eps * k, br = e * 100 > r.ext; layout(1, e, br); if (k >= 1) { X.note(br ? `Оёдол ${nf(r.ext, 0)} %-д тасарлаа (шаардлага ${r.A.ext} %)` : `Оёдол ${r.A.ext} % сунгалтыг даав`, br); tst = null; layout(1, 0, br); } }
        else { const sep = k * 0.35; plies.forEach((p, i) => { p.position.z = p.userData.z0 + (i % 2 ? sep : -sep) * (tst.seamFail ? 1 : 0.3); });
          if (k >= 1) { layout(1, 0, tst.seamFail); X.note(`Тасрах хүч ${nf(tst.F, 0)} Н — ${tst.seamFail ? "оёдол тасарсан" : "даавуу урагдсан (оёдол бат)"}`, tst.seamFail); plies.forEach((p) => { p.position.z = p.userData.z0; }); tst = null; } }
        dirty = true; }
      if (dirty && g10(dt)) { dirty = false; draw(); }
    },
    read() { const r = calc(); return [["Бат бөх", nf(r.F0, 0), "Н"], ["Үр ашиг", nf(r.eta, 0), "%"], ["Сунах чадвар", nf(r.ext, 0), "%"]]; },
    busy: () => sewing || !!tst,
    snap: () => ({ seed, nT }),
    load(s) { if (!s) return; seed = seedOf(s.seed, seed); nT = clamp(fin(+s.nT) | 0, 0, 1e6); dirty = true; },
    dispose() { while (plyG.children.length) { const o = plyG.children.pop(); o.geometry.dispose(); } B.free(); },
  };
  return I;
};

/* ======================= seq — оёдлын дараалал: үйлдлийн задаргаа, дарааллын диаграмм, эгзэгтэй зам ======================= */
M.seq = (X) => {
  const P = X.p, B = bag(), g10 = gate(10), ptr = ptrTrack(X), NMAX = 24, BW = 7.6, BH = 4.2, BX = -0.4, BY = 0.4 + BH / 2, BZ = -2.75;
  const CC = ["#2563eb", "#db2777", "#16a34a", "#f59e0b", "#7c3aed", "#0891b2", "#64748b"];
  const pr = () => PROD[pickK(PROD, P.pr, "tee")];
  let G = null, ops = null, seq = [], isDone = new Uint8Array(NMAX), lay = [], dirty = true, uiD = true, aT = 0, autoRun = false, cpos = [];

  /* ---- 3D: дарааллын самбар (диаграмм), үйлдлийн зангилаа (дарж сонгоно), бүрэлдэхүүний хэсгүүд, үзүүлэлтийн дэлгэц ---- */
  X.add(X.rbox(BW + 0.3, BH + 0.3, 0.12, 0.05, "#1f2937", { r: 0.5 }), BX, 0.25, BZ - 0.1);
  const board = X.screen(BW, BH, { px: 1024, bg: "#0f172a" }); X.add(board.mesh, BX, BY, BZ);
  const CH = board.H;
  const nodes = imesh(X, B(new T.CylinderGeometry(0.21, 0.21, 0.08, 22).rotateX(Math.PI / 2)), B(new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, metalness: 0.1 })), NMAX);
  X.tag(nodes, "Үйлдлийн зангилаа — дарж дараалалд нэмнэ (шар = бэлэн)", () => { const h = ptr.hit(nodes); if (h && h.instanceId != null) add(h.instanceId); });
  const parts = imesh(X, B(new T.BoxGeometry(1, 1, 1)), B(new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 })), 8); X.tag(parts, "Бүрэлдэхүүн хэсгүүд: бэлэн болсон нь угсралтын ширээ рүү шилжинэ");
  X.add(X.rbox(4.8, 0.04, 1.9, 0.02, "#e7dcc4", { r: 0.8 }), -3.7, 0, 2.0); X.add(X.rbox(3.0, 0.04, 1.9, 0.02, "#d6c7a8", { r: 0.8 }), 3.55, 0, 2.0);
  const { g: sg, scr } = stand(X, 2.6, 2.6, 0.25, { px: 768 }); X.add(sg, 5.0, 0, -1.2); sg.rotation.y = -0.55;
  const cN = X.col("#475569"), cR = X.col("#facc15"), cD = X.col("#22c55e"), cW = X.col("#ffffff");
  const n2w = (cx, cy) => [BX - BW / 2 + cx / 1024 * BW, BY + BH / 2 - cy / CH * BH];

  function setup() {
    const p = pr(); ops = p.ops; G = cpm(ops); seq = []; isDone.fill(0); autoRun = false;
    const mx = Math.max(...G.lvl), cols = []; lay = [];
    for (let i = 0; i < G.n; i++) { const l = G.lvl[i]; cols[l] = (cols[l] || 0) + 1; lay.push([l, cols[l] - 1]); }
    const cw = (1024 - 90) / (mx + 1), rh = (CH - 110) / Math.max(...cols);
    lay = lay.map(([l, r], i) => [60 + l * cw + (cw - 60) * 0.3, 92 + r * rh + (l % 2) * rh * 0.25]);
    cpos = p.comps.map((_, ci) => ({ x: -5.4 + (ci % 4) * 1.15, z: ci < 4 ? 1.55 : 2.45, t: 0 }));
    uiD = dirty = true; X.plotClear(); chart();
  }
  const ready = (i) => !isDone[i] && G.pre[i].every((p) => isDone[p]);
  function add(i) {
    if (!G || i < 0 || i >= G.n) return;
    if (isDone[i]) { X.note(`№${ops[i][0]} аль хэдийн дараалалд орсон`); return; }
    const miss = G.pre[i].filter((p) => !isDone[p]);
    if (miss.length) { X.note(`№${ops[i][0]} «${ops[i][1]}» — эхлээд: ${miss.map((p) => "№" + ops[p][0]).join(", ")}`, true); return; }
    isDone[i] = 1; seq.push(i); X.step(seq.length === 1 ? 1 : 2);
    const sl = G.LS[i] - G.ES[i], o = ops[i];
    X.row([String(seq.length), `${o[0]}. ${o[1]}`, pr().comps[o[2]], MCH[o[3]][0], o[4], nf(G.ES[i], 2), nf(sl, 2), sl < 1e-6 ? "эгзэгтэй" : ""]);
    if (seq.length === G.n) finish(); uiD = dirty = true;
  }
  // нэг бүтээгдэхүүнийг k ажилтнаар хийх хугацаа (жагсаалтын хуваарь: дарааллаар эрэмбэлсэн бэлэн үйлдлийг сул ажилтанд)
  function makespan(order, k) {
    const n = G.n, fin2 = new Float64Array(n).fill(-1), rank = new Int16Array(n); order.forEach((i, r) => (rank[i] = r));
    const free = new Float64Array(k), started = new Uint8Array(n); let doneN = 0, t = 0, guard = 0;
    while (doneN < n && guard++ < 1000) {
      let w = 0; for (let j = 1; j < k; j++) if (free[j] < free[w]) w = j; t = Math.max(t, free[w]);
      let best = -1; for (let i = 0; i < n; i++) if (!started[i] && G.pre[i].every((p) => fin2[p] >= 0 && fin2[p] <= t + 1e-9) && (best < 0 || rank[i] < rank[best])) best = i;
      if (best < 0) { let nx = Infinity; for (let i = 0; i < n; i++) if (fin2[i] > t + 1e-9) nx = Math.min(nx, fin2[i]); if (!Number.isFinite(nx)) break; free[w] = nx; continue; }
      started[best] = 1; fin2[best] = t + ops[best][4]; free[w] = fin2[best]; doneN++;
    }
    let ms = 0; for (let i = 0; i < n; i++) ms = Math.max(ms, fin2[i]); return ms;
  }
  const rpwOrder = () => { const o = Array.from({ length: G.n }, (_, i) => i).sort((a, b) => G.rpw[b] - G.rpw[a] || a - b), out = [], dn = new Uint8Array(G.n);
    while (out.length < G.n) { const i = o.find((q) => !dn[q] && G.pre[q].every((p) => dn[p])); if (i == null) break; dn[i] = 1; out.push(i); } return out; };
  function nextByRule() {
    const r = P.rule, cand = []; for (let i = 0; i < G.n; i++) if (ready(i)) cand.push(i); if (!cand.length) return -1;
    if (r === "lng") cand.sort((a, b) => ops[b][4] - ops[a][4] || a - b); else if (r === "cmp") cand.sort((a, b) => ops[a][2] - ops[b][2] || a - b); else cand.sort((a, b) => G.rpw[b] - G.rpw[a] || a - b);
    return cand[0];
  }
  function chart() {
    const ro = rpwOrder(), a = [], b = []; for (let k = 1; k <= 6; k++) { b.push([k, +makespan(ro, k).toFixed(2)]); if (seq.length === G.n) a.push([k, +makespan(seq, k).toFixed(2)]); }
    X.plotSet(0, a); X.plotSet(1, b); X.chartCfg({ lines: [{ y: +G.cp.toFixed(2), n: "Эгзэгтэй зам", c: "#dc2626" }, { y: +G.tot.toFixed(2), n: "ΣSMV (1 ажилтан)", c: "#64748b" }] });
  }
  function finish() {
    X.step(4); chart(); const ms3 = makespan(seq, 3), r3 = makespan(rpwOrder(), 3), mm = {}; for (const o of ops) mm[o[3]] = (mm[o[3]] || 0) + o[4];
    const top = Object.keys(mm).sort((a, b) => mm[b] - mm[a]).slice(0, 3).map((k) => `${MCH[k][0]} ${nf(mm[k] / G.tot * 100, 0)} %`).join(", ");
    X.result(`<b>Дараалал бүрэн (${G.n} үйлдэл):</b> ажлын агуулга ΣSMV = <b>${nf(G.tot, 2)} мин</b>, эгзэгтэй зам <b>${nf(G.cp, 2)} мин</b> (бүрэлдэхүүнийг зэрэг хийвэл нэг ширхэгийн хамгийн бага хугацаа). Таны дарааллаар 3 ажилтан ${nf(ms3, 2)} мин, RPW дүрмээр ${nf(r3, 2)} мин${ms3 > r3 + 0.05 ? " — эгзэгтэй замын үйлдлийг эрт тавибал хугацаа богиносно" : " — оновчтой"}. Машины ачаалал: ${top}.`);
  }
  function drawBoard() {
    board.set((c, W, H) => {
      const p = pr(); txt(c, `Дарааллын диаграмм — ${p.n}`, 20, 30, { f: F(24), c: "#e2e8f0" });
      p.comps.forEach((n, ci) => { const x = 20 + ci * 140; c.fillStyle = CC[ci % 7]; c.fillRect(x, H - 30, 16, 16); txt(c, n, x + 22, H - 22, { f: F(16, 600), c: "#cbd5e1", mw: 110 }); }); txt(c, "улаан — эгзэгтэй зам", W - 20, H - 22, { f: F(16, 600), c: "#f87171", a: "right" });
      c.lineWidth = 2.5;
      for (let i = 0; i < G.n; i++) for (const q of G.pre[i]) { const [x0, y0] = lay[q], [x1, y1] = lay[i], crit = G.LS[i] - G.ES[i] < 1e-6 && G.LS[q] - G.ES[q] < 1e-6 && Math.abs(G.EF[q] - G.ES[i]) < 1e-6;
        c.strokeStyle = crit ? "#f87171" : "#475569"; c.beginPath(); c.moveTo(x0 + 24, y0); c.bezierCurveTo((x0 + x1) / 2, y0, (x0 + x1) / 2, y1, x1 - 24, y1); c.stroke();
        c.fillStyle = c.strokeStyle; c.beginPath(); c.moveTo(x1 - 24, y1); c.lineTo(x1 - 34, y1 - 6); c.lineTo(x1 - 34, y1 + 6); c.fill(); }
      for (let i = 0; i < G.n; i++) { const [x, y] = lay[i], o = ops[i], crit = G.LS[i] - G.ES[i] < 1e-6;
        c.strokeStyle = crit ? "#f87171" : CC[o[2] % 7]; c.lineWidth = 5; c.beginPath(); c.arc(x, y, 30, 0, TAU); c.stroke();
        txt(c, String(o[0]), x, y - 44, { f: F(19), c: "#f8fafc", a: "center" }); txt(c, `${o[4]}′ ${o[3]}`, x, y + 44, { f: F(16, 600), c: "#94a3b8", a: "center" }); }
    });
  }
  function nodesUpd(t) {
    for (let i = 0; i < NMAX; i++) { if (!G || i >= G.n) { hide(nodes, i); continue; } const [cx, cy] = lay[i], [wx, wy] = n2w(cx, cy), rd = ready(i), s = rd ? 1 + 0.12 * Math.sin(t * 6) : 1;
      put(nodes, i, wx, wy, BZ + 0.07, s, s, 1); nodes.setColorAt(i, isDone[i] ? cD : rd ? cR : cN); }
    imUpd(nodes);
  }
  function partsUpd(dt) {
    const p = pr(); for (let ci = 0; ci < 8; ci++) { if (ci >= p.comps.length) { hide(parts, ci); continue; }
      let tot = 0, dn = 0; for (let i = 0; i < G.n; i++) if (ops[i][2] === ci) { tot++; if (isDone[i]) dn++; }
      const q = cpos[ci], tgt = tot && dn === tot ? 1 : 0; q.t += (tgt - q.t) * Math.min(1, dt * 3);
      const x = lerp(q.x, 3.0 + (ci % 3) * 0.55, q.t), z = lerp(q.z, 1.6 + Math.floor(ci / 3) * 0.5, q.t), y = 0.1 + q.t * ci * 0.02, f = tot ? 0.35 + 0.65 * dn / tot : 1;
      put(parts, ci, x, y, z, 0.9 * f, 0.08, 0.6 * f); _c.copy(X.col(CC[ci % 7])); if (!dn) _c.lerp(cW, 0.55); parts.setColorAt(ci, _c); }
    imUpd(parts);
  }
  function drawScr() {
    const mm = {}; for (const o of ops) mm[o[3]] = (mm[o[3]] || 0) + o[4];
    scr.set((c, W, H) => {
      txt(c, "Үзүүлэлт", 18, 28, { f: F(24), c: "#e2e8f0" });
      let y = kv(c, [["Дараалалд", `${seq.length} / ${G.n}`], ["ΣSMV", `${nf(G.tot, 2)} мин`], ["Эгзэгтэй зам", `${nf(G.cp, 2)} мин`], ["Бэлэн үйлдэл", String(Array.from({ length: G.n }, (_, i) => i).filter(ready).length)]], 18, 70, W - 36, 36, { fs: 20, fv: 22 });
      y += 10; txt(c, "Машины ачаалал, мин", 18, y, { f: F(19, 600), c: "#94a3b8" }); y += 30; const mx = Math.max(...Object.values(mm));
      for (const k of Object.keys(mm)) { c.fillStyle = MCH[k][1]; c.fillRect(18, y - 11, (W - 150) * mm[k] / mx, 22); txt(c, `${k} ${nf(mm[k], 2)}`, W - 18, y, { f: F(18), c: "#e2e8f0", a: "right" }); y += 30; }
    });
  }
  function ui() {
    const box = X.ui('<div class="garm-seq" role="group" aria-label="Бэлэн үйлдлүүд"></div>'), el = box.querySelector(".garm-seq"); if (!el) return;
    const hd = document.createElement("b"); hd.textContent = seq.length === G.n ? "Дараалал бүрэн" : "Бэлэн үйлдэл (өмнөх нь хийгдсэн):"; hd.style.display = "block"; hd.style.margin = "0 0 6px"; el.append(hd);
    for (let i = 0; i < G.n; i++) if (ready(i)) { const o = ops[i], b = document.createElement("button"); b.type = "button"; b.className = "lab-btn"; b.dataset.op = String(i);
      b.textContent = `№${o[0]} ${o[1]} · ${o[4]}′ · ${o[3]}`; b.style.cssText = "display:block;width:100%;margin:0 0 6px;text-align:left;min-height:40px"; el.append(b); }
    el.onclick = (e) => { const b = e.target.closest("button[data-op]"); if (b) { add(+b.dataset.op); X.sync(); } };
  }
  const I = {
    title: "Оёдлын дараалал боловсруулах: үйлдлийн задаргаа, дарааллын диаграмм, эгзэгтэй зам",
    goal: "Бүтээгдэхүүнийг (футболк, эрэгтэй цамц) <b>үйлдлээр задалж</b> (SMV, машин, бүрэлдэхүүн), <b>дарааллын диаграммаас</b> өмнөх үйлдэл нь хийгдсэн бэлэн үйлдлийг сонгон <b>хүчинтэй оёдлын дараалал</b> зохиох; үйлдэл бүрийн эрт/хожуу эхлэл, <b>нөөц хугацаа</b>, <b>эгзэгтэй зам</b>, машины ачааллыг тооцож, дарааллаас хамаарах нэг ширхэгийн хийгдэх хугацааг RPW дүрэмтэй харьцуулах.",
    kit: ["Бүтээгдэхүүний техникийн тодорхойлолт (tech pack), загварын зураг", "Үйлдлийн задаргааны хуудас (SMV — GSD/MTM, сургалтын утга)", "Дарааллын диаграммын самбар", "Машины жагсаалт"],
    theory: "<p><b>Үйлдлийн задаргаа:</b> бүтээгдэхүүнийг бүрэлдэхүүн (зах, хумсаа, энгэр, ар, ханцуй) ба угсралтын үйлдэлд хувааж, үйлдэл бүрт SMV (стандарт минут), машин, өмнөх үйлдлийг тогтооно. Дэд угсралтыг зэрэгцээ, үндсэн угсралтыг дараалан хийнэ.</p>" +
      "<p><b>Дарааллын диаграмм (CPM):</b> ES<sub>i</sub> = max(EF өмнөх), EF = ES + SMV; хоцрох хугацаа LS = min(LS дараах) − SMV; нөөц = LS − ES. Нөөцгүй үйлдлүүд <b>эгзэгтэй зам</b> — нэг ширхэгийн хамгийн бага хийгдэх хугацаа. Ажлын агуулга ΣSMV = нэг ажилтан бүгдийг хийх хугацаа.</p>" +
      "<p><b>RPW (байршлын жин)</b> = өөрийн SMV + бүх дараах үйлдлийн SMV; их жинтэй бэлэн үйлдлийг түрүүлж хийх нь дамжлагын тэнцвэржүүлэлтийн суурь. SMV утгууд сургалтын.</p>",
    safety: "Үйлдвэрийн урсгалыг төлөвлөхдөө индүү, уурын хэсгийг гарц, галын замаас тусад нь байрлуул; ажилтны ачааллыг 8 цагийн ээлжээр тэнцүүл.",
    steps: ["Бүтээгдэхүүн сонгож үйлдлийн задаргааг уншина", "Эхний (өмнөхгүй) үйлдлийг сонгоно", "Бэлэн үйлдлүүдийг дарааллаар нэмнэ", "Эгзэгтэй замыг тодорхойлно", "Дарааллыг ажилтны тоогоор харьцуулж дүгнэнэ"],
    params: [
      { k: "pr", n: "Бүтээгдэхүүн", opts: Object.keys(PROD).map((k) => [k, `${PROD[k].n} — ${PROD[k].ops.length} үйлдэл`]), v: "tee" },
      { k: "rule", n: "Автомат сонголтын дүрэм", opts: [["rpw", "RPW — байршлын жин"], ["lng", "Хамгийн урт SMV"], ["cmp", "Бүрэлдэхүүнээр"]], v: "rpw" },
    ],
    actions: [{ k: "next", n: "Дүрмээр нэг нэмэх", pri: true, icon: "plus" }, { k: "auto", n: "Автоматаар дуусгах", icon: "play" }, { k: "undo", n: "Буцаах", icon: "back" }, { k: "clear", n: "Дарааллыг цэвэрлэх", icon: "reset" }],
    chart: { x: "Ажилтны тоо", y: "Нэг ширхэгийн хугацаа, мин", type: "both", series: [{ n: "Таны дараалал", c: "#2563eb" }, { n: "RPW дараалал", c: "#16a34a" }], lines: [] },
    cols: ["№", "Үйлдэл", "Бүрэлдэхүүн", "Машин", "SMV", "ES, мин", "Нөөц, мин", ""],
    view: { pos: [0.2, 4.6, 10.4], target: [0, 2.0, -1.0] },
    reset() { X.clearRows(); X.result(null); setup(); },
    onParam(k) { if (k === "pr") { X.clearRows(); X.result(null); setup(); X.step(0); } dirty = true; },
    onAction(k) {
      if (!G) return;
      if (k === "next") { const i = nextByRule(); if (i >= 0) add(i); else X.note("Дараалал бүрэн"); }
      else if (k === "auto") { autoRun = seq.length < G.n; aT = 0; }
      else if (k === "undo") { const i = seq.pop(); if (i != null) { isDone[i] = 0; const rows = X.rows; rows.pop(); X.clearRows(); rows.forEach((r) => X.row(r)); X.result(null); uiD = true; } }
      else if (k === "clear") { seq = []; isDone.fill(0); autoRun = false; X.clearRows(); X.result(null); uiD = true; chart(); }
      dirty = true;
    },
    tick(dt, t) {
      dt = clamp(fin(dt), 0, 0.05); if (!G) return;
      if (autoRun) { aT += dt; if (aT > 0.35) { aT = 0; const i = nextByRule(); if (i >= 0) add(i); if (seq.length >= G.n) autoRun = false; } }
      nodesUpd(t || 0); partsUpd(dt);
      if (uiD) { uiD = false; ui(); }
      if (dirty && g10(dt)) { dirty = false; drawBoard(); drawScr(); }
    },
    read() { return G ? [["Дараалал", `${seq.length}/${G.n}`], ["ΣSMV", nf(G.tot, 2), "мин"], ["Эгзэгтэй зам", nf(G.cp, 2), "мин"]] : []; },
    busy: () => autoRun,
    snap: () => ({ pr: pickK(PROD, P.pr, "tee"), s: seq.slice() }),
    load(s) {
      if (!s || !G) return; const a = Array.isArray(s.s) ? s.s.slice(0, G.n) : [];
      if (a.length === seq.length && a.every((v, i) => v === seq[i])) return;
      seq = []; isDone.fill(0); X.clearRows(); X.result(null);
      for (const v of a) { const i = clamp(v | 0, 0, G.n - 1); if (ready(i)) add(i); else break; }
      uiD = dirty = true;
    },
    dispose() { ptr.off(); const el = X.ui(""); if (el) el.onclick = null; B.free(); },
  };
  return I;
};

/* ======================= size — хэмжээний стандарт: антропометрийн түүвэр, хэмжээний сүлжээ, хамрах хувь ======================= */
M.size = (X) => {
  const P = X.p, B = bag(), g10 = gate(8), NB = 16, NC = NB * NB, S = 0.03;
  // эмэгтэйчүүдийн түүвэр (сургалтын параметр): [өндөр, цээж, бүсэлхий, ташаа] дундаж, стандарт хазайлт, корреляц
  const MU = [158.5, 92, 78, 99], SD = [5.8, 8.5, 10, 7.5], RH = [[1, 0.15, 0.05, 0.3], [0.15, 1, 0.8, 0.75], [0.05, 0.8, 1, 0.7], [0.3, 0.75, 0.7, 1]];
  const DN = ["Өндөр", "Цээжний тойрог", "Бүсэлхийн тойрог", "Ташааны тойрог"];
  // хувцасны төрөл: үндсэн хэмжээс [d1 — X тэнхлэг, d2 — Z тэнхлэг], хоёрдогч, төвийн утга (ISO 8559-2 / EN 13402-3 маягаар)
  const GT = { top: { n: "Дээд хувцас (цамц, пальто)", p: [1, 0], s: [2, 3], c: [88, 158] }, bot: { n: "Доод хувцас (өмд, банзал)", p: [3, 2], s: [0, 1], c: [96, 70] } };
  const gt = () => GT[pickK(GT, P.gt, "top")];
  function chol(A) { const n = A.length, L = A.map(() => new Array(n).fill(0)); for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) { let s = A[i][j]; for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k]; L[i][j] = i === j ? Math.sqrt(Math.max(s, 1e-9)) : s / L[j][j]; } return L; }
  const LC = chol(RH);
  // y = a + b₁x₁ + b₂x₂ (хамгийн бага квадрат, 3×3 тэгшитгэл)
  function ols(x1, x2, y, n) {
    let S = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]; for (let i = 0; i < n; i++) { const r = [1, x1[i], x2[i]]; for (let a = 0; a < 3; a++) { for (let b = 0; b < 3; b++) S[a][b] += r[a] * r[b]; S[a][3] += r[a] * y[i]; } }
    for (let c = 0; c < 3; c++) { let p = c; for (let r = c + 1; r < 3; r++) if (Math.abs(S[r][c]) > Math.abs(S[p][c])) p = r; [S[c], S[p]] = [S[p], S[c]]; const d = S[c][c] || 1e-12; for (let r = 0; r < 3; r++) if (r !== c) { const f = S[r][c] / d; for (let k = c; k < 4; k++) S[r][k] -= f * S[c][k]; } }
    const co = [S[0][3] / S[0][0], S[1][3] / S[1][1], S[2][3] / S[2][2]]; let my = 0, se = 0, st = 0; for (let i = 0; i < n; i++) my += y[i]; my /= n;
    for (let i = 0; i < n; i++) { const e = y[i] - (co[0] + co[1] * x1[i] + co[2] * x2[i]); se += e * e; st += (y[i] - my) ** 2; } return { co, r2: st > 0 ? 1 - se / st : 0, se: Math.sqrt(se / Math.max(1, n - 3)) };
  }
  let seed = 1, N = 1000, pop = null, nShow = 0, surv = false, tab = null, dirty = true, floorD = true, scanY = 0;

  function genPop() { const r = rng(seed); N = +P.N | 0 || 1000; pop = [0, 1, 2, 3].map(() => new Float32Array(N));
    for (let i = 0; i < N; i++) { const z = [r.g(), r.g(), r.g(), r.g()]; for (let a = 0; a < 4; a++) { let s = 0; for (let b = 0; b <= a; b++) s += LC[a][b] * z[b]; pop[a][i] = MU[a] + SD[a] * s; } } }
  // хэмжээний сүлжээ: нүд бүрт хүний тоо, хадгалах нүд (≥ босго), хамрах хувь
  function grid(n) {
    const G = gt(), i1 = +P.i1, i2 = +P.i2, cnt = new Int32Array(NC), d1 = pop[G.p[0]], d2 = pop[G.p[1]], h = NB >> 1;
    const cell = (i) => { const a = Math.round((d1[i] - G.c[0]) / i1) + h, b = Math.round((d2[i] - G.c[1]) / i2) + h; return a < 0 || b < 0 || a >= NB || b >= NB ? -1 : b * NB + a; };
    for (let i = 0; i < n; i++) { const c = cell(i); if (c >= 0) cnt[c]++; }
    const thr = +P.thr / 100 * Math.max(1, n), keep = new Uint8Array(NC); let cov = 0, ks = 0; for (let c = 0; c < NC; c++) if (cnt[c] >= thr && cnt[c] > 0) { keep[c] = 1; cov += cnt[c]; ks++; }
    let dev = 0, m = 0; for (let i = 0; i < n; i++) { const c = cell(i); if (c >= 0 && keep[c]) { const a = c % NB - h, b = ((c / NB) | 0) - h; dev += Math.abs(d1[i] - (G.c[0] + a * i1)) + Math.abs(d2[i] - (G.c[1] + b * i2)); m++; } }
    return { cnt, keep, cov: cov / Math.max(1, n) * 100, ks, dev: m ? dev / m / 2 : NaN, i1, i2, h, n };
  }
  const ctr = (G, g, c) => [G.c[0] + (c % NB - g.h) * g.i1, G.c[1] + (((c / NB) | 0) - g.h) * g.i2];

  /* ---- 3D: 3D биеийн сканнер (бүхээг, гэрлийн цагираг, аватар), хоёр хэмжээст гистограм (баганууд), шалны тэнхлэг, самбар ---- */
  const booth = new T.Group(); X.add(booth, -5.2, 0, -0.4);
  booth.add(X.cyl(1.25, 1.25, 0.08, "#1f2937", { m: 0.4 })); for (let k = 0; k < 4; k++) { const a = k * TAU / 4 + Math.PI / 4, pl = X.box(0.12, 5.4, 0.12, "#94a3b8", { m: 0.7 }); pl.position.set(Math.cos(a) * 1.15, 0, Math.sin(a) * 1.15); booth.add(pl); }
  const scan = new T.Mesh(B(new T.TorusGeometry(1.05, 0.04, 8, 48)), B(mtl(X, "#22d3ee", { e: "#22d3ee", ei: 1.6 }))); scan.rotation.x = Math.PI / 2; booth.add(scan);
  const avA = avatar(X, B, { h: MU[0], b: MU[1], w: MU[2], p: MU[3] }, S, "#d6b49a"); avA.g.position.y = 0.08; booth.add(avA.g); X.tag(avA.torso, "3D биеийн сканнер: ISO 8559-1 хэмжээсийг автоматаар гаргана (ISO 20685)");
  const bars = imesh(X, B(new T.BoxGeometry(1, 1, 1).translate(0, 0.5, 0)), B(new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55 })), NC); X.tag(bars, "Хэмжээний сүлжээ: багана — хүний тоо, өнгөтэй — хэмжээнд орсон нүд");
  const fl = cplane(X, B, 6.4, 5.2, 1024, 832); fl.mesh.rotation.x = -Math.PI / 2; X.add(fl.mesh, 1.2, 0.01, 0.2);
  const { g: sg, scr } = stand(X, 3.2, 2.6, 0.25, { px: 900 }); X.add(sg, 6.0, 0, -1.6); sg.rotation.y = -0.5;
  const cX = (a) => 1.2 - 3.0 + (a + 0.5) / NB * 6.0, cZ = (b) => 0.2 + 2.4 - (b + 0.5) / NB * 4.8;
  const cG = X.col("#cbd5e1");
  function barsUpd(g) {
    let mx = 1; for (let c = 0; c < NC; c++) mx = Math.max(mx, g.cnt[c]); let k = 0;
    for (let c = 0; c < NC; c++) { const a = c % NB, b = (c / NB) | 0, v = g.cnt[c]; if (!v) { hide(bars, c); continue; }
      put(bars, c, cX(a), 0.02, cZ(b), 6.0 / NB * 0.82, 3.2 * v / mx, 4.8 / NB * 0.82); if (g.keep[c]) { _c.setHSL((k++ * 0.137) % 1, 0.62, 0.52); bars.setColorAt(c, _c); } else bars.setColorAt(c, cG); }
    imUpd(bars);
  }
  function paintFloor(g) {
    const c = fl.c, W = 1024, H = 832, G = gt(); c.fillStyle = "#f1f5f9"; c.fillRect(0, 0, W, H); c.strokeStyle = "#cbd5e1"; c.lineWidth = 1;
    for (let i = 0; i <= NB; i++) { const x = 32 + i / NB * 960, y = 16 + i / NB * 768; c.beginPath(); c.moveTo(x, 16); c.lineTo(x, 784); c.stroke(); c.beginPath(); c.moveTo(32, y); c.lineTo(992, y); c.stroke(); }
    for (let i = 0; i < NB; i += 2) { const v = G.c[0] + (i - g.h) * g.i1; txt(c, String(v), 32 + (i + 0.5) / NB * 960, 808, { f: F(18), c: "#334155", a: "center" }); const u = G.c[1] + (i - g.h) * g.i2; txt(c, String(u), 4, 16 + (NB - i - 0.5) / NB * 768, { f: F(16), c: "#334155" }); }
    txt(c, `${DN[G.p[0]]} →`, 990, 826, { f: F(18), c: "#0f172a", a: "right" }); txt(c, `↑ ${DN[G.p[1]]}`, 36, 6, { f: F(18), c: "#0f172a", b: "top" });
    fl.tex.needsUpdate = true;
  }
  function draw(g) {
    const G = gt();
    scr.set((c, W, H) => {
      txt(c, `Хэмжээний сүлжээ · ${G.n}`, 18, 30, { f: F(24), c: "#e2e8f0", mw: W - 36 });
      let y = kv(c, [["Хэмжсэн хүн", `${g.n} / ${N}`], ["Интервал", `${DN[G.p[0]].split(" ")[0]} ${g.i1} см · ${DN[G.p[1]].split(" ")[0]} ${g.i2} см`], ["Хэмжээний тоо (≥ " + (+P.thr) + " %)", String(g.ks)], ["Хамрах хувь", `${nf(g.cov, 1)} %`, g.cov >= 80 ? "#86efac" : "#fca5a5"], ["Төвөөс дундаж зөрүү", `${nf(g.dev, 2)} см`]], 18, 72, W - 36, 38, { fs: 20, fv: 22 });
      if (tab) { y += 8; tab.reg.forEach((r, i) => { txt(c, `${DN[G.s[i]].split(" ")[0]} = ${nf(r.co[0], 1)} ${r.co[1] < 0 ? "−" : "+"} ${nf(Math.abs(r.co[1]), 2)}·${DN[G.p[0]][0]} ${r.co[2] < 0 ? "−" : "+"} ${nf(Math.abs(r.co[2]), 2)}·${DN[G.p[1]][0]}`, 18, y, { f: F(19, 600), c: "#7dd3fc", mw: W - 36 }); txt(c, `R² ${nf(r.r2, 2)}, s ${nf(r.se, 1)} см`, 18, y + 28, { f: F(18, 600), c: "#94a3b8" }); y += 62; }); }
    });
  }
  function chartUpd(g) {
    const cs = Array.from(g.cnt).filter((v) => v > 0).sort((a, b) => b - a), pts = [[0, 0]]; let s = 0; cs.slice(0, 40).forEach((v, i) => { s += v; pts.push([i + 1, +(s / Math.max(1, g.n) * 100).toFixed(2)]); });
    X.plotSet(0, pts); X.plotSet(1, [[g.ks, +g.cov.toFixed(2)]]);
  }
  function makeTable() {
    if (nShow < N) { X.note("Эхлээд түүврийг бүрэн хэмжи («3D скан»)", true); return; }
    const G = gt(), g = grid(N), reg = G.s.map((s) => ols(pop[G.p[0]], pop[G.p[1]], pop[s], N)); tab = { reg }; X.clearRows(); X.step(3);
    const cells = []; for (let c = 0; c < NC; c++) if (g.keep[c]) cells.push(c); cells.sort((a, b) => ((a / NB) | 0) - ((b / NB) | 0) || a % NB - b % NB);
    for (const c of cells.slice(0, 60)) { const [v1, v2] = ctr(G, g, c), s2 = reg.map((r) => r.co[0] + r.co[1] * v1 + r.co[2] * v2);
      X.row([`${v2}-${v1}`, String(v1), String(v2), nf(s2[0], 1), nf(s2[1], 1), nf(g.cnt[c] / N * 100, 2)]); }
    X.step(4);
    X.result(`<b>Хэмжээний хүснэгт (ISO 8559-3):</b> ${N} хүний түүврээс ${DN[G.p[0]].toLowerCase()} ${g.i1} см, ${DN[G.p[1]].toLowerCase()} ${g.i2} см алхамтай <b>${g.ks} хэмжээ</b> гарч, хүн амын <b>${nf(g.cov, 1)} %</b>-ийг хамарна (зорилт ≥ 80 %), төвөөс дундаж зөрүү ${nf(g.dev, 1)} см. Хоёрдогч хэмжээсийг регрессээр (R² ${reg.map((r) => nf(r.r2, 2)).join(", ")}) хүснэгтэд бичив. ${g.cov < 80 ? "Хамралт бага — интервалыг томруулах эсвэл босгыг бууруул (хэмжээ олшрох нь үйлдвэрлэлийн өртгийг нэмнэ)." : g.ks > 30 ? "Хэмжээ хэт олон — нөөцийн удирдлага хүндэрнэ; интервалыг томруулж болно." : "Хамралт ба хэмжээний тоо тэнцвэртэй."}`);
    dirty = true;
  }
  const I = {
    title: "Хувцасны хэмжээ, стандарт: ISO 8559 — антропометрийн түүврээс хэмжээний хүснэгт",
    goal: "Эмэгтэйчүүдийн антропометрийн түүврийг <b>3D сканнераар хэмжиж</b> (ISO 8559-1 хэмжээс), хувцасны төрөлд тохирох <b>үндсэн хэмжээс</b> (ISO 8559-2: цээж ба өндөр, эсвэл ташаа ба бүсэлхий)-ийг сонгон <b>интервал</b> ба босгоор хэмжээний сүлжээ байгуулах, <b>хамрах хувь</b>, хэмжээний тоо, төвөөс зөрөх зөрүүг тооцож, хоёрдогч хэмжээсийг <b>регрессээр</b> гаргаж хэмжээний хүснэгт (ISO 8559-3) зохиох.",
    kit: ["3D биеийн сканнер (ISO 20685), хэмжих тууз, антропометр", "ISO 8559-1/-2/-3 стандарт", "Статистикийн програм (давтамж, регресс)"],
    theory: "<p><b>ISO 8559-1</b> биеийн хэмжээсийн тодорхойлолт (өндөр, цээж, бүсэлхий, ташааны тойрог г.м.), <b>8559-2</b> хувцасны төрөл бүрийн үндсэн ба хоёрдогч хэмжээс, <b>8559-3</b> хэмжээний хүснэгт ба интервал тогтоох арга зүй. Хэмжээг үндсэн хэмжээсээр тэмдэглэнэ (жишээ нь 164-88: өндөр–цээж).</p>" +
      "<p><b>Хэмжээний сүлжээ:</b> хүн бүрийг хамгийн ойрын төвд (c + k·Δ) оноож, эзлэх хувь нь босгоос их нүдийг хэмжээ болгоно. Хамрах хувь = хэмжээнд орсон хүн / нийт; интервал томрох тусам хэмжээ цөөрч, хамралт өсөх боловч төвөөс зөрөх зөрүү (тохирц) муудна.</p>" +
      "<p><b>Хоёрдогч хэмжээс:</b> y = a + b₁x₁ + b₂x₂ (хамгийн бага квадрат), R² — тайлбарлах хувь, s — үлдэгдлийн стандарт хазайлт. Түүврийн дундаж, корреляц нь сургалтын утга.</p>",
    safety: "Биеийн хэмжилтэд хүний зөвшөөрөл авч, нууцлалыг хадгална (нэр, зураггүй, кодоор). Сканнерийн гэрэл (ангилал 1 лазер) нүдэнд аюулгүй боловч шууд ширтүүлэхгүй.",
    steps: ["Хувцасны төрөл, түүврийн хэмжээг сонгоно", "Түүврийг 3D сканнераар хэмжинэ", "Интервал, босгоор хэмжээний сүлжээ байгуулна", "Хоёрдогч хэмжээсийг регрессээр тооцно", "Хэмжээний хүснэгт гаргаж хамралтыг дүгнэнэ"],
    params: [
      { k: "gt", n: "Хувцасны төрөл", opts: Object.keys(GT).map((k) => [k, GT[k].n]), v: "top" },
      { k: "N", n: "Түүврийн хэмжээ", opts: [["500", "500 хүн"], ["1000", "1000 хүн"], ["2000", "2000 хүн"]], v: "1000" },
      { k: "i1", n: "Интервал: цээж / ташаа", opts: [["4", "4 см"], ["6", "6 см"], ["8", "8 см"]], v: "4" },
      { k: "i2", n: "Интервал: өндөр / бүсэлхий", opts: [["4", "4 см"], ["6", "6 см"], ["8", "8 см"], ["10", "10 см"]], v: "6" },
      { k: "thr", n: "Хэмжээнд оруулах босго", u: "%", min: 0.5, max: 5, step: 0.5, v: 1.5 },
    ],
    actions: [{ k: "scan", n: "3D скан (түүвэр)", pri: true, icon: "search" }, { k: "tab", n: "Хэмжээний хүснэгт", icon: "board" }, { k: "new", n: "Шинэ түүвэр", icon: "shuffle" }],
    chart: { x: "Хэмжээний тоо (их хувьтайгаас)", y: "Хамрах хувь, %", type: "both", series: [{ n: "Хуримтлагдсан хамралт", c: "#2563eb" }, { n: "Сонгосон босго", c: "#be185d" }], lines: [{ y: 80, n: "Зорилт 80 %", c: "#16a34a" }], yr: [0, 100] },
    cols: ["Хэмжээ", "Үндсэн 1, см", "Үндсэн 2, см", "Хоёрдогч 1, см", "Хоёрдогч 2, см", "Хувь, %"],
    view: { pos: [0.2, 6.6, 10.2], target: [0.4, 1.2, -0.2] },
    reset() { seed = newSeed(); genPop(); nShow = 0; surv = false; tab = null; X.clearRows(); X.result(null); X.plotClear(); floorD = dirty = true; },
    onParam(k) { if (k === "N") { genPop(); nShow = 0; surv = false; } tab = null; X.step(k === "gt" || k === "N" ? 0 : 2); floorD = dirty = true; },
    onAction(k) {
      if (k === "scan") { if (nShow >= N) { X.note("Түүвэр бүрэн хэмжигдсэн — «Шинэ түүвэр» эсвэл «Хэмжээний хүснэгт»"); return; } surv = !surv; if (surv) X.step(1); }
      else if (k === "tab") makeTable();
      else if (k === "new") { seed = newSeed(); genPop(); nShow = 0; surv = false; tab = null; X.clearRows(); X.result(null); floorD = true; }
      dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (surv) { nShow = Math.min(N, nShow + Math.ceil(N * dt / 4)); scanY += dt * 2.2; const i = Math.max(0, nShow - 1), h = pop[0][i], b = pop[1][i];
        avA.g.scale.set(b / MU[1], h / MU[0], b / MU[1]); scan.position.y = 0.1 + (0.5 + 0.5 * Math.sin(scanY)) * h * S; if (nShow >= N) { surv = false; X.step(2); X.note(`${N} хүн хэмжигдлээ`); } dirty = true; }
      scan.visible = surv;
      if (dirty && g10(dt)) { dirty = false; const g = grid(nShow); if (floorD) { floorD = false; paintFloor(g); } barsUpd(g); draw(g); chartUpd(g); }
    },
    read() { const g = grid(nShow); return [["Хэмжсэн", `${nShow}/${N}`], ["Хэмжээ", String(g.ks)], ["Хамралт", nf(g.cov, 1), "%"]]; },
    busy: () => surv,
    snap: () => ({ seed, n: nShow, t: tab ? 1 : 0 }),
    load(s) { if (!s) return; const ns = seedOf(s.seed, seed); if (ns !== seed || !pop || pop[0].length !== (+P.N | 0)) { seed = ns; genPop(); } nShow = clamp(fin(+s.n) | 0, 0, N); if (s.t && nShow >= N && !tab) { tab = { reg: gt().s.map((q) => ols(pop[gt().p[0]], pop[gt().p[1]], pop[q], N)) }; } else if (!s.t) tab = null; floorD = dirty = true; },
    dispose() { B.free(); },
  };
  return I;
};

/* ======================= fit — олон хэмжээний аватар дээр өмсгөлт, таталтын зураг ======================= */
M.fit = (X) => {
  const P = X.p, B = bag(), g10 = gate(8), S = 0.032, NA = 5, NR = 26, SEG = 32;
  // хэмжээ: [цээж, бүсэлхий, ташаа] (өндөр 164, сургалтын хүснэгт)
  const SZ = { "44": [88, 70, 96], "46": [92, 74, 100], "48": [96, 78, 104], "50": [100, 82, 108], "52": [104, 86, 112] }, SK = Object.keys(SZ);
  // биеийн хэлбэр: [Δцээж, Δбүсэлхий, Δташаа] см
  const SH = { std: ["Стандарт (хүснэгтийн)", [0, 0, 0]], pear: ["Лийр (ташаа том)", [-2, 0, 6]], apple: ["Алим (бүсэлхий том)", [2, 8, -2]], athl: ["Тамирчин (цээж том)", [4, -3, -3]] };
  // материал: mx — зөвшөөрөх суналт (тав тухтай), rng — чөлөөний зөв муж [доод, дээд] см: цээж, бүсэлхий, ташаа
  const FAB = { wov: { n: "Нэхмэл (сунахгүй)", mx: 0.02, e: [[4, 12], [2, 10], [3, 12]] }, str: { n: "Нэхмэл 2 % эластан", mx: 0.12, e: [[1, 10], [0, 8], [1, 10]] }, knit: { n: "Сүлжмэл жерси", mx: 0.35, e: [[-6, 6], [-6, 6], [-6, 6]] } };
  const LV = ["цээж", "бүсэлхий", "ташаа"];
  const fab = () => FAB[pickK(FAB, P.fab, "wov")];
  let seed = 1, bodies = [], avs = [], gms = [], res = [], drop = 0, dropT = 0, dirty = true, worn = false, rebuildD = true;
  const gMat = B(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: T.DoubleSide, transparent: true, opacity: 0.94 })), aMat = B(mtl(X, "#dcb89c", { r: 0.75 }));
  const lbls = []; for (let i = 0; i < NA; i++) lbls.push(X.label("", [0, 0, 0]));
  const xs = (i) => (i - 2) * 2.9;
  const { g: sg, scr } = stand(X, 6.4, 1.3, 5.6, { px: 1024 }); X.add(sg, 0, 0, -3.0);
  X.add(X.rbox(15.4, 0.06, 2.2, 0.03, "#cbd5e1", { r: 0.6 }), 0, 0, -0.6);

  function bodiesOf() {
    const r = rng(seed), d = SH[pickK(SH, P.shape, "std")][1];
    return SK.map((k) => { const [b, w, p] = SZ[k]; return { k, h: 164 + r.g() * 2, b: b + d[0] + r.g() * 1.2, w: w + d[1] + r.g() * 1.5, p: p + d[2] + r.g() * 1.2 }; });
  }
  // хувцасны тойрог (сонгосон хэмжээ j): суурь + чөлөө + шатлал·(j − суурь)
  function gOf(j) { const i0 = SK.indexOf(pickK(SZ, P.bs, "48")), d = j - i0, [b, w, p] = SZ[SK[i0]]; return [b + +P.eb + +P.gb * d, w + +P.ew + +P.gw * d, p + +P.eh + +P.gh * d]; }
  const gIdx = (i) => (P.asg === "base" ? SK.indexOf(pickK(SZ, P.bs, "48")) : i);
  function evalOne(i) {
    const bd = bodies[i], G = gOf(gIdx(i)), Bv = [bd.b, bd.w, bd.p], F0 = fab(), out = [];
    for (let l = 0; l < 3; l++) { const e = G[l] - Bv[l], eps = e < 0 ? -e / G[l] : 0, [lo, hi] = F0.e[l];
      const st = eps > F0.mx ? "tight" : e < lo ? "snug" : e > hi ? "loose" : "ok"; out.push({ e, eps, st }); }
    const ok = out.every((o) => o.st === "ok"); return { G, Bv, out, ok, size: SK[gIdx(i)] };
  }
  // түвшин бүрийн өнгө: хэт чанга — улаан, бага чөлөө — шар, тохирсон — ногоон, сул — цэнхэр
  const heat = (e, G) => { const F0 = fab(); if (e < 0) { const k = clamp((-e / G) / F0.mx, 0, 1.5); return k > 1 ? [0.86, 0.15, 0.15] : [lerp(0.3, 0.98, k), lerp(0.75, 0.55, k), 0.2]; } return e > 12 ? [0.25, 0.5, 0.95] : [lerp(0.25, 0.3, e / 12), lerp(0.75, 0.6, e / 12), lerp(0.3, 0.85, e / 12)]; };
  function garmentGeo(i) {
    const bd = bodies[i], G = gOf(gIdx(i)), H = bd.h, R = bodyRings(bd), bAt = (y) => { for (let k = 1; k < R.length; k++) if (y <= R[k][0]) return lerp(R[k - 1][1], R[k][1], (y - R[k - 1][0]) / (R[k][0] - R[k - 1][0])); return R[R.length - 1][1]; };
    const yH = H * 0.4, yP = H * 0.52, yW = H * 0.62, yB = H * 0.72, yA = H * 0.75;
    const gAt = (y) => y <= yP ? G[2] + (yP - y) * 0.08 : y <= yW ? lerp(G[2], G[1], (y - yP) / (yW - yP)) : y <= yB ? lerp(G[1], G[0], (y - yW) / (yB - yW)) : G[0] * 0.98;
    const pts = [], cols = [];
    for (let k = 0; k < NR; k++) { const y = lerp(yH, yA, k / (NR - 1)), b = bAt(y), g = gAt(y), e = g - b, rr = Math.max(g, b * 1.006) / EP; pts.push(new T.Vector2(rr * S, y * S)); cols.push(heat(e, g)); }
    const geo = new T.LatheGeometry(pts, SEG), n = geo.attributes.position.count, ca = new Float32Array(n * 3);
    for (let s = 0; s <= SEG; s++) for (let k = 0; k < NR; k++) { const v = s * NR + k; if (v < n) { ca[v * 3] = cols[k][0]; ca[v * 3 + 1] = cols[k][1]; ca[v * 3 + 2] = cols[k][2]; } }
    geo.setAttribute("color", new T.BufferAttribute(ca, 3)); return geo;
  }
  function rebuild() {
    for (const a of avs) { X.g.remove(a.g); a.g.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); } for (const g of gms) { X.g.remove(g); g.geometry.dispose(); }
    bodies = bodiesOf(); avs = []; gms = []; res = [];
    for (let i = 0; i < NA; i++) { const a = avatar(X, B, bodies[i], S, "#dcb89c", { mat: aMat }); X.add(a.g, xs(i), 0.06, -0.6); X.tag(a.torso, `Аватар ${SK[i]}: цээж ${nf(bodies[i].b, 1)}, бүсэлхий ${nf(bodies[i].w, 1)}, ташаа ${nf(bodies[i].p, 1)} см`); avs.push(a);
      const gm = new T.Mesh(garmentGeo(i), gMat); gm.scale.z = EK; X.add(gm, xs(i), 0.06, -0.6); X.tag(gm, "Хувцас — таталтын зураг (улаан чанга, ногоон тохирсон, цэнхэр сул)"); gms.push(gm); gm.visible = worn; res.push(evalOne(i)); }
    rebuildD = false; dirty = true;
  }
  function draw() {
    const F0 = fab();
    scr.set((c, W, H) => {
      txt(c, `Хэмжээний хүрээний өмсгөлт · ${F0.n} · суурь ${pickK(SZ, P.bs, "48")} · ${P.asg === "base" ? "бүгд суурь хэмжээ" : "өөрийн хэмжээ"}`, 18, 34, { f: F(26), c: "#e2e8f0", mw: W - 36 });
      const L = [["#dc2626", "хэт чанга"], ["#f59e0b", "чөлөө бага / тачир"], ["#22c55e", "тохирсон"], ["#3b82f6", "сул"]]; L.forEach(([cl, n], i) => { const x = 18 + i * 250; c.fillStyle = cl; c.fillRect(x, 70, 26, 26); txt(c, n, x + 34, 83, { f: F(20, 600), c: "#cbd5e1", mw: 210 }); });
      const ok = res.filter((r) => r.ok).length; txt(c, worn ? `Тохирсон: ${ok}/${NA}` : "«Өмсгөх» — хувцсыг аватаруудад өмсгөнө", 18, 128, { f: F(22), c: worn ? (ok === NA ? "#86efac" : "#fca5a5") : "#94a3b8" });
    });
    res.forEach((r, i) => { const a = avs[i]; if (!a) return; lbls[i].pos = [xs(i), bodies[i].h * 0.97 * S + 0.25, -0.6]; lbls[i].set(worn ? `${SK[i]} → ${r.size}: ${r.ok ? "✓" : r.out.map((o, l) => (o.st === "ok" ? "" : `${LV[l]} ${o.st === "tight" ? "чанга" : o.st === "snug" ? "бага" : "сул"}`)).filter(Boolean).join(", ")}` : `Бие ${SK[i]}`); });
  }
  function wear() {
    worn = true; drop = 1; dropT = 0; X.step(2); X.clearRows(); X.plotClear(); for (const g of gms) g.visible = true;
    res.forEach((r, i) => { const mx = Math.max(...r.out.map((o) => o.eps)) * 100;
      X.row([`${SK[i]} → ${r.size}`, r.Bv.map((v) => nf(v, 0)).join("/"), r.G.map((v) => nf(v, 0)).join("/"), r.out.map((o) => nf(o.e, 1)).join(" / "), nf(mx, 1), r.ok ? "тохирсон" : r.out.map((o, l) => (o.st === "ok" ? "" : `${LV[l]}: ${o.st === "tight" ? "хэт чанга" : o.st === "snug" ? "чөлөө бага" : "сул"}`)).filter(Boolean).join(", ")]);
      r.out.forEach((o, l) => X.plot(l, +SK[i], +o.e.toFixed(2))); });
    const ok = res.filter((r) => r.ok).length, F0 = fab(); X.step(3);
    X.result(`<b>Хэмжээний хүрээний өмсгөлт:</b> ${NA} аватараас <b>${ok}</b> нь тохирсон (${esc(F0.n)}, зөвшөөрөх суналт ${nf(F0.mx * 100, 0)} %). ${P.asg === "base" ? "Бүгдэд суурь хэмжээг өмсгөсөн тул бага биед сул, том биед чанга — шатлал зайлшгүй. " : ""}${ok < NA ? "Тохироогүй түвшинд шатлалын алхам (Δ) ба чөлөөг засах, биеийн хэлбэрт тусгай хүснэгт (лийр, алим) эсвэл сунах материал сонгох." : "Шатлал, чөлөө бүх хэмжээнд зөв — үйлдвэрлэлийн загварыг батална."}`);
    dirty = true;
  }
  const I = {
    title: "Хувцасны загварын виртуал өмсгөлт: олон хэмжээний аватар, таталтын зураг",
    goal: "Нэг загварын (бариу даашинз) <b>шатласан хэмжээг</b> 44–52 хэмжээний <b>таван аватарт</b> өмсгөж, цээж, бүсэлхий, ташааны түвшин бүрт <b>чөлөө ба суналтыг</b> тооцон <b>таталтын зураг</b> (өнгөт контур)-аар харуулах; биеийн хэлбэр (стандарт, лийр, алим, тамирчин), шатлалын алхам, чөлөө, материалын сунах чадвар хэмжээний бүх хүрээнд тохирцод хэрхэн нөлөөлөхийг үйлдвэрлэлийн <b>тохирцын баталгаажуулалтаар</b> дүгнэх.",
    kit: ["Хэмжээ 44–52 аватар (биеийн хэлбэрийн хувилбартай)", "Шатласан эсгүүр (суурь хэмжээ + шатлалын дүрэм)", "Материалын суналтын өгөгдөл", "Тохирцын үнэлгээний хуудас"],
    theory: "<p><b>Чөлөө</b> e = G<sub>хувцас</sub> − B<sub>бие</sub>; e &lt; 0 бол даавуу сунана: ε = −e/G. Нэхмэлд ε ≤ 2 %, эластантай нэхмэлд ≤ 12 %, жерсид ≤ 35 % (тав тухтай, сургалтын). Нэхмэлд хөдөлгөөний чөлөө шаардлагатай (цээж 4–12, бүсэлхий 2–10, ташаа 3–12 см).</p>" +
      "<p><b>Шатлал:</b> G<sub>j</sub> = G<sub>суурь</sub> + e + Δ·(j − j<sub>суурь</sub>). Хувцасны шатлалын алхам Δ биеийн хэмжээний хүснэгтийн алхамтай (4 см) зөрвөл суурь хэмжээ тохирсон ч захын хэмжээнүүд чанга эсвэл сул болно — иймд тохирцыг хамгийн бага, суурь, хамгийн том хэмжээн дээр заавал шалгана.</p>" +
      "<p><b>Биеийн хэлбэр:</b> ижил цээжтэй ч ташаа (лийр) эсвэл бүсэлхий (алим) их бол нэг хүснэгт бүгдэд тохирохгүй; түвшин бүрийн таталтын зураг хаана засахыг заана. Хүснэгт, утгууд сургалтын.</p>",
    safety: "Бодит өмсгөлтөд загвар өмсөгчийн зөвшөөрөл, хувийн орон зай; тээглүүр, зүүг хувцаснаас бүрэн авч өмсгөнө.",
    steps: ["Материал, биеийн хэлбэрийг сонгоно", "Суурь хэмжээ, чөлөө, шатлалын алхмыг тохируулна", "Хувцсыг аватаруудад өмсгөнө", "Таталтын зургаар түвшин бүрийг үнэлж дүгнэнэ"],
    params: [
      { k: "fab", n: "Материал", opts: Object.keys(FAB).map((k) => [k, FAB[k].n]), v: "wov" },
      { k: "shape", n: "Биеийн хэлбэр", opts: Object.keys(SH).map((k) => [k, SH[k][0]]), v: "std" },
      { k: "asg", n: "Өмсгөх хэмжээ", opts: [["own", "Өөрийн хэмжээ (шатласан)"], ["base", "Бүгдэд суурь хэмжээ"]], v: "own" },
      { k: "bs", n: "Суурь хэмжээ", opts: SK.map((k) => [k, k]), v: "48" },
      { k: "eb", n: "Чөлөө: цээж", u: "см", min: -8, max: 14, step: 1, v: 6 },
      { k: "ew", n: "Чөлөө: бүсэлхий", u: "см", min: -8, max: 14, step: 1, v: 4 },
      { k: "eh", n: "Чөлөө: ташаа", u: "см", min: -8, max: 14, step: 1, v: 5 },
      { k: "gb", n: "Шатлал: цээж", u: "см", min: 2, max: 6, step: 0.5, v: 4 },
      { k: "gw", n: "Шатлал: бүсэлхий", u: "см", min: 2, max: 6, step: 0.5, v: 4 },
      { k: "gh", n: "Шатлал: ташаа", u: "см", min: 2, max: 6, step: 0.5, v: 4 },
    ],
    actions: [{ k: "wear", n: "Өмсгөх", pri: true, icon: "play" }, { k: "off", n: "Тайлах", icon: "reset" }, { k: "new", n: "Шинэ аватарууд", icon: "shuffle" }],
    chart: { x: "Биеийн хэмжээ", y: "Чөлөө, см", type: "both", series: [{ n: "Цээж", c: "#2563eb" }, { n: "Бүсэлхий", c: "#16a34a" }, { n: "Ташаа", c: "#db2777" }], lines: [{ y: 0, n: "Биеийн тойрог", c: "#dc2626" }] },
    cols: ["Бие → хэмжээ", "Бие Ц/Б/Т, см", "Хувцас Ц/Б/Т, см", "Чөлөө Ц / Б / Т, см", "Их суналт, %", "Дүгнэлт"],
    view: { pos: [0, 4.2, 13.8], target: [0, 2.6, -0.6] },
    reset() { seed = newSeed(); worn = false; drop = 0; X.clearRows(); X.result(null); X.plotClear(); rebuild(); },
    onParam() { const w = worn; rebuild(); X.step(1); if (w) wear(); else dirty = true; },
    onAction(k) {
      if (k === "wear") wear();
      else if (k === "off") { worn = false; for (const g of gms) g.visible = false; X.result(null); dirty = true; }
      else if (k === "new") { seed = newSeed(); const w = worn; rebuild(); if (w) wear(); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (drop > 0) { dropT += dt; drop = Math.max(0, 1 - dropT / 1.2); const e = drop * drop; gms.forEach((g, i) => { g.position.y = 0.06 + e * 3; g.scale.set(1 + e * 0.15, 1, EK * (1 + e * 0.15)); }); }
      if (dirty && g10(dt)) { dirty = false; draw(); }
    },
    read() { const ok = res.filter((r) => r.ok).length; return [["Тохирсон", worn ? `${ok}/${NA}` : "—"], ["Материал", fab().n]]; },
    busy: () => drop > 0,
    snap: () => ({ seed, w: worn ? 1 : 0 }),
    load(s) { if (!s) return; const ns = seedOf(s.seed, seed); if (ns !== seed) { seed = ns; rebuild(); } if (s.w && !worn) wear(); else if (!s.w && worn) { worn = false; for (const g of gms) g.visible = false; dirty = true; } },
    dispose() { for (const g of gms) g.geometry.dispose(); B.free(); },
  };
  return I;
};

/* ======================= line — оёдлын цехийн зохион байгуулалтын систем: PBS, UPS (өлгүүрт), модуль (TSS); Литтлийн хууль, ур чадварын матриц ======================= */
M.line = (X) => {
  const P = X.p, B = bag(), g10 = gate(10), NMX = 24, NH = 40, SH = 480, DT = 0.1, NR = SH / 2 + 1, HB = 1.0, HU = 0.02, TU = 0.6, QU = 8, HT = 0.02, CV = 0.12, LV = [0, 0.65, 0.88, 1.0];
  const SYS = { pbs: { n: "Багцын дэвшилтэт систем (PBS)", s: "PBS", c: "#2563eb" }, ups: { n: "Нэгж үйлдвэрлэл, өлгүүрт (UPS)", s: "UPS", c: "#16a34a" }, tss: { n: "Модуль, баг — Toyota (TSS)", s: "TSS", c: "#d97706" } };
  const EV = { none: "Тасалдалгүй", abs: "1 ажилтан тасалсан (бүтэн ээлж)", brk: "Машин эвдэрсэн (90–150 мин)" };
  const sys = () => pickK(SYS, P.sys, "pbs"), evk = () => pickK(EV, P.ev, "none"), pr = () => PROD[pickK(PROD, P.pr, "tee")];
  const nOp = () => clamp(fin(+P.nop, 12) | 0, 6, NMX), bsz = () => clamp(fin(+P.bs, 20) | 0, 1, 50), smv = () => pr().ops.reduce((s, o) => s + o[4], 0);
  let seed = 1, SK = null, REC = null, anim = null, nRun = 0, runs = [], seenSk = false, seenBs = false, BSC = null, dirty = true;

  // ур чадварын матриц N×N (ажилтан × ажлын байр): 3 — мастер, 2 — бие даасан, 1 — суралцагч, 0 — сураагүй; ind — хувь хүний хурд; multi — олон ур чадвартай
  function mkSkill() {
    const N = nOp(), r = rng(seed ^ 0x5bd1e995), ms = clamp(fin(+P.ms, 25), 0, 100) / 100, L = [], ind = [], multi = [];
    for (let j = 0; j < N; j++) { ind.push(clamp(1 + 0.07 * r.g(), 0.85, 1.15)); multi.push(r() < ms); }
    for (let j = 0; j < N; j++) { const row = new Uint8Array(N); for (let s = 0; s < N; s++) { const d = Math.abs(s - j), u = r(); row[s] = d === 0 ? (u < 0.8 ? 3 : 2) : d <= 2 ? (multi[j] ? 2 : u < 0.5 ? 1 : 0) : multi[j] && d <= 4 && u < 0.5 ? 1 : 0; } L.push(row); }
    SK = { N, L, ind, multi, nm: multi.filter(Boolean).length };
  }
  const pf = (j, s) => LV[SK.L[j][s]] * SK.ind[j];
  function rec(N) { const W = new Float32Array(NR), O = new Float32Array(NR), Q = new Float32Array(NR * N); return { N, W, O, Q, put(i, wip, out, q, h) { W[i] = wip; O[i] = out; for (let s = 0; s < N; s++) Q[i * N + s] = (s || !h ? q[s] : 0) + (h ? h[s] : 0); } }; }
  // PBS / UPS: байр бүр ажлын агуулга SMV/N (ажлын хуваарь өгөгдсөн), PBS — багцаар (B ш + бариул HB), UPS — ширхгээр өлгүүрт (HU, дамжуулга TU, дараалал ≤ QU,
  // компьютер чиглүүлэлт ажлын ~30 %-ийг ур чадвартай хөрш станц руу шилжүүлж байрны хүчин чадлыг дунджид ойртуулна)
  function simLine(o) {
    const N = o.N, w = o.S / N, r = rng(o.sd), ups = o.sys === "ups", Bz = ups ? 1 : o.B, ab = N >> 1, cap = new Float64Array(N), hand = ups ? HU : HB;
    let cm = 0; for (let s = 0; s < N; s++) { cap[s] = pf(s, s); cm += cap[s] / N; } if (ups) for (let s = 0; s < N; s++) cap[s] = 0.7 * cap[s] + 0.3 * cm;
    let cov = 0; if (o.ev === "abs") { for (const s of [ab - 1, ab + 1, ab - 2, ab + 2]) if (s >= 0 && s < N) cov = Math.max(cov, pf(s, ab)); cov = ups ? 0.3 * cm + 0.42 * cov : 0.5 * cov; }
    const q = new Float64Array(N), rem = new Float64Array(N), hold = new Float64Array(N), tr = [], R = rec(N), n = Math.round(SH / DT);
    for (let s = 1; s < N; s++) q[s] = ups ? 4 : 2 * Bz;
    let out = 0, hw = 0, sw = 0, wInt = 0;
    for (let k = 0; k <= n; k++) {
      const t = k * DT; while (tr.length && tr[0][0] <= t) q[tr.shift()[1]]++;
      for (let s = N - 1; s >= 0; s--) {
        let c = cap[s]; if (s === ab && o.ev === "abs") c = cov; if (s === ab && o.ev === "brk" && t >= 90 && t < 150) c = ups ? 0.5 * c : 0;
        if (hold[s] > 0) { rem[s] -= DT * c; if (rem[s] > 1e-9) continue; if (s === N - 1) out += hold[s]; else if (ups) tr.push([t + TU, s + 1]); else q[s + 1] += hold[s]; hold[s] = 0; }
        if (c <= 0 || (s > 0 && q[s] < Bz - 1e-9) || (ups && s < N - 1 && q[s + 1] >= QU)) continue;
        if (s > 0) q[s] -= Bz; hold[s] = Bz; rem[s] = Bz * w * Math.max(0.5, 1 + CV * r.g() / Math.sqrt(Bz)) + hand; sw += Bz * w; hw += hand;
      }
      let wip = tr.length; for (let s = 0; s < N; s++) wip += (s ? q[s] : 0) + hold[s]; wInt += wip * DT;
      if (k % 20 === 0) R.put(k / 20, wip, out, q, hold);
    }
    const TH = out / SH; return { out, TH, wip: wInt / ((n + 1) * DT), ct: TH > 0 ? wInt / SH / TH : 1e4, hand: hw / Math.max(1e-9, hw + sw) * 100, R };
  }
  // TSS: ≤ 8 ажилтантай модуль бүр бүтэн бүтээгдэхүүн хийнэ; ажилтан өөрийн байр (55 %) ба хөрш байрууд (45 %)-д bump-back дүрмээр шилжинэ; WIP ≈ ажилтны тоо
  function simTSS(o) {
    const N = o.N, r = rng(o.sd), ab = N >> 1, R = rec(N), nm = Math.ceil(N / 8), mods = [], q0 = new Float64Array(N), n = Math.round(SH / DT);
    for (let k = 0; k < nm; k++) { const a = Math.floor(k * N / nm), b = Math.floor((k + 1) * N / nm); let rate = 0, c = 0;
      for (let j = a; j < b; j++) { if (o.ev === "abs" && j === ab) continue; const own = pf(j, j); let nb = 0, z = 0; for (const s of [j - 1, j + 1]) if (s >= a && s < b) { z++; nb += SK.L[j][s] ? pf(j, s) : 0.4 * own; } rate += 0.55 * own + 0.45 * (z ? nb / z : own); c++; }
      if (o.ev === "abs" && ab >= a && ab < b && ![ab - 1, ab + 1].some((s) => s >= a && s < b && SK.L[s][ab] >= 2)) rate *= 0.93;
      mods.push({ a, b, n: c, rate: rate * 0.96, acc: 0, need: 0 }); }
    const need = (m) => o.S * Math.max(0.6, 1 + CV * r.g() / Math.sqrt(Math.max(1, m.n))) + HT * m.n, wip0 = mods.reduce((s, m) => s + m.n, 0);
    for (const m of mods) m.need = need(m);
    for (let s = 0; s < N; s++) q0[s] = o.ev === "abs" && s === ab ? 0 : 1;
    let out = 0, hw = 0, sw = 0;
    for (let k = 0; k <= n; k++) { const t = k * DT;
      for (const m of mods) { m.acc += m.rate * DT * (o.ev === "brk" && ab >= m.a && ab < m.b && t >= 90 && t < 150 ? 0.55 : 1); if (m.acc >= m.need) { m.acc -= m.need; out++; sw += o.S; hw += HT * m.n; m.need = need(m); } }
      if (k % 20 === 0) R.put(k / 20, wip0, out, q0, null); }
    const TH = out / SH; return { out, TH, wip: wip0, ct: TH > 0 ? wip0 / TH : 1e4, hand: hw / Math.max(1e-9, hw + sw) * 100, R };
  }
  const simulate = (o) => (o.sys === "tss" ? simTSS(o) : simLine(o));
  const cfgO = () => ({ sys: sys(), N: SK.N, S: smv(), B: bsz(), ev: evk(), sd: (seed ^ Math.imul(nRun + 1, 2654435761)) >>> 0 });
  const keyO = (o) => `${seed}|${nRun}|${o.sys}|${o.N}|${o.B}|${P.ms}|${o.ev}|${o.S.toFixed(3)}`;
  function sweep() {
    const k = `${seed}|${SK.N}|${P.ms}|${P.pr}`; if (BSC && BSC.k === k) return BSC; const ct = [], pe = [];
    for (const b of [1, 2, 3, 5, 8, 12, 16, 20, 30, 40, 50]) { const S = simLine({ sys: "pbs", N: SK.N, S: smv(), B: b, ev: "none", sd: seed }); ct.push([b, +(S.ct / 60).toFixed(2)]); pe.push([b, +(S.out * smv() / (SK.N * SH) * 10).toFixed(2)]); }
    return (BSC = { k, ct, pe });
  }

  /* ---- 3D: оёдлын цех (ширээ, машин, ажилтан — InstancedMesh), PBS багцын овоо, UPS өлгүүрийн замнал, TSS U хэлбэрийн модуль, KPI самбар ---- */
  X.add(X.rbox(16, 0.03, 6.6, 0.02, "#e2e8f0", { r: 0.8 }), 0, 0, 0.1);
  const tbl = imesh(X, B(new T.BoxGeometry(0.78, 0.06, 0.5).translate(0, 0.62, 0)), B(new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 })), NMX);
  const leg = imesh(X, B(new T.BoxGeometry(0.06, 0.6, 0.42).translate(0, 0.3, 0)), B(mtl(X, "#64748b", { m: 0.5 })), NMX);
  const hd = imesh(X, B(new T.BoxGeometry(0.46, 0.26, 0.16).translate(0, 0.78, -0.05)), B(new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 })), NMX);
  const opr = imesh(X, B(new T.CylinderGeometry(0.11, 0.14, 0.62, 10).translate(0, 0.62, 0.42)), B(new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 })), NMX);
  const hed = imesh(X, B(new T.SphereGeometry(0.1, 10, 8).translate(0, 1.04, 0.42)), B(mtl(X, "#d6b49a", { r: 0.7 })), NMX);
  const pile = imesh(X, B(new T.BoxGeometry(0.34, 1, 0.26).translate(0, 0.5, 0)), B(mtl(X, "#ffffff", { r: 0.8 })), NMX);
  const pc = imesh(X, B(new T.BoxGeometry(0.22, 0.04, 0.2).translate(0, 0.67, 0.1)), B(mtl(X, "#f97316", { r: 0.8 })), NMX);
  const hang = imesh(X, B(new T.BoxGeometry(0.22, 0.3, 0.04).translate(0, -0.3, 0)), B(mtl(X, "#f97316", { r: 0.8 })), NH);
  const rail = pline(X, 6, "#334155"); [[-6.3, -0.35], [5.4, -0.35], [5.4, 0.95], [-6.3, 0.95], [-6.3, -0.35]].forEach(([x, z], i) => { rail.a[i * 3] = x; rail.a[i * 3 + 1] = 1.95; rail.a[i * 3 + 2] = z; }); rail.upd(5);
  X.tag(tbl, "Ажлын байр (ажлын хуваарь: SMV/N)"); X.tag(pile, "PBS: ажлын байрны өмнөх багцууд (WIP)"); X.tag(opr, "Оёдолчин: саарал — ажилгүй хүлээж байна"); X.tag(hang, "UPS: өлгүүр (1 ширхэг)");
  const { g: sg, scr } = stand(X, 4.6, 1.9, 2.2, { px: 1024 }); X.add(sg, 0, 0, -3.1);
  const ov = X.overlay({ title: "Ур чадварын матриц (ажилтан × ажлын байр)", w: 320, h: 330, hidden: true });
  const cOp = X.col("#334155"), cIdle = X.col("#94a3b8"), cRed = X.col("#ef4444"), cPb = X.col("#d4a373"), cSy = { pbs: X.col("#2563eb"), ups: X.col("#16a34a"), tss: X.col("#d97706") }, LCOL = ["#1e293b", "#f59e0b", "#38bdf8", "#22c55e"];
  const IMS = [tbl, leg, hd, opr, hed, pile, pc], SP = [0, 0, 0, 0];
  // байрлал → SP = [x, z, ry, зогсож ажиллах эсэх] (буферийг дахин ашиглана)
  const sp4 = (x, z, ry, up) => { SP[0] = x; SP[1] = z; SP[2] = ry; SP[3] = up; return SP; };
  function spos(s, N, sy) {
    if (sy === "tss") { const nm = Math.ceil(N / 8), k = Math.min(nm - 1, Math.floor(s * nm / N)), a = Math.floor(k * N / nm), m = Math.floor((k + 1) * N / nm) - a, cx = (k - (nm - 1) / 2) * 4.4, u = (s - a + 0.5) / m * 7;
      return u < 2.4 ? sp4(cx - 1.3, 1.0 - u, Math.PI / 2, 1) : u < 4.6 ? sp4(cx - 1.1 + (u - 2.4), -1.6, 0, 1) : sp4(cx + 1.3, -1.4 + (u - 4.6), -Math.PI / 2, 1); }
    const h = Math.ceil(N / 2), r = s < h ? 0 : 1, k = r ? N - 1 - s : s; return sp4(-5.7 + k * 0.95, r ? 1.55 : -1.15, r ? Math.PI : 0, 0);
  }
  function layout(i) {
    const N = SK.N, sy = REC ? REC.o.sys : sys(), ev = REC ? REC.o.ev : "none", R = REC ? REC.S.R : null, Bz = REC ? REC.o.B : bsz(), ab = N >> 1, t = anim ? anim.t : 0;
    for (let s = 0; s < NMX; s++) {
      if (s >= N) { for (const m of IMS) hide(m, s); continue; }
      const [x, z, ry, up] = spos(s, N, sy), sy1 = up ? 1.42 : 1, q = R ? R.Q[i * N + s] : sy === "pbs" ? (s ? 2 * Bz : Bz) : 1;
      put(tbl, s, x, 0, z, 1, sy1, 1, 0, ry, 0); put(leg, s, x, 0, z, 1, sy1, 1, 0, ry, 0); put(hd, s, x, 0.62 * (sy1 - 1), z, 1, 1, 1, 0, ry, 0);
      if (ev === "abs" && s === ab) { hide(opr, s); hide(hed, s); } else { put(opr, s, x, up ? 0.22 : 0, z, 1, up ? 1.3 : 1, 1, 0, ry, 0); put(hed, s, x, up ? 0.42 : 0, z, 1, 1, 1, 0, ry, 0); }
      hd.setColorAt(s, ev === "brk" && s === ab && t >= 90 && t < 150 ? cRed : cSy[sy]); opr.setColorAt(s, R && q < 0.5 ? cIdle : cOp);
      if (sy === "pbs" && s > 0) { const c = Math.cos(ry), sn = Math.sin(ry); put(pile, s, x - 0.5 * c + 0.1 * sn, 0.02, z + 0.5 * sn + 0.1 * c, 1, clamp(q / Math.max(1, Bz) * 0.12, 0.02, 2.4), 1, 0, ry, 0); pile.setColorAt(s, cPb); } else hide(pile, s);
      if (sy === "tss" && q > 0.5) put(pc, s, x, 0.62 * (sy1 - 1), z, 1, 1, 1, 0, ry, 0); else hide(pc, s);
    }
    for (const m of IMS) imUpd(m);
    rail.ln.visible = hang.visible = sy === "ups";
  }
  const CUR = [["W", 1, "#38bdf8"], ["O", 0.1, "#f97316"]];
  function draw(i) {
    const S = REC ? REC.S : null, o = REC ? REC.o : cfgO(), tt = anim ? anim.t : S ? SH : 0, k = Math.min(NR - 1, i ?? NR - 1);
    scr.set((c, W, H) => {
      txt(c, `${SYS[o.sys].n} · ${pr().n} · ${o.N} ажилтан${o.sys === "pbs" ? ` · багц ${o.B} ш` : ""}`, 18, 28, { f: F(23), c: "#e2e8f0", mw: W - 36 });
      const out = S ? S.R.O[k] : 0, wip = S ? S.R.W[k] : 0, th = S && tt > 0 ? out / tt * 60 : 0;
      kv(c, [["Хугацаа", `${nf(tt, 0)} / ${SH} мин`], ["Гарц", S ? `${grp(out)} ш (${nf(th, 1)} ш/цаг)` : "—"], ["WIP одоо", S ? `${grp(wip)} ш` : "—"], ["Тасалдал", EV[o.ev].split(" (")[0]]], 18, 72, 420, 34, { fs: 18, fv: 20 });
      kv(c, [["ΣSMV", `${nf(o.S, 2)} мин`], ["Литтл CT = WIP/TH", S && !anim ? `${nf(S.ct, 0)} мин` : "—"], ["Бариулын алдагдал", S && !anim ? `${nf(S.hand, 1)} %` : "—"], ["Олон ур чадвартай", `${SK.nm}/${SK.N}`]], 470, 72, 520, 34, { fs: 18, fv: 20 });
      if (S) { const x0 = 18, y0 = 222, w = W - 36, h = H - 240; let mw = 1; for (let j = 0; j < NR; j++) mw = Math.max(mw, S.R.W[j], S.R.O[j] / 10); mw *= 1.1;
        c.fillStyle = "#0f172a"; c.fillRect(x0, y0, w, h); c.lineWidth = 3;
        for (const [A, f, col] of CUR) { c.strokeStyle = col; c.beginPath(); for (let j = 0; j <= k; j++) { const px = x0 + w * j / (NR - 1), py = y0 + h - h * S.R[A][j] * f / mw; j ? c.lineTo(px, py) : c.moveTo(px, py); } c.stroke(); }
        txt(c, "WIP (цэнхэр) · гарц ÷ 10 (улбар)", x0 + 8, y0 + 16, { f: F(17, 600), c: "#94a3b8" }); txt(c, `${SH} мин`, x0 + w - 8, y0 + h - 16, { a: "right", f: F(17, 600), c: "#94a3b8" }); }
      else txt(c, "«Ээлж гүйлгэх» → WIP ба гарцын муруй", W / 2, H - 80, { a: "center", f: F(20, 600), c: "#94a3b8" });
    });
  }
  function drawSkill() {
    const g = ov.ctx, W = ov.W, H = ov.H, N = SK.N, cs = Math.min(17, (W - 40) / N, (H - 110) / N), x0 = 34, y0 = 26;
    g.fillStyle = "#0b1220"; g.fillRect(0, 0, W, H); txt(g, "байр →", x0, 12, { f: F(16, 700), c: "#94a3b8" });
    for (let j = 0; j < N; j++) { if (j % 3 === 0) txt(g, String(j + 1), 4, y0 + (j + 0.5) * cs, { f: F(16, 700), c: SK.multi[j] ? "#facc15" : "#94a3b8" });
      for (let s = 0; s < N; s++) { g.fillStyle = LCOL[SK.L[j][s]]; g.fillRect(x0 + s * cs + 1, y0 + j * cs + 1, cs - 2, cs - 2); } }
    const yl = y0 + N * cs + 22; [["3 мастер 100 %", 3], ["2 бие даасан 88 %", 2], ["1 суралцагч 65 %", 1], ["0 сураагүй", 0]].forEach(([s, l], i) => { const x = 8 + (i % 2) * 156, y = yl + Math.floor(i / 2) * 22; g.fillStyle = LCOL[l]; g.fillRect(x, y - 7, 14, 14); txt(g, s, x + 20, y, { f: F(16, 600), c: "#e2e8f0", mw: 130 }); });
    txt(g, `Шар дугаар — олон ур чадвартай (${SK.nm}/${N})`, 8, Math.min(H - 10, yl + 50), { f: F(16, 600), c: "#facc15", mw: W - 16 });
  }
  function setChart() {
    X.bars(null);
    if (P.cv === "bs") { const sw = sweep(); seenBs = true; X.chartCfg({ x: "PBS багцын хэмжээ B, ш", y: "CT, ц · гүйцэтгэл ÷ 10, %", type: "both", xr: [0, 50], yr: null, series: [{ n: "Дамжих хугацаа CT = WIP/TH, ц", c: "#2563eb" }, { n: "Гүйцэтгэл ÷ 10, %", c: "#16a34a" }], lines: [] }); X.plotSet(0, sw.ct); X.plotSet(1, sw.pe); return; }
    if (P.cv === "cmp") { X.chartCfg({ x: "Ажиллуулалт", y: "Гарц, ш/ээлж", type: "line", series: [], lines: [] }); X.bars(runs.map((r) => [`${SYS[r.s].s}${r.s === "pbs" ? " " + r.b : ""}${r.e !== "none" ? "*" : ""}`, r.o, SYS[r.s].c])); return; }
    X.chartCfg({ x: "Ээлжийн хугацаа, мин", y: "ш", type: "line", xr: [0, SH], yr: null, series: [{ n: "WIP, ш", c: "#2563eb" }, { n: "Гарц (хуримтлагдсан), ш", c: "#f97316" }], lines: [] });
    const S = REC && !anim ? REC.S : null, a = [], b = []; if (S) for (let j = 0; j < NR; j += 2) { a.push([j * 2, S.R.W[j]]); b.push([j * 2, S.R.O[j]]); } X.plotSet(0, a); X.plotSet(1, b);
  }
  function finish() {
    anim = null; const o = REC.o, S = REC.S, base = o.ev === "none" ? S : simulate(Object.assign({}, o, { ev: "none" })), att = o.N - (o.ev === "abs" ? 1 : 0);
    const perf = S.out * o.S / (att * SH) * 100, loss = base.out > 0 ? (1 - S.out / base.out) * 100 : 0;
    runs.push({ s: o.sys, b: o.sys === "pbs" ? o.B : 1, n: o.N, e: o.ev, o: S.out, p: +perf.toFixed(1), c: +(S.ct / 60).toFixed(2) }); if (runs.length > 8) runs.shift();
    X.row([SYS[o.sys].s, o.sys === "pbs" ? String(o.B) : "1", String(o.N), EV[o.ev].split(" (")[0], S.out, +nf(perf, 1), +nf(S.wip, 0), +nf(S.ct / 60, 2), +nf(S.hand, 1)]);
    const sy = new Set(runs.map((r) => r.s)), pb = new Set(runs.filter((r) => r.s === "pbs").map((r) => r.b)), ev2 = new Set(runs.filter((r) => r.e !== "none").map((r) => r.s));
    const it = [[sy.size === 3, 25, "PBS, UPS, TSS гурвыг бүгдийг туршсан"], [pb.size >= 2, 20, "PBS-д багцын хэмжээг (≥ 2 өөр) харьцуулсан"], [ev2.size >= 2, 20, "Тасалдлын нөлөөг ≥ 2 системд туршсан"], [seenSk, 15, "Ур чадварын матрицыг шинжилсэн"], [seenBs, 10, "Багцын хэмжээ ↔ CT муруйг үзсэн"], [perf >= 75, 10, `Сүүлийн ажиллуулалтын гүйцэтгэл ≥ 75 % (${nf(perf, 1)} %)`]];
    let sum = 0; const li = it.map(([ok, p, t]) => { if (ok) sum += p; return `<li>${ok ? "✔" : "✘"} ${t} (${ok ? p : 0}/${p})</li>`; }).join("");
    const best = {}; for (const r of runs) if (r.e === "none" && (!best[r.s] || r.c < best[r.s].c)) best[r.s] = r;
    X.result(`<b>Оноо: ${sum}/100</b><ul>${li}</ul><p><b>${SYS[o.sys].n}:</b> гарц ${S.out} ш/ээлж (TH ${nf(S.TH * 60, 1)} ш/цаг), гүйцэтгэл ${nf(perf, 1)} %, дундаж WIP ${nf(S.wip, 0)} ш → <b>Литтлийн хууль</b> CT = WIP/TH = ${nf(S.ct, 0)} мин (${nf(S.ct / 60, 2)} ц). Бариулын алдагдал ${nf(S.hand, 1)} %.${o.ev !== "none" ? ` Тасалдлын нөлөө: гарц ${nf(loss, 1)} % буурсан (тасалдалгүй ${base.out} ш).` : ""} Загвар солиход хуучин WIP дуусах хугацаа ≈ CT.${Object.keys(best).length > 1 ? ` CT (тасалдалгүй): ${Object.values(best).map((r) => `${SYS[r.s].s} ${nf(r.c, 2)} ц`).join(", ")}.` : ""}</p>`);
    if (o.sys === "pbs") X.step(1); if (sy.size === 3) X.step(2); if (o.sys === "tss") X.step(3); if (o.ev !== "none") X.step(4); setChart(); draw(); layout(NR - 1);
  }
  const reset0 = () => { anim = null; REC = null; BSC = null; dirty = true; };
  const I = {
    title: "Оёдлын цехийн зохион байгуулалт: багцын (PBS), өлгүүрийн (UPS), модуль (TSS) систем, WIP ба дамжих хугацаа",
    goal: "Нэг бүтээгдэхүүнийг ижил ажилтнаар <b>багцын дэвшилтэт систем (PBS)</b>, <b>нэгж үйлдвэрлэлийн өлгүүрт систем (UPS)</b>, <b>модуль/баг (Toyota Sewing System)</b>-ээр 8 цагийн ээлжид ажиллуулж гарц, <b>гүйцэтгэлийн %</b>, <b>WIP</b>, <b>дамжих хугацаа (Литтлийн хууль)</b>, бариулын алдагдлыг харьцуулах; <b>багцын хэмжээ</b>, <b>ур чадварын матриц</b> ба <b>олон ур чадвартай ажилтны</b> хувь, тасалдал (ажилтан тасалсан, машин эвдэрсэн)-ын нөлөөг үнэлэх.",
    kit: ["Үйлдлийн задаргаа ба SMV (GSD, сургалтын утга)", "Ур чадварын матриц (ажилтан × ажлын байр, 0–3 түвшин)", "PBS: багцын тасалбар (bundle ticket), тэргэнцэр", "UPS: өлгүүрт конвейер, станцын терминал", "TSS: зогсож ажиллах машинууд, U хэлбэрийн эс", "WIP тоолох хуудас, цаг хэмжигч"],
    theory: "<p><b>PBS:</b> B ширхэгтэй багц ажлын байраас байранд шилжинэ; байр бүрийн өмнө ~2 багцын буфер, багц задлах/тасалбар/боох бариул h ≈ 1.0 мин/багц → ширхэгт h/B. Буфер тасалдлыг шингээх ч WIP ≈ 2B·(N − 1) их, дамжих хугацаа олон цаг. <b>UPS:</b> ширхэг бүр өлгүүрээр (ачих/буулгах 0.02 мин, дамжуулга 0.6 мин) станцад ирнэ, дараалал ≤ 8; WIP цөөн, компьютер чиглүүлэлт ажлын ~30 %-ийг ур чадвартай хөрш станц руу шилжүүлж тэнцвэржүүлнэ, хөрөнгө оруулалт их. <b>TSS:</b> 6–8 олон ур чадвартай, зогсож ажилладаг баг U эсэд bump-back (baton touch) дүрмээр ажлыг дамжуулж нэг ширхэгийн урсгалаар бүтэн бүтээгдэхүүн хийнэ; WIP ≈ ажилтны тоо, тэнцвэр автоматаар.</p>" +
      "<p><b>Литтлийн хууль:</b> L = λ·W → дамжих хугацаа CT = WIP / TH. <b>Гүйцэтгэл</b> = гарц·ΣSMV / (ирсэн ажилтан·480) · 100 %. Ур чадварын түвшний гүйцэтгэл: мастер 100 %, бие даасан 88 %, суралцагч 65 % (× хувь хүний хурд); ажлын хуваарь өгөгдсөн — ажлын агуулга байр бүрд ΣSMV/N. PBS ба UPS-ийн гарцыг хамгийн удаан байр, TSS-ийнхийг багийн нийт гүйцэтгэл тодорхойлно.</p>" +
      "<p><b>Тасалдал:</b> ажилтан тасалбал PBS-д хөрш олон ур чадвартай ажилтан цагийнхаа хагасаар орлоно (буфер дуусах хүртэл гарц хэвээр), UPS чиглүүлэлт ажлыг хөрш станцуудад тарааж (~30 % дундаж + 42 % хөрш), TSS баг өөрөө дахин тэнцвэржинэ. Загвар солиход хуучин WIP-ийг дуусгах хугацаа ≈ CT. (тоон утгууд — сургалтын)</p>",
    safety: "WIP-ийн багц, тэргэнцрээр гарц, дамжуулах замыг хаахгүй; өлгүүрт конвейерийн хавчих цэг, зогсоох товчийг мэдэж ажилла; зогсож ажиллахад зөөлөн дэвсгэр, хөлийн амралт; гэрэлтүүлэг ≥ 750 лк, зүүний хамгаалалт.",
    steps: ["Бүтээгдэхүүн, ажилтны тоо, ур чадварын матрицыг судал", "PBS-ийг багцын хэмжээгээр ажиллуулж WIP, CT-г Литтлийн хуулиар тооцоол", "Ижил нөхцөлд UPS ба TSS-ийг ажиллуулж харьцуул", "Олон ур чадвартай ажилтны хувийг өөрчилж TSS-ийн гүйцэтгэлийг ажигла", "Тасалдал оруулж системүүдийн тогтвортой байдлыг дүгнэ"],
    params: [
      { k: "pr", n: "Бүтээгдэхүүн", opts: Object.keys(PROD).map((k) => [k, PROD[k].n]), v: "tee" },
      { k: "sys", n: "Зохион байгуулалтын систем", opts: Object.entries(SYS).map(([k, v]) => [k, v.n]), v: "pbs" },
      { k: "nop", n: "Ажилтны тоо", u: "хүн", min: 6, max: NMX, step: 1, v: 12 },
      { k: "bs", n: "Багцын хэмжээ (PBS)", u: "ш", min: 1, max: 50, step: 1, v: 20 },
      { k: "ms", n: "Олон ур чадвартай ажилтан", u: "%", min: 0, max: 100, step: 5, v: 25 },
      { k: "ev", n: "Тасалдал", opts: Object.entries(EV), v: "none" },
      { k: "cv", n: "График", opts: [["wip", "WIP ба гарц (ээлж)"], ["bs", "Багцын хэмжээ ↔ CT (Литтл)"], ["cmp", "Системүүдийн харьцуулалт"]], v: "wip" },
    ],
    actions: [{ k: "run", n: "Ээлж гүйлгэх (8 цаг)", pri: true, icon: "play" }, { k: "skill", n: "Ур чадварын матриц", icon: "eye" }, { k: "fin", n: "Ээлжийг шууд дуусгах", icon: "check" }],
    chart: { x: "мин", y: "ш", type: "line", series: [{ n: "WIP" }] },
    cols: ["Систем", "Багц", "Ажилтан", "Тасалдал", "Гарц, ш", "Гүйцэтгэл, %", "WIP, ш", "CT, ц", "Бариул, %"],
    view: { pos: [0, 7.6, 9.8], target: [0, 0.6, -0.4] },
    reset() { seed = newSeed(); nRun = 0; runs = []; seenSk = false; seenBs = false; reset0(); mkSkill(); X.clearRows(); X.result(null); ov.show(false); setChart(); },
    onParam(k) {
      if (k === "cv") { setChart(); return; }
      if (k === "nop" || k === "ms") { mkSkill(); if (!ov.el.hidden) drawSkill(); } reset0(); setChart(); if (k === "ms") X.step(3); else X.step(0);
    },
    onAction(k) {
      if (k === "skill") { seenSk = true; drawSkill(); ov.show(true); X.step(0); return; }
      if (k === "fin") { if (anim) anim.t = SH; return; }
      if (k === "run") { if (anim) return; nRun++; const o = cfgO(); REC = { o, S: simulate(o), key: keyO(o) }; anim = { t: 0, i: -1 }; dirty = true; setChart(); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (anim) { anim.t = Math.min(SH, anim.t + dt * 60); const i = Math.min(NR - 1, Math.floor(anim.t / 2)); if (i !== anim.i && g10(dt)) { anim.i = i; layout(i); draw(i); } if (anim.t >= SH) finish(); }
      else if (dirty) { dirty = false; layout(NR - 1); draw(); }
      if (hang.visible) { const ph = (performance.now() / 1000) * 0.05 % 1, Lx = 11.7, Lz = 1.3, per = 2 * (Lx + Lz);
        for (let h = 0; h < NH; h++) { let d = ((h / NH + ph) % 1) * per, x, z; if (d < Lx) { x = -6.3 + d; z = -0.35; } else if ((d -= Lx) < Lz) { x = 5.4; z = -0.35 + d; } else if ((d -= Lz) < Lx) { x = 5.4 - d; z = 0.95; } else { x = -6.3; z = 0.95 - (d - Lx); } put(hang, h, x, 1.95, z); }
        imUpd(hang); }
    },
    read() { if (!SK) return []; const o = cfgO(); return [["ΣSMV", nf(o.S, 2), "мин"], ["Ажлын агуулга / байр", nf(o.S / o.N, 3), "мин"], ["Олон ур чадвартай", `${SK.nm}/${SK.N}`], ["PBS эхний WIP ≈ 2B(N−1)", grp(2 * o.B * (o.N - 1)), "ш"], ["Ажиллуулалт", runs.length]]; },
    busy: () => !!anim,
    snap: () => ({ seed, n: nRun, t: anim ? Math.round(anim.t) : -1, runs: runs.slice(-8), sk: seenSk ? 1 : 0, bs: seenBs ? 1 : 0 }),
    load(s) {
      if (!s) return; const sd = seedOf(s.seed, seed); seenSk = !!s.sk; seenBs = !!s.bs;
      if (sd !== seed || !SK || SK.N !== nOp()) { seed = sd; mkSkill(); reset0(); }
      if (Array.isArray(s.runs)) runs = s.runs.slice(-8).filter((r) => r && typeof r === "object").map((r) => ({ s: pickK(SYS, r.s, "pbs"), b: clamp(fin(+r.b, 1) | 0, 1, 50), n: clamp(fin(+r.n, 12) | 0, 6, NMX), e: pickK(EV, r.e, "none"), o: clamp(fin(+r.o, 0), 0, 1e5), p: clamp(fin(+r.p, 0), 0, 300), c: clamp(fin(+r.c, 0), 0, 1e3) }));
      nRun = clamp(fin(+s.n, 0) | 0, 0, 1e5); const t = fin(+s.t, -1);
      if (t >= 0 && nRun) { const o = cfgO(), key = keyO(o); if (!anim || !REC || REC.key !== key) { REC = { o, S: simulate(o), key }; anim = { t: 0, i: -1 }; } anim.t = Math.max(anim.t, clamp(t, 0, SH)); }
      else if (anim) anim.t = SH;
      dirty = true; if (P.cv === "cmp") setChart();
    },
    dispose() { B.free(); },
  };
  return I;
};

/* ======================= qc — бэлэн бүтээгдэхүүний AQL шалгалт (ISO 2859-1), согогийн ангилал ======================= */
M.qc = (X) => {
  const P = X.p, B = bag(), g10 = gate(10), NCT = 30;
  // ISO 2859-1: хүснэгт 1 (ерөнхий түвшин I, II, III; багц ≤ 10 000) ба хүснэгт 2-A (хэвийн, нэг шатлалт) — сумны дүрэмтэй
  const LOT = [8, 15, 25, 50, 90, 150, 280, 500, 1200, 3200, 10000], LVL = { I: "AABCCDEFGHJ", II: "ABCDEFGHJKL", III: "BCDEFGHJKLM" };
  const LET = "ABCDEFGHJKLMN", NS = [2, 3, 5, 8, 13, 20, 32, 50, 80, 125, 200, 315, 500], Z = { "0.65": 5, "1.0": 4, "1.5": 3, "2.5": 2, "4.0": 1, "6.5": 0 }, ACS = [0, 1, 2, 3, 5, 7, 10, 14, 21];
  function plan(L, aql) { const z = Z[aql] ?? 2; let r = L; if (r < z || r === z + 1) r = z; else if (r === z + 2) r = z + 3; else if (r > z + 10) r = z + 10; r = Math.min(r, 12); return { L: LET[r], n: NS[r], ac: ACS[clamp(r === z ? 0 : r - z - 2, 0, 8)] }; }
  // согогийн каталог: [нэр, анги — 0 ноцтой, 1 их, 2 бага]
  const DF = [["Зүүний хэлтэрхий (металл)", 0], ["Хүүхдийн хувцасны татуурга", 0], ["Хурц ирмэгтэй товч, тэмдэг", 0],
    ["Задарсан оёдол", 1], ["Үсэрсэн оёдол (гинжин — задарна)", 1], ["Хэмжээ хүлцлээс гарсан (> ±1 см)", 1], ["Нүх, урагдал", 1], ["Харагдах хэсэгт толбо", 1], ["Хэсгүүдийн өнгө зөрсөн", 1], ["Найрлагын шошго буруу", 1],
    ["Тайраагүй утас > 1 см", 2], ["Далд хэсэгт бага толбо", 2], ["Оёдлын нягт жигд бус", 2], ["Индүүдлэг муу, атираа", 2], ["Шошго хазгай", 2]];
  const CN = ["ноцтой", "их", "бага"], CC = ["#dc2626", "#f97316", "#eab308"];
  let seed = 1, units = [], worst = [], cur = -1, nOk = 0, nUser = 0, nRight = 0, decided = null, dirty = true, paintD = true, auto = false, aT = 0;
  const lotN = () => +pickK({ "150": 1, "500": 1, "1200": 1, "3200": 1, "10000": 1 }, P.lot, "1200");
  function plans() { const N = lotN(); let li = LOT.findIndex((u) => N <= u); if (li < 0) li = LOT.length - 1; const L = LET.indexOf(LVL[pickK(LVL, P.lvl, "II")][li]);
    const mj = plan(L, pickK(Z, P.amj, "2.5")), mn = plan(L, pickK(Z, P.amn, "4.0")), n = Math.min(N, Math.max(mj.n, mn.n, NS[L])); return { N, L: LET[L], n, mj: { ...mj, n: Math.min(N, mj.n) }, mn: { ...mn, n: Math.min(N, mn.n) }, cr: { n, ac: 0 } }; }
  // ширхэг k-ийн согог (seed-ээр тогтмол): нэг ангид ≤ 1 согог, илрэх эсэх — шалгагчийн чадвар
  function unitDefs(k) {
    const r = rng(seed ^ Math.imul(k + 1, 0x9E3779B1)), pr = [+P.pcr / 100, +P.pmj / 100, +P.pmn / 100], out = [];
    for (let c = 0; c < 3; c++) if (r() < pr[c]) { const list = DF.map((d, i) => [d, i]).filter(([d]) => d[1] === c), pick = list[(r() * list.length) | 0][1]; out.push({ t: pick, x: 0.2 + r() * 0.6, y: 0.2 + r() * 0.7, found: r() < +P.pd / 100 * (c === 0 ? 0.92 : 1), uc: -1 }); }
    return out;
  }
  const worstOf = (defs) => { let w = 3; for (const d of defs) if (d.found) w = Math.min(w, DF[d.t][1]); return w === 3 ? -1 : w; };
  function counts(pl) { const c = [0, 0, 0]; for (let k = 0; k < units.length; k++) { const w = worst[k]; if (w < 0) continue; if (w === 0 && k < pl.cr.n) c[0]++; if (w === 1 && k < pl.mj.n) c[1]++; if (w === 2 && k < pl.mn.n) c[2]++; } return c; }

  /* ---- 3D: шалгах ширээ, гэрлийн хайрцаг, багцын хайрцгууд, шалгаж буй хувцас (канвас), шалгасан овоо, самбар ---- */
  X.add(X.rbox(6.2, 0.1, 3.4, 0.04, "#e2e8f0", { r: 0.6 }), 0.6, 0, 0.3);
  const lamp = X.rbox(3.6, 0.12, 1.2, 0.04, B(mtl(X, "#f8fafc", { e: "#fffbeb", ei: 0.9 }))); X.add(lamp, 0.6, 4.2, 0.1); for (const s of [-1, 1]) X.add(X.cyl(0.03, 0.03, 4.1, "#94a3b8", { m: 0.7 }), 0.6 + s * 1.7, 0.1, 0.1);
  X.tag(lamp, "Шалгах гэрэл (≥ 1000 лк, D65)");
  const gar = cplane(X, B, 3.0, 3.0, 512, 512, { tr: true }); gar.mesh.rotation.x = -Math.PI / 2; X.add(gar.mesh, 0.6, 0.12, 0.3); X.tag(gar.mesh, "Шалгаж буй бүтээгдэхүүн — согог тэмдэглэгдэнэ");
  const ctn = imesh(X, B(new T.BoxGeometry(0.9, 0.6, 0.7).translate(0, 0.3, 0)), B(mtl(X, "#c8a46e", { r: 0.9 })), NCT); X.tag(ctn, "Багцын хайрцгууд (санамсаргүй түүвэрлэнэ)");
  const pile = imesh(X, B(new T.BoxGeometry(1.1, 1, 0.8).translate(0, 0.5, 0)), B(new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 })), 2); X.tag(pile, "Шалгасан: ногоон — тэнцсэн, улаан — согогтой");
  put(pile, 0, 4.6, 0.1, 1.0); put(pile, 1, 4.6, 0.1, -0.2); pile.setColorAt(0, X.col("#86efac")); pile.setColorAt(1, X.col("#fca5a5"));
  const { g: sg, scr } = stand(X, 3.6, 2.7, 0.25); X.add(sg, -4.9, 0, -1.9); sg.rotation.y = 0.4;
  function ctnUpd() { const pl = plans(), nc = clamp(Math.round(pl.N / 50), 4, NCT); for (let i = 0; i < NCT; i++) { if (i >= nc) { hide(ctn, i); continue; } put(ctn, i, -6.6 + (i % 3) * 0.95, Math.floor(i / 9) * 0.6, 1.9 - Math.floor((i % 9) / 3) * 0.75); } imUpd(ctn); }
  function pileUpd() { const nd = worst.filter((w) => w >= 0).length, ok = units.length - nd; put(pile, 0, 4.6, 0.1, 1.0, 1, Math.max(0.02, ok * 0.02), 1); put(pile, 1, 4.6, 0.1, -0.2, 1, Math.max(0.02, nd * 0.05), 1); imUpd(pile); }
  function paintGar() {
    const c = gar.c, W = 512; c.clearRect(0, 0, W, W); const u = cur >= 0 ? units[cur] : null;
    c.fillStyle = u ? "#0f766e" : "#94a3b8"; c.beginPath(); c.moveTo(150, 60); c.lineTo(210, 40); c.quadraticCurveTo(256, 80, 302, 40); c.lineTo(362, 60); c.lineTo(470, 140); c.lineTo(420, 210); c.lineTo(372, 180); c.lineTo(372, 480); c.lineTo(140, 480); c.lineTo(140, 180); c.lineTo(92, 210); c.lineTo(42, 140); c.closePath(); c.fill();
    c.strokeStyle = "rgba(255,255,255,0.35)"; c.setLineDash([6, 6]); c.lineWidth = 2; c.stroke(); c.setLineDash([]);
    if (u) u.forEach((d, i) => { if (!d.found) return; const x = 100 + d.x * 312, y = 60 + d.y * 400, cl = d.uc >= 0 ? CC[DF[d.t][1]] : "#ffffff"; c.strokeStyle = cl; c.lineWidth = 6; c.beginPath(); c.arc(x, y, 26, 0, TAU); c.stroke(); txt(c, d.uc >= 0 ? CN[DF[d.t][1]][0].toUpperCase() : String(i + 1), x, y, { f: F(24), c: cl, a: "center" }); });
    gar.tex.needsUpdate = true;
  }
  function draw() {
    const pl = plans(), cn = counts(pl), u = cur >= 0 ? units[cur] : null;
    scr.set((c, W, H) => {
      txt(c, `ISO 2859-1 · багц ${grp(pl.N)} · түвшин ${pickK(LVL, P.lvl, "II")} · код ${pl.L} · түүвэр ${pl.n}`, 18, 28, { f: F(21), c: "#e2e8f0", mw: W - 36 });
      let y = kv(c, [["Ноцтой (AQL 0)", `n ${pl.cr.n}, Ac 0 / Re 1 → ${cn[0]}`, cn[0] ? "#fca5a5" : null], [`Их (AQL ${pickK(Z, P.amj, "2.5")})`, `n ${pl.mj.n}, Ac ${pl.mj.ac} / Re ${pl.mj.ac + 1} → ${cn[1]}`, cn[1] > pl.mj.ac ? "#fca5a5" : null],
        [`Бага (AQL ${pickK(Z, P.amn, "4.0")})`, `n ${pl.mn.n}, Ac ${pl.mn.ac} / Re ${pl.mn.ac + 1} → ${cn[2]}`, cn[2] > pl.mn.ac ? "#fca5a5" : null], ["Шалгасан / ангилал зөв", `${units.length} / ${pl.n} · ${nRight}/${nUser}`]], 18, 68, W - 36, 34);
      y += 6; txt(c, u ? `Ширхэг №${cur + 1}:` : "«Дараагийн ширхэг» — шалгалт эхлүүлнэ", 18, y, { f: F(20, 600), c: "#cbd5e1" }); y += 30;
      if (u) { const f = u.filter((d) => d.found); if (!f.length) txt(c, "Согог илрээгүй", 18, y, { f: F(19), c: "#86efac" });
        f.forEach((d, i) => { txt(c, `${i + 1}. ${DF[d.t][0]} — ${d.uc < 0 ? "ангилаагүй" : CN[d.uc] + (d.uc === DF[d.t][1] ? " ✓" : ` ✗ (${CN[DF[d.t][1]]})`)}`, 18, y, { f: F(18, 600), c: d.uc < 0 ? "#f8fafc" : d.uc === DF[d.t][1] ? "#86efac" : "#fca5a5", mw: W - 36 }); y += 27; }); }
    });
  }
  function closeUnit() { if (cur < 0 || units[cur].closed) return; const u = units[cur]; u.closed = true; for (const d of u) if (d.found && d.uc < 0) d.uc = DF[d.t][1]; worst[cur] = worstOf(u);
    if (worst[cur] >= 0) { const f = u.filter((d) => d.found); X.row([String(cur + 1), f.map((d) => DF[d.t][0]).join("; "), f.map((d) => CN[DF[d.t][1]]).join(", "), f.map((d) => (d.user ? CN[d.uc] : "—")).join(", "), f.every((d) => !d.user || d.ok) ? "зөв" : "алдаатай"]); } }
  function nextUnit() { const pl = plans(); closeUnit(); if (units.length >= pl.n) { cur = -1; X.note("Түүвэр бүрэн шалгагдсан — «Шийдвэр»"); return false; } units.push(unitDefs(units.length)); worst.push(-1); cur = units.length - 1; X.step(2); paintD = dirty = true; return true; }
  function classify() {
    if (cur < 0) { X.note("Эхлээд ширхэг шалга", true); return; } const d = units[cur].find((q) => q.found && q.uc < 0); if (!d) { X.note("Ангилах согог алга — «Дараагийн ширхэг»"); return; }
    const uc = clamp(+P.cls | 0, 0, 2); d.uc = uc; d.user = true; d.ok = uc === DF[d.t][1]; nUser++; if (d.ok) nRight++; X.step(3);
    X.note(d.ok ? `Зөв: «${DF[d.t][0]}» — ${CN[uc]} согог` : `Буруу: «${DF[d.t][0]}» нь ${CN[DF[d.t][1]]} согог`, !d.ok); paintD = dirty = true;
  }
  function decide() {
    const pl = plans(); if (units.length < pl.n) { X.note(`Түүвэр дутуу: ${units.length}/${pl.n}`, true); return; } closeUnit(); cur = -1;
    const cn = counts(pl), rej = cn[0] > 0 || cn[1] > pl.mj.ac || cn[2] > pl.mn.ac, pa = binCdf(pl.mj.ac, pl.mj.n, +P.pmj / 100) * binCdf(pl.mn.ac, pl.mn.n, +P.pmn / 100) * Math.pow(1 - +P.pcr / 100 * 0.92 * +P.pd / 100, pl.cr.n);
    decided = rej ? "rej" : "acc"; X.step(4); X.plotSet(1, [[+P.pmj, +(binCdf(pl.mj.ac, pl.mj.n, +P.pmj / 100) * 100).toFixed(1)]]);
    X.result(`<b>Багцын шийдвэр: ${rej ? "ТАТГАЛЗАХ (100 % ялгах эсвэл буцаах)" : "ХҮЛЭЭН АВАХ"}</b> — ноцтой ${cn[0]} (Ac 0), их ${cn[1]} (Ac ${pl.mj.ac}, n ${pl.mj.n}), бага ${cn[2]} (Ac ${pl.mn.ac}, n ${pl.mn.n}). Процессын түвшинд (их ${+P.pmj} %, бага ${+P.pmn} %, ноцтой ${+P.pcr} %) энэ төлөвлөгөөгөөр багц хүлээн авагдах магадлал <b>${nf(pa * 100, 1)} %</b>. Ангилал: ${nUser ? `${nRight}/${nUser} зөв` : "гараар ангилаагүй"}.${+P.pd < 90 ? " Шалгагчийн илрүүлэлт бага тул бодит согог дутуу тоологдож буй." : ""}`);
    paintD = dirty = true;
  }
  function oc() { const pl = plans(), a = [], b = []; for (let p = 0; p <= 15.001; p += 0.5) { a.push([p, +(binCdf(pl.mj.ac, pl.mj.n, p / 100) * 100).toFixed(2)]); b.push([p, +(binCdf(pl.mn.ac, pl.mn.n, p / 100) * 100).toFixed(2)]); }
    X.plotSet(0, a); X.plotSet(2, b); X.chartCfg({ lines: [{ x: +P.pmj, n: "Процессын их согог", c: "#dc2626" }, { x: +pickK(Z, P.amj, "2.5"), n: "AQL (их)", c: "#16a34a" }] }); }
  function newLot() { seed = newSeed(); units = []; worst = []; cur = -1; nUser = nRight = 0; decided = null; auto = false; X.clearRows(); X.result(null); paintD = dirty = true; }
  const I = {
    title: "Хувцасны чанарын хяналт: AQL түүвэрлэлт (ISO 2859-1), согогийн ангилал, багцын шийдвэр",
    goal: "Бэлэн хувцасны багцад <b>ISO 2859-1</b>-ээр шалгалтын түвшин ба багцын хэмжээнээс <b>код үсэг, түүврийн хэмжээ</b>, ноцтой/их/бага согогийн <b>Ac/Re</b>-г (сумны дүрэмтэй) тогтоож, түүврийн ширхэг бүрийг шалган илэрсэн <b>согогийг ангилах</b>, гажигтай ширхгийг ангиар тоолж <b>багцыг хүлээн авах эсэхийг</b> шийдэх; <b>OC муруйгаар</b> төлөвлөгөөний эрсдэлийг үнэлэх.",
    kit: ["Шалгах ширээ, гэрэл ≥ 1000 лк (D65)", "AQL хүснэгт ISO 2859-1 (хүснэгт 1, 2-A)", "Хэмжээний хүснэгт, туузан метр, зүү илрүүлэгч", "Согогийн каталог, шалгалтын тайлангийн маягт"],
    theory: "<p><b>Түүвэрлэлт:</b> багцын хэмжээ ба ерөнхий түвшнээс (I, II, III) код үсэг → түүврийн хэмжээ n (A 2 … M 315). AQL багана бүрд Ac/Re; хүснэгтийн сум нь өөр n-тэй төлөвлөгөөг заана. Гажигтай ширхгийг хамгийн ноцтой согогоор нь нэг ангид тоолно.</p>" +
      "<p><b>Ангилал:</b> <b>ноцтой</b> — аюулгүй байдал, хууль зөрчих (зүүний хэлтэрхий, хүүхдийн татуурга) — нэг ч байвал татгалзана (AQL 0, үйлдвэрийн практик); <b>их</b> — хэрэглээ, борлуулалтад нөлөөлнө (задарсан оёдол, хэмжээ, нүх); <b>бага</b> — гадаад төрх, хэрэглээнд нөлөөгүй.</p>" +
      "<p><b>OC муруй:</b> P<sub>a</sub>(p) = Σ<sub>d≤Ac</sub> C(n,d)·p<sup>d</sup>(1−p)<sup>n−d</sup> — p согогийн түвшинд багц хүлээн авагдах магадлал (үйлдвэрлэгчийн α ба хэрэглэгчийн β эрсдэл).</p>",
    safety: "Зүү, металл хэлтэрхийг илрүүлэгчээр (needle detector) шалгаж, хугарсан зүүний бүртгэл хөтөлнө. Хайрцаг өргөхдөө ≤ 15 кг, өвдгөө нугалж өргө.",
    steps: ["Багц, түвшин, AQL-ийг тохируулж төлөвлөгөө гаргана", "Түүврийн хайрцгаас санамсаргүй сонгоно", "Ширхэг бүрийг шалгана", "Илэрсэн согогийг ангилна", "Ac/Re-ээр багцын шийдвэр гаргана"],
    params: [
      { k: "lot", n: "Багцын хэмжээ", opts: [["150", "150 ш"], ["500", "500 ш"], ["1200", "1 200 ш"], ["3200", "3 200 ш"], ["10000", "10 000 ш"]], v: "1200" },
      { k: "lvl", n: "Шалгалтын түвшин", opts: [["II", "II (ерөнхий)"], ["I", "I (сул)"], ["III", "III (чанд)"]], v: "II" },
      { k: "amj", n: "AQL — их согог", opts: [["1.0", "1.0"], ["1.5", "1.5"], ["2.5", "2.5"], ["4.0", "4.0"]], v: "2.5" },
      { k: "amn", n: "AQL — бага согог", opts: [["2.5", "2.5"], ["4.0", "4.0"], ["6.5", "6.5"]], v: "4.0" },
      { k: "pcr", n: "Процесс: ноцтой согог", u: "%", min: 0, max: 1, step: 0.1, v: 0 },
      { k: "pmj", n: "Процесс: их согог", u: "%", min: 0.5, max: 10, step: 0.5, v: 2 },
      { k: "pmn", n: "Процесс: бага согог", u: "%", min: 1, max: 15, step: 1, v: 5 },
      { k: "pd", n: "Шалгагчийн илрүүлэлт", u: "%", min: 60, max: 100, step: 5, v: 90 },
      { k: "cls", n: "Таны ангилал (илэрсэн согогт)", opts: [["1", "Их"], ["2", "Бага"], ["0", "Ноцтой"]], v: "1" },
    ],
    actions: [{ k: "next", n: "Дараагийн ширхэг", pri: true, icon: "search" }, { k: "cls", n: "Ангилах", icon: "tag" }, { k: "rest", n: "Үлдсэнийг шалгах", icon: "play" }, { k: "dec", n: "Шийдвэр", icon: "check" }, { k: "new", n: "Шинэ багц", icon: "shuffle" }],
    chart: { x: "Багцын согогтой хувь p, %", y: "Хүлээн авах магадлал Pa, %", type: "both", series: [{ n: "OC — их согог", c: "#2563eb" }, { n: "Бодит процесс", c: "#dc2626" }, { n: "OC — бага согог", c: "#16a34a" }], lines: [], yr: [0, 100] },
    cols: ["Ширхэг №", "Илэрсэн согог", "Каталогийн анги", "Таны ангилал", "Үнэлгээ"],
    view: { pos: [0.2, 7.4, 8.4], target: [0.2, 0.6, 0] },
    reset() { newLot(); ctnUpd(); pileUpd(); oc(); },
    onParam(k) { if (k === "cls") return; if (units.length) { newLot(); X.note("Төлөвлөгөө өөрчлөгдсөн — шинэ багц"); } ctnUpd(); pileUpd(); oc(); X.step(0); dirty = paintD = true; },
    onAction(k) {
      if (k === "next") nextUnit();
      else if (k === "cls") classify();
      else if (k === "rest") { auto = !auto; aT = 0; X.step(1); }
      else if (k === "dec") decide();
      else if (k === "new") { newLot(); }
      pileUpd(); dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (auto) { aT += dt; if (aT > 0.08) { aT = 0; if (!nextUnit()) { auto = false; decide(); } pileUpd(); } }
      if ((dirty || paintD) && g10(dt)) { if (paintD) { paintD = false; paintGar(); } dirty = false; draw(); }
    },
    read() { const pl = plans(); return [["Код / n", `${pl.L} / ${pl.n}`], ["Шалгасан", String(units.length)], ["Шийдвэр", decided === "acc" ? "хүлээн авах" : decided === "rej" ? "татгалзах" : "—"]]; },
    busy: () => auto,
    snap: () => ({ seed, n: units.length, d: decided }),
    load(s) {
      if (!s) return; const ns = seedOf(s.seed, seed); if (ns !== seed) { newLot(); seed = ns; }
      const pl = plans(), n = clamp(fin(+s.n) | 0, 0, pl.n); while (units.length < n) { closeUnit(); units.push(unitDefs(units.length)); worst.push(-1); cur = units.length - 1; } if (n === pl.n) closeUnit();
      decided = s.d === "acc" || s.d === "rej" ? s.d : null; pileUpd(); paintD = dirty = true;
    },
    dispose() { B.free(); },
  };
  return I;
};

/* ======================= cost — өртөг, бүтээмж: маркер, CPM, CM, FOB, суралцах муруй, хүргэлт ======================= */
M.cost = (X) => {
  const P = X.p, B = bag(), g10 = gate(8), NM = 60, NCT = 120, SETUP = 2.5e6, SOC = 0.125, DPM = 26;
  const pr = () => PROD[pickK(PROD, P.pr, "shirt")];
  let seed = 1, run = null, dT = 0, last = null, dirty = true, mkD = true;
  const smv = () => cpm(pr().ops).tot;
  function calc() {
    const p = pr(), S0 = smv(), Wm = +P.fw / 100, me = +P.me / 100, cons = p.area / (Wm * me) * 1.03, fab = cons * +P.fp;
    const cpmL = +P.wage * (1 + SOC) / (DPM * 480), ohm = cpmL * +P.oh / 100, E = +P.emax / 100, cm = S0 * (cpmL + ohm) / E, trim = +P.trim, setup = SETUP / Math.max(1, +P.Q);
    const cost = fab + trim + cm + setup, fob = cost * (1 + +P.mg / 100), varc = fab + trim + cm, be = fob > varc ? SETUP / (fob - varc) : Infinity;
    return { S0, cons, fab, cpmL, ohm, cm, trim, setup, cost, fob, be, E, pcsOp: 480 * E / S0, lineDay: +P.nop * 480 * E / S0 };
  }
  const effDay = (d) => { const Em = +P.emax / 100, E0 = 0.35 * Em; return Em - (Em - E0) * Math.exp(-(d - 1) / Math.max(0.5, +P.tau)); };

  /* ---- 3D: эсгүүрийн ширээ (маркер), оёдлын цех (машин, ажилтан), бэлэн бүтээгдэхүүний хайрцаг, өртгийн 3D багана, самбар ---- */
  X.add(X.rbox(4.6, 0.06, 2.2, 0.02, "#d6c7a8", { r: 0.8 }), -4.9, 0, 1.6);
  const mk = cplane(X, B, 4.4, 1.6, 1024, 372); mk.mesh.rotation.x = -Math.PI / 2; X.add(mk.mesh, -4.9, 0.07, 1.6); X.tag(mk.mesh, "Маркер: эсгүүрийн хэсгүүдийн байрлал (үр ашиг = хэсгийн талбай / маркерын талбай)");
  const mch = imesh(X, B(new T.BoxGeometry(0.5, 0.42, 0.3).translate(0, 0.21, 0)), B(new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45 })), NM);
  const opr = imesh(X, B(new T.CylinderGeometry(0.09, 0.12, 0.5, 8).translate(0, 0.25, 0.34)), B(mtl(X, "#334155", { r: 0.7 })), NM);
  X.tag(mch, "Оёдлын дамжлага (машин бүр — нэг оёдолчин)");
  const ctn = imesh(X, B(new T.BoxGeometry(0.42, 0.3, 0.34).translate(0, 0.15, 0)), B(mtl(X, "#c8a46e", { r: 0.9 })), NCT); X.tag(ctn, "Бэлэн бүтээгдэхүүн (хайрцаг бүр 50 ш)");
  const CK = [["Даавуу", "#2563eb"], ["Дагалдах, сав баглаа", "#f59e0b"], ["CM (хөдөлмөр + үйлдвэрийн зардал)", "#16a34a"], ["Бэлтгэл зардал", "#64748b"], ["Ашиг", "#db2777"]];
  const col = imesh(X, B(new T.BoxGeometry(0.9, 1, 0.9).translate(0, 0.5, 0)), B(new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 })), 5); X.tag(col, "Нэгжийн өртгийн бүтэц (доороос: даавуу, дагалдах, CM, бэлтгэл, ашиг)");
  CK.forEach((k, i) => col.setColorAt(i, X.col(k[1])));
  const { g: sg, scr } = stand(X, 3.6, 2.7, 0.25); X.add(sg, -4.6, 0, -2.0); sg.rotation.y = 0.35;
  function floorUpd(outN) {
    const n = clamp(+P.nop | 0, 1, NM); for (let i = 0; i < NM; i++) { if (i >= n) { hide(mch, i); hide(opr, i); continue; } const r = Math.floor(i / 12), k = i % 12, x = -1.6 + k * 0.6, z = -2.2 + r * 0.95; put(mch, i, x, 0.02, z); put(opr, i, x, 0.02, z); mch.setColorAt(i, X.col(MCH[pr().ops[i % pr().ops.length][3]][1])); }
    imUpd(mch); imUpd(opr);
    const nc = Math.min(NCT, Math.floor((outN || 0) / 50)); for (let i = 0; i < NCT; i++) { if (i >= nc) { hide(ctn, i); continue; } put(ctn, i, 1.0 + (i % 6) * 0.46, Math.floor(i / 24) * 0.3, 1.0 + Math.floor((i % 24) / 6) * 0.38); } imUpd(ctn);
  }
  function colUpd() { const c = calc(), v = [c.fab, c.trim, c.cm, c.setup, c.fob - c.cost], sc = 3.2 / Math.max(1, c.fob); let y = 0.02; v.forEach((q, i) => { const h = Math.max(0.01, q * sc); put(col, i, 5.6, y, 0.6, 1, h, 1); y += h; }); imUpd(col); }
  function paintMarker() {
    const c = mk.c, W = 1024, H = 372, me = +P.me / 100, r = rng(seed ^ 0x5eed); c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, H); c.strokeStyle = "#94a3b8"; c.lineWidth = 2; c.strokeRect(1, 1, W - 2, H - 2);
    let x = 6, area = 0; const tot = (W - 12) * (H - 12), cols = ["#93c5fd", "#a5b4fc", "#86efac", "#fda4af", "#fcd34d"];
    while (x < W - 20) { let y = 6; const w = 50 + r() * 80; while (y < H - 20) { const h = 40 + r() * 90, hh = Math.min(h, H - 6 - y), ww = Math.min(w, W - 6 - x); const fillW = ww * Math.sqrt(me), fillH = hh * Math.sqrt(me) * 1.0;
        c.fillStyle = cols[(r() * 5) | 0]; c.beginPath(); c.moveTo(x, y); c.lineTo(x + fillW, y + (hh - fillH) * 0.3); c.lineTo(x + fillW * 0.92, y + fillH); c.lineTo(x + ww * 0.06, y + hh * 0.98); c.closePath(); c.fill(); c.stroke(); area += fillW * fillH * 0.93; y += hh; } x += w; }
    txt(c, `Маркерын үр ашиг ${+P.me} % · өргөн ${+P.fw} см`, 14, H - 22, { f: F(22), c: "#0f172a" }); mk.tex.needsUpdate = true;
  }
  function draw() {
    const c0 = calc(), R = run;
    scr.set((c, W, H) => {
      txt(c, `${pr().n} · захиалга ${grp(+P.Q)} ш · ${+P.nop} оёдолчин`, 18, 28, { f: F(22), c: "#e2e8f0", mw: W - 36 });
      let y = kv(c, [["Даавуу: зарцуулалт / өртөг", `${nf(c0.cons, 2)} м · ${mnt(c0.fab)}`], ["CPM (цалин + НДШ 12.5 %)", `${nf(c0.cpmL, 0)} ₮/мин`], ["CM = SMV·(CPM+ҮЗ)/E", `${nf(c0.S0, 1)} мин → ${mnt(c0.cm)}`], ["Нэгжийн өртөг / FOB", `${mnt(c0.cost)} / ${mnt(c0.fob)}`], ["Тэнцэх цэг", Number.isFinite(c0.be) ? `${grp(c0.be)} ш` : "—"],
        ["Өдөр / гарц", R ? `${R.d} өдөр · ${grp(R.cum)} ш (${nf(R.E * 100, 0)} %)` : "«Захиалга гүйлгэх»", R && R.d > +P.del ? "#fca5a5" : null]], 18, 66, W - 36, 33, { fs: 18, fv: 20 });
      CK.forEach((k, i) => { c.fillStyle = k[1]; c.fillRect(18 + (i % 3) * ((W - 36) / 3), y + 6 + Math.floor(i / 3) * 30, 18, 18); txt(c, k[0], 42 + (i % 3) * ((W - 36) / 3), y + 15 + Math.floor(i / 3) * 30, { f: F(16, 600), c: "#cbd5e1", mw: (W - 36) / 3 - 30 }); });
    });
  }
  function start() {
    if (run && !run.done) return; const c0 = calc(); run = { d: 0, cum: 0, lab: 0, E: 0, done: false, c0 }; dT = 0; X.clearRows(); X.plotClear(); X.step(2);
    X.chartCfg({ lines: [{ y: +P.Q, n: "Захиалга", c: "#0f172a" }, { x: +P.del, n: "Хүргэлт", c: "#dc2626" }] });
  }
  function day() {
    const R = run, c0 = R.c0; R.d++; R.E = effDay(R.d); const out = Math.min(+P.Q - R.cum, Math.floor(+P.nop * 480 * R.E / c0.S0)); R.cum += out; R.lab += +P.nop * 480 * (c0.cpmL + c0.ohm);
    X.row([String(R.d), nf(R.E * 100, 1), grp(out), grp(R.cum), mnt(R.lab / Math.max(1, R.cum)), nf(out / +P.nop, 1)]); X.plot(0, R.d, R.cum); X.plot(1, R.d, +(R.E * +P.Q).toFixed(0));
    if (R.cum >= +P.Q || R.d >= 120) { R.done = true; finish(); }
  }
  function finish() {
    const R = run, c0 = R.c0, cmA = R.lab / Math.max(1, R.cum), late = Math.max(0, R.d - +P.del), pen = late * 0.005 * c0.fob * +P.Q, costA = c0.fab + c0.trim + cmA + c0.setup + pen / +P.Q, prof = (c0.fob - costA) * +P.Q; X.step(3);
    last = { cmA, late, prof };
    X.result(`<b>Захиалга ${grp(+P.Q)} ш:</b> ${R.d} өдөрт дууссан (хүргэлт ${+P.del} өдөр${late ? `, <b>${late} өдөр хоцорсон</b> — торгууль ${mnt(pen)}` : ", хугацаандаа"}). Суралцах муруйгаар эхний өдрүүдэд үр ашиг бага тул бодит CM <b>${mnt(cmA)}</b>/ш (стандарт ${mnt(c0.cm)}, ${nf(c0.E * 100, 0)} %-д). Нэгжийн бодит өртөг ${mnt(costA)}, FOB ${mnt(c0.fob)} → захиалгын ашиг <b>${mnt(prof)}</b>${prof < 0 ? " (алдагдал)" : ""}. Бүтээмж: ${nf(c0.pcsOp, 1)} ш/хүн/өдөр (тогтвортой), даавуу ${nf(c0.cons, 2)} м/ш. ${late ? "Ажилтан нэмэх, нэг загварын дадлагажуулалт (τ-г бууруулах) эсвэл илүү цаг шаардлагатай." : ""}`);
    dirty = true;
  }
  const I = {
    title: "Хувцас үйлдвэрлэлийн өртөг, бүтээмж: маркер, CM, FOB үнэ ба захиалгын гүйцэтгэл",
    goal: "Бүтээгдэхүүний <b>нэгжийн өртгийг</b> бүрдүүлэх: маркерын үр ашиг ба даавууны өргөнөөс <b>даавууны зарцуулалт</b>, цалин ба үйлдвэрийн зардлаас <b>минутын өртөг (CPM)</b>, SMV ба үр ашгаас <b>CM</b>, дагалдах, бэлтгэл зардал, ашгийн хувиар <b>FOB үнэ</b>, тэнцэх цэг; захиалгыг <b>суралцах муруйтай</b> өдөр өдрөөр гүйлгэж гарц, бүтээмж, хүргэлтийн хугацаа, бодит өртөг ба ашгийг үнэлэх.",
    kit: ["Маркерын CAD (үр ашиг), даавууны үнэ, өргөн", "Үйлдлийн задаргаа (SMV), дамжлагын ажилтны тоо", "Цалингийн сан, НДШ, үйлдвэрийн зардлын хувь", "Өдрийн гарцын бүртгэл"],
    theory: "<p><b>Даавуу:</b> зарцуулалт = A<sub>эсгүүр</sub> / (өргөн·η<sub>маркер</sub>)·1.03 (захын алдагдал). <b>CPM</b> = сарын цалин·(1 + НДШ)/(26·480); үйлдвэрийн зардал (ҮЗ) — хөдөлмөрийн зардлын хувиар. <b>CM</b> = SMV·(CPM + ҮЗ)/E.</p>" +
      "<p><b>Нэгжийн өртөг</b> = даавуу + дагалдах + CM + бэлтгэл/Q; <b>FOB</b> = өртөг·(1 + ашиг %). <b>Тэнцэх цэг</b> Q* = тогтмол зардал/(FOB − хувьсах зардал).</p>" +
      "<p><b>Бүтээмж:</b> өдрийн гарц = N·480·E(d)/SMV; суралцах муруй E(d) = E<sub>max</sub> − (E<sub>max</sub> − E₀)·e<sup>−(d−1)/τ</sup> (E₀ = 0.35·E<sub>max</sub>, τ — загварын хүндрэл). Шугамын үр ашиг = гарц·SMV/(N·480). Үнэ, зардлын утгууд сургалтын.</p>",
    safety: "Илүү цагийг хөдөлмөрийн хуулийн хязгаарт (7 хоногт ≤ 48 цаг) барина; хүргэлтийн дарамтаар аюулгүй ажиллагааны дүрэм зөрчихгүй.",
    steps: ["Бүтээгдэхүүн, захиалга, дамжлагыг оруулна", "Нэгжийн өртөг, FOB-ийг тооцно", "Захиалгыг өдөр өдрөөр гүйлгэнэ", "Хүргэлт, бодит өртөг, ашгийг дүгнэнэ"],
    params: [
      { k: "pr", n: "Бүтээгдэхүүн", opts: Object.keys(PROD).map((k) => [k, PROD[k].n]), v: "shirt" },
      { k: "Q", n: "Захиалгын тоо", u: "ш", min: 1000, max: 20000, step: 500, v: 6000 },
      { k: "nop", n: "Оёдолчин", u: "хүн", min: 10, max: 60, step: 1, v: 30 },
      { k: "emax", n: "Тогтвортой үр ашиг", u: "%", min: 50, max: 90, step: 5, v: 75 },
      { k: "tau", n: "Суралцах хугацааны тогтмол τ", u: "өдөр", min: 1, max: 8, step: 0.5, v: 3 },
      { k: "wage", n: "Сарын цалин", u: "₮", min: 800000, max: 2500000, step: 50000, v: 1400000 },
      { k: "oh", n: "Үйлдвэрийн зардал (хөдөлмөрийн %)", u: "%", min: 50, max: 200, step: 10, v: 120 },
      { k: "fp", n: "Даавууны үнэ", u: "₮/м", min: 6000, max: 30000, step: 500, v: 14000 },
      { k: "fw", n: "Даавууны өргөн", opts: [["150", "150 см"], ["160", "160 см"], ["180", "180 см"]], v: "150" },
      { k: "me", n: "Маркерын үр ашиг", u: "%", min: 70, max: 92, step: 1, v: 82 },
      { k: "trim", n: "Дагалдах, сав баглаа", u: "₮/ш", min: 500, max: 8000, step: 100, v: 2600 },
      { k: "mg", n: "Ашгийн хувь", u: "%", min: 5, max: 40, step: 1, v: 15 },
      { k: "del", n: "Хүргэлтийн хугацаа", u: "өдөр", min: 10, max: 60, step: 1, v: 24 },
    ],
    actions: [{ k: "run", n: "Захиалга гүйлгэх", pri: true, icon: "play" }, { k: "fast", n: "Шууд дуусгах", icon: "zap" }, { k: "calc", n: "Өртөг тооцох", icon: "check" }],
    chart: { x: "Өдөр", y: "Хуримтлагдсан гарц, ш", type: "line", series: [{ n: "Гарц (хуримтлал)", c: "#2563eb" }, { n: "Үр ашиг × Q", c: "#16a34a" }], lines: [] },
    cols: ["Өдөр", "Үр ашиг, %", "Гарц, ш", "Хуримтлал, ш", "CM (бодит)/ш", "ш/хүн"],
    view: { pos: [0.4, 7.0, 10.2], target: [0.3, 0.8, 0] },
    reset() { seed = newSeed(); run = null; last = null; X.clearRows(); X.result(null); X.plotClear(); floorUpd(0); colUpd(); mkD = dirty = true; },
    onParam(k) { if (run && !run.done) { run = null; X.note("Захиалгын гүйлт зогсов — параметр өөрчлөгдсөн"); } floorUpd(run ? run.cum : 0); colUpd(); if (k === "me" || k === "fw") mkD = true; X.step(k === "Q" || k === "nop" || k === "pr" ? 0 : 1); dirty = true; },
    onAction(k) {
      if (k === "run") start();
      else if (k === "fast") { if (!run || run.done) start(); while (run && !run.done) day(); floorUpd(run.cum); }
      else if (k === "calc") { const c = calc(); X.step(1);
        X.result(`<b>Нэгжийн өртөг (${esc(pr().n)}):</b> даавуу ${nf(c.cons, 2)} м × ${grp(+P.fp)} ₮ = ${mnt(c.fab)}; дагалдах ${mnt(c.trim)}; CM = ${nf(c.S0, 1)} мин × (${nf(c.cpmL, 0)} + ${nf(c.ohm, 0)}) ₮/мин ÷ ${nf(c.E * 100, 0)} % = <b>${mnt(c.cm)}</b>; бэлтгэл ${mnt(c.setup)} → өртөг <b>${mnt(c.cost)}</b>, FOB (${+P.mg} %) <b>${mnt(c.fob)}</b>. Тэнцэх цэг ${Number.isFinite(c.be) ? grp(c.be) + " ш" : "—"}; бүтээмж ${nf(c.pcsOp, 1)} ш/хүн/өдөр, шугам ${grp(c.lineDay)} ш/өдөр.`); }
      dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (run && !run.done) { dT += dt; if (dT > 0.25) { dT = 0; day(); floorUpd(run.cum); } dirty = true; }
      if (dirty && g10(dt)) { dirty = false; if (mkD) { mkD = false; paintMarker(); } draw(); }
    },
    read() { const c = calc(); return [["Нэгжийн өртөг", mnt(c.cost)], ["FOB", mnt(c.fob)], ["Өдөр", run ? String(run.d) : "—"]]; },
    busy: () => !!(run && !run.done),
    snap: () => ({ seed, d: run ? run.d : 0 }),
    load(s) { if (!s) return; seed = seedOf(s.seed, seed); const d = clamp(fin(+s.d) | 0, 0, 120); if (d > 0 && (!run || run.d > d)) start(); while (run && !run.done && run.d < d) day(); if (run) floorUpd(run.cum); mkD = dirty = true; },
    dispose() { B.free(); },
  };
  return I;
};

L.sim("garm", (X, mode, sub) => (M[mode] || M.pattern)(X, sub));
})();
