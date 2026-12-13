/* surgalt.mn — лабораторийн хөдөлгүүр «hyd»: усны барилга, байгууламж (их сургуулийн гидротехник / ус хангамжийн хөтөлбөр).
   static — Гидростатик: квадрант багаж (Armfield F1-12 төрлийн) — хэсэгчлэн/бүрэн живсэн тэгш өнцөгт гадаргуу дээрх даралтын төв,
            туршилтын h″ = mgL/F ба онолын h″-ийг харьцуулах; хөвөх понтон (F1-14) — шилжих (жокей) жин, хазайлтын өнцөг → GM,
            KB + BM − KG онолын утга, ханан хажуут томьёогоор том өнцгийн тэнцвэр, сөрөг GM үеийн «лолл»
   flume  — Налуу шилэн суваг: насос, зарцуулалт хэмжигч, шлюзийн хаалга, сүүлийн хаалт (хурц ирмэгтэй ус хаялга), цэгэн хэмжигч;
            стандарт алхмын аргаар гадаргуун профайл (GVF), гидравлик үсрэлтийн байрлал ба харилцан гүн, энергийн алдагдал,
            критик гүн, жигд урсгалаас Маннингийн n, хувийн энергийн диаграм
   dam    — Бетон гравитацийн далан: усан сан, доод бьеф, дэд даралт (дренажийн үр ашиг), лайдан, мөсний ачаалал, псевдо-статик газар
            хөдлөлт (Вестергаард); хүч, тэнцүү үйлчлэгчийн шугам, хөмрөлт/гулсалтын нөөцийн коэффициент, суурийн даралт, дунд гуравны шалгуур;
            FS < 1 үед эвдрэлийн хөдөлгөөнт дүрслэл; FS — усны түвшний график
   spill  — Огее ус халиагуур (WES профайл, 3 хаалттай): Q = C·Lₑ·H^1.5, хаалтын доорх урсгал, налуу хурдан урсгалын суваг (chute) → USBR энерги
            сааруулагч (I/II/III) дахь гидравлик үсрэлт, доод бьефийн тохирол, кавитацийн индекс (УБ 1350 м-ийн агаарын даралт), энергийн шингээлт
   field  — Голын хэсэг дэх 2D урсгал: D2Q9 торон Больцманы арга (BGK + Смагоринский) + лог хуулийн ёроолын үрэлт c_f(k_s, h), гүүрийн тулгуур / далан хашлага /
            нарийсал; хурдны өнгөт зураглал, урсгалын зураас; сэнстэй хурд хэмжигч (v = a + b·N) — логарифм хууль u = (u* / κ)·ln(z/z₀),
            дундаж хэсгийн аргаар зарцуулалт
   sed    — Хурдас: тунах багана (Стокс, Фергюсон–Черч, температураас хамаарах зуурамтгай чанар), элсэн ёроолтой суваг (Шилдсийн параметр,
            Соулсби–Уайтхаусын критик утга, ёроолын хэлбэр — долгион/манхан, Мейер-Петер–Мюллер), усан сангийн лайдан (Брюний муруй, ашиглалтын хугацаа)
   Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм. Кадр бүрд геометр/материал/текстур үүсгэхгүй; канвасыг зөвхөн өөрчлөлтийн үед зурна. */
