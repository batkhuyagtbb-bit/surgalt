/* surgalt.mn — лабораторийн хөдөлгүүр «cev»: байгаль орчны химийн лаборатори (салбар chenv) — ус, хөрсний шинжилгээний бүрэн журам, агаарын найрлага.
   probe.water / probe.soil / probe.air (олон мэдрэгчийн самбар)-аас ялгаатай нь горим бүр нэг үзүүлэлтийн стандарт аргыг алхам алхмаар гүйцэтгэнэ.
   ph   — pH-метрийг 7.00/4.01/10.01 буфероор калибровклож бороо, гол, нуур, уурхай, цоргоны усыг хэмжинэ; CO₂ ба SO₂-ийн Генри + Ka тэнцвэрээр
          хүчиллэг бороо; 0.02 н H₂SO₄-аар pH 8.3 ба 4.5 хүртэл титрлэж шүлтлэг чанар (мг/л CaCO₃), буфер багтаамж β; загас амьдрах pH-ийн бүс.
   turb — формазины стандартаар нефелометрийг калибровклох (90° сарнилт), дээжийн NTU; Секкийн диск (алга болох/дахин харагдах гүний дундаж);
          жар тест: квасцын тун × хурдан/удаан хутгалт × тунгаалт → үлдэгдэл булингар, оновчтой тун; коагуляцгүй тунгаалттай харьцуулалт.
   ec   — EC-метрээр цэвэршүүлсэн, цорго, гол, эрдэст ус, давстай нуурыг хэмжих; термостатаар температурын цуваа → α (%/°C), 25 °C-т нөхөлт;
          0.01 М уусмалын (HCl, NaOH, KCl, NaCl, CaCl₂, MgSO₄, CH₃COOH, сахар) моляр дамжуулалт Λ — ионы төрөл, хөдөлгөөнт чанар (ионы цонх).
   tds  — шүүх → 180 °C-т хатаасан аяга (m₀) → ууршуулах → хатаах, эксикаторт хөргөх, жинлэх (тогтмол жин) → TDS; EC-ээс k = TDS/EC;
          катион–анионы мг-экв баланс (Коллинзын багана), бикарбонатын 0.4917 засвар; цэнгэг / шорвог / давслаг ангилал.
   soil — 10 г хөрс + 25 мл H₂O эсвэл 1 М KCl (1:2.5), сэгсрэх, тунгаах, pH; ΔpH = pH(H₂O) − pH(KCl) → далд хүчиллэг; KCl хандыг NaOH-оор
          титрлэж солилцох хүчиллэг, шохойжуулах хэрэгцээ (т CaCO₃/га); ургамлын тохирох pH-ийн самбар.
   smin — нийтлэг хандлагчаар хөрсний ханд → N (Грисс), P (молибдений хөх), K (тетрафенилборатын булингар), Ca (мурексид), Mg (титан шар);
          сорьцны өнгийг өнгөний карттай хэрэглэгч өөрөө тулгана; хангамжийн ангилал ба ургамлын бордооны хэрэгцээ (кг/га).
   air  — чийгтэй ган хөвөн зэвэрч битүү хоолойн O₂-ийг шингээх → усны түвшин, % O₂ ↔ хугацаа; хуурай агаарын найрлага + усны уур (Магнус),
          Дальтоны хэсэгчилсэн даралт; ISA барометрийн томьёогоор өндөр дэх P, pO₂, амьсгалын PiO₂; молекулын хайрцаг (InstancedMesh).
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Лавлах хүснэгтийн бус тоо (дээжийн найрлага, кит, норм, багажийн тогтмол) — «сургалтын утга».
   Кадр бүрд геометр, материал, канвас үүсгэхгүй; давтагдах биет — InstancedMesh; санамсаргүй — зөвхөн seed-тэй mulberry32 (snap-д хадгална). */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const num = (v, a, b, d) => { v = +v; return Number.isFinite(v) ? clamp(v, a, b) : d; };
const int = (v, a, b, d) => Math.round(num(v, a, b, d));
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const arr = (v, n) => (Array.isArray(v) ? v.slice(0, n) : []);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const nf = (v, d = 2) => (Number.isFinite(v) ? (v < 0 ? "−" : "") + Math.abs(v).toFixed(d) : "—");
const nfa = (v) => (Number.isFinite(v) ? nf(v, Math.abs(v) >= 100 ? 0 : Math.abs(v) >= 10 ? 1 : 2) : "—");
const grp = (v) => (Number.isFinite(v) ? (v < 0 ? "−" : "") + String(Math.round(Math.abs(v))).replace(/\B(?=(\d{3})+(?!\d))/g, " ") : "—");
const r3 = (v) => Math.round(v * 1000) / 1000;
const smooth = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const h2r = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const mix = (a, b, t) => { const A = h2r(a), B = h2r(b), k = clamp(t, 0, 1); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, "0")).join(""); };
const ramp = (cs, t) => { const k = clamp(t, 0, 1) * (cs.length - 1), i = Math.min(cs.length - 2, Math.floor(k)); return mix(cs[i], cs[i + 1], k - i); };
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  return f;
}
const newSeed = () => ((Date.now() * 2654435761) >>> 0) || 1;
const gs = (seed, k) => rng((seed ^ Math.imul(k + 7, 0x9E3779B1)) >>> 0).g(); // k-р хэмжилтийн Гауссын шуугиан (детерминист)
const ur = (seed, k) => rng((seed ^ Math.imul(k + 7, 0x85EBCA77)) >>> 0)();  // k-р жигд санамсаргүй тоо [0, 1)
const isLow = () => (typeof innerWidth === "number" && innerWidth < 760) || (navigator.deviceMemory || 8) < 4;
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; c.fillStyle = o.c || "#0f172a"; c.fillText(String(s), x, y); }
function rr(c, x, y, w, h, r) {
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r); c.closePath();
}

/* ---------- 3D туслах ---------- */
const _m4 = T ? new T.Matrix4() : null, _q = T ? new T.Quaternion() : null, _s = T ? new T.Vector3() : null, _p = T ? new T.Vector3() : null;
const _a = T ? new T.Vector3() : null, _b = T ? new T.Vector3() : null, _d = T ? new T.Vector3() : null, UPV = T ? new T.Vector3(0, 1, 0) : null;
// own — энэ туршилтын (хуваалцаагүй) материал: өнгө, тунгалаг байдлыг ажиллах явцад өөрчилж болно
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.55, metalness: o.m ?? 0, flatShading: !!o.flat });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; return m;
};
const glow = (X, hex, op = 0.6) => new T.MeshBasicMaterial({ color: X.col(hex), transparent: true, opacity: op, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false });
function imesh(X, geo, mt, n, parent, hex) {
  const m = new T.InstancedMesh(geo, mt, Math.max(1, n)); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; (parent || X.g).add(m);
  const c = hex ? X.col(hex) : null; for (let i = 0; i < m.count; i++) { hide(m, i); if (c) m.setColorAt(i, c); } return m;
}
function put(im, i, x, y, z, sx = 1, sy = sx, sz = sx) { _m4.makeScale(sx, sy, sz); _m4.setPosition(x, y, z); im.setMatrixAt(i, _m4); }
function hide(im, i) { _m4.makeScale(0, 0, 0); im.setMatrixAt(i, _m4); }
const U = (im) => { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; };
// mover(obj) — байрлалыг цэгүүдээр зөөлөн шилжүүлнэ: path([[x,y,z,сек],…], дууссаны дараа) · set([x,y,z]) · upd(dt) · busy
function mover(o) {
  const q = []; let a = null, b = null, t = 0, d = 1, cb = null;
  const next = () => {
    const s = q.shift(); if (!s) { a = b = null; const f = cb; cb = null; if (f) f(); return; } a = o.position.clone();
    b = new T.Vector3(s[0], s[1], s[2]); t = 0; d = Math.max(0.05, s[3] || 0.5);
  };
  return { path(pts, f) { q.length = 0; q.push(...pts); cb = f || null; next(); }, set(p) { q.length = 0; a = b = null; cb = null; o.position.set(p[0], p[1], p[2]); },
    upd(dt) { if (!b) return; t = Math.min(1, t + dt / d); o.position.lerpVectors(a, b, smooth(t)); if (t >= 1) next(); }, get busy() { return !!b; } };
}
// cable(X, өнгө) → {set(a, b, sag)} — уян кабель: InstancedMesh цилиндр хэсгүүд, зөвхөн үзүүр өөрчлөгдөхөд шинэчилнэ
function cable(X, hex = "#111827", n = 14, r = 0.022) {
  const geo = new T.CylinderGeometry(r, r, 1, 6); geo.translate(0, 0.5, 0);
  const im = imesh(X, geo, own(X, hex, { r: 0.5 }), n), last = [NaN, NaN, NaN, NaN, NaN, NaN];
  const pt = (A, B, sag, u, out) => out.set(lerp(A[0], B[0], u), lerp(A[1], B[1], u) - sag * 4 * u * (1 - u), lerp(A[2], B[2], u));
  return { mesh: im, set(A, B, sag = 0.6) {
    if (A[0] === last[0] && A[1] === last[1] && A[2] === last[2] && B[0] === last[3] && B[1] === last[4] && B[2] === last[5]) return;
    last[0] = A[0]; last[1] = A[1]; last[2] = A[2]; last[3] = B[0]; last[4] = B[1]; last[5] = B[2];
    for (let i = 0; i < n; i++) {
      pt(A, B, sag, i / n, _a); pt(A, B, sag, (i + 1) / n, _b); _d.subVectors(_b, _a); const len = _d.length() || 1e-4; _d.multiplyScalar(1 / len);
      _q.setFromUnitVectors(UPV, _d); _s.set(1, len, 1); _m4.compose(_a, _q, _s); im.setMatrixAt(i, _m4);
    }
    im.instanceMatrix.needsUpdate = true; } };
}
// electrode(X, "ph" | "ec" | "t") — шилэн pH, дамжуулалтын (2 цагираг) электрод эсвэл термометр; үзүүр y = 0, урт ≈ 1.75
function electrode(X, kind = "ph") {
  const g = new T.Group(), ec = kind === "ec";
  const body = X.cyl(0.06, 0.06, 1.45, ec ? "#1f2937" : "#dbeafe", ec ? { r: 0.45 } : { op: 0.5, r: 0.08 }); body.position.y = 0.12; g.add(body);
  if (ec) [0.22, 0.44].forEach((y) => { const ring = X.cyl(0.064, 0.064, 0.05, "#d1d5db", { m: 0.9, r: 0.2 }); ring.position.y = y; g.add(ring); });
  else { const bulb = X.sphere(0.075, "#e0f2fe", { op: 0.55 }); bulb.position.y = 0.1; g.add(bulb); const w = X.cyl(0.012, 0.012, 1.25, "#94a3b8", { m: 0.8 }); w.position.y = 0.15; g.add(w); }
  const cap = X.cyl(0.075, 0.075, 0.34, "#111827", { r: 0.5 }); cap.position.y = 1.55; g.add(cap);
  return g;
}
// pool(X, n, өнгө) — дуслын нөөц (InstancedMesh): drop(x, y, z, toY) · upd(dt)
function dropPool(X, n = 10, hex = "#bfdbfe", parent) {
  const im = imesh(X, new T.SphereGeometry(1, 8, 6), own(X, hex, { op: 0.85, r: 0.1 }), n, parent), D = Array.from({ length: n }, () => ({ on: false, x: 0, y: 0, z: 0, to: 0, v: 0 }));
  return { im, drop(x, y, z, to) { const d = D.find((q) => !q.on) || D[0]; Object.assign(d, { on: true, x, y, z, to, v: 0 }); },
    upd(dt) {
      let ch = false;
      D.forEach((d, i) => { if (!d.on) return; ch = true; d.v += 25 * dt; d.y -= d.v * dt; if (d.y <= d.to) { d.on = false; hide(im, i); } else put(im, i, d.x, d.y, d.z, 0.04, 0.055, 0.04); });
      if (ch) U(im);
    },
    clear() { D.forEach((d, i) => { d.on = false; hide(im, i); }); U(im); } };
}
// stand2(X, w, h, y0) → {g, scr} — хоёр хөлтэй дэлгэц/самбар (X.screen)
function board(X, w, h, y0, o = {}) {
  const g = new T.Group(), scr = X.screen(w, h, { px: o.px || 1024, bg: o.bg || "#ffffff" });
  const back = X.rbox(w + 0.16, h + 0.16, 0.08, 0.03, o.frame || "#334155", { r: 0.5 }); back.position.set(0, y0 - 0.08, -0.05); g.add(back);
  scr.mesh.position.set(0, y0 + h / 2, 0); g.add(scr.mesh);
  [-1, 1].forEach((sgn) => { const leg = X.cyl(0.05, 0.06, y0, "#475569", { m: 0.5 }); leg.position.set(sgn * w * 0.4, 0, -0.06); g.add(leg); });
  return { g, scr };
}
function washBottle(X, x, z) {
  const g = new T.Group(); g.add(X.cyl(0.24, 0.26, 0.78, "#f8fafc", { op: 0.88, r: 0.3 }));
  const cap = X.cyl(0.1, 0.15, 0.16, "#2563eb"); cap.position.y = 0.78; g.add(cap);
  g.add(X.tube([[0, 0.92, 0], [0.06, 1.12, 0.04], [0.3, 1.16, 0.16]], 0.018, "#e2e8f0"));
  X.add(g, x, 0, z); X.tag(g, "Нэрмэл усны угаагч сав — электрод, сав зайлах"); return g;
}
// txtOn(X, parent, "бичиг", [x,y,z], w) — сав, лонхны урд талын жижиг шошго
function txtOn(X, parent, s, p, w = 0.5, o = {}) {
  const t = X.text(s, { w, size: o.size || 44, color: o.color || "#0f172a", bg: o.bg || "#ffffff" }); t.position.set(p[0], p[1], p[2]);
  (parent || X.g).add(t); return t;
}
// verdict(гарчиг, [[ok, оноо, "текст"], …], сүүл) → {sc, html} — дүгнэлтийн оноо /100, шалгуур бүр ✓/✗
function verdict(title, crit, tail = "") {
  let sc = 0; const li = crit.map(([ok, pts, t]) => { if (ok) sc += pts; return `${ok ? "✓" : "✗"} ${t} <i>(${ok ? pts : 0}/${pts})</i>`; });
  return { sc, html: `<b>${title} — ${sc}/100</b><br>${li.join("<br>")}${tail ? `<br>${tail}` : ""}` };
}

const M = {};

/* ======================= ph — усны pH: калибровк, дээжүүд, хүчиллэг бороо, шүлтлэг чанар, буфер багтаамж, загасны бүс ======================= */
// 25 °C-ийн тогтмолууд. Генри + диссоциац (Seinfeld, Pandis): CO₂ — KH 3.4·10⁻² М/атм, Ka₁ 4.3·10⁻⁷, Ka₂ 4.68·10⁻¹¹; SO₂ — KH 1.23, Ka₁ 1.3·10⁻², Ka₂ 6.6·10⁻⁸.
// Карбонатын систем (усны дээж): pKa₁ 6.35, pKa₂ 10.33.
const KW = 1e-14, CO2K = [3.4e-2, 4.3e-7, 4.68e-11], SO2K = [1.23, 1.3e-2, 6.6e-8], KA1 = 4.47e-7, KA2 = 4.69e-11;
function rainPH(ppm, ppb) {
  const c = CO2K[0] * ppm * 1e-6, s = SO2K[0] * ppb * 1e-9; let lo = 2, hi = 8;
  for (let i = 0; i < 60; i++) {
    const m = (lo + hi) / 2, H = 10 ** -m, neg = KW / H + c * CO2K[1] / H * (1 + 2 * CO2K[2] / H) + s * SO2K[1] / H * (1 + 2 * SO2K[2] / H);
    if (H > neg) lo = m; else hi = m;
  }
  return (lo + hi) / 2;
}
const alkOf = (CT, H) => CT * (KA1 * H + 2 * KA1 * KA2) / (H * H + KA1 * H + KA1 * KA2) + KW / H - H;
function phOf(alk, CT) {
  let lo = 0, hi = 14;
  for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (alkOf(CT, 10 ** -m) > alk) hi = m; else lo = m; } return (lo + hi) / 2;
}
// загас амьдрах pH-ийн бүс (ерөнхий): [доод, дээд, тайлбар, өнгө]
const FISH = [[0, 4, "бүх загас үхнэ", "#991b1b"], [4, 5, "ихэнх загас үхнэ", "#dc2626"], [5, 6.5, "стресс, үржил буурна", "#f59e0b"], [6.5, 9, "хэвийн", "#16a34a"],
  [9, 10, "стресс", "#f59e0b"], [10, 11, "ихэнх загас тэсэхгүй", "#dc2626"], [11, 14.01, "бүх загас үхнэ", "#991b1b"]];
const fishZ = (p) => (Number.isFinite(p) ? FISH.find((z) => p >= z[0] && p < z[1]) || FISH[6] : null);
const UNIV = ["#d7191c", "#e8412a", "#f26b2e", "#f7942e", "#fbb829", "#f8dc2a", "#d4e22e", "#7fc843", "#38a95a", "#1f9b8f", "#2a7fbf", "#2b5aa8", "#3c3c99", "#56338c", "#6b2a80"];

