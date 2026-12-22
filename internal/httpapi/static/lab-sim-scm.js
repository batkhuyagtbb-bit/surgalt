/* surgalt.mn — лабораторийн хөдөлгүүр «scm»: нийлүүлэлтийн сүлжээ, тээвэр, гааль, эрсдэл (ангилал «Нийлүүлэлтийн сүлжээ, логистик»).
   route   — түгээлтийн маршрут (CVRPTW): гараар маршрут зохиох, даац ба цагийн цонхны шалгалт, Кларк–Райтын хэмнэлт
             s_ij = d_0i + d_0j − d_ij (зэрэгцээ хувилбар), 2-opt, Соломоны хамгийн ойр хөрш; км, ачаалал, хоцролт,
             ачааллаас хамаарах түлш ба CO₂, өдрийн зардал, цаг–зайн диаграм
   chain   — дөрвөн шатлалт сүлжээ (Стерманы «шар айрагны тоглоом»): мэдээлэл, тээвэр, үйлдвэрлэлийн хоцрогдол, бэхэлгээ–
             тохируулгын (Sterman 1989) ба base-stock (order-up-to) бодлого, POS мэдээлэл хуваалцах, ташуурын харьцаа
             Var(O)/Var(D), Чен ба бусдын (2000) доод хязгаар, нөөц ба дутагдлын зардал
   cost    — тээврийн хэлбэрийн нийт хүргэгдсэн өртөг (авто FTL/LTL, төмөр замын чингэлэг, агаар, далай–төмөр зам): тооцох жин
             (IATA 1:6000, авто 1:3000), чингэлгийн тоо ба дүүргэлт, тогтмол ба хувьсах тариф, замд яваа нөөц = V·i·t/365,
             логнормал хугацаанаас хоцролтын хүлээгдэх өртөг, GLEC / ISO 14083 CO₂, тэнцэх зай
   customs — импортын бүрдүүлэлт: Incoterms 2020-ийн 11 нөхцөлийн зардал ба эрсдэл шилжих цэг, нэхэмжлэхийн үнэ, баримтын
             нийцэл (нэхэмжлэх, баглааны жагсаалт, тээврийн баримт, гарал үүсэл, даатгал; ISO 6346 чингэлгийн дугаар),
             БТКУС (HS 2022) ангилал, ДХБ-ын үнэлгээний хэлэлцээрийн 8-р зүйлийн тохируулгаар гаалийн үнэ, албан татвар, НӨАТ,
             эрсдэлийн суваг, саатлын (demurrage) төлбөр
   risk    — нийлүүлэлтийн сүлжээний тасалдал: seed-тэй Монте-Карло (500+ удаа, саатлын логнормал тархалт, нийтлэг санамсаргүй
             тоо), зангилааны TTR ба TTS (Simchi-Levi 2014), аюулгүйн нөөц, хоёр дахь эх үүсвэр, өөр маршрут, алдагдсан
             борлуулалтын тархалт (P95, CVaR95), арга хэмжээний өртөг–үр дүн
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм; диорам масштабтай, тооцоо бодит км, кг, хоног, ₮, $-оор.
   Кадр бүрд геометр, материал үүсгэхгүй; давтагдах биет — InstancedMesh; санамсаргүй тоо — seed-тэй mulberry32 (snap/load-д хадгална). */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const grp = (v) => Number.isFinite(v) ? (v < 0 ? "−" : "") + String(Math.round(Math.abs(v))).replace(/\B(?=(\d{3})+(?!\d))/g, " ") : "—";
const mnt = (v) => !Number.isFinite(v) ? "—" : Math.abs(v) >= 1e6 ? nf(v / 1e6, 2) + " сая ₮" : grp(v) + " ₮";
const usd = (v) => !Number.isFinite(v) ? "—" : "$" + grp(v);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0 });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; return m;
};
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
// seed-тэй санамсаргүй тоо (mulberry32) — хамтрагчид ижил өгөгдөл харна; .g() — стандарт хэвийн (Бокс–Мюллер)
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  return f;
}
const newSeed = () => (Math.random() * 2 ** 31) >>> 0;
const isLow = () => innerWidth < 760 || (navigator.deviceMemory || 8) < 4;
// хэвийн тархалт Φ (A&S 7.1.26); логнормал: дундаж m, хэлбэлзлийн коэф. cv → μ, σ; F(x); E[(T − k)⁺] (Блэк–Скоулзын хэлбэр)
const phi = (z) => Math.exp(-z * z / 2) / Math.sqrt(TAU);
function Phi(z) { const t = 1 / (1 + 0.3275911 * Math.abs(z) / Math.SQRT2), p = ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t, e = 1 - p * Math.exp(-z * z / 2); return z >= 0 ? 0.5 * (1 + e) : 0.5 * (1 - e); }
const lnP = (m, cv) => { const s = Math.sqrt(Math.log(1 + cv * cv)); return { mu: Math.log(Math.max(1e-9, m)) - s * s / 2, s: Math.max(1e-6, s) }; };
const lnCdf = (x, m, cv) => { if (x <= 0) return 0; const p = lnP(m, cv); return Phi((Math.log(x) - p.mu) / p.s); };
function lnExcess(k, m, cv) { if (k <= 0) return m; const p = lnP(m, cv), d1 = (p.mu + p.s * p.s - Math.log(k)) / p.s; return Math.max(0, m * Phi(d1) - k * Phi(d1 - p.s)); }

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; if (o.halo) { c.strokeStyle = o.halo; c.lineWidth = o.hw || 4; c.lineJoin = "round"; c.strokeText(s, x, y); } c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }

/* ---------- 3D туслах ---------- */
const _m4 = T ? new T.Matrix4() : null, _v = T ? new T.Vector3() : null, _q = T ? new T.Quaternion() : null, _s = T ? new T.Vector3() : null, _c = T ? new T.Color() : null, UPV = T ? new T.Vector3(0, 1, 0) : null;
// imesh — динамик InstancedMesh; put/hide — instance-ийн байрлал, эргэлт (y), масштаб
// col — анхны өнгө: instanceColor-ийг эхний рендерээс өмнө үүсгэнэ (дараа нь үүсгэвэл шейдер өнгийг ашиглахгүй)
function imesh(X, geo, mt, n, parent, col) { const m = new T.InstancedMesh(geo, mt, n); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; (parent || X.g).add(m); for (let i = 0; i < n; i++) hide(m, i); if (col) { const c = X.col(col); for (let i = 0; i < n; i++) m.setColorAt(i, c); } return m; }
function put(im, i, x, y, z, sx = 1, sy = 1, sz = 1, ry = 0) { _q.setFromAxisAngle(UPV, ry); _m4.compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz)); im.setMatrixAt(i, _m4); }
function hide(im, i) { _m4.makeScale(0, 0, 0); im.setMatrixAt(i, _m4); }
const U = (im) => { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; };
const upd = (...ims) => { for (const im of ims) U(im); }; // зөвхөн өөрчлөлтийн үед (tick-д U-г шууд дуудна)
// суурь нь y=0 дээр байх хайрцаг ба цилиндр геометр; mergeG — хэд хэдэн геометрийг нэг болгоно (нэг draw call)
const boxG = (w, h, d, x = 0, y = 0, z = 0) => { const g = new T.BoxGeometry(w, h, d); g.translate(x, y + h / 2, z); return g; };
const cylG = (r, h, x = 0, y = 0, z = 0, seg = 14, r2) => { const g = new T.CylinderGeometry(r, r2 ?? r, h, seg); g.translate(x, y + h / 2, z); return g; };
function mergeG(gs) {
  let nv = 0, ni = 0; for (const g of gs) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), idx = new Uint32Array(ni); let ov = 0, oi = 0;
  for (const g of gs) {
    const n = g.attributes.position.count; pos.set(g.attributes.position.array, ov * 3); nor.set(g.attributes.normal.array, ov * 3); if (g.attributes.uv) uv.set(g.attributes.uv.array, ov * 2);
    if (g.index) { const a = g.index.array; for (let k = 0; k < a.length; k++) idx[oi + k] = a[k] + ov; oi += a.length; } else { for (let k = 0; k < n; k++) idx[oi + k] = ov + k; oi += n; }
    ov += n; g.dispose();
  }
  const m = new T.BufferGeometry(); m.setAttribute("position", new T.BufferAttribute(pos, 3)); m.setAttribute("normal", new T.BufferAttribute(nor, 3)); m.setAttribute("uv", new T.BufferAttribute(uv, 2)); m.setIndex(new T.BufferAttribute(idx, 1)); return m;
}
// урьдчилан хуваарилсан буфертэй шугам: pline — Line, segs — LineSegments (тасархай байж болно)
function pline(X, n, hex, o = {}) {
  const g = new T.BufferGeometry(), a = new Float32Array(n * 3); g.setAttribute("position", new T.BufferAttribute(a, 3)); g.setDrawRange(0, 0);
  const ln = new T.Line(g, new T.LineBasicMaterial({ color: X.col(hex), transparent: o.op != null, opacity: o.op ?? 1, toneMapped: false })); ln.frustumCulled = false; ln.renderOrder = 2; (o.parent || X.g).add(ln);
  return { ln, a, n, set(pts) { const m = Math.min(n, pts.length); for (let i = 0; i < m; i++) { a[i * 3] = pts[i][0]; a[i * 3 + 1] = pts[i][1]; a[i * 3 + 2] = pts[i][2]; } g.attributes.position.needsUpdate = true; g.setDrawRange(0, m); }, count(m) { g.attributes.position.needsUpdate = true; g.setDrawRange(0, Math.min(n, m)); } };
}
function segs(X, n, hex, o = {}) {
  const g = new T.BufferGeometry(), a = new Float32Array(n * 6); g.setAttribute("position", new T.BufferAttribute(a, 3)); g.setDrawRange(0, 0);
  const mo = { color: X.col(hex), transparent: true, opacity: o.op ?? 1, toneMapped: false, depthWrite: false };
  const ln = new T.LineSegments(g, o.dash ? new T.LineDashedMaterial(Object.assign(mo, { dashSize: o.dash, gapSize: o.gap ?? o.dash * 0.7 })) : new T.LineBasicMaterial(mo));
  ln.frustumCulled = false; ln.renderOrder = 3; (o.parent || X.g).add(ln);
  return { ln, set(list) { const k = Math.min(n, list.length); for (let i = 0; i < k; i++) { a.set(list[i][0], i * 6); a.set(list[i][1], i * 6 + 3); } g.attributes.position.needsUpdate = true; g.setDrawRange(0, k * 2); if (o.dash) ln.computeLineDistances(); } };
}
// хөлтэй дэлгэц (X.screen): {g, scr}
function stand(X, w, h, y0, o = {}) {
  const g = new T.Group(), scr = X.screen(w, h, { px: o.px || 768, bg: o.bg || "#0b1220" });
  const back = X.rbox(w + 0.16, h + 0.16, 0.08, 0.03, "#1f2937", { r: 0.5 }); back.position.set(0, y0 - 0.08, -0.05); g.add(back);
  scr.mesh.position.set(0, y0 + h / 2, 0); g.add(scr.mesh);
  if (y0 > 0.05) { [-1, 1].forEach((s) => { const leg = X.cyl(0.04, 0.05, y0, "#475569", { m: 0.5 }); leg.position.set(s * w * 0.36, 0, -0.06); g.add(leg); }); }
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
// дугуй тэмдэг (Sprite): дугаар, дэвсгэр, хүрээний өнгө — зөвхөн өөрчлөгдөхөд дахин зурна
function badge(X, sz = 0.5) {
  const [cv, c] = canvas(96, 96), tex = ctex(cv), sp = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }));
  sp.scale.set(sz, sz, 1); sp.renderOrder = 6; X.g.add(sp);
  const B = { sp, k: "", set(t, bg, fg, ring) { const k = t + bg + fg + ring; if (k === B.k) return; B.k = k; c.clearRect(0, 0, 96, 96); c.beginPath(); c.arc(48, 48, 40, 0, TAU); c.fillStyle = bg; c.fill(); c.lineWidth = 8; c.strokeStyle = ring; c.stroke(); txt(c, t, 48, 50, { f: F(t.length > 2 ? 30 : 40, 800), c: fg, a: "center" }); tex.needsUpdate = true; } };
  return B;
}
// дугуй цэгийн текстур (Points)
function dotTex() { const [cv, c] = canvas(64, 64), gr = c.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.45, "rgba(255,255,255,.9)"); gr.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = gr; c.fillRect(0, 0, 64, 64); return ctex(cv); }
// хөдөлгөөнт усны гадаргуу (GLSL ES 1.0): долгионы хэв, гүн ба гүехэн өнгө, туяаны тусгал
const GLN = "float hh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }\nfloat vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hh(i), hh(i + vec2(1.0, 0.0)), f.x), mix(hh(i + vec2(0.0, 1.0)), hh(i + vec2(1.0, 1.0)), f.x), f.y); }\n";
function waterMat(X, o = {}) {
  return new T.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uDeep: { value: X.col(o.deep || "#1e4f8a") }, uShal: { value: X.col(o.shal || "#3f8fcf") }, uFoam: { value: X.col("#dbeafe") } },
    vertexShader: "varying vec2 vUv; varying vec3 vW;\nvoid main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: "uniform float uT; uniform vec3 uDeep, uShal, uFoam; varying vec2 vUv; varying vec3 vW;\n" + GLN +
      "void main(){ vec2 p = vW.xz * 2.2; float n = vn(p + vec2(uT * 0.35, uT * 0.18)) * 0.6 + vn(p * 2.3 - vec2(uT * 0.5, -uT * 0.2)) * 0.4;\n" +
      " float edge = min(vUv.y, 1.0 - vUv.y); vec3 c = mix(uShal, uDeep, smoothstep(0.02, 0.35, edge) * (0.75 + 0.25 * n));\n" +
      " float crest = smoothstep(0.72, 0.9, n); c = mix(c, uFoam, crest * 0.35 + (1.0 - smoothstep(0.0, 0.05, edge)) * 0.5);\n" +
      " gl_FragColor = linearToOutputTexel(vec4(c, 1.0)); }",
    toneMapped: false });
}
// суурь тавцан + дээд талын канвас текстур (газрын зураг): {top, tex}
function slab(X, w, d, cv, o = {}) {
  X.add(X.box(w + 0.24, 0.12, d + 0.24, o.edge || "#475569", { r: 0.8 }), 0, -0.12, 0);
  const tex = ctex(cv), top = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshStandardMaterial({ map: tex, roughness: 0.9 }));
  top.rotation.x = -Math.PI / 2; top.position.y = 0.003; top.receiveShadow = true; X.g.add(top); return { top, tex };
}
// энгийн барилгууд (Group): агуулах, үйлдвэр, дэлгүүр
function warehouse(X, w, d, h, c = "#cbd5e1", roof = "#334155") {
  const g = new T.Group(); g.add(X.box(w, h, d, c, { r: 0.7 })); const rf = X.box(w + 0.06, 0.05, d + 0.06, roof, { r: 0.6 }); rf.position.y = h; g.add(rf);
  for (let i = 0; i < 3; i++) { const dr = X.box(w * 0.18, h * 0.6, 0.02, "#64748b", { r: 0.5, m: 0.3 }); dr.position.set((i - 1) * w * 0.28, 0, d / 2 + 0.005); g.add(dr); }
  return g;
}
function factory(X, w, d, h, c = "#e2e8f0") {
  const g = new T.Group(); g.add(X.box(w, h, d, c, { r: 0.7 }));
  for (let i = 0; i < 3; i++) { const t = X.box(w / 3 - 0.02, h * 0.28, d, "#94a3b8", { r: 0.6 }); t.position.set((i - 1) * w / 3, h, 0); t.rotation.x = 0; t.scale.set(1, 1, 1); g.add(t); }
  const ch = X.cyl(w * 0.07, w * 0.09, h * 2.2, "#7f1d1d", { r: 0.6 }); ch.position.set(w * 0.38, 0, -d * 0.3); g.add(ch);
  return g;
}
function shop(X, w, d, h, aw = "#ef4444") {
  const g = new T.Group(); g.add(X.box(w, h, d, "#f8fafc", { r: 0.6 })); const a = X.box(w + 0.04, 0.05, 0.22, aw, { r: 0.5 }); a.position.set(0, h * 0.72, d / 2 + 0.1); g.add(a);
  const win = X.box(w * 0.7, h * 0.4, 0.02, "#93c5fd", { r: 0.1, m: 0.2 }); win.position.set(0, h * 0.12, d / 2 + 0.005); g.add(win); return g;
}

const M = {};

