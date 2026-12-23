/* surgalt.mn — лабораторийн хөдөлгүүр «cms»: «Материал судлалын хими» салбар (chmat) — 6 горим; бүгд 3D тайз, хэмжилт, хүснэгт, график,
   «Дүгнэлт» (оноо /100, шалгуур бүр ✓/✗, лавлах утгатай харьцуулалт).
   cryst — ГТК, ЭТК, алмаз, NaCl, CsCl торыг моно-, поликристалл, аморф хэлбэрээр 3D-ээр; радиаль тархалтын функц g(r) (алс эрэмбэ), нэгж эсийн
           Z-г тоолох дасгал, Миллерийн (hkl) хавтгай, d ба Брэггийн 2θ, торын параметрээс нягт ↔ пикнометр; ханасан уусмалаас үр талстаар
           монокристалл ургуулах (хөргөлт/ууршилт, хэт ханалт, бичил талст); Сенармоны туршилт — лаван бүрхүүлийн хайлсан эллипсээр анизотропи.
   cer   — керамик: шатаалтын температураас агшилт, ус шингээлт, сүвэрхэг чанар, эзлэхүүн нягт (буцалгах Архимедийн арга, шатаалтын муруй),
           Виккерсийн хатуулаг ба радиаль ан цаваас K_IC (хэврэг чанар), дулааны цохилтын ΔT_c (усанд дүрж үлдэгдэл бат бэх), гантай харьцуулах.
   glass — шилний оптик: хагас дугуй блок дээр Снеллийн хууль, Френелийн ойлт, бүрэн дотоод ойлт; призмийн хамгийн бага хазайлтаар n(λ),
           Аббегийн тоо, үл мэдэгдэх шил таних; оптик шилэн утасны NA, нугалааны алдагдал; өнгөт шилний T(λ), Бэр–Ламберт; аморф торны загвар.
   alloy — Cu–Zn, Cu–Sn, Pb–Sn: жинлэж хайлуулж цутгах, Бринеллийн хатуулаг, дөрвөн утсаар хувийн эсэргүүцэл (%IACS), халааж хайлалтын
           эхлэл/төгсгөлийг ажиглах (солидус, ликвидус), эвтектик; найрлага–шинжийн муруй.
   therm — түлхүүр саваат дилатометр (саваа засвар, α, шилжилтийн температур), биметалл хавтангийн муруйлт (Тимошенко), шил–металл
           битүүмжлэлийн дулааны хүчдэл (фотоуян өнгөт зураас), хос материал сонгох.
   elec  — дамжуулагч / хагас дамжуулагч / тусгаарлагч: Кельвины 4 утас, коллинеар 4 зонд, хамгаалалттай электрод; 2 утасны холбоосын алдаа;
           ρ(T) лог шатлал; бүсийн онолын загвар (Ферми–Дирак, n_i(T), донор хольц).
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм. Санамсаргүй тоо — зөвхөн seed-тэй mulberry32 (snap-д хадгална); кадр бүрд
   геометр, материал үүсгэхгүй; давтагдах биет — InstancedMesh; канвас ≤ 10 Гц. «Сургалтын утга» гэж тэмдэглээгүй тоо — стандарт лавлах
   хүснэгтийн бөөрөнхийлсөн утга. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180, NAV = 6.02214076e23, KB = 8.617333e-5, QE = 1.602177e-19;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const num = (v, a, b, d) => clamp(fin(+v, d), a, b);
const oneOf = (v, list, d) => list.includes(v) ? v : d;
const arr = (v, n) => Array.isArray(v) ? v.slice(0, n) : [];
const sig = (x) => 1 / (1 + Math.exp(-x));
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return (v < 0 && a >= 0.5 * 10 ** -(d ?? 2) ? "−" : "") + a.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const SUPC = { "-": "⁻", 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹" };
const sup = (n) => String(n).split("").map((c) => SUPC[c] ?? c).join("");
const sci = (v, d = 2) => {
  if (v == null || Number.isNaN(v)) return "—"; if (!Number.isFinite(v)) return "∞"; if (v === 0) return "0";
  const s = v < 0 ? "−" : "", a = Math.abs(v); let e = Math.floor(Math.log10(a)), m = +(a / 10 ** e).toFixed(d); if (m >= 10) { m = +(m / 10).toFixed(d); e++; }
  return e === 0 ? s + m.toFixed(d) : s + m.toFixed(d) + "·10" + sup(e);
};
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const LOW = () => (typeof innerWidth === "number" && innerWidth < 760) || (navigator.deviceMemory || 8) < 4;
const hash = (i) => { const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  return f;
}
const newSeed = () => (Date.now() * 2654435761 >>> 0) || 1;
// хэмжилт бүрийн давтагдахуйц хэвийн шуугиан: (seed, дугаар) → N(0,1)
const gN = (seed, i) => rng(((seed >>> 0) ^ Math.imul(i + 1, 0x9E3779B1)) >>> 0).g();
// хүснэгтийн шугаман интерполяц [[x, y], …] (x өсөх)
const interp = (tab, x) => {
  if (!(x > tab[0][0])) return tab[0][1];
  for (let i = 1; i < tab.length; i++) if (x <= tab[i][0]) { const [x0, y0] = tab[i - 1], [x1, y1] = tab[i]; return y0 + (y1 - y0) * (x - x0) / (x1 - x0 || 1); }
  return tab[tab.length - 1][1];
};
// дүгнэлт: [[ok, оноо, "шалгуур"], …] → {s, html}
function score(items) {
  let s = 0; const html = items.map(([ok, p, t]) => { if (ok) s += p; return `${ok ? "✓" : "✗"} ${t} — <b>${ok ? p : 0}/${p}</b>`; }).join("<br>");
  return { s, html };
}
const hex2rgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const rgb2hex = (r, g, b) => "#" + [r, g, b].map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, "0")).join("");
const mixHex = (a, b, t) => { const A = hex2rgb(a), B = hex2rgb(b); t = clamp(t, 0, 1); return rgb2hex(...A.map((v, i) => v + (B[i] - v) * t)); };
// долгионы урт (нм) → дэлгэцийн өнгө (ойролцоо)
function wl2hex(l) {
  let r = 0, g = 0, b = 0;
  if (l < 440) { r = (440 - l) / 60; b = 1; } else if (l < 490) { g = (l - 440) / 50; b = 1; } else if (l < 510) { g = 1; b = (510 - l) / 20; }
  else if (l < 580) { r = (l - 510) / 70; g = 1; } else if (l < 645) { r = 1; g = (645 - l) / 65; } else r = 1;
  const f = l < 420 ? 0.35 + 0.65 * (l - 380) / 40 : l > 700 ? 0.35 + 0.65 * (780 - l) / 80 : 1;
  return rgb2hex(255 * (r * f) ** 0.8, 255 * (g * f) ** 0.8, 255 * (b * f) ** 0.8);
}

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }

/* ---------- 3D туслах ---------- */
const _m4 = T ? new T.Matrix4() : null, _v = T ? new T.Vector3() : null, _q = T ? new T.Quaternion() : null, _s = T ? new T.Vector3() : null;
const _a = T ? new T.Vector3() : null, _e = T ? new T.Euler() : null, UPV = T ? new T.Vector3(0, 1, 0) : null;
// хувийн (хуваалцахгүй) материал — өнгө, гэрэлтэлтийг ажиллагааны явцад өөрчилнө (core dispose хийнэ)
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.55, metalness: o.m ?? 0, flatShading: !!o.flat });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; return m;
};
const basic = (X, hex, op = 1, add) => new T.MeshBasicMaterial({ color: X.col(hex), transparent: op < 1 || !!add, opacity: op, depthWrite: false, side: T.DoubleSide, toneMapped: false,
  blending: add ? T.AdditiveBlending : T.NormalBlending });
function imesh(X, geo, mt, n, parent, col) {
  const m = new T.InstancedMesh(geo, mt, Math.max(1, n)); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; (parent || X.g).add(m);
  const c = col ? X.col(col) : null; for (let i = 0; i < Math.max(1, n); i++) { hide(m, i); if (c) m.setColorAt(i, c); } U(m); return m;
}
function put(im, i, x, y, z, sx = 1, sy = sx, sz = sx, ry = 0) { _q.setFromAxisAngle(UPV, ry); _m4.compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz)); im.setMatrixAt(i, _m4); }
function putE(im, i, x, y, z, s, rx, ry, rz) { _e.set(rx, ry, rz); _q.setFromEuler(_e); _m4.compose(_v.set(x, y, z), _q, _s.set(s, s, s)); im.setMatrixAt(i, _m4); }
function hide(im, i) { _m4.makeScale(0, 0, 0); im.setMatrixAt(i, _m4); }
const U = (im) => { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; };
// нэгж цилиндрийг (өндөр 1, төв 0) a→b хэрчим болгоно
function seg(im, i, a, b, r) {
  _a.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const l = _a.length(); if (l < 1e-6) return hide(im, i);
  _q.setFromUnitVectors(UPV, _a.multiplyScalar(1 / l)); _m4.compose(_v.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), _q, _s.set(r, l, r)); im.setMatrixAt(i, _m4);
}
// дан цацраг (Mesh, нэгж цилиндр) a→b
function beam(mesh, a, b, r = 0.012) {
  _a.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const l = _a.length(); mesh.visible = l > 1e-4; if (!mesh.visible) return;
  mesh.quaternion.setFromUnitVectors(UPV, _a.multiplyScalar(1 / l)); mesh.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); mesh.scale.set(r, l, r);
}
// хөлтэй дэлгэц (X.screen): {g, scr}
function panel(X, w, h, y0, o = {}) {
  const g = new T.Group(), scr = X.screen(w, h, { px: o.px || 768, bg: o.bg || "#0b1220" });
  const back = X.rbox(w + 0.14, h + 0.14, 0.07, 0.03, "#1f2937", { r: 0.5 }); back.position.set(0, y0 - 0.07, -0.045); g.add(back);
  scr.mesh.position.set(0, y0 + h / 2, 0); g.add(scr.mesh);
  if (y0 > 0.05) [-1, 1].forEach((s) => { const leg = X.cyl(0.04, 0.05, y0, "#475569", { m: 0.5 }); leg.position.set(s * w * 0.36, 0, -0.05); g.add(leg); });
  return { g, scr };
}
// канвас бүрхүүл (нэг удаа): {cv, ctx, tex, mat}
function canvasMat(X, w, h, o = {}) {
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h; const ctx = cv.getContext("2d"), tex = new T.CanvasTexture(cv); tex.encoding = T.sRGBEncoding;
  const mt = o.basic ? new T.MeshBasicMaterial({ map: tex, toneMapped: false, transparent: !!o.tr }) : new T.MeshStandardMaterial({ map: tex, roughness: o.r ?? 0.5, metalness: o.m ?? 0, transparent: !!o.tr });
  return { cv, ctx, tex, mat: mt };
}

const M = {};

