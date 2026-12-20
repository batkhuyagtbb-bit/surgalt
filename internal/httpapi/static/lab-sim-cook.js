/* surgalt.mn — лабораторийн хөдөлгүүр «cook»: хоол үйлдвэрлэл, үйлчилгээний технологи (ангилал catering) — 9 горим.
   prep    — анхан шатны боловсруулалт: 5 кг багцыг хутга / хальслагч / үрэлтийн машинаар хальслах (эллипсоидын геометрээр хальсны зузаан →
             хаягдал, улирлын гэмтэл, машины хугацааны оновч), жорын эмхтгэлийн нормтой тулгах; хэрчих хэлбэр (брюнуаз, шоо, жульен, батонне,
             пайзан), ур чадвар ба тэгшлэлтээр хэмжээний SD/CV, хүлцэл, Фурьегийн t ∝ s²/n-ээр болох хугацааны зөрүү, ашиглах хаягдал
   heat    — шарах: махны 1D дулаан дамжуулал (тогоо/гриль контакт, конвекцийн пийшин), тогооны дулаан багтаамж ба халаагч, гадаргуугийн
             ууршилт (100 °C-ийн тавцан) ба Майярын шаржилт, эргүүлэх давтамж, мэдрэгчийн байрлал, амраах үеийн carryover, шүүсний алдагдал, саарал бүс
   recipe  — жор масштаблах: хувиргах коэффициент, аяга/халбагыг массад шилжүүлэх, тогооны диаметрээр ууршилт (масштаблагддаггүй), давсны
             эцсийн %, өтгөрүүлэгчийн хүч, орц орлуулах (тос, өтгөрүүлэгч, шөлний хуурай холимгийн давс), тогоо дүүргэлт, туршилтын чаналт ба засвар
   card    — технологийн карт (ГОСТ 31987/31988-ын жишгээр): бүтээгдэхүүн бүрийн хүйтэн боловсруулалтын хаягдал, дулааны алдагдал → брутто,
             нетто, гарц; хяналтын боловсруулалтаар бодит алдагдлыг хэмжиж картыг засах, порцын гарцын хазайлт
   yield   — гарцын тест (butcher's yield test): худалдан авсан масс → яс, өөх, ашиглах тайрдас → шарах алдагдал → зүсэх алдагдал, гарц %,
             ашиглах кг-ийн өртөг, өртгийн коэффициент, порцын өртөг ба хоолны өртгийн %-иар цэсийн үнэ; порцлох хэрэгслийн хазайлтын жилийн зардал
   sens    — хэрэглэгчийн гедоник тест (9 оноо, ISO 11136): Уильямсын Латин квадрат, 3 оронтой код, хоёр хүчин зүйлийн ANOVA, Фишерийн LSD;
             JAR хэмжүүрийн торгуулийн шинжилгээ (ASTM MNL 63), сургагдсан багийн профиль (ISO 13299) ≠ fqa.sens (ялгах тест)
   equip   — комби пийшин: GN 1/1 тавиурын ачаалал, горим (конвекц, уур, комби), камерын дулааны тэнцэл ба халаагчийн чадал, давхарга бүрийн
             голын T, урьдчилан халаалт, багцын хугацаа, кг/цаг, порц/цаг, энергийн үр ашиг (ASTM F2861-ийн жишгээр), шаардлагатай пийшингийн тоо
   hyg     — ариутгах уусмал (NaOCl, QAC): тун, туршилтын цаас, HOCl-ийн хувь (pKa(T), Morris), ээлжийн туршид идэвх буурах; болгосон хоолыг
             2 үет хөргөх (57→21 °C ≤ 2 ц, → 5 °C ≤ 6 ц): цилиндр/хавтгай 1D загвар, мөсөн банн, мөсөн саваа, гүехэн сав, шоков хөргөгч, хутгах
   service — ресторан: үдийн цайны 3 цагийн дискрет үзэгдлийн загвар — ирэлтийн оргил, бүлгийн хэмжээ, ширээний бүтэц, суулгах дүрэм,
             тэвчээр (орхих), гал тогооны M/G/c дараалал, ширээ эргэлт, суудлын ачаалал, RevPASH, Литтлийн хууль
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм (тоног төхөөрөмжийг масштабтай загвараар), тооцоо SI ба мэргэжлийн нэгжээр.
   Тоон хэм хэмжээ, коэффициент — сургалтын утга. Кадр бүрд геометр, материал үүсгэхгүй; канвас ≤ 10 Гц; санамсаргүй тоо — зөвхөн
   seed-тэй mulberry32 (snap()/load()-д хадгална). */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const num = (v, a, b, d) => clamp(fin(+v, d), a, b);
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const grp = (v) => Number.isFinite(v) ? String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, " ") : "—";
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const pk = (o, k, d) => has(o, String(k)) ? String(k) : d;
const sum = (a) => { let s = 0; for (const v of a) s += v; return s; };
const mean = (a) => a.length ? sum(a) / a.length : 0;
const sdev = (a) => { if (a.length < 2) return 0; const m = mean(a); let s = 0; for (const v of a) s += (v - m) ** 2; return Math.sqrt(s / (a.length - 1)); };
const ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
const isLow = () => innerWidth < 760 || (navigator.deviceMemory || 8) < 4;
const arr = (v, n, a, b, d) => { const o = new Float64Array(n); const ok = Array.isArray(v) && v.length === n; for (let i = 0; i < n; i++) o[i] = ok ? num(v[i], a, b, d) : d; return o; };
// seed-тэй санамсаргүй тоо (mulberry32); f.g() — стандарт хэвийн
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  return f;
}
const newSeed = () => ((Math.random() * 2 ** 31) >>> 0) || 1;
const seedOf = (v, d) => { const s = +v >>> 0; return s || d; };
// гамма функцийн лог (Ланцош), бүрэн бус бета (Numerical Recipes) → F ба t тархалтын p утга
// ханасан уурын нягт ρ_v(T) = p_s·M/(R·T), кг/м³; p_s — Магнусын томьёо (Па)
const rhoV = (T) => 610.94 * Math.exp(17.625 * T / (T + 243.04)) * 0.018 / (8.314 * (T + 273.15));
function lgam(x) { const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5]; let y = x, t = x + 5.5; t -= (x + 0.5) * Math.log(t); let s = 1.000000000190015; for (const v of c) s += v / ++y; return -t + Math.log(2.5066282746310005 * s / x); }
function bcf(a, b, x) {
  const FP = 1e-30, qab = a + b, qap = a + 1, qam = a - 1; let c = 1, d = 1 - qab * x / qap; if (Math.abs(d) < FP) d = FP; d = 1 / d; let h = d;
  for (let m = 1; m <= 200; m++) {
    const m2 = 2 * m; let aa = m * (b - m) * x / ((qam + m2) * (a + m2)); d = 1 + aa * d; if (Math.abs(d) < FP) d = FP; c = 1 + aa / c; if (Math.abs(c) < FP) c = FP; d = 1 / d; h *= d * c;
    aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2)); d = 1 + aa * d; if (Math.abs(d) < FP) d = FP; c = 1 + aa / c; if (Math.abs(c) < FP) c = FP; d = 1 / d; const del = d * c; h *= del; if (Math.abs(del - 1) < 3e-12) break;
  }
  return h;
}
function ibeta(x, a, b) { if (x <= 0) return 0; if (x >= 1) return 1; const bt = Math.exp(lgam(a + b) - lgam(a) - lgam(b) + a * Math.log(x) + b * Math.log(1 - x)); return x < (a + 1) / (a + b + 2) ? bt * bcf(a, b, x) / a : 1 - bt * bcf(b, a, 1 - x) / b; }
const pF = (F, d1, d2) => F > 0 && d1 > 0 && d2 > 0 ? ibeta(d2 / (d2 + d1 * F), d2 / 2, d1 / 2) : 1;
const pT2 = (t, df) => ibeta(df / (df + t * t), df / 2, 0.5);
function tq(p2, df) { let a = 0, b = 60; for (let i = 0; i < 60; i++) { const m = (a + b) / 2; if (pT2(m, df) > p2) a = m; else b = m; } return (a + b) / 2; }

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(o.px || 18, o.w || 700); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
// fit — текстийг mw өргөнд багтаана (≥ 16 px; багтахгүй бол «…»-ээр таслана)
function fit(c, s, x, y, mw, o = {}) {
  s = String(s); let px = o.px || 20; const w = o.w || 700; c.font = F(px, w);
  while (px > 16 && c.measureText(s).width > mw) { px--; c.font = F(px, w); }
  if (c.measureText(s).width > mw) { while (s.length > 1 && c.measureText(s + "…").width > mw) s = s.slice(0, -1); s += "…"; }
  txt(c, s, x, y, { a: o.a, c: o.c, b: o.b, f: F(px, w) });
}
function badge(c, s, x, y, w, h, cc) { c.globalAlpha = 0.16; c.fillStyle = cc; rr(c, x, y, w, h, 10); c.fill(); c.globalAlpha = 1; c.strokeStyle = cc; c.lineWidth = 2; rr(c, x, y, w, h, 10); c.stroke(); fit(c, s, x + w / 2, y + h / 2, w - 24, { px: 20, a: "center", c: cc }); }
// sheet — самбарын «хуудас»: гарчиг, [нэр, утга, өнгө?] мөрүүд, доод төлөвийн мөр
function sheet(scr, title, rows, foot, fc) {
  scr.set((c, W, H) => {
    c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
    fit(c, title, 24, 34, W - 48, { px: 24, w: 800, c: "#5eead4" });
    const top = 70, bot = foot ? H - 70 : H - 12, rh = Math.min(42, (bot - top) / Math.max(1, rows.length));
    rows.forEach((r, i) => { const y = top + (i + 0.5) * rh; if (i % 2) { c.fillStyle = "rgba(148,163,184,.08)"; c.fillRect(14, y - rh / 2, W - 28, rh); }
      fit(c, r[0], 26, y, W * 0.5, { px: 19, w: 600, c: "#cbd5e1" }); fit(c, r[1], W - 26, y, W * 0.44, { px: 20, w: 800, c: r[2] || "#f8fafc", a: "right" }); });
    if (foot) badge(c, foot, 14, H - 60, W - 28, 46, fc || "#4ade80");
  });
}

/* ---------- 3D туслах ---------- */
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0 });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; return m;
};
// colc(X) → (hex) => THREE.Color — X.col-ийн кэш (tick дотор объект үүсгэхгүй)
const colc = (X) => { const m = new Map(); return (h) => { let c = m.get(h); if (!c) { c = X.col(h); m.set(h, c); } return c; }; };
const recol = (X, m, hex) => { if (m._h !== hex) { m._h = hex; m.color.copy(X.col(hex)); } };
const mixHex = (a, b, t) => { const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16); t = clamp(fin(t), 0, 1); let o = "#"; for (const s of [16, 8, 0]) o += Math.round(lerp((A >> s) & 255, (B >> s) & 255, t)).toString(16).padStart(2, "0"); return o; };
// өнгөний шатлал [[утга, "#hex"], …] → hex
const ramp = (st, v) => { if (!(v > st[0][0])) return st[0][1]; for (let i = 1; i < st.length; i++) if (v <= st[i][0]) return mixHex(st[i - 1][1], st[i][1], (v - st[i - 1][0]) / (st[i][0] - st[i - 1][0])); return st[st.length - 1][1]; };
const _m4 = T ? new T.Matrix4() : null, _v = T ? new T.Vector3() : null, _q = T ? new T.Quaternion() : null, _s = T ? new T.Vector3() : null, UPV = T ? new T.Vector3(0, 1, 0) : null;
function imesh(X, geo, mt, n, parent) { const m = new T.InstancedMesh(geo, mt, n); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; (parent || X.g).add(m); return m; }
function put(im, i, x, y, z, sx = 1, sy = 1, sz = 1, ry = 0) { _q.setFromAxisAngle(UPV, ry); _m4.compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz)); im.setMatrixAt(i, _m4); }
function hide(im, i) { _m4.makeScale(0, 0, 0); im.setMatrixAt(i, _m4); }
function tint(im, n, hex, X) { const c = X.col(hex); for (let i = 0; i < n; i++) im.setColorAt(i, c); if (im.instanceColor) im.instanceColor.needsUpdate = true; }
const boxG = (w, h, d, x = 0, y = 0, z = 0) => { const g = new T.BoxGeometry(w, h, d); g.translate(x, y + h / 2, z); return g; };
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
// хөлтэй мэдээллийн дэлгэц: {g, scr}
function panel(X, w, h, x, y0, z, o = {}) {
  const g = new T.Group(), scr = X.screen(w, h, { px: o.px || 900, bg: "#0b1220" });
  const back = X.rbox(w + 0.16, h + 0.16, 0.08, 0.03, "#1f2937", { r: 0.5 }); back.position.set(0, y0 - 0.08, -0.05); g.add(back);
  scr.mesh.position.set(0, y0 + h / 2, 0); g.add(scr.mesh);
  if (y0 > 0.05) { const leg = X.cyl(0.05, 0.06, y0, "#475569", { m: 0.5 }); leg.position.z = -0.08; g.add(leg); const ft = X.box(Math.min(1.2, w * 0.5), 0.04, 0.5, "#334155"); ft.position.z = -0.08; g.add(ft); }
  X.add(g, x, 0, z, o.ry || 0); X.tag(scr.mesh, o.tag || "Тооцооны хуудас"); return { g, scr };
}
// задгай GN сав (ёроол + 4 хана) → Group
function tray(X, w, h, d, c = "#cbd5e1", t = 0.03) {
  const g = new T.Group(), m = { m: 0.75, r: 0.3 };
  g.add(X.box(w, t, d, c, m)); for (const s of [-1, 1]) { const a = X.box(w, h, t, c, m); a.position.z = s * (d - t) / 2; g.add(a); const b = X.box(t, h, d, c, m); b.position.x = s * (w - t) / 2; g.add(b); }
  return g;
}
// аяга (lathe): r — радиус, h — өндөр
const bowlPts = (r, h) => [[0.001, 0], [r * 0.5, 0], [r * 0.86, h * 0.45], [r, h], [r * 0.95, h], [r * 0.82, h * 0.47], [r * 0.46, 0.035], [0.001, 0.035]];
// тавган жин: {g, set(str)}
function scale(X, x, z, o = {}) {
  const g = new T.Group(); g.add(X.rbox(1.6, 0.22, 1.6, 0.05, "#e5e7eb", { r: 0.45 }));
  const pl = X.box(1.32, 0.04, 1.32, "#cbd5e1", { m: 0.85, r: 0.25 }); pl.position.y = 0.22; g.add(pl);
  const scr = X.screen(1.1, 0.18, { px: 360, bg: "#0b1a12" }); scr.mesh.position.set(0, 0.11, 0.805); g.add(scr.mesh);
  X.add(g, x, 0, z); X.tag(g, o.tag || "Платформ жин (уншилт 1 г)");
  return { g, topY: 0.26, set(s) { if (scr._s !== s) { scr._s = s; scr.set(s); } } };
}

const M = {};

/* ======================= prep — анхан шатны боловсруулалт, хэрчих хэлбэр, хаягдал ======================= */
M.prep = (X) => {
  const P = X.p, g8 = gate(8);
  // дундаж масс г, лог-хэвийн σ, тэнхлэгийн харьцаа, нягт г/см³, иш/үндэс/гэмтлийн суурь хаягдал, улирлын нэмэлт гэмтэл, жорын эмхтгэлийн норм %, 12 мм шоо зөөлрөх мин
  const PR = {
    pot: { n: "Төмс", m: 120, s: 0.35, ax: [1.3, 1, 0.85], rho: 1.08, base: 0.02, sea: [0.01, 0.04, 0.08, 0.13], norm: [25, 30, 35, 40], t12: 11, ck: "#a07a4c", cf: "#f1e3b0", mach: true },
    car: { n: "Лууван", m: 90, s: 0.3, ax: [3.2, 1, 1], rho: 1.03, base: 0.06, sea: [0, 0.02, 0.04, 0.06], norm: [20, 20, 25, 25], t12: 14, ck: "#c2561a", cf: "#f08a2c", mach: true },
    beet: { n: "Улаан манжин", m: 250, s: 0.3, ax: [1, 1, 0.92], rho: 1.06, base: 0.04, sea: [0, 0.02, 0.04, 0.07], norm: [20, 20, 25, 25], t12: 24, ck: "#5b1a30", cf: "#9d1749", mach: true },
    oni: { n: "Хуурай сонгино", m: 110, s: 0.3, ax: [1, 1, 0.9], rho: 0.96, base: 0.09, sea: [0, 0.01, 0.02, 0.03], norm: [16, 16, 16, 16], t12: 7, ck: "#b9792f", cf: "#f5ecd7", mach: false },
  };
  const PE = { knife: { n: "Хутгаар (гараар)", d: 1.8, sd: 0.5, kgh: 6 }, peeler: { n: "Хальслагч хутга", d: 1.0, sd: 0.25, kgh: 10 }, mach: { n: "Үрэлтийн хальслагч машин", d: 0, sd: 0, kgh: 300 } };
  const CU = { bru: { n: "Брюнуаз 3×3×3 мм", d: [3, 3, 3], f: 2.0 }, sd: { n: "Жижиг шоо 6×6×6 мм", d: [6, 6, 6], f: 1.3 }, md: { n: "Дунд шоо 12×12×12 мм", d: [12, 12, 12], f: 1 },
    jul: { n: "Жульен 3×3×50 мм", d: [3, 3, 50], f: 1.8 }, bat: { n: "Батонне 6×6×60 мм", d: [6, 6, 60], f: 1.1 }, pay: { n: "Пайзан 12×12×3 мм", d: [12, 12, 3], f: 1.2 } };
  const SK = { stud: { n: "Суралцагч тогооч", s: 1.1, kgh: 3 }, cook: { n: "Тогооч", s: 0.55, kgh: 7 }, chef: { n: "Ахлах тогооч", s: 0.28, kgh: 10 }, mach: { n: "Ногоо хэрчигч машин (тор)", s: 0.15, kgh: 120 } };
  const TR = { free: { n: "Тэгшлэхгүй (дугуй ирмэгтэй)", f: 0.03, k: 1.35 }, part: { n: "Хэсэгчлэн тэгшлэх", f: 0.12, k: 1.1 }, full: { n: "Бүрэн тэгшлэх (тэгш өнцөгт)", f: 0.3, k: 1.0 } };
  const MON = [["sep", "9–10-р сар (шинэ ургац)"], ["nov", "11–12-р сар"], ["jan", "1–2-р сар"], ["mar", "3-р сараас (хаврын)"]];
  const NB = 60, NS = 28, NP = 36, CC = colc(X);
  const gp = () => PR[pk(PR, P.prod, "pot")], gc = () => CU[pk(CU, P.cut, "md")], gs = () => SK[pk(SK, P.skill, "cook")], gt = () => TR[pk(TR, P.trim, "part")];
  const mIdx = () => Math.max(0, MON.findIndex((m) => m[0] === P.mon));
  const isM = () => P.peel === "mach" && gp().mach;
  const meth = () => isM() ? "mach" : P.peel === "peeler" ? "peeler" : "knife";

  /* ---- 3D: түүхий ногооны сав, хальсалсан ногооны усан GN, хаягдлын тавиур, банз, хутга, жин ---- */
  const BX = -5.3, BZ = -1.0;
  X.tag(X.add(X.lathe(bowlPts(1.35, 0.75), "#cbd5e1", { r: 0.3, m: 0.7, side: 2 }), BX, 0, BZ), "Түүхий ногооны сав (5 кг багц)");
  const gnG = tray(X, 2.7, 0.55, 1.75); X.add(gnG, BX, 0, 1.75); X.tag(gnG.children[0], "GN 1/1 сав, хүйтэн ус — хальсалсан ногоо харлахаас сэргийлнэ");
  const water = X.box(2.62, 0.02, 1.67, "#7dd3fc", { op: 0.35, r: 0.1 }); X.add(water, BX, 0.44, 1.75);
  const ptray = X.add(X.rbox(1.9, 0.08, 1.3, 0.03, "#94a3b8", { r: 0.4 }), -2.5, 0, -2.2); X.tag(ptray, "Хаягдлын тавиур (хальс, нүд, гэмтэл)");
  const heapG = new T.CylinderGeometry(0.02, 1, 1, 18); heapG.translate(0, 0.5, 0);
  const peelM = own(X, "#7a5a36", { r: 0.95 }), trimM = own(X, "#f1e3b0", { r: 0.9 });
  const peelH = new T.Mesh(heapG, peelM); X.add(peelH, -2.5, 0.08, -2.2);
  X.tag(X.add(X.lathe(bowlPts(1.0, 0.5), "#e2e8f0", { r: 0.3, m: 0.6, side: 2 }), 2.9, 0, 1.75), "Ашиглах хаягдал (шөл, нухаш, пюре)");
  const trimH = new T.Mesh(heapG, trimM); X.add(trimH, 2.9, 0.04, 1.75);
  const board = X.add(X.rbox(4.6, 0.16, 3.0, 0.05, "#c8955f", { r: 0.75 }), -0.4, 0, 0.55); X.tag(board, "Ногооны хэрчих банз (ногоон шошго)");
  const sc = scale(X, 2.9, -0.7);
  const knife = new T.Group(); { const bl = X.box(2.3, 0.025, 0.42, "#d6dbe1", { m: 0.9, r: 0.22 }); knife.add(bl); const hd = X.rbox(1.05, 0.15, 0.24, 0.05, "#1f2937", { r: 0.5 }); hd.position.set(-1.65, 0, 0); knife.add(hd); }
  const KN = [1.45, 0.16, 0.45]; X.add(knife, KN[0], KN[1], KN[2], Math.PI / 2); X.tag(knife, "Тогоочийн хутга 21 см");
  const tubM = imesh(X, new T.SphereGeometry(1, 16, 12), own(X, "#ffffff", { r: 0.75 }), NB); tint(tubM, NB, "#ffffff", X);
  const pcM = imesh(X, boxG(1, 1, 1), own(X, "#ffffff", { r: 0.6 }), NP); tint(pcM, NP, "#ffffff", X);
  const pn = panel(X, 3.4, 2.3, 5.3, 0.6, -1.9, { px: 900, ry: -0.45, tag: "Анхан шатны боловсруулалтын хуудас" });

  /* ---- төлөв ---- */
  let seed = 1, tub = [], pe = null, cs = null, evd = false, ncut = 0, an = null, dirty = true;
  const dims = new Float32Array(NP * 3);
  function gen() {
    const p = gp(), r = rng(seed); tub = []; let s = 0;
    while (s < 5000 && tub.length < NB) {
      const m = clamp(p.m * Math.exp(p.s * r.g() - p.s * p.s / 2), p.m * 0.3, p.m * 3), V = m / p.rho, k = Math.cbrt(3 * V / (4 * Math.PI * p.ax[0] * p.ax[1] * p.ax[2]));
      tub.push({ m, a: k * p.ax[0], b: k * p.ax[1], c: k * p.ax[2], ry: r() * TAU, w: 0 }); s += m;
    }
  }
  function doPeel() {
    const p = gp(), r = rng(seed ^ 0x51a7), tm = +P.tm, Mc = isM(), mi = mIdx(), me = meth(), pm = PE[me]; let g = 0, n = 0, eyes = 0, dsum = 0;
    for (const t of tub) {
      const dmm = clamp(Mc ? 0.33 * tm * Math.max(0.3, 1 + 0.3 * r.g()) : pm.d + pm.sd * r.g(), 0.15, 5), d = dmm / 10;
      const geo = Math.max(0, t.a - d) * Math.max(0, t.b - d) * Math.max(0, t.c - d) / (t.a * t.b * t.c);
      let w = 1 - geo + p.base * (0.7 + 0.6 * r()) + p.sea[mi] * (0.5 + r());
      if (Mc) { const e = Math.exp(-tm / 2.2); w += 0.05 * e + 0.008 * tm; eyes += e; }
      t.w = clamp(w, 0.02, 0.85); g += t.m; n += t.m * (1 - t.w); dsum += dmm;
    }
    pe = { g, n, w: 1 - n / g, d: dsum / tub.length, eyes: Mc ? eyes / tub.length : 0, lab: g / 1000 / pm.kgh * 60, me, norm: p.norm[mi] };
  }
  function doCut() {
    const c = gc(), s = gs(), t = gt(), p = gp(), r = rng((seed ^ 0xc07) + ncut * 7919), sa = s.s * t.k;
    for (let i = 0; i < NP; i++) for (let j = 0; j < 3; j++) { const d = c.d[j], sd = Math.hypot(sa * (d > 20 ? 2.5 : 1), 0.04 * d); dims[i * 3 + j] = clamp(d + sd * r.g(), 0.4 * d, 1.8 * d); }
    const trim = clamp(t.f + (c.d[2] > 20 ? (P.prod === "car" ? 0.01 : 0.05) : 0) + (P.skill === "mach" ? 0.04 : 0), 0, 0.6);
    const th = [], tc = []; let inT = 0, A = 0, Mg = 0;
    for (let i = 0; i < NP; i++) {
      const x = dims[i * 3], y = dims[i * 3 + 1], z = dims[i * 3 + 2], mn = Math.min(x, y, z), nd = (x <= 2 * mn) + (y <= 2 * mn) + (z <= 2 * mn);
      th.push(mn); tc.push(p.t12 * (mn / 12) ** 2 * 3 / Math.max(1, nd));
      let ok = true; for (let j = 0; j < 3; j++) { const d = c.d[j]; if (Math.abs(dims[i * 3 + j] - d) > (d > 20 ? 0.2 * d : Math.max(0.6, 0.15 * d))) ok = false; } if (ok) inT++;
      A += 2 * (x * y + y * z + z * x) / 100; Mg += x * y * z / 1000 * p.rho;
    }
    const tb = Math.max(...tc), tmin = Math.min(...tc), over = tc.filter((v) => tb > 1.8 * v).length / NP, net = pe ? pe.n : 0, mt = Math.min(...c.d);
    cs = { trim, mean: mean(th), sd: sdev(th), mt, inT: inT / NP, tmin, tmax: tb, over, area: A / Mg * 100, out: net * (1 - trim), lab: net / 1000 / s.kgh * 60 * (P.skill === "mach" ? 1 : c.f), th, tc };
  }
  // байрлал: хальсалсан нь усан GN-д тороор, бусад нь саванд овоолсон
  function place(prog = 1) {
    const p = gp(), n = Math.min(NS, tub.length), np = pe ? Math.floor(n * clamp(prog, 0, 1)) : 0, cS = CC(p.ck), cF = CC(p.cf);
    let am = 0.1, bm = 0.1; for (let i = 0; i < n; i++) { am = Math.max(am, tub[i].a / 10); bm = Math.max(bm, tub[i].b / 10); }
    const cw = 2 * am + 0.04, ch = 2 * bm + 0.04, cols = Math.max(1, Math.floor(2.5 / cw)), rows = Math.max(1, Math.floor(1.55 / ch));
    for (let i = 0; i < NB; i++) {
      if (i >= n) { hide(tubM, i); continue; }
      const t = tub[i], pl = i < np, sh = pl ? 1 - t.w * 0.3 : 1, a = t.a / 10 * sh, b = t.b / 10 * sh, c = t.c / 10 * sh;
      if (pl) { const k = i, cx = k % cols, cz = (k / cols) | 0; if (cz >= rows) hide(tubM, i); else put(tubM, i, BX - 1.25 + cw * (cx + 0.5), 0.05 + c, 1.75 - 0.78 + ch * (cz + 0.5), a, c, b, 0); }
      else { const ang = i * 2.39996, rad = 0.2 + 0.75 * Math.sqrt((i % 10) / 10); put(tubM, i, BX + Math.cos(ang) * rad, 0.08 + c + ((i / 10) | 0) * 0.17, BZ + Math.sin(ang) * rad, a, c, b, t.ry); }
      tubM.setColorAt(i, pl ? cF : cS);
    }
    tubM.instanceMatrix.needsUpdate = true; if (tubM.instanceColor) tubM.instanceColor.needsUpdate = true;
    const wk = pe ? (pe.g - pe.n) / 1000 * clamp(prog, 0, 1) : 0; peelH.visible = wk > 0.01; peelH.scale.set(0.2 + 0.45 * Math.cbrt(wk), 0.08 + 0.3 * Math.cbrt(wk), 0.2 + 0.45 * Math.cbrt(wk));
  }
  function lay(cnt) {
    const c = gc(), mag = c.d[2] > 20 ? 1.5 : 3, s = mag / 100, cF = CC(gp().cf); let x = -2.5, z = -0.75, rowD = 0;
    for (let i = 0; i < NP; i++) {
      if (!cs || i >= cnt) { hide(pcM, i); continue; }
      const d = [dims[i * 3], dims[i * 3 + 1], dims[i * 3 + 2]].sort((a, b) => a - b), w = d[2] * s, h = d[0] * s, dz = d[1] * s;
      if (x + w > 1.0) { x = -2.5; z += rowD + 0.07; rowD = 0; }
      if (z + dz > 1.95) { hide(pcM, i); continue; }
      put(pcM, i, x + w / 2, 0.16, z + dz / 2, w, h, dz, 0); pcM.setColorAt(i, cF); x += w + 0.07; rowD = Math.max(rowD, dz);
    }
    pcM.instanceMatrix.needsUpdate = true; if (pcM.instanceColor) pcM.instanceColor.needsUpdate = true;
    const tk = cs ? (pe ? pe.n : 0) * cs.trim / 1000 * (cnt / NP) : 0; recol(X, trimM, gp().cf); trimH.visible = tk > 0.005; trimH.scale.set(0.2 + 0.4 * Math.cbrt(tk), 0.06 + 0.25 * Math.cbrt(tk), 0.2 + 0.4 * Math.cbrt(tk));
    X.tag(board, `Ногооны хэрчих банз — хэрчмийг ${mag}× томруулж харуулав`);
  }
  function draw() {
    const p = gp(), rows = [["Бүтээгдэхүүн", `${p.n}, ${tub.length} ш, ${grp(sum(tub.map((t) => t.m)))} г`], ["Улирал / норм", `${MON[mIdx()][1]} / ${p.norm[mIdx()]} %`]];
    if (pe) rows.push(["Хальслалт", `${PE[pe.me].n}, ${nf(pe.d, 2)} мм`], ["Хаягдал (бодит)", `${nf(pe.w * 100, 1)} %`, pe.w * 100 > pe.norm + 1 ? "#f87171" : "#4ade80"], ["Цэвэр жин / хөдөлмөр", `${grp(pe.n)} г / ${nf(pe.lab, 0)} мин`]);
    if (cs) rows.push(["Хэрчим", `${gc().n}`], ["Хүлцэлд / CV", `${nf(cs.inT * 100, 0)} % / ${nf(cs.sd / cs.mean * 100, 1)} %`, cs.inT >= 0.8 ? "#4ade80" : "#fbbf24"], ["Болох хугацаа", `${nf(cs.tmin, 1)}–${nf(cs.tmax, 1)} мин`], ["Хэт болсон хэрчим", `${nf(cs.over * 100, 0)} %`, cs.over > 0.1 ? "#f87171" : "#4ade80"], ["Ашиглах хаягдал / гарц", `${nf(cs.trim * 100, 0)} % / ${grp(cs.out)} г`]);
    const st = !pe ? ["Хальслах товчийг дар", "#94a3b8"] : !cs ? ["Хэрчих хэлбэрээ сонгоод хэрчинэ", "#94a3b8"] : cs.inT >= 0.8 && cs.over <= 0.1 ? ["Хэрчим жигд — болох хугацаа ойролцоо", "#4ade80"] : ["Хэрчим жигд бус — зарим нь нухаршина", "#fbbf24"];
    sheet(pn.scr, "АНХАН ШАТНЫ БОЛОВСРУУЛАЛТ", rows, st[0], st[1]);
    sc.set(cs ? `${grp(cs.out)} г` : pe ? `${grp(pe.n)} г` : `${grp(sum(tub.map((t) => t.m)))} г`);
  }
  function plotCut() {
    if (!cs) return; const k = (ncut - 1) % 4;
    X.plotSet(k, cs.th.map((v, i) => [+v.toFixed(2), +cs.tc[i].toFixed(2)]));
  }
  function setChart() {
    const c = gc(), mt = Math.min(...c.d), tol = Math.max(0.6, 0.15 * mt);
    X.chartCfg({ x: "Хэрчмийн хамгийн бага хэмжээ s, мм", y: "Зөөлөртөл буцалгах хугацаа, мин", type: "scatter", series: [{ n: "Оролдлого 1", c: "#2563eb" }, { n: "Оролдлого 2", c: "#e11d48" }, { n: "Оролдлого 3", c: "#16a34a" }, { n: "Оролдлого 4", c: "#f59e0b" }],
      lines: [{ x: mt - tol, n: "−хүлцэл", c: "#94a3b8" }, { x: mt + tol, n: "+хүлцэл", c: "#94a3b8" }] });
  }
  function peelAct() {
    if (an) return; doPeel(); cs = null; evd = false; an = { k: "peel", t: 0, d: 2.2 }; X.step(0); X.step(1);
    const p = gp(), mi = mIdx();
    X.row([`Хальслалт: ${PE[pe.me].n}${P.peel === "mach" && !p.mach ? " (сонгиныг гараар)" : ""}`, `${grp(pe.g)} → ${grp(pe.n)}`, nf(pe.w * 100, 1), `δ ${nf(pe.d, 2)}`, "—", `норм ${p.norm[mi]} %, ${nf(pe.lab, 0)} мин${pe.me === "mach" ? `, үлдсэн нүд ${nf(pe.eyes * 100, 0)} %` : ""}`]);
    if (P.peel === "mach" && !p.mach) X.note("Хуурай сонгиныг үрэлтийн машинаар хальслахгүй — гараар хальсалсан гэж тооцов");
  }
  function cutAct() {
    if (an) return;
    if (!pe) { X.note("Эхлээд багцыг хальсалж цэвэр жинг тогтооно уу", true); return; }
    ncut++; doCut(); evd = false; an = { k: "cut", t: 0, d: 2.6 }; X.step(2); plotCut();
    X.row([`Хэрчим: ${gc().n}, ${gs().n}`, `${grp(pe.n)} → ${grp(cs.out)}`, `${nf(cs.trim * 100, 1)} (ашиглах)`, `${nf(cs.mean, 2)} ± ${nf(cs.sd, 2)}`, nf(cs.inT * 100, 0), `t ${nf(cs.tmin, 1)}–${nf(cs.tmax, 1)} мин, хэт болсон ${nf(cs.over * 100, 0)} %, ${nf(cs.lab, 0)} мин`]);
  }
  function evalAct() {
    if (!pe || !cs) { X.note("Хальсалж, хэрчсэний дараа үнэлнэ", true); return; }
    evd = true; X.step(3); const p = gp(), dw = pe.w * 100 - pe.norm, y = cs.out / pe.g * 100, sp = cs.tmax / Math.max(0.01, cs.tmin), good = cs.inT >= 0.8 && cs.over <= 0.1;
    X.result(`<b>${p.n}, ${MON[mIdx()][1]}:</b> хальсны хаягдал <b>${nf(pe.w * 100, 1)} %</b> (норм ${pe.norm} %, ${dw > 1 ? `<b>${nf(dw, 1)} нэгжээр их</b> — хальсны зузаан ${nf(pe.d, 2)} мм` : dw < -1 ? `${nf(-dw, 1)} нэгжээр бага — нормоор захиалсан түүхий эд илүүдэнэ` : "нормд тохирсон"}).<br>` +
      `Хэрчим «${gc().n}»: хүлцэлд <b>${nf(cs.inT * 100, 0)} %</b>, s = ${nf(cs.mean, 2)} ± ${nf(cs.sd, 2)} мм (CV ${nf(cs.sd / cs.mean * 100, 1)} %). Болох хугацаа s²-тэй пропорциональ тул ${nf(cs.tmin, 1)}–${nf(cs.tmax, 1)} мин (${nf(sp, 1)} дахин зөрүү), бүгдийг болгоход <b>${nf(cs.over * 100, 0)} %</b> нь нухаршина. ` +
      `Ашиглах хаягдал ${nf(cs.trim * 100, 0)} % (шөл, нухашд), эцсийн гарц түүхий эдээс <b>${nf(y, 1)} %</b>, хөдөлмөр ${nf(pe.lab + cs.lab, 0)} мин / 5 кг.<br>${good ? "✓ Хэрчим стандартын шаардлага хангав." : "✗ Хэрчмийг жигдрүүл: тэгшлэлт, ур чадвар эсвэл машин хэрэглэ — эсвэл хэрчмийн хэмжээг томруулж зөрүүг багасга."}`);
    X.row(["Үнэлгээ", `${grp(pe.g)} → ${grp(cs.out)}`, nf(100 - y, 1) + " (нийт)", `${nf(cs.mean, 2)} / ${cs.mt}`, nf(cs.inT * 100, 0), good ? "тохирсон" : "засвартай"]);
  }
  const I = {
    title: "Анхан шатны боловсруулалт: хальслах арга, хэрчих хэлбэр, хаягдал",
    goal: "Ногооны 5 кг багцыг <b>хутга, хальслагч эсвэл үрэлтийн машинаар хальсалж</b> бодит хаягдлыг жорын эмхтгэлийн улирлын нормтой тулгах; <b>хэрчих хэлбэр, гүйцэтгэгч, тэгшлэлтийг</b> сонгож 36 хэрчмийн хэмжээ, хүлцэл, CV-г хэмжиж, хэмжээний зөрүү <b>болох хугацаанд</b> хэрхэн нөлөөлж буйг тооцох.",
    kit: ["Түүхий ногоо 5 кг (төмс, лууван, манжин, сонгино)", "Тогоочийн хутга 21 см, хальслагч хутга", "Үрэлтийн хальслагч машин (5 кг/цикл)", "Ногоон шошготой хэрчих банз", "Платформ жин 1 г", "Штангенциркуль 0.1 мм", "GN 1/1 сав (хүйтэн ус)"],
    theory: "<p><b>Хальсны хаягдал:</b> эллипсоид a×b×c-аас δ зузаантай давхаргыг авахад үлдэх хэсэг V′/V = (a−δ)(b−δ)(c−δ)/(abc) — жижиг булцуунд хаягдлын хувь их (гадаргуу/эзлэхүүн ∝ 1/a). Хутгаар δ ≈ 1.5–2 мм, хальслагчаар ≈ 1 мм; машинд δ ≈ 0.33·t мм, үлдсэн нүд ≈ e<sup>−t/2.2</sup>-ийг гараар засна — хугацааны оновчтой утга бий.</p>" +
      "<p><b>Норм (жорын эмхтгэл, сургалтын утга):</b> төмс 9–10-р сард 25 %, 11–12-р сард 30 %, 1–2-р сард 35 %, 3-р сараас 40 %; лууван, манжин 20 % (1-р сараас 25 %), сонгино 16 %. Нормоос их хаягдал нь түүхий эдийн хэтрүүлэлт.</p>" +
      "<p><b>Хэрчих хэлбэр:</b> брюнуаз 3 мм, жижиг шоо 6 мм, дунд шоо 12 мм, жульен 3×3×50, батонне 6×6×60, пайзан 12×12×3 мм. Хүлцэл ±max(0.6 мм; 15 %), уртад ±20 %.</p>" +
      "<p><b>Болох хугацаа (Фурье):</b> t ≈ t<sub>12</sub>·(s/12)²·3/n, s — хамгийн бага хэмжээ, n — s-тэй ойролцоо (≤ 2s) хэмжээсийн тоо (шоо 3, саваа 2, хавтгай 1). Багцыг хамгийн зузаан хэрчим болтол чанавал t<sub>max</sub> &gt; 1.8·t<sub>i</sub> хэрчмүүд нухаршина.</p>",
    safety: "Хутгыг банзанд хуруугаа «сарвуу» хэлбэрээр нугалж барина; банзыг нойтон даавуун дээр тогтооно. Ногоо, түүхий мах, болсон хоолонд өөр өнгийн банз. Хальслагч машиныг таг хаалттай, ус урсгалтай ажиллуулж, цэвэрлэхдээ цахилгаанаас салгана.",
    steps: ["Бүтээгдэхүүн, улирал, хальслах аргыг сонгоно", "5 кг багцыг хальсалж, цэвэр жинг жинлэнэ", "Хэрчих хэлбэр, гүйцэтгэгч, тэгшлэлтийг сонгож 36 хэрчим хийнэ", "Хэмжээ, хүлцэл, болох хугацааны зөрүү, гарцыг үнэлнэ"],
    params: [
      { k: "prod", n: "Бүтээгдэхүүн", opts: Object.entries(PR).map(([k, v]) => [k, v.n]), v: "pot" },
      { k: "mon", n: "Хүлээн авсан хугацаа", opts: MON, v: "nov" },
      { k: "peel", n: "Хальслах арга", opts: Object.entries(PE).map(([k, v]) => [k, v.n]), v: "knife" },
      { k: "tm", n: "Машины хальслах хугацаа", u: "мин", min: 1, max: 6, step: 0.5, v: 2.5 },
      { k: "cut", n: "Хэрчих хэлбэр", opts: Object.entries(CU).map(([k, v]) => [k, v.n]), v: "md" },
      { k: "skill", n: "Гүйцэтгэгч", opts: Object.entries(SK).map(([k, v]) => [k, v.n]), v: "cook" },
      { k: "trim", n: "Тэгшлэлт", opts: Object.entries(TR).map(([k, v]) => [k, v.n]), v: "part" },
    ],
    actions: [{ k: "peel", n: "Хальслах, жинлэх", pri: true, icon: "play" }, { k: "cut", n: "36 хэрчим хэрчих", icon: "plus" }, { k: "eval", n: "Хэмжиж үнэлэх", icon: "check" }, { k: "new", n: "Шинэ багц", icon: "shuffle" }],
    chart: { x: "Хэрчмийн хамгийн бага хэмжээ s, мм", y: "Зөөлөртөл буцалгах хугацаа, мин", type: "scatter", series: [] },
    cols: ["Үе шат", "Масс, г", "Хаягдал, %", "Хэмжээ, мм", "Хүлцэлд, %", "Тайлбар"],
    view: { pos: [0.4, 7.6, 10.6], target: [-0.3, 0.4, 0.1] },
    reset() { seed = newSeed(); ncut = 0; pe = null; cs = null; evd = false; an = null; gen(); place(); lay(0); setChart(); X.result(null); dirty = true; },
    onParam(k) {
      if (k === "prod") { gen(); pe = null; cs = null; }
      else if (k === "mon" || k === "peel" || k === "tm") { if (pe) { pe = null; cs = null; X.note("Хальслах нөхцөл өөрчлөгдөв — дахин хальсална уу"); } }
      else if (cs) { cs = null; X.note("Хэрчих нөхцөл өөрчлөгдөв — дахин хэрчинэ үү"); }
      an = null; evd = false; place(); lay(0); setChart(); dirty = true;
    },
    onAction(k) {
      if (k === "peel") peelAct(); else if (k === "cut") cutAct(); else if (k === "eval") evalAct();
      else if (k === "new") { seed = newSeed(); gen(); pe = null; cs = null; evd = false; an = null; place(); lay(0); X.note("Шинэ 5 кг багц ирлээ"); }
      dirty = true; X.sync();
    },
    tick(dt, t) {
      dt = clamp(fin(dt), 0, 0.05);
      if (an) {
        an.t += dt; const f = an.t / an.d;
        if (an.k === "peel") place(f); else lay(Math.floor(NP * clamp(f, 0, 1)));
        knife.position.y = KN[1] + (an.k === "cut" ? 0.28 * Math.abs(Math.sin(fin(t) * 11)) : 0); knife.position.x = KN[0] - (an.k === "cut" ? 0.5 * clamp(f, 0, 1) : 0);
        if (f >= 1) { if (an.k === "peel") place(1); else lay(NP); an = null; knife.position.set(KN[0], KN[1], KN[2]); dirty = true; }
      }
      if (dirty && g8(dt)) { dirty = false; draw(); }
    },
    read() { return pe ? [["Хаягдал", nf(pe.w * 100, 1), "%"], ["Норм", pe.norm, "%"], ["Хүлцэлд", cs ? nf(cs.inT * 100, 0) : "—", "%"], ["Хэт болсон", cs ? nf(cs.over * 100, 0) : "—", "%"]] : [["Багц", grp(sum(tub.map((t) => t.m))), "г"]]; },
    busy: () => !!an,
    snap: () => ({ seed, pe: !!pe, nc: ncut, cut: !!cs, ev: evd }),
    load(s) {
      if (!s || typeof s !== "object") return;
      const sd = seedOf(s.seed, seed); if (sd !== seed || !tub.length) { seed = sd; gen(); }
      an = null; ncut = clamp(+s.nc | 0, 0, 9999);
      if (s.pe) doPeel(); else pe = null;
      if (s.cut && pe && ncut > 0) { doCut(); setChart(); plotCut(); } else cs = null;
      evd = !!s.ev && !!cs; place(); lay(cs ? NP : 0); dirty = true;
    },
    dispose() { heapG.dispose(); },
  };
  return I;
};