(() => {
"use strict";
const SG = window.SGLab; if (!SG) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180, G = 9.81;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => (Number.isFinite(v) ? v : d);
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const nf = (v, d = 1) => (Number.isFinite(v) ? (+v).toFixed(d).replace(/^-(?=.*[1-9])/, "−").replace(/^-/, "") : "—");
const sp = (v, d = 0) => { if (!Number.isFinite(v)) return "—"; const s = Math.abs(v).toFixed(d), [i, f] = s.split("."); return (v < 0 && +s !== 0 ? "−" : "") + i.replace(/\B(?=(\d{3})+$)/g, " ") + (f ? "." + f : ""); };
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv, np) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; if (np) { t.generateMipmaps = false; t.minFilter = T.LinearFilter; } else t.anisotropy = 4; return t; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0, flatShading: !!o.flat });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; return m;
};
const basic = (X, o = {}) => { const tr = o.op != null || !!o.tr; return new T.MeshBasicMaterial({ color: X.col(o.c || "#ffffff"), map: o.map || null, transparent: tr, opacity: o.op ?? 1, side: o.side ? T.DoubleSide : T.FrontSide, depthWrite: !tr, toneMapped: false }); };
const mesh = (geo, m) => new T.Mesh(geo, m);
const bgeo = (w, h, d, x = 0, y = 0, z = 0) => { const g = new T.BoxGeometry(w, h, d); g.translate(x, y, z); return g; }; // төвтэй хайрцаг
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function txt(c, s, x, y, o = {}) { c.font = o.f || F(14); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; if (o.halo) { c.strokeStyle = o.halo; c.lineWidth = o.hw || 4; c.lineJoin = "round"; c.strokeText(s, x, y); } c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function line(c, x1, y1, x2, y2, w, col, dash) { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.lineWidth = w; c.strokeStyle = col; c.setLineDash(dash || []); c.stroke(); c.setLineDash([]); }
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
const rng = (s) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const gauss = (R) => { let u = 0, v = 0; while (!u) u = R(); while (!v) v = R(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v); };
const hex2rgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
function lut(stops) {
  const a = new Uint8Array(768);
  for (let i = 0; i < 256; i++) { const t = i / 255; let k = 0; while (k < stops.length - 2 && t > stops[k + 1][0]) k++;
    const [t0, c0] = stops[k], [t1, c1] = stops[k + 1], f = clamp((t - t0) / ((t1 - t0) || 1), 0, 1), A = hex2rgb(c0), B = hex2rgb(c1);
    for (let j = 0; j < 3; j++) a[i * 3 + j] = Math.round(A[j] + (B[j] - A[j]) * f); }
  return a;
}
const lutCss = (lt, t) => { const i = clamp(Math.round(t * 255), 0, 255) * 3; return `rgb(${lt[i]},${lt[i + 1]},${lt[i + 2]})`; };
// Усны физик шинж: нягт (Тизен), динамик зуурамтгай чанар (Фогель), °C
const rhoW = (t) => 1000 * (1 - (t + 288.9414) / (508929.2 * (t + 68.12963)) * (t - 3.9863) ** 2);
const muW = (t) => 2.414e-5 * 10 ** (247.8 / (t + 273.15 - 140));
// Сум: локал +y тэнхлэгийн дагуу, урт len (кадр бүрд зөвхөн scale/position өөрчилнө)
function arrow(X, c, r = 0.035, m) {
  const g = new T.Group(), mm = m || own(X, c, { r: 0.4 });
  const sh = mesh(new T.CylinderGeometry(r, r, 1, 10).translate(0, 0.5, 0), mm), hd = mesh(new T.ConeGeometry(r * 2.6, r * 7, 14).translate(0, r * 3.5, 0), mm);
  g.add(sh, hd);
  return { g, mat: mm, set(len) { len = Math.abs(len); g.visible = len > 1e-3; if (!g.visible) return; const hl = Math.min(r * 7, len * 0.5); sh.scale.y = Math.max(1e-4, len - hl); hd.position.y = len - hl; hd.scale.setScalar(hl / (r * 7)); } };
}
// Онолын шугам(ууд) + цэгэн хэмжилт: цэг бүрийг тусдаа (нэрлэгдээгүй) цуваа болгож зурна → шугамгүй цэг
function chartMix(X, cfg, lines, pts) {
  const ser = [], dat = [];
  for (const l of lines) { ser.push({ n: l.n, c: l.c }); dat.push(l.pts); }
  for (const p of pts) p.pts.forEach((q, i) => { ser.push({ n: i ? "" : p.n, c: p.c }); dat.push([q]); });
  X.chartCfg(Object.assign({ lines: [], xr: undefined, yr: undefined, logy: false, fit: false }, cfg, { series: ser, type: "line" }));
  dat.forEach((d, i) => X.plotSet(i, d));
}
// Хуваарьтай хэмжүүрийн канвас (босоо): from..to утга, мм
function scaleTex(X, w, h, from, to, every, lab, o = {}) {
  const [cv, c] = canvas(w, h); c.fillStyle = o.bg || "#f8fafc"; c.fillRect(0, 0, w, h);
  const n = Math.round((to - from) / every);
  for (let i = 0; i <= n; i++) { const v = from + i * every, y = h - 6 - (h - 12) * i / n, big = Math.round(v) % (every * 10) === 0, mid = Math.round(v) % (every * 5) === 0;
    line(c, 0, y, big ? w * 0.5 : mid ? w * 0.36 : w * 0.22, y, big ? 2 : 1, "#0f172a");
    if (big && lab) txt(c, String(Math.round(v)), w * 0.56, y, { f: F(o.fs || 15, 800) }); }
  return ctex(cv);
}

const MODES = {};

/* ======================= static — гидростатик: даралтын төв, метацентр ======================= */
MODES.static = (X) => {
  // Квадрант (F1-12): R1 = 100 мм, R2 = 200 мм, тэгш өнцөгт гадаргуу B × D = 75 × 100 мм, жингийн дэгээ хүртэл L = 275 мм
  const R1 = 0.1, R2 = 0.2, BQ = 0.075, DQ = 0.1, HQ = 0.2, LA = 0.275;
  const PX = -3.2, PY = 3.0, FB = PY - R2 * 10, TF = 0.45, LMAX = 2.35; // тэнхлэг (дм), гадаргуун ёроол, савны ёроол, усны дээд түвшин (ёроолоос)
  const FLU = { w20: ["Ус, 20 °C", rhoW(20)], w4: ["Ус, 4 °C", rhoW(4)], sea: ["Далайн ус (35 ‰)", 1025], gly: ["Глицерины 30 % уусмал", 1073] };
  // Понтон (F1-14): 350 × 200 мм, их бие + шон 1.9 кг (KG 60 мм), шонгийн тохируулах жин 0.4 кг, жокей 0.2 кг (KG 85 мм)
  const LP = 0.35, BP = 0.2, WH = 1.9, KGH = 0.06, WA = 0.4, WJ = 0.2, KGJ = 0.085, WP = WH + WA + WJ, KR = 0.085, HULL = 0.075;
  const PCX = 4.0, WLY = 1.45; // понтоны төв, савны усны түвшин (дм)
  const st = { part: "q", lev: 0, fill: 0, tgt: null, zero: false, cw: 0, phi: 0, phiV: 0, th: 0, thV: 0, pend: false, rowsQ: [], rowsP: [], R: rng(7), seq: 0, g: gate(8), lastD: -1 };
  const I = {};

  /* ---- физик ---- */
  const rho = () => (FLU[X.p.fl] || FLU.w20)[1];
  const dep = () => Math.max(0, (TF + st.lev - FB) / 10); // гадаргуун ёроолоос дээш усны гүн, м
  function force(d) { const r = rho(); if (d <= 0) return 0; return d <= DQ ? r * G * BQ * d * d / 2 : r * G * BQ * DQ * (d - DQ / 2); }
  function hpp(d) { if (d <= 0) return HQ; if (d <= DQ) return HQ - d / 3; const c = d - DQ / 2; return (DQ * DQ / 12 + c * c) / c + HQ - d; }
  const Mw = (d) => force(d) * hpp(d);
  const Mm = () => (+X.p.m / 1000) * G * LA;
  const Merr = () => 0.03 * (1 - st.cw);
  function dBal() { const M = Mm(); if (M <= 0) return 0; if (Mw(LMAX / 10 + (TF - FB) / 10) < M) return null; let a = 0, b = 0.19; for (let i = 0; i < 50; i++) { const m = (a + b) / 2; if (Mw(m) < M) a = m; else b = m; } return (a + b) / 2; }
  const ya = () => +X.p.ya / 1000;
  const KG = () => (WH * KGH + WA * ya() + WJ * KGJ) / WP;
  const draft = () => WP / (rho() * LP * BP);
  const BMv = () => BP * BP / (12 * draft());
  const GM = () => draft() / 2 + BMv() - KG();
  const GZ = (t) => Math.sin(t) * (GM() + 0.5 * BMv() * Math.tan(t) ** 2); // ханан хажуут томьёо
  function thEq(xj) { // тогтвортой тэнцвэрийн өнцөг (жижиг өнцгөөс эхлэн)
    const f = (t) => WP * GZ(t) - WJ * xj * Math.cos(t), gm = GM();
    if (gm > 1e-4) { let a = -0.6, b = 0.6; for (let i = 0; i < 60; i++) { const m = (a + b) / 2; if (f(m) > 0) b = m; else a = m; } return (a + b) / 2; }
    const lo = Math.atan(Math.sqrt(Math.max(0, -2 * gm / BMv()))), s = xj >= 0 ? 1 : -1; let a = s * lo * 0.999, b = s * 0.6;
    if (Math.abs(xj) < 1e-9) return lo; for (let i = 0; i < 60; i++) { const m = (a + b) / 2; if ((f(m) > 0) === (s > 0)) b = m; else a = m; } return (a + b) / 2;
  }

  /* ---- 3D: квадрант багаж ---- */
  const glass = X.glass(), steel = own(X, "#9aa3ae", { m: 0.75, r: 0.3 }), dark = own(X, "#1f2937", { r: 0.45 }), waterM = own(X, "#1f74c4", { op: 0.68, r: 0.08 });
  X.add(X.rbox(3.6, 0.3, 2.1, 0.06, "#334155", { r: 0.6 }), -4.0, 0, 0); // суурь хавтан
  const tg = new T.Group(); X.add(tg, 0, 0, 0);
  [[-4.0, TF - 0.075, 0, 3.2, 0.15, 1.7, dark], [-5.575, 1.65, 0, 0.05, 2.4, 1.7, glass], [-2.425, 1.65, 0, 0.05, 2.4, 1.7, glass], [-4.0, 1.65, -0.825, 3.2, 2.4, 0.05, glass], [-4.0, 1.65, 0.825, 3.2, 2.4, 0.05, glass]]
    .forEach(([x, y, z, w, h, d, m]) => { const b = mesh(bgeo(w, h, d), m); b.position.set(x, y, z); if (m === glass) b.renderOrder = 2; tg.add(b); });
  const rim = own(X, "#475569", { r: 0.5 });
  [[-4.0, 2.86, -0.825, 3.25, 0.05, 0.09], [-4.0, 2.86, 0.825, 3.25, 0.05, 0.09], [-5.575, 2.86, 0, 0.09, 0.05, 1.7], [-2.425, 2.86, 0, 0.09, 0.05, 1.7]].forEach(([x, y, z, w, h, d]) => { const b = mesh(bgeo(w, h, d), rim); b.position.set(x, y, z); tg.add(b); });
  X.tag(tg.children[1], "Шилэн сав (гидростатикийн багаж) — дотор хэмжээ 300 × 160 мм");
  const water = mesh(bgeo(3.1, 1, 1.6, 0, 0.5, 0), waterM); water.position.set(-4.0, TF, 0); water.renderOrder = 1; X.g.add(water);
  // тулгуур ба тэнхлэг
  [-0.825, 0.825].forEach((z) => { const p = mesh(bgeo(0.22, 0.26, 0.12, 0, 0.13, 0), steel); p.position.set(PX, 2.885, z); X.g.add(p); });
  const pin = mesh(new T.CylinderGeometry(0.035, 0.035, 1.78, 12).rotateX(Math.PI / 2), steel); pin.position.set(PX, PY, 0); X.g.add(pin);
  // дүүжин гар (тэнхлэгийг тойрон эргэнэ)
  const beam = new T.Group(); X.add(beam, PX, PY, 0);
  const qs = new T.Shape(); qs.moveTo(-2, 0); qs.absarc(0, 0, 2, Math.PI, 1.5 * Math.PI, false); qs.lineTo(0, -1); qs.absarc(0, 0, 1, 1.5 * Math.PI, Math.PI, true); qs.lineTo(-2, 0);
  const quad = mesh(new T.ExtrudeGeometry(qs, { depth: 0.75, bevelEnabled: false, curveSegments: 28 }).translate(0, 0, -0.375), own(X, "#273548", { r: 0.3 })); beam.add(quad);
  X.tag(quad, "Квадрант: дотор R₁ = 100 мм, гадна R₂ = 200 мм — муруй гадаргуунуудын даралт тэнхлэгээр дайрч өнгөрөх тул моментгүй");
  const face = mesh(bgeo(0.012, 1.0, 0.75, 0.006, -1.5, 0), own(X, "#f59e0b", { r: 0.4 })); beam.add(face);
  X.tag(face, "Тэгш өнцөгт босоо гадаргуу B × D = 75 × 100 мм — зөвхөн энэ гадаргуун даралт момент үүсгэнэ");
  const qsc = mesh(new T.PlaneGeometry(0.3, 2.0), new T.MeshBasicMaterial({ map: scaleTex(X, 64, 420, 0, 200, 2, true, { fs: 13 }), toneMapped: false })); qsc.position.set(-2.72, FB + 1.0, 0.853); X.g.add(qsc);
  X.tag(qsc, "Хуваарь: гадаргуун ёроолоос дээш усны гүн d, мм (0 = квадрантын тэгш гадаргуун доод ирмэг)");
  const arm = mesh(bgeo(4.6, 0.11, 0.12, -0.55, 0.0, 0), own(X, "#cbd5e1", { m: 0.6, r: 0.3 })); beam.add(arm);
  const hub = mesh(new T.CylinderGeometry(0.11, 0.11, 0.2, 18).rotateX(Math.PI / 2), steel); beam.add(hub);
  const rod = mesh(new T.CylinderGeometry(0.022, 0.022, 1.25, 8).translate(0, 0.625, 0), steel); rod.rotation.z = -Math.PI / 2; rod.position.set(0.45, 0.0, 0); beam.add(rod);
  const cwt = mesh(new T.CylinderGeometry(0.17, 0.17, 0.34, 20).rotateZ(Math.PI / 2), own(X, "#64748b", { m: 0.7, r: 0.35 })); beam.add(cwt);
  X.tag(cwt, "Тэнцвэржүүлэгч (эсрэг) жин — хоосон саванд гарыг хэвтээ болгоно", () => I.onAction("zero"));
  const ptr = mesh(bgeo(0.3, 0.04, 0.04, 0.15, 0, 0), own(X, "#dc2626", { r: 0.4 })); ptr.position.set(1.72, 0, 0.09); beam.add(ptr);
  const hook = new T.Group(); hook.position.set(-LA * 10, 0, 0); beam.add(hook);
  const hrod = mesh(new T.CylinderGeometry(0.018, 0.018, 1.5, 8).translate(0, -0.75, 0), steel); hook.add(hrod);
  const pan = mesh(new T.CylinderGeometry(0.27, 0.27, 0.04, 26), steel); pan.position.y = -1.5; hook.add(pan);
  X.tag(pan, "Жингийн дэгээ (L = 275 мм) — дарж 50 г нэмнэ", () => X.setParam("m", Math.min(500, +X.p.m + 50)) || I.onParam("m"));
  const disc50 = own(X, "#b45309", { m: 0.7, r: 0.3 }), disc10 = own(X, "#d4a017", { m: 0.7, r: 0.3 }), discs = [];
  for (let i = 0; i < 14; i++) { const big = i < 10, dsk = mesh(new T.CylinderGeometry(big ? 0.24 : 0.2, big ? 0.24 : 0.2, big ? 0.075 : 0.04, 24), big ? disc50 : disc10); dsk.visible = false; hook.add(dsk); discs.push(dsk); }
  // түвшний заагч ба ус нийлүүлэх хоолой, гаргах хавхлага
  X.add(X.box(0.1, 3.3, 0.1, "#475569"), PX + 2.2, 0, 0.09);
  const zmk = mesh(bgeo(0.14, 0.03, 0.03), own(X, "#16a34a", { r: 0.4 })); zmk.position.set(PX + 2.07, PY, 0.16); X.g.add(zmk);
  X.add(X.cyl(0.05, 0.05, 3.25, "#64748b", { m: 0.5 }), -2.05, 0, -0.55);
  const tap = X.tube([[-2.05, 3.2, -0.55], [-2.2, 3.35, -0.5], [-2.55, 3.2, -0.45], [-2.6, 3.05, -0.45]], 0.045, "#2563eb"); X.g.add(tap);
  const sm = own(X, "#7cc0f5", { op: 0.7, r: 0.1 });
  const inflow = mesh(new T.CylinderGeometry(0.03, 0.03, 1, 8).translate(0, -0.5, 0), sm); inflow.position.set(-2.6, 3.02, -0.45); inflow.visible = false; X.g.add(inflow);
  const valve = mesh(new T.CylinderGeometry(0.06, 0.06, 0.3, 12).rotateZ(Math.PI / 2), steel); valve.position.set(-2.25, 0.42, 0.55); X.g.add(valve);
  const vh = mesh(bgeo(0.04, 0.22, 0.04, 0, 0.11, 0), own(X, "#dc2626", { r: 0.5 })); vh.position.set(-2.2, 0.47, 0.55); X.g.add(vh);
  X.tag(vh, "Гаргах хавхлага (усыг бага багаар гаргана)");
  const outflow = mesh(new T.CylinderGeometry(0.025, 0.025, 1, 8).translate(0, -0.5, 0), sm); outflow.position.set(-2.0, 0.42, 0.55); outflow.scale.y = 0.27; outflow.visible = false; X.g.add(outflow);
  X.add(X.cyl(0.32, 0.28, 0.12, "#e2e8f0", { r: 0.5 }), -1.8, 0, 0.6);
  // даралтын эпюр (8 сум) ба даралтын төв
  const parr = [], pM = own(X, "#0ea5e9", { r: 0.4 });
  for (let i = 0; i < 8; i++) { const a = arrow(X, "", 0.018, pM); a.g.rotation.z = Math.PI / 2; beam.add(a.g); parr.push(a); }
  const cp = mesh(new T.SphereGeometry(0.06, 14, 10), own(X, "#dc2626", { r: 0.3, e: "#7f1d1d", ei: 0.4 })); beam.add(cp);
  const lbCP = X.label("Даралтын төв", cp);

  /* ---- 3D: понтон ---- */
  X.add(X.rbox(6.2, 0.12, 4.6, 0.05, "#334155", { r: 0.6 }), PCX, 0, 0);
  const pt = new T.Group(); X.add(pt, 0, 0, 0);
  [[PCX, 0.17, 0, 6.0, 0.1, 4.4, dark], [PCX - 2.975, 1.15, 0, 0.05, 1.9, 4.4, glass], [PCX + 2.975, 1.15, 0, 0.05, 1.9, 4.4, glass], [PCX, 1.15, -2.175, 6.0, 1.9, 0.05, glass], [PCX, 1.15, 2.175, 6.0, 1.9, 0.05, glass]]
    .forEach(([x, y, z, w, h, d, m]) => { const b = mesh(bgeo(w, h, d), m); b.position.set(x, y, z); if (m === glass) b.renderOrder = 2; pt.add(b); });
  const pw = mesh(bgeo(5.9, WLY - 0.22, 4.3, 0, (WLY - 0.22) / 2, 0), waterM); pw.position.set(PCX, 0.22, 0); pw.renderOrder = 1; X.g.add(pw);
  const pon = new T.Group(); X.add(pon, PCX, WLY, 0);
  const ponM = own(X, "#e5e7eb", { r: 0.45 });
  const hull = mesh(bgeo(2.0, HULL * 10, 3.5, 0, 0, 0), ponM); pon.add(hull);
  X.tag(hull, "Понтон 350 × 200 мм — их бие + шон 1.9 кг; нийт масс W = 2.5 кг");
  const deckY = () => -draft() * 10 + HULL * 10;
  const mast = mesh(bgeo(0.12, 3.8, 0.12, 0, 1.9, 0), own(X, "#94a3b8", { m: 0.5, r: 0.35 })); pon.add(mast);
  const aw = mesh(bgeo(0.36, 0.22, 0.3), own(X, "#b45309", { m: 0.6, r: 0.35 })); pon.add(aw);
  X.tag(aw, "Шонгийн тохируулах жин 0.4 кг — өндрөөр нь хүндийн төвийг (KG) өөрчилнө");
  const bar = mesh(bgeo(1.9, 0.06, 0.12), steel); pon.add(bar);
  const jk = mesh(bgeo(0.26, 0.2, 0.3), own(X, "#2563eb", { m: 0.4, r: 0.35 })); pon.add(jk);
  X.tag(jk, "Шилжих (жокей) жин w = 0.2 кг — хөндлөн байрлал xⱼ");
  const sc2 = (() => { const [cv, c] = canvas(512, 128); c.fillStyle = "#f8fafc"; c.fillRect(0, 0, 512, 128);
    for (let a = -13; a <= 13; a++) { const x = 256 + Math.tan(a * D2R) * 3.2 * 512 / 1.7, big = a % 5 === 0; line(c, x, 0, x, big ? 60 : 34, big ? 3 : 1.5, "#0f172a"); if (big) txt(c, String(a) + "°", x, 92, { f: F(26, 800), a: "center" }); }
    return mesh(new T.PlaneGeometry(1.7, 0.42), new T.MeshBasicMaterial({ map: ctex(cv), toneMapped: false })); })();
  pon.add(sc2); X.tag(sc2, "Хазайлтын хуваарь (°) — туйвангийн утас уншина");
  const plumb = new T.Group(); pon.add(plumb);
  const pl = mesh(new T.CylinderGeometry(0.008, 0.008, 3.2, 6).translate(0, -1.6, 0), basic(X, { c: "#111827" })); plumb.add(pl);
  const bob = mesh(new T.ConeGeometry(0.05, 0.14, 12).rotateX(Math.PI), own(X, "#b45309", { m: 0.7 })); bob.position.y = -3.25; plumb.add(bob);
  const brk = mesh(bgeo(0.06, 0.06, 0.12, 0, 0, 0.06), steel); pon.add(brk);
  const lbTh = X.label("", [PCX + 1.9, WLY + 3.4, 0]);
  const lbQ = X.label("Квадрант", [PX - 1.2, 3.55, 0]), lbP = X.label("Понтон", [PCX - 1.6, WLY + 0.9, 1.6]);
  const lbM = X.label("", [PX - LA * 10, 0.95, 0.4]);
  function placePon() {
    const dy = -draft() * 10, dk = dy + HULL * 10;
    hull.position.y = dy + HULL * 5; mast.position.y = dk; aw.position.set(0, dy + ya() * 10, 0);
    bar.position.set(0, dk + 0.03, 0.45); jk.position.set(+X.p.xj / 100, dk + 0.16, 0.45);
    sc2.position.set(0, dk + 0.6, 0.065); plumb.position.set(0, dk + 3.72, 0.14); brk.position.set(0, dk + 3.72, 0.03);
  }

  /* ---- харагдац ---- */
  function placeQ() {
    const lv = st.lev, yw = TF + lv; water.scale.y = Math.max(0.001, lv); water.visible = lv > 0.005;
    const m = +X.p.m, n50 = Math.min(10, Math.floor(m / 50)), n10 = Math.round((m - n50 * 50) / 10); let y = -1.48;
    discs.forEach((d, i) => { const on = i < 10 ? i < n50 : i - 10 < n10; d.visible = on; if (on) { const h = i < 10 ? 0.075 : 0.04; d.position.y = y + h / 2; y += h + 0.004; } });
    const d = dep(), dd = Math.min(d, DQ) * 10, pmax = rho() * G * 0.19;
    parr.forEach((a, i) => { const yl = -2 + dd * (i + 0.5) / 8, hw = (yw - (PY + yl)) / 10, p = rho() * G * Math.max(0, hw), len = d > 0 ? p / pmax * 0.62 : 0;
      a.set(len); a.g.position.set(0.02 + len, yl, 0.2); });
    const hp = hpp(d); cp.visible = d > 0.002; cp.position.set(0.03, -hp * 10, 0.38); lbCP.show(cp.visible && st.part === "q");
    cwt.position.set(lerp(1.42, 1.1, st.cw), 0, 0);
    setL(lbM, `${m} г`);
  }

  /* ---- график, хүснэгт ---- */
  const COLQ = ["Шингэн", "m, г", "d, мм", "F, Н", "h″ туршилт, мм", "h″ онол, мм", "Алдаа, %", "Байдал"];
  const COLP = ["y жин, мм", "xⱼ, мм", "θ, °", "GM туршилт, мм", "GM онол, мм", "KG, мм"];
  function chartQ() {
    const th = []; for (let d = 4; d <= 180; d += 8) th.push([d, +(hpp(d / 1000) * 1000).toFixed(2)]);
    const ex = st.rowsQ.filter((r) => r.fl === X.p.fl).map((r) => [r.d, r.he]);
    chartMix(X, { x: "Усны гүн d, мм", y: "Даралтын төвийн зай h″, мм", xr: [0, 180], yr: [140, 205], lines: [{ x: 100, n: "d = D (бүрэн живнэ)", c: "#64748b" }] },
      [{ n: "Онол", c: "#2563eb", pts: th }], [{ n: "Туршилт", c: "#e11d48", pts: ex }]);
  }
  function chartP() {
    const th = []; for (let x = -80; x <= 80.1; x += 10) th.push([x, +(thEq(x / 1000) / D2R).toFixed(3)]);
    const ex = st.rowsP.filter((r) => r.y === +X.p.ya).map((r) => [r.x, r.t]);
    const fit = ex.length >= 2 ? X.linfit(ex.map(([x, t]) => [x, Math.tan(t * D2R)])) : null, fl = [];
    if (fit) for (const x of [-80, 80]) fl.push([x, Math.atan(fit.a * x + fit.b) / D2R]);
    chartMix(X, { x: "Жокей жингийн байрлал xⱼ, мм", y: "Хазайлтын өнцөг θ, °", xr: [-80, 80], lines: [{ y: 0, c: "#94a3b8" }] },
      [{ n: `Онол (GM = ${nf(GM() * 1000, 1)} мм)`, c: "#2563eb", pts: th }].concat(fit ? [{ n: "Тохируулга", c: "#0f172a", pts: fl }] : []), [{ n: "Туршилт", c: "#e11d48", pts: ex }]);
    return fit;
  }
  function showRows() {
    X.clearRows(); I.cols = st.part === "q" ? COLQ : COLP;
    if (st.part === "q") st.rowsQ.forEach((r) => X.row(r.cells)); else st.rowsP.forEach((r) => X.row(r.cells));
  }
  function setPart(p, look) {
    if (st.part === p && !look) return; st.part = p; if (X.p.part !== p) X.setParam("part", p);
    showRows(); p === "q" ? chartQ() : chartP();
    if (look) X.look(p === "q" ? [-3.4, 1.9, 0] : [PCX, 2.9, 0], 11.5);
    lbCP.show(p === "q" && cp.visible);
  }

  /* ---- үйлдэл ---- */
  function recQ() {
    if (!st.zero) { X.note("Эхлээд хоосон саванд эсрэг жингээр гарыг тэгшилнэ үү (1-р алхам)", true); return; }
    if (+X.p.m <= 0) { X.note("Жингийн дэгээнд жин тавина уу", true); return; }
    if (Math.abs(st.phi) > 0.35 || Math.abs(st.phiV) > 0.6) { X.note(`Гар тэнцвэржээгүй байна (хазайлт ${nf(st.phi, 2)}°) — ус нэмж/гаргаж заагчийг 0 тэмдэгт тааруулна уу`, true); return; }
    const d = dep(), dm = Math.max(0.5, d * 1000 + gauss(st.R) * 0.3), F0 = force(dm / 1000), he = (+X.p.m / 1000) * G * LA / F0 * 1000, ht = hpp(dm / 1000) * 1000, err = (he - ht) / ht * 100;
    const cells = [FLU[X.p.fl][0], String(+X.p.m), nf(dm, 1), nf(F0, 3), nf(he, 1), nf(ht, 1), nf(err, 2), dm / 1000 <= DQ ? "хэсэгчлэн" : "бүрэн"];
    st.rowsQ.push({ fl: X.p.fl, d: +dm.toFixed(1), he: +he.toFixed(2), err, cells }); X.row(cells); chartQ(); X.step(3);
    if (st.rowsQ.some((r) => r.d <= 100) && st.rowsQ.some((r) => r.d > 100)) X.step(4);
    const n = st.rowsQ.length, me = st.rowsQ.reduce((s, r) => s + Math.abs(r.err), 0) / n;
    X.result(`Квадрант: ${n} хэмжилт. Сүүлийнх m = ${X.p.m} г, d = ${nf(dm, 1)} мм (${dm <= 100 ? "хэсэгчлэн" : "бүрэн"} живсэн): F = ${nf(F0, 3)} Н, h″<sub>туршилт</sub> = ${nf(he, 1)} мм, h″<sub>онол</sub> = ${nf(ht, 1)} мм. Дундаж үнэмлэхүй алдаа <b>${nf(me, 2)} %</b> — ${me < 2 ? "онол туршилттай сайн тохирч байна" : "алдаа их: гарыг илүү нарийн тэнцвэржүүлнэ үү"}. Жин нэмэгдэх тусам h″ багасаж d = D-ээс хойш ${"≈"}${nf(hpp(0.16) * 1000, 0)} мм руу ойртоно.`);
  }
  function recP() {
    if (Math.abs(st.thV) > 0.004) { if (!st.pend) X.note("Понтон савлаж байна — тогтмолжмогц автоматаар бүртгэнэ"); st.pend = true; return; }
    st.pend = false;
    const t = st.th / D2R + gauss(st.R) * 0.12, xj = +X.p.xj, gt = GM() * 1000;
    const ge = Math.abs(xj) > 4 && Math.abs(t) > 0.2 ? WJ * xj / (WP * Math.tan(t * D2R)) : NaN;
    const cells = [String(+X.p.ya), String(xj), nf(t, 2), Number.isFinite(ge) ? nf(ge, 1) : "—", nf(gt, 1), nf(KG() * 1000, 1)];
    st.rowsP.push({ y: +X.p.ya, x: xj, t: +t.toFixed(3), cells }); X.row(cells); const fit = chartP(); X.step(5);
    const fe = fit && Math.abs(fit.a) > 1e-7 ? WJ / (WP * fit.a) : NaN, ys = new Set(st.rowsP.map((r) => r.y)).size;
    if (ys >= 2) X.step(6);
    X.result(`Понтон (y = ${X.p.ya} мм, KG = ${nf(KG() * 1000, 1)} мм): θ = ${nf(t, 2)}° (xⱼ = ${xj} мм). ${Number.isFinite(fe) ? `tanθ–xⱼ налуугаас <b>GM = w/(W·dtanθ/dxⱼ) = ${nf(fe, 1)} мм</b>, ` : "GM-ийг тодорхойлохын тулд хэд хэдэн xⱼ дээр хэмжинэ үү; "}онол: KB + BM − KG = ${nf(draft() * 500, 1)} + ${nf(BMv() * 1000, 1)} − ${nf(KG() * 1000, 1)} = <b>${nf(gt, 1)} мм</b>${gt <= 0 ? " — <b>тогтворгүй</b> (сөрөг GM: понтон «лолл» өнцгөөр хазайна)" : gt < 10 ? " — тогтворжилт бага" : " — тогтвортой"}.`);
  }

  Object.assign(I, {
    title: "Гидростатик: усны даралтын төв ба хөвөх биеийн метацентр",
    goal: "Квадрант багажаар хэсэгчлэн ба бүрэн живсэн <b>тэгш өнцөгт босоо гадаргуу</b> дээрх гидростатик даралтын хүч F ба <b>даралтын төвийн байрлал h″</b>-ийг туршилтаар тодорхойлж онолтой харьцуулах; хөвөх понтоны шилжих жингээр хазайлтын өнцгийг хэмжиж <b>метацентрийн өндөр GM</b>-ийг олох, хүндийн төвийн өндрөөс тогтворжилт хэрхэн хамаарахыг судлах.",
    kit: ["Гидростатикийн багаж (F1-12): шилэн сав, квадрант R₁ = 100 / R₂ = 200 мм, B × D = 75 × 100 мм", "Дүүжин гар, мэсэн тулгуур, тэнцвэржүүлэгч жин, жингийн дэгээ (L = 275 мм)", "Жингийн иж бүрдэл: 10 × 50 г, 4 × 10 г", "Ус нийлүүлэх хоолой, гаргах хавхлага", "Метацентрийн понтон (F1-14): 350 × 200 мм, шон, тохируулах жин 0.4 кг, жокей 0.2 кг, туйван ба хуваарь", "Усан сав 600 × 440 мм, термометр"],
    theory: `<p><b>Хэсэгчлэн живсэн</b> (d ≤ D): F = ρgB·d²/2, &nbsp; h″ = H − d/3, &nbsp; H = R₂ = 200 мм — тэнхлэгээс гадаргуун ёроол хүртэл.</p>
<p><b>Бүрэн живсэн</b> (d &gt; D): F = ρgBD·(d − D/2), &nbsp; h″ = [D²/12 + (d − D/2)²] / (d − D/2) + H − d.</p>
<p><b>Тэнцвэр:</b> m·g·L = F·h″ &nbsp;⇒&nbsp; h″<sub>туршилт</sub> = mL / (ρB·d²/2) эсвэл mL / (ρBD(d − D/2)). Муруй гадаргуунуудын даралт тэнхлэгийг дайрах тул момент үүсгэхгүй. Даралтын төв нь талбайн хүндийн төвөөс I<sub>c</sub>/(A·h<sub>c</sub>)-ээр доор байна.</p>
<p><b>Метацентр:</b> ус шахалт V = W/(ρ·L·B), суулт T = V/(L·B), KB = T/2, BM = I/V = B²/(12T), KG = Σmᵢzᵢ / W, &nbsp; <b>GM = KB + BM − KG</b>. Жокей жин xⱼ-ээр шилжихэд: w·xⱼ = W·GM·tanθ ⇒ GM = w·xⱼ / (W·tanθ). Том өнцөгт (ханан хажуут): GZ = sinθ·(GM + ½BM·tan²θ). GM &lt; 0 бол тэгш байрлал тогтворгүй, бие tanθ<sub>л</sub> = √(−2GM/BM) «лолл» өнцгөөр хазайна. Хэлбэлзлийн үе T ≈ 2πk/√(g·GM).</p>`,
    safety: "Савыг ирмэгээр нь хэт дүүргэхгүй (тэнхлэг хүртэл усгүй байх), шилэн савыг цохихгүй. Жинг дэгээнд болгоомжтой тавьж, гарыг тулгуурын хязгаарлагчид хүчтэй цохиулахгүй. Асгарсан усыг шалнаас даруй арчина (хальтиргаа). Цахилгаан багаж байхгүй ч усыг цахилгааны залгуураас хол байлгана.",
    steps: ["Хоосон саванд эсрэг жингээр дүүжин гарыг хэвтээ болгох (тэгшлэх)", "Жингийн дэгээнд жин тавих (жишээ нь 50 г)", "Ус нэмж/гаргаж гарыг дахин хэвтээ болгох (заагч 0 тэмдэгт)", "Квадрантын хуваариас d-г уншиж бүртгэх", "Хэсэгчлэн (d ≤ 100 мм) ба бүрэн живсэн (d > 100 мм) тохиолдлыг хоёуланг хэмжих", "Понтон: тохируулах жинг өндөрт тавьж жокей жинг хэд хэдэн xⱼ-д шилжүүлэн θ-г бүртгэх", "Тохируулах жингийн өөр өндөрт давтаж GM-ийн хамаарлыг дүгнэх"],
    params: [
      { k: "part", n: "Туршилт", opts: [["q", "Квадрант — даралтын төв"], ["p", "Понтон — метацентрийн өндөр"]], v: "q" },
      { k: "m", n: "Квадрант: дэгээн дээрх жин m", u: "г", min: 0, max: 500, step: 10, v: 0 },
      { k: "fl", n: "Квадрант: шингэн", opts: Object.entries(FLU).map(([k, v]) => [k, v[0]]), v: "w20" },
      { k: "ya", n: "Понтон: тохируулах жингийн өндөр (кильээс)", u: "мм", min: 100, max: 380, step: 20, v: 200 },
      { k: "xj", n: "Понтон: жокей жингийн байрлал xⱼ", u: "мм", min: -80, max: 80, step: 10, v: 0 },
    ],
    actions: [{ k: "zero", n: "Гарыг тэгшлэх", icon: "check" }, { k: "fill", n: "Ус нэмэх", icon: "plus", hold: true }, { k: "drain", n: "Ус гаргах", icon: "minus", hold: true },
      { k: "auto", n: "Тэнцвэр хүртэл дүүргэх" }, { k: "rec", n: "Бүртгэх", icon: "rec", pri: true }, { k: "clr", n: "Хүснэгт цэвэрлэх", icon: "reset" }],
    chart: { x: "Усны гүн d, мм", y: "Даралтын төвийн зай h″, мм", series: [{ n: "Онол" }] },
    cols: COLQ,
    view: { pos: [0.5, 6.9, 14.2], target: [0.45, 1.9, 0] },
    reset() {
      st.lev = 0; st.fill = 0; st.tgt = null; st.zero = false; st.cw = 0; st.phi = 0; st.phiV = 0; st.pend = false; st.rowsQ = []; st.rowsP = []; st.R = rng(7); st.seq++;
      st.th = thEq(+X.p.xj / 1000); st.thV = 0; st.part = ""; setPart(X.p.part || "q"); placeQ(); placePon(); X.result("");
    },
    onParam(k) {
      if (k === "part") return setPart(X.p.part, true);
      if (k === "m") { placeQ(); X.step(1); if (st.part !== "q") setPart("q"); }
      else if (k === "fl") { placeQ(); chartQ(); if (st.part !== "q") setPart("q"); }
      else if (k === "ya" || k === "xj") { placePon(); if (st.part !== "p") setPart("p"); else chartP(); }
    },
    onAction(k, down) {
      if (k === "fill" || k === "drain") {
        if (!down) { st.fill = 0; return; }
        if (!st.zero) { X.note("Гарыг эхлээд хоосон саванд тэгшилнэ — тэгшилж байна…"); I.onAction("zero"); }
        if (st.part !== "q") setPart("q", true);
        st.tgt = null; st.fill = k === "fill" ? 1 : -1; return;
      }
      if (k === "zero") { if (st.lev > 0.02) { X.note("Тэгшлэлтийг хоосон саванд хийнэ — эхлээд усаа гаргана уу", true); return; } st.cwGo = true; return; }
      if (k === "auto") {
        if (st.part !== "q") setPart("q", true);
        if (!st.zero) { st.cwGo = true; X.note("Эхлээд гарыг тэгшилж, дараа нь дүүргэнэ"); }
        if (+X.p.m <= 0) { X.note("Жин тавиагүй байна — хоосон саванд гар аль хэдийн тэнцвэртэй", true); return; }
        const d = dBal(); if (d == null) { X.note("Энэ жинг тэнцвэржүүлэхэд ус савнаас хальна — жинг багасгана уу", true); return; }
        st.tgt = clamp(FB - TF + d * 10, 0, LMAX); st.fill = 0; return;
      }
      if (k === "rec") return st.part === "q" ? recQ() : recP();
      if (k === "clr") { if (st.part === "q") st.rowsQ = []; else st.rowsP = []; showRows(); st.part === "q" ? chartQ() : chartP(); X.result(""); }
    },
    tick(dt) {
      // эсрэг жин
      if (st.cwGo) { st.cw = Math.min(1, st.cw + dt * 0.8); if (st.cw >= 1) { st.cwGo = false; st.zero = true; X.step(0); } }
      // ус
      if (st.fill) { const nl = clamp(st.lev + st.fill * 0.1 * dt, 0, LMAX); if ((nl === LMAX && st.fill > 0) || (nl === 0 && st.fill < 0)) { st.fill = 0; X.note(nl === 0 ? "Сав хоосорлоо" : "Усны дээд түвшинд хүрлээ (тэнхлэгээс 20 мм доор)"); } st.lev = nl; }
      else if (st.tgt != null && !st.cwGo) { const dl = st.tgt - st.lev, s = Math.min(Math.abs(dl), clamp(Math.abs(dl) * 1.5, 0.03, 0.3) * dt); st.lev += Math.sign(dl) * s; if (Math.abs(dl) < 1e-4) { st.lev = st.tgt; st.tgt = null; X.step(2); } }
      inflow.visible = st.fill > 0 || (st.tgt != null && st.tgt > st.lev && !st.cwGo); outflow.visible = st.fill < 0 || (st.tgt != null && st.tgt < st.lev && !st.cwGo);
      if (inflow.visible) inflow.scale.y = Math.max(0.05, 3.02 - (TF + st.lev)); vh.rotation.x = outflow.visible ? -1.2 : 0;
      // дүүжин гар (саармагжуулсан хэлбэлзэл)
      const dM = Mm() - Mw(dep()) - Merr(), tgt = clamp(dM * 40, -6, 6), w0 = 6, z = 0.32;
      for (let s = 0; s < 4; s++) { const h = dt / 4; st.phiV += (w0 * w0 * (tgt - st.phi) - 2 * z * w0 * st.phiV) * h; st.phi += st.phiV * h; }
      beam.rotation.z = st.phi * D2R; hook.rotation.z = -beam.rotation.z;
      if (Math.abs(st.phi) < 0.3 && st.zero && +X.p.m > 0 && dep() > 0.005 && Math.abs(st.phiV) < 0.5) X.step(2);
      // понтоны өнхрөлт: W·k²·θ̈ = w·xⱼ·cosθ − W·GZ(θ) − c·θ̇
      const xj = +X.p.xj / 1000;
      for (let s = 0; s < 6; s++) { const h = dt / 6, gm = GM(), om = Math.sqrt(G * Math.max(Math.abs(gm), 0.004)) / KR;
        let acc = G * (WJ * xj * Math.cos(st.th) - WP * GZ(st.th)) / (WP * KR * KR) - 2 * 0.15 * om * st.thV;
        if (gm < 0 && Math.abs(st.th) < 1e-3 && Math.abs(xj) < 1e-6) acc += (st.R() < 0.5 ? -1 : 1) * 0.02;
        st.thV += acc * h; st.th = clamp(st.th + st.thV * h, -0.6, 0.6); if (Math.abs(st.th) >= 0.6) st.thV = 0; }
      pon.rotation.z = -st.th; plumb.rotation.z = st.th;
      if (st.pend && Math.abs(st.thV) < 0.004) recP();
      if (st.g(dt)) { placeQ(); const gm = GM(); setL(lbTh, `θ = ${nf(st.th / D2R, 1)}°  ·  GM ${gm > 0 ? "" : "< 0 "}${nf(gm * 1000, 1)} мм`); }
    },
    read() {
      const d = dep(), F0 = force(d), r = [["Шингэний нягт ρ", nf(rho(), 1), "кг/м³"], ["Усны гүн d (гадаргуун ёроолоос)", nf(d * 1000, 1), "мм"], ["Даралтын хүч F", nf(F0, 3), "Н"],
        ["Онолын h″", d > 0 ? nf(hpp(d) * 1000, 1) : "—", "мм"], ["Жингийн момент mgL", nf(Mm(), 4), "Н·м"], ["Усны момент F·h″", nf(Mw(d), 4), "Н·м"],
        ["Гарын хазайлт", `${nf(st.phi, 2)}° ${!st.zero ? "(тэгшлээгүй)" : Math.abs(st.phi) < 0.3 ? "✓ тэнцвэртэй" : st.phi > 0 ? "(жин давамгай)" : "(ус давамгай)"}`]];
      return r.concat([["Понтон: суулт T / KB / BM", `${nf(draft() * 1000, 1)} / ${nf(draft() * 500, 1)} / ${nf(BMv() * 1000, 1)}`, "мм"], ["Понтон: KG / GM", `${nf(KG() * 1000, 1)} / ${nf(GM() * 1000, 1)}`, "мм"], ["Понтон: хазайлт θ", nf(st.th / D2R, 2), "°"]]);
    },
    busy: () => !!st.fill || st.tgt != null || !!st.cwGo || Math.abs(st.phiV) > 0.3 || Math.abs(st.thV) > 0.01,
    snap: () => ({ lev: +st.lev.toFixed(4), zero: st.zero, th: +st.th.toFixed(4), q: st.rowsQ, p: st.rowsP }),
    load(s) { if (!s) return; st.lev = clamp(+s.lev || 0, 0, LMAX); st.zero = !!s.zero; st.cw = st.zero ? 1 : 0; st.th = clamp(+s.th || 0, -0.6, 0.6); st.rowsQ = Array.isArray(s.q) ? s.q : []; st.rowsP = Array.isArray(s.p) ? s.p : []; st.tgt = null; st.fill = 0; showRows(); st.part === "q" ? chartQ() : chartP(); placeQ(); placePon(); },
  });
  return I;
};

/* ======================= flume — налуу суваг: шлюз, гидравлик үсрэлт, GVF ======================= */
MODES.flume = (X) => {
  // Сувгийн ажлын хэсэг 1.38 м × 0.1 м × 0.25 м (жинхэнэ хэмжээгээр: 1 дм = 0.1 м); хаалга s = 0.35 м, сүүлийн хаалт s = 1.38 м
  const B = 0.1, LF = 1.38, DS = 0.01, N = 139, SGT = 0.35, IG = 35, SA = 0.18, CC = 0.61, HW = 0.25;
  const BEDY = 1.3, PVX = 6.8, ZF = -0.6, X0 = -13.8, NC = N + 1;
  const BEDS = { glass: ["Шил / перспекс (n ≈ 0.0095)", 0.0095], cem: ["Цементэн шавардлага (n ≈ 0.012)", 0.012], sand: ["Наасан элс d ≈ 1 мм (n ≈ 0.016)", 0.016], grav: ["Хайрга d ≈ 8 мм (n ≈ 0.022)", 0.022] };
  const y = new Float64Array(N), ysub = new Float64Array(N), ysup = new Float64Array(N);
  const st = { Qc: 0, on: false, gy: 0, R: rng(11), res: { dry: true }, dirty: true, gS: gate(4), trav: null, jm: null, prof: [], rec: 0, g: gate(12), t: 0, warned: 0 };
  let Q = 0, n = 0.01, S0 = 0.002;
  const lx = (s) => X0 + s * 10;
  const Ef = (h) => h + (Q / (B * h)) ** 2 / (2 * G);
  const Sf = (h) => { const A = B * h, R = A / (B + 2 * h), V = Q / A; return n * n * V * V / R ** (4 / 3); };
  const ycf = () => Math.cbrt((Q / B) ** 2 / G);
  const Fr = (h) => Q / (B * h) / Math.sqrt(G * h);
  const conj = (h) => { const f = Fr(h); return h / 2 * (Math.sqrt(1 + 8 * f * f) - 1); };
  function bis(f, a, b, it = 48) { let fa = f(a); for (let i = 0; i < it; i++) { const m = (a + b) / 2, fm = f(m); if ((fm > 0) === (fa > 0)) { a = m; fa = fm; } else b = m; } return (a + b) / 2; }
  function stepBack(h2) { const c = ycf(), C = Ef(h2) + 0.5 * Sf(h2) * DS - S0 * DS, f = (h) => Ef(h) - 0.5 * Sf(h) * DS - C; if (f(c) > 0) return NaN; return bis(f, c, 2); }
  function stepFwd(h1) { const c = ycf(), C = Ef(h1) - 0.5 * Sf(h1) * DS + S0 * DS, g = (h) => Ef(h) + 0.5 * Sf(h) * DS - C; if (g(c) > 0) return NaN; return bis(g, 1e-4, c); }
  const subE = (E) => { const c = ycf(); if (E <= Ef(c)) return c; return bis((h) => Ef(h) - E, c, Math.max(2, E * 1.2)); };
  function ynf() { if (S0 <= 1e-6) return Infinity; const f = (h) => { const A = B * h, R = A / (B + 2 * h); return A * R ** (2 / 3) * Math.sqrt(S0) / n - Q; }; if (f(2) < 0) return Infinity; return bis(f, 1e-4, 2); }
  function weirH(P) { let H = 0.03; for (let i = 0; i < 30; i++) { const cw = 0.611 + 0.075 * H / Math.max(P, 0.005); H = (Q / (cw * (2 / 3) * Math.sqrt(2 * G) * B)) ** (2 / 3); } return H; }
  const ljump = (y2, f1) => y2 * (f1 < 4.5 ? 4.6 + 0.33 * f1 : 6.1);

  function compute() {
    Q = st.Qc / 1000; n = (BEDS[X.p.bed] || BEDS.glass)[1]; S0 = +X.p.S / 1000;
    const a = X.p.gate ? +X.p.a / 1000 : 1, P = +X.p.P / 1000;
    if (Q < 2e-5) { y.fill(0); st.res = { dry: true }; return; }
    const c = ycf(), yn = ynf(), Hw = P > 0.004 ? weirH(P) : 0, yEnd = P > 0.004 ? Math.max(P + Hw, c * 1.002) : c * 1.002;
    ysub[N - 1] = yEnd; for (let i = N - 2; i >= 0; i--) ysub[i] = Number.isNaN(ysub[i + 1]) ? NaN : stepBack(ysub[i + 1]);
    const gOn = !!X.p.gate && CC * a < c * 0.98;
    let src = -1, ys0 = 0; if (gOn) { src = IG; ys0 = CC * a; } else if (Number.isNaN(ysub[0])) { src = 0; ys0 = c * 0.985; }
    ysup.fill(NaN);
    if (src >= 0) { ysup[src] = ys0; for (let i = src + 1; i < N; i++) ysup[i] = Number.isNaN(ysup[i - 1]) ? NaN : stepFwd(ysup[i - 1]); }
    let jt = -1;
    if (src >= 0) { jt = N; for (let i = src; i < N; i++) { if (Number.isNaN(ysub[i])) continue; if (Number.isNaN(ysup[i]) || conj(ysup[i]) <= ysub[i]) { jt = i; break; } } }
    const r = { dry: false, c, yn, Hw, yEnd, gOn, src, jt, sub: false, swept: false, y0: NaN, y1: NaN, y2: NaN, y2t: NaN, Fr1: NaN, dE: NaN, Lj: 0, over: false, a };
    if (src < 0) { for (let i = 0; i < N; i++) y[i] = ysub[i]; r.y0 = ysub[0]; }
    else {
      const sub = gOn && jt === src;
      if (sub) { r.sub = true; for (let i = src; i < N; i++) y[i] = ysub[i]; }
      else {
        for (let i = src; i < Math.min(jt, N); i++) y[i] = ysup[i];
        if (jt >= N) r.swept = true;
        else { const y1 = Number.isNaN(ysup[jt]) ? c : ysup[jt], f1 = Fr(y1), y2 = conj(y1), Lj = ljump(y2, f1), nJ = Math.max(1, Math.round(Lj / DS));
          Object.assign(r, { y1, y2t: y2, y2: ysub[Math.min(N - 1, jt + nJ)], Fr1: f1, dE: (y2 - y1) ** 3 / (4 * y1 * y2), Lj });
          for (let i = jt; i < N; i++) { const t = (i - jt) / nJ, ys = Number.isNaN(ysub[i]) ? y2 : ysub[i]; y[i] = t < 1 ? y1 + (ys - y1) * Math.tanh(3.2 * t) / Math.tanh(3.2) : ys; } }
      }
      if (gOn) {
        const q = Q / B, y1g = CC * a;
        if (r.sub) { const y3 = ysub[src], ys = Math.sqrt(Math.max(1e-8, y3 * y3 + 2 * q * q / G * (1 / y3 - 1 / y1g))); r.y0 = subE(ys + (q / y1g) ** 2 / (2 * G)); r.ys = ys; }
        else r.y0 = subE(Ef(y1g));
        let h = r.y0; for (let i = src - 1; i >= 0; i--) { const nh = stepBack(h); h = Number.isNaN(nh) ? h : nh; y[i] = h; }
      } else if (src === 0) { /* жигд биш эгц налуу — орох хэсэгт критик гүн */ }
    }
    for (let i = 0; i < N; i++) if (!(y[i] > 0)) y[i] = c;
    r.ymax = 0; for (let i = 0; i < N; i++) r.ymax = Math.max(r.ymax, y[i]); r.ymax = Math.max(r.ymax, fin(r.y0));
    r.over = r.ymax > HW - 0.005;
    st.res = r;
    if (r.over && gOn && !r.sub && !st.lim) { // нээлтийг хананы өндрөөр хязгаарлана
      const q = Q / B, E0 = 0.235 + q * q / (2 * G * 0.235 * 0.235), y1 = bis((h) => Ef(h) - E0, 1e-4, c), am = Math.ceil(y1 / CC * 1000);
      if (am > +X.p.a && am <= 60) { st.lim = true; X.setParam("a", am); X.note(`Хаалганы өмнөх ус хананаас хальж байсан тул нээлтийг a = ${am} мм болгож нэмэгдүүллээ`, true); compute(); st.lim = false; }
    }
  }
  const gaugeAt = (s) => { const f = clamp(s / DS, 0, N - 1), i = Math.floor(f), j = Math.min(N - 1, i + 1); return lerp(y[i], y[j], f - i); };

  /* ---- 3D ---- */
  const steel = own(X, "#8e99a6", { m: 0.75, r: 0.32 }), dark = own(X, "#334155", { m: 0.4, r: 0.45 }), glass = own(X, "#e0f2fe", { op: 0.13, r: 0.05 }), waterM = own(X, "#1c6cc0", { op: 0.74, r: 0.06, side: true });
  const fg = new T.Group(); X.add(fg, PVX, BEDY, ZF);
  fg.add(mesh(bgeo(14.1, 0.12, 1.24, -7.03, -0.06, 0), steel));
  fg.add(mesh(bgeo(13.9, 0.28, 0.3, -6.95, -0.26, 0), dark));
  const walls = [0.52, -0.52].map((z) => { const w = mesh(bgeo(14.0, 2.5, 0.04, -6.85, 1.25, z), glass); w.renderOrder = 2; fg.add(w); return w; });
  X.tag(walls[0], "Шилэн ханатай налуу суваг: урт 1.38 м, өргөн b = 100 мм, гүн 250 мм");
  for (const z of [0.56, -0.56]) fg.add(mesh(bgeo(14.0, 0.06, 0.08, -6.85, 2.53, z), steel));
  for (let k = 0; k <= 5; k++) for (const z of [0.56, -0.56]) fg.add(mesh(bgeo(0.07, 2.5, 0.06, -13.75 + k * 2.75, 1.25, z), steel));
  // орох сав
  const tankM = own(X, "#64748b", { m: 0.5, r: 0.4 });
  [[-14.8, 1.05, 0, 0.06, 3.3, 1.5, tankM], [-14.3, 1.05, 0.72, 1.0, 3.3, 0.06, glass], [-14.3, 1.05, -0.72, 1.0, 3.3, 0.06, tankM], [-14.3, -0.58, 0, 1.06, 0.06, 1.5, tankM]].forEach(([x, yy, z, w, h, d, m]) => { const b = mesh(bgeo(w, h, d, x, yy, z), m); if (m === glass) b.renderOrder = 2; fg.add(b); });
  const baff = mesh(bgeo(0.04, 2.2, 0.98, -13.86, 1.3, 0), own(X, "#94a3b8", { op: 0.5 })); fg.add(baff);
  const tankW = mesh(bgeo(0.94, 1, 1.38, -14.3, 0.5, 0), waterM); tankW.position.y = -0.55; fg.add(tankW);
  X.tag(fg.children[fg.children.length - 2], "Тайвшруулах (орох) сав — цоолтуур хаалт урсгалыг жигдрүүлнэ");
  // шлюзийн хаалга (rising-stem)
  const gx = lx(SGT);
  for (const z of [0.56, -0.56]) fg.add(mesh(bgeo(0.1, 2.3, 0.08, gx, 3.71, z), steel));
  fg.add(mesh(bgeo(0.14, 0.1, 1.3, gx, 4.86, 0), steel));
  const sgate = new T.Group(); sgate.position.x = gx; fg.add(sgate);
  const gp = mesh(bgeo(0.04, 2.0, 1.0, 0, 1.0, 0), own(X, "#475569", { m: 0.6, r: 0.35 })); sgate.add(gp);
  const stem = mesh(new T.CylinderGeometry(0.03, 0.03, 2.75, 8).translate(0, 2.0 + 1.375, 0), steel); sgate.add(stem);
  const hw = mesh(new T.TorusGeometry(0.28, 0.03, 8, 28).rotateX(Math.PI / 2), own(X, "#b91c1c", { m: 0.3, r: 0.4 })); hw.position.set(gx, 5.05, 0); fg.add(hw);
  X.tag(gp, "Шлюзийн хаалга: нээлт a — хаалганы доор шахагдсан урсгал y₁ = Cc·a (Cc ≈ 0.61)");
  // сүүлийн хаалт (хурц ирмэгтэй ус хаялга)
  const weir = mesh(bgeo(0.03, 1, 1.0, -0.015, 0.5, 0), own(X, "#7c2d12", { m: 0.3, r: 0.45 })); fg.add(weir);
  X.tag(weir, "Сүүлийн хаалт — хурц ирмэгтэй ус хаялга (өндөр P): доод талын гүнийг тогтооно");
  const nappe = mesh(bgeo(0.05, 1, 0.98, 0, -0.5, 0), waterM); nappe.position.x = 0.06; fg.add(nappe);
  // усны биет (дээд + урд + ар тал), бөөмс, хөөс
  const VN = NC * 4, wpos = new Float32Array(VN * 3), idx = [];
  for (let k = 0; k < NC - 1; k++) { const a0 = k * 4, b0 = (k + 1) * 4; idx.push(a0, b0, a0 + 1, a0 + 1, b0, b0 + 1); idx.push(a0 + 2, b0 + 2, a0, a0, b0 + 2, b0); idx.push(a0 + 1, b0 + 1, a0 + 3, a0 + 3, b0 + 1, b0 + 3); }
  const wgeo = new T.BufferGeometry(); wgeo.setAttribute("position", new T.BufferAttribute(wpos, 3).setUsage(T.DynamicDrawUsage)); wgeo.setIndex(idx);
  const wm = mesh(wgeo, waterM); wm.renderOrder = 1; wm.frustumCulled = false; fg.add(wm);
  const colS = new Float64Array(NC), colY = new Float64Array(NC);
  function shapeWater() {
    const r = st.res; wm.visible = !r.dry;
    for (let k = 0; k < NC; k++) { let s, h; if (k < IG) { s = k * DS; h = y[k]; } else if (k === IG) { s = SGT - 0.0026; h = r.gOn ? r.y0 : y[IG]; } else { s = (k - 1) * DS + (k === IG + 1 ? 0.0026 : 0); h = y[k - 1]; }
      if (k === NC - 1) s = LF - 0.0016; colS[k] = s; colY[k] = r.dry ? 0.001 : h;
      const x = lx(s), yy = Math.max(0.003, Math.min(HW, colY[k]) * 10), o = k * 12;
      wpos[o] = x; wpos[o + 1] = yy; wpos[o + 2] = 0.495; wpos[o + 3] = x; wpos[o + 4] = yy; wpos[o + 5] = -0.495;
      wpos[o + 6] = x; wpos[o + 7] = 0.004; wpos[o + 8] = 0.495; wpos[o + 9] = x; wpos[o + 10] = 0.004; wpos[o + 11] = -0.495; }
    wgeo.attributes.position.needsUpdate = true; wgeo.computeVertexNormals(); wgeo.computeBoundingSphere();
    tankW.scale.y = r.dry ? 0.05 : 0.55 + Math.min(Ef(y[0]) * 10, 2.4); tankW.visible = true;
    const P = +X.p.P / 100; weir.scale.y = Math.max(0.001, P); weir.visible = P > 0.02;
    const crest = (r.dry ? 0 : (P > 0.02 ? P + r.Hw * 10 * 0.85 : y[N - 1] * 10 * 0.7)); nappe.visible = !r.dry; nappe.scale.y = BEDY + crest - 0.7; nappe.position.y = crest;
    // хөөс (үсрэлт)
    const on = !r.dry && !r.sub && !r.swept && r.jt >= 0 && Number.isFinite(r.y1);
    foam.forEach((f, i) => { f.visible = on; if (!on) return; const s = r.jt * DS + r.Lj * (0.05 + i * 0.11), h = gaugeAt(s); f.position.set(lx(s), h * 10 * (0.82 + 0.05 * (i % 2)), 0); f.userData.b = clamp(h * 10 * 0.35, 0.08, 0.38); });
    lbJ.show(on); if (on) { lbJ.pos[0] = PVX + lx(r.jt * DS + r.Lj * 0.4); lbJ.pos[1] = BEDY + r.y2t * 10 + 0.55; setL(lbJ, `Үсрэлт: y₂/y₁ = ${nf(r.y2t / r.y1, 1)}, Fr₁ = ${nf(r.Fr1, 2)}`); }
  }
  const foamM = own(X, "#f8fafc", { op: 0.55, r: 0.3 }), foam = [];
  for (let i = 0; i < 6; i++) { const f = mesh(new T.SphereGeometry(1, 12, 8), foamM); f.renderOrder = 3; f.visible = false; f.userData.b = 0.2; fg.add(f); foam.push(f); }
  const NP = 90, pim = new T.InstancedMesh(new T.SphereGeometry(0.022, 6, 4), basic(X, { c: "#f1f5f9" }), NP); pim.frustumCulled = false; fg.add(pim);
  const PS = new Float32Array(NP), PZ = new Float32Array(NP), PE = new Float32Array(NP), m4 = new T.Matrix4(), PR = rng(5);
  for (let i = 0; i < NP; i++) { PS[i] = PR() * LF; PZ[i] = (PR() - 0.5) * 0.85; PE[i] = 0.55 + PR() * 0.4; }
  // цэгэн хэмжигч A (хаалганы өмнө) ба B (хөдөлгөөнт)
  function pgauge(nm) {
    const g = new T.Group(); fg.add(g);
    g.add(mesh(bgeo(0.3, 0.14, 1.34, 0, 2.63, 0), own(X, "#e2e8f0", { m: 0.3, r: 0.4 })));
    const sc = mesh(new T.PlaneGeometry(0.16, 1.1), new T.MeshBasicMaterial({ map: scaleTex(X, 48, 330, 0, 300, 5, false), toneMapped: false })); sc.position.set(0.08, 3.25, 0.12); g.add(sc);
    g.add(mesh(bgeo(0.06, 1.2, 0.06, 0, 3.3, 0.06), steel));
    const rd = mesh(new T.CylinderGeometry(0.012, 0.012, 2.9, 8).translate(0, 1.45, 0), own(X, "#cbd5e1", { m: 0.8, r: 0.2 })); g.add(rd);
    const tip = mesh(new T.ConeGeometry(0.02, 0.06, 8).rotateX(Math.PI).translate(0, 0.03, 0), own(X, "#dc2626")); rd.add(tip);
    const an = new T.Object3D(); an.position.y = 4.05; g.add(an);
    X.tag(g.children[0], nm); return { g, rd, an };
  }
  const gA = pgauge("Цэгэн хэмжигч A (хаалганы өмнө, s = 0.18 м) — y₀"), gB = pgauge("Цэгэн хэмжигч B (хөдөлгөөнт тэрэг) — үзүүрийг гадаргууд хүргэж гүнийг уншина");
  gA.g.position.x = lx(SA);
  const lbB = X.label("", gB.an), lbA = X.label("", gA.an), lbJ = X.label("", [0, 0, ZF]);
  // тулгуур, домкрат, савнууд, насос, хоолой, зарцуулалт хэмжигч
  X.add(X.box(0.24, BEDY - 0.4, 0.9, "#475569"), PVX - 0.3, 0, ZF);
  const jack = X.add(X.cyl(0.11, 0.13, 1, "#52525b", { m: 0.6, r: 0.35 }), PVX - 12.5, 0, ZF); X.add(X.box(0.7, 0.1, 0.7, "#3f3f46"), PVX - 12.5, 0, ZF);
  X.tag(jack, "Налуу тохируулах шурган домкрат (доод үзүүрт тэнхлэг)");
  const sump = new T.Group(); X.add(sump, 7.3, 0, ZF);
  [[-0.62, 0.42, 0, 0.05, 0.84, 1.6], [0.62, 0.42, 0, 0.05, 0.84, 1.6], [0, 0.42, 0.78, 1.29, 0.84, 0.05], [0, 0.42, -0.78, 1.29, 0.84, 0.05], [0, 0.03, 0, 1.29, 0.06, 1.6]].forEach(([x, yy, z, w, h, d]) => sump.add(mesh(bgeo(w, h, d, x, yy, z), tankM)));
  sump.add(mesh(bgeo(1.18, 0.6, 1.5, 0, 0.36, 0), waterM));
  X.tag(sump.children[0], "Буцах сав (резервуар) — насос эндээс сорно");
  const pump = new T.Group(); X.add(pump, 4.7, 0, 2.3);
  pump.add(mesh(bgeo(1.4, 0.12, 0.7, 0, 0.06, 0), dark));
  const mot = mesh(new T.CylinderGeometry(0.28, 0.28, 0.8, 20).rotateZ(Math.PI / 2), own(X, "#1d4ed8", { m: 0.4, r: 0.4 })); mot.position.set(-0.25, 0.42, 0); pump.add(mot);
  const vol = mesh(new T.CylinderGeometry(0.3, 0.3, 0.22, 20).rotateZ(Math.PI / 2), own(X, "#475569", { m: 0.6, r: 0.35 })); vol.position.set(0.32, 0.42, 0); pump.add(vol);
  X.tag(mot, "Төвөөс зугтах насос — дарж асаах/унтраах", () => I.onAction("pump"));
  const pipeM = "#2563eb";
  X.g.add(X.tube([[7.0, 0.35, ZF + 0.55], [6.4, 0.3, 1.2], [5.5, 0.42, 2.3], [5.05, 0.42, 2.3]], 0.07, pipeM));
  X.g.add(X.tube([[4.7, 0.72, 2.3], [4.4, 0.75, 2.3], [3.8, 0.45, 2.3], [-6.6, 0.45, 2.3], [-7.4, 0.5, 1.6], [-7.5, 0.9, 0.3], [-7.6, 1.3, ZF + 0.75]], 0.07, pipeM));
  const fm = X.device({ w: 1.6, h: 1.0, d: 0.5, color: "#e2e8f0", screen: { w: 1.25, h: 0.42, y: 0.68, px: 300 }, label: "Зарцуулалт хэмжигч" }); X.add(fm.g, -2.0, 0, 2.95);
  X.add(mesh(new T.CylinderGeometry(0.12, 0.12, 0.5, 18).rotateZ(Math.PI / 2), own(X, "#0f172a", { m: 0.5 })), -2.0, 0.45, 2.3);
  X.tag(fm.g.children[0], "Электромагнит зарцуулалт хэмжигч (±1 %)");
  const vlv = X.add(mesh(new T.TorusGeometry(0.18, 0.025, 8, 22), own(X, "#dc2626", { r: 0.4 })), -4.6, 0.78, 2.3); X.add(X.cyl(0.03, 0.03, 0.3, "#64748b"), -4.6, 0.45, 2.3); void vlv;
  const lbS = X.label("", [PVX - 12.5, 0.6, ZF + 0.9]);

  /* ---- overlay: урт профайл ---- */
  const ov = X.overlay({ title: "Гадаргуун урт профайл (стандарт алхам)", w: 330, h: 150 });
  function drawOv() {
    const c = ov.ctx, W = ov.W, H = ov.H, r = st.res; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    const yM = clamp((r.ymax || 0.1) * 1.15, 0.12, 0.3), L0 = 30, R0 = 8, T0 = 8, B0 = 22, sx = (s) => L0 + s / LF * (W - L0 - R0), sy = (h) => H - B0 - h / yM * (H - T0 - B0);
    line(c, L0, sy(0), W - R0, sy(0), 2, "#a8a29e");
    for (let v = 0; v <= yM * 1000; v += yM > 0.15 ? 50 : 25) { line(c, L0 - 4, sy(v / 1000), L0, sy(v / 1000), 1, "#64748b"); txt(c, String(v), L0 - 6, sy(v / 1000), { f: F(9, 600), a: "right", c: "#94a3b8" }); }
    for (let s = 0; s <= 1.3; s += 0.2) txt(c, nf(s, 1), sx(s), H - 10, { f: F(9, 600), a: "center", c: "#94a3b8" });
    txt(c, "s, м", W - R0, H - 10, { f: F(9, 700), a: "right", c: "#cbd5e1" }); txt(c, "мм", 4, 10, { f: F(9, 700), c: "#cbd5e1" });
    if (!r.dry) {
      c.beginPath(); c.moveTo(sx(0), sy(0)); for (let k = 0; k < NC; k++) c.lineTo(sx(colS[k]), sy(colY[k])); c.lineTo(sx(LF), sy(0)); c.closePath(); c.fillStyle = "rgba(56,152,236,.55)"; c.fill();
      c.beginPath(); for (let k = 0; k < NC; k++) (k ? c.lineTo : c.moveTo).call(c, sx(colS[k]), sy(colY[k])); c.strokeStyle = "#7dd3fc"; c.lineWidth = 1.6; c.stroke();
      line(c, L0, sy(r.c), W - R0, sy(r.c), 1.2, "#f87171", [5, 4]); txt(c, "yc", W - R0 - 2, sy(r.c) - 6, { f: F(9, 800), a: "right", c: "#f87171" });
      if (Number.isFinite(r.yn) && r.yn < yM) { line(c, L0, sy(r.yn), W - R0, sy(r.yn), 1.2, "#4ade80", [2, 3]); txt(c, "yn", W - R0 - 18, sy(r.yn) - 6, { f: F(9, 800), a: "right", c: "#4ade80" }); }
      if (r.jt >= 0 && r.jt < N && !r.sub) { c.fillStyle = "rgba(255,255,255,.18)"; c.fillRect(sx(r.jt * DS), T0, sx(r.jt * DS + r.Lj) - sx(r.jt * DS), H - T0 - B0); }
    }
    if (X.p.gate) { const gy = sy(Math.min(yM, st.gy)); c.fillStyle = "#94a3b8"; c.fillRect(sx(SGT) - 2, T0, 4, Math.max(0, gy - T0)); }
    const P = +X.p.P / 1000; if (P > 0.004) { c.fillStyle = "#b45309"; c.fillRect(sx(LF) - 3, sy(P), 3, sy(0) - sy(P)); }
    c.fillStyle = "#fb923c"; for (const [s, h] of st.prof) { c.beginPath(); c.arc(sx(s), sy(h), 2.4, 0, TAU); c.fill(); }
    if (r.dry) txt(c, "Насос унтраастай — сувагт ус алга", W * 0.64, H / 2 - 6, { f: F(12, 700), a: "center", c: "#e2e8f0" });
    else txt(c, r.over ? "⚠ Ус хананаас хальж байна!" : r.sub ? "Хаалга живсэн (үсрэлт хаалганд түлхэгдсэн)" : r.swept ? "Үсрэлт сувгаас гарсан (доод гүн бага)" : r.src < 0 ? "Тайван урсгал (үсрэлтгүй)" : `Үсрэлт s = ${nf(r.jt * DS, 2)} м`, W - R0 - 2, T0 + 7, { f: F(10, 700), a: "right", c: r.over ? "#fca5a5" : "#fde68a" });
  }

  /* ---- график: хувийн энергийн диаграм ---- */
  function chartE() {
    const r = st.res; if (r.dry) { chartMix(X, { x: "Хувийн энерги E, мм", y: "Гүн y, мм", xr: [0, 200], yr: [0, 150] }, [{ n: "E = y + q²/(2gy²)", c: "#2563eb", pts: [] }], []); return; }
    const c = r.c, yTop = Math.min(0.35, Math.max(fin(r.y0), fin(r.y2t), r.yEnd, c * 2) * 1.15), yBot = Math.max(c * 0.3, fin(r.y1, c) * 0.75), cur = [];
    for (let i = 0; i <= 40; i++) { const h = yBot * (yTop / yBot) ** (i / 40); cur.push([+(Ef(h) * 1000).toFixed(2), +(h * 1000).toFixed(2)]); }
    const Emax = Math.min(cur[0][0], Math.max(Ef(fin(r.y1, c)), Ef(yTop)) * 1000 * 1.08);
    const pts = [{ n: "y₀ (хаалганы өмнө)", c: "#16a34a", pts: Number.isFinite(r.y0) ? [[Ef(r.y0) * 1000, r.y0 * 1000]] : [] }];
    if (Number.isFinite(r.y1) && !r.sub && !r.swept) { pts.push({ n: "y₁", c: "#e11d48", pts: [[Ef(r.y1) * 1000, r.y1 * 1000]] }, { n: "y₂", c: "#7c3aed", pts: [[Ef(r.y2t) * 1000, r.y2t * 1000]] }); }
    pts.push({ n: "Критик", c: "#f59e0b", pts: [[Ef(c) * 1000, c * 1000]] });
    chartMix(X, { x: "Хувийн энерги E, мм", y: "Гүн y, мм", xr: [0, Math.ceil(Emax / 10) * 10], yr: [0, Math.ceil(yTop * 1000 / 10) * 10], lines: [{ y: c * 1000, n: "yc", c: "#f59e0b" }] },
      [{ n: `E–y (q = ${nf(Q / B * 1000, 1)} л/с/м)`, c: "#2563eb", pts: cur.filter((p) => p[0] <= Emax * 1.02) }], pts);
  }

  function refresh() { compute(); shapeWater(); place(); drawOv(); chartE(); fm.scr.set(st.on ? [`Q ${nf(st.Qc * (1 + 0.004 * Math.sin(st.t * 3)), 2)} л/с`] : ["Q 0.00 л/с"]); }
  function place() {
    const th = -Math.atan(+X.p.S / 1000); fg.rotation.z = th; jack.scale.y = Math.max(0.1, BEDY - 0.4 - 12.5 * Math.sin(th));
    setL(lbS, `S₀ = ${nf(+X.p.S, 1)} ‰`);
    gB.g.position.x = lx(st.sB);
    const r = st.res, hA = r.dry ? 0.12 : gaugeAt(SA), hB = r.dry ? 0.12 : gaugeAt(st.sB);
    gA.rd.position.y = hA * 10; gB.rd.position.y = hB * 10;
    setL(lbA, r.dry ? "A" : `A: ${nf(hA * 1000, 1)} мм`); setL(lbB, r.dry ? "B" : `B: ${nf(hB * 1000, 1)} мм`);
  }
  const reading = (s) => gaugeAt(s) * 1000 + gauss(st.R) * 0.25;

  /* ---- үйлдэл ---- */
  function need(msg) { if (!st.on || st.Qc < 0.05) { X.note(msg || "Эхлээд насосыг асаана уу", true); return false; } if (Math.abs(st.Qc - +X.p.Q) > 0.02) { X.note("Зарцуулалт тогтворжиж байна — түр хүлээнэ үү", true); return false; } return true; }
  function recJump() {
    const r = st.res; if (!need()) return;
    if (!r.gOn) { X.note("Үсрэлт үүсгэхийн тулд шлюзийн хаалгыг суулгаж нээлтийг критик гүнээс бага болгоно уу", true); return; }
    if (r.sub) { X.note("Хаалга живсэн — сүүлийн хаалтыг намсгаж үсрэлтийг доош шилжүүлнэ үү", true); return; }
    if (r.swept) { X.note("Үсрэлт сувгаас гарсан — сүүлийн хаалтыг өндөрсгөнө үү", true); return; }
    if (r.jt * DS < 0.47) { X.note("Үсрэлт хаалганд хэт ойр (хэмжигч хүрэхгүй) — сүүлийн хаалтыг бага зэрэг намсгана уу", true); return; }
    st.jm = { k: 0, t: 0, s1: clamp(r.jt * DS - 0.01, 0.45, 1.32), s2: clamp(r.jt * DS + r.Lj * 1.05, 0.45, 1.32) }; X.note("Цэгэн хэмжигчээр y₁ ба y₂-ийг хэмжиж байна…");
  }
  function finJump() {
    const r = st.res, y1m = reading(st.jm.s1), y2m = reading(st.jm.s2), y0m = reading(SA), y2t = conj(y1m / 1000) * 1000, f1 = Fr(y1m / 1000), dE = (y2m - y1m) ** 3 / (4 * y1m * y2m);
    X.row(["Үсрэлт", nf(+X.p.Q, 2), nf(+X.p.S, 1), nf(y1m, 1), nf(y2m, 1), nf(y2t, 1), nf(f1, 2), nf(dE, 1), "—", nf(r.jt * DS, 2)]); st.rec++;
    X.step(2); if (st.rec >= 3) X.step(5);
    const typ = f1 < 1.7 ? "долгионт (undular)" : f1 < 2.5 ? "сул" : f1 < 4.5 ? "хэлбэлзэлт" : f1 < 9 ? "тогтвортой" : "хүчтэй";
    X.result(`Үсрэлт (${typ}): y₁ = ${nf(y1m, 1)} мм, Fr₁ = ${nf(f1, 2)} → онолын y₂ = ½y₁(√(1+8Fr₁²) − 1) = <b>${nf(y2t, 1)} мм</b>, хэмжсэн y₂ = <b>${nf(y2m, 1)} мм</b> (зөрүү ${nf((y2m - y2t) / y2t * 100, 1)} %). Энергийн алдагдал ΔE = (y₂ − y₁)³/(4y₁y₂) = ${nf(dE, 1)} мм (${nf(dE / (Ef(y1m / 1000) * 1000) * 100, 0)} % E₁), үсрэлтийн урт ≈ ${nf(r.Lj * 1000, 0)} мм. Хаалганы өмнө y₀ = ${nf(y0m, 1)} мм.`);
    st.jm = null;
  }
  function recN() {
    if (!need()) return; const r = st.res;
    if (+X.p.S <= 0) { X.note("Хэвтээ сувагт жигд урсгал тогтохгүй — налуу өгнө үү", true); return; }
    const s = st.sB, h = reading(s) / 1000, dh = (reading(Math.min(1.32, s + 0.08)) - reading(Math.max(0.02, s - 0.08))) / 1000 / 0.16;
    const A = B * h, Rh = A / (B + 2 * h), nm = A * Rh ** (2 / 3) * Math.sqrt(S0) / (st.Qc * (1 + gauss(st.R) * 0.004) / 1000);
    X.row(["Маннинг", nf(+X.p.Q, 2), nf(+X.p.S, 1), nf(h * 1000, 1), "—", "—", nf(Fr(h), 2), "—", nf(nm, 4), nf(s, 2)]); st.rec++;
    const uni = Math.abs(dh) < 0.004; if (uni) X.step(4);
    X.result(`Жигд урсгал: y = ${nf(h * 1000, 1)} мм, A = ${nf(A * 1e4, 1)} см², R = ${nf(Rh * 1000, 1)} мм → n = A·R<sup>2/3</sup>·S₀<sup>1/2</sup>/Q = <b>${nf(nm, 4)}</b> (ёроол: ${BEDS[X.p.bed][0].split(" (")[0]}). ${uni ? "Гадаргуу ёроолтой параллель — үр дүн найдвартай." : `⚠ Гадаргуун налуу dy/ds = ${nf(dh * 1000, 1)} ‰ — урсгал жигд биш тул n алдаатай; «Жигд урсгал тохируулах»-ыг ашиглана уу.`} Онолын жигд гүн y<sub>n</sub> = ${Number.isFinite(r.yn) ? nf(r.yn * 1000, 1) + " мм" : "—"}.`);
  }
  function setUniform() {
    if (!st.on) { X.note("Насосыг асааж байна…"); I.onAction("pump"); }
    Q = +X.p.Q / 1000; n = BEDS[X.p.bed][1]; S0 = +X.p.S / 1000;
    if (S0 <= 0) { X.setParam("S", 3); S0 = 0.003; }
    const yn = ynf(), c = ycf(); X.setParam("gate", false);
    if (yn < c) { X.setParam("P", 0); X.note("Налуу эгц (yn < yc): сүүлийн хаалтгүйгээр хурдан жигд урсгал тогтоно"); }
    else { let a = 0, b = 0.15; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (m + weirH(m) < yn) a = m; else b = m; } X.setParam("P", clamp(Math.round(a * 1000 / 5) * 5, 0, 120)); X.note(`Сүүлийн хаалтыг P ≈ ${X.p.P} мм болгож жигд гүн (yn ≈ ${nf(yn * 1000, 1)} мм) тогтоолоо`); }
    X.setParam("sB", 0.9); st.sB = 0.9; st.dirty = true;
  }

  const I = {
    title: "Налуу суваг: шлюзийн хаалга, гидравлик үсрэлт, гадаргуун профайл",
    goal: "Шилэн ханатай налуу сувагт насосын зарцуулалт, ёроолын налуу, <b>шлюзийн хаалганы нээлт</b> ба <b>сүүлийн хаалт</b>аар урсгалын горимыг тохируулж, <b>гидравлик үсрэлт</b>ийн харилцан гүн y₂/y₁, энергийн алдагдлыг хэмжиж онолтой харьцуулах; гадаргуун профайлыг <b>стандарт алхмын</b> аргаар тооцож хэмжилттэй тулгах; жигд урсгалаас <b>Маннингийн n</b>-ийг тодорхойлох; хувийн энергийн диаграмыг байгуулах.",
    kit: ["Налуу суваг 1.38 × 0.10 × 0.25 м (шилэн хана), шурган домкрат, налуу 0–12 ‰", "Төвөөс зугтах насос, буцах сав, хаалт хавхлага", "Электромагнит зарцуулалт хэмжигч (±1 %)", "Шлюзийн хаалга (rising-stem), хурц ирмэгтэй сүүлийн хаалт", "Цэгэн хэмжигч 2 ш (нониус 0.1 мм) хөдөлгөөнт тэрэг дээр", "Ёроолын бүрхүүл: шил, цементэн шавардлага, наасан элс, хайрга"],
    theory: `<p><b>Критик гүн:</b> y<sub>c</sub> = (q²/g)<sup>1/3</sup>, q = Q/b; E<sub>min</sub> = 1.5y<sub>c</sub>. Хувийн энерги E = y + q²/(2gy²), Фрудын тоо Fr = V/√(gy).</p>
<p><b>Шлюз:</b> y₁ = C<sub>c</sub>·a (C<sub>c</sub> ≈ 0.61); чөлөөт урсгалд y₀ + q²/(2gy₀²) = y₁ + q²/(2gy₁²). Живсэн хаалганд импульсийн тэгшитгэлээр y<sub>s</sub>² = y₃² + (2q²/g)(1/y₃ − 1/y₁).</p>
<p><b>Гидравлик үсрэлт</b> (импульс хадгалагдана): y₂/y₁ = ½(√(1 + 8Fr₁²) − 1), ΔE = (y₂ − y₁)³/(4y₁y₂), урт L<sub>j</sub> ≈ 6.1y₂ (Fr₁ &gt; 4.5). Үсрэлт нь дээд талын эрчимтэй (supercritical) профайлын харилцан гүн доод талын тайван профайлтай тэнцэх цэгт үүснэ.</p>
<p><b>Стандарт алхмын арга (GVF):</b> z₁ + E₁ = z₂ + E₂ + ½(S<sub>f1</sub> + S<sub>f2</sub>)Δx, S<sub>f</sub> = n²V²/R<sup>4/3</sup>; тайван урсгалыг доод хяналтаас (сүүлийн хаалт: Q = C<sub>w</sub>·⅔√(2g)·b·H<sup>3/2</sup>, C<sub>w</sub> = 0.611 + 0.075H/P, Ребок) дээш, эрчимтэй урсгалыг хаалганаас доош тооцно; Δx = 10 мм.</p>
<p><b>Маннинг:</b> Q = (1/n)·A·R<sup>2/3</sup>·S₀<sup>1/2</sup> ⇒ жигд урсгалд n = A·R<sup>2/3</sup>·S₀<sup>1/2</sup>/Q.</p>`,
    safety: "Насосыг асаахаас өмнө буцах савны усны түвшин хангалттай эсэх, хаалт хавхлага хаалттай эсэхийг шалгана. Сувгийн налууг урсгалгүй үед өөрчилнө. Хаалгыг хэт нарийсгаж хананаас ус хальж асгарахаас сэргийлнэ. Цахилгаан холболт газардуулгатай, усан шалан дээр гутал хуурай байх.",
    steps: ["Насосыг асааж зарцуулалт Q-г тохируулах", "Хаалганы нээлт a ба сүүлийн хаалт P-ээр үсрэлтийг сувгийн дунд тогтоох", "Цэгэн хэмжигчээр y₁, y₂-ийг хэмжиж онолын харилцан гүнтэй харьцуулах", "Гадаргуун профайлыг хэмжиж стандарт алхмын тооцоотой тулгах", "Хаалгыг өргөж жигд урсгал тогтоон Маннингийн n-ийг тодорхойлох", "Q эсвэл a-г өөрчилж 3-аас доошгүй үсрэлт хэмжих, E–y диаграмаар дүгнэх"],
    params: [
      { k: "Q", n: "Зарцуулалт Q", u: "л/с", min: 0.5, max: 4, step: 0.1, v: 2 },
      { k: "S", n: "Ёроолын налуу S₀", u: "‰", min: 0, max: 12, step: 0.5, v: 2 },
      { k: "gate", n: "Шлюзийн хаалга суулгасан", bool: true, v: true },
      { k: "a", n: "Хаалганы нээлт a", u: "мм", min: 6, max: 60, step: 1, v: 20 },
      { k: "P", n: "Сүүлийн хаалтын өндөр P", u: "мм", min: 0, max: 120, step: 5, v: 25 },
      { k: "bed", n: "Ёроолын гадаргуу", opts: Object.entries(BEDS).map(([k, v]) => [k, v[0]]), v: "glass" },
      { k: "sB", n: "Цэгэн хэмжигч B-ийн байрлал s", u: "м", min: 0.45, max: 1.32, step: 0.01, v: 0.9 },
    ],
    actions: [{ k: "pump", n: "Насос асаах", icon: "play", pri: true }, { k: "jump", n: "Үсрэлтийг хэмжих", icon: "rec" }, { k: "prof", n: "Профайл хэмжих", icon: "eye" },
      { k: "uni", n: "Жигд урсгал тохируулах" }, { k: "man", n: "Маннингийн n хэмжих", icon: "rec" }],
    chart: { x: "Хувийн энерги E, мм", y: "Гүн y, мм", series: [{ n: "E–y" }] },
    cols: ["Хэмжилт", "Q, л/с", "S₀, ‰", "y₁ / y, мм", "y₂ хэмж., мм", "y₂ онол, мм", "Fr₁ / Fr", "ΔE, мм", "n", "s, м"],
    view: { pos: [0.3, 6.0, 18.2], target: [0.1, 2.3, -0.4] },
    reset() { st.on = false; st.Qc = 0; st.trav = null; st.jm = null; st.prof = []; st.rec = 0; st.R = rng(11); st.sB = +X.p.sB; st.gy = X.p.gate ? +X.p.a / 1000 : 0.26; X.act("pump", { n: "Насос асаах", icon: "play", on: false }); X.result(""); refresh(); },
    onParam(k) {
      if (k === "sB") { if (!st.trav && !st.jm) st.sB = +X.p.sB; place(); return; }
      st.trav = null; st.prof = []; st.jm = null; st.dirty = true;
      if (k === "a" || k === "P" || k === "gate") X.step(1);
    },
    onAction(k) {
      if (k === "pump") { st.on = !st.on; X.act("pump", { n: st.on ? "Насос унтраах" : "Насос асаах", icon: st.on ? "stop" : "play", on: st.on }); if (st.on) X.step(0); st.prof = []; return; }
      if (k === "jump") { if (st.trav) { X.note("Профайлын хэмжилт дуусахыг хүлээнэ үү", true); return; } return recJump(); }
      if (k === "prof") { if (!need()) return; if (st.jm) { X.note("Үсрэлтийн хэмжилт дуусахыг хүлээнэ үү", true); return; } st.prof = []; st.trav = { ph: 0, s: st.sB, next: 0.45 }; X.note("Тэрэг сувгийн дагуу явж 30 мм алхамтай гүн хэмжиж байна…"); return; }
      if (k === "uni") return setUniform();
      if (k === "man") return recN();
    },
    tick(dt) {
      st.t += dt;
      const tq = st.on ? +X.p.Q : 0; if (Math.abs(st.Qc - tq) > 1e-4) { st.Qc += clamp(tq - st.Qc, -1.6 * dt, 1.6 * dt); st.dirty = true; }
      const gt = X.p.gate ? +X.p.a / 1000 : 0.26; if (Math.abs(st.gy - gt) > 1e-5) { st.gy += clamp(gt - st.gy, -0.05 * dt, 0.05 * dt); } sgate.position.y = st.gy * 10; hw.rotation.y = st.gy * 60;
      if (st.dirty && st.g(dt)) { st.dirty = false; compute();
        if (st.res.over && st.t - st.warned > 4) { st.warned = st.t; X.note("⚠ Хаалганы өмнөх ус хананы оройд хүрлээ — нээлтийг ихэсгэх эсвэл зарцуулалтыг багасгана уу", true); }
        shapeWater(); place(); drawOv(); chartE(); }
      if (st.on && st.gS(dt)) fm.scr.set([`Q ${nf(st.Qc * (1 + 0.004 * Math.sin(st.t * 3)), 2)} л/с`]);
      // тэрэг: профайл
      if (st.trav && st.trav.ph === 0) { const d = 0.45 - st.sB; st.sB += clamp(d, -0.35 * dt, 0.35 * dt); if (Math.abs(d) < 1e-3) { st.trav.ph = 1; st.trav.s = 0.45; } place(); }
      else if (st.trav) { st.trav.s += 0.16 * dt; st.sB = Math.min(1.32, st.trav.s);
        if (st.sB >= st.trav.next - 1e-9) { st.prof.push([st.trav.next, reading(st.trav.next) / 1000]); st.trav.next += 0.03; drawOv(); }
        if (st.trav.s >= 1.32) { st.trav = null; X.step(3); const r = st.res; let e = 0, k = 0; for (const [s, h] of st.prof) { e += Math.abs(h - gaugeAt(s)); k++; }
          X.result(`Профайл: ${st.prof.length} цэг хэмжив; стандарт алхмын тооцооноос дундаж хазайлт ${nf(e / Math.max(1, k) * 1000, 2)} мм. ${r.src >= 0 && !r.sub && !r.swept ? `Үсрэлтийн өмнө M3 (эрчимтэй) муруй, үсрэлтийн дараа ${Number.isFinite(r.yn) && r.yEnd > r.yn ? "M1 (ус тулах)" : "M2 (уналтын)"} муруй.` : ""}`);
          X.setParam("sB", +st.sB.toFixed(2)); }
        place(); }
      if (st.jm) { const tg = st.jm.k === 0 ? st.jm.s1 : st.jm.s2, d = tg - st.sB; st.sB += clamp(d, -0.3 * dt, 0.3 * dt); place();
        if (Math.abs(d) < 0.002) { st.jm.t += dt; if (st.jm.t > 0.6) { if (st.jm.k === 0) { st.jm.k = 1; st.jm.t = 0; } else { finJump(); X.setParam("sB", +st.sB.toFixed(2)); } } } }
      // бөөмс
      const r = st.res; pim.visible = !r.dry;
      if (!r.dry) { const q = Q / B, inJ = r.jt >= 0 && r.jt < N && !r.sub && !r.swept;
        for (let i = 0; i < NP; i++) { let s = PS[i]; const h = gaugeAt(s), v = q / h; s += v * dt * 0.6; if (s >= LF - 0.004) { s = 0; PZ[i] = (PR() - 0.5) * 0.85; } PS[i] = s;
          let he = gaugeAt(s); if (r.gOn && s < SGT && s > SGT - 0.05) he = lerp(he, r.a * 0.92, ((s - (SGT - 0.05)) / 0.05) ** 2);
          let yy = he * PE[i] * 10; if (inJ && s > r.jt * DS && s < r.jt * DS + r.Lj * 0.6) yy *= 0.8 + 0.18 * Math.sin(st.t * 9 + i);
          m4.makeTranslation(lx(s), Math.max(0.03, yy), PZ[i]); pim.setMatrixAt(i, m4); }
        pim.instanceMatrix.needsUpdate = true;
        foam.forEach((f, i) => { if (!f.visible) return; const b = f.userData.b * (1 + 0.12 * Math.sin(st.t * 7 + i * 1.7)); f.scale.set(b * 1.6, b * 0.7, 0.46); }); }
    },
    read() {
      const r = st.res; if (r.dry) return [["Насос", "унтраастай"], ["Ёроолын налуу S₀", nf(+X.p.S, 1), "‰"]];
      const q = Q / B, hB = gaugeAt(st.sB);
      return [["Зарцуулалт Q / q", `${nf(st.Qc, 2)} л/с / ${nf(q * 1000, 1)} л/с/м`], ["Критик гүн yc", nf(r.c * 1000, 1), "мм"], ["Жигд гүн yn", Number.isFinite(r.yn) ? nf(r.yn * 1000, 1) : "∞ (хэвтээ)", "мм"],
        ["Налуугийн төрөл", !Number.isFinite(r.yn) ? "хэвтээ (H)" : r.yn > r.c ? "зөөлөн (M)" : "эгц (S)"], ["y₀ (хаалганы өмнө)", nf(fin(r.y0, NaN) * 1000, 1), "мм"],
        ["y₁ / y₂ (онол)", Number.isFinite(r.y1) && !r.sub && !r.swept ? `${nf(r.y1 * 1000, 1)} / ${nf(r.y2t * 1000, 1)}` : "—", "мм"], ["Fr₁ / ΔE", Number.isFinite(r.Fr1) && !r.sub && !r.swept ? `${nf(r.Fr1, 2)} / ${nf(r.dE * 1000, 1)} мм` : "—"],
        ["Үсрэлт", r.sub ? "живсэн хаалга" : r.swept ? "сувгаас гарсан" : r.src < 0 ? "байхгүй" : `s = ${nf(r.jt * DS, 2)} м, L ≈ ${nf(r.Lj * 1000, 0)} мм`],
        ["Хэмжигч B: s / y / Fr", `${nf(st.sB, 2)} м / ${nf(hB * 1000, 1)} мм / ${nf(Fr(hB), 2)}`], ["Сүүлийн хаалтын өмнө", `${nf(r.yEnd * 1000, 1)} мм (H = ${nf(r.Hw * 1000, 1)} мм)`]];
    },
    busy: () => !!st.trav || !!st.jm || Math.abs(st.Qc - (st.on ? +X.p.Q : 0)) > 1e-3,
    snap: () => ({ on: st.on, rec: st.rec, prof: st.prof.map(([s, h]) => [+s.toFixed(3), +h.toFixed(5)]) }),
    load(s) { if (!s) return; st.on = !!s.on; st.Qc = st.on ? +X.p.Q : 0; st.rec = s.rec || 0; st.prof = Array.isArray(s.prof) ? s.prof : []; st.trav = null; st.jm = null; X.act("pump", { n: st.on ? "Насос унтраах" : "Насос асаах", icon: st.on ? "stop" : "play", on: st.on }); st.dirty = true; },
  };
  return I;
};

