/* surgalt.mn — лабораторийн хөдөлгүүр «gdes»: график дизайн (ангилал «График дизайн»), 9 горим.
   vector   — винил зүсэгч плоттер: куб Безьегээр тойрог ойролцоолох (k = 4/3·tan(θ/4)), булангийн G1/G2 тасралтгүй байдал ба муруйлтын сам,
              нийлмэл зам (nonzero / even-odd бөглөх дүрэм, Pathfinder «Хасах»), огтлох дараалал, муруйлтаар хязгаарлагдсан хурдны профиль
   raster   — растр: харах зай ба 1′ хурц хараагаар шаардлагатай ppi, талбайн/ойрын/шугаман/куб (Keys) дахин түүвэрлэлтийн PSNR,
              түвшин–гамма, гистограммын тасархай ба тасралт, 8×8 DCT шахалт (JPEG, IJG чанарын хүснэгт, 4:2:0), бит/пиксел
   color    — өнгө: sRGB → CIE XYZ → CIELAB/LCh, тоновын шат (HSL ба L* тэгш алхам), LCh дахь гармони, WCAG 2.x тодролын матриц,
              өнгөний хараа (Machado 2009 протан/дейтан/тритан) дахь семантик өнгөний ялгарал
   type     — типографик: мөрийн тэмдэгт (CPL), мөр хоорондын харьцаа, x-өндрийн харах өнцөг (Legge), суурь шугамын модульт тор,
              глифийн ирмэгийн профилиар оптик зай (кернинг) хэмжих, автомат кернинг
   logo     — лого ба брэнд: 8 хэрэглээ (нэрийн хуудаснаас билборд хүртэл), хамгийн нарийн хэсгийн харах өнцөг ба px, адаптив хувилбар,
              хамгаалах талбар, WCAG 1.4.11 тодрол, хамгийн бага хэмжээ, хүний нүдний харагдац
   prepress — эх бэлтгэл: bleed, аюулгүй бүс, effective ppi, TAC, хэвлэлийн өнгөний хүрээ, хар бэх, PDF/X-1a/X-4 preflight,
              гильотин хайчилгааны Монте-Карло (σ, цагаан ирмэг, тасарсан текст)
   info     — инфографик: Клевленд–МакГиллийн кодлолын эрэмбэ, Стивенсийн зэрэгт хууль, симуляцлагдсан уншигчид (log₂ алдаа),
              өгөгдөл-бэхний харьцаа (пиксел тоолж), Тафтийн худлын коэффициент
   pack     — хайрцаг: урвуу хавчих тагтай (RTE) задаргаа ба 3D эвхэлт, хуудсанд байршуулалт (толгой-сүүл), ширхэгийн чиглэл,
              EAN-13 (GS1) кодлол, чөлөөт бүс, ISO/IEC 15416 тодролын зэрэг, сканы профиль
   illus    — иллюстрац: давхаргын холих горим (W3C Compositing), гэрэл-сүүдрийн бүсүүд, Ламбертын лавлагаатай L*-ийн RMSE,
              сүүдрийн өнгөний температур, бийрийн алхмын долгион
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм; дизайны тооцоог мм, pt, px, ppi, нумын минутаар хийнэ.
   Кадр бүрд геометр, материал үүсгэхгүй; санамсаргүй тоо — seed-тэй mulberry32 (snap/load-д хадгална). */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, RAD = Math.PI / 180, AMIN = 180 * 60 / Math.PI; // радиан → нумын минут
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const nv = (v, a, b, d) => { const x = +v; return Number.isFinite(x) ? clamp(x, a, b) : d; }; // итгэлгүй тоо → хүрээнд
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v), s = v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); return /^-0(\.0+)?$/.test(s) ? s.slice(1) : s; };
const sstep = (a, b, x) => { const t = clamp((x - a) / ((b - a) || 1e-9), 0, 1); return t * t * (3 - 2 * t); };
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv, near) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; if (near) { t.magFilter = T.NearestFilter; t.minFilter = T.LinearFilter; t.generateMipmaps = false; } return t; };
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
// seed-тэй санамсаргүй тоо (mulberry32) — хамтрагчид ижил өгөгдөл харна
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  return f;
}
const newSeed = () => (Math.random() * 2 ** 31) >>> 0;
const hash2 = (x, y, s) => { let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1442695041)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
// txt: o.mw — хамгийн их өргөн (хэтэрвэл «…»-ээр тасална)
function txt(c, s, x, y, o = {}) {
  c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; let s2 = String(s);
  if (o.mw && c.measureText(s2).width > o.mw) { while (s2.length > 1 && c.measureText(s2 + "…").width > o.mw) s2 = s2.slice(0, -1); s2 += "…"; }
  c.fillStyle = o.c || "#0f172a"; c.fillText(s2, x, y);
}
// мөрүүдийг (нэр, утга, өнгө) хоёр баганаар
function kv(c, rows, x, y, w, lh = 30, fs = 19) { rows.forEach(([k, v, col], i) => { txt(c, k, x, y + i * lh, { f: F(fs, 600), c: "#94a3b8", mw: w * 0.58 }); txt(c, v, x + w, y + i * lh, { f: F(fs, 800), c: col || "#e2e8f0", a: "right", mw: w * 0.42 }); }); }

/* ---------- өнгө ---------- */
const hx2 = (v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, "0");
const rgbHex = (c) => "#" + hx2(c[0]) + hx2(c[1]) + hx2(c[2]);
const hexRgb = (h) => { const n = parseInt(String(h).slice(1, 7), 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const s2l = (c) => (c /= 255) <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
const l2s = (c) => 255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(Math.max(0, c), 1 / 2.4) - 0.055);
const lum = (c) => 0.2126 * s2l(c[0]) + 0.7152 * s2l(c[1]) + 0.0722 * s2l(c[2]);
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
function lin2lab(r, g, b) {
  const X = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047, Y = 0.2126 * r + 0.7152 * g + 0.0722 * b, Z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883;
  const f = (t) => t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116, fx = f(X), fy = f(Y), fz = f(Z);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}
const rgbLab = (c) => lin2lab(s2l(c[0]), s2l(c[1]), s2l(c[2]));
function lab2lin(Lv, a, b) {
  const fy = (Lv + 16) / 116, fx = fy + a / 500, fz = fy - b / 200, fi = (t) => t * t * t > 216 / 24389 ? t * t * t : (116 * t - 16) / (24389 / 27);
  const X = 0.95047 * fi(fx), Y = Lv > 8 ? fy * fy * fy : Lv / (24389 / 27), Z = 1.08883 * fi(fz);
  return [3.2406 * X - 1.5372 * Y - 0.4986 * Z, -0.9689 * X + 1.8758 * Y + 0.0415 * Z, 0.0557 * X - 0.2040 * Y + 1.0570 * Z];
}
// LCh → sRGB 0–255; sRGB-ийн хүрээнээс гарвал C*-г хоёртын хайлтаар багасгана (хүрээнд буулгах): {c, C}
function lch2rgb(Lv, C, h) {
  const tr = (cc) => { const l = lab2lin(Lv, cc * Math.cos(h * RAD), cc * Math.sin(h * RAD)); return l.every((v) => v >= -1e-4 && v <= 1.0001) ? l : null; };
  let l = tr(C); if (l) return { c: l.map((v) => l2s(clamp(v, 0, 1))), C };
  let lo = 0, hi = C, best = null;
  for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2, t = tr(m); if (t) { lo = m; best = t; } else hi = m; }
  best = best || lab2lin(Lv, 0, 0); return { c: best.map((v) => l2s(clamp(v, 0, 1))), C: lo };
}
function hsl2rgb(h, s, l) { h = ((h % 360) + 360) % 360; s /= 100; l /= 100; const a = s * Math.min(l, 1 - l), f = (n) => { const k = (n + h / 30) % 12; return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }; return [f(0) * 255, f(8) * 255, f(4) * 255]; }
function rgb2hsl(r, g, b) { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn; let h = 0, s = 0;
  if (d > 1e-9) { s = d / (1 - Math.abs(2 * l - 1)); h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360; } return [h, s * 100, l * 100]; }
const labDist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
const cssRgb = (c) => `rgb(${clamp(Math.round(c[0]), 0, 255)},${clamp(Math.round(c[1]), 0, 255)},${clamp(Math.round(c[2]), 0, 255)})`;

/* ---------- 3D туслах ---------- */
const _m4 = T ? new T.Matrix4() : null, _v = T ? new T.Vector3() : null, _q = T ? new T.Quaternion() : null, _s = T ? new T.Vector3() : null, _e = T ? new T.Euler() : null;
function imesh(X, geo, mt, n, parent) { const m = new T.InstancedMesh(geo, mt, n); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; (parent || X.g).add(m); return m; }
function put(im, i, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) { _e.set(rx, ry, rz); _q.setFromEuler(_e); _m4.compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz)); im.setMatrixAt(i, _m4); }
function hideI(im, i) { _m4.makeScale(0, 0, 0); im.setMatrixAt(i, _m4); }
const own = (X, hex, o = {}) => { const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0 }); if (o.map) m.map = o.map; if (o.side) m.side = T.DoubleSide; if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; } return m; };
const basic = (tex, o = {}) => new T.MeshBasicMaterial({ map: tex, toneMapped: false, side: o.side ? T.DoubleSide : T.FrontSide, transparent: !!o.tr });
// хавтгай (дээшээ харсан) — канвасын зураг тавцан дээр
function flat(X, w, h, mt, x, y, z, ry = 0, parent) { const m = new T.Mesh(new T.PlaneGeometry(w, h), mt); m.rotation.order = "YXZ"; m.rotation.set(-Math.PI / 2, ry, 0); m.position.set(x, y, z); (parent || X.g).add(m); return m; }
// урьдчилсан буфертэй шугам
function pline(X, n, hex, parent) {
  const g = new T.BufferGeometry(), a = new Float32Array(n * 3); g.setAttribute("position", new T.BufferAttribute(a, 3)); g.setDrawRange(0, 0);
  const ln = new T.Line(g, new T.LineBasicMaterial({ color: X.col(hex), toneMapped: false })); ln.frustumCulled = false; (parent || X.g).add(ln);
  return { ln, set(pts) { const m = Math.min(n, pts.length); for (let i = 0; i < m; i++) { a[i * 3] = pts[i][0]; a[i * 3 + 1] = pts[i][1]; a[i * 3 + 2] = pts[i][2]; } g.attributes.position.needsUpdate = true; g.setDrawRange(0, m); } };
}
// заагчийн цохилт (InstancedMesh-ийн instanceId авахад)
function ptrTrack(X) {
  const P = { e: null, rc: new T.Raycaster() }, h = (e) => { P.e = { clientX: e.clientX, clientY: e.clientY }; };
  addEventListener("pointerdown", h, true); addEventListener("pointerup", h, true);
  P.hit = (obj) => { if (!P.e) return null; const r = X.ray(P.e); if (!r) return null; P.rc.ray.copy(r); return P.rc.intersectObject(obj, false)[0] || null; };
  P.off = () => { removeEventListener("pointerdown", h, true); removeEventListener("pointerup", h, true); };
  return P;
}
// дизайнерын дэлгэц (X.monitor) — байрлал, эргэлттэй
function monitor(X, w, h, x, z, ry) { const m = X.monitor({ w, h }); X.add(m.g, x, 0, z, ry); return m; }
const disposeAll = (list) => { for (const o of list) try { o && o.dispose && o.dispose(); } catch {} };

const M = {};

/* ======================= vector — винил зүсэгч: Безье, тасралтгүй байдал, нийлмэл зам ======================= */
M.vector = (X) => {
  const P = X.p, S = 0.05, BW = 120, BH = 80, HC = [-30, 0], HR = 18, ZB = -0.62, YS = 0.522, PLAY = 0.5, SHIFT = [0.35, -0.25];
  const K90 = 4 / 3 * Math.tan(Math.PI / 8), NS = 24, kOpt = (n) => 4 / 3 * Math.tan(TAU / n / 4), o1 = {}, o2 = {};
  let subs = [], A = null, mot = null, cutT = 0, running = false, done = false, weeded = false, drawnI = 1, ix = 0;
  const dg = gate(10), own2 = [];

  /* ---- 3D: суурьтай винил зүсэгч плоттер, винил хуудас, засварлагчийн дэлгэц ---- */
  for (const s of [-1, 1]) { X.add(X.box(0.22, 0.6, 0.9, "#334155", { m: 0.4, r: 0.5 }), s * 3.9, 0, -1.75); X.add(X.box(0.5, 0.05, 1.7, "#1f2937", { r: 0.6 }), s * 3.9, 0, -1.75); }
  X.add(X.rbox(8.6, 0.86, 1.32, 0.12, "#e5e7eb", { r: 0.45 }), 0, 0.6, -1.75);
  X.add(X.box(8.2, 0.05, 1.1, "#64748b", { m: 0.3, r: 0.4 }), 0, 0.46, -1.05);
  const rail = X.cyl(0.05, 0.05, 8.0, "#9ca3af", { m: 0.85, r: 0.25 }); rail.rotation.z = Math.PI / 2; X.add(rail, 4.0, 1.22, -1.04);
  for (const s of [-1, 1]) { const gr = X.cyl(0.07, 0.07, 0.3, "#94a3b8", { m: 0.8, r: 0.3 }); gr.rotation.x = Math.PI / 2; X.add(gr, s * 3.4, 0.6, -1.15); }
  const roll = X.cyl(0.3, 0.3, 7.6, "#b91c1c", { r: 0.5 }); roll.rotation.z = Math.PI / 2; X.add(roll, 3.8, 1.72, -2.1);
  X.add(X.text("ВИНИЛ ЗҮСЭГЧ ПЛОТТЕР", { w: 2.6, size: 40, color: "#334155" }), -2.4, 1.05, -1.085);
  const car = new T.Group(); car.position.set(0, 0, ZB); X.g.add(car);
  const cb = X.rbox(0.62, 0.5, 0.48, 0.06, "#0f172a", { r: 0.4 }); cb.position.set(0, 0.96, -0.2); car.add(cb);
  const holder = new T.Group(); car.add(holder);
  const hb = X.cyl(0.07, 0.07, 0.42, "#cbd5e1", { m: 0.7, r: 0.3 }); holder.add(hb);
  const kn = X.cyl(0.09, 0.09, 0.08, "#dc2626"); kn.position.y = 0.42; holder.add(kn);
  const tip = X.sphere(0.035, "#e0f2fe", { e: "#38bdf8", ei: 1.2 }); holder.add(tip);
  X.tag(cb, "Зөөгч (carriage) — X тэнхлэг; хуудас Y тэнхлэгээр урагш-хойш гүйнэ");
  const [scv, sc] = canvas(1024, 768), stex = ctex(scv), smat = new T.MeshStandardMaterial({ map: stex, roughness: 0.5 }); own2.push(stex, smat);
  const sheet = new T.Mesh(new T.PlaneGeometry(8, 6), smat); sheet.rotation.x = -Math.PI / 2; sheet.position.set(0, YS, ZB); X.g.add(sheet);
  X.tag(sheet, "Өөрөө наалддаг винил (дэвсгэр цаастай) — 160 × 120 мм");
  const mon = monitor(X, 3.4, 2.1, 6.1, -1.3, -0.55);
  const PXM = 6.4, spx = (x) => (x + 80) * PXM, spy = (y) => (60 - y) * PXM;

  /* ---- зам: гадна дугуйрсан тэгш өнцөгт (G1/G2 булан) + дотор нүх (n сегмент тойрог) ---- */
  const lineSeg = (p, q) => ({ a: p, b: [lerp(p[0], q[0], 1 / 3), lerp(p[1], q[1], 1 / 3)], c: [lerp(p[0], q[0], 2 / 3), lerp(p[1], q[1], 2 / 3)], d: q, kind: "line" });
  function corner(C, u, w, r, g2, out) {
    if (!g2) { const a = [C[0] - u[0] * r, C[1] - u[1] * r], d = [C[0] + w[0] * r, C[1] + w[1] * r];
      out.push({ a, b: [a[0] + u[0] * K90 * r, a[1] + u[1] * K90 * r], c: [d[0] - w[0] * K90 * r, d[1] - w[1] * K90 * r], d, kind: "arc" }); return; }
    // G2 «тасралтгүй булан»: хоёр куб; шулуунтай залгах үзүүрт P2 шулуун дээр (κ = 0), дундаж цэгт тэгш хэмээр κ тэнцүү
    const q = 1 - Math.SQRT1_2, m = [C[0] + (w[0] - u[0]) * q * r, C[1] + (w[1] - u[1]) * q * r], at = (v, s) => [C[0] + v[0] * s, C[1] + v[1] * s];
    out.push({ a: at(u, -1.528 * r), b: at(u, -r), c: at(u, -0.5858 * r), d: m, kind: "g2" }, { a: m, b: at(w, 0.5858 * r), c: at(w, r), d: at(w, 1.528 * r), kind: "g2" });
  }
  function build() {
    const r = +P.r, g2 = P.corner === "g2", w = BW / 2, h = BH / 2;
    const CS = [[[w, h], [1, 0], [0, -1]], [[w, -h], [0, -1], [-1, 0]], [[-w, -h], [-1, 0], [0, 1]], [[-w, h], [0, 1], [1, 0]]];
    const cs = CS.map(([C, u, ww]) => { const o = []; corner(C, u, ww, r, g2, o); return o; }), outer = [];
    for (let i = 0; i < 4; i++) { const prev = cs[(i + 3) % 4]; outer.push(lineSeg(prev[prev.length - 1].d, cs[i][0].a), ...cs[i]); }
    const n = clamp(+P.n | 0, 2, 8), th = TAU / n, hl = +P.k * HR, s = P.dir === "ccw" ? 1 : -1, inner = [];
    for (let j = 0; j < n; j++) {
      const f0 = s * j * th, f1 = s * (j + 1) * th, t0 = [-Math.sin(f0) * s, Math.cos(f0) * s], t1 = [-Math.sin(f1) * s, Math.cos(f1) * s];
      const a = [HC[0] + HR * Math.cos(f0), HC[1] + HR * Math.sin(f0)], d = [HC[0] + HR * Math.cos(f1), HC[1] + HR * Math.sin(f1)];
      inner.push({ a, b: [a[0] + t0[0] * hl, a[1] + t0[1] * hl], c: [d[0] - t1[0] * hl, d[1] - t1[1] * hl], d, kind: "circ" });
    }
    subs = [outer, inner];
  }
  // куб Безье: цэг, нэгж шүргэгч, тэмдэгт муруйлт κ = (x′y″ − y′x″)/|B′|³
  function bez(sg, t, o) {
    const u = 1 - t, a = sg.a, b = sg.b, c = sg.c, d = sg.d;
    o.x = u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0]; o.y = u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1];
    const dx = 3 * (u * u * (b[0] - a[0]) + 2 * u * t * (c[0] - b[0]) + t * t * (d[0] - c[0])), dy = 3 * (u * u * (b[1] - a[1]) + 2 * u * t * (c[1] - b[1]) + t * t * (d[1] - c[1]));
    const ddx = 6 * (u * (c[0] - 2 * b[0] + a[0]) + t * (d[0] - 2 * c[0] + b[0])), ddy = 6 * (u * (c[1] - 2 * b[1] + a[1]) + t * (d[1] - 2 * c[1] + b[1]));
    const sp = Math.hypot(dx, dy); o.tx = sp > 1e-12 ? dx / sp : 0; o.ty = sp > 1e-12 ? dy / sp : 0; o.k = sp > 1e-9 ? (dx * ddy - dy * ddx) / (sp * sp * sp) : 0; return o;
  }
  function wind(px, py, F2) { let w = 0; const n = F2.length / 2; for (let i = 0; i < n; i++) { const j = (i + 1) % n, ax = F2[i * 2], ay = F2[i * 2 + 1], bx = F2[j * 2], by = F2[j * 2 + 1], cr = (bx - ax) * (py - ay) - (px - ax) * (by - ay);
    if (ay <= py) { if (by > py && cr > 0) w++; } else if (by <= py && cr < 0) w--; } return w; }
  function holeErr(n, k) { const th = TAU / n, sg = { a: [1, 0], b: [1, k], c: [Math.cos(th) + k * Math.sin(th), Math.sin(th) - k * Math.cos(th)], d: [Math.cos(th), Math.sin(th)] }; let e = 0;
    for (let i = 0; i <= 64; i++) { bez(sg, i / 64, o1); e = Math.max(e, Math.abs(Math.hypot(o1.x, o1.y) - 1)); } return e; }
  function analyze() {
    A = { sub: [], g2: 0, g1: 0, g0: 0, dk: 0, err: 0, kmax: 0 };
    subs.forEach((sp, si) => {
      const pts = []; let s = 0, px = null, py = null, ar = 0;
      sp.forEach((sg, i) => { for (let j = 0; j <= NS; j++) { bez(sg, j / NS, o1); if (px != null) s += Math.hypot(o1.x - px, o1.y - py); px = o1.x; py = o1.y; pts.push({ x: o1.x, y: o1.y, k: o1.k, tx: o1.tx, ty: o1.ty, s, i, j: j === 0 || j === NS }); } });
      const F2 = new Float64Array(pts.length * 2); pts.forEach((p, i) => { F2[i * 2] = p.x; F2[i * 2 + 1] = p.y; });
      for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; ar += p.x * q.y - q.x * p.y; }
      A.sub.push({ pts, F2, len: s, area: ar / 2 });
      sp.forEach((sg, i) => { const nx = sp[(i + 1) % sp.length]; bez(sg, 1, o1); bez(nx, 0, o2);
        const ang = Math.acos(clamp(o1.tx * o2.tx + o1.ty * o2.ty, -1, 1)) / RAD, dk = Math.abs(o1.k - o2.k), lvl = ang > 0.5 ? 0 : dk > 0.02 * Math.max(Math.abs(o1.k), Math.abs(o2.k)) + 1e-5 ? 1 : 2;
        if (si === 0) { A["g" + lvl]++; A.dk = Math.max(A.dk, dk); } });
      if (si === 0) for (const p of pts) A.kmax = Math.max(A.kmax, Math.abs(p.k));
      else for (const p of pts) A.err = Math.max(A.err, Math.abs(Math.hypot(p.x - HC[0], p.y - HC[1]) - HR) / HR);
    });
    // растержуулалт: 1.5 мм торын цэг бүрт эргэлтийн тоо (winding number) → бөглөх дүрэм
    const st = 1.5, ev = P.rule === "evenodd", [o, i2] = A.sub; let cnt = 0;
    const fill = (x, y) => { const w = wind(x, y, o.F2) + wind(x, y, i2.F2); return ev ? (w & 1) !== 0 : w !== 0; };
    for (let y = -42; y <= 42; y += st) for (let x = -62; x <= 62; x += st) if (fill(x, y)) cnt++;
    A.fill = cnt * st * st; A.exp = Math.abs(o.area) - Math.abs(i2.area); A.holeOk = !fill(HC[0], HC[1]);
    A.same = Math.sign(o.area) === Math.sign(i2.area);
  }
  /* ---- хөдөлгөөн: муруйлтын хязгаар v ≤ √(aₙ/κ), урагш/хойш дамжлагаар хурдатгалыг хязгаарлана ---- */
  function motion() {
    if (!A) return;
    const vmax = +P.vmax, al = +P.alat * 1000, ord = P.order === "in" ? [1, 0] : [0, 1];
    const TT = [0], XS = [-66], YY = [46], C = [0]; let t = 0, cx = -66, cy = 46, cut = 0, trv = 0, aj = 0, vc = Infinity; const pv = [];
    const trav = (x, y) => { const d = Math.hypot(x - cx, y - cy), v = vmax * 1.5, tt = d < v * v / al ? 2 * Math.sqrt(d / al) : d / v + v / al; t += tt; trv += tt; TT.push(t); XS.push(x); YY.push(y); C.push(0); cx = x; cy = y; };
    for (const si of ord) {
      const pts = A.sub[si].pts, n = pts.length, sh = si === 1 && P.order === "out" ? SHIFT : [0, 0], v = new Float64Array(n), vl = new Float64Array(n);
      for (let i = 0; i < n; i++) vl[i] = Math.min(vmax, Math.sqrt(al / Math.max(1e-6, Math.abs(pts[i].k))));
      for (let i = 1; i < n; i++) v[i] = Math.min(vl[i], Math.sqrt(v[i - 1] * v[i - 1] + 2 * al * (pts[i].s - pts[i - 1].s)));
      v[n - 1] = 0; for (let i = n - 2; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] * v[i + 1] + 2 * al * (pts[i + 1].s - pts[i].s)));
      trav(pts[0].x + sh[0], pts[0].y + sh[1]);
      for (let i = 1; i < n; i++) {
        const ds = pts[i].s - pts[i - 1].s, dt = ds > 0 ? Math.min(1, ds / Math.max(1e-3, (v[i] + v[i - 1]) / 2)) : 0; t += dt; cut += dt;
        TT.push(t); XS.push(pts[i].x + sh[0]); YY.push(pts[i].y + sh[1]); C.push(1);
        if (si === 0) { if (ds === 0) aj = Math.max(aj, Math.abs(v[i] * v[i] * Math.abs(pts[i].k) - v[i - 1] * v[i - 1] * Math.abs(pts[i - 1].k)) / 1000); if (Math.abs(pts[i].k) > 1e-3 && i > 2 && i < n - 3) vc = Math.min(vc, v[i]); }
      }
      if (si === 0) for (let i = 0; i < n; i += 2) pv.push([+pts[i].s.toFixed(2), +v[i].toFixed(1), +vl[i].toFixed(1)]);
      cx = pts[n - 1].x + sh[0]; cy = pts[n - 1].y + sh[1];
    }
    trav(-66, 46);
    mot = { t: Float64Array.from(TT), x: Float64Array.from(XS), y: Float64Array.from(YY), c: Uint8Array.from(C), T: t, cut, trv, aj, vc: Number.isFinite(vc) ? vc : +P.vmax, pv };
  }
  function place() {
    if (!mot) return; const t = mot.t; if (ix >= t.length - 1 || t[ix] > cutT) ix = 0;
    while (ix < t.length - 2 && t[ix + 1] <= cutT) ix++;
    const f = t[ix + 1] > t[ix] ? clamp((cutT - t[ix]) / (t[ix + 1] - t[ix]), 0, 1) : 1, x = lerp(mot.x[ix], mot.x[ix + 1], f), y = lerp(mot.y[ix], mot.y[ix + 1], f);
    car.position.x = x * S; sheet.position.z = ZB + y * S; holder.position.y = YS + (mot.c[ix + 1] && running ? 0.0 : 0.09);
  }
  function pathOn(c, fx, fy) { c.beginPath(); for (const sp of subs) { c.moveTo(fx(sp[0].a[0]), fy(sp[0].a[1])); for (const sg of sp) c.bezierCurveTo(fx(sg.b[0]), fy(sg.b[1]), fx(sg.c[0]), fy(sg.c[1]), fx(sg.d[0]), fy(sg.d[1])); c.closePath(); } }
  function drawSheet() {
    sc.fillStyle = weeded ? "#eef2f6" : "#b91c1c"; sc.fillRect(0, 0, 1024, 768);
    if (weeded) { // илүүдлийг хуулсан: гадна контурын дотор винил үлдэж, нүх (зөв огтолсон бол) хуулагдана
      sc.fillStyle = "#b91c1c"; pathOn(sc, spx, spy); sc.fill("evenodd"); }
    else { sc.fillStyle = "rgba(255,255,255,0.05)"; for (let i = 0; i < 1024; i += 16) sc.fillRect(i, 0, 1, 768); }
    sc.setLineDash([10, 8]); sc.strokeStyle = weeded ? "rgba(15,23,42,0.25)" : "rgba(255,255,255,0.4)"; sc.lineWidth = 2; pathOn(sc, spx, spy); sc.stroke(); sc.setLineDash([]);
    sc.strokeStyle = "#cbd5e1"; sc.lineWidth = 3; sc.strokeRect(6, 6, 1012, 756);
    drawnI = 1; drawCut(); stex.needsUpdate = true;
  }
  function drawCut() {
    if (!mot) return; let n = 0; while (n < mot.t.length - 1 && mot.t[n + 1] <= cutT) n++;
    sc.strokeStyle = "#1c0606"; sc.lineWidth = 3; sc.beginPath();
    for (let i = Math.max(1, drawnI); i <= n; i++) if (mot.c[i]) { sc.moveTo(spx(mot.x[i - 1]), spy(mot.y[i - 1])); sc.lineTo(spx(mot.x[i]), spy(mot.y[i])); }
    sc.stroke(); drawnI = Math.max(drawnI, n + 1); stex.needsUpdate = true;
  }
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H; c.fillStyle = "#0f172a"; c.fillRect(0, 0, W, H);
    txt(c, "Векторын засварлагч — зангилаа, бариул, муруйлтын сам", 20, 26, { f: F(21, 800), c: "#e2e8f0", mw: W - 40 });
    const ox = 18, oy = 52, aw = 600, ah = H - 70, sc2 = Math.min(aw / 136, ah / 96), cx = ox + aw / 2, cy = oy + ah / 2, fx = (x) => cx + x * sc2, fy = (y) => cy - y * sc2;
    c.fillStyle = "#f8fafc"; c.fillRect(ox, oy, aw, ah);
    pathOn(c, fx, fy); c.fillStyle = "#dc2626"; c.fill(P.rule === "evenodd" ? "evenodd" : "nonzero"); c.strokeStyle = "#0f172a"; c.lineWidth = 2; c.stroke();
    if (P.comb && A) { // муруйлтын сам: нормалын дагуу κ-д пропорциональ
      const Cm = 13 / Math.max(A.kmax, 1 / HR, 1e-3) * sc2; c.lineWidth = 1; c.strokeStyle = "rgba(192,38,211,0.55)";
      for (const sb of A.sub) { c.beginPath(); for (let i = 0; i < sb.pts.length; i += 2) { const p = sb.pts[i], L2 = -p.k * Cm; c.moveTo(fx(p.x), fy(p.y)); c.lineTo(fx(p.x) - p.ty * L2, fy(p.y) - p.tx * L2); } c.stroke();
        c.beginPath(); c.strokeStyle = "#a21caf"; c.lineWidth = 2; sb.pts.forEach((p, i) => { const L2 = -p.k * Cm, X2 = fx(p.x) - p.ty * L2, Y2 = fy(p.y) - p.tx * L2; i ? c.lineTo(X2, Y2) : c.moveTo(X2, Y2); }); c.stroke(); c.lineWidth = 1; c.strokeStyle = "rgba(192,38,211,0.55)"; }
    }
    for (const sp of subs) for (const sg of sp) { // зангилаа ба бариул
      if (sg.kind !== "line") { c.strokeStyle = "#2563eb"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(fx(sg.a[0]), fy(sg.a[1])); c.lineTo(fx(sg.b[0]), fy(sg.b[1])); c.moveTo(fx(sg.d[0]), fy(sg.d[1])); c.lineTo(fx(sg.c[0]), fy(sg.c[1])); c.stroke();
        c.fillStyle = "#2563eb"; for (const q of [sg.b, sg.c]) { c.beginPath(); c.arc(fx(q[0]), fy(q[1]), 4, 0, TAU); c.fill(); } }
      c.fillStyle = "#fff"; c.strokeStyle = "#1d4ed8"; c.lineWidth = 2; c.fillRect(fx(sg.a[0]) - 5, fy(sg.a[1]) - 5, 10, 10); c.strokeRect(fx(sg.a[0]) - 5, fy(sg.a[1]) - 5, 10, 10);
    }
    if (!A) { mon.refresh(); return; }
    const n = clamp(+P.n | 0, 2, 8), ok = (b) => b ? "#4ade80" : "#f87171";
    kv(c, [["Булан", P.corner === "g2" ? "G2 тасралтгүй" : "G1 тойрог нум"], ["Холбоос G2 / G1 / G0", `${A.g2} / ${A.g1} / ${A.g0}`, ok(!A.g1 && !A.g0)], ["κ үсрэлт max, 1/мм", nf(A.dk, 3), ok(A.dk < 1e-3)],
      ["Нүх: n × k", `${n} × ${nf(+P.k, 3)}`], ["k оновчтой 4/3·tan(θ/4)", nf(kOpt(n), 4)], ["Радиусын хазайлт", nf(A.err * 100, 3) + " %", ok(A.err < 5e-4)],
      ["Чиглэл (гадна / нүх)", A.same ? "ижил" : "эсрэг"], ["Бөглөх дүрэм", P.rule === "evenodd" ? "even-odd" : "nonzero"], ["Нүх", A.holeOk ? "нээлттэй" : "битүүрсэн", ok(A.holeOk)],
      ["Бөглөсөн талбай, мм²", `${nf(A.fill, 0)} / ${nf(A.exp, 0)}`], ["Огтлох хугацаа", mot ? nf(mot.cut, 2) + " с" : "—"], ["Δaₙ max, м/с²", mot ? nf(mot.aj, 1) : "—", ok(mot && mot.aj < 0.5)],
      ["Буланд хурд", mot ? nf(mot.vc, 0) + " мм/с" : "—"], ["Дараалал", P.order === "in" ? "дотор → гадна" : "гадна → дотор", ok(P.order === "in")]], 640, 70, 365, 37, 19);
    mon.refresh();
  }
  function setChart() {
    X.bars(null);
    if (P.cv === "v" && mot) { X.chartCfg({ x: "Гадна контурын нумын урт s, мм", y: "Хурд, мм/с", type: "line", series: [{ n: "v(s) — плоттерын хурд", c: "#2563eb" }, { n: "√(aₙ/κ) — муруйлтын хязгаар", c: "#f59e0b" }], xr: null, yr: [0, +P.vmax * 1.05], lines: [], logy: false });
      X.plotSet(0, mot.pv.map((q) => [q[0], q[1]])); X.plotSet(1, mot.pv.map((q) => [q[0], q[2]])); return; }
    if (P.cv === "err") { const n = clamp(+P.n | 0, 2, 8), pts = []; for (let k = 0.2; k <= 1.4001; k += 0.02) pts.push([+k.toFixed(2), +(holeErr(n, k) * 100).toFixed(4)]);
      X.chartCfg({ x: `Бариулын коэффициент k (n = ${n})`, y: "Радиусын хамгийн их хазайлт, %", type: "line", series: [{ n: "max |r − R| / R", c: "#7c3aed" }], xr: [0.2, 1.4], yr: null, logy: true, lines: [{ x: +kOpt(n).toFixed(4), n: "4/3·tan(θ/4)", c: "#16a34a" }, { x: +P.k, n: "k", c: "#dc2626" }] });
      X.plotSet(0, pts.map((q) => [q[0], Math.max(q[1], 1e-4)])); return; }
    X.chartCfg({ x: "Гадна контурын нумын урт s, мм", y: "|κ|, 1/мм", type: "line", series: [{ n: "Муруйлт κ(s)", c: "#c026d3" }], xr: null, yr: null, logy: false, lines: [{ y: +(1 / +P.r).toFixed(4), n: "1/r", c: "#64748b" }] });
    if (A) X.plotSet(0, A.sub[0].pts.filter((_, i) => i % 2 === 0).map((p) => [+p.s.toFixed(2), +Math.abs(p.k).toFixed(5)]));
  }
  function full(keepCut) { build(); analyze(); motion(); if (!keepCut) { cutT = 0; running = false; done = false; weeded = false; ix = 0; } place(); drawSheet(); drawMon(); setChart(); }
  function report() {
    const n = clamp(+P.n | 0, 2, 8), c1 = A.err < 5e-4, c2 = !A.g1 && !A.g0, c3 = A.holeOk && Math.abs(A.fill - A.exp) / A.exp < 0.04, c4 = P.order === "in", c5 = mot.aj < 0.5, sc3 = [c1, c2, c3, c4, c5].filter(Boolean).length;
    X.row(["Шинжилгээ", `${P.corner === "g2" ? "G2" : "G1"}, r ${+P.r} мм`, `${n} × ${nf(+P.k, 3)}`, +nf(A.err * 100, 4), `${A.g2}/${A.g1 + A.g2 + A.g0}`, A.holeOk ? "нээлттэй" : "битүүрсэн", +nf(mot.cut, 2), +nf(mot.aj, 2)]);
    X.result(`<b>Оноо ${sc3}/5.</b> Нүхний хазайлт ${nf(A.err * 100, 3)} % ${c1 ? "✓" : `✗ (k → ${nf(kOpt(n), 4)})`}; гадна контур ${c2 ? "бүхэлдээ G2 ✓" : `${A.g1} холбоос зөвхөн G1 — κ 0 → ${nf(1 / +P.r, 3)} 1/мм үсэрнэ ✗`}; нийлмэл зам ${c3 ? "зөв ✓" : A.holeOk ? "талбай зөрүүтэй ✗" : "нүх битүүрсэн ✗ (дотор контурыг эсрэг чиглүүл эсвэл even-odd)"}; огтлох дараалал ${c4 ? "дотроос гадагш ✓" : "гаднаас — хэсэг чөлөөлөгдөж нүх шилжинэ ✗"}; хажуугийн хурдатгалын үсрэлт ${nf(mot.aj, 2)} м/с² ${c5 ? "✓" : "✗"}. Огтлох ${nf(mot.cut, 2)} с + шилжих ${nf(mot.trv, 2)} с.`);
  }

  const I = {
    title: "Вектор зам ба винил зүсэлт: Безьегийн тасралтгүй байдал, муруйлтын сам, нийлмэл зам",
    goal: "Дугуйрсан булантай тэмдгийн (120 × 80 мм) гадна контурыг <b>G1</b> (тойрог нум) ба <b>G2</b> (тасралтгүй муруйлт) булангаар байгуулж муруйлтын самаар харьцуулах; нүхийг <b>n</b> ширхэг куб Безьегээр ойролцоолж бариулын коэффициент <b>k</b>-г оновчлох; дотор контурын чиглэл ба <b>nonzero / even-odd</b> бөглөх дүрмээр нийлмэл замыг зөв болгох; винил зүсэгч плоттерын хурдны профиль, огтлох дараалал, хугацааг тооцох.",
    kit: ["Векторын засварлагч (Безье хэрэгсэл, Pathfinder)", "Винил зүсэгч плоттер (чирэгдэх ир, 45°)", "Өөрөө наалддаг винил 160 × 120 мм, дэвсгэр цаас", "Илүүдэл хуулах дэгээ (weeding)", "Тэмдгийн загвар: 120 × 80 мм, нүх Ø 36 мм"],
    theory: "<p><b>Куб Безье:</b> B(t) = (1−t)³P₀ + 3(1−t)²tP₁ + 3(1−t)t²P₂ + t³P₃. Муруйлт κ = (x′y″ − y′x″)/|B′|³; үзүүрт κ(0) = ⅔·|(P₁−P₀)×(P₂−P₁)|/|P₁−P₀|³.</p>" +
      "<p><b>Тасралтгүй байдал:</b> G0 — цэг давхцана; G1 — шүргэгч чиглэл ижил (бариул нэг шулуун дээр); G2 — муруйлт ч тэнцүү. Шулуун (κ = 0) ба тойрог нум (κ = 1/r) залгахад G1 боловч κ үсэрнэ — гэрэл ойлтод «хугарал» харагдаж, плоттерт хажуугийн хурдатгал aₙ = v²κ огцом өөрчлөгдөнө. G2 буланд шулуунтай залгах үзүүрт P₂ шулуун дээр байх тул κ = 0-ээс аажим өснө.</p>" +
      "<p><b>Тойргийг ойролцоолох:</b> θ өнцгийн нумд бариулын урт h = k·R, k = 4/3·tan(θ/4); 90° (n = 4) үед k ≈ 0.5523, радиусын хамгийн их хазайлт ≈ 0.027 %. n багасахад хазайлт огцом өснө.</p>" +
      "<p><b>Нийлмэл зам:</b> цэгийн эргэлтийн тоо w = Σ контурын эргэлт. <i>nonzero</i>: w ≠ 0 бол бөглөнө — нүх гаргахын тулд дотор контур эсрэг чиглэлтэй байна (Pathfinder «Хасах» үүнийг хийнэ); <i>even-odd</i>: w сондгой бол бөглөнө — чиглэлээс үл хамаарна (SVG fill-rule, PDF ISO 32000-1 §8.5.3.3).</p>" +
      "<p><b>Плоттерын хурд:</b> v(s) ≤ min(v<sub>max</sub>, √(aₙ/κ)); урагш дамжлага v<sub>i+1</sub> ≤ √(v<sub>i</sub>² + 2aΔs), хойш дамжлагаар зогсоно. Огтлох дараалал: эхлээд дотор контур — гадна контурыг эхэлж тасалбал хэсэг чөлөөлөгдөж ир түүнийг чирнэ (энд 0.4 мм шилжилт — сургалтын утга).</p>",
    safety: "Зүсэгч ирийг зөвхөн зөөгчийг зогсоосон үед солино, ирний гаралтыг винилийн зузаан + 0.1 мм-ээс илүүгүй тохируулна; ажиллаж буй зөөгч, дарагч өнхрүүрт гар, үс, ханцуй бүү ойртуул; илүүдэл хуулах дэгээг өөрөөсөө зайтай чиглүүлнэ.",
    steps: ["Булангийн төрөл (G1/G2), радиусыг сонгож муруйлтын самыг харна", "Нүхийг n сегмент, k бариулаар байгуулж радиусын хазайлтыг хэмжинэ", "k-г шүүрдэж оновчтой утгыг 4/3·tan(θ/4)-тэй харьцуулна", "Дотор контурын чиглэл, бөглөх дүрмээр нийлмэл замыг зөв болгоно", "Огтлох дараалал, хурдатгалыг тохируулж плоттероор огтолно", "Хурдны профиль, хугацаа, Δaₙ-ийг харьцуулж дүгнэнэ"],
    params: [
      { k: "corner", n: "Булангийн төрөл", opts: [["g1", "G1 — тойрог нум"], ["g2", "G2 — тасралтгүй муруйлт"]], v: "g1" },
      { k: "r", n: "Булангийн радиус r", u: "мм", min: 4, max: 24, step: 1, v: 12 },
      { k: "n", n: "Нүхний сегментийн тоо n", min: 2, max: 8, step: 1, v: 4 },
      { k: "k", n: "Бариулын коэффициент k = h/R", min: 0.2, max: 1.4, step: 0.005, v: 0.5 },
      { k: "dir", n: "Нүхний чиглэл", opts: [["cw", "Гадна контуртай ижил"], ["ccw", "Эсрэг (Pathfinder «Хасах»)"]], v: "cw" },
      { k: "rule", n: "Бөглөх дүрэм (fill-rule)", opts: [["nonzero", "nonzero (тэг биш)"], ["evenodd", "even-odd (сондгой-тэгш)"]], v: "nonzero" },
      { k: "order", n: "Огтлох дараалал", opts: [["out", "Гадна контур эхэлж"], ["in", "Дотор контур эхэлж"]], v: "out" },
      { k: "vmax", n: "Огтлох хурд v_max", u: "мм/с", min: 100, max: 800, step: 10, v: 400 },
      { k: "alat", n: "Хурдатгалын хязгаар a", u: "м/с²", min: 2, max: 20, step: 0.5, v: 6 },
      { k: "comb", n: "Муруйлтын сам харуулах", bool: true, v: true },
      { k: "cv", n: "График", opts: [["k", "Муруйлт κ(s)"], ["v", "Хурдны профиль v(s)"], ["err", "Хазайлт — k"]], v: "k" },
    ],
    actions: [{ k: "an", n: "Замыг шинжлэх", pri: true, icon: "search" }, { k: "kopt", n: "Оновчтой k олох", icon: "zap" }, { k: "minus", n: "Хасах (Pathfinder)", icon: "shuffle" }, { k: "cut", n: "Огтлох", icon: "play" }, { k: "weed", n: "Илүүдлийг хуулах", icon: "check" }],
    chart: { x: "Гадна контурын нумын урт s, мм", y: "|κ|, 1/мм", type: "line", series: [{ n: "Муруйлт κ(s)", c: "#c026d3" }] },
    cols: ["Алхам", "Булан", "n × k", "Хазайлт, %", "G2 холбоос", "Нүх", "Огтлох, с", "Δaₙ, м/с²"],
    view: { pos: [1.4, 7.0, 12.4], target: [1.0, 0.8, -0.6] },
    reset() { full(false); X.result(null); },
    onParam(k) {
      if (k === "cv") { setChart(); return; }
      if (k === "comb") { drawMon(); return; }
      if (k === "order" || k === "vmax" || k === "alat") { motion(); cutT = 0; running = false; done = false; ix = 0; place(); drawSheet(); drawMon(); setChart(); return; }
      full(false); if (k === "n" || k === "k") X.step(1); if (k === "dir" || k === "rule") X.step(3); if (k === "corner") X.step(0);
    },
    onAction(k) {
      if (k === "an") { if (!A || !mot) return; report(); X.step(0); X.step(1); }
      else if (k === "kopt") { // алтан огтлолын хайлт
        const n = clamp(+P.n | 0, 2, 8); let a = 0.2, b = 1.4; const g = 0.618034; let c1 = b - g * (b - a), c2 = a + g * (b - a), f1 = holeErr(n, c1), f2 = holeErr(n, c2);
        for (let i = 0; i < 60; i++) { if (f1 < f2) { b = c2; c2 = c1; f2 = f1; c1 = b - g * (b - a); f1 = holeErr(n, c1); } else { a = c1; c1 = c2; f1 = f2; c2 = a + g * (b - a); f2 = holeErr(n, c2); } }
        const kb = (a + b) / 2, kf = kOpt(n); X.setParam("k", +kb.toFixed(3)); full(false); X.setParam("cv", "err"); setChart();
        X.row(["k-ийн шүүрдэлт", `n = ${n}`, `${nf(kb, 4)} (томьёо ${nf(kf, 4)})`, +nf(holeErr(n, kb) * 100, 4), "—", "—", "—", "—"]); X.step(2);
        X.note(`Хамгийн бага хазайлт k = ${nf(kb, 4)} — 4/3·tan(θ/4) = ${nf(kf, 4)} (хазайлтыг тэгш хуваарилахад томьёоноос бага зэрэг ялгаатай)`);
      }
      else if (k === "minus") { X.setParam("dir", "ccw"); full(false); X.step(3); X.note("Pathfinder «Хасах»: дотор контурын чиглэлийг эсрэг болгож нийлмэл зам үүсгэлээ"); }
      else if (k === "cut") { if (running) { X.note("Огтолж байна…"); return; } if (done) { cutT = 0; ix = 0; weeded = false; drawSheet(); } running = true; done = false; X.note(`Огтлох: ${nf(mot.cut, 2)} с (дүрслэл ×${PLAY} хурдтай)`); }
      else if (k === "weed") { if (!done) { X.note("Эхлээд бүрэн огтолно уу", true); return; } weeded = true; drawSheet(); X.step(5);
        X.note(P.order === "out" ? "Нүхний ирмэг 0.4 мм шилжсэн — дотор контурыг эхэлж огтлох ёстой" : "Илүүдлийг хуулав — контурууд тэгш"); }
    },
    tick(dt) {
      if (!running || !mot) return; dt = clamp(fin(dt), 0, 0.05);
      cutT = Math.min(mot.T, cutT + dt * PLAY); place(); if (dg(dt)) drawCut();
      if (cutT >= mot.T) { running = false; done = true; place(); drawCut(); report(); X.step(4); }
    },
    read() {
      if (!A) return [];
      return [["Гадна контурын урт", nf(A.sub[0].len, 1), "мм"], ["Нүхний хазайлт", nf(A.err * 100, 3), "%"], ["Холбоос G2 / бүгд", `${A.g2} / ${A.g0 + A.g1 + A.g2}`], ["Нүх", A.holeOk ? "нээлттэй" : "битүүрсэн"],
        ["Огтлох хугацаа", mot ? nf(mot.cut, 2) : "—", "с"], ["Зөөгчийн байрлал", running || done ? `${nf(car.position.x / S, 1)}; ${nf((sheet.position.z - ZB) / S, 1)}` : "эх цэг", "мм"]];
    },
    busy: () => running,
    snap: () => ({ t: +cutT.toFixed(3), run: running, done, weed: weeded }),
    load(s) {
      if (!s || !mot) return; const t = nv(s.t, 0, mot.T, 0), w = !!s.weed && !!s.done, back = t < cutT - 1e-6;
      running = !!s.run && t < mot.T; done = !!s.done; cutT = t; if (back || w !== weeded) { weeded = w; ix = 0; drawSheet(); } else drawCut(); place();
    },
    dispose() { disposeAll(own2); },
  };
  return I;
};

