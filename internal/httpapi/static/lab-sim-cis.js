/* surgalt.mn — лабораторийн хөдөлгүүр «cis»: органик бус химийн лаборатори (салбар chinorg) — хүчил, суурь, давс, тунадас, комплекс.
   acb  — хүчил ба суурийн ерөнхий шинж: бодис × урвалжийн матриц (лакмус, Zn, Mg, CaCO₃, CuO, саармагжуулалт, CO₂, NH₄Cl), хийн сорил
          (H₂, CO₂, NH₃); 12 В-ын чийдэн + амперметртэй дамжуулалтын багаж (лабын өргөгчөөр аягыг өргөж электрод дүрнэ):
          хүчтэй — Λ = Λ° − (A + BΛ°)·√c/(1 + √c), сул — Оствальдын α; ионы бөөмсийн загвар; Аррениус/Брёнстед; үл мэдэгдэх X (seed).
   salt — давсны ангилал (хэвийн, хүчиллэг, суурилаг, давхар, комплекс — лонхыг тавиурт ангилна); гидролиз: протоны тэнцвэрийн ерөнхий
          бодолт (олон шатлалт Ka) → pH, универсал индикатор, pH-метр, таамаг ↔ хэмжилт; давсны урвал (Fe + CuSO₄, Al³⁺/CO₃²⁻ харилцан
          гидролиз, NaHCO₃ ба CuSO₄·5H₂O-ийн дулааны задрал); үл мэдэгдэх давс X (seed).
   prec — хоёр уусмал холих: шингэрүүлэлт, Q ↔ K_sp, тунадасны хэмжээ ((c_M − m·x)^m·(c_A − a·x)^a = K_sp), өнгө, ионы товчилсон
          тэгшитгэл, уусах чанарын хүснэгт (6×6, Р/М/Н); сонгомол тунадасжуулалт (Cl⁻/I⁻, Мор, Ba²⁺/Ca²⁺, Mg²⁺/Ca²⁺) бюреткээр — lg[ион]–V.
   cplx — комплексын 3D загвар (шугаман, тетраэдр, хавтгай дөрвөлжин, октаэдр; 13 комплекс, цис/транс), исэлдэлтийн зэрэг/КТ/геометр/нэршлийн
          сорил; Cu²⁺ + NH₃ титрлэлт: Cu(OH)₂↓ ба [Cu(NH₃)ₙ]²⁺ (lg β₁…β₄, K_sp, K_b) тэнцвэрийн бодолт, өнгө, хэлбэрийн тархалт.
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Санамсаргүй тоо — зөвхөн seed-тэй mulberry32 (snap-д); кадр бүрд геометр, материал,
   канвас үүсгэхгүй; давтагдах биет — InstancedMesh; канвас ≤ 10 Гц. K_sp, Ka, Λ°, lg β — 25 °C-ийн лавлах утга; бусад нь «сургалтын». */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= туслахууд ======================= */
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const num = (v, a, b, d) => clamp(fin(+v, d), a, b);
const oneOf = (v, list, d) => list.includes(v) ? v : d;
const nf = (v, d = 2) => Number.isFinite(v) ? (v < 0 ? "−" : "") + Math.abs(v).toFixed(d) : "—";
const SUPC = { "-": "⁻", 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹" };
const sup = (s) => String(s).split("").map((c) => SUPC[c] || c).join("");
const sci = (v, d = 1) => {
  if (!Number.isFinite(v)) return "—"; if (v <= 0) return "0";
  let e = Math.floor(Math.log10(v) + 1e-12), m = v / 10 ** e; if (+m.toFixed(d) >= 10) { m /= 10; e++; }
  return e >= -2 && e <= 3 ? nf(v, Math.max(0, d + 1 - e)) : m.toFixed(d) + "·10" + sup(e);
};
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
function rng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
let seedN = 0;
const newSeed = () => (((Date.now() % 1e9) + 7919 * ++seedN) * 2654435761 >>> 0) || 1;
const hstr = (s) => { let h = 5381; for (let i = 0; i < s.length; i++) h = (Math.imul(h, 33) ^ s.charCodeAt(i)) >>> 0; return h; };
const isLow = () => (typeof innerWidth === "number" && innerWidth < 760) || (navigator.deviceMemory || 8) < 4;
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
const hex2rgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const mixc = (a, b, t) => { const A = hex2rgb(a), B = hex2rgb(b); t = clamp(fin(t), 0, 1); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
const ease = (k) => k * k * (3 - 2 * k);
const ok = (b) => b ? "✓" : "✗";
const setL = (lb, t) => { lb.set(t); lb.show(!!t); }; // хоосон HTML шошгыг нууна
const cm_ = (b) => `<span style="color:${b ? "#047857" : "#b91c1c"}">${b ? "✓" : "✗"}</span>`;
// өөрийн (хуваалцдаггүй) материал — өнгийг нь өөрчилж болно; paint — өнгө өөрчлөгдсөн үед л шинэчилнэ
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.55, metalness: o.m ?? 0 });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 0; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  m.userData.hex = hex; return m;
};
const glowMat = (X, hex) => new T.MeshBasicMaterial({ color: X.col(hex), transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false });
const paint = (X, m, hex) => { if (m.userData.hex !== hex) { m.userData.hex = hex; m.color.copy(X.col(hex)); } };
const _m4 = T ? new T.Matrix4() : null, _v = T ? new T.Vector3() : null, _v2 = T ? new T.Vector3() : null, _q = T ? new T.Quaternion() : null;
const _s = T ? new T.Vector3() : null, _c = T ? new T.Color() : null, UPV = T ? new T.Vector3(0, 1, 0) : null;
function imesh(X, geo, mt, n, parent) {
  const m = new T.InstancedMesh(geo, mt, n); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; (parent || X.g).add(m);
  for (let i = 0; i < n; i++) { hide(m, i); m.setColorAt(i, _c.setRGB(1, 1, 1)); } return m;
}
function put(im, i, x, y, z, s = 1) { _m4.makeScale(s, s, s); _m4.setPosition(x, y, z); im.setMatrixAt(i, _m4); }
function hide(im, i) { _m4.makeScale(0, 0, 0); im.setMatrixAt(i, _m4); }
// a → b цилиндр (геометр: өндөр 1, төвтэй)
function putBond(im, i, a, b, r) { _v.subVectors(b, a); const len = _v.length(); _q.setFromUnitVectors(UPV, _v.normalize()); _v2.addVectors(a, b).multiplyScalar(0.5);
  _m4.compose(_v2, _q, _s.set(r, len, r)); im.setMatrixAt(i, _m4); }
const U = (im) => { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; };
const setCol = (im, i, hex) => im.setColorAt(i, _c.set(hex).convertSRGBToLinear());
// дараалсан хөдөлгөөн: seq(хугацаа, fn(зөөлрүүлсэн k, шугаман k), дуусахад)
function queue() {
  const q = [];
  const K = {
    seq(d, fn, done) { q.push({ d, fn, done, t: 0 }); return K; },
    run(dt) { let left = dt, n = 0; while (q.length && left > 0 && n++ < 16) { const a = q[0]; a.t += left; const k = a.d > 0 ? Math.min(1, a.t / a.d) : 1; if (a.fn) a.fn(ease(k), k);
      if (k >= 1) { left = a.t - a.d; q.shift(); if (a.done) a.done(); } else left = 0; } },
    busy: () => q.length > 0,
    clear() { q.length = 0; },
    hop(o, to, top, d, done) { let f = null; return K.seq(d, (e, k) => { if (!f) f = [o.position.x, o.position.y, o.position.z]; const up = Math.max(0, top - Math.max(f[1], to[1]));
      o.position.set(lerp(f[0], to[0], e), lerp(f[1], to[1], e) + up * Math.sin(Math.PI * k), lerp(f[2], to[2], e)); }, done); },
  };
  return K;
}
// универсал индикаторын өнгө (pH 0…14)
const UIS = [[0, "#c81e1e"], [2, "#e8401c"], [3, "#f2711c"], [4, "#f6a019"], [5, "#f3cf1f"], [6, "#c9d630"], [7, "#5fb847"], [8, "#2fa58f"], [9, "#2f7fc4"], [10, "#3d4fb0"], [11, "#5b3a9e"], [12,
  "#6a2c8c"], [14, "#5a1f6e"]];
const uiCol = (pH) => { pH = clamp(fin(pH, 7), 0, 14); for (let i = 1; i < UIS.length; i++) if (pH <= UIS[i][0]) return mixc(UIS[i - 1][1], UIS[i][1],
  (pH - UIS[i - 1][0]) / (UIS[i][0] - UIS[i - 1][0])); return UIS[UIS.length - 1][1]; };
const KW = 1e-14;
// Протоны тэнцвэр: sys = [{c, ka:[Ka1, Ka2, …], h: нэмсэн хэлбэрийн салдаг протоны тоо}] → H + Σc(n̄ − h) − K_w/H = 0, lg[H⁺]-ээр хуваах арга
function nbar(H, ka) { const N = ka.length; let w = 1, D = 1, S = N; for (let j = 1; j <= N; j++) { w *= ka[j - 1] / H; D += w; S += (N - j) * w; } return S / D; }
function solvePH(sys) {
  let lo = -15, hi = 1;
  for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2, H = 10 ** m; let f = H - KW / H; for (const s of sys) f += s.c * (nbar(H, s.ka) - s.h); if (f > 0) hi = m; else lo = m; }
  return -(lo + hi) / 2;
}
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
// самбар (тулгууртай дэлгэц) → {g, scr}
function board(X, w, h, o = {}) {
  const g = new T.Group(), y0 = o.y0 ?? 0.3;
  [-1, 1].forEach((s) => { const l = X.cyl(0.04, 0.04, y0 + h, "#64748b", { m: 0.6 }); l.position.set(s * (w / 2 - 0.15), 0, -0.06); g.add(l); });
  const fr = X.rbox(w + 0.14, h + 0.14, 0.07, 0.03, "#1e293b"); fr.position.set(0, y0 - 0.07, -0.05); g.add(fr);
  const scr = X.screen(w, h, { px: o.px || 900, bg: o.bg || "#f8fafc" }); scr.mesh.position.set(0, y0 + h / 2, 0.0); g.add(scr.mesh);
  return { g, scr };
}

const M = {};

