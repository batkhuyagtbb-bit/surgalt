/* surgalt.mn — лабораторийн хөдөлгүүр «cin»: Органик бус химийн лаборатори (салбар chinorg) — 4 горим.
   elem — металл, металл биш, металлоид: seed-ээр сонгосон 8 үл мэдэгдэх дээжийн гялбаа, 4 утастай миллиомметрээр эсэргүүцэл (20 ба 150 °C —
          металлын R өснө, хагас дамжуулагчийнх огцом буурна), алхаар цохих (давтагдах ↔ хэврэг), хүчилтөрөгчинд шатааж оксидын уусмалын pH
          (универсал индикатор); ангилж, үелэх систем дэх байрлалтай (B–Si–Ge–As–Sb–Te шатан шугам) тулгана.
   per  — 3D үелэх систем: 118 нүд, баганын өндөр = ковалент радиус, I₁, χ (Полинг), металл шинжийн индекс, Слейтерийн Z_eff; үе ба бүлгийг
          графикт давхарлаж зүй тогтол, гажилтыг илрүүлнэ; электрон давхаргын (Бор) загвар, электрон бүтэц (Маделунг + үл хамаарах), асуулт.
   metp — 8 металл (Ag, Cu, Al, Mg, Zn, Fe, Sn, Pb): 4 утастай эсэргүүцэл (ρₑ, α), Ингенхаузын лааны тосон сорил (κ ∝ x²), Архимедийн нягт,
          зураасын (Моос) хатуулаг, нугалах сорил — цогц хүснэгт; Друдегийн «электрон хий»-ний 3D загвар, Видеман–Францын хууль.
   oxid — элементийг O₂-д шатааж оксид гарган авах, ус + универсал индикатор, HCl ба NaOH (+ фенолфталеин)-тэй урвал → суурилаг, хүчиллэг,
          амфотер, давс үүсгэдэггүй оксид; seed-ээр үл мэдэгдэх цагаан нунтаг X₁ ба өнгөгүй хий X₂.
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм. Кадр бүрд геометр, материал, канвас үүсгэхгүй; давтагдах биет — InstancedMesh;
   санамсаргүй тоо — зөвхөн seed-тэй mulberry32 (snap/load-д хадгална); канвас ≤ 10 Гц. Лавлах утга — стандарт хүснэгтийн; бусад нь
   «сургалтын утга» гэж тэмдэглэсэн. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => (Number.isFinite(v) ? v : d);
const num = (v, a, b, d) => { const n = typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? +v : NaN; return Number.isFinite(n) ? clamp(n, a, b) : d; };
const int = (v, a, b, d) => Math.round(num(v, a, b, d));
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const arr = (v, n) => (Array.isArray(v) ? v.slice(0, n) : []);
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return (v < 0 ? "−" : "") + a.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const SUPD = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const sup = (s) => String(s).replace(/[0-9]/g, (c) => SUPD[c]).replace(/-/g, "⁻");
const sci = (v, d = 2) => { if (!Number.isFinite(v) || v <= 0) return "—"; const e = Math.floor(Math.log10(v) + 1e-12); return (v / 10 ** e).toFixed(d) + "·10" + sup(e); };
const ease = (k) => k * k * (3 - 2 * k);
const LOW = () => (typeof innerWidth === "number" && innerWidth < 760) || (navigator.deviceMemory || 8) < 4;
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  return f;
}
const newSeed = () => ((Date.now() * 2654435761) >>> 0) || 1;
const subR = (seed, k) => rng(((seed ^ Math.imul(k + 1, 2654435761)) >>> 0) || 1); // хэмжилт бүрийн тусдаа (давтагдах) урсгал
const shuffle = (a, r) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const hex2 = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const mix = (a, b, t) => { const A = hex2(a), B = hex2(b); t = clamp(t, 0, 1); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
// универсал индикаторын өнгө (pH 0…14) — lab-sim-kchem.js-тэй ижил шкал
const UNI = ["#c8102e", "#d7191c", "#e8431f", "#f26a21", "#f7941d", "#f9c623", "#d9d928", "#4caf50", "#2a9d7a", "#1f8aa5", "#2563c9", "#3949ab", "#4b3aa8", "#5e2aa0", "#5b1a8b"];
const uni = (p) => { p = clamp(fin(p, 7), 0, 14); const i = Math.min(13, Math.floor(p)); return mix(UNI[i], UNI[i + 1], p - i); };
const uniName = (p) => (p < 2.5 ? "улаан" : p < 4.5 ? "улбар шар" : p < 6.5 ? "шар" : p < 7.5 ? "ногоон" : p < 9.5 ? "хөх ногоон" : p < 11.5 ? "хөх" : "нил ягаан");
const medium = (p) => (p < 3 ? "хүчтэй хүчиллэг" : p < 6.5 ? "хүчиллэг" : p <= 7.5 ? "саармаг" : p <= 11 ? "шүлтлэг" : "хүчтэй шүлтлэг");

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
const ctex = (cv, an = 4) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = an; return t; };

/* ---------- 3D туслах ---------- */
const _m4 = T ? new T.Matrix4() : null, _v = T ? new T.Vector3() : null, _q = T ? new T.Quaternion() : null, _s = T ? new T.Vector3() : null;
const _e = T ? new T.Euler() : null, UPV = T ? new T.Vector3(0, 1, 0) : null;
function imesh(X, geo, mt, n, parent, c0) {
  const m = new T.InstancedMesh(geo, mt, Math.max(1, n)); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; (parent || X.g).add(m);
  for (let i = 0; i < Math.max(1, n); i++) hide(m, i);
  if (c0) { const c = X.col(c0); for (let i = 0; i < Math.max(1, n); i++) m.setColorAt(i, c); }
  return m;
}
function put(im, i, x, y, z, sx = 1, sy = 1, sz = 1, ry = 0) { _q.setFromAxisAngle(UPV, ry); _m4.compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz)); im.setMatrixAt(i, _m4); }
function put3(im, i, x, y, z, sx, sy, sz, rx, ry, rz) { _e.set(rx, ry, rz, "YXZ"); _q.setFromEuler(_e); _m4.compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz)); im.setMatrixAt(i, _m4); }
function hide(im, i) { _m4.makeScale(0, 0, 0); im.setMatrixAt(i, _m4); }
const U = (im) => { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; };
const boxG = (w, h, d) => { const g = new T.BoxGeometry(w, h, d); g.translate(0, h / 2, 0); return g; };
// өөрийн (хуваалцдаггүй) материал — өнгө, гэрэлтэлтийг нь ажиллах явцад өөрчилж болно
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0 });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; return m;
};
const glow = (X, hex, op = 0.85, add = true) => new T.MeshBasicMaterial({ color: X.col(hex), transparent: true, opacity: op, depthWrite: false, blending: add ? T.AdditiveBlending : T.NormalBlending, toneMapped: false });
const paint = (X, m, hex) => m.color.copy(X.col(hex));
// дараалсан хөдөлгөөн: seq(хугацаа, fn(зөөлрүүлсэн k, шугаман k), дуусахад); flush() — бүгдийг эцсийн төлөвт нь шууд
function queue() {
  const q = [];
  const Q = {
    seq(d, fn, done) { q.push({ d, fn, done, t: 0 }); return Q; },
    wait(d, done) { return Q.seq(d, null, done); },
    hop(o, to, top, d, done) { let f = null; return Q.seq(d, (e, k) => { if (!f) f = [o.position.x, o.position.y, o.position.z]; const up = Math.max(0, top - Math.max(f[1], to[1]));
      o.position.set(lerp(f[0], to[0], e), lerp(f[1], to[1], e) + up * Math.sin(Math.PI * k), lerp(f[2], to[2], e)); }, done); },
    run(dt) { let left = dt, n = 0; while (q.length && left > 0 && n++ < 32) { const a = q[0]; a.t += left; const k = a.d > 0 ? Math.min(1, a.t / a.d) : 1; if (a.fn) a.fn(ease(k), k);
      if (k >= 1) { left = a.t - a.d; q.shift(); if (a.done) a.done(); } else left = 0; } },
    flush() { let n = 0; while (q.length && n++ < 400) { const a = q.shift(); if (a.fn) a.fn(1, 1); if (a.done) a.done(); } },
    clear() { q.length = 0; },
    get busy() { return q.length > 0; },
  };
  return Q;
}
// бөөмс (дөл, утаа, оч, хэлтэрхий): InstancedMesh, өнгөний кэштэй; tick(dt) — зөвхөн идэвхтэй үед шинэчилнэ
function fx(X, n, o = {}) {
  const mt = o.mat || glow(X, "#ffffff", o.op ?? 0.8, o.add !== false), im = imesh(X, o.geo || new T.SphereGeometry(1, 7, 5), mt, n, o.parent, "#ffffff"); im.renderOrder = 5;
  const P = Array.from({ length: n }, () => ({ l: 0, m: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 0.03, g: 0, gr: 0, fl: 0 })), r = rng(o.seed || 7), cc = new Map();
  let k = 0, act = false;
  const colr = (h) => { let c = cc.get(h); if (!c) { c = X.col(h); cc.set(h, c); } return c; };
  return { im,
    emit(cnt, at, q = {}) { for (let j = 0; j < cnt; j++) { const p = P[k], i = k; k = (k + 1) % n; const sp = q.sp ?? 0.08, v = q.v ?? 0.25;
      p.x = at[0] + (r() - 0.5) * sp; p.y = at[1] + (r() - 0.5) * sp * 0.5; p.z = at[2] + (r() - 0.5) * sp; p.vx = (r() - 0.5) * v; p.vz = (r() - 0.5) * v; p.vy = (q.up ?? 0.6) * (0.6 + r() * 0.8);
      p.l = p.m = (q.life || 0.8) * (0.6 + r() * 0.8); p.s = (q.s || 0.04) * (0.6 + r() * 0.8); p.g = q.g || 0; p.gr = q.grow || 0; p.fl = q.floor ?? -9; im.setColorAt(i, colr(q.c || "#ffffff")); }
      act = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; },
    tick(dt) { if (!act) return; let any = false;
      for (let i = 0; i < n; i++) { const p = P[i]; if (p.l <= 0) continue; p.l -= dt; if (p.l <= 0) { hide(im, i); continue; } any = true;
        p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < p.fl) { p.y = p.fl; p.vy *= -0.3; p.vx *= 0.6; p.vz *= 0.6; }
        const f = p.l / p.m, s = p.s * (p.gr ? 1 + (1 - f) * p.gr : Math.min(1, f * 1.6)); put(im, i, p.x, p.y, p.z, s, s, s); }
      U(im); act = any; },
    clear() { for (let i = 0; i < n; i++) { P[i].l = 0; hide(im, i); } U(im); act = false; } };
}

/* ======================= элементийн өгөгдөл (118) =======================
   Масс — IUPAC-ийн стандарт атомын жин ([ ] — хамгийн тогтвортой изотопын массын тоо); χ — Полингийн шкал; I₁ — кЖ/моль (Z ≤ 103);
   r — ковалент радиус, пм (Кордеро нар, 2008; Z ≤ 96). «-» — өгөгдөлгүй (тооцооны л утгатай). */
const ESYM = ("H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn " +
  "Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am Cm Bk Cf Es Fm Md No " +
  "Lr Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og").split(" ");
const ENAME = ("Устөрөгч|Гели|Лити|Берилли|Бор|Нүүрстөрөгч|Азот|Хүчилтөрөгч|Фтор|Неон|Натри|Магни|Хөнгөн цагаан|Цахиур|Фосфор|Хүхэр|Хлор|Аргон|Кали|" +
  "Кальци|Сканди|Титан|Ванади|Хром|Манган|Төмөр|Кобальт|Никель|Зэс|Цайр|Галли|Германи|Хүнцэл|Селен|Бром|Криптон|Рубиди|Стронци|Иттри|Циркони|Ниоби|" +
  "Молибден|Технеци|Рутени|Роди|Паллади|Мөнгө|Кадми|Инди|Цагаан тугалга|Сурьма|Теллур|Иод|Ксенон|Цези|Бари|Лантан|Цери|Празеодим|Неодим|Промети|" +
  "Самари|Европи|Гадолини|Терби|Диспрози|Гольми|Эрби|Тули|Иттерби|Лютеци|Гафни|Тантал|Вольфрам|Рени|Осми|Ириди|Платин|Алт|Мөнгөн ус|Талли|" +
  "Хар тугалга|Висмут|Полони|Астат|Радон|Франци|Ради|Актини|Тори|Протактини|Уран|Нептуни|Плутони|Америци|Кюри|Беркли|Калифорни|Эйнштейни|Ферми|" +
  "Менделеви|Нобели|Лоуренси|Резерфорди|Дубни|Сиборги|Бори|Хасси|Мейтнери|Дармштадти|Рентгени|Коперници|Нихони|Флерови|Москови|Ливермори|Теннессин|" +
  "Оганесон").split("|");
const EMASS = ("1.008 4.0026 6.94 9.0122 10.81 12.011 14.007 15.999 18.998 20.180 22.990 24.305 26.982 28.085 30.974 32.06 35.45 39.95 39.098 40.078 44.956 " +
  "47.867 50.942 51.996 54.938 55.845 58.933 58.693 63.546 65.38 69.723 72.630 74.922 78.971 79.904 83.798 85.468 87.62 88.906 91.224 92.906 95.95 [98] " +
  "101.07 102.91 106.42 107.87 112.41 114.82 118.71 121.76 127.60 126.90 131.29 132.91 137.33 138.91 140.12 140.91 144.24 [145] 150.36 151.96 157.25 " +
  "158.93 162.50 164.93 167.26 168.93 173.05 174.97 178.49 180.95 183.84 186.21 190.23 192.22 195.08 196.97 200.59 204.38 207.2 208.98 [209] [210] " +
  "[222] [223] [226] [227] 232.04 231.04 238.03 [237] [244] [243] [247] [247] [251] [252] [257] [258] [259] [266] [267] [268] [269] [270] [269] [278] " +
  "[281] [282] [285] [286] [289] [290] [293] [294] [294]").split(" ");
const tok = (s) => s.trim().split(/\s+/).map((v) => (v === "-" ? null : +v));
const EEN = tok("2.20 - 0.98 1.57 2.04 2.55 3.04 3.44 3.98 - 0.93 1.31 1.61 1.90 2.19 2.58 3.16 - 0.82 1.00 1.36 1.54 1.63 1.66 1.55 1.83 1.88 1.91 1.90 " +
  "1.65 1.81 2.01 2.18 2.55 2.96 3.00 0.82 0.95 1.22 1.33 1.6 2.16 1.9 2.2 2.28 2.20 1.93 1.69 1.78 1.96 2.05 2.1 2.66 2.6 0.79 0.89 1.10 1.12 1.13 1.14 " +
  "1.13 1.17 1.2 1.2 1.1 1.22 1.23 1.24 1.25 1.1 1.27 1.3 1.5 2.36 1.9 2.2 2.20 2.28 2.54 2.00 1.62 1.87 2.02 2.0 2.2 2.2 0.7 0.9 1.1 1.3 1.5 1.38 1.36 " +
  "1.28 1.13 1.28 1.3 1.3 1.3 1.3 1.3 1.3 1.3 - - - - - - - - - - - - - - -");
const EIE = tok("1312 2372 520 900 801 1086 1402 1314 1681 2081 496 738 578 787 1012 1000 1251 1521 419 590 633 659 651 653 717 763 760 737 746 906 579 " +
  "762 947 941 1140 1351 403 550 600 640 652 684 702 710 720 804 731 868 558 709 834 869 1008 1170 376 503 538 534 527 533 540 545 547 593 566 573 581 " +
  "589 597 603 524 659 761 770 760 840 880 870 890 1007 589 716 703 812 899 1037 393 509 499 587 568 598 605 585 578 581 601 608 619 627 635 642 479 " +
  "- - - - - - - - - - - - - - -");
const ERAD = tok("31 28 128 96 84 76 71 66 57 58 166 141 121 111 107 105 102 106 203 176 170 160 153 139 139 132 126 124 132 122 122 120 119 120 120 116 " +
  "220 195 190 175 164 154 147 146 142 139 145 144 142 139 139 138 139 140 244 215 207 204 203 201 199 198 198 196 194 192 192 189 190 187 187 175 170 162 " +
  "151 144 141 136 136 132 145 146 148 140 150 150 260 221 215 206 200 196 190 187 180 169 - - - - - - - - - - - - - - - - - - - - - -");
const NOBLE = [2, 10, 18, 36, 54, 86, 118], S_MID = new Set([5, 14, 32, 33, 51, 52]), S_NON = new Set([1, 6, 7, 8, 15, 16, 34]), S_HAL = new Set([9, 17, 35, 53, 85, 117]);
const CATS = { alk: ["Шүлтлэг металл", "#ef4444"], ae: ["Шүлтлэг шороон металл", "#f97316"], tm: ["Шилжилтийн металл", "#eab308"], ptm: ["Шилжилтийн дараах металл", "#14b8a6"],
  lan: ["Лантаноид", "#ec4899"], act: ["Актиноид", "#a855f7"], mid: ["Металлоид", "#22c55e"], non: ["Металл биш", "#3b82f6"], hal: ["Галоген", "#06b6d4"], nob: ["Идэвхгүй хий", "#6366f1"] };
// [үе, бүлэг, f-индекс (−1 эсвэл 0…14)]: La…Lu, Ac…Lr тусдаа мөрөнд (бүлгийн графикт 3-р бүлэгт зөвхөн La, Ac орно)
function epos(z) {
  if (z === 1) return [1, 1, -1]; if (z === 2) return [1, 18, -1];
  const PS = [[87, 7], [55, 6], [37, 5], [19, 4], [11, 3], [3, 2]], [a, p] = PS.find((q) => z >= q[0]), k = z - a;
  if (p <= 3) return [p, k < 2 ? k + 1 : k + 11, -1];
  if (p <= 5 || k < 2) return [p, k + 1, -1];
  return k <= 16 ? [p, 3, k - 2] : [p, k - 13, -1];
}
function ecat(z, g, f) {
  if (NOBLE.includes(z)) return "nob"; if (S_HAL.has(z)) return "hal"; if (S_NON.has(z)) return "non"; if (S_MID.has(z)) return "mid";
  if (f >= 0) return z < 89 ? "lan" : "act";
  return g === 1 ? "alk" : g === 2 ? "ae" : g <= 12 ? "tm" : "ptm";
}
// электрон бүтэц: Маделунгийн (n + l) дараалал + туршилтаар тогтоосон үл хамаарах тохиолдол; Слейтерийн дүрмээр гадна электроны Z_eff
const MAD = [[1, 0], [2, 0], [2, 1], [3, 0], [3, 1], [4, 0], [3, 2], [4, 1], [5, 0], [4, 2], [5, 1], [6, 0], [4, 3], [5, 2], [6, 1], [7, 0], [5, 3], [6, 2], [7, 1]];
const EXC = { 24: "4s1 3d5", 29: "4s1 3d10", 41: "5s1 4d4", 42: "5s1 4d5", 44: "5s1 4d7", 45: "5s1 4d8", 46: "5s0 4d10", 47: "5s1 4d10", 57: "4f0 5d1", 58: "4f1 5d1",
  64: "4f7 5d1", 78: "6s1 5d9", 79: "6s1 5d10", 89: "5f0 6d1", 90: "5f0 6d2", 91: "5f2 6d1", 92: "5f3 6d1", 93: "5f4 6d1", 96: "5f7 6d1", 103: "6d0 7p1" };
function fillOcc(z) { const o = new Map(); let left = z; for (const [n, l] of MAD) { if (left <= 0) break; const c = Math.min(left, 2 * (2 * l + 1)); o.set(n * 10 + l, c); left -= c; } return o; }
function econf(z) {
  const o = fillOcc(z);
  if (EXC[z]) for (const t of EXC[z].split(" ")) o.set(+t[0] * 10 + "spdf".indexOf(t[1]), +t.slice(2));
  const gkey = (k) => ((k / 10) | 0) * 10 + (k % 10 < 2 ? 0 : (k % 10) - 1);
  let gk = -1; for (const [k, c] of o) if (c > 0) gk = Math.max(gk, gkey(k));
  const gn = (gk / 10) | 0, gt = gk % 10, sh = [0, 0, 0, 0, 0, 0, 0]; let S = 0, same = 0;
  for (const [k, c] of o) {
    if (!c) continue; const n = (k / 10) | 0, key = gkey(k); sh[n - 1] += c;
    if (key > gk) continue;
    if (key === gk) same += c;
    else S += gt === 0 && n === gn - 1 ? c * 0.85 : c;
  }
  S += Math.max(0, same - 1) * (gn === 1 ? 0.3 : 0.35);
  const ng = [86, 54, 36, 18, 10, 2].find((q) => q < z) || 0, co = ng ? fillOcc(ng) : new Map();
  const parts = [...o].filter(([k, c]) => c > (co.get(k) || 0)).sort((a, b) => a[0] - b[0]);
  return { sh, zeff: +(z - S).toFixed(2), str: (ng ? `[${ESYM[ng - 1]}] ` : "") + parts.map(([k, c]) => `${(k / 10) | 0}${"spdf"[k % 10]}${sup(c)}`).join(" ") };
}
const EL = ESYM.map((s, i) => {
  const z = i + 1, [p, g, f] = epos(z), cf = econf(z), en = EEN[i], ms = EMASS[i];
  return { z, s, n: ENAME[i], p, g, f, cat: ecat(z, g, f), en, ie: EIE[i], r: ERAD[i], m: ms[0] === "[" ? +ms.slice(1, -1) : +ms, ms,
    met: en == null ? null : Math.round(100 * (3.98 - en) / 3.28), zeff: cf.zeff, cf };
});
const posTxt = (e) => `${e.p}-р үе, ${e.f >= 0 ? (e.z < 89 ? "лантаноид" : "актиноид") : e.g + "-р бүлэг"}`;

const M = {};