/* ======================= raster — растр: ppi, дахин түүвэрлэлт, түвшин/гистограмм, DCT шахалт ======================= */
M.raster = (X) => {
  const P = X.p, N = 192, NN = N * N;
  let seed = 1, src = null, lev = null, res = null, outRGB = null, h0 = null, h1 = null, st = {}, jp = {}, rdP = null, rsP = null, prA = -1, printed = false;
  const own2 = [];
  const [icv, ic] = canvas(N, N), itex = ctex(icv, true), idat = ic.createImageData(N, N); own2.push(itex);
  const [lcv, lc] = canvas(256, 256), ltex = ctex(lcv); own2.push(ltex);

  /* ---- 3D: фото хэвлэгч, хэвлэсэн зураг, ×10 луп, дэлгэц ---- */
  const prn = new T.Group(); X.add(prn, -4.6, 0, -1.6, 0.25);
  prn.add(X.rbox(3.0, 0.95, 2.0, 0.14, "#e2e8f0", { r: 0.5 })); const slot = X.box(2.4, 0.06, 0.25, "#1f2937"); slot.position.set(0, 0.5, 1.0); prn.add(slot);
  const tray = X.box(2.2, 0.04, 1.0, "#cbd5e1", { r: 0.5 }); tray.position.set(0, 0.3, 1.45); prn.add(tray);
  const pled = X.box(0.18, 0.06, 0.04, "#22c55e", { e: "#22c55e", ei: 0.8 }); pled.position.set(1.15, 0.8, 1.0); prn.add(pled);
  X.tag(prn.children[0], "Фото хэвлэгч (inkjet) — хэвлэх хэмжээгээр зургийг гаргана");
  const pmat = basic(itex), paperM = own(X, "#f8fafc", { r: 0.8 }); own2.push(pmat, paperM);
  const paper = new T.Mesh(new T.PlaneGeometry(1, 1), paperM), photo = new T.Mesh(new T.PlaneGeometry(1, 1), pmat);
  for (const m of [paper, photo]) { m.rotation.x = -Math.PI / 2; X.g.add(m); }
  X.tag(photo, "Хэвлэсэн зураг — өргөнийг «Хэвлэх өргөн»-өөр");
  const loupe = new T.Group(); X.g.add(loupe);
  const ring = X.cyl(0.38, 0.4, 0.32, "#111827", { r: 0.4, open: true }); loupe.add(ring);
  const lens = new T.Mesh(new T.CircleGeometry(0.36, 40), basic(ltex)); own2.push(lens.material); lens.rotation.x = -Math.PI / 2; lens.position.y = 0.33; loupe.add(lens);
  X.tag(ring, "×10 луп — 3.5 мм талбай: хэвлэлийн пикселийн алхам 25.4/ppi мм");
  const mon = monitor(X, 4.0, 2.5, 3.9, -2.0, -0.28);

  /* ---- процедур «гэрэл зураг» (seed): тэнгэр, нар, уул, гэр, хашаа (өндөр давтамж), өвс — бүдэг сканы контраст ---- */
  const vn2 = (x, y, s) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    return lerp(lerp(hash2(xi, yi, s), hash2(xi + 1, yi, s), u), lerp(hash2(xi, yi + 1, s), hash2(xi + 1, yi + 1, s), u), v); };
  const fbm = (x, y, s) => { let v = 0, a = 0.5, f = 1; for (let i = 0; i < 4; i++) { v += a * vn2(x * f, y * f, s + i * 17); a *= 0.5; f *= 2; } return v; };
  function genImage() {
    const s = seed % 99991, r0 = rng(seed), sunx = 0.6 + 0.25 * r0(), suny = 0.14 + 0.08 * r0(), gx0 = 0.18 + 0.22 * r0(), fy0 = Math.round(N * 0.74);
    src = new Float32Array(NN * 3);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = x / N, v = y / N, m1 = 0.34 + 0.14 * fbm(u * 3, 0.5, s + 11), m2 = 0.47 + 0.08 * fbm(u * 5 + 7, 1.5, s + 23); let r, g, b;
      if (v < m1) { const t = v / m1, ds = Math.hypot(u - sunx, v - suny); r = lerp(40, 178, t); g = lerp(92, 206, t); b = lerp(172, 232, t);
        if (ds < 0.042) { r = 255; g = 246; b = 214; } else { const gw = Math.exp(-ds * 13) * 70; r += gw; g += gw * 0.85; b += gw * 0.45; } }
      else if (v < m2) { const n = fbm(u * 18, v * 18, s + 31); r = 92 + 34 * n; g = 108 + 32 * n; b = 138 + 26 * n; }
      else if (v < 0.6) { const n = fbm(u * 30, v * 30, s + 41); r = 68 + 42 * n; g = 92 + 46 * n; b = 60 + 20 * n; }
      else { const n = hash2(x, y, s + 51) - 0.5, n2 = fbm(u * 12, v * 40, s + 61); r = 100 + 50 * n2 + 34 * n; g = 132 + 52 * n2 + 34 * n; b = 52 + 20 * n2 + 10 * n; }
      const dx = (u - gx0) / 0.075, dy = (v - 0.645) / 0.045;
      if (v < 0.645 && dx * dx + dy * dy < 1) { r = 236; g = 233; b = 222; } else if (Math.abs(u - gx0) < 0.075 && v >= 0.645 && v < 0.7) { const door = Math.abs(u - gx0) < 0.014 && v > 0.664; r = door ? 172 : 226; g = door ? 64 : 220; b = door ? 40 : 204; }
      if (v > 0.715 && v < 0.8 && (x % 6 < 1.5 || Math.abs(y - fy0) < 1 || Math.abs(y - fy0 - 8) < 1)) { r = 62; g = 46; b = 36; }
      const i = (y * N + x) * 3; src[i] = clamp(0.66 * r + 36, 0, 255); src[i + 1] = clamp(0.66 * g + 34, 0, 255); src[i + 2] = clamp(0.66 * b + 38, 0, 255);
    }
  }
  const lumaAt = (a, i) => 0.299 * a[i] + 0.587 * a[i + 1] + 0.114 * a[i + 2];
  function hist(a) { const h = new Float64Array(256); for (let i = 0; i < NN; i++) h[clamp(Math.round(lumaAt(a, i * 3)), 0, 255)]++; return h; }
  function levels() {
    const b = +P.blk, w = Math.max(b + 1, +P.wht), gi = 1 / +P.gam; lev = new Float32Array(NN * 3);
    for (let i = 0; i < NN * 3; i++) lev[i] = Math.round(255 * Math.pow(clamp((src[i] - b) / (w - b), 0, 1), gi));
    h0 = hist(src); h1 = hist(lev);
    const hg = new Uint32Array(256); let lo = 0, hi = 0; for (let i = 0; i < NN; i++) { const g = lev[i * 3 + 1]; hg[g]++; if (lev[i * 3] <= 0 || g <= 0 || lev[i * 3 + 2] <= 0) lo++; if (lev[i * 3] >= 255 || g >= 255 || lev[i * 3 + 2] >= 255) hi++; }
    let f = 0, l = 255; while (f < 255 && !hg[f]) f++; while (l > 0 && !hg[l]) l--; let gaps = 0; for (let i = f; i <= l; i++) if (!hg[i]) gaps++;
    st = { lo: lo / NN, hi: hi / NN, gaps, used: l - f + 1 - gaps };
  }
  /* ---- дахин түүвэрлэлт: талбайн дунджаар багасгаж, сонгосон цөмөөр буцааж томруулна ---- */
  const KER = { near: [0.5, (x) => (x >= -0.5 && x < 0.5 ? 1 : 0)], lin: [1, (x) => Math.max(0, 1 - Math.abs(x))],
    cub: [2, (x) => { x = Math.abs(x); return x < 1 ? 1.5 * x * x * x - 2.5 * x * x + 1 : x < 2 ? -0.5 * x * x * x + 2.5 * x * x - 4 * x + 2 : 0; }] }; // Keys a = −0.5
  function wts(Ws, Wd, area, ker) {
    const out = []; for (let d = 0; d < Wd; d++) { const L2 = [];
      if (area) { const a0 = d * Ws / Wd, a1 = (d + 1) * Ws / Wd; for (let s = Math.floor(a0); s < Math.ceil(a1); s++) { const w = Math.min(a1, s + 1) - Math.max(a0, s); if (w > 0) L2.push(s, w / (a1 - a0)); } }
      else { const c = (d + 0.5) * Ws / Wd - 0.5, [sup, k] = ker; let sum = 0; const tmp = [];
        for (let s = Math.floor(c - sup) ; s <= Math.ceil(c + sup); s++) { const w = k(s - c); if (w) { tmp.push(clamp(s, 0, Ws - 1), w); sum += w; } }
        for (let i = 0; i < tmp.length; i += 2) L2.push(tmp[i], tmp[i + 1] / (sum || 1)); }
      out.push(L2); } return out;
  }
  function resize(a, Ws, Wd, area, ker) {
    const wt = wts(Ws, Wd, area, ker), tmp = new Float32Array(Wd * Ws * 3), out = new Float32Array(Wd * Wd * 3);
    for (let y = 0; y < Ws; y++) for (let x = 0; x < Wd; x++) { const L2 = wt[x]; let r = 0, g = 0, b = 0; for (let i = 0; i < L2.length; i += 2) { const j = (y * Ws + L2[i]) * 3, w = L2[i + 1]; r += a[j] * w; g += a[j + 1] * w; b += a[j + 2] * w; } const o = (y * Wd + x) * 3; tmp[o] = r; tmp[o + 1] = g; tmp[o + 2] = b; }
    for (let y = 0; y < Wd; y++) { const L2 = wt[y]; for (let x = 0; x < Wd; x++) { let r = 0, g = 0, b = 0; for (let i = 0; i < L2.length; i += 2) { const j = (L2[i] * Wd + x) * 3, w = L2[i + 1]; r += tmp[j] * w; g += tmp[j + 1] * w; b += tmp[j + 2] * w; } const o = (y * Wd + x) * 3; out[o] = clamp(r, 0, 255); out[o + 1] = clamp(g, 0, 255); out[o + 2] = clamp(b, 0, 255); } }
    return out;
  }
  function psnr(a, b) { let se = 0; for (let i = 0; i < NN; i++) { const d = lumaAt(a, i * 3) - lumaAt(b, i * 3); se += d * d; } const mse = se / NN; return mse < 1e-9 ? 99 : 10 * Math.log10(255 * 255 / mse); }
  function resample(scale, meth, base) { const M2 = Math.max(8, Math.round(N * scale / 100)); if (M2 >= N) return base; return resize(resize(base, N, M2, true), M2, N, false, KER[meth]); }
  /* ---- JPEG: YCbCr, 8×8 DCT-II, IJG чанарын хүснэгт, дүрслэл, энтропийн ойролцоо үнэлгээ ---- */
  const QL = [16, 11, 10, 16, 24, 40, 51, 61, 12, 12, 14, 19, 26, 58, 60, 55, 14, 13, 16, 24, 40, 57, 69, 56, 14, 17, 22, 29, 51, 87, 80, 62, 18, 22, 37, 56, 68, 109, 103, 77, 24, 35, 55, 64, 81, 104, 113, 92, 49, 64, 78, 87, 103, 121, 120, 101, 72, 92, 95, 98, 112, 100, 103, 99];
  const QC = [17, 18, 24, 47, 99, 99, 99, 99, 18, 21, 26, 66, 99, 99, 99, 99, 24, 26, 56, 99, 99, 99, 99, 99, 47, 66, 99, 99, 99, 99, 99, 99].concat(new Array(32).fill(99));
  const ZIG = [0, 1, 8, 16, 9, 2, 3, 10, 17, 24, 32, 25, 18, 11, 4, 5, 12, 19, 26, 33, 40, 48, 41, 34, 27, 20, 13, 6, 7, 14, 21, 28, 35, 42, 49, 56, 57, 50, 43, 36, 29, 22, 15, 23, 30, 37, 44, 51, 58, 59, 52, 45, 38, 31, 39, 46, 53, 60, 61, 54, 47, 55, 62, 63];
  const CT = new Float64Array(64); for (let u = 0; u < 8; u++) for (let x = 0; x < 8; x++) CT[u * 8 + x] = (u ? 0.5 : Math.SQRT1_2 * 0.5) * Math.cos((2 * x + 1) * u * Math.PI / 16);
  const qtab = (base, q) => { const s = q < 50 ? 5000 / q : 200 - 2 * q; return base.map((b) => clamp(Math.floor((b * s + 50) / 100), 1, 255)); };
  const cat = (v) => { v = Math.abs(v); let c = 0; while (v >= 1) { v >>= 1; c++; } return c; };
  const blk = new Float64Array(64), tmpB = new Float64Array(64), co = new Float64Array(64);
  function codePlane(pl, W, Q, eob) { // pl — Float32 (−128…127), W — тал; дахин сэргээж, битийн тоог буцаана
    let bits = 0, pdc = 0;
    for (let by = 0; by < W; by += 8) for (let bx = 0; bx < W; bx += 8) {
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) blk[y * 8 + x] = pl[(Math.min(W - 1, by + y)) * W + Math.min(W - 1, bx + x)];
      for (let y = 0; y < 8; y++) for (let u = 0; u < 8; u++) { let s = 0; for (let x = 0; x < 8; x++) s += CT[u * 8 + x] * blk[y * 8 + x]; tmpB[y * 8 + u] = s; }
      for (let v = 0; v < 8; v++) for (let u = 0; u < 8; u++) { let s = 0; for (let y = 0; y < 8; y++) s += CT[v * 8 + y] * tmpB[y * 8 + u]; co[v * 8 + u] = Math.round(s / Q[v * 8 + u]); }
      const dc = co[0]; bits += 3 + cat(dc - pdc); pdc = dc; let run = 0, last = 0; for (let z = 63; z > 0; z--) if (co[ZIG[z]]) { last = z; break; }
      for (let z = 1; z <= last; z++) { const q = co[ZIG[z]]; if (!q) { run++; continue; } while (run > 15) { bits += 11; run -= 16; } const c = cat(q); bits += c + Math.min(16, 2 + Math.ceil(run * 1.2 + c * 0.7)); run = 0; }
      if (last < 63) bits += eob;
      for (let i = 0; i < 64; i++) co[i] *= Q[i];
      for (let v = 0; v < 8; v++) for (let x = 0; x < 8; x++) { let s = 0; for (let u = 0; u < 8; u++) s += CT[u * 8 + x] * co[v * 8 + u]; tmpB[v * 8 + x] = s; }
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { let s = 0; for (let v = 0; v < 8; v++) s += CT[v * 8 + y] * tmpB[v * 8 + x]; if (by + y < W && bx + x < W) pl[(by + y) * W + bx + x] = s; }
    }
    return bits;
  }
  function jpeg(a, q, sub) {
    const Yp = new Float32Array(NN), H2 = sub ? N / 2 : N, Cb = new Float32Array(H2 * H2), Cr = new Float32Array(H2 * H2);
    for (let i = 0; i < NN; i++) { const r = a[i * 3], g = a[i * 3 + 1], b = a[i * 3 + 2]; Yp[i] = 0.299 * r + 0.587 * g + 0.114 * b - 128; }
    for (let y = 0; y < H2; y++) for (let x = 0; x < H2; x++) { let cb = 0, cr = 0, n = 0; const f = sub ? 2 : 1;
      for (let dy = 0; dy < f; dy++) for (let dx = 0; dx < f; dx++) { const i = ((y * f + dy) * N + x * f + dx) * 3, r = a[i], g = a[i + 1], b = a[i + 2]; cb += -0.168736 * r - 0.331264 * g + 0.5 * b; cr += 0.5 * r - 0.418688 * g - 0.081312 * b; n++; }
      Cb[y * H2 + x] = cb / n; Cr[y * H2 + x] = cr / n; }
    const bits = codePlane(Yp, N, qtab(QL, q), 4) + codePlane(Cb, H2, qtab(QC, q), 2) + codePlane(Cr, H2, qtab(QC, q), 2), out = new Float32Array(NN * 3);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, ci = sub ? (y >> 1) * H2 + (x >> 1) : i, Y = Yp[i] + 128, cb = Cb[ci], cr = Cr[ci];
      out[i * 3] = clamp(Y + 1.402 * cr, 0, 255); out[i * 3 + 1] = clamp(Y - 0.344136 * cb - 0.714136 * cr, 0, 255); out[i * 3 + 2] = clamp(Y + 1.772 * cb, 0, 255); }
    return { out, bpp: bits / NN };
  }
  const ppi = () => +P.px / (+P.wcm / 2.54), ppiReq = () => 25.4 / (+P.dist * 10 * Math.tan(1 / 60 * RAD));
  const bytes = (bpp) => bpp * (+P.px) * (+P.px) / 8, fmtB = (b) => b >= 1048576 ? nf(b / 1048576, 2) + " МБ" : nf(b / 1024, 0) + " КБ";
  function pipeline(lvl) {
    if (lvl) levels();
    res = resample(+P.scale, P.meth, lev); st.psR = psnr(lev, res);
    const j = jpeg(res, +P.q, P.sub === "420"); outRGB = j.out; jp = { bpp: j.bpp, ps: psnr(res, outRGB), psT: psnr(lev, outRGB) };
    for (let i = 0; i < NN; i++) { idat.data[i * 4] = outRGB[i * 3]; idat.data[i * 4 + 1] = outRGB[i * 3 + 1]; idat.data[i * 4 + 2] = outRGB[i * 3 + 2]; idat.data[i * 4 + 3] = 255; }
    ic.putImageData(idat, 0, 0); itex.needsUpdate = true; placePrint(); drawLoupe(); drawMon(); setChart();
  }
  function placePrint() {
    const w = +P.wcm * 0.1, px = 0.2, pz = 0.6; paper.scale.set(w + 0.12, w + 0.12, 1); photo.scale.set(w, w, 1);
    const e = prA >= 0 ? clamp(prA, 0, 1) : 1, ox = lerp(-3.6, px, e), oz = lerp(-0.4, pz, e), oy = lerp(0.55, 0.012, e);
    paper.position.set(ox, oy, oz); photo.position.set(ox, oy + 0.004, oz);
    loupe.position.set(ox + (0.72 - 0.5) * w, oy + 0.006, oz + (0.76 - 0.5) * w); loupe.visible = e >= 1;
  }
  function drawLoupe() { // 3.5 мм талбайд хэвлэлийн пикселийн алхмаар (25.4/ppi мм) квантчилна
    const c = lc, pc = clamp(3.5 * ppi() / 25.4, 1, 96), cell = 256 / pc, reg = 3.5 / (+P.wcm * 10) * N, u0 = 0.72 * N - reg / 2, v0 = 0.76 * N - reg / 2;
    c.fillStyle = "#111"; c.fillRect(0, 0, 256, 256);
    const smp = (u, v, ch) => { const x = clamp(u, 0, N - 1.001), y = clamp(v, 0, N - 1.001), x0 = x | 0, y0 = y | 0, fx = x - x0, fy = y - y0, i = (y0 * N + x0) * 3 + ch, j = i + 3, k = i + N * 3, l = k + 3;
      return lerp(lerp(outRGB[i], outRGB[j], fx), lerp(outRGB[k], outRGB[l], fx), fy); };
    const n = Math.ceil(pc); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = u0 + (x + 0.5) / pc * reg, v = v0 + (y + 0.5) / pc * reg;
      c.fillStyle = `rgb(${smp(u, v, 0) | 0},${smp(u, v, 1) | 0},${smp(u, v, 2) | 0})`; c.fillRect(Math.floor(x * cell), Math.floor(y * cell), Math.ceil(cell) + 1, Math.ceil(cell) + 1); }
    if (pc < 40) { c.strokeStyle = "rgba(0,0,0,0.25)"; c.lineWidth = 1; for (let i = 0; i <= n; i++) { c.beginPath(); c.moveTo(i * cell, 0); c.lineTo(i * cell, 256); c.moveTo(0, i * cell); c.lineTo(256, i * cell); c.stroke(); } }
    txt(c, `${nf(ppi(), 0)} ppi`, 128, 226, { f: F(26, 800), a: "center", c: "#fff" }); ltex.needsUpdate = true;
  }
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H; c.fillStyle = "#1e1e24"; c.fillRect(0, 0, W, H); c.imageSmoothingEnabled = false;
    txt(c, `Растр засварлагч — ${+P.px} × ${+P.px} px, ${+P.wcm} см → ${nf(ppi(), 0)} ppi`, 18, 24, { f: F(21, 800), c: "#e5e7eb", mw: W - 36 });
    c.drawImage(icv, 18, 48, 384, 384); c.imageSmoothingEnabled = true; c.strokeStyle = "#475569"; c.strokeRect(18, 48, 384, 384);
    const hx = 428, hy = 52, hw = 576, hh = 200; c.fillStyle = "#0b0b0f"; c.fillRect(hx, hy, hw, hh);
    const mx = Math.max(...h1, ...h0) || 1, bar = (h, col) => { c.fillStyle = col; for (let i = 0; i < 256; i++) { const v = Math.sqrt(h[i] / mx) * (hh - 8); c.fillRect(hx + i * hw / 256, hy + hh - v, Math.max(1, hw / 256 - 0.4), v); } };
    bar(h0, "rgba(148,163,184,0.45)"); bar(h1, "rgba(96,165,250,0.9)");
    for (const [v, col] of [[+P.blk, "#000"], [+P.wht, "#fff"]]) { const x = hx + v / 255 * hw; c.fillStyle = col; c.strokeStyle = "#94a3b8"; c.beginPath(); c.moveTo(x, hy + hh + 2); c.lineTo(x - 8, hy + hh + 16); c.lineTo(x + 8, hy + hh + 16); c.closePath(); c.fill(); c.stroke(); }
    txt(c, "Гистограмм (саарал — эх, цэнхэр — түвшний дараа)", hx, hy + hh + 32, { f: F(18, 600), c: "#94a3b8", mw: hw });
    const okc = (b) => b ? "#4ade80" : "#f87171", req = ppiReq();
    kv(c, [["Хэвлэлийн ppi / шаардлага", `${nf(ppi(), 0)} / ${nf(req, 0)}`, okc(ppi() >= req)], ["Сүүдэр / гэрэл тасарсан", `${nf(st.lo * 100, 2)} / ${nf(st.hi * 100, 2)} %`, okc(st.lo < 0.005 && st.hi < 0.005)],
      ["Хоосон түвшин (тасархай)", `${st.gaps} / ${st.used} ашигласан`, okc(st.gaps < 12)], ["Түүвэрлэлтийн PSNR", st.psR >= 99 ? "∞ (100 %)" : nf(st.psR, 1) + " дБ", okc(st.psR >= 32)],
      ["JPEG Q / бит/пиксел", `${+P.q} / ${nf(jp.bpp, 2)}`], ["JPEG PSNR", nf(jp.ps, 1) + " дБ", okc(jp.ps >= 36)], ["Файл (эх хэмжээгээр)", `${fmtB(bytes(jp.bpp))} / ${fmtB(+P.px * +P.px * 3)}`]], hx, hy + hh + 70, hw, 33, 19);
    mon.refresh();
  }
  function setChart() {
    X.bars(null);
    if (P.cv === "rd") { X.chartCfg({ x: "Бит/пиксел (bpp)", y: "PSNR, дБ", type: "both", series: [{ n: "JPEG Q шүүрдэлт", c: "#7c3aed" }, { n: "Одоогийн Q", c: "#dc2626" }], xr: null, yr: null, logy: false, lines: [{ y: 36, n: "36 дБ", c: "#16a34a" }] });
      X.plotSet(0, rdP || []); X.plotSet(1, [[+jp.bpp.toFixed(3), +jp.ps.toFixed(2)]]); return; }
    if (P.cv === "rs") { X.chartCfg({ x: "Масштаб, %", y: "PSNR, дБ", type: "line", series: [{ n: "Ойрын", c: "#ef4444" }, { n: "Шугаман", c: "#f59e0b" }, { n: "Куб (Keys)", c: "#2563eb" }], xr: [20, 100], yr: null, logy: false, lines: [{ y: 32, n: "32 дБ", c: "#16a34a" }] });
      for (let i = 0; i < 3; i++) X.plotSet(i, rsP ? rsP[i] : []); return; }
    X.chartCfg({ x: "Түвшин (0–255)", y: "Пикселийн хувь, %", type: "line", series: [{ n: "Эх зураг", c: "#94a3b8" }, { n: "Түвшин/гаммын дараа", c: "#2563eb" }], xr: [0, 255], yr: null, logy: false, lines: [] });
    X.plotSet(0, Array.from(h0, (v, i) => [i, +(v / NN * 100).toFixed(4)])); X.plotSet(1, Array.from(h1, (v, i) => [i, +(v / NN * 100).toFixed(4)]));
  }
  function verdict() { const p = ppi(), r = ppiReq(); return p >= r ? "хурц" : p >= r * 0.6 ? "бага зэрэг зөөлөн" : "пиксел харагдана"; }

  const I = {
    title: "Растр зураг: нягтрал ба харах зай, дахин түүвэрлэлт, түвшин/гистограмм, JPEG шахалтын алдагдал",
    goal: "Эх зургийн пикселийн тоо, хэвлэх өргөн, харах зайгаар <b>effective ppi</b> ба 1′ хурц харааны шаардлагыг тооцох; багасгаж буцаан томруулахад <b>ойрын, шугаман, куб</b> цөмийн <b>PSNR</b>-ийг харьцуулах; <b>түвшин ба гамма</b>-аар гистограммыг сунгаж тасралт, тасархайг хэмжих; <b>8×8 DCT</b> шахалтын чанар Q-ийн бит/пиксел ба PSNR-ийн муруйг байгуулах.",
    kit: ["Растр засварлагч (Levels, Image Size, Save for Web)", "Фото хэвлэгч (inkjet)", "×10 луп", "Тест зураг (процедур, 192 px төлөөлөл)", "Калибровк хийсэн дэлгэц"],
    theory: "<p><b>Нягтрал:</b> ppi = пиксел / (өргөн, инч). Хүний хурц хараа ≈ 1′ (Снеллен 20/20) тул d зайнаас ялгарах алхам p = d·tan 1′, шаардлагатай ppi ≈ 25.4 / (d·tan 1′) — 30 см-т ≈ 290 ppi, 1 м-т ≈ 87 ppi, 10 м-т ≈ 9 ppi.</p>" +
      "<p><b>Дахин түүвэрлэлт:</b> багасгахад талбайн дундаж (box) — давтамжийн хэт давхцлаас (aliasing) сэргийлнэ; томруулахад ойрын (шатлалтай), шугаман (бүдэг), куб — Keys (a = −0.5): W(x) = 1.5|x|³ − 2.5|x|² + 1 (|x| < 1), −0.5|x|³ + 2.5|x|² − 4|x| + 2 (1 ≤ |x| < 2). Алдсан мэдээллийг аль ч цөм сэргээхгүй. PSNR = 10·log₁₀(255²/MSE).</p>" +
      "<p><b>Түвшин:</b> out = 255·((in − b)/(w − b))<sup>1/γ</sup>. 8 битийн утгыг сунгахад зарим түвшин хоосорч гистограмм «самнуулна» (posterization); b, w-г хэт оруулбал сүүдэр/гэрэл тасарна (clipping).</p>" +
      "<p><b>JPEG (ISO/IEC 10918-1):</b> RGB → YCbCr (ITU-R BT.601), өнгөний 4:2:0 дэд түүвэр, 8×8 DCT-II F(u,v) = ¼C(u)C(v)ΣΣf·cos·cos, хэмжээсжүүлэлт round(F/Q), Q нь Annex K хүснэгтийг IJG-ийн чанарын коэффициентоор (Q < 50: 5000/Q, бусад: 200 − 2Q) масштабласан. Бит/пикселийг зигзаг дарааллын run/size кодын уртаар ойролцоолсон (энтропийн үнэлгээ, сургалтын).</p>",
    safety: "Дэлгэцтэй удаан ажиллахад 20–20–20 дүрэм (20 мин тутам 20 фут зайд 20 с харах) баримтална; хэвлэгчийн бэх, хорны хайрцгийг солихдоо бээлий өмсөж, асгарсныг чийгтэй алчуураар цэвэрлэнэ; эх файлыг үргэлж хуулбар дээр засварлана (алдагдалтай шахалтыг давтан хадгалахгүй).",
    steps: ["Эх зургийн пиксел, хэвлэх өргөн, харах зайгаар ppi-г тооцож хэвлэнэ", "Лупаар хэвлэлийн пикселийн алхмыг ажиглана", "Түвшин/гаммыг тохируулж (эсвэл «Авто түвшин») гистограммыг сунгана", "Масштабыг багасгаж цөмүүдийн PSNR-ийг харьцуулна", "JPEG чанарыг шүүрдэж бит/пиксел — PSNR муруйг байгуулна", "Хэвлэх ба вэбийн тохиргоог дүгнэнэ"],
    params: [
      { k: "px", n: "Эх зургийн өргөн", u: "px", min: 600, max: 8000, step: 100, v: 2400 },
      { k: "wcm", n: "Хэвлэх өргөн", u: "см", min: 5, max: 60, step: 1, v: 30 },
      { k: "dist", n: "Харах зай", u: "см", min: 20, max: 500, step: 5, v: 35 },
      { k: "scale", n: "Дахин түүвэрлэх масштаб", u: "%", min: 20, max: 100, step: 5, v: 100 },
      { k: "meth", n: "Томруулах цөм", opts: [["near", "Ойрын хөрш"], ["lin", "Шугаман (bilinear)"], ["cub", "Куб (bicubic, Keys)"]], v: "cub" },
      { k: "blk", n: "Хар цэг (Levels)", min: 0, max: 120, step: 1, v: 0 },
      { k: "wht", n: "Цагаан цэг (Levels)", min: 130, max: 255, step: 1, v: 255 },
      { k: "gam", n: "Гамма (дунд түвшин)", min: 0.4, max: 2.5, step: 0.05, v: 1 },
      { k: "q", n: "JPEG чанар Q", min: 5, max: 100, step: 1, v: 85 },
      { k: "sub", n: "Өнгөний дэд түүвэр", opts: [["420", "4:2:0"], ["444", "4:4:4"]], v: "420" },
      { k: "cv", n: "График", opts: [["hist", "Гистограмм"], ["rs", "Цөмийн PSNR — масштаб"], ["rd", "Бит/пиксел — PSNR"]], v: "hist" },
    ],
    actions: [{ k: "print", n: "Хэвлэх (ppi шалгах)", pri: true, icon: "play" }, { k: "auto", n: "Авто түвшин (0.5 %)", icon: "zap" }, { k: "cmp", n: "Цөмүүдийг харьцуулах", icon: "search" }, { k: "rd", n: "Q шүүрдэх (шахалт)", icon: "check" }, { k: "new", n: "Шинэ тест зураг", icon: "shuffle" }],
    chart: { x: "Түвшин (0–255)", y: "Пикселийн хувь, %", type: "line", series: [{ n: "Эх зураг" }, { n: "Түвшин/гаммын дараа" }] },
    cols: ["Алхам", "Тохиргоо", "ppi / bpp", "PSNR, дБ", "Хэмжээ", "Дүгнэлт"],
    view: { pos: [0.4, 7.2, 12.6], target: [0, 0.6, -0.4] },
    reset() { seed = newSeed(); rdP = null; rsP = null; prA = -1; printed = false; genImage(); pipeline(true); X.result(null); },
    onParam(k) {
      if (k === "cv") { setChart(); return; }
      if (k === "wcm" || k === "dist" || k === "px") { placePrint(); drawLoupe(); drawMon(); return; }
      if (k === "blk" || k === "wht" || k === "gam") { pipeline(true); X.step(2); return; }
      if (k === "scale" || k === "meth") X.step(3); if (k === "q" || k === "sub") X.step(4);
      pipeline(false);
    },
    onAction(k) {
      if (k === "print") { prA = 0; printed = true; const p = ppi(), r = ppiReq(), mxw = +P.px / r * 2.54;
        X.row(["Хэвлэх", `${+P.wcm} см, ${+P.dist} см зайнаас`, +nf(p, 0), "—", `хамгийн их ${nf(mxw, 0)} см`, `${verdict()} (шаардлага ${nf(r, 0)} ppi)`]); X.step(0); X.step(1);
        X.result(`<b>${nf(p, 0)} ppi</b> (${+P.px} px / ${nf(+P.wcm / 2.54, 2)} инч); ${+P.dist} см зайнаас 1′ хурц хараанд <b>${nf(r, 0)} ppi</b> хангалттай → ${verdict()}. Энэ зургаар хурц хэвлэх хамгийн их өргөн ≈ ${nf(mxw, 0)} см; томруулж (upsample) хэвлэхэд нарийн ширхэг нэмэгдэхгүй.`); }
      else if (k === "auto") { // 0.5 % тасалж хар/цагаан цэгийг тогтооно
        let acc = 0, b = 0, w = 255; for (let i = 0; i < 256; i++) { acc += h0[i]; if (acc > NN * 0.005) { b = i; break; } } acc = 0; for (let i = 255; i >= 0; i--) { acc += h0[i]; if (acc > NN * 0.005) { w = i; break; } }
        X.setParam("blk", clamp(b, 0, 120)); X.setParam("wht", clamp(w, 130, 255)); pipeline(true); X.step(2);
        X.row(["Авто түвшин", `b ${b}, w ${w}, γ ${+P.gam}`, "—", "—", `${st.used} түвшин`, `тасархай ${st.gaps}, тасралт ${nf((st.lo + st.hi) * 100, 2)} %`]); }
      else if (k === "cmp") { const sc2 = [20, 25, 33, 50, 67, 75, 90]; rsP = ["near", "lin", "cub"].map((m) => sc2.map((s) => [s, +psnr(lev, resample(s, m, lev)).toFixed(2)]));
        const s0 = +P.scale < 100 ? +P.scale : 50; ["near", "lin", "cub"].forEach((m, i) => X.row(["Түүвэрлэлт", `${s0} % → 100 %, ${["ойрын", "шугаман", "куб"][i]}`, "—", +psnr(lev, resample(s0, m, lev)).toFixed(2), `${Math.round(N * s0 / 100)} px төлөөлөл`, i === 2 ? "хамгийн хурц, бага зэрэг хүрээ (ringing)" : i ? "бүдэг" : "шатлал, хуваагдал"]));
        X.setParam("cv", "rs"); setChart(); X.step(3); }
      else if (k === "rd") { rdP = []; for (const q of [10, 20, 30, 40, 50, 60, 70, 80, 90, 95]) { const j = jpeg(res, q, P.sub === "420"); rdP.push([+j.bpp.toFixed(3), +psnr(res, j.out).toFixed(2)]); }
        const knee = rdP.find((p) => p[1] >= 36); X.row(["Q шүүрдэлт", `Q 10…95, ${P.sub === "420" ? "4:2:0" : "4:4:4"}`, knee ? knee[0] : "—", knee ? knee[1] : "—", knee ? fmtB(bytes(knee[0])) : "—", "36 дБ-д хүрэх хамгийн бага bpp"]);
        X.setParam("cv", "rd"); setChart(); X.step(4);
        X.result(`Шахалтын муруй: Q 95 → ${rdP[9][0]} bpp (${rdP[9][1]} дБ), Q 50 → ${rdP[4][0]} bpp (${rdP[4][1]} дБ). ${knee ? `36 дБ (нүдэнд бараг үл ялгагдах) ≈ ${knee[0]} bpp → ${fmtB(bytes(knee[0]))}` : "36 дБ хүрсэнгүй"}; шахаагүй ${fmtB(+P.px * +P.px * 3)}. Q 90-ээс дээш bpp огцом өсч PSNR бага нэмэгдэнэ.`); }
      else if (k === "new") { seed = newSeed(); rdP = null; rsP = null; genImage(); pipeline(true); }
    },
    tick(dt) { if (prA < 0 || prA >= 1) return; prA = Math.min(1, prA + clamp(fin(dt), 0, 0.05) / 1.6); placePrint(); if (prA >= 1) prA = -1; },
    read() { return [["Хэвлэлийн нягтрал", nf(ppi(), 0), "ppi"], ["1′ хараанд шаардлага", nf(ppiReq(), 0), "ppi"], ["Пикселийн алхам", nf(25.4 / ppi(), 3), "мм"], ["Түүвэрлэлтийн PSNR", st.psR >= 99 ? "∞" : nf(st.psR, 1), "дБ"], ["JPEG", `${nf(jp.bpp, 2)} bpp, ${nf(jp.ps, 1)} дБ`]]; },
    busy: () => prA >= 0 && prA < 1,
    snap: () => ({ seed, pr: printed }),
    load(s) { if (!s) return; const sd = (+s.seed >>> 0) || seed; if (sd !== seed) { seed = sd; rdP = null; rsP = null; genImage(); pipeline(true); } printed = !!s.pr; },
    dispose() { disposeAll(own2); },
  };
  return I;
};