M.ph = (X) => {
  const P = X.p;
  // [түлхүүр, нэр, богино, өнгө, тунгалаг бус, pH₀, шүлтлэг чанар мг/л CaCO₃ (null — хүчиллэг ус)] — сургалтын утга
  const S = [["rain", "Борооны ус", "Бороо", "#eef5ff", 0.14, 0, 0], ["river", "Голын ус", "Гол", "#cfe3d4", 0.28, 7.62, 96], ["lake", "Тал хээрийн нуур", "Нуур", "#bfe3e3", 0.3, 8.74, 385],
    ["mine", "Уурхайн ус (хүчиллэг шүүрэл)", "Уурхай", "#d6b25e", 0.5, 3.08, null], ["tap", "Цоргоны ус", "Цорго", "#e6f4fb", 0.14, 7.85, 128], ["unk", "Үл мэдэгдэх дээж X", "X", "#dfe9e2", 0.22, 0, 0]];
  const NS = S.length, V0 = 100, NA = 0.02, BUF = [["b7", 7.0, "#facc15"], ["b4", 4.01, "#f87171"], ["b10", 10.01, "#60a5fa"]];
  let seed = newSeed(), st = null;
  const fresh = () => ({ cal: 0, n: 0, meas: S.map(() => -1), tit: S.map(() => ({ v: 0, pts: [] })), rain: [0, 0, -1], rp: [] });
  const err0 = () => ({ off: (ur(seed, 1) < 0.5 ? -1 : 1) * (0.18 + 0.17 * ur(seed, 2)), slope: 0.9 + 0.04 * ur(seed, 3) });
  const cal1 = () => ({ off: 0.012 * gs(seed, 4), slope: 0.994 + 0.01 * ur(seed, 5) });
  const eM = () => (st.cal ? cal1() : err0()), meterOf = (p) => { const e = eM(); return 7 + (p - 7) * e.slope + e.off; };
  const cur = () => Math.max(0, S.findIndex((s) => s[0] === P.samp));
  function chem(i) {
    if (i === 0) {
      const p = st.rain[2]; if (p < 0) return null; const H = 10 ** -p, CT = CO2K[0] * st.rain[0] * 1e-6 * (1 + KA1 / H + KA1 * KA2 / H / H);
      return { pH: p, CT, alk: alkOf(CT, H) };
    }
    let pH = S[i][5], am = S[i][6];
    if (i === NS - 1) { pH = 5.9 + 3.0 * ur(seed, 6); am = 15 + 240 * ur(seed, 7); }
    const H = 10 ** -pH;
    if (am == null) { const CT = 3e-4; return { pH, CT, alk: alkOf(CT, H) }; }
    const alk = am / 50000, a = (KA1 * H + 2 * KA1 * KA2) / (H * H + KA1 * H + KA1 * KA2);
    return { pH, CT: Math.max(1e-6, (alk - KW / H + H) / a), alk };
  }
  const phAt = (i, v) => { const c = chem(i); if (!c) return NaN; return phOf((c.alk * V0 - NA * v) / (V0 + v), c.CT * V0 / (V0 + v)); };
  const cross = (pts, y) => {
    for (let k = 1; k < pts.length; k++) { const [v0, p0] = pts[k - 1], [v1, p1] = pts[k]; if (p0 >= y && p1 < y) return v0 + (v1 - v0) * (p0 - y) / (p0 - p1 || 1); } return NaN;
  };
  function alkRes(i) { // хэмжсэн муруйгаас: V(8.3), V(4.5), T-шүлтлэг, P-шүлтлэг, β
    const t = st.tit[i], pts = t.pts; if (!pts.length) return null;
    const p0 = pts[0][1], v45 = p0 <= 4.5 ? 0 : cross(pts, 4.5), v83 = p0 <= 8.3 ? 0 : cross(pts, 8.3);
    const q = pts.find((x) => x[0] >= 0.8), beta = q && p0 - q[1] > 0.005 ? NA * q[0] / (V0 + q[0]) * 1000 / (p0 - q[1]) : NaN;
    return { v45, v83, T: v45 * NA * 50000 / V0, Pk: v83 * NA * 50000 / V0, beta, p0 };
  }
  const trueAlk = (i) => { const c = chem(i); return c ? Math.max(0, c.alk * 50000) : NaN; };
  const trueBeta = (i) => { const c = chem(i); if (!c) return NaN; const p1 = phAt(i, 1); return NA / (V0 + 1) * 1000 / Math.max(1e-6, c.pH - p1); };

  /* ---- 3D ---- */
  const RCX = -4.9, RCZ = -0.9;
  const chamber = X.add(X.box(1.6, 2.9, 1.4, X.glass()), RCX, 0, RCZ); chamber.renderOrder = 2;
  X.tag(chamber, "Борооны камер — агаар (CO₂, SO₂) ба үүл");
  X.add(X.rbox(1.8, 0.12, 1.6, 0.04, "#334155", { r: 0.5 }), RCX, 0, RCZ);
  const gasM = own(X, "#facc15", { op: 0.0 }), gas = X.add(X.box(1.5, 2.7, 1.3, gasM), RCX, 0.12, RCZ); gas.renderOrder = 1;
  const cloudM = own(X, "#f8fafc", { r: 0.95 }), cloud = new T.Group(); X.add(cloud, RCX, 2.35, RCZ);
  [[0, 0, 0, 0.36], [-0.38, -0.06, 0.05, 0.27], [0.4, -0.05, -0.04, 0.29], [0.15, 0.13, 0.1, 0.25], [-0.15, 0.1, -0.12, 0.24]].forEach(([x, y, z, r]) => {
    const s = new T.Mesh(new T.SphereGeometry(r, 16, 12), cloudM); s.position.set(x, y, z); cloud.add(s);
  });
  const funnel = X.add(X.lathe([[0.04, 0], [0.04, 0.25], [0.42, 0.62], [0.44, 0.64]], X.glass(), { seg: 28 }), RCX, 0.82, RCZ);
  funnel.renderOrder = 2;
  const rbot = X.vessel("flask", { r: 0.34, h: 0.84, color: "#eef5ff", op: 0.25, level: 0 }); X.add(rbot.g, RCX, 0.12, RCZ);
  X.tag(rbot.g, "Борооны дээж цуглуулагч");
  const NR = isLow() ? 24 : 44, rainIM = imesh(X, new T.SphereGeometry(1, 6, 4), own(X, "#93c5fd", { op: 0.75, r: 0.1 }), NR);
  const RD = Array.from({ length: NR }, (_, i) => ({ x: (ur(7, i) - 0.5) * 1.1, z: (ur(9, i) - 0.5) * 0.9, y: 2.2 - ur(11, i) * 1.3 }));
  const mt = X.device({ w: 2.2, h: 1.3, d: 1.4, color: "#eef2f7", label: "pH-метр", screen: { w: 1.7, h: 0.62, y: 0.88, px: 320 }, knobs: [[-0.6, 0.3], [0.6, 0.3]] });
  X.add(mt.g, -2.6, 0, -1.9, 0.12); X.tag(mt.g, "pH-метр (мВ → pH, налуу ба офсет)");
  const BXP = { b7: -2.8, b4: -3.4, b10: -2.2 };
  BUF.forEach(([k, p, c]) => { const v = X.vessel("beaker", { r: 0.24, h: 0.7, color: c, op: 0.55, level: 0.62 }); X.add(v.g, BXP[k], 0, 0.6); txtOn(X, X.g, p.toFixed(2), [BXP[k], 0.3, 0.86], 0.44);
    X.tag(v.g, `Буфер уусмал pH ${p.toFixed(2)} (25 °C)`); });
  const wash = X.vessel("beaker", { r: 0.32, h: 0.85, color: "#e0f2fe", op: 0.15, level: 0.6 }); X.add(wash.g, -1.5, 0, 0.6);
  X.tag(wash.g, "Нэрмэл ус — электрод зайлах");
  txtOn(X, X.g, "H₂O", [-1.5, 0.3, 0.94], 0.42); washBottle(X, -3.6, 1.7);
  const SX = (i) => -0.65 + 0.72 * i, SZ = 0.75;
  const smp = S.map((s, i) => { const v = X.vessel("beaker", { r: 0.3, h: 0.85, color: s[3], op: s[4], level: i === 0 ? 0 : 0.62 }); X.add(v.g, SX(i), 0, SZ);
    txtOn(X, X.g, s[2], [SX(i), 0.3, SZ + 0.32], 0.6, { size: 40 });
    X.tag(v.g, `${s[1]} — дарж сонгох`, () => { X.setParam("samp", s[0]); onP("samp"); }); return v; });
  const selM = own(X, "#22c55e", { e: "#22c55e", ei: 0.6, op: 0.6 }), sel = X.add(new T.Mesh(new T.RingGeometry(0.33, 0.4, 32), selM), 0, 0.01, SZ);
  sel.rotation.x = -Math.PI / 2;
  const el = electrode(X, "ph"); X.g.add(el); X.tag(el, "Хосолмол шилэн pH электрод"); const mv = mover(el), cab = cable(X);
  const TX = 4.55, TZ = 0.35, stir = X.hotplate({ color: "#f8fafc" }); X.add(stir.g, TX, 0, TZ); stir.g.scale.setScalar(0.8); stir.topY *= 0.8;
  X.tag(stir.g, "Соронзон хутгагч");
  const tb = X.vessel("beaker", { r: 0.5, h: 1.1, color: "#3f9fa3", op: 0.5, level: 0.42 }); X.add(tb.g, TX, stir.topY, TZ);
  X.tag(tb.g, "Титрлэх сав: 100 мл дээж + холимог индикатор");
  X.add(X.cyl(0.06, 0.06, 5.0, "#c7ccd4", { m: 0.85, r: 0.25 }), TX, 0, TZ - 1.6); X.add(X.rbox(1.2, 0.1, 0.8, 0.03, "#2b3340"), TX, 0, TZ - 1.6);
  const arm = X.add(X.cyl(0.035, 0.035, 1.6, "#c7ccd4", { m: 0.85 }), TX, 4.5, TZ - 1.6); arm.rotation.x = Math.PI / 2;
  const bur = X.vessel("burette", { r: 0.08, h: 2.8, color: "#fef3c7", op: 0.45, level: 1, marks: 50, every: 10, markLabels: (i) => 50 - i });
  X.add(bur.g, TX, 1.95, TZ);
  X.tag(bur.g, "Бюретка 50 мл — 0.02 н H₂SO₄"); const drops = dropPool(X, 8, "#fef3c7");
  const sbar = X.add(X.cyl(0.04, 0.04, 0.34, "#ffffff", { r: 0.3 }), TX, stir.topY + 0.07, TZ); sbar.rotation.z = Math.PI / 2;
  const tel = electrode(X, "ph"); X.add(tel, TX + 0.24, stir.topY + 0.1, TZ + 0.12); tel.rotation.z = -0.12;
  const td = X.device({ w: 1.4, h: 0.85, d: 1.0, color: "#f1f5f9", label: "Титратор", screen: { w: 1.1, h: 0.42, y: 0.6, px: 260 }, knobs: [] });
  X.add(td.g, 3.0, 0, -1.75, 0.25);
  X.wire([TX + 0.45, stir.topY + 1.8, TZ + 0.12], [3.4, 0.7, -1.3], "#111827", { sag: 0.9 });
  const bd = board(X, 4.8, 1.3, 1.75); X.add(bd.g, 0.4, 0, -2.85); X.tag(bd.scr.mesh, "pH шкал: загас амьдрах бүс, ундны усны норм, хэмжсэн дээж");
  X.label("Хүчиллэг бороо (CO₂, SO₂)", [RCX, 3.25, RCZ]); X.label("Буфер 4 · 7 · 10", [-2.8, 1.05, 0.6]);
  X.label("Шүлтлэг чанар: 0.02 н H₂SO₄", [TX, 5.0, TZ]);
  const ST = { wash: [-1.5, 0.12, 0.6], b7: [-2.8, 0.12, 0.6], b4: [-3.4, 0.12, 0.6], b10: [-2.2, 0.12, 0.6] }, UP = 1.75;
  const pos = (k) => (typeof k === "number" ? [SX(k), 0.12, SZ] : ST[k]);
  function go(k) { const t = pos(k), p = el.position; mv.path([[p.x, UP, p.z, 0.3], [t[0], UP, t[2], 0.55], [t[0], t[1], t[2], 0.3]]); }

  /* ---- үйл явдал ---- */
  let script = [], sT = 0, shown = NaN, sa = { a: 7, b: 7, t: 1 }, dripping = false, dripAcc = 0, rainT = 0, dirtyB = true;
  const g10 = gate(10), g4 = gate(4);
  const run = (steps) => { script = steps.slice(); sT = 0; nextS(); };
  function nextS() { const s = script.shift(); if (!s) return; s[0](); sT = s[1]; }
  const show = (v) => { sa = { a: Number.isFinite(shown) ? shown : 7, b: v, t: 0 }; };
  function drawMeter() { mt.scr.set([`pH ${Number.isFinite(shown) ? shown.toFixed(2) : "--.--"}`, `25.0 °C  ${st.cal ? "CAL ✓" : "CAL —"}`]); }
  function drawTit() { const i = cur(), v = st.tit[i].v, p = chem(i) ? meterOf(phAt(i, v)) : NaN; td.scr.set([`pH ${nf(p, 2)}`, `${nf(v, 2)} мл`]); }
  function drawBoard() {
    bd.scr.set((c, W, H) => {
      c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, H); const x0 = 40, x1 = W - 40, X0 = (p) => x0 + (x1 - x0) * clamp(p, 0, 14) / 14;
      txt(c, "pH шкал · загас амьдрах бүс · ундны ус 6.5–8.5", x0, 20, { f: F(20, 800) });
      const ms = st.meas.map((m, i) => [m, i]).filter((q) => q[0] >= 0).sort((p, q) => p[0] - q[0]);
      ms.forEach(([m, i], k) => { const x = X0(m), y = k % 2 ? 62 : 44; c.fillStyle = "#0f172a"; c.beginPath(); c.moveTo(x, 86); c.lineTo(x - 7, 73); c.lineTo(x + 7, 73); c.fill();
        txt(c, `${S[i][2]} ${m.toFixed(2)}`, x, y, { f: F(14, 800), a: "center" }); });
      for (let k = 0; k < 14; k++) { c.fillStyle = mix(UNIV[k], UNIV[k + 1], 0.5); c.fillRect(X0(k), 88, X0(k + 1) - X0(k) + 1, 40); }
      for (let k = 0; k <= 14; k++) txt(c, k, X0(k), 140, { f: F(15, 700), a: "center", c: "#334155" });
      FISH.forEach(([a, b, n, col]) => {
        c.fillStyle = col; c.fillRect(X0(a), 154, X0(b) - X0(a) - 2, 28);
        if (X0(b) - X0(a) > 90) txt(c, n, (X0(a) + X0(b)) / 2, 168, { f: F(13, 700), a: "center", c: "#fff" });
      });
      c.strokeStyle = "#0f766e"; c.lineWidth = 3; c.beginPath(); c.moveTo(X0(6.5), 190); c.lineTo(X0(6.5), 200); c.lineTo(X0(8.5), 200);
      c.lineTo(X0(8.5), 190); c.stroke();
      txt(c, "ундны ус", X0(7.5), 214, { f: F(13, 700), a: "center", c: "#0f766e" });
      const rp = st.rain[2];
      txt(c, rp >= 0 ? `Сүүлийн бороо: pH ${rp.toFixed(2)} (CO₂ ${st.rain[0]} ppm, SO₂ ${st.rain[1]} ppb)` : "Бороо цуглуулаагүй", x0, 246, { f: F(15, 700), c: "#475569" });
      txt(c, "Цэвэр бороо ≈ 5.6; < 5.6 — хүчиллэг бороо", x1, 246, { f: F(15, 700), a: "right", c: "#475569" });
    });
  }
  function place() {
    const i = cur(); sel.position.x = SX(i);
    smp[0].setLevel(st.rain[2] >= 0 ? 0.62 : 0); rbot.setLevel(st.rain[2] >= 0 ? 0.35 : 0);
    const so2 = +P.so2 || 0; gasM.opacity = 0.03 + 0.22 * so2 / 200; cloudM.color.copy(X.col(mix("#f8fafc", "#8b8f98", so2 / 200)));
    tintTit(); dirtyB = true; drawTit();
  }
  function tintTit() {
    const i = cur(), t = st.tit[i], c = chem(i), p = c ? phAt(i, t.v) : 7, s = c ? S[i] : null;
    const ind = p > 8.3 ? mix("#3f9fa3", "#d946ef", clamp((p - 8.3) / 0.8, 0, 0.6)) : p >= 5.4 ? "#3f9fa3" : p >= 4.6 ? mix("#e8a3b5", "#6fa8b0", (p - 4.6) / 0.8) : "#e58aa5";
    tb.setColor(c ? ind : "#e5edf3", c ? 0.5 : 0.15); tb.setLevel(c ? 0.42 + t.v / 300 : 0.42); bur.setLevel(1 - t.v / 50);
    if (s) X.tag(tb.g, `Титрлэх сав: 100 мл ${s[1]} + холимог индикатор`);
  }
  function addAcid(dv, force) {
    const i = cur(), t = st.tit[i]; if (!chem(i)) { X.note("Эхлээд «Бороо цуглуулах» товчоор борооны дээж ав", true); return false; }
    if (t.v >= 50) { X.note("Бюретка хоосорлоо (50 мл)", true); return false; }
    if (!t.pts.length) t.pts.push([0, r3(meterOf(phAt(i, 0)))]);
    const before = alkRes(i); t.v = Math.min(50, t.v + dv); const p = meterOf(phAt(i, t.v)), last = t.pts[t.pts.length - 1];
    if ((t.v - last[0] >= 0.45 || Math.abs(p - last[1]) >= 0.12 || dv >= 0.9 || (force && t.v - last[0] > 0.01)) && t.pts.length < 60) t.pts.push([r3(t.v), r3(p)]);
    const a = alkRes(i); if (before && !Number.isFinite(before.v45) && a && Number.isFinite(a.v45) && a.p0 > 4.5) {
      X.row(["Шүлтлэг чанар (pH 4.5)", S[i][1], +a.T.toFixed(1), "мг/л CaCO₃", `V₄.₅ = ${nf(a.v45, 2)} мл${a.v83 > 0 ? `, P-шүлтлэг ${nf(a.Pk, 1)}` : ""}; β = ${nf(a.beta, 2)} ммоль/л·pH`]);
      X.note(`Төгсгөлийн цэг pH 4.5: ${nf(a.v45, 2)} мл → ${nf(a.T, 0)} мг/л CaCO₃`);
      if (st.tit.filter((q, j) => { const r = alkRes(j); return r && r.p0 > 4.5 && Number.isFinite(r.v45); }).length >= 2) X.step(3);
    }
    tintTit(); setChart(); drawTit(); return true;
  }
  function setChart() {
    const cv = P.cv; X.bars(null);
    if (cv === "rain") {
      X.chartCfg({ x: "SO₂, ppb", y: "Борооны pH", type: "both", series: [{ n: `CO₂ ${+P.co2} ppm`, c: "#2563eb" }, { n: "CO₂ 280 ppm", c: "#94a3b8" }, { n: "Цуглуулсан", c: "#e11d48" }],
        xr: [0, 200], yr: [3.5, 6], lines: [{ y: 5.6, n: "5.6", c: "#16a34a" }] });
      const a = [], b = []; for (let s = 0; s <= 200; s += 10) { a.push([s, r3(rainPH(+P.co2, s))]); b.push([s, r3(rainPH(280, s))]); }
      X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, st.rp.map((q) => [q[1], q[2]]).sort((p, q) => p[0] - q[0])); return;
    }
    if (cv === "scale") {
      X.chartCfg({ x: "Дээж", y: "pH (хэмжсэн)", type: "line", series: [{ n: "pH" }], xr: null, yr: [0, 14],
        lines: [{ y: 6.5, n: "6.5", c: "#16a34a" }, { y: 9, n: "9.0 — загас", c: "#16a34a" }, { y: 8.5, n: "8.5 — ундны", c: "#0f766e" }] });
      X.bars(S.map((s, i) => [s[2], st.meas[i] >= 0 ? st.meas[i] : 0, (fishZ(st.meas[i]) || FISH[3])[3]])); return;
    }
    X.chartCfg({ x: "0.02 н H₂SO₄, мл (100 мл дээж)", y: "pH", type: "line", series: S.map((s) => ({ n: s[2] })), xr: null, yr: [2, 10],
      lines: [{ y: 8.3, n: "8.3", c: "#d946ef" }, { y: 4.5, n: "4.5 — төгсгөл", c: "#e11d48" }] });
    S.forEach((s, i) => X.plotSet(i, st.tit[i].pts));
  }
  function measure() {
    const i = cur(), c = chem(i); if (!c) { X.note("Борооны дээж алга — эхлээд «Бороо цуглуулах»", true); return; }
    const r = Math.round((meterOf(c.pH) + 0.006 * gs(seed, 100 + st.n)) * 100) / 100; st.n++; st.meas[i] = r;
    const z = fishZ(r), ok = r >= 6.5 && r <= 8.5;
    X.row(["pH", S[i][1], r, "", `загас: ${z[2]}; ундны норм 6.5–8.5 ${ok ? "✓" : "✗"}${st.cal ? "" : " (калибровкгүй!)"}`]);
    run([[() => go("wash"), 0.35], [() => go(i), 0.05], [() => show(r), 0.1]]);
    if (st.meas.filter((m) => m >= 0).length >= 4) X.step(1); dirtyB = true; if (P.cv === "scale") setChart();
  }
  function calibrate() {
    st.cal = 1; const e = cal1(); X.step(0);
    run([[() => go("b7"), 0.4], [() => show(7.0), 0.9], [() => go("wash"), 0.2], [() => go("b4"), 0.4], [() => show(4.01), 0.9], [() => go("wash"), 0.2], [() => go("b10"), 0.4], [() => show(10.01), 0.9],
      [() => go("wash"), 0.2]]);
    X.note(`Калибровк: налуу ${nf(e.slope * 100, 1)} % (${nf(59.16 * e.slope, 2)} мВ/pH), офсет ${nf(-59.16 * e.off, 1)} мВ`);
    X.row(["Калибровк", "7.00 · 4.01 · 10.01", +(e.slope * 100).toFixed(1), "% налуу", `офсет ${nf(-59.16 * e.off, 1)} мВ (шаардлага: 95–105 %, ±30 мВ)`]);
    drawMeter();
  }
  function collectRain() {
    const ppm = +P.co2, ppb = +P.so2, p = Math.round(rainPH(ppm, ppb) * 1000) / 1000; st.rain = [ppm, ppb, p]; st.meas[0] = -1;
    st.tit[0] = { v: 0, pts: [] };
    if (st.rp.length >= 12) st.rp.shift(); st.rp.push([ppm, ppb, p]); rainT = 3;
    X.row(["Борооны pH (онол)", `CO₂ ${ppm} ppm, SO₂ ${ppb} ppb`, +p.toFixed(2), "", p < 5.6 ? "хүчиллэг бороо (< 5.6)" : "хэвийн бороо (≈ 5.6)"]);
    if (new Set(st.rp.map((q) => q[1])).size >= 2) X.step(2); place(); setChart();
  }
  function summary() {
    const ms = st.meas.map((m, i) => [m, i, chem(i)]).filter(([m, , c]) => m >= 0 && c), err = ms.map(([m, , c]) => Math.abs(m - c.pH)), mx = err.length ? Math.max(...err) : NaN;
    const al = S.map((s, i) => [alkRes(i), i]).filter(([a]) => a && Number.isFinite(a.v45) && a.p0 > 4.5);
    const alOk = al.some(([a, i]) => Math.abs(a.T - trueAlk(i)) <= 0.1 * trueAlk(i) + 2), bt = S.map((s, i) => [alkRes(i), i]).filter(([a]) => a && Number.isFinite(a.beta));
    const rs = new Set(st.rp.map((q) => q[1])).size, acid = st.rp.some((q) => q[2] < 5.6), e = eM();
    const v = verdict("Усны pH шинжилгээ", [
      [st.cal === 1, 15, `pH-метрийг 3 буфероор калибровклосон (налуу ${nf(e.slope * 100, 1)} %)`],
      [ms.length >= 4, 15, `Дээж хэмжсэн: ${ms.length}/6`],
      [ms.length > 0 && mx <= 0.1, 15, `Хэмжилтийн хамгийн их хазайлт ${nf(mx, 2)} pH (≤ 0.10)`],
      [rs >= 2 && acid, 15, `Хүчиллэг бороо: ${rs} өөр SO₂ түвшин, pH < 5.6 ${acid ? "илэрсэн" : "илрээгүй"}`],
      [alOk, 20, `Шүлтлэг чанар: ${al.map(([a, i]) => `${S[i][2]} ${nf(a.T, 0)} (жинхэнэ ≈ ${nf(trueAlk(i), 0)}) мг/л`).join(", ") || "титрлээгүй"} — ±10 %`],
      [bt.length >= 2, 20, `Буфер багтаамж: ${bt.map(([a, i]) => `${S[i][2]} β = ${nf(a.beta, 2)}`).join(", ") || "—"} ммоль/л·pH (≥ 2 дээж)`],
    ], ms.map(([m, i]) => `${esc(S[i][1])}: pH ${m.toFixed(2)} — загас: ${fishZ(m)[2]}, ундны ус ${m >= 6.5 && m <= 8.5 ? "✓" : "✗"}`).join("; ") +
      `<br>Цэвэр бороо CO₂ 420 ppm-д pH ${nf(rainPH(420, 0), 2)}; SO₂ нэмэгдэхэд HSO₃⁻ үүсч pH буурна. Шүлтлэг чанар өндөр ус хүчлийг саармагжуулж pH-аа хадгална.`);
    X.result(v.html); X.step(4);
  }
  function onP(k) {
    if (k === "samp") { place(); drawTit(); const i = cur(); if (!script.length && !mv.busy) go(i); if (P.cv === "tit") setChart(); }
    else if (k === "co2" || k === "so2") { place(); if (P.cv === "rain") setChart(); }
    else if (k === "cv") setChart();
  }

  const I = {
    title: "Усны pH: калибровк, хүчиллэг бороо, шүлтлэг чанар, буфер багтаамж",
    goal: "Бороо, гол, нуур, уурхай, цоргоны усны <b>pH-ийг калибровклосон pH-метрээр</b> хэмжих; агаарын <b>CO₂ ба SO₂</b>-оос хүчиллэг бороо үүсэхийг тэнцвэрийн тооцоогоор шалгах; " +
      "<b>0.02 н H₂SO₄</b>-аар pH 4.5 хүртэл титрлэж <b>шүлтлэг чанар</b>, <b>буфер багтаамжийг</b> олох; үр дүнг загас амьдрах pH-ийн бүс, ундны усны нормтой (6.5–8.5) харьцуулах.",
    kit: ["pH-метр, хосолмол шилэн электрод (25 °C, ATC)", "Буфер уусмал pH 4.01, 7.00, 10.01", "Нэрмэл ус, угаагч сав, 150 мл аяга ×6",
      "Борооны камер: CO₂ (ppm), SO₂ (ppb) тохируулгатай, цуглуулагч юүлүүр",
      "Бюретка 50 мл, 0.02 н H₂SO₄, бромкрезол ногоон–метил улаан холимог индикатор, фенолфталеин", "Соронзон хутгагч, 250 мл аяга", "Дээжийн найрлага, шүлтлэг чанар — сургалтын утга"],
    theory: "<p><b>pH = −lg a(H⁺)</b>. Шилэн электродын потенциал E = E° − 0.05916·pH (25 °C), тиймээс калибровкоор налуу (онолын 59.16 мВ/pH-ийн %) ба офсетыг тогтооно: " +
      "7.00 буфероор тэг цэг, 4.01 ба 10.01-ээр налуу. Налуу 95–105 % бол электрод хэвийн.</p>" +
      "<p><b>Хүчиллэг бороо.</b> CO₂(г) ⇌ H₂CO₃* (K<sub>H</sub> = 3.4·10⁻² М/атм), H₂CO₃* ⇌ H⁺ + HCO₃⁻ (K<sub>a1</sub> = 4.3·10⁻⁷). Зөвхөн CO₂-той тэнцвэрт бороо: [H⁺] ≈ " +
        "√(K<sub>H</sub>K<sub>a1</sub>p<sub>CO₂</sub>) → pH ≈ 5.6. " +
      "SO₂ (K<sub>H</sub> = 1.23 М/атм, K<sub>a1</sub> = 1.3·10⁻²) HSO₃⁻ үүсгэж, исэлдээд H₂SO₄ болно: [H⁺]² ≈ K<sub>H,c</sub>K<sub>a1,c</sub>p<sub>CO₂</sub> + " +
        "K<sub>H,s</sub>K<sub>a1,s</sub>p<sub>SO₂</sub>. pH &lt; 5.6 — хүчиллэг бороо.</p>" +
      "<p><b>Шүлтлэг чанар</b> Alk = [HCO₃⁻] + 2[CO₃²⁻] + [OH⁻] − [H⁺]. P-шүлтлэг — pH 8.3 (фенолфталеин), нийт T — pH 4.5 хүртэл: Alk (мг/л CaCO₃) = V<sub>хүчил</sub>·N·50 000 / V<sub>дээж</sub>. " +
      "<b>Буфер багтаамж</b> β = −dC<sub>хүчил</sub>/dpH (ммоль/л·pH) — HCO₃⁻ ихтэй ус pH-аа хадгална; шүлтлэг чанар бага уул, ойн нуур хүчиллэг бороонд эмзэг.</p>" +
      "<p><b>Загас ба pH</b> (ерөнхий): 6.5–9.0 хэвийн; 5.0–6.5 ба 9–10 стресс, үржил буурна; &lt; 5 ба &gt; 10 ихэнх загас үхнэ. Ундны ус: pH 6.5–8.5 (MNS 0900, ДЭМБ-ын ерөнхий зөвлөмж).</p>",
    safety: "Хамгаалах шил, бээлий өмс. Уурхайн хүчиллэг ус (pH ≈ 3) металл ионтой — арьсанд хүргэхгүй, хаягдлыг саармагжуулж тусгай саванд хий. " +
      "H₂SO₄-ийг шингэлэхдээ <b>хүчлийг ус руу</b> хий (эсрэгээр бол буцалж цацна). Шилэн электродын бөмбөлөг нимгэн — ёроолд цохихгүй, хэмжилт хооронд нэрмэл усаар зайлж, KCl-ийн хадгалах уусмалд " +
        "хадгал.",
    steps: ["pH-метрийг 7.00 → 4.01 → 10.01 буфероор калибровклож налуу 95–105 % эсэхийг шалга", "Электродыг нэрмэл усаар зайлж дээж бүрийн pH-ийг хэмж (≥ 4 дээж)",
      "CO₂ ба SO₂-ийг өөрчилж бороо цуглуул — хүчиллэг бороо (pH < 5.6) үүсэхийг харьцуул", "100 мл дээжийг 0.02 н H₂SO₄-аар pH 4.5 хүртэл титрлэж шүлтлэг чанарыг ол (≥ 2 дээж)",
      "Буфер багтаамж, загасны бүс, ундны усны нормтой тулгаж дүгнэ"],
    params: [
      { k: "samp", n: "Дээж", opts: S.map((s) => [s[0], s[1]]), v: "river" },
      { k: "co2", n: "Агаарын CO₂", u: "ppm", min: 280, max: 2000, step: 10, v: 420 },
      { k: "so2", n: "Агаарын SO₂", u: "ppb", min: 0, max: 200, step: 1, v: 20 },
      { k: "cv", n: "График", opts: [["tit", "Титрлэлтийн муруй (pH ↔ мл)"], ["rain", "Борооны pH ↔ SO₂"], ["scale", "Хэмжсэн pH (баган)"]], v: "tit" },
    ],
    actions: [{ k: "cal", n: "Калибровк (3 буфер)", icon: "zap" }, { k: "meas", n: "pH хэмжих", icon: "search", pri: true }, { k: "rain", n: "Бороо цуглуулах", icon: "drop" },
      { k: "add", n: "H₂SO₄ +1.0 мл", icon: "plus" }, { k: "drip", n: "Дусаах (дарж байх)", icon: "drop", hold: true }, { k: "res", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "0.02 н H₂SO₄, мл", y: "pH", type: "line", series: S.map((s) => ({ n: s[2] })) },
    cols: ["Хэмжилт", "Дээж", "Утга", "Нэгж", "Үнэлгээ"],
    view: { pos: [0, 7.2, 14.8], target: [0, 1.3, -0.4] },
    reset() {
      seed = newSeed(); st = fresh(); script = []; dripping = false; shown = NaN; sa.t = 1; mv.set(ST.wash); drops.clear(); X.clearRows();
      X.result(null); place(); setChart(); drawMeter();
    },
    onParam(k) { onP(k); },
    onAction(k, down) {
      if (k === "drip") {
        if (down) { const i = cur(); dripping = !!chem(i) && st.tit[i].v < 50; if (!dripping) addAcid(0); } else { if (dripping) addAcid(0, true); dripping = false; } return;
      }
      if (k === "cal") calibrate(); else if (k === "meas") measure(); else if (k === "rain") collectRain();
      else if (k === "add") { if (addAcid(1.0)) drops.drop(TX, 1.95, TZ, stir.topY + 0.5); } else if (k === "res") summary();
    },
    tick(dt) {
      dt = clamp(dt || 0, 0, 0.05); mv.upd(dt); drops.upd(dt); const p = el.position; cab.set([p.x, p.y + 1.72, p.z], [-1.75, 0.95, -1.2], 0.5);
      if (script.length || sT > 0) { sT -= dt; if (sT <= 0 && !mv.busy) nextS(); }
      if (sa.t < 1) {
        sa.t = Math.min(1, sa.t + dt / 1.4); shown = lerp(sa.a, sa.b, 1 - (1 - sa.t) ** 3); if (g10(dt)) drawMeter(); if (sa.t >= 1) drawMeter();
      }
      if (dripping) {
        const i = cur(), pn = phAt(i, st.tit[i].v), rate = pn > 5.3 ? 1.6 : 0.3; if (!addAcid(rate * dt)) dripping = false; dripAcc += dt;
        if (dripAcc > 0.14) { dripAcc = 0; drops.drop(TX, 1.95, TZ, stir.topY + 0.5); }
      }
      sbar.rotation.y += dt * 9;
      if (rainT > 0) {
        rainT -= dt;
        RD.forEach((d, j) => {
          d.y -= dt * 3.2; if (d.y < 0.95) d.y = 2.2;
          put(rainIM, j, RCX + d.x * (0.4 + 0.6 * (d.y - 0.9) / 1.3), d.y, RCZ + d.z * 0.8, 0.018, 0.06, 0.018);
        });
        U(rainIM); if (rainT <= 0) { for (let j = 0; j < NR; j++) hide(rainIM, j); U(rainIM); }
      }
      if (dirtyB && g4(dt)) { dirtyB = false; drawBoard(); }
    },
    read() {
      const i = cur(), m = st.meas[i], a = alkRes(i), e = eM();
      return [["Дээж", S[i][1]], ["pH (метр)", m >= 0 ? m.toFixed(2) : "—"], ["Загасны бүс", m >= 0 ? fishZ(m)[2] : "—"],
        ["Калибровк", st.cal ? `налуу ${nf(e.slope * 100, 1)} %, офсет ${nf(-59.16 * e.off, 1)} мВ` : "хийгдээгүй"],
        ["Онолын борооны pH (одоогийн агаар)", nf(rainPH(+P.co2, +P.so2), 2)], ["Нэмсэн 0.02 н H₂SO₄", nf(st.tit[i].v, 2), "мл"],
        ["Шүлтлэг чанар (pH 4.5)", a && Number.isFinite(a.v45) && a.p0 > 4.5 ? nf(a.T, 0) : a && a.p0 <= 4.5 ? "0 (хүчиллэг ус)" : "—", "мг/л CaCO₃"],
        ["Буфер багтаамж β", a ? nf(a.beta, 2) : "—", "ммоль/л·pH"]];
    },
    busy: () => mv.busy || dripping || script.length > 0 || rainT > 0,
    snap: () => ({ seed, cal: st.cal, n: st.n, meas: st.meas.slice(), tit: st.tit.map((t) => ({ v: t.v, pts: t.pts.map((q) => q.slice()) })), rain: st.rain.slice(), rp: st.rp.map((q) => q.slice()) }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = int(s.seed, 1, 4294967295, seed); st = fresh(); st.cal = s.cal === 1 ? 1 : 0; st.n = int(s.n, 0, 1e6, 0);
      arr(s.meas, NS).forEach((m, i) => { st.meas[i] = num(m, -1, 14, -1); });
      arr(s.tit, NS).forEach((t, i) => {
        if (!t || typeof t !== "object") return;
        st.tit[i] = { v: num(t.v, 0, 50, 0), pts: arr(t.pts, 60).filter((q) => Array.isArray(q)).map((q) => [num(q[0], 0, 50, 0), num(q[1], 0, 14, 7)]) };
      });
      const r = arr(s.rain, 3); st.rain = [num(r[0], 0, 2000, 0), num(r[1], 0, 200, 0), num(r[2], -1, 14, -1)];
      if (st.rain[2] < 0) { st.rain = [0, 0, -1]; st.meas[0] = -1; st.tit[0] = { v: 0, pts: [] }; } // бороо цуглуулаагүй → борооны хэмжилт, титр байхгүй
      st.rp = arr(s.rp, 12).filter((q) => Array.isArray(q)).map((q) => [num(q[0], 280, 2000, 420), num(q[1], 0, 200, 0), num(q[2], 0, 14, 5.6)]);
      script = []; dripping = false; rainT = 0; const i = cur(); mv.set([SX(i), 0.12, SZ]); shown = st.meas[i] >= 0 ? st.meas[i] : NaN; sa.t = 1;
      drops.clear(); place(); setChart(); drawMeter();
    },
    dispose() {},
  };
  return I;
};