/* ======================= heat — шарах: голын T, ууршилт, Майяр, эргүүлэх, carryover ======================= */
M.heat = (X) => {
  const P = X.p, g10 = gate(10), NN = 41, LV = 2.26e6, AM = 0.0144;
  // k Вт/(м·К), ρ кг/м³, cp Ж/(кг·К), аюулгүйн голын T °C (0 — хэрэглэгчийн сонголт), түүхий ба болсон өнгө
  const PD = {
    beef: { n: "Үхрийн стейк (нурууны булчин)", k: 0.47, rho: 1060, cp: 3500, safe: 0, raw: "#a3242e", red: true },
    lamb: { n: "Хонины хавирганы котлет", k: 0.45, rho: 1050, cp: 3450, safe: 63, raw: "#a8323a", red: true },
    pork: { n: "Гахайн махан стейк", k: 0.46, rho: 1060, cp: 3500, safe: 63, raw: "#e3a4a0", red: false },
    chick: { n: "Тахианы цээж", k: 0.48, rho: 1070, cp: 3600, safe: 74, raw: "#efc0b0", red: false },
    patty: { n: "Татсан махан бифштекс", k: 0.42, rho: 1030, cp: 3300, safe: 71, raw: "#a5424a", red: true },
  };
  const DN = [["r", "Шүүстэй (rare) 52 °C", 52], ["mr", "Бага болсон (medium-rare) 57 °C", 57], ["m", "Дунд (medium) 63 °C", 63], ["mw", "Сайн болсон (medium-well) 68 °C", 68], ["w", "Бүрэн болсон (well done) 74 °C", 74]];
  const ME = { pan: { n: "Ширмэн тогоо (контакт)", hc: 450, top: 12, C: 1500, Pw: 2600 }, grill: { n: "Ширмэн тор (гриль)", hc: 170, top: 15, C: 2600, Pw: 3800 }, oven: { n: "Конвекцийн пийшин (сэнстэй)", hv: 32 } };
  const gpd = () => PD[pk(PD, P.prod, "beef")], gme = () => pk(ME, P.me, "pan");
  const target = () => P.prod === "beef" ? (DN.find((d) => d[0] === P.dn) || DN[1])[2] : gpd().safe;
  const lossF = (t) => 0.34 / (1 + Math.exp(-(t - 66) / 6)), L0 = lossF(0);
  const RED = [[0, "#a3242e"], [48, "#b22f3a"], [55, "#cf5560"], [60, "#d98a8c"], [66, "#c9a09a"], [72, "#9a8378"], [90, "#86705f"]];
  const PALE = [[0, "#efc0b0"], [50, "#efc6b8"], [58, "#f1d9cc"], [66, "#f2e7dc"], [74, "#f3eee6"], [95, "#ece2d4"]];
  const CRUST = [[0, null], [0.6, "#b77b46"], [1.5, "#8f5527"], [3, "#5b3318"], [5, "#24160c"]];

  /* ---- 3D: индукцийн плита, тогоо / тор / пийшин, мах, мэдрэгч, банз ---- */
  const HX = -1.4, HY = 0.22;
  X.add(X.rbox(3.8, HY, 2.9, 0.06, "#1e293b", { r: 0.2, m: 0.3 }), HX, 0, 0);
  const ringM = own(X, "#3f1d1d", { e: "#ff4d1f", ei: 0, r: 0.5 }), ring = new T.Mesh(new T.TorusGeometry(0.85, 0.035, 8, 48), ringM); ring.rotation.x = -Math.PI / 2; X.add(ring, HX, HY + 0.005, 0);
  for (const kx of [-0.9, 0.9]) X.add(X.cyl(0.13, 0.13, 0.06, "#0f172a"), HX + kx, HY, 1.15);
  const pan = new T.Group(); pan.add(X.lathe([[0.001, 0], [1.25, 0], [1.38, 0.22], [1.42, 0.24], [1.36, 0.24], [1.22, 0.05], [0.001, 0.05]], "#2a2a2e", { r: 0.55, m: 0.6, side: 2 }));
  { const hd = X.box(1.9, 0.07, 0.2, "#1f2937", { m: 0.5 }); hd.position.set(2.3, 0.16, 0); pan.add(hd); } X.add(pan, HX, HY, 0); X.tag(pan.children[0], "Ширмэн тогоо Ø 28 см (дулаан багтаамж ≈ 1.5 кЖ/К)");
  const bars = []; for (let i = -6; i <= 6; i++) bars.push(boxG(2.4, 0.06, 0.07, 0, 0, i * 0.18)); bars.push(boxG(0.08, 0.1, 2.4, -1.2, -0.04, 0), boxG(0.08, 0.1, 2.4, 1.2, -0.04, 0));
  const grill = new T.Mesh(mergeG(bars), own(X, "#202124", { m: 0.7, r: 0.45 })); X.add(grill, HX, HY + 0.06, 0); X.tag(grill, "Ширмэн гриль тор");
  const ovG = new T.Group(); { const gl = X.box(3.2, 1.5, 2.4, X.glass()); gl.renderOrder = 2; ovG.add(gl); const fr = X.box(3.3, 0.08, 2.5, "#475569", { m: 0.6 }); fr.position.y = 1.5; ovG.add(fr); const tr = X.box(2.6, 0.04, 1.8, "#9ca3af", { m: 0.8 }); tr.position.y = 0.04; ovG.add(tr); }
  X.add(ovG, HX, HY, 0); X.tag(ovG.children[0], "Конвекцийн пийшин (сэнстэй, h ≈ 32 Вт/(м²·К))");
  X.tag(X.add(X.rbox(2.6, 0.12, 1.9, 0.04, "#b98552", { r: 0.75 }), 2.5, 0, 0.5), "Амраах банз (мод)");
  const sg = new T.Group(); X.g.add(sg);
  const cv = document.createElement("canvas"); cv.width = 32; cv.height = 128; const cx = cv.getContext("2d"), ctex = new T.CanvasTexture(cv); ctex.encoding = T.sRGBEncoding;
  const sideM = own(X, "#ffffff", { r: 0.7, map: ctex }), topM = own(X, "#a3242e", { r: 0.75 }), botM = own(X, "#a3242e", { r: 0.75 });
  let geo = null, gTh = 0; const meat = new T.Mesh(new T.BufferGeometry(), [sideM, sideM, topM, botM, sideM, sideM]); sg.add(meat); X.tag(meat, "Мах — хажуу талд огтлолын болцын өнгө");
  const probe = new T.Group(); { const rd = X.cyl(0.014, 0.014, 1.0, "#d1d5db", { m: 0.9, r: 0.2 }); rd.rotation.z = Math.PI / 2; rd.position.x = 0.95; probe.add(rd); const hh = X.cyl(0.06, 0.06, 0.35, "#f97316"); hh.rotation.z = Math.PI / 2; hh.position.x = 1.62; probe.add(hh); } sg.add(probe);
  const pdv = new T.Group(); pdv.add(X.rbox(1.2, 0.55, 0.3, 0.06, "#f97316", { r: 0.5 })); const pscr = X.screen(0.95, 0.32, { px: 320, bg: "#111827", fg: "#fde68a" }); pscr.mesh.position.set(0, 0.29, 0.155); pdv.add(pscr.mesh);
  X.add(pdv, 1.6, 0, 1.9, -0.2); X.tag(pdv, "Зүүт термометр (τ ≈ 3 с)");
  const pn = panel(X, 3.0, 2.0, 5.4, 0.6, -1.4, { px: 900, ry: -0.4, tag: "Шарах явцын хуудас" });
  const NPT = isLow() ? 160 : 420, pa = new Float32Array(NPT * 3), life = new Float32Array(NPT), vr = rng(77);
  const ptG = new T.BufferGeometry(); ptG.setAttribute("position", new T.BufferAttribute(pa, 3));
  const ptM = new T.PointsMaterial({ color: X.col("#e5e7eb"), size: 0.08, transparent: true, opacity: 0.45, depthWrite: false });
  const pts = new T.Points(ptG, ptM); pts.frustumCulled = false; X.g.add(pts); for (let i = 0; i < NPT; i++) pa[i * 3 + 1] = -5;

  /* ---- төлөв ---- */
  let Tt = new Float64Array(NN), Tn = new Float64Array(NN), Tm = new Float64Array(NN), Wn = new Float64Array(NN);
  let ph = "idle", tS = 0, side = 0, flips = 0, lastF = 0, b0 = 0, b1 = 0, evap = 0, Tpan = 22, Tpr = 5, tOut = -1, cOut = 0, peak = -99, tPeak = 0, pwr = 0, evr = 0, lastPl = -9, flipA = 1, mv = 1, dirty = true;
  // зангилаа бүрийн ус кг/м² (72 % ус), гадаргууд нэмэлт нойтон хальс (хатаасан 0.03, нойтон 0.2 кг/м²); уурших боломжтой ус = Wn − шүүсээр гарсан (lossF) − холбогдмол ус (масс 20 %)
  const wInit = () => { const pd = gpd(), dx = num(P.th, 10, 50, 25) / 1000 / (NN - 1), f = P.dry ? 0.03 : 0.2; for (let i = 0; i < NN; i++) { const e = i === 0 || i === NN - 1; Wn[i] = 0.72 * pd.rho * dx * (e ? 0.5 : 1) + (e ? f : 0); } };
  function ensureGeo() {
    const th = num(P.th, 10, 50, 25); if (geo && gTh === th) return; if (geo) geo.dispose(); else meat.geometry.dispose();
    geo = new T.BoxGeometry(1.2, th / 100, 1.2); meat.geometry = geo; gTh = th;
    probe.position.y = (0.5 - num(P.pd, 20, 50, 50) / 100) * th / 100 * (1);
  }
  function init() { const t0 = num(P.t0, 2, 25, 5); Tt.fill(t0); Tm.fill(t0); Tn.fill(t0); wInit(); b0 = b1 = 0; evap = 0; side = 0; flips = 0; lastF = 0; tS = 0; tOut = -1; cOut = 0; peak = -99; tPeak = 0; Tpr = t0; Tpan = num(P.Tp, 120, 280, 220); evr = 0; pwr = 0; lastPl = -9; flipA = 1; }
  // ус гадаргуугаас 6 зангилаа (≈ 3–4 мм) хүртэл гүнээс шилжинэ (чийгийн миграц); ej — усыг нь хасах зангилаа
  let ej = 0;
  function evF(i, h, Ts, pd, dx) {
    if (Ts <= 25) return 0; const dir = i === 0 ? 1 : -1;
    for (let q = 0; q <= 6; q++) { const j = i + dir * q, av = Wn[j] - (lossF(Tm[j]) - L0 + 0.2) * pd.rho * dx * (q ? 1 : 0.5); if (av > 1e-6) { ej = j; return 0.35 * h / 1200 * Math.max(0, rhoV(Math.min(100, Ts)) - 0.009); } }
    return 0;
  }
  const core = () => Tt[(NN - 1) >> 1], pIdx = () => Math.round((NN - 1) * (1 - num(P.pd, 20, 50, 50) / 100));
  function sub(dt) {
    const pd = gpd(), L = num(P.th, 10, 50, 25) / 1000, dx = L / (NN - 1), a = pd.k / (pd.rho * pd.cp), C = pd.rho * pd.cp * dx / 2, me = gme(), m = ME[me];
    let h0 = 9, e0 = 22, h1 = 9, e1 = 22;
    if (ph === "cook") { if (me === "oven") { h0 = h1 = m.hv; e0 = e1 = num(P.Tp, 120, 280, 220); } else if (side === 0) { h0 = m.hc; e0 = Tpan; h1 = m.top; e1 = 35; } else { h1 = m.hc; e1 = Tpan; h0 = m.top; e0 = 35; } }
    const r = a * dt / (dx * dx);
    for (let i = 1; i < NN - 1; i++) Tn[i] = Tt[i] + r * (Tt[i - 1] - 2 * Tt[i] + Tt[i + 1]);
    // контактгүй гадаргуугийн ууршилт (Льюисийн аналоги h_m ≈ h/(ρ_а·c_а), гадаргуу хагас хуурай φ = 0.35)
    const ev0 = h0 < 100 ? evF(0, h0, Tt[0], pd, dx) : 0, j0 = ej, ev1 = h1 < 100 ? evF(NN - 1, h1, Tt[NN - 1], pd, dx) : 0, j1 = ej;
    Tn[0] = Tt[0] + dt / C * (pd.k * (Tt[1] - Tt[0]) / dx + h0 * (e0 - Tt[0]) - ev0 * LV);
    Tn[NN - 1] = Tt[NN - 1] + dt / C * (pd.k * (Tt[NN - 2] - Tt[NN - 1]) / dx + h1 * (e1 - Tt[NN - 1]) - ev1 * LV);
    if (ev0 > 0) { Wn[j0] -= ev0 * dt; evap += ev0 * dt; } if (ev1 > 0) { Wn[j1] -= ev1 * dt; evap += ev1 * dt; }
    // ууршилт: ус үлдсэн зангилаа 100 °C-ээс дээш халахгүй (илүү дулаан ууршилтад) — хатсан гадаргуу (царцдас) л халуун болно
    let er = 0;
    for (let i = 0; i < NN; i++) if (Tn[i] > 100 && Wn[i] > 0) { const eN = i === 0 || i === NN - 1, Ci = eN ? C : 2 * C, av = Wn[i] - (lossF(Tm[i]) - L0 + 0.2) * pd.rho * dx * (eN ? 0.5 : 1); if (av <= 0) continue; const dm = Math.min(av, Ci * (Tn[i] - 100) / LV); Wn[i] -= dm; Tn[i] -= dm * LV / Ci; evap += dm; er += dm / dt; }
    for (let s = 0; s < 2; s++) { const e = s ? NN - 1 : 0; if (Tn[e] > 110) { const db = dt * Math.exp((Tn[e] - 160) / 20) / 120; if (s) b1 = Math.min(6, b1 + db); else b0 = Math.min(6, b0 + db); } }
    evr = er;
    if (ph === "cook" && me !== "oven") { const qm = side === 0 ? h0 * (Tpan - Tt[0]) : h1 * (Tpan - Tt[NN - 1]); pwr = m.Pw * clamp((num(P.Tp, 120, 280, 220) - Tpan) / 8, 0, 1); Tpan += dt * (pwr - 3.5 * (Tpan - 22) - qm * AM) / m.C; }
    else pwr = ph === "cook" ? 1 : 0;
    for (let i = 0; i < NN; i++) { const v = clamp(fin(Tn[i], 22), -30, 400); Tt[i] = v; if (v > Tm[i]) Tm[i] = v; }
    Tpr += (Tt[pIdx()] - Tpr) * (1 - Math.exp(-dt / 3));
    tS += dt;
  }
  function dtMax() { const pd = gpd(), L = num(P.th, 10, 50, 25) / 1000, dx = L / (NN - 1), a = pd.k / (pd.rho * pd.cp), hmx = gme() === "oven" ? 140 : ME[gme()].hc; return 0.45 * dx * dx / a / (1 + hmx * dx / pd.k); }
  const loss = () => { let s = 0; for (let i = 0; i < NN; i++) s += lossF(Tm[i]) - L0; const pd = gpd(), mass = pd.rho * num(P.th, 10, 50, 25) / 1000; return (s / NN + evap / mass) * 100; };
  const grey = () => { let n = 0; for (let i = 0; i < NN; i++) if (Tm[i] >= 70) n++; return n * num(P.th, 10, 50, 25) / (NN - 1); };
  function flip(auto) {
    if (ph !== "cook") { X.note("Мах галан дээр байхгүй байна", true); return; }
    if (gme() === "oven") { if (!auto) X.note("Пийшинд хоёр талаас жигд халдаг — эргүүлэх шаардлагагүй"); return; }
    side = 1 - side; flips++; lastF = tS; flipA = 0; if (flips === 1) X.step(2);
  }
  function out() {
    if (ph !== "cook") { X.note("Эхлээд махыг галд тавина уу", true); return; }
    ph = "rest"; tOut = tS; cOut = core(); peak = cOut; tPeak = tS; mv = 0; X.step(3);
    X.row(["Галаас авав", nf(tS / 60, 2), nf(cOut, 1), nf(Tpr, 1), `${nf(b0, 1)} / ${nf(b1, 1)}`, `${ME[gme()].n}, ${flips} удаа эргүүлсэн, тогоо ${nf(Tpan, 0)} °C`]);
  }
  function finish() {
    ph = "done"; const tg = target(), pd = gpd(), ls = loss(), gr = grey(), crust = Math.max(b0, b1), dT = peak - cOut, beef = P.prod === "beef";
    const ok = beef ? Math.abs(peak - tg) <= 2 : peak >= tg && peak <= tg + 6, cOk = crust >= 0.6 && crust <= 3.2;
    X.row(["Амраалт (carryover)", nf((tPeak - tOut) / 60, 2), nf(peak, 1), `+${nf(dT, 1)}`, `${nf(ls, 1)} % алдагдал`, `саарал бүс ${nf(gr, 1)} мм${ok ? ", зорилтод хүрсэн" : ", зорилт алдсан"}`]);
    X.step(4);
    X.result(`<b>${pd.n}, ${num(P.th, 10, 50, 25)} мм, ${ME[gme()].n}:</b> галаас <b>${nf(cOut, 1)} °C</b>-д авч, амраах үед гол <b>+${nf(dT, 1)} °C</b> өсөж <b>${nf(peak, 1)} °C</b> (зорилт ${tg} °C${beef ? " ± 2" : ", аюулгүйн доод хязгаар"}) — ${ok ? "✓ тохирсон" : peak < tg ? "✗ дутуу болсон" + (beef ? "" : " — аюулгүй биш, дахин халаана") : "✗ хэт болсон"}.<br>` +
      `Шаржилт ${nf(b0, 1)} / ${nf(b1, 1)} (${cOk ? "алтан бор" : crust < 0.6 ? "цайвар — гадаргуу нойтон байсан эсвэл T бага" : "хэт харласан"}), саарал бүс <b>${nf(gr, 1)} мм</b>, жингийн алдагдал <b>${nf(ls, 1)} %</b> (ууршилт ${nf(evap * AM * 1000, 0)} г). ` +
      `${flips > 3 ? "Олон эргүүлэлт хоёр гадаргууг ээлжлэн хөргөж саарал бүсийг нимгэрүүлж, хугацааг богиносгоно." : gme() !== "oven" ? "Цөөн эргүүлэлтэд контакт тал удаан халж саарал бүс зузаарна — 30–60 с тутам эргүүлж харьцуул." : ""} Carryover нь зузаан, гадаргуугийн T-ээс хамаарна — зорилтоос ${nf(dT, 0)} °C өмнө авах.`);
  }
  function drawCut() {
    const pd = gpd(), st = pd.red ? RED : PALE;
    for (let y = 0; y < 128; y++) { const i = Math.round((1 - y / 127) * (NN - 1)); cx.fillStyle = ramp(st, Tm[i]); cx.fillRect(0, y, 32, 1); }
    const cb = (b, base) => b < 0.05 ? base : ramp([[0, base], ...CRUST.slice(1)], b);
    cx.fillStyle = cb(b1, ramp(st, Tm[NN - 1])); cx.fillRect(0, 0, 32, 3); cx.fillStyle = cb(b0, ramp(st, Tm[0])); cx.fillRect(0, 125, 32, 3); ctex.needsUpdate = true;
    recol(X, topM, cb(b1, ramp(st, Tm[NN - 1]))); recol(X, botM, cb(b0, ramp(st, Tm[0])));
  }
  function visual() {
    const me = gme(); pan.visible = me === "pan"; grill.visible = me === "grill"; ovG.visible = me === "oven";
    ringM.emissiveIntensity = me === "oven" ? 0 : clamp(ph === "cook" ? pwr / (ME[me].Pw || 1) * 1.6 : ph === "idle" ? 0.5 : 0, 0, 1.6);
  }
  function draw() {
    drawCut(); visual(); const tg = target();
    pscr.set([`${nf(Tpr, 1)} °C`, `зорилт ${tg}`]);
    const rows = [["Бүтээгдэхүүн", `${gpd().n}, ${num(P.th, 10, 50, 25)} мм`], ["Арга", `${ME[gme()].n}`], ["Хугацаа", `${nf(tS / 60, 2)} мин`], ["Тогоо / орчин", gme() === "oven" ? `${num(P.Tp, 120, 280, 220)} °C` : `${nf(Tpan, 0)} °C, ${grp(pwr)} Вт`], ["Гол (төв) / мэдрэгч", `${nf(core(), 1)} / ${nf(Tpr, 1)} °C`, core() >= tg ? "#4ade80" : "#f8fafc"], ["Гадаргуу доод / дээд", `${nf(Tt[side ? NN - 1 : 0], 0)} / ${nf(Tt[side ? 0 : NN - 1], 0)} °C`], ["Шаржилт", `${nf(b0, 2)} / ${nf(b1, 2)}`], ["Эргүүлсэн", `${flips} удаа`]];
    const st = ph === "idle" ? ["Тавих товчоор эхлүүлнэ", "#94a3b8"] : ph === "cook" ? [evr > 0.004 ? "Шаржигнаж байна — гадаргуугийн ус ууршиж байна" : "Майярын урвал — шаржилт явж байна", "#fbbf24"] : ph === "rest" ? ["Амрааж байна — carryover", "#60a5fa"] : ["Дууссан", "#4ade80"];
    sheet(pn.scr, "ШАРАХ ЯВЦ", rows, st[0], st[1]);
  }
  function setChart() { X.chartCfg({ x: "Хугацаа, мин", y: "T, °C", type: "line", series: [{ n: "Гол (төв)", c: "#e11d48" }, { n: "Мэдрэгч", c: "#f59e0b" }, { n: "Контакт гадаргуу", c: "#7c3aed" }, { n: "Тогоо / орчин", c: "#64748b" }], lines: [{ y: target(), n: "Зорилт", c: "#16a34a" }] }); }
  function place(dt) {
    const th = gTh / 100, me = gme(), base = me === "grill" ? HY + 0.12 : me === "oven" ? HY + 0.08 : HY + 0.05;
    if (mv < 1) mv = Math.min(1, mv + dt / 0.8); const onB = ph === "rest" || ph === "done", e = ease(mv);
    const x0 = HX, y0 = base + th / 2, x1 = 2.5, y1 = 0.12 + th / 2, x = onB ? lerp(x0, x1, e) : x0, y = onB ? lerp(y0, y1, e) + Math.sin(e * Math.PI) * 0.6 : y0;
    if (flipA < 1) flipA = Math.min(1, flipA + dt / 0.45);
    sg.position.set(x, y + Math.sin(flipA * Math.PI) * 0.35, onB ? lerp(0, 0.5, e) : 0);
    meat.rotation.x = Math.PI * (flips - 1 + ease(flipA)) * (flips > 0 ? 1 : 0);
  }
  function particles(dt) {
    const rate = ph === "cook" ? clamp(evr * 60, 0, 1) : 0, burnt = Math.max(b0, b1) > 4; recol(X, ptM, burnt ? "#6b7280" : "#e5e7eb");
    for (let i = 0; i < NPT; i++) {
      if (life[i] > 0) { life[i] -= dt; pa[i * 3 + 1] += dt * 0.9; pa[i * 3] += dt * 0.08 * Math.sin(life[i] * 7 + i); if (life[i] <= 0) pa[i * 3 + 1] = -5; }
      else if (vr() < rate * dt * 6) { const a = vr() * TAU; life[i] = 0.8 + vr() * 0.9; pa[i * 3] = sg.position.x + Math.cos(a) * 0.7; pa[i * 3 + 1] = sg.position.y; pa[i * 3 + 2] = sg.position.z + Math.sin(a) * 0.7; }
    }
    ptG.attributes.position.needsUpdate = true;
  }
  const I = {
    title: "Шарах дулааны боловсруулалт: голын температур, шаржилт, эргүүлэх, амраах",
    goal: "Махыг <b>тогоо, гриль эсвэл конвекцийн пийшинд</b> шарахад зузаан, анхны T, тогооны T, <b>эргүүлэх давтамж</b>, гадаргууг <b>хатаах</b> эсэх нь голын T-ийн өсөлт, <b>Майярын шаржилт</b>, саарал бүс, шүүсний алдагдалд хэрхэн нөлөөлөхийг 1D дулаан дамжуулалаар загварчлах; <b>галаас авах T-г carryover-оор</b> урьдчилан тооцож зорилтот (аюулгүй) голын T-д хүрэх.",
    kit: ["Индукцийн плита 2.6 кВт", "Ширмэн тогоо Ø 28 см / ширмэн гриль тор", "Конвекцийн пийшин", "Зүүт термометр (термопар, τ ≈ 3 с)", "Хавчуур", "Амраах модон банз", "Цаасан алчуур"],
    theory: "<p><b>Дулаан дамжуулал:</b> ∂T/∂t = α·∂²T/∂x², α = k/(ρc<sub>p</sub>) ≈ 1.3·10<sup>−7</sup> м²/с; хилийн нөхцөл −k·∂T/∂x = h·(T<sub>орчин</sub> − T<sub>s</sub>). Контакт h ≈ 450 (тогоо), 170 (тор) Вт/(м²·К), сэнстэй пийшин ≈ 32, агаар ≈ 10. Тогоо: C<sub>т</sub>·dT/dt = P − q·A — хүйтэн мах тавихад тогооны T унана.</p>" +
      "<p><b>Ууршилтын тавцан:</b> гадаргуу нойтон бол T<sub>s</sub> ≤ 100 °C, илүү дулаан ууршилтад (L = 2.26 МЖ/кг) зарцуулагдана; хатаасан гадаргуу хурдан 140–170 °C-т хүрч <b>Майярын урвал</b> (шаржилтын индекс dB/dt ∝ e<sup>(T−160)/20</sup>, 1 — алтан бор, ≥ 4 — харласан) эхэлнэ. Ус дууссан зангилаа л 100 °C-ээс дээш халж <b>царцдас</b> үүснэ. Контактгүй гадаргуу 100 °C-ээс доош ч ууршина: ṁ = φ·h/(ρ<sub>а</sub>c<sub>а</sub>)·(ρ<sub>v,ханасан</sub>(T<sub>s</sub>) − ρ<sub>v,агаар</sub>), φ ≈ 0.35 (сургалтын утга) — амраах үед гадаргууг хөргөж carryover-ийг багасгана.</p>" +
      "<p><b>Эргүүлэх:</b> олон эргүүлэлтэд хоёр гадаргуу ээлжлэн халж-хөрч, голын T жигд өсөж саарал (T<sub>max</sub> ≥ 70 °C) бүс нимгэн, хугацаа богино. <b>Carryover:</b> галаас авсны дараа гадаргуугийн дулаан төв рүү шилжиж гол өснө — зузаан стейкэд дунд галд 3–8 °C, нимгэн стейкийг хэт халуун тогоонд түргэн шарвал 10 °C-ээс их. Шүүсний алдагдал ≈ Σ f(T<sub>max</sub>), f — уургийн денатурацын сигмоид (≈ 34 % хүртэл), + ууршилт.</p>" +
      "<p><b>Голын T (сургалтын утга):</b> тахиа 74 °C, татсан мах 71 °C, гахай/хонь 63 °C (+3 мин амраах), үхрийн стейк — болцын зэргээр 52–74 °C.</p>",
    safety: "Халуун тос үсэрнэ — махыг тогоонд өөрөөсөө холдуулж тавина. Шаржигнасан утаа, тосны гал гарвал таглаж унтраана, ус бүү цац. Тахиа, татсан махыг заавал аюулгүйн голын T хүртэл болгоно; термометрийн зүүг хэрэглээ бүрийн дараа ариутгана.",
    steps: ["Бүтээгдэхүүн, зузаан, анхны T, аргыг сонгоно", "Тогоог халааж махыг тавина", "Эргүүлж, голын T ба шаржилтыг хянана", "Зорилтоос өмнө галаас авч амраана (carryover)", "Голын оргил, шаржилт, саарал бүс, алдагдлыг үнэлнэ"],
    params: [
      { k: "prod", n: "Бүтээгдэхүүн", opts: Object.entries(PD).map(([k, v]) => [k, v.n]), v: "beef" },
      { k: "dn", n: "Болцын зэрэг (үхрийн мах)", opts: DN.map((d) => [d[0], d[1]]), v: "mr" },
      { k: "me", n: "Арга", opts: Object.entries(ME).map(([k, v]) => [k, v.n]), v: "pan" },
      { k: "th", n: "Зузаан", u: "мм", min: 10, max: 50, step: 1, v: 25 },
      { k: "t0", n: "Анхны T", u: "°C", min: 2, max: 25, step: 1, v: 5 },
      { k: "Tp", n: "Тогоо / пийшингийн T", u: "°C", min: 120, max: 280, step: 5, v: 220 },
      { k: "auto", n: "Автоматаар эргүүлэх", bool: true, v: true },
      { k: "fl", n: "Эргүүлэх давтамж", u: "с", min: 15, max: 240, step: 15, v: 60 },
      { k: "dry", n: "Гадаргууг алчуураар хатаасан", bool: true, v: true },
      { k: "pd", n: "Мэдрэгчийн гүн (дээд гадаргуугаас)", u: "%", min: 20, max: 50, step: 5, v: 50 },
      { k: "spd", n: "Хурдасгал", u: "×", min: 5, max: 60, step: 5, v: 20 },
    ],
    actions: [{ k: "go", n: "Тавих (эхлүүлэх)", pri: true, icon: "play" }, { k: "flip", n: "Эргүүлэх", icon: "refresh" }, { k: "out", n: "Галаас авч амраах", icon: "check" }],
    chart: { x: "Хугацаа, мин", y: "T, °C", type: "line", series: [] },
    cols: ["Үе", "t, мин", "Гол, °C", "Мэдрэгч, °C", "Шаржилт (доод/дээд)", "Тайлбар"],
    view: { pos: [0.6, 4.6, 6.2], target: [-0.4, 0.4, 0.2] },
    reset() { ph = "idle"; ensureGeo(); init(); mv = 1; setChart(); X.plotClear(); X.result(null); dirty = true; },
    onParam(k) {
      if (k === "th" || k === "prod" || k === "t0" || k === "me" || k === "dry") { if (ph !== "idle") X.note("Дээжийн нөхцөл өөрчлөгдөв — шинэ дээж бэлтгэв"); ph = "idle"; ensureGeo(); init(); mv = 1; X.plotClear(); }
      if (k === "pd") { ensureGeo(); probe.position.y = (0.5 - num(P.pd, 20, 50, 50) / 100) * gTh / 100; }
      if (k === "prod" || k === "dn") setChart();
      dirty = true;
    },
    onAction(k) {
      if (k === "go") {
        if (ph === "cook" || ph === "rest") { X.note("Шарах явц үргэлжилж байна"); return; }
        ensureGeo(); init(); ph = "cook"; mv = 1; X.plotClear(); setChart(); X.result(null); X.step(0); X.step(1);
      } else if (k === "flip") flip(false); else if (k === "out") out();
      dirty = true; X.sync();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); place(dt); particles(dt);
      if (ph === "idle") { const tp = num(P.Tp, 120, 280, 220); Tpan += (tp - Tpan) * Math.min(1, dt * 2); }
      if (ph === "cook" || ph === "rest") {
        let simT = dt * num(P.spd, 5, 60, 20); const hm = Math.max(0.02, dtMax()); let it = 0;
        while (simT > 1e-9 && it++ < 400) { const h = Math.min(hm, simT); sub(h); simT -= h;
          if (ph === "cook" && P.auto && gme() !== "oven" && tS - lastF >= num(P.fl, 15, 240, 60)) flip(true);
          if (ph === "rest") { const c = core(); if (c > peak) { peak = c; tPeak = tS; } else if ((c < peak - 0.3 && tS - tPeak > 60) || tS - tOut > 900) { finish(); break; } }
          if (ph === "cook" && tS > 3600) { X.note("60 мин хэтэрлээ — галаас авав", true); out(); }
          if (tS - lastPl >= 4) { lastPl = tS; const tm = +(tS / 60).toFixed(3); X.plot(0, tm, +core().toFixed(2)); X.plot(1, tm, +Tpr.toFixed(2)); X.plot(2, tm, +Tt[side ? NN - 1 : 0].toFixed(1)); X.plot(3, tm, ph === "cook" ? +(gme() === "oven" ? num(P.Tp, 120, 280, 220) : Tpan).toFixed(1) : 22); }
        }
        dirty = true;
      }
      if (dirty && g10(dt)) { dirty = false; draw(); }
    },
    read() { return [["Гол", nf(core(), 1), "°C"], ["Мэдрэгч", nf(Tpr, 1), "°C"], ["Шаржилт", nf(Math.max(b0, b1), 2)], ["Алдагдал", nf(loss(), 1), "%"]]; },
    busy: () => ph === "cook" || ph === "rest" || flipA < 1,
    snap: () => ({ ph, tS: +tS.toFixed(2), side, flips, lastF: +lastF.toFixed(2), W: Array.from(Wn, (v) => +v.toFixed(5)), b0, b1, evap, Tpan, Tpr, tOut, cOut, peak, tPeak, T: Array.from(Tt, (v) => +v.toFixed(3)), Tm: Array.from(Tm, (v) => +v.toFixed(3)) }),
    load(s) {
      if (!s || typeof s !== "object") return;
      ensureGeo(); const t0 = num(P.t0, 2, 25, 5);
      ph = ["idle", "cook", "rest", "done"].includes(s.ph) ? s.ph : "idle";
      Tt = arr(s.T, NN, -30, 400, t0); Tm = arr(s.Tm, NN, -30, 400, t0); tS = num(s.tS, 0, 1e5, 0); side = s.side ? 1 : 0; flips = clamp(+s.flips | 0, 0, 9999); lastF = num(s.lastF, 0, 1e5, 0);
      wInit(); if (Array.isArray(s.W) && s.W.length === NN) Wn = arr(s.W, NN, 0, 5, 0); b0 = num(s.b0, 0, 6, 0); b1 = num(s.b1, 0, 6, 0); evap = num(s.evap, 0, 50, 0); Tpan = num(s.Tpan, -30, 400, 22); Tpr = num(s.Tpr, -30, 400, t0);
      tOut = num(s.tOut, -1, 1e5, -1); cOut = num(s.cOut, -30, 400, 0); peak = num(s.peak, -99, 400, -99); tPeak = num(s.tPeak, 0, 1e5, 0); flipA = 1; mv = 1; dirty = true;
    },
    dispose() { if (geo) geo.dispose(); ctex.dispose(); sideM.dispose(); topM.dispose(); botM.dispose(); ptG.dispose(); ptM.dispose(); },
  };
  return I;
};