/* ======================= color — CIELAB/LCh, тоновын шат, гармони, WCAG тодрол, өнгөний хараа ======================= */
M.color = (X) => {
  const P = X.p, own2 = [], SN = ["50", "100", "200", "300", "400", "500", "600", "700", "800", "900"];
  const SCH = { comp: [180], split: [150, 210], triad: [120, 240], analog: [-30, 30] };
  // Machado, Oliveira, Fernandes (2009), хүнд хэлбэр (severity 1.0) — шугаман RGB-д
  const CVD = { prot: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
    deut: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.011820, 0.042940, 0.968881]],
    trit: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.303900]] };
  const CVN = { none: "Хэвийн хараа", prot: "Протанопи", deut: "Дейтеранопи", trit: "Тританопи" };
  const sim = (c, t) => { const m = CVD[t]; if (!m) return c; const l = c.map(s2l); return m.map((r) => l2s(clamp(r[0] * l[0] + r[1] * l[1] + r[2] * l[2], 0, 1))); };
  const mk = (c) => { const r = c.map((v) => clamp(Math.round(v), 0, 255)); return { c: r, hex: rgbHex(r), lab: rgbLab(r) }; };
  const WH = mk([255, 255, 255]), BK = mk([0, 0, 0]);
  let rampL = [], rampH = [], ramp = [], acc = [], accL = [], accH = [], sem = [], bg = WH;
  const LX = -3.4, LZ = -0.8, KS = 0.026, KY = 0.05, Y0 = 0.14, lpos = (lab) => [LX + lab[1] * KS, Y0 + lab[0] * KY, LZ - lab[2] * KS];

  /* ---- 3D: CIELAB огторгуй (sRGB хүрээний цэгүүд, палитрын бөмбөлгүүд), өнгөний сэнс, UI дэлгэц ---- */
  X.add(X.cyl(3.0, 3.1, 0.12, "#1f2937", { r: 0.6 }), LX, 0, LZ);
  X.add(X.cyl(0.03, 0.03, 5.1, "#e5e7eb", { r: 0.4 }), LX, Y0, LZ);
  X.add(X.box(5.8, 0.03, 0.03, "#94a3b8"), LX, Y0 + 50 * KY - 0.015, LZ); X.add(X.box(0.03, 0.03, 5.8, "#94a3b8"), LX, Y0 + 50 * KY - 0.015, LZ);
  X.label("L* гэрэлтэлт", [LX, Y0 + 5.3, LZ]); X.label("+a* улаан", [LX + 3.0, Y0 + 2.5, LZ]); X.label("−a* ногоон", [LX - 3.0, Y0 + 2.5, LZ]); X.label("+b* шар", [LX, Y0 + 2.5, LZ - 3.0]); X.label("−b* цэнхэр", [LX, Y0 + 2.5, LZ + 3.0]);
  const gN = 14, gpos = [], gcol = [];
  for (let f = 0; f < 6; f++) for (let i = 0; i < gN; i++) for (let j = 0; j < gN; j++) {
    const ax = f >> 1, o = [0, 1, 2].filter((q) => q !== ax), c = [0, 0, 0]; c[ax] = (f & 1) * 255; c[o[0]] = i / (gN - 1) * 255; c[o[1]] = j / (gN - 1) * 255;
    gpos.push(...lpos(rgbLab(c))); gcol.push(s2l(c[0]), s2l(c[1]), s2l(c[2]));
  }
  const gg = new T.BufferGeometry(); gg.setAttribute("position", new T.Float32BufferAttribute(gpos, 3)); gg.setAttribute("color", new T.Float32BufferAttribute(gcol, 3));
  const gm = new T.PointsMaterial({ size: 0.075, vertexColors: true, transparent: true, opacity: 0.5, depthWrite: false }); own2.push(gg, gm);
  const gamut = new T.Points(gg, gm); X.g.add(gamut);
  const sgeo = new T.SphereGeometry(0.17, 20, 14), smat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 }); own2.push(sgeo, smat);
  const balls = imesh(X, sgeo, smat, 15); X.tag(balls, "Палитрын өнгө CIELAB огторгуйд (CVD үед хоёр хэмжээст гадаргуу руу буулгана)");
  const rl = pline(X, 10, "#f8fafc"), rh = pline(X, 10, "#fb923c");
  const fgeo = new T.BoxGeometry(0.44, 0.012, 2.0); fgeo.translate(0, 0.006, -0.92); const fmat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 }); own2.push(fgeo, fmat);
  const fan = imesh(X, fgeo, fmat, 10), FX = 0.9, FZ = 2.6; X.add(X.cyl(0.05, 0.05, 0.2, "#475569", { m: 0.8 }), FX, 0, FZ);
  for (let i = 0; i < 10; i++) put(fan, i, FX, 0.02 + i * 0.014, FZ, 1, 1, 1, 0, (i - 4.5) * 0.17, 0); fan.instanceMatrix.needsUpdate = true;
  const ptr = ptrTrack(X);
  X.tag(fan, "Өнгөний сэнс — карт дээр дарж үндсэн текстийн шатыг сонгоно", () => { const h = ptr.hit(fan); if (h && h.instanceId != null) { X.setParam("txt", h.instanceId); I.onParam("txt"); } });
  const mon = monitor(X, 4.2, 2.6, 3.6, -1.3, -0.35);

  /* ---- палитр ---- */
  function rampLab(H, C) { const out = []; for (let i = 0; i < 10; i++) { const Lt = 97 - i * 80 / 9, Ct = C * (0.3 + 0.7 * Math.sin(Math.PI * clamp(Lt / 100, 0, 1))); out.push(mk(lch2rgb(Lt, Ct, H).c)); } return out; }
  function rampHsl(H, C) { const hs = rgb2hsl(...lch2rgb(55, C, H).c), out = []; for (let i = 0; i < 10; i++) out.push(mk(hsl2rgb(hs[0], hs[1], 95 - i * 80 / 9))); return out; }
  function gen() {
    const H = +P.hue, C = +P.chroma; rampL = rampLab(H, C); rampH = rampHsl(H, C); ramp = P.meth === "hsl" ? rampH : rampL;
    const b5 = ramp[5], Lb = b5.lab[0], Cb = Math.hypot(b5.lab[1], b5.lab[2]), hb = Math.atan2(b5.lab[2], b5.lab[1]) / RAD, hs = rgb2hsl(...b5.c);
    accL = SCH[P.scheme].map((o) => mk(lch2rgb(Lb, Cb, hb + o).c)); accH = SCH[P.scheme].map((o) => mk(hsl2rgb(hs[0] + o, hs[1], hs[2]))); acc = P.meth === "hsl" ? accH : accL;
    sem = (P.sem === "safe" ? [[45, 42, 235], [82, 72, 85], [42, 62, 32]] : [[55, 55, 140], [55, 62, 82], [55, 65, 30]]).map(([l, c, h]) => mk(lch2rgb(l, c, h).c));
    bg = P.bg === "dark" ? ramp[9] : WH;
  }
  const uni = (r) => { const d = []; for (let i = 1; i < 10; i++) d.push(r[i - 1].lab[0] - r[i].lab[0]); const m = d.reduce((a, b) => a + b, 0) / 9, sd = Math.sqrt(d.reduce((a, b) => a + (b - m) ** 2, 0) / 9); return sd / Math.max(1e-6, Math.abs(m)); };
  const semMin = (t) => { const L2 = sem.map((o) => rgbLab(sim(o.c, t))); let m = Infinity; for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) m = Math.min(m, labDist(L2[i], L2[j])); return m; };
  const lvl = (r) => r >= 7 ? "AAA" : r >= 4.5 ? "AA" : r >= 3 ? "AA18" : "—";
  const ti = () => clamp(+P.txt | 0, 0, 9);
  function paint3d() {
    const all = [...ramp, ...acc, ...sem];
    for (let i = 0; i < 15; i++) { const o = all[i]; if (!o) { hideI(balls, i); continue; } const sc = sim(o.c, P.cvd), p = lpos(rgbLab(sc)), s = i === ti() ? 1.45 : i < 10 ? 1 : 0.8;
      put(balls, i, p[0], p[1], p[2], s, s, s); balls.setColorAt(i, X.col(rgbHex(sc))); }
    balls.instanceMatrix.needsUpdate = true; if (balls.instanceColor) balls.instanceColor.needsUpdate = true;
    rl.set(rampL.map((o) => lpos(rgbLab(sim(o.c, P.cvd))))); rh.set(rampH.map((o) => lpos(rgbLab(sim(o.c, P.cvd)))));
    for (let i = 0; i < 10; i++) fan.setColorAt(i, X.col(rgbHex(sim(ramp[i].c, P.cvd)))); if (fan.instanceColor) fan.instanceColor.needsUpdate = true;
  }
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H, cv = P.cvd, cc = (o) => cssRgb(sim(o.c, cv)), dark = P.bg === "dark", tx = ramp[ti()];
    c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    txt(c, `UI загвар — ${CVN[cv] || ""}`, 20, 22, { f: F(20, 800), c: "#e2e8f0", mw: 470 });
    const x0 = 20, y0 = 42, w0 = 470, h0 = H - 54; c.fillStyle = cc(bg); rr(c, x0, y0, w0, h0, 14); c.fill();
    c.fillStyle = cc(ramp[6]); c.fillRect(x0, y0 + 12, w0, 56); txt(c, "Нүүр хуудас", x0 + 20, y0 + 40, { f: F(24, 800), c: cc(WH) });
    txt(c, "Өнгөний систем", x0 + 20, y0 + 100, { f: F(28, 800), c: cc(dark ? ramp[1] : ramp[8]) });
    ["Үндсэн текстийн өнгө дэвсгэртэйгээ", "4.5:1-ээс багагүй тодролтой байвал", "ихэнх уншигч чөлөөтэй уншина."].forEach((s, i) => txt(c, s, x0 + 20, y0 + 140 + i * 28, { f: F(20, 500), c: cc(tx), mw: w0 - 40 }));
    c.fillStyle = cc(ramp[5]); rr(c, x0 + 20, y0 + 232, 200, 50, 10); c.fill(); txt(c, "Үргэлжлүүлэх", x0 + 120, y0 + 257, { f: F(20, 800), c: cc(WH), a: "center" });
    c.strokeStyle = cc(acc[0]); c.lineWidth = 3; rr(c, x0 + 240, y0 + 232, 200, 50, 10); c.stroke(); txt(c, "Дэлгэрэнгүй", x0 + 340, y0 + 257, { f: F(20, 800), c: cc(acc[0]), a: "center" });
    ["Амжилттай хадгаллаа", "Хугацаа дуусах гэж байна", "Холболт тасарлаа"].forEach((s, i) => { const y = y0 + 316 + i * 50, o = sem[i]; c.fillStyle = cc(o); c.beginPath(); c.arc(x0 + 38, y, 13, 0, TAU); c.fill(); txt(c, s, x0 + 62, y, { f: F(20, 700), c: cc(o), mw: w0 - 90 }); });
    const sw = (w0 - 40) / 10; ramp.forEach((o, i) => { c.fillStyle = cc(o); c.fillRect(x0 + 20 + i * sw, y0 + h0 - 64, sw, 44); });
    c.strokeStyle = dark ? "#fff" : "#000"; c.lineWidth = 3; c.strokeRect(x0 + 20 + ti() * sw, y0 + h0 - 64, sw, 44);
    const mx = 508, my = 40, cw = 120, rh2 = (H - my - 66) / 11, bgs = [WH, ramp[0], ramp[9], BK];
    txt(c, "WCAG 2.x тодрол (мөр — текст, багана — дэвсгэр)", mx, 22, { f: F(18, 800), c: "#e2e8f0", mw: W - mx - 12 });
    ["Цагаан", "50", "900", "Хар"].forEach((n, j) => txt(c, n, mx + 56 + j * cw + cw / 2, my + rh2 / 2, { f: F(17, 700), c: "#94a3b8", a: "center" }));
    ramp.forEach((o, i) => { const y = my + (i + 1) * rh2; txt(c, SN[i], mx + 2, y + rh2 / 2, { f: F(17, 700), c: i === ti() ? "#fde047" : "#94a3b8" });
      bgs.forEach((b, j) => { const r = contrast(o.c, b.c), x = mx + 56 + j * cw; c.fillStyle = cc(b); c.fillRect(x + 2, y + 2, cw - 4, rh2 - 4);
        txt(c, `${nf(r, 1)} ${lvl(r)}`, x + cw / 2, y + rh2 / 2, { f: F(17, 800), c: cc(o), a: "center" });
        c.fillStyle = r >= 4.5 ? "#22c55e" : r >= 3 ? "#f59e0b" : "#ef4444"; c.fillRect(x + 4, y + 4, 8, rh2 - 8); }); });
    const tcr = contrast(tx.c, bg.c), bcr = contrast(WH.c, ramp[5].c);
    txt(c, `Текст ${SN[ti()]} / дэвсгэр ${nf(tcr, 2)}:1 ${lvl(tcr)}  ·  товч ${nf(bcr, 2)}:1 ${lvl(bcr)}`, mx, H - 22, { f: F(18, 800), c: tcr >= 4.5 && bcr >= 4.5 ? "#4ade80" : "#f87171", mw: W - mx - 12 });
    mon.refresh();
  }
  function setChart() {
    X.bars(null);
    if (P.cv === "cr") { X.chartCfg({ x: "Шат (0 = 50 … 9 = 900)", y: "Тодролын харьцаа", type: "both", series: [{ n: "Цагаан дэвсгэр дээр", c: "#2563eb" }, { n: "Хар дэвсгэр дээр", c: "#0f172a" }], xr: [0, 9], yr: [1, 21], logy: true, lines: [{ y: 4.5, n: "AA 4.5", c: "#16a34a" }, { y: 3, n: "AA18 3", c: "#f59e0b" }, { y: 7, n: "AAA 7", c: "#7c3aed" }] });
      X.plotSet(0, ramp.map((o, i) => [i, +contrast(o.c, WH.c).toFixed(2)])); X.plotSet(1, ramp.map((o, i) => [i, +contrast(o.c, BK.c).toFixed(2)])); return; }
    X.chartCfg({ x: "Шат (0 = 50 … 9 = 900)", y: "L* (CIELAB гэрэлтэлт)", type: "both", series: [{ n: "CIELAB L* тэгш алхам", c: "#2563eb" }, { n: "HSL гэрэлтэлтийн тэгш алхам", c: "#f97316" }], xr: [0, 9], yr: [0, 100], logy: false, lines: [] });
    X.plotSet(0, rampL.map((o, i) => [i, +o.lab[0].toFixed(1)])); X.plotSet(1, rampH.map((o, i) => [i, +o.lab[0].toFixed(1)]));
  }
  function all() { gen(); paint3d(); drawMon(); setChart(); }
  function verdict() {
    const u = uni(ramp), tcr = contrast(ramp[ti()].c, bg.c), bcr = contrast(WH.c, ramp[5].c), dL = Math.abs(acc[0].lab[0] - ramp[5].lab[0]), dm = Math.min(semMin("deut"), semMin("prot"));
    const ok = [u < 0.15, tcr >= 4.5, bcr >= 4.5, dL < 3, dm >= 15], n = ok.filter(Boolean).length, m = (b) => b ? "✓" : "✗";
    X.result(`<b>Оноо ${n}/5.</b> L* алхмын жигд бус байдал ${nf(u * 100, 0)} % ${m(ok[0])}; үндсэн текст ${SN[ti()]} ${nf(tcr, 2)}:1 ${m(ok[1])}; товчны цагаан бичиг (500 дээр) ${nf(bcr, 2)}:1 ${m(ok[2])}${ok[2] ? "" : " — товчийг 600/700 болго"}; гармони өнгөний ΔL* ${nf(dL, 1)} ${m(ok[3])}${ok[3] ? "" : " — HSL эргүүлэхэд гэрэлтэлт тэнцэхгүй, LCh ашигла"}; семантик өнгөний хамгийн бага Lab зай (протан/дейтан) ${nf(dm, 1)} ${m(ok[4])}${ok[4] ? "" : " — ногоон/улааныг зөвхөн өнгөөр биш, L* ба дүрсээр ялга"}.`);
    return n;
  }

  const I = {
    title: "Өнгөний систем: CIELAB/LCh тоновын шат, гармони, WCAG тодрол ба өнгөний хараа",
    goal: "Брэндийн үндсэн өнгөнөөс (LCh hue, chroma) 10 шаттай тоновын шатыг <b>HSL гэрэлтэлт</b> ба <b>CIELAB L* тэгш алхам</b>-аар байгуулж жигд байдлыг харьцуулах; гармони өнгийг LCh-д ижил L*, C*-тэй сонгох; <b>WCAG 2.x</b> тодролын матрицаар текст, товчийг шалгах; <b>протанопи, дейтеранопи, тританопи</b>-ийн хараанд семантик өнгө (амжилт, анхааруулга, алдаа) ялгарах эсэхийг Lab зайгаар үнэлэх.",
    kit: ["Өнгө удирдах систем (sRGB, D65)", "Калибровк хийсэн дэлгэц", "Өнгөний сэнс (палитрын хэвлэмэл карт)", "UI загвар (header, товч, мэдэгдэл)", "CVD симулятор (Machado 2009)"],
    theory: "<p><b>sRGB → CIELAB:</b> гамма тайлах c ≤ 0.04045 ? c/12.92 : ((c+0.055)/1.055)<sup>2.4</sup>; XYZ = M·RGB (D65); L* = 116·f(Y/Yₙ) − 16, a* = 500·(f(X/Xₙ) − f(Y/Yₙ)), b* = 200·(f(Y/Yₙ) − f(Z/Zₙ)), f(t) = ∛t (t > 216/24389). LCh: C* = √(a*² + b*²), h = atan2(b*, a*). sRGB-ийн хүрээнээс гарсан өнгийг C*-г багасгаж буулгана (CSS Color 4-ийн хандлага).</p>" +
      "<p><b>HSL ба L*:</b> HSL-ийн гэрэлтэлт нь хүний мэдрэх гэрэлтэлттэй тэнцэхгүй (шар, цэнхэр ижил L = 50 % боловч L* ≈ 97 ба 32) — шатлалын алхам жигд бус гарна. L* тэгш алхам нь мэдрэхүйн хувьд жигд.</p>" +
      "<p><b>WCAG 2.x (ISO/IEC 40500):</b> харьцангуй гэрэлтэлт Y = 0.2126R + 0.7152G + 0.0722B (шугаман), тодрол (L₁ + 0.05)/(L₂ + 0.05). Энгийн текст AA ≥ 4.5, AAA ≥ 7; том текст (≥ 18 pt) ба UI бүрэлдэхүүн AA ≥ 3 (1.4.11).</p>" +
      "<p><b>Өнгөний хараа (CVD):</b> эрчүүдийн ~8 % дейтан/протан төрлийн. Machado (2009) матрицыг шугаман RGB-д хэрэглэнэ. Семантик өнгийг зөвхөн өнгөөр ялгах нь WCAG 1.4.1-ийг зөрчинө — гэрэлтэлт, дүрс, текстээр давхар илэрхийлнэ. Энд ялгарлыг CIELAB евклид зайгаар (≥ 15 — сургалтын босго) үнэлнэ.</p>",
    safety: "Өнгийг калибровк хийсэн дэлгэц дээр, саармаг саарал орчинд (D65, ISO 3664) үнэлнэ; удаан хугацаагаар ханасан өнгө ширтвэл нүдний дасал (after-image) үүсэх тул завсарлана; эцсийн шийдвэрийг жинхэнэ хэрэглэгчдийн (CVD-тэй хүмүүс оролцсон) туршилтаар баталгаажуулна.",
    steps: ["Үндсэн өнгө (hue, chroma)-ийг сонгож хоёр аргаар тоновын шат үүсгэнэ", "L* муруйгаар шатлалын жигд байдлыг харьцуулна", "Гармони схемийг сонгож гармони өнгийн ΔL*-ийг шалгана", "Тодролын матрицаар текст, товчийн шатыг сонгоно", "Протан, дейтан, тритан хараанд семантик өнгийг шалгана", "Палитрын дүгнэлт (оноо) гаргана"],
    params: [
      { k: "hue", n: "Үндсэн өнгө — LCh hue", u: "°", min: 0, max: 359, step: 1, v: 260 },
      { k: "chroma", n: "Хроматик C*", min: 10, max: 110, step: 1, v: 60 },
      { k: "meth", n: "Шатлал үүсгэх арга", opts: [["lab", "CIELAB L* тэгш алхам"], ["hsl", "HSL гэрэлтэлтийн алхам"]], v: "hsl" },
      { k: "scheme", n: "Гармони", opts: [["comp", "Нэмэлт (180°)"], ["split", "Хуваасан нэмэлт (±150°)"], ["triad", "Гурвал (120°)"], ["analog", "Хөрш (±30°)"]], v: "comp" },
      { k: "txt", n: "Үндсэн текстийн шат (0 = 50 … 9 = 900)", min: 0, max: 9, step: 1, v: 5 },
      { k: "bg", n: "Дэвсгэр", opts: [["light", "Гэгээлэг (цагаан)"], ["dark", "Харанхуй (900)"]], v: "light" },
      { k: "sem", n: "Семантик өнгө", opts: [["rg", "Ногоон–шар–улаан, ижил L*"], ["safe", "Цэнхэр–шар–улаан, ялгаатай L*"]], v: "rg" },
      { k: "cvd", n: "Өнгөний харааны симуляц", opts: [["none", "Хэвийн"], ["prot", "Протанопи"], ["deut", "Дейтеранопи"], ["trit", "Тританопи"]], v: "none" },
      { k: "cv", n: "График", opts: [["L", "L* шатлал"], ["cr", "Тодрол — шат"]], v: "L" },
    ],
    actions: [{ k: "gen", n: "Палитр гаргах (хүснэгт)", pri: true, icon: "zap" }, { k: "mat", n: "Тодролын шалгалт", icon: "check" }, { k: "cvd", n: "CVD шалгалт", icon: "eye" }, { k: "fix", n: "Текстийн шатыг автоматаар", icon: "search" }],
    chart: { x: "Шат (0 = 50 … 9 = 900)", y: "L* (CIELAB гэрэлтэлт)", type: "both", series: [{ n: "CIELAB L* тэгш алхам" }, { n: "HSL гэрэлтэлтийн тэгш алхам" }] },
    cols: ["Шат", "HEX", "L*", "C*", "h°", "Цагаан дээр", "Хар дээр", "Түвшин"],
    view: { pos: [0.2, 6.8, 12.8], target: [0, 1.6, -0.6] },
    reset() { all(); X.result(null); },
    onParam(k) {
      if (k === "cv") { setChart(); return; }
      all(); if (k === "meth") X.step(1); if (k === "scheme") X.step(2); if (k === "txt" || k === "bg") X.step(3); if (k === "cvd") X.step(4); if (k === "hue" || k === "chroma") X.step(0);
    },
    onAction(k) {
      if (k === "gen") { ramp.forEach((o, i) => X.row([SN[i], o.hex, +nf(o.lab[0], 1), +nf(Math.hypot(o.lab[1], o.lab[2]), 1), +nf((Math.atan2(o.lab[2], o.lab[1]) / RAD + 360) % 360, 0), +nf(contrast(o.c, WH.c), 2), +nf(contrast(o.c, BK.c), 2), lvl(Math.max(contrast(o.c, WH.c), contrast(o.c, BK.c)))]));
        acc.forEach((o, i) => X.row([`Гармони ${i + 1}`, o.hex, +nf(o.lab[0], 1), +nf(Math.hypot(o.lab[1], o.lab[2]), 1), +nf((Math.atan2(o.lab[2], o.lab[1]) / RAD + 360) % 360, 0), +nf(contrast(o.c, WH.c), 2), +nf(contrast(o.c, BK.c), 2), `ΔL* ${nf(o.lab[0] - ramp[5].lab[0], 1)}`]));
        X.step(0); X.step(1); X.step(2); X.note(`L* алхмын жигд бус байдал: CIELAB ${nf(uni(rampL) * 100, 0)} %, HSL ${nf(uni(rampH) * 100, 0)} %`); }
      else if (k === "mat") { let aa = 0, n = 0; const bgs = [WH, ramp[0], ramp[9], BK]; for (const o of ramp) for (const b of bgs) { n++; if (contrast(o.c, b.c) >= 4.5) aa++; }
        const tcr = contrast(ramp[ti()].c, bg.c); X.row(["Матриц", `${aa}/${n} AA`, "—", "—", "—", `текст ${nf(tcr, 2)}`, `товч ${nf(contrast(WH.c, ramp[5].c), 2)}`, lvl(tcr)]); X.step(3); verdict(); }
      else if (k === "cvd") { for (const t of ["none", "prot", "deut", "trit"]) { const d = semMin(t); X.row([CVN[t], "семантик", "—", "—", "—", `min Lab зай ${nf(d, 1)}`, "—", d >= 15 ? "ялгарна" : d >= 8 ? "сул" : "холилдоно"]); } X.step(4); X.step(5); verdict(); }
      else if (k === "fix") { // дэвсгэрт хамгийн ойр (гэгээлэгт — хамгийн цайвар, харанхуйд — хамгийн бараан) AA шат
        const ord = P.bg === "dark" ? [9, 8, 7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], best = ord.find((i) => contrast(ramp[i].c, bg.c) >= 4.5) ?? -1;
        if (best < 0) { X.note("Энэ шатлалд 4.5:1 хангах шат алга — chroma-г бууруул", true); return; } X.setParam("txt", best); all(); X.step(3); X.note(`Хамгийн цайвар (дэвсгэрээс хамгийн ойр) AA шат: ${SN[best]} — ${nf(contrast(ramp[best].c, bg.c), 2)}:1`); }
    },
    read() { const o = ramp[ti()]; return [["Текстийн шат", `${SN[ti()]} ${o ? o.hex : ""}`], ["Текст / дэвсгэр", nf(contrast(o.c, bg.c), 2), ": 1"], ["L* алхмын жигд бус байдал", nf(uni(ramp) * 100, 0), "%"], ["Гармони ΔL*", nf(acc[0].lab[0] - ramp[5].lab[0], 1)], ["Семантик min зай (дейтан)", nf(semMin("deut"), 1)]]; },
    busy: () => false,
    snap: () => ({}),
    load() {},
    dispose() { ptr.off(); disposeAll(own2); },
  };
  return I;
};

