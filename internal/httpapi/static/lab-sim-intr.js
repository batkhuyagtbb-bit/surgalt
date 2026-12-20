/* surgalt.mn — лабораторийн хөдөлгүүр «intr»: интерьер дизайн (ангилал «Интерьер дизайн»), 10 горим.
   space    — давхарын зураг → 3D: гадна/дотор хана, хаалга-цонхны нээлх, ISO 9836 талбай (GFA, NFA), хананы цэвэр талбай,
              цонх/шалны харьцаа, таазны өндөр, хаалганы цэвэр өргөн; хананаас зайн талбар (EDT) ба орцноос өрөө бүрт хүрэх
              хамгийн өргөн зам (maximin Дейкстра) — нарийн хоолойг илрүүлэх
   palette  — өнгө, материал: sRGB → LRV (CIE Y), EN 12464-1 ойлтын муж, BS 8300 / ISO 21542 LRV тодосгогч (≥ 30), харагдацыг
              туяагаар түүвэрлэж 60-30-10 эзлэх хувь, дундаж ойлт → олон ойлтын өсгөлт 1/(1−ρ̄), гэрлийн CCT-ийн нөлөө (ΔE*ab, Bradford)
   furn     — нээлттэй студи байрны тавилга: ажлын гурвалжин (NKBA), гарц, ажлын гарц, сандал татах зай, ярианы бүс, ТВ-ийн харах
              өнцөг (SMPTE 30° / THX 40°), давтамжаар жигнэсэн A* хүслийн зам → гурвалжныг огтлох урт, өдрийн явах зай, давхцал
   light    — давхаргат гэрэлтүүлэг (ерөнхий/ажлын/өргөлт): I(γ) = I₀cosⁿγ цэгийн тооцоо + олон ойлтын бүрэлдэхүүн; EN 12464-1:2021
              ажлын/ойр орчны/арын бүс, хана ба таазны гэрэлтүүлэг, цилиндр гэрэлтүүлэг Ē_z, UGR (CIE 117, Гутын байрлалын индекс),
              Круйтхофын тав тухын муж, өргөлтийн харьцаа, чадлын нягт W/м²
   render   — архитектурын визуалчлал: CPU дээрх прогрессив зам мөшгөгч — PBR (metal/rough, Шликийн Френель, албедогийн хүрээ),
              47.9° өргөрөгийн нар (цаг, улирал) ба тэнгэр, таазны гэрэл, EV100 экспозиц, тон зураглал (шугаман, Рейнхард, ACES),
              цагаан тэнцвэр, фокусын урт, босоо шугамын нийлэлт ба shift засвар, шуугиан ∝ 1/√N
   finish   — дотор заслын материал: EN 13501-1 галын анги (s, d), ISO 16000 VOC ялгаралт → өрөөний массын тэнцвэр C(t),
              EN 685 / EN 13329 элэгдэл, ISO 15686-5 амьдралын мөчлөгийн өртөг (NPV), шаардлага хангах хамгийн хямд хослол
   ergo     — хүртээмжтэй ариун цэврийн өрөө: тэргэнцрийн эргэлтийн тойрог (EDT-ээр багтах хамгийн том тойрог), шилжих зай,
              хүрэх зай (суугаа мөрний өндөр, гарын урт, хүрэх байрлал), хөлийн зай, хаалганы цэвэр өргөн, толины өндөр (ISO 21542)
   vr       — VR дизайны хяналт: нүдний өндөр ба ертөнцийн масштабын алдаа, хөдлөх арга (teleport, жигд, өрөөний хэмжээст),
              vection ба виньетка → тав тухгүй байдлын индекс, материал шууд солих: текстурын санах ой (mip ×4/3, шахалт), кадрын гацалт
   acoustic — нээлттэй оффис ISO 3382-3: ярианы спектр, Маекавагийн хаалт, таазны ойлт, сарнисан талбар, D2,S, L_p,A,S,4m,
              STI (IEC 60268-16, 7 октав × 14 модуляц), r_D ба r_P, арын шуугиан (NC муруй) ба маскинг
   tour     — 360° виртуал аялал: туяа мөшгөж equirectangular панорам үүсгэх, гномон (rectilinear) харагдац, hotspot (yaw, pitch),
              px/°, нодаль цэгийн шилжилтийн параллакс, аяллын граф (BFS, диаметр, холбогдоогүй цэг)
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм; өрөөг масштабтай диорамаар (бүлгийн scale) харуулж, тооцоог м, лк, дБ, мс-ээр.
   Кадр бүрд геометр, материал үүсгэхгүй; канвасыг өөрчлөгдсөн үед ≤ 10 Гц; санамсаргүй тоо — seed-тэй mulberry32 (snap/load-д хадгална). */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180, R2D = 180 / Math.PI;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const num = (v, d, a, b) => clamp(fin(+v, d), a, b);
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : a >= 1 ? 2 : 3)); };
const grp = (v) => Number.isFinite(v) ? String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, " ") : "—";
const own = (o, k) => typeof k === "string" && Object.prototype.hasOwnProperty.call(o, k);
const oneOf = (v, list, d) => list.includes(v) ? v : d;
const pick = (o, k, d) => o[own(o, k) ? k : d];
// seed-тэй санамсаргүй тоо (mulberry32); f.g() — стандарт хэвийн тархалт
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  return f;
}
const newSeed = () => ((Math.random() * 2 ** 31) >>> 0) || 1;
const isLow = () => innerWidth < 760 || (navigator.deviceMemory || 8) < 4;
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
// чөлөөлөх жагсаалт: B(x) — dispose()-д чөлөөлөгдөх материал/текстур/геометр
function bag() { const a = []; const f = (x) => (a.push(x), x); f.free = () => { for (const x of a) try { x?.dispose?.(); } catch {} a.length = 0; }; return f; }
// шугаман регресс y = k·x + b
function lsq(xs, ys) {
  const n = xs.length; if (n < 2) return null; let sx = 0, sy = 0, sxx = 0, sxy = 0;
  for (let i = 0; i < n; i++) { sx += xs[i]; sy += ys[i]; sxx += xs[i] * xs[i]; sxy += xs[i] * ys[i]; }
  const d = n * sxx - sx * sx; if (Math.abs(d) < 1e-12) return null; const k = (n * sxy - sx * sy) / d; return { k, b: (sy - k * sx) / n };
}

/* ---------- өнгө: sRGB ↔ шугаман, LRV, CIELAB, CCT, Bradford ---------- */
const hex2rgb = (h) => { const n = parseInt(String(h).slice(1, 7), 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const rgbHex = (r, g, b) => "#" + [r, g, b].map((v) => clamp(Math.round(fin(v)), 0, 255).toString(16).padStart(2, "0")).join("");
const s2l = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
const l2s = (v) => 255 * (v <= 0.0031308 ? 12.92 * Math.max(v, 0) : 1.055 * Math.pow(v, 1 / 2.4) - 0.055);
const lin = (hex) => hex2rgb(hex).map(s2l);
const Yof = (l) => 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2];
const lrv = (hex) => 100 * Yof(lin(hex));
const xyz = (l) => [0.4124 * l[0] + 0.3576 * l[1] + 0.1805 * l[2], 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2], 0.0193 * l[0] + 0.1192 * l[1] + 0.9505 * l[2]];
const D65 = [0.95047, 1, 1.08883];
function labOf(X3, wp = D65) { const f = (t) => t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116; const fx = f(X3[0] / wp[0]), fy = f(X3[1] / wp[1]), fz = f(X3[2] / wp[2]); return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)]; }
const dE = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
// CCT (K) → шугаман RGB (Хелландын ойролцоолол, G = 1)
function cctRGB(K) {
  const t = clamp(fin(K, 6500), 1000, 40000) / 100;
  const r = t <= 66 ? 255 : 329.698727446 * Math.pow(t - 60, -0.1332047592), g = t <= 66 ? 99.4708025861 * Math.log(t) - 161.1195681661 : 288.1221695283 * Math.pow(t - 60, -0.0755148492);
  const b = t >= 66 ? 255 : t <= 19 ? 0 : 138.5177312231 * Math.log(t - 10) - 305.0447927307;
  const l = [r, g, b].map((v) => s2l(clamp(v, 0, 255))); return l.map((v) => v / Math.max(l[1], 1e-6));
}
const cctHex = (K) => { const l = cctRGB(K), m = Math.max(...l); return rgbHex(...l.map((v) => l2s(v / m))); };
const MB = [[0.8951, 0.2664, -0.1614], [-0.7502, 1.7135, 0.0367], [0.0389, -0.0685, 1.0296]], MBi = [[0.9869929, -0.1470543, 0.1599627], [0.4323053, 0.5183603, 0.0492912], [-0.0085287, 0.0400428, 0.9684867]];
const mv = (M3, v) => M3.map((r) => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]);
// Bradford-ийн өнгөний дасан зохицол: ws цэгээс wd цагаан руу
function bradford(X3, ws, wd) { const a = mv(MB, X3), s = mv(MB, ws), d = mv(MB, wd); return mv(MBi, a.map((v, i) => v * d[i] / (s[i] || 1e-9))); }

/* ---------- 2D канвас ---------- */
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { s = String(s); c.font = o.f || F(20); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; if (o.mw) { const m = c.measureText(s).width; if (m > o.mw) c.font = (o.f || F(20)).replace(/(\d+)px/, (_, p) => Math.max(14, Math.floor(p * o.mw / m)) + "px"); } c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
// мини график: ser [{pts, c, lw, dot}], xr/yr — муж; o.hl [{y,c}], o.vl [{x,c}], o.band [[x, ylo, yhi],…] — будсан муж
function mini(c, x0, y0, w, h, ser, xr, yr, o = {}) {
  c.fillStyle = o.bg || "#0f172a"; c.fillRect(x0, y0, w, h); c.strokeStyle = "#334155"; c.lineWidth = 1;
  for (let i = 1; i < 4; i++) { const yy = y0 + h * i / 4; c.beginPath(); c.moveTo(x0, yy); c.lineTo(x0 + w, yy); c.stroke(); }
  const PX = (v) => clamp(x0 + (v - xr[0]) / ((xr[1] - xr[0]) || 1) * w, x0, x0 + w), PY = (v) => clamp(y0 + h - (v - yr[0]) / ((yr[1] - yr[0]) || 1) * h, y0, y0 + h);
  if (o.band?.length) { c.fillStyle = o.bandC || "rgba(34,197,94,0.22)"; c.beginPath(); o.band.forEach((p, i) => (i ? c.lineTo(PX(p[0]), PY(p[2])) : c.moveTo(PX(p[0]), PY(p[2])))); for (let i = o.band.length - 1; i >= 0; i--) c.lineTo(PX(o.band[i][0]), PY(o.band[i][1])); c.closePath(); c.fill(); }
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
// процедур шалны бүтэц: kind — "plank" | "tile" | "carpet" | "speck" | "dots", c1 — суурь, c2 — зураас
function floorCv(kind, c1, c2, o = {}) {
  const W = o.w || 512, [cv, c] = canvas(W, W), r = rng(o.seed || 11); c.fillStyle = c1; c.fillRect(0, 0, W, W);
  if (kind === "plank") { const ph = W / (o.n || 8); for (let j = 0; j < (o.n || 8); j++) { const off = r() * W; c.fillStyle = c2; c.globalAlpha = 0.08 + r() * 0.12; c.fillRect(0, j * ph, W, ph); c.globalAlpha = 0.55; c.fillStyle = c2; c.fillRect(0, j * ph, W, 2); c.fillRect(off % W, j * ph, 2, ph); c.fillRect((off + W / 2) % W, j * ph, 2, ph);
      c.globalAlpha = 0.18; c.strokeStyle = c2; c.lineWidth = 1; for (let k = 0; k < 4; k++) { const y = j * ph + r() * ph; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(W * 0.3, y + 4, W * 0.6, y - 4, W, y + r() * 3); c.stroke(); } } }
  else if (kind === "tile") { const n = o.n || 4, s = W / n; c.strokeStyle = c2; c.lineWidth = o.gw || 4; c.globalAlpha = 0.9; for (let i = 0; i <= n; i++) { c.beginPath(); c.moveTo(i * s, 0); c.lineTo(i * s, W); c.stroke(); c.beginPath(); c.moveTo(0, i * s); c.lineTo(W, i * s); c.stroke(); } }
  else if (kind === "carpet") { for (let i = 0; i < 9000; i++) { c.fillStyle = r() < 0.5 ? c2 : c1; c.globalAlpha = 0.25; c.fillRect(r() * W, r() * W, 2, 2); } const n = o.n || 2, s = W / n; c.globalAlpha = 0.4; c.strokeStyle = c2; c.lineWidth = 2; for (let i = 0; i <= n; i++) { c.beginPath(); c.moveTo(i * s, 0); c.lineTo(i * s, W); c.stroke(); c.beginPath(); c.moveTo(0, i * s); c.lineTo(W, i * s); c.stroke(); } }
  else if (kind === "speck") { for (let i = 0; i < 2500; i++) { c.fillStyle = c2; c.globalAlpha = 0.15 + r() * 0.3; c.fillRect(r() * W, r() * W, 1 + r() * 3, 1 + r() * 2); } }
  else if (kind === "dots") { c.fillStyle = c2; c.globalAlpha = 0.55; const s = W / 12; for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) { c.beginPath(); c.arc((i + 0.5) * s, (j + 0.5) * s, s * 0.22, 0, TAU); c.fill(); } }
  c.globalAlpha = 1; return cv;
}

/* ---------- 3D туслах ---------- */
const _m4 = T ? new T.Matrix4() : null, _v = T ? new T.Vector3() : null, _v2 = T ? new T.Vector3() : null, _q = T ? new T.Quaternion() : null, _s = T ? new T.Vector3() : null, _e = T ? new T.Euler() : null;
const mtl = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0 });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; if (o.vc) m.vertexColors = true; return m;
};
const basic = (X, hex, o = {}) => new T.MeshBasicMaterial({ color: X.col(hex), transparent: o.op != null, opacity: o.op ?? 1, depthWrite: o.op == null, side: o.side ? T.DoubleSide : T.FrontSide, toneMapped: false, blending: o.add ? T.AdditiveBlending : T.NormalBlending });
function imesh(X, geo, mt, n, parent) { const m = new T.InstancedMesh(geo, mt, n); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; (parent || X.g).add(m); return m; }
function put(im, i, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) { _e.set(rx, ry, rz); _q.setFromEuler(_e); _m4.compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz)); im.setMatrixAt(i, _m4); }
function hide(im, i) { _m4.makeScale(0, 0, 0); im.setMatrixAt(i, _m4); }
const boxG = (w, h, d, x = 0, y = 0, z = 0) => { const g = new T.BoxGeometry(w, h, d); g.translate(x, y + h / 2, z); return g; };
const cylG = (r, h, x = 0, y = 0, z = 0, seg = 14, r2) => { const g = new T.CylinderGeometry(r, r2 ?? r, h, seg); g.translate(x, y + h / 2, z); return g; };
// хэд хэдэн геометрийг нэг болгоно (нэг draw call)
function mergeG(gs) {
  gs = gs.filter(Boolean); let nv = 0, ni = 0; for (const g of gs) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), idx = new Uint32Array(ni); let ov = 0, oi = 0;
  for (const g of gs) {
    const n = g.attributes.position.count; pos.set(g.attributes.position.array, ov * 3); if (g.attributes.normal) nor.set(g.attributes.normal.array, ov * 3); if (g.attributes.uv) uv.set(g.attributes.uv.array, ov * 2);
    if (g.index) { const a = g.index.array; for (let k = 0; k < a.length; k++) idx[oi + k] = a[k] + ov; oi += a.length; } else { for (let k = 0; k < n; k++) idx[oi + k] = ov + k; oi += n; }
    ov += n; g.dispose();
  }
  const m = new T.BufferGeometry(); m.setAttribute("position", new T.BufferAttribute(pos, 3)); m.setAttribute("normal", new T.BufferAttribute(nor, 3)); m.setAttribute("uv", new T.BufferAttribute(uv, 2)); m.setIndex(new T.BufferAttribute(idx, 1)); m.computeBoundingSphere(); return m;
}
// бүлгийн бүх хүүхдийг салгаж геометрийг чөлөөлнө (материалыг bag чөлөөлнө)
function clearG(g) { while (g.children.length) { const o = g.children[g.children.length - 1]; clearG(o); g.remove(o); o.geometry?.dispose(); } }
// урьдчилан хуваарилсан буфертэй шугам: set([[x,y,z],…])
function pline(X, n, hex, o = {}) {
  const g = new T.BufferGeometry(), a = new Float32Array(n * 3); g.setAttribute("position", new T.BufferAttribute(a, 3)); g.setDrawRange(0, 0);
  const ln = new (o.seg ? T.LineSegments : T.Line)(g, new T.LineBasicMaterial({ color: X.col(hex), transparent: o.op != null, opacity: o.op ?? 1, toneMapped: false, depthTest: o.dt ?? true }));
  ln.frustumCulled = false; ln.renderOrder = 3; (o.parent || X.g).add(ln);
  return { ln, a, n, set(pts) { const m = Math.min(n, pts.length); for (let i = 0; i < m; i++) { a[i * 3] = pts[i][0]; a[i * 3 + 1] = pts[i][1]; a[i * 3 + 2] = pts[i][2]; } g.attributes.position.needsUpdate = true; g.setDrawRange(0, m); }, color(h) { ln.material.color.copy(X.col(h)); }, dispose() { g.dispose(); ln.material.dispose(); } };
}
// хөлтэй дэлгэц (X.screen): {g, scr}
function stand(X, w, h, y0, o = {}) {
  const g = new T.Group(), scr = X.screen(w, h, { px: o.px || 768, bg: o.bg || "#0b1220" });
  const back = X.rbox(w + 0.16, h + 0.16, 0.08, 0.03, "#1f2937", { r: 0.5 }); back.position.set(0, y0 - 0.08, -0.05); g.add(back);
  scr.mesh.position.set(0, y0 + h / 2, 0); g.add(scr.mesh);
  if (y0 > 0.05) { const leg = X.cyl(0.05, 0.06, y0, "#475569", { m: 0.5 }); leg.position.z = -0.06; g.add(leg); const ft = X.box(Math.min(1.2, w * 0.5), 0.04, 0.5, "#334155"); ft.position.z = -0.06; g.add(ft); }
  return { g, scr };
}
// план (x, y м) → дэлхий: x = x, z = −y. Хананы хэсгүүд: [u0,u1] нээлхийг тойруулж хавтгай/хайрцаг хэсгүүдээр
function wallParts(Lw, H, ops, mk) {
  const ps = (ops || []).map((o) => [clamp(o.u0, 0, Lw), clamp(o.u1, 0, Lw), clamp(o.y0, 0, H), clamp(o.y1, 0, H)]).filter((p) => p[1] > p[0]).sort((p, q) => p[0] - q[0]);
  const out = [], pc = (u0, u1, y0, y1) => { if (u1 - u0 > 1e-4 && y1 - y0 > 1e-4) out.push(mk(u0, u1, y0, y1)); };
  let u = 0; for (const [u0, u1, y0, y1] of ps) { pc(u, Math.max(u, u0), 0, H); pc(Math.max(u, u0), u1, 0, y0); pc(Math.max(u, u0), u1, y1, H); u = Math.max(u, u1); }
  pc(u, Lw, 0, H); return out;
}
// зузаантай хана (a → b төв шугам, план координат): ops [{u0,u1,y0,y1}] — a-аас хэмжсэн нээлх → геометрүүд
function wallG(a, b, t, H, ops) {
  const Lw = Math.hypot(b[0] - a[0], b[1] - a[1]), ang = Math.atan2(b[1] - a[1], b[0] - a[0]); if (Lw < 1e-6) return [];
  return wallParts(Lw, H, ops, (u0, u1, y0, y1) => { const g = new T.BoxGeometry(u1 - u0, y1 - y0, t); g.translate((u0 + u1) / 2, (y0 + y1) / 2, 0); g.rotateY(ang); g.translate(a[0], 0, -a[1]); return g; });
}
// хүүхэлдэйн байшингийн өрөө: дотогшоо харсан нэг талт хана (гаднаас харахад алга болно), шал, тааз (доош харсан).
// ops = {n|s|w|e: [{u0,u1,y0,y1}]} — u нь план x (n, s) эсвэл план y (w, e) координат. m = {wall, floor, ceil, n?, s?, w?, e?}
function roomShell(W, D, H, ops = {}, m = {}) {
  const g = new T.Group(), M = {}, len = { n: W, s: W, w: D, e: D }, tf = { n: [0, 0, -D], s: [Math.PI, W, 0], w: [Math.PI / 2, 0, 0], e: [-Math.PI / 2, W, -D] };
  for (const k of ["n", "s", "w", "e"]) {
    const Lw = len[k], fl = k === "s" || k === "e", o = (ops[k] || []).map((q) => fl ? { u0: Lw - q.u1, u1: Lw - q.u0, y0: q.y0, y1: q.y1 } : q);
    const geo = mergeG(wallParts(Lw, H, o, (u0, u1, y0, y1) => { const p = new T.PlaneGeometry(u1 - u0, y1 - y0); p.translate((u0 + u1) / 2, (y0 + y1) / 2, 0); return p; }));
    const [ry, tx, tz] = tf[k]; geo.rotateY(ry); geo.translate(tx, 0, tz);
    M[k] = new T.Mesh(geo, m[k] || m.wall); M[k].userData.grp = "wall"; g.add(M[k]);
  }
  const fg = new T.PlaneGeometry(W, D); fg.rotateX(-Math.PI / 2); fg.translate(W / 2, 0, -D / 2); M.floor = new T.Mesh(fg, m.floor || m.wall); M.floor.userData.grp = "floor"; g.add(M.floor);
  const cg = new T.PlaneGeometry(W, D); cg.rotateX(Math.PI / 2); cg.translate(W / 2, H, -D / 2); M.ceil = new T.Mesh(cg, m.ceil || m.wall); M.ceil.userData.grp = "ceil"; g.add(M.ceil);
  return { g, M };
}
// тавилгын геометр (м, суурь y = 0, төв x/z, урд тал +z): kind, w, d, h
function fgeo(k, w, d, h) {
  const G = [], Bx = (bw, bh, bd, x, y, z) => G.push(boxG(bw, bh, bd, x, y, z)), Cy = (r, ch, x, y, z, r2) => G.push(cylG(r, ch, x, y, z, 14, r2));
  const legs = (lw, ld, lh, s = 0.05) => { for (const sx of [-1, 1]) for (const sz of [-1, 1]) Bx(s, lh, s, sx * (lw / 2 - s), 0, sz * (ld / 2 - s)); };
  switch (k) {
    case "sofa": Bx(w, 0.42, d, 0, 0, 0); Bx(w, 0.42, 0.2, 0, 0.42, -d / 2 + 0.1); Bx(0.18, 0.2, d, -w / 2 + 0.09, 0.42, 0); Bx(0.18, 0.2, d, w / 2 - 0.09, 0.42, 0); break;
    case "chair": Bx(w, 0.05, d, 0, 0.42, 0); Bx(w, 0.45, 0.05, 0, 0.47, -d / 2 + 0.025); legs(w, d, 0.42, 0.04); break;
    case "table": Bx(w, 0.04, d, 0, (h || 0.75) - 0.04, 0); legs(w, d, (h || 0.75) - 0.04, 0.06); break;
    case "desk": Bx(w, 0.03, d, 0, (h || 0.75) - 0.03, 0); Bx(0.04, (h || 0.75) - 0.03, d * 0.9, -w / 2 + 0.03, 0, 0); Bx(0.04, (h || 0.75) - 0.03, d * 0.9, w / 2 - 0.03, 0, 0); Bx(w - 0.1, 0.35, 0.02, 0, 0.35, -d / 2 + 0.06); break;
    case "bed": Bx(w, 0.3, d, 0, 0, 0); Bx(w - 0.06, 0.2, d - 0.12, 0, 0.3, 0.04); Bx(w, 0.9, 0.08, 0, 0, -d / 2 + 0.04); break;
    case "counter": Bx(w, (h || 0.9) - 0.04, d - 0.05, 0, 0, -0.025); Bx(w, 0.04, d, 0, (h || 0.9) - 0.04, 0); Bx(w, 0.1, d - 0.12, 0, 0, -0.08); break;
    case "tv": Bx(w * 0.9, 0.45, d, 0, 0, 0); Bx(w, w * 9 / 16, 0.04, 0, 0.75, 0); Bx(0.08, 0.3, 0.06, 0, 0.45, -0.02); break;
    case "wc": Bx(0.38, 0.4, 0.52, 0, 0, 0.09); Bx(0.4, 0.04, 0.45, 0, 0.4, 0.1); Bx(0.38, 0.38, 0.17, 0, 0.42, -0.26); break;
    case "basin": Bx(w, 0.16, d, 0, (h || 0.8) - 0.16, 0); Cy(0.03, 0.15, 0, h || 0.8, -d / 2 + 0.08); break;
    case "rug": Bx(w, 0.012, d, 0, 0, 0); break;
    case "plant": Cy(0.16, 0.32, 0, 0, 0, 0.12); G.push(new T.IcosahedronGeometry(0.3, 1).translate(0, 0.7, 0)); break;
    case "shelf": Bx(0.03, h, d, -w / 2 + 0.015, 0, 0); Bx(0.03, h, d, w / 2 - 0.015, 0, 0); for (let i = 0; i < 5; i++) Bx(w, 0.03, d, 0, i * (h - 0.03) / 4, 0); break;
    case "person": Cy(0.07, h * 0.47, -0.09, 0, 0); Cy(0.07, h * 0.47, 0.09, 0, 0); Bx(0.38, h * 0.32, 0.22, 0, h * 0.47, 0); Cy(0.05, h * 0.3, -0.24, h * 0.5, 0); Cy(0.05, h * 0.3, 0.24, h * 0.5, 0); G.push(new T.SphereGeometry(0.11, 12, 8).translate(0, h * 0.9, 0)); break;
    case "seated": Bx(0.36, 0.14, 0.42, 0, 0.48, 0.05); Bx(0.36, (h || 0.55) * 0.95, 0.22, 0, 0.55, -0.12); G.push(new T.SphereGeometry(0.105, 12, 8).translate(0, 0.55 + (h || 0.55) * 0.95 + 0.11, -0.12)); Cy(0.055, 0.42, -0.1, 0.06, 0.32); Cy(0.055, 0.42, 0.1, 0.06, 0.32); break;
    case "wchair": for (const sx of [-1, 1]) { G.push(new T.TorusGeometry(0.29, 0.022, 6, 24).rotateY(Math.PI / 2).translate(sx * 0.31, 0.31, -0.08)); Cy(0.07, 0.03, sx * 0.22, 0, 0.3); } Bx(0.46, 0.05, 0.44, 0, 0.45, 0); Bx(0.46, 0.42, 0.04, 0, 0.5, -0.24); Bx(0.36, 0.03, 0.16, 0, 0.1, 0.38); break;
    default: Bx(w, h || 0.8, d, 0, 0, 0);
  }
  return mergeG(G);
}

/* ---------- торын туслах: зайн талбар, хоёртын овоо, хамгийн өргөн зам, A* ---------- */
// хананаас зайн талбар (8 хөршийн 2 дамжлагат chamfer 1 / √2): occ[i] = 1 — саад → нүдээр
function edt(occ, nx, ny) {
  const d = new Float32Array(nx * ny), S2 = Math.SQRT2; for (let i = 0; i < d.length; i++) d[i] = occ[i] ? 0 : 1e9;
  for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { const i = y * nx + x; let v = d[i]; if (!v) continue;
    if (x > 0) v = Math.min(v, d[i - 1] + 1); if (y > 0) { v = Math.min(v, d[i - nx] + 1); if (x > 0) v = Math.min(v, d[i - nx - 1] + S2); if (x < nx - 1) v = Math.min(v, d[i - nx + 1] + S2); } d[i] = v; }
  for (let y = ny - 1; y >= 0; y--) for (let x = nx - 1; x >= 0; x--) { const i = y * nx + x; let v = d[i]; if (!v) continue;
    if (x < nx - 1) v = Math.min(v, d[i + 1] + 1); if (y < ny - 1) { v = Math.min(v, d[i + nx] + 1); if (x < nx - 1) v = Math.min(v, d[i + nx + 1] + S2); if (x > 0) v = Math.min(v, d[i + nx - 1] + S2); } d[i] = v; }
  return d;
}
// хоёртын овоо (min): push(i, key), pop() → i
function heap(cap) {
  const k = new Float64Array(cap + 1), id = new Int32Array(cap + 1); let sz = 0;
  return { get size() { return sz; }, clear() { sz = 0; },
    push(i, key) { if (sz >= cap) return; let j = ++sz; while (j > 1 && k[j >> 1] > key) { k[j] = k[j >> 1]; id[j] = id[j >> 1]; j >>= 1; } k[j] = key; id[j] = i; },
    pop() { const r = id[1], lk = k[sz], li = id[sz--]; let j = 1; for (;;) { let c = j * 2; if (c > sz) break; if (c < sz && k[c + 1] < k[c]) c++; if (k[c] >= lk) break; k[j] = k[c]; id[j] = id[c]; j = c; } k[j] = lk; id[j] = li; return r; } };
}
const NB8 = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]];
// хамгийн өргөн зам (maximin): s-ээс i хүртэлх замын хамгийн бага чөлөө (clr) хамгийн их байх замыг олно
function widest(clr, nx, ny, s) {
  const n = nx * ny, best = new Float32Array(n).fill(-1), prev = new Int32Array(n).fill(-1), H = heap(n * 4); best[s] = clr[s]; H.push(s, -clr[s]);
  while (H.size) { const i = H.pop(), b = best[i], x = i % nx, y = (i / nx) | 0;
    for (const [dx, dy] of NB8) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= nx || yy >= ny) continue; const j = yy * nx + xx; if (clr[j] <= 0) continue; const v = Math.min(b, clr[j]); if (v > best[j]) { best[j] = v; prev[j] = i; H.push(j, -v); } } }
  return { best, prev };
}
// A*: cost[i] — нүдэнд орох үнэ (Infinity — хаалттай) → нүдний индексийн зам (хоосон — хүрэхгүй)
function astar(cost, nx, ny, s, t, H) {
  const n = nx * ny, g = new Float32Array(n).fill(Infinity), prev = new Int32Array(n).fill(-1), done = new Uint8Array(n), tx = t % nx, ty = (t / nx) | 0;
  const hh = (i) => Math.hypot(i % nx - tx, ((i / nx) | 0) - ty); H.clear(); g[s] = 0; H.push(s, hh(s));
  while (H.size) { const i = H.pop(); if (done[i]) continue; done[i] = 1; if (i === t) break; const x = i % nx, y = (i / nx) | 0;
    for (const [dx, dy, w] of NB8) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= nx || yy >= ny) continue; const j = yy * nx + xx; if (!Number.isFinite(cost[j]) || done[j]) continue;
      if (dx && dy && (!Number.isFinite(cost[y * nx + xx]) || !Number.isFinite(cost[yy * nx + x]))) continue; const v = g[i] + w * cost[j]; if (v < g[j]) { g[j] = v; prev[j] = i; H.push(j, v + hh(j)); } } }
  if (!done[t]) return []; const p = []; for (let i = t; i >= 0; i = prev[i]) { p.push(i); if (i === s) break; } return p.reverse();
}
// хамгийн ойрын нээлттэй нүд (ok(i) үнэн) — тойргоор хайна
function nearestOk(nx, ny, x, y, ok, R = 30) { x = clamp(Math.round(x), 0, nx - 1); y = clamp(Math.round(y), 0, ny - 1); if (ok(y * nx + x)) return y * nx + x;
  for (let r = 1; r <= R; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= nx || yy >= ny) continue; const i = yy * nx + xx; if (ok(i)) return i; }
  return -1; }
const HEAT = ["#dc2626", "#f97316", "#facc15", "#84cc16", "#16a34a"];
function heatHex(t, stops = HEAT) { t = clamp(fin(t), 0, 1) * (stops.length - 1); const k = Math.min(stops.length - 2, Math.floor(t)), a = hex2rgb(stops[k]), b = hex2rgb(stops[k + 1]), f = t - k; return [lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f)]; }

const M = {};

/* ======================= space — давхарын зургаас 3D: хана, нээлх, талбай, чөлөөт зай ======================= */
M.space = (X) => {
  const P = X.p, B = bag(), CELL = 0.05, FR = 0.04, SILL = 0.85, TOL = 0.05;
  // [нэр, өнгө, хамгийн бага цэвэр талбай м² (сургалтын), амьдрах өрөө — цонх, таазны өндөр шаардана]
  const RT = { liv: ["Зочны өрөө", "#fde68a", 16, 1], bed1: ["Унтлагын 1", "#bfdbfe", 12, 1], bed2: ["Унтлагын 2", "#c7d2fe", 8, 1], kit: ["Гал тогоо", "#fecaca", 6, 1], bath: ["Ариун цэвэр", "#a5f3fc", 3.5, 0], hall: ["Коридор", "#e7e5e4", 0, 0] };
  const RK = Object.keys(RT);
  const root = new T.Group(), wallsG = new T.Group(); root.add(wallsG); X.g.add(root);
  const exM = B(mtl(X, "#f8fafc", { r: 0.9 })), inM = B(mtl(X, "#d6d3d1", { r: 0.9 })), glM = B(mtl(X, "#7dd3fc", { op: 0.45, r: 0.1 })), drM = B(mtl(X, "#b45309", { r: 0.55 }));
  const [fcv, fc] = canvas(1024, 1024), ftex = B(ctex(fcv)), flM = B(new T.MeshStandardMaterial({ map: ftex, roughness: 0.92 }));
  const [hcv, hc] = canvas(260, 260);
  const { g: sg, scr } = stand(X, 3.3, 3.2, 0.9, { px: 760 }); X.add(sg, 5.9, 0, -0.9, -0.42);
  let pl = null, ms = [], st = "idle", rise = 1, dirty = true, nx = 0, ny = 0, clr = null, info = {}, sc = [], sig = "";
  const g8 = gate(8), sigOf = () => ["W", "D", "H", "te", "tw", "c", "dw", "ww", "sp"].map((k) => +P[k]).join("|");

  function mkPlan() {
    const W = +P.W, D = +P.D, H = +P.H, te = +P.te, tw = +P.tw, c = +P.c, dw = +P.dw, ww = +P.ww, sp = +P.sp;
    const Wi = W - 2 * te, band = Math.max(3.6, D - 2 * te - c - 2 * tw), ds = band * 0.58;
    const yA = te + ds + tw / 2, yB = yA + c + tw, xs = te + sp * Wi;
    const bathW = clamp(Wi * 0.2, 1.6, 2.4), kitW = clamp(Wi * 0.3, 2.2, 3.4), xn1 = te + bathW + tw / 2, xn2 = xn1 + tw / 2 + kitW + tw / 2;
    const dh = Math.min(2.1, H - 0.15), wh = Math.min(1.5, H - SILL - 0.25);
    const R = { liv: [te, te, xs - tw / 2, yA - tw / 2], bed1: [xs + tw / 2, te, W - te, yA - tw / 2], hall: [te, yA + tw / 2, W - te, yB - tw / 2],
      bath: [te, yB + tw / 2, xn1 - tw / 2, D - te], kit: [xn1 + tw / 2, yB + tw / 2, xn2 - tw / 2, D - te], bed2: [xn2 + tw / 2, yB + tw / 2, W - te, D - te] };
    const mid = (k) => (R[k][0] + R[k][2]) / 2, win = (k) => clamp(ww * (R[k][2] - R[k][0]), 0.6, R[k][2] - R[k][0] - 0.4);
    const O = (u, w, y0, y1, ex) => Object.assign({ u0: u - w / 2, u1: u + w / 2, y0, y1, u, w }, ex);
    const Wn = (k) => O(mid(k), win(k), SILL, SILL + wh, { win: k }), Dr = (u, w, k, sd) => O(u, w, 0, dh, { door: k, sd });
    const hy = (R.hall[1] + R.hall[3]) / 2;
    const walls = [
      { a: [0, te / 2], b: [W, te / 2], t: te, ex: 1, ops: [Wn("liv"), Wn("bed1")] },
      { a: [0, D - te / 2], b: [W, D - te / 2], t: te, ex: 1, ops: [Wn("kit"), Wn("bed2")] },
      { a: [te / 2, te], b: [te / 2, D - te], t: te, ex: 1, ops: [Dr(hy - te, Math.max(dw, 0.9), "ent", 1)] },
      { a: [W - te / 2, te], b: [W - te / 2, D - te], t: te, ex: 1, ops: [] },
      { a: [te, yA], b: [W - te, yA], t: tw, ops: [Dr(xs - te - tw / 2 - 0.25 - dw / 2, dw, "liv", 1), Dr(xs - te + tw / 2 + 0.25 + dw / 2, dw, "bed1", 1)] },
      { a: [te, yB], b: [W - te, yB], t: tw, ops: [Dr(bathW / 2, Math.min(dw, bathW - 0.3), "bath", -1), Dr(xn1 + tw / 2 + kitW / 2 - te, dw, "kit", -1), Dr(xn2 + tw / 2 + 0.3 + dw / 2 - te, dw, "bed2", -1)] },
      { a: [xs, te], b: [xs, yA - tw / 2], t: tw, ops: [] }, { a: [xn1, yB + tw / 2], b: [xn1, D - te], t: tw, ops: [] }, { a: [xn2, yB + tw / 2], b: [xn2, D - te], t: tw, ops: [] },
    ];
    return { W, D, H, te, tw, c, dw, R, walls, dh, wh };
  }
  function build() {
    for (const m of ms) { m.parent?.remove(m); m.geometry.dispose(); } ms = [];
    pl = mkPlan(); sig = sigOf(); const { W, D, H } = pl, k = Math.min(10 / W, 6.2 / D);
    root.scale.setScalar(k); root.position.set(-1.7 - W * k / 2, 0, D * k / 2);
    const ge = [], gi = [], gg = [], gd = [];
    for (const w of pl.walls) {
      (w.ex ? ge : gi).push(...wallG(w.a, w.b, w.t, H, w.ops));
      const ang = Math.atan2(w.b[1] - w.a[1], w.b[0] - w.a[0]), xf = (g) => { g.rotateY(ang); g.translate(w.a[0], 0, -w.a[1]); return g; };
      for (const o of w.ops) {
        if (o.win) { const g = new T.BoxGeometry(o.w - 0.08, o.y1 - o.y0 - 0.08, 0.03); g.translate(o.u, (o.y0 + o.y1) / 2, 0); gg.push(xf(g)); }
        else { const lw = o.w - 2 * FR, g = new T.BoxGeometry(0.04, o.y1 - 0.02, lw); g.translate(o.u0 + FR + 0.02, (o.y1 - 0.02) / 2, o.sd * (w.t / 2 + lw / 2)); gd.push(xf(g)); }
      }
    }
    const add = (geos, m, par, tag) => { if (!geos.length) return null; const me = new T.Mesh(mergeG(geos), m); par.add(me); ms.push(me); if (tag) X.tag(me, tag); return me; };
    add(ge, exM, wallsG, `Гадна хана, зузаан ${nf(pl.te * 1000, 0)} мм`); add(gi, inM, wallsG, `Дотор хуваалт, зузаан ${nf(pl.tw * 1000, 0)} мм`);
    add(gg, glM, wallsG, `Цонх: тавцан ${SILL} м, өндөр ${nf(pl.wh, 2)} м`); add(gd, drM, wallsG, `Хаалганы хаалт ${nf(pl.dw * 1000, 0)} мм → цэвэр өргөн ≈ ${nf((pl.dw - 2 * FR) * 1000, 0)} мм`);
    const fg = new T.PlaneGeometry(W, D); fg.rotateX(-Math.PI / 2); fg.translate(W / 2, 0.004, -D / 2); add([fg], flM, root, "Шал: өрөөний ангилал, хананаас зайн зураг, хөдөлгөөний зам");
    wallsG.scale.y = Math.max(0.001, rise); analyse(); sc = schedule(); dirty = true;
    X.bars(sc.filter((r) => r.k !== "hall").map((r) => [RT[r.k][0], +r.A.toFixed(1), r.pass ? "#16a34a" : "#dc2626"]));
  }
  // торын растр: хана (хаалганы цэвэр нээлхийг хасна), зайн талбар, орцноос хамгийн өргөн зам
  function analyse() {
    const { W, D, R } = pl; nx = Math.ceil(W / CELL); ny = Math.ceil(D / CELL); const occ = new Uint8Array(nx * ny);
    for (const w of pl.walls) {
      const hz = Math.abs(w.b[1] - w.a[1]) < 1e-6, a0 = hz ? w.a[0] : w.a[1], a1 = hz ? w.b[0] : w.b[1], c0 = hz ? w.a[1] : w.a[0];
      const gaps = w.ops.filter((o) => o.door).map((o) => { const cw = o.w - 2 * FR; return [a0 + o.u - cw / 2, a0 + o.u + cw / 2]; });
      const j0 = Math.ceil((c0 - w.t / 2) / CELL - 0.5); let j1 = Math.floor((c0 + w.t / 2) / CELL - 0.5); if (j1 < j0) j1 = j0;
      for (let i = Math.max(0, Math.floor(a0 / CELL)); i < Math.min(hz ? nx : ny, Math.ceil(a1 / CELL)); i++) { const u = (i + 0.5) * CELL; if (gaps.some(([p, q]) => u > p && u < q)) continue;
        for (let j = j0; j <= j1; j++) { const x = hz ? i : j, y = hz ? j : i; if (x >= 0 && y >= 0 && x < nx && y < ny) occ[y * nx + x] = 1; } }
    }
    const d = edt(occ, nx, ny); clr = new Float32Array(nx * ny); for (let i = 0; i < clr.length; i++) clr[i] = occ[i] ? 0 : Math.max(0.01, d[i] - 0.5) * CELL;
    const bestIn = (x0, y0, x1, y1) => { let bi = -1, bv = -1; for (let y = Math.max(0, Math.floor(y0 / CELL)); y < Math.min(ny, Math.ceil(y1 / CELL)); y++) for (let x = Math.max(0, Math.floor(x0 / CELL)); x < Math.min(nx, Math.ceil(x1 / CELL)); x++) { const i = y * nx + x; if (clr[i] > bv) { bv = clr[i]; bi = i; } } return bi; };
    const h = R.hall, s = bestIn(h[0], h[1], h[0] + 1.0, h[3]), wd = s >= 0 ? widest(clr, nx, ny, s) : null; info = {};
    for (const kk of RK) {
      const r = R[kk], t = kk === "hall" ? bestIn(r[2] - 1.0, r[1], r[2], r[3]) : bestIn(r[0], r[1], r[2], r[3]);
      if (t < 0 || !wd || wd.best[t] <= 0) { info[kk] = { bn: 0, path: [], at: -1, rIn: t >= 0 ? clr[t] : 0 }; continue; }
      const path = []; let mn = Infinity, at = -1; for (let i = t, g = 0; i >= 0 && g < 40000; i = wd.prev[i], g++) { path.push(i); if (clr[i] < mn) { mn = clr[i]; at = i; } if (i === s) break; }
      info[kk] = { bn: 2 * wd.best[t] + CELL / 2, path, at, rIn: clr[t] };
    }
  }
  // өрөөний хуудас: цэвэр хэмжээ, талбай, хананы цэвэр талбай (нээлхийг хасаад), цонх/шал, нарийн гарц
  function schedule() {
    const { R, H } = pl, out = [];
    const opA = (r) => { let a = 0, wa = 0; for (const w of pl.walls) { const hz = Math.abs(w.b[1] - w.a[1]) < 1e-6; for (const o of w.ops) { const p = hz ? [w.a[0] + o.u, w.a[1]] : [w.a[0], w.a[1] + o.u];
      const dx = Math.max(r[0] - p[0], 0, p[0] - r[2]), dy = Math.max(r[1] - p[1], 0, p[1] - r[3]); if (Math.hypot(dx, dy) <= w.t / 2 + 0.03) { const A = o.w * (o.y1 - o.y0); a += A; if (o.win) wa += A; } } } return [a, wa]; };
    for (const kk of RK) {
      const r = R[kk], w = r[2] - r[0], d = r[3] - r[1], A = w * d, [oa, wa] = opA(r), [, , amin, hab] = RT[kk], I = info[kk] || { bn: 0, rIn: 0 };
      const ok = { A: A >= amin, wfr: !hab || wa / A >= 1 / 8, bn: I.bn >= (kk === "hall" ? 1.2 : 0.8) - TOL, H: !hab || H >= 2.5 };
      out.push({ k: kk, w, d, A, wall: 2 * (w + d) * H - oa, wfr: wa / A, bn: I.bn, dia: 2 * I.rIn, V: A * H, ok, pass: ok.A && ok.wfr && ok.bn && ok.H });
    }
    return out;
  }
  const tot = () => { const nfa = sc.reduce((s, r) => s + r.A, 0); return { gfa: pl.W * pl.D, nfa, wall: sc.reduce((s, r) => s + r.wall, 0), V: sc.reduce((s, r) => s + r.V, 0), bn: Math.min(...sc.filter((r) => r.k !== "hall").map((r) => r.bn)) }; };
  function drawFloor() {
    const { W, D, R } = pl, sx = 1024 / W, sy = 1024 / D, PX = (x) => x * sx, PY = (y) => (D - y) * sy, kx = D / W;
    fc.setTransform(1, 0, 0, 1, 0, 0); fc.fillStyle = "#a8a29e"; fc.fillRect(0, 0, 1024, 1024);
    for (const kk of RK) { const r = R[kk]; fc.fillStyle = RT[kk][1]; fc.fillRect(PX(r[0]), PY(r[3]), (r[2] - r[0]) * sx, (r[3] - r[1]) * sy); }
    if (P.heat && clr) {
      const im = hc.createImageData(nx, ny), a = im.data;
      for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { const r = clr[y * nx + x]; if (r <= 0) continue; const o = ((ny - 1 - y) * nx + x) * 4, c = heatHex(r / 0.75); a[o] = c[0]; a[o + 1] = c[1]; a[o + 2] = c[2]; a[o + 3] = 140; }
      hc.clearRect(0, 0, 260, 260); hc.putImageData(im, 0, 0); fc.drawImage(hcv, 0, 0, nx, ny, 0, PY(ny * CELL), nx * CELL * sx, ny * CELL * sy);
      for (const kk of RK) { if (kk === "hall") continue; const I = info[kk]; if (!I?.path?.length) continue;
        fc.strokeStyle = "#1e293b"; fc.lineWidth = 4; fc.setLineDash([12, 8]); fc.beginPath(); I.path.forEach((i, j) => { const x = PX((i % nx + 0.5) * CELL), y = PY(((i / nx) | 0) * CELL + CELL / 2); j ? fc.lineTo(x, y) : fc.moveTo(x, y); }); fc.stroke(); fc.setLineDash([]);
        if (I.at >= 0) { fc.strokeStyle = I.bn < 0.8 - TOL ? "#b91c1c" : "#0f766e"; fc.lineWidth = 6; fc.beginPath(); fc.arc(PX((I.at % nx + 0.5) * CELL), PY(((I.at / nx) | 0) * CELL + CELL / 2), Math.max(8, clr[I.at] * sx), 0, TAU); fc.stroke(); } }
    }
    for (const r of sc) { const q = R[r.k], cx = PX((q[0] + q[2]) / 2), cy = PY((q[1] + q[3]) / 2);
      fc.setTransform(kx, 0, 0, 1, cx, cy); txt(fc, RT[r.k][0], 0, -18, { a: "center", f: F(36), c: "#1c1917" }); txt(fc, nf(r.A, 1) + " м²", 0, 24, { a: "center", f: F(32, 600), c: r.pass ? "#14532d" : "#991b1b" }); }
    fc.setTransform(1, 0, 0, 1, 0, 0); ftex.needsUpdate = true;
  }
  function drawScr() {
    const t = tot();
    scr.set((c, W, H) => {
      txt(c, "Өрөөний хуудас (ISO 9836)", 18, 30, { f: F(27), c: "#f8fafc" });
      txt(c, `GFA ${nf(t.gfa, 1)} · NFA ${nf(t.nfa, 1)} м² (${nf(t.nfa / t.gfa * 100, 0)} %) · h ${nf(pl.H, 2)} м`, 18, 66, { f: F(20, 600), c: "#94a3b8", mw: W - 36 });
      const cx = [18, 250, 370, 480, 600]; ["Өрөө", "м²", "Ц/Ш", "Гарц, м", "Ø, м"].forEach((s, i) => txt(c, s, cx[i], 104, { f: F(19, 700), c: "#64748b" }));
      sc.forEach((r, j) => { const y = 142 + j * 44; c.fillStyle = r.pass ? "rgba(34,197,94,0.12)" : "rgba(239,68,68,0.16)"; c.fillRect(10, y - 20, W - 20, 40);
        txt(c, RT[r.k][0], cx[0], y, { f: F(21), c: "#e2e8f0", mw: 225 }); txt(c, nf(r.A, 1), cx[1], y, { f: F(21), c: r.ok.A ? "#e2e8f0" : "#f87171" });
        txt(c, RT[r.k][3] ? "1:" + nf(1 / Math.max(r.wfr, 1e-3), 1) : "—", cx[2], y, { f: F(21), c: r.ok.wfr ? "#e2e8f0" : "#f87171" });
        txt(c, nf(r.bn, 2), cx[3], y, { f: F(21), c: r.ok.bn ? "#e2e8f0" : "#f87171" }); txt(c, nf(r.dia, 2), cx[4], y, { f: F(21), c: r.dia >= 1.5 ? "#86efac" : "#fbbf24" }); });
      txt(c, "Ц/Ш ≥ 1:8 · хаалга ≥ 0.8 м · коридор ≥ 1.2 м · Ø1.5 м эргэлт", 18, H - 24, { f: F(18, 600), c: "#94a3b8", mw: W - 36 });
    });
  }
  function report() {
    sc = schedule(); let pass = 0, n = 0;
    for (const r of sc) { X.row([RT[r.k][0], `${nf(r.w, 2)}×${nf(r.d, 2)}`, +r.A.toFixed(2), +r.wall.toFixed(1), RT[r.k][3] ? "1:" + nf(1 / Math.max(r.wfr, 1e-3), 1) : "—", +r.bn.toFixed(2), r.pass ? "тэнцсэн" : "тэнцээгүй"]); for (const v of Object.values(r.ok)) { n++; if (v) pass++; } }
    const t = tot(), sco = Math.round(pass / n * 100), bad = sc.filter((r) => !r.pass).map((r) => `${RT[r.k][0]} (${Object.entries(r.ok).filter(([, v]) => !v).map(([k]) => ({ A: "талбай", wfr: "цонх", bn: "гарц", H: "өндөр" })[k]).join(", ")})`);
    X.result(`<b>Өрөөний хуудас:</b> GFA = ${nf(t.gfa, 1)} м², NFA = ${nf(t.nfa, 1)} м² (үр ашиг ${nf(t.nfa / t.gfa * 100, 0)} %), хананы цэвэр талбай ${nf(t.wall, 0)} м² (засал чимэглэлийн тоо хэмжээ), эзлэхүүн ${nf(t.V, 0)} м³. Хамгийн нарийн гарц ${nf(t.bn, 2)} м. ${bad.length ? "Засах: " + bad.join("; ") + "." : "Бүх өрөө шаардлага хангав."} <b>Оноо ${sco}/100</b>`);
    X.step(2); if (P.heat) X.step(3); if (sco >= 90) X.step(4);
  }
  function fix() {
    const ch = [];
    if (+P.dw < 0.9) { X.setParam("dw", 0.9); ch.push("хаалганы хаалт 0.9 м"); }
    if (+P.c < 1.2) { X.setParam("c", 1.2); ch.push("коридор 1.2 м"); }
    if (+P.H < 2.5) { X.setParam("H", 2.5); ch.push("тааз 2.5 м"); }
    build(); let need = +P.ww;
    for (const r of sc) if (RT[r.k][3] && r.wfr < 1 / 8) { const q = pl.R[r.k]; need = Math.max(need, r.A / 8 / pl.wh / (q[2] - q[0]) + 0.02); }
    if (need > +P.ww + 1e-6) { X.setParam("ww", Math.min(0.7, Math.ceil(need * 100) / 100)); ch.push("цонхны өргөн " + nf(+P.ww * 100, 0) + " %"); build(); }
    X.note(ch.length ? "Засвар: " + ch.join(", ") : "Хаалга, коридор, тааз, цонх аль хэдийн шаардлага хангана"); X.step(4);
  }
  const I = {
    title: "Давхарын зургаас 3D орон зай: хана, нээлх, ISO 9836 талбай, хөдөлгөөний чөлөөт зай",
    goal: "Хоёр өрөө байрны <b>давхарын зургийг</b> гадна хэмжээ, хананы зузаан, коридор, хаалга-цонхны хэмжээгээр параметрээр зурж <b>3D</b> болгох; <b>ISO 9836</b>-аар нийт (GFA) ба цэвэр (NFA) талбай, өрөө бүрийн хананы цэвэр талбай, эзлэхүүнийг гаргах; <b>цонх/шалны харьцаа</b>, таазны өндөр, хаалганы <b>цэвэр өргөн</b>-ийг шалгах; хананаас зайн талбараар орцноос өрөө бүрт хүрэх <b>хамгийн өргөн замын нарийн хэсгийг</b> олох.",
    kit: ["Давхарын зураг (план) 1:50", "BIM/CAD-ын параметрт хана, нээлх (хаалга 2.1 м, цонхны тавцан 0.85 м)", "Өрөөний хуудас (room schedule)", "Хананаас зайн талбар (5 см тор)", "Хүртээмжийн шалгуурын хуудас"],
    theory: "<p><b>Талбай (ISO 9836):</b> GFA — гадна хананы гадна талаар; NFA — өрөө бүрийн дотор талаар хэмжсэн цэвэр талбайн нийлбэр; NFA/GFA нь хананы зузаан, коридороос хамаарна. Хананы цэвэр талбай = периметр × h − нээлхүүд (будаг, хавтангийн тоо хэмжээ).</p>" +
      "<p><b>Гэрэлтүүлгийн нээлх:</b> амьдрах өрөө, гал тогоонд цонхны нээлх / шалны талбай ≥ 1:8; амьдрах өрөөний таазны өндөр ≥ 2.5 м (сургалтын утга, үндэсний норм ба ISO-гийн жишгээр).</p>" +
      "<p><b>Хүртээмж (ISO 21542):</b> хаалганы цэвэр өргөн = хаалт − 2 × 40 мм (хүрээ, зогсоол) ≥ 800 мм; коридор ≥ 1.2 м, тэргэнцрийн эргэлт Ø1.5 м.</p>" +
      "<p><b>Чөлөөт зай:</b> хана 1, бусад нүд 0 растр дээр 2 дамжлагат chamfer (1, √2) зайн хувиргалт → нүд бүрийн хананаас зай r. Орцноос өрөө рүү <b>maximin Дейкстра</b>: замын хамгийн бага r-ийг хамгийн их байлгах зам; нарийн гарц ≈ 2·r<sub>min</sub> (±5 см торын алхам). Өрөөнд багтах хамгийн том тойрог Ø = 2·max r.</p>",
    safety: "Загварын шалгалт бодит барилгын норм, галын аюулгүй байдлын зөвшөөрлийг орлохгүй; хэмжилтийг байран дээр лазер зайн хэмжигчээр баталгаажуулна. Хананы зузааныг бүтээцийн инженертэй тохирно.",
    steps: ["Гадна хэмжээ, хананы зузаан, таазны өндрийг тохируулж давхарын зургийг үүсгэнэ", "Ханыг өргөж 3D загвар болгоно (хаалга 2.1 м, цонхны тавцан 0.85 м)", "Өрөөний хуудас: цэвэр талбай, хананы цэвэр талбай, цонх/шалны харьцааг гаргана", "Чөлөөт зайн зураг ба хөдөлгөөний замаар нарийн хэсгийг олно", "Нормд тааруулж дахин шалгана (оноо ≥ 90)"],
    params: [
      { k: "W", n: "Байрны гадна өргөн", u: "м", min: 8, max: 12, step: 0.1, v: 9.6 }, { k: "D", n: "Гадна гүн", u: "м", min: 7, max: 10, step: 0.1, v: 8.2 },
      { k: "H", n: "Таазны өндөр", u: "м", min: 2.3, max: 3.3, step: 0.05, v: 2.6 }, { k: "te", n: "Гадна хананы зузаан", u: "м", min: 0.25, max: 0.6, step: 0.01, v: 0.45 },
      { k: "tw", n: "Дотор хананы зузаан", u: "м", min: 0.08, max: 0.25, step: 0.01, v: 0.12 }, { k: "c", n: "Коридорын цэвэр өргөн", u: "м", min: 0.8, max: 1.8, step: 0.05, v: 1.05 },
      { k: "dw", n: "Хаалганы хаалт (навч)", u: "м", min: 0.6, max: 1.0, step: 0.05, v: 0.8 }, { k: "ww", n: "Цонхны өргөн / өрөөний өргөн", min: 0.2, max: 0.7, step: 0.01, v: 0.3 },
      { k: "sp", n: "Зочны өрөөний хувь (урд эгнээ)", min: 0.4, max: 0.65, step: 0.01, v: 0.55 }, { k: "heat", n: "Чөлөөт зайн зураг ба зам", bool: true, v: true },
    ],
    actions: [{ k: "rise", n: "Хана өргөх (2D → 3D)", pri: true, icon: "play" }, { k: "sched", n: "Өрөөний хуудас, шалгалт", icon: "check" }, { k: "fix", n: "Нормд тааруулах", icon: "bolt" }],
    chart: { x: "Өрөө", y: "Цэвэр талбай, м²" },
    cols: ["Өрөө", "Хэмжээ, м", "Талбай, м²", "Хана (цэвэр), м²", "Цонх/шал", "Нарийн гарц, м", "Дүгнэлт"],
    view: { pos: [-0.4, 9.6, 12.4], target: [-0.4, 0.6, -0.2] },
    reset() { st = "idle"; rise = 1; build(); X.result(null); },
    onParam(k) { if (k === "heat") { dirty = true; if (P.heat) X.step(3); return; } build(); X.step(0); },
    onAction(k) {
      if (k === "rise") { st = "rise"; rise = 0; wallsG.scale.y = 0.001; X.step(0); }
      else if (k === "sched") report();
      else if (k === "fix") fix();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (st === "rise") { rise = Math.min(1, rise + dt / 1.6); wallsG.scale.y = Math.max(0.001, rise); if (rise >= 1) { st = "idle"; X.step(1); } }
      if (dirty && g8(dt)) { dirty = false; drawFloor(); drawScr(); }
    },
    read() { const t = tot(); return [["GFA (гадна)", nf(t.gfa, 1), "м²"], ["NFA (цэвэр)", nf(t.nfa, 1), "м²"], ["NFA / GFA", nf(t.nfa / t.gfa * 100, 1), "%"], ["Хананы цэвэр талбай", nf(t.wall, 1), "м²"], ["Цэвэр эзлэхүүн", nf(t.V, 0), "м³"], ["Хамгийн нарийн гарц", nf(t.bn, 2), "м"]]; },
    busy: () => st === "rise",
    snap: () => ({ st, rise: +rise.toFixed(3) }),
    load(s) { if (!s) return; if (sigOf() !== sig) build(); st = oneOf(s.st, ["idle", "rise"], "idle"); rise = num(s.rise, 1, 0, 1); wallsG.scale.y = Math.max(0.001, rise); dirty = true; },
    dispose() { for (const m of ms) m.geometry.dispose(); ms = []; B.free(); },
  };
  return I;
};

/* ======================= palette — өнгө, материал: LRV, 60-30-10, гэрлийн нөлөө ======================= */
M.palette = (X) => {
  const P = X.p, B = bag(), W = 5.4, D = 4.2, H = 2.7, k = 1.2, NXS = 48, NYS = 30;
  // дээжийн дэвтэр (сургалтын код): [нэр, sRGB]
  const SW = { c01: ["Цасан цагаан", "#f4f3ee"], c02: ["Шохойн цагаан", "#ebe6da"], c03: ["Цайвар саарал", "#d8d7d2"], c04: ["Элсэн шаргал", "#e2d3b8"], c05: ["Үүлэн цэнхэр", "#c6d4de"], c06: ["Шавлага ногоон", "#c4cfba"], c07: ["Тоосон ягаан", "#e0c5bf"],
    c08: ["Дулаан саарал", "#b5ada0"], c09: ["Хүрэн саарал", "#8c7f70"], c10: ["Чулуун саарал", "#7b8085"], c11: ["Ойн ногоон", "#4c6a52"], c12: ["Тэнгисийн цэнхэр", "#2e4d6d"], c13: ["Терракот", "#b4633d"], c14: ["Гичийн шар", "#c8992c"],
    c15: ["Бургунди", "#7a2d3a"], c16: ["Нүүрсэн саарал", "#3d4144"], c17: ["Цайвар хайлаас", "#d3b68e"], c18: ["Царс", "#a97f52"], c19: ["Хушга", "#6e4b33"], c20: ["Венге", "#3a2a20"] };
  const SK = Object.keys(SW), hexOf = (kk) => SW[own(SW, kk) ? kk : "c03"][1], LR = (kk) => lrv(hexOf(kk));
  const opt = (ks) => ks.map((kk) => [kk, `${kk.toUpperCase()} ${SW[kk][0]} · LRV ${nf(lrv(SW[kk][1]), 0)}`]);
  const CCT = [2700, 3000, 4000, 5000, 6500], GRP = ["wall", "floor", "furn", "acc", "ceil", "door"], GN = { wall: "Хана", floor: "Шал", furn: "Тавилга", acc: "Өргөлт", ceil: "Тааз", door: "Хаалга" };
  const rg = new T.Group(); rg.scale.setScalar(k); rg.position.set(-1.9 - W * k / 2, 0, D * k / 2); X.g.add(rg);
  const ptex = B(ctex(floorCv("plank", "#ffffff", "#8b7765", { n: 10 }))); ptex.wrapS = ptex.wrapT = T.RepeatWrapping; ptex.repeat.set(2, 2);
  const mat = { wall: B(mtl(X, "#ffffff", { r: 0.92 })), floor: B(mtl(X, "#ffffff", { r: 0.5, map: ptex })), ceil: B(mtl(X, "#ffffff", { r: 0.95 })), furn: B(mtl(X, "#ffffff", { r: 0.85 })), acc: B(mtl(X, "#ffffff", { r: 0.7 })), door: B(mtl(X, "#ffffff", { r: 0.45 })) };
  const glM = B(mtl(X, "#bfdbfe", { op: 0.3, r: 0.05 }));
  const sh = roomShell(W, D, H, { n: [{ u0: 3.9, u1: 5.0, y0: 0.9, y1: 2.3 }], w: [{ u0: 0.3, u1: 1.2, y0: 0, y1: 2.1 }] }, { wall: mat.wall, floor: mat.floor, ceil: mat.ceil }); rg.add(sh.g);
  for (const kk of ["n", "s", "w", "e", "floor", "ceil"]) B(sh.M[kk].geometry);
  const list = [sh.M.n, sh.M.s, sh.M.w, sh.M.e, sh.M.floor, sh.M.ceil];
  const F3 = (kind, w, d, h, g, x, y, q = 0, el = 0, tag) => { const me = new T.Mesh(B(fgeo(kind, w, d, h)), g === "win" ? glM : mat[g]); me.position.set(x, el, -y); me.rotation.y = q * Math.PI / 2; me.userData.grp = g; rg.add(me); list.push(me); if (tag) X.tag(me, tag); return me; };
  F3("sofa", 2.2, 0.92, 0, "furn", 2.6, 3.7, 0, 0, "Буйдан — хоёрдогч өнгө (≈30 %)"); F3("box", 1.6, 0.45, 0.8, "furn", 0.25, 2.6, 1, 0, "Комод"); F3("rug", 2.4, 1.7, 0, "furn", 2.6, 2.45); F3("table", 1.0, 0.6, 0.42, "furn", 2.6, 2.4);
  const pil = [F3("box", 0.42, 0.14, 0.4, "acc", 1.95, 3.62, 0, 0.42), F3("box", 0.42, 0.14, 0.4, "acc", 3.25, 3.62, 0, 0.42)], art = F3("box", 1.2, 0.04, 0.8, "acc", 2.6, D - 0.03, 0, 1.25, "Зураг — өргөлт (≈10 %)"), vase = F3("cyl", 0.16, 0.16, 0.36, "acc", 0.25, 2.2, 0, 0.8);
  const arm = F3("sofa", 0.9, 0.85, 0, "furn", 4.6, 2.3, 3, 0, "Түшлэгтэй сандал"); F3("box", 0.9, 0.04, 2.08, "door", 0.03, 0.75, 1, 0, "Хаалга — хананаас LRV-ээр ≥ 30 ялгарах"); F3("box", 1.1, 0.02, 1.4, "win", 4.45, D - 0.01, 0, 0.9);
  const lamp = new T.Mesh(B(new T.SphereGeometry(0.16, 16, 10)), B(mtl(X, "#ffffff", { e: "#ffffff", ei: 1.2 }))); lamp.position.set(W / 2, H - 0.45, -D / 2); rg.add(lamp);
  const pLight = new T.PointLight(0xffffff, 0.85, 40, 1); X.g.add(pLight);
  const { g: sg, scr } = stand(X, 3.6, 3.0, 0.85, { px: 800 }); X.add(sg, 5.6, 0, -0.9, -0.4);
  const rc = new T.Raycaster(), mos = new Uint8ClampedArray(NXS * NYS * 3), cnt = new Map();
  let seed = 1, st = "idle", row = 0, acc = 0, shares = null, dirty = true, ev = null, lastE = null;
  const g8 = gate(8);
  const curK = (g) => { const v = ({ wall: P.wall, floor: P.floor, furn: P.furn, acc: P.acc, ceil: P.ceil, door: P.door })[g]; return own(SW, v) ? v : "c03"; };
  function apply() {
    const L = cctRGB(+P.cct); for (const g of GRP) mat[g].color.copy(X.col(hexOf(curK(g))));
    const aw = P.accA === "wall", am = P.accA !== "small"; sh.M.n.material = aw ? mat.acc : mat.wall; sh.M.n.userData.grp = aw ? "acc" : "wall";
    arm.material = am ? mat.acc : mat.furn; arm.userData.grp = am ? "acc" : "furn";
    pLight.color.copy(X.col(cctHex(+P.cct))); lamp.material.emissive.copy(X.col(cctHex(+P.cct)));
    rg.updateMatrixWorld(true); lamp.getWorldPosition(_v); pLight.position.copy(_v); dirty = true; void L;
  }
  // гадаргуу бүрийн LRV, ΔE (CCT-ийн нөлөө: дасан зохицолгүй ба Bradford-оор)
  function dEof(hex, K) { const l = lin(hex), Lc = cctRGB(K), ref = labOf(xyz(l)), Xt = xyz(l.map((v, i) => v * Lc[i])), wt = xyz(Lc); return [dE(ref, labOf(Xt)), dE(ref, labOf(bradford(Xt, wt, D65)))]; }
  function evalP() {
    const lw = LR(P.wall), lf = LR(P.floor), lc = LR(P.ceil), ld = LR(P.door), Aw = 2 * (W + D) * H - 0.9 * 2.1 - 1.1 * 1.4, Af = W * D;
    const accWall = P.accA === "wall" ? W * H - 1.1 * 1.4 : 0, rhoW = ((Aw - accWall) * lw + accWall * LR(P.acc)) / Aw / 100;
    const rho = (Aw * rhoW + Af * lf / 100 + Af * lc / 100) / (Aw + 2 * Af), S = Aw + 2 * Af, phi = 300 * S * (1 - rho), ref = 300 * S * (1 - (Aw * 0.7 + Af * 0.3 + Af * 0.85) / S);
    const dEs = ["wall", "floor", "furn", "acc"].map((g) => dEof(hexOf(curK(g)), +P.cct)), dEa = Math.max(...dEs.map((d) => d[1])), dEr = Math.max(...dEs.map((d) => d[0]));
    let s = 0; const ok = { c: lc >= 70 && lc <= 92, w: lw >= 50 && lw <= 80, f: lf >= 20 && lf <= 40, wf: Math.abs(lw - lf) >= 30, dw: Math.abs(ld - lw) >= 30, de: dEa <= 2.5 };
    s += (ok.c ? 10 : 0) + (ok.w ? 10 : 0) + (ok.f ? 10 : 0) + (ok.wf ? 15 : 0) + (ok.dw ? 15 : 0) + (ok.de ? 15 : 0);
    let dev = null; if (shares) { dev = Math.abs(shares[0] - 60) + Math.abs(shares[1] - 30) + Math.abs(shares[2] - 10); s += Math.round(25 * clamp((45 - dev) / 30, 0, 1)); }
    return { lw, lf, lc, ld, rho, phi, ref, dEa, dEr, ok, dev, score: s };
  }
  function startScan() { st = "scan"; row = 0; acc = 0; cnt.clear(); mos.fill(0); rg.updateMatrixWorld(true); X.step(1); }
  const eye = [0.75, 0.75, 1.6], look = [4.2, 3.3, 1.15];
  function scanRow(j) {
    const yaw = Math.atan2(look[1] - eye[1], look[0] - eye[0]), pit = Math.atan2(look[2] - eye[2], Math.hypot(look[0] - eye[0], look[1] - eye[1])), th = Math.tan(37.5 * D2R), tv = Math.tan(24 * D2R), L = cctRGB(+P.cct);
    const o = rg.localToWorld(_v2.set(eye[0], eye[2], -eye[1])).clone();
    for (let i = 0; i < NXS; i++) {
      const u = ((i + 0.5) / NXS * 2 - 1) * th, v = (1 - (j + 0.5) / NYS * 2) * tv;
      // камерын суурь: урагш f, баруун r, дээш up (план x, y, өндөр z → дэлхий x, y, −z)
      const fx = Math.cos(pit) * Math.cos(yaw), fy = Math.cos(pit) * Math.sin(yaw), fz = Math.sin(pit), rx = Math.sin(yaw), ry = -Math.cos(yaw), ux = -Math.sin(pit) * Math.cos(yaw), uy = -Math.sin(pit) * Math.sin(yaw), uz = Math.cos(pit);
      const dx = fx + u * rx + v * ux, dy = fy + u * ry + v * uy, dz = fz + v * uz; _v.set(dx, dz, -dy).normalize(); rc.set(o, _v);
      const h = rc.intersectObjects(list, false)[0], m = (j * NXS + i) * 3;
      if (!h) { mos[m] = 186; mos[m + 1] = 214; mos[m + 2] = 240; continue; }
      const g = h.object.userData.grp; if (g === "win") { mos[m] = 186; mos[m + 1] = 214; mos[m + 2] = 240; continue; }
      const kk = curK(g === "acc" && h.object === sh.M.n ? "acc" : g); if (g !== "ceil") cnt.set(kk, (cnt.get(kk) || 0) + 1);
      const n = h.face ? h.face.normal : _v.set(0, 1, 0), sd = 0.5 + 0.5 * Math.max(0, n.x * 0.35 + n.y * 0.8 + n.z * 0.5), l = lin(hexOf(kk));
      for (let c = 0; c < 3; c++) mos[m + c] = l2s(clamp(l[c] * L[c] * sd / Math.max(...L), 0, 1));
    }
  }
  function finishScan() {
    const tot = [...cnt.values()].reduce((a, b) => a + b, 0) || 1, srt = [...cnt.entries()].sort((a, b) => b[1] - a[1]);
    shares = [srt[0] ? srt[0][1] / tot * 100 : 0, srt[1] ? srt[1][1] / tot * 100 : 0, srt.slice(2).reduce((a, b) => a + b[1], 0) / tot * 100]; shares.keys = srt.map((e) => e[0]);
    const e = evalP(); lastE = e; st = "idle";
    X.row([SW[curK("wall")][0], SW[curK("floor")][0], SW[curK("furn")][0], SW[curK("acc")][0], SW[curK("ceil")][0], SW[curK("door")][0], +P.cct, `${nf(e.lw, 0)}/${nf(e.lf, 0)}/${nf(e.lc, 0)}`, +Math.abs(e.lw - e.lf).toFixed(0), +Math.abs(e.ld - e.lw).toFixed(0), shares.slice(0, 3).map((v) => nf(v, 0)).join("/"), +e.rho.toFixed(2), Math.round(e.phi), e.score]);
    const fl = []; if (!e.ok.c) fl.push("таазны LRV 70–90"); if (!e.ok.w) fl.push("хананы LRV 50–80"); if (!e.ok.f) fl.push("шалны LRV 20–40"); if (!e.ok.wf) fl.push("хана–шал ΔLRV ≥ 30"); if (!e.ok.dw) fl.push("хаалга–хана ΔLRV ≥ 30"); if (!e.ok.de) fl.push("CCT-д өнгө тогтворгүй (ΔE > 2.5)"); if (e.dev > 15) fl.push("60-30-10 харьцаа");
    X.result(`<b>Харагдацын эзлэх хувь</b> (${NXS}×${NYS} туяа): ${shares.slice(0, 3).map((v) => nf(v, 0)).join(" / ")} % (зорилт 60 / 30 / 10, хазайлт ${nf(e.dev, 0)}). Дундаж ойлт ρ̄ = ${nf(e.rho, 2)} → олон ойлтын өсгөлт 1/(1−ρ̄) = ${nf(1 / (1 - e.rho), 2)}; 300 лк-д Φ ≈ ${grp(e.phi)} лм (цагаан өрөөнд ${grp(e.ref)} лм). ${fl.length ? "Засах: " + fl.join(", ") + "." : "Палитр бүх шалгуурыг хангав."} <b>Оноо ${e.score}/100</b>`);
    X.step(2); if (e.score >= 85) X.step(4); dirty = true;
  }
  function compareCCT() {
    X.chartCfg({ x: "Гэрлийн өнгөний температур, K", y: "ΔE*ab (D65-аас)", type: "both", series: [{ n: "Дасан зохицолгүй (камер, WB-гүй)", c: "#f59e0b" }, { n: "Нүдний дасан зохицол (Bradford)", c: "#2563eb" }], lines: [{ y: 2.5, n: "ΔE 2.5", c: "#16a34a" }] });
    for (const K of CCT) { let a = 0, b = 0; for (const g of ["wall", "floor", "furn", "acc"]) { const [r, d] = dEof(hexOf(curK(g)), K); a = Math.max(a, r); b = Math.max(b, d); } X.plot(0, K, +a.toFixed(2)); X.plot(1, K, +b.toFixed(2)); }
    const worst = ["wall", "floor", "furn", "acc"].map((g) => [g, dEof(hexOf(curK(g)), 2700)[1]]).sort((p, q) => q[1] - p[1])[0];
    X.result(`<b>Гэрлийн нөлөө:</b> 2700 K-д хамгийн их өөрчлөгдөх гадаргуу — ${GN[worst[0]]} (${SW[curK(worst[0])][0]}, дасан зохицсоны дараа ΔE ≈ ${nf(worst[1], 1)}). Хүйтэн, хөх саарал өнгө дулаан гэрэлд саарширч, дулаан өнгө хүчирхэгжинэ — өнгийг төлөвлөсөн гэрлийн дор дээжээр батал (метамеризм). Загвар нь RGB гурван сувгийн хялбаршуулсан тусгал.`);
    X.step(3);
  }
  function suggest() {
    seed = newSeed(); const r = rng(seed), pk = (ks) => ks[(r() * ks.length) | 0];
    const walls = SK.filter((kk) => LR(kk) >= 55 && LR(kk) <= 80), floors = SK.filter((kk) => LR(kk) >= 20 && LR(kk) <= 38), ceils = ["c01", "c02", "c03"].filter((kk) => LR(kk) >= 70);
    const w = pk(walls), f = pk(floors.filter((kk) => Math.abs(LR(kk) - LR(w)) >= 32).concat(floors).slice(0, 4)), fu = pk(SK.filter((kk) => kk !== w && kk !== f && LR(kk) >= 8 && LR(kk) <= 45));
    const ac = pk(["c11", "c12", "c13", "c14", "c15"]), dr = pk(SK.filter((kk) => Math.abs(LR(kk) - LR(w)) >= 32));
    for (const [kk, v] of [["wall", w], ["floor", f], ["furn", fu], ["acc", ac], ["ceil", pk(ceils)], ["door", dr]]) X.setParam(kk, v);
    if (+P.cct > 4000) X.setParam("cct", 3000); apply(); shares = null; X.note("Дүрмээр санал болгосон палитр: хана LRV 55–80, шал 20–40, хаалга ≥ 30 ялгаатай");
  }
  function drawScr() {
    const e = evalP();
    scr.set((c, Wc, Hc) => {
      txt(c, `Харагдац (хаалганаас, 75°) · ${+P.cct} K`, 18, 26, { f: F(22), c: "#f8fafc", mw: 470 });
      const cw = 10, x0 = 20, y0 = 48; for (let j = 0; j < NYS; j++) for (let i = 0; i < NXS; i++) { const m = (j * NXS + i) * 3; c.fillStyle = `rgb(${mos[m]},${mos[m + 1]},${mos[m + 2]})`; c.fillRect(x0 + i * cw, y0 + j * cw, cw, cw); }
      if (st === "scan") { c.fillStyle = "rgba(250,204,21,0.8)"; c.fillRect(x0, y0 + row * cw, NXS * cw, 3); }
      txt(c, "60-30-10", 520, 26, { f: F(22), c: "#f8fafc" });
      const tg = [60, 30, 10]; for (let i = 0; i < 3; i++) { const v = shares ? shares[i] : 0, y = 60 + i * 92; c.fillStyle = "#1e293b"; c.fillRect(520, y, 250, 34); c.fillStyle = shares ? hexOf(shares.keys?.[i] || "c03") : "#334155"; c.fillRect(520, y, 250 * clamp(v / 100, 0, 1), 34);
        c.fillStyle = "#facc15"; c.fillRect(520 + 250 * tg[i] / 100 - 2, y - 4, 4, 42); txt(c, `${["Гол", "Хоёрдогч", "Өргөлт"][i]} ${shares ? nf(v, 0) : "—"} %`, 520, y + 56, { f: F(19, 600), c: "#cbd5e1" }); }
      const y1 = 372; ["Гадаргуу", "Өнгө", "LRV", "Муж", "ΔE"].forEach((s, i) => txt(c, s, [20, 220, 470, 560, 690][i], y1, { f: F(18), c: "#64748b" }));
      const rng2 = { wall: [50, 80], floor: [20, 40], ceil: [70, 90], furn: null, acc: null, door: null };
      GRP.forEach((g, j) => { const y = y1 + 40 + j * 40, kk = curK(g), L = LR(kk), R2 = rng2[g], d = dEof(hexOf(kk), +P.cct);
        c.fillStyle = hexOf(kk); c.fillRect(160, y - 15, 48, 30); c.strokeStyle = "#475569"; c.strokeRect(160, y - 15, 48, 30);
        txt(c, GN[g], 20, y, { f: F(20), c: "#e2e8f0" }); txt(c, SW[kk][0], 220, y, { f: F(18, 600), c: "#cbd5e1", mw: 240 });
        txt(c, nf(L, 0), 470, y, { f: F(20), c: R2 && (L < R2[0] || L > R2[1]) ? "#f87171" : "#e2e8f0" }); txt(c, R2 ? `${R2[0]}–${R2[1]}` : g === "door" ? `Δ ${nf(Math.abs(L - e.lw), 0)}` : "—", 560, y, { f: F(18, 600), c: g === "door" && !e.ok.dw ? "#f87171" : "#94a3b8" });
        txt(c, g === "ceil" || g === "door" ? "" : nf(d[1], 1), 690, y, { f: F(20), c: d[1] > 2.5 ? "#fbbf24" : "#e2e8f0" }); });
      txt(c, `ρ̄ ${nf(e.rho, 2)} · хана–шал Δ ${nf(Math.abs(e.lw - e.lf), 0)} (≥ 30)`, 20, Hc - 18, { f: F(19, 600), c: e.ok.wf ? "#86efac" : "#f87171", mw: Wc - 40 });
    });
  }
  const CH_B = { x: "Гадаргуу", y: "LRV (ойлтын илтгэлцүүр), %", lines: [{ y: 30, n: "ΔLRV 30", c: "#94a3b8" }, { y: 70, n: "тааз ≥ 70", c: "#0891b2" }] };
  const bars = () => X.bars(GRP.map((g) => [GN[g], +LR(curK(g)).toFixed(1), hexOf(curK(g))]));
  const I = {
    title: "Өнгө, материалын зохицол: LRV, тодосгогч, 60-30-10 ба гэрлийн өнгөний температурын нөлөө",
    goal: "Зочны өрөөний гадаргуу бүрд <b>дээжийн дэвтрээс</b> өнгө сонгож, <b>LRV</b> (гэрэл ойлтын утга)-ийг EN 12464-1-ийн ойлтын мужтай, хана–шал, хаалга–хананы <b>LRV тодосгогч</b>-ийг (≥ 30, BS 8300 / ISO 21542) харьцуулах; хаалганы үүднээс харагдацыг <b>туяагаар түүвэрлэж</b> 60-30-10 харьцааг хэмжих; дундаж ойлтоор гэрлийн хэрэгцээг тооцох; <b>гэрлийн CCT</b> өнгөний харагдацад хэрхэн нөлөөлөхийг ΔE*ab-ээр үнэлэх.",
    kit: ["Өнгөний дээжийн дэвтэр (LRV-тэй)", "Өнгө хэмжигч (колориметр, D65/10°)", "Зочны өрөөний 1:20 макет", "Дулаан/саармаг/өдрийн LED (2700–6500 K)", "Туяа түүвэрлэгч (48×30)"],
    theory: "<p><b>LRV</b> = CIE Y × 100: sRGB → шугаман (γ задлах) → Y = 0.2126R + 0.7152G + 0.0722B. EN 12464-1:2021-ийн зөвлөмж ойлт: тааз 0.7–0.9, хана 0.5–0.8, шал 0.2–0.4.</p>" +
      "<p><b>Харааны тодосгогч:</b> хүртээмжийн стандартуудад (BS 8300-2, ISO 21542) хана–шал, хаалга–хананы LRV-ийн зөрүү ≥ 30 оноо — харааны бэрхшээлтэй хүн орон зайг ялгана.</p>" +
      "<p><b>60-30-10:</b> харагдацын ≈60 % гол, ≈30 % хоёрдогч, ≈10 % өргөлт өнгө. Эзлэх хувийг нүдний өндрөөс (1.6 м) туяа цацаж, онох гадаргуугийн өнгөөр тоолно (таазыг тооцохгүй).</p>" +
      "<p><b>Олон ойлт:</b> бүх гадаргуугийн дундаж гэрэлтүүлэг Ē ≈ Φ / (S·(1 − ρ̄)) — бараан палитр ижил гэрэлтүүлэгт илүү их люмен (эрчим хүч) шаардана.</p>" +
      "<p><b>Гэрлийн нөлөө:</b> тусгал ρ(λ)·E(λ)-ийг RGB гурван сувгаар ойролцоолно: XYZ<sub>t</sub> = M·(ρ∘E<sub>K</sub>). Нүд цагаан цэгтээ дасан зохицдог (Bradford), гэвч үлдэх ΔE*ab = √(ΔL*² + Δa*² + Δb*²) нь өнгө «өөр харагдах» хэмжүүр.</p>",
    safety: "Будаг, лакны дээжийг агааржуулалттай орчинд хатаах; LED гэрлийн эх үүсвэр рүү шууд бүү хар. Колориметрийг хэмжилтийн өмнө цагаан эталоноор тохируул.",
    steps: ["Гадаргуу бүрт дээжийн дэвтрээс өнгө сонгоно (LRV харагдана)", "Харагдацыг туяагаар түүвэрлэж 60-30-10 харьцааг хэмжинэ", "EN 12464-1-ийн ойлтын муж ба LRV тодосгогч (≥ 30)-ийг шалгана", "Гэрлийн өнгөний температурын нөлөөг (ΔE) харьцуулна", "Оноо ≥ 85 болтол палитрыг сайжруулна"],
    params: [
      { k: "wall", n: "Хана (гол өнгө)", opts: opt(SK), v: "c08" }, { k: "floor", n: "Шал (хоёрдогч)", opts: opt(SK), v: "c17" }, { k: "furn", n: "Буйдан, комод", opts: opt(SK), v: "c09" },
      { k: "acc", n: "Өргөлт (дэр, зураг, ваар)", opts: opt(SK), v: "c13" }, { k: "ceil", n: "Тааз", opts: opt(["c01", "c02", "c03", "c04", "c05"]), v: "c03" }, { k: "door", n: "Хаалга", opts: opt(SK), v: "c08" },
      { k: "accA", n: "Өргөлтийн хэмжээ", opts: [["small", "Жижиг (дэр, зураг, ваар)"], ["mid", "+ түшлэгтэй сандал"], ["wall", "+ өргөлт хана (ар хана)"]], v: "small" },
      { k: "cct", n: "Гэрлийн өнгөний температур", opts: CCT.map((K) => [K, K + " K" + (K === 2700 ? " (дулаан)" : K === 4000 ? " (саармаг)" : K === 6500 ? " (өдрийн D65)" : "")]), v: 4000 },
    ],
    actions: [{ k: "scan", n: "Харагдацыг хэмжих, үнэлэх", pri: true, icon: "play" }, { k: "cct", n: "CCT-ийн нөлөөг харьцуулах", icon: "chart" }, { k: "sug", n: "Дүрмээр санал болгох", icon: "bolt" }],
    chart: CH_B,
    cols: ["Хана", "Шал", "Тавилга", "Өргөлт", "Тааз", "Хаалга", "CCT, K", "LRV х/ш/т", "ΔLRV х–ш", "ΔLRV хаалга", "60/30/10, %", "ρ̄", "Φ₃₀₀, лм", "Оноо"],
    view: { pos: [-0.4, 9.6, 12.4], target: [-0.4, 0.6, -0.2] },
    reset() { seed = 1; st = "idle"; shares = null; mos.fill(40); apply(); X.chartCfg(CH_B); bars(); X.result(null); },
    onParam() { apply(); shares = null; X.chartCfg(CH_B); bars(); X.step(0); },
    onAction(k) {
      if (k === "scan") { if (st === "scan") return; X.chartCfg(CH_B); bars(); startScan(); }
      else if (k === "cct") compareCCT();
      else if (k === "sug") { suggest(); X.chartCfg(CH_B); bars(); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (st === "scan") { acc += dt; while (acc >= 0.04 && row < NYS) { acc -= 0.04; scanRow(row++); dirty = true; } if (row >= NYS) finishScan(); }
      if (dirty && g8(dt)) { dirty = false; drawScr(); }
    },
    read() { const e = evalP(); return [["LRV хана / шал / тааз", `${nf(e.lw, 0)} / ${nf(e.lf, 0)} / ${nf(e.lc, 0)}`, ""], ["ΔLRV хана–шал", nf(Math.abs(e.lw - e.lf), 0), ""], ["ΔLRV хаалга–хана", nf(Math.abs(e.ld - e.lw), 0), ""], ["Дундаж ойлт ρ̄", nf(e.rho, 2), ""], ["ΔE (Bradford) max", nf(e.dEa, 2), ""], ["60/30/10", shares ? shares.slice(0, 3).map((v) => nf(v, 0)).join("/") : "—", "%"]]; },
    busy: () => st === "scan",
    snap: () => ({ seed, st, row, sh: shares ? shares.slice(0, 3).map((v) => +v.toFixed(2)) : null, shk: shares?.keys?.slice(0, 3) || null }),
    load(s) {
      if (!s) return; seed = (+s.seed >>> 0) || 1; apply();
      const ns = oneOf(s.st, ["idle", "scan"], "idle"); if (ns === "scan" && st !== "scan") startScan(); else if (ns === "idle" && st === "scan") st = "idle";
      if (Array.isArray(s.sh) && s.sh.length === 3) { shares = s.sh.map((v) => num(v, 0, 0, 100)); shares.keys = Array.isArray(s.shk) ? s.shk.filter((kk) => own(SW, kk)).slice(0, 3) : []; }
      if (st !== "scan") row = clamp(s.row | 0, 0, NYS); dirty = true;
    },
    dispose() { pLight.parent?.remove(pLight); B.free(); },
  };
  return I;
};

/* ======================= furn — тавилгын байршил: ажлын гурвалжин, гарц, бүс, хүслийн зам ======================= */
M.furn = (X) => {
  const P = X.p, B = bag(), W = 8.0, D = 5.6, H = 2.7, CELL = 0.1, NX = 80, NY = 56, CY = 5.0;
  const IT = {
    fridge: { n: "Хөргөгч", w: 0.7, d: 0.7, kind: "box", h: 1.85, c: "#e5e7eb", x: 4.75, y: 5.2, q: 0 },
    sink: { n: "Угаалтуур", w: 0.8, d: 0.55, c: "#94a3b8", x: 1.0, y: 5.3, q: 0, ctr: 1 },
    hob: { n: "Плита (зуух)", w: 0.6, d: 0.55, c: "#111827", x: 3.4, y: 5.3, q: 0, ctr: 1 },
    table: { n: "Хоолны ширээ (4 сандал)", w: 1.4, d: 0.9, kind: "table", h: 0.75, c: "#a16207", x: 1.7, y: 3.9, q: 0 },
    sofa: { n: "Буйдан", w: 2.2, d: 0.95, kind: "sofa", c: "#64748b", x: 5.3, y: 2.6, q: 1 },
    arm: { n: "Түшлэгтэй сандал", w: 0.85, d: 0.85, kind: "sofa", c: "#b45309", x: 6.9, y: 4.3, q: 3 },
    coffee: { n: "Кофены ширээ", w: 1.1, d: 0.6, kind: "table", h: 0.42, c: "#78350f", x: 6.45, y: 2.6, q: 1 },
    tv: { n: "ТВ тавиур", w: 1.6, d: 0.45, kind: "box", h: 0.45, c: "#1f2937", x: 7.75, y: 2.6, q: 3 },
    shelf: { n: "Номын тавиур", w: 1.2, d: 0.35, kind: "shelf", h: 2.0, c: "#d6d3d1", x: 7.8, y: 0.85, q: 3 },
  };
  const IK = Object.keys(IT), FW = [[0, -1], [1, 0], [0, 1], [-1, 0]], ZONES = { ent: [0, 3.9, 0.9, 4.8], bal: [6.2, 0, 7.1, 0.9] }, CTR = [0.3, CY, 4.3, D];
  const ENT = [0.45, 4.35], BAL = [6.65, 0.45];
  // хүслийн зам: [эхлэл, төгсгөл, өдөрт давтамж (сургалтын), нэр, өнгө, дамжин өнгөрөх эсэх]
  const TR = [["ent", "fridge", 3, "Орц → хөргөгч", "#0ea5e9", 1], ["fridge", "sink", 12, "Хөргөгч → угаалтуур", "#16a34a", 0], ["sink", "hob", 15, "Угаалтуур → плита", "#22c55e", 0],
    ["hob", "table", 6, "Плита → ширээ", "#f59e0b", 0], ["ent", "sofa", 4, "Орц → буйдан", "#a855f7", 1], ["sofa", "fridge", 5, "Буйдан → хөргөгч", "#ec4899", 1], ["ent", "bal", 2, "Орц → тагт", "#64748b", 1]];
  const TVS = { 43: 43, 55: 55, 65: 65, 75: 75 };
  const pos = {}; for (const kk of IK) pos[kk] = { x: IT[kk].x, y: IT[kk].y, q: IT[kk].q };
  const rg = new T.Group(); rg.position.set(-1.6 - W / 2, 0, D / 2); X.g.add(rg);
  const ftex = B(ctex(floorCv("plank", "#dcbf98", "#8b6b4a", { n: 12 }))); ftex.wrapS = ftex.wrapT = T.RepeatWrapping; ftex.repeat.set(3, 2);
  const sh = roomShell(W, D, H, { w: [{ u0: 3.9, u1: 4.8, y0: 0, y1: 2.1 }], s: [{ u0: 6.2, u1: 7.1, y0: 0, y1: 2.2 }], n: [{ u0: 5.5, u1: 7.5, y0: 0.9, y1: 2.2 }] }, { wall: B(mtl(X, "#f1ede6", { r: 0.92 })), floor: B(mtl(X, "#ffffff", { r: 0.6, map: ftex })) });
  rg.add(sh.g); sh.M.ceil.visible = false; for (const kk of ["n", "s", "w", "e", "floor", "ceil"]) B(sh.M[kk].geometry);
  const ctr = new T.Mesh(B(fgeo("counter", 4.0, 0.6, 0.9)), B(mtl(X, "#f8fafc", { r: 0.5 }))); ctr.position.set(2.3, 0, -5.3); rg.add(ctr); X.tag(ctr, "Гал тогооны тавцан: 4.0 × 0.6 м, өндөр 0.9 м");
  const mesh = {}, mats = {};
  for (const kk of IK) { const it = IT[kk]; mats[kk] = B(mtl(X, it.c, { r: kk === "fridge" ? 0.3 : 0.75 }));
    const geo = kk === "sink" ? mergeG([boxG(0.8, 0.02, 0.55), boxG(0.5, 0.02, 0.38, 0, 0.02, 0.03), cylG(0.02, 0.32, 0, 0, -0.2)]) : kk === "hob" ? mergeG([boxG(0.6, 0.015, 0.55), cylG(0.09, 0.005, -0.15, 0.015, 0.12), cylG(0.09, 0.005, 0.15, 0.015, -0.12)]) : fgeo(it.kind, it.w, it.d, it.h);
    const me = new T.Mesh(B(geo), mats[kk]); rg.add(me); mesh[kk] = me; X.tag(me, it.n + " — дарж сонгоно", () => { X.setParam("it", kk); selSync(); }); }
  const scrM = new T.Mesh(B(boxG(1, 0.5625, 0.035)), B(mtl(X, "#0b1220", { r: 0.2, e: "#1e3a8a", ei: 0.25 }))); rg.add(scrM);
  const chG = B(fgeo("chair", 0.45, 0.45)), chM = B(mtl(X, "#78350f", { r: 0.7 })), chairs = [0, 1, 2, 3].map(() => { const m = new T.Mesh(chG, chM); rg.add(m); return m; });
  const zM = B(basic(X, "#ef4444", { op: 0.28 })), dz = new T.Mesh(B(new T.CircleGeometry(0.9, 24, 0, Math.PI / 2)), zM); dz.rotation.x = -Math.PI / 2; dz.position.set(0, 0.01, -4.8); dz.rotation.z = -Math.PI / 2; rg.add(dz);
  const bz = new T.Mesh(B(new T.PlaneGeometry(0.9, 0.9)), zM); bz.rotation.x = -Math.PI / 2; bz.position.set(6.65, 0.01, -0.45); rg.add(bz); X.tag(bz, "Тагтны хаалганы чөлөөт бүс 0.9 м");
  const walker = new T.Mesh(B(fgeo("person", 0, 0, 1.7)), B(mtl(X, "#2563eb", { r: 0.6 }))); walker.visible = false; rg.add(walker);
  const lines = TR.map((t) => pline(X, 700, t[4], { parent: rg })), tri = pline(X, 4, "#16a34a", { parent: rg }), conv = pline(X, 49, "#a855f7", { parent: rg }), sight = pline(X, 2, "#f59e0b", { parent: rg });
  const { g: sg, scr } = stand(X, 3.6, 3.0, 0.85, { px: 800 }); X.add(sg, 5.7, 0, -0.9, -0.4);
  const H8 = heap(NX * NY * 8), owner = new Int16Array(NX * NY), cost = new Float32Array(NX * NY);
  let clr = null, ev = null, st = "idle", wp = 0, ws = 0, ver = 0, dirty = true;
  const g8 = gate(8), sel = () => own(IT, P.it) ? P.it : "sofa";
  const tvW = () => +pick(TVS, String(P.tvs), "55") * 0.0254 * 16 / Math.sqrt(337);
  const fp = (kk) => { const it = IT[kk], p = pos[kk], sw = p.q % 2 === 1; let w = sw ? it.d : it.w, d = sw ? it.w : it.d; if (kk === "table") { if (sw) w += 1.0; else d += 1.0; } return [p.x - w / 2, p.y - d / 2, p.x + w / 2, p.y + d / 2]; };
  const front = (kk, off = 0.35) => { if (kk === "ent") return ENT; if (kk === "bal") return BAL; const it = IT[kk], p = pos[kk]; if (it.ctr) return [p.x, CY - off]; const f = FW[p.q]; return [p.x + f[0] * (it.d / 2 + off), p.y + f[1] * (it.d / 2 + off)]; };
  function clampPos(kk) { const it = IT[kk], p = pos[kk]; p.q = clamp(p.q | 0, 0, 3);
    if (it.ctr) { p.q = 0; p.y = 5.3; p.x = clamp(p.x, CTR[0] + it.w / 2, CTR[2] - it.w / 2); return; }
    const r = fp(kk), hw = (r[2] - r[0]) / 2, hd = (r[3] - r[1]) / 2; p.x = clamp(p.x, hw + 0.02, W - hw - 0.02); p.y = clamp(p.y, hd + 0.02, D - hd - 0.02); }
  function place() {
    for (const kk of IK) { const it = IT[kk], p = pos[kk], m = mesh[kk]; m.position.set(p.x, it.ctr ? 0.9 : 0, -p.y); m.rotation.y = p.q * Math.PI / 2; mats[kk].emissive.copy(X.col(kk === sel() ? "#1d4ed8" : "#000000")); mats[kk].emissiveIntensity = kk === sel() ? 0.35 : 0; }
    const t = pos.table, th = t.q * Math.PI / 2, c = Math.cos(th), s = Math.sin(th);
    [[-0.35, 1], [0.35, 1], [-0.35, -1], [0.35, -1]].forEach(([lx, sz], i) => { const lz = sz * (IT.table.d / 2 + 0.12); chairs[i].position.set(t.x + lx * c + lz * s, 0, -(t.y + lx * s - lz * c)); chairs[i].rotation.y = (t.q + (sz > 0 ? 2 : 0)) * Math.PI / 2; });
    const tv = pos.tv, f = FW[tv.q], w = tvW(); scrM.scale.set(w, w, 1); scrM.position.set(tv.x + f[0] * 0.05, 0.5, -(tv.y + f[1] * 0.05)); scrM.rotation.y = tv.q * Math.PI / 2;
  }
  // тор: эзэмшигч (−2 хана/тавцан, −1 чөлөөтэй, i — тавилга), зайн талбар, A*-ын үнэ
  function grid() {
    owner.fill(-1); const fill = (r, v) => { for (let y = Math.max(0, Math.floor(r[1] / CELL)); y < Math.min(NY, Math.ceil(r[3] / CELL)); y++) for (let x = Math.max(0, Math.floor(r[0] / CELL)); x < Math.min(NX, Math.ceil(r[2] / CELL)); x++) owner[y * NX + x] = v; };
    for (let x = 0; x < NX; x++) { owner[x] = -2; owner[(NY - 1) * NX + x] = -2; } for (let y = 0; y < NY; y++) { owner[y * NX] = -2; owner[y * NX + NX - 1] = -2; }
    fill(CTR, -2); IK.forEach((kk, i) => { if (!IT[kk].ctr) fill(fp(kk), i); });
    const occ = new Uint8Array(NX * NY); for (let i = 0; i < occ.length; i++) occ[i] = owner[i] !== -1 ? 1 : 0;
    const d = edt(occ, NX, NY); clr = new Float32Array(NX * NY); for (let i = 0; i < clr.length; i++) clr[i] = occ[i] ? 0 : Math.max(0.01, d[i] - 0.5) * CELL;
    for (let i = 0; i < cost.length; i++) cost[i] = occ[i] || clr[i] < 0.25 ? Infinity : 1 + 1.5 * Math.max(0, 0.45 - clr[i]) / 0.2;
  }
  const cellOf = (p) => nearestOk(NX, NY, p[0] / CELL - 0.5, p[1] / CELL - 0.5, (i) => Number.isFinite(cost[i]), 12);
  const cxy = (i) => [(i % NX + 0.5) * CELL, (((i / NX) | 0) + 0.5) * CELL];
  const distTri = (p, A, Bp, C) => { const s = (a, b, c) => (a[0] - c[0]) * (b[1] - c[1]) - (b[0] - c[0]) * (a[1] - c[1]), d1 = s(p, A, Bp), d2 = s(p, Bp, C), d3 = s(p, C, A); if (!((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0))) return 0;
    const sd = (a, b) => { const vx = b[0] - a[0], vy = b[1] - a[1], t = clamp(((p[0] - a[0]) * vx + (p[1] - a[1]) * vy) / (vx * vx + vy * vy || 1), 0, 1); return Math.hypot(p[0] - a[0] - t * vx, p[1] - a[1] - t * vy); }; return Math.min(sd(A, Bp), sd(Bp, C), sd(C, A)); };
  const segX = (a, b, c, d) => { const o = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])); return o(a, b, c) !== o(a, b, d) && o(c, d, a) !== o(c, d, b); };
  const ovl = (a, b) => a[0] < b[2] - 0.01 && b[0] < a[2] - 0.01 && a[1] < b[3] - 0.01 && b[1] < a[3] - 0.01;
  function evaluate() {
    grid(); const e = { paths: [], pts: {} };
    const S = front("sink", 0.15), Hh = front("hob", 0.15), Fr = front("fridge", 0.15), legs = [Math.hypot(S[0] - Hh[0], S[1] - Hh[1]), Math.hypot(Hh[0] - Fr[0], Hh[1] - Fr[1]), Math.hypot(Fr[0] - S[0], Fr[1] - S[1])];
    e.tri = { legs, sum: legs[0] + legs[1] + legs[2], land: Math.abs(pos.sink.x - pos.hob.x) - (IT.sink.w + IT.hob.w) / 2 }; e.tri.ok = legs.every((l) => l >= 1.2 && l <= 2.7) && e.tri.sum <= 7.9 && e.tri.land >= 0.4;
    let walk = 0, wmin = Infinity, intr = 0;
    TR.forEach(([a, b, wt, , , thru], ti) => {
      const s = cellOf(front(a)), t = cellOf(b === "table" ? [pos.table.x, pos.table.y] : front(b)), p = s >= 0 && t >= 0 ? astar(cost, NX, NY, s, t, H8) : [];
      let L = 0; const pts = p.map(cxy); for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      let mn = Infinity, inT = 0; pts.forEach((q, i) => { const de = Math.min(Math.hypot(q[0] - pts[0][0], q[1] - pts[0][1]), Math.hypot(q[0] - pts[pts.length - 1][0], q[1] - pts[pts.length - 1][1])); if (de > 0.6) mn = Math.min(mn, 2 * clr[p[i]] + CELL / 2); if (thru && i && distTri(q, S, Hh, Fr) <= 0.5) inT += Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1]); });
      e.paths.push({ pts, L, ok: p.length > 0, mn, inT }); walk += wt * L * 2; if (Number.isFinite(mn)) wmin = Math.min(wmin, mn); intr += inT; if (!p.length) wmin = 0; void ti;
    });
    e.walk = walk; e.wmin = wmin; e.intr = intr;
    // ажлын гарц: тавцан, хөргөгчийн урдаас доош саад хүртэл
    let aisle = Infinity; for (let x = 0.35; x <= 5.05; x += 0.1) { const y0 = x <= CTR[2] ? CY : x >= pos.fridge.x - 0.35 && x <= pos.fridge.x + 0.35 ? fp("fridge")[1] : null; if (y0 == null) continue; let y = y0 - CELL / 2; const xi = Math.floor(x / CELL); while (y > 0 && owner[Math.floor(y / CELL) * NX + xi] === -1) y -= CELL / 2; aisle = Math.min(aisle, y0 - Math.max(0, y)); }
    e.aisle = aisle;
    // сандал татах зай: ширээний урт талаас гадагш
    const ti = IK.indexOf("table"), t = pos.table, tf = FW[t.q]; let pull = Infinity;
    for (const sgn of [1, -1]) for (const off of [-0.35, 0.35]) { const lat = [-tf[1], tf[0]], x0 = t.x + lat[0] * off + tf[0] * sgn * (IT.table.d / 2), y0 = t.y + lat[1] * off + tf[1] * sgn * (IT.table.d / 2); let dd = 0;
      while (dd < 2) { dd += 0.05; const xx = x0 + tf[0] * sgn * dd, yy = y0 + tf[1] * sgn * dd; if (xx <= 0 || yy <= 0 || xx >= W || yy >= D) break; const o = owner[Math.floor(yy / CELL) * NX + Math.floor(xx / CELL)]; if (o !== -1 && o !== ti) break; } pull = Math.min(pull, dd); }
    e.pull = pull;
    // ярианы бүс, кофены ширээ, ТВ
    const so = pos.sofa, ar = pos.arm, sf = FW[so.q]; e.conv = Math.hypot(so.x - ar.x, so.y - ar.y); const af = FW[ar.q]; e.convOk = e.conv >= 1.2 && e.conv <= 3.0 && (af[0] * (so.x - ar.x) + af[1] * (so.y - ar.y)) > 0;
    const sR = fp("sofa"), cR = fp("coffee"); const gapA = sf[0] ? (sf[0] > 0 ? cR[0] - sR[2] : sR[0] - cR[2]) : (sf[1] > 0 ? cR[1] - sR[3] : sR[1] - cR[3]); const latOv = sf[0] ? Math.min(sR[3], cR[3]) - Math.max(sR[1], cR[1]) : Math.min(sR[2], cR[2]) - Math.max(sR[0], cR[0]);
    e.coffee = latOv > 0.3 ? gapA : NaN; e.coffeeOk = latOv > 0.3 && gapA >= 0.35 && gapA <= 0.5;
    const seat = [so.x - sf[0] * 0.15, so.y - sf[1] * 0.15], tv = pos.tv, tvf = FW[tv.q], dv = [tv.x - seat[0], tv.y - seat[1]], dTV = Math.hypot(dv[0], dv[1]) || 1e-3;
    e.tvD = dTV; e.tvA = 2 * Math.atan(tvW() / 2 / dTV) * R2D; e.tvFace = (tvf[0] * -dv[0] + tvf[1] * -dv[1]) / dTV >= 0.85 && (sf[0] * dv[0] + sf[1] * dv[1]) / dTV >= 0.85; e.tvOk = e.tvA >= 28 && e.tvA <= 40 && e.tvFace;
    e.seat = seat;
    // давхцал: тавилга хооронд, тавцан, хаалганы бүс
    const ov = []; const rs = IK.filter((kk) => !IT[kk].ctr).map((kk) => [kk, fp(kk)]);
    for (let i = 0; i < rs.length; i++) { for (let j = i + 1; j < rs.length; j++) if (ovl(rs[i][1], rs[j][1])) ov.push(IT[rs[i][0]].n + " × " + IT[rs[j][0]].n); if (ovl(rs[i][1], CTR)) ov.push(IT[rs[i][0]].n + " × тавцан"); for (const z in ZONES) if (ovl(rs[i][1], ZONES[z])) ov.push(IT[rs[i][0]].n + " × " + (z === "ent" ? "орцны хаалга" : "тагтны хаалга")); }
    if (Math.abs(pos.sink.x - pos.hob.x) < (IT.sink.w + IT.hob.w) / 2) ov.push("угаалтуур × плита");
    let crossTV = 0; for (const p of e.paths) for (let i = 1; i < p.pts.length; i += 2) if (segX(p.pts[i - 1], p.pts[i], seat, [tv.x, tv.y])) { crossTV++; break; }
    e.ov = ov; e.crossTV = crossTV;
    e.sc = { tri: e.tri.ok ? 20 : 0, walk: e.wmin >= 0.9 - 0.05 ? 15 : 0, aisle: e.aisle >= 1.07 ? 10 : 0, pull: e.pull >= 0.9 ? 15 : 0, conv: e.convOk ? 10 : 0, cof: e.coffeeOk ? 5 : 0, tv: e.tvOk ? 15 : 0, ov: ov.length ? 0 : 10 };
    e.score = Math.max(0, Object.values(e.sc).reduce((a, b) => a + b, 0) - (e.intr > 0.5 ? 5 : 0) - Math.min(10, 5 * crossTV));
    ev = e; drawPaths(); dirty = true; return e;
  }
  function drawPaths() {
    const show = !!P.trf; ev.paths.forEach((p, i) => { lines[i].set(p.pts.map((q) => [q[0], 0.04 + i * 0.008, -q[1]])); lines[i].ln.visible = show && p.ok; });
    const S = front("sink", 0.15), Hh = front("hob", 0.15), Fr = front("fridge", 0.15); tri.set([S, Hh, Fr, S].map((q) => [q[0], 0.95, -q[1]])); tri.color(ev.tri.ok ? "#16a34a" : "#dc2626");
    const c = [(pos.sofa.x + pos.arm.x) / 2, (pos.sofa.y + pos.arm.y) / 2], r = ev.conv / 2 + 0.3, cp = []; for (let i = 0; i <= 48; i++) cp.push([c[0] + r * Math.cos(i / 48 * TAU), 0.03, -(c[1] + r * Math.sin(i / 48 * TAU))]); conv.set(cp); conv.color(ev.convOk ? "#a855f7" : "#dc2626");
    sight.set([[ev.seat[0], 1.1, -ev.seat[1]], [pos.tv.x, 0.8, -pos.tv.y]]); sight.color(ev.tvOk ? "#f59e0b" : "#dc2626");
  }
  function drawScr() {
    if (!ev) return; const e = ev;
    scr.set((c, Wc, Hc) => {
      const s = 70, x0 = 20, y0 = 48, PX = (x) => x0 + x * s, PY = (y) => y0 + (D - y) * s;
      txt(c, `Хувилбар #${ver + 1} · оноо ${e.score}/100`, 20, 24, { f: F(23), c: "#f8fafc" });
      c.fillStyle = "#e7e5e4"; c.fillRect(x0, y0, W * s, D * s); c.fillStyle = "#94a3b8"; c.fillRect(PX(CTR[0]), PY(CTR[3]), (CTR[2] - CTR[0]) * s, (CTR[3] - CTR[1]) * s);
      c.fillStyle = "rgba(239,68,68,0.3)"; for (const z of Object.values(ZONES)) c.fillRect(PX(z[0]), PY(z[3]), (z[2] - z[0]) * s, (z[3] - z[1]) * s);
      for (const kk of IK) { const r = IT[kk].ctr ? [pos[kk].x - IT[kk].w / 2, CY + 0.02, pos[kk].x + IT[kk].w / 2, D - 0.02] : fp(kk); c.fillStyle = IT[kk].c; c.globalAlpha = kk === sel() ? 1 : 0.85; c.fillRect(PX(r[0]), PY(r[3]), (r[2] - r[0]) * s, (r[3] - r[1]) * s); c.globalAlpha = 1; if (kk === sel()) { c.strokeStyle = "#2563eb"; c.lineWidth = 4; c.strokeRect(PX(r[0]), PY(r[3]), (r[2] - r[0]) * s, (r[3] - r[1]) * s); } }
      e.paths.forEach((p, i) => { if (!p.ok || !P.trf) return; c.strokeStyle = TR[i][4]; c.lineWidth = 1 + TR[i][2] / 4; c.beginPath(); p.pts.forEach((q, j) => (j ? c.lineTo(PX(q[0]), PY(q[1])) : c.moveTo(PX(q[0]), PY(q[1])))); c.stroke(); });
      const S = front("sink", 0.15), Hh = front("hob", 0.15), Fr = front("fridge", 0.15); c.strokeStyle = e.tri.ok ? "#16a34a" : "#dc2626"; c.lineWidth = 3; c.setLineDash([8, 5]); c.beginPath(); [S, Hh, Fr, S].forEach((q, j) => (j ? c.lineTo(PX(q[0]), PY(q[1])) : c.moveTo(PX(q[0]), PY(q[1])))); c.stroke(); c.setLineDash([]);
      const L2 = [[`Гурвалжин Σ ${nf(e.tri.sum, 2)} м`, e.tri.ok], [`Гарц min ${nf(e.wmin, 2)} м`, e.sc.walk > 0], [`Ажлын гарц ${nf(e.aisle, 2)} м`, e.sc.aisle > 0], [`Сандал татах ${nf(e.pull, 2)} м`, e.sc.pull > 0],
        [`Яриа ${nf(e.conv, 2)} м`, e.convOk], [`Кофе ${Number.isFinite(e.coffee) ? nf(e.coffee, 2) + " м" : "өмнө биш"}`, e.coffeeOk], [`ТВ ${nf(e.tvA, 0)}° · ${nf(e.tvD, 2)} м`, e.tvOk], [`Давхцал ${e.ov.length}`, !e.ov.length]];
      L2.forEach(([t2, ok], i) => txt(c, (ok ? "✓ " : "✗ ") + t2, 20 + (i % 2) * 385, 470 + ((i / 2) | 0) * 44, { f: F(21), c: ok ? "#86efac" : "#fca5a5", mw: 370 }));
      txt(c, `Өдрийн явах зай ${nf(e.walk, 0)} м · гурвалжинд дайрах ${nf(e.intr, 1)} м`, 20, Hc - 18, { f: F(19, 600), c: "#94a3b8", mw: Wc - 40 });
    });
  }
  function selSync() { const kk = sel(), p = pos[kk]; X.setParam("px", +p.x.toFixed(2)); X.setParam("py", +p.y.toFixed(2)); X.setParam("q", String(p.q)); place(); dirty = true; }
  function record() {
    const e = evaluate(); ver++;
    X.row([ver, `${nf(e.tri.sum, 2)} (${e.tri.legs.map((l) => nf(l, 1)).join("/")})`, +e.wmin.toFixed(2), +e.aisle.toFixed(2), +e.pull.toFixed(2), +e.conv.toFixed(2), +e.tvA.toFixed(0), Math.round(e.walk), e.ov.length, e.score]);
    X.plot(0, ver, e.score); X.plot(1, ver, +(e.walk / 10).toFixed(1));
    const fl = []; if (!e.tri.ok) fl.push(`ажлын гурвалжин (хөл 1.2–2.7 м, Σ ≤ 7.9 м, угаалтуур–плитаны хооронд ≥ 0.4 м; одоо ${e.tri.legs.map((l) => nf(l, 2)).join(" / ")})`); if (!e.sc.walk) fl.push(`гарц ≥ 0.9 м (одоо ${nf(e.wmin, 2)})`); if (!e.sc.aisle) fl.push(`ажлын гарц ≥ 1.07 м`); if (!e.sc.pull) fl.push(`сандал татах ≥ 0.9 м`);
    if (!e.convOk) fl.push("ярианы бүс 1.2–3.0 м, сандал буйдан руу харах"); if (!e.coffeeOk) fl.push("кофены ширээ буйдангийн өмнө 0.35–0.50 м"); if (!e.tvOk) fl.push(`ТВ-ийн харах өнцөг 28–40° ба харалцах (одоо ${nf(e.tvA, 0)}°)`); if (e.ov.length) fl.push("давхцал: " + e.ov.join(", "));
    X.result(`<b>Хувилбар #${ver}:</b> өдрийн нийт явах зай ${nf(e.walk, 0)} м, гурвалжинд дамжин өнгөрөх зам ${nf(e.intr, 1)} м, ТВ-ийн харах шугамыг огтлох зам ${e.crossTV}. ${fl.length ? "Засах: " + fl.join("; ") + "." : "Бүх шалгуур хангагдав."} <b>Оноо ${e.score}/100</b>`);
    X.step(e.score >= 85 ? 4 : 2); if (e.tri.ok) X.step(1);
  }
  const I = {
    title: "Тавилгын байршил: ажлын гурвалжин, хөдөлгөөний зам, функцын бүс ба харах зай",
    goal: "Нээлттэй студи байрны (гал тогоо–хоолны–зочны бүс) тавилгыг байрлуулж, <b>ажлын гурвалжин</b> (угаалтуур–плита–хөргөгч), <b>гарц</b>, <b>ажлын гарц</b>, <b>сандал татах зай</b>, <b>ярианы бүс</b>, <b>ТВ-ийн харах өнцөг</b>-ийг шалгах; өдрийн давтамжаар жигнэсэн <b>хүслийн замыг</b> (A*) тооцож гурвалжин, харах шугамыг огтлох урт, өдрийн явах зайг багасгах.",
    kit: ["Нээлттэй студи 8.0 × 5.6 м (план 1:50)", "Тавилгын каталог (хэмжээтэй)", "NKBA гал тогооны төлөвлөлтийн удирдамж", "Хөдөлгөөний урсгалын торон загвар (10 см)", "Хувилбарын харьцуулалтын хуудас"],
    theory: "<p><b>Ажлын гурвалжин (NKBA):</b> угаалтуур, плита, хөргөгчийн урд цэгүүдийн хооронд хөл бүр 1.2–2.7 м, нийлбэр ≤ 7.9 м; гурвалжинг гол хөдөлгөөн огтлохгүй; угаалтуур–плитаны хооронд ≥ 0.4 м тавцан.</p>" +
      "<p><b>Зай (сургалтын, NKBA/антропометр):</b> гарц ≥ 0.9 м, нэг тогоочийн ажлын гарц ≥ 1.07 м, ширээний ирмэгээс хана/саад хүртэл сандал татах ≥ 0.9 м, буйдан–кофены ширээ 0.35–0.50 м, ярианы бүсийн суудал хоорондын зай ≤ 3.0 м.</p>" +
      "<p><b>ТВ:</b> дэлгэцийн өргөн w = диагональ·16/√337; хэвтээ харах өнцөг θ = 2·atan(w / 2d) — SMPTE ≥ 30°, THX ≈ 36–40° (зөвшөөрөх муж 28–40°).</p>" +
      "<p><b>Хүслийн зам:</b> 10 см торонд тавилга саад, хананаас зай r &lt; 0.25 м (биеийн хагас өргөн) нүд хаалттай; A* (8 хөрш, үнэ = алхам × (1 + нарийн гарцын торгууль)). Өдрийн явах зай = Σ давтамж × 2 × L.</p>",
    safety: "Бодит байршуулалтад өндөр тавилгыг (тавиур, хөргөгч) хананд бэхэл; хаалганы эргэлтийн бүс, тагтны гарцыг чөлөөтэй үлдээ; хүнд тавилгыг хоёулаа зөө.",
    steps: ["Тавилгыг сонгож (3D-д дарж эсвэл жагсаалтаас) байрлалыг тохируулна", "Ажлын гурвалжны хөл, нийлбэрийг шалгана", "Хувилбарыг бүртгэж гарц, бүс, харах өнцгийг үнэлнэ", "Хүслийн замаар алхуулж урсгалыг ажиглана", "Оноо ≥ 85 хувилбарт хүрнэ"],
    params: [
      { k: "it", n: "Сонгосон тавилга", opts: IK.map((kk) => [kk, IT[kk].n]), v: "sofa" },
      { k: "px", n: "Байрлал x (зүүнээс)", u: "м", min: 0, max: 8, step: 0.05, v: 5.3 }, { k: "py", n: "Байрлал y (урдаас)", u: "м", min: 0, max: 5.6, step: 0.05, v: 2.6 },
      { k: "q", n: "Чиглэл (урд тал)", opts: [["0", "Урагш (өмнө)"], ["1", "Баруун (зүүнээс)"], ["2", "Хойш"], ["3", "Зүүн"]], v: "1" },
      { k: "tvs", n: "ТВ-ийн диагональ", opts: [["43", "43″"], ["55", "55″"], ["65", "65″"], ["75", "75″"]], v: "55" }, { k: "trf", n: "Хүслийн замыг харуулах", bool: true, v: true },
    ],
    actions: [{ k: "rec", n: "Хувилбар бүртгэх", pri: true, icon: "check" }, { k: "walk", n: "Хүслийн замаар алхуулах", icon: "play" }, { k: "init", n: "Анхны байрлал", icon: "reset" }],
    chart: { x: "Хувилбар #", y: "Оноо / өдрийн зай ÷10, м", type: "both", series: [{ n: "Оноо", c: "#16a34a" }, { n: "Өдрийн явах зай ÷10", c: "#2563eb" }], lines: [{ y: 85, n: "85", c: "#94a3b8" }] },
    cols: ["#", "Гурвалжин Σ (хөл), м", "Гарц min, м", "Ажлын гарц, м", "Сандал татах, м", "Яриа, м", "ТВ, °", "Өдрийн зам, м", "Давхцал", "Оноо"],
    view: { pos: [-0.4, 9.6, 12.4], target: [-0.4, 0.6, -0.2] },
    reset() { for (const kk of IK) pos[kk] = { x: IT[kk].x, y: IT[kk].y, q: IT[kk].q }; st = "idle"; ver = 0; walker.visible = false; place(); evaluate(); selSync(); X.result(null); },
    onParam(k) {
      if (k === "it") { selSync(); X.step(0); return; }
      if (k === "trf") { if (ev) drawPaths(); dirty = true; return; }
      if (k === "px" || k === "py" || k === "q") { const kk = sel(), p = pos[kk]; p.x = num(P.px, p.x, 0, W); p.y = num(P.py, p.y, 0, D); p.q = clamp(+P.q | 0, 0, 3); clampPos(kk);
        if (Math.abs(+P.px - p.x) > 0.001) X.setParam("px", +p.x.toFixed(2)); if (Math.abs(+P.py - p.y) > 0.001) X.setParam("py", +p.y.toFixed(2)); if (String(p.q) !== String(P.q)) X.setParam("q", String(p.q)); X.step(0); }
      place(); evaluate(); if (ev.tri.ok) X.step(1);
    },
    onAction(k) {
      if (k === "rec") record();
      else if (k === "walk") { if (!ev) evaluate(); st = "walk"; wp = 0; ws = 0; walker.visible = true; X.step(3); }
      else if (k === "init") { for (const kk of IK) pos[kk] = { x: IT[kk].x, y: IT[kk].y, q: IT[kk].q }; place(); evaluate(); selSync(); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (st === "walk" && ev) { const p = ev.paths[wp]; if (!p || !p.ok || p.pts.length < 2) { wp++; ws = 0; } else { ws += dt * 1.4 * 2.5; let s = ws, i = 1; for (; i < p.pts.length; i++) { const l = Math.hypot(p.pts[i][0] - p.pts[i - 1][0], p.pts[i][1] - p.pts[i - 1][1]); if (s <= l) break; s -= l; }
          if (i >= p.pts.length) { wp++; ws = 0; } else { const a = p.pts[i - 1], b = p.pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, f = s / l; walker.position.set(lerp(a[0], b[0], f), 0, -lerp(a[1], b[1], f)); walker.rotation.y = Math.atan2(b[0] - a[0], -(b[1] - a[1])); } }
        if (wp >= ev.paths.length) { st = "idle"; walker.visible = false; X.note(`Өдрийн явах зай ${nf(ev.walk, 0)} м (${TR.length} хүслийн зам, давтамжаар жигнэсэн)`); } }
      if (dirty && g8(dt)) { dirty = false; drawScr(); }
    },
    read() { const e = ev; if (!e) return []; return [["Гурвалжин Σ", nf(e.tri.sum, 2), "м"], ["Гарц min", nf(e.wmin, 2), "м"], ["Ажлын гарц", nf(e.aisle, 2), "м"], ["ТВ харах өнцөг", nf(e.tvA, 1), "°"], ["Өдрийн явах зай", nf(e.walk, 0), "м"], ["Оноо", e.score, "/100"]]; },
    busy: () => st === "walk",
    snap: () => ({ st, wp, ws: +ws.toFixed(3), ver, pos: IK.map((kk) => [kk, +pos[kk].x.toFixed(3), +pos[kk].y.toFixed(3), pos[kk].q]) }),
    load(s) {
      if (!s) return; let ch = false;
      if (Array.isArray(s.pos)) for (const r of s.pos.slice(0, 20)) { if (!Array.isArray(r) || !own(IT, r[0])) continue; const p = pos[r[0]], x = num(r[1], p.x, 0, W), y = num(r[2], p.y, 0, D), q = clamp(r[3] | 0, 0, 3); if (x !== p.x || y !== p.y || q !== p.q) { p.x = x; p.y = y; p.q = q; clampPos(r[0]); ch = true; } }
      if (ch || !ev) { place(); evaluate(); }
      ver = clamp(s.ver | 0, 0, 9999); const ns = oneOf(s.st, ["idle", "walk"], "idle"); if (ns === "walk" && st !== "walk") { wp = clamp(s.wp | 0, 0, TR.length); ws = num(s.ws, 0, 0, 100); walker.visible = true; } if (ns === "idle") walker.visible = false; st = ns; dirty = true;
    },
    dispose() { for (const l of [...lines, tri, conv, sight]) l.dispose(); B.free(); },
  };
  return I;
};

/* ======================= light — давхаргат гэрэлтүүлэг: EN 12464-1, UGR, Круйтхоф ======================= */
M.light = (X) => {
  const P = X.p, B = bag(), W = 7.2, D = 6.0, H = 2.8, k = 0.95, WP = 0.75, NGX = 25, NGY = 21, EYE = 1.2;
  // гэрэлтүүлэгч (сургалтын фотометр): I(γ) = I₀·cosⁿγ, Φ_доош = 2π·I₀/(n+1); A — гэрэлтэх нүх (м²), up — дээш урсгалын хувь
  const LT = { dl: { n: "Downlight Ø150, 1800 лм, 16 Вт, Ra 90", phi: 1800, w: 16, ne: 2, A: 0.0177, up: 0, ra: 90, drop: 0 },
    pan: { n: "LED панель 600×600 (микропризм), 3600 лм, 30 Вт, Ra 80", phi: 3600, w: 30, ne: 1.6, A: 0.36, up: 0, ra: 80, drop: 0 },
    lin: { n: "Шугаман унжлага 1.4 м (60 % доош / 40 % дээш), 4800 лм, 38 Вт, Ra 85", phi: 4800, w: 38, ne: 1.3, A: 0.098, up: 0.4, ra: 85, drop: 0.7 } };
  const RHO = { light: [0.85, 0.7, 0.3, "Цайвар (тааз 0.85 / хана 0.70 / шал 0.30)"], mid: [0.7, 0.5, 0.2, "Дунд (0.70 / 0.50 / 0.20)"], dark: [0.5, 0.3, 0.1, "Бараан (0.50 / 0.30 / 0.10)"] };
  const DESK = [[1.6, 2.4], [3.2, 2.4], [1.6, 3.2], [3.2, 3.2]], DW = 1.6, DD = 0.8, ART = [W / 2, D, 1.5], NSP = 32;
  // Круйтхофын тав тухын муж (сургалтын, 1941 муруйгаас уншсан): K → [доод, дээд] лк
  const KRU = [[2700, 30, 350], [3000, 50, 600], [3500, 100, 1200], [4000, 150, 2500], [5000, 250, 8000], [6500, 400, 30000]];
  const kru = (K) => { let i = 0; while (i < KRU.length - 2 && K > KRU[i + 1][0]) i++; const a = KRU[i], b = KRU[i + 1], t = clamp((K - a[0]) / (b[0] - a[0]), 0, 1); return [Math.pow(10, lerp(Math.log10(a[1]), Math.log10(b[1]), t)), Math.pow(10, lerp(Math.log10(a[2]), Math.log10(b[2]), t))]; };
  const rg = new T.Group(); rg.scale.setScalar(k); rg.position.set(-1.9 - W * k / 2, 0, D * k / 2); X.g.add(rg);
  const ctx2 = B(ctex(floorCv("carpet", "#8a8f98", "#6b7280", { n: 6 }))); ctx2.wrapS = ctx2.wrapT = T.RepeatWrapping; ctx2.repeat.set(2, 2);
  const wallM = B(mtl(X, "#e7e5e4", { r: 0.92 })), flM = B(mtl(X, "#ffffff", { r: 0.95, map: ctx2 }));
  const sh = roomShell(W, D, H, { w: [{ u0: 4.6, u1: 5.5, y0: 0, y1: 2.1 }] }, { wall: wallM, floor: flM }); rg.add(sh.g); sh.M.ceil.visible = false; for (const kk of ["n", "s", "w", "e", "floor", "ceil"]) B(sh.M[kk].geometry);
  const dkG = B(fgeo("desk", DW, DD, 0.75)), chG = B(fgeo("chair", 0.48, 0.48)), dkM = B(mtl(X, "#f5f5f4", { r: 0.6 })), chM = B(mtl(X, "#1f2937", { r: 0.7 }));
  DESK.forEach(([x, y], i) => { const d = new T.Mesh(dkG, dkM); d.position.set(x, 0, -y); d.rotation.y = i < 2 ? 0 : Math.PI; rg.add(d); X.tag(d, "Ажлын байр: ажлын талбай 1.6 × 0.8 м (Ē ≥ 500 лк, U₀ ≥ 0.60)"); const c = new T.Mesh(chG, chM); c.position.set(x, 0, -(y + (i < 2 ? -0.65 : 0.65))); c.rotation.y = i < 2 ? Math.PI : 0; rg.add(c); });
  const tlG = B(mergeG([cylG(0.08, 0.02), cylG(0.012, 0.42, 0, 0.02, 0), cylG(0.07, 0.08, 0, 0.42, 0, 12, 0.04)])), tlM = B(mtl(X, "#334155", { r: 0.4, m: 0.4 })), tlamps = DESK.map(([x, y], i) => { const m = new T.Mesh(tlG, tlM); m.position.set(x + 0.55, WP, -(y + (i < 2 ? 0.25 : -0.25))); rg.add(m); return m; });
  const [acv, ac] = canvas(256, 160); { const g = ac.createLinearGradient(0, 0, 256, 160); g.addColorStop(0, "#1e3a8a"); g.addColorStop(0.5, "#b45309"); g.addColorStop(1, "#be123c"); ac.fillStyle = g; ac.fillRect(0, 0, 256, 160); const r = rng(5); for (let i = 0; i < 24; i++) { ac.fillStyle = ["#fde68a", "#f8fafc", "#0f172a", "#16a34a"][i % 4]; ac.globalAlpha = 0.6; ac.beginPath(); ac.arc(r() * 256, r() * 160, 6 + r() * 26, 0, TAU); ac.fill(); } ac.globalAlpha = 1; }
  const art = new T.Mesh(B(boxG(1.6, 1.0, 0.04)), [B(mtl(X, "#111827")), B(mtl(X, "#111827")), B(mtl(X, "#111827")), B(mtl(X, "#111827")), B(mtl(X, "#ffffff", { r: 0.6, map: B(ctex(acv)) })), B(mtl(X, "#111827"))]); art.position.set(ART[0], ART[2] - 0.5, -(D - 0.03)); rg.add(art); X.tag(art, "Уран зураг — өргөлтийн гэрэлтүүлэг (харьцаа 3:1–10:1)");
  const MAXL = 36, lumG = { dl: B(cylG(0.1, 0.04, 0, -0.04, 0, 20)), pan: B(boxG(0.6, 0.04, 0.6, 0, -0.04)), lin: B(boxG(1.4, 0.06, 0.07, 0, -0.06)) };
  const lumM = B(mtl(X, "#ffffff", { e: "#ffffff", ei: 1.2, r: 0.3 })), lums = {}; for (const t in lumG) lums[t] = imesh(X, lumG[t], lumM, MAXL, rg);
  const cab = imesh(X, B(cylG(0.006, 1, 0, 0, 0, 4)), B(mtl(X, "#111827")), MAXL, rg);
  const trackM = new T.Mesh(B(boxG(2.0, 0.04, 0.04)), B(mtl(X, "#1f2937", { m: 0.5 }))); trackM.position.set(W / 2, H - 0.04, -(D - 1.2)); rg.add(trackM);
  const spotG = B(cylG(0.045, 0.14, 0, -0.07, 0, 12)), spotM = B(mtl(X, "#111827", { r: 0.4, m: 0.5, e: "#fde68a", ei: 0.4 })), spots = [0, 1, 2].map(() => { const m = new T.Mesh(spotG, spotM); rg.add(m); return m; });
  const coneM = B(basic(X, "#fde68a", { op: 0.12, add: true })), cones = [0, 1, 2].map(() => { const g = new T.ConeGeometry(1, 1, 20, 1, true); g.translate(0, -0.5, 0); const m = new T.Mesh(B(g), coneM); rg.add(m); return m; });
  const fcG = B(new T.PlaneGeometry(W, D, NGX - 1, NGY - 1)); fcG.rotateX(-Math.PI / 2); fcG.translate(W / 2, WP + 0.005, -D / 2); fcG.setAttribute("color", new T.BufferAttribute(new Float32Array(NGX * NGY * 3), 3));
  const fcMesh = new T.Mesh(fcG, B(new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false, side: T.DoubleSide }))); rg.add(fcMesh); X.tag(fcMesh, "Ажлын хавтгай (0.75 м) — гэрэлтүүлгийн хуурамч өнгө");
  const NWX = 16, NWY = 8, fwG = B(new T.PlaneGeometry(W, H, NWX - 1, NWY - 1)); fwG.translate(W / 2, H / 2, -D + 0.008); fwG.setAttribute("color", new T.BufferAttribute(new Float32Array(NWX * NWY * 3), 3));
  const fwMesh = new T.Mesh(fwG, fcMesh.material); rg.add(fwMesh);
  const amb = new T.PointLight(0xffffff, 0.5, 40, 1), spl = new T.SpotLight(0xffffff, 0, 30, 0.22, 0.4, 1); X.g.add(amb); X.g.add(spl); X.g.add(spl.target);
  const { g: sg, scr } = stand(X, 3.6, 3.0, 0.85, { px: 800 }); X.add(sg, 5.6, 0, -0.9, -0.4);
  let L = [], E = new Float32Array(NGX * NGY), Ed = new Float32Array(NGX * NGY), res = null, st = "idle", rev = NGY, acc = 0, dirty = true;
  const g8 = gate(8), lt = () => pick(LT, P.lum, "dl"), rho = () => pick(RHO, P.rho, "mid");
  // гэрэлтүүлэгчдийн жагсаалт: {x, y, z, I0, n, up, dir (зөвхөн спот)}
  function lumList() {
    const t = lt(), nx = clamp(+P.nx | 0, 1, 6), ny = clamp(+P.ny | 0, 1, 6), f = +P.mf * +P.dim / 100, out = [], z = H - t.drop - 0.03;
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) out.push({ x: W * (i + 0.5) / nx, y: D * (j + 0.5) / ny, z, I0: t.phi * (1 - t.up) * f * (t.ne + 1) / TAU, Iu: t.phi * t.up * f * (t.ne + 1) / TAU, n: t.ne, A: t.A, amb: 1 });
    if (P.task) for (const [x, y] of DESK) out.push({ x: x + 0.55, y, z: WP + 0.45, I0: 500 * f * 5 / TAU, Iu: 0, n: 4, A: 0.015, amb: 0 });
    const ns = clamp(+P.spots | 0, 0, 3);
    for (let i = 0; i < ns; i++) { const x = W / 2 + (i - (ns - 1) / 2) * 0.6, y = D - 1.2, zz = H - 0.12, dx = ART[0] - x, dy = ART[1] - y, dz = ART[2] - zz, dl = Math.hypot(dx, dy, dz); out.push({ x, y, z: zz, I0: 900 * +P.mf * (NSP + 1) / TAU, Iu: 0, n: NSP, A: 0.006, amb: 0, dir: [dx / dl, dy / dl, dz / dl] }); }
    return out;
  }
  // гэрлийн хүч I зүг рүү (vx, vy, vz — гэрэлтүүлэгчээс цэг рүү нэгж вектор)
  const Iof = (l, vx, vy, vz) => { if (l.dir) { const c = vx * l.dir[0] + vy * l.dir[1] + vz * l.dir[2]; return c > 0 ? l.I0 * Math.pow(c, l.n) : 0; } return vz < 0 ? l.I0 * Math.pow(-vz, l.n) : l.Iu > 0 && vz > 0 ? l.Iu * Math.pow(vz, l.n) : 0; };
  // цэг (px, py, pz) дээрх гэрэлтүүлэг: гадаргуугийн нормаль (nx, ny, nz)
  function Ept(px, py, pz, nx, ny, nz, only) { let e = 0; for (const l of L) { if (only === "amb" && !l.amb) continue; const dx = px - l.x, dy = py - l.y, dz = pz - l.z, d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2) || 1e-6, ci = -(dx * nx + dy * ny + dz * nz) / d; if (ci <= 0) continue; e += Iof(l, dx / d, dy / d, dz / d) * ci / d2; } return e; }
  function compute() {
    L = lumList(); const [rc, rw, rf] = rho(), Af = W * D, Aw = 2 * (W + D) * H, S = 2 * Af + Aw, rb = (rc * Af + rw * Aw + rf * Af) / S;
    let Fd = 0, Fu = 0, Fs = 0; for (const l of L) { const fd = TAU * l.I0 / (l.n + 1); if (l.dir) Fs += fd; else { Fd += fd; Fu += TAU * l.Iu / (l.n + 1); } }
    const Eind = (Fd * (0.75 * rf + 0.25 * rw) + Fu * rc + Fs * rw) / (S * (1 - rb));
    for (let j = 0; j < NGY; j++) for (let i = 0; i < NGX; i++) { const x = W * i / (NGX - 1), y = D * j / (NGY - 1), ed = Ept(x, y, WP, 0, 0, 1); Ed[j * NGX + i] = ed; E[j * NGX + i] = ed + Eind; }
    const zone = (f) => { let s = 0, n = 0, mn = Infinity; for (let j = 0; j < NGY; j++) for (let i = 0; i < NGX; i++) { const x = W * i / (NGX - 1), y = D * j / (NGY - 1); if (!f(x, y)) continue; const v = E[j * NGX + i]; s += v; n++; mn = Math.min(mn, v); } const m = n ? s / n : 0; return { m, u: m > 0 ? mn / m : 0, n }; };
    const inDesk = (x, y, g = 0) => DESK.some(([dx, dy]) => Math.abs(x - dx) <= DW / 2 + g && Math.abs(y - dy) <= DD / 2 + g);
    const task = zone((x, y) => inDesk(x, y)), sur = zone((x, y) => inDesk(x, y, 0.5) && !inDesk(x, y)), bg = zone((x, y) => !inDesk(x, y, 0.5) && x > 0.5 && y > 0.5 && x < W - 0.5 && y < D - 0.5);
    // хана (4), тааз, цилиндр
    let ws = 0, wn = 0, wmin = Infinity; const wall = (ax, ay, bx, by, nx2, ny2) => { for (let a = 0; a < 8; a++) for (let h = 0; h < 5; h++) { const t = (a + 0.5) / 8, x = lerp(ax, bx, t), y = lerp(ay, by, t), z = 0.3 + h * 0.5, v = Ept(x, y, z, nx2, ny2, 0) + Eind; ws += v; wn++; wmin = Math.min(wmin, v); } };
    wall(0, D, W, D, 0, -1); wall(0, 0, W, 0, 0, 1); wall(0, 0, 0, D, 1, 0); wall(W, 0, W, D, -1, 0);
    let cs = 0, cn = 0, cmin = Infinity; for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) { const v = Ept(W * (i + 0.5) / 6, D * (j + 0.5) / 5, H - 0.01, 0, 0, -1) + Eind; cs += v; cn++; cmin = Math.min(cmin, v); }
    let zs = 0, zn = 0, zmin = Infinity; for (let x = 0.8; x < W - 0.5; x += 0.6) for (let y = 0.8; y < D - 0.5; y += 0.6) { let e = 0; for (const l of L) { const dx = x - l.x, dy = y - l.y, dz = EYE - l.z, d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2) || 1e-6; e += Iof(l, dx / d, dy / d, dz / d) * Math.sqrt(dx * dx + dy * dy) / d / (Math.PI * d2); } e += Eind; zs += e; zn++; zmin = Math.min(zmin, e); }
    const Ew = ws / wn, Ec = cs / cn, Ez = zs / zn;
    // UGR: ажиглагч баруун хананы дунд (0.6, D/2, 1.2), харц +x
    const Lb = Math.max(Eind, 1) / Math.PI; let sum = 0;
    for (const l of L) { if (l.dir || !l.amb) continue; const R = l.x - 0.6, Tt = l.y - D / 2, Hh = l.z - EYE; if (R <= 0.05 || Hh <= 0.05) continue; const dist = Math.hypot(R, Tt, Hh), sg2 = Math.acos(clamp(R / dist, -1, 1)) * R2D, ta = Math.atan2(Math.abs(Tt), Hh) * R2D;
      const lnp = (35.2 - 0.31889 * ta - 1.22 * Math.exp(-2 * ta / 9)) * 1e-3 * sg2 + (21 + 0.26667 * ta - 0.002963 * ta * ta) * 1e-5 * sg2 * sg2, p = Math.max(1, Math.exp(lnp));
      const cg = Hh / dist, I = l.I0 * Math.pow(cg, l.n), Ap = l.A * cg; if (Ap <= 1e-6) continue; const Lum = I / Ap, om = Ap / (dist * dist); sum += Lum * Lum * om / (p * p); }
    const ugr = sum > 0 ? clamp(8 * Math.log10(0.25 / Lb * sum), 5, 40) : 5;
    const Eart = Ept(ART[0], ART[1] - 0.01, ART[2], 0, -1, 0) + Eind, ratio = Eart / Math.max(Ew, 1);
    const t = lt(), nAmb = clamp(+P.nx | 0, 1, 6) * clamp(+P.ny | 0, 1, 6), Pw = nAmb * t.w * (0.1 + 0.9 * +P.dim / 100) + (P.task ? 4 * 6 : 0) + clamp(+P.spots | 0, 0, 3) * 10, lpd = Pw / Af, [klo, khi] = kru(+P.cct);
    const ok = { task: task.m >= 500, u: task.u >= 0.6, sur: sur.m >= 300 && sur.u >= 0.4, bg: bg.m >= 100 && bg.u >= 0.1, wall: Ew >= 50 && wmin / Ew >= 0.1, ceil: Ec >= 30 && cmin / Ec >= 0.1, ez: Ez >= 150, ugr: ugr <= 19, kru: task.m >= klo && task.m <= khi, acc: ratio >= 3 && ratio <= 10, lpd: lpd <= 8 };
    const W8 = { task: 15, u: 10, sur: 10, bg: 5, wall: 5, ceil: 5, ez: 10, ugr: 15, kru: 10, acc: 5, lpd: 10 }; let score = 0; for (const kk in ok) if (ok[kk]) score += W8[kk];
    res = { task, sur, bg, Ew, Ec, Ez, ugr, ratio, Eart, lpd, Pw, Eind, rb, ok, score, klo, khi, Phi: (Fd + Fu + Fs) / Math.max(+P.mf, 0.01) };
    rgbE(); place(); dirty = true; return res;
  }
  function rgbE(rows = NGY) {
    const ca = fcG.attributes.color; for (let j = 0; j < NGY; j++) for (let i = 0; i < NGX; i++) { const vi = (NGY - 1 - j) * NGX + i, c = j < rows ? heatHex(E[j * NGX + i] / 1000, ["#1e3a8a", "#0ea5e9", "#22c55e", "#facc15", "#ef4444"]) : [40, 40, 40]; ca.setXYZ(vi, s2l(c[0]), s2l(c[1]), s2l(c[2])); }
    ca.needsUpdate = true;
    const cw = fwG.attributes.color; for (let j = 0; j < NWY; j++) for (let i = 0; i < NWX; i++) { const x = W * i / (NWX - 1), z = H * (1 - j / (NWY - 1)), v = Ept(x, D - 0.01, z, 0, -1, 0) + (res ? res.Eind : 0), c = heatHex(v / 1000, ["#1e3a8a", "#0ea5e9", "#22c55e", "#facc15", "#ef4444"]); cw.setXYZ(j * NWX + i, s2l(c[0]), s2l(c[1]), s2l(c[2])); }
    cw.needsUpdate = true;
  }
  function place() {
    const t = P.lum, K = +P.cct; for (const tt in lums) { const im = lums[tt]; let n = 0; for (const l of L) if (l.amb && tt === t) put(im, n++, l.x, l.z + (lt().drop ? 0 : 0.03), -l.y); for (let i = n; i < MAXL; i++) hide(im, i); im.instanceMatrix.needsUpdate = true; }
    let n = 0; if (lt().drop) for (const l of L) if (l.amb) put(cab, n++, l.x, l.z, -l.y, 1, lt().drop + 0.03, 1); for (let i = n; i < MAXL; i++) hide(cab, i); cab.instanceMatrix.needsUpdate = true;
    lumM.emissive.copy(X.col(cctHex(K))); lumM.emissiveIntensity = 0.3 + 1.2 * +P.dim / 100; tlamps.forEach((m) => (m.visible = !!P.task));
    const sp = L.filter((l) => l.dir); spots.forEach((m, i) => { const l = sp[i]; m.visible = cones[i].visible = !!l; if (!l) return; m.position.set(l.x, l.z + 0.08, -l.y); _v.set(l.dir[0], l.dir[2], -l.dir[1]); m.quaternion.setFromUnitVectors(_v2.set(0, -1, 0), _v);
      const dl = Math.hypot(ART[0] - l.x, ART[1] - l.y, ART[2] - l.z), r = dl * Math.tan(14 * D2R); cones[i].position.set(l.x, l.z, -l.y); cones[i].quaternion.copy(m.quaternion); cones[i].scale.set(r, dl, r); });
    rg.updateMatrixWorld(true); amb.color.copy(X.col(cctHex(K))); amb.intensity = 0.25 + 0.6 * clamp((res?.task.m || 300) / 600, 0, 1.2); _v.set(W / 2, H - 0.4, -D / 2); amb.position.copy(rg.localToWorld(_v));
    spl.color.copy(X.col(cctHex(3000))); spl.intensity = sp.length * 0.6; if (sp.length) { spl.position.copy(rg.localToWorld(_v.set(W / 2, H - 0.1, -(D - 1.2)))); spl.target.position.copy(rg.localToWorld(_v.set(ART[0], ART[2], -(D - 0.05)))); spl.target.updateMatrixWorld(); }
    fcMesh.visible = fwMesh.visible = !!P.fc;
  }
  function profile() { const j = Math.round(2.8 / D * (NGY - 1)); X.plotSet(0, Array.from({ length: NGX }, (_, i) => [+(W * i / (NGX - 1)).toFixed(2), Math.round(E[j * NGX + i])])); X.plotSet(1, Array.from({ length: NGX }, (_, i) => [+(W * i / (NGX - 1)).toFixed(2), Math.round(Ed[j * NGX + i])])); }
  function lumen() {
    const t = lt(), hm = H - t.drop - WP, K = W * D / (hm * (W + D)), [rc, rw] = rho(), UF = clamp(0.38 + 0.14 * Math.log(K) + 0.25 * (rc - 0.5) + 0.2 * (rw - 0.4) + (t.up ? -0.06 : 0), 0.25, 0.9);
    const N = Math.ceil(500 * W * D / (t.phi * UF * +P.mf)); let best = [1, 1], bd = 1e9; for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) { const d = Math.abs(a * b - N) * 2 + Math.abs(W / a - D / b) + (a * b < N ? 3 : 0); if (d < bd) { bd = d; best = [a, b]; } }
    X.setParam("nx", best[0]); X.setParam("ny", best[1]); X.setParam("dim", 100); compute(); profile();
    X.note(`Люмены арга: K = ${nf(K, 2)}, UF ≈ ${nf(UF, 2)}, N = Ē·A/(Φ·UF·MF) = ${N} → тор ${best[0]}×${best[1]}`); X.step(0);
  }
  function drawScr() {
    if (!res) return; const r = res;
    scr.set((c, Wc, Hc) => {
      txt(c, `${lt().n.split(",")[0]} · ${+P.cct} K · ${clamp(+P.nx | 0, 1, 6)}×${clamp(+P.ny | 0, 1, 6)}`, 18, 26, { f: F(22), c: "#f8fafc", mw: Wc - 36 });
      const rows = [["Ē ажлын талбай", `${nf(r.task.m, 0)} лк · U₀ ${nf(r.task.u, 2)}`, r.ok.task && r.ok.u], ["Ē ойр орчин", `${nf(r.sur.m, 0)} лк · U₀ ${nf(r.sur.u, 2)}`, r.ok.sur], ["Ē арын бүс", `${nf(r.bg.m, 0)} лк · U₀ ${nf(r.bg.u, 2)}`, r.ok.bg],
        ["Ē хана / тааз", `${nf(r.Ew, 0)} / ${nf(r.Ec, 0)} лк`, r.ok.wall && r.ok.ceil], ["Ē_z цилиндр (1.2 м)", `${nf(r.Ez, 0)} лк`, r.ok.ez], ["UGR (ажиглагч)", nf(r.ugr, 1), r.ok.ugr], ["Өргөлт E_зураг/E_хана", `${nf(r.ratio, 1)} : 1`, r.ok.acc], ["Чадлын нягт", `${nf(r.lpd, 1)} Вт/м²`, r.ok.lpd]];
      rows.forEach(([a, b, ok], i) => { const y = 64 + i * 40; txt(c, a, 18, y, { f: F(20, 600), c: "#94a3b8" }); txt(c, b, 470, y, { f: F(21), c: ok ? "#86efac" : "#fca5a5", a: "right", mw: 210 }); });
      // Круйтхофын муж
      const band = KRU.map((q) => [q[0], Math.log10(q[1]), Math.log10(q[2])]); mini(c, 490, 50, 290, 290, [{ pts: [[+P.cct, Math.log10(Math.max(1, r.task.m))]], c: r.ok.kru ? "#22c55e" : "#ef4444", dot: 9 }], [2500, 6700], [1, 4.6], { band, xl: "K", yl: "lg E" });
      txt(c, "Круйтхофын муж", 500, 362, { f: F(18, 600), c: "#94a3b8" });
      txt(c, `Оноо ${r.score}/100 · Ra ${lt().ra} · MF ${nf(+P.mf, 2)}`, 18, 400, { f: F(22), c: "#f8fafc" });
      txt(c, `Шууд бус Ē ≈ ${nf(r.Eind, 0)} лк (ρ̄ = ${nf(r.rb, 2)}) · Φ = ${grp(r.Phi)} лм`, 18, 440, { f: F(19, 600), c: "#94a3b8", mw: Wc - 36 });
      const lg = ["#1e3a8a", "#0ea5e9", "#22c55e", "#facc15", "#ef4444"]; lg.forEach((h, i) => { c.fillStyle = h; c.fillRect(18 + i * 150, 480, 150, 22); }); [0, 250, 500, 750, 1000].forEach((v, i) => txt(c, String(v), 18 + i * 150, 522, { f: F(17, 600), c: "#cbd5e1", a: i ? "center" : "left" })); txt(c, "лк", Wc - 30, 522, { f: F(17, 600), c: "#cbd5e1" });
    });
  }
  const CH = { x: "x, м (ширээний дунд шугам y = 2.8 м)", y: "Ē, лк", type: "line", series: [{ n: "Нийт (шууд + ойсон)", c: "#2563eb" }, { n: "Шууд", c: "#94a3b8" }], lines: [{ y: 500, n: "500 лк", c: "#16a34a" }, { y: 300, n: "300 лк", c: "#f59e0b" }] };
  const I = {
    title: "Интерьерийн давхаргат гэрэлтүүлэг: EN 12464-1 бүсүүд, UGR, цилиндр гэрэлтүүлэг, Круйтхофын муж",
    goal: "Оффис-студийн <b>ерөнхий, ажлын, өргөлтийн</b> гэрэлтүүлгийг төлөвлөх: гэрэлтүүлэгчийн төрөл, тор, өнгөний температур, бүдгэрүүлэлтийг сонгож <b>цэгээр тооцох</b> аргаар EN 12464-1:2021-ийн ажлын талбай / ойр орчин / арын бүсийн Ē ба U₀, хана-таазны гэрэлтүүлэг, <b>цилиндр гэрэлтүүлэг Ē_z</b>, <b>UGR</b>-ийг шалгах; <b>Круйтхофын</b> тав тухын муж, уран зургийн <b>өргөлтийн харьцаа</b>, <b>чадлын нягт</b>-ыг тэнцвэржүүлэх.",
    kit: ["Гэрэлтүүлэгчийн фотометрийн өгөгдөл (LDT/IES, cosⁿ загвар)", "Люксметр (V(λ) засвартай), цилиндр гэрэлтүүлгийн толгой", "Оффис-студи 7.2 × 6.0 × 2.8 м", "Трек спот 24° × 3", "Бүдгэрүүлэгч (DALI)"],
    theory: "<p><b>Цэгээр тооцох:</b> E = Σ I(γ)·cos ε / d², I(γ) = I₀·cosⁿγ, I₀ = Φ·(n+1)/(2π)·MF·бүдгэрүүлэлт. Ойсон бүрэлдэхүүн (интегралч бөмбөрцөг): E<sub>ind</sub> = Φ<sub>1</sub> / (S·(1 − ρ̄)), Φ<sub>1</sub> — анхны ойлт.</p>" +
      "<p><b>EN 12464-1:2021 (оффис, бичих/унших):</b> ажлын талбай Ē ≥ 500 лк, U₀ ≥ 0.60; ойр орчин (0.5 м зурвас) ≥ 300 лк, U₀ ≥ 0.40; арын бүс ≥ 100 лк, U₀ ≥ 0.10; хана ≥ 50 лк, тааз ≥ 30 лк (U₀ ≥ 0.10); харилцаа чухал газарт Ē<sub>z</sub> ≥ 150 лк; UGR<sub>L</sub> ≤ 19; Ra ≥ 80.</p>" +
      "<p><b>Цилиндр гэрэлтүүлэг:</b> E<sub>z</sub> = Σ I·sin ε / (π·d²) — нүүр царайны загварчлал. <b>UGR</b> = 8·lg(0.25/L<sub>b</sub> · Σ L²ω/p²), L<sub>b</sub> = E<sub>ind</sub>/π, p — Гутын байрлалын индекс (CIE 117).</p>" +
      "<p><b>Круйтхоф:</b> бага гэрэлтүүлэгт дулаан (2700–3000 K), их гэрэлтүүлэгт хүйтэн гэрэл тав тухтай. <b>Өргөлт:</b> E<sub>зураг</sub>/E<sub>хана</sub> 3:1–10:1. <b>Чадлын нягт</b> ≤ 8 Вт/м² (сургалтын).</p>",
    safety: "Гэрэлтүүлэгчийг цахилгааны тасархай дээр (ажлын хэлхээг салгаж) суурилуул; шатаар ажиллахад хоёр хүн; спот гэрэл рүү шууд бүү хар; LED драйверын халуун гадаргуу.",
    steps: ["Люмены аргаар урьдчилсан тоог тогтооно", "Цэгээр тооцож ажлын талбай, ойр орчин, арын бүсийн Ē ба U₀-г шалгана", "UGR, Ē_z, хана-таазны гэрэлтүүлгийг шалгана", "Өнгөний температур (Круйтхоф), өргөлтийн харьцааг тохируулна", "Чадлын нягтыг багасгаж оноо ≥ 85 болгоно"],
    params: [
      { k: "lum", n: "Ерөнхий гэрэлтүүлэгч", opts: Object.keys(LT).map((kk) => [kk, LT[kk].n]), v: "dl" },
      { k: "nx", n: "Тор: эгнээ (x)", min: 1, max: 6, step: 1, v: 3 }, { k: "ny", n: "Тор: багана (y)", min: 1, max: 6, step: 1, v: 3 },
      { k: "cct", n: "Өнгөний температур", opts: [2700, 3000, 3500, 4000, 5000, 6500].map((K) => [K, K + " K"]), v: 4000 },
      { k: "dim", n: "Бүдгэрүүлэлт", u: "%", min: 20, max: 100, step: 5, v: 100 }, { k: "mf", n: "Засвар үйлчилгээний коэфф. MF", min: 0.6, max: 0.95, step: 0.05, v: 0.8 },
      { k: "rho", n: "Гадаргуугийн ойлт", opts: Object.keys(RHO).map((kk) => [kk, RHO[kk][3]]), v: "mid" },
      { k: "spots", n: "Өргөлтийн спот (24°)", min: 0, max: 3, step: 1, v: 0 }, { k: "task", n: "Ширээний гэрэл (500 лм)", bool: true, v: false }, { k: "fc", n: "Хуурамч өнгө (ажлын хавтгай, хана)", bool: true, v: true },
    ],
    actions: [{ k: "calc", n: "Цэгээр тооцоолох", pri: true, icon: "play" }, { k: "lumen", n: "Люмены аргаар урьдчилсан тоо", icon: "bolt" }],
    chart: CH, cols: ["Гэрэлтүүлэгч", "N", "CCT, K", "Ē ажил, лк", "U₀", "Ē ойр, лк", "Ē хана/тааз", "Ē_z, лк", "UGR", "Өргөлт", "Вт/м²", "Оноо"],
    view: { pos: [-0.4, 9.6, 12.4], target: [-0.4, 0.6, -0.2] },
    reset() { st = "idle"; rev = NGY; compute(); profile(); X.result(null); },
    onParam(k) { if (k === "fc") { place(); return; } compute(); profile(); if (k === "cct" || k === "spots") X.step(3); if (k === "dim" || k === "lum") X.step(4); },
    onAction(k) {
      if (k === "calc") { compute(); st = "calc"; rev = 0; acc = 0; rgbE(0); X.step(1); }
      else if (k === "lumen") lumen();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (st === "calc") { acc += dt; if (acc >= 0.05) { acc = 0; rev = Math.min(NGY, rev + 1); rgbE(rev); }
        if (rev >= NGY) { st = "idle"; profile(); const r = res, t = lt();
          X.row([t.n.split(",")[0], clamp(+P.nx | 0, 1, 6) * clamp(+P.ny | 0, 1, 6), +P.cct, Math.round(r.task.m), +r.task.u.toFixed(2), Math.round(r.sur.m), `${Math.round(r.Ew)}/${Math.round(r.Ec)}`, Math.round(r.Ez), +r.ugr.toFixed(1), +r.ratio.toFixed(1), +r.lpd.toFixed(1), r.score]);
          const fl = Object.entries({ task: "ажлын талбай ≥ 500 лк", u: "U₀ ≥ 0.60", sur: "ойр орчин ≥ 300 лк", bg: "арын бүс ≥ 100 лк", wall: "хана ≥ 50 лк", ceil: "тааз ≥ 30 лк", ez: "Ē_z ≥ 150 лк", ugr: "UGR ≤ 19", kru: `Круйтхоф (${nf(r.klo, 0)}–${nf(r.khi, 0)} лк)`, acc: "өргөлт 3–10:1", lpd: "≤ 8 Вт/м²" }).filter(([kk]) => !r.ok[kk]).map(([, v]) => v);
          X.result(`<b>Цэгээр тооцоо:</b> Ē<sub>ажил</sub> = ${nf(r.task.m, 0)} лк (U₀ ${nf(r.task.u, 2)}), ойр орчин ${nf(r.sur.m, 0)} лк, хана ${nf(r.Ew, 0)} лк, тааз ${nf(r.Ec, 0)} лк, Ē<sub>z</sub> = ${nf(r.Ez, 0)} лк, UGR = ${nf(r.ugr, 1)}, өргөлт ${nf(r.ratio, 1)}:1, ${nf(r.lpd, 1)} Вт/м² (${nf(r.Pw, 0)} Вт). ${fl.length ? "Хангахгүй: " + fl.join(", ") + "." : "EN 12464-1-ийн бүх шалгуур хангагдав."} <b>Оноо ${r.score}/100</b>`);
          X.step(2); if (r.score >= 85) X.step(4); } }
      if (dirty && g8(dt)) { dirty = false; drawScr(); }
    },
    read() { const r = res; if (!r) return []; return [["Ē ажлын талбай", nf(r.task.m, 0), "лк"], ["U₀", nf(r.task.u, 2), ""], ["UGR", nf(r.ugr, 1), ""], ["Ē_z", nf(r.Ez, 0), "лк"], ["Чадлын нягт", nf(r.lpd, 1), "Вт/м²"], ["Оноо", r.score, "/100"]]; },
    busy: () => st === "calc",
    snap: () => ({ st, rev }),
    load(s) { if (!s) return; compute(); const ns = oneOf(s.st, ["idle", "calc"], "idle"); if (ns === "calc" && st !== "calc") { st = "calc"; rev = clamp(s.rev | 0, 0, NGY); acc = 0; rgbE(rev); } else if (ns === "idle" && st === "calc") { st = "idle"; rgbE(); } },
    dispose() { for (const l of [amb, spl, spl.target]) l.parent?.remove(l); B.free(); },
  };
  return I;
};

/* ======================= render — архитектурын визуалчлал: зам мөшгөгч, PBR, нар/тэнгэр, экспозиц ======================= */
M.render = (X) => {
  const P = X.p, B = bag(), RW = 5.0, RH = 2.7, RD = 6.0, k = 0.95, LAT = 47.9 * D2R, SKY = -2, LAMP = -3;
  const low = isLow(), PW = low ? 64 : 96, PH = low ? 40 : 60, NPIX = PW * PH, PPF = low ? 600 : 1500;
  // PBR материал (metal/rough): [нэр, sRGB суурь өнгө, metalness, roughness]
  const MT = { plaster: ["Шохойн будаг", "#e0ddd5", 0, 0.9], oak: ["Царс (лактай)", "#9c6b43", 0, 0.45], marble: ["Өнгөлсөн гантиг", "#e8e4dc", 0, 0.08], glossy: ["Гялгар хуванцар (улаан)", "#b3261e", 0, 0.15],
    concrete: ["Бетон", "#8d8a85", 0, 0.8], brass: ["Гууль", "#f5e3ac", 1, 0.3], steel: ["Зэвэрдэггүй ган (сойзолсон)", "#c4c7c7", 1, 0.35], white: ["Хэт цагаан (sRGB 255) — буруу", "#ffffff", 0, 0.5],
    velvet: ["Хар хилэн (sRGB 18) — буруу", "#121212", 0, 0.9], half: ["Хагас металл 0.5 — буруу", "#b0b0b0", 0.5, 0.4] };
  const MK = Object.keys(MT), mt = (kk) => MT[own(MT, kk) ? kk : "plaster"];
  const pbrOk = (m) => { const Yv = Yof(lin(m[1])), sR = l2s(Yv); if (m[2] > 0 && m[2] < 1) return [false, "metalness 0 эсвэл 1 байх ёстой"]; if (m[2] === 1) return Yv >= 0.45 ? [true, "металлын F0 хангалттай"] : [false, "металлын F0 хэт бага"]; return sR >= 30 && sR <= 240 ? [true, "албедо sRGB 30–240"] : [false, sR > 240 ? "албедо > 240 — энерги хадгалахгүй" : "албедо < 30 — бодит биш бараан"]; };
  const SEA = { mar: [80, "3-р сарын 21"], jun: [172, "6-р сарын 21"], sep: [264, "9-р сарын 23"], dec: [355, "12-р сарын 21"] };
  // ---- сцен (rg-ийн орон нутгийн координат, м): өрөө x 0..RW, y 0..RH, z −RD..0; цонх x = 0 хананд (урагшаа — өмнө зүг)
  const SPH = [[1.6, 0.45, -3.0, 0.45, 2], [2.6, 0.35, -2.0, 0.35, 3]], BOX = [3.7, 0, -5.6, 4.95, 0.75, -5.0], WIN = [-4.0, -2.0, 0.8, 2.4], LMP = [2.5, RH - 0.005, -3.0, 0.3], CAM = [4.3, 0, -0.6], TGT = [1.5, 1.0, -3.4];
  const rg = new T.Group(); rg.scale.setScalar(k); rg.position.set(-2.0 - RW * k / 2, 0, RD * k / 2); X.g.add(rg);
  const ptex = B(ctex(floorCv("plank", "#9c6b43", "#5b3b22", { n: 10 }))); ptex.wrapS = ptex.wrapT = T.RepeatWrapping; ptex.repeat.set(2, 2);
  const sh = roomShell(RW, RD, RH, { w: [{ u0: 2.0, u1: 4.0, y0: 0.8, y1: 2.4 }] }, { wall: B(mtl(X, "#e0ddd5", { r: 0.9 })), floor: B(mtl(X, "#ffffff", { r: 0.45, map: ptex })) }); rg.add(sh.g); sh.M.ceil.visible = false; for (const kk of ["n", "s", "w", "e", "floor", "ceil"]) B(sh.M[kk].geometry);
  const sphM = [B(new T.MeshPhysicalMaterial({ roughness: 0.5 })), B(new T.MeshPhysicalMaterial({ roughness: 0.5 }))];
  const sphs = SPH.map((s, i) => { const m = new T.Mesh(B(new T.SphereGeometry(s[3], 40, 26)), sphM[i]); m.position.set(s[0], s[1], s[2]); rg.add(m); X.tag(m, `Бөмбөрцөг ${i ? "B" : "A"} — PBR материал`); return m; });
  const cab = new T.Mesh(B(boxG(BOX[3] - BOX[0], BOX[4], BOX[5] - BOX[2], (BOX[0] + BOX[3]) / 2, 0, (BOX[2] + BOX[5]) / 2)), B(mtl(X, "#9c6b43", { r: 0.45 }))); rg.add(cab);
  const lampM = new T.Mesh(B(new T.CircleGeometry(LMP[3], 32)), B(mtl(X, "#ffffff", { e: "#ffd9a8", ei: 1.5, side: 1 }))); lampM.rotation.x = Math.PI / 2; lampM.position.set(LMP[0], LMP[1] - 0.01, LMP[2]); rg.add(lampM);
  const camG = new T.Group(); rg.add(camG); camG.add(new T.Mesh(B(boxG(0.16, 0.11, 0.09, 0, -0.055, 0.03)), B(mtl(X, "#111827", { r: 0.4 })))); const lens = new T.Mesh(B(cylG(0.035, 0.09, 0, 0, 0, 16)), B(mtl(X, "#334155", { m: 0.6, r: 0.3 }))); lens.rotation.x = -Math.PI / 2; camG.add(lens); X.tag(camG, "Виртуал камер (35 мм-ийн эквивалент)");
  const tri = pline(X, 6, "#475569", { parent: rg, seg: true }), fr = pline(X, 16, "#f59e0b", { parent: rg, seg: true }), sunL = pline(X, 2, "#facc15", { parent: rg });
  const patchG = B(new T.BufferGeometry()); patchG.setAttribute("position", new T.BufferAttribute(new Float32Array(12), 3)); patchG.setIndex([0, 1, 2, 0, 2, 3]); const patch = new T.Mesh(patchG, B(basic(X, "#fde68a", { op: 0.55, side: 1 }))); rg.add(patch);
  const sunDL = new T.DirectionalLight(0xffffff, 0), lampPL = new T.PointLight(0xffd9a8, 0, 20, 1); X.g.add(sunDL); X.g.add(sunDL.target); X.g.add(lampPL);
  const { g: sg, scr } = stand(X, 3.6, 3.0, 0.85, { px: 800 }); X.add(sg, 5.6, 0, -0.9, -0.4);
  const acc = new Float32Array(NPIX * 3), ay2 = new Float64Array(NPIX), cnt = new Uint32Array(NPIX), [icv, ic] = canvas(PW, PH), img = ic.createImageData(PW, PH), hist = new Uint32Array(32);
  const Hh = { t: 0, nx: 0, ny: 0, nz: 0 }, o3 = [0, 0, 0], dv = [0, 0, 0];
  let MATS = [], seed = 1, r = rng(1), st = "idle", pix = 0, spp = 0, n0 = 0, e0 = 0, dirty = true, stat = { clip: 0, crush: 0, Lavg: 0, noise: NaN }, sun = [0, 1, 0], sunE = 0, sunC = [1, 1, 1], sky = [0, 0, 0], lampL = [0, 0, 0], lampOn = false, alt = 0, cam = null;
  const g5 = gate(5);
  function setup() {
    const mm = (hex, m, a) => { const b = lin(hex), f0 = b.map((v) => lerp(0.04, v, m)); return { b, m, a, f0 }; };
    const A = mt(P.mA), Bm = mt(P.mB); MATS = [mm("#e0ddd5", 0, 0.9), mm("#9c6b43", 0, 0.45), mm(A[1], A[2], A[3]), mm(Bm[1], Bm[2], Bm[3]), mm("#9c6b43", 0, 0.45)];
    [A, Bm].forEach((m, i) => { sphM[i].color.copy(X.col(m[1])); sphM[i].metalness = m[2]; sphM[i].roughness = Math.max(0.04, m[3]); sphM[i].clearcoat = m[3] < 0.2 && !m[2] ? 0.6 : 0; sphM[i].needsUpdate = true; });
    // нарны байрлал (47.9° хө): δ — хазайлт, ω — цагийн өнцөг; азимут урдаас баруун тийш эерэг
    const n = SEA[own(SEA, P.sea) ? P.sea : "mar"][0], dec = 23.44 * D2R * Math.sin(TAU * (284 + n) / 365), w = 15 * D2R * (+P.hour - 12);
    const sa = Math.sin(LAT) * Math.sin(dec) + Math.cos(LAT) * Math.cos(dec) * Math.cos(w); alt = Math.asin(clamp(sa, -1, 1)); const az = Math.atan2(Math.sin(w), Math.cos(w) * Math.sin(LAT) - Math.tan(dec) * Math.cos(LAT));
    sun = [-Math.cos(alt) * Math.cos(az), Math.sin(alt), -Math.cos(alt) * Math.sin(az)];
    const sAlt = Math.sin(alt); sunE = alt > 1 * D2R ? 127500 * Math.exp(-0.21 / Math.max(sAlt, 0.05)) : 0; const c = cctRGB(lerp(2200, 5800, clamp(sAlt / 0.6, 0, 1))), cy = Yof(c); sunC = c.map((v) => v / cy);
    const Ls = alt > 0 ? 4000 * (0.3 + 0.7 * sAlt) : alt > -6 * D2R ? 200 * (alt / D2R + 6) / 6 + 0.5 : 0.5, kc = cctRGB(alt > 0 ? 9000 : 12000), ky = Yof(kc); sky = kc.map((v) => Ls * v / ky);
    lampOn = !!P.lamp; const lc = cctRGB(3000), ly = Yof(lc); lampL = lampOn ? lc.map((v) => 2250 * v / ly) : [0, 0, 0];
    // камер
    const f = +P.f, hf = Math.atan(18 / f), p = +P.tilt * D2R, cp = [CAM[0], +P.ch, CAM[2]], fx0 = TGT[0] - cp[0], fz0 = TGT[2] - cp[2], fl = Math.hypot(fx0, fz0) || 1, fw = [fx0 / fl, 0, fz0 / fl], rt = [-fw[2], 0, fw[0]];
    const sh2 = !!P.shift, cpv = Math.cos(p), spv = Math.sin(p);
    cam = { p: cp, th: Math.tan(hf), tv: Math.tan(hf) / (PW / PH), rt, fw: sh2 ? fw : [fw[0] * cpv, spv, fw[2] * cpv], up: sh2 ? [0, 1, 0] : [-fw[0] * spv, cpv, -fw[2] * spv], off: sh2 ? Math.tan(p) : 0, hf, kap: sh2 ? 0 : Math.atan(Math.tan(hf) * Math.tan(Math.abs(p))) * R2D };
    place();
  }
  function place() {
    rg.updateMatrixWorld(true); const c = cam; camG.position.set(c.p[0], c.p[1], c.p[2]); camG.lookAt(rg.localToWorld(_v.set(c.p[0] + c.fw[0] - c.up[0] * c.off * 0, c.p[1] + c.fw[1], c.p[2] + c.fw[2])));
    tri.set([[c.p[0], c.p[1] - 0.1, c.p[2]], [c.p[0] - 0.3, 0, c.p[2] + 0.25], [c.p[0], c.p[1] - 0.1, c.p[2]], [c.p[0] + 0.3, 0, c.p[2] + 0.25], [c.p[0], c.p[1] - 0.1, c.p[2]], [c.p[0], 0, c.p[2] - 0.32]]);
    const dd = 1.4, cn = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { const u = a * c.th, v = b * c.tv + c.off; return [c.p[0] + dd * (c.fw[0] + u * c.rt[0] + v * c.up[0]), c.p[1] + dd * (c.fw[1] + v * c.up[1]), c.p[2] + dd * (c.fw[2] + u * c.rt[2] + v * c.up[2])]; });
    const s = []; for (let i = 0; i < 4; i++) { s.push(c.p, cn[i], cn[i], cn[(i + 1) % 4]); } fr.set(s);
    const wc = [0, 1.6, -3.0]; sunL.set([wc, [wc[0] + sun[0] * 2.5, wc[1] + sun[1] * 2.5, wc[2] + sun[2] * 2.5]]); sunL.ln.visible = sunE > 0;
    // нарны толбо: цонхны 4 буланг −s чиглэлд шал (y = 0) хүртэл
    const pa = patchG.attributes.position; let ok = sunE > 0 && sun[0] < -0.02 && sun[1] > 0.02; [[WIN[0], WIN[2]], [WIN[1], WIN[2]], [WIN[1], WIN[3]], [WIN[0], WIN[3]]].forEach(([z, y], i) => { const t = y / sun[1], x = -sun[0] * t, zz = z - sun[2] * t; pa.setXYZ(i, Math.min(x, RW), 0.006, clamp(zz, -RD, 0)); });
    pa.needsUpdate = true; patchG.computeBoundingSphere(); patch.visible = ok;
    _v.set(sun[0], sun[1], sun[2]); sunDL.position.copy(rg.localToWorld(_v2.set(2.5 + sun[0] * 10, sun[1] * 10, -3 + sun[2] * 10))); sunDL.target.position.copy(rg.localToWorld(_v2.set(2.5, 0, -3))); sunDL.target.updateMatrixWorld(); sunDL.intensity = sunE > 0 ? 0.6 * clamp(sunE / 80000, 0, 1) : 0; sunDL.color.copy(X.col(rgbHex(...sunC.map((v) => l2s(v / Math.max(...sunC))))));
    lampPL.position.copy(rg.localToWorld(_v.set(LMP[0], LMP[1] - 0.2, LMP[2]))); lampPL.intensity = lampOn ? 0.7 : 0; lampM.material.emissiveIntensity = lampOn ? 1.6 : 0.05;
  }
  function clearAcc() { acc.fill(0); ay2.fill(0); cnt.fill(0); pix = 0; spp = 0; n0 = 0; e0 = 0; stat.noise = NaN; r = rng(seed); dirty = true; }
  function hit(ox, oy, oz, dx, dy, dz, shadow) {
    let tb, m, nx = 0, ny = 0, nz = 0;
    const tx = dx > 0 ? (RW - ox) / dx : dx < 0 ? -ox / dx : Infinity, ty = dy > 0 ? (RH - oy) / dy : dy < 0 ? -oy / dy : Infinity, tz = dz > 0 ? -oz / dz : dz < 0 ? (-RD - oz) / dz : Infinity;
    if (tx < ty && tx < tz) { tb = tx; nx = dx > 0 ? -1 : 1; m = 0; if (dx < 0) { const y = oy + dy * tx, z = oz + dz * tx; if (z > WIN[0] && z < WIN[1] && y > WIN[2] && y < WIN[3]) m = SKY; } }
    else if (ty < tz) { tb = ty; ny = dy > 0 ? -1 : 1; m = dy > 0 ? 0 : 1; } else { tb = tz; nz = dz > 0 ? -1 : 1; m = 0; }
    for (const s of SPH) { const lx = ox - s[0], ly = oy - s[1], lz = oz - s[2], b = lx * dx + ly * dy + lz * dz, c = lx * lx + ly * ly + lz * lz - s[3] * s[3], q = b * b - c; if (q < 0) continue; const sq = Math.sqrt(q); let t = -b - sq; if (t < 1e-4) t = -b + sq;
      if (t > 1e-4 && t < tb) { tb = t; m = s[4]; nx = (lx + dx * t) / s[3]; ny = (ly + dy * t) / s[3]; nz = (lz + dz * t) / s[3]; } }
    let t0 = -Infinity, t1 = Infinity, ax = 0; for (let a = 0; a < 3 && t0 <= t1; a++) { const o = a === 0 ? ox : a === 1 ? oy : oz, d = a === 0 ? dx : a === 1 ? dy : dz, lo = BOX[a], hi = BOX[a + 3];
      if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) t0 = Infinity; continue; } let ta = (lo - o) / d, tc = (hi - o) / d; if (ta > tc) { const q = ta; ta = tc; tc = q; } if (ta > t0) { t0 = ta; ax = a; } if (tc < t1) t1 = tc; }
    if (t0 <= t1 && t0 > 1e-4 && t0 < tb) { tb = t0; m = 4; nx = ny = nz = 0; const sg2 = -Math.sign(ax === 0 ? dx : ax === 1 ? dy : dz); if (ax === 0) nx = sg2; else if (ax === 1) ny = sg2; else nz = sg2; }
    if (!shadow && lampOn && dy > 0) { const t = (LMP[1] - oy) / dy; if (t > 1e-4 && t < tb) { const x = ox + dx * t - LMP[0], z = oz + dz * t - LMP[2]; if (x * x + z * z < LMP[3] * LMP[3]) { tb = t; m = LAMP; nx = 0; ny = -1; nz = 0; } } }
    Hh.t = tb; Hh.nx = nx; Hh.ny = ny; Hh.nz = nz; return m;
  }
  // (ax, ay, az) тэнхлэгийн эргэн тойронд θ (cos ct), φ өнцгөөр чиглэл → dv
  function around(ax, ay, az, ct, ph) { const st2 = Math.sqrt(Math.max(0, 1 - ct * ct)), hx = Math.abs(ax) > 0.9 ? 0 : 1, hy = Math.abs(ax) > 0.9 ? 1 : 0; let tx = hy * az, ty = -hx * az, tz = hx * ay - hy * ax; const tl = Math.hypot(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl;
    const bx = ay * tz - az * ty, by = az * tx - ax * tz, bz = ax * ty - ay * tx, c = Math.cos(ph) * st2, s = Math.sin(ph) * st2; dv[0] = tx * c + bx * s + ax * ct; dv[1] = ty * c + by * s + ay * ct; dv[2] = tz * c + bz * s + az * ct; }
  function trace(ox, oy, oz, dx, dy, dz) {
    let tr = 1, tg = 1, tb = 1, Lr = 0, Lg = 0, Lb = 0, spec = true;
    for (let b = 0; b < 5; b++) {
      const m = hit(ox, oy, oz, dx, dy, dz, false);
      if (m === SKY) { Lr += tr * sky[0]; Lg += tg * sky[1]; Lb += tb * sky[2]; break; }
      if (m === LAMP) { if (spec) { Lr += tr * lampL[0]; Lg += tg * lampL[1]; Lb += tb * lampL[2]; } break; }
      if (!(m >= 0)) break;
      const t = Hh.t, px = ox + dx * t, py = oy + dy * t, pz = oz + dz * t, nx = Hh.nx, ny = Hh.ny, nz = Hh.nz, M2 = MATS[m], cosO = Math.max(1e-4, -(dx * nx + dy * ny + dz * nz)), fw = Math.pow(1 - cosO, 5);
      const Fr = M2.f0[0] + (1 - M2.f0[0]) * fw, Fg = M2.f0[1] + (1 - M2.f0[1]) * fw, Fb = M2.f0[2] + (1 - M2.f0[2]) * fw, Fa = (Fr + Fg + Fb) / 3, kd = 1 - M2.m, pS = M2.m >= 1 ? 1 : clamp(Fa + M2.m * 0.5, 0.05, 0.9);
      const sx = px + nx * 1e-4, sy = py + ny * 1e-4, sz = pz + nz * 1e-4;
      if (kd > 0) {
        const kf = kd * (1 - Fa) / Math.PI, wr = tr * M2.b[0] * kf, wg = tg * M2.b[1] * kf, wb = tb * M2.b[2] * kf;
        if (sunE > 0) { const c = nx * sun[0] + ny * sun[1] + nz * sun[2]; if (c > 0 && hit(sx, sy, sz, sun[0], sun[1], sun[2], true) === SKY) { const e = sunE * c; Lr += wr * e * sunC[0]; Lg += wg * e * sunC[1]; Lb += wb * e * sunC[2]; } }
        if (lampOn) { const a = r() * TAU, q = LMP[3] * Math.sqrt(r()), wx = LMP[0] + q * Math.cos(a) - px, wy = LMP[1] - py, wz = LMP[2] + q * Math.sin(a) - pz, d2 = wx * wx + wy * wy + wz * wz, d = Math.sqrt(d2), cp = (nx * wx + ny * wy + nz * wz) / d, cl = wy / d;
          if (cp > 0 && cl > 0) { hit(sx, sy, sz, wx / d, wy / d, wz / d, true); if (Hh.t >= d - 2e-3) { const g = cp * cl * Math.PI * LMP[3] * LMP[3] / d2; Lr += wr * lampL[0] * g; Lg += wg * lampL[1] * g; Lb += wb * lampL[2] * g; } } }
      }
      if (r() < pS) {
        const dn = dx * nx + dy * ny + dz * nz, rx = dx - 2 * dn * nx, ry = dy - 2 * dn * ny, rz = dz - 2 * dn * nz, al = Math.max(0.02, M2.a * M2.a), ex = 2 / (al * al) - 2;
        around(rx, ry, rz, Math.pow(r(), 1 / (ex + 1)), TAU * r()); if (dv[0] * nx + dv[1] * ny + dv[2] * nz <= 0) break;
        const w = M2.m >= 1 ? 1 : 1 / pS; tr *= Fr * w; tg *= Fg * w; tb *= Fb * w; spec = M2.a < 0.35;
      } else {
        around(nx, ny, nz, Math.sqrt(r()), TAU * r()); const w = kd * (1 - Fa) / (1 - pS); tr *= M2.b[0] * w; tg *= M2.b[1] * w; tb *= M2.b[2] * w; spec = false;
      }
      ox = sx; oy = sy; oz = sz; dx = dv[0]; dy = dv[1]; dz = dv[2];
      if (b >= 2) { const q = clamp(Math.max(tr, tg, tb), 0.1, 0.95); if (r() > q) break; tr /= q; tg /= q; tb /= q; }
    }
    o3[0] = Lr; o3[1] = Lg; o3[2] = Lb;
  }
  function sample(n) {
    const c = cam; for (let s = 0; s < n; s++) {
      const i = pix, x = i % PW, y = (i / PW) | 0, u = ((x + r()) / PW * 2 - 1) * c.th, v = (1 - (y + r()) / PH * 2) * c.tv + c.off;
      let dx = c.fw[0] + u * c.rt[0] + v * c.up[0], dy = c.fw[1] + v * c.up[1], dz = c.fw[2] + u * c.rt[2] + v * c.up[2]; const l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l;
      trace(c.p[0], c.p[1], c.p[2], dx, dy, dz); if (Number.isFinite(o3[0] + o3[1] + o3[2])) { acc[i * 3] += o3[0]; acc[i * 3 + 1] += o3[1]; acc[i * 3 + 2] += o3[2]; const Yv = Yof(o3); ay2[i] += Yv * Yv; }
      cnt[i]++; if (++pix >= NPIX) { pix = 0; spp++; onPass(); if (st !== "run") return; }
    }
  }
  function noise() { let s = 0, n = 0, ymx = 0; for (let i = 0; i < NPIX; i++) if (cnt[i]) ymx = Math.max(ymx, (0.2126 * acc[i * 3] + 0.7152 * acc[i * 3 + 1] + 0.0722 * acc[i * 3 + 2]) / cnt[i]);
    for (let i = 0; i < NPIX; i++) { const c = cnt[i]; if (c < 2) continue; const m = (0.2126 * acc[i * 3] + 0.7152 * acc[i * 3 + 1] + 0.0722 * acc[i * 3 + 2]) / c; if (m < ymx * 2e-3) continue; const vv = Math.max(0, ay2[i] / c - m * m); s += Math.sqrt(vv / c) / m; n++; } return n ? s / n * 100 : NaN; }
  function onPass() {
    if (spp >= 2 && (spp <= 8 || spp % 4 === 0)) { const e = noise(); stat.noise = e; if (!n0 && Number.isFinite(e)) { n0 = spp; e0 = e; } X.plot(0, spp, +nf(e, 2)); if (n0) X.plot(1, spp, +(e0 * Math.sqrt(n0 / spp)).toFixed(2)); }
    const lim = +P.spp || 64; if (spp >= lim || (spp >= 16 && stat.noise < 1.5)) { st = "done"; develop(); finish(); }
  }
  // пикселийн дундаж → экспозиц (EV100) → цагаан тэнцвэр → тон зураглал → sRGB
  function develop() {
    const H = 1 / (1.2 * Math.pow(2, +P.ev)), wb = cctRGB(+P.wb), gi = wb.map((v) => 1 / v), gy = Yof(gi), g = gi.map((v) => v / gy), tm = P.tone, d = img.data; let clip = 0, crush = 0, lsum = 0, ln = 0; hist.fill(0);
    const T2 = (x) => tm === "aces" ? clamp(x * (2.51 * x + 0.03) / (x * (2.43 * x + 0.59) + 0.14), 0, 1) : tm === "rein" ? x / (1 + x) : clamp(x, 0, 1);
    for (let i = 0; i < NPIX; i++) { const c = cnt[i], o = i * 4; if (!c) { d[o] = d[o + 1] = d[o + 2] = 20; d[o + 3] = 255; continue; }
      let mx = 0; for (let ch = 0; ch < 3; ch++) { const v = acc[i * 3 + ch] / c, x = v * H * g[ch], s = l2s(T2(x)); d[o + ch] = s; mx = Math.max(mx, s); } d[o + 3] = 255;
      const Yv = (0.2126 * acc[i * 3] + 0.7152 * acc[i * 3 + 1] + 0.0722 * acc[i * 3 + 2]) / c; lsum += Math.log(Math.max(Yv, 1e-3)); ln++;
      const yy = 0.2126 * d[o] + 0.7152 * d[o + 1] + 0.0722 * d[o + 2]; hist[Math.min(31, (yy / 8) | 0)]++; if (mx >= 254) clip++; if (yy <= 4) crush++; }
    ic.putImageData(img, 0, 0); stat.clip = clip / NPIX * 100; stat.crush = crush / NPIX * 100; stat.Lavg = ln ? Math.exp(lsum / ln) : 0; dirty = true;
  }
  function evalR() {
    const pa = pbrOk(mt(P.mA)), pb = pbrOk(mt(P.mB)), day = sunE > 0 || alt > 0, wbT = day ? 5600 : lampOn ? 3000 : 6500, wbOk = Math.abs(+P.wb - wbT) <= (day ? 1000 : 600), f = +P.f;
    const ok = { exp: stat.clip <= 2 && stat.crush <= 5, noise: stat.noise <= 3, vert: cam.kap <= 0.5, wb: wbOk, pa: pa[0], pb: pb[0], f: f >= 18 && f <= 35 };
    const score = (ok.exp ? 25 : 0) + (ok.noise ? 15 : 0) + (ok.vert ? 20 : 0) + (ok.wb ? 15 : 0) + (ok.pa ? 7.5 : 0) + (ok.pb ? 7.5 : 0) + (ok.f ? 10 : 0);
    return { ok, score, pa, pb, wbT };
  }
  function finish() {
    const e = evalR(), ev100 = Math.log2(Math.max(stat.Lavg, 1e-3) * 100 / 12.5);
    X.row([mt(P.mA)[0], mt(P.mB)[0], `${nf(+P.hour, 1)} ц · ${SEA[own(SEA, P.sea) ? P.sea : "mar"][1]}`, +P.ev, { lin: "шугаман", rein: "Рейнхард", aces: "ACES" }[P.tone] || "—", +P.wb, +P.f, +cam.kap.toFixed(2), spp, +nf(stat.noise, 2), +nf(stat.clip, 1), Math.round(e.score)]);
    const fl = []; if (!e.ok.exp) fl.push(`экспозиц (тасарсан ${nf(stat.clip, 1)} %, дарагдсан ${nf(stat.crush, 1)} %; санал EV100 ≈ ${nf(ev100, 1)})`); if (!e.ok.noise) fl.push("шуугиан > 3 % — дээж нэмэх"); if (!e.ok.vert) fl.push(`босоо шугам ${nf(cam.kap, 2)}° нийлнэ — камерыг тэгшлэх эсвэл shift`);
    if (!e.ok.wb) fl.push(`цагаан тэнцвэр ≈ ${e.wbT} K`); if (!e.ok.pa) fl.push("A: " + e.pa[1]); if (!e.ok.pb) fl.push("B: " + e.pb[1]); if (!e.ok.f) fl.push("фокусын урт 18–35 мм");
    X.result(`<b>Рендер ${spp} дээж/пиксел:</b> харьцангуй шуугиан ${nf(stat.noise, 2)} % (≈ 1/√N), геометр дундаж гэрэлтэлт ${nf(stat.Lavg, 1)} кд/м² → EV100 = log₂(L·S/K) ≈ ${nf(ev100, 1)}, нарны өндөр ${nf(alt * R2D, 1)}°, E<sub>нар</sub> = ${grp(sunE)} лк. ${fl.length ? "Засах: " + fl.join("; ") + "." : "Зураг мэргэжлийн шаардлага хангав."} <b>Оноо ${Math.round(e.score)}/100</b>`);
    X.step(e.score >= 85 ? 4 : 2);
  }
  function drawScr() {
    const e = evalR();
    scr.set((c, Wc, Hc) => {
      c.imageSmoothingEnabled = true; c.drawImage(icv, 20, 44, 640, 400); c.strokeStyle = "#475569"; c.strokeRect(20, 44, 640, 400);
      if (+P.grid) { c.strokeStyle = "rgba(255,255,255,0.35)"; c.lineWidth = 1; for (let i = 1; i < 3; i++) { c.beginPath(); c.moveTo(20 + 640 * i / 3, 44); c.lineTo(20 + 640 * i / 3, 444); c.stroke(); c.beginPath(); c.moveTo(20, 44 + 400 * i / 3); c.lineTo(660, 44 + 400 * i / 3); c.stroke(); } }
      txt(c, `${st === "run" ? "● " : ""}${spp} дээж/пиксел · ${PW}×${PH} · шуугиан ${nf(stat.noise, 1)} %`, 20, 22, { f: F(21), c: st === "run" ? "#fbbf24" : "#e2e8f0", mw: 640 });
      const hm = Math.max(1, ...hist); for (let i = 0; i < 32; i++) { c.fillStyle = i === 31 ? "#ef4444" : i === 0 ? "#3b82f6" : "#cbd5e1"; const hh = 90 * hist[i] / hm; c.fillRect(680 + i * 3.5, 140 - hh, 3, hh); }
      txt(c, "Гистограм", 680, 160, { f: F(17, 600), c: "#94a3b8" });
      const L2 = [[`Тасарсан ${nf(stat.clip, 1)} %`, stat.clip <= 2], [`Дарагдсан ${nf(stat.crush, 1)} %`, stat.crush <= 5], [`κ ${nf(cam.kap, 2)}°`, cam.kap <= 0.5], [`WB ${+P.wb} K`, e.ok.wb], [`f ${+P.f} мм`, e.ok.f], [`A ${e.pa[0] ? "PBR ✓" : "PBR ✗"}`, e.pa[0]], [`B ${e.pb[0] ? "PBR ✓" : "PBR ✗"}`, e.pb[0]]];
      L2.forEach(([s, ok], i) => txt(c, s, 680, 196 + i * 34, { f: F(18), c: ok ? "#86efac" : "#fca5a5", mw: 115 }));
      txt(c, `Нар ${nf(alt * R2D, 1)}° · E ${grp(sunE)} лк · тэнгэр ${grp(Yof(sky))} кд/м² · ${lampOn ? "гэрэл 3000 K" : "гэрэл унтраалттай"}`, 20, 476, { f: F(19, 600), c: "#94a3b8", mw: Wc - 40 });
      txt(c, `EV100 ${+P.ev} · ${({ lin: "шугаман (тасална)", rein: "Рейнхард", aces: "ACES filmic" })[P.tone] || ""} · хэвтээ FOV ${nf(2 * cam.hf * R2D, 0)}° · ${P.shift ? "shift засвартай" : "налуу " + (+P.tilt) + "°"}`, 20, 510, { f: F(19, 600), c: "#94a3b8", mw: Wc - 40 });
      txt(c, `Оноо ${Math.round(e.score)}/100`, 20, 548, { f: F(22), c: "#f8fafc" });
    });
  }
  const CH = { x: "N, дээж/пиксел", y: "Харьцангуй шуугиан, %", type: "both", logy: true, series: [{ n: "Хэмжсэн σ/μ", c: "#e11d48" }, { n: "1/√N лавлагаа", c: "#94a3b8" }] };
  const SCENE = ["mA", "mB", "hour", "sea", "lamp", "f", "tilt", "shift", "ch"];
  const I = {
    title: "Архитектурын визуалчлал: PBR материал, нар/тэнгэр, экспозиц, тон зураглал ба камерын тохиргоо",
    goal: "Интерьерийн зургийг <b>прогрессив зам мөшгөгчөөр</b> бүтээх: хоёр бөмбөрцөгт <b>PBR</b> (metal/rough) материал сонгож албедогийн хүрээг шалгах; 47.9° өргөрөгийн <b>нарны байрлал</b> (цаг, улирал), тэнгэр, таазны гэрлийг тохируулах; <b>EV100</b> экспозиц, <b>тон зураглал</b>, <b>цагаан тэнцвэр</b>-ээр тасарсан/дарагдсан пикселийг хянах; <b>фокусын урт</b>, камерын налуу ба <b>shift</b>-ээр босоо шугамын нийлэлтийг засах; шуугиан 1/√N хуулиар буурахыг хэмжих.",
    kit: ["CPU зам мөшгөгч (Монте-Карло, NEE)", "PBR материалын сан (metal/rough)", "Физик нар/тэнгэр (Улаанбаатар, 47.9° хө)", "Виртуал камер 36 мм мэдрэгч, shift линз", "Гистограм, шуугианы хэмжүүр"],
    theory: "<p><b>Рендерийн тэгшитгэл:</b> L<sub>o</sub> = L<sub>e</sub> + ∫ f<sub>r</sub> L<sub>i</sub> cos θ dω — Монте-Карлогоор: N дээжийн шуугиан σ/μ ∝ 1/√N. Нар ба таазны гэрлийг шууд түүвэрлэнэ (next event estimation).</p>" +
      "<p><b>PBR:</b> F = F₀ + (1 − F₀)(1 − cos θ)⁵ (Шлик); диэлектрикт F₀ = 0.04, металлд F₀ = суурь өнгө, диффуз = (1 − metalness)(1 − F)·ρ/π. Бодит албедо sRGB 30–240, metalness нь 0 эсвэл 1 — бусад нь энерги хадгалахгүй, бодит биш.</p>" +
      "<p><b>Нар:</b> sin h = sin φ sin δ + cos φ cos δ cos ω, δ = 23.44° sin(360°(284 + n)/365), ω = 15°(t − 12); E<sub>n</sub> ≈ 127 500·e<sup>−0.21/sin h</sup> лк (сургалтын).</p>" +
      "<p><b>Экспозиц:</b> EV100 = log₂(L<sub>дундаж</sub>·100/12.5); H = 1/(1.2·2<sup>EV100</sup>). Тон: Рейнхард x/(1+x), ACES (Наркович). <b>Босоо шугам:</b> камерыг φ налуулахад кадрын ирмэгт κ = atan(tan(FOV/2)·tan φ); shift линз (дүрсийн хавтгайг шилжүүлэх)-ээр κ = 0 — архитектурын 2 цэгийн перспектив.</p>",
    safety: "Удаан рендерт компьютерын халалт, тэжээлийг хянах; нар руу камер, нүдээр шууд бүү хар; бодит зураг авалтад гуравдагч хөлийг тогтвортой байрлуул.",
    steps: ["Материал, нар, камерыг тохируулж рендер эхлүүлнэ", "Шуугиан 1/√N-ээр буурахыг графикаар шалгана", "Экспозиц, тон, цагаан тэнцвэрийг гистограмаар тохируулна", "Босоо шугамыг shift эсвэл тэгш камераар засна", "Оноо ≥ 85 зураг гаргана"],
    params: [
      { k: "mA", n: "Бөмбөрцөг A", opts: MK.map((kk) => [kk, MT[kk][0]]), v: "marble" }, { k: "mB", n: "Бөмбөрцөг B", opts: MK.map((kk) => [kk, MT[kk][0]]), v: "white" },
      { k: "hour", n: "Цаг (нарны)", u: "ц", min: 6, max: 20, step: 0.5, v: 11 }, { k: "sea", n: "Улирал", opts: Object.keys(SEA).map((kk) => [kk, SEA[kk][1]]), v: "dec" }, { k: "lamp", n: "Таазны гэрэл (2000 лм, 3000 K)", bool: true, v: false },
      { k: "ev", n: "Экспозиц EV100", min: 2, max: 16, step: 0.5, v: 12 }, { k: "tone", n: "Тон зураглал", opts: [["lin", "Шугаман (тасална)"], ["rein", "Рейнхард"], ["aces", "ACES filmic"]], v: "lin" },
      { k: "wb", n: "Цагаан тэнцвэр", u: "K", min: 2700, max: 7500, step: 100, v: 3200 }, { k: "f", n: "Фокусын урт (35 мм экв.)", u: "мм", min: 14, max: 50, step: 1, v: 24 },
      { k: "ch", n: "Камерын өндөр", u: "м", min: 1.0, max: 1.8, step: 0.05, v: 1.5 }, { k: "tilt", n: "Камерын налуу", u: "°", min: -15, max: 15, step: 1, v: -8 }, { k: "shift", n: "Shift засвар (тэгш камер)", bool: true, v: false },
      { k: "spp", n: "Дээжийн дээд тоо", opts: [["16", "16"], ["64", "64"], ["256", "256"]], v: "64" }, { k: "grid", n: "Гуравны дүрмийн тор", bool: true, v: false },
    ],
    actions: [{ k: "go", n: "Рендер эхлүүлэх / зогсоох", pri: true, icon: "play" }, { k: "auto", n: "Авто экспозиц (EV100)", icon: "bolt" }, { k: "awb", n: "Цагаан тэнцвэр (саарал ертөнц)", icon: "check" }],
    chart: CH, cols: ["A", "B", "Нар", "EV100", "Тон", "WB, K", "f, мм", "κ, °", "N", "Шуугиан, %", "Тасарсан, %", "Оноо"],
    view: { pos: [-0.4, 9.6, 12.4], target: [-0.4, 0.6, -0.2] },
    reset() { seed = 1; st = "idle"; setup(); clearAcc(); X.chartCfg(CH); sample(NPIX); develop(); X.result(null); },
    onParam(k) {
      if (SCENE.includes(k)) { setup(); clearAcc(); X.chartCfg(CH); if (st === "done") st = "idle"; if (st !== "run") { sample(NPIX); develop(); } X.step(k === "tilt" || k === "shift" || k === "f" ? 3 : 0); }
      else { develop(); if (k === "ev" || k === "tone" || k === "wb") X.step(2); }
    },
    onAction(k) {
      if (k === "go") { if (st === "run") { st = "idle"; develop(); return; } if (st === "done" || spp >= (+P.spp || 64)) { clearAcc(); X.chartCfg(CH); } st = "run"; X.step(0); }
      else if (k === "auto") { develop(); const ev = clamp(Math.round(Math.log2(Math.max(stat.Lavg, 1e-3) * 100 / 12.5) * 2) / 2, 2, 16); X.setParam("ev", ev); develop(); X.note(`Авто экспозиц: L̄ = ${nf(stat.Lavg, 1)} кд/м² → EV100 = ${ev}`); X.step(2); }
      else if (k === "awb") { let sr = 0, sg2 = 0, sb = 0; for (let i = 0; i < NPIX; i++) if (cnt[i]) { sr += acc[i * 3] / cnt[i]; sg2 += acc[i * 3 + 1] / cnt[i]; sb += acc[i * 3 + 2] / cnt[i]; }
        let best = 5600, bd = Infinity; for (let K = 2700; K <= 7500; K += 100) { const w = cctRGB(K), a = [sr / w[0], sg2 / w[1], sb / w[2]], m = (a[0] + a[1] + a[2]) / 3 || 1, d = Math.hypot(a[0] / m - 1, a[1] / m - 1, a[2] / m - 1); if (d < bd) { bd = d; best = K; } }
        X.setParam("wb", best); develop(); X.note(`Саарал ертөнцийн таамаг: WB ≈ ${best} K`); X.step(2); }
    },
    tick() { if (st === "run") { sample(PPF); } if (g5(0.05) && (dirty || st === "run")) { if (st === "run") develop(); dirty = false; drawScr(); } },
    read() { return [["Дээж/пиксел", spp, ""], ["Шуугиан σ/μ", nf(stat.noise, 2), "%"], ["L̄ (геом. дундаж)", nf(stat.Lavg, 1), "кд/м²"], ["Нарны өндөр", nf(alt * R2D, 1), "°"], ["Босоо нийлэлт κ", nf(cam?.kap, 2), "°"], ["Тасарсан пиксел", nf(stat.clip, 1), "%"]]; },
    busy: () => st === "run",
    snap: () => ({ seed, st }),
    load(s) { if (!s) return; const ns = (+s.seed >>> 0) || 1; setup(); if (ns !== seed) { seed = ns; clearAcc(); } const q = oneOf(s.st, ["idle", "run", "done"], "idle"); if (q === "run" && st !== "run") st = "run"; else if (q !== "run" && st === "run") { st = q; develop(); } dirty = true; },
    dispose() { for (const l of [sunDL, sunDL.target, lampPL]) l.parent?.remove(l); tri.dispose(); fr.dispose(); sunL.dispose(); B.free(); },
  };
  return I;
};

/* ======================= finish — дотор заслын материал: галын анги, VOC, элэгдэл, LCC ======================= */
M.finish = (X) => {
  const P = X.p, B = bag(), W = 7.2, D = 4.8, H = 3.0, YRS = 30, FC = ["A1", "A2", "B", "C", "D", "E", "F"];
  // галын анги задлах (EN 13501-1): "A2-s1,d0" | "Bfl-s1" | "E" → {e, s, d}
  const fire = (c) => { const m = /^(A1|A2|B|C|D|E|F)(?:fl)?(?:-s([123]))?(?:,d([012]))?$/.exec(c) || []; const e = FC.indexOf(m[1]); return { e: e < 0 ? 6 : e, s: m[2] ? +m[2] : e <= 0 ? 1 : 3, d: m[3] ? +m[3] : e <= 0 ? 0 : 2 }; };
  const meets = (c, req) => { const a = fire(c), b = fire(req); return a.e <= b.e && a.s <= b.s && a.d <= b.d; };
  // материал (сургалтын утга): галын анги, TVOC ялгаралт SER [3 хоног, 28 хоног] мкг/(м²·ц), элэгдлийн нөөц (сая алхам), өртөг ₮/м², жилийн арчилгаа ₮/м², ашиглалтын хугацаа, бүтэц
  const FL = { lam3: { n: "Ламинат AC3 (EN 13329)", fc: "Efl", ser: [900, 120], cap: 1.5, c: 45000, mt: 800, life: 12, tx: ["plank", "#c8a77e", "#8b6b4a"] },
    lam5: { n: "Ламинат AC5", fc: "Dfl-s1", ser: [800, 100], cap: 4, c: 70000, mt: 800, life: 20, tx: ["plank", "#a98b6a", "#6b4f34"] },
    pvc: { n: "Гетероген ПВХ 0.7 мм PUR", fc: "Bfl-s1", ser: [1500, 150], cap: 30, c: 85000, mt: 2500, life: 20, tx: ["speck", "#9fb3c8", "#475569"] },
    rub: { n: "Резинэн хучилт", fc: "Bfl-s1", ser: [600, 60], cap: 45, c: 140000, mt: 2000, life: 25, tx: ["dots", "#3f4a5a", "#64748b"] },
    oak: { n: "Царсан паркет (усан лак)", fc: "Dfl-s1", ser: [400, 60], cap: 8, c: 160000, mt: 3000, life: 30, tx: ["plank", "#b88a58", "#7a5230"] },
    gres: { n: "Керамик гранит R10", fc: "A1fl", ser: [20, 5], cap: 100, c: 120000, mt: 1500, life: 40, tx: ["tile", "#d6d3d1", "#a8a29e"] },
    carp: { n: "Хивсэн хавтан (EN 1307)", fc: "Cfl-s1", ser: [700, 90], cap: 12, c: 75000, mt: 4500, life: 10, tx: ["carpet", "#5b6b7a", "#3b4652"] } };
  const WL = { gyp: { n: "Гипсэн хавтан + усан будаг", fc: "A2-s1,d0", ser: [600, 40], c: 55000, mt: 1500, life: 10, col: "#e7e2d8", tx: null },
    lime: { n: "Шохойн шавардлага", fc: "A1", ser: [30, 5], c: 70000, mt: 1000, life: 25, col: "#efe9dc", tx: ["speck", "#efe9dc", "#cfc6b4"] },
    wood: { n: "Модон өнгөлгөөт MDF панель", fc: "D-s2,d0", ser: [900, 90], c: 120000, mt: 800, life: 20, col: "#b08a5e", tx: ["plank", "#b08a5e", "#7a5a3a"] },
    woodfr: { n: "Галд тэсвэрт шингээлттэй модон панель", fc: "B-s1,d0", ser: [1100, 110], c: 150000, mt: 800, life: 20, col: "#c49a6c", tx: ["plank", "#c49a6c", "#8b6b4a"] },
    vin: { n: "Винил ханын цаас", fc: "C-s2,d0", ser: [1400, 120], c: 60000, mt: 800, life: 12, col: "#c7d2c9", tx: ["speck", "#c7d2c9", "#94a39a"] },
    tile: { n: "Керамик хавтан", fc: "A1", ser: [10, 2], c: 110000, mt: 600, life: 35, col: "#f1f5f9", tx: ["tile", "#f1f5f9", "#cbd5e1"] },
    foam: { n: "Акустик PU хөөсөн хавтан", fc: "E", ser: [1800, 250], c: 90000, mt: 500, life: 10, col: "#475569", tx: ["dots", "#475569", "#334155"] } };
  const CL = { min: { n: "Эрдэс хөвөн акустик хавтан", fc: "A2-s1,d0", ser: [150, 15], c: 65000, mt: 500, life: 25 }, gyp: { n: "Гипсэн тааз + будаг", fc: "A2-s1,d0", ser: [500, 30], c: 60000, mt: 800, life: 15 },
    met: { n: "Перфорацтай металл хавтан", fc: "A1", ser: [30, 5], c: 110000, mt: 400, life: 30 }, slat: { n: "Модон рейк тааз", fc: "D-s2,d0", ser: [700, 70], c: 130000, mt: 600, life: 25 }, pvc: { n: "ПВХ панель", fc: "D-s3,d2", ser: [1200, 100], c: 35000, mt: 500, life: 12 } };
  // орон зай: шаардлага (сургалтын, EN 13501-1 ангиар), өдөрт алхам, TVOC₂₈ хязгаар мкг/м³
  const SP = { esc: { n: "Нүүлгэн шилжүүлэх коридор", w: "A2-s1,d0", c: "A2-s1,d0", f: "Bfl-s1", tr: 2000, lim: 300 }, cls: { n: "Сургуулийн анги", w: "B-s1,d0", c: "B-s1,d0", f: "Cfl-s1", tr: 500, lim: 300 },
    off: { n: "Оффис", w: "C-s2,d0", c: "B-s2,d0", f: "Dfl-s1", tr: 250, lim: 400 }, home: { n: "Орон сууцны өрөө", w: "D-s2,d2", c: "D-s2,d2", f: "Efl", tr: 60, lim: 400 }, ward: { n: "Эмнэлгийн тасаг", w: "B-s1,d0", c: "A2-s1,d0", f: "Cfl-s1", tr: 700, lim: 200 } };
  const g = (T0, kk, d) => T0[own(T0, kk) ? kk : d], sp = () => g(SP, P.sp, "esc"), fl = () => g(FL, P.fl, "lam3"), wl = () => g(WL, P.wl, "wood"), cl = () => g(CL, P.cl, "pvc");
  const Af = W * D, Ac = W * D, Aw = 2 * (W + D) * H - 6, V = W * D * H;
  const rg = new T.Group(); rg.position.set(-1.8 - W / 2, 0, D / 2); X.g.add(rg);
  const ftx = {}; for (const kk in FL) { const t = FL[kk].tx, tx = B(ctex(floorCv(t[0], t[1], t[2], { w: 256, n: t[0] === "tile" ? 3 : 8 }))); tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.repeat.set(3, 2); ftx[kk] = tx; }
  const wtx = {}; for (const kk in WL) if (WL[kk].tx) { const t = WL[kk].tx, tx = B(ctex(floorCv(t[0], t[1], t[2], { w: 256, n: t[0] === "tile" ? 6 : 10 }))); tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.repeat.set(4, 2); if (t[0] === "plank") tx.rotation = Math.PI / 2; wtx[kk] = tx; }
  const flM = B(mtl(X, "#ffffff", { r: 0.6 })), wlM = B(mtl(X, "#ffffff", { r: 0.85 }));
  const sh = roomShell(W, D, H, { w: [{ u0: 1.6, u1: 2.6, y0: 0, y1: 2.1 }], e: [{ u0: 1.6, u1: 2.6, y0: 0, y1: 2.1 }] }, { wall: wlM, floor: flM }); rg.add(sh.g); sh.M.ceil.visible = false; for (const kk of ["n", "s", "w", "e", "floor", "ceil"]) B(sh.M[kk].geometry);
  X.tag(sh.M.floor, "Шалны хучилт"); X.tag(sh.M.n, "Ханын засал");
  const NPPL = 12, ppl = imesh(X, B(fgeo("person", 0, 0, 1.7)), B(mtl(X, "#2563eb", { r: 0.7 })), NPPL, rg); tint(ppl);
  function tint(im) { const cs = ["#2563eb", "#16a34a", "#e11d48", "#f59e0b", "#7c3aed", "#0891b2"]; for (let i = 0; i < NPPL; i++) im.setColorAt(i, X.col(cs[i % cs.length])); if (im.instanceColor) im.instanceColor.needsUpdate = true; }
  // дээжийн самбар (шал, хана, тааз) — канвас
  const boards = [0, 1, 2].map((i) => { const [cv, c] = canvas(256, 340), tx = B(ctex(cv)), m = new T.Mesh(B(boxG(1.1, 1.46, 0.05)), [B(mtl(X, "#e5e7eb")), B(mtl(X, "#e5e7eb")), B(mtl(X, "#e5e7eb")), B(mtl(X, "#e5e7eb")), B(mtl(X, "#ffffff", { map: tx, r: 0.7 })), B(mtl(X, "#e5e7eb"))]); X.add(m, 3.9 + i * 1.25, 0.25, 2.6, -0.15); m.rotation.x = -0.2; return { cv, c, tx, m }; });
  const ch = X.device({ w: 1.5, h: 1.3, d: 1.1, color: "#f1f5f9", screen: { w: 1.2, h: 0.45, y: 1.0, bg: "#0b1220", fg: "#7dffb2" }, label: "ISO 16000-9 камер" }); X.add(ch.g, 7.2, 0, 1.0, -0.5); X.tag(ch.g, "Ялгаралтын туршилтын камер (ISO 16000-9): SER, мкг/(м²·ц)");
  const glass = X.box(0.9, 0.5, 0.6, X.glass()); glass.position.set(0, 1.3, 0); ch.g.add(glass);
  const { g: sg, scr } = stand(X, 3.6, 2.6, 0.85, { px: 800 }); X.add(sg, 5.6, 0, -1.4, -0.35);
  let st = "idle", day = 0, C = 0, acc = 0, pt = 0, res = null, best = null, dirty = true, tw = 0;
  const g8 = gate(8);
  const SER = (m, t) => { const t2 = Math.max(0.5, t); return m.ser[0] * Math.pow(m.ser[1] / m.ser[0], (t2 - 3) / 25); };
  const emis = (t, f = fl(), w = wl(), c = cl()) => Af * SER(f, t) + Aw * SER(w, t) + Ac * SER(c, t);
  const lifeWear = (f = fl()) => f.cap * 1e6 / (Math.max(+P.tr, 1) * 365 * 2);
  function npv(m, life, A) { const r = +P.r / 100, L = Math.max(1, life); let v = m.c; for (let t = L; t < YRS; t += L) v += m.c / Math.pow(1 + r, t); for (let y = 1; y <= YRS; y++) v += m.mt / Math.pow(1 + r, y); return v * A; }
  function lcc(f = fl(), w = wl(), c = cl()) { return npv(f, Math.min(f.life, lifeWear(f)), Af) + npv(w, w.life, Aw) + npv(c, c.life, Ac); }
  function optimum() { let b = null; const s = sp(), n = +P.n; for (const fk in FL) for (const wk in WL) for (const ck in CL) { const f = FL[fk], w = WL[wk], c = CL[ck]; if (!meets(f.fc, s.f) || !meets(w.fc, s.w) || !meets(c.fc, s.c)) continue; if (emis(28, f, w, c) / (n * V) > s.lim || lifeWear(f) < 10) continue; const v = lcc(f, w, c); if (!b || v < b.v) b = { fk, wk, ck, v }; } return b; }
  function apply() {
    const f = fl(), w = wl(); flM.map = ftx[own(FL, P.fl) ? P.fl : "lam3"]; flM.needsUpdate = true; wlM.map = wtx[own(WL, P.wl) ? P.wl : ""] || null; wlM.color.copy(X.col(w.tx ? "#ffffff" : w.col)); wlM.needsUpdate = true;
    const s = sp(); [[f, s.f, "Шал"], [w, s.w, "Хана"], [cl(), s.c, "Тааз"]].forEach(([m, req, nm], i) => { const b = boards[i], c = b.c, ok = meets(m.fc, req); c.fillStyle = "#f8fafc"; c.fillRect(0, 0, 256, 340);
      if (i === 0) c.drawImage(ftx[own(FL, P.fl) ? P.fl : "lam3"].image, 0, 0, 256, 256, 8, 8, 240, 170); else if (i === 1) { if (w.tx) c.drawImage(wtx[P.wl].image, 0, 0, 256, 256, 8, 8, 240, 170); else { c.fillStyle = w.col; c.fillRect(8, 8, 240, 170); } } else { c.fillStyle = "#e7e5e4"; c.fillRect(8, 8, 240, 170); c.strokeStyle = "#a8a29e"; c.lineWidth = 3; for (let k = 0; k < 4; k++) { c.strokeRect(8 + k * 60, 8, 60, 85); c.strokeRect(8 + k * 60, 93, 60, 85); } }
      txt(c, nm, 12, 200, { f: F(24), c: "#0f172a" }); txt(c, m.n, 12, 232, { f: F(17, 600), c: "#334155", mw: 232 }); c.fillStyle = ok ? "#16a34a" : "#dc2626"; rr(c, 10, 256, 236, 70, 10); c.fill();
      txt(c, m.fc, 128, 280, { f: F(28), c: "#ffffff", a: "center", mw: 220 }); txt(c, (ok ? "≥ " : "< ") + req, 128, 310, { f: F(18, 600), c: "#ffffff", a: "center", mw: 220 }); b.tx.needsUpdate = true; });
    dirty = true;
  }
  function evaluate() {
    const s = sp(), f = fl(), w = wl(), c = cl(), fo = { f: meets(f.fc, s.f), w: meets(w.fc, s.w), c: meets(c.fc, s.c) }, lw = lifeWear(f), v = lcc(), b = best || (best = optimum());
    const C28 = C > 0 && day >= 28 ? C : emis(28) / (+P.n * V), ok = { fire: fo.f && fo.w && fo.c, voc: C28 <= s.lim, wear: Math.min(f.life, lw) >= 10, lcc: b ? v <= b.v * 1.15 : false };
    const score = Math.round((fo.f ? 13.3 : 0) + (fo.w ? 13.3 : 0) + (fo.c ? 13.4 : 0) + (ok.voc ? 25 : 0) + (ok.wear ? 15 : 0) + (ok.lcc ? 20 : 0));
    res = { fo, ok, C28, lw, v, b, score }; return res;
  }
  function report() {
    const e = evaluate(), s = sp(), f = fl();
    X.row([s.n, fl().n, wl().n, cl().n, [e.fo.f, e.fo.w, e.fo.c].map((v) => (v ? "✓" : "✗")).join(" "), Math.round(e.C28), +Math.min(f.life, e.lw).toFixed(1), +(e.v / 1e6).toFixed(1), e.score]);
    const fl2 = []; if (!e.ok.fire) fl2.push(`галын анги (шал ≥ ${s.f}, хана ≥ ${s.w}, тааз ≥ ${s.c})`); if (!e.ok.voc) fl2.push(`TVOC₂₈ ${nf(e.C28, 0)} > ${s.lim} мкг/м³ — бага ялгаралттай материал эсвэл агааржуулалт`); if (!e.ok.wear) fl2.push(`шалны элэгдлийн нас ${nf(e.lw, 1)} жил < 10`); if (!e.ok.lcc) fl2.push("LCC оновчтой хувилбараас 15 %-иас их");
    X.result(`<b>${s.n}:</b> TVOC₂₈ = ${nf(e.C28, 0)} мкг/м³ (n = ${nf(+P.n, 1)} ц⁻¹, V = ${nf(V, 0)} м³), шалны элэгдлийн нас ${nf(e.lw, 1)} жил (${grp(+P.tr)} алхам/өдөр), ${YRS} жилийн LCC = ${nf(e.v / 1e6, 1)} сая ₮ (r = ${+P.r} %)${e.b ? `; шаардлага хангах хамгийн хямд хослол ${nf(e.b.v / 1e6, 1)} сая ₮ (${FL[e.b.fk].n} / ${WL[e.b.wk].n} / ${CL[e.b.ck].n})` : "; шаардлага хангах хослол олдсонгүй — агааржуулалтыг нэмэгдүүл"}. ${fl2.length ? "Засах: " + fl2.join("; ") + "." : "Бүх шаардлага хангагдав."} <b>Оноо ${e.score}/100</b>`);
    X.step(e.score >= 85 ? 4 : 3);
  }
  function drawScr() {
    const e = evaluate(), s = sp();
    scr.set((c, Wc, Hc) => {
      txt(c, s.n, 18, 26, { f: F(24), c: "#f8fafc", mw: Wc - 36 });
      [["Гадаргуу", 18], ["Галын анги", 330], ["SER₂₈", 500], ["Нас, ж", 600], ["LCC/м²", 690]].forEach(([t2, x]) => txt(c, t2, x, 62, { f: F(17, 700), c: "#64748b" }));
      [[fl(), s.f, Af, Math.min(fl().life, e.lw)], [wl(), s.w, Aw, wl().life], [cl(), s.c, Ac, cl().life]].forEach(([m, req, A, L2], i) => { const y = 98 + i * 40, ok = meets(m.fc, req);
        txt(c, m.n, 18, y, { f: F(19, 600), c: "#e2e8f0", mw: 300 }); txt(c, m.fc, 330, y, { f: F(19), c: ok ? "#86efac" : "#fca5a5", mw: 160 }); txt(c, String(m.ser[1]), 500, y, { f: F(19), c: "#e2e8f0" }); txt(c, nf(L2, 1), 600, y, { f: F(19), c: L2 >= 10 ? "#e2e8f0" : "#fca5a5" }); txt(c, grp(npv(m, L2, 1) / 1000) + "k", 690, y, { f: F(19), c: "#e2e8f0" }); });
      txt(c, `TVOC: ${day > 0 ? nf(day, 1) + " хоног — " + nf(C, 0) : "28 хоногт ≈ " + nf(e.C28, 0)} мкг/м³ (≤ ${s.lim})`, 18, 236, { f: F(21), c: e.ok.voc ? "#86efac" : "#fca5a5", mw: Wc - 36 });
      txt(c, `LCC ${YRS} жил: ${nf(e.v / 1e6, 1)} сая ₮ · оновчтой ${e.b ? nf(e.b.v / 1e6, 1) : "—"} сая ₮`, 18, 276, { f: F(20, 600), c: e.ok.lcc ? "#86efac" : "#fbbf24", mw: Wc - 36 });
      txt(c, `Оноо ${e.score}/100`, 18, 316, { f: F(22), c: "#f8fafc" });
    });
    ch.scr.set([`TVOC ${nf(day > 0 ? C : e.C28, 0)}`, `${nf(day, 1)} хоног`]);
  }
  const CH = () => ({ x: "Хугацаа, хоног", y: "TVOC, мкг/м³", type: "line", series: [{ n: "Өрөөний TVOC C(t)", c: "#7c3aed" }], lines: [{ y: sp().lim, n: `Хязгаар ${sp().lim}`, c: "#dc2626" }] });
  const I = {
    title: "Дотор заслын материал: EN 13501-1 галын анги, VOC ялгаралт, элэгдэл ба амьдралын мөчлөгийн өртөг",
    goal: "Орон зайн төрлөөс (нүүлгэн шилжүүлэх зам, анги, оффис, орон сууц, эмнэлэг) хамаарсан шаардлагаар шал, хана, таазны материалыг сонгох: <b>EN 13501-1</b> галын анги (s — утаа, d — дусал), <b>VOC</b> ялгаралтаас өрөөний TVOC-ийн 28 хоногийн муруйг <b>массын тэнцвэр</b>-ээр тооцох, хөл хөдөлгөөнөөр <b>элэгдлийн насыг</b>, ISO 15686-5-аар 30 жилийн <b>LCC</b>-г гаргаж, шаардлага хангах хамгийн хямд хослолтой харьцуулах.",
    kit: ["Материалын техникийн хуудас (EN 13501-1 ангилал, ISO 16000-9 SER)", "Ялгаралтын камер (ISO 16000-9)", "Өрөө 7.2 × 4.8 × 3.0 м", "Хөл хөдөлгөөний тоолуур", "LCC загвар (ISO 15686-5)"],
    theory: "<p><b>Галын анги (EN 13501-1):</b> A1, A2, B, C, D, E, F (шалан хучилтад «fl»); s1–s3 — утаа ялгаруулалт, d0–d2 — шатаж буй дусал. Материал шаардлагыг гурван бүрэлдэхүүнээр хангана: анги ≥, s ≤, d ≤. Шаардлага — сургалтын утга (үндэсний барилгын норм).</p>" +
      "<p><b>VOC:</b> гадаргуугийн ялгаралт SER(t) = SER₃·(SER₂₈/SER₃)<sup>(t−3)/25</sup>; өрөөний массын тэнцвэр V·dC/dt = Σ A<sub>i</sub>·SER<sub>i</sub>(t) − n·V·C (n — агаар солилт, ц⁻¹). TVOC₂₈ хязгаар 200–400 мкг/м³ (сургалтын, эрүүл ахуйн зөвлөмжөөр).</p>" +
      "<p><b>Элэгдэл:</b> насан = нөөц (сая алхам) / (алхам/өдөр × 365 × 2) — 2 нь замын төвлөрлийн коэфф. (EN 685, EN 13329-ийн AC ангийг харгалзсан сургалтын нөөц).</p>" +
      "<p><b>LCC (ISO 15686-5):</b> NPV = C₀ + Σ C₀/(1+r)<sup>kL</sup> + Σ<sub>y=1..30</sub> C<sub>арч</sub>/(1+r)<sup>y</sup>; хямд материал олон удаа солигдох тул нийт өртөг өндөр байж болно.</p>",
    safety: "Материалыг зөвхөн баталгаат лабораторийн ангиллын гэрчилгээгээр сонго; VOC ялгаруулах ажлын (будаг, цавуу) үед агааржуулалт, амьсгалын хамгаалалт; нүүлгэн шилжүүлэх замд шатамхай засал хориотой.",
    steps: ["Орон зайн төрөл, хөл хөдөлгөөн, агааржуулалтыг тохируулна", "Шал, хана, таазны материалыг сонгож галын ангийг шалгана", "28 хоногийн TVOC симуляц хийнэ", "Элэгдэл ба LCC-г тооцож үнэлгээ гаргана", "Оноо ≥ 85 хослол олно (оновчлолтой харьцуул)"],
    params: [
      { k: "sp", n: "Орон зайн төрөл", opts: Object.keys(SP).map((kk) => [kk, SP[kk].n]), v: "esc" },
      { k: "fl", n: "Шал", opts: Object.keys(FL).map((kk) => [kk, `${FL[kk].n} · ${FL[kk].fc}`]), v: "lam3" }, { k: "wl", n: "Хана", opts: Object.keys(WL).map((kk) => [kk, `${WL[kk].n} · ${WL[kk].fc}`]), v: "wood" },
      { k: "cl", n: "Тааз", opts: Object.keys(CL).map((kk) => [kk, `${CL[kk].n} · ${CL[kk].fc}`]), v: "pvc" },
      { k: "n", n: "Агаар солилт n", u: "ц⁻¹", min: 0.3, max: 3, step: 0.1, v: 0.5 }, { k: "tr", n: "Хөл хөдөлгөөн", u: "алхам/өдөр", min: 20, max: 5000, step: 10, v: 2000 }, { k: "r", n: "Дискаунт хүү r", u: "%", min: 0, max: 10, step: 0.5, v: 4 },
    ],
    actions: [{ k: "iaq", n: "28 хоногийн TVOC симуляц", pri: true, icon: "play" }, { k: "eval", n: "Үнэлгээ (гал, элэгдэл, LCC)", icon: "check" }, { k: "opt", n: "Хамгийн хямд тохирох хослол", icon: "bolt" }],
    chart: CH(), cols: ["Орон зай", "Шал", "Хана", "Тааз", "Гал ш/х/т", "TVOC₂₈, мкг/м³", "Шалны нас, жил", "LCC, сая ₮", "Оноо"],
    view: { pos: [-0.4, 9.6, 12.4], target: [-0.4, 0.6, -0.2] },
    reset() { st = "idle"; day = 0; C = 0; best = null; apply(); X.chartCfg(CH()); X.result(null); },
    onParam(k) { best = null; if (k === "sp") { X.setParam("tr", sp().tr); X.step(0); } if (k === "fl" || k === "wl" || k === "cl") X.step(1); if (st === "iaq" && k !== "tr" && k !== "r") { st = "idle"; } if (k !== "tr" && k !== "r") { day = 0; C = 0; X.chartCfg(CH()); } apply(); },
    onAction(k) {
      if (k === "iaq") { if (st === "iaq") return; st = "iaq"; day = 0; C = 0; acc = 0; pt = 0; X.chartCfg(CH()); X.plot(0, 0, 0); X.step(2); }
      else if (k === "eval") report();
      else if (k === "opt") { const b = best || (best = optimum()); if (!b) { X.note("Шаардлага хангах хослол алга — агаар солилтыг нэмэгдүүл", true); return; } X.setParam("fl", b.fk); X.setParam("wl", b.wk); X.setParam("cl", b.ck); day = 0; C = 0; apply(); X.note(`Оновчтой: ${FL[b.fk].n} / ${WL[b.wk].n} / ${CL[b.ck].n} — ${nf(b.v / 1e6, 1)} сая ₮`); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); tw += dt;
      const nOn = clamp(Math.round(+P.tr / 350), 1, NPPL); for (let i = 0; i < NPPL; i++) { if (i >= nOn) { hide(ppl, i); continue; } const sp2 = 0.35 + 0.08 * (i % 4), ph = (tw * sp2 + i * 0.37) % 2, x = ph < 1 ? 0.6 + ph * (W - 1.2) : W - 0.6 - (ph - 1) * (W - 1.2); put(ppl, i, x, 0, -(0.9 + (i % 5) * 0.75), 1, 1, 1, 0, ph < 1 ? Math.PI / 2 : -Math.PI / 2); }
      ppl.instanceMatrix.needsUpdate = true;
      if (st === "iaq") { const ddays = dt * 7, n = +P.n; let left = ddays * 24; while (left > 1e-9) { const h = Math.min(0.25, left); C += (emis(day) / V - n * C) * h; C = Math.max(0, fin(C)); day += h / 24; left -= h; } acc += ddays;
        if (acc >= 0.5) { acc = 0; X.plot(0, +day.toFixed(2), Math.round(C)); } if (day >= 28) { day = 28; st = "idle"; X.plot(0, 28, Math.round(C)); report(); } dirty = true; }
      if (dirty && g8(dt)) { dirty = false; drawScr(); }
    },
    read() { const e = res || evaluate(); return [["TVOC одоо", nf(C, 0), "мкг/м³"], ["Хоног", nf(day, 1), ""], ["TVOC₂₈ (тооцоо)", nf(e.C28, 0), "мкг/м³"], ["Шалны элэгдлийн нас", nf(e.lw, 1), "жил"], ["LCC 30 жил", nf(e.v / 1e6, 1), "сая ₮"], ["Оноо", e.score, "/100"]]; },
    busy: () => st === "iaq",
    snap: () => ({ st, day: +day.toFixed(4), C: +C.toFixed(2) }),
    load(s) { if (!s) return; apply(); const ns = oneOf(s.st, ["idle", "iaq"], "idle"); if (ns === "iaq" && st !== "iaq") { X.chartCfg(CH()); } st = ns; day = num(s.day, 0, 0, 28); C = num(s.C, 0, 0, 1e6); dirty = true; },
    dispose() { B.free(); },
  };
  return I;
};

/* ======================= ergo — хүртээмжтэй ариун цэврийн өрөө: эргэлт, шилжих зай, хүрэх зай ======================= */
M.ergo = (X) => {
  const P = X.p, B = bag(), H = 2.6, CELL = 0.025, LEAN = 0.08, SHO = 0.15, CR = 0.4, UPW = 1.3;
  // тэргэнцэртэй насанд хүрэгч (сургалтын антропометр): [нэр, мөрний өндөр шалнаас (суугаа), функциональ гарын урт]
  const PC = { f5: ["Эмэгтэй, 5-р перцентиль", 0.98, 0.61], f50: ["Эмэгтэй, 50-р перцентиль", 1.03, 0.66], m50: ["Эрэгтэй, 50-р перцентиль", 1.09, 0.72], m95: ["Эрэгтэй, 95-р перцентиль", 1.15, 0.79] };
  const CHR = { man: ["Гар тэргэнцэр (эргэлт Ø1.5 м)", 0.75, 0.8], pow: ["Цахилгаан тэргэнцэр (эргэлт Ø1.8 м)", 0.9, 0.85] };
  const rg = new T.Group(), rb = new T.Group(); rg.add(rb); X.g.add(rg);
  const tileT = B(ctex(floorCv("tile", "#e2e8f0", "#94a3b8", { w: 256, n: 4 }))); tileT.wrapS = tileT.wrapT = T.RepeatWrapping;
  const mW = B(mtl(X, "#f8fafc", { r: 0.6 })), mF = B(mtl(X, "#ffffff", { r: 0.5, map: tileT })), mPor = B(mtl(X, "#ffffff", { r: 0.25 })), mSt = B(mtl(X, "#cbd5e1", { m: 0.85, r: 0.25 })), mMir = B(mtl(X, "#dbeafe", { m: 0.9, r: 0.05 }));
  const mDr = B(mtl(X, "#a16207", { r: 0.5 })), mIt = B(mtl(X, "#0f172a", { r: 0.4 })), mZone = B(basic(X, "#ef4444", { op: 0.25, side: 1 }));
  const chair = new T.Group(); rg.add(chair); chair.add(new T.Mesh(B(fgeo("wchair")), B(mtl(X, "#1f2937", { r: 0.5, m: 0.3 })))); const body = new T.Mesh(B(fgeo("seated", 0, 0, 0.55)), B(mtl(X, "#2563eb", { r: 0.7 }))); chair.add(body); X.tag(chair, "Тэргэнцэртэй хэрэглэгч");
  const ringM = B(basic(X, "#16a34a", { op: 0.75, side: 1 })), ring = new T.Mesh(B(new T.RingGeometry(0.96, 1, 64)), ringM); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.012; rg.add(ring); X.tag(ring, "Шаардлагатай эргэлтийн тойрог (хамгийн чөлөөтэй цэг дээр)");
  const armL = pline(X, 2, "#16a34a", { parent: rg }), shp = [0, 0, 0], hand = [0, 0, 0], AP = [shp, hand];
  const { g: sg, scr } = stand(X, 3.6, 3.0, 0.85, { px: 800 }); X.add(sg, 5.6, 0, -0.9, -0.4);
  let res = null, st = "idle", t = 0, ii = 0, dirty = true, items = [];
  const cpos = [1, 1, 0], ctgt = [1, 1, 0], g8 = gate(8), pc = () => pick(PC, P.pc, "f5"), chr = () => pick(CHR, P.chr, "man");
  const geo = () => { const W = +P.W, D = +P.D, dw = +P.dw; return { W, D, dw, wc: clamp(+P.wc, 0.3, W - 0.3), bY: clamp(+P.bY, 0.45, Math.max(0.45, D - 0.95)), rim: +P.rim, mir: +P.mir, sw: +P.sw }; };
  function build() {
    clearG(rb); const G = geo(), { W, D, dw } = G, k = Math.min(6.0 / W, 5.4 / D); rg.scale.setScalar(k); rg.position.set(-1.8 - W * k / 2, 0, D * k / 2); tileT.repeat.set(W / 0.6, D / 0.6);
    const sh = roomShell(W, D, H, { w: [{ u0: 0.15, u1: 0.15 + dw, y0: 0, y1: 2.1 }] }, { wall: mW, floor: mF }); sh.M.ceil.visible = false; rb.add(sh.g);
    const add = (g2, m, x, y, z, ry = 0, tag) => { const me = new T.Mesh(g2, m); me.position.set(x, y, z); me.rotation.y = ry; rb.add(me); if (tag) X.tag(me, tag); return me; };
    add(fgeo("wc"), mPor, G.wc, 0, -(D - 0.35), 0, `Суултуур: тэнхлэг хананаас ${nf(Math.min(G.wc, W - G.wc), 2)} м, суудал 0.44 м`);
    add(fgeo("basin", 0.55, 0.5, G.rim), mPor, W - 0.25, 0, -G.bY, -Math.PI / 2, `Угаалтуур: ирмэг ${nf(G.rim, 2)} м, хөлийн зай ${nf(G.rim - 0.15, 2)} м`);
    const mir = new T.PlaneGeometry(0.6, 0.9); mir.translate(0, G.mir + 0.45, 0); add(mir, mMir, W - 0.012, 0, -G.bY, -Math.PI / 2, `Толь: доод ирмэг ${nf(G.mir, 2)} м`);
    const near = G.wc <= W - G.wc ? 0 : W, sx = near ? -1 : 1, bar = cylG(0.018, 0.7, 0, 0, 0, 10); bar.rotateX(Math.PI / 2); add(bar, mSt, near + sx * 0.06, 0.75, -(D - 0.15), 0, "Тогтмол бариул, 0.75 м");
    const fb = cylG(0.018, 0.75, 0, 0, 0, 10); fb.rotateX(Math.PI / 2); add(fb, mSt, G.wc + sx * 0.35, 0.75, -(D - 0.1), 0, "Эвхэгддэг бариул (шилжих тал)");
    if (P.door === "in") { const z = new T.CircleGeometry(dw, 24, 0, Math.PI / 2); z.rotateX(-Math.PI / 2); add(z, mZone, 0, 0.006, -0.15, 0, "Дотогшоо онгойх хаалганы бүс — эргэлтэд саад"); add(boxG(dw - 0.04, 2.05, 0.04, (dw - 0.04) / 2), mDr, 0, 0, -0.15, 0, "Дотогшоо онгойх хаалга"); }
    else if (P.door === "out") add(boxG(dw - 0.04, 2.05, 0.04, -(dw - 0.04) / 2), mDr, 0, 0, -0.15, 0, "Гадагшаа онгойх хаалга");
    else add(boxG(dw, 2.05, 0.04), mDr, -0.04, 0, -(0.15 + dw * 1.5), Math.PI / 2, "Гулсах хаалга");
    // хүрэх зүйлс: [нэр, x, y, өндөр, эргэлт]
    items = [["Угаах товч", G.wc, D - 0.06, 0.95, 0], ["Цаасны сав", near ? W - 0.03 : 0.03, D - 0.8, 0.7, Math.PI / 2], ["Савангийн сав", W - 0.03, G.bY + 0.2, G.rim + 0.3, Math.PI / 2], ["Унтраалга", 0.03, 0.15 + dw + 0.2, G.sw, Math.PI / 2], ["Алчуурын дэгээ", W - 0.03, Math.min(D - 0.9, G.bY + 0.7), G.sw, Math.PI / 2], ["Тавиур", W * 0.6, 0.03, G.sw + 0.1, 0]];
    for (const [n, x, y, h, ry] of items) add(boxG(0.1, 0.08, 0.06, 0, -0.04), mIt, x, h, -y, ry, `${n}: ${nf(h, 2)} м`);
    analyse(); dirty = true;
  }
  function analyse() {
    const G = geo(), { W, D, dw } = G, nx = Math.ceil(W / CELL), ny = Math.ceil(D / CELL), occ = new Uint8Array(nx * ny), C = chr(), A = pc();
    const blk = (x0, y0, x1, y1) => { for (let y = Math.max(0, Math.floor(y0 / CELL)); y < Math.min(ny, Math.ceil(y1 / CELL)); y++) for (let x = Math.max(0, Math.floor(x0 / CELL)); x < Math.min(nx, Math.ceil(x1 / CELL)); x++) occ[y * nx + x] = 1; };
    const knee = G.rim - 0.15, kneeOk = knee >= 0.65; blk(G.wc - 0.19, D - 0.7, G.wc + 0.19, D); blk(W - (kneeOk ? 0.25 : 0.5), G.bY - 0.28, W, G.bY + 0.28);
    if (P.door === "in") for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { const px = (x + 0.5) * CELL, py = (y + 0.5) * CELL; if (py >= 0.15 && px * px + (py - 0.15) ** 2 <= dw * dw) occ[y * nx + x] = 1; }
    // чөлөө = min(тавилга хүртэл, хана хүртэл) — хана торноос гадна тул нүдний төвөөс шууд хэмжинэ
    const d = edt(occ, nx, ny), clr = new Float32Array(nx * ny); let rmax = 0, ci = 0;
    for (let i = 0; i < clr.length; i++) { if (occ[i]) continue; const px = (i % nx + 0.5) * CELL, py = (((i / nx) | 0) + 0.5) * CELL; clr[i] = Math.min((d[i] - 0.5) * CELL, px, W - px, py, D - py); if (clr[i] > rmax) { rmax = clr[i]; ci = i; } }
    // шилжих зай: суултуурын хажууд 0.8 × 1.2 м
    const side = (s) => { const x0 = s > 0 ? G.wc + 0.19 : G.wc - 0.19 - 0.8, x1 = x0 + 0.8; if (x0 < -1e-6 || x1 > W + 1e-6) return false; for (let y = Math.max(0, Math.floor((D - 1.2) / CELL)); y < ny; y++) for (let x = Math.max(0, Math.floor(x0 / CELL)); x < Math.min(nx, Math.ceil(x1 / CELL)); x++) if (occ[y * nx + x]) return false; return true; };
    const trR = side(1), trL = side(-1), axis = Math.min(G.wc, W - G.wc), trOk = (G.wc <= W - G.wc ? trR : trL) || (trR && trL), axOk = axis >= 0.45 && axis <= 0.5;
    // хүрэх зай: зүйлийн ойролцоо тэргэнцэр багтах (чөлөө ≥ 0.4 м) хамгийн ойрын байрлалаас
    const reach = items.map(([n, x, y, h]) => { const c = nearestOk(nx, ny, x / CELL - 0.5, y / CELL - 0.5, (i) => clr[i] >= CR, 80); if (c < 0) return { n, x, y, h, ok: false, m: -1, ax: x, ay: y };
      const ax = (c % nx + 0.5) * CELL, ay = (((c / nx) | 0) + 0.5) * CELL, dh = Math.max(0, Math.hypot(ax - x, ay - y) - SHO), dv = h - A[1], need = Math.hypot(dh, dv > 0 ? UPW * dv : dv), m = A[2] + LEAN - need; return { n, x, y, h, ok: m >= 0, m, ax, ay }; });
    const nOk = reach.filter((q) => q.ok).length, cw = dw - (P.door === "slide" ? 0.05 : 0.08);
    const ok = { turn: rmax >= C[1] - 0.01, tr: trOk, ax: axOk, door: cw >= C[2] - 0.001, knee: kneeOk && G.rim <= 0.85, mir: G.mir <= 0.9 + 1e-6 };
    const score = Math.round((ok.turn ? 25 : 0) + (ok.tr ? 15 : 0) + (ok.ax ? 5 : 0) + (ok.door ? 10 : 0) + (ok.knee ? 10 : 0) + (ok.mir ? 5 : 0) + 30 * nOk / reach.length);
    res = { rmax, cx: (ci % nx + 0.5) * CELL, cy: (((ci / nx) | 0) + 0.5) * CELL, trR, trL, axis, reach, nOk, cw, knee, ok, score };
    ring.scale.setScalar(C[1]); ring.position.set(res.cx, 0.012, -res.cy); ringM.color.copy(X.col(ok.turn ? "#16a34a" : "#dc2626"));
    body.scale.y = A[1] / 1.03; if (st === "idle") home();
    X.bars(reach.map((q) => [q.n, Math.round(q.m * 100), q.ok ? "#16a34a" : "#dc2626"]));
  }
  function placeChair() { chair.position.set(cpos[0], 0, -cpos[1]); chair.rotation.y = cpos[2]; }
  function home() { cpos[0] = res.cx; cpos[1] = res.cy; cpos[2] = 0; placeChair(); armL.ln.visible = false; }
  function report() {
    const r = res, G = geo(), A = pc(), C = chr();
    X.row([`${nf(G.W, 2)}×${nf(G.D, 2)}`, A[0].replace(", ", " "), +(2 * r.rmax).toFixed(2), r.ok.tr ? "тийм" : "үгүй", +r.cw.toFixed(2), +r.knee.toFixed(2), +G.mir.toFixed(2), `${r.nOk}/${r.reach.length}`, r.score]);
    const fl = []; if (!r.ok.turn) fl.push(`эргэлтийн тойрог Ø${nf(2 * r.rmax, 2)} < Ø${nf(2 * C[1], 1)} м (хаалгыг гадагш эсвэл гулсах болгох, өрөөг томсгох)`); if (!r.ok.tr) fl.push("суултуурын хажууд 0.8 × 1.2 м шилжих зай");
    if (!r.ok.ax) fl.push(`суултуурын тэнхлэг хананаас 0.45–0.50 м (одоо ${nf(r.axis, 2)})`); if (!r.ok.door) fl.push(`хаалганы цэвэр өргөн ${nf(r.cw, 2)} < ${C[2]} м`); if (!r.ok.knee) fl.push("угаалтуур: ирмэг ≤ 0.85 м, доор нь ≥ 0.65 м хөлийн зай"); if (!r.ok.mir) fl.push("толины доод ирмэг ≤ 0.90 м");
    const nr = r.reach.filter((q) => !q.ok).map((q) => `${q.n} (${nf(-q.m * 100, 0)} см дутуу)`); if (nr.length) fl.push("хүрэхгүй: " + nr.join(", "));
    X.result(`<b>${A[0]}, ${C[0]}:</b> хамгийн том эргэлтийн тойрог Ø${nf(2 * r.rmax, 2)} м; суугаа мөрний өндөр ${A[1]} м, гарын урт ${A[2]} м (+${LEAN} м бөхийлт) — ${r.nOk}/${r.reach.length} зүйлд хүрнэ. ${fl.length ? "Засах: " + fl.join("; ") + "." : "ISO 21542-ийн шалгуур бүгд хангагдав."} <b>Оноо ${r.score}/100</b>`);
    X.step(r.score >= 85 ? 4 : 3);
  }
  function drawScr() {
    const r = res; if (!r) return; const G = geo();
    scr.set((c, Wc, Hc) => {
      const s = Math.min(360 / G.W, 360 / G.D), x0 = 20, y0 = 50, PX = (x) => x0 + x * s, PY = (y) => y0 + (G.D - y) * s;
      txt(c, `План ${nf(G.W, 2)} × ${nf(G.D, 2)} м · ${pc()[0]}`, 20, 24, { f: F(21), c: "#f8fafc", mw: Wc - 40 });
      c.fillStyle = "#e2e8f0"; c.fillRect(x0, y0, G.W * s, G.D * s); c.fillStyle = "#94a3b8"; c.fillRect(PX(G.wc - 0.19), PY(G.D), 0.38 * s, 0.7 * s); c.fillRect(PX(G.W - 0.5), PY(G.bY + 0.28), 0.5 * s, 0.56 * s);
      c.fillStyle = "#a16207"; c.fillRect(x0 - 6, PY(0.15 + G.dw), 6, G.dw * s);
      if (P.door === "in") { c.fillStyle = "rgba(239,68,68,0.35)"; c.beginPath(); c.moveTo(PX(0), PY(0.15)); c.arc(PX(0), PY(0.15), G.dw * s, -Math.PI / 2, 0); c.closePath(); c.fill(); }
      c.strokeStyle = r.ok.turn ? "#16a34a" : "#dc2626"; c.lineWidth = 4; c.beginPath(); c.arc(PX(r.cx), PY(r.cy), r.rmax * s, 0, TAU); c.stroke(); c.setLineDash([6, 6]); c.beginPath(); c.arc(PX(r.cx), PY(r.cy), chr()[1] * s, 0, TAU); c.stroke(); c.setLineDash([]);
      for (const q of r.reach) { c.fillStyle = q.ok ? "#16a34a" : "#dc2626"; c.beginPath(); c.arc(PX(q.x), PY(q.y), 7, 0, TAU); c.fill(); }
      const L2 = [[`Эргэлт Ø${nf(2 * r.rmax, 2)} м`, r.ok.turn], [`Шилжих зай: ${r.trR || r.trL ? (r.trR && r.trL ? "2 тал" : r.trR ? "баруун" : "зүүн") : "алга"}`, r.ok.tr], [`Тэнхлэг ${nf(r.axis, 2)} м`, r.ok.ax], [`Хаалга ${nf(r.cw, 2)} м`, r.ok.door], [`Хөлийн зай ${nf(r.knee, 2)} м`, r.ok.knee], [`Толь ${nf(G.mir, 2)} м`, r.ok.mir]];
      L2.forEach(([t2, ok], i) => txt(c, (ok ? "✓ " : "✗ ") + t2, 400, 70 + i * 40, { f: F(21), c: ok ? "#86efac" : "#fca5a5", mw: 380 }));
      r.reach.forEach((q, i) => txt(c, `${q.n}: ${nf(q.h, 2)} м → ${q.m >= 0 ? "+" : ""}${nf(q.m * 100, 0)} см`, 20 + (i % 2) * 385, 450 + ((i / 2) | 0) * 38, { f: F(19, 600), c: q.ok ? "#cbd5e1" : "#fca5a5", mw: 370 }));
      txt(c, `Оноо ${r.score}/100`, 20, Hc - 22, { f: F(22), c: "#f8fafc" });
    });
  }
  const I = {
    title: "Орон зайн эргономик: тэргэнцрийн эргэлтийн тойрог, шилжих зай ба хүрэх зай (ISO 21542)",
    goal: "Хүртээмжтэй <b>ариун цэврийн өрөөг</b> хэмжээ, хаалганы төрөл, суултуур, угаалтуурын байрлалаар төлөвлөж: чөлөөт шалан дээр багтах <b>хамгийн том эргэлтийн тойрог</b> (Ø1.5 / Ø1.8 м), суултуурын хажуугийн <b>шилжих зай</b>, хаалганы <b>цэвэр өргөн</b>, угаалтуурын <b>хөлийн зай</b>, толины өндрийг шалгах; хэрэглэгчийн перцентилиар (суугаа мөрний өндөр, гарын урт) товч, сав, унтраалгад <b>хүрэх эсэхийг</b> тооцох.",
    kit: ["Ариун цэврийн өрөөний план 1:20", "Тэргэнцэр (гар, цахилгаан), эргэлтийн загвар", "Антропометрийн хүснэгт (суугаа байдал)", "Хэмжих тууз, түвшин", "ISO 21542 хяналтын хуудас"],
    theory: "<p><b>Эргэлтийн тойрог:</b> шалыг 2.5 см торонд хувааж суултуур, угаалтуур, дотогшоо онгойх хаалганы бүсийг саад гэж тэмдэглэнэ; нүд бүрийн чөлөө = min(саад хүртэлх зай (chamfer EDT), хана хүртэлх зай); хамгийн их чөлөө r → багтах тойргийн Ø = 2r. Угаалтуурын доор хөлийн зай ≥ 0.65 м бол хөлийн тавиур доогуур нь орж, шалны 0.25 м-ийг л эзэлнэ.</p>" +
      "<p><b>Хүрэх зай:</b> тэргэнцэр (чөлөө ≥ 0.4 м) зогсох хамгийн ойрын байрлалаас мөр хүртэл хэвтээ зай d<sub>h</sub> (мөрний хажуугийн 0.15 м-ийг хасна), босоо Δh = h − h<sub>мөр</sub>; хэрэгтэй урт √(d<sub>h</sub>² + (k·Δh)²) ≤ гарын урт + 0.08 м бөхийлт, мөрнөөс дээш k = 1.3 (мөрний хөдөлгөөн хязгаартай), доош k = 1. Загварыг <b>5-р перцентилийн эмэгтэйгээр</b> шалгана.</p>" +
      "<p><b>ISO 21542 (сургалтын утга):</b> хаалганы цэвэр өргөн ≥ 0.80 м (цахилгаан тэргэнцэрт 0.85; нугастай хаалганы хаалтаас ≈ 8 см хасагдана), суултуурын тэнхлэг хананаас 0.45–0.50 м, хажууд нь 0.8 × 1.2 м шилжих зай, угаалтуурын ирмэг ≤ 0.85 м, толины доод ирмэг ≤ 0.90 м, хаалга гадагш эсвэл гулсах.</p>",
    safety: "Тэргэнцэртэй туршилтад туслах хүн дэргэд байна; нойтон шал гулгамтгай — R10 ба түүнээс дээш хавтан; бариулыг 1 кН-ийн ачаалалд тооцож хананд бэхэлнэ.",
    steps: ["Өрөөний хэмжээ, хаалганы төрөл ба өргөнийг тохируулна", "Эргэлтийн тойрог ба шилжих зайг шалгана", "Хэрэглэгчийн перцентилиар хүрэх зайг үзүүлнэ", "Угаалтуур, толь, унтраалгын өндрийг засаж шалгана", "Оноо ≥ 85 болгоно"],
    params: [
      { k: "W", n: "Өрөөний өргөн", u: "м", min: 1.6, max: 3.2, step: 0.05, v: 2.0 }, { k: "D", n: "Өрөөний гүн", u: "м", min: 1.6, max: 3.2, step: 0.05, v: 2.2 },
      { k: "door", n: "Хаалганы төрөл", opts: [["in", "Дотогшоо онгойх"], ["out", "Гадагшаа онгойх"], ["slide", "Гулсах"]], v: "in" }, { k: "dw", n: "Хаалганы хаалт", u: "м", min: 0.7, max: 1.0, step: 0.05, v: 0.8 },
      { k: "wc", n: "Суултуурын тэнхлэг (зүүн хананаас)", u: "м", min: 0.3, max: 2.9, step: 0.05, v: 0.7 }, { k: "bY", n: "Угаалтуурын төв (урд хананаас)", u: "м", min: 0.45, max: 2.3, step: 0.05, v: 1.05 },
      { k: "rim", n: "Угаалтуурын ирмэгийн өндөр", u: "м", min: 0.7, max: 0.95, step: 0.01, v: 0.9 }, { k: "mir", n: "Толины доод ирмэг", u: "м", min: 0.8, max: 1.3, step: 0.05, v: 1.1 }, { k: "sw", n: "Унтраалга, дэгээний өндөр (тавиур +0.1)", u: "м", min: 0.8, max: 1.5, step: 0.05, v: 1.4 },
      { k: "pc", n: "Хэрэглэгч", opts: Object.keys(PC).map((kk) => [kk, PC[kk][0]]), v: "f5" }, { k: "chr", n: "Тэргэнцэр", opts: Object.keys(CHR).map((kk) => [kk, CHR[kk][0]]), v: "man" },
    ],
    actions: [{ k: "chk", n: "Шалгах (ISO 21542)", pri: true, icon: "check" }, { k: "turn", n: "Эргэлт үзүүлэх", icon: "play" }, { k: "reach", n: "Хүрэх зай үзүүлэх", icon: "play" }],
    chart: { x: "Зүйл", y: "Хүрэх нөөц, см (сөрөг — хүрэхгүй)", lines: [{ y: 0, n: "0", c: "#475569" }] },
    cols: ["Өрөө, м", "Хэрэглэгч", "Эргэлт Ø, м", "Шилжих зай", "Хаалга (цэвэр), м", "Хөлийн зай, м", "Толь, м", "Хүрэлт", "Оноо"],
    view: { pos: [-0.4, 9.6, 12.4], target: [-0.4, 0.6, -0.2] },
    reset() { st = "idle"; t = 0; ii = 0; build(); X.result(null); },
    onParam(k) { if (st !== "idle") st = "idle"; build(); X.step(k === "pc" || k === "sw" || k === "rim" || k === "mir" ? 3 : 0); if (res.ok.turn && res.ok.tr) X.step(1); },
    onAction(k) {
      if (k === "chk") report();
      else if (k === "turn") { st = "turn"; t = 0; home(); X.step(1); }
      else if (k === "reach") { st = "reach"; t = 0; ii = 0; X.step(2); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (st === "turn") { t += dt; cpos[2] = TAU * clamp(t / 3, 0, 1); placeChair(); if (t >= 3) { st = "idle"; X.note(res.ok.turn ? `Ø${nf(2 * res.rmax, 2)} м — бүтэн эргэлт багтана` : `Ø${nf(2 * res.rmax, 2)} м — ${chr()[0]}-т хүрэлцэхгүй`, !res.ok.turn); } }
      else if (st === "reach") {
        const q = res.reach[ii];
        if (!q) { st = "idle"; home(); X.note(`${pc()[0]}: ${res.nOk}/${res.reach.length} зүйлд хүрэв`, res.nOk < res.reach.length); }
        else {
          if (t === 0) { ctgt[0] = q.ax; ctgt[1] = q.ay; ctgt[2] = Math.atan2(q.x - q.ax, -(q.y - q.ay)); }
          t += dt; const f = clamp(t / 0.6, 0, 1) * 0.3; cpos[0] = lerp(cpos[0], ctgt[0], f); cpos[1] = lerp(cpos[1], ctgt[1], f); cpos[2] = ctgt[2]; placeChair();
          if (t > 0.6) { const A = pc(), dx = q.x - cpos[0], dy = q.y - cpos[1], dd = Math.max(SHO, Math.hypot(dx, dy)), e = clamp((t - 0.6) / 0.6, 0, 1);
            shp[0] = cpos[0] + dx * SHO / dd; shp[1] = A[1]; shp[2] = -(cpos[1] + dy * SHO / dd); hand[0] = lerp(shp[0], q.x, e); hand[1] = lerp(A[1], q.h, e); hand[2] = lerp(shp[2], -q.y, e);
            armL.set(AP); armL.color(q.ok ? "#16a34a" : "#dc2626"); armL.ln.visible = true; }
          if (t > 1.5) { ii++; t = 0; }
        }
      }
      if (dirty && g8(dt)) { dirty = false; drawScr(); }
    },
    read() { const r = res; if (!r) return []; return [["Эргэлтийн тойрог Ø", nf(2 * r.rmax, 2), "м"], ["Хаалганы цэвэр өргөн", nf(r.cw, 2), "м"], ["Хөлийн зай", nf(r.knee, 2), "м"], ["Хүрэх зүйл", `${r.nOk}/${r.reach.length}`, ""], ["Мөр / гарын урт", `${pc()[1]} / ${pc()[2]}`, "м"], ["Оноо", r.score, "/100"]]; },
    busy: () => st === "turn" || st === "reach",
    snap: () => ({ st, t: +t.toFixed(3), ii }),
    load(s) { if (!s) return; const ns = oneOf(s.st, ["idle", "turn", "reach"], "idle"); if (ns !== st) { st = ns; t = num(s.t, 0, 0, 3); ii = clamp(s.ii | 0, 0, 6); if (st === "idle") home(); } },
    dispose() { clearG(rb); armL.dispose(); B.free(); },
  };
  return I;
};

/* ======================= vr — VR хяналт: масштаб, хөдлөх арга, материал шууд солих ======================= */
M.vr = (X) => {
  const P = X.p, B = bag(), W = 7.0, D = 5.0, H = 2.7, BUDGET_MB = 1500, GPU0 = 7.0, TMAX = 30;
  const LOC = { tele: "Teleport (параболын нум)", smooth: "Жигд хөдөлгөөн (жойстик)", room: "Өрөөний хэмжээст (алхаа + teleport)" };
  const TURN = { s30: ["Snap 30°", 30], s45: ["Snap 45°", 45], sm: ["Жигд эргэлт 60°/с", 0] };
  const WPT = [[0.7, 4.2, "Орц"], [2.3, 3.6, "Гал тогоо"], [2.0, 1.4, "Хоолны ширээ"], [4.8, 0.9, "Цонх"], [5.7, 3.3, "Буйдан"], [3.6, 2.6, "Төв"]];
  const SURF = { floor: ["Шал", ["#b88a58", "#9ca3af", "#57534e"], ["Царс", "Саарал хавтан", "Хар хушга"]], sofa: ["Буйдан", ["#64748b", "#b45309", "#166534"], ["Саарал даавуу", "Коньяк арьс", "Ногоон хилэн"]], wall: ["Хана", ["#f1ede6", "#c6d4de", "#e2c9c4"], ["Цагаан", "Үүлэн цэнхэр", "Тоосон ягаан"]] };
  const SK = Object.keys(SURF), var3 = { floor: 0, sofa: 0, wall: 0 };
  const rg = new T.Group(); rg.position.set(-1.7 - W / 2, 0, D / 2); X.g.add(rg);
  const ptex = B(ctex(floorCv("plank", "#ffffff", "#7c6a58", { n: 10 }))); ptex.wrapS = ptex.wrapT = T.RepeatWrapping; ptex.repeat.set(3, 2);
  const mats = { floor: B(mtl(X, SURF.floor[1][0], { r: 0.55, map: ptex })), sofa: B(mtl(X, SURF.sofa[1][0], { r: 0.85 })), wall: B(mtl(X, SURF.wall[1][0], { r: 0.92 })) };
  const sh = roomShell(W, D, H, { w: [{ u0: 3.8, u1: 4.7, y0: 0, y1: 2.1 }], s: [{ u0: 4.2, u1: 5.6, y0: 0.9, y1: 2.3 }] }, { wall: mats.wall, floor: mats.floor }); rg.add(sh.g); sh.M.ceil.visible = false; for (const kk of ["n", "s", "w", "e", "floor", "ceil"]) B(sh.M[kk].geometry);
  const F3 = (kind, w, d, h, m, x, y, q = 0, tag, fn) => { const me = new T.Mesh(B(fgeo(kind, w, d, h)), m); me.position.set(x, 0, -y); me.rotation.y = q * Math.PI / 2; rg.add(me); if (tag) X.tag(me, tag, fn); return me; };
  const neu = B(mtl(X, "#d6d3d1", { r: 0.7 })), wood = B(mtl(X, "#78350f", { r: 0.6 }));
  F3("counter", 3.0, 0.6, 0.9, neu, 2.2, 4.7, 0, "Гал тогооны тавцан"); F3("table", 1.4, 0.9, 0.75, wood, 2.0, 1.6, 0, "Хоолны ширээ"); [[-0.35, 1], [0.35, 1], [-0.35, -1], [0.35, -1]].forEach(([dx, s]) => F3("chair", 0.45, 0.45, 0, wood, 2.0 + dx, 1.6 + s * 0.62, s > 0 ? 2 : 0));
  F3("sofa", 2.2, 0.92, 0, mats.sofa, 5.8, 3.4, 3, "Буйдан — дарж материалыг солино", () => { X.setParam("tgt", "sofa"); swap("sofa", true); }); F3("rug", 2.2, 1.6, 0, B(mtl(X, "#a8a29e", { r: 0.95 })), 4.9, 3.4); F3("plant", 0, 0, 0, B(mtl(X, "#166534", { r: 0.8 })), 6.6, 0.6);
  X.tag(sh.M.floor, "Шал — дарж материалыг солино", () => { X.setParam("tgt", "floor"); swap("floor", true); }); X.tag(sh.M.n, "Хана — дарж өнгийг солино", () => { X.setParam("tgt", "wall"); swap("wall", true); });
  const av = new T.Group(); rg.add(av); av.add(new T.Mesh(B(fgeo("person", 0, 0, 1.7)), B(mtl(X, "#2563eb", { r: 0.6 })))); av.add(new T.Mesh(B(boxG(0.2, 0.1, 0.12, 0, 1.5, 0.08)), B(mtl(X, "#0f172a", { r: 0.3 })))); X.tag(av, "Хянагч (VR малгайтай)");
  const route = pline(X, WPT.length, "#0ea5e9", { parent: rg, op: 0.7 }); route.set(WPT.map((p) => [p[0], 0.02, -p[1]]));
  const wpM = B(basic(X, "#0ea5e9", { op: 0.8, side: 1 })), wpG = B(new T.RingGeometry(0.12, 0.17, 24)); WPT.forEach((p) => { const m = new T.Mesh(wpG, wpM); m.rotation.x = -Math.PI / 2; m.position.set(p[0], 0.015, -p[1]); rg.add(m); X.tag(m, `Хяналтын цэг: ${p[2]}`); });
  const arc = pline(X, 24, "#a855f7", { parent: rg }), guard = pline(X, 5, "#f59e0b", { parent: rg }), ARC = Array.from({ length: 24 }, () => [0, 0, 0]), GRD = Array.from({ length: 5 }, () => [0, 0.03, 0]), GCS = [[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]];
  const { g: sg, scr } = stand(X, 3.6, 3.0, 0.85, { px: 800 }); X.add(sg, 5.6, 0, -0.9, -0.4);
  let st = "idle", seed = 1, r = rng(1), ts = 0, plT = 0, spikes = [], run = null, dirty = true, swaps = 0;
  const g8 = gate(8), loc = () => own(LOC, P.loc) ? P.loc : "smooth", turn = () => pick(TURN, P.turn, "sm");
  const segs = WPT.slice(1).map((p, i) => { const a = WPT[i]; return { a, b: p, L: Math.hypot(p[0] - a[0], p[1] - a[1]), h: Math.atan2(p[1] - a[1], p[0] - a[0]) }; });
  const ROUTE = segs.reduce((a, s) => a + s.L, 0);
  // хөдлөх аргын үнэлгээ: хугацаа, тав тухгүй байдлын индекс CSI (0–100, сургалтын загвар), баримжаа алдалт, санах ой, кадр
  function plan() {
    const lc = loc(), v = +P.spd, tn = turn(), f = 1 - 0.8 * +P.vig / 100; let Tm = 0, jumps = 0, resets = 0, turnDeg = 0;
    segs.forEach((s, i) => { if (i) { let d = Math.abs((s.h - segs[i - 1].h) * R2D) % 360; d = d > 180 ? 360 - d : d; turnDeg += d; } turnDeg += 90; });
    const nSnap = tn[1] ? Math.ceil(turnDeg / tn[1]) : 0, Tt = tn[1] ? nSnap * 0.3 : turnDeg / 60;
    for (const s of segs) { if (lc === "smooth") Tm += s.L / v; else if (lc === "tele") { const j = Math.ceil(s.L / 3.0); jumps += j; Tm += j * 1.4; } else { const rs = Math.max(0, Math.ceil(s.L / 2.5) - 1); resets += rs; Tm += s.L / 1.0 + rs * 2.0; } }
    const T0 = Tm + Tt, fm = Tm / T0, ft2 = Tt / T0;
    const csi = clamp(5 + (lc === "smooth" ? 24 * Math.pow(v / 1.4, 1.3) * f * fm + 1.2 * segs.length * f : lc === "tele" ? 0.25 * jumps : 0.4 * resets) + (tn[1] ? 0.15 * nSnap : (lc === "room" ? 4 : 30) * f * ft2), 0, 100);
    const dis = lc === "tele" ? jumps : lc === "room" ? resets : 0;
    const eyeV = P.calib ? +P.eye : 1.70, sErr = (+P.ws * +P.eye / eyeV - 1) * 100;
    const res = +P.tex || 4096, bpp = P.comp ? 1 : 4, mapMB = res * res * bpp * 4 / 3 / 1048576, nMat = P.pre ? 9 : 3, mem = nMat * 3 * mapMB, over = mem > BUDGET_MB, hz = +P.hz || 90, bud = 1000 / hz, base = GPU0 + (over ? 6 : 0) + (hz >= 120 ? 0.6 : 0);
    const hitch = P.pre ? 0.3 : 3 * mapMB / 3000 * 1000 + (P.comp ? 3 * 2 : 3 * 40 * (res / 4096) ** 2), drop = Math.max(0, Math.ceil((base + hitch) / bud) - 1);
    return { lc, T: T0, csi, dis, nSnap, sErr, ceil: H * (1 + sErr / 100), mem, over, bud, base, hitch, drop, v, hz };
  }
  let pcache = null; const planC = () => pcache || (pcache = plan());
  const CSIt = (c) => c < 20 ? "бага" : c < 40 ? "дунд" : "өндөр";
  function score(p) { const ok = { csi: p.csi < 20, scale: Math.abs(p.sErr) <= 3, mem: !p.over, frame: p.base <= p.bud, hitch: p.drop === 0, time: p.T <= TMAX }; return { ok, s: (ok.csi ? 25 : 0) + (ok.scale ? 20 : 0) + (ok.mem ? 15 : 0) + (ok.frame ? 15 : 0) + (ok.hitch ? 15 : 0) + (ok.time ? 10 : 0) }; }
  function swap(kk, manual) {
    if (!own(SURF, kk)) return; var3[kk] = (var3[kk] + 1) % 3; mats[kk].color.copy(X.col(SURF[kk][1][var3[kk]])); const p = planC(); swaps++;
    if (st === "run") spikes.push(p.base + p.hitch);
    else { ts += 0.5; X.plot(0, +ts.toFixed(2), +p.base.toFixed(1)); X.plot(0, +(ts + 0.1).toFixed(2), +clamp(p.base + p.hitch, 0, 300).toFixed(1)); X.plot(0, +(ts + 0.2).toFixed(2), +p.base.toFixed(1)); ts += 0.2; }
    if (manual) X.note(`${SURF[kk][0]} → ${SURF[kk][2][var3[kk]]}: гацалт ${nf(p.hitch, 1)} мс${p.drop ? `, ${p.drop} кадр алгасав (reprojection)` : ", кадр алгасаагүй"}`, p.drop > 0);
    dirty = true;
  }
  function pose(x, y, h) { av.position.set(x, 0, -y); av.rotation.y = Math.PI / 2 + h; }
  function startRun() {
    seed = newSeed(); r = rng(seed); st = "run"; ts = 0; plT = 0; spikes = []; swaps = 0; run = { i: 0, s: 0, wait: 0, jt: 0 };
    X.chartCfg(CH()); pose(WPT[0][0], WPT[0][1], segs[0].h); X.step(1);
  }
  function stepRun(dt) {
    const p = planC(), lc = p.lc, seg = segs[run.i]; ts += dt;
    if (run.wait > 0) { run.wait -= dt; if (!turn()[1]) av.rotation.y += dt * 1.05; if (run.wait <= 0) { run.i++; run.s = 0; run.jt = 0; if (run.i >= segs.length) return finishRun(p); } }
    else {
      if (lc === "tele") { run.jt += dt; if (run.jt >= 1.4) { run.jt = 0; run.s = Math.min(seg.L, run.s + 3.0); } } else run.s = Math.min(seg.L, run.s + (lc === "smooth" ? p.v : 1.0) * dt);
      const f = run.s / (seg.L || 1), x = lerp(seg.a[0], seg.b[0], f), y = lerp(seg.a[1], seg.b[1], f); pose(x, y, seg.h);
      if (lc === "tele") { const g2 = Math.min(1, (run.s + 3) / (seg.L || 1)), nx = lerp(seg.a[0], seg.b[0], g2), ny = lerp(seg.a[1], seg.b[1], g2);
        for (let i = 0; i < 24; i++) { const u = i / 23, q = ARC[i]; q[0] = lerp(x, nx, u); q[1] = 1.2 + 1.2 * u - 2.4 * u * u; q[2] = -lerp(y, ny, u); } arc.set(ARC); arc.ln.visible = run.jt > 0.4; } else arc.ln.visible = false;
      if (lc === "room") { const gx = Math.round(x / 2.5) * 2.5, gy = Math.round(y / 2.5) * 2.5;
        for (let i = 0; i < 5; i++) { GRD[i][0] = gx + GCS[i][0] * 1.5; GRD[i][2] = -(gy + GCS[i][1] * 1.5); } guard.set(GRD); guard.ln.visible = true; } else guard.ln.visible = false;
      if (run.s >= seg.L - 1e-6) { run.wait = turn()[1] ? 0.9 : 1.5; swap(SK[run.i % 3], false); }
    }
    plT += dt; if (plT >= 0.1) { plT = 0; let v = p.base + 0.5 * r.g(); if (spikes.length) v = spikes.shift(); X.plot(0, +ts.toFixed(2), +clamp(v, 0, 300).toFixed(1)); }
  }
  function finishRun(p) {
    st = "idle"; arc.ln.visible = guard.ln.visible = false; const sc = score(p);
    X.row([LOC[p.lc].split(" (")[0], +p.T.toFixed(0), +p.csi.toFixed(0), p.dis, +p.sErr.toFixed(1), Math.round(p.mem), +(p.base + p.hitch).toFixed(1), p.drop * swaps, sc.s]);
    const fl = []; if (!sc.ok.csi) fl.push(`тав тухгүй байдлын индекс ${nf(p.csi, 0)} (${CSIt(p.csi)}) — teleport ба snap эргэлт, виньетка, бага хурд`); if (!sc.ok.scale) fl.push(`масштабын алдаа ${nf(p.sErr, 1)} % — нүдний өндрийг тохируулах, ертөнцийн масштаб 1.00`);
    if (!sc.ok.mem) fl.push(`текстурын санах ой ${nf(p.mem, 0)} МБ > ${BUDGET_MB} МБ — шахалт (ASTC/BC7), нягтрал бууруулах`); if (!sc.ok.frame) fl.push(`суурь кадр ${nf(p.base, 1)} мс > ${nf(p.bud, 1)} мс (${p.hz} Гц)`); if (!sc.ok.hitch) fl.push(`солих үеийн гацалт ${nf(p.hitch, 0)} мс → ${p.drop} кадр алгасна — урьдчилан ачаалах`); if (!sc.ok.time) fl.push(`хяналтын хугацаа ${nf(p.T, 0)} с > ${TMAX} с`);
    X.result(`<b>${LOC[p.lc]}:</b> маршрут ${nf(ROUTE, 1)} м, хугацаа ${nf(p.T, 0)} с, CSI = ${nf(p.csi, 0)} (${CSIt(p.csi)}), баримжаа алдах үйлдэл ${p.dis}; таазыг ${nf(p.ceil, 2)} м мэт харна (${nf(p.sErr, 1)} %). ${fl.length ? "Засах: " + fl.join("; ") + "." : "VR хяналт тав тухтай, үнэн масштабтай, кадр алгасахгүй."} <b>Оноо ${sc.s}/100</b>`);
    X.step(sc.s >= 85 ? 4 : 3);
  }
  function drawScr() {
    const p = planC(), sc = score(p);
    scr.set((c, Wc, Hc) => {
      const cx = 170, cy = 190, R = 140; c.fillStyle = "#1e293b"; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.fill();
      c.save(); c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.clip(); c.fillStyle = SURF.wall[1][var3.wall]; c.fillRect(cx - R, cy - R, 2 * R, R * 1.05); c.fillStyle = SURF.floor[1][var3.floor]; c.fillRect(cx - R, cy + R * 0.05, 2 * R, R);
      c.fillStyle = SURF.sofa[1][var3.sofa]; c.fillRect(cx - 70, cy - 5, 140, 46); c.fillRect(cx - 70, cy - 40, 140, 36);
      const vg = c.createRadialGradient(cx, cy, R * (1 - 0.8 * +P.vig / 100) * 0.85, cx, cy, R); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, `rgba(0,0,0,${clamp(0.15 + +P.vig / 60, 0, 1)})`); c.fillStyle = vg; c.fillRect(cx - R, cy - R, 2 * R, 2 * R); c.restore();
      txt(c, `Харагдац · виньетка ${+P.vig} %`, cx, cy + R + 26, { f: F(18, 600), c: "#94a3b8", a: "center" });
      const rows = [[`CSI ${nf(p.csi, 0)} (${CSIt(p.csi)})`, sc.ok.csi], [`Масштаб ${p.sErr >= 0 ? "+" : ""}${nf(p.sErr, 1)} %`, sc.ok.scale], [`Тааз ${nf(p.ceil, 2)} м мэт (бодит ${H})`, sc.ok.scale], [`Санах ой ${grp(p.mem)} МБ`, sc.ok.mem], [`Кадр ${nf(p.base, 1)} / ${nf(p.bud, 1)} мс`, sc.ok.frame], [`Солих гацалт ${nf(p.hitch, 0)} мс`, sc.ok.hitch], [`Хугацаа ${nf(p.T, 0)} с`, sc.ok.time]];
      rows.forEach(([t2, ok], i) => txt(c, (ok ? "✓ " : "✗ ") + t2, 350, 60 + i * 40, { f: F(21), c: ok ? "#86efac" : "#fca5a5", mw: 430 }));
      c.fillStyle = "#1e293b"; c.fillRect(350, 350, 420, 22); c.fillStyle = p.over ? "#ef4444" : "#22c55e"; c.fillRect(350, 350, 420 * clamp(p.mem / BUDGET_MB, 0, 1), 22); txt(c, `Текстур ${P.tex}² · ${P.comp ? "ASTC 1 Б/px" : "RGBA8 4 Б/px"} · ${P.pre ? "9 материал урьдчилан" : "3 материал"}`, 350, 392, { f: F(17, 600), c: "#94a3b8", mw: 430 });
      txt(c, `${LOC[loc()]} · ${turn()[0]} · ${p.hz} Гц`, 20, 430, { f: F(19, 600), c: "#cbd5e1", mw: Wc - 40 });
      txt(c, `Солих: ${SK.map((kk) => SURF[kk][0] + " — " + SURF[kk][2][var3[kk]]).join(" · ")}`, 20, 470, { f: F(18, 600), c: "#94a3b8", mw: Wc - 40 });
      txt(c, `Оноо ${sc.s}/100`, 20, Hc - 24, { f: F(22), c: "#f8fafc" });
    });
  }
  const CH = () => ({ x: "Хугацаа, с", y: "Кадрын хугацаа, мс", type: "line", series: [{ n: "GPU кадр", c: "#e11d48" }], lines: [{ y: +(1000 / (+P.hz || 90)).toFixed(1), n: `Төсөв ${+P.hz || 90} Гц`, c: "#16a34a" }] });
  const I = {
    title: "VR интерьерийн хяналт: масштаб, хөдлөх аргачлал, тав тух ба материалыг шууд солих",
    goal: "Захиалагчтай VR дизайны хяналт хийх: <b>нүдний өндрийн тохируулга</b> ба ертөнцийн масштабаар орон зай үнэн хэмжээгээр харагдах эсэхийг; <b>хөдлөх арга</b> (teleport, жигд, өрөөний хэмжээст), эргэлт, <b>виньетка</b>-ийн тав тухгүй байдал ба хугацаанд үзүүлэх нөлөөг; <b>материалыг шууд солих</b> үеийн текстурын санах ой, кадрын төсөв, гацалт (алгассан кадр)-ыг үнэлж оновчтой тохиргоо сонгох.",
    kit: ["VR малгай (72/90/120 Гц, бие даасан)", "Өрөөний хэмжээст хяналтын талбай 3 × 3 м", "Интерьерийн загвар (PBR, 3 гадаргуу × 3 хувилбар)", "Текстурын шахалт (KTX2: ASTC/BC7)", "Тав тухын асуулга (SSQ)"],
    theory: "<p><b>Масштаб:</b> хэрэглэгч орон зайг өөрийн нүдний өндрөөр хэмждэг: харагдах хэмжээ ≈ S·k<sub>ертөнц</sub>·h<sub>бодит</sub>/h<sub>виртуал</sub>. Тохируулаагүй (анхны 1.70 м) үед 1.55 м нүдтэй хүн таазыг ≈ 9 % намхан харна; зөвшөөрөх алдаа ±3 %.</p>" +
      "<p><b>Тав тух (сургалтын загвар, SSQ-ийн чиг хандлагаар):</b> харааны хөдөлгөөн (vection) хурд, жигд эргэлт, хурдатгалын тоогоор өсөж, виньетка захын харааг хааж бууруулна; teleport vection-гүй боловч үсрэлт бүр орон зайн баримжааг алдагдуулна; өрөөний хэмжээст алхалт хамгийн байгалийн. CSI &lt; 20 — бага.</p>" +
      "<p><b>Текстурын санах ой:</b> зураг бүр res²·B·4/3 (mip); RGBA8 B = 4, ASTC 4×4 / BC7 B = 1; материал бүр 3 зураг (өнгө, нормаль, ORM). <b>Кадрын төсөв</b> 1000/f мс (90 Гц → 11.1 мс). Шахаагүй 4K зургийг ачаалахад decode + upload хэдэн арван мс → кадр алгасна (reprojection); хувилбаруудыг урьдчилан ачаалах эсвэл шахах.</p>",
    safety: "VR хяналтыг 15–20 мин-аар хязгаарлаж завсарлага авна; хяналтын талбайг саадаас чөлөөлж, туслах хүн дэргэд байна; дотор муухайрвал шууд зогсооно; малгайн насны зааврыг мөрдөнө.",
    steps: ["Нүдний өндөр ба ертөнцийн масштабыг тохируулна", "Хөдлөх арга, эргэлт, виньеткаг сонгож маршрут явуулна", "Гадаргуу дээр дарж материал солино", "Санах ой, кадрын хугацаа, гацалтыг засна", "Оноо ≥ 85 тохиргоо олно"],
    params: [
      { k: "loc", n: "Хөдлөх арга", opts: Object.keys(LOC).map((kk) => [kk, LOC[kk]]), v: "smooth" }, { k: "spd", n: "Жигд хөдөлгөөний хурд", u: "м/с", min: 0.5, max: 3.0, step: 0.1, v: 2.2 },
      { k: "turn", n: "Эргэлт", opts: Object.keys(TURN).map((kk) => [kk, TURN[kk][0]]), v: "sm" }, { k: "vig", n: "Виньетка (харах өнцөг багасгах)", u: "%", min: 0, max: 60, step: 5, v: 0 },
      { k: "eye", n: "Хэрэглэгчийн бодит нүдний өндөр", u: "м", min: 1.45, max: 1.85, step: 0.01, v: 1.55 }, { k: "calib", n: "Нүдний өндрийг тохируулсан", bool: true, v: false }, { k: "ws", n: "Ертөнцийн масштаб (импорт)", min: 0.9, max: 1.1, step: 0.01, v: 1.0 },
      { k: "tex", n: "Текстурын нягтрал", opts: [["1024", "1K"], ["2048", "2K"], ["4096", "4K"]], v: "4096" }, { k: "comp", n: "Текстурын шахалт (ASTC/BC7)", bool: true, v: false }, { k: "pre", n: "Хувилбаруудыг урьдчилан ачаалах", bool: true, v: false },
      { k: "hz", n: "Шинэчлэлтийн давтамж", opts: [["72", "72 Гц"], ["90", "90 Гц"], ["120", "120 Гц"]], v: "90" }, { k: "tgt", n: "Солих гадаргуу", opts: SK.map((kk) => [kk, SURF[kk][0]]), v: "floor" },
    ],
    actions: [{ k: "run", n: "Хяналтын маршрут эхлүүлэх", pri: true, icon: "play" }, { k: "swap", n: "Материал солих", icon: "bolt" }, { k: "cal", n: "Нүдний өндрийг тохируулах", icon: "check" }],
    chart: CH(), cols: ["Хөдлөх арга", "Хугацаа, с", "CSI", "Баримжаа", "Масштаб, %", "Санах ой, МБ", "Кадр max, мс", "Алгассан", "Оноо"],
    view: { pos: [-0.4, 9.6, 12.4], target: [-0.4, 0.6, -0.2] },
    reset() { pcache = null; st = "idle"; seed = 1; ts = 0; swaps = 0; spikes = []; for (const kk of SK) { var3[kk] = 0; mats[kk].color.copy(X.col(SURF[kk][1][0])); } arc.ln.visible = guard.ln.visible = false; pose(WPT[0][0], WPT[0][1], segs[0].h); X.chartCfg(CH()); X.result(null); dirty = true; },
    onParam(k) { pcache = null; if (k === "hz" && st !== "run") { ts = 0; X.chartCfg(CH()); } if (k === "eye" || k === "calib" || k === "ws") X.step(0); if (k === "tex" || k === "comp" || k === "pre" || k === "hz") X.step(3); dirty = true; },
    onAction(k) {
      if (k === "run") { if (st === "run") return; startRun(); }
      else if (k === "swap") { swap(own(SURF, P.tgt) ? P.tgt : "floor", true); X.step(2); }
      else if (k === "cal") { X.setParam("calib", true); X.setParam("ws", 1.0); pcache = null; X.note(`Нүдний өндөр ${nf(+P.eye, 2)} м-ээр тохируулав — масштабын алдаа ${nf(plan().sErr, 1)} %`); X.step(0); dirty = true; }
    },
    tick(dt) { dt = clamp(fin(dt), 0, 0.05); if (st === "run") { for (let i = 0; i < 3 && st === "run"; i++) stepRun(dt); dirty = true; } if (dirty && g8(dt)) { dirty = false; drawScr(); } },
    read() { const p = planC(); return [["CSI", nf(p.csi, 0), "/100"], ["Масштабын алдаа", nf(p.sErr, 1), "%"], ["Текстурын санах ой", grp(p.mem), "МБ"], ["Кадрын төсөв", nf(p.bud, 1), "мс"], ["Солих гацалт", nf(p.hitch, 1), "мс"], ["Хугацаа", nf(p.T, 0), "с"]]; },
    busy: () => st === "run",
    snap: () => ({ st, seed, v: SK.map((kk) => var3[kk]), run: run && st === "run" ? [run.i, +run.s.toFixed(3), +run.wait.toFixed(3)] : null }),
    load(s) {
      if (!s) return; pcache = null; if (Array.isArray(s.v)) SK.forEach((kk, i) => { const v = clamp(s.v[i] | 0, 0, 2); if (v !== var3[kk]) { var3[kk] = v; mats[kk].color.copy(X.col(SURF[kk][1][v])); } });
      const ns = oneOf(s.st, ["idle", "run"], "idle");
      if (ns === "run" && st !== "run") { startRun(); seed = (+s.seed >>> 0) || seed; r = rng(seed); if (Array.isArray(s.run)) { run.i = clamp(s.run[0] | 0, 0, segs.length - 1); run.s = num(s.run[1], 0, 0, segs[run.i].L); run.wait = num(s.run[2], 0, 0, 2); } }
      else if (ns === "idle" && st === "run") { st = "idle"; arc.ln.visible = guard.ln.visible = false; }
      dirty = true;
    },
    dispose() { for (const l of [route, arc, guard]) l.dispose(); B.free(); },
  };
  return I;
};

/* ======================= acoustic — нээлттэй оффис: ярианы орон зайн задрал ба нууцлал (ISO 3382-3) ======================= */
M.acoustic = (X) => {
  const P = X.p, B = bag(), RW = 18, RD = 10, ZS = 1.2, LY = 4.75, X0 = 1.5, C0 = 343, NI = 8;
  const FB = [125, 250, 500, 1000, 2000, 4000, 8000], LS = [49.9, 54.3, 58.0, 52.0, 44.8, 38.8, 33.5], AW = [-16.1, -8.6, -3.2, 0, 1.2, 1.0, -1.1];
  const SA = [0.085, 0.127, 0.230, 0.233, 0.309, 0.224, 0.173], SB = [0.085, 0.078, 0.065, 0.011, 0.047, 0.095], FM = [0.63, 0.8, 1, 1.25, 1.6, 2, 2.5, 3.15, 4, 5, 6.3, 8, 10, 12.5], NF = FM.length;
  const CEIL = { hard: ["Гипс хавтан (ойлгогч)", [0.29, 0.10, 0.05, 0.04, 0.07, 0.09, 0.09], "#e5e7eb"], E: ["Шингээгч, E анги", [0.10, 0.15, 0.20, 0.20, 0.25, 0.25, 0.25], "#d6d3d1"], C: ["Шингээгч, C анги", [0.30, 0.50, 0.65, 0.70, 0.75, 0.70, 0.65], "#cbd5e1"], A: ["Шингээгч, A анги (40 мм)", [0.45, 0.85, 1.0, 1.0, 1.0, 0.95, 0.90], "#bfdbfe"] };
  const FLR = { lino: ["Линолеум", [0.02, 0.03, 0.03, 0.03, 0.04, 0.04, 0.05], "#a8a29e"], carpet: ["Хивсэн хавтан", [0.05, 0.10, 0.20, 0.35, 0.50, 0.60, 0.65], "#64748b"] };
  const NC = { 25: [44, 37, 31, 27, 24, 22, 21], 30: [48, 41, 35, 31, 29, 28, 27], 35: [52, 45, 40, 36, 34, 33, 32], 40: [56, 50, 45, 41, 39, 38, 37] };
  // маскингийн спектрийн хэлбэр, хана/хананы хавтан/тавилга-хүний шингээлт; хуваалтын flanking хязгаар, дараагийн хуваалт бүрийн нэмэлт, тавилгын тархалтын сулрал дБ/м
  const MSH = [2, 1, 0, -3, -6, -10, -14], AWL = [0.10, 0.06, 0.05, 0.04, 0.05, 0.05, 0.05], APN = [0.35, 0.85, 1.0, 1.0, 1.0, 1.0, 0.95], AFU = [0.3, 0.5, 0.8, 1.0, 1.1, 1.1, 1.1];
  const FLK = 6, DIL = 2, DILM = 12, BL0 = 0.2, BLS = 0.6, BH = 0.5;
  const lg = (v) => 10 * Math.log10(Math.max(v, 1e-30)), sumA = (L) => lg(L.reduce((a, v, b) => a + 10 ** ((v + AW[b]) / 10), 0)), MSA = sumA(MSH);
  const nWS = (p) => Math.min(NI, Math.floor((RW - 1 - X0) / p) + 1), fr = (v) => Number.isFinite(v) && v < 50 ? nf(v, 1) : "> 50";
  // хайрцаг өрөөний дүрс эх үүсвэр нэг тэнхлэгт: [байрлал, ойр хананы ойлт, хол хананы ойлт]
  function axisImg(s, L, K) { const o = []; for (let a = -K; a <= K; a++) { o.push(2 * a * L + s, Math.abs(a), Math.abs(a)); o.push(2 * a * L - s, a >= 1 ? a - 1 : 1 - a, a >= 1 ? a : -a); } return o; }
  function model(mask) {
    const H = +P.H, p = +P.pitch, hs = +P.hs, wa = +P.wa / 100, nw = nWS(p), ac = pick(CEIL, P.ceil, "hard")[1], af = pick(FLR, P.floor, "lino")[1], ncv = pick(NC, String(P.nc), "25");
    const V = RW * RD * H, S = RW * RD, Sw = 2 * (RW + RD) * H, T = [], Ln = [], aw = [], rc = [], rf = [], off = mask - MSA;
    for (let b = 0; b < 7; b++) {
      aw[b] = wa * APN[b] + (1 - wa) * AWL[b]; const ce = 0.9 * ac[b] + 0.1 * 0.05; rc[b] = 1 - ce; rf[b] = 1 - af[b];
      T[b] = 0.161 * V / (S * ce + S * af[b] + Sw * aw[b] + 4 * nw * AFU[b]); Ln[b] = lg(10 ** (ncv[b] / 10) + (mask > 0 ? 10 ** ((MSH[b] + off) / 10) : 0));
    }
    const ix = axisImg(X0, RW, 1), iy = axisImg(LY, RD, 1), iz = axisImg(ZS, H, 5), cs = new Float64Array(NF), sn = new Float64Array(NF), bL = BL0 + BLS * Math.max(0, hs - ZS) / 0.6, rec = [];
    for (let i = 1; i < nw; i++) {
      const xr = X0 + i * p, r = i * p, E = new Float64Array(7), Re = new Float64Array(7 * NF), Im = new Float64Array(7 * NF), IL = new Float64Array(7);
      for (let b = 0; b < 7; b++) { let il = 0; if (hs > ZS) { const a = p / 2, h = hs - ZS, N = 2 * (Math.hypot(a, h) + Math.hypot(r - a, h) - r) * FB[b] / C0; il = -10 * Math.log10(1 / (3 + 20 * N) + 10 ** (-FLK / 10)) + Math.min(DILM, DIL * (i - 1)); } IL[b] = 10 ** (-il / 10); }
      for (let a = 0; a < ix.length; a += 3) for (let c = 0; c < iy.length; c += 3) for (let z = 0; z < iz.length; z += 3) {
        const d = Math.hypot(xr - ix[a], LY - iy[c], ZS - iz[z]), tt = TAU * d / C0, nwl = ix[a + 1] + ix[a + 2] + iy[c + 1] + iy[c + 2], low = iz[z + 2] === 0, g = 10 ** (-(low ? bL : BH) * d / 10) / (d * d);
        for (let f = 0; f < NF; f++) { cs[f] = Math.cos(FM[f] * tt); sn[f] = Math.sin(FM[f] * tt); }
        for (let b = 0; b < 7; b++) { const e = g * (1 - aw[b]) ** nwl * rf[b] ** iz[z + 1] * rc[b] ** iz[z + 2] * (low ? IL[b] : 1); E[b] += e; for (let f = 0; f < NF; f++) { Re[b * NF + f] += e * cs[f]; Im[b * NF + f] += e * sn[f]; } }
      }
      const Lb = [], mti = [];
      for (let b = 0; b < 7; b++) {
        Lb[b] = LS[b] + lg(E[b]); const ms = 1 / (1 + 10 ** (-(Lb[b] - Ln[b]) / 10)); let s = 0;
        for (let f = 0; f < NF; f++) { const m = clamp(Math.hypot(Re[b * NF + f], Im[b * NF + f]) / E[b] * ms, 1e-6, 1 - 1e-6); s += (clamp(lg(m / (1 - m)), -15, 15) + 15) / 30; }
        mti[b] = s / NF;
      }
      let sti = 0; for (let b = 0; b < 7; b++) sti += SA[b] * mti[b]; for (let b = 0; b < 6; b++) sti -= SB[b] * Math.sqrt(mti[b] * mti[b + 1]);
      rec.push({ i, r, Lb, LA: sumA(Lb), sti: clamp(sti, 0, 1) });
    }
    const use = rec.filter((q) => q.r >= 2 - 1e-9 && q.r <= 16 + 1e-9), fL = lsq(use.map((q) => Math.log2(q.r)), use.map((q) => q.LA)), fS = lsq(use.map((q) => q.r), use.map((q) => q.sti));
    const rAt = (v) => !fS || fS.k >= -1e-6 ? Infinity : Math.max(0, (v - fS.b) / fS.k);
    return { nw, T, Ln, LnA: sumA(Ln), rec, fL, fS, D2S: fL ? -fL.k : NaN, Lp4: fL ? 2 * fL.k + fL.b : NaN, rD: rAt(0.5), rP: rAt(0.2), T5: (T[2] + T[3]) / 2 };
  }
  const score = (m) => { const ok = { rD: m.rD <= 5, d2: m.D2S >= 7, l4: m.Lp4 <= 48, bg: m.LnA >= 35 && m.LnA <= 45 }; return { ok, s: (ok.rD ? 30 : 0) + (ok.d2 ? 25 : 0) + (ok.l4 ? 25 : 0) + (ok.bg ? 20 : 0) }; };
  // ---- 3D: 18 × 10 м оффис (масштаб 0.62), 4 эгнээ ширээ, хуваалт, хэмжилтийн шугам
  const k = 0.62, rg = new T.Group(), rb = new T.Group(); rg.scale.setScalar(k); rg.position.set(-8.2, 0, RD * k / 2); rg.add(rb); X.g.add(rg);
  const mWall = B(mtl(X, "#e7e5e4", { r: 0.85 })), mFloor = B(mtl(X, "#a8a29e", { r: 0.9 })), ttx = B(ctex(floorCv("tile", "#ffffff", "#475569", { w: 256, n: 4, gw: 3 }))); ttx.wrapS = ttx.wrapT = T.RepeatWrapping; ttx.repeat.set(RW / 2.4, RD / 2.4);
  const mCeil = B(mtl(X, "#ffffff", { r: 0.9, map: ttx, op: 0.28, side: 1 })), cG = B(new T.PlaneGeometry(RW, RD)); cG.rotateX(Math.PI / 2); cG.translate(RW / 2, 0, -RD / 2);
  const ceil = new T.Mesh(cG, mCeil); ceil.renderOrder = 2; rg.add(ceil); X.tag(ceil, "Таазны хавтан — шингээлтийн анги (EN ISO 11654)");
  const ROWS = [[LY, 0], [7.05, 1], [1.2, 0], [3.5, 1]], SPINE = [5.9, 2.35], _c = new T.Color();
  const dkI = imesh(X, B(fgeo("desk", 1.4, 0.8, 0.74)), B(mtl(X, "#e7e5e4", { r: 0.6 })), 4 * NI, rg), psI = imesh(X, B(fgeo("seated", 0, 0, 0.55)), B(mtl(X, "#ffffff", { r: 0.7 })), 4 * NI, rg);
  const scI = imesh(X, B(boxG(1, 1, 1)), B(mtl(X, "#6b7280", { r: 0.95 })), 4 * (NI - 1) + 2, rg), rcI = imesh(X, B(new T.SphereGeometry(0.16, 14, 10)), B(basic(X, "#ffffff")), NI - 1, rg);
  const spI = imesh(X, B(cylG(0.16, 0.03, 0, -0.03, 0, 16)), B(basic(X, "#22d3ee")), 18, rg), pnI = imesh(X, B(boxG(1.2, 1.2, 0.05)), B(mtl(X, "#94a3b8", { r: 1 })), 24, rg);
  X.tag(dkI, "Ажлын байр (ширээ 1.4 × 0.8 м)"); X.tag(scI, "Ширээний хуваалт — Маекавагийн хаалт"); X.tag(rcI, "Хүлээн авах цэг (чих 1.2 м) — өнгө нь STI"); X.tag(spI, "Маскингийн чанга яригч"); X.tag(pnI, "Хананы шингээгч хавтан (A анги)");
  const mic = new T.Group(); rg.add(mic); mic.add(new T.Mesh(B(cylG(0.012, 1.2, 0, 0, 0, 8)), B(mtl(X, "#334155", { m: 0.6 })))); mic.add(new T.Mesh(B(new T.SphereGeometry(0.05, 12, 8).translate(0, 1.24, 0)), B(mtl(X, "#111827", { r: 0.3 })))); X.tag(mic, "Хэмжих микрофон (1-р анги)");
  const wvM = B(basic(X, "#f97316", { op: 0.5, side: 1, add: true })), wave = new T.Mesh(B(new T.RingGeometry(0.94, 1, 64)), wvM); wave.rotation.x = -Math.PI / 2; wave.position.set(X0, 1.2, -LY); wave.visible = false; rg.add(wave);
  const { g: sg, scr } = stand(X, 3.6, 3.0, 0.85, { px: 800 }); X.add(sg, 5.6, 0, -0.9, -0.4);
  let mdl = null, st = "idle", mi = 0, t = 0, wph = 0, lastH = -1, mx = X0 + 2, dirty = true;
  const g8 = gate(8), CH = { x: "Зай r, м", y: "STI", type: "both", series: [{ n: "STI (ажлын байр)", c: "#2563eb" }, { n: "Шугаман регресс", c: "#94a3b8" }], lines: [{ y: 0.5, n: "0.50 → r_D", c: "#dc2626" }, { y: 0.2, n: "0.20 → r_P", c: "#16a34a" }] };
  function shell() {
    const H = +P.H; if (H === lastH) return; lastH = H; clearG(rb);
    const sh = roomShell(RW, RD, H, { n: [{ u0: 2, u1: 5, y0: 0.9, y1: 2.3 }, { u0: 7, u1: 10, y0: 0.9, y1: 2.3 }, { u0: 12, u1: 15, y0: 0.9, y1: 2.3 }] }, { wall: mWall, floor: mFloor }); sh.M.ceil.visible = false; rb.add(sh.g); X.tag(sh.M.floor, "Шал");
  }
  function layout() {
    const p = +P.pitch, nw = nWS(p), hs = +P.hs, H = +P.H, wa = +P.wa / 100;
    ROWS.forEach(([py, f], r) => {
      for (let i = 0; i < NI; i++) { const id = r * NI + i; if (i >= nw) { hide(dkI, id); hide(psI, id); continue; } const x = X0 + i * p; put(dkI, id, x, 0, -(py + (f ? -0.75 : 0.75)), 1, 1, 1, 0, f ? Math.PI : 0, 0); put(psI, id, x, 0, -py, 1, 1, 1, 0, f ? 0 : Math.PI, 0); _c.set(r === 0 && i === 0 ? "#f97316" : "#64748b"); psI.setColorAt(id, _c); }
      for (let i = 0; i < NI - 1; i++) { const id = r * (NI - 1) + i; if (i >= nw - 1 || hs < 0.05) hide(scI, id); else put(scI, id, X0 + (i + 0.5) * p, 0, -(py + (f ? -0.55 : 0.55)), 0.04, hs, 1.5); }
    });
    SPINE.forEach((y, j) => { const id = 4 * (NI - 1) + j; if (hs < 0.05) hide(scI, id); else put(scI, id, X0 + (nw - 1) * p / 2, 0, -y, (nw - 1) * p + 1.4, hs, 0.04); });
    for (let j = 0; j < 18; j++) { if (+P.mask > 0) put(spI, j, 1.5 + 3 * (j % 6), H - 0.01, -(1.67 + 3.33 * ((j / 6) | 0))); else hide(spI, j); }
    const np = Math.round(wa * 24); for (let j = 0; j < 24; j++) { if (j >= np) { hide(pnI, j); continue; } if (j < 12) put(pnI, j, 1.5 + 1.25 * j, 1.0, -0.03); else { const q = j - 12, ex = q % 2 ? RW - 0.03 : 0.03; put(pnI, j, ex, 1.0, -(1.5 + 1.4 * ((q / 2) | 0)), 1, 1, 1, 0, Math.PI / 2, 0); } }
    for (const im of [dkI, psI, scI, spI, pnI]) im.instanceMatrix.needsUpdate = true; if (psI.instanceColor) psI.instanceColor.needsUpdate = true;
  }
  function paint() {
    const m = mdl; for (let j = 0; j < NI - 1; j++) { const q = m.rec[j]; if (!q) { hide(rcI, j); continue; } put(rcI, j, X0 + q.i * +P.pitch, 1.25, -LY); const h = heatHex(1 - clamp((q.sti - 0.2) / 0.5, 0, 1)); _c.setRGB(h[0] / 255, h[1] / 255, h[2] / 255); rcI.setColorAt(j, _c); }
    rcI.instanceMatrix.needsUpdate = true; if (rcI.instanceColor) rcI.instanceColor.needsUpdate = true;
  }
  function apply() {
    shell(); mCeil.color.copy(X.col(pick(CEIL, P.ceil, "hard")[2])); mFloor.color.copy(X.col(pick(FLR, P.floor, "lino")[2])); ceil.position.y = +P.H;
    layout(); mdl = model(+P.mask); paint(); mx = X0 + +P.pitch; mic.position.set(mx, 0, -(LY - 0.35)); dirty = true;
  }
  function report() {
    const m = mdl, s = score(m);
    X.row([pick(CEIL, P.ceil, "hard")[0].split(" (")[0], +(+P.hs).toFixed(1), +P.mask > 0 ? +P.mask : "—", +m.D2S.toFixed(1), +m.Lp4.toFixed(1), fr(m.rD), fr(m.rP), +m.LnA.toFixed(1), s.s]);
    const fl = []; if (!s.ok.d2) fl.push(`D2,S = ${nf(m.D2S, 1)} < 7 дБ — A ангийн тааз, ≥ 1.5 м хуваалт, хананы шингээгч`); if (!s.ok.l4) fl.push(`L_p,A,S,4m = ${nf(m.Lp4, 1)} > 48 дБ — таазны шингээлт, хуваалт`); if (!s.ok.rD) fl.push(`r_D = ${fr(m.rD)} > 5 м — маскинг (40–45 дБА), хуваалт`); if (!s.ok.bg) fl.push(m.LnA < 35 ? `L_p,A,B = ${nf(m.LnA, 1)} дБА — хэт нам гүм, яриа тод сонсогдоно (маскинг нэм)` : `L_p,A,B = ${nf(m.LnA, 1)} > 45 дБА — арын шуугиан хэт чанга`);
    X.result(`<b>${pick(CEIL, P.ceil, "hard")[0]}, хуваалт ${+P.hs > ZS ? nf(+P.hs, 1) + " м" : "үр дүнгүй (≤ 1.2 м)"}, маскинг ${+P.mask > 0 ? +P.mask + " дБА" : "үгүй"}:</b> D2,S = ${nf(m.D2S, 1)} дБ, L_p,A,S,4m = ${nf(m.Lp4, 1)} дБ, r_D = ${fr(m.rD)} м, r_P = ${fr(m.rP)} м, L_p,A,B = ${nf(m.LnA, 1)} дБА, T₅₀₀–₁₀₀₀ = ${nf(m.T5, 2)} с. ${fl.length ? "Засах: " + fl.join("; ") + "." : "ISO 3382-3-ийн зорилтот утгууд хангагдав."} <b>Оноо ${s.s}/100</b>`);
    X.step(s.s >= 85 ? 4 : 2);
  }
  function drawScr() {
    const m = mdl; if (!m) return; const s = score(m);
    scr.set((c, Wc, Hc) => {
      txt(c, "ISO 3382-3 · ярианы орон зайн задрал", 20, 24, { f: F(21), c: "#f8fafc", mw: 470 });
      const pts = m.rec.map((q) => [Math.log2(q.r), q.LA]), ln = m.fL ? [[1, m.fL.k + m.fL.b], [4, 4 * m.fL.k + m.fL.b]] : [];
      mini(c, 20, 44, 470, 250, [{ pts: ln, c: "#f8fafc", lw: 2 }, { pts, c: "#f97316", dot: 7 }], [0.5, 4.2], [20, 65], { hl: [{ y: 48, c: "#16a34a" }], vl: [{ x: 2, c: "#64748b" }], xl: "log₂ r (2 · 4 · 8 · 16 м)", yl: "L_p,A,S, дБ" });
      const L2 = [[`D2,S = ${nf(m.D2S, 1)} дБ (≥ 7)`, s.ok.d2], [`L_p,A,S,4m = ${nf(m.Lp4, 1)} дБ (≤ 48)`, s.ok.l4], [`r_D = ${fr(m.rD)} м (≤ 5)`, s.ok.rD], [`L_p,A,B = ${nf(m.LnA, 1)} дБА (35–45)`, s.ok.bg]];
      L2.forEach(([t2, ok], i) => txt(c, (ok ? "✓ " : "✗ ") + t2, 505, 64 + i * 40, { f: F(20), c: ok ? "#86efac" : "#fca5a5", mw: 285 }));
      [`r_P = ${fr(m.rP)} м`, `T₅₀₀–₁₀₀₀ = ${nf(m.T5, 2)} с`, `STI (${nf(m.rec[0]?.r, 1)} м) = ${nf(m.rec[0]?.sti, 2)}`, `${m.nw} ажлын байр · алхам ${nf(+P.pitch, 1)} м`].forEach((t2, i) => txt(c, t2, 505, 230 + i * 36, { f: F(18, 600), c: "#cbd5e1", mw: 285 }));
      const q4 = m.rec.reduce((a, q) => (!a || Math.abs(q.r - 4) < Math.abs(a.r - 4) ? q : a), null), y0 = 590, hh = 230, bw = 470 / 7;
      txt(c, `Спектр ${q4 ? nf(q4.r, 1) : "—"} м-т: яриа ба арын шуугиан, дБ`, 20, 330, { f: F(18, 600), c: "#94a3b8", mw: 470 });
      for (let b = 0; b < 7; b++) { const x = 20 + b * bw, h1 = clamp(((q4 ? q4.Lb[b] : 0) - 10) / 60, 0, 1) * hh, h2 = clamp((m.Ln[b] - 10) / 60, 0, 1) * hh; c.fillStyle = "#f97316"; c.fillRect(x + 6, y0 - h1, bw / 2 - 8, h1); c.fillStyle = "#38bdf8"; c.fillRect(x + bw / 2, y0 - h2, bw / 2 - 8, h2); txt(c, ["125", "250", "500", "1к", "2к", "4к", "8к"][b], x + bw / 2, y0 + 16, { f: F(16, 600), c: "#94a3b8", a: "center" }); }
      txt(c, "■ яриа", 505, 420, { f: F(18, 600), c: "#f97316" }); txt(c, "■ арын шуугиан + маскинг", 505, 450, { f: F(18, 600), c: "#38bdf8", mw: 285 });
      txt(c, `Оноо ${s.s}/100`, 505, Hc - 30, { f: F(24), c: "#f8fafc" });
    });
  }
  function tune() {
    let best = null, bR = Infinity; for (let v = 30; v <= 48; v++) { const m = model(v); if (m.LnA > 45) continue; if (m.rD <= 5) { best = v; break; } if (best === null || m.rD < bR) { best = v; bR = m.rD; } }
    if (!best) { X.note("Маскинг нэмэхэд арын шуугиан 45 дБА-аас давна — эхлээд арын шуугианыг (NC) бууруул", true); return; }
    X.setParam("mask", best); apply(); X.note(`Маскинг ${best} дБА: r_D = ${fr(mdl.rD)} м, L_p,A,B = ${nf(mdl.LnA, 1)} дБА`, mdl.rD > 5); X.step(3);
  }
  const I = {
    title: "Нээлттэй оффисын акустик: ярианы орон зайн задрал, STI ба нууцлал (ISO 3382-3)",
    goal: "18 × 10 м нээлттэй оффист ярьж буй ажилтнаас бусад ажлын байр хүртэл <b>ярианы түвшин L<sub>p,A,S</sub></b> ба <b>ярианы ойлгомжийн индекс STI</b>-г тооцож, ISO 3382-3-ийн нэг тоот үзүүлэлтүүд — <b>D<sub>2,S</sub></b> (зай 2 дахин өсөхөд буурах дБ), <b>L<sub>p,A,S,4m</sub></b>, <b>сатаарах зай r<sub>D</sub></b> (STI = 0.50), <b>нууцлалын зай r<sub>P</sub></b> (STI = 0.20)-г тодорхойлох; таазны шингээлт, хуваалт, хананы хавтан, маскингийн системээр зорилтот утгад хүргэх.",
    kit: ["Ярианы спектртэй чанга яригч (ISO 3382-3, 57.4 дБА 1 м-т)", "1-р ангийн дуу хэмжигч, октав шүүлтүүр", "STI хэмжигч (IEC 60268-16)", "Таазны шингээгч A/C/E анги, хуваалт 1.2–1.8 м", "Маскингийн систем (таазны чанга яригч)"],
    theory: "<p><b>Тархалт:</b> хайрцаг өрөөний дүрс эх үүсвэр — шал/тааз 5-р эрэмбэ, хана 1-р эрэмбэ; ойлт бүр (1 − α<sub>октав</sub>), тавилгын тархалтын сулрал (доод зам 0.2–0.8, дээд зам 0.5 дБ/м). Хуваалт: эхнийх нь Маекава IL = 10·lg(3 + 20N), N = 2δ/λ, хажуугийн дифракц/ширээний ойлтоор 6 дБ-ээр хязгаарлагдана; дараагийн хуваалт бүр +2 дБ (≤ 12).</p>" +
      "<p><b>STI:</b> импульсийн хариунаас модуляцийн шилжих функц m(F) = |Σ E<sub>i</sub>·e<sup>−j2πFt<sub>i</sub></sup>| / Σ E<sub>i</sub> × 1/(1 + 10<sup>−SNR/10</sup>); 7 октав × 14 F (0.63–12.5 Гц); SNR<sub>eff</sub> = 10·lg(m/(1−m)) ∈ [−15, 15], TI = (SNR<sub>eff</sub> + 15)/30; STI = Σα<sub>k</sub>MTI<sub>k</sub> − Σβ<sub>k</sub>√(MTI<sub>k</sub>MTI<sub>k+1</sub>) (IEC 60268-16, сонсголын маскинг ба босгын залруулгагүй хялбаршуулсан).</p>" +
      "<p><b>ISO 3382-3:</b> 2–16 м-ийн цэгүүдээр L<sub>p,A,S</sub>-ийг lg₂r-ээр регресслэж D<sub>2,S</sub> = −налуу, L<sub>p,A,S,4m</sub>; STI-г r-ээр шугаман регресслэж r<sub>D</sub>, r<sub>P</sub>. Сайн оффис: D<sub>2,S</sub> ≥ 7 дБ, L<sub>p,A,S,4m</sub> ≤ 48 дБ, r<sub>D</sub> ≤ 5 м; арын шуугиан L<sub>p,A,B</sub> 35–45 дБА (хэт нам гүм бол яриа илүү сатаарна).</p>",
    safety: "Хэмжилтийн чанга яригчийг ажлын бус цагт ажиллуулна; маскингийн түвшинг 45 дБА-аас хэтрүүлэхгүй; таазны хавтан солихдоо өндөрт ажиллах журам мөрдөнө.",
    steps: ["Таазны шингээгч ба шалыг сонгоно", "Хуваалтын өндөр, ажлын байрны алхмыг тохируулна", "Хэмжилтийн шугамаар STI, L_p,A,S-ийг хэмжинэ", "Маскинг ба арын шуугианыг тааруулна", "ISO 3382-3-ийн зорилтот утгыг хангана"],
    params: [
      { k: "ceil", n: "Тааз", opts: Object.keys(CEIL).map((kk) => [kk, CEIL[kk][0]]), v: "hard" }, { k: "floor", n: "Шал", opts: Object.keys(FLR).map((kk) => [kk, FLR[kk][0]]), v: "lino" },
      { k: "wa", n: "Хананы шингээгч хавтан", u: "%", min: 0, max: 60, step: 10, v: 0 }, { k: "hs", n: "Хуваалтын өндөр (0 — байхгүй)", u: "м", min: 0, max: 1.8, step: 0.1, v: 0 },
      { k: "pitch", n: "Ажлын байрны алхам", u: "м", min: 1.6, max: 3.0, step: 0.1, v: 2.0 }, { k: "H", n: "Таазны өндөр", u: "м", min: 2.6, max: 4.0, step: 0.1, v: 2.8 },
      { k: "nc", n: "Агааржуулалтын шуугиан", opts: Object.keys(NC).map((kk) => [kk, "NC-" + kk]), v: "25" }, { k: "mask", n: "Маскинг (0 — унтраасан)", u: "дБА", min: 0, max: 48, step: 1, v: 0 },
    ],
    actions: [{ k: "meas", n: "Хэмжих (ISO 3382-3)", pri: true, icon: "play" }, { k: "tune", n: "Маскинг тааруулах", icon: "bolt" }],
    chart: CH, cols: ["Тааз", "Хуваалт, м", "Маскинг, дБА", "D2,S, дБ", "Lp,A,S,4m, дБ", "r_D, м", "r_P, м", "Lp,A,B, дБА", "Оноо"],
    view: { pos: [-0.4, 9.6, 12.4], target: [-0.4, 0.6, -0.2] },
    reset() { st = "idle"; mi = 0; t = 0; wave.visible = false; lastH = -1; apply(); X.chartCfg(CH); X.result(null); },
    onParam(k) { if (st === "meas") { st = "idle"; wave.visible = false; } apply(); X.step(k === "ceil" || k === "floor" || k === "wa" ? 0 : k === "nc" || k === "mask" ? 3 : 1); },
    onAction(k) {
      if (k === "meas") { if (st === "meas") return; st = "meas"; mi = 0; t = 0; wph = 0; wave.visible = true; X.chartCfg(CH); X.step(2); }
      else if (k === "tune") tune();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (st === "meas") {
        wph = (wph + dt) % 1.2; const f = wph / 1.2; wave.scale.setScalar(0.3 + 7 * f); wvM.opacity = 0.55 * (1 - f); t += dt; const q = mdl.rec[mi];
        if (!q) { st = "idle"; wave.visible = false; if (mdl.fS) { const r1 = mdl.rec[mdl.rec.length - 1].r; X.plot(1, 2, +clamp(2 * mdl.fS.k + mdl.fS.b, 0, 1).toFixed(3)); X.plot(1, +r1.toFixed(2), +clamp(r1 * mdl.fS.k + mdl.fS.b, 0, 1).toFixed(3)); } report(); }
        else { const x = X0 + q.i * +P.pitch, e = clamp(t / 0.35, 0, 1); mic.position.x = lerp(mx, x, e); if (t >= 0.5) { mx = x; X.plot(0, +q.r.toFixed(2), +q.sti.toFixed(3)); mi++; t = 0; } }
      }
      if (dirty && g8(dt)) { dirty = false; drawScr(); }
    },
    read() { const m = mdl; if (!m) return []; return [["D2,S", nf(m.D2S, 1), "дБ"], ["Lp,A,S,4m", nf(m.Lp4, 1), "дБ(A)"], ["r_D", fr(m.rD), "м"], ["r_P", fr(m.rP), "м"], ["Lp,A,B", nf(m.LnA, 1), "дБ(A)"], ["T (500–1000 Гц)", nf(m.T5, 2), "с"]]; },
    busy: () => st === "meas",
    snap: () => ({ st, mi, t: +t.toFixed(3) }),
    load(s) { if (!s) return; const ns = oneOf(s.st, ["idle", "meas"], "idle"); if (ns === "meas" && st !== "meas") { st = "meas"; wave.visible = true; X.chartCfg(CH); mi = clamp(s.mi | 0, 0, NI); t = num(s.t, 0, 0, 1); } else if (ns === "idle" && st === "meas") { st = "idle"; wave.visible = false; } },
    dispose() { clearG(rb); B.free(); },
  };
  return I;
};

/* ======================= tour — 360° виртуал аялал: equirectangular панорам, hotspot, аяллын граф ======================= */
M.tour = (X) => {
  const P = X.p, B = bag(), AWD = 9, ADP = 7, HT = 2.7, CUT = 1.4, PW = isLow() ? 384 : 512, PH = PW / 2, VW = 480, VH = 270, RPT = isLow() ? 12 : 16;
  // өрөө: [нэр, x0, y0, x1, y1, хананы өнгө, шал (0 — банз, 1 — хавтан), шалны өнгө]
  const ROOMS = [["Коридор", 3.4, 0, 5.4, 7, "#e7e5e4", 0, "#b08b5e"], ["Угаалгын өрөө", 0, 0, 3.4, 3, "#cfe3ea", 1, "#d4d4d8"], ["Унтлагын өрөө", 0, 3, 3.4, 7, "#eadfcf", 0, "#a47148"], ["Гал тогоо", 5.4, 0, 9, 2.5, "#f1f5f9", 1, "#e2e8f0"], ["Зочны өрөө", 5.4, 2.5, 9, 7, "#dde6d5", 0, "#b88a58"]];
  // хана: [x1, y1, x2, y2, нээлх [[u0, u1, z0, z1, төрөл]]] — 0 цонх, 1 хаалга/нээлх (гарц), 2 хаалттай хаалга
  const WL = [[0, 0, 9, 0, [[4.0, 4.9, 0, 2.1, 2]]], [9, 0, 9, 7, [[0.6, 1.8, 1.0, 2.2, 0]]], [0, 7, 9, 7, [[1.0, 2.4, 0.9, 2.3, 0], [6.0, 8.4, 0.9, 2.4, 0]]], [0, 0, 0, 7, [[4.6, 5.8, 1.0, 2.2, 0]]],
    [3.4, 0, 3.4, 7, [[1.0, 1.8, 0, 2.1, 1], [4.5, 5.4, 0, 2.1, 1]]], [5.4, 0, 5.4, 7, [[0.8, 1.8, 0, 2.3, 1], [3.5, 5.0, 0, 2.3, 1]]], [0, 3, 3.4, 3, []], [5.4, 2.5, 9, 2.5, [[1.1, 2.3, 0, 2.3, 1]]]];
  const WX = WL.map(([x1, y1, x2, y2, ops]) => ({ vx: x1 === x2, c: x1 === x2 ? x1 : y1, a: x1 === x2 ? y1 : x1, b: x1 === x2 ? y2 : x2, ops }));
  // тавилга: [x0, y0, x1, y1, z0, z1, өнгө, нэр]
  const BX = [[0.6, 4.8, 2.2, 6.85, 0, 0.5, "#cbd5e1", "Ор"], [0.6, 6.85, 2.2, 6.95, 0, 1.0, "#78350f", "Орны толгой"], [0.05, 3.1, 0.65, 4.4, 0, 2.2, "#a8a29e", "Хувцасны шүүгээ"], [0.05, 0.1, 0.8, 1.8, 0, 0.55, "#f8fafc", "Ванн"], [2.6, 2.45, 3.3, 2.95, 0, 0.85, "#e2e8f0", "Угаалтуур"], [1.6, 2.6, 2.2, 2.95, 0, 0.45, "#f8fafc", "Суултуур"],
    [6.0, 6.0, 8.4, 6.9, 0, 0.8, "#64748b", "Буйдан"], [6.7, 5.1, 7.7, 5.6, 0, 0.4, "#78350f", "Кофены ширээ"], [7.8, 2.55, 8.9, 2.95, 0, 0.5, "#1f2937", "ТВ тавиур"], [7.9, 2.57, 8.8, 2.65, 0.9, 1.5, "#0f172a", "ТВ"], [5.5, 0.05, 8.0, 0.65, 0, 0.9, "#f1f5f9", "Гал тогооны тавцан"], [7.7, 1.3, 8.7, 2.2, 0, 0.75, "#a16207", "Хоолны ширээ"], [4.95, 2.0, 5.35, 3.2, 0, 1.0, "#d6d3d1", "Гутлын шүүгээ"]];
  const NODES = [["n0", "Орц", 4.4, 1.0, 0], ["n1", "Коридор", 4.4, 5.0, 0], ["n2", "Зочны өрөө", 7.2, 4.3, 4], ["n3", "Гал тогоо", 7.2, 1.2, 3], ["n4", "Унтлагын өрөө", 1.7, 4.0, 2], ["n5", "Угаалгын өрөө", 1.7, 1.5, 1]];
  const NK = NODES.map((n) => n[0]), DOORL = [[0, 1], [0, 5], [0, 3], [1, 4], [1, 2], [2, 3]], SEQ = [5, 0, 3, 2, 1, 4], PDEP = [-0.6, -0.3, 0, 0.3, 0.5];
  const LENS = { f8: ["Фишай 8 мм", 180, 180], f10: ["Шулуун 10 мм", 100.4, 121.9], f14: ["Шулуун 14 мм", 81.2, 104.3], f24: ["Шулуун 24 мм", 53.1, 73.7] };
  const LINK = { door: "Хаалга, нээлхээр", near: "6 м доторх бүх цэг", seq: "Дараалсан гинж" };
  const RC = ROOMS.map((r) => [hex2rgb(r[5]), hex2rgb(r[7])]), BC = BX.map((b) => hex2rgb(b[6])), SKY0 = hex2rgb("#e0f2fe"), SKY1 = hex2rgb("#60a5fa"), GRN = hex2rgb("#6b7c5a"), CLC = hex2rgb("#f8fafc"), DRC = hex2rgb("#7c5a3a");
  const OUT = new Float32Array(5), CT = new Float32Array(PW), STt = new Float32Array(PW); for (let i = 0; i < PW; i++) { const th = Math.PI - TAU * (i + 0.5) / PW; CT[i] = Math.cos(th); STt[i] = Math.sin(th); }
  const hsh = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
  const roomAt = (x, y) => { for (let i = 0; i < ROOMS.length; i++) { const r = ROOMS[i]; if (x >= r[1] && x <= r[3] && y >= r[2] && y <= r[4]) return i; } return 0; };
  // туяа: OUT = [зай, R, G, B, төрөл] (0 — гадагш, 1 шал, 2 тааз, 3 хана, 4 хаалга, 5 тавилга)
  function cast(ox, oy, oz, dx, dy, dz) {
    let best = 60, kind = 0, id = -1, fn = 0;
    if (dz < -1e-6) { const t = -oz / dz, x = ox + t * dx, y = oy + t * dy; if (x >= 0 && x <= AWD && y >= 0 && y <= ADP) { best = t; kind = 1; } }
    else if (dz > 1e-6) { const t = (HT - oz) / dz, x = ox + t * dx, y = oy + t * dy; if (x >= 0 && x <= AWD && y >= 0 && y <= ADP) { best = t; kind = 2; } }
    for (let w = 0; w < WX.length; w++) {
      const W = WX[w], dd = W.vx ? dx : dy; if (Math.abs(dd) < 1e-9) continue; const t = (W.c - (W.vx ? ox : oy)) / dd; if (t <= 1e-4 || t >= best) continue;
      const s = W.vx ? oy + t * dy : ox + t * dx; if (s < W.a || s > W.b) continue; const z = oz + t * dz; if (z < 0 || z > HT) continue;
      const u = s - W.a; let ty = -1; for (let q = 0; q < W.ops.length; q++) { const o = W.ops[q]; if (u >= o[0] && u <= o[1] && z >= o[2] && z <= o[3]) { ty = o[4]; break; } }
      if (ty === 0 || ty === 1) continue; best = t; kind = ty === 2 ? 4 : 3; fn = W.vx ? 0 : 1;
    }
    for (let i = 0; i < BX.length; i++) {
      const b = BX[i]; let tn = -1e9, tf = 1e9, ax = 0, miss = false;
      for (let a = 0; a < 3 && !miss; a++) { const o = a === 0 ? ox : a === 1 ? oy : oz, d = a === 0 ? dx : a === 1 ? dy : dz, lo = a === 2 ? b[4] : b[a], hi = a === 2 ? b[5] : b[a + 2];
        if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) miss = true; continue; } let t1 = (lo - o) / d, t2 = (hi - o) / d; if (t1 > t2) { const q = t1; t1 = t2; t2 = q; } if (t1 > tn) { tn = t1; ax = a; } if (t2 < tf) tf = t2; }
      if (miss || tn > tf || tn < 1e-4 || tn >= best) continue; best = tn; kind = 5; id = i; fn = ax;
    }
    let c = CLC, sh = 1;
    if (kind === 0) { const e = clamp(dz, -1, 1); if (e >= 0) { OUT[1] = lerp(SKY0[0], SKY1[0], e); OUT[2] = lerp(SKY0[1], SKY1[1], e); OUT[3] = lerp(SKY0[2], SKY1[2], e); } else { OUT[1] = GRN[0] * (0.8 + 0.2 * e); OUT[2] = GRN[1] * (0.8 + 0.2 * e); OUT[3] = GRN[2] * (0.8 + 0.2 * e); } OUT[0] = best; OUT[4] = 0; return; }
    const x = ox + best * dx, y = oy + best * dy;
    if (kind === 1) { const ri = roomAt(x, y); c = RC[ri][1];
      if (ROOMS[ri][6]) { const fx = x / 0.3 - Math.floor(x / 0.3), fy = y / 0.3 - Math.floor(y / 0.3); sh = fx < 0.05 || fy < 0.05 ? 0.72 : 1; }
      else { const kk = Math.floor(y / 0.18), fy = y / 0.18 - kk, u = (x + kk * 0.53) / 1.1, fx = u - Math.floor(u); sh = (fy < 0.07 || fx < 0.02 ? 0.68 : 1) * (0.88 + 0.2 * hsh(kk, Math.floor(u))); } }
    else if (kind === 2) sh = 0.93;
    else if (kind === 3) { c = RC[roomAt(x - dx * 0.03, y - dy * 0.03)][0]; sh = fn ? 0.93 : 0.8; }
    else if (kind === 4) { c = DRC; sh = 0.9; }
    else { c = BC[id]; sh = fn === 2 ? 1 : fn === 0 ? 0.78 : 0.88; }
    sh *= 0.7 + 0.3 * Math.exp(-best / 7); OUT[0] = best; OUT[1] = c[0] * sh; OUT[2] = c[1] * sh; OUT[3] = c[2] * sh; OUT[4] = kind;
  }
  const los = (a, b) => { const A = NODES[a], Bn = NODES[b], ax = A[2], ay = A[3], dx = Bn[2] - ax, dy = Bn[3] - ay;
    for (const W of WX) { const dd = W.vx ? dx : dy; if (Math.abs(dd) < 1e-9) continue; const t = (W.c - (W.vx ? ax : ay)) / dd; if (t <= 1e-6 || t >= 1 - 1e-6) continue; const s = W.vx ? ay + t * dy : ax + t * dx; if (s < W.a || s > W.b) continue; const u = s - W.a;
      if (!W.ops.some((o) => o[4] === 1 && u >= o[0] && u <= o[1] && 1.4 >= o[2] && 1.4 <= o[3])) return false; }
    return true; };
  // ---- 3D: байрны загвар (масштаб 0.8, хана 1.4 м-ээр зүссэн), цэгүүд, холбоос, гурвалжин тулгуур, панорамын бөмбөлөг
  const k = 0.8, rg = new T.Group(); rg.scale.setScalar(k); rg.position.set(-8.0, 0, ADP * k / 2); X.g.add(rg);
  const wg = []; for (const [x1, y1, x2, y2, ops] of WL) wg.push(...wallG([x1, y1], [x2, y2], 0.1, CUT, ops.map((o) => ({ u0: o[0], u1: o[1], y0: o[2], y1: o[3] }))));
  const walls = new T.Mesh(B(mergeG(wg)), B(mtl(X, "#f5f5f4", { r: 0.85 }))); rg.add(walls); X.tag(walls, "Хана (1.4 м-ээр зүссэн)");
  ROOMS.forEach((r) => { const g = B(new T.PlaneGeometry(r[3] - r[1], r[4] - r[2])); g.rotateX(-Math.PI / 2); g.translate((r[1] + r[3]) / 2, 0.004, -(r[2] + r[4]) / 2); const m = new T.Mesh(g, B(mtl(X, r[7], { r: 0.8 }))); rg.add(m); X.tag(m, r[0]); });
  BX.forEach((b) => { const m = new T.Mesh(B(boxG(b[2] - b[0], b[5] - b[4], b[3] - b[1], (b[0] + b[2]) / 2, b[4], -(b[1] + b[3]) / 2)), B(mtl(X, b[6], { r: 0.7 }))); rg.add(m); X.tag(m, b[7]); });
  const nG = B(cylG(0.28, 0.05, 0, 0, 0, 24)), nM = NODES.map(() => B(basic(X, "#0ea5e9"))), nodes = NODES.map((n, i) => { const m = new T.Mesh(nG, nM[i]); m.position.set(n[2], 0.01, -n[3]); rg.add(m); X.tag(m, `${n[1]} — дарж сонгоно`, () => { X.setParam("node", n[0]); onNode(); }); return m; });
  const okL = pline(X, 32, "#22d3ee", { parent: rg, seg: true }), badL = pline(X, 32, "#ef4444", { parent: rg, seg: true }), viewL = pline(X, 2, "#facc15", { parent: rg }), VP = [[0, 0, 0], [0, 0, 0]];
  const pod = new T.Group(); rg.add(pod); const legs = new T.Mesh(B(mergeG([0, 1, 2].map((i) => { const g = cylG(0.012, 1, 0, -1, 0, 6); g.rotateZ(0.32); g.rotateY(i * TAU / 3); return g; }))), B(mtl(X, "#1f2937", { m: 0.5 }))); pod.add(legs);
  const head = new T.Group(); pod.add(head); head.add(new T.Mesh(B(boxG(0.13, 0.09, 0.08, 0, -0.045, 0)), B(mtl(X, "#111827", { r: 0.4 })))); const lens = new T.Mesh(B(cylG(0.03, 0.06, 0, 0, 0, 12)), B(mtl(X, "#334155", { m: 0.6 }))); lens.rotation.x = Math.PI / 2; lens.position.z = 0.04; head.add(lens); X.tag(pod, "Панорамын толгойтой гурвалжин тулгуур");
  const [pcv, pctx] = canvas(PW, PH), pimg = pctx.createImageData(PW, PH), pd = pimg.data, ptx = B(ctex(pcv)), [vcv, vctx] = canvas(VW, VH), vimg = vctx.createImageData(VW, VH), vd = vimg.data;
  const bub = new T.Mesh(B(new T.SphereGeometry(0.9, 48, 24)), B(new T.MeshBasicMaterial({ map: ptx, toneMapped: false }))); X.add(bub, 0.15, 2.3, -0.6); X.tag(bub, "360° панорам (equirectangular, 2:1)");
  const { g: sg, scr } = stand(X, 4.4, 3.2, 0.8, { px: 900 }); X.add(sg, 3.5, 0, -1.0, -0.3);
  let st = "idle", row = 0, have = false, spin = 0, walk = null, gr = null, dep = { near: 1, far: 5 }, dirty = true, tdirty = false;
  const g8 = gate(8), t8 = gate(8), ni = () => Math.max(0, NK.indexOf(P.node)), lensOf = () => pick(LENS, P.lens, "f8");
  function graph() {
    const sk = NK.indexOf(P.skip), cap = NODES.map((_, i) => i !== sk), L = [], lm = own(LINK, P.link) ? P.link : "near";
    if (lm === "door") { for (const [a, b] of DOORL) if (cap[a] && cap[b]) L.push([a, b]); }
    else if (lm === "near") { for (let a = 0; a < NODES.length; a++) for (let b = a + 1; b < NODES.length; b++) if (cap[a] && cap[b] && Math.hypot(NODES[a][2] - NODES[b][2], NODES[a][3] - NODES[b][3]) <= 6) L.push([a, b]); }
    else for (let i = 0; i + 1 < SEQ.length; i++) if (cap[SEQ[i]] && cap[SEQ[i + 1]]) L.push([SEQ[i], SEQ[i + 1]]);
    const wall = L.map(([a, b]) => !los(a, b)), adj = NODES.map(() => []); L.forEach(([a, b]) => { adj[a].push(b); adj[b].push(a); });
    const bfs = (s) => { const d = NODES.map(() => -1), q = [s]; d[s] = 0; for (let h = 0; h < q.length; h++) for (const v of adj[q[h]]) if (d[v] < 0) { d[v] = d[q[h]] + 1; q.push(v); } return { d, q }; };
    const s0 = cap.indexOf(true), b0 = bfs(s0), conn = cap.every((c, i) => !c || b0.d[i] >= 0); let diam = 0;
    if (conn) { for (let i = 0; i < NODES.length; i++) if (cap[i]) { const d = bfs(i).d; for (let j = 0; j < NODES.length; j++) if (cap[j]) diam = Math.max(diam, d[j]); } } else diam = Infinity;
    const cov = ROOMS.map((_, r) => NODES.some((n, i) => cap[i] && n[4] === r));
    return { sk, cap, L, wall, nWall: wall.filter(Boolean).length, dist: b0.d, order: b0.q, conn, diam, nCov: cov.filter(Boolean).length };
  }
  function depth() {
    const n = NODES[ni()], hc = +P.hc; let near = 99, far = 0.5;
    for (let a = 0; a < 120; a++) { const th = a * TAU / 120, c = Math.cos(th), s = Math.sin(th); for (const ph of PDEP) { const cp = Math.cos(ph); cast(n[2], n[3], hc, cp * c, cp * s, Math.sin(ph)); if (OUT[4] >= 3) near = Math.min(near, OUT[0]); if (ph === 0) far = Math.max(far, Math.min(OUT[0], 15)); } }
    return { near: Math.min(near, far), far };
  }
  function metrics() {
    const L = lensOf(), n = Math.ceil(360 / (L[1] * 0.7)), rows = L[2] >= 150 ? 1 : Math.ceil(150 / (L[2] * 0.7)), shots = n * rows + (L[2] >= 150 ? 1 : 2), W = +P.pres || 4096, nat = 4000 / L[1], ppd = Math.min(W / 360, nat), need = 1920 / +P.fov;
    const par = 2 * (+P.e / 1000) * Math.sin(Math.PI / n) * Math.max(0, 1 / dep.near - 1 / dep.far) * W / TAU, hc = +P.hc;
    return { L, n, rows, shots, W, nat, ppd, need, par, hcOk: hc >= 1.4 - 1e-6 && hc <= 1.65 + 1e-6 };
  }
  function score(m, g) { const ok = { res: m.ppd >= m.need - 1e-6, par: m.par <= 2, hc: m.hcOk, conn: g.conn && g.nCov === ROOMS.length, wall: g.nWall === 0, diam: g.diam <= 3 }; return { ok, s: (ok.res ? 15 : 0) + (ok.par ? 15 : 0) + (ok.hc ? 10 : 0) + (ok.conn ? 30 : 0) + (ok.wall ? 15 : 0) + (ok.diam ? 15 : 0) }; }
  function fillDark() { for (let i = 0; i < pd.length; i += 4) { pd[i] = 15; pd[i + 1] = 23; pd[i + 2] = 42; pd[i + 3] = 255; } pctx.putImageData(pimg, 0, 0); tdirty = true; }
  function renderRows(nr) {
    const n = NODES[ni()], hc = +P.hc, r0 = row, r1 = Math.min(PH, row + nr);
    for (let j = r0; j < r1; j++) { const ph = Math.PI / 2 - Math.PI * (j + 0.5) / PH, cp = Math.cos(ph), sp = Math.sin(ph);
      for (let i = 0; i < PW; i++) { cast(n[2], n[3], hc, cp * CT[i], cp * STt[i], sp); const o = (j * PW + i) * 4; pd[o] = OUT[1]; pd[o + 1] = OUT[2]; pd[o + 2] = OUT[3]; pd[o + 3] = 255; } }
    if (r1 > r0) pctx.putImageData(pimg, 0, 0, 0, r0, PW, r1 - r0); row = r1; tdirty = true;
  }
  function gnomon() {
    const az = (+P.yaw + spin) * D2R, th = Math.PI / 2 - az, pt = +P.pitch * D2R, tf = Math.tan(+P.fov * D2R / 2), asp = VH / VW;
    const fx = Math.cos(pt) * Math.cos(th), fy = Math.cos(pt) * Math.sin(th), fz = Math.sin(pt), rx = Math.sin(th), ry = -Math.cos(th), ux = -Math.sin(pt) * Math.cos(th), uy = -Math.sin(pt) * Math.sin(th), uz = Math.cos(pt);
    for (let j = 0; j < VH; j++) { const y = (1 - 2 * (j + 0.5) / VH) * tf * asp;
      for (let i = 0; i < VW; i++) { const x = (2 * (i + 0.5) / VW - 1) * tf, dx = fx + x * rx + y * ux, dy = fy + x * ry + y * uy, dz = fz + y * uz;
        let c = Math.floor((Math.PI - Math.atan2(dy, dx)) / TAU * PW); c = ((c % PW) + PW) % PW; const r = clamp(Math.floor((Math.PI / 2 - Math.atan2(dz, Math.hypot(dx, dy))) / Math.PI * PH), 0, PH - 1), s = (r * PW + c) * 4, o = (j * VW + i) * 4;
        vd[o] = pd[s]; vd[o + 1] = pd[s + 1]; vd[o + 2] = pd[s + 2]; vd[o + 3] = 255; } }
    vctx.putImageData(vimg, 0, 0); return { fx, fy, fz, rx, ry, ux, uy, uz, tf, asp };
  }
  function links() {
    const pts = (bad) => { const a = []; gr.L.forEach(([p, q], i) => { if (gr.wall[i] === bad) a.push([NODES[p][2], 0.06, -NODES[p][3]], [NODES[q][2], 0.06, -NODES[q][3]]); }); return a; };
    okL.set(pts(false)); badL.set(pts(true)); const c = ni();
    NODES.forEach((n, i) => nM[i].color.copy(X.col(!gr.cap[i] ? "#94a3b8" : i === c ? "#facc15" : gr.dist[i] < 0 ? "#ef4444" : "#0ea5e9")));
    X.bars(NODES.map((n, i) => [n[1], gr.cap[i] ? gr.dist[i] : -1, !gr.cap[i] ? "#94a3b8" : gr.dist[i] < 0 ? "#dc2626" : gr.dist[i] <= 3 ? "#16a34a" : "#f59e0b"]));
  }
  function place() {
    const n = NODES[ni()], hc = +P.hc, az = +P.yaw * D2R; pod.position.set(n[2], 0, -n[3]); legs.scale.y = hc; legs.position.y = hc; head.position.y = hc; head.rotation.y = -az + Math.PI;
    VP[0][0] = n[2]; VP[0][1] = hc; VP[0][2] = -n[3]; VP[1][0] = n[2] + 1.4 * Math.sin(az); VP[1][1] = hc; VP[1][2] = -(n[3] + 1.4 * Math.cos(az)); viewL.set(VP);
  }
  function startCap() { row = 0; have = false; st = "cap"; fillDark(); dirty = true; }
  function onNode() { if (walk) walk = null; spin = 0; place(); dep = depth(); links(); startCap(); }
  function report() {
    const m = metrics(), g = gr, s = score(m, g);
    X.row([LINK[own(LINK, P.link) ? P.link : "near"], g.sk >= 0 ? NODES[g.sk][1] : "—", m.L[0], `${(m.W / 1024) | 0}K`, +m.ppd.toFixed(1), +m.par.toFixed(1), +(+P.hc).toFixed(2), Number.isFinite(g.diam) ? g.diam : "∞", g.nWall, s.s]);
    const fl = []; if (!s.ok.res) fl.push(`нарийвчлал ${nf(m.ppd, 1)} px/° < ${nf(m.need, 1)} px/° (${+P.fov}° харагдацад 1920 px) — ${m.W / 360 < m.need ? "гаралтын хэмжээг томсго" : "линзийн нарийвчлал хүрэлцэхгүй (" + nf(m.nat, 1) + " px/°)"}`);
    if (!s.ok.par) fl.push(`нодаль цэгийн зөрүү ${+P.e} мм → параллакс ${nf(m.par, 1)} px (ойрын ${nf(dep.near, 2)} м) — панорамын толгойг тохируул`); if (!s.ok.hc) fl.push(`авалтын өндөр ${nf(+P.hc, 2)} м — 1.40–1.65 м (нүдний түвшин)`);
    if (!s.ok.conn) fl.push(g.conn ? "зарим өрөө панорамгүй" : "аяллын граф тасархай — зарим цэгт хүрэхгүй"); if (!s.ok.wall) fl.push(`${g.nWall} hotspot хананы цаана — хаалга, нээлхээр холбо`); if (!s.ok.diam && Number.isFinite(g.diam)) fl.push(`диаметр ${g.diam} > 3 товшилт`);
    X.result(`<b>${m.L[0]}, ${m.shots} кадр (${m.rows} эгнээ × ${m.n}), ${(m.W / 1024) | 0}K:</b> ${nf(m.ppd, 1)} px/°, параллакс ${nf(m.par, 1)} px; граф — ${g.L.length} холбоос, диаметр ${Number.isFinite(g.diam) ? g.diam : "∞"}, хананы цаадах ${g.nWall}, хамрагдсан өрөө ${g.nCov}/${ROOMS.length}. ${fl.length ? "Засах: " + fl.join("; ") + "." : "Аялал бүрэн, ойлгомжтой, панорам оёдолгүй."} <b>Оноо ${s.s}/100</b>`);
    X.step(s.s >= 85 ? 4 : 3);
  }
  function drawScr() {
    const m = metrics(), g = gr, s = score(m, g), n = NODES[ni()], v = gnomon(), c0 = ni();
    scr.set((c, Wc, Hc) => {
      txt(c, `${n[1]} · ${have ? "панорам бэлэн" : st === "cap" ? `авч байна ${Math.round(100 * row / PH)} %` : "панорам аваагүй"} · FOV ${+P.fov}°`, 20, 24, { f: F(21), c: "#f8fafc", mw: 480 });
      c.drawImage(vcv, 20, 44); c.strokeStyle = "#334155"; c.lineWidth = 2; c.strokeRect(20, 44, VW, VH);
      g.L.forEach(([a, b], i) => { if (a !== c0 && b !== c0) return; const o = NODES[a === c0 ? b : a], dx = o[2] - n[2], dy = o[3] - n[3], dz = 0.05 - +P.hc, cf = dx * v.fx + dy * v.fy + dz * v.fz; if (cf < 0.05) return;
        const cr = dx * v.rx + dy * v.ry, cu = dx * v.ux + dy * v.uy + dz * v.uz, sx = 20 + (cr / cf / v.tf + 1) / 2 * VW, sy = 44 + (1 - cu / cf / (v.tf * v.asp)) / 2 * VH; if (sx < 20 || sx > 20 + VW || sy < 44 || sy > 44 + VH) return;
        c.fillStyle = g.wall[i] ? "rgba(239,68,68,0.85)" : "rgba(34,211,238,0.85)"; c.beginPath(); c.arc(sx, sy, 13, 0, TAU); c.fill(); txt(c, o[1], sx, sy - 24, { f: F(17), c: "#ffffff", a: "center" }); });
      const L2 = [[`${nf(m.ppd, 1)} px/° (хэрэгтэй ${nf(m.need, 1)})`, s.ok.res], [`Параллакс ${nf(m.par, 1)} px (≤ 2)`, s.ok.par], [`Өндөр ${nf(+P.hc, 2)} м`, s.ok.hc], [`Холбогдсон, ${g.nCov}/${ROOMS.length} өрөө`, s.ok.conn], [`Хананы цаадах hotspot ${g.nWall}`, s.ok.wall], [`Диаметр ${Number.isFinite(g.diam) ? g.diam : "∞"} товшилт`, s.ok.diam]];
      L2.forEach(([t2, ok], i) => txt(c, (ok ? "✓ " : "✗ ") + t2, 515, 60 + i * 38, { f: F(19), c: ok ? "#86efac" : "#fca5a5", mw: 370 }));
      txt(c, `${m.L[0]}: ${m.shots} кадр (${m.rows} × ${m.n}${m.L[2] >= 150 ? " + надир" : " + зенит, надир"})`, 515, 296, { f: F(17, 600), c: "#cbd5e1", mw: 370 });
      c.drawImage(pcv, 20, 330, 440, 220); c.strokeStyle = "#334155"; c.strokeRect(20, 330, 440, 220);
      const uc = (Math.PI - (Math.PI / 2 - (+P.yaw + spin) * D2R)) / TAU, vw = +P.fov / 360 * 440; let ux = ((uc % 1) + 1) % 1 * 440; c.strokeStyle = "#facc15"; c.lineWidth = 2; c.strokeRect(20 + ux - vw / 2, 330 + (0.5 - (+P.pitch + +P.fov * 0.28) / 180) * 220, vw, +P.fov * 0.56 / 180 * 220);
      txt(c, `Equirectangular ${PW}×${PH} (урьдчилсан) · u = (π − θ)/2π`, 20, 566, { f: F(16, 600), c: "#94a3b8", mw: 440 });
      const s2 = 360 / AWD, X2 = 495, Y2 = 340, PX = (x) => X2 + x * s2, PY = (y) => Y2 + (ADP - y) * s2;
      c.fillStyle = "#1e293b"; c.fillRect(X2, Y2, AWD * s2, ADP * s2); c.strokeStyle = "#64748b"; c.lineWidth = 2; for (const W of WX) { c.beginPath(); if (W.vx) { c.moveTo(PX(W.c), PY(W.a)); c.lineTo(PX(W.c), PY(W.b)); } else { c.moveTo(PX(W.a), PY(W.c)); c.lineTo(PX(W.b), PY(W.c)); } c.stroke(); }
      g.L.forEach(([a, b], i) => { c.strokeStyle = g.wall[i] ? "#ef4444" : "#22d3ee"; c.lineWidth = 3; c.beginPath(); c.moveTo(PX(NODES[a][2]), PY(NODES[a][3])); c.lineTo(PX(NODES[b][2]), PY(NODES[b][3])); c.stroke(); });
      NODES.forEach((o, i) => { c.fillStyle = !g.cap[i] ? "#64748b" : i === c0 ? "#facc15" : g.dist[i] < 0 ? "#ef4444" : "#0ea5e9"; c.beginPath(); c.arc(PX(o[2]), PY(o[3]), 9, 0, TAU); c.fill(); });
      txt(c, `Оноо ${s.s}/100`, 20, Hc - 28, { f: F(24), c: "#f8fafc" });
    });
  }
  const I = {
    title: "360° виртуал аялал: equirectangular панорам, hotspot ба аяллын граф",
    goal: "Байрны 6 цэгээс <b>360° панорам</b> авч (туяа мөшгөж equirectangular зураг үүсгэх), <b>гномон харагдац</b>аар үзэж, hotspot-оор холбон <b>виртуал аялал</b> бүтээх: линз ба кадрын тоо, гаралтын нарийвчлал (px/°), <b>нодаль цэгийн зөрүүгийн параллакс</b>, авалтын өндөр, аяллын графын холбогдол, диаметр, хананы цаадах hotspot-ыг шалгаж оновчтой тохиргоо сонгох.",
    kit: ["Бүтэн кадрын камер 24 МП", "Фишай 8 мм / шулуун 10–24 мм линз", "Панорамын толгой (нодаль слайдтай), гурвалжин тулгуур", "Оёх программ (control point, equirectangular)", "Виртуал аяллын засварлагч (hotspot)"],
    theory: "<p><b>Equirectangular:</b> чиглэл (θ азимут, φ өндрийн өнцөг) → u = (π − θ)/2π·W, v = (π/2 − φ)/π·H, W = 2H; px/° = W/360. <b>Гномон харагдац:</b> дэлгэцийн цэг (x, y) = tan-хавтгай дээр, d = f + x·tan(FOV/2)·r + y·tan(FOV/2)·(H/W)·u — шулуун шугам шулуун хэвээр. 1920 px дэлгэцэд FOV = 90° бол 21.3 px/° → W ≥ 7680 px; линзийн жинхэнэ нарийвчлал 4000 px / hFOV-оос давж болохгүй.</p>" +
      "<p><b>Кадр:</b> эгнээнд n = ⌈360/(hFOV·0.7)⌉ (30 % давхцал). <b>Параллакс:</b> толгой нодаль цэгээс e-ээр зөрвөл кадр хооронд суурь b = 2e·sin(π/n), ойр (d₁) ба хол (d₂) биетийн зөрүү ≈ b·(1/d₁ − 1/d₂)·W/2π px; ≤ 2 px бол оёдол харагдахгүй. Авалтын өндөр 1.40–1.65 м (нүдний түвшин).</p>" +
      "<p><b>Аяллын граф:</b> цэгүүд — оройнууд, hotspot — ирмэгүүд; эхлэлээс BFS → товшилтын тоо, диаметр (хамгийн хол хоёр цэгийн хоорондох товшилт) ≤ 3; hotspot нь хаалга, нээлхээр харагдах ёстой (хананы цаана бол хэрэглэгч төөрнө); бүх өрөө хамрагдаж, граф холбогдсон байна.</p>",
    safety: "Авалтын үед гурвалжин тулгуурын хөлийг гарц дээр гаргахгүй; зурагт хувийн мэдээлэл (баримт бичиг, зураг) орж ирвэл бүдгэрүүлнэ; эзэмшигчийн зөвшөөрөлгүйгээр нийтлэхгүй.",
    steps: ["Цэг сонгож панорам авна", "Гномон харагдацаар эргүүлж hotspot-ыг шалгана", "Линз, нодаль цэг, нарийвчлал, өндрийг тааруулна", "Холбоосын аргыг сонгож аялал явуулна", "Оноо ≥ 85 болгоно"],
    params: [
      { k: "node", n: "Цэг", opts: NODES.map((n) => [n[0], n[1]]), v: "n0" }, { k: "yaw", n: "Харах чиглэл (хойд = 0°)", u: "°", min: 0, max: 355, step: 5, v: 0 }, { k: "pitch", n: "Өндрийн өнцөг", u: "°", min: -60, max: 60, step: 5, v: 0 },
      { k: "fov", n: "Харагдацын өнцөг", u: "°", min: 60, max: 110, step: 5, v: 90 }, { k: "lens", n: "Линз", opts: Object.keys(LENS).map((kk) => [kk, LENS[kk][0]]), v: "f8" }, { k: "e", n: "Нодаль цэгийн зөрүү", u: "мм", min: 0, max: 30, step: 1, v: 12 },
      { k: "hc", n: "Авалтын өндөр", u: "м", min: 1.0, max: 1.9, step: 0.05, v: 1.2 }, { k: "pres", n: "Гаралтын өргөн", opts: [["4096", "4K (4096 px)"], ["8192", "8K (8192 px)"], ["12288", "12K"], ["16384", "16K"]], v: "4096" },
      { k: "link", n: "Hotspot холбох арга", opts: Object.keys(LINK).map((kk) => [kk, LINK[kk]]), v: "near" }, { k: "skip", n: "Аваагүй цэг", opts: [["none", "Бүгдийг авсан"]].concat(NODES.map((n) => [n[0], n[1]])), v: "none" },
    ],
    actions: [{ k: "walk", n: "Аялал явуулах", pri: true, icon: "play" }, { k: "cap", n: "Панорам авах", icon: "camera" }, { k: "eval", n: "Үнэлэх", icon: "check" }],
    chart: { x: "Цэг", y: "Эхлэлээс товшилт (−1 — хүрэхгүй)", lines: [{ y: 3, n: "3 товшилт", c: "#94a3b8" }] },
    cols: ["Холбоос", "Аваагүй", "Линз", "Гаралт", "px/°", "Параллакс, px", "Өндөр, м", "Диаметр", "Хананы цаана", "Оноо"],
    view: { pos: [-1.1, 9.6, 12.2], target: [-1.1, 0.6, -0.2] },
    reset() { walk = null; spin = 0; gr = graph(); place(); dep = depth(); links(); startCap(); X.result(null); },
    onParam(k) {
      if (k === "node" || k === "hc") { onNode(); X.step(0); }
      else if (k === "link" || k === "skip") { gr = graph(); links(); X.step(3); }
      else if (k === "yaw" || k === "pitch" || k === "fov") { place(); X.step(1); }
      else X.step(2);
      dirty = true;
    },
    onAction(k) {
      if (k === "cap") { if (walk) walk = null; startCap(); X.step(0); }
      else if (k === "walk") { if (walk) return; const q = gr.order.filter((i) => gr.cap[i]); if (!q.length) return; walk = { q, i: 0 }; X.setParam("node", NK[q[0]]); place(); dep = depth(); links(); startCap(); X.step(3); }
      else if (k === "eval") report();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (st === "cap") { renderRows(RPT); head.rotation.y -= dt * 5; if (row >= PH) { have = true; place(); st = walk ? "spin" : "idle"; spin = 0; } dirty = true; }
      else if (st === "spin") { spin += dt * 300; if (spin >= 360) { spin = 0; walk.i++; if (walk.i >= walk.q.length) { walk = null; st = "idle"; report(); } else { X.setParam("node", NK[walk.q[walk.i]]); place(); dep = depth(); links(); startCap(); } } dirty = true; }
      if (tdirty && t8(dt)) { tdirty = false; ptx.needsUpdate = true; }
      if (dirty && g8(dt)) { dirty = false; drawScr(); }
    },
    read() { const m = metrics(); return [["Нарийвчлал", nf(m.ppd, 1), "px/°"], ["Хэрэгтэй", nf(m.need, 1), "px/°"], ["Параллакс", nf(m.par, 1), "px"], ["Кадр", m.shots, ""], ["Ойр / хол", `${nf(dep.near, 2)} / ${nf(dep.far, 1)}`, "м"], ["Диаметр", gr && Number.isFinite(gr.diam) ? gr.diam : "∞", "товшилт"]]; },
    busy: () => st !== "idle",
    snap: () => ({ st, w: walk ? walk.i : -1 }),
    load(s) {
      if (!s) return; gr = graph(); const ns = oneOf(s.st, ["idle", "cap", "spin"], "idle"), wi = Number.isFinite(+s.w) ? +s.w | 0 : -1;
      if (ns !== "idle" && wi >= 0) { const q = gr.order.filter((i) => gr.cap[i]); walk = q.length ? { q, i: clamp(wi, 0, q.length - 1) } : null; } else walk = null;
      place(); dep = depth(); links();
      if (ns === "idle") { if (st !== "idle" || !have) { row = 0; renderRows(PH); have = true; st = "idle"; } } else if (st === "idle") startCap();
      dirty = true;
    },
    dispose() { for (const l of [okL, badL, viewL]) l.dispose(); B.free(); },
  };
  return I;
};

L.sim("intr", (X, mode, sub) => (M[mode] || M.space)(X, sub));
})();
