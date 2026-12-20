/* surgalt.mn — лабораторийн хөдөлгүүр «mbio»: микробиологи (ангилал «Микробиологи») — 10 горим.
   scope   — гэрлийн микроскопын оптик: M = Mоб·Mок, NA, Аббе d = λ/(NAоб+NAконд), Рэлей d = 0.61λ/NA, иммерсийн тос,
             Кёлерийн гэрэлтүүлэг, окуляр микрометрийн калибровк (100/Mоб мкм/хуваалт), ашигтай ба хоосон томруулалт
   morph    — эсийн хэлбэр, байршил, бүтэц (капсул, ташуур, спор): хэмжилт (окуляр микрометр) → дихотом түлхүүрээр бүлэг тодорхойлох
   culture  — тэжээлт орчин: найрлага, агар %, pH, автоклав (121 °C / 15 мин), асептик тарилт, 4 талбайн зураас → тусгаарласан колони
   stain    — будах аргуудын харьцуулалт (энгийн, сөрөг, спорын, хүчилд тэсвэртэй, капсул): алхмын хугацаа, бэхэлгээ, алдааны нөлөө
   ident    — биохимийн тестийн профиль → Байесын постериор (ижил төстэй байдлын индекс, энтропи), дараагийн хамгийн мэдээлэлтэй тест
   env      — орчны хүчин зүйл: Ratkowsky ба Rosso (CTMI) кардинал загвар, γ-үржвэр (T, pH, aw, O₂) → µ, лаг, үеийн хугацаа
   count    — тоон шинжилгээ: шингэлэлтийн цуврал, цутгамал/тараамал/мембран шүүлт/MPN, 25–250 дүрэм, ΣC/[(n₁+0.1n₂)d], 95 % ИЗ
   steril   — халдваргүйжүүлэлт ба ариутгал: Чик–Уотсон k·Cⁿ·t, UV тун, D ба z утга, F₀, SAL 10⁻⁶, EN 1276/13704 шалгуур
   food     — хүнсний заагч бичил биетэн (нийт аэроб тоо, Enterobacteriaceae, мөөгөнцөр/хөгц): дээж бэлтгэл → тоолол → m/M шалгуур
   mol      — 16S рРНХ-ээр таних: праймерын сонголт (V3–V4, V4, бүтэн), Tm ба залгах температур, ампликон, ижил төстэй % (98.7/95 %)
   Бүх өсгөвөрлөлт сургалтын түвшний, заагч ба хоргүй омгуудаар; эмгэг төрүүлэгчийн жор агуулаагүй.
   Гэрээ, X туслахуудын тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм. Санамсаргүй тоо — зөвхөн seed-тэй mulberry32 (snap/load-д хадгална);
   tick дотор геометр, материал үүсгэхгүй; канвасыг өгөгдөл өөрчлөгдөхөд л, ≤ 10 Гц шинэчилнэ. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : a >= 1 ? 2 : 3)); };
const grp = (v) => Number.isFinite(v) ? String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, " ") : "—";
const sup = (n) => String(n).split("").map((c) => c === "-" ? "⁻" : "⁰¹²³⁴⁵⁶⁷⁸⁹"[+c] ?? c).join("");
const sci = (v, d = 2) => { if (!(v > 0) || !Number.isFinite(v)) return "0"; const e = Math.floor(Math.log10(v)), m = v / 10 ** e; return `${m.toFixed(d)}·10${sup(e)}`; };
const pct = (v, d = 1) => nf(v * 100, d) + " %";
// seed-тэй санамсаргүй тоо (mulberry32) — хамтрагчид ижил дээж харна
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  f.u = (a, b) => a + f() * (b - a);
  return f;
}
const newSeed = () => (Math.random() * 2 ** 31) >>> 0;
const shuffle = (a, r) => { for (let i = a.length - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; const t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
// Пуассоны түүвэр (тоолол), λ > 60 бол хэвийн ойролцоолол
const pois = (r, lam) => { lam = fin(lam, 0); if (lam <= 0) return 0; if (lam > 60) return Math.max(0, Math.round(lam + Math.sqrt(lam) * r.g())); const e = Math.exp(-lam); let k = 0, p = r(); while (p > e && k < 2000) { k++; p *= r(); } return k; };
const erf = (x) => { const s = Math.sign(x); x = Math.abs(x); const t = 1 / (1 + 0.3275911 * x); return s * (1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x)); };
const Phi = (z) => 0.5 * (1 + erf(z / Math.SQRT2));
const isLow = () => innerWidth < 760 || (navigator.deviceMemory || 8) < 4;
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += fin(dt, 0)) >= 1 / hz ? ((a = 0), true) : false); };
const has = (o, k) => typeof k === "string" && Object.hasOwn(o, k);        // load()-оос ирэх түлхүүрийг шүүх
const pickKey = (o, k, d) => has(o, k) ? k : d;
const iclamp = (v, n) => clamp(Math.floor(fin(v, 0)), 0, Math.max(0, n - 1));

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const HASF = (() => { try { return "filter" in CanvasRenderingContext2D.prototype; } catch { return false; } })();
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; if (o.halo) { c.strokeStyle = o.halo; c.lineWidth = o.hw || 4; c.lineJoin = "round"; c.strokeText(s, x, y); } c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
// өргөнд багтаах: фонтыг жижигрүүлж, хэрэгтэй бол таслана (канвасын хүрээнээс хэтрэхгүй)
function fitTxt(c, s, x, y, maxW, o = {}) {
  let px = o.px || 16; const w = o.w || 700;
  c.font = F(px, w);
  while (px > 8 && c.measureText(s).width > maxW) { px -= 1; c.font = F(px, w); }
  let str = String(s);
  while (str.length > 2 && c.measureText(str).width > maxW) str = str.slice(0, -2) + "…";
  txt(c, str, x, y, Object.assign({}, o, { f: F(px, w) }));
}
// самбарын мөр: нэр — утга (канвасын өргөнөөс хэтрэхгүй)
function kv(c, k, v, x, y, w, o = {}) { txt(c, k, x, y, { f: o.kf || F(17, 600), c: o.kc || "#94a3b8" }); txt(c, v, x + w, y, { f: o.vf || F(19), c: o.vc || "#e2e8f0", a: "right" }); }
const blurOn = (c, px) => { if (HASF) c.filter = px > 0.25 ? `blur(${nf(px, 2)}px)` : "none"; };
const blurOff = (c) => { if (HASF) c.filter = "none"; };

/* ---------- 3D туслах ---------- */
const _m4 = T ? new T.Matrix4() : null, _v = T ? new T.Vector3() : null, _q = T ? new T.Quaternion() : null, _s3 = T ? new T.Vector3() : null, UPV = T ? new T.Vector3(0, 1, 0) : null;
function imesh(X, geo, mt, n, parent) { const m = new T.InstancedMesh(geo, mt, n); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; (parent || X.g).add(m); return m; }
function put(im, i, x, y, z, sx = 1, sy = 1, sz = 1, ry = 0) { _q.setFromAxisAngle(UPV, ry); _m4.compose(_v.set(x, y, z), _q, _s3.set(sx, sy, sz)); im.setMatrixAt(i, _m4); }
function hide(im, i) { _m4.makeScale(0, 0, 0); im.setMatrixAt(i, _m4); }
// хөлтэй дэлгэц (X.screen): {g, scr} — ихэнх горимын тоон самбар
function panel(X, w, h, y0, o = {}) {
  const g = new T.Group(), scr = X.screen(w, h, { px: o.px || 820, bg: o.bg || "#0b1220" });
  const back = X.rbox(w + 0.16, h + 0.16, 0.09, 0.03, "#1f2937", { r: 0.5 }); back.position.set(0, y0 - 0.08, -0.06); g.add(back);
  scr.mesh.position.set(0, y0 + h / 2, 0); g.add(scr.mesh);
  if (y0 > 0.05) { const leg = X.cyl(0.05, 0.07, y0, "#475569", { m: 0.5 }); leg.position.z = -0.07; g.add(leg); const ft = X.box(Math.min(1.3, w * 0.5), 0.05, 0.5, "#334155"); ft.position.z = -0.07; g.add(ft); }
  return { g, scr };
}
// өнгөний шатлал: pal(X, [...], n) → (t ∈ [0,1]) → THREE.Color (дахин ашиглагдана)
function pal(X, stops, n = 40) {
  const cs = stops.map((h) => X.col(h)), out = [];
  for (let i = 0; i < n; i++) { const t = i / (n - 1) * (cs.length - 1), k = Math.min(cs.length - 2, Math.floor(t)); out.push(cs[k].clone().lerp(cs[k + 1], t - k)); }
  return (t) => out[clamp(Math.round(fin(t) * (n - 1)), 0, n - 1)];
}
const HEAT = ["#1e3a8a", "#0ea5e9", "#22c55e", "#facc15", "#ef4444"];
// лабораторийн нийтлэг эд: микротүүвэрлэгч, инокуляцийн гогцоо, дээжийн лонх
function pipette(X, c = "#16a34a") {
  const g = new T.Group();
  g.add(X.cyl(0.075, 0.1, 1.05, c, { r: 0.4 }));
  const t = X.cyl(0.055, 0.03, 0.42, "#e2e8f0", { r: 0.3, op: 0.85 }); t.position.y = -0.42; t.rotation.x = Math.PI; g.add(t);
  const pl = X.cyl(0.06, 0.06, 0.12, "#111827"); pl.position.y = 1.05; g.add(pl);
  return g;
}
function loopTool(X) {
  const g = new T.Group();
  g.add(X.cyl(0.05, 0.055, 0.95, "#1f2937", { r: 0.5, m: 0.3 }));
  const w = X.cyl(0.018, 0.018, 0.5, "#cbd5e1", { m: 0.9, r: 0.2 }); w.position.y = 0.95; g.add(w);
  const ring = new T.Mesh(new T.TorusGeometry(0.075, 0.016, 8, 24), X.mat("#cbd5e1", { m: 0.9, r: 0.2 })); ring.position.y = 1.52; g.add(ring);
  return g;
}

const M = {};

/* ======================= scope — гэрлийн микроскопын оптик ======================= */
M.scope = (X) => {
  const P = X.p;
  const OBJ = { "4": { m: 4, na: 0.10, oil: 0, wd: 17.1, c: "#e5e7eb" }, "10": { m: 10, na: 0.25, oil: 0, wd: 4.3, c: "#facc15" },
    "40": { m: 40, na: 0.65, oil: 0, wd: 0.52, c: "#38bdf8" }, "100": { m: 100, na: 1.25, oil: 1, wd: 0.13, c: "#f8fafc" } };
  const OCU = { "10": { m: 10, fn: 20 }, "15": { m: 15, fn: 16 } };
  // дээж: [нэр, онцлох хэмжээ мкм, лавлах хэмжээний SD]
  const SPEC = { mic: ["Объект-микрометр (1 хуваалт = 10 мкм)", 10, 0], yst: ["Мөөгөнцрийн нойтон дээж", 5.6, 0.85],
    smr: ["Заагч бичил биетний будсан түрхэц", 2.2, 0.38], dia: ["Шалгах диатом (зураас 0.45 мкм)", 0.45, 0] };
  const heat = pal(X, HEAT);
  let seed = 1, fseed = 1, cal = {}, meas = null, kohler = 0, oil = false, dirty = true, objs = [];
  const g10 = gate(10);

  /* ---- оптикийн загвар ---- */
  function opt() {
    const O = OBJ[pickKey(OBJ, P.obj, "10")], E = OCU[pickKey(OCU, P.oc, "10")];
    const nMed = oil ? 1.515 : 1.0, lam = clamp(+P.lam, 380, 720) / 1000;           // мкм
    const naMax = nMed * 0.95;                                                      // хуурай орчинд NA ≤ ~0.95
    const naO = Math.min(O.na, naMax), naC = Math.min(clamp(+P.nac, 0.05, 1.3), naMax);
    const dRay = 0.61 * lam / Math.max(0.02, naO), dAbbe = lam / Math.max(0.04, naO + naC);
    const Mt = O.m * E.m, fov = E.fn * 1000 / O.m;                                  // талбайн голч, мкм
    const dof = lam * nMed / (naO * naO) + nMed * 150 / (Mt * naO);                 // мкм (долгион + нүдний)
    const ratio = naC / Math.max(0.02, naO);
    const contrast = clamp(1 - 1.5 * Math.abs(ratio - 0.75) - (kohler < 3 ? 0.3 : 0), 0.12, 1);
    const bright = clamp((naO / Mt) ** 2 / (0.25 / 100) ** 2 * (clamp(+P.illum, 5, 100) / 100) * (0.45 + 0.55 * clamp(ratio, 0, 1)) * (O.oil && !oil ? 0.4 : 1), 0, 1.4);
    const dz = Math.abs(clamp(+P.foc, -6, 6));                                      // расфокус, мкм
    const blur = Math.sqrt(dAbbe * dAbbe + (2 * dz * naO / nMed) ** 2) + (O.oil && !oil ? 0.9 : 0);
    const uMin = 500 * naO, uMax = 1000 * naO;
    return { O, E, Mt, naO, naC, dRay, dAbbe, fov, dof, contrast, bright, blur, uMin, uMax, lam, nMed, ratio, dry: !!O.oil && !oil };
  }

  /* ---- 3D тавцан ---- */
  const mic = X.microscope(); X.add(mic.g, -1.0, 0, 0.1);
  X.label("Гэрлийн микроскоп", [-1.0, 5.0, 0.1]);
  const tur = mic.turret;
  const oilB = X.bottle({ r: 0.2, h: 0.62, color: "#1e3a8a", cap: "#0f172a", label: "Иммерс" }); X.add(oilB, 1.9, 0, 1.9); X.tag(oilB, "Иммерсийн тос (n = 1.515)");
  const box = X.rbox(1.5, 0.3, 1.0, 0.05, "#1e293b"); X.add(box, 2.9, 0, 1.1); X.tag(box, "Бэлдмэлийн хайрцаг");
  for (let i = 0; i < 4; i++) { const s = X.box(1.2, 0.02, 0.32, "#dbeafe", { op: 0.75 }); X.add(s, 2.9, 0.31 + i * 0.03, 0.8 + i * 0.16); }
  const lensCups = Object.values(OBJ).map((o, i) => { const a = i * Math.PI / 2; const ring = new T.Mesh(new T.TorusGeometry(0.1, 0.022, 8, 18), X.mat(o.c, { m: 0.6, r: 0.3 })); ring.rotation.x = Math.PI / 2; ring.position.set(Math.sin(a) * 0.24, -0.42, Math.cos(a) * 0.24); tur.add(ring); return ring; });
  const drop = X.sphere(0.055, "#93c5fd", { op: 0.8, seg: 12 }); X.add(drop, -1.0, 1.73, 0.35); drop.visible = false;
  const pnl = panel(X, 3.5, 2.3, 1.1, { px: 860 }); X.add(pnl.g, 4.3, 0, -1.6, -0.5);
  X.label("Оптикийн тооцоо", [4.3, 3.7, -1.6]);
  const oc = X.overlay({ title: "Окулярын харагдац", round: true, w: 340, h: 340 });

  /* ---- окулярын харагдац ---- */
  function genField() {
    const r = rng(fseed), kind = pickKey(SPEC, P.spec, "yst"); objs = [];
    const n = kind === "yst" ? 46 : kind === "smr" ? 150 : 0;
    for (let i = 0; i < n; i++) {
      const base = SPEC[kind][1], sd = SPEC[kind][2];
      const len = Math.max(0.4, base + sd * r.g()), w = kind === "yst" ? len * r.u(0.72, 0.95) : len * r.u(0.3, 0.45);
      objs.push({ x: r(), y: r(), a: r() * TAU, l: len, w, t: kind === "smr" && r() < 0.35 ? "c" : "r", bud: kind === "yst" && r() < 0.3 });
    }
    dirty = true;
  }
  function drawField() {
    const c = oc.ctx, W = oc.W, H = oc.H, o = opt(), R0 = W / 2, kind = pickKey(SPEC, P.spec, "yst");
    const sc = W / o.fov;                                       // px / мкм
    c.save(); c.clearRect(0, 0, W, H);
    c.beginPath(); c.arc(R0, R0, R0, 0, TAU); c.clip();
    const bg = Math.sqrt(clamp(o.bright, 0.02, 1));                 // нүдний мэдрэмжид (гамма)
    c.fillStyle = `rgb(${Math.round(246 * bg + 9)},${Math.round(244 * bg + 9)},${Math.round(236 * bg + 11)})`; c.fillRect(0, 0, W, H);
    const al = clamp(o.contrast * (0.35 + 0.65 * clamp(o.bright, 0, 1)), 0.05, 1);
    blurOn(c, Math.max(0, o.blur * sc));
    if (kind === "mic") {
      c.strokeStyle = `rgba(30,41,59,${al})`;
      for (let u = 0; u <= o.fov; u += 10) { const x = u * sc; c.lineWidth = u % 100 === 0 ? 2.4 : 1.1; c.beginPath(); c.moveTo(x, H * 0.12); c.lineTo(x, H * 0.42); c.stroke(); }
      blurOff(c); txt(c, "Объект-микрометр: 10 мкм/хуваалт", 10, H * 0.07, { f: F(14, 700), c: "#1e293b" }); blurOn(c, Math.max(0, o.blur * sc));
    } else if (kind === "dia") {
      const sp = 0.45, vis = clamp((sp - o.dAbbe) / sp * 2.2, 0, 1);
      c.fillStyle = `rgba(148,163,184,${0.22 * al})`; c.fillRect(0, H * 0.22, W, H * 0.56);
      if (vis > 0.02) { c.strokeStyle = `rgba(15,23,42,${al * vis})`; c.lineWidth = Math.max(0.6, sp * sc * 0.45);
        for (let u = 0; u < o.fov; u += sp) { const x = u * sc; c.beginPath(); c.moveTo(x, H * 0.24); c.lineTo(x, H * 0.76); c.stroke(); } }
      for (let k = 0; k < 3; k++) { c.strokeStyle = `rgba(30,41,59,${al * 0.9})`; c.lineWidth = 2; c.beginPath(); c.ellipse(W * (0.25 + k * 0.25), H * 0.5, W * 0.1, H * 0.26, 0, 0, TAU); c.stroke(); }
    } else {
      for (const b of objs) {
        const x = b.x * W, y = b.y * H, l = Math.max(b.l * sc, 0.6), w = Math.max(b.w * sc, 0.5);
        c.save(); c.translate(x, y); c.rotate(b.a);
        c.fillStyle = kind === "yst" ? `rgba(148,163,184,${0.5 * al})` : (b.t === "c" ? `rgba(126,34,206,${0.85 * al})` : `rgba(190,24,93,${0.85 * al})`);
        c.strokeStyle = `rgba(15,23,42,${0.45 * al})`; c.lineWidth = Math.max(0.4, w * 0.12);
        c.beginPath(); c.ellipse(0, 0, l / 2, w / 2, 0, 0, TAU); c.fill(); if (kind === "yst") c.stroke();
        if (b.bud) { c.beginPath(); c.ellipse(l * 0.55, 0, l * 0.22, w * 0.3, 0, 0, TAU); c.fill(); c.stroke(); }
        c.restore();
      }
    }
    blurOff(c);
    // окуляр микрометр — дүрсний хавтгайд тогтмол, 100 хуваалт талбайн голчийн тал дээр
    const y0 = H * 0.86, x0 = W * 0.25, wR = W * 0.5;
    c.strokeStyle = "rgba(2,6,23,.85)"; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + wR, y0); c.stroke();
    for (let i = 0; i <= 100; i += 5) { const x = x0 + wR * i / 100, t = i % 10 === 0 ? 9 : 5; c.beginPath(); c.moveTo(x, y0); c.lineTo(x, y0 - t); c.stroke(); if (i % 20 === 0) txt(c, String(i), x, y0 + 9, { f: F(11, 700), a: "center", c: "#0f172a" }); }
    if (o.dry) { c.fillStyle = "rgba(2,6,23,.35)"; c.fillRect(0, 0, W, H); txt(c, "Тосгүй: NA хязгаарлагдсан", W / 2, H * 0.5, { f: F(16, 800), a: "center", c: "#fecaca", halo: "rgba(2,6,23,.8)" }); }
    if (kohler < 3) { c.fillStyle = "rgba(255,255,255,.18)"; c.fillRect(0, 0, W, H);
      const gr = c.createRadialGradient(R0, R0, R0 * 0.45, R0, R0, R0); gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(15,23,42,.55)"); c.fillStyle = gr; c.fillRect(0, 0, W, H); }
    c.restore();
    fitTxt(c, `${o.Mt}× · ${nf(o.fov, 0)} мкм · d = ${nf(o.dAbbe, 3)} мкм`, W / 2, H - 10, W - 16, { px: 13, a: "center", c: "#e2e8f0", halo: "rgba(2,6,23,.8)" });
  }

  /* ---- самбар ---- */
  function drawPanel() {
    const o = opt();
    pnl.scr.set((c, W, H) => {
      c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
      txt(c, "ОПТИКИЙН ТООЦОО", 22, 30, { f: F(20, 800), c: "#5eead4" });
      txt(c, `${o.O.m}×/${nf(o.O.na, 2)}${o.O.oil ? " тос" : ""} · окуляр ${o.E.m}× FN${o.E.fn}`, W - 22, 30, { f: F(16, 700), c: "#94a3b8", a: "right" });
      const rows = [["Нийт томруулалт M", `${o.Mt}×`], ["NA эфф. (объектив)", nf(o.naO, 2)], ["Конденсорын NA", nf(o.naC, 2)],
        ["Рэлей d = 0.61λ/NA", nf(o.dRay, 3) + " мкм"], ["Аббе d = λ/(NAоб+NAк)", nf(o.dAbbe, 3) + " мкм"],
        ["Фокусын гүн", nf(o.dof, 2) + " мкм"], ["Талбайн голч", nf(o.fov, 0) + " мкм"],
        ["Ашигтай томруулалт", `${nf(o.uMin, 0)}–${nf(o.uMax, 0)}×`], ["Окуляр микрометр", (cal[P.obj] ? nf(cal[P.obj], 3) : "калибровкгүй") + (cal[P.obj] ? " мкм/хуваалт" : "")]];
      rows.forEach((r, i) => kv(c, r[0], r[1], 22, 68 + i * 29, W - 44));
      const bad = o.Mt > o.uMax * 1.02, dim = o.bright < 0.12;
      const msg = o.dry ? "Тос шаардлагатай — 100× объектив" : bad ? "Хоосон томруулалт (M > 1000·NA)" : dim ? "Гэрэл дутуу — диафрагм/гэрлийг нэм" : kohler < 3 ? "Кёлерийн гэрэлтүүлэг тохируулаагүй" : "Оптик зөв тохируулсан";
      const cc = o.dry || bad ? "#f87171" : dim || kohler < 3 ? "#fbbf24" : "#4ade80";
      c.fillStyle = cc; rr(c, 22, H - 56, W - 44, 36, 8); c.globalAlpha = 0.16; c.fill(); c.globalAlpha = 1; c.strokeStyle = cc; c.lineWidth = 2; c.stroke();
      txt(c, msg, W / 2, H - 38, { f: F(17, 700), a: "center", c: cc });
    });
    const o2 = opt(); for (let i = 0; i < lensCups.length; i++) lensCups[i].scale.setScalar(Object.values(OBJ)[i].m === o2.O.m ? 1.35 : 1);
  }
  function setChart() {
    const o = opt();
    if (P.cv2 === "res") {
      X.chartCfg({ x: "Тоон апертур NA", y: "Ялгах чадвар d, мкм", type: "line", xr: [0.05, 1.4], yr: [0, 3.2],
        series: [{ n: "Рэлей 0.61λ/NA", c: "#2563eb" }, { n: "Аббе λ/(NA+NAк)", c: "#16a34a" }, { n: "Одоогийн тохиргоо", c: "#e11d48" }], lines: [{ y: 0.2, n: "0.2 мкм — гэрлийн хязгаар", c: "#94a3b8" }] });
      const A = [], B = [];
      for (let na = 0.08; na <= 1.4; na += 0.02) { A.push([na, Math.min(3.2, 0.61 * o.lam / na)]); B.push([na, Math.min(3.2, o.lam / (na + Math.min(o.naC, na)))]); }
      X.plotSet(0, A); X.plotSet(1, B); X.plotSet(2, [[o.naO, o.dAbbe]]);
    } else {
      X.chartCfg({ x: "Зай дүрсний хавтгайд, мкм", y: "Харьцангуй эрч", type: "line", xr: [-1.6, 1.6], yr: [0, 1.15],
        series: [{ n: "Хоёр цэгийн нийлбэр", c: "#2563eb" }, { n: "Цэг 1", c: "#94a3b8" }, { n: "Цэг 2", c: "#cbd5e1" }],
        lines: [{ y: 0.735, n: "Рэлейн 26.5 % хотгор", c: "#e11d48" }] });
      const d = o.dRay, A = [], B = [], C = [];
      // Эйрийн хээ: эхний тэг нь r = 0.61λ/NA (v = 3.8317) — хоёр цэгийг Рэлейн зайгаар байрлуулна
      const airy = (x) => { const v = 3.8317 * Math.abs(x) / Math.max(1e-4, d); return v < 1e-6 ? 1 : (2 * j1(v) / v) ** 2; };
      for (let x = -1.6; x <= 1.6; x += 0.02) { const i1 = airy(x + d / 2), i2 = airy(x - d / 2); A.push([x, clamp(i1 + i2, 0, 1.15)]); B.push([x, i1]); C.push([x, i2]); }
      X.plotSet(0, A); X.plotSet(1, B); X.plotSet(2, C);
    }
  }
  // Бессель J₁ (цувралаар, |x| ≤ 3 ба асимптот) — Эйрийн хээ
  function j1(x) {
    const a = Math.abs(x);
    if (a < 8) { const y = x * x; return x * (72362614232 + y * (-7895059235 + y * (242396853.1 + y * (-2972611.439 + y * (15704.4826 - y * 30.16036606))))) / (144725228442 + y * (2300535178 + y * (18583304.74 + y * (99447.43394 + y * (376.9991397 + y))))); }
    const z = 8 / a, y = z * z, xx = a - 2.356194491;
    const p = 1 + y * (0.183105e-2 + y * (-0.3516396496e-4 + y * (0.2457520174e-5 - y * 0.240337019e-6)));
    const q = 0.04687499995 + y * (-0.2002690873e-3 + y * (0.8449199096e-5 + y * (-0.88228987e-6 + y * 0.105787412e-6)));
    const r = Math.sqrt(0.636619772 / a) * (Math.cos(xx) * p - z * Math.sin(xx) * q);
    return x < 0 ? -r : r;
  }

  /* ---- үйлдэл ---- */
  function calibrate() {
    const o = opt();
    if (P.spec !== "mic") { X.note("Калибровкод объект-микрометрийг тавь", true); return; }
    const r = rng(seed ^ (o.O.m * 7919));
    const trueCal = 100 / o.O.m;                                 // 10 мм/100 хуваалттай окуляр микрометр
    const err = (0.004 + 0.02 * clamp(o.dAbbe / 0.6, 0, 1.5)) * r.g();
    cal[P.obj] = Math.max(0.05, trueCal * (1 + err));
    X.step(1); dirty = true; drawPanel();
    X.note(`${o.O.m}× калибровк: 1 хуваалт = ${nf(cal[P.obj], 3)} мкм`);
    X.result(`<b>Калибровк (${o.O.m}× объектив):</b> объект-микрометрийн 10 хуваалт (100 мкм) окуляр микрометрийн ${nf(100 / cal[P.obj], 1)} хуваалттай давхцав → <b>1 хуваалт = ${nf(cal[P.obj], 3)} мкм</b> (онолын 100/M<sub>об</sub> = ${nf(trueCal, 2)} мкм). Окулярын томруулалт калибровкийг өөрчлөхгүй — зөвхөн объективийнх нөлөөлнө.`);
  }
  function measure() {
    const o = opt(), kind = pickKey(SPEC, P.spec, "yst");
    if (!cal[P.obj]) { X.note("Эхлээд энэ объективийг калибровк хий", true); return; }
    if (kind === "mic" || kind === "dia") { X.note("Эс бүхий бэлдмэл сонго (мөөгөнцөр эсвэл түрхэц)", true); return; }
    const r = rng(fseed ^ 0x51ed), ref = SPEC[kind][1], list = [];
    const q = cal[P.obj];                                        // мкм/хуваалт — уншилт бүхэл хуваалтаар
    for (let i = 0; i < 10; i++) {
      const tru = Math.max(0.3, ref + SPEC[kind][2] * r.g());
      const div = Math.round(tru / q + 0.35 * clamp(o.blur / q, 0, 4) * r.g());
      list.push(Math.max(q, div * q));
    }
    const mean = list.reduce((a, b) => a + b, 0) / list.length;
    const sd = Math.sqrt(list.reduce((a, b) => a + (b - mean) ** 2, 0) / (list.length - 1));
    meas = { mean, sd, n: list.length, ref, q, res: o.dAbbe };
    X.step(2); X.row(["Хэмжилт", `${o.Mt}×`, nf(o.naO, 2), nf(o.dAbbe, 3), nf(o.dof, 2), nf(o.fov / 1000, 3), `${nf(mean, 2)} ± ${nf(sd, 2)} мкм`]);
    const err = Math.abs(mean - ref) / ref * 100, ok = err < 12 && q <= ref / 3;
    X.result(`<b>Хэмжилт (n = 10, ${o.O.m}× объектив):</b> дундаж <b>${nf(mean, 2)} ± ${nf(sd, 2)} мкм</b> (лавлах ${nf(ref, 2)} мкм, хазайлт ${nf(err, 1)} %). Хуваалтын утга ${nf(q, 3)} мкм ${q <= ref / 3 ? "нь объектын хэмжээний 1/3-аас бага — тохиромжтой" : "нь хэт том — илүү өндөр объектив хэрэгтэй"}. Ялгах чадвар d = ${nf(o.dAbbe, 3)} мкм. ${ok ? "Хэмжилт зөв." : "Объектив, фокус, калибровкийг шалга."}`);
    drawPanel();
  }

  const I = {
    title: "Гэрлийн микроскопын оптик: томруулалт, тоон апертур, ялгах чадвар ба окуляр микрометрийн калибровк",
    goal: "Объектив, окуляр, конденсорын апертур, долгионы урт, иммерсийн орчныг сонгож <b>M = M<sub>об</sub>·M<sub>ок</sub></b>, <b>NA</b>, <b>d = 0.61λ/NA</b> (Рэлей) ба <b>d = λ/(NA<sub>об</sub>+NA<sub>конд</sub>)</b> (Аббе)-г тооцоолох; Кёлерийн гэрэлтүүлгийг тохируулж, окуляр микрометрийг объект-микрометрээр калибровклож бичил биетний хэмжээг хэмжих; ашигтай ба хоосон томруулалтын хилийг тогтоох.",
    kit: ["Гэрлийн микроскоп (4×, 10×, 40×, 100× тос; окуляр 10× FN20 ба 15× FN16)", "Объект-микрометр 1 мм/100 хуваалт", "Окуляр микрометр 10 мм/100 хуваалт", "Иммерсийн тос n = 1.515", "Бэлэн бэлдмэл: мөөгөнцрийн нойтон дээж, заагч бичил биетний түрхэц, шалгах диатом", "Ксилол ба линзний цаас"],
    theory: "<p><b>Томруулалт:</b> M = M<sub>об</sub> · M<sub>ок</sub>. Талбайн голч = FN / M<sub>об</sub> (FN — окулярын талбайн тоо).</p>" +
      "<p><b>Тоон апертур:</b> NA = n·sin θ. Хуурай орчинд (n = 1.0) NA ≤ ~0.95, иммерсийн тос (n = 1.515) NA-г 1.25–1.40 хүртэл өсгөнө.</p>" +
      "<p><b>Ялгах чадвар:</b> Рэлей d = 0.61λ/NA; Аббе (1873) d = λ/(NA<sub>об</sub> + NA<sub>конд</sub>). Конденсорын апертурыг объективийн NA-гийн 70–80 %-д тавих нь ялгах чадвар ба контрастын тэнцвэрийг өгнө (ISO 8039, ISO 19012-1 объективийн тэмдэглэгээ).</p>" +
      "<p><b>Фокусын гүн:</b> DOF ≈ λ·n/NA² + n·e/(M·NA), e ≈ 150 мкм — нүдний ялгах чадвар.</p>" +
      "<p><b>Ашигтай томруулалт:</b> 500·NA … 1000·NA. Үүнээс дээш нь «хоосон томруулалт» — шинэ мэдээлэл нэмэгдэхгүй, зөвхөн Эйрийн хээ томорно.</p>" +
      "<p><b>Окуляр микрометрийн калибровк:</b> 1 хуваалтын утга = (объект-микрометрийн хуваалтын тоо × 10 мкм) / окулярын хуваалтын тоо ≈ 100/M<sub>об</sub> мкм. Окулярын томруулалт калибровкод нөлөөлөхгүй. Хэмжих объект хуваалтын утгаас дор хаяж 3 дахин том байх ёстой.</p>",
    safety: "Бэлдмэлийг зөвхөн хавчаараар барина, хагарсан шилийг хогийн саванд хийхгүй — хурц хаягдлын саванд. 100× объективийг зөвхөм иммерсийн тостой ажиллуулж, ажлын дараа линзийг ксилолын багахан хэмжээгээр, линзний цаасаар арчина. Микроскопын гэрлийг нүд рүү шууд харуулахгүй. Биологийн бэлдмэлийг үргэлж битүү, бэхэлсэн байдлаар ажиллуулж, ажлын талбайг 70 % спиртээр арчина.",
    steps: ["Кёлерийн гэрэлтүүлгийг тохируулна (талбайн диафрагм → төвлөрүүлэх → апертурын диафрагм 0.7–0.8·NA)", "Объект-микрометрээр одоогийн объективийг калибровклоно", "Бэлдмэл дээр 10 эсийг хэмжиж дундаж ± SD-г гаргана", "Объектив, λ, конденсорын апертурыг сольж ялгах чадварыг бүртгэнэ", "100× объективт иммерсийн тос дусааж NA-гийн өсөлтийг шалгана", "Ашигтай ба хоосон томруулалтын хилийг дүгнэнэ"],
    params: [
      { k: "obj", n: "Объектив", opts: [["4", "4×/0.10"], ["10", "10×/0.25"], ["40", "40×/0.65"], ["100", "100×/1.25 тос"]], v: "10" },
      { k: "oc", n: "Окуляр", opts: [["10", "10× (FN 20)"], ["15", "15× (FN 16)"]], v: "10" },
      { k: "spec", n: "Бэлдмэл", opts: Object.entries(SPEC).map(([k, s]) => [k, s[0]]), v: "yst" },
      { k: "lam", n: "Гэрлийн долгионы урт λ", u: "нм", min: 400, max: 700, step: 10, v: 550 },
      { k: "nac", n: "Конденсорын апертур NA", min: 0.05, max: 1.25, step: 0.05, v: 0.55 },
      { k: "illum", n: "Гэрлийн эрч", u: "%", min: 5, max: 100, step: 5, v: 60 },
      { k: "foc", n: "Нарийн фокус (расфокус)", u: "мкм", min: -6, max: 6, step: 0.2, v: 0 },
      { k: "cv2", n: "График", opts: [["res", "d(NA) — ялгах чадвар"], ["airy", "Эйрийн хоёр цэгийн профиль"]], v: "res" },
    ],
    actions: [{ k: "kohler", n: "Кёлерийн гэрэлтүүлэг тохируулах", pri: true, icon: "bolt" }, { k: "oil", n: "Иммерсийн тос дусаах", icon: "drop" },
      { k: "calib", n: "Объект-микрометрээр калибровк", icon: "rec" }, { k: "meas", n: "10 эс хэмжих", icon: "check" },
      { k: "field", n: "Шинэ талбай", icon: "shuffle" }, { k: "ocu", n: "Окулярын харагдац", icon: "eye" }],
    chart: { x: "Тоон апертур NA", y: "Ялгах чадвар d, мкм", type: "line", series: [{ n: "Рэлей", c: "#2563eb" }, { n: "Аббе", c: "#16a34a" }, { n: "Одоогийн", c: "#e11d48" }] },
    cols: ["Үйлдэл", "Томруулалт", "NA", "d, мкм", "Гүн, мкм", "Талбай, мм", "Үр дүн"],
    view: { pos: [0.6, 5.6, 9.4], target: [-0.4, 1.9, 0.2] },
    reset() { seed = newSeed(); fseed = seed ^ 0x2a2a; cal = {}; meas = null; kohler = 0; oil = false; drop.visible = false; mic.setObj(0); mic.light(true); genField(); X.act("oil", { n: "Иммерсийн тос дусаах", on: false }); X.act("kohler", { n: "Кёлерийн гэрэлтүүлэг тохируулах", on: false }); drawPanel(); setChart(); X.result(null); },
    onParam(k) {
      if (k === "obj") { const i = Object.keys(OBJ).indexOf(pickKey(OBJ, P.obj, "10")); mic.setObj(Math.max(0, i)); if (!OBJ[pickKey(OBJ, P.obj, "10")].oil) { oil = false; drop.visible = false; X.act("oil", { on: false }); } }
      if (k === "spec") { genField(); }
      if (k === "illum") mic.light(+P.illum > 8);
      setChart(); dirty = true; drawPanel();
    },
    onAction(k) {
      if (k === "kohler") { kohler = kohler >= 3 ? 0 : 3; X.act("kohler", { n: kohler >= 3 ? "Гэрэлтүүлгийг буцаах" : "Кёлерийн гэрэлтүүлэг тохируулах", on: kohler >= 3 }); if (kohler >= 3) { X.step(0); X.setParam("nac", clamp(Math.round(OBJ[pickKey(OBJ, P.obj, "10")].na * 0.75 / 0.05) * 0.05, 0.05, 1.25)); X.note("Кёлер: талбайн диафрагм төвлөрч, апертур 0.75·NA болов"); } }
      else if (k === "oil") {
        const O = OBJ[pickKey(OBJ, P.obj, "10")];
        if (!O.oil) { X.note("Зөвхөн 100× объектив иммерсийн тостой ажиллана", true); return; }
        oil = !oil; drop.visible = oil; X.act("oil", { n: oil ? "Тосыг арчих" : "Иммерсийн тос дусаах", on: oil }); X.step(4);
      }
      else if (k === "calib") calibrate();
      else if (k === "meas") measure();
      else if (k === "field") { fseed = newSeed(); genField(); }
      else if (k === "ocu") oc.show(oc.el.hidden);
      dirty = true; drawPanel(); setChart();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (drop.visible) drop.position.y = 1.73 + 0.02 * Math.sin(performance.now() / 420);
      if (dirty && g10(dt)) { dirty = false; drawField(); }
    },
    read() {
      const o = opt();
      const r = [["Нийт томруулалт", `${o.Mt}×`], ["NA (объектив / конденсор)", `${nf(o.naO, 2)} / ${nf(o.naC, 2)}`],
        ["Аббе d = λ/(NAоб+NAк)", nf(o.dAbbe, 3), "мкм"], ["Рэлей d = 0.61λ/NA", nf(o.dRay, 3), "мкм"],
        ["Фокусын гүн", nf(o.dof, 2), "мкм"], ["Талбайн голч", nf(o.fov, 0), "мкм"],
        ["Ашигтай томруулалт", `${nf(o.uMin, 0)}–${nf(o.uMax, 0)}×`], ["Окулярын хуваалт", cal[P.obj] ? nf(cal[P.obj], 3) + " мкм" : "калибровкгүй"]];
      if (meas) r.push(["Хэмжсэн дундаж", `${nf(meas.mean, 2)} ± ${nf(meas.sd, 2)}`, "мкм"]);
      return r;
    },
    busy: () => false,
    snap: () => ({ seed, fseed, cal, kohler, oil, meas: meas ? { mean: meas.mean, sd: meas.sd, ref: meas.ref } : null }),
    load(s) {
      if (!s || typeof s !== "object") return;
      const ns = (+s.seed >>> 0) || seed, nf2 = (+s.fseed >>> 0) || fseed;
      if (nf2 !== fseed) { fseed = nf2; genField(); }
      seed = ns; kohler = clamp(fin(+s.kohler, 0), 0, 3) | 0;
      const wasOil = oil; oil = !!s.oil && !!OBJ[pickKey(OBJ, P.obj, "10")].oil; if (oil !== wasOil) { drop.visible = oil; X.act("oil", { n: oil ? "Тосыг арчих" : "Иммерсийн тос дусаах", on: oil }); }
      cal = {}; if (s.cal && typeof s.cal === "object") for (const k of Object.keys(OBJ)) { const v = +s.cal[k]; if (Number.isFinite(v) && v > 0 && v < 400) cal[k] = v; }
      if (s.meas && typeof s.meas === "object") { const m = +s.meas.mean, d = +s.meas.sd, rf = +s.meas.ref; if (Number.isFinite(m)) meas = { mean: m, sd: fin(d, 0), ref: fin(rf, 1), n: 10, q: cal[P.obj] || 1, res: 0 }; }
      X.act("kohler", { n: kohler >= 3 ? "Гэрэлтүүлгийг буцаах" : "Кёлерийн гэрэлтүүлэг тохируулах", on: kohler >= 3 });
      dirty = true; drawPanel(); setChart();
    },
    dispose() {},
  };
  genField(); drawPanel(); setChart();
  return I;
};