/* ======================= type — типографик: CPL, мөр хоорондын зай, x-өндөр, модульт тор, кернинг ======================= */
M.type = (X) => {
  const P = X.p, PT = 0.352778, own2 = [];
  const FAM = { serif: "Georgia, 'Times New Roman', serif", sans: "Arial, Helvetica, sans-serif", hum: "Verdana, Tahoma, sans-serif" };
  const FN = { serif: "Антиква (Georgia)", sans: "Гротеск (Arial)", hum: "Хүмүүнлэг гротеск (Verdana)" };
  const PAIRS = ["AV", "To", "LT", "Wa", "ТА", "Ту", "ГА", "Р."], PAGE = { A4: [210, 297], A5: [148, 210] };
  const BODY = "Типографик бол бичвэрийг уншигдахуйц, ойлгомжтой, зохицолтой байрлуулах ур ухаан юм. Үсгийн хэмжээ, мөрийн урт, мөр хоорондын зай гурав хоорондоо уялдана: мөр урт байх тусам нүд дараагийн мөрийн эхийг олоход бэрхшээлтэй болох тул зайг нэмнэ. Суурь шугамын тор нь зэргэлдээ баганын мөрүүдийг нэг түвшинд байлгаж, хуудасны хэмнэлийг тогтооно. Кернинг нь тодорхой үсгийн хосын хоорондын зайг засаж, үгийн доторх цагаан орон зайг тэгшитгэнэ. ";
  const WORDS = BODY.split(" ").filter(Boolean), isCyr = (s) => /[А-Яа-яӨөҮүЁё]/.test(s);
  const kern = {}; for (const p of PAIRS) kern[p] = 0;
  let met = null, lay = null, mb = 0; const prof = {}, kerr = {};
  const GS = 200, GB = 228, GO = 30, [gcv, gc] = canvas(300, 260);

  /* ---- 3D: налуу уншлагын тавиур дээрх хуудас (×2 диорама), кернингийн дэлгэц, номын овоо ---- */
  const lect = new T.Group(); lect.position.set(-2.6, 1.95, 0.2); lect.rotation.x = 0.55; X.g.add(lect);
  const board = X.rbox(4.8, 0.1, 6.6, 0.05, "#7c5a3a", { r: 0.6 }); board.position.y = -0.1; lect.add(board);
  const lip = X.box(4.8, 0.22, 0.12, "#5b4128", { r: 0.6 }); lip.position.set(0, -0.08, 3.3); lect.add(lip);
  const [pcv, pc] = canvas(768, 1086), ptex = ctex(pcv), pmat = new T.MeshStandardMaterial({ map: ptex, roughness: 0.85 }); own2.push(ptex, pmat);
  const page = flat(X, 1, 1, pmat, 0, 0.012, 0, 0, lect); X.tag(page, "Хуудас — ×2 диорама (A4 = 4.2 × 5.94 дм)");
  X.add(X.box(0.3, 1.95, 0.3, "#3f3f46", { m: 0.4 }), -2.6, 0, 0.2); X.add(X.rbox(2.6, 0.08, 2.2, 0.04, "#27272a"), -2.6, 0, 0.2);
  [["#1e3a8a", 0], ["#b45309", 0.16], ["#065f46", 0.32]].forEach(([cl, y], i) => X.add(X.rbox(2.2 - i * 0.2, 0.16, 3.0 - i * 0.2, 0.03, cl, { r: 0.7 }), -6.3, y, -1.2, 0.2 * i));
  const mon = monitor(X, 3.8, 2.4, 3.4, -1.0, -0.35);

  /* ---- үсгийн хэвийн хэмжүүр (канвасаар хэмжинэ) ---- */
  function metrics() {
    const fam = FAM[P.font] || FAM.serif; gc.font = `100px ${fam}`;
    const mx = gc.measureText("x"), mH = gc.measureText("H"), smp = BODY.slice(0, 300);
    met = { fam, xr: clamp((mx.actualBoundingBoxAscent || 50) / 100, 0.3, 0.8), cr: clamp((mH.actualBoundingBoxAscent || 70) / 100, 0.5, 0.95), aw: clamp(gc.measureText(smp).width / smp.length / 100, 0.3, 0.8) };
  }
  // глифийн зүүн/баруун ирмэгийн профиль (том үсгийн өндрийн бүсэд, мөр бүрт)
  function glyph(ch) {
    const key = P.font + "|" + ch; if (prof[key]) return prof[key];
    gc.clearRect(0, 0, 300, 260); gc.font = `${GS}px ${met.fam}`; gc.textBaseline = "alphabetic"; gc.textAlign = "left"; gc.fillStyle = "#000"; gc.fillText(ch, GO, GB);
    const cap = Math.round(met.cr * GS), rows = cap + 1, d = gc.getImageData(0, GB - cap, 300, rows).data, Lp = new Float32Array(rows).fill(NaN), Rp = new Float32Array(rows).fill(NaN);
    for (let y = 0; y < rows; y++) { for (let x = 0; x < 300; x++) if (d[(y * 300 + x) * 4 + 3] > 100) { Lp[y] = x - GO; break; } for (let x = 299; x >= 0; x--) if (d[(y * 300 + x) * 4 + 3] > 100) { Rp[y] = x - GO; break; } }
    return (prof[key] = { adv: gc.measureText(ch).width, L: Lp, R: Rp, rows });
  }
  // оптик зай: хосын хоорондох цагаан зайн мөр бүрийн өргөн, хамгийн ойр цэгээс D гүнд тайрч дундажлана
  function pairArea(a, b, k) {
    const A = glyph(a), B = glyph(b), n = Math.min(A.rows, B.rows), off = A.adv + k * GS / 1000, D = 0.25 * met.cr * GS; let gmin = Infinity; const gp = new Float32Array(n);
    for (let y = 0; y < n; y++) { const r = A.R[y], l = B.L[y], g = Number.isNaN(r) || Number.isNaN(l) ? NaN : off + l - r; gp[y] = g; if (g < gmin) gmin = g; }
    if (!Number.isFinite(gmin)) return NaN; let s = 0; for (let y = 0; y < n; y++) s += Number.isNaN(gp[y]) ? gmin + D : Math.min(gp[y], gmin + D); return s / n;
  }
  const refArea = (p) => { const h = isCyr(p) ? "Н" : "H"; return pairArea(h, h, 0); };
  function kernErr() { for (const p of PAIRS) { const r = refArea(p), a = pairArea(p[0], p[1], kern[p]); kerr[p] = Number.isFinite(r) && Number.isFinite(a) && r > 0 ? (a - r) / r : NaN; } }
  function calc(sz, ld) {
    const [pw, ph] = PAGE[P.page] || PAGE.A4, mi = pw * 0.095, mo = pw * 0.12, mt = ph * 0.075, mbb = clamp(ph * 0.1 + mb, ph * 0.04, ph * 0.3);
    const TW = pw - mi - mo, TH = ph - mt - mbb, c = clamp(+P.cols | 0, 1, 3), g = +P.gut, cw = (TW - (c - 1) * g) / c, smm = sz * PT, lmm = ld * PT;
    const cpl = cw / (met.aw * smm), n = Math.floor(TH / lmm + 1e-6), mis = TH - n * lmm, R = clamp(+P.rows | 0, 2, 8), lpm = (n - (R - 1)) / R;
    const xh = met.xr * smm, ang = Math.atan(xh / (+P.dist * 10)) * AMIN, LR = ld / sz, LRr = 1.2 + 0.25 * clamp((cpl - 45) / 30, 0, 1);
    const sC = cpl >= 45 && cpl <= 75 ? 1 : cpl < 45 ? Math.max(0, 1 - (45 - cpl) / 25) : Math.max(0, 1 - (cpl - 75) / 40), sL = Math.max(0, 1 - Math.abs(LR - LRr) / 0.25), sX = clamp((ang - 6) / 6, 0, 1);
    return { pw, ph, mi, mo, mt, mb: mbb, TW, TH, c, g, cw, smm, lmm, cpl, n, mis, R, lpm, lpmOk: lpm >= 1 && Math.abs(lpm - Math.round(lpm)) < 0.02, xh, ang, LR, LRr, sC, sL, sX, idx: 100 * (0.35 * sC + 0.3 * sL + 0.35 * sX), gutOk: Math.abs(g - lmm) < 0.3 };
  }
  function drawPage() {
    const L2 = lay, c = pc, k = 768 / L2.pw, H = 1086; c.fillStyle = "#fbfaf6"; c.fillRect(0, 0, 768, H);
    for (let i = 0; i < L2.c; i++) { c.fillStyle = "rgba(244,63,94,0.06)"; c.fillRect((L2.mi + i * (L2.cw + L2.g)) * k, L2.mt * k, L2.cw * k, L2.TH * k); }
    if (P.grid) { const lpm = Math.max(1, Math.floor(L2.lpm)); c.fillStyle = "rgba(56,189,248,0.10)";
      for (let r = 0; r < L2.R; r++) { const y0 = L2.mt + r * (lpm + 1) * L2.lmm; if (y0 + lpm * L2.lmm > L2.mt + L2.TH + 0.01) break; c.fillRect(L2.mi * k, y0 * k, L2.TW * k, lpm * L2.lmm * k); }
      c.strokeStyle = "rgba(14,165,233,0.45)"; c.lineWidth = 1; c.beginPath(); for (let j = 1; j <= L2.n; j++) { const y = (L2.mt + j * L2.lmm) * k; c.moveTo(L2.mi * k, y); c.lineTo((L2.mi + L2.TW) * k, y); } c.stroke();
      c.strokeStyle = "rgba(244,63,94,0.5)"; c.strokeRect(L2.mi * k, L2.mt * k, L2.TW * k, L2.TH * k); }
    const fpx = L2.smm * k, head = "ГАЗАР ТАЛ · Тусгал · AVATAR · LTWa"; let hpx = fpx * 2.6; c.fillStyle = "#111"; c.textBaseline = "alphabetic"; c.textAlign = "left";
    c.font = `700 ${hpx}px ${met.fam}`; let w = 0; for (let j = 0; j < head.length; j++) w += c.measureText(head[j]).width + (kern[head.slice(j, j + 2)] || 0) * hpx / 1000;
    if (w > L2.TW * k) { hpx *= L2.TW * k / w; c.font = `700 ${hpx}px ${met.fam}`; }
    const hl = Math.max(1, Math.ceil(hpx * 1.05 / (L2.lmm * k))); let x = L2.mi * k;
    for (let j = 0; j < head.length; j++) { c.fillText(head[j], x, (L2.mt + hl * L2.lmm) * k); x += c.measureText(head[j]).width + (kern[head.slice(j, j + 2)] || 0) * hpx / 1000; }
    c.font = `${fpx}px ${met.fam}`; c.fillStyle = "#1f2937"; let wi = 0, lines = 0;
    for (let col = 0; col < L2.c; col++) { const x0 = (L2.mi + col * (L2.cw + L2.g)) * k, wpx = L2.cw * k;
      for (let j = col === 0 ? hl + 2 : 1; j <= L2.n && lines < 400; j++, lines++) { let line = "";
        for (let guard = 0; guard < 60; guard++) { const t = line ? line + " " + WORDS[wi % WORDS.length] : WORDS[wi % WORDS.length]; if (line && c.measureText(t).width > wpx) break; line = t; wi++; }
        c.fillText(line, x0, (L2.mt + j * L2.lmm) * k); } }
    c.font = `${Math.max(9, fpx * 0.8)}px ${met.fam}`; c.fillStyle = "#64748b"; c.fillText(`${+P.size}/${+P.lead} pt · ${L2.c} багана · ${P.page}`, L2.mi * k, (L2.ph - L2.mb * 0.45) * k);
    ptex.needsUpdate = true;
  }
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H, L2 = lay; c.fillStyle = "#f1f5f9"; c.fillRect(0, 0, W, H);
    txt(c, `Кернингийн хос — ${FN[P.font] || ""}`, 20, 22, { f: F(20, 800), mw: W - 40 });
    PAIRS.forEach((p, i) => { const col = i % 2, row = i >> 1, x = 16 + col * 500, y = 44 + row * 106, sel = p === P.pair;
      c.fillStyle = sel ? "#dbeafe" : "#fff"; rr(c, x, y, 488, 98, 10); c.fill(); c.strokeStyle = sel ? "#2563eb" : "#cbd5e1"; c.lineWidth = sel ? 3 : 1.5; c.stroke();
      const ref = isCyr(p) ? "НН" : "HH", s = ref + p + ref; c.font = `54px ${met.fam}`; c.fillStyle = "#0f172a"; c.textBaseline = "alphabetic"; c.textAlign = "left";
      let xx = x + 14; for (let j = 0; j < s.length; j++) { c.fillText(s[j], xx, y + 70); xx += c.measureText(s[j]).width + (j === 2 ? kern[p] * 54 / 1000 : 0); }
      const e = kerr[p]; txt(c, `k = ${kern[p] > 0 ? "+" : ""}${kern[p]}`, x + 340, y + 32, { f: F(19, 800), c: "#334155", mw: 140 });
      txt(c, Number.isFinite(e) ? `${e >= 0 ? "+" : ""}${nf(e * 100, 1)} %` : "—", x + 340, y + 68, { f: F(22, 800), c: Number.isFinite(e) && Math.abs(e) < 0.05 ? "#16a34a" : "#dc2626", mw: 140 }); });
    const ok = (b) => b ? "#15803d" : "#b91c1c", y0 = 44 + 4 * 106 + 18, rows = [[`CPL (мөрийн тэмдэгт)`, nf(L2.cpl, 0), ok(L2.sC >= 1)], ["Мөр хоорондын харьцаа", `${nf(L2.LR, 2)} (зөвлөмж ${nf(L2.LRr, 2)})`, ok(L2.sL > 0.7)],
      ["x-өндөр / харах өнцөг", `${nf(L2.xh, 2)} мм / ${nf(L2.ang, 1)}′`, ok(L2.sX >= 1)], ["Тор: мөр / үлдэгдэл", `${L2.n} / ${nf(L2.mis, 2)} мм`, ok(L2.mis < 0.2)], ["Модуль: мөр/модуль", nf(L2.lpm, 2), ok(L2.lpmOk)], ["Уншигдах индекс", nf(L2.idx, 0), ok(L2.idx >= 80)]];
    c.fillStyle = "#0f172a"; rr(c, 16, y0 - 12, W - 32, H - y0 + 4, 10); c.fill();
    rows.forEach(([k2, v, cl], i) => { const x = 30 + (i % 3) * 330, y = y0 + 16 + (i / 3 | 0) * 34; txt(c, k2, x, y, { f: F(16, 600), c: "#94a3b8", mw: 180 }); txt(c, v, x + 318, y, { f: F(17, 800), c: cl === "#15803d" ? "#4ade80" : "#f87171", a: "right", mw: 140 }); });
    mon.refresh();
  }
  function setChart() {
    if (P.cv === "read") { X.bars(null); const LR = +P.lead / +P.size, pts = []; for (let s = 6; s <= 16.01; s += 0.5) pts.push([s, +calc(s, s * LR).idx.toFixed(1)]);
      X.chartCfg({ x: "Үсгийн хэмжээ, pt (мөр хоорондын харьцаа тогтмол)", y: "Уншигдах индекс", type: "line", series: [{ n: `Индекс (${nf(LR, 2)}×)`, c: "#2563eb" }], xr: [6, 16], yr: [0, 100], logy: false, lines: [{ x: +P.size, n: "одоогийн", c: "#dc2626" }, { y: 80, n: "80", c: "#16a34a" }] }); X.plotSet(0, pts); return; }
    X.chartCfg({ x: "Үсгийн хос", y: "Оптик зайн хазайлт, %", type: "line", series: [{ n: "Хазайлт" }], xr: null, yr: null, logy: false, lines: [] });
    X.bars(PAIRS.map((p) => [p, +nf(fin(kerr[p]) * 100, 1), Math.abs(fin(kerr[p])) < 0.05 ? "#16a34a" : "#dc2626"]));
  }
  function all(fontChanged) { if (fontChanged || !met) metrics(); lay = calc(+P.size, +P.lead); const [pw, ph] = PAGE[P.page] || PAGE.A4; page.scale.set(pw * 0.02, ph * 0.02, 1); kernErr(); drawPage(); drawMon(); setChart(); }
  const kRms = () => Math.sqrt(PAIRS.reduce((a, p) => a + fin(kerr[p]) ** 2, 0) / PAIRS.length);
  function verdict() {
    const L2 = lay, ok = [L2.sC >= 1, L2.sL > 0.7, L2.sX >= 1, L2.mis < 0.2 && L2.lpmOk, kRms() < 0.05], n = ok.filter(Boolean).length, m = (b) => b ? "✓" : "✗";
    X.result(`<b>Оноо ${n}/5, уншигдах индекс ${nf(L2.idx, 0)}.</b> Мөрийн урт ${nf(L2.cpl, 0)} тэмдэгт ${m(ok[0])} (45–75); мөр хоорондын харьцаа ${nf(L2.LR, 2)}, зөвлөмж ${nf(L2.LRr, 2)} ${m(ok[1])}; x-өндөр ${nf(L2.xh, 2)} мм → ${+P.dist} см-ээс ${nf(L2.ang, 1)}′ ${m(ok[2])} (≥ 12′ ≈ 0.2°); суурь шугамын тор: ${L2.n} мөр, үлдэгдэл ${nf(L2.mis, 2)} мм, модульд ${nf(L2.lpm, 2)} мөр ${m(ok[3])}; кернингийн RMS ${nf(kRms() * 100, 1)} % ${m(ok[4])}.`);
  }

  const I = {
    title: "Типографик: мөрийн урт, мөр хоорондын зай, x-өндөр, модульт тор ба кернинг",
    goal: "Хуудасны формат, багана, үсгийн хэв, хэмжээ ба мөр хоорондын зайгаар <b>мөрийн тэмдэгт (CPL)</b>, <b>мөр хоорондын харьцаа</b>, <b>x-өндрийн харах өнцөг</b>-ийг тооцож уншигдах байдлыг үнэлэх; текстийн талбайг <b>суурь шугамын тор</b> ба модульд тааруулах; глифийн ирмэгийн профилиар хосын <b>оптик зай</b>-г хэмжиж <b>кернинг</b>-ийг тохируулах.",
    kit: ["Хуудас эвлүүлэх программ (суурь шугамын тор, багана)", "3 үсгийн хэв: антиква, гротеск, хүмүүнлэг гротеск", "Хэвлэмэл хуудас, уншлагын тавиур", "Типометр (pt/мм)", "Кернингийн хосын туршилтын мөр (HHAVHH)"],
    theory: "<p><b>Нэгж:</b> 1 pt = 1/72 инч = 0.3528 мм. <b>CPL</b> = баганын өргөн / (дундаж тэмдэгтийн өргөн, em × хэмжээ); номын бичвэрт 45–75, оновчтой ≈ 66 (Bringhurst). Тэмдэгтийн дундаж өргөнийг сонгосон үсгийн хэвийн бодит бичвэрээр хэмжинэ.</p>" +
      "<p><b>Мөр хоорондын зай:</b> ихэвчлэн хэмжээний 1.2–1.45 дахин; мөр урт байх тусам нэмнэ — энд зөвлөмж 1.2 + 0.25·(CPL − 45)/30 (сургалтын). <b>x-өндөр</b> — жижиг үсгийн өндөр; харах өнцөг θ = atan(x/d). Унших хурд θ ≈ 0.2° (12′)-ээс дээш тогтворжино — критик хэмжээ (Legge нар, 1985).</p>" +
      "<p><b>Модульт тор:</b> суурь шугамын алхам = мөр хоорондын зай; текстийн талбайн өндөр нь алхмын бүхэл үржвэр байх ба R модуль, модулийн хооронд 1 мөр завсар: модульд (n − (R − 1))/R мөр бүхэл тоо байна. Баганын завсрыг мөр хоорондын зайтай тэнцүүлэх нь түгээмэл (Müller-Brockmann).</p>" +
      "<p><b>Кернинг:</b> хосын хоорондох цагаан талбай нь шулуун-шулуун (HH/НН) хосынхтой тэнцүү байвал нүдэнд жигд. Энд глифийг канвас дээр 200 px-ээр зурж том үсгийн өндрийн бүсэд мөр бүрийн зайг хэмжиж, хамгийн ойр цэгээс 0.25·cap гүнд тайрч дундажлана (HT Letterspacer-ийн санаа); кернингийн нэгж — em-ийн 1/1000.</p>",
    safety: "Уншлагын туршилтыг тохиромжтой гэрэлтүүлэгтэй (≥ 500 лк, ISO 8995-1) орчинд хийнэ; дэлгэцийн урьдчилсан харагдацаар биш, бодит хэмжээгээр хэвлэж шалгана; удаан хугацаагаар жижиг текст уншихад нүдний ядаргаанаас сэргийлж завсарлана.",
    steps: ["Формат, багана, завсрыг сонгож хуудас эвлүүлнэ", "Үсгийн хэв, хэмжээгээр CPL ба x-өндрийн өнцгийг шалгана", "Мөр хоорондын зайг CPL-д тааруулна", "Суурь шугамын тор, модулийг тааруулна", "Хосын оптик зайг хэмжиж кернинг тохируулна", "Уншигдах индекс, оноогоор дүгнэнэ"],
    params: [
      { k: "font", n: "Үсгийн хэв", opts: [["serif", "Антиква (Georgia)"], ["sans", "Гротеск (Arial)"], ["hum", "Хүмүүнлэг гротеск (Verdana)"]], v: "serif" },
      { k: "size", n: "Үсгийн хэмжээ", u: "pt", min: 6, max: 16, step: 0.5, v: 9 },
      { k: "lead", n: "Мөр хоорондын зай", u: "pt", min: 7, max: 24, step: 0.5, v: 10 },
      { k: "page", n: "Хуудасны формат", opts: [["A4", "A4 (210 × 297 мм)"], ["A5", "A5 (148 × 210 мм)"]], v: "A4" },
      { k: "cols", n: "Баганын тоо", min: 1, max: 3, step: 1, v: 1 },
      { k: "gut", n: "Баганын завсар", u: "мм", min: 2, max: 12, step: 0.5, v: 5 },
      { k: "rows", n: "Модулийн мөр (босоо)", min: 2, max: 8, step: 1, v: 6 },
      { k: "dist", n: "Унших зай", u: "см", min: 25, max: 80, step: 1, v: 40 },
      { k: "pair", n: "Кернингийн хос", opts: PAIRS.map((p) => [p, p]), v: "AV" },
      { k: "kern", n: "Кернинг (em/1000)", min: -200, max: 100, step: 5, v: 0 },
      { k: "grid", n: "Суурь шугамын тор харуулах", bool: true, v: true },
      { k: "cv", n: "График", opts: [["kern", "Кернингийн хазайлт"], ["read", "Уншигдах индекс — хэмжээ"]], v: "kern" },
    ],
    actions: [{ k: "set", n: "Хуудас эвлүүлэх (шалгах)", pri: true, icon: "check" }, { k: "kmeas", n: "Кернинг хэмжих", icon: "search" }, { k: "kauto", n: "Автомат кернинг", icon: "zap" }, { k: "grid", n: "Торыг тааруулах", icon: "shuffle" }],
    chart: { x: "Үсгийн хос", y: "Оптик зайн хазайлт, %", type: "line", series: [{ n: "Хазайлт" }] },
    cols: ["Алхам", "Тохиргоо", "CPL / кернинг", "Мөр харьцаа / талбай", "x-өндөр, ′ / хазайлт, %", "Тор, мм", "Үнэлгээ"],
    view: { pos: [0.4, 7.0, 12.8], target: [0, 1.6, -0.2] },
    reset() { for (const p of PAIRS) kern[p] = 0; mb = 0; X.setParam("kern", 0); all(true); X.result(null); },
    onParam(k, v) {
      if (k === "cv") { setChart(); return; }
      if (k === "pair") { X.setParam("kern", kern[P.pair] ?? 0); drawMon(); setChart(); return; }
      if (k === "kern") { if (Object.hasOwn(kern, P.pair)) kern[P.pair] = nv(P.kern, -200, 100, 0); kernErr(); drawPage(); drawMon(); setChart(); X.step(4); return; }
      if (k === "page") mb = 0;
      all(k === "font"); if (k === "cols" || k === "gut" || k === "page") X.step(0); if (k === "size" || k === "font" || k === "dist") X.step(1); if (k === "lead") X.step(2); if (k === "rows") X.step(3);
    },
    onAction(k) {
      const L2 = lay;
      if (k === "set") { X.row(["Эвлүүлэг", `${FN[P.font]}, ${+P.size}/${+P.lead} pt, ${L2.c} багана`, +nf(L2.cpl, 0), +nf(L2.LR, 2), +nf(L2.ang, 1), +nf(L2.mis, 2), +nf(L2.idx, 0)]); X.step(0); X.step(1); verdict(); }
      else if (k === "kmeas") { for (const p of PAIRS) { const a = pairArea(p[0], p[1], kern[p]); X.row(["Кернинг", p, kern[p], +nf(fin(a) / GS * 1000, 0), +nf(fin(kerr[p]) * 100, 1), "—", Math.abs(fin(kerr[p])) < 0.05 ? "жигд" : fin(kerr[p]) > 0 ? "сийрэг" : "шахуу"]); } X.step(4); }
      else if (k === "kauto") { for (const p of PAIRS) { const r = refArea(p), a = pairArea(p[0], p[1], kern[p]); if (!Number.isFinite(r) || !Number.isFinite(a)) continue; kern[p] = clamp(Math.round((kern[p] + (r - a) * 1000 / GS) / 5) * 5, -200, 100); }
        X.setParam("kern", kern[P.pair]); kernErr(); drawPage(); drawMon(); setChart(); X.row(["Авто кернинг", PAIRS.map((p) => `${p} ${kern[p]}`).join(", "), "—", "—", +nf(kRms() * 100, 1), "—", "RMS"]); X.step(4); X.note(`Хос бүрийн оптик зайг ${isCyr("Н") ? "НН/HH" : "HH"} лавлагаатай тэнцүүлэв — RMS ${nf(kRms() * 100, 1)} %`); }
      else if (k === "grid") { const before = L2.mis; mb += L2.mis; all(false); X.row(["Тор тааруулах", `доод захын зай +${nf(before, 2)} мм`, "—", "—", "—", +nf(lay.mis, 2), `${lay.n} мөр`]); X.step(3);
        X.note(lay.lpmOk ? "Текстийн талбай суурь шугамын алхмын бүхэл үржвэр боллоо" : `Талбай таарсан; модульд ${nf(lay.lpm, 2)} мөр — модулийн тоог өөрчилж бүхэл болго`); }
    },
    read() { const L2 = lay; return [["Баганын өргөн", nf(L2.cw, 1), "мм"], ["CPL", nf(L2.cpl, 0)], ["Мөр хоорондын харьцаа", nf(L2.LR, 2)], ["x-өндөр", `${nf(L2.xh, 2)} мм / ${nf(L2.ang, 1)}′`], ["Суурь шугам", `${L2.n} мөр, үлдэгдэл ${nf(L2.mis, 2)} мм`], ["Уншигдах индекс", nf(L2.idx, 0)]]; },
    busy: () => false,
    snap: () => ({ kern: { ...kern }, mb: +mb.toFixed(3) }),
    load(s) {
      if (!s) return; let ch = false;
      if (s.kern && typeof s.kern === "object") for (const p of PAIRS) if (Object.hasOwn(s.kern, p)) { const v = nv(s.kern[p], -200, 100, kern[p]); if (v !== kern[p]) { kern[p] = v; ch = true; } }
      const m2 = nv(s.mb, -60, 60, mb); if (Math.abs(m2 - mb) > 1e-6) { mb = m2; ch = true; }
      if (ch) { lay = calc(+P.size, +P.lead); kernErr(); drawPage(); drawMon(); setChart(); }
    },
    dispose() { disposeAll(own2); },
  };
  return I;
};

