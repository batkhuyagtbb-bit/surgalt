/* surgalt.mn — мэргэжлийн лабораторийн «задлах · хэмжих · угсрах» тоглоомын kit (window.SGProAsm), v2.
   SGPro (lab-pro.js, three r187) үзүүлэгч дээр ажиллана; lab.js-ийн ачаалах гинж: p3d → prok → pasm → (prw, prm …).
   Хөдөлгүүр (lab-sim-*.js) ажлын байр (scope) бүрийн эд анги, ажилбар, хамаарал, хэмжилтийг өгөхөд тоглоомын бүх логикийг kit
   хийнэ: задралын харагдац, задлах/угсрах дасгал, чирж соронз мэт суулгах, тунгалаг байр (ghost), дараалал шалгах (саадыг нэрлэж
   X.note, алдаа +1), хэмжилтийн карт (Тэнцсэн / Засварлах / Солих), «Тэнцсэн / Засварт / Гологдол» бүс, протокол (X.row), нормын
   ашиглалтын график (X.bars), дефектийн акт ба од (X.result), HUD, snap/load, selftest. Санамсаргүй тоо — зөвхөн seed-тэй hash.

   ─── API (техникийн удирдагчийн §2, гарын үсэг тогтмол) ─────────────────────────────────────────────────────
   const A = SGProAsm.create(V, X, { scopes: [{ k, n, parts: [P…], area?, dir?, make?, views?, y? }], seed, title,
                                     level: "ДР", defectRate: 0.25, minDefects: 2, intro?, gap?, views?, onChange(ev) })
     scope.k   /^[A-Za-z][A-Za-z0-9_]{0,7}$/ (A, B, D1 …); n — «Ажлын байр»-ын нэр
     scope.area {x:[a,b], z:[a,b]} — шалан дээрх тавиурын талбай (эгнээ x-ийн дагуу, z[0]-оос z[1] рүү); анхдагч — загварын урд (+z)
     scope.dir  камерын чиглэл (зорилтоос камер руу); scope.views [{k, n, dir, c, h, m}] — харагдацууд (хайрцгаар), kit «Талбай»-г нэмнэ
     scope.make(g) → { [partKey]: Object3D } — геометрийг залхуу барих (ажлын байрыг анх сонгоход нэг удаа); g — ажлын байрын Group
     scope.y    шалны өндөр (анхдагч 0)
   P = { k,                    /^[a-z][a-z0-9_]{0,15}$/
         n, ru, info,          нэр (монгол), орос нэр, тайлбар (үүрэг, материал, гол хэмжээ, түгээмэл гэмтэл; ≤220)
         obj, dir,             THREE.Object3D (угсарсан байрлалдаа; эсвэл make-ээр), задралын шилжилт [x,y,z] (эцгийн координатаар, м)
         dep: [k…],            УГСРАХ нөхцөл (өмнө нь суусан байх); задлах нь урвуу: суусан хэн ч dep-дээ заагаагүй бол салгана
         sdep?: [k…],          зөвхөн задлах дараалал өөр үед (энэ эд анги суусан бол sdep доторхыг салгахыг хориглоно)
         cls?,                 ×N ижил анги — ангийн аль ч чөлөөт, dep хангагдсан суудалд тавина (obj-ууд солигдоно)
         of?: "unitKey",       дэд угсралт (нэг түвшин): эцэг САЛСАН үед л хүүг салгана/суулгана; эцгийг суулгахад бүх хүү суусан; хүү = эцгийн obj-ийн child
         op?: true, nb?, run?(t), lift?: { partKey: [dx,dy,dz] }
                               ажилбар (эд анги биш): n — задлахын нэр, nb — угсрахын нэр; run(t) t∈[0,1] — 0 угсарсан, 1 хийгдсэн байдал;
                               lift — хийгдэхэд суусан эд ангийг (эсвэл fixed-ийг) шилжүүлнэ (жишээ нь дам нурууг өргөх); obj өгвөл дарах цэг
         fixed?, crit?,        fixed — салдаггүй суурь (дарахад хэмжилтийн карт); crit — аюулгүй байдлын эд анги (буруу «Тэнцсэн» → ≤1 од)
         tool?: "…" | { s, b }, fit?: "…",   багаж (задлах / угсрах), угсралтын шаардлага (момент, халаах …)
         checks?: [{ k, n, u, nom, ok: [a, b], fix?: [a, b], kind?: "num"|"go"|"ndt", tool, on?: "strip"|"build", ref?, model?, d?, gen?(rng, zone), side?, txt?,
                     min?, max?, fixModel?, fixN?, repN? }],
                               ok — норм (null = нээлттэй тал); fix — засварлаж болох муж (ok-ийг агуулна); go — шаблон (1 тэнцэнэ), ndt — НК (0 ан цавгүй);
                               on — хэзээ хэмжих (strip: салгасны дараа / fixed-ийг дарахад; build: суулгасны дараа / бүрэн угсарсны дараа fixed);
                               ref — баримт бичиг; model:true — «*сургалтын загвар»; side −1|0|1 — элэгдлийн чиглэл (−1 доош, 1 дээш; тэр талд
                               зай үлдээгүй бол эсрэг тал); txt — go/ndt-ийн [сайн, муу] бичвэр; min/max — физик хязгаар (анхдагч: ok/fix-ийн доод
                               хязгаарууд ≥ 0 бол min 0, max хязгааргүй) — үүсгэсэн утга гарахгүй; fixModel:true — засварын хязгаар нь сургалтын загвар;
                               fixN/repN (шалгалтын) — тэр шалгалт нормоос гарсан үеийн шийдвэрийн нэр, эд ангийн fixN/repN-ээс давуу
         rule?(vals) → "ok"|"fix"|"rep" (задлах хэмжилтийн үнэн шийдвэр, vals = {checkKey: утга}), fixN?, repN? (товчны нэр) }
   → A = { mode ("view"|"strip"|"build"), done, ex, scope, pending, keys, isIn(k), use(k), explode(t), explodeTo(t, sec), start(m, { keep }), stop(), reset(),
           select(k), act(), decide("ok"|"fix"|"rep"), hint(), params(), actions(), onParam(k, v) → bool, onAction(k, down) → bool,
           read(), busy(), snap(), load(s), tick(dt), dispose(), state(k) → { st, vals, truth }, score(),
           cols, chart, views(), group(k), obj(k), box("model"|"area"|partKey) → {c, h}, frame(k, sec) }
   SGProAsm.selftest(def) → [алдаа…]   (?labdev үед create() өөрөө дуудаж console.error-оор гаргана)
   SGProAsm.fit(V, dir, c, h, margin) → { pos, target }
   st: 0 суусан · 1 салсан, шийдвэр хүлээж буй · 2 тэнцсэн · 3 засварласан · 4 сольсон   (fixed: 0 хэмжээгүй, 2–4 шийдвэр)
   snap: { v: 1, m, sc, x, sd, d, e, h, fa, fc, w, n, t, q, f, s: { <scope>: "0123…" } }   q — нээлттэй картын индекс; f — сонгосон эд анги
         (load нь өөрийн сонголтыг дарахгүй, сонголтгүй үед л авна); ≤2 KB
   Дасгал эхэлсэн ажлын байрт (x) бэхлэгдэнэ: өөр ажлын байр зөвхөн үзэх (A.mode "view", done false), тэнд дасгал эхлүүлбэл өмнөх нь цуцлагдана;
   stop() бүх ажлын байрыг угсарсан болгоно.
   params: a_sc «Ажлын байр» (2+ үед), a_ex «Задралын зэрэг», a_part «Эд анги сонгох» (бүх ажлын байр, утга "scope.part")
   actions: a_explode, a_assemble, a_strip, a_build, a_act «Сонгосныг салгах/суулгах», a_hint «Туслалцаа», a_ok, a_fix, a_rep
   onChange ev.type: scope · mode · explode · select · remove · place · verdict · error · hint · done · pick (эд анги биш биет, ev.obj) · sync
   Kit V.pick, V.drag, V.hud, (views:false биш бол) V.views-ыг эзэмшинэ.
   ─────────────────────────────────────────────────────────────────────────────────────────────────────────── */