/* ======================= morph — эсийн хэлбэр, бүтэц, дихотом түлхүүр ======================= */
M.morph = (X) => {
  const P = X.p;
  // сургалтын заагч ба хоргүй омгууд: [нэр, төрөл, хэлбэр, байршил, бүтэц, урт мкм, өргөн мкм, өнгө]
  const TAXA = [
    { n: "Бөөгнөрсөн кокк (хоргүй стафилококкын сургалтын омог)", cell: "pro", sh: "coc", ar: "clus", st: "none", l: 0.9, w: 0.9, c: "#7c3aed" },
    { n: "Гинжин кокк (сүүн хүчлийн кокк)", cell: "pro", sh: "coc", ar: "chain", st: "none", l: 0.8, w: 0.8, c: "#6d28d9" },
    { n: "Спор үүсгэгч саваа (хөрсний Bacillus-ийн сургалтын омог)", cell: "pro", sh: "rod", ar: "chain", st: "spore", l: 3.6, w: 0.9, c: "#9333ea" },
    { n: "Гэдэсний бүлгийн заагч саваа (E. coli K-12 сургалтын омог)", cell: "pro", sh: "rod", ar: "sing", st: "peri", l: 2.1, w: 0.6, c: "#be185d" },
    { n: "Хөрсний флуоресцент саваа (Pseudomonas-ийн хоргүй омог)", cell: "pro", sh: "rod", ar: "sing", st: "caps", l: 2.6, w: 0.7, c: "#be123c" },
    { n: "Нахиалах мөөгөнцөр (Saccharomyces cerevisiae)", cell: "euk", sh: "yst", ar: "bud", st: "none", l: 6.2, w: 4.8, c: "#0f766e" },
    { n: "Септэт гифт хөгц (сургалтын Penicillium омог)", cell: "euk", sh: "hyp", ar: "fil", st: "none", l: 28, w: 3.2, c: "#15803d" },
    { n: "Спираль хэлбэрт усны нян (Spirillum-ийн сургалтын омог)", cell: "pro", sh: "spi", ar: "sing", st: "mono", l: 8.5, w: 0.6, c: "#0e7490" },
  ];
  const SHN = { coc: "кокк (бөмбөлөг)", rod: "саваа (бацилл)", spi: "спираль", yst: "нахиалах мөөгөнцөр", hyp: "септэт гиф" };
  const ARN = { sing: "ганц, хос", chain: "гинж", clus: "бөөгнөрөл (усан үзмийн бөөгнөрөл)", bud: "нахиалж буй", fil: "утас, конид" };
  const STN = { none: "нэмэлт бүтэцгүй", spore: "эндоспор (+)", caps: "капсул (+)", peri: "перитрих ташуур", mono: "монотрих ташуур" };
  const STAIN = { none: ["Зөвхөн энгийн будалт", ""], caps: ["Капсулын (сөрөг, Хисс) будалт", "caps"], spore: ["Спорын (Шеффер–Фултон) будалт", "spore"], flag: ["Ташуурын (Лейфсон) будалт", "flag"] };
  let seed = 1, fseed = 1, objs = [], meas = null, verdict = null, dirty = true;
  const g10 = gate(10);
  const taxOf = () => { const r = rng(seed), ord = shuffle(TAXA.map((_, i) => i), r); return ord[iclamp(+P.samp - 1, 8)]; };
  const cur = () => TAXA[taxOf()];
  const Mobj = () => (P.mag === "100" ? 100 : 40), calV = () => 100 / Mobj(), fovUm = () => 20000 / Mobj();
  const stainShows = (s) => { const w = STAIN[pickKey(STAIN, P.strc, "none")][1]; return w === "spore" ? s === "spore" : w === "caps" ? s === "caps" : w === "flag" ? (s === "peri" || s === "mono") : false; };

  /* ---- 3D ---- */
  const mic = X.microscope(); X.add(mic.g, -1.2, 0, 0.2); X.label("Микроскоп 40× / 100×", [-1.2, 5.0, 0.2]);
  const rackG = X.rack(5, { gap: 0.62 }); X.add(rackG.g, 2.6, 0, 2.0); X.tag(rackG.g, "Будгийн урвалжууд");
  ["#7c3aed", "#0ea5e9", "#16a34a", "#f59e0b", "#e11d48"].forEach((c, i) => { const b = X.vessel("tube", { r: 0.14, h: 0.9, color: c, level: 0.6, op: 0.85 }); X.add(b.g, 2.6 - 1.24 + 0.62 * i, 0.12, 2.0); });
  const slideBox = X.rbox(1.6, 0.32, 1.1, 0.05, "#0f172a"); X.add(slideBox, 3.2, 0, 0.3); X.tag(slideBox, "Үл мэдэгдэх дээжүүд (1–8)");
  for (let i = 0; i < 5; i++) { const s = X.box(1.25, 0.02, 0.3, "#e0f2fe", { op: 0.7 }); X.add(s, 3.2, 0.33 + i * 0.03, 0.02 + i * 0.16); }
  const pnl = panel(X, 3.6, 2.4, 1.0, { px: 880 }); X.add(pnl.g, 4.4, 0, -1.7, -0.55); X.label("Дихотом түлхүүр", [4.4, 3.7, -1.7]);
  const oc = X.overlay({ title: "Окулярын харагдац", round: true, w: 340, h: 340 });

  /* ---- талбай ---- */
  function genField() {
    const t = cur(), r = rng(fseed ^ (P.samp | 0)); objs = [];
    const n = t.sh === "hyp" ? 7 : t.sh === "yst" ? 26 : t.ar === "clus" ? 14 : t.ar === "chain" ? 12 : 60;
    for (let i = 0; i < n; i++) {
      const l = Math.max(0.3, t.l * (1 + 0.14 * r.g())), w = Math.max(0.2, t.w * (1 + 0.1 * r.g()));
      objs.push({ x: r(), y: r(), a: r() * TAU, l, w, k: t.ar === "chain" ? 3 + ((r() * 4) | 0) : t.ar === "clus" ? 5 + ((r() * 7) | 0) : 1, bud: t.ar === "bud" && r() < 0.45, sp: r() < 0.6 ? 1 : 0 });
    }
    meas = null; dirty = true;
  }
  function drawField() {
    const c = oc.ctx, W = oc.W, H = oc.H, t = cur(), sc = W / fovUm(), R0 = W / 2;
    c.save(); c.clearRect(0, 0, W, H); c.beginPath(); c.arc(R0, R0, R0, 0, TAU); c.clip();
    c.fillStyle = pickKey(STAIN, P.strc, "none") === "caps" ? "#1f2937" : "#f8fafc"; c.fillRect(0, 0, W, H);
    const fg = pickKey(STAIN, P.strc, "none") === "caps" ? "#f1f5f9" : t.c;
    for (const b of objs) {
      const x = b.x * W, y = b.y * H; c.save(); c.translate(x, y); c.rotate(b.a);
      const l = Math.max(b.l * sc, 1.4), w = Math.max(b.w * sc, 1.2);
      if (stainShows("caps") && t.st === "caps") { c.fillStyle = "rgba(226,232,240,.5)"; c.beginPath(); c.ellipse(0, 0, l / 2 + w * 0.55, w / 2 + w * 0.55, 0, 0, TAU); c.fill(); }
      c.fillStyle = fg; c.strokeStyle = "rgba(15,23,42,.35)"; c.lineWidth = 0.8;
      if (t.sh === "spi") { c.beginPath(); for (let u = -l / 2; u <= l / 2; u += 0.5) c.lineTo(u, Math.sin(u / l * 8) * w * 1.6); c.strokeStyle = fg; c.lineWidth = Math.max(1.2, w); c.stroke(); }
      else if (t.sh === "hyp") { c.strokeStyle = fg; c.lineWidth = Math.max(1.4, w); c.beginPath(); c.moveTo(-l / 2, 0); c.lineTo(l / 2, 0); c.stroke();
        for (let u = -l / 2 + 8; u < l / 2; u += 10) { c.beginPath(); c.moveTo(u, -w); c.lineTo(u, w); c.lineWidth = 1; c.stroke(); }
        for (let k = 0; k < 4; k++) { c.fillStyle = fg; c.beginPath(); c.arc(l / 2 + k * w * 1.1, -w * 2.2 - k * 0.6, w * 0.55, 0, TAU); c.fill(); } }
      else for (let k = 0; k < b.k; k++) {
        const dx = t.ar === "chain" ? k * (t.sh === "coc" ? w * 1.05 : l * 1.02) : t.ar === "clus" ? (k ? Math.cos(k * 2.4) * w * 1.6 : 0) : 0;
        const dy = t.ar === "clus" && k ? Math.sin(k * 2.4) * w * 1.6 : 0;
        c.beginPath(); c.ellipse(dx, dy, l / 2, w / 2, 0, 0, TAU); c.fill(); c.stroke();
        if (stainShows("spore") && t.st === "spore" && b.sp) { c.fillStyle = "#16a34a"; c.beginPath(); c.ellipse(dx + l * 0.18, dy, w * 0.42, w * 0.38, 0, 0, TAU); c.fill(); c.fillStyle = fg; }
      }
      if (b.bud) { c.fillStyle = fg; c.beginPath(); c.ellipse(l * 0.52, 0, l * 0.26, w * 0.3, 0, 0, TAU); c.fill(); c.stroke(); }
      if (stainShows("flag") && (t.st === "peri" || t.st === "mono")) {
        c.strokeStyle = "#f59e0b"; c.lineWidth = 1;
        const nf2 = t.st === "mono" ? 1 : 6;
        for (let k = 0; k < nf2; k++) { const a0 = t.st === "mono" ? Math.PI : (k / nf2) * TAU; c.beginPath(); c.moveTo(Math.cos(a0) * l / 2, Math.sin(a0) * w / 2);
          for (let u = 0; u < 12; u++) c.lineTo(Math.cos(a0) * (l / 2 + u * w * 0.5), Math.sin(a0) * (w / 2 + u * w * 0.5) + Math.sin(u * 1.1) * w * 0.7); c.stroke(); }
      }
      c.restore();
    }
    // окуляр микрометр
    const y0 = H * 0.88, x0 = W * 0.25, wR = W * 0.5;
    c.strokeStyle = "rgba(2,6,23,.8)"; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + wR, y0); c.stroke();
    for (let i = 0; i <= 100; i += 10) { const x = x0 + wR * i / 100; c.beginPath(); c.moveTo(x, y0); c.lineTo(x, y0 - 8); c.stroke(); }
    c.restore();
    fitTxt(c, `${Mobj()}× · 1 хуваалт ${nf(calV(), 2)} мкм · дээж №${P.samp}`, W / 2, H - 10, W - 16, { px: 13, a: "center", c: "#e2e8f0", halo: "rgba(2,6,23,.8)" });
  }
  function drawPanel() {
    const t = cur(), shown = { cell: P.k1, sh: P.k2, ar: P.k3, st: P.k4 };
    pnl.scr.set((c, W, H) => {
      c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
      txt(c, "ДИХОТОМ ТҮЛХҮҮР", 22, 30, { f: F(20, 800), c: "#5eead4" });
      txt(c, `Дээж №${P.samp}`, W - 22, 30, { f: F(17, 700), c: "#94a3b8", a: "right" });
      const K = [["1. Эсийн төрөл", shown.cell === "pro" ? "прокариот (бөөмгүй)" : "эукариот (бөөмтэй)"],
        ["2. Хэлбэр", SHN[pickKey(SHN, shown.sh, "rod")]], ["3. Байршил", ARN[pickKey(ARN, shown.ar, "sing")]], ["4. Нэмэлт бүтэц", STN[pickKey(STN, shown.st, "none")]]];
      K.forEach((r, i) => kv(c, r[0], r[1], 22, 72 + i * 30, W - 44));
      kv(c, "Будалт", STAIN[pickKey(STAIN, P.strc, "none")][0], 22, 192, W - 44);
      kv(c, "Хэмжилт (n = 10)", meas ? `${nf(meas.l, 2)} × ${nf(meas.w, 2)} мкм` : "хэмжээгүй", 22, 222, W - 44);
      const vc = verdict ? (verdict.score >= 100 ? "#4ade80" : verdict.score >= 50 ? "#fbbf24" : "#f87171") : "#64748b";
      c.fillStyle = vc; rr(c, 22, H - 58, W - 44, 40, 8); c.globalAlpha = 0.16; c.fill(); c.globalAlpha = 1; c.strokeStyle = vc; c.lineWidth = 2; c.stroke();
      fitTxt(c, verdict ? `${verdict.score} / 100 · ${verdict.score >= 100 ? t.n : "түлхүүрийг дахин шалга"}` : "Түлхүүрийг бөглөж «Ангилах» дар", W / 2, H - 38, W - 60, { px: 17, a: "center", c: vc });
    });
  }
  function setChart() {
    const t = cur();
    X.chartCfg({ x: "Урт, мкм", y: "Өргөн, мкм", type: "scatter", series: [{ n: "Хэмжсэн эсүүд", c: "#2563eb" }, { n: "Лавлах утга", c: "#e11d48" }],
      xr: [0, Math.max(4, t.l * 1.8)], yr: [0, Math.max(1.5, t.w * 2)] });
    X.plotSet(1, [[t.l, t.w]]);
  }
  function measure() {
    const t = cur(), r = rng(fseed ^ 0x77 ^ (P.samp | 0)), q = calV(), Ls = [], Ws = [];
    for (let i = 0; i < 10; i++) {
      const tl = Math.max(0.3, t.l * (1 + 0.14 * r.g())), tw = Math.max(0.2, t.w * (1 + 0.1 * r.g()));
      Ls.push(Math.max(q, Math.round(tl / q + 0.3 * r.g()) * q)); Ws.push(Math.max(q, Math.round(tw / q + 0.3 * r.g()) * q));
    }
    const mL = Ls.reduce((a, b) => a + b) / 10, mW = Ws.reduce((a, b) => a + b) / 10;
    const sL = Math.sqrt(Ls.reduce((a, b) => a + (b - mL) ** 2, 0) / 9);
    meas = { l: mL, w: mW, sd: sL, q };
    X.plotSet(0, Ls.map((v, i) => [v, Ws[i]])); X.step(1); dirty = true; drawPanel();
    X.result(`<b>Хэмжилт (${Mobj()}× объектив, 1 хуваалт = ${nf(q, 2)} мкм):</b> урт <b>${nf(mL, 2)} ± ${nf(sL, 2)} мкм</b>, өргөн <b>${nf(mW, 2)} мкм</b>. ${q > t.l / 3 ? "Хуваалтын утга объектын 1/3-аас том — 100× объектив ашигла." : "Хуваалтын утга тохиромжтой."} Лавлах утга ${nf(t.l, 1)} × ${nf(t.w, 1)} мкм.`);
  }
  function classify() {
    const t = cur(), ans = [[P.k1, t.cell], [P.k2, t.sh], [P.k3, t.ar], [P.k4, t.st]];
    let ok = 0; for (const [a, b] of ans) if (a === b) ok++;
    const blind = t.st !== "none" && !stainShows(t.st);
    const score = ok * 25;
    verdict = { score, blind };
    X.row([`№${P.samp}`, SHN[pickKey(SHN, P.k2, "rod")], ARN[pickKey(ARN, P.k3, "sing")], meas ? nf(meas.l, 2) : "—", meas ? nf(meas.w, 2) : "—", STN[pickKey(STN, P.k4, "none")], score >= 100 ? t.n : "тодорхойгүй", score]);
    X.step(3); dirty = true; drawPanel();
    X.result(score >= 100
      ? `<b>Зөв ангилав:</b> ${t.n}. Прокариот/эукариот → ${t.cell === "pro" ? "прокариот (бөөмгүй, 70S рибосом, пептидогликан хана)" : "эукариот (бөөмтэй, 80S рибосом)"}; хэлбэр — ${SHN[t.sh]}; байршил — ${ARN[t.ar]}; бүтэц — ${STN[t.st]}. Лавлах хэмжээ ${nf(t.l, 1)} × ${nf(t.w, 1)} мкм.`
      : `<b>Оноо ${score}/100.</b> ${blind ? "Нэмэлт бүтэц энгийн будалтаар харагдахгүй — тохирох бүтцийн будалт (спор, капсул, ташуур) хий. " : ""}Түлхүүрийн алхам бүрийг окулярын харагдацтай тулган дахин шалга: хэлбэр → байршил → бүтэц.`);
  }

  const I = {
    title: "Бичил биетний хэлбэр, бүтэц: хэмжилт ба дихотом түлхүүрээр ангилах",
    goal: "Үл мэдэгдэх дээжийг микроскопоор ажиглаж <b>эсийн төрөл</b> (прокариот/эукариот), <b>хэлбэр</b> (кокк, саваа, спираль, мөөгөнцөр, гиф), <b>байршил</b> (ганц, хос, гинж, бөөгнөрөл) ба <b>нэмэлт бүтцийг</b> (эндоспор, капсул, ташуур) тодорхойлох; окуляр микрометрээр хэмжээг хэмжиж лавлах утгатай харьцуулах; дихотом түлхүүрээр бүлгийг тогтоох.",
    kit: ["Гэрлийн микроскоп (40×, 100× иммерс)", "Калибровклосон окуляр микрометр", "Бэлэн будсан бэлдмэл №1–8 (сургалтын, хоргүй омгууд)", "Бүтцийн будалтын урвалж: малахит ногоон (спор), Хиссийн капсулын будалт, Лейфсоны ташуурын будалт", "Иммерсийн тос"],
    theory: "<p><b>Эсийн төрөл:</b> прокариот — бөөмийн мембрангүй, 70S рибосом, пептидогликан хана, 0.5–5 мкм; эукариот (мөөгөнцөр, хөгц) — бөөмтэй, 80S рибосом, 3–30 мкм.</p>" +
      "<p><b>Хэлбэр ба байршил:</b> кокк (бөмбөлөг) — хос, гинж, бөөгнөрөл; бацилл (саваа) — ганц, хос, гинж; спираль — вибрион, спирилл, спирохет. Байршил нь хуваагдлын хавтгай ба эсүүдийн салалтаас шалтгаална.</p>" +
      "<p><b>Нэмэлт бүтэц:</b> эндоспор (Шеффер–Фултон: малахит ногоон халуунаар, сафранин сөрөг будалт) — байрлал нь төв, дэд эцсийн, эцсийн; капсул (Хиссийн сөрөг будалт — цайвар бүс); ташуур (Лейфсоны будалт — монотрих, лофотрих, амфитрих, перитрих).</p>" +
      "<p><b>Хэмжилт:</b> 1 хуваалтын утга = 100/M<sub>об</sub> мкм. Объект нь хуваалтын утгаас ≥ 3 дахин том байх ёстой; n = 10 эсийн дундаж ± SD-ээр илэрхийлнэ (Бергийн лавлах утгуудтай харьцуулна).</p>",
    safety: "Бэлэн, бэхэлсэн бэлдмэлтэй ажиллана; шингэн өсгөвөрийг задгай асгахгүй. Иммерсийн тосыг линзний цаасаар арчина. Ажлын талбай, гарыг 70 % спиртээр халдваргүйжүүлнэ; хагарсан бэлдмэлийг хурц хаягдлын саванд хийнэ. Будгийн урвалжууд арьс, нүдийг цочроодог — бээлий, нүдний шил.",
    steps: ["Үл мэдэгдэх дээжийг сонгож 40×, дараа нь 100× иммерсээр үзнэ", "Окуляр микрометрээр 10 эсийн урт, өргөнийг хэмжинэ", "Шаардлагатай бол бүтцийн будалт хийж спор, капсул, ташуурыг илрүүлнэ", "Дихотом түлхүүрийн 4 алхмыг бөглөнө", "«Ангилах» дарж оноог харна", "Шинэ дээж авч давтана"],
    params: [
      { k: "samp", n: "Үл мэдэгдэх дээж", min: 1, max: 8, step: 1, v: 1 },
      { k: "mag", n: "Объектив", opts: [["40", "40×/0.65 (хуурай)"], ["100", "100×/1.25 (иммерс)"]], v: "40" },
      { k: "strc", n: "Бүтцийн будалт", opts: Object.entries(STAIN).map(([k, s]) => [k, s[0]]), v: "none" },
      { k: "k1", n: "Түлхүүр 1 — эсийн төрөл", opts: [["pro", "Прокариот"], ["euk", "Эукариот"]], v: "pro" },
      { k: "k2", n: "Түлхүүр 2 — хэлбэр", opts: Object.entries(SHN).map(([k, n]) => [k, n]), v: "coc" },
      { k: "k3", n: "Түлхүүр 3 — байршил", opts: Object.entries(ARN).map(([k, n]) => [k, n]), v: "sing" },
      { k: "k4", n: "Түлхүүр 4 — нэмэлт бүтэц", opts: Object.entries(STN).map(([k, n]) => [k, n]), v: "none" },
    ],
    actions: [{ k: "meas", n: "10 эс хэмжих", pri: true, icon: "rec" }, { k: "cls", n: "Түлхүүрээр ангилах", icon: "check" },
      { k: "field", n: "Шинэ талбай", icon: "shuffle" }, { k: "new", n: "Дээжүүдийг дахин хольж өгөх", icon: "reset" }, { k: "ocu", n: "Окулярын харагдац", icon: "eye" }],
    chart: { x: "Урт, мкм", y: "Өргөн, мкм", type: "scatter", series: [{ n: "Хэмжсэн эсүүд", c: "#2563eb" }, { n: "Лавлах утга", c: "#e11d48" }] },
    cols: ["Дээж", "Хэлбэр", "Байршил", "Урт, мкм", "Өргөн, мкм", "Бүтэц", "Дүгнэлт", "Оноо"],
    view: { pos: [0.4, 5.4, 9.2], target: [-0.6, 1.9, 0.3] },
    reset() { seed = newSeed(); fseed = seed ^ 0x1b7; verdict = null; meas = null; mic.setObj(2); genField(); setChart(); drawPanel(); X.result(null); },
    onParam(k) {
      if (k === "samp" || k === "strc") { verdict = null; genField(); setChart(); }
      if (k === "mag") mic.setObj(P.mag === "100" ? 3 : 2);
      dirty = true; drawPanel();
    },
    onAction(k) {
      if (k === "meas") measure();
      else if (k === "cls") classify();
      else if (k === "field") { fseed = newSeed(); genField(); }
      else if (k === "new") { seed = newSeed(); verdict = null; genField(); setChart(); X.note("Дээжүүдийн дараалал шинэчлэгдлээ"); }
      else if (k === "ocu") oc.show(oc.el.hidden);
      dirty = true; drawPanel();
    },
    tick(dt) { if (dirty && g10(clamp(fin(dt), 0, 0.05))) { dirty = false; drawField(); } },
    read() {
      const t = cur();
      return [["Дээж", `№${P.samp}`], ["Объектив", `${Mobj()}×`], ["Окулярын хуваалт", nf(calV(), 2), "мкм"],
        ["Будалт", STAIN[pickKey(STAIN, P.strc, "none")][0]],
        ["Хэмжсэн урт × өргөн", meas ? `${nf(meas.l, 2)} × ${nf(meas.w, 2)}` : "—", "мкм"],
        ["Ажиглагдах бүтэц", t.st === "none" ? "байхгүй" : stainShows(t.st) ? STN[t.st] : "будаагүй — харагдахгүй"],
        ["Ангиллын оноо", verdict ? `${verdict.score} / 100` : "—"]];
    },
    busy: () => false,
    snap: () => ({ seed, fseed, meas: meas ? { l: meas.l, w: meas.w, sd: meas.sd } : null, v: verdict ? verdict.score : null }),
    load(s) {
      if (!s || typeof s !== "object") return;
      const ns = (+s.seed >>> 0) || seed, nfs = (+s.fseed >>> 0) || fseed;
      if (ns !== seed || nfs !== fseed) { seed = ns; fseed = nfs; genField(); setChart(); }
      meas = s.meas && Number.isFinite(+s.meas.l) ? { l: +s.meas.l, w: fin(+s.meas.w, 1), sd: fin(+s.meas.sd, 0), q: calV() } : null;
      verdict = Number.isFinite(+s.v) ? { score: clamp(+s.v, 0, 100), blind: false } : null;
      dirty = true; drawPanel();
    },
    dispose() {},
  };
  genField(); setChart(); drawPanel();
  return I;
};