/* ======================= logo — лого ба брэнд: хэрэглээ, харах өнцөг, адаптив хувилбар, хамгаалах талбар ======================= */
M.logo = (X) => {
  const P = X.p, own2 = [], BR = "#0f4c81", WF = { light: 0.7, reg: 1, bold: 1.35 }, VK = ["full", "comp", "mark"];
  // d — хамгийн нарийн хэсэг (лого өндрийн хувь, энгийн жин): бүтэн — уриан үсгийн зураас, товч — нэрийн зураас, тэмдэг — цагираг/завсар
  const VER = { full: { n: "Бүтэн (тэмдэг + нэр + уриа)", d: 0.017, cap: 0.36, w: 3.9 }, comp: { n: "Товч (тэмдэг + нэр)", d: 0.065, cap: 0.5, w: 3.3 }, mark: { n: "Зөвхөн тэмдэг", d: 0.09, cap: 0, w: 1.0 } };
  const APPS = [
    { k: "card", n: "Нэрийн хуудас 85×55 мм", s: "Нэрийн хуудас", u: "мм", h: 10, d: 0.4, mw: 75, cl: 5, bg: "#ffffff", ppu: 6.02 },
    { k: "letter", n: "Албан бланк A4", s: "Бланк", u: "мм", h: 16, d: 0.45, mw: 90, cl: 12, bg: "#ffffff", ppu: 1.724 },
    { k: "fav", n: "Favicon 16 px (96 ppi)", s: "Favicon", u: "px", h: 16, ppi: 96, d: 0.6, mw: 16, cl: 0, bg: "#dee1e6", ppu: 1.6 },
    { k: "app", n: "Апп-ын дүрс 180 px (460 ppi)", s: "Апп дүрс", u: "px", h: 120, ppi: 460, d: 0.3, mw: 180, cl: 30, bg: "#0f4c81", ppu: 0.3 },
    { k: "web", n: "Вэбийн толгой 40 px (110 ppi)", s: "Вэб", u: "px", h: 40, ppi: 110, d: 0.6, mw: 320, cl: 12, bg: "#ffffff", ppu: 0.6 },
    { k: "van", n: "Тээврийн хэрэгсэл (15 м)", s: "Машин", u: "мм", h: 400, d: 15, mw: 2200, cl: 150, bg: "#f8fafc", ppu: 0.142 },
    { k: "sign", n: "Дэлгүүрийн хаяг (25 м)", s: "Хаяг", u: "мм", h: 600, d: 25, mw: 3600, cl: 120, bg: "#262626", ppu: 0.142 },
    { k: "bb", n: "Билборд 6×3 м (120 м)", s: "Билборд", u: "мм", h: 1200, d: 120, mw: 5600, cl: 300, bg: "#5b7f4c", ppu: 0.0853 },
  ], AM = new Map(APPS.map((a) => [a.k, a]));
  const scl = {}; for (const a of APPS) scl[a.k] = 100; let view = "eye";
  const app = () => AM.get(P.app) || APPS[0];

  /* ---- лого зурах (тэмдэг: цагираг + хоёр оргил + нар; нэр «ОРГИЛ»; уриа) ---- */
  function drawLogo(c, x, y, H, ver, wf, fg, bgc) {
    const sw = 0.09 * wf * H; c.save(); c.strokeStyle = fg; c.fillStyle = fg; c.lineWidth = sw; c.beginPath(); c.arc(x + H / 2, y + H / 2, Math.max(0.1, H / 2 - sw / 2), 0, TAU); c.stroke();
    c.beginPath(); c.arc(x + H / 2, y + H / 2, Math.max(0.1, H / 2 - sw), 0, TAU); c.clip();
    c.beginPath(); c.moveTo(x + 0.06 * H, y + 0.9 * H); c.lineTo(x + 0.4 * H, y + 0.34 * H); c.lineTo(x + 0.74 * H, y + 0.9 * H); c.fill();
    c.beginPath(); c.moveTo(x + 0.44 * H, y + 0.9 * H); c.lineTo(x + 0.68 * H, y + 0.5 * H); c.lineTo(x + 0.98 * H, y + 0.9 * H); c.fill();
    c.strokeStyle = bgc; c.lineWidth = sw; c.beginPath(); c.moveTo(x + 0.44 * H, y + 0.9 * H); c.lineTo(x + 0.68 * H, y + 0.5 * H); c.stroke();
    c.fillStyle = fg; c.beginPath(); c.arc(x + 0.72 * H, y + 0.26 * H, 0.085 * H, 0, TAU); c.fill(); c.restore();
    if (ver === "mark") return;
    const cap = VER[ver].cap * H, wt = wf < 0.9 ? 300 : wf > 1.2 ? 800 : 600; c.fillStyle = fg; c.textBaseline = "alphabetic"; c.textAlign = "left";
    c.font = `${wt} ${cap / 0.72}px Manrope, system-ui, sans-serif`; c.fillText("ОРГИЛ", x + 1.2 * H, ver === "full" ? y + 0.6 * H : y + 0.5 * H + cap / 2);
    if (ver === "full") { c.font = `${wt} ${0.12 * H / 0.72}px Manrope, system-ui, sans-serif`; c.fillText("ДИЗАЙН СТУДИ", x + 1.22 * H, y + 0.9 * H); }
  }
  { const [, mc] = canvas(8, 8); for (const v of ["full", "comp"]) { mc.font = `600 ${VER[v].cap * 100 / 0.72}px Manrope, system-ui, sans-serif`; let w = mc.measureText("ОРГИЛ").width; if (v === "full") { mc.font = `600 ${12 / 0.72}px Manrope, system-ui, sans-serif`; w = Math.max(w, mc.measureText("ДИЗАЙН СТУДИ").width + 2); } VER[v].w = (120 + w) / 100; } }
  const fgOf = (a) => { const bg = hexRgb(a.bg); if (P.color === "white") return "#ffffff"; if (P.color === "black") return "#111111"; if (P.color === "brand" || contrast(hexRgb(BR), bg) >= 3) return BR; return contrast([255, 255, 255], bg) >= contrast([17, 17, 17], bg) ? "#ffffff" : "#111111"; };
  function ev(a, ver) {
    const V = VER[ver], wf = WF[P.wt] || 1, hU = a.h * scl[a.k] / 100, hmm = a.u === "px" ? hU * 25.4 / a.ppi : hU, dmm = V.d * wf * hmm, dpx = a.u === "px" ? V.d * wf * hU : null;
    const ang = Math.atan(dmm / (a.d * 1000)) * AMIN, capAng = V.cap ? Math.atan(V.cap * hmm / (a.d * 1000)) * AMIN : null, wU = V.w * hU, clNeed = +P.cs * hU, fg = fgOf(a), cr = contrast(hexRgb(fg), hexRgb(a.bg));
    const r = { a, ver, hU, hmm, dmm, dpx, ang, capAng, wU, fits: wU <= a.mw + 1e-9, clNeed, clOk: a.cl === 0 || a.cl >= clNeed - 1e-9, fg, cr, crOk: cr >= 3, detOk: a.u === "px" ? dpx >= 1 : dmm >= 0.1, angOk: ang >= 1, capOk: capAng == null || capAng >= 5 };
    r.ok = r.fits && r.clOk && r.crOk && r.detOk && r.angOk && r.capOk; return r;
  }
  function best(a) { if (P.ver !== "auto") return ev(a, VER[P.ver] ? P.ver : "full"); for (const v of VK) { const e = ev(a, v); if (e.ok) return e; } return ev(a, "mark"); }
  const size = (e) => e.a.u === "px" ? `${nf(e.hU, 0)} px (${nf(e.hmm, 1)} мм)` : e.hU >= 1000 ? `${nf(e.hU / 1000, 2)} м` : `${nf(e.hU, 1)} мм`;
  const fail = (e) => [!e.fits && "багтахгүй", !e.detOk && (e.a.u === "px" ? "нарийн хэсэг < 1 px" : "нарийн хэсэг < 0.1 мм"), !e.angOk && "өнцөг < 1′", !e.capOk && "нэр < 5′", !e.clOk && "хамгаалах талбар", !e.crOk && "тодрол < 3:1"].filter(Boolean);

  /* ---- 3D: нэрийн хуудас, бланк, утас, машин, дэлгүүрийн нүүр, билборд, гарын авлагын дэлгэц ---- */
  const surf = {};
  const mkSurf = (k, w, h, pw, ph) => { const [cv, c] = canvas(pw, ph), tex = ctex(cv), m = basic(tex); own2.push(tex, m); surf[k] = { cv, c, tex, w: pw, h: ph }; return m; };
  const pick = (k) => () => { if (P.app !== k) { X.setParam("app", k); I.onParam("app"); } };
  X.add(X.box(0.85, 0.012, 0.55, "#ffffff", { r: 0.7 }), -1.5, 0, 2.3); X.tag(flat(X, 0.85, 0.55, mkSurf("card", 0.85, 0.55, 512, 331), -1.5, 0.014, 2.3), "Нэрийн хуудас 85 × 55 мм", pick("card"));
  X.tag(flat(X, 2.1, 2.97, mkSurf("letter", 2.1, 2.97, 362, 512), -3.8, 0.008, 1.6, 0.18), "Албан бланк A4", pick("letter"));
  X.add(X.rbox(0.78, 0.07, 1.58, 0.05, "#111827", { r: 0.3 }), 1.3, 0, 2.3); const phoneS = flat(X, 0.7, 1.44, mkSurf("phone", 0.7, 1.44, 256, 528), 1.3, 0.075, 2.3);
  X.tag(phoneS, "Утас: апп дүрс, favicon, вэбийн толгой", () => { if (!["fav", "app", "web"].includes(P.app)) { X.setParam("app", "app"); I.onParam("app"); } });
  const van = new T.Group(); X.add(van, 0.2, 0, -1.5);
  const vb = X.rbox(3.6, 1.55, 1.6, 0.12, "#f8fafc", { r: 0.4 }); vb.position.set(-0.5, 0.32, 0); van.add(vb);
  const cab = X.rbox(1.0, 1.15, 1.6, 0.15, "#f8fafc", { r: 0.4 }); cab.position.set(1.8, 0.32, 0); van.add(cab);
  const ws = X.box(0.05, 0.5, 1.4, "#0f172a", { r: 0.1, m: 0.4 }); ws.position.set(2.31, 0.85, 0); van.add(ws);
  for (const [wx, wz] of [[-1.5, 0.78], [-1.5, -0.78], [1.6, 0.78], [1.6, -0.78]]) { const wh = X.cyl(0.3, 0.3, 0.22, "#111827", { r: 0.8 }); wh.rotation.x = Math.PI / 2; wh.position.set(wx, 0.3, wz - 0.11); van.add(wh); }
  const vl = new T.Mesh(new T.PlaneGeometry(3.4, 1.13), mkSurf("van", 3.4, 1.13, 512, 171)); vl.position.set(-0.5, 1.1, 0.81); van.add(vl); X.tag(vl, "Машины хажуугийн наалт (1:10 загвар)", pick("van"));
  const shop = new T.Group(); X.add(shop, -5.3, 0, -2.9);
  shop.add(X.box(4.4, 3.5, 0.3, "#3f3f46", { r: 0.8 })); const win = X.box(2.4, 1.5, 0.05, "#1e293b", { r: 0.1, m: 0.3 }); win.position.set(-0.6, 0.4, 0.16); shop.add(win);
  const door = X.box(0.9, 1.9, 0.05, "#78350f", { r: 0.6 }); door.position.set(1.4, 0, 0.16); shop.add(door);
  const sl = new T.Mesh(new T.PlaneGeometry(3.6, 0.8), mkSurf("sign", 3.6, 0.8, 512, 114)); sl.position.set(0, 2.6, 0.165); shop.add(sl); X.tag(sl, "Дэлгүүрийн хаяг (1:10)", pick("sign"));
  const bbg = new T.Group(); X.add(bbg, 5.4, 0, -2.9);
  for (const s of [-1, 1]) { const pole = X.cyl(0.08, 0.1, 2.5, "#64748b", { m: 0.6 }); pole.position.x = s * 1.2; bbg.add(pole); }
  const bp = X.box(3.8, 1.95, 0.1, "#334155", { m: 0.3 }); bp.position.y = 2.4; bbg.add(bp);
  const bl = new T.Mesh(new T.PlaneGeometry(3.6, 1.8), mkSurf("bb", 3.6, 1.8, 512, 256)); bl.position.set(0, 3.375, 0.056); bbg.add(bl); X.tag(bl, "Билборд 6 × 3 м (1:16.7)", pick("bb"));
  const mon = monitor(X, 2.7, 1.7, 6.0, 0.9, -0.75);
  const [ecv, ecx] = canvas(720, 260), [dcv, dcx] = canvas(720, 260); // нүдний харагдац: торлог бүрхэвч (1 px = 1′), төхөөрөмжийн пиксел
  const LOOK = { card: [[-1.5, 0, 2.3], 3.2], letter: [[-3.8, 0, 1.6], 5], fav: [[1.3, 0, 2.3], 3.2], app: [[1.3, 0, 2.3], 3.2], web: [[1.3, 0, 2.3], 3.2], van: [[0.2, 1.0, -1.5], 8], sign: [[-5.3, 2.0, -2.9], 8], bb: [[5.4, 3.2, -2.9], 9] };

  function drawSurf(k) {
    const S = surf[k]; if (!S) return; const c = S.c;
    if (k === "phone") { // утасны дэлгэц: таб (favicon), вэбийн толгой, апп дүрсийн тор
      c.fillStyle = "#0b1220"; c.fillRect(0, 0, S.w, S.h); c.fillStyle = "#dee1e6"; c.fillRect(0, 0, S.w, 40);
      const fv = AM.get("fav"), ef = best(fv), hf = clamp(ef.hU * fv.ppu, 3, 36); drawLogo(c, 10, 20 - hf / 2, hf, "mark", WF[P.wt] || 1, ef.fg, fv.bg); txt(c, "ОРГИЛ — нүүр", 18 + hf, 20, { f: F(15, 600), c: "#334155", mw: S.w - 30 });
      const wb = AM.get("web"), ew = best(wb), hw = clamp(ew.hU * wb.ppu, 4, 60); c.fillStyle = wb.bg; c.fillRect(0, 40, S.w, 70); drawLogo(c, 12, 75 - hw / 2, hw, ew.ver, WF[P.wt] || 1, ew.fg, wb.bg);
      for (let i = 0; i < 12; i++) { const x = 22 + (i % 4) * 58, y = 150 + (i / 4 | 0) * 70; c.fillStyle = ["#475569", "#64748b", "#334155"][i % 3]; rr(c, x, y, 40, 40, 9); c.fill(); }
      const ap = AM.get("app"), ea = best(ap), ha = clamp(ea.hU * ap.ppu, 4, 54), bx = 22 + 58, by = 150 + 140; c.fillStyle = ap.bg; rr(c, bx - 6, by - 6, 54, 54, 12); c.fill(); drawLogo(c, bx + 21 - ha / 2, by + 21 - ha / 2, ha, ea.ver, WF[P.wt] || 1, ea.fg, ap.bg);
      txt(c, "Апп", bx + 21, by + 62, { f: F(15, 600), c: "#e2e8f0", a: "center" }); S.tex.needsUpdate = true; return;
    }
    const a = AM.get(k), e = best(a), hp = e.hU * a.ppu, m = Math.max(a.cl, 0) * a.ppu; c.fillStyle = a.bg; c.fillRect(0, 0, S.w, S.h);
    if (k === "bb") { const g = c.createLinearGradient(0, 0, S.w, S.h); g.addColorStop(0, "#6b8f5a"); g.addColorStop(1, "#3f6b3a"); c.fillStyle = g; c.fillRect(0, 0, S.w, S.h); txt(c, "Байгальд ойр", S.w - 20, S.h - 40, { f: F(34, 800), c: "#f8fafc", a: "right" }); }
    if (k === "letter") { c.fillStyle = "#cbd5e1"; for (let i = 0; i < 14; i++) c.fillRect(m + 4, 130 + i * 20, S.w - 2 * m - 30 - (i % 4) * 30, 5); }
    if (k === "card") { txt(c, "Б. Энхжин", m + 4, S.h - 92, { f: F(30, 800), c: "#0f172a" }); txt(c, "Дизайнер · 9911 2233", m + 4, S.h - 54, { f: F(22, 500), c: "#475569" }); }
    drawLogo(c, Math.max(2, m), Math.max(2, k === "sign" ? (S.h - hp) / 2 : m), Math.min(hp, S.h - 4), e.ver, WF[P.wt] || 1, e.fg, a.bg); S.tex.needsUpdate = true;
  }
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H, a = app(), e = best(a), ok = (b) => b ? "#4ade80" : "#f87171"; c.fillStyle = "#0f172a"; c.fillRect(0, 0, W, H);
    if (view === "guide") { // брэнд гарын авлага: хамгаалах талбар, хувилбарууд, хамгийн бага хэмжээ
      txt(c, "Брэнд гарын авлага — хамгаалах талбар ба хамгийн бага хэмжээ", 20, 26, { f: F(21, 800), c: "#e2e8f0", mw: W - 40 });
      const Hh = 120, x0 = 70, y0 = 90, cs = +P.cs * Hh; c.fillStyle = "#fff"; c.fillRect(x0 - cs - 10, y0 - cs - 10, VER.comp.w * Hh + 2 * cs + 20, Hh + 2 * cs + 20);
      c.setLineDash([8, 6]); c.strokeStyle = "#ef4444"; c.lineWidth = 2; c.strokeRect(x0 - cs, y0 - cs, VER.comp.w * Hh + 2 * cs, Hh + 2 * cs); c.setLineDash([]);
      drawLogo(c, x0, y0, Hh, "comp", WF[P.wt] || 1, BR, "#ffffff"); txt(c, `x = ${nf(+P.cs, 2)}·H`, x0 - cs, y0 + Hh + cs + 30, { f: F(18, 700), c: "#fca5a5" });
      const wf = WF[P.wt] || 1; VK.forEach((v, i) => { const y = 400 + i * 40; txt(c, VER[v].n, 40, y, { f: F(19, 700), c: "#cbd5e1", mw: 420 }); txt(c, `≥ ${nf(0.1 / (VER[v].d * wf), 1)} мм · ≥ ${nf(1 / (VER[v].d * wf), 0)} px`, W - 40, y, { f: F(19, 800), c: "#e2e8f0", a: "right", mw: 400 }); });
      [[BR, "PMS-тэй дүйцэх цэнхэр"], ["#ffffff", "Урвуу (цагаан)"], ["#111111", "Нэг өнгө (хар)"]].forEach(([cl, n], i) => { c.fillStyle = cl; c.fillRect(620 + i * 130, 110, 110, 80); c.strokeStyle = "#475569"; c.strokeRect(620 + i * 130, 110, 110, 80); txt(c, n, 675 + i * 130, 210, { f: F(16, 600), c: "#94a3b8", a: "center", mw: 124 }); });
      mon.refresh(); return;
    }
    txt(c, `Нүдний харагдац — ${a.n}, ${a.d} м зайнаас`, 20, 26, { f: F(21, 800), c: "#e2e8f0", mw: W - 40 });
    // 1 px = 1′ торлог бүрхэвч: логог өнцгийн хэмжээгээр зурж томруулна (бүдэгрэл = хурц харааны хязгаар)
    const angH = Math.atan(e.hmm / (a.d * 1000)) * AMIN, eh = clamp(angH, 1, 200), ew = clamp(VER[e.ver].w * eh, 1, 700), bgc = a.bg;
    ecx.fillStyle = bgc; ecx.fillRect(0, 0, 720, 260);
    if (a.u === "px" && e.hU < eh) { const dh = Math.max(1, e.hU), dw = clamp(VER[e.ver].w * dh, 1, 720); dcx.fillStyle = bgc; dcx.fillRect(0, 0, 720, 260); drawLogo(dcx, 0, 0, dh, e.ver, WF[P.wt] || 1, e.fg, bgc); ecx.imageSmoothingEnabled = false; ecx.drawImage(dcv, 0, 0, Math.ceil(dw), Math.ceil(dh), 0, 0, ew, eh); ecx.imageSmoothingEnabled = true; }
    else drawLogo(ecx, 0, 0, eh, e.ver, WF[P.wt] || 1, e.fg, bgc);
    const bh = 170, bw = Math.min(560, ew / eh * bh), bx = 20, by = 52; c.fillStyle = bgc; c.fillRect(bx, by, 580, bh + 20); c.imageSmoothingEnabled = true; c.drawImage(ecv, 0, 0, Math.max(1, ew), Math.max(1, eh), bx + 10, by + 10, bw, bw / (ew / eh));
    txt(c, `Логоны өндөр ${nf(angH, 1)}′ → ${nf(eh, 0)} «торлог px»`, bx, by + bh + 46, { f: F(18, 600), c: "#94a3b8", mw: 580 });
    kv(c, [["Хувилбар", VER[e.ver].n.split(" (")[0]], ["Хэмжээ", size(e)], ["Нарийн хэсэг", a.u === "px" ? `${nf(e.dpx, 2)} px` : `${nf(e.dmm, 2)} мм`, ok(e.detOk)], ["Өнцөг", `${nf(e.ang, 2)}′`, ok(e.angOk)],
      ["Нэрийн өнцөг", e.capAng == null ? "—" : `${nf(e.capAng, 1)}′`, ok(e.capOk)], ["Өргөн / зай", `${nf(e.wU, 0)} / ${a.mw} ${a.u}`, ok(e.fits)], ["Хамгаалах талбар", a.cl === 0 ? "дүрс" : `${nf(e.clNeed, 0)} ≤ ${a.cl} ${a.u}`, ok(e.clOk)], ["Тодрол", `${nf(e.cr, 2)}:1`, ok(e.crOk)]], 620, 70, 380, 38, 18);
    txt(c, e.ok ? "ТЭНЦСЭН" : "ТЭНЦЭЭГҮЙ: " + fail(e).join(", "), 20, H - 28, { f: F(20, 800), c: ok(e.ok), mw: W - 40 }); mon.refresh();
  }
  function setChart() {
    X.chartCfg({ x: "Хэрэглээ", y: "Нарийн хэсгийн харах өнцөг, ′", type: "line", series: [{ n: "Өнцөг" }], xr: null, yr: null, logy: false, lines: [{ y: 1, n: "1′ хурц хараа", c: "#dc2626" }] });
    X.bars(APPS.map((a) => { const e = best(a); return [a.s, +Math.min(30, e.ang).toFixed(2), e.ok ? "#16a34a" : "#dc2626"]; }));
  }
  function all() { for (const k in surf) drawSurf(k); drawMon(); setChart(); }
  const row = (e) => X.row([e.a.n, VER[e.ver].n.split(" (")[0], size(e), e.a.u === "px" ? `${nf(e.dpx, 2)} px` : `${nf(e.dmm, 2)} мм`, +nf(e.ang, 2), e.clOk ? "✓" : "✗", +nf(e.cr, 2), e.ok ? "тэнцсэн" : fail(e).join(", ")]);

  const I = {
    title: "Лого ба брэнд: хэрэглээ бүрийн хэмжээ, харах өнцөг, адаптив хувилбар, хамгаалах талбар",
    goal: "Логоны 3 хувилбарыг (бүтэн, товч, тэмдэг) нэрийн хуудаснаас 120 м зайтай билборд хүртэл 8 хэрэглээнд байрлуулж <b>хамгийн нарийн хэсгийн хэмжээ (мм / px)</b> ба <b>харах өнцөг</b>-ийг тооцох; хэрэглээ бүрд тэнцэх <b>адаптив хувилбар</b>-ыг сонгох; <b>хамгаалах талбар</b>, <b>WCAG 1.4.11</b> тодрол, хамгийн бага хэмжээг тогтоож брэнд гарын авлага гаргах.",
    kit: ["Векторын лого (3 хувилбар, 3 жин)", "Нэрийн хуудас, A4 бланк", "Утас: апп дүрс, favicon, вэбийн толгой", "Машины наалт, дэлгүүрийн хаяг, 6 × 3 м билборд", "Брэнд гарын авлагын загвар"],
    theory: "<p><b>Харах өнцөг:</b> θ = atan(s/d); хүний хурц хараа ≈ 1′ (Снеллен 20/20: 5′ үсэг, 1′ зураас). Хэмжээ s-тэй хэсэг d зайнаас ялгарах нөхцөл s ≥ d·tan 1′ — 25 м-т ≈ 7.3 мм, 120 м-т ≈ 35 мм.</p>" +
      "<p><b>Хамгийн бага хэмжээ:</b> хэвлэлд нарийн зураас ≥ 0.1 мм (≈ 0.25 pt — сургалтын утга), дэлгэцэнд ≥ 1 төхөөрөмжийн px (px = мм·ppi/25.4); иймээс H<sub>min</sub> = 0.1/d<sub>rel</sub> мм эсвэл 1/d<sub>rel</sub> px. Бүтэн хувилбарын уриа хамгийн түрүүнд «алга болох» тул жижиг хэрэглээнд товч эсвэл зөвхөн тэмдэг (адаптив/responsive лого) хэрэглэнэ.</p>" +
      "<p><b>Хамгаалах талбар:</b> логоны эргэн тойронд x = k·H чөлөөтэй зай (энд k-г гулсуураар); хүрээ, бичиг, ирмэг ойртож болохгүй. <b>Тодрол:</b> график объект дэвсгэртэйгээ ≥ 3:1 (WCAG 2.1, 1.4.11); бараан дэвсгэрт урвуу (цагаан) хувилбар.</p>" +
      "<p><b>Нүдний харагдац:</b> логог өнцгийн хэмжээгээр (1 px = 1′) зурж томруулахад торлог бүрхэвчийн ялгах чадварын бүдэгрэл гарна; дэлгэцийн хэрэглээнд эхлээд төхөөрөмжийн пикселд буулгана.</p>",
    safety: "Гадна хаяг, билбордыг суурилуулахдаа өндөрт ажиллах журам (бэхэлгээний бүс, хамгаалалтын хашлага), салхины ачааллын тооцоог баримтална; машины наалт жолоочийн харагдах талбай, гэрэл, дугаарыг хаахгүй; гэрэлтэй хаягийн цахилгааныг мэргэжлийн цахилгаанчин холбоно.",
    steps: ["Хэрэглээг сонгож логоны хэмжээ, хувилбарыг тохируулна", "Нарийн хэсгийн мм/px ба харах өнцгийг шалгана", "Хамгаалах талбар, тодролыг шалгана", "Бүх хэрэглээнд адаптив хувилбар оноож тэнцэх эсэхийг шалгана", "Хувилбар бүрийн хамгийн бага хэмжээг тооцно", "Брэнд гарын авлага гаргаж дүгнэнэ"],
    params: [
      { k: "app", n: "Хэрэглээ", opts: APPS.map((a) => [a.k, a.n]), v: "card" },
      { k: "ver", n: "Логоны хувилбар", opts: [["auto", "Адаптив (автомат)"], ["full", "Бүтэн"], ["comp", "Товч"], ["mark", "Зөвхөн тэмдэг"]], v: "full" },
      { k: "sc", n: "Логоны хэмжээ (энэ хэрэглээнд)", u: "%", min: 25, max: 400, step: 5, v: 100 },
      { k: "wt", n: "Зураасны жин", opts: [["light", "Нимгэн"], ["reg", "Энгийн"], ["bold", "Бүдүүн"]], v: "reg" },
      { k: "cs", n: "Хамгаалах талбар x = k·H", min: 0.1, max: 1.0, step: 0.05, v: 0.5 },
      { k: "color", n: "Логоны өнгө", opts: [["brand", "Брэндийн цэнхэр"], ["auto", "Дэвсгэрээр автомат"], ["white", "Урвуу (цагаан)"], ["black", "Нэг өнгө (хар)"]], v: "brand" },
    ],
    actions: [{ k: "chk", n: "Хэрэглээг шалгах", pri: true, icon: "check" }, { k: "all", n: "Бүх хэрэглээ", icon: "search" }, { k: "auto", n: "Адаптив хувилбар оноох", icon: "zap" }, { k: "guide", n: "Брэнд гарын авлага", icon: "eye" }],
    chart: { x: "Хэрэглээ", y: "Нарийн хэсгийн харах өнцөг, ′", type: "line", series: [{ n: "Өнцөг" }] },
    cols: ["Хэрэглээ", "Хувилбар", "Хэмжээ", "Нарийн хэсэг", "Өнцөг, ′", "Хамгаалах", "Тодрол", "Дүгнэлт"],
    view: { pos: [0.6, 7.2, 13.0], target: [0, 1.2, -0.6] },
    reset() { for (const a of APPS) scl[a.k] = 100; view = "eye"; X.setParam("sc", 100); all(); X.result(null); },
    onParam(k) {
      if (k === "app") { X.setParam("sc", scl[app().k]); view = "eye"; const lk = LOOK[app().k]; if (lk) X.look(lk[0], lk[1]); drawMon(); X.step(0); return; }
      if (k === "sc") { scl[app().k] = nv(P.sc, 25, 400, 100); X.step(0); X.step(1); }
      if (k === "cs" || k === "color") X.step(2); if (k === "ver") X.step(3);
      all();
    },
    onAction(k) {
      if (k === "chk") { view = "eye"; const e = best(app()); row(e); drawMon(); X.step(1); X.step(2); }
      else if (k === "all" || k === "auto") { if (k === "auto") X.setParam("ver", "auto"); view = "eye"; let n = 0; for (const a of APPS) { const e = best(a); row(e); if (e.ok) n++; } all(); X.step(3);
        X.result(`<b>${n}/${APPS.length} хэрэглээ тэнцсэн</b> (${P.ver === "auto" ? "адаптив хувилбар" : VER[P.ver].n}). ${APPS.map((a) => { const e = best(a); return `${a.s}: ${VER[e.ver].n.split(" (")[0].toLowerCase()} ${e.ok ? "✓" : "✗"}`; }).join("; ")}. Жижиг хэрэглээнд уриатай бүтэн хувилбар өнцөг, пикселийн шалгуурт унана — адаптив систем хэрэглэ.`); }
      else if (k === "guide") { view = "guide"; drawMon(); const wf = WF[P.wt] || 1; for (const v of VK) X.row(["Гарын авлага", VER[v].n.split(" (")[0], `≥ ${nf(0.1 / (VER[v].d * wf), 1)} мм`, `≥ ${nf(1 / (VER[v].d * wf), 0)} px`, "—", `x = ${nf(+P.cs, 2)}·H`, "≥ 3", "хамгийн бага хэмжээ"]); X.step(4); X.step(5); }
    },
    read() { const e = best(app()); return [["Хэрэглээ", app().n], ["Хувилбар", VER[e.ver].n.split(" (")[0]], ["Логоны өндөр", size(e)], ["Нарийн хэсэг", e.a.u === "px" ? `${nf(e.dpx, 2)} px` : `${nf(e.dmm, 2)} мм`], ["Харах өнцөг", nf(e.ang, 2), "′"], ["Тодрол", nf(e.cr, 2), ": 1"]]; },
    busy: () => false,
    snap: () => ({ scl: { ...scl }, view }),
    load(s) {
      if (!s) return; let ch = false;
      if (s.scl && typeof s.scl === "object") for (const a of APPS) if (Object.hasOwn(s.scl, a.k)) { const v = nv(s.scl[a.k], 25, 400, scl[a.k]); if (v !== scl[a.k]) { scl[a.k] = v; ch = true; } }
      const vw = s.view === "guide" ? "guide" : "eye"; if (vw !== view) { view = vw; ch = true; } if (ch) all();
    },
    dispose() { disposeAll(own2); },
  };
  return I;
};