(() => {
"use strict";
if (window.SGProAsm) return;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const sstep = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const fin = (v, d = 0) => { v = +v; return Number.isFinite(v) ? v : d; };
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const mix = (...xs) => { let h = 0x811c9dc5; for (const x of xs) { h = Math.imul(h ^ (x >>> 0), 0x01000193) >>> 0; h ^= h >>> 15; } return h >>> 0 || 1; };
const hs = (s) => { s = String(s); let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h >>> 0; };
const fmtT = (s) => { s = Math.max(0, Math.floor(fin(s))); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
const round = (v, d) => { const k = 10 ** d; return Math.round(v * k) / k; };
const v3 = (a, d = [0, 0, 0]) => (Array.isArray(a) && a.length >= 3 && a.slice(0, 3).every((x) => x !== null && x !== "" && Number.isFinite(+x)) ? [+a[0], +a[1], +a[2]] : d);
const KRE = /^[a-z][a-z0-9_]{0,15}$/, SRE = /^[A-Za-z][A-Za-z0-9_]{0,7}$/;
const VERD = ["Тэнцсэн", "Засварлах", "Солих"], VK = ["ok", "fix", "rep"], ZN = ["Тэнцсэн", "Засварт", "Гологдол"], ZC = ["#16a34a", "#d97706", "#dc2626"];
// угсрах дасгалд: «Засварлах» шийдвэртэй эд анги засварлагдаад, «Солих»-ын оронд шинэ эд анги тавиураас ирнэ
const ZB = ["Тэнцсэн", "Засварласан", "Шинэ эд анги"], ZBC = ["#16a34a", "#d97706", "#2563eb"];
const STAR = (n) => "★".repeat(n) + "☆".repeat(3 - n);
const LABDEV = (() => { try { return window.SGLabDev === true || /[?&]labdev(=|&|$)/.test(location.search); } catch { return false; } })();

/* ===================== тодорхойлолт ===================== */
function normCheck(c, where, errs) {
  if (!c || typeof c !== "object") { errs.push(`${where}: хэмжилтийн тодорхойлолт буруу`); return null; }
  const k = String(c.k ?? ""), w = `${where}.${k}`;
  if (!KRE.test(k)) errs.push(`${w}: хэмжилтийн түлхүүр буруу`);
  const kind = c.kind === "go" || c.kind === "ndt" ? c.kind : "num";
  const o = { k, n: String(c.n || k), u: String(c.u || ""), kind, tool: String(c.tool || ""), on: c.on === "build" ? "build" : "strip",
    ref: String(c.ref || ""), model: !!c.model, gen: typeof c.gen === "function" ? c.gen : null, fixN: String(c.fixN || "").slice(0, 80), repN: String(c.repN || "").slice(0, 80),
    txt: Array.isArray(c.txt) && c.txt.length >= 2 ? [String(c.txt[0]), String(c.txt[1])] : kind === "go" ? ["Тэнцэнэ", "Тэнцэхгүй"] : ["Ан цавгүй", "Ан цав илэрсэн"] };
  if (!c.n) errs.push(`${w}: n хоосон`);
  if (!o.ref && !o.model) errs.push(`${w}: ref эсвэл model:true заавал`);
  if (kind !== "num") { const g = kind === "go" ? 1 : 0; return Object.assign(o, { ok: [g, g], fix: null, fixable: !!c.fix, nom: g, d: 0, side: 0, open: [false, false], lo: g, hi: g, min: 0, max: 1, fixModel: false }); }
  const okA = Array.isArray(c.ok) ? c.ok : [];
  let a = okA[0] == null || okA[0] === "" ? -Infinity : +okA[0], b = okA[1] == null || okA[1] === "" ? Infinity : +okA[1];
  if (Number.isNaN(a) || Number.isNaN(b) || (!Number.isFinite(a) && !Number.isFinite(b))) { errs.push(`${w}: ok муж буруу`); a = 0; b = 1; }
  if (a > b) [a, b] = [b, a];
  let fx = null;
  if (Array.isArray(c.fix)) {
    let fa = c.fix[0] == null || c.fix[0] === "" ? -Infinity : +c.fix[0], fb = c.fix[1] == null || c.fix[1] === "" ? Infinity : +c.fix[1];
    if (Number.isNaN(fa) || Number.isNaN(fb)) errs.push(`${w}: fix муж буруу`);
    else { if (fa > fb) [fa, fb] = [fb, fa]; if (fa > a || fb < b) { errs.push(`${w}: fix муж ok-ийг агуулах ёстой`); fa = Math.min(fa, a); fb = Math.max(fb, b); } if (fa < a || fb > b) fx = [fa, fb]; }
  }
  let nom = c.nom == null || c.nom === "" || !Number.isFinite(+c.nom) ? NaN : +c.nom;
  let lo = a, hi = b; // үүсгэх (генераци) хүрээ — нээлттэй талыг nom-оор хаана
  if (!Number.isFinite(lo)) lo = Number.isFinite(nom) && nom < hi ? nom : hi - Math.max(1, Math.abs(hi) * 0.3);
  if (!Number.isFinite(hi)) hi = Number.isFinite(nom) && nom > lo ? nom : lo + Math.max(1, Math.abs(lo) * 0.3);
  if (!Number.isFinite(nom)) nom = (lo + hi) / 2;
  nom = clamp(nom, lo, hi);
  const span = hi - lo;
  const d = Number.isInteger(c.d) ? clamp(c.d, 0, 4) : span >= 20 ? 0 : span >= 2 ? 1 : span >= 0.2 ? 2 : 3;
  const side = c.side === -1 || c.side === 0 || c.side === 1 ? c.side : !Number.isFinite(a) ? 1 : !Number.isFinite(b) ? -1 : nom - lo <= span * 0.2 ? 1 : hi - nom <= span * 0.2 ? -1 : 0;
  // физик хязгаар: min/max (анхдагч — доод хязгаарууд бүгд ≥ 0 бол min = 0; max — хязгааргүй)
  const lows = [a, fx ? fx[0] : a].filter(Number.isFinite), highs = [b, fx ? fx[1] : b].filter(Number.isFinite);
  const num = (x) => (x != null && x !== "" && Number.isFinite(+x) ? +x : NaN);
  let pmin = num(c.min), pmax = num(c.max);
  if (Number.isNaN(pmin)) pmin = lows.length && lows.every((x) => x >= 0) ? 0 : -Infinity;
  if (Number.isNaN(pmax)) pmax = Infinity;
  if (lows.some((x) => x < pmin)) { errs.push(`${w}: min (${pmin}) ok/fix-ийн доод хязгаараас их`); pmin = Math.min(...lows); }
  if (highs.some((x) => x > pmax)) { errs.push(`${w}: max (${pmax}) ok/fix-ийн дээд хязгаараас бага`); pmax = Math.max(...highs); }
  if (nom < pmin || nom > pmax) errs.push(`${w}: nom физик хязгаараас (min/max) гадна`);
  return Object.assign(o, { ok: [a, b], fix: fx, fixable: !!fx, nom, d, side, open: [!Number.isFinite(a), !Number.isFinite(b)], lo, hi, min: pmin, max: pmax, fixModel: !!c.fixModel });
}
// бүс: 0 — норм дотор, 1 — засварлаж болох, 2 — солих
function zoneOf(c, v) {
  if (c.kind !== "num") return v === c.ok[0] ? 0 : c.fixable ? 1 : 2;
  if (!Number.isFinite(v)) return 2;
  if (v >= c.ok[0] - 1e-9 && v <= c.ok[1] + 1e-9) return 0;
  if (c.fix && v >= c.fix[0] - 1e-9 && v <= c.fix[1] + 1e-9) return 1;
  return 2;
}
function genVal(c, z, R) {
  if (c.gen) { let v = NaN; try { v = +c.gen(R, VK[z]); } catch { v = NaN; } if (Number.isFinite(v)) return c.kind === "num" ? clamp(round(v, c.d), c.min, c.max) : v ? 1 : 0; }
  if (c.kind !== "num") return z === 0 ? c.ok[0] : 1 - c.ok[0];
  const st = 10 ** -c.d, span = Math.max(c.hi - c.lo, st * 4);
  let s = c.side || (R() < 0.5 ? -1 : 1), v;
  if (z === 0) {
    if (Math.abs((s < 0 ? c.lo : c.hi) - c.nom) < st) s = -s;
    const L = s < 0 ? c.lo : c.hi; v = clamp(round(c.nom + (L - c.nom) * (0.06 + 0.84 * R()), c.d), c.lo, c.hi);
  } else {
    const room = (x, L) => (x < 0 ? L - c.min : c.max - L); // L хязгаараас физик хязгаар (min/max) хүртэлх зай
    const fs = c.fix ? [-1, 1].filter((x) => (x < 0 ? c.fix[0] < c.ok[0] : c.fix[1] > c.ok[1])) : [];
    if (z === 1 && fs.length) {
      if (!fs.includes(s)) s = fs[0];
      const A = s < 0 ? c.ok[0] : c.ok[1], Bf = s < 0 ? c.fix[0] : c.fix[1], B = clamp(Number.isFinite(Bf) ? Bf : A + s * span * 0.5, c.min, c.max);
      v = round(A + (B - A) * (0.12 + 0.76 * R()), c.d);
    } else {
      // «Солих» бүс: хязгаараас цааш, гэхдээ min/max дотор; тэр талд зай үлдээгүй бол эсрэг тал руу
      const lim = (x) => (x < 0 ? (c.fix ? c.fix[0] : c.ok[0]) : c.fix ? c.fix[1] : c.ok[1]);
      const can = (x) => Number.isFinite(lim(x)) && room(x, lim(x)) >= st;
      if (!can(s) && can(-s)) s = -s; else if (!Number.isFinite(lim(s))) s = -s;
      let dd = st + span * (0.04 + 0.22 * R()); const rm = room(s, lim(s));
      if (Number.isFinite(rm) && dd > rm) dd = Math.max(st, rm * 0.6);
      v = round(lim(s) + s * dd, c.d);
    }
  }
  // бүсийг дугуйрлын дараа баталгаажуулна (зорилтот бүс рүү алхамаар түлхэнэ), физик хязгаарт барина
  for (let i = 0; i < 6 && zoneOf(c, v) !== z && z; i++) v = round(v + s * st, c.d);
  return c.kind === "num" ? clamp(v, c.min, c.max) : v;
}
// Ажлын байрын бүх хэмжилт: утга = hash(seed, scope, part, check)-ийн цэвэр функц; гүйлт бүрд ≥ minDefects дефект
function genScope(S, seed, rate, minD) {
  const out = S.parts.map((R) => R.checks.map(() => ({ v: 0, z: 0 }))), list = [];
  S.parts.forEach((R, pi) => R.checks.forEach((c, ci) => {
    const r = rng(mix(seed, hs(S.k), hs(R.k), hs(c.k)));
    let z = 0; if (r() < rate) z = c.fixable && r() < 0.6 ? 1 : 2;
    list.push({ pi, ci, c, z, r });
  }));
  // үе шат (задлах / угсрах) бүрд гэмтэлтэй эд анги: ≥ min(minD, n−1) ба ≤ max(тэр, ⌊n/2⌋) — дор хаяж нэг нь тэнцэнэ
  for (const ph of ["strip", "build"]) {
    const ps = S.parts.filter((R) => R.checks.some((c) => c.on === ph)), n = ps.length; if (!n) continue;
    const lo = Math.min(minD, n - 1), hi = Math.max(lo, Math.floor(n / 2));
    const of = (R) => list.filter((x) => x.pi === R.i && x.c.on === ph), hv = (R, salt) => mix(seed, hs(S.k), salt, hs(R.k), hs(ph));
    const bad = ps.filter((R) => of(R).some((x) => x.z));
    if (bad.length > hi) for (const [, R] of bad.map((R) => [hv(R, 0xc1ea), R]).sort((p, q) => p[0] - q[0]).slice(0, bad.length - hi)) for (const x of of(R)) x.z = 0;
    else if (bad.length < lo) for (const [h, R] of ps.filter((R) => !bad.includes(R)).map((R) => [hv(R, 0xdef), R]).sort((p, q) => p[0] - q[0]).slice(0, lo - bad.length)) {
      const xs = of(R), x = xs[h % xs.length]; x.z = x.c.fixable && (h >>> 5) % 10 < 6 ? 1 : 2;
    }
  }
  for (const x of list) { const v = genVal(x.c, x.z, x.r); out[x.pi][x.ci] = { v, z: zoneOf(x.c, v) }; }
  return out;
}
// үе шат бүрийн гэмтэлтэй эд ангийн тоо (selftest)
function defectsBy(S, vals) {
  const o = {};
  for (const ph of ["strip", "build"]) { const ps = S.parts.filter((R) => R.checks.some((c) => c.on === ph)); o[ph] = { n: ps.length, bad: ps.filter((R) => R.checks.some((c, ci) => c.on === ph && vals[R.i][ci].z)).length }; }
  return o;
}
const arrK = (a) => (Array.isArray(a) ? a : a == null || a === "" ? [] : [a]).map(String);
function normPart(p, where, errs) {
  if (!p || typeof p !== "object") { errs.push(`${where}: эд анги буруу`); return null; }
  const k = String(p.k ?? ""), w = `${where}.${k}`;
  if (!KRE.test(k)) errs.push(`${w}: түлхүүр буруу (/^[a-z][a-z0-9_]{0,15}$/)`);
  const op = !!p.op, tool = p.tool && typeof p.tool === "object" ? { s: String(p.tool.s || ""), b: String(p.tool.b || "") } : { s: String(p.tool || ""), b: String(p.tool || "") };
  const R = { k, i: -1, n: String(p.n || k), nn: "", ru: String(p.ru || ""), info: String(p.info || ""), src: p.obj && p.obj.isObject3D ? p.obj : null,
    dir: v3(p.dir), depK: arrK(p.dep), sdepK: Array.isArray(p.sdep) ? arrK(p.sdep) : null, cls: p.cls ? String(p.cls) : "", ofK: p.of ? String(p.of) : "",
    op, nb: String(p.nb || p.n || k), run: typeof p.run === "function" ? p.run : null,
    liftK: p.lift && typeof p.lift === "object" ? Object.keys(p.lift).map((kk) => [kk, v3(p.lift[kk])]) : [],
    fixed: !!p.fixed && !op, crit: !!p.crit, tool, fit: String(p.fit || ""), checks: [], rule: typeof p.rule === "function" ? p.rule : null,
    fixN: String(p.fixN || ""), repN: String(p.repN || ""), slot: Array.isArray(p.slot) ? v3(p.slot, null) : null,
    dep: [], sdep: null, of: -1, kids: [], lift: [], lvl: 0, cs: 0, cb: 0 };
  if (!p.n) errs.push(`${w}: n хоосон`);
  if (!R.info) errs.push(`${w}: info хоосон`);
  if (R.info.length > 220) errs.push(`${w}: info 220 тэмдэгтээс урт (${R.info.length})`);
  if (!R.ru && !op) errs.push(`${w}: ru (орос нэр) хоосон`);
  const seen = new Set();
  for (const c of Array.isArray(p.checks) ? p.checks : []) { const o = normCheck(c, w, errs); if (!o) continue; if (seen.has(o.k)) { errs.push(`${w}.${o.k}: давхардсан хэмжилт`); continue; } seen.add(o.k); R.checks.push(o); }
  R.cs = R.checks.filter((c) => c.on === "strip").length; R.cb = R.checks.length - R.cs;
  return R;
}
function normArea(a) {
  if (!a || !Array.isArray(a.x) || !Array.isArray(a.z)) return null;
  const x0 = +a.x[0], x1 = +a.x[1], z0 = +a.z[0], z1 = +a.z[1];
  if (![x0, x1, z0, z1].every(Number.isFinite)) return null;
  return { x: [Math.min(x0, x1), Math.max(x0, x1)], z: [z0, z1] };
}
function normDef(def, errs) {
  def = def && typeof def === "object" ? def : {};
  const D = { title: String(def.title || "Задлах ба угсрах"), level: String(def.level || ""), intro: String(def.intro || ""),
    rate: clamp(fin(def.defectRate, 0.25), 0, 1), minD: clamp(Math.floor(fin(def.minDefects, 2)), 0, 40),
    seed: clamp(Math.floor(fin(def.seed, 1)), 1, 2147483646), scopes: [] };
  const raw = Array.isArray(def.scopes) ? def.scopes : Array.isArray(def.parts) ? [{ k: "A", n: D.title, parts: def.parts, area: def.area, dir: def.dir }] : [];
  if (!raw.length) errs.push("scopes хоосон");
  const seenS = new Set();
  for (const s0 of raw) {
    if (!s0 || typeof s0 !== "object") { errs.push("ажлын байрын тодорхойлолт буруу"); continue; }
    const k = String(s0.k ?? "");
    if (!SRE.test(k) || seenS.has(k)) { errs.push(`ажлын байр «${k}»: түлхүүр буруу эсвэл давхардсан`); continue; }
    seenS.add(k);
    const S = { k, n: String(s0.n || k), i: D.scopes.length, area: normArea(s0.area), dir: v3(s0.dir, [0.62, 0.5, 1]), make: typeof s0.make === "function" ? s0.make : null,
      views: Array.isArray(s0.views) ? s0.views.filter((v) => v && v.k != null) : null, y: fin(s0.y, fin(def.groundY, 0)), parts: [], byK: new Map(), maxL: 0 };
    for (const p of Array.isArray(s0.parts) ? s0.parts : []) {
      const R = normPart(p, k, errs); if (!R) continue;
      if (S.byK.has(R.k)) { errs.push(`${k}.${R.k}: давхардсан түлхүүр`); continue; }
      R.i = S.parts.length; S.parts.push(R); S.byK.set(R.k, R);
    }
    if (!S.parts.length) errs.push(`${k}: эд ангигүй`);
    for (const R of S.parts) {
      const ref = (kk, what) => { const Q = S.byK.get(kk); if (!Q) { errs.push(`${k}.${R.k}: ${what} «${kk}» олдсонгүй`); return -1; } if (Q === R) { errs.push(`${k}.${R.k}: ${what} өөрийгөө заасан`); return -1; } return Q.i; };
      R.dep = [...new Set(R.depK)].map((kk) => ref(kk, "dep")).filter((i) => i >= 0);
      R.sdep = R.sdepK ? [...new Set(R.sdepK)].map((kk) => ref(kk, "sdep")).filter((i) => i >= 0) : null;
      R.of = R.ofK ? ref(R.ofK, "of") : -1;
      R.lift = R.liftK.map(([kk, v]) => [ref(kk, "lift"), v]).filter(([i]) => i >= 0);
      if (R.lift.length && !R.op) errs.push(`${k}.${R.k}: lift зөвхөн ажилбарт`);
    }
    for (const R of S.parts) {
      R.kids = S.parts.filter((Q) => Q.of === R.i).map((Q) => Q.i);
      if (R.of >= 0) { const U = S.parts[R.of]; if (U.of >= 0 || U.op || U.fixed) errs.push(`${k}.${R.k}: of — зөвхөн нэг түвшин, энгийн эд анги руу`); if (R.op || R.fixed) errs.push(`${k}.${R.k}: ажилбар/суурь of-той байж болохгүй`); }
      if (R.cls) for (const Q of S.parts) if (Q !== R && Q.cls === R.cls && (Q.of !== R.of || Q.op || Q.fixed || R.op || R.fixed)) { errs.push(`${k}.${R.k}: cls «${R.cls}» доторх эд ангиуд ижил төрлийн байх ёстой`); break; }
      if (R.fixed && (R.dep.length || R.sdep)) errs.push(`${k}.${R.k}: суурь (fixed) dep-гүй байна`);
      const sameN = S.parts.filter((Q) => Q.n === R.n);
      R.nn = sameN.length > 1 ? `${R.n} №${sameN.indexOf(R) + 1}` : R.n;
    }
    // мөчлөг: угсрах (dep) ба задлах (sdep || dep) граф
    for (const [nm, get] of [["dep", (R) => R.dep], ["sdep", (R) => R.sdep || R.dep]]) {
      const col = new Array(S.parts.length).fill(0);
      const dfs = (i) => { col[i] = 1; for (const j of get(S.parts[i])) { if (col[j] === 1) return true; if (!col[j] && dfs(j)) return true; } col[i] = 2; return false; };
      for (const R of S.parts) if (!col[R.i] && dfs(R.i)) { errs.push(`${k}: ${nm} хамаарлын мөчлөг («${R.k}» орчим)`); break; }
    }
    // задралын шат (харагдацад): эхэлж салгах нь 0
    const memo = new Array(S.parts.length).fill(-1), busy = new Array(S.parts.length).fill(false);
    const lv = (i) => {
      if (memo[i] >= 0) return memo[i]; if (busy[i]) return 0; busy[i] = true;
      const R = S.parts[i]; let l = 0;
      for (const Q of S.parts) if (Q.i !== i && !Q.fixed && Q.of !== i && (Q.sdep || Q.dep).includes(i)) l = Math.max(l, lv(Q.i) + 1);
      if (R.of >= 0) l = Math.max(l, lv(R.of) + 1);
      busy[i] = false; return (memo[i] = R.fixed ? 0 : l);
    };
    for (const R of S.parts) { R.lvl = lv(R.i); S.maxL = Math.max(S.maxL, R.lvl); }
    D.scopes.push(S);
  }
  return D;
}

/* ===================== цэвэр логик (3D-гүй; selftest ч үүнийг ашиглана) ===================== */
function core(D) {
  const SC = D.scopes, ST = SC.map((S) => S.parts.map(() => 0));
  // m, q, dn, тоолуурууд — дасгалынх; дасгал эхэлсэн ажлын байр xs-д бэхлэгдэнэ (бусад ажлын байр — зөвхөн үзэх)
  let m = 0, xs = -1, sc = 0, seed = D.seed, e = 0, h = 0, fa = 0, fc = 0, w = 0, n = 0, t = 0, q = -1, dn = false;
  const VC = new Map();
  const vals = (si = sc) => { const key = si + ":" + seed; let v = VC.get(key); if (!v) { v = genScope(SC[si], seed, D.rate, D.minD); VC.set(key, v); if (VC.size > 24) VC.delete(VC.keys().next().value); } return v; };
  const PH = () => (m === 2 ? "build" : "strip");
  const has = (R, ph) => (ph === "build" ? R.cb : R.cs) > 0;
  const res = (ok, msg = "", err = false) => ({ ok, msg, err });
  const M = () => (sc === xs ? m : 0); // одоогийн ажлын байр дахь горим
  const away = () => (m && sc !== xs ? res(false, `«${SC[xs].n}» ажлын байрт ${m === 1 ? "задлах" : "угсрах"} дасгал явагдаж байна — тийш буцах эсвэл энд шинээр эхлүүлнэ үү`) : null);
  function truth(i, ph = PH(), si = sc) {
    const R = SC[si].parts[i]; if (!R) return 0;
    const vs = vals(si)[i]; let z = 0;
    R.checks.forEach((c, ci) => { if (c.on === ph) z = Math.max(z, vs[ci].z); });
    if (ph === "strip" && R.rule && R.cs) { const o = {}; R.checks.forEach((c, ci) => { o[c.k] = vs[ci].v; }); try { const r = VK.indexOf(String(R.rule(o))); if (r >= 0) z = r; } catch {} }
    return z;
  }
  const names = (si, idx) => {
    const cnt = new Map(); for (const i of idx) { const R = SC[si].parts[i], nm = R.op ? (m === 2 ? R.nb : R.n) : R.n; cnt.set(nm, (cnt.get(nm) || 0) + 1); }
    const a = [...cnt].map(([nm, c]) => `«${nm}»${c > 1 ? " ×" + c : ""}`);
    return a.length > 4 ? a.slice(0, 4).join(", ") + ` (+${a.length - 4})` : a.join(", ");
  };
  const blockers = (i, si = sc) => SC[si].parts.filter((Q) => Q.i !== i && !Q.fixed && ST[si][Q.i] === 0 && Q.of !== i && (Q.sdep || Q.dep).includes(i)).map((Q) => Q.i);
  const allIn = (si = sc) => SC[si].parts.every((R) => R.fixed || ST[si][R.i] === 0);
  // гинжийн эх саад: шууд саадуудаас (start) гинжээр явж, одоо шууд хийж болох эд анги/ажилбар (≤3 нэр; шууд саадыг давтахгүй)
  function roots(start, next, free) {
    const seen = new Set(start), out = [], nm = new Set(), qu = start.slice();
    for (let g = 0; qu.length && g < 400; g++) {
      const j = qu.shift();
      if (free(j)) { const n0 = SC[sc].parts[j].n; if (!start.includes(j) && (nm.has(n0) || nm.size < 3)) { nm.add(n0); out.push(j); } continue; }
      for (const k of next(j)) if (!seen.has(k)) { seen.add(k); qu.push(k); }
    }
    return out;
  }
  const ps0 = () => SC[sc].parts;
  const sNext = (j) => { const R = ps0()[j], o = blockers(j); if (R.of >= 0 && ST[sc][R.of] === 0) o.push(R.of); return o; };
  const sFree = (j) => { const R = ps0()[j]; return !R.fixed && ST[sc][j] === 0 && !(R.of >= 0 && ST[sc][R.of] === 0) && !blockers(j).length; };
  const bNext = (j) => { const R = ps0()[j]; return [...R.dep, ...R.kids].filter((k) => ST[sc][k] !== 0); };
  const bFree = (j) => { const R = ps0()[j]; return !R.fixed && ST[sc][j] !== 0 && !(R.of >= 0 && ST[sc][R.of] === 0) && !bNext(j).length; };
  const first = (rt) => (rt.length ? ` — эхлээд: ${names(sc, rt)}` : "");
  function isDone() {
    if (!m || xs < 0 || q >= 0) return false; const S = ST[xs];
    return SC[xs].parts.every((R) => (R.fixed ? !has(R, PH()) || S[R.i] >= 2 : m === 1 ? S[R.i] >= 2 : S[R.i] === 0));
  }
  function canRemove(i) {
    const S = ST[sc], R = SC[sc].parts[i]; if (!R) return res(false);
    const aw = away(); if (aw) return aw;
    if (m !== 1) return res(false, "Эхлээд «Задлах дасгал»-ыг эхлүүлнэ үү");
    if (dn) return res(false, "Дасгал дууссан");
    if (R.fixed) return res(false, `«${R.n}» — суурь хэсэг, салгахгүй; дарж байранд нь хэмжинэ`);
    if (S[i] !== 0) return res(false, R.op ? `«${R.n}» аль хэдийн хийгдсэн` : `«${R.nn}» аль хэдийн салсан`);
    if (q >= 0) return res(false, `Эхлээд «${SC[sc].parts[q].nn}»-ийн хэмжилтийн шийдвэрийг гаргана уу`);
    if (R.of >= 0 && S[R.of] === 0) { const U = SC[sc].parts[R.of]; return res(false, `«${R.nn}» нь «${U.n}»-ийн дотор — эхлээд «${U.n}»-ийг бүхэлд нь салгана`, true); }
    const bl = blockers(i); if (bl.length) return res(false, (R.op ? `«${R.n}» — өмнө нь: ${names(sc, bl)}` : `«${R.nn}»-ийг салгахын өмнө: ${names(sc, bl)}`) + first(roots(bl, sNext, sFree)), true);
    return res(true);
  }
  function canInstall(to, from = to) {
    const S = ST[sc], R = SC[sc].parts[to], F = SC[sc].parts[from]; if (!R || !F) return res(false);
    const aw = away(); if (aw) return aw;
    if (m !== 2) return res(false, "Эхлээд «Угсрах дасгал»-ыг эхлүүлнэ үү");
    if (dn) return res(false, "Дасгал дууссан");
    if (R.fixed) return res(false, `«${R.n}» — суурь хэсэг`);
    if (from !== to) {
      if (S[from] === 0) return res(false, `«${F.nn}» суусан байна`);
      if (!R.cls || R.cls !== F.cls) return res(false, `Энэ байр «${R.n}»-д зориулагдсан — «${F.n}» энд суухгүй`, true);
    }
    if (S[to] === 0) return res(false, R.op ? `«${R.nb}» аль хэдийн хийгдсэн` : `«${R.nn}»-ийн байр эзэлсэн`);
    if (q >= 0) return res(false, `Эхлээд «${SC[sc].parts[q].nn}»-ийн хэмжилтийн шийдвэрийг гаргана уу`);
    if (R.of >= 0 && S[R.of] === 0) { const U = SC[sc].parts[R.of]; return res(false, `«${R.n}»-ийг «${U.n}»-д ширээн дээр суулгана — «${U.n}» аль хэдийн байрандаа суусан`, true); }
    const kd = R.kids.filter((k) => S[k] !== 0), md = R.dep.filter((k) => S[k] !== 0);
    if (md.length) return res(false, (R.op ? `«${R.nb}» — өмнө нь: ${names(sc, md)}` : `«${R.nn}»-ийг суулгахын өмнө: ${names(sc, md)}`) + (kd.length ? `; дотор нь: ${names(sc, kd)}` : "") + first(roots([...md, ...kd], bNext, bFree)), true);
    if (kd.length) return res(false, `«${R.nn}»-ийг суулгахын өмнө дотор нь: ${names(sc, kd)}` + first(roots(kd, bNext, bFree)), true);
    return res(true);
  }
  function remove(i) {
    const r = canRemove(i); if (!r.ok) { if (r.err) e++; return r; }
    const R = SC[sc].parts[i]; ST[sc][i] = R.cs ? 1 : 2; if (R.cs) q = i; dn = isDone(); return r;
  }
  function openFixed(i) {
    const R = SC[sc].parts[i]; if (!R || !R.fixed) return res(false);
    const aw = away(); if (aw) return aw;
    if (!m) return res(false, "Эхлээд дасгалыг эхлүүлнэ үү");
    if (dn) return res(false, "Дасгал дууссан");
    if (!has(R, PH())) return res(false, `«${R.n}» — ${m === 1 ? "задлахад" : "угсрахад"} хэмжилтгүй суурь хэсэг`);
    if (ST[sc][i] >= 2) return res(false, `«${R.n}»-ийг аль хэдийн хэмжсэн`);
    if (q >= 0) return res(false, `Эхлээд «${SC[sc].parts[q].nn}»-ийн хэмжилтийн шийдвэрийг гаргана уу`);
    if (m === 2 && !allIn()) return res(false, `«${R.n}»-ийн хэмжилтийг бүрэн угсарсны дараа хийнэ`);
    q = i; return res(true);
  }
  function install(from, to) {
    const r = canInstall(to, from); if (!r.ok) { if (r.err) e++; return r; }
    const S = ST[sc]; if (from !== to) { const x = S[from]; S[from] = S[to]; S[to] = x; }
    S[to] = 0; if (SC[sc].parts[to].cb) q = to; dn = isDone(); return r;
  }
  function decide(code) {
    if (q < 0 || !m || sc !== xs || !(code >= 0 && code <= 2)) return null;
    const R = SC[sc].parts[q], tr = truth(q), ok = code === tr; n++;
    if (!ok) { if (code === 0) { fa++; if (R.crit) fc++; } else w++; }
    if (m === 1 || R.fixed) ST[sc][q] = 2 + code;
    const i = q; q = -1; dn = isDone(); return { i, truth: tr, ok, code };
  }
  function hintTarget() {
    if (!m || sc !== xs || dn || q >= 0) return -1; const S = ST[sc], ps = SC[sc].parts;
    if (m === 1) {
      for (const R of ps) if (!R.fixed && S[R.i] === 0 && canRemove(R.i).ok) return R.i;
      for (const R of ps) if (R.fixed && R.cs && S[R.i] < 2) return R.i;
      return -1;
    }
    for (let j = ps.length - 1; j >= 0; j--) if (!ps[j].fixed && S[j] !== 0 && canInstall(j).ok) return j;
    if (allIn()) for (const R of ps) if (R.fixed && R.cb && S[R.i] < 2) return R.i;
    return -1;
  }
  // «байрандаа» (тестийн тоолол): энгийн эд анги — st 0; суурь — задлахад картыг нээгээгүй (хэмжилтгүй бол дуустал),
  // угсрахад карт нээгдсэн эсвэл шийдсэн (хэмжилтгүй бол үргэлж)
  function isIn(i) {
    const R = SC[sc].parts[i]; if (!R) return false; const s = ST[sc][i], mm = M();
    if (!R.fixed) return s === 0;
    if (mm === 1) return R.cs ? s === 0 && q !== i : !dn;
    if (mm === 2) return R.cb ? q === i || s >= 2 : true;
    return true;
  }
  function act(i) { const R = SC[sc].parts[i]; if (!R) return res(false); if (R.fixed) return openFixed(i); const aw = away(); if (aw) return aw; return m === 1 ? remove(i) : m === 2 ? install(i, i) : res(false, "Эхлээд «Задлах дасгал» эсвэл «Угсрах дасгал»-ыг эхлүүлнэ үү"); }
  const nextSeed = () => { seed = ((Math.imul(seed, 1103515245) + 12345) >>> 0) % 2147483645 + 1; };
  // буцаах: цуцлагдсан өөр ажлын байрын индекс (эсвэл −1)
  function start(mm, keep) {
    if (mm !== 1 && mm !== 2) return -1; const S = ST[sc], ps = SC[sc].parts;
    const cx = m && xs >= 0 && xs !== sc ? xs : -1;
    if (xs !== sc) { if (xs >= 0) ST[xs].fill(0); keep = false; } // өөр ажлын байрын дасгалыг цуцална
    xs = sc;
    if (!keep) nextSeed();
    if (mm === 1) { if (!keep) S.fill(0); else ps.forEach((R) => { if (R.fixed && S[R.i] === 1) S[R.i] = 0; }); }
    else ps.forEach((R) => { if (R.fixed) { if (R.cb || !keep) S[R.i] = 0; } else if (!keep) S[R.i] = 2; else if (S[R.i] === 1) S[R.i] = 2; });
    m = mm; q = -1; e = h = fa = fc = w = n = 0; t = 0;
    if (mm === 1 && keep) { const p1 = ps.find((R) => !R.fixed && S[R.i] === 1); if (p1) q = p1.i; }
    dn = isDone(); return cx;
  }
  function stop() { m = 0; xs = -1; for (const a of ST) a.fill(0); q = -1; dn = false; }
  // ажлын байр солих нь дасгалын төлөвт (m, q, dn, тоолуур) хүрэхгүй
  function use(si) {
    if (!(si >= 0 && si < SC.length) || si === sc) return false;
    sc = si; return true;
  }
  function reset() { for (const a of ST) a.fill(0); m = 0; xs = -1; q = -1; e = h = fa = fc = w = n = 0; t = 0; dn = false; }
  function score() {
    let stars = fa === 0 && fa * 3 + w + Math.floor(e / 2) + h <= 2 ? 3 : fa <= 1 && fa * 3 + w + Math.floor(e / 2) + h <= 7 ? 2 : 1;
    if (fc > 0) stars = Math.min(stars, 1);
    return { stars, e, h, fa, fc, w, n, ok: n - fa - w, t };
  }
  function snap() {
    const s = {}; SC.forEach((S, si) => { s[S.k] = ST[si].join(""); });
    // 0.1 с нарийвчлал, гэхдээ бүхэл секунд хэзээ ч дээшлэхгүй (2.9999 → 2.9, «0:02» хэвээр)
    let tt = Math.floor(t * 10) / 10; if (Math.floor(tt) > Math.floor(t)) tt = Math.floor(t) + 0.9;
    return { v: 1, m, sc, x: xs, sd: seed, d: dn ? 1 : 0, e, h, fa, fc, w, n, t: tt, q, s };
  }
  const int = (x, a, b, d) => (Number.isInteger(x) && x >= a && x <= b ? x : d);
  function sanitize(si) {
    const S = ST[si], ps = SC[si].parts;
    if (!m || si !== xs) { S.fill(0); return; } // дасгалгүй ажлын байр үргэлж угсарсан
    for (const R of ps) if (R.fixed && S[R.i] === 1) S[R.i] = 0;
    for (const R of ps) if (R.of >= 0 && S[R.of] === 0) S[R.i] = 0;
    let one = false;
    for (const R of ps) if (S[R.i] === 1) { if (one || m !== 1 || !R.cs) S[R.i] = 2; else one = true; }
  }
  function load(s) {
    if (!s || typeof s !== "object" || s.v !== 1) return false;
    m = int(s.m, 0, 2, 0); sc = int(s.sc, 0, SC.length - 1, sc); seed = int(s.sd, 1, 2147483646, seed);
    xs = m ? int(s.x, 0, SC.length - 1, sc) : -1; // хуучин snap (x-гүй) — дасгал одоогийн ажлын байрт
    e = int(s.e, 0, 99999, 0); h = int(s.h, 0, 9999, 0); fa = int(s.fa, 0, 9999, 0); fc = int(s.fc, 0, fa, 0); w = int(s.w, 0, 9999, 0); n = int(s.n, fa + w, 99999, fa + w);
    t = Math.floor(clamp(fin(s.t, 0), 0, 360000) * 10 + 1e-6) / 10;
    const so = s.s && typeof s.s === "object" ? s.s : {};
    SC.forEach((S, si) => {
      const str = so[S.k];
      if (typeof str === "string" && str.length === S.parts.length && /^[0-4]*$/.test(str)) for (let i = 0; i < str.length; i++) ST[si][i] = str.charCodeAt(i) - 48;
      sanitize(si);
    });
    let qq = -1;
    if (m) {
      const S = ST[xs], ps = SC[xs].parts; qq = int(s.q, -1, ps.length - 1, -1);
      if (qq >= 0) {
        const R = ps[qq], ph = PH(); let ok = false;
        if (m === 1) ok = R.fixed ? R.cs > 0 && S[qq] === 0 : S[qq] === 1;
        else ok = R.fixed ? R.cb > 0 && S[qq] === 0 && allIn(xs) : R.cb > 0 && S[qq] === 0;
        if (!ok || !has(R, ph)) qq = -1;
      }
      if (m === 1) { const p1 = ps.find((R) => !R.fixed && S[R.i] === 1); if (p1) qq = p1.i; }
    }
    q = qq; dn = isDone(); return true;
  }
  return {
    SC, ST, vals, truth, has, names, blockers, allIn, canRemove, canInstall, remove, openFixed, install, decide, hintTarget, act, isIn,
    start, stop, use, reset, score, snap, load,
    st: (si = sc) => ST[si], hint: () => { h++; }, tick: (dt) => { if (m && !dn) t += dt; },
    // m, q, done — одоогийн ажлын байрынх (дасгал өөр ажлын байрт бол 0 / −1 / false); mx, xs, run — дасгалынх
    get m() { return M(); }, get mx() { return m; }, get xs() { return xs; }, get run() { return !!m && !dn; },
    get sc() { return sc; }, get seed() { return seed; }, get q() { return sc === xs ? q : -1; }, get done() { return sc === xs && dn; }, get t() { return t; },
  };
}

/* ===================== selftest (DoD 2) ===================== */
function selftest(def) {
  const errs = []; let D;
  try { D = normDef(def, errs); } catch (err) { return ["тодорхойлолт: " + (err && err.message)]; }
  for (const S of D.scopes) {
    const sum = S.parts.reduce((a, R) => a + R.checks.length, 0);
    if (sum > 40) errs.push(`${S.k}: хэмжилт нийт ${sum} > 40 (протоколын синк)`);
    for (const sd of [1, 2, 3, 77, 4242, 99991]) {
      const dd = defectsBy(S, genScope(S, sd, D.rate, D.minD));
      for (const ph of ["strip", "build"]) { const { n, bad } = dd[ph]; if (!n) continue; const lo = Math.min(D.minD, n - 1);
        if (bad < lo) errs.push(`${S.k}: seed ${sd} — ${ph} гэмтэлтэй эд анги ${bad} < ${lo}`); if (n >= 2 && bad >= n) errs.push(`${S.k}: seed ${sd} — ${ph} бүх эд анги гэмтэлтэй`); }
    }
    // үүсгэсэн утга физик хязгаараас (min/max) гарахгүй
    for (const R of S.parts) for (const c of R.checks) if (c.kind === "num") {
      let out = null;
      for (let z = 0; z < 3 && !out; z++) for (let k = 1; k <= 40; k++) { const v = genVal(c, z, rng(mix(k, hs(R.k), hs(c.k), z))); if (!(v >= c.min - 1e-9 && v <= c.max + 1e-9)) { out = v; break; } }
      if (out != null) errs.push(`${S.k}.${R.k}.${c.k}: утга ${out} физик хязгаараас (min ${c.min}, max ${c.max}) гарав`);
    }
  }
  if (errs.length) return errs;
  // дасгал эхэлсэн ажлын байрт бэхлэгдэнэ: өөр ажлын байр руу шилжихэд «дууссан» болохгүй, буцахад төлөв хэвээр; stop() бүгдийг тэглэнэ
  if (D.scopes.length > 1) for (const S of D.scopes) {
    for (const mm of [1, 2]) {
      const c = core(D); c.use(S.i); c.start(mm, false);
      const i0 = c.hintTarget(); if (i0 >= 0) { c.act(i0); if (c.q >= 0) c.decide(c.truth(c.q)); }
      const st0 = c.st(S.i).join("");
      for (const S2 of D.scopes) {
        if (S2 === S) continue; c.use(S2.i);
        if (c.done || c.m || c.q >= 0) errs.push(`${S.k}: ${mm === 1 ? "задлах" : "угсрах"} дасгалын үед «${S2.k}» руу шилжихэд дасгалын төлөв тэнд харагдав`);
        if (/[1-4]/.test(c.st(S2.i).join(""))) errs.push(`${S.k}: дасгалын үед «${S2.k}»-ийн төлөв угсарсан биш`);
        const c2 = core(D); c2.load(JSON.parse(JSON.stringify(c.snap()))); if (c2.done || c2.m) errs.push(`${S.k} → ${S2.k}: load(snap())-ийн дараа «дууссан»/дасгал харагдав`);
      }
      c.use(S.i); if (c.st(S.i).join("") !== st0 || c.m !== mm) errs.push(`${S.k}: буцаж ирэхэд дасгалын төлөв өөрчлөгдөв`);
      c.use(D.scopes[(S.i + 1) % D.scopes.length].i); c.stop(); c.use(S.i);
      if (c.mx || /[1-4]/.test(c.st(S.i).join(""))) errs.push(`${S.k}: өөр ажлын байраас «Зогсоох»-ын дараа төлөв тэглэгдээгүй`);
      if (errs.length) break;
    }
    if (errs.length) break;
  }
  if (errs.length) return errs;
  const J = (o) => JSON.stringify(o);
  for (const S of D.scopes) {
    const c = core(D); c.use(S.i);
    const rt = (stage) => {
      const a = c.snap(), sa = J(a); if (sa.length > 2048) errs.push(`${S.k}: snap ${sa.length} B > 2 KB`);
      const c2 = core(D); c2.load(JSON.parse(sa)); const b = J(c2.snap());
      if (b !== sa) { errs.push(`${S.k}: ${stage} — load(snap()) тойрог тэнцүү биш`); return false; }
      c2.load(JSON.parse(b)); if (J(c2.snap()) !== b) { errs.push(`${S.k}: ${stage} — load идемпотент биш`); return false; }
      return true;
    };
    for (const [mm, keep, nm] of [[1, false, "задлах"], [2, true, "угсрах"]]) {
      c.start(mm, keep); if (!rt(nm + " эхлэл")) break;
      let steps = 0, bad = false;
      while (!c.done && steps++ < 500) {
        if (c.q >= 0) c.decide(c.truth(c.q));
        else { const i = c.hintTarget(); if (i < 0) break; const r = c.act(i); if (!r.ok) { errs.push(`${S.k}: ${nm} — туслалцааны алхам «${S.parts[i].k}» татгалзав: ${r.msg}`); bad = true; break; } }
        if (!rt(`${nm}, алхам ${steps}`)) { bad = true; break; }
      }
      if (bad) break;
      if (!c.done) { errs.push(`${S.k}: зөвхөн туслалцаагаар ${nm} дуусгаж чадсангүй`); break; }
      if (c.score().e) errs.push(`${S.k}: туслалцааны замд дарааллын алдаа гарав`);
    }
  }
  return errs;
}

// Камерын байрлал: dir чиглэлээс (зорилтоос камер руу) хайрцгийг (төв c, хагас хэмжээ h) одоогийн дэлгэцэнд багтаах зай
function fit(V, dir, c, h, m = 0.9) {
  const T = V.THREE, cam = V.camera, tv = Math.tan(((cam && cam.fov) || 35) * Math.PI / 360), th = tv * ((cam && cam.aspect) || 1.6);
  const d = new T.Vector3(fin(dir[0]), fin(dir[1]), fin(dir[2], 1)); if (d.lengthSq() < 1e-9) d.set(0.6, 0.45, 0.8); d.normalize();
  const r = new T.Vector3().crossVectors(d.clone().negate(), new T.Vector3(0, 1, 0)); if (r.lengthSq() < 1e-9) r.set(1, 0, 0); r.normalize();
  const u = new T.Vector3().crossVectors(r, d.clone().negate()), o = new T.Vector3();
  let need = 0.5;
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
    o.set(sx * h[0], sy * h[1], sz * h[2]); const z = o.dot(d);
    need = Math.max(need, z + Math.abs(o.dot(r)) / (th * m), z + Math.abs(o.dot(u)) / (tv * m));
  }
  return { pos: [c[0] + d.x * need, c[1] + d.y * need, c[2] + d.z * need], target: [c[0], c[1], c[2]] };
}
const valTxt = (c, v) => (c.kind !== "num" ? (v === c.ok[0] ? c.txt[0] : c.txt[1]) : `${Number.isFinite(v) ? v.toFixed(c.d) : "—"}${c.u ? " " + c.u : ""}`);
const nf = (x, d) => (Number.isFinite(x) ? round(x, d).toFixed(d) : "—");
function normTxt(c, full) {
  if (c.kind !== "num") return c.txt[0];
  const [a, b] = c.ok, u = c.u ? " " + c.u : "";
  let s = c.open[0] ? `≤ ${nf(b, c.d)}${u}` : c.open[1] ? `≥ ${nf(a, c.d)}${u}` : `${nf(a, c.d)}…${nf(b, c.d)}${u}`;
  if (full && c.fix) s += `; засвар ${Number.isFinite(c.fix[0]) ? nf(c.fix[0], c.d) : "…"}…${Number.isFinite(c.fix[1]) ? nf(c.fix[1], c.d) : "…"}${c.fixModel ? "*" : ""}`;
  return s;
}
function usage(c, v) {
  if (c.kind !== "num" || !Number.isFinite(v)) return 0;
  const dv = v - c.nom, L = dv >= 0 ? c.ok[1] : c.ok[0]; if (!Number.isFinite(L)) return 0;
  const half = Math.abs(L - c.nom); if (half < 1e-9) return Math.abs(dv) < 1e-9 ? 0 : 120;
  return clamp(Math.abs(dv) / half * 100, 0, 150);
}

/* ===================== 3D давхарга ===================== */
function create(V, X, def = {}) {
  if (!V || !V.THREE || !V.root) throw new Error("SGProAsm: SGPro үзүүлэгч (V) хэрэгтэй");
  const T = V.THREE, P = X.p || (X.p = {});
  const errs = [], D = normDef(def, errs);
  if (LABDEV) { try { for (const m of selftest(def)) console.error("SGProAsm selftest: " + m); } catch (err) { console.error(err); } }
  else for (const m of errs) console.warn("SGProAsm: " + m);
  if (!D.scopes.length) throw new Error("SGProAsm: ажлын байр (scopes) хоосон");
  const C = core(D), SCs = D.scopes, NS = SCs.length;
  const onCh = typeof def.onChange === "function" ? def.onChange : null;
  const fire = (type, o) => { if (onCh) try { onCh(Object.assign({ type, scope: SCs[C.sc].k }, o)); } catch (err) { console.error(err); } };
  const note = (m, bad) => { try { X.note(m, bad); } catch {} };
  const sync = () => { try { if (X.sync) X.sync(); } catch {} };
  const gap = clamp(fin(def.gap, 0.22), 0.02, 2), ownViews = def.views !== false;
  const _v = new T.Vector3(), _v2 = new T.Vector3(), _v3 = new T.Vector3(), _q = new T.Quaternion(), _b = new T.Box3(), _bb = new T.Box3();
  const SV = new Array(NS).fill(null), tw = [];
  let dead = false, ex = 0, exT = null, drag = null, focus = -1, hudKey = "", t0 = 0, asp0 = 0, bars = [], rowN = 0, finished = false;

  function boxOf(o, out, skip) {
    out.makeEmpty(); o.updateWorldMatrix(true, true);
    const walk = (m) => {
      if (m !== o && skip && skip.has(m)) return;
      if (m.visible === false && m !== o) return;
      if ((m.isMesh || m.isLine) && m.geometry && !m.userData.noBounds && m.userData.asmGhost == null) {
        if (m.isInstancedMesh) { if (!m.boundingBox) m.computeBoundingBox(); _b.copy(m.boundingBox); }
        else { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); _b.copy(m.geometry.boundingBox); }
        if (!_b.isEmpty()) out.union(_b.applyMatrix4(m.matrixWorld));
      }
      for (const ch of m.children) walk(ch);
    };
    walk(o);
    if (out.isEmpty()) { o.getWorldPosition(_v); out.setFromCenterAndSize(_v, _v2.set(0.1, 0.1, 0.1)); }
    return out;
  }

  /* ---- ажлын байр (залхуу барина) ---- */
  function sv(si = C.sc) {
    if (SV[si]) return SV[si];
    const s = SCs[si], g = new T.Group(); g.name = "asm-" + s.k; g.visible = si === C.sc; V.root.add(g);
    let made = null; if (s.make) { try { made = s.make(g) || null; } catch (err) { console.error(err); } }
    const recs = s.parts.map((R) => {
      let o = R.src || (made && made[R.k]) || null; if (o && !o.isObject3D) o = null;
      return { R, obj: o, par: null, home: new T.Vector3(), hq: new T.Quaternion(), wq: new T.Quaternion(), dl: new T.Vector3(R.dir[0], R.dir[1], R.dir[2]),
        hc: new T.Vector3(), cl: new T.Vector3(), off: new T.Vector3(), size: new T.Vector3(0.2, 0.2, 0.2), slot: new T.Vector3(), sq: new T.Quaternion(), ghost: null, opP: 0, opV: 0, opShown: -1, lastSt: -1 };
    });
    // эцэггүй obj: of-хүүг эцгийнх нь дотор (дэлхийн байрлалаа хадгалж), бусдыг ажлын байрын g-д
    recs.forEach((r) => { if (r.obj && !r.obj.parent) { const u = r.R.of >= 0 ? recs[r.R.of].obj : null, par = u || g; par.updateWorldMatrix(true, false); r.obj.updateMatrixWorld(true); par.attach(r.obj); } });
    g.updateMatrixWorld(true);
    const objs = new Set(recs.filter((r) => r.obj).map((r) => r.obj)), byObj = new Map();
    for (const r of recs) {
      if (!r.obj) continue; const o = r.obj;
      r.par = o.parent; r.home.copy(o.position); r.hq.copy(o.quaternion); o.getWorldQuaternion(r.wq); r.sq.copy(r.wq);
      const mine = new Set(r.R.kids.map((k) => recs[k].obj).filter(Boolean)), skip = new Set([...objs].filter((x) => x !== o && !mine.has(x)));
      boxOf(o, _bb, skip); _bb.getSize(r.size); const c = _bb.getCenter(new T.Vector3());
      r.hc.copy(c); r.par.worldToLocal(r.hc); r.cl.copy(c); o.worldToLocal(r.cl);
      o.getWorldPosition(_v); r.off.set(c.x - _v.x, _bb.min.y - _v.y, c.z - _v.z);
      o.userData.asm = r.R.k; if (!o.userData.pick) o.userData.pick = true; byObj.set(o, r.R.i);
    }
    const liftBy = recs.map(() => []);
    for (const R of s.parts) for (const [i, v] of R.lift) liftBy[i].push({ i: R.i, v: new T.Vector3(v[0], v[1], v[2]) });
    const model = boxOf(g, new T.Box3());
    const area = s.area || { x: [Math.min(model.min.x, -1.4) - 0.2, Math.max(model.max.x, 1.4) + 0.2], z: [model.max.z + 0.5, model.max.z + 4] };
    const S = { si, s, g, recs, byObj, liftBy, model, area, zr: [null, null, null], pr: null };
    SV[si] = S; return S;
  }

  /* ---- тавиур ба бүс (seed-ээр холино; төлөвийн цэвэр функц) ---- */
  function slotFor(S, r, x, y, z) { _v.set(x - r.off.x, y - r.off.y + 0.003, z - r.off.z); S.g.updateWorldMatrix(true, false); S.g.worldToLocal(_v); r.slot.copy(_v); }
  function layout(S) {
    const st = C.st(S.si), cam = V.camera, port = ((cam && cam.aspect) || 1.6) < 0.9, a = S.area, y0 = S.s.y, dz = a.z[1] >= a.z[0] ? 1 : -1;
    const free = S.recs.filter((r) => r.obj && !r.R.op && !r.R.fixed);
    const maxW = free.reduce((mm, r) => Math.max(mm, r.size.x), 0.4);
    let x0 = a.x[0], x1 = a.x[1];
    if (port) { const mw = Math.max(S.model.max.x - S.model.min.x, maxW + 0.3, 1.6), cx = (x0 + x1) / 2; if (x1 - x0 > mw) { x0 = cx - mw / 2; x1 = cx + mw / 2; } }
    const R_ = rng(mix(C.seed, hs(S.s.k), 0x51a7)), order = free.map((r) => [R_(), r]).sort((p, q) => p[0] - q[0]).map((x) => x[1]);
    const items = [[], [], []]; let pend = null;
    for (const r of order) {
      if (r.R.slot) { slotFor(S, r, r.R.slot[0], r.R.slot[1], r.R.slot[2]); continue; }
      const v = st[r.R.i]; if (v === 0) continue;
      if (v === 1) pend = r; else items[v - 2].push(r);
    }
    if (!free.some((r) => !r.R.slot)) { S.zr = [null, null, null]; S.pr = null; return; }
    const pl = C.m === 1 ? free.filter((r) => r.R.cs && !r.R.slot) : [];
    const pd = pl.length ? Math.min(1.8, Math.max(0.5, ...pl.map((r) => r.size.z))) : 0, pw = pl.length ? Math.max(0.9, ...pl.map((r) => r.size.x + 0.2)) : 0;
    const cx = (x0 + x1) / 2;
    S.pr = pd ? { x: [cx - pw / 2, cx + pw / 2], z: [a.z[0] - dz * gap * 0.4, a.z[0] + dz * (pd + gap * 0.4)] } : null;
    if (pend) slotFor(S, pend, cx, y0, a.z[0] + dz * pd / 2);
    const z0 = a.z[0] + dz * (pd ? pd + gap * 1.6 : 0), W = x1 - x0;
    const need = items.map((l) => l.reduce((tt, r) => tt + (r.size.x + gap) * (r.size.z + gap), 0));
    const pres = [0, 1, 2].filter((z) => C.m === 1 || items[z].length);
    const tot = pres.reduce((tt, z) => tt + need[z], 0) || 1;
    let sh = pres.map((z) => Math.max(C.m === 1 ? 0.2 : 0, need[z] / tot)); const ssum = sh.reduce((tt, x) => tt + x, 0) || 1; sh = sh.map((x) => x / ssum);
    let zx = x0; S.zr = [null, null, null];
    pres.forEach((z, j) => {
      const lst = items[z], zmw = lst.reduce((mm, r) => Math.max(mm, r.size.x), 0) + gap, zw = Math.max(W * sh[j], zmw, 0.9), zx0 = zx, zx1 = zx + zw;
      let rz = z0, rd = 0, row = [], rw = 0;
      const close = () => { if (!row.length) return; let x = zx0 + Math.max(gap / 2, (zw - rw) / 2); for (const r of row) { slotFor(S, r, x + r.size.x / 2, y0, rz + dz * r.size.z / 2); x += r.size.x + gap; } row = []; rw = 0; };
      for (const r of lst) {
        const ww = r.size.x;
        if (row.length && rw + gap + ww > zw - gap) { close(); rz += dz * (rd + gap); rd = 0; }
        rw += (row.length ? gap : 0) + ww; row.push(r); rd = Math.max(rd, r.size.z);
      }
      close();
      S.zr[z] = { x: [zx0 + 0.04, zx1 - 0.04], z: [z0 - dz * gap * 0.5, rz + dz * (Math.max(rd, 0.5) + gap * 0.5)] };
      zx = zx1;
    });
  }

  /* ---- дүрслэл: сүнс, бүс, шошго ---- */
  const ghostMat = V.M.ghost("#3ee0a0", 0.3);
  const slim = (g) => { const h = new T.BufferGeometry(); h.setAttribute("position", g.attributes.position.clone()); if (g.attributes.normal) h.setAttribute("normal", g.attributes.normal.clone()); if (g.index) h.setIndex(g.index.clone()); if (!h.attributes.normal) h.computeVertexNormals(); return h; };
  function ghostOf(S, r) {
    if (r.ghost) return r.ghost; const o = r.obj; if (!o) return null;
    const kp = o.parent, kpos = o.position.clone(), kq = o.quaternion.clone();
    if (o.parent !== r.par) r.par.add(o);
    o.position.copy(r.home); o.quaternion.copy(r.hq); o.updateMatrixWorld(true);
    const inv = new T.Matrix4().copy(o.matrixWorld).invert(), m4 = new T.Matrix4(), mi = new T.Matrix4(), gs = []; let verts = 0;
    const skip = new Set(S.recs.filter((x) => x !== r && x.obj).map((x) => x.obj));
    const walk = (m) => {
      if (m !== o && skip.has(m)) return;
      if (m.isMesh && m.geometry && m.geometry.attributes.position && !m.userData.noGhost && m.userData.asmGhost == null && m.visible) {
        const mt = [].concat(m.material)[0];
        if (!(mt && mt.transparent && mt.opacity < 0.3)) {
          const k = m.isInstancedMesh ? m.count : 1;
          for (let i = 0; i < k && verts < 400000; i++) { m4.multiplyMatrices(inv, m.matrixWorld); if (m.isInstancedMesh) { m.getMatrixAt(i, mi); m4.multiply(mi); } const gg = slim(m.geometry); gg.applyMatrix4(m4); verts += gg.attributes.position.count; gs.push(gg); }
        }
      }
      for (const ch of m.children) walk(ch);
    };
    walk(o);
    if (kp && o.parent !== kp) kp.add(o); o.position.copy(kpos); o.quaternion.copy(kq); o.updateMatrixWorld(true);
    let geo = new T.BufferGeometry(); try { if (gs.length) geo = V.merge(gs); } catch (err) { console.error(err); }
    gs.forEach((x) => x.dispose());
    const mesh = new T.Mesh(geo, ghostMat); mesh.position.copy(r.home); mesh.quaternion.copy(r.hq);
    mesh.userData.pick = true; mesh.userData.asmGhost = r.R.k; mesh.userData.asmGi = r.R.i; mesh.userData.noBounds = true; mesh.userData.noShadow = true; mesh.renderOrder = 1; mesh.visible = false;
    r.par.add(mesh); return (r.ghost = mesh);
  }
  const zGeo = new T.PlaneGeometry(1, 1);
  const zMesh = [0, 1, 2, 3].map((z) => {
    const mt = new T.MeshBasicMaterial({ color: z < 3 ? ZC[z] : "#2563eb", transparent: true, opacity: 0.2, depthWrite: false, toneMapped: false });
    const m = new T.Mesh(zGeo, mt); m.rotation.x = -Math.PI / 2; m.renderOrder = -1; m.visible = false;
    m.userData.noPick = true; m.userData.noShadow = true; m.userData.noBounds = true; V.root.add(m); return m;
  });
  const zAnch = zMesh.map(() => { const a = new T.Object3D(); a.visible = false; V.root.add(a); return a; });
  const zLbl = zAnch.map((a, z) => V.label(z < 3 ? ZN[z] : "Хэмжилт", a, { group: "asm-zone", px: 12, prio: 2, off: [0, 0, 0], bg: z < 3 ? ZC[z] : "#2563eb", bgOpacity: 0.88 }));
  const zTxt = ZN.slice();
  function updZones(S) {
    const on = !!C.m && !!S;
    for (let z = 0; z < 3; z++) { const tx = C.m === 2 ? ZB[z] : ZN[z]; if (zTxt[z] !== tx) { zTxt[z] = tx; const col = C.m === 2 ? ZBC[z] : ZC[z]; zMesh[z].material.color.set(col);
      try { zLbl[z].set(tx); const bg = zLbl[z].obj && zLbl[z].obj.children[0]; if (bg && bg.material && bg.material.uniforms && bg.material.uniforms.uColor) bg.material.uniforms.uColor.value.set(col); } catch {} } }
    for (let z = 0; z < 4; z++) {
      const rc = on ? (z < 3 ? S.zr[z] : C.m === 1 ? S.pr : null) : null, m = zMesh[z], a = zAnch[z];
      if (!rc) { m.visible = false; a.visible = false; continue; }
      const x0 = rc.x[0], x1 = rc.x[1], za = Math.min(rc.z[0], rc.z[1]), zb = Math.max(rc.z[0], rc.z[1]), y = S.s.y + 0.004;
      m.position.set((x0 + x1) / 2, y, (za + zb) / 2); m.scale.set(Math.max(0.1, x1 - x0), Math.max(0.1, zb - za), 1); m.visible = true;
      a.position.set((x0 + x1) / 2, y + 0.02, rc.z[1] >= rc.z[0] ? zb : za); a.visible = true;
    }
  }
  const anchor = new T.Object3D(); V.root.add(anchor);
  const info = V.label(" ", anchor, { group: "asm-info", px: 14, prio: 9, off: [0, 0.12, 0], bg: "#7a3e06", bgOpacity: 0.92, line: "#ffd166" }); info.show(false);
  function placeAnchor(r) { if (!r || !r.obj) return; boxOf(r.obj, _bb); anchor.position.set((_bb.min.x + _bb.max.x) / 2, _bb.max.y, (_bb.min.z + _bb.max.z) / 2); }

  /* ---- байрлал ---- */
  function exU(S, i) { const L = S.s.maxL, lv = S.s.parts[i].lvl, s0 = L ? (lv / L) * 0.5 : 0; return sstep((ex - s0) / 0.5); }
  const opT = (S, i) => S.recs[i].opV;
  function target(S, r, outP, outQ) {
    const i = r.R.i, st = C.st(S.si)[i];
    if (r.R.fixed || C.m === 0 || st === 0) {
      outP.copy(r.home); if (C.m === 0 && !r.R.fixed) outP.addScaledVector(r.dl, exU(S, i));
      for (const L of S.liftBy[i]) outP.addScaledVector(L.v, opT(S, L.i));
      outQ.copy(r.hq); return r.par;
    }
    outP.copy(r.slot); outQ.copy(r.sq); return S.g;
  }
  function tweenTo(S, r, dur) {
    if (!r.obj) return; const par = target(S, r, _v, _q), o = r.obj;
    if (o.parent !== par) { par.updateWorldMatrix(true, false); par.attach(o); }
    for (let i = tw.length - 1; i >= 0; i--) if (tw[i].r === r) tw.splice(i, 1);
    tw.push({ S, r, from: o.position.clone(), q0: o.quaternion.clone(), t: 0, dur: Math.max(0.05, dur), arc: par === S.g && !r.R.slot ? Math.min(1.1, 0.18 + 0.08 * r.size.length()) : 0.02 });
  }
  const moving = (r) => (drag && drag.r === r) || tw.some((w) => w.r === r);
  function placeAll(S) {
    for (const r of S.recs) {
      if (!r.obj || r.R.op || moving(r)) continue; const par = target(S, r, _v, _q), o = r.obj;
      if (o.parent !== par) par.add(o); o.position.copy(_v); o.quaternion.copy(_q);
    }
  }
  function relayout(S, dur = 0.9) {
    layout(S); const st = C.st(S.si);
    for (const r of S.recs) {
      if (!r.obj || r.R.op || r.R.fixed || (drag && drag.r === r)) { r.lastSt = st[r.R.i]; continue; }
      const par = target(S, r, _v, _q), o = r.obj;
      if (o.parent !== par || r.lastSt !== st[r.R.i] || o.position.distanceToSquared(_v) > 1e-6 || o.quaternion.angleTo(_q) > 1e-3) { if (!tw.some((w) => w.r === r) || r.lastSt !== st[r.R.i]) tweenTo(S, r, dur); }
      r.lastSt = st[r.R.i];
    }
  }
  const click = () => { try { if (V.audio && V.audio.click) V.audio.click(); } catch {} };
  function setDrag(S) { const st = C.st(S.si); for (const r of S.recs) if (r.obj) r.obj.userData.drag = C.m === 2 && !C.done && C.q < 0 && !r.R.op && !r.R.fixed && st[r.R.i] !== 0; }
  function refreshGhosts(S) {
    const st = C.st(S.si), on = C.m === 2 && !C.done && C.q < 0;
    for (const r of S.recs) {
      const want = on && r.obj && !r.R.op && !r.R.fixed && st[r.R.i] !== 0 && C.canInstall(r.R.i).ok;
      if (want) ghostOf(S, r).visible = true; else if (r.ghost) r.ghost.visible = false;
    }
  }
  function swapObj(S, a, b) {
    const ra = S.recs[a], rb = S.recs[b];
    for (let i = tw.length - 1; i >= 0; i--) if (tw[i].r === ra || tw[i].r === rb) tw.splice(i, 1);
    [ra.obj, rb.obj] = [rb.obj, ra.obj]; [ra.cl, rb.cl] = [rb.cl, ra.cl];
    if (ra.obj) { S.byObj.set(ra.obj, a); ra.obj.userData.asm = ra.R.k; }
    if (rb.obj) { S.byObj.set(rb.obj, b); rb.obj.userData.asm = rb.R.k; }
    ra.lastSt = -1; rb.lastSt = -1;
  }

  /* ---- харагдац (камер) ---- */
  function gameBox(S) {
    const b = S.model.clone(), y = S.s.y;
    let any = false;
    for (const rc of [...S.zr, S.pr]) if (rc) { any = true; b.expandByPoint(_v.set(rc.x[0], y, rc.z[0])); b.expandByPoint(_v.set(rc.x[1], y + 0.6, rc.z[1])); }
    const st = C.st(S.si);
    for (const r of S.recs) if (r.obj && !r.R.op && !r.R.fixed && (st[r.R.i] !== 0 || r.R.slot)) { S.g.localToWorld(_v.copy(r.slot)); _v.add(r.off); any = true; b.expandByPoint(_v2.set(_v.x - r.size.x / 2, _v.y, _v.z - r.size.z / 2)); b.expandByPoint(_v2.set(_v.x + r.size.x / 2, _v.y + r.size.y, _v.z + r.size.z / 2)); }
    if (!any) { const a = S.area; b.expandByPoint(_v.set(a.x[0], y, a.z[0])); b.expandByPoint(_v.set(a.x[1], y + 0.5, a.z[1])); }
    return b;
  }
  const ch = (b) => { const c = b.getCenter(new T.Vector3()), h = b.getSize(new T.Vector3()).multiplyScalar(0.5); return { c: [c.x, c.y, c.z], h: [h.x, h.y, h.z] }; };
  function views(S = sv()) {
    const out = [], list = S.s.views && S.s.views.length ? S.s.views : [{ k: "model", n: S.s.n, dir: S.s.dir }];
    for (const v of list) { const b = Array.isArray(v.c) && Array.isArray(v.h) ? { c: v3(v.c), h: v3(v.h, [1, 1, 1]) } : ch(S.model); out.push({ k: String(v.k), n: String(v.n || v.k), ...fit(V, v3(v.dir, S.s.dir), b.c, b.h, clamp(fin(v.m, 0.9), 0.5, 1)) }); }
    const port = ((V.camera && V.camera.aspect) || 1.6) < 0.9, gb = ch(gameBox(S));
    out.push({ k: "area", n: "Талбай", ...fit(V, port ? [0.2, 1.5, 1] : [0.42, 0.95, 1], gb.c, gb.h, 0.95) });
    return out;
  }
  function regViews(S) { if (!ownViews || dead) return; try { V.views(views(S)); } catch {} }
  function flyTo(k, sec = 1.1) { if (!V.fly || dead) return; try { const r = V.fly(k, sec); if (r && r.catch) r.catch(() => {}); } catch {} }
  function frameRec(S, i, sec = 1.1) {
    const r = S.recs[i]; if (!V.fly) return;
    const b = r && r.obj ? boxOf(r.obj, new T.Box3()) : S.model.clone();
    if (r && r.obj && C.m === 2 && C.st(S.si)[i] !== 0) { r.par.localToWorld(_v.copy(r.hc)); b.expandByPoint(_v.clone().addScaledVector(r.size, 0.5)); b.expandByPoint(_v.clone().addScaledVector(r.size, -0.5)); }
    const c = b.getCenter(new T.Vector3()), h = b.getSize(new T.Vector3()).multiplyScalar(0.5).addScalar(0.35);
    const tg = V.cc && V.cc.getTarget ? V.cc.getTarget(new T.Vector3()) : c.clone(), d = V.camera.position.clone().sub(tg);
    if (d.lengthSq() < 1e-6) d.set(0.6, 0.45, 0.8);
    try { const p = V.fly(fit(V, [d.x, d.y, d.z], [c.x, c.y, c.z], [h.x, h.y, h.z], 0.9), sec); if (p && p.catch) p.catch(() => {}); } catch {}
  }

  /* ---- сонголт ---- */
  // «Эд анги сонгох»-ын утга: бүх ажлын байрт давтагдахгүй түлхүүр бол шууд (жишээ "bol"), эс бөгөөс "scope.part"
  const KCNT = new Map(); for (const s of SCs) for (const R of s.parts) KCNT.set(R.k, (KCNT.get(R.k) || 0) + 1);
  const pkey = (si, i) => { const k = SCs[si].parts[i].k; return KCNT.get(k) === 1 ? k : `${SCs[si].k}.${k}`; };
  function pref(v) {
    v = String(v ?? ""); const d = v.indexOf(".");
    if (d > 0) { const si = SCs.findIndex((s) => s.k === v.slice(0, d)), R = si >= 0 ? SCs[si].byK.get(v.slice(d + 1)) : null; return R ? { si, i: R.i } : null; }
    const R0 = SCs[C.sc].byK.get(v); if (R0) return { si: C.sc, i: R0.i };
    const si = SCs.findIndex((s) => s.byK.has(v)); return si >= 0 ? { si, i: SCs[si].byK.get(v).i } : null;
  }
  function setFocus(i) {
    focus = i; hudKey = ""; const S = sv(), r = i >= 0 ? S.recs[i] : null;
    if (!r || !r.obj) { info.show(false); try { V.highlight(null); } catch {} return; }
    info.set(r.R.op ? (C.m === 2 ? r.R.nb : r.R.n) : r.R.nn); info.show(true); placeAnchor(r); try { V.highlight(r.obj); } catch {}
  }
  function choose(i, quiet) {
    const S = sv(); if (!(i >= 0 && i < S.recs.length)) { setFocus(-1); return; }
    const v = pkey(C.sc, i); if (P.a_part !== v) try { X.setParam("a_part", v); } catch {}
    setFocus(i); if (!quiet) fire("select", { k: S.recs[i].R.k });
  }
  function recAt(S, obj) {
    for (let q = obj; q && q !== V.root; q = q.parent) {
      if (q.userData && q.userData.asmGhost != null) return { g: q.userData.asmGi };
      const i = S.byObj.get(q); if (i != null) return { i };
    }
    return null;
  }

  /* ---- дасгалын үйлдлүүд ---- */
  function afterChange(S) {
    if (C.done && !finished) finish(S);
    setDrag(S); refreshGhosts(S); actState(); hudKey = "";
  }
  function doRemove(i) {
    const S = sv(), R = S.recs[i].R;
    if (R.fixed) {
      const r = C.openFixed(i);
      if (!r.ok) { if (r.msg) note(r.msg, r.err); hudKey = ""; return false; }
      note(`«${R.n}» — байранд нь хэмжинэ: нормтой харьцуулж шийдвэр гаргана уу`); fire("card", { k: R.k }); afterChange(S); return true;
    }
    const r = C.remove(i);
    if (!r.ok) { if (r.msg) note(r.msg, r.err); if (r.err) fire("error", { k: R.k }); hudKey = ""; actState(); return false; }
    relayout(S); click();
    note(C.q === i ? `«${R.op ? R.n : R.nn}» ${R.op ? "хийгдлээ" : "салгалаа"} — хэмжилтийг нормтой харьцуулж шийдвэр гаргана уу` : `«${R.op ? R.n : R.nn}» ${R.op ? "хийгдлээ" : "салгалаа"}`);
    fire("remove", { k: R.k }); afterChange(S); return true;
  }
  function doInstall(from, to, how) {
    const S = sv(), R = S.recs[to].R;
    if (R.fixed) { const r = C.openFixed(to); if (!r.ok) { if (r.msg) note(r.msg, r.err); hudKey = ""; return false; } note(`«${R.n}» — угсралтын дараах хэмжилт: шийдвэр гаргана уу`); fire("card", { k: R.k }); afterChange(S); return true; }
    const pst = C.st(S.si)[from], r = C.install(from, to);
    if (!r.ok) {
      if (r.msg) note(r.msg, r.err); if (r.err) fire("error", { k: R.k });
      const rf = S.recs[from]; if (rf.obj && C.st(S.si)[from] !== 0) tweenTo(S, rf, 0.5);
      hudKey = ""; actState(); return false;
    }
    if (from !== to) swapObj(S, from, to);
    relayout(S, how === "drag" ? 0.35 : 0.9); click();
    const nm = R.op ? R.nb : R.nn, how2 = R.op ? "хийгдлээ" : pst === 4 ? "суулаа (шинээр сольсон)" : pst === 3 ? "суулаа (засварласан)" : "суулаа";
    note(C.q === to ? `«${nm}» ${how2} — угсралтын хэмжилт: нормтой харьцуулж шийдвэр гаргана уу` : `«${nm}» ${how2}${R.fit ? " — " + R.fit : ""}`);
    if (!R.op && S.recs[to].obj && V.confetti) try { S.recs[to].par.localToWorld(_v.copy(S.recs[to].hc)); V.confetti([_v.x, _v.y, _v.z]); } catch {}
    fire("place", { k: R.k }); afterChange(S); return true;
  }
  function actOn(i) {
    const S = sv(); if (!(i >= 0 && i < S.recs.length)) return;
    if (!C.m || C.done) { note("Эхлээд «Задлах дасгал» эсвэл «Угсрах дасгал»-ыг эхлүүлнэ үү"); return; }
    if (C.m === 1) doRemove(i); else doInstall(i, i, "click");
  }
  function act() { sv(); let i = focus; if (!(i >= 0)) { const r = pref(P.a_part); i = r && r.si === C.sc ? r.i : -1; } if (i < 0) { note("Эхлээд эд анги сонгоно уу"); return; } actOn(i); sync(); }
  // шийдвэрийн нэр: тухайн бүсэд орсон шалгалтын fixN/repN (шалгалтын түвшин давуу), эс бөгөөс эд ангийн fixN/repN, эс бөгөөс VERD
  function vName(si, i, code, ph) {
    if (code !== 1 && code !== 2) return VERD[0];
    const R = SCs[si].parts[i], key = code === 1 ? "fixN" : "repN", vs = C.vals(si)[i]; let nm = "";
    R.checks.forEach((c, ci) => { if (!nm && c.on === ph && c[key] && vs[ci].z === code) nm = c[key]; });
    R.checks.forEach((c, ci) => { if (!nm && c.on === ph && c[key] && vs[ci].z) nm = c[key]; });
    return nm || R[key] || VERD[code];
  }
  function rowsFor(S, i, ph, code, tr) {
    const R = S.recs[i].R, vs = C.vals(S.si)[i], ok = code === tr, dn = (c) => vName(S.si, i, c, ph);
    R.checks.forEach((c, ci) => {
      if (c.on !== ph) return; rowN++;
      try { X.row([rowN, R.nn, c.n + (c.model ? " *" : ""), valTxt(c, vs[ci].v), normTxt(c), dn(code), ok ? "✓" : "✗ " + dn(tr)]); } catch {}
      if (c.kind === "num") { const u = usage(c, vs[ci].v); bars.push([String(rowN), Math.round(u), u > 100 ? "#dc2626" : u > 80 ? "#f59e0b" : "#16a34a"]); }
      else bars.push([String(rowN), vs[ci].z ? 130 : 0, vs[ci].z ? "#dc2626" : "#16a34a"]);
    });
    if (bars.length > 40) bars = bars.slice(-40);
  }
  function rewriteRows(S) {
    rowN = 0; bars = []; try { if (X.clearRows) X.clearRows(); } catch {}
    const st = C.st(S.si);
    if (C.m === 1) for (const r of S.recs) { const R = r.R; if (R.cs && st[R.i] >= 2) rowsFor(S, R.i, "strip", st[R.i] - 2, C.truth(R.i, "strip", S.si)); }
    if (C.m === 2) for (const r of S.recs) { const R = r.R; if (R.fixed && R.cb && st[R.i] >= 2) rowsFor(S, R.i, "build", st[R.i] - 2, C.truth(R.i, "build", S.si)); }
    try { X.bars(bars.slice()); } catch {}
  }
  function decideUI(code) {
    const S = sv(), qi = C.q;
    if (qi < 0 || !C.m) { note("Шийдвэр хүлээгдэж буй хэмжилт алга"); return; }
    const R = S.recs[qi].R, ph = C.m === 1 ? "strip" : "build", vs = C.vals()[qi], r = C.decide(code); if (!r) return;
    rowsFor(S, qi, ph, code, r.truth); try { X.bars(bars.slice()); } catch {}
    const bad = R.checks.map((c, ci) => [c, vs[ci]]).filter(([c, x]) => c.on === ph && x.z);
    const why = bad.length ? bad.map(([c, x]) => `${c.n} ${valTxt(c, x.v)} — норм ${normTxt(c)}`).join("; ") : "бүх хэмжилт нормд";
    const dn = (c) => vName(S.si, qi, c, ph);
    note((r.ok ? "Зөв: " : `Буруу — зөв нь «${dn(r.truth)}»: `) + why, !r.ok);
    relayout(S); fire("verdict", { k: R.k, code: VK[code], ok: r.ok }); afterChange(S); sync();
  }
  function finish(S) {
    finished = true; const sc = C.score(), ps = S.s.parts, st = C.st(S.si);
    if (C.m === 1) {
      const dn = (R, c) => vName(S.si, R.i, c, "strip");
      const items = ps.filter((R) => R.cs && C.truth(R.i, "strip", S.si) > 0).map((R) => {
        const vs = C.vals(S.si)[R.i], tr = C.truth(R.i, "strip", S.si), u = st[R.i] >= 2 ? st[R.i] - 2 : -1;
        const why = R.checks.map((c, ci) => [c, vs[ci]]).filter(([c, x]) => c.on === "strip" && x.z).map(([c, x]) => `${esc(c.n)}${c.model ? "*" : ""} ${esc(valTxt(c, x.v))} (норм ${esc(normTxt(c))})`).join("; ");
        return `<li><b>${esc(R.nn)}</b>${R.crit ? " (аюулгүй байдлын)" : ""} — <b style="color:#b45309">${esc(dn(R, tr))}</b>: ${why || "дүрмээр"}${u >= 0 ? ` · таны шийдвэр: ${esc(dn(R, u))} ${u === tr ? "✓" : "✗"}` : ""}</li>`;
      });
      X.result(`<b>Задлах дасгал дууслаа — ${esc(S.s.n)}.</b> Хугацаа ${fmtT(sc.t)}. Дарааллын алдаа: <b>${sc.e}</b>, туслалцаа: <b>${sc.h}</b>, шийдвэр: <b>${sc.ok} / ${sc.n}</b> зөв` +
        (sc.fa ? `, буруу «Тэнцсэн»: <b style="color:#dc2626">${sc.fa}</b>${sc.fc ? " — аюулгүй байдлын эд ангид!" : ""}` : "") + `. Үнэлгээ: <b style="color:#f59e0b">${STAR(sc.stars)}</b>` +
        `<br><b>Дефектийн акт${D.level ? " (" + esc(D.level) + ")" : ""}:</b> ${items.length ? `<ul>${items.join("")}</ul>` : "бүх эд анги техникийн шаардлага хангасан. "}` +
        `<small>* — сургалтын загварын норм. Бодит засварт мөрдөж буй баримт бичгийг баримтална. «Угсрах дасгал»-аар буцааж угсарна уу.</small>`);
    } else {
      X.result(`<b>Угсрах дасгал дууслаа — ${esc(S.s.n)}.</b> Хугацаа ${fmtT(sc.t)}. Дарааллын алдаа: <b>${sc.e}</b>, туслалцаа: <b>${sc.h}</b>` +
        (sc.n ? `, угсралтын хэмжилтийн шийдвэр: <b>${sc.ok} / ${sc.n}</b> зөв` : "") + (sc.fa ? `, буруу «Тэнцсэн»: <b style="color:#dc2626">${sc.fa}</b>` : "") +
        `. Үнэлгээ: <b style="color:#f59e0b">${STAR(sc.stars)}</b>`);
    }
    fire("done", { mode: C.m === 1 ? "strip" : "build", stars: sc.stars });
  }
  function hint() {
    if (!C.m || C.done) { note("Туслалцаа зөвхөн дасгалын үед ажиллана"); return; }
    const S = sv(); C.hint(); hudKey = "";
    if (C.q >= 0) {
      const R = S.recs[C.q].R, vs = C.vals()[C.q], ph = C.m === 1 ? "strip" : "build", ruled = ph === "strip" && !!R.rule && R.cs > 0;
      const tr = C.truth(C.q, ph), dn = vName(S.si, C.q, tr, ph);
      note("Туслалцаа (+1): " + R.checks.map((c, ci) => [c, vs[ci]]).filter(([c]) => c.on === ph).map(([c, x]) => `${c.n} ${valTxt(c, x.v)} — ${x.z === 0 ? "нормд" : ruled ? "нормоос гарсан" : x.z === 1 ? "нормоос гарсан, засварлаж болно" : "засварын хязгаараас гарсан"}`).join("; ") +
        (ruled ? ` — хэмжилтүүдийг хамтад нь дүгнэх дүрмээр: «${dn}»` : ""));
      fire("hint", { k: R.k }); return;
    }
    const i = C.hintTarget(); if (i < 0) return;
    const R = S.recs[i].R; choose(i, true); frameRec(S, i);
    const how = R.fixed ? "байранд нь хэмжинэ — дээр нь дарна уу" : R.op ? "хийнэ — HUD-ийн товч эсвэл «Сонгосныг салгах/суулгах»" : C.m === 2 ? "суулгана — чирж ногоон байранд нь ойртуулах эсвэл «Сонгосныг суулгах»" : "салгана — дээр нь дарах эсвэл «Сонгосныг салгах»";
    note(`Туслалцаа (+1): одоо «${R.op ? (C.m === 2 ? R.nb : R.n) : R.nn}» ${how}`);
    fire("hint", { k: R.k });
  }
  function actState() {
    const g = !!C.m && !C.done, S = sv(), cr = C.q >= 0 ? S.recs[C.q].R : null;
    try {
      X.act("a_strip", { n: C.m === 1 && !C.done ? "Задлах дасгалыг зогсоох" : "Задлах дасгал", on: C.m === 1 && !C.done });
      X.act("a_build", { n: C.m === 2 && !C.done ? "Угсрах дасгалыг зогсоох" : C.m === 1 ? "Угсрах дасгал (үргэлжлүүлэх)" : "Угсрах дасгал", on: C.m === 2 && !C.done });
      X.act("a_act", { disabled: !g, n: C.m === 2 ? "Сонгосныг суулгах" : C.m === 1 ? "Сонгосныг салгах" : "Сонгосныг салгах / суулгах" });
      X.act("a_hint", { disabled: !g });
      const cph = C.m === 2 ? "build" : "strip";
      X.act("a_ok", { disabled: !cr }); X.act("a_fix", { disabled: !cr, n: cr ? vName(S.si, C.q, 1, cph) : VERD[1] }); X.act("a_rep", { disabled: !cr, n: cr ? vName(S.si, C.q, 2, cph) : VERD[2] });
    } catch {}
  }
  function start(mode, o) {
    const mm = mode === "strip" || mode === 1 ? 1 : mode === "build" || mode === 2 ? 2 : 0; if (!mm || dead) return;
    const keep = !!(o && o.keep), S = sv();
    const cx = C.start(mm, keep); finished = C.done; drag = null; exT = null; ex = 0;
    try { X.setParam("a_ex", 0); X.result(null); } catch {}
    if (!keep) { rowN = 0; bars = []; try { if (X.clearRows) X.clearRows(); X.bars([]); } catch {} }
    for (const r of S.recs) r.opShown = -1;
    relayout(S); updZones(S); setDrag(S); refreshGhosts(S); actState(); setFocus(-1); regViews(S); flyTo("area");
    note((cx >= 0 ? `«${SCs[cx].n}» ажлын байрын дасгал цуцлагдлаа. ` : "") + (mm === 2 ? "Угсрах: шалан дээрх эд ангийг чирж тунгалаг ногоон байранд нь ойртуулна (эсвэл сонгоод ногоон байр дээр дарна). Ногоон — одоо суулгаж болох байр; ажилбарыг HUD-ийн товчоор хийнэ."
      : "Задлах: эд анги дээр зөв дарааллаар дарж салгана; ажилбарыг HUD-ийн товчоор хийнэ. Хэмжилттэй эд ангийг салгасны дараа нормтой харьцуулж шийдвэр гаргана."));
    fire("mode", { mode: mm === 1 ? "strip" : "build" }); hudKey = "";
  }
  function stop() {
    if (!C.mx || dead) return; const S = sv(); // өөр ажлын байраас ч зогсооно (бүх ажлын байр угсарсан болно)
    C.stop(); finished = false; drag = null;
    relayout(S); updZones(S); setDrag(S); refreshGhosts(S); actState(); regViews(S); flyTo(views(S)[0].k);
    fire("mode", { mode: "view" }); hudKey = "";
  }
  function explode(t) { if (C.m) stop(); exT = null; ex = clamp(fin(t, 0), 0, 1); try { X.setParam("a_ex", ex); } catch {} fire("explode", { t: ex }); }
  function explodeTo(t, sec = 2.2) { if (C.m) stop(); exT = { from: ex, to: clamp(fin(t, 0), 0, 1), t: 0, d: Math.max(0.05, fin(sec, 2.2)) }; fire("explode", { t: exT.to }); }
  function showScope(si) { SV.forEach((S, i) => { if (S) S.g.visible = i === si; }); }
  // ажлын байрыг шилжүүлэхэд: анимацигүйгээр төлөвт нь шууд тавина (ажилбар ч мөн)
  function snapOps(S) { const st = C.st(S.si); for (const r of S.recs) if (r.R.op) { r.opP = C.m && st[r.R.i] !== 0 ? 1 : 0; r.opV = C.m ? r.opP : exU(S, r.R.i); r.opShown = -1; } }
  function visScope(S, quiet) {
    showScope(S.si);
    if (P.a_sc !== S.s.k && NS > 1) try { X.setParam("a_sc", S.s.k); } catch {}
    { const r = pref(P.a_part); if (!r || r.si !== S.si) try { X.setParam("a_part", pkey(S.si, 0)); } catch {} } // жагсаалт ажлын байрыг дагана
    drag = null; tw.length = 0; setFocus(-1); finished = C.done;
    snapOps(S); layout(S); const st = C.st(S.si); for (const r of S.recs) r.lastSt = st[r.R.i];
    placeAll(S); updZones(S); setDrag(S); refreshGhosts(S); actState(); regViews(S); flyTo(C.m ? "area" : views(S)[0].k, 0.9);
    if (!quiet) { rewriteRows(S); try { X.result(null); } catch {} if (C.done) finish(S); }
    fire("scope", { k: S.s.k }); hudKey = "";
  }
  function use(k, quiet) {
    const si = typeof k === "number" ? k : SCs.findIndex((s) => s.k === String(k)); if (!(si >= 0 && si < NS)) return false;
    if (!C.use(si)) { showScope(si); return false; }
    visScope(sv(si), quiet);
    if (!quiet && C.mx && C.sc !== C.xs) note(`«${SCs[C.xs].n}» ажлын байрт ${C.mx === 1 ? "задлах" : "угсрах"} дасгал үргэлжилж байна — энд зөвхөн үзнэ. Энд дасгал эхлүүлбэл тэр нь цуцлагдана.`);
    return true;
  }
  function reset() {
    if (dead) return; C.reset(); const S = sv(); ex = 0; exT = null; drag = null; tw.length = 0; finished = false; rowN = 0; bars = [];
    try { X.setParam("a_ex", 0); } catch {}
    for (const r of S.recs) r.lastSt = 0;
    snapOps(S); setFocus(-1); layout(S); placeAll(S); updZones(S); setDrag(S); refreshGhosts(S); actState(); hudKey = "";
  }

  /* ---- дарах, чирэх ---- */
  if (V.pick) V.pick((obj) => {
    if (dead) return; const S = sv();
    if (!obj) { setFocus(-1); return; }
    const hh = recAt(S, obj);
    if (!hh) { fire("pick", { obj }); return; }
    if (hh.g != null) {
      if (C.m !== 2 || C.done) return;
      const G = S.recs[hh.g].R, f = focus >= 0 ? S.recs[focus] : null, st = C.st();
      if (!f || f.R.op || f.R.fixed || st[f.R.i] === 0) { choose(hh.g); note(`Тунгалаг байр — «${G.nn}». Шалан дээрх эд ангийг чирж ойртуулах эсвэл сонгоод энд дарж суулгана.`); return; }
      doInstall(f.R.i, hh.g, "click"); sync(); return;
    }
    const i = hh.i, R = S.recs[i].R; choose(i);
    if (!C.m || C.done) return;
    if (C.m === 1) { doRemove(i); sync(); }
    else if (R.fixed || R.op) { doInstall(i, i, "click"); sync(); }
  });
  const okP = (q) => !!q && Number.isFinite(q.x) && Number.isFinite(q.z);
  function snapBack(S, r) { for (let k = tw.length - 1; k >= 0; k--) if (tw[k].r === r) tw.splice(k, 1); const par = target(S, r, _v, _q); if (r.obj.parent !== par) par.add(r.obj); r.obj.position.copy(_v); r.obj.quaternion.copy(_q); r.obj.updateMatrixWorld(true); }
  function dragTo(d, q) { const S = d.S, a = S.area, M = 0.95; _v.set(clamp(q.x + d.ox, Math.min(a.x[0], S.model.min.x) - M, Math.max(a.x[1], S.model.max.x) + M), d.wy, clamp(q.z + d.oz, Math.min(a.z[0], a.z[1], S.model.min.z) - M, Math.max(a.z[0], a.z[1], S.model.max.z) + M)); S.g.worldToLocal(_v); d.r.obj.position.copy(_v); }
  if (V.drag) V.drag((ph, obj, q) => {
    // end/cancel-ийг хамгаалалтаас өмнө: чирэлт үргэлж цэвэрлэгдэж, эд анги «агаарт» гацахгүй
    if (ph === "end" || ph === "cancel") {
      const d = drag; drag = null; if (!d || dead) return;
      const S = d.S, r = d.r, i = S.recs.indexOf(r); hudKey = "";
      if (S !== sv() || i < 0 || C.st(S.si)[i] === 0) return;
      if (ph === "cancel") { snapBack(S, r); return; }
      if (C.m !== 2 || C.done) { tweenTo(S, r, 0.4); return; }
      if (okP(q)) dragTo(d, q);
      r.obj.updateMatrixWorld(true); const cur = r.obj.localToWorld(_v3.copy(r.cl)).clone();
      let best = -1, bd = Infinity;
      const st = C.st(S.si);
      for (const g of S.recs) {
        if (!g.obj || g.R.op || g.R.fixed || st[g.R.i] === 0) continue;
        g.par.updateWorldMatrix(true, false); const hc = g.par.localToWorld(_v.copy(g.hc));
        const dxz = Math.hypot(cur.x - hc.x, cur.z - hc.z), thr = Math.max(0.3, 0.16 * g.size.length());
        let sd = Infinity; try { sd = V.screenDist ? V.screenDist(cur, hc) : Infinity; } catch {}
        const score = dxz < thr ? dxz / thr : sd < 44 && Math.hypot(dxz, cur.y - hc.y) < Math.max(1.2, 0.6 * g.size.length()) ? 0.5 + sd / 88 : Infinity;
        if (score < bd) { bd = score; best = g.R.i; }
      }
      if (best >= 0) { doInstall(i, best, "drag"); sync(); return; }
      tweenTo(S, r, 0.45); return;
    }
    if (dead || C.m !== 2 || C.done || C.q >= 0) { drag = null; return ph === "start" ? false : undefined; }
    if (ph === "start") {
      const S = sv(), hh = obj ? recAt(S, obj) : null; if (!hh || hh.i == null) return false;
      const r = S.recs[hh.i]; if (!r.obj || r.R.op || r.R.fixed || C.st()[hh.i] === 0 || !okP(q)) return false;
      if (r.obj.parent !== S.g) { S.g.updateWorldMatrix(true, false); S.g.attach(r.obj); }
      r.obj.getWorldPosition(_v); S.g.localToWorld(_v2.copy(r.slot));
      for (let k = tw.length - 1; k >= 0; k--) if (tw[k].r === r) tw.splice(k, 1);
      drag = { S, r, ox: _v.x - q.x, oz: _v.z - q.z, wy: _v2.y + 0.12 }; choose(hh.i);
    } else if (ph === "move" && drag) {
      if (C.st(drag.S.si)[drag.S.recs.indexOf(drag.r)] === 0) { drag = null; return; }
      if (okP(q)) dragTo(drag, q);
    }
  }, { plane: "ground" });

  /* ---- HUD ---- */
  const hudEl = V.hud(null);
  const onHud = (e) => {
    const b = e.target && e.target.closest ? e.target.closest("button") : null; if (!b || dead) return;
    if (b.dataset.asm) { e.preventDefault(); decideUI(VK.indexOf(b.dataset.asm)); }
    else if (b.dataset.asmop != null) { e.preventDefault(); const i = parseInt(b.dataset.asmop, 10), S = sv(); if (i >= 0 && i < S.recs.length && S.recs[i].R.op) { choose(i, true); actOn(i); sync(); } }
  };
  if (hudEl && hudEl.addEventListener) hudEl.addEventListener("click", onHud);
  const small = () => { const c = V.renderer && V.renderer.domElement; return !!c && c.clientWidth > 0 && (c.clientWidth < 560 || c.clientHeight < 420); };
  function cardHtml(S, i, sm) {
    const R = S.recs[i].R, vs = C.vals()[i], ph = C.m === 1 ? "strip" : "build";
    let h = `<div style="font-weight:800">${esc(R.nn)}${R.ru && !sm ? ` <span style="opacity:.75;font-weight:600">(${esc(R.ru)})</span>` : ""}</div>`;
    R.checks.forEach((c, ci) => { if (c.on === ph) h += `<div>${esc(c.n)}${c.model ? "*" : ""}: <b>${esc(valTxt(c, vs[ci].v))}</b> <span style="opacity:.75">(${esc(normTxt(c, !sm))}${!sm && c.tool ? "; " + esc(c.tool) : ""})</span></div>`; });
    if (!sm && R.checks.some((c) => c.on === ph && (c.model || c.fixModel))) h += `<div style="opacity:.7">* сургалтын загвар</div>`;
    const fN = vName(S.si, i, 1, ph), rN = vName(S.si, i, 2, ph), hf = fN !== VERD[1], hr = rN !== VERD[2];
    if (!sm && (hf || hr)) h += `<div style="opacity:.8">${hf ? `${VERD[1]}: ${esc(fN)}` : ""}${hf && hr ? " · " : ""}${hr ? `${VERD[2]}: ${esc(rN)}` : ""}</div>`;
    return h + `<div><button data-asm="ok" title="${VERD[0]}">${VERD[0]}</button><button data-asm="fix" title="${esc(fN)}">${VERD[1]}</button><button data-asm="rep" title="${esc(rN)}">${VERD[2]}</button></div>`;
  }
  function hudHtml(S, sm) {
    const st = C.st(), ps = S.s.parts, f = focus >= 0 ? ps[focus] : null;
    if (!C.m) {
      let h = sm ? "" : `<div style="font-weight:800">${esc(S.s.n)}${D.level ? ` · ${esc(D.level)}` : ""}</div><div style="opacity:.9">${esc(D.intro || "«Задралын зэрэг»-ээр задалж, эд анги дээр дарж үүргийг нь уншаарай. «Задлах дасгал» — дараалал ба хэмжилт, «Угсрах дасгал» — буцааж угсрах.")}</div>`;
      if (C.mx) h += (h ? "<hr>" : "") + `<div style="color:#fbbf24">${sm ? "" : "Дасгал: "}«${esc(SCs[C.xs].n)}» — ${C.mx === 1 ? "задлах" : "угсрах"}, <b data-asmt>${fmtT(C.t)}</b>${sm ? "" : " (тийш буцаж үргэлжлүүлнэ)"}</div>`;
      if (f) h += (h ? "<hr>" : "") + `<div><b>${esc(f.op ? f.n : f.nn)}</b>${f.ru && !sm ? ` <span style="opacity:.75">(${esc(f.ru)})</span>` : ""}</div>` + (!sm && f.info ? `<div style="opacity:.9">${esc(f.info)}</div>` : "");
      return h;
    }
    const tot = ps.filter((R) => !R.fixed).length, cnt = ps.filter((R) => !R.fixed && (C.m === 1 ? st[R.i] !== 0 : st[R.i] === 0)).length, sc = C.score(), md = C.m === 1 ? "Задлах" : "Угсрах";
    let h = "";
    if (sm) { if (C.q < 0 || C.done) h = `<div><b>${md} ${cnt}/${tot}</b> · <span data-asmt>${fmtT(C.t)}</span> · алдаа <b>${sc.e}</b>${sc.n ? ` · шийдвэр <b>${sc.ok}/${sc.n}</b>` : ""}${C.done ? ` · <span style="color:#fbbf24">${STAR(sc.stars)}</span>` : ""}</div>`; }
    else h = `<div style="font-weight:800">${md} дасгал · ${esc(S.s.n)} · ${cnt}/${tot}</div><div>${C.q < 0 ? `Хугацаа <b data-asmt>${fmtT(C.t)}</b> · ` : ""}Алдаа <b>${sc.e}</b> · Туслалцаа <b>${sc.h}</b>${sc.n ? ` · Шийдвэр <b>${sc.ok}/${sc.n}</b>` : ""}</div>` + (C.done ? `<div style="color:#fbbf24;font-weight:800">${STAR(sc.stars)} Дууслаа!</div>` : "");
    if (C.done) return h;
    if (C.q >= 0) return h + (h ? "<hr>" : "") + cardHtml(S, C.q, sm);
    const ops = ps.filter((R) => R.op && (C.m === 1 ? st[R.i] === 0 && (!sm || C.canRemove(R.i).ok) : st[R.i] !== 0 && (!sm || C.canInstall(R.i).ok)));
    if (ops.length) h += `<div>${ops.map((R) => `<button data-asmop="${R.i}">${esc(C.m === 1 ? R.n : R.nb)}</button>`).join("")}</div>`;
    if (f && !sm) {
      const tool = C.m === 1 ? f.tool.s : f.tool.b, deps = C.m === 2 && f.dep.length ? f.dep.map((k) => ps[k].op ? ps[k].nb : ps[k].n) : [];
      h += `<hr><div><b>${esc(f.op ? (C.m === 2 ? f.nb : f.n) : f.nn)}</b>${f.ru ? ` <span style="opacity:.75">(${esc(f.ru)})</span>` : ""}</div>` +
        (tool ? `<div style="opacity:.9">Багаж: ${esc(tool)}</div>` : "") + (C.m === 2 && f.fit ? `<div style="opacity:.9">Шаардлага: <b>${esc(f.fit)}</b></div>` : "") +
        (deps.length ? `<div style="opacity:.8">Өмнө нь: ${esc([...new Set(deps)].slice(0, 4).join(", "))}</div>` : "");
    } else if (!sm && !f) h += `<div style="opacity:.85">${C.m === 2 ? "Шалан дээрх эд ангийг чирж тунгалаг ногоон байранд нь ойртуулна." : "Эд анги дээр дарж салгана; хэмжилттэй эд ангийн дараа шийдвэр гаргана."}</div>`;
    return h;
  }
  function updHud() {
    if (dead) return;
    const S = sv(), sm = small();
    // цаг HUD-ийн түлхүүрт орохгүй (секунд тутам дахин бүтээвэл товчны даралт алдагдана) — [data-asmt]-д textContent-оор
    const key = [C.sc, C.m, C.mx, C.xs, C.done, C.q, C.st().join(""), C.score().e, C.score().h, C.score().n, focus, sm].join("|");
    if (key !== hudKey) { hudKey = key; try { V.hud(hudHtml(S, sm) || null, "tl"); } catch {} }
    const tn = hudEl && hudEl.querySelector ? hudEl.querySelector("[data-asmt]") : null;
    if (tn) { const ts = fmtT(C.t); if (tn.textContent !== ts) tn.textContent = ts; }
  }

  /* ---- гэрээний хэсэг ---- */
  const params = () => [
    ...(NS > 1 ? [{ k: "a_sc", n: "Ажлын байр", opts: SCs.map((s) => [s.k, s.n]), v: SCs[C.sc].k }] : []),
    { k: "a_ex", n: "Задралын зэрэг", min: 0, max: 1, step: 0.01, v: 0 },
    { k: "a_part", n: "Эд анги сонгох", opts: SCs.flatMap((s, si) => s.parts.map((R) => [pkey(si, R.i), (NS > 1 ? s.k + " · " : "") + (R.op ? "⚙ " + R.n : R.nn)])), v: pkey(C.sc, 0) },
  ];
  const actions = () => [
    { k: "a_explode", n: "Задлах", icon: "shuffle", pri: true }, { k: "a_assemble", n: "Угсрах", icon: "reset" },
    { k: "a_strip", n: "Задлах дасгал", icon: "timer" }, { k: "a_build", n: "Угсрах дасгал", icon: "timer" },
    { k: "a_act", n: "Сонгосныг салгах / суулгах", icon: "check" }, { k: "a_hint", n: "Туслалцаа", icon: "info" },
    { k: "a_ok", n: VERD[0], icon: "check" }, { k: "a_fix", n: VERD[1], icon: "rec" }, { k: "a_rep", n: VERD[2], icon: "x" },
  ];
  function onParam(k, v) {
    if (k === "a_sc") { use(String(v)); return true; }
    if (k === "a_ex") { if (!C.m) { exT = null; ex = clamp(fin(v, 0), 0, 1); fire("explode", { t: ex }); } return true; }
    if (k === "a_part") {
      const r = pref(v); if (!r) return true;
      if (r.si !== C.sc) use(r.si); if (focus !== r.i) choose(r.i); return true;
    }
    return false;
  }
  function onAction(k) {
    switch (k) {
      case "a_explode": explodeTo(1); return true;
      case "a_assemble": explodeTo(0); return true;
      case "a_strip": if (C.m === 1 && !C.done) stop(); else start("strip"); return true;
      case "a_build": if (C.m === 2 && !C.done) stop(); else start("build", { keep: C.m === 1 }); return true;
      case "a_act": act(); return true;
      case "a_hint": hint(); return true;
      case "a_ok": decideUI(0); return true;
      case "a_fix": decideUI(1); return true;
      case "a_rep": decideUI(2); return true;
    }
    return false;
  }
  function read() {
    const S = sv(), sc = C.score(), ps = S.s.parts, st = C.st(), tot = ps.filter((R) => !R.fixed).length, cnt = ps.filter((R) => !R.fixed && st[R.i] === 0).length, f = focus >= 0 ? ps[focus] : null;
    return [
      ["Ажлын байр", S.s.n],
      ["Горим", C.m === 1 ? "Задлах дасгал" : C.m === 2 ? "Угсрах дасгал" : C.mx ? `Үзэх (дасгал «${SCs[C.xs].n}»-д)` : ex > 0.001 ? "Задралын харагдац" : "Угсарсан байдал"],
      ["Төлөв", C.done ? "Дууссан" : C.q >= 0 ? "Хэмжилтийн шийдвэр хүлээж байна" : C.m ? "Явагдаж байна" : "—"],
      ["Суусан эд анги", `${cnt} / ${tot}`], ["Хугацаа", fmtT(C.t)], ["Дарааллын алдаа", String(sc.e)], ["Туслалцаа", String(sc.h)],
      ["Шийдвэр (зөв / нийт)", sc.n ? `${sc.ok} / ${sc.n}` : "—"], ["Буруу «Тэнцсэн»", String(sc.fa)],
      ["Үнэлгээ", C.done && C.m ? STAR(sc.stars) : "—"], ["Сонгосон", f ? (f.op ? (C.m === 2 ? f.nb : f.n) : f.nn) : "—"],
    ];
  }
  const opMoving = () => { const S = SV[C.sc]; return !!S && S.recs.some((r) => r.R.op && (C.m ? Math.abs(r.opP - (C.st()[r.R.i] !== 0 ? 1 : 0)) > 1e-3 : Math.abs(r.opV - exU(S, r.R.i)) > 1e-3)); };
  const busy = () => C.run || tw.length > 0 || !!exT || C.q >= 0 || opMoving();
  function load(s) {
    if (dead || !s || typeof s !== "object") return;
    const pSc = C.sc, pM = C.m;
    if (!C.load(s)) return;
    const S = sv(); if (C.sc !== pSc) visScope(S, true); else showScope(C.sc);
    if (drag && (C.m !== 2 || C.done || C.st()[S.recs.indexOf(drag.r)] === 0 || drag.S !== S)) drag = null;
    exT = null; ex = C.m ? 0 : clamp(fin(P.a_ex, 0), 0, 1);
    relayout(S, 0.6); updZones(S); setDrag(S); refreshGhosts(S); actState(); hudKey = ""; finished = C.done;
    if (C.m !== pM || C.sc !== pSc) regViews(S);
    if (focus >= S.recs.length) setFocus(-1);
    if (focus < 0 && Number.isInteger(s.f) && s.f >= 0 && s.f < S.recs.length) choose(s.f, true); // сонголтгүй бол хамтрагчийнхыг авна
    fire("sync", {});
  }
  function tick(dt) {
    if (dead) return;
    dt = clamp(fin(dt, 0), 0, 0.1); t0 += dt; C.tick(dt);
    const S = sv();
    if (exT) { exT.t += dt / exT.d; ex = lerp(exT.from, exT.to, sstep(exT.t)); if (exT.t >= 1) { ex = exT.to; exT = null; } try { X.setParam("a_ex", +ex.toFixed(3)); } catch {} }
    const asp = (V.camera && V.camera.aspect) || 1.6;
    if (Math.abs(asp - asp0) > 0.01) { const flip = (asp < 0.9) !== (asp0 < 0.9); asp0 = asp; if (C.m && flip) relayout(S, 0.4); updZones(S); regViews(S); }
    const st = C.st();
    for (const r of S.recs) {
      if (!r.R.op) continue;
      if (C.m === 0) { const g = exU(S, r.R.i); r.opV += clamp(g - r.opV, -dt / 0.7, dt / 0.7); if (Math.abs(g - r.opV) < 0.02 && !exT) r.opV = g; r.opP = r.opV; }
      else { const goal = st[r.R.i] !== 0 ? 1 : 0; r.opP = goal > r.opP ? Math.min(goal, r.opP + dt / 1.3) : Math.max(goal, r.opP - dt / 1.3); r.opV = sstep(r.opP); }
      if (r.R.run && Math.abs(r.opV - r.opShown) > 1e-4) { r.opShown = r.opV; try { r.R.run(r.opV); } catch (err) { console.error(err); } }
    }
    for (let i = tw.length - 1; i >= 0; i--) {
      const w = tw[i]; if (w.S !== S) { tw.splice(i, 1); continue; }
      w.t += dt / w.dur; const u = sstep(w.t), par = target(S, w.r, _v, _q), o = w.r.obj;
      if (o.parent !== par) { par.updateWorldMatrix(true, false); par.attach(o); w.from.copy(o.position); w.q0.copy(o.quaternion); }
      o.position.lerpVectors(w.from, _v, u); o.position.y += Math.sin(Math.PI * Math.min(1, w.t)) * w.arc; o.quaternion.slerpQuaternions(w.q0, _q, u);
      if (w.t >= 1) { o.position.copy(_v); o.quaternion.copy(_q); tw.splice(i, 1); }
    }
    placeAll(S);
    if (C.m === 2 && !C.done) ghostMat.opacity = 0.2 + 0.14 * Math.sin(t0 * 4.2);
    if (focus >= 0 && (tw.length || drag || exT || C.m === 0)) placeAnchor(S.recs[focus]);
    updHud();
  }
  function state(k) {
    let si = C.sc, pk = String(k); if (pk.includes(".")) { const [a, b] = pk.split("."); si = SCs.findIndex((s) => s.k === a); pk = b; }
    const s = SCs[si], R = s && s.byK.get(pk); if (!R) return null;
    const vs = C.vals(si)[R.i], vals = {}; R.checks.forEach((c, ci) => { vals[c.k] = vs[ci].v; });
    return { st: C.st(si)[R.i], vals, truth: VK[C.truth(R.i, C.m === 2 ? "build" : "strip", si)] };
  }
  function box(kind) {
    const S = sv();
    if (kind === "area") return ch(gameBox(S));
    const R = S.s.byK.get(String(kind)); if (R && S.recs[R.i].obj) return ch(boxOf(S.recs[R.i].obj, new T.Box3()));
    return ch(S.model);
  }
  function dispose() {
    if (dead) return; dead = true;
    try { V.pick(null); V.drag(null); V.highlight(null); } catch {}
    if (hudEl && hudEl.removeEventListener) hudEl.removeEventListener("click", onHud);
    try { V.hud(null); } catch {}
    for (const L of [info, ...zLbl]) try { L.remove(); } catch {}
    for (const S of SV) if (S) for (const r of S.recs) { if (r.ghost) { r.ghost.removeFromParent(); r.ghost.geometry.dispose(); r.ghost = null; } if (r.obj) r.obj.userData.drag = false; }
    for (const m of zMesh) { m.removeFromParent(); m.material.dispose(); }
    zGeo.dispose(); for (const a of zAnch) a.removeFromParent(); anchor.removeFromParent();
    tw.length = 0; drag = null; exT = null;
  }

  { const S = sv(); asp0 = (V.camera && V.camera.aspect) || 1.6; snapOps(S); layout(S); placeAll(S); actState(); regViews(S); }
  return {
    get mode() { return C.m === 1 ? "strip" : C.m === 2 ? "build" : "view"; }, get done() { return C.done; }, get ex() { return ex; },
    get scope() { return SCs[C.sc].k; }, get pending() { return C.q >= 0 ? SCs[C.sc].parts[C.q].k : null; },
    get keys() { return SCs[C.sc].parts.map((R) => R.k); },
    isIn: (k) => { const R = SCs[C.sc].byK.get(String(k)); return R ? C.isIn(R.i) : false; },
    cols: ["№", "Эд анги", "Хэмжилт", "Утга", "Норм", "Шийдвэр", "Үнэлгээ"],
    chart: { x: "Хэмжилт (протоколын №)", y: "Нормын ашиглалт, %", type: "line", series: [], yr: [0, 150], lines: [{ y: 100, n: "нормын хязгаар", c: "#dc2626" }] },
    use: (k) => use(k, false), explode, explodeTo, start, stop, reset,
    select: (k) => { const S = sv(), R = S.s.byK.get(String(k)); if (R) choose(R.i); },
    act, decide: (v) => decideUI(typeof v === "number" ? v : VK.indexOf(String(v))), hint,
    params, actions, onParam, onAction, read, busy, snap: () => { const o = C.snap(); o.f = focus; return o; }, load, tick, dispose, state, score: () => C.score(),
    views: () => views(sv()), group: (k) => { const si = k == null ? C.sc : SCs.findIndex((s) => s.k === String(k)); return si >= 0 ? sv(si).g : null; },
    obj: (k) => { const S = sv(), R = S.s.byK.get(String(k)); return R ? S.recs[R.i].obj : null; },
    box, frame: (k, sec) => { const S = sv(), R = S.s.byK.get(String(k)); if (R) frameRec(S, R.i, sec); },
  };
}

window.SGProAsm = Object.freeze({ create, selftest, fit, version: 2 });
})();