/* ======================= recipe — жор масштаблах, ууршилт, давсны тэнцвэр, орц орлуулах ======================= */
M.recipe = (X) => {
  const P = X.p, g8 = gate(8);
  // үндсэн жор «Махан ногоотой зутантай шөл», 10 порц: нэр, тоо, хэмжүүр, г/хэмжүүр (аяга 240 мл, х.х 15 мл, ц.х 5 мл), өнгө
  const BASE = [
    ["Үхрийн мах (ясгүй)", 700, "г", 1, "#9b2c2c"], ["Төмс (цэвэр)", 600, "г", 1, "#e7d3a1"], ["Лууван (цэвэр)", 200, "г", 1, "#f08a2c"], ["Сонгино (цэвэр)", 150, "г", 1, "#f5ecd7"],
    ["Ус", 8, "аяга", 240, "#93c5fd"], ["Цөцгийн тос", 3, "х.х", 14, "#fde68a"], ["Гурил (зутан)", 0.5, "аяга", 125, "#f5f5f4"], ["Давс", 2, "х.х", 18, "#e5e7eb"], ["Хар перец", 1, "ц.х", 2.3, "#1f2937"], ["Лаврын навч", 2, "ш", 0.2, "#65a30d"],
  ].map(([n, q, u, gu, c]) => ({ n, q, u, gu, c, g: q * gu }));
  const KET = { p5: { n: "Тогоо 5 л (Ø 22 см)", V: 5, D: 0.22, Pw: 2 }, p20: { n: "Тогоо 20 л (Ø 32 см)", V: 20, D: 0.32, Pw: 3.5 }, p50: { n: "Тогоо 50 л (Ø 42 см)", V: 50, D: 0.42, Pw: 5 },
    k100: { n: "Хоол чанах зуух 100 л (Ø 60 см)", V: 100, D: 0.6, Pw: 18 }, k250: { n: "Хоол чанах зуух 250 л (Ø 80 см)", V: 250, D: 0.8, Pw: 27 }, tilt: { n: "Хөмрөгддөг хайруул 80 л (0.9×0.6 м)", V: 80, A: 0.54, Pw: 12 } };
  const BOIL = { gen: { n: "Зөөлөн буцалгах (≈ 10 кг/(м²·ц))", E: 10 }, roll: { n: "Хүчтэй буцалгах (≈ 25 кг/(м²·ц))", E: 25 }, lid: { n: "Таглаатай, зөөлөн (≈ 2.5 кг/(м²·ц))", E: 2.5 } };
  const FAT = { butter: { n: "Цөцгийн тос (82 % өөх)", f: 0.82 }, oil: { n: "Ургамлын тос (100 %)", f: 1 }, ghee: { n: "Шар тос (99.5 %)", f: 0.995 } };
  const THK = { flour: { n: "Улаан буудайн гурил", p: 1 }, corn: { n: "Эрдэнэ шишийн цардуул (×1.9)", p: 1.9 }, pot: { n: "Төмсний цардуул (×2.3)", p: 2.3 } };
  const STK = { water: { n: "Ус", salt: 0 }, bouil: { n: "Шөлний хуурай холимог 10 г/л (45 % давс)", salt: 4.5 } };
  const area = (k) => k.A || Math.PI * k.D * k.D / 4;
  const BE = BOIL.gen.E * area(KET.p5) * 1000, RAW0 = sum(BASE.map((b) => b.g)), OUT0 = RAW0 - BE, SALT0 = BASE[7].g, WAT0 = BASE[4].g, SP = SALT0 / OUT0;
  const FIX = [0, 1, 2, 3, 8, 9].reduce((a, i) => a + BASE[i].g, 0);
  const gk = () => KET[pk(KET, P.ket, "k100")];
  function calc(N, S, lin) {
    const k = gk(), bo = BOIL[pk(BOIL, P.boil, "gen")], fa = FAT[pk(FAT, P.fat, "butter")], th = THK[pk(THK, P.thk, "flour")], st = STK[pk(STK, P.stock, "water")];
    const tgt = N * S, CF = tgt / OUT0, A = area(k), E = bo.E * A * num(P.tm, 30, 120, 60) / 60 * 1000;
    const fatB = BASE[5].g * CF, fatS = fatB * 0.82 / fa.f;
    let water = WAT0 * CF; if (!lin && P.wadj) water = Math.max(0, WAT0 * CF - (BE * CF - E)); if (!lin && fa !== FAT.butter) water += fatB * 0.16;
    const stS = st.salt * water / 1000, stM = st.salt ? water / 100 : 0, thk = BASE[6].g * CF / th.p;
    const salt = !lin && P.sadj === "conc" ? Math.max(0, SP * tgt - stS) : SALT0 * CF;
    const raw = FIX * CF + water + fatS + thk + salt + stM, out = Math.max(raw * 0.05, raw - E), sT = salt + stS, liq = Math.max(0.05, (water - E) / 1000);
    return { N, S, tgt, CF, A, E, water, fatS, thk, salt, stS, stM, sT, raw, out, sp: sT / out * 100, ceq: thk * th.p / liq, fill: raw / 1030 / k.V, heat: raw / 1000 * 3.9 * 80 / k.Pw / 60, k, bo, fa, th, st };
  }
  const cur = () => calc(num(P.n, 10, 400, 120), num(P.s, 250, 450, 350));

  /* ---- 3D: плита, тогоо/зуух, хайруул, орцын савнууд, давсны хэмжүүр ---- */
  const KX = -3.0, KZ = -0.4;
  X.add(X.rbox(4.4, 0.2, 3.6, 0.05, "#334155", { r: 0.4, m: 0.4 }), KX, 0, KZ);
  const ringM = own(X, "#3f1d1d", { e: "#ff5a1f", ei: 0.9, r: 0.5 }), ring = new T.Mesh(new T.TorusGeometry(1, 0.03, 8, 48), ringM); ring.rotation.x = -Math.PI / 2; X.add(ring, KX, 0.205, KZ);
  const ket = X.add(X.lathe([[0.001, 0], [0.95, 0], [1, 0.06], [1, 1], [1.06, 1.03]], "#b8c0ca", { m: 0.85, r: 0.3, side: 2 }), KX, 0.2, KZ); X.tag(ket, "Тогоо / хоол чанах зуух");
  const soupM = own(X, "#c58a4a", { r: 0.35 }), soup = X.add(X.cyl(1, 1, 1, soupM, { seg: 40 }), KX, 0.21, KZ);
  const tilt = tray(X, 9, 1.5, 6, "#b8c0ca"); X.add(tilt, KX, 0.2, KZ); X.tag(tilt.children[0], "Хөмрөгддөг хайруул 80 л — гадаргуу их, ууршилт их");
  const tsoup = X.box(8.8, 1, 5.8, soupM); tilt.add(tsoup); tsoup.position.y = 0.03;
  const NI = 8, HI = [0, 1, 2, 3, 5, 6, 7, 8];
  const trM = imesh(X, boxG(1.05, 0.05, 1.05), own(X, "#cbd5e1", { m: 0.75, r: 0.3 }), NI); X.tag(trM, "Орцын GN 1/6 савнууд — масштабласан хэмжээгээр");
  const hpG = new T.CylinderGeometry(0.02, 1, 1, 16); hpG.translate(0, 0.5, 0); const hpM = imesh(X, hpG, own(X, "#ffffff", { r: 0.85 }), NI); tint(hpM, NI, "#ffffff", X);
  HI.forEach((bi, i) => { put(trM, i, 2.3 + (i % 4) * 1.2, 0, 0.7 + ((i / 4) | 0) * 1.2); hpM.setColorAt(i, X.col(BASE[bi].c)); }); trM.instanceMatrix.needsUpdate = true;
  const dv = X.device({ w: 1.4, h: 0.55, d: 0.9, color: "#e2e8f0", screen: { w: 1.0, h: 0.3, y: 0.36, px: 320 } }); X.add(dv.g, 2.9, 0, -1.6); X.tag(dv.g, "Давсны хэмжүүр (кондуктометр, NaCl %)");
  const pn = panel(X, 3.2, 2.4, 6.4, 0.6, -1.7, { px: 900, ry: -0.5, tag: "Масштаблалтын хуудас" });
  const NPT = isLow() ? 120 : 320, pa = new Float32Array(NPT * 3), life = new Float32Array(NPT), vr = rng(91);
  const ptG = new T.BufferGeometry(); ptG.setAttribute("position", new T.BufferAttribute(pa, 3)); for (let i = 0; i < NPT; i++) pa[i * 3 + 1] = -5;
  const ptM = new T.PointsMaterial({ color: X.col("#f1f5f9"), size: 0.12, transparent: true, opacity: 0.35, depthWrite: false }), pts = new T.Points(ptG, ptM); pts.frustumCulled = false; X.g.add(pts);

  /* ---- төлөв ---- */
  let seed = 1, scd = false, nt = 0, tr = null, fx = null, an = null, dirty = true;
  function trial() {
    const c = cur(), r = rng(seed + nt * 131), Ea = c.E * Math.max(0.3, 1 + 0.12 * r.g()), out = Math.max(c.raw * 0.05, c.raw - Ea), liq = Math.max(0.05, (c.water - Ea) / 1000);
    return { c, Ea, out, sp: c.sT / out * 100 + 0.015 * r.g(), ceq: c.thk * c.th.p / liq, dev: (out - c.tgt) / c.tgt * 100 };
  }
  const okT = (t) => Math.abs(t.dev) <= 3 && t.sp >= 0.9 && t.sp <= 1.1 && t.ceq >= 25 && t.ceq <= 45 && t.c.fill >= 0.2 && t.c.fill <= 0.85;
  function geom() {
    const c = cur(), k = c.k, isT = !!k.A; tilt.visible = isT; ket.visible = soup.visible = ring.visible = !isT;
    const R = isT ? 3 : k.D * 5, H = isT ? 1.5 : k.V / 1000 / (Math.PI * (k.D / 2) ** 2) * 10, f = clamp(c.raw / 1030 / k.V, 0.01, 1);
    ket.scale.set(R, H, R); ring.scale.set(R * 0.9, R * 0.9, 1); soup.scale.set(R * 0.97, Math.max(0.01, f * H * 0.97), R * 0.97); tsoup.scale.y = Math.max(0.01, f * 1.4);
    const ms = [c.CF * BASE[0].g, c.CF * BASE[1].g, c.CF * BASE[2].g, c.CF * BASE[3].g, c.fatS, c.thk, c.salt, c.CF * BASE[8].g];
    ms.forEach((g, i) => { const s = clamp(0.1 + 0.3 * Math.cbrt(g / 1000), 0.08, 0.5); put(hpM, i, 2.3 + (i % 4) * 1.2, 0.05, 0.7 + ((i / 4) | 0) * 1.2, s, s * 0.8, s); });
    hpM.instanceMatrix.needsUpdate = true; if (hpM.instanceColor) hpM.instanceColor.needsUpdate = true;
    return { R, H, f, isT };
  }
  let G = null;
  function draw() {
    const c = cur(), rows = [["Хувиргах коэффициент CF", `${nf(c.CF, 3)} (${c.N} × ${c.S} г)`], ["Тогоо / дүүргэлт", `${c.k.n.split(" (")[0]} / ${nf(c.fill * 100, 0)} %`, c.fill > 0.85 || c.fill < 0.2 ? "#f87171" : "#4ade80"],
      ["Ууршилт: үндсэн×CF / шинэ", `${grp(BE * c.CF)} / ${grp(c.E)} г`], ["Ус", `${grp(c.water)} г${P.wadj ? " (засв.)" : ""}`], ["Давс нийт / эцсийн %", `${grp(c.sT)} г / ${nf(c.sp, 2)} %`, c.sp < 0.9 || c.sp > 1.1 ? "#f87171" : "#4ade80"],
      ["Өтгөрүүлэгч (гурилаар)", `${nf(c.ceq, 0)} г/л`, c.ceq < 25 || c.ceq > 45 ? "#fbbf24" : "#4ade80"], ["Буцалтал халах", `${nf(c.heat, 0)} мин`], ["Тооцсон гарц", `${grp(c.out)} г (зорилт ${grp(c.tgt)})`]];
    const st = !scd ? ["Масштаблах товчийг дар", "#94a3b8"] : !tr ? ["Туршилтын чаналт хийнэ", "#94a3b8"] : okT(tr) ? ["Туршилт: бүх үзүүлэлт хүлцэлд", "#4ade80"] : ["Туршилт: засвар шаардлагатай", "#fbbf24"];
    sheet(pn.scr, "ЖОР МАСШТАБЛАХ — ЗУТАНТАЙ ШӨЛ", rows, st[0], st[1]);
    dv.scr.set(tr ? [`NaCl ${nf(tr.sp, 2)} %`, okT(tr) ? "ХЭВИЙН" : tr.sp > 1.1 ? "ДАВСТАЙ" : tr.sp < 0.9 ? "ДАВС БАГА" : "ШАЛГА"] : ["NaCl —", "ДЭЭЖ"]);
  }
  function setChart() {
    X.chartCfg({ x: "Порцын тоо", y: "Эцсийн давс, %", type: "both", series: [{ n: "Шугаман масштаб (засваргүй)", c: "#e11d48" }, { n: "Одоогийн тохиргоо", c: "#2563eb" }, { n: "Туршилт", c: "#16a34a" }], lines: [{ y: 0.9, n: "0.9 %", c: "#94a3b8" }, { y: 1.1, n: "1.1 %", c: "#94a3b8" }] });
    const S = num(P.s, 250, 450, 350), a = [], b = []; for (let N = 10; N <= 400; N += 15) { a.push([N, +calc(N, S, true).sp.toFixed(3)]); b.push([N, +calc(N, S, false).sp.toFixed(3)]); }
    X.plotSet(0, a); X.plotSet(1, b); if (tr) X.plotSet(2, [[tr.c.N, +tr.sp.toFixed(3)]]);
  }
  function scaleAct() {
    const c = cur(); scd = true; fx = null; X.step(0); X.step(1); X.step(2);
    X.row(["Хувиргах коэффициент", `${grp(OUT0)} г (10 порц)`, `${grp(c.tgt)} г`, "CF", nf(c.CF, 3)]);
    BASE.forEach((b, i) => {
      let g = b.g * c.CF, note = "×CF", n = b.n;
      if (i === 4) { g = c.water; note = P.wadj ? `ууршилт засварласан (${grp(BE * c.CF)} → ${grp(c.E)} г)` : "×CF"; }
      else if (i === 5) { g = c.fatS; n = c.fa.n.split(" (")[0]; note = c.fa === FAT.butter ? "×CF" : "өөхөөр тэнцүүлсэн ×0.82/f"; }
      else if (i === 6) { g = c.thk; n = c.th.n.split(" (")[0]; note = c.th.p === 1 ? "×CF" : `÷${c.th.p} (өтгөрүүлэх хүч)`; }
      else if (i === 7) { g = c.salt; note = P.sadj === "conc" ? `эцсийн массын ${nf(SP * 100, 2)} %${c.stS ? " − холимгийн давс" : ""}` : "×CF"; }
      else if (i === 9) note = `${Math.max(1, Math.round(b.q * c.CF))} ш`;
      X.row([n, `${b.q} ${b.u} = ${nf(b.g, 1)} г`, i === 9 ? `${Math.max(1, Math.round(b.q * c.CF))} ш` : grp(g), i === 9 ? "ш" : "г", note]);
    });
    if (c.stM) X.row(["Шөлний хуурай холимог", "—", grp(c.stM), "г", `давс ${grp(c.stS)} г агуулна`]);
    X.note(`CF = ${nf(c.CF, 3)}: ${c.N} порц × ${c.S} г`);
  }
  function trialAct() {
    if (an) return; if (!scd) { X.note("Эхлээд жорыг масштаблана уу", true); return; }
    nt++; tr = trial(); fx = null; an = { t: 0, d: 2.4 }; X.step(3); const t = tr, c = t.c;
    X.row([`Туршилт #${nt}: гарц`, `${grp(c.tgt)} г`, grp(t.out), "г", `${t.dev >= 0 ? "+" : ""}${nf(t.dev, 1)} % (ууршилт ${grp(t.Ea)} г)`]);
    X.row(["Давс (кондуктометр)", "0.90–1.10", nf(t.sp, 2), "%", t.sp > 1.1 ? "давстай" : t.sp < 0.9 ? "давс бага" : "хэвийн"]);
    X.row(["Өтгөрүүлэгч (гурилаар)", "25–45", nf(t.ceq, 0), "г/л", t.ceq < 25 ? "шингэн" : t.ceq > 45 ? "өтгөн" : "хэвийн"]);
    X.row(["Тогоо дүүргэлт / халах", "20–85 %", nf(c.fill * 100, 0), "%", `буцалтал ${nf(c.heat, 0)} мин`]);
    X.plotSet(2, [[c.N, +t.sp.toFixed(3)]]);
  }
  function fixAct() {
    if (!tr) { X.note("Эхлээд туршилтын чаналт хийнэ үү", true); return; }
    const t = tr, c = t.c, A = c.A, E = c.bo.E; let msg;
    if (c.sT > 1.1 / 100 * c.tgt && t.out <= c.tgt * 1.03) { const need = c.sT / (SP) - t.out; fx = { kind: "dil", w: need }; msg = `Давс хэтэрсэн — зөвхөн шингэлж засна: +${grp(need)} г шөл (ус, өтгөрүүлэгчтэй) → ${grp(need / c.S)} илүү порц`; }
    else if (t.out > c.tgt * 1.03) { const ex = t.out - c.tgt, tx = ex / (E * A * 1000) * 60, add = Math.max(0, SP * c.tgt - c.sT); fx = { kind: "boil", t: tx, s: add }; msg = `Илүү ${grp(ex)} г — ${nf(tx, 0)} мин нэмж буцалгана${add > 0.5 ? `, давс +${nf(add, 0)} г` : ""}`; }
    else { const w = Math.max(0, c.tgt - t.out), add = Math.max(0, SP * c.tgt - c.sT); fx = { kind: "add", w, s: add }; msg = `Ус +${grp(w)} г${add > 0.5 ? `, давс +${nf(add, 0)} г` : ""}`; }
    X.step(4); X.row(["Засвар", "—", msg, "—", okT(t) ? "засвар шаардлагагүй байсан" : "засвар хийв"]);
    X.result(`<b>${c.N} порц × ${c.S} г, CF = ${nf(c.CF, 3)}, ${c.k.n}:</b> ууршилт тогооны <b>гадаргуугаар</b> (E·A·t) тодорхойлогдох тул масштаблагдахгүй — үндсэн жорын ${grp(BE)} г × CF = ${grp(BE * c.CF)} г биш, <b>${grp(c.E)} г</b>. ` +
      `${P.wadj ? "Усыг ууршилтаар засварласан. " : "Усыг шугаман масштаблавал гарц, давсны % зөрнө. "}Туршилт: гарц ${t.dev >= 0 ? "+" : ""}${nf(t.dev, 1)} %, давс <b>${nf(t.sp, 2)} %</b>, өтгөрүүлэгч ${nf(t.ceq, 0)} г/л, дүүргэлт ${nf(c.fill * 100, 0)} %.<br>` +
      `Засвар: ${msg}. ${c.stM && P.sadj !== "conc" ? "Шөлний холимог давс агуулдаг — давсыг эцсийн массын %-аар тооцохгүй бол хэтэрнэ. " : ""}${c.th.p !== 1 ? `Цардуул гурилаас ${c.th.p} дахин хүчтэй өтгөрүүлнэ — массыг хуваана. ` : ""}${okT(t) ? "✓ Масштабласан жор хүлцэлд." : "✗ Жорыг засаж дахин туршина."}`);
  }
  const I = {
    title: "Жор масштаблах: хувиргах коэффициент, ууршилт, давс, орц орлуулах",
    goal: "Гэр ахуйн хэмжүүрээр (аяга, халбага) бичсэн 10 порцын шөлний жорыг <b>массад шилжүүлж</b>, <b>хувиргах коэффициентоор</b> 10–400 порц руу масштаблах; тогооны диаметрээс хамаарах <b>ууршилт</b>, шөлний холимгийн <b>давс</b>, өтгөрүүлэгч ба тосны <b>орлуулалт</b>, тогоо дүүргэлтийг тооцож, туршилтын чаналтаар гарц, давсны % ба өтгөнийг хэмжин <b>засвар</b> хийх.",
    kit: ["Үндсэн жор (10 порц, гэр ахуйн хэмжүүр)", "Платформ жин 1 г / 0.1 г", "Тогоо 5–50 л, хоол чанах зуух 100–250 л, хөмрөгддөг хайруул 80 л", "Давсны хэмжүүр (кондуктометр)", "Хэмжүүрийн аяга, халбага"],
    theory: "<p><b>Хувиргах коэффициент:</b> CF = (шинэ порц × шинэ хэмжээ) / үндсэн жорын гарц; орц бүр m′ = m·CF. Аяга 240 мл, хоолны халбага 15 мл, цайны халбага 5 мл; нягт: гурил 0.52, давс 1.2, тос 0.94 г/мл — эзлэхүүнээс массад шилжүүлж жорыг стандартчилна.</p>" +
      "<p><b>Масштаблагддаггүй хэмжигдэхүүн:</b> ууршилт E = e·A·t (e ≈ 2.5–25 кг/(м²·ц), сургалтын утга; A — тогооны гадаргуу) — эзлэхүүн CF дахин өсөхөд гадаргуу ≈ CF<sup>2/3</sup> дахин л өснө; буцалтал халах хугацаа t = m·c<sub>p</sub>·ΔT/P; өтгөрүүлэгчийн хүч (цардуул ≈ 1.9–2.3 × гурил).</p>" +
      "<p><b>Тэнцвэр:</b> давс — эцсийн массын ≈ 1.0 % (0.9–1.1), шөлний хуурай холимог өөрөө ≈ 45 % давс; өтгөрүүлэгч 25–45 г/л (гурилаар); тосыг өөхний агуулгаар тэнцүүлнэ m<sub>тос</sub> = m<sub>цөцгий</sub>·0.82/f. Тогоо 20–85 % дүүрэх ёстой.</p>",
    safety: "Том тогоо, зуухыг 85 %-иас илүү дүүргэхгүй — буцлахад халина. 100 л-ээс дээш зуухыг хөмрөх, шөл шилжүүлэхдээ халуунд тэсвэртэй бээлий, хормогч өмсөнө. Буцалж буй шөлний уурнаас нүүр, гараа хол байлга.",
    steps: ["Үндсэн жорыг массад шилжүүлж стандартчилна", "Порцын тоо, хэмжээгээр хувиргах коэффициентоор масштаблана", "Тогоо, буцалгалт, орлуулалтыг сонгож ууршилт, давсыг тооцно", "Туршилтын чаналтаар гарц, давс, өтгөнийг хэмжинэ", "Засвар хийж жорыг баталгаажуулна"],
    params: [
      { k: "n", n: "Порцын тоо", u: "порц", min: 10, max: 400, step: 10, v: 120 },
      { k: "s", n: "Порцын хэмжээ", u: "г", min: 250, max: 450, step: 10, v: 350 },
      { k: "ket", n: "Тогоо", opts: Object.entries(KET).map(([k, v]) => [k, v.n]), v: "k100" },
      { k: "boil", n: "Буцалгалт", opts: Object.entries(BOIL).map(([k, v]) => [k, v.n]), v: "gen" },
      { k: "tm", n: "Буцалгах хугацаа", u: "мин", min: 30, max: 120, step: 5, v: 60 },
      { k: "wadj", n: "Усыг ууршилтаар засварлах", bool: true, v: false },
      { k: "sadj", n: "Давс тооцох", opts: [["lin", "Шугаман (×CF)"], ["conc", "Эцсийн массын 1.0 %"]], v: "lin" },
      { k: "fat", n: "Тос", opts: Object.entries(FAT).map(([k, v]) => [k, v.n]), v: "butter" },
      { k: "thk", n: "Өтгөрүүлэгч", opts: Object.entries(THK).map(([k, v]) => [k, v.n]), v: "flour" },
      { k: "stock", n: "Шингэн суурь", opts: Object.entries(STK).map(([k, v]) => [k, v.n]), v: "water" },
    ],
    actions: [{ k: "scale", n: "Масштаблах", pri: true, icon: "play" }, { k: "trial", n: "Туршилтын чаналт", icon: "plus" }, { k: "fix", n: "Засвар тооцох", icon: "check" }],
    chart: { x: "Порцын тоо", y: "Эцсийн давс, %", type: "both", series: [] },
    cols: ["Мөр", "Үндсэн", "Шинэ", "Нэгж", "Тайлбар"],
    view: { pos: [0.4, 8.2, 11.4], target: [0, 0.6, 0] },
    reset() { seed = newSeed(); scd = false; nt = 0; tr = null; fx = null; an = null; G = geom(); setChart(); X.result(null); dirty = true; },
    onParam() { if (tr || scd) { tr = null; fx = null; scd = false; X.note("Нөхцөл өөрчлөгдөв — дахин масштаблана уу"); } G = geom(); setChart(); dirty = true; },
    onAction(k) { if (k === "scale") scaleAct(); else if (k === "trial") trialAct(); else if (k === "fix") fixAct(); setChart(); dirty = true; X.sync(); },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (an) { an.t += dt; if (an.t >= an.d) { an = null; dirty = true; } }
      const g = G || (G = geom()), boil = an ? 1 : 0.35, rate = (P.boil === "roll" ? 1 : P.boil === "lid" ? 0.15 : 0.5) * boil, R = g.isT ? 3 : g.R, y0 = 0.22 + (g.isT ? g.f * 1.4 : g.f * g.H);
      ringM.emissiveIntensity = 0.4 + boil * 0.9;
      for (let i = 0; i < NPT; i++) {
        if (life[i] > 0) { life[i] -= dt; pa[i * 3 + 1] += dt * 1.1; if (life[i] <= 0) pa[i * 3 + 1] = -5; }
        else if (vr() < rate * dt * 4) { const a = vr() * TAU, rr2 = Math.sqrt(vr()) * R * 0.85; life[i] = 1 + vr(); pa[i * 3] = KX + Math.cos(a) * rr2 * (g.isT ? 1.4 : 1); pa[i * 3 + 1] = y0; pa[i * 3 + 2] = KZ + Math.sin(a) * rr2; }
      }
      ptG.attributes.position.needsUpdate = true;
      if (dirty && g8(dt)) { dirty = false; draw(); }
    },
    read() { const c = cur(); return [["CF", nf(c.CF, 3)], ["Ууршилт", grp(c.E), "г"], ["Давс", nf(tr ? tr.sp : c.sp, 2), "%"], ["Дүүргэлт", nf(c.fill * 100, 0), "%"]]; },
    busy: () => !!an,
    snap: () => ({ seed, scd, nt, tr: !!tr, fx: !!fx }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = seedOf(s.seed, seed); scd = !!s.scd; nt = clamp(+s.nt | 0, 0, 9999); an = null;
      tr = s.tr && nt > 0 ? trial() : null; fx = s.fx && tr ? {} : null;
      G = geom(); setChart(); dirty = true;
    },
    dispose() { hpG.dispose(); ptG.dispose(); ptM.dispose(); },
  };
  return I;
};