/* ======================= route — түгээлтийн маршрут (CVRPTW), Кларк–Райт, 2-opt ======================= */
M.route = (X) => {
  const P = X.p, KW = 24, KD = 11, SC = 0.655, NMX = 25, KMX = 6, T0 = 480, TE = 1080;
  const wx = (k) => (k - KW / 2) * SC, wz = (k) => (k - KD / 2) * SC;
  const VC = ["#2563eb", "#e11d48", "#16a34a", "#d97706", "#7c3aed", "#0891b2"], cV = VC.map((h) => X.col(h));
  const SOLN = { man: "Миний маршрут", nn: "Хамгийн ойр хөрш", cw: "Кларк–Райт", cw2: "Кларк–Райт + 2-opt" }, SH = { man: "Гараар", nn: "ОХ", cw: "КР", cw2: "КР+2opt" };
  const FE = 9.0, FF = 13.5, EF = 2.68, CF = 150000, CKM = 1200, CH = 18000; // л/100 км хоосон/бүтэн, кг CO₂/л, ₮/машин·өдөр, ₮/км, ₮/цаг
  const hm = (m) => { m = Math.round(fin(m)); return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`; };
  const ptr = ptrTrack(X), g8 = gate(8), cNar = X.col("#f97316"), cWide = X.col("#14b8a6"), cUn = X.col("#f8fafc");
  let seed = 1, N = 0, C = [], D = null, man = [[]], cr = 0, S = { nn: [], cw: [], cw2: [], mv: 0 }, savs = [], run = false, tc = T0, tEnd = T0, KF = [], kp = [], served = null, lateSet = new Set(), dirty = true, chk = null;

  /* ---- өгөгдөл: депо, хүргэх цэг (эрэлт, цагийн цонх, үйлчилгээ), зайн матриц ---- */
  function gen() {
    const r = rng(seed); N = clamp(Math.round(+P.n), 15, NMX); C = [{ x: 10.8, z: 5.4, q: 0, e: T0, l: TE, s: 0, nar: false }];
    const cl = [[3.5 + r() * 4, 2 + r() * 2.5], [15 + r() * 5, 1.8 + r() * 2.8], [7 + r() * 9, 7.6 + r() * 1.6]];
    for (let i = 1; i <= N; i++) {
      let x = 12, z = 5;
      for (let k = 0; k < 40; k++) { if (r() < 0.65) { const c = cl[(r() * 3) | 0]; x = c[0] + r.g() * 2.0; z = c[1] + r.g() * 1.3; } else { x = 1 + r() * 22; z = 1 + r() * 9; } x = clamp(x, 0.9, 23.1); z = clamp(z, 0.9, 10.1); if (C.every((p) => Math.hypot(p.x - x, p.z - z) > 1.0)) break; }
      const q = 40 + Math.round(r() * 30) * 10, nar = r() < 0.6; let e = T0 + 60, l = TE - 60;
      if (nar) { e = T0 + 30 * Math.floor(r() * 15); l = Math.min(e + 120, TE - 45); e = l - 120; }
      C.push({ x, z, q, e, l, s: 6 + q * 0.03, nar });
    }
    dist();
  }
  function dist() { const n1 = N + 1, kc = +P.kc; D = new Float64Array(n1 * n1); for (let i = 0; i < n1; i++) for (let j = 0; j < n1; j++) D[i * n1 + j] = kc * Math.hypot(C[i].x - C[j].x, C[i].z - C[j].z); }
  const d = (i, j) => D[i * (N + 1) + j];

  /* ---- маршрутын үнэлгээ: даац, цагийн цонх (хатуу), ээлж, ачааллаас хамаарах түлш ---- */
  function evalR(r, kf) {
    const v = Math.max(1e-3, +P.v / 60), Q = Math.max(1, +P.Q); let load = 0; for (const i of r) load += C[i].q;
    let t = r.length ? Math.max(T0, C[r[0]].e - d(0, r[0]) / v) : T0, km = 0, late = 0, nl = 0, wait = 0, fuel = 0, prev = 0, L0 = load; const st = t;
    if (kf) kf.push([t, 0]);
    for (const i of r) {
      const dd = d(prev, i); km += dd; fuel += dd * (FE + (FF - FE) * clamp(L0 / Q, 0, 1.5)) / 100; t += dd / v; if (kf) kf.push([t, i]);
      if (t < C[i].e) { wait += C[i].e - t; t = C[i].e; } if (t > C[i].l + 1e-6) { late += t - C[i].l; nl++; }
      t += C[i].s; if (kf) kf.push([t, i]); L0 -= C[i].q; prev = i;
    }
    if (r.length) { const dd = d(prev, 0); km += dd; fuel += dd * FE / 100; t += dd / v; if (kf) kf.push([t, 0]); }
    const ot = Math.max(0, t - TE);
    return { km, late, nl, wait, load, over: Math.max(0, load - Q), fuel, co2: fuel * EF, st, end: t, dur: r.length ? t - st : 0, ot, ok: load <= Q + 1e-9 && !nl && ot < 1e-6 };
  }
  function sumSol(R) {
    const Q = Math.max(1, +P.Q), s = { km: 0, veh: 0, load: 0, late: 0, nl: 0, co2: 0, dur: 0, over: 0, ot: 0, wait: 0, served: 0, ok: true };
    for (const r of R) { if (!r.length) continue; const e = evalR(r); s.veh++; s.km += e.km; s.load += e.load; s.late += e.late; s.nl += e.nl; s.co2 += e.co2; s.dur += e.dur; s.over += e.over; s.ot += e.ot; s.wait += e.wait; s.served += r.length; if (!e.ok) s.ok = false; }
    s.lf = s.veh ? s.load / (s.veh * Q) * 100 : 0; s.cost = CF * s.veh + CKM * s.km + CH * s.dur / 60; s.uns = N - s.served; if (s.uns || s.veh > KMX) s.ok = false; return s;
  }

  /* ---- алгоритмууд ---- */
  // Соломоны хамгийн ойр хөрш: c = 0.5·t_ij + 0.3·(хүлээлт) + 0.2·(хаагдах хүртэлх нөөц хугацаа)
  function nn() {
    const v = Math.max(1e-3, +P.v / 60), Q = +P.Q, un = new Set(); for (let i = 1; i <= N; i++) un.add(i); const R = [];
    while (un.size && R.length < 14) {
      const r = []; let t = T0, load = 0, cur = 0;
      for (;;) {
        let bj = -1, bc = Infinity;
        for (const j of un) { if (load + C[j].q > Q) continue; const arr = t + d(cur, j) / v; if (arr > C[j].l) continue; const st = Math.max(arr, C[j].e); if (st + C[j].s + d(j, 0) / v > TE) continue; const c = 0.5 * d(cur, j) / v + 0.3 * (st - t) + 0.2 * (C[j].l - arr); if (c < bc) { bc = c; bj = j; } }
        if (bj < 0) break; const arr = t + d(cur, bj) / v; t = Math.max(arr, C[bj].e) + C[bj].s; load += C[bj].q; cur = bj; r.push(bj); un.delete(bj);
      }
      if (!r.length) break; R.push(r);
    }
    return R;
  }
  // Кларк–Райтын зэрэгцээ хувилбар: s_ij буурах дарааллаар, i ба j маршрутын төгсгөлд байвал нийлүүлж даац, цонхыг шалгана
  function cw() {
    const R = [], where = new Int16Array(N + 1).fill(-1); for (let i = 1; i <= N; i++) { R.push([i]); where[i] = R.length - 1; }
    savs = []; for (let i = 1; i <= N; i++) for (let j = i + 1; j <= N; j++) { const s = d(0, i) + d(0, j) - d(i, j); if (s > 1e-9) savs.push([s, i, j]); }
    savs.sort((a, b) => b[0] - a[0]);
    for (const [, i, j] of savs) {
      const a = where[i], b = where[j]; if (a === b || a < 0 || b < 0) continue;
      const A = R[a], B = R[b], ae = A[A.length - 1] === i, as = A[0] === i, bs = B[0] === j, be = B[B.length - 1] === j; if (!(ae || as) || !(bs || be)) continue;
      const cand = []; if (ae && bs) cand.push(A.concat(B)); if (be && as) cand.push(B.concat(A)); if (ae && be) cand.push(A.concat(B.slice().reverse())); if (as && bs) cand.push(A.slice().reverse().concat(B));
      let best = null, bd = Infinity; for (const c of cand) { const e = evalR(c); if (e.ok && e.km < bd) { bd = e.km; best = c; } }
      if (!best) continue; R[a] = best; R[b] = null; for (const k of best) where[k] = a;
    }
    return R.filter(Boolean);
  }
  // 2-opt (Croes 1958): (a,b),(c,e) нумуудыг (a,c),(b,e)-ээр сольж b…c хэсгийг урвуулна; Δ < 0 ба цонх зөрчихгүй бол хүлээж авна
  function twoOpt(R0) {
    let mv = 0; const R = R0.map((r) => r.slice());
    for (const r of R) { let imp = true, it = 0;
      while (imp && it++ < 80) { imp = false; const n = r.length;
        for (let i = 0; i < n - 1 && !imp; i++) for (let k = i + 1; k < n && !imp; k++) {
          const a = i ? r[i - 1] : 0, b = r[i], c = r[k], e = k < n - 1 ? r[k + 1] : 0, dl = d(a, c) + d(b, e) - d(a, b) - d(c, e);
          if (dl < -1e-7) { const nr = r.slice(0, i).concat(r.slice(i, k + 1).reverse(), r.slice(k + 1)); if (evalR(nr).ok || !evalR(r).ok && evalR(nr).late <= evalR(r).late) { r.splice(0, n, ...nr); imp = true; mv++; } }
        } } }
    return { R, mv };
  }
  function solve() { S.nn = nn(); S.cw = cw(); const o = twoOpt(S.cw); S.cw2 = o.R; S.mv = o.mv; }
  const curR = () => P.sol === "man" ? man : S[P.sol] || [];

  /* ---- 3D: хотын зураг, депо, барилгууд, цэг, тэмдэг, маршрут, машин, диспетчерийн дэлгэц ---- */
  const CWp = 1600, CHp = Math.round(1600 * KD / KW), PX = CWp / KW, [mcv, mc] = canvas(CWp, CHp);
  (function () {
    const c = mc, r = rng(77); c.fillStyle = "#e9e5da"; c.fillRect(0, 0, CWp, CHp);
    for (let gx = 0; gx < KW; gx++) for (let gz = 0; gz < KD; gz++) { const k = 214 + ((r() * 22) | 0); c.fillStyle = `rgb(${k},${k - 6},${k - 16})`; c.fillRect(gx * PX + 6, gz * PX + 6, PX - 12, PX - 12); }
    [[1.6, 6.6, 3.2, 2.1], [17.2, 6.2, 2.6, 1.6], [9.2, 0.8, 2.2, 1.3]].forEach(([x, z, w, h]) => { c.fillStyle = "#b9d8a8"; rr(c, x * PX, z * PX, w * PX, h * PX, 16); c.fill(); });
    c.strokeStyle = "#ffffff"; c.lineWidth = 8; for (let x = 0; x <= KW; x++) { c.beginPath(); c.moveTo(x * PX, 0); c.lineTo(x * PX, CHp); c.stroke(); } for (let z = 0; z <= KD; z++) { c.beginPath(); c.moveTo(0, z * PX); c.lineTo(CWp, z * PX); c.stroke(); }
    c.strokeStyle = "#7cb4e0"; c.lineWidth = 34; c.lineCap = "round"; c.beginPath(); for (let i = 0; i <= 80; i++) { const x = i / 80 * KW, z = 10.25 - 0.55 * Math.sin(x * 0.42) - 0.02 * x; i ? c.lineTo(x * PX, z * PX) : c.moveTo(x * PX, z * PX); } c.stroke();
    c.strokeStyle = "#f6cf5a"; c.lineWidth = 16; [[0, 5.4, KW, 5.4], [10.8, 0, 10.8, KD], [4, 0, 4, KD], [18, 0, 18, KD]].forEach(([a, b, e, f]) => { c.beginPath(); c.moveTo(a * PX, b * PX); c.lineTo(e * PX, f * PX); c.stroke(); });
    c.strokeStyle = "#f2b84b"; c.lineWidth = 12; rr(c, 1.5 * PX, 1.2 * PX, 21 * PX, 8.2 * PX, 90); c.stroke();
    c.strokeStyle = "#475569"; c.lineWidth = 6; c.setLineDash([22, 12]); c.beginPath(); c.moveTo(0, 3.0 * PX); c.lineTo(CWp, 3.0 * PX); c.stroke(); c.setLineDash([]);
    txt(c, "Төв өргөн чөлөө", 15.0 * PX, 5.4 * PX - 22, { f: F(24, 800), c: "#7c5d10", halo: "#fff7e0", hw: 6 }); txt(c, "Төмөр зам", 1.0 * PX, 3.0 * PX - 22, { f: F(22, 700), c: "#334155", halo: "#ffffff" });
    txt(c, "Гол", 20.6 * PX, 9.7 * PX, { f: F(24, 800), c: "#1e5fa0", halo: "#ffffff" }); txt(c, "Цагираг зам", 18.3 * PX, 1.2 * PX - 22, { f: F(22, 700), c: "#7c5d10", halo: "#ffffff" });
    c.fillStyle = "#0f172a"; c.fillRect(0.6 * PX, 10.45 * PX, 2 * PX, 8); txt(c, "0 — 2 км", 0.6 * PX, 10.45 * PX - 18, { f: F(22, 800) }); txt(c, "Х ↑", 23.2 * PX, 0.55 * PX, { f: F(26, 800), a: "center" });
  })();
  const base = slab(X, KW * SC, KD * SC, mcv);
  // хотын барилгууд: блок бүрийн төвд намхан байшин (хүргэх цэгийн ойрхныг нууна)
  const NB = 150, bIM = imesh(X, boxG(1, 1, 1), own(X, "#ffffff", { r: 0.75 }), NB, null, "#d4d4d8"), BL = [];
  { const r = rng(91); for (let i = 0; i < NB; i++) { const gx = (r() * KW) | 0, gz = (r() * KD) | 0; BL.push({ x: gx + 0.5 + (r() - 0.5) * 0.3, z: gz + 0.5 + (r() - 0.5) * 0.3, w: 0.35 + r() * 0.35, h: 0.06 + r() * r() * 0.5, c: 0.72 + r() * 0.2 }); } }
  X.tag(bIM, "Хотын барилгажсан хэсэг");
  const dep = warehouse(X, 1.1, 0.72, 0.42, "#cbd5e1", "#1e3a8a"); X.add(dep, wx(10.8), 0, wz(5.4) - 0.1); X.tag(dep, "Түгээлтийн төв (депо) — товшвол одоогийн маршрутыг хааж дараагийн машиныг эхлүүлнэ", () => newVeh());
  const bar = imesh(X, boxG(0.16, 1, 0.16), own(X, "#ffffff", { r: 0.45 }), NMX, null, "#14b8a6"), disc = imesh(X, cylG(0.24, 0.035, 0, 0, 0, 20), own(X, "#ffffff", { r: 0.5 }), NMX, null, "#f8fafc");
  X.tag(bar, "Хүргэх цэг (баганын өндөр = эрэлт, улбар шар — 2 цагийн цонх, ногоон — өргөн цонх) — дарж маршрутад нэмнэ", () => { const h = ptr.hit(bar); if (h) tapC(h.instanceId + 1); });
  const bdg = Array.from({ length: NMX }, (_, j) => { const b = badge(X, 0.52); X.tag(b.sp, "", () => tapC(j + 1)); return b; });
  const MXS = NMX + KMX * 2 + 4, rib = imesh(X, new T.BoxGeometry(1, 1, 1), own(X, "#ffffff", { r: 0.4 }), MXS, null, "#2563eb");
  const arG = new T.ConeGeometry(0.075, 0.2, 10); arG.rotateZ(-Math.PI / 2); const arw = imesh(X, arG, own(X, "#ffffff", { r: 0.4 }), MXS, null, "#2563eb");
  const ghost = segs(X, MXS, "#a855f7", { dash: 0.14, gap: 0.1, op: 0.95 });
  const vB = imesh(X, boxG(0.4, 0.2, 0.24, -0.06, 0.07, 0), own(X, "#ffffff", { r: 0.45 }), KMX, null, "#2563eb"), vC = imesh(X, boxG(0.15, 0.17, 0.24, 0.21, 0.07, 0), X.mat("#e2e8f0", { r: 0.3, m: 0.2 }), KMX);
  const vW = imesh(X, mergeG([-0.17, 0.17].flatMap((x) => [-0.12, 0.12].map((z) => { const g = new T.CylinderGeometry(0.055, 0.055, 0.05, 12); g.rotateX(Math.PI / 2); g.translate(x, 0.055, z); return g; }))), X.mat("#111827", { r: 0.8 }), KMX);
  const vRy = new Float32Array(KMX); for (let k = 0; k < KMX; k++) vB.setColorAt(k, cV[k]); X.tag(vB, "Хүргэлтийн фургон (өнгө = маршрут)");
  const hmi = stand(X, 5.0, 1.85, 0.1, { px: 1000 }); X.add(hmi.g, 4.6, 0, -KD * SC / 2 - 0.02); X.tag(hmi.scr.mesh, "Диспетчерийн дэлгэц: машин бүрийн ачаалал, зай, цагийн хуваарь");
  X.label("Депо", [wx(10.8), 0.95, wz(5.4)]); const lblK = X.label("", [-4.6, 0.7, -3.4], { cls: "big" });

  function paintCity() {
    let k = 0; for (const b of BL) { const near = C.some((p) => Math.hypot(p.x - b.x, p.z - b.z) < 0.75); if (near) { hide(bIM, k); } else { put(bIM, k, wx(b.x), 0, wz(b.z), b.w * SC, b.h, b.w * SC); _c.setRGB(b.c, b.c, b.c * 1.02); bIM.setColorAt(k, _c); } k++; }
    upd(bIM);
  }
  function assign() { const a = new Int8Array(N + 1).fill(-1); curR().forEach((r, k) => r.forEach((i) => { if (i <= N) a[i] = k; })); return a; }
  function paintPins() {
    const asg = assign(); lateSet = new Set(); curR().forEach((r) => { const v = Math.max(1e-3, +P.v / 60); let t = r.length ? Math.max(T0, C[r[0]].e - d(0, r[0]) / v) : T0, prev = 0; for (const i of r) { t += d(prev, i) / v; if (t < C[i].e) t = C[i].e; if (t > C[i].l + 1e-6) lateSet.add(i); t += C[i].s; prev = i; } });
    for (let j = 0; j < NMX; j++) {
      const i = j + 1, b = bdg[j]; if (i > N) { hide(bar, j); hide(disc, j); b.sp.visible = false; continue; }
      const c = C[i], x = wx(c.x), z = wz(c.z), h = 0.12 + c.q / 340 * 0.5, k = asg[i];
      put(bar, j, x, 0.035, z, 1, h, 1); bar.setColorAt(j, c.nar ? cNar : cWide); put(disc, j, x, 0.004, z); disc.setColorAt(j, k >= 0 ? cV[k % KMX] : cUn);
      b.sp.visible = true; b.sp.position.set(x, 0.035 + h + 0.33, z); b.sp.userData.tag = `№${i}: ${c.q} кг, цонх ${hm(c.e)}–${hm(c.l)}, үйлчилгээ ${nf(c.s, 0)} мин${k >= 0 ? ` · М${k + 1}` : ""}`;
      b.set(String(i), k >= 0 ? VC[k % KMX] : "#ffffff", k >= 0 ? "#ffffff" : "#0f172a", lateSet.has(i) ? "#dc2626" : served && served[i] ? "#22c55e" : "#0f172a");
    }
    upd(bar, disc);
  }
  function routeSegs(R) { const out = []; R.forEach((r, k) => { if (!r.length) return; const p = [0, ...r]; if (!(P.sol === "man" && k === cr && !run)) p.push(0); for (let a = 1; a < p.length; a++) out.push([p[a - 1], p[a], k]); }); return out; }
  function paintRoutes() {
    const L0 = routeSegs(curR()); let n = 0;
    for (const [a, b, k] of L0) { if (n >= MXS) break; const x1 = wx(C[a].x), z1 = wz(C[a].z), x2 = wx(C[b].x), z2 = wz(C[b].z), len = Math.hypot(x2 - x1, z2 - z1); if (len < 1e-4) continue; const ry = Math.atan2(-(z2 - z1), x2 - x1), y = 0.05 + k * 0.006;
      put(rib, n, (x1 + x2) / 2, y, (z1 + z2) / 2, len, 0.03, 0.1, ry); rib.setColorAt(n, cV[k % KMX]); put(arw, n, lerp(x1, x2, 0.55), y + 0.03, lerp(z1, z2, 0.55), 1, 1, 1, ry); arw.setColorAt(n, cV[k % KMX]); n++; }
    for (let i = n; i < MXS; i++) { hide(rib, i); hide(arw, i); } upd(rib, arw);
    ghost.ln.visible = !!P.ov && P.sol !== "cw2"; if (ghost.ln.visible) ghost.set(routeSegs(S.cw2).map(([a, b]) => [[wx(C[a].x), 0.1, wz(C[a].z)], [wx(C[b].x), 0.1, wz(C[b].z)]]));
  }
  function parkVans() { for (let k = 0; k < KMX; k++) { const x = wx(10.8) - 0.75 + k * 0.3, z = wz(5.4) + 0.72; put(vB, k, x, 0, z, 1, 1, 1, Math.PI / 2); put(vC, k, x, 0, z, 1, 1, 1, Math.PI / 2); put(vW, k, x, 0, z, 1, 1, 1, Math.PI / 2); } upd(vB, vC, vW); }
  function drawHMI() {
    dirty = false; const R = curR(), s = sumSol(R), Q = +P.Q;
    hmi.scr.set((c, W, H) => {
      txt(c, "ТҮГЭЭЛТИЙН ДИСПЕТЧЕР · TMS", 24, 34, { f: F(30, 800), c: "#93c5fd" }); txt(c, run ? `Цаг ${hm(tc)}` : SOLN[P.sol], W - 24, 34, { f: F(30, 800), c: "#fde68a", a: "right" });
      const hd = ["Машин", "Цэг", "Ачаа, кг (%)", "Зай, км", "Хуваарь", "Төлөв"], xs = [24, 150, 250, 470, 600, 790];
      hd.forEach((h, i) => txt(c, h, xs[i], 82, { f: F(21, 700), c: "#94a3b8" }));
      let row = 0; R.forEach((r, k) => { if (!r.length || row >= 6) return; const e = evalR(r), y = 122 + row * 40;
        c.fillStyle = VC[k % KMX]; c.fillRect(xs[0], y - 12, 22, 24); txt(c, `М${k + 1}`, xs[0] + 32, y, { f: F(24, 800), c: "#e2e8f0" }); txt(c, String(r.length), xs[1], y, { f: F(24, 700), c: "#e2e8f0" });
        txt(c, `${grp(e.load)} (${nf(e.load / Q * 100, 0)})`, xs[2], y, { f: F(24, 700), c: e.over > 0 ? "#fca5a5" : "#e2e8f0" }); txt(c, nf(e.km, 1), xs[3], y, { f: F(24, 700), c: "#e2e8f0" });
        txt(c, `${hm(e.st)}–${hm(e.end)}`, xs[4], y, { f: F(24, 700), c: e.ot > 0 ? "#fca5a5" : "#e2e8f0" }); txt(c, e.ok ? "✓ боломжит" : e.over > 0 ? "даац хэтэрсэн" : e.nl ? `${e.nl} цэг хоцорсон` : "ээлж хэтэрсэн", xs[5], y, { f: F(22, 800), c: e.ok ? "#86efac" : "#fca5a5" }); row++; });
      if (!row) txt(c, P.sol === "man" ? "Цэгүүдийг дарж (эсвэл жагсаалтын «+» товчоор) маршрут зохионо уу" : "Шийд алга", W / 2, H / 2, { f: F(24, 700), c: "#64748b", a: "center" });
      txt(c, `Нийт ${nf(s.km, 1)} км · ${s.veh} машин · ачаалал ${nf(s.lf, 0)} % · CO₂ ${nf(s.co2, 0)} кг · ${mnt(s.cost)}`, 24, H - 26, { f: F(23, 700), c: s.ok ? "#cbd5e1" : "#fecaca" });
    });
    setL(lblK, `${SH[P.sol]}: ${nf(s.km, 1)} км · ${s.veh} машин`);
  }
  // захиалгын жагсаалт (хажуугийн самбар): товшиж нэмэх хувилбар — гар, дэлгэц уншигчид
  function drawUI() {
    const asg = assign(), rows = [];
    for (let i = 1; i <= N; i++) { const c = C[i], k = asg[i];
      rows.push(`<tr><td style="padding:3px 6px;font-weight:800">${i}</td><td style="padding:3px 6px">${c.q}</td><td style="padding:3px 6px;color:${c.nar ? "#c2410c" : "#0f766e"}">${esc(hm(c.e))}–${esc(hm(c.l))}</td><td style="padding:3px 6px">${k >= 0 ? `<b style="color:${VC[k % KMX]}">М${k + 1}</b>` : "—"}</td><td style="padding:2px 4px;text-align:right"><button type="button" data-c="${i}" aria-label="${i}-р цэгийг одоогийн маршрутад нэмэх" style="min-width:40px;min-height:32px;border:1px solid #cbd5e1;border-radius:8px;background:${k >= 0 ? "#f1f5f9" : "#fff"};font-weight:800;cursor:pointer">${k >= 0 ? "✓" : "+"}</button></td></tr>`); }
    const box = X.ui(`<div style="font-weight:800;margin:2px 0 6px">Захиалгын жагсаалт · одоогийн машин: <span style="color:${VC[cr % KMX]}">М${cr + 1}</span></div><div style="max-height:240px;overflow:auto;border:1px solid #e2e8f0;border-radius:10px"><table style="width:100%;border-collapse:collapse;font-size:12.5px;font-variant-numeric:tabular-nums"><thead><tr style="background:#f1f5f9;text-align:left"><th style="padding:4px 6px">№</th><th style="padding:4px 6px">кг</th><th style="padding:4px 6px">Цонх</th><th style="padding:4px 6px">Машин</th><th></th></tr></thead><tbody>${rows.join("")}</tbody></table></div>`);
    box.onclick = (e) => { const b = e.target.closest && e.target.closest("button[data-c]"); if (b) { tapC(+b.dataset.c); X.sync(); } };
  }
  function refresh() { paintPins(); paintRoutes(); drawUI(); dirty = true; if (!run) parkVans(); }

  /* ---- гараар маршрут зохиох ---- */
  function tapC(i) {
    if (!(i >= 1 && i <= N)) return;
    if (run) { X.note("Хуваарь гүйж байна — эхлээд зогсооно уу", true); return; }
    if (P.sol !== "man") { X.setParam("sol", "man"); }
    const k = man.findIndex((r) => r.includes(i));
    if (k >= 0) { const r = man[k]; if (r[r.length - 1] === i) { r.pop(); cr = k; X.note(`№${i}-г М${k + 1}-ийн маршрутаас хасав`); } else X.note(`№${i} аль хэдийн М${k + 1}-ийн маршрутад байна (зөвхөн сүүлийн цэгийг хасна)`, true); refresh(); return; }
    const r = man[cr], prev = r.length ? r[r.length - 1] : 0; r.push(i); X.step(0); if (r.length >= 3) X.step(1);
    const e = evalR(r), sij = prev ? d(0, prev) + d(0, i) - d(prev, i) : 0;
    X.note(`М${cr + 1} ← №${i}: ${nf(d(prev, i), 1)} км${prev ? `, хэмнэлт s(${prev},${i}) = ${nf(sij, 1)} км` : ""}; ачаа ${grp(e.load)}/${grp(+P.Q)} кг${e.over > 0 ? " — ДААЦ ХЭТЭРЛЭЭ" : ""}${e.nl ? ` — ${e.nl} цэгт хоцорно` : ""}`, e.over > 0 || e.nl > 0);
    refresh();
  }
  function newVeh() {
    if (run) return; if (P.sol !== "man") X.setParam("sol", "man");
    if (!man[cr].length) { X.note(`М${cr + 1}-д цэг алга — эхлээд цэг нэмнэ үү`, true); return; }
    const k = man.findIndex((r) => !r.length); if (k >= 0) { cr = k; } else if (man.length < KMX) { man.push([]); cr = man.length - 1; } else { X.note(`Машины тоо дээд хэмжээндээ (${KMX})`, true); return; }
    X.note(`М${cr + 1}-ийн маршрут эхэллээ`); refresh();
  }
  function check() {
    X.step(2); const s = sumSol(man), ref = sumSol(S.cw2), iss = [];
    man.forEach((r, k) => { if (!r.length) return; const e = evalR(r); if (e.over > 0) iss.push(`М${k + 1}: даац ${grp(e.over)} кг хэтэрсэн`); if (e.nl) iss.push(`М${k + 1}: ${e.nl} цэгт ${nf(e.late, 0)} мин хоцорсон`); if (e.ot > 0) iss.push(`М${k + 1}: ээлж ${nf(e.ot, 0)} мин хэтэрсэн`); });
    if (s.uns) iss.push(`${s.uns} цэг оноогдоогүй`);
    const gap = ref.km > 0 && s.km > 0 ? (s.km / ref.km - 1) * 100 : NaN;
    let sc = 0; if (!s.uns) sc += 25; if (!s.over) sc += 20; if (!s.nl && !s.ot) sc += 25; if (!s.uns && Number.isFinite(gap)) sc += Math.round(30 * clamp(1 - Math.max(0, gap) / 25, 0, 1));
    chk = { sc, gap }; row("man", s);
    X.result(`<b>CVRPTW шалгалт — ${s.ok ? "боломжит шийд ✓" : "зөрчилтэй ✗"}:</b> ${s.veh} машин, ${nf(s.km, 1)} км, дундаж ачаалал ${nf(s.lf, 0)} %, хүлээлт ${nf(s.wait, 0)} мин, CO₂ ${nf(s.co2, 1)} кг, зардал ${mnt(s.cost)}.${iss.length ? ` Зөрчил: ${esc(iss.join("; "))}.` : ""} Жишиг (КР + 2-opt): ${sumSol(S.cw2).veh} машин, ${nf(ref.km, 1)} км → зөрүү <b>${Number.isFinite(gap) ? (gap >= 0 ? "+" : "") + nf(gap, 1) + " %" : "—"}</b>. Оноо: <b>${sc}/100</b>.`);
  }
  function row(k, s) { X.row([SOLN[k], s.veh, +nf(s.km, 1), +nf(s.lf, 1), +nf(s.late, 0), +nf(s.dur / 60, 2), +nf(s.co2, 1), +nf(s.cost / 1000, 0)]); }

  /* ---- хуваарийн хөдөлгөөнт дүрслэл (цаг–байрлал) ---- */
  function startRun() {
    const R = curR(); KF = []; kp = []; tEnd = T0; let st = TE;
    R.forEach((r, k) => { if (!r.length || k >= KMX) return; const kf = []; evalR(r, kf); KF[k] = kf; kp[k] = 0; tEnd = Math.max(tEnd, kf[kf.length - 1][0]); st = Math.min(st, kf[0][0]); });
    if (!KF.some(Boolean)) { X.note("Харуулах маршрут алга", true); return false; }
    served = new Uint8Array(N + 1); tc = Math.min(st, T0); run = true; X.act("run", { n: "Зогсоох", on: true, icon: "pause" }); paintRoutes(); return true;
  }
  function stopRun(done) { run = false; X.act("run", { n: "Хуваарийг гүйлгэх", on: false, icon: "play" }); if (done) { X.step(5); const s = sumSol(curR()); X.note(`${SOLN[P.sol]}: бүх машин ${hm(tEnd)}-д депод буцав · ${nf(s.km, 1)} км, CO₂ ${nf(s.co2, 1)} кг`); } parkVans(); paintRoutes(); paintPins(); dirty = true; }
  function moveVans() {
    for (let k = 0; k < KMX; k++) {
      const kf = KF[k]; if (!kf) { hide(vB, k); hide(vC, k); hide(vW, k); continue; }
      let i = kp[k]; while (i < kf.length - 2 && kf[i + 1][0] <= tc) { i++; const nd = kf[i][1]; if (nd && !served[nd] && i % 2 === 1) { served[nd] = 1; paintPins(); } } kp[k] = i;
      const a = kf[i], b = kf[Math.min(i + 1, kf.length - 1)], f = b[0] > a[0] ? clamp((tc - a[0]) / (b[0] - a[0]), 0, 1) : 1;
      const x1 = wx(C[a[1]].x), z1 = wz(C[a[1]].z), x2 = wx(C[b[1]].x), z2 = wz(C[b[1]].z); let ry = vRy[k];
      if (a[1] !== b[1]) { ry = Math.atan2(-(z2 - z1), x2 - x1); vRy[k] = ry; }
      const x = lerp(x1, x2, f) + (a[1] === b[1] ? 0.22 : 0), z = lerp(z1, z2, f) + (a[1] === b[1] ? 0.22 : 0);
      put(vB, k, x, 0.02, z, 1, 1, 1, ry); put(vC, k, x, 0.02, z, 1, 1, 1, ry); put(vW, k, x, 0.02, z, 1, 1, 1, ry);
    }
    U(vB); U(vC); U(vW);
  }

  function setChart() {
    const cv = P.cv; X.bars(null);
    if (cv === "cmp") { X.chartCfg({ x: "Шийд", y: "Нийт зай, км", type: "line", series: [{ n: "км" }], lines: [], xr: null, yr: null, logy: false });
      X.bars(["man", "nn", "cw", "cw2"].map((k) => [SH[k], +nf(sumSol(k === "man" ? man : S[k]).km, 1), k === "man" ? "#64748b" : k === "nn" ? "#0891b2" : k === "cw" ? "#2563eb" : "#7c3aed"])); return; }
    if (cv === "load") { const R = curR(); X.chartCfg({ x: "Машин", y: "Ачаалал, % (даацаас)", type: "line", series: [{ n: "%" }], lines: [{ y: 100, n: "Даац", c: "#dc2626" }], xr: null, yr: null, logy: false });
      const b = []; R.forEach((r, k) => { if (r.length) b.push([`М${k + 1}`, +nf(evalR(r).load / +P.Q * 100, 1), VC[k % KMX]]); }); X.bars(b.length ? b : [["—", 0]]); return; }
    if (cv === "td") { const R = curR(); X.chartCfg({ x: "Цаг", y: "Хуримтлагдсан зай, км", type: "line", series: VC.map((c, k) => ({ n: R[k] && R[k].length ? `М${k + 1}` : "", c })), lines: [{ x: TE / 60, n: "Ээлж дуусах", c: "#dc2626" }], xr: [8, 19], yr: null, logy: false });
      R.forEach((r, k) => { if (!r.length || k >= KMX) return; const kf = []; evalR(r, kf); let km = 0; const pts = [[+(kf[0][0] / 60).toFixed(3), 0]]; for (let i = 1; i < kf.length; i++) { km += d(kf[i - 1][1], kf[i][1]); pts.push([+(kf[i][0] / 60).toFixed(3), +km.toFixed(2)]); } X.plotSet(k, pts); }); return; }
    X.chartCfg({ x: "Хосын эрэмбэ (буурах)", y: "Хэмнэлт s_ij, км", type: "line", series: [{ n: "s_ij = d0i + d0j − dij", c: "#2563eb" }], lines: [], xr: null, yr: null, logy: false });
    X.plotSet(0, savs.slice(0, 120).map((s, i) => [i + 1, +s[0].toFixed(2)]));
  }
  function rebuild(keep) { stopRun(false); gen(); solve(); if (!keep) { man = [[]]; cr = 0; } else { man = man.map((r) => r.filter((i) => i <= N)); if (!man.length) man = [[]]; cr = Math.min(cr, man.length - 1); } served = null; paintCity(); refresh(); setChart(); }

  const I = {
    title: "Түгээлтийн маршрут (CVRPTW): гараар зохиосон маршрутыг Кларк–Райтын хэмнэлт, 2-opt-той харьцуулах",
    goal: "Хотын түгээлтийн төвөөс (депо) <b>15–25 цэгт</b> өдрийн хүргэлтийг даацтай (Q) ба <b>цагийн цонхтой</b> машинуудаар хуваарилж маршрут зохиох; маршрут бүрийг <b>CVRPTW</b>-ийн нөхцөлөөр (даац, хатуу цонх, ээлж) шалгах; <b>Кларк–Райтын хэмнэлт</b> s<sub>ij</sub> = d<sub>0i</sub> + d<sub>0j</sub> − d<sub>ij</sub>, <b>2-opt</b> ба хамгийн ойр хөршийн шийдтэй нийт км, машины тоо, ачаалал, хоцролт, <b>CO₂</b>, өдрийн зардлаар харьцуулах.",
    kit: ["Түгээлтийн бүсийн дижитал зураг (GIS), замын тойруулгын коэффициент", "Захиалгын жагсаалт: эрэлт (кг), цагийн цонх, үйлчилгээний хугацаа", "1.5 т хүртэл даацтай хүргэлтийн фургон, 6 хүртэл", "Тээврийн удирдлагын систем (TMS) — маршрутын модуль", "GPS трекер, тахограф, түлшний карт"],
    theory: "<p><b>CVRPTW:</b> min Σ<sub>k</sub>Σ<sub>ij</sub> c<sub>ij</sub>x<sub>ijk</sub>; хэрэглэгч бүрт яг нэг машин; Σ<sub>i∈k</sub> q<sub>i</sub> ≤ Q; үйлчилгээ эхлэх агшин a<sub>i</sub> ≤ s<sub>i</sub> ≤ b<sub>i</sub> (эрт ирвэл хүлээнэ, хожуу бол зөрчил); s<sub>j</sub> ≥ s<sub>i</sub> + τ<sub>i</sub> + t<sub>ij</sub>; ээлж хаагдахаас (18:00) өмнө депод буцна. Зай d<sub>ij</sub> = k<sub>c</sub>·‖p<sub>i</sub> − p<sub>j</sub>‖, k<sub>c</sub> — замын тойруулгын коэффициент (хотод ≈ 1.2–1.4), t<sub>ij</sub> = d<sub>ij</sub>/v.</p>" +
      "<p><b>Кларк–Райт (1964), зэрэгцээ хувилбар:</b> цэг бүрийг тусдаа маршрут (0–i–0) гэж эхэлж хэмнэлт s<sub>ij</sub> = d<sub>0i</sub> + d<sub>0j</sub> − d<sub>ij</sub>-ийг буурах дарааллаар авна; i ба j нь өөр маршрутын төгсгөлд байгаа бөгөөд нийлүүлсэн маршрут даац, цонх, ээлжийг хангавал нэгтгэнэ.</p>" +
      "<p><b>2-opt (Croes 1958):</b> (a,b), (c,e) нумыг (a,c), (b,e)-ээр сольж b…c хэсгийг урвуулна; Δ = d<sub>ac</sub> + d<sub>be</sub> − d<sub>ab</sub> − d<sub>ce</sub> &lt; 0 ба цонх зөрчихгүй бол хүлээж авна (цагийн цонхтой үед урвуулалт хоцролт үүсгэж болно). <b>Хамгийн ойр хөрш</b> (Solomon 1987): c<sub>ij</sub> = δ<sub>1</sub>t<sub>ij</sub> + δ<sub>2</sub>·хүлээлт + δ<sub>3</sub>·(b<sub>j</sub> − ирэх цаг).</p>" +
      "<p><b>Түлш, CO₂:</b> ачааллаас хамаарах зарцуулалт f = f<sub>0</sub> + (f<sub>1</sub> − f<sub>0</sub>)·ачаа/Q (9 → 13.5 л/100 км), дизель 2.68 кг CO₂/л (шаталтын; WTW ≈ 3.2 — EN 16258, ISO 14083). Өдрийн зардал = 150 000 ₮/машин + 1 200 ₮/км + 18 000 ₮/цаг — сургалтын утга. Үйлчилгээний хугацаа τ = 6 мин + 0.03 мин/кг.</p>",
    safety: "Жолоочийн ажил, амралтын цагийг (тахограф) мөрдөх; ачааг EN 12195-1-ийн дагуу бэхэлж тэнхлэгийн ачааллыг хэтрүүлэхгүй; хотын гудамжинд зогсоол, ачаа буулгах бүсийг ашиглаж явган хүний замыг хаахгүй; ухрахдаа туслах хүн эсвэл камер; 25 кг-аас хүнд ачааг тэрэг, өргөгчөөр зөөх.",
    steps: ["Захиалгын жагсаалтаас эрэлт, цагийн цонх, үйлчилгээний хугацааг судална", "Цэгүүдийг дарааллаар нь дарж машин бүрийн маршрутыг зохионо (депог дарж дараагийн машин)", "Маршрутаа CVRPTW-ийн нөхцөлөөр (даац, цонх, ээлж) шалгана", "Кларк–Райтын хэмнэлтийн аргаар шийдэж s_ij-ийн дарааллыг судална", "2-opt-оор сайжруулж гараар зохиосонтой харьцуулна", "Хуваарийг гүйлгэж ачаалал, хоцролт, CO₂-ийг дүгнэнэ"],
    params: [
      { k: "sol", n: "Харуулах шийд", opts: [["man", "Миний маршрут (гараар)"], ["nn", "Хамгийн ойр хөрш"], ["cw", "Кларк–Райт"], ["cw2", "Кларк–Райт + 2-opt"]], v: "man" },
      { k: "n", n: "Хүргэх цэгийн тоо", min: 15, max: 25, step: 1, v: 20 },
      { k: "Q", n: "Машины даац Q", u: "кг", min: 600, max: 3000, step: 50, v: 1500 },
      { k: "v", n: "Дундаж хурд (замын хөдөлгөөн)", u: "км/ц", min: 12, max: 50, step: 1, v: 24 },
      { k: "kc", n: "Замын тойруулгын коэффициент k_c", min: 1.0, max: 1.6, step: 0.05, v: 1.3 },
      { k: "ov", n: "Жишиг шийдийг (КР + 2-opt) тасархай шугамаар давхарлах", bool: true, v: false },
      { k: "spd", n: "Хуваарийн хурд", u: "мин/с", min: 10, max: 120, step: 5, v: 40 },
      { k: "cv", n: "График", opts: [["cmp", "Шийдүүдийн нийт зай"], ["load", "Машины ачаалал, %"], ["td", "Цаг–зайн диаграм"], ["sav", "Хэмнэлтийн утгууд s_ij"]], v: "cmp" },
    ],
    actions: [{ k: "chk", n: "CVRPTW шалгах", pri: true, icon: "check" }, { k: "veh", n: "Дараагийн машин", icon: "plus" }, { k: "undo", n: "Сүүлийн цэгийг хасах", icon: "back" }, { k: "clr", n: "Маршрутыг цэвэрлэх", icon: "reset" },
      { k: "nn", n: "Хамгийн ойр хөрш", icon: "search" }, { k: "cw", n: "Кларк–Райт", icon: "zap" }, { k: "opt", n: "2-opt сайжруулах", icon: "shuffle" }, { k: "run", n: "Хуваарийг гүйлгэх", icon: "play" }, { k: "new", n: "Шинэ захиалгын өдөр", icon: "dl" }],
    chart: { x: "Шийд", y: "Нийт зай, км", type: "line", series: [{ n: "км" }] },
    cols: ["Шийд", "Машин", "Нийт км", "Ачаалал, %", "Хоцролт, мин", "Ажлын цаг", "CO₂, кг", "Зардал, мян ₮"],
    view: { pos: [0, 14.4, 12.4], target: [0, -0.4, 0.5] },
    reset() { seed = newSeed(); chk = null; rebuild(false); X.result(null); },
    onParam(k) {
      if (k === "n") { rebuild(true); return; }
      if (k === "kc") { stopRun(false); dist(); solve(); refresh(); setChart(); return; }
      if (k === "Q" || k === "v") { stopRun(false); solve(); refresh(); setChart(); return; }
      if (k === "sol") { stopRun(false); refresh(); setChart(); return; }
      if (k === "ov") { paintRoutes(); return; }
      if (k === "cv") setChart();
    },
    onAction(k) {
      if (k === "chk") { if (P.sol !== "man") X.setParam("sol", "man"); stopRun(false); refresh(); check(); setChart(); }
      else if (k === "veh") newVeh();
      else if (k === "undo") { if (run) return; if (P.sol !== "man") X.setParam("sol", "man"); let r = man[cr]; if (!r.length && cr > 0) { man.splice(cr, 1); cr = man.length - 1; r = man[cr]; } if (r.length) { const i = r.pop(); X.note(`№${i}-г хасав`); } refresh(); setChart(); }
      else if (k === "clr") { stopRun(false); man = [[]]; cr = 0; if (P.sol !== "man") X.setParam("sol", "man"); refresh(); setChart(); }
      else if (k === "nn" || k === "cw") { stopRun(false); X.setParam("sol", k); refresh(); if (k === "cw") { X.setParam("cv", "sav"); X.step(3); } setChart(); const s = sumSol(S[k]); row(k, s);
        X.result(`<b>${SOLN[k]}:</b> ${s.veh} машин, ${nf(s.km, 1)} км, ачаалал ${nf(s.lf, 0)} %, ${s.uns ? `<b>${s.uns} цэг үйлчлэх боломжгүй</b>, ` : ""}хүлээлт ${nf(s.wait, 0)} мин, CO₂ ${nf(s.co2, 1)} кг, ${mnt(s.cost)}.${k === "cw" && savs.length ? ` Хамгийн их хэмнэлт: s(${savs[0][1]},${savs[0][2]}) = ${nf(savs[0][0], 2)} км; эерэг хэмнэлттэй ${savs.length} хос.` : ""}`); }
      else if (k === "opt") { stopRun(false);
        if (P.sol === "man") { const b = sumSol(man), o = twoOpt(man); man = o.R; const a = sumSol(man); X.step(4); refresh(); setChart(); row("man", a); X.result(`<b>2-opt (миний маршрут):</b> ${o.mv} солилт — ${nf(b.km, 1)} → <b>${nf(a.km, 1)} км</b> (${nf((a.km / Math.max(1e-9, b.km) - 1) * 100, 1)} %). 2-opt нь зөвхөн маршрут доторх дарааллыг сайжруулна — цэгийг машин хооронд шилжүүлэхгүй.`); }
        else { X.setParam("sol", "cw2"); X.step(4); refresh(); setChart(); const a = sumSol(S.cw), b = sumSol(S.cw2); row("cw2", b); X.result(`<b>Кларк–Райт + 2-opt:</b> ${S.mv} солилт, ${nf(a.km, 1)} → <b>${nf(b.km, 1)} км</b>, ${b.veh} машин, ачаалал ${nf(b.lf, 0)} %, CO₂ ${nf(b.co2, 1)} кг. Гараар: ${nf(sumSol(man).km, 1)} км.`); } }
      else if (k === "run") { if (run) stopRun(false); else startRun(); }
      else if (k === "new") { seed = newSeed(); chk = null; rebuild(false); X.result(null); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (run) { tc += dt * +P.spd; moveVans(); dirty = true; if (tc >= tEnd) { tc = tEnd; moveVans(); stopRun(true); } }
      if (dirty && g8(dt)) drawHMI();
    },
    read() {
      const s = sumSol(curR()), ref = sumSol(S.cw2), asg = assign(); let a = 0; for (let i = 1; i <= N; i++) if (asg[i] >= 0) a++;
      const r = [["Цэг / оноогдсон", `${N} / ${a}`], ["Машин (ашигласан / дээд)", `${s.veh} / ${KMX}`], ["Нийт зай", nf(s.km, 1), "км"], ["Дундаж ачаалал", nf(s.lf, 0), "%"], ["Хоцорсон цэг / мин", `${s.nl} / ${nf(s.late, 0)}`],
        ["CO₂ ялгарал", nf(s.co2, 1), "кг"], ["Өдрийн зардал", mnt(s.cost)], ["Жишиг КР + 2-opt", nf(ref.km, 1), "км"]];
      if (run) r.unshift(["Цаг", hm(tc)]); if (chk) r.push(["Оноо", `${chk.sc}/100`]); return r;
    },
    busy: () => run,
    snap: () => ({ seed, man: man.map((r) => r.slice()), cr, sol: P.sol }),
    load(s) {
      if (!s) return; const ns = (+s.seed >>> 0) || seed; if (ns !== seed || !D) { seed = ns; gen(); solve(); paintCity(); }
      const seen = new Set(); man = Array.isArray(s.man) ? s.man.slice(0, KMX).map((r) => (Array.isArray(r) ? r : []).map((i) => +i | 0).filter((i) => i >= 1 && i <= N && !seen.has(i) && seen.add(i))) : [[]]; if (!man.length) man = [[]];
      cr = clamp(+s.cr | 0, 0, man.length - 1); stopRun(false); refresh(); setChart();
    },
    dispose() { ptr.off(); },
  };
  return I;
};

/* ======================= chain — дөрвөн шатлалт сүлжээ, ташуурын нөлөө (bullwhip) ======================= */
M.chain = (X) => {
  const P = X.p, NS = 4, WMX = 60, SN = ["Жижиглэн", "Бөөний", "Түгээгч", "Үйлдвэр"], SA = ["Ж", "Б", "Т", "Ү"], SX = [5.3, 1.75, -1.8, -5.35], SCL = ["#2563eb", "#16a34a", "#d97706", "#7c3aed"];
  const RZ = 1.45, OZ = 0.35, BZ = -2.3, CZ = -0.95, FW = 16.4, FD = 7.4;
  const POLN = { sterman: "Бэхэлгээ–тохируулга (Стерман)", bs: "Base-stock, MA таамаг", pt: "Захиалгыг дамжуулах 1:1" };
  const g8 = gate(8), NT = 12, NE = 12, NPR = 4, NPP = 30;
  let seed = 1, zD = null, G = null, run = false, acc = 0, myH = [], done = false, dirty = true, autoMine = false, need3 = true;
  const role = () => P.role === "none" ? -1 : +P.role;
  const Lk = (k) => k < 3 ? +P.Lo + +P.Ls : +P.Lp;

  /* ---- загвар: эрэлтийн хэв маяг, шатлал бүрийн долоо хоногийн дараалал ---- */
  function draws() { const r = rng(seed); zD = new Float32Array(WMX); for (let i = 0; i < WMX; i++) zD[i] = r.g(); }
  function dem(w) {
    const m = +P.mu, z = zD[w % WMX];
    if (P.dem === "step") return w < 4 ? Math.round(m / 2) : m;
    if (P.dem === "rand") return Math.max(0, Math.round(m * (1 + 0.25 * z)));
    if (P.dem === "seas") return Math.max(0, Math.round(m * (1 + 0.35 * Math.sin(TAU * w / 13)) + m * 0.1 * z));
    const p = w % 13; return Math.max(0, Math.round(m * (p === 8 || p === 9 ? 2.2 : p === 10 || p === 11 ? 0.45 : 1 + 0.1 * z)));
  }
  function newGame() {
    const D0 = dem(0), Lo = +P.Lo, Ls = +P.Ls, Lp = +P.Lp, S = [];
    for (let k = 0; k < NS; k++) {
      const s = { inv: 3 * D0, back: 0, sq: [], oq: [], fc: D0, sig: [], O: [], I: [], B: [], rec: 0, inc: D0, out: D0, hc: 0, bc: 0, lastO: D0, SL: 0 };
      const Lin = k < 3 ? Ls : Lp; for (let i = 0; i < Lin; i++) s.sq.push({ t: i, q: D0 }); if (k > 0) for (let i = 0; i < Lo; i++) s.oq.push({ t: i, q: D0 });
      for (let i = 0; i < 8; i++) s.sig.push(D0); S.push(s);
    }
    return { t: 0, S, Dh: [], sold: 0, dTot: 0 };
  }
  function supply(G, k) { const s = G.S[k]; let SL = 0; for (const o of s.sq) SL += o.q; if (k < 3) { for (const o of G.S[k + 1].oq) SL += o.q; SL += G.S[k + 1].back; } return SL; }
  function policy(G, k, sig) {
    const s = G.S[k], L = Lk(k), net = s.inv - s.back, SL = supply(G, k); s.SL = SL;
    if (P.pol === "pt") return Math.max(0, Math.round(sig));
    if (P.pol === "bs") { const p = Math.max(1, +P.p | 0), w = s.sig.slice(-p), m = w.reduce((a, b) => a + b, 0) / w.length, v = w.length > 1 ? w.reduce((a, b) => a + (b - m) ** 2, 0) / (w.length - 1) : 0;
      return Math.max(0, Math.round(m * (L + 1) + +P.z * Math.sqrt(v * (L + 1)) - net - SL)); }
    s.fc = +P.th * sig + (1 - +P.th) * s.fc; // экспоненциал тэгшитгэл (θ)
    return Math.max(0, Math.round(s.fc + +P.aS * ((1.5 * +P.mu - net) + +P.beta * (s.fc * L - SL))));
  }
  // нэг долоо хоног: шатлал бүр доороосоо дээш — ачаа хүлээн авах → захиалга хүлээн авах → илгээх → захиалга өгөх
  function stepG(G, man) {
    if (G.t >= +P.W) return false;
    const t = G.t, Dt = dem(t), Lo = +P.Lo, Ls = +P.Ls, Lp = +P.Lp; G.Dh.push(Dt); G.dTot += Dt;
    for (let k = 0; k < NS; k++) {
      const s = G.S[k]; let rec = 0; s.sq = s.sq.filter((o) => (o.t <= t ? ((rec += o.q), false) : true)); s.inv += rec; s.rec = rec;
      let inc = 0; if (k === 0) inc = Dt; else s.oq = s.oq.filter((o) => (o.t <= t ? ((inc += o.q), false) : true)); s.inc = inc;
      const need = s.back + inc, sh = Math.min(s.inv, need); s.inv -= sh; s.back = need - sh; s.out = sh;
      if (k > 0) G.S[k - 1].sq.push({ t: t + Ls, q: sh }); else G.sold += sh;
      const sig = P.share ? Dt : inc; s.sig.push(sig); if (s.sig.length > 40) s.sig.shift();
      let O = policy(G, k, sig); const mq = man ? man(k, t) : null; if (mq != null) O = Math.max(0, Math.round(mq));
      if (k < 3) G.S[k + 1].oq.push({ t: t + Lo, q: O }); else s.sq.push({ t: t + Lp, q: O });
      s.lastO = O; s.O.push(O); s.I.push(s.inv - s.back); s.B.push(s.back); s.hc += +P.h * s.inv; s.bc += +P.b * s.back;
    }
    G.t++; return true;
  }
  const manual = (k, t) => k !== role() ? null : myH[t] != null ? myH[t] : autoMine ? null : (myH[t] = clamp(Math.round(+P.myq), 0, 999));
  const variance = (a) => { const n = a.length; if (n < 2) return NaN; const m = a.reduce((x, y) => x + y, 0) / n; return a.reduce((x, y) => x + (y - m) ** 2, 0) / (n - 1); };
  function bw(G, k) { const vd = variance(G.Dh); return vd > 1e-9 ? variance(G.S[k].O) / vd : NaN; }
  function chen(k) { const p = Math.max(1, +P.p | 0); let pr = 1, sum = 0; for (let i = 0; i <= k; i++) { const L = Lk(i) + 1; pr *= 1 + 2 * L / p + 2 * L * L / (p * p); sum += L; } return P.share ? 1 + 2 * sum / p + 2 * sum * sum / (p * p) : pr; }
  const costK = (G, k) => G.S[k].hc + G.S[k].bc, costAll = (G) => [0, 1, 2, 3].reduce((a, k) => a + costK(G, k), 0);

  /* ---- 3D: газар, зам, барилгууд, нөөцийн багана, ачааны машин, захиалгын «дугтуй», хэрэглэгчид, самбар ---- */
  const [gcv, gc] = canvas(1640, 740), fx = (x) => (x + FW / 2) / FW * 1640, fz = (z) => (z + FD / 2) / FD * 740;
  (function () {
    const c = gc, r = rng(13); c.fillStyle = "#d5dbe1"; c.fillRect(0, 0, 1640, 740); for (let i = 0; i < 2200; i++) { c.fillStyle = `rgba(70,80,90,${0.03 + r() * 0.05})`; c.fillRect(r() * 1640, r() * 740, 2 + r() * 4, 2 + r() * 4); }
    c.fillStyle = "#3f4650"; c.fillRect(0, fz(RZ - 0.5), 1640, fz(RZ + 0.5) - fz(RZ - 0.5)); c.setLineDash([26, 18]); c.strokeStyle = "#f8fafc"; c.lineWidth = 4; c.beginPath(); c.moveTo(0, fz(RZ)); c.lineTo(1640, fz(RZ)); c.stroke(); c.setLineDash([]);
    c.fillStyle = "#dbeafe"; c.fillRect(0, fz(OZ - 0.28), 1640, fz(OZ + 0.28) - fz(OZ - 0.28)); c.strokeStyle = "#93c5fd"; c.lineWidth = 3; c.strokeRect(-4, fz(OZ - 0.28), 1650, fz(OZ + 0.28) - fz(OZ - 0.28));
    txt(c, "АЧАА  →  →  →  (тээврийн хоцрогдол)", fx(-0.1), fz(RZ + 0.3), { f: F(22, 800), c: "#e2e8f0", a: "center" }); txt(c, "←  ←  ЗАХИАЛГА (мэдээллийн хоцрогдол)  ←  ←", fx(-0.1), fz(OZ + 0.02), { f: F(22, 800), c: "#1e40af", a: "center" });
    SX.forEach((x, k) => { txt(c, SN[k].toUpperCase(), fx(x), fz(2.45), { f: F(30, 800), c: SCL[k], a: "center", halo: "#ffffff", hw: 6 }); });
    txt(c, "ХЭРЭГЛЭГЧ", fx(7.25), fz(2.8), { f: F(24, 800), c: "#334155", a: "center" }); txt(c, "ТҮҮХИЙ ЭД", fx(-7.45), fz(2.8), { f: F(22, 800), c: "#334155", a: "center" });
  })();
  slab(X, FW, FD, gcv);
  const bld = [shop(X, 1.5, 1.0, 0.85, "#2563eb"), warehouse(X, 1.7, 1.1, 0.9, "#dcfce7", "#166534"), warehouse(X, 2.0, 1.2, 1.05, "#fef3c7", "#92400e"), factory(X, 2.0, 1.2, 0.95, "#ede9fe")];
  bld.forEach((b, k) => { X.add(b, SX[k], 0, BZ); X.tag(b, `${SN[k]} — нөөц, захиалга, зардлыг самбараас харна`); });
  const conv = X.box(1.6, 0.12, 0.34, "#475569", { m: 0.4 }); X.add(conv, SX[3] - 0.2, 0, -0.45); X.tag(conv, "Үйлдвэрийн шугам — үйлдвэрлэлийн хоцрогдол L_p");
  const colI = imesh(X, boxG(0.5, 1, 0.5), own(X, "#ffffff", { r: 0.45 }), NS, null, "#2563eb"), colB = imesh(X, boxG(0.3, 1, 0.3), own(X, "#ef4444", { r: 0.5, e: "#7f1d1d", ei: 0.3 }), NS);
  const tgt = imesh(X, new T.BoxGeometry(0.72, 0.012, 0.72), own(X, "#0f172a", { op: 0.55 }), NS); for (let k = 0; k < NS; k++) colI.setColorAt(k, X.col(SCL[k]));
  X.tag(colI, "Гарт байгаа нөөц (баганын өндөр), хар хавтан — хүссэн нөөц S*"); X.tag(colB, "Хоцрогдол (backlog) — хүлээгдэж буй захиалга");
  const tB = imesh(X, boxG(0.62, 0.05, 0.3, -0.1, 0.1, 0), X.mat("#334155", { m: 0.4 }), NT), tC = imesh(X, boxG(0.2, 0.26, 0.3, 0.32, 0.08, 0), X.mat("#f8fafc", { r: 0.4 }), NT);
  const tL = imesh(X, boxG(0.56, 1, 0.26, -0.1, 0, 0), own(X, "#ffffff", { r: 0.7 }), NT, null, "#d6b98c");
  const tW = imesh(X, mergeG([-0.3, 0.05, 0.32].flatMap((x) => [-0.13, 0.13].map((z) => { const g = new T.CylinderGeometry(0.06, 0.06, 0.05, 12); g.rotateX(Math.PI / 2); g.translate(x, 0.06, z); return g; }))), X.mat("#111827", { r: 0.8 }), NT);
  X.tag(tL, "Замд яваа ачаа (хайрцгийн өндөр = тоо хэмжээ)");
  const env = imesh(X, boxG(1, 0.06, 0.3), own(X, "#ffffff", { r: 0.35, e: "#b45309", ei: 0.25 }), NE, null, "#fbbf24"); X.tag(env, "Замд яваа захиалга (мэдээлэл) — өргөн = тоо хэмжээ");
  const prB = imesh(X, boxG(0.22, 0.2, 0.22), X.mat("#d6b98c", { r: 0.7 }), NPR); X.tag(prB, "Үйлдвэрлэгдэж буй бүтээгдэхүүн");
  const ppl = imesh(X, mergeG([cylG(0.07, 0.3, 0, 0, 0, 10, 0.09), (() => { const g = new T.SphereGeometry(0.07, 10, 8); g.translate(0, 0.39, 0); return g; })()]), own(X, "#ffffff", { r: 0.6 }), NPP, null, "#64748b");
  { const r = rng(5); for (let i = 0; i < NPP; i++) ppl.setColorAt(i, X.col(["#0ea5e9", "#f97316", "#22c55e", "#a855f7", "#64748b", "#e11d48"][(r() * 6) | 0])); }
  X.tag(ppl, "Хэрэглэгчид — энэ долоо хоногийн эрэлт");
  const PPOS = (() => { const r = rng(21), a = []; for (let i = 0; i < NPP; i++) a.push([6.55 + r() * 1.3, -0.25 + r() * 2.55, r() * TAU]); return a; })();
  const bd = stand(X, 5.6, 1.62, 1.35, { px: 1024 }); X.add(bd.g, 0, 0, -3.5); X.tag(bd.scr.mesh, "Сүлжээний самбар: шатлал бүрийн нөөц, хоцрогдол, захиалга, ташуурын харьцаа");
  const lbl = SX.map((x, k) => X.label("", [x + 1.05, 2.2, CZ])), lblW = X.label("", [0, 0.25, 3.95], { cls: "big" }), IMS = [colI, colB, tgt, tB, tC, tW, tL, env, prB, ppl];

  /* ---- 3D шинэчлэл ---- */
  const unit = () => 3.0 / Math.max(30, 5 * +P.mu);
  function draw3D() {
    const u = unit(), f = run ? clamp(acc, 0, 1) : 0, tn = G.t + f, Ls = +P.Ls, Lo = +P.Lo, Lp = +P.Lp;
    for (let k = 0; k < NS; k++) { const s = G.S[k], x = SX[k] + 1.05; put(colI, k, x, 0, CZ, 1, Math.max(0.004, Math.min(4.2, s.inv * u)), 1); if (s.back > 0) put(colB, k, x + 0.42, 0, CZ, 1, Math.min(4.2, s.back * u), 1); else hide(colB, k); put(tgt, k, x, 1.5 * +P.mu * u, CZ); }
    let n = 0; for (let k = 0; k < 3; k++) for (const o of G.S[k].sq) { if (n >= NT) break; const fr = clamp((tn - (o.t - Ls)) / Ls, 0, 1), x0 = SX[k + 1] + 0.75, x1 = SX[k] - 0.75, x = lerp(x0, x1, fr), h = Math.max(0.02, Math.min(0.9, o.q * u * 0.6));
      put(tB, n, x, 0, RZ); put(tC, n, x, 0, RZ); put(tW, n, x, 0, RZ); if (o.q > 0) put(tL, n, x, 0.15, RZ, 1, h, 1); else hide(tL, n); n++; }
    for (let i = n; i < NT; i++) { hide(tB, i); hide(tC, i); hide(tW, i); hide(tL, i); }
    let e = 0; for (let k = 1; k < NS; k++) for (const o of G.S[k].oq) { if (e >= NE) break; const fr = Lo > 0 ? clamp((tn - (o.t - Lo)) / Lo, 0, 1) : 1, x = lerp(SX[k - 1] - 0.3, SX[k] + 0.6, fr), w = clamp(0.12 + o.q * u * 0.8, 0.12, 1.4);
      put(env, e, x, 0.2 + 0.06 * Math.sin((tn + e) * 3), OZ, w, 1, 1); e++; }
    for (let i = e; i < NE; i++) hide(env, i);
    let p = 0; for (const o of G.S[3].sq) { if (p >= NPR) break; const fr = clamp((tn - (o.t - Lp)) / Lp, 0, 1); put(prB, p, SX[3] - 0.9 + fr * 1.4, 0.12, -0.45, 1, clamp(0.3 + o.q * u * 0.5, 0.3, 2.2), 1); p++; } for (let i = p; i < NPR; i++) hide(prB, i);
    const dn = G.t > 0 ? G.Dh[G.t - 1] : dem(0), np = Math.min(NPP, Math.round(dn * 30 / Math.max(10, 2.4 * +P.mu)));
    for (let i = 0; i < NPP; i++) { if (i >= np) { hide(ppl, i); continue; } const q = PPOS[i]; put(ppl, i, q[0], 0.02 * Math.abs(Math.sin(tn * 6 + q[2])), q[1], 1, 1, 1, q[2]); }
    for (const im of IMS) U(im); need3 = false;
  }
  function drawBoard() {
    dirty = false; const rl = role();
    bd.scr.set((c, W, H) => {
      txt(c, "НИЙЛҮҮЛЭЛТИЙН СҮЛЖЭЭНИЙ САМБАР", 22, 32, { f: F(28, 800), c: "#93c5fd" }); txt(c, `Долоо хоног ${G.t}/${+P.W} · ${POLN[P.pol]}${P.share ? " · POS" : ""}`, W - 22, 32, { f: F(24, 800), c: "#fde68a", a: "right" });
      const hd = ["Шатлал", "Нөөц", "Хоцр.", "Ирсэн зах.", "Илгээсэн", "Захиалга O", "BW", "Зардал"], xs = [22, 210, 320, 430, 570, 700, 850, 930];
      hd.forEach((h, i) => txt(c, h, xs[i], 76, { f: F(20, 700), c: "#94a3b8" }));
      for (let k = 0; k < NS; k++) { const s = G.S[k], y = 116 + k * 40, b = bw(G, k);
        c.fillStyle = SCL[k]; c.fillRect(xs[0], y - 12, 18, 24); txt(c, SN[k] + (k === rl ? " (та)" : ""), xs[0] + 26, y, { f: F(22, 800), c: k === rl ? "#fde68a" : "#e2e8f0" });
        [[s.inv, "#e2e8f0"], [s.back, s.back ? "#fca5a5" : "#e2e8f0"], [s.inc, "#e2e8f0"], [s.out, "#e2e8f0"], [s.lastO, "#c4b5fd"]].forEach(([v, cc], i) => txt(c, grp(v), xs[i + 1], y, { f: F(23, 700), c: cc }));
        txt(c, Number.isFinite(b) ? nf(b, 2) : "—", xs[6], y, { f: F(23, 800), c: b > 1.5 ? "#fca5a5" : "#86efac" }); txt(c, nf(costK(G, k) / 1000, 0) + "к", xs[7], y, { f: F(22, 700), c: "#cbd5e1" }); }
      txt(c, `Эрэлт: ${G.t ? G.Dh[G.t - 1] : dem(0)} · нийт зардал ${mnt(costAll(G))} · fill rate ${G.dTot ? nf(G.sold / G.dTot * 100, 1) : "—"} %`, 22, H - 22, { f: F(22, 700), c: "#cbd5e1" });
    });
    SX.forEach((x, k) => setL(lbl[k], `${SA[k]}: нөөц ${G.S[k].inv}${G.S[k].back ? ` · хоцр. ${G.S[k].back}` : ""} · O ${G.S[k].lastO}`)); setL(lblW, `${G.t}-р долоо хоног`);
  }
  function setChart() {
    const cv = P.cv; X.bars(null);
    if (cv === "ord" || cv === "inv") {
      X.chartCfg({ x: "Долоо хоног", y: cv === "ord" ? "Захиалга, хайрцаг/долоо хоног" : "Цэвэр нөөц (нөөц − хоцрогдол)", type: "line", series: cv === "ord" ? [{ n: "Эрэлт", c: "#94a3b8" }, ...SN.map((n, k) => ({ n, c: SCL[k] }))] : SN.map((n, k) => ({ n, c: SCL[k] })), xr: [0, +P.W], yr: null, logy: false, lines: cv === "inv" ? [{ y: 0, n: "0", c: "#475569" }] : [] });
      if (cv === "ord") { X.plotSet(0, G.Dh.map((v, w) => [w, v])); for (let k = 0; k < NS; k++) X.plotSet(k + 1, G.S[k].O.map((v, w) => [w, v])); } else for (let k = 0; k < NS; k++) X.plotSet(k, G.S[k].I.map((v, w) => [w, v]));
      return;
    }
    if (cv === "bw") { X.chartCfg({ x: "Шатлал (сим | онолын доод хязгаар)", y: "Var(O) / Var(D)", type: "line", series: [{ n: "" }], lines: [{ y: 1, n: "1 — өсөлтгүй", c: "#475569" }], xr: null, yr: null, logy: false });
      const b = []; for (let k = 0; k < NS; k++) { const v = bw(G, k); b.push([SA[k] + " сим", Number.isFinite(v) ? +v.toFixed(2) : 0, SCL[k]]); if (P.pol === "bs") b.push([SA[k] + " онол", +chen(k).toFixed(2), "#94a3b8"]); } X.bars(b); return; }
    X.chartCfg({ x: "Шатлал", y: "Зардал, мян ₮", type: "line", series: [{ n: "" }], lines: [], xr: null, yr: null, logy: false });
    const b = []; for (let k = 0; k < NS; k++) { b.push([SA[k] + " нөөц", +(G.S[k].hc / 1000).toFixed(1), SCL[k]]); b.push([SA[k] + " хоцр.", +(G.S[k].bc / 1000).toFixed(1), "#ef4444"]); } X.bars(b);
  }
  function plotWeek() {
    const w = G.t - 1; if (w < 0) return;
    if (P.cv === "ord") { X.plot(0, w, G.Dh[w]); for (let k = 0; k < NS; k++) X.plot(k + 1, w, G.S[k].O[w]); } else if (P.cv === "inv") for (let k = 0; k < NS; k++) X.plot(k, w, G.S[k].I[w]); else setChart();
  }
  function restart() { draws(); G = newGame(); myH = []; done = false; run = false; acc = 0; X.act("run", { n: "Тоглуулах", on: false, icon: "play" }); draw3D(); dirty = true; setChart(); }
  function week() { if (!stepG(G, manual)) return false; plotWeek(); dirty = true; need3 = true; if (G.t >= +P.W) finish(); return true; }
  function finish(quiet) {
    if (done) return; done = true; run = false; X.act("run", { n: "Тоглуулах", on: false, icon: "play" }); X.step(2); if (P.pol === "bs") X.step(3); if (P.share) X.step(4); X.step(5);
    const b = [0, 1, 2, 3].map((k) => bw(G, k)), tc = costAll(G), fr = G.dTot ? G.sold / G.dTot * 100 : NaN, rl = role();
    if (!quiet) X.row([POLN[P.pol] + (rl >= 0 ? ` (та — ${SN[rl]})` : ""), P.share ? "тийм" : "үгүй", ...b.map((v) => Number.isFinite(v) ? +v.toFixed(2) : "—"), +(tc / 1000).toFixed(0), +nf(fr, 1)]);
    let mine = ""; if (rl >= 0) { const H = newGame(); while (stepG(H, null)); const a = costK(G, rl), z = costK(H, rl); mine = ` <b>Таны шатлал (${SN[rl]}):</b> зардал ${mnt(a)}, BW ${nf(b[rl], 2)}; ижил нөхцөлд автомат бодлого ${mnt(z)} (${a <= z ? "та илүү сайн" : `та ${nf((a / Math.max(1, z) - 1) * 100, 0)} %-иар их`}).`; }
    const amp = Number.isFinite(b[3]) && Number.isFinite(b[0]) && b[0] > 0 ? ` Хэлбэлзэл жижиглэнгээс үйлдвэр хүртэл ${nf(b[3] / b[0], 1)} дахин өссөн.` : "";
    X.result(`<b>${+P.W} долоо хоног, ${POLN[P.pol]}${P.share ? ", POS мэдээлэл хуваалцсан" : ""}:</b> ташуурын харьцаа Var(O)/Var(D) — Ж ${nf(b[0], 2)}, Б ${nf(b[1], 2)}, Т ${nf(b[2], 2)}, Ү <b>${nf(b[3], 2)}</b>.${amp}${P.pol === "bs" ? ` Чений (2000) доод хязгаар: ${[0, 1, 2, 3].map((k) => nf(chen(k), 2)).join(" / ")}.` : ""} Нийт зардал <b>${mnt(tc)}</b> (нөөц ${mnt([0, 1, 2, 3].reduce((a, k) => a + G.S[k].hc, 0))}, хоцрогдол ${mnt([0, 1, 2, 3].reduce((a, k) => a + G.S[k].bc, 0))}), жижиглэнгийн fill rate ${nf(fr, 1)} %.${mine}`);
    setChart();
  }

  const I = {
    title: "Ташуурын нөлөө: дөрвөн шатлалт нийлүүлэлтийн сүлжээгээр захиалга өгөх тоглоом (Стерманы загвар)",
    goal: "Жижиглэн → бөөний → түгээгч → үйлдвэрийн сүлжээнд долоо хоног бүр захиалга өгч (эсвэл бодлого сонгож), <b>мэдээлэл, тээвэр, үйлдвэрлэлийн хоцрогдол</b> ба захиалгын шийдвэрээс эрэлтийн хэлбэлзэл дээш шатлал руу өсдөг <b>ташуурын нөлөө</b>-г (bullwhip) хэмжих: <b>BW = Var(O)/Var(D)</b>; Стерманы бэхэлгээ–тохируулгын, <b>base-stock</b> ба 1:1 бодлогыг харьцуулах; <b>POS мэдээлэл хуваалцах</b>-ын үр нөлөө, нөөц ба хоцрогдлын зардлыг үнэлэх.",
    kit: ["Дөрвөн шатлалт сүлжээ: жижиглэн, бөөний, түгээгч, үйлдвэр", "Долоо хоногийн захиалгын хуудас, нөөцийн бүртгэл", "Эрэлтийн хэв маяг: шат, санамсаргүй, улирлын, урамшууллын", "POS / EDI мэдээлэл хуваалцах систем", "Зардлын тооцоо: h — нөөц, b — хоцрогдол"],
    theory: "<p><b>Дараалал (долоо хоног бүр, шатлал бүр):</b> ачаа хүлээн авах → ирсэн захиалга + хоцрогдлыг нөөцөөс хангах → доод шатлал руу илгээх (L<sub>s</sub> долоо хоногийн дараа хүрнэ) → захиалга өгөх (дээд шатлалд L<sub>o</sub>-ийн дараа хүрнэ, үйлдвэр L<sub>p</sub>-ийн дараа үйлдвэрлэнэ). Цэвэр нөөц = нөөц − хоцрогдол; замд яваа нөөц SL = илгээгдээгүй захиалга + дээд шатлалын надад өгөх хоцрогдол + замд яваа ачаа.</p>" +
      "<p><b>Стерманы (1989) бэхэлгээ–тохируулгын эвристик:</b> L̂<sub>t</sub> = θ·D<sub>t</sub> + (1 − θ)·L̂<sub>t−1</sub>; O<sub>t</sub> = max(0, L̂<sub>t</sub> + α<sub>S</sub>·[(S* − цэвэр нөөц) + β·(L̂·L − SL)]). β &lt; 1 — замд яваа нөөцийг дутуу тооцох (хүмүүсийн нийтлэг алдаа) нь хэлбэлзлийг өсгөнө; S* = 1.5·μ.</p>" +
      "<p><b>Base-stock (order-up-to):</b> S<sub>t</sub> = μ̂<sub>t</sub>(L + 1) + z·σ̂<sub>t</sub>√(L + 1), μ̂, σ̂ — сүүлийн p долоо хоногийн гулсах дундаж; O<sub>t</sub> = S<sub>t</sub> − IP<sub>t</sub>. Чен, Дрезнер, Рян, Симчи-Леви (2000): <b>Var(O)/Var(D) ≥ 1 + 2L/p + 2L²/p²</b> (L — хамгаалах хугацаа); мэдээлэл хуваалцаагүй k-р шатлалд Π<sub>i≤k</sub>(1 + 2L<sub>i</sub>/p + 2L<sub>i</sub>²/p²), POS хуваалцвал 1 + 2ΣL<sub>i</sub>/p + 2(ΣL<sub>i</sub>)²/p².</p>" +
      "<p><b>Шалтгаан (Lee, Padmanabhan, Whang 1997):</b> таамгийн шинэчлэл, багцлан захиалах, үнийн хэлбэлзэл (урамшуулал), хомсдлын үеийн хуваарилалтын «тоглоом». Зардал = Σ(h·нөөц + b·хоцрогдол), h = 500, b = 1 000 ₮/хайрцаг·долоо хоног — сургалтын утга.</p>",
    safety: "Агуулахын нөөцийг тавиурын даацаас хэтрүүлэхгүй, хоцрогдлыг нөхөх яаралтай ачилтад ажилтны ажлын цагийг хэтрүүлэхгүй; ачааны машины ачааг бэхэлж тэнхлэгийн ачааллыг хянах; хөнгөлөлттэй урамшууллын үеийн их ачааллыг урьдчилан төлөвлөж ачигч, сэрээт ачигчийн замыг тусгаарлах.",
    steps: ["Сүлжээний хоцрогдол (L_o, L_s, L_p) ба эрэлтийн хэв маягийг тохируулна", "Нэг шатлалыг сонгож долоо хоног бүр захиалга өгнө (эсвэл бодлогоор автоматаар)", "Тоглолтыг дуусгаж шатлал бүрийн ташуурын харьцааг тооцно", "Base-stock бодлогыг Чений доод хязгаартай харьцуулна", "POS мэдээлэл хуваалцахыг асааж дахин тоглоно", "Нөөц ба хоцрогдлын зардлыг харьцуулж дүгнэнэ"],
    params: [
      { k: "role", n: "Миний үүрэг", opts: [["none", "Бүгд автомат (бодлогоор)"], ["0", "Би — жижиглэн"], ["1", "Би — бөөний"], ["2", "Би — түгээгч"], ["3", "Би — үйлдвэр"]], v: "none" },
      { k: "myq", n: "Миний захиалга (энэ долоо хоног)", u: "хайрцаг", min: 0, max: 60, step: 1, v: 8 },
      { k: "pol", n: "Бусад шатлалын бодлого", opts: [["sterman", "Бэхэлгээ–тохируулга (Стерман)"], ["bs", "Base-stock (order-up-to)"], ["pt", "Захиалгыг дамжуулах 1:1"]], v: "sterman" },
      { k: "share", n: "POS мэдээлэл хуваалцах (эцсийн эрэлтээр таамаглах)", bool: true, v: false },
      { k: "dem", n: "Эрэлтийн хэв маяг", opts: [["step", "Шат (μ/2 → μ, 4-р долоо хоногоос)"], ["rand", "Санамсаргүй N(μ, 0.25μ)"], ["seas", "Улирлын (13 долоо хоног)"], ["promo", "Урамшуулал (огцом өсөлт, бууралт)"]], v: "step" },
      { k: "mu", n: "Дундаж эрэлт μ", u: "хайрцаг/д.х", min: 4, max: 40, step: 1, v: 8 },
      { k: "Lo", n: "Захиалгын мэдээллийн хоцрогдол L_o", u: "д.х", min: 0, max: 3, step: 1, v: 2 },
      { k: "Ls", n: "Тээврийн хоцрогдол L_s", u: "д.х", min: 1, max: 4, step: 1, v: 2 },
      { k: "Lp", n: "Үйлдвэрлэлийн хоцрогдол L_p", u: "д.х", min: 1, max: 4, step: 1, v: 2 },
      { k: "th", n: "Таамгийн жин θ (Стерман)", min: 0.05, max: 1, step: 0.05, v: 0.35 },
      { k: "aS", n: "Нөөцийн зөрүүг засах хурд α_S", min: 0.05, max: 1, step: 0.05, v: 0.3 },
      { k: "beta", n: "Замд яваа нөөцийг тооцох жин β", min: 0, max: 1, step: 0.05, v: 0.35 },
      { k: "p", n: "Base-stock: гулсах дунджийн цонх p", u: "д.х", min: 2, max: 20, step: 1, v: 5 },
      { k: "z", n: "Base-stock: аюулгүйн хүчин зүйл z", min: 0, max: 3, step: 0.05, v: 1.0 },
      { k: "W", n: "Тоглолтын урт", u: "д.х", min: 26, max: 60, step: 1, v: 40 },
      { k: "h", n: "Нөөцийн зардал h", u: "₮/хайрц·д.х", min: 100, max: 2000, step: 50, v: 500 },
      { k: "b", n: "Хоцрогдлын зардал b", u: "₮/хайрц·д.х", min: 200, max: 5000, step: 100, v: 1000 },
      { k: "spd", n: "Тоглуулах хурд", u: "д.х/с", min: 0.5, max: 6, step: 0.5, v: 1.5 },
      { k: "cv", n: "График", opts: [["ord", "Захиалга (4 шатлал) ба эрэлт"], ["inv", "Цэвэр нөөц"], ["bw", "Ташуурын харьцаа: сим ба онол"], ["cost", "Шатлал бүрийн зардал"]], v: "ord" },
    ],
    actions: [{ k: "next", n: "Захиалга өгч долоо хоног дуусгах", pri: true, icon: "check" }, { k: "run", n: "Тоглуулах", icon: "play" }, { k: "fast", n: "Тоглолтыг дуусгах", icon: "zap" }, { k: "rst", n: "Дахин эхлэх", icon: "reset" }, { k: "seed", n: "Шинэ эрэлтийн цуваа", icon: "shuffle" }],
    chart: { x: "Долоо хоног", y: "Захиалга", type: "line", series: [{ n: "Эрэлт", c: "#94a3b8" }, ...SN.map((n, k) => ({ n, c: SCL[k] }))] },
    cols: ["Бодлого", "POS", "BW Ж", "BW Б", "BW Т", "BW Ү", "Нийт зардал, мян ₮", "Fill rate, %"],
    view: { pos: [0, 11.6, 14.6], target: [0, 0.2, -0.2] },
    reset() { seed = newSeed(); restart(); X.result(null); },
    onParam(k) {
      if (["Lo", "Ls", "Lp"].includes(k)) X.step(0);
      if (["dem", "mu", "Lo", "Ls", "Lp", "pol", "share", "th", "aS", "beta", "p", "z", "W", "role"].includes(k)) { restart(); if (k === "role" && role() >= 0) X.note(`Та ${SN[role()]}: «Миний захиалга»-г тохируулж «долоо хоног дуусгах»-ыг дарна. Бусад шатлал — ${POLN[P.pol]}`); return; }
      if (k === "h" || k === "b") { const keep = myH.slice(), n = G.t; draws(); G = newGame(); myH = keep; while (G.t < n && stepG(G, manual)); dirty = true; setChart(); return; }
      if (k === "cv") setChart();
      if (k === "mu") draw3D();
    },
    onAction(k) {
      if (k === "next") { if (done) { X.note("Тоглолт дууссан — «Дахин эхлэх»", true); return; } run = false; acc = 0; X.act("run", { n: "Тоглуулах", on: false, icon: "play" }); week(); X.step(1); draw3D(); }
      else if (k === "run") { if (done) restart(); run = !run; X.act("run", { n: run ? "Түр зогсоох" : "Тоглуулах", on: run, icon: run ? "pause" : "play" }); if (run) X.step(1); }
      else if (k === "fast") { if (done) restart(); run = false; const rl = role(); autoMine = true; while (G.t < +P.W) { const t0 = G.t; if (!stepG(G, manual)) break; if (rl >= 0 && myH[t0] == null) myH[t0] = G.S[rl].O[t0]; } autoMine = false; acc = 0; dirty = true; finish(); draw3D(); setChart(); }
      else if (k === "rst") { restart(); X.result(null); }
      else if (k === "seed") { seed = newSeed(); restart(); X.result(null); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (run && !done) { acc += dt * +P.spd; let n = 0; while (acc >= 1 && n < 6) { acc -= 1; n++; if (!week()) break; } if (done) acc = 0; }
      if (run || need3) draw3D(); if (dirty && g8(dt)) drawBoard();
    },
    read() {
      const r = [["Долоо хоног", `${G.t} / ${+P.W}`], ["Эрэлт (сүүлийн)", String(G.t ? G.Dh[G.t - 1] : dem(0)), "хайрцаг"]];
      for (let k = 0; k < NS; k++) { const v = bw(G, k); r.push([`BW ${SN[k]}`, Number.isFinite(v) ? nf(v, 2) : "—"]); }
      if (P.pol === "bs") r.push(["Чений хязгаар (Ү)", nf(chen(3), 2)]);
      r.push(["Нийт зардал", mnt(costAll(G))], ["Fill rate (жижиглэн)", G.dTot ? nf(G.sold / G.dTot * 100, 1) : "—", "%"]);
      const rl = role(); if (rl >= 0) r.push([`Таны (${SA[rl]}) нөөц / хоцр.`, `${G.S[rl].inv} / ${G.S[rl].back}`]);
      return r;
    },
    busy: () => run,
    snap: () => ({ seed, t: G.t, my: myH.slice(0, G.t), run }),
    load(s) {
      if (!s) return; seed = (+s.seed >>> 0) || seed; draws(); G = newGame(); myH = Array.isArray(s.my) ? s.my.slice(0, WMX).map((v) => clamp(+v | 0, 0, 999)) : []; done = false;
      const n = clamp(+s.t | 0, 0, +P.W); while (G.t < n && stepG(G, manual)); if (G.t >= +P.W) finish(true);
      run = !!s.run && !done; acc = 0; X.act("run", { n: run ? "Түр зогсоох" : "Тоглуулах", on: run, icon: run ? "pause" : "play" }); draw3D(); dirty = true; setChart();
    },
  };
  return I;
};

/* ======================= cost — тээврийн хэлбэрийн нийт хүргэгдсэн өртөг, тэнцэх зай ======================= */
M.cost = (X) => {
  const P = X.p, MD = ["road", "rail", "air", "sea"], MN = { road: "Авто", rail: "Төмөр зам", air: "Агаар", sea: "Далай–төмөр зам" }, MCL = { road: "#ea580c", rail: "#16a34a", air: "#2563eb", sea: "#0891b2" };
  const ZC = { air: -2.0, road: -0.65, rail: 0.75, sea: 2.25 }, XA = -6.2, XB = 6.2, XBR = 3.0, XPT = 0.6, FW = 16.4, FD = 7.6;
  // чиглэл: d = [авто, төмөр зам, агаар (их тойрог), далайн хэсэг, төмөр замын хэсэг] км (ойролцоо), fb — хил хүртэлх хувь, bn — хилийн боомт
  // агаарын зай — хотын төвүүдийн хоорондох их тойргийн (haversine, R = 6371 км) зай: Шанхай 2230, Гуанжоу 2810, Гамбург 6300 км
  const OD = { sha: { n: "Шанхай → Улаанбаатар", d: [2350, 2450, 2230, 1250, 1690], fb: 0.71, fs: 0.6, bn: "Эрээн – Замын-Үүд" }, can: { n: "Гуанжоу → Улаанбаатар", d: [3550, 3650, 2810, 2800, 1690], fb: 0.81, fs: 0.6, bn: "Эрээн – Замын-Үүд" },
    ham: { n: "Гамбург → Улаанбаатар", d: [7600, 7900, 6300, 20000, 1690], fb: 0.955, fs: 0.6, bn: "Наушки – Сүхбаатар" } };
  const CT = { "20": { n: "20' (TEU)", kg: 28200, m3: 33.2, k: 0.62, L: 1.2, H: 0.48 }, "40": { n: "40' (FEU)", kg: 26700, m3: 67.7, k: 1, L: 2.4, H: 0.48 }, "40h": { n: "40' HC", kg: 26500, m3: 76.3, k: 1.05, L: 2.4, H: 0.54 } };
  // тариф — сургалтын утга ($): FTL — машин (20 т, 82 м³), LTL — тооцох т·км, төмөр зам ба далай — FEU-ийн эквивалент (k — TEU/HC коэф.)
  const TR = { ftl: { F: 450, c: 1.45, kg: 20000, m3: 82 }, ltl: { F: 120, r: 0.11 }, rail: { F: 850, c: 0.62 }, air: { F: 180, a: 1.2, b: 0.00055 }, sea: { F: 700, c: 0.075, tr: 220, F2: 650 } };
  const EI = { road: 75, rail: 25, air: 600, sea: 12 }, INS = { road: 0.003, rail: 0.0025, air: 0.0015, sea: 0.0035 }, CVT = { road: 0.3, rail: 0.4, air: 0.25, sea: 0.35 };
  const COMP = [["fx", "Тогтмол (терминал, баримт)", "#475569"], ["fr", "Хувьсах (км, кг)", "#94a3b8"], ["ins", "Даатгал", "#a78bfa"], ["inv", "Замд яваа нөөц", "#f59e0b"], ["late", "Хоцролтын эрсдэл", "#ef4444"], ["cc", "CO₂ үнэ", "#22c55e"]];
  const g8 = gate(8);
  let seed = 1, trip = 0, Ts = {}, R = {}, PH = {}, tD = 0, run = false, arr = {}, dirty = true, decided = null;

  /* ---- загвар ---- */
  function legs(D) { const o = OD[P.od] || OD.sha, r = D / o.d[0]; return { road: o.d[0] * r, rail: o.d[1] * r, air: o.d[2] * r, sea: o.d[3] * r, rl: o.d[4] * r }; }
  function calc(m, D = +P.D, val = +P.val, W = +P.W, V = +P.V) {
    const Lg = legs(D), ct = CT[P.ct] || CT["40"], nC = Math.max(1, Math.ceil(W / ct.kg), Math.ceil(V / (ct.m3 * 0.9)));
    let fx = 0, fr = 0, cw = W, t = 0, km = 0, note = "", util = NaN;
    if (m === "road") { km = Lg.road; const nT = Math.max(1, Math.ceil(W / TR.ftl.kg), Math.ceil(V / TR.ftl.m3)), ftl = nT * (TR.ftl.F + TR.ftl.c * km); cw = Math.max(W, V * 333); const ltl = TR.ltl.F + TR.ltl.r * cw / 1000 * km;
      if (ltl < ftl) { fx = TR.ltl.F; fr = ltl - fx; note = `LTL, тооцох жин ${grp(cw)} кг`; } else { fx = nT * TR.ftl.F; fr = ftl - fx; note = `FTL × ${nT} машин`; util = Math.max(W / (nT * TR.ftl.kg), V / (nT * TR.ftl.m3)); } t = 1 + km / 650 + 2; }
    else if (m === "rail") { km = Lg.rail; fx = nC * TR.rail.F * ct.k; fr = nC * TR.rail.c * ct.k * km; t = 2 + km / 400 + 4; note = `${nC} × ${ct.n}`; util = Math.max(W / (nC * ct.kg), V / (nC * ct.m3)); }
    else if (m === "air") { km = Lg.air; cw = Math.max(W, V * 167); fx = TR.air.F; fr = cw * (TR.air.a + TR.air.b * km); t = 1 + km / 8000 + 2; note = `тооцох жин ${grp(cw)} кг`; }
    else { km = Lg.sea + Lg.rl; fx = nC * (TR.sea.F + TR.sea.tr + TR.sea.F2) * ct.k; fr = nC * ct.k * (TR.sea.c * Lg.sea + TR.rail.c * Lg.rl); t = 2 + Lg.sea / 800 + 5 + Lg.rl / 400 + 4; note = `${nC} × ${ct.n}, далай ${grp(Lg.sea)} км`; util = Math.max(W / (nC * ct.kg), V / (nC * ct.m3)); }
    const ins = INS[m] * 1.1 * val, inv = val * (+P.i / 100) * t / 365, late = lnExcess(+P.dl, t, CVT[m]) * +P.pen, pOn = lnCdf(+P.dl, t, CVT[m]);
    const co2 = W / 1000 * (m === "sea" ? Lg.sea * EI.sea + Lg.rl * EI.rail : km * EI[m]) / 1e6, cc = co2 * +P.cp, tot = fx + fr + ins + inv + late + cc;
    return { m, km, fx, fr, ins, inv, late, cc, co2, tot, t, pOn, cw, nC, note, util };
  }
  function all() { for (const m of MD) R[m] = calc(m); for (const m of MD) PH[m] = phases(m); dirty = true; }
  const best = () => MD.reduce((a, m) => (R[m].tot < R[a].tot ? m : a), MD[0]);
  function sampleT() { const r = rng((seed ^ Math.imul(trip + 1, 0x9e3779b1)) >>> 0); for (const m of MD) { const p = lnP(R[m].t, CVT[m]); Ts[m] = Math.exp(p.mu + p.s * r.g()); } }
  // тэнцэх зай: нийт өртгийн муруйнуудын огтлолцол (200 … 10 000 км)
  function crossings() {
    const out = [], pairs = [["road", "rail"], ["rail", "sea"], ["road", "sea"], ["air", "road"]];
    for (const [a, b] of pairs) { let prev = null; for (let D = 200; D <= 10000; D += 50) { const v = calc(a, D).tot - calc(b, D).tot; if (prev != null && Math.sign(v) !== Math.sign(prev) && v !== 0) { out.push({ a, b, D: D - 50 * v / (v - prev) }); break; } prev = v; } }
    return out;
  }
  function phases(m) {
    const o = OD[P.od] || OD.sha, Lg = legs(+P.D), c = R[m];
    if (m === "road") { const dr = c.km / 650; return [[1, XA, XA], [dr * o.fb, XA, XBR], [2, XBR, XBR], [dr * (1 - o.fb), XBR, XB]]; }
    if (m === "rail") { const dr = c.km / 400; return [[2, XA, XA], [dr * o.fb, XA, XBR], [4, XBR, XBR], [dr * (1 - o.fb), XBR, XB]]; }
    if (m === "air") return [[1, XA, XA], [c.km / 8000, XA, XB], [2, XB, XB]];
    const dr = Lg.rl / 400; return [[2, XA, XA], [Lg.sea / 800, XA, XPT], [5, XPT, XPT], [dr * o.fs, XPT, XBR], [4, XBR, XBR], [dr * (1 - o.fs), XBR, XB]];
  }
  // хугацаа τ (хоног) → {x, i (үе шат), f}
  function where(m, tau) {
    const ph = PH[m], sc = Ts[m] / Math.max(1e-6, R[m].t); let t = tau;
    for (let i = 0; i < ph.length; i++) { const d = ph[i][0] * sc; if (t <= d || i === ph.length - 1) { const f = d > 0 ? clamp(t / d, 0, 1) : 1; return { x: lerp(ph[i][1], ph[i][2], f), i, f }; } t -= d; }
    return { x: XB, i: ph.length - 1, f: 1 };
  }

  /* ---- 3D: газар, коридорууд, терминал, хил, тээврийн хэрэгсэл, чингэлгийн дүүргэлт, зардлын самбар ---- */
  const [gcv, gc] = canvas(1640, 760), fx = (x) => (x + FW / 2) / FW * 1640, fz = (z) => (z + FD / 2) / FD * 760;
  (function () {
    const c = gc, r = rng(31); c.fillStyle = "#e6e0cf"; c.fillRect(0, 0, 1640, 760); for (let i = 0; i < 2600; i++) { c.fillStyle = `rgba(${120 + r() * 40},${110 + r() * 30},${70},${0.05 + r() * 0.06})`; c.fillRect(r() * 1640, r() * 760, 3 + r() * 6, 2 + r() * 4); }
    c.fillStyle = "#3f4650"; c.fillRect(fx(XA), fz(ZC.road - 0.28), fx(XB) - fx(XA), fz(ZC.road + 0.28) - fz(ZC.road - 0.28)); c.setLineDash([24, 16]); c.strokeStyle = "#f8fafc"; c.lineWidth = 3; c.beginPath(); c.moveTo(fx(XA), fz(ZC.road)); c.lineTo(fx(XB), fz(ZC.road)); c.stroke(); c.setLineDash([]);
    c.fillStyle = "#9ca3af"; c.fillRect(fx(XA), fz(ZC.rail - 0.26), fx(XB) - fx(XA), fz(ZC.rail + 0.26) - fz(ZC.rail - 0.26)); c.fillRect(fx(XPT), fz(ZC.sea - 0.26), fx(XB) - fx(XPT), fz(ZC.sea + 0.26) - fz(ZC.sea - 0.26));
    [[XA - 0.2, XA + 1.6], [XB - 1.6, XB + 0.2]].forEach(([a, b]) => { c.fillStyle = "#52525b"; c.fillRect(fx(a), fz(ZC.air - 0.22), fx(b) - fx(a), fz(ZC.air + 0.22) - fz(ZC.air - 0.22)); c.setLineDash([18, 12]); c.strokeStyle = "#fafafa"; c.lineWidth = 3; c.beginPath(); c.moveTo(fx(a) + 8, fz(ZC.air)); c.lineTo(fx(b) - 8, fz(ZC.air)); c.stroke(); c.setLineDash([]); });
    c.strokeStyle = "#dc2626"; c.lineWidth = 5; c.setLineDash([16, 10]); c.beginPath(); c.moveTo(fx(XBR), fz(-2.6)); c.lineTo(fx(XBR), fz(3.0)); c.stroke(); c.setLineDash([]);
    [["air", "АГААР"], ["road", "АВТО ЗАМ"], ["rail", "ТӨМӨР ЗАМ"], ["sea", "ДАЛАЙ  →  ТӨМӨР ЗАМ"]].forEach(([m, n]) => txt(c, n, fx(-1.6), fz(ZC[m] + 0.43), { f: F(22, 800), c: MCL[m], a: "center", halo: "#f5f1e6", hw: 5 }));
    txt(c, "ИЛГЭЭГЧ", fx(-7.35), fz(3.3), { f: F(22, 800), c: "#334155", a: "center" }); txt(c, "УЛААНБААТАР", fx(7.35), fz(3.3), { f: F(22, 800), c: "#334155", a: "center" });
    // коридорын урсгалын схем: зүүнээс баруун тийш нь зөвхөн тээврийн дараалал (газарзүйн чиглэл биш)
    txt(c, "урсгалын схем: илгээгч → хил → Улаанбаатар · газрын зураг биш, масштабгүй", fx(1.4), fz(3.42), { f: F(21, 800), c: "#475569", a: "center", halo: "#f5f1e6", hw: 5 });
  })();
  slab(X, FW, FD, gcv);
  const hubA = warehouse(X, 0.9, 5.2, 0.95, "#e2e8f0", "#475569"), hubB = warehouse(X, 0.9, 5.2, 0.95, "#dbeafe", "#1e3a8a"); X.add(hubA, -7.35, 0, 0.1); X.add(hubB, 7.35, 0, 0.1);
  X.tag(hubA, "Илгээгчийн терминал (ачилт, экспортын бүрдүүлэлт)"); X.tag(hubB, "Улаанбаатарын түгээлтийн төв (хүлээн авах)");
  const water = new T.Mesh(new T.PlaneGeometry(XPT - XA + 0.9, 1.0, 1, 1), waterMat(X)); water.rotation.x = -Math.PI / 2; water.position.set((XA + XPT) / 2 - 0.25, 0.012, ZC.sea); X.g.add(water); X.tag(water, "Далайн тээвэр (боомт хооронд)");
  const crane = new T.Group(); [-0.35, 0.35].forEach((dz) => { const l = X.box(0.08, 1.2, 0.08, "#f59e0b", { m: 0.4 }); l.position.set(0, 0, dz); crane.add(l); }); { const bm = X.box(0.12, 0.1, 1.3, "#f59e0b", { m: 0.4 }); bm.position.set(0, 1.2, -0.15); crane.add(bm); }
  X.add(crane, XPT + 0.05, 0, ZC.sea); X.tag(crane, "Шилжүүлэн ачих боомт: усан онгоцноос галт тэрэг рүү (THC, ачилт)");
  const rails = [[XA, XB, ZC.rail], [XPT, XB, ZC.sea]], NSL = 80, slp = imesh(X, boxG(0.06, 0.03, 0.42), X.mat("#57534e", { r: 0.9 }), NSL);
  { let n = 0; for (const [a, b, z] of rails) { [-0.11, 0.11].forEach((dz) => { const rl = X.box(b - a, 0.035, 0.03, "#71717a", { m: 0.7, r: 0.35 }); X.add(rl, (a + b) / 2, 0.03, z + dz); }); for (let x = a + 0.1; x < b && n < NSL; x += 0.2) put(slp, n++, x, 0.005, z); } U(slp); }
  [ZC.road, ZC.rail].forEach((z) => { [-0.36, 0.36].forEach((dz) => { const p = X.cyl(0.04, 0.04, 0.55, "#dc2626"); X.add(p, XBR, 0, z + dz); }); });
  const lblBr = X.label("", [XBR, 0.95, ZC.road - 0.6]);
  const fpath = pline(X, 64, "#60a5fa", { op: 0.8 }); fpath.set(Array.from({ length: 64 }, (_, i) => { const f = i / 63; return [lerp(XA, XB, f), 0.25 + 1.5 * Math.sin(Math.PI * f), ZC.air]; }));
  // тээврийн хэрэгсэл
  const wheels = (xs, r, w, z) => mergeG(xs.flatMap((x) => [-z, z].map((zz) => { const g = new T.CylinderGeometry(r, r, w, 12); g.rotateX(Math.PI / 2); g.translate(x, r, zz); return g; })));
  const truck = new T.Group(); { const cab = X.box(0.26, 0.3, 0.3, MCL.road, { r: 0.4 }); cab.position.set(0.5, 0.06, 0); truck.add(cab); const ch = X.box(1.1, 0.05, 0.28, "#334155"); ch.position.set(0, 0.07, 0); truck.add(ch);
    const ctr = X.box(0.82, 0.3, 0.28, "#b45309", { r: 0.6 }); ctr.position.set(-0.08, 0.12, 0); truck.add(ctr); truck.add(new T.Mesh(wheels([-0.42, -0.25, 0.5], 0.07, 0.05, 0.13), X.mat("#111827", { r: 0.8 }))); }
  X.add(truck, XA, 0, ZC.road); X.tag(truck, "Авто тээвэр (FTL/LTL) — товшиж сонгоно", () => pickMode("road"));
  function mkTrain(n, z) {
    const g = new T.Group(), loco = X.box(0.55, 0.32, 0.3, "#15803d", { r: 0.4 }); loco.position.set(0.3, 0.06, 0); g.add(loco);
    const wg = imesh(X, boxG(0.52, 0.05, 0.26), X.mat("#3f3f46", { r: 0.7 }), n, g), ct = imesh(X, boxG(0.48, 0.26, 0.24), own(X, "#ffffff", { r: 0.6 }), n, g, "#1d4ed8");
    const cols = ["#1d4ed8", "#b91c1c", "#0f766e", "#a16207", "#6d28d9", "#be185d"]; for (let i = 0; i < n; i++) ct.setColorAt(i, X.col(cols[i % cols.length]));
    X.add(g, XA, 0.06, z); return { g, wg, ct, n, show(k) { for (let i = 0; i < n; i++) { if (i < k) { put(wg, i, -0.3 - i * 0.56, 0.02, 0); put(ct, i, -0.3 - i * 0.56, 0.07, 0); } else { hide(wg, i); hide(ct, i); } } U(wg); U(ct); } };
  }
  const train = mkTrain(6, ZC.rail), train2 = mkTrain(4, ZC.sea); X.tag(train.g, "Төмөр замын чингэлэг тээвэр (хилд цариг солино 1435 → 1520 мм) — товшиж сонгоно", () => pickMode("rail")); X.tag(train2.g, "Далай–төмөр зам: боомтоос галт тэргээр — товшиж сонгоно", () => pickMode("sea"));
  const plane = new T.Group(); { const fu = X.cyl(0.09, 0.07, 1.0, "#e2e8f0", { r: 0.3, m: 0.2 }); fu.rotation.z = -Math.PI / 2; fu.position.set(-0.5, 0, 0); plane.add(fu);
    const wi = X.box(0.26, 0.025, 1.1, "#cbd5e1", { m: 0.3 }); wi.position.set(0, -0.01, 0); plane.add(wi); const tf = X.box(0.16, 0.22, 0.025, MCL.air); tf.position.set(-0.45, 0.04, 0); plane.add(tf); const ts = X.box(0.12, 0.02, 0.4, "#cbd5e1"); ts.position.set(-0.45, 0.02, 0); plane.add(ts); }
  X.add(plane, XA, 0.2, ZC.air); X.tag(plane, "Агаарын ачаа (тооцох жин 1 м³ = 167 кг) — товшиж сонгоно", () => pickMode("air"));
  const ship = new T.Group(); { const hull = X.box(1.3, 0.2, 0.44, "#1e293b", { r: 0.5 }); ship.add(hull); const br = X.box(0.2, 0.3, 0.36, "#f8fafc"); br.position.set(-0.5, 0.2, 0); ship.add(br);
    const sc = imesh(X, boxG(0.22, 0.12, 0.18), own(X, "#ffffff", { r: 0.6 }), 8, ship, "#b91c1c"); for (let i = 0; i < 8; i++) { put(sc, i, -0.15 + (i % 4) * 0.23, 0.2 + ((i / 4) | 0) * 0.12, 0); sc.setColorAt(i, X.col(["#b91c1c", "#1d4ed8", "#0f766e", "#a16207"][i % 4])); } U(sc); }
  X.add(ship, XA, 0, ZC.sea); X.tag(ship, "Чингэлэг тээврийн хөлөг (далай–төмөр зам) — товшиж сонгоно", () => pickMode("sea"));
  // чингэлгийн дүүргэлт (зүсэлт): ил хүрээ + ачааны шоо (эзлэхүүний ашиглалт)
  const cdem = new T.Group(); X.add(cdem, -5.0, 0.02, 3.3);
  const cbox = new T.Mesh(new T.BoxGeometry(1, 1, 1), own(X, "#93c5fd", { op: 0.14 })); cdem.add(cbox); const cedge = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(1, 1, 1)), new T.LineBasicMaterial({ color: X.col("#1e3a8a") })); cdem.add(cedge);
  const NCU = 48, cub = imesh(X, new T.BoxGeometry(1, 1, 1), own(X, "#d6b98c", { r: 0.7 }), NCU, cdem); X.tag(cbox, "Чингэлгийн зүсэлт — эзлэхүүний дүүргэлт (шоо бүр ≈ 1/48)");
  const lblC = X.label("", [-5.0, 0.62, 3.6]);
  const brd = stand(X, 7.0, 2.5, 1.5, { px: 1120 }); X.add(brd.g, 0, 0, -3.65); X.tag(brd.scr.mesh, "Нийт хүргэгдсэн өртгийн бүтэц (тээвэр бүрээр)");
  const lblD = X.label("", [-6.2, 1.9, -3.2], { cls: "big" });

  function drawCont() {
    const ct = CT[P.ct] || CT["40"], L0 = ct.L, Hh = ct.H, Dd = 0.47; cbox.scale.set(L0, Hh, Dd); cbox.position.y = Hh / 2; cedge.scale.copy(cbox.scale); cedge.position.y = Hh / 2;
    const c = R.rail, nx = L0 > 2 ? 12 : 6, n = nx * 4, u = Number.isFinite(c.util) ? clamp(+P.V / (c.nC * ct.m3), 0, 1) : 0, k = Math.round(u * n), cw = L0 / nx, ch = Hh / 2, cd = Dd / 2;
    for (let i = 0; i < NCU; i++) { if (i >= k || i >= n) { hide(cub, i); continue; } const ix = (i / 4) | 0, iy = (i % 4) >> 1, iz = i % 2; put(cub, i, -L0 / 2 + cw * (ix + 0.5), ch * (iy + 0.5), -Dd / 2 + cd * (iz + 0.5), cw * 0.92, ch * 0.92, cd * 0.92); }
    U(cub); setL(lblC, `${ct.n}: ${c.nC} ш · эзлэхүүн ${nf(clamp(+P.V / (c.nC * ct.m3), 0, 9) * 100, 0)} % · жин ${nf(+P.W / (c.nC * ct.kg) * 100, 0)} %`);
  }
  // толгойн байрлал: урт тээврийн хэрэгсэл тавцангаас гарахгүйгээр [a + урт, b] завсарт
  const head = (x, a, b, len) => a + len + (x - a) * (b - a - len) / (b - a);
  function placeVeh() {
    const tt = run || tD > 0 ? tD : 0;
    { const w = where("road", tt); truck.position.x = head(w.x, XA, XB, 0.55); }
    { const w = where("rail", tt); train.g.position.x = head(w.x, XA, XB, 0.3 + 0.56 * Math.min(6, R.rail.nC)); }
    { const w = where("air", tt), f = clamp((w.x - XA) / (XB - XA), 0, 1); plane.position.set(head(w.x, XA, XB, 0.5), 0.25 + 1.5 * Math.sin(Math.PI * f), ZC.air); plane.rotation.z = w.i === 1 ? Math.cos(Math.PI * f) * 0.35 : 0; }
    { const w = where("sea", tt), onShip = w.i <= 1 || (w.i === 2 && w.f < 0.4); ship.visible = onShip || w.i === 2; ship.position.x = head(w.i <= 1 ? Math.min(w.x, XPT - 0.75) : XPT - 0.75, XA, XPT, 0.65); train2.g.visible = !onShip; train2.g.position.x = head(w.i >= 2 ? Math.max(w.x, XPT) : XPT, XPT, XB, 0.3 + 0.56 * Math.min(4, R.sea.nC)); }
  }
  function pickMode(m) { X.setParam("sel", m); dirty = true; X.note(`Сонголт: ${MN[m]} — ${usd(R[m].tot)}, ${nf(R[m].t, 1)} хоног`); X.sync(); }
  function drawBoard() {
    dirty = false; const b = best(), sel = P.sel, mx = Math.max(...MD.map((m) => R[m].tot)) || 1;
    brd.scr.set((c, W, H) => {
      txt(c, "НИЙТ ХҮРГЭГДСЭН ӨРТӨГ (landed cost), $", 24, 32, { f: F(30, 800), c: "#93c5fd" }); txt(c, `${(OD[P.od] || OD.sha).n} · ${grp(+P.W)} кг · ${nf(+P.V, 1)} м³ · үнэ ${usd(+P.val)} · хязгаар ${+P.dl} хоног`, 24, 66, { f: F(21, 700), c: "#cbd5e1" });
      const x0 = 200, bw = W - x0 - 300;
      MD.forEach((m, k) => { const r = R[m], y = 92 + k * 68;
        if (m === sel) { rr(c, 8, y - 6, W - 16, 58, 10); c.strokeStyle = "#fde68a"; c.lineWidth = 3; c.stroke(); }
        txt(c, (m === b ? "★ " : "") + MN[m], 20, y + 14, { f: F(24, 800), c: MCL[m] === "#2563eb" ? "#60a5fa" : MCL[m] }); txt(c, `${nf(Ts[m] && (run || tD > 0) ? Ts[m] : r.t, 1)} хоног · ${nf(r.pOn * 100, 0)} %`, 20, y + 38, { f: F(18, 700), c: "#94a3b8" });
        let x = x0; for (const [key, , cl] of COMP) { const w = r[key] / mx * bw; if (w > 0.5) { c.fillStyle = cl; c.fillRect(x, y + 4, w, 34); } x += Math.max(0, w); }
        txt(c, usd(r.tot), x0 + bw + 14, y + 14, { f: F(24, 800), c: "#f8fafc" }); txt(c, `${nf(r.tot / Math.max(1, +P.W), 2)} $/кг · CO₂ ${nf(r.co2, 2)} т`, x0 + bw + 14, y + 38, { f: F(18, 700), c: "#94a3b8" });
        if (run || tD > 0) { const done = arr[m] != null; txt(c, done ? "✓" : "…", x0 - 26, y + 22, { f: F(26, 800), c: done ? (arr[m] <= +P.dl ? "#86efac" : "#fca5a5") : "#64748b", a: "center" }); } });
      let lx = 20; COMP.forEach(([, n, cl]) => { c.fillStyle = cl; c.fillRect(lx, H - 34, 18, 18); txt(c, n, lx + 24, H - 25, { f: F(18, 700), c: "#cbd5e1" }); lx += 34 + c.measureText(n).width; });
    });
    setL(lblBr, `Хил: ${(OD[P.od] || OD.sha).bn}`); setL(lblD, run || tD > 0 ? `${nf(tD, 1)}-р хоног · хязгаар ${+P.dl}` : `Хязгаар ${+P.dl} хоног`);
  }
  function setChart() {
    const cv = P.cv; X.bars(null);
    if (cv === "bar") { X.chartCfg({ x: "Тээврийн хэлбэр", y: "Нийт хүргэгдсэн өртөг, мян $", type: "line", series: [{ n: "" }], lines: [], xr: null, yr: null, logy: false }); X.bars(MD.map((m) => [MN[m], +(R[m].tot / 1000).toFixed(2), MCL[m]])); return; }
    if (cv === "dist") { const cr = crossings(); X.chartCfg({ x: "Зай (авто замаар), км", y: "Нийт өртөг, мян $", type: "line", series: MD.map((m) => ({ n: MN[m], c: MCL[m] })), xr: [200, 10000], yr: null, logy: false, lines: [{ x: +P.D, n: "Одоо", c: "#0f172a" }, ...cr.filter((q) => q.a !== "air").slice(0, 3).map((q) => ({ x: Math.round(q.D), n: `${MN[q.a][0]}=${MN[q.b][0]}`, c: "#64748b" }))] });
      MD.forEach((m, k) => { const pts = []; for (let D = 200; D <= 10000; D += 200) pts.push([D, +(calc(m, D).tot / 1000).toFixed(3)]); X.plotSet(k, pts); }); return; }
    if (cv === "val") { X.chartCfg({ x: "Барааны үнэ цэн, $/кг", y: "Нийт өртөг, $/кг", type: "line", series: MD.map((m) => ({ n: MN[m], c: MCL[m] })), xr: [0, 400], yr: null, logy: true, lines: [{ x: +P.val / Math.max(1, +P.W), n: "Одоо", c: "#0f172a" }] });
      MD.forEach((m, k) => { const pts = []; for (let v = 2; v <= 400; v += 8) pts.push([v, +(calc(m, +P.D, v * +P.W).tot / Math.max(1, +P.W)).toFixed(4)]); X.plotSet(k, pts); }); return; }
    const tmax = Math.max(...MD.map((m) => R[m].t)) * 1.9; X.chartCfg({ x: "Хүргэлтийн хугацаа, хоног", y: "P(T ≤ t)", type: "line", series: MD.map((m) => ({ n: MN[m], c: MCL[m] })), xr: [0, Math.ceil(tmax)], yr: [0, 1], logy: false, lines: [{ x: +P.dl, n: "Хязгаар", c: "#dc2626" }] });
    MD.forEach((m, k) => { const pts = []; for (let i = 0; i <= 80; i++) { const t = tmax * i / 80; pts.push([+t.toFixed(2), +lnCdf(t, R[m].t, CVT[m]).toFixed(4)]); } X.plotSet(k, pts); });
  }
  function decide() {
    const b = best(), s = R[P.sel] || R.road, rb = R[b]; let sc = Math.round(100 * rb.tot / Math.max(1e-9, s.tot)); if (s.pOn < 0.9) sc = Math.max(0, sc - 20); decided = { sc, b };
    X.row([MN[P.sel], `${grp(+P.W)} / ${grp(s.cw)}`, +(s.fx + s.fr).toFixed(0), +s.inv.toFixed(0), +s.late.toFixed(0), +s.tot.toFixed(0), +s.t.toFixed(1), +s.co2.toFixed(2)]); X.step(4); X.step(5);
    X.result(`<b>Сонголт — ${MN[P.sel]}:</b> ${usd(s.tot)} (${nf(s.tot / Math.max(1, +P.W), 2)} $/кг), дундаж ${nf(s.t, 1)} хоног, хугацаандаа хүрэх магадлал ${nf(s.pOn * 100, 0)} %, CO₂ ${nf(s.co2, 2)} т. ${P.sel === b ? "<b>Хамгийн бага нийт өртөгтэй хэлбэр ✓</b>" : `Хамгийн бага: <b>${MN[b]}</b> ${usd(rb.tot)} — таных ${nf((s.tot / rb.tot - 1) * 100, 1)} %-иар их`}.${s.pOn < 0.9 ? " Хугацааны хязгаарыг 90 %-иас бага магадлалтай хангана — нөөц эсвэл хурдан хэлбэр шаардлагатай." : ""} Оноо: <b>${sc}/100</b>.`);
  }

  const I = {
    title: "Тээврийн хэлбэрийн зардал: авто, төмөр зам, агаар, далай–төмөр замын нийт хүргэгдсэн өртөг ба тэнцэх зай",
    goal: "Ачааны <b>жин, эзлэхүүн, үнэ цэн, зай, хугацааны хязгаар</b>-аас хамааруулан дөрвөн тээврийн хэлбэрийн <b>нийт хүргэгдсэн өртөг</b>-ийг (тогтмол ба хувьсах тариф, даатгал, <b>замд яваа нөөцийн өртөг</b> = V·i·t/365, хоцролтын хүлээгдэх өртөг, CO₂) тооцоолж харьцуулах; <b>тооцох жин</b>, чингэлгийн тоо ба дүүргэлтийг тодорхойлох; <b>тэнцэх зай</b>-г олж, тээврийн хэлбэрийг сонгож тээвэрлэлтийг гүйцэтгэх.",
    kit: ["Тээвэр зуучийн тарифын хүснэгт (сургалтын утга, $)", "Чингэлэг: 20' (TEU), 40' (FEU), 40' HC (ISO 668)", "Агаарын ачааны тооцох жингийн дүрэм (IATA 1:6000)", "Ачааны жин, хэмжээс, нэхэмжлэхийн үнэ", "Хүргэлтийн хугацааны түүх (логнормал тархалт)", "GLEC / ISO 14083 ялгарлын коэффициент"],
    theory: "<p><b>Тооцох жин:</b> агаар — max(бодит, V·167 кг/м³) (IATA 1:6000 см³/кг); авто LTL — max(бодит, V·333 кг/м³); FTL — машин бүр 20 т / 82 м³. Чингэлгийн тоо n = max(⌈W/даац⌉, ⌈V/(0.9·эзлэхүүн)⌉); дүүргэлт = V/(n·эзлэхүүн).</p>" +
      "<p><b>Тээврийн хөлс</b> = тогтмол (терминал, THC, баримт, хилийн шилжүүлэн ачилт) + хувьсах (машин·км, FEU·км, тооцох кг). Нийт хүргэгдсэн өртөг TLC = хөлс + даатгал (1.1·V·хувь) + <b>замд яваа нөөц V·i·t/365</b> + хоцролтын хүлээгдэх өртөг + CO₂·үнэ.</p>" +
      "<p><b>Хугацаа</b> T ~ логнормал(дундаж t, CV): P(T ≤ t<sub>хязгаар</sub>) = Φ((ln t<sub>хязгаар</sub> − μ)/σ); хоцролт E[(T − k)⁺] = t·Φ(d₁) − k·Φ(d₁ − σ), d₁ = (μ + σ² − ln k)/σ; хоцролтын өртөг = торгууль/хоног × E[(T − k)⁺].</p>" +
      "<p><b>Тэнцэх зай:</b> F<sub>1</sub> + c<sub>1</sub>D = F<sub>2</sub> + c<sub>2</sub>D → D* = (F<sub>2</sub> − F<sub>1</sub>)/(c<sub>1</sub> − c<sub>2</sub>): төмөр зам тогтмол зардал ихтэй ч км-ийн зардал бага тул хол зайд ашигтай. <b>CO₂</b> = т·км × коэффициент (авто 75, төмөр зам 25, агаар 600, далай 12 г/т·км — GLEC-ийн ойролцоо, сургалтын). Тариф, хугацаа, зай — сургалтын утга; Монголын төмөр зам 1520 мм цариг тул хилд шилжүүлэн ачина.</p>",
    safety: "Чингэлгийг даацаас хэтрүүлэхгүй, ачааг жигд хуваарилж бэхэлнэ (CTU Code — IMO/ILO/UNECE); баталгаажсан бохир жинг (VGM, SOLAS) мэдүүлнэ; аюултай ачааг IMDG, ADR, RID, IATA DGR-ийн дагуу ангилж шошголно; ачих, буулгах үед кран, сэрээт ачигчийн бүсэд хүн зогсохгүй.",
    steps: ["Ачааны жин, эзлэхүүн, үнэ цэн, хугацааны хязгаарыг оруулна", "Тооцох жин, чингэлгийн тоо ба дүүргэлтийг тодорхойлно", "Хэлбэр бүрийн тогтмол, хувьсах зардал, замд яваа нөөцийн өртгийг харьцуулна", "Тэнцэх зайг тооцож тээврийн хэлбэр солигдох цэгийг олно", "Тээврийн хэлбэрээ сонгож тээвэрлэлтийг гүйцэтгэнэ", "Хоцролтын эрсдэл ба CO₂-ийг тооцож шийдвэрээ дүгнэнэ"],
    params: [
      { k: "od", n: "Чиглэл", opts: Object.keys(OD).map((k) => [k, OD[k].n]), v: "sha" },
      { k: "D", n: "Зай (авто замаар)", u: "км", min: 300, max: 9000, step: 50, v: 2350 },
      { k: "W", n: "Ачааны бодит жин", u: "кг", min: 50, max: 60000, step: 50, v: 9000 },
      { k: "V", n: "Эзлэхүүн", u: "м³", min: 0.2, max: 150, step: 0.1, v: 38 },
      { k: "val", n: "Ачааны үнэ цэн", u: "$", min: 1000, max: 2000000, step: 1000, v: 180000 },
      { k: "dl", n: "Хүргэх хугацааны хязгаар", u: "хоног", min: 2, max: 60, step: 1, v: 18 },
      { k: "pen", n: "Хоцролтын торгууль (зогсолтын өртөг)", u: "$/хоног", min: 0, max: 5000, step: 50, v: 600 },
      { k: "i", n: "Хөрөнгийн өртөг (жилийн хүү)", u: "%", min: 4, max: 30, step: 1, v: 14 },
      { k: "cp", n: "Нүүрстөрөгчийн үнэ", u: "$/т CO₂", min: 0, max: 150, step: 5, v: 40 },
      { k: "ct", n: "Чингэлэг", opts: [["40", "40' (FEU)"], ["20", "20' (TEU)"], ["40h", "40' HC"]], v: "40" },
      { k: "sel", n: "Миний сонгох хэлбэр", opts: MD.map((m) => [m, MN[m]]), v: "rail" },
      { k: "spd", n: "Тээвэрлэлтийн хурд", u: "хоног/с", min: 1, max: 12, step: 1, v: 4 },
      { k: "cv", n: "График", opts: [["bar", "Нийт өртөг (хэлбэрээр)"], ["dist", "Өртөг ба зай (тэнцэх зай)"], ["val", "Нэгж өртөг ба үнэ цэн"], ["cdf", "Хугацааны тархалт P(T ≤ t)"]], v: "bar" },
    ],
    actions: [{ k: "go", n: "Тээвэрлэх (4 хэлбэрийг зэрэг)", pri: true, icon: "play" }, { k: "best", n: "Хамгийн бага өртөгтэйг олох", icon: "search" }, { k: "be", n: "Тэнцэх зайг тооцох", icon: "zap" }, { k: "rec", n: "Сонголтоо бүртгэх", icon: "check" }, { k: "seed", n: "Хугацааны шинэ түүвэр", icon: "shuffle" }],
    chart: { x: "Тээврийн хэлбэр", y: "Нийт өртөг, мян $", type: "line", series: [{ n: "" }] },
    cols: ["Хэлбэр", "Жин / тооцох жин, кг", "Тээврийн хөлс, $", "Замд яваа нөөц, $", "Хоцролтын эрсдэл, $", "Нийт, $", "Хоног", "CO₂, т"],
    view: { pos: [0, 10.8, 13.4], target: [0, 0.5, -0.2] },
    reset() { seed = newSeed(); trip = 0; tD = 0; run = false; arr = {}; decided = null; all(); sampleT(); train.show(Math.min(6, R.rail.nC)); train2.show(Math.min(4, R.sea.nC)); drawCont(); placeVeh(); setChart(); X.result(null); },
    onParam(k) {
      if (k === "od") { X.setParam("D", (OD[P.od] || OD.sha).d[0]); }
      if (["W", "V", "val", "dl"].includes(k)) X.step(0);
      if (k === "spd") return;
      all(); if (!run) { tD = 0; arr = {}; sampleT(); } train.show(Math.min(6, R.rail.nC)); train2.show(Math.min(4, R.sea.nC)); drawCont(); placeVeh(); if (["W", "V", "ct"].includes(k)) X.step(1); setChart();
    },
    onAction(k) {
      if (k === "go") { if (run) { run = false; X.act("go", { n: "Тээвэрлэх (4 хэлбэрийг зэрэг)", on: false, icon: "play" }); return; } trip++; sampleT(); tD = 0; arr = {}; run = true; X.act("go", { n: "Зогсоох", on: true, icon: "pause" }); X.step(4); }
      else if (k === "best") { X.step(2); X.setParam("cv", "bar"); setChart(); const s = MD.slice().sort((a, b) => R[a].tot - R[b].tot), r0 = R[s[0]];
        X.result(`<b>Эрэмбэ (нийт хүргэгдсэн өртөг):</b> ${s.map((m, i) => `${i + 1}. ${MN[m]} ${usd(R[m].tot)} (${nf(R[m].t, 1)} хоног, ${esc(R[m].note)})`).join("; ")}. Хамгийн бага — <b>${MN[s[0]]}</b>: тээврийн хөлс ${usd(r0.fx + r0.fr)}, замд яваа нөөц ${usd(r0.inv)}, хоцролтын эрсдэл ${usd(r0.late)}, CO₂ ${usd(r0.cc)}. Агаарын тооцох жин ${grp(R.air.cw)} кг${R.air.cw > +P.W ? " (эзлэхүүнээр тооцогдов)" : ""}.`); }
      else if (k === "be") { X.step(3); X.setParam("cv", "dist"); setChart(); const cr = crossings(), Lg = legs(+P.D), rd = calc("road", 1000), rl = calc("rail", 1000), rd2 = calc("road", 2000), rl2 = calc("rail", 2000);
        const cR = (rd2.fx + rd2.fr - rd.fx - rd.fr) / 1000, cL = (rl2.fx + rl2.fr - rl.fx - rl.fr) / 1000, FR = rd.fx + rd.fr - cR * 1000, FL = rl.fx + rl.fr - cL * 1000, Df = cR > cL ? (FL - FR) / (cR - cL) : NaN;
        X.result(`<b>Тэнцэх зай (нийт өртгөөр):</b> ${cr.length ? cr.map((q) => `${MN[q.a]} = ${MN[q.b]} ≈ <b>${grp(q.D)} км</b>`).join("; ") : "огтлолцол 200–10 000 км-т алга"}. Зөвхөн тээврийн хөлсөөр (авто ↔ төмөр зам): D* = (F<sub>т.з</sub> − F<sub>авто</sub>)/(c<sub>авто</sub> − c<sub>т.з</sub>) = (${usd(FL)} − ${usd(FR)})/(${nf(cR, 2)} − ${nf(cL, 2)} $/км) ≈ <b>${Number.isFinite(Df) && Df > 0 ? grp(Df) + " км" : "—"}</b>. Одоогийн зай ${grp(+P.D)} км (төмөр зам ${grp(Lg.rail)} км).`); }
      else if (k === "rec") decide();
      else if (k === "seed") { seed = newSeed(); trip = 0; sampleT(); tD = 0; arr = {}; placeVeh(); dirty = true; }
    },
    tick(dt, t) {
      dt = clamp(fin(dt), 0, 0.05); water.material.uniforms.uT.value = fin(t);
      if (run) { tD += dt * +P.spd; for (const m of MD) if (arr[m] == null && tD >= Ts[m]) { arr[m] = Ts[m]; X.note(`${MN[m]}: ${nf(Ts[m], 1)} хоногт хүрэв${Ts[m] > +P.dl ? " — хязгаараас хоцорсон" : ""}`, Ts[m] > +P.dl); }
        let na = 0; for (const m of MD) if (arr[m] != null) na++; dirty = true; if (na === MD.length) { run = false; X.act("go", { n: "Тээвэрлэх (4 хэлбэрийг зэрэг)", on: false, icon: "play" }); decide(); } placeVeh(); }
      if (dirty && g8(dt)) drawBoard();
    },
    read() {
      const s = R[P.sel] || R.road, b = best();
      return [["Сонгосон", MN[P.sel]], ["Нийт хүргэгдсэн өртөг", usd(s.tot)], ["Нэгж өртөг", nf(s.tot / Math.max(1, +P.W), 2), "$/кг"], ["Дундаж хугацаа", nf(s.t, 1), "хоног"], ["Хязгаарт хүрэх магадлал", nf(s.pOn * 100, 0), "%"], ["Тооцох жин (агаар)", grp(R.air.cw), "кг"],
        ["Чингэлэг", `${R.rail.nC} × ${(CT[P.ct] || CT["40"]).n}`], ["CO₂", nf(s.co2, 2), "т"], ["Хамгийн бага", `${MN[b]} ${usd(R[b].tot)}`], ...(run || tD > 0 ? [["Тээвэрлэлтийн хоног", nf(tD, 1)]] : []), ...(decided ? [["Оноо", `${decided.sc}/100`]] : [])];
    },
    busy: () => run,
    snap: () => ({ seed, trip, tD, run, decided }),
    load(s) { if (!s) return; seed = (+s.seed >>> 0) || seed; trip = clamp(+s.trip | 0, 0, 1e6); all(); sampleT(); tD = clamp(fin(+s.tD), 0, 400); run = !!s.run; const d = s.decided; decided = d && typeof d === "object" && MD.includes(d.b) && Number.isFinite(+d.sc) ? { sc: clamp(Math.round(+d.sc), 0, 100), b: d.b } : null; arr = {}; for (const m of MD) if (tD >= Ts[m]) arr[m] = Ts[m]; X.act("go", { n: run ? "Зогсоох" : "Тээвэрлэх (4 хэлбэрийг зэрэг)", on: run, icon: run ? "pause" : "play" }); train.show(Math.min(6, R.rail.nC)); train2.show(Math.min(4, R.sea.nC)); drawCont(); placeVeh(); setChart(); },
  };
  return I;
};