/* ======================= elem — металл, металл биш, металлоид: 4 сорил, ангилал, үелэх систем дэх байрлал ======================= */
M.elem = (X) => {
  const P = X.p, low = LOW();
  // r — 20 °C-ийн хувийн эсэргүүцэл, Ом·м; a — эсэргүүцлийн температурын коэффициент, 1/К; eg — хориотой бүсийн өргөн, эВ (хагас дамжуулагч)
  // lus: 0 металл гялбаа, 1 бүдэг металл төст, 2 гялбаагүй · mal: 0 давтагдана, 1 хагас уян, 2 үйрнэ, 3 бутарна, 4 хагарна · ph — оксидын уусмал (сургалтын)
  const EP = {
    Mg: { z: 12, c: "met", fm: "strip", col: "#c9cdd3", mt: 0.85, ro: 0.3, lus: 0, r: 4.39e-8, a: 0.004, mal: 0, ox: "MgO", ph: 10.4, fl: "#ffffff", sm: "#f1f5f9", pr: "#f8fafc",
      burn: "нүд гялбам цагаан дөлөөр шатаж цагаан утаа гаргав", oxn: "цагаан нунтаг MgO бага зэрэг уусаж Mg(OH)₂ үүсгэв" },
    Al: { z: 13, c: "met", fm: "strip", col: "#d6dadf", mt: 0.9, ro: 0.25, lus: 0, r: 2.65e-8, a: 0.0043, mal: 0, ox: "Al₂O₃", ph: 7.0, fl: "#fff6e0", sm: "#f1f5f9", pr: "#f8fafc",
      burn: "нунтаг нь тод цагаан оч цацран шатав", oxn: "цагаан нунтаг Al₂O₃ усанд уусахгүй" },
    Fe: { z: 26, c: "met", fm: "strip", col: "#8b8f95", mt: 0.8, ro: 0.42, lus: 0, r: 9.7e-8, a: 0.005, mal: 0, ox: "Fe₃O₄", ph: 7.0, fl: "#ffb347", sm: null, pr: "#2b2522",
      burn: "төмөр хөвөн улбар шар оч цацран шатав", oxn: "хар хүрэн хайрс Fe₃O₄ усанд уусахгүй" },
    Cu: { z: 29, c: "met", fm: "strip", col: "#c8743a", mt: 0.9, ro: 0.3, lus: 0, r: 1.68e-8, a: 0.0039, mal: 0, ox: "CuO", ph: 7.0, fl: null, glo: "#ff5a1f", sm: null, pr: "#1c1917",
      burn: "дөлгүй, улайсаж гадаргуу нь хар өнгөртэй болов", oxn: "хар өнгөр CuO усанд уусахгүй" },
    Zn: { z: 30, c: "met", fm: "lump", col: "#aab2b9", mt: 0.75, ro: 0.38, lus: 0, r: 5.9e-8, a: 0.0037, mal: 1, ox: "ZnO", ph: 7.0, fl: "#c4fff0", sm: "#f8fafc", pr: "#f5f5f4",
      burn: "хөхөвтөр ногоон дөлөөр шатаж цагаан утаа гаргав", oxn: "цагаан (халуун үед шар) нунтаг ZnO усанд уусахгүй" },
    Sn: { z: 50, c: "met", fm: "lump", col: "#d0d4d8", mt: 0.85, ro: 0.3, lus: 0, r: 1.09e-7, a: 0.0045, mal: 0, ox: "SnO₂", ph: 7.0, fl: "#fff7d6", sm: "#f8fafc", pr: "#f5f5f4",
      burn: "хайлж, цагаавтар дөлөөр аажим исэлдэв", oxn: "цагаан нунтаг SnO₂ усанд уусахгүй" },
    C: { z: 6, c: "non", fm: "rod", col: "#3a3c40", mt: 0.35, ro: 0.45, lus: 1, r: 1.0e-5, a: -0.0005, mal: 2, ox: "CO₂", ph: 5.0, fl: null, glo: "#ff7a1a", sm: null, pr: null,
      burn: "улайсаж, дөлгүй гэрэлтэн шатав", oxn: "өнгөгүй хий CO₂ бага зэрэг уусаж нүүрсхүчил H₂CO₃ үүсгэв" },
    S: { z: 16, c: "non", fm: "powder", col: "#f2d22e", mt: 0, ro: 0.85, lus: 2, r: 1e15, mal: 3, ox: "SO₂", ph: 3.0, fl: "#5b6dff", sm: null, pr: null,
      burn: "хайлж, тод хөх нил дөлөөр шатав", oxn: "хурц үнэртэй өнгөгүй хий SO₂ сайн уусаж H₂SO₃ үүсгэв" },
    P: { z: 15, c: "non", fm: "powder", col: "#a8352d", mt: 0, ro: 0.85, lus: 2, r: 1e12, mal: 3, ox: "P₄O₁₀", ph: 1.8, fl: "#fff1b0", sm: "#ffffff", pr: null,
      burn: "тод шар цагаан дөлөөр шатаж өтгөн цагаан утаа гаргав", oxn: "цагаан утаа P₄O₁₀ усанд сайн уусаж H₃PO₄ үүсгэв" },
    I: { z: 53, c: "non", fm: "crystal", col: "#3b3347", mt: 0.6, ro: 0.22, lus: 0, r: 1.3e7, mal: 3, ox: null, ph: null, fl: null, vap: "#9b4fe0", sm: null, pr: null,
      burn: "O₂-д шатсангүй — ягаан уур болж сублимацлагдав", oxn: "оксид үүсээгүй, ус иодоор шаргал хүрэн болов" },
    Si: { z: 14, c: "mid", fm: "lump", col: "#7f8792", mt: 0.7, ro: 0.28, lus: 0, r: 2.3e3, eg: 1.12, mal: 4, ox: "SiO₂", ph: 7.0, fl: "#fffbe8", sm: null, pr: "#f8fafc",
      burn: "маш өндөр температурт л гадаргуугаараа аажим исэлдэв", oxn: "цагаан SiO₂ усанд уусахгүй (шүлттэй урвалд ордог хүчиллэг оксид)" },
    Ge: { z: 32, c: "mid", fm: "lump", col: "#a6abb0", mt: 0.75, ro: 0.3, lus: 0, r: 0.46, eg: 0.67, mal: 4, ox: "GeO₂", ph: 6.0, fl: "#f8fbff", sm: null, pr: "#f8fafc",
      burn: "улайсаж аажим исэлдэв", oxn: "цагаан GeO₂ бага уусаж сул хүчиллэг орчин үүсгэв" },
    B: { z: 5, c: "mid", fm: "crystal", col: "#4b3c31", mt: 0.3, ro: 0.55, lus: 1, r: 1.0e4, eg: 1.5, mal: 4, ox: "B₂O₃", ph: 5.2, fl: "#4dff7a", sm: null, pr: "#f1f5f9",
      burn: "тод ногоон дөлөөр шатав", oxn: "шилэрхэг цагаан B₂O₃ уусаж сул борын хүчил H₃BO₃ үүсгэв" },
    Sb: { z: 51, c: "mid", fm: "lump", col: "#b9bec8", mt: 0.8, ro: 0.3, lus: 0, r: 4.17e-7, a: 0.0051, mal: 4, ox: "Sb₂O₃", ph: 7.0, fl: "#e8f0ff", sm: "#f8fafc", pr: "#f8fafc",
      burn: "хөхөвтөр цагаан дөлөөр шатаж цагаан утаа гаргав", oxn: "цагаан Sb₂O₃ усанд уусахгүй (амфотер оксид)" },
  };
  const MET = ["Mg", "Al", "Fe", "Cu", "Zn", "Sn"], NON = ["C", "S", "P", "I"], MID = ["Si", "Ge", "B", "Sb"], LET = "ABCDEFGH", CK = ["met", "non", "mid"];
  const CLS = { met: "Металл", non: "Металл биш", mid: "Металлоид" };
  const LUS = ["Металл гялбаатай — гэрлийг тод ойлгоно", "Бүдэг, металл төст гялбаатай", "Гялбаагүй, бүдэг"], LUSs = ["металл гялбаа", "бүдэг металл төст", "гялбаагүй"];
  const MAL = ["Хавтайж хэлбэр өөрчлөгдөв — уян, давтагдана", "Бага зэрэг хавтайж ирмэг нь цуурав (өрөөний температурт хэврэгдүү)", "Үйрч давхаргаараа хуурав — хэврэг",
    "Бутран нунтагтав — хэврэг", "Хагарч хурц ирмэгтэй хэлтэрхий болов — хэврэг"], MALs = ["давтагдана", "хагас уян", "үйрнэ", "бутарна", "хагарна"];
  const GEO = 5000, kB = 8.617e-5; // 5 см урт, 1 см × 1 мм огтлолтой хавтгай дээж: L/A = 5000 м⁻¹
  function resist(e, hot) {
    const Tk = hot ? 423.15 : 293.15; if (e.r >= 1e9) return Infinity;
    return e.eg ? e.r * GEO * Math.exp(e.eg / (2 * kB) * (1 / Tk - 1 / 293.15)) : e.r * GEO * (1 + e.a * (Tk - 293.15));
  }
  const fmtR = (v) => (v == null ? "—" : v < 0 || !Number.isFinite(v) || v > 2e8 ? "OL (> 200 МОм)" : v >= 1e6 ? nf(v / 1e6, 2) + " МОм" : v >= 1e3 ? nf(v / 1e3, 2) + " кОм"
    : v >= 1 ? nf(v, 2) + " Ом" : v >= 1e-3 ? nf(v * 1e3, 3) + " мОм" : nf(v * 1e6, 1) + " мкОм");

  /* ---- 3D: дээжийн тавиур (8 цагны шил) ---- */
  const FG = {
    strip: boxG(0.5, 0.03, 0.15),
    rod: (() => { const g = new T.CylinderGeometry(0.05, 0.05, 0.46, 14); g.rotateZ(Math.PI / 2); g.translate(0, 0.05, 0); return g; })(),
    lump: (() => { const g = new T.DodecahedronGeometry(0.14); g.scale(1.1, 0.7, 0.9); g.translate(0, 0.09, 0); return g; })(),
    powder: (() => { const g = new T.SphereGeometry(0.2, 16, 8, 0, TAU, 0, Math.PI / 2); g.scale(1, 0.45, 1); return g; })(),
    crystal: (() => { const g = new T.OctahedronGeometry(0.12); g.scale(1, 0.75, 0.8); g.translate(0, 0.08, 0); return g; })(),
  };
  const TR = (i) => [-7.25 + (i % 4) * 0.82, 0.06, 0.4 + Math.floor(i / 4) * 0.98];
  X.tag(X.add(X.rbox(3.5, 0.06, 2.2, 0.03, "#e2e8f0", { r: 0.7 }), -6.02, 0, 0.88), "Дээжийн тавиур — 8 үл мэдэгдэх элемент");
  const dish0 = X.lathe([[0, 0], [0.3, 0.012], [0.36, 0.07], [0.34, 0.085], [0.28, 0.03], [0, 0.02]], X.glass()); dish0.renderOrder = 2;
  const sMat = [], sMesh = [];
  for (let i = 0; i < 8; i++) {
    const p = TR(i), d = i ? dish0.clone() : dish0; X.add(d, p[0], p[1], p[2]);
    const m = own(X, "#cccccc", { r: 0.4, m: 0.5 }), mesh = new T.Mesh(FG.lump, m); X.add(mesh, p[0], p[1] + 0.01, p[2]); sMat.push(m); sMesh.push(mesh);
    const t = X.text(LET[i], { w: 0.2, size: 60, color: "#0f172a", bg: "#fef3c7" }); t.rotation.x = -0.7; X.add(t, p[0], 0.16, p[2] + 0.42);
    X.tag(mesh, `Дээж ${LET[i]} — дарж сонгох`, () => { X.setParam("smp", LET[i]); onSmp(); }); X.tag(d, `Дээж ${LET[i]} — дарж сонгох`, () => { X.setParam("smp", LET[i]); onSmp(); });
  }
  const wpM = own(X, "#cccccc", { r: 0.4, m: 0.5 }), wp = new T.Mesh(FG.lump, wpM); wp.visible = false; X.g.add(wp); X.tag(wp, "Сонгосон дээжийн хэсэг");
  /* ---- 1 · гялбаа: хар хавтан + гэрэлтүүлэгч ---- */
  const LP = [-3.85, 0, -0.85];
  X.tag(X.add(X.box(1.0, 0.06, 0.8, "#111827", { r: 0.5 }), LP[0], 0, LP[2]), "Хар хавтан — гялбааг харьцуулах дэвсгэр");
  X.add(X.cyl(0.25, 0.28, 0.08, "#334155", { m: 0.4 }), LP[0] - 0.75, 0, LP[2] - 0.45);
  X.add(X.tube([[LP[0] - 0.75, 0.05, LP[2] - 0.45], [LP[0] - 0.72, 1.35, LP[2] - 0.4], [LP[0] - 0.25, 1.72, LP[2] - 0.12], [LP[0], 1.62, LP[2]]], 0.03, "#475569", { r: 0.4 }));
  const shade = X.cyl(0.06, 0.24, 0.24, "#475569", { m: 0.3, side: 2 }); X.add(shade, LP[0], 1.36, LP[2]);
  const bulbM = own(X, "#fff7d6", { e: "#fff1b8", ei: 0.1 }); X.add(new T.Mesh(new T.SphereGeometry(0.09, 14, 10), bulbM), LP[0], 1.38, LP[2]);
  const glint = new T.Mesh(new T.SphereGeometry(1, 10, 8), glow(X, "#ffffff", 0.9)); glint.visible = false; X.g.add(glint);
  /* ---- 2 · 4 утастай миллиомметр + халаагуур ---- */
  const OP = [-1.25, 0, 0.6], hp = X.hotplate(); hp.g.scale.setScalar(0.5); X.add(hp.g, OP[0], 0, OP[2]); X.tag(hp.g, "Халаагуур — дээжийг 150 °C хүртэл");
  const hpTop = 0.34, PU = hpTop + 0.45, PD = hpTop + 0.07;
  const meter = X.device({ w: 1.6, h: 1.05, d: 0.8, screen: { w: 1.38, h: 0.46, y: 0.72, px: 360 }, label: "4 утастай миллиомметр", knobs: [[-0.55, 0.22], [0.55, 0.22, "#dc2626"]] });
  X.add(meter.g, OP[0], 0, OP[2] - 1.55); X.tag(meter.g, "4 утастай (Кельвиний) эсэргүүцэл хэмжигч: гүйдлийн ба хүчдэлийн тусдаа утас — холбоосын эсэргүүцлийг үл тооно");
  X.add(X.cyl(0.04, 0.04, 1.32, "#c7ccd4", { m: 0.8, r: 0.3 }), OP[0] + 0.85, 0, OP[2]); X.add(X.box(0.95, 0.05, 0.08, "#94a3b8", { m: 0.6 }), OP[0] + 0.42, 1.27, OP[2]);
  const probes = new T.Group(); X.add(probes, OP[0], PU, OP[2]);
  [-0.12, 0.12].forEach((dx, j) => { const pr = X.cyl(0.016, 0.016, 0.86, j ? "#dc2626" : "#111827", { r: 0.5 }); pr.position.x = dx; probes.add(pr); });
  X.wire([OP[0] - 0.5, 0.25, OP[2] - 1.14], [OP[0] + 0.4, 1.27, OP[2]], "#111827", { sag: 0.5 }); X.wire([OP[0] + 0.5, 0.25, OP[2] - 1.14], [OP[0] + 0.5, 1.27, OP[2]], "#dc2626", { sag: 0.4 });
  /* ---- 3 · дөш ба алх ---- */
  const AP = [1.35, 0, 0.7], anvTop = 0.5;
  X.add(X.box(1.2, 0.1, 0.8, "#57534e", { r: 0.7 }), AP[0], 0, AP[2]); X.tag(X.add(X.box(0.85, 0.4, 0.5, "#4b5563", { m: 0.85, r: 0.3 }), AP[0], 0.1, AP[2]), "Ган дөш");
  const ham = new T.Group(); ham.position.set(AP[0] + 0.92, anvTop + 0.17, AP[2]); X.g.add(ham); ham.rotation.z = -0.9;
  const hh = X.cyl(0.035, 0.035, 0.95, "#a16207", { r: 0.6 }); hh.rotation.z = Math.PI / 2; ham.add(hh);
  const hhead = X.box(0.18, 0.3, 0.24, "#374151", { m: 0.85, r: 0.3 }); hhead.position.set(-0.92, -0.15, 0); ham.add(hhead); X.tag(hhead, "Алх");
  const frag = fx(X, 18, { mat: own(X, "#ffffff", { r: 0.5, m: 0.3 }), geo: new T.TetrahedronGeometry(1), seed: 3 });
  /* ---- 4 · шатаагуур, O₂-той сав, шатаах халбага ---- */
  const BP = [3.25, 0, 1.25], JP = [4.45, 0, -0.2], brn = X.burner(); brn.g.scale.setScalar(0.7); X.add(brn.g, BP[0], 0, BP[2]); X.tag(brn.g, "Спиртийн шатаагуур");
  const jar = X.vessel("beaker", { r: 0.46, h: 1.65, color: "#e0f2fe", op: 0.35, level: 0.1 }); X.add(jar.g, JP[0], 0, JP[2]); X.tag(jar.g, "Хүчилтөрөгчтэй сав (ёроолд бага зэрэг ус)");
  const lid = X.box(1.02, 0.03, 1.02, X.glass()); lid.renderOrder = 2; X.add(lid, JP[0], 1.66, JP[2]);
  const o2t = X.text("O₂", { w: 0.34, size: 64, color: "#1d4ed8", bg: "#eff6ff" }); X.add(o2t, JP[0], 0.95, JP[2] + 0.47);
  const fogM = own(X, "#ffffff", { op: 0 }), fog = X.cyl(0.4, 0.4, 1.45, fogM, { seg: 24 }); fog.renderOrder = 1; X.add(fog, JP[0], 0.08, JP[2]);
  const spoon = new T.Group(); X.g.add(spoon); X.tag(spoon, "Шатаах халбага (тагтай)");
  spoon.add(X.cyl(0.015, 0.015, 1.55, "#9ca3af", { m: 0.8, r: 0.3 })); spoon.add(X.cyl(0.075, 0.05, 0.06, "#6b7280", { m: 0.7, r: 0.4 }));
  const disc = X.cyl(0.4, 0.4, 0.02, "#9ca3af", { m: 0.8, r: 0.3 }); disc.position.y = 0.9; spoon.add(disc);
  const fillM = own(X, "#cccccc", { r: 0.6 }), sfill = new T.Mesh(new T.SphereGeometry(0.055, 12, 8), fillM); sfill.position.y = 0.05; sfill.visible = false; spoon.add(sfill);
  const SR = [5.75, 0.12, 1.15], SF = [BP[0], 1.48, BP[2]], SJ = [JP[0], 0.75, JP[2]];
  const flame = fx(X, low ? 50 : 110, { seed: 5 }), smoke = fx(X, low ? 30 : 70, { add: false, op: 0.4, seed: 9 });
  /* ---- монитор: үелэх систем ---- */
  const LOOK = { lus: [[LP[0], 0.6, LP[2] + 0.3], 7], res: [[OP[0], 0.7, OP[2] - 0.5], 7], ham: [[AP[0], 0.5, AP[2]], 6.5], ox: [[(BP[0] + JP[0]) / 2, 0.9, 0.4], 7.5],
    pos: [[6.35, 1.2, -2.0], 7], chk: [[-0.4, 0.8, -0.6], 18.6] };
  const mon = X.monitor({ w: 3.1, h: 1.9 }); X.add(mon.g, 6.35, 0, -2.25, -0.35); X.tag(mon.mesh, "Үелэх систем: дээжийг байршуулж тулгах");
  [["1 · Гялбаа", [LP[0] - 0.75, 2.6, LP[2]]], ["2 · Эсэргүүцэл", [OP[0] + 0.2, 1.5, OP[2] - 1.5]], ["3 · Алх, дөш", [AP[0], 1.35, AP[2]]], ["4 · O₂-д шатаах", [JP[0], 2.05, JP[2]]]].forEach(([s, p]) => X.label(s, p));

  /* ---- төлөв ---- */
  const Q = queue(), gS = gate(10), gM = gate(4);
  let seed = 1, set = [], R = [], lampK = 0, burnK = 0, burnE = null, ohmTxt = ["R = —", "T = 20 °C"], ohmLast = "", monDirty = true, cur = 0;
  const blank = () => ({ lus: 0, r20: null, r150: null, ham: 0, ox: 0, ph: null, cls: "", rev: 0 });
  const E = (i) => EP[set[i]];
  function deal() {
    const r = rng(seed); set = shuffle([...shuffle(MET, r).slice(0, 3), ...shuffle(NON, r).slice(0, 3), ...shuffle(MID, r).slice(0, 2)], r); R = set.map(blank);
    set.forEach((k, i) => { const e = EP[k]; sMesh[i].geometry = FG[e.fm]; paint(X, sMat[i], e.col); sMat[i].metalness = e.mt; sMat[i].roughness = e.ro; });
    monDirty = true;
  }
  function setWP(e) { wp.geometry = FG[e.fm]; paint(X, wpM, e.col); wpM.metalness = e.mt; wpM.roughness = e.ro; wp.scale.set(1, 1, 1); wp.visible = true; }
  function stations() {
    Q.clear(); lampK = 0; burnK = 0; burnE = null; bulbM.emissiveIntensity = 0.1; glint.visible = false; probes.position.y = PU; hp.set(0); ham.rotation.z = -0.9; brn.set(0);
    spoon.position.set(...SR); sfill.visible = false; fillM.emissiveIntensity = 0; lid.visible = true; jar.setColor("#e0f2fe", 0.35); jar.setLevel(0.1); fogM.opacity = 0;
    frag.clear(); flame.clear(); smoke.clear(); ohmTxt = ["R = —", `T = ${P.hot ? 150 : 20} °C`];
  }
  function startAt(i) { Q.flush(); stations(); const e = E(i); setWP(e); const p = TR(i); wp.position.set(p[0], p[1] + 0.02, p[2]); return e; }
  const measR = (i, hot) => { const v = resist(E(i), hot); return Number.isFinite(v) && v <= 2e8 ? +(v * (1 + 0.01 * subR(seed, i * 8 + (hot ? 1 : 0)).g())).toPrecision(4) : -1; };
  const measPh = (i) => { const e = E(i); return e.ph == null ? null : clamp(Math.round((e.ph + 0.3 * subR(seed, i * 8 + 3).g()) * 2) / 2, 0, 14); };

  function doLus() {
    const i = cur, e = startAt(i);
    Q.hop(wp, [LP[0], 0.07, LP[2]], 0.9, 0.6).seq(0.7, (k) => { lampK = k; }, () => { R[i].lus = 1; X.note(`Дээж ${LET[i]}: ${LUS[e.lus]}`); rebuild(); X.step(0); });
  }
  function doRes() {
    const i = cur, hot = !!P.hot; startAt(i);
    Q.hop(wp, [OP[0], hpTop + 0.01, OP[2]], 1.0, 0.6)
      .seq(hot ? 1.0 : 0.15, (k) => { hp.set(hot ? k : 0); ohmTxt = ["R = …", `T = ${Math.round(lerp(20, hot ? 150 : 20, k))} °C`]; })
      .seq(0.35, (k) => { probes.position.y = lerp(PU, PD, k); })
      .seq(0.45, (k) => { ohmTxt = [k < 1 ? "R = …" : "", `T = ${hot ? 150 : 20} °C · 4 утас`]; }, () => {
        const v = measR(i, hot); if (hot) R[i].r150 = v; else R[i].r20 = v; ohmTxt = ["R = " + fmtR(v), `T = ${hot ? 150 : 20} °C · 4 утас`];
        X.note(`Дээж ${LET[i]}: R(${hot ? 150 : 20} °C) = ${fmtR(v)}`); rebuild(); setChart(); if (R.some((q) => q.r20 != null && q.r150 != null)) X.step(1); });
  }
  function doHam() {
    const i = cur, e = startAt(i);
    Q.hop(wp, [AP[0], anvTop + 0.005, AP[2]], 1.0, 0.6).seq(0.4, (k) => { ham.rotation.z = lerp(-0.9, -1.3, k); })
      .seq(0.16, (k) => { ham.rotation.z = lerp(-1.3, 0, k); }, () => {
        const at = [AP[0], anvTop + 0.06, AP[2]];
        if (e.mal === 0) wp.scale.set(1.35, 0.32, 1.3);
        else if (e.mal === 1) { wp.scale.set(1.15, 0.6, 1.1); frag.emit(3, at, { c: e.col, v: 1.2, up: 1.0, g: 9, s: 0.035, life: 2.2, floor: 0.02 }); }
        else { wp.visible = false; frag.emit(e.mal === 3 ? 18 : 12, at, { c: e.col, v: 1.6, up: 1.3, g: 9, s: e.mal === 3 ? 0.03 : 0.055, life: 2.4, floor: 0.02 }); } })
      .seq(0.5, (k) => { ham.rotation.z = lerp(0, -0.9, k); }, () => { R[i].ham = 1; X.note(`Дээж ${LET[i]}: ${MAL[e.mal]}`); rebuild(); X.step(2); });
  }
  function doOx() {
    const i = cur, e = startAt(i); wp.visible = false; sfill.visible = true; paint(X, fillM, e.col); jar.setColor("#e0f2fe", 0.35); brn.set(1);
    fillM.emissive.copy(X.col(e.glo || e.fl || "#ff6a00")); if (e.sm || e.vap) paint(X, fogM, e.vap || e.sm);
    Q.hop(spoon, SF, 2.3, 0.7).seq(0.7, (k) => { fillM.emissiveIntensity = k * 0.8; })
      .hop(spoon, SJ, 2.5, 0.7, () => { lid.visible = false; brn.set(0); burnE = e; })
      .seq(1.6, (k) => { burnK = 1 - k * 0.6; if (e.sm || e.vap) fogM.opacity = k * (e.vap ? 0.3 : 0.38); }, () => {
        burnK = 0; burnE = null; fillM.emissiveIntensity = 0; if (e.pr) paint(X, fillM, e.pr); else sfill.visible = !!e.vap; })
      .seq(0.8, (k) => { const ph = measPh(i); jar.setColor(mix("#e0f2fe", e.ox ? uni(ph) : "#b07d2b", k), lerp(0.35, 0.72, k)); }, () => {
        const ph = measPh(i); R[i].ox = 1; R[i].ph = ph; fogM.opacity *= 0.5;
        X.note(`Дээж ${LET[i]}: ${e.burn}; ${e.oxn}${ph == null ? "" : ` — индикатор ${uniName(ph)}, pH ≈ ${nf(ph, 1)}`}`); rebuild(); X.step(3); });
  }
  function doCls() {
    const i = cur; Q.flush();
    if (R[i].rev) { X.note(`Дээж ${LET[i]}-г үелэх системд байршуулсан — ангиллыг өөрчлөхгүй`, true); return; }
    const nt = (R[i].lus ? 1 : 0) + (R[i].r20 != null || R[i].r150 != null ? 1 : 0) + R[i].ham + R[i].ox;
    R[i].cls = oneOf(P.cls, CK, "met"); rebuild(); X.note(`Дээж ${LET[i]} → ${CLS[R[i].cls]}${nt < 3 ? " (анхаар: 3-аас цөөн сорил хийсэн)" : ""}`, nt < 3);
  }
  function doPos() {
    const i = cur; Q.flush();
    if (!R[i].cls) { X.note(`Эхлээд дээж ${LET[i]}-г ангилж бүртгэ`, true); return; }
    R[i].rev = 1; const e = E(i), el = EL[e.z - 1], ok = R[i].cls === e.c; monDirty = true; rebuild();
    X.note(`${LET[i]} = ${el.s} (${el.n}), ${posTxt(el)} — ${CLS[e.c]}; таны ангилал ${ok ? "зөв ✓" : "буруу ✗"}`, !ok); X.step(4);
  }
  function rebuild() {
    X.clearRows();
    R.forEach((q, i) => { if (!(q.lus || q.r20 != null || q.r150 != null || q.ham || q.ox || q.cls)) return; const e = E(i), el = EL[e.z - 1];
      X.row([LET[i], q.lus ? LUSs[e.lus] : "—", fmtR(q.r20), fmtR(q.r150), q.ham ? MALs[e.mal] : "—", q.ox ? (q.ph == null ? "оксидгүй" : nf(q.ph, 1)) : "—",
        q.cls ? CLS[q.cls] : "—", q.rev ? `${el.s} · ${posTxt(el)}` : "—"]); });
    monDirty = true;
  }
  function setChart() {
    const a = [], b = []; R.forEach((q, i) => { if (q.r20 > 0) a.push([i + 1, q.r20]); if (q.r150 > 0) b.push([i + 1, q.r150]); }); X.plotSet(0, a); X.plotSet(1, b);
  }
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H, cw = 52, ch = 58, x0 = (W - 18 * cw) / 2, y0 = 70;
    c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    txt(c, "Үелэх систем — дээжийн байрлал", 26, 34, { f: F(28, 800), c: "#e2e8f0" });
    txt(c, `Байршуулсан ${R.filter((q) => q.rev).length}/8`, W - 26, 34, { f: F(24, 800), c: "#fde68a", a: "right" });
    const cls3 = (e) => (e.cat === "mid" ? "mid" : e.cat === "non" || e.cat === "hal" || e.cat === "nob" ? "non" : "met"), CC = { met: "#334155", mid: "#166534", non: "#854d0e" };
    for (const e of EL) { if (e.f > 0) continue; const x = x0 + (e.g - 1) * cw, y = y0 + (e.p - 1) * ch; c.fillStyle = CC[cls3(e)]; rr(c, x + 2, y + 2, cw - 4, ch - 4, 6); c.fill();
      txt(c, e.f === 0 ? (e.p === 6 ? "La*" : "Ac*") : e.s, x + cw / 2, y + ch / 2, { f: F(19, 700), c: "#e2e8f0", a: "center" }); }
    R.forEach((q, i) => { if (!q.rev) return; const e = E(i), el = EL[e.z - 1], x = x0 + (el.g - 1) * cw + cw / 2, y = y0 + (el.p - 1) * ch + ch / 2, ok = q.cls === e.c;
      c.lineWidth = 5; c.strokeStyle = ok ? "#4ade80" : "#f87171"; c.beginPath(); c.arc(x, y, 25, 0, TAU); c.stroke();
      c.fillStyle = "#fbbf24"; c.beginPath(); c.arc(x + 18, y - 18, 13, 0, TAU); c.fill(); txt(c, LET[i], x + 18, y - 18, { f: F(17, 900), c: "#111827", a: "center" }); });
    const ly = y0 + 7 * ch + 34; [["Металл", CC.met], ["Металлоид", CC.mid], ["Металл биш", CC.non]].forEach(([n, cc], j) => {
      c.fillStyle = cc; rr(c, 40 + j * 230, ly - 13, 26, 26, 5); c.fill(); txt(c, n, 76 + j * 230, ly, { f: F(22, 700), c: "#cbd5e1" }); });
    txt(c, "○ ногоон — ангилал зөв, улаан — буруу", W - 26, ly, { f: F(20, 700), c: "#94a3b8", a: "right" });
    mon.refresh();
  }
  function summary() {
    Q.flush();
    const nOk = R.filter((q, i) => q.cls === E(i).c).length, nCls = R.filter((q) => q.cls).length, nRev = R.filter((q) => q.rev).length;
    const nT = R.reduce((s, q) => s + (q.lus ? 1 : 0) + (q.r20 != null || q.r150 != null ? 1 : 0) + q.ham + q.ox, 0);
    const semi = R.map((q, i) => [q, i]).filter(([q, i]) => E(i).c === "mid" && E(i).eg && q.r20 > 0 && q.r150 > 0);
    const metl = R.map((q, i) => [q, i]).filter(([q, i]) => E(i).c === "met" && q.r20 > 0 && q.r150 > 0);
    const sc = Math.round(60 * nOk / 8 + 25 * nT / 32 + 15 * nRev / 8), ck = (b) => (b ? "✓" : "✗");
    const lines = R.map((q, i) => { const e = E(i), el = EL[e.z - 1];
      return `${LET[i]}: ${q.cls ? esc(CLS[q.cls]) : "—"}${q.rev ? ` → ${el.s} (${esc(CLS[e.c])}) ${ck(q.cls === e.c)}` : " (байршуулаагүй)"}`; }).join(" · ");
    X.result(`<b>Металл, металл биш, металлоид — ${sc}/100</b><br>Зөв ангилал: <b>${nOk}/8</b> (ангилсан ${nCls}) · сорил: ${nT}/32 · байршуулсан: ${nRev}/8<br>${lines}<br>` +
      `${ck(metl.length > 0)} Металлын R халаахад өссөн${metl.length ? ` (${metl.map(([q, i]) => `${LET[i]}: ×${nf(q.r150 / q.r20, 2)}`).join(", ")})` : " — 20 ба 150 °C-д хэмжээгүй"} · ` +
      `${ck(semi.length > 0)} Хагас дамжуулагч (металлоид)-ийн R огцом буурсан${semi.length ? ` (${semi.map(([q, i]) => `${LET[i]}: ×${sci(q.r150 / q.r20, 1)}`).join(", ")})` : " — хэмжээгүй"}.<br>` +
      `Дүрэм: металл — гялбаатай, дамжуулалт сайн (R ~ 0.1 мОм, халаахад α ≈ 0.004 К⁻¹-ээр өснө), давтагдана, оксид нь суурилаг эсвэл уусдаггүй; металл биш — ихэвчлэн гялбаагүй, ` +
      `дамжуулдаггүй (бал чулуу — үл хамаарах), хэврэг, оксид нь хүчиллэг (pH &lt; 7); металлоид — металл гялбаатай боловч хэврэг, хагас дамжуулагч (R халаахад exp(E<sub>g</sub>/2kT)-аар буурна), ` +
      `оксид нь сул хүчиллэг/амфотер. Үелэх системд металлоидууд B–Si–Ge–As–Sb–Te шатан шугамын дагуу металл ба металл бишийг зааглана.`);
    X.step(5); return sc;
  }
  function onSmp() { Q.flush(); stations(); cur = Math.max(0, LET.indexOf(P.smp)); wp.visible = false; }

  const I = {
    title: "Металл, металл биш, металлоид: гялбаа, дамжуулалт, давтагдах чанар, оксидын орчноор ангилах",
    goal: "8 үл мэдэгдэх элементийн дээжийг <b>гялбаа</b>, <b>цахилгаан эсэргүүцэл</b> (20 ба 150 °C), <b>цохиход хэлбэр өөрчлөгдөх эсэх</b>, <b>оксидын усан уусмалын орчноор</b> " +
      "шалгаж металл, металл биш, металлоид гэж ангилах; үелэх систем дэх байрлалтай нь тулгаж шатан шугамын утгыг ойлгох.",
    kit: ["Үл мэдэгдэх 8 дээж (цагны шилэнд) — seed-ээр сонгогдоно", "Хар хавтан ба гэрэлтүүлэгч", "4 утастай миллиомметр, халаагуур (150 °C)", "Ган дөш, алх",
      "Хүчилтөрөгчтэй сав, шатаах халбага, спиртийн шатаагуур", "Универсал индикатор (pH 0–14)", "Үелэх системтэй дэлгэц"],
    theory: "<p><b>Металл:</b> металлын холбоо — эерэг ионуудын тор ба чөлөөт электрон. Иймд гялбаатай, цахилгаан ба дулаан сайн дамжуулна, давтагдана (ионы давхарга " +
      "хоорондоо гулсана). Халаахад торны чичиргээ ихсэж эсэргүүцэл өснө: R = R₀(1 + αΔT), α ≈ 0.004 К⁻¹. Оксид нь суурилаг: MgO + H₂O → Mg(OH)₂ (pH &gt; 7), эсвэл усанд уусдаггүй.</p>" +
      "<p><b>Металл биш:</b> ковалент молекул эсвэл тор — гялбаагүй (иод, бал чулуу үл хамаарах), дамжуулдаггүй (бал чулуу — давхаргын π-электроноор дамжуулна), хэврэг. " +
      "Оксид нь хүчиллэг: SO₂ + H₂O ⇌ H₂SO₃, P₄O₁₀ + 6H₂O → 4H₃PO₄, CO₂ + H₂O ⇌ H₂CO₃ (pH &lt; 7).</p>" +
      "<p><b>Металлоид</b> (B, Si, Ge, As, Sb, Te): металл гялбаатай боловч хэврэг, <b>хагас дамжуулагч</b> — R ∝ exp(E<sub>g</sub>/2kT): Si (E<sub>g</sub> = 1.12 эВ) 20 → 150 °C-д ~1000 дахин буурна. " +
      "Оксид нь сул хүчиллэг эсвэл амфотер. Хувийн эсэргүүцэл, E<sub>g</sub> — лавлах утга (цэвэр дээж); pH-ийн утга, дээжийн хэмжээ — <b>сургалтын утга</b>.</p>",
    safety: "Хамгаалах шил, бээлий заавал. Магни тод хэт ягаан туяатай дөлөөр шатдаг тул <b>дөл рүү шууд бүү хар</b>. Хүхэр, фосфорыг <b>зөвхөн татах шүүгээнд</b> шатаа — SO₂ ба P₄O₁₀ " +
      "амьсгалын замыг цочроодог. Хүчилтөрөгчтэй савны ёроолд ус эсвэл элс хийж халуун хэсгээс шилийг хамгаал. Иодын уур хортой — битүү саванд. Алхаар цохихдоо хэлтэрхийгээс " +
      "хамгаалах хаалт ашигла; халаагуурын гадаргуу 150 °C — хямсаагаар ажилла.",
    steps: ["Дээжийг (A–H) сонгож гэрэлтүүлэгч дор гялбааг ажигла", "Эсэргүүцлийг 20 °C ба халаагуур дээр 150 °C-д хэмж (металл ↔ хагас дамжуулагч)",
      "Дөшин дээр алхаар цохиж хэлбэр өөрчлөгдөх эсэхийг шалга", "Хүчилтөрөгчтэй саванд шатааж, оксидын уусмалд универсал индикатор дусааж pH-ийг тодорхойл",
      "Ангиллаа бүртгээд «Үелэх системд байршуулах»-аар байрлалтай нь тулга", "8 дээжийг ангилаад дүгнэлт гарга"],
    params: [
      { k: "smp", n: "Дээж", opts: [...LET].map((l) => [l, "Дээж " + l]), v: "A" },
      { k: "hot", n: "Дээжийг 150 °C хүртэл халаах (эсэргүүцэлд)", bool: true, v: false },
      { k: "cls", n: "Таны ангилал", opts: CK.map((k) => [k, CLS[k]]), v: "met" },
    ],
    actions: [{ k: "lus", n: "Гялбааг ажиглах", icon: "eye" }, { k: "res", n: "Эсэргүүцэл хэмжих", icon: "zap" }, { k: "ham", n: "Алхаар цохих", icon: "bolt" },
      { k: "ox", n: "Шатааж, pH шалгах", icon: "fire" }, { k: "cls", n: "Ангиллыг бүртгэх", icon: "tag" }, { k: "pos", n: "Үелэх системд байршуулах", icon: "board" },
      { k: "chk", n: "Дүгнэлт", icon: "check", pri: true }],
    chart: { x: "Дээж (1 = A … 8 = H)", y: "R, Ом (лог)", type: "scatter", logy: true, xr: [0.5, 8.5], series: [{ n: "20 °C", c: "#2563eb" }, { n: "150 °C", c: "#dc2626" }] },
    cols: ["Дээж", "Гялбаа", "R (20 °C)", "R (150 °C)", "Цохиход", "Оксидын pH", "Таны ангилал", "Үелэх систем"],
    view: { pos: [-0.4, 9.6, 15.8], target: [-0.4, 0.8, -0.6] },
    reset() { seed = newSeed(); deal(); cur = Math.max(0, LET.indexOf(P.smp)); stations(); wp.visible = false; X.clearRows(); X.result(null); setChart(); },
    onParam(k) { if (k === "smp") onSmp(); else if (k === "hot" && !Q.busy) { ohmTxt = [ohmTxt[0], `T = ${P.hot ? 150 : 20} °C`]; } },
    onAction(k) {
      const lk = LOOK[k]; if (lk) X.look(lk[0], lk[1]); // камер тухайн станц руу зөөлөн шилжинэ (Дүгнэлт — бүх ширээ)
      if (k === "lus") doLus(); else if (k === "res") doRes(); else if (k === "ham") doHam(); else if (k === "ox") doOx();
      else if (k === "cls") doCls(); else if (k === "pos") doPos(); else if (k === "chk") summary();
    },
    tick(dt, t) {
      dt = clamp(fin(dt), 0, 0.05); Q.run(dt); frag.tick(dt); flame.tick(dt); smoke.tick(dt);
      bulbM.emissiveIntensity = 0.1 + 1.6 * lampK;
      const e = set.length ? E(cur) : null;
      glint.visible = !!e && lampK > 0.5 && wp.visible && e.lus < 2;
      if (glint.visible) { const s = (e.lus === 0 ? 0.07 : 0.035) * (0.75 + 0.25 * Math.sin(fin(t) * 9)); glint.scale.setScalar(s); glint.position.set(wp.position.x + 0.06, wp.position.y + 0.16, wp.position.z + 0.04); }
      if (burnE && burnK > 0) { const p = spoon.position, b = burnE;
        if (b.fl) flame.emit(low ? 2 : 4, [p.x, p.y + 0.08, p.z], { c: b.fl, s: 0.06, life: 0.45, up: 0.9, v: 0.35, sp: 0.06 });
        if (b.glo) fillM.emissiveIntensity = 0.6 + 0.3 * Math.sin(fin(t) * 20);
        if (b.sm || b.vap) smoke.emit(1, [p.x, p.y + 0.12, p.z], { c: b.vap || b.sm, s: 0.07, life: 1.0, up: 0.45, v: 0.3, sp: 0.1, grow: 2 }); }
      if (gS(dt)) { const s = ohmTxt.join("|"); if (s !== ohmLast) { ohmLast = s; meter.scr.set(ohmTxt); } }
      if (monDirty && gM(dt)) { monDirty = false; drawMon(); }
    },
    read() {
      const i = cur, q = R[i] || blank(), e = set.length ? E(i) : null, el = e ? EL[e.z - 1] : null;
      return [["Дээж", `${LET[i]} — ${q.rev && el ? el.s + " (" + el.n + ")" : "үл мэдэгдэх"}`], ["Гялбаа", q.lus && e ? LUSs[e.lus] : "—"], ["R (20 °C)", fmtR(q.r20)], ["R (150 °C)", fmtR(q.r150)],
        ["Цохиход", q.ham && e ? MALs[e.mal] : "—"], ["Оксидын уусмал", q.ox ? (q.ph == null ? "оксидгүй" : `pH ≈ ${nf(q.ph, 1)} · ${medium(q.ph)}`) : "—"],
        ["Таны ангилал", q.cls ? CLS[q.cls] : "—"], ["Ангилсан", `${R.filter((x) => x.cls).length}/8`]];
    },
    busy: () => Q.busy,
    snap: () => ({ seed, R: R.map((q) => [q.lus, q.r20, q.r150, q.ham, q.ox, q.ph, q.cls, q.rev]) }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = int(s.seed, 1, 4294967295, seed); deal(); Q.clear(); stations(); cur = Math.max(0, LET.indexOf(P.smp)); wp.visible = false;
      const rv = (v) => (v == null ? null : num(v, -1, 1e12, null));
      arr(s.R, 8).forEach((a, i) => { if (!Array.isArray(a)) return;
        R[i] = { lus: a[0] ? 1 : 0, r20: rv(a[1]), r150: rv(a[2]), ham: a[3] ? 1 : 0, ox: a[4] ? 1 : 0, ph: a[5] == null ? null : num(a[5], 0, 14, null), cls: oneOf(a[6], ["", ...CK], ""), rev: a[7] ? 1 : 0 };
        if (R[i].rev && !R[i].cls) R[i].rev = 0; });
      rebuild(); setChart(); monDirty = true;
    },
    // хуваалцсан FG геометрүүд: зөвхөн одоо залгагдсан нь тайзны traverse-ээр чөлөөлөгдөнө — бүгдийг энд (давхар dispose аюулгүй)
    dispose() { Object.values(FG).forEach((g) => g.dispose()); },
  };
  return I;
};
/* ======================= metp — металлын физик шинж: дамжуулалт, нягт, хатуулаг, сунах чанар, электрон хий ======================= */
M.metp = (X) => {
  const P = X.p, low = LOW();
  // лавлах утга (20 °C): d — г/см³, re — нОм·м, a — 1/К, kap — Вт/(м·К), cp — Ж/(г·К), mohs — Моос, tm — °C, v — валент электрон (Друде).
  // nb — 1 мм зузаан туузыг ±90° нугалахад хугарах хүртэлх тоо, el — суналт % (зөөлрүүлсэн) — сургалтын утга.
  const MT = [
    { s: "Ag", n: "Мөнгө", c: "#dfe3e8", Mm: 107.87, d: 10.49, re: 15.9, a: 0.0038, kap: 429, cp: 0.235, mohs: 2.5, nb: 14, el: 48, cr: "ГТК (fcc)", v: 1, tm: 961.8 },
    { s: "Cu", n: "Зэс", c: "#c8743a", Mm: 63.546, d: 8.96, re: 16.8, a: 0.00393, kap: 401, cp: 0.385, mohs: 3.0, nb: 12, el: 45, cr: "ГТК (fcc)", v: 1, tm: 1084.6 },
    { s: "Al", n: "Хөнгөн цагаан", c: "#cfd4da", Mm: 26.982, d: 2.70, re: 26.5, a: 0.00403, kap: 237, cp: 0.897, mohs: 2.75, nb: 9, el: 40, cr: "ГТК (fcc)", v: 3, tm: 660.3 },
    { s: "Mg", n: "Магни", c: "#b9bec5", Mm: 24.305, d: 1.74, re: 43.9, a: 0.0040, kap: 156, cp: 1.023, mohs: 2.5, nb: 2, el: 8, cr: "НГ (hcp)", v: 2, tm: 650 },
    { s: "Zn", n: "Цайр", c: "#a7b0b8", Mm: 65.38, d: 7.14, re: 59.0, a: 0.0037, kap: 116, cp: 0.388, mohs: 2.5, nb: 3, el: 20, cr: "НГ (hcp)", v: 2, tm: 419.5 },
    { s: "Fe", n: "Төмөр", c: "#7d8188", Mm: 55.845, d: 7.87, re: 97.1, a: 0.0050, kap: 80.4, cp: 0.449, mohs: 4.0, nb: 8, el: 40, cr: "ЭТК (bcc)", v: 2, tm: 1538 },
    { s: "Sn", n: "Цагаан тугалга", c: "#d3d6d9", Mm: 118.71, d: 7.29, re: 109, a: 0.0042, kap: 66.8, cp: 0.228, mohs: 1.5, nb: 18, el: 55, cr: "тетрагональ (β)", v: 4, tm: 231.9 },
    { s: "Pb", n: "Хар тугалга", c: "#6f7580", Mm: 207.2, d: 11.34, re: 208, a: 0.0039, kap: 35.3, cp: 0.129, mohs: 1.5, nb: 30, el: 50, cr: "ГТК (fcc)", v: 4, tm: 327.5 },
  ];
  const MK = MT.map((m) => m.s), NA = 6.022e23, QE = 1.602e-19, ME = 9.109e-31, HB = 1.0546e-34, L0 = 2.44e-8, AW = Math.PI * 0.25e-3 ** 2, IC = 1.0;
  const R0 = 0.0025, HH = 12, LNT = Math.log((95 - 22) / (55 - 22)), SPD = 20, TMAX = 1800, CUi = 1;
  MT.forEach((m) => { m.sig = 1000 / m.re; m.ne = m.v * m.d * 1e6 * NA / m.Mm; m.tau = ME / (m.ne * QE * QE * m.re * 1e-9); m.vf = HB * Math.cbrt(3 * Math.PI ** 2 * m.ne) / ME;
    m.lf = m.vf * m.tau; m.wf = m.kap * m.re * 1e-9 / 293.15; m.xss = Math.sqrt(m.kap * R0 / (2 * HH)) * LNT; m.al = m.kap / (m.d * 1e3 * m.cp * 1e3); m.th = m.xss ** 2 / (2 * m.al); });
  const TOOLS = [["Хумс", 2.5], ["Зэс зоос", 3.5], ["Ган хадаас", 5.5]], SCR = ["зураасгүй", "бүдэг зураас", "тод зураас"];
  const scr = (tool, h) => (tool - h >= 0.45 ? 2 : tool - h >= 0.15 ? 1 : 0);
  const TESTS = { elec: "Цахилгаан дамжуулалт (4 утастай)", heat: "Дулаан дамжуулалт (Ингенхауз)", dens: "Нягт (Архимедийн арга)", hard: "Хатуулаг (зураасын сорил)", duct: "Сунах чанар (нугалах сорил)" };
  const ST = { elec: [-6.05, 0.5, 0.4], heat: [-2.35, 0.6, 0.2], dens: [0.9, 0.8, 0.2], hard: [3.6, 0.4, 0.4], duct: [6.2, 0.8, 0.4] };

  /* ---- 1 · 4 утастай эсэргүүцэл: утас, тосон ванн, гүйдлийн эх үүсвэр, вольтметр ---- */
  const EB = [-6.05, 0, 0.95];
  X.add(X.rbox(3.1, 0.1, 0.8, 0.03, "#b08055", { r: 0.7 }), EB[0], 0, EB[2]);
  const oilM = own(X, "#fde68a", { op: 0.3, e: "#f97316", ei: 0 }); X.add(X.box(2.75, 0.16, 0.26, oilM), EB[0], 0.1, EB[2]);
  const trough = X.box(2.8, 0.2, 0.3, X.glass()); trough.renderOrder = 2; X.add(trough, EB[0], 0.1, EB[2]); X.tag(trough, "Термостаттай тосон ванн — утасны температур T");
  const wireM = own(X, MT[1].c, { m: 0.9, r: 0.3 }), wire = X.cyl(0.018, 0.018, 2.6, wireM, { seg: 10 }); wire.rotation.z = Math.PI / 2; X.add(wire, EB[0] + 1.3, 0.22, EB[2]);
  X.tag(wire, "Сорилын утас: d = 0.50 мм (A = 0.196 мм²), 1 м — хуваарийн дагуу");
  [-1.36, 1.36].forEach((dx) => X.add(X.cyl(0.06, 0.06, 0.24, "#b45309", { m: 0.8, r: 0.3 }), EB[0] + dx, 0.1, EB[2]));
  const [rcv, rc] = canvas(1024, 96); rc.fillStyle = "#fef9c3"; rc.fillRect(0, 0, 1024, 96);
  for (let i = 0; i <= 100; i += 5) {
    const x = 32 + i * 9.6; rc.fillStyle = "#334155"; rc.fillRect(x - 1, 0, 2, i % 10 ? 26 : 44);
    if (i % 20 === 0) txt(rc, `${i / 100}`, x, 70, { f: F(30, 800), a: "center", c: "#334155" });
  }
  txt(rc, "м", 1010, 70, { f: F(28, 800), a: "right", c: "#334155" });
  const ruler = new T.Mesh(new T.PlaneGeometry(2.66, 0.25), new T.MeshBasicMaterial({ map: ctex(rcv), toneMapped: false })); ruler.rotation.x = -Math.PI / 2; X.add(ruler, EB[0], 0.106, EB[2] + 0.27);
  const clipA = X.add(X.box(0.07, 0.2, 0.12, "#1d4ed8", { r: 0.4 }), EB[0] - 1.2, 0.1, EB[2]), slider = X.add(X.box(0.08, 0.22, 0.14, "#1d4ed8", { r: 0.4 }), EB[0], 0.1, EB[2]);
  X.tag(slider, "Хүчдэлийн гулсах үзүүр — L зайг тохируулна"); X.tag(clipA, "Хүчдэлийн тогтмол үзүүр");
  const src = X.device({ w: 1.4, h: 0.9, d: 0.75, screen: { w: 1.2, h: 0.4, y: 0.62, px: 320 }, label: "гүйдлийн эх үүсвэр", knobs: [[-0.4, 0.2], [0.4, 0.2]] });
  X.add(src.g, EB[0] - 0.8, 0, EB[2] - 1.35); X.tag(src.g, "Тогтмол гүйдлийн эх үүсвэр: I = 1.000 А");
  const vm = X.device({ w: 1.4, h: 0.9, d: 0.75, screen: { w: 1.2, h: 0.4, y: 0.62, px: 320 }, label: "микровольтметр", knobs: [[-0.4, 0.2], [0.4, 0.2, "#dc2626"]] });
  X.add(vm.g, EB[0] + 0.85, 0, EB[2] - 1.35); X.tag(vm.g, "Нарийвчилсан вольтметр (0.01 мВ)");
  X.wire([EB[0] - 1.1, 0.2, EB[2] - 0.98], [EB[0] - 1.36, 0.34, EB[2]], "#dc2626", { sag: 0.3 }); X.wire([EB[0] - 0.5, 0.2, EB[2] - 0.98], [EB[0] + 1.36, 0.34, EB[2]], "#111827", { sag: 0.5 });
  X.wire([EB[0] + 0.6, 0.2, EB[2] - 0.98], [EB[0] - 1.2, 0.3, EB[2]], "#2563eb", { sag: 0.4 }); X.wire([EB[0] + 1.1, 0.2, EB[2] - 0.98], [EB[0] + 1.3, 0.3, EB[2] - 0.2], "#2563eb", { sag: 0.3 });
  /* ---- 2 · Ингенхаузын төхөөрөмж: халуун устай сав, 8 саваа, лааны тос ---- */
  const HX = -2.35, HZ = -1.0, RZ0 = -0.55, RL = 2.0, RY = 0.55, RX = (i) => HX - 1.05 + i * 0.3;
  X.tag(X.add(X.rbox(2.7, 1.1, 0.9, 0.06, "#cbd5e1", { m: 0.75, r: 0.3 }), HX, 0, HZ), "Ингенхаузын сав: 95 °C-ийн ус, 8 металл саваа (d = 5 мм, 20 см) лааны тосоор бүрсэн");
  const rodG = new T.CylinderGeometry(1, 1, 1, 12); rodG.rotateX(Math.PI / 2); rodG.translate(0, 0, 0.5);
  const rods = imesh(X, rodG, own(X, "#ffffff", { m: 0.85, r: 0.3 }), 8, null, "#999999"), wax = imesh(X, rodG, own(X, "#efe0a0", { r: 0.85 }), 8, null, "#efe0a0");
  MT.forEach((m, i) => { rods.setColorAt(i, X.col(m.c)); put(rods, i, RX(i), RY, RZ0, 0.028, 0.028, RL);
    const t = X.text(m.s, { w: 0.22, size: 52, color: "#0f172a", bg: "#f8fafc" }); t.rotation.x = -Math.PI / 2; X.add(t, RX(i), 0.02, RZ0 + RL + 0.2); }); U(rods);
  X.tag(rods, "Металл саваа: хайлсан лааны тосны урт x ∝ √κ (тогтвортой горимд)"); X.tag(wax, "Лааны тос (55 °C-т хайлна)");
  const [hcv, hc2] = canvas(512, 400); hc2.fillStyle = "#f1f5f9"; hc2.fillRect(0, 0, 512, 400);
  for (let cm = 0; cm <= 20; cm++) {
    const y = 8 + cm * 19; hc2.fillStyle = cm % 5 ? "#cbd5e1" : "#64748b"; hc2.fillRect(0, y - (cm % 5 ? 1 : 2), 512, cm % 5 ? 2 : 4);
    if (cm % 5 === 0) txt(hc2, `${cm} см`, 506, y + 13, { f: F(18, 800), a: "right", c: "#475569" });
  }
  const hrul = new T.Mesh(new T.PlaneGeometry(2.7, 2.1), new T.MeshBasicMaterial({ map: ctex(hcv), toneMapped: false })); hrul.rotation.x = -Math.PI / 2; X.add(hrul, HX + 0.05, 0.012, RZ0 + 1.0);
  const thM = own(X, "#dc2626", { e: "#7f1d1d", ei: 0.4 }), thC = X.cyl(0.025, 0.025, 1, thM, { seg: 8 }); X.add(thC, HX + 1.05, 1.1, HZ);
  const thG = X.cyl(0.045, 0.045, 0.75, X.glass(), { seg: 10 }); thG.renderOrder = 2; X.add(thG, HX + 1.05, 1.08, HZ); X.tag(thG, "Усны термометр");
  const steam = fx(X, low ? 20 : 40, { add: false, op: 0.3, seed: 11 });
  /* ---- 3 · нягт: жин ба хэмжээст цилиндр ---- */
  const DX = 0.6, DZ = 0.55;
  const bal = new T.Group(); X.add(bal, DX, 0, DZ); bal.add(X.rbox(1.5, 0.32, 1.4, 0.08, "#eef2f7", { r: 0.5 }));
  const pan = X.cyl(0.5, 0.5, 0.04, "#d7dce3", { m: 0.85, r: 0.22, seg: 36 }); pan.position.y = 0.34; bal.add(pan);
  const bscr = X.screen(1.1, 0.24, { px: 360 }); bscr.mesh.position.set(0, 0.17, 0.715); bal.add(bscr.mesh); X.tag(bal, "Электрон жин (0.01 г)");
  const gcyl = X.vessel("cyl", { r: 0.24, h: 2.3, color: "#bfdbfe", op: 0.45, level: 0.5, marks: 100, every: 10, markLabels: (i) => i }); X.add(gcyl.g, DX + 1.35, 0, DZ - 0.35);
  X.tag(gcyl.g, "Хэмжээст цилиндр 100 мл (0.1 мл-ийн хуваарь), анхны ус 50.0 мл");
  const pcM = own(X, MT[1].c, { m: 0.85, r: 0.3 }), piece = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 20), pcM); X.g.add(piece); X.tag(piece, "Металл дээж (цилиндр)");
  const PREST = [DX - 0.55, 0, DZ + 0.95];
  /* ---- 4 · хатуулаг: хавтан, 3 жишиг багаж ---- */
  const KX = 3.6, KZ = 0.65; X.add(X.box(1.4, 0.12, 1.05, "#64748b", { r: 0.6 }), KX, 0, KZ);
  const plM = own(X, MT[1].c, { m: 0.85, r: 0.3 }), plate = X.add(X.box(1.1, 0.05, 0.8, plM), KX, 0.12, KZ); X.tag(plate, "Сорилын хавтан (өнгөлсөн)");
  const mkM = TOOLS.map(() => own(X, "#1f2937", { op: 0 })), marks = TOOLS.map((_, j) => { const b = X.box(1, 0.006, 0.016, mkM[j]); X.add(b, KX - 0.38, 0.172, KZ - 0.25 + j * 0.25); b.scale.x = 0.001; return b; });
  TOOLS.forEach(([n], j) => { const t = X.text(n, { w: 0.5, size: 44, color: "#0f172a", bg: "#f8fafc" }); t.rotation.x = -Math.PI / 2; X.add(t, KX + 0.92, 0.01, KZ - 0.25 + j * 0.25); });
  const tool = new T.Group(); X.g.add(tool); const tParts = [
    (() => { const g = new T.Group(); const f = X.rbox(0.12, 0.08, 0.2, 0.03, "#f2b8a0", { r: 0.7 }); f.position.y = 0.02; g.add(f); return g; })(),
    (() => { const g = new T.Group(); const cn = X.cyl(0.13, 0.13, 0.025, "#b87333", { m: 0.85, r: 0.3 }); cn.rotation.x = Math.PI / 2; cn.position.y = 0.13; g.add(cn); return g; })(),
    (() => { const g = new T.Group(); g.add(X.cyl(0.018, 0.018, 0.55, "#9ca3af", { m: 0.9, r: 0.25 })); const hd = X.cyl(0.05, 0.05, 0.02, "#9ca3af", { m: 0.9 }); hd.position.y = 0.55; g.add(hd); return g; })() ];
  tParts.forEach((g) => { g.visible = false; tool.add(g); }); tool.position.set(KX + 0.4, 0.2, KZ + 0.7); X.tag(tool, "Хатуулгийн жишиг багаж");
  /* ---- 5 · нугалах сорил: эргүүлэг ба тууз ---- */
  const VX = 6.2, VZ = 0.6; X.add(X.box(0.95, 0.12, 0.75, "#374151", { m: 0.5 }), VX, 0, VZ);
  [-0.13, 0.13].forEach((dz) => X.add(X.box(0.4, 0.45, 0.16, "#475569", { m: 0.6, r: 0.4 }), VX, 0.12, VZ + dz));
  const vh = X.add(X.cyl(0.03, 0.03, 0.7, "#9ca3af", { m: 0.8 }), VX + 0.35, 0.36, VZ); vh.rotation.z = Math.PI / 2; X.tag(vh, "Эргүүлгийн бариул");
  const stM = own(X, MT[1].c, { m: 0.85, r: 0.3 }), piv = new T.Group(); piv.position.set(VX, 0.57, VZ); X.g.add(piv);
  const strip = X.box(0.14, 0.7, 0.025, stM); piv.add(strip); X.tag(strip, "Металл тууз 1 мм — ±90° нугална"); X.add(X.box(0.14, 0.3, 0.025, stM), VX, 0.3, VZ);
  const bend = X.screen(0.9, 0.32, { px: 320 }); X.add(X.box(0.06, 1.1, 0.06, "#475569"), VX - 0.6, 0, VZ - 0.45); bend.mesh.position.set(VX - 0.6, 1.25, VZ - 0.42); X.g.add(bend.mesh);
  /* ---- «электрон хий»-ний загвар (Друде) ---- */
  const MC = [1.3, 2.05, -2.7], BS = [3.0, 1.1, 0.8], NX = low ? 4 : 6, NY = low ? 2 : 3, NZ = 2, NI = NX * NY * NZ, NEm = NI * 4;
  const frame = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(BS[0], BS[1], BS[2])), new T.LineBasicMaterial({ color: X.col("#64748b") })); frame.position.set(...MC); X.g.add(frame);
  const ionM = own(X, MT[1].c, { m: 0.6, r: 0.35 }), ions = imesh(X, new T.SphereGeometry(1, 16, 12), ionM, NI), eIM = imesh(X, new T.SphereGeometry(1, 8, 6), own(X, "#93c5fd", { e: "#2563eb", ei: 0.9 }), NEm);
  X.tag(ions, "Металлын эерэг ион (торны зангилаа)"); X.tag(eIM, "Чөлөөт электрон — «электрон хий»");
  X.label("«Электрон хий» — Друдегийн загвар", [MC[0], MC[1] + 0.85, MC[2]]);
  const arrowG = new T.Group(); arrowG.position.set(MC[0] - 1.2, MC[1] + 0.7, MC[2]); X.g.add(arrowG); const eaM = own(X, "#f59e0b", { e: "#b45309", ei: 0.5 });
  const ash = X.cyl(0.025, 0.025, 2.2, eaM); ash.rotation.z = -Math.PI / 2; arrowG.add(ash);
  const ahd = new T.Mesh(new T.ConeGeometry(0.07, 0.2, 12), eaM); ahd.rotation.z = -Math.PI / 2; ahd.position.x = 2.3; arrowG.add(ahd);
  X.tag(ash, "Цахилгаан орон E → электрон эсрэг чиглэлд шилжинэ (дрейф)");
  const er = rng(77), EP = Array.from({ length: NEm }, () => ({ x: (er() - 0.5) * BS[0], y: (er() - 0.5) * BS[1], z: (er() - 0.5) * BS[2], vx: 0, vy: 0, vz: 0, f: 0 }));
  [["1 · Цахилгаан", [EB[0], 1.45, EB[2] - 1.2]], ["2 · Дулаан", [HX + 0.3, 1.95, HZ]], ["3 · Нягт", [DX, 1.25, DZ]], ["4 · Хатуулаг", [KX, 0.95, KZ]], ["5 · Нугалах", [VX, 1.75, VZ]]]
    .forEach(([s, p]) => X.label(s, p));

  /* ---- төлөв ---- */
  const Q = queue(), gS = gate(8);
  let seed = 1, D = {}, heat = { on: 0, t: 0, hx: null, ht: 0 }, Vs = [], Nb = [], scrTxt = {}, scrLast = {}, nMeas = 0, drift = 0, quiet = false;
  const note = (msg, bad) => { if (!quiet) X.note(msg, bad); };
  const cm = () => MT[Math.max(0, MK.indexOf(P.met))], ci = () => Math.max(0, MK.indexOf(P.met));
  const blank = () => ({ e: [], d: null, hd: null, b: null });
  const Tw = (t) => 22 + 73 * (1 - Math.exp(-t / 25)), xAt = (m, t) => m.xss * Math.sqrt(1 - Math.exp(-Math.max(0, t - 40) / m.th));
  function deal() {
    const r = rng(seed); Vs = MT.map(() => +(4 + 5 * r()).toFixed(2));
    Nb = MT.map((m, i) => Math.max(1, Math.round(m.nb * (1 + 0.08 * subR(seed, 40 + i).g())))); D = {}; MK.forEach((k) => (D[k] = blank()));
  }
  function rho20(k) { // хэмжсэн ρₑ(20 °C), α: 2+ температурт хэмжсэн бол шугаман налалтаар, эс бөгөөс лавлах α-аар залруулна
    const m = MT[MK.indexOf(k)], e = D[k].e; if (!e.length) return null;
    const pts = e.map(([T, Lm, Umv]) => [T, Umv / 1000 * AW / (IC * Lm) * 1e9]), Ts = new Set(e.map((q) => q[0]));
    if (Ts.size >= 2) { const f = X.linfit(pts); if (f) { const r20 = f.a * 20 + f.b; return { r20, al: f.a / r20, pts }; } }
    const [T, r] = pts[pts.length - 1]; return { r20: r / (1 + m.a * (T - 20)), al: null, pts };
  }
  const kapE = (k) => { const i = MK.indexOf(k); if (!heat.hx || !(heat.hx[CUi] > 0)) return null; return 401 * (heat.hx[i] / heat.hx[CUi]) ** 2; };
  const dens = (k) => { const d = D[k].d; return d && d[1] - 50 > 0.05 ? d[0] / (d[1] - 50) : null; };
  const mohsE = (k) => { const h = D[k].hd; return h ? (h[0] + h[1]) / 2 : null; };
  const has = (k) => { const q = D[k]; return q.e.length || q.d || q.hd || q.b != null || (heat.hx && kapE(k) != null); };
  function rebuild() {
    X.clearRows();
    MT.forEach((m) => { const k = m.s; if (!has(k)) return; const r = rho20(k), kp = kapE(k), d = dens(k), h = D[k].hd;
      X.row([`${k} — ${m.n}`, d != null ? +d.toFixed(2) : "—", r ? +r.r20.toFixed(1) : "—", r ? +(1000 / r.r20).toFixed(1) : "—", r && r.al != null ? +(r.al * 1000).toFixed(2) : "—",
        kp != null ? Math.round(kp) : "—", h ? `${h[0]}–${h[1]}` : "—", D[k].b != null ? D[k].b : "—"]); });
  }
  function setChart() {
    const cv = P.cv, lst = (f, c) => MT.map((m) => [m.s, f(m.s), c || m.c]).filter((q) => q[1] != null && Number.isFinite(q[1])).map((q) => [q[0], +q[1].toFixed(2), q[2]]);
    const BARS = { re: ["ρₑ(20 °C), нОм·м", (k) => rho20(k)?.r20], kap: ["κ, Вт/(м·К)", kapE], d: ["ρ, г/см³", dens], hard: ["Моосын үнэлгээ", mohsE], duct: ["Нугалалт, удаа", (k) => D[k].b] };
    if (BARS[cv]) { X.chartCfg({ x: "Металл", y: BARS[cv][0], type: "line", series: [{ n: "" }], lines: [], xr: null, yr: null, logy: false }); X.bars(lst(BARS[cv][1])); return; }
    X.bars(null);
    if (cv === "wf") {
      X.chartCfg({ x: "σ, МСм/м", y: "κ, Вт/(м·К)", type: "scatter", logy: false, xr: [0, 70], yr: [0, 520], lines: [], series: [{ n: "хэмжсэн", c: "#2563eb" }, { n: "L₀Tσ (Видеман–Франц)", c: "#94a3b8" }] });
      const pts = MT.map((m) => { const r = rho20(m.s), kp = kapE(m.s); return r && kp != null ? [+(1000 / r.r20).toFixed(2), +kp.toFixed(1)] : null; }).filter(Boolean);
      X.plotSet(0, pts); X.plotSet(1, Array.from({ length: 15 }, (_, j) => [j * 5, +(L0 * 293.15 * j * 5e6).toFixed(1)])); return;
    }
    const m = cm(), r = rho20(m.s);
    X.chartCfg({ x: "T, °C", y: "ρₑ, нОм·м", type: "both", logy: false, xr: [0, 210], yr: null, lines: [], series: [{ n: `${m.s} хэмжсэн`, c: "#dc2626" }, { n: "лавлах ρ₂₀(1 + αΔT)", c: "#94a3b8" }] });
    X.plotSet(0, r ? r.pts.map(([T, x]) => [T, +x.toFixed(2)]) : []); X.plotSet(1, [[0, +(m.re * (1 - 20 * m.a)).toFixed(2)], [200, +(m.re * (1 + 180 * m.a)).toFixed(2)]]);
  }
  function show() { // сонгосон металлын өнгө, утас, дээж, хавтан, тууз, электрон хийн загвар
    const m = cm(); [wireM, pcM, plM, stM, ionM].forEach((mt) => paint(X, mt, m.c));
    const i = ci(), V = Vs[i] || 6, h = 0.08 + V * 0.03; piece.scale.set(0.1, h, 0.1); piece.position.set(PREST[0], h / 2, PREST[2]);
    piv.position.set(VX, 0.57, VZ); piv.rotation.set(0, 0, 0); strip.visible = true;
    tool.position.set(KX + 0.4, 0.2, KZ + 0.7); tParts.forEach((g) => (g.visible = false)); const hd = D[m.s].hd;
    mkM.forEach((mt, j) => { mt.opacity = hd ? [0, 0.35, 0.9][hd[2 + j]] : 0; marks[j].scale.x = hd && hd[2 + j] ? 0.76 : 0.001; });
    slider.position.x = EB[0] - 1.2 + (+P.L) * 2.4; oilM.emissiveIntensity = clamp((+P.T - 20) / 180, 0, 1) * 0.8;
    const nE = NI * m.v; for (let j = nE; j < NEm; j++) hide(eIM, j); U(eIM); gcyl.setLevel(0.5);
    scrTxt.src = ["I = 1.000 А", `T = ${+P.T} °C`]; const e = D[m.s].e, last = e[e.length - 1];
    scrTxt.vm = last && last[0] === +P.T && Math.abs(last[1] - +P.L) < 1e-6 ? [`U = ${nf(last[2], 2)} мВ`, `L = ${nf(+P.L, 2)} м`] : ["U = —", `L = ${nf(+P.L, 2)} м`];
    scrTxt.bal = D[m.s].d ? `${nf(D[m.s].d[0], 2)} г` : "0.00 г"; scrTxt.bend = D[m.s].b != null ? [`${m.s}: N = ${D[m.s].b}`, "хугарав"] : [`${m.s}: N = 0`, "нугалалт"];
  }
  function doElec() {
    const m = cm(), i = ci(), Lm = +P.L, Tc = +P.T, rT = m.re * 1e-9 * (1 + m.a * (Tc - 20));
    const U0 = IC * rT * Lm / AW * 1000, U1 = +(U0 * (1 + 0.003 * subR(seed, 100 + i * 37 + Tc * 3 + Math.round(Lm * 100)).g())).toFixed(2);
    Q.seq(0.5, (k) => { scrTxt.vm = [`U = ${nf(U1 * k, 2)} мВ`, `L = ${nf(Lm, 2)} м`]; }, () => {
      const e = D[m.s].e.filter((q) => !(q[0] === Tc && Math.abs(q[1] - Lm) < 1e-6)); e.push([Tc, Lm, U1]); D[m.s].e = e.slice(-6); nMeas++;
      const rr2 = U1 / 1000 * AW / (IC * Lm) * 1e9; note(`${m.s}: U = ${nf(U1, 2)} мВ (L = ${nf(Lm, 2)} м, T = ${Tc} °C) → ρₑ = U·A/(I·L) = ${nf(rr2, 1)} нОм·м`);
      rebuild(); setChart(); X.step(0); });
  }
  function doHeat() {
    if (!heat.on) { heat.on = 1; note("Ингенхаузын сав халж эхэллээ (хугацааг ×20 хурдасгасан) — тогтвортой горимд (≈ 10 мин) хүрсний дараа хэмж"); return; }
    heat.hx = MT.map((m, i) => +clamp(100 * xAt(m, heat.t) + 0.12 * subR(seed, 300 + i + Math.round(heat.t)).g(), 0, 20).toFixed(1)); heat.ht = heat.t; nMeas++;
    note(`t = ${nf(heat.t / 60, 1)} мин: хайлсан урт ${MT.map((m, i) => `${m.s} ${nf(heat.hx[i], 1)}`).join(", ")} см${heat.t < 600 ? " — тогтвортой горимд хүрээгүй байж магадгүй" : ""}`, heat.t < 600);
    rebuild(); setChart(); X.step(1);
  }
  function doDens() {
    const m = cm(), i = ci(), V = Vs[i], rr2 = subR(seed, 200 + i), mR = +(m.d * V + 0.004 * rr2.g()).toFixed(2), V2 = Math.round((50 + V + 0.04 * rr2.g()) * 10) / 10, h = piece.scale.y;
    show(); Q.hop(piece, [DX, 0.36 + h / 2, DZ], 0.9, 0.6).seq(0.5, (k) => { scrTxt.bal = `${nf(mR * k, 2)} г`; })
      .hop(piece, [DX + 1.35, 2.5, DZ - 0.35], 2.6, 0.6).seq(0.5, (k) => { piece.position.y = lerp(2.5, 0.08 + h / 2, k); gcyl.setLevel(lerp(0.5, V2 / 100, k)); }, () => {
        D[m.s].d = [mR, V2]; nMeas++; const d = mR / (V2 - 50);
        note(`${m.s}: m = ${nf(mR, 2)} г, V = ${nf(V2, 1)} − 50.0 = ${nf(V2 - 50, 1)} мл → ρ = ${nf(d, 2)} г/см³`); rebuild(); setChart(); X.step(2); });
  }
  function doHard() {
    const m = cm(), codes = TOOLS.map(([, h]) => scr(h, m.mohs)); show(); mkM.forEach((mt) => (mt.opacity = 0)); marks.forEach((b) => (b.scale.x = 0.001));
    TOOLS.forEach((_, j) => {
      Q.seq(0.01, () => { tParts.forEach((g, q) => (g.visible = q === j)); tool.position.set(KX - 0.4, 0.17, KZ - 0.25 + j * 0.25); tool.rotation.z = -0.4; })
        .seq(0.6, (k) => { tool.position.x = KX - 0.4 + 0.78 * k; marks[j].scale.x = Math.max(0.001, 0.76 * k); mkM[j].opacity = [0, 0.35, 0.9][codes[j]]; });
    });
    Q.seq(0.3, null, () => {
      tParts.forEach((g) => (g.visible = false)); tool.rotation.z = 0; tool.position.set(KX + 0.4, 0.2, KZ + 0.7);
      let lo = 1, hi = 10; TOOLS.forEach(([, h], j) => { if (codes[j] === 0) lo = Math.max(lo, h); else hi = Math.min(hi, h); });
      D[m.s].hd = [lo, hi, ...codes]; nMeas++;
      const by = MT.filter((o) => o !== m && scr(o.mohs, m.mohs) > 0).map((o) => o.s), it = MT.filter((o) => o !== m && scr(m.mohs, o.mohs) > 0).map((o) => o.s);
      note(`${m.s}: ${TOOLS.map(([n], j) => `${n} — ${SCR[codes[j]]}`).join("; ")} → Моос ${lo}–${hi}. Зурдаг: ${it.join(", ") || "—"}; зураагддаг: ${by.join(", ") || "—"}`);
      rebuild(); setChart(); X.step(3);
    });
  }
  function doDuct() {
    const m = cm(), i = ci(), N = Nb[i], dt1 = Math.min(0.3, 3.5 / N); show();
    for (let n = 0; n < N; n++) { const s = n % 2 ? -1 : 1;
      Q.seq(dt1, (k, kl) => { piv.rotation.x = s * Math.sin(Math.PI * kl) * (Math.PI / 2); scrTxt.bend = [`${m.s}: N = ${n + (kl >= 0.5 ? 1 : 0)}`, "нугалалт"]; }); }
    Q.seq(0.6, (k) => { strip.visible = true; piv.position.set(VX + 0.2 * k, 0.57 - 0.5 * k, VZ + 0.4 * k); piv.rotation.set(Math.PI / 2 * k, 0, 0.6 * k); }, () => {
      D[m.s].b = N; nMeas++; scrTxt.bend = [`${m.s}: N = ${N}`, "хугарав"]; note(`${m.s} (${m.cr}): ${N} удаа нугалахад хугарав`); rebuild(); setChart(); X.step(4); });
  }
  function summary() {
    Q.flush();
    const cnt = (f) => MT.filter((m) => f(m.s) != null).length, nE = cnt((k) => rho20(k)), nK = cnt(kapE), nD = cnt(dens), nH = cnt(mohsE), nB = cnt((k) => D[k].b);
    const cov = [nE, nK, nD, nH, nB].reduce((s, n) => s + 12 * Math.min(1, n / 6), 0);
    const errs = (f, ref) => MT.map((m) => { const v = f(m.s); return v == null ? null : Math.abs(v / ref(m) - 1); }).filter((x) => x != null);
    const mean = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : NaN);
    const eD = mean(errs(dens, (m) => m.d)), eR = mean(errs((k) => rho20(k)?.r20, (m) => m.re)), eK = mean(errs(kapE, (m) => m.kap));
    const wfs = MT.map((m) => { const r = rho20(m.s), kp = kapE(m.s); return r && kp != null ? [m.s, kp * r.r20 * 1e-9 / 293.15] : null; }).filter(Boolean), wfm = mean(wfs.map((q) => q[1]));
    const steady = heat.hx && heat.ht >= 600, c1 = eD < 0.03, c2 = eR < 0.03, c3 = wfs.length >= 4 && Math.abs(wfm / L0 - 1) < 0.15;
    const sc = Math.round(cov + (steady ? 10 : heat.hx ? 4 : 0) + (c1 ? 10 : eD < 0.06 ? 5 : 0) + (c2 ? 10 : eR < 0.06 ? 5 : 0) + (c3 ? 10 : wfs.length >= 2 ? 4 : 0)), ck = (b) => (b ? "✓" : "✗");
    const rank = (f) => MT.map((m) => [m.s, f(m.s)]).filter((q) => q[1] != null).sort((a, b) => b[1] - a[1]).map((q) => q[0]).join(" > ") || "—";
    X.result(`<b>Металлын физик шинж — ${sc}/100</b><br>Хамрасан металл: ρₑ ${nE}/8 · κ ${nK}/8 · нягт ${nD}/8 · хатуулаг ${nH}/8 · нугалалт ${nB}/8 (тус бүр ≥ 6 → бүрэн оноо)<br>` +
      `${ck(c2)} ρₑ-ийн дундаж хазайлт ${Number.isFinite(eR) ? nf(eR * 100, 1) + "%" : "—"} · ${ck(c1)} нягтынх ${Number.isFinite(eD) ? nf(eD * 100, 1) + "%" : "—"} · ` +
      `${ck(steady)} Ингенхауз тогтвортой горимд (t ${heat.hx ? "= " + nf(heat.ht / 60, 1) + " мин" : "— хэмжээгүй"}), κ-ийн хазайлт ${Number.isFinite(eK) ? nf(eK * 100, 0) + "%" : "—"}<br>` +
      `${ck(c3)} Видеман–Франц: L = κ/(σT) = ${Number.isFinite(wfm) ? sci(wfm, 2) : "—"} Вт·Ом/К² (онол L₀ = 2.44·10⁻⁸; ${wfs.length} металл)<br>` +
      `<b>Эрэмбэ:</b> σ: ${rank((k) => { const r = rho20(k); return r ? 1 / r.r20 : null; })}; κ: ${rank(kapE)}; ρ: ${rank(dens)}; нугалалт: ${rank((k) => D[k].b)}.<br>` +
      `Цахилгаан ба дулааныг хоёуланг нь <b>чөлөөт электрон</b> зөөдөг тул σ ба κ-ийн эрэмбэ давхцаж, κ/σ ≈ L₀T. ГТК (fcc) тортой Ag, Cu, Al, Pb олон гулсалтын хавтгайтай тул уян; ` +
      `НГ (hcp) тортой Mg, Zn өрөөний температурт цөөн нугалалтаар хугарна. Нягт нь атомын масс ба торны савлалтаар (Mg 1.74 ↔ Pb 11.34 г/см³) тодорхойлогдоно.`);
    X.step(5); return sc;
  }

  const I = {
    title: "Металлын физик шинж: цахилгаан ба дулаан дамжуулалт, нягт, хатуулаг, сунах чанар — цогц харьцуулалт",
    goal: "Ag, Cu, Al, Mg, Zn, Fe, Sn, Pb металлын <b>цахилгаан</b> (4 утастай арга) ба <b>дулаан дамжуулалт</b> (Ингенхаузын лааны тосон сорил), <b>нягт</b> (Архимед), " +
      "<b>хатуулаг</b> (зураасын жишиг багаж), <b>сунах чанар</b> (нугалах сорил)-ыг хэмжиж нэг хүснэгтэд харьцуулах; металлын холбоо ба «электрон хий»-ний загвараар тайлбарлах.",
    kit: ["8 металлын утас (d = 0.50 мм, 1 м), саваа (d = 5 мм, 20 см), цилиндр дээж, хавтан, 1 мм тууз", "Тогтмол гүйдлийн эх үүсвэр 1.000 А, микровольтметр, термостаттай тосон ванн",
      "Ингенхаузын сав (95 °C ус), лааны тос (55 °C)", "Электрон жин 0.01 г, хэмжээст цилиндр 100 мл", "Хатуулгийн жишиг: хумс (2.5), зэс зоос (3.5), ган хадаас (5.5)", "Эргүүлэг (нугалах сорил)"],
    theory: "<p><b>Цахилгаан:</b> 4 утастай аргаар гүйдлийн ба хүчдэлийн утсыг салгаж холбоосын эсэргүүцлийг үл тооно: ρₑ = U·A/(I·L), σ = 1/ρₑ; ρₑ(T) = ρ₂₀(1 + αΔT). " +
      "<b>Друде:</b> σ = n e² τ / m, n = (валент e)·ρN<sub>A</sub>/M — Cu: n = 8.5·10²⁸ м⁻³, τ ≈ 2.5·10⁻¹⁴ с, чөлөөт зам ℓ = v<sub>F</sub>τ ≈ 39 нм.</p>" +
      "<p><b>Дулаан (Ингенхауз):</b> хажуугаараа дулаан алдах саваанд T − T<sub>0</sub> ∝ e<sup>−x/λ</sup>, λ = √(κr/2h); лаа хайлах урт x ∝ √κ тул " +
      "<b>κ₁/κ₂ = (x₁/x₂)²</b> (зөвхөн тогтвортой горимд). Зэсийг жишиг (401 Вт/(м·К)) болгож κ-г тооцно. <b>Видеман–Францын хууль:</b> κ/(σT) = L₀ = π²k²/(3e²) = 2.44·10⁻⁸ Вт·Ом/К².</p>" +
      "<p><b>Нягт:</b> ρ = m/ΔV (шингэн шахах арга). <b>Хатуулаг:</b> илүү хатуу бодис зөөлнийг зурна (Моос). <b>Сунах чанар:</b> гулсалтын хавтгайн тоо — ГТК &gt; ЭТК &gt; НГ. " +
      "Лавлах утга: ρ, ρₑ, α, κ, c<sub>p</sub>, Моос, хайлах цэг (стандарт хүснэгт); нугалалтын тоо, суналт, h = 12 Вт/(м²·К), дээжийн хэмжээ — <b>сургалтын утга</b>.</p>",
    safety: "Тосон ванн ба Ингенхаузын сав 95–200 °C — дулаан тусгаарлах бээлий, хямсаа хэрэглэ; тосыг задгай галд бүү халаа. Хар тугалга хортой — бээлийтэй ажиллаж, гараа угаа, " +
      "хоол хүнстэй хамт бүү хадгал. Магнийн үртэс шатамхай — нугалах, зураах үед гарсан үртсийг тусгай саванд цуглуул. Гүйдлийн эх үүсвэрийг утас холбосны дараа асаа; " +
      "нугалахад хугарсан ирмэг хурц — хамгаалах шил зүү.",
    steps: ["Утасны эсэргүүцлийг 4 утастай аргаар хэмж (L, T-г өөрчилж давт)", "Ингенхаузын савыг асааж тогтвортой горимд лааны тос хайлсан уртыг хэмж", "Дээжийг жинлэж, цилиндрт шингэн шахуулж нягтыг ол",
      "Жишиг багажаар зурж Моосын хатуулгийн завсрыг тогтоо", "Туузыг хугартал нугалж тоол", "Хүснэгт, Видеман–Францын графикаар дүгнэ"],
    params: [
      { k: "test", n: "Сорил", opts: Object.entries(TESTS), v: "elec" },
      { k: "met", n: "Металл", opts: MT.map((m) => [m.s, `${m.s} — ${m.n}`]), v: "Cu" },
      { k: "L", n: "Хүчдэлийн үзүүрийн зай L", u: "м", min: 0.2, max: 1.0, step: 0.05, v: 1.0 },
      { k: "T", n: "Утасны температур T", u: "°C", min: 20, max: 200, step: 10, v: 20 },
      { k: "E", n: "Загварт цахилгаан орон E өгөх", bool: true, v: false },
      { k: "cv", n: "График", opts: [["re", "ρₑ (20 °C)"], ["kap", "Дулаан дамжуулалт κ"], ["d", "Нягт ρ"], ["hard", "Хатуулаг (Моос)"], ["duct", "Нугалалтын тоо"],
        ["wf", "Видеман–Франц: κ ↔ σ"], ["rt", "ρₑ ↔ T (сонгосон металл)"]], v: "re" },
    ],
    actions: [{ k: "meas", n: "Хэмжих", icon: "play", pri: true }, { k: "all", n: "Бүх металлаар давтах", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Металл", y: "ρₑ(20 °C), нОм·м", type: "line", series: [{ n: "" }] },
    cols: ["Металл", "ρ, г/см³", "ρₑ(20 °C), нОм·м", "σ, МСм/м", "α, 10⁻³/К", "κ, Вт/(м·К)", "Моос", "Нугалалт"],
    view: { pos: [0, 9.8, 16.2], target: [0, 1.0, -0.6] },
    reset() { seed = newSeed(); deal(); heat = { on: 0, t: 0, hx: null, ht: 0 }; nMeas = 0; Q.clear(); show(); X.clearRows(); X.result(null); setChart(); },
    onParam(k) {
      if (k === "test") { Q.flush(); show(); const s = ST[P.test]; if (s) X.look(s, 8.5); }
      else if (k === "met") { Q.flush(); show(); setChart(); }
      else if (k === "L" || k === "T") show();
      else if (k === "cv") setChart();
    },
    onAction(k) {
      const run = (t) => (t === "elec" ? doElec() : t === "heat" ? doHeat() : t === "dens" ? doDens() : t === "hard" ? doHard() : doDuct());
      if (k === "meas") { Q.flush(); X.look(ST[P.test] || ST.elec, 8.5); run(P.test); }
      else if (k === "all") {
        Q.flush(); if (P.test === "heat") { if (!heat.on) doHeat(); heat.t = Math.max(heat.t, 720); doHeat(); return; }
        const keep = P.met; quiet = true; MK.forEach((s) => { X.setParam("met", s); show(); run(P.test); Q.flush(); }); quiet = false; X.setParam("met", keep); show(); setChart();
        note(`${TESTS[P.test]}: 8 металлыг цувруулан хэмжлээ`);
      }
      else if (k === "chk") { X.look([0, 1.0, -0.6], 18.9); summary(); }
    },
    tick(dt, t) {
      dt = clamp(fin(dt), 0, 0.05); Q.run(dt); steam.tick(dt);
      if (heat.on && heat.t < TMAX) heat.t = Math.min(TMAX, heat.t + dt * SPD);
      const tw = heat.on ? Tw(heat.t) : 22; thC.scale.y = 0.15 + 0.55 * (tw - 20) / 80;
      MT.forEach((m, i) => { const x = heat.on ? 10 * xAt(m, heat.t) : 0; put(wax, i, RX(i), RY, RZ0 + x, 0.042, 0.042, Math.max(0.001, RL - x)); }); U(wax);
      if (tw > 85 && !low) steam.emit(1, [HX + (fin(t) * 7 % 1 - 0.5) * 2, 1.12, HZ], { c: "#e2e8f0", s: 0.06, life: 1.4, up: 0.35, v: 0.12, sp: 0.4, grow: 2 });
      // электрон хий: торны ионы чичиргээ (∝ √T), электроны санамсаргүй сарних хөдөлгөөн + орны дрейф
      const m = cm(), Tk = +P.T + 273.15, tauV = 0.35 * (m.tau / MT[CUi].tau) / (1 + m.a * (+P.T - 20)), A = 0.012 * Math.sqrt(Tk / 293) * (1 + 400 / (m.tm + 273));
      const sx = BS[0] / NX, sy = BS[1] / NY, sz = BS[2] / NZ, tt = fin(t), ir = 0.085;
      for (let a = 0, q = 0; a < NX; a++) for (let b = 0; b < NY; b++) for (let c = 0; c < NZ; c++, q++) {
        const ix = MC[0] - BS[0] / 2 + sx * (a + 0.5) + A * Math.sin(tt * 23 + q), iy = MC[1] - BS[1] / 2 + sy * (b + 0.5) + A * Math.sin(tt * 19 + q * 1.7) - ir;
        put(ions, q, ix, iy, MC[2] - BS[2] / 2 + sz * (c + 0.5) + A * Math.cos(tt * 17 + q), ir, ir, ir);
      }
      U(ions);
      drift = lerp(drift, P.E ? 0.9 * Math.min(2.5, tauV / 0.35) : 0, Math.min(1, dt * 3)); arrowG.visible = !!P.E;
      const nE = NI * m.v, vth = 0.6, hx = BS[0] / 2, hy = BS[1] / 2, hz = BS[2] / 2;
      for (let j = 0; j < nE; j++) { const p = EP[j]; p.f -= dt;
        if (p.f <= 0) {
          const dx = er() - 0.5, dy = er() - 0.5, dz = er() - 0.5, l = Math.hypot(dx, dy, dz) || 1;
          p.vx = dx / l * vth; p.vy = dy / l * vth; p.vz = dz / l * vth; p.f = -tauV * Math.log(1 - er() * 0.999);
        }
        p.x += (p.vx - drift) * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        if (p.x < -hx) p.x += 2 * hx; else if (p.x > hx) p.x -= 2 * hx; if (p.y < -hy) p.y += 2 * hy; else if (p.y > hy) p.y -= 2 * hy; if (p.z < -hz) p.z += 2 * hz; else if (p.z > hz) p.z -= 2 * hz;
        put(eIM, j, MC[0] + p.x, MC[1] + p.y, MC[2] + p.z, 0.028, 0.028, 0.028); }
      U(eIM);
      if (gS(dt)) {
        for (const [kk, s] of [["src", src.scr], ["vm", vm.scr], ["bal", bscr], ["bend", bend]]) { const v = scrTxt[kk], j = JSON.stringify(v ?? ""); if (v != null && j !== scrLast[kk]) { scrLast[kk] = j; s.set(v); } }
      }
    },
    read() {
      const m = cm(), r = rho20(m.s), out = [["Металл", `${m.s} — ${m.n}`], ["Талст тор", m.cr]];
      if (P.test === "elec") {
        const e = D[m.s].e, last = e[e.length - 1];
        out.push(["U (сүүлийн)", last ? nf(last[2], 2) : "—", "мВ"], ["ρₑ(20 °C)", r ? nf(r.r20, 1) : "—", "нОм·м"], ["α", r && r.al != null ? nf(r.al * 1000, 2) : "—", "10⁻³/К"]);
      }
      else if (P.test === "heat") out.push(["Хугацаа", nf(heat.t / 60, 1), "мин"], ["Усны T", nf(heat.on ? Tw(heat.t) : 22, 0), "°C"],
        [`Хайлсан урт (${m.s})`, heat.on ? nf(100 * xAt(m, heat.t), 1) : "0.0", "см"], ["κ (хэмжсэн)", kapE(m.s) != null ? nf(kapE(m.s), 0) : "—", "Вт/(м·К)"]);
      else if (P.test === "dens") { const d = D[m.s].d; out.push(["m", d ? nf(d[0], 2) : "—", "г"], ["ΔV", d ? nf(d[1] - 50, 1) : "—", "мл"], ["ρ", dens(m.s) != null ? nf(dens(m.s), 2) : "—", "г/см³"]); }
      else if (P.test === "hard") { const h = D[m.s].hd; out.push(["Моосын завсар", h ? `${h[0]}–${h[1]}` : "—"], ["Хумс / зоос / хадаас", h ? h.slice(2).map((c) => ["—", "бүдэг", "тод"][c]).join(" / ") : "—"]); }
      else out.push(["Нугалалт хугарах хүртэл", D[m.s].b != null ? String(D[m.s].b) : "—", "удаа"]);
      out.push(["n (чөлөөт e⁻)", sci(m.ne, 2), "м⁻³"], ["τ (Друде)", sci(m.tau, 2), "с"], ["ℓ = v_F·τ", nf(m.lf * 1e9, 0), "нм"]);
      return out;
    },
    busy: () => Q.busy || (heat.on === 1 && heat.t < TMAX),
    snap: () => ({ seed, D: Object.fromEntries(MK.map((k) => [k, [D[k].e.map((q) => q.slice()), D[k].d, D[k].hd, D[k].b]])), h: [heat.on, +heat.t.toFixed(2), heat.hx, heat.ht], n: nMeas }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = int(s.seed, 1, 4294967295, seed); deal(); Q.clear();
      const dd = s.D && typeof s.D === "object" ? s.D : {};
      MK.forEach((k) => { const a = Array.isArray(dd[k]) ? dd[k] : [];
        D[k] = { e: arr(a[0], 6).filter(Array.isArray).map((q) => [int(q[0], 20, 200, 20), num(q[1], 0.2, 1, 1), num(q[2], 0, 1e5, 0)]).filter((q) => q[2] > 0),
          d: Array.isArray(a[1]) ? [num(a[1][0], 0, 1e3, 0), num(a[1][1], 50, 100, 50)] : null,
          hd: Array.isArray(a[2]) ? [num(a[2][0], 1, 10, 1), num(a[2][1], 1, 10, 10), int(a[2][2], 0, 2, 0), int(a[2][3], 0, 2, 0), int(a[2][4], 0, 2, 0)] : null,
          b: a[3] == null ? null : int(a[3], 0, 200, 0) }; });
      const h = Array.isArray(s.h) ? s.h : []; heat = { on: h[0] ? 1 : 0, t: num(h[1], 0, TMAX, 0), hx: Array.isArray(h[2]) && h[2].length === 8 ? h[2].map((v) => num(v, 0, 20, 0)) : null, ht: num(h[3], 0, TMAX, 0) };
      nMeas = int(s.n, 0, 1e6, 0); show(); rebuild(); setChart();
    },
    dispose() {},
  };
  return I;
};
/* ======================= oxid — оксидын ангилал: шатаах, ус + индикатор, HCl, NaOH ======================= */
M.oxid = (X) => {
  const P = X.p, low = LOW();
  // ph — ханасан усан уусмалын pH (сургалтын); sol: 0 уусахгүй, 1 бага, 2 сайн; a / b — HCl / NaOH-тэй: 0 урвалгүй, 1 урвалд орно, 2 зөвхөн халаахад (удаан)
  const OX = {
    MgO: { f: "MgO", n: "магнийн оксид", cls: "bas", ph: 10.4, sol: 1, a: 1, b: 0, col: "#f8fafc", eW: "MgO + H₂O → Mg(OH)₂ (бага уусна)", eA: "MgO + 2HCl → MgCl₂ + H₂O" },
    CaO: { f: "CaO", n: "кальцийн оксид", cls: "bas", ph: 12.4, sol: 2, a: 1, b: 0, col: "#f8fafc", eW: "CaO + H₂O → Ca(OH)₂ (халууна)", eA: "CaO + 2HCl → CaCl₂ + H₂O" },
    CuO: { f: "CuO", n: "зэсийн (II) оксид", cls: "bas", ph: 7.0, sol: 0, a: 1, b: 0, col: "#1c1917", ac: "#3fb5a3", eA: "CuO + 2HCl → CuCl₂ + H₂O (цэнхэр ногоон уусмал)" },
    ZnO: { f: "ZnO", n: "цайрын оксид", cls: "amph", ph: 7.0, sol: 0, a: 1, b: 1, col: "#f5f5f4", eA: "ZnO + 2HCl → ZnCl₂ + H₂O", eB: "ZnO + 2NaOH + H₂O → Na₂[Zn(OH)₄]" },
    Al2O3: { f: "Al₂O₃", n: "хөнгөн цагааны оксид", cls: "amph", ph: 7.0, sol: 0, a: 2, b: 2, col: "#f8fafc", eA: "Al₂O₃ + 6HCl → 2AlCl₃ + 3H₂O", eB: "Al₂O₃ + 2NaOH + 3H₂O → 2Na[Al(OH)₄]" },
    SO2: { f: "SO₂", n: "хүхрийн (IV) оксид", cls: "acid", ph: 3.0, sol: 2, a: 0, b: 1, gas: 1, eW: "SO₂ + H₂O ⇌ H₂SO₃", eB: "SO₂ + 2NaOH → Na₂SO₃ + H₂O" },
    CO2: { f: "CO₂", n: "нүүрстөрөгчийн (IV) оксид", cls: "acid", ph: 5.0, sol: 1, a: 0, b: 1, gas: 1, eW: "CO₂ + H₂O ⇌ H₂CO₃", eB: "CO₂ + 2NaOH → Na₂CO₃ + H₂O" },
    P4O10: { f: "P₄O₁₀", n: "фосфорын (V) оксид", cls: "acid", ph: 1.8, sol: 2, a: 0, b: 1, col: "#ffffff", eW: "P₄O₁₀ + 6H₂O → 4H₃PO₄", eB: "P₄O₁₀ + 12NaOH → 4Na₃PO₄ + 6H₂O" },
    SiO2: { f: "SiO₂", n: "цахиурын (IV) оксид", cls: "acid", ph: 7.0, sol: 0, a: 0, b: 2, col: "#efe6d2", eB: "SiO₂ + 2NaOH → Na₂SiO₃ + H₂O (халуун, өтгөн шүлтэд)" },
    CO: { f: "CO", n: "нүүрстөрөгчийн (II) оксид", cls: "inert", ph: 7.0, sol: 0, a: 0, b: 0, gas: 1 },
    NO: { f: "NO", n: "азотын (II) оксид", cls: "inert", ph: 7.0, sol: 0, a: 0, b: 0, gas: 1, x: "агаарт хүрэхэд хүрэн NO₂ болно" },
    N2O: { f: "N₂O", n: "азотын (I) оксид", cls: "inert", ph: 7.0, sol: 0, a: 0, b: 0, gas: 1 },
  };
  const SM = [
    { k: "Mg", n: "Магни (тууз)", ox: "MgO", col: "#c9cdd3", fl: "#ffffff", sm: "#f1f5f9", eq: "2Mg + O₂ → 2MgO", obs: "нүд гялбам цагаан дөл, цагаан утаа — цагаан нунтаг үлдэв" },
    { k: "Ca", n: "Кальци (мөхлөг)", ox: "CaO", col: "#d9dcd6", fl: "#ff6a3d", sm: "#f1f5f9", eq: "2Ca + O₂ → 2CaO", obs: "тоосгон улаан дөл — цагаан нунтаг үлдэв" },
    { k: "Cu", n: "Зэс (утас)", ox: "CuO", col: "#c8743a", glo: "#ff4d1a", eq: "2Cu + O₂ → 2CuO", obs: "дөлгүй, улайсаж хар өнгөртэй болов" },
    { k: "Zn", n: "Цайр (нунтаг)", ox: "ZnO", col: "#aab2b9", fl: "#b8ffe6", sm: "#f8fafc", eq: "2Zn + O₂ → 2ZnO", obs: "хөхөвтөр ногоон дөл, цагаан утаа — халуун үед шар, хөрөхөд цагаан нунтаг" },
    { k: "Al", n: "Хөнгөн цагаан (нунтаг)", ox: "Al2O3", col: "#d6dadf", fl: "#fffbe8", sm: "#f8fafc", eq: "4Al + 3O₂ → 2Al₂O₃", obs: "тод цагаан оч цацрав — цагаан нунтаг үлдэв" },
    { k: "S", n: "Хүхэр (нунтаг)", ox: "SO2", col: "#f2d22e", fl: "#4f6dff", eq: "S + O₂ → SO₂", obs: "хайлж, тод хөх нил дөлөөр шатав — хурц үнэртэй өнгөгүй хий" },
    { k: "C", n: "Нүүрс (модны)", ox: "CO2", col: "#27272a", glo: "#ff7a1a", eq: "C + O₂ → CO₂", obs: "улайсаж дөлгүй гэрэлтэн шатав — өнгөгүй хий" },
    { k: "P", n: "Фосфор (улаан)", ox: "P4O10", col: "#a8352d", fl: "#fff1b0", sm: "#ffffff", eq: "4P + 5O₂ → P₄O₁₀", obs: "тод цагаан шар дөл, өтгөн цагаан утаа" },
    { k: "SiO2", n: "Кварцын элс SiO₂ (бэлэн оксид)", ox: "SiO2", ready: 1, col: "#efe6d2" },
    { k: "CO", n: "Угаарын хий CO (баллон)", ox: "CO", ready: 1, col: "#64748b" },
    { k: "NO", n: "Азотын (II) оксид NO (баллон)", ox: "NO", ready: 1, col: "#7c3aed" },
    { k: "N2O", n: "Азотын (I) оксид N₂O (баллон)", ox: "N2O", ready: 1, col: "#2563eb" },
    { k: "X1", n: "Үл мэдэгдэх цагаан нунтаг X₁", ox: null, ready: 1, unk: 1, col: "#f8fafc" },
    { k: "X2", n: "Үл мэдэгдэх өнгөгүй хий X₂", ox: null, ready: 1, unk: 1, col: "#0f766e" },
  ];
  const SK = SM.map((s) => s.k), U1 = ["MgO", "CaO", "ZnO", "Al2O3", "SiO2"], U2 = ["CO", "CO2", "N2O"];
  const CL = { bas: "Суурилаг", acid: "Хүчиллэг", amph: "Амфотер", inert: "Давс үүсгэдэггүй" }, CLK = Object.keys(CL);
  const ATX = ["—", "урвалгүй", "уусна", "маш аажим"], BTX = ["—", "урвалгүй", "урвалд орно", "маш аажим"];
  const C_IND = "#4caf50", C_HCL = "#eef2f6", C_NAOH = "#e0218a";

  /* ---- 3D: тавиур (8 элемент, бэлэн оксид, хийн баллон) ---- */
  X.tag(X.add(X.rbox(3.7, 0.06, 3.5, 0.03, "#e2e8f0", { r: 0.7 }), -6.0, 0, -0.95), "Урвалжийн тавиур");
  const spot = SM.map((s, i) => (i < 8 ? [-7.35 + (i % 4) * 0.86, 0.06, 0.35 - Math.floor(i / 4) * 0.95] : s.k === "SiO2" ? [-7.35, 0.06, -1.6] : s.k === "X1" ? [-6.45, 0.06, -1.6]
    : [-7.35 + ["CO", "NO", "N2O", "X2"].indexOf(s.k) * 0.86, 0.06, -2.45]));
  const tops = [];
  SM.forEach((s, i) => {
    const g = new T.Group(), [x, y, z] = spot[i]; X.add(g, x, y, z); let top = 1.0;
    if (i < 8) { const gl = X.cyl(0.3, 0.3, 0.62, X.glass(), { seg: 24 }); gl.renderOrder = 2; g.add(gl); g.add(X.cyl(0.27, 0.27, 0.28, s.col, { r: 0.8, m: s.k === "Mg" || s.k === "Al" || s.k === "Zn" ? 0.6 : 0 }));
      const lidm = X.cyl(0.32, 0.32, 0.1, "#1f2937", { r: 0.5 }); lidm.position.y = 0.62; g.add(lidm); top = 0.75;
      const t = X.text(s.k, { w: 0.3, size: 60, color: "#0f172a", bg: "#fffbeb" }); t.position.set(0, 0.42, 0.31); g.add(t); }
    else if (s.k === "SiO2" || s.k === "X1") { g.add(X.bottle({ color: s.k === "X1" ? "#475569" : "#8a5a2b", label: s.k === "X1" ? "X₁" : "SiO₂", h: 0.75, r: 0.27 })); top = 1.05; }
    else { g.add(X.cyl(0.2, 0.2, 1.1, s.col, { m: 0.5, r: 0.35 })); const cap = X.cyl(0.08, 0.1, 0.18, "#111827", { m: 0.6 }); cap.position.y = 1.1; g.add(cap);
      const t = X.text(s.k === "X2" ? "X₂" : OX[s.ox].f, { w: 0.34, size: 56, color: "#0f172a", bg: "#f8fafc" }); t.position.set(0, 0.7, 0.205); g.add(t); top = 1.4; }
    tops.push(top); X.tag(g, `${s.n} — дарж сонгох`, () => { X.setParam("smp", s.k); onSmp(); });
  });
  const mark = X.add(new T.Mesh(new T.ConeGeometry(0.12, 0.26, 4), own(X, "#f59e0b", { e: "#f59e0b", ei: 0.5 })), 0, 1, 0); mark.rotation.x = Math.PI;
  /* ---- 1 · шатаах: шатаагуур, O₂-той сав, шатаах халбага ---- */
  const BP = [-3.1, 0, 1.25], JP = [-1.85, 0, -0.45], brn = X.burner(); brn.g.scale.setScalar(0.7); X.add(brn.g, BP[0], 0, BP[2]); X.tag(brn.g, "Спиртийн шатаагуур");
  const jar = X.vessel("beaker", { r: 0.46, h: 1.65, color: "#e0f2fe", op: 0.35, level: 0.1 }); X.add(jar.g, JP[0], 0, JP[2]); X.tag(jar.g, "Хүчилтөрөгчтэй сав (ёроолд 20 мл ус)");
  const lid = X.box(1.02, 0.03, 1.02, X.glass()); lid.renderOrder = 2; X.add(lid, JP[0], 1.66, JP[2]);
  X.add(X.text("O₂", { w: 0.34, size: 64, color: "#1d4ed8", bg: "#eff6ff" }), JP[0], 0.95, JP[2] + 0.47);
  const fogM = own(X, "#ffffff", { op: 0 }), fog = X.cyl(0.4, 0.4, 1.45, fogM, { seg: 24 }); fog.renderOrder = 1; X.add(fog, JP[0], 0.08, JP[2]);
  const spoon = new T.Group(); X.g.add(spoon); X.tag(spoon, "Шатаах халбага (тагтай)");
  spoon.add(X.cyl(0.015, 0.015, 1.55, "#9ca3af", { m: 0.8, r: 0.3 })); spoon.add(X.cyl(0.075, 0.05, 0.06, "#6b7280", { m: 0.7, r: 0.4 }));
  const disc = X.cyl(0.4, 0.4, 0.02, "#9ca3af", { m: 0.8, r: 0.3 }); disc.position.y = 0.9; spoon.add(disc);
  const fillM = own(X, "#cccccc", { r: 0.6 }), sfill = new T.Mesh(new T.SphereGeometry(0.055, 12, 8), fillM); sfill.position.y = 0.05; sfill.visible = false; spoon.add(sfill);
  const SR = [-0.75, 0.12, 1.35], SF = [BP[0], 1.48, BP[2]], SJ = [JP[0], 0.75, JP[2]];
  const flame = fx(X, low ? 50 : 110, { seed: 5 }), smoke = fx(X, low ? 30 : 70, { add: false, op: 0.4, seed: 9 });
  /* ---- 2 · сорилын 3 хоолой: ус + универсал индикатор, HCl, NaOH + фенолфталеин ---- */
  const RK = [1.35, 0, 0.6], rk = X.rack(3, { gap: 0.75 }); X.add(rk.g, RK[0], 0, RK[2]); X.tag(rk.g, "Сорьцны тавиур");
  const heatM = own(X, "#7c2d12", { e: "#f97316", ei: 0 }); X.add(X.box(2.4, 0.02, 0.72, heatM), RK[0], 0.001, RK[2]);
  const TUBE0 = [[C_IND, 0.55], [C_HCL, 0.3], [C_NAOH, 0.5]], TNM = ["1 · H₂O + унив. инд.", "2 · HCl 2 М", "3 · NaOH 2 М + ф.ф."];
  const tubes = TUBE0.map(([c0, op], j) => {
    const v = X.vessel("tube", { r: 0.2, h: 1.7, color: c0, op, level: 0.45 }), sl = rk.slots[j]; X.add(v.g, RK[0] + sl[0], sl[1], RK[2]);
    const pm = own(X, "#ffffff", { r: 0.9 }), pile = new T.Mesh(new T.SphereGeometry(1, 14, 7, 0, TAU, 0, Math.PI / 2), pm); pile.position.y = 0.05; pile.scale.set(0.14, 0.07, 0.14); pile.visible = false; v.g.add(pile);
    const bub = X.bubbles({ parent: v.g, x: 0, z: 0, r: 0.08, y0: 0.12, y1: () => v.y, size: 0.022, n: low ? 10 : 18, speed: 0.9, rate: 0 });
    const t = X.text(TNM[j], { w: 0.66, size: 40, color: "#0f172a", bg: "#f8fafc" }); X.add(t, RK[0] + sl[0], 0.42, RK[2] + 0.37);
    X.tag(v.g, ["Ус + универсал индикатор — оксидын усан уусмалын pH", "HCl (2 М) — суурилаг ба амфотер оксид урвалд орно", "NaOH (2 М) + фенолфталеин — хүчиллэг ба амфотер оксид урвалд орно"][j]);
    return { v, pm, pile, bub, c: c0, op, k: 0 };
  });
  [["Унив. инд.", "#4a8f3c"], ["HCl 2 М", "#8a5a2b"], ["NaOH 2 М", "#475569"]].forEach(([l, c], j) => X.add(X.bottle({ label: l, color: c, h: 0.62, r: 0.22 }), RK[0] - 0.75 + j * 0.75, 0, RK[2] - 1.05));
  const grains = fx(X, 30, { mat: own(X, "#ffffff", { r: 0.9 }), geo: new T.SphereGeometry(1, 6, 4), seed: 13 });
  /* ---- ангиллын самбар: pH шкал, 4 багана, хавтангууд ---- */
  const BX0 = 5.25, BZ = -2.6; X.add(X.rbox(4.7, 2.95, 0.1, 0.05, "#f8fafc", { r: 0.6 }), BX0, 0.45, BZ); [-2.2, 2.2].forEach((dx) => X.add(X.box(0.12, 0.5, 0.12, "#64748b"), BX0 + dx, 0, BZ - 0.04));
  X.tag(X.add(X.text("pH шкал (универсал индикатор)", { w: 1.9, size: 44, color: "#334155" }), BX0, 3.2, BZ + 0.06), "Универсал индикаторын өнгөний шкал");
  UNI.forEach((c, p) => {
    X.add(X.box(0.27, 0.26, 0.03, c, { r: 0.5 }), BX0 - 1.96 + p * 0.28, 2.78, BZ + 0.05);
    X.add(X.text(String(p), { w: p > 9 ? 0.16 : 0.1, size: 48, color: "#0f172a" }), BX0 - 1.96 + p * 0.28, 2.7, BZ + 0.07);
  });
  const COLX = (c) => BX0 - 1.74 + c * 1.16;
  CLK.forEach((k, c) => X.add(X.text(CL[k], { w: 1.04, size: 46, color: "#ffffff", bg: ["#2563eb", "#dc2626", "#7c3aed", "#475569"][c] }), COLX(c), 2.36, BZ + 0.07));
  const tiles = SM.map((s) => { const t = X.text(s.unk ? (s.k === "X1" ? "X₁" : "X₂") : OX[s.ox].f, { w: 0.62, size: 52, color: "#0f172a", bg: "#fef3c7" }); t.visible = false; X.add(t, 0, 0, BZ + 0.08); return t; });
  [["1 · Шатаах (O₂)", [JP[0] - 0.5, 2.55, JP[2]]], ["2 · Сорилын хоолой", [RK[0] + 0.5, 1.95, RK[2]]], ["Ангиллын самбар", [BX0, 3.55, BZ]]].forEach(([s, p]) => X.label(s, p));

  /* ---- төлөв ---- */
  const Q = queue(), smk = gate(30);
  let seed = 1, u1 = "MgO", u2 = "CO", R = [], cur = 0, burnS = null, burnK = 0;
  const blank = () => ({ burn: 0, ph: null, a: -1, b: -1, cls: "" });
  const oxOf = (i) => { const s = SM[i]; return OX[s.unk ? (s.k === "X1" ? u1 : u2) : s.ox]; };
  const fmlOf = (i) => (SM[i].unk ? "?" : oxOf(i).f);
  function deal() { const r = rng(seed); u1 = U1[Math.floor(r() * U1.length)]; u2 = U2[Math.floor(r() * U2.length)]; R = SM.map(blank); }
  const measPh = (i) => clamp(Math.round((oxOf(i).ph + 0.3 * subR(seed, 500 + i).g()) * 2) / 2, 0, 14);
  function tubeState(j, i) { // эцсийн төлөвийг (хөдөлгөөнгүй) харуулна
    const t = tubes[j], q = R[i], o = oxOf(i); t.v.setColor(t.c, t.op); t.pile.visible = false; t.bub.set(0); paint(X, t.pm, o.col || "#ffffff");
    if (j === 0 && q.ph != null) { t.v.setColor(uni(q.ph), 0.65); t.pile.visible = !o.gas && o.sol < 2; t.pile.scale.set(0.14, o.sol ? 0.04 : 0.07, 0.14); }
    if (j === 1 && q.a >= 0) { if (o.ac && q.a === 1) t.v.setColor(o.ac, 0.6); t.pile.visible = !o.gas && q.a !== 1 && o.f !== "P₄O₁₀"; t.pile.scale.set(0.14, q.a === 2 ? 0.055 : 0.07, 0.14); }
    if (j === 2 && q.b >= 0) { if (o.cls === "acid" && q.b === 1) t.v.setColor("#f1f5f9", 0.3); t.pile.visible = !o.gas && q.b !== 1; t.pile.scale.set(0.14, q.b === 2 ? 0.055 : 0.07, 0.14); }
  }
  function stations() {
    Q.clear(); burnS = null; burnK = 0; brn.set(0); spoon.position.set(...SR); sfill.visible = false; fillM.emissiveIntensity = 0; lid.visible = true; jar.setColor("#e0f2fe", 0.35); fogM.opacity = 0;
    flame.clear(); smoke.clear(); grains.clear(); for (let j = 0; j < 3; j++) tubeState(j, cur);
    const [x, y, z] = spot[cur]; mark.position.set(x, y + tops[cur] + 0.3, z); heatM.emissiveIntensity = P.hot ? 0.9 : 0;
  }
  function needOx(i) { const s = SM[i]; if (!s.ready && !R[i].burn) { X.note(`${s.n}: эхлээд хүчилтөрөгчинд шатааж оксид гарга`, true); return true; } return false; }
  function doBurn() {
    Q.flush(); const i = cur, s = SM[i], o = oxOf(i); stations();
    if (s.ready) { X.note(`${s.n} — бэлэн оксид, шатаах шаардлагагүй`); return; }
    sfill.visible = true; paint(X, fillM, s.col); fillM.emissive.copy(X.col(s.glo || s.fl || "#ff6a00")); if (s.sm) paint(X, fogM, s.sm); brn.set(1);
    Q.hop(spoon, SF, 2.3, 0.7).seq(0.7, (k) => { fillM.emissiveIntensity = k * 0.8; })
      .hop(spoon, SJ, 2.5, 0.7, () => { lid.visible = false; brn.set(0); burnS = s; })
      .seq(1.6, (k) => { burnK = 1 - 0.6 * k; if (s.sm) fogM.opacity = 0.38 * k; }, () => {
        burnS = null; burnK = 0; fillM.emissiveIntensity = 0; if (o.gas) sfill.visible = false; else paint(X, fillM, o.col);
        R[i].burn = 1; rebuild(); X.note(`${s.eq}: ${s.obs}`); X.step(0); });
  }
  // нунтаг унагах эсвэл хий нэвтрүүлэх → өнгө, хатуу бодисын уусалт (хөдөлгөөнтэй) → эцсийн төлөв (tubeState)
  function addTo(j, i, code, after) {
    const o = oxOf(i), t = tubes[j], x = RK[0] + rk.slots[j][0], fade = j === 2 && code === 1 && o.cls === "acid";
    const dis = !o.gas && (j === 0 ? o.sol === 2 : code === 1);
    const tc = j === 0 ? uni(measPh(i)) : j === 1 ? (o.ac && code === 1 ? o.ac : t.c) : fade ? "#f1f5f9" : t.c;
    const top = j === 0 ? 0.65 : j === 1 ? (o.ac && code === 1 ? 0.6 : t.op) : fade ? 0.3 : t.op;
    if (o.gas) Q.seq(1.1, (k, kl) => { t.bub.set(kl < 0.95 ? 1 : 0); }, () => t.bub.set(0));
    else Q.seq(0.01, () => { paint(X, t.pm, o.col || "#ffffff"); grains.emit(low ? 8 : 14, [x, 2.05, RK[2]], { c: o.col || "#ffffff", v: 0.08, up: -0.2, g: 6, s: 0.018, life: 1.3, sp: 0.1, floor: 0.16 }); })
      .wait(0.7, () => { t.pile.visible = true; t.pile.scale.set(0.14, 0.07, 0.14); });
    Q.seq(0.8, (k) => { t.v.setColor(mix(t.c, tc, k), lerp(t.op, top, k)); if (dis) { const f = 1 - 0.98 * k; t.pile.scale.set(0.14 * f, 0.07 * f, 0.14 * f); } }, after);
  }
  function doTest(j) {
    Q.flush(); const i = cur, o = oxOf(i), hot = !!P.hot; if (needOx(i)) return; stations();
    const code = j === 1 ? (o.a === 2 ? (hot ? 1 : 2) : o.a) : j === 2 ? (o.b === 2 ? (hot ? 1 : 2) : o.b) : 0, own2 = !SM[i].unk;
    addTo(j, i, code, () => {
      const q = R[i];
      if (j === 0) { q.ph = measPh(i); X.note(`${fmlOf(i)} + H₂O: индикатор ${uniName(q.ph)}, pH ≈ ${nf(q.ph, 1)} (${medium(q.ph)})${o.sol ? "" : " — бараг уусахгүй"}${o.eW && own2 ? ". " + o.eW : ""}`); X.step(1); }
      else if (j === 1) { q.a = code; const tx = code === 1 ? (o.ac ? "уусаж цэнхэр ногоон уусмал үүсэв" : "уусаж урвалд орлоо") : code === 2 ? "маш аажим — халааж давтана уу" : "урвалд орсонгүй";
        X.note(`${fmlOf(i)} + HCl: ${tx}${code === 1 && o.eA && own2 ? ". " + o.eA : ""}`, code === 2); X.step(2); }
      else { q.b = code; const tx = code === 1 ? (o.cls === "acid" ? "шингэж, фенолфталеины ягаан өнгө арилав (саармагжив)" : "уусаж тунгалаг уусмал үүсэв")
          : code === 2 ? "маш аажим — халааж давтана уу" : "урвалд орсонгүй, ягаан хэвээр";
        X.note(`${fmlOf(i)} + NaOH: ${tx}${code === 1 && o.eB && own2 ? ". " + o.eB : ""}`, code === 2); X.step(3); }
      tubeState(j, i); rebuild();
    });
  }
  function doCls() {
    Q.flush(); const i = cur, q = R[i], nt = (q.ph != null ? 1 : 0) + (q.a >= 0 ? 1 : 0) + (q.b >= 0 ? 1 : 0);
    if (!SM[i].ready && !q.burn) { X.note("Эхлээд шатааж, оксидыг сорь", true); return; }
    q.cls = oneOf(P.cls, CLK, "bas"); rebuild(); X.note(`${fmlOf(i)} → ${CL[q.cls]} оксид${nt < 3 ? " (анхаар: 3 сорил бүгдийг хийгээгүй)" : ""}`, nt < 3); X.step(4);
  }
  function layTiles() {
    const per = { bas: [], acid: [], amph: [], inert: [] }; R.forEach((q, i) => { if (q.cls) per[q.cls].push(i); });
    tiles.forEach((t) => (t.visible = false));
    CLK.forEach((k, c) => { const l = per[k], sp = l.length > 5 ? 1.45 / (l.length - 1) : 0.33; l.forEach((i, r) => { tiles[i].visible = true; tiles[i].position.set(COLX(c), 2.0 - r * sp, BZ + 0.08); }); });
  }
  function rebuild() {
    X.clearRows();
    R.forEach((q, i) => { if (!(q.burn || q.ph != null || q.a >= 0 || q.b >= 0 || q.cls)) return; const s = SM[i];
      X.row([s.n, fmlOf(i), s.ready ? "бэлэн" : q.burn ? s.eq : "—", q.ph != null ? nf(q.ph, 1) : "—", ATX[q.a + 1], BTX[q.b + 1], q.cls ? CL[q.cls] : "—"]); });
    layTiles();
  }
  // хийх ёстой сорил: элемент — шатаах + 3 сорил, бэлэн оксид/хий — 3 сорил (нийт 50)
  function progress() {
    let need = 0, done = 0;
    R.forEach((q, i) => { const el = !SM[i].ready; need += el ? 4 : 3; done += (el && q.burn ? 1 : 0) + (q.ph != null ? 1 : 0) + (q.a >= 0 ? 1 : 0) + (q.b >= 0 ? 1 : 0); });
    return [done, need];
  }
  function summary() {
    Q.flush();
    const ok = R.map((q, i) => !!q.cls && q.cls === oxOf(i).cls), nOk = ok.filter(Boolean).length, [done, need] = progress();
    const iu = [SK.indexOf("X1"), SK.indexOf("X2")], nu = iu.filter((i) => ok[i]).length;
    const sc = Math.round(55 * nOk / 14 + 25 * done / need + 20 * nu / 2), ck = (b) => (b ? "✓" : "✗");
    const byC = (k) => R.map((q, i) => (q.cls === k ? `${fmlOf(i)} ${ck(ok[i])}` : null)).filter(Boolean).join(", ") || "—";
    const slow = R.some((q) => q.a === 2 || q.b === 2);
    X.result(`<b>Оксидын ангилал — ${sc}/100</b><br>Зөв ангилал: <b>${nOk}/14</b> · сорил: ${done}/${need} · үл мэдэгдэх дээж: ${nu}/2<br>` +
      `Суурилаг: ${byC("bas")} · Хүчиллэг: ${byC("acid")} · Амфотер: ${byC("amph")} · Давс үүсгэдэггүй: ${byC("inert")}<br>` +
      `${ck(ok[iu[0]])} X₁ = <b>${OX[u1].f}</b> (${esc(OX[u1].n)}, ${esc(CL[OX[u1].cls].toLowerCase())}) · ${ck(ok[iu[1]])} X₂ = <b>${OX[u2].f}</b> (${esc(OX[u2].n)}, ${esc(CL[OX[u2].cls].toLowerCase())})<br>` +
      `${slow ? "⚠ «маш аажим» гэсэн үр дүнг халаагаад давтах шаардлагатай (Al₂O₃ хүчил, шүлтэд; SiO₂ халуун өтгөн шүлтэд л уусна). " : ""}` +
      `Дүрэм: зөвхөн хүчилтэй урвалд орж давс үүсгэвэл — суурилаг (металлын оксид: MgO, CaO, CuO); зөвхөн шүлттэй — хүчиллэг (металл бишийн оксид: SO₂, CO₂, P₄O₁₀, SiO₂); ` +
      `хоёулантай нь — амфотер (ZnO, Al₂O₃); аль алинтай нь урвалд орохгүй — давс үүсгэдэггүй (CO, NO, N₂O). Уусдаг оксидын усан уусмалын pH нь чиглэлийг шууд харуулна.`);
    X.step(5); return sc;
  }
  function onSmp() { Q.flush(); cur = Math.max(0, SK.indexOf(P.smp)); stations(); }

  const I = {
    title: "Оксидын ангилал: суурилаг, хүчиллэг, амфотер, давс үүсгэдэггүй оксид",
    goal: "Элементийг хүчилтөрөгчинд <b>шатааж оксид</b> гарган авах, оксидыг <b>усанд уусгаж универсал индикатороор орчныг</b> шалгах, <b>HCl ба NaOH</b>-тэй урвалд оруулж " +
      "суурилаг, хүчиллэг, амфотер, давс үүсгэдэггүй гэж ангилах; үл мэдэгдэх нунтаг X₁ ба хий X₂-ийн ангиллыг тогтоох.",
    kit: ["Mg, Ca, Cu, Zn, Al, S, C, P (улаан) — шатаах", "Бэлэн оксид: SiO₂, баллонтой CO, NO, N₂O; үл мэдэгдэх X₁ (нунтаг), X₂ (хий) — seed-ээр",
      "Хүчилтөрөгчтэй сав, шатаах халбага, спиртийн шатаагуур", "Сорьцны хоолой: ус + универсал индикатор, HCl 2 М, NaOH 2 М + фенолфталеин", "Усан халаагуур (сорьцны хоолойг халаах)"],
    theory: "<p><b>Суурилаг оксид</b> (ихэвчлэн идэвхтэй металлын): хүчилтэй урвалд орж давс, ус үүсгэнэ — MgO + 2HCl → MgCl₂ + H₂O; уусдаг нь шүлт үүсгэнэ — CaO + H₂O → Ca(OH)₂ (pH ≈ 12).</p>" +
      "<p><b>Хүчиллэг оксид</b> (металл бишийн, ангидрид): шүлттэй урвалд орно — SO₂ + 2NaOH → Na₂SO₃ + H₂O; уусдаг нь хүчил үүсгэнэ — P₄O₁₀ + 6H₂O → 4H₃PO₄ (pH ≈ 2).</p>" +
      "<p><b>Амфотер оксид</b> (ZnO, Al₂O₃): хүчил, шүлт хоёулантай урвалд орно — ZnO + 2NaOH + H₂O → Na₂[Zn(OH)₄]. <b>Давс үүсгэдэггүй</b> (CO, NO, N₂O): ердийн нөхцөлд хүчил, шүлт, устай " +
      "урвалд орж давс үүсгэдэггүй. Үелэх системийн дагуу (3-р үе) Na₂O, MgO → Al₂O₃ → SiO₂, P₄O₁₀, SO₃ — суурилагаас хүчиллэг рүү шилжинэ.</p>" +
      "<p>Фенолфталеин pH &gt; 8.2-т ягаан: хүчиллэг оксид шүлтийг саармагжуулахад өнгө арилна. Уусмалын pH-ийн утга — <b>сургалтын утга</b> (концентраци, температураас хамаарна).</p>",
    safety: "<b>Татах шүүгээнд</b> ажилла: SO₂, P₄O₁₀ утаа амьсгалын замыг цочроож, CO ба NO хортой (CO үнэргүй — мэдрэгчтэй). Магнийн дөл рүү шууд бүү хар. Кальци устай хүчтэй урвалд орно — " +
      "хуурай хямсаагаар авна. HCl ба NaOH идэмхий — хамгаалах шил, бээлий; хүчил шингэлэхдээ <b>хүчлийг ус руу</b> аажим хийнэ. Хүчилтөрөгчтэй савны ёроолд ус эсвэл элс байлга; " +
      "сорьцны хоолойг халаахдаа амсрыг хүн рүү бүү чиглүүл.",
    steps: ["Элементийг сонгож хүчилтөрөгчинд шатааж оксид гарга (бэлэн оксидод шаардлагагүй)", "Оксидыг усанд уусгаж универсал индикатороор pH-ийг тодорхойл",
      "HCl-тэй урвалд оруул (шаардлагатай бол халаа)", "NaOH + фенолфталеинтэй урвалд оруул", "Ангиллыг бүртгэ — самбарт байрлана", "14 дээжийг (X₁, X₂-г оролцуулан) ангилаад дүгнэ"],
    params: [
      { k: "smp", n: "Бодис", opts: SM.map((s) => [s.k, s.n]), v: "Mg" },
      { k: "hot", n: "Сорьцны хоолойг халаах (усан халаагуур)", bool: true, v: false },
      { k: "cls", n: "Таны ангилал", opts: CLK.map((k) => [k, CL[k]]), v: "bas" },
    ],
    actions: [{ k: "burn", n: "O₂-д шатаах", icon: "fire" }, { k: "w", n: "Ус + индикатор", icon: "drop" }, { k: "a", n: "HCl-тэй урвал", icon: "flask" },
      { k: "b", n: "NaOH-тэй урвал", icon: "flask" }, { k: "cls", n: "Ангиллыг бүртгэх", icon: "tag" }, { k: "chk", n: "Дүгнэлт", icon: "check", pri: true }],
    chart: null,
    cols: ["Бодис", "Оксид", "Шаталт", "pH (ус)", "HCl", "NaOH", "Таны ангилал"],
    view: { pos: [-0.5, 9.8, 16.2], target: [-0.5, 0.9, -0.6] },
    reset() { seed = newSeed(); deal(); cur = Math.max(0, SK.indexOf(P.smp)); stations(); X.clearRows(); X.result(null); layTiles(); },
    onParam(k) { if (k === "smp") onSmp(); else if (k === "hot") heatM.emissiveIntensity = P.hot ? 0.9 : 0; },
    onAction(k) {
      const lk = k === "burn" ? [[(BP[0] + JP[0]) / 2, 0.9, 0.3], 7.5] : ["w", "a", "b"].includes(k) ? [[RK[0], 0.8, RK[2]], 6.5] : k === "cls" ? [[BX0, 1.8, BZ + 0.5], 8]
        : k === "chk" ? [[-0.5, 0.9, -0.6], 19.0] : null;
      if (lk) X.look(lk[0], lk[1]);
      if (k === "burn") doBurn(); else if (k === "w") doTest(0); else if (k === "a") doTest(1); else if (k === "b") doTest(2);
      else if (k === "cls") doCls(); else if (k === "chk") summary();
    },
    tick(dt, t) {
      dt = clamp(fin(dt), 0, 0.05); Q.run(dt); flame.tick(dt); smoke.tick(dt); grains.tick(dt);
      mark.position.y = spot[cur][1] + tops[cur] + 0.3 + 0.06 * Math.sin(fin(t) * 4);
      if (burnS && burnK > 0) { const p = spoon.position;
        if (burnS.fl) flame.emit(low ? 2 : 4, [p.x, p.y + 0.08, p.z], { c: burnS.fl, s: 0.06, life: 0.45, up: 0.9, v: 0.35, sp: 0.06 });
        if (burnS.glo) fillM.emissiveIntensity = 0.6 + 0.3 * Math.sin(fin(t) * 20);
        if (burnS.sm) smoke.emit(1, [p.x, p.y + 0.12, p.z], { c: burnS.sm, s: 0.07, life: 1.0, up: 0.45, v: 0.3, sp: 0.1, grow: 2 }); }
      if (P.hot && !low && smk(dt)) for (let j = 1; j < 3; j++) smoke.emit(1, [RK[0] + rk.slots[j][0], 1.85, RK[2]], { c: "#e2e8f0", s: 0.04, life: 0.9, up: 0.3, v: 0.08, sp: 0.06, grow: 1.5 });
    },
    read() {
      const i = cur, s = SM[i], q = R[i] || blank(), o = oxOf(i);
      return [["Бодис", s.n], ["Оксид", s.unk ? "? (үл мэдэгдэх)" : `${o.f} — ${o.n}`], ["Шаталт", s.ready ? "бэлэн оксид" : q.burn ? s.eq : "хийгээгүй"],
        ["pH (ус + инд.)", q.ph != null ? `${nf(q.ph, 1)} · ${medium(q.ph)}` : "—"], ["HCl-тэй", ATX[q.a + 1]], ["NaOH-тэй", BTX[q.b + 1]], ["Таны ангилал", q.cls ? CL[q.cls] : "—"],
        ["Ангилсан", `${R.filter((x) => x.cls).length}/14`], ["Хийсэн сорил", progress().join("/")]];
    },
    busy: () => Q.busy,
    snap: () => ({ seed, R: R.map((q) => [q.burn, q.ph, q.a, q.b, q.cls]) }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = int(s.seed, 1, 4294967295, seed); deal();
      arr(s.R, 14).forEach((a, i) => {
        if (!Array.isArray(a)) return;
        R[i] = { burn: a[0] ? 1 : 0, ph: a[1] == null ? null : num(a[1], 0, 14, null), a: int(a[2], -1, 2, -1), b: int(a[3], -1, 2, -1), cls: oneOf(a[4], ["", ...CLK], "") };
      });
      cur = Math.max(0, SK.indexOf(P.smp)); stations(); rebuild();
    },
    dispose() {},
  };
  return I;
};

/* ======================= per — 3D үелэх систем: үзүүлэлтийн багана, үе/бүлгийн муруй, Борын загвар ======================= */
M.per = (X) => {
  const P = X.p;
  const PR = {
    rad: { n: "Ковалент радиус r", s: "r", u: "пм", f: (e) => e.r, d: 0 },
    ie: { n: "1-р иончлолын энерги I₁", s: "I₁", u: "кЖ/моль", f: (e) => e.ie, d: 0 },
    en: { n: "Цахилгаан сөрөг чанар χ (Полинг)", s: "χ", u: "", f: (e) => e.en, d: 2 },
    met: { n: "Металл шинжийн индекс (сургалтын)", s: "Металл шинж", u: "", f: (e) => e.met, d: 0 },
    zeff: { n: "Цөмийн үйлчлэх цэнэг Z_eff (Слейтер)", s: "Z_eff", u: "", f: (e) => e.zeff, d: 2 },
  };
  const PK = Object.keys(PR), PAL4 = ["#2563eb", "#e11d48", "#16a34a", "#f59e0b"], CW = 0.8, RD = 0.62, X0 = -6.8, Z0 = -3.05, HM = 2.1;
  const colOf = (e) => (e.f >= 0 ? e.f + 3 : e.g), rowOf = (e) => (e.f >= 0 ? (e.p === 6 ? 8.35 : 9.35) : e.p);
  const cxE = (e) => X0 + (colOf(e) - 1) * CW, czE = (e) => Z0 + (rowOf(e) - 1) * RD;
  const inP = (e, n) => e.p === n && e.f < 0, inG = (e, n) => e.g === n && e.f < 1;
  const QZ = [
    ["Үеийн дагуу (зүүнээс баруун тийш) атомын радиус", ["ихсэнэ", "багасна", "бараг өөрчлөгдөхгүй"], 1],
    ["Бүлгийн дагуу (дээрээс доош) атомын радиус", ["ихсэнэ", "багасна", "бараг өөрчлөгдөхгүй"], 0],
    ["Үеийн дагуу 1-р иончлолын энерги ерөнхийдөө", ["ихсэнэ", "багасна", "бараг өөрчлөгдөхгүй"], 0],
    ["Бүлгийн дагуу цахилгаан сөрөг чанар", ["ихсэнэ", "багасна", "бараг өөрчлөгдөхгүй"], 1],
    ["Металл шинж хамгийн хүчтэй элементүүд байрлах хэсэг", ["баруун дээд булан", "зүүн доод булан", "төв хэсэг"], 1],
    ["2-р үед I₁-ийн ерөнхий зүй тогтлоос гаждаг хос", ["Li < Be ба C < N", "Be > B ба N > O", "O < F ба F < Ne"], 1],
  ];

  /* ---- шал: 118 нүд, бүлэг/үеийн дугаар, ангиллын тайлбар — канвас нэг удаа ---- */
  const xL = X0 - CW / 2 - 0.25, xR = X0 + 17.5 * CW + 0.25, zT = Z0 - RD / 2 - 0.24, zB = Z0 + 8.85 * RD + 0.16, W = xR - xL, D = zB - zT;
  const [fcv, c] = canvas(2048, Math.round(2048 * D / W)), KX = 2048 / W, KZ = fcv.height / D, u = (x) => (x - xL) * KX, v = (z) => (z - zT) * KZ;
  c.fillStyle = "#f8fafc"; c.fillRect(0, 0, fcv.width, fcv.height);
  const cell = (x0, z0, cc, a, b) => {
    const x = u(x0 - CW / 2 + 0.03), y = v(z0 - RD / 2 + 0.03), w = (CW - 0.06) * KX, h = (RD - 0.06) * KZ;
    c.fillStyle = mix(cc, "#ffffff", 0.74); rr(c, x, y, w, h, 9); c.fill(); c.fillStyle = mix(cc, "#ffffff", 0.5); rr(c, x + 5, y + 4, w - 10, h * 0.42, 6); c.fill();
    if (a) txt(c, a, x + 6, y + h * 0.58, { f: F(Math.round(h * 0.17), 700), c: "#475569" });
    txt(c, b, x + w * 0.57, y + h * 0.76, { f: F(Math.round(h * (b.length > 3 ? 0.2 : 0.34)), 800), c: "#0f172a", a: "center" });
  };
  for (const e of EL) cell(cxE(e), czE(e), CATS[e.cat][1], String(e.z), e.s);
  cell(X0 + 2 * CW, Z0 + 5 * RD, CATS.lan[1], "", "57–71"); cell(X0 + 2 * CW, Z0 + 6 * RD, CATS.act[1], "", "89–103");
  for (let g = 1; g <= 18; g++) {
    const top = EL.filter((e) => e.g === g && e.f < 0).sort((a, b) => a.p - b.p)[0];
    txt(c, String(g), u(cxE(top)), v(czE(top) - RD / 2 - 0.1), { f: F(19, 800), c: "#64748b", a: "center" });
  }
  for (let p = 1; p <= 7; p++) txt(c, String(p), u(xL + 0.13), v(Z0 + (p - 1) * RD), { f: F(20, 800), c: "#64748b", a: "center" });
  txt(c, "Лантаноид", u(X0 + 0.5 * CW), v(Z0 + 7.35 * RD), { f: F(17, 800), c: CATS.lan[1], a: "center" }); txt(c, "Актиноид", u(X0 + 0.5 * CW), v(Z0 + 8.35 * RD), { f: F(17, 800), c: "#7e22ce", a: "center" });
  Object.values(CATS).forEach(([n, cc], i) => { const x = u(X0 + 2.55 * CW) + (i % 5) * 2.25 * CW * KX, y = v(Z0 - RD * 0.22) + Math.floor(i / 5) * RD * 0.42 * KZ;
    c.fillStyle = cc; rr(c, x, y - 9, 18, 18, 4); c.fill(); txt(c, n, x + 25, y, { f: F(17, 700), c: "#334155" }); });
  const floor = new T.Mesh(new T.PlaneGeometry(W, D), new T.MeshBasicMaterial({ map: ctex(fcv, 8), toneMapped: false })); floor.rotation.x = -Math.PI / 2;
  X.add(floor, (xL + xR) / 2, 0.012, (zT + zB) / 2);

  /* ---- баганууд (InstancedMesh) + далд сонгох хайрцаг (харагдахгүй материал — зөвхөн дарах, нэр харуулах) ---- */
  const bars = imesh(X, boxG(1, 1, 1), own(X, "#ffffff", { r: 0.42, m: 0.08 }), 118, null, "#94a3b8");
  const ht = new Float32Array(118), hc = new Float32Array(118).fill(0.05), tv = new Float32Array(118);
  const pg = boxG(1, 1, 1), pm = new T.MeshBasicMaterial(); pm.visible = false;
  const prox = EL.map((e) => { const m = new T.Mesh(pg, pm); m.scale.set(CW * 0.94, 0.1, RD * 0.94); X.add(m, cxE(e), 0, czE(e)); X.tag(m, "", () => { X.setParam("z", e.z); onZ(); X.step(3); }); return m; });
  const sel = X.add(new T.Mesh(boxG(CW * 0.98, 0.02, RD * 0.98), own(X, "#f59e0b", { e: "#f59e0b", ei: 0.9, op: 0.8 })), 0, 0.006, 0);
  const pin = X.add(new T.Mesh(new T.ConeGeometry(0.11, 0.26, 14), own(X, "#f59e0b", { e: "#b45309", ei: 0.5 })), 0, 1, 0); pin.rotation.x = Math.PI;
  const vpos = [0, 1, 0], vlab = X.label("", vpos); let vlast = "";

  /* ---- Борын загвар (үеийн дээд хоосон зайд) ---- */
  const AX = -1.6, AY = 2.55, AZ = -2.3, atom = new T.Group(); atom.position.set(AX, AY, AZ); atom.rotation.x = -0.85; X.g.add(atom);
  const nuc = new T.Mesh(new T.SphereGeometry(1, 24, 16), own(X, "#dc2626", { r: 0.35, e: "#7f1d1d", ei: 0.35 })); atom.add(nuc); X.tag(nuc, "Цөм: Z протон (+), нейтрон");
  const ringM = own(X, "#64748b", { op: 0.5 }), ringG = new T.TorusGeometry(1, 0.009, 6, 80);
  const rings = Array.from({ length: 7 }, (_, n) => { const r = new T.Mesh(ringG, ringM); atom.add(r); X.tag(r, `${n + 1}-р электрон давхарга (n = ${n + 1})`); return r; });
  const elIM = imesh(X, new T.SphereGeometry(1, 10, 8), own(X, "#ffffff", { r: 0.3, e: "#1e3a8a", ei: 0.2 }), 118, atom, "#60a5fa");
  const apos = [AX, AY + 1.5, AZ - 1.2], alab = X.label("", apos);
  let shells = [0, 0, 0, 0, 0, 0, 0], ascale = 1, nTot = 0;

  /* ---- төлөв ---- */
  let traces = [], seen = new Set(), seenP = new Set(), seenG = new Set(), recd = [], qa = ["", "", "", "", "", ""], qok = null, focus = null, anim = true, qbox = null;
  const curE = () => EL[clamp(Math.round(+P.z || 1), 1, 118) - 1];
  const GR = ["#1e3a8a", "#0284c7", "#10b981", "#eab308", "#dc2626"], grad = (t) => { t = clamp(t, 0, 1) * 4; const i = Math.min(3, Math.floor(t)); return mix(GR[i], GR[i + 1], t - i); };
  const vfmt = (e, k = P.prop) => { const pr = PR[k], x = pr.f(e); return x == null ? "өгөгдөлгүй" : nf(x, pr.d) + (pr.u ? " " + pr.u : ""); };

  function heights() {
    const pr = PR[P.prop]; let mx = 0, mn = Infinity;
    for (const e of EL) { const x = pr.f(e); if (x != null) { mx = Math.max(mx, x); mn = Math.min(mn, x); } }
    EL.forEach((e, i) => { const x = pr.f(e); ht[i] = x == null ? 0.03 : 0.08 + (HM - 0.08) * Math.max(0, x) / Math.max(1e-9, mx); tv[i] = x == null ? -1 : (x - mn) / Math.max(1e-9, mx - mn);
      prox[i].userData.tag = `${e.z} ${e.s} — ${e.n} · ${CATS[e.cat][0]} · ${pr.s}: ${vfmt(e)}`; });
    paint3(); anim = true;
  }
  function paint3() {
    EL.forEach((e, i) => { let h = tv[i] < 0 ? "#cbd5e1" : P.colr === "val" ? grad(tv[i]) : CATS[e.cat][1];
      if (focus && !(focus[0] === "p" ? inP(e, focus[1]) : inG(e, focus[1]))) h = mix(h, "#e5e7eb", 0.75); bars.setColorAt(i, X.col(h)); });
    if (bars.instanceColor) bars.instanceColor.needsUpdate = true;
  }
  function onZ() {
    const e = curE(); sel.position.set(cxE(e), 0.006, czE(e));
    shells = e.cf.sh.slice(); nTot = e.z; ascale = e.r ? 0.62 + e.r / 330 : 1.05; atom.scale.setScalar(ascale);
    nuc.scale.setScalar(0.08 + 0.02 * Math.cbrt(e.z)); let last = 0; shells.forEach((k, n) => { if (k) last = n; });
    rings.forEach((r, n) => { r.visible = shells[n] > 0; r.scale.setScalar(0.2 + 0.155 * (n + 1)); });
    let idx = 0; const cv = X.col("#facc15"), ci = X.col("#60a5fa");
    shells.forEach((k, n) => { for (let j = 0; j < k; j++) elIM.setColorAt(idx++, n === last ? cv : ci); });
    for (let i = idx; i < 118; i++) hide(elIM, i); U(elIM);
    alab.set(`${e.z} ${e.s} · ${e.cf.str} · давхарга: ${shells.filter((k) => k).join(", ")} · Z_eff ≈ ${nf(e.zeff, 2)}`);
    anim = true;
  }
  function trace(t, n) {
    const pr = PR[P.prop], pts = [];
    for (const e of EL) { if (!(t === "p" ? inP(e, n) : inG(e, n))) continue; const x = pr.f(e); if (x != null) pts.push([t === "p" ? e.g : e.p, x]); }
    return pts.sort((a, b) => a[0] - b[0]);
  }
  function setChart() {
    const pr = PR[P.prop], t = traces.length ? traces[0][0] : "p";
    X.chartCfg({ x: t === "p" ? "Бүлэг (үеийн дагуу →)" : "Үе (бүлгийн дагуу ↓)", y: pr.s + (pr.u ? ", " + pr.u : ""), type: "both", xr: t === "p" ? [1, 18] : [1, 7], yr: null, lines: [],
      series: traces.length ? traces.map(([tt, n], i) => ({ n: `${n}-р ${tt === "p" ? "үе" : "бүлэг"}`, c: PAL4[i] })) : [{ n: "" }] });
    traces.forEach(([tt, n], i) => X.plotSet(i, trace(tt, n)));
  }
  function addTrace(t, n) {
    if (traces.length && traces[0][0] !== t) traces = [];
    traces = traces.filter((q) => q[1] !== n); traces.push([t, n]); if (traces.length > 4) traces.shift();
    (t === "p" ? seenP : seenG).add(n); focus = [t, n]; paint3(); setChart();
    const pts = trace(t, n), e0 = pts[0], e1 = pts[pts.length - 1], pr = PR[P.prop];
    if (pts.length >= 2) {
      const pc = nf(Math.abs(100 * (e1[1] - e0[1]) / Math.max(1e-9, Math.abs(e0[1]))), 0), an = anomalies(t, n, pts);
      X.note(`${n}-р ${t === "p" ? "үе" : "бүлэг"}: ${pr.s} ${nf(e0[1], pr.d)} → ${nf(e1[1], pr.d)} (${e1[1] >= e0[1] ? "+" : "−"}${pc}%)` +
        (an.length ? ` · ерөнхий чиглэлээс гаждаг алхам: ${an.join(", ")}` : ""));
    }
    else X.note(`${n}-р ${t === "p" ? "үе" : "бүлэг"}-д энэ үзүүлэлтийн өгөгдөл хангалтгүй`, true);
  }
  // үеийн үндсэн бүлгүүдийн (1, 2, 13–18) хөрш элементийн хооронд ерөнхий чиглэлийн эсрэг өөрчлөгдсөн алхмууд (жишээ нь I₁: Be → B, N → O)
  function anomalies(t, n, pts) {
    if (t !== "p" || pts.length < 3) return [];
    const mg = pts.filter((q) => q[0] <= 2 || q[0] >= 13), sg = Math.sign(pts[pts.length - 1][1] - pts[0][1]), out = [];
    const sym = (g) => (EL.find((e) => inP(e, n) && e.g === g) || { s: "?" }).s;
    for (let i = 1; i < mg.length && sg; i++) if (Math.sign(mg[i][1] - mg[i - 1][1]) === -sg) out.push(`${sym(mg[i - 1][0])} → ${sym(mg[i][0])}`);
    return out.slice(0, 4);
  }
  function rowFor(e) { X.row([e.z, `${e.s} — ${e.n}`, e.p, e.f >= 0 ? (e.z < 89 ? "La-ын эгнээ" : "Ac-ын эгнээ") : e.g, e.r ?? "—", e.ie ?? "—", e.en ?? "—", e.zeff, e.cf.str]); }
  function buildQ() {
    qbox = X.ui(`<div><b style="display:block;margin:2px 0 6px">Таамаглал шалгах — графикаар нотлоод хариул</b>${QZ.map((q, i) => `<label class="lab-pr" style="margin:0 0 8px">` +
      `<span>${i + 1}. ${esc(q[0])}</span><select data-q="${i}"><option value="">— сонго —</option>${q[1].map((o, j) => `<option value="${j}">${esc(o)}</option>`).join("")}</select>` +
      `<small data-qr="${i}" style="font-weight:800"></small></label>`).join("")}<button type="button" class="lab-btn" data-qchk>Хариултаа шалгах</button></div>`);
    qbox.onchange = (ev) => { const s = ev.target.closest && ev.target.closest("select[data-q]"); if (!s) return; qa[+s.dataset.q] = oneOf(s.value, ["", "0", "1", "2"], ""); qok = null; renderQ(); X.sync(); };
    qbox.onclick = (ev) => { if (ev.target.closest && ev.target.closest("[data-qchk]")) checkQ(); };
    renderQ();
  }
  function renderQ() {
    if (!qbox) return;
    qbox.querySelectorAll("select[data-q]").forEach((s) => { s.value = qa[+s.dataset.q] || ""; });
    qbox.querySelectorAll("[data-qr]").forEach((m) => { const i = +m.dataset.qr; m.textContent = qok ? (qok[i] ? "✓ зөв" : "✗ буруу — графикаа дахин үз") : ""; m.style.color = qok && qok[i] ? "#15803d" : "#b91c1c"; });
  }
  function checkQ() {
    qok = QZ.map((q, i) => qa[i] !== "" && +qa[i] === q[2]); renderQ(); X.step(4);
    const k = qok.filter(Boolean).length; X.note(`Таамаглал: ${k}/${QZ.length} зөв`, k < QZ.length);
  }
  const pear = (pts) => { const n = pts.length; if (n < 3) return NaN; let sx = 0, sy = 0; for (const [a, b] of pts) { sx += a; sy += b; } const mx = sx / n, my = sy / n; let a2 = 0, b2 = 0, ab = 0;
    for (const [a, b] of pts) { a2 += (a - mx) ** 2; b2 += (b - my) ** 2; ab += (a - mx) * (b - my); } return ab / Math.sqrt(a2 * b2 || 1); };
  function summary() {
    const nq = qok ? qok.filter(Boolean).length : QZ.filter((q, i) => qa[i] !== "" && +qa[i] === q[2]).length;
    const c1 = seen.size >= 3, c2 = seenP.size >= 2, c3 = seenG.size >= 2, c4 = recd.length >= 5;
    const sc = Math.round(Math.min(15, seen.size * 5) + Math.min(15, seenP.size * 7.5) + Math.min(15, seenG.size * 7.5) + Math.min(15, recd.length * 3) + 40 * nq / QZ.length);
    const main = EL.filter((e) => e.f < 0 && e.r != null && e.ie != null && e.z <= 86 && (e.g <= 2 || e.g >= 13)), rr2 = pear(main.map((e) => [e.r, e.ie]));
    const ex = (z) => EL[z - 1], d3 = (a, b, k) => `${ex(a).s} ${nf(PR[k].f(ex(a)), PR[k].d)} → ${ex(b).s} ${nf(PR[k].f(ex(b)), PR[k].d)}`;
    const ck = (b) => (b ? "✓" : "✗");
    X.result(`<b>Үелэх системийн зүй тогтол — ${sc}/100</b><br>` +
      `${ck(c1)} Үзсэн үзүүлэлт: ${seen.size} (${[...seen].map((k) => esc(PR[k].s)).join(", ")}) · ${ck(c2)} графикт үе: ${seenP.size} · ${ck(c3)} бүлэг: ${seenG.size} · ${ck(c4)} бүртгэсэн элемент: ${recd.length}<br>` +
      `Таамаглал: <b>${nq}/${QZ.length}</b> зөв.<br>` +
      `<b>Тоон баталгаа (лавлах утга):</b> 3-р үе — r: ${d3(11, 17, "rad")} пм, I₁: ${d3(11, 18, "ie")} кЖ/моль, Z_eff: ${d3(11, 17, "zeff")}; ` +
      `1-р бүлэг — r: ${d3(3, 55, "rad")} пм, I₁: ${d3(3, 55, "ie")}; 17-р бүлэг — χ: ${d3(9, 53, "en")}. ` +
      `Гажилт: I₁(Be) = 900 > I₁(B) = 801, I₁(N) = 1402 > I₁(O) = 1314 кЖ/моль.<br>` +
      `Үндсэн бүлгийн ${main.length} элементэд r ба I₁-ийн корреляц <b>R = ${nf(rr2, 2)}</b> — радиус бага байх тусам гадна электрон цөмд хүчтэй татагдаж, иончлоход их энерги шаардана. ` +
      `Үеийн дагуу Z_eff өсөж давхаргын тоо тогтмол → радиус багасна; бүлгийн дагуу давхарга нэмэгдэж халхлалт өснө → радиус ихсэж металл шинж хүчтэй болно.`);
    X.step(5); return sc;
  }

  const I = {
    title: "Үелэх системийн зүй тогтол: радиус, иончлолын энерги, цахилгаан сөрөг чанар, металл шинж (3D)",
    goal: "3D үелэх системд <b>атомын радиус, 1-р иончлолын энерги, цахилгаан сөрөг чанар, металл шинж</b>-ийг баганын өндрөөр харуулж <b>үе ба бүлгийн дагуух зүй тогтол</b>, " +
      "гажилтыг графикаар илрүүлэх; <b>цөмийн үйлчлэх цэнэг Z<sub>eff</sub></b> ба электрон давхаргын тоогоор тайлбарлах.",
    kit: ["3D үелэх систем: 118 нүд, баганын өндөр = сонгосон үзүүлэлт", "Лавлах өгөгдөл: ковалент радиус (Кордеро, 2008), I₁, χ (Полинг), атомын масс (IUPAC)",
      "Электрон давхаргын (Борын) загвар, электрон бүтэц ба Слейтерийн дүрмийн тооцоолуур", "График: үе ба бүлгийн муруй (4 хүртэл давхарлана)", "Хэмжилтийн хүснэгт (CSV)"],
    theory: "<p><b>Үелэх хууль:</b> элементийн шинж чанар цөмийн цэнэг Z-ээс үелэн хамаарна. Нэг үеийн элементүүд ижил тооны электрон давхаргатай, нэг бүлгийнх ижил тооны " +
      "гадна (валент) электронтой. Электрон бүтэц Маделунгийн (n + l) дүрмээр дүүрнэ; Cr, Cu, Mo, Ag, Pd, Au г.м. үл хамаарах тохиолдол (хагас/бүрэн дүүрсэн d-дэд давхарга тогтвортой).</p>" +
      "<p><b>Цөмийн үйлчлэх цэнэг:</b> Z<sub>eff</sub> = Z − S. Слейтерийн дүрэм: ижил (ns, np) бүлгийн электрон бүр 0.35 (1s — 0.30), (n−1) давхаргынх 0.85, түүнээс доош 1.00 халхална. " +
      "Үеийн дагуу Z нэмэгдэхэд дотоод халхлалт бараг өөрчлөгдөхгүй тул Z<sub>eff</sub> өсөж <b>радиус багасна, I₁ ба χ ихсэнэ, металл шинж суларна</b>. " +
      "Бүлгийн дагуу шинэ давхарга нэмэгдэж гадна электрон цөмөөс холдоно → <b>радиус ихсэж, I₁ ба χ буурч, металл шинж хүчтэй болно</b>.</p>" +
      "<p><b>Гажилт:</b> I₁(Be) &gt; I₁(B) — 2p электрон 2s-ээс өндөр энергитэй, илүү халхлагдсан; I₁(N) &gt; I₁(O) — O-ийн 2p⁴-д хосолсон электронуудын түлхэлт. " +
      "Идэвхгүй хийн ковалент радиус тооцооны утга тул шууд харьцуулахад болгоомжтой.</p>" +
      "<p>Радиус, I₁, χ, масс — стандарт хүснэгтийн (лавлах) утга. Металл шинжийн индекс = 100·(3.98 − χ)/3.28 — <b>сургалтын индекс</b>. " +
      "Z ≥ 104 элементийн шинж туршилтаар тогтоогдоогүй (зөвхөн тооцоо) тул «өгөгдөлгүй» гэж харуулна.</p>",
    safety: "Энэ туршилт лавлах өгөгдлийн шинжилгээ — бодистой ажиллахгүй. Бодит лабораторид үелэх системийн хандлагаар идэвхийг урьдчилан тооцно: шүлтлэг металл (Na, K) " +
      "устай хүчтэй урвалд орж устөрөгч ялгаруулдаг тул керосинд хадгалж, хямсаагаар жижиг хэсгээр авна; галоген (Cl₂, Br₂) хортой — зөвхөн татах шүүгээнд; " +
      "Tc, Pm болон Z ≥ 84 элемент цацраг идэвхт — зөвхөн тусгай зөвшөөрөлтэй лабораторид. Хамгаалах шил, бээлий заавал.",
    steps: ["Үзүүлэлтийг сонгож 3D баганын өндрийг ажигла (дор хаяж 3 үзүүлэлт)", "Нэг үеийг (жишээ нь 3-р үе) графикт нэмж зүүнээс баруун тийш өөрчлөлтийг тэмдэглэ",
      "Нэг бүлгийг (жишээ нь 1 эсвэл 17) графикт нэмж дээрээс доош өөрчлөлтийг тэмдэглэ", "Нүдийг дарж (эсвэл Z гулсуураар) электрон давхарга, Z_eff-ийг үзээд хүснэгтэд бүртгэ (≥ 5)",
      "Таамаглалын асуултад хариулж шалга", "Дүгнэлт гарга"],
    params: [
      { k: "prop", n: "Баганын үзүүлэлт", opts: PK.map((k) => [k, PR[k].n]), v: "rad" },
      { k: "z", n: "Элемент (Z)", min: 1, max: 118, step: 1, v: 11, fmt: (z) => { const e = EL[clamp(Math.round(z), 1, 118) - 1]; return `${e.z} · ${e.s}`; } },
      { k: "per", n: "Үе", min: 1, max: 7, step: 1, v: 3 },
      { k: "grp", n: "Бүлэг", min: 1, max: 18, step: 1, v: 1 },
      { k: "colr", n: "Баганын өнгө", opts: [["cat", "Элементийн ангиллаар"], ["val", "Утгаар (хөх → улаан)"]], v: "cat" },
    ],
    actions: [{ k: "addP", n: "Үеийг графикт нэмэх", icon: "plus" }, { k: "addG", n: "Бүлгийг графикт нэмэх", icon: "plus" },
      { k: "rec", n: "Элементийг бүртгэх", icon: "rec" }, { k: "clr", n: "Графикийг цэвэрлэх", icon: "minus" }, { k: "chk", n: "Дүгнэлт", icon: "check", pri: true }],
    chart: { x: "Бүлэг (үеийн дагуу →)", y: "r, пм", type: "both", series: [{ n: "" }], xr: [1, 18] },
    cols: ["Z", "Элемент", "Үе", "Бүлэг", "r, пм", "I₁, кЖ/моль", "χ", "Z_eff", "Электрон бүтэц"],
    view: { pos: [-0.25, 17.0, 8.3], target: [-0.25, 0.3, -0.4] },
    reset() {
      traces = []; seen = new Set([P.prop]); seenP = new Set(); seenG = new Set(); recd = []; qa = ["", "", "", "", "", ""]; qok = null; focus = null;
      X.clearRows(); X.result(null); buildQ(); heights(); onZ(); setChart();
    },
    onParam(k) {
      if (k === "prop") { seen.add(P.prop); heights(); setChart(); if (seen.size >= 3) X.step(0); }
      else if (k === "z") onZ();
      else if (k === "per") { focus = ["p", +P.per]; paint3(); }
      else if (k === "grp") { focus = ["g", +P.grp]; paint3(); }
      else if (k === "colr") paint3();
    },
    onAction(k) {
      if (k === "addP") { addTrace("p", +P.per); X.step(1); }
      else if (k === "addG") { addTrace("g", +P.grp); X.step(2); }
      else if (k === "rec") { const e = curE(); if (recd.includes(e.z)) { X.note(`${e.s} аль хэдийн бүртгэгдсэн`); return; } if (recd.length >= 118) return; recd.push(e.z); rowFor(e); if (recd.length >= 5) X.step(3); }
      else if (k === "clr") { traces = []; focus = null; paint3(); setChart(); }
      else if (k === "chk") summary();
    },
    tick(dt, t) {
      dt = clamp(fin(dt), 0, 0.05);
      if (anim) { let mv = false;
        for (let i = 0; i < 118; i++) { const d = ht[i] - hc[i]; if (Math.abs(d) > 1e-4) { hc[i] += d * Math.min(1, dt * 6); mv = true; } else hc[i] = ht[i];
          const e = EL[i]; put(bars, i, cxE(e), 0.012, czE(e) - RD * 0.2, CW * 0.78, Math.max(0.01, hc[i]), RD * 0.36); prox[i].scale.y = hc[i] + 0.04; }
        U(bars); anim = mv; }
      const e = curE(), h = hc[e.z - 1]; pin.position.set(cxE(e), h + 0.32 + 0.06 * Math.sin(fin(t) * 4), czE(e) - RD * 0.2);
      vpos[0] = cxE(e); vpos[1] = h + 0.62; vpos[2] = czE(e) - RD * 0.2;
      const vs = `${e.s}: ${vfmt(e)}`; if (vs !== vlast) { vlast = vs; vlab.set(vs); } // DOM-ийг зөвхөн текст өөрчлөгдөхөд шинэчилнэ
      let idx = 0; const tt = fin(t);
      shells.forEach((k, n) => { const R = 0.2 + 0.155 * (n + 1), w = 1.4 / (n + 1), er = 0.042 / Math.max(0.7, ascale);
        for (let j = 0; j < k; j++) { const a = TAU * j / k + tt * w + n * 0.7; put(elIM, idx++, R * Math.cos(a), R * Math.sin(a), 0, er, er, er); } });
      if (nTot) U(elIM);
    },
    read() {
      const e = curE(), sh = e.cf.sh.filter((k) => k > 0);
      return [["Элемент", `${e.z} ${e.s} — ${e.n}`], ["Байрлал", posTxt(e)], ["Ангилал", CATS[e.cat][0]], ["Электрон бүтэц", e.cf.str],
        ["Давхаргын тоо / гадна давхаргын электрон", `${sh.length} / ${sh[sh.length - 1] ?? 0}`], ["Ковалент радиус r", e.r != null ? String(e.r) : "—", "пм"],
        ["I₁", e.ie != null ? String(e.ie) : "—", "кЖ/моль"], ["χ (Полинг)", e.en != null ? nf(e.en, 2) : "—"], ["Z_eff (Слейтер)", nf(e.zeff, 2)], ["Атомын масс", e.ms], ["Бүртгэсэн", `${recd.length}`, "элемент"]];
    },
    busy: () => false,
    snap: () => ({ pv: [...seen], tr: traces.map((q) => q.slice()), sp: [...seenP], sg: [...seenG], rec: recd.slice(), qa: qa.slice(), qok: qok ? qok.map((b) => (b ? 1 : 0)) : null, fo: focus ? focus.slice() : null }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seen = new Set(arr(s.pv, 5).filter((k) => PK.includes(k))); seen.add(P.prop);
      const tr = arr(s.tr, 4).filter((q) => Array.isArray(q) && (q[0] === "p" || q[0] === "g")).map((q) => [q[0], int(q[1], 1, q[0] === "p" ? 7 : 18, 1)]);
      traces = tr.filter((q) => q[0] === (tr[0] || [])[0]);
      seenP = new Set(arr(s.sp, 7).map((n) => int(n, 1, 7, 1))); seenG = new Set(arr(s.sg, 18).map((n) => int(n, 1, 18, 1)));
      recd = [...new Set(arr(s.rec, 118).map((z) => int(z, 1, 118, 1)))];
      qa = [0, 1, 2, 3, 4, 5].map((i) => oneOf(String(arr(s.qa, 6)[i] ?? ""), ["", "0", "1", "2"], ""));
      qok = Array.isArray(s.qok) && s.qok.length === QZ.length ? s.qok.map((b) => b === 1 || b === true) : null;
      focus = Array.isArray(s.fo) && (s.fo[0] === "p" || s.fo[0] === "g") ? [s.fo[0], int(s.fo[1], 1, s.fo[0] === "p" ? 7 : 18, 1)] : null;
      renderQ(); heights(); onZ(); setChart();
    },
    dispose() {},
  };
  return I;
};

L.sim("cin", (X, mode, sub) => (M[mode] || M.elem)(X, sub));
})();