/* ======================= card — технологийн карт: брутто, нетто, хаягдал, дулааны алдагдал ======================= */
M.card = (X) => {
  const P = X.p, g8 = gate(8);
  // хүйтэн боловсруулалтын хаягдал % [намар, өвөл, хавар] — жорын эмхтгэлийн жишиг, сургалтын утга
  const RW = {
    beef: { n: "Үхрийн мах (ястай)", w: [26, 26, 26], c: "#9b2c2c" }, mutton: { n: "Хонины мах (ястай)", w: [22, 22, 22], c: "#b45252" }, bless: { n: "Ясгүй мах (хөлдөөсөн)", w: [4, 4, 4], c: "#a5424a" },
    onion: { n: "Хуурай сонгино", w: [16, 16, 16], c: "#f5ecd7" }, cabb: { n: "Байцаа", w: [20, 20, 25], c: "#a3e635" }, carr: { n: "Лууван", w: [20, 25, 25], c: "#f08a2c" },
    flour: { n: "Гурил (шигшсэн)", w: [1, 1, 1], c: "#f5f5f4" }, water: { n: "Ус", w: [0, 0, 0], c: "#93c5fd" }, salt: { n: "Давс", w: [0, 0, 0], c: "#e5e7eb" }, oil: { n: "Ургамлын тос", w: [0, 0, 0], c: "#fcd34d" },
    tom: { n: "Улаан лоолийн оо", w: [2, 2, 2], c: "#dc2626" }, pep: { n: "Хар перец", w: [0, 0, 0], c: "#1f2937" },
  };
  // хоол: [түүхий эд (M — сонгосон мах), шошго, нетто г/порц, дулааны алдагдал % (сөрөг — ус шингээнэ)]
  const DISH = {
    buuz: { n: "Бууз (4 ш)", it: [["M", "Мах (дотор)", 110, 20], ["onion", "Сонгино", 25, 20], ["water", "Ус (дотор)", 15, 25], ["salt", "Давс", 2, 0], ["pep", "Хар перец", 0.2, 0], ["flour", "Гурил (зуурмаг)", 75, -6], ["water", "Ус (зуурмаг)", 32, -6]] },
    tsuivan: { n: "Цуйван", it: [["flour", "Гурил (гоймон)", 95, -8], ["water", "Ус (зуурмаг)", 42, -8], ["M", "Мах", 85, 35], ["cabb", "Байцаа", 55, 15], ["carr", "Лууван", 30, 15], ["onion", "Сонгино", 20, 20], ["oil", "Ургамлын тос", 12, 25], ["salt", "Давс", 2.5, 0]] },
    gul: { n: "Гуляш", it: [["M", "Мах", 120, 37], ["onion", "Сонгино", 20, 20], ["tom", "Улаан лоолийн оо", 10, 10], ["flour", "Гурил", 5, 0], ["oil", "Ургамлын тос", 8, 20], ["water", "Ус (шөл)", 90, 45], ["salt", "Давс", 1.5, 0]] },
  };
  const SEA = [["aut", "Намар (9–11-р сар)"], ["win", "Өвөл (12–2-р сар)"], ["spr", "Хавар (3–5-р сар)"]];
  const QB = { std: { n: "Стандарт чанартай", b: 0 }, low: { n: "Чанар муу (гэмтэл, илүү яс)", b: 6 }, hi: { n: "Ангилж бэлтгэсэн (нийлүүлэгчээс)", b: -3 } };
  const MEAT = [["beef", "Үхрийн мах (ястай)"], ["mutton", "Хонины мах (ястай)"], ["bless", "Ясгүй мах (хөлдөөсөн)"]];
  const CC = colc(X), NI = 8, gd = () => DISH[pk(DISH, P.dish, "buuz")], sIdx = () => Math.max(0, SEA.findIndex((s) => s[0] === P.sea)), NP = () => num(P.n, 10, 200, 50);
  function items() {
    const si = sIdx(); return gd().it.map(([key, label, net, h]) => {
      const k = key === "M" ? (MEAT.some((m) => m[0] === P.meat) ? P.meat : "beef") : key, r = RW[k], w = r.w[si];
      return { k, label: key === "M" ? r.n : label, meat: key === "M", net, h, w, br: net / (1 - w / 100), out: net * (1 - h / 100), c: r.c };
    });
  }

  /* ---- 3D: орцын савнууд, жин, хаягдлын сав, жигнүүр / тогоо, технологийн картын дэлгэц ---- */
  const mon = X.monitor({ w: 5.6, h: 3.1 }); X.add(mon.g, -0.6, 0, -2.6); X.tag(mon.mesh, "Технологийн карт (ГОСТ 31987-ын маягтаар)");
  const trM = imesh(X, boxG(1.05, 0.05, 0.95), own(X, "#cbd5e1", { m: 0.75, r: 0.3 }), NI); X.tag(trM, "Түүхий эдийн GN савнууд (брутто → нетто)");
  const hpG = new T.CylinderGeometry(0.02, 1, 1, 16); hpG.translate(0, 0.5, 0); const hpM = imesh(X, hpG, own(X, "#ffffff", { r: 0.85 }), NI); tint(hpM, NI, "#ffffff", X);
  const sc = scale(X, 4.6, 1.5, { tag: "Платформ жин — хяналтын жинлэлт" });
  X.tag(X.add(X.lathe(bowlPts(0.85, 0.6), "#64748b", { r: 0.5, m: 0.4, side: 2 }), -6.4, 0, 1.6), "Хаягдлын сав (яс, хальс, гэмтэл)");
  const wM = own(X, "#8b6a3e", { r: 0.95 }), wH = new T.Mesh(hpG, wM); X.add(wH, -6.4, 0.04, 1.6);
  const stm = new T.Group(); for (let i = 0; i < 2; i++) { const t = X.lathe([[0.001, 0], [0.95, 0], [1, 0.05], [1, 0.42], [1.04, 0.44]], "#d6dbe1", { m: 0.8, r: 0.3, side: 2 }); t.position.y = i * 0.46; stm.add(t); }
  X.add(stm, 5.2, 0, -1.0); X.tag(stm.children[0], "Уурын жигнүүр (2 давхар)");
  const dmp = imesh(X, new T.SphereGeometry(1, 14, 10), own(X, "#f5efe3", { r: 0.7 }), 10, stm); for (let i = 0; i < 10; i++) { const a = i / 5 * TAU, l = (i / 5) | 0; put(dmp, i, Math.cos(a) * 0.55, 0.12 + l * 0.46, Math.sin(a) * 0.55, 0.26, 0.17, 0.26); } dmp.instanceMatrix.needsUpdate = true;
  const wok = X.add(X.lathe(bowlPts(1.15, 0.5), "#27272a", { m: 0.6, r: 0.45, side: 2 }), 5.2, 0, -1.0); X.tag(wok, "Хайруул тогоо");
  const foodM = own(X, "#b07a45", { r: 0.7 }), food = X.add(X.cyl(0.8, 0.6, 0.18, foodM), 5.2, 0.05, -1.0);

  /* ---- төлөв ---- */
  let seed = 1, card = false, nctl = 0, ctl = null, fixd = false, an = null, dirty = true;
  function control() {
    const its = items(), qb = QB[pk(QB, P.q, "std")].b, N = NP();
    const rs = its.map((it, i) => {
      const r = rng(seed + i * 31 + nctl * 977), wa = it.w > 0 ? clamp(it.w + qb * (it.w > 3 ? 1 : 0.3) + 1.8 * r.g(), 0, 60) : 0;
      const ha = it.h !== 0 ? it.h + 2.2 * r.g() + (it.meat && P.meat === "bless" ? 3 : 0) : 0, brN = it.br * N, ntN = brN * (1 - wa / 100), oN = ntN * (1 - ha / 100);
      return { it, wa, ha, brN, ntN, oN, fixBr: it.out / (1 - ha / 100) / (1 - wa / 100) };
    });
    const cardOut = sum(its.map((i) => i.out)), act = sum(rs.map((r) => r.oN)) / N;
    return { rs, cardOut, act, dev: (act - cardOut) / cardOut * 100, N };
  }
  function drawCard() {
    const c = mon.ctx, W = mon.W, H = mon.H, its = items(), N = NP(), d = gd(), outP = sum(its.map((i) => i.out));
    c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, H);
    fit(c, `ТЕХНОЛОГИЙН КАРТ № ${d === DISH.buuz ? 1 : d === DISH.tsuivan ? 2 : 3} — ${d.n}`, 24, 30, W - 48, { px: 26, w: 800, c: "#0f172a" });
    fit(c, `${SEA[sIdx()][1]} · ${N} порц · ${QB[pk(QB, P.q, "std")].n}`, 24, 64, W - 48, { px: 18, w: 600, c: "#475569" });
    const X0 = [24, 470, 590, 720, 870], hd = ["Түүхий эд", "Брутто 1", "Нетто 1", `Брутто ${N}`, `Нетто ${N}`], top = 96, rh = Math.min(40, (H - top - 110) / (its.length + 1));
    c.fillStyle = "#e2e8f0"; c.fillRect(14, top, W - 28, rh);
    hd.forEach((h, i) => fit(c, h, i ? X0[i] + 120 : X0[i], top + rh / 2, i ? 130 : 430, { px: 18, w: 800, c: "#0f172a", a: i ? "right" : "left" }));
    its.forEach((it, j) => {
      const y = top + rh * (j + 1.5), fr = fixd && ctl ? ctl.rs[j] : null; if (j % 2) { c.fillStyle = "#f1f5f9"; c.fillRect(14, y - rh / 2, W - 28, rh); }
      const br = fr ? fr.fixBr : it.br, chg = fr && Math.abs(fr.fixBr - it.br) / it.br > 0.01;
      fit(c, it.label, X0[0], y, 430, { px: 18, w: 600, c: "#1e293b" });
      [nf(br, 1), nf(it.net, 1), grp(br * N), grp(it.net * N)].forEach((v, i) => fit(c, v, X0[i + 1] + 120, y, 130, { px: 18, w: 700, c: i === 0 && chg ? "#c2410c" : "#0f172a", a: "right" }));
    });
    const yb = H - 70; c.fillStyle = "#0f766e"; c.fillRect(14, yb - 26, W - 28, 52);
    fit(c, `Гарц: 1 порц ${grp(outP)} г · ${N} порц ${nf(outP * N / 1000, 2)} кг${ctl ? ` · бодит ${grp(ctl.act)} г (${ctl.dev >= 0 ? "+" : ""}${nf(ctl.dev, 1)} %)` : ""}`, 30, yb, W - 60, { px: 21, w: 800, c: "#f0fdfa" });
    mon.refresh();
  }
  function scene(hl = -1, k = 1) {
    const its = items(), N = NP(), d = gd();
    for (let i = 0; i < NI; i++) {
      if (i >= its.length) { hide(trM, i); hide(hpM, i); continue; }
      const it = its[i], x = -5.0 + i * 1.22, z = 0.5, r = ctl && (an ? i < hl || (i === hl && k >= 1) : true) ? ctl.rs[i] : null, g = r ? r.ntN : it.br * N, s = clamp(0.1 + 0.32 * Math.cbrt(g / 1000), 0.08, 0.48) * (i === hl ? 1.15 : 1);
      put(trM, i, x, 0, z); put(hpM, i, x, 0.05, z, s, s * 0.8, s); hpM.setColorAt(i, CC(it.c));
    }
    trM.instanceMatrix.needsUpdate = true; hpM.instanceMatrix.needsUpdate = true; if (hpM.instanceColor) hpM.instanceColor.needsUpdate = true;
    const wk = ctl ? sum(ctl.rs.slice(0, an ? Math.max(0, hl) : NI).map((r) => r.brN - r.ntN)) / 1000 : 0; wH.visible = wk > 0.005; wH.scale.set(0.15 + 0.35 * Math.cbrt(wk), 0.08 + 0.25 * Math.cbrt(wk), 0.15 + 0.35 * Math.cbrt(wk));
    stm.visible = d === DISH.buuz; wok.visible = food.visible = d !== DISH.buuz; recol(X, foodM, d === DISH.gul ? "#7c2d12" : "#c08a4a");
  }
  function setChart() {
    X.chartCfg({ x: "Түүхий эд", y: "Нийт алдагдал (брутто → гарц), %", type: "line", series: [] });
    const its = items(), bars = [];
    its.forEach((it, i) => { const sh = it.label.split(" ")[0].slice(0, 8), lc = (1 - it.out / it.br) * 100; bars.push([sh + " карт", lc, "#94a3b8"]);
      if (ctl) { const r = ctl.rs[i], la = (1 - (1 - r.wa / 100) * (1 - r.ha / 100)) * 100; bars.push([sh + " бодит", la, Math.abs(la - lc) > 3 ? "#ef4444" : "#22c55e"]); } });
    X.bars(bars);
  }
  function cardAct() {
    card = true; fixd = false; X.step(0); X.step(1); const its = items(), N = NP();
    its.forEach((it) => X.row([it.label, nf(it.br, 1), nf(it.net, 1), nf(it.w, 0), nf(it.h, 0), nf(it.out, 1)]));
    X.row(["ГАРЦ (1 порц)", nf(sum(its.map((i) => i.br)), 1), nf(sum(its.map((i) => i.net)), 1), "—", "—", nf(sum(its.map((i) => i.out)), 1)]);
    X.note(`Карт: ${N} порцод брутто ${nf(sum(its.map((i) => i.br)) * N / 1000, 2)} кг`);
  }
  function ctlAct() {
    if (an) return; if (!card) { X.note("Эхлээд технологийн картыг гаргана уу", true); return; }
    nctl++; ctl = control(); fixd = false; an = { t: 0, i: 0 }; X.step(2); const c = ctl;
    c.rs.forEach((r) => X.row([`${r.it.label} (хяналт)`, grp(r.brN), grp(r.ntN), nf(r.wa, 1), nf(r.ha, 1), grp(r.oN)]));
    X.row([`Хяналт #${nctl}: 1 порц`, "—", "—", "—", "—", `${grp(c.act)} (${c.dev >= 0 ? "+" : ""}${nf(c.dev, 1)} %)`]);
  }
  function fixAct() {
    if (!ctl) { X.note("Эхлээд хяналтын боловсруулалт хийнэ үү", true); return; }
    fixd = true; X.step(3); const c = ctl, ch = c.rs.filter((r) => Math.abs(r.fixBr - r.it.br) / r.it.br > 0.01), ok = Math.abs(c.dev) <= 3;
    ch.forEach((r) => X.row([`${r.it.label} (засвар)`, `${nf(r.it.br, 1)} → ${nf(r.fixBr, 1)}`, nf(r.it.out / (1 - r.ha / 100), 1), nf(r.wa, 1), nf(r.ha, 1), nf(r.it.out, 1)]));
    const worst = c.rs.slice().sort((a, b) => Math.abs(b.wa - b.it.w) + Math.abs(b.ha - b.it.h) - Math.abs(a.wa - a.it.w) - Math.abs(a.ha - a.it.h))[0];
    X.result(`<b>${gd().n}, ${c.N} порц:</b> картаар 1 порцын гарц <b>${grp(c.cardOut)} г</b>, хяналтын боловсруулалтаар <b>${grp(c.act)} г</b> (${c.dev >= 0 ? "+" : ""}${nf(c.dev, 1)} %) — ${ok ? "✓ ±3 %-ийн хүлцэлд, карт хүчинтэй" : "✗ хүлцлээс гарсан, брутто нормыг засна"}.<br>` +
      `Хамгийн их зөрүү: <b>${worst.it.label}</b> — хаягдал ${nf(worst.it.w, 0)} → ${nf(worst.wa, 1)} %, дулааны алдагдал ${nf(worst.it.h, 0)} → ${nf(worst.ha, 1)} %. ` +
      `Засварласан картад ${ch.length} түүхий эдийн брутто өөрчлөгдсөн (нетто_шинэ = гарц/(1 − дулааны алд.), брутто = нетто/(1 − хаягдал)). ${P.q === "low" ? "Чанар муу түүхий эд хаягдлыг ихэсгэж өртгийг өсгөнө — нийлүүлэгчтэй тооцоо хийнэ." : ""}`);
    X.sync();
  }
  const I = {
    title: "Технологийн карт: брутто, нетто, хаягдал, дулааны алдагдал, хяналтын боловсруулалт",
    goal: "Хоолны (бууз, цуйван, гуляш) <b>технологийн картыг</b> гаргах: түүхий эд бүрийн нетто-оос <b>хүйтэн боловсруулалтын хаягдлаар</b> брутто, <b>дулааны алдагдлаар</b> гарцыг тооцож N порцод шилжүүлэх; <b>хяналтын боловсруулалтаар</b> бодит хаягдал, алдагдлыг жинлэн хэмжиж порцын гарцын хазайлтыг үнэлэн, картыг засах.",
    kit: ["Түүхий эд (мах, ногоо, гурил)", "Платформ жин 1 г", "GN савнууд", "Хаягдлын сав", "Уурын жигнүүр / хайруул тогоо", "Жорын эмхтгэл, хаягдлын хүснэгт", "Технологийн картын маягт"],
    theory: "<p><b>Брутто ба нетто:</b> нетто = брутто·(1 − x/100), x — хүйтэн боловсруулалтын хаягдал (яс, хальс, гэмтэл), улирал ба түүхий эдийн чанараас хамаарна. <b>Гарц:</b> m<sub>гарц</sub> = Σ нетто<sub>i</sub>·(1 − y<sub>i</sub>/100), y — дулааны боловсруулалтын алдагдал (мах чанахад 35–40 %, зуурмаг уураар жигнэхэд ус шингээж −6…−8 %).</p>" +
      "<p><b>Технологийн карт</b> (ГОСТ 31987-2012-ын жишгээр): түүхий эдийн нэр, 1 ба N порцын брутто/нетто, технологийн горим, гарц, чанарын шаардлага. <b>Хаягдал ба алдагдлыг</b> хяналтын боловсруулалтаар (ГОСТ 31988-2012 аргачлал) тодорхойлно: түүхий эдийг жинлэх → хүйтэн боловсруулсны дараа → дулааны боловсруулсны дараа жинлэж x, y-г тооцно.</p>" +
      "<p><b>Засвар:</b> нетто′ = гарц/(1 − y<sub>бодит</sub>), брутто′ = нетто′/(1 − x<sub>бодит</sub>). Порцын гарцын хүлцэл ±3 % (сургалтын утга). Тоон норм — сургалтын.</p>",
    safety: "Түүхий мах, ногоог тусдаа банз, хутгаар боловсруулна; хаягдлыг таглаатай саванд хийж ээлж бүрийн төгсгөлд гаргана. Хөлдөөсөн махыг хөргөгчинд (0–4 °C) гэсгээнэ. Жигнүүрийн тагийг өөрөөсөө холдуулж нээнэ — уур түлнэ.",
    steps: ["Хоол, улирал, түүхий эдийг сонгож технологийн картыг гаргана", "Карт ба N порцын брутто, нетто, гарцыг тооцно", "Хяналтын боловсруулалтаар бодит хаягдал, алдагдлыг жинлэнэ", "Зөрүүг үнэлж картыг засна"],
    params: [
      { k: "dish", n: "Хоол", opts: Object.entries(DISH).map(([k, v]) => [k, v.n]), v: "buuz" },
      { k: "meat", n: "Мах", opts: MEAT, v: "mutton" },
      { k: "sea", n: "Улирал", opts: SEA, v: "win" },
      { k: "q", n: "Түүхий эдийн чанар", opts: Object.entries(QB).map(([k, v]) => [k, v.n]), v: "std" },
      { k: "n", n: "Порцын тоо", u: "порц", min: 10, max: 200, step: 10, v: 50 },
    ],
    actions: [{ k: "card", n: "Карт гаргах", pri: true, icon: "play" }, { k: "ctl", n: "Хяналтын боловсруулалт", icon: "plus" }, { k: "fix", n: "Картыг засах", icon: "check" }],
    chart: { x: "Түүхий эд", y: "Нийт алдагдал, %", type: "line", series: [] },
    cols: ["Түүхий эд", "Брутто, г", "Нетто, г", "Хаягдал, %", "Дулааны алд., %", "Гарц, г"],
    view: { pos: [0, 7.4, 10.8], target: [-0.4, 0.8, -0.4] },
    reset() { seed = newSeed(); card = false; nctl = 0; ctl = null; fixd = false; an = null; scene(); setChart(); X.result(null); dirty = true; },
    onParam() { if (ctl || card) X.note("Нөхцөл өөрчлөгдөв — картыг дахин гаргана"); card = false; ctl = null; fixd = false; an = null; scene(); setChart(); dirty = true; },
    onAction(k) { if (k === "card") cardAct(); else if (k === "ctl") ctlAct(); else if (k === "fix") fixAct(); scene(); setChart(); dirty = true; X.sync(); },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (an) {
        an.t += dt; const n = items().length, i = Math.floor(an.t / 0.55), k = (an.t % 0.55) / 0.55;
        if (i >= n) { an = null; scene(); dirty = true; }
        else { if (i !== an.i || k > 0.5 !== an.h) { an.i = i; an.h = k > 0.5; const r = ctl.rs[i]; sc.set(k > 0.5 ? `Н ${grp(r.ntN)} г` : `Бр ${grp(r.brN)} г`); scene(i, k > 0.5 ? 1 : 0); } }
      }
      if (dirty && g8(dt)) { dirty = false; drawCard(); if (!an) sc.set(ctl ? `${grp(ctl.act)} г/порц` : `${grp(sum(items().map((i) => i.out)))} г/порц`); }
    },
    read() { const its = items(); return [["Гарц (карт)", grp(sum(its.map((i) => i.out))), "г"], ["Гарц (бодит)", ctl ? grp(ctl.act) : "—", "г"], ["Хазайлт", ctl ? nf(ctl.dev, 1) : "—", "%"]]; },
    busy: () => !!an,
    snap: () => ({ seed, card, nctl, ctl: !!ctl, fx: fixd }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = seedOf(s.seed, seed); card = !!s.card; nctl = clamp(+s.nctl | 0, 0, 9999); an = null;
      ctl = s.ctl && card && nctl > 0 ? control() : null; fixd = !!s.fx && !!ctl; scene(); setChart(); dirty = true;
    },
    dispose() { hpG.dispose(); },
  };
  return I;
};