/* ======================= dam — бетон гравитацийн далангийн тогтворжилт ======================= */
MODES.dam = (X) => {
  // Далангийн огтлол: өндөр 60 м, оройн өргөн 8 м, дээд хажуу босоо, доод хажуу (B − 8)/(60 − 6) налуутай; загвар 1 : 100 (1 дм = 10 м)
  const HD = 60, BC = 8, YK = HD - 6, GC = 23.5, GW = 9.81, SC = 0.1, FY = 1.6, HX = -4.2, ZD = 2.0, ZA = 2.42, AS = 1 / 12000, XD = 6;
  const ICE = [[0, "Мөсгүй (зуны нөхцөл)"], [100, "Мөс 0.6 м — 100 кН/м"], [150, "Мөс 1.0 м — 150 кН/м"], [250, "Мөс 1.5 м (УБ, −39 °C) — 250 кН/м"]];
  const st = { hw: 0, fill: false, fail: null, ft: 0, fv: 0, R: rng(3), rec: 0, g: gate(6), dirty: true, geoK: "", c: {} };
  const Bw = () => +X.p.bH * HD;
  const wx = (x) => HX + x * SC, wy = (yy) => FY + yy * SC; // далангийн координат (м, өсгийөөс) → 3D
  const faceX = (yy, B) => (yy <= YK ? B - (B - BC) * yy / YK : BC);
  // Хүч ба момент (1 м урттай хэсэг, кН, кН·м) — эргэлтийн тэнхлэг: хөл (toe)
  function calc(hw) {
    const B = Bw(), ht = Math.min(+X.p.ht, hw), E = +X.p.E / 100, hs = Math.min(+X.p.hs, hw), kh = +X.p.kh, mu = +X.p.mu, coh = +X.p.c, ice = hw > 1.5 ? +X.p.ice : 0, m = (B - BC) / YK;
    // жин: олон өнцөгт (0,0) (B,0) (BC,YK) (BC,HD) (0,HD)
    const P = [[0, 0], [B, 0], [BC, YK], [BC, HD], [0, HD]]; let A = 0, cx = 0, cy = 0;
    for (let i = 0; i < P.length; i++) { const [x1, y1] = P[i], [x2, y2] = P[(i + 1) % P.length], cr = x1 * y2 - x2 * y1; A += cr; cx += (x1 + x2) * cr; cy += (y1 + y2) * cr; }
    A /= 2; cx /= 6 * A; cy /= 6 * A; const W = GC * A;
    const Pw = 0.5 * GW * hw * hw, Pt = 0.5 * GW * ht * ht, Wt = 0.5 * GW * m * ht * ht;
    const Ps = 0.5 * 9.0 * (1 / 3) * hs * hs, Pe = (7 / 12) * kh * GW * hw * hw, Fe = kh * W;
    // дэд даралт: өсгий γh_w → дренаж γ[h_t + (1−E)(h_w − h_t)] → хөл γh_t
    const u0 = GW * hw, ud = GW * (ht + (1 - E) * Math.max(0, hw - ht)), uB = GW * ht;
    const U1 = XD * (u0 + ud) / 2, x1 = XD * (u0 + 2 * ud) / (3 * (u0 + ud || 1)), U2 = (B - XD) * (ud + uB) / 2, x2 = XD + (B - XD) * (ud + 2 * uB) / (3 * (ud + uB || 1));
    const U = U1 + U2, xU = U > 0 ? (U1 * x1 + U2 * x2) / U : B / 2;
    const V = W + Wt - U, H = Pw + Ps + ice + Fe + Pe - Pt;
    const Mo = Pw * hw / 3 + Ps * hs / 3 + ice * Math.max(0, hw - 0.5) + Fe * cy + Pe * 0.4 * hw + U * (B - xU);
    const Mr = W * (B - cx) + Wt * (m * ht / 3) + Pt * ht / 3;
    const FSo = Mo > 1e-6 ? Mr / Mo : 99, a = V > 0 ? (Mr - Mo) / V : 0, xR = B - a, e = xR - B / 2;
    let sh, sto, Lc = B;
    if (V <= 0) { sh = sto = 0; Lc = 0; }
    else if (Math.abs(e) <= B / 6) { sh = V / B * (1 - 6 * e / B); sto = V / B * (1 + 6 * e / B); }
    else if (e > 0) { Lc = clamp(3 * a, 0, B); sh = 0; sto = Lc > 0.01 * B ? 2 * V / Lc : Infinity; }
    else { Lc = clamp(3 * (B - a), 0, B); sto = 0; sh = Lc > 0.01 * B ? 2 * V / Lc : Infinity; }
    const FSf = H > 1e-6 ? Math.max(0, mu * V / H) : 99, FSs = H > 1e-6 ? Math.max(0, (mu * Math.max(0, V) + coh * Lc) / H) : 99;
    return { B, W, A, cx, cy, Pw, Pt, Wt, Ps, Pe, Fe, ice, U, xU, u0, ud, uB, V, H, Mo, Mr, FSo, FSf, FSs, a, xR, e, sh, sto, Lc, hw, ht, hs, kh, m };
  }
  const req = () => (+X.p.kh > 0 ? [1.3, "онцгой (газар хөдлөлт)"] : st.hw > HD - 3 ? [2.0, "ер бусын (үерийн түвшин)"] : [3.0, "энгийн"]);

  /* ---- 3D ---- */
  const rock = own(X, "#7c6f64", { r: 0.95, flat: true }), conc = own(X, "#c9c5bc", { r: 0.85 }), waterM = own(X, "#2b78c2", { op: 0.6, r: 0.06 }), siltM = own(X, "#7a5c3e", { r: 1 });
  X.add(mesh(bgeo(16.2, FY, 4.8, 0, FY / 2, 0), rock), 0, 0, 0);
  X.tag(X.g.children[X.g.children.length - 1], "Суурь хад (гранит): μ, c — бетон–хадны холбоо");
  const piv = new T.Group(); X.add(piv, 0, 0, 0);
  const body = new T.Group(); piv.add(body);
  let damM = null; const gal = mesh(new T.PlaneGeometry(0.3, 0.3), basic(X, { c: "#111827" })), drn = mesh(bgeo(0.03, 1, 0.01, 0, -0.5, 0), basic(X, { c: "#0ea5e9" })), grt = mesh(bgeo(0.06, 1.2, 0.01, 0, -0.6, 0), basic(X, { c: "#64748b" }));
  body.add(gal); X.g.add(drn, grt);
  const res = mesh(bgeo(1, 1, ZD * 2 - 0.04, 0.5, 0.5, 0), waterM); res.renderOrder = 1; X.g.add(res);
  X.tag(res, "Усан сан (дээд бьеф)");
  const silt = mesh(bgeo(1, 1, ZD * 2 - 0.05, 0.5, 0.5, 0), siltM); X.g.add(silt); X.tag(silt, "Лайдан (хурдас): γ' = 9 кН/м³, φ = 30° → Ka = 1/3");
  const iceM = mesh(bgeo(1, 0.1, ZD * 2 - 0.05, 0.5, -0.05, 0), own(X, "#e0f2fe", { op: 0.92, r: 0.2 })); X.g.add(iceM); X.tag(iceM, "Мөсөн бүрхүүл — дулааны тэлэлтийн түлхэлт");
  let tailM = null;
  const flood = mesh(bgeo(1, 1, ZD * 2, 0.5, 0.5, 0), waterM); flood.visible = false; X.g.add(flood);
  // сумнууд (урд талд, z = ZA)
  const AR = {}; const mk = (k, c, nm) => { const a = arrow(X, c, 0.05); X.g.add(a.g); const an = new T.Object3D(); a.g.add(an); a.lab = X.label(nm, an); AR[k] = a; return a; };
  mk("W", "#334155", "W"); mk("P", "#1d4ed8", "P"); mk("U", "#0891b2", "U"); mk("S", "#92400e", "Pл"); mk("I", "#7dd3fc", "Pм"); mk("E", "#c026d3", "kW"); mk("D", "#7c3aed", "Pe"); mk("T", "#2563eb", "Pt"); mk("R", "#dc2626", "R");
  const third = mesh(bgeo(1, 0.05, 0.02, 0.5, 0, 0), basic(X, { c: "#16a34a" })); X.g.add(third);
  const rdot = mesh(new T.SphereGeometry(0.09, 14, 10), basic(X, { c: "#dc2626" })); X.g.add(rdot);
  const lbRes = X.label("Усан сан", [HX - 2.2, 2, 0]), lbT = X.label("Доод бьеф", [3.2, 2, 0]), lbMid = X.label("Дунд гурав", [0, FY - 0.42, ZA]);
  function hArrow(a, xTip, yy, len, dir) { a.set(len); a.g.rotation.z = dir > 0 ? -Math.PI / 2 : Math.PI / 2; a.g.position.set(xTip - dir * len, yy, ZA); a.g.children[2].position.y = 0; a.lab.show(len > 0.05 && !st.fail); }
  function build() {
    const B = Bw(), key = B.toFixed(2);
    if (st.geoK !== key) {
      st.geoK = key; if (damM) { body.remove(damM); damM.geometry.dispose(); }
      const s = new T.Shape(); s.moveTo(0, 0); s.lineTo(B * SC, 0); s.lineTo(BC * SC, YK * SC); s.lineTo(BC * SC, HD * SC); s.lineTo(0, HD * SC); s.lineTo(0, 0);
      damM = mesh(new T.ExtrudeGeometry(s, { depth: ZD * 2, bevelEnabled: false }).translate(0, 0, -ZD), conc); damM.castShadow = damM.receiveShadow = true; body.add(damM);
      X.tag(damM, `Бетон гравитацийн далан: H = ${HD} м, B = ${nf(B, 1)} м (B/H = ${nf(+X.p.bH, 2)}), γ = ${GC} кН/м³ — масштаб 1 : 100`);
      gal.position.set(5.5 * SC, 5.5 * SC, ZD + 0.004);
    }
    piv.position.set(HX + B * SC, FY, 0); body.position.set(-B * SC, 0, 0);
    drn.position.set(wx(XD), wy(4), ZD + 0.006); drn.scale.y = 0.4 + 1.0; grt.position.set(wx(1.5), FY, ZD + 0.006);
    const ht = +X.p.ht, k2 = `${key}|${ht}`;
    if (st.tailK !== k2) { st.tailK = k2; if (tailM) { X.g.remove(tailM); tailM.geometry.dispose(); tailM = null; }
      if (ht > 0.2) { const s = new T.Shape(), xf = (yy) => wx(faceX(yy, B)); s.moveTo(xf(0), FY); s.lineTo(7.95, FY); s.lineTo(7.95, wy(ht)); s.lineTo(xf(ht), wy(ht)); if (ht > YK) s.lineTo(xf(YK), wy(YK)); s.lineTo(xf(0), FY);
        tailM = mesh(new T.ExtrudeGeometry(s, { depth: ZD * 2 - 0.04, bevelEnabled: false }).translate(0, 0, -ZD + 0.02), waterM); tailM.renderOrder = 1; X.g.add(tailM); X.tag(tailM, "Доод бьеф (тайлын ус)"); } }
  }
  function scene3() {
    const c = st.c, hw = st.hw, B = c.B, failing = !!st.fail;
    const lvl = failing ? st.flv : hw;
    res.visible = lvl > 0.05; res.scale.set(HX - 0.005 + 7.95, lvl * SC, 1); res.position.set(-7.95, FY, 0);
    const hs = Math.min(+X.p.hs, Math.max(lvl, +X.p.hs * (failing ? 1 : 0))); silt.visible = +X.p.hs > 0.2; silt.scale.set(HX - 0.006 + 7.95, Math.max(0.001, +X.p.hs * SC), 1); silt.position.set(-7.95, FY, 0); void hs;
    iceM.visible = +X.p.ice > 0 && lvl > 1.5; iceM.scale.set(HX - 0.006 + 7.95, 1, 1); iceM.position.set(-7.95, wy(lvl) + 0.02, 0);
    if (tailM) tailM.visible = !failing;
    lbRes.show(lvl > 0.5); lbRes.pos[1] = wy(Math.max(lvl, 8)) + 0.3; lbT.pos[1] = wy(Math.max(+X.p.ht, 4)) + 0.3; lbT.pos[0] = HX + B * SC + 1.6;
    // сумнууд
    const S = AS * 1, xh = HX - 0.02;
    for (const a of Object.values(AR)) if (failing) { a.g.visible = false; a.lab.show(false); }
    third.visible = rdot.visible = !failing; lbMid.show(!failing);
    if (failing) return;
    AR.W.set(c.W * S); AR.W.g.rotation.z = Math.PI; AR.W.g.position.set(wx(c.cx), wy(c.cy), ZA); AR.W.lab.show(true);
    hArrow(AR.P, xh, wy(hw / 3), c.Pw * S, 1);
    hArrow(AR.S, xh, wy(c.hs / 3), c.Ps * S * 4, 1);
    hArrow(AR.I, xh, wy(Math.max(0, hw - 0.5)), c.ice * S * 12, 1);
    hArrow(AR.D, xh, wy(0.4 * hw), c.Pe * S, 1);
    AR.E.set(c.Fe * S); AR.E.g.rotation.z = -Math.PI / 2; AR.E.g.position.set(wx(c.cx), wy(c.cy), ZA); AR.E.lab.show(c.Fe > 1);
    hArrow(AR.T, wx(faceX(c.ht / 3, B)) + 0.02, wy(c.ht / 3), c.Pt * S * 3, -1);
    AR.U.set(c.U * S); AR.U.g.rotation.z = 0; AR.U.g.position.set(wx(c.xU), FY - c.U * S, ZA); AR.U.lab.show(c.U > 1);
    const Rm = Math.hypot(c.H, c.V), len = Rm * S, dx = c.H / (Rm || 1), dy = -c.V / (Rm || 1), xr = clamp(c.xR, -B, 2 * B);
    AR.R.set(len); AR.R.g.rotation.z = Math.atan2(-dx, dy); AR.R.g.position.set(wx(xr) - dx * len, FY - dy * len, ZA + 0.04); AR.R.lab.show(c.V > 0); AR.R.g.children[2].position.y = len * 0.45;
    third.scale.x = B / 3 * SC; third.position.set(wx(B / 3), FY + 0.03, ZA); lbMid.pos[0] = wx(B * 0.62) + 0.35;
    rdot.position.set(wx(clamp(c.xR, 0, B)), FY + 0.03, ZA + 0.02);
  }
  /* ---- overlay: суурийн даралт ---- */
  const ov = X.overlay({ title: "Суурийн даралт ба тогтворжилт", w: 320, h: 168 });
  function drawOv() {
    const c = st.c, cx = ov.ctx, W = ov.W, H = ov.H; cx.fillStyle = "#0b1020"; cx.fillRect(0, 0, W, H);
    const L0 = 14, R0 = 14, y0 = 64, B = c.B, sx = (x) => L0 + x / B * (W - L0 - R0), smax = Math.max(800, c.sh, c.sto, c.u0) * 1.05, sy = (v) => v / smax * 46;
    cx.fillStyle = "#64748b"; cx.fillRect(L0, y0 - 3, W - L0 - R0, 3);
    // дэд даралт (доош, цэнхэр), эффектив хүчдэл (дээш, улбар шар)
    cx.beginPath(); cx.moveTo(sx(0), y0); cx.lineTo(sx(0), y0 + sy(c.u0)); cx.lineTo(sx(XD), y0 + sy(c.ud)); cx.lineTo(sx(B), y0 + sy(c.uB)); cx.lineTo(sx(B), y0); cx.closePath(); cx.fillStyle = "rgba(14,165,233,.45)"; cx.fill();
    cx.beginPath(); if (Math.abs(c.e) <= B / 6) { cx.moveTo(sx(0), y0 - 3); cx.lineTo(sx(0), y0 - 3 - sy(c.sh)); cx.lineTo(sx(B), y0 - 3 - sy(c.sto)); cx.lineTo(sx(B), y0 - 3); }
    else if (c.e > 0) { cx.moveTo(sx(B - c.Lc), y0 - 3); cx.lineTo(sx(B), y0 - 3 - sy(Math.min(c.sto, smax))); cx.lineTo(sx(B), y0 - 3); } else { cx.moveTo(sx(0), y0 - 3); cx.lineTo(sx(0), y0 - 3 - sy(Math.min(c.sh, smax))); cx.lineTo(sx(c.Lc), y0 - 3); }
    cx.closePath(); cx.fillStyle = "rgba(251,146,60,.75)"; cx.fill();
    line(cx, sx(B / 3), y0 - 54, sx(B / 3), y0 + 4, 1, "#4ade80", [3, 3]); line(cx, sx(2 * B / 3), y0 - 54, sx(2 * B / 3), y0 + 4, 1, "#4ade80", [3, 3]);
    const xr = clamp(c.xR, 0, B); cx.fillStyle = "#f87171"; cx.beginPath(); cx.arc(sx(xr), y0 - 1.5, 4, 0, TAU); cx.fill();
    txt(cx, `σ өсгий ${sp(c.sh)} кПа`, L0, 9, { f: F(10, 700), c: c.sh <= 0.5 ? "#fca5a5" : "#fed7aa" }); txt(cx, `σ хөл ${sp(c.sto)} кПа`, W - R0, 9, { f: F(10, 700), a: "right", c: "#fed7aa" });
    txt(cx, `u: ${sp(c.u0)} → ${sp(c.ud)} → ${sp(c.uB)} кПа`, W / 2, y0 + 20, { f: F(9.5, 600), a: "center", c: "#7dd3fc" });
    const [rq] = req(), ok = (v, r) => (v >= r ? "#86efac" : v >= 1 ? "#fde68a" : "#fca5a5");
    txt(cx, `FS хөмрөлт ${c.FSo > 50 ? "∞" : nf(c.FSo, 2)}`, L0, y0 + 42, { f: F(12, 800), c: ok(c.FSo, 1.5) });
    txt(cx, `FS гулсалт ${c.FSs > 50 ? "∞" : nf(c.FSs, 2)}`, W / 2 + 6, y0 + 42, { f: F(12, 800), c: ok(c.FSs, rq) });
    txt(cx, `e = ${nf(c.e, 2)} м ${Math.abs(c.e) <= B / 6 ? "≤" : ">"} B/6 = ${nf(B / 6, 2)} м`, L0, y0 + 62, { f: F(10.5, 700), c: Math.abs(c.e) <= B / 6 ? "#86efac" : "#fca5a5" });
    txt(cx, `μ-ээр л: ${c.FSf > 50 ? "∞" : nf(c.FSf, 2)}`, W / 2 + 6, y0 + 62, { f: F(10.5, 700), c: "#cbd5e1" });
    txt(cx, st.fail ? (st.fail === "slide" ? "ЭВДРЭЛ: суурийн дагуу гулсав" : "ЭВДРЭЛ: хөлөөрөө хөмөрлөө") : `h_w = ${nf(st.hw, 1)} м · ΣV ${nf(c.V / 1000, 1)} · ΣH ${nf(c.H / 1000, 1)} МН/м`, L0, y0 + 84, { f: F(10.5, 800), c: st.fail ? "#fca5a5" : "#e2e8f0" });
  }
  function chartFS() {
    const o = [], s = [];
    for (let h = 0; h <= HD + 4; h += 2) { const c = calc(h); o.push([h, +Math.min(8, c.FSo).toFixed(3)]); s.push([h, +Math.min(8, c.FSs).toFixed(3)]); }
    const [rq] = req();
    X.chartCfg({ x: "Усан сангийн түвшин h_w, м", y: "Нөөцийн коэффициент FS", type: "line", xr: [0, HD + 4], yr: [0, 8], logy: false, fit: false,
      series: [{ n: "FS хөмрөлт", c: "#2563eb" }, { n: "FS гулсалт (μ, c)", c: "#e11d48" }, { n: "Одоо", c: "#0f172a" }],
      lines: [{ y: 1, n: "FS = 1", c: "#dc2626" }, { y: 1.5, n: "1.5", c: "#64748b" }, { y: rq, n: `шаардл. ${rq}`, c: "#16a34a" }, { x: HD, n: "орой", c: "#94a3b8" }] });
    X.plotSet(0, o); X.plotSet(1, s); X.plotSet(2, [[st.hw, +Math.min(8, st.c.FSs).toFixed(3)]]);
  }
  function update(full) { st.c = calc(st.hw); build(); scene3(); drawOv(); if (full) chartFS(); else X.plotSet(2, [[st.hw, +Math.min(8, st.c.FSs).toFixed(3)]]); }
  function startFail(kind) {
    if (st.fail) return; st.fail = kind; st.ft = 0; st.fv = 0; st.flv = st.hw; st.fill = false;
    const c = st.c; X.row([nf(st.hw, 1), nf(+X.p.ht, 0), String(+X.p.E), nf(+X.p.kh, 2), nf(c.V / 1000, 2), nf(c.H / 1000, 2), nf(c.FSo, 2), nf(c.FSs, 2), nf(c.e / c.B, 3), sp(c.sh), sp(c.sto), kind === "slide" ? "ГУЛСАЛТ" : "ХӨМРӨЛТ"]);
    X.result(`<b>Далан эвдэрлээ</b> (h_w = ${nf(st.hw, 1)} м): ${kind === "slide" ? `гулсалтын нөөц FS = (μΣV + c·B′)/ΣH = ${nf(c.FSs, 2)} &lt; 1 — суурийн хавтгайн дагуу доош гулсав` : `хөмрөлтийн нөөц FS = ΣM<sub>R</sub>/ΣM<sub>O</sub> = ${nf(c.FSo, 2)} &lt; 1 — хөлөө тойрон хөмөрлөө`}. Дэд даралтыг дренажаар бууруулах, суурийн өргөнийг ихэсгэх, хад–бетоны холбоог (c) сайжруулах, анкержуулах арга хэмжээ шаардлагатай. «Сэргээх»-ээр загварыг шинээр босгоно.`);
    X.note(kind === "slide" ? "FS гулсалт < 1 — далан гулсаж байна!" : "FS хөмрөлт < 1 — далан хөмөрч байна!", true); X.step(4);
  }
  function rebuild() { st.fail = null; st.ft = 0; st.fv = 0; piv.rotation.z = 0; flood.visible = false; st.hw = +X.p.hw; st.fill = false; st.dirty = true; X.act("fill", { n: "Усан санг дүүргэх", icon: "drop", on: false }); }

  const I = {
    title: "Бетон гравитацийн далангийн тогтворжилт",
    goal: "60 м өндөр бетон гравитацийн далангийн огтлолд үйлчлэх <b>ачааллын хослол</b> — өөрийн жин, усны гидростатик түлхэлт, <b>дэд даралт</b> (дренажийн үр ашиг), лайдан, <b>мөсний түлхэлт</b>, <b>псевдо-статик газар хөдлөлт</b> (Вестергаардын гидродинамик даралт) — -ыг тооцож, <b>хөмрөлт ба гулсалтын нөөцийн коэффициент</b>, тэнцүү үйлчлэгчийн байрлал (дунд гурав), суурийн даралтыг тодорхойлох; усны түвшнээс хамаарсан FS-ийн муруйг байгуулж эвдрэлийн нөхцөлийг харах.",
    kit: ["Далангийн огтлолын загвар 1 : 100 (H = 60 м, оройн өргөн 8 м)", "Суурь хад: гранит, үрэлт μ, наалдац c", "Цементжүүлэлтийн хөшиг ба дренажийн галерей (өсгийөөс 6 м)", "Пьезометр (дэд даралт), лайдангийн хэмжилт", "Тооцооны хүснэгт: USBR / СП 40.13330 (СНиП 2.06.06-85)"],
    theory: `<p><b>Хүчнүүд</b> (1 м урт): W = γ<sub>б</sub>·A (γ<sub>б</sub> = 23.5 кН/м³); P = ½γ<sub>w</sub>h<sub>w</sub>² (h<sub>w</sub>/3 өндөрт); P<sub>t</sub> = ½γ<sub>w</sub>h<sub>t</sub>²; лайдан P<sub>л</sub> = ½γ′K<sub>a</sub>h<sub>s</sub>² (γ′ = 9 кН/м³, K<sub>a</sub> = 1/3); мөс P<sub>м</sub> = 100–250 кН/м; газар хөдлөлт F = k<sub>h</sub>·W (хүндийн төвд), Вестергаард P<sub>e</sub> = (7/12)k<sub>h</sub>γ<sub>w</sub>h<sub>w</sub>² (0.4h<sub>w</sub> өндөрт).</p>
<p><b>Дэд даралт:</b> өсгийд γ<sub>w</sub>h<sub>w</sub>, дренажийн шугамд γ<sub>w</sub>[h<sub>t</sub> + (1 − E)(h<sub>w</sub> − h<sub>t</sub>)], хөлд γ<sub>w</sub>h<sub>t</sub> (E — дренажийн үр ашиг, USBR: E = 2/3).</p>
<p><b>Хөмрөлт:</b> FS<sub>o</sub> = ΣM<sub>R</sub> / ΣM<sub>O</sub> ≥ 1.5 (хөлийг тойрон). <b>Гулсалт</b> (зүсэлт–үрэлт): FS<sub>s</sub> = (μ·ΣV + c·B′) / ΣH ≥ 3.0 энгийн, 2.0 ер бусын, 1.3 онцгой хослол; зөвхөн үрэлтээр μΣV/ΣH ≥ 1.0–1.5.</p>
<p><b>Тэнцүү үйлчлэгч:</b> x = (ΣM<sub>R</sub> − ΣM<sub>O</sub>)/ΣV хөлөөс; e = B/2 − x. |e| ≤ B/6 (дунд гурав) бол σ = ΣV/B·(1 ± 6e/B) — өсгийд суналтгүй. e &gt; B/6 үед ан цав үүсч σ<sub>max</sub> = 2ΣV/(3x), шахагдах урт B′ = 3x.</p>`,
    safety: "Бодит далангийн тогтворжилтыг зөвхөн эрх бүхий инженер, норм (СП 40.13330, СП 58.13330, USBR/USACE)-ын дагуу тооцно. Газар хөдлөлтийн эрчим 8 баллын бүсэд (Улаанбаатар) динамик шинжилгээ шаардлагатай. Усан сангийн түвшнийг хурдан өөрчлөх нь дэд даралт, лайдангийн тогтворжилтод аюултай.",
    steps: ["Усан санг хэвийн түвшинд (≈ 55 м) хүртэл дүүргэж хүчний диаграмыг ажиглах", "Дренажийн үр ашгийг 0 ба 67 %-д харьцуулж дэд даралтын нөлөөг тодорхойлох", "Лайдан, мөс, газар хөдлөлтийн ачааллыг нэмж FS-ийн өөрчлөлтийг бүртгэх", "Тэнцүү үйлчлэгч дунд гуравт орж байгаа эсэх, өсгийд суналт үүсэх эсэхийг шалгах", "Ачааллыг ихэсгэж (эсвэл B/H-ийг багасгаж) эвдрэлийн нөхцөлийг ажиглах", "FS ≥ шаардлага хангах хамгийн бага суурийн өргөнийг тодорхойлох"],
    params: [
      { k: "hw", n: "Усан сангийн түвшин h_w (суурийн дээш)", u: "м", min: 0, max: 64, step: 1, v: 55 },
      { k: "ht", n: "Доод бьефийн түвшин h_t", u: "м", min: 0, max: 20, step: 1, v: 6 },
      { k: "E", n: "Дренажийн үр ашиг E", u: "%", min: 0, max: 100, step: 5, v: 65 },
      { k: "hs", n: "Лайдангийн зузаан h_s", u: "м", min: 0, max: 30, step: 1, v: 10 },
      { k: "ice", n: "Мөсний түлхэлт", opts: ICE, v: 0 },
      { k: "kh", n: "Газар хөдлөлтийн коэффициент k_h", u: "", min: 0, max: 0.3, step: 0.02, v: 0 },
      { k: "mu", n: "Үрэлтийн коэффициент μ (бетон–хад)", u: "", min: 0.4, max: 0.85, step: 0.05, v: 0.7 },
      { k: "c", n: "Наалдац c (бетон–хад)", u: "кПа", min: 0, max: 1000, step: 50, v: 700 },
      { k: "bH", n: "Суурийн өргөн / өндөр B/H", u: "", min: 0.55, max: 1.0, step: 0.05, v: 0.75 },
    ],
    actions: [{ k: "fill", n: "Усан санг дүүргэх", icon: "drop", pri: true }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "rb", n: "Сэргээх", icon: "reset" }],
    chart: { x: "Усан сангийн түвшин h_w, м", y: "Нөөцийн коэффициент FS", series: [{ n: "FS хөмрөлт" }, { n: "FS гулсалт" }] },
    cols: ["h_w, м", "h_t, м", "E, %", "k_h", "ΣV, МН/м", "ΣH, МН/м", "FS хөмр.", "FS гулс.", "e/B", "σ өсгий, кПа", "σ хөл, кПа", "Дүгнэлт"],
    view: { pos: [-0.6, 10.5, 21.5], target: [-1.7, 4.6, 0] },
    reset() { rebuild(); st.R = rng(3); st.rec = 0; X.result(""); update(true); },
    onParam(k) {
      if (st.fail) { X.note("Далан эвдэрсэн байна — «Сэргээх» товчоор загварыг шинээр босгоно уу", true); return; }
      if (k === "hw") { st.fill = false; st.hw = +X.p.hw; X.act("fill", { n: "Усан санг дүүргэх", icon: "drop", on: false }); X.step(0); }
      if (k === "E") X.step(1); if (k === "hs" || k === "ice" || k === "kh") X.step(2);
      st.dirty = true;
    },
    onAction(k) {
      if (k === "rb") { rebuild(); update(true); X.result(""); return; }
      if (st.fail) { X.note("Далан эвдэрсэн — эхлээд «Сэргээх»", true); return; }
      if (k === "fill") { if (+X.p.hw < 1 && !st.fill) { X.setParam("hw", 55); X.note("Хэвийн түвшин (55 м) хүртэл дүүргэнэ"); } st.fill = !st.fill; if (st.fill && st.hw >= +X.p.hw - 0.01) st.hw = 0; X.act("fill", { n: st.fill ? "Зогсоох" : "Усан санг дүүргэх", icon: st.fill ? "pause" : "drop", on: st.fill }); return; }
      if (k === "rec") {
        const c = st.c, [rq, kind] = req(), ok = c.FSo >= 1.5 && c.FSs >= rq && Math.abs(c.e) <= c.B / 6 + 1e-6;
        X.row([nf(st.hw, 1), nf(+X.p.ht, 0), String(+X.p.E), nf(+X.p.kh, 2), nf(c.V / 1000, 2), nf(c.H / 1000, 2), c.FSo > 50 ? "∞" : nf(c.FSo, 2), c.FSs > 50 ? "∞" : nf(c.FSs, 2), nf(c.e / c.B, 3), sp(c.sh), sp(c.sto), ok ? "хангана" : "хангахгүй"]); st.rec++;
        X.step(3); if (st.rec >= 3) X.step(5);
        X.result(`h<sub>w</sub> = ${nf(st.hw, 1)} м (${kind} хослол): ΣV = ${nf(c.V / 1000, 2)} МН/м (W = ${nf(c.W / 1000, 2)}, U = ${nf(c.U / 1000, 2)}), ΣH = ${nf(c.H / 1000, 2)} МН/м. FS<sub>хөмр</sub> = <b>${c.FSo > 50 ? "∞" : nf(c.FSo, 2)}</b> (≥ 1.5), FS<sub>гулс</sub> = <b>${c.FSs > 50 ? "∞" : nf(c.FSs, 2)}</b> (≥ ${rq}), зөвхөн үрэлтээр ${c.FSf > 50 ? "∞" : nf(c.FSf, 2)}. Тэнцүү үйлчлэгч хөлөөс ${nf(c.a, 1)} м, e = ${nf(c.e, 2)} м ${Math.abs(c.e) <= c.B / 6 ? "— дунд гуравт" : "— <b>дунд гуравнаас гарсан</b> (өсгийд ан цав)"}; σ<sub>өсгий</sub> = ${sp(c.sh)} кПа, σ<sub>хөл</sub> = ${sp(c.sto)} кПа. Дүгнэлт: <b>${ok ? "тогтвортой — шаардлага хангана" : "шаардлага хангахгүй"}</b>.`);
      }
    },
    tick(dt) {
      if (st.fill && !st.fail) { const tg = +X.p.hw; st.hw = Math.min(tg, st.hw + 4 * dt); if (st.hw >= tg) { st.fill = false; X.act("fill", { n: "Усан санг дүүргэх", icon: "drop", on: false }); X.step(0); } st.dirty = true; }
      if (st.dirty && st.g(dt)) { const full = !st.fill; st.dirty = false; update(full); if (!st.fail && (st.c.FSo < 1 || st.c.FSs < 1)) startFail(st.c.FSo < 1 && st.c.FSo <= st.c.FSs ? "over" : "slide"); }
      if (st.fail) {
        st.ft += dt; const c = st.c;
        if (st.fail === "slide") { const d = Math.min(1.6, 0.5 * 2.2 * st.ft * st.ft); piv.position.x = HX + c.B * SC + d; piv.rotation.z = -Math.min(0.06, d * 0.04); }
        else { const lim = Math.PI - Math.atan2(YK, c.B - BC); st.fv += 1.6 * Math.sin(Math.min(lim, -piv.rotation.z) + 0.15) * dt; const a = Math.min(lim, -piv.rotation.z + st.fv * dt); piv.rotation.z = -a; if (a >= lim) st.fv = 0; }
        st.flv = Math.max(0, st.flv - 22 * dt * Math.min(1, st.ft)); const f = Math.min(1, st.ft / 1.5) * Math.max(0, 1 - (st.ft - 3) / 5);
        flood.visible = f > 0.01; flood.scale.set(7.95 - (HX + c.B * SC), Math.max(0.001, f * 1.6), 1); flood.position.set(piv.position.x, FY, 0); flood.scale.x = Math.max(0.01, 7.95 - piv.position.x);
        if (st.ft < 9) scene3();
      }
    },
    read() {
      const c = st.c, [rq, kind] = req();
      return [["Усан сангийн түвшин h_w", nf(st.hw, 1), "м"], ["Хослол", `${kind} (FS гулс. ≥ ${rq})`], ["Жин W / дэд даралт U", `${nf(c.W / 1000, 2)} / ${nf(c.U / 1000, 2)}`, "МН/м"],
        ["Хэвтээ түлхэлт P / ΣH", `${nf(c.Pw / 1000, 2)} / ${nf(c.H / 1000, 2)}`, "МН/м"], ["ΣV (цэвэр)", nf(c.V / 1000, 2), "МН/м"],
        ["FS хөмрөлт", c.FSo > 50 ? "∞" : nf(c.FSo, 2)], ["FS гулсалт (μ, c) / μ-ээр", `${c.FSs > 50 ? "∞" : nf(c.FSs, 2)} / ${c.FSf > 50 ? "∞" : nf(c.FSf, 2)}`],
        ["Эксцентриситет e / B/6", `${nf(c.e, 2)} / ${nf(c.B / 6, 2)}`, "м"], ["σ өсгий / хөл", `${sp(c.sh)} / ${sp(c.sto)}`, "кПа"], ["Төлөв", st.fail ? "ЭВДЭРСЭН" : st.fill ? "дүүргэж байна" : "тогтвортой"]];
    },
    busy: () => st.fill || (!!st.fail && st.ft < 9),
    snap: () => ({ hw: +st.hw.toFixed(2), fail: st.fail, rec: st.rec }),
    load(s) { if (!s) return; st.hw = clamp(+s.hw || 0, 0, 64); st.rec = s.rec || 0; if (s.fail && !st.fail) { st.c = calc(st.hw); st.fail = s.fail; st.ft = 9; st.flv = 0; } else if (!s.fail && st.fail) rebuild(); st.dirty = true; },
  };
  return I;
};