/* ======================= culture — тэжээлт орчин, асептик тарилт, зураас ======================= */
M.culture = (X) => {
  const P = X.p;
  // [нэр, агарын өнгө, зорилтот pH, сонгомол эсэх, өсөлтийн илэрхийлэл]
  const MED = {
    na: ["Нийтлэг шим агар (пептон 5 г/л, мах. ханд 3 г/л, агар)", "#f4e3b5", 7.0, 0, "олон төрлийн гетеротроф"],
    pca: ["Тооллогын агар PCA (ISO 4833-1: триптон, глюкоз, хөхүүл)", "#f7edcd", 7.0, 0, "нийт аэроб тоо"],
    sab: ["Сабуро декстрозын агар (мөөгөнцөр, хөгц; pH 5.6)", "#f0dcae", 5.6, 1, "мөөгөнцөр, хөгц"],
    mrs: ["MRS агар (сүүн хүчлийн нян, анаэроб орчим)", "#e9ddc0", 6.2, 1, "лактобацилл"],
    sel: ["Заагч сонгомол орчин (цөс, лактоз, pH заагч)", "#e8c7a0", 7.1, 1, "гэдэсний бүлгийн заагч"],
  };
  const PAT = { q4: ["4 талбайн зураас", 4], q3: ["3 талбайн зураас", 3], cont: ["Тасралтгүй (нэг чиглэлийн) зураас", 1] };
  const STG = ["Нунтаг жигнэсэн", "Хайлуулсан", "Автоклавдсан", "Аяганд цутгасан", "Тарьсан", "Инкубацласан"];
  let seed = 1, st = 0, pHafter = 7, gelOK = false, sterile = false, sect = [0, 0, 0, 0], contam = 0, colonies = [], dirty = true, incT = 0, judged = null;
  const g6 = gate(6);

  /* ---- 3D ---- */
  const hp = X.hotplate({}); X.add(hp.g, -4.2, 0, 1.2); X.label("Халаагч, соронзон хутгагч", [-4.2, 1.6, 1.2]);
  const flask = X.vessel("flask", { r: 0.62, h: 1.7, color: "#fef3c7", level: 0.55, op: 0.75, marks: 5 }); X.add(flask.g, -4.2, 0.68, 1.2); X.tag(flask.g, "Эрлэнмейерийн колбо — тэжээлт орчин");
  const bub = X.bubbles({ parent: flask.g, x: 0, z: 0, r: 0.3, y0: 0.1, y1: () => flask.y, size: 0.035, n: 36, speed: 1.2, color: "#fde68a" });
  const burn = X.burner(); X.add(burn.g, -1.6, 0, 2.3); X.tag(burn.g, "Бунзений шатаагч — асептик бүс");
  const loop = loopTool(X); X.add(loop, -1.0, 0, 2.2); X.tag(loop, "Инокуляцийн гогцоо");
  const dish = X.petri({ r: 1.15, agar: "#f4e3b5" }); X.add(dish.g, 0.9, 0.02, 0.9); X.tag(dish.g, "Петрийн аяга");
  X.label("Петрийн аяга", [0.9, 0.7, 0.9]);
  const aut = X.device({ w: 2.0, h: 1.7, d: 1.6, color: "#cbd5e1", label: "Автоклав 121 °C", labelY: 0.3, screen: { w: 1.1, h: 0.4, y: 1.2, bg: "#0b1220", fg: "#7dffb2", init: ["Автоклав", "бэлэн"] } }); X.add(aut.g, -3.0, 0, -2.9);
  const inc = X.device({ w: 2.2, h: 1.9, d: 1.7, color: "#e2e8f0", label: "Инкубатор", labelY: 0.3, screen: { w: 1.1, h: 0.4, y: 1.4, bg: "#0b1220", fg: "#fbbf24", init: ["Инкубатор", "37 °C"] } }); X.add(inc.g, 2.9, 0, -2.9);
  const pnl = panel(X, 3.0, 1.9, 1.0, { px: 820 }); X.add(pnl.g, 5.0, 0, -0.4, -0.8);
  [["Пептон", "#b45309"], ["Агар", "#78716c"], ["NaCl", "#e5e7eb"]].forEach((b, i) => { const g = X.bottle({ r: 0.18, h: 0.5, color: b[1], label: b[0] }); X.add(g, -5.3 + i * 0.55, 0, -1.6); });

  /* ---- загвар ---- */
  function prep() {
    const agar = clamp(+P.agar, 0.4, 2.5), pH0 = clamp(+P.pH, 4.0, 8.5), autm = +P.aut;
    pHafter = pH0 - (autm > 0 ? 0.15 : 0);
    const hydr = pH0 < 5.6 && autm >= 15;                                  // хүчиллэг орчинд агар автоклавдахад гидролизддэг
    gelOK = agar >= 1.2 && !hydr;
    sterile = autm >= 15;
    return { agar, pH0, autm, hydr };
  }
  // зураасаар шингэрэх: талбай бүрийн хооронд гогцоог шатаах эсэх
  function streak() {
    const r = rng(seed ^ 0x3f), { agar } = prep(), nQ = PAT[pickKey(PAT, P.pat, "q4")][1];
    const N0 = 10 ** clamp(+P.inoc, 3, 9);                                  // CFU/мл инокулюм
    const pick0 = N0 * 0.001;                                               // гогцоонд наалдсан (≈ 1 мкл)
    const fl = P.flame ? 150 : 8;                                           // шатаасан бол ~150 дахин шингэрэлт
    const med = MED[pickKey(MED, P.med, "na")];
    // орчны тохиромж: сонгомол орчинд зөвхөн заагч бүлэг ургана (сургалтын хялбаршуулалт)
    const fit = med[3] ? 0.35 : 1;
    const Topt = P.med === "sab" ? 25 : P.med === "mrs" ? 32 : 37, Tf = Math.exp(-(((clamp(+P.Tinc, 15, 45) - Topt) / 11) ** 2));
    const tf = clamp((+P.tinc - 10) / 14, 0, 1);
    sect = []; let n = pick0 * fit * Tf;
    for (let i = 0; i < 4; i++) { if (i >= nQ) { sect.push(0); continue; } if (i) n /= fl; sect.push(pois(r, Math.min(4000, n * (nQ === 1 ? 1 : 1)))); }
    if (nQ === 1) { sect = [pois(r, Math.min(4000, pick0 * fit * Tf)), 0, 0, 0]; }
    contam = sterile ? (P.flame ? 0 : pois(r, 1.2)) : pois(r, +P.aut >= 10 ? 6 : 24);
    colonies = []; const tot = sect.reduce((a, b) => a + b, 0) + contam;
    const cap = isLow() ? 220 : 520;
    const nQd = nQ, sr = rng(seed ^ 0x9e3);
    for (let q = 0; q < 4; q++) {
      const cnt = Math.min(sect[q], Math.round(cap * (sect[q] / Math.max(1, tot))) + 4);
      for (let i = 0; i < cnt && colonies.length < cap; i++) {
        const a0 = nQd === 1 ? lerp(-2.6, 0.9, i / Math.max(1, cnt)) : (q * TAU / 4) + sr() * (TAU / 4) * 0.92 - 0.1;
        const rad = nQd === 1 ? 0.25 + 0.6 * (i / Math.max(1, cnt)) + sr() * 0.08 : 0.3 + sr() * 0.62;
        colonies.push({ a: a0, r: clamp(rad, 0.08, 0.95), s: 0.5 + sr() * 0.6, q, c: 0 });
      }
    }
    for (let i = 0; i < Math.min(contam, 40); i++) colonies.push({ a: sr() * TAU, r: sr() * 0.92, s: 0.8 + sr() * 1.4, q: 4, c: 1 });
    if (!gelOK) { colonies = []; }
    // ургалтын харагдах байдал
    for (const c of colonies) c.vis = tf;
  }
  function drawDish() {
    const c = dish.ctx, W = 512, med = MED[pickKey(MED, P.med, "na")];
    const { agar } = prep();
    c.clearRect(0, 0, W, W);
    c.fillStyle = gelOK ? med[1] : "#e7e5e4"; c.beginPath(); c.arc(256, 256, 250, 0, TAU); c.fill();
    if (!gelOK) { txt(c, "Агар хэт шингэн / гидролизсэн", 256, 256, { f: F(24, 800), a: "center", c: "#92400e" }); dish.refresh(); return; }
    // зураасын зам
    const nQ = PAT[pickKey(PAT, P.pat, "q4")][1];
    c.strokeStyle = "rgba(120,113,108,.35)"; c.lineWidth = 3;
    if (st >= 4) for (let q = 0; q < nQ; q++) {
      const a0 = nQ === 1 ? -2.6 : q * TAU / 4, a1 = nQ === 1 ? 0.9 : a0 + TAU / 4;
      for (let k = 0; k < 5; k++) { c.beginPath();
        for (let t = 0; t <= 1; t += 0.05) { const a = lerp(a0, a1, t), rr0 = (0.32 + k * 0.12 + 0.05 * Math.sin(t * 9)) * 240; c.lineTo(256 + Math.cos(a) * rr0, 256 + Math.sin(a) * rr0); }
        c.stroke(); }
    }
    if (st >= 5) for (const o of colonies) {
      const x = 256 + Math.cos(o.a) * o.r * 235, y = 256 + Math.sin(o.a) * o.r * 235, rad = (o.c ? 4.5 : 3.2) * o.s * clamp(o.vis ?? 1, 0.2, 1.2);
      c.beginPath(); c.arc(x, y, rad, 0, TAU);
      c.fillStyle = o.c ? "rgba(74,222,128,.9)" : P.med === "sel" ? "rgba(190,24,93,.92)" : P.med === "sab" ? "rgba(241,245,249,.95)" : "rgba(250,250,249,.95)";
      c.fill(); c.strokeStyle = "rgba(68,64,60,.35)"; c.lineWidth = 0.8; c.stroke();
    }
    txt(c, STG[clamp(st, 0, 5)], 256, 492, { f: F(20, 700), a: "center", c: "#44403c" });
    dish.refresh();
  }
  function drawPanel() {
    const { agar, pH0, autm, hydr } = prep();
    pnl.scr.set((c, W, H) => {
      c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
      txt(c, "ОРЧИН БА ТАРИЛТ", 20, 28, { f: F(19, 800), c: "#5eead4" });
      txt(c, STG[clamp(st, 0, 5)], W - 20, 28, { f: F(16, 700), c: "#fbbf24", a: "right" });
      const rows = [["Агарын агууламж", nf(agar, 2) + " %" + (gelOK ? " — хатуу" : agar < 1.2 ? " — зөөлөн/шингэн" : " — гидролиз")],
        ["pH (автоклавын дараа)", nf(pHafter, 2) + (Math.abs(pHafter - MED[pickKey(MED, P.med, "na")][2]) > 0.6 ? " — зорилтоос гажсан" : "")],
        ["Автоклав 121 °C", autm + " мин" + (sterile ? " — ариутгасан" : " — хангалтгүй")],
        ["Инокулюм", `10${sup(Math.round(+P.inoc))} CFU/мл`],
        ["Зураасын хэв", PAT[pickKey(PAT, P.pat, "q4")][0] + (P.flame ? " + гогцоо шатаах" : "")],
        ["Инкубаци", `${nf(+P.Tinc, 0)} °C · ${nf(+P.tinc, 0)} ц`]];
      rows.forEach((r, i) => kv(c, r[0], r[1], 20, 64 + i * 28, W - 40, { kf: F(15, 600), vf: F(16) }));
      if (st >= 5) { const lab = ["I", "II", "III", "IV"]; const mx = Math.max(1, ...sect);
        for (let i = 0; i < 4; i++) { const x = 24 + i * ((W - 52) / 4), w = (W - 52) / 4 - 10, h = Math.max(2, 70 * sect[i] / mx);
          c.fillStyle = sect[i] >= 15 && sect[i] <= 150 ? "#4ade80" : "#60a5fa"; c.fillRect(x, H - 54 - h, w, h);
          txt(c, lab[i], x + w / 2, H - 42, { f: F(13, 700), a: "center", c: "#94a3b8" });
          txt(c, String(sect[i]), x + w / 2, H - 60 - h, { f: F(13, 700), a: "center", c: "#e2e8f0" }); }
        txt(c, `Бохирдол: ${contam}`, W - 24, H - 20, { f: F(14, 700), c: contam ? "#f87171" : "#4ade80", a: "right" });
      }
    });
  }
  function setChart() {
    X.chartCfg({ x: "Зураасын талбай", y: "Колонийн тоо (log шатлал)", type: "line", logy: true, yr: [0.5, 5000],
      series: [{ n: "Талбай дахь колони", c: "#2563eb" }, { n: "Бохирдлын колони", c: "#e11d48" }], lines: [{ y: 15, n: "15 — доод хил", c: "#16a34a" }, { y: 150, n: "150 — дээд хил", c: "#16a34a" }] });
    X.plotSet(0, sect.map((v, i) => [i + 1, Math.max(0.6, v)]));
    X.plotSet(1, [[1, Math.max(0.6, contam)], [4, Math.max(0.6, contam)]]);
  }
  function judge() {
    const { agar, autm, hydr } = prep(), nQ = PAT[pickKey(PAT, P.pat, "q4")][1], last = sect[nQ - 1] || 0;
    const iso = gelOK && sterile && last >= 15 && last <= 150 && contam === 0;
    judged = { iso, last };
    X.row([MED[pickKey(MED, P.med, "na")][0].split(" (")[0], nf(agar, 2), nf(pHafter, 2), autm + " мин", PAT[pickKey(PAT, P.pat, "q4")][0], last, iso ? "тийм" : "үгүй", contam ? `бохирдол ${contam}` : gelOK ? (sterile ? "цэвэр" : "ариутгал дутуу") : "гель үүсээгүй"]);
    X.step(5);
    X.result(iso
      ? `<b>Цэвэр өсгөвөр гарлаа.</b> Сүүлчийн талбайд ${last} тусгаарласан колони (15–150 хязгаарт), бохирдолгүй. Шингэрэлт: гогцоог талбай бүрийн дунд шатаасан тул ойролцоогоор 150 дахин; ${nQ} талбайн зураас нийт ~10<sup>${nf(Math.log10(150 ** (nQ - 1)), 1)}</sup> дахин шингэрүүлэв. Агар ${nf(agar, 2)} % — хатуу, pH ${nf(pHafter, 2)}, автоклав ${autm} мин (121 °C).`
      : `<b>Цэвэр колони гарсангүй.</b> ${!gelOK ? (agar < 1.2 ? "Агарын агууламж 1.2 %-аас бага — гель үүсэхгүй. " : "pH &lt; 5.6 орчныг автоклавдахад агар гидролизддэг — ариутгасны дараа хүчиллэгийг тохируул. ") : ""}${!sterile ? "121 °C-т 15 мин хүрэхгүй автоклав — спор үлдэж бохирдол гарна. " : ""}${contam ? `Бохирдлын ${contam} колони — гогцоог талбай бүрийн дунд шатаа, ажлыг шатаагчийн ойролцоо хий. ` : ""}${gelOK && sterile && last > 150 ? "Сүүлчийн талбай хэт өтгөн — инокулюмыг багасгах эсвэл 4 талбайн зураас хийх. " : ""}${gelOK && sterile && last < 15 && last >= 0 ? "Сүүлчийн талбайд колони бараг алга — инокулюм бага эсвэл инкубацийн нөхцөл тохироогүй. " : ""}`);
    drawPanel();
  }

  const I = {
    title: "Тэжээлт орчин бэлтгэх, асептик тарилт ба зураасаар цэвэр колони гаргах",
    goal: "Тэжээлт орчны найрлага, <b>агарын агууламж</b> ба <b>pH</b>-г тогтоож, 121 °C-т автоклавдаж, аяганд цутгах; <b>асептик</b> нөхцөлд гогцоогоор 3 эсвэл 4 талбайн зураас хийж шингэрүүлэх; инкубацийн дараа талбай тус бүрийн колонийг тоолж <b>тусгаарласан цэвэр колони</b> (15–150) гарсан эсэхийг дүгнэх.",
    kit: ["Эрлэнмейерийн колбо, халаагч-хутгагч", "Автоклав 121 °C (0.1 МПа)", "Петрийн аяга, Бунзений шатаагч, инокуляцийн гогцоо", "pH-метр, пептон, агар, NaCl", "Инкубатор 25–45 °C", "Тэжээлт орчин: шим агар, PCA, Сабуро, MRS, заагч сонгомол орчин"],
    theory: "<p><b>Орчны бүрэлдэхүүн:</b> нүүрстөрөг ба азотын эх үүсвэр (пептон, ханд), эрдэс давс, ургалтын хүчин зүйл, агар 1.2–1.8 % (гель үүсгэгч, бичил биетэн задалдаггүй). Агар 42–45 °C-т гель болж, 85 °C-аас дээш хайлна.</p>" +
      "<p><b>Ариутгал:</b> 121 °C-т 15 мин (0.1 МПа) — чийглэг халуун, F₀ ≈ 15 мин. Автоклавын дараа pH ойролцоогоор 0.1–0.2 нэгжээр буурдаг тул pH-г ариутгасны дараа шалгана. pH &lt; 5.6 орчныг автоклавдахад агар хүчлийн гидролизд орж гель үүсэхгүй — хүчиллэгийг ариутгасны дараа ариун уусмалаар тохируулна.</p>" +
      "<p><b>Зураасаар шингэрүүлэх:</b> талбай бүрийн дунд гогцоог улаан болтол шатааж хөргөхөд дараагийн талбай руу шилжих эсийн тоо ~100–200 дахин буурна; шатаахгүй бол ~10 дахин. 4 талбайн зураас 10⁵–10⁶ дахин шингэрүүлж, сүүлчийн талбайд тусдаа колони өгнө.</p>" +
      "<p><b>Цэвэр өсгөвөр:</b> нэг колони = нэг эсээс гаралтай хэсэг (CFU). Тусгаарласан гэж үзэх шалгуур — сүүлчийн талбайд 15–150 колони, хоорондоо хүрэлцээгүй, бохирдлын өөр морфологи алга. Сонгомол орчин (Сабуро pH 5.6, MRS, цөстэй заагч орчин) өөр бүлгийн ургалтыг дарна.</p>",
    safety: "Шатаагчтай ажиллахад үс, ханцуйг цуглуул, спиртийг ойр бүү тавь; халуун гогцоог орчинд хүргэхээс өмнө 5–10 секунд хөргө (шүршилт гарна). Автоклавыг даралт бүрэн буухаас өмнө нээхгүй — буцалгах шатнаас болж түлэгдэнэ. Ажлын хэсгийг 70 % спиртээр арчиж, хэрэглэсэн өсгөврийг автоклавдаж устгана; биологийн хаягдлыг гэр ахуйн хогонд хийхгүй.",
    steps: ["Орчны төрөл, агар %, pH-г тогтоож хайлуулна", "121 °C-т 15 мин автоклавдана", "45–50 °C хүртэл хөргөж Петрийн аяганд цутгаж хатаана", "Гогцоог шатааж, 3 эсвэл 4 талбайн зураас хийнэ", "Тохирох температурт инкубацлана", "Талбай тус бүрийн колонийг тоолж тусгаарлалтыг дүгнэнэ"],
    params: [
      { k: "med", n: "Тэжээлт орчин", opts: Object.entries(MED).map(([k, m]) => [k, m[0]]), v: "na" },
      { k: "agar", n: "Агарын агууламж", u: "%", min: 0.4, max: 2.5, step: 0.1, v: 1.5 },
      { k: "pH", n: "pH (ариутгахын өмнө)", min: 4.0, max: 8.5, step: 0.1, v: 7.2 },
      { k: "aut", n: "Автоклав 121 °C", u: "мин", opts: [[0, "0 — автоклавдаагүй"], [10, "10 мин"], [15, "15 мин (стандарт)"], [20, "20 мин"], [30, "30 мин"]], v: 15 },
      { k: "inoc", n: "Инокулюмын өтгөн байдал", u: "log CFU/мл", min: 3, max: 9, step: 0.5, v: 7 },
      { k: "pat", n: "Зураасын хэв", opts: Object.entries(PAT).map(([k, p]) => [k, p[0]]), v: "q4" },
      { k: "flame", n: "Талбай бүрийн дунд гогцоог шатаах", bool: true, v: true },
      { k: "Tinc", n: "Инкубацийн температур", u: "°C", min: 15, max: 45, step: 1, v: 37 },
      { k: "tinc", n: "Инкубацийн хугацаа", u: "ц", min: 10, max: 72, step: 2, v: 24 },
    ],
    actions: [{ k: "melt", n: "Орчин хайлуулах", pri: true, icon: "fire" }, { k: "auto", n: "Автоклавдах", icon: "timer" },
      { k: "pour", n: "Аяганд цутгах", icon: "drop" }, { k: "streak", n: "Асептик зураас хийх", icon: "rec" },
      { k: "inc", n: "Инкубацлах", icon: "play" }, { k: "judge", n: "Колони тоолж дүгнэх", icon: "check" }, { k: "new", n: "Шинэ туршилт", icon: "reset" }],
    chart: { x: "Зураасын талбай", y: "Колонийн тоо", type: "line", logy: true, series: [{ n: "Талбай", c: "#2563eb" }, { n: "Бохирдол", c: "#e11d48" }] },
    cols: ["Орчин", "Агар %", "pH", "Автоклав", "Зураас", "Сүүлийн талбай", "Тусгаарлалт", "Тэмдэглэл"],
    view: { pos: [0.2, 7.4, 12.2], target: [-0.3, 1.0, 0.2] },
    reset() { seed = newSeed(); st = 0; judged = null; colonies = []; sect = [0, 0, 0, 0]; contam = 0; incT = 0; hp.set(0); burn.set(0); bub.set(0); flask.setColor("#fef3c7", 0.75); prep(); drawDish(); drawPanel(); setChart(); X.result(null); },
    onParam() { prep(); if (st >= 4) { streak(); } dirty = true; drawPanel(); setChart(); },
    onAction(k) {
      if (k === "melt") { st = Math.max(st, 1); hp.set(0.9); bub.set(0.5); flask.setColor(MED[pickKey(MED, P.med, "na")][1], 0.8); X.step(0); X.note("Орчныг 100 °C хүртэл халааж бүрэн хайлуулав"); }
      else if (k === "auto") { if (st < 1) { X.note("Эхлээд орчноо хайлуул", true); return; } st = Math.max(st, 2); prep(); aut.scr?.set([`121 °C`, `${+P.aut} мин`]); X.step(1); X.note(sterile ? "Автоклав дууслаа — орчин ариун" : "Автоклавын хугацаа хангалтгүй", !sterile); }
      else if (k === "pour") { if (st < 2) { X.note("Эхлээд автоклавда", true); return; } st = Math.max(st, 3); hp.set(0); bub.set(0); prep(); drawDish(); X.step(2); X.note(gelOK ? "Аяганд цутгаж хатаалаа" : "Гель үүсэхгүй байна", !gelOK); }
      else if (k === "streak") { if (st < 3) { X.note("Эхлээд аяганд цутга", true); return; } st = Math.max(st, 4); burn.set(0.8); streak(); drawDish(); X.step(3); }
      else if (k === "inc") { if (st < 4) { X.note("Эхлээд тарилт хий", true); return; } st = 5; incT = 0; streak(); inc.scr?.set([`${+P.Tinc} °C`, `${+P.tinc} ц`]); X.step(4); }
      else if (k === "judge") { if (st < 5) { X.note("Эхлээд инкубацла", true); return; } judge(); }
      else if (k === "new") { seed = newSeed(); st = 0; judged = null; colonies = []; sect = [0, 0, 0, 0]; contam = 0; hp.set(0); burn.set(0); bub.set(0); X.result(null); }
      dirty = true; drawDish(); drawPanel(); setChart();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (st === 5 && incT < 1) { incT = Math.min(1, incT + dt * 0.5); for (const c of colonies) c.vis = clamp((+P.tinc - 10) / 14, 0, 1) * incT; dirty = true; }
      if (dirty && g6(dt)) { dirty = false; drawDish(); }
    },
    read() {
      const { agar, autm } = prep(), nQ = PAT[pickKey(PAT, P.pat, "q4")][1];
      return [["Шат", STG[clamp(st, 0, 5)]], ["Агарын гель", gelOK ? "хатуу" : "үүсээгүй"], ["pH (ариутгалын дараа)", nf(pHafter, 2)],
        ["Ариутгал", sterile ? "121 °C / " + autm + " мин — ариун" : "хангалтгүй"],
        ["Талбайн колони", st >= 5 ? sect.slice(0, nQ).join(" / ") : "—"],
        ["Бохирдол", st >= 5 ? String(contam) : "—"],
        ["Тусгаарлалт", judged ? (judged.iso ? "тийм" : "үгүй") : "—"]];
    },
    busy: () => st === 5 && incT < 1,
    snap: () => ({ seed, st, incT, judged: judged ? judged.iso : null }),
    load(s) {
      if (!s || typeof s !== "object") return;
      const ns = (+s.seed >>> 0) || seed; seed = ns;
      st = clamp(fin(+s.st, 0) | 0, 0, 5); incT = clamp(fin(+s.incT, 0), 0, 1);
      prep(); if (st >= 4) streak(); if (st >= 5) for (const c of colonies) c.vis = clamp((+P.tinc - 10) / 14, 0, 1) * incT;
      judged = typeof s.judged === "boolean" ? { iso: s.judged, last: sect[PAT[pickKey(PAT, P.pat, "q4")][1] - 1] || 0 } : null;
      hp.set(st >= 1 && st < 3 ? 0.9 : 0); bub.set(st >= 1 && st < 3 ? 0.5 : 0); burn.set(st >= 4 ? 0.8 : 0);
      dirty = true; drawDish(); drawPanel(); setChart();
    },
    dispose() {},
  };
  prep(); drawDish(); drawPanel(); setChart();
  return I;
};