/* ======================= prepress — дизайнерын файл бэлтгэл: bleed, аюулгүй бүс, ppi, TAC, PDF/X preflight, хайчилгаа ======================= */
M.prepress = (X) => {
  const P = X.p, own2 = [], TW = 148, TH = 210, MG = 10, PX = 3, NS = 50;
  const BGS = { c1: { n: "C90 M70 Y0 K60", cmyk: [90, 70, 0, 60] }, c2: { n: "C100 M90 Y60 K80", cmyk: [100, 90, 60, 80] }, c3: { n: "C30 M0 Y80 K0", cmyk: [30, 0, 80, 0] } };
  const BLK = { k100: { s: "100K", n: "100K (ганц хар)" }, rich: { s: "C60 M40 Y40 K100", n: "Баян хар C60 M40 Y40 K100" }, reg: { s: "Registration 400 %", n: "Registration C100 M100 Y100 K100" } };
  const PAP = { coat: { n: "Цардсан цаас — PSO Coated v3", tac: 300 }, news: { n: "Сонины цаас — ISOnewspaper26v4", tac: 240 } };
  // хэвлэлийн процессын өнгөний хүрээ a*b* хавтгайд (R, Y, G, C, B, M давхарлалтын ойролцоо Lab — сургалтын утга)
  const HEX6 = [[68, 48], [-5, 93], [-65, 27], [-37, -50], [22, -46], [74, -3]].sort((p, q) => Math.atan2(p[1], p[0]) - Math.atan2(q[1], q[0])), LOGO = [0, 184, 92];
  const cmyk2rgb = (c) => [255 * (1 - c[0] / 100) * (1 - c[3] / 100), 255 * (1 - c[1] / 100) * (1 - c[3] / 100), 255 * (1 - c[2] / 100) * (1 - c[3] / 100)];
  const Phi = (z) => { const t = 1 / (1 + 0.3275911 * Math.abs(z) / Math.SQRT2), p = ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t, e = 1 - p * Math.exp(-z * z / 2); return z >= 0 ? 0.5 * (1 + e) : 0.5 * (1 - e); };
  let seed = 1, off = [], res = null, pf = null, cutA = -1, done = false, pfDone = false;

  function gamutLoss(rgb) {
    const lab = rgbLab(rgb), C = Math.hypot(lab[1], lab[2]); if (C < 1) return 0; const ux = lab[1] / C, uy = lab[2] / C; let tb = Infinity;
    for (let i = 0; i < 6; i++) { const A = HEX6[i], B = HEX6[(i + 1) % 6], ex = B[0] - A[0], ey = B[1] - A[1], det = ex * uy - ux * ey; if (Math.abs(det) < 1e-9) continue;
      const t = (ex * A[1] - A[0] * ey) / det, s = (ux * A[1] - uy * A[0]) / det; if (t > 0 && s >= -1e-9 && s <= 1 + 1e-9) tb = Math.min(tb, t); }
    return Number.isFinite(tb) ? Math.max(0, 1 - tb / C) : 0;
  }
  function preflight() {
    const b = +P.bleed, s = +P.safe, x1 = P.std === "x1a", ppi = +P.ipx / ((TW + 2 * b) / 25.4), bg = BGS[P.bgc] || BGS.c2, tac = bg.cmyk.reduce((a, v) => a + v, 0), lim = (PAP[P.paper] || PAP.coat).tac, hl = +P.hair, gl = gamutLoss(LOGO);
    const L2 = [
      ["Bleed (тайралтаас гадагш)", `${nf(b, 1)} мм`, "≥ 3 мм", b >= 3 ? 0 : b >= 2 ? 1 : 2],
      ["Аюулгүй бүс (текст — тайралт)", `${nf(s, 1)} мм`, "≥ 5 мм", s >= 5 ? 0 : s >= 3 ? 1 : 2],
      ["Зургийн effective ppi", nf(ppi, 0), "≥ 300", ppi >= 300 ? 0 : ppi >= 200 ? 1 : 2],
      ["Зургийн өнгөний орон зай", P.imgc === "rgb" ? "RGB" : "CMYK", x1 ? "CMYK (X-1a)" : "CMYK / ICC-тэй RGB", P.imgc === "rgb" ? (x1 ? 2 : 1) : 0],
      ["Нийт бэх (TAC), дэвсгэр", `${tac} %`, `≤ ${lim} %`, tac <= lim ? 0 : 2],
      ["Хамгийн нимгэн шугам", `${nf(hl, 2)} pt`, "≥ 0.25 pt", hl >= 0.25 ? 0 : hl >= 0.1 ? 1 : 2],
      ["8 pt текстийн хар", (BLK[P.blk] || BLK.k100).s, "100K", P.blk === "k100" ? 0 : P.blk === "rich" ? 1 : 2],
      ["Логоны өнгө", P.logoc === "rgb" ? `RGB, хүрээнээс ${nf(gl * 100, 0)} % гадуур` : P.logoc === "spot" ? "Spot (5 дахь хавтан)" : "CMYK", "CMYK", P.logoc === "rgb" ? (x1 ? 2 : 1) : P.logoc === "spot" ? 1 : 0],
      ["Фонт суулгасан (embed)", P.emb ? "бүгд" : "үгүй", "бүгд", P.emb ? 0 : 2],
      ["Тунгалаг эффект", P.transp ? "байгаа" : "үгүй", x1 ? "хавтгайруулсан" : "зөвшөөрнө", P.transp && x1 ? 2 : 0],
    ];
    pf = { list: L2, err: L2.filter((r) => r[3] === 2).length, warn: L2.filter((r) => r[3] === 1).length, ppi, tac, lim, gl };
  }
  function sample() { const r = rng(seed), sg = +P.sig; off = []; for (let i = 0; i < NS; i++) off.push([r.g() * sg, r.g() * sg]); }
  function trimStats() {
    const b = +P.bleed, s = +P.safe; let white = 0, cut = 0, near = 0; const per = [];
    for (const [ex, ey] of off) { const m = Math.max(Math.abs(ex), Math.abs(ey)), w = Math.abs(ex) > b + 0.05 || Math.abs(ey) > b + 0.05, tc = m >= s; if (w) white++; if (tc) cut++; else if (s - m < 1.5) near++; per.push({ ex, ey, m, w, tc }); }
    res = { white, cut, near, n: off.length, worst: per.slice().sort((p, q) => q.m - p.m).slice(0, 3) };
  }
  const pWhite = (b, sg) => { const q = 1 - 2 * (1 - Phi((b + 0.05) / Math.max(sg, 1e-6))); return 1 - q * q; };

  /* ---- 3D: гильотин хайчуур, хэвлэсэн хуудас (preflight харагдац), хайчилсан 3 дээж, preflight дэлгэц ---- */
  const GX = -4.3, GZ = -1.3;
  X.add(X.rbox(3.6, 0.9, 2.6, 0.08, "#475569", { m: 0.3, r: 0.5 }), GX, 0, GZ); X.add(X.box(3.6, 0.06, 2.6, "#cbd5e1", { m: 0.6, r: 0.3 }), GX, 0.9, GZ);
  for (const s of [-1, 1]) X.add(X.box(0.3, 1.95, 0.5, "#334155", { m: 0.3 }), GX + s * 1.65, 0.96, GZ - 1.0);
  X.add(X.box(3.6, 0.42, 0.55, "#1e293b", { m: 0.3 }), GX, 2.9, GZ - 1.0); X.add(X.box(3.2, 0.25, 0.12, "#94a3b8", { m: 0.6 }), GX, 0.96, GZ - 1.15);
  const blade = X.box(3.1, 0.5, 0.05, "#e2e8f0", { m: 0.95, r: 0.15 }); X.add(blade, GX, 1.9, GZ - 0.5);
  const clampB = X.box(3.1, 0.12, 0.22, "#f59e0b", { m: 0.3 }); X.add(clampB, GX, 1.75, GZ - 0.72);
  X.tag(blade, "Гильотин хайчуур — хутганы хазайлт σ (хуудасны байрлал, овоолгын гулсалт)");
  const [acv, ac] = canvas((TW + 2 * MG) * PX, (TH + 2 * MG) * PX), atex = ctex(acv), [gcv, gc] = canvas(acv.width, acv.height), gtex = ctex(gcv); own2.push(atex, gtex);
  const stk = new T.Group(); X.add(stk, GX, 0.96, GZ + 0.15); stk.add(X.box(1.68, 0.3, 2.3, "#f5f5f4", { r: 0.9 }));
  const smat = basic(atex); own2.push(smat); const top = flat(X, 1.68, 2.3, smat, 0, 0.302, 0, 0, stk);
  const proof = flat(X, 1.68, 2.3, basic(gtex), -0.3, 0.008, 1.0, 0); own2.push(proof.material); X.tag(proof, "Хэвлэсэн хуудас: тайралт (ягаан), bleed (ногоон), аюулгүй бүс (цэнхэр)");
  const samp = [0, 1, 2].map((i) => { const t = atex.clone(); t.needsUpdate = true; t.repeat.set(TW / (TW + 2 * MG), TH / (TH + 2 * MG)); const m = basic(t); own2.push(t, m); const s = flat(X, 1.48, 2.1, m, 1.6 + i * 1.6, 0.01 + i * 0.002, 1.25, (i - 1) * 0.08); s.visible = false; X.tag(s, "Хайчилсан хуудас (хамгийн их хазайлттай дээж)"); return s; });
  const mon = monitor(X, 3.6, 2.3, 5.0, -1.8, -0.4);

  function drawArt() {
    const c = ac, k = PX, b = +P.bleed, s = +P.safe, bg = BGS[P.bgc] || BGS.c2, X0 = MG, Y0 = MG, W = acv.width, H = acv.height;
    c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, H);
    const bx = (X0 - b) * k, by = (Y0 - b) * k, bw = (TW + 2 * b) * k, bh = (TH + 2 * b) * k, hy = (Y0 + 118) * k; c.fillStyle = cssRgb(cmyk2rgb(bg.cmyk)); c.fillRect(bx, by, bw, bh);
    c.save(); c.beginPath(); c.rect(bx, by, bw, hy - by); c.clip(); const g = c.createLinearGradient(0, by, 0, hy); g.addColorStop(0, "#fbbf24"); g.addColorStop(1, "#9a3412"); c.fillStyle = g; c.fillRect(bx, by, bw, hy - by);
    c.fillStyle = "#fde68a"; c.beginPath(); c.arc((X0 + 104) * k, (Y0 + 50) * k, 15 * k, 0, TAU); c.fill();
    c.fillStyle = "rgba(28,18,40,0.9)"; c.beginPath(); c.moveTo(bx, hy); for (let i = 0; i <= 24; i++) c.lineTo(bx + bw * i / 24, (Y0 + 72 + 22 * Math.abs(Math.sin(i * 1.3 + 0.5)) + 8 * Math.sin(i * 3.1)) * k); c.lineTo(bx + bw, hy); c.fill(); c.restore();
    c.fillStyle = P.logoc === "rgb" ? "rgb(0,184,92)" : P.logoc === "spot" ? "#00a651" : cssRgb(cmyk2rgb([80, 0, 90, 0])); c.beginPath(); c.arc((X0 + s + 9) * k, (Y0 + s + 9) * k, 9 * k, 0, TAU); c.fill();
    txt(c, "ЛОГО", (X0 + s + 9) * k, (Y0 + s + 9) * k, { f: F(14, 800), c: "#fff", a: "center" });
    txt(c, "ЗУНЫ ФЕСТИВАЛЬ", (X0 + s) * k, (Y0 + 136) * k, { f: F(34, 800), c: "#ffffff" }); txt(c, "Хөгжим · урлаг · хоол", (X0 + s) * k, (Y0 + 152) * k, { f: F(20, 600), c: "#e2e8f0" });
    c.strokeStyle = "#ffffff"; c.lineWidth = Math.max(0.25, +P.hair * 0.3528 * k); c.beginPath(); c.moveTo((X0 + s) * k, (Y0 + 160) * k); c.lineTo((X0 + TW - s) * k, (Y0 + 160) * k); c.stroke();
    const ix = (X0 + s) * k, iy = (Y0 + TH - s - 34) * k, iw = (TW - 2 * s) * k; c.fillStyle = "#ffffff"; c.fillRect(ix, iy, iw, 34 * k);
    c.fillStyle = P.blk === "reg" ? "#000000" : P.blk === "rich" ? "#0b0b10" : "#231f20"; c.font = F(12, 600); c.textBaseline = "top"; c.textAlign = "left";
    ["7-р сарын 12–14, Төв цэнгэлдэх", "Тасалбар: 25 000 ₮ · Хүүхэд 10 000 ₮", "Утас 7700 0000 · fest.example.mn"].forEach((l, i) => c.fillText(l, ix + 2 * k, iy + (3 + i * 10) * k));
    c.strokeStyle = "#000"; c.lineWidth = 1; c.beginPath(); // тайрах тэмдэг (bleed-ээс 3 мм гадна)
    for (const [x, y, dx, dy] of [[X0, Y0, -1, -1], [X0 + TW, Y0, 1, -1], [X0, Y0 + TH, -1, 1], [X0 + TW, Y0 + TH, 1, 1]]) { const o = Math.max(3, b + 1); c.moveTo(x * k, (y + dy * o) * k); c.lineTo(x * k, (y + dy * (o + 5)) * k); c.moveTo((x + dx * o) * k, y * k); c.lineTo((x + dx * (o + 5)) * k, y * k); }
    c.stroke(); atex.needsUpdate = true; for (const s2 of samp) s2.material.map.needsUpdate = true;
    gc.drawImage(acv, 0, 0); gc.lineWidth = 2; gc.setLineDash([]); gc.strokeStyle = "#db2777"; gc.strokeRect(X0 * k, Y0 * k, TW * k, TH * k);
    gc.setLineDash([8, 6]); gc.strokeStyle = "#16a34a"; gc.strokeRect(bx, by, bw, bh); gc.strokeStyle = "#0ea5e9"; gc.strokeRect((X0 + 5) * k, (Y0 + 5) * k, (TW - 10) * k, (TH - 10) * k); gc.setLineDash([]); gtex.needsUpdate = true;
  }
  function showSamples() {
    samp.forEach((s, i) => { const w = res && res.worst[i]; s.visible = !!(done && w); if (!w) return; const t = s.material.map; t.offset.set((MG + w.ex) / (TW + 2 * MG), (MG - w.ey) / (TH + 2 * MG)); t.needsUpdate = true; });
    if (done && res) { top.scale.set(TW / (TW + 2 * MG), TH / (TH + 2 * MG), 1); } else top.scale.set(1, 1, 1);
  }
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H; c.fillStyle = "#111827"; c.fillRect(0, 0, W, H); if (!pf) preflight();
    txt(c, `Preflight — ${P.std === "x1a" ? "PDF/X-1a:2001" : "PDF/X-4:2010"} · ${(PAP[P.paper] || PAP.coat).n}`, 20, 26, { f: F(20, 800), c: "#f1f5f9", mw: W - 40 });
    const IC = ["#22c55e", "#f59e0b", "#ef4444"], SY = ["✓", "!", "✗"];
    pf.list.forEach((r, i) => { const y = 64 + i * 43; c.fillStyle = i % 2 ? "#1f2937" : "#111827"; c.fillRect(14, y - 20, W - 28, 41); c.fillStyle = IC[r[3]]; c.beginPath(); c.arc(36, y, 13, 0, TAU); c.fill();
      txt(c, SY[r[3]], 36, y + 1, { f: F(18, 800), c: "#111827", a: "center" }); txt(c, r[0], 60, y, { f: F(18, 700), c: "#e5e7eb", mw: 430 }); txt(c, r[1], 740, y, { f: F(18, 800), c: IC[r[3]], a: "right", mw: 240 }); txt(c, r[2], W - 24, y, { f: F(17, 600), c: "#94a3b8", a: "right", mw: 250 }); });
    const okx = pf.err === 0; txt(c, okx ? `Нийцсэн: алдаа 0, анхааруулга ${pf.warn}` : `Нийцээгүй: алдаа ${pf.err}, анхааруулга ${pf.warn}`, 20, H - 70, { f: F(21, 800), c: okx ? "#4ade80" : "#f87171", mw: W - 40 });
    txt(c, done && res ? `Хайчилгаа ${res.n} хуудас (σ ${nf(+P.sig, 2)} мм): цагаан ирмэг ${res.white}, текст тасарсан ${res.cut}, ирмэгт ойр ${res.near}` : `Цагаан ирмэгийн магадлал (σ ${nf(+P.sig, 2)} мм): ${nf(pWhite(+P.bleed, +P.sig) * 100, 1)} %`, 20, H - 30, { f: F(19, 700), c: "#cbd5e1", mw: W - 40 });
    mon.refresh();
  }
  function setChart() {
    X.bars(null); const b = +P.bleed, sg = +P.sig;
    if (P.cv === "mc") { X.chartCfg({ x: "Хэвтээ хазайлт eₓ, мм", y: "Босоо хазайлт e_y, мм", type: "scatter", series: [{ n: "Хуудас", c: "#2563eb" }], xr: [-3 * Math.max(sg, b / 2.5, 0.4), 3 * Math.max(sg, b / 2.5, 0.4)], yr: [-3 * Math.max(sg, b / 2.5, 0.4), 3 * Math.max(sg, b / 2.5, 0.4)], logy: false, lines: [{ x: b, n: "+bleed", c: "#16a34a" }, { x: -b, n: "−bleed", c: "#16a34a" }, { y: b, n: "", c: "#16a34a" }, { y: -b, n: "", c: "#16a34a" }] });
      X.plotSet(0, done ? off.map(([x, y]) => [+x.toFixed(3), +y.toFixed(3)]) : []); return; }
    const pts = []; for (let x = 0; x <= 5.001; x += 0.1) pts.push([+x.toFixed(1), +(pWhite(x, sg) * 100).toFixed(3)]);
    X.chartCfg({ x: "Bleed, мм", y: "Цагаан ирмэгтэй хуудас, %", type: "line", series: [{ n: `σ = ${nf(sg, 2)} мм`, c: "#dc2626" }], xr: [0, 5], yr: [0, 100], logy: false, lines: [{ x: b, n: "одоогийн", c: "#2563eb" }, { x: 3, n: "3 мм", c: "#16a34a" }] }); X.plotSet(0, pts);
  }
  function all() { preflight(); drawArt(); if (done) trimStats(); showSamples(); drawMon(); setChart(); }
  function report() {
    trimStats(); showSamples(); drawMon(); setChart();
    X.row(["Хайчилгаа", `${res.n} хуудас, σ ${nf(+P.sig, 2)} мм`, `bleed ${+P.bleed} мм, аюулгүй ${+P.safe} мм`, `цагаан ирмэг ${res.white}, тасарсан ${res.cut}, ойр ${res.near}`]);
    const ok = pf.err === 0 && res.white === 0 && res.cut === 0;
    X.result(`<b>${ok ? "Хэвлэлд бэлэн" : "Засвар шаардлагатай"}.</b> Preflight: алдаа ${pf.err}, анхааруулга ${pf.warn}. ${res.n} хуудсанд цагаан ирмэг <b>${res.white}</b> (${nf(res.white / res.n * 100, 0)} %, онол ${nf(pWhite(+P.bleed, +P.sig) * 100, 1)} %), текст тасарсан ${res.cut}, ирмэгт 1.5 мм-ээс ойр ${res.near}. Хутганы хазайлт σ = ${nf(+P.sig, 2)} мм үед bleed ≥ 3σ ба аюулгүй бүс ≥ 3σ + 1.5 мм байх нь тохиромжтой.`);
    X.step(4); X.step(5);
  }

  const I = {
    title: "Хэвлэлийн файл бэлтгэл: bleed, аюулгүй бүс, ppi, TAC, PDF/X preflight ба хайчилгааны хазайлт",
    goal: "A5 (148 × 210 мм) зурагт хуудасны файлыг хэвлэх үйлдвэрт өгөхийн өмнө <b>bleed</b>, <b>аюулгүй бүс</b>, зургийн <b>effective ppi</b>, дэвсгэрийн <b>нийт бэх (TAC)</b>, нимгэн шугам, хар бэх, логоны өнгөний орон зай, фонт, тунгалаг эффектийг <b>PDF/X-1a</b> ба <b>PDF/X-4</b>-ийн шаардлагаар шалгах (preflight); гильотины хазайлт σ-тэй <b>50 хуудсыг Монте-Карло</b>-гоор хайчилж цагаан ирмэг, тасарсан текстийн тоог гаргах.",
    kit: ["Хуудас эвлүүлэх программ, PDF/X экспорт", "Preflight профайл (PDF/X-1a, PDF/X-4)", "Хэвлэлийн өнгөний профайл (PSO Coated v3 / ISOnewspaper26v4)", "Гильотин хайчуур", "Хэвлэсэн туршилтын хуудас (тайрах тэмдэгтэй)"],
    theory: "<p><b>Bleed</b> — тайралтаас гадагш үргэлжилсэн зураг/дэвсгэр (ихэвчлэн 3 мм); <b>аюулгүй бүс</b> — чухал текст тайралтаас ≥ 3–5 мм дотор. Гильотины байрлалын хазайлт e ~ N(0, σ²) тэнхлэг бүрд: цагаан ирмэгийн магадлал P = 1 − (2Φ((b + 0.05)/σ) − 1)²; хэвлэлд σ ≈ 0.3–0.8 мм (сургалтын).</p>" +
      "<p><b>Effective ppi</b> = зургийн пиксел / (байршуулсан өргөн, инч); офсетэд ≥ 300 ppi (150 lpi растрын 2×). <b>TAC</b> = C + M + Y + K; ISO 12647-2-ийн цардсан цаасанд ≈ 300 %, ISO 12647-3 сонины цаасанд ≈ 240 % — хэтэрвэл бэх хатахгүй, наалдана (set-off).</p>" +
      "<p><b>Хар бэх:</b> жижиг текстэд зөвхөн 100K (хавтангийн бүртгэлийн зөрүүд бүдгэрэхгүй); баян хар зөвхөн том талбайд; Registration (400 %) хэзээ ч объектод бүү хэрэглэ. Нимгэн шугам < 0.25 pt хэвлэлд тасарч болно.</p>" +
      "<p><b>PDF/X (ISO 15930):</b> X-1a:2001 — зөвхөн CMYK ба spot, фонт суулгасан, тунгалаг эффектгүй (хавтгайруулна); X-4:2010 — ICC-тэй RGB, амьд тунгалаг эффект, гаралтын нөхцөл (output intent) заавал. RGB өнгийг хэвлэлийн хүрээгээр шүүнэ: тод ногоон RGB процессын CMYK-д хүрэхгүй (энд хүрээг R, Y, G, C, B, M давхарлалын a*b* зургаан өнцөгтөөр ойролцоолсон).</p>",
    safety: "Гильотин хайчуурыг зөвхөн хоёр гараар (хоёр товч) ажиллуулна, хутганы бүсэд гар бүү оруул; хутга солих, засварыг хөдөлгүүрийг унтрааж, түгжээг идэвхжүүлсний дараа тусгай хэрэгслээр хийнэ; цаасны овоолго хүнд тул зөв өргөх байрлалаар зөөнө.",
    steps: ["Bleed, аюулгүй бүс, зургийн нягтралыг тохируулна", "Дэвсгэрийн TAC ба цаасны төрлийг тулгана", "Хар бэх, нимгэн шугам, логоны өнгийг засна", "PDF/X стандартыг сонгож preflight ажиллуулна", "50 хуудсыг гильотинаар хайчилж хазайлтыг хэмжинэ", "Цагаан ирмэг, тасарсан текстийн тоогоор дүгнэнэ"],
    params: [
      { k: "std", n: "PDF/X стандарт", opts: [["x4", "PDF/X-4:2010"], ["x1a", "PDF/X-1a:2001"]], v: "x1a" },
      { k: "paper", n: "Хэвлэх цаас", opts: [["coat", "Цардсан (TAC ≤ 300 %)"], ["news", "Сонины (TAC ≤ 240 %)"]], v: "coat" },
      { k: "bleed", n: "Bleed", u: "мм", min: 0, max: 5, step: 0.5, v: 0 },
      { k: "safe", n: "Текст — тайралтын зай", u: "мм", min: 0, max: 10, step: 0.5, v: 2 },
      { k: "ipx", n: "Зургийн өргөн (пиксел)", u: "px", min: 600, max: 4000, step: 50, v: 1200 },
      { k: "imgc", n: "Зургийн өнгөний орон зай", opts: [["rgb", "RGB"], ["cmyk", "CMYK"]], v: "rgb" },
      { k: "bgc", n: "Дэвсгэрийн өнгө", opts: [["c2", "C100 M90 Y60 K80 (330 %)"], ["c1", "C90 M70 Y0 K60 (220 %)"], ["c3", "C30 M0 Y80 K0 (110 %)"]], v: "c2" },
      { k: "hair", n: "Хамгийн нимгэн шугам", u: "pt", min: 0.05, max: 1, step: 0.05, v: 0.1 },
      { k: "blk", n: "8 pt текстийн хар", opts: [["rich", "Баян хар C60 M40 Y40 K100"], ["k100", "100K"], ["reg", "Registration (400 %)"]], v: "rich" },
      { k: "logoc", n: "Логоны өнгө", opts: [["rgb", "RGB #00B85C"], ["cmyk", "CMYK C80 M0 Y90 K0"], ["spot", "Spot өнгө"]], v: "rgb" },
      { k: "emb", n: "Фонтыг суулгасан", bool: true, v: false },
      { k: "transp", n: "Тунгалаг эффект (сүүдэр, opacity)", bool: true, v: true },
      { k: "sig", n: "Хайчилгааны хазайлт σ", u: "мм", min: 0.1, max: 1.5, step: 0.05, v: 0.6 },
      { k: "cv", n: "График", opts: [["risk", "Цагаан ирмэг — bleed"], ["mc", "Хуудасны хазайлт (Монте-Карло)"]], v: "risk" },
    ],
    actions: [{ k: "pf", n: "Preflight ажиллуулах", pri: true, icon: "check" }, { k: "cut", n: "Хэвлэж хайчлах (50 хуудас)", icon: "play" }, { k: "new", n: "Шинэ хайчилгаа (seed)", icon: "shuffle" }],
    chart: { x: "Bleed, мм", y: "Цагаан ирмэгтэй хуудас, %", type: "line", series: [{ n: "σ" }] },
    cols: ["Шалгалт / алхам", "Утга", "Шаардлага", "Төлөв"],
    view: { pos: [0.2, 7.2, 12.6], target: [0, 1.0, -0.4] },
    reset() { seed = newSeed(); sample(); done = false; pfDone = false; cutA = -1; res = null; blade.position.y = 1.9; clampB.position.y = 1.75; stk.rotation.y = 0; all(); X.result(null); },
    onParam(k) {
      if (k === "cv") { setChart(); return; }
      if (k === "sig") sample();
      if (k === "bleed" || k === "safe" || k === "ipx") X.step(0); if (k === "bgc" || k === "paper") X.step(1); if (k === "blk" || k === "hair" || k === "logoc") X.step(2); if (k === "std") X.step(3);
      all();
    },
    onAction(k) {
      if (k === "pf") { preflight(); pfDone = true; drawMon(); const ST = ["тэнцсэн", "анхааруулга", "алдаа"]; for (const r of pf.list) X.row([r[0], r[1], r[2], ST[r[3]]]); X.step(3);
        X.result(pf.err ? `<b>${P.std === "x1a" ? "PDF/X-1a" : "PDF/X-4"}-д нийцэхгүй:</b> ${pf.list.filter((r) => r[3] === 2).map((r) => r[0].toLowerCase()).join(", ")}. Анхааруулга ${pf.warn}.` : `<b>Нийцсэн.</b> Анхааруулга ${pf.warn}${pf.warn ? ": " + pf.list.filter((r) => r[3] === 1).map((r) => r[0].toLowerCase()).join(", ") : ""}.`); }
      else if (k === "cut") { if (cutA >= 0) { X.note("Хайчилж байна…"); return; } done = false; showSamples(); cutA = 0; stk.rotation.y = 0; X.note(`${NS} хуудсыг 4 талаас хайчилна`); }
      else if (k === "new") { seed = newSeed(); sample(); if (done) report(); else setChart(); }
    },
    tick(dt) {
      if (cutA < 0) return; cutA = Math.min(4, cutA + clamp(fin(dt), 0, 0.05) / 0.7); const ph = cutA % 1, n = Math.floor(cutA);
      clampB.position.y = 1.75 - 0.48 * sstep(0, 0.2, ph) * (1 - sstep(0.75, 0.9, ph)); blade.position.y = 1.9 - 0.62 * sstep(0.2, 0.5, ph) * (1 - sstep(0.5, 0.8, ph));
      stk.rotation.y = (n + sstep(0.82, 1, ph)) * Math.PI / 2;
      if (cutA >= 4) { cutA = -1; done = true; blade.position.y = 1.9; clampB.position.y = 1.75; stk.rotation.y = 0; report(); }
    },
    read() { if (!pf) preflight(); return [["Preflight", `алдаа ${pf.err}, анхааруулга ${pf.warn}`], ["Effective ppi", nf(pf.ppi, 0)], ["TAC / хязгаар", `${pf.tac} / ${pf.lim}`, "%"], ["Цагаан ирмэгийн магадлал", nf(pWhite(+P.bleed, +P.sig) * 100, 1), "%"], ["Хайчилгаа", done && res ? `${res.white} цагаан ирмэг / ${res.n}` : "—"]]; },
    busy: () => cutA >= 0,
    snap: () => ({ seed, done, pf: pfDone }),
    load(s) {
      if (!s) return; const sd = (+s.seed >>> 0) || seed, ch = sd !== seed; seed = sd; if (ch) sample(); pfDone = !!s.pf;
      if (!!s.done !== done || ch) { done = !!s.done; cutA = -1; blade.position.y = 1.9; clampB.position.y = 1.75; stk.rotation.y = 0; if (done) { trimStats(); } showSamples(); drawMon(); setChart(); }
    },
    dispose() { disposeAll(own2); },
  };
  return I;
};

/* ======================= info — инфографик: кодлолын сонголт, уншигчийн алдаа, өгөгдөл-бэх, худлын коэффициент ======================= */
M.info = (X) => {
  const P = X.p, own2 = [], CAT = ["Төв", "Хойд", "Өмнөд", "Зүүн", "Баруун", "Говь"], PALC = ["#2563eb", "#16a34a", "#f59e0b", "#dc2626", "#7c3aed", "#0891b2"];
  // β — Стивенсийн зэрэг (мэдрэх хэмжээ ∝ S^β), w — Веберийн харьцангуй шуугиан (Cleveland & McGill 1984, Heer & Bostock 2010-ын эрэмбэд нийцүүлсэн сургалтын утга)
  const ENC = { pos: { n: "Байрлал — нийтлэг суурьтай багана", s: "Байрлал", b: 1.0, w: 0.045 }, len: { n: "Урт — овоолсон багана", s: "Урт", b: 1.0, w: 0.09 }, ang: { n: "Өнцөг — дугуй диаграмм", s: "Өнцөг", b: 0.95, w: 0.13 },
    area: { n: "Талбай — бөмбөлөг (талбай ∝ утга)", s: "Талбай", b: 0.75, w: 0.17 }, rad: { n: "Радиус ∝ утга (буруу масштаб)", s: "Радиус", b: 0.75, w: 0.17 }, vol: { n: "Эзлэхүүн — 3D куб", s: "Эзлэхүүн", b: 0.6, w: 0.22 }, sat: { n: "Өнгөний ханалт", s: "Ханалт", b: 1.4, w: 0.27 } };
  const EK = Object.keys(ENC);
  let seed = 1, data = [], tested = {}, runT = -1, ink = null;
  const [ccv, cc] = canvas(1024, 600), wtex = ctex(ccv), [mcv, mc] = canvas(512, 300); own2.push(wtex);

  /* ---- 3D: үзэсгэлэнгийн хана (инфографик), өгөгдлийн баримал, уншигчид ---- */
  X.add(X.box(7.2, 4.8, 0.2, "#f1f5f9", { r: 0.9 }), -1.6, 0, -3.0);
  X.add(X.rbox(6.3, 3.7, 0.08, 0.04, "#0f172a", { r: 0.5 }), -1.6, 0.75, -2.88);
  const wall = new T.Mesh(new T.PlaneGeometry(6.0, 3.5), basic(wtex)); own2.push(wall.material); wall.position.set(-1.6, 2.6, -2.83); X.g.add(wall); X.tag(wall, "Инфографик самбар (1024 × 600 px)");
  X.add(X.box(3.4, 0.7, 1.9, "#e5e7eb", { r: 0.6 }), 4.0, 0, -0.9);
  const bgeo = new T.BoxGeometry(1, 1, 1); bgeo.translate(0, 0.5, 0); const cgeo = new T.CylinderGeometry(1, 1, 1, 36); cgeo.translate(0, 0.5, 0);
  const imat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45 }), imat2 = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45 }); own2.push(bgeo, cgeo, imat, imat2);
  const boxes = imesh(X, bgeo, imat, 6), discs = imesh(X, cgeo, imat2, 6), pie = new T.Group(); X.add(pie, 4.0, 0.7, -0.9); let pieG = [];
  X.tag(boxes, "Өгөгдлийн баримал — сонгосон кодлолоор"); X.tag(discs, "Өгөгдлийн баримал — сонгосон кодлолоор");
  const fb = new T.CylinderGeometry(0.17, 0.2, 0.9, 14); fb.translate(0, 0.45, 0); const fh = new T.SphereGeometry(0.15, 14, 10); fh.translate(0, 1.05, 0); const fmat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 }); own2.push(fb, fh, fmat);
  const bodies = imesh(X, fb, fmat, 8), heads = imesh(X, fh, fmat, 8);
  for (let i = 0; i < 8; i++) { const x = -4.6 + i * 0.85, z = 1.1 + (i % 2) * 0.35; put(bodies, i, x, 0, z); put(heads, i, x, 0, z); }
  bodies.instanceMatrix.needsUpdate = heads.instanceMatrix.needsUpdate = true;
  const mon = monitor(X, 3.0, 1.9, 5.6, 1.2, -0.7);

  const baseV = () => P.base === "trunc" && (P.enc === "pos" || P.enc === "len") ? Math.floor(Math.min(...data) * 0.8 / 5) * 5 : 0;
  function genData() { const r = rng(seed); data = CAT.map(() => Math.round(18 + r() * 82)); }
  function stim(v, k, base) { return k === "pos" || k === "len" ? Math.max(1e-6, v - base) : k === "rad" ? v * v : v; }
  // симуляцлагдсан уншигч: хос (жижиг/том) утгын харьцааг %-иар таана; log₂(|таасан − үнэн| + 1/8)
  function runTest(k, nR) {
    const E = ENC[k], r = rng((seed ^ Math.imul(EK.indexOf(k) + 1, 0x9e3779b1)) >>> 0), base = k === P.enc ? baseV() : 0, errs = [];
    for (let i = 0; i < nR; i++) for (let j = 0; j < 5; j++) { let a = (r() * 6) | 0, b = (r() * 5) | 0; if (b >= a) b++; let vi = data[a], vj = data[b]; if (vi > vj) [vi, vj] = [vj, vi]; if (vi === vj) vj += 1;
      const tr = 100 * vi / vj, ju = clamp(100 * Math.pow(stim(vi, k, base) / stim(vj, k, base), E.b) * Math.exp(E.w * r.g()), 0, 200); errs.push(Math.log2(Math.abs(ju - tr) + 0.125)); }
    const n = errs.length, m = errs.reduce((a, b) => a + b, 0) / n, sd = Math.sqrt(errs.reduce((a, b) => a + (b - m) ** 2, 0) / Math.max(1, n - 1)); return { m, ci: 1.96 * sd / Math.sqrt(n), n };
  }
  function lieFactor(k) { const base = k === P.enc ? baseV() : 0, mx = Math.max(...data), mn = Math.min(...data), de = mx / mn - 1; return ((stim(mx, k, base) / stim(mn, k, base)) - 1) / de; }

  /* ---- график зурах: only = true бол зөвхөн өгөгдлийн бэх ---- */
  function drawChart(c, W, H, only) {
    const k = W / 512, e = P.enc, base = baseV(), vmax = Math.max(...data), x0 = 70 * k, y0 = 250 * k, w = 400 * k, h = 200 * k, sl = w / 6, nd = !only;
    c.clearRect(0, 0, W, H);
    if (nd && P.bgf) { c.fillStyle = "#dbeafe"; c.fillRect(0, 0, W, H); }
    if (nd && P.frame) { c.strokeStyle = "#1e293b"; c.lineWidth = 4 * k; c.strokeRect(2 * k, 2 * k, W - 4 * k, H - 4 * k); }
    if (nd) txt(c, "Бүсийн борлуулалт, сая ₮", 16 * k, 22 * k, { f: F(17 * k, 800), c: "#0f172a" });
    const col = (i) => P.labels === "legend" || e === "len" || e === "ang" ? PALC[i] : "#2563eb", lab = P.labels === "direct";
    const lblV = (s, x, y) => { if (lab) txt(c, s, x, y, { f: F(13 * k, 800), c: "#0f172a", a: "center" }); };
    if (e === "pos") {
      if (nd && P.grid !== "none") { c.strokeStyle = P.grid === "heavy" ? "#475569" : "#e2e8f0"; c.lineWidth = (P.grid === "heavy" ? 2.5 : 1) * k; for (let t = 1; t <= 4; t++) { const y = y0 - h * t / 4; c.beginPath(); c.moveTo(x0, y); c.lineTo(x0 + w, y); c.stroke(); } }
      if (nd) { c.strokeStyle = "#334155"; c.lineWidth = 2 * k; c.beginPath(); c.moveTo(x0, y0 - h); c.lineTo(x0, y0); c.lineTo(x0 + w, y0); c.stroke(); for (let t = 0; t <= 4; t++) txt(c, nf(base + (vmax - base) * t / 4, 0), x0 - 8 * k, y0 - h * t / 4, { f: F(12 * k, 600), c: "#475569", a: "right" }); }
      data.forEach((v, i) => { const bh = Math.max(0, (v - base) / (vmax - base)) * h, x = x0 + sl * (i + 0.2), bw = sl * 0.6;
        if (nd && P.fx3d) { c.fillStyle = "rgba(15,23,42,0.25)"; c.fillRect(x + 6 * k, y0 - bh + 6 * k, bw, bh); c.fillStyle = "#1e3a8a"; c.beginPath(); c.moveTo(x + bw, y0); c.lineTo(x + bw + 9 * k, y0 - 9 * k); c.lineTo(x + bw + 9 * k, y0 - bh - 9 * k); c.lineTo(x + bw, y0 - bh); c.fill(); c.fillStyle = "#93c5fd"; c.beginPath(); c.moveTo(x, y0 - bh); c.lineTo(x + 9 * k, y0 - bh - 9 * k); c.lineTo(x + bw + 9 * k, y0 - bh - 9 * k); c.lineTo(x + bw, y0 - bh); c.fill(); }
        c.fillStyle = col(i); c.fillRect(x, y0 - bh, bw, bh); lblV(String(v), x + bw / 2, y0 - bh - 10 * k); if (nd && P.labels !== "legend") txt(c, CAT[i], x + bw / 2, y0 + 14 * k, { f: F(12 * k, 600), c: "#475569", a: "center" }); });
    } else if (e === "len") {
      const tot = data.reduce((a, b) => a + b, 0); let y = y0; const cw = 90 * k, cx = x0 + w / 2 - cw / 2;
      data.forEach((v, i) => { const sh = v / tot * h; c.fillStyle = col(i); c.fillRect(cx, y - sh, cw, sh); if (nd && P.fx3d) { c.fillStyle = "rgba(15,23,42,0.3)"; c.fillRect(cx + cw, y - sh + 6 * k, 9 * k, sh); } lblV(String(v), cx + cw / 2, y - sh / 2); if (nd && P.labels === "direct") txt(c, CAT[i], cx + cw + 16 * k, y - sh / 2, { f: F(12 * k, 600), c: "#475569" }); y -= sh; });
    } else if (e === "ang") {
      const tot = data.reduce((a, b) => a + b, 0), cx = x0 + w / 2, cy = y0 - h / 2, R = h / 2; let a0 = -Math.PI / 2;
      if (nd && P.fx3d) { c.fillStyle = "rgba(15,23,42,0.25)"; c.beginPath(); c.ellipse(cx + 6 * k, cy + 8 * k, R, R * 0.96, 0, 0, TAU); c.fill(); }
      data.forEach((v, i) => { const da = v / tot * TAU; c.fillStyle = col(i); c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, R, a0, a0 + da); c.closePath(); c.fill(); const am = a0 + da / 2; lblV(String(v), cx + Math.cos(am) * R * 0.68, cy + Math.sin(am) * R * 0.68); if (nd && P.labels === "direct") txt(c, CAT[i], cx + Math.cos(am) * R * 1.18, cy + Math.sin(am) * R * 1.12, { f: F(12 * k, 600), c: "#475569", a: "center" }); a0 += da; });
    } else if (e === "area" || e === "rad" || e === "vol" || e === "sat") {
      const Rm = sl * 0.47; data.forEach((v, i) => { const cx = x0 + sl * (i + 0.5), cy = y0 - h * 0.45; c.fillStyle = col(i);
        if (e === "sat") { c.fillStyle = `hsl(220, ${nf(v / vmax * 100, 0)}%, 48%)`; c.fillRect(cx - Rm * 0.9, cy - Rm * 0.9, Rm * 1.8, Rm * 1.8); }
        else if (e === "vol") { const s = Math.cbrt(v / vmax) * Rm * 1.3, d = s * 0.45; if (nd && P.fx3d) { c.fillStyle = "rgba(15,23,42,0.2)"; c.fillRect(cx - s / 2 + 6 * k, y0 - s + 6 * k, s, s); } c.fillStyle = "#2563eb"; c.fillRect(cx - s / 2, y0 - s, s, s); c.fillStyle = "#93c5fd"; c.beginPath(); c.moveTo(cx - s / 2, y0 - s); c.lineTo(cx - s / 2 + d, y0 - s - d); c.lineTo(cx + s / 2 + d, y0 - s - d); c.lineTo(cx + s / 2, y0 - s); c.fill(); c.fillStyle = "#1e3a8a"; c.beginPath(); c.moveTo(cx + s / 2, y0); c.lineTo(cx + s / 2 + d, y0 - d); c.lineTo(cx + s / 2 + d, y0 - s - d); c.lineTo(cx + s / 2, y0 - s); c.fill(); }
        else { const r = (e === "area" ? Math.sqrt(v / vmax) : v / vmax) * Rm; if (nd && P.fx3d) { c.fillStyle = "rgba(15,23,42,0.2)"; c.beginPath(); c.arc(cx + 5 * k, cy + 5 * k, r, 0, TAU); c.fill(); } c.fillStyle = col(i); c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.fill(); }
        lblV(String(v), cx, y0 + 4 * k - (e === "vol" ? 0 : h * 0.02)); if (nd && P.labels !== "legend") txt(c, CAT[i], cx, y0 + 18 * k, { f: F(12 * k, 600), c: "#475569", a: "center" }); });
    }
    if (nd && P.labels === "legend") CAT.forEach((n, i) => { const y = 60 * k + i * 26 * k; c.fillStyle = e === "sat" ? `hsl(220, ${nf(data[i] / vmax * 100, 0)}%, 48%)` : PALC[i]; c.fillRect(W - 110 * k, y - 8 * k, 16 * k, 16 * k); txt(c, n, W - 88 * k, y, { f: F(13 * k, 600), c: "#334155" }); });
  }
  function inkOf() { const d = mc.getImageData(0, 0, 512, 300).data; let s = 0; for (let i = 0; i < d.length; i += 4) { const a = d[i + 3] / 255; if (a) s += a * (1 - 0.85 * (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255); } return s; }
  function measureInk() { drawChart(mc, 512, 300, false); const t = inkOf(); drawChart(mc, 512, 300, true); const d = inkOf(); ink = { t, d, r: t > 0 ? d / t : 0 }; return ink; }
  function sculpt() {
    const e = P.enc, base = baseV(), vmax = Math.max(...data), bx = 4.0, by = 0.7, bz = -0.9;
    for (let i = 0; i < 6; i++) { hideI(boxes, i); hideI(discs, i); }
    for (const g of pieG) { pie.remove(g); g.geometry.dispose(); } pieG = [];
    data.forEach((v, i) => { const x = bx - 1.3 + i * 0.52;
      if (e === "pos") put(boxes, i, x, by, bz, 0.34, Math.max(0.01, (v - base) / (vmax - base) * 2.2), 0.34);
      else if (e === "len") { const tot = data.reduce((a, b) => a + b, 0), y = data.slice(0, i).reduce((a, b) => a + b, 0) / tot * 2.6; put(boxes, i, bx, by + y, bz, 0.5, Math.max(0.01, v / tot * 2.6), 0.5); }
      else if (e === "vol") { const s = Math.cbrt(v / vmax) * 0.5; put(boxes, i, x, by, bz, s, s, s); }
      else if (e === "sat") put(boxes, i, x, by, bz, 0.42, 0.12, 0.42);
      else if (e === "area" || e === "rad") { const r = (e === "area" ? Math.sqrt(v / vmax) : v / vmax) * 0.26; put(discs, i, x, by, bz + (i % 2 ? 0.35 : -0.35), r, 0.06, r); }
      const cl = e === "sat" ? rgbHex(hsl2rgb(220, v / vmax * 100, 48)) : e === "len" || e === "ang" ? PALC[i] : "#2563eb"; boxes.setColorAt(i, X.col(cl)); discs.setColorAt(i, X.col(cl)); });
    if (e === "ang") { const tot = data.reduce((a, b) => a + b, 0); let a0 = 0; data.forEach((v, i) => { const da = v / tot * TAU, g = new T.CylinderGeometry(0.85, 0.85, 0.16, Math.max(3, Math.ceil(da / TAU * 48)), 1, false, a0, da); g.translate(0, 0.08, 0);
      const m = new T.Mesh(g, X.mat(PALC[i], { r: 0.45 })), am = a0 + da / 2; m.position.set(Math.sin(am) * 0.04, 0, Math.cos(am) * 0.04); pie.add(m); pieG.push(m); a0 += da; }); }
    boxes.instanceMatrix.needsUpdate = discs.instanceMatrix.needsUpdate = true; if (boxes.instanceColor) boxes.instanceColor.needsUpdate = true; if (discs.instanceColor) discs.instanceColor.needsUpdate = true;
  }
  function drawWall() { drawChart(cc, 1024, 600, false); wtex.needsUpdate = true; }
  function paintReaders(f) { const on = clamp(Math.floor(f * 8.99), -1, 8); for (let i = 0; i < 8; i++) { const c = X.col(i < on ? "#f59e0b" : "#94a3b8"); bodies.setColorAt(i, c); heads.setColorAt(i, c); } bodies.instanceColor.needsUpdate = heads.instanceColor.needsUpdate = true; }
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H, e = P.enc, t = tested[e], ok = (b) => b ? "#4ade80" : "#f87171"; c.fillStyle = "#0f172a"; c.fillRect(0, 0, W, H);
    txt(c, `Кодлол: ${ENC[e].n}`, 20, 28, { f: F(21, 800), c: "#e2e8f0", mw: W - 40 }); const lf = lieFactor(e);
    kv(c, [["Уншигчийн log₂ алдаа", t ? `${nf(t.m, 2)} ± ${nf(t.ci, 2)}` : "туршаагүй", t ? ok(t.m < 2.5) : "#94a3b8"], ["Стивенсийн β", nf(ENC[e].b, 2)], ["Өгөгдөл-бэхний харьцаа", ink ? nf(ink.r, 2) : "—", ink ? ok(ink.r >= 0.6) : "#94a3b8"],
      ["Худлын коэффициент", nf(lf, 2), ok(lf > 0.95 && lf < 1.05)], ["Y тэнхлэгийн эхлэл", nf(baseV(), 0)], ["Шошго", { direct: "шууд", legend: "тайлбар (legend)", none: "үгүй" }[P.labels] || ""]], 20, 76, W - 40, 44, 21);
    const done = EK.filter((q) => tested[q]).sort((p, q) => tested[p].m - tested[q].m); txt(c, done.length ? "Эрэмбэ: " + done.map((q) => ENC[q].s).join(" < ") : "Эрэмбэ: туршилт хийгээгүй", 20, H - 30, { f: F(18, 700), c: "#cbd5e1", mw: W - 40 });
    mon.refresh();
  }
  function setChart() {
    if (P.cv === "psy") { X.bars(null); const S = [["pos", "#2563eb"], ["ang", "#f59e0b"], ["area", "#16a34a"], ["rad", "#dc2626"], ["vol", "#7c3aed"], ["sat", "#0891b2"]];
      X.chartCfg({ x: "Бодит харьцаа (жижиг / том)", y: "Мэдрэгдэх харьцаа", type: "line", series: S.map(([q, cl]) => ({ n: ENC[q].s, c: cl })), xr: [0, 1], yr: [0, 1], logy: false, lines: [] });
      S.forEach(([q], i) => { const pts = []; for (let x = 0.02; x <= 1.0001; x += 0.04) pts.push([+x.toFixed(2), +Math.pow(q === "rad" ? x * x : x, ENC[q].b).toFixed(4)]); X.plotSet(i, pts); }); return; }
    X.chartCfg({ x: "Кодлол", y: "Дундаж log₂(|алдаа| + 1/8)", type: "line", series: [{ n: "Алдаа" }], xr: null, yr: null, logy: false, lines: [] });
    const done = EK.filter((q) => tested[q]).sort((p, q) => tested[p].m - tested[q].m); X.bars(done.length ? done.map((q) => [ENC[q].s, +tested[q].m.toFixed(2), q === P.enc ? "#dc2626" : "#2563eb"]) : [["—", 0]]);
  }
  function all() { drawWall(); measureInk(); sculpt(); drawMon(); setChart(); }
  function rowFor(q) { const t = tested[q], lf = lieFactor(q), rank = EK.filter((z) => tested[z]).sort((a, b) => tested[a].m - tested[b].m).indexOf(q) + 1; X.row([ENC[q].n, t.n / 5, +t.m.toFixed(2), +t.ci.toFixed(2), q === P.enc && ink ? +ink.r.toFixed(2) : "—", +lf.toFixed(2), rank]); }

  const I = {
    title: "Инфографик: кодлолын сонголт, уншигчийн алдаа, өгөгдөл-бэхний харьцаа ба худлын коэффициент",
    goal: "Ижил өгөгдлийг (6 бүсийн утга) <b>байрлал, урт, өнцөг, талбай, эзлэхүүн, өнгөний ханалт</b>-аар кодолж симуляцлагдсан уншигчдын харьцааны таамгийн <b>log₂ алдаа</b>-аар Клевленд–МакГиллийн эрэмбийг гаргах; графикийн «хог зураас»-ыг (тор, дэвсгэр, хүрээ, 3D эффект, тайлбар) өөрчилж <b>өгөгдөл-бэхний харьцаа</b>-г пиксел тоолж хэмжих; тасалсан тэнхлэг ба радиусаар масштаблахад гарах <b>Тафтийн худлын коэффициент</b>-ийг тооцох.",
    kit: ["Өгөгдлийн хүснэгт (6 ангилал)", "График засварлагч (канвас)", "Үзэсгэлэнгийн самбар 1024 × 600 px", "Өгөгдлийн физик баримал", "Симуляцлагдсан уншигчид (5 хос/хүн)"],
    theory: "<p><b>Кодлолын эрэмбэ</b> (Cleveland & McGill, 1984): нийтлэг суурьтай байрлал &lt; суурьгүй урт &lt; өнцөг &lt; талбай &lt; эзлэхүүн &lt; өнгөний ханалт (алдаа өсөх дарааллаар). Алдааг log₂(|таасан % − үнэн %| + 1/8)-аар хэмжинэ.</p>" +
      "<p><b>Стивенсийн зэрэгт хууль:</b> мэдрэгдэх хэмжээ ψ = k·S<sup>β</sup>; урт β ≈ 1, талбай ≈ 0.7–0.8, эзлэхүүн ≈ 0.6 — талбай, эзлэхүүнийг дутуу үнэлнэ. Энд уншигчийн таамаг = (S₁/S₂)<sup>β</sup>·e<sup>w·ε</sup>, ε ~ N(0,1) (β, w — сургалтын утга).</p>" +
      "<p><b>Өгөгдөл-бэхний харьцаа</b> (Tufte, 1983) = өгөгдлийг илэрхийлэх бэх / нийт бэх; энд хоёр удаа зурж (бүтэн ба зөвхөн өгөгдөл) пикселийн бүрхэлт×бараан байдлыг нийлүүлнэ. <b>Худлын коэффициент</b> = графикт харагдах өөрчлөлт / өгөгдлийн өөрчлөлт; 0.95–1.05 зөвшөөрөгдөнө. Тэнхлэгийг 0-ээс эхлүүлэхгүй тасалбал, эсвэл бөмбөлгийн радиусыг (талбай биш) утгатай пропорциональ болговол коэффициент 1-ээс их болно.</p>",
    safety: "Инфографикт өгөгдлийн эх сурвалж, огноо, нэгжийг заавал бичиж, тэнхлэгийн тасалдлыг тодорхой тэмдэглэнэ; өнгөний харааны гажигтай уншигчдад зориулж өнгөөс гадна байрлал, шошгоор давхар кодлоно; үзэсгэлэнгийн самбарыг унахаас хамгаалж бэхэлнэ.",
    steps: ["Кодлолыг сонгож графикийг самбарт гаргана", "Уншигчийн туршилтаар log₂ алдааг хэмжинэ", "Бүх кодлолыг харьцуулж эрэмбэ гаргана", "Хог зураасыг хасаж өгөгдөл-бэхний харьцааг хэмжинэ", "Тэнхлэгийн эхлэл ба масштабын худлын коэффициентийг шалгана", "Шилдэг кодлол, загвараар дүгнэнэ"],
    params: [
      { k: "enc", n: "Кодлол", opts: EK.map((q) => [q, ENC[q].n]), v: "ang" },
      { k: "nr", n: "Уншигчийн тоо", min: 5, max: 60, step: 1, v: 20 },
      { k: "grid", n: "Торын шугам", opts: [["heavy", "Бүдүүн"], ["light", "Нимгэн"], ["none", "Үгүй"]], v: "heavy" },
      { k: "bgf", n: "Дэвсгэрийн будаг", bool: true, v: true },
      { k: "frame", n: "Хүрээ", bool: true, v: true },
      { k: "fx3d", n: "3D эффект, сүүдэр", bool: true, v: true },
      { k: "labels", n: "Шошго", opts: [["legend", "Тайлбар (legend)"], ["direct", "Шууд шошго"], ["none", "Үгүй"]], v: "legend" },
      { k: "base", n: "Y тэнхлэгийн эхлэл", opts: [["zero", "0-ээс"], ["trunc", "Тасалсан (min·0.8)"]], v: "zero" },
      { k: "cv", n: "График", opts: [["err", "Кодлолын алдаа"], ["psy", "Стивенсийн муруй"]], v: "err" },
    ],
    actions: [{ k: "test", n: "Уншигчийн туршилт", pri: true, icon: "play" }, { k: "all", n: "Бүх кодлолыг харьцуулах", icon: "search" }, { k: "ink", n: "Өгөгдөл-бэх хэмжих", icon: "eye" }, { k: "tidy", n: "Хог зураасыг арилгах", icon: "zap" }, { k: "new", n: "Шинэ өгөгдөл", icon: "shuffle" }],
    chart: { x: "Кодлол", y: "Дундаж log₂(|алдаа| + 1/8)", type: "line", series: [{ n: "Алдаа" }] },
    cols: ["Кодлол", "Уншигч", "log₂ алдаа", "±95 %", "Өгөгдөл-бэх", "Худлын коэф.", "Эрэмбэ"],
    view: { pos: [0.4, 6.4, 12.6], target: [0, 2.0, -1.0] },
    reset() { seed = newSeed(); tested = {}; runT = -1; genData(); paintReaders(0); all(); X.result(null); },
    onParam(k) {
      if (k === "cv") { setChart(); return; } if (k === "nr") return;
      all(); if (k === "enc") X.step(0); if (["grid", "bgf", "frame", "fx3d", "labels"].includes(k)) X.step(3); if (k === "base") X.step(4);
    },
    onAction(k) {
      const nR = clamp(+P.nr | 0, 5, 60);
      if (k === "test") { tested[P.enc] = runTest(P.enc, nR); runT = 0; rowFor(P.enc); drawMon(); setChart(); X.step(1); }
      else if (k === "all") { for (const q of EK) tested[q] = runTest(q, nR); runT = 0; const ord = EK.slice().sort((a, b) => tested[a].m - tested[b].m); for (const q of ord) rowFor(q); drawMon(); setChart(); X.step(2);
        X.result(`<b>Эрэмбэ (алдаа өсөх):</b> ${ord.map((q) => `${ENC[q].s} ${nf(tested[q].m, 2)}`).join(" &lt; ")}. Харьцуулах ажилд нийтлэг суурьтай баганыг, хэсгийн бүхэлд эзлэх хувьд ч баганыг илүүд үз; радиусаар масштабласан бөмбөлөг утгыг дутуу (жижиг/том харьцааг ${nf((1 - Math.pow(0.5, 1.5) / 0.5) * 100, 0)} % хүртэл) гажуудуулна.`); }
      else if (k === "ink") { measureInk(); X.row([ENC[P.enc].n, "—", "—", "—", +ink.r.toFixed(3), +lieFactor(P.enc).toFixed(2), "—"]); drawMon(); X.step(3); X.step(4);
        const lf = lieFactor(P.enc); X.result(`Өгөгдөл-бэх <b>${nf(ink.r, 2)}</b> ${ink.r >= 0.6 ? "✓" : "✗ — тор, дэвсгэр, хүрээ, 3D эффектийг хас, тайлбарын оронд шууд шошго"}; худлын коэффициент <b>${nf(lf, 2)}</b> ${lf > 0.95 && lf < 1.05 ? "✓" : "✗ — тэнхлэгийг 0-ээс эхлүүл, бөмбөлгийн талбайг утгатай пропорциональ болго"}.`); }
      else if (k === "tidy") { X.setParam("grid", "none"); X.setParam("bgf", false); X.setParam("frame", false); X.setParam("fx3d", false); X.setParam("labels", "direct"); all(); X.step(3); X.note(`Хог зураасыг хаслаа — өгөгдөл-бэх ${nf(ink.r, 2)}`); }
      else if (k === "new") { seed = newSeed(); tested = {}; genData(); all(); }
    },
    tick(dt) { if (runT < 0) return; runT += clamp(fin(dt), 0, 0.05) / 1.6; paintReaders(Math.min(1, runT)); if (runT >= 1) { runT = -1; paintReaders(1); } },
    read() { const t = tested[P.enc]; return [["Өгөгдөл", data.join(", ")], ["log₂ алдаа", t ? `${nf(t.m, 2)} ± ${nf(t.ci, 2)}` : "—"], ["Өгөгдөл-бэх", ink ? nf(ink.r, 2) : "—"], ["Худлын коэффициент", nf(lieFactor(P.enc), 2)]]; },
    busy: () => runT >= 0,
    snap: () => ({ seed, t: EK.filter((q) => tested[q]) }),
    load(s) {
      if (!s) return; const sd = (+s.seed >>> 0) || seed, nR = clamp(+P.nr | 0, 5, 60); let ch = false;
      if (sd !== seed) { seed = sd; genData(); tested = {}; ch = true; }
      const want = Array.isArray(s.t) ? s.t.slice(0, EK.length).filter((q) => EK.includes(q)) : []; for (const q of want) if (!tested[q]) { tested[q] = runTest(q, nR); ch = true; }
      if (ch) all();
    },
    dispose() { for (const g of pieG) g.geometry.dispose(); disposeAll(own2); },
  };
  return I;
};