/* ======================= spill — огее ус халиагуур, USBR энерги сааруулагч ======================= */
MODES.spill = (X) => {
  // Бодит хэмжээ (м): тооцооны даралт H_d = 5 м, орой голын ёроолоос 22 м, 3 × 8 м нүх, 2 м тулгуур; загвар 1 : 80 (1 дм = 8 м)
  const HDS = 5, PC = 22, NB = 3, BWd = 8, WT = NB * BWd + 2 * 2, SC = 0.125, XC = -3.6, Y0 = 1.0, ZW = WT * SC / 2, LR = 80;
  const XU = -0.27 * HDS, RB = 8, TH = Math.atan(1 / 0.75), XMIN = (-7.7 - XC) / SC, XMAX = (7.9 - XC) / SC;
  const PATM = 101.325 * (1 - 2.25577e-5 * 1350) ** 5.2559, HATM = PATM / 9.81, HV = 1.23 / 9.81;
  const TYP = { 1: ["USBR I (хоосон хавтгай)", 6.1, 1.0], 2: ["USBR II (налуу блок + шүдэт босго)", 4.3, 1.05], 3: ["USBR III (блок, саад блок, босго)", 2.7, 1.0] };
  const BR = 35, SR = 0.0012, NR = 0.035;
  const st = { c: {}, R: rng(17), rec: 0, sweep: null, gA: 0, dirty: true, sKey: "", g: gate(8), t: 0 };
  const X0 = (x) => XC + x * SC, Y = (z) => Y0 + z * SC;
  const xT = (1.333 * 2 * HDS ** 0.85 / 1.85) ** (1 / 0.85), yT = xT ** 1.85 / (2 * HDS ** 0.85);
  const yUp = (x) => { const u = x + 0.27 * HDS; return 0.724 * u ** 1.85 / HDS ** 0.85 + 0.126 * HDS - 0.4315 * HDS ** 0.375 * u ** 0.625; };
  const geo = () => { const db = +X.p.db, xf = xT + RB * Math.sin(TH) + (PC - yT + db - RB * (1 - Math.cos(TH))) / 1.333, x1 = xf - RB * Math.sin(TH); return { db, xf, x1 }; };
  function zs(x, G) { // бетон/ёроолын гадаргуу (м, голын ёроолоос)
    if (x < XU) return 2; if (x <= 0) return PC - yUp(x); if (x <= xT) return PC - x ** 1.85 / (2 * HDS ** 0.85);
    if (x <= G.x1) return PC - yT - 1.333 * (x - xT);
    if (x <= G.xf) { const dx = G.xf - x; return -G.db + RB - Math.sqrt(Math.max(0, RB * RB - dx * dx)); }
    if (x <= G.xs) return -G.db; if (x <= G.xs + 0.6) return -G.db + G.hs; const xr = G.xs + 0.6 + 2 * Math.max(0, G.db - G.hs); if (x <= xr) return -G.db + G.hs + (x - G.xs - 0.6) / 2; return 0;
  }
  const Cof = (H) => 2.18 * clamp((H / HDS) ** 0.12, 0.8, 1.06);
  const Qfree = (H) => (H <= 0 ? 0 : Cof(H) * NB * (BWd - 2 * 0.045 * H) * H ** 1.5);
  const Qg = (H, a) => 0.7 * NB * BWd * a * Math.sqrt(2 * G * Math.max(0.01, H - a / 2));
  const Qof = (H, a) => (a <= 0.001 || H <= 0 ? 0 : Math.min(Qfree(H), Qg(H, a)));
  function yRiv(Q) { const f = (y) => (1 / NR) * BR * y * (BR * y / (BR + 2 * y)) ** (2 / 3) * Math.sqrt(SR) - Q; let a = 0.01, b = 30; for (let i = 0; i < 50; i++) { const m = (a + b) / 2; if (f(m) > 0) b = m; else a = m; } return Math.max(0.8, (a + b) / 2); }
  const conj = (y, q) => { const Fr = q / y / Math.sqrt(G * y); return y / 2 * (Math.sqrt(1 + 8 * Fr * Fr) - 1); };
  function ySup(E, q, phi = 0.92) { const yc = Math.cbrt(q * q / G); let a = 1e-3, b = yc; for (let i = 0; i < 60; i++) { const m = (a + b) / 2; if (m + q * q / (2 * G * phi * phi * m * m) > E) a = m; else b = m; } return (a + b) / 2; }
  function hyd(H, a, typ, db, dTW) {
    const Q = Qof(H, a), q = Q / WT, Gd = geo(), r = { Q, q, H, a, free: a >= 0.8 * H || Qfree(H) <= Qg(H, a) };
    const yr = yRiv(Q) + dTW, TW = Math.max(0.3, db + yr); r.yr = yr; r.TW = TW;
    if (Q < 0.5) { Object.assign(r, { dry: true }); return r; }
    const E0 = PC + db + H, y1 = ySup(E0, q), V1 = q / y1, Fr1 = V1 / Math.sqrt(G * y1), y2 = conj(y1, q);
    const E1 = y1 + V1 * V1 / (2 * G), dEj = (y2 - y1) ** 3 / (4 * y1 * y2), E3 = TW + (q / TW) ** 2 / (2 * G);
    const [, kL, kT] = TYP[typ], Lj = kL * y2;
    // доод бьеф хүрэлцэхгүй бол H3 муруйгаар үсрэлт доош түлхэгдэнэ
    let xj = 0, y = y1; if (TW < y2) { const n = 0.014; for (let k = 0; k < 600; k++) { if (conj(y, q) <= TW) break; const V = q / y, Fr2 = V * V / (G * y); if (Fr2 <= 1.02) break; y -= (n * n * V * V / y ** (4 / 3)) / (1 - Fr2) * 0.25; xj += 0.25; } }
    const Vc = Math.sqrt(2 * G * H / 3), pmin = H > HDS ? -0.65 * HDS * ((H / HDS) ** 2 - 1) : 0.3 * H * (1 - H / HDS);
    Object.assign(r, { dry: false, E0, y1, V1, Fr1, y2, E1, dEj, eta: dEj / E1, etaT: (E0 - E3) / E0, Lj, xj, yj: y, ratio: TW / y2, need: kT * y2, sigT: (HATM - HV + y1) / (V1 * V1 / (2 * G)), sigC: (HATM - HV + pmin) / (Vc * Vc / (2 * G)), pmin, xf: Gd.xf });
    return r;
  }
  const design = () => { const db = +X.p.db, E0 = PC + db + HDS, Q = Qfree(HDS), q = Q / WT, y1 = ySup(E0, q); return { Qd: Q, y2d: conj(y1, q), y1d: y1, Fr: q / y1 / Math.sqrt(G * y1) }; };

  /* ---- 3D: бүтэц (d_b, төрөл өөрчлөгдөхөд дахин барина) ---- */
  const conc = own(X, "#cfcac0", { r: 0.85 }), soil = own(X, "#8a7a62", { r: 1, flat: true }), glass = X.glass(), wallM = own(X, "#b9b4aa", { r: 0.85 }), steel = own(X, "#64748b", { m: 0.6, r: 0.35 });
  const sg = new T.Group(); X.add(sg, 0, 0, 0);
  const ext = (pts, depth, m, z0) => { const s = new T.Shape(); pts.forEach(([x, z], i) => (i ? s.lineTo(X0(x), Y(z)) : s.moveTo(X0(x), Y(z)))); const g = new T.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 4 }); g.translate(0, 0, z0); return mesh(g, m); };
  let G0 = null;
  function buildS() {
    const db = +X.p.db, typ = +X.p.typ, key = db + "|" + typ; if (key === st.sKey) return; st.sKey = key;
    while (sg.children.length) { const m = sg.children.pop(); m.geometry?.dispose(); }
    const d = design(), [, kL] = TYP[typ], Gg = geo(); Gg.LB = kL * d.y2d; Gg.xs = Gg.xf + Gg.LB; Gg.hs = typ === 1 ? 0 : typ === 2 ? 0.2 * d.y2d : 0.1 * d.y2d + 0.3; G0 = Gg; G0.d = d;
    const prof = [[XU, 2]]; for (let i = 0; i <= 10; i++) { const x = XU + (0 - XU) * i / 10; prof.push([x, zs(x, Gg)]); }
    for (let i = 1; i <= 20; i++) { const x = xT * i / 20; prof.push([x, zs(x, Gg)]); } prof.push([Gg.x1, zs(Gg.x1, Gg)]);
    for (let i = 1; i <= 10; i++) { const x = Gg.x1 + (Gg.xf - Gg.x1) * i / 10; prof.push([x, zs(x, Gg)]); }
    const xr = Gg.xs + 0.6 + 2 * Math.max(0, db - Gg.hs), xe = Math.max(xr + 3, Gg.xs + 5);
    prof.push([Gg.xs - 2 * Gg.hs, -db], [Gg.xs, -db + Gg.hs], [Gg.xs + 0.6, -db + Gg.hs], [xr, Math.max(0, -db + Gg.hs)], [xe, 0], [xe, -db - 2], [XU, -db - 2]);
    const body = ext(prof, 2 * ZW, conc, -ZW); sg.add(body); X.tag(body, `Огее ус халиагуур (WES профайл, H_d = ${HDS} м) ба энерги сааруулагч — масштаб 1 : ${LR}`);
    sg.add(ext([[XMIN, -8], [XMIN, 2], [XU, 2], [XU, -db - 2], [xe, -db - 2], [xe, 0], [XMAX, 0], [XMAX, -8]], 2 * ZW + 0.4, soil, -ZW - 0.2));
    const zt = Math.max(-db + 1.3 * d.y2d, 9), wl = [[XMIN, -8], [XMIN, 32], [14, 32], [Gg.xf, zt], [XMAX, zt], [XMAX, -8]];
    sg.add(ext(wl, 0.05, wallM, -ZW - 0.05)); const fw = ext(wl, 0.04, glass, ZW + 0.005); fw.renderOrder = 2; sg.add(fw);
    // тулгуурууд, гүүр
    for (const zc of [-0.5 - 0.125, 0.5 + 0.125]) { sg.add(mesh(bgeo(12.35 * SC, 34 * SC, 0.25, X0((XU + 11) / 2), Y(19), zc), conc)); const nose = mesh(new T.CylinderGeometry(0.125, 0.125, 34 * SC, 16), conc); nose.position.set(X0(XU), Y(19), zc); sg.add(nose); }
    sg.add(mesh(bgeo(13 * SC, 1.5 * SC, 2 * ZW, X0(4), Y(36.75), 0), conc));
    // блокууд
    const bm = own(X, "#b8b2a6", { r: 0.8 }), y1 = d.y1d;
    if (typ >= 2) for (let i = 0; i < 9; i++) { const zc = -ZW + (i + 0.5) * 2 * ZW / 9; const b = mesh(bgeo(Math.max(0.12, y1 * 2 * SC), Math.max(0.06, y1 * SC), ZW * 2 / 9 * 0.5, X0(Gg.xf + y1), Y(-db) + Math.max(0.06, y1 * SC) / 2, zc), bm); sg.add(b); }
    if (typ === 3) for (let i = 0; i < 7; i++) { const zc = -ZW + (i + 0.5) * 2 * ZW / 7, h3 = y1 * (1 + d.Fr / 6); sg.add(mesh(bgeo(Math.max(0.1, h3 * 1.2 * SC), h3 * SC, ZW * 2 / 7 * 0.55, X0(Gg.xf + 0.8 * d.y2d), Y(-db) + h3 * SC / 2, zc), bm)); }
    if (typ === 2) for (let i = 0; i < 8; i++) { const zc = -ZW + (i + 0.5) * 2 * ZW / 8; sg.add(mesh(bgeo(0.08, 0.15 * d.y2d * SC, ZW * 2 / 8 * 0.5, X0(Gg.xs + 0.3), Y(-db + Gg.hs) + 0.15 * d.y2d * SC / 2, zc), bm)); }
    lbB.pos[0] = X0(Gg.xf + Gg.LB / 2); lbB.pos[1] = Y(zt) + 0.35; setL(lbB, TYP[typ][0].split(" (")[0] + ` · L = ${nf(Gg.LB, 0)} м`);
    st.wDirty = true;
  }
  // радиал хаалганууд (тэнхлэг x = 8 м, z = 26 м, R = 8.5 м)
  const TRX = 8, TRZ = 26, RG = 8.5, PHL = Math.atan2(zs(0.5, { db: 0 }) - TRZ, 0.5 - TRX);
  const gates = [];
  for (let b = 0; b < NB; b++) {
    const zc = -ZW + 2 * SC + b * (BWd + 2) * SC + BWd * SC / 2 - 2 * SC + 0.0;
    const gg = new T.Group(); gg.position.set(X0(TRX), Y(TRZ), (b - 1) * (BWd + 2) * SC); X.g.add(gg);
    const s = new T.Shape(), r0 = RG * SC, r1 = r0 + 0.035; s.absarc(0, 0, r1, PHL - 1.0, PHL, false); s.absarc(0, 0, r0, PHL, PHL - 1.0, true);
    const plate = mesh(new T.ExtrudeGeometry(s, { depth: BWd * SC - 0.04, bevelEnabled: false, curveSegments: 18 }).translate(0, 0, -(BWd * SC - 0.04) / 2), own(X, "#475569", { m: 0.55, r: 0.4 })); gg.add(plate);
    for (const dz of [-1, 1]) for (const ang of [PHL - 0.12, PHL - 0.85]) { const arm = mesh(bgeo(r0, 0.04, 0.04, r0 / 2, 0, 0), steel); arm.rotation.z = ang; arm.position.z = dz * (BWd * SC / 2 - 0.06); gg.add(arm); }
    const pin = mesh(new T.CylinderGeometry(0.05, 0.05, BWd * SC + 0.2, 10).rotateX(Math.PI / 2), steel); gg.add(pin);
    X.tag(plate, "Радиал (сегмент) хаалга 8 × 8.5 м — нээлт a"); gates.push(gg); void zc;
  }
  const lipZ = (d) => TRZ + RG * Math.sin(PHL - d), lipX = (d) => TRX + RG * Math.cos(PHL - d);
  const dOf = (a) => { if (a <= 0) return 0; let lo = 0, hi = 1.2; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (lipZ(m) - zs(Math.max(0, lipX(m)), { db: 0 }) < a) lo = m; else hi = m; } return (lo + hi) / 2; };
  // ус (нэг биет): багана бүр — дээд/доод × урд/ар
  const XS = []; { const push = (v) => XS.push(v); for (let x = XMIN; x < -8; x += 6) push(x); for (let x = -8; x < XU - 0.01; x += 1) push(x); push(XU - 0.02); push(XU + 0.02);
    for (let x = XU + 0.2; x < 0.35; x += 0.2) push(x); push(0.42); push(0.62); for (let x = 0.9; x < 2.5; x += 0.3) push(x); for (let x = 2.5; x < 50; x += 0.75) push(x); for (let x = 50; x < XMAX; x += 1.5) push(x); push(XMAX - 0.05); }
  const NCs = XS.length, wp = new Float32Array(NCs * 12), wuv = new Float32Array(NCs * 8), wi = [];
  for (let k = 0; k < NCs - 1; k++) { const a = k * 4, b = (k + 1) * 4; wi.push(a, b, a + 1, a + 1, b, b + 1, a + 2, b + 2, a, a, b + 2, b, a + 1, b + 1, a + 3, a + 3, b + 1, b + 3); }
  const wg = new T.BufferGeometry(); wg.setAttribute("position", new T.BufferAttribute(wp, 3).setUsage(T.DynamicDrawUsage)); wg.setAttribute("uv", new T.BufferAttribute(wuv, 2).setUsage(T.DynamicDrawUsage)); wg.setIndex(wi);
  const [scv, sc2] = canvas(128, 64); sc2.fillStyle = "#3a86cf"; sc2.fillRect(0, 0, 128, 64); const SR0 = rng(4);
  for (let i = 0; i < 70; i++) { const x = SR0() * 128, y = SR0() * 64, l = 8 + SR0() * 26; sc2.strokeStyle = `rgba(235,245,255,${0.25 + SR0() * 0.5})`; sc2.lineWidth = 1 + SR0() * 1.5; sc2.beginPath(); sc2.moveTo(x, y); sc2.lineTo(x + l, y); sc2.stroke(); sc2.beginPath(); sc2.moveTo(x - 128, y); sc2.lineTo(x + l - 128, y); sc2.stroke(); }
  const stex = ctex(scv); stex.wrapS = stex.wrapT = T.RepeatWrapping;
  const wm = mesh(wg, own(X, "#ffffff", { op: 0.8, r: 0.12, side: true, map: stex })); wm.renderOrder = 1; wm.frustumCulled = false; X.g.add(wm);
  X.tag(wm, "Урсгал (Фрудын ижил төстэй байдал: Q_r = L_r^2.5, V_r = L_r^0.5)");
  const foamM = own(X, "#f8fafc", { op: 0.6, r: 0.3 }), foam = [];
  for (let i = 0; i < 7; i++) { const f = mesh(new T.SphereGeometry(1, 12, 8), foamM); f.renderOrder = 3; f.visible = false; f.userData.b = 0.2; X.g.add(f); foam.push(f); }
  const lbB = X.label("", [0, 0, 0]), lbJ = X.label("", [0, 0, 0]), lbG = X.label("Радиал хаалга", [X0(2), Y(33), 0]), lbR = X.label("Усан сан", [X0(-22), Y(30), 0]);
  function shapeW() {
    const c = st.c, Gg = G0, q = c.dry ? 0 : c.q, pool = PC + c.H, gated = !c.dry && !c.free, aL = st.gA;
    const yR = c.yr, zTW = yR; let tau = 0;
    for (let k = 0; k < NCs; k++) {
      const x = XS[k], zb = zs(x, Gg); let zt;
      if (x < XU) zt = c.dry || x < -3 * c.H ? pool : lerp(pool, PC + Math.cbrt(q * q / G), sstep(-3 * c.H, 0, x) * (gated ? 0 : 0.85));
      else if (x <= Gg.xf) { if (c.dry) zt = x < 0.5 ? Math.max(zb, pool) : zb + 0.001; else { const yc = Math.cbrt(q * q / G);
          if (x <= 0) zt = gated ? Math.max(pool, zb) : zb + lerp(c.H, yc, sstep(XU, 0, x));
          else if (gated && x < 0.5) zt = pool; else { const E = pool + 0.0 - zb, y = Math.min(ySup(E, q, lerp(1, 0.92, clamp(x / Gg.xf, 0, 1))), gated ? 0.65 * aL : 99); const sl = x <= xT ? Math.atan(1.85 * x ** 0.85 / (2 * HDS ** 0.85)) : x <= Gg.x1 ? TH : TH * (Gg.xf - x) / (Gg.xf - Gg.x1); zt = zb + y / Math.cos(sl); } } }
      else { const xx = x - Gg.xf; if (c.dry) zt = Math.max(zb + 0.001, zTW);
        else { const xj = c.xj, L = c.Lj; if (xx < xj) zt = -Gg.db + lerp(c.y1, c.yj, xx / Math.max(1e-6, xj)); else if (xx < xj + L) zt = -Gg.db + c.yj + (c.TW - c.yj) * Math.tanh(3 * (xx - xj) / L) / Math.tanh(3); else zt = Math.max(zb + 0.05, zTW); zt = Math.max(zt, zb + 0.05); } }
      if (x > Gg.xs + 0.6 && !c.dry) zt = Math.max(zt, zb + 0.05);
      const o = k * 12, X1 = X0(x), Yt = Y(Math.max(zt, zb + 0.001)), Yb = Y(zb) + 0.003, zf = ZW - 0.012;
      wp[o] = X1; wp[o + 1] = Yt; wp[o + 2] = zf; wp[o + 3] = X1; wp[o + 4] = Yt; wp[o + 5] = -zf; wp[o + 6] = X1; wp[o + 7] = Yb; wp[o + 8] = zf; wp[o + 9] = X1; wp[o + 10] = Yb; wp[o + 11] = -zf;
      if (k > 0) { const dx = (x - XS[k - 1]), dep = Math.max(0.05, zt - zb), V = c.dry ? 0.05 : Math.max(x < XU ? 14 : 0.8, q / dep); tau += Math.hypot(dx, (zt - (wp[o - 11] - Y0) / SC)) * SC / (10 * V / Math.sqrt(LR)) * 0.6; }
      const u = k * 8; wuv[u] = tau; wuv[u + 1] = 0; wuv[u + 2] = tau; wuv[u + 3] = 1; wuv[u + 4] = tau; wuv[u + 5] = 0.3; wuv[u + 6] = tau; wuv[u + 7] = 0.7;
    }
    wg.attributes.position.needsUpdate = true; wg.attributes.uv.needsUpdate = true; wg.computeVertexNormals(); wg.computeBoundingSphere();
    const on = !c.dry; foam.forEach((f, i) => { const xx = Gg.xf + c.xj + (c.Lj || 0) * (0.04 + i * 0.1), inR = xx < XMAX - 2; f.visible = on && inR; if (!f.visible) return;
      f.position.set(X0(xx), Y(-Gg.db + lerp(c.yj, c.TW, Math.min(1, 0.35 + i * 0.13))) - 0.02, ((i % 3) - 1) * ZW * 0.55); f.userData.b = clamp((c.y2 || 2) * SC * 0.45, 0.08, 0.5); });
    lbJ.show(on); if (on) { lbJ.pos[0] = X0(Gg.xf + c.xj + c.Lj * 0.35); lbJ.pos[1] = Y(-Gg.db + Math.max(c.TW, c.y2)) + 0.4; setL(lbJ, c.xj > Gg.LB ? "Үсрэлт сааруулагчаас гарсан!" : c.ratio > 1.25 ? "Живсэн үсрэлт" : `Үсрэлт: Fr₁ = ${nf(c.Fr1, 1)}`); }
  }
  /* ---- overlay: доод бьефийн тохирол ---- */
  const ov = X.overlay({ title: "Доод бьефийн тохирол: TW(Q) ба y₂(Q)", w: 270, h: 140 });
  function drawOv() {
    const cx = ov.ctx, W = ov.W, H = ov.H, typ = +X.p.typ, db = +X.p.db, dT = +X.p.dtw; cx.fillStyle = "#0b1020"; cx.fillRect(0, 0, W, H);
    const L0 = 34, B0 = 22, T0 = 10, R0 = 10, Qm = 800, ym = 16, sx = (Q) => L0 + Q / Qm * (W - L0 - R0), sy = (v) => H - B0 - v / ym * (H - T0 - B0);
    for (let v = 0; v <= ym; v += 4) { line(cx, L0, sy(v), W - R0, sy(v), 1, "#1e293b"); txt(cx, String(v), L0 - 4, sy(v), { f: F(9, 600), a: "right", c: "#94a3b8" }); }
    for (let Q = 0; Q < Qm; Q += 200) txt(cx, String(Q), sx(Q), H - 11, { f: F(9, 600), a: "center", c: "#94a3b8" });
    txt(cx, "Q, м³/с", W - R0, H - 11, { f: F(9, 700), a: "right", c: "#cbd5e1" }); txt(cx, "м", 6, T0 + 2, { f: F(9, 700), c: "#cbd5e1" });
    const c1 = [], c2 = [], c3 = [];
    for (let Q = 20; Q <= Qm; Q += 20) { const q = Q / WT, E0 = PC + db + Math.min(7, Math.pow(Q / (2.2 * 23), 2 / 3)), y1 = ySup(E0, q), y2 = conj(y1, q); c1.push([sx(Q), sy(yRiv(Q) + db + dT)]); c2.push([sx(Q), sy(y2)]); c3.push([sx(Q), sy(y2 * TYP[typ][2])]); }
    const pl = (pts, col, w, dash) => { cx.beginPath(); pts.forEach(([x, y], i) => (i ? cx.lineTo(x, y) : cx.moveTo(x, y))); cx.strokeStyle = col; cx.lineWidth = w; cx.setLineDash(dash || []); cx.stroke(); cx.setLineDash([]); };
    pl(c2, "#f87171", 2); if (TYP[typ][2] > 1) pl(c3, "#fca5a5", 1.2, [4, 3]); pl(c1, "#38bdf8", 2.2);
    const c = st.c; if (!c.dry) { cx.fillStyle = "#fde68a"; cx.beginPath(); cx.arc(sx(c.Q), sy(c.TW), 4, 0, TAU); cx.fill(); cx.fillStyle = "#f87171"; cx.beginPath(); cx.arc(sx(c.Q), sy(c.y2), 3.5, 0, TAU); cx.fill(); }
    txt(cx, "TW = d_b + y_гол", L0 + 6, T0 + 6, { f: F(10, 700), c: "#38bdf8" }); txt(cx, "y₂ (харилцан гүн)", L0 + 6, T0 + 20, { f: F(10, 700), c: "#f87171" });
  }
  function chartQ(sweep) {
    const fr = [], gt = [], a = st.gA; for (let H = 0; H <= 7.001; H += 0.25) { fr.push([+H.toFixed(2), +Qfree(H).toFixed(1)]); if (a < 7.9) gt.push([+H.toFixed(2), +Qof(H, a).toFixed(1)]); }
    const lines = [{ n: "Хаалтгүй (C·Lₑ·H^1.5)", c: "#2563eb", pts: fr }]; if (a < 7.9) lines.push({ n: `a = ${nf(a, 2)} м`, c: "#7c3aed", pts: gt });
    chartMix(X, { x: "Оройн даралт H, м", y: "Зарцуулалт Q, м³/с", xr: [0, 7], yr: [0, 900], lines: [{ x: HDS, n: "H_d", c: "#94a3b8" }] }, lines,
      [{ n: "Загварын хэмжилт", c: "#e11d48", pts: st.meas || [] }, { n: "Ажлын цэг", c: "#0f172a", pts: st.c.dry ? [] : [[st.c.H, st.c.Q]] }]);
    void sweep;
  }
  function update(full) {
    buildS(); st.c = hyd(+X.p.H, st.gA, +X.p.typ, +X.p.db, +X.p.dtw); shapeW(); drawOv(); if (full) chartQ();
    const d = dOf(st.gA); gates.forEach((g) => (g.rotation.z = -d));
  }
  function verdict(c) {
    if (c.dry) return ["урсгалгүй", ""]; const typ = +X.p.typ, need = c.need, msg = [];
    if (c.xj > (G0 ? G0.LB : 1e9)) msg.push("үсрэлт сааруулагчаас гарсан — d_b-г ихэсгэх");
    else if (c.TW < need) msg.push(`TW < ${nf(TYP[typ][2], 2)}·y₂ — нөөц хүрэлцэхгүй`);
    if (c.ratio > 1.3) msg.push("үсрэлт хэт живсэн (шингээлт буурна)");
    if (typ === 3 && (c.V1 > 18 || c.q > 18.6)) msg.push("USBR III: V₁ > 18 м/с — саад блокийг кавитаци эвдэнэ");
    if (typ !== 1 && c.Fr1 < 4.5) msg.push("Fr₁ < 4.5 — хэлбэлзэлт үсрэлт, II/III тохиромжгүй");
    if (c.sigT < 0.2) msg.push("σ < 0.2 — кавитацийн аюул (агааржуулагч хэрэгтэй)");
    return msg.length ? ["анхаар", msg.join("; ")] : ["хангана", "үсрэлт сааруулагч дотор тогтвортой"];
  }

  const I = {
    title: "Огее ус халиагуур ба USBR энерги сааруулагч",
    goal: "Радиал хаалгатай <b>огее ус халиагуурын</b> 1 : 80 загвар дээр оройн даралт H ба хаалганы нээлтээр зарцуулалтыг (<b>Q = C·Lₑ·H<sup>1.5</sup></b>) тодорхойлж түвшин–зарцуулалтын муруй байгуулах; урсгал налуу хурдан урсгалын сувгаар (chute) доошлоход хурд, гүн, <b>кавитацийн индекс</b>-ийг тооцох; <b>USBR</b> энерги сааруулагч дахь гидравлик үсрэлтийн харилцан гүнийг доод бьефийн түвшинтэй тулгаж сааруулагчийн ёроолын гүнийг сонгох, <b>энергийн шингээлтийн %</b>-ийг үнэлэх.",
    kit: ["Огее ус халиагуурын загвар 1 : 80 (WES стандарт профайл, H_d = 5 м, 3 × 8 м нүх)", "Радиал хаалга 3 ш (R = 8.5 м)", "USBR I/II/III энерги сааруулагч: налуу блок, саад блок, шүдэт ба цул босго", "Шилэн ханатай загварын суваг, цэгэн хэмжигч, Томсоны хаялгаар зарцуулалт", "Голын доод бьефийн түвшин–зарцуулалтын хамаарал (Маннинг, b = 35 м, n = 0.035)"],
    theory: `<p><b>Огее оройн зарцуулалт:</b> Q = C·Lₑ·H<sup>3/2</sup>, C ≈ 2.18·(H/H<sub>d</sub>)<sup>0.12</sup> (SI, P/H<sub>d</sub> &gt; 1.33), Lₑ = L′ − 2(N·K<sub>p</sub> + K<sub>a</sub>)H. Профайл (WES): x<sup>1.85</sup> = 2H<sub>d</sub><sup>0.85</sup>·y. Хаалганы доогуур: Q = C<sub>g</sub>·L·a·√(2g(H − a/2)), C<sub>g</sub> ≈ 0.70.</p>
<p><b>Сувгийн хөлд:</b> E₀ = P + d<sub>b</sub> + H = y₁ + q²/(2gφ²y₁²), φ ≈ 0.92; Fr₁ = V₁/√(gy₁), y₂ = ½y₁(√(1 + 8Fr₁²) − 1), ΔE = (y₂ − y₁)³/(4y₁y₂).</p>
<p><b>USBR сааруулагч:</b> I — L ≈ 6.1y₂; II (Fr₁ &gt; 4.5, V₁ &gt; 18 м/с) — L ≈ 4.3y₂, TW ≥ 1.05y₂; III (V₁ ≤ 18 м/с, q ≤ 18.6 м²/с) — L ≈ 2.7y₂, саад блок h₃ = y₁(1 + Fr₁/6). TW = d<sub>b</sub> + y<sub>гол</sub>(Q). TW &lt; y₂ бол үсрэлт H3 муруйгаар доош түлхэгдэж сааруулагчаас гарна.</p>
<p><b>Кавитацийн индекс:</b> σ = (p<sub>атм</sub> − p<sub>v</sub> + p)/(ρV²/2); Улаанбаатарын өндөрт (1350 м) p<sub>атм</sub> ≈ ${nf(PATM, 1)} кПа (${nf(HATM, 2)} м ус), p<sub>v</sub>(10 °C) = 1.23 кПа. σ &lt; 0.2 бол агааржуулагч заавал шаардлагатай. H &gt; H<sub>d</sub> үед оройд сөрөг даралт үүснэ.</p>
<p><b>Фрудын ижил төстэй байдал (1 : ${LR}):</b> V<sub>r</sub> = ${nf(Math.sqrt(LR), 2)}, Q<sub>r</sub> = L<sub>r</sub><sup>2.5</sup> = ${sp(LR ** 2.5)}, t<sub>r</sub> = ${nf(Math.sqrt(LR), 2)}.</p>`,
    safety: "Хаалгыг гэнэт бүрэн нээх нь доод бьефэд огцом давалгаа үүсгэнэ — нээлтийг үе шаттай нэмнэ. Үерийн үед хаалганы ажиллагааг нөөц тэжээлээр баталгаажуулна. Загварын туршилтад насос ажиллаж байхад сувагт гар хийхгүй. Өвлийн (УБ: −39 °C) мөсөн бүрхүүл хаалгыг гацаахаас сэргийлж халаалт/агаар бөмбөлөгжүүлэлт хийнэ.",
    steps: ["Хаалгыг бүрэн нээж H-ийг өөрчлөн түвшин–зарцуулалтын муруй хэмжих", "Хаалганы нээлт a-г багасгаж хаалттай урсгалын зарцуулалтыг харьцуулах", "Тооцооны үер (H = H_d) дээр y₁, V₁, Fr₁, y₂-ийг тодорхойлох", "Сааруулагчийн ёроолын гүн d_b-г тохируулж TW ≥ y₂ нөхцөлийг хангах", "Сааруулагчийн төрлийг (I/II/III) харьцуулж урт, шингээлтийг үнэлэх", "Кавитацийн индекс, голын ёроолын элэгдлийн (ΔTW < 0) нөлөөг шалгах"],
    params: [
      { k: "H", n: "Оройн даралт H (усан сан − орой)", u: "м", min: 0.5, max: 7, step: 0.1, v: 5 },
      { k: "a", n: "Хаалганы нээлт a", u: "м", min: 0, max: 8, step: 0.25, v: 8 },
      { k: "typ", n: "Энерги сааруулагчийн төрөл", opts: Object.entries(TYP).map(([k, v]) => [k, v[0]]), v: "2" },
      { k: "db", n: "Сааруулагчийн ёроолын гүн d_b (голын ёроолоос)", u: "м", min: 0, max: 6, step: 0.5, v: 4.5 },
      { k: "dtw", n: "Голын түвшний өөрчлөлт ΔTW (элэгдэл −)", u: "м", min: -2, max: 2, step: 0.5, v: 0 },
    ],
    actions: [{ k: "rec", n: "Бүртгэх", icon: "rec", pri: true }, { k: "sweep", n: "Түвшин–зарцуулалт хэмжих", icon: "play" }, { k: "fit", n: "d_b-г тохируулах" }],
    chart: { x: "Оройн даралт H, м", y: "Зарцуулалт Q, м³/с", series: [{ n: "Хаалтгүй" }] },
    cols: ["H, м", "a, м", "Q, м³/с", "y₁, м", "V₁, м/с", "Fr₁", "y₂, м", "TW, м", "TW/y₂", "Шингээлт, %", "σ хөл", "Дүгнэлт"],
    view: { pos: [0.6, 11.5, 18.5], target: [-0.6, 2.6, 0] },
    reset() { st.gA = +X.p.a; st.meas = []; st.sweep = null; st.rec = 0; st.R = rng(17); st.sKey = ""; X.result(""); update(true); },
    onParam(k) { if (k === "H" && st.sweep) { st.sweep = null; X.note("Хэмжилтийн цуваа зогслоо"); } st.dirty = true; if (k === "a") X.step(1); if (k === "db" || k === "dtw") X.step(3); if (k === "typ") X.step(4); },
    onAction(k) {
      if (k === "rec") {
        const c = st.c; if (c.dry) { X.note("Хаалга хаалттай — урсгалгүй. Хаалганы нээлтийг нэмнэ үү", true); return; }
        const [v, why] = verdict(c), Qm = c.Q * (1 + gauss(st.R) * 0.01);
        X.row([nf(c.H, 2), st.gA >= 7.9 ? "бүрэн" : nf(st.gA, 2), nf(Qm, 1), nf(c.y1, 2), nf(c.V1, 1), nf(c.Fr1, 2), nf(c.y2, 2), nf(c.TW, 2), nf(c.ratio, 2), nf(c.etaT * 100, 1), nf(c.sigT, 2), v]); st.rec++;
        if (Math.abs(c.H - HDS) < 0.15) X.step(2); if (st.rec >= 3) X.step(5);
        X.result(`H = ${nf(c.H, 2)} м, Q = <b>${nf(Qm, 0)} м³/с</b> (загварт ${nf(c.Q / LR ** 2.5 * 1000, 2)} л/с), q = ${nf(c.q, 1)} м²/с. Сувгийн хөлд y₁ = ${nf(c.y1, 2)} м, V₁ = ${nf(c.V1, 1)} м/с, Fr₁ = ${nf(c.Fr1, 2)} → y₂ = <b>${nf(c.y2, 2)} м</b>; TW = ${nf(c.TW, 2)} м (TW/y₂ = ${nf(c.ratio, 2)}). Үсрэлтийн шингээлт ${nf(c.eta * 100, 0)} %, нийт ${nf(c.etaT * 100, 0)} %. σ<sub>хөл</sub> = ${nf(c.sigT, 2)}, σ<sub>орой</sub> = ${nf(c.sigC, 2)}. Дүгнэлт: <b>${v}</b>${why ? " — " + why : ""}.`);
      }
      if (k === "sweep") { if (st.gA < 7.9) { X.setParam("a", 8); st.dirty = true; X.note("Муруйг хаалтгүй (бүрэн нээлттэй) нөхцөлд хэмжинэ — хаалгыг нээж байна"); } st.meas = []; st.sweep = { H: 0.5, H0: +X.p.H }; }
      if (k === "fit") { const d = design(); let best = 6; for (let db = 0; db <= 6.001; db += 0.5) { X.p.db = db; const c = hyd(HDS, 8, +X.p.typ, db, +X.p.dtw); if (!c.dry && c.TW >= c.need && c.xj <= 0.01) { best = db; break; } }
        X.setParam("db", best); st.dirty = true; X.step(3); X.note(`Тооцооны үер (Q_d ≈ ${nf(d.Qd, 0)} м³/с)-д TW ≥ ${TYP[+X.p.typ][2]}·y₂ хангах хамгийн бага гүн d_b = ${nf(best, 1)} м`); }
    },
    tick(dt) {
      st.t += dt; stex.offset.x -= dt * 0.9;
      const tg = Math.min(8, +X.p.a); if (Math.abs(st.gA - tg) > 1e-3) { st.gA += clamp(tg - st.gA, -1.2 * dt, 1.2 * dt); st.dirty = true; }
      if (st.sweep) { const s = st.sweep; if (st.gA >= 7.9) { s.H += 0.9 * dt; const H = Math.min(7, s.H); X.p.H = H; if (!s.last || H - s.last >= 0.5 - 1e-6) { s.last = H; st.meas = st.meas || []; st.meas.push([+H.toFixed(2), +(Qfree(H) * (1 + gauss(st.R) * 0.015)).toFixed(1)]); }
          st.dirty = true; if (s.H >= 7) { st.sweep = null; X.setParam("H", +s.H0); X.step(0);
            const f = X.linfit(st.meas.filter((p) => p[0] > 0.4).map(([h, q]) => [Math.log(h), Math.log(q)]));
            if (f) X.result(`Түвшин–зарцуулалтын муруй: ${st.meas.length} цэг. ln Q = ${nf(f.a, 3)}·ln H + ${nf(f.b, 3)} (R² = ${nf(f.r2, 4)}) → Q ≈ ${nf(Math.exp(f.b), 1)}·H<sup>${nf(f.a, 2)}</sup>. Онолын илтгэгч 1.5-аас их гарсан нь C нь H/H_d-ээс хамаардгийг харуулна; H = H_d үед C·Lₑ = ${nf(Qfree(HDS) / HDS ** 1.5, 1)} м<sup>1.5</sup>/с.`); } } }
      if (st.dirty && st.g(dt)) { st.dirty = false; update(true); }
      foam.forEach((f, i) => { if (!f.visible) return; const b = f.userData.b * (1 + 0.15 * Math.sin(st.t * 6 + i * 1.9)); f.scale.set(b * 1.7, b * 0.75, ZW * 0.42); });
    },
    read() {
      const c = st.c; if (c.dry) return [["Зарцуулалт Q", "0 (хаалга хаалттай)", "м³/с"], ["Атм. даралт (1350 м)", nf(PATM, 1), "кПа"]];
      return [["Зарцуулалт Q / загварт", `${nf(c.Q, 0)} м³/с / ${nf(c.Q / LR ** 2.5 * 1000, 2)} л/с`], ["Урсгалын горим", c.free ? "чөлөөт (хаалтгүй)" : "хаалганы доогуур"], ["Нэгж зарцуулалт q", nf(c.q, 2), "м²/с"],
        ["y₁ / V₁ / Fr₁", `${nf(c.y1, 2)} м / ${nf(c.V1, 1)} м/с / ${nf(c.Fr1, 2)}`], ["y₂ (харилцан) / шаардл.", `${nf(c.y2, 2)} / ${nf(c.need, 2)}`, "м"], ["TW (d_b + y_гол)", `${nf(c.TW, 2)} (TW/y₂ = ${nf(c.ratio, 2)})`, "м"],
        ["Үсрэлтийн байрлал", c.xj < 0.05 ? "сувгийн хөлд" : `хөлөөс ${nf(c.xj, 1)} м доош${G0 && c.xj > G0.LB ? " (гадна!)" : ""}`], ["Шингээлт: үсрэлт / нийт", `${nf(c.eta * 100, 0)} / ${nf(c.etaT * 100, 0)}`, "%"],
        ["Кавитацийн индекс σ: хөл / орой", `${nf(c.sigT, 2)} / ${nf(c.sigC, 2)}`], ["Оройн хамгийн бага даралт", nf(c.pmin, 2), "м ус"]];
    },
    busy: () => !!st.sweep || Math.abs(st.gA - Math.min(8, +X.p.a)) > 1e-3,
    snap: () => ({ gA: +st.gA.toFixed(3), meas: st.meas || [], rec: st.rec }),
    load(s) { if (!s) return; st.gA = clamp(+s.gA || 0, 0, 8); st.meas = Array.isArray(s.meas) ? s.meas : []; st.rec = s.rec || 0; st.sweep = null; st.dirty = true; },
    dispose() { stex.dispose(); },
  };
  return I;
};