/* ======================= cryst — кристалл материал: бүтэц, нэгж эс, Миллер, нягт; монокристалл ургуулах; анизотропи ======================= */
M.cryst = (X) => {
  const P = X.p, low = LOW(), NC = low ? 2 : 3, CO = NC === 3 ? 1 : 0, E = 1e-4, LCU = 1.5406, CAP = 560, HPS = 4;
  const MX = -4.6, MY = 2.45, MZ = -0.4, SZ = 2.6, u = SZ / NC, GX = 0, GZ = -0.2, AX = 5.0, AZ = 0.1;
  const SUB = {
    nacl: { n: "NaCl (галит)", s: "rs", a: 5.640, Z: 4, M: 58.44, rho: 2.165, c: ["#8b5cf6", "#22c55e"], r: [0.075, 0.12] },
    cscl: { n: "CsCl", s: "cs", a: 4.123, Z: 1, M: 168.36, rho: 3.988, c: ["#f59e0b", "#22c55e"], r: [0.14, 0.12] },
    cu: { n: "Cu (зэс)", s: "fcc", a: 3.615, Z: 4, M: 63.546, rho: 8.96, c: ["#c2703d"], r: [0.12] },
    fe: { n: "α-Fe (төмөр)", s: "bcc", a: 2.8665, Z: 2, M: 55.845, rho: 7.874, c: ["#64748b"], r: [0.13] },
    si: { n: "Si (цахиур)", s: "dia", a: 5.431, Z: 8, M: 28.086, rho: 2.329, c: ["#475569"], r: [0.08] },
  };
  const LAT = { rs: "NaCl төрөл (хоёр ГТК тор)", cs: "CsCl төрөл (энгийн куб + суурь)", fcc: "Гадаргуу төвтэй куб (ГТК)", bcc: "Эзлэхүүн төвтэй куб (ЭТК)", dia: "Алмазын төрөл" };
  const NN = { rs: 0.5, cs: 0.866, fcc: 0.7071, bcc: 0.866, dia: 0.433 };
  const F4 = [[0, 0, 0], [0.5, 0.5, 0], [0.5, 0, 0.5], [0, 0.5, 0.5]];
  const BASIS = { fcc: F4.map((p) => [...p, 0]), bcc: [[0, 0, 0, 0], [0.5, 0.5, 0.5, 0]], cs: [[0, 0, 0, 0], [0.5, 0.5, 0.5, 1]],
    rs: F4.map((p) => [...p, 0]).concat(F4.map(([x, y, z]) => [(x + 0.5) % 1, y, z, 1])), dia: F4.map((p) => [...p, 0]).concat(F4.map(([x, y, z]) => [x + 0.25, y + 0.25, z + 0.25, 0])) };
  const FORM = { mono: "Монокристалл", poly: "Поликристалл", amor: "Аморф" };
  // уусах чанар — г хүнсгүй давс / 100 г ус (лавлах, бөөрөнхийлсөн); ургалт, бөөмжилтийн тогтмол — сургалтын утга
  const GS = {
    alum: { n: "Калийн хөнх KAl(SO₄)₂·12H₂O", hab: "oct", rho: 1.725, k: 1.837, kg: 9, mz: 0.06, mz0: 0.14, kn: 5000, col: "#eef2ff", sol: [[0, 3.0], [10, 4.0], [20, 5.9], [30, 8.4], [40, 11.7], [50,
      17.0], [60, 24.8], [70, 40.0]] },
    nacl: { n: "Натрийн хлорид NaCl", hab: "cube", rho: 2.165, k: 1, kg: 4, mz: 0.025, mz0: 0.06, kn: 9000, col: "#f8fafc", sol: [[0, 35.7], [20, 35.9], [40, 36.4], [60, 37.1], [80, 38.0]] },
    cuso: { n: "Зэсийн купорос CuSO₄·5H₂O", hab: "tri", rho: 2.286, k: 1.564, kg: 7, mz: 0.05, mz0: 0.12, kn: 5000, col: "#3b82f6", sol: [[0, 14.3], [20, 20.7], [40, 28.5], [60, 40.0], [80, 55.0]] },
  }; const HAB = { oct: "октаэдр {111}", cube: "куб {100}", tri: "триклин призм" };
  // дулаан дамжуулалт k₁ (хавтангийн x — c тэнхлэг), k₂ — Вт/(м·К)
  const PL = {
    glass: { n: "Натри-шохойн шил (аморф)", sh: "Шил", k: [1.05, 1.05], c: "#cfe3f3", ax: 0 },
    qpar: { n: "Кварц — c тэнхлэгтэй параллель зүсэлт", sh: "Кварц ∥c", k: [10.7, 6.2], c: "#e7e5e4", ax: 1 },
    qper: { n: "Кварц — c тэнхлэгт перпендикуляр зүсэлт", sh: "Кварц ⊥c", k: [6.2, 6.2], c: "#e7e5e4", ax: 0 },
    gyp: { n: "Гипс CaSO₄·2H₂O, хагарлын хавтгай (сургалтын)", sh: "Гипс", k: [2.6, 1.3], c: "#fdf6e3", ax: 1 },
    gra: { n: "Пиролитик бал чулуу — c-д параллель (сургалтын)", sh: "Бал чулуу", k: [1700, 8], c: "#52525b", ax: 1 },
  };
  const VIEW = { str: [[MX + 0.7, 4.5, 8.4], [MX, 2.3, MZ]], grow: [[GX + 0.25, 2.25, 2.85], [GX, 1.15, GZ]], aniso: [[AX - 0.2, 2.2, 2.25], [AX + 0.25, 0.85, AZ]] };

  let seed = newSeed(), atoms = [], rdf = [], nm = 0, zDone = [], dens = [], seenF = [], seenP = [], onPl = 0, rhoC = NaN;
  const g = { W: 150, md: 0, mc: 0, mn: 0, Nn: 0, fr: 0, T: 25, T0: 50, th: 0, nx: 0, run: false, done: false };
  let gser = [], grows = []; const an = { th: 0, hold: false, meas: [], lift: 0.3 };

  /* ---- 3D: талстын загвар, пикнометр ---- */
  X.add(X.cyl(1.25, 1.4, 0.22, "#334155", { r: 0.5, m: 0.2 }), MX, 0, MZ);
  X.add(X.cyl(0.07, 0.07, MY - SZ * 0.62, "#94a3b8", { m: 0.7, r: 0.3 }), MX, 0.22, MZ);
  const latG = new T.Group(); latG.position.set(MX, MY, MZ); X.g.add(latG);
  const aim = imesh(X, new T.SphereGeometry(1, low ? 10 : 16, low ? 8 : 12), own(X, "#ffffff", { r: 0.32, m: 0.08 }), CAP, latG, "#ffffff");
  X.tag(aim, "Талстын 3D загвар — атом, ион (чирж эргүүлж ажигла)");
  const eim = imesh(X, new T.CylinderGeometry(1, 1, 1, 6), own(X, "#0f172a", { r: 0.6 }), 12, latG);
  const plA = new Float32Array(54), plG = new T.BufferGeometry(); plG.setAttribute("position", new T.BufferAttribute(plA, 3)); plG.setDrawRange(0, 0);
  const plane = new T.Mesh(plG, basic(X, "#facc15", 0.42)); plane.frustumCulled = false; plane.renderOrder = 5; latG.add(plane); X.tag(plane, "Миллерийн хавтгай (hkl)");
  const bal = X.device({ w: 1.5, h: 0.42, d: 1.3, color: "#e5e7eb", screen: { w: 0.9, h: 0.24, y: 0.28, px: 256 } }); X.add(bal.g, -7.1, 0, 1.3); X.tag(bal.g, "Аналитик жин (0.1 мг) — пикнометрийн арга");
  const pyc = X.vessel("flask", { r: 0.22, h: 0.62, color: "#e0f2fe", op: 0.35, level: 0.8 }); X.add(pyc.g, -7.1, 0.42, 1.3); X.tag(pyc.g, "Пикнометр 25 мл — дээж + толуол");
  X.label("Талстын загвар", [MX, MY + SZ * 0.78, MZ]);

  /* ---- 3D: монокристалл ургуулах ---- */
  const hp = X.hotplate({ color: "#f1f5f9" }); X.add(hp.g, GX, 0, GZ); X.tag(hp.g, "Программтай халаагч (хөргөлтийн хурд)");
  const by = hp.topY, bk = X.vessel("beaker", { r: 0.5, h: 1.05, color: "#eef2ff", op: 0.3, level: 0.72 }); X.add(bk.g, GX, by, GZ); X.tag(bk.g, "Ханасан уусмалтай аяга (150 г ус)");
  const rodx = X.add(X.cyl(0.022, 0.022, 1.3, "#e2e8f0", { r: 0.2 }), GX + 0.65, by + 1.12, GZ); rodx.rotation.z = Math.PI / 2;
  X.add(X.cyl(0.004, 0.004, 0.7, "#f5f5f4"), GX, by + 0.42, GZ);
  const therm = X.add(X.cyl(0.018, 0.018, 1.25, "#f8fafc", { r: 0.15 }), GX + 0.32, by + 0.1, GZ + 0.12); therm.rotation.z = -0.12;
  const oct = new T.OctahedronGeometry(1, 0), cub = new T.BoxGeometry(1, 1, 1), tri = new T.BoxGeometry(1, 0.8, 0.6);
  tri.applyMatrix4(new T.Matrix4().set(1, 0.25, 0, 0, 0, 1, 0.18, 0, 0, 0, 1, 0, 0, 0, 0, 1));
  const cmat = own(X, "#eef2ff", { r: 0.08, m: 0.05, op: 0.9, flat: true }), xtal = new T.Mesh(oct, cmat); xtal.position.set(GX, by + 0.42, GZ); X.g.add(xtal);
  X.tag(xtal, "Үр талстаас ургаж буй монокристалл");
  const nim = imesh(X, oct, cmat, 60, null); X.tag(nim, "Аяндаа үүссэн бичил талстууд (поликристалл бүрхүүл)");
  const tdev = X.device({ w: 1.6, h: 1.1, d: 0.9, color: "#e2e8f0", label: "Термостат", screen: { w: 1.3, h: 0.6, y: 0.7, px: 384 } });
  X.add(tdev.g, GX + 2.25, 0, GZ - 0.7, -0.35); X.tag(tdev.g, "Термостатын дэлгэц: T, c, s, σ");
  const lblX = X.label("Үр талст", [GX, by + 1.35, GZ]);

  /* ---- 3D: Сенармоны туршилт ---- */
  X.add(X.rbox(1.7, 0.12, 1.4, 0.04, "#475569", { r: 0.5 }), AX, 0, AZ);
  X.add(X.cyl(0.05, 0.07, 0.78, "#94a3b8", { m: 0.6, r: 0.3 }), AX, 0.12, AZ);
  const pg = new T.Group(); pg.position.set(AX, 0.9, AZ); X.g.add(pg);
  const pmat = own(X, "#e7e5e4", { r: 0.25, m: 0.05 }), plate = new T.Mesh(new T.BoxGeometry(0.5, 0.03, 0.5), pmat); plate.position.y = 0.015; pg.add(plate);
  const wax = canvasMat(X, 256, 256, { r: 0.6 }), waxM = new T.Mesh(new T.PlaneGeometry(0.5, 0.5), wax.mat); waxM.rotation.x = -Math.PI / 2; waxM.position.y = 0.032; pg.add(waxM);
  X.tag(waxM, "Лаван бүрхүүлтэй хавтан (50 × 50 мм)");
  X.add(X.cyl(0.03, 0.03, 1.8, "#94a3b8", { m: 0.7 }), AX - 0.72, 0.12, AZ); const ng = new T.Group(); X.g.add(ng);
  const arm = X.cyl(0.02, 0.02, 0.72, "#94a3b8", { m: 0.7 }); arm.rotation.z = -Math.PI / 2; arm.position.set(-0.72, 0.5, 0); ng.add(arm);
  const hdl = X.cyl(0.045, 0.045, 0.42, "#1f2937", { r: 0.5 }); hdl.position.y = 0.3; ng.add(hdl);
  ng.add(X.cyl(0.012, 0.012, 0.3, "#9ca3af", { m: 0.8 }));
  const tipM = own(X, "#71717a", { m: 0.7, r: 0.3, e: "#ff4d1a", ei: 0 }), tip = new T.Mesh(new T.ConeGeometry(0.014, 0.08, 12), tipM); tip.rotation.x = Math.PI; tip.position.y = -0.04; ng.add(tip);
  X.tag(ng, "Халуун зүү (цахилгаан халаагууртай)");
  const msc = panel(X, 1.1, 0.78, 0.18, { px: 512 }); X.add(msc.g, AX + 1.35, 0, AZ - 0.55, -0.45); X.tag(msc.scr.mesh, "Хэмжих микроскопын дэлгэц (0.01 мм)");
  X.label("Сенармоны туршилт", [AX, 1.45, AZ - 0.2]);

  /* ---- бүтэц: тор үүсгэх ---- */
  function latt(s, n) {
    const out = [];
    for (let i = -1; i <= n; i++) for (let j = -1; j <= n; j++) for (let k = -1; k <= n; k++) for (const [x, y, z, t] of BASIS[s]) {
      const a = i + x, b = j + y, c = k + z; if (a > -E && a < n + E && b > -E && b < n + E && c > -E && c < n + E) out.push([a, b, c, t, 0]);
    }
    return out;
  }
  function polyL(s, n, R) {
    const G = low ? 3 : 4, cen = [], rot = [], out = [], h = n / 2, ax = new T.Vector3();
    for (let gi = 0; gi < G; gi++) { cen.push([R() * n, R() * n, R() * n]); ax.set(R() - 0.5, R() - 0.5, R() - 0.5).normalize(); rot.push(new T.Matrix4().makeRotationAxis(ax, gi ? 0.35 + R() * 0.9 : 0)); }
    const near = (p) => { let b = 0, bd = 1e9; cen.forEach((c, i) => { const d = (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2; if (d < bd) { bd = d; b = i; } }); return b; };
    const lo = Math.floor(-0.5 * n) - 1, hi = Math.ceil(1.5 * n);
    for (let gi = 0; gi < G; gi++) for (let i = lo; i <= hi; i++) for (let j = lo; j <= hi; j++) for (let k = lo; k <= hi; k++) for (const [x, y, z, t] of BASIS[s]) {
      _v.set(i + x - h, j + y - h, k + z - h).applyMatrix4(rot[gi]); const p = [_v.x + h, _v.y + h, _v.z + h];
      if (p[0] < -E || p[0] > n + E || p[1] < -E || p[1] > n + E || p[2] < -E || p[2] > n + E || near(p) !== gi) continue;
      out.push([p[0], p[1], p[2], t, gi]);
    }
    const dm = (NN[s] * 0.55) ** 2, keep = [];
    for (const p of out) { if (keep.length >= CAP) break; if (!keep.some((q) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2 < dm)) keep.push(p); }
    return keep;
  }
  function amorL(s, n, R) {
    const N0 = Math.round(latt(s, n).filter((p) => p[0] < n - E && p[1] < n - E && p[2] < n - E).length * 0.97), d2 = (NN[s] * 0.78) ** 2, out = [], two = s === "rs" || s === "cs";
    for (let tr = 0; tr < N0 * 40 && out.length < N0; tr++) {
      const p = [R() * n, R() * n, R() * n]; let ok = true;
      for (const q of out) { let dx = Math.abs(p[0] - q[0]), dy = Math.abs(p[1] - q[1]), dz = Math.abs(p[2] - q[2]); dx = Math.min(dx, n - dx); dy = Math.min(dy, n - dy); dz = Math.min(dz, n - dz);
        if (dx * dx + dy * dy + dz * dz < d2) { ok = false; break; } }
      if (ok) out.push([p[0], p[1], p[2], two ? out.length % 2 : 0, 0]);
    }
    return out;
  }
  // радиаль тархалтын функц g(r) — үечилсэн хилийн нөхцөлөөр
  function calcRdf(S) {
    const n = NC, a = S.a, Q = atoms.filter((p) => p[0] < n - E && p[1] < n - E && p[2] < n - E), N = Q.length, rmax = Math.min(n / 2, 1.45) * a, nb = 58, dr = rmax / nb, h = new Float64Array(nb);
    for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) {
      let dx = Math.abs(Q[i][0] - Q[j][0]), dy = Math.abs(Q[i][1] - Q[j][1]), dz = Math.abs(Q[i][2] - Q[j][2]); dx = Math.min(dx, n - dx); dy = Math.min(dy, n - dy); dz = Math.min(dz, n - dz);
      const r = Math.sqrt(dx * dx + dy * dy + dz * dz) * a; if (r < rmax) h[Math.floor(r / dr)] += 2;
    }
    const rho = N / (n * a) ** 3, out = [];
    for (let b = 2; b < nb - 1; b++) { const r = (b + 0.5) * dr, hv = 0.25 * h[b - 1] + 0.5 * h[b] + 0.25 * h[b + 1]; out.push([+r.toFixed(3), +(hv / (4 * Math.PI * r * r * dr * rho * Math.max(1, N))).toFixed(3)]); }
    return out;
  }
  function build() {
    const S = SUB[P.sub], R = rng((seed ^ 0x5bd1e995) >>> 0);
    atoms = P.form === "poly" ? polyL(S.s, NC, R) : P.form === "amor" ? amorL(S.s, NC, R) : latt(S.s, NC);
    rdf = calcRdf(S); paint(); if (P.tk === "str") X.plotSet(0, rdf);
  }
  const refl = (s, h, k, l) => {
    const ev = [h, k, l].map((v) => Math.abs(v) % 2), mixed = ev[0] !== ev[1] || ev[1] !== ev[2];
    if (s === "fcc" || s === "rs") return !mixed; if (s === "bcc") return (h + k + l) % 2 === 0; if (s === "dia") return !mixed && (ev[0] === 1 || (h + k + l) % 4 === 0); return true;
  };
  const CE = [[0, 0, 0, 1, 0, 0], [0, 1, 0, 1, 1, 0], [0, 0, 1, 1, 0, 1], [0, 1, 1, 1, 1, 1], [0, 0, 0, 0, 1, 0], [1, 0, 0, 1, 1, 0], [0, 0, 1, 0, 1, 1], [1, 0, 1, 1, 1, 1], [0, 0, 0, 0, 0, 1], [1,
    0, 0, 1, 0, 1], [0, 1, 0, 0, 1, 1], [1, 1, 0, 1, 1, 1]];
  function planePts(h, k, l) {
    const pts = [], f = (x, y, z) => h * x + k * y + l * z - 1;
    for (const [x0, y0, z0, x1, y1, z1] of CE) { const a = f(x0, y0, z0), b = f(x1, y1, z1); if (a === b) { if (a === 0) pts.push([x0, y0, z0], [x1, y1, z1]); continue; } if (a * b > 0) continue;
      const t = a / (a - b); pts.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t]); }
    const q = []; for (const p of pts) if (!q.some((r) => Math.abs(p[0] - r[0]) + Math.abs(p[1] - r[1]) + Math.abs(p[2] - r[2]) < 1e-6)) q.push(p);
    if (q.length < 3) return [];
    const c = [0, 1, 2].map((i) => q.reduce((s, p) => s + p[i], 0) / q.length), nr = new T.Vector3(h, k, l).normalize(), e1 = new T.Vector3(q[0][0] - c[0], q[0][1] - c[1],
      q[0][2] - c[2]).normalize(), e2 = new T.Vector3().crossVectors(nr, e1);
    return q.map((p) => { _v.set(p[0] - c[0], p[1] - c[1], p[2] - c[2]); return [Math.atan2(_v.dot(e2), _v.dot(e1)), p]; }).sort((A, B) => A[0] - B[0]).map((v) => v[1]).concat([c]);
  }
  const W3 = (x, y, z) => [(x - NC / 2) * u, (y - NC / 2) * u, (z - NC / 2) * u];
  const cTmp = new T.Color(), cDim = X.col("#e2e8f0"), cHi = X.col("#facc15"), GRC = ["#2563eb", "#dc2626", "#16a34a", "#d97706"].map((h) => X.col(h));
  function paint() {
    const S = SUB[P.sub], mono = P.form === "mono", h = +P.h, k = +P.k, l = +P.l, hasP = mono && (h || k || l); onPl = 0;
    for (let i = 0; i < CAP; i++) {
      const A = atoms[i]; if (!A) { hide(aim, i); continue; }
      const [x, y, z, t, gr] = A, fx = x - CO, fy = y - CO, fz = z - CO, inC = mono && fx > -E && fx < 1 + E && fy > -E && fy < 1 + E && fz > -E && fz < 1 + E;
      if (P.only && mono && !inC) { hide(aim, i); continue; }
      const p = W3(x, y, z), rr0 = (S.r[t] ?? S.r[0]) * u * (mono && !inC ? 0.62 : 1); put(aim, i, p[0], p[1], p[2], rr0);
      cTmp.copy(X.col(S.c[t] || S.c[0])); if (P.form === "poly") cTmp.lerp(GRC[gr % 4], 0.45); if (mono && !inC) cTmp.lerp(cDim, 0.55);
      if (hasP && inC && Math.abs(h * fx + k * fy + l * fz - 1) < 0.03) { cTmp.copy(cHi); onPl++; }
      aim.setColorAt(i, cTmp);
    }
    U(aim);
    for (let i = 0; i < 12; i++) { if (!mono) { hide(eim, i); continue; } const e = CE[i]; seg(eim, i, W3(CO + e[0], CO + e[1], CO + e[2]), W3(CO + e[3], CO + e[4], CO + e[5]), 0.012); }
    U(eim); const pp = hasP ? planePts(h, k, l) : [], m = Math.max(0, pp.length - 1);
    if (m >= 3) { const c = W3(CO + pp[m][0], CO + pp[m][1], CO + pp[m][2]);
      for (let i = 0; i < m; i++) { const a = W3(CO + pp[i][0], CO + pp[i][1], CO + pp[i][2]), b = W3(CO + pp[(i + 1) % m][0], CO + pp[(i + 1) % m][1], CO + pp[(i + 1) % m][2]); plA.set([...c, ...a, ...b], i * 9); } }
    plG.setDrawRange(0, m >= 3 ? m * 3 : 0); plG.attributes.position.needsUpdate = true;
  }
  function zParts(s) { const c = [0, 0, 0, 0]; for (const [x, y, z, t] of latt(s, 1)) if (t === 0) c[[x, y, z].filter((v) => v < E || v > 1 - E).length]++; return c; }
  const zTxt = (s) => { const c = zParts(s), L2 = []; if (c[3]) L2.push(`${c[3]}×⅛`); if (c[2]) L2.push(`${c[2]}×¼`); if (c[1]) L2.push(`${c[1]}×½`); if (c[0]) L2.push(`${c[0]}×1`);
    return L2.join(" + ") + " = " + (c[3] / 8 + c[2] / 4 + c[1] / 2 + c[0]); };
  const dhkl = () => { const s2 = (+P.h) ** 2 + (+P.k) ** 2 + (+P.l) ** 2; return s2 ? SUB[P.sub].a / Math.sqrt(s2) : NaN; };
  const tth = (d) => { const x = LCU / (2 * d); return x > 0 && x <= 1 ? 2 * Math.asin(x) / D2R : NaN; };

  /* ---- монокристалл ургуулах ---- */
  const solAt = (T0) => interp(GS[P.gs].sol, T0);
  function prep() {
    g.T0 = P.mth === "cool" ? +P.T0 : 25; g.T = g.T0; g.W = 150; g.md = solAt(g.T) * g.W / 100; g.mc = P.sd ? 0.5 : 0; g.mn = 0; g.Nn = 0; g.fr = 0; g.th = 0; g.nx = 0;
    g.run = false; g.done = false; gser = []; dirtyT = true; gVis(); if (P.tk === "grow") setChart();
  }
  function gState() { const s = solAt(g.T), c = g.md / Math.max(1, g.W) * 100; return { s, c, sg: c / s - 1 }; }
  function gStep(dh) {
    const S = GS[P.gs];
    if (P.mth === "cool") g.T = Math.max(20, g.T0 - P.cr * g.th); else g.W = Math.max(40, g.W - P.ev * dh);
    const { s, sg } = gState(), mz = P.sd ? S.mz : S.mz0;
    if (sg > mz && g.Nn < 60) { g.fr += S.kn * (sg - mz) ** 2 * g.W / 100 * dh; while (g.fr >= 1 && g.Nn < 60) { g.fr -= 1; g.Nn++; g.mn += 0.003; g.md -= 0.003 / S.k; } }
    if (sg > 0) {
      const Ac = g.mc > 0 ? 6 * (g.mc / S.rho) ** (2 / 3) : 0, An = g.Nn ? g.Nn * 6 * (g.mn / g.Nn / S.rho) ** (2 / 3) : 0, A = Ac + An;
      if (A > 0) { const dm = Math.min(S.kg * sg * A * dh, Math.max(0, g.md - s * g.W / 100) * 0.8), fc = Ac / A; g.md -= dm; g.mc += dm * S.k * fc; g.mn += dm * S.k * (1 - fc); g.W -= dm * (S.k - 1); }
    }
    g.th += dh;
    if (g.th >= g.nx) { g.nx = g.th + 0.5; const st = gState(); gser.push([+g.th.toFixed(2), +st.c.toFixed(3), +st.s.toFixed(3)]);
      if (gser.length > 160) gser = gser.filter((_, i) => i % 2 === 0 || i === gser.length - 1);
      if (P.tk === "grow") { X.plot(0, gser[gser.length - 1][0], gser[gser.length - 1][1]); X.plot(1, gser[gser.length - 1][0], gser[gser.length - 1][2]); } }
    const fin2 = P.mth === "cool" ? g.T <= 20 && g.th > (g.T0 - 20) / P.cr + 4 : g.W <= 60 || g.th >= 160;
    if (fin2 || g.th >= 200) finishGrow();
  }
  const edgeOf = (m) => { const S = GS[P.gs], V = m / S.rho; return S.hab === "oct" ? Math.cbrt(3 * V / Math.SQRT2) : S.hab === "cube" ? Math.cbrt(V) : Math.cbrt(V / 0.48); };
  const qual = () => g.mc > 0 ? g.mc / (g.mc + g.mn) : 0;
  const condTxt = () => P.mth === "cool" ? `хөргөлт ${nf(g.T0, 0)}→20 °C, ${nf(+P.cr, 1)} °C/ц` : `ууршилт 25 °C, ${nf(+P.ev, 1)} г/ц`;
  function finishGrow() {
    g.run = false; g.done = true; dirtyT = true; const Q = qual(), ed = edgeOf(g.mc); X.act("run", { n: "Дахин ургуулах", on: false });
    grows.push({ gs: P.gs, m: P.mth, sd: !!P.sd, q: +Q.toFixed(3), e: +ed.toFixed(3), n: g.Nn }); if (grows.length > 12) grows.shift();
    X.row(["Ургуулалт", GS[P.gs].n, condTxt() + (P.sd ? ", үр талсттай" : ", үр талстгүй"), `m = ${nf(g.mc, 2)} г, ирмэг ${nf(ed, 2)} см`, `Q = ${nf(Q * 100,
      0)} %, бичил талст ${g.Nn}${g.Nn >= 60 ? "+ (бүрхүүл)" : ""}`]);
    X.step(3); X.note(Q >= 0.85 && ed >= 1 ? `Монокристалл амжилттай: ${nf(ed, 2)} см, цэвэр байдал ${nf(Q * 100, 0)} %` : `Ургуулалт дууслаа: Q = ${nf(Q * 100,
      0)} % — ${g.Nn ? "хэт ханалт метастабил мужаас хэтэрч бичил талст үүсэв" : "талст жижиг"}`, !(Q >= 0.85 && ed >= 1));
  }
  const _c2 = new T.Color();
  function gVis() {
    const S = GS[P.gs], geo = S.hab === "oct" ? oct : S.hab === "cube" ? cub : tri;
    if (xtal.geometry !== geo) { xtal.geometry = geo; nim.geometry = geo; }
    const sc = (m) => { const V = m / S.rho; return (S.hab === "oct" ? Math.cbrt(0.75 * V) : S.hab === "cube" ? Math.cbrt(V) : Math.cbrt(V / 0.48)) / 10; };
    xtal.visible = g.mc > 0; if (g.mc > 0) xtal.scale.setScalar(Math.max(0.004, sc(g.mc)));
    const mi = g.Nn ? g.mn / g.Nn : 0, sd = seed % 997;
    for (let i = 0; i < 60; i++) { if (i >= g.Nn) { hide(nim, i); continue; } const a = hash(sd + i * 3.1) * TAU, r = Math.sqrt(hash(sd + i * 7.7)) * 0.4, f = 0.6 + 0.8 * hash(sd + i * 1.3);
      putE(nim, i, GX + Math.cos(a) * r, by + 0.06, GZ + Math.sin(a) * r, Math.max(0.003, sc(mi * f)), hash(i * 2.1) * 3, hash(i * 5.3) * 3, 0); }
    U(nim); const st = gState(); bk.setLevel(clamp(0.72 * (g.W + g.md) / 168, 0.08, 0.95));
    bk.setColor(P.gs === "cuso" ? mixHex("#e0f2fe", "#1d4ed8", st.c / 42) : "#eef2ff", P.gs === "cuso" ? 0.55 : 0.3);
    _c2.copy(X.col(S.col)); cmat.color.copy(_c2); hp.set(clamp((g.T - 20) / 60, 0, 1)); lblX.show(g.mc > 0);
  }
  function drawTherm() {
    const st = gState(), S = GS[P.gs]; tdev.scr.set((c, W, H) => {
      txt(c, `${nf(g.T, 1)} °C`, 16, H * 0.17, { f: F(34, 800), c: "#7dffb2" }); txt(c, `t = ${nf(g.th, 1)} ц`, W - 16, H * 0.17, { f: F(22, 700), c: "#a7f3d0", a: "right" });
      txt(c, `c = ${nf(st.c, 1)}   s = ${nf(st.s, 1)} г/100 г`, 16, H * 0.45, { f: F(20, 700), c: "#e2e8f0" });
      txt(c, `σ = ${nf(st.sg * 100, 1)} %`, 16, H * 0.7, { f: F(24, 800), c: st.sg > (P.sd ? S.mz : S.mz0) ? "#f87171" : st.sg > 0 ? "#fbbf24" : "#93c5fd" });
      txt(c, g.run ? "АЖИЛЛАЖ БАЙНА" : g.done ? "ДУУССАН" : "БЭЛЭН", W - 16, H * 0.7, { f: F(18, 800), c: g.run ? "#4ade80" : "#94a3b8", a: "right" });
      txt(c, `Талст ${nf(g.mc, 2)} г · бичил ${g.Nn}`, 16, H * 0.9, { f: F(18, 700), c: "#cbd5e1" });
    });
  }

  /* ---- Сенармон: лаван бүрхүүлийн хайлсан эллипс ---- */
  const RM = 7, TAUW = 2.5;
  const axes = () => { const p = PL[P.pl], gm = Math.sqrt(p.k[0] * p.k[1]), f = RM * (1 - Math.exp(-an.th / TAUW)); return [Math.min(24, f * Math.sqrt(p.k[0] / gm)), Math.min(24, f * Math.sqrt(p.k[1] / gm))]; };
  let dirtyW = true, dirtyT = true;
  function drawWax() {
    const c = wax.ctx, p = PL[P.pl], [ra, rb] = axes(), k = 256 / 50; dirtyW = false;
    c.fillStyle = p.c; c.fillRect(0, 0, 256, 256); c.fillStyle = "rgba(250,248,240,0.86)"; c.fillRect(0, 0, 256, 256);
    c.fillStyle = "rgba(255,255,255,0.35)"; for (let i = 0; i < 40; i++) { c.fillRect(hash(i * 3.3) * 256, hash(i * 5.1) * 256, 2, 2); }
    if (ra > 0.05) { c.save(); c.beginPath(); c.ellipse(128, 128, ra * k, rb * k, 0, 0, TAU); c.fillStyle = mixHex(p.c, "#fffdf5", 0.35); c.fill(); c.lineWidth = 2.2; c.strokeStyle = "#ffffff";
      c.stroke(); c.restore(); }
    if (p.ax) { c.strokeStyle = "#dc2626"; c.lineWidth = 3; c.beginPath(); c.moveTo(14, 236); c.lineTo(80, 236); c.stroke(); c.beginPath(); c.moveTo(80, 236); c.lineTo(70, 230); c.lineTo(70, 242);
      c.closePath(); c.fillStyle = "#dc2626"; c.fill(); txt(c, "c", 88, 234, { f: F(20, 800), c: "#dc2626" }); }
    wax.tex.needsUpdate = true; const [ma, mb] = axes();
    msc.scr.set((cc, W, H) => {
      const s = (H * 0.8) / 30, cx = W * 0.4, cy = H * 0.52; cc.fillStyle = "#111827"; cc.fillRect(0, 0, W, H);
      cc.strokeStyle = "rgba(148,163,184,.25)"; cc.lineWidth = 1; for (let mm = -15; mm <= 15; mm += 1) { cc.beginPath(); cc.moveTo(cx + mm * s, cy - 15 * s); cc.lineTo(cx + mm * s, cy + 15 * s);
        cc.stroke(); cc.beginPath(); cc.moveTo(cx - 15 * s, cy + mm * s); cc.lineTo(cx + 15 * s, cy + mm * s); cc.stroke(); }
      if (ma > 0.05) { cc.save(); cc.translate(cx, cy); cc.rotate(-(+P.rot) * D2R); cc.beginPath(); cc.ellipse(0, 0, Math.min(15, ma) * s, Math.min(15, mb) * s, 0, 0, TAU);
        cc.strokeStyle = "#fbbf24"; cc.lineWidth = 3; cc.stroke(); cc.restore(); }
      txt(cc, "1 нүд = 1 мм", W * 0.79, H * 0.1, { f: F(18, 700), c: "#94a3b8", a: "center" });
      txt(cc, `2a ≈ ${nf(2 * ma, 1)}`, W * 0.79, H * 0.4, { f: F(22, 800), c: "#fde68a", a: "center" }); txt(cc, `2b ≈ ${nf(2 * mb, 1)}`, W * 0.79, H * 0.55, { f: F(22, 800), c: "#fde68a", a: "center" });
      txt(cc, `t = ${nf(an.th, 1)} с`, W * 0.79, H * 0.75, { f: F(18, 700), c: "#a7f3d0", a: "center" });
    });
  }

  /* ---- хэсэг, график, дүгнэлт ---- */
  function setChart() {
    X.bars(null);
    if (P.tk === "grow") { X.chartCfg({ x: "Хугацаа, ц", y: "г / 100 г H₂O", type: "line", series: [{ n: "Концентраци c", c: "#2563eb" }, { n: "Уусах чанар s(T)", c: "#dc2626" }], xr: null, yr: null,
      lines: [], logy: false });
      X.plotSet(0, gser.map((q) => [q[0], q[1]])); X.plotSet(1, gser.map((q) => [q[0], q[2]])); return; }
    if (P.tk === "aniso") { X.chartCfg({ x: "Хавтан", y: "a/b — эллипсийн тэнхлэгийн харьцаа", type: "line", series: [{ n: "" }], xr: null, yr: null, lines: [{ y: 1, n: "изотроп", c: "#64748b" }], logy: false });
      X.bars(an.meas.map((m) => [PL[m.pl].sh, +Math.sqrt(m.r2).toFixed(3), m.pl === "gra" ? "#52525b" : PL[m.pl].ax ? "#2563eb" : "#16a34a"])); return; }
    X.chartCfg({ x: "r, Å", y: "g(r)", type: "line", series: [{ n: "g(r) — " + FORM[P.form], c: "#2563eb" }], xr: null, yr: [0, null], lines: [{ y: 1, n: "g = 1", c: "#94a3b8" }], logy: false });
    X.plotSet(0, rdf);
  }
  function setTask(view) { if (view) X.view(...VIEW[P.tk]); setChart(); }
  function ensure(tk) { if (P.tk !== tk) { X.setParam("tk", tk); setTask(true); } }
  function summary() {
    const okD = dens.find((d) => d.f === "mono" && Math.abs(d.rm / d.rc - 1) <= 0.02), best = grows.reduce((b, r) => (!b || r.q * r.e > b.q * b.e ? r : b), null);
    const good = grows.find((r) => r.q >= 0.85 && r.e >= 1), poor = grows.find((r) => r.q < 0.6 || !r.sd);
    const ani = an.meas.find((m) => PL[m.pl].ax && Math.abs(m.r2 / m.ref - 1) <= 0.12), iso = an.meas.find((m) => !PL[m.pl].ax && Math.abs(m.r2 - 1) <= 0.08);
    const sc = score([
      [zDone.length > 0, 15, `Нэгж эсийн Z-г зөв тоолсон (${zDone.length ? zDone.map((k) => SUB[k].n).join(", ") : "—"})`],
      [!!okD, 15, `Торын параметрээс тооцсон нягт пикнометртэй ≤ 2 % зөрсөн${okD ? `: ${nf(okD.rc, 3)} ↔ ${nf(okD.rm, 3)} г/см³ (${SUB[okD.s].n}, лавлах ${nf(SUB[okD.s].rho, 3)})` : ""}`],
      [["mono", "poly", "amor"].every((f) => seenF.includes(f)), 10, "Моно-, поликристалл, аморф хэлбэрийн g(r)-ийг харьцуулсан (алс эрэмбэ)"],
      [seenP.length >= 3, 10, `≥ 3 Миллерийн хавтгай судалсан (${seenP.slice(0, 6).map((s) => "(" + s + ")").join(" ") || "—"})`],
      [!!good, 20, `Монокристалл: Q ≥ 85 %, ирмэг ≥ 1 см${best ? ` — шилдэг: ${nf(best.e, 2)} см, Q = ${nf(best.q * 100, 0)} %` : ""}`],
      [!!(good && poor), 10, "Хурдан хөргөлт эсвэл үр талстгүй ургуулалттай харьцуулсан (бичил талст, поликристалл бүрхүүл)"],
      [!!ani, 12, `Анизотроп хавтангийн (a/b)² ≈ k₁/k₂ лавлахаас ≤ 12 %${ani ? `: ${nf(ani.r2, 2)} ↔ ${nf(ani.ref, 2)} (${PL[ani.pl].sh})` : ""}`],
      [!!iso, 8, "Изотроп жишиг (шил эсвэл ⊥c кварц) дээр тойрог (a/b ≈ 1) гарсныг баталсан"],
    ]); X.step(5);
    X.result(`<b>Кристалл материал — ${sc.s}/100</b><br>${sc.html}<br><small>Лавлах: NaCl 2.165, CsCl 3.99, Cu 8.96, α-Fe 7.87, Si 2.33 г/см³; кварцын k∥/k⊥ ≈ 1.7 (Сенармоны эллипс a/b ≈ 1.31).</small>`);
  }

  const gt = gate(8);
  const I = {
    title: "Кристалл ба аморф бүтэц, нэгж эс, Миллерийн хавтгай, нягт; монокристалл ургуулах; анизотропи",
    goal: "Ионы, металлын, ковалент талстын <b>нэгж эсийг 3D-ээр</b> тоолж Z-г олох, <b>торын параметрээс нягтыг</b> тооцож пикнометрийн хэмжилттэй харьцуулах; <b>моно-, поликристалл ба аморф</b> " +
      "бүтцийн алс эрэмбийг g(r)-ээр ялгах; <b>Миллерийн (hkl) хавтгай</b>, d<sub>hkl</sub>, рентгенд ойлт өгөх нөхцөлийг үзэх; ханасан уусмалаас үр талстаар <b>монокристалл ургуулж</b> хэт ханалтын " +
      "нөлөөг судлах; Сенармоны туршилтаар <b>анизотроп</b> дулаан дамжуулалтыг хэмжих.",
    kit: ["Талстын 3D загвар (NaCl, CsCl, Cu, α-Fe, Si)", "Пикнометр 25 мл, толуол, аналитик жин 0.1 мг", "Аяга 250 мл, программтай халаагч, термометр 0.1 °C",
      "Калийн хөнх, NaCl, CuSO₄·5H₂O, нэрмэл ус, хөвөн утас, шилэн саваа", "Шил, кварцын хоёр зүсэлт, гипс, пиролитик бал чулууны хавтан (50 × 50 мм)", "Парафин лав, халуун зүү, хэмжих микроскоп (0.01 мм)"],
    theory: "<p><b>Кристалл</b> — атом, ион алс зайд үечлэн давтагдана (нэгж эс, тор); <b>аморф</b> бодист зөвхөн ойрын эрэмбэ бий — g(r)-ийн эхний оргил л тод, цаашид g → 1. <b>Поликристалл</b> — өөр " +
      "өөр чиглэлтэй ширхгүүд, хил нь согог.</p>" +
      "<p>Нэгж эс дэх атом: орой ⅛, ирмэг ¼, тал ½, дотор 1. <b>ρ = Z·M/(N<sub>A</sub>·a³)</b>; a — Å бол a³·10⁻²⁴ см³. Миллерийн индекс: тэнхлэгийг 1/h, 1/k, 1/l-д огтолно; куб торд " +
        "<b>d<sub>hkl</sub> = a/√(h²+k²+l²)</b>, Брэгг: 2d·sinθ = λ (Cu Kα 1.5406 Å). Бүтцийн хүчин зүйлээр ГТК-д h, k, l холимог тэгш/сондгой бол, ЭТК-д h+k+l сондгой бол ойлт унтарна.</p>" +
      "<p><b>Ургуулалт:</b> хэт ханалт σ = c/s − 1; σ метастабил мужаас (σ<sub>мз</sub>) бага бол зөвхөн байгаа талст ургана, их бол шинэ бичил талст аяндаа үүснэ. Хөргөлтийн хурд ≈ уусах чанарын " +
        "налуу ds/dT × хурд — үр талстын шингээх чадвараас хэтэрвэл поликристалл бүрхүүл үүснэ. NaCl-ийн уусах чанар T-ээс бараг хамаардаггүй тул ууршуулж ургуулна. Ургалт, бөөмжилтийн тогтмол — сургалтын утга.</p>" +
      "<p><b>Анизотропи:</b> талстын шинж чиглэлээс хамаарна. Сенармоны туршилтад цэгэн дулааны эх үүсвэрээс изотерм эллипс болно: (a/b)² = k₁/k₂. Кварц (нэг тэнхлэгт) c-д перпендикуляр хавтгайд " +
        "изотроп. Шилэнд үргэлж тойрог.</p>",
    safety: "Халуун зүү, халаагчийг хамгаалах бээлийтэй барина; лав 55–60 °C-т хайлна — гал авалцах хүртэл бүү халаа. Толуол шатамхай, уур нь хортой — татах шүүгээнд, галаас хол ажилла. Зэсийн купорос " +
      "залгихад хортой; хөнх, давсыг нүдэнд хүргэхгүй, хамгаалах шил зүү. Халуун уусмалтай аягыг бариулаар нь зөөнө.",
    steps: ["«Бүтэц»: бодисоо сонгож нэгж эсийг 3D-ээр ажиглан Z-г тоолоод «Z шалгах»; «Нягт» — торын параметрээс тооцож пикнометртэй харьцуул",
      "Хэлбэрийг монокристалл → поликристалл → аморф болгож g(r) муруйн алс эрэмбийг харьцуул",
      "(hkl) индексийг өөрчилж Миллерийн хавтгай, d<sub>hkl</sub>, Брэггийн 2θ, ойлт унтрах нөхцөлийг үз",
      "«Ургуулах»: үр талстыг удаан хөргөлтөөр (NaCl-ийг ууршуулж) ургуулж, хурдан хөргөлт эсвэл үр талстгүйтэй харьцуул",
      "«Анизотропи»: лаван бүрхүүлд халуун зүү хүргэж хайлсан эллипсийн тэнхлэгийг шил ба кристаллд хэмж",
      "«Дүгнэлт» — оноо, лавлах утгатай харьцуулалт"],
    params: [
      { k: "tk", n: "Хэсэг", opts: [["str", "Бүтэц: нэгж эс, Миллер, нягт"], ["grow", "Монокристалл ургуулах"], ["aniso", "Анизотропи (Сенармоны туршилт)"]], v: "str" },
      { k: "sub", n: "Бодис (бүтэц)", opts: Object.keys(SUB).map((k) => [k, SUB[k].n]), v: "nacl" },
      { k: "form", n: "Хэлбэр", opts: [["mono", "Монокристалл"], ["poly", "Поликристалл (ширхэгтэй)"], ["amor", "Аморф (алс эрэмбэгүй)"]], v: "mono" },
      { k: "h", n: "Миллерийн индекс h", min: 0, max: 3, step: 1, v: 1 },
      { k: "k", n: "Миллерийн индекс k", min: 0, max: 3, step: 1, v: 1 },
      { k: "l", n: "Миллерийн индекс l", min: 0, max: 3, step: 1, v: 1 },
      { k: "zg", n: "Таны тоолсон Z (нэгж эс дэх томьёоны нэгж)", min: 1, max: 8, step: 1, v: 1 },
      { k: "only", n: "Зөвхөн нэгж эсийг харуулах", bool: true, v: false },
      { k: "spin", n: "Загварыг эргүүлэх", bool: true, v: true },
      { k: "gs", n: "Ургуулах бодис", opts: Object.keys(GS).map((k) => [k, GS[k].n]), v: "alum" },
      { k: "mth", n: "Ургуулах арга", opts: [["cool", "Удаан хөргөх"], ["evap", "Ууршуулах (25 °C)"]], v: "cool" },
      { k: "T0", n: "Ханасан уусмалын T₀", u: "°C", min: 30, max: 70, step: 1, v: 50 },
      { k: "cr", n: "Хөргөлтийн хурд", u: "°C/ц", min: 0.2, max: 12, step: 0.2, v: 1 },
      { k: "ev", n: "Ууршилтын хурд", u: "г/ц", min: 0.1, max: 3, step: 0.1, v: 0.4 },
      { k: "sd", n: "Үр талст өлгөх", bool: true, v: true },
      { k: "pl", n: "Хавтан (Сенармон)", opts: Object.keys(PL).map((k) => [k, PL[k].n]), v: "qpar" },
      { k: "rot", n: "Хавтангийн эргэлт", u: "°", min: 0, max: 180, step: 5, v: 0 },
    ],
    actions: [{ k: "zchk", n: "Z шалгах", icon: "check" }, { k: "dens", n: "Нягт: тооцох ба пикнометр", icon: "rec" }, { k: "run", n: "Ургуулалт эхлүүлэх", icon: "play", pri: true },
      { k: "heat", n: "Халуун зүү хүргэх (дарж байх)", icon: "zap", hold: true }, { k: "meas", n: "Эллипсийн тэнхлэг хэмжих", icon: "rec" }, { k: "wax", n: "Лаваар шинээр бүрэх", icon: "reset" }, {
        k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "r, Å", y: "g(r)", type: "line", series: [{ n: "g(r)", c: "#2563eb" }] },
    cols: ["Хэсэг", "Дээж", "Нөхцөл", "Хэмжсэн", "Үр дүн"],
    view: { pos: VIEW.str[0], target: VIEW.str[1] },
    reset() {
      seed = newSeed(); nm = 0; zDone = []; dens = []; seenF = [P.form]; seenP = []; grows = []; an.th = 0; an.hold = false; an.meas = []; rhoC = NaN;
      build(); prep(); dirtyW = true; X.clearRows(); X.result(null); setTask(false); X.act("run", { n: "Ургуулалт эхлүүлэх", on: false });
    },
    onParam(k) {
      if (k === "tk") return setTask(true);
      if (k === "sub" || k === "form") { rhoC = NaN; build(); if (!seenF.includes(P.form)) seenF.push(P.form); if (k === "form") { setChart(); X.step(1); } ensure("str"); return; }
      if (k === "h" || k === "k" || k === "l" || k === "only") { paint(); const s = `${P.h}${P.k}${P.l}`; if (P.form === "mono" && s !== "000" && !seenP.includes(s)) { seenP.push(s);
        if (seenP.length > 12) seenP.shift(); } if (k !== "only") X.step(2); ensure("str"); return; }
      if (k === "gs" || k === "mth" || k === "T0" || k === "sd") { prep(); X.act("run", { n: "Ургуулалт эхлүүлэх", on: false }); ensure("grow"); return; }
      if (k === "cr" || k === "ev") { ensure("grow"); return; }
      if (k === "pl") { an.th = 0; dirtyW = true; pmat.color.copy(X.col(PL[P.pl].c)); ensure("aniso"); return; }
      if (k === "rot") { ensure("aniso"); }
    },
    onAction(k, down) {
      const S = SUB[P.sub];
      if (k === "zchk") { ensure("str"); if (P.form !== "mono") { X.note("Нэгж эсийг монокристалл загвар дээр тоолно — «Хэлбэр»-ийг монокристалл болго", true); return; }
        const ok = +P.zg === S.Z; if (ok && !zDone.includes(P.sub)) zDone.push(P.sub);
        X.row(["Z тоолох", S.n, `таамаг Z = ${P.zg}`, zTxt(S.s), ok ? "✓ зөв" : "✗ буруу"]);
          X.note(ok ? `Зөв! ${zTxt(S.s)} (${LAT[S.s]})` : "Буруу — оройн атом 8 эсэд (⅛), талын атом 2 эсэд (½), ирмэгийн атом 4 эсэд (¼) хуваагдана", !ok); if (ok) X.step(0); return; }
      if (k === "dens") { ensure("str"); if (!zDone.includes(P.sub)) { X.note("Эхлээд энэ бодисын Z-г зөв тоолж «Z шалгах»-аар батал", true); return; }
        rhoC = S.Z * S.M / (NAV * (S.a * 1e-8) ** 3); const por = P.form === "mono" ? 0 : P.form === "poly" ? 0.012 : 0.035, rm = S.rho * (1 - por) * (1 + 0.003 * gN(seed, nm++));
        dens.push({ s: P.sub, f: P.form, rc: +rhoC.toFixed(4), rm: +rm.toFixed(4) }); if (dens.length > 20) dens.shift();
        X.row(["Нягт", S.n, FORM[P.form], `a = ${nf(S.a, 3)} Å, Z = ${S.Z}, M = ${nf(S.M, 2)}`, `ρ = ${nf(rhoC, 3)} (тооц.) ↔ ${nf(rm, 3)} г/см³ (пикн.), Δ = ${nf(100 * (rm / rhoC - 1), 1)} %`]);
        bal.scr.set([`${nf(rm * 2.5 + 31.42, 4)} г`]); X.step(0); return; }
      if (k === "run") { ensure("grow"); if (g.done) prep(); g.run = !g.run; X.act("run", { n: g.run ? "Ургуулалт зогсоох" : "Үргэлжлүүлэх", on: g.run }); return; }
      if (k === "heat") { ensure("aniso"); an.hold = !!down; if (!down) X.step(4); return; }
      if (k === "wax") { ensure("aniso"); an.th = 0; dirtyW = true; return; }
      if (k === "meas") { ensure("aniso"); const [ra, rb] = axes(); if (ra < 0.3) { X.note("Хайлсан хүрээ алга — эхлээд халуун зүүг хүргэ", true); return; }
        const p = PL[P.pl], A = 2 * ra + 0.04 * gN(seed, nm++), B = Math.max(0.05, 2 * rb + 0.04 * gN(seed, nm++)), r2 = (A / B) ** 2, ref = p.k[0] / p.k[1];
        an.meas.push({ pl: P.pl, r2: +r2.toFixed(4), ref: +ref.toFixed(4) }); if (an.meas.length > 12) an.meas.shift();
        X.row(["Анизотропи", p.n, `эргэлт ${P.rot}°, t = ${nf(an.th, 1)} с`, `2a = ${nf(A, 2)} мм, 2b = ${nf(B, 2)} мм`, `a/b = ${nf(A / B, 2)} → k₁/k₂ ≈ ${nf(r2, 2)} (лавлах ${nf(ref, 2)})`]);
        setChart(); X.step(4); return; }
      if (k === "chk") summary();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); if (P.spin) latG.rotation.y += dt * 0.3;
      if (g.run) { const dh = dt * HPS, n = Math.max(1, Math.ceil(dh / 0.1)); for (let i = 0; i < n && g.run; i++) gStep(dh / n); gVis(); }
      if (an.hold) { an.th += dt; dirtyW = true; }
      an.lift += ((an.hold ? 0 : 0.3) - an.lift) * Math.min(1, dt * 8); ng.position.set(AX, 1.0 + an.lift, AZ); tipM.emissiveIntensity = an.hold ? 1.4 : 0.15;
      if (gt(dt)) { if (dirtyW) drawWax(); if (g.run || dirtyT) { dirtyT = false; drawTherm(); } }
      pg.rotation.y = -(+P.rot) * D2R;
    },
    read() {
      const S = SUB[P.sub]; if (P.tk === "grow") { const st = gState(), ed = edgeOf(g.mc);
        return [["Арга", condTxt()], ["Температур", nf(g.T, 1), "°C"], ["Хугацаа", nf(g.th, 1), "ц"], ["c / s(T)", `${nf(st.c, 2)} / ${nf(st.s, 2)}`, "г/100 г H₂O"],
          ["Хэт ханалт σ", nf(st.sg * 100, 1), "%"], ["Монокристалл", g.mc > 0 ? `${nf(g.mc, 2)} г · ${nf(ed, 2)} см (${HAB[GS[P.gs].hab]})` : "үр талстгүй"], ["Бичил талст", String(g.Nn)],
            ["Цэвэр байдал Q", nf(qual() * 100, 0), "%"]]; }
      if (P.tk === "aniso") { const [ra, rb] = axes(), p = PL[P.pl], last = an.meas[an.meas.length - 1];
        return [["Хавтан", p.sh], ["Эргэлт", String(P.rot), "°"], ["Халаасан хугацаа", nf(an.th, 1), "с"], ["Хайлсан хүрээ 2a × 2b", `${nf(2 * ra, 1)} × ${nf(2 * rb, 1)}`, "мм"],
          ["Сүүлийн хэмжилт (a/b)²", last ? nf(last.r2, 2) : "—"], ["Хэмжилт", String(an.meas.length)]]; }
      const d = dhkl(), mono = P.form === "mono", hk = `(${P.h}${P.k}${P.l})`;
      return [["Бодис", S.n], ["Тор", mono ? LAT[S.s] : FORM[P.form]], ["Торын параметр a", nf(S.a, 3), "Å"], ["Z (батлагдсан)", zDone.includes(P.sub) ? zTxt(S.s) : "?"],
        ["Миллерийн хавтгай", mono && Number.isFinite(d) ? `${hk} · d = ${nf(d, 3)} Å` : "—"], ["Брэгг 2θ (Cu Kα)", mono && Number.isFinite(tth(d)) ? nf(tth(d), 2) : "—", "°"],
        ["Рентген ойлт", mono && Number.isFinite(d) ? (refl(S.s, +P.h, +P.k, +P.l) ? "өгнө" : "унтарна (F = 0)") : "—"], ["Хавтгай дээрх атом", mono ? String(onPl) : "—"], ["ρ (тооцоо)", nf(rhoC, 3), "г/см³"]];
    },
    busy: () => g.run || an.hold,
    snap: () => ({ seed, nm, zd: zDone.slice(), dens: dens.slice(), sf: seenF.slice(), sp: seenP.slice(), rc: Number.isFinite(rhoC) ? +rhoC.toFixed(4) : null,
      g: { W: +g.W.toFixed(4), md: +g.md.toFixed(4), mc: +g.mc.toFixed(4), mn: +g.mn.toFixed(4), Nn: g.Nn, fr: +g.fr.toFixed(4), T: +g.T.toFixed(3), T0: g.T0, th: +g.th.toFixed(4),
        nx: +g.nx.toFixed(4), run: g.run, done: g.done },
      gser: gser.slice(-160), grows: grows.slice(), an: { th: +an.th.toFixed(3), meas: an.meas.slice() }, tk: P.tk }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = (num(s.seed, 1, 4294967295, seed) >>> 0) || 1; nm = Math.round(num(s.nm, 0, 1e6, 0));
      zDone = arr(s.zd, 5).filter((v) => SUB[v]); seenF = arr(s.sf, 3).filter((v) => FORM[v]); seenP = arr(s.sp, 12).filter((v) => typeof v === "string" && /^[0-3]{3}$/.test(v));
      dens = arr(s.dens, 20).filter((d) => d && typeof d === "object").map((d) => ({ s: oneOf(d.s, Object.keys(SUB), "cu"), f: oneOf(d.f, Object.keys(FORM), "mono"), rc: num(d.rc, 0.01, 30, 1),
        rm: num(d.rm, 0.01, 30, 1) }));
      rhoC = s.rc == null ? NaN : num(s.rc, 0, 30, NaN); const q = s.g && typeof s.g === "object" ? s.g : {};
      Object.assign(g, { W: num(q.W, 30, 200, 150), md: num(q.md, 0, 200, 0), mc: num(q.mc, 0, 300, 0), mn: num(q.mn, 0, 300, 0), Nn: Math.round(num(q.Nn, 0, 60, 0)), fr: num(q.fr, 0, 1, 0),
        T: num(q.T, 0, 100, 25), T0: num(q.T0, 20, 80, 50), th: num(q.th, 0, 300, 0), nx: num(q.nx, 0, 301, 0), run: q.run === true, done: q.done === true });
      gser = arr(s.gser, 160).filter(Array.isArray).map((v) => [num(v[0], 0, 300, 0), num(v[1], 0, 300, 0), num(v[2], 0, 300, 0)]);
      grows = arr(s.grows, 12).filter((r) => r && typeof r === "object").map((r) => ({ gs: oneOf(r.gs, Object.keys(GS), "alum"), m: oneOf(r.m, ["cool", "evap"], "cool"), sd: r.sd === true,
        q: num(r.q, 0, 1, 0), e: num(r.e, 0, 20, 0), n: Math.round(num(r.n, 0, 60, 0)) }));
      const a2 = s.an && typeof s.an === "object" ? s.an : {}; an.th = num(a2.th, 0, 120, 0); an.hold = false;
      an.meas = arr(a2.meas, 12).filter((m) => m && typeof m === "object").map((m) => ({ pl: oneOf(m.pl, Object.keys(PL), "glass"), r2: num(m.r2, 0, 1e4, 1), ref: num(m.ref, 0, 1e4, 1) }));
      const tk = oneOf(s.tk, Object.keys(VIEW), P.tk); if (tk !== P.tk) { X.setParam("tk", tk); X.view(...VIEW[tk]); }
      build(); gVis(); dirtyW = true; dirtyT = true; pmat.color.copy(X.col(PL[P.pl].c)); setChart();
      X.act("run", { n: g.run ? "Ургуулалт зогсоох" : g.done ? "Дахин ургуулах" : g.th > 0 ? "Үргэлжлүүлэх" : "Ургуулалт эхлүүлэх", on: g.run });
    },
    dispose() { oct.dispose(); cub.dispose(); tri.dispose(); },
  }; bal.scr.set(["31.4200 г"]); pmat.color.copy(X.col(PL.qpar.c));
  return I;
};