/* ======================= customs — Incoterms 2020, баримтын нийцэл, БТКУС, гаалийн үнэ, суваг ======================= */
// ISO 6346: чингэлгийн дугаарын шалгах орон — үсэг 10…38 (11-ийн үржвэрийг алгасна), Σ v·2ⁱ mod 11 mod 10
const ISO_L = (() => { const m = {}; let v = 10; for (let i = 0; i < 26; i++) { if (v % 11 === 0) v++; m[String.fromCharCode(65 + i)] = v++; } return m; })();
function iso6346(ow, sn) { const s = ow + sn; let t = 0; for (let i = 0; i < 10; i++) t += (ISO_L[s[i]] ?? +s[i]) * 2 ** i; return (t % 11) % 10; }
M.customs = (X) => {
  const P = X.p, INC = ["EXW", "FCA", "FAS", "FOB", "CFR", "CIF", "CPT", "CIP", "DAP", "DPU", "DDP"], SEA = new Set(["FAS", "FOB", "CFR", "CIF"]);
  const NX = [-7.0, -4.3, -1.2, 2.0, 4.6, 7.0], PZ = 0.4, MDN = { sr: "Далай + төмөр зам (чингэлэг)", rail: "Төмөр зам (шууд)", road: "Авто тээвэр" };
  const NODE = (md) => ["Шанхай, үйлдвэр", md === "sr" ? "Шанхай боомт" : md === "rail" ? "Шанхай, ачааны өртөө" : "Шанхай, авто терминал", md === "sr" ? "Тяньжинь боомт" : "—", "Замын-Үүд (хил)", "УБ, гаалийн баталгаат агуулах", "Худалдан авагчийн агуулах"];
  // зардлын алхам: a → b зангилаа, c(n, md) — $ (сургалтын утга, n — чингэлгийн тоо); pre — хил хүртэлх (гаалийн үнэд орно)
  const STEP = [
    { k: "pack", n: "Экспортын савлагаа, тэмдэглэгээ", a: 0, b: 0, pre: 1, c: (n) => 150 + 40 * n }, { k: "load", n: "Үйлдвэрт ачих", a: 0, b: 0.25, pre: 1, c: (n) => 80 * n },
    { k: "expc", n: "Экспортын гаалийн бүрдүүлэлт", a: 0.25, b: 0.5, pre: 1, c: () => 120 }, { k: "pre", n: "Урьдчилсан тээвэр (үйлдвэр → терминал)", a: 0.5, b: 1, pre: 1, c: (n) => 260 * n },
    { k: "thcO", n: "Гарах терминалын THC, ачилт", a: 1, b: 1.15, pre: 1, c: (n) => 150 * n }, { k: "main", n: "Үндсэн тээвэр", a: 1.15, b: 2, pre: 1, c: (n, md) => (md === "sr" ? 650 : md === "rail" ? 1900 : 2400) * n },
    { k: "thcD", n: "Тяньжинь: THC, шилжүүлэн ачилт", a: 2, b: 2.2, pre: 1, c: (n, md) => md === "sr" ? 260 * n : 0 }, { k: "rail2", n: "Төмөр зам Тяньжинь → хил", a: 2.2, b: 3, pre: 1, c: (n, md) => md === "sr" ? 900 * n : 0 },
    { k: "gauge", n: "Хил: царигийн солилт / боомтын хураамж", a: 3, b: 3.2, pre: 0, c: (n, md) => (md === "road" ? 60 : 180) * n }, { k: "onc", n: "Дотоод тээвэр Замын-Үүд → УБ", a: 3.2, b: 4, pre: 0, c: (n) => 600 * n },
    { k: "unl", n: "Баталгаат агуулахад буулгах", a: 4, b: 4.15, pre: 0, c: (n) => 90 * n }, { k: "impc", n: "Импортын бүрдүүлэлт (зуучлал)", a: 4.15, b: 4.3, pre: 0, c: () => 150 },
    { k: "duty", n: "Гаалийн албан татвар, НӨАТ", a: 4.3, b: 4.5, pre: 0, c: () => 0 }, { k: "del", n: "Худалдан авагч руу хүргэх", a: 4.5, b: 5, pre: 0, c: (n) => 120 * n },
  ];
  const UPTO = (k) => STEP.slice(0, STEP.findIndex((s) => s.k === k) + 1).map((s) => s.k);
  const CPT = UPTO("onc").filter((k) => k !== "unl" && k !== "impc" && k !== "duty");
  // нөхцөл: s — худалдагчийн төлөх алхам, r / c — эрсдэл / зардал шилжих цэг (зангилааны индекс), ins — даатгалын үүрэг (ICC A/C), own — худалдагч өөрийн эрсдэлд даатгана
  const TERM = { EXW: { sh: "Үйлдвэрээс", s: ["pack"], r: 0, c: 0, pl: "Шанхай, худалдагчийн үйлдвэр" }, FCA: { sh: "Тээвэрлэгчид хүлээлгэн өгөх", s: UPTO("expc"), r: 0.25, c: 0.25, pl: "Шанхай, худалдагчийн үйлдвэр (тээвэрлэгчид ачиж өгнө)" },
    FAS: { sh: "Хөлгийн хажууд", s: UPTO("pre"), r: 1, c: 1, pl: "Шанхай боомт (хөлгийн хажууд)" }, FOB: { sh: "Хөлөг дээр", s: UPTO("thcO"), r: 1.15, c: 1.15, pl: "Шанхай боомт (хөлөг дээр)" },
    CFR: { sh: "Тээврийн хөлс төлсөн", s: UPTO("main"), r: 1.15, c: 2, pl: "Тяньжинь боомт" }, CIF: { sh: "Хөлс, даатгал төлсөн", s: UPTO("main"), r: 1.15, c: 2, pl: "Тяньжинь боомт", ins: "C" },
    CPT: { sh: "Тээвэр төлсөн", s: CPT, r: 0.25, c: 4, pl: "Улаанбаатар, баталгаат агуулах" }, CIP: { sh: "Тээвэр, даатгал төлсөн", s: CPT, r: 0.25, c: 4, pl: "Улаанбаатар, баталгаат агуулах", ins: "A" },
    DAP: { sh: "Газарт хүргэсэн", s: CPT, r: 4, c: 4, pl: "Улаанбаатар, баталгаат агуулах (буулгахад бэлэн)", own: 1 }, DPU: { sh: "Буулгаж хүргэсэн", s: CPT.concat(["unl"]), r: 4.15, c: 4.15, pl: "Улаанбаатар, баталгаат агуулах (буулгасан)", own: 1 },
    DDP: { sh: "Татвар төлж хүргэсэн", s: STEP.map((s) => s.k), r: 5, c: 5, pl: "Худалдан авагчийн агуулах (татвар төлсөн)", own: 1 } };
  // бараа ба БТКУС (HS 2022) нэр дэвшигч: [код, тайлбар, татварын хувь — "g" = ерөнхий (параметр), тоо = сургалтын тогтмол]; эхнийх нь зөв
  const PROD = [
    { sh: "Зөөврийн компьютер", n: "Зөөврийн компьютер, 1.6 кг, 14\" дэлгэцтэй", u: "ш", q: 360, nw: 2.0, gw: 2.6, cert: 0, risk: 12, hs: [["8471.30", "Зөөврийн автомат өгөгдөл боловсруулах машин, ≤ 10 кг", "g"], ["8471.41", "Бусад АӨБМ: нэг их биед төв процессор, оролт ба гаралтын төхөөрөмж", "g"], ["8517.13", "Ухаалаг гар утас", 0], ["8528.52", "АӨБМ-д шууд залгах монитор", 15]] },
    { sh: "Хөргөгч-хөлдөөгч", n: "Хөргөгч-хөлдөөгч, тусдаа гадна хаалгатай, 320 л", u: "ш", q: 120, nw: 62, gw: 70, cert: 1, risk: 8, hs: [["8418.10", "Хөргөгч-хөлдөөгч хосолсон, тусдаа гадна хаалга эсвэл шургуулгатай", "g"], ["8418.21", "Ахуйн хөргөгч, компрессортой", "g"], ["8418.30", "Хайрцган хөлдөөгч, ≤ 800 л", 0], ["8415.10", "Цонх, хананы агааржуулагч", 15]] },
    { sh: "Суудлын шинэ дугуй", n: "Суудлын автомашины шинэ радиал дугуй 205/55 R16", u: "ш", q: 900, nw: 8.6, gw: 8.8, cert: 1, risk: 15, hs: [["4011.10", "Резинэн шинэ пневмат дугуй — суудлын автомашинд", "g"], ["4011.20", "Резинэн шинэ пневмат дугуй — автобус, ачааны машинд", 0], ["4012.11", "Сэргээсэн (протектор шинэчилсэн) дугуй — суудлын", 15], ["8708.70", "Тээврийн хэрэгслийн обуд, түүний эд анги", "g"]] },
    { sh: "Наранцэцгийн тос", n: "Наранцэцгийн цэвэршүүлсэн тос, 1 л сав", u: "л", q: 18000, nw: 0.92, gw: 1.05, cert: 1, risk: 20, hs: [["1512.19", "Наранцэцгийн тос — түүхий бус (цэвэршүүлсэн)", "g"], ["1512.11", "Наранцэцгийн тос — түүхий", 0], ["1507.90", "Шар буурцгийн тос — түүхий бус", "g"], ["1517.90", "Хүнсний тос, өөхний бусад хольц", 15]] },
    { sh: "Ноосон свитер", n: "Ноосон сүлжмэл свитер, эмэгтэй", u: "ш", q: 4000, nw: 0.45, gw: 0.55, cert: 0, risk: 18, hs: [["6110.11", "Сүлжмэл свитер, пуловер — ноосон", "g"], ["6110.12", "Сүлжмэл свитер — Кашмир ямааны ноолуурын", "g"], ["6110.20", "Сүлжмэл свитер — хөвөн даавуун", 0], ["6110.30", "Сүлжмэл свитер — хиймэл утаснаас", 15]] },
    { sh: "Портланд цемент", n: "Портланд цемент, саарал, 50 кг уут", u: "т", q: 52, nw: 1000, gw: 1010, cert: 1, risk: 6, hs: [["2523.29", "Портланд цемент — цагаанаас бусад", "g"], ["2523.21", "Цагаан портланд цемент", 15], ["2523.10", "Цементийн клинкер", 0], ["2523.90", "Бусад гидравлик цемент", "g"]] },
  ];
  const DOCN = ["Худалдааны нэхэмжлэх", "Баглааны жагсаалт", "Тээврийн баримт", "Гарал үүслийн гэрчилгээ (АПТА)", "Даатгалын гэрчилгээ", "Тохирлын гэрчилгээ"];
  const ISS = [["Нийт дүн ≠ тоо × нэгж үнэ (арифметик алдаа)", "Incoterms-ийн нэрлэсэн газар заагаагүй", "Валют заагаагүй"], ["Бохир жин тээврийн баримтаас зөрсөн", "Баглааны тоо нэхэмжлэхээс зөрсөн"],
    ["Чингэлгийн дугаарын шалгах орон буруу (ISO 6346)", "Хүлээн авагчийн нэр нэхэмжлэхээс зөрсөн", "«Shipped on board» тэмдэглэл, огноо алга"], ["Гарал үүслийн улс нэхэмжлэхээс зөрсөн", "Ачилтаас 30 хоногийн дараа олгосон"],
    ["Даатгалын дүн CIF үнийн 110 %-иас бага", "Нөхцөл ICC (C) — CIP-д ICC (A) шаардлагатай"], ["Гэрчилгээний хүчинтэй хугацаа дууссан"]];
  const OWN = ["MSKU", "TGHU", "CSNU", "OOLU", "TCLU", "CMAU"];
  const g8 = gate(8), cSel = X.col("#f59e0b"), cBuy = X.col("#2563eb");
  let seed = 1, docs = [], cont = [], hsSel = -1, hsOk = null, adj = new Set(), cvU = null, sub = null, tries = 0, open = -1, dirty = true, anim = null, light = 0;
  const pr = () => PROD[clamp(+P.prod | 0, 0, PROD.length - 1)], TM = () => TERM[P.inc] || TERM.FCA, nC = () => clamp(+P.n | 0, 1, 4);
  const xAt = (u) => { const i = clamp(Math.floor(u), 0, 4), f = clamp(u - i, 0, 1); return lerp(NX[i], NX[Math.min(5, i + 1)], f); };

  /* ---- зардал, гаалийн үнэ, татвар ---- */
  function costs() {
    const md = P.mode, n = nC(), t = TM(), o = {}; let pre = +P.val;
    for (const s of STEP) { o[s.k] = s.c(n, md); if (s.pre) pre += o[s.k]; }
    const insRate = t.ins === "C" ? 0.0015 : 0.003, insured = !!(t.ins || t.own || P.bins), ins = insured ? insRate * 1.1 * pre : 0, insBy = t.ins || t.own ? "s" : P.bins ? "b" : "-";
    const seller = new Set(t.s); let sellerC = 0, buyerC = 0; for (const s of STEP) { if (s.k === "duty") continue; if (seller.has(s.k)) sellerC += o[s.k]; else buyerC += o[s.k]; }
    if (insBy === "s") sellerC += ins; else if (insBy === "b") buyerC += ins;
    const cv = pre + ins; return { o, ins, insBy, insRate, cv, seller, sellerC, buyerC, inv0: +P.val + sellerC };
  }
  const rateOf = (h) => h[2] === "g" ? +P.duty : +h[2];
  function taxes(cvUsd, h, pref) { const ex = +P.ex, cvT = cvUsd * ex, r = rateOf(h) * (pref ? 1 - 0.25 : 1), duty = cvT * r / 100, vat = (cvT + duty) * +P.vat / 100, fee = 25000; return { cvT, r, duty, vat, fee, tot: duty + vat + fee }; }
  // тохируулгын мөрүүд: худалдан авагчийн тусад нь төлсөн хил хүртэлх зардал (+), нэхэмжлэхэд орсон хилээс хойших зардал (−)
  function adjLines(C) {
    const L0 = [], h = pr().hs[0];
    for (const s of STEP) { if (s.k === "duty" || s.k === "pack") continue; const v = C.o[s.k]; if (!(v > 0)) continue; const sel = C.seller.has(s.k);
      L0.push({ k: s.k, n: s.n, sign: sel ? -1 : 1, v, ok: sel ? !s.pre : !!s.pre }); }
    if (C.insBy === "b") L0.push({ k: "ins", n: "Ачааны даатгал (худалдан авагч)", sign: 1, v: C.ins, ok: true });
    if (P.inc === "DDP") { const tx = taxes(C.cv, h, docOk(3)); L0.push({ k: "duty", n: "Импортын татвар, НӨАТ (DDP үнэд орсон)", sign: -1, v: (tx.duty + tx.vat) / +P.ex, ok: true }); }
    return L0;
  }
  function invoice(C) { let v = C.inv0; if (P.inc === "DDP") { const tx = taxes(C.cv, pr().hs[0], docOk(3)); v += (tx.duty + tx.vat) / +P.ex; } return v; }

  /* ---- баримт ---- */
  const docReq = (i) => i <= 2 ? 1 : i === 3 ? 0 : i === 4 ? (TM().ins ? 1 : 0) : pr().cert;
  const issApplies = (i, j) => !(i === 2 && j === 2 && P.mode !== "sr") && !(i === 4 && j === 1 && P.inc !== "CIP");
  const docBad = (i) => { const d = docs[i]; return !!d && d.iss >= 0 && !d.fixed && issApplies(i, d.iss); };
  const docOk = (i) => !!docs[i] && !docBad(i);
  function genDocs() {
    const r = rng((seed ^ 0xd0c5) >>> 0), bad = 1 - +P.qual / 100; docs = DOCN.map((n, i) => { const j = r() < bad ? (r() * ISS[i].length) | 0 : -1; return { i, iss: j, st: "new", fixed: false }; });
    cont = Array.from({ length: 4 }, () => { const ow = OWN[(r() * OWN.length) | 0], sn = String(100000 + ((r() * 900000) | 0)); return { ow, sn, cd: iso6346(ow, sn) }; });
  }
  function docFields(i) {
    const p = pr(), C = costs(), d = docs[i], bad = docBad(i), j = d.iss, n = nC(), gw = Math.round(p.q * n * p.gw), np = Math.round(p.q * n / (p.u === "т" ? 1 : p.u === "л" ? 12 : 4));
    const inv = invoice(C), qty = p.q * n, up = inv / qty, cn = cont.slice(0, n).map((c, k) => `${c.ow} ${c.sn} ${bad && i === 2 && j === 0 && k === 0 ? (c.cd + 3) % 10 : c.cd}`).join(", ");
    const F0 = { 0: [["Худалдагч", "Shanghai Trade Co., Ltd (Хятад)"], ["Худалдан авагч", "«Тал Импэкс» ХХК, Улаанбаатар"], ["Нөхцөл", bad && j === 1 ? `${P.inc} Incoterms® 2020` : `${P.inc} ${TM().pl}, Incoterms® 2020`], ["Валют", bad && j === 2 ? "—" : "USD"], ["Бараа", p.n], ["Тоо хэмжээ", `${grp(qty)} ${p.u}`], ["Нэгж үнэ", `${nf(up, 2)}`], ["Нийт дүн", bad && j === 0 ? usd(inv * 1.08) : usd(inv)], ["Гарал үүсэл", "Хятад"]],
      1: [["Баглаа", `${grp(bad && j === 1 ? np - 6 : np)} ш`], ["Цэвэр жин", `${grp(p.q * n * p.nw)} кг`], ["Бохир жин", `${grp(bad && j === 0 ? gw * 0.93 : gw)} кг`], ["Чингэлэг", cn]],
      2: [["Баримт", P.mode === "sr" ? "Коносамент (B/L) + СМГС-ийн тээврийн баримт" : P.mode === "rail" ? "СМГС-ийн тээврийн баримт (накладная)" : "CMR тээврийн баримт"], ["Ачигч", "Shanghai Trade Co., Ltd"], ["Хүлээн авагч", bad && j === 1 ? "«Тал Импорт» ХХК" : "«Тал Импэкс» ХХК"], ["Ачих / буулгах", `${NODE(P.mode)[1]} → ${NODE(P.mode)[4]}`], ["Бохир жин", `${grp(gw)} кг`], ["Чингэлэг", cn], ...(P.mode === "sr" ? [["Ачилтын тэмдэглэл", bad && j === 2 ? "—" : "Shipped on board, 2026-11-28"]] : [])],
      3: [["Маягт", "АПТА-гийн гарал үүслийн гэрчилгээ"], ["Гарал үүслийн улс", bad && j === 0 ? "Вьетнам" : "Хятад"], ["Шалгуур", "A (бүрэн үйлдвэрлэсэн) / B (нэмэгдсэн өртөг)"], ["Олгосон огноо", bad && j === 1 ? "2027-01-02" : "2026-11-26"]],
      4: [["Даатгалын дүн", usd((bad && j === 0 ? 1.0 : 1.1) * (C.cv - C.ins))], ["Нөхцөл", P.inc === "CIP" && !(bad && j === 1) ? "ICC (A) — бүх эрсдэл" : "ICC (C)"], ["Хамрах хүрээ", `${NODE(P.mode)[0]} → ${NODE(P.mode)[5]}`], ["Даатгуулагч", C.insBy === "s" ? "Худалдагч (нөхцөлөөр)" : C.insBy === "b" ? "Худалдан авагч" : "— даатгаагүй"]],
      5: [["Баримт", p.cert ? "Тохирлын / эрүүл ахуйн гэрчилгээ" : "Шаардлагагүй"], ["Хүчинтэй", bad && j === 0 ? "2026-10-31 хүртэл" : "2027-10-31 хүртэл"]] };
    return F0[i];
  }
  const stTxt = (i) => { const d = docs[i]; if (!docReq(i) && i >= 4) return ["Шаардлагагүй", "na"]; if (d.st === "new") return ["Шалгаагүй", "new"]; if (d.fixed) return ["Засварласан ✓", "fix"]; return docBad(i) ? ["Зөрүүтэй ✗", "bad"] : ["Зөв ✓", "ok"]; };
  function checkDoc(i) { const d = docs[i]; if (!d) return; d.st = "chk"; X.step(1); const bad = docBad(i); X.note(`${DOCN[i]}: ${bad ? "зөрүү — " + ISS[i][d.iss] : "зөрүүгүй"}`, bad); }
  function fixDoc(i) { const d = docs[i]; if (!d || !docBad(i)) return false; if (d.st === "new") { X.note("Эхлээд баримтыг шалгана уу", true); return false; } d.fixed = true; X.step(2); return true; }

  /* ---- DOM: баримтын картууд (3D талбай дээр), ажлын хуудас (хажуугийн самбар) ---- */
  const hud = X.hud(`<style>.scm-cu{position:absolute;left:10px;top:10px;display:flex;gap:6px;flex-wrap:wrap;max-width:min(600px,calc(100% - 20px))}
.scm-cu button{font:700 12px/1.25 Manrope,system-ui,sans-serif;border-radius:10px;border:2px solid #cbd5e1;background:#fff;color:#0f172a;padding:6px 9px;min-height:44px;max-width:180px;text-align:left;cursor:pointer;box-shadow:0 4px 12px -6px rgba(0,0,0,.35)}
.scm-cu button small{display:block;font-weight:800;font-size:11px;color:#64748b}.scm-cu button[data-st=ok],.scm-cu button[data-st=fix]{border-color:#22c55e}.scm-cu button[data-st=bad]{border-color:#ef4444;background:#fef2f2}.scm-cu button[data-st=na]{opacity:.6}
.scm-cu button[aria-expanded=true]{box-shadow:0 0 0 3px #fde68a}.scm-cu button:focus-visible,.scm-card button:focus-visible{outline:3px solid #2563eb;outline-offset:2px}
.scm-card{position:absolute;right:10px;top:58px;width:min(360px,calc(100% - 20px));max-height:calc(100% - 130px);overflow:auto;background:#fff;border:1px solid #cbd5e1;border-radius:14px;padding:10px 12px;font:500 12.5px/1.45 Manrope,system-ui,sans-serif;color:#0f172a;box-shadow:0 18px 40px -16px rgba(0,0,0,.45)}
.scm-card table{width:100%;border-collapse:collapse}.scm-card td{padding:3px 4px;border-top:1px solid #f1f5f9;vertical-align:top}.scm-card td:first-child{color:#64748b;font-weight:700;white-space:nowrap}.scm-card .bad td{background:#fee2e2}
.scm-card .acts{display:flex;gap:6px;margin-top:8px;flex-wrap:wrap}.scm-card .acts button{min-height:40px;padding:6px 12px;border-radius:10px;border:1px solid #cbd5e1;background:#fff;font:800 12.5px Manrope,system-ui,sans-serif;cursor:pointer}.scm-card .acts .pri{background:#1e40af;border-color:#1e40af;color:#fff}
@media (max-width:560px){.scm-cu{max-width:calc(100% - 60px)}.scm-cu button{max-width:112px;font-size:11px;padding:4px 7px;min-height:40px}.scm-card{top:auto;bottom:44px;left:6px;right:6px;width:auto;max-height:48%}}</style>
<div class="scm-cu" role="toolbar" aria-label="Импортын баримт бичгүүд"></div><div class="scm-card" data-hit role="dialog" aria-label="Баримт" hidden></div>`);
  const $cu = hud.querySelector(".scm-cu"), $card = hud.querySelector(".scm-card");
  function drawHud() {
    $cu.innerHTML = DOCN.map((n, i) => { const [s, c] = stTxt(i); return `<button type="button" data-doc="${i}" data-st="${c}" aria-expanded="${open === i}">${esc(n)}<small>${esc(s)}</small></button>`; }).join("");
    if (open < 0) { $card.hidden = true; return; }
    const i = open, d = docs[i], bad = d.st !== "new" && docBad(i), rows = docFields(i), [s] = stTxt(i);
    const hl = bad ? ({ 0: ["Нийт дүн", "Нөхцөл", "Валют"], 1: ["Бохир жин", "Баглаа"], 2: ["Чингэлэг", "Хүлээн авагч", "Ачилтын тэмдэглэл"], 3: ["Гарал үүслийн улс", "Олгосон огноо"], 4: ["Даатгалын дүн", "Нөхцөл"], 5: ["Хүчинтэй"] }[i][d.iss]) : null;
    $card.innerHTML = `<b style="font-size:14px">${esc(DOCN[i])}</b> <span style="color:#64748b;font-weight:700">· ${esc(s)}${docReq(i) ? "" : " · заавал биш"}</span><table>${rows.map(([k, v]) => `<tr class="${k === hl ? "bad" : ""}"><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join("")}</table>${bad ? `<p style="margin:6px 0 0;color:#b91c1c;font-weight:800">Зөрүү: ${esc(ISS[i][d.iss])}</p>` : ""}<div class="acts">${d.st === "new" ? `<button type="button" class="pri" data-a="chk">Шалгах</button>` : ""}${bad ? `<button type="button" class="pri" data-a="fix">Засвар хүсэх</button>` : ""}<button type="button" data-a="close">Хаах</button></div>`;
    $card.hidden = false;
  }
  hud.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("button"); if (!b) return;
    if (b.dataset.doc != null) { const i = +b.dataset.doc; open = open === i ? -1 : i; drawHud(); X.sync(); return; }
    if (b.dataset.a === "chk" && open >= 0) { checkDoc(open); refreshDocs(); } else if (b.dataset.a === "fix" && open >= 0) { if (fixDoc(open)) X.note(`${DOCN[open]}: засварласан хувийг худалдагчаас авав (+0.5 хоног)`); refreshDocs(); } else if (b.dataset.a === "close") { open = -1; drawHud(); }
    X.sync();
  });
  hud.addEventListener("keydown", (e) => { if (e.key === "Escape" && open >= 0) { open = -1; drawHud(); } });
  function drawUI() {
    const p = pr(), C = costs(), Ls = adjLines(C), inv = invoice(C), my = cvUser(C);
    const hs = p.hs.map((h, i) => ({ h, i })).sort((a, b) => a.h[0] < b.h[0] ? -1 : 1);
    const box = X.ui(`<div style="font-weight:800;margin:2px 0 4px">БТКУС (HS 2022) ангиллын ажлын хуудас</div><div style="font-size:12.5px;color:#475569;margin-bottom:4px">Бараа: <b>${esc(p.n)}</b>. ТДЕД 1: бүлэг, хэсгийн тайлбар → ТДЕД 6: дэд бүлэг. Хувь — сургалтын.</div>
<fieldset style="border:1px solid #e2e8f0;border-radius:10px;padding:6px 8px;margin:0 0 10px"><legend style="font-size:12px;font-weight:800">Код сонгох</legend>${hs.map(({ h, i }) => `<label style="display:flex;gap:8px;align-items:flex-start;padding:4px 0;min-height:32px;cursor:pointer"><input type="radio" name="scm-hs" value="${i}" ${hsSel === i ? "checked" : ""} style="margin-top:3px;width:18px;height:18px"><span><b>${esc(h[0])}</b> — ${esc(h[1])} <span style="color:#64748b">· ${h[2] === "g" ? +P.duty : +h[2]} %</span></span></label>`).join("")}</fieldset>
<div style="font-weight:800;margin:2px 0 4px">Гаалийн үнийн тохируулга (ДХБ-ын үнэлгээний хэлэлцээр, 8-р зүйл)</div><div style="font-size:12.5px;color:#475569;margin-bottom:4px">Нэхэмжлэхийн үнэ (${esc(P.inc)}): <b>${usd(inv)}</b>. Хил (Замын-Үүд) хүртэлх зардлыг нэмж, хилээс хойших зардлыг хасна — хэрэгтэй мөрийг сонго.</div>
<div style="border:1px solid #e2e8f0;border-radius:10px;padding:4px 8px;max-height:230px;overflow:auto">${Ls.map((l) => `<label style="display:flex;gap:8px;align-items:center;padding:3px 0;min-height:30px;cursor:pointer;font-size:12.5px"><input type="checkbox" data-adj="${l.k}" ${adj.has(l.k) ? "checked" : ""} style="width:18px;height:18px;flex:none"><span style="flex:1">${l.sign > 0 ? "+" : "−"} ${esc(l.n)} <span style="color:#64748b">(${l.sign > 0 ? "худалдан авагч төлсөн" : "үнэд орсон"})</span></span><b style="font-variant-numeric:tabular-nums">${usd(l.v)}</b></label>`).join("") || "<span style=\"color:#64748b\">Тохируулах мөр алга</span>"}</div>
<div style="margin-top:6px;font-weight:800" data-cvl>Таны гаалийн үнэ: ${usd(my)} → ${mnt(my * +P.ex)}</div>`);
    box.onchange = (e) => { const t = e.target; if (t.name === "scm-hs") hsSel = +t.value; else if (t.dataset && t.dataset.adj) { t.checked ? adj.add(t.dataset.adj) : adj.delete(t.dataset.adj); const el = box.querySelector("[data-cvl]"), v = cvUser(costs()); if (el) el.textContent = `Таны гаалийн үнэ: ${usd(v)} → ${mnt(v * +P.ex)}`; } X.sync(); };
  }
  function cvUser(C) { let v = invoice(C); for (const l of adjLines(C)) if (adj.has(l.k)) v += l.sign * l.v; return v; }

  /* ---- 3D: зам, зангилаа, хариуцлагын тууз, шилжих цэгийн тэмдэг, баримтын ширээ, гэрлэн дохио, самбар ---- */
  const FW = 16.4, FD = 7.4, [gcv, gc] = canvas(1640, 740), fx = (x) => (x + FW / 2) / FW * 1640, fz = (z) => (z + FD / 2) / FD * 740;
  (function () {
    const c = gc, r = rng(17); c.fillStyle = "#e4e7eb"; c.fillRect(0, 0, 1640, 740); for (let i = 0; i < 2000; i++) { c.fillStyle = `rgba(80,90,100,${0.03 + r() * 0.05})`; c.fillRect(r() * 1640, r() * 740, 2 + r() * 4, 2 + r() * 4); }
    c.fillStyle = "#cbd5e1"; c.fillRect(fx(NX[0]), fz(PZ - 0.32), fx(NX[5]) - fx(NX[0]), fz(PZ + 0.32) - fz(PZ - 0.32));
    c.strokeStyle = "#dc2626"; c.lineWidth = 5; c.setLineDash([16, 10]); c.beginPath(); c.moveTo(fx(NX[3]), fz(-3.0)); c.lineTo(fx(NX[3]), fz(3.4)); c.stroke(); c.setLineDash([]);
    txt(c, "ХЯТАД", fx(NX[3]) - 24, fz(3.15), { f: F(26, 800), c: "#991b1b", a: "right" }); txt(c, "МОНГОЛ (гаалийн нутаг дэвсгэр)", fx(NX[3]) + 24, fz(3.15), { f: F(26, 800), c: "#1e3a8a" });
    txt(c, "ЗАРДЛЫН ХАРИУЦЛАГА:  ■ худалдагч   ■ худалдан авагч", fx(-7.6), fz(1.08), { f: F(20, 800), c: "#334155" }); c.fillStyle = "#f59e0b"; c.fillRect(fx(-7.6) + 268, fz(1.08) - 9, 18, 18); c.fillStyle = "#2563eb"; c.fillRect(fx(-7.6) + 388, fz(1.08) - 9, 18, 18);
  })();
  slab(X, FW, FD, gcv);
  const nodeG = [factory(X, 1.3, 0.9, 0.7, "#fef3c7"), warehouse(X, 1.2, 0.8, 0.5, "#e2e8f0", "#475569"), warehouse(X, 1.2, 0.8, 0.5, "#e2e8f0", "#475569"), new T.Group(), warehouse(X, 1.5, 0.9, 0.6, "#dbeafe", "#1e3a8a"), warehouse(X, 1.1, 0.8, 0.5, "#dcfce7", "#166534")];
  { const gt = nodeG[3]; [-0.55, 0.55].forEach((dz) => { const p = X.box(0.16, 0.9, 0.16, "#b91c1c"); p.position.z = dz; gt.add(p); }); const bm = X.box(0.2, 0.18, 1.3, "#1e3a8a"); bm.position.y = 0.9; gt.add(bm); }
  nodeG.forEach((g, i) => { X.add(g, NX[i], 0, i === 3 ? PZ : -0.9); }); const nLbl = NX.map((x, i) => X.label("", [x, i === 3 ? 1.35 : 1.15, i === 3 ? PZ : -0.9]));
  const cranes = [1, 2].map((i) => { const c = new T.Group(); [-0.3, 0.3].forEach((dx) => { const l = X.box(0.07, 1.0, 0.07, "#f59e0b", { m: 0.4 }); l.position.set(dx, 0, 0); c.add(l); }); const b = X.box(0.7, 0.08, 0.1, "#f59e0b", { m: 0.4 }); b.position.y = 1.0; c.add(b); X.add(c, NX[i] + 0.15, 0, PZ + 0.45); return c; });
  const water = new T.Mesh(new T.PlaneGeometry(NX[2] - NX[1] - 0.5, 0.62), waterMat(X)); water.rotation.x = -Math.PI / 2; water.position.set((NX[1] + NX[2]) / 2, 0.012, PZ); X.g.add(water); X.tag(water, "Далайн тээвэр Шанхай → Тяньжинь");
  const rail = X.box(NX[4] - NX[1], 0.03, 0.3, "#78716c", { r: 0.9 }); X.add(rail, (NX[1] + NX[4]) / 2, 0.004, PZ); const road = X.box(NX[4] - NX[1], 0.02, 0.5, "#3f4650", { r: 0.9 }); X.add(road, (NX[1] + NX[4]) / 2, 0.004, PZ);
  const scan = new T.Group(); { [-0.42, 0.42].forEach((dz) => { const l = X.box(0.12, 0.7, 0.1, "#64748b", { m: 0.5 }); l.position.z = dz; scan.add(l); }); const t = X.box(0.14, 0.12, 0.96, "#334155", { m: 0.5 }); t.position.y = 0.7; scan.add(t); } X.add(scan, NX[4] - 0.55, 0, PZ); X.tag(scan, "Рентген шалгалтын хаалга (улаан суваг — биет үзлэг)");
  const NL = STEP.length, LZ0 = 1.3, LDZ = 0.1, rib = imesh(X, new T.BoxGeometry(1, 1, 1), own(X, "#ffffff", { r: 0.5 }), NL, null, "#f59e0b");
  X.tag(rib, "Зардлын хариуцлага — товшвол алхам, дүн, төлөгч", () => { const h = ptrHit(rib); if (!h) return; const s = STEP[h.instanceId], C = costs(); if (s) X.note(`${s.n}: ${s.k === "duty" ? mnt(sub ? sub.tx.tot : taxes(C.cv, pr().hs[0], true).tot) : usd(C.o[s.k])} — ${C.seller.has(s.k) ? "худалдагч" : "худалдан авагч"} төлнө${s.pre ? " (хил хүртэл — гаалийн үнэд орно)" : " (хилээс хойш)"}`); });
  const ptr = ptrTrack(X), ptrHit = (o) => ptr.hit(o);
  const pole = (hex) => { const g = new T.Group(); g.add(X.cyl(0.025, 0.025, 1.15, "#334155", { m: 0.5 })); X.add(g, NX[0], 0, PZ); return g; };
  const rM = pole(), cM = pole(); const oct = new T.Mesh(new T.OctahedronGeometry(0.2), own(X, "#dc2626", { r: 0.35, e: "#7f1d1d", ei: 0.4 })); oct.position.y = 1.3; rM.add(oct); const coin = X.cyl(0.2, 0.2, 0.06, "#2563eb", { m: 0.6, r: 0.3 }); coin.rotation.x = Math.PI / 2; coin.position.y = 1.05; cM.add(coin);
  rM.position.z = PZ - 0.28; cM.position.z = PZ + 0.18; X.tag(rM, "Эрсдэл шилжих цэг"); X.tag(cM, "Зардал шилжих цэг");
  const lR = X.label("Эрсдэл", oct), lC = X.label("Зардал", coin); lR.el.style.background = "#b91c1c"; lC.el.style.background = "#1d4ed8";
  const desk = new T.Group(); { desk.add(X.box(1.6, 0.42, 0.7, "#a16207", { r: 0.6 })); } X.add(desk, -2.9, 0, -2.4); X.tag(desk, "Гаалийн зуучийн ширээ — баримт бичиг");
  const papers = imesh(X, boxG(0.22, 0.02, 0.3), own(X, "#ffffff", { r: 0.7 }), 6, desk, "#f8fafc"); for (let i = 0; i < 6; i++) put(papers, i, -0.6 + i * 0.24, 0.42, 0, 1, 1, 1, (i - 2.5) * 0.06); U(papers);
  X.tag(papers, "Баримт — товшиж нээнэ", () => { const h = ptrHit(papers); if (h) { open = h.instanceId; drawHud(); } });
  const tl = new T.Group(); tl.add(X.cyl(0.03, 0.03, 0.9, "#334155")); const lamps = ["#22c55e", "#f59e0b", "#ef4444"].map((h, i) => { const m = own(X, h, { e: h, ei: 0.05 }), s = new T.Mesh(new T.SphereGeometry(0.075, 14, 10), m); s.position.set(0, 0.95 + (2 - i) * 0.17, 0); tl.add(s); return m; });
  X.add(tl, NX[4] + 0.95, 0, PZ + 0.55); X.tag(tl, "Эрсдэлийн удирдлагын суваг: ногоон — шууд, шар — баримтын, улаан — биет үзлэг");
  const cBox = ["#16a34a", "#f59e0b", "#dc2626", "#b45309"].map((h) => X.col(h)), box = new T.Mesh(new T.BoxGeometry(0.5, 0.24, 0.22), own(X, "#b45309", { r: 0.6 })); box.position.set(NX[0], 0.14, PZ); X.g.add(box); X.tag(box, "Импортын чингэлэг");
  const bd = stand(X, 6.0, 1.7, 1.4, { px: 1024 }); X.add(bd.g, 1.6, 0, -3.5); X.tag(bd.scr.mesh, "Гаалийн мэдүүлгийн тооцоо");
  const lblT = X.label("", [-4.4, 0.3, 3.7], { cls: "big" });

  function draw3D() {
    const C = costs(), t = TM(), md = P.mode, N = NODE(md);
    water.visible = md === "sr"; rail.visible = md !== "road"; road.visible = md === "road"; cranes[1].visible = md === "sr"; nodeG[2].visible = md === "sr";
    rail.scale.x = md === "sr" ? (NX[4] - NX[2]) / (NX[4] - NX[1]) : 1; rail.position.x = md === "sr" ? (NX[2] + NX[4]) / 2 : (NX[1] + NX[4]) / 2;
    NX.forEach((x, i) => { nLbl[i].show(N[i] !== "—"); setL(nLbl[i], N[i]); });
    const mx = Math.max(...STEP.map((s) => C.o[s.k])) || 1;
    STEP.forEach((s, i) => { const v = s.k === "duty" ? 1 : C.o[s.k]; if (!(v > 0) || (md !== "sr" && (s.k === "thcD" || s.k === "rail2"))) { hide(rib, i); return; }
      let a = xAt(s.a), b = xAt(s.b); if (b - a < 0.18) { const m = (a + b) / 2; a = m - 0.09; b = m + 0.09; } const h = s.k === "duty" ? 0.1 : 0.03 + 0.14 * v / mx;
      put(rib, i, (a + b) / 2, h / 2, LZ0 + i * LDZ, b - a, h, LDZ * 0.8); rib.setColorAt(i, C.seller.has(s.k) ? cSel : cBuy); });
    U(rib); mk.r = xAt(t.r); mk.c = xAt(md !== "sr" && SEA.has(P.inc) && t.c === 2 ? 3 : t.c);
    lamps.forEach((m, i) => (m.emissiveIntensity = sub && sub.ch === i ? 2.2 : 0.05));
    for (let i = 0; i < 6; i++) { const [, c] = stTxt(i); papers.setColorAt(i, X.col(c === "bad" ? "#fca5a5" : c === "ok" || c === "fix" ? "#bbf7d0" : c === "na" ? "#e2e8f0" : "#fde68a")); } U(papers);
    dirty = true;
  }
  const mk = { r: NX[0], c: NX[0] };
  function drawBoard() {
    dirty = false; const C = costs(), p = pr(), h = hsSel >= 0 ? p.hs[hsSel] : null, tx = sub ? sub.tx : null;
    bd.scr.set((c, W, H) => {
      txt(c, "ГААЛИЙН МЭДҮҮЛЭГ · ИМПОРТ", 22, 30, { f: F(28, 800), c: "#93c5fd" }); txt(c, `${P.inc} ${TM().pl.split(" (")[0]} · Incoterms® 2020 · ${MDN[P.mode]}`, 22, 62, { f: F(20, 800), c: "#fde68a" });
      const L0 = [["Нэхэмжлэх", usd(invoice(C))], ["Гаалийн үнэ (CIF хил)", sub ? usd(sub.cvU) : cvU != null ? usd(cvU) : "—"], ["БТКУС код", h ? `${h[0]} (${rateOf(h)} %)` : "—"], ["Албан татвар", tx ? mnt(tx.duty) : "—"], ["НӨАТ", tx ? mnt(tx.vat) : "—"],
        ["Суваг", sub ? ["НОГООН", "ШАР", "УЛААН"][sub.ch] : "—"], ["Саатал / үнэгүй", sub ? `${nf(sub.days, 1)} / ${+P.free} хоног` : "—"], ["Demurrage", sub ? usd(sub.dem) : "—"]];
      L0.forEach(([a, b], i) => { const x = 22 + (i % 2) * 500, y = 100 + ((i / 2) | 0) * 42; txt(c, a, x, y, { f: F(21, 700), c: "#94a3b8" }); txt(c, b, x + 470, y, { f: F(23, 800), c: i === 5 && sub ? ["#86efac", "#fde68a", "#fca5a5"][sub.ch] : "#e2e8f0", a: "right" }); });
      txt(c, `Худалдагч ${usd(C.sellerC)} · худалдан авагч ${usd(C.buyerC)} логистик${sub ? ` · оноо ${sub.sc}/100` : ""}`, 22, H - 24, { f: F(21, 700), c: "#cbd5e1" });
    });
    setL(lblT, anim ? `${nf(anim.day, 1)}-р хоног` : `${P.inc} · ${MDN[P.mode]}`);
  }
  function refreshDocs() { drawHud(); draw3D(); }
  function refreshAll() { drawHud(); drawUI(); draw3D(); setChart(); }

  /* ---- мэдүүлэг илгээх ---- */
  function submit() {
    if (hsSel < 0) { X.note("Эхлээд ажлын хуудаснаас БТКУС кодыг сонгож «Код оноох»-ыг дарна уу", true); return; }
    if (cvU == null) { X.note("Эхлээд гаалийн үнийг тооцно уу («Гаалийн үнэ тооцох»)", true); return; }
    const p = pr(), C = costs(), h = p.hs[hsSel], hc = p.hs[0], pref = docOk(3), r = rng((seed ^ Math.imul(++tries, 0x2545f491)) >>> 0);
    const cvOk = Math.abs(cvU / C.cv - 1) <= 0.005, hsRight = hsSel === 0, incBad = P.mode !== "sr" && SEA.has(P.inc);
    let unres = 0; for (let i = 0; i <= 2; i++) if (docBad(i)) unres++;
    const insBad = docReq(4) && docBad(4), certBad = docReq(5) && docBad(5);
    let risk = 8 + p.risk + 18 * unres + (insBad ? 10 : 0) + (certBad ? 15 : 0) + (hsRight ? 0 : 25) + (cvOk ? 0 : 25) + r() * 22;
    const ch = risk < 38 ? 0 : risk < 62 ? 1 : 2, fixes = docs.filter((d) => d.fixed).length;
    const days = 1 + [0.5, 1.5, 3.5][ch] + 0.5 * fixes + unres + (certBad ? 3 : 0), dem = Math.max(0, days - +P.free) * +P.dem * nC();
    const tx = taxes(cvU, h, pref), txC = taxes(C.cv, hc, pref); let pen = 0, pnote = "";
    if (txC.duty + txC.vat > tx.duty + tx.vat + 1) { pen = (txC.duty + txC.vat - tx.duty - tx.vat) * 1.5; pnote = `дутуу тооцсон татвар ${mnt(txC.duty + txC.vat - tx.duty - tx.vat)} + 50 % торгууль`; }
    else if (tx.duty + tx.vat > txC.duty + txC.vat + 1) pnote = `илүү төлсөн татвар ${mnt(tx.duty + tx.vat - txC.duty - txC.vat)} (буцаан олголт хүсэх)`;
    let sc = incBad ? 0 : 10; sc += Math.max(0, 30 - 8 * (unres + (insBad ? 1 : 0) + (certBad ? 1 : 0)) - 4 * docs.filter((d, i) => (docReq(i) || i === 3) && d.st === "new").length); sc += hsRight ? 25 : 0; sc += cvOk ? 25 : Math.max(0, Math.round(25 - Math.abs(cvU / C.cv - 1) * 250)); sc += ch === 0 && !pen ? 10 : ch === 1 ? 5 : 0;
    sub = { ch, days, dem, tx, txC, pen, cvU, sc: Math.min(100, Math.round(sc)), pref };
    X.step(5); X.row([P.inc, +invoice(C).toFixed(0), +(cvU * +P.ex / 1e6).toFixed(2), +(tx.duty / 1e6).toFixed(2), +(tx.vat / 1e6).toFixed(2), ["Ногоон", "Шар", "Улаан"][ch], +days.toFixed(1), sub.sc]);
    const buyer = invoice(C) + C.buyerC + (P.inc === "DDP" ? 0 : dem);
    X.result(`<b>Мэдүүлэг — ${["НОГООН", "ШАР", "УЛААН"][ch]} суваг</b> (эрсдэлийн оноо ${nf(risk, 0)}): ${["шууд гаргав", "баримтын хяналт", "рентген ба биет үзлэг"][ch]}. Гаалийн үнэ: таны ${usd(cvU)} / зөв ${usd(C.cv)} ${cvOk ? "✓" : "✗"} = ${mnt(cvU * +P.ex)}. БТКУС ${esc(h[0])} ${hsRight ? "✓" : `✗ (зөв нь ${esc(hc[0])})`}; хувь ${nf(tx.r, 2)} %${pref ? " (АПТА-гийн хөнгөлөлт)" : ""}. Албан татвар ${mnt(tx.duty)}, НӨАТ ${mnt(tx.vat)}, хураамж ${mnt(tx.fee)}.${pnote ? ` ${esc(pnote)}${pen ? ` → ${mnt(pen)}` : ""}.` : ""} Хилд ${nf(days, 1)} хоног (үнэгүй ${+P.free}) → саатлын төлбөр ${usd(dem)} (${P.inc === "DDP" ? "худалдагч" : "худалдан авагч"}).${incBad ? ` <b>${esc(P.inc)} нь зөвхөн далайн тээвэрт — ${esc(MDN[P.mode])}-д FCA/CPT/CIP хэрэглэнэ.</b>` : ""}${!pref ? " Гарал үүслийн гэрчилгээ зөрүүтэй тул ерөнхий хувиар." : ""} Худалдан авагчийн нийт ≈ ${usd(buyer)}${P.inc === "DDP" ? "" : ` + ${mnt(tx.tot + pen)} татвар, хураамж`}. Оноо: <b>${sub.sc}/100</b>.`);
    draw3D(); setChart(); startShip();
  }
  function startShip() { anim = { u: 0, day: 0, hold: 0 }; }

  function setChart() {
    const cv = P.cv; X.bars(null);
    if (cv === "alloc") { X.chartCfg({ x: "Incoterms 2020", y: "Худалдагчийн логистикийн зардал, мян $", type: "line", series: [{ n: "" }], lines: [], xr: null, yr: null, logy: false });
      const keep = P.inc; X.bars(INC.map((k) => { P.inc = k; const C = costs(); return [k, +(C.sellerC / 1000).toFixed(2), k === keep ? "#f59e0b" : SEA.has(k) ? "#0891b2" : "#64748b"]; })); P.inc = keep; return; }
    if (cv === "tax") { const C = costs(), h = hsSel >= 0 ? pr().hs[hsSel] : pr().hs[0], tx = sub ? sub.tx : taxes(cvU ?? C.cv, h, docOk(3));
      X.chartCfg({ x: "Төлбөр", y: "сая ₮", type: "line", series: [{ n: "" }], lines: [], xr: null, yr: null, logy: false });
      X.bars([["Гаалийн үнэ", +(tx.cvT / 1e6).toFixed(2), "#64748b"], ["Албан татвар", +(tx.duty / 1e6).toFixed(3), "#2563eb"], ["НӨАТ", +(tx.vat / 1e6).toFixed(3), "#7c3aed"], ["Хураамж", +(tx.fee / 1e6).toFixed(3), "#0891b2"], ["Саатал", +((sub ? sub.dem : 0) * +P.ex / 1e6).toFixed(3), "#f59e0b"], ["Торгууль", +((sub ? sub.pen : 0) / 1e6).toFixed(3), "#dc2626"]]); return; }
    X.chartCfg({ x: "Хилд байх хугацаа, хоног", y: "Саатлын төлбөр, $", type: "line", series: [{ n: `${nC()} чингэлэг × ${+P.dem} $/хоног`, c: "#f59e0b" }], xr: [0, 20], yr: null, logy: false, lines: [{ x: +P.free, n: "Үнэгүй хугацаа", c: "#16a34a" }, ...(sub ? [{ x: +sub.days.toFixed(1), n: "Бодит", c: "#dc2626" }] : [])] });
    const pts = []; for (let d = 0; d <= 20; d += 0.5) pts.push([d, Math.max(0, d - +P.free) * +P.dem * nC()]); X.plotSet(0, pts);
  }
  function rebuild() { genDocs(); hsSel = -1; hsOk = null; adj = new Set(); cvU = null; sub = null; open = -1; anim = null; tries = 0; box.position.set(NX[0], 0.14, PZ); refreshAll(); }

  const I = {
    title: "Incoterms 2020 ба гаалийн бүрдүүлэлт: зардал, эрсдэл шилжих цэг, баримтын нийцэл, БТКУС, гаалийн үнэ, татвар",
    goal: "Шанхайгаас Улаанбаатар руу импортын чингэлгийг эхнээс нь дуустал бүрдүүлэх: тээврийн хэлбэрт тохирох <b>Incoterms 2020</b> нөхцөл сонгож <b>зардал ба эрсдэл шилжих цэг</b>-ийг тогтоох; <b>нэхэмжлэх, баглааны жагсаалт, тээврийн баримт, гарал үүсэл, даатгал</b>-ыг тулгаж зөрүүг засуулах; барааг <b>БТКУС (HS)</b>-ээр ангилах; <b>гаалийн үнэ</b>-ийг (хил хүртэлх CIF) 8-р зүйлийн тохируулгаар тооцож <b>албан татвар, НӨАТ</b>, эрсдэлийн суваг ба <b>саатлын төлбөр</b>-ийг тодорхойлох.",
    kit: ["Incoterms® 2020 (ОУХТ-ын хэвлэл № 723)", "Худалдааны нэхэмжлэх, баглааны жагсаалт", "Коносамент / СМГС / CMR тээврийн баримт", "АПТА-гийн гарал үүслийн гэрчилгээ, даатгалын гэрчилгээ", "БТКУС (HS 2022) ба тайлбар, ТДЕД", "Гаалийн мэдүүлгийн программ, ханшийн мэдээ"],
    theory: "<p><b>Incoterms 2020</b> (11 нөхцөл): E — EXW; F — FCA, FAS, FOB; C — CFR, CIF, CPT, CIP; D — DAP, DPU, DDP. FAS, FOB, CFR, CIF — зөвхөн далай, дотоод усан замд; чингэлэг ба хосолмол тээвэрт FCA, CPT, CIP-ийг зөвлөдөг. <b>C нөхцөлд хоёр чухал цэг</b>: эрсдэл илгээх үед (анхны тээвэрлэгчид / хөлөг дээр) шилжинэ, зардал хүрэх газар хүртэл худалдагчид. CIF — даатгал ICC (C), CIP — ICC (A), доод тал нь гэрээний үнийн 110 %. DPU — буулгасан, DDP — импортын бүрдүүлэлт, татварыг худалдагч хариуцна.</p>" +
      "<p><b>Гаалийн үнэ</b> (ДХБ-ын үнэлгээний хэлэлцээр — ГАТТ-ын VII зүйл; Монголын Гаалийн тухай хууль): хэлцлийн үнэ + 8-р зүйлийн нэмэлт (савлагаа, хил хүртэлх тээвэр, ачилт, даатгал, худалдан авагч тусад нь төлсөн бол) − хилээс хойших тээвэр, импортын татвар (үнэд тусгайлан орсон бол). Иймд гаалийн үнэ нь Incoterm-оос хамаарахгүй — нөхцөл зөвхөн юуг нэмж, хасахыг тодорхойлно.</p>" +
      "<p><b>Татвар:</b> гаалийн үнэ (₮) = CV<sub>$</sub> × ханш; албан татвар = CV × r; НӨАТ = (CV + албан татвар + онцгой) × 10 %. АПТА-гийн хүчинтэй гарал үүслийн гэрчилгээтэй бол хөнгөлөлттэй хувь (энд −25 %). Хувь хэмжээ, хураамж, торгууль — тохируулдаг сургалтын параметр.</p>" +
      "<p><b>Баримт:</b> нэхэмжлэх ↔ баглааны жагсаалт ↔ тээврийн баримтын тоо, жин, чингэлгийн дугаар нийцэх ёстой; ISO 6346 шалгах орон = Σ v<sub>i</sub>·2<sup>i</sup> mod 11 mod 10. Эрсдэлийн удирдлага: ногоон — шууд, шар — баримтын, улаан — биет үзлэг (рентген). Чөлөөт хугацаанаас (free time) хэтэрсэн хоног бүрд чингэлгийн demurrage төлнө.</p>",
    safety: "Чингэлгийн битүүмжлэл (ISO 17712) ба баталгаажсан бохир жинг (VGM) шалгах; биет үзлэгийн үед чингэлгийг тэнцвэртэй тавьж хаалгыг аажуу онгойлгох (ачаа нурах); рентген хаалганы цацрагийн бүсэд хүн зогсохгүй; хүнд ачааг сэрээт ачигчаар буулгах; хорио цээрийн бараанд хувийн хамгаалах хэрэгсэл.",
    steps: ["Тээврийн хэлбэрт тохирох Incoterms 2020 нөхцөлийг сонгож зардал, эрсдэл шилжих цэгийг тогтооно", "Нэхэмжлэх, баглааны жагсаалт, тээврийн баримт, гарал үүсэл, даатгалыг тулгаж шалгана", "Зөрүүтэй баримтыг худалдагчаар засуулна", "Барааг БТКУС (HS)-ийн дагуу ангилж 6 оронтой код онооно", "Гаалийн үнийг (CIF хил) 8-р зүйлийн тохируулгаар тооцно", "Мэдүүлэг илгээж татвар, суваг, саатлын төлбөрийг тооцно"],
    params: [
      { k: "inc", n: "Incoterms 2020", opts: INC.map((k) => [k, `${k} — ${TERM[k].sh}`]), v: "FCA" },
      { k: "mode", n: "Тээврийн хэлбэр", opts: Object.keys(MDN).map((k) => [k, MDN[k]]), v: "sr" },
      { k: "prod", n: "Бараа", opts: PROD.map((p, i) => [String(i), p.sh]), v: "0" },
      { k: "val", n: "Барааны үнэ (EXW үндэс)", u: "$", min: 5000, max: 500000, step: 1000, v: 85000 },
      { k: "n", n: "Чингэлгийн тоо (40')", min: 1, max: 4, step: 1, v: 2 },
      { k: "bins", n: "Худалдан авагч ачааг даатгуулна (ICC A)", bool: true, v: true },
      { k: "qual", n: "Худалдагчийн баримтын чанар", u: "%", min: 30, max: 100, step: 5, v: 60 },
      { k: "ex", n: "Ханш (сургалтын)", u: "₮/$", min: 3000, max: 3800, step: 10, v: 3450 },
      { k: "duty", n: "Гаалийн албан татварын ерөнхий хувь", u: "%", min: 0, max: 20, step: 0.5, v: 5 },
      { k: "vat", n: "НӨАТ", u: "%", min: 0, max: 20, step: 0.5, v: 10 },
      { k: "free", n: "Үнэгүй хугацаа (free time)", u: "хоног", min: 1, max: 14, step: 1, v: 3 },
      { k: "dem", n: "Саатлын төлбөр (demurrage)", u: "$/чингэлэг·хоног", min: 10, max: 200, step: 5, v: 60 },
      { k: "cv", n: "График", opts: [["alloc", "Худалдагчийн зардал — нөхцөл бүрээр"], ["tax", "Гаалийн төлбөрүүд"], ["dem", "Саатлын төлбөр ба хугацаа"]], v: "alloc" },
    ],
    actions: [{ k: "send", n: "Мэдүүлэг илгээх", pri: true, icon: "check" }, { k: "chk", n: "Баримтуудыг шалгах", icon: "search" }, { k: "fix", n: "Зөрүүг засуулах", icon: "reset" }, { k: "hs", n: "БТКУС код оноох", icon: "tag" }, { k: "cv", n: "Гаалийн үнэ тооцох", icon: "zap" }, { k: "ship", n: "Ачааг хөдөлгөх", icon: "play" }, { k: "new", n: "Шинэ ачаа", icon: "shuffle" }],
    chart: { x: "Incoterms 2020", y: "мян $", type: "line", series: [{ n: "" }] },
    cols: ["Incoterm", "Нэхэмжлэх, $", "Гаалийн үнэ, сая ₮", "Албан татвар, сая ₮", "НӨАТ, сая ₮", "Суваг", "Хил дэх хоног", "Оноо"],
    view: { pos: [0, 11.6, 14.8], target: [0, 0.1, 0.2] },
    reset() { seed = newSeed(); rebuild(); X.result(null); },
    onParam(k) {
      if (k === "inc" || k === "mode") { X.step(0); if (P.mode !== "sr" && SEA.has(P.inc)) X.note(`${P.inc} нь зөвхөн далай, дотоод усан замын тээвэрт — ${MDN[P.mode]}-д FCA, CPT, CIP хэрэглэнэ үү`, true); }
      if (k === "prod") { hsSel = -1; hsOk = null; }
      if (k === "qual") genDocs();
      if (k !== "cv") { sub = null; anim = null; box.position.set(NX[0], 0.14, PZ); box.material.color.copy(cBox[3]); }
      refreshAll();
    },
    onAction(k) {
      if (k === "chk") { for (let i = 0; i < 6; i++) if (docs[i].st === "new" && (docReq(i) || i === 3)) docs[i].st = "chk"; X.step(1); const bad = docs.filter((d, i) => docBad(i) && (docReq(i) || i === 3)); X.note(bad.length ? `Зөрүү ${bad.length}: ${bad.map((d) => DOCN[d.i]).join(", ")}` : "Бүх баримт зөрүүгүй", bad.length > 0); refreshDocs(); }
      else if (k === "fix") { let n = 0; for (let i = 0; i < 6; i++) if (docBad(i) && docs[i].st !== "new") { docs[i].fixed = true; n++; } if (n) { X.step(2); X.note(`${n} баримтыг засуулав (+${nf(n * 0.5, 1)} хоног)`); } else X.note("Засах зөрүүтэй (шалгасан) баримт алга", true); refreshDocs(); }
      else if (k === "hs") { if (hsSel < 0) { X.note("Хажуугийн самбарын ажлын хуудаснаас кодыг сонгоно уу", true); return; } hsOk = hsSel === 0; X.step(3); const h = pr().hs[hsSel]; X.note(`БТКУС ${h[0]} оноов — татвар ${rateOf(h)} %`); dirty = true; }
      else if (k === "cv") { const C = costs(); cvU = cvUser(C); X.step(4); X.note(`Гаалийн үнэ ${usd(cvU)} = ${mnt(cvU * +P.ex)}`); dirty = true; setChart(); }
      else if (k === "send") submit();
      else if (k === "ship") startShip();
      else if (k === "new") { seed = newSeed(); rebuild(); X.result(null); }
    },
    tick(dt, t) {
      dt = clamp(fin(dt), 0, 0.05); water.material.uniforms.uT.value = fin(t);
      rM.position.x += (mk.r - rM.position.x) * Math.min(1, dt * 4); cM.position.x += (mk.c - cM.position.x) * Math.min(1, dt * 4); oct.rotation.y += dt * 1.5;
      if (anim) { const hold = sub ? 1.2 + sub.days * 0.5 : 1.0; if (anim.u < 4 || anim.hold >= hold) { anim.u = Math.min(5, anim.u + dt * 0.75); anim.day += dt * 6; } else { anim.hold += dt; anim.day += dt * (sub ? sub.days / hold : 1); }
        box.position.set(xAt(anim.u), 0.14 + (anim.u > 1.15 && anim.u < 2 && P.mode === "sr" ? 0.02 * Math.sin(t * 3) : 0), PZ); box.material.color.copy(cBox[sub && anim.u >= 3.95 ? sub.ch : 3]);
        if (anim.u >= 5) { anim = null; X.note("Ачаа худалдан авагчид хүрэв"); } dirty = true; }
      if (dirty && g8(dt)) drawBoard();
    },
    read() {
      const C = costs(), r = [["Нөхцөл", `${P.inc} · ${TM().pl.split(" (")[0]}`], ["Нэхэмжлэхийн үнэ", usd(invoice(C))], ["Худалдагч / авагч логистик", `${usd(C.sellerC)} / ${usd(C.buyerC)}`], ["Баримт (шалгасан / зөрүү)", `${docs.filter((d) => d.st !== "new").length}/6 · ${docs.filter((d, i) => d.st !== "new" && docBad(i)).length}`]];
      if (hsSel >= 0) r.push(["БТКУС", pr().hs[hsSel][0]]); if (cvU != null) r.push(["Таны гаалийн үнэ", usd(cvU)]);
      if (sub) r.push(["Суваг", ["Ногоон", "Шар", "Улаан"][sub.ch]], ["Албан татвар + НӨАТ", mnt(sub.tx.duty + sub.tx.vat)], ["Хил дэх хоног", nf(sub.days, 1)], ["Саатлын төлбөр", usd(sub.dem)], ["Оноо", `${sub.sc}/100`]);
      return r;
    },
    busy: () => !!anim,
    snap: () => ({ seed, docs: docs.map((d) => [d.st === "new" ? 0 : 1, d.fixed ? 1 : 0]), hs: hsSel, adj: [...adj], cv: cvU, sent: !!sub, tr: Math.max(0, tries - (sub ? 1 : 0)) }),
    load(s) {
      if (!s) return; seed = (+s.seed >>> 0) || seed; genDocs(); if (Array.isArray(s.docs)) s.docs.slice(0, 6).forEach((v, i) => { if (Array.isArray(v)) { docs[i].st = v[0] ? "chk" : "new"; docs[i].fixed = !!v[1]; } });
      hsSel = clamp(+s.hs | 0, -1, 3); adj = new Set(Array.isArray(s.adj) ? s.adj.map(String).filter((k) => k.length < 8) : []); cvU = s.cv != null && Number.isFinite(+s.cv) ? +s.cv : null; sub = null; anim = null; tries = clamp(+s.tr | 0, 0, 1e6);
      if (s.sent && hsSel >= 0 && cvU != null) submit(); refreshAll();
    },
    dispose() { ptr.off(); },
  };
  return I;
};

/* ======================= risk — сүлжээний тасалдал: Монте-Карло, TTR ба TTS, арга хэмжээний өртөг–үр дүн ======================= */
M.risk = (X) => {
  const P = X.p, H = 180, DD = 100, RL = 64, LA1 = 8, LA2 = 3, LB1 = 9, LB2 = 4, LT1 = 9, LT2 = 5, CBR = 1.6 * DD, CALT = 0.6 * DD, MSH = [0.5, 0.3, 0.2], RMAX = 2000;
  // зангилаа: [нэр, богино, төрөл, x, z, TTR (хоног, ердийн тасалдал — сургалтын)]
  // схем газрын зураг: +x — зүүн, −z — хойд (масштабгүй, чиглэл нь бодит): УБ төвд; Дархан хойд, Эрдэнэт баруун хойд, Сүхбаатар хойд хил,
  // Замын-Үүд зүүн өмнөд хил, Гашуунсухайт өмнөд хил; нийлүүлэгч Б — ОХУ (хойд), нийлүүлэгч А — Хятад (зүүн өмнөд)
  const ND = [["Нийлүүлэгч А (Хятад)", "Нийлүүлэгч А", "sup", 4.9, 3.1, 40], ["Нийлүүлэгч Б (ОХУ) — 2-р эх үүсвэр", "Нийлүүлэгч Б", "sup", -2.6, -3.05, 40], ["Эрээн – Замын-Үүд боомт", "Замын-Үүд", "bor", 3.0, 2.7, 21],
    ["Ганцмод – Гашуунсухайт боомт (өөр маршрут)", "Гашуунсухайт", "bor", 0.3, 2.65, 10], ["Наушки – Сүхбаатар боомт", "Сүхбаатар", "bor", -0.5, -2.45, 14], ["Үйлдвэр (Улаанбаатар)", "Үйлдвэр", "pla", 0.8, 0.3, 14],
    ["Түгээлтийн төв (Улаанбаатар)", "Түгээлтийн төв", "dc", -1.4, 0.4, 7], ["Зах зээл: Улаанбаатар", "УБ", "mkt", -2.5, 1.3, 0], ["Зах зээл: Дархан", "Дархан", "mkt", -1.7, -1.35, 0], ["Зах зээл: Эрдэнэт", "Эрдэнэт", "mkt", -4.6, -1.3, 0]];
  const LK = [[0, 2], [2, 5], [0, 3], [3, 5], [1, 4], [4, 5], [5, 6], [6, 7], [6, 8], [6, 9]], NL = LK.length, NN = ND.length;
  // сценари: ev — [зангилаа (99 — УБ руу орох зам), хүчин чадлын үлдэгдэл, медиан хоног, σ_ln]
  const SCN = { bor: { n: "Замын-Үүд боомт хаагдах (хорио цээр)", sh: "Боомт хаагдах", ev: [[2, 0, 21, 0.9]] }, cong: { n: "Хилийн түгжрэл — хүчин чадал 35 %", sh: "Хилийн түгжрэл", ev: [[2, 0.35, 30, 0.6]] },
    fire: { n: "Нийлүүлэгч А-гийн үйлдвэрт гал", sh: "Нийлүүлэгчийн гал", ev: [[0, 0, 40, 0.5]] }, snow: { n: "Цасан шуурга — УБ руу орох зам хаагдах (2 удаа)", sh: "Цасан шуурга", ev: [[99, 0, 5, 0.5], [99, 0, 4, 0.5]] },
    combo: { n: "Хосолсон: нийлүүлэгчийн гал + хилийн түгжрэл", sh: "Гал + түгжрэл", ev: [[0, 0, 40, 0.5], [2, 0.35, 30, 0.6]] } };
  const CR = 70, CF = 120, MRG = 60, HR = 0.25, PREM = 0.12, ALTU = 18, ALTF = 15000, SURF = 20000; // $ — түүхий эд, бэлэн бүтээгдэхүүн, алдсан ашиг/нэгж, хадгалах %/жил, Б-ийн нэмэгдэл, өөр маршрут/нэгж, хадгалах төлбөр
  const g8 = gate(8), cOk = X.col("#22c55e"), cAmb = X.col("#f59e0b"), cBad = X.col("#ef4444"), cIdle = X.col("#94a3b8"), cOff = new T.Color(0, 0, 0);
  // буфер (дахин ашиглана): дамжуулах хоолой, үйл явдал, эрэлтийн шуугиан, бичлэг
  const A1 = new Float32Array(RL), A2 = new Float32Array(RL), B1 = new Float32Array(RL), B2 = new Float32Array(RL), T1 = new Float32Array(RL), T2 = new Float32Array(RL), DN = new Float32Array(H);
  const EV = { k: 0, n: new Int16Array(3), c: new Float32Array(3), s: new Int16Array(3), e: new Int16Array(3) }, ZERO = new Float32Array(H);
  const REC = { raw: new Float32Array(H), fg: new Float32Array(H), D: new Float32Array(H), sold: new Float32Array(H), fl: new Float32Array(NL * H), cap: new Float32Array(NN * H), open: new Uint8Array(H), ok: false, ev: null };
  const RS = { lost: 0, dem: 0, rer: 0, sur: 0, rec: 0, tts: -1 }, HB0 = new Float32Array(20), HB1 = new Float32Array(20); // sim()-ийн үр дүн, самбарын гистограм (дахин ашиглана)
  let seed = 1, mc = null, EC = null, run = false, play = false, pd = 0, dirty = true, ttsT = null, nomF = new Float32Array(NL);
  const mit = () => ({ ssR: +P.ssR, ssF: +P.ssF, sB: P.dual ? +P.sB / 100 : 0, surge: !!P.surge, ramp: +P.ramp, alt: !!P.alt, altD: +P.altD });
  let MI = mit();

  /* ---- нэг удаагийн симуляц (өдрөөр, H хоног): base-stock захиалга, хилийн дараалал, үйлдвэрлэл, алдагдсан борлуулалт ----
     IP = нөөц + замд яваа (хилийн дараалал орно) + нийлүүлэгчийн хоцрогдол; өөр маршрут идэвхтэй үед хаалттай хилийн дарааллыг IP-ээс хасч
     орлуулах захиалгыг өөр маршрутаар (хүчин чадлын хэмжээнд) илгээнэ, үндсэн хил рүү зөвхөн дарааллаа 7 хоногт цэвэрлэх хэмжээнд ачна */
  function capN(n, t) { let c = 1; for (let k = 0; k < EV.k; k++) if (EV.n[k] === n && t >= EV.s[k] && t < EV.e[k]) c *= EV.c[k]; return c; }
  function sim(m, dn, rec) {
    A1.fill(0); A2.fill(0); B1.fill(0); B2.fill(0); T1.fill(0); T2.fill(0);
    const sB = m.sB, Lw = (1 - sB) * (LA1 + LA2) + sB * (LB1 + LB2), Sraw = DD * (Lw + 1 + m.ssR), Sfg = DD * (1 + m.ssF);
    for (let i = 0; i < LA1; i++) A1[i] = DD * (1 - sB); for (let i = 0; i < LA2; i++) A2[i] = DD * (1 - sB); for (let i = 0; i < LB1; i++) B1[i] = DD * sB; for (let i = 0; i < LB2; i++) B2[i] = DD * sB;
    let raw = DD * (1 + m.ssR), fg = Sfg, transit = DD * Lw, qa = 0, qb = 0, qt = 0, sbA = 0, sbB = 0, lost = 0, dem = 0, rer = 0, sur = 0, impA = -1, impBr = -1, lastL = -1, firstL = -1, t0 = H;
    for (let k = 0; k < EV.k; k++) t0 = Math.min(t0, EV.s[k]);
    for (let t = 0; t < H; t++) {
      const i = t % RL, ca = capN(0, t), cb = capN(1, t), cbr = capN(2, t), calt = capN(3, t), cbs = capN(4, t), cpl = capN(5, t), cdc = capN(6, t), open = capN(99, t) > 0.5;
      let arr = 0; if (open) { arr = A2[i] + B2[i] + T2[i]; raw += arr; transit -= arr; } else { const j = (t + 1) % RL; A2[j] += A2[i]; B2[j] += B2[i]; T2[j] += T2[i]; } A2[i] = B2[i] = T2[i] = 0;
      qa += A1[i]; A1[i] = 0; const xa = Math.min(qa, CBR * cbr); qa -= xa; A2[(t + LA2) % RL] += xa;
      qb += B1[i]; B1[i] = 0; const xb = Math.min(qb, CBR * cbs); qb -= xb; B2[(t + LB2) % RL] += xb;
      qt += T1[i]; T1[i] = 0; const xt = Math.min(qt, CBR * calt); qt -= xt; T2[(t + LT2) % RL] += xt;
      const p = Math.min(1.3 * DD * cpl, raw, Math.max(0, Sfg - fg + DD)); raw -= p; fg += p;
      const D = DD * Math.max(0, 1 + 0.15 * dn[t]); dem += D; const sold = cdc > 0.5 ? Math.min(fg, D) : 0; fg -= sold; const ls = D - sold; lost += ls; if (ls > 0.5) { lastL = t; if (firstL < 0 && t >= t0) firstL = t; }
      if (ca < 0.999) { if (impA < 0) impA = t; } else impA = -1; if (cbr < 0.999) { if (impBr < 0) impBr = t; } else impBr = -1;
      const altOn = m.alt && impBr >= 0 && t - impBr >= m.altD;
      const ord = Math.max(0, Sraw - (raw + transit - (altOn ? qa : 0) + sbA + sbB)); sbA += ord * (1 - sB); sbB += ord * sB;
      const imp = impA >= 0 ? impA : impBr, surgeOn = m.surge && imp >= 0 && t - imp >= m.ramp, capB = (sB * DD * 1.2 + (surgeOn ? 0.6 * DD : 0)) * cb;
      if (surgeOn) { const mv = Math.min(sbA, Math.max(0, capB - sbB)); sbA -= mv; sbB += mv; sur += mv; }
      const shB = Math.min(sbB, capB); sbB -= shB; B1[(t + LB1) % RL] += shB; transit += shB;
      let shA = Math.min(sbA, 1.5 * DD * ca), v = 0; sbA -= shA;
      if (altOn) { v = Math.min(shA, CALT * calt); T1[(t + LT1) % RL] += v; shA -= v; rer += v; transit += v; const mx = Math.max(0, CBR * cbr - qa / 7), back = Math.max(0, shA - mx); shA -= back; sbA += back; }
      A1[(t + LA1) % RL] += shA; transit += shA;
      if (rec) { rec.raw[t] = raw; rec.fg[t] = fg; rec.D[t] = D; rec.sold[t] = sold; const f = rec.fl, o = t;
        f[0 * H + o] = shA; f[1 * H + o] = xa; f[2 * H + o] = v; f[3 * H + o] = xt; f[4 * H + o] = shB; f[5 * H + o] = xb; f[6 * H + o] = p; for (let k = 0; k < 3; k++) f[(7 + k) * H + o] = sold * MSH[k];
        const c = rec.cap; c[0 * H + o] = ca; c[1 * H + o] = sB > 0 || m.surge ? cb : -1; c[2 * H + o] = cbr; c[3 * H + o] = m.alt ? calt : -1; c[4 * H + o] = sB > 0 || m.surge ? cbs : -1; c[5 * H + o] = cpl; c[6 * H + o] = cdc; for (let k = 0; k < 3; k++) c[(7 + k) * H + o] = D > 0 ? sold / D : 1;
        rec.open[t] = open ? 1 : 0; }
    }
    RS.lost = lost; RS.dem = dem; RS.rer = rer; RS.sur = sur; RS.rec = lastL >= t0 && t0 < H ? lastL - t0 + 1 : 0; RS.tts = firstL >= 0 ? firstL - t0 : -1; return RS;
  }
  // санамсаргүй сценари (нийтлэг санамсаргүй тоо: суурь ба арга хэмжээтэй хувилбар ижил үйл явдал, ижил эрэлт)
  // mulberry32-ийн дахин ашиглах төлөв (tick-д шинэ closure үүсгэхгүй); rG — Бокс–Мюллер
  let rs = 1; const rU = () => { rs = (rs + 0x6D2B79F5) >>> 0; let t = rs; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const rG = () => { let u = 0; while (!u) u = rU(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * rU()); };
  function draw(i) {
    rs = ((seed + Math.imul(i + 1, 0x9e3779b1)) >>> 0) || 1; const ev = (SCN[P.sc] || SCN.bor).ev, snow = P.sc === "snow", km = +P.mult, hit = rU() < +P.pe / 100; EV.k = 0;
    // тасалдалгүй удаад ч санамсаргүй тооны дарааллыг ижил байлгана (эрэлтийн шуугиан ижил)
    for (let k = 0; k < ev.length; k++) { if (!hit) { rU(); rG(); continue; } const e = ev[k], s = k === 0 || snow ? 15 + Math.floor(rU() * 90) : EV.s[0] + Math.floor(rU() * 20), d = Math.max(1, Math.round(e[2] * km * Math.exp(e[3] * rG())));
      EV.n[k] = e[0]; EV.c[k] = e[1]; EV.s[k] = s; EV.e[k] = Math.min(H, s + d); EV.k++; }
    for (let t = 0; t < H; t++) DN[t] = rG();
  }
  // суурь хувилбар — «туранхай» сүлжээ: 2 хоногийн ажлын нөөц, нэг эх үүсвэр, нэг маршрут (нөөцийн өртгийг үүнээс хойш тооцно)
  const SS0 = 2, NONE = { ssR: SS0, ssF: SS0, sB: 0, surge: false, ramp: 0, alt: false, altD: 0 };
  function mcStart() {
    const n = clamp(+P.runs | 0, 100, RMAX); mc = { n, i: 0, L: new Float32Array(n), L0: new Float32Array(n), R: new Float32Array(n), TTR: new Float32Array(n), rer: 0, sur: 0, dem: 0, mx: 1, done: false, m: mit() }; EC = null; run = true; REC.ok = false; play = false; pd = 0;
    X.act("mc", { n: "Ажиллаж байна…", on: true, icon: "timer" }); X.act("play", { n: "Сценарийг тоглуулах", on: false, icon: "eye" });
  }
  function mcStep(k) {
    const M0 = mc; for (let c = 0; c < k && M0.i < M0.n; c++) { const i = M0.i; draw(i); M0.L0[i] = sim(NONE, DN, null).lost; const a = sim(M0.m, DN, null); M0.L[i] = a.lost; M0.R[i] = EV.k ? a.rec : -1; M0.TTR[i] = EV.k ? EV.e[0] - EV.s[0] : -1;
      M0.rer += a.rer; M0.sur += a.sur; M0.dem += a.dem; M0.mx = Math.max(M0.mx, M0.L0[i], a.lost); M0.i++; }
    if (M0.i >= M0.n && !M0.done) { M0.done = true; run = false; X.act("mc", { n: `Монте-Карло (${M0.n} удаа)`, on: false, icon: "play" }); mcDone(); }
  }
  function stats(A, n) { const s = Array.from(A.subarray(0, n)).sort((a, b) => a - b), m = s.reduce((a, b) => a + b, 0) / Math.max(1, n), q = (p) => s[clamp(Math.floor(p * (n - 1)), 0, n - 1)], k = Math.max(1, Math.floor(n * 0.05)); let cv = 0; for (let i = n - k; i < n; i++) cv += s[i]; return { m, p50: q(0.5), p95: q(0.95), cvar: cv / k, pz: s.filter((v) => v > 0.5).length / Math.max(1, n), s }; }
  // өртөг–үр дүн: Монте-Карло дуусахад нэг удаа тооцож хадгална (tick, read-д дахин эрэмбэлэхгүй)
  function econ() { return EC; }
  function calcEcon() {
    const m = mc.m, n = mc.n, a = stats(mc.L, n), b = stats(mc.L0, n), y = H / 365;
    const ss = ((m.ssR - SS0) * DD * CR + (m.ssF - SS0) * DD * CF) * HR * y, dual = m.sB * DD * H * CR * PREM, alt = m.alt ? ALTF + ALTU * mc.rer / n : 0, sur = m.surge ? SURF + 0.25 * CR * mc.sur / n : 0, mitC = ss + dual + alt + sur;
    const mg = +P.mrg || MRG, lb = b.m * mg, la = a.m * mg; return { a, b, ss, dual, alt, sur, mitC, lb, la, net: lb - la - mitC, dpr: mc.dem / n };
  }
  function mcDone() {
    const e = (EC = calcEcon()), sc = SCN[P.sc] || SCN.bor, pc = (v) => v / e.dpr * 100, mm = mc.m;
    X.step(1); if (mm.ssR !== SS0 || mm.ssF !== SS0 || mm.sB || mm.surge || mm.alt) { X.step(3); X.step(4); } X.step(5);
    const ms = mitTxt(mm);
    X.row([`${sc.sh} · p ${+P.pe} %`, ms, +pc(e.a.m).toFixed(2), +pc(e.a.p95).toFixed(2), +pc(e.a.cvar).toFixed(2), +(e.la / 1000).toFixed(1), +(e.mitC / 1000).toFixed(1), +(e.net / 1000).toFixed(1)]);
    const ev = (A, lo) => { const o = []; for (let i = 0; i < mc.n; i++) if (A[i] >= lo) o.push(A[i]); return o.length ? stats(Float32Array.from(o), o.length) : null; }, tr = ev(mc.TTR, 0), rs = ev(mc.R, 1), ne = tr ? tr.s.length : 0;
    X.result(`<b>Монте-Карло ${mc.n} удаа — ${esc(sc.n)}:</b> тасалдал ${ne} удаа (${nf(ne / mc.n * 100, 0)} %) тохиолдов${tr ? `; үргэлжлэх хугацаа медиан ${nf(tr.p50, 0)}, P95 ${nf(tr.p95, 0)} хоног` : ""}. Алдагдсан борлуулалт (180 хоногийн эрэлтийн %): туранхай суурь — дундаж ${nf(pc(e.b.m), 2)}, P95 ${nf(pc(e.b.p95), 2)}, CVaR95 ${nf(pc(e.b.cvar), 2)}; <b>${esc(ms)}</b> — дундаж <b>${nf(pc(e.a.m), 2)}</b>, P95 ${nf(pc(e.a.p95), 2)}, CVaR95 ${nf(pc(e.a.cvar), 2)}; алдагдалтай удаа ${nf(e.b.pz * 100, 0)} → ${nf(e.a.pz * 100, 0)} %.${rs ? ` Тасалдал эхэлснээс алдагдал дуусах хүртэл медиан ${nf(rs.p50, 0)} хоног.` : ""} ` +
      `Алдсан ашгийн хүлээгдэх утга ${usd(e.lb)} → ${usd(e.la)}; арга хэмжээний өртөг ${usd(e.mitC)} (нөөц ${usd(e.ss)}, Б-ийн нэмэгдэл ${usd(e.dual)}, өөр маршрут ${usd(e.alt)}, уян гэрээ ${usd(e.sur)}) → <b>цэвэр үр ашиг ${usd(e.net)}</b>${e.mitC > 0 ? `, ROI ${nf((e.lb - e.la - e.mitC) / e.mitC * 100, 0)} %` : ""}. Суурь ба арга хэмжээтэй хувилбарыг ижил санамсаргүй тоогоор (CRN) харьцуулав.`);
    pickRep(); setChart(); dirty = true;
  }
  function mitTxt(mm) { return [mm.ssR !== SS0 || mm.ssF !== SS0 ? `SS ${mm.ssR}+${mm.ssF} х` : "", mm.sB ? `Б ${Math.round(mm.sB * 100)} %` : "", mm.surge ? `уян гэрээ ${mm.ramp} х` : "", mm.alt ? `өөр маршрут ${mm.altD} х` : ""].filter(Boolean).join(", ") || "арга хэмжээгүй"; }
  // тоглуулах сценари: тасалдал тохиолдсон удаануудын медиан / P95 / хамгийн муу алдагдалтайг нь сонгоно
  function pickRep() {
    if (!mc || !mc.done) return; const idx = []; for (let i = 0; i < mc.n; i++) if (mc.TTR[i] >= 0) idx.push(i); if (!idx.length) for (let i = 0; i < mc.n; i++) idx.push(i);
    idx.sort((a, b) => mc.L[a] - mc.L[b]); const q = P.rep === "p95" ? 0.95 : P.rep === "max" ? 1 : 0.5, bi = idx[clamp(Math.floor(q * (idx.length - 1)), 0, idx.length - 1)];
    draw(bi); sim(mc.m, DN, REC); REC.ok = true; REC.ev = { k: EV.k, s: Array.from(EV.s).slice(0, EV.k), e: Array.from(EV.e).slice(0, EV.k), lost: mc.L[bi], l0: mc.L0[bi] }; pd = 0;
  }
  // TTS: зангилаа t0 = 30-д бүрэн зогсоод сэргэхгүй гэж үзээд анхны алдагдал хүртэлх хоног (шуугиангүй, арга хэмжээтэй)
  function calcTTS() {
    const m = mit(), out = [];
    for (const n of [0, 1, 2, 5, 6, 99]) { EV.k = 1; EV.n[0] = n; EV.c[0] = 0; EV.s[0] = 30; EV.e[0] = H; const r = n === 1 && !m.sB && !m.surge ? { tts: -2 } : sim(m, ZERO, null);
      const ttr = n === 99 ? 5 : ND[n][5]; out.push({ n, name: n === 99 ? "УБ орох зам" : ND[n][1], ttr, tts: r.tts === -2 ? Infinity : r.tts < 0 ? H - 30 : r.tts, unused: r.tts === -2 }); }
    EV.k = 0; return out;
  }

  /* ---- 3D: схем газрын зураг, зангилаа, холбоос (хоолой), урсгалын бөөмс, нөөцийн багана, самбар ---- */
  const FW = 13.2, FD = 7.4, [gcv, gc] = canvas(1320, 740), fx = (x) => (x + FW / 2) / FW * 1320, fz = (z) => (z + FD / 2) / FD * 740;
  // хил (схем): өмнөд — Хятад (Гашуунсухайт, Замын-Үүд хил дээр), хойд — ОХУ (Сүхбаатар хил дээр)
  const BS = [[-6.6, 1.55], [-3.5, 1.9], [-1.2, 2.45], [0.3, 2.65], [1.6, 2.85], [3.0, 2.7], [4.6, 2.35], [6.6, 1.75]], BN = [[-6.6, -2.05], [-4.5, -2.2], [-2.6, -2.25], [-0.7, -2.45], [1.5, -2.55], [3.5, -2.3], [6.6, -2.0]];
  (function () {
    const c = gc, r = rng(41); c.fillStyle = "#ece4c8"; c.fillRect(0, 0, 1320, 740);
    const poly = (pts, z, col) => { c.beginPath(); c.moveTo(fx(pts[0][0]), fz(z)); pts.forEach(([x, zz]) => c.lineTo(fx(x), fz(zz))); c.lineTo(fx(pts[pts.length - 1][0]), fz(z)); c.closePath(); c.fillStyle = col; c.fill(); };
    poly(BS, 3.8, "#f1ddd6"); poly(BN, -3.8, "#dfe9dc");
    for (let i = 0; i < 1500; i++) { c.fillStyle = `rgba(150,120,70,${0.04 + r() * 0.06})`; c.fillRect(r() * 1320, fz(1.0) + r() * (fz(2.3) - fz(1.0)), 3 + r() * 5, 2 + r() * 3); } // Говь
    const line = (pts, col, w, dash) => { c.strokeStyle = col; c.lineWidth = w; c.setLineDash(dash || []); c.beginPath(); pts.forEach(([x, z], i) => (i ? c.lineTo(fx(x), fz(z)) : c.moveTo(fx(x), fz(z)))); c.stroke(); c.setLineDash([]); };
    line(BS, "#b91c1c", 5, [18, 10]); line(BN, "#b91c1c", 5, [18, 10]);
    line([[-6.6, -1.1], [-4.6, -1.85], [-2.7, -1.95], [-1.1, -2.25], [-0.85, -2.7], [-0.9, -3.7]], "#7cb4e0", 7); // Сэлэнгэ — хойш ОХУ руу
    line([[2.4, 0.05], [0.8, 0.8], [-1.0, 0.95], [-3.0, 0.6], [-3.6, -0.5], [-3.4, -1.9]], "#7cb4e0", 5); // Туул — УБ-аар баруун тийш, дараа нь хойш
    line([[-0.45, -3.7], [-0.5, -2.45], [-1.7, -1.35], [-0.3, 0.35], [1.4, 1.4], [3.0, 2.7], [3.5, 3.7]], "#334155", 5, [14, 8]); // Транс-Монголын төмөр зам
    line([[-1.7, -1.35], [-4.6, -1.3]], "#334155", 4, [10, 8]); // Дархан – Эрдэнэт салаа
    txt(c, "МОНГОЛ", fx(3.6), fz(-0.8), { f: F(40, 800), c: "rgba(30,58,138,.35)", a: "center" }); txt(c, "ХЯТАД", fx(-2.8), fz(3.2), { f: F(40, 800), c: "rgba(153,27,27,.35)", a: "center" }); txt(c, "ОХУ", fx(-4.6), fz(-3.1), { f: F(40, 800), c: "rgba(21,128,61,.35)", a: "center" });
    c.fillStyle = "#334155"; c.beginPath(); c.moveTo(fx(6.0), fz(-3.6)); c.lineTo(fx(6.0) - 20, fz(-3.6) + 40); c.lineTo(fx(6.0) + 20, fz(-3.6) + 40); c.closePath(); c.fill(); txt(c, "ХОЙД", fx(6.0), fz(-2.85), { f: F(26, 800), c: "#334155", a: "center" }); // хойд зүг
    txt(c, "схем — масштабгүй, чиглэл бодит", fx(-6.4), fz(3.5), { f: F(18, 700), c: "#64748b" });
  })();
  slab(X, FW, FD, gcv);
  const NODES = ND.map(([nm, sh, ty, x, z], i) => {
    const g = ty === "sup" ? factory(X, 0.9, 0.6, 0.45, "#fef3c7") : ty === "pla" ? factory(X, 1.1, 0.7, 0.55, "#ede9fe") : ty === "dc" ? warehouse(X, 1.0, 0.6, 0.42, "#dbeafe", "#1e3a8a") : ty === "mkt" ? shop(X, 0.55, 0.45, 0.4, "#ef4444") : (() => { const gg = new T.Group(); [-0.25, 0.25].forEach((dx) => { const p = X.box(0.09, 0.55, 0.09, "#b91c1c"); p.position.x = dx; gg.add(p); }); const b = X.box(0.65, 0.1, 0.14, "#1e3a8a"); b.position.y = 0.55; gg.add(b); return gg; })();
    X.add(g, x, 0.02, z); X.tag(g, nm, () => nodeInfo(i)); return g; });
  const ring = imesh(X, (() => { const g = new T.RingGeometry(0.42, 0.56, 28); g.rotateX(-Math.PI / 2); return g; })(), new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, side: T.DoubleSide }), NN, null, "#22c55e");
  ND.forEach(([, , , x, z], i) => put(ring, i, x, 0.02, z)); U(ring); X.tag(ring, "Зангилааны төлөв: ногоон — хэвийн, шар — хэсэгчлэн, улаан — тасалдсан, саарал — ашиглаагүй");
  const LBL = ND.map(([, sh, , x, z]) => X.label(sh, [x, 0.78, z]));
  // холбоосын муруй (Безье), хоолой, урсгалын бөөмсийн LUT
  const NS = 24, LUT = new Float32Array(NL * (NS + 1) * 3), tubes = LK.map(([a, b], l) => {
    const p0 = new T.Vector3(ND[a][3], 0.12, ND[a][4]), p2 = new T.Vector3(ND[b][3], 0.12, ND[b][4]), p1 = p0.clone().add(p2).multiplyScalar(0.5); p1.y = 0.45 + 0.04 * p0.distanceTo(p2);
    if (l === 2) p1.z += 0.9; // А → Гашуунсухайт: Хятадын талаар, Замын-Үүдийн боомтыг тойрч
    const cv = new T.QuadraticBezierCurve3(p0, p1, p2); for (let k = 0; k <= NS; k++) { const q = cv.getPoint(k / NS), o = (l * (NS + 1) + k) * 3; LUT[o] = q.x; LUT[o + 1] = q.y; LUT[o + 2] = q.z; }
    const m = new T.Mesh(new T.TubeGeometry(cv, 32, 0.035, 8, false), own(X, l === 2 || l === 3 ? "#a78bfa" : l === 4 || l === 5 ? "#16a34a" : "#64748b", { r: 0.5, op: 0.75 })); X.g.add(m);
    X.tag(m, `${ND[a][1]} → ${ND[b][1]}`); return m; });
  const NPT = isLow() ? 700 : 1600, PPL = Math.floor(NPT / NL), pg = new T.BufferGeometry(), pa = new Float32Array(PPL * NL * 3), pc = new Float32Array(PPL * NL * 3), ph = new Float32Array(PPL * NL);
  { const r = rng(9); for (let l = 0; l < NL; l++) { const c = X.col(l === 2 || l === 3 ? "#7c3aed" : l === 4 || l === 5 ? "#15803d" : l >= 6 ? "#2563eb" : "#ea580c"); for (let k = 0; k < PPL; k++) { const j = l * PPL + k; ph[j] = r(); pc[j * 3] = c.r; pc[j * 3 + 1] = c.g; pc[j * 3 + 2] = c.b; } } }
  pg.setAttribute("position", new T.BufferAttribute(pa, 3).setUsage(T.DynamicDrawUsage)); pg.setAttribute("color", new T.BufferAttribute(pc, 3));
  const pts = new T.Points(pg, new T.PointsMaterial({ size: 0.12, map: dotTex(), vertexColors: true, transparent: true, depthWrite: false, toneMapped: false, alphaTest: 0.05 })); pts.frustumCulled = false; pts.renderOrder = 4; X.g.add(pts);
  const bars = imesh(X, cylG(0.16, 1, 0, 0, 0, 18), own(X, "#ffffff", { r: 0.45 }), 2, null, "#a16207"); bars.setColorAt(1, X.col("#2563eb")); const BP = [[ND[5][3] + 0.75, ND[5][4] - 0.35], [ND[6][3] + 0.7, ND[6][4] + 0.45]];
  X.tag(bars, "Нөөц: үйлдвэрийн түүхий эд (хүрэн), түгээлтийн төвийн бэлэн бүтээгдэхүүн (цэнхэр)");
  const bd = stand(X, 7.2, 2.9, 1.25, { px: 1024 }); X.add(bd.g, 1.6, 0, -3.62); X.tag(bd.scr.mesh, "Монте-Карлогийн гистограм ба TTR / TTS");
  const lblD = X.label("", [3.7, 0.3, 0.7], { cls: "big" });

  /* ---- 3D шинэчлэл ---- */
  const flowRef = (l) => l >= 7 ? DD * MSH[l - 7] : DD;
  const FL = new Float32Array(NL);
  function curFlows(day) {
    if (REC.ok && (play || pd > 0)) { const t = clamp(day | 0, 0, H - 1); for (let l = 0; l < NL; l++) FL[l] = REC.fl[l * H + t]; return; }
    for (let l = 0; l < NL; l++) FL[l] = nomF[l];
  }
  function nominal() { const m = (MI = mit()); nomF.set([DD * (1 - m.sB), DD * (1 - m.sB), 0, 0, DD * m.sB, DD * m.sB, DD, DD * MSH[0], DD * MSH[1], DD * MSH[2]]); }
  function paintNodes(day) {
    const live = REC.ok && (play || pd > 0), t = clamp(day | 0, 0, H - 1), m = MI;
    for (let i = 0; i < NN; i++) { let c = cOk;
      if (live) { const v = REC.cap[i * H + t]; c = v < 0 ? cIdle : v < 0.05 ? cBad : v < 0.97 ? cAmb : cOk; }
      else if ((i === 1 || i === 4) && !m.sB && !m.surge) c = cIdle; else if (i === 3 && !m.alt) c = cIdle;
      ring.setColorAt(i, c); }
    U(ring);
    for (let l = 0; l < NL; l++) { const closed = live && (l === 1 || l === 3 || l === 5) && !REC.open[t]; tubes[l].material.emissive.copy(closed ? cBad : cOff); }
    const raw = live ? REC.raw[t] : DD * (1 + m.ssR), fg = live ? REC.fg[t] : DD * (1 + m.ssF);
    put(bars, 0, BP[0][0], 0.02, BP[0][1], 1, clamp(raw / (DD * 12), 0.01, 3.2), 1); put(bars, 1, BP[1][0], 0.02, BP[1][1], 1, clamp(fg / (DD * 12), 0.01, 3.2), 1); U(bars);
  }
  function moveParticles(dt, day) {
    curFlows(day);
    for (let l = 0; l < NL; l++) { const vis = clamp(FL[l] / flowRef(l), 0, 1.5) / 1.5, nv = Math.round(vis * PPL), sp = 0.18 + 0.05 * (l % 3);
      for (let k = 0; k < PPL; k++) { const j = l * PPL + k; if (k >= nv) { pa[j * 3] = 0; pa[j * 3 + 1] = -50; pa[j * 3 + 2] = 0; continue; }
        let f = ph[j] + dt * sp; f -= Math.floor(f); ph[j] = f; const u = f * NS, s = Math.min(NS - 1, u | 0), w = u - s, o = (l * (NS + 1) + s) * 3;
        pa[j * 3] = LUT[o] + (LUT[o + 3] - LUT[o]) * w; pa[j * 3 + 1] = LUT[o + 1] + (LUT[o + 4] - LUT[o + 1]) * w + 0.03; pa[j * 3 + 2] = LUT[o + 2] + (LUT[o + 5] - LUT[o + 2]) * w; } }
    pg.attributes.position.needsUpdate = true;
  }
  function drawBoard() {
    dirty = false; const e = econ(), tt = ttsT;
    bd.scr.set((c, W, H0) => {
      txt(c, "ТАСАЛДЛЫН МОНТЕ-КАРЛО", 24, 32, { f: F(32, 800), c: "#93c5fd" }); txt(c, `${(SCN[P.sc] || SCN.bor).n} · p = ${+P.pe} %`, 24, 68, { f: F(23, 800), c: "#fde68a" });
      const gx = 30, gy = 96, gw = 580, gh = H0 - 170;
      c.strokeStyle = "#334155"; c.lineWidth = 2; c.strokeRect(gx, gy, gw, gh);
      if (mc && mc.i > 0) { // алдагдалтай удаануудын гистограм (алдагдалгүй удааг тусад нь хувиар)
        const n = mc.i, NB = 20, mx = mc.mx, h0 = HB0, h1 = HB1; h0.fill(0); h1.fill(0); let z0 = 0, z1 = 0;
        for (let i = 0; i < n; i++) { const a = mc.L0[i], b = mc.L[i]; if (a > 0.5) h0[Math.min(NB - 1, (a / mx * NB) | 0)]++; else z0++; if (b > 0.5) h1[Math.min(NB - 1, (b / mx * NB) | 0)]++; else z1++; }
        let hm = 1; for (let b = 0; b < NB; b++) hm = Math.max(hm, h0[b], h1[b]);
        const bw = gw / NB, hh = gh - 34; for (let b = 0; b < NB; b++) { c.fillStyle = "rgba(148,163,184,.6)"; c.fillRect(gx + b * bw + 2, gy + gh - h0[b] / hm * hh, bw - 4, h0[b] / hm * hh); c.fillStyle = "rgba(59,130,246,.95)"; c.fillRect(gx + b * bw + bw * 0.25, gy + gh - h1[b] / hm * hh, bw * 0.5, h1[b] / hm * hh); }
        const dp = mc.dem / n; txt(c, "0", gx, gy + gh + 17, { f: F(20, 700), c: "#94a3b8" }); txt(c, "алдагдал, эрэлтийн %", gx + gw / 2, gy + gh + 17, { f: F(20, 700), c: "#94a3b8", a: "center" }); txt(c, `${nf(mx / dp * 100, 1)} %`, gx + gw, gy + gh + 17, { f: F(20, 700), c: "#94a3b8", a: "right" });
        txt(c, `${n}/${mc.n} удаа · алдагдалгүй ${nf(z0 / n * 100, 0)} → ${nf(z1 / n * 100, 0)} %`, gx + 10, gy + 20, { f: F(21, 700), c: "#cbd5e1" });
        if (e) { const p = (v) => nf(v / e.dpr * 100, 2); txt(c, `Дундаж ${p(e.b.m)} → ${p(e.a.m)} %  ·  P95 ${p(e.b.p95)} → ${p(e.a.p95)} %  ·  цэвэр үр ашиг ${usd(e.net)}`, gx, H0 - 22, { f: F(23, 800), c: e.net >= 0 ? "#bbf7d0" : "#fecaca" }); }
        else txt(c, "саарал — туранхай суурь, цэнхэр — арга хэмжээтэй", gx, H0 - 22, { f: F(21, 700), c: "#cbd5e1" }); }
      else txt(c, "«Монте-Карло» товчийг дарна уу", gx + gw / 2, gy + gh / 2, { f: F(24, 700), c: "#64748b", a: "center" });
      const tx = gx + gw + 34; txt(c, "Зангилаа", tx, gy + 12, { f: F(21, 700), c: "#94a3b8" }); txt(c, "TTR", tx + 232, gy + 12, { f: F(21, 700), c: "#94a3b8" }); txt(c, "TTS", tx + 300, gy + 12, { f: F(21, 700), c: "#94a3b8" });
      (tt || []).forEach((r, i) => { const y = gy + 50 + i * 38, bad = !r.unused && r.tts < r.ttr; txt(c, r.name, tx, y, { f: F(23, 800), c: "#e2e8f0" }); txt(c, String(r.ttr), tx + 232, y, { f: F(23, 700), c: "#e2e8f0" });
        txt(c, r.unused ? "—" : r.tts >= H - 30 ? `>${H - 30}` : String(r.tts), tx + 300, y, { f: F(23, 800), c: r.unused ? "#64748b" : bad ? "#fca5a5" : "#86efac" }); });
      if (!tt) txt(c, "«TTR / TTS тооцох»", tx, gy + 54, { f: F(22, 700), c: "#64748b" });
    });
    setL(lblD, REC.ok && (play || pd > 0) ? `${pd | 0}-р хоног · ${P.rep === "p95" ? "P95" : P.rep === "max" ? "хамгийн муу" : "медиан"} сценари` : (SCN[P.sc] || SCN.bor).sh);
  }
  const ttsS = (r) => r.unused ? "— (ашиглаагүй)" : r.tts >= H - 30 ? `> ${H - 30} хоног` : `${r.tts} хоног`;
  function nodeInfo(i) { const t = (ttsT || calcTTS()).find((r) => r.n === i); X.note(`${ND[i][0]}: TTR ≈ ${ND[i][5] ? ND[i][5] + " хоног" : "—"}${t ? `, TTS ${ttsS(t)}${!t.unused && t.tts < t.ttr ? " — ЭМЗЭГ (TTS < TTR)" : ""}` : ""}`, !!(t && !t.unused && t.tts < t.ttr)); X.step(0); }
  function setChart() {
    const cv = P.cv; X.bars(null);
    if (cv === "hist" || cv === "exc") {
      X.chartCfg({ x: "Алдагдсан борлуулалт, эрэлтийн %", y: cv === "hist" ? "Алдагдалтай удаа" : "P(алдагдал > x)", type: "line", series: [{ n: "Туранхай суурь", c: "#94a3b8" }, { n: "Арга хэмжээтэй", c: "#2563eb" }], xr: null, yr: cv === "exc" ? [0, 1] : null, logy: false, lines: [] });
      if (!mc || !mc.i) return; const n = mc.i, dp = mc.dem / n, mx = mc.mx;
      if (cv === "hist") { const NB = 20, h0 = new Array(NB).fill(0), h1 = new Array(NB).fill(0); for (let i = 0; i < n; i++) { if (mc.L0[i] > 0.5) h0[Math.min(NB - 1, (mc.L0[i] / mx * NB) | 0)]++; if (mc.L[i] > 0.5) h1[Math.min(NB - 1, (mc.L[i] / mx * NB) | 0)]++; }
        X.plotSet(0, h0.map((v, b) => [+((b + 0.5) / NB * mx / dp * 100).toFixed(3), v])); X.plotSet(1, h1.map((v, b) => [+((b + 0.5) / NB * mx / dp * 100).toFixed(3), v])); }
      else { const ex = (A) => { const s = Array.from(A.subarray(0, n)).sort((a, b) => a - b), out = []; for (let k = 0; k <= 40; k++) { const x = mx * k / 40; let c = 0; for (const v of s) if (v > x) c++; out.push([+(x / dp * 100).toFixed(3), +(c / n).toFixed(4)]); } return out; }; X.plotSet(0, ex(mc.L0)); X.plotSet(1, ex(mc.L)); }
      return; }
    if (cv === "play") { X.chartCfg({ x: "Хоног", y: "Нэгж", type: "line", series: [{ n: "Түүхий эд (үйлдвэр)", c: "#a16207" }, { n: "Бэлэн бүтээгдэхүүн (ТТ)", c: "#2563eb" }, { n: "Борлуулалт/хоног ×10", c: "#16a34a" }], xr: [0, H], yr: null, logy: false, lines: REC.ok && REC.ev ? REC.ev.s.slice(0, REC.ev.k).map((s, k) => ({ x: s, n: `Тасалдал ${k + 1}`, c: "#dc2626" })) : [] });
      if (REC.ok) { const a = [], b = [], d = []; for (let t = 0; t < H; t += 2) { a.push([t, Math.round(REC.raw[t])]); b.push([t, Math.round(REC.fg[t])]); d.push([t, Math.round(REC.sold[t] * 10)]); } X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, d); } return; }
    if (cv === "tts") { const tt = ttsT || calcTTS(); X.chartCfg({ x: "Зангилаа (TTS | TTR)", y: "Хоног", type: "line", series: [{ n: "" }], lines: [], xr: null, yr: null, logy: false });
      const b = []; tt.forEach((r) => { if (r.unused) return; b.push([r.name.slice(0, 6) + " S", Math.min(r.tts, H - 30), r.tts < r.ttr ? "#ef4444" : "#22c55e"]); b.push([r.name.slice(0, 6) + " R", r.ttr, "#64748b"]); }); X.bars(b); return; }
    X.chartCfg({ x: "Өртөг–үр дүн (180 хоног)", y: "мян $", type: "line", series: [{ n: "" }], lines: [], xr: null, yr: null, logy: false }); const e = econ();
    X.bars(e ? [["Алдагдал (суурь)", +(e.lb / 1000).toFixed(1), "#94a3b8"], ["Алдагдал (үлд.)", +(e.la / 1000).toFixed(1), "#2563eb"], ["Нөөц", +(e.ss / 1000).toFixed(1), "#a16207"], ["Б эх үүсвэр", +(e.dual / 1000).toFixed(1), "#16a34a"], ["Өөр маршрут", +(e.alt / 1000).toFixed(1), "#7c3aed"], ["Уян гэрээ", +(e.sur / 1000).toFixed(1), "#0891b2"], ["Цэвэр үр ашиг", +(e.net / 1000).toFixed(1), e.net >= 0 ? "#22c55e" : "#dc2626"]] : [["—", 0]]);
  }
  function invalidate() { mc = null; EC = null; run = false; play = false; pd = 0; REC.ok = false; ttsT = null; X.act("mc", { n: `Монте-Карло (${clamp(+P.runs | 0, 100, RMAX)} удаа)`, on: false, icon: "play" }); X.act("play", { n: "Сценарийг тоглуулах", on: false, icon: "eye" }); nominal(); paintNodes(0); dirty = true; setChart(); }

  const I = {
    title: "Нийлүүлэлтийн сүлжээний тасалдал: Монте-Карло, сэргэх (TTR) ба тэсэх (TTS) хугацаа, арга хэмжээний өртөг–үр дүн",
    goal: "Хятад, ОХУ-ын нийлүүлэгч → хилийн боомт → Улаанбаатарын үйлдвэр → түгээлтийн төв → зах зээлийн сүлжээнд <b>тасалдлын сценари</b> (боомт хаагдах, түгжрэл, нийлүүлэгчийн гал, цасан шуурга) сонгож seed-тэй <b>Монте-Карло</b>-гоор (саатлын логнормал тархалт) 500+ удаа симуляцлах; зангилаа бүрийн <b>TTR</b> ба <b>TTS</b>-ийг харьцуулж эмзэг цэгийг олох; <b>аюулгүйн нөөц, хоёр дахь эх үүсвэр, өөр маршрут</b>-ын <b>өртөг–үр дүн</b>-г алдагдсан борлуулалтын тархалтаар (дундаж, P95, CVaR) үнэлэх.",
    kit: ["Сүлжээний зураглал: нийлүүлэгч, боомт, үйлдвэр, түгээлтийн төв, зах зээл", "Тасалдлын түүх (хилийн хаалт, түгжрэл, байгалийн гамшиг) — логнормал тархалт", "Нөөцийн бүртгэл, base-stock бодлого", "Хоёр дахь нийлүүлэгч, өөр боомтын гэрээ", "Монте-Карлогийн симулятор (seed-тэй, нийтлэг санамсаргүй тоо)"],
    theory: "<p><b>TTR</b> (time to recover) — зангилаа тасалдлын дараа бүрэн хүчин чадалдаа эргэн орох хугацаа; <b>TTS</b> (time to survive) — тэр зангилаа тасарсан үед сүлжээ эрэлтийг нөөц, өөр эх үүсвэрээр хангаж чадах хамгийн урт хугацаа (Simchi-Levi, Schmidt, Wei, 2014). <b>TTS &lt; TTR</b> бол зангилаа эмзэг — алдагдал ≈ (TTR − TTS)·d. Энд TTS-ийг зангилаа 30-р өдөр бүрэн зогсоод сэргэхгүй гэж үзсэн симуляцаар (шуугиангүй эрэлт) анхны алдагдал хүртэлх хоногоор тооцно; TTR — зангилааны ердийн сэргэх хугацаа (сургалтын утга).</p>" +
      "<p><b>Загвар (өдрөөр, 180 хоног, d = 100 нэгж/хоног):</b> түүхий эдийн base-stock S = d·(L̄ + 1 + SS<sub>raw</sub>), L̄ — эх үүсвэрийн хувиар жигнэсэн хүргэлтийн хугацаа (А: 8 + 3, Б: 9 + 4 хоног); захиалга = max(0, S − IP), IP = нөөц + замд (хилийн дараалал орно) + нийлүүлэгчийн хоцрогдол. Хил — 1.6·d/хоног хүчин чадалтай дараалал; үйлдвэр 1.3·d; бэлэн бүтээгдэхүүний зорилт d·(1 + SS<sub>fg</sub>); эрэлт d(1 + 0.15ε), хангагдаагүй эрэлт алдагдана (нөхөгдөхгүй). " +
      "Хоёр эх үүсвэр — Б-д s<sub>B</sub> хувь (+12 % үнэ); уян гэрээ — тасалдлаас r хоногийн дараа Б +0.6·d нэмж, А-гийн хоцрогдлыг шилжүүлнэ; өөр маршрут — хил доголдсоноос τ хоногийн дараа 0.6·d хүртэл (9 + 5 хоног), энэ үед хаалттай хилийн дарааллыг IP-ээс хасч орлуулах захиалга өгнө (дараа нь нөөц хэтрэх эрсдэлтэй).</p>" +
      "<p><b>Монте-Карло:</b> 180 хоногт тасалдал p магадлалтай; эхлэх өдөр ~ U(15, 105), үргэлжлэх хугацаа ~ логнормал (медиан·k, σ<sub>ln</sub>: боомт 21 х / 0.9, түгжрэл 30 х / 0.6, гал 40 х / 0.5, шуурга 4–5 х / 0.5). <b>Туранхай суурь</b> (2 хоногийн нөөц, нэг эх үүсвэр, нэг маршрут) ба арга хэмжээтэй хувилбарыг <b>ижил санамсаргүй тоогоор</b> (common random numbers) ажиллуулдаг тул ялгавар нь шуугиангүй. P95 — 95-р хувь, CVaR95 — хамгийн муу 5 %-ийн дундаж.</p>" +
      "<p><b>Өртөг–үр дүн</b> (сургалтын утга, $): алдсан ашиг m $/нэгж; нөөц хадгалах 25 %/жил (түүхий эд 70, бэлэн 120 $/нэгж; суурийн 2 хоногоос илүүг тооцно); Б-ийн үнийн нэмэгдэл 12 %; өөр маршрут 15 000 $ (гэрээ) + 18 $/нэгж; уян гэрээ 20 000 $ + шилжүүлсэн нэгжийн үнийн 25 %. Цэвэр үр ашиг = m·(E[L]<sub>суурь</sub> − E[L]<sub>арга</sub>) − өртөг. Бизнесийн тасралтгүй байдал — ISO 22301, нийлүүлэлтийн сүлжээний аюулгүй байдал — ISO 28000.</p>",
    safety: "Хилийн хаалт, цасан шуурганы үед жолооч, ачигчдыг аюултай замд гаргахгүй — замын мэдээ, онцгой байдлын анхааруулгыг дагах; нөөцийн агуулахын даацыг хэтрүүлэхгүй; түлш, хүнс зэрэг амин чухал барааг тэргүүлэх ээлжинд нийлүүлэх; бизнесийн тасралтгүй байдлын төлөвлөгөөнд холбоо барих, шийдвэрийн эрх, дадлагын сургуулийг тусгах.",
    steps: ["Сүлжээний зураглал ба зангилааны TTR-ийг судална (зангилааг товшино)", "Тасалдлын сценари сонгож Монте-Карло (500 удаа) ажиллуулна", "Зангилаа бүрийн TTS-ийг тооцож TTR-тай харьцуулна (TTS < TTR — эмзэг)", "Аюулгүйн нөөц, хоёр дахь эх үүсвэр, өөр маршрутыг нэмж дахин ажиллуулна", "Алдагдсан борлуулалтын тархалт (дундаж, P95, CVaR)-ыг харьцуулна", "Арга хэмжээний өртөг–үр дүнг тооцож шийдвэр гаргана"],
    params: [
      { k: "sc", n: "Тасалдлын сценари", opts: Object.keys(SCN).map((k) => [k, SCN[k].sh]), v: "bor" },
      { k: "pe", n: "Тасалдлын магадлал (180 хоногт)", u: "%", min: 10, max: 100, step: 5, v: 50 },
      { k: "mult", n: "Саатлын хугацааны үржүүлэгч k", min: 0.5, max: 2.5, step: 0.1, v: 1 },
      { k: "ssR", n: "Аюулгүйн нөөц: түүхий эд", u: "хоног", min: 0, max: 60, step: 1, v: 10 },
      { k: "ssF", n: "Аюулгүйн нөөц: бэлэн бүтээгдэхүүн", u: "хоног", min: 0, max: 40, step: 1, v: 5 },
      { k: "dual", n: "Хоёр дахь эх үүсвэр (нийлүүлэгч Б)", bool: true, v: false },
      { k: "sB", n: "Б-ийн эзлэх хувь", u: "%", min: 5, max: 60, step: 5, v: 25 },
      { k: "surge", n: "Б-тэй уян хатан гэрээ (нэмэлт хүчин чадал)", bool: true, v: false },
      { k: "ramp", n: "Б нэмэгдүүлэх хугацаа", u: "хоног", min: 2, max: 30, step: 1, v: 10 },
      { k: "alt", n: "Өөр маршрут (Гашуунсухайт)", bool: true, v: false },
      { k: "altD", n: "Өөр маршрут идэвхжүүлэх", u: "хоног", min: 1, max: 20, step: 1, v: 5 },
      { k: "mrg", n: "Алдсан борлуулалтын ашиг", u: "$/нэгж", min: 10, max: 200, step: 5, v: 60 },
      { k: "runs", n: "Монте-Карлогийн давталт", min: 100, max: 2000, step: 100, v: 500 },
      { k: "rep", n: "Тоглуулах сценари", opts: [["p50", "Медиан (P50)"], ["p95", "Хүнд (P95)"], ["max", "Хамгийн муу"]], v: "p95" },
      { k: "spd", n: "Тоглуулах хурд", u: "хоног/с", min: 2, max: 40, step: 2, v: 12 },
      { k: "cv", n: "График", opts: [["hist", "Алдагдлын гистограм"], ["exc", "Давах магадлал P(L > x)"], ["play", "Тоглуулж буй сценари"], ["tts", "TTS ба TTR"], ["cb", "Өртөг–үр дүн"]], v: "hist" },
    ],
    actions: [{ k: "mc", n: "Монте-Карло (500 удаа)", pri: true, icon: "play" }, { k: "fast", n: "Шууд тооцох", icon: "zap" }, { k: "tts", n: "TTR / TTS тооцох", icon: "timer" }, { k: "play", n: "Сценарийг тоглуулах", icon: "eye" }, { k: "seed", n: "Шинэ seed", icon: "shuffle" }],
    chart: { x: "Алдагдсан борлуулалт, эрэлтийн %", y: "Алдагдалтай удаа", type: "line", series: [{ n: "Туранхай суурь", c: "#94a3b8" }, { n: "Арга хэмжээтэй", c: "#2563eb" }] },
    cols: ["Сценари", "Арга хэмжээ", "Алдагдал дундаж, %", "P95, %", "CVaR95, %", "Алдсан ашиг, мян $", "Арга хэмжээний өртөг, мян $", "Цэвэр үр ашиг, мян $"],
    view: { pos: [0, 13.4, 10.4], target: [0, 0.3, -0.2] },
    reset() { seed = newSeed(); invalidate(); X.result(null); },
    onParam(k) {
      if (k === "cv") { setChart(); return; } if (k === "spd") return;
      if (k === "rep") { if (mc && mc.done) { pickRep(); paintNodes(0); setChart(); } return; }
      if (["ssR", "ssF", "dual", "sB", "surge", "ramp", "alt", "altD"].includes(k)) X.step(3);
      invalidate();
    },
    onAction(k) {
      if (k === "mc") { if (run) return; mcStart(); }
      else if (k === "fast") { mcStart(); mcStep(RMAX); }
      else if (k === "tts") { ttsT = calcTTS(); X.step(2); X.setParam("cv", "tts"); setChart(); dirty = true; const bad = ttsT.filter((r) => !r.unused && r.tts < r.ttr);
        X.result(`<b>TTR / TTS (зангилаа 30-р өдөр бүрэн зогсвол):</b> ${ttsT.map((r) => `${esc(r.name)} — TTR ${r.ttr} хоног, TTS ${ttsS(r)}`).join("; ")}. ${bad.length ? `<b>Эмзэг (TTS &lt; TTR): ${bad.map((r) => esc(r.name)).join(", ")}</b> — нөөц нэмэх, эх үүсвэр, маршрутыг төрөлжүүлэх шаардлагатай.` : "Бүх зангилаа TTS ≥ TTR — сүлжээ ердийн тасалдлыг тэсвэрлэнэ."}`); }
      else if (k === "play") { if (!mc || !mc.done) { X.note("Эхлээд Монте-Карло ажиллуулна уу", true); return; } if (!REC.ok) pickRep(); play = !play; if (play && pd >= H - 1) pd = 0; X.act("play", { n: play ? "Түр зогсоох" : "Сценарийг тоглуулах", on: play, icon: play ? "pause" : "eye" }); if (play) { X.setParam("cv", "play"); setChart(); } }
      else if (k === "seed") { seed = newSeed(); invalidate(); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (run && mc) { mcStep(16); dirty = true; } // ~16 удаа/кадр — гистограм аажмаар тогтворжихыг харуулна
      if (play) { pd += dt * +P.spd; if (pd >= H - 1) { pd = H - 1; play = false; X.act("play", { n: "Сценарийг тоглуулах", on: false, icon: "eye" }); } paintNodes(pd); dirty = true; }
      moveParticles(dt, pd);
      if (dirty && g8(dt)) drawBoard();
    },
    read() {
      const e = econ(), r = [["Сценари", `${(SCN[P.sc] || SCN.bor).sh}, p = ${+P.pe} %`]];
      if (mc) r.push(["Давталт", `${mc.i} / ${mc.n}`]);
      if (e) { const p = (v) => nf(v / e.dpr * 100, 2); r.push(["Алдагдал дундаж (суурь → арга)", `${p(e.b.m)} → ${p(e.a.m)}`, "%"], ["P95 алдагдал", `${p(e.b.p95)} → ${p(e.a.p95)}`, "%"], ["CVaR95", p(e.a.cvar), "%"], ["Арга хэмжээний өртөг", usd(e.mitC)], ["Цэвэр үр ашиг", usd(e.net)]); }
      if (REC.ok && (play || pd > 0)) { const t = clamp(pd | 0, 0, H - 1); r.push(["Хоног", String(t)], ["Түүхий эд / бэлэн", `${grp(REC.raw[t])} / ${grp(REC.fg[t])}`]); }
      if (ttsT) { const b = ttsT.filter((q) => !q.unused && q.tts < q.ttr); r.push(["Эмзэг зангилаа", b.length ? b.map((q) => q.name).join(", ") : "алга"]); }
      return r;
    },
    busy: () => run || play,
    snap: () => ({ seed, mc: !!(mc && mc.done), tts: !!ttsT, pd }),
    // хамтрагч/дахин ачаалал: seed ба параметрээс Монте-Карлог тодорхойлогдмолоор дахин тооцно (мөр, дүгнэлтийг lab.js сэргээнэ)
    load(s) {
      if (!s) return; seed = (+s.seed >>> 0) || seed; invalidate();
      if (s.mc) { mcStart(); mcStep(RMAX); } if (s.tts) ttsT = calcTTS(); pd = REC.ok ? clamp(fin(+s.pd), 0, H - 1) : 0; paintNodes(pd); dirty = true; setChart();
    },
    dispose() { run = false; play = false; },
  };
  nominal(); paintNodes(0);
  return I;
};

L.sim("scm", (X, mode, sub) => (M[mode] || M.route)(X, sub));
})();