/* ======================= field — голын хэсгийн 2D урсгал (LBM D2Q9), гидрометр ======================= */
MODES.field = (X) => {
  // Голын хэсэг 60 × 24 м, Δx = 0.4 м (150 × 60 эс); ёроолын үрэлт — Маннинг (гүнээс хамаарна), хажуу хил — гулсалт
  const NX = 150, NY = 60, N = NX * NY, DX = 0.4, CU = 0.08, BASE = 0.14, WR = NY * DX, X0 = -NX * CU / 2, Z0 = -NY * CU / 2, KAP = 0.41;
  const lx = (fi) => X0 + fi * CU, lz = (fj) => Z0 + (NY - fj) * CU;
  const OBS = { pier: "Гүүрийн тулгуур (D = 3 м)", groyne: "Далан хашлага (groyne, 0.4B)", contr: "Нарийсал (гүүрийн хоёр талын далан, 50 %)", none: "Саадгүй (жигд хэсэг)" };
  const KS = { sand: ["Элс (k_s = 5 мм)", 0.005], grav: ["Хайрга (k_s = 50 мм)", 0.05], cob: ["Чулуу, хайрга (k_s = 0.2 м)", 0.2] };
  const CXq = [0, 1, 0, -1, 0, 1, -1, -1, 1], CYq = [0, 0, 1, 0, -1, 1, 1, -1, -1], Wq = [4 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 36, 1 / 36, 1 / 36, 1 / 36];
  const OPP = [0, 3, 4, 1, 2, 7, 8, 5, 6], MIRY = [0, 1, 4, 3, 2, 8, 7, 6, 5];
  const U0 = 0.06, NU0 = 0.004, TAU0 = 3 * NU0 + 0.5, CSM = 0.17, CF = 0.012;
  const fA = new Float32Array(N * 9), fB = new Float32Array(N * 9), solid = new Uint8Array(N), vx = new Float32Array(N), vy = new Float32Array(N), um = new Float32Array(N), fr = new Float32Array(NY), fx = new Float32Array(NY), hr = new Float32Array(NY), cfr = new Float32Array(NY), uin = new Float32Array(NY);
  const FIN = new Float32Array(NY * 9), SRC = new Int32Array(N * 9), FLU = new Int32Array(N);
  let fa = fA, fb = fB, nFl = 0;
  const st = { run: true, steps: 0, spf: 2, dirty: true, t: 0, gC: gate(8), gP: gate(4), R: rng(23), bad: 0, meas: null, prof: [], sec: [], view: "sec", lbm: [], rec: 0, Qt: 0, kmax: 0 };
  const hOf = (j) => +X.p.h * (0.25 + 0.75 * (1 - Math.abs((j + 0.5) / NY * 2 - 1) ** 2.5)); // гүн (м)
  function setup() {
    // ёроолын үрэлт τ/ρ = c_f|u|u, c_f = [κ/(ln(h/z₀) − 1)]² → торын нэгжээр нэг алхамын бууралт c_f·Δx/h·|u|; жигд урсгалд u = √(ghS/c_f)
    const z0 = (KS[X.p.ks] || KS.grav)[1] / 30; let s = 0, wsum = 0;
    for (let j = 0; j < NY; j++) { const h = hOf(j); hr[j] = h / +X.p.h; cfr[j] = (KAP / Math.max(1, Math.log(h / z0) - 1)) ** 2; fr[j] = cfr[j] * DX / h; uin[j] = Math.sqrt(h / cfr[j]); s += uin[j]; }
    const k = U0 * NY / s; for (let j = 0; j < NY; j++) { uin[j] *= k; fx[j] = fr[j] * uin[j] * uin[j]; const u = uin[j]; for (let q = 0; q < 9; q++) { const cu = CXq[q] * u; FIN[j * 9 + q] = Wq[q] * (1 + 3 * cu + 4.5 * cu * cu - 1.5 * u * u); } }
    let Q = 0; for (let j = 0; j < NY; j++) Q += uin[j] / U0 * +X.p.U * hOf(j) * DX; st.Qt = Q; void wsum;
    solid.fill(0); const ob = X.p.ob, ic = 50;
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const x = (i + 0.5) * DX, yy = (j + 0.5) * DX, n = j * NX + i;
      if (ob === "pier" && (x - ic * DX) ** 2 + (yy - WR / 2) ** 2 < 1.5 ** 2) solid[n] = 1;
      else if (ob === "groyne" && Math.abs(x - ic * DX) < 0.8 && yy < 0.4 * WR) solid[n] = 1;
      else if (ob === "contr" && Math.abs(x - ic * DX) < 2.0 && (yy < 0.25 * WR || yy > 0.75 * WR)) solid[n] = 1; }
    nFl = 0;
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const n = j * NX + i; if (solid[n]) continue; FLU[nFl++] = n;
      for (let q = 0; q < 9; q++) { let si = i - CXq[q], sj = j - CYq[q], qq = q; if (sj < 0 || sj >= NY) { sj = j; qq = MIRY[q]; }
        if (si < 0) { SRC[n * 9 + q] = -1 - j; continue; } if (si >= NX) si = NX - 1; const sn = sj * NX + si; SRC[n * 9 + q] = solid[sn] ? n * 9 + OPP[q] : sn * 9 + qq; } }
    for (let n = 0; n < N; n++) { const j = (n / NX) | 0, o = n * 9; for (let q = 0; q < 9; q++) fa[o + q] = solid[n] ? 0 : FIN[j * 9 + q]; vx[n] = solid[n] ? 0 : uin[j]; vy[n] = 0; um[n] = vx[n]; }
    st.steps = 0;
  }
  const W0 = 4 / 9, W1 = 1 / 9, W5 = 1 / 36, SMG = 25.456 * CSM * CSM, T02 = TAU0 * TAU0;
  function step() {
    const A = fa, B = fb, S = SRC, av = 1 / Math.min(st.steps + 2, 600);
    for (let p = 0; p < nFl; p++) {
      const n = FLU[p], o = n * 9, j = (n / NX) | 0, fi = j * 9; let x;
      const f0 = A[o], f1 = (x = S[o + 1]) >= 0 ? A[x] : FIN[fi + 1], f2 = (x = S[o + 2]) >= 0 ? A[x] : FIN[fi + 2], f3 = (x = S[o + 3]) >= 0 ? A[x] : FIN[fi + 3], f4 = (x = S[o + 4]) >= 0 ? A[x] : FIN[fi + 4];
      const f5 = (x = S[o + 5]) >= 0 ? A[x] : FIN[fi + 5], f6 = (x = S[o + 6]) >= 0 ? A[x] : FIN[fi + 6], f7 = (x = S[o + 7]) >= 0 ? A[x] : FIN[fi + 7], f8 = (x = S[o + 8]) >= 0 ? A[x] : FIN[fi + 8];
      let rho = f0 + f1 + f2 + f3 + f4 + f5 + f6 + f7 + f8, mx = f1 - f3 + f5 - f6 - f7 + f8, my = f2 - f4 + f5 + f6 - f7 - f8;
      if (!(rho > 0.3 && rho < 3)) { st.bad++; rho = 1; mx = uin[j]; my = 0; }
      let u = mx / rho, v = my / rho, us = u * u + v * v; if (us > 0.04) { const k = 0.2 / Math.sqrt(us); u *= k; v *= k; us = 0.04; }
      vx[n] = u; vy[n] = v; um[n] += (u - um[n]) * av;
      const dmp = 1 - fr[j] * Math.sqrt(us); u = u * dmp + fx[j]; v *= dmp; us = u * u + v * v; // ёроолын үрэлт (c_f) + налуугийн хүндийн хүч (gS)
      const b0 = 1 - 1.5 * us, r1 = W1 * rho, r5 = W5 * rho, c5 = u + v, c6 = v - u;
      const e0 = W0 * rho * b0, e1 = r1 * (b0 + 3 * u + 4.5 * u * u), e3 = r1 * (b0 - 3 * u + 4.5 * u * u), e2 = r1 * (b0 + 3 * v + 4.5 * v * v), e4 = r1 * (b0 - 3 * v + 4.5 * v * v);
      const e5 = r5 * (b0 + 3 * c5 + 4.5 * c5 * c5), e7 = r5 * (b0 - 3 * c5 + 4.5 * c5 * c5), e6 = r5 * (b0 + 3 * c6 + 4.5 * c6 * c6), e8 = r5 * (b0 - 3 * c6 + 4.5 * c6 * c6);
      const d1 = f1 - e1, d2 = f2 - e2, d3 = f3 - e3, d4 = f4 - e4, d5 = f5 - e5, d6 = f6 - e6, d7 = f7 - e7, d8 = f8 - e8, dd = d5 + d6 + d7 + d8;
      const pxx = d1 + d3 + dd, pyy = d2 + d4 + dd, pxy = d5 - d6 + d7 - d8, Q = Math.sqrt(pxx * pxx + pyy * pyy + 2 * pxy * pxy);
      const om = 2 / (TAU0 + Math.sqrt(T02 + SMG * Q / rho));
      B[o] = f0 + om * (e0 - f0); B[o + 1] = f1 - om * d1; B[o + 2] = f2 - om * d2; B[o + 3] = f3 - om * d3; B[o + 4] = f4 - om * d4;
      B[o + 5] = f5 - om * d5; B[o + 6] = f6 - om * d6; B[o + 7] = f7 - om * d7; B[o + 8] = f8 - om * d8;
    }
    for (let j = 0; j < NY; j++) { const o = j * NX * 9; if (!solid[j * NX]) for (let q = 0; q < 9; q++) B[o + q] = FIN[j * 9 + q]; }
    fa = B; fb = A; st.steps++;
    if (st.bad > 200) { st.bad = 0; setup(); X.note("Тооцоо тогтворгүй болсон тул урсгалыг дахин эхлүүллээ", true); }
  }
  const phys = (ul) => ul / U0 * +X.p.U;

  /* ---- дэлгэц ---- */
  const [mcv, mc] = canvas(NX, NY), mtex = ctex(mcv, true), img = mc.createImageData(NX, NY);
  const LTK = lut([[0, "#0b1d51"], [0.15, "#1d4ed8"], [0.32, "#06b6d4"], [0.47, "#22c55e"], [0.62, "#eab308"], [0.8, "#f97316"], [1, "#b91c1c"]]);
  function paint() {
    const d = img.data;
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const n = j * NX + i, p = ((NY - 1 - j) * NX + i) * 4;
      if (solid[n]) { d[p] = 71; d[p + 1] = 85; d[p + 2] = 105; d[p + 3] = 255; continue; }
      const k = Math.hypot(vx[n], vy[n]) / U0, li = Math.round(clamp(k / 2.0, 0, 1) * 255) * 3; d[p] = LTK[li]; d[p + 1] = LTK[li + 1]; d[p + 2] = LTK[li + 2]; d[p + 3] = 255; }
    mc.putImageData(img, 0, 0); mtex.needsUpdate = true;
  }
  X.add(X.rbox(NX * CU + 0.5, BASE, NY * CU + 1.9, 0.06, "#3f3a33", { r: 0.8 }), 0, 0, 0);
  const map = mesh(new T.PlaneGeometry(NX * CU, NY * CU).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: mtex, toneMapped: false })); map.position.set(0, BASE + 0.004, 0); X.g.add(map);
  // хурдны өнгөт хуваарь (U өөрчлөгдөхөд л дахин зурна)
  const [lgc, lg] = canvas(640, 69), lgt = ctex(lgc, true);
  const leg = mesh(new T.PlaneGeometry(4.2, 0.45).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: lgt, toneMapped: false })); leg.position.set(2.6, BASE + 0.006, NY * CU / 2 + 0.72); X.g.add(leg);
  X.tag(leg, "Хурдны өнгөт хуваарь |u|, м/с (0 … 2U)");
  function drawLeg() {
    const U = +X.p.U, x0 = 150, x1 = 626; lg.fillStyle = "#f8fafc"; lg.fillRect(0, 0, 640, 69);
    for (let x = x0; x < x1; x++) { lg.fillStyle = lutCss(LTK, (x - x0) / (x1 - x0)); lg.fillRect(x, 6, 1.5, 28); }
    lg.strokeStyle = "#0f172a"; lg.lineWidth = 1.5; lg.strokeRect(x0, 6, x1 - x0, 28);
    txt(lg, "|u|, м/с", 10, 26, { f: F(24, 800) });
    for (let k = 0; k <= 4; k++) { const x = x0 + (x1 - x0) * k / 4; line(lg, x, 34, x, 42, 2, "#0f172a"); txt(lg, nf(U * k / 2, 1), clamp(x, x0 + 14, x1 - 14), 56, { f: F(20, 700), a: "center" }); }
    lgt.needsUpdate = true;
  }
  X.tag(map, `Гүнээр дундажласан хурдны зураглал — LBM D2Q9, ${NX} × ${NY} эс (Δx = ${DX} м), голын хэсэг 60 × 24 м`);
  const grass = own(X, "#5f8a3a", { r: 1, flat: true });
  for (const s of [-1, 1]) { const b = mesh(bgeo(NX * CU + 0.5, 0.22, 0.42, 0, 0.11, 0), grass); b.position.set(0, BASE, s * (NY * CU / 2 + 0.24)); X.g.add(b); }
  const obG = {}, concM = own(X, "#a8a29e", { r: 0.8 }), rockM = own(X, "#78716c", { r: 1, flat: true });
  obG.pier = new T.Group(); obG.pier.add(mesh(new T.CylinderGeometry(1.5 / DX * CU, 1.5 / DX * CU, 0.5, 24).translate(0, 0.25, 0), concM));
  obG.groyne = new T.Group(); obG.groyne.add(mesh(bgeo(1.6 / DX * CU, 0.22, 0.4 * NY * CU + 0.25, 0, 0.11, NY * CU / 2 - 0.2 * NY * CU + 0.12), rockM));
  obG.contr = new T.Group(); for (const s of [-1, 1]) obG.contr.add(mesh(bgeo(4.0 / DX * CU, 0.3, 0.25 * NY * CU + 0.25, 0, 0.15, s * (NY * CU / 2 - 0.125 * NY * CU + 0.12)), concM));
  obG.none = new T.Group();
  for (const [k, g] of Object.entries(obG)) { g.position.set(lx(50), BASE, 0); X.g.add(g); if (g.children[0]) X.tag(g.children[0], OBS[k]); }
  // урсгалын зураас
  const NPART = 520, ppos = new Float32Array(NPART * 6), pg = new T.BufferGeometry(); pg.setAttribute("position", new T.BufferAttribute(ppos, 3).setUsage(T.DynamicDrawUsage));
  const streaks = new T.LineSegments(pg, new T.LineBasicMaterial({ color: X.col("#ffffff"), transparent: true, opacity: 0.85, toneMapped: false })); streaks.frustumCulled = false; streaks.renderOrder = 4; X.g.add(streaks);
  const PX = new Float32Array(NPART), PY = new Float32Array(NPART), PA = new Float32Array(NPART), PR = rng(31);
  const spawn = (k, inlet) => { PX[k] = inlet ? PR() * 3 : PR() * (NX - 2); PY[k] = 0.5 + PR() * (NY - 1.5); PA[k] = PR() * 200; };
  for (let k = 0; k < NPART; k++) spawn(k, false);
  const vel = (fx, fy, out) => { const i = clamp(fx - 0.5, 0, NX - 1.001), j = clamp(fy - 0.5, 0, NY - 1.001), i0 = i | 0, j0 = j | 0, tx = i - i0, ty = j - j0, a = j0 * NX + i0, b = a + NX;
    out[0] = lerp(lerp(vx[a], vx[a + 1], tx), lerp(vx[b], vx[b + 1], tx), ty); out[1] = lerp(lerp(vy[a], vy[a + 1], tx), lerp(vy[b], vy[b + 1], tx), ty); };
  const vv = [0, 0];
  function moveStreaks(ns) {
    for (let k = 0; k < NPART; k++) { vel(PX[k], PY[k], vv); PX[k] += vv[0] * ns * 1.6; PY[k] += vv[1] * ns * 1.6; PA[k] += 1;
      const ii = PX[k] | 0, jj = PY[k] | 0;
      if (PX[k] < 0 || PX[k] >= NX - 1 || PY[k] < 0.3 || PY[k] >= NY - 0.3 || solid[jj * NX + ii] || PA[k] > 320) spawn(k, PR() < 0.35);
      const tl = 22, o = k * 6; ppos[o] = lx(PX[k]); ppos[o + 1] = BASE + 0.02; ppos[o + 2] = lz(PY[k]); ppos[o + 3] = lx(PX[k] - vv[0] * tl); ppos[o + 4] = BASE + 0.02; ppos[o + 5] = lz(PY[k] - vv[1] * tl); }
    pg.attributes.position.needsUpdate = true;
  }
  // гидрометрийн огтлол: тулгуур, трос, хурд хэмжигч
  const cw = new T.Group(); X.add(cw, 0, 0, 0);
  for (const s of [-1, 1]) { const p = mesh(new T.CylinderGeometry(0.05, 0.06, 1.6, 10).translate(0, 0.8, 0), own(X, "#475569", { m: 0.5 })); p.position.set(0, BASE + 0.22, s * (NY * CU / 2 + 0.3)); cw.add(p); }
  const cab = mesh(new T.CylinderGeometry(0.012, 0.012, NY * CU + 0.6, 6).rotateX(Math.PI / 2), own(X, "#111827", { m: 0.6 })); cab.position.y = BASE + 1.78; cw.add(cab);
  const met = new T.Group(); cw.add(met);
  const rodM = mesh(new T.CylinderGeometry(0.012, 0.012, 1, 6).translate(0, -0.5, 0), own(X, "#64748b", { m: 0.6 })); rodM.position.y = BASE + 1.78; met.add(rodM);
  const fish = mesh(new T.CylinderGeometry(0.035, 0.05, 0.22, 12).rotateZ(Math.PI / 2), own(X, "#facc15", { m: 0.4, r: 0.35 })); met.add(fish);
  const prop = mesh(new T.BoxGeometry(0.01, 0.12, 0.03), own(X, "#111827")); met.add(prop);
  X.tag(fish, "Сэнстэй хурд хэмжигч (v = a + b·N, a = 0.013 м/с, b = 0.252 м/эрг) — тросоор огтлолын дагуу шилжинэ");
  const lbX = X.label("Гидрометрийн огтлол", [0, BASE + 2.0, 0]), lbV = X.label("", [0, 0, 0]); lbV.show(false);
  function placeCW(jf) { const x = lx(+X.p.xm / DX); cw.position.x = x; lbX.pos[0] = x; lbX.pos[2] = -NY * CU / 2 - 0.1; const z = lz(jf); met.position.z = z; rodM.scale.y = 1.78 - 0.08; fish.position.set(0, BASE + 0.08, 0); prop.position.set(-0.13, BASE + 0.08, 0); lbV.pos[0] = x; lbV.pos[1] = BASE + 0.45; lbV.pos[2] = z; }
  // огтлолын overlay: ёроолын хэлбэр, изовель (лог хууль), хэмжилтийн цэг
  const ov = X.overlay({ title: "Хөндлөн огтлол: изовель u(y, z), хэмжилт", w: 320, h: 150 });
  function drawOv() {
    const c = ov.ctx, W = ov.W, H = ov.H, hm = +X.p.h, ks = KS[X.p.ks][1], z0 = ks / 30; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    const L0 = 26, R0 = 8, T0 = 16, B0 = 20, sx = (y) => L0 + y / WR * (W - L0 - R0), sy = (d) => T0 + d / hm * (H - T0 - B0), i0 = clamp(Math.round(+X.p.xm / DX), 0, NX - 1);
    for (let j = 0; j < NY; j++) { const d = hOf(j), u = phys(um[j * NX + i0]) || 0, us = Math.max(1e-4, KAP * u / (Math.log(d / z0) - 1));
      for (let k = 0; k < 12; k++) { const zz = d * (1 - (k + 0.5) / 12), uu = solid[j * NX + i0] ? 0 : Math.max(0, us / KAP * Math.log(Math.max(zz, z0 * 1.01) / z0)), t = clamp(uu / (+X.p.U * 2), 0, 1);
        c.fillStyle = lutCss(LTK, t); c.fillRect(sx(j * DX), sy(d * k / 12), sx(DX) - sx(0) + 0.6, (sy(d) - sy(0)) / 12 + 0.6); } }
    c.beginPath(); c.moveTo(sx(0), sy(0)); for (let j = 0; j <= NY; j++) c.lineTo(sx(j * DX), sy(hOf(Math.min(NY - 1, j)))); c.lineTo(sx(WR), sy(0)); c.strokeStyle = "#a8a29e"; c.lineWidth = 2; c.stroke();
    line(c, sx(0), sy(0), sx(WR), sy(0), 1, "#e2e8f0");
    for (let v = 0; v <= hm + 1e-6; v += hm > 2 ? 1 : 0.5) txt(c, nf(v, 1), L0 - 4, sy(v), { f: F(9, 600), a: "right", c: "#94a3b8" });
    txt(c, "z, м", 4, 8, { f: F(9, 700), c: "#cbd5e1" }); txt(c, "зүүн эрэг", sx(0), H - 8, { f: F(9, 600), c: "#94a3b8" }); txt(c, "баруун эрэг", sx(WR), H - 8, { f: F(9, 600), a: "right", c: "#94a3b8" });
    const M = +X.p.M; for (let i = 1; i <= M; i++) { const y = WR * i / (M + 1); line(c, sx(y), sy(0), sx(y), sy(hOf(Math.min(NY - 1, Math.floor(y / DX)))), 1, "rgba(255,255,255,.35)", [2, 3]); }
    c.fillStyle = "#fb923c"; for (const r of st.sec) for (const z of r.zs) { c.beginPath(); c.arc(sx(r.y), sy(r.d - z), 2.6, 0, TAU); c.fill(); }
    c.fillStyle = "#f472b6"; for (const r of st.prof) { c.beginPath(); c.arc(sx(r.y), sy(r.d - r.z), 2.6, 0, TAU); c.fill(); }
    txt(c, `x = ${nf(+X.p.xm, 0)} м · Q (оролт) = ${nf(st.Qt, 1)} м³/с`, W - R0, 8, { f: F(9.5, 700), a: "right", c: "#fde68a" });
  }
  function lbmProfile() { const i0 = clamp(Math.round(+X.p.xm / DX), 0, NX - 1), out = []; for (let j = 0; j < NY; j += 2) { const n = j * NX + i0; out.push([+((j + 0.5) * DX).toFixed(2), solid[n] ? 0 : +phys(um[n]).toFixed(3)]); } return out; }
  function chartSec() {
    st.view = "sec";
    chartMix(X, { x: "Огтлолын дагуух зай y, м (зүүн эргээс)", y: "Гүнээр дундаж хурд v̄, м/с", xr: [0, WR], yr: [0, Math.ceil(+X.p.U * 2.2 * 2) / 2] },
      [{ n: "LBM (хугацааны дундаж)", c: "#2563eb", pts: lbmProfile() }], [{ n: "Хурд хэмжигч (0.2d/0.8d, 0.6d)", c: "#e11d48", pts: st.sec.map((r) => [r.y, r.v]) }]);
  }
  function chartProf() {
    st.view = "prof"; const P = st.prof, fit = P.length >= 3 ? X.linfit(P.map((r) => [Math.log(r.z), r.u])) : null, fl = [];
    if (fit && P.length) { const d = P[0].d; for (const z of [Math.max(0.01, d * 0.02), d]) fl.push([fit.a * Math.log(z) + fit.b, z]); }
    chartMix(X, { x: "Цэгийн хурд u, м/с", y: "Ёроолоос өндөр z, м (лог)", logy: true, yr: [0.02, Math.max(1, +X.p.h * 1.2)] },
      fit ? [{ n: `u = (u*/κ)·ln(z/z₀), u* = ${nf(fit.a * KAP, 3)} м/с`, c: "#0f172a", pts: fl }] : [], [{ n: "Хэмжилт", c: "#e11d48", pts: P.map((r) => [r.u, r.z]) }]);
    return fit;
  }
  // сэнстэй хурд хэмжигч: T секундын эргэлтийн тоо
  function meter(j, z) {
    const n = j * NX + clamp(Math.round(+X.p.xm / DX), 0, NX - 1), d = hOf(j), ks = KS[X.p.ks][1], z0 = ks / 30, U = Math.max(0, phys(um[n])), us = KAP * U / Math.max(0.5, Math.log(d / z0) - 1);
    const u = solid[n] ? 0 : Math.max(0, us / KAP * Math.log(Math.max(z, z0 * 1.05) / z0)), Tm = +X.p.T, turb = u * 0.1 * Math.sqrt(2 / Tm) * gauss(st.R);
    const Nr = Math.max(0, (u + turb - 0.013) / 0.252), cnt = Math.round(Nr * Tm); return { v: cnt > 0 ? 0.013 + 0.252 * cnt / Tm : 0, cnt, us };
  }
  function sectionStep(i) {
    const M = +X.p.M, y = WR * i / (M + 1), j = clamp(Math.floor(y / DX), 0, NY - 1), d = Math.max(0.05, hOf(j) + gauss(st.R) * 0.01), w = WR / (M + 1);
    let zs, v; if (d >= 0.75) { const a = meter(j, 0.8 * d), b = meter(j, 0.2 * d); zs = [0.8 * d, 0.2 * d]; v = (a.v + b.v) / 2; } else { const a = meter(j, 0.4 * d); zs = [0.4 * d]; v = a.v; }
    const q = v * d * w; st.sec.push({ y, d, v, q, zs });
    X.row(["Огтлол", nf(y, 1), nf(d, 2), d >= 0.75 ? "0.2d / 0.8d" : "0.6d", nf(v, 3), nf(q, 3)]);
  }
  const relines = () => { if (st.view === "sec") chartSec(); else chartProf(); };

  const I = {
    title: "Голын урсгалын талбар: торон Больцманы загвар, гидрометрийн хэмжилт",
    goal: "Голын 60 × 24 м хэсэгт <b>гүүрийн тулгуур, далан хашлага, нарийсал</b>-ын эргэн тойрон дахь 2D урсгалыг <b>торон Больцманы (LBM, D2Q9)</b> аргаар загварчилж хурдны талбар, эргүүлэг, сүүдрийн бүсийг судлах; <b>сэнстэй хурд хэмжигчээр</b> босоо шугам дээр хурдны профайл хэмжиж <b>логарифм хууль</b> u = (u*/κ)·ln(z/z₀)-оор u*, z₀, τ₀-ийг тодорхойлох; <b>дундаж хэсгийн аргаар</b> голын зарцуулалтыг хэмжиж загварын зарцуулалттай харьцуулах.",
    kit: ["Голын хэсгийн загвар 60 × 24 м, гүний хуваарилалт (эрэгт 0.25h)", "LBM D2Q9 тор 150 × 60 (Δx = 0.4 м), BGK + Смагоринский, лог хуулийн ёроолын үрэлт c_f(k_s, h)", "Гидрометрийн трос, жингийн/дүүжин туйван", "Сэнстэй хурд хэмжигч (ГР-21 төрлийн): v = 0.013 + 0.252·N", "Секундомер / эргэлт тоолуур, гүн хэмжих туйван"],
    theory: `<p><b>LBM D2Q9:</b> f<sub>i</sub>(x + c<sub>i</sub>, t + 1) = f<sub>i</sub> − ω(f<sub>i</sub> − f<sub>i</sub><sup>eq</sup>), ν = (τ − ½)/3, Смагоринский C<sub>s</sub> = 0.17. Гүнээр дундажласан урсгалд ёроолын үрэлт <b>F = −c<sub>f</sub>·|u|·u / h</b>, c<sub>f</sub> = [κ/(ln(h/z₀) − 1)]² (лог хуулиас, z₀ = k<sub>s</sub>/30) ба урсгалыг хөдөлгөх налуугийн хүч gS — жигд хэсэгт тэнцэж u = √(ghS/c<sub>f</sub>), иймээс гүехэн, барзгар хэсэгт хурд бага; барзгар ихсэх тусам саадын ардах сүүдрийн бүс богиносно. Загвар нь гүнээр дундажласан хурдны 2D талбарыг (∇·u ≈ 0) бодох тул гүн хувьсах хэсэгт огтлолын зарцуулалт Σu·h·Δy оролтынхоос хэдэн хувиар зөрж болно.</p>
<p><b>Логарифм хууль</b> (бүдүүн ёроол): u(z) = (u*/κ)·ln(z/z₀), κ = 0.41, z₀ = k<sub>s</sub>/30; гүнээр дундаж ū = (u*/κ)(ln(h/z₀) − 1). u нь ln z-ийн шугаман функц: u = A·ln z + B ⇒ u* = κA, z₀ = e<sup>−B/A</sup>, ёроолын шүргэх хүчдэл τ₀ = ρu*².</p>
<p><b>Хурд хэмжигч:</b> v = a + b·N (N — эрг/с, T секундэд тоолно); h ≥ 0.75 м бол v̄ = (v<sub>0.2</sub> + v<sub>0.8</sub>)/2, бусад үед v̄ = v<sub>0.6</sub> (гадаргуугаас 0.6h = ёроолоос 0.4h).</p>
<p><b>Дундаж хэсгийн арга</b> (ISO 748): q<sub>i</sub> = v̄<sub>i</sub>·d<sub>i</sub>·(b<sub>i+1</sub> − b<sub>i−1</sub>)/2, Q = Σq<sub>i</sub>. Тулгуурын ард эргүүлэг тасрах давтамж f ≈ St·U/D, St ≈ 0.2.</p>`,
    safety: "Гол дээрх хэмжилтийг аврах хантааз, хамгаалалтын олстой, 2-оос доошгүй хүнтэй хийнэ; хурд × гүн &gt; 1 м²/с бол явган (wading) хэмжилт хориотой — тросон байгууламж, завь ашиглана. Хаврын мөс хөдлөх, үерийн үед хэмжилт хийхгүй.",
    steps: ["Саадын төрлийг сонгож урсгал тогтворжихыг хүлээх (≈ 1–2 урсгалын хугацаа)", "Хурдны зураглалаас хурдсалт, сүүдрийн бүс, эргүүлэг тасрахыг ажиглах", "Гидрометрийн огтлолын байрлалыг сонгож босоо шугам дээр хурдны профайл хэмжих", "Логарифм хуулиар u*, z₀, τ₀-ийг тодорхойлж k_s/30-тай харьцуулах", "Дундаж хэсгийн аргаар огтлолын зарцуулалтыг хэмжих", "Хэмжсэн Q-г загварын Q-тэй харьцуулж алдааны эх үүсвэрийг (T, босоо шугамын тоо) дүгнэх"],
    params: [
      { k: "ob", n: "Саад", opts: Object.entries(OBS), v: "pier" },
      { k: "U", n: "Орох урсгалын дундаж хурд U", u: "м/с", min: 0.3, max: 2.0, step: 0.1, v: 1.0 },
      { k: "h", n: "Голын хамгийн их гүн h", u: "м", min: 1.0, max: 3.0, step: 0.1, v: 2.0 },
      { k: "ks", n: "Ёроолын барзгар", opts: Object.entries(KS).map(([k, v]) => [k, v[0]]), v: "grav" },
      { k: "xm", n: "Гидрометрийн огтлолын байрлал x", u: "м", min: 4, max: 58, step: 1, v: 12 },
      { k: "M", n: "Босоо шугамын тоо", u: "", min: 5, max: 15, step: 1, v: 9 },
      { k: "vi", n: "Профайлын босоо шугам №", u: "", min: 1, max: 15, step: 1, v: 5 },
      { k: "T", n: "Цэг бүрийн хэмжилтийн хугацаа T", u: "с", min: 10, max: 120, step: 10, v: 60 },
    ],
    actions: [{ k: "prof", n: "Профайл хэмжих", icon: "rec", pri: true }, { k: "sec", n: "Огтлолын зарцуулалт хэмжих", icon: "play" }, { k: "run", n: "Түр зогсоох", icon: "pause" }, { k: "clr", n: "Хэмжилт цэвэрлэх", icon: "reset" }],
    chart: { x: "Огтлолын дагуух зай y, м", y: "v̄, м/с", series: [{ n: "LBM" }] },
    cols: ["Хэмжилт", "y, м", "d, м", "z, м / арга", "v, м/с", "q_i, м³/с"],
    view: { pos: [0.6, 10.6, 11.8], target: [0.6, 0, 0.2] },
    reset() { st.run = true; st.dirty = true; st.meas = null; st.prof = []; st.sec = []; st.R = rng(23); st.rec = 0; X.act("run", { n: "Түр зогсоох", icon: "pause", on: false }); X.result(""); },
    onParam(k) {
      if (k === "ob" || k === "U" || k === "h") { st.dirty = true; st.meas = null; st.prof = []; st.sec = []; X.step(0); }
      if (k === "ks") { st.dirty = true; st.meas = null; st.prof = []; st.sec = []; X.step(0); }
      if (k === "xm" || k === "vi" || k === "M") { if (st.meas) { st.meas = null; X.note("Хэмжилт зогслоо (байрлал өөрчлөгдсөн)"); } st.prof = []; st.sec = []; }
      if (+X.p.vi > +X.p.M) X.setParam("vi", +X.p.M);
      placeCW(clamp(WR * +X.p.vi / (+X.p.M + 1) / DX, 0, NY - 1)); drawOv(); relines();
    },
    onAction(k) {
      if (k === "run") { st.run = !st.run; X.act("run", { n: st.run ? "Түр зогсоох" : "Үргэлжлүүлэх", icon: st.run ? "pause" : "play", on: !st.run }); return; }
      if (k === "clr") { st.prof = []; st.sec = []; X.clearRows(); drawOv(); relines(); X.result(""); return; }
      if (st.meas) { X.note("Өмнөх хэмжилт дуусахыг хүлээнэ үү", true); return; }
      if (st.steps * U0 / NX < 0.8) X.note("Урсгал хараахан тогтворжоогүй — хэмжилтийг дараалалд оруулав, тогтворжмогц эхэлнэ");
      if (k === "prof") { st.prof = []; st.meas = { k: "prof", i: 0, t: 0, j: clamp(WR * +X.p.vi / (+X.p.M + 1) / DX, 0, NY - 1) }; chartProf(); }
      if (k === "sec") { st.sec = []; st.meas = { k: "sec", i: 1, t: 0, j: 0 }; X.clearRows(); chartSec(); }
    },
    tick(dt) {
      st.t += dt;
      if (st.dirty) { st.dirty = false; setup(); paint(); drawLeg(); for (const [k, g] of Object.entries(obG)) g.visible = k === X.p.ob; placeCW(clamp(WR * +X.p.vi / (+X.p.M + 1) / DX, 0, NY - 1)); }
      if (st.run) { const t0 = performance.now(); for (let s = 0; s < st.spf; s++) step(); const per = (performance.now() - t0) / st.spf; st.spf = clamp(Math.round(10 / Math.max(0.4, per)), 1, 5); moveStreaks(st.spf); }
      if (st.gC(dt)) paint();
      if (st.gP(dt)) { drawOv(); if (st.view === "sec" && !st.meas) chartSec(); if (st.steps * U0 / NX > 1) X.step(0);
        let km = 0; for (let n = 0; n < N; n++) { const k = Math.hypot(vx[n], vy[n]); if (k > km) km = k; } st.kmax = km / U0; if (st.kmax > 1.3) X.step(1); }
      prop.rotation.x += dt * 20 * (st.meas ? 1 : 0.2); lbV.show(!!st.meas && st.meas.k === "prof");
      // хэмжилт (тогтворжсон урсгал дээр)
      const m = st.meas; if (m && st.steps * U0 / NX >= 0.8) {
        if (m.k === "prof") { const zr = [0.05, 0.1, 0.2, 0.4, 0.6, 0.8, 0.95]; m.t += dt; if (m.t > 0.45) { m.t = 0; const j = Math.floor(m.j), d = hOf(j), z = zr[m.i] * d, r = meter(j, z);
            st.prof.push({ y: (j + 0.5) * DX, d, z, u: r.v, us: r.us }); X.row([`Профайл №${X.p.vi}`, nf((j + 0.5) * DX, 1), nf(d, 2), nf(z, 2), nf(r.v, 3), "—"]); m.i++; drawOv(); chartProf(); setL(lbV, `${r.cnt} эрг / ${X.p.T} с`);
            if (m.i >= zr.length) { st.meas = null; const fit = chartProf(); X.step(2); if (fit) { X.step(3); const us = fit.a * KAP, z0 = Math.exp(-fit.b / fit.a), ks = KS[X.p.ks][1];
                X.result(`Профайл (y = ${nf((j + 0.5) * DX, 1)} м, d = ${nf(d, 2)} м): u = ${nf(fit.a, 3)}·ln z + ${nf(fit.b, 3)} (R² = ${nf(fit.r2, 3)}) → <b>u* = κA = ${nf(us, 3)} м/с</b>, <b>z₀ = ${z0 < 1e-3 ? (z0 * 1000).toFixed(2) + " мм" : nf(z0 * 1000, 1) + " мм"}</b> (k_s/30 = ${nf(ks / 30 * 1000, 2)} мм), τ₀ = ρu*² = <b>${nf(1000 * us * us, 2)} Па</b>. Ёроолын үрэлтийн коэффициент c_f = (u*/ū)² = ${nf((us / Math.max(0.01, st.prof.reduce((s, r) => s + r.u, 0) / st.prof.length)) ** 2, 4)}.`); } } } }
        else { m.t += dt; const M = +X.p.M, yt = WR * m.i / (M + 1) / DX; m.j += clamp(yt - m.j, -12 * dt, 12 * dt); placeCW(m.j);
          if (Math.abs(yt - m.j) < 0.05 && m.t > 0.5) { m.t = 0; sectionStep(m.i); drawOv(); chartSec(); m.i++;
            if (m.i > M) { st.meas = null; const Qm = st.sec.reduce((s, r) => s + r.q, 0), A = st.sec.reduce((s, r) => s + r.d * WR / (M + 1), 0), err = (Qm - st.Qt) / st.Qt * 100; st.rec++; X.step(4); X.step(5);
              X.row(["Σ (Q)", "—", nf(A, 1) + " м²", "—", nf(Qm / A, 3), nf(Qm, 2)]);
              X.result(`Дундаж хэсгийн арга (${M} босоо шугам, T = ${X.p.T} с): <b>Q = Σq<sub>i</sub> = ${nf(Qm, 2)} м³/с</b>, огтлолын талбай ${nf(A, 1)} м², дундаж хурд ${nf(Qm / A, 3)} м/с. Загварын (оролтын) зарцуулалт ${nf(st.Qt, 2)} м³/с → алдаа <b>${nf(err, 1)} %</b>${Math.abs(err) > 5 ? " — огтлол саадад ойр (эргүүлэг, хөндлөн урсгал) эсвэл босоо шугам цөөн байна" : " (ISO 748: ±5 %-д багтана)"}.`); } } } }
    },
    read() {
      const ks = KS[X.p.ks][1], hm = +X.p.h, z0 = ks / 30, us = KAP * +X.p.U / (Math.log(hm * 0.8 / z0) - 1), D = X.p.ob === "pier" ? 3 : 0;
      return [["LBM алхам / урсгалын хугацаа", `${sp(st.steps)} / ${nf(st.steps * U0 / NX, 2)}`], ["Алхам / кадр", String(st.spf)], ["Загварын зарцуулалт Q", nf(st.Qt, 2), "м³/с"],
        ["Фрудын тоо (төв хэсэг)", nf(+X.p.U / Math.sqrt(G * hm), 3)], ["Хурдны хамгийн их харьцаа |u|/U", nf(st.kmax, 2)], ["u* (тооцоо, төв)", nf(us, 3), "м/с"],
        D ? ["Эргүүлэг тасрах давтамж f = 0.2U/D", nf(0.2 * +X.p.U / D, 3), "Гц"] : ["Саад", OBS[X.p.ob].split(" (")[0]], ["Хэмжилт", st.meas ? (st.meas.k === "prof" ? `профайл ${st.meas.i}/7` : `огтлол ${st.meas.i - 1}/${X.p.M}`) : "—"]];
    },
    busy: () => !!st.meas,
    snap: () => ({ prof: st.prof, sec: st.sec, rec: st.rec }),
    load(s) { if (!s) return; st.prof = Array.isArray(s.prof) ? s.prof : []; st.sec = Array.isArray(s.sec) ? s.sec : []; st.rec = s.rec || 0; st.meas = null; drawOv(); relines(); },
    dispose() { mtex.dispose(); },
  };
  return I;
};