/* ======================= yield — гарцын тест, порцын өртөг, порц хянах ======================= */
M.yield = (X) => {
  const P = X.p, g8 = gate(8);
  // AP масс кг (σ), үнэ ₮/кг, яс, өөх/шөрмөс, ашиглах тайрдас (үнэ ₮/кг), шарах алдагдал (c0 голын T-д), задлах яс/арьс, зүсэх алдагдал
  const IT = {
    lamb: { n: "Хонины гуя (ястай)", m: 3.2, sd: 0.25, pr: 22000, bone: 0.22, fat: 0.09, trim: 0.06, tv: 18000, loss: 0.28, c0: 60, carve: 0, slice: 0.03, col: "#c06a6a", ck: "#7a4a2a" },
    beef: { n: "Үхрийн нурууны булчин (ясгүй)", m: 5.5, sd: 0.4, pr: 32000, bone: 0, fat: 0.14, trim: 0.05, tv: 20000, loss: 0.22, c0: 57, carve: 0, slice: 0.025, col: "#a33a3a", ck: "#6b3a22" },
    chick: { n: "Тахиа (бүтэн, дотор эрхтэнгүй)", m: 1.6, sd: 0.15, pr: 12000, bone: 0, fat: 0.04, trim: 0.05, tv: 6000, loss: 0.25, c0: 74, carve: 0.3, slice: 0.02, col: "#f0c9a8", ck: "#b7793a" },
  };
  const TOOL = { eye: { n: "Нүдээр (хэмжүүргүй)", b: 0.07, s: 0.14 }, scale: { n: "Порцын жин", b: 0.01, s: 0.04 }, slicer: { n: "Зүсэгч машин + порцын жин", b: 0.005, s: 0.025 } };
  const gi = () => IT[pk(IT, P.item, "lamb")], gt = () => TOOL[pk(TOOL, P.tool, "eye")];
  const NS = 12, NPL = 6;

  /* ---- 3D: махны банз, мах, яс, тайрдас, зүсмэл, таваг, порцын жин ---- */
  X.tag(X.add(X.rbox(4.2, 0.3, 2.6, 0.06, "#a8784a", { r: 0.8 }), -2.6, 0, 0.2), "Махны банз (улаан шошго)");
  const lambG = new T.LatheGeometry([[0.001, 0], [0.32, 0.05], [0.5, 0.35], [0.55, 0.8], [0.42, 1.4], [0.2, 1.9], [0.09, 2.3], [0.001, 2.35]].map(([x, y]) => new T.Vector2(x, y)), 28);
  const meatM = own(X, "#c06a6a", { r: 0.7 }), lamb = new T.Mesh(lambG, meatM); lamb.rotation.z = -Math.PI / 2; X.g.add(lamb);
  const beef = X.rbox(2.6, 0.55, 0.9, 0.18, meatM); X.g.add(beef);
  const chick = X.sphere(0.7, meatM, { seg: 24 }); X.g.add(chick);
  X.tag(lamb, "Мах — гарцын тестийн дээж"); X.tag(beef, "Мах — гарцын тестийн дээж"); X.tag(chick, "Мах — гарцын тестийн дээж");
  const bone = X.cyl(0.07, 0.07, 1.7, "#f3ede1", { r: 0.6 }); bone.rotation.z = Math.PI / 2; X.add(bone, -2.2, 0.38, -0.85); bone.rotation.z = Math.PI / 2;
  const hpG = new T.CylinderGeometry(0.02, 1, 1, 16); hpG.translate(0, 0.5, 0);
  X.tag(X.add(X.rbox(1.2, 0.06, 1.0, 0.03, "#94a3b8"), -5.6, 0, -0.9), "Өөх, шөрмөс (хаягдал)"); const fatH = X.add(new T.Mesh(hpG, own(X, "#f3e8d0", { r: 0.9 })), -5.6, 0.06, -0.9);
  X.tag(X.add(X.rbox(1.2, 0.06, 1.0, 0.03, "#94a3b8"), -5.6, 0, 0.6), "Ашиглах тайрдас (шөл, татсан мах)"); const trH = X.add(new T.Mesh(hpG, own(X, "#b45252", { r: 0.85 })), -5.6, 0.06, 0.6);
  const slM = imesh(X, boxG(1, 1, 1), own(X, "#b07a5a", { r: 0.7 }), NS); X.tag(slM, "Зүсмэл (EP — үйлчлэх хэсэг)");
  const plM = imesh(X, new T.CylinderGeometry(0.55, 0.42, 0.05, 28), own(X, "#f8fafc", { r: 0.3 }), NPL); X.tag(plM, "Порцын таваг");
  const ptM = imesh(X, boxG(1, 1, 1), own(X, "#8a5a3a", { r: 0.7 }), NPL);
  for (let i = 0; i < NPL; i++) put(plM, i, 0.6 + (i % 3) * 1.3, 0.03, 1.2 + ((i / 3) | 0) * 1.25); plM.instanceMatrix.needsUpdate = true;
  const sc = scale(X, 1.4, -1.2, { tag: "Порцын жин (уншилт 1 г)" });
  const pn = panel(X, 3.3, 2.4, 4.4, 0.6, -2.0, { px: 900, ry: -0.35, tag: "Өртгийн тооцооны хуудас" });

  /* ---- төлөв ---- */
  let seed = 1, Y = null, por = null, priced = false, np = 0, an = null, dirty = true;
  function test() {
    const it = gi(), r = rng(seed), m0 = Math.max(it.m * 0.6, it.m + it.sd * r.g()) * 1000, Tov = num(P.tov, 120, 220, 160), core = num(P.core, 55, 80, it.c0);
    const bone = it.bone * (1 + 0.08 * r.g()), fat = it.fat * (1 + 0.15 * r.g()), trim = it.trim * (1 + 0.15 * r.g());
    const loss = clamp(it.loss * (1 + 0.006 * (Tov - 160)) * (1 + 0.03 * (core - it.c0)) * (1 + 0.05 * r.g()), 0.05, 0.6), carve = it.carve * (1 + 0.05 * r.g()), slice = Math.max(0, it.slice * (1 + 0.2 * r.g()));
    const mb = m0 * (1 - bone), mf = mb - m0 * fat, rdy = mf - m0 * trim, ck = rdy * (1 - loss), cv = ck * (1 - carve), ep = cv * (1 - slice);
    const C0 = m0 / 1000 * it.pr, cred = m0 * trim / 1000 * it.tv, ckg = (C0 - cred) / (ep / 1000);
    return { m0, bone, fat, trim, loss, carve, slice, mb, mf, rdy, ck, cv, ep, C0, cred, ckg, yp: ep / m0 * 100, cf: ckg / it.pr, Tov, core };
  }
  function portion() {
    const S = num(P.ps, 100, 250, 160), t = gt(), r = rng(seed + 7 + np * 389), w = []; for (let i = 0; i < 20; i++) w.push(Math.max(S * 0.5, S * (1 + t.b + t.s * r.g())));
    const m = mean(w), sd = sdev(w); return { w, m, sd, S, over: (m / S - 1) * 100, inT: w.filter((v) => Math.abs(v - S) <= 0.05 * S).length / 20 * 100 };
  }
  const price = () => { const S = num(P.ps, 100, 250, 160), pc = S / 1000 * Y.ckg, fc = num(P.fc, 25, 40, 32), mp = Math.ceil(pc / (fc / 100) / 100) * 100; return { S, pc, fc, mp, n: Math.floor(Y.ep / S) }; };
  function scene(stg = 9) {
    const it = gi(), y = Y, st = y ? stg : -1, k = y ? Math.cbrt((st >= 4 ? y.ck : st >= 3 ? y.rdy : st >= 1 ? y.mb : y.m0) / (it.m * 1000)) : 1;
    lamb.visible = P.item === "lamb" && st < 6; beef.visible = P.item === "beef" && st < 6; chick.visible = P.item === "chick" && st < 6;
    recol(X, meatM, st >= 4 ? it.ck : it.col);
    lamb.scale.setScalar(k); lamb.position.set(-3.8, 0.3 + 0.5 * k, 0.2); beef.scale.setScalar(k); beef.position.set(-2.6, 0.3, 0.2); chick.scale.set(k, k * 0.8, k * 1.2); chick.position.set(-2.6, 0.3 + 0.5 * k, 0.2);
    bone.visible = !!y && st >= 1 && it.bone > 0;
    const hk = (g) => Math.cbrt(Math.max(0, g) / 1000); const fk = y && st >= 2 ? hk(y.m0 * y.fat) : 0, tk = y && st >= 3 ? hk(y.m0 * y.trim) : 0;
    fatH.visible = fk > 0.01; fatH.scale.set(0.15 + 0.5 * fk, 0.08 + 0.35 * fk, 0.15 + 0.5 * fk); trH.visible = tk > 0.01; trH.scale.set(0.15 + 0.5 * tk, 0.08 + 0.35 * tk, 0.15 + 0.5 * tk);
    for (let i = 0; i < NS; i++) { if (y && st >= 6) put(slM, i, -4.2 + i * 0.32, 0.3, 0.2, 0.08, 0.5, 0.85); else hide(slM, i); }
    slM.instanceMatrix.needsUpdate = true; recol(X, slM.material, it.ck);
    for (let i = 0; i < NPL; i++) { const w = por ? por.w[i] : 0; if (w > 0) { const s = Math.cbrt(w / 160); put(ptM, i, 0.6 + (i % 3) * 1.3, 0.06, 1.2 + ((i / 3) | 0) * 1.25, 0.6 * s, 0.12 * s, 0.4 * s); } else hide(ptM, i); }
    ptM.instanceMatrix.needsUpdate = true; recol(X, ptM.material, it.ck);
  }
  function draw() {
    const it = gi(), rows = [["Бүтээгдэхүүн", `${it.n}`], ["Худалдан авах үнэ", `${grp(it.pr)} ₮/кг`]];
    if (Y) rows.push(["AP масс / өртөг", `${grp(Y.m0)} г / ${grp(Y.C0)} ₮`], ["Шарах алдагдал", `${nf(Y.loss * 100, 1)} % (${Y.Tov} °C, гол ${Y.core} °C)`], ["Гарц (EP/AP)", `${nf(Y.yp, 1)} %`, "#5eead4"], ["Ашиглах кг-ийн өртөг", `${grp(Y.ckg)} ₮`], ["Өртгийн коэффициент", nf(Y.cf, 2)]);
    if (Y && priced) { const p = price(); rows.push(["Порцын өртөг / цэсийн үнэ", `${grp(p.pc)} / ${grp(p.mp)} ₮`, "#4ade80"]); }
    if (por) rows.push(["Порц x̄ ± s (" + gt().n.split(" (")[0] + ")", `${nf(por.m, 0)} ± ${nf(por.sd, 0)} г`, Math.abs(por.over) > 3 ? "#f87171" : "#4ade80"]);
    const st = !Y ? ["Гарцын тест хийнэ", "#94a3b8"] : !priced ? ["Порц хянах, үнэ тооцох", "#94a3b8"] : ["Өртөг тооцоо бэлэн", "#4ade80"];
    sheet(pn.scr, "ГАРЦЫН ТЕСТ, ПОРЦЫН ӨРТӨГ", rows, st[0], st[1]);
  }
  function setChart() {
    if (P.gr === "port") {
      const S = num(P.ps, 100, 250, 160); X.chartCfg({ x: "Порцын дугаар", y: "Порцын жин, г", type: "scatter", series: [{ n: gt().n, c: "#2563eb" }], lines: [{ y: S, n: "Норм", c: "#16a34a" }, { y: S * 1.05, n: "+5 %", c: "#94a3b8" }, { y: S * 0.95, n: "−5 %", c: "#94a3b8" }] });
      X.bars(null); if (por) X.plotSet(0, por.w.map((v, i) => [i + 1, +v.toFixed(1)]));
    } else {
      X.chartCfg({ x: "Үе шат", y: "AP-ийн %", type: "line", series: [], lines: [] });
      X.bars(Y ? [["AP", 100, "#64748b"], ["Ясгүй", Y.mb / Y.m0 * 100, "#94a3b8"], ["Өөхгүй", Y.mf / Y.m0 * 100, "#a3a3a3"], ["Шарахад бэлэн", Y.rdy / Y.m0 * 100, "#f59e0b"], ["Шарсан", Y.ck / Y.m0 * 100, "#b45309"], ...(gi().carve ? [["Задалсан", Y.cv / Y.m0 * 100, "#92400e"]] : []), ["EP (зүссэн)", Y.yp, "#16a34a"]] : []);
    }
  }
  function testAct() {
    if (an) return; Y = test(); por = null; priced = false; an = { t: 0, d: 4.2 }; X.step(0); X.step(1); const it = gi(), y = Y;
    if (P.item === "chick" && y.core < 74) X.note("Тахианы голын T 74 °C-ээс бага — аюулгүй биш", true);
    const R = (n, g, note, v = "") => X.row([n, grp(g), nf(g / y.m0 * 100, 1), v, note]);
    R("Худалдан авсан (AP)", y.m0, `${grp(it.pr)} ₮/кг`, grp(y.C0)); if (it.bone) R("Яс", y.m0 * y.bone, "хаягдал"); R("Өөх, шөрмөс", y.m0 * y.fat, "хаягдал");
    R("Ашиглах тайрдас", y.m0 * y.trim, `${grp(it.tv)} ₮/кг`, `−${grp(y.cred)}`); R("Шарахад бэлэн", y.rdy, "—"); R("Шарсан", y.ck, `алдагдал ${nf(y.loss * 100, 1)} %`);
    if (it.carve) R("Задалсан (яс, арьсгүй)", y.cv, `яс/арьс ${nf(y.carve * 100, 0)} %`); R("Зүссэн, үйлчлэх (EP)", y.ep, `${grp(y.ckg)} ₮/кг, коэф. ${nf(y.cf, 2)}`, grp(y.C0 - y.cred));
  }
  function portAct() {
    if (an) return; if (!Y) { X.note("Эхлээд гарцын тест хийнэ үү", true); return; }
    np++; por = portion(); X.step(2); const p = por, ppd = num(P.ppd, 50, 400, 150), yr = (p.m - p.S) / 1000 * Y.ckg * ppd * 360;
    X.row([`Порцлолт #${np}: ${gt().n}`, `${nf(p.m, 0)} ± ${nf(p.sd, 0)}`, nf(p.m / p.S * 100, 1), `±5 %-д ${nf(p.inT, 0)} %`, `жилд ${yr >= 0 ? "+" : ""}${grp(yr)} ₮ (${ppd} порц/өдөр)`]);
    if (P.gr !== "port") X.note("Порцын тархалтыг «График → Порцын жин»-ээр харна");
  }
  function priceAct() {
    if (!Y) { X.note("Эхлээд гарцын тест хийнэ үү", true); return; }
    priced = true; X.step(3); const p = price(), it = gi(), ppd = num(P.ppd, 50, 400, 150), yr = por ? (por.m - por.S) / 1000 * Y.ckg * ppd * 360 : null;
    X.row(["Порцын өртөг", `${p.S} г`, nf(p.fc, 0) + " % FC", grp(p.pc) + " ₮", `цэсийн үнэ ${grp(p.mp)} ₮, ${p.n} порц/ширхэг`]);
    X.result(`<b>${it.n}:</b> AP ${grp(Y.m0)} г → EP ${grp(Y.ep)} г, <b>гарц ${nf(Y.yp, 1)} %</b>. Ашиглах кг-ийн өртөг = (AP өртөг − тайрдасны үнэ) / EP = (${grp(Y.C0)} − ${grp(Y.cred)}) / ${nf(Y.ep / 1000, 3)} = <b>${grp(Y.ckg)} ₮/кг</b>, өртгийн коэффициент <b>${nf(Y.cf, 2)}</b> (дараагийн удаа: үнэ × ${nf(Y.cf, 2)}).<br>` +
      `${p.S} г порц: өртөг <b>${grp(p.pc)} ₮</b>, хоолны өртгийн ${p.fc} %-д цэсийн үнэ <b>${grp(p.mp)} ₮</b>; нэг ширхэгээс ${p.n} порц. Шарах T ${Y.Tov} °C, гол ${Y.core} °C — алдагдал ${nf(Y.loss * 100, 1)} % (бага T-д алдагдал бага).` +
      `${yr != null ? `<br>Порцлолт (${gt().n}): x̄ = ${nf(por.m, 0)} г, ${por.over >= 0 ? "илүү" : "дутуу"} ${nf(Math.abs(por.over), 1)} % → жилд <b>${grp(Math.abs(yr))} ₮</b> ${yr >= 0 ? "алдагдал" : "хэрэглэгчийн гомдол эрсдэл"}.` : ""}`);
  }
  const I = {
    title: "Гарцын тест ба порцын өртөг: AP → EP, өртгийн коэффициент, порц хянах",
    goal: "Махны бүтэн хэсгийн <b>гарцын тест</b> хийж худалдан авсан (AP) массаас яс, өөх, ашиглах тайрдас, шарах ба зүсэх алдагдлыг жинлэн <b>үйлчлэх (EP) гарц</b>, <b>ашиглах кг-ийн өртөг</b>, <b>өртгийн коэффициентыг</b> тооцох; порцын хэмжээ ба хоолны өртгийн %-иар <b>цэсийн үнэ</b> тогтоож, порцлох хэрэгслийн хазайлтын <b>жилийн зардлыг</b> үнэлэх.",
    kit: ["Махны бүтэн хэсэг (хонины гуя, үхрийн нуруу, тахиа)", "Платформ жин 1 г", "Махны хутга, яс хөрөөдөгч", "Конвекцийн пийшин, зүүт термометр", "Зүсэгч машин", "Порцын жин", "Гарцын тестийн маягт"],
    theory: "<p><b>Гарц:</b> Y = EP/AP·100 %, EP = AP·(1 − яс − өөх − тайрдас)·(1 − шарах алд.)·(1 − задлах)·(1 − зүсэх). Шарах алдагдал пийшингийн T ба голын T-ээр өснө (сургалтын загвар: L = L₀·[1 + 0.006(T<sub>п</sub> − 160)]·[1 + 0.03(T<sub>г</sub> − T<sub>г0</sub>)]).</p>" +
      "<p><b>Өртөг:</b> ашиглах кг-ийн өртөг = (AP·үнэ − тайрдасны үнэ цэнэ)/EP; <b>өртгийн коэффициент</b> = ашиглах кг-ийн өртөг / AP үнэ — үнэ өөрчлөгдөхөд тестийг давтахгүй, шинэ үнийг коэффициентоор үржүүлнэ. Порцын өртөг = порц·ашиглах кг-ийн өртөг; цэсийн үнэ = порцын өртөг / хоолны өртгийн % (food cost 28–35 %).</p>" +
      "<p><b>Порц хянах:</b> нүдээр порцлоход дунджаар +5…10 % илүү, σ ≈ 14 %; порцын жинтэй σ ≈ 4 %. Илүү порцын жилийн зардал = (x̄ − норм)·өртөг/г·порц/өдөр·360.</p>",
    safety: "Яс хөрөөдөх, зүсэгч машинд хамгаалалтын бээлий (ган тор) өмсөж, хамгаалалтын хаалт, түлхэгчийг заавал хэрэглэнэ. Түүхий махны банз, хутгыг болсон махнаас тусгаар байлгана. Тахиаг голын 74 °C хүртэл болгоно.",
    steps: ["Бүтээгдэхүүн, шарах горимыг сонгоно", "Гарцын тест: AP → яс, өөх, тайрдас → шарсан → зүссэн EP-г жинлэнэ", "Порцлох хэрэгслээр 20 порц хийж жинлэнэ", "Порцын өртөг, цэсийн үнэ, илүү порцын зардлыг тооцно"],
    params: [
      { k: "item", n: "Бүтээгдэхүүн", opts: Object.entries(IT).map(([k, v]) => [k, v.n]), v: "lamb" },
      { k: "tov", n: "Пийшингийн T", u: "°C", min: 120, max: 220, step: 5, v: 160 },
      { k: "core", n: "Голын T (зорилт)", u: "°C", min: 55, max: 80, step: 1, v: 62 },
      { k: "ps", n: "Порцын хэмжээ (EP)", u: "г", min: 100, max: 250, step: 10, v: 160 },
      { k: "fc", n: "Хоолны өртгийн хувь", u: "%", min: 25, max: 40, step: 1, v: 32 },
      { k: "tool", n: "Порцлох хэрэгсэл", opts: Object.entries(TOOL).map(([k, v]) => [k, v.n]), v: "eye" },
      { k: "ppd", n: "Өдөрт зарах порц", u: "порц", min: 50, max: 400, step: 10, v: 150 },
      { k: "gr", n: "График", opts: [["mass", "Массын үе шат"], ["port", "Порцын жин"]], v: "mass" },
    ],
    actions: [{ k: "test", n: "Гарцын тест", pri: true, icon: "play" }, { k: "port", n: "20 порц хийх", icon: "plus" }, { k: "price", n: "Өртөг, үнэ тооцох", icon: "check" }, { k: "new", n: "Шинэ дээж", icon: "shuffle" }],
    chart: { x: "Үе шат", y: "AP-ийн %", type: "line", series: [] },
    cols: ["Үе шат", "Масс, г", "AP-ийн %", "₮", "Тайлбар"],
    view: { pos: [0, 6.8, 9.8], target: [-0.8, 0.5, 0] },
    reset() { seed = newSeed(); Y = null; por = null; priced = false; np = 0; an = null; scene(); setChart(); X.result(null); dirty = true; },
    onParam(k) {
      if (k === "item" || k === "tov" || k === "core") { if (Y) X.note("Нөхцөл өөрчлөгдөв — гарцын тестийг давтана"); Y = null; por = null; priced = false; an = null; }
      else if (k === "tool" || k === "ps") { por = null; }
      scene(); setChart(); dirty = true;
    },
    onAction(k) {
      if (k === "test") testAct(); else if (k === "port") portAct(); else if (k === "price") priceAct();
      else if (k === "new") { seed = newSeed(); Y = null; por = null; priced = false; np = 0; an = null; X.note("Шинэ дээж (AP масс өөр)"); }
      if (!an) scene(); setChart(); dirty = true; X.sync();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (an) { an.t += dt; const st = Math.min(6, Math.floor(an.t / 0.6)); if (st !== an.s) { an.s = st; scene(st); const y = Y; sc.set(`${grp([y.m0, y.mb, y.mf, y.rdy, y.ck, y.cv, y.ep][st])} г`); } if (an.t >= an.d) { an = null; scene(); dirty = true; } }
      if (dirty && g8(dt)) { dirty = false; draw(); if (!an) sc.set(por ? `${nf(por.w[0], 0)} г` : Y ? `${grp(Y.ep)} г` : "0 г"); }
    },
    read() { return Y ? [["Гарц", nf(Y.yp, 1), "%"], ["Өртөг/кг", grp(Y.ckg), "₮"], ["Коэффициент", nf(Y.cf, 2)]] : [["Гарц", "—"]]; },
    busy: () => !!an,
    snap: () => ({ seed, y: !!Y, np, por: !!por, pr: priced }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = seedOf(s.seed, seed); np = clamp(+s.np | 0, 0, 9999); an = null; Y = s.y ? test() : null;
      por = s.por && Y && np > 0 ? portion() : null; priced = !!s.pr && !!Y; scene(); setChart(); dirty = true;
    },
    dispose() { lambG.dispose(); hpG.dispose(); },
  };
  return I;
};

/* ======================= sens — хэрэглэгчийн гедоник тест, JAR торгууль, профиль ======================= */
M.sens = (X) => {
  const P = X.p, g8 = gate(8), NBO = 4, CC = colc(X);
  const ATT = [["salt", "Давслаг"], ["fat", "Тослог"], ["fla", "Амт, үнэрийн эрчим"], ["tex", "Хатуулаг"]], WT = [1.0, 0.8, 0.6, 0.7];
  // хувилбарын шинж — латент нэгж (0 — хэрэглэгчдийн дундаж таатай цэг); null — давсыг параметрээр тооцно
  const DSH = {
    khuu: { n: "Хуушуур", v: [["Стандарт жор", [0, 0.3, 0, 0]], ["Давс багасгасан", [null, 0.3, 0, 0]], ["Сонгино, амтлагч нэмсэн", [0.1, 0.8, 0.9, -0.2]]] },
    tsui: { n: "Цуйван", v: [["Стандарт жор", [0.1, 0.2, 0, 0.2]], ["Давс багасгасан", [null, 0.2, 0, 0.2]], ["Ногоо ихтэй, тос багатай", [0, -0.6, 0.4, -0.1]]] },
    soup: { n: "Гурилтай шөл", v: [["Стандарт жор", [0, 0.2, 0, 0]], ["Давс багасгасан", [null, 0.2, 0, 0]], ["Шөлний холимогтой", [0.7, 0.2, 0.8, 0]]] },
  };
  const SC = ["#2563eb", "#e11d48", "#16a34a"], SEQ = [[0, 1, 2], [1, 2, 0], [2, 0, 1], [0, 2, 1], [1, 0, 2], [2, 1, 0]];
  const HED = ["", "Туйлын дургүй", "Маш дургүй", "Дургүй", "Бага зэрэг дургүй", "Дургүй ч биш, дуртай ч биш", "Бага зэрэг дуртай", "Дуртай", "Маш дуртай", "Туйлын дуртай"];
  const gd = () => DSH[pk(DSH, P.dish, "khuu")], nC = () => Math.round(num(P.n, 24, 120, 60) / 6) * 6;
  function levels() {
    const d = gd(), dT = 65 - num(P.temp, 40, 75, 65), A0 = d.v[0][1][0];
    return d.v.map(([, a]) => { const l = a.map((v) => v == null ? A0 - 0.03 * num(P.red, 0, 40, 25) : v); l[1] += 0.03 * dT; l[2] -= 0.02 * dT; return l; });
  }

  /* ---- 3D: мэдрэхүйн үнэлгээний бүхээг (ISO 8589), дээжийн тавиур, таблет, профилийн самбар ---- */
  const BW = 2.9, BX0 = -5.6;
  X.add(X.box(NBO * BW + 0.2, 0.08, 2.0, "#e7e5e4", { r: 0.6 }), BX0 + (NBO - 1) * BW / 2, 0.0, 0.2);
  const wall = X.add(X.box(NBO * BW + 0.2, 2.6, 0.12, "#f5f5f4", { r: 0.8 }), BX0 + (NBO - 1) * BW / 2, 0, -0.85); X.tag(wall, "Бүхээгийн арын хана — дээж дамжуулах цонхтой");
  for (let b = 0; b <= NBO; b++) X.add(X.box(0.06, 2.0, 2.0, "#d6d3d1", { r: 0.7 }), BX0 - BW / 2 + b * BW, 0.08, 0.2);
  const lampM = own(X, "#fff7d6", { e: "#fff1b8", ei: 0.2 }), booth = [];
  for (let b = 0; b < NBO; b++) {
    const x = BX0 + b * BW; X.add(X.box(1.1, 0.75, 0.04, "#57534e"), x, 0.9, -0.78);
    X.add(new T.Mesh(new T.BoxGeometry(0.6, 0.06, 0.3), lampM), x, 2.4, -0.6);
    X.add(X.rbox(2.2, 0.05, 1.1, 0.03, "#d6c7b0", { r: 0.7 }), x, 0.08, 0.15);
    const tb = X.screen(1.5, 0.7, { px: 512, bg: "#0b1220" }); tb.mesh.rotation.x = -0.9; X.add(tb.mesh, x, 0.45, 0.95); X.tag(tb.mesh, "Таблет — 9 онооны гедоник хэмжүүр, JAR асуулт");
    booth.push({ x, tb });
  }
  const cupM = imesh(X, new T.CylinderGeometry(0.26, 0.2, 0.3, 20), own(X, "#ffffff", { r: 0.3 }), NBO * 3); X.tag(cupM, "Дээжийн аяга — 3 оронтой санамсаргүй код");
  const fdM = imesh(X, new T.CylinderGeometry(0.22, 0.22, 0.04, 20), own(X, "#ffffff", { r: 0.7 }), NBO * 3); tint(fdM, NBO * 3, "#ffffff", X);
  const wcM = imesh(X, new T.CylinderGeometry(0.2, 0.17, 0.42, 16), own(X, "#bfdbfe", { op: 0.55, r: 0.1 }), NBO);
  for (let b = 0; b < NBO; b++) { for (let p = 0; p < 3; p++) { put(cupM, b * 3 + p, booth[b].x - 0.6 + p * 0.6, 0.28, 0.1); put(fdM, b * 3 + p, booth[b].x - 0.6 + p * 0.6, 0.4, 0.1); } put(wcM, b, booth[b].x + 0.85, 0.32, -0.3); }
  [cupM, fdM, wcM].forEach((m) => (m.instanceMatrix.needsUpdate = true));
  const pn = panel(X, 3.4, 2.6, 5.4, 0.5, -1.2, { px: 900, ry: -0.4, tag: "Сургагдсан багийн профиль (ISO 13299)" });

  /* ---- төлөв ---- */
  let seed = 1, D = null, AN = null, PEN = null, PRO = null, an = null, dirty = true;
  function gen() {
    const n = nC(), r = rng(seed), lv = levels(), L = new Float64Array(n * 3), J = new Uint8Array(n * 12), ord = [], codes = [];
    while (codes.length < 3) { const c = 100 + ((r() * 900) | 0); if (!codes.includes(c)) codes.push(c); }
    for (let j = 0; j < n; j++) {
      const mu = 0.6 * r.g(), del = ATT.map(() => 0.55 * r.g()), ww = WT.map((w) => w * Math.exp(0.3 * r.g())), sq = P.bal ? SEQ[j % 6] : SEQ[0]; ord.push(sq);
      for (let p = 0; p < 3; p++) {
        const i = sq[p]; let s = 7.4 + mu + [0.3, 0, -0.1][p] + 0.7 * r.g();
        for (let k = 0; k < 4; k++) { const x = lv[i][k] - del[k]; s -= ww[k] * 0.9 * x * x; J[j * 12 + i * 4 + k] = clamp(3 + Math.round(x / 0.9), 1, 5); }
        L[j * 3 + i] = clamp(Math.round(s), 1, 9);
      }
    }
    return { n, L, J, ord, codes, lv };
  }
  function anova() {
    const { n, L, ord } = D; let G = 0; for (const v of L) G += v; const gm = G / (3 * n), mi = [0, 0, 0], mj = new Float64Array(n);
    for (let j = 0; j < n; j++) for (let i = 0; i < 3; i++) { mi[i] += L[j * 3 + i] / n; mj[j] += L[j * 3 + i] / 3; }
    let SSt = 0, SSc = 0; for (const v of L) SSt += (v - gm) ** 2; for (let j = 0; j < n; j++) SSc += 3 * (mj[j] - gm) ** 2;
    const SSs = n * mi.reduce((a, m) => a + (m - gm) ** 2, 0), SSe = Math.max(1e-9, SSt - SSs - SSc), dfe = 2 * (n - 1), MSE = SSe / dfe, F = SSs / 2 / MSE, p = pF(F, 2, dfe), LSD = tq(0.05, dfe) * Math.sqrt(2 * MSE / n);
    const sd = [0, 1, 2].map((i) => sdev(Array.from({ length: n }, (_, j) => L[j * 3 + i])));
    const srt = [0, 1, 2].sort((a, b) => mi[b] - mi[a]), lt = ["", "", ""]; let ch = 97, prev = null;
    for (let s = 0; s < 3; s++) { const g = srt.slice(s).filter((i) => mi[srt[s]] - mi[i] < LSD); if (prev && g.every((i) => prev.includes(i))) continue; g.forEach((i) => (lt[i] += String.fromCharCode(ch))); ch++; prev = g; }
    const pos = [0, 0, 0], pc = [0, 0, 0]; for (let j = 0; j < n; j++) for (let q = 0; q < 3; q++) { pos[q] += L[j * 3 + ord[j][q]]; pc[q]++; }
    return { mi, sd, F, p, dfe, MSE, LSD, lt, pos: pos.map((v, q) => v / pc[q]) };
  }
  function penalty() {
    const { n, L, J } = D, out = [];
    for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) {
      const g = [[], [], []]; for (let j = 0; j < n; j++) { const v = J[j * 12 + i * 4 + k]; g[v < 3 ? 0 : v > 3 ? 2 : 1].push(L[j * 3 + i]); }
      const mJ = mean(g[1]); for (const d of [0, 2]) { const pct = g[d].length / n * 100, drop = g[d].length && g[1].length ? mJ - mean(g[d]) : 0; out.push({ i, k, d, pct, drop, pen: drop * pct / 100, flag: pct >= 20 && drop >= 1 }); }
    }
    return out;
  }
  function profile() { const r = rng(seed ^ 0x9f1), lv = D.lv; return lv.map((l) => ATT.map((_, k) => { let s = 0; for (let a = 0; a < 8; a++) s += clamp(5 + 1.6 * l[k] + 0.5 * r.g() + 0.6 * r.g(), 0, 10); return s / 8; })); }
  function spider() {
    pn.scr.set((c, W, H) => {
      c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H); fit(c, `ПРОФИЛЬ — ${gd().n} (8 шүүгч, 0–10)`, 24, 34, W - 48, { px: 24, w: 800, c: "#5eead4" });
      const cx = W * 0.4, cy = H * 0.56, R = Math.min(W, H) * 0.32, na = ATT.length, ang = (k) => -Math.PI / 2 + k * TAU / na;
      c.strokeStyle = "rgba(148,163,184,.35)"; c.lineWidth = 2; for (let q = 1; q <= 5; q++) { c.beginPath(); for (let k = 0; k <= na; k++) { const a = ang(k % na), rr2 = R * q / 5; k ? c.lineTo(cx + Math.cos(a) * rr2, cy + Math.sin(a) * rr2) : c.moveTo(cx + Math.cos(a) * rr2, cy + Math.sin(a) * rr2); } c.stroke(); }
      ATT.forEach(([, nm], k) => { const a = ang(k); c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); c.stroke(); fit(c, nm, cx + Math.cos(a) * (R + 16), cy + Math.sin(a) * (R + 22), 220, { px: 18, w: 700, c: "#cbd5e1", a: Math.cos(a) > 0.3 ? "left" : Math.cos(a) < -0.3 ? "right" : "center" }); });
      if (PRO) PRO.forEach((pr, i) => { c.strokeStyle = SC[i]; c.fillStyle = SC[i] + "33"; c.lineWidth = 4; c.beginPath(); pr.forEach((v, k) => { const a = ang(k), rr2 = R * v / 10; k ? c.lineTo(cx + Math.cos(a) * rr2, cy + Math.sin(a) * rr2) : c.moveTo(cx + Math.cos(a) * rr2, cy + Math.sin(a) * rr2); }); c.closePath(); c.fill(); c.stroke(); });
      else fit(c, "«Профиль» товчоор сургагдсан баг үнэлнэ", W / 2, H - 30, W - 40, { px: 20, c: "#94a3b8", a: "center" });
      gd().v.forEach(([nm], i) => { c.fillStyle = SC[i]; c.fillRect(W * 0.72, 90 + i * 46, 22, 22); fit(c, `${"ABC"[i]} ${D ? D.codes[i] : ""}`, W * 0.72 + 32, 101 + i * 46, W * 0.26, { px: 20, w: 800, c: "#f8fafc" }); fit(c, nm, W * 0.72 + 32, 124 + i * 46, W * 0.26, { px: 16, w: 500, c: "#94a3b8" }); });
    });
  }
  function booths(j0) {
    for (let b = 0; b < NBO; b++) {
      const j = j0 + b, bt = booth[b];
      if (!D || j < 0 || j >= D.n) { bt.tb.set(["Бүхээг " + (b + 1), D ? "дууссан" : "хүлээж байна"]); continue; }
      const sq = D.ord[j]; for (let p = 0; p < 3; p++) fdM.setColorAt(b * 3 + p, CC(SC[sq[p]]));
      bt.tb.set((c, W, H) => { fit(c, `Хэрэглэгч ${j + 1}`, 18, H * 0.14, W - 36, { px: 24, w: 800, c: "#5eead4" }); sq.forEach((i, p) => { const s = D.L[j * 3 + i]; fit(c, `${D.codes[i]}: ${s} — ${HED[s]}`, 18, H * (0.38 + p * 0.25), W - 36, { px: 22, w: 700, c: "#f8fafc" }); }); });
    }
    if (fdM.instanceColor) fdM.instanceColor.needsUpdate = true;
  }
  function draw() { spider(); }
  function setChart() {
    if (P.gr === "pen") {
      X.chartCfg({ x: "Хэрэглэгчийн хувь (хэт бага / хэт их), %", y: "Дундаж уналт (JAR − бүлэг), оноо", type: "scatter", series: gd().v.map(([nm], i) => ({ n: `${"ABC"[i]} ${nm}`, c: SC[i] })), lines: [{ x: 20, n: "20 %", c: "#94a3b8" }, { y: 1, n: "1 оноо", c: "#94a3b8" }] });
      X.bars(null); if (PEN) for (let i = 0; i < 3; i++) X.plotSet(i, PEN.filter((q) => q.i === i && q.pct > 0).map((q) => [+q.pct.toFixed(1), +q.drop.toFixed(2)]));
    } else {
      X.chartCfg({ x: "Дээж", y: "Гедоник дундаж (1–9)", type: "line", series: [], lines: [{ y: 5, n: "Төвийг сахисан", c: "#94a3b8" }] });
      X.bars(AN ? gd().v.map(([nm], i) => [`${"ABC"[i]} ${AN.lt[i]}`, AN.mi[i], SC[i]]) : []);
    }
  }
  function run() {
    if (an) return; D = gen(); AN = PEN = PRO = null; an = { t: 0, d: 3.2 }; X.step(0); X.step(1); lampM.emissiveIntensity = 1.4;
    X.row(["Код (санамсаргүй)", String(D.codes[0]), String(D.codes[1]), String(D.codes[2]), P.bal ? `Уильямсын 6 дараалал × ${D.n / 6}` : "бүгд A→B→C (тэнцвэргүй)"]);
  }
  const need = () => { if (!D || an) { X.note(an ? "Үнэлгээ дуусахыг хүлээнэ үү" : "Эхлээд хэрэглэгчийн тест явуулна уу", true); return true; } return false; };
  function anAct() {
    if (need()) return; AN = anova(); X.step(2); const a = AN;
    X.row(["Гедоник x̄ ± SD", ...a.mi.map((m, i) => `${nf(m, 2)} ± ${nf(a.sd[i], 2)}`), `F(2, ${a.dfe}) = ${nf(a.F, 2)}, ${a.p < 0.001 ? "p < 0.001" : "p = " + nf(a.p, 3)}`]);
    X.row(["LSD бүлэг (α = 0.05)", ...a.lt, `LSD = ${nf(a.LSD, 2)} оноо`]);
    X.row(["Байрлалын дундаж (1/2/3-т)", ...a.pos.map((v) => nf(v, 2)), P.bal ? "тэнцвэржсэн — дээжид нөлөөгүй" : "эхний байрлал A-д давуу өгнө"]);
  }
  function penAct() {
    if (need()) return; PEN = penalty(); X.step(3); const top = PEN.slice().sort((a, b) => b.pen - a.pen).slice(0, 4);
    top.forEach((q) => { const cells = [0, 1, 2].map((i) => { const z = PEN.find((y) => y.i === i && y.k === q.k && y.d === q.d); return `${nf(z.pct, 0)} % / ${nf(z.drop, 2)}`; });
      X.row([`JAR ${ATT[q.k][1]} — ${q.d ? "хэт их" : "хэт бага"}`, ...cells, `${"ABC"[q.i]}: торгууль ${nf(q.pen, 2)}${q.flag ? " ⚑" : ""}`]); });
    if (P.gr !== "pen") X.note("Торгуулийн графикийг «График → Торгууль»-аар харна");
  }
  function proAct() {
    if (need()) return; PRO = profile(); X.step(4); PRO[0].forEach((_, k) => X.row([`Профиль: ${ATT[k][1]}`, nf(PRO[0][k], 1), nf(PRO[1][k], 1), nf(PRO[2][k], 1), "0–10, 8 шүүгч"]));
    if (!AN) AN = anova(); if (!PEN) PEN = penalty(); const a = AN, best = a.mi.indexOf(Math.max(...a.mi)), fl = PEN.filter((q) => q.flag).sort((x, y) => y.pen - x.pen), d = gd(), B = PEN.find((q) => q.i === 1 && q.k === 0 && q.d === 0);
    X.result(`<b>${d.n}, ${D.n} хэрэглэгч:</b> гедоник дундаж A ${nf(a.mi[0], 2)} (${a.lt[0]}), B ${nf(a.mi[1], 2)} (${a.lt[1]}), C ${nf(a.mi[2], 2)} (${a.lt[2]}); F(2, ${a.dfe}) = ${nf(a.F, 2)}, <b>p ${a.p < 0.001 ? "< 0.001" : "= " + nf(a.p, 3)}</b> — ${a.p < 0.05 ? `дээжүүд ялгаатай, хамгийн их таалагдсан <b>${"ABC"[best]} — ${d.v[best][0]}</b>` : "статистик ялгаагүй"} (ижил үсэгтэй дээж LSD = ${nf(a.LSD, 2)}-оор ялгаагүй).<br>` +
      `JAR торгууль: ${fl.length ? fl.slice(0, 3).map((q) => `${"ABC"[q.i]} «${ATT[q.k][1]} — ${q.d ? "хэт их" : "хэт бага"}» ${nf(q.pct, 0)} %, уналт ${nf(q.drop, 2)}`).join("; ") : "20 % / 1 онооны босгыг давсан шинж алга"}. ` +
      `Давсыг ${num(P.red, 0, 40, 25)} % бууруулахад B-ийн «давс хэт бага» ${nf(B.pct, 0)} % — ${B.flag ? "хүлээн зөвшөөрөгдөхгүй, бууралтыг шатлан (≈ 10 %) хийнэ" : "хүлээн зөвшөөрөгдөхүйц"}. Үйлчлэх T ${num(P.temp, 40, 75, 65)} °C${num(P.temp, 40, 75, 65) < 60 ? " — хүйтэн хоол тослог, амт сул мэдрэгдэнэ" : ""}.`);
  }
  const I = {
    title: "Хоолны мэдрэхүйн үнэлгээ: 9 онооны гедоник, JAR торгууль, профиль",
    goal: "Нэг хоолны 3 жорын хувилбарыг <b>хэрэглэгчийн гедоник тестээр</b> (9 оноо) үнэлэх: Уильямсын дараалал ба 3 оронтой кодоор үйлчилж, <b>хоёр хүчин зүйлийн ANOVA</b>, Фишерийн LSD-ээр ялгааг шалгах; <b>JAR</b> хэмжүүрээр торгуулийн шинжилгээ хийж жорыг засах чиглэл тогтоох; сургагдсан багийн <b>профилийг</b> харьцуулах.",
    kit: ["Мэдрэхүйн үнэлгээний бүхээг (ISO 8589), гэрэлтүүлэг", "Дээжийн аяга 3 оронтой кодтой", "Ус, жигнэмэг (ам зайлах)", "Таблет: 9 онооны гедоник, 5 онооны JAR асуулга", "Термос, термометр (үйлчлэх T)", "Статистикийн боловсруулалт"],
    theory: "<p><b>Гедоник хэмжүүр</b> (Peryam &amp; Pilgrim, 9 оноо: 1 «туйлын дургүй» … 9 «туйлын дуртай»), хэрэглэгчийн тест ISO 11136: ≥ 60 хэрэглэгч, дээж бүрт 3 оронтой санамсаргүй код, дарааллыг <b>Уильямсын Латин квадратаар</b> тэнцвэржүүлж эхний байрлалын нөлөөг (≈ +0.3 оноо) арилгана.</p>" +
      "<p><b>ANOVA</b> (дээж + хэрэглэгч блок): SS<sub>нийт</sub> = SS<sub>дээж</sub> + SS<sub>хэрэглэгч</sub> + SS<sub>алдаа</sub>, F = MS<sub>дээж</sub>/MS<sub>алдаа</sub>, df = (2; 2(n−1)). <b>LSD</b> = t<sub>0.025, df</sub>·√(2·MSE/n).</p>" +
      "<p><b>JAR торгууль</b> (ASTM MNL 63): шинж бүрт «хэт бага / яг зөв / хэт их» бүлгийн хувь ба дундаж уналт Δ = x̄<sub>JAR</sub> − x̄<sub>бүлэг</sub>; жинлэсэн торгууль = Δ·хувь. Хувь ≥ 20 % ба Δ ≥ 1 бол засах шинж. <b>Профиль</b> (ISO 13299) — сургагдсан баг шинжийн эрчмийг 0–10 шугаман хэмжүүрээр.</p>",
    safety: "Оролцогчдоос харшил (сүү, глютен, загас), хоолны хязгаарлалтыг урьдчилан асууж мэдээлэлтэй зөвшөөрөл авна. Дээжийг аюулгүйн голын T хүртэл болгож, 60 °C-ээс дээш халуунаар үйлчилж, 2 цагаас илүү бүү барь. Нэг удаагийн халбага, аяга хэрэглэнэ.",
    steps: ["Хоол, хувилбар, хэрэглэгчийн тоо, дарааллыг сонгоно", "Хэрэглэгчийн тест явуулж гедоник, JAR оноо цуглуулна", "ANOVA, LSD-ээр ялгааг шалгана", "JAR торгуулийн шинжилгээ хийнэ", "Сургагдсан багийн профиль, дүгнэлт"],
    params: [
      { k: "dish", n: "Хоол", opts: Object.entries(DSH).map(([k, v]) => [k, v.n]), v: "khuu" },
      { k: "red", n: "B: давсны бууралт", u: "%", min: 0, max: 40, step: 5, v: 25 },
      { k: "temp", n: "Үйлчлэх T", u: "°C", min: 40, max: 75, step: 5, v: 65 },
      { k: "n", n: "Хэрэглэгчийн тоо", u: "хүн", min: 24, max: 120, step: 6, v: 60 },
      { k: "bal", n: "Дарааллыг тэнцвэржүүлэх (Уильямс)", bool: true, v: true },
      { k: "gr", n: "График", opts: [["hed", "Гедоник дундаж"], ["pen", "JAR торгууль"]], v: "hed" },
    ],
    actions: [{ k: "run", n: "Хэрэглэгчийн тест", pri: true, icon: "play" }, { k: "anova", n: "ANOVA, LSD", icon: "check" }, { k: "pen", n: "JAR торгууль", icon: "info" }, { k: "pro", n: "Профиль, дүгнэлт", icon: "board" }, { k: "new", n: "Шинэ түүвэр", icon: "shuffle" }],
    chart: { x: "Дээж", y: "Гедоник дундаж", type: "line", series: [] },
    cols: ["Үзүүлэлт", "A", "B", "C", "Дүгнэлт"],
    view: { pos: [0, 5.8, 9.6], target: [-0.8, 0.9, -0.2] },
    reset() { seed = newSeed(); D = AN = PEN = PRO = null; an = null; lampM.emissiveIntensity = 0.2; booths(-99); setChart(); X.result(null); dirty = true; },
    onParam(k) { if (k !== "gr") { if (D) X.note("Нөхцөл өөрчлөгдөв — тестийг дахин явуулна"); D = AN = PEN = PRO = null; an = null; booths(-99); } setChart(); dirty = true; },
    onAction(k) {
      if (k === "run") run(); else if (k === "anova") anAct(); else if (k === "pen") penAct(); else if (k === "pro") proAct();
      else if (k === "new") { seed = newSeed(); D = AN = PEN = PRO = null; an = null; booths(-99); X.note("Шинэ хэрэглэгчийн түүвэр"); }
      setChart(); dirty = true; X.sync();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (an) { an.t += dt; const j = Math.floor(D.n * clamp(an.t / an.d, 0, 1) / NBO) * NBO; if (j !== an.j) { an.j = j; booths(j); } if (an.t >= an.d) { an = null; lampM.emissiveIntensity = 0.2; booths(D.n - NBO); X.note(`${D.n} хэрэглэгч үнэлж дууслаа`); dirty = true; } }
      if (dirty && g8(dt)) { dirty = false; draw(); }
    },
    read() { return AN ? [["A / B / C", AN.mi.map((m) => nf(m, 2)).join(" / ")], ["F", nf(AN.F, 2)], ["p", AN.p < 0.001 ? "< 0.001" : nf(AN.p, 3)]] : [["Хэрэглэгч", D ? D.n : nC()]]; },
    busy: () => !!an,
    snap: () => ({ seed, d: !!D, an: !!AN, pen: !!PEN, pro: !!PRO }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = seedOf(s.seed, seed); an = null; lampM.emissiveIntensity = 0.2; D = s.d ? gen() : null;
      AN = D && s.an ? anova() : null; PEN = D && s.pen ? penalty() : null; PRO = D && s.pro ? profile() : null; booths(D ? D.n - NBO : -99); setChart(); dirty = true;
    },
    dispose() {},
  };
  return I;
};