/* ======================= pack — хайрцагны задаргаа (RTE), 3D эвхэлт, хуудсанд байршуулалт, EAN-13 ======================= */
M.pack = (X) => {
  const P = X.p, own2 = [], SHEETS = { B2: [500, 707], B1: [707, 1000], S72: [720, 1020] }, SHN = { B2: "B2 500×707", B1: "B1 707×1000", S72: "720×1020" }, GLUE = 14, MRG = 8, GRIP = 12, QM = 5;
  // 670 нм улаан гэрэлд ойлтын коэффициент (сургалтын утга): улаан бэх сканнерт цагаан мэт харагдана
  const BAR = { black: ["#111111", 0.04, "Хар"], navy: ["#1e3a8a", 0.09, "Хар хөх"], green: ["#14532d", 0.1, "Бараан ногоон"], brown: ["#78350f", 0.22, "Хүрэн"], red: ["#dc2626", 0.74, "Улаан"] };
  const SPC = { white: ["#ffffff", 0.84, "Цагаан"], yellow: ["#facc15", 0.78, "Шар"], kraft: ["#c8a27a", 0.46, "Крафт"], silver: ["#a8b0b8", 0.3, "Мөнгөлөг"] };
  const LCd = ["0001101", "0011001", "0010011", "0111101", "0100011", "0110001", "0101111", "0111011", "0110111", "0001011"];
  const RCd = LCd.map((s) => s.replace(/./g, (b) => (b === "0" ? "1" : "0"))), GCd = RCd.map((s) => s.split("").reverse().join(""));
  const PAR = ["LLLLLL", "LLGLGG", "LLGGLG", "LLGGGL", "LGLLGG", "LGGLLG", "LGGGLL", "LGLGLG", "LGLGGL", "LGGLGL"];
  const Phi = (z) => { const t = 1 / (1 + 0.3275911 * Math.abs(z) / Math.SQRT2), p = ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t, e = 1 - p * Math.exp(-z * z / 2); return z >= 0 ? 0.5 * (1 + e) : 0.5 * (1 - e); };
  let seed = 1, G = null, gt = [], mods = "", fold = 0, tgt = 0, root = null, parts = {}, geos = [], sc = 0.03, bc = null;

  function gtin() { const r = rng(seed), d = [8, 6, 5]; for (let i = 0; i < 9; i++) d.push((r() * 10) | 0); let s = 0; for (let i = 0; i < 12; i++) s += d[i] * (i % 2 ? 3 : 1); d.push((10 - s % 10) % 10); return d; }
  function ean(d) { let m = "101"; const p = PAR[d[0]]; for (let i = 1; i <= 6; i++) m += (p[i - 1] === "L" ? LCd : GCd)[d[i]]; m += "01010"; for (let i = 7; i <= 12; i++) m += RCd[d[i]]; return m + "101"; }
  function geom() {
    const L2 = +P.L, W = +P.W, D = +P.D, t = +P.t, a = L2 + t, b = W + t, b2 = W + 0.5 * t, h = D + t, tk = W + t, tf = Math.min(15, 0.45 * L2), df = Math.min(W * 0.85, L2 * 0.45);
    const BWd = 2 * a + b + b2 + GLUE, BH = h + 2 * (tk + tf), y0 = tk + tf;
    G = { L: L2, W, D, t, a, b, b2, h, tk, tf, df, BWd, BH, y0, xs: [0, a, a + b, 2 * a + b, 2 * a + b + b2], area: h * BWd + 2 * (tk + tf) * a + 2 * df * (b + b2), pxm: Math.min(1000 / BWd, 1000 / BH), crease: 4 * h + 4 * a + 2 * (b + b2) };
    sc = Math.min(7.2 / BWd, 5.6 / BH);
  }
  const panel = (k) => { const g = G; return k === "back" ? { x: g.xs[2], y: g.y0, w: g.a, h: g.h, n: "Ар самбар", loc: "ар самбарт" } : k === "bottom" ? { x: g.xs[0], y: g.y0 + g.h, w: g.a, h: g.tk, n: "Ёроолын таг", loc: "ёроолын тагт" } : { x: g.xs[1], y: g.y0, w: g.b, h: g.h, n: "Хажуу самбар", loc: "хажуу самбарт" }; };
  function nesting(sk) {
    const [Sw, Sh] = SHEETS[sk], uw = Sw - 2 * MRG, uh = Sh - 2 * MRG - GRIP, bw = G.BWd, bh = G.BH, pitch = bh - G.tf, rows = (len) => (len < bh ? 0 : 1 + Math.floor((len - bh) / pitch));
    const o1 = Math.floor(uw / bw) * rows(uh), o2 = Math.floor(uh / bw) * rows(uw), n = Math.max(o1, o2);
    return { sk, n, rot: o2 > o1, cols: o2 > o1 ? Math.floor(uh / bw) : Math.floor(uw / bw), rws: o2 > o1 ? rows(uw) : rows(uh), y: n * G.area / (Sw * Sh), Sw, Sh };
  }
  function barcode() {
    const M2 = +P.mag / 100, Xm = 0.33 * M2, Ws = 113 * Xm, hb = 22.85 * M2 * +P.trunc / 100, Hs = hb + 3.2 * M2, ld = P.orient === "ladder", pr = panel(P.bpan);
    const sw = ld ? Hs : Ws, sh = ld ? Ws : Hs, fits = sw + 2 * QM <= pr.w + 1e-9 && sh + 2 * QM <= pr.h + 1e-9, Rb = (BAR[P.barc] || BAR.black)[1], Rs = (SPC[P.spc] || SPC.white)[1];
    const SC = Rs - Rb, rminOk = Math.min(Rb, Rs) <= 0.5 * Math.max(Rb, Rs), g = !rminOk || SC < 0.2 ? 0 : SC < 0.4 ? 1 : SC < 0.55 ? 2 : SC < 0.7 ? 3 : 4;
    bc = { M2, Xm, Ws, hb, Hs, ld, pr, sw, sh, fits, Rb, Rs, SC, g, grade: "FDCBA"[g], magOk: +P.mag >= 80 && +P.mag <= 200, truncOk: +P.trunc >= 100, front: false };
    bc.ok = bc.fits && bc.g >= 2 && bc.magOk && bc.truncOk; return bc;
  }

  /* ---- 3D: задаргааг эвхдэг шаталсан нугасууд (хэвлэсэн тал + цаасны дотор тал) ---- */
  const [dcv, dc] = canvas(1024, 1024), dtex = ctex(dcv), pmat = new T.MeshStandardMaterial({ map: dtex, roughness: 0.55 }), imat = new T.MeshStandardMaterial({ color: X.col("#d6c7a8"), roughness: 0.9, side: T.BackSide }); own2.push(dtex, pmat, imat);
  function plane(w, h, u0, v0, u1, v1, tx, tz) { const g = new T.PlaneGeometry(w, h); g.rotateX(-Math.PI / 2); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, lerp(u0, u1, uv.getX(i)), lerp(v0, v1, uv.getY(i))); g.translate(tx, 0, tz); geos.push(g); const o = new T.Group(); o.add(new T.Mesh(g, pmat), new T.Mesh(g, imat)); return o; }
  function build3d() {
    for (const g of geos) g.dispose(); geos = []; if (root) X.g.remove(root); root = new T.Group(); X.g.add(root);
    const k = G.pxm / 1024, U = (x) => x * k, V = (y) => 1 - y * k, x = G.xs, { a, b, b2, h, tk, tf, df, y0 } = G;
    const mk = (par, px, pz, w, hh, cx, cy, tx, tz) => { const pv = new T.Group(); pv.position.set(px, 0, pz); par.add(pv); pv.add(plane(w, hh, U(cx), V(cy + hh), U(cx + w), V(cy), tx, tz)); return pv; };
    const P0 = mk(root, 0, 0, a, h, x[0], y0, 0, 0), P1 = mk(P0, a / 2, 0, b, h, x[1], y0, b / 2, 0), P2 = mk(P1, b, 0, a, h, x[2], y0, a / 2, 0), P3 = mk(P2, a, 0, b2, h, x[3], y0, b2 / 2, 0), PG = mk(P3, b2, 0, GLUE, h, x[4], y0, GLUE / 2, 0);
    const TT = mk(P2, a / 2, -h / 2, a, tk, x[2], y0 - tk, 0, -tk / 2), TF = mk(TT, 0, -tk, a, tf, x[2], y0 - tk - tf, 0, -tf / 2);
    const BT = mk(P0, 0, h / 2, a, tk, x[0], y0 + h, 0, tk / 2), BF = mk(BT, 0, tk, a, tf, x[0], y0 + h + tk, 0, tf / 2);
    const D1t = mk(P1, b / 2, -h / 2, b, df, x[1], y0 - df, 0, -df / 2), D1b = mk(P1, b / 2, h / 2, b, df, x[1], y0 + h, 0, df / 2);
    const D3t = mk(P3, b2 / 2, -h / 2, b2, df, x[3], y0 - df, 0, -df / 2), D3b = mk(P3, b2 / 2, h / 2, b2, df, x[3], y0 + h, 0, df / 2);
    parts = { P1, P2, P3, PG, TT, TF, BT, BF, D1t, D1b, D3t, D3b }; root.scale.setScalar(sc);
    root.traverse((o) => { if (o.isMesh) X.tag(o, "Хайрцаг — дарж эвхэх/задлах", toggle); });
    applyFold();
  }
  function applyFold() {
    if (!root) return; const f = fold, H = Math.PI / 2, e1 = sstep(0, 0.12, f), eb = sstep(0.12, 0.45, f), ed = sstep(0.45, 0.6, f), et = sstep(0.6, 0.75, f), ef = sstep(0.72, 0.85, f), es = sstep(0.85, 1, f);
    for (const k of ["P1", "P2", "P3", "PG"]) parts[k].rotation.z = -H * eb;
    parts.D1t.rotation.x = parts.D3t.rotation.x = -H * ed; parts.D1b.rotation.x = parts.D3b.rotation.x = H * ed;
    parts.TT.rotation.x = -H * et; parts.TF.rotation.x = -H * ef; parts.BT.rotation.x = H * et; parts.BF.rotation.x = H * ef;
    const rx = Math.PI * e1 - H * es, zt = G.h / 2 + (G.tk + G.tf) * (1 - et), yb = -G.b * eb; root.rotation.x = rx;
    let mn = Infinity; for (const y of [0, yb]) for (const z of [-zt, zt]) mn = Math.min(mn, y * Math.cos(rx) - z * Math.sin(rx));
    root.position.set(-1.3 - (G.BWd / 2 - G.a / 2) * sc * (1 - eb), (-mn) * sc + 0.012, 0.5);
  }
  function toggle() { tgt = tgt > 0.5 ? 0 : 1; X.note(tgt ? "Хайрцгийг эвхэж байна" : "Задаргаа руу буцааж байна"); }

  /* ---- задаргааны хэвлэмэл (дотор тал хэвлэхгүй), баркод ---- */
  function drawDie() {
    const c = dc, k = G.pxm, { a, b, b2, h, tk, tf, df, y0 } = G, x = G.xs, sp = (SPC[P.spc] || SPC.white)[0], R = (x0, yy, w, hh) => c.fillRect(x0 * k, yy * k, w * k, hh * k);
    c.clearRect(0, 0, 1024, 1024); c.fillStyle = sp; R(0, y0, G.BWd - GLUE, h); R(x[2], y0 - tk - tf, a, tk + tf); R(x[0], y0 + h, a, tk + tf); R(x[1], y0 - df, b, df); R(x[1], y0 + h, b, df); R(x[3], y0 - df, b2, df); R(x[3], y0 + h, b2, df);
    c.fillStyle = "#d6c7a8"; R(x[4], y0, GLUE, h);
    for (const [px, w, main] of [[x[0], a, true], [x[2], a, false]]) { // нүүр ба ар самбар
      c.fillStyle = "#166534"; R(px, y0 + h * 0.58, w, h * 0.16); c.fillStyle = "#15803d"; c.beginPath(); c.ellipse((px + w / 2) * k, (y0 + h * 0.34) * k, w * 0.26 * k, h * 0.13 * k, -0.5, 0, TAU); c.fill();
      c.strokeStyle = "#dcfce7"; c.lineWidth = Math.max(1, 0.8 * k); c.beginPath(); c.moveTo((px + w * 0.3) * k, (y0 + h * 0.42) * k); c.lineTo((px + w * 0.7) * k, (y0 + h * 0.26) * k); c.stroke();
      txt(c, main ? "ЦАЙ" : "НАЙРЛАГА", (px + w / 2) * k, (y0 + h * 0.66) * k, { f: F(Math.max(10, (main ? 0.16 : 0.07) * Math.min(w, h) * k), 800), c: "#f0fdf4", a: "center", mw: w * k * 0.9 });
      txt(c, main ? "Ногоон цай · 20 уут" : "Ногоон цайны навч 100 %", (px + w / 2) * k, (y0 + h * 0.8) * k, { f: F(Math.max(9, 0.055 * Math.min(w, h) * k), 700), c: "#14532d", a: "center", mw: w * k * 0.9 });
      if (!main) { c.fillStyle = "rgba(20,83,45,0.35)"; for (let i = 0; i < 4; i++) R(px + w * 0.12, y0 + h * (0.06 + i * 0.035), w * (0.76 - i * 0.1), h * 0.012); }
    }
    c.fillStyle = "rgba(20,83,45,0.3)"; for (const [px, w] of [[x[1], b], [x[3], b2]]) for (let i = 0; i < 5; i++) R(px + w * 0.15, y0 + h * (0.12 + i * 0.05), w * 0.7, h * 0.012);
    const B = bc, pr = B.pr, bar = (BAR[P.barc] || BAR.black)[0]; // EAN-13: доод баруун дөрөвний нэгт (GS1-ийн зөвлөмж)
    const cx = clamp(pr.x + pr.w - QM - B.sw / 2, pr.x + B.sw / 2, pr.x + pr.w - B.sw / 2), cy = clamp(pr.y + pr.h - QM - B.sh / 2, pr.y + B.sh / 2, pr.y + pr.h - B.sh / 2);
    c.save(); c.translate(cx * k, cy * k); if (B.ld) c.rotate(-Math.PI / 2); c.fillStyle = sp; c.fillRect(-B.Ws / 2 * k, -B.Hs / 2 * k, B.Ws * k, B.Hs * k); c.fillStyle = bar;
    for (let i = 0; i < 95; i++) if (mods[i] === "1") { const gd = i < 3 || (i >= 45 && i < 50) || i >= 92, hh = B.hb + (gd ? 1.65 * B.M2 : 0); c.fillRect((-B.Ws / 2 + (11 + i) * B.Xm) * k, -B.Hs / 2 * k, Math.max(0.6, B.Xm * k), hh * k); }
    c.font = `600 ${Math.max(6, 2.75 * B.M2 * k)}px ui-monospace, Consolas, monospace`; c.textBaseline = "bottom"; c.textAlign = "center"; const ty = B.Hs / 2 * k;
    c.fillText(String(gt[0]), (-B.Ws / 2 + 6 * B.Xm) * k, ty); c.fillText(gt.slice(1, 7).join(""), (-B.Ws / 2 + (11 + 24) * B.Xm) * k, ty); c.fillText(gt.slice(7).join(""), (-B.Ws / 2 + (11 + 71) * B.Xm) * k, ty);
    c.restore(); dtex.needsUpdate = true;
  }
  const mon = monitor(X, 3.9, 2.4, 4.6, -1.5, -0.35);
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H, { a, b, b2, h, tk, tf, df, y0 } = G, x = G.xs; c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, H);
    txt(c, `RTE задаргаа ${G.L}×${G.W}×${G.D} мм, зузаан ${+P.t} мм`, 16, 22, { f: F(19, 800), mw: 500 });
    const s = Math.min(470 / G.BWd, (H - 70) / G.BH), ox = 16, oy = 44, Rr = (x0, yy, w, hh) => c.strokeRect(ox + x0 * s, oy + yy * s, w * s, hh * s);
    c.strokeStyle = "#dc2626"; c.lineWidth = 1.6; for (const r of [[0, y0, G.BWd, h], [x[2], y0 - tk - tf, a, tk + tf], [x[0], y0 + h, a, tk + tf], [x[1], y0 - df, b, df], [x[1], y0 + h, b, df], [x[3], y0 - df, b2, df], [x[3], y0 + h, b2, df]]) Rr(...r);
    c.strokeStyle = "#2563eb"; c.setLineDash([6, 4]); c.beginPath(); const Lm = (x1, y1, x2, y2) => { c.moveTo(ox + x1 * s, oy + y1 * s); c.lineTo(ox + x2 * s, oy + y2 * s); };
    for (const xx of [x[1], x[2], x[3], x[4]]) Lm(xx, y0, xx, y0 + h); Lm(x[2], y0, x[2] + a, y0); Lm(x[2], y0 - tk, x[2] + a, y0 - tk); Lm(x[0], y0 + h, a, y0 + h); Lm(x[0], y0 + h + tk, a, y0 + h + tk);
    Lm(x[1], y0, x[1] + b, y0); Lm(x[1], y0 + h, x[1] + b, y0 + h); Lm(x[3], y0, x[3] + b2, y0); Lm(x[3], y0 + h, x[3] + b2, y0 + h); c.stroke(); c.setLineDash([]);
    const gx0 = ox + G.BWd * s * 0.5, gy0 = oy + G.BH * s + 16; txt(c, P.grain === "h" ? "↔ ширхэг: биеийн нугалаастай перпендикуляр" : "↕ ширхэг: биеийн нугалаастай параллель", Math.min(gx0, 250), Math.min(gy0, H - 14), { f: F(16, 700), c: P.grain === "h" ? "#15803d" : "#b91c1c", a: "center", mw: 480 });
    const ns = nesting(P.sheet), sx = 560, sy = 40, sw = 210, s2 = Math.min(sw / ns.Sw, 250 / ns.Sh); c.fillStyle = "#e2e8f0"; c.fillRect(sx, sy, ns.Sw * s2, ns.Sh * s2); c.fillStyle = "#94a3b8"; c.fillRect(sx, sy + (ns.Sh - GRIP) * s2, ns.Sw * s2, GRIP * s2);
    c.strokeStyle = "#0f766e"; c.lineWidth = 1.2; const bw = (ns.rot ? G.BH : G.BWd) * s2, bh = (ns.rot ? G.BWd : G.BH) * s2, pt = (G.BH - G.tf) * s2;
    for (let i = 0; i < ns.cols; i++) for (let j = 0; j < ns.rws; j++) { const xx = sx + MRG * s2 + (ns.rot ? j * pt : i * bw), yy = sy + MRG * s2 + (ns.rot ? i * bh : j * pt); c.strokeRect(xx, yy, ns.rot ? G.BH * s2 : bw, ns.rot ? bh : G.BH * s2); }
    kv(c, [["Хуудас", SHN[P.sheet]], ["Блок / хуудас", String(ns.n)], ["Ашиглалт", nf(ns.y * 100, 1) + " %"], ["Нугалааны урт", nf(G.crease, 0) + " мм"]], sx + sw + 18, 54, W - sx - sw - 34, 30, 17);
    const B = bc, ok = (q) => q ? "#15803d" : "#b91c1c"; c.fillStyle = "#0f172a"; rr(c, 560, 310, W - 576, H - 322, 12); c.fill();
    txt(c, B.grade, 610, 380, { f: F(76, 800), c: B.g >= 2 ? "#4ade80" : "#f87171", a: "center" }); txt(c, "ISO/IEC 15416", 610, 432, { f: F(15, 600), c: "#94a3b8", a: "center" });
    const kc = (v) => v === "#15803d" ? "#4ade80" : "#f87171";
    [["GTIN-13", gt.join("")], ["X / томруулга", `${nf(B.Xm, 3)} мм / ${+P.mag} %`, kc(ok(B.magOk))], ["Тэмдэг (чөлөөт бүстэй)", `${nf(B.Ws, 1)} × ${nf(B.Hs, 1)} мм`], [B.pr.n, `${nf(B.pr.w, 0)} × ${nf(B.pr.h, 0)} мм`, kc(ok(B.fits))],
      ["SC = R_s − R_b", `${nf(B.SC * 100, 0)} %`, kc(ok(B.g >= 2))], ["Тайралт (truncation)", B.truncOk ? "үгүй" : `${+P.trunc} %`, kc(ok(B.truncOk))]].forEach(([k2, v, cl], i) => { const y = 330 + i * 34; txt(c, k2, 680, y, { f: F(16, 600), c: "#94a3b8", mw: 170 }); txt(c, v, W - 28, y, { f: F(17, 800), c: cl || "#e2e8f0", a: "right", mw: 170 }); });
    mon.refresh();
  }
  function setChart() {
    if (P.cv === "scan") { X.bars(null); const B = bc, Rs = B.Rs, Rb = B.Rb, md = "0".repeat(11) + mods + "0".repeat(7), sg = 0.35, pts = [];
      for (let q = 0; q < 113 * 4; q++) { const xm = (q + 0.5) / 4; let cov = 0; for (let j = Math.max(0, Math.floor(xm - 2)); j <= Math.min(112, Math.ceil(xm + 2)); j++) if (md[j] === "1") cov += Phi((j + 1 - xm) / sg) - Phi((j - xm) / sg); pts.push([+xm.toFixed(2), +((Rs - (Rs - Rb) * cov) * 100).toFixed(2)]); }
      X.chartCfg({ x: "Модуль (X)", y: "Ойлт R, %", type: "line", series: [{ n: "Сканы ойлтын профиль (670 нм)", c: "#0f172a" }], xr: [0, 113], yr: [0, 100], logy: false, lines: [{ y: +((Rs + Rb) / 2 * 100).toFixed(1), n: "GT", c: "#dc2626" }, { y: +(Rs * 100).toFixed(1), n: "R_max", c: "#16a34a" }, { y: +(Rb * 100).toFixed(1), n: "R_min", c: "#2563eb" }] }); X.plotSet(0, pts); return; }
    X.chartCfg({ x: "Хуудасны хэмжээ", y: "Цаасны ашиглалт, %", type: "line", series: [{ n: "Ашиглалт" }], xr: null, yr: null, logy: false, lines: [] });
    X.bars(Object.keys(SHEETS).map((k) => { const ns = nesting(k); return [`${SHN[k]} (${ns.n})`, +nf(ns.y * 100, 1), k === P.sheet ? "#dc2626" : "#0f766e"]; }));
  }
  function all(rebuild) { geom(); barcode(); if (rebuild) build3d(); drawDie(); drawMon(); setChart(); }
  function verdict() {
    const B = bc, ns = nesting(P.sheet), ok = [B.fits, B.g >= 2, B.magOk && B.truncOk, P.grain === "h", ns.y >= 0.5], n = ok.filter(Boolean).length, m = (q) => q ? "✓" : "✗";
    X.result(`<b>Оноо ${n}/5.</b> Баркод ${B.pr.loc} ${B.ld ? "шат (ladder)" : "хашаа (picket fence)"} чиглэлээр ${B.fits ? "чөлөөт бүстэйгээ багтана ✓" : "багтахгүй ✗ — эргүүлэх, самбар солих эсвэл томруулгыг (≥ 80 %) бууруулах"}; тодрол SC ${nf(B.SC * 100, 0)} % → зэрэг <b>${B.grade}</b> ${m(ok[1])}${B.Rb > 0.5 ? " (улаан бэх 670 нм-т цагаан мэт)" : ""}; томруулга ${+P.mag} %, тайралт ${B.truncOk ? "үгүй" : "байгаа"} ${m(ok[2])}; ширхэгийн чиглэл ${m(ok[3])}; ${SHN[P.sheet]} хуудсанд ${ns.n} блок, ашиглалт ${nf(ns.y * 100, 1)} % ${m(ok[4])}.`);
  }

  const I = {
    title: "Сав баглаа боодлын график дизайн: хайрцагны задаргаа, эвхэлт, байршуулалт ба GS1 баркод",
    goal: "Урвуу хавчих тагтай (RTE) эвхдэг хайрцагны дотоод хэмжээ L × W × D ба картоны зузаанаар <b>задаргаа (dieline)</b>-ны самбаруудыг тооцож 3D-ээр <b>эвхэх</b>; хэвлэх хуудсанд толгой-сүүлээр <b>байршуулж ашиглалт</b>-ыг харьцуулах; картоны <b>ширхэгийн чиглэл</b>-ийг сонгох; <b>EAN-13</b>-ийг GS1-ийн дүрмээр кодлож самбарт <b>чөлөөт бүс</b>-тэй нь багтаах, бар ба дэвсгэрийн өнгөөр <b>ISO/IEC 15416</b>-ийн тодролын зэргийг тогтоох.",
    kit: ["Задаргааны CAD (ECMA тагтай хайрцгийн загвар)", "Картон GC2, 0.25–0.8 мм", "Хэвлэх хуудас B2, B1, 720×1020", "EAN-13 үүсгэгч, GS1 Монгол (865) угтвартай GTIN", "Баркод шалгагч (670 нм, ISO/IEC 15416)"],
    theory: "<p><b>Задаргаа:</b> самбарын өргөнд картоны зузааны нэмэгдэл: нүүр/ар L + t, хажуу W + t, хаах хажуу W + 0.5t; биеийн өндөр D + t; таг W + t, хавчих хэл ≈ 15 мм, тоосны хаалт ≈ 0.85W, цавуун хэл 14 мм (сургалтын утга). <b>RTE</b>: дээд таг ар самбараас, доод таг нүүр самбараас эсрэг талд эвхэгдэнэ.</p>" +
      "<p><b>Байршуулалт:</b> ашиглах талбай = хуудас − 2·8 мм зах − 12 мм баригч; толгой-сүүлээр ээлжлэн эргүүлэхэд хавчих хэл шургалдаж мөрийн алхам BH − хэлний урт болно. Ашиглалт = n·A<sub>блок</sub>/A<sub>хуудас</sub>. <b>Ширхэг:</b> картоны ширхэг биеийн гол нугалаастай перпендикуляр (хайрцгийг тойрсон) байхад хананы хөшүүн чанар, товойлтын эсэргүүцэл сайн.</p>" +
      "<p><b>EAN-13 (GS1 General Specifications):</b> 95 модуль = 3 + 6×7 + 5 + 6×7 + 3; эхний цифр зүүн 6 цифрийн L/G паритетыг тодорхойлно; шалгах цифр — 3, 1 жингийн нийлбэрийн 10-ын модулиар. 100 %-д X = 0.33 мм, чөлөөт бүс зүүн 11X, баруун 7X, тэмдэг 37.29 × 25.93 мм; томруулга 80–200 %; жижиглэн худалдаанд тайрахыг (truncation) хориглоно.</p>" +
      "<p><b>Тодрол (ISO/IEC 15416):</b> сканнер 670 нм улаан гэрэлтэй; SC = R<sub>max</sub> − R<sub>min</sub>: A ≥ 70 %, B ≥ 55 %, C ≥ 40 %, D ≥ 20 %; R<sub>min</sub> ≤ 0.5·R<sub>max</sub>. Улаан, улбар шар бар улаан гэрэлд цагаан мэт ойж уншигдахгүй; GS1-ийн жижиглэн худалдааны шаардлага ≥ C (1.5/06/670).</p>",
    safety: "Хэвлэх хэвний (die) хурц хутга, нугалах шугамыг зөвхөн хамгаалалтын бээлийтэй барина; задаргааны дээжийг хайчлах хутгаар зүсэхдээ төмөр шугам, зүсэх дэвсгэр ашиглана; хүнсний савлагаанд хүнстэй харьцах зөвшөөрөлтэй бэх, лак, цавуу сонгоно.",
    steps: ["Дотоод хэмжээ, зузааныг оруулж задаргааг тооцно", "Хайрцгийг 3D-ээр эвхэж самбаруудыг шалгана", "Хуудсанд байршуулж ашиглалтыг харьцуулна", "Ширхэгийн чиглэлийг сонгоно", "EAN-13-ийн самбар, чиглэл, томруулгыг тохируулна", "Бар/дэвсгэрийн өнгөөр тодролын зэргийг шалгаж дүгнэнэ"],
    params: [
      { k: "L", n: "Урт L (нүүр)", u: "мм", min: 30, max: 150, step: 1, v: 70 },
      { k: "W", n: "Өргөн W (хажуу)", u: "мм", min: 20, max: 80, step: 1, v: 40 },
      { k: "D", n: "Өндөр D", u: "мм", min: 60, max: 200, step: 1, v: 120 },
      { k: "t", n: "Картоны зузаан t", u: "мм", min: 0.25, max: 0.8, step: 0.05, v: 0.45 },
      { k: "sheet", n: "Хэвлэх хуудас", opts: Object.keys(SHEETS).map((k) => [k, SHN[k]]), v: "B1" },
      { k: "grain", n: "Картоны ширхэг", opts: [["v", "Биеийн нугалаастай параллель"], ["h", "Биеийн нугалаастай перпендикуляр"]], v: "v" },
      { k: "bpan", n: "Баркодын самбар", opts: [["side", "Хажуу самбар"], ["back", "Ар самбар"], ["bottom", "Ёроолын таг"]], v: "side" },
      { k: "orient", n: "Баркодын чиглэл", opts: [["fence", "Хашаа (бар босоо)"], ["ladder", "Шат (бар хэвтээ)"]], v: "fence" },
      { k: "mag", n: "Томруулга", u: "%", min: 70, max: 200, step: 5, v: 100 },
      { k: "trunc", n: "Барын өндөр (тайралт)", u: "%", min: 50, max: 100, step: 5, v: 100 },
      { k: "barc", n: "Барын өнгө", opts: Object.keys(BAR).map((k) => [k, BAR[k][2]]), v: "black" },
      { k: "spc", n: "Дэвсгэр (хайрцагны үндсэн өнгө)", opts: Object.keys(SPC).map((k) => [k, SPC[k][2]]), v: "white" },
      { k: "cv", n: "График", opts: [["yield", "Хуудасны ашиглалт"], ["scan", "Сканы ойлтын профиль"]], v: "yield" },
    ],
    actions: [{ k: "fold", n: "Эвхэх / задлах", pri: true, icon: "play" }, { k: "nest", n: "Хуудсанд байршуулах", icon: "search" }, { k: "scan", n: "Баркод шалгах", icon: "eye" }, { k: "chk", n: "Савлагааг шалгах", icon: "check" }, { k: "new", n: "Шинэ GTIN", icon: "shuffle" }],
    chart: { x: "Хуудасны хэмжээ", y: "Цаасны ашиглалт, %", type: "line", series: [{ n: "Ашиглалт" }] },
    cols: ["Алхам", "Хэмжээ / хуудас", "Блок, мм", "Тоо / зэрэг", "Ашиглалт, %", "Тайлбар"],
    view: { pos: [0.6, 7.4, 12.4], target: [0.4, 0.8, -0.2] },
    reset() { seed = newSeed(); gt = gtin(); mods = ean(gt); fold = 0; tgt = 0; all(true); X.result(null); },
    onParam(k) {
      if (k === "cv") { setChart(); return; }
      const re = k === "L" || k === "W" || k === "D" || k === "t"; all(re);
      if (re) X.step(0); if (k === "sheet") X.step(2); if (k === "grain") X.step(3); if (["bpan", "orient", "mag", "trunc"].includes(k)) X.step(4); if (k === "barc" || k === "spc") X.step(5);
    },
    onAction(k) {
      if (k === "fold") { toggle(); X.step(1); }
      else if (k === "nest") { for (const s of Object.keys(SHEETS)) { const ns = nesting(s); X.row(["Байршуулалт", SHN[s], `${nf(G.BWd, 0)} × ${nf(G.BH, 0)}`, `${ns.n} (${ns.cols}×${ns.rws}${ns.rot ? ", эргүүлсэн" : ""})`, +nf(ns.y * 100, 1), s === P.sheet ? "сонгосон" : ""]); } X.setParam("cv", "yield"); setChart(); X.step(2); }
      else if (k === "scan") { const B = bc; X.row(["Баркод", `${B.pr.n}, ${B.ld ? "шат" : "хашаа"}`, `${nf(B.sw, 1)} × ${nf(B.sh, 1)}`, `${B.grade} (SC ${nf(B.SC * 100, 0)} %)`, "—", B.ok ? "GS1 шаардлага хангасан" : [!B.fits && "багтахгүй", B.g < 2 && "тодрол сул", !B.magOk && "томруулга 80–200 % биш", !B.truncOk && "тайрсан"].filter(Boolean).join(", ")]); X.setParam("cv", "scan"); setChart(); X.step(4); X.step(5); }
      else if (k === "chk") { X.row(["Шалгалт", `${G.L}×${G.W}×${G.D} мм, t ${+P.t}`, `${nf(G.BWd, 0)} × ${nf(G.BH, 0)}`, bc.grade, +nf(nesting(P.sheet).y * 100, 1), P.grain === "h" ? "ширхэг зөв" : "ширхэгийг эргүүл"]); verdict(); X.step(3); }
      else if (k === "new") { seed = newSeed(); gt = gtin(); mods = ean(gt); drawDie(); drawMon(); setChart(); }
    },
    tick(dt) { if (Math.abs(fold - tgt) < 1e-4) return; const d = clamp(fin(dt), 0, 0.05) / 3.2; fold = tgt > fold ? Math.min(tgt, fold + d) : Math.max(tgt, fold - d); applyFold(); },
    read() { const ns = nesting(P.sheet); return [["Задаргаа (блок)", `${nf(G.BWd, 0)} × ${nf(G.BH, 0)}`, "мм"], ["Блокийн талбай", nf(G.area / 100, 0), "см²"], ["Хуудсанд / ашиглалт", `${ns.n} / ${nf(ns.y * 100, 1)} %`], ["GTIN-13", gt.join("")], ["Баркодын зэрэг", `${bc.grade} (SC ${nf(bc.SC * 100, 0)} %)`], ["Эвхэлт", nf(fold * 100, 0), "%"]]; },
    busy: () => Math.abs(fold - tgt) > 1e-4,
    snap: () => ({ seed, tgt, f: +fold.toFixed(3) }),
    load(s) {
      if (!s) return; const sd = (+s.seed >>> 0) || seed; if (sd !== seed) { seed = sd; gt = gtin(); mods = ean(gt); drawDie(); drawMon(); setChart(); }
      tgt = s.tgt ? 1 : 0; const f = nv(s.f, 0, 1, fold); if (Math.abs(f - fold) > 0.02) { fold = f; applyFold(); }
    },
    dispose() { for (const g of geos) g.dispose(); disposeAll(own2); },
  };
  return I;
};