/* ======================= turb — булингар: нефелометр + формазин, Секкийн диск, жар тест (коагуляц) ======================= */
M.turb = (X) => {
  const P = X.p;
  // [түлхүүр, нэр, богино, өнгө, NTU, тунадаг бүдүүн хэсгийн хувь fc] — сургалтын утга
  const S = [["river", "Гол — борооны дараах", "Гол", "#b59b6a", 85, 0.55], ["pond", "Цөөрөм (замагтай)", "Цөөрөм", "#8fa86a", 24, 0.2], ["lake", "Нуур", "Нуур", "#bcd9de", 4.5, 0.3],
    ["mine", "Уурхайн тунгаагуурын ус", "Уурхай", "#a08c70", 260, 0.6], ["tap", "Цоргоны ус", "Цорго", "#e3f1f8", 0.35, 0.1], ["unk", "Үл мэдэгдэх дээж X", "X", "#b9b08f", 0, 0.45]];
  const STD = { f0: 0.05, f20: 20, f100: 100, f800: 800 }, DOS = { a: [0, 10, 20, 40], b: [0, 20, 40, 80], c: [0, 5, 15, 30], d: [0, 40, 80, 160] };
  const CUV = [["f0", "Формазин < 0.1 NTU (тэг)"], ["f20", "Формазин 20 NTU"], ["f100", "Формазин 100 NTU"], ["f800", "Формазин 800 NTU"], ["raw", "Түүхий дээж"],
    ["j1", "Жар 1 (коагулянтгүй)"], ["j2", "Жар 2"], ["j3", "Жар 3"], ["j4", "Жар 4"]];
  const TEND = 46, ZMAX = 4.0; // жар тестийн нийт хугацаа (мин): 1 хурдан + 15 удаан + 30 тунгаалт; савны гүн (м, 1:10)
  let seed = newSeed(), st = null;
  const fresh = () => ({ n: 0, cal: [], fit: [0, 0, -1], raw: -1, mj: [-1, -1, -1, -1], jar: { t: 0, run: 0, dose: "a", samp: "river" }, sec: { z: 0, z1: -1, z2: -1, dir: 0 } });
  const si = (k = P.samp) => Math.max(0, S.findIndex((s) => s[0] === k));
  const T0 = (i = si()) => (i === S.length - 1 ? 8 + 140 * ur(seed, 3) : S[i][4]);
  const kS = () => 1.8 + 0.6 * ur(seed, 1), bS = () => 3 + 3 * ur(seed, 2), kF = () => kS() * (0.85 + 0.3 * ur(seed, 4));
  const dopt = (t0) => 6 + 0.18 * t0;
  const phi = (D, t0) => {
    if (D <= 0) return 0; const r = D / dopt(t0); return (1 - Math.exp(-3 * r)) * Math.exp(-0.8 * Math.max(0, r - 1.3) ** 2);
  };
  function jarNTU(j, t, J = st.jar) { // жар j (0–3) t минутад
    const i = si(J.samp), t0 = T0(i), fc = S[i][5], D = DOS[J.dose][j], f = phi(D, t0);
    if (t < 16) return t0 * (1 + 0.12 * f * clamp((t - 1) / 15, 0, 1));
    const ts = t - 16;
    return t0 * (fc * Math.exp(-ts / 12) + (1 - fc) * ((1 - 0.97 * f) + 0.97 * f * Math.exp(-ts / 4))) + (D > 0 ? 0.3 * Math.min(1, ts / 10) : 0);
  }
  const Kd = (t0) => 0.15 + 0.07 * t0, SD = (t0) => 1.7 / Kd(t0), vis = (z, t0) => Math.exp(-3 * z / SD(t0));
  const visTxt = (v) => (v > 0.3 ? "тод харагдана" : v > 0.12 ? "бүдэг" : v >= 0.05 ? "бараг ялгарахгүй" : "харагдахгүй");
  const cuvNTU = (k) => (STD[k] != null ? STD[k] : k === "raw" ? T0() : st.jar.t >= TEND ? jarNTU(+k[1] - 1, TEND) : jarNTU(+k[1] - 1, st.jar.t));
  // 90°-ийн дохио формазины 0–1000 NTU мужид шугаман (калибровкийн шулуун тохирно); шуугиан ≈ 0.025 мВ + 0.04 % (сургалтын утга)
  const signal = (ntu, k) => { const s = bS() + kS() * ntu; return s + (0.025 + 0.0004 * s) * gs(seed, 200 + k); };
  const toNTU = (mv) => (st.fit[2] >= 0 && st.fit[0] > 1e-6 ? (mv - st.fit[1]) / st.fit[0] : (mv - bS() * 0.8) / kF());

  /* ---- 3D ---- */
  const NX = -4.3, NZ = -0.8;
  const neph = X.device({ w: 2.4, h: 0.9, d: 1.8, color: "#e9edf3", label: "Нефелометр", screen: { w: 1.6, h: 0.42, y: 0.58, px: 300 }, knobs: [[-0.95, 0.3]] });
  X.add(neph.g, NX, 0, NZ, 0.15); X.tag(neph.g, "Нефелометр: 90°-д сарнисан гэрлийг хэмжинэ (NTU)");
  const ch = new T.Group(); X.add(ch, NX, 0.9, NZ, 0.15);
  [[0, 0.25, -0.55, 1.2, 0.5, 0.06], [0, 0.25, 0.55, 1.2, 0.5, 0.06], [-0.58, 0.25, 0, 0.06, 0.5, 1.1], [0.58, 0.25, 0, 0.06, 0.5, 1.1]].forEach(([x, y, z, w, h, d]) => {
    const b = X.box(w, h, d, "#1f2937", { r: 0.6 }); b.position.set(x, y - 0.25, z); ch.add(b);
  });
  const floor = X.box(1.2, 0.03, 1.2, "#0b1220"); ch.add(floor);
  const led = X.cyl(0.07, 0.07, 0.12, "#fef9c3", { e: "#fde047", ei: 1.5 }); led.rotation.z = Math.PI / 2; led.position.set(-0.48, 0.2, 0);
  ch.add(led);
  const det90 = X.box(0.18, 0.18, 0.08, "#334155", { m: 0.4 }); det90.position.set(0, 0.11, 0.48); ch.add(det90);
  X.tag(det90, "Детектор 90° (сарнисан гэрэл)");
  const det180 = X.box(0.08, 0.18, 0.18, "#334155", { m: 0.4 }); det180.position.set(0.5, 0.11, 0); ch.add(det180);
  X.tag(det180, "Шууд гэрлийн детектор (180°)");
  const beamM = glow(X, "#fde047", 0.0), beam = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 0.42, 10), beamM); beam.rotation.z = Math.PI / 2;
  beam.position.set(-0.22, 0.2, 0); ch.add(beam);
  const transM = glow(X, "#fde047", 0.0), trans = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 0.34, 10), transM); trans.rotation.z = Math.PI / 2;
  trans.position.set(0.3, 0.2, 0); ch.add(trans);
  const scatM = glow(X, "#fef08a", 0.0), scat = new T.Mesh(new T.ConeGeometry(0.12, 0.36, 16, 1, true), scatM); scat.rotation.x = -Math.PI / 2;
  scat.position.set(0, 0.2, 0.26); ch.add(scat);
  const cuv = X.vessel("tube", { r: 0.11, h: 0.8, color: "#f8fafc", op: 0.2, level: 0.8 }); ch.add(cuv.g); cuv.g.position.set(0, 0.02, 0);
  X.tag(cuv.g, "Шилэн кювет (25 мм)"); const cmv = mover(cuv.g);
  Object.keys(STD).forEach((k, j) => { const b = X.bottle({ r: 0.2, h: 0.55, color: mix("#f1f5f9", "#d6d3d1", [0, 0.25, 0.55, 1][j]), label: String(STD[k] < 1 ? "0" : STD[k]), cap: "#1e40af" });
    X.add(b, -5.25 + 0.5 * j, 0, 1.15); X.tag(b, `Формазины стандарт ${STD[k] < 1 ? "< 0.1" : STD[k]} NTU`); });
  // жар тестийн төхөөрөмж
  const JX = (j) => -1.65 + 1.1 * j, JZ = 0.55;
  X.add(X.rbox(4.8, 0.22, 1.7, 0.06, "#f8fafc", { r: 0.4 }), 0, 0, JZ);
  X.add(X.box(4.4, 0.02, 1.3, "#ffffff", { e: "#ffffff", ei: 0.35 }), 0, 0.22, JZ);
  [-2.3, 2.3].forEach((x) => X.add(X.box(0.14, 2.7, 0.14, "#94a3b8", { m: 0.5 }), x, 0, JZ - 0.7));
  X.add(X.rbox(4.9, 0.42, 0.7, 0.06, "#e2e8f0", { r: 0.4 }), 0, 2.55, JZ - 0.25);
  const jscr = X.screen(1.2, 0.3, { px: 300, bg: "#0d1f18" }); X.add(jscr.mesh, 0, 2.76, JZ + 0.105);
  const jars = [0, 1, 2, 3].map((j) => {
    const v = X.vessel("beaker", { r: 0.4, h: 1.0, color: "#cbb98f", op: 0.5, level: 0.78 }); X.add(v.g, JX(j), 0.22, JZ);
    X.tag(v.g, `Жар ${j + 1} — 1 л дээж`); return v;
  });
  const pad = [0, 1, 2, 3].map((j) => { const g = new T.Group(); X.add(g, JX(j), 0.22, JZ); const sh = X.cyl(0.025, 0.025, 2.35, "#cbd5e1", { m: 0.8 }); sh.position.y = 0.12; g.add(sh);
    const bl = X.box(0.46, 0.24, 0.03, "#94a3b8", { m: 0.6 }); bl.position.y = 0.22; g.add(bl); return g; });
  const dl = [0, 1, 2, 3].map((j) => {
    const s = X.screen(0.86, 0.22, { px: 220, bg: "#ffffff", fg: "#0f172a" }); X.add(s.mesh, JX(j), 0.11, JZ + 0.86); return s;
  });
  X.tag(pad[0], "Жар тестийн хутгуур (хурдан 120, удаан 30 эрг/мин)");
  const NJ = isLow() ? 18 : 34, pIM = imesh(X, new T.IcosahedronGeometry(1, 0), own(X, "#ffffff", { r: 0.8, flat: true }), NJ * 4, null, "#7c6a4a");
  const PB = Array.from({ length: NJ }, (_, i) => ({ a: ur(31, i) * TAU, r: 0.08 + 0.26 * Math.sqrt(ur(37, i)), y: 0.12 + 0.62 * ur(41, i), u: ur(43, i), w: 0.6 + 0.8 * ur(47, i) }));
  // Секкийн диск
  const TKH = (ZMAX + 0.05) / 0.97, TKX = 4.5, TKZ = -0.5, tank = X.vessel("beaker", { r: 0.62, h: TKH, color: "#bcd9de", op: 0.3, level: 1, marks: 40, every: 10, markLabels: (i) => (40 - i) / 10 });
  X.add(tank.g, TKX, 0, TKZ); X.tag(tank.g, "Усны багана (1:10 масштаб, хуваарь — гүн, м)");
  const wTop = TKH * 0.97;
  X.add(X.box(1.6, 0.08, 0.12, "#64748b", { m: 0.5 }), TKX, TKH + 0.1, TKZ);
  const reel = X.add(X.cyl(0.1, 0.1, 0.3, "#f59e0b"), TKX, TKH + 0.24, TKZ); reel.rotation.z = Math.PI / 2;
  const rope = X.add(X.cyl(0.008, 0.008, 1, "#f8fafc"), TKX, 0, TKZ); const disk = new T.Group(); X.add(disk, TKX, wTop, TKZ);
  const dW = own(X, "#ffffff", { r: 0.6 }), dB = own(X, "#111111", { r: 0.6 });
  for (let q = 0; q < 4; q++) {
    const m = new T.Mesh(new T.CircleGeometry(0.36, 16, q * Math.PI / 2, Math.PI / 2), q % 2 ? dB : dW); m.rotation.x = -Math.PI / 2;
    m.position.y = 0.012; disk.add(m);
  }
  disk.add(X.cyl(0.37, 0.37, 0.012, "#475569")); X.tag(disk, "Секкийн диск (Ø 20 см, хар-цагаан)");
  X.label("Нефелометр + формазин", [NX, 1.9, NZ]); X.label("Жар тест (квасц)", [0, 3.2, JZ - 0.25]); X.label("Секкийн диск", [TKX, TKH + 0.7, TKZ]);

  /* ---- үйл явдал ---- */
  let mvT = 0, beamT = 0, shown = NaN, holdD = 0, padAng = 0, dirty = true;
  const g8 = gate(8);
  function drawNeph() {
    neph.scr.set([Number.isFinite(shown) ? `${shown < 10 ? shown.toFixed(2) : shown < 100 ? shown.toFixed(1) : Math.round(shown)} NTU` : "--- NTU", st.fit[2] >= 0 ? "КАЛ ✓" : "КАЛ —"]);
  }
  function drawJar() {
    const J = st.jar, t = J.t, ph = t <= 0 && !J.run ? "Бэлэн" : t < 1 ? "Хурдан хутгалт" : t < 16 ? "Удаан хутгалт" : t < TEND ? "Тунгаалт" : "Дууссан";
    jscr.set([`${ph} ${t > 0 ? Math.min(TEND, t).toFixed(0) + " мин" : ""}`]); DOS[J.dose].forEach((d, j) => dl[j].set([`${d} мг/л`]));
  }
  function paintJars() {
    const J = st.jar, i = si(J.samp), col = S[i][3], t = J.t;
    jars.forEach((v, j) => {
      const n = jarNTU(j, t); v.setColor(mix("#e0f2fe", col, 1 - Math.exp(-n / 40)), 0.12 + 0.62 * (1 - Math.exp(-n / 70)));
    });
  }
  function paintTank() {
    const i = si(), t0 = T0(i), c = S[i][3]; tank.setColor(mix("#d7eef7", c, 1 - Math.exp(-t0 / 30)), 0.18 + 0.4 * (1 - Math.exp(-t0 / 40)));
  }
  function placeDisk() {
    const z = st.sec.z, y = wTop - z, v = vis(z, T0()); disk.position.y = y; rope.position.y = y; rope.scale.y = Math.max(0.01, TKH + 0.24 - y);
    const water = mix("#d7eef7", S[si()][3], 1 - Math.exp(-T0() / 30));
    dW.color.copy(X.col(mix(water, "#ffffff", z <= 0.001 ? 1 : v))); dB.color.copy(X.col(mix(water, "#111111", z <= 0.001 ? 1 : v)));
  }
  function paintCuv() {
    const n = cuvNTU(P.cuv), base = STD[P.cuv] != null ? "#f5f5f4" : P.cuv === "raw" ? S[si()][3] : S[si(st.jar.samp)][3];
    cuv.setColor(mix("#f8fafc", base, 1 - Math.exp(-n / 60)), 0.15 + 0.7 * (1 - Math.exp(-n / 120)));
  }
  function particles(dt) {
    const J = st.jar, i = si(J.samp), t0 = T0(i), fc = S[i][5], t = J.t, nv = clamp(Math.round(NJ * (0.25 + 0.75 * Math.log10(1 + t0) / Math.log10(301))), 4, NJ);
    const spin = J.run && t < 1 ? 7 : J.run && t < 16 ? 2.2 : 0; padAng += spin * dt; pad.forEach((g) => (g.rotation.y = padAng));
    for (let j = 0; j < 4; j++) {
      const f = phi(DOS[J.dose][j], t0), grow = clamp((t - 1) / 15, 0, 1), ts = Math.max(0, t - 16);
      for (let k = 0; k < NJ; k++) {
        const id = j * NJ + k, b = PB[k]; if (k >= nv) { hide(pIM, id); continue; }
        const coarse = k / NJ < fc, floc = !coarse && b.u < f, tau = coarse ? 12 : floc ? 4 : 1e9;
        const a = b.a + padAng * (0.6 + 0.4 * b.w) + (spin ? 0 : Math.sin(t * 0.7 + k) * 0.05), y = 0.04 + (b.y - 0.04) * Math.exp(-ts / tau) + (spin ? 0.04 * Math.sin(padAng + k) : 0);
        const s = floc ? 0.018 + 0.03 * f * grow : coarse ? 0.022 : 0.012;
        put(pIM, id, JX(j) + Math.cos(a) * b.r, 0.22 + y, JZ + Math.sin(a) * b.r, s);
      }
    }
    U(pIM);
  }
  function setChart() {
    const cv = P.cv; X.bars(null);
    if (cv === "jar") {
      X.chartCfg({ x: "Квасцын тун, мг/л Al₂(SO₄)₃·18H₂O", y: "Үлдэгдэл булингар, NTU", type: "both", series: [{ n: "Хэмжсэн (30 мин тунгаалт)", c: "#2563eb" }], xr: null, yr: null, fit: false,
        lines: [{ y: 5, n: "5 NTU", c: "#16a34a" }, { y: 1, n: "1 NTU", c: "#0f766e" }] });
      X.plotSet(0, st.mj.map((m, j) => [DOS[st.jar.dose][j], m]).filter((q) => q[1] >= 0)); return;
    }
    if (cv === "set") {
      X.chartCfg({ x: "Хугацаа, мин (жар тест)", y: "Булингар, NTU (онлайн)", type: "line", series: [0, 1, 2, 3].map((j) => ({ n: `${DOS[st.jar.dose][j]} мг/л` })), xr: [0, TEND], yr: null, fit: false,
        lines: [{ x: 16, n: "тунгаалт", c: "#64748b" }] });
      for (let j = 0; j < 4; j++) { const a = []; for (let t = 0; t <= Math.min(TEND, st.jar.t) + 1e-9; t += 2) a.push([t, +jarNTU(j, t).toFixed(2)]); X.plotSet(j, a); } return;
    }
    X.chartCfg({ x: "Формазин, NTU", y: "Детекторын дохио, мВ", type: "scatter", series: [{ n: "Стандарт" }], xr: null, yr: null, fit: true, lines: [] });
    X.plotSet(0, st.cal.map((q) => [q[0], q[1]]));
  }
  function measure() {
    const k = P.cuv; if (/^j/.test(k) && st.jar.t < TEND) { X.note("Жар тест дуусаагүй — 30 минут тунгаагаад тунгалаг хэсгээс авна", true); return; }
    const ntu = cuvNTU(k), mv = signal(ntu, st.n++), val = toNTU(mv), lab = CUV.find((c) => c[0] === k)[1], i = si(), cal = st.fit[2] >= 0;
    shown = Math.max(0, val); mvT = 0.7; beamT = 2.2; cmv.path([[0, 0.75, 0, 0.3], [0, 0.02, 0, 0.35]]); paintCuv();
    if (STD[k] != null) { const old = st.cal.findIndex((q) => q[2] === k); const row = [STD[k], +mv.toFixed(2), k]; if (old >= 0) st.cal[old] = row; else if (st.cal.length < 8) st.cal.push(row);
      X.row(["Стандарт", lab, +mv.toFixed(2), STD[k] < 1 ? "< 0.1" : STD[k], "калибровкийн цэг"]); if (P.cv === "cal") setChart(); }
    else if (k === "raw") {
      st.raw = +Math.max(0, val).toFixed(2);
      X.row(["Түүхий дээж", S[i][1], +mv.toFixed(2), +Math.max(0, val).toFixed(2), cal ? (val <= 5 ? "≤ 5 NTU" : "> 5 NTU — цэвэршүүлэх шаардлагатай") : "калибровкгүй!"]);
      X.step(1);
    }
    else { const j = +k[1] - 1; st.mj[j] = +Math.max(0, val).toFixed(2); const D = DOS[st.jar.dose][j];
      X.row([`Жар ${j + 1} (${D} мг/л)`, S[si(st.jar.samp)][1], +mv.toFixed(2), st.mj[j], `арилгалт ${nf(100 * (1 - st.mj[j] / T0(si(st.jar.samp))), 0)} %${cal ? "" : " (калибровкгүй)"}`]);
      if (st.mj.every((m) => m >= 0)) X.step(4); if (P.cv === "jar") setChart(); }
    drawNeph(); dirty = true;
  }
  function calib() {
    if (st.cal.length < 3) { X.note(`Дор хаяж 3 стандарт хэмж (одоо ${st.cal.length})`, true); return; }
    const f = X.linfit(st.cal.map((q) => [q[0], q[1]]));
    if (!f || !(f.a > 1e-6)) { X.note("Калибровкийн налуу эерэг гарсангүй — стандартуудыг дахин хэмж", true); return; } st.fit = [f.a, f.b, f.r2];
    X.note(`Калибровк: дохио = ${nf(f.a, 3)}·NTU + ${nf(f.b, 2)} мВ, R² = ${f.r2.toFixed(4)}`); X.step(0); setChart(); drawNeph();
    X.row(["Калибровк", `${st.cal.length} стандарт`, +f.b.toFixed(2), `налуу ${nf(f.a, 3)} мВ/NTU`, `R² = ${f.r2.toFixed(4)} ${f.r2 >= 0.995 ? "✓" : "✗ (≥ 0.995)"}`]);
  }
  function jarStart() {
    st.jar = { t: 0, run: 1, dose: P.dose, samp: P.samp }; st.mj = [-1, -1, -1, -1]; X.step(3);
    X.note("Жар тест: 1 мин хурдан (120 эрг/мин) → 15 мин удаан (30 эрг/мин) → 30 мин тунгаалт"); drawJar(); setChart();
  }
  function markZ() {
    const s = st.sec, t0 = T0(), z = s.z; if (z <= 0.001) { X.note("Дискийг эхлээд усанд буулга", true); return; }
    const bottom = z >= ZMAX - 0.01 && vis(z, t0) >= 0.05;
    if (bottom) { s.z1 = ZMAX; s.z2 = ZMAX; X.row(["Секкийн диск", S[si()][1], "—", "—", `ёроол хүртэл харагдана: > ${ZMAX} м`]); X.step(2); return; }
    if (s.dir >= 0) {
      s.z1 = +z.toFixed(2); X.row(["Секкийн диск", S[si()][1], "—", "—", `алга болсон гүн z₁ = ${z.toFixed(2)} м (${visTxt(vis(z, t0))})`]);
    }
    else { s.z2 = +z.toFixed(2); X.row(["Секкийн диск", S[si()][1], "—", "—", `дахин харагдсан гүн z₂ = ${z.toFixed(2)} м`]); }
    if (s.z1 > 0 && s.z2 > 0) { X.note(`Секкийн гүн = (z₁ + z₂)/2 = ${nf((s.z1 + s.z2) / 2, 2)} м`); X.step(2); }
  }
  function summary() {
    const i = si(), t0 = T0(i), fit = st.fit, rawOk = st.raw >= 0 && Math.abs(st.raw - t0) <= 0.05 * t0 + 0.2, s = st.sec, sdM = s.z1 > 0 && s.z2 > 0 ? (s.z1 + s.z2) / 2 : NaN, sdT = SD(t0);
    const sdOk = Number.isFinite(sdM) && (sdT > ZMAX ? sdM >= ZMAX - 0.01 : Math.abs(sdM - sdT) <= 0.15 * sdT), allJ = st.mj.every((m) => m >= 0);
    const tr = [0, 1, 2, 3].map((j) => jarNTU(j, TEND)), bt = tr.indexOf(Math.min(...tr)), bm = allJ ? st.mj.indexOf(Math.min(...st.mj)) : -1, t0j = T0(si(st.jar.samp));
    const v = verdict("Усны булингаршил", [
      [st.cal.length >= 3 && fit[2] >= 0.995, 20, `Формазины ${st.cal.length} стандартаар калибровк, R² = ${fit[2] >= 0 ? fit[2].toFixed(4) : "—"} (≥ 0.995)`],
      [rawOk, 15, `Түүхий дээж: ${st.raw >= 0 ? nf(st.raw, 2) : "—"} NTU (жинхэнэ ≈ ${nf(t0, 2)}, ±(5 % + 0.2 NTU))`],
      [sdOk, 20, `Секкийн гүн ${Number.isFinite(sdM) ? nf(sdM, 2) : "—"} м (загвар ${sdT > ZMAX ? "> " + ZMAX : nf(sdT, 2)} м, ±15 %)`],
      [allJ, 20, `Жар тестийн 4 савыг хэмжсэн (${st.mj.filter((m) => m >= 0).length}/4)`],
      [allJ && bm === bt, 15, `Оновчтой тун: ${bm >= 0 ? DOS[st.jar.dose][bm] : "—"} мг/л (загвараар ${DOS[st.jar.dose][bt]} мг/л)`],
      [allJ && st.mj[0] >= 0, 10, `Коагулянтгүй тунгаалт ${allJ ? nf(100 * (1 - st.mj[0] / t0j), 0) : "—"} % ↔ коагуляц ${allJ ? nf(100 * (1 - Math.min(...st.mj) / t0j), 0) : "—"} % арилгалт`],
    ], `Булингар ихсэх тусам Секкийн гүн буурна (SD ≈ 1.7/K<sub>d</sub>). Коагулянт коллоидын сөрөг цэнэгийг саармагжуулж, удаан хутгалтад том ширхэг (флок) үүсч хурдан тунана; ` +
      `хэт их тунд цэнэг эсрэг болж дахин тогтворжино. ДЭМБ: ариутгалын өмнө < 1 NTU, ундны усны гоо зүйн хязгаар 5 NTU.`);
    X.result(v.html); X.step(5);
  }
  function onP(k) {
    if (k === "samp") {
      st.sec = { z: 0, z1: -1, z2: -1, dir: 0 }; st.raw = -1;
      if (!st.jar.run) { st.jar = { t: 0, run: 0, dose: P.dose, samp: P.samp }; st.mj = [-1, -1, -1, -1]; } paintTank(); placeDisk(); paintCuv();
      paintJars(); drawJar();
    }
    else if (k === "dose") { if (!st.jar.run && st.jar.t <= 0) st.jar.dose = P.dose; drawJar(); if (P.cv !== "cal") setChart(); }
    else if (k === "cuv") paintCuv(); else if (k === "cv") setChart();
    dirty = true;
  }

  const I = {
    title: "Усны булингаршил: нефелометр (NTU), Секкийн диск, жар тест",
    goal: "<b>Нефелометрийг формазины стандартаар</b> калибровклож усны булингарыг <b>NTU</b>-гээр хэмжих; <b>Секкийн дискээр</b> тунгалагшлын гүнийг тодорхойлох; " +
      "<b>жар тестээр</b> (коагуляц → флокуляц → тунгаалт) квасцын оновчтой тунг олж, тунгаалт ба коагуляцын өмнөх, дараах булингарыг харьцуулах.",
    kit: ["Нефелометр (LED 860 нм, 90° детектор, 180° хяналтын детектор)", "Формазины стандарт < 0.1, 20, 100, 800 NTU", "Шилэн кювет 25 мм, цэвэрлэх даавуу", "Секкийн диск Ø 20 см, хуваарьтай олс",
      "Жар тестийн 4 хутгууртай төхөөрөмж, 1 л аяга ×4", "Квасц Al₂(SO₄)₃·18H₂O 10 г/л уусмал, пипетк", "Дээжийн булингар, тунгаах хурд, оновчтой тун — сургалтын утга"],
    theory: "<p><b>Нефелометр</b> — уусмалд сарнисан гэрлийг тусгалтай 90°-ийн өнцгөөр хэмжинэ (ISO 7027: 860 нм). Жижиг бөөм (Тиндалийн эффект) гэрлийг сарниулах тул дохио ∝ булингар. " +
      "Калибровк: формазины (гидразин сульфат + гексаметилентетрамин) стандартаар дохио = a·NTU + b шугам (R² ≥ 0.995), дээжийн NTU = (дохио − b)/a.</p>" +
      "<p><b>Секкийн диск</b>: дискийг алга болтол буулгаж (z₁), дахин харагдтал өргөнө (z₂); SD = (z₁ + z₂)/2. Гэрлийн сулрал I = I₀e<sup>−K<sub>d</sub>z</sup>, SD ≈ 1.7/K<sub>d</sub> (Пул–Аткинс); " +
      "энд K<sub>d</sub> = 0.15 + 0.07·NTU м⁻¹ (сургалтын хамаарал).</p>" +
      "<p><b>Коагуляц</b>: Al³⁺ гидролизд орж (Al(OH)₃) коллоидын сөрөг цэнэгийг саармагжуулна (1 мин хурдан хутгалт); <b>флокуляц</b> (15 мин удаан) — бичил ширхэгүүд нийлж флок болно; " +
      "<b>тунгаалт</b> (30 мин) — Стоксын хууль v ∝ d². Бүдүүн хэсэг коагулянтгүй ч тунана, коллоид тунадаггүй. Тун хэт их бол цэнэг эсрэг болж дахин тогтворжино — оновчтой тун жар тестээр олдоно.</p>",
    safety: "Квасцын уусмал хүчиллэг — нүд, арьсанд хүргэхгүй (хамгаалах шил). Формазины стандартыг гидразин сульфатаас бэлтгэдэг — <b>хорт бодис, хорт хавдар үүсгэж болзошгүй</b>: бэлэн стандарт " +
      "хэрэглэж, татах шүүгээнд ажиллаж, бээлий өмс. " +
      "Кюветийг гадна талаас нь хуруугаар барихгүй, зураас, хурууны мөр нь хуурамч булингар өгнө. Гол, нуурын дээж авахдаа аврах хантааз, хос хүнтэй ажилла.",
    steps: ["Формазины ≥ 3 стандартыг хэмжиж калибровкийн шугам байгуул (R² ≥ 0.995)", "Түүхий дээжийн булингарыг (NTU) хэмж",
      "Секкийн дискийг алга болтол буулгаж z₁, дахин харагдтал өргөж z₂-ийг тэмдэглэ",
      "Тунгийн цуваа сонгож жар тест эхлүүл (хурдан → удаан хутгалт → тунгаалт)", "4 жарын тунгалаг хэсгийн булингарыг хэмжиж оновчтой тунг ол", "Тунгаалт ба коагуляцын үр дүнг нормтой харьцуулж дүгнэ"],
    params: [
      { k: "samp", n: "Дээж", opts: S.map((s) => [s[0], s[1]]), v: "river" },
      { k: "cuv", n: "Кюветэд", opts: CUV, v: "f0" },
      { k: "dose", n: "Квасцын тун (жар 1–4)", opts: Object.entries(DOS).map(([k, d]) => [k, d.join(" · ") + " мг/л"]), v: "a" },
      { k: "cv", n: "График", opts: [["cal", "Калибровк: дохио ↔ NTU"], ["jar", "Үлдэгдэл булингар ↔ тун"], ["set", "Жар тестийн явц (NTU ↔ мин)"]], v: "cal" },
    ],
    actions: [{ k: "meas", n: "Кювет хэмжих", icon: "search", pri: true }, { k: "cal", n: "Калибровкийн шугам", icon: "check" }, { k: "jar", n: "Жар тест эхлүүлэх", icon: "play" },
      { k: "down", n: "Диск ↓ (дарж байх)", icon: "arrow", hold: true }, { k: "up", n: "Диск ↑ (дарж байх)", icon: "arrow", hold: true }, { k: "mark", n: "Гүнийг тэмдэглэх", icon: "tag" },
        { k: "res", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Формазин, NTU", y: "Детекторын дохио, мВ", type: "scatter", series: [{ n: "Стандарт" }], fit: true },
    cols: ["Хэмжилт", "Дээж", "Дохио, мВ", "Булингар, NTU", "Тайлбар"],
    view: { pos: [0, 7.0, 15.2], target: [0, 1.7, -0.3] },
    reset() {
      seed = newSeed(); st = fresh(); st.jar.samp = P.samp; st.jar.dose = P.dose; shown = NaN; holdD = 0; cmv.set([0, 0.02, 0]); X.clearRows();
      X.result(null); paintTank(); placeDisk(); paintCuv(); paintJars(); drawJar(); drawNeph(); setChart();
    },
    onParam(k) { onP(k); },
    onAction(k, down) {
      if (k === "down" || k === "up") { holdD = down ? (k === "down" ? 1 : -1) : 0; if (down) st.sec.dir = holdD; return; }
      if (k === "meas") measure(); else if (k === "cal") calib(); else if (k === "jar") jarStart(); else if (k === "mark") markZ();
      else if (k === "res") summary();
    },
    tick(dt) {
      dt = clamp(dt || 0, 0, 0.05); cmv.upd(dt);
      const J = st.jar;
      if (J.run) {
        const r = J.t < 1 ? 0.67 : J.t < 16 ? 3.75 : 6; J.t = Math.min(TEND, J.t + r * dt);
        if (J.t >= TEND) { J.run = 0; X.step(3); X.note("Жар тест дууслаа — жар бүрийн тунгалаг хэсгийг хэмж"); } dirty = true;
      }
      particles(dt);
      if (holdD) { const s = st.sec, v = 0.08 + 0.12 * s.z; s.z = clamp(s.z + holdD * v * dt, 0, ZMAX); placeDisk(); }
      if (beamT > 0) {
        beamT -= dt; const n = cuvNTU(P.cuv), on = beamT > 0 ? 1 : 0; beamM.opacity = 0.55 * on;
        scatM.opacity = on * clamp(0.04 + 0.12 * Math.log10(1 + n), 0, 0.55); transM.opacity = on * 0.55 * Math.exp(-n / 400);
      }
      if (dirty && g8(dt)) { dirty = false; paintJars(); drawJar(); paintCuv(); if (P.cv === "set") setChart(); }
      if (mvT > 0) mvT -= dt;
    },
    read() {
      const k = P.cuv, s = st.sec, v = vis(s.z, T0()), sdM = s.z1 > 0 && s.z2 > 0 ? (s.z1 + s.z2) / 2 : NaN, J = st.jar;
      return [["Кюветэд", CUV.find((c) => c[0] === k)[1]], ["Нефелометрийн заалт", Number.isFinite(shown) ? nf(shown, shown < 10 ? 2 : 1) : "—", "NTU"],
        ["Калибровк", st.fit[2] >= 0 ? `${st.cal.length} цэг, R² = ${st.fit[2].toFixed(4)}` : `хийгдээгүй (${st.cal.length} стандарт)`],
        ["Дискийн гүн", nf(s.z, 2), "м"], ["Диск", s.z <= 0.001 ? "гадаргуу дээр" : visTxt(v)], ["Секкийн гүн (z₁+z₂)/2", Number.isFinite(sdM) ? nf(sdM, 2) : "—", "м"],
        ["Жар тест", J.t <= 0 && !J.run ? "эхлээгүй" : J.t >= TEND ? "дууссан (46 мин)" : `${Math.floor(J.t)} мин`],
        ["Түүхий дээж", st.raw >= 0 ? nf(st.raw, 2) : "—", "NTU"]];
    },
    busy: () => st.jar.run === 1 || holdD !== 0 || cmv.busy,
    snap: () => ({ seed, n: st.n, cal: st.cal.map((q) => q.slice()), fit: st.fit.slice(), raw: st.raw, mj: st.mj.slice(), jar: { ...st.jar }, sec: { ...st.sec },
      shown: Number.isFinite(shown) ? shown : -1 }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = int(s.seed, 1, 4294967295, seed); st = fresh(); st.n = int(s.n, 0, 1e6, 0);
      st.cal = arr(s.cal, 8).filter((q) => Array.isArray(q) && STD[q[2]] != null).map((q) => [STD[q[2]], num(q[1], -1e4, 1e5, 0), q[2]]);
      const f = arr(s.fit, 3); st.fit = [num(f[0], -1e4, 1e4, 0), num(f[1], -1e5, 1e5, 0), num(f[2], -1, 1, -1)];
      if (!(st.fit[0] > 1e-6) || st.fit[2] < 0) st.fit = [0, 0, -1]; // налуу ≤ 0 эсвэл тоо биш → калибровкгүй төлөв (toNTU тэгд хуваахгүй)
      const rw = num(s.raw, -1, 1e4, -1); st.raw = rw >= 0 ? rw : -1;
      st.mj = [0, 1, 2, 3].map((j) => num(arr(s.mj, 4)[j], -1, 1e4, -1));
      const J = s.jar && typeof s.jar === "object" ? s.jar : {};
      st.jar = { t: num(J.t, 0, TEND, 0), run: J.run === 1 ? 1 : 0, dose: oneOf(J.dose, Object.keys(DOS), "a"), samp: oneOf(J.samp, S.map((q) => q[0]), "river") };
      const c = s.sec && typeof s.sec === "object" ? s.sec : {};
      st.sec = { z: num(c.z, 0, ZMAX, 0), z1: num(c.z1, -1, ZMAX, -1), z2: num(c.z2, -1, ZMAX, -1), dir: c.dir === -1 ? -1 : c.dir === 1 ? 1 : 0 };
      const sh = num(s.shown, -1, 1e5, -1); shown = sh >= 0 ? sh : NaN; holdD = 0; beamT = 0; cmv.set([0, 0.02, 0]);
      paintTank(); placeDisk(); paintCuv(); paintJars(); drawJar(); drawNeph(); setChart();
    },
    dispose() {},
  };
  return I;
};

/* ======================= ec — цахилгаан дамжуулалт: усны төрлүүд, температурын нөхөлт α, ионы төрөл ба Λ ======================= */
// Ионы хязгааргүй шингэрүүлэлтийн эквивалент дамжуулалт λ°, См·см²/экв (25 °C, лавлах хүснэгт) ба эквивалент масс, г/экв
const ION = { Ca: ["Ca²⁺", 59.5, 20.04, 2, "#f59e0b"], Mg: ["Mg²⁺", 53.0, 12.15, 2, "#84cc16"], Na: ["Na⁺", 50.1, 22.99, 1, "#a855f7"], K: ["K⁺", 73.5, 39.10, 1, "#ec4899"],
  H: ["H⁺", 349.8, 1.008, 1, "#ef4444"], HCO3: ["HCO₃⁻", 44.5, 61.02, -1, "#60a5fa"], SO4: ["SO₄²⁻", 80.0, 48.03, -2, "#eab308"], Cl: ["Cl⁻", 76.3, 35.45, -1, "#10b981"],
  NO3: ["NO₃⁻", 71.4, 62.0, -1, "#3b82f6"], OH: ["OH⁻", 198.6, 17.01, -1, "#22d3ee"], Ac: ["CH₃COO⁻", 40.9, 59.04, -1, "#94a3b8"], N0: ["молекул", 0, 1, 0, "#d1d5db"] };
// усны ионы найрлага, мг/л (сургалтын утга)
const WAT = { tap: { Ca: 42, Mg: 11, Na: 16, K: 2, HCO3: 160, SO4: 28, Cl: 18, NO3: 5 }, river: { Ca: 30, Mg: 7, Na: 9, K: 1.8, HCO3: 115, SO4: 14, Cl: 6, NO3: 2 },
  mineral: { Ca: 120, Mg: 45, Na: 280, K: 12, HCO3: 1100, SO4: 120, Cl: 90, NO3: 2 }, salt: { Ca: 300, Mg: 1100, Na: 9500, K: 450, HCO3: 600, SO4: 4200, Cl: 14500, NO3: 0 } };
function ecIons(w) { // → {ideal: Σ мг-экв·λ°, I, ec: f·ideal}, f = 1/(1 + 0.42√I) — идэвхжлийн ойролцоо засвар (сургалтын)
  let id = 0, I = 0;
  for (const [k, mg] of Object.entries(w)) {
    if (!ION[k]) continue; const [, lam, eq, z] = ION[k], meq = mg / eq; id += meq * lam; I += 0.5 * (meq / Math.abs(z) / 1000) * z * z;
  }
  return { ideal: id, I, ec: id / (1 + 0.42 * Math.sqrt(I)) };
}

M.ec = (X) => {
  const P = X.p;
  // [түлхүүр, нэр, богино, өнгө, төрөл w|s, EC₂₅ (мкСм/см) эсвэл null (ионоос), α %/°C, ионы бүрэлдэхүүн [[ион, хувь], …]]
  const S = [["dist", "Цэвэршүүлсэн (нэрмэл) ус", "Нэрмэл", "#eef7fc", "w", 1.1, 4.6, [["H", 1], ["HCO3", 1], ["N0", 8]]],
    ["tap", "Цоргоны ус", "Цорго", "#e3f2fb", "w", null, 1.91, null], ["river", "Голын ус", "Гол", "#d4e9dc", "w", null, 1.9, null],
    ["mineral", "Эрдэст ундны ус", "Эрдэст", "#e8f3f0", "w", null, 1.95, null],
    ["salt", "Давстай нуурын ус", "Нуур", "#dce9e4", "w", null, 1.82, null], ["unk", "Үл мэдэгдэх ус X", "X", "#e2ece6", "w", null, 1.93, null],
    ["HCl", "0.01 М HCl", "HCl", "#f5f9ff", "s", 4120, 1.58, [["H", 1], ["Cl", 1]]], ["NaOH", "0.01 М NaOH", "NaOH", "#f5f9ff", "s", 2380, 1.81, [["Na", 1], ["OH", 1]]],
    ["KCl", "0.01 М KCl (шалгах стандарт)", "KCl", "#f5f9ff", "s", 1413, 1.88, [["K", 1], ["Cl", 1]]], ["NaCl", "0.01 М NaCl", "NaCl", "#f5f9ff", "s", 1185, 2.12, [["Na", 1], ["Cl", 1]]],
    ["KNO3", "0.01 М KNO₃", "KNO₃", "#f5f9ff", "s", 1328, 1.93, [["K", 1], ["NO3", 1]]], ["CaCl2", "0.01 М CaCl₂", "CaCl₂", "#f5f9ff", "s", 2312, 2.0, [["Ca", 1], ["Cl", 2]]],
    ["MgSO4", "0.01 М MgSO₄", "MgSO₄", "#f5f9ff", "s", 1448, 2.25, [["Mg", 1], ["SO4", 1]]], ["HAc", "0.01 М CH₃COOH (сул хүчил)", "CH₃COOH", "#f5f9ff", "s", 162, 1.65, [["H", 1], ["Ac", 1], ["N0", 22]]],
    ["suc", "0.01 М сахароз (электролит биш)", "Сахароз", "#f5f9ff", "s", 1.2, 4.6, [["N0", 1]]]];
  const NS = S.length, idx = (k) => Math.max(0, S.findIndex((s) => s[0] === k));
  let seed = newSeed(), st = null;
  const fresh = () => ({ n: 0, ts: 25, K: 1, ser: S.map(() => []), rec: S.map(() => -1), ratc: S.map(() => -1) });
  // эсийн жинхэнэ тогтмол (электрод хуучирч, бохирдсон) — seed-ээс 0.94…1.06 см⁻¹; хэмжигч K-г (анх 1.000) ашиглан κ = G·K харуулна
  const kTrue = () => 1 + 0.12 * (ur(seed, 77) - 0.5);
  const comp = (i) => {
    const k = S[i][0];
    if (k === "unk") { const f = 0.6 + 5 * ur(seed, 1), w = {}; for (const [q, v] of Object.entries(WAT.tap)) w[q] = v * f * (0.85 + 0.3 * ur(seed, q.length + 3)); return w; } return WAT[k] || null;
  };
  const ec25 = (i) => { const s = S[i]; if (s[5] != null) return s[5]; return ecIons(comp(i)).ec; };
  const ecT = (i, T) => ec25(i) * (1 + S[i][6] / 100 * (T - 25) + 4e-5 * (T - 25) ** 2);
  const disp = (i, T, k) => {
    const raw = (ecT(i, T) * (1 + 0.004 * gs(seed, 300 + k)) + 0.03 * gs(seed, 900 + k)) * st.K / kTrue();
    return P.atc ? raw / (1 + +P.alpha / 100 * (T - 25)) : raw;
  };
  const unitF = (v) => (v >= 2000 ? [nf(v / 1000, v >= 20000 ? 1 : 2), "мСм/см"] : [nf(v, v >= 100 ? 0 : v >= 10 ? 1 : 2), "мкСм/см"]);
  function alphaFit(i) {
    const pts = st.ser[i]; if (pts.length < 3 || new Set(pts.map((q) => Math.round(q[0]))).size < 3) return null; const f = X.linfit(pts);
    if (!f) return null; const e25 = f.a * 25 + f.b; return { a: 100 * f.a / e25, e25, r2: f.r2 };
  }
  const cur = () => idx(P.samp);

  /* ---- 3D ---- */
  const BX = -0.5, BZ = 0.5;
  const bath = X.add(X.box(2.3, 1.05, 1.7, X.glass()), BX, 0, BZ); bath.renderOrder = 2; X.tag(bath, "Термостат ванн (5–40 °C)");
  X.add(X.rbox(2.5, 0.12, 1.9, 0.04, "#334155", { r: 0.5 }), BX, 0, BZ);
  const bwM = own(X, "#7dd3fc", { op: 0.22, r: 0.1 }), bw = X.add(X.box(2.2, 0.85, 1.6, bwM), BX, 0.12, BZ); bw.renderOrder = 1;
  const coilM = own(X, "#3f1d1d", { e: "#ff3b1f", r: 0.5 }); coilM.emissiveIntensity = 0;
  const coil = X.add(X.tube([[-0.9, 0.2, -0.6], [-0.9, 0.2, 0.6], [-0.75, 0.2, 0.6], [-0.75, 0.2, -0.6]], 0.03, coilM), BX, 0, BZ);
  const ice = imesh(X, new T.BoxGeometry(1, 1, 1), own(X, "#f0f9ff", { op: 0.8, r: 0.1 }), 8);
  const bscr = X.screen(1.5, 0.32, { px: 340, bg: "#0d1f18" }); X.add(bscr.mesh, BX, 0.55, BZ + 0.86); X.tag(bscr.mesh, "Термостатын дэлгэц");
  const bk = X.vessel("beaker", { r: 0.42, h: 1.15, color: "#e3f2fb", op: 0.2, level: 0.7 }); X.add(bk.g, BX + 0.3, 0.12, BZ);
  X.tag(bk.g, "Хэмжих аяга (дээж)");
  const th = new T.Group(); X.add(th, BX + 0.55, 0.3, BZ - 0.2); th.add(X.cyl(0.03, 0.03, 1.6, X.glass()));
  const thC = X.cyl(0.014, 0.014, 1, "#dc2626"); thC.position.y = 0.05; th.add(thC);
  th.add(X.sphere(0.04, "#dc2626")); X.tag(th, "Термометр (дээжийн температур)");
  const meter = X.device({ w: 2.2, h: 1.3, d: 1.4, color: "#eef2f7", label: "EC-метр", screen: { w: 1.75, h: 0.62, y: 0.88, px: 340 }, knobs: [[-0.6, 0.3], [0.6, 0.3]] });
  X.add(meter.g, -3.6, 0, -0.4, 0.2); X.tag(meter.g, "Цахилгаан дамжуулалт хэмжигч (эсийн тогтмол 1.0 см⁻¹, ATC)");
  const el = electrode(X, "ec"); X.g.add(el); X.tag(el, "Дамжуулалтын эс (2 цагираг Pt)"); const mv = mover(el), cab = cable(X);
  const rin = X.vessel("beaker", { r: 0.3, h: 0.8, color: "#e0f2fe", op: 0.15, level: 0.6 }); X.add(rin.g, -2.2, 0, 1.4);
  X.tag(rin.g, "Нэрмэл ус — эсийг зайлах"); washBottle(X, -2.9, 1.9);
  // тавиур: усны лонх (доод), 0.01 М уусмал (дээд)
  X.add(X.box(5.6, 0.08, 0.7, "#cbd5e1"), -0.3, 0, -2.6); X.add(X.box(5.6, 0.08, 0.7, "#cbd5e1"), -0.3, 1.25, -2.6);
  [-3.05, 2.45].forEach((x) => X.add(X.box(0.08, 2.4, 0.7, "#94a3b8"), x, 0, -2.6));
  S.forEach((s, i) => { const w = s[4] === "w", j = w ? i : i - 6, n = w ? 6 : 9, x = -0.3 + (j - (n - 1) / 2) * (w ? 0.85 : 0.6);
    const b = X.bottle({ r: w ? 0.24 : 0.2, h: w ? 0.8 : 0.62, color: w ? "#bae6fd" : "#e2e8f0", label: s[2], cap: w ? "#0369a1" : "#334155" });
    X.add(b, x, w ? 0.08 : 1.33, -2.6); X.tag(b, `${s[1]} — дарж сонгох`, () => { X.setParam("samp", s[0]); onP("samp"); }); });
  // ионы цонх
  const IWX = 3.85, IWY = 0.95, IWZ = 0.35, IWW = 2.5, IWH = 1.4, IWD = 0.9;
  const iw = new T.Group(); X.add(iw, IWX, IWY, IWZ);
  const ibox = X.box(IWW, IWH, IWD, X.glass()); ibox.renderOrder = 2; iw.add(ibox);
  X.tag(ibox, "Ионы цонх: хувьсах гүйдэлд ионууд электрод руу ээлжлэн шилжинэ (томруулсан загвар)");
  const plM = [own(X, "#93c5fd", { m: 0.8, r: 0.3, e: "#2563eb" }), own(X, "#fca5a5", { m: 0.8, r: 0.3, e: "#dc2626" })];
  const pl = [-1, 1].map((sg, k) => {
    const b = X.box(0.05, IWH - 0.1, IWD - 0.1, plM[k]); b.position.set(sg * (IWW / 2 - 0.08), 0.05, 0); iw.add(b); return b;
  });
  [-1, 1].forEach((sg) => X.add(X.cyl(0.05, 0.05, IWY, "#64748b"), IWX + sg * 1.0, 0, IWZ));
  const leg = X.screen(IWW, 0.62, { px: 640, bg: "#ffffff" }); X.add(leg.mesh, IWX, IWY + IWH + 0.36, IWZ - 0.05);
  const NI = isLow() ? 54 : 96, ionIM = imesh(X, new T.SphereGeometry(1, 10, 8), own(X, "#ffffff", { r: 0.35 }), NI, iw, "#d1d5db");
  const IP = Array.from({ length: NI }, (_, k) => ({ x: (ur(51, k) - 0.5) * (IWW - 0.3), y: (ur(53, k) - 0.5) * (IWH - 0.25), z: (ur(57, k) - 0.5) * (IWD - 0.25), sp: "N0", ph: ur(59, k) * TAU }));
  X.label("Термостат + EC эс", [BX, 1.9, BZ]); X.label("Ионы цонх", [IWX, IWY + IWH + 0.85, IWZ]);

  /* ---- үйл явдал ---- */
  let shownV = NaN, sa = { a: 0, b: 0, t: 1 }, dirtyL = true, dirtyS = true;
  const g8 = gate(8), POS = [BX + 0.3, 0.2, BZ], RIN = [-2.2, 0.12, 1.4], UP = 1.9;
  function hop(to, cb) { const p = el.position; mv.path([[p.x, UP, p.z, 0.3], [to[0], UP, to[2], 0.6], [to[0], to[1], to[2], 0.3]], cb); }
  function assignIons() {
    const i = cur(), s = S[i]; let mixL = s[7];
    if (!mixL) { const w = comp(i); mixL = Object.entries(w).filter(([, v]) => v > 0).map(([k, mg]) => [k, mg / ION[k][2] / Math.abs(ION[k][3])]); }
    const tot = mixL.reduce((a, q) => a + q[1], 0), e = ec25(i), nOn = clamp(Math.round(NI * (0.18 + 0.82 * Math.log10(1 + e) / Math.log10(1 + 60000))), 6, NI);
    let k = 0; for (const [sp, w] of mixL) { const n = Math.round(nOn * w / tot); for (let q = 0; q < n && k < nOn; q++) IP[k++].sp = sp; }
    for (; k < NI; k++) IP[k].sp = k < nOn ? mixL[0][0] : "";
    IP.forEach((p, q) => { if (p.sp) ionIM.setColorAt(q, X.col(ION[p.sp][4])); }); U(ionIM); dirtyL = true;
  }
  function ionsTick(dt, t) {
    const E = Math.sin(t * TAU * 0.6); plM[0].emissiveIntensity = E > 0 ? 0.6 * E : 0; plM[1].emissiveIntensity = E < 0 ? -0.6 * E : 0;
    const hx = IWW / 2 - 0.2, hy = IWH / 2 - 0.12, hz = IWD / 2 - 0.12;
    IP.forEach((p, q) => {
      if (!p.sp) { hide(ionIM, q); return; } const [, lam, , z] = ION[p.sp], r = p.sp === "H" ? 0.035 : p.sp === "N0" ? 0.045 : 0.05 + 0.012 * Math.abs(z);
      p.ph += dt * 3; p.x += (Math.sign(z) * E * lam / 350 * 0.9 + 0.05 * Math.sin(p.ph * 1.3)) * dt; p.y += 0.06 * Math.cos(p.ph) * dt;
      p.z += 0.05 * Math.sin(p.ph * 0.7) * dt;
      if (p.x > hx) p.x = hx; if (p.x < -hx) p.x = -hx; if (Math.abs(p.y) > hy) p.y = Math.sign(p.y) * hy;
      if (Math.abs(p.z) > hz) p.z = Math.sign(p.z) * hz;
      put(ionIM, q, p.x, p.y + IWH / 2, p.z, r);
    });
    U(ionIM);
  }
  function drawLegend() {
    const i = cur(), s = S[i]; let mixL = s[7]; if (!mixL) mixL = Object.keys(comp(i)).map((k) => [k, 1]);
    leg.set((c, W, H) => { c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, H); txt(c, `${s[2]}: ион ба λ°, См·см²/экв (25 °C)`, 16, 22, { f: F(20, 800) });
      mixL.slice(0, 8).forEach(([k], j) => { const [n, lam, , z, col] = ION[k], x = 18 + (j % 4) * 155, y = 62 + Math.floor(j / 4) * 40; c.fillStyle = col; c.beginPath(); c.arc(x + 9, y, 9, 0, TAU);
        c.fill();
        txt(c, z ? `${n} ${lam}` : `${n} (цэнэггүй)`, x + 24, y, { f: F(17, 700) }); }); });
  }
  function drawMeter() {
    const [v, u] = unitF(shownV);
    meter.scr.set([`${Number.isFinite(shownV) ? v : "----"} ${u}`, `${nf(st.ts, 1)} °C ${P.atc ? `ATC ${nf(+P.alpha, 2)}%` : "ATC —"}`]);
  }
  function drawBath() { bscr.set([`Т: ${nf(+P.T, 1)} °C · дээж ${nf(st.ts, 1)} °C`]); }
  function paint() {
    const i = cur(), T0 = +P.T; bk.setColor(S[i][3], S[i][4] === "w" ? 0.28 : 0.15);
    coilM.emissiveIntensity = T0 > 26 ? clamp((T0 - 25) / 15, 0, 1) * 1.8 : 0;
    for (let k = 0; k < 8; k++) { if (T0 < 15) put(ice, k, BX - 0.75 + 0.2 * (k % 4), 0.9, BZ - 0.45 + 0.3 * Math.floor(k / 4) + 0.05 * (k % 2), 0.14, 0.12, 0.14); else hide(ice, k); } U(ice);
  }
  function setChart() {
    const cv = P.cv, i = cur(); X.bars(null);
    if (cv === "lam") {
      X.chartCfg({ x: "0.01 М уусмал", y: "Λ, См·см²/моль", type: "line", series: [{ n: "Λ" }], xr: null, yr: null, fit: false, lines: [] });
      X.bars(S.map((s, j) => [s[2], st.rec[j], j]).filter((q) => S[q[2]][4] === "s" && q[1] >= 0).map((q) => [q[0], +(q[1] / 10).toFixed(1), q[0] === "HCl" || q[0] === "NaOH" ? "#dc2626" : "#2563eb"]));
      return;
    }
    if (cv === "wat") {
      X.chartCfg({ x: "Усны дээж", y: "lg EC₂₅ (мкСм/см)", type: "line", series: [{ n: "lg EC" }], xr: null, yr: [0, 5], fit: false, lines: [{ y: Math.log10(1500), n: "1500", c: "#e11d48" }] });
      X.bars(S.map((s, j) => [s[2], st.rec[j], j]).filter((q) => S[q[2]][4] === "w" && q[1] > 0).map((q) => [q[0], +Math.log10(q[1]).toFixed(2), "#0891b2"]));
      return;
    }
    X.chartCfg({ x: "Температур, °C", y: `EC (нөхөлтгүй), мкСм/см — ${S[i][2]}`, type: "scatter", series: [{ n: "EC(T)" }], xr: [0, 45], yr: null, fit: true,
      lines: [{ x: 25, n: "25 °C", c: "#64748b" }] });
    X.plotSet(0, st.ser[i]);
  }
  function measure() {
    const i = cur(); if (mv.busy) mv.set(POS); const T0 = st.ts, k = st.n++, v = disp(i, T0, k), atc = !!P.atc; shownV = v; sa = { a: 0, b: v, t: 0 };
    if (!atc && st.ser[i].length < 12) st.ser[i].push([+T0.toFixed(2), +v.toPrecision(5)]);
    if (atc || Math.abs(T0 - 25) < 0.3) { st.rec[i] = +v.toPrecision(5); if (atc) st.ratc[i] = +(+P.alpha).toFixed(2); }
    const e25 = atc || Math.abs(T0 - 25) < 0.3 ? v : NaN, lam = S[i][4] === "s" && Number.isFinite(e25) ? ` · Λ = ${nf(e25 / 10, 1)} См·см²/моль` : "";
    X.row([S[i][1], +T0.toFixed(1), atc ? `${nf(+P.alpha, 2)} %/°C` : "унтраалттай", unitF(v).join(" ") + (atc ? "" : " (T-д)"), Number.isFinite(e25) ? unitF(e25).join(" ") + lam : "—"]);
    const wN = S.filter((s, j) => s[4] === "w" && j < 5 && st.rec[j] > 0).length; if (wN >= 4) X.step(1); if (alphaFit(i)) X.step(2);
    if (atc && Math.abs(T0 - 25) >= 5) X.step(3); setChart();
  }
  // KCl 0.01 М (25 °C-т 1413 мкСм/см)-аар эсийн тогтмолыг тохируулах: K_шинэ = K·1413 / заалт₂₅
  function calibrate() {
    const i = cur(); if (S[i][0] !== "KCl") { X.note("Калибровкийн стандарт — 0.01 М KCl-ийг сонго", true); return; }
    const T0 = st.ts, atc = !!P.atc; if (!atc && Math.abs(T0 - 25) >= 0.3) { X.note("Стандартыг 25.0 °C-т хэмж, эсвэл ATC-г асаа", true); return; }
    if (mv.busy) mv.set(POS); const k = st.n++, v = disp(i, T0, k), K0 = st.K; st.K = clamp(K0 * 1413 / v, 0.8, 1.2); shownV = 1413;
    sa = { a: v, b: 1413, t: 0 };
    X.row(["Калибровк: 0.01 М KCl", +T0.toFixed(1), atc ? `${nf(+P.alpha, 2)} %/°C` : "унтраалттай", `${unitF(v).join(" ")} → 1413 мкСм/см`,
      `K: ${nf(K0, 3)} → ${nf(st.K, 3)} см⁻¹`]);
    X.note(`Эсийн тогтмол K = ${nf(st.K, 3)} см⁻¹ — өмнөх хэмжилтүүд ${nf(100 * (K0 / st.K - 1), 1)} %-иар хазайсан байв`); X.step(0); dirtyS = true;
  }
  function useAlpha() {
    const f = alphaFit(cur()); if (!f) { X.note("α тооцохын тулд ATC-г унтрааж ≥ 3 өөр температурт хэмж", true); return; }
    const a = clamp(Math.round(f.a / 0.05) * 0.05, 1, 5); X.setParam("alpha", +a.toFixed(2)); X.setParam("atc", true); onP("atc");
    X.note(`α = ${nf(f.a, 2)} %/°C (R² = ${f.r2.toFixed(4)}), EC₂₅ = ${unitF(f.e25).join(" ")} — нөхөлтөд оруулав`); X.step(3);
  }
  function summary() {
    const wN = [0, 1, 2, 3, 4].filter((j) => st.rec[j] > 0), fits = S.map((s, j) => [alphaFit(j), j]).filter((q) => q[0]);
    const fOk = fits.some(([f, j]) => Math.abs(f.a - S[j][6]) <= 0.25), atcOk = S.some((s, j) => st.ratc[j] >= 0 && Math.abs(st.ratc[j] - s[6]) <= 0.2 && Math.abs(st.rec[j] - ec25(j)) <= 0.03 * ec25(j));
    const sol = S.map((s, j) => j).filter((j) => S[j][4] === "s" && st.rec[j] > 0), has = (k) => st.rec[idx(k)] > 0;
    const ord = has("HCl") && has("NaCl") && st.rec[idx("HCl")] > 2.5 * st.rec[idx("NaCl")], sl = st.rec[idx("salt")], tds = sl > 0 ? 0.62 * sl : NaN;
    const ions = ["tap", "river", "mineral", "salt"].map((k) => {
      const j = idx(k), e = ecIons(WAT[k]);
      return `${S[j][2]}: Σcλ° ${grp(e.ideal)} → ${grp(e.ec)} мкСм/см${st.rec[j] > 0 ? ` (хэмжсэн ${grp(st.rec[j])})` : ""}`;
    });
    const v = verdict("Усны цахилгаан дамжуулалт", [
      [wN.length >= 4, 20, `Усны дээж (25 °C-т шилжүүлсэн): ${wN.map((j) => `${S[j][2]} ${unitF(st.rec[j]).join(" ")}`).join(", ") || "—"}`],
      [Math.abs(st.K - kTrue()) <= 0.015, 10, `Эсийн тогтмолыг KCl 1413 мкСм/см-ээр калибровклосон: K = ${nf(st.K, 3)} (жинхэнэ ${nf(kTrue(), 3)}) см⁻¹`],
      [fOk, 20, `Температурын коэффициент: ${fits.map(([f, j]) => `${S[j][2]} α = ${nf(f.a, 2)} (≈ ${S[j][6]})`).join(", ") || "≥ 3 температурт хэмжээгүй"} %/°C`],
      [atcOk, 15, "ATC-д зөв α (±0.2) оруулж, 25 °C-ээс өөр температурт EC₂₅-ыг ±3 %-ийн нарийвчлалтай хэмжсэн"],
      [sol.length >= 4 && (has("HAc") || has("suc")), 15, `0.01 М уусмал: ${sol.map((j) => `${S[j][2]} ${nf(st.rec[j] / 10, 0)}`).join(", ") || "—"} См·см²/моль (сул/электролит биш багтсан эсэх)`],
      [ord, 10, "H⁺ (ба OH⁻)-ийн хөдөлгөөн их: Λ(HCl) > 2.5·Λ(NaCl) хэмжилтээр харагдсан"],
      [sl > 0, 10, `Давстай нуур: EC₂₅ ${sl > 0 ? unitF(sl).join(" ") : "—"} → TDS ≈ 0.62·EC ≈ ${Number.isFinite(tds) ? grp(tds) : "—"} мг/л (${tds > 10000 ? "давслаг" : tds > 1000 ? "шорвог" : "—"})`],
    ], `Ионы найрлагаас: ${ions.join("; ")}. Дулаан нэмэгдэхэд усны зуурамтгай чанар буурч ионы хөдөлгөөн ≈ 2 %/°C өснө.`);
    X.result(v.html); X.step(4);
  }
  function onP(k) {
    if (k === "samp") { paint(); assignIons(); hop(RIN, () => hop(POS)); shownV = NaN; sa.t = 1; drawMeter(); if (P.cv === "T") setChart(); }
    else if (k === "T") { paint(); drawBath(); } else if (k === "atc" || k === "alpha") drawMeter(); else if (k === "cv") setChart();
    dirtyS = true;
  }

  const I = {
    title: "Усны цахилгаан дамжуулалт: усны төрөл, температурын нөхөлт, ионы төрөл",
    goal: "Цэвэршүүлсэн, цоргоны, голын, эрдэст ус ба давстай нуурын <b>цахилгаан дамжуулалтыг (EC)</b> хэмжих; термостатаар температурыг өөрчилж <b>температурын коэффициент α</b>-г олж, " +
      "<b>25 °C-т нөхөлт</b> (ATC) хийх; ижил 0.01 М концентрацитай уусмалуудаар <b>ионы төрөл, цэнэг, хөдөлгөөнт чанар</b> дамжуулалтад хэрхэн нөлөөлөхийг харьцуулах.",
    kit: ["EC-метр, 2 цагирагт Pt эс (K = 1.0 см⁻¹), ATC", "Термостат ванн 5–40 °C, термометр 0.1 °C", "Усны дээж: нэрмэл, цорго, гол, эрдэст ус, давстай нуур, үл мэдэгдэх X",
      "0.01 М уусмал: HCl, NaOH, KCl (1413 мкСм/см стандарт), NaCl, KNO₃, CaCl₂, MgSO₄, CH₃COOH, сахароз", "Нэрмэл ус, угаагч сав, 150 мл аяга",
        "Усны ионы найрлага, α — сургалтын утга; уусмалын Λ — лавлах хүснэгтийн ойролцоо утга"],
    theory: "<p><b>Хувийн цахилгаан дамжуулалт</b> κ = K<sub>эс</sub>/R (См/см). Уусмалд гүйдлийг ион зөөнө: κ ≈ Σ c<sub>i</sub>|z<sub>i</sub>|λ<sub>i</sub> (c — экв/см³). " +
      "Ионы хязгааргүй шингэрүүлэлтийн λ° (См·см²/экв): H⁺ 349.8, OH⁻ 198.6, K⁺ 73.5, Cl⁻ 76.3, Na⁺ 50.1, HCO₃⁻ 44.5, ½Ca²⁺ 59.5, ½SO₄²⁻ 80.0 — H⁺, OH⁻ нь протоны «реле» механизмаар маш хөдөлгөөнтэй. " +
      "Эсийн тогтмол электрод бохирдох, хуучрахад өөрчлөгддөг тул 0.01 М KCl (25 °C-т 1413 мкСм/см)-аар K = 1413/G-г тогтооно. Моляр дамжуулалт Λ = κ/c; сул электролитод (CH₃COOH) иончлолын зэрэг α " +
        "бага тул Λ бага, сахароз ион үүсгэхгүй.</p>" +
      "<p><b>Температурын нөхөлт</b>: EC<sub>T</sub> = EC<sub>25</sub>[1 + α(T − 25)], байгалийн усанд α ≈ 1.9–2.0 %/°C. Нөхөлтгүйгээр 3+ температурт хэмжиж EC(T) шулууны налуу b ба 25 °C-ийн утгаас α " +
        "= b/EC<sub>25</sub>·100 %. " +
      "Хэмжигч ATC-ээр EC<sub>25</sub> = EC<sub>T</sub>/[1 + α(T − 25)] гэж харуулна.</p>" +
      "<p><b>Усны ангилал</b> (ойролцоо): нэрмэл &lt; 5, цэнгэг гадаргын ус 50–800, ундны ус ≤ 1500–2500 мкСм/см, далайн ус ≈ 53 мСм/см. TDS (мг/л) ≈ k·EC<sub>25</sub>, k ≈ 0.55–0.75.</p>",
    safety: "HCl, NaOH 0.01 М — бага ч гэлээ нүдэнд цочроох тул хамгаалах шил зүү, асгарсныг усаар угаа. Термостатын халаагч, ванны усыг цахилгаан залгууртай ойр бүү асга. " +
      "Эсийг дээж хооронд нэрмэл усаар зайлж, давстай нуурын дараа сайн угаа — үлдэгдэл давс дараагийн хэмжилтийг ихэсгэнэ. Pt цагирагийг хуруугаар бүү хүр.",
    steps: ["0.01 М KCl-ийг 25 °C-т хэмжиж эсийн тогтмолыг калибровкло (1413 мкСм/см)", "Нэрмэл, цорго, гол, эрдэст ус, давстай нуурыг 25 °C-т (эсвэл ATC-тэй) хэмж",
      "ATC-г унтрааж нэг дээжийг ≥ 3 температурт хэмж, EC(T)-ээс α-г ол", "α-г ATC-д оруулж 25 °C-ээс өөр температурт EC₂₅-ыг шалга", "0.01 М уусмалуудыг хэмжиж Λ-г харьцуулж дүгнэ"],
    params: [
      { k: "samp", n: "Дээж / уусмал", opts: S.map((s) => [s[0], s[1]]), v: "tap" },
      { k: "T", n: "Термостатын температур", u: "°C", min: 5, max: 40, step: 0.5, v: 25 },
      { k: "atc", n: "Температурын нөхөлт (ATC)", bool: true, v: false },
      { k: "alpha", n: "ATC коэффициент α", u: "%/°C", min: 1, max: 5, step: 0.05, v: 2 },
      { k: "cv", n: "График", opts: [["T", "EC ↔ температур (нөхөлтгүй)"], ["lam", "Моляр дамжуулалт Λ (0.01 М)"], ["wat", "Усны EC₂₅ (lg)"]], v: "T" },
    ],
    actions: [{ k: "cal", n: "Калибровк (KCl 1413)", icon: "tag" }, { k: "meas", n: "Хэмжих, бүртгэх", icon: "search", pri: true }, { k: "alpha", n: "α тооцож ATC-д оруулах", icon: "zap" },
      { k: "res", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Температур, °C", y: "EC, мкСм/см", type: "scatter", series: [{ n: "EC(T)" }], fit: true },
    cols: ["Дээж", "T, °C", "ATC", "Заалт", "EC₂₅ / Λ"],
    view: { pos: [0, 7.0, 15.0], target: [0, 1.4, -0.5] },
    reset() {
      seed = newSeed(); st = fresh(); st.ts = +P.T; shownV = NaN; sa.t = 1; mv.set(POS); X.clearRows(); X.result(null); paint(); assignIons();
      drawMeter(); drawBath(); setChart();
    },
    onParam(k) { onP(k); },
    onAction(k) {
      if (k === "cal") calibrate(); else if (k === "meas") measure(); else if (k === "alpha") useAlpha(); else if (k === "res") summary();
    },
    tick(dt, t) {
      dt = clamp(dt || 0, 0, 0.05); mv.upd(dt); const p = el.position; cab.set([p.x, p.y + 1.72, p.z], [-2.7, 0.95, -0.0], 0.55);
      const T0 = +P.T;
      if (st.ts !== T0) { st.ts += (T0 - st.ts) * (1 - Math.exp(-dt / 1.2)); if (Math.abs(st.ts - T0) < 0.02) st.ts = T0; dirtyS = true; }
      thC.scale.y = Math.max(0.02, 1.4 * st.ts / 50); ionsTick(dt, t || 0);
      if (sa.t < 1) { sa.t = Math.min(1, sa.t + dt / 1.2); shownV = lerp(sa.a, sa.b, 1 - (1 - sa.t) ** 3); dirtyS = true; }
      if (dirtyS && g8(dt)) { dirtyS = false; drawMeter(); drawBath(); }
      if (dirtyL) { dirtyL = false; drawLegend(); }
    },
    read() {
      const i = cur(), f = alphaFit(i), [v, u] = unitF(shownV);
      return [["Дээж", S[i][1]], ["Эсийн тогтмол K", nf(st.K, 3), "см⁻¹"], ["Дээжийн температур", nf(st.ts, 1), "°C"],
        ["EC-метрийн заалт", Number.isFinite(shownV) ? v : "—", u + (P.atc ? " (25 °C)" : " (T-д)")],
        ["Цуваа (нөхөлтгүй)", `${st.ser[i].length} цэг`], ["Тооцсон α", f ? nf(f.a, 2) : "—", "%/°C"], ["EC₂₅ (шулуунаас)", f ? unitF(f.e25).join(" ") : "—"],
        ["Моляр дамжуулалт Λ", S[i][4] === "s" && st.rec[i] > 0 ? nf(st.rec[i] / 10, 1) : "—", "См·см²/моль"], ["TDS ≈ 0.62·EC₂₅", st.rec[i] > 0 && S[i][4] === "w" ? grp(0.62 * st.rec[i]) : "—", "мг/л"]];
    },
    busy: () => mv.busy || Math.abs(st.ts - +P.T) > 0.05,
    snap: () => ({ seed, n: st.n, ts: st.ts, K: st.K, ser: st.ser.map((a) => a.map((q) => q.slice())), rec: st.rec.slice(), ratc: st.ratc.slice(), shown: Number.isFinite(shownV) ? shownV : -1 }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = int(s.seed, 1, 4294967295, seed); st = fresh(); st.n = int(s.n, 0, 1e6, 0); st.ts = num(s.ts, 0, 50, +P.T); st.K = num(s.K, 0.8, 1.2, 1);
      arr(s.ser, NS).forEach((a, i) => { st.ser[i] = arr(a, 12).filter((q) => Array.isArray(q)).map((q) => [num(q[0], 0, 50, 25), num(q[1], 0, 2e5, 0)]); });
      st.rec = S.map((_, i) => num(arr(s.rec, NS)[i], -1, 2e5, -1)); st.ratc = S.map((_, i) => num(arr(s.ratc, NS)[i], -1, 5, -1));
      const sh = num(s.shown, -1, 2e5, -1); shownV = sh >= 0 ? sh : NaN; sa.t = 1; mv.set(POS); paint(); assignIons(); drawMeter(); drawBath();
      setChart();
    },
    dispose() {},
  };
  return I;
};

/* ======================= tds — эрдэсжилт: 180 °C-ийн жинлэлтийн арга, EC-ээс тооцох k, мг-экв баланс, ангилал ======================= */
M.tds = (X) => {
  const P = X.p;
  // [түлхүүр, нэр, богино, өнгө, найрлага мг/л (Si — SiO₂)] — сургалтын утга
  const S = [["tap", "Цоргоны ус", "Цорго", "#e3f2fb", { ...WAT.tap, Si: 12 }],
    ["ger", "Гүний худаг (гэр хороолол)", "Худаг", "#e6efe9", { Ca: 105, Mg: 38, Na: 165, K: 6, HCO3: 420, SO4: 160, Cl: 140, NO3: 70, Si: 18 }],
    ["gobi", "Говийн худаг (шорвог)", "Говь", "#e8eadf", { Ca: 180, Mg: 120, Na: 880, K: 15, HCO3: 380, SO4: 1250, Cl: 900, NO3: 20, Si: 15 }],
    ["mineral", "Рашаан (эрдэст) ус", "Рашаан", "#e3efec", { ...WAT.mineral, Si: 40 }],
    ["salt", "Давстай нуур", "Нуур", "#dce9e4", { ...WAT.salt, Si: 5 }], ["unk", "Үл мэдэгдэх дээж X", "X", "#e4ebe5", null]];
  const KEYS = ["Ca", "Mg", "Na", "K", "HCO3", "SO4", "Cl", "NO3"], NS = S.length, VOL = [5, 10, 25, 50, 100, 200];
  const CLS = [[0, 1000, "цэнгэг"], [1000, 10000, "шорвог"], [10000, 35000, "давслаг"], [35000, 1e9, "давсны уусмал (рапа)"]],
    cls = (t) => (Number.isFinite(t) && t >= 0 ? CLS.find((c) => t >= c[0] && t < c[1])[2] : "—");
  let seed = newSeed(), st = null;
  const fresh = () => ({ stg: 0, m0: -1, V: 0, ev: 0, evp: 0, dry: 0, job: 0, jt: 0, loc: "filt", w: [], ec: -1, ion: 0, n: 0, res: S.map(() => -1) });
  const si = () => Math.max(0, S.findIndex((s) => s[0] === P.samp));
  function comp(i, rep) { // rep — лабораторийн тайланд (үл мэдэгдэх дээжид нэг ионы алдаа байж болно)
    if (S[i][4]) return S[i][4];
    const base = [S[1][4], S[2][4], S[3][4]][Math.floor(ur(seed, 1) * 3)], f = 0.5 + 1.5 * ur(seed, 2), w = {};
    for (const [k, v] of Object.entries(base)) w[k] = +(v * f).toFixed(1);
    if (rep) { const k = KEYS[Math.floor(ur(seed, 3) * 8)]; w[k] = +(w[k] * (ur(seed, 4) < 0.5 ? 0.82 : 1.18)).toFixed(1); }
    return w;
  }
  const tdsTrue = (i) => { const w = comp(i); return KEYS.reduce((a, k) => a + (w[k] || 0), 0) - 0.5083 * w.HCO3 + (w.Si || 0); };
  const dish0 = () => 42 + 10 * ur(seed, 5); // хоосон аяга, г
  const resMg = () => tdsTrue(si()) * st.V / 1000;
  const wet = (k) => {
    const r = resMg(), w0 = 0.6 + 1.0 * ur(seed, 6) + 0.004 * r + 0.02 * Math.max(0, r - 200); return k <= 0 ? 8 + 0.08 * r : w0 * 0.25 ** (k - 1);
  };
  function balance(i) {
    const w = comp(i, true); let c = 0, a = 0; KEYS.forEach((k) => { const m = (w[k] || 0) / ION[k][2]; if (ION[k][3] > 0) c += m; else a += m; });
    return { c, a, e: 100 * (c - a) / (c + a), w };
  }
  const tdsMeas = () => {
    const ws = st.w.filter((q) => q[0] >= 1); if (st.m0 < 0 || !ws.length || st.V <= 0) return NaN;
    return (ws[ws.length - 1][1] - st.m0) * 1e6 / st.V;
  };
  const constOk = () => {
    const ws = st.w.filter((q) => q[0] >= 1); if (ws.length < 2) return false; const a = ws[ws.length - 1], b = ws[ws.length - 2];
    return a[0] > b[0] && Math.abs(a[1] - b[1]) <= 0.0005;
  };

  /* ---- 3D ---- */
  const LOC = { filt: [-4.6, 0.02, 1.0], steam: [-2.6, 1.02, 0.7], oven: [-0.35, 0.68, 0.25], desic: [2.05, 0.42, 0.5], bal: [4.35, 0.55, 0.3] };
  // аяга (шаазан)
  const dish = new T.Group(); X.g.add(dish);
  dish.add(X.lathe([[0, 0], [0.26, 0], [0.38, 0.06], [0.45, 0.17], [0.48, 0.21], [0.46, 0.22], [0.43, 0.18], [0.36, 0.08], [0.25, 0.03], [0, 0.03]], "#f8fafc", { r: 0.25 }));
  const liqM = own(X, "#bfdbfe", { op: 0.6, r: 0.05 }), liq = new T.Mesh(new T.CylinderGeometry(1, 0.62, 1, 28), liqM); dish.add(liq);
  const crustM = own(X, "#f5f5f0", { r: 0.95 }), crust = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 24), crustM); dish.add(crust);
  X.tag(dish, "Ууршуулах шаазан аяга (100 мл)");
  const dmv = mover(dish);
  // шүүлт + пипетк
  X.add(X.bottle({ r: 0.3, h: 1.0, color: "#bae6fd", label: "Дээж", cap: "#0369a1" }), -5.5, 0, 0.0);
  const fl = X.vessel("flask", { r: 0.42, h: 1.0, color: "#dbeafe", op: 0.3, level: 0.25 }); X.add(fl.g, -4.6, 0, -0.6);
  X.tag(fl.g, "Шүүлтийн колба (шилэн утаслаг шүүр 1.5 мкм)");
  X.add(X.lathe([[0.04, 0], [0.04, 0.3], [0.36, 0.7], [0.38, 0.72]], X.glass(), { seg: 24 }), -4.6, 0.9, -0.6);
  const pip = X.add(X.cyl(0.03, 0.03, 1.5, X.glass()), -4.1, 0.3, 0.9); pip.rotation.z = 0.3; X.tag(pip, "Мэдээжийн эзлэхүүнт пипетк");
  // усан халаагуур (уур)
  const sb = X.hotplate({ color: "#f1f5f9" }); X.add(sb.g, -2.6, 0, 0.7); sb.g.scale.setScalar(0.62); X.tag(sb.g, "Усан (уурын) халаагуур");
  X.add(X.cyl(0.5, 0.5, 0.55, "#cbd5e1", { m: 0.6, r: 0.3 }), -2.6, 0.42, 0.7); X.add(X.cyl(0.5, 0.5, 0.05, "#94a3b8", { m: 0.6 }), -2.6, 0.97, 0.7);
  const NST = isLow() ? 12 : 24, stIM = imesh(X, new T.SphereGeometry(1, 8, 6), own(X, "#ffffff", { op: 0.35, r: 1 }), NST),
    STP = Array.from({ length: NST }, (_, k) => ({ y: ur(61, k), a: ur(67, k) * TAU, r: 0.1 + 0.25 * ur(71, k) }));
  // хатаах шүүгээ
  const OX = -0.35, OZ = 0.25, ovC = "#e5e7eb";
  [[0, 0, 0, 2.0, 0.3, 1.5], [0, 1.65, 0, 2.0, 0.25, 1.5], [-0.94, 0.3, 0, 0.12, 1.35, 1.5], [0.94, 0.3, 0, 0.12, 1.35, 1.5], [0, 0.3, -0.7, 2.0, 1.35, 0.1]].forEach(([x, y, z, w, h, d]) =>
    X.add(X.box(w, h, d, ovC, { r: 0.45 }), OX + x, y, OZ + z));
  X.add(X.box(1.76, 0.02, 1.3, "#9ca3af", { m: 0.7 }), OX, 0.66, OZ); const door = X.add(X.box(1.9, 1.35, 0.04, X.glass()), OX, 0.3, OZ + 0.76);
  door.renderOrder = 2;
  const ovGlowM = own(X, "#3f1d1d", { e: "#f97316" }); ovGlowM.emissiveIntensity = 0; X.add(X.box(1.5, 0.03, 1.0, ovGlowM), OX, 0.34, OZ);
  const oscr = X.screen(0.9, 0.2, { px: 240, bg: "#0d1f18" }); X.add(oscr.mesh, OX, 1.77, OZ + 0.76); X.tag(door, "Хатаах шүүгээ 180 ± 2 °C");
  // эксикатор
  const DX = 2.05, DZ = 0.5;
  const des = X.add(X.lathe([[0, 0], [0.62, 0], [0.7, 0.12], [0.72, 0.4], [0.68, 0.42], [0.62, 0.42]], X.glass(), { seg: 32 }), DX, 0, DZ);
  des.renderOrder = 2;
  X.add(X.cyl(0.6, 0.6, 0.18, "#3b82f6", { r: 0.9 }), DX, 0.02, DZ); X.add(X.cyl(0.62, 0.62, 0.03, "#e5e7eb", { op: 0.8 }), DX, 0.38, DZ);
  const lid = X.add(X.lathe([[0.74, 0], [0.7, 0.18], [0.4, 0.34], [0.1, 0.38], [0.1, 0.48], [0, 0.48]], X.glass(), { seg: 32 }), DX, 0.42, DZ);
  lid.renderOrder = 2;
  X.tag(des, "Эксикатор (силикагель) — хөргөх, чийг шингээхгүй"); const lmv = mover(lid);
  // аналитик жин
  const BLX = 4.35, BLZ = 0.4, bal = X.device({ w: 1.7, h: 0.5, d: 1.9, color: "#f1f5f9", label: "", screen: { w: 1.2, h: 0.26, y: 0.32, px: 300 }, knobs: [] });
  X.add(bal.g, BLX, 0, BLZ); X.add(X.cyl(0.42, 0.42, 0.04, "#cbd5e1", { m: 0.8, r: 0.2 }), BLX, 0.5, BLZ - 0.1);
  X.add(X.cyl(0.05, 0.05, 0.02, "#94a3b8"), BLX, 0.48, BLZ - 0.1);
  const shield = X.add(X.box(1.55, 1.35, 1.45, X.glass()), BLX, 0.52, BLZ - 0.2); shield.renderOrder = 2;
  X.tag(bal.g, "Аналитик жин 0.1 мг, салхины хаалттай");
  // Коллинзын багана (катион ↔ анион, мг-экв/л)
  const CX = 0.9, CZ = -2.6, cIM = imesh(X, new T.BoxGeometry(1, 1, 1), own(X, "#ffffff", { r: 0.5 }), 8, null, "#94a3b8");
  KEYS.forEach((k, j) => cIM.setColorAt(j, X.col(ION[k][4])));
  X.add(X.box(2.2, 0.05, 0.9, "#e2e8f0"), CX, 0, CZ); const cb = X.screen(2.6, 0.5, { px: 520, bg: "#ffffff" }); X.add(cb.mesh, CX, 2.85, CZ);
  const bd = board(X, 3.2, 1.7, 0.9); X.add(bd.g, -3.6, 0, -2.55, 0.12); X.tag(bd.scr.mesh, "Жинлэлтийн тэмдэглэл");
  X.label("Жинлэлтийн арга: 180 °C", [OX, 2.25, OZ]); X.label("Катион ↔ анион", [CX, 3.35, CZ]);

  /* ---- үйл явдал ---- */
  let shown = 0, dirty = true; const g6 = gate(6);
  const stgTxt = () => (st.job ? (st.jt < 2.5 ? "хатааж байна (180 °C, 1 ц)" : "эксикаторт хөргөж байна") : st.ev ? "ууршуулж байна" :
    ["хоосон аяга (180 °C-т хатаасан)", "m₀ жинлэсэн", `${st.V} мл дээж аяганд`, st.dry ? `хатаасан ×${st.dry}` : "ууршсан (хатаагаагүй)"][st.stg]);
  function go(loc) {
    const p = dish.position, t = LOC[loc]; st.loc = loc;
    dmv.path([[p.x, Math.max(p.y, 1.9), p.z, 0.35], [t[0], 1.9, t[2], 0.7], [t[0], t[1], t[2], 0.35]]);
  }
  function paintDish() {
    const lv = st.stg === 2 ? Math.min(1, st.V / 100) * (1 - st.evp) : 0; liq.visible = lv > 0.005;
    liq.scale.set(0.42 * (0.7 + 0.3 * lv), Math.max(0.01, 0.16 * lv), 0.42 * (0.7 + 0.3 * lv)); liq.position.y = 0.03 + 0.08 * lv;
    const r = st.stg === 3 || (st.stg === 2 && st.evp > 0.6) ? resMg() : 0; crust.visible = r > 0;
    const s = clamp(0.12 + 0.05 * Math.cbrt(r), 0.12, 0.42);
    crust.scale.set(s, 0.004 + 0.0004 * Math.cbrt(r), s); crust.position.y = 0.031; crustM.color.copy(X.col(st.dry ? "#f5f5f0" : "#e5e7eb"));
  }
  const fmtG = (g) => (g >= 0 ? g.toFixed(4) + " г" : "—");
  function drawBal() { bal.scr.set([st.loc === "bal" ? fmtG(shown) : "0.0000 г"]); }
  function drawBoard() {
    bd.scr.set((c, W, H) => {
      c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, H); txt(c, `${S[si()][1]} · V = ${st.V || "—"} мл`, 24, 32, { f: F(30, 800) });
      txt(c, `m₀ (хоосон аяга) = ${st.m0 >= 0 ? st.m0.toFixed(4) + " г" : "—"}`, 24, 84, { f: F(28, 700) });
      st.w.slice(-6).forEach((q, k) => txt(c, `${q[0] ? `хатаалт ${q[0]}` : "хатаагаагүй"}: ${q[1].toFixed(4)} г  (Δ ${((q[1] - st.m0) * 1000).toFixed(1)} мг)`, 24, 134 + k * 44,
        { f: F(26, 600), c: "#334155" }));
      const t = tdsMeas();
      txt(c, Number.isFinite(t) ? `TDS = ${grp(t)} мг/л · ${cls(t)}${constOk() ? " · тогтмол жин ✓" : ""}` : "TDS = —", 24, H - 34, { f: F(28, 800), c: "#065f46" });
    });
  }
  function drawCollins() {
    const b = balance(si()), sc = 2.2 / Math.max(1e-6, Math.max(b.c, b.a)); let yc = 0, ya = 0;
    KEYS.forEach((k, j) => { const m = st.ion ? (b.w[k] || 0) / ION[k][2] : 0, h = m * sc, an = ION[k][3] < 0;
      if (h < 1e-4) { hide(cIM, j); return; } put(cIM, j, CX + (an ? 0.45 : -0.45), (an ? ya : yc) + 0.05, CZ, 0.7, h, 0.7); if (an) ya += h;
      else yc += h; });
    U(cIM);
    cb.set((c, W, H) => { c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, H); if (!st.ion) {
      txt(c, "«Ионы шинжилгээ» хийгдээгүй", W / 2, H / 2, { f: F(24, 700), a: "center", c: "#64748b" }); return;
    }
      txt(c, `Σкат ${nf(b.c, 2)} · Σан ${nf(b.a, 2)} мг-экв/л`, W / 2, 26, { f: F(24, 800), a: "center" });
      txt(c, `баланс ${nf(b.e, 1)} % ${Math.abs(b.e) <= 5 ? "✓" : "✗ (> ±5 %)"}`, W / 2, 66, { f: F(24, 800), a: "center", c: Math.abs(b.e) <= 5 ? "#15803d" : "#b91c1c" });
      });
  }
  function setChart() {
    const cv = P.cv; X.bars(null);
    if (cv === "mass") {
      X.chartCfg({ x: "Жинлэлт №", y: "m − m₀, мг", type: "both", series: [{ n: "Аяга + үлдэгдэл" }], xr: null, yr: null, lines: [] });
      X.plotSet(0, st.m0 >= 0 ? st.w.map((q, k) => [k + 1, +((q[1] - st.m0) * 1000).toFixed(2)]) : []); return;
    }
    if (cv === "cls") { X.chartCfg({ x: "Дээж (жинлэлтээр)", y: "lg TDS, мг/л", type: "line", series: [{ n: "lg TDS" }], xr: null, yr: [1, 5],
      lines: [{ y: 3, n: "1 г/л — шорвог", c: "#f59e0b" }, { y: 4, n: "10 г/л — давслаг", c: "#e11d48" }] });
      X.bars(S.map((s, i) => [s[2], st.res[i]]).filter((q) => q[1] > 0).map((q) => [q[0], +Math.log10(q[1]).toFixed(2), q[1] >= 10000 ? "#e11d48" : q[1] >= 1000 ? "#f59e0b" : "#0891b2"]));
      return; }
    X.chartCfg({ x: "Ион", y: "мг-экв/л", type: "line", series: [{ n: "мг-экв/л" }], xr: null, yr: null, lines: [] });
    if (st.ion) { const b = balance(si()); X.bars(KEYS.map((k) => [ION[k][0], +((b.w[k] || 0) / ION[k][2]).toFixed(2), ION[k][4]])); } else X.bars([]);
  }
  function weigh() {
    if (st.job || st.ev) { X.note("Аяга хатаагч/халаагуур дээр байна — дуусахыг хүлээ", true); return; }
    if (st.stg === 2) { X.note("Шингэнтэй аягыг аналитик жинд тавихгүй — эхлээд ууршуул", true); return; }
    const m = dish0() + (st.stg === 3 ? (resMg() + wet(st.dry)) / 1000 : 0) + 0.00005 * gs(seed, 400 + st.n++), g = +m.toFixed(4); go("bal");
    shown = g;
    if (st.stg <= 1) { st.m0 = g; st.stg = 1; X.row(["Жинлэх", "хоосон аяга", g, "г", "m₀ (180 °C-т хатааж, эксикаторт хөргөсөн)"]); X.step(0); }
    else { if (st.w.length < 12) st.w.push([st.dry, g]); const d = (g - st.m0) * 1000, ws = st.w.filter((q) => q[0] >= 1), prev = ws.length >= 2 ? ws[ws.length - 2][1] : NaN;
      X.row(["Жинлэх", st.dry ? `${st.dry}-р хатаалтын дараа` : "хатаагаагүй", g, "г",
        `үлдэгдэл ${nf(d, 1)} мг${Number.isFinite(prev) && st.dry >= 2 ? `; өмнөхөөс Δ ${nf((g - prev) * 1000, 2)} мг ${Math.abs(g - prev) <= 0.0005 ? "≤ 0.5 ✓" : "> 0.5"}` : ""}`]);
      if (constOk()) { const t = tdsMeas(); st.res[si()] = Math.round(t); X.step(3); X.note(`Тогтмол жин: TDS = ${grp(t)} мг/л (${cls(t)})`); } }
    dirty = true; setChart();
  }
  function addSample() {
    if (st.m0 < 0) { X.note("Эхлээд хоосон аягыг жинлэж m₀-ийг ол", true); return; }
    if (st.stg >= 2) { X.note("Аяганд дээж аль хэдийн байна — «Эхнээс» эсвэл өөр дээж сонго", true); return; }
    st.V = +P.V; st.stg = 2; st.evp = 0; go("filt"); const r = resMg();
    X.row(["Шүүж, пипеткээр", S[si()][1], st.V, "мл", `хүлээгдэх үлдэгдэл ≈ ${nf(r, 0)} мг ${r >= 2.5 && r <= 200 ? "(2.5–200 мг ✓)" : "(2.5–200 мг-ийн гадна — эзлэхүүнээ өөрчил)"}`]);
    X.step(1); dirty = true;
  }
  function evap() {
    if (st.stg !== 2) { X.note(st.stg < 2 ? "Аяганд дээж хийгээгүй" : "Аль хэдийн ууршсан", true); return; } if (st.ev) return; st.ev = 1;
    go("steam");
  }
  function dry() { if (st.stg !== 3) { X.note("Эхлээд дээжийг ууршуул", true); return; } if (st.job) return; st.job = 1; st.jt = 0; go("oven"); }
  function ecMeas() { const i = si(), e = ecIons(comp(i)).ec * (1 + 0.006 * gs(seed, 800 + st.n++)); st.ec = Math.round(e); const t = tdsMeas();
    X.row(["EC₂₅", S[i][1], st.ec, "мкСм/см", Number.isFinite(t) ? `k = TDS/EC = ${nf(t / st.ec, 2)}` : "TDS-ээ жинлэлтээр олсны дараа k-г тооцно"]);
    dirty = true; }
  function ions() { st.ion = 1; const b = balance(si()), w = b.w, tc = KEYS.reduce((a, k) => a + (w[k] || 0), 0) - 0.5083 * w.HCO3 + (w.Si || 0);
    X.row(["Ионы шинжилгээ", S[si()][1], +b.e.toFixed(1), "% баланс", `Σкат ${nf(b.c, 2)}, Σан ${nf(b.a, 2)} мг-экв/л; TDS(тооцоо) = Σ − 0.5083·HCO₃⁻ + SiO₂ = ${grp(tc)} мг/л`]);
    X.step(4); drawCollins(); setChart(); dirty = true; }
  function summary() {
    const i = si(), t = tdsMeas(), tt = tdsTrue(i), r = st.V > 0 ? resMg() : 0, k = Number.isFinite(t) && st.ec > 0 ? t / st.ec : NaN, b = balance(i);
    const v = verdict("Усны эрдэсжилт", [
      [st.m0 >= 0, 10, `Хоосон аягыг дээж хийхээс өмнө жинлэсэн (m₀ = ${st.m0 >= 0 ? st.m0.toFixed(4) : "—"} г)`],
      [st.V > 0 && r >= 2.5 && r <= 200, 10, `Үлдэгдэл ${nf(r, 1)} мг (2.5–200 мг байх ёстой) — V = ${st.V || "—"} мл`],
      [constOk(), 20, "Тогтмол жин: дараалсан хоёр хатаалтын зөрүү ≤ 0.5 мг"],
      [Number.isFinite(t) && Math.abs(t - tt) <= 0.05 * tt, 20, `TDS (180 °C) = ${grp(t)} мг/л (жинхэнэ ≈ ${grp(tt)}, ±5 %)`],
      [Number.isFinite(k) && k >= 0.45 && k <= 0.85, 10, `EC₂₅ ${st.ec > 0 ? grp(st.ec) : "—"} мкСм/см → k = ${nf(k, 2)} (0.45–0.85)`],
      [st.ion === 1, 15, `Катион–анион баланс ${st.ion ? nf(b.e, 1) + " %" : "тооцоогүй"}${st.ion ? (Math.abs(b.e) <= 5 ? " — найдвартай" : " — ±5 %-аас их: шинжилгээг давтах") : ""}`],
      [Number.isFinite(t) && cls(t) === cls(tt), 15, `Ангилал: ${cls(t)} (жинхэнэ: ${cls(tt)})`],
    ], "180 °C-т окклюдлогдсон ус ихэнх нь гарч, HCO₃⁻ нь CO₃²⁻ болон CO₂ + H₂O алдагдана (0.4917 үлдэнэ). Ангилал (ерөнхий): &lt; 1 г/л цэнгэг, 1–10 шорвог, 10–35 давслаг, &gt; 35 давсны уусмал.");
    X.result(v.html); X.step(5);
  }
  function onP(k) {
    if (k === "samp") { const keep = st.res.slice(); st = fresh(); st.res = keep; dmv.set(LOC.filt); lid.position.y = 0.42; shown = 0; X.result(null); drawCollins(); setChart();
      } if (k === "cv") setChart();
    dirty = true;
  }

  const I = {
    title: "Усны эрдэсжилт: 180 °C-ийн жинлэлтийн арга, EC, мг-экв баланс",
    goal: "Ууссан бодисын нийт хэмжээг (<b>TDS</b>) шүүсэн дээжийг <b>180 °C-т ууршуулж, тогтмол жин хүртэл хатааж жинлэх</b> аргаар тодорхойлох; <b>цахилгаан дамжуулалтаас</b> TDS-ийг тооцох k = " +
      "TDS/EC итгэлцүүрийг олох; " +
      "<b>катион–анионы мг-экв баланс</b>-аар шинжилгээний найдвартай байдлыг шалгаж, усыг цэнгэг, шорвог, давслаг гэж ангилах.",
    kit: ["Аналитик жин 0.1 мг, салхины хаалт", "Шаазан ууршуулах аяга 100 мл", "Шилэн утаслаг шүүр 1.5 мкм, вакуум колба", "Пипетк 5–200 мл", "Усан (уурын) халаагуур", "Хатаах шүүгээ 180 ± 2 °C",
      "Эксикатор (силикагель)",
      "EC-метр", "Ионы шинжилгээний үр дүн (Ca, Mg, Na, K, HCO₃, SO₄, Cl, NO₃) — сургалтын утга"],
    theory: "<p><b>Жинлэлтийн арга:</b> TDS (мг/л) = (m<sub>1</sub> − m<sub>0</sub>)·10⁶ / V (m — г, V — мл). Үлдэгдэл 2.5–200 мг байхаар V-г сонгоно: бага бол жингийн алдаа, их бол давсны царцдас ус " +
      "барьж («окклюз»), тогтмол жинд хүрэхгүй. " +
      "Хатаах → эксикаторт хөргөх → жинлэх мөчлөгийг дараалсан хоёр жин ≤ 0.5 мг зөрөх хүртэл давтана.</p>" +
      "<p><b>Тооцоолсон TDS</b> = Σ ион − 0.5083·HCO₃⁻ + SiO₂: 180 °C-т 2HCO₃⁻ → CO₃²⁻ + CO₂↑ + H₂O↑ тул HCO₃⁻-ийн 0.4917 хувь л үлдэнэ. <b>EC-ээс:</b> TDS ≈ k·EC<sub>25</sub>, k ≈ 0.55–0.75 (ионы " +
        "найрлагаас хамаарна).</p>" +
      "<p><b>мг-экв</b> = мг/л ÷ эквивалент масс (Ca²⁺ 20.04, Mg²⁺ 12.15, Na⁺ 22.99, K⁺ 39.10, HCO₃⁻ 61.02, SO₄²⁻ 48.03, Cl⁻ 35.45, NO₃⁻ 62.00). Цахилгаан саармаг байдлаас Σкатион = Σанион; " +
      "баланс E = (Σк − Σа)/(Σк + Σа)·100 %, |E| ≤ 5 % бол шинжилгээ найдвартай. Коллинзын багана: хоёр баганын өндөр тэнцүү байх ёстой.</p>",
    safety: "180 °C-ийн шүүгээнээс аягыг зөвхөн хавчаар, дулаан тусгаарлах бээлийгээр ав; халуун аягыг жинд шууд тавихгүй (дулааны урсгал жинг «хөнгөн» харуулна) — эксикаторт өрөөний температур хүртэл " +
      "хөргө. " +
      "Эксикаторын тагийг хажуу тийш нь гулсуулж нээ. Давстай нуурын дээжийн царцдас хурц ирмэгтэй, аягыг хүчлээр угаахдаа хамгаалах шил зүү.",
    steps: ["Хатаасан хоосон аягыг жинлэж m₀-ийг ол", "Дээжийг шүүж, үлдэгдэл 2.5–200 мг байх эзлэхүүнийг пипеткээр аяганд хий", "Усан халаагуур дээр ууршуул",
      "180 °C-т хатааж, эксикаторт хөргөж жинл — тогтмол жин (Δ ≤ 0.5 мг) хүртэл давт", "EC хэмжиж k-г ол, ионы шинжилгээгээр мг-экв балансыг шалга", "TDS-ээр усыг ангилж дүгнэ"],
    params: [
      { k: "samp", n: "Дээж", opts: S.map((s) => [s[0], s[1]]), v: "tap" },
      { k: "V", n: "Дээжийн эзлэхүүн", opts: VOL.map((v) => [String(v), v + " мл"]), v: "100" },
      { k: "cv", n: "График", opts: [["ion", "Ионууд, мг-экв/л"], ["mass", "Жинлэлтийн цуваа"], ["cls", "TDS ангилал (lg)"]], v: "mass" },
    ],
    actions: [{ k: "weigh", n: "Жинлэх", icon: "search", pri: true }, { k: "add", n: "Шүүж, пипеткээр хийх", icon: "drop" }, { k: "evap", n: "Ууршуулах", icon: "fire" },
      { k: "dry", n: "Хатаах 180 °C → хөргөх", icon: "timer" }, { k: "ec", n: "EC хэмжих", icon: "bolt" }, { k: "ion", n: "Ионы шинжилгээ, баланс", icon: "flask" },
        { k: "res", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Жинлэлт №", y: "m − m₀, мг", type: "both", series: [{ n: "Аяга + үлдэгдэл" }] },
    cols: ["Үйлдэл", "Дээж / төлөв", "Утга", "Нэгж", "Тайлбар"],
    view: { pos: [0, 7.0, 14.8], target: [0, 1.3, -0.5] },
    reset() {
      seed = newSeed(); st = fresh(); shown = 0; oscr.set(["180 °C"]); dmv.set(LOC.filt); lmv.set([DX, 0.42, DZ]); X.clearRows(); X.result(null);
      paintDish(); drawCollins(); setChart(); dirty = true;
    },
    onParam(k) { onP(k); },
    onAction(k) {
      if (k === "weigh") weigh(); else if (k === "add") addSample(); else if (k === "evap") evap(); else if (k === "dry") dry();
      else if (k === "ec") ecMeas(); else if (k === "ion") ions(); else if (k === "res") summary();
    },
    tick(dt) {
      dt = clamp(dt || 0, 0, 0.05); dmv.upd(dt); lmv.upd(dt);
      if (st.ev && !dmv.busy) {
        st.evp = Math.min(1, st.evp + dt / 4);
        if (st.evp >= 1) { st.ev = 0; st.stg = 3; st.dry = 0; X.step(2); X.note("Ууршилт дууслаа — 180 °C-т хатаа"); } dirty = true;
      }
      if (st.job && !dmv.busy) { const a = st.jt; st.jt += dt;
        if (a < 2.5 && st.jt >= 2.5) { go("desic"); lmv.path([[DX + 0.9, 0.7, DZ, 0.3]]); } if (a < 4.2 && st.jt >= 4.2) lmv.path([[DX, 0.42, DZ, 0.3]]);
        if (st.jt >= 4.6) { st.job = 0; st.jt = 0; st.dry++; X.note(`Хатаалт ${st.dry}: 1 ц 180 °C → эксикаторт 30 мин хөргөв — одоо жинл`); } dirty = true;
        }
      const steam = st.ev && !dmv.busy;
      for (let k = 0; k < NST; k++) { const p = STP[k];
        if (steam) { p.y = (p.y + dt * 0.5) % 1; put(stIM, k, LOC.steam[0] + Math.cos(p.a) * p.r, 1.25 + p.y * 1.2, LOC.steam[2] + Math.sin(p.a) * p.r, 0.06 + 0.12 * p.y); } else hide(stIM, k); } U(stIM);
      sb.set(st.ev ? 0.8 : 0); ovGlowM.emissiveIntensity = 0.6 + 0.2 * Math.sin((st.jt || 0) * 4);
      if (dirty && g6(dt)) { dirty = false; paintDish(); drawBal(); drawBoard(); }
    },
    read() {
      const t = tdsMeas(), ws = st.w, last = ws.length ? ws[ws.length - 1][1] : NaN, b = balance(si());
      return [["Дээж", S[si()][1]], ["Төлөв", stgTxt()], ["Хоосон аяга m₀", st.m0 >= 0 ? st.m0.toFixed(4) : "—", "г"], ["Сүүлийн жин", Number.isFinite(last) ? last.toFixed(4) : "—", "г"],
        ["Үлдэгдэл", Number.isFinite(last) && st.m0 >= 0 ? nf((last - st.m0) * 1000, 1) : "—", "мг"], ["TDS (180 °C)", Number.isFinite(t) ? `${grp(t)} — ${cls(t)}` : "—", "мг/л"],
        ["EC₂₅ / k", st.ec > 0 ? `${grp(st.ec)} мкСм/см / ${Number.isFinite(t) ? nf(t / st.ec, 2) : "—"}` : "—"], ["Ионы баланс", st.ion ? nf(b.e, 1) : "—", "%"]];
    },
    busy: () => !!(st.ev || st.job || dmv.busy),
    snap: () => ({ seed, st: { ...st, w: st.w.map((q) => q.slice()), res: st.res.slice() }, shown }),
    load(s) {
      if (!s || typeof s !== "object") return; const q = s.st && typeof s.st === "object" ? s.st : {};
      seed = int(s.seed, 1, 4294967295, seed); st = fresh();
      Object.assign(st, { stg: int(q.stg, 0, 3, 0), m0: num(q.m0, -1, 100, -1), V: oneOf(+q.V, [0, ...VOL], 0), ev: q.ev === 1 ? 1 : 0, evp: num(q.evp, 0, 1, 0), dry: int(q.dry, 0, 50, 0),
        job: q.job === 1 ? 1 : 0,
        jt: num(q.jt, 0, 5, 0), loc: oneOf(q.loc, Object.keys(LOC), "filt"), ec: num(q.ec, -1, 2e5, -1), ion: q.ion === 1 ? 1 : 0, n: int(q.n, 0, 1e6, 0) });
      st.w = arr(q.w, 12).filter((x) => Array.isArray(x)).map((x) => [int(x[0], 0, 50, 0), num(x[1], 0, 100, 0)]);
      st.res = S.map((_, i) => num(arr(q.res, NS)[i], -1, 1e6, -1));
      shown = num(s.shown, 0, 100, 0); dmv.set(LOC[st.job && st.jt >= 2.5 ? "desic" : st.loc]); lmv.set([DX, 0.42, DZ]); paintDish(); drawCollins();
      setChart(); dirty = true;
    },
    dispose() {},
  };
  return I;
};

/* ======================= soil — хөрсний pH: H₂O ба 1 М KCl ханд (1:2.5), далд хүчиллэг, шохойжуулах хэрэгцээ, ургамал ======================= */
// ургамлын тохирох pH(H₂O) муж — ерөнхий агрономийн утга
const CROPS = [["Нэрс (жимс)", 4.2, 5.5], ["Төмс", 5.0, 6.5], ["Лууван", 5.5, 7.0], ["Улаан буудай", 6.0, 7.5], ["Байцаа", 6.0, 7.5], ["Арвай", 6.5, 8.0], ["Царгас (люцерн)", 6.5, 7.8],
  ["Чацаргана", 6.0, 8.5]];
M.soil = (X) => {
  const P = X.p;
  // [түлхүүр, нэр, богино, өнгө, pH(H₂O 1:2.5), ΔpH = pH(H₂O) − pH(KCl), солилцох хүчиллэг смоль(+)/кг, CaCO₃ %] — сургалтын утга
  const S = [["forest", "Ойн саарал хөрс (Хэнтий)", "Ой", "#5b4636", 5.45, 0.85, 2.4, 0], ["peat", "Хүлэрт намгийн хөрс", "Хүлэр", "#3b2f26", 4.7, 0.8, 6.0, 0],
    ["cher", "Хар шороон хөрс (Сэлэнгэ)", "Хар шороо", "#2e241d", 6.9, 0.55, 0.3, 0], ["chest", "Хүрэн хөрс (Төв, бэлчээр)", "Хүрэн", "#7a5a3a", 7.7, 0.5, 0, 1.5],
    ["gobi", "Говийн бор, шүлтлэг хөрс", "Говь", "#b8996a", 8.6, 0.4, 0, 6], ["mine", "Уурхайн овоолго (пирит)", "Овоолго", "#8a6b4a", 3.9, 0.65, 8.5, 0],
    ["unk", "Үл мэдэгдэх хөрс X", "X", "#6b5440", 0, 0, 0, 0]];
  const NS = S.length, RAT = { 1: "1:1", 2.5: "1:2.5", 5: "1:5" };
  let seed = newSeed(), st = null;
  const fresh = () => ({ stg: 0, si: 0, r: 2.5, shk: 0, run: 0, pw: -1, pk: -1, tv: -1, tt: 0, tr: 0, n: 0, res: S.map(() => [-1, -1, -1]), rat: [] });
  const si = () => Math.max(0, S.findIndex((s) => s[0] === P.samp));
  function soil(i) {
    if (i !== NS - 1) return S[i]; const p = 4.3 + 4.2 * ur(seed, 1), d = 0.4 + 0.5 * ur(seed, 2);
    return [0, 0, 0, 0, p, d, p < 5.6 ? (5.8 - p) * (2 + 2 * ur(seed, 3)) : p < 6.5 ? 0.3 * ur(seed, 4) : 0, p > 7.4 ? 3 : 0];
  }
  const pHw = (i, r) => soil(i)[4] + 0.12 * Math.log2(r / 2.5) * (soil(i)[7] > 0 ? 0.5 : 1), pHk = (i, r) => soil(i)[4] - soil(i)[5] + 0.04 * Math.log2(r / 2.5);
  const vExt = () => 10 * st.r, EAof = (v) => v * 0.01 * vExt(); // смоль(+)/кг = V(мл)·10⁻³·0.01 М·(V_ханд/10 мл)/0.01 кг·100
  const LR = (ea) => ea * 0.5 * 1e4 * (+P.depth / 100) * 1300 / 1e6 * 1.5;
  // т CaCO₃/га: 1 смоль(+)/кг = 0.5 г CaCO₃/кг, ρ = 1.3 г/см³, хээрийн итгэлцүүр 1.5
  function titrPH(v) { // KCl хандын 10 мл аликвот + 0.01 М NaOH — сул хүчил (Al³⁺ гидролиз) загвар
    const i = st.si, ea = soil(i)[6], Ca = Math.max(1e-6, ea * 4e-3 * 2.5 / st.r), H0 = 10 ** -pHk(i, st.r), Ka = Math.max(1e-9, H0 * H0 / Math.max(1e-9, Ca - H0));
    const vt = 10 + v, ct = Ca * 10 / vt, nb = 0.01 * v / vt; let lo = 0, hi = 14;
    for (let k = 0; k < 50; k++) { const m = (lo + hi) / 2, H = 10 ** -m; if (H + nb - ct * Ka / (Ka + H) - 1e-14 / H > 0) lo = m; else hi = m; } return (lo + hi) / 2;
  }
  const veq = () => soil(st.si)[6] / (0.01 * vExt());

  /* ---- 3D ---- */
  const TR = S.map((s, i) => [i < 4 ? -5.4 + 0.62 * i : -5.1 + 0.62 * (i - 4), i < 4 ? 1.2 : 0.45]);
  S.forEach((s, i) => { const [x, z] = TR[i]; X.add(X.box(0.52, 0.1, 0.52, "#e2e8f0"), x, 0, z); const m = X.add(X.box(0.44, 0.12, 0.44, s[3], { r: 0.95, flat: true }), x, 0.1, z);
    X.tag(m, `${s[1]} — дарж сонгох`, () => { X.setParam("samp", s[0]); onP("samp"); }); });
  const selM = own(X, "#22c55e", { e: "#22c55e", ei: 0.6, op: 0.7 }), sel = X.add(new T.Mesh(new T.RingGeometry(0.34, 0.4, 28), selM), 0, 0.01, 0);
  sel.rotation.x = -Math.PI / 2;
  const sv = X.add(X.cyl(0.36, 0.36, 0.14, "#94a3b8", { m: 0.6, open: true, side: 2 }), -5.3, 0, -0.5); X.tag(sv, "Шигшүүр 2 мм");
  X.add(X.cyl(0.35, 0.35, 0.01, "#475569", { m: 0.5 }), -5.3, 0.06, -0.5);
  const bl = X.device({ w: 1.2, h: 0.35, d: 1.2, color: "#f1f5f9", label: "", screen: { w: 0.8, h: 0.18, y: 0.22, px: 200 }, knobs: [] });
  X.add(bl.g, -2.7, 0, 1.15); X.tag(bl.g, "Техникийн жин 0.01 г");
  X.add(X.cyl(0.38, 0.38, 0.03, "#cbd5e1", { m: 0.8 }), -2.7, 0.35, 1.05); const boat = X.add(X.box(0.4, 0.05, 0.3, "#f8fafc"), -2.7, 0.38, 1.05);
  const pile = X.add(X.box(0.28, 0.05, 0.2, "#5b4636", { r: 0.95 }), -2.7, 0.43, 1.05); pile.visible = false;
  // сэгсрэгч + 2 ханд
  const SHX = -0.6, SHZ = 0.35; X.add(X.rbox(2.3, 0.42, 1.5, 0.06, "#e5e7eb", { r: 0.45 }), SHX, 0, SHZ); const plat = new T.Group();
  X.add(plat, SHX, 0.42, SHZ);
  plat.add(X.box(2.0, 0.06, 1.2, "#94a3b8", { m: 0.4 })); const rk = X.box(1.6, 0.5, 0.6, "#cbd5e1", { op: 0.55 }); rk.position.y = 0.06;
  plat.add(rk); X.tag(plat, "Хэвтээ сэгсрэгч (180 эрг/мин)");
  const tubes = [0, 1].map((k) => { const v = X.vessel("tube", { r: 0.22, h: 1.25, color: "#d6c7a8", op: 0.25, level: 0 }); v.g.position.set(k ? 0.45 : -0.45, 0.06, 0); plat.add(v.g);
    txtOn(X, v.g, k ? "KCl" : "H₂O", [0, 0.55, 0.25], 0.42); return v; });
  X.tag(tubes[0].g, "Ханд 1: 10 г хөрс + нэрмэл ус"); X.tag(tubes[1].g, "Ханд 2: 10 г хөрс + 1 М KCl");
  const sedM = own(X, "#5b4636", { r: 0.95 }), sed = [0, 1].map((k) => {
    const m = new T.Mesh(new T.CylinderGeometry(0.19, 0.19, 1, 20), sedM); m.position.set(k ? 0.45 : -0.45, 0.25, 0); plat.add(m); m.visible = false;
    return m;
  });
  X.add(X.bottle({ r: 0.26, h: 0.9, color: "#e2e8f0", label: "1 М KCl", cap: "#7c3aed" }), 0.8, 0, -1.2);
  X.add(X.bottle({ r: 0.26, h: 0.9, color: "#bae6fd", label: "H₂O", cap: "#0369a1" }), 0.1, 0, -1.3);
  // pH-метр
  const mt = X.device({ w: 2.0, h: 1.2, d: 1.3, color: "#eef2f7", label: "pH-метр", screen: { w: 1.55, h: 0.55, y: 0.82, px: 300 }, knobs: [[-0.55, 0.28], [0.55, 0.28]] });
  X.add(mt.g, 2.3, 0, -1.6, -0.15); X.tag(mt.g, "pH-метр (калибровклосон, 25 °C)");
  const el = electrode(X, "ph"); X.g.add(el); X.tag(el, "Шилэн pH электрод"); const mv = mover(el), cab = cable(X);
  const wash = X.vessel("beaker", { r: 0.3, h: 0.8, color: "#e0f2fe", op: 0.15, level: 0.6 }); X.add(wash.g, 1.6, 0, 1.1);
  X.tag(wash.g, "Нэрмэл ус — электрод зайлах");
  // титрлэлт: 10 мл KCl хандын аликвот + 0.01 М NaOH, фенолфталеин
  const TX = 4.4, TZ = 0.4; X.add(X.rbox(1.6, 0.12, 1.4, 0.04, "#2b3340"), TX, 0, TZ - 0.2);
  X.add(X.cyl(0.05, 0.05, 4.3, "#c7ccd4", { m: 0.85 }), TX, 0, TZ - 0.8);
  const arm = X.add(X.cyl(0.03, 0.03, 0.8, "#c7ccd4", { m: 0.85 }), TX, 3.7, TZ - 0.8); arm.rotation.x = Math.PI / 2;
  const bur = X.vessel("burette", { r: 0.07, h: 2.5, color: "#f1f5f9", op: 0.35, level: 1, marks: 50, every: 10, markLabels: (i) => 50 - i });
  X.add(bur.g, TX, 1.3, TZ); X.tag(bur.g, "Бюретка — 0.01 М NaOH");
  const fk = X.vessel("flask", { r: 0.45, h: 1.0, color: "#f5f0e6", op: 0.3, level: 0.18 }); X.add(fk.g, TX, 0.12, TZ);
  X.tag(fk.g, "KCl хандын 10 мл аликвот + фенолфталеин");
  const drops = dropPool(X, 6, "#f1f5f9");
  const bd = board(X, 3.6, 1.4, 1.0); X.add(bd.g, -2.3, 0, -2.6, 0.1); X.tag(bd.scr.mesh, "Ургамлын тохирох pH-ийн самбар");
  X.label("H₂O ба KCl ханд (1:2.5)", [SHX, 2.0, SHZ]); X.label("Далд хүчиллэг: NaOH", [TX, 4.15, TZ]);
  const POS = [[SHX - 0.45, 1.0, SHZ], [SHX + 0.45, 1.0, SHZ]], WP = [1.6, 0.12, 1.1], UP = 2.15;
  const hop = (to, cb) => { const p = el.position; mv.path([[p.x, UP, p.z, 0.3], [to[0], UP, to[2], 0.6], [to[0], to[1], to[2], 0.3]], cb); };

  /* ---- үйл явдал ---- */
  let shown = NaN, sa = { a: 7, b: 7, t: 1 }, ph = 0, dAcc = 0, dirtyB = true;
  const g6 = gate(6), g8 = gate(8);
  function drawMeter() { mt.scr.set([`pH ${Number.isFinite(shown) ? shown.toFixed(2) : "--.--"}`, "25.0 °C  CAL ✓"]); }
  function drawBoard() {
    const i = st.si, r = st.res[i];
    bd.scr.set((c, W, H) => {
      c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, H);
      const x0 = 250, x1 = W - 30, XP = (p) => x0 + (x1 - x0) * (clamp(p, 3, 10) - 3) / 7, rh = (H - 96) / CROPS.length;
      txt(c, `Ургамлын тохирох pH · ${S[i][2]}`, 20, 24, { f: F(24, 800) });
      for (let p = 3; p <= 10; p++) {
        c.strokeStyle = "#e2e8f0"; c.lineWidth = 1; c.beginPath(); c.moveTo(XP(p), 48); c.lineTo(XP(p), H - 40); c.stroke();
        txt(c, p, XP(p), H - 24, { f: F(18, 700), a: "center", c: "#475569" });
      }
      CROPS.forEach(([n, a, b], k) => { const y = 52 + k * rh, ok = r[0] >= 0 && r[0] >= a && r[0] <= b; txt(c, n, 20, y + rh / 2, { f: F(19, ok ? 800 : 600), c: ok ? "#15803d" : "#334155" });
        c.fillStyle = r[0] < 0 ? "#94a3b8" : ok ? "#22c55e" : "#fca5a5"; rr(c, XP(a), y + rh * 0.2, XP(b) - XP(a), rh * 0.6, 6); c.fill(); });
      const line = (p, col, dash) => {
        if (p < 0) return; c.strokeStyle = col; c.lineWidth = 4; c.setLineDash(dash ? [10, 7] : []); c.beginPath(); c.moveTo(XP(p), 44);
        c.lineTo(XP(p), H - 40); c.stroke(); c.setLineDash([]);
      };
      line(r[0], "#1d4ed8"); line(r[1], "#ea580c", true);
      txt(c, `pH(H₂O) ${r[0] >= 0 ? r[0].toFixed(2) : "—"}   pH(KCl) ${r[1] >= 0 ? r[1].toFixed(2) : "—"}`, x1, 24, { f: F(19, 800), a: "right", c: "#1e293b" });
    });
  }
  function paint() {
    const i = st.si, col = S[i][3], sk = st.shk, settle = smooth(clamp((sk - 0.6) / 0.4, 0, 1)), has = st.stg >= 2;
    sedM.color.copy(X.col(col)); sed.forEach((m) => { m.visible = st.stg >= 1; m.scale.y = 0.16; m.position.y = 0.06 + 0.08 + 0.02; });
    const turb = st.stg >= 3 ? 1 - settle : 0, sup = mix("#f1ead8", col, 0.25);
    tubes.forEach((v, k) => {
      v.setLevel(has ? 0.25 + 0.5 * Math.min(1, st.r / 5) : st.stg >= 1 ? 0.1 : 0);
      v.setColor(turb > 0.02 ? mix(sup, col, turb) : k ? mix(sup, "#f5f1e6", 0.3) : sup, has ? 0.35 + 0.5 * turb : 0.25);
    });
    sel.position.set(TR[si()][0], 0.01, TR[si()][1]);
    const v = st.tv >= 0 ? st.tv : 0, pk = st.pk >= 0 && st.tv >= 0;
    fk.setColor(pk && st.tt >= 1 ? "#f9a8d4" : "#f5f0e6", pk && st.tt >= 1 ? 0.55 : 0.3);
    fk.setLevel(0.18 + 0.12 * Math.min(1, (st.tr ? v * Math.min(1, st.tt) : 0) / 40)); bur.setLevel(1 - (st.tr ? v * Math.min(1, st.tt) : 0) / 50);
    dirtyB = true;
  }
  function setChart() {
    const cv = P.cv; X.bars(null);
    if (cv === "rat") {
      X.chartCfg({ x: "Хөрс : уусмал (1 : x)", y: "pH(H₂O)", type: "both", series: [{ n: S[si()][2] }], xr: [0, 6], yr: null, lines: [] });
      X.plotSet(0, st.rat.filter((q) => q[0] === si()).map((q) => [q[1], q[2]]).sort((a, b) => a[0] - b[0])); return;
    }
    if (cv === "tit") { X.chartCfg({ x: "0.01 М NaOH, мл", y: "pH (KCl ханд)", type: "line", series: [{ n: "Титрлэлт" }], xr: null, yr: [2, 12], lines: [{ y: 8.2, n: "фенолфталеин 8.2", c: "#db2777" }] });
      const a = [];
      if (st.tr && st.tv >= 0) { const ve = Math.max(0.5, veq()), vm = ve * 1.4 + 0.5;
        for (let k = 0; k <= 28; k++) { const v = vm * k / 28; a.push([+v.toFixed(2), +titrPH(v).toFixed(2)]); } } X.plotSet(0, a);
      return; }
    X.chartCfg({ x: "Хөрс", y: "pH", type: "line", series: [{ n: "pH" }], xr: null, yr: [3, 10], lines: [{ y: 5.5, n: "5.5", c: "#e11d48" }, { y: 7, n: "7", c: "#16a34a" }] });
    const b = [];
    st.res.forEach((r, i) => {
      if (r[0] >= 0) b.push([`${S[i][2]} H₂O`, r[0], "#2563eb"]); if (r[1] >= 0) b.push([`${S[i][2]} KCl`, r[1], "#ea580c"]);
    });
    X.bars(b);
  }
  function weigh() {
    if (st.run) { X.note("Сэгсэрч байна — дуусахыг хүлээ", true); return; }
    const i = si(), m = 10 + 0.01 * Math.round(2 * gs(seed, 500 + st.n++)); st.stg = 1; st.si = i; st.shk = 0; st.pw = st.pk = st.tv = -1; st.tt = 0;
    st.tr = 0; st.r = +P.ratio;
    bl.scr.set([`${m.toFixed(2)} г`]); pile.visible = true; pile.material = X.mat(S[i][3], { r: 0.95 });
    X.row(["Жинлэх", S[i][1], +m.toFixed(2), "г ×2", "агаарт хатаасан, 2 мм шигшсэн хөрс"]); X.step(0); paint(); setChart();
  }
  function addSol() {
    if (st.stg !== 1) { X.note(st.stg < 1 ? "Эхлээд хөрс жинл" : "Уусмал аль хэдийн нэмсэн", true); return; }
    st.r = +P.ratio; st.stg = 2; pile.visible = false;
    X.row(["Уусмал нэмэх", S[st.si][1], vExt(), "мл", `ханд 1 — нэрмэл ус, ханд 2 — 1 М KCl (харьцаа ${RAT[st.r]})`]); paint();
  }
  function shake() {
    if (st.stg !== 2) { X.note(st.stg < 2 ? "Хөрс, уусмалаа бэлтгэ" : "Сэгсэрсэн", true); return; } st.stg = 3; st.run = 1; st.shk = 0; X.step(1);
  }
  function measure(k) {
    if (st.stg < 4) { X.note("Хандыг сэгсэрч (30 мин), 1 цаг тунгаасны дараа хэмжинэ", true); return; }
    const i = st.si, v = Math.round(((k ? pHk(i, st.r) : pHw(i, st.r)) + 0.01 * gs(seed, 600 + st.n++)) * 100) / 100;
    if (k) st.pk = v; else st.pw = v; const r = st.res[i]; r[k] = v; if (!k) { if (st.rat.length >= 24) st.rat.shift(); st.rat.push([i, st.r, v]); }
    hop(WP, () => hop(POS[k])); sa = { a: Number.isFinite(shown) ? shown : 7, b: v, t: 0 };
    X.row([`pH (${k ? "KCl" : "H₂O"})`, S[i][1], v, RAT[st.r], k && r[0] >= 0 ? `ΔpH = ${nf(r[0] - v, 2)}` : !k && r[1] >= 0 ? `ΔpH = ${nf(v - r[1], 2)}` : ""]);
    X.step(k ? 3 : 2); setChart(); dirtyB = true;
  }
  function titrate() {
    if (st.pk < 0) { X.note("Эхлээд KCl хандын pH-ийг хэмж", true); return; } if (st.tr) return;
    const v = Math.max(0.05, veq() + 0.06 * gs(seed, 700 + st.n++)); st.tv = Math.round(v * 20) / 20; st.tr = 1; st.tt = 0;
  }
  function finishTit() {
    const ea = EAof(st.tv), lr = LR(ea), i = st.si; st.res[i][2] = +ea.toFixed(2);
    X.row(["Титрлэлт (NaOH)", S[i][1], st.tv, "мл", `солилцох хүчиллэг ${nf(ea, 2)} смоль(+)/кг → шохой ${nf(lr, 1)} т CaCO₃/га (${+P.depth} см)`]);
    X.step(4); setChart();
  }
  function summary() {
    const i = st.si, r = st.res[i], tr = soil(i), acid = pHk(i, 2.5) < 5.5, eaT = tr[6], crop = CROPS[+P.crop] || CROPS[3];
    const both = st.res.filter((q) => q[0] >= 0 && q[1] >= 0).length, rats = new Set(st.rat.filter((q) => q[0] === i).map((q) => q[1])).size;
    const eaOk = acid ? r[2] >= 0 && Math.abs(r[2] - eaT) <= 0.1 * eaT + 0.15 : r[1] >= 0;
    const okC = r[0] >= 0 && r[0] >= crop[1] && r[0] <= crop[2], lr = r[2] >= 0 ? LR(r[2]) : NaN;
    const rec = r[0] < 0 ? "—" : r[0] < crop[1] ? (Number.isFinite(lr) && lr > 0 ? `шохойжуулах ≈ ${nf(lr, 1)} т CaCO₃/га (солилцох хүчиллэгийг саармагжуулах)` : "шохойжуулах — далд хүчиллэгийг титрлэж тооцно")
      : r[0] > crop[2] ? "шүлтлэг: гипс, хүхэр, хүчиллэг (аммонийн) бордоо, органик бодис" : "pH тохиромжтой — шохойжуулах шаардлагагүй";
    const v = verdict("Хөрсний pH", [
      [st.r === 2.5, 10, `Хөрс : уусмал = ${RAT[st.r]} (стандарт 1:2.5)`], [r[0] >= 0, 15, `pH(H₂O) = ${r[0] >= 0 ? r[0].toFixed(2) : "—"} — идэвхтэй хүчиллэг`],
      [r[0] >= 0 && r[1] >= 0, 15, `pH(KCl) = ${r[1] >= 0 ? r[1].toFixed(2) : "—"}, ΔpH = ${r[0] >= 0 && r[1] >= 0 ? nf(r[0] - r[1], 2) : "—"} — далд (солилцох) хүчиллэг`],
      [both >= 2, 15, `H₂O ба KCl-оор хэмжсэн хөрс: ${both} (≥ 2)`],
      [eaOk, 15, acid ? `Солилцох хүчиллэг ${r[2] >= 0 ? nf(r[2], 2) : "—"} (≈ ${nf(eaT, 2)}) смоль(+)/кг, ±10 %` : "pH(KCl) ≥ 5.5 — солилцох Al³⁺ бараг байхгүй, титрлэх шаардлагагүй"],
      [okC || (r[0] >= 0 && rec !== "—"), 15, `${crop[0]} (pH ${crop[1]}–${crop[2]}): ${okC ? "тохирно ✓" : "тохирохгүй"} — ${rec}`],
      [rats >= 2, 15, `Шингэрүүлэлтийн нөлөө: ${rats} өөр харьцаагаар хэмжсэн (≥ 2)`],
    ], "K⁺ нь сөрөг цэнэгт хөрсний бөөмсөөс солилцох H⁺, Al³⁺-ийг шахаж гаргадаг тул pH(KCl) &lt; pH(H₂O). ΔpH их, pH(KCl) &lt; 5.5 бол Al³⁺-ийн хор, фосфор бэхжих эрсдэлтэй.");
    X.result(v.html); X.step(5);
  }
  function onP(k) {
    if (k === "samp") { sel.position.set(TR[si()][0], 0.01, TR[si()][1]); if (P.cv === "rat") setChart(); }
    else if (k === "cv") setChart(); else if (k === "crop" || k === "depth") dirtyB = true;
  }

  const I = {
    title: "Хөрсний pH: H₂O ба KCl ханд, далд хүчиллэг, шохойжуулах хэрэгцээ",
    goal: "Агаарт хатаасан хөрсийг <b>нэрмэл ус ба 1 М KCl</b>-ийн уусмалаар <b>1:2.5</b> харьцаагаар хандлаж pH-ийг хэмжих; <b>идэвхтэй</b> (H₂O) ба <b>далд, солилцох</b> (KCl) хүчиллэгийг ялгах; " +
      "KCl хандыг NaOH-оор титрлэж <b>шохойжуулах хэрэгцээ</b>-г тооцох; хэмжсэн pH-ийг ургамлын тохирох мужтай харьцуулах.",
    kit: ["Техникийн жин 0.01 г, 2 мм шигшүүр", "50 мл хуруу шил ×2, хэвтээ сэгсрэгч", "Нэрмэл ус, 1 М KCl", "pH-метр, шилэн электрод (4.01/7.00 буфероор калибровклосон)",
      "Бюретка, 0.01 М NaOH, фенолфталеин",
      "Хөрсний дээжүүд: ой, хүлэр, хар шороо, хүрэн, говь, уурхайн овоолго — сургалтын утга"],
    theory: "<p><b>Идэвхтэй хүчиллэг</b> — хөрсний уусмал дахь H⁺ (pH(H₂O)). <b>Далд хүчиллэг</b> — хөрсний коллоидод шингэсэн солилцох H⁺ ба Al³⁺: давсны уусмал (K⁺) тэднийг шахаж гаргана: " +
      "[Хөрс]–Al + 3K⁺ → [Хөрс]–3K + Al³⁺, Al³⁺ + 3H₂O ⇌ Al(OH)₃ + 3H⁺. Иймд pH(KCl) нь pH(H₂O)-аас 0.3–1.0-ээр бага.</p>" +
      "<p><b>Солилцох хүчиллэг</b> (смоль(+)/кг) = V<sub>NaOH</sub>·c<sub>NaOH</sub>·(V<sub>ханд</sub>/V<sub>аликвот</sub>)/m<sub>хөрс</sub>·10⁵. 1 смоль(+)/кг-ийг саармагжуулахад 0.5 г CaCO₃/кг; " +
      "1 га-д h см давхарга (ρ = 1.3 г/см³) = 10⁴·h·13 т хөрс → шохойн хэрэгцээ ≈ EA·0.5·m<sub>хөрс</sub>·1.5 (хээрийн итгэлцүүр, сургалтын).</p>" +
      "<p><b>Харьцааны нөлөө</b>: шингэрүүлэхэд давсны концентраци буурч pH(H₂O) өсдөг тул харьцааг (1:2.5) заавал заана. Ургамал: нэрс 4.2–5.5, төмс 5.0–6.5, улаан буудай 6.0–7.5, царгас 6.5–7.8 " +
        "(ерөнхий).</p>",
    safety: "Хөрсийг шигшихдээ тоосноос хамгаалах маск, бээлий хэрэглэ; уурхайн овоолгын хөрс хүнд металл агуулж болно — гараа угаа. NaOH-ийн уусмал арьс түлнэ — хамгаалах шил зүү. " +
      "Сэгсрэгчийн тагийг сайн хаа, хуруу шилийг таглаж ажиллуул. Электродыг хөрсний хандад удаан бүү дүр — хэмжилт бүрийн дараа зайл.",
    steps: ["Сонгосон хөрснөөс 10 г ×2 жинл", "Нэг хуруу шилэнд нэрмэл ус, нөгөөд 1 М KCl 25 мл нэм (1:2.5)", "30 мин сэгсэрч, тунгаа", "Хоёр хандын pH-ийг хэмжиж ΔpH-ийг ол",
      "pH(KCl) < 5.5 бол KCl хандыг NaOH-оор титрлэж солилцох хүчиллэг, шохойн хэрэгцээг тооц", "≥ 2 хөрс, харьцаа, ургамлын тохирох pH-тэй харьцуулж дүгнэ"],
    params: [
      { k: "samp", n: "Хөрс", opts: S.map((s) => [s[0], s[1]]), v: "forest" },
      { k: "ratio", n: "Хөрс : уусмал", opts: [["1", "1:1"], ["2.5", "1:2.5 (стандарт)"], ["5", "1:5"]], v: "2.5" },
      { k: "crop", n: "Тариалах ургамал", opts: CROPS.map((c, i) => [String(i), `${c[0]} (${c[1]}–${c[2]})`]), v: "1" },
      { k: "depth", n: "Шохойжуулах давхарга", u: "см", min: 10, max: 30, step: 5, v: 20 },
      { k: "cv", n: "График", opts: [["cmp", "pH(H₂O) ба pH(KCl)"], ["rat", "pH ↔ харьцаа"], ["tit", "KCl хандын титрлэлт"]], v: "cmp" },
    ],
    actions: [{ k: "weigh", n: "10 г ×2 жинлэх", icon: "search" }, { k: "sol", n: "H₂O / KCl нэмэх", icon: "drop" }, { k: "shake", n: "Сэгсрэх, тунгаах", icon: "shuffle" },
      { k: "pw", n: "pH хэмжих — H₂O", icon: "zap", pri: true }, { k: "pk", n: "pH хэмжих — KCl", icon: "zap", pri: true }, { k: "tit", n: "NaOH-оор титрлэх", icon: "flask" },
        { k: "res", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Хөрс", y: "pH", type: "line", series: [{ n: "pH" }] },
    cols: ["Үйлдэл", "Хөрс", "Утга", "Нэгж", "Тайлбар"],
    view: { pos: [0, 7.0, 14.8], target: [0, 1.3, -0.5] },
    reset() {
      seed = newSeed(); st = fresh(); st.si = si(); st.r = +P.ratio; shown = NaN; sa.t = 1; mv.set(WP); drops.clear(); bl.scr.set(["0.00 г"]);
      pile.visible = false; X.clearRows(); X.result(null); paint(); drawMeter(); setChart();
    },
    onParam(k) { onP(k); },
    onAction(k) {
      if (k === "weigh") weigh(); else if (k === "sol") addSol(); else if (k === "shake") shake(); else if (k === "pw") measure(0);
      else if (k === "pk") measure(1); else if (k === "tit") titrate(); else if (k === "res") summary();
    },
    tick(dt) {
      dt = clamp(dt || 0, 0, 0.05); mv.upd(dt); drops.upd(dt); const p = el.position; cab.set([p.x, p.y + 1.72, p.z], [2.9, 0.9, -1.0], 0.5);
      if (st.run) {
        st.shk = Math.min(1, st.shk + dt / 5); const fin = st.shk >= 1;
        if (fin) { st.run = 0; st.stg = 4; X.note("30 мин сэгсэрч, 1 ц тунгаав — хандын pH-ийг хэмж"); } if (g8(dt) || fin) paint();
      }
      ph += dt * 18; plat.position.x = SHX + (st.run && st.shk < 0.6 ? 0.12 * Math.sin(ph) : 0);
      if (st.tr && st.tt < 1) {
        st.tt = Math.min(1, st.tt + dt / 3); dAcc += dt; if (dAcc > 0.12) { dAcc = 0; drops.drop(TX, 1.3, TZ, 0.6); } if (st.tt >= 1) finishTit();
        if (g8(dt) || st.tt >= 1) paint();
      }
      if (sa.t < 1) { sa.t = Math.min(1, sa.t + dt / 1.3); shown = lerp(sa.a, sa.b, 1 - (1 - sa.t) ** 3); if (g8(dt) || sa.t >= 1) drawMeter(); }
      if (dirtyB && g6(dt)) { dirtyB = false; drawBoard(); }
    },
    read() {
      const i = st.si, r = st.res[i], ea = st.tv >= 0 && st.tt >= 1 ? EAof(st.tv) : NaN,
        stg = st.run ? (st.shk < 0.6 ? "сэгсэрч байна" : "тунгааж байна") : ["хоосон", "хөрс жинлэсэн", "уусмал нэмсэн", "", "ханд бэлэн"][st.stg];
      return [["Хөрс (ханд)", S[i][1]], ["Төлөв", `${stg} · ${RAT[st.r]}`], ["pH(H₂O)", st.pw >= 0 ? st.pw.toFixed(2) : "—"], ["pH(KCl)", st.pk >= 0 ? st.pk.toFixed(2) : "—"],
        ["ΔpH (далд хүчиллэг)", r[0] >= 0 && r[1] >= 0 ? nf(r[0] - r[1], 2) : "—"], ["NaOH (0.01 М)", st.tv >= 0 && st.tt >= 1 ? nf(st.tv, 2) : "—", "мл"],
        ["Солилцох хүчиллэг", nf(ea, 2), "смоль(+)/кг"], ["Шохойн хэрэгцээ", Number.isFinite(ea) ? nf(LR(ea), 1) : "—", "т CaCO₃/га"]];
    },
    busy: () => !!(st.run || (st.tr && st.tt < 1) || mv.busy),
    snap: () => ({ seed, st: { ...st, res: st.res.map((q) => q.slice()), rat: st.rat.map((q) => q.slice()) }, shown: Number.isFinite(shown) ? shown : -1 }),
    load(s) {
      if (!s || typeof s !== "object") return; const q = s.st && typeof s.st === "object" ? s.st : {};
      seed = int(s.seed, 1, 4294967295, seed); st = fresh();
      Object.assign(st, { stg: int(q.stg, 0, 4, 0), si: int(q.si, 0, NS - 1, 0), r: oneOf(+q.r, [1, 2.5, 5], 2.5), shk: num(q.shk, 0, 1, 0), run: q.run === 1 ? 1 : 0, pw: num(q.pw, -1, 14, -1),
        pk: num(q.pk, -1, 14, -1),
        tv: num(q.tv, -1, 50, -1), tt: num(q.tt, 0, 1, 0), tr: q.tr === 1 ? 1 : 0, n: int(q.n, 0, 1e6, 0) });
      st.res = S.map((_, i) => {
        const r = arr(arr(q.res, NS)[i], 3); return [num(r[0], -1, 14, -1), num(r[1], -1, 14, -1), num(r[2], -1, 100, -1)];
      });
      st.rat = arr(q.rat, 24).filter((x) => Array.isArray(x)).map((x) => [int(x[0], 0, NS - 1, 0), oneOf(+x[1], [1, 2.5, 5], 2.5), num(x[2], 0, 14, 7)]);
      const sh = num(s.shown, -1, 14, -1); shown = sh >= 0 ? sh : NaN; sa.t = 1; mv.set(st.pk >= 0 ? POS[1] : st.pw >= 0 ? POS[0] : WP);
      drops.clear(); pile.visible = st.stg === 1; pile.material = X.mat(S[st.si][3], { r: 0.95 });
      paint(); drawMeter(); setChart();
    },
    dispose() {},
  };
  return I;
};

/* ======================= smin — хөрсний эрдэс найрлага: колориметрийн иж бүрдэл (N, P, K, Ca, Mg), өнгөний карт, бордоо ======================= */
M.smin = (X) => {
  const P = X.p;
  // [түлхүүр, нэр, богино, өнгө, агууламж мг/кг] — сургалтын утга
  const S = [["cher", "Хар шороон тариалангийн хөрс", "Хар шороо", "#2e241d", { N: 18, P: 22, K: 210, Ca: 2800, Mg: 380 }],
    ["chest", "Хүрэн бэлчээрийн хөрс", "Хүрэн", "#7a5a3a", { N: 6, P: 7, K: 160, Ca: 3500, Mg: 300 }],
    ["sand", "Элсэрхэг, ядарсан тариалангийн хөрс", "Элсэрхэг", "#a08560", { N: 4, P: 5, K: 70, Ca: 600, Mg: 60 }],
    ["green", "Хүлэмжийн хөрс (их бордсон)", "Хүлэмж", "#3b2f26", { N: 55, P: 70, K: 420, Ca: 3000, Mg: 450 }],
    ["acid", "Хүчиллэг ойн хөрс", "Ой", "#5b4636", { N: 9, P: 4, K: 90, Ca: 350, Mg: 45 }], ["unk", "Үл мэдэгдэх хөрс X", "X", "#6b5440", null]];
  // [түлхүүр, нэр, урвалж, картын утга мг/кг, өнгө (0 → их), "c" өнгө | "t" булингар, [бага <, их >], бордооны нэр, суурь норм кг/га (бага, дунд)]
  const NUT = [["N", "Нитрат азот NO₃⁻–N", "цайрын нунтаг + Грисс-Илосвайн урвалж → ягаан азо будаг", [0, 5, 10, 20, 40, 80], ["#fbf7f4", "#f6d3df", "#eda5bf", "#e0709a", "#c93a73", "#9b1452"], "c",
    [10, 20], "N", [90, 45]],
    ["P", "Хөдөлгөөнт фосфор P", "аммонийн молибдат + аскорбины хүчил → молибдений хөх", [0, 5, 10, 20, 40, 80], ["#f4f7fb", "#d6e4f7", "#a9c6ef", "#6f9fe2", "#3a6fcf", "#1d47a6"], "c", [10, 25], "P₂O₅",
      [60, 30]],
    ["K", "Солилцох кали K", "натрийн тетрафенилборат → цагаан булингар K[B(C₆H₅)₄]", [50, 100, 150, 200, 300, 400], ["#fafafa", "#f1f1f0", "#e7e6e3", "#dcdad5", "#d0cdc6", "#c4c0b8"], "t", [100, 200],
      "K₂O", [60, 30]],
    ["Ca", "Солилцох кальци Ca", "NaOH (pH 12) + мурексид → Ca-комплекс ягаан улаан", [250, 500, 1000, 2000, 4000, 8000], ["#6d28d9", "#8b2fc9", "#a83ab4", "#c4429a", "#d9437a", "#e5395b"], "c",
      [1000, 2000], "CaCO₃ / гипс", [1500, 0]],
    ["Mg", "Солилцох магни Mg", "титан шар + NaOH → Mg(OH)₂ дээр улбар улаан лак", [25, 50, 100, 200, 400, 800], ["#fbf3c4", "#f8df9a", "#f3c27a", "#eb9a5c", "#e06d44", "#cc4a2c"], "c", [60, 150],
      "Mg (доломит, MgSO₄)", [30, 15]]];
  const CROPF = [["wheat", "Улаан буудай", [1, 1, 1]], ["potato", "Төмс", [1.3, 1.3, 1.8]], ["veg", "Хүлэмжийн хүнсний ногоо", [1.6, 1.5, 1.6]], ["forage", "Тэжээлийн ургамал", [0.7, 0.8, 0.8]]];
  const NN = NUT.length, ni = () => Math.max(0, NUT.findIndex((n) => n[0] === P.nut)), si = () => Math.max(0, S.findIndex((s) => s[0] === P.samp));
  let seed = newSeed(), st = null;
  const fresh = () => ({ si: 0, ext: 0, ep: 0, dev: NUT.map(() => -1), pick: NUT.map(() => -1) });
  function conc(i) {
    if (S[i][4]) return S[i][4]; const lg = (a, b, k) => Math.round(a * (b / a) ** ur(seed, k));
    return { N: lg(3, 60, 1), P: lg(3, 80, 2), K: lg(60, 450, 3), Ca: lg(300, 4000, 4), Mg: lg(40, 500, 5) };
  }
  const tPos = (n, v) => {
    const c = n[3]; if (v <= c[0]) return 0;
    for (let k = 1; k < c.length; k++) if (v <= c[k]) return (k - 1 + (v - c[k - 1]) / (c[k] - c[k - 1])) / (c.length - 1); return 1;
  };
  const tubeHex = (k) => {
    const n = NUT[k], t = tPos(n, conc(st.si)[n[0]]), base = ramp(n[4], t), b = 1 + 0.05 * gs(seed, 40 + k);
    return mix(base, b > 1 ? "#ffffff" : "#000000", Math.abs(b - 1) * 1.5);
  };
  const nearest = (k) => Math.round(tPos(NUT[k], conc(st.si)[NUT[k][0]]) * 5);
  const klass = (k, v) => (v < 0 ? "—" : v < NUT[k][6][0] ? "бага" : v <= NUT[k][6][1] ? "дунд" : "их");
  const pickV = (k) => (st.pick[k] >= 0 ? NUT[k][3][st.pick[k]] : -1);
  function fert(k) {
    const v = pickV(k), c = klass(k, v), cf = (CROPF.find((q) => q[0] === P.crop) || CROPF[0])[2], n = NUT[k];
    if (c === "—") return "—"; if (c === "их") return "шаардлагагүй";
    if (k <= 2) return `${Math.round(n[8][c === "бага" ? 0 : 1] * cf[k] / 5) * 5} кг ${n[7]}/га`;
    if (k === 3) return c === "бага" ? "шохойжуулах 1–2 т CaCO₃/га (хүчиллэг бол) эсвэл гипс 0.5 т/га" : "шохой/гипс 0.5 т/га (сонголтоор)";
    return `${n[8][c === "бага" ? 0 : 1]} кг Mg/га (доломит эсвэл MgSO₄)`;
  }

  /* ---- 3D ---- */
  const sTray = X.add(X.box(0.9, 0.12, 0.7, "#e2e8f0"), -5.2, 0, 1.1), sPileM = own(X, "#2e241d", { r: 0.95, flat: true });
  X.add(new T.Mesh(new T.BoxGeometry(0.75, 0.12, 0.55).translate(0, 0.06, 0), sPileM), -5.2, 0.12, 1.1);
  X.tag(sTray, "Хөрсний дээж (агаарт хатаасан, 2 мм шигшсэн)");
  const ex = X.vessel("flask", { r: 0.5, h: 1.15, color: "#d6c7a8", op: 0.3, level: 0 }); X.add(ex.g, -4.5, 0, -0.4);
  X.tag(ex.g, "Хандлах колба: 5 г хөрс + 25 мл нийтлэг хандлагч (pH 4.8)");
  const exSed = X.add(X.cyl(0.38, 0.4, 0.08, "#2e241d", { r: 0.95 }), -4.5, 0.05, -0.4); exSed.visible = false;
  const fil = X.vessel("flask", { r: 0.42, h: 1.0, color: "#f3e7c4", op: 0.45, level: 0 }); X.add(fil.g, -3.1, 0, 0.2); X.tag(fil.g, "Шүүсэн ханд");
  X.add(X.lathe([[0.04, 0], [0.04, 0.3], [0.38, 0.72], [0.4, 0.74]], X.glass(), { seg: 24 }), -3.1, 0.92, 0.2);
  const paper = X.add(X.lathe([[0.02, 0.32], [0.33, 0.7]], "#f8fafc", { seg: 20, side: 2 }), -3.1, 0.92, 0.2);
  X.tag(paper, "Шүүлтүүр цаас"); X.add(X.bottle({ r: 0.3, h: 1.05, color: "#e2e8f0", label: "Хандлагч", cap: "#0f766e" }), -5.4, 0, -1.4);
  X.add(X.box(3.4, 0.08, 0.7, "#e2e8f0"), 0, 0, 0.6); X.add(X.box(3.4, 0.08, 0.7, "#e2e8f0"), 0, 0.62, 0.6);
  [-1.66, 1.66].forEach((x) => X.add(X.box(0.08, 0.7, 0.7, "#cbd5e1"), x, 0, 0.6));
  const TXX = (k) => -1.2 + 0.6 * k;
  const tubes = NUT.map((n, k) => { const v = X.vessel("tube", { r: 0.15, h: 1.3, color: "#fbf7f4", op: 0.2, level: 0 }); X.add(v.g, TXX(k), 0.08, 0.6); txtOn(X, X.g, n[0], [TXX(k), 0.36, 0.97], 0.34);
    X.tag(v.g, `${n[1]} — дарж сонгох`, () => { X.setParam("nut", n[0]); onP("nut"); }); return v; });
  NUT.forEach((n, k) => {
    const b = X.bottle({ r: 0.15, h: 0.45, color: ["#9d174d", "#1e3a8a", "#57534e", "#6d28d9", "#c2410c"][k], label: n[0], cap: "#111827" });
    X.add(b, TXX(k), 0, -0.55); X.tag(b, `Урвалж ${n[0]}: ${n[2]}`);
  });
  const selM = own(X, "#22c55e", { e: "#22c55e", ei: 0.7, op: 0.8 }), sel = X.add(X.box(0.4, 0.03, 0.4, selM), 0, 0.09, 0.6);
  X.tag(sel, "Сонгосон сорьц");
  const lightBox = X.add(X.rbox(2.9, 2.2, 0.25, 0.05, "#f1f5f9", { r: 0.5 }), 3.75, 0, -0.9, -0.3);
  X.tag(lightBox, "Өнгө харьцуулагч: цагаан гэрэлтэй самбар + өнгөний карт");
  const card = X.screen(2.6, 1.85, { px: 640, bg: "#ffffff" });
  X.add(card.mesh, 3.75 + 0.13 * Math.sin(-0.3), 0.15 + 0.925 + 0.04, -0.9 + 0.13 * Math.cos(-0.3)); card.mesh.rotation.y = -0.3;
  const bd = board(X, 4.0, 1.35, 1.0); X.add(bd.g, -1.6, 0, -2.6); X.tag(bd.scr.mesh, "Үр дүн ба бордооны зөвлөмж");
  X.label("Ханд → шүүх", [-3.8, 2.0, -0.1]); X.label("N · P · K · Ca · Mg", [0, 1.85, 0.6]); X.label("Өнгөний карт", [3.75, 2.55, -0.9]);
  const NPa = isLow() ? 16 : 30, pIM = imesh(X, new T.SphereGeometry(1, 6, 5), own(X, "#ffffff", { r: 0.9 }), NPa, null, "#5b4636"),
    PP = Array.from({ length: NPa }, (_, k) => ({ a: ur(81, k) * TAU, r: 0.35 * Math.sqrt(ur(83, k)), y: ur(87, k) }));

  /* ---- үйл явдал ---- */
  let ph = 0, dirtyUI = true, dirtyB = true, dirtyC = true; const g8 = gate(8), g4 = gate(4);
  function paint() {
    const i = st.si, ep = st.ext ? st.ep : 0; sPileM.color.copy(X.col(S[i][3])); exSed.material = X.mat(S[i][3], { r: 0.95 });
    ex.setLevel(st.ext ? 0.32 * (1 - 0.6 * smooth((ep - 0.5) / 0.5)) : 0);
    ex.setColor(mix("#f3e7c4", S[i][3], st.ext ? 0.7 * (1 - smooth((ep - 0.3) / 0.7)) + 0.15 : 0.2), 0.45); exSed.visible = !!st.ext;
    fil.setLevel(st.ext ? 0.22 * smooth((ep - 0.45) / 0.55) : 0);
    NUT.forEach((n, k) => { const d = st.dev[k], v = tubes[k], has = st.ext && st.ep >= 1 && d >= 0; v.setLevel(has ? 0.42 : 0);
      if (has) { const fin = tubeHex(k), c = n[5] === "t" ? mix("#f8fafc", fin, smooth(d)) : mix("#fbf7f4", fin, smooth(d));
        v.setColor(c, n[5] === "t" ? 0.25 + 0.6 * smooth(d) * tPos(n, conc(i)[n[0]]) : 0.45 + 0.35 * smooth(d)); } });
    sel.position.x = TXX(ni());
  }
  function swatchCss(k, j) {
    const n = NUT[k]; if (n[5] !== "t") return `background:${n[4][j]}`; const a = (1 - j / 5 * 0.85).toFixed(2);
    return `background:linear-gradient(90deg,#fff 38%,rgba(17,24,39,${a}) 38% 62%,#fff 62%)`;
  }
  function tubeCss(k) {
    const n = NUT[k], hx = tubeHex(k); if (n[5] !== "t") return `background:${hx}`;
    const a = (1 - tPos(n, conc(st.si)[n[0]]) * 0.85 + 0.03 * gs(seed, 60 + k)).toFixed(2);
    return `background:linear-gradient(90deg,#fff 38%,rgba(17,24,39,${clamp(+a, 0.1, 1)}) 38% 62%,#fff 62%)`;
  }
  function ui() {
    const k = ni(), n = NUT[k], d = st.dev[k], ready = st.ext && st.ep >= 1 && d >= 1, chip = "display:inline-block;width:26px;height:26px;border-radius:7px;border:1px solid #94a3b8;vertical-align:middle";
    const head = `<div style="font:600 13px/1.45 Manrope,system-ui,sans-serif;color:#334155"><b>${esc(n[1])}</b> — ${esc(n[2])}.<br>`;
    if (!ready) {
      X.ui(`${head}${!st.ext || st.ep < 1 ? "Эхлээд «Ханд бэлтгэх»." : d < 0 ? "«Урвалж нэмж өнгө үүсгэх» товчийг дар." : "Өнгө үүсч байна…"}</div>`);
      return;
    }
    const btn = (j) => `<button type="button" class="lab-btn${st.pick[k] === j ? " pri" : ""}" data-act="pick${j}" aria-label="Картын өнгө ${n[3][j]} мг/кг" style="padding:6px 9px;gap:6px">` +
      `<span style="${chip};${swatchCss(k, j)}"></span><span>${n[3][j]}</span></button>`;
    X.ui(`${head}Сорьцны өнгө: <span style="${chip};width:40px;${tubeCss(k)}"></span> ← хамгийн ойр картыг сонго (мг/кг):</div>` +
      `<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px">${n[3].map((_, j) => btn(j)).join("")}</div>`);
  }
  function drawCard() {
    const k = ni(), n = NUT[k], d = st.dev[k], ready = st.ext && st.ep >= 1 && d >= 0;
    card.set((c, W, H) => {
      c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, H); txt(c, `${n[0]} — өнгөний карт, мг/кг`, W / 2, 30, { f: F(26, 800), a: "center" });
      const sw = (W - 60) / 6; n[3].forEach((v, j) => { const x = 30 + j * sw;
        if (n[5] === "t") {
          c.fillStyle = "#ffffff"; c.fillRect(x + 6, 70, sw - 12, 120); c.fillStyle = `rgba(17,24,39,${1 - j / 5 * 0.85})`;
          c.fillRect(x + sw * 0.38, 70, sw * 0.24 - 6, 120); c.strokeStyle = "#cbd5e1"; c.strokeRect(x + 6, 70, sw - 12, 120);
        }
        else { c.fillStyle = n[4][j]; rr(c, x + 6, 70, sw - 12, 120, 10); c.fill(); c.strokeStyle = "#cbd5e1"; c.lineWidth = 2; c.stroke(); }
        txt(c, v, x + sw / 2, 212, { f: F(22, 800), a: "center", c: st.pick[k] === j ? "#15803d" : "#0f172a" });
        if (st.pick[k] === j) { c.strokeStyle = "#16a34a"; c.lineWidth = 5; c.strokeRect(x + 3, 66, sw - 6, 128); } });
      txt(c, "Сорьц:", 40, 300, { f: F(22, 800) });
      if (ready) {
        const hx = tubeHex(k);
        if (n[5] === "t") {
          c.fillStyle = "#ffffff"; c.fillRect(140, 250, 150, 100);
          c.fillStyle = `rgba(17,24,39,${clamp(1 - tPos(n, conc(st.si)[n[0]]) * 0.85 * smooth(d), 0.1, 1)})`; c.fillRect(195, 250, 40, 100);
        } else { c.fillStyle = mix("#fbf7f4", hx, smooth(d)); rr(c, 140, 250, 150, 100, 14); c.fill(); }
        c.strokeStyle = "#64748b"; c.lineWidth = 2; c.strokeRect(140, 250, 150, 100);
      }
      else txt(c, "— урвал хийгдээгүй —", 140, 300, { f: F(20, 600), c: "#64748b" });
      txt(c, st.pick[k] >= 0 ? `Сонгосон: ${n[3][st.pick[k]]} мг/кг (${klass(k, pickV(k))})` : "Карт сонгоогүй", 320, 300, { f: F(22, 800), c: "#0f172a" });
      txt(c, `Хүрэлцээ: бага < ${n[6][0]}, дунд ${n[6][0]}–${n[6][1]}, их > ${n[6][1]}`, 40, H - 26, { f: F(19, 600), c: "#475569" });
    });
  }
  function drawBoard() {
    bd.scr.set((c, W, H) => {
      c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, H); const crop = (CROPF.find((q) => q[0] === P.crop) || CROPF[0])[1];
      txt(c, `${S[st.si][2]} · ${crop}`, 20, 28, { f: F(24, 800) }); const cx = [20, 120, 300, 440];
      ["", "Карт, мг/кг", "Хангамж", "Бордоо"].forEach((h, j) => txt(c, h, cx[j], 66, { f: F(18, 800), c: "#475569" }));
      NUT.forEach((n, k) => { const y = 102 + k * 42, v = pickV(k), cl = klass(k, v);
        txt(c, n[0], cx[0], y, { f: F(22, 800) }); txt(c, v >= 0 ? v : "—", cx[1], y, { f: F(20, 700) });
        txt(c, cl, cx[2], y, { f: F(20, 800), c: cl === "бага" ? "#b91c1c" : cl === "дунд" ? "#b45309" : cl === "их" ? "#15803d" : "#64748b" });
        txt(c, fert(k), cx[3], y, { f: F(17, 600) }); });
    });
  }
  function setChart() {
    X.bars(null);
    if (P.cv === "fert") { X.chartCfg({ x: "Шим тэжээл", y: "Бордоо, кг/га", type: "line", series: [{ n: "кг/га" }], xr: null, yr: null, lines: [] });
      X.bars([0, 1, 2].map((k) => [NUT[k][7], st.pick[k] >= 0 ? +(fert(k).match(/^\d+/)?.[0] || 0) : 0, ["#db2777", "#2563eb", "#78716c"][k]]));
      return; }
    X.chartCfg({ x: "Шим тэжээл", y: "Хангамж, «их» хязгаарын %", type: "line", series: [{ n: "%" }], xr: null, yr: null, lines: [{ y: 100, n: "хангалттай", c: "#16a34a" }] });
    X.bars(NUT.map((n, k) => [n[0], st.pick[k] >= 0 ? Math.round(100 * pickV(k) / n[6][1]) : 0, n[4][4]]));
  }
  function extract() {
    if (st.ext && st.ep < 1) return; const i = si(); st.si = i; st.ext = 1; st.ep = 0; st.dev = NUT.map(() => -1); st.pick = NUT.map(() => -1);
    X.row(["Ханд", S[i][1], "5 г / 25 мл", "", "15 мин сэгсэрч, шүүнэ (нийтлэг хандлагч, pH 4.8)"]); X.step(0); dirtyUI = dirtyB = dirtyC = true;
    setChart();
  }
  function develop() {
    const k = ni();
    if (!st.ext || st.ep < 1) { X.note("Эхлээд хөрсний ханд бэлтгэ", true); return; } if (st.dev[k] >= 0) {
      X.note("Энэ сорьцонд урвалж аль хэдийн нэмсэн", true); return;
    }
    st.dev[k] = 0; st.pick[k] = -1; X.note(`${NUT[k][0]}: ${NUT[k][2]} — ${NUT[k][5] === "t" ? "булингар" : "өнгө"} үүсэхийг хүлээ`);
    dirtyUI = dirtyC = true;
  }
  function pick(j) {
    const k = ni(); if (!(st.ext && st.ep >= 1 && st.dev[k] >= 1)) { X.note("Өнгө бүрэн үүсээгүй байна", true); return; }
    st.pick[k] = j; const v = NUT[k][3][j]; X.row([`${NUT[k][0]} (карт)`, S[st.si][1], v, "мг/кг", `${klass(k, v)} — ${fert(k)}`]);
    if (st.pick.every((p) => p >= 0)) X.step(2); X.step(1); dirtyUI = dirtyB = dirtyC = true; setChart();
  }
  function summary() {
    const c = conc(st.si), done = st.dev.filter((d) => d >= 1).length, picked = st.pick.filter((p) => p >= 0).length, exact = NUT.filter((n, k) => st.pick[k] >= 0 && st.pick[k] === nearest(k)).length;
    const clsOk = picked > 0 && NUT.every((n, k) => st.pick[k] < 0 || klass(k, pickV(k)) === klass(k, n[3][nearest(k)]));
    const v = verdict("Хөрсний эрдэс найрлага", [
      [st.ext === 1 && st.ep >= 1, 10, "5 г хөрсийг 25 мл нийтлэг хандлагчаар хандалж шүүсэн"], [done === NN, 15, `Урвалж нэмж өнгө үүсгэсэн: ${done}/5`],
      [picked === NN, 15, `Өнгөний карттай тулгасан: ${picked}/5`], [exact >= 4, 30, `Хамгийн ойр картыг зөв сонгосон: ${exact}/5 (≥ 4)`],
      [clsOk, 15, `Хангамжийн ангилал: ${NUT.map((n, k) => `${n[0]} ${klass(k, pickV(k))}`).join(", ")}`],
        [picked === NN, 15, `Бордоо (${esc((CROPF.find((q) => q[0] === P.crop) || CROPF[0])[1])}): ${NUT.map((n, k) => `${n[0]} — ${fert(k)}`).join("; ")}`],
    ], `Жинхэнэ агууламж (сургалтын): ${NUT.map((n) => `${n[0]} ${c[n[0]]}`).join(", ")} мг/кг. Иж бүрдлийн карт ойролцоо (±1 шат) — нарийн тоо хэрэгтэй бол фотоколориметр, ICP ашиглана.`);
    X.result(v.html); X.step(3);
  }
  function onP(k) {
    if (k === "nut") { dirtyUI = dirtyC = true; paint(); } else if (k === "samp") { X.note("Шинэ хөрсөнд «Ханд бэлтгэх» товчийг дахин дар"); } else if (k === "crop") { dirtyB = true; setChart();
      } else if (k === "cv") setChart();
  }

  const I = {
    title: "Хөрсний эрдэс найрлага: N, P, K, Ca, Mg — колориметрийн иж бүрдэл",
    goal: "Хөрсний <b>нийтлэг хандлагчийн ханд</b>-аас <b>нитрат азот, фосфор, кали, кальци, магни</b>-йг өнгөт урвалаар илрүүлж, сорьцны өнгийг <b>өнгөний карттай</b> өөрөө тулган агууламжийг (мг/кг) " +
      "тогтоох; " +
      "хангамжийн хүснэгттэй (бага / дунд / их) харьцуулж сонгосон ургамлын <b>бордооны хэрэгцээ</b>-г тооцох.",
    kit: ["Хөрс шинжлэх колориметрийн иж бүрдэл: хуруу шил ×5, дусаагуур урвалжууд", "Нийтлэг хандлагч (натрийн ацетат–цууны хүчил, pH 4.8)", "Шүүлтүүр цаас, юүлүүр, 100 мл колба",
      "Өнгөний карт (N, P, Mg, Ca) ба булингарын карт (K)", "Цагаан гэрэлтэй харьцуулах самбар", "Хөрсний агууламж, хангамжийн хязгаар, бордооны норм — сургалтын утга"],
    theory: "<p><b>Хандлах</b>: 5 г хөрс + 25 мл хандлагч (1:5), 15 мин сэгсэрч шүүнэ; хандын мг/л-ийг картын хуваарь шууд мг/кг хөрс болгож харуулна.</p>" +
      "<p><b>N (NO₃⁻)</b>: Zn нунтаг NO₃⁻ → NO₂⁻ болгож ангижруулна; NO₂⁻ + сульфанилын хүчил + нафтиламин → ягаан азо будаг (Грисс). <b>P</b>: PO₄³⁻ + молибдат → фосформолибдат, аскорбины хүчлээр " +
        "«молибдений хөх». " +
      "<b>K</b>: K⁺ + [B(C₆H₅)₄]⁻ → K[B(C₆H₅)₄]↓ цагаан булингар — хар зураасны харагдацаар уншина. <b>Ca</b>: pH 12-т Mg(OH)₂ тунаж, Ca²⁺ мурексидтэй ягаан улаан комплекс (бага Ca — нил ягаан). " +
      "<b>Mg</b>: Mg(OH)₂ титан шарыг шингээж улбар улаан лак үүсгэнэ.</p>" +
      "<p><b>Өнгө тулгах</b>: сорьцыг цагаан дэвсгэр дээр, ижил гэрэлд, ижил өнцгөөс картын өнгөтэй харьцуулна (Ламберт–Берийн хуулиар өнгийн эрчим ∝ концентраци). " +
      "Хангамж (сургалтын): N бага &lt; 10, их &gt; 20; P бага &lt; 10, их &gt; 25; K бага &lt; 100, их &gt; 200; Ca бага &lt; 1000; Mg бага &lt; 60 мг/кг.</p>",
    safety: "Цайрын нунтаг, нафтиламин агуулсан урвалж хортой — бээлий, хамгаалах шил зүүж, амьсгалахгүй; хуруу шилийг таглаж сэгсэр. NaOH-тэй урвалж (Ca, Mg) арьс түлнэ. " +
      "Молибдатын хаягдлыг тусгай саванд цуглуул. Урвалжийн дусаагуурыг холихгүй — бохирдол буруу өнгө өгнө.",
    steps: ["Хөрс сонгож 5 г + 25 мл хандлагчаар ханд бэлтгэж шүү", "Шим тэжээл бүрийн хуруу шилэнд урвалж нэмж өнгө үүсгэ", "Сорьцны өнгийг картын хамгийн ойр өнгөтэй тулгаж сонго (5 элемент)",
      "Хангамжийн ангилал, бордооны хэрэгцээг тооцож дүгнэ"],
    params: [
      { k: "samp", n: "Хөрс", opts: S.map((s) => [s[0], s[1]]), v: "cher" },
      { k: "nut", n: "Шим тэжээл (сорьц)", opts: NUT.map((n) => [n[0], `${n[0]} — ${n[1]}`]), v: "N" },
      { k: "crop", n: "Ургамал", opts: CROPF.map((c) => [c[0], c[1]]), v: "wheat" },
      { k: "cv", n: "График", opts: [["sup", "Хангамж (%)"], ["fert", "Бордоо N, P₂O₅, K₂O (кг/га)"]], v: "sup" },
    ],
    actions: [{ k: "ext", n: "Ханд бэлтгэх", icon: "flask" }, { k: "dev", n: "Урвалж нэмж өнгө үүсгэх", icon: "drop", pri: true }, { k: "res", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Шим тэжээл", y: "Хангамж, %", type: "line", series: [{ n: "%" }] },
    cols: ["Сорьц", "Хөрс", "Утга", "Нэгж", "Хангамж — бордоо"],
    view: { pos: [0, 6.8, 14.4], target: [0, 1.3, -0.5] },
    reset() { seed = newSeed(); st = fresh(); st.si = si(); X.clearRows(); X.result(null); paint(); setChart(); dirtyUI = dirtyB = dirtyC = true; },
    onParam(k) { onP(k); },
    onAction(k) {
      if (k === "ext") extract(); else if (k === "dev") develop(); else if (k === "res") summary(); else if (/^pick[0-5]$/.test(k)) pick(+k[4]);
    },
    tick(dt) {
      dt = clamp(dt || 0, 0, 0.05); let ch = false, fin = false;
      if (st.ext && st.ep < 1) { st.ep = Math.min(1, st.ep + dt / 3.5); ch = true; if (st.ep >= 1) { dirtyUI = dirtyC = fin = true; X.step(0); } }
      NUT.forEach((n, k) => { if (st.dev[k] >= 0 && st.dev[k] < 1) { st.dev[k] = Math.min(1, st.dev[k] + dt / 3); ch = true; if (st.dev[k] >= 1) dirtyUI = dirtyC = fin = true; } });
      if (ch && (g8(dt) || fin)) { paint(); dirtyC = true; }
      ph += dt; const sh = st.ext && st.ep < 0.5;
      for (let q = 0; q < NPa; q++) { const p = PP[q]; if (!st.ext) { hide(pIM, q); continue; } const set = smooth((st.ep - 0.3) / 0.6), a = p.a + (sh ? ph * 3 : 0);
        put(pIM, q, -4.5 + Math.cos(a) * p.r, 0.12 + (0.45 * p.y + (sh ? 0.05 * Math.sin(ph * 5 + q) : 0)) * (1 - set), -0.4 + Math.sin(a) * p.r, 0.035);
        } U(pIM);
      if (dirtyUI) { dirtyUI = false; ui(); }
      if ((dirtyB || dirtyC) && g4(dt)) { if (dirtyB) drawBoard(); if (dirtyC) drawCard(); dirtyB = dirtyC = false; }
    },
    read() {
      const k = ni(), d = st.dev[k], v = pickV(k);
      return [["Хөрс", S[st.si][1]], ["Ханд", !st.ext ? "бэлтгээгүй" : st.ep < 1 ? "сэгсэрч, шүүж байна" : "бэлэн (1:5)"], ["Сорьц", NUT[k][1]],
        ["Урвал", d < 0 ? "урвалж нэмээгүй" : d < 1 ? "өнгө үүсч байна" : NUT[k][5] === "t" ? "булингар бүрэн" : "өнгө бүрэн"], ["Картын утга", v >= 0 ? String(v) : "—", "мг/кг"],
        ["Хангамж", klass(k, v)], ["Бордоо", fert(k)], ["Тулгасан", `${st.pick.filter((p) => p >= 0).length}/5`]];
    },
    busy: () => !!((st.ext && st.ep < 1) || st.dev.some((d) => d >= 0 && d < 1)),
    snap: () => ({ seed, si: st.si, ext: st.ext, ep: st.ep, dev: st.dev.slice(), pick: st.pick.slice() }),
    load(s) {
      if (!s || typeof s !== "object") return; seed = int(s.seed, 1, 4294967295, seed); st = fresh();
      st.si = int(s.si, 0, S.length - 1, 0); st.ext = s.ext === 1 ? 1 : 0; st.ep = num(s.ep, 0, 1, 0);
      st.dev = NUT.map((_, k) => num(arr(s.dev, NN)[k], -1, 1, -1)); st.pick = NUT.map((_, k) => int(arr(s.pick, NN)[k], -1, 5, -1));
      paint(); setChart(); dirtyUI = dirtyB = dirtyC = true;
    },
    dispose() { X.ui(""); },
  };
  return I;
};

/* ======================= air — агаарын найрлага: зэвэрлээр O₂ тодорхойлох, Дальтоны хууль, өндөр ба даралт ======================= */
M.air = (X) => {
  const P = X.p;
  const XO2 = 0.2095, XAR = 0.0093, PW37 = 6.27, V0 = 50, HMAX = 96, RATE = 8;
  // хуурай агаар (эзлэхүүний хувь), 37 °C-ийн уурын даралт, хоолой 50 мл, 8 ц/сек
  const psat = (t) => 0.61094 * Math.exp(17.625 * t / (t + 243.04));                          // Магнусын томьёо, кПа
  const pAlt = (h) => 101.325 * Math.pow(Math.max(0.01, 1 - 2.25577e-5 * h), 5.25588);        // ISA барометрийн томьёо, кПа
  const PL = [["c", "Өөрөө сонгох (гулсуур)", -1], ["sea", "Далайн түвшин (0 м)", 0], ["ub", "Улаанбаатар (1350 м)", 1350], ["khu", "Хүйтэн оргил (4374 м)", 4374], ["ev", "Эверест (8849 м)", 8849]];
  // хоолой: [нэр, хөвөн, τ (ц, 25 °C) — сургалтын утга]
  const TB = [["А", "цуунд идэвхжүүлсэн, чийгтэй ган хөвөн", 2.5], ["Б", "усаар чийглэсэн ган хөвөн", 10], ["В", "хуурай ган хөвөн (хяналт)", 5000]];
  // молекул: [нэр, өнгө, M г/моль, хэлбэрийн масштаб]
  const KD = [["N₂", "#3b82f6", 28, [1.3, 0.85, 0.85]], ["O₂", "#ef4444", 32, [1.25, 0.85, 0.85]], ["Ar", "#a855f7", 40, [1, 1, 1]], ["CO₂", "#1f2937", 44, [1.75, 0.8, 0.8]],
    ["H₂O", "#22d3ee", 18, [0.85, 0.8, 0.8]]];
  function air(h, t, rh, co2) {
    const Pt = pAlt(h), pw = Math.min(Pt * 0.5, rh / 100 * psat(t)), pd = Pt - pw, xc = co2 * 1e-6, pO2 = XO2 * pd;
    return { P: Pt, pw, pd, pN2: (1 - XO2 - XAR - xc) * pd, pO2, pAr: XAR * pd, pCO2: xc * pd, pi: XO2 * Math.max(0, Pt - PW37), rho: pO2 * 32e3 / (8.314 * (t + 273.15)), xw: pw / Pt };
  }
  const cur = () => air(+P.h, +P.T, +P.RH, +P.co2);
  const tauOf = (k) => TB[k][2] * Math.pow(2, (25 - clamp(+P.T, 2, 40)) / 10);   // Q₁₀ = 2
  const pct = (v) => (V0 - v) / V0 * 100;
  let seed = newSeed(), st = null;
  const fresh = () => ({ asm: 0, run: false, t: 0, c: [0, 0, 0], f0: XO2, nr: 0, rd: [], dal: [] });

  /* ---- 3D: усан тэвш, 3 хоолой ---- */
  const TX = [-4.9, -4.0, -3.1], TZ = 0.4, YB = 0.12, Y50 = 0.53, Y0 = 2.45, TR = 0.2, UP = 1.0;
  X.add(X.rbox(3.3, 0.62, 1.3, 0.05, X.glass()), -4.0, 0, TZ); const waterM = X.mat("#7dd3fc", { op: 0.45, r: 0.1 });
  X.tag(X.add(X.box(3.16, Y50 - 0.03, 1.16, waterM), -4.0, 0.03, TZ), "Усан тэвш — хоолойн ам усанд дүрэгдсэн");
  X.add(X.rbox(0.7, 0.08, 0.9, 0.03, "#334155", { r: 0.5 }), -5.6, 0, TZ - 0.7);
  X.add(X.cyl(0.05, 0.05, 3.2, "#c7ccd4", { m: 0.85, r: 0.25 }), -5.6, 0.08, TZ - 0.7);
  const bar = X.add(X.cyl(0.035, 0.035, 2.9, "#c7ccd4", { m: 0.85, r: 0.25 }), -5.6, 2.25, TZ - 0.7); bar.rotation.z = -Math.PI / 2;
  [0, 1, 2].forEach((k) => X.add(X.box(0.06, 0.06, 0.5, "#475569", { m: 0.4 }), TX[k], 2.22, TZ - 0.45));
  const woolM = [], colM = [], WG = X.col("#9ca3af"), WR = X.col("#9a3412"), tubes = TX.map((x, k) => {
    const g = new T.Group(); X.add(g, x, UP, TZ);
    const gl = X.cyl(TR, TR, Y0 + 0.35 - YB, X.glass(), { open: true }); gl.position.y = YB; gl.renderOrder = 2; g.add(gl);
    const dome = X.sphere(TR, X.glass(), { seg: 16 }); dome.position.y = Y0 + 0.35; dome.scale.y = 0.6; g.add(dome);
    colM[k] = X.cyl(TR * 0.92, TR * 0.92, 1, waterM, { seg: 20 }); colM[k].position.y = YB; colM[k].visible = false; g.add(colM[k]);
    woolM[k] = own(X, "#9ca3af", { r: 0.9, m: 0.55, flat: true }); const w = new T.Mesh(new T.SphereGeometry(0.16, 7, 5), woolM[k]);
    w.position.y = Y0 + 0.2; w.scale.y = 1.25; w.visible = false; g.add(w);
    const tk = imesh(X, new T.BoxGeometry(1, 1, 1), X.mat("#0f172a"), 11, g);
    for (let j = 0; j <= 10; j++) put(tk, j, 0, lerp(Y0, Y50, j / 10), TR + 0.004, j % 2 ? 0.07 : 0.13, 0.012, 0.004); U(tk);
    if (k === 0) [0, 10, 20, 30, 40, 50].forEach((v) => txtOn(X, g, String(v), [-TR - 0.17, lerp(Y0, Y50, v / 50), 0.02], 0.2, { size: 40 }));
    txtOn(X, g, TB[k][0], [0, Y0 + 0.62, 0], 0.26); X.tag(gl, `Хоолой ${TB[k][0]}: ${TB[k][1]}; хуваарь — агаарын эзлэхүүн, мл`);
    return { g, w, mv: mover(g) };
  });
  const timer = X.device({ w: 1.4, h: 0.62, d: 0.7, color: "#e2e8f0", label: "", screen: { w: 1.12, h: 0.34, y: 0.36, px: 240 }, knobs: [] });
  X.add(timer.g, -4.0, 0, 1.6);
  X.tag(timer.g, "Таймер — туршилтын хугацаа, цаг");
  X.tag(X.add(X.bottle({ r: 0.24, h: 0.8, color: "#fef3c7", label: "Цуу 6 %", cap: "#b45309" }), -2.25, 0, -0.85), "Хүнсний цуу (6 % цууны хүчил) — хөвөнгийн хамгаалах давхаргыг уусгана");
  const pad = X.add(X.box(0.55, 0.16, 0.4, own(X, "#9ca3af", { r: 0.95, m: 0.5, flat: true })), -2.4, 0, 1.25);
  X.tag(pad, "Нарийн ган хөвөн (1 г тус бүр)");

  /* ---- 3D: молекулын хайрцаг ---- */
  const BX = 0.2, BY = 0.45, BZ = -0.3, HW = 1.4, HH = 1.05, HD = 0.75;
  X.add(X.rbox(3.0, 0.42, 1.8, 0.05, "#e2e8f0", { r: 0.5 }), BX, 0, BZ); const edgeM = X.mat("#64748b", { m: 0.5, r: 0.4 });
  [-1, 1].forEach((sx) => [-1, 1].forEach((sz) => X.add(X.box(0.035, 2 * HH, 0.035, edgeM), BX + sx * HW, BY, BZ + sz * HD)));
  [0, 2 * HH].forEach((y) => {
    [-1, 1].forEach((sz) => X.add(X.box(2 * HW, 0.035, 0.035, edgeM), BX, BY + y - 0.017, BZ + sz * HD));
    [-1, 1].forEach((sx) => X.add(X.box(0.035, 0.035, 2 * HD, edgeM), BX + sx * HW, BY + y - 0.017, BZ));
  });
  X.tag(X.add(X.box(2 * HW, 2 * HH, 2 * HD, own(X, "#e0f2fe", { op: 0.07 })), BX, BY, BZ), "Агаарын молекулын загвар: тоо ∝ P/T, өнгө — хий (бодит хэмжээс биш)");
  const leg = X.screen(2.8, 0.36, { px: 800, bg: "#ffffff" }); X.add(leg.mesh, BX, 0.21, BZ + 0.905);
  const NM = isLow() ? 120 : 220, mIM = imesh(X, new T.SphereGeometry(0.075, 10, 8), own(X, "#ffffff", { r: 0.35 }), NM, null, "#3b82f6");
  const r0 = rng(20951), MO = Array.from({ length: NM }, () => { const q = new T.Quaternion().setFromAxisAngle(_a.set(r0() - 0.5, r0() - 0.5, r0() - 0.5).normalize(), r0() * TAU);
    return { x: (r0() * 2 - 1) * (HW - 0.1), y: (r0() * 2 - 1) * (HH - 0.1), z: (r0() * 2 - 1) * (HD - 0.1), vx: r0() * 2 - 1, vy: r0() * 2 - 1, vz: r0() * 2 - 1, q: q.clone(), k: 0 };
    });
  let nOn = 0, cnt = [0, 0, 0, 0, 0]; const KC = KD.map((d) => X.col(d[1]));
  function assign() {
    const a = cur(), n = Math.min(NM, Math.round(NM * 0.85 * (a.P / 101.325) * (288.15 / (+P.T + 273.15))));
    const nw = Math.round(n * a.xw), nc = Math.max(1, Math.round(n * (+P.co2) * 1e-6 * 50)), nd = n - nw - nc, no = Math.round(nd * XO2), na = Math.max(1, Math.round(nd * XAR));
    cnt = [nd - no - na, no, na, nc, nw]; nOn = n; let i = 0;
    cnt.forEach((c, k) => { for (let j = 0; j < c && i < NM; j++, i++) { MO[i].k = k; mIM.setColorAt(i, KC[k]); } });
    for (; i < NM; i++) hide(mIM, i); U(mIM);
  }
  const st8 = X.device({ w: 1.5, h: 1.1, d: 0.9, color: "#eef2f7", label: "Цаг уурын станц", screen: { w: 1.25, h: 0.5, y: 0.75, px: 300 }, knobs: [] });
  X.add(st8.g, 2.55, 0, 1.35);
  X.tag(st8.g, "Барометр, термометр, гигрометр: P (кПа), T (°C), харьцангуй чийгшил RH (%)");

  /* ---- 3D: самбар ---- */
  const bd = board(X, 3.3, 2.5, 0.75); X.add(bd.g, 4.1, 0, -0.95, -0.22);
  X.tag(bd.scr.mesh, "Өндөр ба даралт: ISA муруй, Дальтоны хэсэгчилсэн даралт");
  X.label("Зэврэлтээр O₂ шингээх", [-4.0, 3.75, TZ]); X.label("Агаарын молекулын загвар", [BX, 2.95, BZ]);
  X.label("Өндөр ба хэсэгчилсэн даралт", [4.1, 3.55, -0.95]);

  /* ---- зураг ---- */
  let ph = 0, dirtyT = true, dirtyB = true; const g10 = gate(10), g4 = gate(4);
  const tBusy = () => tubes.some((q) => q.mv.busy);
  function paintTubes() {
    tubes.forEach((q, k) => { q.w.visible = !!st.asm; woolM[k].color.copy(WG).lerp(WR, Math.min(1, st.c[k] * 1.15));
      const on = st.asm && !q.mv.busy; colM[k].visible = on; if (on) colM[k].scale.y = Y50 + (Y0 - Y50) * st.f0 * st.c[k] - YB; });
    timer.scr.set([st.asm ? `${nf(st.t, 1)} ц${st.run ? " ▶" : ""}` : "--.- ц"]);
  }
  function drawLegend() {
    leg.set((c, W, H) => { c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, H); const w = W / 5;
      KD.forEach((d, k) => { const x = k * w + 18; c.fillStyle = d[1]; c.beginPath(); c.arc(x + 12, H / 2, 12, 0, TAU); c.fill();
        txt(c, `${d[0]} ${cnt[k]}${k === 3 ? " (×50)" : ""}`, x + 32, H / 2, { f: F(k === 3 ? 21 : 24, 800) }); }); });
  }
  function drawBoard() {
    const a = cur(), h = +P.h;
    bd.scr.set((c, W, H) => {
      c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, H); txt(c, "Барометрийн томьёо (ISA) ба Дальтоны хууль", 24, 32, { f: F(28, 800) });
      const gx = 84, gy = 70, gw = 900, gh = 320, X0 = (v) => gx + gw * v / 9000, Y = (p) => gy + gh * (1 - p / 110);
      c.strokeStyle = "#e2e8f0"; c.lineWidth = 1; c.font = F(18, 600); c.fillStyle = "#64748b"; c.textAlign = "right"; c.textBaseline = "middle";
      for (let p = 0; p <= 100; p += 20) {
        c.beginPath(); c.moveTo(gx, Y(p)); c.lineTo(gx + gw, Y(p)); c.stroke(); c.fillText(String(p), gx - 8, Y(p));
      }
      c.textAlign = "center";
      for (let k = 0; k <= 9; k++) {
        c.beginPath(); c.moveTo(X0(k * 1000), gy); c.lineTo(X0(k * 1000), gy + gh); c.stroke(); c.fillText(`${k} км`, X0(k * 1000), gy + gh + 20);
      }
      txt(c, "кПа", gx - 8, gy - 18, { f: F(18, 700), a: "right", c: "#64748b" });
      [[(v) => pAlt(v), "#1e3a8a", 5, "P"], [(v) => XO2 * pAlt(v), "#dc2626", 4, "pO₂"], [(v) => XO2 * Math.max(0, pAlt(v) - PW37), "#f59e0b", 3, "PiO₂"]].forEach(([f, col, lw, n], j) => {
        c.strokeStyle = col; c.lineWidth = lw; c.setLineDash(j === 2 ? [12, 8] : []); c.beginPath();
        for (let k = 0; k <= 45; k++) { const v = k * 200; if (k) c.lineTo(X0(v), Y(f(v))); else c.moveTo(X0(v), Y(f(v))); } c.stroke();
        c.setLineDash([]);
        c.beginPath(); c.moveTo(gx + gw - 170, gy + 24 + j * 30); c.lineTo(gx + gw - 120, gy + 24 + j * 30); c.stroke();
        txt(c, n, gx + gw - 110, gy + 24 + j * 30, { f: F(20, 800), c: col }); });
      PL.slice(1).forEach((p) => { const x = X0(p[2]), y = Y(pAlt(p[2])); c.fillStyle = "#1e3a8a"; c.beginPath(); c.arc(x, y, 7, 0, TAU); c.fill();
        txt(c, ["0 м", "УБ", "Хүйтэн", "Эверест"][PL.indexOf(p) - 1], Math.min(x + 10, gx + gw - 70), y - 22, { f: F(18, 700), c: "#334155" }); });
      const hx = X0(clamp(h, 0, 9000)); c.strokeStyle = "#16a34a"; c.lineWidth = 3; c.beginPath(); c.moveTo(hx, gy); c.lineTo(hx, gy + gh);
      c.stroke();
      c.fillStyle = "#16a34a"; c.beginPath(); c.arc(hx, Y(a.P), 10, 0, TAU); c.fill();
      txt(c, `${grp(h)} м: ${nf(a.P, 1)} кПа`, clamp(hx + 14, gx + 4, gx + gw - 230), gy + gh - 22, { f: F(22, 800), c: "#15803d" });
      const by = 470; txt(c, "P = pN₂ + pO₂ + pAr + pH₂O + pCO₂", 24, 446, { f: F(22, 800) });
      const seg = [[a.pN2, KD[0][1]], [a.pO2, KD[1][1]], [a.pAr, KD[2][1]], [a.pw, KD[4][1]], [a.pCO2, KD[3][1]]]; let x = gx;
      c.strokeStyle = "#94a3b8"; c.lineWidth = 2; c.strokeRect(gx, by, gw, 60);
      seg.forEach(([p, col]) => { const w = gw * p / 101.325; c.fillStyle = col; c.fillRect(x, by, w, 60); x += w; });
      txt(c, "101.3 кПа (далайн түвшин)", gx + gw, by + 78, { f: F(17, 600), a: "right", c: "#64748b" });
      txt(c, `pN₂ ${nf(a.pN2, 1)} · pO₂ ${nf(a.pO2, 2)} · pAr ${nf(a.pAr, 2)} · pH₂O ${nf(a.pw, 2)} · pCO₂ ${nf(a.pCO2, 3)} кПа`, 24, by + 116, { f: F(22, 700) });
      txt(c, `PiO₂ = 0.2095·(P − 6.27) = ${nf(a.pi, 1)} кПа · O₂ нягт ${nfa(a.rho)} г/м³`, 24, by + 156, { f: F(22, 700), c: "#b45309" });
      txt(c, `Усны уур: p_sat(${nf(+P.T, 0)} °C) = ${nf(psat(+P.T), 2)} кПа, x(H₂O) = ${nf(100 * a.xw, 2)} %`, 24, by + 196, { f: F(22, 700), c: "#0e7490" });
      txt(c, `O₂ эзлэхүүний хувь ${nf(100 * XO2, 2)} % (хуурай) — өндөрт хувь биш, хэсэгчилсэн даралт буурна`, 24, by + 236, { f: F(20, 600), c: "#475569" });
    });
    st8.scr.set([`${nf(a.P, 1)} кПа`, `${nf(+P.T, 0)}°C ${nf(+P.RH, 0)}%`]); drawLegend();
  }

  /* ---- график ---- */
  function setChart() {
    X.bars(null);
    if (P.cv === "alt") {
      X.chartCfg({ x: "Өндөр, км", y: "Даралт, кПа", type: "both", series: [{ n: "P (ISA)" }, { n: "pO₂ (хуурай)" }, { n: "PiO₂ (амьсгал)" }, { n: "Таны тооцоо pO₂" }], xr: [0, 9], yr: [0, 110],
        lines: [] });
      const H = Array.from({ length: 19 }, (_, k) => k * 500);
      X.plotSet(0, H.map((h) => [h / 1000, r3(pAlt(h))])); X.plotSet(1, H.map((h) => [h / 1000, r3(XO2 * pAlt(h))]));
      X.plotSet(2, H.map((h) => [h / 1000, r3(XO2 * Math.max(0, pAlt(h) - PW37))]));
      X.plotSet(3, st.dal.map((d) => [d[0] / 1000, r3(air(d[0], d[1], d[2], d[3]).pO2)]).sort((p, q) => p[0] - q[0])); return;
    }
    if (P.cv === "comp") {
      const a = cur(); X.chartCfg({ x: "Хий", y: "Хэсэгчилсэн даралт, кПа", type: "line", series: [{ n: "кПа" }], xr: null, yr: null, lines: [] });
      X.bars([["N₂", r3(a.pN2), KD[0][1]], ["O₂", r3(a.pO2), KD[1][1]], ["Ar", r3(a.pAr), KD[2][1]], ["H₂O", r3(a.pw), KD[4][1]], ["CO₂ ×100", r3(a.pCO2 * 100), KD[3][1]]]);
      return;
    }
    X.chartCfg({ x: "Хугацаа, ц", y: "Шингэсэн O₂, % (эзлэхүүн)", type: "both", series: TB.map((b) => ({ n: `${b[0]} — ${b[1].split(",")[0].split(" (")[0]}` })),
      xr: [0, Math.max(24, ...st.rd.map((r) => Math.ceil(r[0] / 12) * 12))], yr: [0, 25], lines: [{ y: 20.95, n: "20.95 % (хуурай агаар)", c: "#16a34a" }] });
    TB.forEach((b, k) => X.plotSet(k, st.rd.map((r) => [r[0], +pct(r[k + 1]).toFixed(1)])));
  }

  /* ---- үйлдэл ---- */
  function assemble() {
    if (tBusy()) return; const tr = clamp(+P.T, 2, 40), a = cur();
    st.asm = 1; st.t = 0; st.c = [0, 0, 0]; st.run = false; st.rd = []; st.f0 = XO2 * (1 - psat(tr) / a.P);
    tubes.forEach((q, k) => q.mv.path([[TX[k], UP, TZ, 0.35], [TX[k], 0, TZ, 0.9 + 0.15 * k]], () => {
      dirtyT = true; if (!tBusy()) { X.step(0); X.note("Хоолойн ам усанд, түвшин 50 мл — цаг гүйлгэж, үе үе унш"); }
    }));
    X.row(["Угсралт", `${grp(+P.h)} м · ${nf(tr, 0)} °C`, "3 × 50 мл", "", "А — цуунд, Б — усанд чийглэсэн, В — хуурай хөвөн; хоолойг тэвшинд хөмрөв"]);
    if (+P.T < 2) X.note("Тэвшний ус хөлдөхгүйн тулд урвалын хурдыг 2 °C-аар тооцно", true); dirtyT = true; setChart();
  }
  function readLevel() {
    if (!st.asm || tBusy()) { X.note("Эхлээд хоолойг угсарч тэвшинд тав", true); return; }
    const v = TB.map((b, k) => clamp(+(V0 * (1 - st.f0 * st.c[k]) + 0.15 * gs(seed, st.nr * 3 + k)).toFixed(1), 0, V0)); st.nr++;
    const r = [+st.t.toFixed(2), ...v]; if (st.rd.length >= 30) st.rd.shift(); st.rd.push(r);
    X.row(["Түвшин", `t = ${nf(st.t, 1)} ц`, `А ${nf(v[0], 1)} мл`, `Б ${nf(v[1], 1)} · В ${nf(v[2], 1)} мл`, `O₂: А ${nf(pct(v[0]), 1)} %, Б ${nf(pct(v[1]), 1)} %, В ${nf(pct(v[2]), 1)} %`]);
    if (st.rd.length >= 5 && Math.max(...st.rd.map((q) => q[0])) >= 24) X.step(1); setChart();
  }
  function dalton() {
    const a = cur(), h = +P.h; if (st.dal.length >= 24) st.dal.shift(); st.dal.push([h, +P.T, +P.RH, +P.co2]);
    X.row(["Дальтон", `${grp(h)} м · ${nf(+P.T, 0)} °C · ${nf(+P.RH, 0)} %`, `P ${nf(a.P, 1)} кПа`, `pO₂ ${nf(a.pO2, 2)} · pH₂O ${nf(a.pw, 2)}`, `PiO₂ ${nf(a.pi, 1)} кПа · O₂ ${nfa(a.rho)} г/м³`]);
    if (rhPair()) X.step(2); if (altN() >= 3) X.step(3); setChart();
  }
  function altN() {
    const hs = [...new Set(st.dal.map((d) => d[0]))].sort((p, q) => p - q); let n = 0, last = -1e9;
    hs.forEach((h) => { if (h - last >= 500) { n++; last = h; } }); return n;
  }
  const rhPair = () => st.dal.some((d) => st.dal.some((e) => Math.abs(d[0] - e[0]) <= 100 && Math.abs(d[2] - e[2]) >= 30));
  function summary() {
    const rd = st.rd, n = rd.length, last = rd[n - 1], tMax = n ? Math.max(...rd.map((r) => r[0])) : 0, pA = last ? pct(last[1]) : NaN;
    const early = rd.find((r) => r[0] >= 1 && r[0] <= 12), cmp = !!early && pct(early[1]) > pct(early[2]) && pct(early[2]) > pct(early[3]);
    const ctrl = !!last && pct(last[3]) < 2, ub = st.dal.some((d) => Math.abs(d[0] - 1350) <= 100), hi = st.dal.some((d) => d[0] >= 4000), an = altN();
    const v = verdict("Агаарын найрлага", [
      [n >= 5 && tMax >= 24, 20, `Усны түвшинг ${n} удаа уншсан, хамгийн урт ${nf(tMax, 0)} ц (≥ 5 удаа, ≥ 24 ц)`],
      [!!last && last[0] >= 24 && Math.abs(pA - 100 * st.f0) <= 1, 20,
        `А хоолой: O₂ = ${nf(pA, 1)} % (хүлээгдэх 20.95 % × (1 − p<sub>sat</sub>/P) = ${nf(100 * st.f0, 1)} ± 1 % — усны уурын нөлөө)`],
      [cmp && ctrl, 10, `Хурд А > Б > В (1–12 ц-т), хяналт В < 2 %: ${last ? nf(pct(last[3]), 1) : "—"} %`],
      [an >= 3, 20, `Дальтоны тооцоо ${an} өөр өндөрт (≥ 3, хоорондоо ≥ 500 м)`],
      [ub, 10, "Улаанбаатарын (1350 м) P, pO₂-г тооцсон"], [hi, 10, "≥ 4000 м өндөрт PiO₂-г тооцож далайн түвшинтэй харьцуулсан"],
      [rhPair(), 10, "Нэг өндөрт хоёр чийгшилд (ΔRH ≥ 30 %) усны уурын нөлөөг харьцуулсан"],
    ], `Лавлах: хуурай агаар N₂ 78.08 %, O₂ 20.95 %, Ar 0.93 %, CO₂ ≈ 0.04 %. ISA: 0 м 101.3, 1350 м ${nf(pAlt(1350), 1)}, 4374 м ${nf(pAlt(4374), 1)}, ` +
      `8849 м ${nf(pAlt(8849), 1)} кПа (оргилд бодит хэмжилт ≈ 33.7 — өргөрөг, улирлын нөлөө). PiO₂: ${PL.slice(1).map((p) => nf(XO2 * Math.max(0, pAlt(p[2]) - PW37), 1)).join(" / ")} кПа. ` +
      `Хоолой усан дээр хөмөрсөн тул доторх агаар усны уураар ханана: хүлээгдэх O₂ = 20.95 %·(1 − p<sub>sat</sub>(T)/P) = ${nf(100 * st.f0, 2)} % ` +
      `(угсрах үеийн T, P-ээр). Хөвөнгийн τ — сургалтын утга.`);
    X.result(v.html); X.step(4);
  }
  function onP(k) {
    if (k === "pl") { const p = PL.find((q) => q[0] === P.pl); if (p && p[2] >= 0) { X.setParam("h", p[2]); onP("h"); } return; }
    if (k === "h") { const p = PL.find((q) => q[2] === +P.h); X.setParam("pl", p ? p[0] : "c"); }
    if (k === "h" || k === "T" || k === "RH" || k === "co2") { assign(); dirtyB = true; if (P.cv === "comp") setChart(); }
    if (k === "T") dirtyT = true; if (k === "cv") setChart();
  }

  const I = {
    title: "Агаарын найрлага: зэвэрлээр O₂ тодорхойлох, Дальтоны хууль, өндөр ба даралт",
    goal: "Битүү хоолойд чийгтэй <b>ган хөвөн зэвэрч хүчилтөрөгчийг шингээх</b>-ийг усны түвшнээр хэмжиж агаар дахь <b>O₂-ийн эзлэхүүний хувь</b>-ийг (≈ 21 %) тогтоох, хөвөнгийн бэлтгэлээр урвалын " +
      "хурдыг харьцуулах; " +
      "<b>Дальтоны хууль</b>, <b>Магнусын томьёо</b>, <b>барометрийн томьёо</b>-гоор Улаанбаатар, өндөр ууланд P, pO₂, амьсгалын PiO₂-г тооцох.",
    kit: ["Хуваарьтай шилэн хоолой 50 мл ×3, штатив, усан тэвш", "Нарийн ган хөвөн 1 г ×3; хүнсний цуу (6 %)", "Таймер; барометр, термометр, гигрометр",
      "Агаарын молекулын загвар хайрцаг (тоо ∝ P/T)", "Хоолойн эзлэхүүн, хөвөнгийн хурдны тогтмол τ, урвалын Q₁₀ = 2 — сургалтын утга"],
    theory: "<p><b>Зэврэлт</b>: 4Fe + 3O₂ + 6H₂O → 4Fe(OH)₃ (→ Fe₂O₃·nH₂O). Битүү хоолойн O₂ зарцуулагдаж, N₂, Ar урвалд ордоггүй тул ус хоолойд ≈ 1/5 өндөрт дээшилнэ: " +
      "O₂ % = (V₀ − V)/V₀ · 100. Цуу хөвөнгийн тос, оксидын давхаргыг уусгаж, электролит болж цахилгаан химийн зэврэлтийг хурдасгана; хуурай хөвөн бараг зэвэрдэггүй (хяналт). " +
      "Унших бүрт хоолойн доторх ба гаднах усны түвшинг тэнцүүлбэл хийн даралт = агаарын даралт.</p>" +
      "<p><b>Хуурай агаар</b> (эзлэхүүн): N₂ 78.08 %, O₂ 20.95 %, Ar 0.93 %, CO₂ ≈ 0.04 %. <b>Дальтон</b>: P = Σpᵢ, pᵢ = xᵢ·P. Усны уур: p(H₂O) = RH · p_sat(T), " +
      "p_sat = 0.61094·exp(17.625T/(T + 243.04)) кПа (Магнус) — уур бусад хийг шахаж, pO₂ = 0.2095·(P − p(H₂O)).</p>" +
      "<p><b>Барометрийн томьёо</b> (ISA): P = 101.325·(1 − 2.25577·10⁻⁵·h)^5.25588 кПа. Улаанбаатарт (1350 м) P ≈ 86 кПа: O₂-ийн <b>хувь</b> 20.95 % хэвээр, харин " +
      "<b>хэсэгчилсэн даралт</b> ≈ 15 % бага. Амьсгалын замд агаар 37 °C-т усны уураар ханана: PiO₂ = 0.2095·(P − 6.27) кПа.</p>",
    safety: "Цуу нүд цочрооно — хамгаалах шил зүү. Ган хөвөнгийн нарийн утас арьсанд шигдэнэ — бээлий өмс. Нарийн ган хөвөн гал, батарейд хүрвэл шатдаг — халаагч, гал, " +
      "цахилгаан тэжээлээс хол хадгал. Шилэн хоолойг штативт бат хавчиж, тэвшинд болгоомжтой хөмрө.",
    steps: ["Гурван хоолойг угсарч (А — цуунд идэвхжүүлсэн, Б — усаар чийглэсэн, В — хуурай хөвөн) усан тэвшинд хөмрө", "Цаг гүйлгэж, 0–72 ц-т дор хаяж 5 удаа усны түвшинг унш",
      "Нэг өндөрт чийгшлийг (RH) өөрчилж, усны уурын нөлөөг молекулын загвар, Дальтоны тооцоогоор харьцуул", "Далайн түвшин, Улаанбаатар, Хүйтэн оргилд P, pO₂, PiO₂-г тооц",
      "Хэмжсэн O₂ %-ийг лавлах утгатай харьцуулж дүгнэ"],
    params: [
      { k: "pl", n: "Газар", opts: PL.map((p) => [p[0], p[1]]), v: "ub" },
      { k: "h", n: "Далайн түвшнээс дээш өндөр", u: "м", min: 0, max: 9000, step: 50, v: 1350 },
      { k: "T", n: "Агаарын температур", u: "°C", min: -20, max: 40, step: 1, v: 20 },
      { k: "RH", n: "Харьцангуй чийгшил", u: "%", min: 0, max: 100, step: 5, v: 40 },
      { k: "co2", n: "CO₂", u: "ppm", min: 280, max: 2000, step: 10, v: 420 },
      { k: "cv", n: "График", opts: [["rust", "O₂ шингээлт ↔ хугацаа"], ["alt", "Даралт ↔ өндөр"], ["comp", "Хэсэгчилсэн даралт (одоогийн)"]], v: "rust" },
    ],
    actions: [{ k: "asm", n: "Хоолой угсрах", icon: "flask" }, { k: "time", n: "Цаг гүйлгэх (дарж байх)", icon: "timer", hold: true },
      { k: "read", n: "Түвшин унших", icon: "eye", pri: true }, { k: "dal", n: "Дальтоны тооцоо бичих", icon: "rec" }, { k: "res", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Хугацаа, ц", y: "Шингэсэн O₂, %", type: "both", series: TB.map((b) => ({ n: b[0] })) },
    cols: ["Хэмжилт", "Нөхцөл", "Утга 1", "Утга 2", "Тайлбар"],
    view: { pos: [0, 6.9, 14.8], target: [0, 1.4, -0.4] },
    reset() {
      seed = newSeed(); st = fresh(); tubes.forEach((q, k) => q.mv.set([TX[k], UP, TZ])); X.clearRows(); X.result(null); assign(); paintTubes();
      setChart(); dirtyT = dirtyB = true;
    },
    onParam(k) { onP(k); },
    onAction(k, down) {
      if (k === "time") { if (!st.asm || tBusy()) { if (down !== false) X.note("Эхлээд хоолойг угсарч тэвшинд тав", true); return; }
        st.run = down !== false && st.t < HMAX; dirtyT = true; if (!st.run) X.note(`t = ${nf(st.t, 1)} ц — «Түвшин унших»`); return; }
      if (k === "asm") assemble(); else if (k === "read") readLevel(); else if (k === "dal") dalton(); else if (k === "res") summary();
    },
    tick(dt) {
      dt = clamp(dt || 0, 0, 0.05); ph += dt; tubes.forEach((q) => q.mv.upd(dt)); if (tBusy()) dirtyT = true;
      if (st.run && st.asm && !tBusy()) { const d = Math.min(dt * RATE, HMAX - st.t);
        st.t += d; for (let k = 0; k < 3; k++) st.c[k] = 1 - (1 - st.c[k]) * Math.exp(-d / tauOf(k)); dirtyT = true;
        if (st.t >= HMAX) { st.run = false; X.note(`Туршилт ${HMAX} ц хүрлээ — түвшинг уншаад дүгнэ`); } }
      if (dirtyT && (g10(dt) || !st.run)) { paintTubes(); dirtyT = false; }
      if (dirtyB && g4(dt)) { drawBoard(); dirtyB = false; }
      const sp = 0.55 * Math.sqrt((+P.T + 273.15) / 293);
      for (let i = 0; i < nOn; i++) { const m = MO[i], v = sp * Math.sqrt(29 / KD[m.k][2]), s = KD[m.k][3];
        m.x += m.vx * v * dt; m.y += m.vy * v * dt; m.z += m.vz * v * dt;
        if (Math.abs(m.x) > HW - 0.1) { m.vx = -m.vx; m.x = clamp(m.x, -HW + 0.1, HW - 0.1); } if (Math.abs(m.y) > HH - 0.1) {
          m.vy = -m.vy; m.y = clamp(m.y, -HH + 0.1, HH - 0.1);
        }
        if (Math.abs(m.z) > HD - 0.1) { m.vz = -m.vz; m.z = clamp(m.z, -HD + 0.1, HD - 0.1); }
        _p.set(BX + m.x, BY + HH + m.y, BZ + m.z); _s.set(s[0], s[1], s[2]); _m4.compose(_p, m.q, _s); mIM.setMatrixAt(i, _m4); }
      if (nOn) mIM.instanceMatrix.needsUpdate = true;
    },
    read() {
      const a = cur();
      return [["Өндөр", grp(+P.h), "м"], ["Даралт P", nf(a.P, 1), "кПа"], ["pO₂", nf(a.pO2, 2), "кПа"], ["pH₂O", nf(a.pw, 2), "кПа"], ["PiO₂ (амьсгал)", nf(a.pi, 1), "кПа"],
        ["O₂ нягт", nfa(a.rho), "г/м³"], ["Хугацаа", st.asm ? nf(st.t, 1) : "—", "ц"], ...TB.map((b, k) => [`${b[0]}: агаар`, st.asm ? nf(V0 * (1 - st.f0 * st.c[k]), 1) : "—", "мл"])];
    },
    busy: () => !!st.run || tBusy(),
    snap: () => ({ seed, asm: st.asm, t: st.t, c: st.c.slice(), f0: st.f0, nr: st.nr, rd: st.rd.map((r) => r.slice()), dal: st.dal.map((d) => d.slice()) }),
    load(s) {
      if (!s || typeof s !== "object") return; seed = int(s.seed, 1, 4294967295, seed); st = fresh();
      st.asm = s.asm === 1 ? 1 : 0; st.t = num(s.t, 0, HMAX, 0); st.c = [0, 1, 2].map((k) => num(arr(s.c, 3)[k], 0, 1, 0));
      st.f0 = num(s.f0, 0.1, XO2, XO2); st.nr = int(s.nr, 0, 1e6, 0);
      st.rd = arr(s.rd, 30).filter(Array.isArray).map((r) => [num(r[0], 0, HMAX, 0), num(r[1], 0, V0, V0), num(r[2], 0, V0, V0), num(r[3], 0, V0, V0)]);
      st.dal = arr(s.dal, 24).filter(Array.isArray).map((d) => [num(d[0], 0, 9000, 0), num(d[1], -20, 40, 20), num(d[2], 0, 100, 40), num(d[3], 280, 2000, 420)]);
      tubes.forEach((q, k) => q.mv.set([TX[k], st.asm ? 0 : UP, TZ])); assign(); paintTubes(); setChart(); dirtyT = dirtyB = true;
    },
  };
  return I;
};

L.sim("cev", (X, mode, sub) => (M[mode] || M.ph)(X, sub));
})();