/* ======================= equip — комби пийшин: горим, ачаалал, камерын дулааны тэнцэл, хүчин чадал ======================= */
M.equip = (X) => {
  const P = X.p, g10 = gate(10), NN = 10, NPC = 6;
  // давхарга, халаагч кВт, камерын дулаан багтаамж кЖ/К, дулаан алдагдал UA кВт/К (сургалтын утга)
  const OV = { o6: { n: "Комби пийшин 6 × GN 1/1 (10.8 кВт)", lv: 6, Pw: 10.8, C: 45, UA: 0.007 }, o10: { n: "Комби пийшин 10 × GN 1/1 (18.6 кВт)", lv: 10, Pw: 18.6, C: 70, UA: 0.010 }, o20: { n: "Комби пийшин 20 × GN 1/1 (37 кВт)", lv: 20, Pw: 37, C: 130, UA: 0.018 } };
  const MD = { conv: { n: "Конвекц (хуурай халуун агаар)", h: 35, max: 250 }, steam: { n: "Уур (100 °C)", h: 140, max: 100 }, combi: { n: "Комби (уур + халуун агаар)", h: 70, max: 250 } };
  // хагас зузаан м, k, ρ, cp, зорилтот голын T, нэг давхаргын багтаамж кг/GN, түүхий порц кг, болгох алдагдал
  const PRD = {
    chick: { n: "Тахианы гуя (1 давхарга)", L: 0.022, k: 0.45, rho: 1050, cp: 3500, Tt: 74, cap: 4, por: 0.25, loss: { conv: 0.28, steam: 0.12, combi: 0.19 }, raw: "#efc0b0", ck: "#b7793a" },
    pot: { n: "Төмс (шоо 25 мм)", L: 0.0125, k: 0.55, rho: 1080, cp: 3600, Tt: 92, cap: 5, por: 0.2, loss: { conv: 0.16, steam: 0.03, combi: 0.07 }, raw: "#f1e3b0", ck: "#e9c46a" },
    fish: { n: "Загасны филе 20 мм", L: 0.01, k: 0.43, rho: 1040, cp: 3600, Tt: 63, cap: 3, por: 0.18, loss: { conv: 0.18, steam: 0.1, combi: 0.12 }, raw: "#f3d9cf", ck: "#f6efe6" },
  };
  const go = () => OV[pk(OV, P.ov, "o10")], gm = () => pk(MD, P.md, "combi"), gp = () => PRD[pk(PRD, P.prod, "chick")];
  const nTr = () => Math.min(go().lv, num(P.tr, 1, 20, 10) | 0), ld = () => num(P.ld, 1, 6, 4), Tcap = () => Math.min(num(P.Ts, 80, 250, 160), MD[gm()].max);
  const LMAX = 20, CC = colc(X), _cc = T ? new T.Color() : null;

  /* ---- 3D: пийшингийн бие, камер, шилэн хаалга, тавиур, бүтээгдэхүүн, сэнс, удирдлагын дэлгэц ---- */
  const OX = -2.4, steel = own(X, "#c9ced6", { m: 0.75, r: 0.32 }), dark = own(X, "#2d3138", { m: 0.5, r: 0.5 }), glassM = X.glass();
  const trM = imesh(X, boxG(5.3, 0.05, 3.25), own(X, "#9aa3ad", { m: 0.85, r: 0.3 }), LMAX); X.tag(trM, "GN 1/1 тавиур (530 × 325 мм)");
  const pcM = imesh(X, boxG(1, 1, 1), own(X, "#ffffff", { r: 0.7 }), LMAX * NPC); tint(pcM, LMAX * NPC, "#ffffff", X); X.tag(pcM, "Бүтээгдэхүүн — өнгө нь голын T-ээр");
  let og = null, scr = null, fan = null, H = 8;
  function build() {
    if (og) { X.g.remove(og); og.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); }
    const o = go(); H = 2.0 + o.lv * 0.62; og = new T.Group(); og.position.set(OX, 0, 0); og.userData.lv = o.lv; X.g.add(og);
    const part = (w, h, d, x, y, z, m) => { const b = new T.Mesh(boxG(w, h, d), m); b.position.set(x, y, z); og.add(b); return b; };
    part(8.5, 0.6, 7.7, 0, 0, 0, steel); part(8.5, 0.5, 7.7, 0, H - 0.5, 0, steel); part(0.3, H - 1.1, 7.7, -4.1, 0.6, 0, steel); part(2.0, H - 1.1, 7.7, 3.25, 0.6, 0, steel);
    part(6.1, H - 1.1, 0.3, -0.85, 0.6, -3.7, dark); const g2 = part(6.1, H - 1.1, 0.06, -0.85, 0.6, 3.85, glassM); g2.renderOrder = 2; X.tag(g2, "Шилэн хаалга (2 давхар шил)");
    for (const [w, h, x, y] of [[6.3, 0.18, -0.85, 0.6], [6.3, 0.18, -0.85, H - 0.68], [0.18, H - 1.1, -3.92, 0.6], [0.18, H - 1.1, 2.22, 0.6]]) part(w, h, 0.12, x, y, 3.9, dark);
    fan = new T.Mesh(new T.CylinderGeometry(1.3, 1.3, 0.06, 6), dark); fan.rotation.x = Math.PI / 2; fan.position.set(-0.85, 0.6 + (H - 1.1) / 2, -3.45); og.add(fan);
    scr = X.screen(1.6, 1.3, { px: 420, bg: "#0b1220" }); scr.mesh.position.set(3.25, H * 0.62, 3.87); og.add(scr.mesh); X.tag(scr.mesh, "Удирдлагын дэлгэц: горим, камерын T, голын T");
    X.tag(og.children[0], o.n);
    for (let i = 0; i < LMAX; i++) if (i < o.lv) put(trM, i, OX - 0.85, 0.75 + i * 0.62, 0); else hide(trM, i);
    trM.instanceMatrix.needsUpdate = true;
  }
  const pn = panel(X, 3.4, 2.6, 6.4, 0.5, -0.8, { px: 900, ry: -0.45, tag: "Хүчин чадлын тооцоо" });
  const NPT = isLow() ? 120 : 300, pa = new Float32Array(NPT * 3), life = new Float32Array(NPT), vr = rng(55);
  const ptG = new T.BufferGeometry(); ptG.setAttribute("position", new T.BufferAttribute(pa, 3)); for (let i = 0; i < NPT; i++) pa[i * 3 + 1] = -5;
  const ptM = new T.PointsMaterial({ color: X.col("#f1f5f9"), size: 0.14, transparent: true, opacity: 0.3, depthWrite: false }), pts = new T.Points(ptG, ptM); pts.frustumCulled = false; X.g.add(pts);

  /* ---- төлөв ---- */
  let TR = new Float64Array(LMAX * NN), hf = new Float64Array(LMAX), Tc = 22, ph = "idle", t = 0, Ein = 0, Epr = 0, Pnow = 0, evap = 0, lastPl = -9, res = null, pre = null, nb = 0, seed = 1, dirty = true;
  const T0 = () => num(P.t0, 2, 20, 4);
  function lvlF() { const r = rng(seed), lv = go().lv; for (let i = 0; i < LMAX; i++) { const e = lv > 1 ? Math.abs(i / (lv - 1) - 0.5) * 2 : 0; hf[i] = clamp(1 - 0.12 * e * e + 0.04 * r.g(), 0.7, 1.15); } }
  const coreOf = (i) => TR[i * NN], minCore = () => { let m = 999; for (let i = 0; i < nTr(); i++) m = Math.min(m, coreOf(i)); return m; };
  function loadTrays() { TR.fill(T0()); evap = 0; }
  function dtMax() { const pr = gp(), dx = pr.L / (NN - 1), a = pr.k / (pr.rho * pr.cp); return 0.45 * dx * dx / a / (1 + MD[gm()].h * 1.15 * dx / pr.k); }
  function sub(dt) {
    const o = go(), md = MD[gm()], pr = gp(), n = ph === "run" ? nTr() : 0, m = ld(), dx = pr.L / (NN - 1), a = pr.k / (pr.rho * pr.cp), As = m / (pr.rho * pr.L), ov = Math.min(1, 1.15 * pr.cap / m), Cs = pr.rho * pr.cp * dx / 2, r = a * dt / (dx * dx);
    let Q = 0;
    for (let i = 0; i < n; i++) {
      const b = i * NN, q = md.h * hf[i] * ov * (Tc - TR[b + NN - 1]); Q += q * As;
      const T1 = TR[b], c0 = T1 + 2 * r * (TR[b + 1] - T1); let prev = T1;
      for (let k = 1; k < NN - 1; k++) { const cur = TR[b + k], nx = cur + r * (prev - 2 * cur + TR[b + k + 1]); prev = cur; TR[b + k] = nx; }
      let s = TR[b + NN - 1] + dt / Cs * (pr.k * (prev - TR[b + NN - 1]) / dx + q);
      if (s > 100) { evap += (s - 100) * Cs / 2.26e6 * As; s = 100; }
      TR[b] = c0; TR[b + NN - 1] = clamp(fin(s, 20), -20, 100);
    }
    const Pm = o.Pw * 1000, loss = o.UA * 1000 * (Tc - 22) + Pm * (gm() === "conv" ? 0.06 : 0.13) * Math.max(0, Tc - 22) / 138, tc = Tcap();
    if (ph === "idle" || ph === "done") Pnow = Tc >= tc - 0.3 && Tc > 30 ? Math.min(Pm, loss) : 0; else Pnow = Tc >= tc - 0.3 ? Math.min(Pm, Q + loss) : Pm;
    Tc = Math.min(tc, Tc + dt * (Pnow - Q - loss) / (o.C * 1000)); if (ph === "pre" || ph === "run") Ein += Pnow * dt; if (ph === "run") Epr += Q * dt;
    t += dt;
  }
  function finishRun() {
    ph = "done"; nb++; const o = go(), pr = gp(), md = gm(), n = nTr(), m = ld(), kg = n * m, tb = t / 60, cyc = tb + 4, kgh = kg / (cyc / 60), loss = pr.loss[md], pph = kgh / pr.por;
    const kWh = Ein / 3.6e6;
    res = { tb, kg, kgh, pph, kWh, eff: clamp(Epr / Math.max(1, Ein) * 100, 0, 99), kpk: kWh / kg, loss, md, n, m };
    X.row([`Багц #${nb}: ${MD[md].n.split(" (")[0]}, ${Tcap()} °C`, nf(tb, 1), `${n} × ${nf(m, 1)} = ${nf(kg, 1)}`, `${nf(kgh, 1)} кг/ц · ${grp(pph)} порц/ц`, `${nf(kWh, 2)} · ${nf(res.eff, 0)} %`, `алдагдал ${nf(loss * 100, 0)} %, ${m > pr.cap * 1.15 ? "хэт ачаалсан" : "жигд давхарга"}`]);
    X.step(3); X.note(`Багц дууслаа: ${nf(tb, 1)} мин`);
  }
  function setChart() { X.chartCfg({ x: "Хугацаа, мин", y: "T, °C", type: "line", series: [{ n: "Камер", c: "#64748b" }, { n: "Дээд тавиур (гол)", c: "#e11d48" }, { n: "Дунд тавиур (гол)", c: "#f59e0b" }, { n: "Доод тавиур (гол)", c: "#2563eb" }], lines: [{ y: gp().Tt, n: "Зорилт", c: "#16a34a" }] }); }
  function scene() {
    const pr = gp(), n = ph === "run" || ph === "done" ? nTr() : 0, m = ld(), lv = go().lv, cols = 3, rows = 2, s = Math.min(1, Math.sqrt(m / pr.cap));
    for (let i = 0; i < LMAX; i++) for (let q = 0; q < NPC; q++) {
      const id = i * NPC + q; if (i >= n || i >= lv) { hide(pcM, id); continue; }
      const cx = (q % cols) - 1, cz = ((q / cols) | 0) - 0.5, th = pr.L * 2 * 10 * (m > pr.cap * 1.15 ? 1.6 : 1);
      put(pcM, id, OX - 0.85 + cx * 1.65, 0.8 + i * 0.62, cz * 1.5, 1.45 * s, th, 1.3 * s);
      const f = clamp((coreOf(i) - T0()) / (pr.Tt - T0()), 0, 1); pcM.setColorAt(id, _cc.copy(CC(pr.raw)).lerp(CC(pr.ck), f));
    }
    pcM.instanceMatrix.needsUpdate = true; if (pcM.instanceColor) pcM.instanceColor.needsUpdate = true;
  }
  function draw() {
    scene(); const o = go(), pr = gp(), md = gm();
    if (scr) scr.set((c, W, Hh) => { fit(c, MD[md].n.split(" (")[0].toUpperCase(), 16, 34, W - 32, { px: 26, w: 800, c: "#5eead4" }); fit(c, `Камер ${nf(Tc, 0)}/${Tcap()} °C`, 16, 92, W - 32, { px: 28, w: 800, c: "#f8fafc" });
      fit(c, `Гол ${ph === "run" || ph === "done" ? nf(minCore(), 1) : "—"} °C`, 16, 150, W - 32, { px: 28, w: 800, c: "#fde68a" }); fit(c, `${nf(t / 60, 1)} мин · ${nf(Pnow / 1000, 1)} кВт`, 16, 208, W - 32, { px: 22, c: "#cbd5e1" });
      fit(c, ph === "pre" ? "УРЬДЧИЛАН ХАЛААЖ БАЙНА" : ph === "run" ? "БОЛГОЖ БАЙНА" : ph === "done" ? "БЭЛЭН" : Tc > Tcap() - 3 ? "ХАЛСАН" : "ХҮЙТЭН", 16, 270, W - 32, { px: 22, w: 800, c: ph === "run" ? "#fbbf24" : "#4ade80" }); });
    const rows = [["Пийшин", o.n.split(" (")[0]], ["Горим / T", `${MD[md].n.split(" (")[0]} / ${Tcap()} °C`], ["Бүтээгдэхүүн", `${pr.n}`], ["Ачаалал", `${nTr()} × ${nf(ld(), 1)} кг = ${nf(nTr() * ld(), 1)} кг`, ld() > pr.cap * 1.15 ? "#fbbf24" : "#f8fafc"]];
    if (pre) rows.push(["Урьдчилан халаалт", `${nf(pre.t, 1)} мин, ${nf(pre.kWh, 2)} кВт·ц`]);
    if (res) rows.push(["Багцын хугацаа", `${nf(res.tb, 1)} мин`], ["Хүчин чадал", `${nf(res.kgh, 1)} кг/ц, ${grp(res.pph)} порц/ц`, "#5eead4"], ["Энерги / АҮК", `${nf(res.kpk, 3)} кВт·ц/кг, ${nf(res.eff, 0)} %`]);
    const need = num(P.dem, 100, 1500, 600) / (num(P.win, 60, 240, 120) / 60); rows.push(["Шаардлага", `${grp(need)} порц/ц`]);
    sheet(pn.scr, "КОМБИ ПИЙШИН — ХҮЧИН ЧАДАЛ", rows, res ? `Шаардлагатай пийшин: ${Math.max(1, Math.ceil(need / Math.max(1, res.pph)))} ш` : "Багц болгож хүчин чадлыг хэмжинэ", res ? "#4ade80" : "#94a3b8");
  }
  function plotNow() { const tm = +(t / 60).toFixed(3), n = nTr(); X.plot(0, tm, +Tc.toFixed(1)); if (ph === "run") { X.plot(1, tm, +coreOf(n - 1).toFixed(2)); X.plot(2, tm, +coreOf((n - 1) >> 1).toFixed(2)); X.plot(3, tm, +coreOf(0).toFixed(2)); } }
  function planAct() {
    if (!res) { X.note("Эхлээд нэг багц болгож хэмжинэ үү", true); return; }
    const pr = gp(), dem = num(P.dem, 100, 1500, 600), win = num(P.win, 60, 240, 120), need = dem / (win / 60), nO = Math.max(1, Math.ceil(need / Math.max(1, res.pph))), o = go(), md = MD[res.md];
    X.step(4); X.row(["Хүчин чадлын тооцоо", nf(res.tb + 4, 1), `${dem} порц / ${win} мин`, `${grp(need)} порц/ц шаардлагатай`, `${nf(res.kWh / Math.max(1, res.kg / pr.por), 3)} кВт·ц/порц`, `${nO} пийшин`]);
    X.result(`<b>${o.n}, ${md.n}, ${Tcap()} °C, ${pr.n}:</b> ${res.n} тавиур × ${nf(res.m, 1)} кг — багц <b>${nf(res.tb, 1)} мин</b> (+4 мин ачих/буулгах), хүчин чадал <b>${nf(res.kgh, 1)} кг/ц ≈ ${grp(res.pph)} порц/ц</b>; болгох алдагдал ${nf(res.loss * 100, 0)} %.<br>` +
      `Энерги ${nf(res.kWh, 2)} кВт·ц (${nf(res.kpk, 3)} кВт·ц/кг), болгох энергийн АҮК <b>${nf(res.eff, 0)} %</b> (ASTM F2861-ийн жишгээр: бүтээгдэхүүнд шингэсэн / зарцуулсан). ${dem} порцыг ${win} мин-д гаргахад <b>${nO} пийшин</b> шаардлагатай${nO > 1 ? " — эсвэл багцын хугацааг богиносгох (уур/комби, тавиур бүрийг жигд ачаалах)" : ""}.` +
      `${res.m > pr.cap * 1.15 ? " Тавиурыг хэт ачаалсан — хэсгүүд давхарлаж h буурч, хугацаа уртасна." : ""}${pre ? ` Урьдчилан халаалт ${nf(pre.t, 1)} мин / ${nf(pre.kWh, 2)} кВт·ц.` : " Пийшинг урьдчилан халаагаагүй бол эхний багц удаан."}`);
  }
  const I = {
    title: "Гал тогооны тоног төхөөрөмж: комби пийшин, ачаалал, хүчин чадал, энерги",
    goal: "Комби пийшингийн <b>горим</b> (конвекц, уур, комби), камерын T, тавиурын тоо ба <b>ачаалал</b>, бүтээгдэхүүнээр давхарга бүрийн голын T-ийн өсөлт, <b>камерын дулааны тэнцэл</b> (халаагчийн чадал, ачааллын үеийн T уналт), багцын хугацааг загварчилж <b>кг/цаг, порц/цаг</b>, энергийн АҮК, үйлчилгээний цонхонд шаардлагатай <b>пийшингийн тоог</b> тооцох.",
    kit: ["Комби пийшин 6/10/20 × GN 1/1", "GN 1/1 тавиур 65 мм", "Голын мэдрэгч (пийшинд суурилсан)", "Цахилгаан тоолуур (кВт·ц)", "Бүтээгдэхүүн: тахиа, төмс, загас", "Хуваарийн хүснэгт"],
    theory: "<p><b>Камерын тэнцэл:</b> C<sub>к</sub>·dT<sub>к</sub>/dt = P − Σ q<sub>i</sub>·A<sub>i</sub> − UA·(T<sub>к</sub> − 22) − q<sub>агааржуулалт</sub>; термостат P = P<sub>max</sub> (T<sub>к</sub> &lt; T<sub>тох</sub>) эсвэл ачааллыг нөхнө. Хүйтэн ачаа ихдэхэд T<sub>к</sub> унаж, бүх тавиур удаашрана.</p>" +
      "<p><b>Бүтээгдэхүүн:</b> хавтгай хэсэг (хагас зузаан L) ∂T/∂t = α∂²T/∂x², гадаргуу q = h·(T<sub>к</sub> − T<sub>s</sub>); h ≈ 35 (конвекц), 70 (комби), 140 (уур, конденсаци) Вт/(м²·К) — сургалтын утга; давхарласан ачаанд h буурна. Агаарын урсгал жигд бусаас дээд, доод тавиур удаан.</p>" +
      "<p><b>Хүчин чадал:</b> кг/ц = тавиур·ачаалал/(t<sub>багц</sub> + t<sub>ачих</sub>); порц/ц = кг/ц ÷ порц; пийшингийн тоо = ⌈шаардлага/хүчин чадал⌉. <b>Болгох энергийн АҮК</b> = E<sub>бүтээгдэхүүн</sub>/E<sub>зарцуулсан</sub> = ∫Σq·A·dt / ∫P·dt (ASTM F2861-ийн жишгээр); уур, комби горимд агааржуулалт, уурын алдагдал их тул АҮК бага (сургалтын утга). GN 1/1 = 530 × 325 мм (EN 631-1).</p>",
    safety: "Хаалгыг нээхдээ эхлээд бага зэрэг онгойлгож уурыг гаргаад дараа нь бүрэн нээнэ — уур нүүр, гарыг түлнэ. Дээд тавиураас шингэнтэй GN-ийг гаргахдаа хоёр гараар, халуунд тэсвэртэй бээлийтэй. Цэвэрлэгээний химийн бодисыг (CleanJet) зөвхөн хөргөсөн камерт.",
    steps: ["Пийшин, горим, T, бүтээгдэхүүн, ачааллыг сонгоно", "Пийшинг урьдчилан халааж хугацаа, энергийг хэмжинэ", "Тавиуруудыг ачаалж багцыг болгоно (давхарга бүрийн гол)", "Багцын хугацаа, кг/ц, энергийг бүртгэнэ", "Үйлчилгээний шаардлагаар пийшингийн тоог тооцно"],
    params: [
      { k: "ov", n: "Пийшин", opts: Object.entries(OV).map(([k, v]) => [k, v.n]), v: "o10" },
      { k: "md", n: "Горим", opts: Object.entries(MD).map(([k, v]) => [k, v.n]), v: "combi" },
      { k: "Ts", n: "Камерын T", u: "°C", min: 80, max: 250, step: 5, v: 160 },
      { k: "prod", n: "Бүтээгдэхүүн", opts: Object.entries(PRD).map(([k, v]) => [k, v.n]), v: "chick" },
      { k: "tr", n: "Ачаалах тавиур", u: "ш", min: 1, max: 20, step: 1, v: 10 },
      { k: "ld", n: "Тавиурын ачаалал", u: "кг", min: 1, max: 6, step: 0.5, v: 4 },
      { k: "t0", n: "Бүтээгдэхүүний анхны T", u: "°C", min: 2, max: 20, step: 1, v: 4 },
      { k: "dem", n: "Шаардлага (порц)", u: "порц", min: 100, max: 1500, step: 50, v: 600 },
      { k: "win", n: "Үйлчилгээний цонх", u: "мин", min: 60, max: 240, step: 10, v: 120 },
      { k: "spd", n: "Хурдасгал", u: "×", min: 30, max: 300, step: 10, v: 120 },
    ],
    actions: [{ k: "pre", n: "Урьдчилан халаах", icon: "play" }, { k: "run", n: "Ачаалж болгох", pri: true, icon: "play" }, { k: "plan", n: "Хүчин чадал тооцох", icon: "check" }],
    chart: { x: "Хугацаа, мин", y: "T, °C", type: "line", series: [] },
    cols: ["Багц / горим", "Хугацаа, мин", "Ачаалал, кг", "Хүчин чадал", "кВт·ц · АҮК", "Тайлбар"],
    view: { pos: [3.6, 9.4, 18.5], target: [-1.0, 4.0, 0] },
    reset() { seed = newSeed(); build(); lvlF(); TR.fill(T0()); Tc = 22; ph = "idle"; t = 0; Ein = 0; Epr = 0; Pnow = 0; evap = 0; res = null; pre = null; nb = 0; lastPl = -9; setChart(); X.plotClear(); X.result(null); dirty = true; },
    onParam(k) {
      if (k === "ov") { build(); lvlF(); }
      if (k === "ov" || k === "md" || k === "prod" || k === "tr" || k === "ld" || k === "t0" || k === "Ts") { if (ph === "run" || ph === "pre") X.note("Нөхцөл өөрчлөгдөв — багцыг зогсоов"); if (ph === "run" || ph === "pre") ph = "idle"; res = k === "ov" || k === "md" || k === "prod" || k === "tr" || k === "ld" || k === "Ts" || k === "t0" ? null : res; setChart(); }
      if (k === "ov" || k === "Ts" || k === "md") pre = null;
      dirty = true;
    },
    onAction(k) {
      if (k === "pre") { if (ph === "run") { X.note("Багц болж байна", true); return; } ph = "pre"; t = 0; Ein = 0; X.plotClear(); setChart(); lastPl = -9; X.step(0); X.step(1); }
      else if (k === "run") {
        if (ph === "run") { X.note("Багц болж байна"); return; }
        if (Tc < Tcap() - 5) X.note("Пийшин халаагүй байна — хүйтэн камерт ачаалав", true);
        ph = "run"; t = 0; Ein = 0; Epr = 0; Tc = Math.max(22, Tc - 25); loadTrays(); X.plotClear(); setChart(); lastPl = -9; X.step(2);
      } else if (k === "plan") planAct();
      dirty = true; X.sync();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      let simT = dt * (ph === "pre" || ph === "run" ? num(P.spd, 30, 300, 120) : 20); const hm = Math.max(0.05, dtMax()); let it = 0;
      while (simT > 1e-9 && it++ < 300) {
        const h = Math.min(hm, simT); sub(h); simT -= h;
        if (ph === "pre" && Tc >= Tcap() - 0.5) { pre = { t: t / 60, kWh: Ein / 3.6e6 }; ph = "idle"; X.row(["Урьдчилан халаалт", nf(t / 60, 1), "—", `${nf(Tc, 0)} °C`, nf(Ein / 3.6e6, 2), go().n.split(" (")[0]]); X.note(`Халлаа: ${nf(t / 60, 1)} мин`); dirty = true; }
        if ((ph === "pre" || ph === "run") && t - lastPl >= 20) { lastPl = t; plotNow(); }
        if (ph === "run" && minCore() >= gp().Tt) { plotNow(); finishRun(); dirty = true; }
        if (ph === "run" && t > 3 * 3600) { X.note("3 цаг хэтэрлээ — зогсоов", true); ph = "idle"; }
      }
      if (fan) fan.rotation.y += dt * (ph === "idle" && Tc < 30 ? 0 : 14);
      const st = (gm() !== "conv" && (ph === "run" || ph === "pre")) ? 1 : 0;
      for (let i = 0; i < NPT; i++) {
        if (life[i] > 0) { life[i] -= dt; pa[i * 3 + 1] += dt * 0.8; if (life[i] <= 0) pa[i * 3 + 1] = -5; }
        else if (st && vr() < dt * 3) { life[i] = 1 + vr(); pa[i * 3] = OX - 0.85 + (vr() - 0.5) * 5; pa[i * 3 + 1] = 0.8 + vr() * (H - 2); pa[i * 3 + 2] = (vr() - 0.5) * 6; }
      }
      ptG.attributes.position.needsUpdate = true;
      if (ph === "pre" || ph === "run") dirty = true;
      if (dirty && g10(dt)) { dirty = false; draw(); }
    },
    read() { return [["Камер", nf(Tc, 0), "°C"], ["Гол (хамгийн бага)", ph === "run" || ph === "done" ? nf(minCore(), 1) : "—", "°C"], ["Чадал", nf(Pnow / 1000, 1), "кВт"], ["Энерги", nf(Ein / 3.6e6, 2), "кВт·ц"]]; },
    busy: () => ph === "pre" || ph === "run",
    snap: () => ({ seed, ph, t: +t.toFixed(2), Tc: +Tc.toFixed(3), Ein, Epr, evap, nb, TR: Array.from(TR, (v) => +v.toFixed(2)), res, pre }),
    load(s) {
      if (!s || typeof s !== "object") return;
      const sd = seedOf(s.seed, seed); if (sd !== seed) { seed = sd; lvlF(); }
      if (!og || og.userData.lv !== go().lv) { build(); lvlF(); }
      ph = ["idle", "pre", "run", "done"].includes(s.ph) ? s.ph : "idle"; t = num(s.t, 0, 1e6, 0); Tc = num(s.Tc, -20, 300, 22); Ein = num(s.Ein, 0, 1e12, 0); Epr = num(s.Epr, 0, 1e12, 0); evap = num(s.evap, 0, 1e4, 0); nb = clamp(+s.nb | 0, 0, 9999);
      TR = arr(s.TR, LMAX * NN, -20, 120, T0());
      const ob = (o, ks) => o && typeof o === "object" ? Object.fromEntries(ks.map((k) => [k, num(o[k], -1e9, 1e9, 0)])) : null;
      res = ob(s.res, ["tb", "kg", "kgh", "pph", "kWh", "eff", "kpk", "loss", "n", "m"]); if (res) res.md = pk(MD, s.res.md, "combi"); pre = ob(s.pre, ["t", "kWh"]); dirty = true;
    },
    dispose() { if (og) og.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); steel.dispose(); dark.dispose(); ptG.dispose(); ptM.dispose(); },
  };
  return I;
};