/* ======================= illus — давхарга, холих горим, гэрэл-сүүдэр, бийр ======================= */
M.illus = (X) => {
  const P = X.p, own2 = [], N = 160, PS = 57, CXp = 80, CYp = 64, PSI = 20 * RAD;
  const MODES = [["normal", "Хэвийн (normal)"], ["multiply", "Үржүүлэх (multiply)"], ["screen", "Дэлгэц (screen)"], ["overlay", "Давхарлах (overlay)"], ["soft", "Зөөлөн гэрэл (soft light)"], ["hard", "Хатуу гэрэл (hard light)"], ["dodge", "Өнгө тодруулах (color dodge)"], ["burn", "Өнгө харлуулах (color burn)"], ["add", "Шугаман тодруулах (add)"]], MK = MODES.map((m) => m[0]);
  const LAY = [["sh", "Сүүдэр (биеийн ба унах)"], ["lt", "Гэрлийн тал"], ["rf", "Ойсон гэрэл"], ["hl", "Гялбаа (highlight)"], ["ao", "Хүрэлцэх сүүдэр (AO)"]], LK = LAY.map((l) => l[0]);
  const DEF = { sh: ["normal", 70], lt: ["normal", 35], rf: ["normal", 0], hl: ["normal", 60], ao: ["normal", 0] };
  const REC = { sh: ["multiply", 80], lt: ["screen", 20], rf: ["screen", 25], hl: ["dodge", 75], ao: ["multiply", 50] };
  const STC = { cool: [74, 90, 140], neutral: [86, 86, 86], warm: [112, 76, 60] }, LCOL = { lt: [255, 231, 194], rf: [224, 150, 104], hl: [255, 250, 236], ao: [58, 48, 48] };
  const ALB = [210, 105, 30], GRD = [207, 198, 184], WAL = [230, 225, 216], LC = [1.0, 0.88, 0.72], AMB = [0.42, 0.58, 1.0], BNC = [0.9, 0.72, 0.55];
  const ly = {}; for (const k of LK) ly[k] = DEF[k].slice();
  let geo = null, ref = null, pnt = null, met = null, rip = null;
  const [pcv, pc] = canvas(N, N), [rcv, rc] = canvas(N, N), [dcv, dc] = canvas(N, N), pid = pc.createImageData(N, N), rid = rc.createImageData(N, N), did = dc.createImageData(N, N), ptex = ctex(pcv); own2.push(ptex);

  /* ---- 3D: натюрморт (бөмбөрцөг, ширээ, чиглэлт гэрэл), зургийн самбар (таблет), дэлгэц ---- */
  const SX = -3.0, SY = 0.86 + 0.6, SZ = -0.8;
  X.add(X.rbox(3.6, 0.84, 2.6, 0.06, "#8b5a2b", { r: 0.6 }), SX, 0, SZ); const cloth = X.box(3.4, 0.02, 2.4, "#f5f5f4", { r: 0.95 }); X.add(cloth, SX, 0.84, SZ); cloth.receiveShadow = true;
  const smat = own(X, "#d2691e", { r: 0.55 }); own2.push(smat); const ball = new T.Mesh(new T.SphereGeometry(0.6, 48, 32), smat); ball.position.set(SX, SY, SZ); ball.castShadow = true; X.g.add(ball); own2.push(ball.geometry); X.tag(ball, "Натюрморт: бөмбөрцөг (albedo #D2691E)");
  const lamp = new T.Group(); X.g.add(lamp); const hg = new T.CylinderGeometry(0.1, 0.26, 0.4, 24, 1, true); hg.rotateX(-Math.PI / 2); own2.push(hg);
  const head = new T.Mesh(hg, X.mat("#1f2937", { m: 0.5, r: 0.4, side: 2 })); lamp.add(head); const bulb = X.sphere(0.09, "#fff7e0", { e: "#ffe9b0", ei: 2 }); bulb.position.z = 0.12; head.add(bulb);
  const pole = X.cyl(0.03, 0.03, 1, "#64748b", { m: 0.7 }); X.g.add(pole);
  const spot = new T.SpotLight(X.col("#ffe9c9"), 1.3, 14, 0.5, 0.55, 1.2); spot.castShadow = !isLowG(); spot.shadow.mapSize.set(1024, 1024); spot.target.position.set(SX, SY, SZ); X.g.add(spot, spot.target);
  X.add(X.rbox(3.2, 0.08, 2.1, 0.06, "#18181b", { r: 0.5 }), 1.4, 0, 1.4, -0.1); const pad = flat(X, 1.62, 1.62, basic(ptex), 1.55, 0.085, 1.4, -0.1); own2.push(pad.material, pad.geometry); X.tag(pad, "Зургийн таблет — давхаргуудыг нэгтгэсэн зураг");
  const sty = X.cyl(0.035, 0.02, 1.3, "#e5e7eb", { m: 0.3 }); sty.rotation.z = Math.PI / 2; sty.rotation.y = 0.4; X.add(sty, 0.4, 0.12, 2.2);
  const mon = monitor(X, 4.2, 2.6, 3.9, -1.5, -0.3);
  function isLowG() { return innerWidth < 760 || (navigator.deviceMemory || 8) < 4; }
  const lightDir = () => { const az = +P.az * RAD, el = +P.el * RAD; return [Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)]; };
  function placeLamp() { const l = lightDir(), d = 2.6, x = SX + l[0] * d, y = SY + l[1] * d, z = SZ + l[2] * d; lamp.position.set(x, y, z); head.lookAt(SX, SY, SZ); spot.position.set(x, y, z); pole.position.set(x, 0, z); pole.scale.y = Math.max(0.05, y - 0.2); }

  /* ---- пикселийн геометр ба лавлагаа (физик загвар) ---- */
  const lin = (c) => c.map(s2l), enc = (v) => clamp(l2s(v), 0, 255) / 255, Lof = (r, g, b) => { const Y = 0.2126 * s2l(r * 255) + 0.7152 * s2l(g * 255) + 0.0722 * s2l(b * 255); return Y > 216 / 24389 ? 116 * Math.cbrt(Y) - 16 : 24389 / 27 * Y; };
  function geometry() {
    const l = lightDir(), cp = Math.cos(PSI), sp = Math.sin(PSI), hv = [l[0], l[1] + sp, l[2] + cp], hn = Math.hypot(...hv), h = hv.map((v) => v / hn);
    geo = { t: new Uint8Array(N * N), ndl: new Float32Array(N * N), ndh: new Float32Array(N * N), ny: new Float32Array(N * N), sh: new Float32Array(N * N), ao: new Float32Array(N * N), l };
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const q = j * N + i, X2 = (i + 0.5 - CXp) / PS, Y2 = (CYp - j - 0.5) / PS, r2 = X2 * X2 + Y2 * Y2;
      if (r2 < 1) { const Zc = Math.sqrt(1 - r2), n = [X2, Y2 * cp + Zc * sp, -Y2 * sp + Zc * cp]; geo.t[q] = 2; geo.ndl[q] = n[0] * l[0] + n[1] * l[1] + n[2] * l[2]; geo.ndh[q] = Math.max(0, n[0] * h[0] + n[1] * h[1] + n[2] * h[2]); geo.ny[q] = n[1]; geo.ao[q] = Math.pow(Math.max(0, -n[1]), 6); continue; }
      const gz = (-cp - Y2) / sp;
      if (gz < -3.2) { geo.t[q] = 0; geo.ndl[q] = l[2]; continue; }
      geo.t[q] = 1; geo.ndl[q] = l[1]; const g = [X2, -1, gz], gl = g[0] * l[0] + g[1] * l[1] + g[2] * l[2], tt = -gl;
      if (tt > 0) { const dd = Math.sqrt(Math.max(0, X2 * X2 + 1 + gz * gz - tt * tt)), soft = 0.05 + 0.07 * tt; geo.sh[q] = 1 - sstep(1 - soft, 1 + soft, dd); }
      geo.ao[q] = Math.exp(-(X2 * X2 + gz * gz) / 0.1);
    }
  }
  function reference() {
    const g = geo, a = lin(ALB), gr = lin(GRD), wl = lin(WAL), out = new Float32Array(N * N * 3), I0 = 1.3, Ka = 0.32;
    for (let q = 0; q < N * N; q++) { let c;
      if (g.t[q] === 2) { const d = Math.max(0, g.ndl[q]), ny = g.ny[q], sp = 0.45 * Math.pow(g.ndh[q], 40), am = Ka * (0.55 + 0.45 * ny) * (1 - 0.6 * g.ao[q]), bn = 0.35 * Math.max(0, -ny);
        c = [0, 1, 2].map((k) => a[k] * (LC[k] * I0 * d + AMB[k] * am + BNC[k] * bn) + LC[k] * sp); }
      else if (g.t[q] === 1) { const d = Math.max(0, g.ndl[q]) * (1 - g.sh[q]); c = [0, 1, 2].map((k) => gr[k] * (LC[k] * I0 * d + AMB[k] * Ka * (1 - 0.7 * g.ao[q]))); }
      else { const d = Math.max(0, g.ndl[q]) * 0.85; c = [0, 1, 2].map((k) => wl[k] * (LC[k] * I0 * d + AMB[k] * Ka)); }
      out[q * 3] = enc(c[0]); out[q * 3 + 1] = enc(c[1]); out[q * 3 + 2] = enc(c[2]); }
    ref = out;
  }
  // W3C Compositing and Blending Level 1 — B(Cb, Cs)
  function bl(m, b, s) {
    switch (m) {
      case "multiply": return b * s; case "screen": return b + s - b * s; case "overlay": return b <= 0.5 ? 2 * b * s : 1 - 2 * (1 - b) * (1 - s); case "hard": return s <= 0.5 ? 2 * b * s : 1 - 2 * (1 - b) * (1 - s);
      case "soft": if (s <= 0.5) return b - (1 - 2 * s) * b * (1 - b); return b + (2 * s - 1) * ((b <= 0.25 ? ((16 * b - 12) * b + 4) * b : Math.sqrt(b)) - b);
      case "dodge": return b <= 0 ? 0 : s >= 1 ? 1 : Math.min(1, b / (1 - s)); case "burn": return b >= 1 ? 1 : s <= 0 ? 0 : 1 - Math.min(1, (1 - b) / s); case "add": return Math.min(1, b + s); default: return s;
    }
  }
  function paint() {
    const g = geo, hard = +P.hard / 100, s = lerp(0.35, 0.03, hard), ex = lerp(20, 80, hard), out = new Float32Array(N * N * 3), sc = (STC[P.stint] || STC.neutral).map((v) => v / 255);
    const col = { sh: sc, lt: LCOL.lt.map((v) => v / 255), rf: LCOL.rf.map((v) => v / 255), hl: LCOL.hl.map((v) => v / 255), ao: LCOL.ao.map((v) => v / 255) }, base = [ALB, GRD, WAL].map((c) => c.map((v) => v / 255));
    for (let q = 0; q < N * N; q++) {
      const t = g.t[q], c = (t === 2 ? base[0] : t === 1 ? base[1] : base[2]).slice(), d = g.ndl[q], m = {};
      if (t === 2) { const shd = 1 - sstep(-s, s, d); m.sh = Math.max(shd, 0.75 * Math.pow(1 - clamp(d, 0, 1), 1.5)); m.lt = sstep(0.3, 1, d); m.rf = Math.max(0, -g.ny[q]) * shd; m.hl = Math.pow(g.ndh[q], ex); m.ao = g.ao[q]; }
      else if (t === 1) { m.sh = g.sh[q]; m.ao = 0.9 * g.ao[q]; }
      for (const k of LK) { const a = (m[k] || 0) * ly[k][1] / 100; if (a <= 0) continue; for (let ch = 0; ch < 3; ch++) c[ch] = lerp(c[ch], bl(ly[k][0], c[ch], col[k][ch]), a); }
      out[q * 3] = c[0]; out[q * 3 + 1] = c[1]; out[q * 3 + 2] = c[2];
    }
    pnt = out;
  }
  function metrics() {
    let se = 0, n = 0, zs = 0, zn = 0; const bS = [0, 0, 0, 0], aS = [0, 0], cS = [0, 0], gP = [0, 0, 0, 0], gR = [0, 0], gC = [0, 0, 0, 0];
    for (let q = 0; q < N * N; q++) { const t = geo.t[q]; if (!t) continue; const i = q * 3, Lr = Lof(ref[i], ref[i + 1], ref[i + 2]), Lp = Lof(pnt[i], pnt[i + 1], pnt[i + 2]); se += (Lr - Lp) ** 2; n++;
      if (t === 2) { zn++; if (clamp(Math.floor(Lr / 20), 0, 4) === clamp(Math.floor(Lp / 20), 0, 4)) zs++; const d = geo.ndl[q];
        if (d < -0.2 || d > 0.4) { const lr = rgbLab([ref[i] * 255, ref[i + 1] * 255, ref[i + 2] * 255]), lp = rgbLab([pnt[i] * 255, pnt[i + 1] * 255, pnt[i + 2] * 255]), k = d < 0 ? 0 : 2; bS[k] += lr[2]; bS[k + 1] += lp[2]; cS[k / 2]++; if (!k) { aS[0] += lr[1]; aS[1] += lp[1]; } } }
      else { const k = geo.sh[q] > 0.6 ? 0 : 2; gP[k] += Lp; gP[k + 1]++; gR[k / 2] += Lr;
        if (!k) { const lr = rgbLab([ref[i] * 255, ref[i + 1] * 255, ref[i + 2] * 255]), lp = rgbLab([pnt[i] * 255, pnt[i + 1] * 255, pnt[i + 2] * 255]); gC[0] += lr[1] - lp[1]; gC[1] += lr[2] - lp[2]; } } }
    const s0 = Math.max(1, cS[0]), s1 = Math.max(1, cS[1]), dbR = bS[0] / s0 - bS[2] / s1, dbP = bS[1] / s0 - bS[3] / s1;
    const cast = gP[1] && gP[3] ? gP[2] / gP[3] - gP[0] / gP[1] : 0, castR = gP[1] && gP[3] ? gR[1] / gP[3] - gR[0] / gP[1] : 0;
    met = { rmse: Math.sqrt(se / Math.max(1, n)), zone: zn ? zs / zn : 0, dbR, dbP, dab: Math.hypot((aS[0] - aS[1]) / s0, (bS[0] - bS[1]) / s0), dabC: gP[1] ? Math.hypot(gC[0], gC[1]) / gP[1] : 0, cast, castR };
  }
  function ripple(spc, hard) { // бийрийн ул мөрийн ирмэг дээрх (0.6R) хамрах хэмжээний долгион
    const R = 0.5, sp = Math.max(0.02, spc / 100) * 2 * R, hh = hard / 100, fl = 0.6, y = 0.6 * R, x0 = 30 * sp; let mn = 1, mx = 0;
    for (let i = 0; i <= 40; i++) { const x = x0 + i / 40 * sp; let keep = 1; for (let k = Math.floor((x - R) / sp); k <= Math.ceil((x + R) / sp); k++) { const r = Math.hypot(x - k * sp, y); if (r < R) keep *= 1 - fl * (1 - sstep(hh * R * 0.999, R, r)); } const cv = 1 - keep; mn = Math.min(mn, cv); mx = Math.max(mx, cv); }
    return mx > 0 ? (mx - mn) / mx : 0;
  }
  function blit(id, cxx, data, diff) { for (let q = 0; q < N * N; q++) { let r, g, b; if (diff) { const i = q * 3, dL = geo.t[q] ? Lof(pnt[i], pnt[i + 1], pnt[i + 2]) - Lof(ref[i], ref[i + 1], ref[i + 2]) : 0, a = clamp(Math.abs(dL) / 20, 0, 1); r = dL > 0 ? 255 : 255 * (1 - a); b = dL < 0 ? 255 : 255 * (1 - a); g = 255 * (1 - a); } else { r = data[q * 3] * 255; g = data[q * 3 + 1] * 255; b = data[q * 3 + 2] * 255; } id.data[q * 4] = r; id.data[q * 4 + 1] = g; id.data[q * 4 + 2] = b; id.data[q * 4 + 3] = 255; } cxx.putImageData(id, 0, 0); }
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H; c.fillStyle = "#18181b"; c.fillRect(0, 0, W, H); c.imageSmoothingEnabled = true;
    txt(c, "Давхаргууд нэгтгэсэн зураг", 20, 24, { f: F(19, 800), c: "#e4e4e7" }); c.drawImage(pcv, 20, 44, 300, 300);
    txt(c, "Лавлагаа (Ламберт)", 340, 24, { f: F(17, 700), c: "#a1a1aa" }); c.drawImage(rcv, 340, 44, 150, 150); txt(c, "L* зөрүү (улаан — цайвар)", 340, 212, { f: F(15, 600), c: "#a1a1aa", mw: 170 }); c.drawImage(dcv, 340, 224, 150, 150);
    LAY.forEach(([k, n], i) => { const y = 44 + i * 46, sel = k === P.layer; c.fillStyle = sel ? "#1d4ed8" : "#27272a"; rr(c, 510, y, W - 526, 40, 8); c.fill(); txt(c, n, 524, y + 20, { f: F(17, 700), c: "#f4f4f5", mw: 230 }); txt(c, `${(MODES.find((m) => m[0] === ly[k][0]) || MODES[0])[1].split(" (")[0]} · ${ly[k][1]} %`, W - 26, y + 20, { f: F(16, 700), c: "#d4d4d8", a: "right", mw: 230 }); });
    const ok = (b) => b ? "#4ade80" : "#f87171", ck = checks();
    kv(c, [["L* RMSE", nf(met.rmse, 1), ok(ck[0])], ["Үнэ цэнийн бүсийн таарц", nf(met.zone * 100, 0) + " %", ok(ck[1])], ["Сүүдрийн өнгө Δa*b* (бие / унах)", `${nf(met.dab, 1)} / ${nf(met.dabC, 1)}`, ok(ck[2])], ["Унах сүүдэр ΔL* (зураг / лавл.)", `${nf(met.cast, 1)} / ${nf(met.castR, 1)}`, ok(ck[3])]], 510, 290, W - 530, 34, 17);
    const yb = 430, hb = H - yb - 16; c.fillStyle = "#f4f4f5"; c.fillRect(20, yb, W - 40, hb); txt(c, `Бийр: алхам ${+P.spacing} % · хатуулаг ${+P.hard} % · долгион ${nf((rip ?? 0) * 100, 1)} %`, 30, yb + 18, { f: F(17, 700), c: "#18181b", mw: W - 60 });
    const D = 44, step = Math.max(2, +P.spacing / 100 * D), hh = +P.hard / 100; let cnt = 0;
    for (let x = 50; x < W - 50 && cnt < 400; x += step, cnt++) { const y = yb + hb / 2 + 12 + Math.sin(x / 90) * hb * 0.18, gr = c.createRadialGradient(x, y, D / 2 * hh * 0.98, x, y, D / 2); gr.addColorStop(0, "rgba(30,64,175,0.6)"); gr.addColorStop(1, "rgba(30,64,175,0)"); c.fillStyle = gr; c.beginPath(); c.arc(x, y, D / 2, 0, TAU); c.fill(); }
    mon.refresh();
  }
  function setChart() {
    X.bars(null); const vert = P.cv === "vprof", ser = [[], []];
    for (let k = 0; k < N; k++) { const q = vert ? k * N + CXp : CYp * N + k, i = q * 3, xx = vert ? +((CYp - k) / PS).toFixed(3) : +((k - CXp) / PS).toFixed(3); ser[0].push([xx, +Lof(ref[i], ref[i + 1], ref[i + 2]).toFixed(1)]); ser[1].push([xx, +Lof(pnt[i], pnt[i + 1], pnt[i + 2]).toFixed(1)]); }
    X.chartCfg({ x: vert ? "Босоо байрлал (бөмбөрцгийн радиусаар)" : "Хэвтээ байрлал (бөмбөрцгийн радиусаар)", y: "L*", type: "line", series: [{ n: "Лавлагаа (Ламберт)", c: "#0f172a" }, { n: "Давхаргын зураг", c: "#ea580c" }], xr: null, yr: [0, 100], logy: false, lines: [] });
    X.plotSet(0, ser[0]); X.plotSet(1, ser[1]);
  }
  function all(light) { if (light || !geo) { geometry(); reference(); placeLamp(); blit(rid, rc, ref); } paint(); metrics(); rip = ripple(+P.spacing, +P.hard); blit(pid, pc, pnt); blit(did, dc, null, true); ptex.needsUpdate = true; drawMon(); setChart(); }
  const checks = () => [met.rmse < 7, met.zone >= 0.7, met.dab < 8 && met.dabC < 8, Math.abs(met.cast - met.castR) < 8, rip < 0.05];
  function syncLayerParams() { X.setParam("mode", ly[P.layer][0]); X.setParam("op", ly[P.layer][1]); }

  const I = {
    title: "Дижитал иллюстрац: давхарга, холих горим, гэрэл-сүүдрийн зохиомж ба бийр",
    goal: "Натюрморт (бөмбөрцөг, ширээ, чиглэлт гэрэл)-ыг дижитал зургаар зурахдаа <b>суурь өнгө + 5 давхарга</b> (сүүдэр, гэрлийн тал, ойсон гэрэл, гялбаа, хүрэлцэх сүүдэр)-ын <b>холих горим</b> ба тунгалаг байдлыг сонгож физик лавлагаатай (Ламберт + Блинн–Фонг) <b>L*-ийн RMSE</b>, үнэ цэнийн бүсийн таарц, сүүдрийн <b>өнгөний температур</b>-аар харьцуулах; бийрийн <b>алхам, хатуулаг</b>-аас ул мөрийн долгион хэрхэн хамаарахыг хэмжих.",
    kit: ["Зургийн таблет, үзэг (даралт мэдрэгчтэй)", "Растр зургийн программ (давхарга, холих горим)", "Натюрморт: бөмбөрцөг, цагаан даавуу, чиглэлт гэрэл", "Калибровк хийсэн дэлгэц (sRGB)"],
    theory: "<p><b>Гэрэл-сүүдрийн бүсүүд:</b> гялбаа, гэрлийн тал, хагас өнгө, терминатор (биеийн сүүдрийн хил), биеийн сүүдэр, ойсон гэрэл, хүрэлцэх сүүдэр, унах сүүдэр. Лавлагаа: L = ρ·(E·max(0, n·l) + A·(0.55 + 0.45n<sub>y</sub>) + B·max(0, −n<sub>y</sub>)) + k<sub>s</sub>·E·(n·h)<sup>40</sup>; гэрэл дулаан (≈ 3200 K), тэнгэрийн орчны гэрэл хүйтэн — сүүдэр хүйтэн өнгөтэй.</p>" +
      "<p><b>Холих горим (W3C Compositing and Blending Level 1):</b> үр дүн = (1 − α)·C<sub>b</sub> + α·B(C<sub>b</sub>, C<sub>s</sub>); multiply B = C<sub>b</sub>·C<sub>s</sub> (зөвхөн харлуулна — сүүдэрт), screen B = C<sub>b</sub> + C<sub>s</sub> − C<sub>b</sub>C<sub>s</sub> (зөвхөн цайруулна — гэрэлд), overlay — C<sub>b</sub> ≤ 0.5 үед multiply, эс бөгөөс screen; soft light, color dodge C<sub>b</sub>/(1 − C<sub>s</sub>) — гялбаанд, add — гэрэл нэмэх.</p>" +
      "<p><b>Үнэлгээ:</b> пиксел бүрийн CIELAB L*-ийн RMSE, 5 үнэ цэнийн бүсийн (notan, 20 L*-ийн алхам) таарц ≥ 70 %, биеийн ба унах сүүдрийн дундаж өнгөний зөрүү Δa*b* = √(Δa*² + Δb*²) < 8, унах сүүдрийн тодрол ΔL* лавлагаанаас ±8 дотор. Сүүдэр ба гэрлийн талын b*-ийн зөрүү сөрөг бол сүүдэр хүйтэн; саарал normal сүүдэр суурь өнгийг «бохир» болгож a*, b*-г алдагдуулна.</p>" +
      "<p><b>Бийр:</b> ул мөр нь D диаметртэй, хатуулаг h-тай мөрүүдийн дараалал, алхам s·D; хамрах хэмжээ 1 − Π(1 − f·a(r)). Алхам ≈ 25 %-иас их бол ирмэг «сувдан» долгионтой болно.</p>",
    safety: "Таблет, дэлгэцтэй удаан ажиллахад бугуйг саармаг байрлалд байлгаж, 45–60 мин тутам завсарлана (давтагдах ачааллын гэмтлээс сэргийлэх); натюрмортын гэрэлтүүлгийн чийдэн халдаг тул бүрхүүлд гар бүү хүргэ, утсыг замаас зайлуул.",
    steps: ["Гэрлийн азимут, өндрийг тохируулж лавлагааг ажиглана", "Сүүдрийн давхаргын горим, тунгалаг, өнгийг сонгоно", "Гэрэл, ойсон гэрэл, гялбааны давхаргыг тохируулна", "Хүрэлцэх ба унах сүүдрийг нэмнэ", "Бийрийн алхам, хатуулагийг туршина", "Лавлагаатай харьцуулж дүгнэнэ"],
    params: [
      { k: "az", n: "Гэрлийн азимут (0 — урдаас, −90 — зүүнээс)", u: "°", min: -150, max: 150, step: 5, v: -45 },
      { k: "el", n: "Гэрлийн өндөр", u: "°", min: 10, max: 80, step: 5, v: 40 },
      { k: "layer", n: "Засах давхарга", opts: LAY, v: "sh" },
      { k: "mode", n: "Холих горим", opts: MODES, v: "normal" },
      { k: "op", n: "Тунгалаг бус байдал", u: "%", min: 0, max: 100, step: 5, v: 70 },
      { k: "stint", n: "Сүүдрийн өнгө", opts: [["neutral", "Саармаг саарал"], ["cool", "Хүйтэн (хөх ягаан)"], ["warm", "Дулаан (хүрэн)"]], v: "neutral" },
      { k: "hard", n: "Бийрийн хатуулаг (ирмэг)", u: "%", min: 0, max: 100, step: 5, v: 50 },
      { k: "spacing", n: "Бийрийн алхам", u: "%", min: 5, max: 150, step: 5, v: 60 },
      { k: "cv", n: "График", opts: [["prof", "L* хэвтээ огтлол"], ["vprof", "L* босоо огтлол"]], v: "prof" },
    ],
    actions: [{ k: "render", n: "Нэгтгэж харьцуулах", pri: true, icon: "check" }, { k: "rec", n: "Мэргэжлийн тохиргоо", icon: "zap" }, { k: "brush", n: "Бийрийн тест", icon: "search" }, { k: "def", n: "Анхны давхаргууд", icon: "shuffle" }],
    chart: { x: "Хэвтээ байрлал", y: "L*", type: "line", series: [{ n: "Лавлагаа" }, { n: "Давхаргын зураг" }] },
    cols: ["Алхам", "Давхаргууд / бийр", "L* RMSE", "Бүсийн таарц, %", "Сүүдрийн Δa*b* (бие / унах)", "Үнэлгээ"],
    view: { pos: [0.6, 6.4, 12.8], target: [0.4, 1.2, -0.4] },
    reset() { for (const k of LK) ly[k] = DEF[k].slice(); syncLayerParams(); all(true); X.result(null); },
    onParam(k) {
      if (k === "cv") { setChart(); return; }
      if (k === "layer") { syncLayerParams(); drawMon(); return; }
      if (k === "mode") { if (MK.includes(P.mode) && ly[P.layer]) ly[P.layer][0] = P.mode; X.step(P.layer === "sh" ? 1 : 2); }
      if (k === "op") { if (ly[P.layer]) ly[P.layer][1] = nv(P.op, 0, 100, 0); X.step(P.layer === "ao" ? 3 : P.layer === "sh" ? 1 : 2); }
      if (k === "stint") X.step(1); if (k === "hard" || k === "spacing") X.step(4); if (k === "az" || k === "el") X.step(0);
      all(k === "az" || k === "el");
    },
    onAction(k) {
      if (k === "render") { const s = LK.map((q) => `${q}:${ly[q][0]} ${ly[q][1]}`).join(", "), ok = checks(), n = ok.filter(Boolean).length, m = (b) => b ? "✓" : "✗";
        X.row(["Нэгтгэх", s, +met.rmse.toFixed(2), +(met.zone * 100).toFixed(0), `${nf(met.dab, 1)} / ${nf(met.dabC, 1)}`, `${n}/5`]); X.step(5);
        X.result(`<b>Оноо ${n}/5.</b> L* RMSE ${nf(met.rmse, 1)} ${m(ok[0])}; үнэ цэнийн бүсийн таарц ${nf(met.zone * 100, 0)} % ${m(ok[1])}; биеийн/унах сүүдрийн өнгөний зөрүү Δa*b* ${nf(met.dab, 1)} / ${nf(met.dabC, 1)} ${m(ok[2])}${ok[2] ? "" : " — сүүдрийг хүйтэн өнгөөр multiply хий"} (сүүдэр−гэрлийн Δb*: лавлагаа ${nf(met.dbR, 1)}, зураг ${nf(met.dbP, 1)}); унах сүүдрийн тодрол ΔL* ${nf(met.cast, 1)} (лавлагаа ${nf(met.castR, 1)}) ${m(ok[3])}; бийрийн долгион ${nf(rip * 100, 1)} % ${m(ok[4])}${ok[4] ? "" : " — алхмыг ≤ 25 % болго"}. Normal горимын сүүдэр суурь өнгийг дарж «шавар» болгоно; multiply/screen нь суурийн өнгө аясыг хадгална.`); }
      else if (k === "rec") { for (const q of LK) ly[q] = REC[q].slice(); X.setParam("stint", "cool"); syncLayerParams(); all(false); X.step(1); X.step(2); X.step(3); X.note("Сүүдэр — multiply (хүйтэн), гэрэл ба ойсон гэрэл — screen, гялбаа — color dodge, AO — multiply"); }
      else if (k === "brush") { for (const s of [10, 25, 50, 100]) { const r = ripple(s, +P.hard); X.row(["Бийр", `алхам ${s} %, хатуулаг ${+P.hard} %`, "—", "—", "—", `долгион ${nf(r * 100, 1)} %`]); } X.step(4); }
      else if (k === "def") { for (const q of LK) ly[q] = DEF[q].slice(); syncLayerParams(); all(false); }
    },
    read() { return [["L* RMSE", nf(met.rmse, 1)], ["Бүсийн таарц", nf(met.zone * 100, 0), "%"], ["Сүүдрийн Δa*b* (бие / унах)", `${nf(met.dab, 1)} / ${nf(met.dabC, 1)}`], ["Сүүдэр−гэрэл Δb* (лавл. / зураг)", `${nf(met.dbR, 1)} / ${nf(met.dbP, 1)}`], ["Унах сүүдрийн ΔL* (зураг / лавл.)", `${nf(met.cast, 1)} / ${nf(met.castR, 1)}`], ["Бийрийн долгион", nf((rip ?? 0) * 100, 1), "%"]]; },
    busy: () => false,
    snap: () => { const o = {}; for (const k of LK) o[k] = ly[k].slice(); return { ly: o }; },
    load(s) {
      if (!s || !s.ly || typeof s.ly !== "object") return; let ch = false;
      for (const k of LK) if (Object.hasOwn(s.ly, k) && Array.isArray(s.ly[k])) { const m = MK.includes(s.ly[k][0]) ? s.ly[k][0] : ly[k][0], o = nv(s.ly[k][1], 0, 100, ly[k][1]); if (m !== ly[k][0] || o !== ly[k][1]) { ly[k] = [m, o]; ch = true; } }
      if (ch) { syncLayerParams(); all(false); }
    },
    dispose() { X.g.remove(spot); spot.dispose?.(); disposeAll(own2); },
  };
  return I;
};

L.sim("gdes", (X, mode, sub) => (M[mode] || M.vector)(X, sub));
})();
