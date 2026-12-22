/* surgalt.mn — лабораторийн хөдөлгүүр «cproc»: химийн боловсруулалтын технологи (ангилал «chemproc», их сургууль ба үйлдвэрийн дадлагын түвшин).
   raw   — түүхий эдийн орох хяналт: ISO 8213 түүвэрлэлт (n = ⌈√N⌉), Гайн томьёогоор хамгийн бага дээжийн масс, конус-дөрөвлөх багасгалт ба бутлалт,
           Карл Фишерийн эзэлхүүнт чийг (титр — натрийн тартрат), pH (2 цэгийн тохируулга, налуу), хүчлийн тоо (индикатор), BaSO₄/AgCl гравиметр,
           GUM тодорхойгүй байдлын төсөв ба ISO/IEC 17025-ийн шийдвэрийн дүрэм (ILAC G8 хамгаалах зурвас)
   sol   — уусмал бэлтгэх: w ↔ c ↔ b хувиргалт, нөөц уусмалаас 0.1 моль/л уусмал бэлтгэж анхдагч стандартаар (KHP, Na₂CO₃) титрлэн стандартчлах,
           A ангиллын шилэн савны хүлцэл ба температурын залруулгатай GUM төсөв, ацетатын буферийн багтаамж β, давсны уусах чанарын муруй ба хадгалалт
   sep   — шүүлт ба тунгаалт: тогтмол даралтын навчин шүүлтүүрийн туршилт (Рут: t/V = K₁V + K₂ → α, Rm), шахагдах бялуу (α = α₀·ΔPˢ),
           фильтр-прессийн мөчлөгийн оновчлол (max V/(t_ш + t_з)), цилиндрийн үечилсэн тунгаалт (Робертс) → Талмадж–Фитчийн өтгөрүүлэгчийн талбай
   cryst — хөргөлтийн кристаллжуулалт: политермийн аргаар метастабиль бүсийн өргөн (Нывлт), үечилсэн кристаллжуулагчийн популяцийн баланс
           (хөргөх профайл, үр нэмэх, CSD, L50, CV), тасралтгүй MSMPR (ln n – L → G, B⁰, L_D = 3Gτ)
   dry   — хатаагч: шүршиж хатаагч (эргэдэг диск / хоёр фазын хошуу → D32, адиабат дулааны баланс → T_гар, дуслын хатах хугацаа ба камерт байх хугацаа,
           наалдамхай цэг, циклоны алдагдал → гарц), вакуум контакт хатаагч (Антуан, U·A·ΔT), кЖ/кг усны харьцуулалт
   extr  — шингэн-шингэний экстракц: цууны хүчил–ус–уусгагч (MIBK, этилацетат, DIPE) гурвалжин диаграмм ба холбох шугам, нэг шатны холигч-тунгаагч
           (холих цэг, хөшүүргийн дүрэм), сонгомол чанар β, олон шатны эсрэг урсгал (шат шатаар ба Кремсер), Мерфийн шатны АҮК
   echem — хлор-шүлтийн мембран электролизёр: эсийн хүчдэлийн задаргаа (E⁰ + η_a + η_c + IR), k-хүчин зүйл (U = U₀ + k·j), Фарадейн хууль,
           гүйдлийн АҮК, давсны уусмалын Ca/Mg-ээр мембран бохирдох чиг хандлага, кВт·ц/т NaOH
   qc    — бүтээгдэхүүний (H₃PO₄) чанарын хяналт: ICH Q2(R2) баталгаажуулалт (Fe — фенантролин 510 нм: шугаман байдал, LOD/LOQ, давталт, буцаан олдоц),
           потенциометрийн титрлэлтийн 2 эквивалент цэг (1 ба 2-р уламжлал), ионы хроматографийн N, Rs, тэгш бус байдал, COA
   plant — хүхрийн хүчлийн DCDA үйлдвэр: хүхэр шатаах (SO₂ %, T_ад), V₂O₅ 4 давхарга — тэнцвэрийн муруй X_e(T), адиабат шугам, завсрын хөргөлт,
           завсрын шингээлт, 98.3 %-ийн хүчлээр шингээх, олеум, материалын баланс ба SO₂-ийн ялгарал
   waste — химийн хаягдлын цех: GHS ангилал (H мэдэгдэл, пиктограмм), хүнд металлын гидроксидын тунадасжуулалт (pH–уусах чанарын диаграмм,
           амфотер Zn, Cr(III)), шүлтийн тун ба лагийн масс, уусгагчийг нэг шатны нэрэлтээр сэргээх, масс баланс
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм (тоног төхөөрөмж масштабтай диорама), тооцоо — SI ба үйлдвэрийн нэгжээр.
   Кадр бүрд геометр, материал үүсгэхгүй; санамсаргүй тоо — seed-тэй mulberry32 (snap/load-д хадгална). */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, FAR = 96485, RG = 8.314;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : a >= 1 ? 2 : 3)); };
const num = (v, a, b, d) => { v = +v; return Number.isFinite(v) ? clamp(v, a, b) : d; };
const int = (v, a, b, d) => Math.round(num(v, a, b, d));
const oneOf = (v, list, d) => list.includes(v) ? v : d;
// seed-тэй санамсаргүй тоо (mulberry32); f.g() — стандарт хэвийн
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  return f;
}
const newSeed = () => ((Math.random() * 2 ** 31) >>> 0) || 1;
const subRng = (seed, k) => rng((seed ^ Math.imul(k + 1, 0x9E3779B1)) >>> 0);
const isLow = () => innerWidth < 760 || (navigator.deviceMemory || 8) < 4;
const gate = (hz = 8) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
const interp = (xs, ys, x) => { if (x <= xs[0]) return ys[0]; for (let i = 1; i < xs.length; i++) if (x <= xs[i]) return ys[i - 1] + (ys[i] - ys[i - 1]) * (x - xs[i - 1]) / (xs[i] - xs[i - 1]); return ys[ys.length - 1]; };
// хамгийн бага квадрат y = a + b·x → {a, b, r2, s (үлдэгдлийн SD), sb (налуугийн SD), n}
function lsq(pts) {
  const n = pts.length; if (n < 2) return null; let sx = 0, sy = 0; for (const [x, y] of pts) { sx += x; sy += y; }
  const mx = sx / n, my = sy / n; let sxx = 0, sxy = 0, syy = 0; for (const [x, y] of pts) { sxx += (x - mx) ** 2; sxy += (x - mx) * (y - my); syy += (y - my) ** 2; }
  if (sxx <= 0) return null; const b = sxy / sxx, a = my - b * mx; let ss = 0; for (const [x, y] of pts) ss += (y - a - b * x) ** 2;
  const s = n > 2 ? Math.sqrt(ss / (n - 2)) : 0; return { a, b, r2: syy > 0 ? 1 - ss / syy : 1, s, sb: s / Math.sqrt(sxx), n, mx };
}
function bisect(f, a, b, it = 60) { let fa = f(a); for (let i = 0; i < it; i++) { const m = (a + b) / 2, fm = f(m); if ((fm > 0) === (fa > 0)) { a = m; fa = fm; } else b = m; } return (a + b) / 2; }
const mean = (a) => a.reduce((s, v) => s + v, 0) / Math.max(1, a.length);
const sdev = (a) => { if (a.length < 2) return 0; const m = mean(a); return Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / (a.length - 1)); };

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
// текст: o.max — өргөний хязгаар (фонтыг 16 px хүртэл багасгаж, дараа нь таслана)
function txt(c, s, x, y, o = {}) {
  s = String(s); let px = o.px || 20; const wt = o.w || 700; c.font = F(px, wt);
  if (o.max) { while (px > 16 && c.measureText(s).width > o.max) { px--; c.font = F(px, wt); } if (c.measureText(s).width > o.max) { while (s.length > 2 && c.measureText(s + "…").width > o.max) s = s.slice(0, -1); s += "…"; } }
  c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; c.fillStyle = o.c || "#e2e8f0"; c.fillText(s, x, y);
}
// HMI самбар: гарчиг + [нэр, утга, өнгө?] мөрүүд
function hmi(scr, title, rows, o = {}) {
  scr.set((c, W, H) => {
    c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H); c.fillStyle = o.hc || "#581c87"; c.fillRect(0, 0, W, 46);
    txt(c, title, 16, 24, { px: 24, max: W - 32, c: "#faf5ff" });
    const n = Math.max(1, rows.length), lh = Math.max(28, Math.min(44, (H - 58) / n)), px = Math.max(16, Math.min(24, Math.round(lh * 0.62)));
    rows.forEach((r, i) => { const y = 56 + lh * (i + 0.5); if (y > H - 8) return; txt(c, r[0], 16, y, { px, w: 600, max: W * 0.55, c: "#94a3b8" }); txt(c, r[1], W - 16, y, { px, max: W * 0.41, c: r[2] || "#e2e8f0", a: "right" }); });
  });
}
// канвас дээрх жижиг график: ser = [{pts, c, lw, dash, dot}], o = {xr, yr, xl, yl}
function cplot(c, x0, y0, w, h, ser, o = {}) {
  const xr = o.xr || [0, 1], yr = o.yr || [0, 1], X = (x) => x0 + 46 + (x - xr[0]) / (xr[1] - xr[0] || 1) * (w - 56), Y = (y) => y0 + h - 30 - (y - yr[0]) / (yr[1] - yr[0] || 1) * (h - 40);
  c.fillStyle = "#0f172a"; c.fillRect(x0, y0, w, h); c.strokeStyle = "#334155"; c.lineWidth = 2; c.strokeRect(x0 + 46, y0 + 10, w - 56, h - 40);
  txt(c, o.xl || "", x0 + w / 2, y0 + h - 12, { px: 16, a: "center", c: "#94a3b8", max: w - 60 }); txt(c, o.yl || "", x0 + 4, y0 + 22, { px: 16, c: "#94a3b8", max: 120 });
  c.save(); c.beginPath(); c.rect(x0 + 46, y0 + 10, w - 56, h - 40); c.clip();
  for (const s of ser) { if (!s.pts || !s.pts.length) continue; c.strokeStyle = c.fillStyle = s.c || "#38bdf8"; c.lineWidth = s.lw || 3; c.setLineDash(s.dash || []);
    if (s.dot) for (const [x, y] of s.pts) { c.beginPath(); c.arc(X(x), Y(y), s.dot, 0, TAU); c.fill(); }
    else { c.beginPath(); s.pts.forEach(([x, y], i) => (i ? c.lineTo(X(x), Y(y)) : c.moveTo(X(x), Y(y)))); c.stroke(); } }
  c.setLineDash([]); c.restore();
}

/* ---------- 3D туслах ---------- */
const _m4 = T ? new T.Matrix4() : null, _v = T ? new T.Vector3() : null, _q = T ? new T.Quaternion() : null, _s = T ? new T.Vector3() : null, UPV = T ? new T.Vector3(0, 1, 0) : null;
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0 });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; return m;
};
function imesh(X, geo, mt, n, parent) { const m = new T.InstancedMesh(geo, mt, n); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; (parent || X.g).add(m); return m; }
function put(im, i, x, y, z, sx = 1, sy = 1, sz = 1, ry = 0) { _q.setFromAxisAngle(UPV, ry); _m4.compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz)); im.setMatrixAt(i, _m4); }
function tint(im, i, c) { im.setColorAt(i, c); if (im.instanceColor) im.instanceColor.needsUpdate = true; }
const boxG = (w, h, d, x = 0, y = 0, z = 0) => { const g = new T.BoxGeometry(w, h, d); g.translate(x, y + h / 2, z); return g; };
const cylG = (r, h, x = 0, y = 0, z = 0, seg = 16) => { const g = new T.CylinderGeometry(r, r, h, seg); g.translate(x, y + h / 2, z); return g; };
function mergeG(gs) {
  let nv = 0, ni = 0; for (const g of gs) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), idx = new Uint32Array(ni); let ov = 0, oi = 0;
  for (const g of gs) {
    const n = g.attributes.position.count; pos.set(g.attributes.position.array, ov * 3); if (g.attributes.normal) nor.set(g.attributes.normal.array, ov * 3); if (g.attributes.uv) uv.set(g.attributes.uv.array, ov * 2);
    if (g.index) { const a = g.index.array; for (let k = 0; k < a.length; k++) idx[oi + k] = a[k] + ov; oi += a.length; } else { for (let k = 0; k < n; k++) idx[oi + k] = ov + k; oi += n; }
    ov += n; g.dispose();
  }
  const m = new T.BufferGeometry(); m.setAttribute("position", new T.BufferAttribute(pos, 3)); m.setAttribute("normal", new T.BufferAttribute(nor, 3)); m.setAttribute("uv", new T.BufferAttribute(uv, 2)); m.setIndex(new T.BufferAttribute(idx, 1)); return m;
}
// шулуун хэсгүүдээс тогтох хоолой (нэг геометр, нэг draw call)
function pipeG(pts, r, seg = 10) {
  const gs = [], a = new T.Vector3(), b = new T.Vector3(), d = new T.Vector3(), q = new T.Quaternion(), m = new T.Matrix4();
  for (let i = 1; i < pts.length; i++) {
    a.set(...pts[i - 1]); b.set(...pts[i]); d.subVectors(b, a); const len = d.length(); if (len < 1e-6) continue;
    const g = new T.CylinderGeometry(r, r, len, seg, 1, true); q.setFromUnitVectors(UPV, d.normalize()); g.applyMatrix4(m.makeRotationFromQuaternion(q)); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); gs.push(g);
    if (i < pts.length - 1) { const s = new T.SphereGeometry(r * 1.03, seg, 6); s.translate(b.x, b.y, b.z); gs.push(s); }
  }
  return mergeG(gs);
}
function pipe(X, pts, r, hex, o = {}) { const m = new T.Mesh(pipeG(pts, r), own(X, hex, { r: 0.45, m: o.m ?? 0.55, ...o })); (o.parent || X.g).add(m); return m; }
// босоо сав: 2:1 эллипс тагтай (эсвэл конус ёроолтой) lathe профайл, суурь y = 0
function tankPts(r, h, o = {}) {
  const e = r * 0.5, p = [], n = 8;
  if (o.cone) p.push([0.02, 0], [r, o.cone]); else if (o.flat) p.push([0.001, 0], [r, 0]); else for (let i = 0; i <= n; i++) { const a = i / n * Math.PI / 2; p.push([r * Math.sin(a), e - e * Math.cos(a)]); }
  if (o.open) p.push([r, h]); else for (let i = 0; i <= n; i++) { const a = i / n * Math.PI / 2; p.push([r * Math.cos(a), h - e + e * Math.sin(a)]); }
  return p;
}
const tank = (X, r, h, hex, o = {}) => X.lathe(tankPts(r, h, o), own(X, hex, { r: o.r ?? 0.35, m: o.m ?? 0.6, op: o.op, side: o.side }), { seg: o.seg || 32 });
// хөлтэй самбар-дэлгэц: {g, scr}
function stand(X, w, h, y0, o = {}) {
  const g = new T.Group(), scr = X.screen(w, h, { px: o.px || 768, bg: "#0b1220" });
  const back = X.rbox(w + 0.16, h + 0.16, 0.08, 0.03, "#1f2937", { r: 0.5 }); back.position.set(0, y0 - 0.08, -0.05); g.add(back);
  scr.mesh.position.set(0, y0 + h / 2, 0); g.add(scr.mesh);
  if (y0 > 0.05) { const leg = X.cyl(0.05, 0.06, y0, "#475569", { m: 0.5 }); leg.position.z = -0.06; g.add(leg); const ft = X.box(Math.min(1.2, w * 0.5), 0.04, 0.5, "#334155"); ft.position.z = -0.06; g.add(ft); }
  return { g, scr };
}
// урсгалын бөөмс: polyline дагуу гүйнэ (tick-д upd(dt, хурд))
function flow(X, path, n, hex, o = {}) {
  const cum = [0]; let tot = 0;
  for (let i = 1; i < path.length; i++) { tot += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1], path[i][2] - path[i - 1][2]); cum.push(tot); }
  tot = Math.max(tot, 1e-6);
  const pos = new Float32Array(n * 3), g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(pos, 3));
  const m = new T.PointsMaterial({ color: X.col(hex), size: o.size || 0.12, transparent: true, opacity: o.op ?? 0.9, depthWrite: false });
  const pts = new T.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 4; (o.parent || X.g).add(pts);
  const ph = new Float32Array(n), jit = new Float32Array(n * 3), r = rng(o.seed || 7), w = o.w ?? 0.08;
  for (let i = 0; i < n; i++) { ph[i] = r(); jit[i * 3] = (r() - 0.5) * w; jit[i * 3 + 1] = (r() - 0.5) * w; jit[i * 3 + 2] = (r() - 0.5) * w; }
  const Fl = { pts, m, upd(dt, v) {
    for (let i = 0; i < n; i++) {
      ph[i] = (ph[i] + dt * v / tot) % 1; if (ph[i] < 0) ph[i] += 1; const s = ph[i] * tot; let k = 1; while (k < cum.length - 1 && cum[k] < s) k++;
      const a = path[k - 1], b = path[k], t = (s - cum[k - 1]) / Math.max(1e-6, cum[k] - cum[k - 1]);
      pos[i * 3] = a[0] + (b[0] - a[0]) * t + jit[i * 3]; pos[i * 3 + 1] = a[1] + (b[1] - a[1]) * t + jit[i * 3 + 1]; pos[i * 3 + 2] = a[2] + (b[2] - a[2]) * t + jit[i * 3 + 2];
    }
    g.attributes.position.needsUpdate = true; } };
  Fl.upd(0, 0); return Fl;
}
// дөл / халуун хийн shader (GLSL ES 1.0): uniform t — хугацаа, k — эрчим
function flameMat(X, c1 = "#fde047", c2 = "#ea580c") {
  return new T.ShaderMaterial({ uniforms: { t: { value: 0 }, k: { value: 1 }, c1: { value: X.col(c1) }, c2: { value: X.col(c2) } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
    vertexShader: "varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "uniform float t; uniform float k; uniform vec3 c1; uniform vec3 c2; varying vec2 vU;" +
      "float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }" +
      "float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0, 1.0)), f.x), f.y); }" +
      "void main(){ float y = vU.y; float fl = n2(vec2(vU.x * 7.0, y * 5.0 - t * 3.2)) * 0.6 + n2(vec2(vU.x * 15.0, y * 9.0 - t * 5.0)) * 0.4;" +
      " float a = clamp((1.0 - y) * (0.45 + 0.75 * fl) * k, 0.0, 1.0); gl_FragColor = vec4(mix(c2, c1, clamp((1.0 - y) * fl * 1.4, 0.0, 1.0)), a); }" });
}
// хэвийн тархалтын Φ (A&S 7.1.26)
function Phi(z) { const t = 1 / (1 + 0.3275911 * Math.abs(z) / Math.SQRT2), p = ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t, e = 1 - p * Math.exp(-z * z / 2); return z >= 0 ? 0.5 * (1 + e) : 0.5 * (1 - e); }

const M = {};

/* ======================= raw — түүхий эдийн орох хяналт ======================= */
M.raw = (X) => {
  const P = X.p;
  // [нэр, багцын дундаж цэвэршил %, чийг %, pH (5 %), хүчлийн тоо мг KOH/г, гравиметрийн хүчин зүйл, тунадас, боловсруулалт, индикатор, ρ гол/хольц г/см³, шинжилгээний жин г, үзүүлэлт]
  const MAT = {
    na2so4: { n: "Na₂SO₄ техникийн", pur: 99.25, h2o: 0.22, ph: 7.6, an: 0.08, F: 142.04 / 233.39, ppt: "BaSO₄", tr: "800 °C-д шатааж", ind: "фенолфталейн", rM: 2.66, rI: 2.2, ms: 0.5, spec: { pur: 99.0, h2o: 0.5, ph: [6, 9], an: 0.3 } },
    nh4so4: { n: "(NH₄)₂SO₄ аммонийн сульфат", pur: 99.05, h2o: 0.12, ph: 5.3, an: 0.38, F: 132.14 / 233.39, ppt: "BaSO₄", tr: "800 °C-д шатааж", ind: "метил улаан", rM: 1.77, rI: 2.3, ms: 0.5, spec: { pur: 98.5, h2o: 0.2, ph: [4.5, 6.5], an: 0.57 } },
    nacl: { n: "NaCl техникийн (хлор-шүлтийн)", pur: 98.55, h2o: 0.32, ph: 7.1, an: 0.04, F: 58.44 / 143.32, ppt: "AgCl", tr: "130 °C-д хатааж (гэрлээс хамгаалж)", ind: "фенолфталейн", rM: 2.16, rI: 2.7, ms: 0.25, spec: { pur: 98.0, h2o: 0.5, ph: [6, 8.5], an: 0.2 } },
  };
  const CODES = ["samp", "quart", "crush", "kf", "ph", "an", "grav", "unc"];
  const mt = () => MAT[P.mat] || MAT.na2so4;
  let seed = 1, lot = null, st = null, log = [], anim = null, dirty = true;
  const g8 = gate(8);
  const impA = () => Math.max(0.002, 1 - lot.pur / 100);
  // Гай: σ²_FSE = f·g·c·l·d³·(1/Ms − 1/ML); f = 0.5, g = 0.25, l = 1, c = (1−a)/a·[(1−a)ρ_хольц + a·ρ_гол] (г/см³), d — см
  const Kgy = () => { const a = impA(), m = mt(); return 0.5 * 0.25 * ((1 - a) / a) * ((1 - a) * m.rI + a * m.rM); };
  const msMin = (dmm) => Kgy() * Math.pow(dmm / 10, 3) / Math.pow(+P.srel / 100, 2);
  function fresh() {
    const r = rng(seed), m = mt();
    lot = { pur: m.pur + 0.22 * r.g(), h2o: Math.max(0.03, m.h2o * (1 + 0.3 * r.g())), ph: m.ph + 0.2 * r.g(), an: Math.max(0.01, m.an * (1 + 0.25 * r.g())), T0: 5 * (0.97 + 0.05 * r()), sl: 0.905 + 0.1 * r(), E0: 12 * r.g(), zS: r.g() };
    st = { n: 0, N: 0, M: 0, d: +P.d, cr: 0, varS: 0, stages: [], kf: null, ph: null, an: null, grav: null, unc: null, warn: "" }; log = [];
  }
  /* ---- 3D: FIBC уутны багц, дөрөвлөх хавтан, бутлуур, KF титратор, pH метр, жин, муфель зуух, самбар ---- */
  const NB = 30, bagM = imesh(X, boxG(0.6, 0.72, 0.6), own(X, "#ffffff", { r: 0.85 }), NB), palM = imesh(X, boxG(0.7, 0.12, 0.7), own(X, "#a16207", { r: 0.9 }), NB);
  const cBag = X.col("#e5e7eb"), cSel = X.col("#f59e0b");
  for (let i = 0; i < NB; i++) { const cx = -7.5 + (i % 6) * 0.78, cz = -3.0 + ((i / 6) | 0) * 0.8; put(palM, i, cx, 0, cz); put(bagM, i, cx, 0.12, cz); bagM.setColorAt(i, cBag); }
  palM.instanceMatrix.needsUpdate = bagM.instanceMatrix.needsUpdate = true;
  X.tag(bagM, "Багц: FIBC уут (1 дүрс = N/30 уут) — товшиж дээж авна", () => I.onAction("samp"));
  const spear = X.add(X.cyl(0.03, 0.03, 1.1, "#94a3b8", { m: 0.8, r: 0.3 }), -7.5, 1.6, -3.0); spear.visible = false;
  const plate = X.add(X.box(2.2, 0.06, 2.2, "#64748b", { m: 0.4 }), -1.6, 0, 0.9);
  X.tag(plate, "Дөрөвлөх ган хавтан — товшиж конус-дөрөвлөнө", () => I.onAction("quart"));
  const pileM = own(X, "#f1f5f9", { r: 0.95 }), cone = X.add(X.lathe([[0.001, 0], [1, 0], [0.001, 0.7]], pileM, { seg: 28 }), -1.6, 0.06, 0.9);
  const keepM = own(X, "#e2e8f0", { r: 0.95 }), dropM = own(X, "#fbbf24", { r: 0.95, op: 1 }), sect = [];
  for (let i = 0; i < 4; i++) { const g = new T.CylinderGeometry(1, 1, 0.12, 10, 1, false, i * Math.PI / 2, Math.PI / 2); g.translate(0, 0.06, 0); const s = new T.Mesh(g, i % 2 ? dropM : keepM); s.visible = false; X.add(s, -1.6, 0.06, 0.9); sect.push(s); }
  const crush = new T.Group(); crush.add(X.rbox(0.9, 0.95, 0.8, 0.06, "#1d4ed8", { m: 0.3 })); const hop = X.cyl(0.42, 0.22, 0.45, "#334155", { m: 0.5, open: true }); hop.position.y = 0.95; crush.add(hop);
  const mot = X.cyl(0.18, 0.18, 0.5, "#0f172a", { m: 0.5 }); mot.rotation.z = Math.PI / 2; mot.position.set(0.65, 0.4, 0); crush.add(mot); X.add(crush, 0.6, 0, -2.6);
  X.tag(crush, "Хацарт бутлуур → дискэн тээрэм (2 шат: 1 мм, 0.2 мм) — товшиж бутална", () => I.onAction("crush"));
  const kf = X.device({ w: 1.3, h: 1.05, d: 1.0, color: "#e2e8f0", screen: { w: 0.95, h: 0.5, y: 0.72, px: 320, bg: "#06281c", fg: "#7dffb2" }, label: "KF V30" }); X.add(kf.g, 2.0, 0, -1.9);
  const kfc = X.vessel("beaker", { r: 0.2, h: 0.42, color: "#fde68a", level: 0.55 }); X.add(kfc.g, 2.95, 0, -1.6);
  X.tag(kf.g, "Карл Фишерийн эзэлхүүнт титратор — товшиж чийг тодорхойлно", () => I.onAction("kf"));
  const phm = X.device({ w: 0.9, h: 0.5, d: 0.8, color: "#f8fafc", screen: { w: 0.62, h: 0.26, y: 0.33, px: 256, bg: "#0b2530", fg: "#67e8f9" }, label: "pH/mV" }); X.add(phm.g, 3.9, 0, -0.6);
  const phb = X.vessel("beaker", { r: 0.24, h: 0.5, color: "#dbeafe", level: 0.6 }); X.add(phb.g, 4.75, 0, -0.5);
  const el = X.add(X.cyl(0.035, 0.035, 0.9, "#cbd5e1", { r: 0.3 }), 4.75, 0.25, -0.5);
  X.tag(phm.g, "pH метр (шилэн комбинацлагдсан электрод) — товшиж pH ба хүчлийн тоо хэмжинэ", () => I.onAction("ph"));
  const bal = X.device({ w: 1.0, h: 0.32, d: 1.1, color: "#f1f5f9", screen: { w: 0.6, h: 0.16, y: 0.2, px: 256, bg: "#111827", fg: "#fef08a" } }); X.add(bal.g, 5.6, 0, 1.3);
  const shield = X.add(X.box(0.86, 0.62, 0.8, X.glass()), 5.6, 0.32, 1.2);
  const fur = new T.Group(); fur.add(X.rbox(1.4, 1.25, 1.2, 0.05, "#475569", { m: 0.3 }));
  const glowM = own(X, "#1f2937", { e: "#ff5a1f", ei: 0 }), glow = new T.Mesh(boxG(0.8, 0.5, 0.06), glowM); glow.position.set(0, 0.35, 0.6); fur.add(glow); X.add(fur, 6.9, 0, -1.9);
  X.tag(fur, "Муфель зуух / хатаах шүүгээ — товшиж гравиметр хийнэ", () => I.onAction("grav"));
  const bd = stand(X, 4.4, 2.25, 2.45); X.add(bd.g, -2.2, 0, -3.0);

  function vis() {
    const ks = st.n ? clamp(Math.round(NB * st.n / st.N), 1, NB) : 0;
    for (let i = 0; i < NB; i++) bagM.setColorAt(i, i < ks ? cSel : cBag); if (bagM.instanceColor) bagM.instanceColor.needsUpdate = true;
    const sc = st.M > 0 ? clamp(Math.cbrt(st.M / 8000), 0.18, 1) : 0.001; cone.scale.set(sc, sc, sc); cone.visible = st.M > 0 && !anim;
    pileM.color.copy(X.col(st.cr >= 2 ? "#cbd5e1" : st.cr ? "#e2e8f0" : "#f8fafc"));
    dirty = true;
  }
  function board() {
    const m = mt(), sp = m.spec, q = (v, okk) => okk ? "#86efac" : "#fca5a5", rows = [
      ["Түүхий эд", m.n],
      ["Багц N / түүвэр n = ⌈√N⌉", st.n ? `${st.N} / ${st.n} уут` : `${+P.N} / ${Math.ceil(Math.sqrt(+P.N))}`],
      ["Дээжийн масс / ширхэг d", st.M ? `${nf(st.M, 0)} г / ${nf(st.d, 2)} мм` : "—"],
      ["Гайн Ms,min (одоогийн d)", `${nf(msMin(st.M ? st.d : +P.d), 1)} г`, st.M && st.M < msMin(st.d) ? "#fca5a5" : "#e2e8f0"],
      ["Түүвэрлэлтийн σ (хольцын)", st.M ? `${nf(Math.sqrt(st.varS) * 100, 1)} %` : "—"],
      ["Чийг (KF)", st.kf ? `${nf(st.kf.w, 3)} % (≤ ${sp.h2o})` : "—", st.kf ? q(0, st.kf.w <= sp.h2o) : null],
      ["pH (5 %) / налуу", st.ph ? `${nf(st.ph.pH, 2)} / ${nf(st.ph.sl, 1)} %` : "—", st.ph ? q(0, st.ph.pH >= sp.ph[0] && st.ph.pH <= sp.ph[1] && st.ph.sl >= 95) : null],
      ["Хүчлийн тоо", st.an ? `${nf(st.an.AN, 3)} мг KOH/г` : "—", st.an ? q(0, st.an.AN <= sp.an) : null],
      ["Цэвэршил (гравиметр)", st.grav ? `${nf(st.grav.x, 2)} ± ${st.unc ? nf(st.unc.U, 2) : "?"} %` : "—", st.unc ? (st.unc.dec === 1 ? "#86efac" : st.unc.dec === -1 ? "#fca5a5" : "#fde047") : null],
    ];
    hmi(bd.scr, "Орох хяналт — ISO 8213 / ISO/IEC 17025", rows);
    kf.scr.set(st.kf ? [`T ${nf(st.kf.T, 3)} мг/мл`, `H₂O ${nf(st.kf.w, 3)} %`] : ["KF V30", "бэлэн"]);
    phm.scr.set(st.ph ? [`pH ${nf(st.ph.pH, 2)}`] : ["pH --.--"]);
    bal.scr.set(st.grav ? [`${nf(st.grav.last, 4)} g`] : ["0.0000 g"]);
  }
  function stagePlot() {
    X.plotSet(0, st.stages.map((s, i) => [i, s.M])); X.plotSet(1, st.stages.map((s, i) => [i, s.ms]));
  }
  // үйлдэл бүрийг журналд (log) бичиж, seed ба дарааллын дугаараар детерминист шуугиан үүсгэнэ — хамтрагч ижил үр дүн харна
  function apply(e, quiet) {
    const code = e[0], k = log.length, r = subRng(seed, k), m = mt(), sp = m.spec, row = (a) => { if (!quiet) X.row(a); };
    if (code !== "samp" && !st.n) { if (!quiet) X.note("Эхлээд багцаас дээж авна уу."); return false; }
    log.push(e);
    if (code === "samp") {
      const N = int(e[1], 10, 400, 120), d = num(e[2], 0.5, 25, 6), n = Math.ceil(Math.sqrt(N));
      Object.assign(st, { n, N, M: n * 500, d, cr: 0, stages: [], kf: null, ph: null, an: null, grav: null, unc: null });
      st.varS = 0.08 ** 2 / n + Kgy() * (d / 10) ** 3 / st.M; st.stages.push({ M: st.M, ms: msMin(d) });
      row(["Түүвэрлэлт", `n = ⌈√${N}⌉ = ${n} өсөлт × 500 г`, nf(st.M, 0), "г", `d = ${nf(d, 1)} мм, Ms,min = ${nf(msMin(d), 0)} г`]);
    } else if (code === "quart") {
      const M0 = st.M, M1 = M0 / 2 * (1 + 0.05 * (r() - 0.5)); if (M1 < 2) { log.pop(); if (!quiet) X.note("Дээж хэт бага — цааш багасгахгүй."); return false; }
      st.M = M1; st.varS += Kgy() * (st.d / 10) ** 3 * (1 / M1 - 1 / M0); const mm = msMin(st.d); st.stages.push({ M: M1, ms: mm });
      const bad = M1 < mm; if (bad) st.warn = "quart";
      row(["Конус-дөрөвлөх", `${st.stages.length - 1}-р багасгалт (½)`, nf(M1, 1), "г", bad ? `Ms < Ms,min = ${nf(mm, 1)} г — эхлээд бутла!` : `≥ Ms,min = ${nf(mm, 1)} г`]);
    } else if (code === "crush") {
      if (st.cr >= 2) { log.pop(); if (!quiet) X.note("Дээж аль хэдийн 0.2 мм хүртэл нунтаглагдсан."); return false; }
      st.cr++; st.d = Math.min(st.d, st.cr === 1 ? 1 : 0.2); st.stages.push({ M: st.M, ms: msMin(st.d) });
      row([st.cr === 1 ? "Хацарт бутлуур" : "Дискэн тээрэм", `d → ${nf(st.d, 2)} мм`, nf(st.M, 1), "г", `Ms,min = ${nf(msMin(st.d), 2)} г`]);
    } else if (code === "kf") {
      const loss = st.cr ? 0.82 + 0.06 * r() : 1, mt0 = 0.15 + 0.02 * r(), Wt = mt0 * 1000 * 0.1566, Vt = Wt / lot.T0 + 0.004 * r.g(), Tt = Wt / Vt, w = [];
      for (let j = 0; j < 2; j++) { const ms = 2 + 0.5 * r(), W = ms * 1000 * lot.h2o * loss / 100, V = W / lot.T0 + 0.006 * r.g(); w.push(V * Tt / (ms * 1000) * 100); }
      st.kf = { T: Tt, w: mean(w), loss: loss < 1 };
      row(["Карл Фишер", `титр: ${nf(mt0 * 1000, 1)} мг тартрат / ${nf(Vt, 3)} мл`, nf(Tt, 3), "мг/мл", "Na₂C₄H₄O₆·2H₂O — 15.66 % H₂O"]);
      row(["Карл Фишер", "чийг (2 давталт)", nf(st.kf.w, 3), "%", (st.kf.w <= sp.h2o ? "тохирно" : "хэтэрсэн") + (loss < 1 ? " · бутлалтын дараа — чийг алдагдсан!" : "")]);
    } else if (code === "ph") {
      const S = 59.16 * lot.sl, E = (pH) => lot.E0 - S * (pH - 7) + 0.3 * r.g(), E4 = E(4.01), E9 = E(9.18), Sc = (E4 - E9) / (9.18 - 4.01), E0c = E4 + Sc * (4.01 - 7);
      const pH = 7 + (E0c - E(lot.ph)) / Sc, sl = Sc / 59.16 * 100; st.ph = { pH, sl };
      row(["pH тохируулга", `4.01 → ${nf(E4, 1)} мВ, 9.18 → ${nf(E9, 1)} мВ`, nf(sl, 1), "% налуу", sl >= 95 && sl <= 102 ? "95–102 % — хүчинтэй" : "налуу < 95 % — электродыг цэвэрлэж 3 М KCl-д идэвхжүүл"]);
      row(["pH (5 % уусмал, 25 °C)", "шилэн электрод", nf(pH, 2), "", pH >= sp.ph[0] && pH <= sp.ph[1] ? `${sp.ph[0]}–${sp.ph[1]} — тохирно` : "хязгаараас гарсан"]);
    } else if (code === "an") {
      const ms = 10 * (0.98 + 0.04 * r()), c = 0.05, V0 = 0.04 + 0.01 * r(), V = lot.an * ms / (56.11 * c) + V0 + 0.008 * r.g(), AN = 56.11 * c * (V - V0) / ms; st.an = { AN, V, V0 };
      row(["Хүчлийн тоо", `0.05 M NaOH: V = ${nf(V, 3)}, V₀ = ${nf(V0, 3)} мл (${m.ind})`, nf(AN, 3), "мг KOH/г", AN <= sp.an ? `≤ ${sp.an} — тохирно` : `> ${sp.an} — хэтэрсэн`]);
    } else if (code === "grav") {
      const n = int(e[1], 2, 6, 3), Ktp = Kgy() * (st.d / 10) ** 3, a = impA(), xs = [], rs = [];
      for (let j = 0; j < n; j++) {
        const ms = m.ms * (0.96 + 0.08 * r()), ai = a * (1 + lot.zS * Math.sqrt(st.varS) + r.g() * Math.sqrt(Ktp / ms)) + 0.0004, pur = 100 * (1 - ai), mp = ms * pur / 100 / m.F;
        const mc = 18 + 6 * r(), w1 = mc + mp + (0.3 + 0.9 * r()) * 1e-3, w2 = mc + mp + Math.abs(0.12 * r.g()) * 1e-3, w3 = mc + mp + Math.abs(0.05 * r.g()) * 1e-3, third = w1 - w2 > 0.3e-3 && r() < 0.35, wf = third ? w3 : w2;
        const x = (wf - mc) * m.F / ms * 100; xs.push(x); rs.push([ms, wf - mc, x, third]);
        row([`Гравиметр #${j + 1}`, `m = ${nf(ms, 4)} г, ${m.ppt} = ${nf(wf - mc, 4)} г (Δm ${nf((w1 - w2) * 1000, 2)} мг${third ? ", 3-р шатаалт" : ""})`, nf(x, 3), "%", `F = ${nf(m.F, 4)}`]);
      }
      st.grav = { x: mean(xs), s: sdev(xs), n, rs, last: rs[rs.length - 1][1], fine: st.d <= 0.2 }; st.unc = null;
    } else if (code === "unc") {
      if (!st.grav) { log.pop(); if (!quiet) X.note("Эхлээд гравиметрийн давталтуудыг хий."); return false; }
      const G = st.grav, uR = G.s / Math.sqrt(G.n), uS = 100 * impA() * Math.sqrt(st.varS), mp = mean(G.rs.map((q) => q[1])), ms = mean(G.rs.map((q) => q[0]));
      const uB = G.x * Math.sqrt(2 * (1e-4 / mp) ** 2 + 2 * (1e-4 / ms) ** 2), uM = 0.05 / Math.sqrt(3), uc = Math.sqrt(uR * uR + uS * uS + uB * uB + uM * uM), U = 2 * uc, LSL = sp.pur;
      const dec = G.x - U >= LSL ? 1 : G.x + U < LSL ? -1 : 0; st.unc = { uR, uS, uB, uM, uc, U, dec };
      row(["GUM төсөв", `u_c = √(${nf(uR, 3)}² + ${nf(uS, 3)}² + ${nf(uB, 3)}² + ${nf(uM, 3)}²)`, nf(U, 3), "% (U, k = 2)", dec === 1 ? "ТОХИРНО" : dec === -1 ? "ТОХИРОХГҮЙ" : "ТОДОРХОЙГҮЙ БҮС"]);
    }
    return true;
  }
  function conclude() {
    const m = mt(), sp = m.spec;
    if (st.unc) {
      const u = st.unc, G = st.grav, tot = u.uc * u.uc || 1;
      X.chartCfg({ x: "Тодорхойгүй байдлын бүрэлдэхүүн", y: "u²-ийн хувь, %", logy: false });
      X.bars([["Давталт u_r", u.uR * u.uR / tot * 100, "#2563eb"], ["Түүвэрлэлт (Гай)", u.uS * u.uS / tot * 100, "#f59e0b"], ["Жин (0.1 мг)", u.uB * u.uB / tot * 100, "#10b981"], ["Арга (тунадас)", u.uM * u.uM / tot * 100, "#a855f7"]]);
      const big = u.uS > u.uR && u.uS > u.uB ? "Түүвэрлэлтийн алдаа давамгайлж байна — бутлалт/багасгалтын схемийг Гайн шалгуураар засна." : u.uR > u.uB ? "Давталтын тархалт томоохон — шинжилгээний жин 0.2 мм-ээс том ширхэгтэй бол дахин нунтагла." : "Төсөв тэнцвэртэй.";
      X.result(`<b>Цэвэршил = ${nf(G.x, 2)} ± ${nf(u.U, 2)} %</b> (k = 2, n = ${G.n}), шаардлага ≥ ${sp.pur} %. ILAC G8 хамгаалах зурвастай шийдвэр: <b>${u.dec === 1 ? "тохирно (x − U ≥ LSL)" : u.dec === -1 ? "тохирохгүй (x + U &lt; LSL)" : "тодорхойгүй бүс — нэмэлт дээж/шинжилгээ"}</b>. ` +
        `Хувь нэмэр: давталт ${nf(u.uR, 3)}, түүвэрлэлт ${nf(u.uS, 3)}, жин ${nf(u.uB, 3)}, арга ${nf(u.uM, 3)} %. ${big}` + (st.kf ? ` Чийг ${nf(st.kf.w, 3)} %${st.kf.loss ? " (бутлалтын дараа хэмжсэн — бага гарсан, хүчингүй)" : ""}.` : "") + (st.ph && st.ph.sl < 95 ? " pH-ийн налуу 95 %-иас бага — хэмжилт хүчингүй." : ""));
      X.step(5);
    }
  }
  function startAnim(kind, dur) { anim = { kind, t: 0, dur }; if (kind === "kf") kfc.setColor("#b45309"); }
  function endAnim() { anim = null; spear.visible = false; for (const s of sect) s.visible = false; crush.position.y = 0; glowM.emissiveIntensity = 0; kfc.setColor("#fde68a"); vis(); }
  function act(code, live = true) {
    const e = code === "samp" ? ["samp", +P.N, +P.d] : code === "grav" ? ["grav", +P.rep] : [code];
    if (!apply(e, !live)) return;
    if (live) {
      if (code === "samp") { X.plotClear(); X.chartCfg({ x: "Багасгалтын үе шат", y: "Масс, г", logy: true }); startAnim("samp", 1.6); X.step(0); }
      if (code === "quart") { startAnim("quart", 1.6); X.step(1); } if (code === "crush") { startAnim("crush", 1.0); X.step(1); }
      if (code === "kf") { startAnim("kf", 1.4); X.step(2); } if (code === "ph" || code === "an") X.step(3);
      if (code === "grav") { startAnim("grav", 1.8); X.step(4); } if (code === "unc") conclude();
      if (["samp", "quart", "crush"].includes(code)) stagePlot();
    }
    vis();
  }
  const I = {
    title: "Түүхий эдийн орох хяналт: түүвэрлэлт (Гай), Карл Фишер, pH, хүчлийн тоо, гравиметр ба тодорхойгүй байдал",
    goal: "Ирсэн багц түүхий эдээс <b>ISO 8213</b>-ийн дагуу дээж авч, <b>Гайн томьёогоор</b> хамгийн бага массыг шалгангаа конус-дөрөвлөх ба бутлалтаар шинжилгээний дээж хүртэл багасгах; <b>Карл Фишерийн</b> чийг, <b>pH</b> (2 цэгийн тохируулга), <b>хүчлийн тоо</b>, <b>гравиметрийн цэвэршлийг</b> тодорхойлж, <b>GUM</b> төсвөөр U-г тооцон ISO/IEC 17025-ийн шийдвэрийн дүрмээр хүлээн авах эсэхийг шийдэх.",
    kit: ["Дээж авах шон (spear), ган хавтан, хусуур", "Хацарт бутлуур, дискэн тээрэм, 1 ба 0.2 мм шигшүүр", "Карл Фишерийн эзэлхүүнт титратор, натрийн тартрат дигидрат", "pH метр, шилэн электрод, буфер 4.01 ба 9.18", "0.05 М NaOH, индикатор", "Аналитик жин (0.1 мг), шаазан тигель / шилэн шүүлтүүр G4", "Муфель зуух 800 °C, хатаах шүүгээ 130 °C, эксикатор"],
    theory: "<p><b>Түүвэр:</b> ISO 8213 — N савтай багцаас n = ⌈√N⌉ савнаас өсөлт авч нийлмэл дээж бүрдүүлнэ. <b>Гайн томьёо:</b> σ²<sub>FSE</sub> = f·g·c·l·d³·(1/M<sub>S</sub> − 1/M<sub>L</sub>), f = 0.5, g = 0.25, l = 1, c = (1−a)/a·[(1−a)ρ<sub>хольц</sub> + a·ρ<sub>гол</sub>] (a — хольцын хувь). Зорилтот σ<sub>r</sub>-д M<sub>S,min</sub> = f·g·c·l·d³/σ<sub>r</sub>². Дөрөвлөх бүр массыг ½ болгож, σ²-д f·g·c·l·d³(1/M₂ − 1/M₁)-ийг нэмнэ — M &lt; M<sub>S,min</sub> бол эхлээд бутал.</p>" +
      "<p><b>Карл Фишер (ISO 760):</b> I₂ + SO₂ + 3RN + ROH + H₂O → … ; титр T = m<sub>тартрат</sub>·0.1566/V (мг/мл); w(H₂O) = V·T/m. Чийгийн дээжийг <b>бутлахаас өмнө</b> авна (нунтаглахад халж чийг алдагдана).</p>" +
      "<p><b>pH:</b> E = E⁰ − S·(pH − 7), S<sub>онол</sub> = 59.16 мВ (25 °C); налуу S/S<sub>онол</sub> 95–102 % бол электрод хүчинтэй. <b>Хүчлийн тоо:</b> AN = 56.11·c·(V − V₀)/m (мг KOH/г).</p>" +
      "<p><b>Гравиметр:</b> SO₄²⁻ + Ba²⁺ → BaSO₄ (800 °C), Cl⁻ + Ag⁺ → AgCl (130 °C); w = m<sub>тунадас</sub>·F/m·100, F = M<sub>бодис</sub>/M<sub>тунадас</sub>; тогтмол масс — дараалсан жинлэлтийн зөрүү ≤ 0.3 мг.</p>" +
      "<p><b>GUM:</b> u<sub>c</sub>² = u<sub>давт</sub>² + u<sub>түүв</sub>² + u<sub>жин</sub>² + u<sub>арга</sub>², U = 2u<sub>c</sub>. ILAC G8: x − U ≥ LSL → тохирно; x + U &lt; LSL → тохирохгүй; бусад — тодорхойгүй бүс. Үзүүлэлтийн хязгаарууд — сургалтын утга.</p>",
    safety: "Уутыг задлахдаа тоосноос хамгаалах FFP2 амны хаалт, нүдний шил; бутлуурыг зөвхөн хаалт хаалттай, хүч тасалсны дараа цэвэрлэнэ. Карл Фишерийн урвалж (метанол, имидазол, SO₂, I₂) — татах шүүгээнд, хаягдлыг галогентой органик хаягдалд. Муфель зуухнаас тигелийг урт хавчаар, халуунд тэсвэртэй бээлийгээр авч эксикаторт хөргөнө. AgNO₃ арьсыг харлуулна — бээлий.",
    steps: ["Багцын N, ширхэглэл d, зорилтот σ-г тохируулж ISO 8213-аар дээж авна", "Конус-дөрөвлөх ба бутлалтаар Ms ≥ Ms,min-ийг хангаж багасгана", "Бутлахаас өмнө Карл Фишерийн чийг тодорхойлно", "pH метрийг 2 буфероор тохируулж pH ба хүчлийн тоог хэмжинэ", "0.2 мм-ийн дээжээр гравиметрийн давталт хийнэ", "GUM төсөв ба шийдвэрийн дүрмээр дүгнэнэ"],
    params: [
      { k: "mat", n: "Түүхий эд", opts: Object.keys(MAT).map((k) => [k, MAT[k].n]), v: "na2so4" },
      { k: "N", n: "Багц дахь уутны тоо N", u: "ш", min: 10, max: 400, step: 1, v: 120 },
      { k: "d", n: "Анхны ширхэгийн дээд хэмжээ d", u: "мм", min: 0.5, max: 25, step: 0.5, v: 6 },
      { k: "srel", n: "Зорилтот σ_r (хольцын)", u: "%", min: 1, max: 20, step: 0.5, v: 5 },
      { k: "rep", n: "Гравиметрийн давталт", min: 2, max: 6, step: 1, v: 3 },
    ],
    actions: [{ k: "samp", n: "Дээж авах (√N)", pri: true, icon: "flask" }, { k: "quart", n: "Конус-дөрөвлөх", icon: "minus" }, { k: "crush", n: "Бутлах / нунтаглах", icon: "zap" }, { k: "kf", n: "Карл Фишер", icon: "drop" },
      { k: "ph", n: "pH тохируулж хэмжих", icon: "eye" }, { k: "an", n: "Хүчлийн тоо", icon: "drop" }, { k: "grav", n: "Гравиметр", icon: "fire" }, { k: "unc", n: "Тодорхойгүй байдал, шийдвэр", icon: "check" }, { k: "seed", n: "Шинэ багц", icon: "shuffle" }],
    chart: { x: "Багасгалтын үе шат", y: "Масс, г", type: "both", logy: true, series: [{ n: "Дээжийн масс", c: "#2563eb" }, { n: "Гайн Ms,min", c: "#dc2626" }] },
    cols: ["Үе шат", "Хэмжилт / нөхцөл", "Утга", "Нэгж", "Тайлбар"],
    view: { pos: [-0.8, 8.6, 13.8], target: [-0.6, 0.9, -0.7] },
    reset() { seed = newSeed(); fresh(); anim = null; X.plotClear(); X.chartCfg({ x: "Багасгалтын үе шат", y: "Масс, г", logy: true }); X.result(null); vis(); board(); },
    onParam(k) { if (k === "mat" || k === "N" || k === "d") { fresh(); anim = null; X.plotClear(); X.result(null); } vis(); board(); },
    onAction(k) {
      if (anim) endAnim(); if (k === "seed") { seed = newSeed(); fresh(); X.plotClear(); X.result(null); vis(); board(); return; }
      if (CODES.includes(k)) act(k); board();
    },
    tick(dt, t) {
      dt = clamp(fin(dt), 0, 0.05);
      if (anim) {
        anim.t += dt; const u = clamp(anim.t / anim.dur, 0, 1);
        if (anim.kind === "samp") { const j = Math.min(NB - 1, Math.floor(u * Math.min(NB, Math.max(1, st.n)))); spear.visible = u < 1; spear.position.set(-7.5 + (j % 6) * 0.78, 1.0 + 0.4 * Math.abs(Math.sin(u * 30)), -3.0 + ((j / 6) | 0) * 0.8); }
        if (anim.kind === "quart") { const sc = cone.scale.x * 1.15; for (let i = 0; i < 4; i++) { const s = sect[i]; s.visible = u < 1; s.scale.set(sc, 1, sc); const a = i * Math.PI / 2 + Math.PI / 4, out = i % 2 ? u * 1.4 : 0; s.position.set(-1.6 + Math.sin(a) * out, 0.06, 0.9 + Math.cos(a) * out); } dropM.opacity = 1 - u; }
        if (anim.kind === "crush") crush.position.y = Math.sin(t * 60) * 0.015;
        if (anim.kind === "grav") glowM.emissiveIntensity = Math.sin(u * Math.PI) * 1.6;
        if (u >= 1) endAnim();
      }
      if (dirty && g8(dt)) { dirty = false; board(); }
    },
    read() {
      const r = [["Багц / түүвэр", st.n ? `${st.N} / ${st.n}` : "—", "уут"], ["Дээжийн масс", nf(st.M, 1), "г"], ["Ширхэг d", nf(st.M ? st.d : +P.d, 2), "мм"], ["Ms,min (Гай)", nf(msMin(st.M ? st.d : +P.d), 2), "г"]];
      if (st.M) r.push(["Түүвэрлэлтийн σ_r", nf(Math.sqrt(st.varS) * 100, 2), "%"]);
      if (st.grav) r.push(["Цэвэршил x̄ ± s", `${nf(st.grav.x, 3)} ± ${nf(st.grav.s, 3)}`, "%"]);
      return r;
    },
    busy: () => !!anim,
    snap: () => ({ seed, log: log.map((e) => e.slice()) }),
    load(s) {
      if (!s) return; const ns = (+s.seed >>> 0) || seed, L2 = Array.isArray(s.log) ? s.log.slice(0, 60).filter((e) => Array.isArray(e) && CODES.includes(e[0])) : [];
      const same = ns === seed && log.length <= L2.length && log.every((e, i) => JSON.stringify(e) === JSON.stringify(L2[i]));
      if (!same) { seed = ns; fresh(); }
      for (let i = log.length; i < L2.length; i++) apply(L2[i].slice(0, 3), true);
      anim = null; vis(); board();
    },
    dispose() { for (const s of sect) s.geometry.dispose(); keepM.dispose(); dropM.dispose(); },
  };
  return I;
};

/* ======================= sol — уусмал бэлтгэх, стандартчлах, буфер, уусах чанар ======================= */
M.sol = (X) => {
  const P = X.p;
  // нөөц: w — массын %, ρ (20 °C), M; анхдагч стандарт, ν — титрант/стандартын моль харьцаа
  const TIT = {
    naoh: { n: "NaOH ← 50 % нөөц, KHP-ээр", sh: "NaOH", w: 50, rho: 1.515, Mw: 40.00, std: "KHP (C₈H₅KO₄)", Ms: 204.22, nu: 1, ind: "фенолфталейн", c0: "#f8fafc", c1: "#f472b6", dry: "120 °C, 2 ц", blank: 0.02 },
    hcl: { n: "HCl ← 37 % нөөц, Na₂CO₃-аар", sh: "HCl", w: 37, rho: 1.184, Mw: 36.46, std: "Na₂CO₃", Ms: 105.99, nu: 2, ind: "бромкрезол ногоон (ойролцоо CO₂-ыг буцалгаж зайлуулна)", c0: "#60a5fa", c1: "#a3e635", dry: "270 °C, 1 ц", blank: 0.03 },
    h2so4: { n: "H₂SO₄ ← 96 % нөөц, Na₂CO₃-аар", sh: "H₂SO₄", w: 96, rho: 1.835, Mw: 98.08, std: "Na₂CO₃", Ms: 105.99, nu: 1, ind: "бромкрезол ногоон", c0: "#60a5fa", c1: "#a3e635", dry: "270 °C, 1 ц", blank: 0.03 },
  };
  const FTOL = { 250: 0.15, 500: 0.25, 1000: 0.40 };      // ISO 1042 A ангиллын хэмжих колбын хүлцэл, мл
  // уусах чанар, г / 100 г ус (сургалтын хүснэгт)
  const SOL = {
    na2so4: { n: "Na₂SO₄ (Глауберын давс ↔ тэнвэрт)", T: [0, 10, 20, 25, 30, 32.4, 40, 50, 60, 80, 100], S: [4.76, 9.0, 19.4, 28.0, 40.8, 49.7, 48.8, 46.7, 45.3, 43.7, 42.5] },
    na2co3: { n: "Na₂CO₃ (сод, декагидрат)", T: [0, 10, 20, 25, 30, 35.4, 40, 60, 80, 100], S: [7.0, 12.5, 21.5, 29.4, 39.7, 49.7, 48.8, 46.4, 45.1, 44.7] },
    kcl: { n: "KCl (калийн хлорид)", T: [0, 10, 20, 30, 40, 50, 60, 80, 100], S: [28.0, 31.2, 34.2, 37.2, 40.1, 42.6, 45.8, 51.3, 56.3] },
  };
  const BETA = 2.1e-4, PKA = 4.756, KW = 1.008e-14, CODES = ["calc", "prep", "titr", "budget", "buf", "solu"];
  const tt = () => TIT[P.tit] || TIT.naoh;
  let seed = 1, log = [], st = null, anim = null, dirty = true;
  const g8 = gate(8);
  const cStock = (t) => 10 * t.w * t.rho / t.Mw, bStock = (t) => t.w / ((100 - t.w) * t.Mw) * 1000;
  function fresh() { st = { prep: null, reps: [], bud: null, buf: null, solu: null, last: "" }; log = []; }
  const davies = (I) => Math.pow(10, -0.509 * (Math.sqrt(I) / (1 + Math.sqrt(I)) - 0.3 * I));
  function bufComp(pHt, Cb) {           // Дэвисийн идэвхийн залруулгатай Гендерсон–Хассельбальх (давталтаар)
    let g = 1, r = 1; for (let i = 0; i < 30; i++) { r = Math.pow(10, pHt - PKA) / g; const I = Cb * r / (1 + r); g = davies(I); }
    return { r, g, Ka: Math.pow(10, -PKA) / (g * g), Kw: KW / (g * g) };
  }
  function bufPH(Cb, fA, v, V0, B, base = true) {   // V0 мл буфер + v мл 0.1 М NaOH: цэнэгийн баланс
    const CT = Cb * V0 / (V0 + v), Na = (Cb * fA * V0 + 0.1 * v) / (V0 + v);
    if (!base) { const h = (-Na + Math.sqrt(Na * Na + 4 * KW)) / 2; return -Math.log10(h); }
    const f = (lh) => { const h = Math.pow(10, lh); return Na + h - B.Kw / h - CT * B.Ka / (B.Ka + h); };
    const lh = bisect(f, -14, 0); return -Math.log10(B.g * Math.pow(10, lh));
  }
  /* ---- 3D: нөөц лонх, хэмжих колба, пипетк, жин, бюретк + конус колба, pH метр + буфер, халаалттай нөөцийн сав, самбар ---- */
  const bot = X.bottle({ color: "#e2e8f0", label: "50 %", h: 1.5, r: 0.36 }); X.add(bot, -6.9, 0, -1.6);
  const vfP = [[0.001, 0], [0.45, 0], [0.56, 0.1], [0.62, 0.34], [0.57, 0.62], [0.36, 0.86], [0.11, 1.02], [0.085, 1.08], [0.085, 2.15], [0.105, 2.2]];
  const vf = X.add(X.lathe(vfP, X.glass(), { seg: 36 }), -4.9, 0, -0.6); vf.renderOrder = 2;
  const vlM = own(X, "#dbeafe", { op: 0.7, r: 0.1 }), vliq = X.add(X.lathe([[0.001, 0.02], [0.43, 0.02], [0.53, 0.11], [0.59, 0.34], [0.54, 0.6], [0.34, 0.84], [0.1, 1.0], [0.07, 1.06], [0.07, 1.74], [0.001, 1.74]], vlM, { seg: 32 }), -4.9, 0, -0.6);
  vliq.renderOrder = 1; vliq.scale.y = 0.02;
  const mark = new T.Mesh(new T.TorusGeometry(0.088, 0.008, 6, 24), new T.MeshBasicMaterial({ color: X.col("#0f172a") })); mark.rotation.x = Math.PI / 2; X.add(mark, -4.9, 1.74, -0.6);
  X.tag(vf, "Хэмжих колба (ISO 1042, A ангилал) — товшиж уусмал бэлтгэнэ", () => I.onAction("prep"));
  const pip = X.add(X.cyl(0.03, 0.03, 1.7, X.glass()), -5.9, 0.9, -0.6); pip.visible = false;
  const bal = X.device({ w: 1.1, h: 0.34, d: 1.2, color: "#f1f5f9", screen: { w: 0.66, h: 0.16, y: 0.21, px: 256, bg: "#111827", fg: "#fef08a" } }); X.add(bal.g, -3.0, 0, 1.3);
  X.add(X.box(0.95, 0.66, 0.9, X.glass()), -3.0, 0.34, 1.2);
  const sd = X.stand(5.6); X.add(sd.g, -0.6, 0, -0.4); const cl = sd.clamp(4.9, 1.05);
  const bur = X.vessel("burette", { r: 0.085, h: 4.0, color: tt().c0, level: 0.95, marks: 50 }); bur.g.position.y = -2.95; cl.add(bur.g);
  const fl = X.vessel("flask", { r: 0.6, h: 1.35, color: tt().c0, level: 0.25 }); X.add(fl.g, -0.55, 0, -0.95);
  X.tag(fl.g, "Титрлэх конус колба (анхдагч стандарт + индикатор) — товшиж давталт хийнэ", () => I.onAction("titr"));
  const phm = X.device({ w: 0.95, h: 0.5, d: 0.8, color: "#f8fafc", screen: { w: 0.66, h: 0.27, y: 0.33, px: 256, bg: "#0b2530", fg: "#67e8f9" }, label: "pH" }); X.add(phm.g, 2.2, 0, 0.9);
  const bb = X.vessel("beaker", { r: 0.34, h: 0.7, color: "#fef3c7", level: 0.6 }); X.add(bb.g, 3.3, 0, 0.9);
  X.add(X.cyl(0.035, 0.035, 1.0, "#cbd5e1", { r: 0.3 }), 3.3, 0.28, 0.9);
  X.tag(bb.g, "Ацетатын буфер, pH электрод — товшиж багтаамж хэмжинэ", () => I.onAction("buf"));
  const stk = new T.Group(); stk.add(tank(X, 0.62, 2.1, "#cbd5e1")); const jk = tank(X, 0.68, 1.3, "#f97316", { r: 0.6, m: 0.2 }); jk.position.y = 0.2; stk.add(jk);
  for (const a of [0, 2.1, 4.2]) { const lg = X.cyl(0.04, 0.04, 0.4, "#475569", { m: 0.6 }); lg.position.set(Math.cos(a) * 0.5, -0.4, Math.sin(a) * 0.5); stk.add(lg); }
  const tsc = X.screen(0.9, 0.42, { px: 256, bg: "#1c1917", fg: "#fdba74" }); tsc.mesh.position.set(0, 1.65, 0.7); stk.add(tsc.mesh); X.add(stk, 5.6, 0.4, -1.2);
  X.tag(stk, "Халаалттай нөөцийн сав (дулаан хадгалах хүрэмтэй) — товшиж уусах чанар шалгана", () => I.onAction("solu"));
  const bd = stand(X, 4.2, 2.2, 2.5); X.add(bd.g, 1.6, 0, -3.0);

  function board() {
    const t = tt(), p = st.prep, R = st.reps, c = R.length ? mean(R.map((q) => q.c20)) : null, s = R.length > 1 ? sdev(R.map((q) => q.c20)) : null;
    hmi(bd.scr, `Уусмал: ${t.sh} ≈ ${nf(+P.ct, 3)} моль/л, ${+P.Vf} мл`, [
      ["Нөөц: w / c / b", `${t.w} % / ${nf(cStock(t), 2)} М / ${nf(bStock(t), 1)} моль/кг`],
      ["Авах нөөцийн эзэлхүүн", `${nf(+P.ct * +P.Vf / cStock(t), 3)} мл`],
      ["Бэлтгэсэн (нэрлэсэн) c", p ? `${nf(p.cn, 4)} М ± ${nf(p.urel * 100, 2)} %` : "—"],
      ["Стандартчилсан c(20 °C)", c != null ? `${nf(c, 5)} М` : "—", "#86efac"],
      ["Давталт n / RSD", R.length ? `${R.length} / ${s != null ? nf(s / c * 100, 3) + " %" : "—"}` : "—", s != null && s / c > 0.002 ? "#fca5a5" : null],
      ["U (k = 2)", st.bud ? `${nf(st.bud.U, 5)} М (${nf(st.bud.urel * 200, 3)} %)` : "—"],
      ["Буфер β хэмж. / онол", st.buf ? `${nf(st.buf.bm, 4)} / ${nf(st.buf.bt, 4)}` : "—"],
      ["Хадгалах T_min", st.solu ? `${st.solu.Tmin == null ? "> 100" : nf(st.solu.Tmin, 1)} °C` : "—", st.solu && !st.solu.ok ? "#fca5a5" : null],
    ]);
    const m = R.length ? R[R.length - 1].m : 0; bal.scr.set([`${nf(m, 4)} g`]);
    phm.scr.set(st.buf ? [`pH ${nf(st.buf.pH0, 2)}`] : ["pH --.--"]);
    tsc.set(st.solu ? [`${nf(+P.Tst, 0)} °C`, st.solu.ok ? "OK" : "ТАЛСЖИНО"] : [`${nf(+P.Tst, 0)} °C`]);
  }
  function apply(e, quiet) {
    const code = e[0], k = log.length, r = subRng(seed, k), row = (a) => { if (!quiet) X.row(a); };
    const t = TIT[oneOf(e[1], Object.keys(TIT), "")] || tt();
    if ((code === "titr" || code === "budget") && !st.prep) { if (!quiet) X.note("Эхлээд уусмалаа бэлтгэнэ үү."); return false; }
    if (code === "budget" && st.reps.length < 2) { if (!quiet) X.note("Дор хаяж 2 (зөвлөмж 3) давталт хийнэ үү."); return false; }
    log.push(e); st.last = code;
    if (code === "calc") {
      const ct = num(e[2], 0.01, 1, 0.1), Vf = int(e[3], 250, 1000, 1000), cs = cStock(t), Vs = ct * Vf / cs;
      row(["Хувиргалт", `${t.sh} ${t.w} %, ρ = ${t.rho} г/мл`, nf(cs, 3), "моль/л", `b = ${nf(bStock(t), 2)} моль/кг; ${nf(Vs, 3)} мл → ${Vf} мл`]);
    } else if (code === "prep") {
      const ct = num(e[2], 0.01, 1, 0.1), Vf = int(e[3], 250, 1000, 1000), cs = cStock(t), Vs = ct * Vf / cs, Vp = Vs <= 10 ? 10 : Vs <= 25 ? 25 : 50, tp = Vp === 10 ? 0.05 : Vp === 25 ? 0.1 : 0.15, tf = FTOL[Vf] || 0.4;
      const uW = 0.5 / Math.sqrt(3) / t.w, uR = 0.001, uP = tp / Math.sqrt(3) / Vs, uF = tf / Math.sqrt(3) / Vf, uT = BETA * 3 / Math.sqrt(3), urel = Math.sqrt(uW * uW + uR * uR + uP * uP + uF * uF + uT * uT);
      const u = (a) => (2 * r() - 1) * a, carb = t.sh === "NaOH" ? -0.004 * r() : 0;
      const cTrue = ct * (1 + u(0.5) / t.w + u(0.001) + u(tp) / Vs - u(tf) / Vf + carb);
      st.prep = { t: P.tit, cn: ct, cTrue, Vs, Vp, Vf, urel, bur: u(0.03), parts: [uW, uR, uP, uF, uT] }; st.reps = []; st.bud = null;
      row(["Бэлтгэл", `${nf(Vs, 3)} мл нөөц (${Vp} мл пипетк ±${tp}) → ${Vf} мл (±${tf})`, nf(ct, 4), "моль/л", `стандартчлаагүй u_rel = ${nf(urel * 100, 2)} %`]);
    } else if (code === "titr") {
      const p = st.prep, tp = TIT[p.t] || t, mstd = num(e[2], 0.05, 1.5, 0.45), T = num(e[3], 10, 35, 20), m = mstd * (0.97 + 0.06 * r()), P0 = 0.9995 + 0.0004 * (r() - 0.5);
      const Vt = m * P0 * tp.nu / (tp.Ms * p.cTrue) * 1000, V = Vt * (1 + BETA * (T - 20)) + p.bur * Vt / 50 + tp.blank + 0.008 * r.g();
      if (V > 50) { log.pop(); if (!quiet) X.note(`Эквивалент ${nf(V, 1)} мл > 50 мл бюретк — стандартын жинг багасга.`); return false; }
      const cT = m * 0.9995 * tp.nu / (tp.Ms * (V - tp.blank)) * 1000, c20 = cT * (1 + BETA * (T - 20)); st.reps.push({ m, V, cT, c20, T }); st.bud = null;
      row([`Давталт #${st.reps.length}`, `${tp.std}: ${nf(m, 4)} г, V = ${nf(V, 2)} мл, ${nf(T, 1)} °C`, nf(c20, 5), "моль/л (20 °C)", V < 20 ? "V < 20 мл — уншилтын харьцангуй алдаа өсөнө" : `${tp.ind}`]);
    } else if (code === "budget") {
      const p = st.prep, tp = TIT[p.t] || t, R = st.reps, c = mean(R.map((q) => q.c20)), mm = mean(R.map((q) => q.m)), VV = mean(R.map((q) => q.V));
      const um = Math.SQRT2 * 0.15e-3 / Math.sqrt(3) / mm, uP = 0.0005 / Math.sqrt(3), uM = 0.0038 / tp.Ms, uV = Math.sqrt((0.05 / Math.sqrt(3)) ** 2 + (VV * BETA * 2 / Math.sqrt(3)) ** 2) / VV, uRep = sdev(R.map((q) => q.c20)) / c / Math.sqrt(R.length);
      const urel = Math.sqrt(um * um + uP * uP + uM * uM + uV * uV + uRep * uRep); st.bud = { c, urel, U: 2 * urel * c, parts: [um, uP, uM, uV, uRep] };
      row(["GUM төсөв", `u(m) ${nf(um * 100, 3)}, u(P) ${nf(uP * 100, 3)}, u(V) ${nf(uV * 100, 3)}, u(давт) ${nf(uRep * 100, 3)} %`, nf(2 * urel * c, 5), "моль/л (U, k = 2)", `харьц. ${nf(urel * 200, 3)} % ↔ бэлтгэлээр ${nf(p.urel * 200, 2)} %`]);
    } else if (code === "buf") {
      const pHt = num(e[1], 3.5, 6, 4.76), Cb = num(e[2], 0.01, 0.5, 0.1), Vf = int(e[3], 250, 1000, 1000), B = bufComp(pHt, Cb), fA = B.r / (1 + B.r), n = Cb * Vf / 1000;
      const mNa = n * fA * 136.08, vHA = n * (1 - fA) * 60.05 / 0.998 / 1.049, V0 = 50, pts = [], wat = [], dpH = r.g() * 0.01;
      for (let i = 0; i <= 40; i++) { const v = i * 0.25, cb = 0.1 * v / (V0 + v) * 1000; pts.push([cb, bufPH(Cb, fA, v, V0, B) + dpH]); wat.push([cb, bufPH(0, 0, v, V0, B, false)]); }
      const h = Math.pow(10, -pHt) / B.g, bt = 2.303 * (B.Kw / h + h + Cb * B.Ka * h / (B.Ka + h) ** 2), bm = (pts[2][0] / 1000) / Math.max(1e-6, pts[2][1] - pts[0][1]);
      st.buf = { pHt, Cb, mNa, vHA, bt, bm, pH0: pts[0][1], pts, wat, g: B.g };
      row(["Буфер", `NaOAc·3H₂O ${nf(mNa, 3)} г + CH₃COOH ${nf(vHA, 2)} мл → ${Vf} мл (γ± = ${nf(B.g, 3)})`, nf(pts[0][1], 3), "pH", `β хэмж. ${nf(bm, 4)} ↔ онол ${nf(bt, 4)} моль/(л·pH)`]);
    } else if (code === "solu") {
      const sk = oneOf(e[1], Object.keys(SOL), "na2so4"), S = SOL[sk], w = num(e[2], 1, 45, 25), Tst = num(e[3], 0, 60, 15), need = w / (100 - w) * 100, have = interp(S.T, S.S, Tst);
      let Tmin = null; for (let T = 0; T <= 100; T += 0.1) if (interp(S.T, S.S, T) >= need) { Tmin = T; break; }
      const Smax = Math.max(...S.S); st.solu = { sk, w, Tst, need, have, Tmin, ok: have >= need, over: need > Smax };
      row(["Уусах чанар", `${S.n}: ${nf(w, 1)} % = ${nf(need, 1)} г/100 г ус`, nf(have, 1), "г/100 г ус", need > Smax ? "аль ч T-д ханасан — найрлагыг багасга" : have >= need ? `${nf(Tst, 0)} °C-д ханаагүй (T_min ${nf(Tmin, 1)} °C)` : `${nf(Tst, 0)} °C-д ТАЛСЖИНО — ≥ ${nf(Tmin + 5, 0)} °C-д халаа`]);
    }
    return true;
  }
  function chart(kind) {
    if (kind === "titr" || kind === "budget" || kind === "prep") {
      X.chartCfg({ x: "Давталт №", y: "c(20 °C), моль/л", type: "both", series: [{ n: "Давталт", c: "#2563eb" }, { n: "Дундаж", c: "#16a34a" }] });
      const R = st.reps; X.plotSet(0, R.map((q, i) => [i + 1, q.c20])); if (R.length) { const c = mean(R.map((q) => q.c20)); X.plotSet(1, [[0.5, c], [R.length + 0.5, c]]); }
      if (kind === "budget" && st.bud) { const b = st.bud.parts; X.chartCfg({ x: "Бүрэлдэхүүн", y: "u_rel, %" }); X.bars([["m (жин)", b[0] * 100, "#2563eb"], ["P (цэвэршил)", b[1] * 100, "#f59e0b"], ["M (моль масс)", b[2] * 100, "#94a3b8"], ["V (бюретк, T)", b[3] * 100, "#10b981"], ["Давталт", b[4] * 100, "#a855f7"]]); }
    } else if (kind === "buf" && st.buf) {
      X.chartCfg({ x: "Нэмсэн NaOH, ммоль/л", y: "pH", type: "line", series: [{ n: "Ацетатын буфер", c: "#2563eb" }, { n: "Ус (харьцуулалт)", c: "#dc2626" }] });
      X.plotSet(0, st.buf.pts); X.plotSet(1, st.buf.wat);
    } else if (kind === "solu" && st.solu) {
      const S = SOL[st.solu.sk]; X.chartCfg({ x: "T, °C", y: "Уусах чанар, г/100 г ус", type: "line", series: [{ n: S.n, c: "#2563eb" }, { n: "Нөөцийн найрлага", c: "#dc2626" }, { n: "Хадгалах T", c: "#f59e0b" }] });
      const pts = []; for (let T = 0; T <= 100; T += 2) pts.push([T, interp(S.T, S.S, T)]); X.plotSet(0, pts); X.plotSet(1, [[0, st.solu.need], [100, st.solu.need]]); X.plotSet(2, [[st.solu.Tst, 0], [st.solu.Tst, 60]]);
    }
  }
  function conclude(code) {
    if (code === "budget" && st.bud) {
      const b = st.bud, p = st.prep, i = b.parts.indexOf(Math.max(...b.parts)), nm = ["жинлэлт", "стандартын цэвэршил", "моль масс", "бюретк ба температур", "давталт"][i];
      X.result(`<b>c(${tt().sh}, 20 °C) = ${nf(b.c, 5)} ± ${nf(b.U, 5)} моль/л</b> (k = 2, n = ${st.reps.length}). Харьцангуй U = ${nf(b.urel * 200, 3)} % — зөвхөн бэлтгэлээр (нөөцийн w, пипетк, колба) тооцвол ${nf(p.urel * 200, 2)} % байх байсан тул <b>стандартчлал ${nf(p.urel / b.urel, 0)} дахин нарийвчлалтай</b>. Хамгийн том бүрэлдэхүүн — ${nm}. ${b.parts[4] * 100 > 0.1 ? "Давталтын RSD их — эцсийн цэгийг нэг өнгөнд хүргэ." : "RSD ≤ 0.2 % — хүлээн авна."}`);
      X.step(3);
    } else if (code === "buf" && st.buf) {
      const B = st.buf; X.result(`<b>Буфер pH ${nf(B.pH0, 2)}</b> (зорилт ${nf(B.pHt, 2)}): NaOAc·3H₂O ${nf(B.mNa, 2)} г, мөсөн цууны хүчил ${nf(B.vHA, 2)} мл. Хэмжсэн β = ${nf(B.bm, 4)}, онолын β = 2.303(K<sub>w</sub>/[H⁺] + [H⁺] + C·K<sub>a</sub>[H⁺]/(K<sub>a</sub>+[H⁺])²) = ${nf(B.bt, 4)} моль/(л·pH); хамгийн их β = 0.576·C = ${nf(0.576 * B.Cb, 4)} нь pH = pKa = ${PKA}-д. Ижил NaOH усанд pH-ийг ${nf(B.wat[2][1] - 7, 1)} нэгжээр өсгөнө.`);
      X.step(4);
    } else if (code === "solu" && st.solu) {
      const s = st.solu; X.result(s.over ? `<b>${nf(s.w, 1)} %-ийн нөөц ямар ч температурт ханасан</b> — найрлагыг багасга.` : s.ok ? `<b>${nf(s.Tst, 0)} °C-д ханаагүй</b> (${nf(s.have, 1)} ≥ ${nf(s.need, 1)} г/100 г ус). Хамгийн бага хадгалах температур ${nf(s.Tmin, 1)} °C; хоолой, хавхлагыг ≥ ${nf(s.Tmin + 5, 0)} °C-д байлгах нь найдвартай.` : `<b>${nf(s.Tst, 0)} °C-д ТАЛСЖИНО</b>: уусах чанар ${nf(s.have, 1)} &lt; ${nf(s.need, 1)} г/100 г ус. Сав, хоолойг ≥ ${nf(s.Tmin + 5, 0)} °C-д дулаан хадгалах хүрэм/цахилгаан халаалтаар барина, эсвэл найрлагыг бууруулна.`);
      X.step(5);
    }
  }
  function act(code) {
    const e = code === "calc" || code === "prep" ? [code, P.tit, +P.ct, +P.Vf] : code === "titr" ? [code, P.tit, +P.mstd, +P.T] : code === "buf" ? [code, +P.pHt, +P.Cb, +P.Vf] : code === "solu" ? [code, P.salt, +P.wst, +P.Tst] : [code];
    if (!apply(e, false)) return;
    if (code === "calc") X.step(0);
    if (code === "prep") { anim = { k: "prep", t: 0, dur: 2.2 }; X.step(1); bur.setColor(tt().c0); }
    if (code === "titr") { anim = { k: "titr", t: 0, dur: 2.0 }; fl.setColor(tt().c0); X.step(2); }
    chart(code); conclude(code); dirty = true;
  }
  const I = {
    title: "Стандарт уусмал бэлтгэх: концентрацын хувиргалт, анхдагч стандартаар стандартчлах, GUM төсөв, буфер ба уусах чанар",
    goal: "Нөөц уусмалын <b>w, ρ</b>-ээс <b>c ба b</b>-г хувиргаж ≈ 0.1 моль/л уусмал бэлтгэх; <b>анхдагч стандартаар</b> (KHP эсвэл Na₂CO₃) титрлэн 20 °C-д залруулсан концентрацыг тогтоох; <b>A ангиллын шилэн сав</b>, жин, температурын бүрэлдэхүүнтэй <b>GUM</b> төсөв гаргаж «зөвхөн бэлтгэлээр»-тэй харьцуулах; ацетатын <b>буферийн багтаамжийг</b> хэмжиж онолтой тулгах; нөөц давсны уусмалын <b>хадгалах хамгийн бага температурыг</b> уусах чанарын муруйгаар тогтоох.",
    kit: ["Нөөц: NaOH 50 %, HCl 37 %, H₂SO₄ 96 % (паспорттай)", "Хэмжих колба 250/500/1000 мл (ISO 1042, A), хуваарьтай пипетк (ISO 835)", "Бюретк 50 мл (ISO 385, A), конус колба 250 мл", "Анхдагч стандарт: KHP (120 °C), Na₂CO₃ (270 °C), эксикатор", "Аналитик жин 0.1 мг", "pH метр, NaOAc·3H₂O, мөсөн цууны хүчил", "Хүрэмтэй нөөцийн сав, термометр"],
    theory: "<p><b>Хувиргалт:</b> c = 10·w·ρ/M (моль/л, w — %), b = w/((100 − w)·M)·1000 (моль/кг); шингэлэх: c₁V₁ = c₂V₂.</p>" +
      "<p><b>Стандартчлал:</b> c = m·P·ν/(M<sub>ст</sub>·(V − V<sub>хоосон</sub>))·1000; KHP + NaOH (ν = 1), Na₂CO₃ + 2HCl (ν = 2), Na₂CO₃ + H₂SO₄ (ν = 1). Уусмалын тэлэлт β ≈ 2.1·10⁻⁴ К⁻¹: c₂₀ = c<sub>T</sub>·(1 + β(T − 20)).</p>" +
      "<p><b>GUM (EURACHEM CG4, A2):</b> u<sub>c</sub>/c = √[(u<sub>m</sub>/m)² + (u<sub>P</sub>/P)² + (u<sub>M</sub>/M)² + (u<sub>V</sub>/V)² + (u<sub>давт</sub>)²]; хүлцлийг тэгш өнцөгт тархалтаар u = a/√3. A ангиллын хүлцэл: колба 1000 мл ±0.40, 500 ±0.25, 250 ±0.15; бюретк 50 мл ±0.05; пипетк 10 мл ±0.05 мл.</p>" +
      "<p><b>Буфер:</b> pH = pK<sub>a</sub> + lg(γ[A⁻]/[HA]), Дэвис: lg γ = −0.509(√I/(1+√I) − 0.3I); β = dC<sub>b</sub>/dpH = 2.303(K<sub>w</sub>/[H⁺] + [H⁺] + C·K<sub>a</sub>[H⁺]/(K<sub>a</sub>+[H⁺])²), β<sub>max</sub> = 0.576·C.</p>" +
      "<p><b>Уусах чанар:</b> нөөцийн w% → S<sub>шаард</sub> = 100w/(100 − w) г/100 г ус; S(T) ≥ S<sub>шаард</sub> байх хамгийн бага T нь хадгалалт, хоолойн дулаан хамгаалалтын тохиргоо. Na₂SO₄, Na₂CO₃ 32–35 °C орчимд гидрат ↔ усгүй шилжилттэй. Хүснэгтийн утга — сургалтын.</p>",
    safety: "Төвлөрсөн NaOH, H₂SO₄, HCl — арьс, нүдийг түлнэ: нүүрний хамгаалалт, хүчил-шүлтэд тэсвэртэй бээлий, хормогч. Шингэлэхдээ <b>хүчлийг ус руу</b> бага багаар (эсрэгээр нь хэзээ ч биш), колбыг хөргөнө — ялгарах дулаан их. HCl 37 % утаатай — татах шүүгээнд. Нүд угаах станц, саармагжуулах бодис бэлэн байна. Пипеткийг амаар сорохгүй — пипетк-сорогч.",
    steps: ["Нөөцийн w, ρ-гээр c, b-г хувиргаж авах эзэлхүүнийг тооцно", "Хэмжих колбод уусмал бэлтгэж, бэлтгэлийн тодорхойгүй байдлыг тооцно", "Анхдагч стандартаар 3 давталт титрлэж c(20 °C)-г тогтооно", "GUM төсөв гаргаж бэлтгэлийн u-тай харьцуулна", "Ацетатын буфер бэлтгэж багтаамжийг хэмжинэ", "Уусах чанарын муруйгаар хадгалах температурыг тогтооно"],
    params: [
      { k: "tit", n: "Уусмал ба стандарт", opts: Object.keys(TIT).map((k) => [k, TIT[k].n]), v: "naoh" },
      { k: "ct", n: "Зорилтот c", u: "моль/л", min: 0.02, max: 1, step: 0.01, v: 0.1 },
      { k: "Vf", n: "Хэмжих колба", opts: [["1000", "1000 мл"], ["500", "500 мл"], ["250", "250 мл"]], v: "1000" },
      { k: "mstd", n: "Анхдагч стандартын жин", u: "г", min: 0.1, max: 1.2, step: 0.01, v: 0.45 },
      { k: "T", n: "Лабораторийн температур", u: "°C", min: 15, max: 30, step: 0.5, v: 23 },
      { k: "pHt", n: "Буферийн зорилтот pH", min: 3.6, max: 5.8, step: 0.02, v: 4.76 },
      { k: "Cb", n: "Буферийн нийт концентрац", u: "моль/л", min: 0.01, max: 0.5, step: 0.01, v: 0.1 },
      { k: "salt", n: "Нөөц давс", opts: Object.keys(SOL).map((k) => [k, SOL[k].n]), v: "na2so4" },
      { k: "wst", n: "Нөөц давсны массын хувь", u: "%", min: 5, max: 40, step: 0.5, v: 25 },
      { k: "Tst", n: "Хадгалах температур", u: "°C", min: 0, max: 60, step: 1, v: 15 },
    ],
    actions: [{ k: "calc", n: "Хувиргаж тооцох", icon: "info" }, { k: "prep", n: "Уусмал бэлтгэх", pri: true, icon: "flask" }, { k: "titr", n: "Стандартчлах (давталт)", icon: "drop" }, { k: "budget", n: "GUM төсөв", icon: "check" },
      { k: "buf", n: "Буфер ба β", icon: "eye" }, { k: "solu", n: "Уусах чанар, хадгалалт", icon: "fire" }, { k: "seed", n: "Шинэ туршилт", icon: "shuffle" }],
    chart: { x: "Давталт №", y: "c(20 °C), моль/л", type: "both", series: [{ n: "Давталт", c: "#2563eb" }, { n: "Дундаж", c: "#16a34a" }] },
    cols: ["Алхам", "Нөхцөл", "Утга", "Нэгж", "Тайлбар"],
    view: { pos: [0.2, 6.8, 11.6], target: [-0.4, 1.6, -0.6] },
    reset() { seed = newSeed(); fresh(); anim = null; vliq.scale.y = 0.02; bur.setLevel(0.95); fl.setLevel(0.25); X.plotClear(); chart("titr"); X.result(null); dirty = true; },
    onParam(k) { if (k === "tit") { fresh(); vliq.scale.y = 0.02; bur.setColor(tt().c0); fl.setColor(tt().c0); X.plotClear(); X.result(null); bot.visible = true; } dirty = true; },
    onAction(k) {
      if (anim) anim.t = anim.dur;
      if (k === "seed") { seed = newSeed(); fresh(); X.plotClear(); chart("titr"); X.result(null); vliq.scale.y = 0.02; dirty = true; return; }
      if (CODES.includes(k)) act(k);
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (anim) {
        anim.t += dt; const u = clamp(anim.t / anim.dur, 0, 1);
        if (anim.k === "prep") { pip.visible = u < 0.5; vliq.scale.y = Math.max(0.02, u < 0.5 ? 0.05 : (u - 0.5) * 2); }
        if (anim.k === "titr") { const R = st.reps[st.reps.length - 1], V = R ? R.V : 20; bur.setLevel(0.95 - 0.85 * (V / 50) * u); fl.setLevel(0.25 + 0.2 * u); if (u > 0.92 && !anim.c) { anim.c = 1; fl.setColor(tt().c1); } }
        if (u >= 1) { anim = null; pip.visible = false; }
      }
      if (dirty && g8(dt)) { dirty = false; board(); }
    },
    read() {
      const t = tt(), R = st.reps, r = [["Нөөцийн c", nf(cStock(t), 3), "моль/л"], ["Нөөцийн b", nf(bStock(t), 2), "моль/кг"], ["Авах эзэлхүүн", nf(+P.ct * +P.Vf / cStock(t), 3), "мл"],
        ["Зөвлөх стандартын жин (≈ 40 мл)", nf(0.04 * +P.ct * t.Ms / t.nu, 3), "г"]];
      if (R.length) r.push(["c(20 °C) дундаж", nf(mean(R.map((q) => q.c20)), 5), "моль/л"]);
      if (R.length > 1) r.push(["RSD", nf(sdev(R.map((q) => q.c20)) / mean(R.map((q) => q.c20)) * 100, 3), "%"]);
      return r;
    },
    busy: () => !!anim,
    snap: () => ({ seed, log: log.map((e) => e.slice()) }),
    load(s) {
      if (!s) return; const ns = (+s.seed >>> 0) || seed, L2 = Array.isArray(s.log) ? s.log.slice(0, 80).filter((e) => Array.isArray(e) && CODES.includes(e[0])) : [];
      const same = ns === seed && log.length <= L2.length && log.every((e, i) => JSON.stringify(e) === JSON.stringify(L2[i]));
      if (!same) { seed = ns; fresh(); }
      for (let i = log.length; i < L2.length; i++) apply(L2[i].slice(0, 4), true);
      anim = null; vliq.scale.y = st.prep ? 1 : 0.02; dirty = true;
    },
    dispose() { mark.geometry.dispose(); mark.material.dispose(); },
  };
  return I;
};

/* ======================= sep — шүүлт (Рут, шахагдах бялуу, фильтр-пресс) ба тунгаалт (Кинч, Талмадж–Фитч) ======================= */
M.sep = (X) => {
  const P = X.p;
  // α₀ — 1 бар дахь бялуугийн хувийн эсэргүүцэл (м/кг), s — шахагдах илтгэгч, ε — сүвшил, ρs; тунгаалт: v_t (м/ц), n (Ричардсон–Заки), C_c, C_∞ (кг/м³)
  const SL = {
    caco3: { n: "Тунадасжуулсан CaCO₃ (PCC)", a0: 8e10, s: 0.3, eps: 0.5, rs: 2710, vt: 3.0, nz: 4.65, Cc: 380, Ci: 650, col: "#f1f5f9" },
    gyps: { n: "Гипс CaSO₄·2H₂O (фосфогипс)", a0: 6e9, s: 0.15, eps: 0.45, rs: 2320, vt: 6.0, nz: 4.0, Cc: 700, Ci: 1150, col: "#e7e5e4" },
    aloh: { n: "Al(OH)₃ гель тунадас", a0: 2e12, s: 0.8, eps: 0.75, rs: 2420, vt: 0.6, nz: 5.5, Cc: 90, Ci: 160, col: "#f8fafc" },
  };
  const CLOTH = { mono: ["PP монофиламент (≈ 25 мкм)", 4e9], multi: ["PP мультифиламент (≈ 10 мкм)", 1.6e10] };
  const A = 0.01, H0 = 0.36, AP = 20, VCH = 0.318, CODES = ["filt", "fit", "comp", "press", "settle", "tf"];
  const sl = () => SL[P.sl] || SL.caco3;
  const mu = (T) => 2.414e-5 * Math.pow(10, 247.8 / (T + 273.15 - 140));          // усны зуурамтгай чанар, Па·с (Вогель)
  function slurry(s, w, dp) {   // c — шүүгдэс 1 м³ тутамд хуурай бялуу, кг; vc — бялуугийн эзэлхүүн / шүүгдэс
    const eps = clamp(s.eps - 0.04 * s.s * Math.log(dp), 0.3, 0.9), m = 1 + eps * 1000 / ((1 - eps) * s.rs), c = 1000 * w / (1 - m * w), vc = c / ((1 - eps) * s.rs);
    return { eps, m, c, vc };
  }
  let seed = 1, log = [], st = null, anim = null, dirty = true;
  const g8 = gate(8);
  function fresh() { st = { cur: null, shown: 0, runs: [], comp: null, press: null, set: null, sshown: 0, tf: null }; log = []; }
  /* ---- 3D: даралтат навчин шүүлтүүр + хэмжих цилиндр, камерт фильтр-пресс, тунгаах цилиндр, өтгөрүүлэгчийн загвар, самбар ---- */
  const lf = new T.Group(); lf.add(tank(X, 0.42, 1.3, "#94a3b8")); X.add(lf, -6.6, 0.35, -1.0);
  for (const a of [0.5, 2.6, 4.7]) { const lg = X.cyl(0.04, 0.04, 0.4, "#475569", { m: 0.6 }); X.add(lg, -6.6 + Math.cos(a) * 0.32, 0, -1.0 + Math.sin(a) * 0.32); }
  const gauge = X.screen(0.42, 0.42, { px: 256, bg: "#f8fafc", fg: "#0f172a" }); gauge.mesh.position.set(-6.6, 1.95, -0.57); X.g.add(gauge.mesh);
  X.tag(lf, "Даралтат навчин шүүлтүүр (A = 100 см², VDI 2762) — товшиж туршилт хийнэ", () => I.onAction("filt"));
  pipe(X, [[-6.6, 0.35, -1.0], [-6.6, 0.15, -1.0], [-5.4, 0.15, -1.0], [-5.4, 1.9, -0.6]], 0.035, "#64748b");
  const rc = X.vessel("cyl", { r: 0.26, h: 2.2, color: "#e0f2fe", level: 0.0, marks: 10 }); X.add(rc.g, -5.4, 0, -0.6);
  const PL = 25, plM = imesh(X, boxG(0.09, 1.25, 1.25), own(X, "#475569", { r: 0.5 }), PL);
  const frame = new T.Mesh(mergeG([boxG(0.35, 1.7, 1.6, -3.0, 0, -1.6), boxG(0.35, 1.7, 1.6, 1.4, 0, -1.6)]), own(X, "#1e3a8a", { m: 0.4, r: 0.45 })); X.g.add(frame);
  pipe(X, [[-3.0, 1.55, -2.35], [1.4, 1.55, -2.35]], 0.06, "#334155"); pipe(X, [[-3.0, 1.55, -0.85], [1.4, 1.55, -0.85]], 0.06, "#334155");
  const hyd = X.add(X.cyl(0.16, 0.16, 1.1, "#ca8a04", { m: 0.5 }), 2.1, 0.85, -1.6); hyd.rotation.z = Math.PI / 2;
  const cakeM = imesh(X, boxG(0.07, 1.1, 1.1), own(X, sl().col, { r: 0.95 }), PL);
  const tray = X.add(X.box(4.6, 0.08, 1.9, "#64748b", { m: 0.5 }), -0.8, 0, -1.6);
  X.tag(frame, "Камерт фильтр-пресс (25 камер, 630 мм, A ≈ 20 м²) — товшиж мөчлөг оновчилно", () => I.onAction("press"));
  const sc = X.vessel("cyl", { r: 0.32, h: 3.7, color: "#f8fafc", level: 0.96, op: 0.25, marks: 10 }); X.add(sc.g, 3.6, 0, 0.6);
  const slM = own(X, sl().col, { r: 0.9 }), slab = X.add(new T.Mesh(cylG(0.28, 1, 0, 0, 0, 24), slM), 3.6, 0.2, 0.6);
  X.tag(sc.g, "1 л тунгаах цилиндр (H₀ = 360 мм) — товшиж тунгаалтын туршилт хийнэ", () => I.onAction("settle"));
  const th = new T.Group(); th.add(X.lathe([[0.02, 0], [1.6, 0.35], [1.6, 0.95], [1.66, 0.95], [1.66, 0.3], [0.08, -0.05]], own(X, "#94a3b8", { m: 0.4, r: 0.5, side: 1 }), { seg: 40 }));
  const wtr = X.add(new T.Mesh(new T.CircleGeometry(1.58, 40), own(X, "#7dd3fc", { op: 0.75, r: 0.1 })), 0, 0.9, 0); wtr.rotation.x = -Math.PI / 2; th.add(wtr);
  const rake = new T.Group(); rake.add(new T.Mesh(boxG(3.0, 0.06, 0.08, 0, 0.45, 0), own(X, "#1f2937", { m: 0.5 }))); rake.add(new T.Mesh(cylG(0.05, 1.0, 0, 0.45, 0), own(X, "#1f2937", { m: 0.5 }))); th.add(rake);
  th.add(new T.Mesh(boxG(3.6, 0.1, 0.3, 0, 1.25, 0), own(X, "#475569", { m: 0.5 }))); th.add(new T.Mesh(cylG(0.32, 0.5, 0, 0.75, 0, 20), own(X, "#64748b", { m: 0.5 })));
  X.add(th, 6.0, 0.4, -1.5); X.tag(th, "Өтгөрүүлэгчийн загвар (масштабгүй) — товшиж Талмадж–Фитчээр талбай тооцно", () => I.onAction("tf"));
  for (const [x, z] of [[4.8, -1.5], [7.2, -1.5], [6.0, -0.3], [6.0, -2.7]]) X.add(X.cyl(0.06, 0.06, 0.4, "#475569", { m: 0.6 }), x, 0, z);
  const bd = stand(X, 4.0, 2.2, 2.6); X.add(bd.g, -3.4, 0, -3.1);
  function platePos(open) { for (let i = 0; i < PL; i++) { const x = -2.7 + i * 0.15 + (open ? Math.max(0, i - 12) * 0.03 : 0); put(plM, i, x, 0.2, -1.6); put(cakeM, i, x + 0.075, 0.27, -1.6, 1, 1, 1); } plM.instanceMatrix.needsUpdate = cakeM.instanceMatrix.needsUpdate = true; }
  platePos(false); cakeM.visible = false;

  function filtData(e, r) {      // нэг туршилтын (seed, дараалал) уншилтууд: 15 с тутам, бялуу ≤ 25 мм эсвэл 300 с
    const s = SL[oneOf(e[1], Object.keys(SL), "caco3")], w = num(e[2], 0.02, 0.25, 0.1) , dp = num(e[3], 0.3, 8, 2), T = num(e[4], 5, 80, 20), Rm = (CLOTH[oneOf(e[5], Object.keys(CLOTH), "mono")] || CLOTH.mono)[1];
    const sp = slurry(s, w, dp), a = s.a0 * Math.pow(dp, s.s) * (1 + 0.04 * r.g()), m = mu(T), DP = dp * 1e5, K1 = m * a * sp.c / (2 * A * A * DP), K2 = m * Rm / (A * DP), pts = [];
    for (let t = 15; t <= 300; t += 15) { const V = (-K2 + Math.sqrt(K2 * K2 + 4 * K1 * t)) / (2 * K1), L = sp.vc * V / A; if (L > 0.025 && pts.length >= 4) break; const Vm = V * 1e6 * (t === 15 ? 1.04 : 1) + 1.2 * r.g(); pts.push([t, Math.max(1, Vm), L * 1000]); }
    return { s, w, dp, T, Rm, sp, a, mu: m, pts, K1, K2 };
  }
  function apply(e, quiet) {
    const code = e[0], k = log.length, r = subRng(seed, k), row = (q) => { if (!quiet) X.row(q); };
    if (code === "fit" && !st.cur) { if (!quiet) X.note("Эхлээд шүүлтийн туршилт хийнэ үү."); return false; }
    if (code === "comp" && new Set(st.runs.map((q) => q.dp)).size < 2) { if (!quiet) X.note("Хоёроос дээш өөр ΔP-д туршилт хийж тохируулна уу."); return false; }
    if (code === "tf" && !st.set) { if (!quiet) X.note("Эхлээд тунгаалтын туршилт хийнэ үү."); return false; }
    log.push(e);
    if (code === "filt") {
      st.cur = filtData(e, r); st.cur.fit = null; st.shown = quiet ? st.cur.pts.length : 0;
      const c = st.cur; row(["Шүүлт", `${c.s.n}, ${nf(c.w * 100, 0)} %, ΔP = ${nf(c.dp, 2)} бар, ${nf(c.T, 0)} °C`, nf(c.pts[c.pts.length - 1][1], 0), "мл", `t = ${c.pts[c.pts.length - 1][0]} с, бялуу ${nf(c.pts[c.pts.length - 1][2], 1)} мм`]);
    } else if (code === "fit") {
      const c = st.cur, f = lsq(c.pts.slice(1).map(([t, V]) => [V, t / V])); if (!f) { log.pop(); return false; }
      const K1 = f.b * 1e12, K2 = f.a * 1e6, DP = c.dp * 1e5, a = 2 * A * A * DP * K1 / (c.mu * c.sp.c), Rm = A * DP * K2 / c.mu;
      c.fit = { K1: f.b, K2: f.a, a, Rm, r2: f.r2 }; st.runs = st.runs.filter((q) => Math.abs(q.dp - c.dp) > 1e-6 || q.sl !== c.s); st.runs.push({ dp: c.dp, a, Rm, sl: c.s, c: c.sp.c, mu: c.mu, vc: c.sp.vc }); st.comp = null;
      row(["Рутын тохируулга", `t/V = ${nf(f.b, 5)}·V + ${nf(f.a, 3)} (R² = ${nf(f.r2, 4)})`, a.toExponential(2), "м/кг (α)", `Rm = ${Rm.toExponential(2)} 1/м`]);
    } else if (code === "comp") {
      const R = st.runs.filter((q) => q.sl === sl()), f = lsq(R.map((q) => [Math.log(q.dp * 1e5), Math.log(q.a)]));
      if (!f) { log.pop(); return false; } const s = f.b, a0 = Math.exp(f.a + s * Math.log(1e5)); st.comp = { s, a0, f, pts: R.map((q) => [Math.log(q.dp * 1e5), Math.log(q.a)]) };
      row(["Шахагдалт", `ln α = ${nf(f.a, 2)} + ${nf(s, 3)}·ln ΔP (${R.length} ΔP)`, nf(s, 3), "s", `α₀(1 бар) = ${a0.toExponential(2)} м/кг · ${s < 0.3 ? "бараг шахагдахгүй" : s < 0.6 ? "дунд зэрэг шахагдана" : "хүчтэй шахагдана — ΔP өсгөх нь үр ашиггүй"}`]);
    } else if (code === "press") {
      const td = num(e[1], 5, 120, 30) * 60, dp = num(e[2], 0.3, 8, 2), s = SL[oneOf(e[3], Object.keys(SL), "caco3")], w = num(e[4], 0.02, 0.25, 0.1), T = num(e[5], 5, 80, 20), sp = slurry(s, w, dp), m = mu(T);
      const R = st.runs.filter((q) => q.sl === s), last = R[R.length - 1], a = st.comp && R.length ? st.comp.a0 * Math.pow(dp, st.comp.s) : last ? last.a * Math.pow(dp / last.dp, s.s) : s.a0 * Math.pow(dp, s.s), Rm = last ? last.Rm : 1e10;
      const K1 = m * a * sp.c / (2 * AP * AP * dp * 1e5), K2 = m * Rm / (AP * dp * 1e5), Vmax = VCH / sp.vc, tmax = K1 * Vmax * Vmax + K2 * Vmax, curve = [];
      let best = { Q: 0, t: 0, V: 0 }; for (let i = 1; i <= 120; i++) { const t = tmax * i / 120, V = (-K2 + Math.sqrt(K2 * K2 + 4 * K1 * t)) / (2 * K1), Q = V / (t + td) * 3600; curve.push([t / 60, Q]); if (Q > best.Q) best = { Q, t, V }; }
      const lim = best.t >= tmax * 0.999; st.press = { td, dp, a, Rm, Vmax, tmax, best, lim, curve, sp, est: !last };
      row(["Фильтр-пресс", `A = ${AP} м², ΔP = ${nf(dp, 1)} бар, t_з = ${nf(td / 60, 0)} мин, α = ${a.toExponential(2)}`, nf(best.Q, 2), "м³/ц", `t_ш,опт = ${nf(best.t / 60, 1)} мин, V = ${nf(best.V, 2)} м³${lim ? " — камер дүүрснээр хязгаарлагдав" : ""}`]);
    } else if (code === "settle") {
      const s = SL[oneOf(e[1], Object.keys(SL), "caco3")], w = num(e[2], 0.02, 0.25, 0.1), rho = 1 / (w / s.rs + (1 - w) / 1000), C0 = w * rho, phi = C0 / s.rs, vs = s.vt * Math.pow(1 - phi, s.nz) / 60 * (1 + 0.03 * r.g());
      const hc = Math.min(H0 * 0.95, C0 * H0 / s.Cc), hi = Math.min(C0 * H0 / s.Ci, hc * 0.85), tc = (H0 - hc) / vs, kk = 0.6 * vs / Math.max(1e-4, hc - hi), pts = [], tEnd = Math.max(30, Math.min(240, tc * 5));
      const h = (t) => t <= tc ? H0 - vs * t : hi + (hc - hi) * Math.exp(-kk * (t - tc));
      for (let i = 0; i <= 40; i++) { const t = tEnd * i / 40; pts.push([t, Math.max(hi * 1000, h(t) * 1000 + 0.8 * r.g())]); }
      st.set = { s, w, C0, vs, hc, hi, tc, kk, pts, tEnd }; st.sshown = quiet ? pts.length : 0; st.tf = null;
      row(["Тунгаалт", `${s.n}, C₀ = ${nf(C0, 0)} кг/м³, H₀ = 360 мм`, nf(vs * 60 * 1000, 0), "мм/ц (тогтмол хурд)", `критик цэг: ${nf(tc, 1)} мин, ${nf(hc * 1000, 0)} мм`]);
    } else if (code === "tf") {
      const S = st.set, Cu = num(e[1], 100, 1500, 500), Qs = num(e[2], 0.5, 100, 10), hu = S.C0 * H0 / Cu;
      if (hu >= H0 * 0.98) { log.pop(); if (!quiet) X.note(`C_u = ${nf(Cu, 0)} кг/м³ ≤ C₀ = ${nf(S.C0, 0)} — өтгөрүүлэх шаардлагагүй, C_u-г өсгө.`); return false; }
      if (hu <= S.hi * 1.01) { log.pop(); if (!quiet) X.note(`C_u = ${nf(Cu, 0)} кг/м³ нь хамгийн их нягтралаас (${nf(S.s.Ci, 0)}) их — хүрэх боломжгүй.`); return false; }
      const tu = hu >= S.hc ? (H0 - hu) / S.vs : S.tc + (S.hc - hu) / (0.6 * S.vs), Au = tu * 60 / (S.C0 * H0), Ar = Qs * 1000 / 3600 * Au, A2 = Ar * 1.3, D = Math.sqrt(4 * A2 / Math.PI);
      st.tf = { Cu, Qs, hu, tu, Au, Ar, A2, D };
      row(["Талмадж–Фитч", `C_u = ${nf(Cu, 0)} кг/м³ → h_u = ${nf(hu * 1000, 0)} мм, t_u = ${nf(tu, 1)} мин`, nf(A2, 1), "м² (×1.3)", `A_u = ${nf(Au, 2)} м²·с/кг, D = ${nf(D, 1)} м при ${nf(Qs, 1)} т/ц`]);
    }
    return true;
  }
  function chart(kind) {
    if (kind === "filt" || kind === "fit") {
      X.chartCfg({ x: "V, мл", y: "t/V, с/мл", type: "both", series: [{ n: "Хэмжилт", c: "#2563eb" }, { n: "Шугаман тохируулга", c: "#dc2626" }] });
      const c = st.cur; if (!c) return; X.plotSet(0, c.pts.slice(0, Math.max(st.shown, 0)).map(([t, V]) => [V, t / V]));
      if (c.fit) { const V1 = c.pts[c.pts.length - 1][1]; X.plotSet(1, [[0, c.fit.K2], [V1, c.fit.K2 + c.fit.K1 * V1]]); }
    } else if (kind === "comp" && st.comp) {
      X.chartCfg({ x: "ln ΔP (Па)", y: "ln α (м/кг)", type: "both", series: [{ n: "Туршилт", c: "#2563eb" }, { n: "ln α = ln α′ + s·ln ΔP", c: "#dc2626" }] });
      const p = st.comp.pts, xs = p.map((q) => q[0]), x0 = Math.min(...xs) - 0.2, x1 = Math.max(...xs) + 0.2; X.plotSet(0, p); X.plotSet(1, [[x0, st.comp.f.a + st.comp.f.b * x0], [x1, st.comp.f.a + st.comp.f.b * x1]]);
    } else if (kind === "press" && st.press) {
      X.chartCfg({ x: "Шүүлтийн хугацаа t_ш, мин", y: "Бүтээмж Q, м³/ц", type: "line", series: [{ n: "Q = V/(t_ш + t_з)", c: "#2563eb" }, { n: "Оновчтой цэг", c: "#dc2626" }] });
      X.plotSet(0, st.press.curve); const b = st.press.best; X.plotSet(1, [[b.t / 60, 0], [b.t / 60, b.Q]]);
    } else if ((kind === "settle" || kind === "tf") && st.set) {
      X.chartCfg({ x: "t, мин", y: "Зааглын өндөр h, мм", type: "both", series: [{ n: "h(t) хэмжилт", c: "#2563eb" }, { n: "Шүргэгч (критик цэг)", c: "#dc2626" }, { n: "h_u", c: "#16a34a" }] });
      const S = st.set; X.plotSet(0, S.pts.slice(0, st.sshown));
      if (st.tf) { const f = st.tf, sl2 = S.hc > f.hu ? 0.6 * S.vs : S.vs, t0 = S.hc > f.hu ? S.tc : 0, h0 = S.hc > f.hu ? S.hc : H0, hInt = (h0 + sl2 * t0) * 1000; X.plotSet(1, [[0, hInt], [f.tu, f.hu * 1000]]); X.plotSet(2, [[0, f.hu * 1000], [S.tEnd, f.hu * 1000]]); }
    }
  }
  function conclude(code) {
    if (code === "fit" && st.cur?.fit) { const f = st.cur.fit; X.result(`<b>α = ${f.a.toExponential(2)} м/кг, Rm = ${f.Rm.toExponential(2)} 1/м</b> (ΔP = ${nf(st.cur.dp, 2)} бар, c = ${nf(st.cur.sp.c, 1)} кг/м³, μ = ${nf(st.cur.mu * 1000, 3)} мПа·с). Эхний цэгийг (булингартай эхний шүүгдэс) тохируулгад оруулаагүй. ${st.runs.length < 3 ? "Шахагдалтыг тогтоохын тулд өөр 2–3 ΔP-д давт." : ""}`); X.step(1); }
    if (code === "comp" && st.comp) { X.result(`<b>s = ${nf(st.comp.s, 3)}, α₀ = ${st.comp.a0.toExponential(2)} м/кг</b> — α = α₀·ΔPˢ. ${st.comp.s > 0.6 ? "Бялуу хүчтэй шахагддаг: ΔP өсгөхөд хурд бараг нэмэгдэхгүй (V ∝ ΔP^(1−s)/²); шүүх туслах бодис (диатомит) эсвэл флокулянт хэрэглэ." : "ΔP-г өсгөх нь бүтээмжийг нэмэгдүүлнэ."}`); X.step(2); }
    if (code === "press" && st.press) { const p = st.press, b = p.best; X.result(`<b>Оновчтой мөчлөг: t_ш = ${nf(b.t / 60, 1)} мин, V = ${nf(b.V, 2)} м³, Q = ${nf(b.Q, 2)} м³/ц</b> (t_з = ${nf(p.td / 60, 0)} мин). ${p.lim ? `Камер ${nf(p.tmax / 60, 1)} минутад дүүрнэ — бүтээмжийг камерын зузаан хязгаарлаж байна.` : "Rm ≈ 0 үед оновчтой нөхцөл t_ш ≈ t_з (Рутын тэгшитгэлийн dQ/dt = 0)."} ${p.est ? "α-г туршилтгүйгээр (сургалтын утга) авсан — эхлээд навчин туршилт хий." : ""}`); X.step(3); }
    if (code === "tf" && st.tf) { const f = st.tf; X.result(`<b>Өтгөрүүлэгчийн талбай A = ${nf(f.A2, 1)} м², D ≈ ${nf(f.D, 1)} м</b> (Q<sub>s</sub> = ${nf(f.Qs, 1)} т/ц, C₀ = ${nf(st.set.C0, 0)} → C<sub>u</sub> = ${nf(f.Cu, 0)} кг/м³, нөөцийн коэффициент 1.3). Талмадж–Фитч: критик цэг дээрх шүргэгч h<sub>u</sub> = C₀H₀/C<sub>u</sub>-тэй t<sub>u</sub> = ${nf(f.tu, 1)} мин-д огтлолцоно; A<sub>u</sub> = t<sub>u</sub>/(C₀H₀).`); X.step(5); }
  }
  function act(code) {
    const e = code === "filt" ? [code, P.sl, +P.w / 100, +P.dp, +P.T, P.cloth] : code === "press" ? [code, +P.td, +P.dp, P.sl, +P.w / 100, +P.T] : code === "settle" ? [code, P.sl, +P.w / 100] : code === "tf" ? [code, +P.Cu, +P.Qs] : [code];
    if (!apply(e, false)) return;
    if (code === "filt") { anim = { k: "filt", t: 0, dur: 5 }; X.plotClear(); X.step(0); }
    if (code === "settle") { anim = { k: "settle", t: 0, dur: 6 }; X.plotClear(); X.step(4); }
    if (code === "press") anim = { k: "press", t: 0, dur: 2.4 };
    chart(code); conclude(code); dirty = true;
  }
  function board() {
    const c = st.cur, n = c ? Math.min(st.shown, c.pts.length) : 0, q = n ? c.pts[n - 1] : null;
    hmi(bd.scr, "Шүүлт ба тунгаалт — туршилтын стенд", [
      ["Суспенз", sl().n], ["ΔP / T / даавуу", `${nf(+P.dp, 2)} бар / ${nf(+P.T, 0)} °C / ${(CLOTH[P.cloth] || CLOTH.mono)[0].split(" (")[0]}`],
      ["Шүүгдэс V / t", q ? `${nf(q[1], 0)} мл / ${q[0]} с` : "—"], ["Бялуу L", q ? `${nf(q[2], 1)} мм` : "—"],
      ["α / Rm", c?.fit ? `${c.fit.a.toExponential(2)} / ${c.fit.Rm.toExponential(1)}` : "—", "#86efac"], ["s (шахагдалт)", st.comp ? nf(st.comp.s, 3) : "—"],
      ["Пресс Q_опт", st.press ? `${nf(st.press.best.Q, 2)} м³/ц` : "—"], ["Өтгөрүүлэгч A / D", st.tf ? `${nf(st.tf.A2, 0)} м² / ${nf(st.tf.D, 1)} м` : "—"],
    ]);
    gauge.set((g, W, H) => { g.fillStyle = "#f8fafc"; g.fillRect(0, 0, W, H); g.strokeStyle = "#0f172a"; g.lineWidth = 8; g.beginPath(); g.arc(W / 2, H / 2, W * 0.44, 0, TAU); g.stroke();
      const v = clamp(+P.dp / 10, 0, 1), a = Math.PI * 0.75 + v * Math.PI * 1.5; g.strokeStyle = "#dc2626"; g.lineWidth = 6; g.beginPath(); g.moveTo(W / 2, H / 2); g.lineTo(W / 2 + Math.cos(a) * W * 0.36, H / 2 + Math.sin(a) * W * 0.36); g.stroke();
      txt(g, `${nf(+P.dp, 1)} бар`, W / 2, H * 0.78, { px: 34, a: "center", c: "#0f172a" }); });
  }
  function vis() {
    const c = st.cur, n = c ? Math.min(st.shown, c.pts.length) : 0; rc.setLevel(n ? clamp(c.pts[n - 1][1] / 1100, 0, 0.95) : 0);
    cakeM.visible = !!st.press; slM.color.copy(X.col(sl().col)); cakeM.material.color.copy(X.col(sl().col));
    const S = st.set, m = S ? Math.min(st.sshown, S.pts.length) : 0, h = S ? (m ? S.pts[m - 1][1] / 1000 : H0) : H0; slab.scale.set(1, Math.max(0.02, h / H0 * 3.3), 1);
  }
  const I = {
    title: "Шүүлт ба тунгаалт: Рутын тогтмол даралтын шүүлт, шахагдах бялуу, фильтр-прессийн мөчлөг, Кинч ба Талмадж–Фитч",
    goal: "Даралтат навчин шүүлтүүрээр тогтмол ΔP-д <b>V(t)</b>-г хэмжиж <b>t/V – V</b> шулуунаас бялуугийн хувийн эсэргүүцэл <b>α</b> ба даавууны <b>Rm</b>-ийг тодорхойлох; хэд хэдэн ΔP-ийн үр дүнгээр <b>шахагдах илтгэгч s</b>-ийг олох; үйлдвэрийн <b>фильтр-прессийн</b> мөчлөгийн оновчтой шүүлтийн хугацааг тооцох; цилиндрийн <b>үечилсэн тунгаалтаар</b> өтгөрүүлэгчийн талбайг <b>Талмадж–Фитчийн</b> аргаар тогтоох.",
    kit: ["Даралтат навчин шүүлтүүр A = 100 см² (VDI 2762), шахсан агаар, даралт тохируулагч", "Шүүх даавуу (PP моно/мультифиламент)", "1 л хэмжих цилиндр, секундомер", "Камерт фильтр-пресс 630 мм × 25 камер (A ≈ 20 м²)", "1 л тунгаах цилиндр, хуваарь (мм)", "Өтгөрүүлэгчийн загвар, флокулянт"],
    theory: "<p><b>Рутын тэгшитгэл (ΔP = const):</b> t/V = K₁·V + K₂, K₁ = μαc/(2A²ΔP), K₂ = μR<sub>m</sub>/(AΔP) → α = 2A²ΔP·K₁/(μc), R<sub>m</sub> = AΔP·K₂/μ. c = ρ<sub>w</sub>·w/(1 − m·w) — шүүгдэс 1 м³ тутмын хуурай бялуу, m — нойтон/хуурай бялуугийн массын харьцаа.</p>" +
      "<p><b>Шахагдах бялуу:</b> α = α₀·ΔPˢ (s = 0 — шахагдахгүй, s → 1 — гель); ln α – ln ΔP шулууны налуу = s. <b>μ(T):</b> μ = 2.414·10⁻⁵·10^(247.8/(T − 140)) Па·с.</p>" +
      "<p><b>Фильтр-пресс:</b> мөчлөг t<sub>ш</sub> + t<sub>з</sub> (угаах, задлах, угсрах); Q = V(t<sub>ш</sub>)/(t<sub>ш</sub> + t<sub>з</sub>) хамгийн их байх t<sub>ш</sub>; R<sub>m</sub> = 0 үед t<sub>ш,опт</sub> = t<sub>з</sub>. Камерын эзэлхүүн V<sub>к</sub> хязгаар: V<sub>max</sub> = V<sub>к</sub>/v<sub>c</sub>.</p>" +
      "<p><b>Тунгаалт (Кинч, 1952):</b> зааг тогтмол хурдаар v<sub>s</sub> = v<sub>t</sub>(1 − φ)ⁿ (Ричардсон–Заки) буурч, критик цэгээс шахагдах бүс эхэлнэ (Робертс: h − h<sub>∞</sub> = (h<sub>c</sub> − h<sub>∞</sub>)e<sup>−k(t − t<sub>c</sub>)</sup>). <b>Талмадж–Фитч (1955):</b> h<sub>u</sub> = C₀H₀/C<sub>u</sub>; критик цэг дээрх шүргэгч h<sub>u</sub>-г t<sub>u</sub>-д огтолно; A = Q<sub>s</sub>·t<sub>u</sub>/(C₀H₀)·SF. Суспензийн тогтмолууд — сургалтын утга.</p>",
    safety: "Даралтат шүүлтүүрийн таглааг даралтыг бүрэн буулгаж, хоосон агаарын хавхлагыг нээсний дараа л онгойлгоно; хамгаалах хавхлага 6 бар. Фильтр-прессийн гидравлик шахалтын үед ялтасны хооронд гар хийхгүй, гэрлийн хаалт ажиллаж байх; шүүгдэс цацрахаас нүүрний хамгаалалт. Фосфогипс (фтор, хүчил) — бээлий, нүдний шил. Өтгөрүүлэгчийн тармуурын хөтлөгчийг түгжээгүйгээр засварлахгүй (LOTO).",
    steps: ["Суспенз, ΔP, температур, даавууг сонгож навчин шүүлтүүрийн туршилт хийнэ", "t/V – V шулууныг тохируулж α, Rm-ийг тооцно", "2–3 өөр ΔP-д давтаж шахагдах илтгэгч s-ийг олно", "Фильтр-прессийн мөчлөгийн оновчтой t_ш-ийг тооцно", "1 л цилиндрт үечилсэн тунгаалтын муруйг бичнэ", "Талмадж–Фитчээр өтгөрүүлэгчийн талбай, диаметрийг тогтооно"],
    params: [
      { k: "sl", n: "Суспенз", opts: Object.keys(SL).map((k) => [k, SL[k].n]), v: "caco3" },
      { k: "w", n: "Хатуу бодисын массын хувь", u: "%", min: 2, max: 25, step: 0.5, v: 10 },
      { k: "dp", n: "Шүүлтийн даралтын зөрүү ΔP", u: "бар", min: 0.5, max: 6, step: 0.1, v: 2 },
      { k: "T", n: "Суспензийн температур", u: "°C", min: 10, max: 60, step: 1, v: 20 },
      { k: "cloth", n: "Шүүх даавуу", opts: Object.keys(CLOTH).map((k) => [k, CLOTH[k][0]]), v: "mono" },
      { k: "td", n: "Пресс: зогсолтын хугацаа t_з", u: "мин", min: 10, max: 90, step: 1, v: 30 },
      { k: "Cu", n: "Өтгөрүүлэгч: доод урсгалын C_u", u: "кг/м³", min: 100, max: 1200, step: 10, v: 500 },
      { k: "Qs", n: "Хатуу бодисын урсгал Q_s", u: "т/ц", min: 1, max: 50, step: 0.5, v: 10 },
    ],
    actions: [{ k: "filt", n: "Шүүлтийн туршилт", pri: true, icon: "play" }, { k: "fit", n: "t/V–V тохируулга", icon: "check" }, { k: "comp", n: "Шахагдалт s", icon: "board" }, { k: "press", n: "Пресс мөчлөг оновчлох", icon: "zap" },
      { k: "settle", n: "Тунгаалтын туршилт", icon: "timer" }, { k: "tf", n: "Талмадж–Фитч", icon: "info" }, { k: "seed", n: "Шинэ дээж", icon: "shuffle" }],
    chart: { x: "V, мл", y: "t/V, с/мл", type: "both", series: [{ n: "Хэмжилт", c: "#2563eb" }, { n: "Шугаман тохируулга", c: "#dc2626" }] },
    cols: ["Туршилт", "Нөхцөл", "Утга", "Нэгж", "Тайлбар"],
    view: { pos: [0.4, 7.2, 12.4], target: [-0.2, 1.1, -0.8] },
    reset() { seed = newSeed(); fresh(); anim = null; platePos(false); X.plotClear(); chart("filt"); X.result(null); vis(); dirty = true; },
    onParam() { vis(); dirty = true; },
    onAction(k) {
      if (anim) { anim.t = anim.dur; I.tick(0, 0); }
      if (k === "seed") { seed = newSeed(); fresh(); X.plotClear(); chart("filt"); X.result(null); vis(); dirty = true; return; }
      if (CODES.includes(k)) act(k);
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); rake.rotation.y += dt * 0.4;
      if (anim) {
        anim.t += dt; const u = clamp(anim.t / anim.dur, 0, 1);
        if (anim.k === "filt" && st.cur) { const n = Math.ceil(u * st.cur.pts.length); if (n !== st.shown) { st.shown = n; chart("filt"); vis(); dirty = true; } }
        if (anim.k === "settle" && st.set) { const n = Math.ceil(u * st.set.pts.length); if (n !== st.sshown) { st.sshown = n; chart("settle"); vis(); dirty = true; } }
        if (anim.k === "press") { platePos(u > 0.3 && u < 0.8); cakeM.visible = u < 0.4 || u > 0.8; }
        if (u >= 1) { anim = null; platePos(false); vis(); }
      }
      if (dirty && g8(dt)) { dirty = false; board(); }
    },
    read() {
      const s = sl(), sp = slurry(s, +P.w / 100, +P.dp), r = [["c (хуурай бялуу/шүүгдэс)", nf(sp.c, 1), "кг/м³"], ["Бялуугийн сүвшил ε", nf(sp.eps, 3)], ["μ(T)", nf(mu(+P.T) * 1000, 3), "мПа·с"]];
      if (st.cur?.fit) r.push(["α", st.cur.fit.a.toExponential(3), "м/кг"], ["Rm", st.cur.fit.Rm.toExponential(3), "1/м"]);
      if (st.set) r.push(["Тогтмол хурд v_s", nf(st.set.vs * 60 * 1000, 0), "мм/ц"], ["Критик цэг t_c", nf(st.set.tc, 1), "мин"]);
      return r;
    },
    busy: () => !!anim,
    snap: () => ({ seed, log: log.map((e) => e.slice()) }),
    load(s) {
      if (!s) return; const ns = (+s.seed >>> 0) || seed, L2 = Array.isArray(s.log) ? s.log.slice(0, 80).filter((e) => Array.isArray(e) && CODES.includes(e[0])) : [];
      const same = ns === seed && log.length <= L2.length && log.every((e, i) => JSON.stringify(e) === JSON.stringify(L2[i]));
      if (!same) { seed = ns; fresh(); }
      for (let i = log.length; i < L2.length; i++) apply(L2[i].slice(0, 6), true);
      if (st.cur) st.shown = st.cur.pts.length; if (st.set) st.sshown = st.set.pts.length; anim = null; platePos(false); vis(); dirty = true;
    },
    dispose() {},
  };
  return I;
};

/* ======================= cryst — хөргөлтийн кристаллжуулалт: MSZW (Нывлт), үечилсэн PBE, MSMPR ======================= */
M.cryst = (X) => {
  const P = X.p;
  // уусах чанар c* (кг/кг ус), ρc, kv, өсөлт G = kg·Δcᵍ (м/с), хоёрдогч үүсэлт B = kb·Δcᵇ·M_T (1/(кг·с)), MSZW: ΔT_max(10 К/ц), Нывлтын m — сургалтын утга
  const SYS = {
    kno3: { n: "KNO₃ – H₂O", T: [0, 10, 20, 30, 40, 50, 60, 70], S: [0.133, 0.209, 0.316, 0.458, 0.639, 0.855, 1.10, 1.38], rho: 2109, kv: 0.52, kg: 6e-6, g: 1.3, kb: 5e7, b: 2, dT10: 2.5, m: 2.6, col: "#e0f2fe" },
    alum: { n: "KAl(SO₄)₂·12H₂O – H₂O (хөнгөн цагааны шаб)", T: [0, 10, 20, 30, 40, 50, 60, 70], S: [0.0565, 0.076, 0.114, 0.166, 0.238, 0.364, 0.574, 0.90], rho: 1757, kv: 0.47, kg: 3e-6, g: 1.4, kb: 2e7, b: 2, dT10: 3.6, m: 2.2, col: "#f5f3ff" },
  };
  const NL = 100, DL = 20e-6, SIEVE = [0, 45, 63, 90, 125, 180, 250, 355, 500, 710, 1000, 1400], CODES = ["run", "nyvlt", "csd", "kin"];
  const sy = () => SYS[P.sys] || SYS.kno3;
  const cs = (S, T) => interp(S.T, S.S, T), dcdT = (S, T) => cs(S, T + 0.5) - cs(S, T - 0.5);
  const Lc = new Float64Array(NL); for (let i = 0; i < NL; i++) Lc[i] = (i + 0.5) * DL;
  const mu3 = (N) => { let s = 0; for (let i = 0; i < NL; i++) s += N[i] * Lc[i] ** 3; return s; };
  let seed = 1, log = [], st = null, anim = null, dirty = true;
  const g8 = gate(8);
  function fresh() { st = { msz: [], mp: [], B: null, csd: null, prev: null, nyv: null, kin: null, cur: null }; log = []; }
  function Tprof(B, t) {
    const u = clamp(t / B.tb, 0, 1);
    if (B.prof === "nat") return B.Tf + (B.T0 - B.Tf) * (Math.exp(-4 * u) - Math.exp(-4)) / (1 - Math.exp(-4));
    return B.prof === "lin" ? B.T0 - (B.T0 - B.Tf) * u : B.T0 - (B.T0 - B.Tf) * u * u * u;
  }
  function batchInit(e, r) {
    const S = SYS[oneOf(e[2], Object.keys(SYS), "kno3")], T0 = num(e[3], 25, 65, 50), Tf = Math.min(T0 - 5, num(e[4], 5, 40, 20)), tb = num(e[5], 30, 300, 120) * 60, prof = oneOf(e[6], ["nat", "lin", "cub"], "cub");
    const sp = num(e[7], 0, 15, 2) / 100, Ls = num(e[8], 40, 400, 150) * 1e-6, N = new Float64Array(NL), yth = cs(S, T0) - cs(S, Tf), ms = sp * yth;
    if (ms > 0) { let w = 0; const wt = new Float64Array(NL); for (let i = 0; i < NL; i++) { wt[i] = Math.exp(-0.5 * ((Lc[i] - Ls) / (0.15 * Ls)) ** 2); w += wt[i] * Lc[i] ** 3; } const k = ms / (S.rho * S.kv * w); for (let i = 0; i < NL; i++) N[i] = k * wt[i]; }
    return { S, T0, Tf, tb, prof, sp, Ls, N, t: 0, T: T0, c: cs(S, T0), ms, yth, kbM: Math.exp(0.08 * r.g()), prim: false, hist: [], tEnd: tb + 900, done: false, hk: 0 };
  }
  function batchStep(B, dtMax) {
    const S = B.S, dc = Math.max(0, B.c - cs(S, B.T)), G = S.kg * Math.pow(dc, S.g), dt = Math.max(0.5, Math.min(dtMax, G > 0 ? 0.8 * DL / G : dtMax));
    const T1 = Tprof(B, B.t + dt), bK = Math.max(0.5, (B.T - T1) / dt * 3600), MT = S.rho * S.kv * mu3(B.N), dmsz = dcdT(S, B.T) * S.dT10 * Math.pow(bK / 10, 1 / S.m);
    let Bn = S.kb * B.kbM * dc * dc * Math.max(MT, 1e-6); if (dc > dmsz) { Bn += 3e12 * Math.pow(dc, 4); B.prim = true; }
    const f = G * dt / DL; for (let i = NL - 1; i > 0; i--) B.N[i] += f * (B.N[i - 1] - B.N[i]); B.N[0] += Bn * dt - f * B.N[0];
    B.t += dt; B.T = T1; B.c -= S.rho * S.kv * mu3(B.N) - MT;
    if (B.t >= B.hk * 120) { B.hk++; if (B.hist.length < 400) B.hist.push([B.t / 60, dc * 1000, dmsz * 1000, B.T]); }
    if (B.t >= B.tEnd) B.done = true;
  }
  function csdOf(B) {   // массын тархалт, L10/50/90, CV, гарц
    const S = B.S, w = new Float64Array(NL); let tot = 0; for (let i = 0; i < NL; i++) { w[i] = B.N[i] * Lc[i] ** 3; tot += w[i]; }
    const q = (p) => { let a = 0; for (let i = 0; i < NL; i++) { a += w[i] / tot; if (a >= p) return Lc[i] * 1e6; } return Lc[NL - 1] * 1e6; };
    const MT = S.rho * S.kv * mu3(B.N), L50 = q(0.5);
    return { pts: Array.from({ length: NL }, (_, i) => [Lc[i] * 1e6, w[i] / tot * 100]), L10: q(0.1), L50, L90: q(0.9), CV: (q(0.84) - q(0.16)) / (2 * L50) * 100, yld: (MT - B.ms) / Math.max(1e-9, B.yth) * 100, fines: w.slice(0, 5).reduce((a, v) => a + v, 0) / tot * 100, prim: B.prim, sp: B.sp, prof: B.prof };
  }
  function apply(e, quiet) {
    const code = e[0], k = log.length, r = subRng(seed, k), row = (q) => { if (!quiet) X.row(q); };
    if (code === "nyvlt" && new Set(st.msz.map((q) => q.b)).size < 3) { if (!quiet) X.note("Нывлтын тохируулгад 3-аас доошгүй өөр хөргөлтийн хурдтай MSZW хэмжилт хэрэгтэй."); return false; }
    if (code === "csd" && !st.csd) { if (!quiet) X.note("Эхлээд үечилсэн кристаллжуулалтыг дуусгана уу."); return false; }
    if (code === "kin" && st.mp.length < 2) { if (!quiet) X.note("MSMPR-ийг 2-оос доошгүй τ-д ажиллуулна уу."); return false; }
    log.push(e);
    if (code === "run") {
      const reg = oneOf(e[1], ["msz", "batch", "msmpr"], "msz"), S = SYS[oneOf(e[2], Object.keys(SYS), "kno3")];
      if (reg === "msz") {
        const Ts = num(e[3], 25, 65, 45), b = num(e[4], 1, 60, 10), dT = S.dT10 * Math.pow(b / 10, 1 / S.m) * (1 + 0.05 * r.g()), Tn = Ts - dT, tc = [];
        for (let T = Ts + 5; T >= Tn - 3; T -= 0.1) tc.push([T, 2 + (T < Tn ? 95 * (1 - Math.exp(-(Tn - T) * 1.6)) : 0) + 0.6 * r.g()]);
        st.cur = { reg, Ts, b, dT, Tn, tc, sh: quiet ? tc.length : 0 }; st.msz.push({ b, dT, Ts, S });
        row(["MSZW (политерм)", `${S.n.split(" ")[0]}, T_ханасан ${nf(Ts, 1)} °C, b = ${nf(b, 1)} К/ц`, nf(Tn, 2) + " °C", "ΔT_max " + nf(dT, 2) + " К", `Δc_max = ${nf(dcdT(S, Ts) * dT * 1000, 1)} г/кг ус`]);
      } else if (reg === "batch") {
        const tt = num(e[9], 0, 1e6, 0); e[9] = 0; if (st.csd) st.prev = st.csd; st.B = batchInit(e, r); st.cur = { reg }; st.csd = null;
        if (quiet) { while (st.B.t < Math.min(tt, st.B.tEnd)) batchStep(st.B, 20); if (st.B.done) st.csd = csdOf(st.B); }
      } else {
        const Ts = num(e[3], 25, 65, 50), Tf = Math.min(Ts - 3, num(e[4], 5, 40, 20)), tau = num(e[5], 5, 240, 60) * 60;
        const dc = Math.pow(1 / (6 * S.rho * S.kv * S.kb * S.kg ** 3 * tau ** 4), 1 / (S.b + 3 * S.g)), MT = cs(S, Ts) - cs(S, Tf) - dc;
        if (MT <= 0) { log.pop(); if (!quiet) X.note("Тэжээл ашиглалтын температурт ханаагүй — T_тэжээл-ийг өсгө."); return false; }
        const G = S.kg * dc ** S.g, B0 = S.kb * dc ** S.b * MT, n0 = B0 / G, Gt = G * tau, cls = [];
        for (let j = 0; j < SIEVE.length - 1; j++) { const a = SIEVE[j] * 1e-6, bb = SIEVE[j + 1] * 1e-6; let m = 0; for (let q = 0; q < 40; q++) { const L = a + (q + 0.5) * (bb - a) / 40; m += S.rho * S.kv * L ** 3 * n0 * Math.exp(-L / Gt) * (bb - a) / 40; }
          const Lm = (a + bb) / 2, nb = m / (S.rho * S.kv * Lm ** 3) / (bb - a) * (1 + 0.05 * r.g()); cls.push({ Lm: Lm * 1e6, m: m / MT * 100, ln: Math.log(Math.max(1e-30, nb)) }); }
        const fit = lsq(cls.filter((q) => q.m > 0.5).map((q) => [q.Lm, q.ln])), Gf = fit ? -1 / (fit.b * tau) : G * 1e6, n0f = fit ? Math.exp(fit.a) : n0 * 1e-6;
        const R = { tau: tau / 60, Ts, Tf, G, B0, MT, dc, Gf, B0f: n0f * Gf, LD: 3 * Gf * tau, cls, fit }; st.mp.push(R); st.cur = { reg, R };
        row(["MSMPR", `τ = ${nf(tau / 60, 0)} мин, ${nf(Ts, 0)} → ${nf(Tf, 0)} °C, Δc = ${nf(dc * 1000, 1)} г/кг`, `G = ${nf(Gf * 60, 2)} мкм/мин`, `B⁰ = ${(n0f * Gf * 1e6).toExponential(2)} 1/(кг·с)`, `L_D = 3Gτ = ${nf(3 * Gf * tau, 0)} мкм, M_T = ${nf(MT * 1000, 0)} г/кг`]);
      }
    } else if (code === "nyvlt") {
      const R = st.msz.filter((q) => q.S === sy()), f = lsq(R.map((q) => [Math.log(q.dT), Math.log(q.b)]));
      if (!f || R.length < 3) { log.pop(); if (!quiet) X.note("Сонгосон системээр 3 хэмжилт хэрэгтэй."); return false; }
      st.nyv = { m: f.b, a: f.a, r2: f.r2, pts: R.map((q) => [Math.log(q.dT), Math.log(q.b)]) };
      row(["Нывлт", `ln b = ${nf(f.a, 2)} + ${nf(f.b, 2)}·ln ΔT_max (R² ${nf(f.r2, 3)})`, "m = " + nf(f.b, 2), "", `үүсэлтийн илэрхий эрэмбэ m`]);
    } else if (code === "kin") {
      const f = lsq(st.mp.map((q) => [Math.log(q.Gf), Math.log(q.B0f / q.MT)])); if (!f) { log.pop(); return false; }
      st.kin = { i: f.b, a: f.a, pts: st.mp.map((q) => [Math.log(q.Gf), Math.log(q.B0f / q.MT)]) };
      row(["Кинетик", `ln(B⁰/M_T) = ${nf(f.a, 1)} + ${nf(f.b, 2)}·ln G`, "i = " + nf(f.b, 2), "", `харьцангуй эрэмбэ i = b/g (онол ${nf(sy().b / sy().g, 2)})`]);
    }
    return true;
  }
  /* ---- 3D: хүрэмтэй шилэн кристаллжуулагч (20 л), хутгуур, термостат, булингар/Pt100 мэдрэгч, талстууд, MSMPR насос, самбар ---- */
  const VX = -1.2, VZ = -0.6, low = isLow(), NC = low ? 160 : 420;
  const jac = X.add(X.lathe([[0.02, 0.35], [1.05, 0.55], [1.15, 0.9], [1.15, 3.0], [1.2, 3.05]], own(X, "#bae6fd", { op: 0.22, r: 0.05, side: 1 }), { seg: 40 }), VX, 0, VZ); jac.renderOrder = 2;
  const ves = X.add(X.lathe([[0.02, 0.5], [0.8, 0.62], [0.95, 0.95], [0.95, 3.2], [1.02, 3.25]], X.glass(), { seg: 40 }), VX, 0, VZ); ves.renderOrder = 3;
  const liqM = own(X, sy().col, { op: 0.55, r: 0.1 }), liq = X.add(X.lathe([[0.02, 0.52], [0.78, 0.64], [0.92, 0.96], [0.92, 2.6], [0.02, 2.6]], liqM, { seg: 36 }), VX, 0, VZ); liq.renderOrder = 1;
  X.add(X.cyl(1.05, 1.05, 0.12, "#334155", { m: 0.4 }), VX, 3.25, VZ);
  const mot = X.add(X.rbox(0.5, 0.7, 0.5, 0.05, "#1f2937", { m: 0.4 }), VX, 3.37, VZ);
  const shaft = new T.Group(); shaft.add(new T.Mesh(cylG(0.035, 2.6, 0, 0.6, 0), own(X, "#cbd5e1", { m: 0.9, r: 0.2 })));
  for (let i = 0; i < 4; i++) { const bl = new T.Mesh(boxG(0.32, 0.03, 0.12, 0.2, 0, 0), own(X, "#cbd5e1", { m: 0.9, r: 0.2 })); bl.rotation.set(0.6, i * Math.PI / 2, 0); bl.position.y = 0.8; shaft.add(bl); }
  X.add(shaft, VX, 0, VZ);
  X.add(X.cyl(0.03, 0.03, 2.4, "#475569", { m: 0.6 }), VX + 0.6, 1.0, VZ + 0.3); X.add(X.cyl(0.045, 0.045, 2.4, "#0f766e", { m: 0.4 }), VX - 0.55, 1.0, VZ + 0.35);
  X.tag(ves, "20 л хүрэмтэй шилэн кристаллжуулагч (налуу 4 далавчит хутгуур) — товшиж ажиллуулна", () => I.onAction("run"));
  const thr = X.device({ w: 1.5, h: 1.6, d: 1.3, color: "#e2e8f0", screen: { w: 1.1, h: 0.5, y: 1.2, px: 320, bg: "#111827", fg: "#fbbf24" }, label: "Термостат" }); X.add(thr.g, -4.4, 0, -1.0);
  pipe(X, [[-3.65, 0.5, -0.6], [-2.6, 0.5, -0.6], [-2.35, 0.7, -0.6]], 0.05, "#0f172a", { m: 0.1, r: 0.8 }); pipe(X, [[-3.65, 1.1, -0.9], [-2.6, 1.1, -0.9], [-2.35, 2.8, -0.75]], 0.05, "#0f172a", { m: 0.1, r: 0.8 });
  const pump = X.add(X.rbox(0.7, 0.5, 0.5, 0.05, "#0ea5e9", { m: 0.3 }), 1.5, 0, 0.6); pipe(X, [[1.5, 0.5, 0.6], [1.5, 3.4, 0.6], [VX + 0.5, 3.4, VZ + 0.4], [VX + 0.5, 2.9, VZ + 0.4]], 0.04, "#94a3b8");
  const prod = X.vessel("beaker", { r: 0.45, h: 1.0, color: sy().col, level: 0.3 }); X.add(prod.g, 0.6, 0, 1.4);
  const cG = new T.OctahedronGeometry(1, 0), cM = own(X, "#f8fafc", { r: 0.15, m: 0.05 }), crys = imesh(X, cG, cM, NC);
  const cr = rng(99), cA = new Float32Array(NC), cR = new Float32Array(NC), cY = new Float32Array(NC), cS = new Float32Array(NC);
  for (let i = 0; i < NC; i++) { cA[i] = cr() * TAU; cR[i] = 0.15 + 0.7 * Math.sqrt(cr()); cY[i] = 0.7 + 1.8 * cr(); cS[i] = 0.6 + 0.8 * cr(); }
  const bd = stand(X, 4.2, 2.3, 2.5); X.add(bd.g, 3.4, 0, -2.6);
  let rot = 0, shownC = 0, sizeC = 0.02;
  function crystalsVis() {
    const B = st.B; let MT = 0, L = 0;
    if (B) { MT = B.S.rho * B.S.kv * mu3(B.N); let w = 0, s = 0; for (let i = 0; i < NL; i++) { const q = B.N[i] * Lc[i] ** 3; w += q; s += q * Lc[i]; } L = w > 0 ? s / w : 0; }
    else if (st.cur?.reg === "msmpr") { MT = st.cur.R.MT; L = 3 * st.cur.R.Gf * st.cur.R.tau * 60; }
    else if (st.cur?.reg === "msz") { const c = st.cur, n = Math.min(c.sh, c.tc.length); MT = n && c.tc[n - 1][1] > 10 ? 0.02 : 0; L = 3e-5; }
    shownC = Math.round(NC * clamp(Math.sqrt(MT / 0.4), 0, 1)); sizeC = clamp(L * 1e6 / 1000 * 0.09, 0.012, 0.09);
    liqM.opacity = 0.45 + 0.4 * clamp(MT / 0.4, 0, 1);
  }
  function board() {
    const S = sy(), B = st.B, c = st.cur, R = c?.reg === "msmpr" ? c.R : null, cv = st.csd;
    const rows = [["Систем", S.n.split(" (")[0]]];
    if (B) { const dc = Math.max(0, B.c - cs(B.S, B.T)); rows.push(["t / T", `${nf(B.t / 60, 0)} мин / ${nf(B.T, 1)} °C`], ["c / c*", `${nf(B.c * 1000, 0)} / ${nf(cs(B.S, B.T) * 1000, 0)} г/кг`], ["Хэт ханалт Δc / S", `${nf(dc * 1000, 1)} г/кг / ${nf(B.c / cs(B.S, B.T), 3)}`, B.prim ? "#fca5a5" : "#86efac"], ["Анхдагч үүсэлт", B.prim ? "ИЛЭРСЭН (MSZ давсан)" : "үгүй", B.prim ? "#fca5a5" : "#86efac"]); }
    if (cv) rows.push(["L10 / L50 / L90", `${nf(cv.L10, 0)} / ${nf(cv.L50, 0)} / ${nf(cv.L90, 0)} мкм`], ["CV / гарц", `${nf(cv.CV, 0)} % / ${nf(cv.yld, 1)} %`]);
    if (R) rows.push(["τ / G", `${nf(R.tau, 0)} мин / ${nf(R.Gf * 60, 2)} мкм/мин`], ["B⁰", `${(R.B0f * 1e6).toExponential(2)} 1/(кг·с)`], ["L_D = 3Gτ", `${nf(R.LD, 0)} мкм`]);
    if (c?.reg === "msz") rows.push(["T_ханасан / T_үүсэлт", `${nf(c.Ts, 1)} / ${nf(c.Tn, 2)} °C`], ["ΔT_max (b = " + nf(c.b, 0) + " К/ц)", `${nf(c.dT, 2)} К`]);
    if (st.nyv) rows.push(["Нывлтын m", nf(st.nyv.m, 2)]);
    hmi(bd.scr, "Кристаллжуулагч — DCS", rows);
    thr.scr.set([B ? `${nf(B.T, 1)} °C` : c?.reg === "msz" ? `${nf(c.Tn, 1)} °C` : `${nf(+P.Tf, 1)} °C`, B && !B.done ? (B.prof === "cub" ? "КУБ" : B.prof === "lin" ? "ШУГАМАН" : "ЧӨЛӨӨТ") : "ХҮЛЭЭЛТ"]);
  }
  function chart(kind) {
    if (kind === "msz" && st.cur?.reg === "msz") { const c = st.cur; X.chartCfg({ x: "T, °C", y: "Булингар, %", type: "line", series: [{ n: `b = ${nf(c.b, 0)} К/ц`, c: "#2563eb" }, { n: "T_ханасан", c: "#16a34a" }] }); X.plotSet(0, c.tc.slice(0, c.sh)); X.plotSet(1, [[c.Ts, 0], [c.Ts, 100]]); }
    if (kind === "batch" && st.B) { X.chartCfg({ x: "t, мин", y: "Δc, г/кг ус", type: "line", series: [{ n: "Хэт ханалт Δc", c: "#2563eb" }, { n: "Метастабиль хязгаар", c: "#dc2626" }] }); X.plotSet(0, st.B.hist.map((h) => [h[0], h[1]])); X.plotSet(1, st.B.hist.map((h) => [h[0], h[2]])); }
    if (kind === "csd" && st.csd) { X.chartCfg({ x: "L, мкм", y: "Массын хувь (20 мкм тутам), %", type: "line", series: [{ n: "Одоогийн", c: "#2563eb" }, { n: "Өмнөх", c: "#94a3b8" }] }); X.plotSet(0, st.csd.pts); X.plotSet(1, st.prev ? st.prev.pts : []); }
    if (kind === "msmpr" && st.cur?.reg === "msmpr") { const R = st.cur.R, pts = R.cls.filter((q) => q.m > 0.5).map((q) => [q.Lm, q.ln]); X.chartCfg({ x: "L, мкм", y: "ln n", type: "both", series: [{ n: "Шигшүүрийн шинжилгээ", c: "#2563eb" }, { n: "ln n = ln n⁰ − L/(Gτ)", c: "#dc2626" }] }); X.plotSet(0, pts); if (R.fit) X.plotSet(1, [[0, R.fit.a], [1400, R.fit.a + R.fit.b * 1400]]); }
    if (kind === "nyvlt" && st.nyv) { const p = st.nyv.pts, xs = p.map((q) => q[0]), a = Math.min(...xs) - 0.1, b = Math.max(...xs) + 0.1; X.chartCfg({ x: "ln ΔT_max", y: "ln b", type: "both", series: [{ n: "Хэмжилт", c: "#2563eb" }, { n: "Нывлт", c: "#dc2626" }] }); X.plotSet(0, p); X.plotSet(1, [[a, st.nyv.a + st.nyv.m * a], [b, st.nyv.a + st.nyv.m * b]]); }
    if (kind === "kin" && st.kin) { const p = st.kin.pts, xs = p.map((q) => q[0]), a = Math.min(...xs) - 0.1, b = Math.max(...xs) + 0.1; X.chartCfg({ x: "ln G", y: "ln(B⁰/M_T)", type: "both", series: [{ n: "MSMPR", c: "#2563eb" }, { n: "Тохируулга", c: "#dc2626" }] }); X.plotSet(0, p); X.plotSet(1, [[a, st.kin.a + st.kin.i * a], [b, st.kin.a + st.kin.i * b]]); }
  }
  function finishBatch() {
    const B = st.B; st.csd = csdOf(B); const c = st.csd;
    X.row(["Үечилсэн", `${B.S.n.split(" ")[0]} ${nf(B.T0, 0)} → ${nf(B.Tf, 0)} °C, ${nf(B.tb / 60, 0)} мин, ${B.prof === "cub" ? "куб" : B.prof === "lin" ? "шугаман" : "чөлөөт"}, үр ${nf(B.sp * 100, 1)} %`, `L50 = ${nf(c.L50, 0)} мкм`, `CV = ${nf(c.CV, 0)} %`, `гарц ${nf(c.yld, 1)} %, нарийн (< 100 мкм) ${nf(c.fines, 1)} %${c.prim ? ", анхдагч үүсэлт!" : ""}`]);
    X.result(`<b>L50 = ${nf(c.L50, 0)} мкм, CV = ${nf(c.CV, 0)} %, гарц ${nf(c.yld, 1)} %</b> (онолын ${nf(B.yth * 1000, 0)} г/кг ус). ${c.prim ? "Хэт ханалт метастабиль хязгаарыг давж <b>анхдагч үүсэлт</b> гарсан — олон жижиг талст, CV өндөр. Хөргөлтийн эхэнд удаашруулах (куб профайл) эсвэл үр нэмэх." : "Хэт ханалт метастабиль бүсэд үлдсэн — өсөлт давамгайлсан."} ${B.sp > 0 ? `Үр ${nf(B.sp * 100, 1)} % (${nf(B.Ls * 1e6, 0)} мкм).` : "Үргүй."} CSD-г «Өмнөх»-тэй харьцуулахын тулд профайл эсвэл үрийг өөрчилж давт.`);
    X.step(3); chart("csd"); dirty = true;
  }
  function act(code) {
    const reg = P.reg, e = code === "run" ? (reg === "msz" ? [code, reg, P.sys, +P.Ts, +P.b] : reg === "batch" ? [code, reg, P.sys, +P.Ts, +P.Tf, +P.tb, P.prof, +P.sp, +P.Ls, 0] : [code, reg, P.sys, +P.Ts, +P.Tf, +P.tau]) : [code];
    if (!apply(e, false)) return;
    if (code === "run" && reg === "msz") { anim = { k: "msz", t: 0, dur: 3 }; X.step(0); chart("msz"); }
    if (code === "run" && reg === "batch") { X.step(2); chart("batch"); }
    if (code === "run" && reg === "msmpr") { X.step(4); chart("msmpr"); const R = st.cur.R; X.result(`<b>MSMPR (τ = ${nf(R.tau, 0)} мин): G = ${nf(R.Gf * 60, 2)} мкм/мин, B⁰ = ${(R.B0f * 1e6).toExponential(2)} 1/(кг·с), L_D = ${nf(R.LD, 0)} мкм</b>. ln n – L шулууны налуу −1/(Gτ), огтлол ln n⁰; B⁰ = n⁰·G. Массын медиан L50 = 3.67·Gτ = ${nf(3.67 * R.Gf * R.tau * 60, 0)} мкм. τ-г өөрчилж давтаад «Кинетик»-ээр B⁰–G хамаарлыг тогтоо.`); }
    if (code === "nyvlt") { chart("nyvlt"); X.step(1); X.result(`<b>Нывлтын илэрхий үүсэлтийн эрэмбэ m = ${nf(st.nyv.m, 2)}</b> (R² = ${nf(st.nyv.r2, 3)}). ln b = (m − 1)·ln(dc*/dT) + ln k<sub>n</sub> + m·ln ΔT<sub>max</sub>. Хөргөлт хурдсах тусам MSZ өргөсөнө — үечилсэн процессын эхэнд хурдан хөргөвөл анхдагч үүсэлтэд орно.`); }
    if (code === "csd") chart("csd");
    if (code === "kin") { chart("kin"); X.step(5); X.result(`<b>B⁰ = k<sub>R</sub>·Gⁱ·M<sub>T</sub>: i = ${nf(st.kin.i, 2)}</b> (онол b/g = ${nf(sy().b / sy().g, 2)}). i &gt; 1 тул τ уртасгах (G бага) нь үүсэлтийг илүү хурдан бууруулж, L_D-г томруулна.`); }
    crystalsVis(); dirty = true;
  }
  const I = {
    title: "Хөргөлтийн кристаллжуулалт: метастабиль бүс (Нывлт), үечилсэн процессын популяцийн баланс, MSMPR кинетик",
    goal: "Политермийн аргаар <b>метастабиль бүсийн өргөн</b> ΔT<sub>max</sub>-ийг хэд хэдэн хөргөлтийн хурдаар хэмжиж <b>Нывлтын</b> үүсэлтийн эрэмбийг олох; 20 л кристаллжуулагчид <b>хөргөх профайл</b> (чөлөөт, шугаман, куб) ба <b>үр нэмэлтийн</b> нөлөөг популяцийн балансын загвараар туршиж <b>CSD (L50, CV)</b> ба гарцыг харьцуулах; тасралтгүй <b>MSMPR</b>-ийн шигшүүрийн шинжилгээнээс <b>G, B⁰, L<sub>D</sub></b>-г тодорхойлох.",
    kit: ["20 л хүрэмтэй шилэн кристаллжуулагч, налуу далавчит хутгуур", "Програмчлагдах термостат (−20…+150 °C)", "Pt100, булингар/FBRM мэдрэгч", "Тэжээлийн ба бүтээгдэхүүний насос (MSMPR)", "Шигшүүрийн цуглуулга 45–1400 мкм (ISO 3310-1)", "Үр талст (шигшсэн фракц)"],
    theory: "<p><b>Хэт ханалт:</b> Δc = c − c*(T), S = c/c*. <b>MSZW (Нывлт, 1968):</b> lg b = (m − 1)·lg(dc*/dT) + lg k<sub>n</sub> + m·lg ΔT<sub>max</sub> — ln b – ln ΔT<sub>max</sub> шулууны налуу m.</p>" +
      "<p><b>Популяцийн баланс (хэмжээнээс хамааралгүй өсөлт):</b> ∂n/∂t + G·∂n/∂L = 0, n(0, t) = B/G; G = k<sub>g</sub>Δcᵍ, B = k<sub>b</sub>Δcᵇ·M<sub>T</sub> (+ MSZ давахад анхдагч). Массын баланс: dc/dt = −dM<sub>T</sub>/dt, M<sub>T</sub> = ρ<sub>c</sub>k<sub>v</sub>μ₃. Тоон шийд — урсгалын эсрэг (upwind) ялгавар, CFL ≤ 0.8.</p>" +
      "<p><b>Хөргөх профайл:</b> чөлөөт T = T<sub>f</sub> + (T₀ − T<sub>f</sub>)e<sup>−kt</sup> (эхэндээ хурдан → Δc оргилно), шугаман, куб (Мюллин–Нывлт) T = T₀ − (T₀ − T<sub>f</sub>)(t/t<sub>b</sub>)³ — Δc-г бараг тогтмол барина. Үр нэмэх нь гадаргууг өгч анхдагч үүсэлтээс сэргийлнэ.</p>" +
      "<p><b>MSMPR (Рэндольф–Ларсон):</b> n(L) = n⁰·exp(−L/(Gτ)), B⁰ = n⁰G, M<sub>T</sub> = 6ρ<sub>c</sub>k<sub>v</sub>n⁰(Gτ)⁴, L<sub>D</sub> = 3Gτ, L₅₀(масс) = 3.67Gτ. Кинетикийн тогтмолууд — сургалтын утга. CV = (L₈₄ − L₁₆)/(2L₅₀).</p>",
    safety: "Термостатын тосны хоолойг 80 °C-аас дээш үед хамгаалалтын бээлийгээр барина; шилэн реакторын хүрэмд даралт үүсгэхгүй (хамгийн ихдээ 0.5 бар), гэнэтийн температурын шок (ΔT &gt; 60 К) шилийг хагална. KNO₃ — исэлдүүлэгч: органик бодис, тос, модон үртэстэй холихгүй, хатаахдаа 300 °C-аас доош. Хутгуурын эргэлтийг зогсоолгүйгээр мэдрэгч, дээж авах хоолойг засахгүй.",
    steps: ["Политермийн аргаар 3+ хөргөлтийн хурдаар MSZW хэмжинэ", "Нывлтын графикаар үүсэлтийн эрэмбэ m-ийг олно", "Үечилсэн кристаллжуулалтыг сонгосон профайл, үрээр ажиллуулна", "CSD, L50, CV, гарцыг өмнөх ажиллагаатай харьцуулна", "MSMPR-ийг хэд хэдэн τ-д ажиллуулж ln n – L-ээр G, B⁰-г олно", "B⁰–G кинетикийн хамаарлыг тогтооно"],
    params: [
      { k: "reg", n: "Туршилт", opts: [["msz", "MSZW — политерм"], ["batch", "Үечилсэн хөргөлт (PBE)"], ["msmpr", "Тасралтгүй MSMPR"]], v: "msz" },
      { k: "sys", n: "Систем", opts: Object.keys(SYS).map((k) => [k, SYS[k].n]), v: "kno3" },
      { k: "Ts", n: "Ханасан (эхний/тэжээлийн) T", u: "°C", min: 30, max: 60, step: 1, v: 50 },
      { k: "b", n: "MSZW: хөргөлтийн хурд b", u: "К/ц", min: 2, max: 40, step: 1, v: 10 },
      { k: "Tf", n: "Эцсийн / ашиглалтын T", u: "°C", min: 10, max: 30, step: 1, v: 20 },
      { k: "tb", n: "Хөргөлтийн хугацаа", u: "мин", min: 60, max: 240, step: 10, v: 120 },
      { k: "prof", n: "Хөргөх профайл", opts: [["cub", "Куб (удирдлагатай)"], ["lin", "Шугаман"], ["nat", "Чөлөөт (экспоненциал)"]], v: "cub" },
      { k: "sp", n: "Үрийн хэмжээ (онолын гарцын)", u: "%", min: 0, max: 10, step: 0.5, v: 2 },
      { k: "Ls", n: "Үрийн хэмжээ L_үр", u: "мкм", min: 50, max: 300, step: 10, v: 150 },
      { k: "tau", n: "MSMPR: дундаж байх хугацаа τ", u: "мин", min: 15, max: 180, step: 5, v: 60 },
    ],
    actions: [{ k: "run", n: "Ажиллуулах", pri: true, icon: "play" }, { k: "nyvlt", n: "Нывлтын график", icon: "board" }, { k: "csd", n: "CSD харах", icon: "eye" }, { k: "kin", n: "MSMPR кинетик", icon: "check" }, { k: "seed", n: "Шинэ туршилт", icon: "shuffle" }],
    chart: { x: "T, °C", y: "Булингар, %", type: "line", series: [{ n: "Булингар", c: "#2563eb" }, { n: "T_ханасан", c: "#16a34a" }] },
    cols: ["Туршилт", "Нөхцөл", "Үр дүн 1", "Үр дүн 2", "Тайлбар"],
    view: { pos: [0.4, 6.6, 11.2], target: [0, 1.6, -0.6] },
    reset() { seed = newSeed(); fresh(); anim = null; X.plotClear(); X.result(null); crystalsVis(); dirty = true; },
    onParam(k) { if (k === "sys") liqM.color.copy(X.col(sy().col)); dirty = true; },
    onAction(k) {
      if (anim) { anim.t = anim.dur; I.tick(0); }
      if (k === "seed") { seed = newSeed(); fresh(); X.plotClear(); X.result(null); crystalsVis(); dirty = true; return; }
      if (k === "run" && st.B && !st.B.done) { while (!st.B.done) batchStep(st.B, 20); finishBatch(); crystalsVis(); return; }
      if (CODES.includes(k)) act(k);
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); const B = st.B, running = B && !B.done;
      rot += dt * (running ? 5 : 2.5); shaft.rotation.y = rot;
      if (running) { const sp = B.tEnd / 9; let simT = dt * sp, n = 0; while (simT > 0 && n < 400 && !B.done) { const t0 = B.t; batchStep(B, Math.min(20, simT)); simT -= B.t - t0; n++; } if (B.done) finishBatch(); else if (g8(dt)) { chart("batch"); crystalsVis(); dirty = true; } }
      if (anim) { anim.t += dt; const c = st.cur, u = clamp(anim.t / anim.dur, 0, 1); if (c?.reg === "msz") { const n = Math.ceil(u * c.tc.length); if (n !== c.sh) { c.sh = n; if (n % 4 === 0 || u >= 1) { chart("msz"); crystalsVis(); } } } if (u >= 1) { anim = null; chart("msz"); crystalsVis(); dirty = true; } }
      for (let i = 0; i < NC; i++) { if (i >= shownC) { _m4.makeScale(0, 0, 0); crys.setMatrixAt(i, _m4); continue; } const a = cA[i] + rot * (0.9 + 0.3 * (1 - cR[i])); put(crys, i, VX + Math.cos(a) * cR[i] * 0.85, cY[i] + Math.sin(rot * 0.7 + i) * 0.08, VZ + Math.sin(a) * cR[i] * 0.85, sizeC * cS[i], sizeC * cS[i] * 1.4, sizeC * cS[i], a * 2); }
      crys.instanceMatrix.needsUpdate = true;
      if (dirty && g8(dt)) { dirty = false; board(); }
    },
    read() {
      const S = sy(), r = [["c*(T_ханасан)", nf(cs(S, +P.Ts) * 1000, 0), "г/кг ус"], ["c*(T_эцсийн)", nf(cs(S, +P.Tf) * 1000, 0), "г/кг ус"], ["Онолын гарц", nf((cs(S, +P.Ts) - cs(S, +P.Tf)) * 1000, 0), "г/кг ус"], ["dc*/dT (T_ханасан)", nf(dcdT(S, +P.Ts) * 1000, 1), "г/(кг·К)"]];
      if (st.B) r.push(["Хугацаа", nf(st.B.t / 60, 0), "мин"], ["T", nf(st.B.T, 2), "°C"]);
      return r;
    },
    busy: () => !!anim || !!(st.B && !st.B.done),
    snap: () => ({ seed, log: log.map((e) => e.slice()), bt: st.B ? Math.round(st.B.t) : 0 }),
    load(s) {
      if (!s) return; const ns = (+s.seed >>> 0) || seed, L2 = Array.isArray(s.log) ? s.log.slice(0, 80).filter((e) => Array.isArray(e) && CODES.includes(e[0])) : [], bt = num(s.bt, 0, 1e5, 0);
      const same = ns === seed && log.length <= L2.length && log.every((e, i) => JSON.stringify(e) === JSON.stringify(L2[i]));
      if (!same) { seed = ns; fresh(); }
      for (let i = log.length; i < L2.length; i++) { const e = L2[i].slice(0, 10); if (e[0] === "run" && e[1] === "batch") e[9] = i === L2.length - 1 ? bt : 1e6; apply(e, true); }
      const B = st.B; if (B && !B.done && B.t < bt) { let n = 0; while (B.t < bt && !B.done && n < 5000) { batchStep(B, 20); n++; } if (B.done && !st.csd) st.csd = csdOf(B); }
      if (st.cur?.reg === "msz") st.cur.sh = st.cur.tc.length; anim = null; crystalsVis(); dirty = true;
    },
    dispose() {},
  };
  return I;
};

/* ======================= dry — шүршиж хатаагч ба вакуум контакт хатаагч ======================= */
M.dry = (X) => {
  const P = X.p;
  // хатуу %, ρ тэжээл/бөөм, μ (Па·с), cps (кЖ/(кг·К)), наалдамхай цэг T_st (хуурай) ба чийгийн нөлөө k (К/%), Освин a, b, критик чийг X_c — сургалтын утга
  const PR = {
    cer: { n: "Керамик шликер (Al₂O₃)", xs: 60, rhoF: 1700, rhoP: 1900, mu: 0.3, cps: 0.88, Tst: 400, kst: 0, oa: 0.004, ob: 0.5, Xc: 0.08, col: "#f5f5f4" },
    det: { n: "Угаалгын нунтгийн суурь (slurry)", xs: 55, rhoF: 1300, rhoP: 1100, mu: 1.0, cps: 1.3, Tst: 105, kst: 5, oa: 0.03, ob: 0.6, Xc: 0.15, col: "#e0f2fe" },
    pol: { n: "Полимер дисперс (PVAc)", xs: 45, rhoF: 1080, rhoP: 1150, mu: 0.2, cps: 1.6, Tst: 72, kst: 8, oa: 0.02, ob: 0.7, Xc: 0.2, col: "#fef9c3" },
  };
  const PAT = 86, TAMB = 15, YIN = 0.005, VCH = 15.5, CODES = ["run", "sweep", "psd", "cmp"];
  const psat = (T) => 0.133322 * Math.pow(10, T <= 100 ? 8.07131 - 1730.63 / (233.426 + T) : 8.14019 - 1810.94 / (244.485 + T));   // кПа, Антуан
  const Tsat = (p) => bisect((T) => psat(T) - p, 0, 200), lam = (T) => 2501 - 2.36 * T, Ys = (T) => 0.622 * psat(T) / Math.max(1, PAT - psat(T));
  const rhOf = (Y, T) => (Y * PAT / (0.622 + Y)) / psat(T);
  const pr = () => PR[P.prod] || PR.det;
  const cond = () => ({ typ: P.typ, p: pr(), xs: +P.xs, Tin: +P.Tin, F: +P.F, Ga: +P.Ga, N: +P.N, alr: +P.alr, Pv: +P.Pv, Tw: +P.Tw });
  function spray(c) {
    const p = c.p, xs = c.xs / 100, F = c.F, Ga = c.Ga, Tin = c.Tin, Tf = 25, Ms = F * xs, cpa = 1.006 + 1.86 * YIN, Ql = 0.05 * Ga * cpa * (Tin - TAMB);
    const mu = p.mu * Math.pow(xs / (p.xs / 100), 4), rot = c.typ !== "noz";
    const D32 = rot ? 60 * Math.pow(c.N / 12000, -0.8) * Math.pow(F / 300, 0.2) * Math.pow(mu / 0.3, 0.1) : 28 * Math.pow(1 + 1 / c.alr, 0.9) * Math.pow(mu / 0.3, 0.1), sg = rot ? 1.55 : 1.9, ls = Math.log(sg);
    const res = (To) => { let X2 = 0.01, W = 0, Y = YIN, rh = 0; for (let i = 0; i < 5; i++) { W = F * (1 - xs) - Ms * X2; Y = YIN + W / Ga; rh = clamp(rhOf(Y, To), 0.001, 0.98); X2 = p.oa * Math.pow(rh / (1 - rh), p.ob); }
      return { f: Ga * cpa * (Tin - To) - (W * (lam(0) + 1.86 * To - 4.19 * Tf) + Ms * (p.cps + 4.19 * X2) * (To - 8 - Tf) + Ql), W, Y, rh, X2 }; };
    const short = res(35).f < 0, To = short ? 35 : bisect((t) => res(t).f, 35, Tin - 1), R = res(To);
    const Twb = bisect((t) => (Tin - t) * 1.006 - (Ys(t) - YIN) * lam(t), 0, Math.min(99, Tin)), d1 = Tin - Twb, d2 = Math.max(1, To - Twb), dTlm = (d1 - d2) / Math.log(d1 / d2);
    const MMD = D32 * Math.exp(0.5 * ls * ls), D90 = MMD * Math.exp(1.2816 * ls), shr = Math.cbrt(xs * p.rhoF / p.rhoP), dp = D32 * shr, MMDp = MMD * shr;
    const tdry = (D) => { const D0 = D * 1e-6, Dc = D0 * shr; return p.rhoF * 2.4e6 * (D0 * D0 - Dc * Dc) / (8 * 0.03 * dTlm) + p.rhoP * 2.4e6 * Dc * Dc * Math.max(0, p.Xc - R.X2) / (12 * 0.03 * d2); };
    const rhoA = PAT * 1000 * 0.029 / (8.314 * (To + 273.15)), tau = VCH / (Ga * (1 + R.Y) / 3600 / rhoA), t90 = tdry(D90), wet = t90 > 0.5 * tau;
    const Tst = p.Tst - p.kst * R.X2 * 100, Tp = To - 5, dep = clamp((Tp - Tst) / 25, 0, 0.4) + (wet ? 0.08 : 0), loss = Phi(Math.log(5 / MMDp) / ls), yld = clamp(1 - dep - loss, 0, 1);
    const Qh = Ga * cpa * (Tin - TAMB), e = Qh / Math.max(1, R.W);
    return { D32, sg, MMD, D90, dp, MMDp, To, short, W: R.W, Y: R.Y, rh: R.rh, Xp: R.X2 + (wet ? 0.02 : 0), Twb, tau, t90, wet, Tst, Tp, dep, loss, yld, Qh: Qh / 3600, e, eta: (Tin - To) / (Tin - TAMB), prod: Ms * (1 + R.X2) * yld };
  }
  function vac(c) {
    const p = c.p, ms = 500, X0 = 0.35, Xf = 0.005, Xe = 0.002, Xc = Math.min(0.3, p.Xc), Tb = Tsat(c.Pv), A = 8, U = 160, lb = lam(Tb);
    if (c.Tw <= Tb + 3) return { ok: false, Tb };
    const Wr = U * A * (c.Tw - Tb) / (lb * 1000) * 3600, t1 = ms * (X0 - Xc) / Wr, t2 = ms * (Xc - Xe) / Wr * Math.log((Xc - Xe) / (Xf - Xe)), Wt = ms * (X0 - Xf);
    const Q = (Wt * lb + ms * (p.cps + 4.19 * X0) * (Tb - 20) + ms * p.cps * 0.3 * (c.Tw - Tb)) / 0.85, Tend = c.Tw - 0.3 * (c.Tw - Tb);
    return { ok: true, Tb, Wr, t1, t2, tb: t1 + t2 + 0.5, Wt, e: Q / Wt, Tend, hot: Tend > p.Tst - 5 };
  }
  const convE = () => { const eta = (140 - 60) / (140 - TAMB); return lam(45) / eta * 1.1; };
  let seed = 1, log = [], st = null, warm = 0, dirty = true;
  const g8 = gate(8);
  function fresh() { st = { s: null, v: null, sweep: null, cmp: null, k: "" }; log = []; }
  function apply(e, quiet) {
    const code = e[0], k = log.length, r = subRng(seed, k), row = (q) => { if (!quiet) X.row(q); }, c = e[1] && typeof e[1] === "object" ? e[1] : cond();
    c.p = PR[oneOf(c.pk, Object.keys(PR), "det")]; c.typ = oneOf(c.typ, ["rot", "noz", "vac"], "rot");
    for (const [kk, a, b, d] of [["xs", 30, 65, 50], ["Tin", 120, 320, 220], ["F", 50, 1000, 350], ["Ga", 1000, 20000, 4000], ["N", 5000, 25000, 15000], ["alr", 0.1, 3, 1], ["Pv", 2, 90, 15], ["Tw", 60, 180, 120]]) c[kk] = num(c[kk], a, b, d);
    log.push(e); st.k = code;
    if (code === "run") {
      if (c.typ === "vac") { const v = vac(c); st.v = v; st.vc = c; if (!v.ok) { row(["Вакуум контакт", `P = ${nf(c.Pv, 0)} кПа → T_буцл = ${nf(v.Tb, 1)} °C`, "—", "", `T_хүрэм ≤ T_буцл — ууршилт явагдахгүй`]); return true; }
        row(["Вакуум контакт", `P = ${nf(c.Pv, 0)} кПа (T_буцл ${nf(v.Tb, 1)} °C), T_хүрэм ${nf(c.Tw, 0)} °C`, nf(v.tb, 2) + " ц", nf(v.e, 0) + " кЖ/кг", `тогтмол хурд ${nf(v.Wr, 0)} кг/ц, бүтээгдэхүүний T ≈ ${nf(v.Tend, 0)} °C${v.hot ? " — наалдамхай цэгт ойр!" : ""}`]); }
      else { const s = spray(c), To = s.To + 0.4 * r.g(), Xm = s.Xp * (1 + 0.05 * r.g()); st.s = Object.assign(s, { Tom: To, Xm }); st.sc = c;
        row([c.typ === "rot" ? "Эргэдэг диск" : "Хоёр фазын хошуу", `T_ор ${nf(c.Tin, 0)} °C, F ${nf(c.F, 0)} кг/ц, ${c.typ === "rot" ? nf(c.N, 0) + " эрг/мин" : "ALR " + nf(c.alr, 2)}`, nf(To, 1) + " °C", nf(s.e, 0) + " кЖ/кг", `D32 ${nf(s.D32, 0)} мкм, чийг ${nf(Xm * 100, 2)} %, гарц ${nf(s.yld * 100, 1)} %${s.short ? " · дулаан хүрэлцэхгүй!" : s.wet ? " · дусал хатаж амжихгүй!" : s.dep > 0.02 ? " · хананд наалдана!" : ""}`]); }
    } else if (code === "sweep") {
      const pts = [], stc = []; for (let T = 140; T <= 320; T += 10) { const s = spray(Object.assign({}, c, { Tin: T, typ: c.typ === "vac" ? "rot" : c.typ })); pts.push([T, s.To, s.Tst, s.yld * 100, s.e]); }
      st.sweep = pts; const ok = pts.filter((q) => q[1] - 5 < q[2] && q[1] > 60); row(["T_ор шүүрдэлт", `${pts.length} цэг, 140–320 °C`, ok.length ? `${ok[0][0]}–${ok[ok.length - 1][0]} °C` : "—", "", ok.length ? "наалдахгүй, T_гар > 60 °C ажлын цонх" : "аюулгүй цонх алга — F-ийг багасга эсвэл агаар нэм"]);
    } else if (code === "psd") {
      const s = spray(Object.assign({}, c, { typ: c.typ === "vac" ? "rot" : c.typ })); st.s = st.s || Object.assign(s, { Tom: s.To, Xm: s.Xp }); st.psd = s;
      row(["Ширхэглэл", `σ_g = ${nf(s.sg, 2)}`, `D32 ${nf(s.D32, 0)} мкм`, `MMD_бөөм ${nf(s.MMDp, 0)} мкм`, `циклоны алдагдал (d < 5 мкм) ${nf(s.loss * 100, 2)} %`]);
    } else if (code === "cmp") {
      const s = spray(Object.assign({}, c, { typ: c.typ === "vac" ? "rot" : c.typ })), v = vac(c), ce = convE(); st.cmp = { s: s.e, v: v.ok ? v.e : null, c: ce };
      row(["Эрчим хүч", "шүршиж / вакуум / туузан конвекц", nf(s.e, 0), "кЖ/кг ус", `${v.ok ? nf(v.e, 0) : "—"} / ${nf(ce, 0)}; онолын доод хязгаар λ ≈ ${nf(lam(50), 0)}`]);
    }
    return true;
  }
  function chart(code) {
    if (code === "sweep" && st.sweep) { X.chartCfg({ x: "T_ор, °C", y: "T, °C", type: "line", series: [{ n: "T_гар (агаар)", c: "#dc2626" }, { n: "T_наалдамхай (бүтээгдэхүүн)", c: "#2563eb" }, { n: "Гарц, %", c: "#16a34a" }] }); X.plotSet(0, st.sweep.map((q) => [q[0], q[1]])); X.plotSet(1, st.sweep.map((q) => [q[0], Math.min(q[2], 200)])); X.plotSet(2, st.sweep.map((q) => [q[0], q[3]])); }
    if (code === "psd" && st.psd) { const s = st.psd, ls = Math.log(s.sg), pd = [], pp = []; for (let i = 1; i <= 60; i++) { const d = i * 4; pd.push([d, Math.exp(-0.5 * (Math.log(d / s.MMD) / ls) ** 2) / (ls * Math.sqrt(TAU)) * 100]); pp.push([d, Math.exp(-0.5 * (Math.log(d / s.MMDp) / ls) ** 2) / (ls * Math.sqrt(TAU)) * 100]); }
      X.chartCfg({ x: "d, мкм", y: "Массын нягт q₃(ln d), %", type: "line", series: [{ n: "Дусал", c: "#2563eb" }, { n: "Хуурай бөөм", c: "#f59e0b" }] }); X.plotSet(0, pd); X.plotSet(1, pp); }
    if (code === "cmp" && st.cmp) { X.chartCfg({ x: "Хатаагч", y: "кЖ/кг ууршсан ус" }); X.bars([["Шүршиж хатаагч", st.cmp.s, "#2563eb"], ["Вакуум контакт", st.cmp.v || 0, "#16a34a"], ["Туузан конвекц", st.cmp.c, "#f59e0b"], ["λ (доод хязгаар)", lam(50), "#94a3b8"]]); }
  }
  function conclude(code) {
    if (code === "run" && st.k === "run") {
      if (P.typ === "vac" && st.v) { const v = st.v; X.result(v.ok ? `<b>Вакуум контакт: t<sub>б</sub> = ${nf(v.tb, 2)} ц, ${nf(v.e, 0)} кЖ/кг ус</b> (P = ${nf(+P.Pv, 0)} кПа → T<sub>буцл</sub> = ${nf(v.Tb, 1)} °C). Тогтмол хурд U·A·ΔT/λ = ${nf(v.Wr, 0)} кг/ц (${nf(v.t1, 2)} ц), буурах хурдны үе ${nf(v.t2, 2)} ц. Агаар халаахгүй тул хувийн зарцуулалт конвекцоос бага; бүтээгдэхүүн ${nf(v.Tend, 0)} °C хүртэл л хална${v.hot ? " — наалдамхай цэгт ойр, хүрэмний T-г бууруул" : " — дулаанд мэдрэг бодист тохиромжтой"}.` : `<b>Ууршилт явагдахгүй:</b> T<sub>хүрэм</sub> ≤ T<sub>буцл</sub>(${nf(v.Tb, 1)} °C). Вакуумыг гүнзгийрүүл эсвэл хүрэмний T-г өсгө.`); }
      else if (st.s) { const s = st.s; X.result(`<b>T<sub>гар</sub> = ${nf(s.Tom, 1)} °C, чийг ${nf(s.Xm * 100, 2)} %, гарц ${nf(s.yld * 100, 1)} %, ${nf(s.e, 0)} кЖ/кг ус</b> (η = ${nf(s.eta * 100, 0)} %). D32 = ${nf(s.D32, 0)} мкм, D<sub>v90</sub> = ${nf(s.D90, 0)} мкм хатах хугацаа ${nf(s.t90, 2)} с ↔ камерт байх ${nf(s.tau, 1)} с. ` +
        (s.short ? "Ууршуулах дулаан хүрэлцэхгүй — F-ийг багасга эсвэл T<sub>ор</sub>/агаарыг нэм. " : s.wet ? "Том дуслууд хатаж амжихгүй — диск хурдасгах/ALR нэмэх эсвэл F-ийг бууруул. " : "") + (s.dep > 0.02 ? `Бүтээгдэхүүний T ≈ ${nf(s.Tp, 0)} °C &gt; наалдамхай цэг ${nf(s.Tst, 0)} °C — хананд наалдана; T<sub>гар</sub>-ыг бууруул.` : `Наалдамхай цэг ${nf(Math.min(s.Tst, 999), 0)} °C-аас доогуур — хана цэвэр.`) + ` Бүтээмж ${nf(s.prod, 0)} кг/ц.`); }
      X.step(P.typ === "vac" ? 4 : 1);
    }
    if (code === "sweep") { X.result(`<b>T<sub>ор</sub> өсөхөд T<sub>гар</sub> өсч, хувийн энерги буурна</b> (η = (T<sub>ор</sub> − T<sub>гар</sub>)/(T<sub>ор</sub> − T<sub>о</sub>) өснө), харин T<sub>гар</sub> − 5 &gt; T<sub>наалд</sub> болмогц гарц огцом унана. Ажлын цэгийг улаан ба цэнхэр муруйн огтлолцлоос доош сонго.`); X.step(2); }
    if (code === "psd") { X.result(`<b>D32 = ${nf(st.psd.D32, 0)} мкм, бөөмийн масс-медиан ${nf(st.psd.MMDp, 0)} мкм</b>, σ<sub>g</sub> = ${nf(st.psd.sg, 2)}. Эргэдэг дискийн тархалт нарийн (σ<sub>g</sub> ≈ 1.5), хоёр фазын хошуу өргөн; 5 мкм-ээс бага бөөм циклоноос гарч уутан шүүлтүүрт баригдана.`); X.step(3); }
    if (code === "cmp" && st.cmp) { const c = st.cmp; X.result(`<b>Хувийн дулааны зарцуулалт:</b> шүршиж ${nf(c.s, 0)}, вакуум контакт ${c.v ? nf(c.v, 0) : "—"}, туузан конвекц ${nf(c.c, 0)} кЖ/кг ус (λ ≈ ${nf(lam(50), 0)}). Конвекцийн хатаагч яндангаар халуун агаар гаргадаг тул алдагдал их; контакт хатаагч уурын дулааныг шууд дамжуулна, харин бүтээмж (кг/ц·м²) бага, шингэн тэжээлийг шууд хатаах боломжгүй.`); X.step(5); }
  }
  /* ---- 3D: халаагч, шүршиж хатаах камер (тунгалаг хана), атомайзер, циклон, уутан шүүлтүүр, вакуум сэлүүрт хатаагч, самбар ---- */
  const low = isLow(), NP = low ? 400 : 1100, CX = -3.3, CZ = -0.7;
  const htr = new T.Group(); htr.add(X.rbox(1.3, 1.4, 1.1, 0.05, "#7f1d1d", { m: 0.3 })); const fm = flameMat(X), fl = new T.Mesh(new T.PlaneGeometry(0.8, 0.7), fm); fl.position.set(0, 0.6, 0.56); htr.add(fl); X.add(htr, -6.9, 0, -1.6);
  X.tag(htr, "Хийн шатаагчтай агаар халаагч", null);
  pipe(X, [[-6.9, 1.4, -1.6], [-6.9, 4.6, -1.6], [CX, 4.6, -1.6], [CX, 4.6, CZ], [CX, 4.4, CZ]], 0.16, "#b91c1c", { m: 0.3 });
  const chM = own(X, "#cbd5e1", { op: 0.28, m: 0.5, r: 0.3, side: 1 }), ch = X.add(X.lathe([[0.12, 0.75], [1.15, 1.95], [1.15, 4.2], [0.3, 4.45]], chM, { seg: 40 }), CX, 0, CZ); ch.renderOrder = 3;
  for (const [dx, dz] of [[-0.85, -0.85], [0.85, -0.85], [-0.85, 0.85], [0.85, 0.85]]) X.add(X.cyl(0.05, 0.05, 1.95, "#475569", { m: 0.6 }), CX + dx, 0, CZ + dz);
  const wheel = X.add(X.cyl(0.16, 0.16, 0.08, "#e2e8f0", { m: 0.8, r: 0.2 }), CX, 4.05, CZ); const nozz = X.add(X.cyl(0.03, 0.09, 0.22, "#e2e8f0", { m: 0.8 }), CX, 3.95, CZ);
  X.tag(ch, "Шүршиж хатаах камер (Ø 2.5 м, V ≈ 15.5 м³, шууд урсгал) — товшиж ажиллуулна", () => I.onAction("run"));
  const sPos = new Float32Array(NP * 3), sG = new T.BufferGeometry(); sG.setAttribute("position", new T.BufferAttribute(sPos, 3));
  const sM = new T.PointsMaterial({ color: X.col(pr().col), size: 0.05, transparent: true, opacity: 0.85, depthWrite: false }), spr = new T.Points(sG, sM); spr.frustumCulled = false; spr.renderOrder = 4; X.g.add(spr);
  const sr = rng(5), sA = new Float32Array(NP), sPh = new Float32Array(NP), sK = new Float32Array(NP); for (let i = 0; i < NP; i++) { sA[i] = sr() * TAU; sPh[i] = sr(); sK[i] = 0.6 + 0.8 * sr(); }
  pipe(X, [[CX, 1.05, CZ], [CX, 0.55, CZ], [-0.8, 0.55, CZ], [-0.8, 3.0, -0.3]], 0.1, "#94a3b8");
  const cyc = X.add(X.lathe([[0.08, 1.2], [0.45, 2.3], [0.45, 3.2], [0.12, 3.25]], own(X, "#94a3b8", { m: 0.6, r: 0.35 }), { seg: 32 }), -0.6, 0, -0.3);
  X.add(X.box(0.6, 0.9, 0.6, "#64748b", { m: 0.4 }), -0.6, 0, -0.3); X.tag(cyc, "Циклон (d₅₀ ≈ 5 мкм) → бүтээгдэхүүний сав", null);
  pipe(X, [[-0.6, 3.25, -0.3], [-0.6, 3.7, -0.3], [0.9, 3.7, -1.6], [0.9, 2.4, -1.6]], 0.08, "#94a3b8");
  X.add(X.rbox(1.0, 2.4, 1.0, 0.05, "#a8a29e", { m: 0.2 }), 0.9, 0, -1.6); const fan = X.add(X.cyl(0.35, 0.35, 0.4, "#1e40af", { m: 0.4 }), 2.1, 0, -1.9); X.add(X.cyl(0.12, 0.12, 4.0, "#9ca3af", { m: 0.5 }), 2.7, 0, -2.3);
  const VX = 4.8, VZ = -0.2, vac3 = new T.Group(); X.add(vac3, VX, 0.95, VZ);
  const shell = new T.Mesh(new T.CylinderGeometry(0.62, 0.62, 3.0, 32, 1, true), own(X, "#f97316", { op: 0.35, m: 0.3, r: 0.4, side: 1 })); shell.rotation.z = Math.PI / 2; shell.renderOrder = 3; vac3.add(shell);
  for (const x of [-1.5, 1.5]) { const cap = new T.Mesh(new T.CircleGeometry(0.62, 32), own(X, "#9a3412", { m: 0.4, side: 1 })); cap.rotation.y = Math.PI / 2; cap.position.x = x; vac3.add(cap); }
  const pad = new T.Group(); pad.add(new T.Mesh(new T.CylinderGeometry(0.06, 0.06, 3.4, 12), own(X, "#475569", { m: 0.7 }))); pad.children[0].rotation.z = Math.PI / 2;
  for (let i = 0; i < 8; i++) { const b = new T.Mesh(new T.BoxGeometry(0.12, 0.5, 0.22), own(X, "#64748b", { m: 0.7 })); b.position.set(-1.25 + i * 0.36, 0, 0); b.rotation.x = i * Math.PI / 4; b.translateY(0.25); pad.add(b); }
  vac3.add(pad); const bedM = own(X, "#a8a29e", { r: 0.95 }), bed = new T.Mesh(new T.BoxGeometry(2.9, 0.35, 0.9), bedM); bed.position.y = -0.38; vac3.add(bed);
  for (const x of [-1.2, 1.2]) X.add(X.box(0.2, 0.65, 0.9, "#334155", { m: 0.4 }), VX + x, 0, VZ);
  X.tag(shell, "Вакуум сэлүүрт контакт хатаагч (A = 8 м², уурын хүрэм) — товшиж ажиллуулна", () => { X.setParam("typ", "vac"); I.onAction("run"); });
  const cnd = X.add(tank(X, 0.3, 1.4, "#cbd5e1"), 6.9, 0, -1.8); X.add(X.rbox(0.8, 0.6, 0.6, 0.05, "#0f766e", { m: 0.3 }), 6.8, 0, 1.4);
  pipe(X, [[VX + 0.6, 1.57, VZ], [VX + 0.6, 2.1, VZ], [6.9, 2.1, -1.8], [6.9, 1.6, -1.8]], 0.06, "#94a3b8");
  const bd = stand(X, 4.0, 2.3, 2.6); X.add(bd.g, 4.6, 0, -3.1);
  function vis() { const v = P.typ === "vac"; spr.visible = !v && warm > 0.05; wheel.visible = P.typ === "rot"; nozz.visible = P.typ === "noz"; sM.color.copy(X.col(pr().col)); bedM.color.copy(X.col(pr().col)); }
  function board() {
    const c = cond(), rows = [["Бүтээгдэхүүн", c.p.n]];
    if (P.typ === "vac") { const v = vac(c); rows.push(["P / T_буцл", `${nf(c.Pv, 0)} кПа / ${nf(v.Tb, 1)} °C`], ["T_хүрэм", `${nf(c.Tw, 0)} °C`]); if (v.ok) rows.push(["Ууршилтын хурд", `${nf(v.Wr, 0)} кг/ц`], ["Цэнэгийн хугацаа", `${nf(v.tb, 2)} ц`], ["Хувийн дулаан", `${nf(v.e, 0)} кЖ/кг`]); }
    else { const s = spray(c); rows.push(["T_ор / T_гар", `${nf(c.Tin, 0)} / ${nf(s.To, 1)} °C`, s.dep > 0.02 ? "#fca5a5" : null], ["Y_гар / RH_гар", `${nf(s.Y * 1000, 1)} г/кг / ${nf(s.rh * 100, 1)} %`], ["Ууршилт W", `${nf(s.W, 0)} кг/ц`], ["D32 дусал / бөөм", `${nf(s.D32, 0)} / ${nf(s.dp, 0)} мкм`], ["Хатах (Dv90) / камерт", `${nf(s.t90, 2)} / ${nf(s.tau, 1)} с`, s.wet ? "#fca5a5" : null], ["Гарц / кЖ/кг", `${nf(s.yld * 100, 1)} % / ${nf(s.e, 0)}`]); }
    hmi(bd.scr, P.typ === "vac" ? "Вакуум контакт хатаагч — HMI" : "Шүршиж хатаагч — HMI (P = 86 кПа)", rows);
  }
  const I = {
    title: "Хатаах төхөөрөмж: шүршиж хатаагч (D32, T_гар, хатах хугацаа, наалдамхай цэг, гарц) ба вакуум контакт хатаагч, эрчим хүчний харьцуулалт",
    goal: "Шүршиж хатаагчийн <b>атомайзер</b> (эргэдэг диск эсвэл хоёр фазын хошуу)-аас дуслын <b>D32</b>-ийг, адиабат <b>дулааны балансаас T<sub>гар</sub></b>, гарах агаарын чийгшил ба бүтээгдэхүүний чийгийг тооцох; хамгийн том дуслын <b>хатах хугацааг камерт байх хугацаатай</b>, бүтээгдэхүүний температурыг <b>наалдамхай цэгтэй</b> харьцуулж гарцыг үнэлэх; <b>вакуум контакт</b> хатаагчийн цэнэгийн хугацааг тооцоод гурван төрлийн хатаагчийн <b>кЖ/кг ус</b>-ыг харьцуулах.",
    kit: ["Шүршиж хатаагч Ø 2.5 м (шууд урсгал), хийн агаар халаагч", "Эргэдэг дискэн атомайзер Ø 120 мм эсвэл хоёр фазын хошуу", "Циклон, уутан шүүлтүүр, яндангийн сэнс", "Вакуум сэлүүрт хатаагч 8 м², уурын хүрэм, конденсатор, вакуум насос", "Психрометр, термопар, чийг хэмжигч (галоген)", "Лазер дифракцийн ширхэглэл хэмжигч"],
    theory: "<p><b>Атомайзер (сургалтын хамаарал):</b> эргэдэг диск D32 ∝ N<sup>−0.8</sup>·F<sup>0.2</sup>·μ<sup>0.1</sup> (Фридман/Мастерсийн илтгэгчүүд), хоёр фазын хошуу D32 ∝ (1 + 1/ALR)<sup>0.9</sup>. Хуурай бөөм d<sub>p</sub> = D·(x<sub>s</sub>ρ<sub>F</sub>/ρ<sub>p</sub>)<sup>1/3</sup>; лог-хэвийн тархалт MMD = D32·e<sup>0.5 ln²σ</sup>.</p>" +
      "<p><b>Дулааны баланс:</b> G<sub>a</sub>c<sub>p,h</sub>(T<sub>ор</sub> − T<sub>гар</sub>) = W(r₀ + 1.86T<sub>гар</sub> − 4.19T<sub>F</sub>) + M<sub>s</sub>(c<sub>ps</sub> + 4.19X)(T<sub>p</sub> − T<sub>F</sub>) + Q<sub>алд</sub>; Y<sub>гар</sub> = Y<sub>ор</sub> + W/G<sub>a</sub>; бүтээгдэхүүний чийг — Освины изотерм X = a·(φ/(1 − φ))ᵇ. Даралт 86 кПа (Улаанбаатар).</p>" +
      "<p><b>Дусал хатах хугацаа:</b> t<sub>c</sub> = ρ<sub>F</sub>λ(D₀² − D<sub>c</sub>²)/(8kΔT<sub>lm</sub>) (Nu = 2), t<sub>f</sub> = ρ<sub>p</sub>λd<sub>p</sub>²(X<sub>c</sub> − X)/(12kΔT); камерт байх τ = V/Q<sub>агаар</sub>. <b>Наалдамхай цэг</b> T<sub>st</sub> = T<sub>st,0</sub> − k·X (Гордон–Тейлорын шугаман ойролцоо): T<sub>p</sub> &gt; T<sub>st</sub> бол хананд наалдана.</p>" +
      "<p><b>Вакуум контакт:</b> T<sub>буцл</sub>(P) — Антуан; тогтмол хурд Ẇ = UA(T<sub>хүрэм</sub> − T<sub>буцл</sub>)/λ, буурах хурд t₂ = m<sub>s</sub>(X<sub>c</sub> − X<sub>e</sub>)/Ẇ·ln((X<sub>c</sub> − X<sub>e</sub>)/(X<sub>f</sub> − X<sub>e</sub>)). <b>Хувийн дулаан</b> e = Q/W (кЖ/кг ус); η = (T<sub>ор</sub> − T<sub>гар</sub>)/(T<sub>ор</sub> − T<sub>о</sub>). Материалын тогтмолууд — сургалтын утга.</p>",
    safety: "Органик нунтгийн тоос (угаалгын нунтаг, полимер) — <b>тоосны дэлбэрэлтийн аюул</b> (ATEX): камер ба циклонд даралт гаргах хавтан, хэт температурын түгжээ, CO мэдрэгч; T<sub>гар</sub> &gt; 120 °C үед тунадас өөрөө асах эрсдэлтэй. Атомайзерын диск 15 000 эрг/мин — тэнцвэржүүлэлт, чичиргээний хамгаалалт, зогсоосны дараа л үзлэг. Камерт орохдоо хаалттай орон зайн зөвшөөрөл, агаарын шинжилгээ. Вакуум хатаагчийн уурын хүрэм — даралтат сав (хамгаалах хавхлага), сэлүүр эргэж байхад люк нээхгүй.",
    steps: ["Бүтээгдэхүүн, атомайзер, T_ор, тэжээлийг сонгож шүршиж хатаагчийг ажиллуулна", "T_гар, чийг, гарц ба хатах/камерт байх хугацааг шинжилнэ", "T_ор-ыг шүүрдэж наалдамхай цэгийн хязгаартай ажлын цонхыг олно", "Дусал ба бөөмийн ширхэглэлийг (D32, σ_g) харна", "Вакуум контакт хатаагчийн цэнэгийг тооцно", "Гурван хатаагчийн кЖ/кг усыг харьцуулна"],
    params: [
      { k: "typ", n: "Хатаагч", opts: [["rot", "Шүршиж — эргэдэг диск"], ["noz", "Шүршиж — хоёр фазын хошуу"], ["vac", "Вакуум контакт (сэлүүрт)"]], v: "rot" },
      { k: "prod", n: "Бүтээгдэхүүн", opts: Object.keys(PR).map((k) => [k, PR[k].n]), v: "det" },
      { k: "xs", n: "Тэжээлийн хатуу бодис", u: "%", min: 30, max: 65, step: 1, v: 55 },
      { k: "Tin", n: "Орох агаарын T_ор", u: "°C", min: 150, max: 300, step: 5, v: 230 },
      { k: "F", n: "Тэжээлийн урсгал F", u: "кг/ц", min: 100, max: 800, step: 10, v: 400 },
      { k: "Ga", n: "Хуурай агаарын урсгал G_a", u: "кг/ц", min: 2000, max: 10000, step: 100, v: 4000 },
      { k: "N", n: "Дискийн эргэлт N", u: "эрг/мин", min: 8000, max: 20000, step: 500, v: 15000 },
      { k: "alr", n: "Хошуу: агаар/шингэн ALR", min: 0.2, max: 2, step: 0.05, v: 0.8 },
      { k: "Pv", n: "Вакуум: үнэмлэхүй даралт", u: "кПа", min: 5, max: 60, step: 1, v: 15 },
      { k: "Tw", n: "Вакуум: хүрэмний T", u: "°C", min: 80, max: 160, step: 5, v: 120 },
    ],
    actions: [{ k: "run", n: "Ажиллуулах, хэмжих", pri: true, icon: "play" }, { k: "sweep", n: "T_ор шүүрдэлт", icon: "board" }, { k: "psd", n: "Ширхэглэл", icon: "eye" }, { k: "cmp", n: "кЖ/кг харьцуулах", icon: "bolt" }, { k: "seed", n: "Шинэ тэжээлийн багц", icon: "shuffle" }],
    chart: { x: "T_ор, °C", y: "T, °C", type: "line", series: [{ n: "T_гар (агаар)", c: "#dc2626" }, { n: "T_наалдамхай (бүтээгдэхүүн)", c: "#2563eb" }, { n: "Гарц, %", c: "#16a34a" }] },
    cols: ["Хатаагч", "Нөхцөл", "Үр дүн 1", "Үр дүн 2", "Тайлбар"],
    view: { pos: [0.0, 7.4, 13.4], target: [0, 1.9, -0.8] },
    reset() { seed = newSeed(); fresh(); warm = 0; X.plotClear(); X.result(null); vis(); dirty = true; },
    onParam(k) { if (k === "prod") X.setParam("xs", pr().xs); vis(); dirty = true; },
    onAction(k) {
      if (k === "seed") { seed = newSeed(); fresh(); X.plotClear(); X.result(null); dirty = true; return; }
      if (!CODES.includes(k)) return; const e = [k, { pk: P.prod, typ: P.typ, xs: +P.xs, Tin: +P.Tin, F: +P.F, Ga: +P.Ga, N: +P.N, alr: +P.alr, Pv: +P.Pv, Tw: +P.Tw }];
      if (!apply(e, false)) return; if (k === "run") { warm = 1; X.step(0); } chart(k); conclude(k); vis(); dirty = true;
    },
    tick(dt, t) {
      dt = clamp(fin(dt), 0, 0.05); fm.uniforms.t.value = t || 0; const on = warm > 0, v = P.typ === "vac";
      fm.uniforms.k.value = on && !v ? 1 : 0.15; wheel.rotation.y += dt * (on ? 40 : 0); pad.rotation.x += dt * (on && v ? 1.6 : 0.2); fan.rotation.y += dt * (on ? 10 : 0);
      if (on && warm < 1.5) warm += dt; spr.visible = on && !v;
      if (spr.visible) { const noz = P.typ === "noz", R = noz ? 0.55 : 1.05; for (let i = 0; i < NP; i++) { sPh[i] = (sPh[i] + dt * 0.22 * sK[i]) % 1; const u = sPh[i], rr0 = R * (1 - Math.exp(-u * (noz ? 3 : 9))) * (0.55 + 0.45 * sK[i] / 1.4), a = sA[i] + u * 2.2;
        sPos[i * 3] = CX + Math.cos(a) * rr0; sPos[i * 3 + 1] = 3.95 - u * 2.9; sPos[i * 3 + 2] = CZ + Math.sin(a) * rr0; } sG.attributes.position.needsUpdate = true; sM.opacity = 0.85; }
      if (dirty && g8(dt)) { dirty = false; board(); }
    },
    read() {
      const c = cond(); if (P.typ === "vac") { const v = vac(c); return [["T_буцл (P)", nf(v.Tb, 1), "°C"], ["Ууршилтын хурд", v.ok ? nf(v.Wr, 0) : "—", "кг/ц"], ["Цэнэгийн хугацаа", v.ok ? nf(v.tb, 2) : "—", "ц"], ["Хувийн дулаан", v.ok ? nf(v.e, 0) : "—", "кЖ/кг"]]; }
      const s = spray(c); return [["T_гар (тооцоо)", nf(s.To, 1), "°C"], ["Ууршилт W", nf(s.W, 0), "кг/ц"], ["D32", nf(s.D32, 0), "мкм"], ["Бүтээгдэхүүний чийг", nf(s.Xp * 100, 2), "%"], ["Гарц", nf(s.yld * 100, 1), "%"], ["Хувийн дулаан", nf(s.e, 0), "кЖ/кг"], ["η дулааны", nf(s.eta * 100, 0), "%"]];
    },
    busy: () => false,
    snap: () => ({ seed, log: log.map((e) => [e[0], Object.assign({}, e[1], { p: undefined })]), warm: warm > 0 }),
    load(s) {
      if (!s) return; const ns = (+s.seed >>> 0) || seed, L2 = Array.isArray(s.log) ? s.log.slice(0, 80).filter((e) => Array.isArray(e) && CODES.includes(e[0]) && e[1] && typeof e[1] === "object") : [];
      const key = (e) => JSON.stringify([e[0], e[1].pk, e[1].typ, e[1].Tin, e[1].F]), same = ns === seed && log.length <= L2.length && log.every((e, i) => key(e) === key(L2[i]));
      if (!same) { seed = ns; fresh(); }
      for (let i = log.length; i < L2.length; i++) apply([L2[i][0], Object.assign({}, L2[i][1])], true);
      if (s.warm) warm = Math.max(warm, 0.1); vis(); dirty = true;
    },
    dispose() { fl.geometry.dispose(); fm.dispose(); sG.dispose(); sM.dispose(); },
  };
  return I;
};

/* ======================= extr — шингэн-шингэний экстракц: гурвалжин диаграмм, холигч-тунгаагч, эсрэг урсгал, Кремсер ======================= */
M.extr = (X) => {
  const P = X.p;
  // холбох шугамын өгөгдөл: [хүчил C, ус A, уусгагч S] масс %, R — устай фаз, E — уусгагчтай фаз. MIBK 25 °C, DIPE 20 °C (Трейбал), EA — сургалтын ойролцоо
  const SV = {
    mibk: { n: "MIBK (метилизобутилкетон)", rho: 0.80, bp: 116, fp: 14, q: 4, R: [[0, 98.45, 1.55], [2.85, 95.45, 1.70], [11.7, 85.8, 2.5], [20.5, 75.7, 3.8], [26.2, 67.8, 6.0], [32.8, 55.0, 12.2], [34.6, 42.9, 22.5]], E: [[0, 2.12, 97.88], [1.87, 2.80, 95.33], [8.9, 5.4, 85.7], [17.3, 9.2, 73.5], [24.6, 14.5, 60.9], [30.8, 22.0, 47.2], [33.6, 31.0, 35.4]], col: "#fde68a" },
    ea: { n: "Этилацетат (EA)", rho: 0.90, bp: 77, fp: -4, q: 3, R: [[0, 92.0, 8.0], [5.0, 86.5, 8.5], [10.0, 80.0, 10.0], [15.0, 73.0, 12.0], [20.0, 64.0, 16.0], [24.0, 54.0, 22.0], [26.0, 46.0, 28.0]], E: [[0, 3.0, 97.0], [4.5, 5.0, 90.5], [9.0, 8.0, 83.0], [13.5, 12.0, 74.5], [18.0, 17.0, 65.0], [22.0, 24.0, 54.0], [25.0, 33.0, 42.0]], col: "#fef3c7" },
    dipe: { n: "Диизопропил эфир (DIPE)", rho: 0.72, bp: 68, fp: -28, q: 6, R: [[0.69, 98.1, 1.2], [1.41, 97.1, 1.5], [2.89, 95.5, 1.6], [6.42, 91.7, 1.9], [13.30, 84.4, 2.3], [25.50, 71.1, 3.4], [36.70, 58.9, 4.4], [44.30, 45.1, 10.6], [46.40, 37.1, 16.5]], E: [[0.18, 0.5, 99.3], [0.37, 0.7, 98.9], [0.79, 0.8, 98.4], [1.93, 1.0, 97.1], [4.82, 1.9, 93.3], [11.40, 3.9, 84.7], [21.60, 6.9, 71.5], [31.10, 10.8, 58.1], [36.20, 15.1, 48.7]], col: "#fff7ed" },
  };
  const CODES = ["stage", "cc", "sel", "nsw"], NU = 10;
  const sv = () => SV[P.sol] || SV.mibk;
  const tl = (S, u) => { const n = S.R.length - 1, i = clamp(Math.floor(u), 0, n - 1), f = clamp(u - i, 0, 1), L = (A) => A[i].map((v, k) => (v + (A[i + 1][k] - v) * f) / 100); return { R: L(S.R), E: L(S.E) }; };
  // холих цэгийг дайрах холбох шугам: (E − R) × (M − R) = 0 (C–S хавтгайд)
  function tieThrough(S, Mx) {
    const n = S.R.length - 1, cr = (u) => { const { R, E } = tl(S, u); return (E[2] - R[2]) * (Mx[0] - R[0]) - (E[0] - R[0]) * (Mx[2] - R[2]); };
    if (cr(0) * cr(n) > 0) return null; const u = bisect(cr, 0, n), t = tl(S, u);
    if (Mx[2] < t.R[2] - 1e-4 || Mx[2] > t.E[2] + 1e-4) return null; return Object.assign(t, { u });
  }
  // давхцахгүй (уусгагч-ус) суурийн тэнцвэр: X = C/A (устай фаз), Y = C/S (уусгагчтай фаз)
  function eqXY(S) { return S.R.map((r, i) => [r[0] / r[1], S.E[i][0] / Math.max(1e-6, S.E[i][2])]); }
  const Yof = (eq, x) => interp(eq.map((q) => q[0]), eq.map((q) => q[1]), x), Xof = (eq, y) => interp(eq.map((q) => q[1]), eq.map((q) => q[0]), y);
  function counter(S, xF, SF, N) {   // N (бутархай байж болно) онолын шат; эсрэг урсгал, Y_{N+1} = 0
    const eq = eqXY(S), XF = xF / (1 - xF), Ap = 1 - xF, Sp = SF, Lr = Ap / Sp, run = (XN, n) => { let x = XF; const st = [[XF, Lr * (XF - XN)]]; for (let k = 0; k < n; k++) { const y = Lr * (x - XN); const x2 = Xof(eq, y); st.push([x2, y]); x = x2; if (k < n - 1) st.push([x2, Lr * (x2 - XN)]); } return { x, st }; };
    const solve = (n) => { const XN = bisect((xn) => run(xn, n).x - xn, 1e-7, XF * 0.999); return { XN, st: run(XN, n).st }; };
    const n0 = Math.max(1, Math.floor(N)), fr = N - n0, a = solve(n0), b = fr > 1e-3 ? solve(n0 + 1) : a, XN = a.XN + (b.XN - a.XN) * fr;
    const m = (Yof(eq, Math.max(XN, 1e-4) * 1.2) - Yof(eq, Math.max(XN, 1e-4) * 0.8)) / (Math.max(XN, 1e-4) * 0.4), ef = m / Lr, phi = Math.abs(ef - 1) < 1e-6 ? 1 / (N + 1) : (ef - 1) / (Math.pow(ef, N + 1) - 1);
    return { eq, XF, XN, rec: 1 - XN / XF, st: a.st, m, ef, krem: 1 - phi, Lr, Y1: Lr * (XF - XN) };
  }
  let seed = 1, log = [], st = null, anim = null, dirty = true;
  const g8 = gate(6);
  function fresh() { st = { one: null, cc: null, sel: null, nsw: null }; log = []; }
  const eff = (tm) => 1 - Math.exp(-tm / 0.8);
  function apply(e, quiet) {
    const code = e[0], k = log.length, r = subRng(seed, k), row = (q) => { if (!quiet) X.row(q); }, S = SV[oneOf(e[1], Object.keys(SV), "mibk")];
    const xF = num(e[2], 0.02, 0.35, 0.2), SF = num(e[3], 0.2, 4, 1.5), N = int(e[4], 1, NU, 4), tm = num(e[5], 0.2, 10, 2), F = num(e[6], 100, 10000, 2000);
    log.push(e);
    if (code === "stage") {
      const Mt = 1 + SF, Mx = [xF / Mt, (1 - xF) / Mt, SF / Mt], t = tieThrough(S, Mx);
      if (!t) { st.one = { Mx, none: true, S, xF, SF }; row(["Нэг шат", `${S.n.split(" (")[0]}, x_F ${nf(xF * 100, 1)} %, S/F ${nf(SF, 2)}`, "—", "", "холих цэг нэг фазын мужид — ялгарал үгүй"]); return true; }
      const Ef = Mt * (Mx[2] - t.R[2]) / (t.E[2] - t.R[2]), Rf = Mt - Ef, rec = Ef * t.E[0] / xF, Kd = t.E[0] / Math.max(1e-6, t.R[0]), beta = (t.E[0] / t.E[1]) / (Math.max(1e-6, t.R[0]) / t.R[1]);
      const yE = t.E[0] * 100 + 0.1 * r.g(), xR = t.R[0] * 100 + 0.1 * r.g(); st.one = { Mx, t, Ef, Rf, rec, Kd, beta, S, xF, SF, yE, xR };
      row(["Нэг шат (холигч-тунгаагч)", `${S.n.split(" (")[0]}, x_F ${nf(xF * 100, 1)} %, S/F ${nf(SF, 2)}`, `y_E ${nf(yE, 2)} / x_R ${nf(xR, 2)} %`, `K = ${nf(Kd, 2)}, β = ${nf(beta, 1)}`, `E/F = ${nf(Ef, 2)}, R/F = ${nf(Rf, 2)}, авалт ${nf(rec * 100, 1)} %`]);
    } else if (code === "cc") {
      const Ne = N * eff(tm), c = counter(S, xF, SF, Ne), Qv = F / 1000 * (1 - xF + xF) / 1.0 + F * SF / 1000 / S.rho, As = Qv / S.q;
      st.cc = Object.assign(c, { N, Ne, S, xF, SF, As, tm, F });
      row(["Эсрэг урсгал", `${S.n.split(" (")[0]}, N = ${N} (η = ${nf(eff(tm) * 100, 0)} % → ${nf(Ne, 2)} онолын), S/F ${nf(SF, 2)}`, `X_N = ${nf(c.XN * 1000, 2)} г/кг`, `авалт ${nf(c.rec * 100, 2)} %`, `Кремсер (ε = ${nf(c.ef, 2)}): ${nf(c.krem * 100, 2)} %; тунгаагч ${nf(As, 2)} м²/шат`]);
    } else if (code === "sel") {
      const out = Object.keys(SV).map((kk) => { const s2 = SV[kk], Mt = 1 + 1, Mx = [0.2 / Mt, 0.8 / Mt, 1 / Mt], t = tieThrough(s2, Mx) || tl(s2, 2); const Kd = t.E[0] / Math.max(1e-6, t.R[0]), b = (t.E[0] / t.E[1]) / (Math.max(1e-6, t.R[0]) / t.R[1]); return { kk, s2, Kd, b, loss: t.R[2] * 100, wE: t.E[1] * 100 }; });
      st.sel = out; for (const o of out) row(["Уусгагч сонгох", o.s2.n, `K = ${nf(o.Kd, 2)}, β = ${nf(o.b, 1)}`, `ус/уусгагч алдагдал ${nf(o.loss, 1)} %`, `Δρ = ${nf(1 - o.s2.rho, 2)}, T_буцл ${o.s2.bp} °C (хүчил 118), T_оч ${o.s2.fp} °C`]);
    } else if (code === "nsw") {
      const pts = [], kr = []; for (let n = 1; n <= NU; n++) { const c = counter(S, xF, SF, n * eff(tm)); pts.push([n, c.rec * 100]); kr.push([n, c.krem * 100]); }
      st.nsw = { pts, kr, S, SF }; row(["N шүүрдэлт", `${S.n.split(" (")[0]}, S/F ${nf(SF, 2)}, η ${nf(eff(tm) * 100, 0)} %`, `N=1: ${nf(pts[0][1], 1)} %`, `N=${NU}: ${nf(pts[NU - 1][1], 2)} %`, "шат нэмэх тусам ашиг буурна"]);
    }
    return true;
  }
  /* ---- 3D: холигч-тунгаагчийн батарей (N шат), тэжээл ба уусгагчийн сав, гурвалжин диаграммын самбар ---- */
  const UX = (i) => -5.0 + i * 1.05, mixM = imesh(X, boxG(0.62, 0.75, 0.62), own(X, "#64748b", { m: 0.5, r: 0.4 }), NU), setM = imesh(X, boxG(0.66, 0.62, 1.7), own(X, "#cbd5e1", { op: 0.25, m: 0.2, r: 0.1 }), NU);
  const aqM = imesh(X, boxG(0.6, 1, 1.64), own(X, "#60a5fa", { op: 0.8, r: 0.15 }), NU), orM = imesh(X, boxG(0.6, 1, 1.64), own(X, sv().col, { op: 0.8, r: 0.15 }), NU), impM = imesh(X, boxG(0.42, 0.05, 0.08), own(X, "#e2e8f0", { m: 0.8 }), NU);
  X.tag(mixM, "Холигч (хутгууртай) — товшиж нэг шатны тэнцвэрийн туршилт хийнэ", () => I.onAction("stage")); X.tag(setM, "Тунгаагч: дээд — уусгагчтай (экстракт), доод — устай (рафинат) фаз", () => I.onAction("cc"));
  const ftk = X.add(tank(X, 0.55, 1.8, "#93c5fd", { m: 0.3 }), -6.9, 0, 0.9), stk = X.add(tank(X, 0.55, 1.8, "#fcd34d", { m: 0.3 }), 6.3, 0, 0.9);
  X.tag(ftk, "Тэжээл: цууны хүчлийн усан уусмал", null); X.tag(stk, "Шинэ уусгагч", null);
  pipe(X, [[-6.9, 1.6, 0.9], [-6.9, 2.1, 0.9], [-5.0, 2.1, 0.9], [-5.0, 0.8, 0.9]], 0.05, "#2563eb");
  pipe(X, [[6.3, 1.6, 0.9], [6.3, 2.3, 0.9], [4.45, 2.3, 0.9], [4.45, 0.8, 0.9]], 0.05, "#d97706");
  const bd = stand(X, 3.4, 3.0, 2.3, { px: 768 }); X.add(bd.g, -1.8, 0, -3.0); const bd2 = stand(X, 3.0, 1.9, 2.3); X.add(bd2.g, 2.2, 0, -3.0);
  let rot = 0, nShown = 4;
  function units() {
    const N = int(P.N, 1, NU, 4), c = st.cc || st.one, fa = st.one && !st.one.none ? clamp(st.one.Rf / (st.one.Rf + st.one.Ef), 0.2, 0.8) : 1 / (1 + +P.SF);
    nShown = N; orM.material.color.copy(X.col(sv().col));
    for (let i = 0; i < NU; i++) { if (i >= N) { for (const m of [mixM, setM, aqM, orM, impM]) { _m4.makeScale(0, 0, 0); m.setMatrixAt(i, _m4); } continue; }
      const x = UX(i); put(mixM, i, x, 0, 0.95); put(setM, i, x, 0, -0.45); put(aqM, i, x, 0.03, -0.45, 1, 0.55 * fa, 1); put(orM, i, x, 0.03 + 0.55 * fa, -0.45, 1, 0.55 * (1 - fa), 1); }
    for (const m of [mixM, setM, aqM, orM, impM]) m.instanceMatrix.needsUpdate = true;
  }
  // гурвалжин: ус — зүүн доод, уусгагч — баруун доод, хүчил — дээд
  function tern() {
    const S = sv();
    bd.scr.set((c, W, H) => {
      c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H); txt(c, `Гурвалжин диаграмм: ус – цууны хүчил – ${S.n.split(" (")[0]} (масс %)`, 16, 24, { px: 22, max: W - 32 });
      const s = Math.min(W - 80, (H - 90) / 0.866), x0 = (W - s) / 2, y0 = H - 40, pt = (q) => [x0 + (q[2] + q[0] / 2) * s, y0 - q[0] * 0.866 * s];
      c.strokeStyle = "#475569"; c.lineWidth = 2; c.beginPath(); c.moveTo(...pt([0, 1, 0])); c.lineTo(...pt([0, 0, 1])); c.lineTo(...pt([1, 0, 0])); c.closePath(); c.stroke();
      c.strokeStyle = "#1e293b"; for (let k = 1; k < 10; k++) { const f = k / 10; c.beginPath(); c.moveTo(...pt([f, 1 - f, 0])); c.lineTo(...pt([f, 0, 1 - f])); c.stroke(); }
      txt(c, "Ус", x0 - 6, y0 + 22, { px: 18, c: "#93c5fd" }); txt(c, "Уусгагч", x0 + s, y0 + 22, { px: 18, c: "#fcd34d", a: "right" }); txt(c, "Хүчил", x0 + s / 2, y0 - 0.866 * s - 14, { px: 18, a: "center", c: "#fca5a5" });
      const R = S.R.map((q) => q.map((v) => v / 100)), E = S.E.map((q) => q.map((v) => v / 100));
      c.strokeStyle = "#475569"; c.lineWidth = 1.5; R.forEach((q, i) => { c.beginPath(); c.moveTo(...pt(q)); c.lineTo(...pt(E[i])); c.stroke(); });
      c.strokeStyle = "#38bdf8"; c.lineWidth = 3; c.beginPath(); R.forEach((q, i) => (i ? c.lineTo(...pt(q)) : c.moveTo(...pt(q)))); for (let i = E.length - 1; i >= 0; i--) c.lineTo(...pt(E[i])); c.stroke();
      const o = st.one; if (o) { const dot = (q, col, lb) => { const [a, b] = pt(q); c.fillStyle = col; c.beginPath(); c.arc(a, b, 8, 0, TAU); c.fill(); txt(c, lb, a + 10, b - 12, { px: 18, c: col }); };
        const Fq = [o.xF, 1 - o.xF, 0]; c.strokeStyle = "#f87171"; c.setLineDash([8, 6]); c.beginPath(); c.moveTo(...pt(Fq)); c.lineTo(...pt([0, 0, 1])); c.stroke(); c.setLineDash([]);
        dot(Fq, "#93c5fd", "F"); dot(o.Mx, "#f87171", "M"); if (!o.none) { c.strokeStyle = "#f8fafc"; c.lineWidth = 3; c.beginPath(); c.moveTo(...pt(o.t.R)); c.lineTo(...pt(o.t.E)); c.stroke(); dot(o.t.R, "#60a5fa", "R"); dot(o.t.E, "#fbbf24", "E"); } }
    });
    const o = st.one, cc = st.cc;
    hmi(bd2.scr, "Экстракцын батарей", [["Уусгагч / S:F", `${S.n.split(" (")[0]} / ${nf(+P.SF, 2)}`], ["K / β (нэг шат)", o && !o.none ? `${nf(o.Kd, 2)} / ${nf(o.beta, 1)}` : "—"], ["Авалт (нэг шат)", o && !o.none ? `${nf(o.rec * 100, 1)} %` : "—"], ["N / шатны η", `${int(P.N, 1, NU, 4)} / ${nf(eff(+P.tmix) * 100, 0)} %`], ["Авалт (эсрэг урсгал)", cc ? `${nf(cc.rec * 100, 2)} %` : "—", "#86efac"], ["Кремсер", cc ? `${nf(cc.krem * 100, 2)} % (ε ${nf(cc.ef, 2)})` : "—"]]);
  }
  function chart(code) {
    if (code === "cc" && st.cc) { const c = st.cc, xm = c.XF * 1.05; X.chartCfg({ x: "X, кг хүчил/кг ус", y: "Y, кг хүчил/кг уусгагч", type: "line", series: [{ n: "Тэнцвэр", c: "#2563eb" }, { n: "Ажлын шугам", c: "#dc2626" }, { n: "Шатууд", c: "#16a34a" }] });
      X.plotSet(0, c.eq.filter((q) => q[0] <= xm * 1.3)); X.plotSet(1, [[c.XN, 0], [c.XF, c.Y1]]); X.plotSet(2, c.st); }
    if (code === "sel" && st.sel) { X.chartCfg({ x: "Уусгагч", y: "Сонгомол чанар β" }); X.bars(st.sel.map((o, i) => [o.s2.n.split(" (")[0], o.b, ["#f59e0b", "#10b981", "#6366f1"][i]])); }
    if (code === "nsw" && st.nsw) { X.chartCfg({ x: "Шатны тоо N", y: "Хүчлийн авалт, %", type: "both", series: [{ n: "Шат шатаар (η-тэй)", c: "#2563eb" }, { n: "Кремсер", c: "#dc2626" }] }); X.plotSet(0, st.nsw.pts); X.plotSet(1, st.nsw.kr); }
    if (code === "stage" && st.one && !st.one.none) { const t = st.one.t; X.chartCfg({ x: "Устай фаз дахь хүчил x, масс %", y: "Уусгагчтай фаз дахь y, масс %", type: "both", series: [{ n: "Тархалтын муруй", c: "#2563eb" }, { n: "Энэ шат", c: "#dc2626" }, { n: "y = x", c: "#94a3b8" }] });
      X.plotSet(0, st.one.S.R.map((q, i) => [q[0], st.one.S.E[i][0]])); X.plotSet(1, [[t.R[0] * 100, t.E[0] * 100]]); X.plotSet(2, [[0, 0], [45, 45]]); }
  }
  function conclude(code) {
    if (code === "stage" && st.one) { const o = st.one; X.result(o.none ? "<b>Холих цэг M бинодаль муруйн гадна</b> — нэг фаз үүсч ялгарал явагдахгүй. Уусгагчийн харьцааг (S/F) өөрчил." : `<b>Нэг шат: K = ${nf(o.Kd, 2)}, β = ${nf(o.beta, 1)}, авалт ${nf(o.rec * 100, 1)} %</b>. Холих цэг M = (F·x<sub>F</sub> + S·y<sub>S</sub>)/(F + S) нь холбох шугам дээр; хөшүүргийн дүрмээр E/M = MR/ER → E/F = ${nf(o.Ef, 2)}, R/F = ${nf(o.Rf, 2)}. Экстракт ${nf(o.yE, 2)} %, рафинат ${nf(o.xR, 2)} % хүчил (титрлэлтээр).`); X.step(0); }
    if (code === "cc" && st.cc) { const c = st.cc; X.result(`<b>${c.N} шатны эсрэг урсгал: авалт ${nf(c.rec * 100, 2)} %</b> (шатны АҮК ${nf(eff(c.tm) * 100, 0)} % → ${nf(c.Ne, 2)} онолын шат). Кремсер: ε = m·S′/A′ = ${nf(c.ef, 2)}, φ = (ε − 1)/(ε<sup>N+1</sup> − 1) → ${nf(c.krem * 100, 2)} % — ${Math.abs(c.krem - c.rec) < 0.02 ? "шулуун тэнцвэрийн ойролцоо хангалттай" : "тэнцвэрийн муруйлтаас зөрүүтэй (шат шатны тооцоо илүү нарийн)"}. ${c.ef < 1 ? "ε &lt; 1 — шат нэмэхэд авалт хязгаартай; S/F-ийг өсгө." : ""} Тунгаагчийн талбай ≈ ${nf(c.As, 2)} м²/шат (${nf(c.S.q, 0)} м³/(м²·ц)).`); X.step(2); X.step(3); }
    if (code === "sel" && st.sel) { const b = st.sel.slice().sort((a, q) => q.b - a.b)[0]; X.result(`<b>Сонгомол чанараар хамгийн өндөр: ${b.s2.n}</b> (β = ${nf(b.b, 1)}). Гэвч K бага уусгагчид S/F их шаардана. MIBK-ийн T<sub>буцл</sub> (116 °C) цууны хүчилтэй (118 °C) ойр тул сэргээх нэрэлт хүндэрнэ; DIPE пероксид үүсгэдэг, T<sub>оч</sub> −28 °C — галын аюул хамгийн их; EA усанд их уусч (≈ 8 %) алдагдал их. Шийдвэрийг K, β, Δρ, сэргээлт, аюулгүй байдал, үнээр олон шалгуураар гаргана.`); X.step(1); }
    if (code === "nsw" && st.nsw) { X.result(`<b>Шатны тоо ↔ авалт:</b> N = 1-д ${nf(st.nsw.pts[0][1], 1)} %, N = ${NU}-д ${nf(st.nsw.pts[NU - 1][1], 2)} %. Шат нэмэх тусам ахиц буурна — хөрөнгө оруулалт (шат) ба уусгагчийн эргэлтийн зардлын (S/F) оновчийг олно.`); X.step(4); }
  }
  const I = {
    title: "Шингэн-шингэний экстракц: гурвалжин диаграмм, уусгагч сонгох, холигч-тунгаагч, олон шатны эсрэг урсгал ба Кремсер",
    goal: "Цууны хүчлийг усан уусмалаас <b>MIBK, этилацетат, DIPE</b>-ээр ялгах: <b>гурвалжин диаграмм</b> дээр холих цэг, холбох шугам, хөшүүргийн дүрмээр нэг шатны экстракт ба рафинатыг тооцох; <b>тархалтын коэффициент K</b> ба <b>сонгомол чанар β</b>-гаар уусгагч сонгох; <b>холигч-тунгаагчийн</b> эсрэг урсгалт батарейн шатны тоо, S/F, шатны АҮК-ийн нөлөөг шат шатаар ба <b>Кремсерийн</b> тэгшитгэлээр харьцуулах.",
    kit: ["Холигч-тунгаагчийн батарей (10 хүртэл шат), хутгуурын хөтлөгч", "Тэжээлийн ба уусгагчийн насос, урсгал хэмжигч", "Хуваах юүлүүр, термостат (25 °C)", "0.1 М NaOH, фенолфталейн — хүчлийн агууламж (титрлэлт)", "Карл Фишер — уусгагч дахь ус", "Нягт хэмжигч (Δρ)"],
    theory: "<p><b>Гурвалжин диаграмм:</b> бинодаль муруй ба холбох шугам (тэнцвэрийн R–E хос). Холих цэг M = (F·x<sub>F</sub> + S·y<sub>S</sub>)/(F + S); M-ийг дайрах холбох шугам R, E-г өгнө; хөшүүргийн дүрэм E/M = MR/RE.</p>" +
      "<p><b>Тархалт ба сонгомол чанар:</b> K = y<sub>C</sub>/x<sub>C</sub>, β = (y<sub>C</sub>/y<sub>A</sub>)/(x<sub>C</sub>/x<sub>A</sub>) — β &gt; 1 байх тусам ялгах чадвар сайн.</p>" +
      "<p><b>Эсрэг урсгал (үл холилдох ойролцоо):</b> X = C/A, Y = C/S; ажлын шугам Y<sub>n+1</sub> = (A′/S′)(X<sub>n</sub> − X<sub>N</sub>) — тэнцвэр ба ажлын шугамын хооронд шатлан тоолно. <b>Кремсер:</b> ε = m·S′/A′, X<sub>N</sub>/X<sub>F</sub> = (ε − 1)/(ε<sup>N+1</sup> − 1). Шатны АҮК η = 1 − e<sup>−t<sub>хол</sub>/t₀</sup> (t₀ = 0.8 мин — сургалтын), тунгаагчийн талбай A = Q/q<sub>s</sub>.</p>" +
      "<p>Өгөгдөл: MIBK (25 °C), DIPE (20 °C) — Трейбалын хүснэгт; этилацетат — сургалтын ойролцоо утга.</p>",
    safety: "MIBK (T<sub>оч</sub> 14 °C), этилацетат (−4 °C), DIPE (−28 °C) — <b>маш шатамхай</b>: Ex хамгаалалттай хөтлөгч, газардуулга ба холболт (статик цэнэг — урсгалын хурд ≤ 1 м/с), агааржуулалт, гал унтраагуур. DIPE хадгалахад тэсрэмтгий <b>пероксид</b> үүсгэдэг — тогтворжуулагч, пероксидын сорил, хугацаа. Цууны хүчил (мөсөн) арьс түлнэ — бээлий, нүдний шил. Уусгагчийн уурыг (MIBK TLV 20 ppm) татах системээр зайлуулна.",
    steps: ["Уусгагч, x_F, S/F-ийг сонгож нэг шатны тэнцвэрийн туршилт хийнэ", "Гурвалжин диаграммаар M, R, E-г тодорхойлж K, β-г тооцно", "Уусгагчдыг K, β, Δρ, буцлах цэг, аюулгүй байдлаар харьцуулна", "N шаттай эсрэг урсгалыг шат шатаар тооцно", "Кремсерийн тэгшитгэлтэй харьцуулж тунгаагчийн талбайг тооцно", "Шатны тоо ба авалтын хамаарлыг шүүрдэнэ"],
    params: [
      { k: "sol", n: "Уусгагч", opts: Object.keys(SV).map((k) => [k, SV[k].n]), v: "mibk" },
      { k: "xF", n: "Тэжээл дэх цууны хүчил x_F", u: "масс %", min: 5, max: 30, step: 0.5, v: 20 },
      { k: "SF", n: "Уусгагч / тэжээл S/F", min: 0.3, max: 3, step: 0.05, v: 1.5 },
      { k: "N", n: "Шатны тоо N", min: 1, max: 10, step: 1, v: 4 },
      { k: "tmix", n: "Холих хугацаа (шатны АҮК)", u: "мин", min: 0.5, max: 5, step: 0.1, v: 2 },
      { k: "F", n: "Тэжээлийн урсгал F", u: "кг/ц", min: 500, max: 5000, step: 100, v: 2000 },
    ],
    actions: [{ k: "stage", n: "Нэг шатны тэнцвэр", pri: true, icon: "flask" }, { k: "sel", n: "Уусгагч сонгох", icon: "board" }, { k: "cc", n: "Эсрэг урсгал N шат", icon: "play" }, { k: "nsw", n: "N шүүрдэлт", icon: "zap" }, { k: "seed", n: "Шинэ дээж", icon: "shuffle" }],
    chart: { x: "Устай фаз дахь хүчил x, масс %", y: "Уусгагчтай фаз дахь y, масс %", type: "both", series: [{ n: "Тархалтын муруй", c: "#2563eb" }, { n: "Энэ шат", c: "#dc2626" }, { n: "y = x", c: "#94a3b8" }] },
    cols: ["Туршилт", "Нөхцөл", "Үр дүн 1", "Үр дүн 2", "Тайлбар"],
    view: { pos: [0.2, 6.6, 11.8], target: [0, 1.3, -0.8] },
    reset() { seed = newSeed(); fresh(); anim = null; X.plotClear(); X.result(null); units(); dirty = true; },
    onParam() { units(); dirty = true; },
    onAction(k) {
      if (k === "seed") { seed = newSeed(); fresh(); X.plotClear(); X.result(null); units(); dirty = true; return; }
      if (!CODES.includes(k)) return; if (!apply([k, P.sol, +P.xF / 100, +P.SF, +P.N, +P.tmix, +P.F], false)) return;
      anim = { t: 0, dur: 1.6 }; chart(k); conclude(k); units(); dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); rot += dt * (anim ? 14 : 5); if (anim) { anim.t += dt; if (anim.t >= anim.dur) anim = null; }
      for (let i = 0; i < NU; i++) { if (i >= nShown) { _m4.makeScale(0, 0, 0); impM.setMatrixAt(i, _m4); continue; } put(impM, i, UX(i), 0.35, 0.95, 1, 1, 1, rot + i); }
      impM.instanceMatrix.needsUpdate = true;
      if (dirty && g8(dt)) { dirty = false; tern(); }
    },
    read() {
      const S = sv(), Mt = 1 + +P.SF, Mx = [+P.xF / 100 / Mt, (1 - +P.xF / 100) / Mt, +P.SF / Mt], t = tieThrough(S, Mx), r = [["Холих цэг M (хүчил/ус/уусгагч)", `${nf(Mx[0] * 100, 1)} / ${nf(Mx[1] * 100, 1)} / ${nf(Mx[2] * 100, 1)}`, "%"]];
      if (t) r.push(["Рафинат R (хүчил)", nf(t.R[0] * 100, 2), "%"], ["Экстракт E (хүчил)", nf(t.E[0] * 100, 2), "%"], ["K = y/x", nf(t.E[0] / Math.max(1e-6, t.R[0]), 2)]); else r.push(["Фаз", "нэг фаз"]);
      r.push(["Шатны АҮК η", nf(eff(+P.tmix) * 100, 0), "%"]); return r;
    },
    busy: () => !!anim,
    snap: () => ({ seed, log: log.map((e) => e.slice()) }),
    load(s) {
      if (!s) return; const ns = (+s.seed >>> 0) || seed, L2 = Array.isArray(s.log) ? s.log.slice(0, 80).filter((e) => Array.isArray(e) && CODES.includes(e[0])) : [];
      const same = ns === seed && log.length <= L2.length && log.every((e, i) => JSON.stringify(e) === JSON.stringify(L2[i]));
      if (!same) { seed = ns; fresh(); }
      for (let i = log.length; i < L2.length; i++) apply(L2[i].slice(0, 7), true);
      anim = null; units(); dirty = true;
    },
    dispose() {},
  };
  return I;
};

/* ======================= echem — хлор-шүлтийн мембран электролиз ======================= */
M.echem = (X) => {
  const P = X.p;
  const AEL = 2.72, MNAOH = 40.00, CODES = ["run", "pol", "bal", "trend"];
  // эсийн хүчдэл (В): E_rev(T, c_NaCl, w) + η_a (DSA Тафель) + η_c (идэвхжүүлсэн Ni) + j·(ASR_мембран + ASR_тоног) + j·d/κ_eff (хийн бөмбөлөгтэй завсар, Бруггеман)
  function cell(c, f = 0) {
    const TK = c.T + 273.15, j = c.j * 1000, Erev = 2.23 - 0.00085 * (c.T - 90) + 0.004 * (c.w - 32) + RG * TK / FAR * Math.log(200 / c.nacl);
    const ea = 0.040 * TK / 363 * Math.log10(j / 150), ec = 0.045 * TK / 363 * Math.log10(j / 20);
    const asr = 6e-5 * Math.exp(1500 * (1 / TK - 1 / 363)) * (1 + 0.045 * Math.max(0, c.w - 32) + 0.01 * Math.max(0, 32 - c.w)) * (1 + f) * (c.nacl < 170 ? 1 + (170 - c.nacl) * 0.004 : 1);
    const eps = clamp(0.12 + 0.04 * c.j, 0, 0.5), kap = 130 * (1 + 0.012 * (c.T - 90)) * Math.pow(1 - eps, 1.5), dgap = Math.max(0.15, c.gap) / 1000, Ug = j * dgap / kap, Um = j * asr, Uh = j * 1.6e-5;
    let CE = 0.972 - (c.w > 32 ? 0.006 * (c.w - 32) : 0.004 * Math.max(0, 30 - c.w)) - 0.01 * Math.max(0, 4 / Math.max(c.j, 0.5) - 0.8) - (c.nacl < 170 ? 0.0008 * (170 - c.nacl) : 0) - 0.03 * f;
    CE = clamp(CE, 0.6, 0.99); const U = Erev + ea + ec + Um + Ug + Uh;
    return { Erev, ea, ec, Um, Ug, Uh, U, CE, kwh: U * FAR / (MNAOH / 1000 * CE) / 3.6e6 * 1000, o2: clamp(0.4 + 18 * (1 - CE), 0.3, 6) };
  }
  const cond = () => ({ j: +P.j, T: +P.T, w: +P.w, nacl: +P.nacl, gap: +P.gap, hard: +P.hard, nel: +P.nel });
  const fRate = (h) => 0.0004 * Math.max(0, h - 20) / 20 * 2;     // мембран бохирдох хурд, 1/өдөр (сургалтын)
  let seed = 1, log = [], st = null, run = null, foul = 0, dirty = true;
  const g8 = gate(8);
  function fresh() { st = { pol: null, bal: null, trend: null, far: [] }; log = []; foul = 0; run = null; }
  function apply(e, quiet) {
    const code = e[0], k = log.length, r = subRng(seed, k), row = (q) => { if (!quiet) X.row(q); }, cRaw = e[1] && typeof e[1] === "object" ? e[1] : cond(), c = {};
    for (const [kk, a, b, d] of [["j", 0.5, 8, 5], ["T", 60, 95, 88], ["w", 25, 38, 32], ["nacl", 120, 280, 200], ["gap", 0, 3, 0], ["hard", 1, 1000, 20], ["nel", 1, 250, 100]]) c[kk] = num(cRaw[kk], a, b, d);
    log.push(e);
    if (code === "run") {
      const h = num(e[2], 0.1, 24, 1), I = c.j * 1000 * AEL, x = cell(c, foul), mth = I * h * 3600 * MNAOH / FAR / 1000, mme = mth * x.CE * (1 + 0.004 * r.g()), CEm = mme / mth;
      st.far.push({ I, h, mth, mme, CEm, U: x.U + 0.003 * r.g() }); st.lastRun = { c, x };
      row(["Фарадей", `I = ${nf(I / 1000, 2)} кА × ${nf(h, 1)} ц, ${nf(c.T, 0)} °C, ${nf(c.w, 1)} % NaOH`, `${nf(mme, 2)} кг NaOH`, `онол ${nf(mth, 2)} кг`, `ГАҮ = ${nf(CEm * 100, 2)} %, U = ${nf(x.U, 3)} В`]);
    } else if (code === "pol") {
      const pts = []; for (let jj = 1; jj <= 7.001; jj += 0.5) { const x = cell(Object.assign({}, c, { j: jj }), foul); pts.push([jj, x.U + 0.003 * r.g()]); }
      const f = lsq(pts.filter((q) => q[0] >= 3)); st.pol = { pts, k: f.b, U0: f.a, r2: f.r2, c };
      row(["Поляризаци", `${nf(c.T, 0)} °C, ${nf(c.w, 1)} % NaOH, завсар ${c.gap ? c.gap + " мм" : "тэг"}`, `k = ${nf(f.b * 1000, 1)} мВ/(кА/м²)`, `U₀ = ${nf(f.a, 3)} В`, `R² = ${nf(f.r2, 4)} (j ≥ 3 кА/м²)`]);
    } else if (code === "bal") {
      const x = cell(c, foul); st.bal = { x, c };
      row(["Хүчдэлийн задаргаа", `j = ${nf(c.j, 1)} кА/м²`, `U = ${nf(x.U, 3)} В`, `${nf(x.kwh, 0)} кВт·ц/т`, `E ${nf(x.Erev, 3)} + ηa ${nf(x.ea, 3)} + ηc ${nf(x.ec, 3)} + IR ${nf(x.Um + x.Ug + x.Uh, 3)} В`]);
    } else if (code === "trend") {
      const days = int(e[2], 30, 720, 180), a = [], b = []; let f = foul, g = 0; for (let d = 0; d <= days; d += 5) { a.push([d, cell(c, f).kwh]); b.push([d, cell(Object.assign({}, c, { hard: 15 }), g).kwh]); f = Math.min(1.2, f + fRate(c.hard) * 5); g = Math.min(1.2, g + fRate(15) * 5); }
      const x1 = cell(c, f); st.trend = { a, b, days, hard: c.hard, dU: x1.U - cell(c, foul).U, dCE: cell(c, foul).CE - x1.CE, extra: (a[a.length - 1][1] - b[b.length - 1][1]) }; foul = f;
      row(["Бохирдлын чиг", `Ca+Mg ${nf(c.hard, 0)} ppb, ${days} өдөр`, `ΔU = +${nf(st.trend.dU * 1000, 0)} мВ`, `ΔГАҮ = −${nf(st.trend.dCE * 100, 2)} %`, `илүү ${nf(st.trend.extra, 0)} кВт·ц/т (20 ppb-тэй харьцуулахад)`]);
    }
    return true;
  }
  function chart(code) {
    if (code === "pol" && st.pol) { const p = st.pol; X.chartCfg({ x: "j, кА/м²", y: "U, В", type: "both", series: [{ n: "Хэмжилт", c: "#2563eb" }, { n: "U = U₀ + k·j", c: "#dc2626" }] }); X.plotSet(0, p.pts); X.plotSet(1, [[0, p.U0], [7.5, p.U0 + p.k * 7.5]]); }
    if (code === "bal" && st.bal) { const x = st.bal.x; X.chartCfg({ x: "Хүчдэлийн бүрэлдэхүүн", y: "В" }); X.bars([["E_rev", x.Erev, "#64748b"], ["η анод", x.ea, "#f59e0b"], ["η катод", x.ec, "#a855f7"], ["IR мембран", x.Um, "#ef4444"], ["IR завсар", x.Ug, "#0ea5e9"], ["IR тоног", x.Uh, "#10b981"]]); }
    if (code === "trend" && st.trend) { X.chartCfg({ x: "Ажилласан өдөр", y: "кВт·ц/т NaOH (100 %)", type: "line", series: [{ n: `Ca+Mg ${nf(st.trend.hard, 0)} ppb`, c: "#dc2626" }, { n: "Ca+Mg 15 ppb (хоёрдогч цэвэршүүлэлттэй)", c: "#16a34a" }] }); X.plotSet(0, st.trend.a); X.plotSet(1, st.trend.b); }
    if (code === "run" && st.far.length) { X.chartCfg({ x: "Туршилт №", y: "Гүйдлийн АҮК, %", type: "both", series: [{ n: "ГАҮ = m_хэмж/m_онол", c: "#2563eb" }, { n: "U, В × 30", c: "#f59e0b" }] }); X.plotSet(0, st.far.map((q, i) => [i + 1, q.CEm * 100])); X.plotSet(1, st.far.map((q, i) => [i + 1, q.U * 30])); }
  }
  function conclude(code) {
    const c = cond();
    if (code === "run" && st.far.length) { const q = st.far[st.far.length - 1], x = st.lastRun.x; X.result(`<b>Фарадейн хууль: m<sub>онол</sub> = I·t·M/(z·F) = ${nf(q.mth, 2)} кг, хэмжсэн ${nf(q.mme, 2)} кг → ГАҮ = ${nf(q.CEm * 100, 2)} %</b>. Алдагдлын гол шалтгаан — мембранаар OH⁻ анод руу буцан шилжих (NaOH ${nf(c.w, 1)} %); анодын талд O₂ ≈ ${nf(x.o2, 1)} % (Cl₂ дотор). ${c.w > 33 ? "NaOH 33 %-иас дээш — ГАҮ огцом буурна." : ""} Электролизёр (${nf(c.nel, 0)} элемент): ${nf(q.mme / q.h * c.nel * 24 / 1000, 1)} т NaOH/хоног, Cl₂ ≈ ${nf(q.mme / q.h * c.nel * 24 / 1000 * 35.45 / 40, 1)} т/хоног.`); X.step(1); }
    if (code === "pol" && st.pol) { const p = st.pol; X.result(`<b>k-хүчин зүйл = ${nf(p.k * 1000, 1)} мВ/(кА/м²), U₀ = ${nf(p.U0, 3)} В</b> (${nf(p.c.T, 0)} °C, ${nf(p.c.w, 1)} % NaOH). Үйлдвэрт k нь мембран, завсар, бүрээсийн төлвийн гол үзүүлэлт: 90 °C, 32 %-д хэвийн болгож долоо хоног тутам хянана; өсөлт → мембран бохирдол эсвэл завсар нэмэгдсэн.`); X.step(2); }
    if (code === "bal" && st.bal) { const x = st.bal.x; X.result(`<b>U = ${nf(x.U, 3)} В = E<sub>rev</sub> ${nf(x.Erev, 3)} + η<sub>a</sub> ${nf(x.ea, 3)} + |η<sub>c</sub>| ${nf(x.ec, 3)} + IR ${nf(x.Um + x.Ug + x.Uh, 3)}</b>. Тусгай зарцуулалт W = U·F/(M·ГАҮ) = ${nf(x.kwh, 0)} кВт·ц/т NaOH (тогтмол гүйдэл), ГАҮ ${nf(x.CE * 100, 2)} %. ${c.gap > 0.5 ? `Завсар ${c.gap} мм-ийн IR ${nf(x.Ug * 1000, 0)} мВ — тэг завсартай (zero-gap) хийцээр ≈ ${nf((x.Ug - cell(Object.assign({}, c, { gap: 0 })).Ug) * 1000, 0)} мВ хэмнэнэ.` : "Тэг завсартай хийц — хийн бөмбөлгийн IR хамгийн бага."}`); X.step(3); }
    if (code === "trend" && st.trend) { const t = st.trend; X.result(`<b>${t.days} өдөрт ΔU = +${nf(t.dU * 1000, 0)} мВ, ГАҮ −${nf(t.dCE * 100, 2)} %, +${nf(t.extra, 0)} кВт·ц/т</b> (Ca+Mg ${nf(t.hard, 0)} ppb). Ca²⁺, Mg²⁺ карбоксилат давхаргад гидроксид болж тунаж мембраныг бөглөнө — хоёрдогч цэвэршүүлэлт (хелат ион солилцуур) Ca+Mg &lt; 20 ppb, Sr, Ba, SiO₂, I⁻-ийн хязгаарыг барина.`); X.step(4); }
  }
  /* ---- 3D: биполяр мембран электролизёр (элементүүд), хэсэгчилсэн нэг эс (анод – мембран – катод), коллекторууд, шулуутгагч, сав, самбар ---- */
  const NE = 22, elM = imesh(X, boxG(0.13, 2.2, 2.0), own(X, "#94a3b8", { m: 0.75, r: 0.3 }), NE), mbM = imesh(X, boxG(0.02, 1.9, 1.75), own(X, "#c2410c", { r: 0.6 }), NE);
  for (let i = 0; i < NE; i++) { put(elM, i, -5.6 + i * 0.16, 0.25, -1.6); put(mbM, i, -5.52 + i * 0.16, 0.4, -1.6); } elM.instanceMatrix.needsUpdate = mbM.instanceMatrix.needsUpdate = true;
  X.add(new T.Mesh(mergeG([boxG(0.3, 2.7, 2.3, -5.9, 0, -1.6), boxG(0.3, 2.7, 2.3, -1.9, 0, -1.6), boxG(4.3, 0.25, 0.3, -3.9, 0, -2.6), boxG(4.3, 0.25, 0.3, -3.9, 0, -0.6)]), own(X, "#1e3a8a", { m: 0.4, r: 0.4 })));
  X.tag(elM, "Биполяр мембран электролизёр (элемент A = 2.72 м², Ti анод/Ni катод)", null);
  pipe(X, [[-5.9, 2.75, -1.95], [-1.4, 2.75, -1.95], [-1.4, 3.3, -2.6], [1.2, 3.3, -2.6]], 0.09, "#a3e635"); pipe(X, [[-5.9, 2.75, -1.25], [-1.6, 2.75, -1.25], [-1.6, 3.0, -0.4], [1.2, 3.0, -0.4]], 0.09, "#e2e8f0");
  pipe(X, [[-5.9, 0.1, -2.1], [-1.3, 0.1, -2.1]], 0.06, "#38bdf8"); pipe(X, [[-5.9, 0.1, -1.1], [-1.3, 0.1, -1.1]], 0.06, "#c084fc");
  const lCl = X.label("Cl₂ коллектор", [0.6, 3.55, -2.6]), lH = X.label("H₂ коллектор", [0.6, 3.25, -0.4]);
  const busM = own(X, "#b45309", { m: 0.85, r: 0.3 }); X.add(new T.Mesh(boxG(0.25, 0.12, 2.4, 0, 0, 0), busM), -6.2, 2.5, -1.6); X.add(new T.Mesh(boxG(0.25, 0.12, 2.4, 0, 0, 0), busM), -1.6, 2.5, -1.6);
  // хэсэгчилсэн эс (урд): анод — мембран — катод, хийн бөмбөлөг
  const cg = new T.Group(); X.add(cg, -0.3, 0, 1.2);
  cg.add(X.box(2.4, 0.12, 1.2, "#334155", { m: 0.4 })); const box = X.box(2.2, 2.0, 1.0, X.glass()); box.position.y = 0.12; cg.add(box);
  const anode = X.box(0.05, 1.7, 0.9, "#64748b", { m: 0.8, r: 0.35 }); anode.position.set(-0.55, 0.25, 0); cg.add(anode);
  const memb = X.box(0.025, 1.8, 0.95, "#c2410c", { r: 0.5 }); memb.position.set(0, 0.2, 0); cg.add(memb);
  const cath = X.box(0.05, 1.7, 0.9, "#d1d5db", { m: 0.9, r: 0.25 }); cath.position.set(0.55, 0.25, 0); cg.add(cath);
  const anoM = own(X, "#bae6fd", { op: 0.35, r: 0.1 }), catM = own(X, "#e9d5ff", { op: 0.35, r: 0.1 }); const an = new T.Mesh(boxG(1.0, 1.75, 0.92), anoM); an.position.set(-0.55, 0.16, 0); cg.add(an); const ca = new T.Mesh(boxG(1.0, 1.75, 0.92), catM); ca.position.set(0.55, 0.16, 0); cg.add(ca);
  const bCl = X.bubbles({ parent: cg, x: -0.7, z: 0, r: 0.35, y0: 0.25, y1: 1.85, size: 0.035, n: 50, speed: 0.8, color: "#bef264" }), bH = X.bubbles({ parent: cg, x: 0.75, z: 0, r: 0.35, y0: 0.25, y1: 1.85, size: 0.025, n: 70, speed: 1.1, color: "#ffffff" });
  X.label("Анод (DSA): 2Cl⁻ → Cl₂ + 2e⁻", [-1.5, 2.45, 1.2]); X.label("Катод (Ni): 2H₂O + 2e⁻ → H₂ + 2OH⁻", [1.1, 2.45, 1.2]); X.label("Na⁺ → мембран", [-0.3, 2.15, 1.75]);
  X.tag(memb, "Перфторсульфон/карбоксилат хоёр давхар мембран — зөвхөн Na⁺ нэвтрүүлнэ", () => I.onAction("bal"));
  const rect = X.device({ w: 1.6, h: 2.2, d: 1.0, color: "#cbd5e1", screen: { w: 1.2, h: 0.6, y: 1.7, px: 320, bg: "#0b1220", fg: "#38bdf8" }, label: "Шулуутгагч" }); X.add(rect.g, 4.4, 0, 1.0);
  X.tag(rect.g, "Тиристорын шулуутгагч (тогтмол гүйдэл) — товшиж Фарадейн туршилт", () => I.onAction("run"));
  const tA = X.add(tank(X, 0.5, 1.8, "#7dd3fc", { m: 0.3 }), 2.6, 0, -2.2), tC = X.add(tank(X, 0.5, 1.8, "#d8b4fe", { m: 0.3 }), 4.0, 0, -2.2);
  X.tag(tA, "Анолитын сав (200 г/л NaCl, pH 2–4)", null); X.tag(tC, "Католитын сав (32 % NaOH)", null);
  const bd = stand(X, 3.6, 2.2, 2.6); X.add(bd.g, 6.2, 0, -2.4);
  function board() {
    const c = cond(), x = cell(c, foul), R = run;
    hmi(bd.scr, "Электролизёр — DCS", [["j / I (элемент)", `${nf(c.j, 1)} кА/м² / ${nf(c.j * AEL, 2)} кА`], ["Эсийн хүчдэл U", `${nf(x.U, 3)} В`, x.U > 3.1 ? "#fca5a5" : "#86efac"], ["ГАҮ (NaOH)", `${nf(x.CE * 100, 2)} %`], ["Тусгай зарцуулалт", `${nf(x.kwh, 0)} кВт·ц/т`],
      ["O₂ Cl₂ дотор", `${nf(x.o2, 2)} %`], ["Ca+Mg / бохирдол", `${nf(c.hard, 0)} ppb / ${nf(foul * 100, 1)} %`, c.hard > 20 ? "#fca5a5" : null], ["Туршилт", R ? `${nf(R.t, 2)} / ${nf(R.h, 1)} ц` : "зогссон"]]);
    rect.scr.set([`${nf(x.U * c.nel, 0)} V`, `${nf(c.j * AEL, 1)} kA`]);
  }
  const I = {
    title: "Хлор-шүлтийн мембран электролиз: эсийн хүчдэлийн задаргаа, k-хүчин зүйл, Фарадейн хууль, гүйдлийн АҮК ба кВт·ц/т",
    goal: "Биполяр мембран электролизёрын нэг элементэд <b>Фарадейн хуулиар</b> NaOH-ийн онолын гарцыг тооцож хэмжсэнтэй харьцуулан <b>гүйдлийн АҮК</b>-г тодорхойлох; <b>поляризацийн муруйгаар</b> U = U₀ + k·j-ийн <b>k-хүчин зүйлийг</b> олох; эсийн хүчдэлийг <b>E<sub>rev</sub> + η<sub>a</sub> + η<sub>c</sub> + IR</b> болгон задалж <b>кВт·ц/т NaOH</b>-ийг тооцох; давсны уусмалын Ca/Mg хатуулгаар <b>мембран бохирдох</b> чиг хандлагыг үнэлэх.",
    kit: ["Биполяр мембран электролизёр (элемент 2.72 м², DSA анод, идэвхжүүлсэн Ni катод)", "Перфторсульфон/карбоксилат мембран", "Тиристорын шулуутгагч, шунт (гүйдэл), элементийн хүчдэл хэмжигч", "Анолит/католитын сав, давсны уусмалын хоёрдогч цэвэршүүлэлт (хелат ион солилцуур)", "Католитын NaOH-ийг титрлэх (HCl 1 М)", "Cl₂ дахь O₂ шинжилгээ (хийн хроматограф)"],
    theory: "<p><b>Урвал:</b> 2NaCl + 2H₂O → Cl₂ + H₂ + 2NaOH. <b>Фарадей:</b> m = I·t·M/(z·F), ГАҮ = m<sub>хэмж</sub>/m<sub>онол</sub>. Мембранаар Na⁺ катод руу, OH⁻-ийн буцах шилжилт ГАҮ-г бууруулж анодод O₂ үүсгэнэ.</p>" +
      "<p><b>Эсийн хүчдэл:</b> U = E<sub>rev</sub>(T, a) + b<sub>a</sub>lg(j/j<sub>0a</sub>) + b<sub>c</sub>lg(j/j<sub>0c</sub>) + j·(ASR<sub>мемб</sub> + ASR<sub>тоног</sub>) + j·d/κ<sub>eff</sub>, κ<sub>eff</sub> = κ(1 − ε)<sup>1.5</sup> (Бруггеман, хийн бөмбөлөг). E<sub>rev</sub> ≈ 2.2 В (90 °C).</p>" +
      "<p><b>k-хүчин зүйл:</b> j ≥ 3 кА/м²-д U ≈ U₀ + k·j; k (мВ/(кА/м²)) — омын эсэргүүцлийн нийлбэр, үйлдвэрийн хяналтын үзүүлэлт. <b>Тусгай зарцуулалт:</b> W = U·F/(M·ГАҮ) → кВт·ц/т NaOH (тогтмол гүйдэл).</p>" +
      "<p>Мембраны ASR-ийн температур, NaOH-ийн хамаарал, бохирдлын хурд — сургалтын загвар; хоёрдогч цэвэр давсны уусмал: Ca + Mg &lt; 20 ppb.</p>",
    safety: "<b>Хлор</b> — маш хортой (TLV 0.5 ppm): хийн мэдрэгч, яаралтай саармагжуулах (NaOH скруббер) систем, амьсгалын хамгаалалт (SCBA) бэлэн. <b>Устөрөгч</b> — Cl₂-той холилдвол тэсрэмтгий (Cl₂ дахь H₂ ≤ 4 % байлгах), H₂ коллекторт хүчилтөрөгч оруулахгүй, азотоор цэвэрлэх. 32 % NaOH 90 °C — арьс, нүдийг хүчтэй түлнэ: нүүрний хаалт, химийн хувцас. Тогтмол гүйдэл хэдэн зуун вольт — элементийн хүчдэлийг тусгаарлагдсан багажаар, тусгаарлагч тавцан дээрээс хэмжинэ; шулуутгагчийг LOTO-оор тусгаарлана.",
    steps: ["Ажлын нөхцөлийг (j, T, NaOH %, NaCl, завсар) тохируулна", "Нэг элементэд тогтмол гүйдлээр туршиж Фарадейн хуулиар ГАҮ-г тодорхойлно", "Поляризацийн муруйгаас k-хүчин зүйл ба U₀-г олно", "Эсийн хүчдэлийг задалж кВт·ц/т-ийг тооцно", "Давсны уусмалын хатуулгаар мембраны бохирдлын чиг хандлагыг үнэлнэ"],
    params: [
      { k: "j", n: "Гүйдлийн нягт j", u: "кА/м²", min: 1, max: 7, step: 0.1, v: 5 },
      { k: "T", n: "Католитын температур", u: "°C", min: 70, max: 92, step: 1, v: 88 },
      { k: "w", n: "Католит NaOH", u: "%", min: 28, max: 36, step: 0.5, v: 32 },
      { k: "nacl", n: "Анолит NaCl (гаралт)", u: "г/л", min: 150, max: 250, step: 5, v: 200 },
      { k: "gap", n: "Электродын завсар", opts: [["0", "Тэг завсар (zero-gap)"], ["1", "1 мм"], ["2", "2 мм"], ["3", "3 мм"]], v: "0" },
      { k: "hard", n: "Давсны уусмал Ca+Mg", u: "ppb", min: 5, max: 500, step: 5, v: 20 },
      { k: "nel", n: "Элементийн тоо (электролизёр)", min: 20, max: 200, step: 1, v: 100 },
    ],
    actions: [{ k: "run", n: "Фарадейн туршилт (1 ц)", pri: true, icon: "bolt" }, { k: "pol", n: "Поляризацийн муруй", icon: "board" }, { k: "bal", n: "Хүчдэлийн задаргаа", icon: "info" }, { k: "trend", n: "Бохирдлын чиг (180 өдөр)", icon: "timer" }, { k: "seed", n: "Шинэ туршилт", icon: "shuffle" }],
    chart: { x: "j, кА/м²", y: "U, В", type: "both", series: [{ n: "Хэмжилт", c: "#2563eb" }, { n: "U = U₀ + k·j", c: "#dc2626" }] },
    cols: ["Туршилт", "Нөхцөл", "Үр дүн 1", "Үр дүн 2", "Тайлбар"],
    view: { pos: [-0.6, 6.6, 11.6], target: [-0.8, 1.4, -0.4] },
    reset() { seed = newSeed(); fresh(); X.plotClear(); X.result(null); bCl.set(0.15); bH.set(0.15); dirty = true; },
    onParam() { X.step(0); dirty = true; },
    onAction(k) {
      if (k === "seed") { seed = newSeed(); fresh(); X.plotClear(); X.result(null); dirty = true; return; }
      if (k === "run" && run) { run.t = run.h; I.tick(0); return; }
      if (k === "run") { run = { t: 0, h: 1, c: cond() }; X.act("run", { n: "Туршилт явж байна…", on: true }); dirty = true; return; }
      if (!CODES.includes(k)) return; if (!apply([k, cond(), 180], false)) return; chart(k); conclude(k); dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); const j = +P.j / 7;
      bCl.set(clamp(j * (run ? 1 : 0.4), 0.05, 1)); bH.set(clamp(j * (run ? 1 : 0.4), 0.05, 1));
      if (run) { run.t = Math.min(run.h, run.t + dt / 6 * run.h); if (run.t >= run.h) { const c = run.c; run = null; X.act("run", { n: "Фарадейн туршилт (1 ц)", on: false }); if (apply(["run", c, 1], false)) { chart("run"); conclude("run"); } } dirty = true; }
      if (dirty && g8(dt)) { dirty = false; board(); }
    },
    read() { const x = cell(cond(), foul); return [["E_rev", nf(x.Erev, 3), "В"], ["η анод / катод", `${nf(x.ea * 1000, 0)} / ${nf(x.ec * 1000, 0)}`, "мВ"], ["IR (мембран + завсар + тоног)", nf((x.Um + x.Ug + x.Uh) * 1000, 0), "мВ"], ["Эсийн хүчдэл U", nf(x.U, 3), "В"], ["ГАҮ", nf(x.CE * 100, 2), "%"], ["Тусгай зарцуулалт", nf(x.kwh, 0), "кВт·ц/т"], ["NaOH (элемент)", nf(+P.j * 1000 * AEL * 3600 * MNAOH / FAR / 1000 * x.CE, 1), "кг/ц"]]; },
    busy: () => !!run,
    snap: () => ({ seed, log: log.map((e) => [e[0], Object.assign({}, e[1]), e[2]]), run: run ? { t: run.t, c: run.c } : null }),
    load(s) {
      if (!s) return; const ns = (+s.seed >>> 0) || seed, L2 = Array.isArray(s.log) ? s.log.slice(0, 80).filter((e) => Array.isArray(e) && CODES.includes(e[0]) && e[1] && typeof e[1] === "object") : [];
      const key = (e) => JSON.stringify(e), same = ns === seed && log.length <= L2.length && log.every((e, i) => key(e) === key(L2[i]));
      if (!same) { seed = ns; fresh(); }
      for (let i = log.length; i < L2.length; i++) apply([L2[i][0], Object.assign({}, L2[i][1]), num(L2[i][2], 0.1, 720, 1)], true);
      if (s.run && typeof s.run === "object") { const c = {}; const r0 = s.run.c && typeof s.run.c === "object" ? s.run.c : {}; for (const kk of ["j", "T", "w", "nacl", "gap", "hard", "nel"]) c[kk] = num(r0[kk], -1e3, 1e4, +P[kk]); run = { t: num(s.run.t, 0, 1, 0), h: 1, c }; } else run = null;
      dirty = true;
    },
    dispose() { lCl.show(false); lH.show(false); },
  };
  return I;
};

/* ======================= qc — бүтээгдэхүүний чанарын хяналт: ICH Q2 баталгаажуулалт, потенциометр, ион хроматограф, COA ======================= */
M.qc = (X) => {
  const P = X.p;
  const SPEC = { as: [85.0, 86.5], fe: 30, so4: 100, cl: 10 };          // техникийн H₃PO₄ 85 % — сургалтын үзүүлэлт
  // анион солилцооны багана, KOH 20 мМ дахь k (сургалтын); z — цэнэг (элюентийн хүчинд мэдрэг байдал)
  const IONS = [{ n: "Cl⁻", k: 1.8, z: 1, T: 1.1, c: "#22c55e" }, { n: "SO₄²⁻", k: 3.2, z: 2, T: 1.15, c: "#f59e0b" }, { n: "NO₃⁻", k: 4.4, z: 1, T: 1.1, c: "#06b6d4" }, { n: "PO₄³⁻ (матриц)", k: 8.0, z: 3, T: 1.8, c: "#a855f7" }];
  const PKA = [2.05, 6.95, 11.8], EPS = 11100, CODES = ["lin", "rep", "rec", "titr", "ic", "coa"];
  let seed = 1, log = [], st = null, lot = null, anim = null, dirty = true;
  const g8 = gate(6);
  function fresh() { const r = rng(seed); lot = { as: 85.45 + 0.35 * r.g(), fe: Math.max(3, 18 + 7 * r.g()), so4: Math.max(5, 55 + 30 * r.g()), cl: Math.max(0.5, 5 + 3 * r.g()), no3: Math.max(0.5, 3 + 1.5 * r.g()), slope: 0.199 * (1 + 0.02 * r.g()), lot: "P" + (24000 + ((r() * 9000) | 0)) }; st = { lin: null, rep: null, rec: null, titr: null, ic: null, coa: null, view: "" }; log = []; }
  const absorb = (mgL, r) => 0.004 + lot.slope * mgL + (0.002 + 0.005 * lot.slope * mgL) * r.g();
  // H₃PO₄ (+ чөлөөт H₂SO₄)-ийг NaOH-аар титрлэх: цэнэгийн баланс (концентрацын pKa, I ≈ 0.1)
  function phOf(nP, nS, cB, V, V0) {
    const Vt = (V0 + V) / 1000, CP = nP / Vt, CS = nS / Vt, Na = cB * V / 1000 / Vt, K = PKA.map((p) => Math.pow(10, -p)), Kw = 1e-14;
    const f = (lh) => { const h = Math.pow(10, lh), D = h * h * h + K[0] * h * h + K[0] * K[1] * h + K[0] * K[1] * K[2]; const qP = CP * (K[0] * h * h + 2 * K[0] * K[1] * h + 3 * K[0] * K[1] * K[2]) / D; return Na + h - Kw / h - qP - 2 * CS; };
    return -bisect(f, -14, 0);
  }
  function apply(e, quiet) {
    const code = e[0], k = log.length, r = subRng(seed, k), row = (q) => { if (!quiet) X.row(q); };
    if (code === "rep" || code === "rec") { if (!st.lin) { if (!quiet) X.note("Эхлээд шалгалт тохируулгын муруй (шугаман байдал) хийнэ үү."); return false; } }
    log.push(e); st.view = code;
    if (code === "lin") {
      const lv = [0.2, 0.5, 1.0, 2.0, 3.0, 4.0], pts = lv.map((c) => [c, absorb(c, r)]), f = lsq(pts), LOD = 3.3 * f.s / f.b, LOQ = 10 * f.s / f.b;
      st.lin = { pts, f, LOD, LOQ, ok: f.r2 >= 0.999 };
      row(["Шугаман байдал", "Fe 0.2–4.0 мг/л, 6 түвшин, 510 нм, 1 см", `R² = ${nf(f.r2, 5)}`, `A = ${nf(f.a, 4)} + ${nf(f.b, 4)}·c`, `LOD ${nf(LOD, 3)}, LOQ ${nf(LOQ, 3)} мг/л · ${f.r2 >= 0.999 ? "тэнцсэн" : "R² < 0.999"}`]);
    } else if (code === "rep") {
      const f = st.lin.f, xs = []; for (let i = 0; i < 6; i++) { const m = 5 * (0.98 + 0.04 * r()), cL = lot.fe * m / 50, A = absorb(cL, r) + 0.002 * r.g(); xs.push((A - f.a) / f.b * 50 / m); }
      const rsd = sdev(xs) / mean(xs) * 100; st.rep = { xs, m: mean(xs), rsd, ok: rsd <= 2 };
      row(["Давталт (n = 6)", "5 г дээж → 50 мл, 100 %-ийн түвшин", `x̄ = ${nf(mean(xs), 2)} мг/кг`, `RSD = ${nf(rsd, 2)} %`, rsd <= 2 ? "≤ 2 % — тэнцсэн" : "> 2 % — дээж бэлтгэлийг шалга"]);
    } else if (code === "rec") {
      const f = st.lin.f, out = []; for (const lvl of [0.8, 1.0, 1.2]) { const add = SPEC.fe * lvl, rs = []; for (let i = 0; i < 3; i++) { const m = 5, cL = (lot.fe + add * (0.985 + 0.02 * r())) * m / 50, A = absorb(cL, r); const found = (A - f.a) / f.b * 50 / m; rs.push((found - lot.fe) / add * 100); } out.push([lvl * 100, mean(rs)]); }
      const all = mean(out.map((q) => q[1])); st.rec = { out, all, ok: out.every((q) => q[1] >= 95 && q[1] <= 105) };
      row(["Үнэн зөв байдал", "нэмэлт 80/100/120 % × 3", out.map((q) => `${q[0]} %: ${nf(q[1], 1)}`).join(", "), `дундаж ${nf(all, 1)} %`, st.rec.ok ? "95–105 % — тэнцсэн" : "хязгаараас гарсан"]);
    } else if (code === "titr") {
      const ms = num(e[1], 0.5, 2.5, 1.3), dV = num(e[2], 0.05, 0.5, 0.2), cB = 1.0, w = lot.as / 100, nP = ms * w / 97.995, nS = ms * lot.so4 * 1e-6 / 96.06, V0 = 100, Vmax = Math.min(50, (3 * nP + 2 * nS) / cB * 1000 * 0.82), pts = [];
      for (let V = 0; V <= Vmax + 1e-9 && pts.length < 1100; V += dV) pts.push([V, phOf(nP, nS, cB, V, V0) + 0.006 * r.g()]);
      const d1 = []; for (let i = 1; i < pts.length; i++) d1.push([(pts[i][0] + pts[i - 1][0]) / 2, (pts[i][1] - pts[i - 1][1]) / (pts[i][0] - pts[i - 1][0])]);
      const ep = (lo, hi) => { let b = -1, bv = -1; for (let i = 1; i < d1.length - 1; i++) if (d1[i][0] > lo && d1[i][0] < hi && d1[i][1] > bv) { bv = d1[i][1]; b = i; } if (b < 1) return null;
        const s0 = (d1[b][1] - d1[b - 1][1]) / (d1[b][0] - d1[b - 1][0]), s1 = (d1[b + 1][1] - d1[b][1]) / (d1[b + 1][0] - d1[b][0]), xm = (d1[b - 1][0] + d1[b][0]) / 2, xp = (d1[b][0] + d1[b + 1][0]) / 2; return s0 === s1 ? d1[b][0] : xm + (xp - xm) * s0 / (s0 - s1); };
      const Vt1 = (nP + 2 * nS) / cB * 1000, Vt2 = (2 * nP + 2 * nS) / cB * 1000, V1 = ep(Vt1 * 0.6, (Vt1 + Vt2) / 2), V2 = ep((Vt1 + Vt2) / 2, Vt2 * 1.3);
      const as = V1 && V2 ? (V2 - V1) * cB * 97.995 / (ms * 1000) * 100 : NaN, fma = V1 && V2 ? (2 * V1 - V2) * cB / 2 * 98.08 / (ms * 1000) * 100 : NaN; st.titr = { pts, d1, V1, V2, as, fma, ms, dV };
      row(["Потенциометр", `${nf(ms, 3)} г H₃PO₄ → 100 мл, 1 М NaOH, ΔV = ${nf(dV, 2)} мл`, `V₁ = ${nf(V1, 3)}, V₂ = ${nf(V2, 3)} мл`, `H₃PO₄ = ${nf(as, 2)} %`, `чөлөөт эрдсийн хүчил (H₂SO₄) ≈ ${nf(Math.max(0, fma), 3)} %`]);
    } else if (code === "ic") {
      const Ce = num(e[1], 5, 60, 20), fl = num(e[2], 0.5, 2, 1), t0 = 1.2 / fl, H = 0.012 + 0.006 / fl + 0.008 * fl, Nc = 250 / H, amt = [lot.cl, lot.so4, lot.no3, 3e5];
      const pk = IONS.map((io, i) => { const kk = io.k * Math.pow(20 / Ce, io.z), tR = t0 * (1 + kk), a = tR / Math.sqrt(Nc * (i === 3 ? 0.5 : 1)), b = (2 * io.T - 1) * a, area = amt[i] * (i === 3 ? 2e-4 : 0.02) * (1 + 0.02 * r.g());
        return { io, i, tR, a, b, area, h: area / ((a + b) / 2 * Math.sqrt(TAU)), w: 1.1774 * (a + b) }; });
      const tEnd = Math.min(90, Math.max(...pk.map((p) => p.tR + 4 * p.b)) + 1), pts = []; for (let i = 0; i <= 600; i++) { const t = tEnd * i / 600; let y = 0.4 + 0.02 * r.g(); for (const p of pk) { const s2 = t < p.tR ? p.a : p.b; y += p.h * Math.exp(-0.5 * ((t - p.tR) / s2) ** 2); } pts.push([t, y]); }
      const srt = pk.slice().sort((p, q) => p.tR - q.tR), rs = []; for (let i = 1; i < srt.length; i++) rs.push({ a: srt[i - 1], b: srt[i], v: 1.18 * (srt[i].tR - srt[i - 1].tR) / (srt[i - 1].w + srt[i].w) });
      const rmin = rs.reduce((m, q) => (q.v < m.v ? q : m)), rS = Math.min(...rs.filter((q) => q.a.i === 1 || q.b.i === 1).map((q) => q.v)), N = pk.map((p) => 5.54 * (p.tR / p.w) ** 2);
      const so4 = lot.so4 * (1 + 0.02 * r.g()) * (rS < 1.5 ? 1 + 0.3 * (1.5 - rS) : 1); st.ic = { Ce, fl, pk, pts, rs, rmin, rS, N, tEnd, so4, cl: lot.cl * (1 + 0.03 * r.g()), ok: rmin.v >= 2 };
      row(["Ион хроматограф", `KOH ${nf(Ce, 0)} мМ, ${nf(fl, 2)} мл/мин, дараалал: ${srt.map((p) => p.io.n.split(" ")[0]).join(" → ")}`, `Rs мин = ${nf(rmin.v, 2)} (${rmin.a.io.n.split(" ")[0]}/${rmin.b.io.n.split(" ")[0]})`, `N(SO₄) = ${nf(N[1], 0)}`, `хугацаа ${nf(tEnd, 1)} мин · ${st.ic.ok ? "системийн тохирц тэнцсэн" : "Rs < 2.0 — элюентийг өөрчил"}`]);
    } else if (code === "coa") {
      const T = st.titr, ic = st.ic, fe = st.rep ? st.rep.m : null, items = [["H₃PO₄ (потенциометр)", T ? nf(T.as, 2) + " %" : "—", `${SPEC.as[0]}–${SPEC.as[1]} %`, T ? T.as >= SPEC.as[0] && T.as <= SPEC.as[1] : null],
        ["Fe (фенантролин)", fe != null ? nf(fe, 1) + " мг/кг" : "—", `≤ ${SPEC.fe} мг/кг`, fe != null ? fe <= SPEC.fe : null], ["SO₄²⁻ (IC)", ic ? nf(ic.so4, 0) + " мг/кг" : "—", `≤ ${SPEC.so4} мг/кг`, ic ? ic.so4 <= SPEC.so4 && ic.rS >= 1.5 : null], ["Cl⁻ (IC)", ic ? nf(ic.cl, 1) + " мг/кг" : "—", `≤ ${SPEC.cl} мг/кг`, ic ? ic.cl <= SPEC.cl : null]];
      const valid = !!(st.lin?.ok && st.rep?.ok && st.rec?.ok), done = items.every((q) => q[3] != null), pass = done && valid && items.every((q) => q[3]); st.coa = { items, valid, done, pass };
      row(["COA", `Багц ${lot.lot}`, done ? (pass ? "ТЭНЦСЭН" : "ТЭНЦЭЭГҮЙ") : "бүрэн биш", valid ? "арга баталгаажсан" : "арга баталгаажаагүй", items.map((q) => q[0].split(" ")[0] + ": " + q[1]).join("; ")]);
    }
    return true;
  }
  function chart(code) {
    if (code === "lin" && st.lin) { const f = st.lin.f; X.chartCfg({ x: "Fe, мг/л", y: "Шингээлт A (510 нм)", type: "both", series: [{ n: "Стандартууд", c: "#2563eb" }, { n: "Регресс", c: "#dc2626" }] }); X.plotSet(0, st.lin.pts); X.plotSet(1, [[0, f.a], [4.2, f.a + f.b * 4.2]]); }
    if (code === "rep" && st.rep) { X.chartCfg({ x: "Дээж №", y: "Fe, мг/кг", type: "both", series: [{ n: "Давталт", c: "#2563eb" }, { n: "Дундаж", c: "#16a34a" }] }); X.plotSet(0, st.rep.xs.map((v, i) => [i + 1, v])); X.plotSet(1, [[0.5, st.rep.m], [6.5, st.rep.m]]); }
    if (code === "rec" && st.rec) { X.chartCfg({ x: "Нэмэлтийн түвшин", y: "Буцаан олдоц, %" }); X.bars(st.rec.out.map((q) => [q[0] + " %", q[1], q[1] >= 95 && q[1] <= 105 ? "#16a34a" : "#dc2626"])); }
    if (code === "titr" && st.titr) { const T = st.titr, mx = Math.max(...T.d1.map((q) => q[1])) || 1; X.chartCfg({ x: "V(NaOH), мл", y: "pH", type: "line", series: [{ n: "pH", c: "#2563eb" }, { n: "ΔpH/ΔV (масштабласан)", c: "#f59e0b" }] }); X.plotSet(0, T.pts); X.plotSet(1, T.d1.map((q) => [q[0], q[1] / mx * 12])); }
    if (code === "ic" && st.ic) { X.chartCfg({ x: "t, мин", y: "Цахилгаан дамжуулал, мкСм", type: "line", series: [{ n: `KOH ${nf(st.ic.Ce, 0)} мМ`, c: "#2563eb" }] }); X.plotSet(0, st.ic.pts.map((q) => [q[0], Math.min(q[1], 40)])); }
  }
  function conclude(code) {
    if (code === "lin" && st.lin) { const l = st.lin; X.result(`<b>Шугаман байдал: R² = ${nf(l.f.r2, 5)}, налуу ${nf(l.f.b, 4)} л/мг</b> (ε ≈ ${nf(l.f.b * 55845, 0)} л/(моль·см), лит. 11 100). s<sub>y/x</sub> = ${nf(l.f.s, 4)} → <b>LOD = 3.3σ/S = ${nf(l.LOD, 3)} мг/л, LOQ = 10σ/S = ${nf(l.LOQ, 3)} мг/л</b>. ${l.ok ? "Хүлээн авах шалгуур (R² ≥ 0.999) хангагдсан." : "R² < 0.999 — стандартуудыг дахин бэлтгэ."}`); X.step(0); }
    if (code === "rep" && st.rep) { X.result(`<b>Давталт: x̄ = ${nf(st.rep.m, 2)} мг/кг, RSD = ${nf(st.rep.rsd, 2)} %</b> (n = 6, ICH Q2: нэг шинжээч, нэг өдөр, бүрэн дээж бэлтгэл). ${st.rep.ok ? "≤ 2 % — тэнцсэн." : "Хэт их — дээж задлах, гидроксиламинаар Fe³⁺→Fe²⁺ ангижруулах хугацааг шалга."}`); X.step(1); }
    if (code === "rec" && st.rec) { X.result(`<b>Үнэн зөв байдал (буцаан олдоц): ${st.rec.out.map((q) => `${q[0]} % — ${nf(q[1], 1)} %`).join(", ")}</b>. ${st.rec.ok ? "95–105 % хязгаарт — матрицын нөлөөгүй." : "Хязгаараас гарсан — матрицтай тохируулга (стандарт нэмэх арга) хэрэглэ."}`); X.step(1); }
    if (code === "titr" && st.titr) { const T = st.titr; X.result(`<b>H₃PO₄ = ${nf(T.as, 2)} %</b> (V₂ − V₁ = ${nf(T.V2 - T.V1, 3)} мл, 1-р ба 2-р протон). Эквивалентын цэгийг <b>1-р уламжлалын оргил</b> ба <b>2-р уламжлалын тэгээр огтлолцох цэгийн</b> шугаман интерполяцаар олсон. V₁ нь чөлөөт хүчтэй хүчлийг (H₂SO₄) мөн агуулдаг тул 2V₁ − V₂-оор эрдсийн хүчлийг үнэлнэ. ΔV-г багасгавал (≤ 0.1 мл) EP-ийн нарийвчлал сайжирна.`); X.step(2); }
    if (code === "ic" && st.ic) { const c = st.ic; X.result(`<b>Rs: ${c.rs.map((q) => `${q.a.io.n.split(" ")[0]}/${q.b.io.n.split(" ")[0]} ${nf(q.v, 2)}`).join(", ")}</b>; N(SO₄²⁻) = ${nf(c.N[1], 0)}, ажлын хугацаа ${nf(c.tEnd, 1)} мин. Ион солилцооны хадгалалт lg k = lg k₀ − (z<sub>A</sub>/z<sub>E</sub>)·lg[OH⁻]: олон цэнэгтэй PO₄³⁻ элюентэд хамгийн мэдрэг. ${c.ok ? `Системийн тохирц (Rs ≥ 2.0) хангагдсан, SO₄²⁻ = ${nf(c.so4, 0)} мг/кг.` : `Rs < 2.0 (${c.rmin.a.io.n.split(" ")[0]}/${c.rmin.b.io.n.split(" ")[0]}) — KOH-ийн концентрацыг өөрчилж салга; хоёр валенттай ионы хадгалалт хоёр дахин хурдан өөрчлөгдөх тул дараалал солигдож болно.`}`); X.step(3); }
    if (code === "coa" && st.coa) { const c = st.coa; X.result(`<b>Шинжилгээний гэрчилгээ (COA), багц ${lot.lot}: ${c.done ? (c.pass ? "ТЭНЦСЭН — гаргахыг зөвшөөрнө" : "ТЭНЦЭЭГҮЙ — хорио, OOS мөрдөн шалгалт") : "бүх шинжилгээ хийгдээгүй"}</b>. ${c.items.map((q) => `${q[0]}: ${q[1]} (${q[2]})`).join("; ")}. ${c.valid ? "" : "Fe-ийн арга бүрэн баталгаажаагүй (шугаман байдал, давталт, буцаан олдоц) — үр дүнг гэрчилгээнд ашиглах эрхгүй."}`); X.step(4); }
  }
  /* ---- 3D: UV-Vis спектрофотометр, автотитратор, ион хроматограф, LIMS дэлгэц, дээжийн тавиур ---- */
  const uv = X.device({ w: 2.0, h: 0.9, d: 1.4, color: "#e2e8f0", screen: { w: 0.9, h: 0.4, x: -0.4, y: 0.6, px: 320, bg: "#0b1220", fg: "#a7f3d0" }, label: "UV-Vis" }); X.add(uv.g, -5.6, 0, -0.9);
  const lid = X.add(X.box(0.6, 0.06, 0.6, "#94a3b8", { m: 0.3 }), -5.0, 0.9, -1.1); X.tag(uv.g, "UV-Vis спектрофотометр (510 нм, 1 см кювет) — товшиж шалгалт тохируулга хийнэ", () => I.onAction("lin"));
  const rk = X.rack(6, { gap: 0.32 }); X.add(rk.g, -5.6, 0, 0.9); const tubes = rk.slots.map((s, i) => { const v = X.vessel("tube", { r: 0.09, h: 0.8, color: "#fb7185", level: 0.7, op: 0.25 + 0.12 * i }); v.g.position.set(...s); rk.g.add(v.g); return v; });
  const tit = X.device({ w: 1.3, h: 1.0, d: 1.1, color: "#f1f5f9", screen: { w: 0.95, h: 0.45, y: 0.7, px: 320, bg: "#06281c", fg: "#7dffb2" }, label: "Титратор" }); X.add(tit.g, -2.6, 0, -1.2);
  const sd = X.stand(4.2); X.add(sd.g, -1.1, 0, -0.6); const bur = X.vessel("burette", { r: 0.08, h: 3.0, color: "#e0f2fe", level: 0.9, marks: 50 }); bur.g.position.y = -2.2; sd.clamp(3.7, 1.0).add(bur.g);
  const tb = X.vessel("beaker", { r: 0.32, h: 0.6, color: "#f8fafc", level: 0.6 }); X.add(tb.g, -1.15, 0.15, -1.15); X.add(X.cyl(0.4, 0.42, 0.15, "#334155"), -1.15, 0, -1.15);
  X.tag(tit.g, "Автотитратор (комбинацлагдсан шилэн электрод, 1 М NaOH) — товшиж титрлэнэ", () => I.onAction("titr"));
  const ic = new T.Group(); [["#1f2937", 0.55, "Насос"], ["#334155", 0.55, "KOH генератор"], ["#475569", 0.7, "Багана 30 °C"], ["#1e293b", 0.55, "Дамжуулал илрүүлэгч"]].forEach(([c, h], i, a) => { const m = X.rbox(1.3, h, 1.1, 0.04, c, { m: 0.3 }); m.position.y = a.slice(0, i).reduce((s, q) => s + q[1] + 0.02, 0); ic.add(m); });
  const leds = new T.InstancedMesh(new T.SphereGeometry(0.035, 8, 6), new T.MeshBasicMaterial({ color: X.col("#22c55e") }), 4); for (let i = 0; i < 4; i++) { _m4.makeTranslation(0.5, 0.25 + i * 0.58, 0.56); leds.setMatrixAt(i, _m4); } ic.add(leds);
  for (const x of [-0.35, 0.35]) { const b = X.bottle({ color: "#e0f2fe", h: 0.8, r: 0.18 }); b.position.set(x, 2.4, 0); ic.add(b); } X.add(ic, 1.4, 0, -1.4);
  X.tag(ic, "Ион хроматограф (KOH элюент генератор, анион солилцооны багана, супрессортой дамжуулал илрүүлэгч) — товшиж шахна", () => I.onAction("ic"));
  const mon = X.monitor({ w: 3.4, h: 2.1 }); X.add(mon.g, 4.6, 0, -1.4); X.tag(mon.g, "LIMS — хроматограм ба COA", () => I.onAction("coa"));
  const bd = stand(X, 3.0, 1.9, 2.4); X.add(bd.g, -3.6, 0, -3.0);
  function screens() {
    const c = mon.ctx, W = mon.W, H = mon.H, ic2 = st.ic, co = st.coa;
    c.fillStyle = "#0f172a"; c.fillRect(0, 0, W, H);
    if (st.view === "coa" && co) { txt(c, `ШИНЖИЛГЭЭНИЙ ГЭРЧИЛГЭЭ — H₃PO₄ 85 %, багц ${lot.lot}`, 24, 34, { px: 26, max: W - 48 }); co.items.forEach((q, i) => { const y = 100 + i * 66; txt(c, q[0], 24, y, { px: 22, max: W * 0.42, c: "#cbd5e1" }); txt(c, q[1], W * 0.5, y, { px: 24, max: W * 0.22 }); txt(c, q[2], W * 0.74, y, { px: 20, max: W * 0.24, c: q[3] == null ? "#94a3b8" : q[3] ? "#86efac" : "#fca5a5" }); });
      txt(c, co.done ? (co.pass ? "ДҮГНЭЛТ: ТЭНЦСЭН" : "ДҮГНЭЛТ: ТЭНЦЭЭГҮЙ") : "ДҮГНЭЛТ: БҮРЭН БИШ", 24, H - 40, { px: 30, c: co.pass ? "#86efac" : "#fca5a5", max: W - 48 }); }
    else if (ic2) { txt(c, `Хроматограм — KOH ${nf(ic2.Ce, 0)} мМ, ${nf(ic2.fl, 2)} мл/мин`, 24, 34, { px: 24, max: W - 48 }); cplot(c, 10, 60, W - 20, H - 70, [{ pts: ic2.pts.map((q) => [q[0], Math.min(q[1], 30)]), c: "#38bdf8" }], { xr: [0, ic2.tEnd], yr: [0, 30], xl: "t, мин", yl: "мкСм" });
      ic2.pk.forEach((p) => txt(c, p.io.n.split(" ")[0], 56 + p.tR / ic2.tEnd * (W - 76), 96 + (p.i % 2) * 28, { px: 20, a: "center", c: p.io.c })); }
    else { txt(c, "LIMS — шинжилгээ хүлээгдэж байна", 24, 40, { px: 26 }); txt(c, `Багц ${lot.lot}: H₃PO₄ 85 %`, 24, 90, { px: 22, c: "#94a3b8" }); }
    mon.refresh();
    const T = st.titr; tit.scr.set(T ? [`EP1 ${nf(T.V1, 2)} мл`, `EP2 ${nf(T.V2, 2)} мл`] : ["pH 1.65", "бэлэн"]); uv.scr.set(st.lin ? [`R² ${nf(st.lin.f.r2, 4)}`] : ["510 nm"]);
    hmi(bd.scr, "Аргын баталгаажуулалт — ICH Q2(R2)", [["Шугаман байдал R²", st.lin ? nf(st.lin.f.r2, 5) : "—", st.lin ? (st.lin.ok ? "#86efac" : "#fca5a5") : null], ["LOD / LOQ, мг/л", st.lin ? `${nf(st.lin.LOD, 3)} / ${nf(st.lin.LOQ, 3)}` : "—"], ["Давталт RSD", st.rep ? `${nf(st.rep.rsd, 2)} %` : "—", st.rep ? (st.rep.ok ? "#86efac" : "#fca5a5") : null], ["Буцаан олдоц", st.rec ? `${nf(st.rec.all, 1)} %` : "—", st.rec ? (st.rec.ok ? "#86efac" : "#fca5a5") : null], ["H₃PO₄ (титр)", T ? `${nf(T.as, 2)} %` : "—"], ["IC Rs мин", ic2 ? nf(ic2.rmin.v, 2) : "—", ic2 ? (ic2.ok ? "#86efac" : "#fca5a5") : null]]);
  }
  const I = {
    title: "Бүтээгдэхүүний чанарын хяналт: ICH Q2 аргын баталгаажуулалт, потенциометрийн титрлэлт, ион хроматограф ба COA",
    goal: "Фосфорын хүчил (85 %)-ийн багцад: Fe-ийн фенантролины спектрофотометрийн аргыг <b>ICH Q2(R2)</b>-оор баталгаажуулах — <b>шугаман байдал, LOD/LOQ, давталт, буцаан олдоц</b>; H₃PO₄-ийн агууламжийг <b>потенциометрийн титрлэлтийн 2 эквивалент цэгээр</b> (1 ба 2-р уламжлал) тодорхойлох; <b>ион хроматографаар</b> SO₄²⁻, Cl⁻-ийг тодорхойлж <b>N, Rs</b>-ээр системийн тохирцыг шалгах; үр дүнгээр <b>шинжилгээний гэрчилгээ (COA)</b> гаргах.",
    kit: ["UV-Vis спектрофотометр, 1 см кювет", "1,10-фенантролин, гидроксиламин гидрохлорид, ацетатын буфер, Fe стандарт 1000 мг/л", "Автотитратор, шилэн комбинацлагдсан электрод, 1 М NaOH (стандартчилсан)", "Ион хроматограф: KOH элюент генератор, анион багана, супрессор, дамжуулал илрүүлэгч", "Анионы олон элементийн стандарт", "LIMS"],
    theory: "<p><b>ICH Q2(R2):</b> шугаман байдал — ≥ 5 түвшин, R², үлдэгдэл; LOD = 3.3σ/S, LOQ = 10σ/S (σ — s<sub>y/x</sub>, S — налуу); давталт — n = 6, RSD; үнэн зөв байдал — 3 түвшин × 3, буцаан олдоц R = (x<sub>нэмэлттэй</sub> − x)/x<sub>нэмсэн</sub>·100. Шалгуурууд — сургалтын.</p>" +
      "<p><b>Фенантролин:</b> Fe²⁺ + 3 phen → [Fe(phen)₃]²⁺, λ<sub>max</sub> = 510 нм, ε ≈ 11 100 л/(моль·см), A = ε·b·c.</p>" +
      "<p><b>Потенциометр:</b> H₃PO₄ (pK<sub>a</sub> 2.1; 7.0; 11.8 — I ≈ 0.1) NaOH-аар 2 үсрэлттэй; EP — dpH/dV-ийн оргил, d²pH/dV² = 0 цэг (шугаман интерполяц). w(H₃PO₄) = (V₂ − V₁)·c·M/m; чөлөөт хүчтэй хүчил ∝ 2V₁ − V₂.</p>" +
      "<p><b>Ион хроматограф:</b> lg k = lg k₀ − (z<sub>A</sub>/z<sub>E</sub>)·lg C<sub>KOH</sub>; N = 5.54(t<sub>R</sub>/w<sub>½</sub>)², Rs = 1.18(t₂ − t₁)/(w<sub>½,1</sub> + w<sub>½,2</sub>), тэгш бус байдал T (5 % өндөрт); системийн тохирц Rs ≥ 2.0. ван Деемтер: H = A + B/u + C·u.</p>",
    safety: "85 % H₃PO₄ — арьс, нүдийг түлнэ, шингэлэхдээ дулаан ялгаруулна: нүдний шил, нитрил бээлий, хүчлийг ус руу. 1 М NaOH — шүлтлэг түлэгдэл. Ион хроматографын KOH генератор ба супрессор H₂ ялгаруулна — хийн гаргалгааг агааржуулалтад. Фенантролин хортой (H301) — жигнэхдээ тоосноос сэргийл, хаягдлыг хүнд металлын хаягдалд.",
    steps: ["Fe-ийн аргын шугаман байдал ба LOD/LOQ-ийг тогтооно", "Давталт ба буцаан олдцоор аргыг баталгаажуулна", "H₃PO₄-ийг потенциометрийн титрлэлтээр (2 EP) тодорхойлно", "Ион хроматографаар SO₄²⁻, Cl⁻ тодорхойлж Rs, N-ийг шалгана", "Шинжилгээний гэрчилгээ (COA) гаргана"],
    params: [
      { k: "ms", n: "Титрлэх дээжийн жин", u: "г", min: 0.5, max: 2.5, step: 0.05, v: 1.3 },
      { k: "dV", n: "Титрлэлтийн алхам ΔV", u: "мл", min: 0.05, max: 0.5, step: 0.05, v: 0.2 },
      { k: "Ce", n: "IC: KOH элюент", u: "мМ", min: 10, max: 40, step: 1, v: 30 },
      { k: "fl", n: "IC: урсгал", u: "мл/мин", min: 0.6, max: 1.6, step: 0.05, v: 1.0 },
    ],
    actions: [{ k: "lin", n: "Шугаман байдал, LOD/LOQ", pri: true, icon: "board" }, { k: "rep", n: "Давталт (n = 6)", icon: "flask" }, { k: "rec", n: "Буцаан олдоц", icon: "check" }, { k: "titr", n: "Потенциометр титрлэлт", icon: "drop" }, { k: "ic", n: "Ион хроматограф", icon: "eye" }, { k: "coa", n: "COA гаргах", icon: "dl" }, { k: "seed", n: "Шинэ багц", icon: "shuffle" }],
    chart: { x: "Fe, мг/л", y: "Шингээлт A (510 нм)", type: "both", series: [{ n: "Стандартууд", c: "#2563eb" }, { n: "Регресс", c: "#dc2626" }] },
    cols: ["Шинжилгээ", "Нөхцөл", "Үр дүн 1", "Үр дүн 2", "Дүгнэлт"],
    view: { pos: [-0.4, 6.2, 11.4], target: [-0.6, 1.2, -0.8] },
    reset() { seed = newSeed(); fresh(); anim = null; X.plotClear(); X.result(null); dirty = true; },
    onParam() { dirty = true; },
    onAction(k) {
      if (k === "seed") { seed = newSeed(); fresh(); X.plotClear(); X.result(null); dirty = true; return; }
      if (!CODES.includes(k)) return; const e = k === "titr" ? [k, +P.ms, +P.dV] : k === "ic" ? [k, +P.Ce, +P.fl] : [k];
      if (!apply(e, false)) return; anim = { k, t: 0, dur: 1.8 }; chart(k); conclude(k); dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (anim) { anim.t += dt; const u = clamp(anim.t / anim.dur, 0, 1); if (anim.k === "titr") bur.setLevel(0.9 - 0.6 * u); if (anim.k === "lin") lid.position.y = 0.9 + 0.25 * Math.sin(u * Math.PI); if (u >= 1) { anim = null; bur.setLevel(0.9); } }
      if (dirty && g8(dt)) { dirty = false; screens(); }
    },
    read() { const r = [["Багц", lot.lot]]; if (st.lin) r.push(["Налуу S", nf(st.lin.f.b, 4), "л/мг"], ["LOQ", nf(st.lin.LOQ, 3), "мг/л"]); if (st.titr) r.push(["H₃PO₄", nf(st.titr.as, 2), "%"]); if (st.ic) r.push(["Rs мин", nf(st.ic.rmin.v, 2)]); return r; },
    busy: () => !!anim,
    snap: () => ({ seed, log: log.map((e) => e.slice()) }),
    load(s) {
      if (!s) return; const ns = (+s.seed >>> 0) || seed, L2 = Array.isArray(s.log) ? s.log.slice(0, 80).filter((e) => Array.isArray(e) && CODES.includes(e[0])) : [];
      const same = ns === seed && log.length <= L2.length && log.every((e, i) => JSON.stringify(e) === JSON.stringify(L2[i]));
      if (!same) { seed = ns; fresh(); }
      for (let i = log.length; i < L2.length; i++) apply(L2[i].slice(0, 3), true);
      anim = null; dirty = true;
    },
    dispose() { leds.geometry.dispose(); leds.material.dispose(); },
  };
  return I;
};

/* ======================= plant — хүхрийн хүчлийн контакт арга (DCDA) ======================= */
M.plant = (X) => {
  const P = X.p;
  const PA = 1.2, CODES = ["run", "opt", "bal", "abs"], DA = [1.6, 2.5, 3.5, 8.0];
  const CAT = { k: { n: "K-промотортой V₂O₅ (стандарт)", Tig: 400, f: 1 }, cs: { n: "Cs-промотортой V₂O₅ (бага асах T)", Tig: 370, f: 1.6 } };
  const Kp = (TC) => Math.pow(10, 4956 / (TC + 273.15) - 4.678);                 // атм^-½
  const Xeq = (TC, a, b) => { const K = Kp(TC); return bisect((x) => x / (1 - x) * Math.sqrt((100 - 0.5 * a * x) / (PA * Math.max(1e-6, b - 0.5 * a * x))) - K, 1e-6, 0.999999, 40); };
  function bed(Tin, Xin, a, b, lam, Da, cat, act) {     // адиабат давхарга: dX = (X_e − X)(1 − e^(−Da·k/n)), T = T_in + λ(X − X_in)
    let Xc = Xin, T = Tin; const n = 40, path = [[Tin, Xin * 100]];
    for (let i = 0; i < n; i++) { const Xe = Xeq(T, a, b), k = Math.exp(-11066 * (1 / (T + 273.15) - 1 / 723)) * cat.f / (1 + Math.exp(-(T - cat.Tig) / 8)); Xc += (Xe - Xc) * (1 - Math.exp(-Da * act * k / n)); T = Tin + lam * (Xc - Xin); path.push([T, Xc * 100]); }
    return { Tin, Tout: T, Xin, Xout: Xc, Xe: Xeq(T, a, b), path };
  }
  function plant(c) {
    const a = c.a, b = 20.9 - a, lam = 27.5 * a, cat = CAT[c.cat] || CAT.k, act = c.act / 100, Tb = 120 + 92 * a, beds = [];
    let x = 0; for (let i = 0; i < 3; i++) { const B = bed(c.T[i], x, a, b, lam, DA[i], cat, act); beds.push(B); x = B.Xout; }
    let Xt, a2 = a, b2 = b, X4;
    if (c.dcda) { a2 = 100 * a * (1 - x) / (100 - 1.5 * a * x); b2 = 100 * (b - 0.5 * a * x) / (100 - 1.5 * a * x); const B = bed(c.T[3], 0, a2, b2, 27.5 * a2, DA[3], cat, act); beds.push(B); X4 = B.Xout; Xt = 1 - (1 - x) * (1 - X4); }
    else { const B = bed(c.T[3], x, a, b, lam, DA[3], cat, act); beds.push(B); Xt = B.Xout; }
    const eta = clamp(0.99995 - 0.0015 * (c.acid - 98.3) ** 2, 0.95, 0.99995), molS = c.Sf * 1000 / 24 / 32.06, gas = molS * 100 / a * 22.414, acid = molS * Xt * 98.08 * 24 / 1000;
    const ppm = a * (1 - Xt) / (100 - 1.5 * a * Xt) * 1e6, kgt = (1 - Xt) * 64.06 / (Xt * 98.08) * 1000, mist = (1 - eta) * a * Xt / 100 * 80.06 / 0.022414 * 1000, so3 = acid * 80.06 / 98.08, ole = so3 * c.ole / 100 / 0.853;
    return { a, b, a2, b2, lam, Tb, beds, X3: x, X4, Xt, eta, gas, acid, ppm, kgt, mist, ole, ign: beds.some((B) => B.Xout - B.Xin < 0.02 && B.Xe - B.Xin > 0.05), steam: acid * 1.2 };
  }
  const cond = () => ({ Sf: +P.Sf, a: +P.a, T: [+P.T1, +P.T2, +P.T3, +P.T4], cat: P.cat, act: +P.act, dcda: !!P.dcda, acid: +P.acid, ole: +P.ole });
  function clean(c0) { const c = c0 && typeof c0 === "object" ? c0 : {}, T = Array.isArray(c.T) ? c.T : []; return { Sf: num(c.Sf, 50, 2000, 600), a: num(c.a, 6, 13, 10.5), T: [0, 1, 2, 3].map((i) => num(T[i], 350, 520, 420)), cat: oneOf(c.cat, ["k", "cs"], "k"), act: num(c.act, 30, 100, 100), dcda: !!c.dcda, acid: num(c.acid, 94, 100, 98.3), ole: num(c.ole, 0, 50, 15) }; }
  let log = [], st = null, anim = 0, dirty = true;
  const g8 = gate(6);
  function fresh() { st = { R: null, opt: null, abs: null, bal: null }; log = []; }
  function apply(e, quiet) {
    const code = e[0], c = clean(e[1]), row = (q) => { if (!quiet) X.row(q); };
    log.push([code, c]);
    if (code === "run") {
      const R = plant(c); st.R = Object.assign(R, { c });
      R.beds.forEach((B, i) => row([`${i + 1}-р давхарга${i === 3 && c.dcda ? " (IPA-ийн дараа)" : ""}`, `T_ор ${nf(B.Tin, 0)} → T_гар ${nf(B.Tout, 0)} °C`, `X ${nf(B.Xin * 100, 1)} → ${nf(B.Xout * 100, 2)} %`, `X_e(T_гар) ${nf(B.Xe * 100, 2)} %`, B.Xout - B.Xin < 0.02 && B.Xe - B.Xin > 0.05 ? "асаагүй (T_ор < асах T)!" : `тэнцвэрт ойртолт ${nf((B.Xout - B.Xin) / Math.max(1e-6, B.Xe - B.Xin) * 100, 0)} %`]));
      row(["Нийт", c.dcda ? "давхар контакт / давхар шингээлт" : "нэг шингээлт", `X = ${nf(R.Xt * 100, 3)} %`, `SO₂ ${nf(R.ppm, 0)} ppm, ${nf(R.kgt, 2)} кг/т`, `${nf(R.acid, 0)} т/хоног H₂SO₄ (100 %)`]);
    } else if (code === "opt") {
      const best = c.T.slice(); let bx = plant(Object.assign({}, c, { T: best })).Xt;
      for (let pass = 0; pass < 2; pass++) for (let i = 0; i < 4; i++) { for (let tq = 370; tq <= 480; tq += 5) { const tt = best.slice(); tt[i] = tq; const x = plant(Object.assign({}, c, { T: tt })).Xt; if (x > bx + 1e-7) { bx = x; best[i] = tq; } } }
      st.opt = { T: best, Xt: bx }; row(["Оновчлол", "T_ор (координатын хайлт, 5 К)", best.map((t) => nf(t, 0)).join(" / ") + " °C", `X = ${nf(bx * 100, 3)} %`, "асах T-ээс дээш, тэнцвэрийн муруйн ойролцоо"]);
    } else if (code === "bal") {
      const R = plant(c); st.bal = R; const molS = c.Sf * 1000 / 24 / 32.06;
      row(["Хүхэр", `${nf(c.Sf, 0)} т/хоног`, `${nf(molS, 0)} кмоль/ц`, "", "хайлсан (140 °C), шүүсэн"]);
      row(["Шатаагчийн хий", `SO₂ ${nf(c.a, 1)} %, O₂ ${nf(20.9 - c.a, 1)} %`, `${nf(R.gas / 1000, 1)} мян. Нм³/ц`, `T_ад ≈ ${nf(R.Tb, 0)} °C`, "хаягдал дулааны зуух → 420 °C"]);
      row(["Бүтээгдэхүүн", `H₂SO₄ 98.5 %: ${nf((R.acid - R.ole * 1.045) / 0.985, 0)} т/хоног`, `олеум 20 %: ${nf(R.ole, 0)} т/хоног`, `уур ≈ ${nf(R.steam, 0)} т/хоног`, `нийт ${nf(R.acid, 0)} т/хоног (100 %)`]);
      row(["Утааны хий", `SO₂ ${nf(R.ppm, 0)} ppm`, `${nf(R.kgt, 2)} кг SO₂/т`, `манан ${nf(R.mist, 0)} мг/Нм³`, R.kgt <= 2 ? "BAT түвшинд" : "BAT-аас их"]);
    } else if (code === "abs") {
      const pts = []; for (let w = 96; w <= 99.6; w += 0.1) pts.push([w, clamp(0.99995 - 0.0015 * (w - 98.3) ** 2, 0.95, 0.99995) * 100]); st.abs = pts;
      const R = plant(c); row(["Шингээгч", `хүчлийн концентрац ${nf(c.acid, 1)} %`, `η = ${nf(R.eta * 100, 3)} %`, `манан ${nf(R.mist, 0)} мг/Нм³`, "98.3 % — азеотроп: H₂O ба SO₃-ийн уурын даралт хамгийн бага"]);
    }
    return true;
  }
  function chart(code) {
    if ((code === "run" || code === "opt") && st.R) {
      const R = st.R, eq1 = [], eq2 = []; for (let T = 380; T <= 660; T += 5) { eq1.push([T, Xeq(T, R.a, R.b) * 100]); if (R.c.dcda) eq2.push([T, Xeq(T, R.a2, R.b2) * 100]); }
      const op = []; R.beds.forEach((B, i) => { if (i === 3 && R.c.dcda) return; if (op.length) op.push([B.Tin, B.Xin * 100]); for (const p of B.path) op.push(p); });
      X.chartCfg({ x: "T, °C", y: "SO₂ → SO₃ хувирал X, %", type: "line", series: [{ n: "Тэнцвэр X_e(T)", c: "#dc2626" }, { n: "Адиабат шугам + хөргөлт", c: "#2563eb" }, { n: "IPA-ийн дараах тэнцвэр", c: "#f59e0b" }, { n: "4-р давхарга (IPA-ийн дараа)", c: "#16a34a" }] });
      X.plotSet(0, eq1); X.plotSet(1, op); X.plotSet(2, eq2); X.plotSet(3, R.c.dcda ? R.beds[3].path : []);
    }
    if (code === "abs" && st.abs) { X.chartCfg({ x: "Шингээгч хүчлийн концентрац, %", y: "SO₃ шингээлтийн η, %", type: "line", series: [{ n: "η(w)", c: "#2563eb" }] }); X.plotSet(0, st.abs); }
    if (code === "bal" && st.bal) { const R = st.bal; X.chartCfg({ x: "Урсгал", y: "т/хоног" }); X.bars([["Хүхэр", +P.Sf, "#facc15"], ["H₂SO₄ (100 %)", R.acid, "#2563eb"], ["Олеум 20 %", R.ole, "#a855f7"], ["Уур", R.steam, "#94a3b8"], ["SO₂ ялгарал ×100", R.kgt * R.acid / 1000 * 100, "#dc2626"]]); }
  }
  function conclude(code) {
    if (code === "run" && st.R) { const R = st.R; X.result(`<b>Нийт хувирал X = ${nf(R.Xt * 100, 3)} %</b> (${R.c.dcda ? `3 давхаргын дараа ${nf(R.X3 * 100, 2)} %, IPA-ийн дараа 4-р давхарга ${nf(R.X4 * 100, 2)} %` : "нэг шингээлт"}); SO₂ ялгарал ${nf(R.ppm, 0)} ppm = <b>${nf(R.kgt, 2)} кг/т H₂SO₄</b>. ${R.ign ? "Аль нэг давхарга асаагүй — T<sub>ор</sub>-ыг катализаторын асах температураас (≈ " + (CAT[R.c.cat] || CAT.k).Tig + " °C) дээш тавь. " : ""}Адиабат шугамын налуу 1/λ (λ = ${nf(R.lam, 0)} К); тэнцвэрийн муруйд ойртох тусам хурд унана — завсрын хөргөлт X<sub>e</sub>-г дахин өсгөнө. ${R.c.dcda ? "Завсрын шингээлт SO₃-ийг зайлуулж тэнцвэрийг баруун тийш шилжүүлнэ (Ле Шательє)." : "Нэг шингээлттэй схем ≈ 98 %-иас хэтрэхгүй — DCDA-г асаа."}`); X.step(1); X.step(2); }
    if (code === "opt" && st.opt) { const o = st.opt; X.result(`<b>Оновчтой T<sub>ор</sub>: ${o.T.map((t, i) => `${i + 1}-р ${nf(t, 0)}`).join(", ")} °C → X = ${nf(o.Xt * 100, 3)} %</b>. 1-р давхаргад асах температураас бага зэрэг дээш (хурд), сүүлийн давхаргуудад аль болох бага T (тэнцвэр) — экзотерм буцах урвалын оновчтой температурын дараалал. «Ажиллуулах»-аар шалгана уу.`); for (let i = 0; i < 4; i++) X.setParam("T" + (i + 1), o.T[i]); X.step(3); }
    if (code === "bal" && st.bal) { const R = st.bal; X.result(`<b>Материалын баланс:</b> 1 т S → ${nf(98.08 / 32.06 * R.Xt, 3)} т H₂SO₄ (100 %); хий ${nf(R.gas / 1000, 1)} мян. Нм³/ц, H₂SO₄ ${nf(R.acid, 0)} т/хоног, үүнээс ${nf(+P.ole, 0)} % SO₃ олеумын цамхагт → 20 %-ийн олеум ${nf(R.ole, 0)} т/хоног. Хаягдал дулаанаар ≈ ${nf(R.steam, 0)} т/хоног даралтат уур (≈ 1.2 т/т).`); X.step(4); }
    if (code === "abs") { X.result(`<b>SO₃-ийг 98.3 %-ийн хүчлээр шингээнэ:</b> бага концентрацад усны уур SO₃-тай хийн фазад нийлж H₂SO₄-ийн манан үүсгэнэ, их концентрацад (олеум тал) SO₃-ийн уурын даралт өснө. Одоогийн ${nf(+P.acid, 1)} %-д η = ${nf(clamp(0.99995 - 0.0015 * (+P.acid - 98.3) ** 2, 0.95, 0.99995) * 100, 3)} %. Концентрацыг ус нэмж, хүчлийг 70–80 °C-д хөргөж барина.`); X.step(5); }
  }
  /* ---- 3D: хүхрийн нүх, шатаагч (дөл), хаягдал дулааны зуух, 4 давхаргат конвертор, дулаан солилцуурууд, IPA/FAT/олеумын цамхаг, яндан, сав ---- */
  const heat = (t) => { const s = ["#1e3a8a", "#0ea5e9", "#22c55e", "#facc15", "#ef4444"], u = clamp(t, 0, 1) * 4, i = Math.min(3, Math.floor(u)); return [s[i], s[i + 1], u - i]; };
  X.add(X.box(1.0, 0.5, 1.4, "#57534e"), -7.45, 0, 1.9); const sp = X.add(X.box(0.84, 0.04, 1.2, own(X, "#facc15", { e: "#a16207", ei: 0.3 })), -7.45, 0.5, 1.9);
  for (const x of [-6.3, -4.9]) { X.add(X.box(0.3, 0.3, 0.9, "#44403c"), x, 0, 1.6); X.add(X.box(0.3, 0.36, 0.8, "#44403c"), x, 0, -0.2); } X.tag(sp, "Хайлсан хүхрийн нүх (140 °C)", null);
  const bur = new T.Mesh(new T.CylinderGeometry(0.55, 0.55, 2.4, 24), own(X, "#9a3412", { r: 0.8 })); bur.rotation.z = Math.PI / 2; X.add(bur, -5.6, 0.8, 1.6);
  const fm = flameMat(X), fl = new T.Mesh(new T.PlaneGeometry(1.9, 0.75), fm); X.add(fl, -5.6, 0.8, 2.17); X.tag(bur, "Хүхэр шатаагч (S + O₂ → SO₂, ≈ 1100 °C)", null);
  const whb = new T.Mesh(new T.CylinderGeometry(0.5, 0.5, 2.2, 24), own(X, "#64748b", { m: 0.5, r: 0.4 })); whb.rotation.z = Math.PI / 2; X.add(whb, -5.6, 0.8, -0.2); X.tag(whb, "Хаягдал дулааны зуух (уур)", null);
  const CVX = -2.6, CVZ = -1.4, conv = X.add(tank(X, 0.95, 4.3, "#94a3b8", { op: 0.3, side: 1 }), CVX, 0.2, CVZ); conv.renderOrder = 3;
  const bedM = [0, 1, 2, 3].map(() => own(X, "#64748b", { r: 0.7 })), beds3 = bedM.map((m, i) => X.add(new T.Mesh(cylG(0.88, 0.32, 0, 0, 0, 28), m), CVX, 3.55 - i * 0.92, CVZ));
  beds3.forEach((m, i) => X.tag(m, `${i + 1}-р катализаторын давхарга (V₂O₅)`, () => I.onAction("run")));
  for (const [dx, dz] of [[-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]]) X.add(X.cyl(0.05, 0.05, 0.4, "#475569", { m: 0.6 }), CVX + dx, 0, CVZ + dz);
  [[-0.7, -2.7], [-0.7, -1.4], [-0.7, -0.1]].forEach(([x, z], i) => { const h = X.add(tank(X, 0.32, 2.2, "#a1a1aa", { m: 0.6 }), x, 0, z); X.tag(h, `Завсрын дулаан солилцуур ${i + 1}`, null); });
  const TW = [[0.9, -1.6, 0.55, 3.4, "Завсрын шингээх цамхаг (IPA, 98.3 %)"], [2.5, -1.6, 0.55, 3.4, "Эцсийн шингээх цамхаг (FAT)"], [4.0, -1.6, 0.45, 2.8, "Олеумын цамхаг"]];
  TW.forEach(([x, z, r, h, n]) => { const t = X.add(tank(X, r, h, "#e7e5e4", { m: 0.2, r: 0.6 }), x, 0, z); X.tag(t, n, () => I.onAction("abs")); });
  X.add(X.cyl(0.16, 0.22, 5.6, "#9ca3af", { m: 0.4 }), 6.2, 0, -2.6);
  X.add(tank(X, 0.55, 1.2, "#1e40af", { m: 0.5 }), 5.4, 0, 1.6); X.add(tank(X, 0.45, 1.0, "#6b21a8", { m: 0.5 }), 6.8, 0, 1.6); X.label("H₂SO₄ 98.5 %", [5.4, 1.75, 1.6]); X.label("Олеум 20 %", [6.8, 1.55, 1.6]);
  const y1 = 3.35, y2 = 3.08, y3 = 2.4, y4 = 2.18, y5 = 1.5, y6 = 1.28, y7 = 0.5;   // давхарга бүрийн гаралт / буцах оролт
  const path = [[-6.8, 0.8, 1.6], [-4.2, 0.8, 1.6], [-4.2, 0.8, -0.2], [-7.1, 0.8, -0.2], [-7.1, 5.0, -0.2], [-7.1, 5.0, CVZ], [CVX, 5.0, CVZ], [CVX, y1, CVZ], [-0.7, y1, CVZ], [-0.7, y1, -2.7], [-0.7, 0.4, -2.7], [-1.2, 0.4, -2.7], [-1.2, y2, -2.7], [-1.2, y2, CVZ], [CVX, y2, CVZ],
    [CVX, y3, CVZ], [-0.7, y3, CVZ], [-0.7, 0.4, CVZ], [-1.2, 0.4, CVZ], [-1.2, y4, CVZ], [CVX, y4, CVZ], [CVX, y5, CVZ], [CVX, y5, -0.1], [-0.7, y5, -0.1], [-0.7, 0.4, -0.1], [0.9, 0.4, -0.1], [0.9, 0.4, -1.6], [0.9, 3.95, -1.6], [0.15, 3.95, -1.6],
    [0.15, y6, -1.6], [0.15, y6, -2.05], [-1.9, y6, -2.05], [CVX, y6, CVZ], [CVX, y7, CVZ], [CVX, y7, 0.5], [2.5, y7, 0.5], [2.5, y7, -1.6], [2.5, 3.95, -1.6], [2.5, 3.95, -2.6], [6.2, 3.95, -2.6], [6.2, 5.6, -2.6]];
  const PG = [[[-4.4, 0.8, 1.6], [-4.2, 0.8, 1.6], [-4.2, 0.8, -0.2], [-4.5, 0.8, -0.2]], [[-6.7, 0.8, -0.2], [-7.1, 0.8, -0.2], [-7.1, 5.0, -0.2], [-7.1, 5.0, CVZ], [CVX, 5.0, CVZ], [CVX, 4.4, CVZ]],
    [[-1.7, y1, CVZ], [-0.7, y1, CVZ], [-0.7, y1, -2.7], [-0.7, 2.15, -2.7]], [[-1.02, 0.4, -2.7], [-1.2, 0.4, -2.7], [-1.2, y2, -2.7], [-1.2, y2, CVZ], [-1.7, y2, CVZ]], [[-1.7, y3, CVZ], [-0.7, y3, CVZ], [-0.7, 2.15, CVZ]],
    [[-1.02, 0.4, CVZ], [-1.2, 0.4, CVZ], [-1.2, y4, CVZ], [-1.7, y4, CVZ]], [[CVX, y5, -0.5], [CVX, y5, -0.1], [-1.0, y5, -0.1]], [[-0.4, 0.4, -0.1], [0.9, 0.4, -0.1], [0.9, 0.4, -1.1]],
    [[0.9, 3.3, -1.6], [0.9, 3.95, -1.6], [0.15, 3.95, -1.6], [0.15, y6, -1.6], [0.15, y6, -2.05], [-1.9, y6, -2.05]], [[CVX, y7, -0.5], [CVX, y7, 0.5], [2.5, y7, 0.5], [2.5, y7, -1.1]], [[2.5, 3.3, -1.6], [2.5, 3.95, -1.6], [2.5, 3.95, -2.6], [6.05, 3.95, -2.6]]];
  const pipes = new T.Mesh(mergeG(PG.map((g) => pipeG(g, 0.09))), own(X, "#a8a29e", { r: 0.45, m: 0.35 })); X.g.add(pipes);
  const low = isLow(), fg = flow(X, path, low ? 200 : 520, "#fde047", { size: 0.1, w: 0.1 });
  const NPL = low ? 120 : 260, plPos = new Float32Array(NPL * 3), plG = new T.BufferGeometry(); plG.setAttribute("position", new T.BufferAttribute(plPos, 3));
  const plM = new T.PointsMaterial({ color: X.col("#e5e7eb"), size: 0.35, transparent: true, opacity: 0.35, depthWrite: false }), plume = new T.Points(plG, plM); plume.frustumCulled = false; X.g.add(plume);
  const pr = rng(3), plPh = new Float32Array(NPL), plJ = new Float32Array(NPL * 2); for (let i = 0; i < NPL; i++) { plPh[i] = pr(); plJ[i * 2] = pr() - 0.5; plJ[i * 2 + 1] = pr() - 0.5; }
  const bd = stand(X, 3.6, 2.3, 2.7); X.add(bd.g, -5.4, 0, -3.0);
  function vis() {
    const R = st.R || plant(clean(cond()));
    R.beds.forEach((B, i) => { const [c1, c2, f] = heat((B.Tout - 380) / 260); bedM[i].color.copy(X.col(c1)).lerp(X.col(c2), f); });
    plM.opacity = clamp(0.12 + R.mist / 600 + R.ppm / 3000, 0.08, 0.7); plM.color.copy(X.col(R.ppm > 1000 || R.mist > 200 ? "#d6d3d1" : "#f1f5f9"));
    hmi(bd.scr, "Контакт цех — DCS", [["SO₂ / O₂ (шатаагч)", `${nf(R.a, 1)} / ${nf(R.b, 1)} %`], ...R.beds.map((B, i) => [`Давхарга ${i + 1}: T ор/гар`, `${nf(B.Tin, 0)} / ${nf(B.Tout, 0)} °C · ${nf(B.Xout * 100, 1)} %`, B.Xout - B.Xin < 0.02 && B.Xe - B.Xin > 0.05 ? "#fca5a5" : null]),
      ["Нийт хувирал", `${nf(R.Xt * 100, 3)} %`, R.Xt >= 0.997 ? "#86efac" : "#fde047"], ["SO₂ яндан", `${nf(R.ppm, 0)} ppm · ${nf(R.kgt, 2)} кг/т`, R.kgt <= 2 ? "#86efac" : "#fca5a5"], ["H₂SO₄ (100 %)", `${nf(R.acid, 0)} т/хоног`]]);
  }
  const I = {
    title: "Хүхрийн хүчлийн контакт арга (DCDA): хүхэр шатаах, V₂O₅ давхаргууд дахь SO₃ хувирал, завсрын шингээлт, олеум",
    goal: "Хүхэр шатаах цехийн хийн найрлагаас (SO₂ %) эхлэн <b>4 давхаргат конверторын</b> давхарга бүрийн <b>адиабат шугам</b>, <b>тэнцвэрийн муруй X<sub>e</sub>(T)</b>, завсрын хөргөлтийг X–T диаграммаар шинжлэх; <b>давхар контакт / давхар шингээлтийн</b> (DCDA) нөлөөг нэг шингээлттэй харьцуулах; оролтын температуруудыг оновчлох; <b>98.3 %-ийн хүчлээр шингээлт</b>, олеумын гарц, <b>материалын баланс</b> ба SO₂-ийн ялгаралыг (кг/т) тооцох.",
    kit: ["Хүхэр хайлуулах нүх, шүүлтүүр, шатаагч (спрей)", "Хаягдал дулааны уурын зуух, дулаан солилцуурууд", "4 давхаргат конвертор, V₂O₅ катализатор (K эсвэл Cs-промотортой)", "Завсрын ба эцсийн шингээх цамхаг (98.3–98.5 % H₂SO₄), олеумын цамхаг", "Хийн анализатор (SO₂, O₂), термопар, урсгал хэмжигч", "DCS, ялгарлын тасралтгүй хяналт (CEMS)"],
    theory: "<p><b>Урвал:</b> S + O₂ → SO₂ (ΔH ≈ −297 кЖ/моль); SO₂ + ½O₂ ⇌ SO₃ (ΔH ≈ −99 кЖ/моль); SO₃ + H₂O (98.3 % H₂SO₄-д) → H₂SO₄. Агаараар шатаахад O₂ = 20.9 − SO₂ (%).</p>" +
      "<p><b>Тэнцвэр:</b> lg K<sub>p</sub> = 4956/T − 4.678 (атм<sup>−½</sup>); K<sub>p</sub> = X/(1 − X)·√[(100 − 0.5aX)/(P(b − 0.5aX))], a, b — SO₂, O₂ мол %. Температур өсөхөд X<sub>e</sub> буурна.</p>" +
      "<p><b>Адиабат шугам:</b> T = T<sub>ор</sub> + λ(X − X<sub>ор</sub>), λ ≈ 27.5·a К. Давхарга бүр тэнцвэрийн муруйд ойртоод зогсоно → завсрын хөргөлт. Хурд: Аррениус (E ≈ 92 кЖ/моль) × асалтын функц (K-промотор ≈ 400 °C, Cs ≈ 370 °C) — сургалтын загвар.</p>" +
      "<p><b>DCDA:</b> 3 давхаргын дараа SO₃-ийг шингээж (IPA), үлдсэн SO₂-ийг 4-р давхаргад хувиргана: X = 1 − (1 − X₃)(1 − X₄). BAT (хүхэр шатаах DCDA): X ≈ 99.7–99.9 %. Ялгарал кг SO₂/т = (1 − X)·64.06/(X·98.08)·1000. Олеум 20 %: 1 кг-д 0.853 кг SO₃.</p>",
    safety: "<b>SO₂</b> (TLV-STEL 0.25 ppm), <b>SO₃ ба хүхрийн хүчлийн манан</b> — амьсгалын замыг гэмтээнэ: хийн мэдрэгч, яаралтай амьсгалын аппарат. <b>Олеум</b> агаарт утаа гаргаж, устай хүчтэй урвалд орно — зөвхөн битүү системээр, ус хэзээ ч нэмэхгүй. 98 % H₂SO₄ — гүн түлэгдэл: хүчилд тэсвэртэй хувцас, нүүрний хаалт, аюулгүйн шүршүүр. Хайлсан хүхэр (140 °C) H₂S ялгаруулж, тоос нь дэлбэрэмтгий. Конвертор дотор катализатор шигших — хаалттай орон зайн зөвшөөрөл, V₂O₅ тоос хортой (P3 хамгаалалт).",
    steps: ["Хүхрийн тэжээл ба шатаагчийн хийн SO₂ %-ийг тохируулна", "4 давхаргын оролтын температурыг тавьж ажиллуулна", "X–T диаграммаар адиабат шугам, тэнцвэрт ойртолтыг шинжилнэ", "Оролтын температурыг оновчилно", "Материалын баланс ба бүтээгдэхүүний хуваарилалтыг гаргана", "Шингээгч хүчлийн концентрацын нөлөөг үнэлнэ"],
    params: [
      { k: "Sf", n: "Хүхрийн тэжээл", u: "т/хоног", min: 100, max: 1500, step: 10, v: 600 },
      { k: "a", n: "Шатаагчийн хий SO₂", u: "мол %", min: 8, max: 12, step: 0.1, v: 10.5 },
      { k: "T1", n: "1-р давхаргын T_ор", u: "°C", min: 370, max: 470, step: 1, v: 420 },
      { k: "T2", n: "2-р давхаргын T_ор", u: "°C", min: 400, max: 480, step: 1, v: 445 },
      { k: "T3", n: "3-р давхаргын T_ор", u: "°C", min: 400, max: 480, step: 1, v: 435 },
      { k: "T4", n: "4-р давхаргын T_ор", u: "°C", min: 370, max: 460, step: 1, v: 415 },
      { k: "cat", n: "Катализатор", opts: Object.keys(CAT).map((k) => [k, CAT[k].n]), v: "k" },
      { k: "act", n: "Катализаторын идэвх (хуучрал)", u: "%", min: 40, max: 100, step: 5, v: 100 },
      { k: "dcda", n: "Завсрын шингээлт (DCDA)", bool: true, v: true },
      { k: "acid", n: "Шингээгч хүчил", u: "%", min: 96, max: 99.5, step: 0.1, v: 98.3 },
      { k: "ole", n: "SO₃-ийн олеумд очих хувь", u: "%", min: 0, max: 40, step: 1, v: 15 },
    ],
    actions: [{ k: "run", n: "Ажиллуулах (X–T)", pri: true, icon: "play" }, { k: "opt", n: "T_ор оновчлох", icon: "zap" }, { k: "bal", n: "Материалын баланс", icon: "board" }, { k: "abs", n: "Шингээгч хүчлийн нөлөө", icon: "drop" }],
    chart: { x: "T, °C", y: "SO₂ → SO₃ хувирал X, %", type: "line", series: [{ n: "Тэнцвэр X_e(T)", c: "#dc2626" }, { n: "Адиабат шугам + хөргөлт", c: "#2563eb" }, { n: "IPA-ийн дараах тэнцвэр", c: "#f59e0b" }, { n: "4-р давхарга (IPA-ийн дараа)", c: "#16a34a" }] },
    cols: ["Хэсэг", "Нөхцөл", "Үр дүн 1", "Үр дүн 2", "Тайлбар"],
    view: { pos: [-0.3, 9.6, 17.2], target: [-0.3, 2.0, -0.8] },
    reset() { fresh(); anim = 0; X.plotClear(); X.result(null); vis(); dirty = false; },
    onParam(k) { if (k === "Sf" || k === "a") X.step(0); st.R = null; dirty = true; },
    onAction(k) { if (!CODES.includes(k)) return; if (!apply([k, cond()], false)) return; if (k === "opt") apply(["run", Object.assign(cond(), { T: st.opt.T })], true); chart(k === "opt" ? "run" : k); conclude(k); anim = 2; vis(); },
    tick(dt, t) {
      dt = clamp(fin(dt), 0, 0.05); fm.uniforms.t.value = t || 0; fm.uniforms.k.value = 0.55 + 0.05 * +P.a; fg.upd(dt, 1.6);
      for (let i = 0; i < NPL; i++) { plPh[i] = (plPh[i] + dt * 0.12) % 1; const u = plPh[i]; plPos[i * 3] = 6.2 + u * 1.4 + plJ[i * 2] * u * 1.2; plPos[i * 3 + 1] = 5.6 + u * 2.2; plPos[i * 3 + 2] = -2.6 + plJ[i * 2 + 1] * u * 1.2; } plG.attributes.position.needsUpdate = true;
      if (anim > 0) anim = Math.max(0, anim - dt);
      if (dirty && g8(dt)) { dirty = false; vis(); }
    },
    read() { const R = st.R || plant(clean(cond())); return [["Шатаагчийн T_ад", nf(R.Tb, 0), "°C"], ["λ (адиабат өсөлт)", nf(R.lam, 0), "К / 100 % X"], ["X (3 давхарга)", nf(R.X3 * 100, 2), "%"], ["Нийт X", nf(R.Xt * 100, 3), "%"], ["Хийн урсгал", nf(R.gas / 1000, 1), "мян. Нм³/ц"], ["H₂SO₄ (100 %)", nf(R.acid, 0), "т/хоног"], ["SO₂ ялгарал", nf(R.kgt, 2), "кг/т"]]; },
    busy: () => false,
    snap: () => ({ log: log.map((e) => [e[0], Object.assign({}, e[1], { T: e[1].T.slice() })]) }),
    load(s) {
      if (!s) return; const L2 = Array.isArray(s.log) ? s.log.slice(0, 60).filter((e) => Array.isArray(e) && CODES.includes(e[0])) : [];
      const same = log.length <= L2.length && log.every((e, i) => JSON.stringify(e) === JSON.stringify([L2[i][0], clean(L2[i][1])]));
      if (!same) fresh(); for (let i = log.length; i < L2.length; i++) apply([L2[i][0], L2[i][1]], true);
      vis();
    },
    dispose() { fm.dispose(); fl.geometry.dispose(); plG.dispose(); plM.dispose(); pipes.geometry.dispose(); pipes.material.dispose(); fg.pts.geometry.dispose(); fg.m.dispose(); },
  };
  return I;
};

/* ======================= waste — химийн хаягдал: GHS ангилал, Cr(VI) бууруулалт, гидроксидын тунадасжуулалт, уусгагч сэргээх ======================= */
M.waste = (X) => {
  const P = X.p;
  const CODES = ["ghs", "red", "neu", "jar", "flash", "fsw", "bal"];
  const STR = {   // сургалтын жишээ найрлага: H₂SO₄ г/л, металл мг/л
    plat: { n: "Гальваникийн угаалгын холимог ус", a: 5, m: { cu: 80, ni: 120, zn: 150, cr: 60, c6: 0 }, col: "#2dd4bf" },
    cr6: { n: "Хромат пассивацийн ванн + угаалгын ус", a: 3, m: { cu: 20, ni: 40, zn: 30, cr: 0, c6: 1500 }, col: "#f59e0b" },
    acid: { n: "Цайрдах цехийн хаягдал хүчил", a: 150, m: { cu: 300, ni: 50, zn: 2500, cr: 10, c6: 0 }, col: "#d9f99d" },
  };
  // гидроксидын уусах чанар S(pH) = 10^(lk + z(14 − pH)) + 10^l0 + 10^(a1 + pH − 14) + 10^(a2 + 2(pH − 14)), моль/л — шинэхэн тунадасны ойролцоо тогтмол (сургалтын)
  const MET = [
    { k: "cu", n: "Cu", M: 63.55, z: 2, lk: -19.3, l0: -6.8, a1: -4.1, a2: -3.2, MO: 97.56, salt: 159.61, c: "#2563eb", pc: "#38bdf8", lim: 0.5 },
    { k: "ni", n: "Ni", M: 58.69, z: 2, lk: -14.0, l0: -6.5, a1: -5.0, a2: -12, MO: 92.71, salt: 154.75, c: "#16a34a", pc: "#4ade80", lim: 0.5 },
    { k: "zn", n: "Zn", M: 65.38, z: 2, lk: -15.8, l0: -6.7, a1: -2.2, a2: -0.6, MO: 99.40, salt: 161.47, c: "#9333ea", pc: "#f1f5f9", lim: 1.0 },
    { k: "cr", n: "Cr(III)", M: 52.00, z: 3, lk: -27.5, l0: -6.6, a1: -1.0, a2: -20, MO: 103.02, salt: 196.08, c: "#f59e0b", pc: "#7c9a6d", lim: 1.0 },
  ];
  const KA2 = 10 ** -1.99, KA6 = 10 ** -6.5, KSG = 2.3e-4, TSS = 1, LIM6 = 0.1, PKPA = 86;
  const sol = (m, pH) => 10 ** (m.lk + m.z * (14 - pH)) + 10 ** m.l0 + 10 ** (m.a1 + pH - 14) + 10 ** (m.a2 + 2 * (pH - 14));
  function comp(c, red) {   // моль/л; red — бууруулалт (зөвхөн ижил урсгал, үржүүлэгчид)
    const s = STR[c.str] || STR.plat, MT = MET.map((m) => s.m[m.k] * c.cf / m.M / 1000);
    let c6 = s.m.c6 * c.cf / 52000, Na = 0, ST = s.a * c.cf / 98.08 + MET.reduce((t, m, i) => t + MT[i] * m.z / 2, 0);
    if (red && c6 > 0) { const r6 = c6 * red.phi; MT[3] += r6; Na = 1.5 * red.ex * c6; ST += Na; c6 -= r6; }
    return { MT, c6, Na, ST };
  }
  // цэнэгийн баланс: H⁺ + Na⁺(суурь) + Σ(металлын цэнэг) = OH⁻ + HSO₄⁻ + 2SO₄²⁻ + HCrO₄⁻ + 2CrO₄²⁻
  function chg(W, b, pH) {
    const H = 10 ** -pH, oh = pH - 14; let q = H + b + W.Na - 10 ** oh - W.ST * (H + 2 * KA2) / (H + KA2) - W.c6 * (H + 2 * KA6) / (H + KA6);
    for (let i = 0; i < 4; i++) { const m = MET[i], ca = 10 ** (m.lk - m.z * oh), a1 = 10 ** (m.a1 + oh), a2 = 10 ** (m.a2 + 2 * oh), S = ca + 10 ** m.l0 + a1 + a2; q += (S > W.MT[i] ? W.MT[i] / S : 1) * (m.z * ca - a1 - 2 * a2); }
    return q;
  }
  const pHof = (W, b) => bisect((x) => chg(W, b, x), -1.5, 14.8, 46);
  function doseOf(W, pH) { if (pHof(W, 0) >= pH) return 0; const hi = 2 * W.ST + 3 * (W.MT[0] + W.MT[1] + W.MT[2] + W.MT[3]) + 2 * W.c6 + 0.25; return bisect((b) => pHof(W, b) - pH, 0, hi, 40); }
  function study(c, red) {   // титрлэлтийн хүснэгт (b, pH)
    const W = comp(c, red), b1 = doseOf(W, 12.8), bs = [], pz = [];
    for (let i = 0; i <= 160; i++) { const b = b1 * i / 160; bs.push(b); pz.push(pHof(W, b)); }
    return { W, bs, pz, pH0: pz[0], dose: (pH) => (pH <= pz[0] ? 0 : interp(pz, bs, pH)) };
  }
  function at(S, pH, lime) {   // тухайн pH дахь үлдэгдэл, тунадас, лаг
    const W = S.W, b = S.dose(pH), d = [], pr = []; let ds = 0, gyp = 0;
    for (let i = 0; i < 4; i++) { const m = MET[i], di = Math.min(sol(m, pH), W.MT[i]); d.push(di); pr.push(W.MT[i] - di); ds += (W.MT[i] - di) * m.MO; }
    if (lime) { const Ca = b / 2, x = Ca + W.ST, k = Ca * W.ST - KSG; if (k > 0) gyp = (x - Math.sqrt(x * x - 4 * k)) / 2; ds += gyp * 172.17 + Ca / 0.9 * 0.1 * 74.09; }
    const eff = MET.map((m, i) => d[i] * m.M * 1000 + (ds > 0 ? TSS * pr[i] * m.M / ds : 0)), c6 = W.c6 * 52000;
    return { pH, b, d, pr, ds, gyp, eff, c6, ok: eff.every((v, i) => v <= MET[i].lim) && c6 <= LIM6 };
  }
  /* ---- ацетон(1)–ус(2): Antoine (ммМУБ, °C), Van Laar, Liaw-ийн асах цэг ---- */
  const AN = { a: [7.11714, 1210.595, 229.664], w: [8.07131, 1730.63, 233.426] }, A12 = 2.10, A21 = 1.56, MA = 58.08, MW = 18.015;
  const psat = (k, t) => 10 ** (AN[k][0] - AN[k][1] / (t + AN[k][2])) * 0.133322;   // кПа
  const gam = (x) => { const x2 = 1 - x, d = A12 * x + A21 * x2; return [Math.exp(A12 * (A21 * x2 / d) ** 2), Math.exp(A21 * (A12 * x / d) ** 2)]; };
  function bub(x, Pk) { const g = gam(x), T = bisect((t) => x * g[0] * psat("a", t) + (1 - x) * g[1] * psat("w", t) - Pk, -20, 130, 40); return { T, y: x * g[0] * psat("a", T) / Pk }; }
  const mol = (w) => (w / MA) / (w / MA + (1 - w) / MW), wt = (x) => x * MA / (x * MA + (1 - x) * MW), PFP = psat("a", -20);
  function fp(x) { if (!(x > 1e-5)) return Infinity; const Pn = PFP / (x * gam(x)[0]); if (Pn >= psat("a", 150)) return Infinity; return AN.a[1] / (AN.a[0] - Math.log10(Pn / 0.133322)) - AN.a[2]; }
  const fpS = (t) => (Number.isFinite(t) && t <= 93 ? `${nf(t, 0)} °C` : "> 93 °C");
  const flam = (t) => (!Number.isFinite(t) ? null : t < 23 ? ["H225", "Flam. Liq. 2"] : t <= 60 ? ["H226", "Flam. Liq. 3"] : t <= 93 ? ["H227", "Flam. Liq. 4"] : null);
  function flash(c) {
    const z = mol(c.zs / 100), psi = c.psi, x = bisect((q) => (z - q) / Math.max(1e-9, bub(q, PKPA).y - q) - psi, 1e-6, z, 40), B = bub(x, PKPA), y = B.y;
    const Fm = c.Fs * (c.zs / 100 / MA + (1 - c.zs / 100) / MW), Vkg = psi * Fm * (y * MA + (1 - y) * MW), cp = (z * 125 + (1 - z) * 75.3) / 1000;
    const Q = Fm * 1000 * (cp * (B.T - 20) + psi * (y * 30.0 + (1 - y) * 41.5)) / 3600;
    return { c, z, x, y, T: B.T, psi, Vkg, Lkg: c.Fs - Vkg, rec: psi * y / z, Q, yw: wt(y) * 100, xw: wt(x) * 100, fpD: fp(y), fpB: fp(x), fpF: fp(z) };
  }
  let XY = null; const xyCurve = () => XY || (XY = Array.from({ length: 41 }, (_, i) => { const x = (i / 40) ** 1.6; return [x, bub(x, PKPA).y]; }));
  /* ---- GHS: хэт pH, CMR/мэдрэгшүүлэгчийн ерөнхий хязгаар, усны орчны нийлбэрийн арга (M = 1), шатамхай шингэн (асах цэг) ---- */
  const HT = { H314: "Арьсыг хүчтэй түлж, нүдийг гэмтээнэ", H290: "Металлыг зэврүүлж болзошгүй", H350i: "Амьсгалаар орвол хорт хавдар үүсгэж болзошгүй", H350: "Хорт хавдар үүсгэж болзошгүй", H340: "Удамшлын гажиг үүсгэж болзошгүй", H360D: "Ургийг гэмтээж болзошгүй", H361f: "Үржил шимд хортой байж болзошгүй", H334: "Амьсгалаар орвол харшил, астма үүсгэж болзошгүй", H317: "Арьсны харшил үүсгэж болзошгүй", H410: "Усны организмд маш хортой, удаан нөлөөтэй", H411: "Усны организмд хортой, удаан нөлөөтэй", H412: "Усны организмд удаан хугацаанд хортой", H225: "Маш амархан шатах шингэн ба уур", H226: "Шатамхай шингэн ба уур", H227: "Шатамхай шингэн", H319: "Нүдийг хүчтэй цочроно", H336: "Нойрмоглох, толгой эргүүлж болзошгүй" };
  const PIC = { GHS02: "Шатамхай", GHS05: "Идэмхий", GHS07: "Анхаар", GHS08: "Эрүүл мэнд", GHS09: "Орчин" }, DANGER = ["H314", "H350", "H350i", "H340", "H360D", "H334", "H225"], WARN = ["H290", "H317", "H319", "H336", "H226", "H227", "H361f", "H410"];
  function lbl(list) {
    const H = [], seen = {}; for (const h of list) if (!seen[h[0]]) { seen[h[0]] = 1; H.push(h); }
    let pics = []; for (const h of H) if (h[3] && !pics.includes(h[3])) pics.push(h[3]);
    if (seen.H334) pics = pics.filter((p) => p !== "GHS07" || H.some((h) => h[3] === "GHS07" && h[0] !== "H317"));   // GHS08 (амьсгалын мэдрэгшил) байвал арьсны мэдрэгшилд GHS07 тавихгүй
    pics.sort();
    return { H, pics, sig: H.some((h) => DANGER.includes(h[0])) ? "АЮУЛТАЙ" : H.some((h) => WARN.includes(h[0])) ? "АНХААРУУЛГА" : "—" };
  }
  function ghs(c) {
    const s = STR[c.str] || STR.plat, f = c.cf, pH0 = pHof(comp(c, null), 0), aq = [];
    const ni = s.m.ni * f / 1e4 * 154.75 / 58.69, cr = s.m.c6 * f / 1e4 * 99.99 / 52.0, sum = MET.reduce((t, m) => t + s.m[m.k] * f / 1e4 * m.salt / m.M, 0) + cr;
    if (pH0 <= 2) aq.push(["H314", "Skin Corr. 1", `pH ${nf(pH0, 2)} ≤ 2 (хэт pH)`, "GHS05"], ["H290", "Met. Corr. 1", "хүчиллэг; UN C.1-ээр батална", "GHS05"]);
    if (cr >= 0.1) aq.push(["H350", "Carc. 1A", `CrO₃ ${nf(cr, 3)} % ≥ 0.1 %`, "GHS08"], ["H340", "Muta. 1B", "≥ 0.1 %", "GHS08"], ["H334", "Resp. Sens. 1", "≥ 0.1 %", "GHS08"], ["H317", "Skin Sens. 1", "≥ 0.1 %", "GHS07"]);
    if (cr >= 3) aq.push(["H361f", "Repr. 2", "≥ 3 %", "GHS08"]);
    if (ni >= 0.1) aq.push(["H350i", "Carc. 1A", `NiSO₄ ${nf(ni, 3)} % ≥ 0.1 %`, "GHS08"], ["H334", "Resp. Sens. 1", "≥ 0.1 %", "GHS08"], ["H317", "Skin Sens. 1", "≥ 0.1 %", "GHS07"]);
    if (ni >= 0.3) aq.push(["H360D", "Repr. 1B", "≥ 0.3 %", "GHS08"]);
    if (sum >= 25) aq.push(["H410", "Aquatic Chronic 1", `ΣC ${nf(sum, 2)} % ≥ 25 %`, "GHS09"]); else if (sum * 10 >= 25) aq.push(["H411", "Aquatic Chronic 2", `10·ΣC ${nf(sum * 10, 1)} % ≥ 25 %`, "GHS09"]); else if (sum * 100 >= 25) aq.push(["H412", "Aquatic Chronic 3", `100·ΣC ${nf(sum * 100, 1)} % ≥ 25 %`, null]);
    const fpF = fp(mol(c.zs / 100)), fl = flam(fpF), sv = [];
    if (fl) sv.push([fl[0], fl[1], `асах цэг ≈ ${fpS(fpF)}`, fl[0] === "H227" ? null : "GHS02"]);
    if (c.zs >= 10) sv.push(["H319", "Eye Irrit. 2", `ацетон ${nf(c.zs, 0)} % ≥ 10 %`, "GHS07"]);
    if (c.zs >= 20) sv.push(["H336", "STOT SE 3", "≥ 20 %", "GHS07"]);
    return { c, pH0, ni, cr, sum, fpF, aq: lbl(aq), sv: lbl(sv) };
  }
  function clean(c0) { const c = c0 && typeof c0 === "object" ? c0 : {}; return { str: oneOf(c.str, Object.keys(STR), "plat"), cf: num(c.cf, 0.25, 4, 1), Vw: num(c.Vw, 1, 20, 8), base: oneOf(c.base, ["naoh", "lime"], "naoh"), pH: num(c.pH, 6, 12, 9.5), ex: num(c.ex, 0.5, 2, 1.4), zs: num(c.zs, 10, 90, 60), psi: num(c.psi, 0.05, 0.95, 0.4), Fs: num(c.Fs, 100, 2000, 600) }; }
  const cond = () => clean({ str: P.str, cf: +P.cf, Vw: +P.Vw, base: P.base, pH: +P.pH, ex: +P.ex, zs: +P.zs, psi: +P.psi, Fs: +P.Fs });
  const fmtC = (v) => (v < 0.005 ? "< 0.005" : nf(v, v < 1 ? 3 : 2)), hex = (cl) => "#" + cl.getHexString(), tmpC = new T.Color();
  function sludgeHex(A) {
    const s = new T.Color(0, 0, 0); let w = 0;
    MET.forEach((m, i) => { const q = A.pr[i] * m.MO; if (q > 0) { tmpC.set(m.pc); s.r += tmpC.r * q; s.g += tmpC.g * q; s.b += tmpC.b * q; w += q; } });
    const g = A.gyp * 172.17; s.r += g; s.g += g; s.b += g; w += g; return w > 0 ? hex(s.multiplyScalar(1 / w)) : "#e0f2fe";
  }
  let seed = newSeed(), log = [], st = null, anim = null, dirty = true, labV = -1;
  const live = { pH: 7, T: 20, orp: 0 }, g8 = gate(8);
  function fresh() { st = { ghs: null, red: null, neu: null, jar: null, fl: null, fsw: null, bal: null, rx: null, labV: 0 }; log = []; }
  function apply(e, quiet) {
    const code = e[0], c = clean(e[1]), r = subRng(seed, log.length), row = (q) => { if (!quiet) X.row(q); };
    log.push([code, c]);
    const s = STR[c.str], lime = c.base === "lime", red = st.red && st.red.str === c.str && st.red.cf === c.cf ? st.red : null;
    if (code === "ghs") {
      const G = ghs(c); st.ghs = G; st.labV++;
      row(["GHS: усан хаягдал", s.n, `pH ${nf(G.pH0, 2)}`, G.aq.sig, G.aq.pics.join(", ") || "пиктограмгүй"]);
      G.aq.H.forEach((h) => row(["", h[0], h[1], h[2], HT[h[0]]]));
      row(["GHS: хаягдал уусгагч", `ацетон ${nf(c.zs, 0)} %`, `асах цэг ${fpS(G.fpF)}`, G.sv.sig, G.sv.H.map((h) => h[0]).join(", ") || "ангилалгүй"]);
    } else if (code === "red") {
      const C0 = s.m.c6 * c.cf;
      if (C0 <= 0) { row(["Cr(VI) бууруулалт", "DPC: Cr(VI) < 0.02 мг/л", "шаардлагагүй", "", "шууд саармагжуулна"]); return true; }
      const kr = 0.25 * c.ex, phi = Math.min(1, c.ex) * (1 - Math.exp(-kr * 30)), res = C0 * (1 - phi), xs = Math.max(0, c.ex - 1) * 1.5 * C0 / 52 * 81.07;
      const orp = clamp(300 + 55 * Math.log10((res + 0.05) / (xs + 0.05)) + 6 * r.g(), 150, 650), resm = res * (1 + 0.05 * r.g()), dose = 1.5 * c.ex * C0 / 52 * 104.06 / 1000 * c.Vw;
      st.red = { str: c.str, cf: c.cf, ex: c.ex, phi, C0, res, resm, orp, dose, curve: Array.from({ length: 31 }, (_, t) => [t, Math.max(0.005, C0 * (1 - Math.min(1, c.ex) * (1 - Math.exp(-kr * t))))]) };
      st.rx = { str: c.str, cf: c.cf, col: res > 5 ? "#a3a34a" : "#4d7c0f", pc: "#86efac", prec: 0, pH: 2.5 + 0.02 * r.g(), T: 20, orp };
      row(["Cr(VI) бууруулалт", `pH 2.5, 30 мин, NaHSO₃ ×${nf(c.ex, 1)}`, `${nf(dose, 1)} кг NaHSO₃`, `ORP ${nf(orp, 0)} мВ`, `Cr(VI) ${resm < 0.02 ? "< 0.02" : nf(resm, 3)} мг/л`]);
    } else if (code === "neu") {
      const S = study(c, red), A = at(S, c.pH, lime), dT = 57 * A.b / 4.18, dkg = lime ? A.b / 2 * 74.09 / 0.9 * 10 * c.Vw : A.b * 80 * c.Vw, frac = lime ? 0.4 : 0.25, cake = A.ds * c.Vw / frac;
      const pHm = c.pH + 0.02 * r.g(), effm = A.eff.map((v) => v * (1 + 0.04 * r.g())), c6m = A.c6 * (1 + 0.05 * r.g()), sh = sludgeHex(A), bad = MET.filter((m, i) => effm[i] > m.lim).map((m) => m.n);
      if (c6m > LIM6) bad.push("Cr(VI)");
      st.neu = { c, S, A, dT, dkg, frac, cake, pHm, effm, c6m, bad, sh, red: !!red, lime };
      tmpC.set(sh).lerp(X.col(s.col), A.ds > 0.05 ? 0.15 : 0.7);
      st.rx = { str: c.str, cf: c.cf, col: hex(tmpC), pc: sh, prec: A.ds > 0 ? clamp(0.25 + A.ds / 3, 0, 1) : 0, pH: pHm, T: 20 + dT, orp: 0 };
      row(["Саармагжуулалт", `pH ${nf(S.pH0, 2)} → ${nf(pHm, 2)}`, `${lime ? "шохойн сүү 10 %" : "NaOH 50 %"}: ${nf(dkg, 0)} кг`, `ΔT_ад ${nf(dT, 1)} К`, `лаг ${nf(cake, 0)} кг (${frac * 100} % хуурай)`]);
      row(["Гарах ус (ICP-OES)", `Cu ${fmtC(effm[0])} · Ni ${fmtC(effm[1])}`, `Zn ${fmtC(effm[2])} · Cr ${fmtC(effm[3])} мг/л`, `Cr(VI) ${c6m < 0.01 ? "< 0.01" : nf(c6m, 2)} мг/л`, bad.length ? "хэтэрсэн: " + bad.join(", ") : "хязгаарт багтсан"]);
    } else if (code === "jar") {
      const S = study(c, red), k = lime ? 0.05 : 0.25;
      const J = [7, 8, 9, 10, 11, 12].map((pH) => { const A = at(S, pH, lime), eff = A.eff.map((v) => Math.max(0.002, v * (1 + 0.05 * r.g()))), hf = clamp(k * A.ds / (1 + k * A.ds), 0, 0.75);
        return { pH, eff, ds: A.ds, h: hf * 0.33, sc: sludgeHex(A), sup: A.c6 > 0.5 ? "#fde047" : eff[0] > 2 ? "#7dd3fc" : eff[1] > 5 ? "#bbf7d0" : "#f0f9ff" }; });
      let best = null; for (let p = 6; p <= 12.501; p += 0.1) { const A = at(S, p, lime), w = Math.max(...A.eff.map((v, i) => v / MET[i].lim)); if (!best || w < best.w) best = { pH: p, w, eff: A.eff }; }
      st.jar = { c, J, best, MT: S.W.MT.map((v, i) => v * MET[i].M * 1000), c6: S.W.c6 * 52000 };
      J.forEach((j, i) => row([`Сав ${i + 1}: pH ${j.pH}`, `Cu ${fmtC(j.eff[0])} · Ni ${fmtC(j.eff[1])}`, `Zn ${fmtC(j.eff[2])} · Cr ${fmtC(j.eff[3])}`, `лаг ${nf(j.ds, 2)} г/л`, j.eff.every((v, q) => v <= MET[q].lim) ? "тэнцсэн" : "хэтэрсэн"]));
      row(["Оновчтой pH (загвар)", `pH ≈ ${nf(best.pH, 1)}`, `max(C/хязгаар) = ${nf(best.w, 2)}`, best.w <= 1 ? "нэг шатаар хангана" : "нэг шатаар хангахгүй", ""]);
    } else if (code === "flash") {
      const F = flash(c), ywm = Math.min(99.9, F.yw * (1 + 0.004 * r.g())); st.fl = Object.assign(F, { ywm });
      row(["Ууршуулалт (flash)", `z ${nf(c.zs, 0)} %, V/F ${nf(c.psi, 2)}, ${PKPA} кПа`, `T ${nf(F.T, 1)} °C`, `дистиллят ${nf(ywm, 1)} %, гарц ${nf(F.rec * 100, 1)} %`, `үлдэгдэл ${nf(F.xw, 1)} %, ${nf(F.Q, 0)} кВт·ц`]);
      row(["Асах цэг (Liaw)", `тэжээл ${fpS(F.fpF)}`, `дистиллят ${fpS(F.fpD)}`, `үлдэгдэл ${fpS(F.fpB)}`, (flam(F.fpB) || ["шатамхай биш"])[0]]);
    } else if (code === "fsw") {
      const pts = [[], [], []]; let b90 = null;
      for (let i = 1; i <= 19; i++) { const F = flash(Object.assign({}, c, { psi: i * 0.05 })); pts[0].push([i * 0.05, F.yw]); pts[1].push([i * 0.05, F.rec * 100]); pts[2].push([i * 0.05, F.xw]); if (F.yw >= 90) b90 = { psi: i * 0.05, rec: F.rec * 100, xw: F.xw }; }
      st.fsw = { c, pts, b90 };
      row(["V/F-ийн хайлт", `z ${nf(c.zs, 0)} %, 0.05 … 0.95`, b90 ? `≥ 90 %-д хамгийн их V/F = ${nf(b90.psi, 2)}` : "90 %-д хүрэхгүй", b90 ? `гарц ${nf(b90.rec, 1)} %` : "", b90 ? `үлдэгдэлд ${nf(b90.xw, 1)} % ацетон` : "ректификац шаардлагатай"]);
    } else if (code === "bal") {
      const S = study(c, red), A = at(S, c.pH, lime), F = flash(c), frac = lime ? 0.4 : 0.25, aq = c.Vw * 1000 * (1 + 0.0006 * s.a * c.cf), base = lime ? A.b / 2 * 74.09 / 0.9 * 10 * c.Vw : A.b * 80 * c.Vw;
      const nh = red ? 1.5 * red.ex * red.C0 / 52 * 104.06 / 1000 * c.Vw : 0, cake = A.ds * c.Vw / frac, water = aq + base + nh - cake;
      const mIn = S.W.MT.reduce((t, v, i) => t + v * MET[i].M, 0) * c.Vw, mW = A.eff.reduce((t, v) => t + v, 0) / 1000 * c.Vw, mC = mIn - mW;
      const niC = A.pr[1] * MET[1].MO * c.Vw / Math.max(1e-9, cake) * 100, so4 = (lime ? Math.max(0, S.W.ST - A.gyp) : S.W.ST) * 96060;
      const aIn = c.Fs * c.zs / 100, aD = F.Vkg * F.yw / 100, aB = F.Lkg * F.xw / 100;
      st.bal = { c, aq, base, nh, cake, water, F, mIn, mW, mC, niC, so4, ok: A.ok, lime };
      row(["Масс баланс: ус", `${nf(aq / 1000, 2)} т + ${lime ? "шохой" : "NaOH"} ${nf(base, 0)} кг + NaHSO₃ ${nf(nh, 1)} кг`, `→ цэвэрлэсэн ус ${nf(water / 1000, 2)} т + лаг ${nf(cake, 0)} кг`, `металл ${nf(mIn, 2)} кг = лаг ${nf(mC, 2)} + ус ${nf(mW, 4)}`, `SO₄²⁻ гарах усанд ${nf(so4, 0)} мг/л`]);
      row(["Масс баланс: уусгагч", `${nf(c.Fs, 0)} кг × ${nf(c.zs, 0)} %`, `→ дистиллят ${nf(F.Vkg, 0)} кг (${nf(F.yw, 1)} %)`, `үлдэгдэл ${nf(F.Lkg, 0)} кг (${nf(F.xw, 1)} %)`, `ацетон ${nf(aIn, 1)} = ${nf(aD, 1)} + ${nf(aB, 1)} кг`]);
      row(["Гарах урсгалын ангилал", `лаг: Ni(OH)₂ ${nf(niC, 2)} % → ${niC >= 0.1 ? "Carc. 1A, аюултай" : "Ni < 0.1 %"}`, A.ok ? "ус: хязгаарт" : "ус: хэтэрсэн", F.yw >= 90 ? "уусгагч: дахин угаалгад" : "уусгагч: дахин нэрэх", `үлдэгдэл: ${(flam(F.fpB) || ["шатамхай биш"])[0]}`]);
    }
    return true;
  }
  const CC = (o) => X.chartCfg(Object.assign({ type: "line", logy: false, lines: [], xr: undefined, yr: undefined }, o));
  function chart(code) {
    if (code === "ghs" && st.ghs) { const G = st.ghs; CC({ x: "Шалгуур", y: "Агууламж / ангиллын хязгаар", lines: [{ y: 1, n: "ангиллын хязгаар" }] }); X.bars([["NiSO₄ / 0.1 %", G.ni / 0.1, "#16a34a"], ["CrO₃ / 0.1 %", G.cr / 0.1, "#f59e0b"], ["Σ усны / 0.25 %", G.sum / 0.25, "#2563eb"], ["Ацетон / 10 %", G.c.zs / 10, "#dc2626"]]); }
    if (code === "red" && st.red) { CC({ x: "t, мин", y: "Cr(VI), мг/л", logy: true, xr: [0, 30], series: [{ n: "Cr(VI)", c: "#f59e0b" }], lines: [{ y: LIM6, n: "0.1 мг/л" }] }); X.plotSet(0, st.red.curve); }
    if (code === "neu" && st.neu) { const N = st.neu, u = N.lime ? 37.05 / 0.9 : 40; CC({ x: N.lime ? "Ca(OH)₂, г/л" : "NaOH (100 %), г/л", y: "pH", yr: [0, 14], series: [{ n: "Титрлэлтийн муруй", c: "#2563eb" }], lines: [{ y: N.c.pH, n: "pH тохиргоо", c: "#16a34a" }, { x: N.A.b * u, n: "тун", c: "#e11d48" }] }); X.plotSet(0, N.S.bs.map((b, i) => [b * u, N.S.pz[i]])); }
    if (code === "jar" && st.jar) {
      const Jr = st.jar; CC({ x: "pH", y: "Уусмал дахь металл, мг/л", logy: true, xr: [5, 13], yr: [0.001, 10000], series: MET.map((m) => ({ n: m.n, c: m.c })).concat(MET.map((m) => ({ n: "", c: m.c }))), lines: [{ x: Jr.c.pH, n: "pH тохиргоо", c: "#0f172a" }, { y: 0.5, n: "Cu, Ni 0.5 мг/л", c: "#e11d48" }, { y: 1, n: "Zn, Cr 1.0", c: "#f97316" }] });
      MET.forEach((m, i) => { if (Jr.MT[i] <= 0) return X.plotSet(i, []); const pts = []; for (let p = 5; p <= 13.001; p += 0.1) pts.push([p, Math.min(sol(m, p) * m.M * 1000, Jr.MT[i])]); X.plotSet(i, pts); X.plotSet(4 + i, Jr.J.map((j) => [j.pH, j.eff[i]])); });
    }
    if (code === "flash" && st.fl) { const F = st.fl; CC({ x: "x (ацетон, мол. хувь)", y: "y (уур, мол. хувь)", xr: [0, 1], yr: [0, 1], series: [{ n: `Тэнцвэр, ${PKPA} кПа`, c: "#2563eb" }, { n: "y = x", c: "#94a3b8" }, { n: "Ажлын шугам", c: "#e11d48" }, { n: "Үр дүн", c: "#16a34a" }] }); X.plotSet(0, xyCurve()); X.plotSet(1, [[0, 0], [1, 1]]); X.plotSet(2, [[F.z, F.z], [F.x, F.y]]); X.plotSet(3, [[F.x, F.y]]); }
    if (code === "fsw" && st.fsw) { CC({ x: "Ууршилтын хувь V/F", y: "%", xr: [0, 1], yr: [0, 100], series: [{ n: "Дистиллятын цэвэршил", c: "#2563eb" }, { n: "Ацетоны гарц", c: "#16a34a" }, { n: "Үлдэгдэл дэх ацетон", c: "#dc2626" }], lines: [{ y: 90, n: "90 %", c: "#64748b" }] }); st.fsw.pts.forEach((p, i) => X.plotSet(i, p)); }
    if (code === "bal" && st.bal) { const B = st.bal; CC({ x: "Урсгал", y: "кг / багц" }); X.bars([["Хаягдал ус", B.aq, "#60a5fa"], ["Суурь", B.base, "#93c5fd"], ["NaHSO₃", B.nh, "#fde047"], ["Уусгагч", B.c.Fs, "#fca5a5"], ["Цэвэр ус", B.water, "#16a34a"], ["Лаг", B.cake, "#7c9a6d"], ["Дистиллят", B.F.Vkg, "#0ea5e9"], ["Үлдэгдэл", B.F.Lkg, "#a16207"]]); }
  }
  function conclude(code) {
    if (code === "ghs" && st.ghs) { const G = st.ghs; X.result(`<b>Усан хаягдал: ${G.aq.sig}</b>${G.aq.H.length ? " — " + G.aq.H.map((h) => h[0]).join(", ") : ""}. pH ≤ 2 бол хэт pH-ийн дүрмээр Skin Corr. 1 (буфер багтаамжийг харгалзаж болно); хорт хавдар үүсгэгч Ni, Cr(VI)-ийн нэгдэл ≥ 0.1 % бол Carc. 1A; усны орчны ангилал нийлбэрийн аргаар (энд M = 1, бодитоор SDS-ээс). <b>Уусгагч: ${G.sv.sig}</b> — асах цэг ${fpS(G.fpF)} (Liaw: x·γ·p°(T) = p°(T<sub>асах</sub>), хаалттай савны туршилтаар батална). Хүчиллэг хаягдлыг цианид, гипохлорит, сульфидтэй <b>хэзээ ч холихгүй</b> — HCN, Cl₂, H₂S ялгарна.`); X.step(0); }
    if (code === "red") { const c = cond(), R = st.red && st.red.str === c.str && st.red.cf === c.cf ? st.red : null; if (!R || STR[c.str].m.c6 <= 0) { X.result("Энэ урсгалд Cr(VI) илрээгүй — бууруулалт шаардлагагүй, шууд саармагжуулна."); } else X.result(`<b>Cr(VI) ${nf(R.C0, 0)} → ${R.resm < 0.02 ? "< 0.02" : nf(R.resm, 3)} мг/л</b> (pH 2.5, 30 мин, NaHSO₃ ${nf(R.ex, 1)}× стехиометр, ${nf(R.dose, 1)} кг). 2HCrO₄⁻ + 3HSO₃⁻ + 5H⁺ → 2Cr³⁺ + 3SO₄²⁻ + 5H₂O — онолоор 3.0 кг NaHSO₃/кг Cr. ORP ${nf(R.orp, 0)} мВ ${R.orp <= 250 ? "— бууралт дууссаныг заана" : "— 250 мВ-оос дээш: бууралт дутуу"}. ${R.res <= LIM6 ? "Cr(VI) хязгаарт (0.1 мг/л) орсон → Cr(III)-ыг гидроксидоор тунадасжуулна." : "Хязгаараас их — илүүдлийг 1.3–1.5 болго."} Илүүдэл бисульфит pH < 3-т SO₂ ялгаруулна — сорогч агааржуулалт.`); X.step(1); }
    if (code === "neu" && st.neu) { const N = st.neu, s = STR[N.c.str]; X.result(`<b>pH ${nf(N.S.pH0, 2)} → ${nf(N.pHm, 2)}: ${N.lime ? "шохойн сүү" : "NaOH 50 %"} ${nf(N.dkg, 0)} кг</b> (${nf(N.A.b, 3)} моль OH⁻/л). ΔT<sub>ад</sub> ≈ ${nf(N.dT, 1)} К${N.dT > 20 ? " — <b>хэсэгчлэн тунах, хөргөлт заавал</b> (≤ 45 °C)" : ""}. Лаг ${nf(N.A.ds, 2)} кг/м³ хуурай → ${nf(N.cake, 0)} кг бялуу. Гарах ус: <b>${N.bad.length ? "хэтэрсэн — " + N.bad.join(", ") : "бүх үзүүлэлт хязгаарт"}</b>. ${s.m.c6 > 0 && !N.red ? "<b>Cr(VI)-г эхлээд бууруулаагүй — хромат гидроксидоор тунадасжихгүй!</b> " : ""}${N.c.pH > 9 ? "Шүүсний дараа pH-ийг H₂SO₄-аар 6.5–9 болгож гаргана. " : ""}${N.lime ? "Шохой гипс үүсгэж сульфатыг бууруулна, лаг их боловч сайн шүүгдэнэ." : "NaOH-д Na₂SO₄ ууссан хэвээр — сульфат өндөр."}`); X.step(2); }
    if (code === "jar" && st.jar) { const B = st.jar.best; X.result(`<b>Оновчтой pH ≈ ${nf(B.pH, 1)}</b> (max C/хязгаар = ${nf(B.w, 2)}). Cu ба Cr(III) pH 7.5–9-д, Ni pH ≥ 10-т бүрэн тунадасжина; Zn, Cr(III) амфотер — pH > 10-д Zn(OH)₃⁻, Cr(OH)₄⁻ болж буцаж уусна. ${B.w <= 1 ? "Нэг pH-д бүх хязгаар хангагдана." : "Нэг pH-д бүгдийг хангахгүй — хоёр шатлалт тунадасжуулалт (≈ 8.5, дараа нь ≈ 10.5) эсвэл сульфидын/хелат холбогчийн арга."} Цэгүүд — сав туршилтын ICP хэмжилт; шүүлтийн дараах TSS (${TSS} мг/л) үлдэгдлийг нэмэгдүүлнэ.`); X.step(3); }
    if (code === "flash" && st.fl) { const F = st.fl, fb = flam(F.fpB); X.result(`<b>T = ${nf(F.T, 1)} °C (${PKPA} кПа), дистиллят ${nf(F.ywm, 1)} % ацетон, гарц ${nf(F.rec * 100, 1)} %</b>; үлдэгдэлд ${nf(F.xw, 1)} % үлдэнэ. Нэг шат: ψ = (z − x)/(y − x), y = γ₁x·p₁°/P (Van Laar, Antoine). Дулаан ${nf(F.Q, 0)} кВт·ц. Үлдэгдлийн асах цэг ${fpS(F.fpB)} → ${fb ? fb[0] + " — бохир усанд нийлүүлэхгүй, дахин нэрэх эсвэл шатаах" : "шатамхай биш, ХХХ өндөр — цэвэрлэх байгууламжид зөвшөөрлөөр"}.`); X.step(4); }
    if (code === "fsw" && st.fsw) { const b = st.fsw.b90; X.result(`<b>V/F өсөхөд гарц өсч, цэвэршил буурна.</b> ${b ? `≥ 90 % цэвэршилтэй хамгийн их V/F = ${nf(b.psi, 2)}: гарц ${nf(b.rec, 1)} %, үлдэгдэлд ${nf(b.xw, 1)} % ацетон.` : "Энэ тэжээлээс нэг шатаар 90 %-д хүрэхгүй."} Нэг шатаар цэвэршил ба гарцыг зэрэг хангахгүй — дистиллятыг дахин ууршуулах эсвэл ректификацын багана хэрэглэнэ.`); X.step(4); }
    if (code === "bal" && st.bal) { const B = st.bal; X.result(`<b>Багцын масс баланс хаагдсан:</b> металл ${nf(B.mIn, 2)} кг → лаг ${nf(B.mC, 2)} кг + ус ${nf(B.mW, 4)} кг; ацетон тэжээл = дистиллят + үлдэгдэл. Лаг ${nf(B.cake, 0)} кг ${B.niC >= 0.1 ? "Ni(OH)₂ ≥ 0.1 % → <b>аюултай хаягдал</b>: тусгай зөвшөөрөлтэй байгууллагад манифестаар, эсвэл металл сэргээлтэд" : "— шинжилгээгээр ангилна"}. Гарах усанд SO₄²⁻ ${nf(B.so4, 0)} мг/л${B.so4 > 1000 ? " — бетон хоолойд идэмхий, шохой эсвэл мембраны аргыг авч үз" : ""}.`); X.step(5); }
  }
  /* ---- 3D: асгаралтын тавиур (GHS шошготой савнууд), сав туршилт, 20 л реактор, шүүлтүүр-пресс, уусгагч ууршуулах нэгж, шошго/хяналтын самбар ---- */
  const low = isLow();
  X.add(X.box(1.9, 0.14, 1.7, "#facc15"), -6.65, 0, 1.35);
  const jc = X.add(X.box(0.45, 0.75, 0.3, own(X, "#1d4ed8", { r: 0.5 })), -7.05, 0.14, 1.0); X.add(X.box(0.14, 0.08, 0.08, "#1e3a8a"), -7.05, 0.89, 1.0);
  const can = X.add(X.cyl(0.24, 0.24, 0.7, "#dc2626", { m: 0.6, r: 0.4 }), -6.35, 0.14, 1.7);
  const lbA = X.screen(0.4, 0.4, { px: 256, bg: "#ffffff" }), lbS = X.screen(0.34, 0.34, { px: 256, bg: "#ffffff" }); X.add(lbA.mesh, -7.05, 0.52, 1.153); X.add(lbS.mesh, -6.35, 0.5, 1.945);
  X.tag(jc, "Усан хаягдлын сав (HDPE, хүчлийн тусдаа тавиур)", () => I.onAction("ghs")); X.tag(can, "Хаягдал уусгагчийн сав (газардуулсан)", () => I.onAction("ghs"));
  const JX = -3.0, JZ = 1.45, jx = (i) => JX - 1.25 + i * 0.5;
  X.add(X.box(3.4, 0.22, 1.0, "#e5e7eb"), JX, 0, JZ);
  const jar = new T.Mesh(mergeG([cylG(0.05, 1.12, JX - 1.65, 0.22, JZ - 0.35, 12), cylG(0.05, 1.12, JX + 1.65, 0.22, JZ - 0.35, 12), boxG(3.5, 0.16, 0.8, JX, 1.3, JZ - 0.12), ...[0, 1, 2, 3, 4, 5].map((i) => cylG(0.012, 0.98, jx(i), 0.34, JZ, 8))]), own(X, "#cbd5e1", { m: 0.5, r: 0.35 }));
  X.g.add(jar); X.tag(jar, "Сав туршилтын (jar test) 6 хутгууртай төхөөрөмж", () => I.onAction("jar"));
  const pad = imesh(X, new T.BoxGeometry(0.24, 0.06, 0.02), own(X, "#475569", { m: 0.5 }), 6), sl = imesh(X, cylG(0.17, 1, 0, 0, 0, 20), own(X, "#ffffff", { r: 0.95 }), 6);
  const jv = [0, 1, 2, 3, 4, 5].map((i) => { const v = X.vessel("beaker", { r: 0.19, h: 0.5, color: "#e0f2fe", level: 0.72, op: 0.55 }); X.add(v.g, jx(i), 0.22, JZ); X.label(`pH ${7 + i}`, [jx(i), 0.95, JZ + 0.3]); tint(sl, i, tmpC.set("#7c9a6d")); return v; });
  const jT = jv.map(() => new T.Color()), jC = jv.map(() => new T.Color()), jH = new Float32Array(6), c0 = new T.Color(); let pa = 0;
  for (let i = 0; i < 6; i++) { put(sl, i, jx(i), 0.25, JZ, 1, 0.001, 1); put(pad, i, jx(i), 0.34, JZ, 1, 1, 1, i * 0.4); } sl.instanceMatrix.needsUpdate = pad.instanceMatrix.needsUpdate = true;
  const RX = 0.2, RZ = -0.8;
  X.add(X.box(1.7, 0.18, 1.7, "#334155"), RX, 0, RZ);
  const rv = X.add(tank(X, 0.7, 1.8, "#dbeafe", { flat: 1, op: 0.25, side: 1, r: 0.1, m: 0 }), RX, 0.18, RZ); rv.renderOrder = 3; X.tag(rv, "20 л шилэн реактор (хөргөлтийн хүрэмтэй)", () => I.onAction("neu"));
  const liqM = own(X, "#2dd4bf", { op: 0.8, r: 0.2 }), liq = X.add(new T.Mesh(cylG(0.66, 1.15, 0, 0, 0, 32), liqM), RX, 0.2, RZ); liq.renderOrder = 1;
  const imp = new T.Group(); imp.position.set(RX, 0, RZ); X.g.add(imp); imp.add(new T.Mesh(mergeG([cylG(0.025, 1.6, 0, 0.42, 0, 10), boxG(0.62, 0.05, 0.1, 0, 0.45, 0), boxG(0.1, 0.05, 0.62, 0, 0.45, 0)]), own(X, "#94a3b8", { m: 0.7, r: 0.3 })));
  X.add(X.box(0.34, 0.42, 0.34, "#1f2937"), RX, 1.98, RZ);
  const prb = new T.Mesh(mergeG([cylG(0.03, 1.4, RX + 0.36, 0.55, RZ + 0.22, 10), cylG(0.03, 1.4, RX - 0.36, 0.55, RZ + 0.22, 10), cylG(0.018, 1.3, RX + 0.05, 0.65, RZ + 0.5, 8), cylG(0.055, 0.14, RX + 0.36, 1.95, RZ + 0.22, 12), cylG(0.055, 0.14, RX - 0.36, 1.95, RZ + 0.22, 12)]), own(X, "#0f172a", { r: 0.4 }));
  X.g.add(prb); X.tag(prb, "pH, ORP электрод ба термометр", null);
  X.add(X.bottle({ color: "#e0f2fe", label: "NaOH 50 %", h: 0.85, r: 0.2 }), 1.55, 0, -0.15); X.add(X.bottle({ color: "#fef9c3", label: "NaHSO₃", h: 0.85, r: 0.2 }), 1.55, 0, -1.45);
  const pmp = new T.Mesh(mergeG([boxG(0.28, 0.26, 0.3, 1.12, 0, -0.15), boxG(0.28, 0.26, 0.3, 1.12, 0, -1.45)]), own(X, "#0369a1", { r: 0.4 })); X.g.add(pmp); X.tag(pmp, "Тунгийн насос (NaOH / NaHSO₃)", () => I.onAction("neu"));
  const NPR = low ? 300 : 800, pp = new Float32Array(NPR * 3), pG = new T.BufferGeometry(); pG.setAttribute("position", new T.BufferAttribute(pp, 3)); pG.setDrawRange(0, 0);
  const pM = new T.PointsMaterial({ color: X.col("#86efac"), size: 0.05, transparent: true, opacity: 0.85, depthWrite: false }), pts = new T.Points(pG, pM); pts.frustumCulled = false; pts.renderOrder = 2; X.g.add(pts);
  const pr2 = rng(11), prR = new Float32Array(NPR), prT = new Float32Array(NPR), prY = new Float32Array(NPR); let nVis = 0;
  for (let i = 0; i < NPR; i++) { prR[i] = 0.08 + 0.52 * Math.sqrt(pr2()); prT[i] = pr2() * TAU; prY[i] = 0.28 + pr2(); pp[i * 3] = RX + prR[i] * Math.cos(prT[i]); pp[i * 3 + 1] = prY[i]; pp[i * 3 + 2] = RZ + prR[i] * Math.sin(prT[i]); }
  const setPrec = (v) => { nVis = Math.floor(NPR * clamp(v, 0, 1)); pG.setDrawRange(0, nVis); };
  const FX = 2.7, FZ = -0.95;
  const fpr = new T.Mesh(mergeG([boxG(1.75, 0.14, 0.9, FX, 0, FZ), boxG(0.18, 0.95, 0.9, FX - 0.82, 0.14, FZ), boxG(0.18, 0.95, 0.9, FX + 0.82, 0.14, FZ), pipeG([[FX - 0.82, 0.98, FZ - 0.32], [FX + 0.82, 0.98, FZ - 0.32]], 0.035), pipeG([[FX - 0.82, 0.98, FZ + 0.32], [FX + 0.82, 0.98, FZ + 0.32]], 0.035), boxG(1.2, 0.2, 0.55, FX, 0, -0.1)]), own(X, "#475569", { m: 0.5 }));
  X.g.add(fpr); X.tag(fpr, "Лабораторийн шүүлтүүр-пресс (лагийн бялуу)", () => I.onAction("bal"));
  const plates = imesh(X, new T.BoxGeometry(0.11, 0.72, 0.74), own(X, "#e2e8f0", { r: 0.7 }), 9); for (let i = 0; i < 9; i++) put(plates, i, FX - 0.6 + i * 0.15, 0.56, FZ); plates.instanceMatrix.needsUpdate = true;
  const cakeM = own(X, "#7c9a6d", { r: 0.95 }), cake = X.add(new T.Mesh(boxG(1.08, 1, 0.47), cakeM), FX, 0.2, -0.1); cake.scale.y = 0.001;
  const fd = X.add(tank(X, 0.3, 1.0, "#b91c1c", { m: 0.5, r: 0.4 }), 4.2, 0, 1.4); X.tag(fd, "Хаягдал уусгагчийн тэжээлийн сав (газардуулсан, N₂ хамгаалалттай)", () => I.onAction("flash"));
  const fpm = X.add(X.box(0.36, 0.3, 0.32, "#0f766e"), 4.9, 0.75, 1.4); X.tag(fpm, "Тэжээлийн насос (Ex d)", null);
  const he = new T.Mesh(new T.CylinderGeometry(0.15, 0.15, 1.0, 20), own(X, "#a8a29e", { m: 0.6 })); he.rotation.z = Math.PI / 2; X.add(he, 5.6, 0.9, 0.7); X.tag(he, "Уурын халаагч (ил гал, цахилгаан спиральгүй)", null);
  const fdr = X.add(tank(X, 0.32, 1.7, "#cbd5e1", { m: 0.6, r: 0.35 }), 6.4, 0.3, -0.6); X.tag(fdr, "Ууршуулах сепаратор (flash drum)", () => I.onAction("flash"));
  const co = new T.Mesh(new T.CylinderGeometry(0.12, 0.12, 1.2, 20), own(X, "#94a3b8", { m: 0.6 })); co.rotation.x = Math.PI / 2; X.add(co, 7.25, 2.2, -0.5); X.tag(co, "Конденсатор (хөргөх ус)", null);
  const dr = X.add(tank(X, 0.22, 0.7, "#e0f2fe", { op: 0.35, side: 1, r: 0.1, m: 0 }), 7.25, 0, 0.6); dr.renderOrder = 3; X.tag(dr, "Сэргээсэн уусгагчийн хүлээн авагч", () => I.onAction("fsw"));
  const dl = X.add(new T.Mesh(cylG(0.19, 1, 0, 0, 0, 20), own(X, "#bae6fd", { op: 0.75, r: 0.1 })), 7.25, 0.07, 0.6); dl.scale.y = 0.001;
  const br = X.add(tank(X, 0.24, 0.6, "#78716c", { m: 0.5 }), 5.4, 0, -1.9); X.tag(br, "Нэрэлтийн үлдэгдлийн сав", null);
  X.g.add(new T.Mesh(mergeG([boxG(0.3, 0.75, 0.3, 4.9, 0, 1.4), boxG(0.12, 0.75, 0.3, 5.25, 0, 0.7), boxG(0.12, 0.75, 0.3, 5.95, 0, 0.7), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => cylG(0.03, 0.4, 6.4 + a * 0.2, 0, -0.6 + b * 0.2, 8)), cylG(0.035, 2.1, 7.25, 0, -0.5, 8)]), own(X, "#475569", { m: 0.5 })));
  const PG = [[[4.2, 1.0, 1.4], [4.2, 1.15, 1.4], [4.9, 1.15, 1.4], [4.9, 1.05, 1.4]], [[4.9, 0.9, 1.24], [4.9, 0.9, 0.7], [5.1, 0.9, 0.7]], [[6.1, 0.9, 0.7], [6.4, 0.9, 0.7], [6.4, 0.9, -0.28]],
    [[6.4, 2.0, -0.6], [6.4, 2.2, -0.6], [6.4, 2.2, -1.25], [7.25, 2.2, -1.25], [7.25, 2.2, -1.1]], [[7.25, 2.2, 0.1], [7.25, 2.2, 0.6], [7.25, 0.72, 0.6]], [[6.4, 0.3, -0.6], [6.4, 0.15, -0.6], [6.4, 0.15, -1.9], [5.64, 0.15, -1.9]]];
  X.g.add(new T.Mesh(mergeG([...PG.map((g) => pipeG(g, 0.05)), pipeG([[1.12, 0.26, -0.15], [1.12, 1.9, -0.15], [RX + 0.25, 1.9, RZ + 0.4]], 0.02, 6), pipeG([[1.12, 0.26, -1.45], [1.12, 1.9, -1.45], [RX + 0.25, 1.9, RZ - 0.4]], 0.02, 6)]), own(X, "#9ca3af", { m: 0.55, r: 0.4 })));
  const gnd = pipe(X, [[4.5, 0.12, 1.4], [4.55, 0.03, 2.25], [3.85, 0.03, 2.25]], 0.015, "#84cc16", { m: 0.2 }); X.add(X.box(0.32, 0.06, 0.1, "#b45309"), 3.7, 0, 2.25); X.tag(gnd, "Газардуулга ба холболт (статик цэнэгээс)", null);
  const fF = flow(X, [[4.2, 0.5, 1.4], [4.2, 1.15, 1.4], [4.9, 1.15, 1.4], [4.9, 0.9, 1.4], [4.9, 0.9, 0.7], [6.4, 0.9, 0.7], [6.4, 0.9, -0.6]], low ? 50 : 110, "#fbbf24", { size: 0.07, w: 0.05 });
  const fV = flow(X, [[6.4, 1.3, -0.6], [6.4, 2.2, -0.6], [6.4, 2.2, -1.25], [7.25, 2.2, -1.25], [7.25, 2.2, 0.6], [7.25, 0.3, 0.6]], low ? 50 : 110, "#e0f2fe", { size: 0.07, w: 0.05 });
  const fB = flow(X, [[6.4, 0.7, -0.6], [6.4, 0.15, -0.6], [6.4, 0.15, -1.9], [5.4, 0.15, -1.9], [5.4, 0.3, -1.9]], low ? 30 : 70, "#a16207", { size: 0.07, w: 0.05 });
  let psiV = 0.4;
  const bd = stand(X, 4.6, 2.4, 1.05, { px: 1024 }); X.add(bd.g, -3.4, 0, -2.95);
  function glyph(c, x, y, r, code) {
    c.fillStyle = c.strokeStyle = "#111827"; c.lineWidth = Math.max(3, r * 0.14); c.beginPath();
    if (code === "GHS02") { c.moveTo(x, y - r); c.bezierCurveTo(x + 0.8 * r, y - 0.2 * r, x + 0.7 * r, y + 0.6 * r, x, y + 0.6 * r); c.bezierCurveTo(x - 0.7 * r, y + 0.6 * r, x - 0.8 * r, y - 0.1 * r, x, y - r); c.fill(); c.fillRect(x - 0.8 * r, y + 0.72 * r, 1.6 * r, 0.16 * r); }
    else if (code === "GHS05") { c.fillRect(x - 0.75 * r, y - 0.8 * r, 0.35 * r, 0.6 * r); c.fillRect(x + 0.3 * r, y - 0.8 * r, 0.35 * r, 0.6 * r); c.arc(x - 0.57 * r, y + 0.05 * r, 0.1 * r, 0, TAU); c.fill(); c.beginPath(); c.arc(x + 0.47 * r, y + 0.05 * r, 0.1 * r, 0, TAU); c.fill(); c.fillRect(x - 0.9 * r, y + 0.5 * r, 0.7 * r, 0.22 * r); c.fillRect(x + 0.15 * r, y + 0.5 * r, 0.75 * r, 0.22 * r); }
    else if (code === "GHS07") { c.fillRect(x - 0.12 * r, y - 0.85 * r, 0.24 * r, 1.15 * r); c.arc(x, y + 0.62 * r, 0.15 * r, 0, TAU); c.fill(); }
    else if (code === "GHS08") { c.arc(x, y - 0.6 * r, 0.25 * r, 0, TAU); c.fill(); c.beginPath(); c.moveTo(x - 0.55 * r, y + 0.85 * r); c.lineTo(x - 0.45 * r, y - 0.25 * r); c.lineTo(x + 0.45 * r, y - 0.25 * r); c.lineTo(x + 0.55 * r, y + 0.85 * r); c.fill(); c.fillStyle = "#ffffff"; c.beginPath(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5, q = k % 2 ? 0.1 * r : 0.25 * r; c.lineTo(x + q * Math.sin(a), y + 0.25 * r - q * Math.cos(a)); } c.fill(); }
    else { c.moveTo(x - 0.6 * r, y + 0.1 * r); c.lineTo(x - 0.6 * r, y - 0.8 * r); c.moveTo(x - 0.6 * r, y - 0.5 * r); c.lineTo(x - 0.95 * r, y - 0.8 * r); c.moveTo(x - 0.6 * r, y - 0.4 * r); c.lineTo(x - 0.25 * r, y - 0.75 * r); c.moveTo(x - r, y + 0.1 * r); c.lineTo(x + 0.9 * r, y + 0.1 * r); c.stroke(); c.beginPath(); c.ellipse(x + 0.3 * r, y + 0.5 * r, 0.45 * r, 0.18 * r, 0, 0, TAU); c.fill(); }
  }
  function diamond(c, x, y, s, code) { c.save(); c.translate(x, y); c.rotate(Math.PI / 4); c.fillStyle = "#ffffff"; c.fillRect(-s / 2, -s / 2, s, s); c.lineWidth = Math.max(4, s * 0.08); c.strokeStyle = "#dc2626"; c.strokeRect(-s / 2, -s / 2, s, s); c.restore(); glyph(c, x, y, s * 0.4, code); }
  function drawMini(scr, L) { scr.set((c, W, H) => { c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, H); if (!L) { txt(c, "Ангилаагүй", W / 2, H / 2, { px: 28, a: "center", c: "#64748b", max: W - 20 }); return; } if (!L.pics.length) { txt(c, L.H.length ? L.H[0][0] : "—", W / 2, H / 2, { px: 34, a: "center", c: "#111827", max: W - 20 }); return; } L.pics.slice(0, 4).forEach((p, i) => diamond(c, L.pics.length === 1 ? W / 2 : 70 + (i % 2) * 116, L.pics.length <= 2 ? H / 2 : 70 + ((i / 2) | 0) * 116, L.pics.length === 1 ? 140 : 76, p)); }); }
  function labCol(c, x, w, H, title, L, sub) {
    c.fillStyle = "#111827"; c.fillRect(x, 52, w, H - 60); txt(c, title, x + 10, 72, { px: 20, max: w - 20, c: "#fca5a5" });
    if (!L) { txt(c, "Ангилаагүй — «GHS ангилал» дарна уу", x + 10, 110, { px: 17, max: w - 20, c: "#94a3b8" }); return; }
    txt(c, sub, x + 10, 100, { px: 16, max: w - 20, c: "#94a3b8" }); txt(c, L.sig, x + 10, 132, { px: 26, max: w - 20, c: L.sig === "АЮУЛТАЙ" ? "#f87171" : L.sig === "—" ? "#94a3b8" : "#fbbf24" });
    L.pics.forEach((p, i) => { const cx = x + 52 + i * 88; if (cx > x + w - 40) return; diamond(c, cx, 196, 62, p); txt(c, PIC[p], cx, 252, { px: 16, a: "center", max: 86, c: "#e2e8f0" }); });
    L.H.forEach((h, i) => { const y = 286 + i * 27; if (y < H - 12) txt(c, `${h[0]} ${HT[h[0]]}`, x + 10, y, { px: 17, w: 600, max: w - 20, c: "#e2e8f0" }); });
  }
  function drawBoard() {
    const G = st.ghs, N = st.neu, F = st.fl;
    bd.scr.set((c, W, H) => {
      c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H); c.fillStyle = "#7f1d1d"; c.fillRect(0, 0, W, 44); txt(c, "Хаягдлын GHS шошго ба процессын хяналт", 16, 23, { px: 24, max: W - 32, c: "#fff1f2" });
      labCol(c, 12, 400, H, "Усан хаягдал", G && G.aq, G ? `${STR[G.c.str].n} ×${nf(G.c.cf, 2)}` : ""); labCol(c, 420, 286, H, "Хаягдал уусгагч", G && G.sv, G ? `ацетон ${nf(G.c.zs, 0)} %, асах цэг ${fpS(G.fpF)}` : "");
      const x0 = 714, wv = W - x0 - 12; c.fillStyle = "#0f172a"; c.fillRect(x0, 52, wv, H - 60); txt(c, "Процессын хяналт", x0 + 10, 72, { px: 20, max: wv - 20, c: "#93c5fd" });
      [["pH (реактор)", nf(live.pH, 2)], ["T", `${nf(live.T, 1)} °C`], ["ORP", live.orp ? `${nf(live.orp, 0)} мВ` : "—"], ["Суурийн тун", N ? `${nf(N.dkg, 0)} кг` : "—"], ["Лагийн бялуу", N ? `${nf(N.cake, 0)} кг` : "—"],
        ["Гарах ус", N ? (N.bad.length ? "ХЭТЭРСЭН" : "ХЯЗГААРТ") : "—", N ? (N.bad.length ? "#fca5a5" : "#86efac") : null], ["Flash T", F ? `${nf(F.T, 1)} °C` : "—"], ["Дистиллят", F ? `${nf(F.ywm, 1)} %` : "—"], ["Гарц", F ? `${nf(F.rec * 100, 1)} %` : "—"]]
        .forEach((q, i) => { const y = 110 + i * 46; txt(c, q[0], x0 + 10, y, { px: 17, w: 600, max: wv * 0.5, c: "#94a3b8" }); txt(c, q[1], x0 + wv - 10, y, { px: 20, max: wv * 0.48, a: "right", c: q[2] || "#e2e8f0" }); });
    });
  }
  function rawRx(c) { return { str: c.str, cf: c.cf, col: STR[c.str].col, pc: "#86efac", prec: 0, pH: pHof(comp(c, null), 0), T: 20, orp: 0 }; }
  function vis() {
    const c = cond(), rx = st.rx && st.rx.str === c.str && st.rx.cf === c.cf ? st.rx : rawRx(c);
    liqM.color.set(rx.col); pM.color.set(rx.pc); setPrec(rx.prec); live.pH = rx.pH; live.T = rx.T; live.orp = rx.orp;
    for (let i = 0; i < 6; i++) { const j = st.jar ? st.jar.J[i] : null; jH[i] = j ? j.h : 0; put(sl, i, jx(i), 0.25, JZ, 1, Math.max(0.001, jH[i]), 1); jv[i].setColor(j ? j.sup : "#e0f2fe", 0.55); if (j) tint(sl, i, tmpC.set(j.sc)); }
    sl.instanceMatrix.needsUpdate = true;
    const Fl = st.fl; dl.scale.y = Fl ? clamp(Fl.Vkg / Fl.c.Fs, 0.02, 1) * 0.6 : 0.001; psiV = Fl ? Fl.psi : +P.psi || 0.4;
    if (st.neu) { cake.scale.y = clamp(st.neu.cake / (st.neu.c.Vw * 80), 0.03, 1) * 0.3; cakeM.color.set(st.neu.sh); } else cake.scale.y = 0.001;
    if (labV !== st.labV) { labV = st.labV; drawMini(lbA, st.ghs && st.ghs.aq); drawMini(lbS, st.ghs && st.ghs.sv); }
    drawBoard();
  }
  function startAnim(k) {
    if (k === "neu" && st.neu) { anim = { k, t: 0, dur: 4 }; jT[0].copy(c0); jC[0].set(st.rx.col); }
    else if (k === "red" && st.red && st.rx) { anim = { k, t: 0, dur: 2.5, o0: 560 }; jT[0].copy(c0); jC[0].set(st.rx.col); }
    else if (k === "jar" && st.jar) { anim = { k, t: 0, dur: 3.6 }; st.jar.J.forEach((j, i) => { jT[i].set(j.sc).lerp(tmpC.set(j.sup), 0.35); jC[i].set(j.sup); tint(sl, i, tmpC.set(j.sc)); }); }
  }
  const I = {
    title: "Химийн хаягдлын менежмент: GHS ангилал, Cr(VI) бууруулалт, хүнд металлын гидроксидын тунадасжуулалт, уусгагч сэргээх",
    goal: "Үйлдвэрийн химийн хаягдлыг <b>GHS-ээр ангилж</b> (хэт pH, CMR-ийн концентрацын хязгаар, усны орчны нийлбэрийн арга, асах цэг) шошголох; <b>Cr(VI)-г бисульфитээр бууруулах</b>; <b>саармагжуулалтын титрлэлтийн муруй</b>, суурийн тун, адиабат халалтыг тооцох; <b>сав туршилтаар pH–уусах чанарын диаграмм</b> байгуулж амфотер металлын оновчтой pH-ийг олох; хаягдал ацетоныг <b>нэг шатлалт ууршуулалтаар</b> (flash) сэргээж цэвэршил–гарцын харьцааг үнэлэх; багцын <b>масс баланс</b> ба гарах урсгалын ангиллыг гаргах.",
    kit: ["Хаягдлын дээж: HDPE сав, хүчил ба уусгагчийн тусдаа асгаралтын тавиур", "pH/ORP электрод, термометр, тунгийн насос (NaOH, NaHSO₃)", "Сав туршилтын (jar test) 6 хутгууртай төхөөрөмж", "20 л шилэн реактор, хутгуур, хөргөлтийн хүрэм", "Лабораторийн шүүлтүүр-пресс", "ICP-OES (металл), DPC фотометр (Cr(VI))", "Ууршуулах нэгж: насос, уурын халаагч, сепаратор, конденсатор, хүлээн авагч; газардуулга, N₂"],
    theory: "<p><b>GHS холимгийн ангилал:</b> pH ≤ 2 эсвэл ≥ 11.5 → Skin Corr. 1 (H314); Carc./Muta. 1 ≥ 0.1 %, Repr. 1 ≥ 0.3 %, мэдрэгшүүлэгч ≥ 0.1 % (ерөнхий хязгаар); усны орчин: ΣM·C ≥ 25 % → Chronic 1, 10·Σ → Chronic 2, 100·Σ → Chronic 3. Шатамхай шингэн: асах цэг &lt; 23 °C → H225, 23–60 °C → H226. Холимгийн асах цэг (Liaw): x₁γ₁p₁°(T) = p₁°(T<sub>асах,1</sub>).</p>" +
      "<p><b>Cr(VI) бууруулалт</b> (pH 2–3): 2HCrO₄⁻ + 3HSO₃⁻ + 5H⁺ → 2Cr³⁺ + 3SO₄²⁻ + 5H₂O; онолын тун 3.0 кг NaHSO₃/кг Cr; дуусгаврыг ORP (≈ 250 мВ) ба DPC-ээр хянана.</p>" +
      "<p><b>Гидроксидын тунадас:</b> M<sup>z+</sup> + zOH⁻ → M(OH)<sub>z</sub>↓; S(pH) = K<sub>sp</sub>/[OH⁻]<sup>z</sup> + K₀ + K₁[OH⁻] + K₂[OH⁻]² (катион, саармаг ба анион гидроксо комплекс; Zn, Cr(III) амфотер). Үлдэгдэл = min(S, C₀) + TSS·(металлын хувь лагт). pH-ийг цэнэгийн балансаар: [H⁺] + [Na⁺] + Σz[M] = [OH⁻] + [HSO₄⁻] + 2[SO₄²⁻]. Адиабат халалт ΔT ≈ 57 кЖ/моль·n<sub>OH</sub>/(m·c<sub>p</sub>). Тогтмолууд — шинэхэн тунадасны сургалтын ойролцоо утга. Гаргах усны жишээ хязгаар: Cu 0.5, Ni 0.5, Zn 1.0, Cr нийт 1.0, Cr(VI) 0.1 мг/л, pH 6.5–9.</p>" +
      "<p><b>Нэг шатлалт ууршуулалт:</b> ψ = V/F = (z − x)/(y − x), y = γ₁x·p₁°(T)/P; γ — Van Laar (A₁₂ ≈ 2.10, A₂₁ ≈ 1.56), p° — Antoine; P = 86 кПа (Улаанбаатар). Q = F·c<sub>p</sub>(T − 20) + V·ΔH<sub>v</sub>.</p>",
    safety: "<b>Хүчиллэг хаягдлыг цианид, гипохлорит, сульфидтэй хаягдалтай хэзээ ч бүү холь</b> — HCN, Cl₂, H₂S ялгарна: тусгаарлан хадгалж, нийцлийн хүснэгтээр шалгана. <b>Cr(VI)</b> ба никелийн нэгдэл хорт хавдар үүсгэгч: нитрил бээлий, нүүрний хаалт, аэрозольгүй ажиллагаа, лаг/тоосонд P3 амьсгалын хамгаалалт; Cr(VI)-г заавал эхлээд бууруулна, бисульфитийн илүүдэл SO₂ ялгаруулна — сорогч агааржуулалт. <b>Саармагжуулалт экзотерм:</b> 50 % NaOH-ийг бага багаар, хутгалттай, хөргөлттэй, T ≤ 45 °C хяналттай нэмнэ. <b>Уусгагч:</b> газардуулга ба холболт, N₂ хамгаалалт, Ex зэрэглэлтэй төхөөрөмж, ил гал/оч хориотой; үлдэгдлийг хуурай болтол нэрэхгүй. Аюултай хаягдлыг тусгай зөвшөөрөлтэй байгууллагад манифестаар шилжүүлнэ.",
    steps: ["Хаягдлын урсгалыг GHS-ээр ангилж шошголно", "Cr(VI)-г NaHSO₃-аар Cr(III) болгож бууруулна (ORP)", "Саармагжуулж гидроксидыг тунадасжуулна (тун, ΔT)", "Сав туршилтаар pH–уусах чанарын диаграмм байгуулна", "Хаягдал уусгагчийг нэг шатлалт ууршуулалтаар сэргээнэ", "Масс баланс ба гарах урсгалын ангиллыг гаргана"],
    params: [
      { k: "str", n: "Хаягдлын урсгал", opts: [["plat", "Гальваникийн угаалгын ус"], ["cr6", "Хромат пассиваци (Cr(VI))"], ["acid", "Цайрдах цехийн хаягдал хүчил"]], v: "plat" },
      { k: "cf", n: "Концентрацын үржүүлэгч", u: "×", min: 0.25, max: 4, step: 0.25, v: 1 },
      { k: "Vw", n: "Багцын эзэлхүүн", u: "м³", min: 1, max: 20, step: 1, v: 8 },
      { k: "base", n: "Саармагжуулагч", opts: [["naoh", "NaOH 50 %"], ["lime", "Шохойн сүү Ca(OH)₂ 10 %"]], v: "naoh" },
      { k: "pH", n: "Тунадасжуулах pH", u: "", min: 6, max: 12, step: 0.1, v: 9.5 },
      { k: "ex", n: "NaHSO₃ илүүдэл", u: "× стехиом.", min: 0.5, max: 2, step: 0.1, v: 1.4 },
      { k: "zs", n: "Уусгагч дахь ацетон", u: "масс %", min: 10, max: 90, step: 1, v: 60 },
      { k: "psi", n: "Ууршилтын хувь V/F", u: "", min: 0.05, max: 0.95, step: 0.05, v: 0.4 },
      { k: "Fs", n: "Хаягдал уусгагч", u: "кг", min: 100, max: 2000, step: 50, v: 600 },
    ],
    actions: [{ k: "ghs", n: "GHS ангилал", pri: true, icon: "tag" }, { k: "red", n: "Cr(VI) бууруулах", icon: "drop" }, { k: "neu", n: "Саармагжуулах", icon: "flask" }, { k: "jar", n: "Сав туршилт (pH 7–12)", icon: "eye" }, { k: "flash", n: "Уусгагч ууршуулах", icon: "fire" }, { k: "fsw", n: "V/F хайлт", icon: "shuffle" }, { k: "bal", n: "Масс баланс", icon: "board" }],
    chart: { x: "pH", y: "Уусмал дахь металл, мг/л", type: "line", logy: true, series: MET.map((m) => ({ n: m.n, c: m.c })) },
    cols: ["Үе шат", "Нөхцөл", "Үр дүн 1", "Үр дүн 2", "Тайлбар"],
    view: { pos: [0, 7.6, 15.4], target: [0, 1.0, -0.4] },
    reset() { seed = newSeed(); fresh(); anim = null; X.plotClear(); X.result(null); labV = -1; dirty = true; },
    onParam() { dirty = true; },
    onAction(k) { if (!CODES.includes(k)) return; anim = null; c0.copy(liqM.color); if (!apply([k, cond()], false)) return; chart(k); conclude(k); vis(); startAnim(k); },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); imp.rotation.y += dt * 5;
      if (nVis > 0) { for (let i = 0; i < nVis; i++) { prT[i] += dt * (1.1 + 0.25 / (prR[i] + 0.1)); const a = prT[i]; pp[i * 3] = RX + prR[i] * Math.cos(a); pp[i * 3 + 1] = prY[i] + 0.04 * Math.sin(a * 2 + i); pp[i * 3 + 2] = RZ + prR[i] * Math.sin(a); } pG.attributes.position.needsUpdate = true; }
      let w = 0.5;
      if (anim) {
        anim.t += dt; const f = clamp(anim.t / anim.dur, 0, 1);
        if (anim.k === "neu") { const N = st.neu; liqM.color.copy(jT[0]).lerp(jC[0], f); setPrec(f * st.rx.prec); live.pH = interp(N.S.bs, N.S.pz, f * N.A.b); live.T = 20 + N.dT * f; }
        else if (anim.k === "red") { liqM.color.copy(jT[0]).lerp(jC[0], f); live.orp = lerp(anim.o0, st.rx.orp, f); live.pH = 2.5; }
        else if (anim.k === "jar") { const u = anim.t, sg = clamp((u - 1.4) / 2.2, 0, 1), sm = sg * sg * (3 - 2 * sg); w = u < 0.7 ? 14 : u < 1.4 ? 4 : 0;
          for (let i = 0; i < 6; i++) { put(sl, i, jx(i), 0.25, JZ, 1, Math.max(0.001, jH[i] * sm), 1); jv[i].liquid.material.color.copy(jT[i]).lerp(jC[i], sm); jv[i].surface.material.color.copy(jv[i].liquid.material.color); } sl.instanceMatrix.needsUpdate = true; }
        if (f >= 1) { anim = null; dirty = true; } else if (g8(dt)) drawBoard();
      }
      pa += dt * w; for (let i = 0; i < 6; i++) put(pad, i, jx(i), 0.34, JZ, 1, 1, 1, pa + i * 0.4); pad.instanceMatrix.needsUpdate = true;
      fF.upd(dt, 0.7); fV.upd(dt, 0.4 + 1.2 * psiV); fB.upd(dt, 0.3 + 0.9 * (1 - psiV));
      if (dirty && !anim && g8(dt)) { dirty = false; vis(); }
    },
    read() { const N = st.neu, F = st.fl; return [["pH (реактор)", nf(live.pH, 2), ""], ["T", nf(live.T, 1), "°C"], ["ORP", live.orp ? nf(live.orp, 0) : "—", "мВ"], ["Суурийн тун", N ? nf(N.dkg, 0) : "—", "кг"], ["Лагийн бялуу", N ? nf(N.cake, 0) : "—", "кг"], ["Flash T", F ? nf(F.T, 1) : "—", "°C"], ["Дистиллятын цэвэршил", F ? nf(F.ywm, 1) : "—", "% ацетон"]]; },
    busy: () => !!anim,
    snap: () => ({ seed, log: log.map((e) => [e[0], Object.assign({}, e[1])]) }),
    load(s) {
      if (!s) return; const ns = (+s.seed >>> 0) || seed, L2 = Array.isArray(s.log) ? s.log.slice(0, 80).filter((e) => Array.isArray(e) && CODES.includes(e[0])) : [];
      const same = ns === seed && log.length <= L2.length && log.every((e, i) => JSON.stringify(e) === JSON.stringify([L2[i][0], clean(L2[i][1])]));
      if (!same) { seed = ns; fresh(); }
      for (let i = log.length; i < L2.length; i++) apply([L2[i][0], L2[i][1]], true);
      anim = null; dirty = true;
    },
    dispose() { pG.dispose(); pM.dispose(); },
  };
  fresh();
  return I;
};
L.sim("cproc", (X, mode, sub) => { const cc = X.chartCfg; X.chartCfg = (o) => { if (o && o.series) X.bars(null); return cc(o); }; return (M[mode] || M.raw)(X, sub); });
})();