/* ======================= hyg — ариутгах уусмал, аюулын бүс, 2 үет хөргөлт ======================= */
M.hyg = (X) => {
  const P = X.p, g10 = gate(10), NN = 24;
  const SAN = { naocl5: { n: "Натрийн гипохлорит 5 % (цайруулагч)", c: 5, kind: "cl" }, naocl12: { n: "Натрийн гипохлорит 12 % (үйлдвэрийн)", c: 12, kind: "cl" }, qac: { n: "Дөрвөлжин аммонийн нэгдэл (QAC) 10 %", c: 10, kind: "q" } };
  const SOIL = { low: { n: "Бага (цэвэр гадаргуу)", k: 0.05 }, med: { n: "Дунд (ээлжийн ердийн)", k: 0.12 }, high: { n: "Их (мах, тосны бохирдол)", k: 0.3 } };
  // k Вт/(м·К), keff — байгалийн конвекцийн үржүүлэгч (шингэнд их), ρ, cp, хутгахад холилтын үр ашиг
  const FD = { soup: { n: "Шөл (шингэн)", k: 0.55, keff: 6, rho: 1020, cp: 3900, mix: 1 }, stew: { n: "Махтай шөлтэй хоол (өтгөн)", k: 0.5, keff: 1.6, rho: 1050, cp: 3700, mix: 0.8 }, rice: { n: "Болгосон будаа", k: 0.3, keff: 1, rho: 800, cp: 3300, mix: 0.5 } };
  const CM = {
    room: { n: "20 л тогоо, тавцан дээр (25 °C) — буруу", geo: "cyl", R: 0.15, Hh: 0.28, h: 7, Ta: 25 },
    pot20: { n: "20 л тогоо, хөргөх камерт (3 °C)", geo: "cyl", R: 0.15, Hh: 0.28, h: 14, Ta: 3 },
    ice: { n: "20 л тогоо, мөсөн ваннд (0.5 °C)", geo: "cyl", R: 0.15, Hh: 0.28, h: 180, Ta: 0.5, ice: true },
    wand: { n: "20 л тогоо + мөсөн саваа, хөргөх камерт", geo: "cyl", R: 0.15, Hh: 0.28, h: 14, Ta: 3, wand: true },
    gn10: { n: "GN 1/1, 10 см гүн, хөргөх камерт", geo: "slab", L: 0.1, h: 14, Ta: 3 },
    gn5: { n: "GN 1/1, 5 см гүн, хөргөх камерт", geo: "slab", L: 0.05, h: 14, Ta: 3 },
    blast: { n: "GN 1/1, 5 см гүн, шоков хөргөгч (−10 °C, сэнс)", geo: "slab", L: 0.05, h: 30, Ta: -10 },
  };
  const gs = () => SAN[pk(SAN, P.san, "naocl5")], gf = () => FD[pk(FD, P.food, "stew")], gc = () => CM[pk(CM, P.cm, "pot20")];
  const pKa = (Tc) => { const K = Tc + 273.15; return 3000 / K - 10.0686 + 0.0253 * K; };
  const hocl = (pH, Tc) => 1 / (1 + Math.pow(10, pH - pKa(Tc)));
  // хлорын хамгийн бага концентрац (FDA Food Code 4-501.114-ийн хүснэгтээр, сургалтын): ус T, pH → мг/л | null
  const clReq = (T, pH) => pH > 10 ? null : T >= 49 ? 25 : (pH <= 8 && T >= 24) || T >= 38 ? 50 : T >= 13 ? 100 : null;
  const TCOL = [[-10, "#1e3a8a"], [5, "#38bdf8"], [21, "#22c55e"], [40, "#facc15"], [57, "#f97316"], [90, "#b91c1c"]];

  /* ---- 3D: тогоо / GN сав, мөсөн ванн, мөсөн саваа, шоков хөргөгч, ариутгах станц ---- */
  const PX = -2.6, cv = document.createElement("canvas"); cv.width = cv.height = 128; const cx = cv.getContext("2d"), ftex = new T.CanvasTexture(cv); ftex.encoding = T.sRGBEncoding;
  const fM = new T.MeshBasicMaterial({ map: ftex, toneMapped: false });
  const potG = new T.Group(); potG.add(X.lathe([[0.001, 0], [1.45, 0], [1.5, 0.05], [1.5, 2.8], [1.56, 2.84]], "#b8c0ca", { m: 0.85, r: 0.3, side: 2 }));
  const disc = new T.Mesh(new T.CircleGeometry(1.46, 48), fM); disc.rotation.x = -Math.PI / 2; disc.position.y = 2.45; potG.add(disc);
  const wand = X.cyl(0.32, 0.32, 3.5, "#93c5fd", { r: 0.2 }); potG.add(wand); X.add(potG, PX, 0, 0); X.tag(potG.children[0], "20 л тогоо (Ø 30 см) — тагийг онгорхой хөргөнө"); X.tag(wand, "Мөсөн саваа (2 × 1 кг мөс)");
  const tub = X.add(X.lathe([[0.001, 0], [2.3, 0], [2.45, 1.9], [2.52, 1.95]], "#e2e8f0", { r: 0.4, side: 2 }), PX, 0, 0); X.tag(tub, "Мөсөн ванн (мөс + ус)");
  const watR = new T.Mesh(new T.RingGeometry(1.55, 2.38, 40), own(X, "#7dd3fc", { op: 0.45, r: 0.1, side: 1 })); watR.rotation.x = -Math.PI / 2; X.add(watR, PX, 1.55, 0);
  const iceM = imesh(X, boxG(0.32, 0.28, 0.32), own(X, "#e0f2fe", { op: 0.8, r: 0.1 }), 28); { const r = rng(5); for (let i = 0; i < 28; i++) { const a = i / 28 * TAU, rr2 = 1.75 + r() * 0.5; put(iceM, i, PX + Math.cos(a) * rr2, 1.3 + r() * 0.3, Math.sin(a) * rr2, 1, 1, 1, r() * 3); } iceM.instanceMatrix.needsUpdate = true; }
  const gnG = new T.Group(); X.add(gnG, PX, 0.25, 0); const gnTray = tray(X, 5.3, 1.0, 3.25, "#c9ced6"); gnG.add(gnTray); X.tag(gnTray.children[0], "GN 1/1 сав — хоолны давхарга нимгэн");
  const gFood = X.box(5.2, 1, 3.15, "#a16207", { r: 0.7 }); gnG.add(gFood); const gFace = new T.Mesh(new T.PlaneGeometry(5.2, 1), fM); gnG.add(gFace);
  const rack = X.add(X.box(6.2, 0.25, 4.0, "#475569", { m: 0.6, r: 0.4 }), PX, 0, 0);
  const bl = new T.Group(); { const m = own(X, "#9ca3af", { m: 0.6, r: 0.35 }); for (const [w, h, d, x, y, z] of [[7.2, 0.3, 5, 0, 3.4, 0], [0.3, 3.4, 5, -3.45, 0, 0], [0.3, 3.4, 5, 3.45, 0, 0], [7.2, 3.4, 0.3, 0, 0, -2.35]]) { const b = new T.Mesh(boxG(w, h, d), m); b.position.set(x, y, z); bl.add(b); } }
  X.add(bl, PX, 0, 0); X.tag(bl.children[0], "Шоков хөргөгч (−10 °C, хүчтэй сэнс)");
  const env = X.screen(2.6, 0.6, { px: 520, bg: "#0b1220" }); X.add(env.mesh, PX, 4.3, -2.6); X.tag(env.mesh, "Орчны T");
  const pdv = new T.Group(); pdv.add(X.rbox(1.3, 0.6, 0.3, 0.06, "#0ea5e9", { r: 0.5 })); const pscr = X.screen(1.05, 0.36, { px: 320, bg: "#111827", fg: "#fde68a" }); pscr.mesh.position.set(0, 0.31, 0.155); pdv.add(pscr.mesh); X.add(pdv, PX + 2.4, 0, 2.2, -0.3); X.tag(pdv, "Хоолны голын термометр (бүртгэгч)");
  const bucket = X.add(X.lathe([[0.001, 0], [1.0, 0], [1.2, 1.6], [1.26, 1.62]], "#f8fafc", { r: 0.4, side: 2 }), 3.4, 0, 0.9); X.tag(bucket, "Ариутгах уусмалын хувин (шугамтай)");
  const solM = own(X, "#fef9c3", { op: 0.7, r: 0.1 }), sol = X.add(X.cyl(1.08, 1.0, 1.0, solM, { seg: 32 }), 3.4, 0.03, 0.9);
  const btl = X.bottle({ label: "Ариутгагч", color: "#e5e7eb", h: 1.5, r: 0.4 }); X.add(btl, 5.0, 0, 0.0); X.tag(btl, "Ариутгагчийн баяжмал");
  const stripM = own(X, "#f8fafc", { r: 0.6 }), strip = X.add(X.box(0.14, 0.02, 1.0, stripM), 4.9, 0.02, 1.9); X.tag(strip, "Туршилтын цаас (мг/л)");
  const chart = X.screen(2.0, 0.45, { px: 520, bg: "#ffffff" }); chart.mesh.rotation.x = -1.2; X.add(chart.mesh, 3.6, 0.06, 2.4); X.tag(chart.mesh, "Туршилтын цаасны өнгөний жишиг");
  const pn = panel(X, 3.2, 2.5, 6.4, 0.5, -1.6, { px: 900, ry: -0.45, tag: "Ариун цэврийн хяналтын хуудас" });

  /* ---- төлөв ---- */
  let seed = 1, nsan = 0, S = null, Tq = new Float64Array(NN), Tn = new Float64Array(NN), ph = "idle", t = 0, ice = 0, t57 = -1, t21 = -1, t5 = -1, dz = 0, lastPl = -9, lastStir = 0, nc = 0, R = null, dirty = true;
  const stripLv = () => gs().kind === "cl" ? [0, 10, 25, 50, 100, 200, 300, 400] : [0, 100, 200, 300, 400];
  const stripCol = (v) => gs().kind === "cl" ? ramp([[0, "#f8fafc"], [50, "#c4b5fd"], [100, "#8b5cf6"], [200, "#6d28d9"], [400, "#3b0764"]], v) : ramp([[0, "#fde047"], [100, "#bef264"], [200, "#4ade80"], [400, "#166534"]], v);
  function sanit() {
    const s = gs(), V = num(P.vol, 2, 20, 10), ppm = num(P.ppm, 25, 400, 100), r = rng(seed + nsan * 53), dose = V * ppm / (s.c * 10), C = Math.max(0, ppm * (1 + 0.08 * r.g()));
    const lv = stripLv(); let rd = lv[0]; for (const v of lv) if (Math.abs(v - C) < Math.abs(rd - C)) rd = v;
    const pH = num(P.ph, 6, 10, 7.5), Tw = num(P.wt, 10, 50, 25), cl = s.kind === "cl", req = cl ? clReq(Tw, pH) : Tw >= 24 ? 200 : null, mx = cl ? 200 : 400;
    const ok = req != null && rd >= req && rd <= mx, kd = SOIL[pk(SOIL, P.soil, "med")].k * (cl ? 1 : 0.4), th = req != null && C > req ? Math.log(C / req) / kd : 0;
    return { s, V, ppm, dose, C, rd, pH, Tw, req, mx, ok, f: cl ? hocl(pH, Tw) : null, th, cl };
  }
  function geo() { const c = gc(); return c.geo === "cyl" ? { cyl: true, R: c.R, Hh: c.Hh } : { cyl: false, R: c.L / 2 }; }
  const keff = () => { const f = gf(); return f.k * f.keff * (P.stir && f.keff > 1.5 ? 1.4 : 1); };
  // онгорхой дээд гадаргуугийн ууршилт (Вт/м²): φ·h/(ρ_а·c_а)·(ρ_v(T_s) − ρ_v,агаар)·L, φ ≈ 0.6 (сургалтын утга); агаарын харьцангуй чийглэг 80 %
  const qEv = (c, Ts) => c.ice ? 0 : Math.max(0, 0.6 * c.h / 1200 * (rhoV(clamp(Ts, -20, 100)) - 0.8 * rhoV(c.Ta)) * 2.26e6);
  function dtMax() { const f = gf(), g = geo(), c = gc(), k = keff(), a = k / (f.rho * f.cp), dr = g.R / (NN - 1), hE = (g.cyl ? c.h * (1 + c.R / c.Hh) : c.h) * 5; return 0.2 * dr * dr / a / (1 + hE * dr / k); }
  function avgT() { const g = geo(); let s = 0, w = 0; for (let i = 0; i < NN; i++) { const wi = g.cyl ? Math.max(0.125, i) : 1; s += Tq[i] * wi; w += wi; } return s / w; }
  // хамгийн удаан хөрөх (дулаан) цэг: ихэнхдээ төв, мөсөн саваатай үед төв ба хананы хооронд
  const hot = () => { let m = Tq[0]; for (let i = 1; i < NN; i++) if (Tq[i] > m) m = Tq[i]; return m; };
  function stir() { const a = avgT(), m = gf().mix; for (let i = 0; i < NN; i++) Tq[i] = lerp(Tq[i], a, m); }
  function sub(dt) {
    const f = gf(), c = gc(), g = geo(), k = keff(), a = k / (f.rho * f.cp), dr = g.R / (NN - 1), r = a * dt / (dr * dr), Ta = c.Ta, rc = f.rho * f.cp;
    if (g.cyl) {
      const hE = c.h * (1 + c.R / c.Hh), Rr = g.R; Tn[0] = Tq[0] + 4 * r * (Tq[1] - Tq[0]);
      for (let i = 1; i < NN - 1; i++) { const ri = i * dr; Tn[i] = Tq[i] + r / ri * ((ri + dr / 2) * (Tq[i + 1] - Tq[i]) - (ri - dr / 2) * (Tq[i] - Tq[i - 1])); }
      Tn[NN - 1] = Tq[NN - 1] + dt / (rc * (Rr - dr / 4) * dr / 2) * (k * (Rr - dr / 2) * (Tq[NN - 2] - Tq[NN - 1]) / dr + hE * Rr * (Ta - Tq[NN - 1]) - qEv(c, Tq[NN - 1]) * Rr * Rr / (2 * c.Hh));
      if (c.wand && ice > 0) { const nI = Math.max(1, Math.round(0.04 / dr)); let s = 0; for (let i = 0; i <= nI; i++) s += Tn[i]; const Qw = Math.max(0, 40 * (s / (nI + 1))), Vin = Math.PI * ((nI + 0.5) * dr) ** 2, dT = Qw / c.Hh * dt / (rc * Vin); for (let i = 0; i <= nI; i++) Tn[i] -= dT; ice -= Qw * dt; }
    } else {
      Tn[0] = Tq[0] + 2 * r * (Tq[1] - Tq[0]); for (let i = 1; i < NN - 1; i++) Tn[i] = Tq[i] + r * (Tq[i - 1] - 2 * Tq[i] + Tq[i + 1]);
      Tn[NN - 1] = Tq[NN - 1] + dt / (rc * dr / 2) * (k * (Tq[NN - 2] - Tq[NN - 1]) / dr + c.h * (Ta - Tq[NN - 1]) - qEv(c, Tq[NN - 1]) * 0.5);
    }
    for (let i = 0; i < NN; i++) Tq[i] = clamp(fin(Tn[i], Ta), -20, 100);
    t += dt; if (P.stir && t - lastStir >= 1800) { lastStir = t; stir(); }
    const cN = hot();
    if (t57 < 0 && cN <= 57) t57 = t; if (t21 < 0 && cN <= 21) t21 = t; if (t5 < 0 && cN <= 5) t5 = t;
    if (cN > 5 && cN < 57) dz += dt;
  }
  function startCool() {
    const Ti = num(P.Ti, 60, 95, 85); Tq.fill(Ti); t = 0; ice = gc().wand ? 2 * 334e3 + 2 * 4180 * 8 : 0; t57 = Ti <= 57 ? 0 : -1; t21 = -1; t5 = -1; dz = 0; lastPl = -9; lastStir = 0; R = null; ph = "cool";
    X.plotClear(); setChart(); X.step(2);
  }
  function finish() {
    ph = "done"; nc++; const c = gc(), h = (v) => v < 0 ? null : v / 3600, s1 = t57 >= 0 && t21 >= 0 ? h(t21 - t57) : null, s2 = t57 >= 0 && t5 >= 0 ? h(t5 - t57) : null;
    const ok1 = s1 != null && s1 <= 2, ok2 = s2 != null && s2 <= 6; R = { s1, s2, ok1, ok2, dz: dz / 3600, n: c.n };
    X.row([`Хөргөлт #${nc}: 57 → 21 °C`, s1 != null ? `${nf(s1, 2)} ц` : "хүрээгүй", "≤ 2 ц", ok1 ? "✓ тохирсон" : "✗ зөрчил"]);
    X.row([`${c.n.split(",")[0]}: 57 → 5 °C`, s2 != null ? `${nf(s2, 2)} ц` : "хүрээгүй", "≤ 6 ц", ok2 ? "✓ тохирсон" : "✗ зөрчил"]);
    X.row(["Аюулын бүсэд (5–57 °C)", `${nf(dz / 3600, 2)} ц`, "бага байх тусам сайн", ok1 && ok2 ? "—" : "хаях / дахин халаах шийдвэр"]);
    X.step(3); conclude();
  }
  function conclude() {
    const f = gf(), c = gc(), s = S;
    X.result(`${R ? `<b>${f.n}, ${c.n}:</b> гол 57 → 21 °C <b>${R.s1 != null ? nf(R.s1, 2) + " ц" : "хүрээгүй"}</b> (≤ 2), 57 → 5 °C <b>${R.s2 != null ? nf(R.s2, 2) + " ц" : "хүрээгүй"}</b> (≤ 6), аюулын бүсэд ${nf(R.dz, 2)} ц — ${R.ok1 && R.ok2 ? "✓ 2 үет хөргөлтийн шаардлага хангасан" : "✗ шаардлага зөрсөн — хоолыг хаях эсвэл 2 цагт амжаагүй бол 74 °C хүртэл дахин халаагаад дахин хөргөнө"}. ` +
      `${c.geo === "cyl" && !c.wand && c.h < 50 ? "Том тогоонд эзлэхүүн/гадаргуу их — гүехэн GN-д хувааж, мөсөн ванн, мөсөн саваа эсвэл шоков хөргөгч хэрэглэ." : ""}${f.keff > 1.5 && !P.stir ? " Шингэн хоолыг 30 мин тутам хутгавал хурдасна." : ""}<br>` : ""}` +
      `${s ? `Ариутгах уусмал: ${s.s.n}, ${s.V} л-д <b>${nf(s.dose, 1)} мл</b> → бодит ≈ ${nf(s.C, 0)} мг/л, цаас <b>${s.rd} мг/л</b>${s.cl ? `, HOCl ${nf(s.f * 100, 0)} % (pH ${s.pH}, ${s.Tw} °C)` : ""} — ${s.ok ? `✓ хүрээнд (${s.req}–${s.mx} мг/л), ≈ ${nf(s.th, 1)} ц-ийн дараа солино` : s.req == null ? "✗ энэ T/pH-д зөвшөөрөгдөхгүй (ус хэт хүйтэн эсвэл pH > 10)" : s.rd > s.mx ? "✗ хэт өндөр — зайлахгүй гадаргууд хориотой, шингэлнэ" : `✗ бага — дор хаяж ${s.req} мг/л`}.` : ""}`);
  }
  function drawTex() {
    const g = geo(); cx.fillStyle = "#000"; cx.fillRect(0, 0, 128, 128);
    if (g.cyl) for (let i = NN - 1; i >= 0; i--) { cx.fillStyle = ramp(TCOL, Tq[i]); cx.beginPath(); cx.arc(64, 64, 64 * (i + 0.5) / (NN - 0.5), 0, TAU); cx.fill(); }
    else for (let y = 0; y < 128; y++) { const i = Math.round(Math.abs(y - 63.5) / 63.5 * (NN - 1)); cx.fillStyle = ramp(TCOL, Tq[clamp(i, 0, NN - 1)]); cx.fillRect(0, y, 128, 1); }
    ftex.needsUpdate = true;
  }
  function scene() {
    const c = gc(), cyl = c.geo === "cyl"; potG.visible = cyl; wand.visible = !!c.wand; tub.visible = watR.visible = iceM.visible = P.cm === "ice";
    gnG.visible = !cyl; rack.visible = !cyl && P.cm !== "blast"; bl.visible = P.cm === "blast";
    if (!cyl) { const d = c.L * 10; gnTray.scale.y = Math.max(0.5, d + 0.15); gFood.scale.y = d; gFace.scale.y = d; gFace.position.set(0, d / 2, 1.65); gnG.position.y = P.cm === "blast" ? 0.3 : 0.25; }
    env.set([`${c.Ta > 20 ? "Гал тогоо" : c.Ta < 0 ? "Шоков хөргөгч" : P.cm === "ice" ? "Мөсөн ванн" : "Хөргөх камер"} ${c.Ta} °C`]);
    const s = S; recol(X, solM, s && !s.cl ? "#dbeafe" : "#fef9c3"); recol(X, stripM, s ? stripCol(s.C) : "#f8fafc");
    chart.set((cc, W, H) => { cc.fillStyle = "#fff"; cc.fillRect(0, 0, W, H); const lv = stripLv(), w = (W - 20) / lv.length; lv.forEach((v, i) => { cc.fillStyle = stripCol(v); rr(cc, 10 + i * w + 4, 10, w - 8, H * 0.5, 6); cc.fill(); cc.strokeStyle = "#94a3b8"; cc.lineWidth = 1; cc.stroke(); txt(cc, String(v), 10 + i * w + w / 2, H * 0.78, { px: 18, a: "center", c: "#0f172a" }); }); });
  }
  function draw() {
    drawTex(); const c = gc(), s = S, rows = [["Хоол / сав", `${gf().n} / ${c.n.split(",")[0]}`], ["Орчин", `${c.Ta} °C, h ≈ ${c.h} Вт/(м²·К)`], ["Гол / дундаж", `${nf(hot(), 1)} / ${nf(avgT(), 1)} °C`, hot() > 57 ? "#fca5a5" : hot() > 5 ? "#fbbf24" : "#4ade80"], ["Хугацаа", `${nf(t / 3600, 2)} ц`], ["57 → 21 °C", t57 >= 0 && t21 >= 0 ? `${nf((t21 - t57) / 3600, 2)} ц` : "—"], ["Аюулын бүсэд", `${nf(dz / 3600, 2)} ц`]];
    if (s) rows.push(["Уусмал (цаас)", `${s.rd} мг/л${s.cl ? `, HOCl ${nf(s.f * 100, 0)} %` : ""}`, s.ok ? "#4ade80" : "#f87171"]);
    sheet(pn.scr, "АРИУН ЦЭВРИЙН ХЯНАЛТ", rows, ph === "cool" ? "Хөргөж байна" : R ? (R.ok1 && R.ok2 ? "2 үет хөргөлт: тохирсон" : "2 үет хөргөлт: зөрчил") : "Хөргөлт эхлүүлнэ", ph === "cool" ? "#60a5fa" : R && !(R.ok1 && R.ok2) ? "#f87171" : "#4ade80");
    pscr.set([`${nf(hot(), 1)} °C`, `${nf(t / 3600, 2)} ц`]);
  }
  function setChart() { X.chartCfg({ x: "Хугацаа, ц", y: "T, °C", type: "line", series: [{ n: "Гол (хамгийн удаан цэг)", c: "#e11d48" }, { n: "Массын дундаж", c: "#f59e0b" }, { n: "Гадаргуу", c: "#2563eb" }], lines: [{ y: 57, n: "57 °C", c: "#f97316" }, { y: 21, n: "21 °C", c: "#16a34a" }, { y: 5, n: "5 °C", c: "#0ea5e9" }] }); }
  function sanAct() {
    nsan++; S = sanit(); const s = S; X.step(0); X.step(1);
    X.row([`Уусмал: ${s.s.n.split(" (")[0]}`, `${nf(s.dose, 1)} мл / ${s.V} л`, `${s.ppm} мг/л зорилт`, `бодит ≈ ${nf(s.C, 0)} мг/л`]);
    X.row(["Туршилтын цаас", `${s.rd} мг/л`, s.req != null ? `${s.req}–${s.mx} мг/л` : "зөвшөөрөгдөхгүй", s.ok ? "✓ хүрээнд" : "✗ хүрээнээс гадуур"]);
    if (s.cl) X.row(["HOCl-ийн хувь (идэвхтэй хэлбэр)", `${nf(s.f * 100, 0)} %`, `pKa ${nf(pKa(s.Tw), 2)} @ ${s.Tw} °C`, s.pH > 8 ? "pH өндөр — идэвх буурна" : "хэвийн"]);
    X.row(["Солих хугацаа (бохирдол)", s.ok ? `${nf(s.th, 1)} ц` : "—", "цаасаар 2 ц тутам шалгана", SOIL[pk(SOIL, P.soil, "med")].n]);
    conclude();
  }
  const I = {
    title: "Ариун цэвэр: ариутгах уусмал, аюулын бүс, 2 үет хөргөлт",
    goal: "<b>Ариутгах уусмалыг</b> (NaOCl, QAC) зорилтот мг/л-д тунлан бэлтгэж туршилтын цаасаар шалгах, усны T ба pH-аас хамаарах <b>HOCl-ийн хувь</b>, бохирдлоор идэвх буурахыг тооцох; болгосон хоолыг <b>2 үет хөргөлтийн</b> шаардлагаар (57 → 21 °C ≤ 2 ц, 57 → 5 °C ≤ 6 ц) сав, арга, хутгалтыг сонгож хөргөн, <b>аюулын бүсэд</b> байх хугацааг үнэлэх.",
    kit: ["Натрийн гипохлорит 5 % / 12 %, QAC 10 %", "Хэмжүүрийн аяга (мл), хувин (шугамтай)", "Хлор / QAC туршилтын цаас", "pH метр, термометр", "20 л тогоо, GN 1/1 сав (5 ба 10 см)", "Мөсөн ванн, мөсөн саваа", "Шоков хөргөгч", "Голын термометр-бүртгэгч"],
    theory: "<p><b>Тун:</b> V<sub>баяжмал</sub> (мл) = V<sub>ус</sub> (л)·C<sub>зорилт</sub> (мг/л) / (C<sub>баяжмал</sub> (%)·10). Чөлөөт хлорын идэвхтэй хэлбэр HOCl: f = 1/(1 + 10<sup>pH − pKa</sup>), pKa = 3000/T − 10.0686 + 0.0253·T (T — К, Morris 1966) — pH 7.5-д ≈ 50 %, pH 8.5-д ≈ 10 %. Хамгийн бага концентрац T ба pH-аас (FDA Food Code 4-501.114-ийн жишгээр: 50 мг/л — pH ≤ 8, ≥ 24 °C; 100 мг/л — ≥ 13 °C), зайлахгүй гадаргууд ≤ 200 мг/л; QAC 200–400 мг/л. Бохирдолтой хувинд C ≈ C₀·e<sup>−kt</sup>.</p>" +
      "<p><b>Хөргөлт:</b> 1D дулаан дамжуулал (тогоо — цилиндр, GN — хавтгай), k<sub>эфф</sub> — шингэнд байгалийн конвекцоор өснө; гадаргуу h·(T<sub>орчин</sub> − T<sub>s</sub>), тогоонд таг/ёроолын нөлөөг h·(1 + R/H)-аар. Онгорхой дээд гадаргуу мөн ууршиж хөрнө: q<sub>ууршилт</sub> = φ·h/(ρ<sub>а</sub>c<sub>а</sub>)·(ρ<sub>v</sub>(T<sub>s</sub>) − ρ<sub>v,агаар</sub>)·L (Льюисийн аналоги, φ ≈ 0.6) — халуун үед конвекцоос их тул тагийг онгорхой хөргөнө. Мөсөн саваа ≈ 40 Вт/К (мөс 334 кЖ/кг). Хугацаа ∝ L²/α — давхаргыг 2 дахин нимгэрүүлэхэд ≈ 4 дахин хурдан.</p>" +
      "<p><b>2 үет хөргөлт</b> (FDA Food Code 3-501.14-ийн жишгээр): 57 → 21 °C 2 цагт, 57 → 5 °C нийт 6 цагт. <b>Аюулын бүс</b> 5–57 °C — заагч бичил биетний өсөлт хурдан. Тоон утга — сургалтын.</p>",
    safety: "Цайруулагчийг зөвхөн хүйтэн/бүлээн усанд, хүчил (цуу) ба аммиактай бүү холь — хлор хий ялгарна. Баяжмалыг бээлий, нүдний шилтэй тунална. Халуун хоолыг хөргөгчинд тогоогоор нь бүү хий — бусад хүнсийг халаана; гүехэн саванд хувааж, тагийг онгорхой байлгаж хөргөнө. Хөргөлтийн бүртгэлийг HACCP журналд хөтөлнө.",
    steps: ["Ариутгагч, ус, зорилтот концентрацийг сонгоно", "Тунлан бэлтгэж туршилтын цаасаар шалгана", "Хоол, сав, хөргөх аргыг сонгож хөргөлт эхлүүлнэ", "57→21 °C ба 57→5 °C хугацаа, аюулын бүсийг үнэлнэ"],
    params: [
      { k: "san", n: "Ариутгагч", opts: Object.entries(SAN).map(([k, v]) => [k, v.n]), v: "naocl5" },
      { k: "ppm", n: "Зорилтот концентрац", u: "мг/л", min: 25, max: 400, step: 25, v: 100 },
      { k: "vol", n: "Хувингийн ус", u: "л", min: 2, max: 20, step: 1, v: 10 },
      { k: "ph", n: "Усны pH", u: "", min: 6, max: 10, step: 0.5, v: 7.5 },
      { k: "wt", n: "Усны T", u: "°C", min: 10, max: 50, step: 1, v: 25 },
      { k: "soil", n: "Бохирдол", opts: Object.entries(SOIL).map(([k, v]) => [k, v.n]), v: "med" },
      { k: "food", n: "Хоол", opts: Object.entries(FD).map(([k, v]) => [k, v.n]), v: "stew" },
      { k: "cm", n: "Хөргөх арга", opts: Object.entries(CM).map(([k, v]) => [k, v.n]), v: "pot20" },
      { k: "Ti", n: "Эхний T", u: "°C", min: 60, max: 95, step: 1, v: 85 },
      { k: "stir", n: "30 мин тутам хутгах", bool: true, v: false },
      { k: "spd", n: "Хурдасгал", u: "×", min: 300, max: 2400, step: 100, v: 1200 },
    ],
    actions: [{ k: "san", n: "Уусмал бэлтгэж шалгах", icon: "check" }, { k: "cool", n: "Хөргөлт эхлүүлэх", pri: true, icon: "play" }, { k: "stir", n: "Одоо хутгах", icon: "refresh" }],
    chart: { x: "Хугацаа, ц", y: "T, °C", type: "line", series: [] },
    cols: ["Үзүүлэлт", "Утга", "Шаардлага", "Дүгнэлт"],
    view: { pos: [0.6, 7.4, 11.2], target: [0, 1.0, 0] },
    reset() { seed = newSeed(); nsan = 0; S = null; ph = "idle"; t = 0; dz = 0; t57 = t21 = t5 = -1; R = null; nc = 0; Tq.fill(num(P.Ti, 60, 95, 85)); scene(); setChart(); X.plotClear(); X.result(null); dirty = true; },
    onParam(k) {
      if (["food", "cm", "Ti"].includes(k)) { if (ph === "cool") X.note("Хөргөлтийн нөхцөл өөрчлөгдөв — дахин эхлүүлнэ"); ph = "idle"; R = null; t = 0; dz = 0; t57 = t21 = t5 = -1; Tq.fill(num(P.Ti, 60, 95, 85)); X.plotClear(); }
      if (["san", "ppm", "vol", "ph", "wt", "soil"].includes(k) && S) { S = null; X.note("Уусмалын нөхцөл өөрчлөгдөв — дахин бэлтгэнэ"); }
      scene(); dirty = true;
    },
    onAction(k) {
      if (k === "san") sanAct(); else if (k === "cool") startCool();
      else if (k === "stir") { if (ph !== "cool") X.note("Хөргөлт явагдаагүй байна", true); else if (gf().mix < 0.6) { stir(); X.note("Будааг хутгах нь бага нөлөөтэй — нимгэн давхаргад тараана"); } else { stir(); X.note("Хутгав — халуун гол ба хүйтэн ирмэг холилдлоо"); } }
      scene(); dirty = true; X.sync();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (ph === "cool") {
        let simT = dt * num(P.spd, 300, 2400, 1200); const hm = Math.max(0.05, dtMax()); let it = 0;
        while (simT > 1e-9 && it++ < 600) { const h = Math.min(hm, simT); sub(h); simT -= h;
          if (t - lastPl >= 120) { lastPl = t; const th = +(t / 3600).toFixed(3); X.plot(0, th, +hot().toFixed(2)); X.plot(1, th, +avgT().toFixed(2)); X.plot(2, th, +Tq[NN - 1].toFixed(2)); }
          if (t5 >= 0 || t >= 10 * 3600) { finish(); break; } }
        dirty = true;
      }
      if (dirty && g10(dt)) { dirty = false; draw(); }
    },
    read() { return [["Гол", nf(hot(), 1), "°C"], ["Хугацаа", nf(t / 3600, 2), "ц"], ["Аюулын бүсэд", nf(dz / 3600, 2), "ц"], ["Уусмал", S ? S.rd : "—", "мг/л"]]; },
    busy: () => ph === "cool",
    snap: () => ({ seed, nsan, s: !!S, ph, t: +t.toFixed(1), ice, t57, t21, t5, dz, lastStir, nc, T: Array.from(Tq, (v) => +v.toFixed(3)) }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = seedOf(s.seed, seed); nsan = clamp(+s.nsan | 0, 0, 9999); S = s.s && nsan > 0 ? sanit() : null;
      ph = ["idle", "cool", "done"].includes(s.ph) ? s.ph : "idle"; t = num(s.t, 0, 1e6, 0); ice = num(s.ice, 0, 1e7, 0); t57 = num(s.t57, -1, 1e6, -1); t21 = num(s.t21, -1, 1e6, -1); t5 = num(s.t5, -1, 1e6, -1); dz = num(s.dz, 0, 1e6, 0); lastStir = num(s.lastStir, 0, 1e6, 0); nc = clamp(+s.nc | 0, 0, 9999);
      Tq = arr(s.T, NN, -20, 100, num(P.Ti, 60, 95, 85)); lastPl = t; scene(); dirty = true;
      if (ph === "done") { const h = (v) => v < 0 ? null : v / 3600, s1 = t57 >= 0 && t21 >= 0 ? h(t21 - t57) : null, s2 = t57 >= 0 && t5 >= 0 ? h(t5 - t57) : null; R = { s1, s2, ok1: s1 != null && s1 <= 2, ok2: s2 != null && s2 <= 6, dz: dz / 3600, n: gc().n }; } else R = null;
    },
    dispose() { ftex.dispose(); fM.dispose(); },
  };
  return I;
};