/* ======================= cer — керамик: шатаалт, агшилт, сүвэрхэг чанар, Виккерс ба K_IC, дулааны цохилт ======================= */
M.cer = (X) => {
  const P = X.p;
  // сургалтын утга (ердийн муж): th — онолын нягт г/см³, r0 — түүхий харьцангуй нягт, rmax — хамгийн их, Ts/w — нягтралын төв/өргөн °C, To — хэт шатах,
  // H ГПа, E ГПа, K МПа·м½, sf — нугаралтын бат бэх МПа, a — α·10⁻⁶/К, dTc — усанд дүрэх критик ΔT °C
  const MAT = {
    earth: { n: "Фаянс (ваарны шавар)", sh: "Фаянс", th: 2.60, r0: 0.62, rmax: 0.82, Ts: 1020, w: 55, To: 1180, H: 5.0, E: 60, K: 1.0, sf: 45, a: 6.5, nu: 0.2, dTc: 130, c0: "#9a8478", c1: "#c2410c" },
    porc: { n: "Шаазан (каолин–хээрийн жонш–кварц)", sh: "Шаазан", th: 2.45, r0: 0.62, rmax: 0.975, Ts: 1240, w: 45, To: 1360, H: 6.5, E: 70, K: 1.2, sf: 90, a: 4.5, nu: 0.2, dTc: 170, c0: "#d6d3d1", c1: "#fafaf9" },
    alu: { n: "Хөнгөнцагааны исэл Al₂O₃ (96 %)", sh: "Al₂O₃", th: 3.80, r0: 0.58, rmax: 0.975, Ts: 1500, w: 55, To: 1720, H: 14.5, E: 340, K: 3.5, sf: 330, a: 8.1, nu: 0.22, dTc: 200, c0: "#e7e5e4", c1: "#fffbeb" },
    cord: { n: "Кордиерит 2MgO·2Al₂O₃·5SiO₂", sh: "Кордиерит", th: 2.51, r0: 0.62, rmax: 0.93, Ts: 1360, w: 35, To: 1445, H: 8.0, E: 130, K: 2.0, sf: 120, a: 2.0, nu: 0.21, dTc: 520, c0: "#e7d9b0", c1: "#fde68a" },
    steel: { n: "Нүүрстөрөгчтэй ган (харьцуулах металл)", sh: "Ган", metal: true, th: 7.85, H: 2.0, E: 210, K: 60, sf: 600, a: 12, nu: 0.29, c0: "#94a3b8", c1: "#94a3b8" },
  };
  const MK = Object.keys(MAT), L0 = 50, B0 = 10, H0 = 6, SPAN = 30, KX = -5.7, KZ = -0.7, TX = -3.4, TZ = 1.0, AXb = -1.9, AXw = -0.55, VX = 1.6, VZ = -0.3, QF = 3.6, QB = 4.9, QR = 6.4;
  const VIEW = { fire: [[-3.3, 3.8, 7.6], [-3.2, 0.8, 0]], hv: [[1.85, 2.6, 3.9], [1.6, 1.1, -0.2]], ts: [[5.0, 3.0, 5.7], [5.0, 0.8, 0]] };
  let seed = newSeed(), nm = 0, specs = {}, recF = [], recH = [], recS = [], job = null, kilnT = 20, lastHv = null, lastTs = null, lastF = null;

  // шатаасан биетийн шинж (mt, T) → {rr, sh, pt, po, def, B, H, E, K, sf}
  function props(mt, Tf) {
    const m = MAT[mt]; if (m.metal) return { rr: 1, sh: 0, pt: 0, po: 0, def: false, B: m.th, H: m.H, E: m.E, K: m.K, sf: m.sf, dTc: Infinity };
    let rr = m.r0 + (m.rmax - m.r0) * sig((Tf - m.Ts) / m.w); const ov = sig((Tf - m.To) / 15); rr -= 0.12 * ov;
    const sh = 1 - Math.cbrt(m.r0 / (rr + 0.12 * ov)), pt = 1 - rr, po = ov > 0.5 ? pt * 0.15 : pt * sig((pt - 0.05) / 0.012);
    return { rr, sh, pt, po, def: Tf > m.To + 10, B: rr * m.th, H: m.H * Math.exp(-4.5 * pt), E: m.E * (1 - 1.9 * pt + 0.9 * pt * pt), K: m.K * Math.exp(-3 * pt), sf: m.sf * Math.exp(-4 * pt), dTc: m.dTc };
  }
  const sp = () => MAT[P.mt].metal ? { mt: P.mt, T: 0 } : specs[P.mt] != null ? { mt: P.mt, T: specs[P.mt] } : null;
  const glowHex = (t) => t < 450 ? "#000000" : mixHex(t < 700 ? "#3b0a00" : t < 900 ? "#b91c1c" : t < 1100 ? "#f97316" : t < 1300 ? "#fbbf24" : "#fef3c7",
    t < 700 ? "#b91c1c" : t < 900 ? "#f97316" : t < 1100 ? "#fbbf24" : t < 1300 ? "#fef3c7" : "#ffffff",
      ((t < 700 ? (t - 450) / 250 : t < 900 ? (t - 700) / 200 : t < 1100 ? (t - 900) / 200 : t < 1300 ? (t - 1100) / 200 : (t - 1300) / 400)));

  /* ---- 3D: муфель зуух, тавиур ---- */
  X.add(X.rbox(1.9, 1.7, 1.7, 0.08, "#475569", { r: 0.5, m: 0.2 }), KX, 0, KZ);
  X.add(X.box(1.0, 0.74, 0.04, "#1c1917", { r: 0.9 }), KX, 0.55, KZ + 0.84);
  const glowM = own(X, "#1c1917", { e: "#ff5a1f", ei: 0, r: 0.9 }), glow = new T.Mesh(new T.PlaneGeometry(0.9, 0.62), glowM); glow.position.set(KX, 0.92, KZ + 0.865); X.g.add(glow);
  const door = X.add(X.box(1.0, 0.76, 0.1, "#64748b", { r: 0.5 }), KX - 1.0, 0.54, KZ + 1.25); door.rotation.y = -1.15;
  const kscr = X.screen(0.8, 0.3, { px: 256 }); kscr.mesh.position.set(KX, 0.32, KZ + 0.86); X.g.add(kscr.mesh);
  X.tag(glow, "Муфель зуух (≤ 1750 °C) — шатаалтын камер"); X.tag(kscr.mesh, "Зуухны программ удирдлага");
  X.add(X.rbox(1.5, 0.04, 1.1, 0.02, "#e2e8f0", { r: 0.7 }), TX, 0, TZ);
  const NB = 10, bim = imesh(X, new T.BoxGeometry(1, 1, 1), own(X, "#ffffff", { r: 0.7 }), NB, null, "#ffffff"); X.tag(bim, "Шатаасан дээжүүд (50 × 10 × 6 мм түүхий хэмжээ)");
  X.add(X.box(0.9, 0.012, 0.05, "#cbd5e1", { m: 0.8, r: 0.3 }), TX, 0.04, TZ - 0.66); X.add(X.box(0.02, 0.012, 0.16, "#cbd5e1", { m: 0.8 }), TX - 0.44, 0.04, TZ - 0.6);
  X.label("Шатаасан дээж", [TX, 0.35, TZ]);
  /* ---- 3D: Архимедийн арга (буцалгах, жинлэх) ---- */
  X.add(X.cyl(0.42, 0.45, 0.22, "#e5e7eb", { r: 0.5 }), AXb, 0, 0.55);
  const boil = X.vessel("beaker", { r: 0.33, h: 0.62, color: "#dbeafe", op: 0.35, level: 0.7 }); X.add(boil.g, AXb, 0.22, 0.55); X.tag(boil.g, "Буцалж буй нэрмэл ус (2 ц — сүвийг ханах)");
  const bub = X.bubbles({ parent: boil.g, r: 0.25, y0: 0.06, y1: 0.42, n: LOW() ? 18 : 36, size: 0.02, speed: 0.6 });
  const bal = X.device({ w: 1.2, h: 0.45, d: 1.1, color: "#e5e7eb", screen: { w: 0.75, h: 0.22, y: 0.3, px: 256 } }); X.add(bal.g, AXw, 0, -0.2); X.tag(bal.g, "Аналитик жин 0.01 г — гүүр, дүүжин сагстай");
  X.add(X.box(1.1, 0.04, 0.3, "#94a3b8", { m: 0.5 }), AXw, 0.62, 0.05); [-0.5, 0.5].forEach((s) => X.add(X.box(0.04, 0.62, 0.3, "#94a3b8", { m: 0.5 }), AXw + s, 0, 0.05));
  const wb = X.vessel("beaker", { r: 0.24, h: 0.5, color: "#bfdbfe", op: 0.4, level: 0.75 }); X.add(wb.g, AXw, 0.64, 0.05); X.tag(wb.g, "Ус (дүүжин жин S)");
  X.add(X.cyl(0.004, 0.004, 0.75, "#334155"), AXw, 0.82, 0.05);
  /* ---- 3D: Виккерсийн хатуулаг хэмжигч ---- */
  X.add(X.rbox(1.2, 0.5, 1.2, 0.06, "#e5e7eb", { r: 0.5 }), VX, 0, VZ); X.add(X.box(0.3, 2.3, 0.32, "#e5e7eb", { r: 0.5 }), VX, 0, VZ - 0.45);
  X.add(X.rbox(0.9, 0.5, 0.95, 0.06, "#e5e7eb", { r: 0.5 }), VX, 1.85, VZ - 0.08); X.add(X.cyl(0.34, 0.34, 0.08, "#475569", { m: 0.4 }), VX, 0.5, VZ);
  const ind = new T.Group(); X.g.add(ind); ind.add(X.cyl(0.05, 0.05, 0.35, "#9ca3af", { m: 0.8 })); const pyr = new T.Mesh(new T.ConeGeometry(0.045, 0.06, 4), own(X, "#e0f2fe", { m: 0.3, r: 0.1 }));
    pyr.rotation.x = Math.PI; pyr.position.y = -0.03; ind.add(pyr);
  X.tag(ind, "Алмазан пирамид (136°) — Виккерсийн индентор");
  const vscr = X.screen(0.7, 0.28, { px: 256 }); vscr.mesh.position.set(VX, 2.1, VZ + 0.4); X.g.add(vscr.mesh); X.tag(vscr.mesh, "Хатуулаг хэмжигчийн дэлгэц");
  /* ---- 3D: дулааны цохилт (зуух → ус → 3 цэгийн нугалалт) ---- */
  X.add(X.rbox(1.1, 1.0, 1.0, 0.06, "#57534e", { r: 0.5 }), QF, 0, -0.6); const qglM = own(X, "#1c1917", { e: "#ff5a1f", ei: 0 }), qgl = new T.Mesh(new T.PlaneGeometry(0.6, 0.35), qglM);
    qgl.position.set(QF, 0.55, -0.095); X.g.add(qgl);
  X.tag(qgl, "Сорилын зуух (T = 20 °C + ΔT)");
  const bucket = X.vessel("beaker", { r: 0.42, h: 0.72, color: "#93c5fd", op: 0.45, level: 0.72 }); X.add(bucket.g, QB, 0, 0.7); X.tag(bucket.g, "Хөргөх ус 20 °C (10 л)");
  const steam = X.bubbles({ parent: bucket.g, r: 0.3, y0: 0.1, y1: 0.75, n: LOW() ? 14 : 28, size: 0.03, speed: 0.9, color: "#f8fafc" });
  X.add(X.rbox(1.0, 0.12, 0.6, 0.03, "#334155", { r: 0.5 }), QR, 0, -0.1); [-0.15, 0.15].forEach((s) => { const r = X.cyl(0.02, 0.02, 0.3, "#cbd5e1", { m: 0.8 }); r.rotation.x = Math.PI / 2;
    r.position.set(QR + s, 0.17, -0.4); X.g.add(r); });
  [-0.42, 0.42].forEach((s) => X.add(X.box(0.06, 1.3, 0.06, "#94a3b8", { m: 0.5 }), QR + s, 0.12, -0.1)); X.add(X.box(0.9, 0.12, 0.2, "#64748b", { m: 0.4 }), QR, 1.3, -0.1);
  const nose = X.cyl(0.02, 0.02, 0.3, "#e5e7eb", { m: 0.8 }); nose.rotation.x = Math.PI / 2; X.g.add(nose); X.tag(nose, "3 цэгийн нугалалтын ачааллын хошуу (зай 30 мм)");
  const lcd = X.device({ w: 0.9, h: 0.9, d: 0.7, color: "#e2e8f0", screen: { w: 0.7, h: 0.4, y: 0.6, px: 256 } }); X.add(lcd.g, 7.4, 0, -0.4, -0.4); X.tag(lcd.g, "Ачааллын мэдрэгч — эвдрэх хүч");
  const mvM = own(X, "#ffffff", { r: 0.6, e: "#ff6a00", ei: 0 }), mv = new T.Mesh(new T.BoxGeometry(1, 1, 1), mvM); mv.visible = false; X.g.add(mv);
  const halfM = new T.Mesh(new T.BoxGeometry(1, 1, 1), mvM); halfM.visible = false; X.g.add(halfM);
  const ov = X.overlay({ title: "Виккерсийн хээ (микроскоп)", w: 210, h: 210, hidden: true });

  /* ---- харагдац ---- */
  const cA = new T.Color(), cB = new T.Color();
  function trayVis() {
    const list = recF.slice(-NB);
    for (let i = 0; i < NB; i++) { const r = list[i]; if (!r) { hide(bim, i); continue; } const m = MAT[r.mt], q = props(r.mt, r.T), k = 1 - q.sh;
      put(bim, i, TX + 0.02, 0.04 + H0 / 100 * k * (q.def ? 1.25 : 1) / 2, TZ - 0.38 + i * 0.085, L0 / 100 * k, H0 / 100 * k * (q.def ? 1.25 : 1), B0 / 100 * k);
      cA.copy(X.col(m.c0)).lerp(cB.copy(X.col(m.c1)), clamp((q.rr - m.r0) / ((m.rmax || 1) - m.r0 || 1), 0, 1)); if (q.def) cA.lerp(cB.copy(X.col("#57534e")), 0.4); bim.setColorAt(i, cA); }
    U(bim);
  }
  function setBar(x, y, z, glowT, ry, spc) {
    const q = spc ? props(spc.mt, spc.T) : null, k = q ? 1 - q.sh : 1; mv.visible = true; mv.position.set(x, y, z); mv.rotation.set(0, ry || 0, 0);
    mv.scale.set(L0 / 100 * k, H0 / 100 * k, B0 / 100 * k); mv.position.y += H0 / 200 * k; mvM.color.copy(X.col(spc ? MAT[spc.mt].c1 : "#d6d3d1"));
    mvM.emissive.copy(X.col(glowHex(glowT || 20))); mvM.emissiveIntensity = glowT > 450 ? 1 : 0;
  }
  let dirtyS = true;
  function screens() {
    if (!dirtyS) return; dirtyS = false;
    kscr.set([`${nf(kilnT, 0)} °C`, job && job.k === "fire" ? `→ ${job.Tf} °C` : "бэлэн"]);
    vscr.set(lastHv ? [`HV ${nf(lastHv.hv, 2)} ГПа`, lastHv.c ? `2c = ${nf(2 * lastHv.c, 0)} мкм` : "ан цавгүй"] : ["Виккерс", `F = ${nf(+P.F, 1)} Н`]);
    lcd.scr.set(lastTs ? [`F = ${nf(lastTs.F, 1)} Н`, `σ = ${nf(lastTs.sr, 0)} МПа`] : ["F = 0.0 Н", "бэлэн"]);
    if (lastF) bal.scr.set([`${nf(lastF.S, 2)} г`]);
  }
  function drawIndent() {
    if (!lastHv) return; const c = ov.ctx, W = ov.W, Hh = ov.H, h = lastHv, fov = Math.max(2.4 * (h.c || h.d / 2), h.d * 1.6, 120), s = W / fov, cx = W / 2, cy = Hh / 2;
    c.fillStyle = h.mt === "steel" ? "#9ca3af" : "#d6d3d1"; c.fillRect(0, 0, W, Hh);
    for (let i = 0; i < 70; i++) { c.fillStyle = h.mt === "steel" ? "rgba(255,255,255,.12)" : `rgba(68,64,60,${0.08 + 0.25 * hash(i * 1.7)})`;
      const r = (1 + 3 * hash(i * 2.3)) * (MAT[h.mt].metal ? 0.5 : 1 + 6 * (h.pt || 0)); c.beginPath(); c.arc(hash(i * 3.1) * W, hash(i * 4.7) * Hh, r, 0, TAU); c.fill(); }
    const a = h.d / 2 * s; c.save(); c.translate(cx, cy);
    if (h.c) { c.strokeStyle = "#1c1917"; c.lineWidth = 1.6; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { c.beginPath(); c.moveTo(dx * a, dy * a);
      c.lineTo(dx * h.c * s, dy * h.c * s + (hash(dx + dy * 3) - 0.5) * 4); c.stroke(); } }
    c.beginPath(); c.moveTo(a, 0); c.lineTo(0, a); c.lineTo(-a, 0); c.lineTo(0, -a); c.closePath(); c.fillStyle = "rgba(41,37,36,.55)"; c.fill(); c.strokeStyle = "#0c0a09"; c.lineWidth = 1.2; c.stroke();
    c.beginPath(); c.moveTo(a, 0); c.lineTo(-a, 0); c.moveTo(0, a); c.lineTo(0, -a); c.strokeStyle = "rgba(255,255,255,.35)"; c.stroke(); c.restore();
    c.fillStyle = "rgba(15,23,42,.75)"; c.fillRect(0, Hh - 26, W, 26); txt(c, `d = ${nf(h.d, 1)} мкм${h.c ? ` · 2c = ${nf(2 * h.c, 0)} мкм` : " · ан цавгүй"}`, 8, Hh - 13, { f: F(12, 700), c: "#f8fafc" });
    const bar = 100 * s; c.fillStyle = "#0f172a"; c.fillRect(W - bar - 10, 10, bar, 4); txt(c, "100 мкм", W - 10, 24, { f: F(11, 700), a: "right" });
    ov.show(true);
  }

  /* ---- хэмжилт ---- */
  const nz = (sd) => sd * gN(seed, nm++);
  function doArch(spec) {
    const q = props(spec.mt, spec.T), m = MAT[spec.mt], V0 = L0 * B0 * H0 / 1000, D = (m.metal ? m.th * V0 : m.r0 * m.th * V0) + nz(0.005), Vb = D / q.B;
    const W = D + q.po * Vb + nz(0.005), S = W - Vb * 0.997 + nz(0.005), L = L0 * (1 - q.sh) + nz(0.02), sh = 100 * (1 - L / L0);
    const wa = 100 * (W - D) / D, pa = 100 * (W - D) / Math.max(0.01, W - S), B = D * 0.997 / Math.max(0.01, W - S);
    lastF = { S }; recF.push({ mt: spec.mt, T: spec.T, sh: +sh.toFixed(3), wa: +wa.toFixed(3), pa: +pa.toFixed(3), b: +B.toFixed(4), def: q.def }); if (recF.length > 40) recF.shift();
    X.row(["Шатаалт", m.sh, m.metal ? "—" : `${spec.T} °C${q.def ? " (хэт шатсан)" : ""}`, `L = ${nf(L, 2)} мм; D/W/S = ${nf(D, 2)}/${nf(W, 2)}/${nf(S, 2)} г`, `агшилт ${nf(sh, 1)} %, WA ${nf(wa,
      2)} %, P ${nf(pa, 1)} %, B ${nf(B, 2)} г/см³`]);
    trayVis(); plotF(); dirtyS = true; X.step(1);
    if (q.def) X.note("Хэт шатсан: шилэн фаз хөөсөрч хаалттай сүв үүсэв, дээж хэлбэрээ алдсан", true);
  }
  function doHv(spec) {
    const q = props(spec.mt, spec.T), m = MAT[spec.mt], Fk = +P.F / 9.80665, hvK = q.H / 0.00980665, d = Math.sqrt(1.8544 * Fk / hvK) * 1000;
    const cT = m.metal ? 0 : Math.cbrt((0.016 * Math.sqrt(q.E / q.H) * +P.F / (q.K * 1e6)) ** 2) * 1e6, crack = cT > 1.15 * d / 2;
    const d1 = d + nz(0.6), c1 = crack ? cT + nz(2) : 0, hv = 1.8544 * Fk / (d1 / 1000) ** 2 * 0.00980665, K = crack ? 0.016 * Math.sqrt(m.E * (1 - 1.9 * q.pt) / hv) * +P.F / (c1 * 1e-6) ** 1.5 / 1e6 : NaN;
    lastHv = { mt: spec.mt, d: d1, c: c1, hv, K, pt: q.pt }; recH.push({ mt: spec.mt, T: spec.T || 0, F: +P.F, hv: +hv.toFixed(3), K: Number.isFinite(K) ? +K.toFixed(3) : null, c: +c1.toFixed(1),
      d: +d1.toFixed(2) }); if (recH.length > 30) recH.shift();
    X.row(["Виккерс", m.sh, `F = ${nf(+P.F, 1)} Н${m.metal ? "" : `, ${spec.T} °C`}`, `d = ${nf(d1, 1)} мкм, 2c = ${crack ? nf(2 * c1, 0) + " мкм" : "ан цавгүй"}`,
      `HV = ${nf(hv, 2)} ГПа (${nf(hv / 0.00980665, 0)} HV), K_IC = ${Number.isFinite(K) ? nf(K, 2) + " МПа·м½" : m.metal ? "уян хатан (хэмжигдэхгүй)" : "—"}, H/K = ${Number.isFinite(K) ? nf(hv / K,
        2) + " мкм⁻½" : "—"}`]);
    drawIndent(); plotH(); dirtyS = true; X.step(2);
    if (!m.metal && !crack) X.note("Ан цав хээний өнцгөөс бараг гараагүй — ачааллыг ихэсгэ (HV10–HV20)", true);
  }
  function doTs(spec) {
    const q = props(spec.mt, spec.T), m = MAT[spec.mt], dT = spec.dT, cr = !m.metal && dT >= q.dTc;
    const sr = Math.max(1, q.sf * (cr ? 0.3 + 0.12 * Math.exp(-(dT - q.dTc) / 200) : 1) * (1 + 0.04 * gN(seed, nm++))), k = 1 - q.sh, b = B0 * k, h = H0 * k, Fb = sr * 2 * b * h * h / (3 * SPAN);
    lastTs = { F: Fb, sr }; recS.push({ mt: spec.mt, dT, sr: +sr.toFixed(2), r: +(sr / q.sf).toFixed(3) }); if (recS.length > 40) recS.shift();
    X.row(["Дулааны цохилт", m.sh, `ΔT = ${dT} °C`, `F_эвд = ${nf(Fb, 1)} Н (${nf(b, 2)} × ${nf(h, 2)} мм)`, `σ_r = ${nf(sr, 0)} МПа, σ_r/σ₀ = ${nf(sr / q.sf, 2)}${cr ? " — ан цав үүссэн" : ""}`]);
    plotS(); dirtyS = true; X.step(3);
  }

  /* ---- график ---- */
  function plotF() { if (P.tk !== "fire") return; const L2 = recF.filter((r) => r.mt === P.mt).sort((a, b) => a.T - b.T); X.plotSet(0, L2.map((r) => [r.T, r.sh])); X.plotSet(1, L2.map((r) => [r.T, r.wa])); }
  function plotH() { if (P.tk !== "hv") return; const best = {}; for (const r of recH) best[r.mt] = r; X.bars(MK.filter((k) => best[k]).map((k) => [MAT[k].sh, +best[k].hv.toFixed(2),
    MAT[k].metal ? "#64748b" : "#2563eb"])); }
  function plotS() { if (P.tk !== "ts") return; MK.forEach((k, i) => X.plotSet(i, recS.filter((r) => r.mt === k).sort((a, b) => a.dT - b.dT).map((r) => [r.dT, r.sr]))); }
  function setChart() {
    ov.show(P.tk === "hv" && !!lastHv);
    X.bars(null);
    if (P.tk === "hv") { X.chartCfg({ x: "Материал", y: "Виккерсийн хатуулаг HV, ГПа", type: "line", series: [{ n: "" }], xr: null, yr: null, lines: [], logy: false }); plotH(); return; }
    if (P.tk === "ts") { X.chartCfg({ x: "ΔT = T_зуух − T_ус, °C", y: "Үлдэгдэл бат бэх σ_r, МПа", type: "both", series: MK.map((k, i) => ({ n: MAT[k].sh, c: ["#c2410c", "#64748b", "#2563eb",
      "#ca8a04", "#0f172a"][i] })), xr: [0, 620], yr: [0, null], lines: [], logy: false }); plotS(); return; }
    X.chartCfg({ x: "Шатаалтын температур, °C", y: "%", type: "both", series: [{ n: "Шугаман агшилт", c: "#2563eb" }, { n: "Ус шингээлт WA", c: "#dc2626" }], xr: null, yr: [0, null], lines: [{
      y: 0.5, n: "WA 0.5 %", c: "#16a34a" }], logy: false }); plotF();
  }
  function ensure(tk) { if (P.tk !== tk) { X.setParam("tk", tk); X.view(...VIEW[tk]); setChart(); } }
  function needSpec() {
    if (job) { X.note("Өмнөх үйлдэл дуусаагүй байна", true); return null; }
    const s = sp(); if (!s) X.note(`Эхлээд ${MAT[P.mt].sh}-ийн дээжийг шатаа`, true); return s;
  }
  function summary() {
    const byM = {}; recF.forEach((r) => { if (!MAT[r.mt].metal) (byM[r.mt] ||= new Set()).add(r.T); });
    const curve = Object.entries(byM).find(([, s]) => s.size >= 4), opt = recF.find((r) => ["porc", "alu", "cord"].includes(r.mt) && !r.def && r.wa <= 0.5), por = recF.find((r) => r.mt === "earth" && r.wa >= 5);
    const cer2 = new Set(recH.filter((r) => !MAT[r.mt].metal && r.K != null).map((r) => r.mt)), stH = recH.some((r) => r.mt === "steel");
    const brk = MK.filter((k) => !MAT[k].metal).find((k) => { const L2 = recS.filter((r) => r.mt === k); return L2.some((a) => a.r >= 0.8 && L2.some((b) => b.r <= 0.6 && b.dT > a.dT)); });
    const stS = recS.find((r) => r.mt === "steel" && r.dT >= 300 && r.r >= 0.9);
    const lo = brk ? Math.max(...recS.filter((r) => r.mt === brk && r.r >= 0.8).map((r) => r.dT)) : 0, hi = brk ? Math.min(...recS.filter((r) => r.mt === brk && r.r <= 0.6 && r.dT > lo).map((r) => r.dT)) : 0;
    const sc = score([
      [!!curve, 20, `Шатаалтын муруй: нэг материалд ≥ 4 температур${curve ? ` (${MAT[curve[0]].sh}: ${[...curve[1]].sort((a, b) => a - b).join(", ")} °C)` : ""}`],
      [!!opt, 15, `Оновчтой шатаалт: хэт шатаагүй, WA ≤ 0.5 %${opt ? ` — ${MAT[opt.mt].sh} ${opt.T} °C, WA ${nf(opt.wa, 2)} %, агшилт ${nf(opt.sh, 1)} %` : ""}`],
      [!!por, 10, `Сүвэрхэг фаянсын ус шингээлт ≥ 5 %${por ? ` (${nf(por.wa, 1)} % — шигтгэрээгүй)` : ""}`],
      [cer2.size >= 2 && stH, 20, `Виккерс: ≥ 2 керамикт K_IC, гантай харьцуулсан (${[...cer2].map((k) => MAT[k].sh).join(", ") || "—"}${stH ? ", ган" : ""})`],
      [!!brk, 20, `Дулааны цохилтын ΔT_c-г хүрээлсэн${brk ? `: ${MAT[brk].sh} ${lo}–${hi} °C (сургалтын лавлах ≈ ${MAT[brk].dTc} °C)` : ""}`],
      [!!stS, 15, "Ган ΔT ≥ 300 °C-т бат бэхээ алдаагүйг (уян хатан металл) керамиктай харьцуулсан"],
    ]);
    X.step(4);
    X.result(`<b>Керамик материал — ${sc.s}/100</b><br>${sc.html}<br><small>R = σ_f(1−ν)/(Eα): Al₂O₃ ≈ ${nf(330 * 0.78 / (340e3 * 8.1e-6), 0)}, шаазан ≈ ${nf(90 * 0.8 / (70e3 * 4.5e-6),
      0)}, кордиерит ≈ ${nf(120 * 0.79 / (130e3 * 2e-6), 0)} °C — бага α-тай кордиерит хамгийн тэсвэртэй. Бүх материалын тоо — сургалтын (ердийн муж).</small>`);
  }

  const g8 = gate(8);
  const I = {
    title: "Керамик: шатаалтын агшилт, сүвэрхэг чанар, хатуулаг ба хэврэг чанар, дулааны цохилт — гантай харьцуулах",
    goal: "Фаянс, шаазан, Al₂O₃, кордиеритийн дээжийг өөр температурт <b>шатааж</b> шугаман агшилт, <b>ус шингээлт, ил сүвэрхэг чанар, эзлэхүүн нягтыг</b> буцалгах Архимедийн аргаар тодорхойлж " +
      "шатаалтын муруй байгуулах; <b>Виккерсийн хатуулаг</b> ба радиаль ан цаваас <b>K_IC</b>-г тооцож хэврэг чанарыг гантай харьцуулах; усанд дүрэх <b>дулааны цохилтын</b> критик ΔT_c-г олох.",
    kit: ["Муфель зуух ≤ 1750 °C, программ удирдлага", "Түүхий дээж 50 × 10 × 6 мм (фаянс, шаазан, 96 % Al₂O₃, кордиерит), харьцуулах ган",
      "Штангенциркуль 0.02 мм, аналитик жин 0.01 г, дүүжин сагс, буцалгах аяга", "Виккерсийн хатуулаг хэмжигч (HV1–HV20), хэмжих микроскоп",
      "Сорилын зуух, 20 °C-ын ус (10 л), 3 цэгийн нугалалтын төхөөрөмж (зай 30 мм)", "Лавлах: E (ГПа) — фаянс 60, шаазан 70, Al₂O₃ 340, кордиерит 130, ган 210 (сургалтын)"],
    theory: "<p><b>Шатаалт (спекание):</b> 0.6–0.9 T<sub>хайл</sub>-д бөөмс диффуз, шилэн фазаар нийлж сүв багасна → <b>шугаман агшилт</b> ΔL/L₀ = 1 − (ρ₀/ρ)<sup>1/3</sup>. Хэт өндөр T-д шилэн фаз " +
      "хөөсөрч (хаалттай сүв) дээж хэлбэр алдана.</p>" +
      "<p><b>Буцалгах арга:</b> D — хуурай, W — 2 ц буцалгасны дараах нойтон, S — усанд дүүжилсэн жин. Ус шингээлт WA = (W−D)/D, ил сүвэрхэг P = (W−D)/(W−S), эзлэхүүн нягт B = D·ρ<sub>ус</sub>/(W−S). " +
        "Шаазан WA &lt; 0.5 %, фаянс 8–15 %.</p>" +
      "<p><b>Виккерс:</b> HV = 1.8544·F/d² (кгх/мм²; ×0.009807 → ГПа). Хэврэг материалд өнцгөөс радиаль ан цав гарна; Анстисын томьёо <b>K_IC = 0.016·(E/H)<sup>½</sup>·F/c<sup>3/2</sup></b>. Хэврэг " +
        "чанарын индекс H/K_IC — керамикт их, металлд бага (ган пластик хэв гажиж ан цав үүсгэхгүй).</p>" +
      "<p><b>Дулааны цохилт:</b> гадаргуу огцом хөрөхөд суналтын хүчдэл σ ≈ EαΔT/(1−ν); ΔT<sub>c</sub> ≈ R = σ<sub>f</sub>(1−ν)/(Eα) (Био тоогоор засна). ΔT ≥ ΔT<sub>c</sub> үед ан цав огцом тархаж " +
        "үлдэгдэл бат бэх 30–40 % болтол унана (Хассельман). Сүвэрхэг чанар H, E, K, σ-г бууруулна (H ≈ H₀e<sup>−bP</sup>). Материалын тоо — сургалтын.</p>",
    safety: "Зуухны хаалгыг 200 °C-аас доош хөрсний дараа нээ; халуун дээжийг урт хавчуур, халуунд тэсвэртэй бээлий, нүүрний хамгаалалттайгаар барь. Усанд дүрэхэд уур, хагархай үсэрнэ — хамгаалах шил, " +
      "дэлгэц хэрэглэ. Виккерсийн алмазан индентортой болгоомжтой; хагарсан керамикийн ирмэг хурц. Буцалж буй усны аягыг бариулаар нь зөө.",
    steps: ["Материал, температураа сонгож дээжийг «Шатаах»", "«Агшилт, Архимед»: уртыг хэмжиж буцалгаад D, W, S жинлэ — 4+ температураар шатаалтын муруй байгуул",
      "«Виккерс»: керамик ба ганд хээ үүсгэж d, 2c-г хэмжин HV, K_IC тооцоол",
      "«Дулааны цохилт»: ΔT-г өсгөж усанд дүрээд нугалж үлдэгдэл бат бэхийг хэмжин ΔT_c-г ол; гантай харьцуул", "«Дүгнэлт» — оноо, лавлах утгатай харьцуулалт"],
    params: [
      { k: "tk", n: "Хэсэг", opts: [["fire", "Шатаалт, агшилт, сүвэрхэг чанар"], ["hv", "Хатуулаг ба хэврэг чанар (Виккерс)"], ["ts", "Дулааны цохилт"]], v: "fire" },
      { k: "mt", n: "Материал", opts: MK.map((k) => [k, MAT[k].n]), v: "porc" },
      { k: "Tf", n: "Шатаалтын температур", u: "°C", min: 900, max: 1750, step: 10, v: 1150 },
      { k: "F", n: "Виккерсийн ачаалал", opts: [[9.807, "HV1 (9.8 Н)"], [49.03, "HV5 (49 Н)"], [98.07, "HV10 (98 Н)"], [196.1, "HV20 (196 Н)"]], v: 98.07 },
      { k: "dT", n: "Дүрэх температурын зөрүү ΔT", u: "°C", min: 50, max: 600, step: 25, v: 150 },
    ],
    actions: [{ k: "fire", n: "Шатаах", icon: "zap", pri: true }, { k: "arch", n: "Агшилт, Архимед (D, W, S)", icon: "rec" }, { k: "hv", n: "Виккерсийн хээ хэмжих", icon: "rec" }, {
      k: "ts", n: "Халааж усанд дүрэх → нугалах", icon: "drop" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Шатаалтын температур, °C", y: "%", type: "both", series: [{ n: "Шугаман агшилт", c: "#2563eb" }, { n: "Ус шингээлт WA", c: "#dc2626" }] },
    cols: ["Сорил", "Материал", "Нөхцөл", "Хэмжсэн", "Тооцоо"],
    view: { pos: VIEW.fire[0], target: VIEW.fire[1] },
    reset() { seed = newSeed(); nm = 0; specs = {}; recF = []; recH = []; recS = []; job = null; kilnT = 20; lastHv = lastTs = lastF = null; mv.visible = halfM.visible = false; ov.show(false); bub.set(0); steam.set(0);
      X.clearRows(); X.result(null); trayVis(); setChart(); dirtyS = true; },
    onParam(k) {
      if (k === "tk") { X.view(...VIEW[P.tk]); setChart(); return; }
      if (k === "mt") { if (P.tk === "fire") plotF(); dirtyS = true; return; }
      if (k === "Tf") ensure("fire"); if (k === "F") { ensure("hv"); dirtyS = true; } if (k === "dT") ensure("ts");
    },
    onAction(k) {
      if (k === "chk") return summary();
      if (k === "fire") { ensure("fire"); if (job) return X.note("Өмнөх үйлдэл дуусаагүй байна", true); if (MAT[P.mt].metal) { X.note("Металлыг шатаахгүй — ган дээж бэлэн (сүвгүй, ρ = 7.85 г/см³)"); return; }
        job = { k: "fire", t: 0, dur: 4.5, mt: P.mt, Tf: +P.Tf, dT: 0 }; return; }
      const dur = { arch: 2.2, hv: 1.8, ts: 3.0 }[k]; if (!dur) return;
      ensure(k === "arch" ? "fire" : k); const s = needSpec(); if (s) job = { k, t: 0, dur, mt: s.mt, Tf: s.T, dT: +P.dT };
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      let kT = 20;
      if (job) {
        job.t += dt; const t = job.t, js = { mt: job.mt, T: job.Tf };
        if (job.k === "fire") { kT = t < 2 ? 20 + (job.Tf - 20) * t / 2 : t < 3 ? job.Tf : Math.max(20, job.Tf - (job.Tf - 150) * (t - 3) / 1.5); kilnT = kT; dirtyS = true;
          setBar(KX, 0.6, KZ + 0.35, kT, 0, js); }
        else if (job.k === "arch") { const f = t / job.dur; bub.set(f < 0.55 ? 1 : 0); if (f < 0.55) setBar(AXb, 0.3 + 0.01 * Math.sin(t * 6), 0.55, 20, 0.3, js); else setBar(AXw, 0.72, 0.05, 20, 0.3, js); }
        else if (job.k === "hv") { const f = t / job.dur; ind.position.set(VX, 0.71 + (f < 0.35 ? 1 - f / 0.35 : f < 0.7 ? 0 : (f - 0.7) / 0.3) * 0.55, VZ); setBar(VX, 0.58, VZ, 20, 0, js); }
        else if (job.k === "ts") { const f = t / job.dur, q = props(js.mt, js.T), hot = 20 + job.dT;
          qglM.emissive.copy(X.col(glowHex(hot))); qglM.emissiveIntensity = f < 0.35 && hot > 450 ? 1 : 0;
          if (f < 0.35) setBar(QF, 0.48, -0.35, f > 0.1 ? hot : 20, 0, js); else if (f < 0.6) { setBar(QB, 0.35 - (f - 0.35) * 0.6, 0.7, 20, 0, js); steam.set(1); } else { steam.set(0.2);
            setBar(QR, 0.19, -0.25, 20, 0, js); nose.position.set(QR, 0.42 - Math.min(1, (f - 0.6) / 0.35) * 0.17, -0.4); }
          if (f > 0.95 && !MAT[js.mt].metal && job.dT >= q.dTc) { halfM.visible = true; halfM.scale.copy(mv.scale).multiply(_v.set(0.5, 1, 1)); mv.scale.x *= 0.5;
            mv.position.x -= mv.scale.x / 2 + 0.01; halfM.position.copy(mv.position); halfM.position.x += mv.scale.x + 0.02; halfM.rotation.z = -0.25; } }
        if (job.t >= job.dur) { const k2 = job.k, jb = job; job = null; mv.visible = halfM.visible = false; bub.set(0); steam.set(0); qglM.emissiveIntensity = 0; ind.position.set(VX, 1.23, VZ);
          nose.position.set(QR, 0.42, -0.4);
          if (k2 === "fire") { specs[jb.mt] = jb.Tf; kilnT = 20; dirtyS = true; X.step(0); X.note(`${MAT[jb.mt].sh} ${jb.Tf} °C-т шатаагдлаа — «Агшилт, Архимед»-аар хэмж`); }
          else if (k2 === "arch") doArch(js); else if (k2 === "hv") doHv(js); else if (k2 === "ts") doTs({ ...js, dT: jb.dT }); }
      }
      glowM.emissive.copy(X.col(glowHex(kilnT))); glowM.emissiveIntensity = kilnT > 450 ? 1.3 : 0;
      if (g8(dt)) screens();
    },
    read() {
      const spec = sp(), q = spec ? props(spec.mt, spec.T) : null, m = MAT[P.mt], sp0 = spec ? MAT[spec.mt].sh + (MAT[spec.mt].metal ? "" : ` · ${spec.T} °C`) : "шатаагаагүй";
      if (P.tk === "hv") { const h = lastHv; return [["Дээж", sp0], ["Ачаалал F", nf(+P.F, 1), "Н"], ["Диагональ d", h ? nf(h.d, 1) : "—", "мкм"], ["HV", h ? nf(h.hv, 2) : "—", "ГПа"], ["Ан цав 2c",
        h && h.c ? nf(2 * h.c, 0) : "—", "мкм"],
        ["K_IC", h && Number.isFinite(h.K) ? nf(h.K, 2) : "—", "МПа·м½"], ["Хэврэг чанар H/K_IC", h && Number.isFinite(h.K) ? nf(h.hv / h.K, 2) : "—", "мкм⁻½"]]; }
      if (P.tk === "ts") { const L2 = recS.filter((r) => r.mt === P.mt), t = lastTs;
        return [["Дээж", sp0], ["ΔT", String(P.dT), "°C"], ["Сүүлийн σ_r", t ? nf(t.sr, 0) : "—", "МПа"], ["σ₀ (цохилтгүй)", q ? nf(q.sf, 0) : "—", "МПа"], ["Энэ материалын хэмжилт", String(L2.length)],
          ["R = σ(1−ν)/(Eα)", m.metal ? "уян хатан" : nf(m.sf * (1 - m.nu) / (m.E * 1e3 * m.a * 1e-6), 0), m.metal ? "" : "°C"]]; }
      const r = recF.slice().reverse().find((x) => x.mt === P.mt) || null, st = !spec || MAT[spec.mt].metal ? "—" : q.def ? "хэт шатсан" : q.po > 0.02 ? "дутуу шигтгэрсэн (сүвэрхэг)" : "шигтгэрсэн";
      return [["Материал", m.sh], ["Зуухны T", nf(kilnT, 0), "°C"], ["Дээж", sp0], ["Төлөв", st], ["Агшилт", r ? nf(r.sh, 1) : "—", "%"], ["Ус шингээлт WA", r ? nf(r.wa, 2) : "—", "%"],
        ["Ил сүвэрхэг P", r ? nf(r.pa, 1) : "—", "%"], ["Эзлэхүүн нягт B", r ? nf(r.b, 2) : "—", "г/см³"]];
    },
    busy: () => !!job,
    snap: () => ({ tk: P.tk, seed, nm, specs: { ...specs }, recF: recF.slice(-40), recH: recH.slice(-30), recS: recS.slice(-40), kilnT: +kilnT.toFixed(2),
      job: job ? { k: job.k, t: +job.t.toFixed(3), dur: job.dur, mt: job.mt, Tf: job.Tf, dT: job.dT } : null, lh: lastHv ? { ...lastHv, K: Number.isFinite(lastHv.K) ? lastHv.K : null } : null, lt: lastTs, lf: lastF }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = (num(s.seed, 1, 4294967295, seed) >>> 0) || 1; nm = Math.round(num(s.nm, 0, 1e6, 0)); kilnT = num(s.kilnT, 0, 2000, 20);
      specs = {}; if (s.specs && typeof s.specs === "object") for (const k of MK) if (!MAT[k].metal && s.specs[k] != null) specs[k] = Math.round(num(s.specs[k], 900, 1750, 1150));
      recF = arr(s.recF, 40).filter((r) => r && typeof r === "object").map((r) => ({ mt: oneOf(r.mt, MK, "porc"), T: num(r.T, 0, 1750, 1150), sh: num(r.sh, -50, 60, 0), wa: num(r.wa, -5, 60, 0),
        pa: num(r.pa, -5, 80, 0), b: num(r.b, 0, 10, 2), def: r.def === true }));
      recH = arr(s.recH, 30).filter((r) => r && typeof r === "object").map((r) => ({ mt: oneOf(r.mt, MK, "porc"), T: num(r.T, 0, 1750, 0), F: num(r.F, 1, 300, 98), hv: num(r.hv, 0, 50, 0),
        K: r.K == null ? null : num(r.K, 0, 200, 0), c: num(r.c, 0, 5000, 0), d: num(r.d, 0, 5000, 0) }));
      recS = arr(s.recS, 40).filter((r) => r && typeof r === "object").map((r) => ({ mt: oneOf(r.mt, MK, "porc"), dT: num(r.dT, 0, 700, 0), sr: num(r.sr, 0, 2000, 0), r: num(r.r, 0, 2, 0) }));
      const j = s.job && typeof s.job === "object" ? s.job : null;
      job = j ? { k: oneOf(j.k, ["fire", "arch", "hv", "ts"], "fire"), t: num(j.t, 0, 10, 0), dur: num(j.dur, 0.5, 10, 2), mt: oneOf(j.mt, MK, "porc"), Tf: num(j.Tf, 0, 1750, 1150), dT: num(j.dT, 0, 700, 0) } : null;
      const h = s.lh && typeof s.lh === "object" ? s.lh : null;
      lastHv = h ? { mt: oneOf(h.mt, MK, "porc"), d: num(h.d, 0, 5000, 0), c: num(h.c, 0, 5000, 0), hv: num(h.hv, 0, 50, 0), K: h.K == null ? NaN : num(h.K, 0, 200, 0), pt: num(h.pt, 0, 1, 0) } : null;
      lastTs = s.lt && typeof s.lt === "object" ? { F: num(s.lt.F, 0, 1e5, 0), sr: num(s.lt.sr, 0, 2000, 0) } : null; lastF = s.lf && typeof s.lf === "object" ? { S: num(s.lf.S, -100, 1000, 0) } : null;
      const tk = oneOf(s.tk, Object.keys(VIEW), P.tk); if (tk !== P.tk) { X.setParam("tk", tk); X.view(...VIEW[tk]); } ov.show(false); if (lastHv) drawIndent(); trayVis(); setChart(); dirtyS = true;
    },
    dispose() {},
  };
  ind.position.set(VX, 1.23, VZ); nose.position.set(QR, 0.42, -0.4);
  return I;
};

/* ======================= glass — шилний оптик: Снелл, бүрэн дотоод ойлт, призм ба Аббе, шилэн утас, өнгөт шил, аморф тор ======================= */
const g3 = (x, m, s1, s2) => { const t = (x - m) / (x < m ? s1 : s2); return Math.exp(-0.5 * t * t); };
const cieX = (l) => 1.056 * g3(l, 599.8, 37.9, 31.0) + 0.362 * g3(l, 442.0, 16.0, 26.7) - 0.065 * g3(l, 501.1, 20.4, 26.2);
const cieY = (l) => 0.821 * g3(l, 568.8, 46.9, 40.5) + 0.286 * g3(l, 530.9, 16.3, 31.1);
const cieZ = (l) => 1.217 * g3(l, 437.0, 11.8, 36.0) + 0.681 * g3(l, 459.0, 26.0, 13.8);
// нэвтрүүлэлтийн спектр T(λ) → харагдах өнгө (тэнцүү энергийн гэрэл, цагааныг цагаан болгож нормчилно)
function specHex(Tf) {
  let x = 0, y = 0, z = 0, xw = 0, yw = 0, zw = 0;
  for (let l = 380; l <= 780; l += 5) { const t = Tf(l), a = cieX(l), b = cieY(l), c = cieZ(l); x += t * a; y += t * b; z += t * c; xw += a; yw += b; zw += c; }
  const lin = (X, Y, Z) => [3.2406 * X - 1.5372 * Y - 0.4986 * Z, -0.9689 * X + 1.8758 * Y + 0.0415 * Z, 0.0557 * X - 0.2040 * Y + 1.0570 * Z];
  const w = lin(xw / yw, 1, zw / yw), c = lin(x / yw, y / yw, z / yw), gm = (v) => v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
  return rgb2hex(...c.map((v, i) => 255 * gm(clamp(v / w[i], 0, 1))));
}
M.glass = (X) => {
  const P = X.p, low = LOW(), LC = 656.3, LD = 587.6, LF = 486.1, APX = 60;
  // n_d, Аббегийн тоо V_d — бөөрөнхийлсөн лавлах утга (шилний ерөнхий төрөл)
  const GL = {
    fs: { n: "Кварцын шил (SiO₂ 100 %)", sh: "Кварц", nd: 1.4585, V: 67.8, mod: 0, mc: "#a855f7", mn: "" },
    sl: { n: "Натри-шохойн (цонхны) шил", sh: "Натри-шохой", nd: 1.5230, V: 58.6, mod: 10, mc: "#a855f7", mn: "Na⁺, Ca²⁺" },
    bs: { n: "Боросиликат титэм шил", sh: "Боросиликат", nd: 1.5168, V: 64.2, mod: 6, mc: "#f97316", mn: "B³⁺, Na⁺" },
    lf: { n: "Хөнгөн флинт (PbO-той)", sh: "Хөнгөн флинт", nd: 1.6200, V: 36.4, mod: 9, mc: "#334155", mn: "Pb²⁺" },
    hf: { n: "Хүнд флинт (их PbO)", sh: "Хүнд флинт", nd: 1.7847, V: 25.8, mod: 14, mc: "#334155", mn: "Pb²⁺" },
    unk: { n: "Үл мэдэгдэх дээж (таних)", sh: "Үл мэдэгдэх" },
  };
  const GK = ["fs", "sl", "bs", "lf", "hf"];
  const FIB = { tel: { n: "Кварц, Ge-хольцтой гол (холбооны)", n1: 1.4628, n2: 1.4585 }, pcs: { n: "Кварц гол / полимер бүрхүүл", n1: 1.4585, n2: 1.405 }, hna: {
    n: "Флинт гол / титэм бүрхүүл (гэрэлтүүлгийн)", n1: 1.620, n2: 1.5168 } };
  // шингээлтийн зурвас [λ, өргөн, хүч] (сургалтын загвар)
  const DOP = {
    co: { n: "Co²⁺ — кобальт (хөх)", b: [[535, 20, 0.8], [592, 22, 1.0], [645, 24, 0.9]] }, cu: { n: "Cu²⁺ — зэс (цайвар хөх-ногоон)", b: [[790, 140, 1.0]] },
    cr: { n: "Cr³⁺ — хром (ногоон)", b: [[450, 40, 0.7], [650, 50, 0.8]] }, fe: { n: "Fe²⁺/Fe³⁺ — төмөр (лонхны ногоон)", b: [[1050, 260, 1.0], [380, 18, 0.6]] },
    mn: { n: "Mn³⁺ — манган (ягаан)", b: [[500, 55, 0.9]] }, au: { n: "Au коллоид — алт (бадмаараг улаан)", b: [[530, 42, 1.2]] }, cds: { n: "CdS·CdSe — улбар шар шүүлтүүр", edge: 575 },
  };
  const SX = -5.2, PX = -1.6, FX = 2.0, CX = 5.8, BY = 1.0, NX = -3.4, NZ = -2.4;
  const VIEW = { snell: [[SX + 0.2, 3.9, 4.0], [SX, 0.9, 0.2]], prism: [[PX + 0.3, 3.5, 3.6], [PX + 0.4, 0.9, 0]], fiber: [[FX, 3.3, 5.4], [FX, 1.5, 0]], color: [[CX - 0.4, 2.5, 3.9], [CX - 0.2, 1.0, 0]] };
  let seed = newSeed(), nm = 0, unk = "lf", recN = [], recP = [], recB = [], recC = [], nvRes = null, prevSp = [];
  const gk = () => P.gl === "unk" ? unk : P.gl;
  const cau = (k) => { const g = GL[k], dn = (g.nd - 1) / g.V, B = dn / (1 / LF ** 2 - 1 / LC ** 2), A = g.nd - B / LD ** 2; return (l) => A + B / (l * l); };
  const nOf = (l) => cau(gk())(l);
  const fres = (n1, n2, ti) => { const s = n1 / n2 * Math.sin(ti); if (s >= 1) return 1; const tt = Math.asin(s), ci = Math.cos(ti), ct = Math.cos(tt), rs = (n1 * ci - n2 * ct) / (n1 * ci + n2 * ct),
    rp = (n2 * ci - n1 * ct) / (n2 * ci + n1 * ct); return (rs * rs + rp * rp) / 2; };

  /* ---- 3D: Снеллийн тавцан ---- */
  X.add(X.cyl(0.12, 0.16, 0.8, "#475569", { m: 0.4 }), SX, 0, 0); X.add(X.cyl(0.6, 0.7, 0.06, "#334155"), SX, 0, 0);
  const deg = canvasMat(X, 512, 512, { basic: true }); { const c = deg.ctx; c.fillStyle = "#f8fafc"; c.fillRect(0, 0, 512, 512); c.translate(256, 256);
    for (let a = 0; a < 360; a += 5) { const r0 = a % 30 === 0 ? 206 : a % 10 === 0 ? 220 : 230, t = a * D2R; c.strokeStyle = "#0f172a"; c.lineWidth = a % 10 ? 1 : 2; c.beginPath();
      c.moveTo(Math.sin(t) * r0, -Math.cos(t) * r0); c.lineTo(Math.sin(t) * 246, -Math.cos(t) * 246); c.stroke();
      if (a % 30 === 0) { const v = a <= 90 ? a : a <= 180 ? 180 - a : a <= 270 ? a - 180 : 360 - a; txt(c, String(v), Math.sin(t) * 186, -Math.cos(t) * 186, { f: F(20, 800), a: "center" }); } }
    c.strokeStyle = "#dc2626"; c.setLineDash([8, 6]); c.lineWidth = 2; c.beginPath(); c.moveTo(0, -250); c.lineTo(0, 250); c.stroke(); c.setLineDash([]);
      txt(c, "нормаль", 6, -150, { f: F(16, 700), c: "#dc2626" }); deg.tex.needsUpdate = true; }
  const disk = new T.Mesh(new T.CircleGeometry(1.25, 64), deg.mat); disk.rotation.x = -Math.PI / 2; disk.position.set(SX, 0.866, 0); X.g.add(disk);
  X.add(X.cyl(1.28, 1.28, 0.06, "#1f2937", { r: 0.6 }), SX, 0.8, 0); X.tag(disk, "Өнцөг хэмжих эргэдэг тавцан (0.5°)");
  const gmat = own(X, "#dbeafe", { op: 0.42, r: 0.05 }); gmat.side = T.DoubleSide;
  const blk = new T.Mesh(new T.CylinderGeometry(0.8, 0.8, 0.25, 40, 1, false, 0, Math.PI), gmat); blk.rotation.y = -Math.PI / 2; blk.position.set(SX, 0.86 + 0.125, 0); X.g.add(blk);
    X.tag(blk, "Хагас дугуй шилэн блок (R = 8 см)");
  const lasG = new T.Group(); X.g.add(lasG); const las = X.box(0.5, 0.14, 0.14, "#111827", { r: 0.4 }); las.position.set(-0.25, -0.07, 0); lasG.add(las); X.tag(las, "Лазер (сонгосон λ)");
  const BEAM = new T.CylinderGeometry(1, 1, 1, 8, 1, true), bmat = () => new T.MeshBasicMaterial({ color: X.col("#ff2d2d"), transparent: true, opacity: 0.9, blending: T.AdditiveBlending,
    depthWrite: false, toneMapped: false });
  const bI = new T.Mesh(BEAM, bmat()), bR = new T.Mesh(BEAM, bmat()), bT = new T.Mesh(BEAM, bmat()); X.g.add(bI, bR, bT);
  /* ---- 3D: призмын спектрометр ---- */
  X.add(X.cyl(0.15, 0.2, 0.84, "#475569", { m: 0.4 }), PX, 0, 0); X.add(X.cyl(0.7, 0.75, 0.08, "#1f2937", { r: 0.6 }), PX, 0.82, 0);
  const prism = new T.Mesh(new T.CylinderGeometry(0.42, 0.42, 0.4, 3), own(X, "#e0f2fe", { op: 0.5, r: 0.05 })); prism.position.set(PX, 0.9 + 0.2, 0); X.g.add(prism); X.tag(prism, "Тэгш талт призм (A = 60°)");
  const colim = X.cyl(0.07, 0.07, 1.3, "#334155", { m: 0.5 }); colim.rotation.z = -Math.PI / 2; colim.position.set(PX - 2.0, BY, 0); X.g.add(colim); X.tag(colim, "Коллиматор — H₂/He хийн гэрэлтүүлэгч (C, d, F шугам)");
  X.add(X.box(0.3, 0.4, 0.3, "#0f172a"), PX - 2.2, 0.6, 0);
  const tel = new T.Group(); tel.position.set(PX, BY, 0); X.g.add(tel); const tt = X.cyl(0.08, 0.08, 0.9, "#64748b", { m: 0.5 }); tt.rotation.z = -Math.PI / 2; tt.position.x = 0.95; tel.add(tt);
  const tarm = X.box(1.0, 0.03, 0.06, "#94a3b8", { m: 0.6 }); tarm.position.set(0.5, -0.12, 0); tel.add(tarm); X.tag(tt, "Дуран (сонгосон шугам дээр тохируулна)");
  const LS = [405, 450, LF, 530, LD, 620, LC], fan = LS.map((l) => { const m = new T.Mesh(BEAM, bmat()); m.material.color.copy(X.col(wl2hex(l))); X.g.add(m); return m;
    }), bW = new T.Mesh(BEAM, bmat()); bW.material.color.copy(X.col("#ffffff")); X.g.add(bW);
  /* ---- 3D: шилэн утас ---- */
  X.add(X.box(0.5, 0.25, 0.3, "#111827"), FX - 2.75, 0.88, 0.5); X.add(X.box(5.4, 0.05, 0.6, "#cbd5e1", { r: 0.7 }), FX, 0.82, 0.5);
  const fib = X.add(X.tube([[FX - 2.45, 1.0, 0.5], [FX - 1.2, 1.0, 0.5], [FX + 1.2, 1.0, 0.5], [FX + 2.2, 1.0, 0.5]], 0.025, "#fbbf24", { r: 0.3 }), 0, 0, 0); X.tag(fib, "Шилэн утас (гол + бүрхүүл + хамгаалалт)");
  const mand = X.cyl(0.1, 0.1, 0.4, "#64748b", { m: 0.5 }); mand.position.set(FX, 0.85, 0.5); X.g.add(mand); X.tag(mand, "Нугалааны цилиндр (радиус R_b)");
  let torus = new T.Mesh(new T.TorusGeometry(0.15, 0.022, 8, 40), own(X, "#fbbf24", { r: 0.3 })); torus.rotation.x = Math.PI / 2; torus.position.set(FX, 1.0, 0.5); X.g.add(torus);
  const pm = X.device({ w: 1.0, h: 0.7, d: 0.7, color: "#e2e8f0", screen: { w: 0.8, h: 0.34, y: 0.45, px: 256 } }); X.add(pm.g, FX + 2.7, 0, 0.3, -0.3); X.tag(pm.g, "Оптик чадлын хэмжигч (дБм)");
  const inset = new T.Group(); inset.position.set(FX - 1.7, 2.15, -0.2); X.g.add(inset);
  const clad = X.cyl(0.32, 0.32, 3.4, own(X, "#cffafe", { op: 0.22 }), { seg: 24 }); clad.rotation.z = -Math.PI / 2; inset.add(clad);
  const core = X.cyl(0.13, 0.13, 3.4, own(X, "#7dd3fc", { op: 0.35 }), { seg: 24 }); core.rotation.z = -Math.PI / 2; inset.add(core);
  X.tag(core, "Томруулсан загвар: гол (n₁) ба бүрхүүл (n₂) — өнцгийг томруулж харуулав");
  const ray = imesh(X, BEAM, new T.MeshBasicMaterial({ color: X.col("#ef4444"), toneMapped: false }), 24, inset);
  X.label("Шилэн утас — томруулсан зүсэлт", [FX, 2.65, -0.2]);
  /* ---- 3D: өнгөт шил ба спектрофотометр ---- */
  X.add(X.cyl(0.14, 0.14, 0.3, "#1f2937"), CX - 1.8, 0.8, 0); const lamp = X.sphere(0.12, "#fff7d6", { e: "#fff3b0", ei: 1.4 }); lamp.position.set(CX - 1.8, BY, 0); X.g.add(lamp);
    X.tag(lamp, "Цагаан гэрлийн эх үүсвэр (галоген)");
  X.add(X.box(3.0, 0.04, 0.5, "#cbd5e1", { r: 0.7 }), CX - 0.5, 0.78, 0);
  const cpm = own(X, "#2563eb", { op: 0.75, r: 0.05 }), cpl = new T.Mesh(new T.BoxGeometry(1, 1, 1), cpm); cpl.position.set(CX - 0.6, BY, 0); X.g.add(cpl); X.tag(cpl, "Өнгөт шилэн хавтан");
  X.add(X.box(0.06, 1.3, 1.1, "#f8fafc", { r: 0.9 }), CX + 1.0, 0.35, 0);
  const spot = new T.Mesh(new T.CircleGeometry(0.16, 32), basic(X, "#2563eb", 1)); spot.rotation.y = -Math.PI / 2; spot.position.set(CX + 0.965, BY, 0); X.g.add(spot); X.tag(spot, "Дэлгэц дээрх нэвтэрсэн гэрлийн өнгө");
  const bL1 = new T.Mesh(BEAM, bmat()), bL2 = new T.Mesh(BEAM, bmat()); bL1.material.color.copy(X.col("#fff7d6")); X.g.add(bL1, bL2); beam(bL1, [CX - 1.7, BY, 0], [CX - 0.6, BY, 0], 0.05);
  const sp = X.device({ w: 1.7, h: 0.8, d: 1.1, color: "#e2e8f0", label: "Спектрофотометр", screen: { w: 1.3, h: 0.5, y: 0.5, px: 384 } }); X.add(sp.g, CX, 0, -1.4); X.tag(sp.g, "Спектрофотометр 380–780 нм");
  /* ---- 3D: аморф тор (Захариасен) ---- */
  X.add(X.cyl(0.6, 0.7, 0.18, "#334155"), NX, 0, NZ); const net = new T.Group(); net.position.set(NX, 1.25, NZ); X.g.add(net);
  const NSI = low ? 22 : 36, sim = imesh(X, new T.SphereGeometry(1, 12, 8), own(X, "#ffffff", { r: 0.4 }), NSI * 3 + 16, net, "#ffffff"), bim = imesh(X, BEAM, own(X, "#cbd5e1", { r: 0.5 }), NSI * 4, net);
  X.tag(sim, "Шилний аморф тор: Si (саарал), O (улаан), өөрчлөгч ион (ягаан/улбар/хар)"); X.label("Шилний аморф тор", [NX, 2.25, NZ]);
  function buildNet() {
    const R = rng((seed ^ 0x2545F491) >>> 0), g = GL[gk()], si = [], cS = X.col("#94a3b8"), cO = X.col("#ef4444"), cM = X.col(g.mc || "#a855f7"); let k = 0, kb = 0;
    for (let tr = 0; tr < 3000 && si.length < NSI; tr++) { const p = [(R() - 0.5) * 1.3, (R() - 0.5) * 1.3, (R() - 0.5) * 1.3];
      if (si.every((q) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2 > 0.07)) si.push(p); }
    const used = new Set(), nb = g.mod >= 10 ? 3 : 4;
    si.forEach((p) => { put(sim, k, p[0], p[1], p[2], 0.06); sim.setColorAt(k++, cS); });
    si.forEach((p, i) => { const d = si.map((q, j) => [j, (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2]).filter((v) => v[0] !== i).sort((a, b) => a[1] - b[1]).slice(0, nb);
      for (const [j] of d) { const key = Math.min(i, j) + "_" + Math.max(i, j); if (used.has(key) || kb >= NSI * 4 - 1 || k >= NSI * 3) continue; used.add(key);
        const q = si[j], o = [(p[0] + q[0]) / 2 + (R() - 0.5) * 0.06, (p[1] + q[1]) / 2 + (R() - 0.5) * 0.06, (p[2] + q[2]) / 2];
        put(sim, k, o[0], o[1], o[2], 0.045); sim.setColorAt(k++, cO); seg(bim, kb++, p, o, 0.012); seg(bim, kb++, o, q, 0.012); } });
    for (let i = 0; i < g.mod && k < NSI * 3 + 16; i++) { put(sim, k, (R() - 0.5) * 1.2, (R() - 0.5) * 1.2, (R() - 0.5) * 1.2, 0.075); sim.setColorAt(k++, cM); }
    for (; k < NSI * 3 + 16; k++) hide(sim, k); for (; kb < NSI * 4; kb++) hide(bim, kb); U(sim); U(bim);
  }

  /* ---- тооцоо ба харагдац ---- */
  const lam = () => +P.lam;
  function snellState() {
    const n = nOf(lam()), t1 = +P.ang * D2R;
    if (P.side === "in") { const t2 = Math.asin(Math.sin(t1) / n); return { n, t1, t2, tir: false, R: fres(1, n, t1), glassA: t2, airA: t1 }; }
    const s = n * Math.sin(t1); return s >= 1 ? { n, t1, t2: NaN, tir: true, R: 1, glassA: t1, airA: NaN } : { n, t1, t2: Math.asin(s), tir: false, R: fres(n, 1, t1), glassA: t1, airA: Math.asin(s) };
  }
  function visSnell() {
    const st = snellState(), C = [SX, 0.86 + 0.12, 0], L1 = 1.15, col = X.col(wl2hex(lam())), sgn = P.side === "in" ? -1 : 1;
    for (const b of [bI, bR, bT]) b.material.color.copy(col);
    const S = [SX - L1 * Math.sin(st.t1), C[1], sgn * L1 * Math.cos(st.t1)]; beam(bI, S, C, 0.014);
    lasG.position.set(...S); lasG.rotation.set(0, Math.atan2(-(C[2] - S[2]), C[0] - S[0]), 0);
    beam(bR, C, [SX + L1 * Math.sin(st.t1), C[1], sgn * L1 * Math.cos(st.t1)], 0.012); bR.material.opacity = clamp(0.15 + st.R * 1.6, 0.15, 0.95);
    bT.visible = !st.tir; if (!st.tir) { beam(bT, C, [SX + 1.2 * Math.sin(st.t2), C[1], -sgn * 1.2 * Math.cos(st.t2)], 0.014); bT.material.opacity = 0.9 * (1 - st.R); }
  }
  function prismDev(n, t1) { const A = APX * D2R, a = Math.asin(Math.sin(t1) / n), b = A - a, s = n * Math.sin(b); return s >= 1 ? NaN : t1 + Math.asin(s) - A; }
  function visPrism() {
    const t1 = +P.pang * D2R, C = [PX, BY, 0], f = cau(gk()); prism.rotation.y = t1 - 30 * D2R;
    beam(bW, [PX - 0.72, BY, 0], C, 0.02);
    LS.forEach((l, i) => { const d = prismDev(f(l), t1); fan[i].visible = Number.isFinite(d); if (Number.isFinite(d)) beam(fan[i], C, [PX + 1.9 * Math.cos(d), BY, -1.9 * Math.sin(d)], 0.012); });
    const dl = prismDev(f(+P.ln), t1); tel.rotation.y = Number.isFinite(dl) ? dl : 0;
  }
  const fibS = () => { const F2 = FIB[P.fib], NA = Math.sqrt(F2.n1 ** 2 - F2.n2 ** 2), ta = Math.asin(Math.min(1, NA)), th = +P.inA * D2R, ti = Math.asin(Math.sin(th) / F2.n1),
    phi = Math.PI / 2 - ti, pc = Math.asin(F2.n2 / F2.n1);
    const cpl = sig((ta - th) / (0.6 * D2R)), bend = 30 * Math.exp(-(+P.rb) * NA * NA * 23.6), Pd = 10 * Math.log10(Math.max(1e-7, 0.96 * cpl)) - 0.3 - bend;
    return { F2, NA, ta, th, ti, phi, pc, ok: phi >= pc, bend, Pd }; };
  let rbShown = -1;
  function visFiber() {
    const s = fibS(), rc = 0.13, tv = Math.atan(Math.tan(s.ti) * 7); let x = 0, y = 0, dir = 1, k = 0; const r2 = (a, b) => [a, b, 0];
    if (tv < 1e-3) { seg(ray, k++, r2(0, 0), r2(3.4, 0), 0.012); }
    else while (x < 3.4 && k < 23) { const dx = (rc - dir * y) / Math.tan(tv), nx = Math.min(3.4, x + dx), ny = y + dir * (nx - x) * Math.tan(tv);
      seg(ray, k++, r2(x, y), r2(nx, ny), 0.012); x = nx; y = ny; if (x >= 3.4) break;
      if (!s.ok) { const ex = x + 0.5, ey = y + dir * 0.4; seg(ray, k++, r2(x, y), r2(ex, ey), 0.01); break; } dir = -dir; }
    for (; k < 24; k++) hide(ray, k); U(ray);
    if (rbShown !== +P.rb) { rbShown = +P.rb; torus.geometry.dispose(); torus.geometry = new T.TorusGeometry(0.06 + +P.rb * 0.012, 0.022, 8, 40);
      mand.scale.set((0.06 + +P.rb * 0.012) / 0.1 * 0.8, 1, (0.06 + +P.rb * 0.012) / 0.1 * 0.8); }
  }
  const uvA = (l) => 3 * sig((330 - l) / 10);
  const dopA = (k, l) => { const d = DOP[k]; if (d.edge) return 4 * sig((d.edge - l) / 9); let a = 0; for (const [m, w, h] of d.b) a += h * Math.exp(-0.5 * ((l - m) / w) ** 2); return a; };
  const Tl = (l) => 0.92 * 10 ** (-dopA(P.dop, l) * +P.cc * +P.th / 4 - uvA(l));
  const peakA = () => { let lm = 400, am = 0; for (let l = 400; l <= 760; l += 5) { const a = dopA(P.dop, l) * +P.cc * +P.th / 4; if (a > am) { am = a; lm = l; } } return [lm, am]; };
  const spec = () => { const out = []; for (let l = 380; l <= 780; l += 10) out.push([l, +(100 * Tl(l)).toFixed(2)]); return out; };
  let colHex = "#ffffff";
  function visColor() {
    colHex = specHex((l) => Tl(l)); cpm.color.copy(X.col(colHex)); cpl.scale.set(Math.max(0.01, +P.th / 100), 0.5, 0.45); (spot.material.color).copy(X.col(colHex));
    bL2.material.color.copy(X.col(colHex)); beam(bL2, [CX - 0.6, BY, 0], [CX + 0.96, BY, 0], 0.05);
    sp.scr.set((c, W, H) => { c.strokeStyle = "#334155"; c.strokeRect(20, 12, W - 40, H - 36); const S2 = spec(); c.strokeStyle = "#7dffb2"; c.lineWidth = 3; c.beginPath();
      S2.forEach(([l, t], i) => { const x = 20 + (l - 380) / 400 * (W - 40), y = 12 + (1 - t / 100) * (H - 36); i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke();
      txt(c, "380", 20, H - 12, { f: F(14, 700), c: "#94a3b8" }); txt(c, "780 нм", W - 20, H - 12, { f: F(14, 700), c: "#94a3b8", a: "right" }); txt(c, "T, %", 26, 26, { f: F(14, 700), c: "#94a3b8" }); });
  }
  function visAll() { visSnell(); visPrism(); visFiber(); visColor(); dirtyP = true; }
  let dirtyP = true;
  function drawPm() { const s = fibS(); pm.scr.set([`${nf(s.Pd, 2)} дБм`, `${nf(1000 * 10 ** (s.Pd / 10), 1)} мкВт`]); }

  /* ---- хэмжилт ---- */
  const nz = (sd) => sd * gN(seed, nm++);
  function fitN() { const L2 = recN.filter((r) => r.gl === P.gl && r.lam === lam() && r.ga != null && r.aa != null); if (L2.length < 2) return NaN; let sxy = 0, sxx = 0;
    for (const r of L2) { const x = Math.sin(r.ga * D2R), y = Math.sin(r.aa * D2R); sxy += x * y; sxx += x * x; } return sxx > 0 ? sxy / sxx : NaN; }
  function recSnell() {
    const st = snellState(), rd = (v) => Math.round((v / D2R + nz(0.15)) * 2) / 2, t1 = +P.ang, t2 = st.tir ? null : rd(st.t2);
    const ga = P.side === "in" ? t2 : t1, aa = P.side === "in" ? t1 : t2; recN.push({ gl: P.gl, side: P.side, lam: lam(), t1, t2, ga, aa }); if (recN.length > 40) recN.shift();
    X.row(["Снелл", GL[P.gl].sh, `${P.side === "in" ? "агаар → шил" : "шил → агаар"}, λ = ${lam()} нм`, `θ₁ = ${t1}°, θ₂ = ${t2 == null ? "— (бүрэн ойлт)" : t2 + "°"}`,
      t2 == null ? `бүрэн дотоод ойлт, θ₁ > θc` : `n ≈ ${nf(Math.sin(aa * D2R) / Math.sin(ga * D2R), 3)}`]);
    plotN(); X.step(st.tir ? 1 : 0);
  }
  function recPrism() {
    const f = cau(gk()), t1 = +P.pang * D2R, dv = [LC, LD, LF].map((l) => { const d = prismDev(f(l), t1); return Number.isFinite(d) ? +(d / D2R + nz(0.02)).toFixed(2) : null; });
    if (dv.some((v) => v == null)) { X.note("Хоёр дахь талд бүрэн дотоод ойлт — θ₁-ийг ихэсгэ", true); return; }
    recP.push({ gl: P.gl, a: +P.pang, dC: dv[0], dd: dv[1], dF: dv[2] }); if (recP.length > 60) recP.shift();
    X.row(["Призм", GL[P.gl].sh, `θ₁ = ${P.pang}°`, `δ_C = ${dv[0]}°, δ_d = ${dv[1]}°, δ_F = ${dv[2]}°`, "хамгийн бага δ-г хай"]); plotP(); X.step(2);
  }
  function calcNV() {
    const L2 = recP.filter((r) => r.gl === P.gl); if (L2.length < 3) { X.note("Нэг шилэнд ≥ 3 өнцгөөр хазайлт бүртгэ (хамгийн бага δ-г хүрээл)", true); return; }
    const A = APX * D2R, nOfD = (d) => Math.sin((A + d * D2R) / 2) / Math.sin(A / 2), mn = (k) => Math.min(...L2.map((r) => r[k]));
    const nC = nOfD(mn("dC")), nd = nOfD(mn("dd")), nF = nOfD(mn("dF")), V = (nd - 1) / (nF - nC);
    const id = GK.reduce((b, k) => { const e = ((GL[k].nd - nd) / 0.01) ** 2 + ((GL[k].V - V) / 4) ** 2; return !b || e < b.e ? { k, e } : b; }, null).k;
    const lo = (k) => L2.some((r) => r[k] > mn(k) + 0.05 && r.a < L2.find((q) => q[k] === mn(k)).a) && L2.some((r) => r[k] > mn(k) + 0.05 && r.a > L2.find((q) => q[k] === mn(k)).a);
    nvRes = { gl: P.gl, tr: gk(), nC: +nC.toFixed(5), nd: +nd.toFixed(5), nF: +nF.toFixed(5), V: +V.toFixed(2), id, br: lo("dd") };
    X.row(["Аббе", GL[P.gl].sh, `${L2.length} өнцөг, A = 60°`, `n_C = ${nf(nC, 4)}, n_d = ${nf(nd, 4)}, n_F = ${nf(nF, 4)}`, `V_d = ${nf(V, 1)} → ${GL[id].sh}${P.gl === "unk" ? (id === unk ? " ✓" : " ✗") : ""}`]);
    X.note(`n_d = ${nf(nd, 4)}, V_d = ${nf(V, 1)} — хамгийн ойр: ${GL[id].n}${nvRes.br ? "" : " (δ_min-ийг хоёр талаас нь хүрээлээгүй)"}`, !nvRes.br); X.step(2);
  }
  function recFiber() {
    const s = fibS(), p = +(s.Pd + nz(0.03)).toFixed(2); recB.push({ fib: P.fib, a: +P.inA, rb: +P.rb, p }); if (recB.length > 40) recB.shift();
    X.row(["Шилэн утас", FIB[P.fib].n, `θ = ${P.inA}°, R_b = ${P.rb} мм`, `P = ${nf(p, 2)} дБм`, s.th <= s.ta ? `гол дотор бүрэн ойлт (φ = ${nf(s.phi / D2R, 1)}° ≥ ${nf(s.pc / D2R,
      1)}°)` : "хүлээн авах өнцгөөс гадна — гэрэл бүрхүүлээр алдагдана"]);
    plotB(); X.step(3);
  }
  function recColor() {
    const S2 = spec(), [lm, a0] = peakA(), sat = a0 > 3.5, am = Math.min(3.5, a0) + nz(0.003);
    if (sat) X.note("A > 3.5 — спектрофотометрийн мужаас хэтэрлээ (нимгэн хавтан эсвэл бага агуулга сонго)", true);
    recC.push({ dop: P.dop, th: +P.th, cc: +P.cc, lm, am: +am.toFixed(4), hex: colHex }); if (recC.length > 20) recC.shift();
    prevSp = S2; X.row(["Өнгөт шил", DOP[P.dop].n, `d = ${P.th} мм, c = ${nf(+P.cc, 1)}×`, `A_max = ${nf(am, 3)} (λ = ${lm} нм)`, `өнгө ${colHex}, T(550) = ${nf(100 * Tl(550), 1)} %`]);
    plotC(); X.step(4);
  }

  /* ---- график ---- */
  function plotN() { if (P.tk !== "snell") return; const L2 = recN.filter((r) => r.gl === P.gl && r.lam === lam() && r.ga != null && r.aa != null);
    X.plotSet(0, L2.map((r) => [+Math.sin(r.ga * D2R).toFixed(4), +Math.sin(r.aa * D2R).toFixed(4)])); }
  function plotP() { if (P.tk !== "prism") return; const L2 = recP.filter((r) => r.gl === P.gl).sort((a, b) => a.a - b.a); ["dC", "dd", "dF"].forEach((k, i) => X.plotSet(i, L2.map((r) => [r.a, r[k]]))); }
  function plotB() { if (P.tk !== "fiber") return; Object.keys(FIB).forEach((k, i) => X.plotSet(i, recB.filter((r) => r.fib === k && r.rb === +P.rb).sort((a, b) => a.a - b.a).map((r) => [r.a, r.p]))); }
  function plotC() { if (P.tk !== "color") return; X.plotSet(0, spec()); X.plotSet(1, prevSp); }
  function setChart() {
    X.bars(null);
    if (P.tk === "prism") { X.chartCfg({ x: "Тусгалын өнцөг θ₁, °", y: "Хазайлт δ, °", type: "both", series: [{ n: "C 656 нм", c: "#dc2626" }, { n: "d 588 нм", c: "#ca8a04" }, {
      n: "F 486 нм", c: "#2563eb" }], xr: null, yr: null, lines: [], fit: false, logy: false }); plotP(); return; }
    if (P.tk === "fiber") { X.chartCfg({ x: "Оролтын өнцөг θ, °", y: "Гаралтын чадал, дБм", type: "both", series: Object.keys(FIB).map((k, i) => ({ n: ["Холбооны", "Полимер бүрхүүл",
      "Гэрэлтүүлгийн"][i], c: ["#2563eb", "#16a34a", "#dc2626"][i] })), xr: [0, 40], yr: null, lines: [], fit: false, logy: false }); plotB(); return; }
    if (P.tk === "color") { X.chartCfg({ x: "Долгионы урт λ, нм", y: "Нэвтрүүлэлт T, %", type: "line", series: [{ n: "Одоогийн дээж", c: "#2563eb" }, { n: "Сүүлд бүртгэсэн", c: "#94a3b8" }],
      xr: [380, 780], yr: [0, 100], lines: [], fit: false, logy: false }); plotC(); return; }
    X.chartCfg({ x: "sin θ (шилэнд)", y: "sin θ (агаарт)", type: "scatter", series: [{ n: "хэмжилт", c: "#2563eb" }], xr: [0, 1], yr: [0, 1], lines: [], fit: true, logy: false }); plotN();
  }
  function ensure(tk) { if (P.tk !== tk) { X.setParam("tk", tk); X.view(...VIEW[tk]); setChart(); } }
  function summary() {
    const ref = (k) => GL[k === "unk" ? unk : k], groups = {}; recN.filter((r) => r.side === "in" && r.ga != null).forEach((r) => { (groups[r.gl + "|" + r.lam] ||= []).push(r); });
    let fitOk = null; for (const [key, L2] of Object.entries(groups)) { if (L2.length < 4) continue; let sxy = 0, sxx = 0;
      L2.forEach((r) => { const x = Math.sin(r.ga * D2R), y = Math.sin(r.aa * D2R); sxy += x * y; sxx += x * x; });
      const [gl, l] = key.split("|"), nr = cau(gl === "unk" ? unk : gl)(+l), n = sxy / sxx; if (Math.abs(n / nr - 1) <= 0.01) fitOk = { gl, n, nr, l }; }
    const tir = recN.filter((r) => r.side === "out"),
      tirOk = tir.some((r) => r.t2 == null) && tir.some((a) => a.t2 != null && tir.some((b) => b.t2 == null && b.gl === a.gl && b.lam === a.lam && b.t1 - a.t1 <= 3 && b.t1 > a.t1));
    const nvOk = nvRes && nvRes.br && Math.abs(nvRes.nd - ref(nvRes.gl).nd) <= 0.003, vOk = nvRes && Math.abs(nvRes.V / ref(nvRes.gl).V - 1) <= 0.05 && (nvRes.gl !== "unk" || nvRes.id === nvRes.tr);
    const fOk = Object.keys(FIB).some((k) => { const F2 = FIB[k], ta = Math.asin(Math.sqrt(F2.n1 ** 2 - F2.n2 ** 2)) / D2R, L2 = recB.filter((r) => r.fib === k);
      return L2.some((r) => r.a <= ta && r.a >= ta - 2) && L2.some((r) => r.a > ta && r.a <= ta + 2); });
    const dops = new Set(recC.map((r) => r.dop)), bl = recC.some((a) => recC.some((b) => b.dop === a.dop && b.cc === a.cc && b.th !== a.th && Math.abs((b.am / a.am) / (b.th / a.th) - 1) <= 0.05));
    const sc = score([
      [!!fitOk, 20, `Снелл: ≥ 4 өнцгийн шугаман тохируулгаар n лавлахаас ≤ 1 %${fitOk ? ` (${nf(fitOk.n, 4)} ↔ ${nf(fitOk.nr, 4)}, λ = ${fitOk.l} нм)` : ""}`],
      [tirOk, 15, "Бүрэн дотоод ойлтын критик өнцгийг ≤ 3°-ийн нарийвчлалтай хүрээлсэн"],
      [!!nvOk, 20, `Призм: δ_min-ийг хүрээлж n_d ≤ 0.003 нарийвчлалтай${nvRes ? ` (${nf(nvRes.nd, 4)} ↔ ${nf(ref(nvRes.gl).nd, 4)})` : ""}`],
      [!!vOk, 10, `Аббегийн тоо ≤ 5 %${nvRes ? ` (V_d = ${nf(nvRes.V, 1)} ↔ ${nf(ref(nvRes.gl).V,
        1)})` : ""}${nvRes && nvRes.gl === "unk" ? `, үл мэдэгдэх дээж — ${GL[nvRes.id].sh} ${nvRes.id === nvRes.tr ? "✓" : "✗"}` : ""}`],
      [fOk, 15, "Шилэн утасны хүлээн авах өнцгийг (NA = √(n₁² − n₂²)) ±2°-аар хүрээлсэн"],
      [dops.size >= 2, 10, `≥ 2 өнгөт шилний спектр (${[...dops].map((k) => DOP[k].n.split(" —")[0]).join(", ") || "—"})`],
      [bl, 10, "Бэр–Ламбертын хууль: ижил хольцын A_max зузаантай пропорциональ (≤ 5 %)"],
    ]);
    X.step(5);
    X.result(`<b>Шилэн материал — ${sc.s}/100</b><br>${sc.html}<br><small>Лавлах n_d / V_d: кварц 1.4585/67.8, натри-шохой 1.523/58.6, боросиликат 1.5168/64.2, хөнгөн флинт 1.620/36.4, хүнд флинт ` +
      `1.785/25.8. Өнгөт шилний шингээлтийн зурвас — сургалтын загвар.</small>`);
  }

  const g8 = gate(8);
  const I = {
    title: "Шилний оптик шинж: Снеллийн хууль, бүрэн дотоод ойлт, дисперс, шилэн утас, өнгөт шил",
    goal: "Хагас дугуй шилэн блок дээр <b>Снеллийн хуулиар</b> хугарлын илтгэгчийг тодорхойлж, <b>бүрэн дотоод ойлтын</b> критик өнцгийг олох; призмын <b>хамгийн бага хазайлтаар</b> n_C, n_d, n_F, " +
      "<b>Аббегийн тоог</b> тооцож шилний төрлийг таних; <b>оптик шилэн утасны</b> тоон апертур, нугалааны алдагдлыг хэмжих; <b>өнгөт шилний нэвтрүүлэлтийн спектрийг</b> бүртгэж Бэр–Ламбертын хуулийг " +
      "шалгах; шилний <b>аморф торыг</b> ажиглах.",
    kit: ["Хагас дугуй шилэн блок R = 8 см (5 төрлийн шил + үл мэдэгдэх)", "Лазер 405, 532, 589, 650 нм, өнцгийн эргэдэг тавцан 0.5°",
      "Спектрометр: коллиматор, тэгш талт призм A = 60°, дуран, H₂/He шугам (C 656.3, d 587.6, F 486.1 нм)",
      "Шилэн утас (3 төрөл), нугалааны цилиндр, оптик чадлын хэмжигч", "Өнгөт шилэн хавтан (Co, Cu, Cr, Fe, Mn, Au, CdS·CdSe) 1–10 мм, спектрофотометр 380–780 нм"],
    theory: "<p><b>Снелл:</b> n₁·sinθ₁ = n₂·sinθ₂; агаараас шил рүү sinθ<sub>агаар</sub> = n·sinθ<sub>шил</sub>. Шилнээс агаарт θ > θ<sub>c</sub> = arcsin(1/n) үед <b>бүрэн дотоод ойлт</b>. Френелийн " +
      "ойлт R = (r<sub>s</sub>² + r<sub>p</sub>²)/2 өнцгөөр өснө.</p>" +
      "<p><b>Призм:</b> хамгийн бага хазайлтад n = sin((A + δ<sub>min</sub>)/2)/sin(A/2). <b>Дисперс:</b> n(λ) богино долгионд их (Коши: n ≈ A + B/λ²). Аббегийн тоо V<sub>d</sub> = (n<sub>d</sub> − " +
        "1)/(n<sub>F</sub> − n<sub>C</sub>): титэм шил (крон) V &gt; 50, флинт (PbO-той) V &lt; 50 — их n, их дисперс.</p>" +
      "<p><b>Шилэн утас:</b> гол n₁ &gt; бүрхүүл n₂; тоон апертур NA = sinθ<sub>a</sub> = √(n₁² − n₂²). θ &gt; θ<sub>a</sub> үед гэрэл гол–бүрхүүлийн зааг дээр бүрэн ойхгүй алдагдана. Нугалааны " +
        "алдагдал R<sub>b</sub> багасахад экспоненциал өснө, их NA-тай утас тэсвэртэй (загвар — сургалтын).</p>" +
      "<p><b>Өнгөт шил:</b> шилжилтийн металлын ион (Co²⁺, Cr³⁺, Cu²⁺, Fe²⁺, Mn³⁺) d–d шилжилтээр, алтны коллоид гадаргуун плазмоноор, CdS·CdSe хагас дамжуулагчийн бүсийн ирмэгээр гэрэл шингээнэ. A = " +
        "ε·c·d (Бэр–Ламберт), T = 10<sup>−A</sup>. <b>Аморф бүтэц:</b> SiO₄ тетраэдрүүд оройгоороо холбогдсон эмх цэгцгүй тор (Захариасен); Na⁺, Ca²⁺, Pb²⁺ — торыг тасалж зөөлрөх T, n-г өөрчилнө.</p>",
    safety: "Лазерын туяаг нүд рүү бүү чиглүүл, ойсон туяанаас болгоомжил — 2-р ангиллын лазер, хамгаалах шил. Шилний ирмэг, хагархай хурц — бээлий; шилэн утасны үзүүрийн хэлтэрхийг тусгай саванд хая " +
      "(арьсанд шигдэнэ). Галоген чийдэн халуун. Кадми, хар тугалгатай шилийг хугалж, нунтаглахгүй.",
    steps: ["«Снелл»: агаар → шил чиглэлд 4+ өнцгөөр θ₂-г бүртгэж sinθ-ийн графикаас n-г ол", "Шил → агаар чиглэлд θ₁-ийг өсгөж бүрэн дотоод ойлтын критик өнцгийг хүрээл",
      "«Призм»: θ₁-ийг өөрчилж C, d, F шугамын хазайлтыг бүртгэн δ_min-ийг ол, «n ба V тооцох» — үл мэдэгдэх шилийг тани",
        "«Шилэн утас»: оролтын өнцгийг өсгөж чадлын уналтаас NA-г, нугалааны радиусаас алдагдлыг тодорхойл",
      "«Өнгөт шил»: хольц, зузааныг өөрчилж спектр бүртгэ — Бэр–Ламбертыг шалга", "«Дүгнэлт» — оноо, лавлахтай харьцуулалт"],
    params: [
      { k: "tk", n: "Хэсэг", opts: [["snell", "Снелл, бүрэн дотоод ойлт"], ["prism", "Призмын дисперс, Аббегийн тоо"], ["fiber", "Оптик шилэн утас"], ["color", "Өнгөт шилний спектр"]], v: "snell" },
      { k: "gl", n: "Шил (блок, призм)", opts: Object.keys(GL).map((k) => [k, GL[k].n]), v: "bs" },
      { k: "side", n: "Гэрлийн чиглэл", opts: [["in", "Агаар → шил"], ["out", "Шил → агаар (бүрэн ойлт)"]], v: "in" },
      { k: "ang", n: "Тусгалын өнцөг θ₁ (блок)", u: "°", min: 0, max: 89, step: 0.5, v: 30 },
      { k: "lam", n: "Лазерын долгионы урт", opts: [[650, "650 нм (улаан)"], [589, "589 нм (шар)"], [532, "532 нм (ногоон)"], [405, "405 нм (ягаан)"]], v: 650 },
      { k: "pang", n: "Призмын тусгалын өнцөг θ₁", u: "°", min: 30, max: 80, step: 0.5, v: 50 },
      { k: "ln", n: "Дурангийн шугам", opts: [[LC, "C — 656.3 нм"], [LD, "d — 587.6 нм"], [LF, "F — 486.1 нм"]], v: LD },
      { k: "fib", n: "Шилэн утас", opts: Object.keys(FIB).map((k) => [k, FIB[k].n]), v: "tel" },
      { k: "inA", n: "Оролтын өнцөг θ", u: "°", min: 0, max: 40, step: 0.5, v: 3 },
      { k: "rb", n: "Нугалааны радиус R_b", u: "мм", min: 2, max: 30, step: 1, v: 15 },
      { k: "dop", n: "Өнгөт шилний хольц", opts: Object.keys(DOP).map((k) => [k, DOP[k].n]), v: "co" },
      { k: "th", n: "Хавтангийн зузаан d", u: "мм", min: 1, max: 10, step: 0.5, v: 3 },
      { k: "cc", n: "Хольцын харьцангуй агуулга", u: "×", min: 0.2, max: 2, step: 0.1, v: 1 },
    ],
    actions: [{ k: "sn", n: "Өнцөг бүртгэх (блок)", icon: "rec", pri: true }, { k: "pr", n: "Хазайлт бүртгэх (призм)", icon: "rec" }, { k: "nv", n: "n ба V тооцох", icon: "zap" },
      { k: "fb", n: "Гаралтын чадал бүртгэх", icon: "rec" }, { k: "cl", n: "Спектр бүртгэх", icon: "rec" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "sin θ (шилэнд)", y: "sin θ (агаарт)", type: "scatter", series: [{ n: "хэмжилт", c: "#2563eb" }], xr: [0, 1], yr: [0, 1], fit: true },
    cols: ["Хэсэг", "Дээж", "Нөхцөл", "Хэмжсэн", "Тооцоо"],
    view: { pos: VIEW.snell[0], target: VIEW.snell[1] },
    reset() { seed = newSeed(); nm = 0; unk = GK[Math.floor(rng(seed)() * GK.length)]; recN = []; recP = []; recB = []; recC = []; nvRes = null; prevSp = [];
      gmat.color.copy(X.col(gk() === "hf" || gk() === "lf" ? "#e0f2fe" : "#dbeafe")); buildNet(); visAll(); X.clearRows(); X.result(null); setChart(); },
    onParam(k) {
      if (k === "tk") { X.view(...VIEW[P.tk]); setChart(); return; }
      if (k === "gl") { buildNet(); visSnell(); visPrism(); if (P.tk === "snell") plotN(); if (P.tk === "prism") plotP(); return; }
      if (k === "side" || k === "ang" || k === "lam") { visSnell(); ensure("snell"); plotN(); return; }
      if (k === "pang" || k === "ln") { visPrism(); ensure("prism"); return; }
      if (k === "fib" || k === "inA" || k === "rb") { visFiber(); dirtyP = true; ensure("fiber"); plotB(); return; }
      if (k === "dop" || k === "th" || k === "cc") { visColor(); ensure("color"); plotC(); }
    },
    onAction(k) {
      if (k === "sn") { ensure("snell"); recSnell(); } else if (k === "pr") { ensure("prism"); recPrism(); } else if (k === "nv") { ensure("prism"); calcNV(); }
      else if (k === "fb") { ensure("fiber"); recFiber(); } else if (k === "cl") { ensure("color"); recColor(); } else if (k === "chk") summary();
    },
    tick(dt) { dt = clamp(fin(dt), 0, 0.05); net.rotation.y += dt * 0.25; if (g8(dt) && dirtyP) { dirtyP = false; drawPm(); } },
    read() {
      if (P.tk === "prism") { const f = cau(gk()), d = prismDev(f(+P.ln), +P.pang * D2R);
        return [["Шил", GL[P.gl].sh], ["θ₁", nf(+P.pang, 1), "°"], ["Дурангийн шугам", `${P.ln} нм`], ["Хазайлт δ", Number.isFinite(d) ? nf(d / D2R, 2) : "бүрэн ойлт", Number.isFinite(d) ? "°" : ""],
          ["n_d (хэмжсэн)", nvRes && nvRes.gl === P.gl ? nf(nvRes.nd, 4) : "—"], ["V_d (хэмжсэн)", nvRes && nvRes.gl === P.gl ? nf(nvRes.V, 1) : "—"], ["Бүртгэл", String(recP.filter((r) => r.gl === P.gl).length)]]; }
      if (P.tk === "fiber") { const s = fibS();
        return [["n₁ / n₂", `${s.F2.n1} / ${s.F2.n2}`], ["Оролтын өнцөг θ", nf(+P.inA, 1), "°"], ["Гол доторх өнцөг", nf(s.ti / D2R, 2), "°"], ["Заагт тусах φ / критик", `${nf(s.phi / D2R,
          1)}° / ${nf(s.pc / D2R, 1)}°`],
          ["Нугалааны алдагдал", nf(s.bend, 2), "дБ"], ["Гаралт", nf(s.Pd, 2), "дБм"], ["Гэрлийн зам", s.ok ? "бүрэн дотоод ойлт" : "бүрхүүлээр алдагдана"]]; }
      if (P.tk === "color") { const [lm, am] = peakA();
        return [["Хольц", DOP[P.dop].n.split(" —")[0]], ["Зузаан", nf(+P.th, 1), "мм"], ["Шингээлтийн оргил", String(lm), "нм"], ["A_max", nf(am, 3)], ["T(550 нм)", nf(100 * Tl(550), 1), "%"],
          ["Харагдах өнгө", colHex]]; }
      const st = snellState(), nfit = fitN();
      return [["Шил", GL[P.gl].sh], ["Чиглэл", P.side === "in" ? "агаар → шил" : "шил → агаар"], ["λ", `${lam()} нм`], ["θ₁ (тусгал)", nf(+P.ang, 1), "°"],
        ["θ₂ (хугарал)", st.tir ? "бүрэн дотоод ойлт" : nf(Math.round(st.t2 / D2R * 2) / 2, 1), st.tir ? "" : "°"], ["Ойлт R", nf(st.R * 100, 1), "%"], ["n (тохируулга)", nf(nfit, 4)],
          ["θc = arcsin(1/n)", Number.isFinite(nfit) && nfit > 1 ? nf(Math.asin(1 / nfit) / D2R, 1) : "—", "°"]];
    },
    busy: () => false,
    snap: () => ({ tk: P.tk, seed, nm, unk, recN: recN.slice(-40), recP: recP.slice(-60), recB: recB.slice(-40), recC: recC.slice(-20), nv: nvRes, prev: prevSp.slice(0, 41) }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = (num(s.seed, 1, 4294967295, seed) >>> 0) || 1; nm = Math.round(num(s.nm, 0, 1e6, 0)); unk = oneOf(s.unk, GK, "lf");
      const GLK = Object.keys(GL), ob = (v) => v && typeof v === "object", an = (v) => v == null ? null : num(v, 0, 90, 0);
      recN = arr(s.recN, 40).filter(ob).map((r) => ({ gl: oneOf(r.gl, GLK, "bs"), side: oneOf(r.side, ["in", "out"], "in"), lam: oneOf(r.lam, [650, 589, 532, 405], 650), t1: num(r.t1, 0, 90, 0),
        t2: an(r.t2), ga: an(r.ga), aa: an(r.aa) }));
      recP = arr(s.recP, 60).filter(ob).map((r) => ({ gl: oneOf(r.gl, GLK, "bs"), a: num(r.a, 0, 90, 50), dC: num(r.dC, 0, 90, 0), dd: num(r.dd, 0, 90, 0), dF: num(r.dF, 0, 90, 0) }));
      recB = arr(s.recB, 40).filter(ob).map((r) => ({ fib: oneOf(r.fib, Object.keys(FIB), "tel"), a: num(r.a, 0, 40, 0), rb: num(r.rb, 2, 30, 15), p: num(r.p, -80, 10, 0) }));
      recC = arr(s.recC, 20).filter(ob).map((r) => ({ dop: oneOf(r.dop, Object.keys(DOP), "co"), th: num(r.th, 1, 10, 3), cc: num(r.cc, 0.2, 2, 1), lm: num(r.lm, 380, 780, 500), am: num(r.am, 0, 50,
        0), hex: /^#[0-9a-f]{6}$/i.test(r.hex) ? r.hex : "#ffffff" }));
      const v = ob(s.nv) ? s.nv : null; nvRes = v ? { gl: oneOf(v.gl, GLK, "bs"), tr: oneOf(v.tr, GK, "bs"), nC: num(v.nC, 1, 3, 1.5), nd: num(v.nd, 1, 3, 1.5), nF: num(v.nF, 1, 3, 1.5), V: num(v.V,
        0, 200, 50), id: oneOf(v.id, GK, "bs"), br: v.br === true } : null;
      prevSp = arr(s.prev, 41).filter(Array.isArray).map((q) => [num(q[0], 380, 780, 380), num(q[1], 0, 100, 0)]);
      const tk = oneOf(s.tk, Object.keys(VIEW), P.tk); if (tk !== P.tk) { X.setParam("tk", tk); X.view(...VIEW[tk]); } buildNet(); visAll(); setChart();
    },
    dispose() {},
  };
  return I;
};

/* ======================= alloy — Cu–Zn, Cu–Sn, Pb–Sn: цутгах, Бринель, %IACS, хайлах муж, эвтектик ======================= */
M.alloy = (X) => {
  const P = X.p;
  // найрлага — хоёр дахь бүрэлдэхүүний жингийн %; ликвидус/солидус — фазын диаграммаас ойролцоо; %IACS, HB (зөөлрүүлсэн) — сургалтын (ердийн утга)
  const SYS = {
    cuzn: { n: "Cu–Zn (гууль)", a: "Cu", b: "Zn", Ma: 63.546, Mb: 65.38, ra: 8.96, rb: 7.13, xmax: 45, Fb: 1000, c0: "#c8734a", c1: "#e2c15a", T0: 820, cr: "Zn",
      liq: [[0, 1085], [10, 1045], [20, 1000], [30, 955], [35, 925], [37.6, 903], [40, 895], [45, 880]], sol: [[0, 1085], [10, 1035], [20, 985], [30, 925], [32.5, 903], [39, 900], [45, 870]],
      iacs: [[0, 100], [5, 56], [10, 44], [15, 37], [20, 32], [30, 28], [35, 27], [40, 28], [45, 27]], hb: [[0, 45], [5, 52], [10, 55], [15, 58], [20, 60], [30, 65], [35, 68], [40, 85], [45, 100]] },
    cusn: { n: "Cu–Sn (хүрэл)", a: "Cu", b: "Sn", Ma: 63.546, Mb: 118.71, ra: 8.96, rb: 7.29, xmax: 25, Fb: 1000, c0: "#c8734a", c1: "#9c7a4e", T0: 760, cr: "Sn",
      liq: [[0, 1085], [5, 1060], [10, 1020], [15, 985], [20, 940], [25, 890]], sol: [[0, 1085], [5, 1000], [10, 900], [13.5, 798], [25, 798]],
      iacs: [[0, 100], [1.3, 48], [5, 15], [8, 13], [10, 11], [15, 9], [20, 8], [25, 7]], hb: [[0, 45], [5, 70], [8, 80], [10, 90], [12, 100], [15, 120], [20, 160], [25, 200]] },
    pbsn: { n: "Pb–Sn (гагнуур)", a: "Pb", b: "Sn", Ma: 207.2, Mb: 118.71, ra: 11.34, rb: 7.29, xmax: 100, Fb: 100, c0: "#6b7280", c1: "#d4d8de", T0: 140, cr: "Sn",
      liq: [[0, 327.5], [10, 305], [20, 280], [30, 255], [40, 235], [50, 215], [61.9, 183], [70, 192], [80, 205], [90, 218], [100, 231.9]], sol: [[0, 327.5], [10, 268], [18.3, 183], [97.8, 183], [100, 231.9]],
      iacs: [[0, 7.8], [10, 8.6], [20, 9.0], [40, 10.1], [50, 10.9], [61.9, 11.5], [80, 13.0], [100, 15.6]], hb: [[0, 4], [10, 9], [20, 11], [40, 12.5], [50, 14], [61.9, 16], [80, 12], [90, 9], [100, 5]] },
  };
  const SK = Object.keys(SYS), BX = -6.2, FXc = -4.3, MXm = -3.0, RX = -1.5, HX = 0.8, CX = 3.0, MX = 5.6;
  const VIEW = { prep: [[-3.9, 3.6, 7.0], [-3.6, 0.7, 0]], hb: [[1.05, 2.6, 4.0], [0.8, 1.0, -0.1]], cond: [[3.0, 2.4, 3.4], [3.0, 0.6, 0]], melt: [[6.1, 2.5, 4.0], [6.1, 0.8, -0.1]] };
  let seed = newSeed(), nm = 0, bars = [], cur = null, recH = [], recC = [], recM = [], job = null, lastH = null, lastC = null;
  const mt = { on: false, T: 20, s: null, m1: null, done: false };
  const xs = () => Math.min(+P.x, SYS[P.sys].xmax);
  const nm2 = (s) => s ? `${SYS[s.sys].a}–${nf(s.x, s.x % 1 ? 1 : 0)}${SYS[s.sys].b}` : "—";
  const colOf = (s) => mixHex(SYS[s.sys].c0, SYS[s.sys].c1, s.x / SYS[s.sys].xmax);
  const phase = (sys, x) => sys === "cuzn" ? (x <= 35 ? "α (ГТК хатуу уусмал)" : "α + β′ (ЭТК)") : sys === "cusn" ? (x <= 13.5 ? "α (ГТК хатуу уусмал)" : "α + δ (хэврэг интерметалл)")
    : x < 2.5 ? "α (Pb-ийн хатуу уусмал)" : x < 18.3 ? "α (+ хөргөхөд β ялгарна)" : Math.abs(x - 61.9) < 0.6 ? "цэвэр эвтектик (α + β)" : x < 61.9 ? "анхдагч α + эвтектик" : x < 97.8 ? "анхдагч β + " +
      "эвтектик" : "β (Sn-ийн хатуу уусмал)";
  const atp = (sys, x) => { const S = SYS[sys], nb = x / S.Mb, na = (100 - x) / S.Ma; return 100 * nb / (na + nb); };
  const flq = (sys, x, T) => { const S = SYS[sys], ts = interp(S.sol, x), tl = interp(S.liq, x); if (T <= ts) return 0; if (T >= tl) return 1;
    let fe = 0; if (sys === "pbsn" && x > 18.3 && x < 97.8) fe = x <= 61.9 ? (x - 18.3) / 43.6 : (97.8 - x) / 35.9; return fe + (1 - fe) * (T - ts) / Math.max(0.5, tl - ts); };

  /* ---- 3D: жин, хайлуулах зуух, хэв, тавиур ---- */
  const bal = X.device({ w: 1.3, h: 0.45, d: 1.2, color: "#e5e7eb", screen: { w: 0.85, h: 0.24, y: 0.3, px: 256 } }); X.add(bal.g, BX, 0, 0.6); X.tag(bal.g, "Техникийн жин 0.01 г");
  const ingA = X.add(X.box(0.5, 0.12, 0.2, "#c8734a", { m: 0.85, r: 0.3 }), BX - 0.2, 0, -0.5), ingB = X.add(X.box(0.4, 0.1, 0.18, "#cbd5e1", { m: 0.8, r: 0.35 }), BX + 0.45, 0, -0.55);
  X.tag(ingA, "Цэвэр металлын ембүү (A)"); X.tag(ingB, "Цэвэр металлын ембүү (B)");
  X.add(X.cyl(0.62, 0.66, 1.15, "#57534e", { r: 0.6 }), FXc, 0, -0.3); const cruc = X.add(X.cyl(0.24, 0.18, 0.42, "#3f3f46", { r: 0.8 }), FXc, 0.85, -0.3); X.tag(cruc, "Бал чулуун тигель (флюс, хамгаалах хий)");
  const meltM = own(X, "#c8734a", { m: 0.9, r: 0.2, e: "#ff6a00", ei: 0 }), melt = new T.Mesh(new T.CylinderGeometry(0.2, 0.2, 0.04, 24), meltM); melt.position.set(FXc, 1.22, -0.3); X.g.add(melt);
  const fglM = own(X, "#1c1917", { e: "#ff5a1f", ei: 0 }), fgl = new T.Mesh(new T.RingGeometry(0.25, 0.58, 32), fglM); fgl.rotation.x = -Math.PI / 2; fgl.position.set(FXc, 1.151, -0.3); X.g.add(fgl);
  X.tag(fgl, "Индукцийн / эсэргүүцлийн хайлуулах зуух");
  X.add(X.rbox(1.2, 0.2, 0.5, 0.03, "#475569", { m: 0.6, r: 0.4 }), MXm, 0, 0.3); const mould = X.add(X.box(1.0, 0.02, 0.08, "#1f2937"), MXm, 0.2, 0.3); X.tag(mould, "Ган хэв (100 × 5 × 5 мм)");
  const pour = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 8), meltM); pour.visible = false; X.g.add(pour);
  X.add(X.rbox(2.2, 0.05, 1.0, 0.02, "#e2e8f0", { r: 0.7 }), RX, 0, 0.6);
  const NB = 12, bim = imesh(X, new T.BoxGeometry(1, 1, 1), own(X, "#ffffff", { m: 0.85, r: 0.3 }), NB, null, "#ffffff"); X.tag(bim, "Цутгасан дээжүүд (100 × 5 × 5 мм)");
  X.label("Цутгасан дээж", [RX, 0.35, 0.6]);
  /* ---- 3D: Бринель ---- */
  X.add(X.rbox(1.2, 0.5, 1.2, 0.06, "#dbeafe", { r: 0.5 }), HX, 0, -0.3); X.add(X.box(0.32, 2.4, 0.34, "#dbeafe", { r: 0.5 }), HX, 0, -0.78); X.add(X.rbox(0.9, 0.55, 0.95, 0.06, "#dbeafe", { r: 0.5 }), HX, 1.9, -0.4);
  X.add(X.cyl(0.32, 0.32, 0.1, "#475569", { m: 0.4 }), HX, 0.5, -0.3);
  const bind = new T.Group(); X.g.add(bind); bind.add(X.cyl(0.06, 0.06, 0.4, "#9ca3af", { m: 0.8 })); const ball = X.sphere(0.05, "#e5e7eb", { m: 0.9, r: 0.1 }); ball.position.y = -0.01; bind.add(ball);
  X.tag(bind, "Хатууруулсан ган бөмбөлөг D = 10 мм");
  const hscr = X.screen(0.7, 0.28, { px: 256 }); hscr.mesh.position.set(HX, 2.15, -0.04 + 0.12); X.g.add(hscr.mesh);
  /* ---- 3D: дөрвөн утасны микроомметр ---- */
  X.add(X.rbox(1.6, 0.1, 0.7, 0.03, "#334155", { r: 0.5 }), CX, 0, 0.2); [-0.55, -0.25, 0.25, 0.55].forEach((s, i) => X.add(X.box(0.06, 0.32, 0.3, i % 3 ? "#dc2626" : "#111827", { r: 0.5 }), CX + s, 0.1, 0.2));
  const prb = new T.Group(); X.g.add(prb); [-0.55, -0.25, 0.25, 0.55].forEach((s) => { const p = X.cyl(0.015, 0.015, 0.25, "#d4d4d8", { m: 0.9 }); p.position.set(CX + s, 0, 0.2); prb.add(p); });
  X.tag(prb, "Дөрвөн зонд: гаднах — гүйдэл I, дотрох — хүчдэл U (L = 100 мм)");
  const ohm = X.device({ w: 1.6, h: 0.8, d: 1.0, color: "#e2e8f0", label: "Микроомметр", screen: { w: 1.2, h: 0.42, y: 0.52, px: 320 } }); X.add(ohm.g, CX, 0, -1.0); X.tag(ohm.g, "Микроомметр (I = 10 А)");
  X.wire([CX - 0.55, 0.55, 0.2], [CX - 0.5, 0.45, -0.55], "#111827", { sag: 0.3 }); X.wire([CX + 0.55, 0.55, 0.2], [CX + 0.5, 0.45, -0.55], "#dc2626", { sag: 0.3 });
  /* ---- 3D: хайлалт ажиглах халаагч ---- */
  const hp = X.hotplate({ color: "#f1f5f9" }); X.add(hp.g, MX, 0, -0.1); X.tag(hp.g, "Халаагч + ажиглах камер");
  X.add(X.cyl(0.32, 0.26, 0.16, "#e7e5e4", { r: 0.6 }), MX, hp.topY, -0.1);
  const chipM = own(X, "#c8734a", { m: 0.85, r: 0.3, e: "#ff6a00", ei: 0 }), chip = new T.Mesh(new T.CylinderGeometry(0.1, 0.1, 0.14, 24), chipM); X.g.add(chip);
    X.tag(chip, "Ажиглах дээж (хайлах үед суулт, гялалзалт)");
  const tc = X.add(X.cyl(0.012, 0.012, 0.8, "#d4d4d8", { m: 0.8 }), MX + 0.28, hp.topY + 0.1, -0.1); tc.rotation.z = 0.5; X.tag(tc, "Термопар (K төрөл)");
  const tdev = X.device({ w: 1.1, h: 0.8, d: 0.8, color: "#e2e8f0", label: "Термопар", screen: { w: 0.85, h: 0.4, y: 0.5, px: 256 } }); X.add(tdev.g, MX + 1.6, 0, -0.5, -0.35);
  const ov = X.overlay({ title: "Бринеллийн хээ (томруулсан)", w: 190, h: 190, hidden: true });

  /* ---- харагдац ---- */
  const cTmp = new T.Color();
  function rackVis() { const L2 = bars.slice(-NB); for (let i = 0; i < NB; i++) { const b = L2[i]; if (!b) { hide(bim, i); continue; } put(bim, i, RX, 0.05 + 0.025, 0.2 + i * 0.07, 1.0, 0.05, 0.05);
    bim.setColorAt(i, cTmp.copy(X.col(colOf(b)))); } U(bim); }
  function chipVis() {
    const s = mt.s || cur; chip.visible = !!s; if (!s) return; const f = mt.s ? flq(s.sys, s.x, mt.T) : 0, cu = s.sys !== "pbsn";
    chip.scale.set(1 + 0.9 * f, Math.max(0.25, 1 - 0.72 * f), 1 + 0.9 * f); chip.position.set(MX, hp.topY + 0.16 + 0.07 * chip.scale.y, -0.1);
    chipM.color.copy(X.col(colOf(s))); chipM.roughness = f > 0.02 ? 0.06 : 0.35; chipM.emissive.copy(X.col(mt.T > 1000 ? "#ffb347" : "#ff5a1f")); chipM.emissiveIntensity = cu ? clamp((mt.T - 620) / 400, 0, 1.2) : 0;
  }
  let dirtyS = true;
  function screens() {
    if (!dirtyS) return; dirtyS = false; const S = SYS[P.sys], x = xs();
    bal.scr.set(job && job.k === "cast" ? [`${nf(100 - job.x, 2)} + ${nf(job.x, 2)} г`] : [`${nf(100 - x, 2)} г ${S.a}`]);
    hscr.set(lastH ? [`d = ${nf(lastH.d, 2)} мм`, `HB ${nf(lastH.hb, 0)}`] : ["Бринель", `${SYS[cur ? cur.sys : P.sys].Fb} кгх / D 10`]);
    ohm.scr.set(lastC ? [`U = ${nf(lastC.U * 1e3, 3)} мВ`, `R = ${nf(lastC.R * 1e6, 1)} мкОм`] : ["I = 10.000 А", "U = —"]);
    tdev.scr.set([`${nf(mt.T, 1)} °C`, mt.on ? "халааж байна" : "зогссон"]);
  }
  function drawBall() {
    if (!lastH) return; const c = ov.ctx, W = ov.W, H = ov.H, fov = 7, s = W / fov, r = lastH.d / 2 * s;
    c.fillStyle = mixHex(colOf(lastH.s), "#ffffff", 0.25); c.fillRect(0, 0, W, H); for (let i = 0; i < 40; i++) { c.fillStyle = "rgba(0,0,0,.06)"; c.fillRect(hash(i * 3.3) * W, 0, 1, H); }
    const g2 = c.createRadialGradient(W / 2 - r * 0.3, H / 2 - r * 0.3, r * 0.1, W / 2, H / 2, r); g2.addColorStop(0, "rgba(255,255,255,.55)"); g2.addColorStop(1, "rgba(30,41,59,.5)");
    c.beginPath(); c.arc(W / 2, H / 2, r, 0, TAU); c.fillStyle = g2; c.fill(); c.strokeStyle = "#0f172a"; c.lineWidth = 1.5; c.stroke();
    c.strokeStyle = "#dc2626"; c.beginPath(); c.moveTo(W / 2 - r, H / 2); c.lineTo(W / 2 + r, H / 2); c.stroke();
    c.fillStyle = "rgba(15,23,42,.75)"; c.fillRect(0, H - 24, W, 24); txt(c, `d = ${nf(lastH.d, 3)} мм · HB ${nf(lastH.hb, 0)}`, 8, H - 12, { f: F(12, 700), c: "#f8fafc" });
    c.fillStyle = "#0f172a"; c.fillRect(W - s - 10, 10, s, 4); txt(c, "1 мм", W - 10, 24, { f: F(11, 700), a: "right" }); ov.show(true);
  }

  /* ---- хэмжилт ---- */
  const nz = (sd) => sd * gN(seed, nm++);
  function doHB(s) {
    const S = SYS[s.sys], hb0 = interp(S.hb, s.x), D = 10, k = 2 * S.Fb / (Math.PI * D * hb0), d0 = Math.sqrt(Math.max(0.01, D * D - (D - k) ** 2)), d = d0 + nz(0.012);
    const hb = 2 * S.Fb / (Math.PI * D * (D - Math.sqrt(Math.max(0, D * D - d * d))));
    lastH = { s: { ...s }, d, hb }; recH.push({ sys: s.sys, x: s.x, d: +d.toFixed(4), hb: +hb.toFixed(2) }); if (recH.length > 40) recH.shift();
    X.row(["Бринель", nm2(s), `F = ${S.Fb} кгх, D = 10 мм`, `d = ${nf(d, 3)} мм (d/D = ${nf(d / D, 2)})`, `HB = ${nf(hb, 1)}${d / D < 0.24 || d / D > 0.6 ? " — d/D мужаас гадуур, ачааллаа өөрчил" : ""}`]);
    drawBall(); plot(); dirtyS = true; X.step(1);
  }
  function doCond(s) {
    const S = SYS[s.sys], ia = interp(S.iacs, s.x), rho = 1.7241e-8 * 100 / ia, R = rho * 0.1 / 25e-6, U2 = R * 10 * (1 + nz(0.002)) + nz(2e-7), Rm = U2 / 10, rm = Rm * 25e-6 / 0.1, iacs = 100 * 1.7241e-8 / rm;
    lastC = { U: U2, R: Rm, rho: rm, iacs }; recC.push({ sys: s.sys, x: s.x, ia: +iacs.toFixed(2) }); if (recC.length > 40) recC.shift();
    X.row(["Дамжуулалт", nm2(s), "I = 10 А, L = 100 мм, A = 25 мм²", `U = ${nf(U2 * 1e3, 4)} мВ, R = ${nf(Rm * 1e6, 2)} мкОм`, `ρ = ${nf(rm * 1e8, 2)} мкОм·см, σ = ${nf(1e-6 / rm, 1)} МСм/м, ${nf(iacs, 1)} %IACS`]);
    plot(); dirtyS = true; X.step(2);
  }
  function mark() {
    if (!mt.s) { X.note("Эхлээд «Халааж ажиглах»-аар дээжийг халаа", true); return; }
    if (mt.m1 == null) { mt.m1 = +mt.T.toFixed(1); X.note(`Хайлалт эхэлсэн: ${nf(mt.m1, 1)} °C — бүрэн шингэн болох мөчид дахин дар`); return; }
    const s = mt.s, S = SYS[s.sys], ts = mt.m1, tl = +mt.T.toFixed(1); mt.m1 = null;
    recM.push({ sys: s.sys, x: s.x, ts, tl }); if (recM.length > 30) recM.shift();
    X.row(["Хайлах муж", nm2(s), `халаалт ${P.rate} °C/с`, `эхлэл ${nf(ts, 1)} °C, төгсгөл ${nf(tl, 1)} °C`, `муж ${nf(tl - ts, 1)} °C (лавлах ${nf(interp(S.sol, s.x), 0)}–${nf(interp(S.liq, s.x), 0)} °C)`]);
    plot(); X.step(3);
  }

  /* ---- график ---- */
  function plot() {
    const sys = P.sys, S = SYS[sys], ref = (tab) => { const o = []; for (let x = 0; x <= S.xmax + 1e-9; x += S.xmax / 40) o.push([+x.toFixed(2), +interp(tab, x).toFixed(2)]); return o; };
    if (P.tk === "hb") { const L2 = recH.filter((r) => r.sys === sys); X.plotSet(0, L2.map((r) => [r.x, r.hb])); X.plotSet(1, new Set(L2.map((r) => r.x)).size >= 3 ? ref(S.hb) : []); return; }
    if (P.tk === "cond") { const L2 = recC.filter((r) => r.sys === sys); X.plotSet(0, L2.map((r) => [r.x, r.ia])); X.plotSet(1, new Set(L2.map((r) => r.x)).size >= 3 ? ref(S.iacs) : []); return; }
    if (P.tk === "melt") { const L2 = recM.filter((r) => r.sys === sys).sort((a, b) => a.x - b.x), sh = new Set(L2.map((r) => r.x)).size >= 3;
      X.plotSet(0, L2.map((r) => [r.x, r.ts])); X.plotSet(1, L2.map((r) => [r.x, r.tl])); X.plotSet(2, sh ? ref(S.sol) : []); X.plotSet(3, sh ? ref(S.liq) : []); return; }
    X.plotSet(0, ref(S.sol)); X.plotSet(1, ref(S.liq));
  }
  function setChart() {
    ov.show(P.tk === "hb" && !!lastH);
    X.bars(null); const S = SYS[P.sys], xl = `${S.b}, жингийн %`;
    if (P.tk === "hb") X.chartCfg({ x: xl, y: "Бринеллийн хатуулаг HB", type: "both", series: [{ n: "хэмжсэн", c: "#2563eb" }, { n: "лавлах", c: "#94a3b8" }], xr: [0, S.xmax], yr: [0, null], lines: [], logy: false });
    else if (P.tk === "cond") X.chartCfg({ x: xl, y: "Цахилгаан дамжуулалт, %IACS", type: "both", series: [{ n: "хэмжсэн", c: "#16a34a" }, { n: "лавлах", c: "#94a3b8" }], xr: [0, S.xmax], yr: [0,
      null], lines: [], logy: false });
    else if (P.tk === "melt") X.chartCfg({ x: xl, y: "Температур, °C", type: "both", series: [{ n: "эхлэл", c: "#2563eb" }, { n: "төгсгөл", c: "#dc2626" }, { n: "солидус", c: "#93c5fd" }, {
      n: "ликвидус", c: "#fca5a5" }], xr: [0, S.xmax], yr: null, lines: P.sys === "pbsn" ? [{ y: 183, n: "183 °C", c: "#7c3aed" }] : [], logy: false });
    else X.chartCfg({ x: xl, y: "Температур, °C (лавлах)", type: "line", series: [{ n: "солидус", c: "#2563eb" }, { n: "ликвидус", c: "#dc2626" }], xr: [0, S.xmax], yr: null, lines: [{
      x: xs(), n: "сонгосон", c: "#16a34a" }], logy: false });
    plot();
  }
  function ensure(tk) { if (P.tk !== tk) { X.setParam("tk", tk); X.view(...VIEW[tk]); setChart(); } }
  function stopHeat() { mt.on = false; hp.set(0); X.act("heat", { n: "Халааж ажиглах", on: false }); dirtyS = true; }
  function summary() {
    const by = {}; recH.forEach((r) => { if (recC.some((c) => c.sys === r.sys && c.x === r.x)) (by[r.sys] ||= new Set()).add(r.x); });
    const tri = Object.entries(by).find(([, s]) => s.size >= 3), cu0 = recC.find((r) => r.sys !== "pbsn" && r.x === 0), dropA = recC.find((r) => r.sys !== "pbsn" && r.x > 0 && r.ia < 60);
    const mx = new Set(recM.map((r) => r.sys + r.x)), eut = recM.find((r) => r.sys === "pbsn" && Math.abs(r.x - 61.9) <= 3 && r.tl - r.ts <= 6), wide = recM.find((r) => r.sys === "pbsn" && r.tl - r.ts > 20);
    const sysC = new Set(bars.map((b) => b.sys));
    const sc = score([
      [!!tri, 25, `Нэг системд ≥ 3 найрлагад хатуулаг ба дамжуулалт хэмжсэн${tri ? ` (${SYS[tri[0]].n}: ${[...tri[1]].sort((a, b) => a - b).join(", ")} %)` : ""}`],
      [!!(cu0 && dropA), 15, `Цэвэр Cu ↔ хайлшийн дамжуулалт${cu0 && dropA ? `: ${nf(cu0.ia, 0)} → ${nf(dropA.ia, 0)} %IACS (${nm2(dropA)}) — уусмал атом электроныг сарниулна` : ""}`],
      [mx.size >= 3, 20, `≥ 3 найрлагын хайлах мужийг (эхлэл–төгсгөл) ажигласан (${mx.size})`],
      [!!(eut && wide), 25, `Pb–Sn эвтектик: ${eut ? `${nm2(eut)} — ${nf(eut.ts, 0)}…${nf(eut.tl,
        0)} °C (лавлах 183 °C, 61.9 % Sn)` : "олдоогүй"}${wide ? `; өргөн мужтай ${nm2(wide)} ${nf(wide.tl - wide.ts, 0)} °C` : ""}`],
      [sysC.size >= 3, 15, `Гурван системийн дээж цутгасан (${[...sysC].map((k) => SYS[k].n).join(", ") || "—"})`],
    ]);
    X.step(4);
    X.result(`<b>Металл хайлш — ${sc.s}/100</b><br>${sc.html}<br><small>Лавлах: Cu 100 %IACS (58 МСм/м), гууль 70/30 ≈ 28 %, хүрэл 5 % Sn ≈ 15 %, гагнуур 63/37 ≈ 11.5 %IACS; Pb 327.5, Sn 231.9, ` +
      `эвтектик 183 °C. HB — сургалтын ердийн утга.</small>`);
  }

  const g8 = gate(8);
  const I = {
    title: "Металл хайлш: гууль, хүрэл, гагнуурын найрлага — хатуулаг, цахилгаан дамжуулалт, хайлах температур, эвтектик",
    goal: "Cu–Zn (гууль), Cu–Sn (хүрэл), Pb–Sn (гагнуур) хайлшийг <b>жинлэж хайлуулан цутгаж</b>, найрлагаас <b>Бринеллийн хатуулаг</b>, дөрвөн утсаар хэмжсэн <b>цахилгаан дамжуулалт (%IACS)</b>, " +
      "халааж ажигласан <b>хайлах муж</b> хэрхэн хамаарахыг тогтоох; Pb–Sn системийн <b>эвтектик</b> найрлага нэг температурт хайлдгийг батлах.",
    kit: ["Цэвэр Cu, Zn, Sn, Pb ембүү, техникийн жин 0.01 г", "Хайлуулах зуух, бал чулуун тигель, борын флюс, ган хэв 100 × 5 × 5 мм",
      "Бринеллийн хатуулаг хэмжигч (D = 10 мм, 100/1000 кгх), хэмжих микроскоп", "Микроомметр — дөрвөн зонд, I = 10 А", "Халаагч, K төрлийн термопар, ажиглах камер"],
    theory: "<p><b>Орлуулах хатуу уусмал</b> (Zn, Sn → Cu-ийн ГТК тор): атомын хэмжээний зөрүү торыг гажуудуулж дислокацын хөдөлгөөнийг саатуулна → хатуулаг өснө; хоёр дахь фаз (β′, δ) үүсвэл огцом " +
      "хатуурч хэврэгшинэ.</p>" +
      "<p><b>Цахилгаан дамжуулалт:</b> уусмал атом электроныг сарниулна — Нордхаймын дүрэм ρ = ρ<sub>Cu</sub> + C·x(1 − x). Бага хэмжээний хольц ч дамжуулалтыг огцом бууруулна. %IACS = " +
        "100·1.7241/ρ(мкОм·см); дөрвөн утсаар хэмжихэд холбоосын эсэргүүцэл орохгүй: ρ = U·A/(I·L).</p>" +
      "<p><b>Хайлах муж:</b> хайлш ихэвчлэн солидусаас (хайлж эхлэх) ликвидус (бүрэн шингэн) хүртэлх мужид хайлна. <b>Эвтектик</b> (Pb–61.9 % Sn) — хамгийн бага, нэг цэгт (183 °C) хайлдаг найрлага; " +
        "гагнуурт тохиромжтой. Бринель: HB = 2F/(πD(D − √(D² − d²))), 0.24 ≤ d/D ≤ 0.6.</p>",
    safety: "Хайлсан металлд чийгтэй багаж, хэв хүргэвэл тэсэрнэ — урьдчилан халааж хатаа. Цайрын уур (419 °C-аас дээш) «металлын халуурал» үүсгэнэ — татах шүүгээнд, цайр нэмэхдээ сүүлд нь. Хар " +
      "тугалга хортой: бээлий, хоол хүнс оруулахгүй, гараа угаа. Нүүрний хамгаалалт, урт хавчуур, хуурай элсэн ширээ хэрэглэ.",
    steps: ["Систем, найрлагаа сонгоод «Жинлэж хайлуулах, цутгах»", "«Бринель»: дээжинд бөмбөлөг дарж d-г хэмжин HB тооцоол", "«Дамжуулалт»: дөрвөн утсаар U-г хэмжиж ρ, %IACS тооцоол — 3+ найрлагаар муруй байгуул",
      "«Хайлах муж»: дээжийг халааж, хайлж эхлэх ба бүрэн шингэн болох мөчийг тэмдэглэ; Pb–Sn-д эвтектикийг ол", "«Дүгнэлт» — оноо, лавлахтай харьцуулалт"],
    params: [
      { k: "tk", n: "Хэсэг", opts: [["prep", "Хайлш бэлтгэх (цутгах)"], ["hb", "Бринеллийн хатуулаг"], ["cond", "Цахилгаан дамжуулалт"], ["melt", "Хайлах муж, эвтектик"]], v: "prep" },
      { k: "sys", n: "Систем", opts: SK.map((k) => [k, SYS[k].n]), v: "cuzn" },
      { k: "x", n: "Хоёр дахь металл (Zn / Sn), жингийн %", u: "%", min: 0, max: 100, step: 0.5, v: 30 },
      { k: "rate", n: "Халаалтын хурд (хурдасгасан)", u: "°C/с", min: 2, max: 25, step: 1, v: 8 },
    ],
    actions: [{ k: "cast", n: "Жинлэж хайлуулах, цутгах", icon: "zap", pri: true }, { k: "hb", n: "Бринель хэмжих", icon: "rec" }, { k: "cond", n: "Дамжуулалт хэмжих", icon: "rec" },
      { k: "heat", n: "Халааж ажиглах", icon: "play" }, { k: "mark", n: "Тэмдэглэх: эхлэл / төгсгөл", icon: "check" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Zn, жингийн %", y: "Температур, °C (лавлах)", type: "line", series: [{ n: "солидус", c: "#2563eb" }, { n: "ликвидус", c: "#dc2626" }] },
    cols: ["Хэмжилт", "Дээж", "Нөхцөл", "Хэмжсэн", "Тооцоо"],
    view: { pos: VIEW.prep[0], target: VIEW.prep[1] },
    reset() { seed = newSeed(); nm = 0; bars = []; cur = null; recH = []; recC = []; recM = []; job = null; lastH = lastC = null; Object.assign(mt, { on: false, T: 20, s: null, m1: null });
      pour.visible = false; ov.show(false);
      rackVis(); chipVis(); X.clearRows(); X.result(null); setChart(); dirtyS = true; X.act("heat", { n: "Халааж ажиглах", on: false }); },
    onParam(k) {
      if (k === "tk") { X.view(...VIEW[P.tk]); setChart(); return; }
      if (k === "sys" || k === "x") { if (+P.x > SYS[P.sys].xmax && k === "x") X.note(`${SYS[P.sys].n}: сургалтын муж ${SYS[P.sys].b} 0–${SYS[P.sys].xmax} % — ${SYS[P.sys].xmax} % гэж авна`, true);
        ingA.material = X.mat(SYS[P.sys].c0, { m: 0.85, r: 0.3 }); ingB.material = X.mat(P.sys === "cuzn" ? "#9ca3af" : "#cbd5e1", { m: 0.8, r: 0.35 }); setChart(); dirtyS = true; }
    },
    onAction(k) {
      if (k === "chk") return summary();
      if (k === "cast") { ensure("prep"); if (job) return X.note("Өмнөх үйлдэл дуусаагүй байна", true); job = { k: "cast", t: 0, dur: 3.2, sys: P.sys, x: xs() }; dirtyS = true; return; }
      if (k === "hb" || k === "cond") { ensure(k); if (job) return X.note("Өмнөх үйлдэл дуусаагүй байна", true); if (!cur) return X.note("Эхлээд хайлш цутга", true);
        job = { k, t: 0, dur: k === "hb" ? 1.6 : 1.2, sys: cur.sys, x: cur.x }; return; }
      if (k === "heat") { ensure("melt"); if (!cur && !mt.s) return X.note("Эхлээд хайлш цутга", true);
        if (mt.on) { stopHeat(); return; } const sm = cur || mt.s; if (!mt.s || mt.done || mt.s.sys !== sm.sys || mt.s.x !== sm.x) { mt.s = { ...sm }; mt.T = SYS[sm.sys].T0; mt.m1 = null; mt.done = false; }
        mt.on = true; hp.set(1); X.act("heat", { n: "Халаалт зогсоох", on: true }); dirtyS = true; return; }
      if (k === "mark") { ensure("melt"); mark(); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (job) { job.t += dt; const f = job.t / job.dur, s = { sys: job.sys, x: job.x };
        if (job.k === "cast") { const c = colOf(s); meltM.color.copy(X.col(c)); melt.visible = f > 0.25 && f < 0.8; fglM.emissiveIntensity = f < 0.8 ? 1.2 : 0;
          meltM.emissive.copy(X.col(job.sys === "pbsn" ? "#000000" : "#ff6a00")); meltM.emissiveIntensity = job.sys === "pbsn" ? 0 : 0.9;
          pour.visible = f > 0.6 && f < 0.85; if (pour.visible) { pour.position.set(lerp(FXc, MXm, 0.5), 0.75, 0); pour.scale.set(0.02, 0.9, 0.02); pour.rotation.z = 0.9; } }
        if (job.k === "hb") { bind.position.set(HX, 0.62 + (f < 0.35 ? 1 - f / 0.35 : f < 0.7 ? 0 : (f - 0.7) / 0.3) * 0.6, -0.3); }
        if (job.k === "cond") { prb.position.y = 0.55 - 0.3 * (f < 0.3 ? f / 0.3 : f < 0.8 ? 1 : (1 - f) / 0.2); }
        if (job.t >= job.dur) { const jb = job; job = null; melt.visible = pour.visible = false; fglM.emissiveIntensity = 0; bind.position.set(HX, 1.22, -0.3); prb.position.y = 0.55;
          if (jb.k === "cast") { cur = { sys: jb.sys, x: jb.x }; bars.push({ ...cur }); if (bars.length > 30) bars.shift(); rackVis(); chipVis(); dirtyS = true;
            const S = SYS[jb.sys], rho = 1 / ((100 - jb.x) / 100 / S.ra + jb.x / 100 / S.rb);
            X.row(["Цутгалт", nm2(cur), `${nf(100 - jb.x, 1)} г ${S.a} + ${nf(jb.x, 1)} г ${S.b}`, `атомын ${nf(atp(jb.sys, jb.x), 1)} % ${S.b}, ρ ≈ ${nf(rho, 2)} г/см³`, phase(jb.sys, jb.x)]); X.step(0); }
          else if (jb.k === "hb") doHB(s); else doCond(s); } }
      if (mt.on && mt.s) { mt.T += +P.rate * dt; dirtyS = true; if (mt.T > interp(SYS[mt.s.sys].liq, mt.s.x) + 30) { mt.done = true; stopHeat(); X.note("Дээж бүрэн хайлсан — халаалт зогслоо"); } }
      chipVis(); if (g8(dt)) screens();
    },
    read() {
      const S = SYS[P.sys], x = xs();
      if (P.tk === "hb") return [["Дээж", nm2(cur)], ["Ачаалал", cur ? `${SYS[cur.sys].Fb} кгх, D = 10 мм` : "—"], ["Хээний диаметр d", lastH ? nf(lastH.d, 3) : "—", "мм"], ["HB",
        lastH ? nf(lastH.hb, 1) : "—"], ["Фаз", cur ? phase(cur.sys, cur.x) : "—"]];
      if (P.tk === "cond") return [["Дээж", nm2(cur)], ["Гүйдэл I", "10.000", "А"], ["Хүчдэл U", lastC ? nf(lastC.U * 1e3, 4) : "—", "мВ"], ["R", lastC ? nf(lastC.R * 1e6, 2) : "—", "мкОм"],
        ["ρ", lastC ? nf(lastC.rho * 1e8, 2) : "—", "мкОм·см"], ["%IACS", lastC ? nf(lastC.iacs, 1) : "—", "%"]];
      if (P.tk === "melt") { const s = mt.s, f = s ? flq(s.sys, s.x, mt.T) : 0;
        return [["Дээж", nm2(s || cur)], ["Температур", nf(mt.T, 1), "°C"], ["Ажиглалт",
          !s ? "—" : f < 0.02 ? "хатуу" : f < 0.35 ? "ирмэг нь бөөрөнхийлж суув" : f < 0.97 ? "зөөлөн зутан, шингэн нэвчиж байна" : "бүрэн шингэн (гялгар дусал)"],
          ["Тэмдэглэсэн эхлэл", mt.m1 != null ? nf(mt.m1, 1) : "—", "°C"], ["Бүртгэл", String(recM.length)]]; }
      return [["Систем", S.n], ["Найрлага", `${S.a} ${nf(100 - x, 1)} % + ${S.b} ${nf(x, 1)} %`], ["100 г-д", `${nf(100 - x, 2)} г ${S.a}, ${nf(x, 2)} г ${S.b}`], ["Атомын %", nf(atp(P.sys, x), 1), "% " + S.b],
        ["Тэнцвэрт фаз (20 °C)", phase(P.sys, x)], ["Сүүлд цутгасан", nm2(cur)], ["Цутгасан дээж", String(bars.length)]];
    },
    busy: () => !!job || mt.on,
    snap: () => ({ tk: P.tk, seed, nm, bars: bars.slice(-30), cur, recH: recH.slice(-40), recC: recC.slice(-40), recM: recM.slice(-30), job: job ? { k: job.k, t: +job.t.toFixed(3), dur: job.dur,
      sys: job.sys, x: job.x } : null,
      mt: { on: mt.on, T: +mt.T.toFixed(3), s: mt.s, m1: mt.m1, done: mt.done }, lh: lastH ? { s: lastH.s, d: +lastH.d.toFixed(4), hb: +lastH.hb.toFixed(3) } : null, lc: lastC }),
    load(s) {
      if (!s || typeof s !== "object") return;
      const ob = (v) => v && typeof v === "object", smp = (v) => ob(v) ? { sys: oneOf(v.sys, SK, "cuzn"), x: num(v.x, 0, 100, 0) } : null;
      seed = (num(s.seed, 1, 4294967295, seed) >>> 0) || 1; nm = Math.round(num(s.nm, 0, 1e6, 0));
      bars = arr(s.bars, 30).map(smp).filter(Boolean); cur = smp(s.cur);
      recH = arr(s.recH, 40).filter(ob).map((r) => ({ ...smp(r), d: num(r.d, 0, 10, 0), hb: num(r.hb, 0, 500, 0) }));
      recC = arr(s.recC, 40).filter(ob).map((r) => ({ ...smp(r), ia: num(r.ia, 0, 120, 0) })); recM = arr(s.recM, 30).filter(ob).map((r) => ({ ...smp(r), ts: num(r.ts, 0, 1200, 0), tl: num(r.tl, 0, 1200, 0) }));
      const j = ob(s.job) ? s.job : null; job = j ? { k: oneOf(j.k, ["cast", "hb", "cond"], "cast"), t: num(j.t, 0, 10, 0), dur: num(j.dur, 0.5, 10, 2), sys: oneOf(j.sys, SK, "cuzn"), x: num(j.x, 0, 100, 0) } : null;
      const m = ob(s.mt) ? s.mt : {}; Object.assign(mt, { on: m.on === true, T: num(m.T, 0, 1300, 20), s: smp(m.s), m1: m.m1 == null ? null : num(m.m1, 0, 1300, 0), done: m.done === true }); if (!mt.s) mt.on = false;
      lastH = ob(s.lh) && smp(s.lh.s) ? { s: smp(s.lh.s), d: num(s.lh.d, 0, 10, 0), hb: num(s.lh.hb, 0, 500, 0) } : null;
      lastC = ob(s.lc) ? { U: num(s.lc.U, 0, 10, 0), R: num(s.lc.R, 0, 1, 0), rho: num(s.lc.rho, 0, 1, 0), iacs: num(s.lc.iacs, 0, 200, 0) } : null;
      hp.set(mt.on ? 1 : 0); X.act("heat", { n: mt.on ? "Халаалт зогсоох" : "Халааж ажиглах", on: mt.on }); ov.show(false); if (lastH) drawBall();
      const tk = oneOf(s.tk, Object.keys(VIEW), P.tk); if (tk !== P.tk) { X.setParam("tk", tk); X.view(...VIEW[tk]); } rackVis(); chipVis(); setChart(); dirtyS = true;
    },
    dispose() {},
  };
  bind.position.set(HX, 1.22, -0.3); prb.position.y = 0.55;
  return I;
};

/* ======================= therm — дилатометр (α, Tg), биметалл, шил–металл битүүмжлэлийн дулааны хүчдэл ======================= */
const RETC = [[0, "#000000"], [100, "#3a3a3a"], [200, "#9a9a9a"], [300, "#e6e6dc"], [400, "#f2d675"], [480, "#e39a3c"], [550, "#a02c6e"], [620, "#4b3fc4"], [720, "#2f9fd1"],
  [820, "#4fbf6a"], [920, "#dfe15a"], [1020, "#ef8a3a"], [1100, "#c03a7a"], [1200, "#4060d0"], [1350, "#40b0a0"], [1500, "#e0c060"]];
const retHex = (r) => { r = clamp(r, 0, 1500); for (let i = 1; i < RETC.length; i++) if (r <= RETC[i][0]) return mixHex(RETC[i - 1][1], RETC[i][1],
  (r - RETC[i - 1][0]) / (RETC[i][0] - RETC[i - 1][0])); return RETC[RETC.length - 1][1]; };
M.therm = (X) => {
  const P = X.p;
  // α·10⁻⁶/К (20 °C) + b·(T−20); Tg — шилжилт, Td — зөөлрөлт (түлхүүр саваа шахна), Tlim — зуухны дээд хязгаар (хайлах/фазын хувирлаас доош); лавлахаас бөөрөнхийлсөн, b ба Td — сургалтын
  const DM = {
    al: { n: "Хөнгөнцагаан", cl: "металл", a: 23.1, b: 0.012, Tlim: 550, c: "#cbd5e1" }, cu: { n: "Зэс", cl: "металл", a: 16.5, b: 0.0055, Tlim: 900, c: "#c8734a" },
    st: { n: "Нүүрстөрөгчтэй ган", cl: "металл", a: 11.7, b: 0.0065, Tlim: 700, c: "#94a3b8" }, inv: { n: "Fe–36 % Ni хайлш (инвар төрөл)", cl: "металл", a: 1.2, b: 0, Tc: 230, Tlim: 600, c: "#a8a29e" },
    sl: { n: "Натри-шохойн шил", cl: "шил", a: 9.0, b: 0.004, Tg: 560, Td: 610, c: "#cfe3f3" }, bs: { n: "Боросиликат шил", cl: "шил", a: 3.3, b: 0.0012, Tg: 525, Td: 580, c: "#dbeafe" },
    fs: { n: "Кварцын шил", cl: "шил", a: 0.55, b: 0, Tlim: 1000, c: "#f1f5f9" }, alu: { n: "Al₂O₃ керамик", cl: "керамик", a: 7.0, b: 0.0025, Tlim: 1000, c: "#fafaf9" },
    por: { n: "Шаазан", cl: "керамик", a: 4.5, b: 0.0015, Tlim: 1000, c: "#e7e5e4" }, pmma: { n: "ПММА (органик шил)", cl: "полимер", a: 75, b: 0.05, Tg: 105, Td: 125, c: "#bae6fd" },
    pe: { n: "Өндөр нягттай полиэтилен", cl: "полимер", a: 120, b: 0.45, Td: 126, c: "#f5f5f4" },
  };
  const PR = {
    inv_br: { n: "Fe–36Ni – гууль (термостатын)", a1: 1.2, a2: 19.0, E1: 141, E2: 100, c1: "#a8a29e", c2: "#d9b44a" }, st_br: { n: "Ган – гууль", a1: 11.7, a2: 19.0, E1: 200, E2: 100, c1: "#94a3b8", c2: "#d9b44a" },
    inv_st: { n: "Fe–36Ni – ган", a1: 1.2, a2: 11.7, E1: 141, E2: 200, c1: "#a8a29e", c2: "#94a3b8" }, st_al: { n: "Ган – хөнгөнцагаан", a1: 11.7, a2: 23.1, E1: 200, E2: 70, c1: "#94a3b8", c2: "#e2e8f0" },
  };
  // битүүмжлэл: 20 °C … бэхжих цэг хүртэлх дундаж α (сургалтын, ойролцоо)
  const SG = { sl: { n: "Натри-шохойн шил", a: 9.4, E: 72, nu: 0.22, Ts: 510 }, bs: { n: "Боросиликат шил", a: 3.6, E: 64, nu: 0.2, Ts: 515 } };
  const SM = { pt: { n: "Цагаан алт Pt", a: 9.4, c: "#e5e7eb" }, w: { n: "Вольфрам W", a: 4.5, c: "#9ca3af" }, mo: { n: "Молибден Mo", a: 5.4, c: "#a1a1aa" }, fnc: { n: "Fe–29Ni–17Co хайлш", a: 5.3, c: "#78716c" },
    cu: { n: "Зэс Cu", a: 17.6, c: "#c8734a" }, inv: { n: "Fe–36Ni хайлш", a: 2.0, c: "#a8a29e" } };
  const ROD = 0.55, DX = -4.4, BX = 0.4, SX = 4.6, LD = 0.5;
  const VIEW = { dil: [[-3.5, 2.7, 4.6], [-3.4, 0.9, -0.2]], bim: [[0.5, 2.3, 3.9], [0.4, 1.2, 0]], seal: [[4.8, 2.3, 4.4], [4.75, 1.0, 0]] };
  let seed = newSeed(), nm = 0, recA = [], recB = [], recS = [], prevRun = [], job = null, lastS = null;
  const run = { on: false, T: 20, mt: "al", eps: 0, pts: [], dead: false, nx: 20, Tend: 300 };
  const bm = { T: 20 };
  const alphaAt = (m, T) => { if (m.Tc && T > m.Tc) return Math.min(11, m.a + (T - m.Tc) * 0.05); if (m.Tg && T > m.Tg) return (m.a + m.b * (m.Tg - 20)) * 3; return m.a + m.b * (T - 20); };
  const tEnd = (m) => Math.min(+P.Tmax, m.Tlim || 1000, m.Td ? m.Td + 12 : 1000);

  /* ---- 3D: дилатометр ---- */
  X.add(X.rbox(2.6, 0.12, 0.9, 0.03, "#334155", { r: 0.5 }), DX + 0.3, 0, 0); [-0.5, 0.5].forEach((s) => X.add(X.box(0.12, 0.5, 0.5, "#475569"), DX + s, 0.12, 0));
    X.add(X.box(0.06, 0.4, 0.3, "#64748b"), DX - 0.5, 0.8, 0);
  const shell = X.cyl(0.38, 0.38, 1.4, own(X, "#cbd5e1", { op: 0.32, r: 0.3 }), { seg: 32, open: true }); shell.rotation.z = -Math.PI / 2; shell.position.set(DX - 0.7, 1.0, 0); X.g.add(shell);
  const ftM = own(X, "#7f1d1d", { e: "#ff5a1f", ei: 0, r: 0.8, op: 0.42, side: true }), ftube = X.cyl(0.2, 0.2, 1.3, ftM, { seg: 24, open: true }); ftube.rotation.z = -Math.PI / 2;
    ftube.position.set(DX - 0.65, 1.0, 0); X.g.add(ftube);
  X.tag(shell, "Хоолойт зуух (≤ 1000 °C), задгай харагдац");
  const smpM = own(X, "#cbd5e1", { r: 0.4, m: 0.3 }), smp = X.cyl(0.05, 0.05, LD, smpM); smp.rotation.z = -Math.PI / 2; smp.position.set(DX - 0.45, 1.0, 0); X.g.add(smp); X.tag(smp, "Дээж L₀ = 50 мм");
  const rod = X.cyl(0.02, 0.02, 1.0, "#f1f5f9", { r: 0.2 }); rod.rotation.z = -Math.PI / 2; X.g.add(rod); X.tag(rod, "Кварцын түлхүүр саваа (α = 0.55·10⁻⁶/К)");
  X.tag(X.add(X.box(0.4, 0.32, 0.32, "#1f2937", { r: 0.4 }), DX + 1.25, 0.84, 0), "Индуктив шилжилт мэдрэгч (LVDT, 0.05 мкм)"); X.add(X.box(0.1, 0.72, 0.1, "#475569"), DX + 1.25, 0.12, 0);
  const dcon = X.device({ w: 1.5, h: 0.9, d: 0.9, color: "#e2e8f0", label: "Дилатометр", screen: { w: 1.2, h: 0.45, y: 0.58, px: 320 } }); X.add(dcon.g, DX + 2.45, 0, -0.55, -0.45); X.tag(dcon.g, "Удирдлага: T, ΔL");
  /* ---- 3D: биметалл (тосны ванн) ---- */
  const bhp = X.hotplate({ color: "#f1f5f9" }); X.add(bhp.g, BX, 0, 0); X.tag(bhp.g, "Халаагч (термостат)");
  const bath = X.vessel("beaker", { r: 0.55, h: 1.5, color: "#fde68a", op: 0.28, level: 0.85 }); X.add(bath.g, BX, bhp.topY, 0); X.tag(bath.g, "Силикон тосны ванн (≤ 200 °C)");
  const by0 = bhp.topY + 0.15; X.add(X.box(0.16, 0.14, 0.16, "#1f2937", { m: 0.4 }), BX - 0.2, by0 - 0.12, 0);
  const NS = 24, segG = new T.BoxGeometry(0.014, 1.0 / NS + 0.002, 0.12), L1 = imesh(X, segG, own(X, "#a8a29e", { m: 0.8, r: 0.3 }), NS), L2m = imesh(X, segG, own(X, "#d9b44a", { m: 0.8, r: 0.3 }), NS);
  X.tag(L1, "Биметалл хавтан: бага α-тай давхарга"); X.tag(L2m, "Биметалл хавтан: их α-тай давхарга (L = 100 мм)");
  const rul = canvasMat(X, 512, 64, { basic: true }); { const c = rul.ctx; c.fillStyle = "#fefce8"; c.fillRect(0, 0, 512, 64); for (let mm = 0; mm <= 50; mm++) { const x = 6 + mm * 10;
    c.fillStyle = "#0f172a"; c.fillRect(x, 0, mm % 10 ? 1 : 2, mm % 5 ? 14 : 24); if (mm % 10 === 0) txt(c, String(mm), x + 3, 40, { f: F(18, 700) }); } rul.tex.needsUpdate = true; }
  const ruler = new T.Mesh(new T.PlaneGeometry(0.512, 0.064), rul.mat); ruler.position.set(BX - 0.2 + 0.25, by0 + 1.08, -0.08); X.g.add(ruler); X.tag(ruler, "Хэмжих шугам (мм)");
  /* ---- 3D: битүүмжлэл, поляриметр ---- */
  const burn = X.burner(); X.add(burn.g, SX - 1.25, 0, -0.2); X.tag(burn.g, "Хийн горелк — шилийг металлд хайлуулж наах");
  X.add(X.rbox(0.9, 1.6, 0.2, 0.04, "#1f2937", { r: 0.5 }), SX, 0, -0.7); const lbox = new T.Mesh(new T.PlaneGeometry(0.7, 0.7), basic(X, "#f8fafc", 1)); lbox.position.set(SX, 1.0, -0.59); X.g.add(lbox);
  const pz = (z, n, op) => { const d = new T.Mesh(new T.CircleGeometry(0.42, 40), own(X, "#1e293b", { op, side: true })); d.position.set(SX, 1.0, z); X.g.add(d); X.tag(d, n); };
  pz(-0.45, "Поляризатор", 0.35); pz(0.32, "Анализатор (огтлолцсон)", 0.14);
  const fr = canvasMat(X, 256, 256, { basic: true }), bead = new T.Mesh(new T.CircleGeometry(0.3, 48), fr.mat); bead.position.set(SX, 1.0, -0.06); X.g.add(bead);
    X.tag(bead, "Шилэн бөмбөлөг дэх металл утас — фотоуян зураас");
  const wM = own(X, "#c8734a", { m: 0.9, r: 0.3 }), wire = X.cyl(0.025, 0.025, 0.5, wM); wire.rotation.x = Math.PI / 2; wire.position.set(SX, 1.0, -0.31); X.g.add(wire);
    X.add(X.box(0.04, 0.7, 0.04, "#475569"), SX, 0, -0.06);
  X.add(X.cyl(0.04, 0.05, 0.55, "#475569"), SX + 0.9, 0, 0.1); const sscr = X.screen(0.8, 0.4, { px: 256 }); sscr.mesh.position.set(SX + 0.9, 0.8, 0.12); X.g.add(sscr.mesh);
    X.tag(sscr.mesh, "Компенсатороор тооцсон хүчдэл σ");

  /* ---- тооцоо, харагдац ---- */
  const C_HOT = X.col("#ff8c2a"), C_WARM = X.col("#ff3b1f"); let smpC = "", pairC = "", bathQ = -1;
  function dilVis() {
    const m = DM[run.mt], ex = 1 + run.eps * 150; smp.scale.set(1, ex, 1); if (smpC !== m.c) { smpC = m.c; smpM.color.copy(X.col(m.c)); } const xe = DX - 0.45 + LD * ex; rod.position.set(xe, 1.0, 0);
      rod.scale.set(1, (DX + 1.05 - xe), 1);
    ftM.emissive.copy(run.T > 600 ? C_HOT : C_WARM); ftM.emissiveIntensity = clamp((run.T - 300) / 500, 0, 1.4);
  }
  const kap = (pr, dT, h) => { const p = PR[pr], n = p.E1 / p.E2, da = (p.a2 - p.a1) * 1e-6; return 24 * da * dT / (h * 1e-3 * (14 + n + 1 / n)); };
  const defl = (pr, T, h) => { const k = kap(pr, T - 20, h), L = 0.1; return Math.abs(k) < 1e-9 ? 0 : (1 - Math.cos(k * L)) / k * 1000; };
  function bimVis() {
    const p = PR[P.pair], k = kap(P.pair, bm.T - 20, +P.hb) / 10, x0 = BX - 0.2, y0 = by0, Ls = 1.0 / NS, td = 0.014;
    if (pairC !== P.pair) { pairC = P.pair; L1.material.color.copy(X.col(p.c1)); L2m.material.color.copy(X.col(p.c2)); }
    for (let i = 0; i < NS; i++) { const s = (i + 0.5) * Ls, th = k * s, x = Math.abs(k) < 1e-6 ? x0 + k * s * s / 2 : x0 + (1 - Math.cos(th)) / k,
      y = Math.abs(k) < 1e-6 ? y0 + s : y0 + Math.sin(th) / k, nx = Math.cos(th), ny = -Math.sin(th);
      putE(L1, i, x + nx * td / 2, y + ny * td / 2, 0, 1, 0, 0, -th); putE(L2m, i, x - nx * td / 2, y - ny * td / 2, 0, 1, 0, 0, -th); }
    U(L1); U(L2m); const bq = Math.round(bm.T / 5); if (bq !== bathQ) { bathQ = bq; bath.setColor(mixHex("#fde68a", "#f59e0b", clamp((bm.T - 20) / 180, 0, 1)), 0.3); } bhp.set(clamp((+P.Tb - 20) / 180, 0, 1));
  }
  const sealS = (g, m) => { const G = SG[g], d = (SM[m].a - G.a) * 1e-6; return G.E * 1e3 * d * (G.Ts - 20) / (1 - G.nu) * 0.25; };
  function drawSeal(s, show) {
    const c = fr.ctx, R0 = show ? 30 * Math.abs(s) : 0, cr = show && Math.abs(s) > 25; c.fillStyle = "#050505"; c.fillRect(0, 0, 256, 256);
    for (let r = 128; r >= 12; r -= 2) { c.beginPath(); c.arc(128, 128, r, 0, TAU); c.fillStyle = retHex(R0 * (12 / r) ** 2 * 3); c.fill(); }
    if (show && Math.abs(s) > 3) { c.globalAlpha = 0.85; c.fillStyle = "#050505"; for (const a of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) { c.beginPath(); c.moveTo(128, 128);
      c.arc(128, 128, 128, a - 0.12, a + 0.12); c.closePath(); c.fill(); } c.globalAlpha = 1; }
    c.beginPath(); c.arc(128, 128, 11, 0, TAU); c.fillStyle = SM[P.mtl].c; c.fill(); wM.color.copy(X.col(SM[P.mtl].c));
    if (cr) { c.strokeStyle = "#fef3c7"; c.lineWidth = 2; for (let i = 0; i < 5; i++) { const a = hash(i * 2.7 + seed % 97) * TAU; c.beginPath();
      c.moveTo(128 + Math.cos(a) * 13, 128 + Math.sin(a) * 13); c.lineTo(128 + Math.cos(a + 0.2) * 70, 128 + Math.sin(a + 0.2) * 70); c.lineTo(128 + Math.cos(a) * 120, 128 + Math.sin(a) * 120); c.stroke(); } }
    fr.tex.needsUpdate = true;
    sscr.set(show ? [`σ ≈ ${nf(s, 1)} МПа`, Math.abs(s) <= 10 ? "НАЙДВАРТАЙ" : Math.abs(s) <= 25 ? "ЭРСДЭЛТЭЙ" : "ХАГАРСАН"] : ["σ = —", "битүүмжлээгүй"]);
  }
  let dirtyD = true;
  function drawDil() { dcon.scr.set([`T = ${nf(run.T, 1)} °C`, `ΔL = ${nf((run.eps - ROD * 1e-6 * (run.T - 20)) * LD * 1e5, 2)} мкм`,
    run.on ? "халааж байна" : run.dead ? "зогссон (зөөлөрсөн)" : "бэлэн"]); dirtyD = false; }
  const nz = (sd) => sd * gN(seed, nm++);
  function stepRun(dt) {
    const m = DM[run.mt], te = run.Tend; let dT = 30 * dt;
    while (dT > 0 && run.on) { const d = Math.min(dT, 2); dT -= d; const T0 = run.T; run.T += d; run.eps += alphaAt(m, (T0 + run.T) / 2) * 1e-6 * d;
      if (m.Td && run.T > m.Td) run.eps -= 400e-6 * d / 10;
      if (run.T >= run.nx) { run.nx += Math.max(2, (te - 20) / 110); const e = run.eps - ROD * 1e-6 * (run.T - 20) + nz(1.5e-6); run.pts.push([+run.T.toFixed(1), +(e * 1000).toFixed(5)]);
        if (P.tk === "dil") X.plot(0, run.pts[run.pts.length - 1][0], run.pts[run.pts.length - 1][1]); }
      if (run.T >= te) { run.on = false; run.dead = !!(m.Td && run.T > m.Td); X.act("run", { n: "Дилатометр: халаах", on: false });
        X.note(run.dead ? "Дээж зөөлөрч түлхүүр саваа шахав — туршилт зогслоо (зөөлрөлтийн цэг)" : `Халаалт ${nf(run.T, 0)} °C-т дууслаа — «α тооцох»`, run.dead); X.step(0); } }
    dirtyD = true;
  }
  function fitR(a, b) { const L2 = run.pts.filter((p) => p[0] >= a && p[0] <= b); if (L2.length < 3) return null; const f = X.linfit(L2); return f ? { ...f, n: L2.length } : null; }
  function calcA() {
    const m = DM[run.mt]; if (run.pts.length < 5) { X.note("Эхлээд дээжийг халааж ΔL(T)-г бүртгэ", true); return; }
    const Tl = run.pts[run.pts.length - 1][0], T2 = Math.min(Tl, m.Tg ? m.Tg - 20 : 1e4, m.Td ? m.Td - 20 : 1e4, m.Tc ? m.Tc - 10 : 1e4, Tl >= 300 ? 300 : Tl), f = fitR(25, T2);
    if (!f) { X.note("Хэмжилтийн муж хэт богино — Tmax-ийг ихэсгэ", true); return; }
    const aApp = f.a * 1000, aCor = aApp + ROD, ref = m.a + m.b * (T2 - 20) / 2;
    let tg = NaN; if (m.Tg && Tl > m.Tg + 10) { const f1 = fitR(m.Tg - 70, m.Tg - 8), f2 = fitR(m.Tg + 6, Math.min(Tl, (m.Td || 1e4) - 4));
      if (f1 && f2 && Math.abs(f1.a - f2.a) > 1e-9) tg = (f2.b - f1.b) / (f1.a - f2.a); }
    recA.push({ mt: run.mt, T2: +T2.toFixed(0), aApp: +aApp.toFixed(3), aCor: +aCor.toFixed(3), ref: +ref.toFixed(3), tg: Number.isFinite(tg) ? +tg.toFixed(1) : null }); if (recA.length > 30) recA.shift();
    X.row(["Дилатометр", m.n, `20–${nf(T2, 0)} °C`, `α_харагдах = ${nf(aApp, 2)}·10⁻⁶/К`, `α = ${nf(aCor, 2)} (+0.55 засвар) ↔ лавлах ${nf(ref, 2)}·10⁻⁶/К, Δ = ${nf(100 * (aCor / ref - 1),
      1)} %${Number.isFinite(tg) ? `; T_g ≈ ${nf(tg, 0)} °C` : ""}`]);
    X.step(1);
  }
  function recBim() {
    const d = defl(P.pair, bm.T, +P.hb) + nz(0.05); recB.push({ pair: P.pair, h: +P.hb, T: +bm.T.toFixed(1), d: +d.toFixed(3) }); if (recB.length > 40) recB.shift();
    const k = kap(P.pair, bm.T - 20, +P.hb); X.row(["Биметалл", PR[P.pair].n, `T = ${nf(bm.T, 1)} °C, h = ${nf(+P.hb, 1)} мм`, `үзүүрийн хазайлт δ = ${nf(d, 2)} мм`, `κ = ${nf(k,
      3)} м⁻¹ (Тимошенко), δ_онол = ${nf(defl(P.pair, bm.T, +P.hb), 2)} мм`]);
    plotB(); X.step(2);
  }
  function doSeal(g, m) {
    const s = sealS(g, m) * (1 + 0.03 * gN(seed, nm++)), st = Math.abs(s) <= 10 ? "найдвартай" : Math.abs(s) <= 25 ? "эрсдэлтэй" : "хагарсан";
    lastS = { g, m, s: +s.toFixed(2) }; recS.push({ g, m, s: +s.toFixed(2) }); if (recS.length > 20) recS.shift(); drawSeal(s, true);
    X.row(["Битүүмжлэл", `${SG[g].n} + ${SM[m].n}`, `Δα = ${nf(SM[m].a - SG[g].a, 1)}·10⁻⁶/К, ΔT = ${SG[g].Ts - 20} °C`, `σ ≈ ${nf(s,
      1)} МПа (${Math.abs(s) < 0.05 ? "хүчдэлгүй" : Math.abs(s) <= 10 ? (s > 0 ? "заагт бага радиал суналт" : "шилэнд бага тангенциал суналт")
        : s > 0 ? "металл илүү агшиж заагт радиал суналт — салах" : "шил илүү агшиж тангенциал суналт — радиал хагарал"})`, st]);
    plotS(); X.step(3); X.note(`${SM[m].n} — ${SG[g].n}: ${st}`, st !== "найдвартай");
  }

  /* ---- график ---- */
  function plotD() { if (P.tk !== "dil") return; X.plotSet(0, run.pts); X.plotSet(1, prevRun); }
  function plotB() { if (P.tk !== "bim") return; X.plotSet(0, recB.filter((r) => r.pair === P.pair && r.h === +P.hb).sort((a, b) => a.T - b.T).map((r) => [r.T, r.d])); const o = []; for (let T = 20;
    T <= 200; T += 10) o.push([T, +defl(P.pair, T, +P.hb).toFixed(3)]); X.plotSet(1, o); }
  function plotS() { if (P.tk !== "seal") return; const best = {}; recS.forEach((r) => (best[r.g + r.m] = r));
    X.bars(Object.values(best).map((r) => [`${r.g === "sl" ? "НШ" : "БС"}+${SM[r.m].n.split(" ").pop()}`, r.s, Math.abs(r.s) <= 10 ? "#16a34a" : Math.abs(r.s) <= 25 ? "#f59e0b" : "#dc2626"])); }
  function setChart() {
    X.bars(null);
    if (P.tk === "bim") { X.chartCfg({ x: "Температур T, °C", y: "Үзүүрийн хазайлт δ, мм", type: "both", series: [{ n: "хэмжсэн", c: "#2563eb" }, { n: "Тимошенко", c: "#94a3b8" }], xr: [20, 200],
      yr: null, lines: [], logy: false }); plotB(); return; }
    if (P.tk === "seal") { X.chartCfg({ x: "Шил + металл", y: "Хүчдэл σ, МПа", type: "line", series: [{ n: "" }], xr: null, yr: null, lines: [{ y: 10, n: "+10 МПа", c: "#dc2626" }, {
      y: -10, n: "−10", c: "#dc2626" }], logy: false }); plotS(); return; }
    X.chartCfg({ x: "Температур T, °C", y: "ΔL/L₀ (саваа засваргүй), ‰", type: "line", series: [{ n: DM[run.mt].n, c: "#2563eb" }, { n: "өмнөх", c: "#94a3b8" }], xr: null, yr: null, lines: [], logy: false }); plotD();
  }
  function ensure(tk) { if (P.tk !== tk) { X.setParam("tk", tk); X.view(...VIEW[tk]); setChart(); } }
  function summary() {
    const mats = new Set(recA.map((r) => r.mt)), cls = new Set([...mats].map((k) => DM[k].cl)), good = recA.filter((r) => Math.abs(r.aCor / r.ref - 1) <= 0.05), gm = new Set(good.map((r) => r.mt));
    const tg = recA.find((r) => r.tg != null && Math.abs(r.tg - DM[r.mt].Tg) <= 15);
    const bOk = Object.keys(PR).find((k) => { const L2 = recB.filter((r) => r.pair === k); const hs = [...new Set(L2.map((r) => r.h))]; return hs.some((h) => { const Q = L2.filter((r) => r.h === h);
      if (new Set(Q.map((r) => r.T)).size < 3) return false;
      const f = X.linfit(Q.map((r) => [r.T, r.d])), th = (defl(k, 200, h) - defl(k, 20, h)) / 180; return f && Math.abs(f.a / th - 1) <= 0.1; }); });
    const match = recS.find((r) => Math.abs(r.s) <= 10), crack = recS.find((r) => Math.abs(r.s) > 25);
    const sc = score([
      [mats.size >= 4 && cls.size >= 3, 25, `α-г ≥ 4 материал, ≥ 3 ангилалд хэмжсэн (${[...cls].join(", ") || "—"}; ${mats.size} материал)`],
      [gm.size >= 3, 15, `Түлхүүр савааны засвартай α лавлахаас ≤ 5 % — ${gm.size} материал`],
      [!!tg, 15, `Шилжилтийн температурыг тэлэлтийн муруйн хугарлаар олсон${tg ? `: ${DM[tg.mt].n} T_g ≈ ${nf(tg.tg, 0)} °C (сургалтын ${DM[tg.mt].Tg})` : ""}`],
      [!!bOk, 20, `Биметалл: ≥ 3 температурт хазайлт, налуу Тимошенкогийн онолоос ≤ 10 %${bOk ? ` (${PR[bOk].n})` : ""}`],
      [!!(match && crack), 25, `Хос материал: тохирсон битүүмжлэл (|σ| ≤ 10 МПа${match ? ` — ${SG[match.g].n} + ${SM[match.m].n}` : ""}) ба хагарсан тохиолдол харьцуулсан`],
    ]);
    X.step(4);
    X.result(`<b>Материалын дулааны шинж — ${sc.s}/100</b><br>${sc.html}<br><small>Лавлах α (10⁻⁶/К, 20 °C): Al 23.1, Cu 16.5, ган 11.7, Fe–36Ni 1.2, натри-шохойн шил 9.0, боросиликат 3.3, кварцын шил ` +
      `0.55, Al₂O₃ ≈ 7–8, ПММА ≈ 75, HDPE 100–200. Битүүмжлэлийн тоо — сургалтын.</small>`);
  }

  const g6 = gate(6);
  const I = {
    title: "Шугаман тэлэлтийн коэффициент (дилатометр), биметалл хавтан, дулааны хүчдэл, хос материал сонгох",
    goal: "Түлхүүр саваат <b>дилатометрээр</b> металл, шил, керамик, полимерийн <b>шугаман тэлэлтийн коэффициент α</b>-г хэмжиж, саваа засвар хийж лавлахтай харьцуулах, шил ба полимерийн <b>шилжилтийн " +
      "температурыг</b> муруйн хугарлаас олох; <b>биметалл хавтангийн</b> хазайлтыг Тимошенкогийн томьёотой харьцуулах; шил–металл битүүмжлэлд <b>дулааны хүчдэлийг</b> фотоуян аргаар үнэлж тохирох " +
      "<b>хос материалыг</b> сонгох.",
    kit: ["Түлхүүр саваат дилатометр (кварцын саваа, LVDT 0.05 мкм, зуух ≤ 1000 °C)", "Дээж L₀ = 50 мм: Al, Cu, ган, Fe–36Ni, 3 шил, Al₂O₃, шаазан, ПММА, HDPE",
      "Биметалл хавтан 100 × 12 мм (4 хос), силикон тосны ванн, хэмжих шугам", "Хийн горелк, Pt, W, Mo, Fe–Ni–Co, Cu, Fe–36Ni утас, поляриметр (огтлолцсон поляризатор)"],
    theory: "<p><b>Шугаман тэлэлт:</b> ΔL/L₀ = α·ΔT; α = (1/L₀)·dL/dT. Атомын хоорондын потенциалын тэгш бус байдлаас — холбоо сул (бага хайлах T) материал их тэлнэ: полимер &gt; металл &gt; керамик " +
      "&gt; кварцын шил. Fe–36Ni хайлшийн бага α нь Кюрийн цэгээс доош соронзон эзлэхүүний нөлөө.</p>" +
      "<p><b>Түлхүүр саваа засвар:</b> мэдрэгч дээж ба кварцын савааны тэлэлтийн зөрүүг хэмжинэ → α = α<sub>харагдах</sub> + α<sub>саваа</sub> (0.55·10⁻⁶/К). Шил, аморф полимерт T<sub>g</sub>-ээс дээш " +
        "α ~3 дахин өснө; зөөлрөлтийн цэгт дээж саваанд дарагдаж муруй уруудна.</p>" +
      "<p><b>Биметалл</b> (Тимошенко, ижил зузаан): κ = 6Δα·ΔT(1+m)²/(h[3(1+m)² + (1+mn)(m² + 1/(mn))]), m = 1, n = E₁/E₂; үзүүрийн хазайлт δ ≈ κL²/2. Хавтан бага α-тай тал руугаа махийна.</p>" +
      "<p><b>Дулааны хүчдэл:</b> бэхэлсэн саваанд σ = EαΔT; битүүмжлэлд σ ≈ E<sub>шил</sub>·Δα·ΔT/(1 − ν)·k (k ≈ 0.25 — нимгэн утасны геометр, сургалтын). Шил суналтад ~10 МПа-аас хагарна → α-г " +
        "тааруулна: натри-шохойн шил — Pt, боросиликат — W. Хүчдэлийн давхар хугарал огтлолцсон поляризаторт өнгөт зураас болно.</p>",
    safety: "Зуух, тосны ванн, горелкийн халуун гадаргууд хүрэхгүй — халуунд тэсвэртэй бээлий; силикон тосыг 200 °C-аас дээш бүү халаа (утаа, гал авалцах). Хийн горелкийг асаахаас өмнө шланг шалга, " +
      "ойр шатамхай зүйл бүү тавь. Хагарсан шилний хэлтэрхий хурц — хамгаалах шил зүү. Полимерийн дээж зөөлрөхөд утаа гарна — агааржуулалт.",
    steps: ["«Дилатометр»: материал, Tmax-аа сонгож халааж ΔL/L₀(T)-г бүртгэ", "«α тооцох» — савааны засвартай α-г лавлахтай харьцуул; шил/ПММА-г T_g-ээс дээш халааж хугарлыг ол",
      "«Биметалл»: ванны температурыг өөрчилж үзүүрийн хазайлтыг 3+ цэгт хэмж, Тимошенкотой харьцуул",
        "«Битүүмжлэл»: шил ба металл утсаа сонгож хайлуулж наагаад фотоуян зурааснаас σ-г үнэл — тохирох хосыг ол", "«Дүгнэлт» — оноо, лавлахтай харьцуулалт"],
    params: [
      { k: "tk", n: "Хэсэг", opts: [["dil", "Дилатометр (α, T_g)"], ["bim", "Биметалл хавтан"], ["seal", "Дулааны хүчдэл, хос материал"]], v: "dil" },
      { k: "dm", n: "Дээж (дилатометр)", opts: Object.keys(DM).map((k) => [k, `${DM[k].n} — ${DM[k].cl}`]), v: "al" },
      { k: "Tmax", n: "Халаах дээд температур", u: "°C", min: 100, max: 1000, step: 10, v: 300 },
      { k: "pair", n: "Биметаллын хос", opts: Object.keys(PR).map((k) => [k, PR[k].n]), v: "inv_br" },
      { k: "Tb", n: "Ванны температур", u: "°C", min: 20, max: 200, step: 5, v: 20 },
      { k: "hb", n: "Хавтангийн нийт зузаан h", u: "мм", min: 0.5, max: 2, step: 0.1, v: 1 },
      { k: "gl2", n: "Битүүмжлэх шил", opts: Object.keys(SG).map((k) => [k, SG[k].n]), v: "sl" },
      { k: "mtl", n: "Металл утас", opts: Object.keys(SM).map((k) => [k, SM[k].n]), v: "cu" },
    ],
    actions: [{ k: "run", n: "Дилатометр: халаах", icon: "play", pri: true }, { k: "alpha", n: "α тооцох", icon: "zap" }, { k: "bm", n: "Хазайлт хэмжих", icon: "rec" }, {
      k: "seal", n: "Хайлуулж наах, хүчдэл үнэлэх", icon: "zap" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Температур T, °C", y: "ΔL/L₀ (саваа засваргүй), ‰", type: "line", series: [{ n: "дээж", c: "#2563eb" }, { n: "өмнөх", c: "#94a3b8" }] },
    cols: ["Хэсэг", "Дээж", "Нөхцөл", "Хэмжсэн", "Тооцоо"],
    view: { pos: VIEW.dil[0], target: VIEW.dil[1] },
    reset() { seed = newSeed(); nm = 0; recA = []; recB = []; recS = []; prevRun = []; job = null; lastS = null; Object.assign(run, { on: false, T: 20, mt: P.dm, eps: 0, pts: [], dead: false, nx: 20,
      Tend: tEnd(DM[P.dm]) }); bm.T = +P.Tb;
      burn.set(0); dilVis(); bimVis(); drawSeal(0, false); X.clearRows(); X.result(null); setChart(); dirtyD = true; X.act("run", { n: "Дилатометр: халаах", on: false }); },
    onParam(k) {
      if (k === "tk") { X.view(...VIEW[P.tk]); setChart(); return; }
      if (k === "dm" || k === "Tmax") { if (!run.on) { if (run.pts.length) prevRun = run.pts.slice(); Object.assign(run, { T: 20, mt: P.dm, eps: 0, pts: [], dead: false, nx: 20,
        Tend: tEnd(DM[P.dm]) }); dilVis(); } ensure("dil"); plotD(); dirtyD = true; return; }
      if (k === "pair" || k === "Tb" || k === "hb") { ensure("bim"); bimVis(); plotB(); return; }
      if (k === "gl2" || k === "mtl") { ensure("seal"); drawSeal(0, false); }
    },
    onAction(k) {
      if (k === "chk") return summary();
      if (k === "run") { ensure("dil"); if (run.on) { run.on = false; X.act("run", { n: "Үргэлжлүүлэх", on: false }); return; }
        if (run.T >= run.Tend - 0.5 || run.dead || run.mt !== P.dm) { if (run.pts.length) prevRun = run.pts.slice(); Object.assign(run, { T: 20, mt: P.dm, eps: 0, pts: [], dead: false, nx: 20,
          Tend: tEnd(DM[P.dm]) }); plotD(); }
        run.on = true; X.act("run", { n: "Халаалт зогсоох", on: true }); return; }
      if (k === "alpha") { ensure("dil"); calcA(); return; }
      if (k === "bm") { ensure("bim"); recBim(); return; }
      if (k === "seal") { ensure("seal"); if (job) return X.note("Өмнөх үйлдэл дуусаагүй байна", true); job = { k: "seal", t: 0, dur: 2.4, g: P.gl2, m: P.mtl }; drawSeal(0, false); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (run.on) stepRun(dt);
      const tb = +P.Tb; if (Math.abs(bm.T - tb) > 0.01) { bm.T += (tb - bm.T) * Math.min(1, dt * 1.5); if (Math.abs(bm.T - tb) < 0.05) bm.T = tb; bimVis(); }
      if (job) { job.t += dt; burn.set(job.t < job.dur * 0.6 ? 1 : 0); if (job.t >= job.dur) { const jb = job; job = null; burn.set(0); doSeal(jb.g, jb.m); } }
      dilVis(); if (g6(dt) && dirtyD) drawDil();
    },
    read() {
      if (P.tk === "bim") { const k = kap(P.pair, bm.T - 20, +P.hb); return [["Хос", PR[P.pair].n], ["Ванны T", nf(bm.T, 1), "°C"], ["Δα", nf(PR[P.pair].a2 - PR[P.pair].a1, 1), "·10⁻⁶/К"],
        ["Муруйлт κ (онол)", nf(k, 3), "м⁻¹"], ["Хазайлт δ", nf(defl(P.pair, bm.T, +P.hb), 2), "мм"], ["Бүртгэл", String(recB.length)]]; }
      if (P.tk === "seal") { const s = sealS(P.gl2, P.mtl); return [["Шил", SG[P.gl2].n], ["Металл", SM[P.mtl].n], ["α шил / металл", `${SG[P.gl2].a} / ${SM[P.mtl].a}`, "·10⁻⁶/К"], ["Δα",
        nf(SM[P.mtl].a - SG[P.gl2].a, 1), "·10⁻⁶/К"],
        ["Хэмжсэн σ", lastS && lastS.g === P.gl2 && lastS.m === P.mtl ? nf(lastS.s, 1) : "—", "МПа"], ["Бэхэлсэн ган саваа ΔT = 100 °C", nf(200e3 * 11.7e-6 * 100, 0), "МПа"]]; }
      const m = DM[run.mt], last = run.pts[run.pts.length - 1], ra = recA.length ? recA[recA.length - 1] : null;
      return [["Дээж", m.n], ["Ангилал", m.cl], ["T", nf(run.T, 1), "°C"], ["ΔL (засваргүй)", last ? nf(last[1] * LD * 100, 2) : "0.00", "мкм"], ["ΔL/L₀", last ? nf(last[1], 4) : "0.0000", "‰"],
        ["Дээд T (хязгаар)", nf(run.Tend, 0), "°C"],
        ["Сүүлийн α (засвартай)", ra ? nf(ra.aCor, 2) : "—", "·10⁻⁶/К"]];
    },
    busy: () => run.on || !!job,
    snap: () => ({ tk: P.tk, seed, nm, recA: recA.slice(-30), recB: recB.slice(-40), recS: recS.slice(-20), prev: prevRun.slice(-120), lastS,
      run: { on: run.on, T: +run.T.toFixed(3), mt: run.mt, eps: +run.eps.toFixed(9), pts: run.pts.slice(-120), dead: run.dead, nx: +run.nx.toFixed(3), Tend: run.Tend }, bmT: +bm.T.toFixed(3),
        job: job ? { t: +job.t.toFixed(3), g: job.g, m: job.m } : null }),
    load(s) {
      if (!s || typeof s !== "object") return;
      const ob = (v) => v && typeof v === "object", pts = (v) => arr(v, 120).filter(Array.isArray).map((q) => [num(q[0], 0, 1100, 20), num(q[1], -100, 100, 0)]);
      seed = (num(s.seed, 1, 4294967295, seed) >>> 0) || 1; nm = Math.round(num(s.nm, 0, 1e6, 0));
      recA = arr(s.recA, 30).filter(ob).map((r) => ({ mt: oneOf(r.mt, Object.keys(DM), "al"), T2: num(r.T2, 0, 1000, 300), aApp: num(r.aApp, -50, 500, 0), aCor: num(r.aCor, -50, 500, 0),
        ref: num(r.ref, 0.01, 500, 1), tg: r.tg == null ? null : num(r.tg, 0, 1000, 0) }));
      recB = arr(s.recB, 40).filter(ob).map((r) => ({ pair: oneOf(r.pair, Object.keys(PR), "inv_br"), h: num(r.h, 0.5, 2, 1), T: num(r.T, 0, 250, 20), d: num(r.d, -100, 100, 0) }));
      recS = arr(s.recS, 20).filter(ob).map((r) => ({ g: oneOf(r.g, Object.keys(SG), "sl"), m: oneOf(r.m, Object.keys(SM), "cu"), s: num(r.s, -1000, 1000, 0) }));
      lastS = ob(s.lastS) ? { g: oneOf(s.lastS.g, Object.keys(SG), "sl"), m: oneOf(s.lastS.m, Object.keys(SM), "cu"), s: num(s.lastS.s, -1000, 1000, 0) } : null; prevRun = pts(s.prev);
      const r = ob(s.run) ? s.run : {}; Object.assign(run, { on: r.on === true, T: num(r.T, 0, 1100, 20), mt: oneOf(r.mt, Object.keys(DM), P.dm), eps: num(r.eps, -1, 1, 0), pts: pts(r.pts),
        dead: r.dead === true, nx: num(r.nx, 0, 1200, 20), Tend: num(r.Tend, 20, 1100, 300) });
      bm.T = num(s.bmT, 0, 250, +P.Tb); job = ob(s.job) ? { k: "seal", t: num(s.job.t, 0, 3, 0), dur: 2.4, g: oneOf(s.job.g, Object.keys(SG), "sl"), m: oneOf(s.job.m, Object.keys(SM), "cu") } : null;
      X.act("run", { n: run.on ? "Халаалт зогсоох" : "Дилатометр: халаах", on: run.on }); dilVis(); bimVis(); drawSeal(lastS ? lastS.s : 0, !!lastS && lastS.g === P.gl2 && lastS.m === P.mtl);
      const tk = oneOf(s.tk, Object.keys(VIEW), P.tk); if (tk !== P.tk) { X.setParam("tk", tk); X.view(...VIEW[tk]); } setChart(); dirtyD = true;
    },
    dispose() {},
  };
  return I;
};

/* ======================= elec — хувийн эсэргүүцэл: Кельвин/дөрвөн зүүт арга, ρ(T), бүсийн онол ======================= */
M.elec = (X) => {
  const P = X.p, LW = 0.5, AW = Math.PI * 0.0005 ** 2, TW = 5e-4, AE = Math.PI * 0.025 ** 2, TE = 1e-3, UE = 500, QA = 1.602e-19;
  // ρ₂₉₃ (Ом·м), α (1/К) — лавлахаас бөөрөнхийлсөн; хагас дамжуулагч, тусгаарлагчийн загварын тогтмол — сургалтын
  const EM = {
    cu: { n: "Зэс Cu", s: "Cu", cl: "met", r0: 1.68e-8, a: 0.00393, fl: 0.012, c: "#c8734a" }, al: { n: "Хөнгөнцагаан Al", s: "Al", cl: "met", r0: 2.65e-8, a: 0.00429, fl: 0.012, c: "#d1d5db" },
    w: { n: "Вольфрам W", s: "W", cl: "met", r0: 5.6e-8, a: 0.0045, fl: 0.04, c: "#9ca3af" }, nicr: { n: "Нихром Ni–Cr", s: "NiCr", cl: "met", r0: 1.10e-6, a: 0.0001, fl: 0.9, c: "#a8a29e" },
    con: { n: "Константан Cu–Ni", s: "Cu–Ni", cl: "met", r0: 4.9e-7, a: 0.00001, fl: 0.9, c: "#b45309" },
    si: { n: "Цэвэр цахиур Si", s: "Si", cl: "semi", Eg: (T) => 1.17 - 4.73e-4 * T * T / (T + 636), ni3: 1.0e10, mn: 1400, mp: 450, c: "#475569" },
    ge: { n: "Цэвэр германи Ge", s: "Ge", cl: "semi", Eg: (T) => 0.7437 - 4.774e-4 * T * T / (T + 235), ni3: 2.4e13, mn: 3900, mp: 1900, c: "#6b7280" },
    nsi: { n: "n-Si (P, 10¹⁵ см⁻³)", s: "n-Si", cl: "semi", Eg: (T) => 1.17 - 4.73e-4 * T * T / (T + 636), ni3: 1.0e10, mn: 1350, mp: 450, ND: 1e15, c: "#334155" },
    gl: { n: "Натри-шохойн шил", s: "шил", cl: "ins", r0: 1e11, Ea: 0.85, Eg: () => 9, c: "#bfdbfe" }, alu: { n: "Al₂O₃ керамик", s: "Al₂O₃", cl: "ins", r0: 1e14, Ea: 1.0, Eg: () => 8.8, c: "#f5f5f4" },
    ptfe: { n: "Политетрафторэтилен", s: "ПТФЭ", cl: "ins", r0: 1e16, Ea: 0.6, Eg: () => 7.5, c: "#fafafa" },
  };
  const CL = { met: "дамжуулагч", semi: "хагас дамжуулагч", ins: "тусгаарлагч" }, CC = { met: "#d97706", semi: "#2563eb", ins: "#16a34a" };
  const IOPT = [1e-6, 1e-5, 1e-4, 1e-3, 1e-2, 0.1, 1], SX0 = -1.2, BX2 = 5.0;
  const VIEW = { fp: [[-1.2, 3.2, 5.6], [-1.2, 0.8, 0]], rt: [[-1.4, 2.3, 3.4], [-1.4, 0.9, -0.3]], band: [[4.6, 2.6, 5.6], [4.6, 1.75, 0]] };
  let seed = newSeed(), nm = 0, recs = [], seen = new Set(), last = null, sw = null;
  const st = { T: +P.T || 295 };
  /* ---- физик ---- */
  const ni = (m, T) => m.ni3 * (T / 300) ** 1.5 * Math.exp(-m.Eg(T) / (2 * KB * T) + m.Eg(300) / (2 * KB * 300));
  function carriers(m, T) {
    const n_i = ni(m, T); if (!m.ND) return { n: n_i, p: n_i, ni: n_i };
    const Nc = 2.8e19 * (T / 300) ** 1.5, f = (n) => m.ND / (1 + 2 * (n / Nc) * Math.exp(0.045 / (KB * T))) + n_i * n_i / n - n;
    let lo = 0, hi = 20; for (let i = 0; i < 60; i++) { const md = (lo + hi) / 2; if (f(10 ** md) > 0) lo = md; else hi = md; } const n = 10 ** ((lo + hi) / 2); return { n, p: n_i * n_i / n, ni: n_i };
  }
  function rho(k, T) {
    const m = EM[k];
    if (m.cl === "met") return m.r0 * Math.max(m.fl, 1 + m.a * (T - 293));
    if (m.cl === "ins") return Math.min(1e24, m.r0 * Math.exp(m.Ea / KB * (1 / T - 1 / 293)));
    const c = carriers(m, T), mu = (u) => Math.min(4e4, u * (T / 300) ** -1.5); return 1 / (QA * 1e2 * (c.n * mu(m.mn) + c.p * mu(m.mp)));
  }
  const geoK = (k) => EM[k].cl === "met" ? LW / AW : EM[k].cl === "semi" ? 1 / (4.532 * TW) : TE / AE; // R = ρ·geoK
  const idx = (k) => Object.keys(EM).indexOf(k), rc = (k, j) => { const c = EM[k].cl; const u = 0.5 + 0.5 * Math.tanh(gN(seed, 300 + idx(k) * 4 + j)); return c === "met" ? 0.05 + 0.15 * u : 10 + 990 * u; };
  const emf = (k) => 3e-6 * gN(seed, 200 + idx(k));
  const fV = (v) => { const a = Math.abs(v); return a < 1e-3 ? `${nf(v * 1e6, 1)} мкВ` : a < 1 ? `${nf(v * 1e3, 3)} мВ` : `${nf(v, 4)} В`; };
  const fI = (i) => { const a = Math.abs(i); return a >= 1 ? `${nf(i, 3)} А` : a >= 1e-3 ? `${nf(i * 1e3, 3)} мА` : a >= 1e-6 ? `${nf(i * 1e6, 3)} мкА` : a >= 1e-9 ? `${nf(i * 1e9,
    3)} нА` : a >= 1e-12 ? `${nf(i * 1e12, 3)} пА` : `${nf(i * 1e15, 1)} фА`; };
  const quant = (v) => { const a = Math.abs(v), r = a < 0.1 ? 1e-7 : a < 1 ? 1e-6 : 1e-5; return Math.round(v / r) * r; };
  /* ---- 3D: тогтмол температурын тавцан ---- */
  X.tag(X.add(X.cyl(0.45, 0.48, 0.75, "#94a3b8", { m: 0.6, r: 0.3 }), SX0, 0, 0), "Криостат / халаагч тавцан (80–600 К)");
  const plM = own(X, "#b87333", { m: 0.7, r: 0.35, e: "#ff4d1f", ei: 0 }), plate = X.cyl(0.42, 0.42, 0.06, plM); plate.position.set(SX0, 0.75, 0); X.g.add(plate); X.tag(plate, "Зэс тавцан (температур мэдрэгчтэй)");
  const C_CU = X.col("#b87333"), C_FR = X.col("#e0f2fe");
  const gMet = new T.Group(), gSem = new T.Group(), gIns = new T.Group(); [gMet, gSem, gIns].forEach((q) => { q.position.set(SX0, 0.81, 0); X.g.add(q); });
  const rodc = X.cyl(0.05, 0.05, 0.62, "#f5f5f4", { r: 0.8 }); rodc.rotation.z = -Math.PI / 2; rodc.position.set(-0.31, 0.06, 0); gMet.add(rodc);
  const hp = []; for (let i = 0; i <= 240; i++) { const a = i / 240 * TAU * 14; hp.push(new T.Vector3(-0.25 + 0.5 * i / 240, 0.06 + Math.sin(a) * 0.058, Math.cos(a) * 0.058)); }
  const coilM = own(X, "#c8734a", { m: 0.85, r: 0.3 }), coil = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(hp), 480, 0.006, 6, false), coilM); gMet.add(coil);
    X.tag(coil, "Утас d = 1 мм, хүчдэлийн цэг хоорондох урт L = 0.5 м (ороосон)");
  [-0.29, -0.2, 0.2, 0.29].forEach((x, i) => { const pst = X.cyl(0.018, 0.018, 0.14, i === 0 || i === 3 ? "#dc2626" : "#facc15", { m: 0.6 }); pst.position.set(x, 0, 0.1); gMet.add(pst); });
  const wafM = own(X, "#475569", { m: 0.6, r: 0.25 }), waf = X.cyl(0.3, 0.3, 0.012, wafM, { seg: 48 }); gSem.add(waf); X.tag(waf, "Хавтгай дээж t = 0.5 мм");
  const head = X.box(0.5, 0.12, 0.16, "#1f2937", { r: 0.5 }); head.position.set(0, 0.42, 0); gSem.add(head); X.tag(head, "Шугаман дөрвөн зүүт толгой, s = 1 мм");
  [-0.15, -0.05, 0.05, 0.15].forEach((x, i) => { const nd = X.cyl(0.004, 0.008, 0.41, i === 0 || i === 3 ? "#dc2626" : "#facc15", { m: 0.9 }); nd.position.set(x, 0.012, 0); gSem.add(nd); });
  const pst2 = X.box(0.06, 0.6, 0.06, "#475569"); pst2.position.set(0.34, -0.06, 0); gSem.add(pst2); const arm = X.box(0.12, 0.05, 0.05, "#475569"); arm.position.set(0.28, 0.5, 0); gSem.add(arm);
  const insM = own(X, "#bfdbfe", { r: 0.3, op: 0.85 }), disc = X.cyl(0.3, 0.3, 0.04, insM, { seg: 48 }); gIns.add(disc); X.tag(disc, "Дискэн дээж t = 1 мм");
  const el = X.cyl(0.18, 0.18, 0.012, "#cbd5e1", { m: 0.9, r: 0.2 }); el.position.y = 0.04; gIns.add(el); X.tag(el, "Хэмжих электрод ⌀ 50 мм");
  const grd = new T.Mesh(new T.RingGeometry(0.21, 0.27, 48), own(X, "#cbd5e1", { m: 0.9, r: 0.2, side: true })); grd.rotation.x = -Math.PI / 2; grd.position.y = 0.046; gIns.add(grd);
    X.tag(grd, "Хамгаалалтын цагираг — гадаргуугийн гоожилтыг тусгаарлана");
  /* ---- багаж, кабель ---- */
  const src = X.device({ w: 1.5, h: 0.75, d: 1.0, color: "#e2e8f0", label: "Гүйдлийн эх үүсвэр", screen: { w: 1.2, h: 0.4, y: 0.5, px: 320 } }); X.add(src.g, -3.4, 0, -0.5);
    X.tag(src.g, "Тогтмол гүйдлийн эх үүсвэр (±I, 1 мкА – 1 А)");
  const dvm = X.device({ w: 1.5, h: 0.75, d: 1.0, color: "#e2e8f0", label: "Нановольтметр / электрометр", screen: { w: 1.2, h: 0.4, y: 0.5, px: 320 } }); X.add(dvm.g, 0.9, 0, -0.5);
    X.tag(dvm.g, "Нановольтметр (0.1 мкВ, 10 ГОм) / электрометр (1 фА, 500 В)");
  const tct = X.device({ w: 0.9, h: 0.5, d: 0.6, color: "#cbd5e1", label: "T", screen: { w: 0.72, h: 0.28, y: 0.32, px: 256 } }); X.add(tct.g, SX0 - 0.85, 0, -1.3, 0.3); X.tag(tct.g, "Температурын тохируулагч");
  const posts = [-0.3, -0.1, 0.1, 0.3].map((x) => [SX0 + x, 0.45, 0.47]);
  posts.forEach((p, i) => X.add(X.cyl(0.03, 0.03, 0.06, i === 0 || i === 3 ? "#dc2626" : "#facc15", { m: 0.5 }), p[0], p[1] - 0.03, p[2] - 0.02));
  const cI1 = X.wire([-2.8, 0.3, 0.02], posts[0], "#dc2626", { sag: 0.2 }), cI2 = X.wire([-2.65, 0.3, 0.02], posts[3], "#111827", { sag: 0.25 });
  const cV1 = X.wire([0.35, 0.3, 0.02], posts[1], "#facc15", { sag: 0.22 }), cV2 = X.wire([0.5, 0.3, 0.02], posts[2], "#2563eb", { sag: 0.18 });
  const cV1b = X.wire([0.35, 0.3, 0.02], posts[0], "#facc15", { sag: 0.25 }), cV2b = X.wire([0.5, 0.3, 0.02], posts[3], "#2563eb", { sag: 0.2 });
  X.tag(cI1, "Гүйдлийн утас (I+)"); X.tag(cV1, "Хүчдэлийн утас (V+) — гүйдэл бараг гүйхгүй тул утас, контактын уналт орохгүй");
  /* ---- 3D: бүсийн загвар ---- */
  X.add(X.rbox(2.8, 0.36, 0.9, 0.04, "#1f2937", { r: 0.6 }), BX2, 0, 0);
  const vbM = own(X, "#3b82f6", { op: 0.75, r: 0.4 }), cbM = own(X, "#f59e0b", { op: 0.3, r: 0.4 });
  const vb = X.box(2.2, 0.5, 0.5, vbM); vb.position.set(BX2, 0.4, 0); X.g.add(vb); X.tag(vb, "Валентын бүс");
  const cb = X.box(2.2, 0.5, 0.5, cbM); X.g.add(cb); X.tag(cb, "Дамжуулах бүс");
  const lbV = X.text("Валентын бүс", { w: 0.9, size: 40, color: "#ffffff", bold: true }); lbV.position.set(0, 0.25, 0.26); vb.add(lbV);
  const lbC = X.text("Дамжуулах бүс", { w: 0.95, size: 40, color: "#111827", bold: true }); lbC.position.set(0, 0.36, 0.26); cb.add(lbC);
  const efm = X.box(2.36, 0.012, 0.54, own(X, "#dc2626", { e: "#dc2626", ei: 0.6 })); X.g.add(efm); X.tag(efm, "Ферми түвшин E_F");
  const dnm = X.box(2.2, 0.01, 0.5, own(X, "#16a34a", { e: "#16a34a", ei: 0.5 })); X.g.add(dnm); X.tag(dnm, "Донор түвшин (E_c − 0.045 эВ, томруулж зурсан)");
  const eax = X.box(0.02, 3.0, 0.02, "#475569"); eax.position.set(BX2 - 1.3, 0.36, 0.3); X.g.add(eax); const eh = X.cyl(0, 0.05, 0.1, "#475569"); eh.position.set(BX2 - 1.3, 3.36, 0.3); X.g.add(eh);
  const lbE = X.text("E", { w: 0.14, size: 48, color: "#334155", bold: true }); lbE.position.set(BX2 - 1.45, 3.3, 0.3); X.g.add(lbE);
  const far = X.cyl(0.015, 0.015, 1.2, "#a855f7"); far.rotation.z = -Math.PI / 2; far.position.set(BX2 - 0.6, 0.2, 0.5); X.g.add(far); const fh = X.cyl(0, 0.05, 0.12, "#a855f7");
    fh.rotation.z = -Math.PI / 2; fh.position.set(BX2 + 0.6, 0.2, 0.5); X.g.add(fh);
  X.tag(far, "Гадаад цахилгаан орон ℰ — электрон эсрэг, нүх дагуу шилжинэ");
  const bsc = X.screen(1.1, 0.62, { px: 384 }); bsc.mesh.position.set(BX2 - 2.05, 1.5, 0.1); bsc.mesh.rotation.y = 0.35; X.g.add(bsc.mesh);
    X.add(X.cyl(0.03, 0.04, 1.19, "#475569"), BX2 - 2.05, 0, 0.05); X.tag(bsc.mesh, "Бүсийн үзүүлэлт");
  const NE = LOW() ? 24 : 48, sg = new T.SphereGeometry(0.035, 10, 8), eIM = imesh(X, sg, basic(X, "#1d4ed8"), NE), hIM = imesh(X, sg, own(X, "#f8fafc", { r: 0.3 }), NE);
  X.tag(eIM, "Электрон (дамжуулах бүсэд)"); X.tag(hIM, "Нүх (валентын бүсэд)");
  const bs = { cbY: 0.9, ef: 0.9, efE: 0, nE: 0, nH: 0, met: false, k: "" }, eY = (E) => E <= 2 ? E * 0.45 : 0.9 + (E - 2) * 0.14; // 2 эВ-оос дээш масштабыг шахсан
  const visN = (n) => clamp(Math.round(4 * Math.log10(Math.max(n, 1) / 1e7)), 0, NE);
  function bandSet() {
    const m = EM[P.mt], T = st.T, top = 0.9; let cbY, ef, nE, nH, efE = 0;
    if (m.cl === "met") { cbY = top - 0.18; ef = cbY + 0.26; nE = NE; nH = 0; }
    else { const Eg = m.Eg(T); cbY = top + eY(Eg);
      if (m.cl === "semi") { const c = carriers(m, T), Nc = 2.8e19 * (T / 300) ** 1.5; efE = clamp(m.ND ? Eg - KB * T * Math.log(Nc / c.n) : Eg / 2, 0, Eg); ef = top + eY(efE); nE = visN(c.n); nH = visN(c.p); }
      else { efE = Eg / 2; ef = top + eY(efE); nE = 0; nH = 0; } }
    Object.assign(bs, { cbY, ef, efE, nE, nH, met: m.cl === "met", k: P.mt }); cb.position.set(BX2, cbY, 0); efm.position.set(BX2, ef, 0); dnm.visible = !!m.ND; dnm.position.set(BX2, cbY - 0.06, 0);
    cbM.opacity = m.cl === "met" ? 0.45 : 0.3;
    const Eg = m.cl === "met" ? 0 : m.Eg(T), c = m.cl === "semi" ? carriers(m, T) : null;
    bsc.set([m.n, m.cl === "met" ? "бүсүүд давхацна, E_g = 0" : `E_g = ${nf(Eg, 2)} эВ (T = ${nf(T, 0)} К)`, c ? `n = ${sci(c.n,
      1)} см⁻³` : m.cl === "met" ? "n ≈ 10²³ см⁻³" : m.k === "gl" ? "ионы (Na⁺) дамжуулал" : "n ≈ 0",
      c ? `p = ${sci(c.p, 1)} см⁻³` : CL[m.cl]]);
  }
  function bandTick(t) {
    const w = 2.1, x0 = BX2 - 1.05;
    for (let i = 0; i < NE; i++) {
      if (i < bs.nE) { const u = hash(i * 3.1 + 1), y = bs.met ? bs.cbY + 0.04 + (bs.ef - bs.cbY - 0.06) * hash(i * 7.3 + 2) : bs.cbY + 0.04 + 0.14 * hash(i * 7.3 + 2) ** 2,
        x = x0 + ((u - 0.05 * t * (0.6 + hash(i)) % 1 + 2) % 1) * w;
        put(eIM, i, x, y + 0.015 * Math.sin(t * 6 + i), -0.18 + 0.36 * hash(i * 5.7 + 3)); } else hide(eIM, i);
      if (i < bs.nH) { const u = hash(i * 4.3 + 9), y = 0.9 - 0.04 - 0.14 * hash(i * 2.9 + 4) ** 2, x = x0 + ((u + 0.03 * t * (0.6 + hash(i + 50))) % 1) * w;
        put(hIM, i, x, y, -0.18 + 0.36 * hash(i * 6.1 + 5)); } else hide(hIM, i);
    }
    U(eIM); U(hIM);
  }
  /* ---- харагдац ---- */
  const C_TMP = new T.Color(); let shownK = "";
  function sampleVis() {
    const m = EM[P.mt]; gMet.visible = m.cl === "met"; gSem.visible = m.cl === "semi"; gIns.visible = m.cl === "ins";
    if (shownK !== P.mt) { shownK = P.mt; const c = X.col(m.c); coilM.color.copy(c); wafM.color.copy(c); insM.color.copy(c); }
    const two = P.wire === "2"; cV1.visible = cV2.visible = !two; cV1b.visible = cV2b.visible = two; grd.visible = !(two && m.cl === "ins");
  }
  function stageVis() { const fr = clamp((200 - st.T) / 110, 0, 1); C_TMP.copy(C_CU).lerp(C_FR, fr); plM.color.copy(C_TMP); plM.emissiveIntensity = clamp((st.T - 430) / 170, 0, 1) * 0.9; }
  function scr() {
    const m = EM[P.mt], ins = m.cl === "ins";
    src.scr.set(ins ? ["ЭХ ҮҮСВЭР: —", "электрометрийн", "500 В-оор"] : [`I = ±${fI(+P.I)}`, P.wire === "2" ? "2 утас" : "4 утас (Кельвин)", "реверс ±I"]);
    if (!last || last.mt !== P.mt) dvm.scr.set(ins ? ["ЭЛЕКТРОМЕТР", `U = ${UE} В`, "I = —"] : ["НАНОВОЛЬТМЕТР", "V = —", ""]);
    else dvm.scr.set(ins ? ["ЭЛЕКТРОМЕТР", `U = ${UE} В`, last.ok ? `I = ${fI(last.I)}` : "I < 20 фА"] : [last.V > 10 ? "ДАВСАН (OL)" : `V = ${fV(last.V)}`, `ρ = ${sci(last.rho, 3)}`, "Ом·м"]);
  }
  let dirtyT = true; const g6 = gate(6);
  /* ---- хэмжилт ---- */
  function measure(silent) {
    const k = P.mt, m = EM[k], T = st.T, r = rho(k, T), Rs = r * geoK(k), two = P.wire === "2";
    if (silent && m.cl !== "ins") { const ia = IOPT.filter((v) => v * Rs <= 5).pop() || IOPT[0]; if (ia !== +P.I) X.setParam("I", String(ia)); }
    let V = 0, I = +P.I, rm, ok, info;
    if (m.cl === "ins") {
      const leak = two ? UE / (5e13 * (1 + 0.2 * gN(seed, 600))) : 0, In = UE / Rs + leak + 2e-15 * gN(seed, nm++), hi = In > 0.02; I = hi ? 0.02 : Math.round(In / 1e-15) * 1e-15; ok = I >= 20e-15 && !hi;
      rm = ok ? UE / I / geoK(k) : NaN; V = UE; info = hi ? "Гүйдлийн хязгаар 20 мА хүрсэн — дээж хэт дамжуулагч болсон, хүчдэлийн эх үүсвэр хязгаарлав" : ok ? `I = ${fI(I)}` : "I < 20 фА — хэмжих хязгаараас доош";
    } else {
      const Rx = two ? (m.cl === "met" ? Rs + rc(k, 0) + rc(k, 1) + 0.04 : r / (Math.PI * TW) * Math.log(3e-3 / 2.5e-5) + rc(k, 0) + rc(k, 1)) : Rs;
      const e = emf(k), vp = quant(I * Rx + e + 5e-7 * gN(seed, nm++)), vm = quant(-I * Rx + e + 5e-7 * gN(seed, nm++)); V = (vp - vm) / 2;
      ok = Math.abs(vp) <= 10 && Math.abs(vm) <= 10 && Math.abs(V) >= 1e-3; rm = Math.abs(vp) > 10 ? NaN : (two && m.cl === "semi" ? 4.532 * TW * V / I : V / I / geoK(k));
      if (Math.abs(vp) > 10) V = 11;
      info = Math.abs(vp) > 10 ? "V > 10 В — хэмжих хязгаар давсан, гүйдлийг бууруул" : `V+ = ${fV(vp)}, V− = ${fV(vm)}, (V+ − V−)/2 = ${fV(V)}${Math.abs(V) < 1e-3 ? " — хэт бага, гүйдлийг ихэсгэ" : ""}`;
    }
    const rec = { mt: k, T: +T.toFixed(1), w: two ? 2 : 4, I: +I.toPrecision(5), V: +V.toPrecision(6), rho: Number.isFinite(rm) ? +rm.toPrecision(5) : null, ok: !!ok }; last = rec; recs.push(rec);
      if (recs.length > 90) recs.shift();
    if (!silent || ok) X.row([m.n, `${nf(T, 0)} К`,
      (two ? "2 утас" : m.cl === "met" ? "4 утас (Кельвин)" : m.cl === "semi" ? "4 зүү" : "хамгаалалттай электрод") + (m.cl === "ins" ? `, U = ${UE} В` : `, I = ${fI(I)}`), info,
      rec.rho != null ? `ρ = ${sci(rec.rho, 3)} Ом·м (загвар ${sci(r, 3)})${ok ? "" : " ✗"}` : "—"]);
    if (!silent) X.note(ok ? `ρ = ${sci(rec.rho,
      3)} Ом·м` : m.cl === "ins" ? "Гүйдэл хэт бага — дээж хэмжих хязгаараас их эсэргүүцэлтэй" : Math.abs(V) > 10 ? "Хүчдэл хэтэрсэн (OL) — гүйдлийг бууруул" : "Хүчдэл хэт бага — гүйдлийг ихэсгэ", !ok);
    if (two) X.step(1); else if (ok && Math.abs(T - 295) <= 8) X.step(0); if (ok && (T < 280 || T > 310)) X.step(2); scr();
      if (P.tk === "rt" && chartK !== "rt" + Object.keys(EM).filter((q) => okRecs().some((r) => r.mt === q)).join()) setChart(); else plot();
  }
  /* ---- график ---- */
  const okRecs = () => recs.filter((r) => r.ok && r.w === 4 && r.rho > 0);
  function plot() {
    if (P.tk === "fp") { const b = {}; okRecs().filter((r) => Math.abs(r.T - 295) <= 8).forEach((r) => (b[r.mt] = r)); X.bars(Object.keys(EM).filter((k) => b[k]).map((k) => [EM[k].s,
      +Math.log10(b[k].rho).toFixed(2), CC[EM[k].cl]])); return; }
    if (P.tk === "rt") { const ks = Object.keys(EM).filter((k) => okRecs().some((r) => r.mt === k)); ks.forEach((k, i) => X.plotSet(i, okRecs().filter((r) => r.mt === k).sort((a,
      b) => a.T - b.T).map((r) => [r.T, r.rho]))); return; }
    const T = st.T, fd = (Tk) => { const o = []; for (let e = -0.6; e <= 0.6001; e += 0.02) o.push([+e.toFixed(2), +(1 / (1 + Math.exp(e / (KB * Tk)))).toFixed(4)]); return o; };
    X.plotSet(0, fd(T)); X.plotSet(1, fd(300));
  }
  let chartK = "";
  function setChart() {
    const m = EM[P.mt];
    if (P.tk === "fp") { X.chartCfg({ x: "Материал", y: "lg ρ, Ом·м", type: "line", series: [{ n: "" }], xr: null, yr: null, logy: false, lines: [{ y: 0, n: "1 Ом·м", c: "#94a3b8" }] }); X.bars([]);
      plot(); chartK = "fp"; return; }
    X.bars([]);
    if (P.tk === "rt") { const ks = Object.keys(EM).filter((k) => okRecs().some((r) => r.mt === k)); chartK = "rt" + ks.join();
      X.chartCfg({ x: "Температур T, К", y: "ρ, Ом·м (лог)", type: "both", series: ks.length ? ks.map((k) => ({ n: EM[k].s, c: k === P.mt ? "#dc2626" : CC[EM[k].cl] })) : [{
        n: "хэмжилт алга" }], xr: [80, 600], yr: null, logy: true, lines: [] }); plot(); return; }
    let ec = null, ev = null; if (m.cl === "semi") { const Eg = m.Eg(st.T); ec = Eg - bs.efE; ev = -bs.efE; }
    X.chartCfg({ x: "E − E_F, эВ", y: "Ферми–Диракийн f(E)", type: "line", series: [{ n: `T = ${nf(st.T, 0)} К`, c: "#dc2626" }, { n: "300 К", c: "#94a3b8" }], xr: [-0.6, 0.6], yr: [0, 1], logy: false,
      lines: [ec != null && ec <= 0.6 ? { x: ec, n: "E_c", c: "#f59e0b" } : null, ev != null && ev >= -0.6 ? { x: ev, n: "E_v", c: "#3b82f6" } : null].filter(Boolean) }); plot();
        chartK = "band" + P.mt + Math.round(st.T / 10);
  }
  function ensure(tk) { if (P.tk !== tk) { X.setParam("tk", tk); X.view(...VIEW[tk]); setChart(); } }
  /* ---- дүгнэлт ---- */
  function summary() {
    const ok = okRecs(), room = ok.filter((r) => Math.abs(r.T - 295) <= 8), cls = new Set(room.map((r) => EM[r.mt].cl)), mats = new Set(ok.map((r) => r.mt));
    const pair = Object.keys(EM).find((k) => recs.some((a) => a.mt === k && a.w === 2 && a.rho > 0) && ok.some((b) => b.mt === k && recs.some((a) => a.mt === k && a.w === 2 && a.rho > 0 && Math.abs(a.T - b.T) <= 10)));
    const series = (k) => ok.filter((r) => r.mt === k).sort((a, b) => a.T - b.T), spread = (L2) => L2.length >= 3 && new Set(L2.map((r) => Math.round(r.T))).size >= 3 && L2[L2.length - 1].T - L2[0].T >= 100;
    let tcr = null; const mk = ["cu", "al", "w"].find((k) => { const L2 = series(k); if (!spread(L2)) return false; const f = X.linfit(L2.filter((r) => r.T >= 150).map((r) => [r.T, r.rho]));
      if (!f || f.a <= 0) return false;
      tcr = { k, a: f.a / (f.a * 293 + f.b) }; return true; });
    const sk = ["si", "ge"].find((k) => { const L2 = series(k); return spread(L2) && L2[0].rho > L2[L2.length - 1].rho * 10; });
    const ns = series("nsi"), lowT = ns.filter((r) => r.T <= 420), hiT = ns.filter((r) => r.T >= 540),
      nOk = lowT.length >= 2 && hiT.length >= 1 && Math.max(...lowT.map((r) => r.rho)) > lowT[0].rho && hiT[hiT.length - 1].rho < Math.max(...ns.map((r) => r.rho)) * 0.7;
    const rtab = [...new Set(room.map((r) => r.mt))].map((k) => { const r = room.filter((q) => q.mt === k).pop(), ref = rho(k, 293);
      return `${esc(EM[k].s)}: ${sci(r.rho, 2)} Ом·м (${nf(r.T, 0)} К; загвар/лавлах ${sci(rho(k, r.T), 2)}, Δ ${nf(100 * (r.rho / rho(k, r.T) - 1), 1)} %; 293 К-т ${sci(ref, 2)})`; });
    const sc = score([
      [cls.size >= 3, 25, `Өрөөний температурт гурван ангиллыг хэмжсэн (${[...cls].map((c) => CL[c]).join(", ") || "—"})`],
      [mats.size >= 3, 10, `Гүйдлийг зөв сонгож (1 мВ ≤ V ≤ 10 В эсвэл I ≥ 20 фА) ≥ 3 материалыг хэмжсэн — ${mats.size}`],
      [!!pair, 15, `Нэг дээжийг 2 ба 4 утсаар харьцуулж контактын алдааг харуулсан${pair ? ` (${EM[pair].n})` : ""}`],
      [!!(mk && sk), 25, `ρ(T): металл өсдөг${tcr ? ` (${EM[tcr.k].s}: α ≈ ${nf(tcr.a * 1000, 2)}·10⁻³ К⁻¹, лавлах ${nf(EM[tcr.k].a * 1000,
        2)})` : ""}, цэвэр хагас дамжуулагч огцом буурдаг${sk ? ` (${EM[sk].s})` : ""} — тус бүр ≥ 3 температурт`],
      [seen.size >= 3, 15, `Бүсийн загварыг гурван ангилалд харсан (${[...seen].map((c) => CL[c]).join(", ") || "—"})`],
      [nOk, 10, "n-Si: хольцын (ρ өсдөг) мужаас өөрийн дамжуулалт (ρ огцом буурдаг) руу шилжихийг 80–600 К-т ажигласан"],
    ]);
    X.step(4);
    X.result(`<b>Хувийн эсэргүүцэл — ${sc.s}/100</b><br>${sc.html}${rtab.length ? `<br><small>Өрөөний T: ${rtab.join("; ")}</small>` : ""}<br><small>Лавлах (293 К): Cu 1.68·10⁻⁸, Al 2.65·10⁻⁸, W ` +
      `5.6·10⁻⁸, нихром 1.1·10⁻⁶ Ом·м; цэвэр Si ~10³, Ge ~0.5 Ом·м; шил 10¹⁰–10¹², Al₂O₃ &gt; 10¹⁴, ПТФЭ &gt; 10¹⁶ Ом·м. Хагас дамжуулагч, тусгаарлагчийн загвар — сургалтын.</small>`);
  }
  const I = {
    title: "Дамжуулагч, хагас дамжуулагч, тусгаарлагчийн хувийн эсэргүүцэл: дөрвөн цэгийн арга, ρ(T), бүсийн онол",
    goal: "Металлын утсыг <b>Кельвиний дөрвөн утсаар</b>, хагас дамжуулагч хавтанг <b>шугаман дөрвөн зүүгээр</b>, тусгаарлагчийг <b>хамгаалалтын цагирагтай электродоор</b> хэмжиж <b>хувийн эсэргүүцэл " +
      "ρ</b>-г 24 эрэмбийн мужид харьцуулах; хоёр утасны аргын алдааг харуулах; <b>ρ(T)</b>-гийн эсрэг чиг хандлагыг <b>бүсийн онолоор</b> тайлбарлах.",
    kit: ["Тогтмол гүйдлийн эх үүсвэр (±I, 1 мкА – 1 А), нановольтметр (0.1 мкВ, 10 ГОм)", "Электрометр (1 фА) ба 500 В эх үүсвэр, хамгаалалтын цагирагтай электрод ⌀ 50 мм",
      "Шугаман дөрвөн зүүт толгой (s = 1 мм), криостат / халаагч тавцан 80–600 К, шингэн азот",
      "Дээж: Cu, Al, W, нихром, константан утас (d = 1 мм); Si, Ge, n-Si хавтан (t = 0.5 мм); шил, Al₂O₃, ПТФЭ диск (t = 1 мм)"],
    theory: "<p><b>Хувийн эсэргүүцэл:</b> R = ρL/A. <b>Дөрвөн утас (Кельвин):</b> гүйдлийг гадна талын утсаар өгч, хүчдэлийг дотор талын хоёр цэгээс бараг гүйдэлгүй хэмжинэ — утас, контактын " +
      "эсэргүүцэл орохгүй. Хоёр утсанд R<sub>хэмж</sub> = R + 2R<sub>к</sub>. Термо-ЦХХ-г ±I реверсээр хасна: V = (V₊ − V₋)/2.</p>" +
      "<p><b>Шугаман дөрвөн зүү</b> (нимгэн дээж, t ≤ s/2): ρ = (π/ln2)·t·V/I ≈ 4.532·t·V/I. <b>Тусгаарлагч:</b> ρ = (U/I)·A/t; хамгаалалтын цагираггүй бол гадаргуугийн гоожих гүйдэл нэмэгдэж ρ-г " +
        "бууруулж харуулна.</p>" +
      "<p><b>Бүсийн онол:</b> металлд бүсүүд давхацна, электрон ~10²³ см⁻³ — T өсөхөд торын хэлбэлзлээр сарних нь ихсэж ρ ≈ ρ₀[1 + α(T − T₀)] өснө. Хагас дамжуулагчид n<sub>i</sub> ∝ " +
        "T<sup>3/2</sup>·exp(−E<sub>g</sub>/2kT) тул ρ огцом буурна. Хольцтой n-Si-д дунд температурт n ≈ N<sub>D</sub> (ρ хөдөлгөөнт чанараас болж өснө), өндөр T-д n<sub>i</sub> &gt; N<sub>D</sub> " +
        "болж өөрийн дамжуулалт эхэлнэ. Тусгаарлагчийн E<sub>g</sub> &gt; 5 эВ; шилэнд ионы дамжуулал зонхилно.</p>" +
      "<p>Ферми–Диракийн f(E) = 1/(1 + e<sup>(E−E_F)/kT</sup>) — дамжуулах бүсийн ирмэг дэх эзэлгээ.</p>",
    safety: "Шингэн азот (77 К) арьс, нүдийг хөлдөөнө — нүүрний хамгаалалт, криоген бээлий; битүү өрөөнд ууршиж хүчилтөрөгчийг шахна — агааржуулалт. Халаагч тавцан 600 К (327 °C) хүртэл халдаг. " +
      "Электрометрийн 500 В-ын хэлхээнд хүрэхгүй — тагийг хаахад хүчдэл таслах түгжээтэй байна. Зүүт толгойн үзүүр хурц, хавтан хэврэг.",
    steps: ["Өрөөний температурт (≈ 295 К) гурван ангиллын дээжийг тохирох гүйдлээр хэмж", "Нэг дээжийг 2 утсаар хэмжиж 4 утастай харьцуул — контакт, тархалтын эсэргүүцэл",
      "Температурыг 80–600 К-т өөрчилж (эсвэл «Температурын цуврал») металл, хагас дамжуулагчийн ρ(T)-г бүртгэ",
        "«Бүсийн загвар»: металл, хагас дамжуулагч, тусгаарлагчийн бүс, Ферми түвшин, электрон–нүхийг харьцуул", "«Дүгнэлт» — оноо, лавлахтай харьцуулалт"],
    params: [
      { k: "tk", n: "Хэсэг", opts: [["fp", "Хэмжилт (өрөөний T)"], ["rt", "Температурын хамаарал ρ(T)"], ["band", "Бүсийн загвар"]], v: "fp" },
      { k: "mt", n: "Дээж", opts: Object.keys(EM).map((k) => [k, `${EM[k].n} — ${CL[EM[k].cl]}`]), v: "cu" },
      { k: "I", n: "Гүйдэл (металл, хагас дамжуулагч)", opts: IOPT.map((v) => [String(v), fI(v)]), v: "0.001" },
      { k: "wire", n: "Холболт", opts: [["4", "4 утас / зүү (хамгаалалттай)"], ["2", "2 утас (хамгаалалтгүй)"]], v: "4" },
      { k: "T", n: "Тавцангийн температур", u: "К", min: 80, max: 600, step: 5, v: 295 },
    ],
    actions: [{ k: "meas", n: "Хэмжих (±I)", icon: "rec", pri: true }, { k: "sweep", n: "Температурын цуврал", icon: "play" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Материал", y: "lg ρ, Ом·м", type: "line", series: [{ n: "" }] },
    cols: ["Дээж", "T", "Арга", "Хэмжсэн", "ρ"],
    view: { pos: VIEW.fp[0], target: VIEW.fp[1] },
    reset() { seed = newSeed(); nm = 0; recs = []; seen = new Set(); last = null; sw = null; st.T = +P.T; shownK = ""; X.clearRows(); X.result(null); X.act("sweep", { n: "Температурын цуврал", on: false });
      sampleVis(); stageVis(); bandSet(); setChart(); scr(); dirtyT = true; },
    onParam(k) {
      if (k === "tk") { X.view(...VIEW[P.tk]); setChart(); return; }
      if (k === "mt") { sampleVis(); bandSet(); scr(); if (P.tk !== "fp") setChart(); else plot(); return; }
      if (k === "I" || k === "wire") { sampleVis(); scr(); if (P.tk === "band") ensure("fp"); return; }
      if (k === "T") { dirtyT = true; if (P.tk === "fp" && !sw) ensure("rt"); }
    },
    onAction(k) {
      if (k === "chk") return summary();
      if (k === "meas") { if (P.tk === "band") ensure("fp"); if (Math.abs(st.T - +P.T) > 1) X.note(`Температур тогтворжоогүй (${nf(st.T, 0)} К) — хэмжилтийг одоогийн утгаар авлаа`, true); measure(false); return; }
      if (k === "sweep") { if (sw) { sw = null; X.act("sweep", { n: "Температурын цуврал", on: false }); return;
        } if (EM[P.mt].cl === "ins") return X.note("Тусгаарлагчийн цувралыг гараар хэмж — 80 К-т гүйдэл хэмжих хязгаараас доош", true);
        ensure("rt"); sw = { i: 0, t: 0 }; X.setParam("T", 80); dirtyT = true; X.act("sweep", { n: "Цувралыг зогсоох", on: true }); }
    },
    tick(dt, t) {
      dt = clamp(fin(dt), 0, 0.05); const tg = +P.T;
      if (Math.abs(st.T - tg) > 0.01) { st.T += clamp((tg - st.T) * dt * 2.5, -60 * dt, 60 * dt); if (Math.abs(st.T - tg) < 0.05) st.T = tg; dirtyT = true; stageVis(); }
      if (sw && Math.abs(st.T - tg) < 0.3) { sw.t += dt; if (sw.t > 0.3) { measure(true); sw.i++; sw.t = 0; const nT = 80 + sw.i * 40; if (nT > 600) { sw = null;
        X.act("sweep", { n: "Температурын цуврал", on: false }); X.note("Цуврал дууслаа (80–600 К)"); X.step(2); } else { X.setParam("T", nT); dirtyT = true; } } }
      if (P.tk === "band") { seen.add(EM[P.mt].cl); if (seen.size >= 3) X.step(3); bandTick(t || 0); }
      if (g6(dt) && dirtyT) { dirtyT = false; tct.scr.set([`${nf(st.T, 1)} К`, `→ ${nf(tg, 0)} К`]); if (bs.k !== P.mt || P.tk === "band") bandSet();
        if (P.tk === "band" && chartK !== "band" + P.mt + Math.round(st.T / 10)) setChart(); }
    },
    read() {
      const m = EM[P.mt], r = rho(P.mt, st.T);
      if (P.tk === "band") { const Eg = m.cl === "met" ? 0 : m.Eg(st.T), c = m.cl === "semi" ? carriers(m, st.T) : null, ef = bs.efE;
        return [["Дээж", m.n], ["Ангилал", CL[m.cl]], ["T", nf(st.T, 1), "К"], ["E_g", nf(Eg, 3), "эВ"], ["kT", nf(KB * st.T * 1000, 1), "мэВ"], ["Электрон n", c ? sci(c.n,
          2) : m.cl === "met" ? "~10²³" : "≈ 0", "см⁻³"],
          ["Нүх p", c ? sci(c.p, 2) : "—", "см⁻³"], ["f(E_c)", c ? sci(1 / (1 + Math.exp((Eg - ef) / (KB * st.T))), 2) : "—"]]; }
      const R = r * geoK(P.mt);
      return [["Дээж", m.n], ["Ангилал", CL[m.cl]], ["Тавцан T", nf(st.T, 1), "К"], [m.cl === "ins" ? "Хүчдэл" : "Гүйдэл", m.cl === "ins" ? `${UE}` : fI(+P.I), m.cl === "ins" ? "В" : ""],
        [m.cl === "ins" ? "Хүлээгдэх гүйдэл" : "Хүлээгдэх V", m.cl === "ins" ? fI(UE / R) : fV(+P.I * R)], ["Сүүлийн ρ", last && last.mt === P.mt && last.rho != null ? sci(last.rho, 3) : "—",
          "Ом·м"], ["Бүртгэл", String(recs.length)]];
    },
    busy: () => !!sw || Math.abs(st.T - +P.T) > 0.3,
    snap: () => ({ tk: P.tk, seed, nm, recs: recs.slice(-90), seen: [...seen], last, sw: sw ? { i: sw.i, t: +sw.t.toFixed(3) } : null, T: +st.T.toFixed(3) }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = (num(s.seed, 1, 4294967295, seed) >>> 0) || 1; nm = Math.round(num(s.nm, 0, 1e6, 0));
      const rv = (r) => ({ mt: oneOf(r.mt, Object.keys(EM), "cu"), T: num(r.T, 80, 600, 295), w: r.w === 2 ? 2 : 4, I: num(r.I, -10, 10, 0), V: num(r.V, -1e3, 1e3, 0),
        rho: r.rho == null ? null : num(r.rho, 1e-12, 1e26, 1), ok: r.ok === true });
      recs = arr(s.recs, 90).filter((r) => r && typeof r === "object").map(rv); seen = new Set(arr(s.seen, 3).filter((c) => c in CL)); last = s.last && typeof s.last === "object" ? rv(s.last) : null;
      sw = s.sw && typeof s.sw === "object" ? { i: Math.round(num(s.sw.i, 0, 13, 0)), t: num(s.sw.t, 0, 1, 0) } : null; st.T = num(s.T, 80, 600, +P.T);
      X.act("sweep", { n: sw ? "Цувралыг зогсоох" : "Температурын цуврал", on: !!sw }); shownK = ""; sampleVis(); stageVis(); bandSet();
      const tk = oneOf(s.tk, Object.keys(VIEW), P.tk); if (tk !== P.tk) { X.setParam("tk", tk); X.view(...VIEW[tk]); } setChart(); scr(); dirtyT = true;
    },
    dispose() { sg.dispose(); },
  };
  return I;
};

L.sim("cms", (X, mode, sub) => (M[mode] || M.cryst)(X, sub));
})();