/* ======================= acb — хүчил ба суурийн шинж, хүчтэй ба сул электролит ======================= */
M.acb = (X) => {
  const P = X.p, K = queue(), LOWQ = isLow(), vr = rng(9137);
  // Дамжуулалтын дээж: k — s хүчтэй, w сул, n электролит биш; L0 — хязгаарын молийн дамжуулал Λ°, См·см²/моль (25 °C); K — Ka/Kb
  const SMP = {
    hcl: { f: "HCl", n: "HCl (давсны хүчил)", k: "s", L0: 426.1, ca: "H₃O⁺", an: "Cl⁻", bl: "HCl + H₂O → H₃O⁺ + Cl⁻", conj: "HCl/Cl⁻ · H₃O⁺/H₂O" },
    ch3cooh: { f: "CH₃COOH", n: "CH₃COOH (цууны хүчил)", k: "w", L0: 390.7, K: 1.75e-5, ca: "H₃O⁺", an: "CH₃COO⁻", mo: "CH₃COOH", bl: "CH₃COOH + H₂O ⇌ H₃O⁺ + CH₃COO⁻", conj: "CH₃COOH/CH₃COO⁻" },
    naoh: { f: "NaOH", n: "NaOH (натрийн гидроксид)", k: "s", L0: 248.7, ca: "Na⁺", an: "OH⁻", bl: "NaOH → Na⁺ + OH⁻", conj: "H₂O/OH⁻" },
    nh3: { f: "NH₃·H₂O", n: "NH₃·H₂O (аммиакийн ус)", k: "w", L0: 271.9, K: 1.8e-5, ca: "NH₄⁺", an: "OH⁻", mo: "NH₃", bl: "NH₃ + H₂O ⇌ NH₄⁺ + OH⁻", conj: "NH₄⁺/NH₃ · H₂O/OH⁻" },
    nacl: { f: "NaCl", n: "NaCl (натрийн хлорид)", k: "s", L0: 126.4, ca: "Na⁺", an: "Cl⁻", bl: "NaCl → Na⁺ + Cl⁻ (протон шилжихгүй)", conj: "—" },
    mix: { f: "CH₃COOH+NH₃", n: "CH₃COOH + NH₃·H₂O (1:1 холимог)", k: "s", L0: 114.4, half: true, ca: "NH₄⁺", an: "CH₃COO⁻", bl: "CH₃COOH + NH₃ → NH₄⁺ + CH₃COO⁻", conj: "CH₃COOH/CH₃COO⁻ · NH₄⁺/NH₃" },
    sugar: { f: "C₁₂H₂₂O₁₁", n: "Сахарозын уусмал", k: "n", mo: "C₁₂H₂₂O₁₁", bl: "молекулаараа уусна — ион үүсэхгүй", conj: "—" },
    water: { f: "H₂O", n: "Нэрмэл ус", k: "n", water: true, bl: "2H₂O ⇌ H₃O⁺ + OH⁻ (K_w = 10⁻¹⁴)", conj: "H₃O⁺/H₂O · H₂O/OH⁻" },
    x: { f: "X", n: "Үл мэдэгдэх уусмал X" },
  };
  // Урвалын бодис: t — a хүчил / b суурь; s — 1 хүчтэй; H — [H⁺]-ийн үйлчлэх концентрац (хурдны загварт, сургалтын)
  const SUB = {
    hcl: { f: "HCl", n: "HCl 1 М", t: "a", s: 1, H: 1, cu: "#3fae9b" }, h2so4: { f: "H₂SO₄", n: "H₂SO₄ 0.5 М", t: "a", s: 1, H: 0.51, cu: "#3d8fe0" },
    ch3cooh: { f: "CH₃COOH", n: "CH₃COOH 1 М", t: "a", s: 0, H: 4.2e-3, cu: "#4a90d9" }, naoh: { f: "NaOH", n: "NaOH 1 М", t: "b", s: 1 },
    caoh2: { f: "Ca(OH)₂", n: "Ca(OH)₂ — шохойн ус", t: "b", s: 1 }, nh3: { f: "NH₃·H₂O", n: "NH₃·H₂O 1 М", t: "b", s: 0 }, x: { f: "X", n: "Үл мэдэгдэх X" },
  };
  const RG = { lit: "Лакмус цаас", zn: "Цайр Zn (мөхлөг)", mg: "Магни Mg (тууз)", caco3: "Гантиг CaCO₃", cuo: "Зэсийн исэл CuO (халаана)", neut: "Саармагжуулалт (фенолфталеинтэй)",
    co2: "CO₂ хий нэвтрүүлэх", nh4: "NH₄Cl нэмж халаах" };
  const RGC = { zn: "#9aa3ad", mg: "#dfe3e8", caco3: "#ece9e2", cuo: "#1c1c1c", nh4: "#f8fafc" };
  const XS = ["hcl", "ch3cooh", "naoh", "nh3"], XN = { hcl: "хүчтэй хүчил", ch3cooh: "сул хүчил", naoh: "хүчтэй суурь", nh3: "сул суурь" };
  const KC = { s: "хүчтэй электролит", w: "сул электролит", n: "электролит биш" };
  let seed = newSeed(), xId = "hcl";
  const pickX = () => { xId = XS[Math.floor(rng(seed)() * XS.length) % XS.length]; };
  const sk = (k) => k === "x" ? xId : k;

  /* ---- урвалын матриц ---- */
  function rx(k, rg) {
    const s = SUB[k], A = s.t === "a", weak = !s.s;
    const none = (why) => ({ ok: 0, cls: "none", obs: "үзэгдэх өөрчлөлтгүй", eq: why, ion: "—", tau: 1.5, solid: 1 });
    if (rg === "lit") return { ok: 1, cls: "ind", tau: 1.2, solid: 1, strip: A ? "#d0302f" : "#2f5fc8", obs: A ? "лакмус улаан болно" : "лакмус хөх болно",
      eq: A ? "хүчиллэг орчин — H₃O⁺ (H⁺)" : "шүлтлэг орчин — OH⁻", ion: A ? "H⁺" : "OH⁻" };
    if (rg === "zn" || rg === "mg") {
      const Mt = rg === "zn" ? "Zn" : "Mg";
      if (!A) return none(rg === "zn" ? "Zn амфотер — зөвхөн өтгөн халуун шүлттэй урвална" : "Mg шүлттэй урвалд орохгүй");
      const r = (rg === "mg" ? 1 : 0.4) * Math.sqrt(s.H);
      return { ok: 1, cls: "metal", gas: "H₂", rate: r, tau: clamp(7 / r, 5, 40), solid: 0.35, dT: rg === "mg" ? 4 : 2,
        obs: `${Mt} уусч H₂ хий ${r > 0.5 ? "хүчтэй" : r > 0.15 ? "дунд зэрэг" : "удаан"} ялгарна`,
        eq: k === "h2so4" ? `${Mt} + H₂SO₄ → ${Mt}SO₄ + H₂↑` : k === "hcl" ? `${Mt} + 2HCl → ${Mt}Cl₂ + H₂↑` : `${Mt} + 2CH₃COOH → ${Mt}(CH₃COO)₂ + H₂↑`,
        ion: weak ? `${Mt} + 2CH₃COOH → ${Mt}²⁺ + 2CH₃COO⁻ + H₂↑` : `${Mt} + 2H⁺ → ${Mt}²⁺ + H₂↑` };
    }
    if (rg === "caco3") {
      if (!A) return none("карбонат шүлттэй урвалд орохгүй");
      const film = k === "h2so4", r = Math.sqrt(s.H) * 0.8;
      return { ok: 1, cls: "carb", gas: "CO₂", rate: r, tau: clamp(8 / r, 6, 40), stop: film ? 0.18 : 1, solid: film ? 0.9 : 0.45,
        obs: film ? "эхэндээ CO₂ ялгарч удалгүй зогсоно — CaSO₄ бүрхүүл" : `гантиг уусч CO₂ хий ${r > 0.4 ? "хүчтэй" : "удаан"} ялгарна`,
        eq: film ? "CaCO₃ + H₂SO₄ → CaSO₄ + H₂O + CO₂↑" : k === "hcl" ? "CaCO₃ + 2HCl → CaCl₂ + H₂O + CO₂↑" : "CaCO₃ + 2CH₃COOH → Ca(CH₃COO)₂ + H₂O + CO₂↑",
        ion: weak ? "CaCO₃ + 2CH₃COOH → Ca²⁺ + 2CH₃COO⁻ + H₂O + CO₂↑" : film ? "CaCO₃ + 2H⁺ + SO₄²⁻ → CaSO₄ + H₂O + CO₂↑" : "CaCO₃ + 2H⁺ → Ca²⁺ + H₂O + CO₂↑" };
    }
    if (rg === "cuo") {
      if (!A) return none("суурилаг оксид шүлттэй урвалд орохгүй");
      return { ok: 1, cls: "oxide", heat: 1, tau: weak ? 22 : 9, solid: 0.08, col: s.cu, op: 0.62,
        obs: `халаахад хар CuO уусч уусмал ${k === "hcl" ? "цэнхэр ногоон (CuCl₂)" : "цэнхэр"} болно`,
        eq: k === "hcl" ? "CuO + 2HCl → CuCl₂ + H₂O" : k === "h2so4" ? "CuO + H₂SO₄ → CuSO₄ + H₂O" : "CuO + 2CH₃COOH → Cu(CH₃COO)₂ + H₂O",
        ion: weak ? "CuO + 2CH₃COOH → Cu²⁺ + 2CH₃COO⁻ + H₂O" : "CuO + 2H⁺ → Cu²⁺ + H₂O" };
    }
    if (rg === "neut") {
      const dT = A ? (weak ? 6.7 : 6.8) : k === "caoh2" ? 0.5 : k === "nh3" ? 6.2 : 6.8;
      return { ok: 1, cls: "neut", tau: 3, dT, c0: A ? "#eef3f8" : "#e0218a", op0: A ? 0.3 : 0.55, col: A ? "#e0218a" : "#eef3f8", op: A ? 0.55 : 0.3,
        obs: A ? `NaOH нэмэхэд саармагжиж илүүдэл дусалд ягаан болно; Δt ≈ +${dT} °C` : `HCl нэмэхэд ягаан өнгө арилна; Δt ≈ +${dT} °C`,
        eq: A ? (k === "h2so4" ? "H₂SO₄ + 2NaOH → Na₂SO₄ + 2H₂O" : k === "hcl" ? "HCl + NaOH → NaCl + H₂O" : "CH₃COOH + NaOH → CH₃COONa + H₂O")
          : k === "naoh" ? "NaOH + HCl → NaCl + H₂O" : k === "caoh2" ? "Ca(OH)₂ + 2HCl → CaCl₂ + 2H₂O" : "NH₃·H₂O + HCl → NH₄Cl + H₂O",
        ion: A ? (weak ? "CH₃COOH + OH⁻ → CH₃COO⁻ + H₂O" : "H⁺ + OH⁻ → H₂O") : k === "nh3" ? "NH₃·H₂O + H⁺ → NH₄⁺ + H₂O" : "OH⁻ + H⁺ → H₂O" };
    }
    if (rg === "co2") {
      if (A) return none("хүчиллэг оксид хүчилтэй урвалд орохгүй");
      if (k === "caoh2") return { ok: 1, cls: "acox", tau: 4, blow: 1, col: "#f2f2ef", op: 0.88, obs: "шохойн ус цайрч булингартана — CaCO₃↓", eq: "Ca(OH)₂ + CO₂ → CaCO₃↓ + H₂O",
        ion: "Ca²⁺ + 2OH⁻ + CO₂ → CaCO₃↓ + H₂O" };
      return { ok: 1, cls: "acox", tau: 4, blow: 1, obs: "үзэгдэх өөрчлөлтгүй — CO₂ шингэж карбонат үүснэ", eq: k === "naoh" ? "2NaOH + CO₂ → Na₂CO₃ + H₂O" : "2NH₃·H₂O + CO₂ → (NH₄)₂CO₃ + H₂O",
        ion: k === "naoh" ? "2OH⁻ + CO₂ → CO₃²⁻ + H₂O" : "2NH₃·H₂O + CO₂ → 2NH₄⁺ + CO₃²⁻ + H₂O" };
    }
    if (A) return none("аммонийн давс хүчилтэй урвалд орохгүй");
    if (k === "nh3") return none("аммиакийн усанд NH₃ аль хэдийн бий — шинэ урвалгүй");
    return { ok: 1, cls: "nh4", heat: 1, gas: "NH₃", rate: 0.3, tau: 6, solid: 0.2, obs: "халаахад цочмог үнэртэй NH₃ хий ялгарна",
      eq: k === "naoh" ? "NH₄Cl + NaOH → NaCl + NH₃↑ + H₂O" : "2NH₄Cl + Ca(OH)₂ → CaCl₂ + 2NH₃↑ + 2H₂O", ion: "NH₄⁺ + OH⁻ → NH₃↑ + H₂O" };
  }

  /* ---- дамжуулалт: 12 В, чийдэн 120 Ом (12 В · 0.1 А), эсийн тогтмол 0.2 см⁻¹ (сургалтын) ---- */
  const KCELL = 0.2, VS = 12, RB = 120, KAPW = 1.0e-6;
  function cond(key, c) {
    const s = SMP[sk(key)]; let kap = KAPW, alpha = 0, Lm = 0;
    if (s.k === "s") { const ce = s.half ? c / 2 : c, r = Math.sqrt(ce); Lm = s.L0 - (60.2 + 0.229 * s.L0) * r / (1 + r); alpha = 1; kap += Lm * ce / 1000; }
    else if (s.k === "w") { alpha = (-s.K + Math.sqrt(s.K * s.K + 4 * s.K * c)) / (2 * c); Lm = alpha * s.L0; kap += Lm * c / 1000; }
    else if (!s.water) kap = 1.5e-6;
    const g = 1 + 0.03 * (rng(seed ^ hstr(key + ":" + c))() - 0.5); // багажийн алдаа ±1.5 % (seed)
    const I = VS / (RB + KCELL / kap) * g;
    return { kap, alpha, Lm, I, lum: clamp((I / 0.1) ** 1.8, 0, 1) };
  }
  const lamp = (l) => l > 0.45 ? "тод асна" : l > 0.03 ? "бүдэг асна" : "асахгүй";

  /* ---- 3D: дамжуулалтын багаж ---- */
  const CX = -4.3, CZ = 0.35, JLO = 0.25, JHI = 1.45;
  X.tag(X.add(X.rbox(1.8, 0.1, 1.5, 0.03, "#475569", { m: 0.3 }), CX, 0, CZ), "Лабораторийн өргөгч — аягыг өргөж электродыг уусмалд дүрнэ");
  const jTop = X.add(X.rbox(1.8, 0.08, 1.5, 0.03, "#64748b", { m: 0.3 }), CX, JLO, CZ), armG = new T.BoxGeometry(1.75, 0.045, 0.05), arms = [];
  for (const s of [-1, 1]) for (const z of [-0.55, 0.55]) { const a = new T.Mesh(armG, X.mat("#a3aab5", { m: 0.7, r: 0.3 })); X.add(a, CX, 0, CZ + z); arms.push([a, s]); }
  const bk = X.vessel("beaker", { r: 0.8, h: 1.5, color: "#eef3f8", op: 0.3, level: 0.62 }); X.add(bk.g, CX, JLO + 0.08, CZ);
  X.tag(bk.g, "Шилэн аяга 250 мл — шинжлэх уусмал");
  let jh = JLO;
  function placeJack() {
    jTop.position.y = jh; bk.g.position.y = jh + 0.08; const ang = Math.asin(clamp((jh - 0.1) / 1.75, 0, 0.99));
    for (const [a, s] of arms) { a.position.y = 0.1 + (jh - 0.1) / 2; a.rotation.z = s * ang; }
  }
  X.add(X.rbox(0.9, 0.08, 0.7, 0.03, "#334155"), CX, 0, CZ - 1.3);
  X.add(X.cyl(0.05, 0.05, 3.62, "#c7ccd4", { m: 0.85, r: 0.25 }), CX, 0.08, CZ - 1.3);
  X.add(X.cyl(0.035, 0.035, 1.3, "#c7ccd4", { m: 0.85, r: 0.25 }), CX, 3.6, CZ - 1.3).rotation.x = Math.PI / 2;
  X.tag(X.add(X.rbox(1.3, 0.16, 0.34, 0.04, "#1e293b"), CX, 3.5, CZ), "Электродын барьц");
  [-1, 1].forEach((s) => {
    X.tag(X.add(X.cyl(0.05, 0.05, 1.56, "#27272a", { r: 0.75 }), CX + s * 0.35, 1.95, CZ), s < 0 ? "Графит электрод (−), катод" : "Графит электрод (+), анод");
    X.add(X.cyl(0.06, 0.06, 0.12, s < 0 ? "#111827" : "#dc2626", { r: 0.4 }), CX + s * 0.35, 3.66, CZ);
    const t = X.text(s < 0 ? "−" : "+", { w: 0.2, size: 64, color: "#f8fafc" }); X.add(t, CX + s * 0.35, 3.58, CZ + 0.18);
  });
  const NP = LOWQ ? 40 : 80, pim = imesh(X, new T.SphereGeometry(1, 10, 8), own(X, "#ffffff", { r: 0.35 }), NP, bk.g);
  X.tag(pim, "Бөөмсийн загвар: улаан — катион, цэнхэр — анион, саарал — молекул (масштабгүй)");
  const pp = new Float32Array(NP * 3), pt = new Int8Array(NP).fill(-1);
  const BX = CX - 2.15, BZ = CZ - 0.35;
  X.add(X.rbox(0.9, 0.3, 0.9, 0.06, "#1f2937", { r: 0.5 }), BX, 0, BZ);
  X.add(X.cyl(0.17, 0.2, 0.36, "#b7bcc4", { m: 0.8, r: 0.3 }), BX, 0.3, BZ);
  const bulb = X.add(X.sphere(0.36, X.glass(), { seg: 28 }), BX, 1.0, BZ); bulb.renderOrder = 2; X.tag(bulb, "Чийдэн 12 В, 0.1 А — гүйдлээр гэрэлтэнэ");
  const filM = own(X, "#57534e", { e: "#ffb347", ei: 0 }); X.add(new T.Mesh(new T.TorusGeometry(0.09, 0.013, 6, 20), filM), BX, 0.98, BZ);
  const glowM = glowMat(X, "#ffd27a"), glow = X.add(new T.Mesh(new T.SphereGeometry(0.66, 20, 14), glowM), BX, 1.0, BZ); glow.renderOrder = 5;
  const psu = X.device({ w: 1.7, h: 1.1, d: 1.2, color: "#e2e8f0", label: "Тэжээл", screen: { w: 1.25, h: 0.4, y: 0.78 }, knobs: [[-0.5, 0.3, "#111827"], [0.5, 0.3, "#dc2626"]] });
  X.add(psu.g, CX - 2.5, 0, CZ - 2.35, 0.25); X.tag(psu.g, "Тогтмол гүйдлийн тэжээл 12 В"); psu.scr.set(["12.0 В ="]);
  const amm = X.device({ w: 1.5, h: 1.0, d: 1.1, color: "#eef2f7", label: "мА", screen: { w: 1.15, h: 0.42, y: 0.68 } });
  X.add(amm.g, CX + 2.05, 0, CZ - 1.55, -0.3); X.tag(amm.g, "Миллиамперметр");
  X.wire([CX - 2.2, 0.32, CZ - 1.8], [BX - 0.3, 0.2, BZ], "#dc2626", { sag: 0.15 });
  X.wire([BX + 0.3, 0.2, BZ], [CX - 0.35, 3.72, CZ], "#dc2626", { sag: 0.6 });
  X.wire([CX + 0.35, 3.72, CZ], [CX + 1.75, 0.5, CZ - 1.05], "#111827", { sag: 0.6 });
  X.wire([CX + 2.4, 0.5, CZ - 1.15], [CX - 2.95, 0.32, CZ - 1.9], "#111827", { sag: 0.1, dz: -0.6 });
  const leg = X.screen(1.8, 0.48, { px: 360, bg: "#f8fafc" }); X.add(leg.mesh, CX, 0.26, CZ + 1.22); leg.mesh.rotation.x = -1.0;
  const lbI = X.label("", [CX + 2.05, 1.35, CZ - 1.55], { cls: "big" }), lbS = X.label("", [CX, 4.05, CZ]);

  /* ---- 3D: урвалын хэсэг ---- */
  const RX = 3.3, RZ = 0.45;
  const st = X.stand(4.2); X.add(st.g, RX - 0.2, 0, RZ + 0.55); X.tag(st.g, "Штатив, сорьцны хавчаар");
  const anc = st.clamp(3.05, 1.25, 0);
  const tb = X.vessel("tube", { r: 0.3, h: 1.9, color: "#eef3f8", op: 0.3, level: 0.36 }); anc.add(tb.g); tb.g.position.y = -1.3; X.tag(tb.g, "Сорьц");
  const brn = X.burner(); brn.g.scale.set(1, 0.72, 1); X.add(brn.g, RX, 0.22, RZ); X.tag(brn.g, "Спиртэн дэн — CuO ба NH₄Cl-ийн урвалд халаана");
  const chk = imesh(X, new T.DodecahedronGeometry(1, 0), own(X, "#ffffff", { r: 0.6 }), 7, tb.g);
  const gas = X.bubbles({ parent: tb.g, r: 0.17, y0: 0.12, y1: () => tb.y, size: 0.028, n: LOWQ ? 28 : 55, speed: 0.9 });
  const dish = X.add(X.cyl(0.5, 0.42, 0.07, X.glass(), { seg: 32 }), RX + 1.75, 0, RZ + 1.15); dish.renderOrder = 2; X.tag(dish, "Урвалжийн таваг");
  const dch = imesh(X, new T.DodecahedronGeometry(1, 0), own(X, "#ffffff", { r: 0.6 }), 6);
  const stripM = own(X, "#8b5cf6", { r: 0.8 }), strip = X.add(X.box(0.08, 0.6, 0.012, stripM), RX + 2.75, 0.02, RZ + 1.3); X.tag(strip, "Лакмус цаас");
  const SREST = [RX + 2.75, 0.02, RZ + 1.3]; strip.rotation.x = -Math.PI / 2;
  const spl = new T.Group(); X.g.add(spl); const SPREST = [RX + 1.6, 0.05, RZ + 2.05];
  { const w = X.box(0.05, 0.9, 0.05, "#c8a165", { r: 0.8 }); w.position.y = -0.9; spl.add(w); }
  const flM = glowMat(X, "#ff9d3d"), fl = new T.Mesh(new T.ConeGeometry(0.06, 0.22, 10, 1, true), flM); fl.position.y = 0.1; flM.opacity = 0.85; fl.visible = false; spl.add(fl);
  spl.position.set(...SPREST); spl.rotation.z = Math.PI / 2; X.tag(spl, "Модон хэлтэрхий — хийн сорил");
  const flashM = glowMat(X, "#ffcf6b"), flash = X.add(new T.Mesh(new T.SphereGeometry(0.4, 16, 12), flashM), RX, 3.75, RZ); flash.visible = false;
  const BOT = ["hcl", "h2so4", "ch3cooh", "naoh", "caoh2", "nh3", "x"], bots = BOT.map((k, i) => {
    const b = X.bottle({ label: SUB[k].f, h: 0.95, r: 0.27, color: k === "x" ? "#334155" : SUB[k].t === "a" ? "#7c5a2b" : "#0e7490" });
    X.add(b, 1.6 + i * 0.8, 0, -2.55); X.tag(b, "Урвалж: " + SUB[k].n, () => { X.setParam("sub", k); dishShow(); }); return b;
  });
  const lbT = X.label("", [RX - 0.9, 3.9, RZ]);

  /* ---- төлөв ---- */
  let up = false, cm = null, lumS = 0, recs = {}, rxd = {}, gt = [], rxOn = false, rxP = 0, rxK = "hcl", rxR = "zn", info = null, dropY = 0;
  const recalc = () => { cm = cond(P.smp, +P.c); };
  const ylev = () => lerp(bk.prof.y0, bk.prof.y1, bk.level);
  function spawn(i, side) {
    const j = i * 3, a = vr() * TAU, r = Math.sqrt(vr()) * 0.6;
    pp[j] = side ? side * (0.25 + vr() * 0.3) : Math.cos(a) * r; pp[j + 1] = 0.15 + vr() * (ylev() - 0.3); pp[j + 2] = side ? (vr() - 0.5) * 0.8 : Math.sin(a) * r;
  }
  function comp() {
    const s = SMP[sk(P.smp)]; let ions = 0, mol = 0;
    if (s.k === "s") ions = NP; else if (s.k === "w") { const pr = Math.max(1, Math.round(cm.alpha * NP / 2)); ions = 2 * pr; mol = NP / 2 - pr; } else if (!s.water) mol = NP / 2;
    for (let i = 0; i < NP; i++) { const t = i < ions ? 1 + (i & 1) : i < ions + mol ? 0 : -1; pt[i] = t; if (t >= 0) { spawn(i); setCol(pim, i, t === 1 ? "#ef4444" : t === 2 ? "#3b82f6" : "#cbd5e1");
      } else hide(pim, i); }
    U(pim);
    const hidden = P.smp === "x";
    leg.set((c, W, H) => {
      const it = [["#ef4444", hidden ? "катион" : s.ca || "—"], ["#3b82f6", hidden ? "анион" : s.an || "—"], ["#cbd5e1", hidden ? "молекул" : s.mo || (s.water ? "H₂O" : "—")]];
      it.forEach(([cc, n], i) => { const x = 14 + i * (W - 20) / 3; c.fillStyle = cc; c.beginPath(); c.arc(x + 10, H / 2, 9, 0, TAU); c.fill(); txt(c, n, x + 24, H / 2, { f: F(17, 800), c: "#0f172a" }); });
    });
    lbS.set(`${hidden ? "X" : s.f} · ${P.c} М`);
  }
  function parts(dt, on) {
    const v = on ? 0.1 + 0.5 * Math.sqrt(clamp(cm.I / 0.1, 0, 1)) : 0, top = ylev() - 0.1;
    for (let i = 0; i < NP; i++) {
      const t = pt[i]; if (t < 0) continue; const j = i * 3;
      let x = pp[j] + (vr() - 0.5) * 0.03, y = pp[j + 1] + (vr() - 0.5) * 0.03, z = pp[j + 2] + (vr() - 0.5) * 0.03;
      if (t === 1) x -= v * dt; else if (t === 2) x += v * dt; // катион (−) катод руу, анион (+) анод руу
      if (on && ((t === 1 && x < -0.32) || (t === 2 && x > 0.32))) { spawn(i, t === 1 ? 1 : -1); x = pp[j]; y = pp[j + 1]; z = pp[j + 2]; }
      const r = Math.hypot(x, z); if (r > 0.62) { x *= 0.62 / r; z *= 0.62 / r; }
      y = clamp(y, 0.12, top); pp[j] = x; pp[j + 1] = y; pp[j + 2] = z;
      put(pim, i, x, y, z, t === 0 ? 0.062 : t === 1 ? 0.046 : 0.054);
    }
    U(pim);
  }
  function barsUpd() {
    const ks = Object.keys(recs).slice(-10);
    X.bars(ks.map((k) => { const [s, c] = k.split(":"), m = cond(s, +c), t = SMP[sk(s)].k;
      return [`${s === "x" ? "X" : SMP[s].f} ${c}`, +(m.I * 1000).toFixed(2), s === "x" ? "#64748b" : t === "s" ? "#dc2626" : t === "w" ? "#f59e0b" : "#94a3b8"]; }));
  }
  function recCond() {
    if (!up) return X.note("Эхлээд «Электрод дүрэх» — аягыг өргөж электродыг уусмалд дүрнэ", true);
    const key = P.smp, s = SMP[sk(key)], ans = P.cls, good = ans === s.k || (!!s.water && ans === "w"), m = cm;
    delete recs[key + ":" + P.c]; recs[key + ":" + P.c] = good ? 1 : 0;
    const Lms = (KCELL / (VS / m.I - RB) - KAPW) * 1000 / (s.half ? +P.c / 2 : +P.c);
    X.row(["Дамжуулалт", key === "x" ? "X" : s.f, P.c + " М", "чийдэн " + lamp(m.lum), `I = ${nf(m.I * 1000, 2)} мА; Λ = ${s.k === "n" ? "—" : nf(Lms, 1)}`, `${KC[ans]} ${ok(good)}`]);
    barsUpd(); X.step(1); X.note(good ? "✓ Ангилал зөв" : "✗ Ангилал буруу — гүйдэл ба чийдэнгийн гэрлийг дахин ажигла", !good);
  }
  function setStrip(hex, pos, flat) { paint(X, stripM, hex); strip.position.set(...pos); strip.rotation.x = flat ? -Math.PI / 2 : 0; }
  function dishShow() {
    const c = RGC[P.rg];
    for (let i = 0; i < 6; i++) { if (!c) { hide(dch, i); continue; } const a = i * 1.05;
      put(dch, i, RX + 1.75 + Math.cos(a) * 0.22, 0.1, RZ + 1.15 + Math.sin(a) * 0.22, P.rg === "mg" ? 0.05 : 0.065); setCol(dch, i, c); }
    U(dch); BOT.forEach((k, i) => { bots[i].position.y = k === P.sub ? 0.18 : 0; });
  }
  function tubePaint() {
    const e = rxOn || rxP > 0 ? ease(rxP) : 0, I = info;
    if (!I) { tb.setColor("#eef3f8", 0.3); for (let i = 0; i < 7; i++) hide(chk, i); U(chk); return; }
    tb.setColor(I.col ? mixc(I.c0 || "#eef3f8", I.col, e) : I.c0 || "#eef3f8", I.col ? lerp(I.op0 ?? 0.3, I.op ?? 0.5, e) : I.op0 ?? 0.3);
    const c = RGC[rxR], sc = lerp(1, I.solid ?? 1, e);
    for (let i = 0; i < 7; i++) { if (!c) { hide(chk, i); continue; } const a = i * 0.9, r = 0.05 + 0.022 * i;
      put(chk, i, Math.cos(a) * r, 0.09 + (i % 2) * 0.05 + dropY, Math.sin(a) * r, (rxR === "mg" ? 0.045 : 0.06) * sc); setCol(chk, i, c); }
    U(chk);
    if (rxR === "lit") setStrip(e > 0.3 ? I.strip : "#8b5cf6", [RX + 0.08, 1.75 + tb.y - 0.2, RZ], false);
  }
  function startRx() {
    if (rxOn) return X.note("Урвал явагдаж байна — дуусахыг хүлээнэ үү", true);
    rxK = P.sub; rxR = P.rg; info = rx(sk(rxK), rxR); rxP = 0; rxOn = false; dropY = 1.4; K.clear();
    setStrip("#8b5cf6", SREST, true); spl.position.set(...SPREST); spl.rotation.z = Math.PI / 2; fl.visible = false; flash.visible = false;
    tubePaint(); setL(lbT, `${SUB[rxK].f} + ${RG[rxR].split(" (")[0]}`);
    K.seq(0.5, (e) => { dropY = 1.4 * (1 - e); tubePaint(); }, () => { dropY = 0; rxOn = true; X.step(SUB[sk(rxK)].t === "a" ? 2 : 3); });
  }
  function finishRx() {
    rxOn = false; rxP = 1; const k = rxK + ":" + rxR, hid = rxK === "x";
    rxd[k] = info.ok; tubePaint();
    X.row(["Урвал", hid ? "X" : SUB[rxK].f, RG[rxR], info.obs, info.gas ? info.gas + "↑" : info.dT ? `Δt ≈ +${info.dT} °C` : "—", hid ? "(X-ийн тэгшитгэлийг өөрөө бич)" : info.ok ? info.ion : info.eq]);
    X.note(info.ok ? "Урвал дууслаа: " + info.obs : "Урвал явагдсангүй: " + info.eq, !info.ok);
  }
  function gasTest() {
    if (K.busy()) return;
    if (!info || !info.gas || rxP < 0.1) return X.note("Хий ялгарсан урвал алга — эхлээд Zn, Mg, CaCO₃ эсвэл NH₄Cl-тэй урвал явуул", true);
    const g = info.gas; if (!gt.includes(g)) gt.push(g); X.step(3);
    if (g === "NH₃") {
      setStrip("#d0302f", [RX + 2.75, 0.02, RZ + 1.3], true);
      K.hop(strip, [RX + 0.05, 3.7, RZ], 4.2, 0.6, () => { strip.rotation.x = 0; }).seq(0.8, (e) => paint(X, stripM, mixc("#d0302f", "#2f5fc8", e)));
      X.row(["Хийн сорил", g, "нойтон улаан лакмусыг аманд барих", "лакмус хөхөрнө", "шүлтлэг хий", "NH₃ ✓"]);
      return X.note("Нойтон улаан лакмус хөхөрлөө — NH₃ ✓");
    }
    spl.rotation.z = Math.PI; fl.scale.setScalar(1); fl.visible = true;
    K.hop(spl, [RX, 3.75, RZ], 4.6, 0.6, () => {
      if (g === "H₂") { flash.visible = true; K.seq(0.5, (e) => { flash.scale.setScalar(0.3 + e); flashM.opacity = 0.9 * (1 - e); }, () => { flash.visible = false; }); }
      else K.seq(0.6, (e) => fl.scale.setScalar(Math.max(0.001, 1 - e)));
    });
    X.row(["Хийн сорил", g, "шатаж буй хэлтэрхий аманд", g === "H₂" ? "«хуц» дуутай дэлбэрнэ" : "хэлтэрхий унтарна", g === "H₂" ? "шатамхай хий" : "шаталтыг дэмжихгүй", g + " ✓"]);
    X.note(g === "H₂" ? "«Хуц!» — устөрөгч ✓" : "Хэлтэрхий унтарлаа — CO₂ ✓ (шохойн усаар ч баталж болно)");
  }
  function summary() {
    const rk = Object.keys(recs), smp = new Set(rk.map((k) => k.split(":")[0])), nOk = rk.filter((k) => recs[k] === 1).length;
    const byC = {}; rk.forEach((k) => { const [s, c] = k.split(":"); (byC[c] ||= new Set()).add(SMP[sk(s)].k); });
    const cmp = Object.values(byC).some((q) => q.has("s") && q.has("w"));
    const aC = new Set(), bC = new Set();
    for (const k of Object.keys(rxd)) { if (!rxd[k]) continue; const [s, r] = k.split(":"), t = SUB[sk(s)].t, c = rx(sk(s), r).cls; (t === "a" ? aC : bC).add(c); }
    const xEv = rk.some((k) => k.startsWith("x:")) && Object.keys(rxd).some((k) => k.startsWith("x:")), xOk = P.xg === xId;
    const s1 = Math.min(20, 4 * smp.size), s2 = rk.length ? Math.round(20 * nOk / rk.length) : 0, s3 = cmp ? 10 : 0;
    const aL = ["metal", "carb", "oxide", "neut"].filter((c) => aC.has(c)), s4 = 5 * aL.length, s5 = Math.min(10, 5 * bC.size), s6 = gt.length ? 5 : 0, s7 = xOk ? (xEv ? 15 : 8) : 0;
    const sc = s1 + s2 + s3 + s4 + s5 + s6 + s7; X.step(4);
    // сул электролитийн Ka-г хэмжсэн гүйдлээс (Λ = κ/c, α = Λ/Λ°, Ka = cα²/(1 − α))
    const wk = rk.find((k) => SMP[sk(k.split(":")[0])].k === "w" && !k.startsWith("x:"));
    let kaTxt = "сул электролит хэмжээгүй";
    if (wk) { const [s, c] = wk.split(":"), m = cond(s, +c), d = SMP[s], L = (KCELL / (VS / m.I - RB) - KAPW) * 1000 / +c, a = L / d.L0, ka = +c * a * a / (1 - a);
      kaTxt = `${d.f} ${c} М: Λ = ${nf(L, 1)} См·см²/моль, α = ${nf(a * 100, 2)} %, K = ${sci(ka, 2)} (лавлах ${sci(d.K, 2)}, зөрүү ${nf(Math.abs(ka / d.K - 1) * 100, 0)} %)`; }
    X.result(`<b>Хүчил, суурь, электролит — ${sc}/100</b><br>` +
      `${cm_(s1 >= 20)} Дамжуулалт: ${smp.size} дээж хэмжсэн (5+) — ${s1}/20<br>${cm_(s2 >= 16)} Ангилал зөв: ${nOk}/${rk.length} — ${s2}/20<br>` +
      `${cm_(cmp)} Ижил концентрацид хүчтэй ба сул электролитыг харьцуулсан — ${s3}/10<br>` +
      `${cm_(s4 >= 20)} Хүчлийн шинж (металл, карбонат, суурилаг оксид, саармагжуулалт): ${aL.length}/4 — ${s4}/20<br>` +
      `${cm_(s5 >= 10)} Суурийн шинж: ${bC.size} төрөл — ${s5}/10<br>${cm_(s6 > 0)} Хийн сорил: ${gt.length ? gt.join(", ") : "—"} — ${s6}/5<br>` +
      `${cm_(xOk)} X = <b>${XN[xId]}</b> (${SMP[xId].f}); таны хариулт: ${P.xg === "none" ? "—" : XN[P.xg]}${xOk && !xEv ? " (нотолгоо дутуу: X-ийн дамжуулалт ба урвалыг хоёуланг нь хий)" : ""} — ${s7}/15<br>` +
      `Хэмжилтээс: ${kaTxt}.`);
    return sc;
  }

  const g10 = gate(10); let lastScr = "";
  const I = {
    title: "Хүчил, суурийн шинж ба электролитын дамжуулалт",
    goal: "Хүчил ба суурийн ерөнхий шинжийг <b>металл, карбонат, суурилаг оксид, шүлт, хүчиллэг оксид, аммонийн давстай</b> урвалаар шалгаж, ялгарсан хийг сорих; " +
      "<b>чийдэн ба миллиамперметртэй дамжуулалтын багажаар</b> уусмалуудын гүйдлийг хэмжиж <b>хүчтэй, сул электролит ба электролит бишийг</b> ялгах; " +
      "үзэгдлийг <b>Аррениус ба Брёнстед–Лоуригийн</b> онолоор тайлбарлаж үл мэдэгдэх X уусмалыг тодорхойлох.",
    kit: ["Дамжуулалтын багаж: 12 В тэжээл, 12 В 0.1 А чийдэн, миллиамперметр, графит электрод (эсийн тогтмол 0.2 см⁻¹ — сургалтын)", "Лабораторийн өргөгч, шилэн аяга 250 мл",
      "Уусмал: HCl, CH₃COOH, NaOH, NH₃·H₂O, NaCl, сахароз, нэрмэл ус (0.001–1 М)", "Сорьц, штатив, спиртэн дэн, модон хэлтэрхий", "Zn мөхлөг, Mg тууз, гантиг, CuO, NH₄Cl, лакмус цаас, фенолфталеин",
      "H₂SO₄ 0.5 М, Ca(OH)₂ (шохойн ус), CO₂ (Киппийн аппарат)", "Үл мэдэгдэх уусмал X"],
    theory: "<p><b>Аррениус:</b> хүчил усанд H⁺ (H₃O⁺), суурь OH⁻ ялгаруулна. <b>Брёнстед–Лоури:</b> хүчил — протон өгөгч, суурь — протон хүлээн авагч; хүчил протоноо өгөөд " +
      "<b>хосмог (коньюгат) суурь</b> болно: CH₃COOH/CH₃COO⁻, NH₄⁺/NH₃, H₃O⁺/H₂O. NH₃ OH бүлэггүй ч усны протоныг авч OH⁻ үүсгэдэг тул Брёнстедийн суурь.</p>" +
      "<p><b>Хүчлийн шинж:</b> идэвхтэй металл + хүчил → давс + H₂↑; карбонат + хүчил → CO₂↑; суурилаг оксид + хүчил → давс + ус; саармагжуулалт H⁺ + OH⁻ → H₂O (ΔH = −57.3 кЖ/моль). " +
      "<b>Суурийн шинж:</b> хүчиллэг оксид (CO₂) + шүлт; NH₄⁺ + OH⁻ → NH₃↑ + H₂O. Сул хүчлийн тэгшитгэлд молекулаар нь бичнэ.</p>" +
      "<p><b>Дамжуулалт:</b> κ = Λ·c/1000; хүчтэй электролит α ≈ 1, Λ = Λ° − (A + BΛ°)√c/(1 + √c) (A = 60.2, B = 0.229); сул электролитод Оствальдын хуулиар " +
      "α = (−K + √(K² + 4Kc))/(2c), Λ = α·Λ°. Λ° (См·см²/моль): HCl 426.1, CH₃COOH 390.7, NaOH 248.7, NH₃·H₂O 271.9, NaCl 126.4. K<sub>a</sub>(CH₃COOH) = 1.75·10⁻⁵, K<sub>b</sub>(NH₃) = 1.8·10⁻⁵. " +
      "Хэлхээ: I = U/(R<sub>чийдэн</sub> + K<sub>эс</sub>/κ); чийдэнгийн гэрэл ~ I² (сургалтын загвар). Хэмжсэн I-ээс Λ, α, K-г буцааж тооцож болно.</p>",
    safety: "Хамгаалах шил, бээлий, халад өмсөнө. Хүчлийг шингэлэхдээ <b>хүчлийг ус руу</b> бага багаар нэмнэ (эсрэгээр бүү). NaOH, H₂SO₄ идэмхий — арьсанд хүрвэл их усаар угаана. " +
      "H₂ шатамхай — дэнгээс хол цуглуулж, сорилыг бага хэмжээгээр хийнэ. NH₃-ийг үнэрлэхдээ гараараа сэвж үнэрлэнэ; халаалтыг татах шүүгээнд. " +
      "Дамжуулалтын багажид зөвхөн бага хүчдэл (12 В) — сүлжээний 220 В-оор бүү ажилла; электродыг солихын өмнө тэжээлийг салгаж, нэрмэл усаар зайлна.",
    steps: ["Дээж ба концентрацийг сонгоод «Электрод дүрэх» — гүйдэл, чийдэнгийн гэрэл, бөөмсийн загварыг ажигла",
      "Ангиллаа сонгоод «Дамжуулалтыг бүртгэх»; хүчтэй ба сул электролитыг ижил концентрацид харьцуул",
      "Хүчлийг (HCl, H₂SO₄, CH₃COOH) металл, карбонат, CuO, шүлттэй урвалд оруул",
      "Суурийн шинжийг (лакмус, саармагжуулалт, CO₂, NH₄Cl) шалгаж ялгарсан хийг «Хийг сорих»-оор батал",
      "X уусмалын дамжуулалт ба урвалаар түүнийг тодорхойлж «Дүгнэлт» дар"],
    params: [
      { k: "smp", n: "Дамжуулалтын дээж", opts: Object.keys(SMP).map((k) => [k, SMP[k].n]), v: "hcl" },
      { k: "c", n: "Концентраци", opts: [["0.001", "0.001 М"], ["0.01", "0.01 М"], ["0.1", "0.1 М"], ["1", "1 М"]], v: "0.1" },
      { k: "cls", n: "Таны ангилал (бүртгэхэд)", opts: [["s", KC.s], ["w", KC.w], ["n", KC.n]], v: "s" },
      { k: "sub", n: "Сорьц дахь бодис", opts: BOT.map((k) => [k, SUB[k].n]), v: "hcl" },
      { k: "rg", n: "Урвалж", opts: Object.keys(RG).map((k) => [k, RG[k]]), v: "zn" },
      { k: "xg", n: "X бол…", opts: [["none", "— тодорхойлоогүй —"]].concat(XS.map((k) => [k, XN[k]])), v: "none" },
    ],
    actions: [{ k: "dip", n: "Электрод дүрэх / өргөх", icon: "bolt", pri: true }, { k: "rec", n: "Дамжуулалтыг бүртгэх", icon: "rec" },
      { k: "add", n: "Урвалж нэмэх", icon: "flask", pri: true }, { k: "test", n: "Хийг сорих", icon: "fire" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Дээж (бүртгэсэн)", y: "Гүйдэл I, мА", type: "line", series: [{ n: "I, мА" }] },
    cols: ["Хэсэг", "Бодис", "Урвалж / c", "Ажиглалт", "Хэмжилт", "Дүгнэлт"],
    view: { pos: [-0.3, 7.6, 16.4], target: [-0.3, 1.7, 0] },
    reset() {
      seed = newSeed(); pickX(); up = false; jh = JLO; placeJack(); recs = {}; rxd = {}; gt = []; rxOn = false; rxP = 0; info = null; K.clear();
      setStrip("#8b5cf6", SREST, true); spl.position.set(...SPREST); spl.rotation.z = Math.PI / 2; fl.scale.setScalar(1); fl.visible = false; flash.visible = false;
      recalc(); comp(); dishShow(); tubePaint(); setL(lbT, ""); X.clearRows(); X.bars([]); X.result(null); lastScr = "";
    },
    onParam(k) {
      if (k === "smp" || k === "c") { recalc(); comp(); }
      if (k === "sub" || k === "rg") dishShow();
    },
    onAction(k, down) {
      if (down === false) return;
      if (k === "dip") { up = !up; X.step(0); X.note(up ? "Аяга өргөгдөж электрод уусмалд дүрэгдлээ" : "Аягыг буулгалаа — дээжээ сольж болно"); }
      else if (k === "rec") recCond();
      else if (k === "add") startRx();
      else if (k === "test") gasTest();
      else if (k === "chk") summary();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); K.run(dt);
      const tgt = up ? JHI : JLO; if (jh !== tgt) { jh += clamp(tgt - jh, -dt * 1.6, dt * 1.6); placeJack(); }
      const on = up && jh > JHI - 0.03; lumS += ((on ? cm.lum : 0) - lumS) * Math.min(1, dt * 8);
      filM.emissiveIntensity = 2.6 * lumS; glowM.opacity = 0.55 * Math.pow(lumS, 0.7); glow.visible = lumS > 0.004;
      parts(dt, on);
      if (rxOn && info) { rxP = Math.min(1, rxP + dt / info.tau); tubePaint(); if (rxP >= 1) finishRx(); }
      const gr = rxOn && info ? (info.gas && rxP < (info.stop ?? 1) ? clamp(0.25 + (info.rate || 0), 0, 1) * Math.pow(1 - rxP / (info.stop ?? 1), 0.4) : info.blow ? 0.65 : 0) : 0;
      gas.set(gr); brn.set(rxOn && info && info.heat ? 1 : 0);
      if (g10(dt)) { const s = up ? `${nf(cm.I * 1000, 2)} мА` : "0.00 мА"; if (s !== lastScr) { lastScr = s; amm.scr.set([s]); lbI.set("I = " + s); } }
    },
    read() {
      const s = SMP[sk(P.smp)], hid = P.smp === "x", m = cm, t = info && (rxOn || rxP >= 1) ? 22 + (info.dT || 0) * ease(rxP) : 22;
      return [["Дээж", `${hid ? "X" : s.f} · ${P.c} М`], ["Гүйдэл I", up ? nf(m.I * 1000, 2) : "0.00", "мА"], ["Чийдэн", up ? lamp(m.lum) : "хэлхээ салангид"],
        ["κ", up ? sci(m.kap * 1000, 2) : "—", "мСм/см"], ["Брёнстед хос", hid ? "?" : s.conj], ["Диссоциаци", hid ? "?" : s.bl],
        ["Сорьц", info ? `${rxK === "x" ? "X" : SUB[rxK].f} + ${RG[rxR].split(" (")[0]}: ` +
          (rxOn ? Math.round(rxP * 100) + " %" : rxP >= 1 ? (info.ok ? info.gas ? info.gas + "↑" : "явагдсан" : "урвалгүй") : "бэлтгэж байна") : "—"],
        ["t (сорьц)", nf(t, 1), "°C"]];
    },
    busy: () => K.busy() || rxOn || Math.abs(jh - (up ? JHI : JLO)) > 0.01,
    snap: () => ({ seed, up, recs, rxd, gt, rx: info ? [rxK, rxR, +rxP.toFixed(4), rxOn || (rxP === 0 && K.busy()) ? 1 : 0] : null }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = num(s.seed, 1, 4294967295, seed) >>> 0; pickX(); up = !!s.up; jh = up ? JHI : JLO; placeJack(); K.clear();
      const clean = (o, okK) => { const r = {}; if (o && typeof o === "object") for (const k of Object.keys(o).slice(0, 80)) if (okK(k)) r[k] = o[k] ? 1 : 0; return r; };
      recs = clean(s.recs, (k) => { const [a, b] = k.split(":"); return !!SMP[a] && ["0.001", "0.01", "0.1", "1"].includes(b); });
      rxd = clean(s.rxd, (k) => { const [a, b] = k.split(":"); return !!SUB[a] && !!RG[b]; });
      gt = Array.isArray(s.gt) ? s.gt.filter((g) => ["H₂", "CO₂", "NH₃"].includes(g)).slice(0, 3) : [];
      setStrip("#8b5cf6", SREST, true); spl.position.set(...SPREST); spl.rotation.z = Math.PI / 2; fl.scale.setScalar(1); fl.visible = false; flash.visible = false;
      if (Array.isArray(s.rx) && SUB[s.rx[0]] && RG[s.rx[1]]) { rxK = s.rx[0]; rxR = s.rx[1]; info = rx(sk(rxK), rxR); rxP = num(s.rx[2], 0, 1, 0); rxOn = !!s.rx[3] && rxP < 1; dropY = 0;
        setL(lbT, `${SUB[rxK].f} + ${RG[rxR].split(" (")[0]}`); }
      else { info = null; rxOn = false; rxP = 0; setL(lbT, ""); }
      recalc(); comp(); dishShow(); tubePaint(); lastScr = "";
    },
    dispose() {},
  };
  return I;
};

/* ======================= salt — давсны ангилал, гидролиз (pH), давсны урвал ======================= */
M.salt = (X) => {
  const P = X.p, K = queue(), LOWQ = isLow();
  const CO3 = [4.45e-7, 4.69e-11], SO4 = [1.2e-2], NH4 = [5.62e-10], AL = [1.1e-5];
  const CL = { norm: "хэвийн", acid: "хүчиллэг", basic: "суурилаг", double: "давхар", complex: "комплекс" }, CLK = Object.keys(CL);
  const CLC = { norm: "#0284c7", acid: "#ea580c", basic: "#15803d", double: "#7c3aed", complex: "#be185d" };
  // f — томьёо, n — нэр, cl — ангилал, pw — нунтгийн өнгө, sol — уусмалын өнгө, ins — уусдаггүй, hy — гидролиз, sys(c) — протоны систем, ph(c) — тусгай
  const S = {
    nacl: { f: "NaCl", n: "натрийн хлорид", cl: "norm", ab: "HCl (хүчтэй) + NaOH (хүчтэй)", hy: "гидролизд орохгүй", sys: () => [] },
    na2co3: { f: "Na₂CO₃", n: "натрийн карбонат", cl: "norm", ab: "H₂CO₃ (сул) + NaOH (хүчтэй)", hy: "CO₃²⁻ + H₂O ⇌ HCO₃⁻ + OH⁻", sys: (c) => [{ c, ka: CO3, h: 0 }] },
    nh4cl: { f: "NH₄Cl", n: "аммонийн хлорид", cl: "norm", ab: "HCl (хүчтэй) + NH₃·H₂O (сул)", hy: "NH₄⁺ + H₂O ⇌ NH₃·H₂O + H⁺", sys: (c) => [{ c, ka: NH4, h: 1 }] },
    ch3coona: { f: "CH₃COONa", n: "натрийн ацетат", cl: "norm", ab: "CH₃COOH (сул) + NaOH (хүчтэй)", hy: "CH₃COO⁻ + H₂O ⇌ CH₃COOH + OH⁻", sys: (c) => [{ c, ka: [1.75e-5], h: 0 }] },
    al2so43: { f: "Al₂(SO₄)₃", n: "хөнгөн цагааны сульфат", cl: "norm", ab: "H₂SO₄ (хүчтэй) + Al(OH)₃ (сул)", hy: "Al³⁺ + H₂O ⇌ AlOH²⁺ + H⁺", sys: (c) => [{ c: 2 * c, ka: AL, h: 1 }, { c: 3 * c, ka: SO4, h: 0 }] },
    nahco3: { f: "NaHCO₃", n: "натрийн гидрокарбонат", cl: "acid", ab: "H₂CO₃ (сул) + NaOH (хүчтэй)", hy: "HCO₃⁻ + H₂O ⇌ H₂CO₃ + OH⁻ (давамгай)", sys: (c) => [{ c, ka: CO3, h: 1 }] },
    nahso4: { f: "NaHSO₄", n: "натрийн гидросульфат", cl: "acid", ab: "H₂SO₄ (хүчтэй) + NaOH (хүчтэй)", hy: "HSO₄⁻ ⇌ H⁺ + SO₄²⁻", sys: (c) => [{ c, ka: SO4, h: 1 }] },
    malach: { f: "(CuOH)₂CO₃", n: "зэсийн гидроксокарбонат (малахит)", cl: "basic", pw: "#2e8b57", ins: 1, ab: "H₂CO₃ + Cu(OH)₂ (хоёул сул)", hy: "усанд уусдаггүй — ус саармаг хэвээр", sys: () => [] },
    mgohcl: { f: "Mg(OH)Cl", n: "магнийн гидроксохлорид", cl: "basic", ab: "HCl + Mg(OH)₂", hy: "MgOH⁺ ⇌ Mg²⁺ + OH⁻; Mg(OH)₂↓ үүсч задарна", ph: (c) => 14 + Math.log10(Math.sqrt(5.61e-12 / (c / 2))) },
    alum: { f: "KAl(SO₄)₂·12H₂O", n: "калийн хөнгөн цагааны сульфат (шаб)", cl: "double", ab: "H₂SO₄ + KOH, Al(OH)₃", hy: "Al³⁺ + H₂O ⇌ AlOH²⁺ + H⁺", sys: (c) => [{ c, ka: AL, h: 1 }, { c: 2 * c, ka: SO4, h: 0 }] },
    mohr: { f: "(NH₄)₂Fe(SO₄)₂·6H₂O", n: "аммонийн төмөр(II)-ийн сульфат (Морын давс)", cl: "double", pw: "#cfe3b8", sol: "#d6ebc0", ab: "H₂SO₄ + NH₃·H₂O, Fe(OH)₂", hy: "NH₄⁺ ба Fe²⁺-ийн гидролиз",
      sys: (c) => [{ c: 2 * c, ka: NH4, h: 1 }, { c, ka: [3.2e-10], h: 1 }, { c: 2 * c, ka: SO4, h: 0 }] },
    k3fe: { f: "K₃[Fe(CN)₆]", n: "калийн гексацианоферрат(III)", cl: "complex", pw: "#c0392b", sol: "#efb024", ab: "комплекс анион [Fe(CN)₆]³⁻", hy: "комплекс ион тогтвортой — гидролиз бараг үгүй", sys: () => [] },
    cunh3: { f: "[Cu(NH₃)₄]SO₄·H₂O", n: "тетраамминзэс(II)-ийн сульфат", cl: "complex", pw: "#2a3bb8", sol: "#2b3cc0", ab: "комплекс катион [Cu(NH₃)₄]²⁺",
      hy: "[Cu(NH₃)₄]²⁺ ⇌ [Cu(NH₃)₃]²⁺ + NH₃ — чөлөөт NH₃", sys: (c) => [{ c: Math.sqrt(c / 200), ka: NH4, h: 0 }] },
    x: { f: "X", n: "үл мэдэгдэх давс X" },
  };
  const WHY = { norm: "металл (NH₄⁺) + хүчлийн үлдэгдэл, H ба OH үлдээгүй", acid: "хүчлийн үлдэгдэлд орлогдоогүй H⁺ үлдсэн", basic: "суурийн OH бүлэг үлдсэн", double: "хоёр өөр катион, нэг анион",
    complex: "[ ] комплекс ион агуулна" };
  const KEYS = Object.keys(S), XC = ["na2co3", "nh4cl", "ch3coona", "al2so43", "nahco3", "nahso4"], NAMED = ["nacl", "na2co3", "nh4cl", "ch3coona", "al2so43"];
  const RXN = {
    fe: { n: "Fe хадаас + CuSO₄ (давс + металл)", tau: 12, eq: "Fe + CuSO₄ → FeSO₄ + Cu", ion: "Fe + Cu²⁺ → Fe²⁺ + Cu", obs: "хадаас улаан зэсээр бүрхэгдэж, цэнхэр уусмал цайвар ногоон болно" },
    alco3: { n: "Al₂(SO₄)₃ + Na₂CO₃ (харилцан гидролиз)", tau: 6, eq: "Al₂(SO₄)₃ + 3Na₂CO₃ + 3H₂O → 2Al(OH)₃↓ + 3CO₂↑ + 3Na₂SO₄", ion: "2Al³⁺ + 3CO₃²⁻ + 3H₂O → 2Al(OH)₃↓ + 3CO₂↑",
      obs: "цагаан царцмаг Al(OH)₃↓ тунаж CO₂ ялгарна — Al₂(CO₃)₃ үүсэхгүй" },
    nahco3: { n: "NaHCO₃ халаах (дулааны задрал)", tau: 10, heat: 1, eq: "2NaHCO₃ →(t°) Na₂CO₃ + H₂O + CO₂↑", ion: "CO₂ + Ca²⁺ + 2OH⁻ → CaCO₃↓ + H₂O", obs: "сорьцны аманд усны дусал, шохойн ус цайрна (CO₂)" },
    cuso4: { n: "CuSO₄·5H₂O халааж, дараа нь ус нэмэх", tau: 12, heat: 0.65, eq: "CuSO₄·5H₂O →(t°) CuSO₄ + 5H₂O; CuSO₄ + 5H₂O → CuSO₄·5H₂O + Q", ion: "кристаллогидрат ус алдаж, эргэн холбогдоно",
      obs: "хөх талст цагаан нунтаг болж, ус нэмэхэд дахин хөхөрч халуу оргино" },
  };
  let seed = newSeed(), xId = "nh4cl";
  const pickX = () => { xId = XC[Math.floor(rng(seed)() * XC.length) % XC.length]; };
  const rk = (k) => k === "x" ? xId : k, nm = (k) => k === "x" ? "X" : S[k].f;
  const phOf = (k, c) => { const s = S[rk(k)]; return s.ph ? s.ph(c) : solvePH(s.sys(c)); };
  const meter = (k, c) => phOf(k, c) + 0.04 * (rng(seed ^ hstr(k + ":" + c))() - 0.5); // pH-метрийн алдаа ±0.02 (seed)
  const med = (pH) => pH < 6.5 ? "a" : pH > 7.5 ? "b" : "n", MED = { a: "хүчиллэг", n: "саармаг", b: "шүлтлэг" };
  function hdeg(k, c) { const s = S[rk(k)]; if (s.ph || !s.sys(c).length) return null; const q = s.sys(c)[0], H = 10 ** -phOf(k, c); return Math.abs(nbar(H, q.ka) - q.h); }

  /* ---- 3D: лонхны тавиур, ангиллын тавиурууд ---- */
  X.add(X.box(5.5, 0.5, 0.75, "#cbd5e1", { r: 0.6 }), -5.0, 0, -2.85); X.add(X.box(5.5, 0.1, 0.75, "#cbd5e1", { r: 0.6 }), -5.0, 0, -2.05);
  const JX = (i) => -7.22 + (i % 7) * 0.74, JY = (i) => i < 7 ? 0.5 : 0.1, JZ = (i) => i < 7 ? -2.85 : -2.05, jars = KEYS.map((k, i) => {
    const s = S[k], g = new T.Group(), body = X.cyl(0.25, 0.25, 0.72, X.glass(), { seg: 20 }); body.renderOrder = 2; g.add(body);
    const pw = X.cyl(0.215, 0.215, 0.4, s.pw || "#f1f5f9", { r: 0.9, seg: 16 }); pw.position.y = 0.03; g.add(pw);
    const lid = X.cyl(0.26, 0.26, 0.09, k === "x" ? "#475569" : "#1f2937", { r: 0.5, seg: 20 }); lid.position.y = 0.72; g.add(lid);
    const t = X.text(s.f, { w: Math.min(0.66, 0.2 + s.f.length * 0.032), size: 44, color: "#0f172a", bg: "#fffbeb" }); t.position.set(0, 0.48, 0.26); g.add(t);
    X.add(g, JX(i), JY(i), JZ(i)); X.tag(g, k === "x" ? "Үл мэдэгдэх давс X" : `${s.f} — ${s.n}`, () => { if (!K.busy()) { X.setParam("salt", k); placeJars(); } }); return g;
  });
  const TX = (i) => -7.0 + i * 1.13, TZ = 1.75;
  CLK.forEach((c, i) => {
    X.tag(X.add(X.rbox(1.08, 0.1, 1.2, 0.04, mixc(CLC[c], "#ffffff", 0.75), { r: 0.6 }), TX(i), 0, TZ), `Тавиур: ${CL[c]} давс`);
    const t = X.text(CL[c], { w: 0.86, size: 46, color: "#ffffff", bg: CLC[c] }); X.add(t, TX(i), 0.32, TZ - 0.66);
  });
  const slot = (c, n) => [TX(CLK.indexOf(c)) + ((n % 3) - 1) * 0.32, 0.1, TZ - 0.22 + Math.floor(n / 3) * 0.42];

  /* ---- 3D: гидролиз — аяга, pH-метр ---- */
  const AX = 0.2, AZ = 0.7;
  X.add(X.rbox(2.0, 0.05, 2.0, 0.02, "#f8fafc", { r: 0.4 }), AX, 0, AZ);
  const bk = X.vessel("beaker", { r: 0.72, h: 1.45, color: "#5fb847", op: 0.5, level: 0.55 }); X.add(bk.g, AX, 0.05, AZ); X.tag(bk.g, "Шилэн аяга: нэрмэл ус + универсал индикатор");
  const sedM = own(X, "#2e8b57", { r: 0.9 }), sed = X.cyl(0.5, 0.55, 0.06, sedM, { seg: 24 }); sed.position.y = 0.05; sed.visible = false; bk.g.add(sed);
  const pm = X.device({ w: 1.9, h: 1.15, d: 1.3, color: "#eef2f7", label: "pH-метр", screen: { w: 1.4, h: 0.5, y: 0.78 }, knobs: [[-0.6, 0.3], [0.6, 0.3]] });
  X.add(pm.g, AX + 2.0, 0, AZ - 1.5, -0.35); X.tag(pm.g, "pH-метр (шилэн электрод, 25 °C)");
  const prb = X.add(X.cyl(0.05, 0.05, 2.1, "#e2e8f0", { r: 0.25 }), AX + 0.32, 0.28, AZ - 0.1); prb.rotation.z = -0.1; X.tag(prb, "Шилэн электрод");
  X.add(X.cyl(0.08, 0.08, 0.45, "#1f2937"), AX + 0.53, 2.3, AZ - 0.1).rotation.z = -0.1;
  X.wire([AX + 0.6, 2.75, AZ - 0.1], [AX + 1.55, 0.6, AZ - 0.9], "#1f2937", { sag: 0.9 });
  const grn = imesh(X, new T.BoxGeometry(1, 1, 1), own(X, "#ffffff", { r: 0.9 }), 16, bk.g);
  X.add(X.bottle({ label: "Универсал индик.", h: 0.8, r: 0.24, color: "#9d174d" }), AX - 1.4, 0, AZ - 1.3);
  const lbA = X.label("", [AX - 0.35, 1.75, AZ + 0.4]);

  /* ---- 3D: гидролизын дүрмийн самбар (сүүлийн хэмжилтийн нүдийг тодруулна) ---- */
  const ORG = { nacl: [0, 0], na2co3: [1, 0], ch3coona: [1, 0], nahco3: [1, 0], nh4cl: [0, 1], al2so43: [0, 1], alum: [0, 1], mohr: [0, 1] }; // [сул хүчил?, сул суурь?]
  const CELL = [[["саармаг, pH ≈ 7", "NaCl, KNO₃", "#16a34a"], ["хүчиллэг, pH < 7", "NH₄Cl, Al₂(SO₄)₃", "#ea580c"]],
    [["шүлтлэг, pH > 7", "Na₂CO₃, CH₃COONa", "#2563eb"], ["K_a ба K_b-ээс хамаарна", "харилцан гидролиз", "#7c3aed"]]];
  const post = board(X, 3.3, 2.0, { px: 660, y0: 1.45 }); X.add(post.g, 0.7, 0, -2.75); X.tag(post.scr.mesh, "Гидролизын дүрэм: давсыг үүсгэсэн хүчил ба суурь");
  const khTxt = (k) => {
    const s = S[k], q = !s.ph && s.sys(0.1)[0]; if (!q || !(k in ORG || k === "nahso4")) return s.hy;
    if (k === "nahso4") return `K_a(HSO₄⁻) = ${sci(q.ka[0], 2)} — протон өгнө`;
    if (q.ka.length === 2 && q.h === 1) return `K_h = K_w/K_a1 = ${sci(KW / q.ka[0], 2)} > K_a2 = ${sci(q.ka[1], 2)}`;
    return q.h ? `K_h = K_w/K_b = ${sci(q.ka[0], 2)}` : `K_h = K_w/K_a = ${sci(KW / q.ka[q.ka.length - 1], 2)}`;
  };
  let pdirty = true;
  function drawPost() {
    if (!pdirty) return; pdirty = false;
    const L0 = last, k = L0 ? rk(L0.k) : null, o = L0 && L0.k !== "x" ? ORG[k] : null;
    post.scr.set((c, W, H) => {
      c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, H); txt(c, "Давсны гидролиз: давсыг үүсгэсэн хүчил ба суурь", 16, 26, { f: F(22, 800) });
      const x0 = 150, y0 = 50, cw = (W - x0 - 12) / 2, ch = 118;
      ["хүчтэй суурь", "сул суурь"].forEach((t, j) => txt(c, t, x0 + cw * (j + 0.5), y0 + 12, { f: F(19, 800), a: "center", c: "#475569" }));
      ["хүчтэй хүчил", "сул хүчил"].forEach((t, i) => {
        const y = y0 + 26 + i * ch; txt(c, t, 12, y + ch / 2, { f: F(19, 800), c: "#475569" });
        for (let j = 0; j < 2; j++) {
          const [a, b, col] = CELL[i][j], hl = !!o && o[0] === i && o[1] === j, cx = x0 + cw * (j + 0.5);
          rr(c, x0 + cw * j + 4, y + 4, cw - 8, ch - 8, 10); c.fillStyle = hl ? mixc(col, "#ffffff", 0.75) : "#eef2f7"; c.fill(); if (hl) { c.strokeStyle = col; c.lineWidth = 4; c.stroke(); }
          txt(c, a, cx, y + 44, { f: F(a.length > 18 ? 17 : 21, 800), a: "center", c: col }); txt(c, b, cx, y + 78, { f: F(18, 600), a: "center", c: "#334155" });
        }
      });
      const t = !L0 ? "Давсаа уусгаж pH хэмжинэ үү — тохирох нүд тодорно" : L0.k === "x" ? `X ${L0.c} М: pH ${nf(L0.pH, 2)} — хүснэгтээс X-ийг тааж үз`
        : `${S[k].f} ${L0.c} М: pH ${nf(L0.pH, 2)} · ${khTxt(k)}`;
      txt(c, t, 16, H - 26, { f: F([...t].length > 58 ? 16 : 19, 800) });
    });
  }

  /* ---- 3D: давсны урвал — сорьц, дэн, шохойн ус ---- */
  const RX = 3.9, RZ = 0.45;
  const st = X.stand(4.2); X.add(st.g, RX - 0.2, 0, RZ + 0.55); const anc = st.clamp(3.05, 1.25, 0);
  const tb = X.vessel("tube", { r: 0.3, h: 1.9, color: "#3b8fe0", op: 0.6, level: 0.45 }); anc.add(tb.g); tb.g.position.y = -1.3; X.tag(tb.g, "Сорьц");
  const brn = X.burner(); brn.g.scale.set(1, 0.72, 1); X.add(brn.g, RX, 0.22, RZ); X.tag(brn.g, "Спиртэн дэн");
  const LX = RX + 1.4, LZ = RZ + 0.45;
  X.add(X.rbox(0.6, 0.2, 0.6, 0.05, "#e2e8f0"), LX, 0, LZ);
  const lw = X.vessel("tube", { r: 0.22, h: 1.5, color: "#eef3f8", op: 0.3, level: 0.55 }); X.add(lw.g, LX, 0.2, LZ); X.tag(lw.g, "Шохойн ус Ca(OH)₂ — CO₂-ийн сорил");
  const dtb = X.add(X.tube([[RX, 3.5, RZ], [RX + 0.1, 3.95, RZ], [RX + 0.9, 4.0, RZ + 0.2], [LX, 3.3, LZ], [LX, 0.45, LZ]], 0.028, X.glass(), { seg: 60 })); dtb.renderOrder = 2; X.tag(dtb, "Хий дамжуулах гуурс");
  const nailM = own(X, "#6b7280", { m: 0.7, r: 0.35 }), nail = X.cyl(0.03, 0.03, 1.25, nailM, { seg: 10 }); nail.position.set(0.06, 0.05, 0); tb.g.add(nail);
  const pch = imesh(X, new T.DodecahedronGeometry(1, 0), own(X, "#ffffff", { r: 0.8 }), 10, tb.g);
  const drp = imesh(X, new T.SphereGeometry(1, 8, 6), own(X, "#dbeafe", { r: 0.1, op: 0.8 }), 6, tb.g);
  const g1 = X.bubbles({ parent: tb.g, r: 0.17, y0: 0.12, y1: () => tb.y, size: 0.028, n: LOWQ ? 24 : 45, speed: 0.9 });
  const g2 = X.bubbles({ parent: lw.g, r: 0.04, y0: 0.3, y1: () => lw.y, size: 0.03, n: LOWQ ? 12 : 24, speed: 0.8 });
  const lbR = X.label("", [RX - 0.95, 3.9, RZ]);

  /* ---- төлөв ---- */
  let sorted = {}, wrong = {}, meas = {}, pred = {}, last = null, rxd = {}, rxOn = false, rxP = 0, rxK = "fe", liq = ["#5fb847", 0.5];
  const placeJars = () => {
    const cnt = {}; KEYS.forEach((k, i) => { const g = jars[i]; if (sorted[k]) { const c = S[rk(k)].cl, n = cnt[c] = (cnt[c] || 0) + 1; g.position.set(...slot(c, n - 1));
      } else g.position.set(JX(i), JY(i), JZ(i)); g.position.y += k === P.salt && !sorted[k] ? 0.25 : 0; });
  };
  function doSort() {
    const k = P.salt, i = KEYS.indexOf(k), g = jars[i], c = S[rk(k)].cl, ans = P.cls, good = ans === c;
    if (sorted[k]) return X.note(`${nm(k)} аль хэдийн «${CL[c]}» тавиурт байна`);
    const n = Object.keys(sorted).filter((q) => S[rk(q)].cl === ans).length, to = slot(ans, Math.min(5, n));
    X.row(["Ангилал", nm(k), "—", CL[ans] + " давс", good ? "✓ зөв" : "✗ буруу", good ? WHY[c] : "дахин бодоод үз"]); X.step(0);
    if (good) { sorted[k] = 1; K.hop(g, to, 2.0, 0.8, placeJars); X.note(`✓ ${nm(k)} — ${CL[c]} давс`); }
    else { wrong[k] = (wrong[k] || 0) + 1; K.hop(g, to, 2.0, 0.7).hop(g, [JX(i), JY(i) + 0.25, JZ(i)], 2.0, 0.7, placeJars); X.note(`✗ ${nm(k)} ${CL[ans]} давс биш — томьёонд юу байгааг дахин хар`, true); }
  }
  function grains(k, on, y) { const c = S[rk(k)].pw || "#f1f5f9"; for (let i = 0; i < 16; i++) { if (!on) { hide(grn, i); continue; } const a = i * 2.4, r = 0.05 + (i % 5) * 0.04;
    put(grn, i, Math.cos(a) * r, y + (i % 4) * 0.08, Math.sin(a) * r, 0.04); setCol(grn, i, c); } U(grn); }
  const finalCol = (k, pH) => { const s = S[rk(k)]; return s.ins ? [uiCol(7), 0.5] : s.sol ? [mixc(uiCol(pH), s.sol, 0.6), 0.7] : [uiCol(pH), 0.6]; };
  function doPH() {
    const k = P.salt, cs = P.c, c = +cs, pr = P.pr, s = S[rk(k)]; last = null; sed.visible = false; X.step(1);
    const from = liq.slice(), [tc, to] = finalCol(k, phOf(k, c)), y0 = 1.45 * 0.55;
    K.seq(0.35, (e) => bk.setLevel(lerp(0.55, 0.06, e))).seq(0.35, (e) => { liq = [mixc(from[0], "#5fb847", 1), 0.5]; bk.setColor(...liq); bk.setLevel(lerp(0.06, 0.55, e)); });
    K.seq(0.6, (e) => grains(k, true, lerp(2.3, y0, e)), () => { grains(k, false); if (s.ins) { paint(X, sedM, s.pw); sed.visible = true; } });
    K.seq(1.2, (e) => { bk.setColor(mixc("#5fb847", tc, e), lerp(0.5, to, e)); }, () => {
      liq = [tc, to]; const pH = meter(k, c), first = !(k in pred); pdirty = true;
      if (first) pred[k] = pr === med(phOf(k, c)) ? 1 : 0;
      meas[k] = (meas[k] || []).filter((q) => q !== cs).concat([cs]).slice(-3); last = { k, c: cs, pH };
      const hd = hdeg(k, c);
      X.row(["Гидролиз", nm(k), cs + " М", `${MED[pr]} ${ok(pr === med(phOf(k, c)))}`, `pH ${nf(pH, 2)} (${MED[med(pH)]})`,
        k === "x" ? "(X-ийн гидролизыг өөрөө бич)" : s.hy + (hd != null ? `; h = ${sci(hd * 100, 2)} %` : "")]);
      barsUpd(); X.step(2); if (first && pred[k] === 0) X.note("Таамаг буруу байлаа — давсыг ямар хүчил, суурь үүсгэснийг бод", true);
    });
  }
  function barsUpd() {
    const ks = []; for (const k of Object.keys(meas)) for (const c of meas[k]) ks.push([k, c]);
    X.bars(ks.slice(-10).map(([k, c]) => { const pH = meter(k, +c); return [`${nm(k)} ${c}`, +pH.toFixed(2), uiCol(pH)]; }));
  }
  function rxPaint() {
    const r = rxK, p = rxP, e = ease(p);
    nail.visible = r === "fe"; tb.setLevel(r === "fe" ? 0.45 : r === "alco3" ? lerp(0.32, 0.5, clamp(p * 4, 0, 1)) : 0);
    if (r === "fe") { tb.setColor(mixc("#3b8fe0", "#cfe6b8", e), lerp(0.6, 0.4, e)); paint(X, nailM, mixc("#6b7280", "#b4532a", clamp(p * 2, 0, 1))); }
    if (r === "alco3") tb.setColor(mixc("#eef3f8", "#f1f5f9", e), lerp(0.3, 0.88, e));
    const pc = r === "nahco3" ? "#f8fafc" : r === "cuso4" ? (p < 0.65 ? mixc("#2f7fe0", "#f1f5f9", p / 0.65) : p < 0.75 ? "#f1f5f9" : mixc("#f1f5f9", "#2f7fe0", (p - 0.75) / 0.25)) : null;
    for (let i = 0; i < 10; i++) { if (!pc) { hide(pch, i); continue; } const a = i * 1.3, rr0 = 0.04 + (i % 4) * 0.045;
      put(pch, i, Math.cos(a) * rr0, 0.08 + Math.floor(i / 4) * 0.06, Math.sin(a) * rr0, 0.06 * (r === "nahco3" ? lerp(1, 0.8, e) : 1)); setCol(pch, i, pc); }
    U(pch);
    const dv = (r === "nahco3" || r === "cuso4") && p > 0.2 && p < (r === "cuso4" ? 0.75 : 1.01);
    for (let i = 0; i < 6; i++) { if (!dv) { hide(drp, i); continue; } const a = i * 1.05; put(drp, i, Math.cos(a) * 0.25, 1.5 + (i % 3) * 0.1, Math.sin(a) * 0.25, 0.03); } U(drp);
    lw.setColor(r === "nahco3" ? mixc("#eef3f8", "#f2f2ef", clamp((p - 0.2) * 1.6, 0, 1)) : "#eef3f8", r === "nahco3" ? lerp(0.3, 0.85, clamp((p - 0.2) * 1.6, 0, 1)) : 0.3);
  }
  function startRx() {
    if (rxOn) return X.note("Урвал явагдаж байна — дуусахыг хүлээнэ үү", true);
    rxK = P.rxn; rxP = 0; rxOn = true; rxPaint(); setL(lbR, RXN[rxK].n.split(" (")[0]); X.step(3);
  }
  function finishRx() {
    rxOn = false; rxP = 1; rxd[rxK] = 1; rxPaint(); const r = RXN[rxK];
    X.row(["Урвал", r.n.split(" (")[0], r.heat ? "халаана" : "20 °C", "—", r.obs, r.ion]); X.note("Урвал дууслаа: " + r.obs);
  }
  function summary() {
    const nSorted = KEYS.reduce((a, k) => a + (sorted[k] ? (wrong[k] ? 0.5 : 1) : 0), 0), s1 = Math.round(25 * nSorted / KEYS.length);
    const named = NAMED.filter((k) => meas[k]), s2 = 5 * named.length;
    const pk = Object.keys(pred), pOk = pk.filter((k) => pred[k]).length, s3 = pk.length ? Math.round(15 * pOk / Math.max(pk.length, 5)) : 0;
    const xOk = P.xg === xId, s4 = xOk ? (meas.x ? 10 : 5) : 0, s5 = 5 * Object.keys(rxd).length, ce = Object.keys(meas).some((k) => meas[k].length >= 2), s6 = ce ? 5 : 0;
    const sc = s1 + s2 + s3 + s4 + s5 + s6; X.step(4);
    const cmp = named.map((k) => { const c = +meas[k][meas[k].length - 1]; return `${S[k].f} ${c} М: pH ${nf(meter(k, c), 2)} (онол ${nf(phOf(k, c), 2)})`; }).join("; ");
    X.result(`<b>Давсны шинж чанар — ${sc}/100</b><br>${cm_(s1 >= 20)} Ангилал: ${Object.keys(sorted).length}/${KEYS.length} лонх тавиурт (алдаатай ${Object.keys(wrong).length}) — ${s1}/25<br>` +
      `${cm_(s2 >= 25)} Таван давсны гидролиз (NaCl, Na₂CO₃, NH₄Cl, CH₃COONa, Al₂(SO₄)₃): ${named.length}/5 — ${s2}/25<br>${cm_(s3 >= 12)} pH-ийн таамаг зөв: ${pOk}/${pk.length} — ${s3}/15<br>` +
      `${cm_(xOk)} X = <b>${S[xId].f}</b> (${S[xId].n}); таны хариулт: ${P.xg === "none" ? "—" : S[P.xg].f}${xOk && !meas.x ? " (X-ийн pH-ийг хэмжээгүй)" : ""} — ${s4}/10<br>` +
      `${cm_(s5 >= 20)} Давсны урвал: ${Object.keys(rxd).length}/4 — ${s5}/20<br>${cm_(ce)} Концентрацийн нөлөө (нэг давсыг 2 өөр c-д) — ${s6}/5<br>` +
      `${cmp ? "Хэмжилт ↔ онол (Ka/Kb-ийн лавлах утгаар): " + cmp + "." : ""} Сул хүчил + хүчтэй суурийн давс шүлтлэг, хүчтэй хүчил + сул суурийнх хүчиллэг; шингэрүүлэхэд pH 7 рүү ойртож гидролизын зэрэг h өснө.`);
    return sc;
  }

  const g10 = gate(10); let lastScr = "";
  const I = {
    title: "Давсны ангилал, гидролиз ба давсны урвал",
    goal: "Давсыг томьёогоор нь <b>хэвийн, хүчиллэг, суурилаг, давхар, комплекс</b> гэж ангилж тавиурт байрлуулах; NaCl, Na₂CO₃, NH₄Cl, CH₃COONa, Al₂(SO₄)₃ зэрэг давсны " +
      "усан уусмалын <b>pH-ийг урьдчилан таамаглаад универсал индикатор ба pH-метрээр хэмжих</b>, гидролизын ионы тэгшитгэл бичих; давсны урвал (металлаар шахах, " +
      "харилцан гидролиз, дулааны задрал) явуулах; үл мэдэгдэх давс X-ийг pH-аар нь тодорхойлох.",
    kit: ["Давс: NaCl, Na₂CO₃, NH₄Cl, CH₃COONa, Al₂(SO₄)₃, NaHCO₃, NaHSO₄, (CuOH)₂CO₃, Mg(OH)Cl, шаб, Морын давс, K₃[Fe(CN)₆], [Cu(NH₃)₄]SO₄·H₂O, X",
      "Ангиллын 5 тавиур", "Шилэн аяга 250 мл, нэрмэл ус, универсал индикатор", "pH-метр (шилэн электрод, ±0.02)", "Сорьц, штатив, спиртэн дэн, хий дамжуулах гуурс, шохойн ус", "Төмөр хадаас, CuSO₄, CuSO₄·5H₂O"],
    theory: "<p><b>Ангилал:</b> хэвийн давс — металл (NH₄⁺) ба хүчлийн үлдэгдэл (NaCl, Al₂(SO₄)₃); хүчиллэг — хүчлийн H бүрэн орлогдоогүй (NaHCO₃, NaHSO₄); суурилаг — OH бүлэгтэй " +
      "((CuOH)₂CO₃, Mg(OH)Cl); давхар — хоёр катион (KAl(SO₄)₂·12H₂O); комплекс — [ ] комплекс ионтой (K₃[Fe(CN)₆]).</p>" +
      "<p><b>Гидролиз:</b> сул хүчлийн анион (CO₃²⁻, CH₃COO⁻) усны протоныг авч OH⁻ үүсгэнэ → шүлтлэг; сул суурийн катион (NH₄⁺, Al³⁺) протон өгнө → хүчиллэг; хүчтэй хүчил + хүчтэй суурийн давс " +
      "саармаг. K<sub>h</sub> = K<sub>w</sub>/K<sub>a</sub> (эсвэл K<sub>w</sub>/K<sub>b</sub>), гидролизын зэрэг h ≈ √(K<sub>h</sub>/c). pH-ийг протоны тэнцвэрээр бодно: [H⁺] + Σc(n̄ − h) = [OH⁻]. " +
      "Лавлах утга: H₂CO₃ pK<sub>a</sub> 6.35 ба 10.33, NH₄⁺ 9.25, CH₃COOH 4.76, HSO₄⁻ 1.92, [Al(H₂O)₆]³⁺ 4.97; Fe²⁺ 9.5 ба [Cu(NH₃)₄]²⁺-ийн задрал — сургалтын ойролцоо.</p>" +
      "<p><b>Харилцан гидролиз:</b> Al³⁺ ба CO₃²⁻ бие биеийн гидролизыг хүчжүүлж Al(OH)₃↓ + CO₂↑ болно. <b>Дулааны задрал:</b> 2NaHCO₃ → Na₂CO₃ + H₂O + CO₂↑; CuSO₄·5H₂O → CuSO₄ + 5H₂O (хөх → цагаан).</p>",
    safety: "Хамгаалах шил, бээлий өмсөнө. Давсыг амсаж, гараар барихгүй — халбагаар авна. Al₂(SO₄)₃, NaHSO₄-ийн уусмал хүчиллэг, Na₂CO₃ шүлтлэг — нүдэнд хүрвэл 15 мин угаана. " +
      "K₃[Fe(CN)₆]-ийг хүчилтэй холихгүй (HCN ялгарах аюултай). Сорьцыг халаахдаа амыг өөрөөсөө болон бусдаас холдуулж, хий дамжуулах гуурсыг дэнг унтраахаас өмнө шохойн уснаас гаргана (ус сорогдохоос сэргийлнэ).",
    steps: ["Давсны лонхыг сонгож ангиллаа заагаад «Тавиурт ангилах»", "Таамгаа (хүчиллэг/саармаг/шүлтлэг) сонгоод «Уусгаж pH хэмжих» — таван хэвийн давсыг заавал",
      "Нэг давсыг өөр концентрацид хэмжиж pH ба гидролизын зэргийн өөрчлөлтийг ажигла", "Давсны 4 урвалыг явуулж ажиглалтаа бүртгэ", "X-ийн pH-ийг хэмжиж тодорхойлоод «Дүгнэлт»"],
    params: [
      { k: "salt", n: "Давс (лонх)", opts: KEYS.map((k) => [k, k === "x" ? "X — үл мэдэгдэх давс" : `${S[k].f} — ${S[k].n}`]), v: "nacl" },
      { k: "cls", n: "Таны ангилал", opts: CLK.map((c) => [c, CL[c] + " давс"]), v: "norm" },
      { k: "c", n: "Уусмалын концентраци", opts: [["0.01", "0.01 М"], ["0.1", "0.1 М"], ["1", "1 М"]], v: "0.1" },
      { k: "pr", n: "pH-ийн таамаг", opts: [["a", "хүчиллэг (pH < 7)"], ["n", "саармаг (pH ≈ 7)"], ["b", "шүлтлэг (pH > 7)"]], v: "n" },
      { k: "rxn", n: "Давсны урвал", opts: Object.keys(RXN).map((k) => [k, RXN[k].n]), v: "fe" },
      { k: "xg", n: "X бол…", opts: [["none", "— тодорхойлоогүй —"]].concat(XC.map((k) => [k, S[k].f])), v: "none" },
    ],
    actions: [{ k: "sort", n: "Тавиурт ангилах", icon: "tag", pri: true }, { k: "ph", n: "Уусгаж pH хэмжих", icon: "drop", pri: true }, { k: "rx", n: "Урвал явуулах", icon: "flask" }, { k: "chk",
      n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Давс, концентраци (М)", y: "pH", type: "line", yr: [0, 14], series: [{ n: "pH" }], lines: [{ y: 7, n: "саармаг", c: "#16a34a" }] },
    cols: ["Хэсэг", "Давс", "Нөхцөл", "Таны хариулт", "Үр дүн", "Тайлбар"],
    view: { pos: [-0.9, 7.6, 16.4], target: [-0.9, 1.2, 0] },
    reset() {
      seed = newSeed(); pickX(); sorted = {}; wrong = {}; meas = {}; pred = {}; last = null; rxd = {}; rxOn = false; rxP = 0; rxK = P.rxn; K.clear();
      liq = ["#5fb847", 0.5]; bk.setColor(...liq); bk.setLevel(0.55); sed.visible = false; grains("nacl", false); placeJars(); rxPaint(); setL(lbR, "");
      setL(lbA, ""); X.clearRows(); X.bars([]); X.result(null); lastScr = ""; pdirty = true;
    },
    onParam(k) { if (k === "salt") placeJars(); if (k === "rxn" && !rxOn) { rxK = P.rxn; rxP = 0; rxPaint(); setL(lbR, ""); } },
    onAction(k, down) {
      if (down === false) return;
      if (k === "chk") return summary();
      if (K.busy()) return X.note("Өмнөх үйлдэл дуусахыг хүлээнэ үү", true);
      if (k === "sort") doSort(); else if (k === "ph") doPH(); else if (k === "rx") startRx();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); K.run(dt);
      if (rxOn) { rxP = Math.min(1, rxP + dt / RXN[rxK].tau); rxPaint(); if (rxP >= 1) finishRx(); }
      g1.set(rxOn && rxK === "alco3" ? 0.9 * (1 - rxP) + 0.1 : 0); g2.set(rxOn && rxK === "nahco3" && rxP > 0.15 ? 0.6 : 0);
      brn.set(rxOn && RXN[rxK].heat && rxP < RXN[rxK].heat ? 1 : 0);
      if (g10(dt)) {
        drawPost(); const s = last ? `pH ${nf(last.pH, 2)}` : K.busy() ? "pH ..." : "pH 7.00";
        if (s !== lastScr) { lastScr = s; pm.scr.set([s, "25.0 °C"]); setL(lbA, last ? `${nm(last.k)} ${last.c} М` : ""); }
      }
    },
    read() {
      const k = P.salt, s = S[rk(k)], L0 = last, hd = L0 ? hdeg(L0.k, +L0.c) : null;
      return [["Сонгосон давс", k === "x" ? "X" : `${s.f}`], ["pH (хэмжсэн)", L0 ? nf(L0.pH, 2) : "—"], ["Орчин", L0 ? MED[med(L0.pH)] : "—"],
        ["[H⁺]", L0 ? sci(10 ** -L0.pH, 2) : "—", "М"], ["Гидролизын зэрэг h", hd != null ? sci(hd * 100, 2) : "—", hd != null ? "%" : ""],
        ["Ангилсан", `${Object.keys(sorted).length}/${KEYS.length}`], ["Урвал", rxOn ? `${RXN[rxK].n.split(" (")[0]} ${Math.round(rxP * 100)} %` : `${Object.keys(rxd).length}/4 хийсэн`]];
    },
    busy: () => K.busy() || rxOn,
    snap: () => ({ seed, sorted, wrong, meas, pred, last: last ? [last.k, last.c] : null, rxd, rx: [rxK, +rxP.toFixed(4), rxOn ? 1 : 0] }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = num(s.seed, 1, 4294967295, seed) >>> 0; pickX(); K.clear();
      const okK = (k) => KEYS.includes(k), C3 = ["0.01", "0.1", "1"], obj = (o) => o && typeof o === "object" && !Array.isArray(o) ? o : {};
      sorted = {}; wrong = {}; meas = {}; pred = {}; rxd = {};
      for (const k of Object.keys(obj(s.sorted))) if (okK(k) && s.sorted[k]) sorted[k] = 1;
      for (const k of Object.keys(obj(s.wrong))) if (okK(k)) wrong[k] = Math.round(num(s.wrong[k], 0, 99, 0));
      for (const k of Object.keys(obj(s.meas))) if (okK(k) && Array.isArray(s.meas[k])) { const v = s.meas[k].filter((c) => C3.includes(c)).slice(-3); if (v.length) meas[k] = v; }
      for (const k of Object.keys(obj(s.pred))) if (okK(k)) pred[k] = s.pred[k] ? 1 : 0;
      for (const k of Object.keys(obj(s.rxd))) if (RXN[k]) rxd[k] = 1;
      last = Array.isArray(s.last) && okK(s.last[0]) && C3.includes(s.last[1]) ? { k: s.last[0], c: s.last[1], pH: meter(s.last[0], +s.last[1]) } : null;
      if (last) { liq = finalCol(last.k, phOf(last.k, +last.c)); const ss = S[rk(last.k)]; sed.visible = !!ss.ins; if (ss.ins) paint(X, sedM, ss.pw); } else { liq = ["#5fb847", 0.5]; sed.visible = false; }
      bk.setColor(...liq); bk.setLevel(0.55); grains("nacl", false);
      const r = Array.isArray(s.rx) ? s.rx : []; rxK = RXN[r[0]] ? r[0] : P.rxn; rxP = num(r[1], 0, 1, 0); rxOn = !!r[2] && rxP < 1;
      rxPaint(); setL(lbR, rxOn || rxP > 0 ? RXN[rxK].n.split(" (")[0] : ""); placeJars(); lastScr = ""; pdirty = true;
    },
    dispose() {},
  };
  return I;
};

// бюреткийн дусал (InstancedMesh, 6) — tick(dt, урсаж байна, хүрэх y)
function dripper(X, x, y0, z, col) {
  const n = 6, im = imesh(X, new T.SphereGeometry(1, 8, 6), own(X, col, { r: 0.1, op: 0.85 }), n), ys = new Float32Array(n).fill(-1), vs = new Float32Array(n); let acc = 0;
  return { tick(dt, on, yTo) {
    acc += dt; if (on && acc >= 0.16) { acc = 0; for (let i = 0; i < n; i++) if (ys[i] < 0) { ys[i] = y0; vs[i] = 0; break; } }
    for (let i = 0; i < n; i++) { if (ys[i] < 0) { hide(im, i); continue; } vs[i] += 30 * dt; ys[i] -= vs[i] * dt; if (ys[i] <= yTo) { ys[i] = -1; hide(im, i); continue;
      } _m4.makeScale(0.045, 0.06, 0.045); _m4.setPosition(x, ys[i], z); im.setMatrixAt(i, _m4); }
    U(im);
  }, mat: im.material };
}

/* ======================= prec — тунадас: уусах чанарын хүснэгт, Q ↔ K_sp, сонгомол тунадасжуулалт ======================= */
M.prec = (X) => {
  const P = X.p, K = queue(), LOWQ = isLow(), CL0 = "#eef3f8";
  const CAT = { ag: { s: "Ag⁺", z: 1, salt: "AgNO₃" }, pb: { s: "Pb²⁺", z: 2, salt: "Pb(NO₃)₂" }, ba: { s: "Ba²⁺", z: 2, salt: "Ba(NO₃)₂" },
    ca: { s: "Ca²⁺", z: 2, salt: "Ca(NO₃)₂" }, cu: { s: "Cu²⁺", z: 2, salt: "Cu(NO₃)₂", col: "#3b8fe0" }, mg: { s: "Mg²⁺", z: 2, salt: "Mg(NO₃)₂" } };
  const AN = { cl: { s: "Cl⁻", z: 1, salt: "NaCl" }, i: { s: "I⁻", z: 1, salt: "KI" }, so4: { s: "SO₄²⁻", z: 2, salt: "Na₂SO₄" },
    co3: { s: "CO₃²⁻", z: 2, salt: "Na₂CO₃" }, oh: { s: "OH⁻", z: 1, salt: "NaOH" }, cro4: { s: "CrO₄²⁻", z: 2, salt: "K₂CrO₄", col: "#f2c81f" } };
  // тунадас: [томьёо, K_sp (25 °C, лавлах), өнгө, өнгөний нэр, M г/моль, тусгай тэгшитгэл, тэмдэг (1 — AgOH-оор, 2 — исэлдэн ангижрах)]; байхгүй — уусдаг
  const PP = {
    ag_cl: ["AgCl", 1.77e-10, "#f4f4f1", "цагаан ээдэмцэр", 143.32], ag_i: ["AgI", 8.52e-17, "#f2df6b", "шар", 234.77], ag_so4: ["Ag₂SO₄", 1.20e-5, "#f5f5f5", "цагаан", 311.8],
    ag_co3: ["Ag₂CO₃", 8.46e-12, "#efe6c8", "цайвар шар", 275.75], ag_oh: ["Ag₂O", 2.0e-8, "#5b3a1e", "хүрэн", 115.87, "2Ag⁺ + 2OH⁻ → Ag₂O↓ + H₂O", 1],
    ag_cro4: ["Ag₂CrO₄", 1.12e-12, "#9b2d1f", "тоосгон улаан", 331.73], pb_cl: ["PbCl₂", 1.70e-5, "#f5f5f5", "цагаан талст", 278.1], pb_i: ["PbI₂", 9.8e-9, "#f6c800", "тод шар", 461.0],
    pb_so4: ["PbSO₄", 2.53e-8, "#fafafa", "цагаан", 303.26], pb_co3: ["PbCO₃", 7.40e-14, "#f7f7f7", "цагаан", 267.21], pb_oh: ["Pb(OH)₂", 1.43e-20, "#f0f0ea", "цагаан", 241.2],
    pb_cro4: ["PbCrO₄", 2.8e-13, "#f2c200", "шар", 323.19], ba_so4: ["BaSO₄", 1.08e-10, "#ffffff", "цагаан нарийн", 233.39], ba_co3: ["BaCO₃", 2.58e-9, "#fbfbfb", "цагаан", 197.34],
    ba_cro4: ["BaCrO₄", 1.17e-10, "#f4d03f", "шар", 253.32], ca_so4: ["CaSO₄", 4.93e-5, "#fafafa", "цагаан", 136.14], ca_co3: ["CaCO₃", 3.36e-9, "#fafafa", "цагаан", 100.09],
    ca_oh: ["Ca(OH)₂", 5.02e-6, "#f5f5f5", "цагаан", 74.09], cu_i: ["CuI", 1.27e-12, "#b5835a", "шаргал хүрэн (CuI + I₂)", 190.45, "2Cu²⁺ + 4I⁻ → 2CuI↓ + I₂", 2],
    cu_co3: ["CuCO₃", 1.4e-10, "#3fa58f", "цэнхэр ногоон", 123.55], cu_oh: ["Cu(OH)₂", 2.2e-20, "#4f9be6", "цэнхэр", 97.56], cu_cro4: ["CuCrO₄", 3.6e-6, "#7a4a2a", "хүрэн", 179.54],
    mg_co3: ["MgCO₃", 6.82e-6, "#f8f8f8", "цагаан", 84.31], mg_oh: ["Mg(OH)₂", 5.61e-12, "#f3f3f3", "цагаан", 58.32],
  };
  const CK = Object.keys(CAT), AK = Object.keys(AN), gcd = (a, b) => b ? gcd(b, a % b) : a;
  const sto = (c, a) => { const pp = PP[c + "_" + a]; if (pp && pp[6]) return [1, 1]; const g = gcd(CAT[c].z, AN[a].z); return [AN[a].z / g, CAT[c].z / g]; };
  const solub = (c, a) => { const pp = PP[c + "_" + a]; if (!pp) return null; const [m, n] = sto(c, a); return (pp[1] / (m ** m * n ** n)) ** (1 / (m + n)); };
  const sym = (c, a) => { const pp = PP[c + "_" + a]; if (!pp) return "Р"; if (pp[6] === 2) return "*"; return solub(c, a) < 1e-3 ? "Н" : "М"; };
  const netEq = (c, a) => { const pp = PP[c + "_" + a], [m, n] = sto(c, a); return pp[5] || `${m > 1 ? m : ""}${CAT[c].s} + ${n > 1 ? n : ""}${AN[a].s} → ${pp[0]}↓`; };
  // холих: 10 мл + 10 мл → концентраци хоёр дахин буурна; x — тунасан давсны концентраци: (cM − m x)^m (cA − n x)^n = K_sp
  function mixCalc(c, a, l1, l2) {
    const pp = PP[c + "_" + a], cM = 10 ** l1 / 2, cA = 10 ** l2 / 2, [m, n] = sto(c, a), Q = cM ** m * cA ** n;
    if (!pp) return { cM, cA, Q, ksp: null, formed: false, x: 0, mg: 0, si: null };
    if (pp[6] === 2) { const f = cM >= 5e-4 && cA >= 1e-3, x = f ? Math.min(cM, cA / 2) : 0; return { cM, cA, Q, ksp: pp[1], formed: f, x, mg: x * 0.02 * pp[4] * 1000, si: null, redox: 1 }; }
    let x = 0; if (Q > pp[1]) { let lo = 0, hi = Math.min(cM / m, cA / n); for (let i = 0; i < 90; i++) { const mid = (lo + hi) / 2; if ((cM - m * mid) ** m * (cA - n * mid) ** n > pp[1]) lo = mid;
      else hi = mid; } x = (lo + hi) / 2; }
    return { cM, cA, Q, ksp: pp[1], formed: Q > pp[1], x, mg: x * 0.02 * pp[4] * 1000, si: Math.log10(Q / pp[1]) };
  }
  // сонгомол тунадасжуулалт: 25 мл холимог + титрант 0.1 М
  const SEL = {
    cli: { n: "Cl⁻ (1) + I⁻ (2) ← AgNO₃", tit: "AgNO₃", ti: "Ag⁺", io: [["Cl⁻", "ag_cl", 0], ["I⁻", "ag_i", 0]] },
    mohr: { n: "Cl⁻ (1) + CrO₄²⁻ (2) ← AgNO₃ (Мор)", tit: "AgNO₃", ti: "Ag⁺", io: [["Cl⁻", "ag_cl", 0], ["CrO₄²⁻", "ag_cro4", 1]] },
    baca: { n: "Ca²⁺ (1) + Ba²⁺ (2) ← Na₂SO₄", tit: "Na₂SO₄", ti: "SO₄²⁻", an: 1, io: [["Ca²⁺", "ca_so4", 0], ["Ba²⁺", "ba_so4", 0]] },
    mgca: { n: "Ca²⁺ (1) + Mg²⁺ (2) ← NaOH", tit: "NaOH", ti: "OH⁻", an: 1, io: [["Ca²⁺", "ca_oh", 0], ["Mg²⁺", "mg_oh", 0]] },
  };
  const V0 = 25, CT = 0.1, cf = (v) => v >= 9.9e-4 ? String(+v.toPrecision(2)) : sci(v, 1);
  let seed = newSeed(), cs = [0.02, 0.02];
  const pickC = () => { const r = rng(seed ^ hstr(P.sel)); cs = SEL[P.sel].io.map((io) => io[2] ? +(0.003 + 0.005 * r()).toFixed(4) : +(0.01 + 0.03 * r()).toFixed(3)); };
  const stS = (key) => { const [c, a] = key.split("_"), [m, n] = sto(c, a); return SEL[P.sel].an ? [n, m] : [m, n]; }; // [титрант, анализ] стехиометр
  function selSolve(V) {
    const d = SEL[P.sel], Vt = (V0 + V) / 1000, Tt = CT * V / 1000 / Vt, C = cs.map((c) => c * V0 / 1000 / Vt), f = [0, 0], s = [0, 0];
    const at = (t) => { let used = 0; for (let i = 0; i < 2; i++) { const [p, q] = stS(d.io[i][1]), kk = PP[d.io[i][1]][1]; f[i] = Math.min(C[i], (kk / t ** p) ** (1 / q)); s[i] = (C[i] - f[i]) / q;
      used += p * s[i]; } return t + used - Tt; };
    if (Tt <= 0) return { t: 0, C, f: C.slice(), s: [0, 0] };
    let lo = -30, hi = Math.log10(Tt); for (let k = 0; k < 80; k++) { const m = (lo + hi) / 2; if (at(10 ** m) > 0) hi = m; else lo = m; }
    const t = 10 ** ((lo + hi) / 2); at(t); return { t, C, f: f.slice(), s: s.slice() };
  }
  const veq = () => SEL[P.sel].io.reduce((a, io, i) => { const [p, q] = stS(io[1]); return a + cs[i] * V0 * p / q / CT; }, 0);
  const onsetT = (i, C) => { const io = SEL[P.sel].io[i], [p, q] = stS(io[1]); return (PP[io[1]][1] / C ** q) ** (1 / p); };

  /* ---- 3D ---- */
  const BX = 0.3, BZ = 0.9;
  X.add(X.rbox(2.0, 0.05, 2.0, 0.02, "#f8fafc", { r: 0.4 }), BX, 0, BZ);
  const bk = X.vessel("beaker", { r: 0.75, h: 1.5, color: CL0, op: 0.3, level: 0 }); X.add(bk.g, BX, 0.05, BZ); X.tag(bk.g, "Шилэн аяга 100 мл — холих сав");
  const sedM = own(X, "#ffffff", { r: 0.95 }), sed = X.cyl(0.62, 0.66, 1, sedM, { seg: 32 }); sed.position.y = 0.06; sed.visible = false; bk.g.add(sed);
  const flk = X.bubbles({ parent: bk.g, r: 0.6, y0: 0.6, y1: 0.7, size: 0.035, n: LOWQ ? 30 : 60, speed: -0.32, color: "#ffffff" });
  const cylA = X.vessel("cyl", { r: 0.22, h: 2.2, color: CL0, op: 0.3, level: 0.45, marks: 20, every: 5 }), cylB = X.vessel("cyl", { r: 0.22, h: 2.2, color: CL0, op: 0.3, level: 0.45, marks: 20, every: 5 });
  const CA0 = [-2.1, 0, 1.5], CB0 = [-1.25, 0, 2.2]; X.add(cylA.g, ...CA0); X.add(cylB.g, ...CB0);
  X.tag(cylA.g, "Хэмжээст цилиндр A — катионы уусмал 10 мл"); X.tag(cylB.g, "Хэмжээст цилиндр B — анионы уусмал 10 мл");
  const stM = own(X, CL0, { op: 0.7, r: 0.1 }), stream = X.add(X.cyl(0.035, 0.03, 1, stM, { seg: 8 }), BX + 0.2, 0, BZ); stream.visible = false;
  const lbA = X.label("", [CA0[0] - 0.3, 3.05, CA0[2]]), lbB = X.label("", [CB0[0] + 0.35, 2.5, CB0[2]]);
  const stG = new T.Group(); X.g.add(stG);
  const st = X.stand(6.0); st.g.position.set(BX + 1.05, 0, BZ - 2.3 + 0.55); stG.add(st.g); const anc = st.clamp(5.3, 2.3, -Math.PI / 2);
  const bur = X.vessel("burette", { r: 0.09, h: 3.6, color: CL0, op: 0.45, level: 1, marks: 50, every: 10, markLabels: (i) => 50 - i }); anc.add(bur.g); bur.g.position.y = -2.2;
  X.tag(bur.g, "Бюретка 50 мл — титрант 0.1 М");
  const drip = dripper(X, BX, 3.1, BZ, CL0);
  const lbV = X.label("", [BX + 0.9, 3.6, BZ]);
  const bots = [...CK.map((k) => ["c", k, CAT[k].salt]), ...AK.map((k) => ["a", k, AN[k].salt])].map(([t, k, f], i) => {
    const b = X.bottle({ label: f, h: 0.75, r: 0.22, color: t === "c" ? "#7c5a2b" : "#0e7490" }); X.add(b, -6.85 + i * 0.56, 0, -2.75);
    X.tag(b, `Урвалж: ${f}`, () => { X.setParam(t === "c" ? "cat" : "an", k); onParam(t === "c" ? "cat" : "an"); }); return [t, k, b];
  });
  const bd = board(X, 4.8, 3.26, { px: 900, y0: 0.3 }); X.add(bd.g, 4.25, 0, -1.7, -0.38); X.tag(bd.scr.mesh, "Уусах чанарын хүснэгт ба Q ↔ K_sp");

  /* ---- төлөв ---- */
  let mixes = [], cur = null, mp = 0, settle = 0, V = 0, on = [null, null], selRes = {}, flowing = false, sv = null, dirty = true, lastPl = -1, curPpt = "#ffffff";
  const sel = () => P.part === "sel";
  function partVis() { const s = sel(); cylA.g.visible = cylB.g.visible = !s; stG.visible = s; lbA.show(!s); lbB.show(!s); lbV.show(s); }
  function cylPaint() {
    const ca = CAT[P.cat], an = AN[P.an]; cylA.setColor(ca.col ? mixc(CL0, ca.col, 0.7) : CL0, ca.col ? 0.55 : 0.3); cylB.setColor(an.col ? mixc(CL0, an.col, 0.8) : CL0, an.col ? 0.55 : 0.3);
    lbA.set(`A: ${ca.salt} ${cf(10 ** +P.c1)} М`); lbB.set(`B: ${an.salt} ${cf(10 ** +P.c2)} М`);
    for (const [t, k, b] of bots) b.position.y = (t === "c" && k === P.cat && !sel()) || (t === "a" && k === P.an && !sel()) ? 0.15 : 0;
  }
  function beakerPaint() {
    if (sel()) {
      const d = SEL[P.sel], r = sv || selSolve(V), tot = r.s[0] + r.s[1];
      const base = P.sel === "mohr" ? mixc(CL0, "#f2c81f", 0.6) : CL0, pc = tot > 0 ? mixc(PP[d.io[0][1]][2], PP[d.io[1][1]][2], r.s[1] / tot) : "#ffffff", cl = clamp(tot / 0.006, 0, 1);
      curPpt = pc; bk.setLevel(0.42 + 0.3 * V / 50); bk.setColor(mixc(base, pc, 0.85 * cl), lerp(P.sel === "mohr" ? 0.5 : 0.3, 0.9, cl)); sed.visible = false; return;
    }
    if (!cur) { bk.setLevel(0); sed.visible = false; return; }
    const ca = CAT[cur.c], an = AN[cur.a], r = cur.r, e = ease(mp);
    let base = CL0; if (ca.col) base = mixc(base, ca.col, 0.45); if (an.col) base = mixc(base, an.col, 0.55);
    const cloud = r.formed ? clamp(r.mg / 25, 0.2, 1) * e : 0, pc = r.formed ? PP[cur.c + "_" + cur.a][2] : "#ffffff"; curPpt = pc;
    bk.setLevel(0.5 * clamp(mp * 3 + 0.0001, 0, 1)); bk.setColor(mixc(base, pc, cloud * (1 - 0.7 * settle)), lerp(ca.col || an.col ? 0.5 : 0.3, 0.92, cloud * (1 - 0.55 * settle)));
    sed.visible = r.formed && settle > 0.02; if (sed.visible) { sed.scale.y = Math.max(0.005, 0.12 * clamp(r.mg / 40, 0.15, 1) * settle); paint(X, sedM, pc); }
  }
  function setChart() {
    if (sel()) {
      const d = SEL[P.sel]; X.chartCfg({ x: "V(" + d.tit + "), мл", y: "lg[ион], М", type: "line", series: [{ n: d.io[0][0], c: "#2563eb" }, { n: d.io[1][0], c: "#dc2626" }], lines: [{ y: -5,
        n: "10⁻⁵ М — бүрэн тунасан", c: "#64748b" }], xr: [0, 50], yr: [-12, -1] });
      const a = [], b = []; for (let v = 0; v <= V + 1e-9; v += 0.25) { const r = selSolve(v); a.push([+v.toFixed(2), +Math.max(-12, Math.log10(r.f[0])).toFixed(3)]);
        b.push([+v.toFixed(2), +Math.max(-12, Math.log10(r.f[1])).toFixed(3)]); }
      X.plotSet(0, a); X.plotSet(1, b); lastPl = V; return;
    }
    X.chartCfg({ x: "Туршилтын №", y: "lg(Q/K_sp)", type: "scatter", series: [{ n: "тунадас үүссэн", c: "#dc2626" }, { n: "үүсээгүй", c: "#2563eb" }], lines: [{ y: 0, n: "Q = K_sp", c: "#64748b" }],
      xr: null, yr: null });
    const a = [], b = []; mixes.forEach((m, i) => { if (m[6] == null) return; (m[5] ? a : b).push([i + 1, +clamp(m[6], -14, 14).toFixed(2)]); }); X.plotSet(0, a); X.plotSet(1, b);
  }
  function drawBoard() {
    if (!dirty) return; dirty = false;
    bd.scr.set((c, W, H) => {
      c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, H);
      txt(c, "Уусах чанарын хүснэгт (25 °C)", 24, 30, { f: F(28, 800) }); txt(c, "Р — уусдаг · М — бага · Н — уусдаггүй · * — исэлдэн ангижрах", W - 24, 30, { f: F(17, 700), c: "#475569", a: "right" });
      const x0 = 120, y0 = 58, cw = (W - x0 - 20) / 6, ch = 46, hl = sel() ? SEL[P.sel].io.map((io) => io[1]) : [P.cat + "_" + P.an];
      AK.forEach((a, j) => txt(c, AN[a].s, x0 + cw * (j + 0.5), y0 + ch / 2, { f: F(22, 800), a: "center" }));
      CK.forEach((k, i) => { const y = y0 + ch * (i + 1); txt(c, CAT[k].s, x0 - 14, y + ch / 2, { f: F(22, 800), a: "right" });
        AK.forEach((a, j) => { const s = sym(k, a), x = x0 + cw * j; c.fillStyle = s === "Р" ? "#dcfce7" : s === "М" ? "#fef9c3" : s === "Н" ? "#fee2e2" : "#e2e8f0"; c.fillRect(x + 2, y + 2, cw - 4, ch - 4);
          const pp = PP[k + "_" + a]; if (pp && s !== "*") { c.fillStyle = pp[2]; c.fillRect(x + cw - 20, y + 8, 12, ch - 16); c.strokeStyle = "#94a3b8"; c.lineWidth = 1; c.strokeRect(x + cw - 20, y + 8, 12, ch - 16); }
          txt(c, s, x + cw / 2 - 6, y + ch / 2, { f: F(22, 800), a: "center", c: "#334155" });
          if (hl.includes(k + "_" + a)) { c.strokeStyle = sel() ? "#ea580c" : "#2563eb"; c.lineWidth = 5; c.strokeRect(x + 3, y + 3, cw - 6, ch - 6); } }); });
      let y = y0 + ch * 7 + 26;
      if (sel()) {
        const d = SEL[P.sel], r = sv || selSolve(V);
        d.io.forEach((io, i) => { txt(c, `${PP[io[1]][0]}: K_sp = ${sci(PP[io[1]][1], 2)}; эхлэх [${d.ti}] = ${sci(onsetT(i, cs[i]), 2)} М; c₀(${io[0]}) = ${nf(cs[i], 3)} М`, 24, y, { f: F(20, 700),
          c: i ? "#b91c1c" : "#1d4ed8" }); y += 32; });
        const onS = on[0] != null || on[1] != null ? "тунадас: " + [0, 1].filter((i) => on[i] != null).map((i) => PP[d.io[i][1]][0]).join(" + ") : "тунадасгүй";
        txt(c, `Одоо: V = ${nf(V, 2)} мл · [${d.ti}] = ${sci(r.t, 2)} М · ${onS}`, 24, y, { f: F(20, 800) });
        return;
      }
      const pp = PP[P.cat + "_" + P.an], [m, n] = sto(P.cat, P.an);
      txt(c, pp ? `${pp[0]}: K_sp = ${sci(pp[1], 2)} · Q = [${CAT[P.cat].s}]${m > 1 ? "²" : ""}·[${AN[P.an].s}]${n > 1 ? sup(n) : ""}` : `${CAT[P.cat].s} + ${AN[P.an].s}: уусдаг — тунадас үүсэхгүй`,
        24, y, { f: F(21, 800) }); y += 34;
      if (cur && mp >= 1) {
        const r = cur.r, t = r.ksp == null ? "Q-г K_sp-тэй харьцуулах шаардлагагүй (уусдаг)" : r.redox ? "Исэлдэн ангижрах урвал — K_sp-ээр шууд харьцуулахгүй"
          : `Q = ${sci(r.Q, 2)} ${r.formed ? ">" : "<"} K_sp → ${r.formed ? "тунадас үүснэ" : "тунадас үүсэхгүй"}`;
        txt(c, t, 24, y, { f: F(21, 800), c: r.formed ? "#b91c1c" : "#1d4ed8" });
      }
      else txt(c, "Холиход концентраци хоёр дахин буурна: Q-г өөрөө тооцож таамгаа сонго", 24, y, { f: F(19, 700), c: "#475569" });
      y += 30; const bx = 24, bw = W - 48, L0 = -22, L1 = 2, X0 = (v) => bx + (clamp(v, L0, L1) - L0) / (L1 - L0) * bw;
      c.fillStyle = "#e2e8f0"; c.fillRect(bx, y, bw, 14); for (let e = L0; e <= L1; e += 4) txt(c, "10" + sup(e), X0(e), y + 30, { f: F(14, 700), a: "center", c: "#64748b" });
      if (pp) { c.fillStyle = "#0f172a"; c.fillRect(X0(Math.log10(pp[1])) - 2, y - 6, 4, 26); txt(c, "K_sp", X0(Math.log10(pp[1])), y - 14, { f: F(14, 800), a: "center" }); }
      if (cur && mp >= 1 && cur.r.ksp != null) { const q = Math.log10(cur.r.Q); c.fillStyle = cur.r.formed ? "#dc2626" : "#2563eb"; c.beginPath(); c.arc(X0(q), y + 7, 9, 0, TAU); c.fill(); }
    });
  }
  function clearBeaker() { cur = null; mp = 0; settle = 0; K.clear(); stream.visible = false; cylA.g.position.set(...CA0); cylB.g.position.set(...CB0); cylA.g.rotation.z = cylB.g.rotation.z = 0;
    cylA.setLevel(0.45); cylB.setLevel(0.45); beakerPaint(); dirty = true; }
  function doMix() {
    if (sel()) return X.note("«Холих» — «Хоёр уусмал холих» хэсэгт. Энд бюреткээр дусаана", true);
    if (K.busy()) return; if (cur) clearBeaker();
    const c = P.cat, a = P.an, l1 = +P.c1, l2 = +P.c2, pred = P.pred === "yes" ? 1 : 0, r = mixCalc(c, a, l1, l2); cur = { c, a, l1, l2, pred, r }; mp = 0; settle = 0; X.step(1);
    const pour = (cy, home, lvl0) => { K.hop(cy.g, [BX - 1.85, 2.75, BZ], 3.3, 0.6).seq(0.35, (e) => { cy.g.rotation.z = -1.9 * e; })
      .seq(0.6, (e) => { cy.setLevel(lvl0 * (1 - e)); stream.visible = true; stream.position.y = 0.1; stream.scale.y = 2.1; paint(X, stM, cy === cylA ? (CAT[c].col || CL0) : (AN[a].col || CL0));
        mp = Math.max(mp, cy === cylA ? 0.15 * e : 0.15 + 0.15 * e); beakerPaint(); }, () => { stream.visible = false; })
      .seq(0.3, (e) => { cy.g.rotation.z = -1.9 * (1 - e); }).hop(cy.g, home, 3.3, 0.6); };
    pour(cylA, CA0, 0.45); pour(cylB, CB0, 0.45);
    K.seq(0.1, null, () => { mp = 0.3; });
  }
  function mixDone() {
    const r = cur.r, pp = PP[cur.c + "_" + cur.a], si = r.si; mixes.push([cur.c, cur.a, cur.l1, cur.l2, cur.pred, r.formed ? 1 : 0, si == null ? null : +si.toFixed(3)]); if (mixes.length > 30) mixes.shift();
    const graded = !r.redox, good = cur.pred === (r.formed ? 1 : 0);
    X.row([`${CAT[cur.c].salt} + ${AN[cur.a].salt}`, `${sci(r.cM, 1)} / ${sci(r.cA, 1)}`, r.ksp == null ? "Q — (уусдаг)" : `Q = ${sci(r.Q, 2)}; K_sp = ${sci(r.ksp, 2)}`,
      `${cur.pred ? "үүснэ" : "үүсэхгүй"} ${graded ? ok(good) : "(үнэлэхгүй)"}`, r.formed ? `${pp[0]}↓ ${pp[3]}, ${nf(r.mg, 2)} мг` : "тунадасгүй", r.formed ? netEq(cur.c, cur.a) : "—"]);
    setChart(); X.step(2); dirty = true;
    X.note(r.formed ? `Тунадас: ${pp[0]}↓ (${pp[3]})` : "Тунадас үүссэнгүй" + (pp ? " — Q < K_sp" : " — уусдаг давс"), graded && !good);
  }
  function selStep(dv) {
    const d = SEL[P.sel]; V = Math.min(50, V + dv); sv = selSolve(V);
    for (let i = 0; i < 2; i++) if (on[i] == null && sv.s[i] / sv.C[i] > 1e-6) {
      on[i] = +V.toFixed(2); const io = d.io[i], other = on[1 - i] != null, pp = PP[io[1]];
      let extra = ""; if (other) { const j = 1 - i, rj = sv.f[j] / sv.C[j]; extra = `${d.io[j][0]} үлдсэн ${sci(rj * 100, 2)} % → ${rj < 1e-3 ? "бүрэн ялгагдсан" : "ялгаралт дутуу"}`; }
      else { const okO = String(i + 1) === P.ord; selRes[P.sel] = [i, okO ? 1 : 0, 0]; extra = `таамаг: ${P.ord}-р ион ${ok(okO)}`; }
      X.row([`Сонгомол: ${d.tit}`, io[0], `V = ${nf(V, 2)} мл`, `[${d.ti}] = ${sci(sv.t, 2)} М`, `${pp[0]}↓ ${pp[3]} эхэлсэн`, extra]);
      X.note(`${pp[0]}↓ тунаж эхэллээ (V = ${nf(V, 2)} мл)`); X.step(3); dirty = true;
    }
    const sr = selRes[P.sel]; if (sr && !sr[2] && ((on[0] != null && on[1] != null) || V >= Math.min(50, 1.2 * veq()))) { sr[2] = 1; X.note("Сонгомол тунадасжуулалт дууслаа — «Дүгнэлт» эсвэл өөр холимог"); }
    dirty = true; if (V - lastPl >= 0.25) { lastPl = V; X.plot(0, +V.toFixed(2), +Math.max(-12, Math.log10(sv.f[0])).toFixed(3)); X.plot(1, +V.toFixed(2), +Math.max(-12, Math.log10(sv.f[1])).toFixed(3)); }
    if (V >= 50) { flowing = false; X.note("Бюретка хоосорлоо", true); }
  }
  const selDone = (k) => !!selRes[k] && !!selRes[k][2];
  function summary() {
    const n = mixes.length, gr = mixes.filter((m) => PP[m[0] + "_" + m[1]]?.[6] !== 2), gOk = gr.filter((m) => m[4] === m[5]).length;
    const s1 = Math.round(20 * Math.min(1, n / 6)), s2 = gr.length ? Math.round(20 * gOk / Math.max(gr.length, 6)) : 0;
    const qlow = mixes.some((m) => PP[m[0] + "_" + m[1]] && !m[5] && PP[m[0] + "_" + m[1]][6] !== 2), s3 = qlow ? 15 : 0;
    const cols = new Set(mixes.filter((m) => m[5]).map((m) => PP[m[0] + "_" + m[1]][3].split(" ")[0])), s4 = Math.round(10 * Math.min(1, cols.size / 3));
    const done = Object.keys(selRes).filter((k) => selDone(k)), s5 = done.length ? 15 : 0, s6 = done.some((k) => selRes[k][1]) ? 10 : 0, s7 = done.length >= 2 ? 10 : 0;
    const sc = s1 + s2 + s3 + s4 + s5 + s6 + s7; X.step(4);
    const lm = mixes[mixes.length - 1];
    X.result(`<b>Тунадас үүсэх үзэгдэл — ${sc}/100</b><br>${cm_(s1 >= 20)} Холих туршилт: ${n} (6+) — ${s1}/20<br>${cm_(s2 >= 16)} Таамаг зөв: ${gOk}/${gr.length} — ${s2}/20<br>` +
      `${cm_(qlow)} Хүснэгтэд «М/Н» боловч Q &lt; K_sp тул тунадасгүй тохиолдол олсон — ${s3}/15<br>${cm_(s4 >= 10)} Өөр өнгийн тунадас: ${cols.size} (${[...cols].join(", ") || "—"}) — ${s4}/10<br>` +
      `${cm_(s5 > 0)} Сонгомол тунадасжуулалт дуусгасан: ${done.map((k) => esc(SEL[k].n)).join("; ") || "—"} — ${s5}/15<br>` +
      `${cm_(s6 > 0)} Эхэлж тунах ионыг зөв таамагласан — ${s6}/10<br>${cm_(s7 > 0)} Хоёр өөр холимог — ${s7}/10<br>` +
      (lm ? `Сүүлийн холилт: ${CAT[lm[0]].salt} + ${AN[lm[1]].salt} → lg(Q/K_sp) = ${lm[6] == null ? "—" : nf(lm[6], 2)}. ` : "") +
      "Тунадас үүсэх нөхцөл Q &gt; K_sp; хүснэгт зөвхөн чиг хандлага өгнө — концентраци бага бол «уусдаггүй» давс ч тунахгүй.");
    return sc;
  }

  const g10 = gate(8), VW = [[[0.0, 6.9, 16.0], [0.0, 1.5, 0]], [[0.5, 7.4, 16.0], [0.5, 2.6, 0]]];
  function onParam(k) {
    if (["cat", "an", "c1", "c2"].includes(k)) { if (cur && !K.busy()) clearBeaker(); cylPaint(); dirty = true; X.step(0); }
    if (k === "sel") { V = 0; on = [null, null]; flowing = false; pickC(); sv = selSolve(0); setChart(); beakerPaint(); dirty = true; }
    if (k === "part") { flowing = false; K.clear(); if (sel()) { sv = selSolve(V); } else clearBeaker(); partVis(); cylPaint(); setChart(); beakerPaint(); dirty = true; X.view(...VW[sel() ? 1 : 0]); }
    if (k === "pred" || k === "ord") dirty = true;
  }
  const lgOpt = { min: -5, max: -1, step: 0.5, fmt: (v) => cf(10 ** v) + " М" };
  const I = {
    title: "Тунадас үүсэх нөхцөл: уусах чанарын хүснэгт, Q ба K_sp, сонгомол тунадасжуулалт",
    goal: "Хоёр ионы уусмалыг холихоос өмнө <b>уусах чанарын хүснэгт ба Q = [M]<sup>m</sup>[A]<sup>n</sup>-ийг K_sp-тэй харьцуулж</b> тунадас үүсэх эсэхийг таамаглаад шалгах; " +
      "тунадасны өнгө, хэмжээ, <b>ионы товчилсон тэгшитгэл</b> бичих; хоёр ионы холимгоос <b>сонгомол тунадасжуулалтаар</b> аль нь эхэлж тунахыг K_sp-ээр урьдчилан тооцож бюреткээр шалгах.",
    kit: ["Уусмал (0.00001–0.1 М): AgNO₃, Pb(NO₃)₂, Ba(NO₃)₂, Ca(NO₃)₂, Cu(NO₃)₂, Mg(NO₃)₂ ба NaCl, KI, Na₂SO₄, Na₂CO₃, NaOH, K₂CrO₄",
      "Хэмжээст цилиндр 10 мл ×2, шилэн аяга 100 мл", "Бюретка 50 мл, штатив; титрант 0.1 М: AgNO₃, Na₂SO₄, NaOH", "Уусах чанарын хүснэгт, K_sp-ийн лавлах (25 °C)"],
    theory: "<p>Бага уусдаг давс M<sub>m</sub>A<sub>n</sub> ⇌ mM<sup>z+</sup> + nA<sup>z−</sup>: <b>K<sub>sp</sub> = [M]<sup>m</sup>[A]<sup>n</sup></b> (ханасан уусмалд). " +
      "Ионы үржвэр Q &gt; K<sub>sp</sub> — тунадас үүснэ, " +
      "Q = K<sub>sp</sub> — тэнцвэр, Q &lt; K<sub>sp</sub> — үүсэхгүй. <b>Холиход концентраци шингэрнэ:</b> 10 мл + 10 мл → c/2. " +
      "Тунасан хэмжээ x: (c<sub>M</sub> − m·x)<sup>m</sup>(c<sub>A</sub> − n·x)<sup>n</sup> = K<sub>sp</sub>.</p>" +
      "<p>Молийн уусах чанар s = (K<sub>sp</sub>/(m<sup>m</sup>n<sup>n</sup>))<sup>1/(m+n)</sup>: хүснэгтэд s &lt; 10⁻³ М — «Н», түүнээс их бол «М». " +
      "K<sub>sp</sub> (25 °C): AgCl 1.77·10⁻¹⁰, AgI 8.52·10⁻¹⁷, Ag₂CrO₄ 1.12·10⁻¹², " +
      "PbI₂ 9.8·10⁻⁹, PbCl₂ 1.70·10⁻⁵, BaSO₄ 1.08·10⁻¹⁰, CaSO₄ 4.93·10⁻⁵, CaCO₃ 3.36·10⁻⁹, Cu(OH)₂ 2.2·10⁻²⁰, Mg(OH)₂ 5.61·10⁻¹². AgOH → Ag₂O (K = 2.0·10⁻⁸); Cu²⁺ + I⁻ — исэлдэн ангижрах урвал " +
      "(энд «сургалтын» босгоор).</p><p><b>Сонгомол тунадасжуулалт:</b> титрант нэмэхэд тунадас бүр [T] = (K<sub>sp</sub>/c<sup>q</sup>)<sup>1/p</sup> үед эхэлнэ; бага [T] шаардах нь эхэлж тунана. Хоёр дахь нь " +
      "эхлэхэд эхнийх нь 10⁻⁵ М-ээс бага үлдвэл бүрэн ялгагдсан. Мор: AgCl тунаж дууссаны дараа улаан Ag₂CrO₄ — Cl⁻-ийн титрлэлтийн индикатор.</p>",
    safety: "Хамгаалах шил, бээлий заавал. Pb²⁺, Ba²⁺, хроматын (CrO₄²⁻) нэгдлүүд хортой — арьсанд хүргэхгүй, тунадас ба уусмалыг хүнд металлын хаягдлын саванд цуглуулна, угаалтуурт асгахгүй. " +
      "AgNO₃ арьсыг харлуулна. NaOH идэмхий. Бюреткийг нүднээс доогуур түвшинд дүүргэж, юүлүүрээ авна.",
    steps: ["Катион ба анионы уусмал, концентрацийг сонгоод хүснэгт ба Q-ээр таамгаа заа", "«Холих» — 10 мл + 10 мл уусмалыг аяганд хольж тунадсыг ажигла",
      "Q ба K_sp-ийг харьцуулж бүртгэ; «М/Н» боловч тунахгүй тохиолдлыг ол", "«Сонгомол» хэсэгт эхлэх ионыг таамаглаад бюреткээр дусааж тунадас эхлэх эзлэхүүнийг тэмдэглэ", "«Дүгнэлт»"],
    params: [
      { k: "part", n: "Хэсэг", opts: [["mix", "Хоёр уусмал холих (Q ↔ K_sp)"], ["sel", "Сонгомол тунадасжуулалт"]], v: "mix" },
      { k: "cat", n: "A: катион", opts: CK.map((k) => [k, `${CAT[k].s} (${CAT[k].salt})`]), v: "ag" },
      { k: "an", n: "B: анион", opts: AK.map((k) => [k, `${AN[k].s} (${AN[k].salt})`]), v: "cl" },
      Object.assign({ k: "c1", n: "A-ийн концентраци", v: -2 }, lgOpt), Object.assign({ k: "c2", n: "B-ийн концентраци", v: -2 }, lgOpt),
      { k: "pred", n: "Таны таамаг", opts: [["yes", "тунадас үүснэ"], ["no", "тунадас үүсэхгүй"]], v: "yes" },
      { k: "sel", n: "Холимог (сонгомол)", opts: Object.keys(SEL).map((k) => [k, SEL[k].n]), v: "cli" },
      { k: "ord", n: "Эхэлж тунах нь", opts: [["1", "1-р ион"], ["2", "2-р ион"]], v: "1" },
    ],
    actions: [{ k: "mix", n: "Холих", icon: "flask", pri: true }, { k: "drip", n: "Титрант дусаах", hold: true }, { k: "rec", n: "Цэгийг бүртгэх", icon: "rec" },
      { k: "new", n: "Аяга угаах", icon: "reset" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Туршилтын №", y: "lg(Q/K_sp)", type: "scatter", series: [{ n: "тунадас үүссэн", c: "#dc2626" }, { n: "үүсээгүй", c: "#2563eb" }], lines: [{ y: 0, n: "Q = K_sp", c: "#64748b" }] },
    cols: ["Уусмал / хэсэг", "c хольсны дараа / ион", "Q ↔ K_sp / V", "Таамаг / [титрант]", "Үр дүн", "Тэгшитгэл / дүгнэлт"],
    view: { pos: VW[0][0], target: VW[0][1] },
    reset() {
      seed = newSeed(); mixes = []; selRes = {}; V = 0; on = [null, null]; flowing = false; pickC(); sv = selSolve(0); clearBeaker(); partVis(); cylPaint(); setChart(); beakerPaint();
      X.clearRows(); X.result(null); dirty = true;
    },
    onParam,
    onAction(k, down) {
      if (k === "drip") { if (down === false) { flowing = false; return; } if (!sel()) { X.note("Бюреткээр дусаах нь «Сонгомол тунадасжуулалт» хэсэгт", true); return; } flowing = true; X.step(3); return; }
      if (down === false) return;
      if (k === "mix") doMix();
      else if (k === "new") { if (sel()) { V = 0; on = [null, null]; sv = selSolve(0); setChart(); beakerPaint(); } else clearBeaker(); dirty = true; }
      else if (k === "rec") { if (!sel()) return X.note("Холилт бүр автоматаар бүртгэгдэнэ; «Цэгийг бүртгэх» — сонгомол хэсэгт", true); const d = SEL[P.sel], r = sv || selSolve(V);
        X.row([`Сонгомол: ${d.tit}`, "цэг", `V = ${nf(V, 2)} мл`, `[${d.ti}] = ${sci(r.t, 2)} М`, `[${d.io[0][0]}] = ${sci(r.f[0], 2)}; [${d.io[1][0]}] = ${sci(r.f[1], 2)} М`, ""]); }
      else if (k === "chk") summary();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); K.run(dt);
      if (cur && !K.busy() && mp < 1) { mp = Math.min(1, Math.max(mp, 0.3) + dt / 2.2); if (mp >= 1) mixDone(); }
      if (cur && mp >= 1 && cur.r.formed && settle < 1) settle = Math.min(1, settle + dt / 9);
      if (flowing && sel()) selStep(0.6 * dt);
      drip.tick(dt, flowing && sel(), 0.05 + bk.y + 0.05);
      flk.set(sel() ? (sv && sv.s[0] + sv.s[1] > 0 && flowing ? 0.5 : 0) : cur && cur.r.formed && mp > 0.3 && settle < 0.95 ? 0.7 * (1 - settle) : 0);
      paint(X, flk.mesh.material, curPpt);
      bur.setLevel(1 - V / 50); beakerPaint();
      if (g10(dt)) { drawBoard(); lbV.set(`V = ${nf(V, 2)} мл`); }
    },
    read() {
      if (sel()) { const d = SEL[P.sel], r = sv || selSolve(V);
        return [["V(" + d.tit + ")", nf(V, 2), "мл"], [`[${d.ti}]`, sci(r.t, 2), "М"], [`[${d.io[0][0]}] үлдсэн`, sci(r.f[0], 2), "М"], [`[${d.io[1][0]}] үлдсэн`, sci(r.f[1], 2), "М"],
          ["Тунадас", [0, 1].filter((i) => on[i] != null).map((i) => PP[d.io[i][1]][0] + "↓").join(" + ") || "—"], ["Эквивалент (нийт)", nf(veq(), 2), "мл"]]; }
      const pp = PP[P.cat + "_" + P.an], r = cur && mp >= 1 ? cur.r : null;
      return [["[катион] хольсны дараа", sci(10 ** +P.c1 / 2, 2), "М"], ["[анион] хольсны дараа", sci(10 ** +P.c2 / 2, 2), "М"], ["K_sp", pp ? sci(pp[1], 2) : "уусдаг"], ["Хүснэгтэд", sym(P.cat, P.an)],
        ["Q", r ? sci(r.Q, 2) : "— (холиогүй)"], ["Тунадас", r ? (r.formed ? `${pp[0]}↓ ${pp[3]}` : "үүсээгүй") : "—"], ["Тунадасны масс", r && r.formed ? nf(r.mg, 2) : "—", "мг"]];
    },
    busy: () => K.busy() || flowing || (!!cur && mp < 1),
    snap: () => ({ seed, mixes, cur: cur ? [cur.c, cur.a, cur.l1, cur.l2, cur.pred, +mp.toFixed(4)] : null, V: +V.toFixed(3), on, selRes }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = num(s.seed, 1, 4294967295, seed) >>> 0; K.clear(); flowing = false;
      mixes = (Array.isArray(s.mixes) ? s.mixes : []).filter((m) => Array.isArray(m) && CAT[m[0]] && AN[m[1]]).slice(-30)
        .map((m) => [m[0], m[1], num(m[2], -5, -1, -2), num(m[3], -5, -1, -2), m[4] ? 1 : 0, m[5] ? 1 : 0, m[6] == null ? null : num(m[6], -60, 60, 0)]);
      selRes = {}; if (s.selRes && typeof s.selRes === "object") for (const k of Object.keys(s.selRes)) if (SEL[k] && Array.isArray(s.selRes[k])) selRes[k] = [s.selRes[k][0] ? 1 : 0,
        s.selRes[k][1] ? 1 : 0, s.selRes[k][2] ? 1 : 0];
      pickC(); V = num(s.V, 0, 50, 0); on = Array.isArray(s.on) ? [0, 1].map((i) => s.on[i] == null ? null : num(s.on[i], 0, 50, 0)) : [null, null]; sv = selSolve(V); lastPl = V;
      clearBeaker();
      const c = s.cur; if (Array.isArray(c) && CAT[c[0]] && AN[c[1]]) { const l1 = num(c[2], -5, -1, -2), l2 = num(c[3], -5, -1, -2);
        cur = { c: c[0], a: c[1], l1, l2, pred: c[4] ? 1 : 0, r: mixCalc(c[0], c[1], l1, l2) }; mp = Math.max(0.3, num(c[5], 0, 1, 1)); settle = mp >= 1 && cur.r.formed ? 1 : 0; }
      partVis(); cylPaint(); beakerPaint(); dirty = true;
    },
    dispose() {},
  };
  return I;
};

/* ======================= cplx — комплекс нэгдлийн 3D загвар, нэршил, [Cu(NH₃)₄]²⁺ үүсэх ======================= */
M.cplx = (X) => {
  const P = X.p, LOWQ = isLow(), V3 = (x, y, z) => new T.Vector3(x, y, z);
  const EL = { N: ["#3050f8", 0.17], O: ["#ff2a2a", 0.17], H: ["#f4f4f5", 0.1], Cl: ["#22c55e", 0.25], C: ["#3a3a3a", 0.16] };
  const MET = { Ag: "#c0c0c0", Cu: "#c88033", Zn: "#7d80b0", Ni: "#50d050", Fe: "#e06633", Co: "#f090a0", Pt: "#d0d0e0" };
  const LIG = { NH3: ["NH₃", "аммин", 0], H2O: ["H₂O", "аква", 0], Cl: ["Cl⁻", "хлоро", -1], CN: ["CN⁻", "циано", -1], OH: ["OH⁻", "гидроксо", -1] };
  const GEO = { lin: "шугаман", tet: "тетраэдр", sq: "хавтгай дөрвөлжин", oct: "октаэдр" }, ANG = { lin: "180°", tet: "109.5°", sq: "90° ба 180°", oct: "90° ба 180°" };
  // f — томьёо, m — төв атом, ox — исэлдэлтийн зэрэг, L — [[лиганд, тоо]], g — геометр, col/cn — уусмалын өнгө, nm — нэр, w — буруу хоёр хувилбар
  const CX = {
    agnh3: { f: "[Ag(NH₃)₂]⁺", m: "Ag", ox: 1, L: [["NH3", 2]], g: "lin", col: "#eef3f8", cn: "өнгөгүй", nm: "диамминмөнгө(I) ион", w: ["тетраамминмөнгө(I) ион", "диамминаргентат(I) ион"] },
    cunh3: { f: "[Cu(NH₃)₄]²⁺", m: "Cu", ox: 2, L: [["NH3", 4]], g: "sq", col: "#2335b0", cn: "тод хөх ягаан", nm: "тетраамминзэс(II) ион", w: ["тетраамминзэс(I) ион", "тетраамминкупрат(II) ион"] },
    cuh2o: { f: "[Cu(H₂O)₆]²⁺", m: "Cu", ox: 2, L: [["H2O", 6]], g: "oct", col: "#8cc4ee", cn: "цайвар цэнхэр", nm: "гексааквазэс(II) ион", w: ["тетрааквазэс(II) ион", "гексааквакупрат(II) ион"] },
    cucl4: { f: "[CuCl₄]²⁻", m: "Cu", ox: 2, L: [["Cl", 4]], g: "tet", col: "#b9c93a", cn: "шаргал ногоон", nm: "тетрахлорокупрат(II) ион", w: ["тетрахлорозэс(II) ион", "тетрахлорокупрат(III) ион"] },
    znnh3: { f: "[Zn(NH₃)₄]²⁺", m: "Zn", ox: 2, L: [["NH3", 4]], g: "tet", col: "#eef3f8", cn: "өнгөгүй", nm: "тетраамминцайр(II) ион", w: ["гексаамминцайр(II) ион", "тетраамминцинкат(II) ион"] },
    znoh: { f: "[Zn(OH)₄]²⁻", m: "Zn", ox: 2, L: [["OH", 4]], g: "tet", col: "#eef3f8", cn: "өнгөгүй", nm: "тетрагидроксоцинкат(II) ион", w: ["тетрагидроксоцайр(II) ион", "дигидроксоцинкат(II) ион"] },
    nicn: { f: "[Ni(CN)₄]²⁻", m: "Ni", ox: 2, L: [["CN", 4]], g: "sq", col: "#e8c547", cn: "шар", nm: "тетрацианоникелат(II) ион", w: ["тетрацианоникель(II) ион", "тетрацианоникелат(IV) ион"] },
    ninh3: { f: "[Ni(NH₃)₆]²⁺", m: "Ni", ox: 2, L: [["NH3", 6]], g: "oct", col: "#6b6fd6", cn: "хөх ягаан", nm: "гексаамминникель(II) ион", w: ["гексаамминникелат(II) ион", "тетраамминникель(II) ион"] },
    fecn6: { f: "[Fe(CN)₆]³⁻", m: "Fe", ox: 3, L: [["CN", 6]], g: "oct", col: "#e9b72f", cn: "шар улбар", nm: "гексацианоферрат(III) ион", w: ["гексацианоферрат(II) ион", "гексацианотөмөр(III) ион"] },
    cocl4: { f: "[CoCl₄]²⁻", m: "Co", ox: 2, L: [["Cl", 4]], g: "tet", col: "#2f5fd0", cn: "хөх", nm: "тетрахлорокобальтат(II) ион", w: ["тетрахлорокобальт(II) ион", "гексахлорокобальтат(II) ион"] },
    coh2o: { f: "[Co(H₂O)₆]²⁺", m: "Co", ox: 2, L: [["H2O", 6]], g: "oct", col: "#e8a0b8", cn: "ягаан", nm: "гексааквакобальт(II) ион", w: ["гексааквакобальтат(II) ион", "гексааквакобальт(III) ион"] },
    ptcl: { f: "цис-[Pt(NH₃)₂Cl₂]", m: "Pt", ox: 2, L: [["NH3", 2], ["Cl", 2]], g: "sq", col: "#f3e7a0", cn: "цайвар шар", nm: "цис-диамминдихлороплатин(II)", w: ["цис-диамминдихлороплатинат(II)",
      "цис-диамминдихлороплатин(IV)"] },
    ptcl2: { f: "транс-[Pt(NH₃)₂Cl₂]", m: "Pt", ox: 2, L: [["NH3", 1], ["Cl", 1], ["NH3", 1], ["Cl", 1]], g: "sq", col: "#f6eda8", cn: "цайвар шар",
      nm: "транс-диамминдихлороплатин(II)", w: ["цис-диамминдихлороплатин(II)", "транс-тетраамминплатин(II)"] },
  };
  // d-электроны тоо = бүлгийн дугаар − исэлдэлтийн зэрэг: d⁸ (Ni²⁺, Pt²⁺) → хавтгай дөрвөлжин, d¹⁰ (Zn²⁺, Ag⁺) → тетраэдр/шугаман
  const GRP = { Ag: 11, Cu: 11, Zn: 12, Ni: 10, Fe: 8, Co: 9, Pt: 10 };
  const lagg = (d) => { const m = {}; d.L.forEach(([l, n]) => { m[l] = (m[l] || 0) + n; }); return Object.keys(m).map((l) => `${LIG[l][0]}×${m[l]} ${LIG[l][1]}`).join(", "); };
  const CKS = Object.keys(CX), s3 = 1 / Math.sqrt(3), cnOf = (d) => d.L.reduce((a, l) => a + l[1], 0);
  const DIR = { lin: [[1, 0, 0], [-1, 0, 0]], tet: [[s3, s3, s3], [s3, -s3, -s3], [-s3, s3, -s3], [-s3, -s3, s3]], sq: [[1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 0, -1]], oct: [[1, 0, 0], [-1, 0, 0], [0,
    1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]] };
  // Cu²⁺ + NH₃: lg β₁…β₄ = 4.31, 7.98, 11.02, 13.32; K_sp(Cu(OH)₂) = 2.2·10⁻²⁰; K_b(NH₃) = 1.8·10⁻⁵ (25 °C)
  const KSP = 2.2e-20, KB = 1.8e-5, LB = [4.31, 7.98, 11.02, 13.32].map((x) => 10 ** x), CU0 = 0.05, VC = 20;
  function eqm(V) {
    const Vt = VC + V, Cu = CU0 * VC / Vt, N = +P.cn3 * V / Vt;
    if (N <= 1e-9) return { fr: [1, 0, 0, 0], pH: 4.6 };
    let D = 1, nb = 0, oh = 0, b = 0, s = 0, cuf = 0;
    const at = (a) => {
      D = 1; nb = 0; let ap = 1; for (let n = 0; n < 4; n++) { ap *= a; D += LB[n] * ap; nb += (n + 1) * LB[n] * ap; }
      const ka = KB * a; oh = Math.sqrt(ka); cuf = Cu / D; s = 0; b = oh;
      if (cuf * ka > KSP) { // Cu(OH)₂ тунадастай: [NH₄⁺] = [OH⁻] + 2s → oh³ + 2Cu·oh² − K_b·a·oh − 2K_sp·D = 0 (ганц эерэг шийд), Ньютон дээрээс
        let o = Math.min(oh, 2 * Math.max(ka / (2 * Cu), Math.sqrt(KSP * D / Cu)));
        for (let k = 0; k < 40; k++) {
          const n = o - (o * o * o + 2 * Cu * o * o - ka * o - 2 * KSP * D) / (3 * o * o + 4 * Cu * o - ka); if (!(n > 0)) break;
          const dn = Math.abs(n - o); o = n; if (dn < 1e-12 * o) break;
        }
        oh = o; b = ka / oh; s = Math.max(0, (b - oh) / 2); cuf = KSP / (oh * oh);
      }
      return a + b + cuf * nb - N;
    };
    let lo = -12, hi = Math.log10(N); for (let k = 0; k < 44; k++) { const m = (lo + hi) / 2; if (at(10 ** m) > 0) hi = m; else lo = m; }
    const a = 10 ** ((lo + hi) / 2); at(a);
    const f0 = cuf / Cu, f4 = cuf * LB[3] * a ** 4 / Cu, fp = clamp(s / Cu, 0, 1);
    return { fr: [f0, fp, Math.max(0, 1 - f0 - f4 - fp), f4], pH: Math.max(4.6, 14 + Math.log10(oh)) };
  }
  const solCol = (e) => { const [f0, fp, fi, f4] = e.fr, sol = Math.max(1e-9, f0 + fi + f4);
    return [mixc(mixc(mixc("#8cc4ee", "#4f7fd6", fi / sol), "#2335b0", f4 / sol), "#a9cfe9", fp * 0.9), Math.min(0.95, 0.45 + 0.45 * fp + 0.45 * f4)]; };
  const obsOf = (e) => e.fr[3] > 0.6 ? "тод хөх ягаан уусмал" : e.fr[1] > 0.3 ? "цайвар хөх булингар (Cu(OH)₂↓)" : e.fr[3] > 0.2 ? "хөх, бага зэрэг булингар" : "цайвар цэнхэр";

  /* ---- 3D: загварын тавцан ---- */
  const MX = 3.35, MY = 3.0, MZ = 0.2;
  X.add(X.cyl(1.2, 1.35, 0.25, "#1f2937", { r: 0.4, seg: 40 }), MX, 0, MZ); X.add(X.cyl(0.06, 0.06, MY - 1.3, X.glass(), { seg: 10 }), MX, 0.25, MZ).renderOrder = 2;
  const mg = new T.Group(); mg.position.set(MX, MY, MZ); X.g.add(mg); const mi = new T.Group(); mi.rotation.x = 0.32; mi.scale.setScalar(1.15); mg.add(mi);
  const NA = 40, aim = imesh(X, new T.SphereGeometry(1, 20, 14), own(X, "#ffffff", { r: 0.3 }), NA, mi), bim = imesh(X, new T.CylinderGeometry(1, 1, 1, 10), own(X, "#ffffff", { r: 0.4, m: 0.3 }), NA, mi);
  X.tag(aim, "Атом: төв ион (том), донор атом N/O/C/Cl, H — бөмбөлөг-савх загвар"); X.tag(bim, "Холбоо: саарал зузаан — координацын (донор → төв ион)");
  const pg = new T.BufferGeometry(); pg.setAttribute("position", new T.BufferAttribute(new Float32Array(24 * 3), 3));
  const poly = new T.LineSegments(pg, new T.LineBasicMaterial({ color: X.col("#f59e0b"), transparent: true, opacity: 0.9 })); poly.frustumCulled = false; mi.add(poly);
  const lbF = X.label("", [MX, 5.15, MZ], { cls: "big" });
  const card = board(X, 4.4, 2.9, { px: 640, y0: 0.6 }); X.add(card.g, -0.55, 0, -2.3, 0.04); X.tag(card.scr.mesh, "Комплексын карт");
  const leg = board(X, 2.3, 0.95, { px: 460, y0: 0.12 }); X.add(leg.g, MX, 0, MZ + 1.75); X.tag(leg.scr.mesh, "Атомын өнгөний тайлбар");
  function drawLeg(d) {
    leg.scr.set((c, W, H) => {
      c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, H);
      [[MET[d.m], d.m + " — төв ион"], [EL.N[0], "N"], [EL.O[0], "O"], [EL.Cl[0], "Cl"], [EL.C[0], "C"], [EL.H[0], "H"]].forEach(([cl, t], i) => {
        const x = i ? 20 + ((i - 1) % 5) * 88 : 20, y = i ? 120 : 44; c.beginPath(); c.arc(x + 12, y, i ? 12 : 16, 0, TAU); c.fillStyle = cl; c.fill();
        c.strokeStyle = "#64748b"; c.lineWidth = 1.5; c.stroke(); txt(c, t, x + 32, y, { f: F(i ? 22 : 24, 800) });
      });
      c.strokeStyle = "#f59e0b"; c.lineWidth = 4; c.beginPath(); c.moveTo(W - 150, 44); c.lineTo(W - 110, 44); c.stroke(); txt(c, "ирмэг", W - 100, 44, { f: F(20, 700), c: "#92400e" });
    });
  }

  /* ---- 3D: Cu²⁺ + NH₃ титрлэлт ---- */
  const BX = -4.4, BZ = 0.5;
  const st = X.stand(6.0); X.add(st.g, BX - 0.15, 0, BZ + 0.55); const anc = st.clamp(5.2, 1.2, 0);
  const bur = X.vessel("burette", { r: 0.09, h: 3.6, color: "#e8f4ff", op: 0.4, level: 1, marks: 25, every: 5, markLabels: (i) => 25 - i }); anc.add(bur.g); bur.g.position.y = -2.2;
  X.tag(bur.g, "Бюретка 25 мл — NH₃·H₂O");
  const bk = X.vessel("beaker", { r: 0.7, h: 1.4, color: "#8cc4ee", op: 0.42, level: 0.4 }); X.add(bk.g, BX, 0.22, BZ); X.tag(bk.g, "Шилэн аяга — CuSO₄ 0.05 М, 20 мл");
  const flk = X.bubbles({ parent: bk.g, r: 0.55, y0: 0.5, y1: 0.6, size: 0.035, n: LOWQ ? 30 : 60, speed: -0.3, color: "#a9cfe9" });
  const drip = dripper(X, BX, 3.0, BZ, "#e8f4ff");
  const ph = X.device({ w: 1.6, h: 1.0, d: 1.1, color: "#eef2f7", label: "pH-метр", screen: { w: 1.2, h: 0.42, y: 0.68 } }); X.add(ph.g, BX + 2.35, 0, BZ - 1.05, -0.3);
  X.add(X.cyl(0.045, 0.045, 1.9, "#e2e8f0", { r: 0.25 }), BX + 0.32, 0.45, BZ - 0.15).rotation.z = -0.12; X.wire([BX + 0.55, 2.35, BZ - 0.15], [BX + 2.0, 0.55, BZ - 0.65], "#1f2937", { sag: 0.8 });
  X.add(X.bottle({ label: "NH₃·H₂O", h: 0.9, r: 0.26, color: "#0e7490" }), BX - 1.6, 0, BZ - 1.9); X.add(X.bottle({ label: "CuSO₄", h: 0.9, r: 0.26, color: "#1d4ed8" }), BX - 0.9, 0, BZ - 2.2);
  const lbV = X.label("", [BX + 1.0, 3.4, BZ]);

  /* ---- төлөв ---- */
  let seed = newSeed(), quiz = {}, names = {}, V = 0, flowing = false, ev = eqm(0), maxP = 0, maxC = 0, nrec = 0, lastPl = -1, dirty = true, lastScr = "";
  const ordOf = (k) => { const r = rng(seed ^ hstr(k)), a = [0, 1, 2]; for (let i = 2; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function perp(u) { const v = new T.Vector3().crossVectors(u, Math.abs(u.y) < 0.9 ? UPV : V3(1, 0, 0)).normalize(); return [v, new T.Vector3().crossVectors(u, v)]; }
  function build() {
    const d = CX[P.cx], dirs = DIR[d.g], ats = [[V3(0, 0, 0), MET[d.m], 0.34]], bds = [], dps = [], O = V3(0, 0, 0), ligs = [];
    d.L.forEach(([l, n]) => { for (let i = 0; i < n; i++) ligs.push(l); });
    const A = (el, q) => ats.push([q, EL[el][0], EL[el][1]]), B = (a, b, r, c) => bds.push([a, b, r, c]);
    ligs.forEach((l, i) => {
      const u = V3(...dirs[i]).normalize(), p = u.clone().multiplyScalar(1.25), [v, w] = perp(u); dps.push(p);
      A(l === "Cl" ? "Cl" : l === "NH3" ? "N" : l === "CN" ? "C" : "O", p); B(O, p, 0.055, "#94a3b8");
      const hs = l === "NH3" ? [[70.5, 0], [70.5, 120], [70.5, 240]] : l === "H2O" ? [[52, 0], [52, 180]] : l === "OH" ? [[70, 0]] : [];
      hs.forEach(([th, ph0]) => { const t = th * Math.PI / 180, f = ph0 * Math.PI / 180, q = p.clone().addScaledVector(u, 0.42 * Math.cos(t)).addScaledVector(v,
        0.42 * Math.sin(t) * Math.cos(f)).addScaledVector(w, 0.42 * Math.sin(t) * Math.sin(f)); A("H", q); B(p, q, 0.035, "#cbd5e1"); });
      if (l === "CN") { const q = p.clone().addScaledVector(u, 0.5); A("N", q); B(p, q, 0.06, "#64748b"); }
    });
    for (let i = 0; i < NA; i++) { if (i < ats.length) { const [q, c, r] = ats[i]; put(aim, i, q.x, q.y, q.z, r); setCol(aim, i, c); } else hide(aim, i); }
    for (let i = 0; i < NA; i++) { if (i < bds.length) { const [a, b, r, c] = bds[i]; putBond(bim, i, a, b, r); setCol(bim, i, c); } else hide(bim, i); }
    U(aim); U(bim);
    const arr = pg.attributes.position.array; let n = 0, mA = 7;
    for (let i = 0; i < dps.length; i++) for (let j = i + 1; j < dps.length; j++) mA = Math.min(mA, dps[i].angleTo(dps[j]));
    for (let i = 0; i < dps.length; i++) for (let j = i + 1; j < dps.length; j++) if (dps[i].angleTo(dps[j]) < mA + 0.02 && n < 24) { dps[i].toArray(arr, n * 3); dps[j].toArray(arr, n * 3 + 3); n += 2; }
    pg.setDrawRange(0, n); pg.attributes.position.needsUpdate = true; poly.visible = !!P.poly;
    setL(lbF, d.f); drawLeg(d); dirty = true; ui();
  }
  function ui() {
    const d = CX[P.cx], ans = names[P.cx], opts = ordOf(P.cx).map((i) => i === 0 ? d.nm : d.w[i - 1]);
    const box = X.ui(`<div style="display:grid;gap:6px"><b>Нэршил: ${esc(d.f)} — зөв нэрийг сонго</b>` +
      opts.map((o, i) => `<button type="button" class="lab-btn" data-nm="${i}" style="justify-content:flex-start;text-align:left;` +
        `${ans != null && o === d.nm ? "background:#dcfce7;border-color:#16a34a" : ""}">${esc(o)}</button>`).join("") +
      (ans == null ? "" : `<span style="font-weight:700;color:${ans ? "#047857" : "#b91c1c"}">${ans ? "✓ Зөв" : "✗ Буруу — зөв нэр: " + esc(d.nm)}</span>`) + "</div>");
    box.querySelectorAll("button[data-nm]").forEach((b) => { b.onclick = () => pickName(opts[+b.dataset.nm]); });
  }
  function pickName(o) {
    const k = P.cx, d = CX[k]; if (names[k] != null) return X.note("Энэ комплексын нэрийг аль хэдийн сонгосон", true);
    names[k] = o === d.nm ? 1 : 0; X.row(["Нэршил", d.f, o, d.nm, ok(names[k]), "лиганд (тоо) + төв атом (исэлдэлтийн зэрэг); анион комплекст «-ат»"]);
    X.step(2); ui(); dirty = true; X.note(names[k] ? "✓ Нэр зөв" : "✗ Нэр буруу", !names[k]); X.sync();
  }
  function check() {
    const k = P.cx, d = CX[k], cn = cnOf(d), r = [+P.ox === d.ox, +P.cn === cn, P.geo === d.g], first = !quiz[k];
    if (first) quiz[k] = r.map((b) => b ? 1 : 0);
    X.row(["Бүтэц", d.f, `+${P.ox}; КТ ${P.cn}; ${GEO[P.geo]}`, `+${d.ox}; КТ ${cn}; ${GEO[d.g]}`, r.every(Boolean) ? "✓ бүгд зөв" : `${r.filter(Boolean).length}/3 зөв`,
      `L–M–L ${ANG[d.g]}${first ? "" : " (давтан — оноонд орохгүй)"}`]);
    X.step(1); dirty = true; X.note(r.every(Boolean) ? "✓ Төв ион, КТ, геометр зөв" : "Зарим хариулт буруу — картаас зөвийг хар", !r.every(Boolean));
  }
  function drawCard() {
    if (!dirty) return; dirty = false;
    const d = CX[P.cx], q = quiz[P.cx], nmK = names[P.cx], cn = cnOf(d), chg = d.ox + d.L.reduce((a, [l, n]) => a + LIG[l][2] * n, 0);
    card.scr.set((c, W, H) => {
      c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, H); rr(c, 16, 14, 58, 58, 12); c.fillStyle = d.col; c.fill(); c.strokeStyle = "#94a3b8"; c.lineWidth = 2; c.stroke();
      txt(c, d.f, 90, 44, { f: F(d.f.length > 14 ? 32 : 38, 800) });
      const rows = [["Төв атом", `${d.m} (${q ? "+" + d.ox : "?"})`], ["Лиганд", lagg(d)], ["Ионы цэнэг",
        chg ? (chg > 0 ? "+" : "−") + Math.abs(chg) : "0 (саармаг)"],
        ["Координацын тоо", q ? String(cn) : "?"], ["Геометр", q ? `${GEO[d.g]} (${ANG[d.g]})` : "?"], ["d-электрон", q ? "d" + sup(GRP[d.m] - d.ox) : "?"],
        ["Нэр", nmK != null ? d.nm : "?"], ["Уусмалын өнгө", d.cn]];
      rows.forEach(([a, b], i) => { const y = 106 + i * 40; if (i % 2 === 0) { c.fillStyle = "#eef2f7"; c.fillRect(8, y - 19, W - 16, 38); } txt(c, a, 18, y, { f: F(23, 700), c: "#475569" });
        txt(c, b, W - 18, y, { f: F(b.length > 26 ? 21 : 25, 800), a: "right", c: b === "?" ? "#94a3b8" : "#0f172a" }); });
    });
  }
  function paintBk() { const [hx, op] = solCol(ev); bk.setColor(hx, op); bk.setLevel(Math.min(0.92, 0.4 * (VC + V) / VC)); bur.setLevel(1 - V / 25); }
  function setChart(rebuild) {
    if (rebuild) X.chartCfg({ x: "V(NH₃), мл", y: "Зэсийн хэлбэр, %", type: "line", xr: [0, 25], yr: [0, 100], series: [{ n: "Cu²⁺(aq)", c: "#38bdf8" }, { n: "Cu(OH)₂↓", c: "#94a3b8" },
      { n: "[Cu(NH₃)₁₋₃]²⁺", c: "#7c3aed" }, { n: "[Cu(NH₃)₄]²⁺", c: "#1e3a8a" }] });
    const S = [[], [], [], []]; for (let v = 0; v <= V + 1e-9; v += 0.2) { const e = eqm(v); for (let i = 0; i < 4; i++) S[i].push([+v.toFixed(2), +(e.fr[i] * 100).toFixed(2)]); }
    for (let i = 0; i < 4; i++) X.plotSet(i, S[i]); lastPl = V;
  }
  function stepV(dv) {
    V = Math.min(25, V + dv); ev = eqm(V); maxP = Math.max(maxP, ev.fr[1]); maxC = Math.max(maxC, ev.fr[3]);
    if (V - lastPl >= 0.2) { lastPl = V; for (let i = 0; i < 4; i++) X.plot(i, +V.toFixed(2), +(ev.fr[i] * 100).toFixed(2)); }
    if (V >= 25) { flowing = false; X.note("Бюретка хоосорлоо", true); }
  }
  function summary() {
    const qk = Object.keys(quiz), all = qk.filter((k) => quiz[k].every((b) => b)), geos = new Set(all.map((k) => CX[k].g)), nk = Object.keys(names), nOk = nk.filter((k) => names[k]).length;
    const s1 = Math.round(30 * Math.min(1, all.length / 6)), s2 = Math.round(10 * geos.size / 4), s3 = Math.round(20 * Math.min(1, nOk / 4)), s4 = maxP >= 0.5 ? 10 : 0, s5 = maxC >= 0.8 ? 10 : 0,
      s6 = nrec >= 5 ? 10 : 0, s7 = quiz.cunh3 ? 10 : 0, iso = names.ptcl != null && names.ptcl2 != null;
    const sc = s1 + s2 + s3 + s4 + s5 + s6 + s7; X.step(4);
    X.result(`<b>Комплекс нэгдлийн загвар — ${sc}/100</b><br>${cm_(s1 >= 30)} Бүтцийн сорил бүрэн зөв: ${all.length}/${qk.length} (6+) — ${s1}/30<br>` +
      `${cm_(geos.size >= 4)} Геометр: ${[...geos].map((g) => GEO[g]).join(", ") || "—"} — ${s2}/10<br>${cm_(s3 >= 20)} Нэршил зөв: ${nOk}/${nk.length} (4+) — ${s3}/20<br>` +
      `${cm_(s4 > 0)} Cu(OH)₂↓ тунадас ажигласан (хамгийн их ${nf(maxP * 100, 0)} %) — ${s4}/10<br>${cm_(s5 > 0)} Илүүдэл NH₃-т тунадас уусч [Cu(NH₃)₄]²⁺ давамгайлсан (${nf(maxC * 100, 0)} %) — ${s5}/10<br>` +
      `${cm_(s6 > 0)} Титрлэлтийн цэг бүртгэсэн: ${nrec} (5+) — ${s6}/10<br>${cm_(s7 > 0)} [Cu(NH₃)₄]²⁺-ийн бүтцийг загвараар шалгасан — ${s7}/10<br>` +
      (iso ? `Цис/транс изомер: хоёуланг нь нэрлэсэн (${names.ptcl && names.ptcl2 ? "✓ зөв" : "✗ алдаатай"}) — лигандын байрлал өөр, томьёо ижил.<br>` : "") +
      `Тооцоо (lg β₄ = 13.32, K_sp = 2.2·10⁻²⁰): одоо V = ${nf(V, 2)} мл, pH ${nf(ev.pH, 2)}; Cu²⁺(aq) ${nf(ev.fr[0] * 100, 1)} %, Cu(OH)₂ ${nf(ev.fr[1] * 100, 1)} %, [Cu(NH₃)₄]²⁺ ${nf(ev.fr[3] * 100, 1)} %.`);
    return sc;
  }

  const g10 = gate(10);
  const I = {
    title: "Комплекс нэгдлийн загвар: координацын геометр, нэршил, [Cu(NH₃)₄]²⁺ үүсэх",
    goal: "Комплекс нэгдлийн <b>төв ион, лиганд, донор атом, координацын тоо</b>-г 3D загвараас тодорхойлж <b>шугаман, тетраэдр, хавтгай дөрвөлжин, октаэдр</b> геометрийг ялгах; " +
      "комплекс ионы цэнэгээс <b>төв атомын исэлдэлтийн зэрэг</b>-ийг олж, <b>нэрлэх</b>; " +
      "Cu²⁺-ийн уусмалд аммиак дусаахад эхлээд Cu(OH)₂↓ тунаж, илүүдэлд уусч тод хөх <b>[Cu(NH₃)₄]²⁺</b> үүсэхийг хэлбэрийн тархалтаар тайлбарлах.",
    kit: ["Комплексын бөмбөлөг-савх загварын иж бүрдэл (эргэдэг тавцан)", "CuSO₄ 0.05 М — 20 мл, шилэн аяга", "Бюретка 25 мл, NH₃·H₂O 0.5 / 1 / 2 / 6 М", "pH-метр", "Комплексын карт (13 комплекс)"],
    theory: "<p><b>Комплекс нэгдэл</b>: төв ион (ихэвчлэн шилжилтийн металл — электрон пар хүлээн авагч) ба <b>лиганд</b> (NH₃, H₂O, Cl⁻, CN⁻, OH⁻ — донор атомын ганц электрон пар) " +
      "донор-акцептор (координацын) холбоогоор холбогдоно. <b>Координацын тоо</b> — донор атомын тоо: 2 → шугаман (180°), 4 → тетраэдр (109.5°) эсвэл хавтгай дөрвөлжин (90°, d⁸: Ni²⁺, Pt²⁺; Cu²⁺), " +
      "6 → октаэдр (90°). Комплекс ионы цэнэг = төв атомын исэлдэлтийн зэрэг + лигандын цэнэгийн нийлбэр. " +
      "d-электроны тоо = бүлгийн дугаар − исэлдэлтийн зэрэг (Cu²⁺ d⁹, Ni²⁺ ба Pt²⁺ d⁸, Zn²⁺ d¹⁰). " +
      "Хавтгай дөрвөлжин MA₂B₂-д <b>цис</b> (ижил лиганд зэргэлдээ, 90°) ба <b>транс</b> (эсрэг талд, 180°) геометрийн изомер бий — " +
      "цис-[Pt(NH₃)₂Cl₂] (цисплатин) хавдрын эсрэг эм, транс изомер нь идэвхгүй.</p>" +
      "<p><b>Нэршил:</b> лигандын тоо (ди-, три-, тетра-, гекса-) + лигандын нэр (аммин, аква, хлоро, циано, гидроксо; хэд хэдэн бол цагаан толгойн дарааллаар) + төв атом + (исэлдэлтийн зэрэг ром тоогоор). " +
      "Анион комплекст металлын нэр «-ат» дагавартай: купрат, феррат, цинкат, никелат, кобальтат.</p>" +
      "<p><b>Cu²⁺ + NH₃:</b> бага NH₃ — Cu²⁺ + 2NH₃ + 2H₂O → Cu(OH)₂↓ + 2NH₄⁺; илүүдэлд Cu(OH)₂ + 2NH₄⁺ + 2NH₃ → [Cu(NH₃)₄]²⁺ + 2H₂O. Тэнцвэрийн бодолт: lg β₁…β₄ = 4.31; 7.98; 11.02; 13.32, " +
      "K<sub>sp</sub>(Cu(OH)₂) = 2.2·10⁻²⁰, K<sub>b</sub>(NH₃) = 1.8·10⁻⁵; [NH₄⁺] = [OH⁻] + 2s (протоны тэнцвэр). CuSO₄-ийн анхны pH 4.6 — сургалтын ойролцоо. " +
      "Өнгө: [Cu(H₂O)₆]²⁺ цайвар цэнхэр, [Cu(NH₃)₄]²⁺ тод хөх ягаан.</p>",
    safety: "Хамгаалах шил, бээлий. Өтгөн аммиак цочмог үнэртэй — татах шүүгээнд ажиллаж, гараараа сэвж үнэрлэнэ. CuSO₄ хортой — залгихгүй, хаягдлыг металлын хаягдлын саванд. " +
      "Цианид (CN⁻) ба кобальт, никелийн нэгдлүүдтэй зөвхөн загвараар танилцана — бодитоор багшийн хяналтгүй ажиллахгүй; цианидыг хүчилтэй хэзээ ч холихгүй.",
    steps: ["Комплексыг сонгож 3D загварыг ажигла: төв атом, лиганд, донор атом, олон талст", "Исэлдэлтийн зэрэг, координацын тоо, геометрээ сонгоод «Хариултыг шалгах»",
      "Самбарын доорх нэршлийн зөв хувилбарыг сонго", "CuSO₄-д NH₃ дусааж Cu(OH)₂↓ ба [Cu(NH₃)₄]²⁺ үүсэхийг ажиглаж цэгүүдийг бүртгэ", "«Дүгнэлт»"],
    params: [
      { k: "cx", n: "Комплекс", opts: CKS.map((k) => [k, CX[k].f]), v: "cunh3" },
      { k: "ox", n: "Төв атомын исэлдэлтийн зэрэг", opts: [["1", "+1"], ["2", "+2"], ["3", "+3"]], v: "2" },
      { k: "cn", n: "Координацын тоо", opts: [["2", "2"], ["4", "4"], ["6", "6"]], v: "4" },
      { k: "geo", n: "Геометр", opts: Object.keys(GEO).map((k) => [k, GEO[k]]), v: "tet" },
      { k: "poly", n: "Олон талстыг харуулах", bool: true, v: true },
      { k: "cn3", n: "NH₃·H₂O-ийн концентраци", opts: [["0.5", "0.5 М"], ["1", "1 М"], ["2", "2 М"], ["6", "6 М"]], v: "2" },
    ],
    actions: [{ k: "chk1", n: "Хариултыг шалгах", icon: "check", pri: true }, { k: "drip", n: "NH₃ дусаах", hold: true }, { k: "rec", n: "Цэгийг бүртгэх", icon: "rec" },
      { k: "new", n: "Шинэ CuSO₄", icon: "reset" }, { k: "res", n: "Дүгнэлт", icon: "board" }],
    chart: { x: "V(NH₃), мл", y: "Зэсийн хэлбэр, %", type: "line", xr: [0, 25], yr: [0, 100], series: [{ n: "Cu²⁺(aq)", c: "#38bdf8" }, { n: "Cu(OH)₂↓", c: "#94a3b8" }, { n: "[Cu(NH₃)₁₋₃]²⁺",
      c: "#7c3aed" }, { n: "[Cu(NH₃)₄]²⁺", c: "#1e3a8a" }] },
    cols: ["Хэсэг", "Объект / V", "Таны хариулт / pH", "Зөв хариулт / хэлбэр", "Үр дүн", "Тайлбар"],
    view: { pos: [-0.5, 7.4, 16.2], target: [-0.5, 2.1, 0] },
    reset() {
      seed = newSeed(); quiz = {}; names = {}; V = 0; flowing = false; ev = eqm(0); maxP = 0; maxC = 0; nrec = 0; build(); paintBk(); setChart(false);
      X.clearRows(); X.result(null); dirty = true; lastScr = "";
    },
    onParam(k) {
      if (k === "cx") build();
      if (k === "poly") poly.visible = !!P.poly;
      if (k === "cn3") { V = 0; flowing = false; ev = eqm(0); paintBk(); setChart(false); }
    },
    onAction(k, down) {
      if (k === "drip") { flowing = down !== false && V < 25; if (flowing) X.step(3); return; }
      if (down === false) return;
      if (k === "chk1") check();
      else if (k === "rec") { nrec++; X.row(["Титрлэлт", `V = ${nf(V, 2)} мл`, `pH ${nf(ev.pH, 2)}`,
        `Cu²⁺ ${nf(ev.fr[0] * 100, 0)}% · ↓ ${nf(ev.fr[1] * 100, 0)}% · [Cu(NH₃)₄]²⁺ ${nf(ev.fr[3] * 100, 0)}%`, obsOf(ev), `n(NH₃)/n(Cu) = ${nf(+P.cn3 * V / (CU0 * VC), 2)}`]); X.step(3); }
      else if (k === "new") { V = 0; flowing = false; ev = eqm(0); paintBk(); setChart(false); X.note("Аягад шинэ CuSO₄ 20 мл, бюретка дүүрэн"); }
      else if (k === "res") summary();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); mg.rotation.y += dt * 0.35;
      if (flowing) stepV(0.3 * dt);
      drip.tick(dt, flowing, 0.22 + bk.y + 0.05); paintBk();
      flk.set(ev.fr[1] > 0.05 ? clamp(ev.fr[1] * 1.2, 0, 0.9) : 0);
      if (g10(dt)) { drawCard(); const s = `pH ${nf(ev.pH, 2)}`; if (s !== lastScr) { lastScr = s; ph.scr.set([s, "25.0 °C"]); } setL(lbV, `V(NH₃) = ${nf(V, 2)} мл`); }
    },
    read() {
      const d = CX[P.cx], q = quiz[P.cx];
      return [["Комплекс", d.f], ["Төв атом", d.m + (q ? ` (+${d.ox})` : "")], ["КТ / геометр", q ? `${cnOf(d)} / ${GEO[d.g]}` : "? — шалгаагүй"],
        ["d-электрон", q ? "d" + sup(GRP[d.m] - d.ox) : "?"], ["Шалгасан / нэрлэсэн", `${Object.keys(quiz).length} / ${Object.keys(names).length}`],
        ["V(NH₃)", nf(V, 2), "мл"], ["pH", nf(ev.pH, 2)], ["Cu(OH)₂↓", nf(ev.fr[1] * 100, 1), "%"], ["[Cu(NH₃)₄]²⁺", nf(ev.fr[3] * 100, 1), "%"]];
    },
    busy: () => flowing,
    snap: () => ({ seed, quiz, names, V: +V.toFixed(3), mp: +maxP.toFixed(4), mc: +maxC.toFixed(4), nrec }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = num(s.seed, 1, 4294967295, seed) >>> 0; flowing = false; quiz = {}; names = {};
      if (s.quiz && typeof s.quiz === "object") for (const k of Object.keys(s.quiz)) if (CX[k] && Array.isArray(s.quiz[k])) quiz[k] = [0, 1, 2].map((i) => s.quiz[k][i] ? 1 : 0);
      if (s.names && typeof s.names === "object") for (const k of Object.keys(s.names)) if (CX[k]) names[k] = s.names[k] ? 1 : 0;
      V = num(s.V, 0, 25, 0); ev = eqm(V); maxP = num(s.mp, 0, 1, 0); maxC = num(s.mc, 0, 1, 0); nrec = Math.round(num(s.nrec, 0, 999, 0)); lastPl = V;
      build(); paintBk(); dirty = true; lastScr = "";
    },
    dispose() { X.ui(""); },
  };
  return I;
};

L.sim("cis", (X, mode, sub) => (M[mode] || M.acb)(X, sub));
})();