/* ======================= service — ресторан: дараалал, ширээ эргэлт, гал тогоо, RevPASH ======================= */
M.service = (X) => {
  const P = X.p, g8 = gate(8), DUR = 180, MAXP = 140;
  const LAY = { t4: { n: "15 × 4 суудалтай ширээ (60)", t: Array(15).fill(4) }, mix: { n: "10 × 2 + 8 × 4 + 2 × 6 (64)", t: [...Array(10).fill(2), ...Array(8).fill(4), 6, 6] }, comb: { n: "30 × 2, нийлүүлж болно (60)", t: Array(30).fill(2), comb: true } };
  const POL = { fcfs: { n: "Дарааллаар (эхний бүлэг тохирох ширээ хүлээнэ)" }, fit: { n: "Тохирох хамгийн бага ширээ (алгасаж болно)" } };
  const PSZ = [[1, 0.18], [2, 0.38], [3, 0.16], [4, 0.18], [5, 0.05], [6, 0.05]];
  const gl = () => LAY[pk(LAY, P.lay, "mix")], seats = () => sum(gl().t);
  const NG = 320, PC = ["#2563eb", "#e11d48", "#16a34a", "#f59e0b", "#7c3aed", "#0891b2", "#db2777", "#65a30d"];

  /* ---- 3D: танхимын диорам, ширээ, зочид, хүлээх хэсэг, гал тогооны дамжуулах цонх ---- */
  X.tag(X.add(X.box(11.6, 0.05, 6.4, "#e7dccb", { r: 0.85 }), -1.4, 0, 0), "Танхим (диорам 1 : 20)");
  const kit = X.add(X.box(6, 1.1, 0.6, "#94a3b8", { m: 0.4, r: 0.4 }), -2.4, 0, -3.0); X.tag(kit, "Гал тогооны дамжуулах цонх (pass)");
  const tix = X.screen(3.4, 0.7, { px: 640, bg: "#0b1220" }); X.add(tix.mesh, -2.4, 1.45, -2.68); X.tag(tix.mesh, "Захиалгын дэлгэц (KDS)");
  X.tag(X.add(X.box(0.3, 0.8, 1.6, "#78716c", { r: 0.6 }), 4.8, 0, 2.2), "Угтах ширээ (host)");
  const tbM = imesh(X, mergeG([boxG(1, 0.06, 1, 0, 0.26), boxG(0.16, 0.26, 0.16)]), own(X, "#ffffff", { r: 0.6 }), 30); tint(tbM, 30, "#d6b98c", X); X.tag(tbM, "Ширээ — өнгө: сул / эзлэгдсэн / цэвэрлэж байна");
  const bodyM = imesh(X, boxG(1, 1, 1), own(X, "#ffffff", { r: 0.7 }), NG); tint(bodyM, NG, "#ffffff", X);
  const headM = imesh(X, new T.SphereGeometry(1, 10, 8), own(X, "#f1c9a5", { r: 0.7 }), NG);
  const pn = panel(X, 3.0, 2.5, 6.4, 0.5, -1.4, { px: 900, ry: -0.5, tag: "Үйлчилгээний үзүүлэлт" });
  let TP = [];
  function layout() {
    const t = gl().t, n = t.length, cols = n > 20 ? 6 : 5, rows = Math.ceil(n / cols); TP = [];
    for (let i = 0; i < 30; i++) {
      if (i >= n) { hide(tbM, i); continue; }
      const c = i % cols, r = (i / cols) | 0, x = -6.4 + (c + 0.5) * (9.4 / cols), z = -2.3 + (r + 0.5) * (5.0 / rows), cap = t[i], w = cap <= 2 ? 0.55 : cap <= 4 ? 0.8 : 1.15, d = cap <= 2 ? 0.55 : 0.8;
      put(tbM, i, x, 0.05, z, w, 1, d); TP.push({ x, z, cap, w, d });
    }
    tbM.instanceMatrix.needsUpdate = true;
  }

  /* ---- дискрет үзэгдлийн загвар (бүтэн өдрийг урьдчилан бодно; тоглуулалт — цагаар) ---- */
  let seed = 1, S = null, clock = 0, play = false, nrun = 0, rec = false, lastPl = -1, dirty = true;
  function draws() {
    const r = rng(seed), dem = num(P.dem, 60, 160, 100) / 100, lmax = 0.45 * dem, out = []; let t = 0;
    while (out.length < MAXP) { t += -Math.log(1 - r()) / lmax; if (t > DUR) break; const lam = dem * (0.14 + 0.30 * Math.exp(-(((t - 75) / 40) ** 2))); const u = r(), u2 = r();
      if (u * lmax > lam) continue; let c = 0, sz = 1; for (const [s, p] of PSZ) { c += p; if (u2 <= c) { sz = s; break; } } out.push({ ta: t, sz, ze: r.g(), zk: r.g(), zp: Math.exp(0.35 * r.g()), col: (r() * 8) | 0 }); }
    return out;
  }
  function simulate() {
    const L = gl(), tabs = L.t.map((cap) => ({ cap, free: 0, busy: false })), cooks = new Float64Array(num(P.ck, 2, 8, 4) | 0), pol = pk(POL, P.pol, "fcfs"), pat = num(P.pat, 5, 40, 20);
    const ps = draws().map((d, id) => ({ ...d, id, st: "wait", tab: [], ts: -1, tf: -1, tl: -1, tr: -1, tk: 0 })), ev = [], q = [];
    const push = (t, k, p, x) => { ev.push({ t, k, p, x }); };
    ps.forEach((p) => { push(p.ta, "arr", p); push(p.ta + pat * p.zp, "ren", p); });
    const fits = (p) => { const free = tabs.map((tb, i) => (!tb.busy ? i : -1)).filter((i) => i >= 0);
      if (L.comb) { const need = Math.ceil(p.sz / 2); for (let i = 0; i + need <= tabs.length; i++) { let ok = true; for (let j = 0; j < need; j++) if (tabs[i + j].busy || ((i + j) % 6 < i % 6)) ok = false; if (ok) return Array.from({ length: need }, (_, j) => i + j); } return null; }
      let best = -1; for (const i of free) if (tabs[i].cap >= p.sz && (best < 0 || tabs[i].cap < tabs[best].cap)) best = i; return best >= 0 ? [best] : null; };
    const seat = (p, ts, t) => { p.st = "seat"; p.ts = t; p.tab = ts; ts.forEach((i) => (tabs[i].busy = true)); push(t + 4, "tick", p); };
    const trySeat = (t) => { for (let k = 0; k < q.length; k++) { const p = q[k], f = fits(p); if (f) { seat(p, f, t); q.splice(k, 1); k--; } else if (pol === "fcfs") break; } };
    let guard = 0;
    while (ev.length && guard++ < 5000) {
      let mi = 0; for (let i = 1; i < ev.length; i++) if (ev[i].t < ev[mi].t) mi = i; const e = ev.splice(mi, 1)[0], p = e.p, t = e.t;
      if (e.k === "arr") { q.push(p); trySeat(t); }
      else if (e.k === "ren") { if (p.st === "wait") { p.st = "gone"; p.tr = t; const k = q.indexOf(p); if (k >= 0) q.splice(k, 1); trySeat(t); } }
      else if (e.k === "tick") { let c = 0; for (let i = 1; i < cooks.length; i++) if (cooks[i] < cooks[c]) c = i; const st = Math.max(t, cooks[c]), dur = (5 + 1.2 * p.sz) * Math.exp(0.35 * p.zk - 0.06); cooks[c] = st + dur; p.tk = st + dur - t; push(st + dur, "food", p); }
      else if (e.k === "food") { p.tf = t; push(t + (18 + 3 * p.sz) * Math.exp(0.3 * p.ze - 0.045) + 5, "leave", p); }
      else if (e.k === "leave") { p.st = "done"; p.tl = t; push(t + 3, "free", p, p.tab.slice()); }
      else if (e.k === "free") { e.x.forEach((i) => (tabs[i].busy = false)); trySeat(t); }
    }
    // үзүүлэлт
    const seated = ps.filter((p) => p.ts >= 0), gone = ps.filter((p) => p.st === "gone"), served = sum(seated.map((p) => p.sz)), gTot = sum(ps.map((p) => p.sz));
    const W = mean(seated.map((p) => p.ts - p.ta)), Wq = mean(ps.map((p) => (p.ts >= 0 ? p.ts : p.tr) - p.ta)), lam = ps.length / DUR, end = Math.max(DUR, ...ps.map((p) => p.tl + 3));
    let Lq = 0, occS = 0, occC = 0; const tl = [];
    for (let m = 0; m <= Math.ceil(end); m++) { let w = 0, wp = 0, sg = 0, kq = 0, cap = 0; for (const p of ps) { const te = p.ts >= 0 ? p.ts : p.tr; if (p.ta <= m && m < te) { w += p.sz; wp++; } if (p.ts >= 0 && p.ts <= m && m < p.tl) { sg += p.sz; cap += sum(p.tab.map((i) => tabs[i].cap)); if (m >= p.ts + 4 && m < p.tf) kq++; } } tl.push([m, w, sg, kq]); if (m < DUR) { Lq += wp; occS += sg; occC += cap; } }
    const rev = served * num(P.chk, 15000, 60000, 30000), st = seats();
    return { sig: sig(), ps, W, Wq, LqT: Lq / DUR, lam, gone: sum(gone.map((p) => p.sz)) / Math.max(1, gTot) * 100, served, gTot, turn: seated.length / tabs.length, occ: occS / (st * DUR) * 100, occC: occC / (st * DUR) * 100, revpash: rev / (st * DUR / 60), tk: mean(seated.map((p) => p.tk)), tl, end };
  }
  const PCc = PC.map((h) => X.col(h)), cQ = X.col("#ea580c"), tc = X.col("#d6b98c"), to = X.col("#f59e0b"), tr = X.col("#94a3b8"), occ = new Uint8Array(30);
  const sig = () => [P.lay, P.pol, P.ck, P.dem, P.pat, P.chk].join("|");
  function scene() {
    let g = 0, qn = 0; occ.fill(0);
    if (S) for (const p of S.ps) {
      if (p.ts >= 0 && p.ts <= clock && clock < p.tl) { let k = 0; for (const ti of p.tab) { occ[ti] = 1; const tp = TP[ti]; if (!tp) continue; const per = Math.min(p.sz - k, tp.cap); for (let s = 0; s < per && g < NG; s++, k++) { const a = (s / Math.max(1, tp.cap)) * TAU + 0.6, x = tp.x + Math.cos(a) * (tp.w / 2 + 0.16), z = tp.z + Math.sin(a) * (tp.d / 2 + 0.16); put(bodyM, g, x, 0.05, z, 0.16, 0.36, 0.16); put(headM, g, x, 0.5, z, 0.09, 0.09, 0.09); bodyM.setColorAt(g, PCc[p.col]); g++; } } }
      else if (p.tl >= 0 && p.tl <= clock && clock < p.tl + 3) for (const ti of p.tab) occ[ti] = 2;
      else if (p.ta <= clock && clock < (p.ts >= 0 ? p.ts : p.tr)) for (let s = 0; s < p.sz && g < NG; s++) { const x = 5.6 - (qn % 6) * 0.3, z = 2.9 - ((qn / 6) | 0) * 0.32; put(bodyM, g, x, 0.05, z, 0.16, 0.36, 0.16); put(headM, g, x, 0.5, z, 0.09, 0.09, 0.09); bodyM.setColorAt(g, cQ); g++; qn++; }
    }
    for (; g < NG; g++) { hide(bodyM, g); hide(headM, g); }
    for (let i = 0; i < TP.length; i++) tbM.setColorAt(i, occ[i] === 1 ? to : occ[i] === 2 ? tr : tc);
    [bodyM, headM, tbM].forEach((m) => { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; });
  }
  const hm = (m) => { const t = 11 * 60 + Math.floor(m); return `${(t / 60) | 0}:${String(t % 60).padStart(2, "0")}`; };
  function draw() {
    const rows = [["Ширээ / суудал", `${gl().t.length} / ${seats()}`], ["Суулгах дүрэм", POL[pk(POL, P.pol, "fcfs")].n.split(" (")[0]], ["Цаг", S ? hm(clock) : "11:00"]];
    if (S) { const r = S.tl[Math.min(S.tl.length - 1, Math.floor(clock))]; rows.push(["Хүлээж буй / суусан", `${r[1]} / ${r[2]} хүн`], ["Гал тогооны захиалга", `${r[3]}`]); if (rec || clock >= S.end) rows.push(["Хүлээлт x̄ / орхисон", `${nf(S.W, 1)} мин / ${nf(S.gone, 1)} %`, S.gone > 5 ? "#f87171" : "#4ade80"], ["Эргэлт / ашиглалт", `${nf(S.turn, 2)} / ${nf(S.occ, 0)} %`], ["RevPASH", `${grp(S.revpash)} ₮`, "#5eead4"]); }
    sheet(pn.scr, "ҮДИЙН ЦАЙ 11:00–14:00", rows, play ? "Үйлчилгээ явж байна" : S ? "Өдөр дууссан" : "Үйлчилгээ эхлүүлнэ", play ? "#fbbf24" : "#4ade80");
    if (S) { const r = S.tl[Math.min(S.tl.length - 1, Math.floor(clock))]; tix.set([`Захиалга: ${r[3]}`, `Тогооч ${num(P.ck, 2, 8, 4) | 0} · ${hm(clock)}`]); } else tix.set(["KDS", "хүлээж байна"]);
  }
  function setChart() { X.chartCfg({ x: "Хугацаа, мин (11:00-ээс)", y: "Хүн / захиалга", type: "line", series: [{ n: "Хүлээж буй хүн", c: "#ea580c" }, { n: "Суусан хүн", c: "#2563eb" }, { n: "Гал тогооны захиалга", c: "#16a34a" }], lines: [{ y: seats(), n: "Суудал", c: "#94a3b8" }] }); }
  function plotTo(m) { if (!S) return; for (let k = lastPl + 1; k <= Math.min(m, S.tl.length - 1); k += 1) { if (k % 2) continue; const r = S.tl[k]; X.plot(0, k, r[1]); X.plot(1, k, r[2]); X.plot(2, k, r[3]); } lastPl = Math.max(lastPl, Math.min(m, S.tl.length - 1)); }
  function record() {
    if (!S || rec) return; rec = true; nrun++; X.step(3);
    X.row([`#${nrun} ${gl().n.split(" (")[0]}, ${pk(POL, P.pol, "fcfs") === "fit" ? "тохирох" : "дарааллаар"}`, `${S.served}/${S.gTot}`, nf(S.W, 1), nf(S.gone, 1), nf(S.turn, 2), `${nf(S.occ, 0)} (${nf(S.occC, 0)})`, grp(S.revpash)]);
    X.result(`<b>${gl().n}, ${POL[pk(POL, P.pol, "fcfs")].n}:</b> ${S.ps.length} бүлэг (${S.gTot} хүн) ирж, <b>${S.served}</b> хүнд үйлчилсэн; хүлээлт x̄ = <b>${nf(S.W, 1)} мин</b>, тэвчээр алдаж орхисон <b>${nf(S.gone, 1)} %</b>. ` +
      `Ширээний эргэлт ${nf(S.turn, 2)} удаа, суудлын ашиглалт <b>${nf(S.occ, 0)} %</b> (ширээгээр эзлэгдсэн ${nf(S.occC, 0)} % — зөрүү нь сул сандал), гал тогооны захиалга x̄ ${nf(S.tk, 1)} мин, <b>RevPASH ${grp(S.revpash)} ₮</b>.<br>` +
      `Литтлийн хууль: L<sub>q</sub> = ${nf(S.LqT, 2)} бүлэг ≈ λ·W<sub>q</sub> = ${nf(S.lam, 3)} × ${nf(S.Wq, 1)} = ${nf(S.lam * S.Wq, 2)}. ${S.gone > 5 ? "Орхилт их — ширээний бүтцийг бүлгийн хэмжээнд тааруулах, суулгах дүрэм, тогоочийн тоо (ширээ эзлэх хугацаа) -г өөрчил." : "Үйлчилгээ тэнцвэртэй."} Ижил өдрийн урсгалаар (ижил seed) хувилбаруудыг харьцуулна.`);
  }
  function start() { S = simulate(); clock = 0; play = true; rec = false; lastPl = -1; X.plotClear(); setChart(); X.step(0); X.step(1); X.step(2); }
  const I = {
    title: "Ресторан, нийтийн хоолны үйлчилгээ: дараалал, ширээ эргэлт, үйлчилгээний хугацаа",
    goal: "Үдийн цайны 3 цагийн <b>дискрет үзэгдлийн загвараар</b> зочдын ирэлтийн оргил, бүлгийн хэмжээ, <b>ширээний бүтэц</b>, <b>суулгах дүрэм</b>, тэвчээр, гал тогооны <b>M/G/c дараалал</b> (тогоочийн тоо) нь хүлээлт, орхилт, <b>ширээний эргэлт</b>, суудлын ашиглалт ба <b>RevPASH</b>-д хэрхэн нөлөөлөхийг ижил санамсаргүй урсгалаар харьцуулах.",
    kit: ["Танхимын төлөвлөгөө (ширээ, суудал)", "Захиалгын дэлгэц (KDS), POS-ын цагийн тэмдэглэл", "Ирэлтийн ажиглалтын хуудас (15 мин тутам)", "Хуваарийн хүснэгт", "Дискрет үзэгдлийн симулятор"],
    theory: "<p><b>Ирэлт:</b> λ(t) хувьсах Пуассон урсгал (12:15 орчим оргил), бүлгийн хэмжээ 1–6. Ширээ эзлэх хугацаа = захиалга (4 мин) + гал тогоо (M/G/c: c тогооч, бэлтгэл ≈ 5 + 1.2·бүлэг мин) + идэх (≈ 18 + 3·бүлэг мин, лог-хэвийн) + төлбөр (5 мин); цэвэрлэх 3 мин.</p>" +
      "<p><b>Суулгах дүрэм:</b> дарааллаар (FCFS) — эхний бүлэгт тохирох ширээ гарахыг бусад нь хүлээнэ (head-of-line blocking); тохирох хамгийн бага ширээ — жижиг бүлгийг урагшлуулж, том ширээг хамгаална. Тэвчээр (хүлээх дээд хугацаа) хэтэрвэл бүлэг орхино.</p>" +
      "<p><b>Үзүүлэлт:</b> ширээний эргэлт = суусан бүлэг/ширээ; суудлын ашиглалт = Σ(хүн·мин)/(суудал·180); <b>RevPASH</b> = орлого/(суудал·цаг) (Kimes 1999); <b>Литтлийн хууль</b> L = λ·W. Хувилбаруудыг ижил seed-ээр (нийтлэг санамсаргүй тоо) харьцуулна.</p>",
    safety: "Танхимын зохион байгуулалтад гарцын зам ≥ 1.2 м, яаралтай гарцыг ширээгээр хаахгүй; хүлээх хэсэг гарцыг бөглөхгүй. Оргил үед гал тогооны ачааллыг тэнцвэржүүлж халуун хоолыг ≥ 63 °C, хүйтнийг ≤ 5 °C-т барина.",
    steps: ["Ширээний бүтэц, суулгах дүрэм, тогоочийн тоо, эрэлтийг сонгоно", "Үйлчилгээг эхлүүлж дараалал, суудал, захиалгыг ажиглана", "Өдрийн төгсгөлд үзүүлэлтийг бүртгэнэ", "Ижил урсгалаар хувилбаруудыг харьцуулж дүгнэнэ"],
    params: [
      { k: "lay", n: "Ширээний бүтэц", opts: Object.entries(LAY).map(([k, v]) => [k, v.n]), v: "mix" },
      { k: "pol", n: "Суулгах дүрэм", opts: Object.entries(POL).map(([k, v]) => [k, v.n]), v: "fcfs" },
      { k: "ck", n: "Тогооч (гал тогоо)", u: "хүн", min: 2, max: 8, step: 1, v: 4 },
      { k: "dem", n: "Эрэлт (ердийн өдрөөс)", u: "%", min: 60, max: 160, step: 10, v: 100 },
      { k: "pat", n: "Зочны тэвчээр", u: "мин", min: 5, max: 40, step: 5, v: 20 },
      { k: "chk", n: "Нэг зочны дундаж тооцоо", u: "₮", min: 15000, max: 60000, step: 1000, v: 30000 },
      { k: "spd", n: "Хурд", u: "мин/с", min: 2, max: 20, step: 1, v: 8 },
    ],
    actions: [{ k: "go", n: "Үйлчилгээ эхлүүлэх", pri: true, icon: "play" }, { k: "end", n: "Өдрийг дуусгах", icon: "check" }, { k: "new", n: "Шинэ өдөр (урсгал)", icon: "shuffle" }],
    chart: { x: "Хугацаа, мин", y: "Хүн", type: "line", series: [] },
    cols: ["Хувилбар", "Үйлчилсэн, хүн", "Хүлээлт x̄, мин", "Орхисон, %", "Эргэлт", "Ашиглалт, %", "RevPASH, ₮"],
    view: { pos: [0, 8.4, 9.6], target: [-0.6, 0.2, 0] },
    reset() { seed = newSeed(); S = null; clock = 0; play = false; rec = false; nrun = 0; lastPl = -1; layout(); scene(); setChart(); X.plotClear(); X.result(null); dirty = true; },
    onParam(k) { if (k === "spd") return; if (k === "lay") layout(); if (S) X.note("Нөхцөл өөрчлөгдөв — ижил өдрийн урсгалаар дахин эхлүүлнэ"); S = null; play = false; rec = false; clock = 0; scene(); setChart(); X.plotClear(); dirty = true; },
    onAction(k) {
      if (k === "go") start();
      else if (k === "end") { if (!S) start(); clock = S.end; play = false; plotTo(Math.ceil(S.end)); record(); scene(); }
      else if (k === "new") { seed = newSeed(); S = null; play = false; rec = false; clock = 0; X.plotClear(); scene(); X.note("Шинэ өдрийн ирэлтийн урсгал"); }
      dirty = true; X.sync();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (play && S) { clock = Math.min(S.end, clock + dt * num(P.spd, 2, 20, 8)); plotTo(Math.floor(clock)); if (clock >= S.end) { play = false; record(); } scene(); dirty = true; }
      if (dirty && g8(dt)) { dirty = false; draw(); }
    },
    read() { if (!S) return [["Суудал", seats()]]; const r = S.tl[Math.min(S.tl.length - 1, Math.floor(clock))]; return [["Цаг", hm(clock)], ["Хүлээж буй", r[1], "хүн"], ["Суусан", r[2], "хүн"], ["Захиалга", r[3]]]; },
    busy: () => play,
    snap: () => ({ seed, on: !!S, clock: +clock.toFixed(2), play, rec, nrun }),
    load(s) {
      if (!s || typeof s !== "object") return;
      const sd = seedOf(s.seed, seed), same = sd === seed && !!S && S.sig === sig(); seed = sd; nrun = clamp(+s.nrun | 0, 0, 9999);
      if (s.on) { if (!same || !S) { S = simulate(); lastPl = -1; X.plotClear(); setChart(); } clock = num(s.clock, 0, S.end, 0); play = !!s.play && clock < S.end; rec = !!s.rec; plotTo(Math.floor(clock)); } else { S = null; clock = 0; play = false; rec = false; }
      layout(); scene(); dirty = true;
    },
    dispose() {},
  };
  return I;
};

L.sim("cook", (X, mode, sub) => (M[mode] || M.prep)(X, sub));
})();