/* ======================= sed — хурдас: тунах хурд, Шилдс, Мейер-Петер–Мюллер, усан сангийн лайдан ======================= */
MODES.sed = (X) => {
  const DS = [[2, "2 мкм — шавар (клей)"], [8, "8 мкм — нарийн тоос"], [31, "31 мкм — дунд тоос"], [63, "63 мкм — тоос/элсний зааг"], [125, "125 мкм — нарийн элс"], [250, "250 мкм — дунд элс"], [500, "500 мкм — бүдүүн элс"], [1000, "1 мм — маш бүдүүн элс"], [2000, "2 мм — нарийн хайрга"]];
  const RHO = [[2650, "Кварц (2650 кг/м³)"], [1400, "Нүүрсний тоос (1400 кг/м³)"], [5100, "Магнетит (5100 кг/м³)"]];
  const D50 = [[0.2, "0.2 мм — нарийн элс"], [0.5, "0.5 мм — дунд элс"], [1.0, "1.0 мм — бүдүүн элс"], [2.0, "2.0 мм — нарийн хайрга"]];
  const HC = 0.4, BF = 0.3, LF = 2.5, POR = 0.4, RS = 2650, KAP = 0.41;
  const st = { part: "col", R: rng(41), drop: null, rowsC: [], rowsB: [], run: false, tB: 0, M: 0, M0: 0, t0: 0, amp: 0, ph: 0, yrs: null, res: [], g: gate(12), gB: gate(15), gR: gate(6), wR: 0, t: 0, resR: null };
  const I = {};
  /* ---- физик ---- */
  const nu = (t) => muW(t) / rhoW(t);
  const wStokes = (d, t, rs) => (rs - rhoW(t)) * G * d * d / (18 * muW(t));
  const wFC = (d, t, rs) => { const R = (rs - rhoW(t)) / rhoW(t), v = nu(t); return R * G * d * d / (18 * v + Math.sqrt(0.75 * 1.0 * R * G * d ** 3)); }; // Фергюсон–Черч (2004), C1 = 18, C2 = 1.0
  const Dst = (d, t = 20, rs = RS) => d * (((rs / rhoW(t) - 1) * G) / nu(t) ** 2) ** (1 / 3);
  const thc = (ds) => 0.3 / (1 + 1.2 * ds) + 0.055 * (1 - Math.exp(-0.02 * ds)); // Соулсби–Уайтхаус (1997)
  function bedState() {
    const d = +X.p.d50 / 1000, h = +X.p.hf, S = +X.p.S / 1000, Rh = BF * h / (BF + 2 * h), us = Math.sqrt(G * Rh * S), s1 = RS / rhoW(15) - 1;
    const th = us * us / (s1 * G * d), ds = Dst(d, 15), tc = thc(ds), Tst = (th - tc) / tc, ks = 3 * d, U = us * 2.5 * Math.log(11 * Rh / ks), Fr = U / Math.sqrt(G * h);
    const qMPM = 8 * Math.max(0, th - 0.047) ** 1.5, qWPf = 3.97 * Math.max(0, th - 0.0495) ** 1.5, qWP = 3.97 * Math.max(0, th - Math.max(tc, 0.04)) ** 1.5, sc = Math.sqrt(s1 * G * d ** 3);
    let reg = "хөдөлгөөнгүй (тэгш ёроол)", lam = 0, dl = 0;
    if (Tst > 0) { if (Fr > 0.8 || Tst > 15) reg = "дээд горимын тэгш ёроол / антидюн";
      else if (ds < 14 && Tst < 3) { reg = "долгион (ripples)"; lam = 0.245 * (d * 1000) ** 0.35; dl = 0.12 * lam; }
      else { reg = "манхан (dunes)"; lam = 7.3 * h; dl = 0.11 * h * (d / h) ** 0.3 * (1 - Math.exp(-0.5 * Tst)) * (25 - Tst); } }
    return { d, h, S, Rh, us, th, ds, tc, Tst, U, Fr, qMPM, qWP, sc, qb: qWP * sc, qbM: qMPM * sc, qbW: qWPf * sc, reg, lam, dl: Math.max(0, dl), tau: rhoW(15) * us * us };
  }
  const brune = (ci) => 100 * 0.97 ** (0.19 ** Math.log10(Math.max(1e-4, ci)));

  /* ---- 3D: тунах багана ---- */
  const glass = X.glass(), waterM = own(X, "#2f86d1", { op: 0.5, r: 0.08 }), steel = own(X, "#8e99a6", { m: 0.7, r: 0.3 });
  const CX = -6.5, CZ = 0.2, CH = 5.6, CB = 0.3, CR = 0.34;
  X.add(X.cyl(0.62, 0.66, 0.3, "#334155", { r: 0.5 }), CX, 0, CZ);
  const colG = mesh(new T.CylinderGeometry(CR, CR, CH + 0.4, 32, 1, true).translate(0, (CH + 0.4) / 2, 0), glass); colG.position.set(CX, CB, CZ); colG.renderOrder = 2; X.g.add(colG);
  const colW = mesh(new T.CylinderGeometry(CR - 0.02, CR - 0.02, CH, 32).translate(0, CH / 2, 0), waterM); colW.position.set(CX, CB, CZ); colW.renderOrder = 1; X.g.add(colW);
  X.tag(colG, "Тунах багана Ø 68 мм, усны өндөр 560 мм — хоёр тэмдгийн зай 400 мм");
  const mkM = basic(X, { c: "#111827" }), yTop = CB + CH - 0.6, yBot = yTop - HC * 10;
  for (const yy of [yTop, yBot]) { const r = mesh(new T.TorusGeometry(CR + 0.004, 0.012, 6, 40).rotateX(Math.PI / 2), mkM); r.position.set(CX, yy, CZ); X.g.add(r); }
  X.label("0", [CX + CR + 0.18, yTop, CZ]); X.label("400 мм", [CX + CR + 0.35, yBot, CZ]);
  const th1 = mesh(new T.CylinderGeometry(0.025, 0.025, 3.2, 8).translate(0, 1.6, 0), own(X, "#f1f5f9", { op: 0.8 })); th1.position.set(CX - 0.18, CB + CH - 2.6, CZ - 0.12); X.g.add(th1);
  const bulb = mesh(new T.SphereGeometry(0.05, 10, 8), own(X, "#dc2626")); bulb.position.set(CX - 0.18, CB + CH - 2.6, CZ - 0.12); X.g.add(bulb);
  X.tag(th1, "Термометр — усны температур ν(T)-д нөлөөлнө");
  const sw = X.device({ w: 1.3, h: 0.8, d: 0.45, color: "#e2e8f0", screen: { w: 1.05, h: 0.36, y: 0.55, px: 260 }, label: "Секундомер" }); X.add(sw.g, -4.9, 0, 2.6);
  const NPc = 14, pim = new T.InstancedMesh(new T.SphereGeometry(0.028, 8, 6), own(X, "#6b4f2a", { r: 0.8 }), NPc); pim.frustumCulled = false; X.g.add(pim);
  const PCx = new Float32Array(NPc), PCz = new Float32Array(NPc), PCk = new Float32Array(NPc), PCy = new Float32Array(NPc), m4 = new T.Matrix4();
  function hideP() { m4.makeScale(0, 0, 0); for (let i = 0; i < NPc; i++) pim.setMatrixAt(i, m4); pim.instanceMatrix.needsUpdate = true; }
  hideP();

  /* ---- 3D: хурдасны суваг (1 : 3) ---- */
  const FX0 = -4.4, FL = 8.4, FW = 1.0, FBY = 1.0, SB = 0.35, NXb = 169, NZb = 5;
  const fg = new T.Group(); X.add(fg, FX0, FBY, -0.4);
  fg.add(mesh(bgeo(FL + 0.3, 0.1, FW + 0.2, FL / 2, -0.05, 0), own(X, "#475569", { m: 0.4 })));
  for (const z of [FW / 2 + 0.02, -FW / 2 - 0.02]) { const w = mesh(bgeo(FL, 1.7, 0.04, FL / 2, 0.85, z), own(X, "#e0f2fe", { op: 0.15, r: 0.05 })); w.renderOrder = 2; fg.add(w); }
  for (let k = 0; k <= 4; k++) for (const z of [FW / 2 + 0.06, -FW / 2 - 0.06]) fg.add(mesh(bgeo(0.06, 1.7, 0.05, k * FL / 4, 0.85, z), steel));
  for (const x of [0.6, FL - 0.6]) X.add(X.box(0.5, FBY - 0.1, 0.8, "#52525b"), FX0 + x, 0, -0.4);
  const sandM = own(X, "#d6b97a", { r: 1, side: true });
  const bgeoS = new T.PlaneGeometry(FL, FW - 0.01, NXb - 1, NZb - 1).rotateX(-Math.PI / 2).translate(FL / 2, SB, 0), bpos = bgeoS.attributes.position; bpos.setUsage(T.DynamicDrawUsage);
  const bed = mesh(bgeoS, sandM); fg.add(bed); X.tag(bed, "Элсэн ёроол — хөдөлгөөнт ёроолын хэлбэр (долгион / манхан)");
  const fpos = new Float32Array(NXb * 2 * 3), fidx = []; for (let i = 0; i < NXb - 1; i++) { const a = i * 2; fidx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  const fgeo = new T.BufferGeometry(); fgeo.setAttribute("position", new T.BufferAttribute(fpos, 3).setUsage(T.DynamicDrawUsage)); fgeo.setIndex(fidx);
  const front = mesh(fgeo, own(X, "#c4a468", { r: 1, side: true })); front.frustumCulled = false; fg.add(front);
  const fwat = mesh(bgeo(FL, 1, FW - 0.02, FL / 2, 0.5, 0), own(X, "#3b8fd6", { op: 0.42, r: 0.06 })); fwat.renderOrder = 1; fg.add(fwat);
  const trap = new T.Group(); X.add(trap, FX0 + FL + 0.55, 0, -0.4);
  trap.add(mesh(bgeo(0.9, 0.3, 0.9, 0, 0.15, 0), own(X, "#334155", { r: 0.5 })));
  trap.add(mesh(bgeo(0.7, 0.45, 0.7, 0, 0.53, 0), own(X, "#94a3b8", { op: 0.5 })));
  const pile = mesh(new T.ConeGeometry(0.3, 0.3, 18).translate(0, 0.15, 0), sandM); pile.position.y = 0.32; trap.add(pile);
  X.tag(trap.children[1], "Хурдас баригч сагс жинлүүр дээр — ёроолын зөөгдлийг жингээр хэмжинэ");
  const sc = X.device({ w: 1.3, h: 0.7, d: 0.4, color: "#e2e8f0", screen: { w: 1.05, h: 0.32, y: 0.48, px: 260 }, label: "Жинлүүр" }); X.add(sc.g, FX0 + FL - 0.6, 0, 1.4);
  const NPb = 110, bim = new T.InstancedMesh(new T.SphereGeometry(0.02, 6, 4), own(X, "#a16207", { r: 0.9 }), NPb); bim.frustumCulled = false; fg.add(bim);
  const PBx = new Float32Array(NPb), PBz = new Float32Array(NPb), PBp = new Float32Array(NPb), PR = rng(9);
  for (let i = 0; i < NPb; i++) { PBx[i] = PR() * FL; PBz[i] = (PR() - 0.5) * (FW - 0.15); PBp[i] = PR(); }
  const bedH = (x, z) => { if (st.amp <= 1e-5 || st.lam <= 0) return 0; const L = st.lam * 10 / 3, p = (((x - st.ph) / L) % 1 + 1) % 1, wv = st.reg3 ? 0.18 * Math.sin(z * 4 + x * 0.7) : 0, q = (p + wv + 1) % 1;
    return st.amp * 10 / 3 * (q < 0.78 ? q / 0.78 - 0.5 : (1 - q) / 0.22 - 0.5); };
  function shapeBed() {
    for (let k = 0; k < bpos.count; k++) { const x = bpos.getX(k), z = bpos.getZ(k); bpos.setY(k, SB + bedH(x, z)); }
    bpos.needsUpdate = true; bgeoS.computeVertexNormals();
    for (let i = 0; i < NXb; i++) { const x = i * FL / (NXb - 1), o = i * 6; fpos[o] = x; fpos[o + 1] = SB + bedH(x, FW / 2); fpos[o + 2] = FW / 2 - 0.004; fpos[o + 3] = x; fpos[o + 4] = 0.002; fpos[o + 5] = FW / 2 - 0.004; }
    fgeo.attributes.position.needsUpdate = true; fgeo.computeVertexNormals(); fgeo.computeBoundingSphere();
  }

  /* ---- 3D: усан сангийн загвар ---- */
  const RX = 6.5, rg = new T.Group(); X.add(rg, RX, 0, 0);
  const terr = own(X, "#7d8f58", { r: 1, flat: true });
  rg.add(mesh(bgeo(3.0, 0.3, 4.2, 0, 0.15, 0), own(X, "#6b5b45", { r: 1 })));
  for (const s of [-1, 1]) { const sh = new T.Shape(); sh.moveTo(s * 0.55, 0); sh.lineTo(s * 1.5, 0); sh.lineTo(s * 1.5, 1.3); sh.lineTo(s * 1.2, 1.3); sh.lineTo(s * 0.55, 0);
    rg.add(mesh(new T.ExtrudeGeometry(sh, { depth: 4.2, bevelEnabled: false }).translate(0, 0.3, -2.1), terr)); }
  const vs = new T.Shape(); vs.moveTo(-0.55, 0); vs.lineTo(0.55, 0); vs.lineTo(1.16, 0.9); vs.lineTo(-1.16, 0.9); vs.lineTo(-0.55, 0);
  const rw = mesh(new T.ExtrudeGeometry(vs, { depth: 3.5, bevelEnabled: false }).translate(0, 0.3, -1.65), own(X, "#2f7fbf", { op: 0.62, r: 0.1 })); rw.renderOrder = 1; rg.add(rw);
  rg.add(mesh(bgeo(2.6, 1.35, 0.35, 0, 0.3 + 0.675, -1.85), own(X, "#cbd5e1", { r: 0.8 })));
  X.tag(rg.children[rg.children.length - 1], "Далан — усан сангийн загвар");
  const ds = new T.Shape(); ds.moveTo(0, 0.86); ds.lineTo(-0.75, 0.86); ds.lineTo(-1.0, 0.02); ds.lineTo(0, 0.02); ds.lineTo(0, 0.86); // (z, y): дельтийн хэлбэр
  const deltaG = new T.ExtrudeGeometry(ds, { depth: 1, bevelEnabled: false }); deltaG.rotateY(-Math.PI / 2); deltaG.translate(0.5, 0, 0);
  const delta = mesh(deltaG, sandM); delta.position.set(0, 0.3, 1.85); rg.add(delta); X.tag(delta, "Лайдангийн дельт (topset + foreset) — усан сангийн эзэлхүүнийг бууруулна");
  const botset = mesh(bgeo(1.15, 1, 3.4, 0, 0.5, 0), own(X, "#8b7355", { r: 1 })); botset.position.set(0, 0.3, 0.05); rg.add(botset);
  const lbRes = X.label("Усан сан (загвар)", [RX, 1.9, -0.2]), lbCol = X.label("Тунах багана", [CX, CB + CH + 0.75, CZ]), lbFl = X.label("Хурдасны суваг (1 : 3)", [FX0 + 2.0, FBY + 2.2, -0.4]), lbBed = X.label("", [FX0 + FL * 0.55, FBY + 2.2, -0.4]);
  function placeRes(frac) { const f = clamp(frac, 0, 1), L = clamp(f * 3.4, 0.001, 3.3); delta.scale.set(1, Math.min(1, 0.25 + f * 2), Math.max(0.02, L)); delta.position.z = 1.85; delta.visible = f > 0.002; botset.scale.y = Math.max(0.001, f * 0.18); botset.visible = f > 0.002; }

  /* ---- overlay (MPM) ---- */
  const ov = X.overlay({ title: "Ёроолын зөөгдөл: q* — θ (лог–лог)", w: 300, h: 160 });
  function drawOv() {
    const c = ov.ctx, W = ov.W, H = ov.H; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    const L0 = 36, R0 = 10, T0 = 10, B0 = 22, lx0 = Math.log10(0.02), lx1 = Math.log10(2), ly0 = -5, ly1 = 1, sx = (t) => L0 + (Math.log10(t) - lx0) / (lx1 - lx0) * (W - L0 - R0), sy = (q) => H - B0 - (Math.log10(q) - ly0) / (ly1 - ly0) * (H - T0 - B0);
    for (let e = ly0; e <= ly1; e++) { line(c, L0, sy(10 ** e), W - R0, sy(10 ** e), 1, "#1e293b"); txt(c, "1e" + e, L0 - 4, sy(10 ** e), { f: F(8.5, 600), a: "right", c: "#94a3b8" }); }
    for (const t of [0.02, 0.05, 0.1, 0.2, 0.5, 1, 2]) { line(c, sx(t), T0, sx(t), H - B0, 1, "#1e293b"); txt(c, String(t), sx(t), H - 11, { f: F(8.5, 600), a: "center", c: "#94a3b8" }); }
    const pl = (f, col, dash) => { c.beginPath(); let on = false; for (let k = 0; k <= 120; k++) { const t = 10 ** (lx0 + (lx1 - lx0) * k / 120), q = f(t); if (q > 1e-5) { const X1 = sx(t), Y1 = sy(q); if (on) c.lineTo(X1, Y1); else { c.moveTo(X1, Y1); on = true; } } }
      c.strokeStyle = col; c.lineWidth = 2; c.setLineDash(dash || []); c.stroke(); c.setLineDash([]); };
    pl((t) => 8 * Math.max(0, t - 0.047) ** 1.5, "#f87171"); pl((t) => 3.97 * Math.max(0, t - 0.0495) ** 1.5, "#38bdf8", [5, 3]);
    const b = bedState(); line(c, sx(b.tc), T0, sx(b.tc), H - B0, 1.2, "#fbbf24", [3, 3]);
    c.fillStyle = "#fde68a"; for (const r of st.rowsB) if (r.qs > 1e-5) { c.beginPath(); c.arc(sx(r.th), sy(r.qs), 3.4, 0, TAU); c.fill(); }
    txt(c, "МПМ 8(θ−0.047)^1.5", L0 + 6, T0 + 8, { f: F(9.5, 700), c: "#f87171" }); txt(c, "Вонг–Паркер 3.97(θ−0.0495)^1.5", L0 + 6, T0 + 21, { f: F(9.5, 700), c: "#38bdf8" }); txt(c, "θc", sx(b.tc) + 3, H - B0 - 8, { f: F(9, 800), c: "#fbbf24" });
    txt(c, "θ", W - R0, H - B0 - 8, { f: F(10, 800), a: "right", c: "#e2e8f0" }); txt(c, "q*", 6, T0 + 2, { f: F(10, 800), c: "#e2e8f0" });
  }

  /* ---- графикууд ---- */
  const COLS = { col: ["d, мкм", "T, °C", "ρs, кг/м³", "t, с", "w хэмж., мм/с", "w Стокс, мм/с", "w Ф–Ч, мм/с", "Re_p", "Горим"],
    bed: ["d₅₀, мм", "h, м", "S, ‰", "u*, м/с", "θ", "θc", "Ёроолын хэлбэр", "q_b хэмж., г/(м·с)", "q_b МПМ, г/(м·с)", "Харьц."],
    res: ["Он", "Эзэлхүүн, сая м³", "C/I", "TE, %", "Тунасан, сая м³/жил", "Алдагдсан, %"] };
  function chartCol() {
    const t = +X.p.T, rs = +X.p.rs, s1 = [], s2 = [];
    for (let k = 0; k <= 30; k++) { const lg = Math.log10(1) + k * (Math.log10(4000) - 0) / 30, d = 10 ** lg * 1e-6; s1.push([+lg.toFixed(3), +(wStokes(d, t, rs) * 1000).toExponential(4)]); s2.push([+lg.toFixed(3), +(wFC(d, t, rs) * 1000).toExponential(4)]); }
    chartMix(X, { x: "lg d (мкм)", y: "Тунах хурд w, мм/с (лог)", logy: true, xr: [0, 3.6], yr: [1e-4, 1e3], lines: [{ x: Math.log10(63), n: "63 мкм", c: "#94a3b8" }] },
      [{ n: `Стокс (${t} °C)`, c: "#94a3b8", pts: s1 }, { n: "Фергюсон–Черч", c: "#2563eb", pts: s2 }], [{ n: "Хэмжилт", c: "#e11d48", pts: st.rowsC.map((r) => [Math.log10(r.d), r.w]) }]);
  }
  function chartBed() {
    const cur = []; for (let k = 0; k <= 30; k++) { const lg = k * 3 / 30, ds = 10 ** lg; cur.push([+lg.toFixed(3), +thc(ds).toFixed(5)]); }
    const b = bedState();
    chartMix(X, { x: "lg D*  (D* = d·[(s−1)g/ν²]^⅓)", y: "Шилдсийн параметр θ (лог)", logy: true, xr: [0, 3], yr: [0.01, 3] },
      [{ n: "Шилдсийн муруй (Соулсби–Уайтхаус)", c: "#0f172a", pts: cur }], [{ n: "Одоогийн нөхцөл", c: "#16a34a", pts: [[Math.log10(b.ds), b.th]] }, { n: "Хэмжилт", c: "#e11d48", pts: st.rowsB.map((r) => [Math.log10(r.ds), r.th]) }]);
  }
  function chartRes() {
    const a = st.res.map((r) => [r.y, r.cp]), b = st.res.map((r) => [r.y, r.te]);
    X.chartCfg({ x: "Ашиглалтын хугацаа, жил", y: "%", type: "line", xr: [0, Math.max(50, st.res.length ? st.res[st.res.length - 1].y : 50)], yr: [0, 100], logy: false, fit: false, series: [{ n: "Үлдсэн эзэлхүүн, %", c: "#2563eb" }, { n: "Баригдах үр ашиг TE, %", c: "#e11d48" }], lines: [{ y: 50, n: "50 %", c: "#94a3b8" }] });
    X.plotSet(0, a); X.plotSet(1, b);
  }
  function showRows() { X.clearRows(); I.cols = COLS[st.part]; const R = st.part === "col" ? st.rowsC : st.part === "bed" ? st.rowsB : st.res.filter((r) => r.row); R.forEach((r) => X.row(r.cells)); }
  function setPart(p, look) {
    st.part = p; if (X.p.part !== p) X.setParam("part", p); showRows(); ov.show(p === "bed");
    if (p === "col") chartCol(); else if (p === "bed") { chartBed(); drawOv(); } else chartRes();
    if (look) X.look(p === "col" ? [CX + 0.8, 3.2, 0] : p === "bed" ? [0, 1.8, -0.4] : [RX - 0.3, 1.0, 0], p === "bed" ? 11 : 8.5);
  }
  /* ---- хэсэг тус бүрийн үйлдэл ---- */
  function dropStart() {
    const d = +X.p.d * 1e-6, t = +X.p.T, rs = +X.p.rs, w = wFC(d, t, rs);
    if (w <= 0) { X.note("Бөөмийн нягт уснаас бага — тунахгүй (хөвнө)", true); return; }
    const tf = HC / w, acc = Math.max(1, tf / 5); st.drop = { w, acc, t: 0, tf, done: false, rec: false };
    for (let i = 0; i < NPc; i++) { const a = st.R() * TAU, r = Math.sqrt(st.R()) * 0.17; PCx[i] = CX + Math.cos(a) * r; PCz[i] = CZ + Math.sin(a) * r; PCk[i] = 1 + gauss(st.R) * 0.08; PCy[i] = CB + CH - 0.05 - st.R() * 0.1; }
    X.step(0);
  }
  const fmtT = (s) => (s < 120 ? nf(s, 2) + " с" : s < 7200 ? `${Math.floor(s / 60)} мин ${nf(s % 60, 0)} с` : `${Math.floor(s / 3600)} ц ${Math.floor((s % 3600) / 60)} мин`);
  function dropRec() {
    const D = st.drop, d = +X.p.d, t = +X.p.T, rs = +X.p.rs, dm = d * 1e-6, ts = D.tf * (1 + gauss(st.R) * 0.006) + gauss(st.R) * 0.15, wm = HC / Math.max(0.05, ts) * 1000;
    const ws = wStokes(dm, t, rs) * 1000, wf = wFC(dm, t, rs) * 1000, Re = wf / 1000 * dm / nu(t), reg = Re < 0.5 ? "Стокс (ламинар)" : Re < 1000 ? "шилжилтийн" : "Ньютон (турбулент)";
    const cells = [String(d), String(t), String(rs), fmtT(ts), wm < 0.01 ? wm.toExponential(2) : nf(wm, 3), ws < 0.01 ? ws.toExponential(2) : nf(ws, 3), wf < 0.01 ? wf.toExponential(2) : nf(wf, 3), Re < 0.01 ? Re.toExponential(1) : nf(Re, 2), reg];
    st.rowsC.push({ d, t, w: wm, cells }); if (st.part === "col") { X.row(cells); chartCol(); }
    X.step(1); if (new Set(st.rowsC.map((r) => r.t)).size >= 2) X.step(2);
    X.result(`d = ${d} мкм, T = ${t} °C (ν = ${nf(nu(t) * 1e6, 3)} мм²/с): 400 мм-ийг ${fmtT(ts)}-д туусан → w = <b>${wm < 0.01 ? wm.toExponential(2) : nf(wm, 3)} мм/с</b>. Стокс: ${ws < 0.01 ? ws.toExponential(2) : nf(ws, 3)} мм/с, Фергюсон–Черч: ${wf < 0.01 ? wf.toExponential(2) : nf(wf, 3)} мм/с, Re<sub>p</sub> = ${Re < 0.01 ? Re.toExponential(1) : nf(Re, 2)} (${reg})${Re > 1 ? " — Стоксын томьёо хэт их утга өгнө" : ""}. 0 °C-д ν ≈ 1.79 мм²/с тул өвлийн хүйтэн усанд тунах хурд ${nf((1 - nu(20) / nu(0)) * 100, 0)} %-иар буурна.`);
  }
  function bedRec() {
    const b = bedState(), dt = st.tB - st.t0;
    if (!st.run || dt < 5) { X.note(st.run ? "Хурдас хангалттай цуглаагүй — дор хаяж 5 минут (загварын) урсгана уу" : "Эхлээд урсгалыг эхлүүлнэ үү", true); return; }
    const dM = (st.M - st.M0) * (1 + gauss(st.R) * 0.03), qm = dM / 1000 / (dt * 60) / BF, qs = qm / RS / b.sc, qmpm = b.qbM * RS * 1000;
    const cells = [nf(b.d * 1000, 2), nf(b.h, 3), nf(b.S * 1000, 1), nf(b.us, 4), nf(b.th, 3), nf(b.tc, 3), b.reg.split(" (")[0], nf(qm * 1000, 3), nf(qmpm, 3), qmpm > 0 ? nf(qm * 1000 / qmpm, 2) : "—"];
    st.rowsB.push({ th: b.th, ds: b.ds, qs, cells }); if (st.part === "bed") { X.row(cells); chartBed(); drawOv(); }
    st.M0 = st.M; st.t0 = st.tB; X.step(4); if (st.rowsB.length >= 3) X.step(5);
    X.result(`u* = √(gRS) = ${nf(b.us, 4)} м/с, θ = u*²/((s−1)gd) = <b>${nf(b.th, 3)}</b>, θc (D* = ${nf(b.ds, 1)}) = ${nf(b.tc, 3)} → ${b.th > b.tc ? `хөдөлгөөнтэй, T = ${nf(b.Tst, 2)}, ёроол: <b>${b.reg}</b>` : "<b>хөдөлгөөнгүй</b>"}. ${nf(dt, 1)} мин-д ${nf(dM, 1)} г → q<sub>b</sub> = <b>${nf(qm * 1000, 3)} г/(м·с)</b>; МПМ: ${nf(qmpm, 3)} г/(м·с)${qmpm > 0 ? ` (хэмжсэн/МПМ = ${nf(qm * 1000 / qmpm, 2)} — Вонг ба Паркер (2006) МПМ-ийг ≈ 2 дахин их үнэлдгийг тогтоосон)` : ""}.`);
  }
  function resRun() {
    const C0 = +X.p.C, Iv = +X.p.In, A = +X.p.A, ssy = +X.p.ssy, gd = 1.25, rows = []; let C = C0, y = 0, y50 = null, ydead = null;
    while (y <= 400) { const te = brune(C / Iv), vs = ssy * A * te / 100 / gd / 1e6; rows.push({ y, cp: C / C0 * 100, te, C, vs });
      if (y50 == null && C <= 0.5 * C0) y50 = y; if (ydead == null && C <= 0.8 * C0) ydead = y; if (C <= 0.05 * C0) break; C -= vs; y++; }
    return { rows, y50, ydead, C0, Iv, A, ssy };
  }

  Object.assign(I, {
    title: "Хурдасны зөөгдөл: тунах хурд, Шилдсийн шалгуур, ёроолын зөөгдөл, усан сангийн лайдан",
    goal: "<b>Тунах баганад</b> шавар, тоос, элсний ширхгийн тунах хурдыг хэмжиж Стокс ба Фергюсон–Черчийн томьёо, усны температурын нөлөөтэй харьцуулах; <b>элсэн ёроолтой сувагт</b> шүргэх хүчдэл u*, <b>Шилдсийн параметр θ</b>-г критик утгатай (Шилдсийн муруй) тулгаж, ёроолын хэлбэр (долгион, манхан) үүсэх, <b>Мейер-Петер–Мюллерийн</b> ёроолын зөөгдлийг жингээр хэмжиж шалгах; <b>усан сангийн</b> хурдас баригдах үр ашиг (Брюний муруй) ба ашиглалтын хугацааг тооцох.",
    kit: ["Тунах багана Ø 68 × 600 мм, термометр, секундомер", "Шавар/тоос/элсний дээж (2 мкм – 2 мм), кварц, нүүрс, магнетит", "Хурдасны суваг 2.5 × 0.3 м (1 : 3-аар харуулав), налуу 0.5–8 ‰", "Хурдас баригч сагс, электрон жинлүүр (±0.1 г)", "Усан сангийн загвар, Брюний (Дэнди) муруй"],
    theory: `<p><b>Тунах хурд:</b> Стокс w = (ρ<sub>s</sub> − ρ)gd²/(18μ) (Re<sub>p</sub> &lt; 0.5); Фергюсон–Черч (2004): w = RgD²/(C₁ν + √(0.75C₂RgD³)), R = ρ<sub>s</sub>/ρ − 1, C₁ = 18, C₂ = 1.0. Зуурамтгай чанар (Фогель): μ = 2.414·10⁻⁵·10<sup>247.8/(T − 140)</sup> Па·с.</p>
<p><b>Шилдс:</b> θ = τ₀/((ρ<sub>s</sub> − ρ)gd) = u*²/((s − 1)gd), u* = √(gRS). Критик утга (Соулсби–Уайтхаус, 1997): θ<sub>c</sub> = 0.30/(1 + 1.2D*) + 0.055(1 − e<sup>−0.020D*</sup>), D* = d[(s − 1)g/ν²]<sup>1/3</sup>.</p>
<p><b>Ёроолын зөөгдөл:</b> q* = q<sub>b</sub>/√((s − 1)gd³); Мейер-Петер–Мюллер (1948): q* = 8(θ − 0.047)<sup>1.5</sup>; Вонг–Паркер (2006) засвар: q* = 3.97(θ − 0.0495)<sup>1.5</sup>. Тээвэрлэлтийн шат T = (θ − θ<sub>c</sub>)/θ<sub>c</sub>: D* &lt; 14, T &lt; 3 — долгион (λ ≈ 245d<sup>0.35</sup> мм); 3 &lt; T &lt; 15 — манхан (ван Рейн: λ = 7.3h, Δ = 0.11h(d/h)<sup>0.3</sup>(1 − e<sup>−0.5T</sup>)(25 − T)); T &gt; 15 эсвэл Fr &gt; 0.8 — дээд горимын тэгш ёроол.</p>
<p><b>Усан сан:</b> баригдах үр ашиг (Брюн, Дэнди 1974): TE = 100·0.97<sup>0.19^lg(C/I)</sup>; жил бүр V<sub>s</sub> = SSY·A·TE/γ<sub>d</sub> (γ<sub>d</sub> = 1.25 т/м³), C<sub>t+1</sub> = C<sub>t</sub> − V<sub>s</sub>.</p>`,
    safety: "Шавар, нүүрсний тоосыг амьсгалахаас сэргийлж нүүрний хаалт хэрэглэнэ. Магнетитын нунтгийг соронзон багажаас хол хадгална. Сувгийн насосыг ажиллуулахдаа цахилгаан залгуурыг уснаас хол байлгана. Нойтон элсийг шалан дээр асгахгүй — хальтиргаа.",
    steps: ["Тунах баганад ширхгийг унагаж 400 мм-ийн зайг туулах хугацааг хэмжих", "Хэд хэдэн хэмжээгээр давтаж Стокс ба Фергюсон–Черчийн томьёотой харьцуулах", "Усны температурыг өөрчилж тунах хурдны өөрчлөлтийг тогтоох", "Сувагт урсгал эхлүүлж θ ба θc-г харьцуулан ёроолын хэлбэр үүсэхийг ажиглах", "Хурдас баригчийн жингээр q_b-г хэмжиж МПМ-тэй харьцуулах", "Налуу/гүнийг өөрчилж 3-аас доошгүй цэгээр Шилдсийн диаграм байгуулах", "Усан сангийн лайдан, ашиглалтын хугацааг тооцох"],
    params: [
      { k: "part", n: "Туршилт", opts: [["col", "Тунах багана"], ["bed", "Элсэн ёроолтой суваг"], ["res", "Усан сангийн лайдан"]], v: "col" },
      { k: "d", n: "Багана: ширхгийн хэмжээ d", opts: DS, v: 125 },
      { k: "rs", n: "Багана: ширхгийн нягт", opts: RHO, v: 2650 },
      { k: "T", n: "Багана: усны температур T", u: "°C", min: 0, max: 30, step: 1, v: 20 },
      { k: "d50", n: "Суваг: элсний d₅₀", opts: D50, v: 0.5 },
      { k: "hf", n: "Суваг: урсгалын гүн h", u: "м", min: 0.04, max: 0.2, step: 0.01, v: 0.1 },
      { k: "S", n: "Суваг: налуу S", u: "‰", min: 0.5, max: 8, step: 0.5, v: 1 },
      { k: "C", n: "Усан сан: эзэлхүүн C", u: "сая м³", min: 10, max: 500, step: 10, v: 150 },
      { k: "In", n: "Усан сан: жилийн урсац I", u: "сая м³", min: 50, max: 2000, step: 50, v: 600 },
      { k: "A", n: "Усан сан: сав газрын талбай A", u: "км²", min: 500, max: 20000, step: 500, v: 6500 },
      { k: "ssy", n: "Усан сан: хурдасны модуль SSY", u: "т/км²·жил", min: 20, max: 1000, step: 10, v: 120 },
    ],
    actions: [{ k: "go", n: "Эхлүүлэх", icon: "play", pri: true }, { k: "rec", n: "Бүртгэх / жигнэх", icon: "rec" }, { k: "flat", n: "Ёроолыг тэгшлэх", icon: "reset" }],
    chart: { x: "lg d (мкм)", y: "w, мм/с", series: [{ n: "Стокс" }] },
    cols: COLS.col,
    view: { pos: [0.2, 8.6, 19.6], target: [0, 2.6, 0] },
    reset() {
      st.drop = null; st.run = false; st.tB = 0; st.M = 0; st.M0 = 0; st.t0 = 0; st.amp = 0; st.ph = 0; st.rowsC = []; st.rowsB = []; st.res = []; st.yrs = null; st.R = rng(41);
      hideP(); placeRes(0); shapeBed(); X.act("go", { n: "Эхлүүлэх", icon: "play", on: false }); X.result(""); setPart(X.p.part || "col"); sw.scr.set(["0.00 с"]); sc.scr.set(["0.0 г"]); pile.scale.setScalar(0.01);
    },
    onParam(k) {
      if (k === "part") return setPart(X.p.part, true);
      if (k === "d" || k === "rs" || k === "T") { if (st.drop && !st.drop.done) { st.drop = null; hideP(); X.note("Унаж буй ширхгийн хэмжилт цуцлагдлаа"); } if (st.part !== "col") setPart("col", true); else chartCol(); }
      if (k === "d50" || k === "hf" || k === "S") { st.M0 = st.M; st.t0 = st.tB; if (st.part !== "bed") setPart("bed", true); else { chartBed(); drawOv(); } X.step(3); }
      if (k === "C" || k === "In" || k === "A" || k === "ssy") { st.yrs = null; st.res = []; placeRes(0); if (st.part !== "res") setPart("res", true); else { showRows(); chartRes(); } }
    },
    onAction(k) {
      const p = st.part;
      if (k === "go") {
        if (p === "col") { if (st.drop && !st.drop.done) { X.note("Ширхэг унаж байна — дуусахыг хүлээнэ үү"); return; } dropStart(); }
        else if (p === "bed") { st.run = !st.run; if (st.run) { st.M0 = st.M; st.t0 = st.tB; X.step(3); } X.act("go", { n: st.run ? "Урсгал зогсоох" : "Эхлүүлэх", icon: st.run ? "pause" : "play", on: st.run }); }
        else { if (st.yrs) { X.note("Загварчлал явагдаж байна"); return; } const r = resRun(); st.yrs = { r, i: 0, acc: 0 }; st.res = []; st.resR = null; X.clearRows(); }
        return;
      }
      if (k === "rec") {
        if (p === "col") { if (!st.drop) { X.note("Эхлээд «Эхлүүлэх»-ээр ширхгийг унагаана уу", true); return; } if (!st.drop.done) { st.drop.rec = true; X.note("Ширхэг доод тэмдгийг давмагц бүртгэнэ"); return; } X.note("Энэ унагалтыг бүртгэсэн — дахин унагаана уу"); return; }
        if (p === "bed") return bedRec();
        if (!st.res.length) { X.note("Эхлээд «Эхлүүлэх»-ээр ашиглалтыг загварчилна уу", true); return; }
        const last = st.res[st.res.length - 1]; X.result(`Усан сан C = ${X.p.C} сая м³, I = ${X.p.In} сая м³/жил (C/I = ${nf(X.p.C / X.p.In, 3)}), хурдас ${sp(X.p.ssy * X.p.A)} т/жил. Эхний TE = ${nf(st.res[0].te, 1)} %; ${st.resR?.ydead != null ? `20 % (үхмэл эзэлхүүн) ${st.resR.ydead} жилд, ` : ""}${st.resR?.y50 != null ? `<b>50 % ${st.resR.y50} жилд</b> алдагдана` : "400 жилд 50 %-д хүрэхгүй"}. ${last.y} жилийн дараа үлдсэн ${nf(last.cp, 1)} %, TE = ${nf(last.te, 1)} %.`); X.step(6); return;
      }
      if (k === "flat") { if (p !== "bed") setPart("bed", true); st.amp = 0; st.ph = 0; shapeBed(); X.note("Ёроолыг тэгшиллээ"); }
    },
    tick(dt) {
      st.t += dt;
      // багана
      const D = st.drop; if (D && !D.done) { D.t += dt * D.acc; const k = Math.min(1, D.t / D.tf);
        for (let i = 0; i < NPc; i++) { const y = Math.max(CB + 0.04, PCy[i] - (D.t * D.w * 10 * PCk[i])); m4.makeTranslation(PCx[i], y, PCz[i]); pim.setMatrixAt(i, m4); }
        pim.instanceMatrix.needsUpdate = true; if (st.g(dt)) sw.scr.set([fmtT(Math.min(D.t, D.tf))]);
        if (k >= 1) { D.done = true; sw.scr.set([fmtT(D.tf)]); dropRec(); } }
      // суваг
      const b = bedState(), mov = st.run && b.th > b.tc;
      fwat.visible = st.run || st.amp > 0; fwat.scale.y = Math.max(0.01, b.h * 10 / 3 + SB * 0.0); fwat.position.y = SB; lbBed.show(st.part === "bed");
      if (st.run) { const sim = dt * 60; st.tB += sim / 60; st.reg3 = b.reg.startsWith("долгион");
        if (mov && b.lam > 0) { st.lam = b.lam; const tau = Math.max(20, (1 - POR) * Math.max(b.dl, 0.002) * b.lam / Math.max(1e-9, 4 * b.qb)); st.amp += (b.dl - st.amp) * (1 - Math.exp(-sim / tau)); st.ph += 2 * b.qb / ((1 - POR) * Math.max(0.004, st.amp)) * sim * 10 / 3; }
        else if (mov) st.amp *= Math.exp(-sim / 120);
        st.M += b.qb * RS * BF * sim * 1000 * (1 + 0.25 * Math.sin(st.t * 3.1));
        if (st.gB(dt)) { shapeBed(); sc.scr.set([st.M < 10000 ? `${nf(st.M, 1)} г` : `${nf(st.M / 1000, 2)} кг`]); pile.scale.setScalar(clamp(Math.cbrt(st.M / 400), 0.01, 1)); setL(lbBed, `θ = ${nf(b.th, 3)} / θc = ${nf(b.tc, 3)} · ${b.reg.split(" (")[0]}`); } }
      else if (st.gB(dt)) setL(lbBed, `θ = ${nf(b.th, 3)} / θc = ${nf(b.tc, 3)}`);
      bim.visible = mov; if (mov) { const nAct = Math.round(NPb * clamp(b.Tst / 4, 0.08, 1)), sp0 = clamp(b.us * 60, 0.2, 2.5);
        for (let i = 0; i < NPb; i++) { if (i >= nAct) { m4.makeScale(0, 0, 0); bim.setMatrixAt(i, m4); continue; }
          PBp[i] += dt * (1.5 + i % 3); PBx[i] += sp0 * dt * (0.6 + (i % 5) * 0.12); if (PBx[i] > FL - 0.05) { PBx[i] = 0.05; PBz[i] = (PR() - 0.5) * (FW - 0.15); }
          const hop = Math.abs(Math.sin(PBp[i] * 2.4)) * 0.05 * clamp(b.Tst, 0.3, 2); m4.makeTranslation(PBx[i], SB + bedH(PBx[i], PBz[i]) + 0.02 + hop, PBz[i]); bim.setMatrixAt(i, m4); }
        bim.instanceMatrix.needsUpdate = true; }
      // усан сан
      if (st.yrs) { const Y = st.yrs; Y.acc += dt * 12; while (Y.acc >= 1 && Y.i < Y.r.rows.length) { Y.acc -= 1; const r = Y.r.rows[Y.i++]; r.row = r.y % 10 === 0;
          if (r.row) r.cells = [String(r.y), nf(r.C, 1), nf(r.C / Y.r.Iv, 3), nf(r.te, 1), nf(r.vs, 3), nf(100 - r.cp, 1)]; st.res.push(r); if (r.row && st.part === "res") X.row(r.cells); }
        placeRes(1 - (st.res.length ? st.res[st.res.length - 1].cp : 100) / 100); if (st.gR(dt) && st.part === "res") chartRes();
        if (Y.i >= Y.r.rows.length) { st.yrs = { r: Y.r, i: Y.i, acc: 0, done: true }; st.yrs = null; st.resR = Y.r; if (st.part === "res") chartRes(); X.step(6); I.onAction("rec"); } }
    },
    read() {
      const p = st.part, t = +X.p.T;
      if (p === "col") { const d = +X.p.d * 1e-6, rs = +X.p.rs, wf = wFC(d, t, rs);
        return [["Ширхэг d / ρs", `${X.p.d} мкм / ${rs} кг/м³`], ["Усны ν (T = " + t + " °C)", nf(nu(t) * 1e6, 3), "мм²/с"], ["w Стокс / Ф–Ч", `${(wStokes(d, t, rs) * 1000).toPrecision(3)} / ${(wFC(d, t, rs) * 1000).toPrecision(3)}`, "мм/с"],
          ["Re_p", (wf * d / nu(t)).toPrecision(3)], ["400 мм туулах хугацаа", fmtT(HC / wf)], ["Секундомер (хурдасгал)", st.drop ? `${fmtT(Math.min(st.drop.t, st.drop.tf))} (×${sp(st.drop.acc)})` : "—"]]; }
      if (p === "bed") { const b = bedState();
        return [["u* = √(gRS) / τ₀", `${nf(b.us, 4)} м/с / ${nf(b.tau, 3)} Па`], ["Шилдс θ / θc", `${nf(b.th, 4)} / ${nf(b.tc, 4)}`], ["D* / T (шат)", `${nf(b.ds, 2)} / ${nf(b.Tst, 2)}`],
          ["Ёроолын хэлбэр", b.reg], ["λ / Δ (тэнцвэрийн)", b.lam ? `${nf(b.lam * 1000, 0)} / ${nf(b.dl * 1000, 1)} мм` : "—"], ["Дундаж хурд U / Fr", `${nf(b.U, 3)} м/с / ${nf(b.Fr, 2)}`],
          ["q_b МПМ / Вонг–Паркер", `${nf(b.qbM * RS * 1000, 3)} / ${nf(b.qbW * RS * 1000, 3)}`, "г/(м·с)"], ["Хурдас баригч / хугацаа", `${nf(st.M, 1)} г / ${nf(st.tB, 1)} мин`]]; }
      const C = +X.p.C, Iv = +X.p.In, last = st.res[st.res.length - 1];
      return [["C/I", nf(C / Iv, 3)], ["TE (Брюн, эхэн)", nf(brune(C / Iv), 1), "%"], ["Жилийн хурдас", sp(+X.p.ssy * +X.p.A), "т/жил"], ["Тунасан эзэлхүүн (эхэн)", nf(+X.p.ssy * +X.p.A * brune(C / Iv) / 100 / 1.25 / 1e6, 3), "сая м³/жил"],
        ["Загварчилсан он", last ? String(last.y) : "—"], ["Үлдсэн эзэлхүүн", last ? nf(last.cp, 1) : "100", "%"]];
    },
    busy: () => (!!st.drop && !st.drop.done) || !!st.yrs,
    snap: () => ({ c: st.rowsC, b: st.rowsB, M: +st.M.toFixed(2), tB: +st.tB.toFixed(2), amp: +st.amp.toFixed(5) }),
    load(s) { if (!s) return; st.rowsC = Array.isArray(s.c) ? s.c : []; st.rowsB = Array.isArray(s.b) ? s.b : []; st.M = +s.M || 0; st.M0 = st.M; st.tB = +s.tB || 0; st.t0 = st.tB; st.amp = +s.amp || 0; st.lam = bedState().lam; shapeBed(); setPart(st.part); },
  });
  return I;
};

SG.sim("hyd", (X, mode, sub) => (MODES[mode] || MODES.static)(X, sub));
})();