/* ======================= stain — будах аргуудын харьцуулалт ======================= */
M.stain = (X) => {
  const P = X.p;
  // арга: [нэр, үндсэн будаг, [t1 доод, дээд], өнгөгүйжүүлэлт [доод, дээд] | null, сөрөг будаг, халуун бэхэлгээ шаардах, уураар халаах]
  const MET = {
    simple: { n: "Энгийн будалт (метилен хөх)", dye: "#1d4ed8", t1: [30, 60], dec: null, cnt: null, fix: 1, steam: 0, use: "хэлбэр, байршил" },
    neg: { n: "Сөрөг будалт (нигрозин)", dye: "#111827", t1: [10, 40], dec: null, cnt: null, fix: 0, steam: 0, use: "эсийн хэмжээ, хэлбэр гажилтгүй" },
    spore: { n: "Спорын будалт (Шеффер–Фултон)", dye: "#15803d", t1: [240, 360], dec: [20, 45], cnt: "#dc2626", fix: 1, steam: 1, use: "эндоспор (ногоон) / вегетатив эс (ягаан)" },
    afb: { n: "Хүчилд тэсвэртэй будалт (Цил–Нильсен)", dye: "#e11d48", t1: [240, 360], dec: [15, 30], cnt: "#1d4ed8", fix: 1, steam: 1, use: "хүчил-спиртэд тэсвэртэй эсийн хана" },
    caps: { n: "Капсулын будалт (Хисс, зэсийн сульфатаар угаах)", dye: "#7c3aed", t1: [40, 90], dec: [5, 20], cnt: null, fix: 0, steam: 0, use: "капсул (цайвар бүс)" },
  };
  const FIX = { none: ["Бэхжүүлээгүй", 0], heat: ["Халуунаар (3 удаа дамжуулах)", 1], over: ["Хэт халаасан", 2], meoh: ["Метанолаар 1 мин", 3] };
  const THK = { thin: ["Нимгэн (нэг давхарга)", 1], med: ["Дунд", 0.85], thick: ["Зузаан (бөөгнөрсөн)", 0.45] };
  let seed = 1, st = 0, score = null, dirty = true, cells = [];
  const g8 = gate(8);

  /* ---- 3D ---- */
  const sink = X.rbox(4.6, 0.45, 2.4, 0.08, "#94a3b8", { m: 0.4, r: 0.4 }); X.add(sink, -2.4, 0, 1.0); X.tag(sink, "Будалтын суултуур");
  const bars = [-0.9, 0.9].map((z) => { const b = X.cyl(0.035, 0.035, 3.6, "#cbd5e1", { m: 0.9 }); b.rotation.z = Math.PI / 2; X.add(b, -4.2, 0.6, 1.0 + z); return b; });
  const slide = X.box(1.6, 0.03, 0.5, "#e0f2fe", { op: 0.8 }); X.add(slide, -2.4, 0.62, 1.0); X.tag(slide, "Бэлдмэл (түрхэц)");
  const smear = X.box(0.9, 0.012, 0.34, "#f8fafc"); X.add(smear, -2.4, 0.655, 1.0);
  const dyeB = Object.entries(MET).map(([k, m], i) => { const b = X.bottle({ r: 0.19, h: 0.62, color: m.dye, label: ["Будаг", "Нигрозин", "Малахит", "Фуксин", "Виолет"][i] }); X.add(b, -4.6 + i * 0.62, 0, -1.5); X.tag(b, m.n); return b; });
  const wash = X.bottle({ r: 0.22, h: 0.7, color: "#38bdf8", cap: "#0ea5e9", label: "Усаар угаах" }); X.add(wash, -0.9, 0, -1.4);
  const burn = X.burner(); X.add(burn.g, 0.6, 0, 1.6); X.tag(burn.g, "Шатаагч — халуун бэхэлгээ, уур");
  const mic = X.microscope(); X.add(mic.g, 3.0, 0, 0.4); mic.setObj(3); X.label("Микроскоп 100×", [3.0, 5.0, 0.4]);
  const pnl = panel(X, 3.2, 2.0, 1.0, { px: 840 }); X.add(pnl.g, 5.6, 0, -1.4, -0.7);
  const oc = X.overlay({ title: "Будсан түрхэц (1000×)", round: true, w: 330, h: 330 });

  /* ---- загвар: алхмын хугацааны цонх ---- */
  const win = (t, lo, hi) => { t = fin(t, 0); if (t >= lo && t <= hi) return 1; return t < lo ? clamp(0.25 + 0.75 * (t / Math.max(1, lo)), 0, 1) : clamp(Math.exp(-(t - hi) / Math.max(4, hi * 0.5)), 0, 1); };
  function quality() {
    const m = MET[pickKey(MET, P.meth, "simple")], fx = FIX[pickKey(FIX, P.fix, "heat")][1], tk = THK[pickKey(THK, P.thick, "thin")][1];
    const errs = [];
    let fixF = 1;
    if (m.fix) { if (fx === 0) { fixF = 0.25; errs.push("бэхжүүлээгүй — эсүүд угаалтаар арилсан"); } else if (fx === 2) { fixF = 0.55; errs.push("хэт халаалт — эс хэлбэрээ алдсан"); } else if (fx === 3) fixF = 0.95; }
    else if (fx === 1 || fx === 2) { fixF = 0.5; errs.push("халуун бэхэлгээ энэ аргад тохиромжгүй — бүтэц агшсан"); }
    const f1 = win(+P.t1, m.t1[0], m.t1[1]); if (f1 < 0.8) errs.push(+P.t1 < m.t1[0] ? "үндсэн будгийн хугацаа богино" : "үндсэн будаг хэт удсан — дэвсгэр будагдсан");
    let f2 = 1;
    if (m.dec) { f2 = win(+P.t2, m.dec[0], m.dec[1]); if (+P.t2 > m.dec[1] * 1.6) errs.push("хэт өнгөгүйжүүлсэн — хуурамч сөрөг үр дүн"); else if (+P.t2 < m.dec[0] * 0.6) errs.push("дутуу өнгөгүйжүүлсэн — хуурамч эерэг үр дүн"); }
    let f3 = 1;
    if (m.steam) { if (!P.steam) { f3 = 0.2; errs.push("уураар халаагаагүй — будаг эсийн ханыг нэвтрээгүй"); } }
    if (tk < 0.6) errs.push("түрхэц зузаан — эсүүд давхцаж ялгагдахгүй");
    const q = clamp(100 * fixF * f1 * f2 * f3 * tk, 0, 100);
    const contrast = clamp(f1 * (m.dec ? f2 : 1) * (m.steam ? f3 : 1) * tk, 0, 1);
    return { m, q: Math.round(q), contrast, errs, f1, f2, f3, fixF, tk };
  }
  function genCells() {
    const r = rng(seed); cells = [];
    const n = 70;
    for (let i = 0; i < n; i++) cells.push({ x: r(), y: r(), a: r() * TAU, l: 2.4 + 0.6 * r.g(), w: 0.75 + 0.15 * r.g(), sp: r() < 0.45, cap: r() < 0.6, k: r() < 0.3 ? 2 : 1 });
    dirty = true;
  }
  function drawSmear() {
    const c = oc.ctx, W = oc.W, H = oc.H, Q = quality(), m = Q.m, sc = W / 60, R0 = W / 2;
    c.save(); c.clearRect(0, 0, W, H); c.beginPath(); c.arc(R0, R0, R0, 0, TAU); c.clip();
    c.fillStyle = P.meth === "neg" ? "#1f2937" : P.meth === "caps" ? "#dbeafe" : "#f8fafc"; c.fillRect(0, 0, W, H);
    if (st < 3) { c.restore(); fitTxt(c, st < 1 ? "Түрхэц бэлтгээгүй" : st < 2 ? "Бэхжүүлээгүй түрхэц" : "Будаагүй түрхэц", W / 2, H / 2, W - 40, { px: 18, a: "center", c: "#334155" }); return; }
    const al = clamp(0.25 + 0.75 * Q.contrast, 0.1, 1), lost = Q.fixF < 0.5;
    const dens = lost ? 0.25 : THK[pickKey(THK, P.thick, "thin")][1] < 0.6 ? 1 : 0.75;
    for (const b of cells) {
      if (rngPick(b.x + b.y) > dens) continue;
      const x = b.x * W, y = b.y * H, l = b.l * sc, w = b.w * sc;
      c.save(); c.translate(x, y); c.rotate(b.a);
      if (P.meth === "neg") { c.fillStyle = "rgba(248,250,252,.95)"; c.beginPath(); c.ellipse(0, 0, l / 2, w / 2, 0, 0, TAU); c.fill(); }
      else if (P.meth === "caps") { c.fillStyle = `rgba(226,232,240,${0.8 * al})`; if (b.cap) { c.beginPath(); c.ellipse(0, 0, l / 2 + w * 0.6, w / 2 + w * 0.6, 0, 0, TAU); c.fill(); }
        c.fillStyle = `rgba(124,58,237,${al})`; c.beginPath(); c.ellipse(0, 0, l / 2, w / 2, 0, 0, TAU); c.fill(); }
      else {
        const over = m.dec ? clamp(1 - (+P.t2 - m.dec[1]) / Math.max(8, m.dec[1]), 0, 1) : 1;
        const useDye = m.cnt ? (P.meth === "spore" ? (b.sp ? m.dye : m.cnt) : (b.k === 2 ? m.dye : m.cnt)) : m.dye;
        const aa = (useDye === m.dye && m.dec ? al * over : al);
        c.fillStyle = hexA(useDye, clamp(aa, 0.08, 1));
        c.beginPath(); c.ellipse(0, 0, l / 2, w / 2, 0, 0, TAU); c.fill();
        if (P.meth === "spore" && b.sp) { c.fillStyle = hexA(m.dye, clamp(al * (P.steam ? 1 : 0.15), 0.05, 1)); c.beginPath(); c.ellipse(l * 0.2, 0, w * 0.45, w * 0.4, 0, 0, TAU); c.fill(); }
        c.strokeStyle = "rgba(15,23,42,.2)"; c.lineWidth = 0.5; c.stroke();
      }
      c.restore();
    }
    if (THK[pickKey(THK, P.thick, "thin")][1] < 0.6) { c.fillStyle = hexA(m.dye, 0.22); for (let i = 0; i < 12; i++) { const rr0 = 18 + (i * 37) % 60; c.beginPath(); c.arc((i * 83) % W, (i * 137) % H, rr0, 0, TAU); c.fill(); } }
    c.restore();
    fitTxt(c, `${m.n} · контраст ${pct(Q.contrast, 0)}`, W / 2, H - 10, W - 16, { px: 13, a: "center", c: "#e2e8f0", halo: "rgba(2,6,23,.8)" });
  }
  const rngPick = (v) => { const x = Math.sin(v * 127.1 + seed * 0.0013) * 43758.5453; return x - Math.floor(x); };
  const hexA = (h, a) => { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${nf(a, 2)})`; };
  function drawPanel() {
    const Q = quality();
    pnl.scr.set((c, W, H) => {
      c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
      txt(c, "БУДАЛТЫН ЧАНАР", 20, 28, { f: F(19, 800), c: "#5eead4" });
      fitTxt(c, Q.m.n, W - 20, 28, W * 0.55, { px: 15, w: 700, c: "#94a3b8", a: "right" });
      const rows = [["Бэхэлгээ", FIX[pickKey(FIX, P.fix, "heat")][0]], ["Үндсэн будаг", `${+P.t1} с (зорилт ${Q.m.t1[0]}–${Q.m.t1[1]} с)`],
        ["Өнгөгүйжүүлэлт", Q.m.dec ? `${+P.t2} с (зорилт ${Q.m.dec[0]}–${Q.m.dec[1]} с)` : "хэрэглэхгүй"],
        ["Уураар халаах", Q.m.steam ? (P.steam ? "тийм" : "үгүй — алдаа") : "шаардлагагүй"],
        ["Түрхэцийн зузаан", THK[pickKey(THK, P.thick, "thin")][0]], ["Ялгах зорилт", Q.m.use]];
      rows.forEach((r, i) => kv(c, r[0], r[1], 20, 62 + i * 27, W - 40, { kf: F(15, 600), vf: F(16) }));
      const cc = Q.q >= 80 ? "#4ade80" : Q.q >= 50 ? "#fbbf24" : "#f87171";
      c.fillStyle = cc; rr(c, 20, H - 62, W - 40, 44, 8); c.globalAlpha = 0.16; c.fill(); c.globalAlpha = 1; c.strokeStyle = cc; c.lineWidth = 2; c.stroke();
      fitTxt(c, `Оноо ${Q.q} / 100 · ${Q.errs[0] || "алдаагүй"}`, W / 2, H - 40, W - 56, { px: 16, a: "center", c: cc });
    });
  }
  function setChart() {
    const m = MET[pickKey(MET, P.meth, "simple")];
    if (m.dec) {
      X.chartCfg({ x: "Өнгөгүйжүүлэлтийн хугацаа, с", y: "Харьцангуй дохио", type: "line", xr: [0, Math.max(60, m.dec[1] * 2.6)], yr: [0, 1.05],
        series: [{ n: "Зорилтот бүтцийн дохио", c: "#16a34a" }, { n: "Дэвсгэр/вегетатив үлдэц", c: "#e11d48" }, { n: "Одоогийн тохиргоо", c: "#2563eb" }],
        lines: [{ x: m.dec[0], n: "зорилтын доод", c: "#94a3b8" }, { x: m.dec[1], n: "зорилтын дээд", c: "#94a3b8" }] });
      const A = [], B = [];
      for (let t = 0; t <= Math.max(60, m.dec[1] * 2.6); t += 1) { A.push([t, clamp(Math.exp(-Math.max(0, t - m.dec[1]) / (m.dec[1] * 0.8)), 0, 1)]); B.push([t, clamp(Math.exp(-t / (m.dec[0] * 0.8)), 0, 1)]); }
      X.plotSet(0, A); X.plotSet(1, B); X.plotSet(2, [[clamp(+P.t2, 0, 999), quality().contrast]]);
    } else {
      X.chartCfg({ x: "Үндсэн будгийн хугацаа, с", y: "Харьцангуй контраст", type: "line", xr: [0, Math.max(120, m.t1[1] * 2.4)], yr: [0, 1.05],
        series: [{ n: "Контраст", c: "#16a34a" }, { n: "Одоогийн тохиргоо", c: "#2563eb" }],
        lines: [{ x: m.t1[0], n: "зорилтын доод", c: "#94a3b8" }, { x: m.t1[1], n: "зорилтын дээд", c: "#94a3b8" }] });
      const A = []; for (let t = 0; t <= Math.max(120, m.t1[1] * 2.4); t += 2) A.push([t, win(t, m.t1[0], m.t1[1])]);
      X.plotSet(0, A); X.plotSet(1, [[clamp(+P.t1, 0, 999), win(+P.t1, m.t1[0], m.t1[1])]]);
    }
  }
  function judge() {
    const Q = quality();
    score = Q.q;
    X.row([Q.m.n.split(" (")[0], FIX[pickKey(FIX, P.fix, "heat")][0], +P.t1, Q.m.dec ? +P.t2 : "—", THK[pickKey(THK, P.thick, "thin")][0], pct(Q.contrast, 0), Q.errs.length ? Q.errs.join("; ") : "алдаагүй", Q.q]);
    X.step(4);
    X.result(`<b>${Q.m.n}</b> — оноо <b>${Q.q}/100</b>, контраст ${pct(Q.contrast, 0)}. Ялгах зорилт: ${Q.m.use}. ` +
      (Q.errs.length ? `Илэрсэн алдаа: ${Q.errs.join("; ")}. ` : "Алхам бүр зорилтот хугацаандаа. ") +
      (Q.m.dec ? `Өнгөгүйжүүлэлт бол шийдвэрлэх алхам: ${Q.m.dec[0]}–${Q.m.dec[1]} с — богино бол хуурамч эерэг, урт бол хуурамч сөрөг үр дүн өгнө. ` : "") +
      (Q.m.steam ? "Уураар халаах нь будгийг липид ихтэй хананд нэвтрүүлнэ. " : "") + `Хяналтын бэлдмэлтэй (эерэг ба сөрөг хяналт) зэрэг будаж баталгаажуулна.`);
    drawPanel();
  }

  const I = {
    title: "Будах аргуудын харьцуулалт: энгийн, сөрөг, спорын, хүчилд тэсвэртэй ба капсулын будалт",
    goal: "Будах арга бүрийн <b>бэхэлгээ</b>, <b>алхмын хугацаа</b>, <b>өнгөгүйжүүлэлт</b> ба <b>түрхэцийн зузааныг</b> өөрчилж, будалтын чанар, контраст, хуурамч эерэг/сөрөг үр дүнгийн шалтгааныг тогтоох; арга бүрийн зорилт (хэлбэр, эндоспор, капсул, хүчилд тэсвэртэй хана)-д тохирох нөхцөлийг сонгох.",
    kit: ["Будалтын тавиур, суултуур, усаар угаагч", "Метилен хөх, нигрозин, малахит ногоон, карбол фуксин, кристал виолет, сафранин", "Хүчил-спирт (өнгөгүйжүүлэгч), зэсийн сульфатын уусмал", "Бунзений шатаагч, уурын тавиур", "Микроскоп 100× иммерс", "Сургалтын, хоргүй хяналтын бэлдмэл (эерэг, сөрөг хяналт)"],
    theory: "<p><b>Бэхэлгээ:</b> халуун бэхэлгээ эсийг шилэнд наалдуулж, уураг коагуляцлана; хэт халаалт хэлбэрийг гажуудуулна. Капсул, сөрөг будалтад халуун бэхэлгээ хийхгүй (капсул агшина) — агаарт хатаана.</p>" +
      "<p><b>Энгийн будалт:</b> нэг үндсэн будаг (метилен хөх 30–60 с) — хэлбэр, байршил, хэмжээ.</p>" +
      "<p><b>Сөрөг будалт:</b> нигрозин, тушь — эс будагдахгүй, дэвсгэр будагдана; дулаан, химийн гажилтгүй тул эсийн бодит хэмжээг үнэлнэ.</p>" +
      "<p><b>Спорын будалт (Шеффер–Фултон):</b> малахит ногоон + уураар 5 мин (спорын давхар бүрхэвч нэвчихгүй тул халаалт шаардлагатай) → усаар 20–45 с өнгөгүйжүүлэх → сафранин. Спор ногоон, вегетатив эс ягаан.</p>" +
      "<p><b>Хүчилд тэсвэртэй будалт (Цил–Нильсен):</b> карбол фуксин + уур → хүчил-спиртээр 15–30 с → метилен хөх. Миколын хүчил ихтэй хана будгийг барина. Хэт өнгөгүйжүүлэлт хуурамч сөрөг, дутуу нь хуурамч эерэг үр дүн өгнө.</p>" +
      "<p><b>Чанарын хяналт:</b> бүх будалтыг мэдэгдэх эерэг ба сөрөг хяналтын бэлдмэлтэй зэрэг гүйцэтгэж, түрхэц нэг эсийн давхаргатай байхыг шаардана (CLSI M07/ISO 7218 — ерөнхий арга зүй).</p>",
    safety: "Будгийн уусмалууд (карбол фуксин, малахит ногоон) хортой, арьсыг будна — бээлий, халад, нүдний хамгаалалт. Хүчил-спирт нь шатамхай — шатаагчаас хол, тусад нь хэрэглэнэ. Уурын тавиурыг хяналтгүй орхихгүй. Будалтын хаягдлыг урсгал ус руу асгахгүй, химийн хаягдлын саванд цуглуулна. Хэрэглэсэн бэлдмэлийг халдваргүйжүүлж устгана.",
    steps: ["Нимгэн түрхэц бэлтгэж агаарт хатаана", "Аргад тохирсон бэхэлгээг сонгоно (халуун / метанол / бэхэлгээгүй)", "Үндсэн будгийг зорилтот хугацаагаар үйлчилнэ (шаардлагатай бол уураар халаана)", "Өнгөгүйжүүлж, сөрөг будгаар будна", "100× иммерсээр үзэж контрастыг үнэлнэ", "Оноог тооцож алдааны шалтгааныг тогтооно"],
    params: [
      { k: "meth", n: "Будах арга", opts: Object.entries(MET).map(([k, m]) => [k, m.n]), v: "simple" },
      { k: "fix", n: "Бэхэлгээ", opts: Object.entries(FIX).map(([k, f]) => [k, f[0]]), v: "heat" },
      { k: "t1", n: "Үндсэн будгийн хугацаа", u: "с", min: 5, max: 480, step: 5, v: 45 },
      { k: "t2", n: "Өнгөгүйжүүлэлт", u: "с", min: 0, max: 90, step: 1, v: 20 },
      { k: "steam", n: "Уураар халаах", bool: true, v: false },
      { k: "thick", n: "Түрхэцийн зузаан", opts: Object.entries(THK).map(([k, t]) => [k, t[0]]), v: "thin" },
    ],
    actions: [{ k: "smear", n: "Түрхэц бэлтгэх", pri: true, icon: "drop" }, { k: "fixa", n: "Бэхжүүлэх", icon: "fire" },
      { k: "dye", n: "Будах (бүх алхам)", icon: "play" }, { k: "view", n: "Микроскопоор үзэх", icon: "eye" },
      { k: "judge", n: "Чанарыг дүгнэх", icon: "check" }, { k: "new", n: "Шинэ дээж", icon: "reset" }],
    chart: { x: "Хугацаа, с", y: "Харьцангуй дохио", type: "line", series: [{ n: "Дохио", c: "#16a34a" }, { n: "Дэвсгэр", c: "#e11d48" }, { n: "Одоогийн", c: "#2563eb" }] },
    cols: ["Арга", "Бэхэлгээ", "t₁, с", "Өнгөгүйж., с", "Зузаан", "Контраст", "Алдаа", "Оноо"],
    view: { pos: [0.2, 6.6, 11.0], target: [-0.4, 1.2, 0.4] },
    reset() { seed = newSeed(); st = 0; score = null; burn.set(0); genCells(); drawPanel(); setChart(); X.result(null); },
    onParam() { dirty = true; drawPanel(); setChart(); },
    onAction(k) {
      if (k === "smear") { st = Math.max(st, 1); genCells(); X.step(0); X.note("Нимгэн түрхэц хийж агаарт хатаав"); }
      else if (k === "fixa") { if (st < 1) { X.note("Эхлээд түрхэц бэлтгэ", true); return; } st = Math.max(st, 2); burn.set(FIX[pickKey(FIX, P.fix, "heat")][1] === 3 ? 0 : 0.7); X.step(1); }
      else if (k === "dye") { if (st < 2) { X.note("Эхлээд бэхжүүл", true); return; } st = Math.max(st, 3); burn.set(P.steam ? 0.8 : 0); X.step(2); X.step(3); }
      else if (k === "view") { if (st < 3) { X.note("Эхлээд будалтаа хий", true); return; } oc.show(true); X.step(4); }
      else if (k === "judge") { if (st < 3) { X.note("Эхлээд будалтаа хий", true); return; } judge(); }
      else if (k === "new") { seed = newSeed(); st = 0; score = null; burn.set(0); genCells(); X.result(null); }
      dirty = true; drawPanel(); setChart();
    },
    tick(dt) { if (dirty && g8(clamp(fin(dt), 0, 0.05))) { dirty = false; drawSmear(); } },
    read() {
      const Q = quality();
      return [["Арга", Q.m.n.split(" (")[0]], ["Шат", ["бэлтгээгүй", "түрхсэн", "бэхжүүлсэн", "будсан", "дүгнэсэн"][clamp(st, 0, 4)]],
        ["Үндсэн будаг", `${+P.t1} с / зорилт ${Q.m.t1[0]}–${Q.m.t1[1]} с`],
        ["Өнгөгүйжүүлэлт", Q.m.dec ? `${+P.t2} с / зорилт ${Q.m.dec[0]}–${Q.m.dec[1]} с` : "—"],
        ["Контраст", pct(Q.contrast, 0)], ["Илэрсэн алдаа", Q.errs.length ? String(Q.errs.length) : "алга"], ["Чанарын оноо", score == null ? "—" : `${score} / 100`]];
    },
    busy: () => false,
    snap: () => ({ seed, st, score }),
    load(s) {
      if (!s || typeof s !== "object") return;
      const ns = (+s.seed >>> 0) || seed; if (ns !== seed) { seed = ns; genCells(); }
      st = clamp(fin(+s.st, 0) | 0, 0, 4); score = Number.isFinite(+s.score) ? clamp(+s.score, 0, 100) : null;
      burn.set(st >= 2 && (P.steam || FIX[pickKey(FIX, P.fix, "heat")][1] === 1) ? 0.7 : 0);
      dirty = true; drawPanel(); setChart();
    },
    dispose() {},
  };
  genCells(); drawPanel(); setChart();
  return I;
};

/* ======================= ident — биохимийн профиль ба Байесын таних ======================= */
M.ident = (X) => {
  const P = X.p;
  // сургалтын, хоргүй заагч омгууд (эмгэг төрүүлэгч оруулаагүй)
  const TAX = [
    { k: "ec", n: "Гэдэсний бүлгийн заагч саваа (E. coli K-12 сургалтын омог)", pr: 0.3, c: "#2563eb" },
    { k: "en", n: "Enterobacter-ийн сургалтын омог", pr: 0.18, c: "#16a34a" },
    { k: "ci", n: "Citrobacter-ийн сургалтын омог", pr: 0.12, c: "#f59e0b" },
    { k: "ps", n: "Хөрсний флуоресцент Pseudomonas (хоргүй)", pr: 0.16, c: "#0891b2" },
    { k: "bs", n: "Хөрсний спор үүсгэгч Bacillus (хоргүй омог)", pr: 0.14, c: "#7c3aed" },
    { k: "mi", n: "Агаарын заагч Micrococcus (хоргүй)", pr: 0.10, c: "#db2777" },
  ];
  // p(тест эерэг | таксон) — сургалтын лавлах утгууд (Бергийн гарын авлагын ерөнхий дүр зураг)
  const TEST = [
    { k: "cat", n: "Каталаза", t: 90, p: { ec: 0.95, en: 0.97, ci: 0.95, ps: 0.98, bs: 0.97, mi: 0.99 }, pos: "хийн бөмбөлөг", c: "#60a5fa" },
    { k: "oxi", n: "Оксидаза", t: 60, p: { ec: 0.01, en: 0.02, ci: 0.02, ps: 0.95, bs: 0.35, mi: 0.60 }, pos: "ягаан-нил", c: "#8b5cf6" },
    { k: "glu", n: "Глюкозын исгэлт (OF)", t: 24, p: { ec: 0.99, en: 0.99, ci: 0.98, ps: 0.03, bs: 0.55, mi: 0.05 }, pos: "шар (хүчил)", c: "#facc15" },
    { k: "lac", n: "Лактозын задрал", t: 24, p: { ec: 0.93, en: 0.95, ci: 0.60, ps: 0.02, bs: 0.08, mi: 0.05 }, pos: "шар, хийтэй", c: "#fbbf24" },
    { k: "ind", n: "Индол (SIM)", t: 24, p: { ec: 0.97, en: 0.02, ci: 0.10, ps: 0.01, bs: 0.02, mi: 0.01 }, pos: "улаан цагираг", c: "#ef4444" },
    { k: "cit", n: "Симмонсын цитрат", t: 48, p: { ec: 0.02, en: 0.95, ci: 0.90, ps: 0.92, bs: 0.80, mi: 0.30 }, pos: "хөх", c: "#38bdf8" },
    { k: "ure", n: "Уреаза", t: 24, p: { ec: 0.02, en: 0.05, ci: 0.75, ps: 0.20, bs: 0.10, mi: 0.25 }, pos: "ягаан", c: "#f472b6" },
    { k: "mot", n: "Хөдөлгөөн (SIM)", t: 24, p: { ec: 0.90, en: 0.92, ci: 0.92, ps: 0.95, bs: 0.90, mi: 0.02 }, pos: "бүдгэрсэн тарилт", c: "#a3e635" },
    { k: "vp", n: "Фогес–Проскауэр (VP)", t: 24, p: { ec: 0.02, en: 0.93, ci: 0.05, ps: 0.02, bs: 0.85, mi: 0.10 }, pos: "улаан", c: "#fb7185" },
    { k: "nit", n: "Нитратын ангижрал", t: 24, p: { ec: 0.98, en: 0.97, ci: 0.97, ps: 0.85, bs: 0.80, mi: 0.60 }, pos: "улаан (сульфанил)", c: "#f87171" },
  ];
  let seed = 1, truth = 0, res = {}, post = TAX.map((t) => t.pr), dirty = true, best = null;
  const g6 = gate(6);
  const idx = () => iclamp(+P.samp - 1, 6);
  function pickTruth() { const r = rng(seed); const ord = shuffle(TAX.map((_, i) => i), r); truth = ord[idx()]; }

  /* ---- 3D: тестийн тавиур ---- */
  const rackG = X.rack(TEST.length, { gap: 0.56 }); X.add(rackG.g, -1.6, 0, 1.3); X.tag(rackG.g, "Биохимийн тестийн тавиур");
  const tubes = TEST.map((t, i) => { const v = X.vessel("tube", { r: 0.15, h: 1.15, color: "#e2e8f0", level: 0.62, op: 0.8 });
    X.add(v.g, -1.6 + rackG.slots[i][0], 0.1, 1.3); X.tag(v.g, t.n); return v; });
  X.label("Биохимийн тестийн 10 хуруу шил", [-1.6, 1.7, 1.3]);
  const inc = X.device({ w: 2.4, h: 2.0, d: 1.8, color: "#e2e8f0", label: "Инкубатор 35 °C", labelY: 0.3, screen: { w: 1.2, h: 0.42, y: 1.5, bg: "#0b1220", fg: "#fbbf24", init: ["35 °C", "24 ц"] } }); X.add(inc.g, -4.4, 0, -2.2);
  const mon = X.monitor({ w: 5.0, h: 3.0 }); X.add(mon.g, 2.9, 0, -2.4); X.tag(mon.g, "Таних програм — Байесын постериор");
  const pip = pipette(X, "#0ea5e9"); X.add(pip, 3.9, 0.52, 2.0); pip.rotation.z = 0.18; X.tag(pip, "Микротүүвэрлэгч");
  const plate = X.petri({ r: 0.85, agar: "#f4e3b5" }); X.add(plate.g, 2.5, 0, 1.7); X.tag(plate.g, "Цэвэр өсгөврийн аяга");

  /* ---- Байес ---- */
  function readTest(k) {
    const t = TEST.find((x) => x.k === k); if (!t) return;
    const r = rng(seed ^ (k.charCodeAt(0) * 7919) ^ (idx() * 131));
    const pTrue = t.p[TAX[truth].k];
    res[k] = r() < pTrue ? 1 : 0;
    bayes();
    const i = TEST.indexOf(t);
    tubes[i].setColor(res[k] ? t.c : "#cbd5e1", 0.85);
    return res[k];
  }
  function bayes() {
    const pri = P.prior === "flat" ? TAX.map(() => 1 / TAX.length) : TAX.map((t) => t.pr);
    const lp = TAX.map((t, i) => { let v = Math.log(pri[i]);
      for (const t2 of TEST) { const r = res[t2.k]; if (r === undefined) continue; const p = clamp(t2.p[t.k], 0.01, 0.99); v += r ? Math.log(p) : Math.log(1 - p); }
      return v; });
    const mx = Math.max(...lp), ex = lp.map((v) => Math.exp(v - mx)), S = ex.reduce((a, b) => a + b, 0);
    post = ex.map((v) => v / S);
    let bi = 0; for (let i = 1; i < post.length; i++) if (post[i] > post[bi]) bi = i;
    // типичность (T-индекс): ажиглагдсан профиль тэргүүлэгч таксонд хэр ердийн вэ
    let Tix = 1, nT = 0;
    for (const t of TEST) { const r = res[t.k]; if (r === undefined) continue; const p = clamp(t.p[TAX[bi].k], 0.01, 0.99); Tix *= (r ? p : 1 - p) / Math.max(0.01, Math.max(p, 1 - p)); nT++; }
    const H = -post.reduce((a, p) => a + (p > 1e-12 ? p * Math.log2(p) : 0), 0);
    best = { i: bi, p: post[bi], T: nT ? Math.pow(Tix, 1 / nT) : 1, H, n: nT };
    dirty = true;
  }
  // дараагийн тест: хүлээгдэх энтропийн бууралт (мэдээллийн ашиг) хамгийн их нь
  function nextTest() {
    let bk = null, bg = -1;
    for (const t of TEST) {
      if (res[t.k] !== undefined) continue;
      const pPos = TAX.reduce((a, tx, i) => a + post[i] * clamp(t.p[tx.k], 0.01, 0.99), 0);
      const hOf = (r) => { const w = TAX.map((tx, i) => post[i] * (r ? clamp(t.p[tx.k], 0.01, 0.99) : 1 - clamp(t.p[tx.k], 0.01, 0.99)));
        const S = w.reduce((a, b) => a + b, 0) || 1; return -w.reduce((a, v) => { const p = v / S; return a + (p > 1e-12 ? p * Math.log2(p) : 0); }, 0); };
      const gain = (best ? best.H : Math.log2(TAX.length)) - (pPos * hOf(1) + (1 - pPos) * hOf(0));
      if (gain > bg) { bg = gain; bk = t; }
    }
    return bk ? { t: bk, gain: bg } : null;
  }
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H;
    c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    txt(c, "БАЙЕСЫН ТАНИХ ХҮСНЭГТ", 26, 34, { f: F(24, 800), c: "#5eead4" });
    txt(c, `Дээж №${P.samp} · тест ${best ? best.n : 0}/${TEST.length}`, W - 26, 34, { f: F(19, 700), c: "#94a3b8", a: "right" });
    const y0 = 70, bw = W - 400;
    TAX.forEach((t, i) => {
      const y = y0 + i * 40;
      fitTxt(c, t.n, 26, y + 13, 330, { px: 16, w: 600, c: "#cbd5e1" });
      c.fillStyle = "#1e293b"; rr(c, 364, y, bw, 26, 6); c.fill();
      c.fillStyle = t.c; rr(c, 364, y, Math.max(3, bw * clamp(post[i], 0, 1)), 26, 6); c.fill();
      txt(c, pct(post[i], 1), W - 26, y + 13, { f: F(17, 700), c: "#e2e8f0", a: "right" });
    });
    const yT = y0 + TAX.length * 40 + 14;
    c.strokeStyle = "#1e293b"; c.lineWidth = 1; c.beginPath(); c.moveTo(26, yT); c.lineTo(W - 26, yT); c.stroke();
    TEST.forEach((t, i) => {
      const x = 26 + (i % 5) * ((W - 52) / 5), y = yT + 26 + Math.floor(i / 5) * 34;
      const r = res[t.k];
      c.fillStyle = r === undefined ? "#334155" : r ? "#16a34a" : "#475569"; rr(c, x, y, 26, 22, 5); c.fill();
      txt(c, r === undefined ? "?" : r ? "+" : "−", x + 13, y + 11, { f: F(16, 800), a: "center", c: "#f8fafc" });
      fitTxt(c, t.n, x + 32, y + 11, (W - 52) / 5 - 44, { px: 15, w: 600, c: r === undefined ? "#64748b" : "#cbd5e1" });
    });
    if (best) {
      const ok = best.p >= 0.9 && best.T >= 0.5;
      const cc = ok ? "#4ade80" : best.p >= 0.7 ? "#fbbf24" : "#f87171";
      c.fillStyle = cc; rr(c, 26, H - 58, W - 52, 40, 8); c.globalAlpha = 0.16; c.fill(); c.globalAlpha = 1; c.strokeStyle = cc; c.lineWidth = 2; c.stroke();
      fitTxt(c, `${TAX[best.i].n} · %id ${pct(best.p, 1)} · T ${nf(best.T, 2)} · H ${nf(best.H, 2)} бит`, W / 2, H - 38, W - 80, { px: 19, a: "center", c: cc });
    }
    mon.refresh();
  }
  function setChart() { X.bars(TAX.map((t, i) => [t.n.split(" ")[0] + (t.k === "ec" ? " (E. coli)" : ""), +(post[i] * 100).toFixed(2), t.c])); }

  const I = {
    title: "Биохимийн тестийн профилоор таних: Байесын постериор, типичность ба мэдээллийн ашиг",
    goal: "Үл мэдэгдэх цэвэр өсгөврийн биохимийн тестүүдийг (каталаза, оксидаза, нүүрс усны исгэлт, индол, цитрат, уреаза, хөдөлгөөн, VP, нитрат) уншиж, <b>Байесын томьёогоор</b> таксон бүрийн постериор магадлалыг тооцох; <b>%id</b> ба <b>типичность (T)</b>-ээр таних итгэлийг үнэлэх; <b>энтропийн бууралтаар</b> дараагийн хамгийн мэдээлэлтэй тестийг сонгох.",
    kit: ["Цэвэр өсгөврийн аяга (сургалтын, хоргүй омгууд)", "Биохимийн тестийн хуруу шил: OF, лактоз, SIM, Симмонсын цитрат, уреаза, VP, нитрат", "Каталазын H₂O₂ 3 %, оксидазын урвалж", "Инкубатор 35 ± 2 °C", "Таних програм (магадлалын хүснэгт)"],
    theory: "<p><b>Байесын дүрэм:</b> P(таксон | профиль) ∝ P(таксон) · Π<sub>i</sub> p<sub>i</sub><sup>r<sub>i</sub></sup>(1 − p<sub>i</sub>)<sup>1−r<sub>i</sub></sup>, p<sub>i</sub> = p(тест i эерэг | таксон), r<sub>i</sub> ∈ {0,1}. Тестүүдийг нөхцөлт хамааралгүй гэж үзнэ (API-төрлийн системийн үндсэн таамаглал).</p>" +
      "<p><b>%id</b> — хамгийн өндөр постериорын хувь; <b>типичность T</b> — ажиглагдсан профиль тэргүүлэгч таксонд хэр ердийн болох (T &lt; 0.25 бол профиль ер бусын — давтан шалгах). Сайн таних: %id ≥ 90 % ба T ≥ 0.5.</p>" +
      "<p><b>Шеноны энтропи</b> H = −Σ p·log₂p (бит) — тодорхойгүй байдлын хэмжүүр. Тест бүрийн <b>мэдээллийн ашиг</b> = H − E[H | үр дүн]; хамгийн их ашигтайг эхэлж хийвэл цөөн тестээр таних боломжтой.</p>" +
      "<p><b>Чанарын хяналт:</b> тест бүрийг мэдэгдэх эерэг ба сөрөг хяналтын омгоор баталгаажуулна; уншилтын хугацааг (24 ± 2 ц, цитрат 48 ц) баримтална. Биохимийн таних нь 16S рРНХ-ийн дараалалтай хослуулж баталгаажуулна (ISO 7218 — ерөнхий арга зүй).</p>",
    safety: "Зөвхөн сургалтын, хоргүй (BSL-1) омгуудтай ажиллана. Тарилтыг шатаагчийн ойролцоо, асептик нөхцөлд хийнэ; оксидазын урвалж, H₂O₂ нь арьсыг цочроодог — бээлий. Хэрэглэсэн хуруу шил, аягыг 121 °C-т 20 мин автоклавдаж устгана. Ажлын гадаргууг 70 % спиртээр халдваргүйжүүлнэ.",
    steps: ["Цэвэр өсгөврөөс тест бүрт асептик тарилт хийнэ", "35 °C-т 24 ц (цитрат 48 ц) инкубацлана", "Сонгосон тестийг уншиж үр дүнг бүртгэнэ", "Байесын постериорыг тооцоолно", "Дараагийн хамгийн мэдээлэлтэй тестийг сонгож давтана", "%id ба T-ээр таних дүгнэлт гаргана"],
    params: [
      { k: "samp", n: "Үл мэдэгдэх дээж", min: 1, max: 6, step: 1, v: 1 },
      { k: "test", n: "Унших тест", opts: TEST.map((t) => [t.k, t.n]), v: "cat" },
      { k: "prior", n: "Урьдчилсан магадлал", opts: [["flat", "Жигд (1/6)"], ["prev", "Тархалтаар (сургалтын)"]], v: "prev" },
      { k: "inc", n: "Инкубацийн хугацаа", u: "ц", min: 12, max: 48, step: 2, v: 24 },
    ],
    actions: [{ k: "run", n: "Сонгосон тестийг унших", pri: true, icon: "eye" }, { k: "all", n: "Бүх тестийг унших", icon: "zap" },
      { k: "next", n: "Дараагийн хамгийн мэдээлэлтэй тест", icon: "info" }, { k: "id", n: "Таних дүгнэлт", icon: "check" },
      { k: "new", n: "Шинэ үл мэдэгдэх дээж", icon: "shuffle" }],
    chart: { x: "Таксон", y: "Постериор магадлал, %", type: "line", yr: [0, 100], series: [{ n: "Постериор", c: "#2563eb" }] },
    cols: ["Тест", "Үр дүн", "p(+|тэргүүлэгч)", "Тэргүүлэгч таксон", "%id", "T", "H, бит"],
    view: { pos: [0.2, 6.4, 10.4], target: [-0.3, 1.2, 0.0] },
    reset() { seed = newSeed(); res = {}; best = null; pickTruth(); bayes(); tubes.forEach((t) => t.setColor("#e2e8f0", 0.8)); drawMon(); setChart(); X.result(null); },
    onParam(k) {
      if (k === "samp") { res = {}; best = null; pickTruth(); tubes.forEach((t) => t.setColor("#e2e8f0", 0.8)); }
      bayes(); setChart(); dirty = true;
    },
    onAction(k) {
      if (k === "run") {
        const t = TEST.find((x) => x.k === P.test) || TEST[0];
        if (+P.inc < t.t - 2) { X.note(`${t.n}: ${t.t} цагийн инкубаци шаардлагатай`, true); return; }
        const r = readTest(t.k); X.step(2);
        X.row([t.n, r ? "эерэг (+)" : "сөрөг (−)", nf(t.p[TAX[best.i].k], 2), TAX[best.i].n.split(" (")[0], pct(best.p, 1), nf(best.T, 2), nf(best.H, 2)]);
      } else if (k === "all") {
        for (const t of TEST) if (res[t.k] === undefined && +P.inc >= t.t - 2) readTest(t.k);
        X.step(2); const t0 = TEST[0];
        X.row(["Бүх тест", Object.values(res).filter(Boolean).length + " эерэг", nf(t0.p[TAX[best.i].k], 2), TAX[best.i].n.split(" (")[0], pct(best.p, 1), nf(best.T, 2), nf(best.H, 2)]);
      } else if (k === "next") {
        const nx = nextTest();
        if (!nx) { X.note("Бүх тест уншигдсан"); return; }
        X.setParam("test", nx.t.k); X.step(4);
        X.note(`${nx.t.n} — хүлээгдэх мэдээллийн ашиг ${nf(nx.gain, 2)} бит`);
      } else if (k === "id") {
        if (!best || !best.n) { X.note("Эхлээд дор хаяж нэг тест унш", true); return; }
        const ok = best.p >= 0.9 && best.T >= 0.5, right = best.i === truth;
        X.step(5);
        X.result(`<b>Таних дүгнэлт (${best.n} тест):</b> ${TAX[best.i].n} — %id = <b>${pct(best.p, 1)}</b>, типичность T = ${nf(best.T, 2)}, үлдэгдэл энтропи H = ${nf(best.H, 2)} бит. ` +
          (ok ? "Шалгуур хангасан (%id ≥ 90 %, T ≥ 0.5)." : `Шалгуур хангаагүй — ${best.p < 0.9 ? "нэмэлт тест хий (дараагийн хамгийн мэдээлэлтэй тестийг сонго)" : "профиль ер бусын, өсгөврийн цэвэр байдлыг шалга"}.`) +
          ` Бодит дээж: <b>${right && ok ? "зөв танилаа" : right ? "зөв чиглэлд байна" : "өөр таксон — тестийн профилыг дахин шалга"}</b>. 16S рРНХ-ийн дарааллаар баталгаажуулахыг зөвлөнө.`);
      } else if (k === "new") { seed = newSeed(); res = {}; best = null; pickTruth(); tubes.forEach((t) => t.setColor("#e2e8f0", 0.8)); bayes(); X.result(null); X.note("Шинэ үл мэдэгдэх дээж бэлтгэгдлээ"); }
      bayes(); setChart(); dirty = true;
    },
    tick(dt) { if (dirty && g6(clamp(fin(dt), 0, 0.05))) { dirty = false; drawMon(); } },
    read() {
      const nx = nextTest();
      return [["Дээж", `№${P.samp}`], ["Уншсан тест", `${best ? best.n : 0} / ${TEST.length}`],
        ["Тэргүүлэгч таксон", best ? TAX[best.i].n.split(" (")[0] : "—"], ["%id", best ? pct(best.p, 1) : "—"],
        ["Типичность T", best ? nf(best.T, 2) : "—"], ["Энтропи H", best ? nf(best.H, 2) : nf(Math.log2(TAX.length), 2), "бит"],
        ["Дараагийн тест", nx ? `${nx.t.n} (+${nf(nx.gain, 2)} бит)` : "бүгд уншигдсан"]];
    },
    busy: () => false,
    snap: () => ({ seed, res, samp: +P.samp }),
    load(s) {
      if (!s || typeof s !== "object") return;
      const ns = (+s.seed >>> 0) || seed; if (ns !== seed) { seed = ns; pickTruth(); }
      const nr = {};
      if (s.res && typeof s.res === "object") for (const t of TEST) { const v = s.res[t.k]; if (v === 0 || v === 1) nr[t.k] = v; }
      res = nr;
      tubes.forEach((t, i) => t.setColor(res[TEST[i].k] === undefined ? "#e2e8f0" : res[TEST[i].k] ? TEST[i].c : "#cbd5e1", 0.85));
      bayes(); setChart(); dirty = true;
    },
    dispose() {},
  };
  pickTruth(); bayes(); setChart(); drawMon();
  return I;
};

/* ======================= env — орчны хүчин зүйл ба кардинал загвар ======================= */
M.env = (X) => {
  const P = X.p;
  // сургалтын заагч бүлгүүд: кардинал утгууд [Tmin, Topt, Tmax], [pHmin, pHopt, pHmax], awmin, µopt (1/ц), O₂ сонголт
  const ORG = {
    meso: { n: "Мезофил гэдэсний бүлгийн заагч (E. coli K-12 сургалтын омог)", T: [4, 37, 45], pH: [4.4, 7.0, 9.0], aw: 0.95, mu: 1.9, o2: "fac", c: "#2563eb" },
    psy: { n: "Психротроф хөргөлтийн заагч (Pseudomonas-ийн хоргүй омог)", T: [-2, 25, 35], pH: [5.0, 7.0, 9.0], aw: 0.97, mu: 1.1, o2: "aer", c: "#0891b2" },
    the: { n: "Термофил спор үүсгэгч (Bacillus-ийн хоргүй омог)", T: [30, 55, 68], pH: [5.2, 7.2, 9.2], aw: 0.93, mu: 2.4, o2: "aer", c: "#dc2626" },
    lab: { n: "Сүүн хүчлийн нян (исгэх өсгөвөр)", T: [8, 38, 48], pH: [3.8, 6.0, 8.0], aw: 0.94, mu: 1.3, o2: "ana", c: "#16a34a" },
    yst: { n: "Мөөгөнцөр (Saccharomyces cerevisiae)", T: [2, 30, 40], pH: [2.5, 5.0, 8.5], aw: 0.88, mu: 0.42, o2: "fac", c: "#f59e0b" },
  };
  const O2N = { aer: "Хатуу аэроб", fac: "Факультатив анаэроб", ana: "Анаэроб (микроаэрофил)" };
  const ATM = { air: ["Агаар (21 % O₂)", "aer"], co2: ["Микроаэрофил (5 % O₂)", "mic"], ana: ["Анаэроб сав (O₂ бараг 0)", "ana"] };
  let seed = 1, run = false, t = 0, hist = [], acc = 0, scan = null, dirty = true;
  const TMAX = 24;
  const g6 = gate(6), heat = pal(X, HEAT);

  /* ---- загвар: Rosso (CTMI) кардинал загвар + γ-үржвэр ---- */
  const cardT = (T, mn, op, mx) => {
    if (T <= mn || T >= mx) return 0;
    const num = (T - mx) * (T - mn) ** 2;
    const den = (op - mn) * ((op - mn) * (T - op) - (op - mx) * (op + mn - 2 * T));
    return clamp(den === 0 ? 0 : num / den, 0, 1);
  };
  const cardPH = (p, mn, op, mx) => { if (p <= mn || p >= mx) return 0; return clamp((p - mn) * (p - mx) / ((p - mn) * (p - mx) - (p - op) ** 2), 0, 1); };
  const gAw = (aw, mn) => clamp((aw - mn) / (1 - mn), 0, 1);
  function model(o, T, pH, aw, atm) {
    const org = ORG[pickKey(ORG, o, "meso")];
    const gT = cardT(T, org.T[0], org.T[1], org.T[2]), gP = cardPH(pH, org.pH[0], org.pH[1], org.pH[2]), gA = gAw(aw, org.aw);
    const need = org.o2, gO = need === "fac" ? (atm === "ana" ? 0.45 : 1) : need === "aer" ? (atm === "ana" ? 0.03 : atm === "co2" ? 0.7 : 1) : (atm === "ana" ? 1 : atm === "co2" ? 0.8 : 0.25);
    const mu = org.mu * gT * gP * gA * gO;
    const lag = mu > 1e-4 ? clamp(1.2 / mu, 0.2, 60) : Infinity;
    const td = mu > 1e-4 ? Math.log(2) / mu : Infinity;
    // Ratkowsky-ийн квадрат язгуурын хэлбэр (загварын харьцуулалт)
    const b = org.mu > 0 ? Math.sqrt(org.mu) / Math.max(1, org.T[1] - org.T[0]) : 0;
    const rat = T > org.T[0] && T < org.T[2] ? (b * (T - org.T[0]) * (1 - Math.exp(0.3 * (T - org.T[2])))) ** 2 : 0;
    return { org, gT, gP, gA, gO, mu, lag, td, rat };
  }
  // Баранийн загварын хялбаршуулсан хэлбэр: лаг → экспоненциал → тогтвортой (logN)
  function logN(m, tt, N0, Nmax) {
    if (!(m.mu > 1e-5)) return N0;
    const te = Math.max(0, tt - m.lag), n = N0 + m.mu * te / Math.LN10;
    return Math.min(Nmax, n);
  }

  /* ---- 3D ---- */
  const shaker = X.device({ w: 5.0, h: 1.3, d: 2.6, color: "#e2e8f0", label: "Сэгсрэгч-инкубатор 200 эрг/мин", labelY: 0.28, screen: { w: 1.5, h: 0.45, x: -1.6, y: 0.95, bg: "#0b1220", fg: "#7dffb2", init: ["37.0 °C", "pH 7.0"] } });
  X.add(shaker.g, -1.0, 0, -0.6);
  const flasks = [0, 1, 2, 3].map((i) => { const v = X.vessel("flask", { r: 0.46, h: 1.25, color: "#fef9c3", level: 0.5, op: 0.6 });
    X.add(v.g, -2.6 + i * 1.1, 1.3, -0.6); return v; });
  const fLab = flasks.map((v, i) => X.label(`№${i + 1}`, [-2.6 + i * 1.1, 2.9, -0.6]));
  const od = X.device({ w: 2.2, h: 1.5, d: 1.5, color: "#f1f5f9", label: "Спектрофотометр OD₆₀₀", labelY: 0.25, screen: { w: 1.3, h: 0.45, y: 1.05, bg: "#0b1220", fg: "#7dffb2", init: ["OD 0.000"] } }); X.add(od.g, 3.4, 0, 0.9);
  const pnl = panel(X, 3.4, 2.2, 1.0, { px: 860 }); X.add(pnl.g, -4.6, 0, 1.4, 0.5);
  const grid = (() => {              // T × pH торны дулааны зураг (InstancedMesh)
    const NX = 12, NY = 10, im = imesh(X, new T.BoxGeometry(0.26, 0.06, 0.26), new T.MeshStandardMaterial({ roughness: 0.6, vertexColors: false }), NX * NY);
    im.position.set(2.0, 0.04, 2.4); return { im, NX, NY };
  })();
  X.label("T × pH зураглал", [2.0, 0.7, 2.4]);

  function drawGrid() {
    const { im, NX, NY } = grid, o = pickKey(ORG, P.org, "meso"), org = ORG[o];
    let mx = 1e-6; const vals = [];
    for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) {
      const T0 = lerp(org.T[0] - 2, org.T[2] + 2, i / (NX - 1)), p0 = lerp(3.5, 9.5, j / (NY - 1));
      const m = model(o, T0, p0, +P.aw, P.atm); vals.push(m.mu); if (m.mu > mx) mx = m.mu;
    }
    for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) {
      const k = i * NY + j, v = vals[k] / mx;
      put(im, k, (i - NX / 2 + 0.5) * 0.3, 0, (j - NY / 2 + 0.5) * 0.3, 1, 0.3 + 6 * v, 1);
      im.setColorAt(k, heat(v));
    }
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
  }
  function drawPanel() {
    const m = model(P.org, +P.T, +P.pH, +P.aw, P.atm);
    pnl.scr.set((c, W, H) => {
      c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
      txt(c, "КАРДИНАЛ ЗАГВАР", 20, 28, { f: F(19, 800), c: "#5eead4" });
      txt(c, `${nf(t, 1)} / ${TMAX} ц`, W - 20, 28, { f: F(16, 700), c: "#fbbf24", a: "right" });
      fitTxt(c, m.org.n, 20, 54, W - 40, { px: 15, w: 600, c: "#94a3b8" });
      const rows = [["γ(T) — Rosso CTMI", nf(m.gT, 3) + `  (${m.org.T[0]}/${m.org.T[1]}/${m.org.T[2]} °C)`],
        ["γ(pH)", nf(m.gP, 3) + `  (${m.org.pH[0]}/${m.org.pH[1]}/${m.org.pH[2]})`],
        ["γ(aw)", nf(m.gA, 3) + `  (aw мин ${nf(m.org.aw, 2)})`],
        ["γ(O₂)", nf(m.gO, 2) + `  (${O2N[m.org.o2]})`],
        ["µ = µopt·Πγ", nf(m.mu, 3) + " 1/ц"], ["Үеийн хугацаа td", m.td === Infinity ? "ургалтгүй" : nf(m.td * 60, 0) + " мин"],
        ["Лаг хугацаа", m.lag === Infinity ? "—" : nf(m.lag, 2) + " ц"], ["Ratkowsky √µ загвар", nf(m.rat, 3) + " 1/ц"]];
      rows.forEach((r, i) => kv(c, r[0], r[1], 20, 84 + i * 26, W - 40, { kf: F(14, 600), vf: F(15) }));
    });
  }
  function setChart() {
    if (P.cv2 === "curve") {
      X.chartCfg({ x: "Хугацаа, ц", y: "log₁₀ N, CFU/мл", type: "line", xr: [0, TMAX], yr: [2, 10],
        series: [{ n: "Загвар (Бараний)", c: "#2563eb" }, { n: "Хэмжсэн OD-ээс", c: "#e11d48" }], lines: [{ y: 9, n: "Тогтвортой үе", c: "#94a3b8" }] });
      const m = model(P.org, +P.T, +P.pH, +P.aw, P.atm), A = [];
      for (let tt = 0; tt <= TMAX; tt += 0.25) A.push([tt, logN(m, tt, 3, 9)]);
      X.plotSet(0, A); X.plotSet(1, hist.map((h) => [h[0], h[1]]));
    } else {
      X.chartCfg({ x: "Температур, °C", y: "µ, 1/ц", type: "line", xr: [-5, 72], yr: [0, 3],
        series: [{ n: "Rosso (CTMI)", c: "#2563eb" }, { n: "Ratkowsky √µ", c: "#16a34a" }, { n: "Одоогийн T", c: "#e11d48" }] });
      const A = [], B = [];
      for (let T0 = -5; T0 <= 72; T0 += 0.5) { const m = model(P.org, T0, +P.pH, +P.aw, P.atm); A.push([T0, m.mu]); B.push([T0, m.rat]); }
      const mc = model(P.org, +P.T, +P.pH, +P.aw, P.atm);
      X.plotSet(0, A); X.plotSet(1, B); X.plotSet(2, [[+P.T, mc.mu]]);
    }
  }
  function step(dtH) {
    const m = model(P.org, +P.T, +P.pH, +P.aw, P.atm);
    t = Math.min(TMAX, t + dtH);
    const r = rng(seed ^ Math.round(t * 4));
    const n = logN(m, t, 3, 9) + 0.035 * r.g();
    if (hist.length < 400) hist.push([t, n]);
    const odv = clamp(10 ** (n - 9) * 1.4, 0, 2);
    for (let i = 0; i < flasks.length; i++) flasks[i].setColor("#fef9c3", clamp(0.25 + odv * 0.45 * (1 - i * 0.06), 0.2, 0.95));
    od.scr?.set([`OD ${nf(odv, 3)}`]);
    shaker.scr?.set([`${nf(+P.T, 1)} °C`, `pH ${nf(+P.pH, 1)}`]);
    dirty = true;
  }
  function finish() {
    const m = model(P.org, +P.T, +P.pH, +P.aw, P.atm);
    const fit = hist.filter((h) => h[0] > (m.lag || 0) && h[0] < TMAX * 0.85);
    let mu = 0;
    if (fit.length > 3) { const lf = X.linfit(fit.map((h) => [h[0], h[1]])); mu = fin(lf && lf.a, 0) * Math.LN10; }
    X.row([m.org.n.split(" (")[0], nf(+P.T, 1), nf(+P.pH, 1), nf(+P.aw, 3), ATM[pickKey(ATM, P.atm, "air")][0].split(" (")[0], nf(m.mu, 3), m.td === Infinity ? "—" : nf(m.td * 60, 0), nf(mu, 3)]);
    X.step(4);
    X.result(m.mu > 1e-4
      ? `<b>Ургалтын хурд:</b> загвар µ = µ<sub>opt</sub>·γ(T)·γ(pH)·γ(a<sub>w</sub>)·γ(O₂) = ${nf(m.org.mu, 2)}·${nf(m.gT, 2)}·${nf(m.gP, 2)}·${nf(m.gA, 2)}·${nf(m.gO, 2)} = <b>${nf(m.mu, 3)} 1/ц</b>; үеийн хугацаа t<sub>d</sub> = ln2/µ = ${nf(m.td * 60, 0)} мин, лаг ≈ ${nf(m.lag, 2)} ц. Хэмжилтээс тохируулсан µ = ${nf(mu, 3)} 1/ц (ялгаа ${nf(Math.abs(mu - m.mu) / Math.max(1e-6, m.mu) * 100, 0)} %). Ratkowsky-ийн √µ загвар ${nf(m.rat, 3)} 1/ц өгч байна — кардинал цэгүүд ижил боловч муруйн хэлбэр ялгаатай.`
      : `<b>Ургалт ажиглагдсангүй:</b> ${m.gT < 0.01 ? "температур кардинал хязгаараас гадна" : m.gP < 0.01 ? "pH хязгаараас гадна" : m.gA < 0.01 ? `a<sub>w</sub> ${nf(+P.aw, 3)} нь доод хязгаар ${nf(m.org.aw, 2)}-аас бага` : "хүчилтөрөгчийн нөхцөл тохироогүй"}. Хүчин зүйл бүр үржигдэх (γ-концепц) тул аль нэг нь 0 болбол ургалт зогсоно — энэ зарчим дээр саадын хавсарга (hurdle) технологи тулгуурладаг.`);
    drawPanel();
  }
  function doScan() {
    const pts = [], o = pickKey(ORG, P.org, "meso"), org = ORG[o];
    for (let T0 = Math.floor(org.T[0] - 4); T0 <= Math.ceil(org.T[2] + 4); T0 += 1) { const m = model(o, T0, +P.pH, +P.aw, P.atm); pts.push([T0, m.mu]); }
    scan = pts; X.setParam("cv2", "card"); setChart(); X.step(5);
    const mx = pts.reduce((a, b) => b[1] > a[1] ? b : a, pts[0]);
    X.result(`<b>Температурын шүүрдэлт:</b> ургалт ${org.T[0]} °C-аас ${org.T[2]} °C хооронд, хамгийн их хурд ${nf(mx[1], 3)} 1/ц нь ${mx[0]} °C-т (кардинал T<sub>opt</sub> = ${org.T[1]} °C). ${org.T[0] <= 7 ? "Энэ бүлэг хөргөлтийн температурт ч удаан ургана — хүнсний хадгалалтад анхаарна." : ""} Кардинал загварын давуу тал: параметр бүр биологийн утгатай (T<sub>min</sub>, T<sub>opt</sub>, T<sub>max</sub>).`);
  }

  const I = {
    title: "Орчны хүчин зүйлийн нөлөө: кардинал загвар (Rosso, Ratkowsky) ба γ-концепц",
    goal: "Температур, pH, усны идэвх a<sub>w</sub> ба хүчилтөрөгчийн нөхцөлийг өөрчилж <b>ургалтын хувийн хурд µ</b>, <b>лаг хугацаа</b> ба <b>үеийн хугацаа t<sub>d</sub></b>-г хэмжих; <b>Rosso-гийн кардинал (CTMI)</b> ба <b>Ratkowsky-ийн квадрат язгуурын</b> загварыг харьцуулах; γ-концепцоор хүчин зүйлийн хавсарга нөлөөг (hurdle) тайлбарлах.",
    kit: ["Сэгсрэгч-инкубатор (температур тохируулгатай)", "Эрлэнмейерийн колбо, тэжээлт шөл", "Спектрофотометр OD₆₀₀", "pH-метр, a<sub>w</sub>-метр", "Анаэроб сав, микроаэрофилын хийн уут", "Сургалтын, хоргүй заагч өсгөврүүд"],
    theory: "<p><b>γ-концепц:</b> µ = µ<sub>opt</sub> · γ(T) · γ(pH) · γ(a<sub>w</sub>) · γ(O₂). Хүчин зүйлүүд үржигдэх тул аль нэг нь 0 бол ургалт зогсоно — олон сул саад (hurdle) нэг хүчтэй саадтай дүйцэнэ.</p>" +
      "<p><b>Rosso-гийн кардинал загвар (CTMI, 1993):</b> γ(T) = (T − T<sub>max</sub>)(T − T<sub>min</sub>)² / [(T<sub>opt</sub> − T<sub>min</sub>)((T<sub>opt</sub> − T<sub>min</sub>)(T − T<sub>opt</sub>) − (T<sub>opt</sub> − T<sub>max</sub>)(T<sub>opt</sub> + T<sub>min</sub> − 2T))].</p>" +
      "<p><b>Ratkowsky (1983):</b> √µ = b(T − T<sub>min</sub>)·[1 − exp(c(T − T<sub>max</sub>))] — хоёр загвар ижил кардинал цэгтэй боловч оптимум орчмын хэлбэрээр ялгаатай.</p>" +
      "<p><b>Ургалтын муруй:</b> лаг (λ ≈ 1.2/µ — сургалтын ойролцоолол), экспоненциал (log N = log N₀ + µt/ln10), тогтвортой үе. Үеийн хугацаа t<sub>d</sub> = ln2/µ.</p>" +
      "<p><b>a<sub>w</sub>:</b> γ(a<sub>w</sub>) = (a<sub>w</sub> − a<sub>w,min</sub>)/(1 − a<sub>w,min</sub>). Ихэнх нян a<sub>w</sub> &lt; 0.91, мөөгөнцөр &lt; 0.88 бол ургахаа болино — хатаах, давслах, элсэн чихэрт хадгалах аргын үндэс.</p>",
    safety: "Инкубаторын халуун гадаргуу, 55 °C-аас дээш өсгөвөртэй ажиллахад бээлий хэрэглэнэ. Шингэн өсгөврийг сэгсрэгчээс зогссоны дараа авна (аэрозоль). Анаэроб хийн уутыг зааврын дагуу хэрэглэ. Бүх өсгөврийг BSL-1 түвшний сургалтын омгоор хязгаарлана; хаягдлыг автоклавдана.",
    steps: ["Заагч өсгөвөр, орчны нөхцөлийг сонгоно", "µ, лаг, t_d-ийн загварын утгыг тооцоолно", "24 цагийн ургалтыг OD₆₀₀-аар хэмжинэ", "Экспоненциал хэсгээс µ-г шулуунаар тодорхойлно", "Загвартай харьцуулж дүгнэнэ", "Температурын шүүрдэлтээр кардинал цэгүүдийг тогтооно"],
    params: [
      { k: "org", n: "Заагч өсгөвөр", opts: Object.entries(ORG).map(([k, o]) => [k, o.n]), v: "meso" },
      { k: "T", n: "Температур", u: "°C", min: -5, max: 70, step: 0.5, v: 37 },
      { k: "pH", n: "Орчны pH", min: 2.5, max: 10, step: 0.1, v: 7.0 },
      { k: "aw", n: "Усны идэвх a_w", min: 0.80, max: 1.0, step: 0.005, v: 0.995 },
      { k: "atm", n: "Хийн орчин", opts: Object.entries(ATM).map(([k, a]) => [k, a[0]]), v: "air" },
      { k: "speed", n: "Симуляцын хурд", u: "ц/с", min: 0.5, max: 12, step: 0.5, v: 4 },
      { k: "cv2", n: "График", opts: [["curve", "Ургалтын муруй log N(t)"], ["card", "µ(T) — кардинал загварууд"]], v: "curve" },
    ],
    actions: [{ k: "run", n: "24 цаг инкубацлах", pri: true, icon: "play" }, { k: "fast", n: "Шууд 24 цаг", icon: "zap" },
      { k: "scan", n: "Температурын шүүрдэлт", icon: "board" }, { k: "fit", n: "µ-г тохируулж дүгнэх", icon: "check" }, { k: "new", n: "Эхнээс", icon: "reset" }],
    chart: { x: "Хугацаа, ц", y: "log₁₀ N, CFU/мл", type: "line", series: [{ n: "Загвар", c: "#2563eb" }, { n: "Хэмжилт", c: "#e11d48" }] },
    cols: ["Өсгөвөр", "T, °C", "pH", "a_w", "Хийн орчин", "µ загвар, 1/ц", "t_d, мин", "µ хэмжсэн"],
    view: { pos: [0.2, 6.8, 10.6], target: [-0.2, 1.2, 0.2] },
    reset() { seed = newSeed(); run = false; t = 0; hist = []; acc = 0; scan = null; flasks.forEach((f) => f.setColor("#fef9c3", 0.35)); X.act("run", { n: "24 цаг инкубацлах", on: false, icon: "play" }); drawGrid(); drawPanel(); setChart(); X.result(null); },
    onParam(k) {
      if (k === "org" || k === "aw" || k === "atm") drawGrid();
      drawPanel(); setChart(); dirty = true;
    },
    onAction(k) {
      if (k === "run") { if (t >= TMAX) { t = 0; hist = []; } run = !run; X.act("run", { n: run ? "Түр зогсоох" : "Үргэлжлүүлэх", on: run, icon: run ? "pause" : "play" }); X.step(2); }
      else if (k === "fast") { if (t >= TMAX) { t = 0; hist = []; } while (t < TMAX) step(0.25); run = false; X.act("run", { n: "24 цаг инкубацлах", on: false, icon: "play" }); setChart(); finish(); }
      else if (k === "scan") doScan();
      else if (k === "fit") { if (hist.length < 5) { X.note("Эхлээд инкубацлаж өгөгдөл цуглуул", true); return; } X.step(3); finish(); }
      else if (k === "new") { t = 0; hist = []; run = false; seed = newSeed(); flasks.forEach((f) => f.setColor("#fef9c3", 0.35)); X.act("run", { n: "24 цаг инкубацлах", on: false, icon: "play" }); X.result(null); }
      setChart(); drawPanel(); dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (run && t < TMAX) { acc += dt * clamp(+P.speed, 0.5, 12); let n = 0; while (acc >= 0.25 && t < TMAX && n < 40) { step(0.25); acc -= 0.25; n++; } if (n) setChart(); if (t >= TMAX) { run = false; X.act("run", { n: "24 цаг инкубацлах", on: false, icon: "play" }); finish(); } }
      if (dirty && g6(dt)) { dirty = false; drawPanel(); }
    },
    read() {
      const m = model(P.org, +P.T, +P.pH, +P.aw, P.atm), last = hist.length ? hist[hist.length - 1][1] : 3;
      return [["Хугацаа", `${nf(t, 1)} / ${TMAX}`, "ц"], ["γ(T) / γ(pH) / γ(aw)", `${nf(m.gT, 2)} / ${nf(m.gP, 2)} / ${nf(m.gA, 2)}`],
        ["γ(O₂)", nf(m.gO, 2)], ["µ (загвар)", nf(m.mu, 3), "1/ц"],
        ["Үеийн хугацаа", m.td === Infinity ? "ургалтгүй" : nf(m.td * 60, 0), "мин"],
        ["Лаг хугацаа", m.lag === Infinity ? "—" : nf(m.lag, 2), "ц"], ["log N одоо", nf(last, 2), "CFU/мл"]];
    },
    busy: () => run,
    snap: () => ({ seed, t, run, n: hist.length }),
    load(s) {
      if (!s || typeof s !== "object") return;
      const ns = (+s.seed >>> 0) || seed; if (ns !== seed) { seed = ns; hist = []; t = 0; }
      const tT = clamp(fin(+s.t, 0), 0, TMAX);
      if (tT < t) { t = 0; hist = []; }
      let guard = 0; while (t < tT - 1e-9 && guard++ < 200) step(0.25);
      run = !!s.run && t < TMAX; X.act("run", { n: run ? "Түр зогсоох" : "24 цаг инкубацлах", on: run, icon: run ? "pause" : "play" });
      setChart(); drawPanel(); dirty = true;
    },
    dispose() {},
  };
  drawGrid(); drawPanel(); setChart();
  return I;
};

/* ======================= count — шингэрэлт, тоолох дүрэм, MPN, мембран шүүлт ======================= */
M.count = (X) => {
  const P = X.p;
  // дээж: [нэр, log(CFU/мл) доод, дээд, шингэн эсэх]
  const SAMP = { milk: ["Түүхий сүү", 4.2, 6.6], water: ["Гадаргын усны дээж", 1.8, 3.6], soil: ["Хөрсний суспенз 10 г/90 мл", 5.5, 7.8], juice: ["Шахсан жимсний шүүс", 2.6, 4.8] };
  const METH = { pour: "Цутгамал (pour plate, ISO 4833-1)", spread: "Тараамал (spread plate)", memb: "Мембран шүүлт 0.45 мкм (ISO 9308)", mpn3: "MPN 3 × 3 хуруу шил", mpn5: "MPN 5 × 5 хуруу шил" };
  let seed = 1, trueN = 1e5, counts = [], mpnRes = null, memb = null, done = false, dirty = true;
  const g6 = gate(6);
  const DILS = [1, 2, 3, 4, 5, 6, 7];

  function genTrue() { const r = rng(seed), s = SAMP[pickKey(SAMP, P.samp, "milk")]; trueN = 10 ** (s[1] + r() * (s[2] - s[1])); counts = []; mpnRes = null; memb = null; done = false; }

  /* ---- 3D ---- */
  const rackG = X.rack(7, { gap: 0.6 }); X.add(rackG.g, -3.4, 0, 1.8); X.tag(rackG.g, "Аравтын шингэрэлтийн цуврал 10⁻¹…10⁻⁷");
  const dtubes = DILS.map((d, i) => { const v = X.vessel("tube", { r: 0.16, h: 1.2, color: "#f1f5f9", level: 0.6, op: clamp(0.65 - i * 0.07, 0.12, 0.8) });
    X.add(v.g, -3.4 + rackG.slots[i][0], 0.1, 1.8); X.tag(v.g, `10⁻${d} шингэрэлт (9 мл шингэрүүлэгч + 1 мл)`); return v; });
  X.label("Шингэрэлтийн цуврал", [-3.4, 1.8, 1.8]);
  const dishes = [0, 1, 2, 3].map((i) => { const d = X.petri({ r: 0.82, agar: "#f7edcd" }); X.add(d.g, 0.4 + (i % 2) * 1.9, 0.02, -0.4 + Math.floor(i / 2) * 1.8); X.tag(d.g, "Тооллогын агар (PCA)"); return d; });
  const funnel = (() => { const g = new T.Group();
    g.add(X.cyl(0.42, 0.42, 0.8, "#cbd5e1", { op: 0.5, r: 0.2 }));
    const fl = X.vessel("flask", { r: 0.55, h: 1.2, color: "#e0f2fe", level: 0.3, op: 0.5 }); fl.g.position.y = -1.2; g.add(fl.g);
    return g; })();
  X.add(funnel, 3.9, 1.25, 1.6); X.tag(funnel, "Мембран шүүлтийн тоног төхөөрөмж 0.45 мкм");
  const mpnRack = X.rack(9, { gap: 0.4 }); X.add(mpnRack.g, 3.3, 0, -2.6); X.tag(mpnRack.g, "MPN хуруу шил (Дархамын хоолойтой)");
  const mtubes = Array.from({ length: 9 }, (_, i) => { const v = X.vessel("tube", { r: 0.11, h: 0.85, color: "#fef9c3", level: 0.55, op: 0.6 });
    X.add(v.g, 3.3 + mpnRack.slots[i][0], 0.1, -2.6); return v; });
  const pnl = panel(X, 3.4, 2.1, 1.0, { px: 860 }); X.add(pnl.g, -4.8, 0, -1.4, 0.7);
  const cnt = X.device({ w: 1.8, h: 1.2, d: 1.4, color: "#f1f5f9", label: "Колони тоолуур", labelY: 0.22, screen: { w: 1.0, h: 0.38, y: 0.86, bg: "#0b1220", fg: "#7dffb2", init: ["— CFU"] } }); X.add(cnt.g, -1.2, 0, -2.4);

  /* ---- тоолол ---- */
  function platePlan() {
    const d0 = clamp(Math.round(+P.dil), 1, 7), vol = +P.vol === 1 ? 1 : 0.1, rep = clamp(Math.round(+P.rep), 1, 3);
    return { d0, vol, rep };
  }
  function doCount() {
    const { d0, vol, rep } = platePlan(), r = rng(seed ^ (d0 * 7919) ^ ((vol * 10) | 0));
    counts = [];
    for (let k = 0; k < 2; k++) {                                  // хоёр дараалсан шингэрэлт
      const d = d0 + k, lam = trueN * 10 ** -d * vol, row = [];
      for (let i = 0; i < rep; i++) row.push(pois(r, lam));
      counts.push({ d, vol, c: row, lam });
    }
    drawDishes();
    done = true; dirty = true;
  }
  function doMembrane() {
    const r = rng(seed ^ 0x4d), v = 100, lam = trueN * v;
    const n = pois(r, Math.min(lam, 5000));
    memb = { v, n, N: n / v };
    done = true; dirty = true;
  }
  function doMPN() {
    const nT = P.meth === "mpn5" ? 5 : 3, r = rng(seed ^ 0x9b), d0 = clamp(Math.round(+P.dil), 1, 7), vols = [10 ** -(d0 - 1), 10 ** -d0, 10 ** -(d0 + 1)];
    const pos = vols.map((v) => { let p = 0; for (let i = 0; i < nT; i++) if (r() < 1 - Math.exp(-trueN * v)) p++; return p; });
    // хамгийн их үнэмшлийн MPN: λ-г хайх (Thomas-ийн ойролцооллыг эхлэлийн утга болгоно)
    let lo = 1e-6, hi = 1e9;
    const dL = (lam) => vols.reduce((a, v, i) => { const e = Math.exp(-lam * v); return a + pos[i] * v * e / Math.max(1e-12, 1 - e) - (nT - pos[i]) * v; }, 0);
    for (let i = 0; i < 200; i++) { const mid = Math.sqrt(lo * hi); if (dL(mid) > 0) lo = mid; else hi = mid; }
    const lam = Math.sqrt(lo * hi), tot = pos.reduce((a, b) => a + b, 0);
    const ciF = tot ? Math.exp(1.96 * Math.sqrt(1 / Math.max(1, tot * nT / 3))) : 10;
    mpnRes = { pos, nT, vols, mpn: lam, lo: lam / ciF, hi: lam * ciF };
    mtubes.forEach((t, i) => { const g0 = Math.floor(i / 3); t.setColor(i % 3 < (pos[g0] || 0) ? "#fbbf24" : "#fef9c3", i % 3 < (pos[g0] || 0) ? 0.9 : 0.4); });
    done = true; dirty = true;
  }
  function drawDishes() {
    const { rep } = platePlan();
    dishes.forEach((dish, i) => {
      const c = dish.ctx; c.clearRect(0, 0, 512, 512);
      c.fillStyle = "#f7edcd"; c.beginPath(); c.arc(256, 256, 250, 0, TAU); c.fill();
      const grp0 = i < 2 ? 0 : 1, rp = i % 2;
      const set = counts[grp0];
      if (set && rp < rep) {
        const n = Math.min(set.c[rp], 900), r = rng(seed ^ (i * 131) ^ set.d);
        for (let k = 0; k < n; k++) { const a = r() * TAU, rad = Math.sqrt(r()) * 238;
          c.beginPath(); c.arc(256 + Math.cos(a) * rad, 256 + Math.sin(a) * rad, 2.6 + r() * 1.6, 0, TAU); c.fillStyle = "rgba(250,250,249,.95)"; c.fill(); c.strokeStyle = "rgba(87,83,78,.4)"; c.lineWidth = 0.7; c.stroke(); }
        txt(c, `10⁻${set.d} · ${set.c[rp]} колони`, 256, 480, { f: F(22, 700), a: "center", c: "#44403c" });
      } else txt(c, "тарилтгүй", 256, 256, { f: F(22, 700), a: "center", c: "#a8a29e" });
      dish.refresh();
    });
  }
  // ISO 7218: N = ΣC / [(n₁ + 0.1·n₂)·d] — хоёр дараалсан шингэрэлтийн жигнэсэн дундаж
  function weighted() {
    if (counts.length < 2) return null;
    const v1 = counts[0].c.filter((c) => c >= 15 && c <= 300), v2 = counts[1].c.filter((c) => c >= 15 && c <= 300);
    const sum = [...v1, ...v2].reduce((a, b) => a + b, 0);
    if (!sum) return null;
    const d = 10 ** -counts[0].d, vol = counts[0].vol;
    const N = sum / ((v1.length + 0.1 * v2.length) * d * vol);
    const ci = Math.exp(1.96 / Math.sqrt(sum));
    return { N, sum, n1: v1.length, n2: v2.length, lo: N / ci, hi: N * ci, rsd: 1 / Math.sqrt(sum) };
  }
  function valid(c) { return c >= 25 && c <= 250; }
  function drawPanel() {
    const w = weighted(), { d0, vol, rep } = platePlan();
    pnl.scr.set((c, W, H) => {
      c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
      txt(c, "ТООН ШИНЖИЛГЭЭ", 20, 28, { f: F(19, 800), c: "#5eead4" });
      fitTxt(c, METH[pickKey(METH, P.meth, "pour")], W - 20, 28, W * 0.6, { px: 15, c: "#94a3b8", a: "right" });
      const rows = [["Дээж", SAMP[pickKey(SAMP, P.samp, "milk")][0]], ["Тарих шингэрэлт", `10⁻${d0} · ${nf(vol, 1)} мл · ${rep} давталт`]];
      if (counts.length) { rows.push(["10⁻" + counts[0].d + " колони", counts[0].c.map((x) => x + (valid(x) ? "" : "*")).join(" / ")],
        ["10⁻" + counts[1].d + " колони", counts[1].c.map((x) => x + (valid(x) ? "" : "*")).join(" / ")]); }
      if (memb) rows.push(["Мембран 100 мл", `${memb.n} колони → ${sci(memb.N * 100, 2)}/100 мл`]);
      if (mpnRes) rows.push(["MPN эерэг шил", mpnRes.pos.join("-"), ], ["MPN", `${sci(mpnRes.mpn, 2)} /мл`]);
      if (w) rows.push(["ΣC / [(n₁+0.1n₂)·d]", sci(w.N, 2) + " CFU/мл"], ["95 % ИЗ", `${sci(w.lo, 1)} … ${sci(w.hi, 1)}`]);
      rows.push(["Бодит утга (сургалт)", sci(trueN, 2) + " CFU/мл"]);
      rows.slice(0, 9).forEach((r, i) => kv(c, r[0], r[1], 20, 62 + i * 26, W - 40, { kf: F(14, 600), vf: F(15) }));
      txt(c, "* 25–250 хязгаараас гадуур", 20, H - 16, { f: F(13, 600), c: "#64748b" });
    });
    cnt.scr?.set([counts.length ? `${counts[0].c[0]} CFU` : memb ? `${memb.n} CFU` : "— CFU"]);
  }
  function setChart() {
    X.chartCfg({ x: "Шингэрэлтийн зэрэг (−log₁₀)", y: "Колонийн тоо", type: "both", logy: true, xr: [0.5, 7.5], yr: [0.5, 5000],
      series: [{ n: "Тоологдсон колони", c: "#2563eb" }, { n: "Хүлээгдэх (Пуассон дундаж)", c: "#16a34a" }],
      lines: [{ y: 25, n: "25 — доод хязгаар", c: "#e11d48" }, { y: 250, n: "250 — дээд хязгаар", c: "#e11d48" }] });
    const A = [], B = [];
    for (const s of counts) for (const c of s.c) A.push([s.d, Math.max(0.6, c)]);
    for (let d = 1; d <= 7; d += 0.5) B.push([d, Math.max(0.6, trueN * 10 ** -d * (+P.vol === 1 ? 1 : 0.1))]);
    X.plotSet(0, A); X.plotSet(1, B);
  }
  function report() {
    const w = weighted(), m = pickKey(METH, P.meth, "pour");
    if (m === "memb") {
      if (!memb) { X.note("Эхлээд 100 мл шүүж тарь", true); return; }
      const ok = memb.n >= 10 && memb.n <= 80;
      X.row([METH[m], "100 мл", memb.n, ok ? "тийм" : "үгүй", sci(memb.N, 2), nf(Math.log10(Math.max(1e-6, memb.N)), 2), "—", nf(Math.abs(memb.N - trueN) / trueN * 100, 0)]);
      X.result(`<b>Мембран шүүлт (0.45 мкм, 100 мл):</b> ${memb.n} колони → <b>${sci(memb.N * 100, 2)} CFU/100 мл</b> (${sci(memb.N, 2)} CFU/мл). ${ok ? "Тоолох тохиромжтой хязгаарт (10–80 колони/мембран)." : memb.n > 80 ? "Хэт олон колони — бага эзэлхүүн шүүх эсвэл шингэрүүлэх." : "Хэт цөөн — их эзэлхүүн шүүнэ."} Мембран шүүлт бага агууламжтай ус шинжлэхэд тохиромжтой (ISO 9308-1).`);
    } else if (m === "mpn3" || m === "mpn5") {
      if (!mpnRes) { X.note("Эхлээд MPN тарилт хий", true); return; }
      X.row([METH[m], mpnRes.pos.join("-"), mpnRes.pos.reduce((a, b) => a + b, 0), "—", sci(mpnRes.mpn, 2), nf(Math.log10(Math.max(1e-9, mpnRes.mpn)), 2), `${sci(mpnRes.lo, 1)}…${sci(mpnRes.hi, 1)}`, nf(Math.abs(mpnRes.mpn - trueN) / trueN * 100, 0)]);
      X.result(`<b>MPN (${mpnRes.nT} × 3 хуруу шил):</b> эерэг хослол <b>${mpnRes.pos.join("-")}</b> → хамгийн их үнэмшлийн MPN = <b>${sci(mpnRes.mpn, 2)} /мл</b>, 95 % ИЗ ${sci(mpnRes.lo, 1)} … ${sci(mpnRes.hi, 1)}. MPN нь статистик үнэлгээ тул итгэлийн завсар өргөн — ${mpnRes.nT === 5 ? "5 шилтэй" : "3 шилтэй"} схемийн харьцангуй алдаа ойролцоогоор ${mpnRes.nT === 5 ? "±0.3" : "±0.5"} log. Бодит утга ${sci(trueN, 2)} /мл.`);
    } else {
      if (!w) { X.note("Хүчинтэй хязгаарт тоологдсон аяга алга — өөр шингэрэлт сонго", true); return; }
      const all = counts.flatMap((s) => s.c), anyValid = all.some(valid);
      X.row([METH[m], `10⁻${counts[0].d}/10⁻${counts[1].d}`, all.join("+"), anyValid ? "тийм" : "үгүй", sci(w.N, 2), nf(Math.log10(w.N), 2), `${sci(w.lo, 1)}…${sci(w.hi, 1)}`, nf(Math.abs(w.N - trueN) / trueN * 100, 0)]);
      X.result(`<b>Жигнэсэн дундаж (ISO 7218):</b> N = ΣC/[(n₁ + 0.1·n₂)·d] = ${w.sum}/[(${w.n1} + 0.1·${w.n2})·10<sup>−${counts[0].d}</sup>·${nf(counts[0].vol, 1)}] = <b>${sci(w.N, 2)} CFU/мл</b>. Пуассоны 95 % ИЗ: N·exp(±1.96/√ΣC) = ${sci(w.lo, 1)} … ${sci(w.hi, 1)} (харьцангуй SD ${pct(w.rsd, 1)}). ${anyValid ? "Дор хаяж нэг аяга 25–250 дүрмийг хангасан." : "Аль ч аяга 25–250 хязгаарт ороогүй — шингэрэлтээ тохируул."} Бодит утга ${sci(trueN, 2)} CFU/мл, хазайлт ${nf(Math.abs(w.N - trueN) / trueN * 100, 0)} %.`);
    }
    X.step(4);
    drawPanel();
  }

  const I = {
    title: "Бичил биетний тоон шинжилгээ: шингэрэлтийн цуврал, тоолох дүрэм, MPN ба мембран шүүлт",
    goal: "Аравтын шингэрэлтийн цуврал бэлтгэж <b>цутгамал/тараамал</b> аргаар тарих; <b>25–250 колонийн дүрэм</b>-ээр хүчинтэй аягыг сонгож <b>N = ΣC/[(n₁ + 0.1n₂)·d]</b>-ээр тооцоолох; <b>мембран шүүлт</b> ба <b>MPN</b> аргаар бага агууламжийг тодорхойлох; Пуассоны статистикаар <b>95 % итгэлийн завсар</b> ба тодорхойгүй байдлыг үнэлэх.",
    kit: ["Пептоны усны шингэрүүлэгч (9 мл × 7)", "Микротүүвэрлэгч, ариун үзүүр", "Тооллогын агар (PCA), Петрийн аяга", "Мембран шүүлтийн систем 0.45 мкм, вакуум насос", "MPN хуруу шил (Дархамын хоолойтой)", "Колони тоолуур, инкубатор 30 °C"],
    theory: "<p><b>Аравтын шингэрэлт:</b> 1 мл + 9 мл шингэрүүлэгч = 10 дахин. Тарьсан колонийн тоо C нь Пуассоны тархалттай: σ = √C, харьцангуй SD = 1/√ΣC.</p>" +
      "<p><b>Тоолох дүрэм:</b> нэг аяганд 25–250 колони (AOAC/FDA BAM) эсвэл 10–300 (ISO 4833-1) байхыг шаардана. Хоёр дараалсан шингэрэлтийг хамтад нь ашиглавал ISO 7218: N = ΣC / [(n₁ + 0.1·n₂) · d], d — эхний тоологдсон шингэрэлтийн коэффициент.</p>" +
      "<p><b>95 % итгэлийн завсар:</b> N · exp(±1.96/√ΣC) — зөвхөн түүврийн (Пуассон) алдааг тооцно; шингэрэлт, эзэлхүүний алдаа нэмэгдэнэ.</p>" +
      "<p><b>Мембран шүүлт:</b> 100 мл дээжийг 0.45 мкм мембранаар шүүж агар дээр тавина. Тоолох тохиромжтой хязгаар 10–80 колони/мембран (ISO 9308-1).</p>" +
      "<p><b>MPN (хамгийн магадлалт тоо):</b> эерэг хуруу шилний хослолоос хамгийн их үнэмшлийн аргаар λ-г олно: Σ[p<sub>i</sub>·v<sub>i</sub>·e<sup>−λv</sup>/(1−e<sup>−λv</sup>)] = Σ(n<sub>i</sub>−p<sub>i</sub>)·v<sub>i</sub>. MPN-ийн итгэлийн завсар тоолох аргаас өргөн; 5 шилтэй схем 3 шилтэйгээс нарийвчлал өндөр.</p>",
    safety: "Дээж бэлтгэх, шингэрүүлэх үйлдлийг аэрозоль үүсгэхгүйгээр, шатаагчийн ойролцоо эсвэл биоаюулгүйн шүүгээнд хийнэ. Вакуум шүүлтийн колбыг хагарахаас сэргийлж хамгаалалттай хэрэглэнэ. Бүх хэрэглэсэн аяга, шилийг 121 °C-т автоклавдаж устгана. Зөвхөн сургалтын, заагч (BSL-1) бичил биетэнтэй ажиллана.",
    steps: ["Дээжийг 1:10 харьцаагаар гомогенчилж шингэрэлтийн цуврал бэлтгэнэ", "Сонгосон шингэрэлтээс аягад тарина (0.1 эсвэл 1.0 мл)", "30 °C-т 72 ц инкубацлана", "25–250 дүрмээр хүчинтэй аягыг сонгоно", "Жигнэсэн дундаж ба 95 % ИЗ-ыг тооцно", "Мембран шүүлт эсвэл MPN-тэй харьцуулна"],
    params: [
      { k: "samp", n: "Дээж", opts: Object.entries(SAMP).map(([k, s]) => [k, s[0]]), v: "milk" },
      { k: "meth", n: "Арга", opts: Object.entries(METH).map(([k, n]) => [k, n]), v: "pour" },
      { k: "dil", n: "Тарих шингэрэлт 10⁻ⁿ", min: 1, max: 7, step: 1, v: 3 },
      { k: "vol", n: "Тарих эзэлхүүн", u: "мл", opts: [[0.1, "0.1 мл (тараамал)"], [1, "1.0 мл (цутгамал)"]], v: 1 },
      { k: "rep", n: "Давталт", min: 1, max: 3, step: 1, v: 2 },
    ],
    actions: [{ k: "plate", n: "Тарих ба инкубацлах", pri: true, icon: "drop" }, { k: "mem", n: "100 мл мембранаар шүүх", icon: "flask" },
      { k: "mpn", n: "MPN тарилт", icon: "board" }, { k: "calc", n: "Тооцоолж дүгнэх", icon: "check" }, { k: "new", n: "Шинэ дээж", icon: "shuffle" }],
    chart: { x: "Шингэрэлтийн зэрэг", y: "Колонийн тоо", type: "both", logy: true, series: [{ n: "Тоологдсон", c: "#2563eb" }, { n: "Хүлээгдэх", c: "#16a34a" }] },
    cols: ["Арга", "Шингэрэлт", "Колони", "Хүчинтэй", "N, CFU/мл", "log N", "95 % ИЗ", "Хазайлт, %"],
    view: { pos: [0.2, 7.2, 11.4], target: [-0.2, 1.0, 0.2] },
    reset() { seed = newSeed(); genTrue(); mtubes.forEach((t) => t.setColor("#fef9c3", 0.4)); drawDishes(); drawPanel(); setChart(); X.result(null); },
    onParam(k) { if (k === "samp") { genTrue(); drawDishes(); } dirty = true; drawPanel(); setChart(); },
    onAction(k) {
      if (k === "plate") { doCount(); X.step(1); X.step(2); }
      else if (k === "mem") { doMembrane(); X.step(1); }
      else if (k === "mpn") { doMPN(); X.step(1); }
      else if (k === "calc") { if (!done) { X.note("Эхлээд тарилт хий", true); return; } X.step(3); report(); }
      else if (k === "new") { seed = newSeed(); genTrue(); mtubes.forEach((t) => t.setColor("#fef9c3", 0.4)); drawDishes(); X.result(null); X.note("Шинэ дээж авлаа"); }
      dirty = true; drawPanel(); setChart();
    },
    tick(dt) { if (dirty && g6(clamp(fin(dt), 0, 0.05))) { dirty = false; drawPanel(); } },
    read() {
      const w = weighted();
      return [["Дээж", SAMP[pickKey(SAMP, P.samp, "milk")][0]], ["Арга", METH[pickKey(METH, P.meth, "pour")].split(" (")[0]],
        ["Тарьсан шингэрэлт", `10⁻${clamp(Math.round(+P.dil), 1, 7)}`],
        ["Колонийн тоо", counts.length ? counts.map((s) => s.c.join("/")).join(" · ") : memb ? String(memb.n) : "—"],
        ["25–250 дүрэм", counts.length ? (counts.some((s) => s.c.some(valid)) ? "хангасан" : "хангаагүй") : "—"],
        ["N (тооцсон)", w ? sci(w.N, 2) : memb ? sci(memb.N, 2) : mpnRes ? sci(mpnRes.mpn, 2) : "—", "CFU/мл"],
        ["Харьцангуй SD", w ? pct(w.rsd, 1) : "—"]];
    },
    busy: () => false,
    snap: () => ({ seed, samp: P.samp, counts: counts.map((s) => ({ d: s.d, v: s.vol, c: s.c })), memb: memb ? memb.n : null, mpn: mpnRes ? mpnRes.pos : null }),
    load(s) {
      if (!s || typeof s !== "object") return;
      const ns = (+s.seed >>> 0) || seed; if (ns !== seed) { seed = ns; genTrue(); }
      counts = [];
      if (Array.isArray(s.counts)) for (const c of s.counts.slice(0, 2)) {
        if (!c || !Array.isArray(c.c)) continue;
        counts.push({ d: clamp(fin(+c.d, 1) | 0, 1, 9), vol: fin(+c.v, 1), c: c.c.slice(0, 3).map((v) => clamp(fin(+v, 0) | 0, 0, 100000)), lam: 0 });
      }
      memb = Number.isFinite(+s.memb) ? { v: 100, n: clamp(+s.memb | 0, 0, 100000), N: clamp(+s.memb | 0, 0, 100000) / 100 } : null;
      if (Array.isArray(s.mpn)) { const pos = s.mpn.slice(0, 3).map((v) => clamp(fin(+v, 0) | 0, 0, 5)); if (pos.length === 3) { doMPN(); mpnRes.pos = pos; } }
      done = counts.length > 0 || !!memb || !!mpnRes;
      drawDishes(); drawPanel(); setChart(); dirty = true;
    },
    dispose() {},
  };
  genTrue(); drawDishes(); drawPanel(); setChart();
  return I;
};

/* ======================= steril — халдваргүйжүүлэлт, ариутгал, D ба z утга ======================= */
M.steril = (X) => {
  const P = X.p;
  // бодис: [нэр, төрөл, k (Чик–Уотсон), n (концентрацийн экспонент), нэгж, анхдагч концентрац]
  const AG = {
    hypo: { n: "Натрийн гипохлорит (идэвхтэй хлор)", t: "chem", k: 0.0042, nn: 0.9, u: "ppm", c0: 200, sp: 0.18, org: 0.25 },
    etoh: { n: "Этанол 70 % (спиртийн уусмал)", t: "chem", k: 0.075, nn: 1.4, u: "%", c0: 70, sp: 0.02, org: 0.6 },
    qac: { n: "Дөрөвдөгч аммонийн нэгдэл (QAC)", t: "chem", k: 0.012, nn: 1.0, u: "ppm", c0: 500, sp: 0.03, org: 0.4 },
    h2o2: { n: "Устөрөгчийн хэт исэл 3 %", t: "chem", k: 0.03, nn: 0.8, u: "%", c0: 3, sp: 0.25, org: 0.5 },
    uv: { n: "UV-C 254 нм", t: "uv", D: 5, Dsp: 32, u: "мкВт/см²", c0: 300 },
    auto: { n: "Автоклав, чийглэг халуун", t: "wet", Dref: 1.5, Tref: 121.1, z: 10, Dsp: 1.5, u: "°C", c0: 121 },
    dry: { n: "Хуурай халуун (шүүгээ)", t: "dry", Dref: 2.5, Tref: 170, z: 20, Dsp: 2.5, u: "°C", c0: 170 },
  };
  const LOAD = { clean: ["Цэвэр нөхцөл (0.3 г/л альбумин)", 1], dirty: ["Бохир нөхцөл (3 г/л альбумин + эритроцит)", 0.45] };
  const TGT = { veg: ["Вегетатив эс (заагч омог)", 0], spore: ["Бактерийн эндоспор (сургалтын хоргүй омог)", 1] };
  let seed = 1, run = false, t = 0, hist = [], acc = 0, dirty = true, lastRes = null;
  const TMAXs = 1800;
  const g6 = gate(6);

  /* ---- загвар ---- */
  function agent() { return AG[pickKey(AG, P.ag, "hypo")]; }
  function Dval(a, temp) {
    if (a.t === "wet" || a.t === "dry") return Math.max(1e-4, (TGT[pickKey(TGT, P.tgt, "veg")][1] ? a.Dsp : a.Dref * (a.t === "wet" ? 0.2 : 0.5)) * 10 ** ((a.Tref - temp) / a.z));
    return 0;
  }
  // t секундээр log бууралт
  function logRed(tt) {
    const a = agent(), sp = TGT[pickKey(TGT, P.tgt, "veg")][1], ld = LOAD[pickKey(LOAD, P.load, "clean")][1];
    if (a.t === "chem") {
      const C = clamp(+P.conc, 0, 1e5), f = sp ? a.sp : 1;
      return a.k * Math.pow(C, a.nn) * (tt / 60) * f * ld;                  // мин нэгжтэй
    }
    if (a.t === "uv") { const I = clamp(+P.conc, 1, 20000) / 1000; const dose = I * tt; return dose / (sp ? a.Dsp : a.D) * ld; }
    const D = Dval(a, clamp(+P.temp, 20, 200));
    return (tt / 60) / D;                                                    // D нь мин
  }
  function need(logs) {
    const a = agent(), lo = 0, hi = TMAXs * 4;
    let l = lo, h = hi;
    for (let i = 0; i < 60; i++) { const m = (l + h) / 2; if (logRed(m) < logs) l = m; else h = m; }
    return (l + h) / 2;
  }
  const crit = () => {
    const sp = TGT[pickKey(TGT, P.tgt, "veg")][1], a = agent();
    if (a.t === "wet") return { l: 12, n: "Ариутгал: 12 log бууралт (SAL 10⁻⁶, overkill)" };
    if (a.t === "dry") return { l: 12, n: "Хуурай халуун ариутгал: 12 log (SAL 10⁻⁶)" };
    return sp ? { l: 3, n: "EN 13704 — спорын эсрэг ≥ 3 log" } : { l: 5, n: "EN 1276 — нянгийн эсрэг ≥ 5 log" };
  };

  /* ---- 3D ---- */
  const uvBox = (() => { const g = new T.Group();
    g.add(X.rbox(2.6, 1.9, 1.8, 0.08, "#64748b", { r: 0.4, op: 0.45 }));
    const lamp = X.cyl(0.08, 0.08, 2.0, "#ede9fe", { e: "#8b5cf6", ei: 0 }); lamp.rotation.z = Math.PI / 2; lamp.position.set(-1.0, 1.55, 0); g.add(lamp);
    return { g, lamp, mat: lamp.material }; })();
  X.add(uvBox.g, -4.2, 0, -1.6); X.tag(uvBox.g, "UV-C 254 нм шүүгээ");
  const autoD = X.device({ w: 2.3, h: 2.0, d: 1.8, color: "#cbd5e1", label: "Автоклав / хуурай халуун", labelY: 0.28, screen: { w: 1.3, h: 0.45, y: 1.45, bg: "#0b1220", fg: "#7dffb2", init: ["121.0 °C", "F₀ 0.0"] } });
  X.add(autoD.g, -1.2, 0, -2.5);
  const bottles = Object.entries(AG).filter(([, a]) => a.t === "chem").map(([k, a], i) => { const b = X.bottle({ r: 0.2, h: 0.62, color: ["#f8fafc", "#bfdbfe", "#bbf7d0", "#fde68a"][i] || "#e5e7eb", label: ["NaOCl", "EtOH", "QAC", "H₂O₂"][i] });
    X.add(b, 1.6 + i * 0.62, 0, 1.9); X.tag(b, a.n); return b; });
  const rackG = X.rack(6, { gap: 0.5 }); X.add(rackG.g, -2.2, 0, 1.9); X.tag(rackG.g, "Суспензийн сорьц (тээвэрлэгч)");
  const stubes = Array.from({ length: 6 }, (_, i) => { const v = X.vessel("tube", { r: 0.14, h: 1.0, color: "#fde68a", level: 0.6, op: 0.7 });
    X.add(v.g, -2.2 + rackG.slots[i][0], 0.1, 1.9); return v; });
  const surv = [0, 1, 2].map((i) => { const d = X.petri({ r: 0.72, agar: "#f7edcd" }); X.add(d.g, 2.6 + i * 1.6, 0.02, -0.6); X.tag(d.g, "Амьд үлдэгсдийн аяга"); return d; });
  const pnl = panel(X, 3.4, 2.2, 1.0, { px: 860 }); X.add(pnl.g, 4.8, 0, 1.6, -1.0);

  function drawSurv() {
    const red = logRed(t), N0 = 6;
    surv.forEach((d, i) => {
      const c = d.ctx; c.clearRect(0, 0, 512, 512);
      c.fillStyle = "#f7edcd"; c.beginPath(); c.arc(256, 256, 250, 0, TAU); c.fill();
      const tt = t * (i === 0 ? 0 : i === 1 ? 0.5 : 1), lg = clamp(N0 - logRed(tt), -1, N0);
      const n = Math.min(400, Math.round(10 ** clamp(lg - 3, 0, 3)));
      const r = rng(seed ^ (i * 977));
      for (let k = 0; k < n; k++) { const a = r() * TAU, rad = Math.sqrt(r()) * 236; c.beginPath(); c.arc(256 + Math.cos(a) * rad, 256 + Math.sin(a) * rad, 3, 0, TAU); c.fillStyle = "rgba(250,250,249,.95)"; c.fill(); }
      txt(c, `${nf(tt, 0)} с · log N ${nf(Math.max(-1, lg), 1)}`, 256, 476, { f: F(22, 700), a: "center", c: "#44403c" });
      d.refresh();
    });
    void red;
  }
  function drawPanel() {
    const a = agent(), C = crit(), red = logRed(t), tNeed = need(C.l);
    pnl.scr.set((c, W, H) => {
      c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
      txt(c, "ХАЛДВАРГҮЙЖҮҮЛЭЛТ", 20, 28, { f: F(19, 800), c: "#5eead4" });
      txt(c, `${nf(t, 0)} с`, W - 20, 28, { f: F(17, 700), c: "#fbbf24", a: "right" });
      fitTxt(c, a.n, 20, 54, W - 40, { px: 15, w: 600, c: "#94a3b8" });
      const rows = [[a.t === "chem" ? "Концентрац" : a.t === "uv" ? "Эрчим" : "Температур", (a.t === "chem" || a.t === "uv" ? nf(+P.conc, 0) : nf(+P.temp, 1)) + " " + a.u],
        ["Зорилтот бичил биетэн", TGT[pickKey(TGT, P.tgt, "veg")][0].split(" (")[0]],
        ["Органик ачаалал", LOAD[pickKey(LOAD, P.load, "clean")][0].split(" (")[0]],
        ["log бууралт", nf(red, 2)],
        ["Амьд үлдсэн (N₀ = 10⁶)", sci(Math.max(0, 10 ** (6 - red)), 2) + " CFU/мл"]];
      if (a.t === "wet" || a.t === "dry") rows.push(["D(T) утга", nf(Dval(a, +P.temp), 2) + " мин  (z = " + a.z + " °C)"],
        ["F₀ (121.1 °C дүйцэл)", nf((t / 60) * 10 ** ((clamp(+P.temp, 20, 200) - 121.1) / 10), 2) + " мин"]);
      if (a.t === "uv") rows.push(["UV тун", nf(clamp(+P.conc, 1, 20000) / 1000 * t, 1) + " мЖ/см²"], ["D₁₀ (UV)", nf(TGT[pickKey(TGT, P.tgt, "veg")][1] ? a.Dsp : a.D, 1) + " мЖ/см²"]);
      rows.push(["Шалгуурт шаардагдах хугацаа", tNeed > TMAXs * 3 ? "хүрэхгүй" : nf(tNeed, 0) + " с"]);
      rows.slice(0, 9).forEach((r, i) => kv(c, r[0], r[1], 20, 80 + i * 26, W - 40, { kf: F(14, 600), vf: F(15) }));
      const ok = red >= C.l, cc = ok ? "#4ade80" : red >= C.l * 0.6 ? "#fbbf24" : "#f87171";
      c.fillStyle = cc; rr(c, 20, H - 52, W - 40, 36, 8); c.globalAlpha = 0.16; c.fill(); c.globalAlpha = 1; c.strokeStyle = cc; c.lineWidth = 2; c.stroke();
      fitTxt(c, `${C.n} — ${ok ? "хангасан" : "хангаагүй"}`, W / 2, H - 34, W - 56, { px: 16, a: "center", c: cc });
    });
  }
  function setChart() {
    const a = agent(), C = crit();
    if (P.cv2 === "dz" && (a.t === "wet" || a.t === "dry")) {
      X.chartCfg({ x: "Температур, °C", y: "D утга, мин", type: "line", logy: true, xr: a.t === "wet" ? [100, 140] : [140, 200], yr: [0.001, 100],
        series: [{ n: "D(T) = D_ref·10^((T_ref−T)/z)", c: "#2563eb" }, { n: "Одоогийн T", c: "#e11d48" }] });
      const A = []; const lo = a.t === "wet" ? 100 : 140, hi = a.t === "wet" ? 140 : 200;
      for (let T0 = lo; T0 <= hi; T0 += 1) A.push([T0, clamp(Dval(a, T0), 1e-3, 100)]);
      X.plotSet(0, A); X.plotSet(1, [[clamp(+P.temp, lo, hi), clamp(Dval(a, +P.temp), 1e-3, 100)]]);
    } else {
      X.chartCfg({ x: "Хугацаа, с", y: "log₁₀ N (N₀ = 10⁶)", type: "line", xr: [0, Math.max(60, Math.min(TMAXs, need(C.l) * 1.6))], yr: [-2, 6.5],
        series: [{ n: "Амьд үлдэгсдийн муруй", c: "#2563eb" }, { n: "Хэмжилт", c: "#e11d48" }], lines: [{ y: 6 - C.l, n: C.n, c: "#16a34a" }] });
      const A = [], tm = Math.max(60, Math.min(TMAXs, need(C.l) * 1.6));
      for (let tt = 0; tt <= tm; tt += tm / 120) A.push([tt, clamp(6 - logRed(tt), -2, 6)]);
      X.plotSet(0, A); X.plotSet(1, hist.slice(-120));
    }
  }
  function sample() {
    const r = rng(seed ^ Math.round(t * 7)), red = logRed(t), lg = 6 - red + 0.06 * r.g();
    if (hist.length < 400) hist.push([t, clamp(lg, -2, 6.5)]);
  }
  function finish() {
    const a = agent(), C = crit(), red = logRed(t), ok = red >= C.l;
    lastRes = { red, ok };
    X.row([a.n.split(" (")[0], (a.t === "chem" || a.t === "uv" ? nf(+P.conc, 0) + " " + a.u : nf(+P.temp, 1) + " °C"), TGT[pickKey(TGT, P.tgt, "veg")][0].split(" (")[0],
      nf(t, 0) + " с", LOAD[pickKey(LOAD, P.load, "clean")][0].split(" (")[0], nf(red, 2), C.n.split(" — ")[0], ok ? "хангасан" : "хангаагүй"]);
    X.step(3);
    const tN = need(C.l);
    X.result(`<b>${a.n}:</b> ${nf(t, 0)} секундэд <b>${nf(red, 2)} log</b> бууралт (амьд үлдсэн ${sci(10 ** (6 - red), 2)} CFU/мл). ` +
      (a.t === "chem" ? `Чик–Уотсоны загвар: log(N₀/N) = k·C<sup>n</sup>·t, k = ${a.k}, n = ${a.nn}, C = ${nf(+P.conc, 0)} ${a.u}. ` : "") +
      (a.t === "uv" ? `UV тун = I·t = ${nf(clamp(+P.conc, 1, 20000) / 1000 * t, 1)} мЖ/см², D₁₀ = ${nf(TGT[pickKey(TGT, P.tgt, "veg")][1] ? a.Dsp : a.D, 1)} мЖ/см². ` : "") +
      (a.t === "wet" || a.t === "dry" ? `D(${nf(+P.temp, 1)} °C) = ${nf(Dval(a, +P.temp), 2)} мин (z = ${a.z} °C), F₀ = ${nf((t / 60) * 10 ** ((+P.temp - 121.1) / 10), 2)} мин. ` : "") +
      `Органик ачаалал нь үр нөлөөг ${pct(1 - LOAD[pickKey(LOAD, P.load, "clean")][1], 0)}-иар бууруулж байна. ${C.n}: <b>${ok ? "хангасан" : "хангаагүй"}</b>${ok ? "" : ` — шаардагдах хугацаа ${tN > TMAXs * 3 ? "энэ нөхцөлд хүрэхгүй" : nf(tN, 0) + " с"}`}. Спор нь вегетатив эсээс олон дахин тэсвэртэй тул спорын эсрэг шалгуур тусдаа байдаг.`);
    drawPanel();
  }

  const I = {
    title: "Халдваргүйжүүлэлт ба ариутгал: Чик–Уотсоны загвар, UV тун, D ба z утга, F₀",
    goal: "Химийн халдваргүйжүүлэгч (концентрац–хугацаа), <b>UV-C тун</b> ба <b>дулааны ариутгал</b>-ын үр нөлөөг хэмжиж <b>log бууралт</b>-ыг тооцоолох; <b>D утга</b> ба <b>z утга</b>-аар D(T) = D<sub>ref</sub>·10<sup>(T<sub>ref</sub>−T)/z</sup>, <b>F₀</b>-г гаргах; органик ачаалал ба спорын тэсвэржилтийн нөлөөг үнэлж EN 1276 / EN 13704 / SAL 10⁻⁶ шалгуурт нийцүүлэх.",
    kit: ["Суспензийн сорьц (сургалтын заагч омог, N₀ ≈ 10⁶ CFU/мл)", "Халдваргүйжүүлэгч: гипохлорит, 70 % этанол, QAC, 3 % H₂O₂", "UV-C 254 нм шүүгээ, радиометр", "Автоклав ба хуурай халууны шүүгээ, термопар", "Саармагжуулагч (нейтрализатор) бүхий шингэрүүлэгч", "Тооллогын агар, инкубатор"],
    theory: "<p><b>Чик–Уотсоны загвар:</b> log(N₀/N) = k·C<sup>n</sup>·t. n &gt; 1 бол концентраци хугацаанаас илүү чухал (спирт), n ≈ 1 бол шугаман (хлор). Органик бодис идэвхтэй бодисыг «иднэ» — бохир нөхцөлд (EN 13727: 3 г/л альбумин) үр нөлөө огцом буурна.</p>" +
      "<p><b>UV-C:</b> тун = I·t (мЖ/см²); log бууралт = тун / D₁₀. Спорын D₁₀ вегетатив эсээс 5–10 дахин их; сүүдэр, тунгалаг бус орчин UV-г бүрэн саатуулна.</p>" +
      "<p><b>Дулааны ариутгал:</b> D утга — 1 log бууруулах хугацаа; z утга — D-г 10 дахин өөрчлөх температурын зөрүү. D(T) = D<sub>ref</sub>·10<sup>(T<sub>ref</sub>−T)/z</sup>. F₀ = ∫10<sup>(T−121.1)/10</sup>dt — 121.1 °C-ийн дүйцэх хугацаа; лааз, шингэн ариутгалд F₀ ≥ 15 мин зорилт тавина.</p>" +
      "<p><b>SAL (ариун байдлын баталгааны түвшин):</b> 10⁻⁶ — ариутгалын дараа нэг сая нэгжийн нэгэнд л амьд бичил биетэн үлдэх магадлал. N₀ = 10⁶ бол 12 log бууралт (overkill арга) шаардана.</p>" +
      "<p><b>Шалгуур:</b> EN 1276 — нянгийн эсрэг ≥ 5 log (5 мин, 20 °C); EN 13704 — спорын эсрэг ≥ 3 log. Туршилтанд саармагжуулагч заавал хэрэглэнэ, эс бөгөөс үлдэгдэл үйлчлэл үр дүнг гажуудуулна.</p>",
    safety: "Гипохлоритыг хүчил эсвэл аммиактай хольж болохгүй — хортой хий ялгарна. Этанол шатамхай — ил галаас хол. UV-C нь нүд, арьсанд гэмтэл учруулна: хаалга хаалттай үед л ажиллуулж, блоклох хамгаалалтыг идэвхжүүл. Автоклав, хуурай халууны шүүгээг даралт, температур бүрэн буурсны дараа нээнэ. Урвалжуудыг зориулалтын хаягдлын саванд.",
    steps: ["Сорьц (N₀ ≈ 10⁶ CFU/мл) ба органик ачааллын нөхцөлийг тогтооно", "Бодис, концентрац эсвэл температур/эрчмийг сонгоно", "Хугацааны цуваагаар сорьц авч саармагжуулна", "Амьд үлдэгсдийг тоолж log бууралтыг тооцно", "D ба z утгыг тодорхойлно", "EN / SAL шалгуурт нийцлийг дүгнэнэ"],
    params: [
      { k: "ag", n: "Бодис / арга", opts: Object.entries(AG).map(([k, a]) => [k, a.n]), v: "hypo" },
      { k: "conc", n: "Концентрац / эрчим", min: 1, max: 2000, step: 1, v: 200 },
      { k: "temp", n: "Температур (дулааны аргад)", u: "°C", min: 20, max: 200, step: 0.5, v: 121 },
      { k: "tgt", n: "Зорилтот бичил биетэн", opts: Object.entries(TGT).map(([k, v]) => [k, v[0]]), v: "veg" },
      { k: "load", n: "Органик ачаалал", opts: Object.entries(LOAD).map(([k, v]) => [k, v[0]]), v: "clean" },
      { k: "speed", n: "Симуляцын хурд", u: "с/с", min: 1, max: 120, step: 1, v: 20 },
      { k: "cv2", n: "График", opts: [["surv", "Амьд үлдэгсдийн муруй"], ["dz", "D(T) ба z утга"]], v: "surv" },
    ],
    actions: [{ k: "run", n: "Үйлчлэлийг эхлүүлэх", pri: true, icon: "play" }, { k: "fast", n: "Шалгуурын хугацаа хүртэл шууд", icon: "zap" },
      { k: "need", n: "Шаардагдах хугацааг тооцох", icon: "timer" }, { k: "fin", n: "Үр дүнг бүртгэх", icon: "check" }, { k: "new", n: "Эхнээс", icon: "reset" }],
    chart: { x: "Хугацаа, с", y: "log₁₀ N", type: "line", series: [{ n: "Загвар", c: "#2563eb" }, { n: "Хэмжилт", c: "#e11d48" }] },
    cols: ["Бодис", "Концентрац/T", "Зорилт", "Хугацаа", "Органик ачаалал", "log бууралт", "Шалгуур", "Дүгнэлт"],
    view: { pos: [0.2, 7.0, 11.2], target: [-0.2, 1.1, 0.0] },
    reset() { seed = newSeed(); t = 0; hist = []; run = false; acc = 0; lastRes = null; uvBox.mat.emissiveIntensity = 0; X.act("run", { n: "Үйлчлэлийг эхлүүлэх", on: false, icon: "play" }); drawSurv(); drawPanel(); setChart(); X.result(null); },
    onParam(k) {
      const a = agent();
      if (k === "ag") { t = 0; hist = []; X.setParam("conc", a.t === "chem" || a.t === "uv" ? a.c0 : +P.conc); if (a.t === "wet") X.setParam("temp", 121); if (a.t === "dry") X.setParam("temp", 170); }
      uvBox.mat.emissiveIntensity = a.t === "uv" && run ? 1.6 : 0;
      drawSurv(); drawPanel(); setChart(); dirty = true;
    },
    onAction(k) {
      const a = agent(), C = crit();
      if (k === "run") { run = !run; uvBox.mat.emissiveIntensity = a.t === "uv" && run ? 1.6 : 0; X.act("run", { n: run ? "Түр зогсоох" : "Үргэлжлүүлэх", on: run, icon: run ? "pause" : "play" }); X.step(2); }
      else if (k === "fast") { const tN = Math.min(TMAXs, need(C.l) * 1.1); let guard = 0; while (t < tN && guard++ < 4000) { t = Math.min(TMAXs, t + tN / 120); sample(); } run = false; X.act("run", { n: "Үйлчлэлийг эхлүүлэх", on: false, icon: "play" }); drawSurv(); setChart(); finish(); }
      else if (k === "need") { const tN = need(C.l); X.step(4); X.note(tN > TMAXs * 3 ? "Энэ нөхцөлд шалгуурт хүрэхгүй" : `${C.n}: ${nf(tN, 0)} с шаардлагатай`); }
      else if (k === "fin") { if (t <= 0) { X.note("Эхлээд үйлчлэлийг ажиллуул", true); return; } finish(); }
      else if (k === "new") { t = 0; hist = []; run = false; seed = newSeed(); uvBox.mat.emissiveIntensity = 0; X.act("run", { n: "Үйлчлэлийг эхлүүлэх", on: false, icon: "play" }); X.result(null); drawSurv(); }
      drawPanel(); setChart(); dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (run && t < TMAXs) { acc += dt * clamp(+P.speed, 1, 120); let n = 0;
        while (acc >= 1 && t < TMAXs && n < 200) { t += 1; acc -= 1; n++; if (n % 5 === 0) sample(); }
        if (n) { setChart(); dirty = true; if (t >= TMAXs) { run = false; X.act("run", { n: "Үйлчлэлийг эхлүүлэх", on: false, icon: "play" }); } } }
      if (dirty && g6(dt)) { dirty = false; drawSurv(); drawPanel(); }
    },
    read() {
      const a = agent(), C = crit(), red = logRed(t);
      const r = [["Бодис / арга", a.n.split(" (")[0]], ["Хугацаа", nf(t, 0), "с"], ["log бууралт", nf(red, 2)],
        ["Амьд үлдэгсэд", sci(Math.max(0, 10 ** (6 - red)), 2), "CFU/мл"], ["Шалгуур", C.n]];
      if (a.t === "wet" || a.t === "dry") r.push(["D(T)", nf(Dval(a, +P.temp), 2), "мин"], ["F₀", nf((t / 60) * 10 ** ((clamp(+P.temp, 20, 200) - 121.1) / 10), 2), "мин"]);
      if (a.t === "uv") r.push(["UV тун", nf(clamp(+P.conc, 1, 20000) / 1000 * t, 1), "мЖ/см²"]);
      return r;
    },
    busy: () => run,
    snap: () => ({ seed, t, run }),
    load(s) {
      if (!s || typeof s !== "object") return;
      const ns = (+s.seed >>> 0) || seed; if (ns !== seed) { seed = ns; hist = []; }
      const tT = clamp(fin(+s.t, 0), 0, TMAXs);
      if (tT < t) hist = [];
      t = tT; sample(); run = !!s.run && t < TMAXs;
      uvBox.mat.emissiveIntensity = agent().t === "uv" && run ? 1.6 : 0;
      X.act("run", { n: run ? "Түр зогсоох" : "Үйлчлэлийг эхлүүлэх", on: run, icon: run ? "pause" : "play" });
      drawSurv(); drawPanel(); setChart(); dirty = true;
    },
    dispose() {},
  };
  drawSurv(); drawPanel(); setChart();
  return I;
};

/* ======================= food — хүнсний заагч бичил биетэн ======================= */
M.food = (X) => {
  const P = X.p;
  // хүнс: [нэр, aw, эхний log CFU/г: TPC, Enterobacteriaceae, мөөгөнцөр/хөгц]
  const FOOD = {
    milk: { n: "Түүхий сүү", aw: 0.99, base: [4.3, 2.4, 2.0], c: "#f8fafc" },
    meat: { n: "Татсан мах (хөргөсөн)", aw: 0.98, base: [5.0, 3.1, 2.6], c: "#fca5a5" },
    flour: { n: "Улаан буудайн гурил", aw: 0.62, base: [3.4, 1.6, 2.8], c: "#fde68a" },
    salad: { n: "Угаасан навчит салат", aw: 0.99, base: [4.6, 3.0, 3.2], c: "#86efac" },
    juice: { n: "Пастержуулсан жимсний шүүс", aw: 0.98, base: [1.9, 0.8, 1.4], c: "#fdba74" },
  };
  // үзүүлэлт: [нэр, ISO арга, T, хугацаа ц, Tmin ургалт, m, M (log CFU/г — сургалтын шалгуур)]
  const IND = {
    tpc: { n: "Нийт аэроб бичил биетний тоо", iso: "ISO 4833-1 (PCA, 30 °C, 72 ц)", T: 30, h: 72, tmin: 2, m: 5.0, M: 6.0, agar: "#f7edcd", col: "#f8fafc" },
    ent: { n: "Enterobacteriaceae", iso: "ISO 21528-2 (VRBG, 37 °C, 24 ц)", T: 37, h: 24, tmin: 5, m: 2.0, M: 3.0, agar: "#d8b4a0", col: "#be123c" },
    ym: { n: "Мөөгөнцөр ба хөгц", iso: "ISO 21527-1 (DRBC, 25 °C, 5 хоног)", T: 25, h: 120, tmin: 0, m: 3.0, M: 4.0, agar: "#f3e8d0", col: "#a3a3a3" },
  };
  let seed = 1, prepared = false, result0 = null, counts = null, dirty = true;
  const g6 = gate(6);

  const ind = () => IND[pickKey(IND, P.ind, "tpc")];
  const food = () => FOOD[pickKey(FOOD, P.food, "milk")];
  // хадгалалтын үеийн өсөлт: √-загвар (Ratkowsky), aw-аар хязгаарлагдана
  function logAt(kind) {
    const f = food(), I = IND[kind], r = rng(seed ^ kind.charCodeAt(0) * 131);
    const n0 = I ? f.base[kind === "tpc" ? 0 : kind === "ent" ? 1 : 2] + 0.25 * r.g() : 0;
    const T = clamp(+P.store, 0, 30), d = clamp(+P.days, 0, 14);
    const gAw = clamp((f.aw - (kind === "ym" ? 0.80 : 0.94)) / (1 - (kind === "ym" ? 0.80 : 0.94)), 0, 1);
    const mu = T > I.tmin ? 0.035 * ((T - I.tmin) ** 2) * gAw : 0;        // 1/ц (сургалтын √-загвар)
    const nmax = kind === "ym" ? 7.5 : 9.0;
    return clamp(n0 + mu * d * 24 / Math.LN10 * 0.08, 0, nmax);
  }
  function plateCount(kind) {
    const lg = logAt(kind), d = clamp(Math.round(+P.dil), 1, 6), r = rng(seed ^ (d * 7919) ^ kind.charCodeAt(1));
    const rec = P.incOK ? 1 : 0.25;                                        // буруу инкубаци — сэргээлт бага
    const lam = 10 ** lg * 10 ** -d * 1 * rec;
    const c = pois(r, Math.min(lam, 8000));
    return { c, lg, d, lamb: lam, est: c / (10 ** -d) };
  }

  /* ---- 3D ---- */
  const bal = X.device({ w: 1.8, h: 0.5, d: 1.5, color: "#f8fafc", label: "Нарийн жин", labelY: 0.16, screen: { w: 0.9, h: 0.3, y: 0.38, bg: "#0b1220", fg: "#7dffb2", init: ["25.00 г"] } });
  X.add(bal.g, -4.4, 0, 1.9);
  const bag = X.rbox(1.1, 1.0, 0.45, 0.06, "#e2e8f0", { op: 0.6 }); X.add(bag, -4.4, 0.52, 1.9); X.tag(bag, "Гомогенжүүлэгчийн уут (25 г + 225 мл пептоны ус)");
  const pep = X.bottle({ r: 0.3, h: 0.95, color: "#bfdbfe", cap: "#1e3a8a", label: "Пептон" }); X.add(pep, -2.9, 0, 2.0); X.tag(pep, "Шингэрүүлэгч — буфержуулсан пептоны ус (ISO 6887)");
  const rackG = X.rack(6, { gap: 0.55 }); X.add(rackG.g, -1.0, 0, 1.9); X.tag(rackG.g, "Шингэрэлтийн цуврал");
  const dtubes = Array.from({ length: 6 }, (_, i) => { const v = X.vessel("tube", { r: 0.15, h: 1.1, color: "#f1f5f9", level: 0.6, op: clamp(0.6 - i * 0.08, 0.1, 0.75) });
    X.add(v.g, -1.0 + rackG.slots[i][0], 0.1, 1.9); return v; });
  const dishes = [0, 1, 2].map((i) => { const d = X.petri({ r: 0.86, agar: Object.values(IND)[i].agar }); X.add(d.g, 1.0 + i * 1.9, 0.02, 0.2); X.tag(d.g, Object.values(IND)[i].iso); return d; });
  const incs = [0, 1, 2].map((i) => { const dv = X.device({ w: 1.6, h: 1.5, d: 1.3, color: "#e2e8f0", label: `${Object.values(IND)[i].T} °C`, labelY: 0.2, screen: false });
    X.add(dv.g, 1.0 + i * 1.9, 0, -2.6); X.tag(dv.g, Object.values(IND)[i].n); return dv; });
  const pnl = panel(X, 3.4, 2.2, 1.0, { px: 860 }); X.add(pnl.g, -4.6, 0, -1.2, 0.7);
  X.label("Хүнсний дээж бэлтгэл", [-4.4, 1.6, 1.9]);

  function drawDishes() {
    Object.keys(IND).forEach((k, i) => {
      const dish = dishes[i], I = IND[k], c = dish.ctx;
      c.clearRect(0, 0, 512, 512); c.fillStyle = I.agar; c.beginPath(); c.arc(256, 256, 250, 0, TAU); c.fill();
      if (counts && counts[k]) {
        const n = Math.min(counts[k].c, 700), r = rng(seed ^ (i * 331));
        for (let j = 0; j < n; j++) { const a = r() * TAU, rad = Math.sqrt(r()) * 238;
          c.beginPath(); c.arc(256 + Math.cos(a) * rad, 256 + Math.sin(a) * rad, k === "ym" ? 4.5 : 2.8, 0, TAU); c.fillStyle = I.col; c.globalAlpha = 0.92; c.fill(); c.globalAlpha = 1; }
        txt(c, `${counts[k].c} колони · 10⁻${counts[k].d}`, 256, 482, { f: F(21, 700), a: "center", c: "#44403c" });
      } else txt(c, "тарилтгүй", 256, 256, { f: F(22, 700), a: "center", c: "#a8a29e" });
      dish.refresh();
    });
  }
  function drawPanel() {
    const f = food();
    pnl.scr.set((c, W, H) => {
      c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
      txt(c, "ХҮНСНИЙ ШИНЖИЛГЭЭ", 20, 28, { f: F(19, 800), c: "#5eead4" });
      fitTxt(c, f.n, W - 20, 28, W * 0.5, { px: 15, c: "#94a3b8", a: "right" });
      const rows = [["Дээж бэлтгэл", prepared ? "25 г + 225 мл (1:10)" : "бэлтгээгүй"], ["Усны идэвх a_w", nf(f.aw, 3)],
        ["Хадгалалт", `${nf(+P.store, 0)} °C · ${nf(+P.days, 0)} хоног`], ["Тарих шингэрэлт", `10⁻${clamp(Math.round(+P.dil), 1, 6)}`],
        ["Инкубаци", P.incOK ? "аргын дагуу" : "буруу горим — сэргээлт бага"]];
      Object.entries(IND).forEach(([k, I]) => { const lg = logAt(k); rows.push([I.n, `${nf(lg, 2)} log CFU/г${counts && counts[k] ? ` · ${counts[k].c} колони` : ""}`]); });
      rows.slice(0, 9).forEach((r, i) => kv(c, r[0], r[1], 20, 62 + i * 26, W - 40, { kf: F(14, 600), vf: F(15) }));
      if (result0) {
        const cc = result0.cls === "ok" ? "#4ade80" : result0.cls === "mid" ? "#fbbf24" : "#f87171";
        c.fillStyle = cc; rr(c, 20, H - 50, W - 40, 34, 8); c.globalAlpha = 0.16; c.fill(); c.globalAlpha = 1; c.strokeStyle = cc; c.lineWidth = 2; c.stroke();
        fitTxt(c, result0.msg, W / 2, H - 33, W - 56, { px: 15, a: "center", c: cc });
      }
    });
  }
  function setChart() {
    X.chartCfg({ x: "Хадгалалтын хоног", y: "log₁₀ CFU/г", type: "line", xr: [0, 14], yr: [0, 9],
      series: [{ n: "Нийт аэроб тоо", c: "#2563eb" }, { n: "Enterobacteriaceae", c: "#e11d48" }, { n: "Мөөгөнцөр, хөгц", c: "#16a34a" }],
      lines: [{ y: ind().m, n: "m — шалгуурын доод", c: "#f59e0b" }, { y: ind().M, n: "M — шалгуурын дээд", c: "#dc2626" }] });
    const keep = +P.days, S = { tpc: [], ent: [], ym: [] };
    for (let d = 0; d <= 14; d += 0.5) { P.days = d; S.tpc.push([d, logAt("tpc")]); S.ent.push([d, logAt("ent")]); S.ym.push([d, logAt("ym")]); }
    P.days = keep;
    X.plotSet(0, S.tpc); X.plotSet(1, S.ent); X.plotSet(2, S.ym);
  }
  function judge() {
    if (!counts) { X.note("Эхлээд тарьж, тоол", true); return; }
    const k = pickKey(IND, P.ind, "tpc"), I = IND[k], cc = counts[k];
    const lgEst = cc.c > 0 ? Math.log10(cc.est) : 0;
    const cls = lgEst <= I.m ? "ok" : lgEst <= I.M ? "mid" : "bad";
    const msg = cls === "ok" ? `${I.n}: хүлээн зөвшөөрөгдөх (≤ m)` : cls === "mid" ? `${I.n}: хязгаарын завсарт (m…M)` : `${I.n}: шалгуур хэтэрсэн (> M)`;
    result0 = { cls, msg, lgEst };
    X.row([food().n, I.n, I.iso.split(" (")[0], `${nf(+P.store, 0)} °C / ${nf(+P.days, 0)} хоног`, `10⁻${cc.d}`, cc.c, nf(lgEst, 2), msg.split(": ")[1]]);
    X.step(4);
    X.result(`<b>${I.n}</b> (${I.iso}): ${cc.c} колони / 10⁻${cc.d} шингэрэлт → <b>${sci(cc.est, 2)} CFU/г</b> = ${nf(lgEst, 2)} log. Гурван ангиллын төлөвлөгөө: m = ${nf(I.m, 1)} log, M = ${nf(I.M, 1)} log → <b>${msg}</b>. ` +
      (cls === "bad" ? "M-ээс хэтэрсэн дээж хүлээн зөвшөөрөгдөхгүй — үйлдвэрлэлийн эрүүл ахуйн хяналт (GHP/HACCP)-ыг шалгана. " : cls === "mid" ? "m…M завсарт — түүврийн төлөвлөгөөний c утгаас хамааран хэсэгчлэн зөвшөөрнө. " : "Эрүүл ахуйн шалгуурт нийцэж байна. ") +
      (P.incOK ? "" : "<b>Анхаар:</b> инкубацийн горим аргаас зөрсөн тул сэргээлт бага — үр дүн бодит бус. ") +
      `Хадгалалт ${nf(+P.store, 0)} °C-т ${nf(+P.days, 0)} хоног: ${+P.store > 8 ? "хөргөлтийн гинж тасарсан нөхцөл — өсөлт хурдан" : "хөргөлтийн горим баримталсан"}. Заагч бичил биетэн нь эмгэг төрүүлэгчийг шууд илэрхийлэхгүй, харин эрүүл ахуйн түвшин ба боловсруулалтын хангалтыг илтгэнэ.`);
    drawPanel();
  }

  const I = {
    title: "Хүнсний заагч бичил биетэн: дээж бэлтгэлээс шалгуурын дүгнэлт хүртэл",
    goal: "Хүнсний дээжийг <b>ISO 6887</b>-ийн дагуу 25 г + 225 мл харьцаагаар гомогенчилж шингэрүүлэх; <b>нийт аэроб тоо</b> (ISO 4833-1), <b>Enterobacteriaceae</b> (ISO 21528-2), <b>мөөгөнцөр ба хөгц</b> (ISO 21527-1)-ийг тоолох; хадгалалтын температур, хугацааны нөлөөг ажиглаж <b>m/M шалгуур</b>-аар дүгнэх.",
    kit: ["Нарийн жин, гомогенжүүлэгч (стомахер) ба ариун уут", "Буфержуулсан пептоны ус 225 мл", "PCA, VRBG, DRBC агар", "Инкубатор 25 °C, 30 °C, 37 °C", "Микротүүвэрлэгч, колони тоолуур", "Хөргөлтийн камер (хадгалалтын туршилт)"],
    theory: "<p><b>Дээж бэлтгэл (ISO 6887):</b> 25 г дээж + 225 мл буфержуулсан пептоны ус = 10⁻¹ шингэрэлт; 30 с гомогенчилнө. Цааш 1 мл + 9 мл аравтын цуврал.</p>" +
      "<p><b>Заагч бичил биетэн:</b> нийт аэроб тоо — ерөнхий эрүүл ахуй, түүхий эдийн шинэлэг байдал; Enterobacteriaceae — боловсруулалтын хангалт ба дахин бохирдол; мөөгөнцөр/хөгц — хуурай, хүчиллэг, их элсэн чихэртэй хүнсэнд.</p>" +
      "<p><b>Хадгалалтын өсөлт:</b> √-загвараар µ ∝ (T − T<sub>min</sub>)², a<sub>w</sub> нь дээд хязгаарыг тогтооно. Хөргөлтийн гинж тасрах (T &gt; 8 °C) нь логарифм өсөлтийг хэд дахин хурдасгана.</p>" +
      "<p><b>Гурван ангиллын төлөвлөгөө:</b> m — хүлээн зөвшөөрөх дээд, M — үл зөвшөөрөх хил, c — m…M завсарт зөвшөөрөгдөх дээжийн тоо, n — түүврийн нэгжийн тоо. Энд хэрэглэсэн m/M утгууд нь сургалтын зориулалттай (бодит шалгуурыг MNS ба холбогдох журмаас авна).</p>" +
      "<p><b>Арга зүйн чанар:</b> инкубацийн температур, хугацаа аргаас зөрвөл сэргээлт эрс буурч, үр дүн бодит бус болно. Сөрөг хяналт (шингэрүүлэгч) ба эерэг хяналтыг зэрэг тавина (ISO 7218).</p>",
    safety: "Түүхий мах, сүүтэй ажиллахдаа бээлий; ажлын гадаргууг арчилгааны дараа халдваргүйжүүлнэ. Гомогенжүүлэгчийн уут задарч аэрозоль үүсэхээс сэргийл. Шинжилгээний дараах бүх өсгөврийг 121 °C-т автоклавдаж устгана. Дээжийг шинжилгээ хүртэл 0–4 °C-т, хүйтэн гинж тасралтгүй хадгална.",
    steps: ["25 г дээжийг 225 мл пептоны усанд гомогенчилно (10⁻¹)", "Аравтын шингэрэлтийн цуврал бэлтгэнэ", "Үзүүлэлт бүрт тохирох агарт тарина", "Аргын дагуу (25/30/37 °C) инкубацлана", "Колони тоолж log CFU/г-г тооцно", "m/M шалгуураар дүгнэлт гаргана"],
    params: [
      { k: "food", n: "Хүнсний дээж", opts: Object.entries(FOOD).map(([k, f]) => [k, f.n]), v: "milk" },
      { k: "ind", n: "Үзүүлэлт", opts: Object.entries(IND).map(([k, i]) => [k, i.n]), v: "tpc" },
      { k: "store", n: "Хадгалалтын температур", u: "°C", min: 0, max: 30, step: 1, v: 4 },
      { k: "days", n: "Хадгалсан хугацаа", u: "хоног", min: 0, max: 14, step: 1, v: 0 },
      { k: "dil", n: "Тарих шингэрэлт 10⁻ⁿ", min: 1, max: 6, step: 1, v: 2 },
      { k: "incOK", n: "Инкубацийг аргын дагуу хийх", bool: true, v: true },
    ],
    actions: [{ k: "prep", n: "Дээж бэлтгэх (25 г + 225 мл)", pri: true, icon: "flask" }, { k: "plate", n: "Шингэрүүлж тарих", icon: "drop" },
      { k: "count", n: "Инкубацлаж тоолох", icon: "timer" }, { k: "judge", n: "Шалгуураар дүгнэх", icon: "check" }, { k: "new", n: "Шинэ дээж", icon: "shuffle" }],
    chart: { x: "Хадгалалтын хоног", y: "log₁₀ CFU/г", type: "line", series: [{ n: "Нийт аэроб", c: "#2563eb" }, { n: "Enterobacteriaceae", c: "#e11d48" }, { n: "Мөөгөнцөр, хөгц", c: "#16a34a" }] },
    cols: ["Дээж", "Үзүүлэлт", "Арга", "Хадгалалт", "Шингэрэлт", "Колони", "log CFU/г", "Дүгнэлт"],
    view: { pos: [0.2, 7.2, 11.4], target: [-0.2, 1.0, 0.2] },
    reset() { seed = newSeed(); prepared = false; counts = null; result0 = null; drawDishes(); drawPanel(); setChart(); X.result(null); },
    onParam(k) { if (k === "food" || k === "store" || k === "days") { counts = null; result0 = null; drawDishes(); } dirty = true; drawPanel(); setChart(); },
    onAction(k) {
      if (k === "prep") { prepared = true; bal.scr?.set(["25.00 г"]); X.step(0); X.note("25 г дээж + 225 мл пептоны ус — 10⁻¹ шингэрэлт"); }
      else if (k === "plate") { if (!prepared) { X.note("Эхлээд дээжээ бэлтгэ", true); return; } X.step(1); X.step(2); X.note("Үзүүлэлт бүрт тарилт хийлээ"); }
      else if (k === "count") {
        if (!prepared) { X.note("Эхлээд дээжээ бэлтгэ", true); return; }
        counts = {}; for (const kk of Object.keys(IND)) counts[kk] = plateCount(kk);
        drawDishes(); X.step(3);
      }
      else if (k === "judge") judge();
      else if (k === "new") { seed = newSeed(); prepared = false; counts = null; result0 = null; drawDishes(); X.result(null); }
      dirty = true; drawPanel(); setChart();
    },
    tick(dt) { if (dirty && g6(clamp(fin(dt), 0, 0.05))) { dirty = false; drawPanel(); } },
    read() {
      const I0 = ind(), k = pickKey(IND, P.ind, "tpc");
      return [["Дээж", food().n], ["Үзүүлэлт", I0.n], ["Арга", I0.iso],
        ["Хадгалалт", `${nf(+P.store, 0)} °C · ${nf(+P.days, 0)} хоног`],
        ["Загварын log CFU/г", nf(logAt(k), 2)],
        ["Тоологдсон колони", counts && counts[k] ? `${counts[k].c} (10⁻${counts[k].d})` : "—"],
        ["Шалгуур m / M", `${nf(I0.m, 1)} / ${nf(I0.M, 1)} log`], ["Дүгнэлт", result0 ? result0.msg.split(": ")[1] : "—"]];
    },
    busy: () => false,
    snap: () => ({ seed, prepared, counts: counts ? Object.fromEntries(Object.entries(counts).map(([k, v]) => [k, [v.c, v.d]])) : null }),
    load(s) {
      if (!s || typeof s !== "object") return;
      const ns = (+s.seed >>> 0) || seed; if (ns !== seed) { seed = ns; counts = null; result0 = null; }
      prepared = !!s.prepared;
      if (s.counts && typeof s.counts === "object") {
        const c2 = {};
        for (const k of Object.keys(IND)) { const v = s.counts[k]; if (!Array.isArray(v)) continue;
          const cc = clamp(fin(+v[0], 0) | 0, 0, 100000), d = clamp(fin(+v[1], 1) | 0, 1, 9);
          c2[k] = { c: cc, lg: logAt(k), d, lamb: 0, est: cc / (10 ** -d) }; }
        counts = Object.keys(c2).length ? c2 : null;
      } else counts = null;
      drawDishes(); drawPanel(); setChart(); dirty = true;
    },
    dispose() {},
  };
  drawDishes(); drawPanel(); setChart();
  return I;
};

/* ======================= mol — 16S рРНХ-ээр таних ======================= */
M.mol = (X) => {
  const P = X.p;
  // праймерын хос: [нэр, урьдчилсан дараалал (GC тооцоонд), ампликоны урт, бүс]
  const PRIM = {
    full: { n: "27F / 1492R — бүтэн 16S (V1–V9)", f: "AGAGTTTGATCMTGGCTCAG", r: "TACGGYTACCTTGTTACGACTT", bp: 1465, reg: "V1–V9", res: 1.0 },
    v34: { n: "341F / 805R — V3–V4 бүс", f: "CCTACGGGNGGCWGCAG", r: "GACTACHVGGGTATCTAATCC", bp: 464, reg: "V3–V4", res: 0.82 },
    v4: { n: "515F / 806R — V4 бүс", f: "GTGYCAGCMGCCGCGGTAA", r: "GGACTACNVGGGTWTCTAAT", bp: 291, reg: "V4", res: 0.68 },
  };
  // сургалтын, хоргүй лавлах омгууд: [нэр, сангийн хамгийн ойрын тохирол %, төрөл]
  const REF = [
    { n: "Bacillus subtilis (хөрсний сургалтын омог)", id: 99.6, g: "Bacillus" },
    { n: "Escherichia coli K-12 (сургалтын омог)", id: 99.8, g: "Escherichia" },
    { n: "Pseudomonas fluorescens (хоргүй хөрсний омог)", id: 99.1, g: "Pseudomonas" },
    { n: "Lactobacillus plantarum (исгэх өсгөвөр)", id: 98.9, g: "Lactiplantibacillus" },
    { n: "Micrococcus luteus (агаарын заагч)", id: 98.4, g: "Micrococcus" },
  ];
  let seed = 1, truth = 0, pcrDone = false, gelDone = false, seqDone = false, yieldC = 0, dirty = true;
  const g6 = gate(6);
  const prim = () => PRIM[pickKey(PRIM, P.prim, "v34")];
  const gcTm = (s) => { const gc = (s.match(/[GCSYKRVBHDNMW]/g) || []).length * 0.5 + (s.match(/[GC]/g) || []).length * 0.5; return 64.9 + 41 * (gc - 16.4) / s.length; };
  function tmPair() { const p = prim(); return (gcTm(p.f) + gcTm(p.r)) / 2; }
  function eff() {
    const Tm = tmPair(), Topt = Tm - 5, Ta = clamp(+P.Ta, 40, 72);
    const e = clamp(0.95 * Math.exp(-(((Ta - Topt) / 5.5) ** 2)), 0, 0.98);
    const nonspec = Ta < Topt - 6 ? clamp((Topt - 6 - Ta) / 10, 0, 1) : 0;
    const fail = Ta > Topt + 8;
    return { Tm, Topt, Ta, e: fail ? Math.min(e, 0.08) : e, nonspec, fail };
  }
  function amplify() {
    const E = eff(), p = prim(), n0 = clamp(+P.tmpl, 0.05, 50) * 1e5, cyc = clamp(Math.round(+P.cyc), 10, 45);
    let N = n0; const curve = [];
    for (let i = 1; i <= cyc; i++) { N = Math.min(1e12, N * (1 + E.e * clamp(1 - N / 1e12, 0, 1))); curve.push([i, N]); }
    const ngul = N / 1e12 * 60 * (p.bp / 1465);                            // нг/мкл — сургалтын хөрвүүлэлт
    return { N, curve, ngul, E, cyc };
  }

  /* ---- 3D ---- */
  const cyc3 = X.device({ w: 2.8, h: 1.7, d: 2.0, color: "#e2e8f0", label: "Термоциклер", labelY: 0.3, screen: { w: 1.5, h: 0.5, y: 1.2, bg: "#0b1220", fg: "#7dffb2", init: ["95 °C", "бэлэн"] } });
  X.add(cyc3.g, -3.0, 0, -0.6);
  const strip = X.rack(8, { gap: 0.32 }); X.add(strip.g, -3.0, 0, 1.6); X.tag(strip.g, "PCR-ийн 8 нүхтэй туузан хуруу шил");
  const ptubes = Array.from({ length: 8 }, (_, i) => { const v = X.vessel("tube", { r: 0.085, h: 0.5, color: "#bfdbfe", level: 0.5, op: 0.7 });
    X.add(v.g, -3.0 + strip.slots[i][0], 0.1, 1.6); return v; });
  const gelBox = (() => { const g = new T.Group();
    g.add(X.rbox(3.2, 0.5, 2.0, 0.06, "#1e293b", { r: 0.5 }));
    const cv = document.createElement("canvas"); cv.width = 768; cv.height = 480;
    const ctx = cv.getContext("2d"); const tex = new T.CanvasTexture(cv); tex.encoding = T.sRGBEncoding;
    const pl = new T.Mesh(new T.PlaneGeometry(3.0, 1.85), new T.MeshBasicMaterial({ map: tex, toneMapped: false }));
    pl.rotation.x = -Math.PI / 2; pl.position.y = 0.52; g.add(pl);
    return { g, cv, ctx, tex }; })();
  X.add(gelBox.g, 1.4, 0, 1.5); X.tag(gelBox.g, "Агарозын гель 1.2 % + UV транс-иллюминатор");
  const mon = X.monitor({ w: 4.8, h: 3.0 }); X.add(mon.g, 2.4, 0, -2.6); X.tag(mon.g, "Дарааллын сантай харьцуулалт");
  const pip = pipette(X, "#f97316"); X.add(pip, -1.3, 0.52, 2.2); pip.rotation.z = 0.18;

  function drawGel() {
    const c = gelBox.ctx, W = 768, H = 480, p = prim(), A = amplify();
    c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
    const yOf = (bp) => 60 + (Math.log10(3000) - Math.log10(clamp(bp, 50, 3000))) / (Math.log10(3000) - Math.log10(50)) * (H - 110);
    // шатлуур (ladder)
    const LAD = [3000, 2000, 1500, 1000, 700, 500, 400, 300, 200, 100];
    c.fillStyle = "#94a3b8";
    for (const bp of LAD) { const y = yOf(bp); c.fillRect(40, y - 3, 100, 6); txt(c, String(bp), 150, y, { f: F(14, 700), c: "#64748b" }); }
    txt(c, "Шатлуур", 40, 28, { f: F(15, 700), c: "#94a3b8" });
    const lanes = [["Дээж", gelDone && !A.E.fail], ["Сөрөг хяналт", false], ["Эерэг хяналт", gelDone]];
    lanes.forEach((ln, i) => {
      const x = 240 + i * 150;
      txt(c, ln[0], x, 28, { f: F(15, 700), c: "#94a3b8" });
      if (!ln[1]) return;
      const y = yOf(p.bp), inten = clamp(A.ngul / 60, 0.08, 1);
      c.fillStyle = `rgba(190,242,100,${0.35 + 0.6 * inten})`; c.fillRect(x, y - 6, 110, 12);
      if (i === 0 && A.E.nonspec > 0.15) { const y2 = yOf(p.bp * 0.45); c.fillStyle = `rgba(190,242,100,${0.2 + 0.4 * A.E.nonspec})`; c.fillRect(x, y2 - 4, 110, 8);
        const y3 = yOf(p.bp * 2.1); c.fillStyle = `rgba(190,242,100,${0.15 + 0.3 * A.E.nonspec})`; c.fillRect(x, y3 - 4, 110, 8); }
      if (i === 0 && A.cyc > 38) { c.fillStyle = "rgba(190,242,100,.12)"; c.fillRect(x, y, 110, H - y - 40); }
    });
    txt(c, `${p.reg} · ${p.bp} bp · ${nf(A.ngul, 1)} нг/мкл`, W - 20, H - 18, { f: F(16, 700), c: "#a3e635", a: "right" });
    gelBox.tex.needsUpdate = true;
  }
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H, p = prim(), A = amplify(), t = REF[truth];
    c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    txt(c, "16S рРНХ — САНГИЙН ХАЙЛТ", 26, 34, { f: F(23, 800), c: "#5eead4" });
    txt(c, `${p.reg} · ${p.bp} bp`, W - 26, 34, { f: F(18, 700), c: "#94a3b8", a: "right" });
    if (!seqDone) { fitTxt(c, "Дарааллыг уншаагүй — PCR → гель → дараалал", W / 2, H / 2, W - 80, { px: 22, a: "center", c: "#64748b" }); mon.refresh(); return; }
    const idRaw = t.id, pen = (1 - p.res) * 1.2 + (A.E.nonspec > 0.3 ? 0.8 : 0);
    const idv = clamp(idRaw - pen, 90, 100);
    const rows = REF.map((r, i) => ({ n: r.n, id: i === truth ? idv : clamp(idv - 1.5 - i * 0.9 - (i === truth ? 0 : 0.4), 85, 100) })).sort((a, b) => b.id - a.id);
    rows.slice(0, 5).forEach((r, i) => {
      const y = 76 + i * 44;
      fitTxt(c, `${i + 1}. ${r.n}`, 26, y, W - 220, { px: 18, w: i ? 600 : 800, c: i ? "#cbd5e1" : "#f8fafc" });
      c.fillStyle = "#1e293b"; rr(c, W - 190, y - 12, 150, 24, 5); c.fill();
      c.fillStyle = i ? "#475569" : "#22c55e"; rr(c, W - 190, y - 12, 150 * clamp((r.id - 90) / 10, 0.05, 1), 24, 5); c.fill();
      txt(c, nf(r.id, 2) + " %", W - 26, y, { f: F(17, 700), c: "#e2e8f0", a: "right" });
    });
    const sp = idv >= 98.7, gen = idv >= 95;
    const cc = sp ? "#4ade80" : gen ? "#fbbf24" : "#f87171";
    c.fillStyle = cc; rr(c, 26, H - 70, W - 52, 48, 8); c.globalAlpha = 0.16; c.fill(); c.globalAlpha = 1; c.strokeStyle = cc; c.lineWidth = 2; c.stroke();
    fitTxt(c, sp ? `Зүйлийн түвшинд: ${rows[0].n} (${nf(idv, 2)} % ≥ 98.7 %)` : gen ? `Төрлийн түвшинд: ${REF[truth].g} (95 ≤ ${nf(idv, 2)} % < 98.7 %)` : `Таних боломжгүй — ${nf(idv, 2)} % < 95 %`, W / 2, H - 46, W - 80, { px: 19, a: "center", c: cc });
    mon.refresh();
  }
  function setChart() {
    if (P.cv2 === "grad") {
      X.chartCfg({ x: "Залгах температур Ta, °C", y: "Гарц, нг/мкл", type: "line", xr: [44, 72], yr: [0, 70],
        series: [{ n: "Гарц", c: "#2563eb" }, { n: "Тодорхой бус бүтээгдэхүүн", c: "#e11d48" }, { n: "Одоогийн Ta", c: "#16a34a" }],
        lines: [{ x: Math.round(tmPair() - 5), n: "Tm − 5 °C", c: "#f59e0b" }] });
      const keep = P.Ta, A = [], B = [];
      for (let ta = 44; ta <= 72; ta += 0.5) { P.Ta = ta; const a = amplify(); A.push([ta, a.ngul]); B.push([ta, a.E.nonspec * 60]); }
      P.Ta = keep; const cu = amplify();
      X.plotSet(0, A); X.plotSet(1, B); X.plotSet(2, [[clamp(+P.Ta, 44, 72), cu.ngul]]);
    } else {
      X.chartCfg({ x: "Циклийн дугаар", y: "Ампликоны хуулбарын тоо", type: "line", logy: true, xr: [1, 45], yr: [1e4, 2e12],
        series: [{ n: "Хуримтлагдсан хуулбар", c: "#2563eb" }], lines: [{ y: 1e12, n: "Тэгшилтийн (plateau) түвшин", c: "#e11d48" }] });
      X.plotSet(0, amplify().curve);
    }
  }
  function runPCR() {
    const A = amplify();
    pcrDone = true; gelDone = false; seqDone = false; yieldC = A.ngul;
    cyc3.scr?.set([`${clamp(Math.round(+P.cyc), 10, 45)} цикл`, `Ta ${nf(+P.Ta, 1)} °C`]);
    ptubes.forEach((t, i) => t.setColor(A.E.fail ? "#bfdbfe" : "#a7f3d0", 0.75 - i * 0.02));
    X.step(1); dirty = true;
    if (A.E.fail) X.note("Залгах температур хэт өндөр — бүтээгдэхүүн үүссэнгүй", true);
    else if (A.E.nonspec > 0.3) X.note("Ta бага — тодорхой бус бүтээгдэхүүн гарч магадгүй", true);
    else X.note(`PCR дууслаа — гарц ойролцоогоор ${nf(A.ngul, 1)} нг/мкл`);
  }

  const I = {
    title: "16S рРНХ-ийн дарааллаар таних: праймер сонголт, залгах температур, ампликон ба ижил төстэй %",
    goal: "16S рРНХ-ийн <b>праймерын хосыг</b> (бүтэн 27F/1492R, V3–V4, V4) сонгож <b>Tm</b> ба тохиромжтой <b>залгах температурыг</b> тооцоолох; циклийн тоо, матрицын хэмжээнээс хамаарсан <b>гарц</b> ба тодорхой бус бүтээгдэхүүнийг гель дээр үнэлэх; дарааллыг лавлах сантай харьцуулж <b>ижил төстэй %</b>-иар зүйл (≥ 98.7 %) эсвэл төрлийн (≥ 95 %) түвшинд таних.",
    kit: ["Термоциклер, PCR туузан хуруу шил", "16S праймерууд: 27F/1492R, 341F/805R, 515F/806R", "ДНХ ялгах иж бүрдэл, Nanodrop", "Агарозын гель 1.2 %, ДНХ-ийн шатлуур, UV транс-иллюминатор", "Дарааллын үйлчилгээ ба лавлах сан (16S)", "Эерэг ба сөрөг хяналт"],
    theory: "<p><b>16S рРНХ ген</b> (~1 540 bp) нь хадгалагдмал ба хувьсамтгай (V1–V9) бүстэй — хувьсамтгай бүс нь таксоны ялгааг, хадгалагдмал бүс нь нийтлэг праймерын суурийг өгнө.</p>" +
      "<p><b>Tm (Уоллес/GC томьёо):</b> Tm = 64.9 + 41·(G + C − 16.4)/N. Залгах температурыг ойролцоогоор <b>Ta ≈ Tm − 5 °C</b> гэж авна. Ta бага бол тодорхой бус бүтээгдэхүүн (олон зурвас), өндөр бол бүтээгдэхүүн үүсэхгүй.</p>" +
      "<p><b>Өсгөлт:</b> N = N₀(1 + E)<sup>n</sup>; E — үр ашиг, n — циклийн тоо. 35–40 циклийн дараа урвалж барагдаж тэгшилтэд (plateau) хүрч, илүүдэл цикл нь тодорхой бус бүтээгдэхүүн, толбо (smear) үүсгэнэ.</p>" +
      "<p><b>Гель дэх шилжилт:</b> зурвасын байрлал log(bp)-тэй шугаман урвуу хамааралтай; шатлууртай харьцуулж ампликоны уртыг баталгаажуулна.</p>" +
      "<p><b>Таних босго (Yarza нар, 2014):</b> 16S-ийн ижил төстэй байдал ≥ 98.7 % — зүйлийн түвшин, ≥ 95 % — төрлийн түвшин. Богино бүс (V4) ялгах чадвар бага тул ихэвчлэн зөвхөн төрлийн түвшинд хүрнэ; бүтэн уртын дараалал нарийвчлал өндөр.</p>",
    safety: "UV транс-иллюминатортой ажиллахад нүүрний хамгаалалт, бээлий зайлшгүй. ДНХ будагч бодисыг зориулалтын хаягдлын саванд хийнэ (этидиум бромидын оронд аюул багатай будагч хэрэглэхийг зөвлөнө). Урвалжийг хөндлөнгийн бохирдлоос сэргийлж тусдаа бүсэд, шүүлттэй үзүүрээр ажиллана; сөрөг хяналт заавал тавина. Өсгөврийн ажлыг BSL-1 түвшний сургалтын омгоор хязгаарлана.",
    steps: ["Цэвэр өсгөврөөс геномын ДНХ ялгаж концентрацийг хэмжинэ", "Праймерын хосыг сонгож Tm ба Ta-г тооцоолно", "PCR ажиллуулна (циклийн тоо, матрицын хэмжээ)", "Гель электрофорезээр ампликоны уртыг шалгана", "Дарааллыг уншиж лавлах сантай харьцуулна", "Ижил төстэй %-иар таних түвшинг дүгнэнэ"],
    params: [
      { k: "samp", n: "Үл мэдэгдэх цэвэр өсгөвөр", min: 1, max: 5, step: 1, v: 1 },
      { k: "prim", n: "Праймерын хос", opts: Object.entries(PRIM).map(([k, p]) => [k, p.n]), v: "v34" },
      { k: "Ta", n: "Залгах температур Ta", u: "°C", min: 44, max: 72, step: 0.5, v: 55 },
      { k: "cyc", n: "Циклийн тоо", min: 10, max: 45, step: 1, v: 30 },
      { k: "tmpl", n: "Матриц ДНХ", u: "нг", min: 0.05, max: 50, step: 0.05, v: 5 },
      { k: "cv2", n: "График", opts: [["amp", "Өсгөлтийн муруй"], ["grad", "Ta градиент — гарц"]], v: "amp" },
    ],
    actions: [{ k: "pcr", n: "PCR ажиллуулах", pri: true, icon: "play" }, { k: "gel", n: "Гель электрофорез", icon: "board" },
      { k: "seq", n: "Дараалал унших ба сан хайх", icon: "search" }, { k: "opt", n: "Ta-г Tm − 5 болгох", icon: "zap" },
      { k: "rep", n: "Үр дүнг бүртгэх", icon: "check" }, { k: "new", n: "Шинэ үл мэдэгдэх", icon: "shuffle" }],
    chart: { x: "Циклийн дугаар", y: "Хуулбарын тоо", type: "line", logy: true, series: [{ n: "Хуулбар", c: "#2563eb" }] },
    cols: ["Дээж", "Праймер", "Ампликон, bp", "Tm, °C", "Ta, °C", "Цикл", "Гарц, нг/мкл", "Ижил төстэй %"],
    view: { pos: [0.2, 7.0, 11.0], target: [-0.2, 1.1, 0.0] },
    reset() { seed = newSeed(); truth = (rng(seed)() * REF.length) | 0; pcrDone = gelDone = seqDone = false; yieldC = 0; ptubes.forEach((t) => t.setColor("#bfdbfe", 0.7)); drawGel(); drawMon(); setChart(); X.result(null); },
    onParam(k) {
      if (k === "samp") { truth = (rng(seed ^ (clamp(Math.round(+P.samp), 1, 5) * 7919))() * REF.length) | 0; pcrDone = gelDone = seqDone = false; }
      dirty = true; setChart();
    },
    onAction(k) {
      if (k === "pcr") runPCR();
      else if (k === "gel") { if (!pcrDone) { X.note("Эхлээд PCR ажиллуул", true); return; } gelDone = true; X.step(3); drawGel();
        const A = amplify(); X.note(A.E.fail ? "Зурвас алга — Ta хэт өндөр" : A.E.nonspec > 0.3 ? "Нэмэлт зурвасууд — Ta-г нэмэгдүүл" : `Нэг тод зурвас ${prim().bp} bp`); }
      else if (k === "seq") { if (!gelDone) { X.note("Эхлээд гелээр шалга", true); return; } const A = amplify();
        if (A.E.fail) { X.note("Бүтээгдэхүүнгүй дээжийг дараалалд өгөх боломжгүй", true); return; }
        seqDone = true; X.step(4); }
      else if (k === "opt") { X.setParam("Ta", Math.round((tmPair() - 5) * 2) / 2); X.step(1); X.note(`Ta = Tm − 5 = ${nf(tmPair() - 5, 1)} °C`); }
      else if (k === "rep") {
        if (!seqDone) { X.note("Эхлээд дарааллыг унш", true); return; }
        const p = prim(), A = amplify(), t = REF[truth];
        const idv = clamp(t.id - ((1 - p.res) * 1.2 + (A.E.nonspec > 0.3 ? 0.8 : 0)), 90, 100);
        X.row([`№${clamp(Math.round(+P.samp), 1, 5)}`, p.n.split(" — ")[0], p.bp, nf(tmPair(), 1), nf(+P.Ta, 1), clamp(Math.round(+P.cyc), 10, 45), nf(A.ngul, 1), nf(idv, 2)]);
        X.step(5);
        const sp = idv >= 98.7, gen = idv >= 95;
        X.result(`<b>Таних (${p.reg}, ${p.bp} bp):</b> ижил төстэй байдал <b>${nf(idv, 2)} %</b> → ${sp ? `<b>зүйлийн түвшин</b> — ${t.n}` : gen ? `<b>төрлийн түвшин</b> — ${t.g} (зүйл тодорхойлоход бүтэн уртын дараалал эсвэл нэмэлт ген (rpoB, gyrB) хэрэгтэй)` : "таних боломжгүй — дарааллын чанар эсвэл бүсийн сонголтыг шалга"}. ` +
          `Tm = ${nf(tmPair(), 1)} °C, Ta = ${nf(+P.Ta, 1)} °C (зөвлөмж ${nf(tmPair() - 5, 1)} °C), үр ашиг E = ${nf(A.E.e, 2)}, ${clamp(Math.round(+P.cyc), 10, 45)} цикл → гарц ${nf(A.ngul, 1)} нг/мкл. ` +
          (A.cyc > 38 ? "38-аас дээш цикл нь тэгшилтийн дараах толбо (smear) үүсгэж дарааллын чанарыг бууруулна. " : "") +
          (p.res < 0.9 ? "Богино хувьсамтгай бүс нь ойр төрлүүдийг ялгахад хангалтгүй — энэ нь метагеномын судалгаанд нийтлэг хязгаарлалт. " : "Бүтэн уртын 16S нь хамгийн өндөр ялгах чадвартай. ") +
          "Үр дүнг биохимийн профилоор баталгаажуулна.");
      }
      else if (k === "new") { seed = newSeed(); truth = (rng(seed)() * REF.length) | 0; pcrDone = gelDone = seqDone = false; ptubes.forEach((t) => t.setColor("#bfdbfe", 0.7)); X.result(null); X.note("Шинэ үл мэдэгдэх өсгөвөр"); }
      dirty = true; setChart();
    },
    tick(dt) { if (dirty && g6(clamp(fin(dt), 0, 0.05))) { dirty = false; drawGel(); drawMon(); } },
    read() {
      const p = prim(), A = amplify();
      return [["Праймерын хос", p.n.split(" — ")[0]], ["Бүс / ампликон", `${p.reg} · ${p.bp} bp`],
        ["Tm (дундаж)", nf(tmPair(), 1), "°C"], ["Зөвлөмжит Ta", nf(tmPair() - 5, 1), "°C"],
        ["Үр ашиг E", nf(A.E.e, 2)], ["Гарц", pcrDone ? nf(yieldC, 1) : "—", "нг/мкл"],
        ["Шат", seqDone ? "дараалал уншсан" : gelDone ? "гель шалгасан" : pcrDone ? "PCR дууссан" : "эхлээгүй"]];
    },
    busy: () => false,
    snap: () => ({ seed, truth, pcr: pcrDone, gel: gelDone, seq: seqDone, y: yieldC }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = (+s.seed >>> 0) || seed;
      truth = iclamp(+s.truth, REF.length);
      pcrDone = !!s.pcr; gelDone = !!s.gel && pcrDone; seqDone = !!s.seq && gelDone;
      yieldC = clamp(fin(+s.y, 0), 0, 1e4);
      ptubes.forEach((t, i) => t.setColor(pcrDone ? "#a7f3d0" : "#bfdbfe", 0.75 - i * 0.02));
      drawGel(); drawMon(); setChart(); dirty = true;
    },
    dispose() {},
  };
  truth = (rng(seed)() * REF.length) | 0; drawGel(); drawMon(); setChart();
  return I;
};

/* ==TAIL== */

L.sim("mbio", (X, mode, sub) => (M[mode] || M.scope)(X, sub));
})();
