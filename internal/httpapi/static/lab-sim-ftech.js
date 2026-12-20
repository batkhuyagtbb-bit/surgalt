/* surgalt.mn — лабораторийн хөдөлгүүр «ftech»: хүнс үйлдвэрлэлийн технологи (ангилал foodtech) — 10 горим.
   dairy   — бяслагийн сүү: казеин/тосны харьцаанд стандартчилах (Пирсоны дөрвөлжин, масс баланс), саван пастержуулалт (LTLT, хүрэмний U·A
             халаалт–барилт–хөргөлт, бичигч термометрийн дугуй диаграм, ALP шалгуур ISO 11816-1, β-лактоглобулины денатурац), ренинээр бүлэгнүүлэх
             (Холтерын хууль, хатуулгийн муруй, зүсэх цонх), Ван Слайкийн гарц ба шар сүүний алдагдал
   meat    — махны pH₄₅/pHu-ээр PSE/RFN/DFD ангилал, олон зүүт тариур ба давсны уусмалын тооцоо (давс, NaNO₂), давсны тархалт (Фикийн FD), утаалгын
             камерын хөтөлбөр (хатаах–утаах–болгох), голын T ≥ 72 °C, жингийн алдагдал, гарц, бенз(а)пирен (ЕХ 835/2011)
   bake    — фаринограф (ICC 115/1): усны шингээлт 500 FU, хөгжих хугацаа, тогтвортой байдал, MTI; исгэлтийн CO₂ ба эзлэхүүн, хэт исэлт;
             жигнэлт: голын T (радиал FD + ууршилтын тавцан), хальсны өнгө (Майяр), жигнэлтийн алдагдал
   fruit   — бланшлах: шоо хэсгийн голын T (Bi-тэй цуваа шийд), пероксидазын хоёр фракцын инактивац, C аминдэмийн уусалт; шүүс шахах гарц
             (пектиназ, даралт); рефрактометр (ICUMSA T засвар), титрлэгдэх хүчил, Brix/хүчлийн харьцаа ба холих тооцоо (Codex STAN 247)
   ferm    — тараг/айраг/хоормог: Гомперцийн хүчил үүсгэлт, сүүний буферийн цэнэгийн тэнцвэрээр pH, °T (ISO/TS 11869), гель үүсэх, спирт ба
             мөөгөнцөр (айраг), бүлэх эрчим, хөрөнгө, Codex STAN 243 шалгуур
   dry     — нимгэн давхаргын хатаалт: GAB изотерм (Xe, aw), Фикийн 2-р хууль (масс солилцооны Bi-тэй цуваа шийд), Lewis/Page/Henderson–Pabis
             тохируулга, D_eff, C аминдэм, бор өнгө ΔE (aw-ийн хонх муруй), агшилт, дахин чийгшүүлэлт
   thermal — лаазлах: босоо автоклав, цилиндр лаазны 2D (r, z) дулаан дамжуулал / конвекц / хугарсан халалт, термопарын байрлал, хүйтэн цэг,
             F₀ (ерөнхий арга), Боллын fh, jh (хагас лог муруй) ба онолын fh, тиамин ба C₁₀₀, F₀ зорилтын барих хугацаа
   pack    — хальсны хаалт: олон давхаргын OTR/WVTR (цуваа эсэргүүцэл, Аррениус, RH), ASTM D3985 туршилтын шилжилтийн урсгал (хоцролтын хугацаа),
             MAP: толгойн хийн O₂/CO₂/N₂ динамик, CO₂ уусалт ба савлагаа агших, чийг шингээлт, хадгалах хугацааны шалгуур
   store   — хүйтэн агуулах: ASHRAE амьсгал ба дулаан (Fockens–Meffert), агаарын урсгалын дагуух T тархалт (48 тавиур), 7/8 хөргөх хугацаа,
             этилен ба CO₂, транспираци (VPD), хөргөлтийн ачааллын тэнцэл, хамт хадгалах нийцэл
   flow    — чацарганы шүүс өтгөрүүлэх шугам: процессын урсгал зураг, масс ба хуурай бодисын баланс, олон корпустай ууршуулагч / MVR-ийн
             эрчим хүч, хэмжилтийн тулгалт (жигнэсэн бага квадрат, χ² глобал тест, хэмжилтийн тестээр бүдүүлэг алдаа илрүүлэх)
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм (тоног төхөөрөмжийг масштабтай загвараар), тооцоо SI ба мэргэжлийн нэгжээр.
   Тоон коэффициентүүд — сургалтын утга. Кадр бүрд геометр, материал үүсгэхгүй; канвас ≤ 10 Гц; санамсаргүй тоо — зөвхөн seed-тэй
   mulberry32 (snap()/load()-д хадгална). */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, RG = 8.314;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : a >= 1 ? 2 : 3)); };
const num = (v, a, b, d) => { v = +v; return Number.isFinite(v) ? clamp(v, a, b) : d; };
const oneOf = (v, list, d) => list.includes(v) ? v : d;
const arrN = (a, n, w) => Array.isArray(a) ? a.slice(-n).filter((p) => Array.isArray(p) && p.length >= w).map((p) => p.slice(0, w).map((v) => fin(+v))) : [];
const r3 = (v) => Math.round(fin(v) * 1000) / 1000;
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0 });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; return m;
};
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
// seed-тэй санамсаргүй тоо (mulberry32) — хамтрагчид ижил өгөгдөл харна
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  return f;
}
const newSeed = () => (Math.random() * 2 ** 31) >>> 0;
const isLow = () => innerWidth < 760 || (navigator.deviceMemory || 8) < 4;
const psat = (t) => 610.94 * Math.exp(17.625 * t / (t + 243.04)); // ханасан уурын даралт, Па (Магнус–Алдучов)
const bisect = (f, a, b, n = 60) => { let fa = f(a); for (let i = 0; i < n; i++) { const m = (a + b) / 2, fm = f(m); if ((fm > 0) === (fa > 0)) { a = m; fa = fm; } else b = m; } return (a + b) / 2; };
// шугаман регресс y = a + b·x → {a, b, r2}
function lfit(xs, ys) {
  const n = Math.min(xs.length, ys.length); if (n < 2) return null; let sx = 0, sy = 0, sxx = 0, sxy = 0, syy = 0;
  for (let i = 0; i < n; i++) { sx += xs[i]; sy += ys[i]; sxx += xs[i] * xs[i]; sxy += xs[i] * ys[i]; syy += ys[i] * ys[i]; }
  const d = n * sxx - sx * sx; if (Math.abs(d) < 1e-15) return null; const b = (n * sxy - sx * sy) / d, a = (sy - b * sx) / n;
  const st = syy - sy * sy / n, se = st - b * (sxy - sx * sy / n); return { a, b, r2: st > 1e-15 ? 1 - se / st : 1 };
}
// хавтан: λ·tanλ = Bi тэгшитгэлийн эхний n язгуур (Bi → ∞ үед (2k+1)π/2)
function slabEig(Bi, n) { const out = []; for (let k = 0; k < n; k++) { const a = k * Math.PI + 1e-9, b = k * Math.PI + Math.PI / 2 - 1e-9; out.push(bisect((l) => l * Math.tan(l) - Bi, a, b, 50)); } return out; }

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function txt(c, s, x, y, o = {}) {
  s = String(s); let px = o.px || 18; const w = o.w || 700; c.font = F(px, w);
  if (o.mw) { while (px > 16 && c.measureText(s).width > o.mw) { px--; c.font = F(px, w); } if (c.measureText(s).width > o.mw) { while (s.length > 2 && c.measureText(s + "…").width > o.mw) s = s.slice(0, -1); s += "…"; } }
  c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y);
}
// HMI самбар: гарчиг + [нэр, утга, өнгө?] мөрүүд (текст ≥ 16 px, өргөнд багтаана)
function board(c, W, H, title, rows, o = {}) {
  c.fillStyle = o.bg || "#0b1220"; c.fillRect(0, 0, W, H); c.fillStyle = o.hd || "#1e40af"; c.fillRect(0, 0, W, 46);
  txt(c, title, 14, 24, { px: 24, w: 800, c: "#f8fafc", mw: W - 28 });
  const n = Math.max(1, rows.length), lh = (H - 56) / n, px = clamp(Math.floor(lh * 0.6), 16, 26);
  rows.forEach((r, i) => { const y = 54 + lh * (i + 0.5); if (i % 2) { c.fillStyle = "rgba(148,163,184,0.08)"; c.fillRect(0, y - lh / 2, W, lh); }
    txt(c, r[0], 14, y, { px, w: 600, c: "#94a3b8", mw: W * (o.split ?? 0.55) - 22 }); txt(c, r[1], W - 14, y, { px, w: 800, c: r[2] || "#7dffb2", a: "right", mw: W * (1 - (o.split ?? 0.55)) - 14 }); });
}

/* ---------- 3D туслах ---------- */
const _m4 = T ? new T.Matrix4() : null, _v = T ? new T.Vector3() : null, _q = T ? new T.Quaternion() : null, _s = T ? new T.Vector3() : null, _c = T ? new T.Color() : null, UPV = T ? new T.Vector3(0, 1, 0) : null;
function imesh(X, geo, mt, n, parent) { const m = new T.InstancedMesh(geo, mt, n); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; (parent || X.g).add(m); return m; }
function put(im, i, x, y, z, sx = 1, sy = 1, sz = 1, ry = 0) { _q.setFromAxisAngle(UPV, ry); _m4.compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz)); im.setMatrixAt(i, _m4); }
function hide(im, i) { _m4.makeScale(0, 0, 0); im.setMatrixAt(i, _m4); }
// өнгөний шатлал: pal(X, ["#..",…]) → (t ∈ [0,1]) → THREE.Color (дахин ашиглагдана — хуулахгүй бол бүү өөрчил)
function pal(X, stops, n = 48) {
  const cs = stops.map((h) => X.col(h)), out = [];
  for (let i = 0; i < n; i++) { const t = i / (n - 1) * (cs.length - 1), k = Math.min(cs.length - 2, Math.floor(t)); out.push(cs[k].clone().lerp(cs[k + 1], t - k)); }
  return (t) => out[clamp(Math.round(fin(t) * (n - 1)), 0, n - 1)];
}
const HEAT = ["#1e3a8a", "#0ea5e9", "#22c55e", "#facc15", "#ef4444"];
// хөлтэй дэлгэц (X.screen): {g, scr}
function stand(X, w, h, y0, px = 640) {
  const g = new T.Group(), scr = X.screen(w, h, { px, bg: "#0b1220" });
  const back = X.rbox(w + 0.16, h + 0.16, 0.08, 0.03, "#1f2937", { r: 0.5 }); back.position.set(0, y0 - 0.08, -0.05); g.add(back);
  scr.mesh.position.set(0, y0 + h / 2, 0); g.add(scr.mesh);
  if (y0 > 0.05) { const leg = X.cyl(0.05, 0.06, y0, "#475569", { m: 0.5 }); leg.position.z = -0.06; g.add(leg); const ft = X.box(Math.min(1.2, w * 0.5), 0.04, 0.5, "#334155"); ft.position.z = -0.06; g.add(ft); }
  return { g, scr };
}
// урсгалын цэгүүд: polyline-ийн дагуу хөдлөх n бөмбөлөг; step(dt, хурд), set(0..1) — харагдах хэсэг
function dots(X, pts, n, hex, r = 0.05) {
  const im = imesh(X, new T.SphereGeometry(r, 8, 6), own(X, hex, { r: 0.3, e: hex, ei: 0.35 }), n), cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]));
  const Lt = cum[cum.length - 1] || 1; let ph = 0, on = 0;
  const D = { im, set(v) { on = clamp(fin(v), 0, 1); }, step(dt, v = 1) {
    ph = (ph + dt * v / Lt) % 1;
    for (let k = 0; k < n; k++) { if (k >= n * on) { hide(im, k); continue; } const s = ((k / n + ph) % 1) * Lt; let i = 1; while (i < cum.length - 1 && cum[i] < s) i++;
      const f = clamp((s - cum[i - 1]) / Math.max(1e-6, cum[i] - cum[i - 1]), 0, 1), a = pts[i - 1], b = pts[i]; put(im, k, lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f)); }
    im.instanceMatrix.needsUpdate = true; } };
  D.step(0); return D;
}
const SS = { m: 0.75, r: 0.3 }; // зэвэрдэггүй ган

const M = {};

/* ======================= dairy — бяслагийн сүү: стандартчилал, саван пастержуулалт, бүлэгнүүлэлт, гарц ======================= */
M.dairy = (X) => {
  const P = X.p;
  // [нэр, казеин/тосны зорилт C/F, бяслагийн чийг W, %]
  const CH = { gouda: ["Гауда төрлийн (хагас хатуу)", 0.70, 42], ched: ["Чеддар төрлийн (хатуу)", 0.68, 37], mozz: ["Моцарелла (бага тостой)", 0.95, 50] };
  const FS = 0.05, FC = 40, CP = 3.93, TWC = 8, GLO = 30, GHI = 50;
  let seed = 1, raw = null, st = null, ph = 0, run = false, sub = "heat", tm = 0, Tm = 5, Tw = 8, hd = 0, h63 = 0, h72 = 0, maxT = 0, dn = 0, Q = 0, lastH = -1;
  let tc = 0, G = 0, tf = 0, cg = null, cutG = 0, res = null, hist = [], gh = [], fillV = 0, cutA = 1, dirty = true;
  const ch = () => CH[P.chz] || CH.gouda, gt = gate(8);

  /* ---- 3D ---- */
  X.tag(X.add(X.cyl(0.95, 0.95, 3.3, "#cfd6de", SS), -6.4, 0, -1.3), "Түүхий сүүний сав (≤ 6 °C) — дээж авах хавхлагатай");
  X.add(X.cyl(0.95, 0.45, 0.35, "#cfd6de", SS), -6.4, 3.3, -1.3);
  X.tag(X.add(X.cyl(0.55, 0.55, 2.1, "#dfe5ec", SS), -4.7, 0, -2.2), "Тосгүй сүү (0.05 %) ба цөцгий (40 %) — сепараторын гаралт");
  const VW = 4.6, VD = 1.8, VY = 1.05, VH = 1.25, VX = -0.9, VZ = -0.3;
  const vat = new T.Group(); X.add(vat, VX, 0, VZ);
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { const l = X.cyl(0.07, 0.07, VY, "#9aa5b1", SS); l.position.set(a * (VW / 2 - 0.2), 0, b * (VD / 2 - 0.1)); vat.add(l); });
  const shell = own(X, "#c3cbd4", { m: 0.7, r: 0.32 });
  for (const [w, h, d, x, y, z] of [[VW + 0.36, 0.12, VD + 0.36, 0, -0.08, 0], [VW + 0.36, VH, 0.18, 0, 0, -(VD / 2 + 0.09)], [VW + 0.36, VH, 0.18, 0, 0, VD / 2 + 0.09], [0.18, VH, VD, -(VW / 2 + 0.09), 0, 0], [0.18, VH, VD, VW / 2 + 0.09, 0, 0]]) {
    const b = X.box(w, h, d, shell); b.position.set(x, VY + y, z); vat.add(b); X.tag(b, "Бяслагийн ванн — хоёр давхар ханатай хүрэм (халуун ба хүйтэн ус)"); }
  const milkM = own(X, "#fbf8ef", { r: 0.4 }), milk = X.box(VW, 1, VD, milkM); milk.position.y = VY; milk.scale.y = 0.001; vat.add(milk);
  const curd = imesh(X, new T.BoxGeometry(0.34, 0.24, 0.34), own(X, "#f3e8c0", { r: 0.55 }), 40, vat); for (let i = 0; i < 40; i++) hide(curd, i);
  const harp = new T.Group(); vat.add(harp); harp.position.set(-VW / 2 + 0.3, VY, 0);
  const hm = own(X, "#e5e7eb", SS), fr = X.box(0.08, 1.7, VD - 0.1, hm); harp.add(fr); X.tag(fr, "Зүсэгч ба хутгагч хүрээ («ятга»)");
  for (let i = 0; i < 6; i++) { const w = X.box(0.025, 1.15, 0.025, hm); w.position.set(0.05, 0.05, -VD / 2 + 0.25 + i * (VD - 0.5) / 5); harp.add(w); }
  X.tag(X.add(X.cyl(0.035, 0.035, 1.5, "#94a3b8", SS), VX + VW / 2 - 0.35, VY + 0.25, VZ - VD / 2 + 0.25), "Ваннын Pt100 термометр — бичигч термометрт холбогдсон");
  X.add(X.tube([[VX + VW / 2 + 0.2, 0.55, VZ - 0.4], [2.6, 0.55, VZ - 0.4], [2.6, 0.3, -3.0]], 0.06, "#dc2626"));
  X.add(X.tube([[VX + VW / 2 + 0.2, 0.35, VZ + 0.4], [2.9, 0.35, VZ + 0.4], [2.9, 0.15, -3.0]], 0.06, "#2563eb"));
  const fp = [[-6.4, 0.45, -0.3], [-3.7, 0.45, -0.3], [-3.5, 2.6, -0.3], [-3.0, 2.6, -0.3]];
  X.add(X.tube(fp, 0.07, "#cbd5e1", { seg: 40 })); const flow = dots(X, fp, 16, "#fffbeb", 0.055);
  const rec = new T.Group(); X.add(rec, 3.6, 0, -1.9); rec.add(X.rbox(1.9, 2.2, 0.45, 0.08, "#334155", { r: 0.5 }));
  const [rcv, rcx] = canvas(512, 512), rtex = ctex(rcv);
  const disc = new T.Mesh(new T.CircleGeometry(0.8, 48), new T.MeshBasicMaterial({ map: rtex, toneMapped: false })); disc.position.set(0, 1.12, 0.235); rec.add(disc);
  X.tag(disc, "Бичигч термометрийн дугуй диаграм — пастержуулалтын баримт (CCP)");
  const hmi = stand(X, 3.0, 2.0, 0.3, 720); X.add(hmi.g, 6.0, 0, 0.4, -0.5);
  const whey = X.vessel("beaker", { r: 0.55, h: 1.1, color: "#e9f1c9", level: 0, op: 0.75 }); X.add(whey.g, -3.9, 0, 2.2); X.tag(whey.glass, "Шар сүүний дээж — тос ба уураг алдагдал");
  const wheelM = own(X, "#f2c94c", { r: 0.5 }), wheels = [];
  for (let i = 0; i < 4; i++) { const x = 1.6 + i * 1.05; X.tag(X.add(X.cyl(0.46, 0.46, 0.55, "#e2e8f0", { op: 0.55, r: 0.3 }), x, 0, 2.3), "Бяслагийн хэвэнд шахах"); const w = X.add(X.cyl(0.4, 0.4, 0.45, wheelM), x, 0.02, 2.3); w.scale.setScalar(0.001); wheels.push(w); }
  const lbT = X.label("", [VX, 3.0, VZ]);

  /* ---- загвар ---- */
  function genRaw() { const r = rng(seed); raw = { F: 3.45 + r() * 0.95, Pr: 3.05 + r() * 0.45, T0: 4 + r() * 2 }; raw.C = raw.Pr * (0.765 + r() * 0.03); raw.L = 4.6 + r() * 0.3; }
  // Пирсоны дөрвөлжин: F_t = C/(C/F); нэмэх урсгал — тосгүй сүү (0.05 %) эсвэл цөцгий (40 %); цөцгий салгах хувилбар
  function standardize() {
    const m = +P.mass, Ft = raw.C / ch()[1], Fx = Ft < raw.F ? FS : FC, a = Math.abs(Ft - Fx), b = Math.abs(raw.F - Ft);
    const Cs = raw.C * (100 - FS) / (100 - raw.F), Cc = raw.C * (100 - FC) / (100 - raw.F); let add = 0, rem = 0, mm, mF, mC;
    if (Ft < raw.F && P.smeth === "cream") { rem = m * (raw.F - Ft) / (FC - Ft); mm = m - rem; mF = (m * raw.F - rem * FC) / mm; mC = (m * raw.C - rem * Cc) / mm; }
    else { add = a > 1e-9 ? m * b / a : 0; mm = m + add; mF = (m * raw.F + add * Fx) / mm; mC = (m * raw.C + add * (Fx === FS ? Cs : Cc)) / mm; }
    st = { Ft, Fx, a, b, add, rem, m: mm, F: mF, C: mC, cf: mC / mF };
  }
  const UA = () => 1.0 * 3.0 * Math.pow(st.m / 1000, 2 / 3); // кВт/К: U ≈ 1.0 кВт/(м²·К), A ≈ 3·(m/1000)^(2/3) м²
  function stepPast(h) {
    if (sub === "heat" && (Tm >= +P.tp - 0.05 || tm > 240)) sub = "hold";
    if (sub === "hold" && hd >= +P.th) sub = "cool";
    Tw = sub === "heat" ? +P.tw : sub === "hold" ? clamp(+P.tp + 30 * (+P.tp + 0.3 - Tm), Tm, +P.tw) : TWC;
    const q = UA() * (Tw - Tm); Tm += q * 60 * h / (st.m * CP); if (q > 0) Q += q * 60 * h / 1000; tm += h;
    if (sub === "hold") hd += h; if (Tm >= 63) h63 += h; if (Tm >= 72) h72 += h; maxT = Math.max(maxT, Tm);
    const k = 3e-4 * Math.exp(-265000 / RG * (1 / (Tm + 273.15) - 1 / 348.15)); dn += (1 - dn) * (1 - Math.exp(-k * 60 * h)); // β-lg, 1-р эрэмбэ (сургалтын)
    if (tm - lastH >= 0.5) { lastH = tm; hist.push([r3(tm), r3(Tm), r3(Tw)]); if (hist.length > 400) hist.shift(); if (P.cv === "temp") { X.plot(0, tm, Tm); X.plot(1, tm, Tw); } dirty = true; }
    if (sub === "cool" && Tm <= +P.tr + 0.05) { run = false; ph = 4; X.step(2); const ok = alp();
      X.row(["Пастержуулалт", nf(st.F, 2), nf(st.C, 2), nf(st.cf, 2), nf(st.m, 0), `≥63 °C: ${nf(h63, 1)} мин, max ${nf(maxT, 1)} °C, ALP ${ok ? "сөрөг" : "ЭЕРЭГ"}, β-lg ${nf(dn * 100, 1)} %, Q ${nf(Q, 0)} МЖ`]);
      X.note(ok ? "Пастержуулалт дууслаа — ALP сөрөг" : "ALP эерэг — пастержуулалт хангалтгүй (≥ 63 °C-д 30 мин)", !ok); }
  }
  const alp = () => h63 >= 30 - 1e-6 || h72 >= 0.25; // LTLT 63 °C/30 мин эсвэл HTST 72 °C/15 с-тэй дүйцэх
  function coagPar() { const E = +P.ren, Tc = +P.tr, Ca = +P.ca;
    tf = 420 / E * Math.exp(-0.085 * (Tc - 32)) * (1.24 / (1 + 0.012 * Ca)) * (1 + 4 * dn) + 0.5; // Холтер: t_f = k/E + c
    cg = { Ginf: Math.max(5, 62 * Math.pow(st.C / 2.6, 2) * (1 - 1.6 * dn) * (1 + 0.004 * (Ca - 20))), kg: 0.045 * Math.pow(E / 35, 0.6) * Math.exp(0.05 * (Tc - 32)) }; }
  const Gat = (t) => t <= tf ? 0 : cg.Ginf * (1 - Math.exp(-cg.kg * (t - tf)));
  function stepCoag(h) {
    tc += h; G = Gat(tc);
    if (gh.length === 0 || tc - gh[gh.length - 1][0] >= 0.5) { gh.push([r3(tc), r3(G)]); if (gh.length > 400) gh.shift(); if (P.cv === "coag") X.plot(0, tc, G); dirty = true; }
    if (tc > Math.max(6 * tf, 90)) { run = false; X.note("Бүлэн хэт удаан байлаа — зүсэх хугацаа хэтэрсэн", true); }
  }
  function yieldCalc() {
    const W0 = ch()[2], r = rng(seed ^ 0x77), soft = Math.max(0, (GLO - cutG) / GLO), hard = Math.max(0, cutG - GHI);
    const FR = 0.93 - 0.12 * soft - Math.max(0, dn - 0.1) * 0.1, CR = 0.962 - 0.05 * soft, W = W0 + 0.09 * hard + 1.5 * dn + (r() - 0.5) * 0.8;
    const yT = (0.93 * st.F + st.C - 0.1) * 1.09 / (1 - W0 / 100), yA = (FR * st.F + CR * st.C - 0.1) * 1.09 / (1 - W / 100), yAd = yA * (1 - W / 100) / (1 - W0 / 100);
    const cheese = yA / 100 * st.m, wm = st.m - cheese; res = { FR, CR, W, yT, yA, yAd, eff: yAd / yT * 100, cheese, wm, wf: st.F * (1 - FR) * st.m / wm };
  }

  /* ---- дэлгэц, график ---- */
  function drawRec() {
    const c = rcx, cx = 256, cy = 256, R0 = 50, R1 = 244; c.fillStyle = "#fffdf5"; c.fillRect(0, 0, 512, 512); c.lineWidth = 1.5; c.strokeStyle = "#cbd5e1";
    for (let t = 0; t <= 100; t += 10) { c.beginPath(); c.arc(cx, cy, R0 + (R1 - R0) * t / 100, 0, TAU); c.stroke(); }
    for (let k = 0; k < 12; k++) { const a = k / 12 * TAU - Math.PI / 2; c.beginPath(); c.moveTo(cx + Math.cos(a) * R0, cy + Math.sin(a) * R0); c.lineTo(cx + Math.cos(a) * R1, cy + Math.sin(a) * R1); c.stroke(); }
    c.strokeStyle = "#f59e0b"; c.setLineDash([8, 6]); c.lineWidth = 3; c.beginPath(); c.arc(cx, cy, R0 + (R1 - R0) * 0.63, 0, TAU); c.stroke(); c.setLineDash([]);
    c.strokeStyle = "#b91c1c"; c.lineWidth = 4; c.beginPath();
    hist.forEach(([t, Tv], i) => { const a = (t % 120) / 120 * TAU - Math.PI / 2, r = R0 + (R1 - R0) * clamp(Tv, 0, 100) / 100; i ? c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r) : c.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); }); c.stroke();
    txt(c, "0–100 °C", cx, cy - 12, { px: 20, a: "center", c: "#334155" }); txt(c, "120 мин", cx, cy + 14, { px: 18, a: "center", c: "#64748b" }); rtex.needsUpdate = true;
  }
  function drawHMI() {
    const rows = [];
    rows.push(["Түүхий сүү: тос / казеин", raw && ph >= 1 ? `${nf(raw.F, 2)} / ${nf(raw.C, 2)} %` : "шинжлээгүй", ph >= 1 ? null : "#fbbf24"]);
    rows.push(["C/F зорилт → F_t", st ? `${nf(ch()[1], 2)} → ${nf(st.Ft, 2)} %` : nf(ch()[1], 2)]);
    if (st) rows.push(["Пирсон: сүү : " + (st.rem ? "цөцгий салгах" : st.Fx === FS ? "тосгүй" : "цөцгий"), st.rem ? `−${nf(st.rem, 1)} кг` : `${nf(st.a, 2)} : ${nf(st.b, 2)} (+${nf(st.add, 1)} кг)`]);
    rows.push(["Ванн: масс / C/F", st ? `${nf(st.m, 0)} кг / ${nf(st.cf, 3)}` : "—"]);
    rows.push(["Сүү / хүрэм, °C", `${nf(Tm, 1)} / ${nf(Tw, 1)}`, Tm >= 63 ? "#fca5a5" : null]);
    rows.push(["≥ 63 °C барьсан / β-lg", `${nf(h63, 1)} мин / ${nf(dn * 100, 1)} %`, h63 >= 30 ? "#7dffb2" : "#fbbf24"]);
    rows.push(["Ренин: t_f / G", ph >= 5 ? `${nf(tf, 1)} мин / ${nf(G, 1)} Па` : "—", G >= GLO && G <= GHI ? "#7dffb2" : null]);
    if (res) rows.push(["Гарц: бодит / онол", `${nf(res.yAd, 2)} / ${nf(res.yT, 2)} кг`, res.eff > 97 ? "#7dffb2" : "#fbbf24"]);
    hmi.scr.set((c, W, H) => board(c, W, H, `Бяслагийн ванн · ${ch()[0]}`, rows, { split: 0.52 }));
    lbT.set(ph >= 3 ? `${nf(Tm, 1)} °C` + (ph === 5 ? ` · G ${nf(G, 0)} Па` : "") : ""); lbT.show(ph >= 3);
  }
  function bars() { X.bars(res ? [["Онол (Ван Слайк)", +nf(res.yT, 2), "#94a3b8"], ["Бодит (W засвар)", +nf(res.yAd, 2), "#16a34a"], ["Бодит", +nf(res.yA, 2), "#f59e0b"], ["Шар сүүний тос×10", +nf(res.wf * 10, 2), "#e11d48"]] : []); }
  function setChart() {
    X.bars(null);
    if (P.cv === "coag") { X.chartCfg({ x: "Ренин нэмснээс хойш, мин", y: "Бүлэнгийн хатуулаг G, Па", type: "line", series: [{ n: "G(t)", c: "#7c3aed" }], lines: [{ y: GLO, n: "зүсэх цонх", c: "#16a34a" }, { y: GHI, c: "#16a34a" }] }); X.plotSet(0, gh); }
    else if (P.cv === "yield") { X.chartCfg({ x: "Үзүүлэлт", y: "кг / 100 кг сүү", type: "line", series: [], lines: [] }); bars(); }
    else { X.chartCfg({ x: "Хугацаа, мин", y: "Температур, °C", type: "line", series: [{ n: "Сүү", c: "#e11d48" }, { n: "Хүрэмний ус", c: "#2563eb" }], lines: [{ y: 63, n: "63 °C", c: "#f59e0b" }] });
      X.plotSet(0, hist.map((p) => [p[0], p[1]])); X.plotSet(1, hist.map((p) => [p[0], p[2]])); }
  }
  function visuals() {
    const lv = st ? VH * 0.85 * clamp(st.m / 3300, 0.05, 1) : 0; fillV = lv; milk.scale.y = Math.max(0.001, lv);
    milkM.color.copy(X.col(ph >= 6 ? "#e9f1c9" : ph === 5 && G > 5 ? "#f3ecd2" : "#fbf8ef"));
    for (let i = 0; i < 40; i++) { if (ph < 6 || !st) { hide(curd, i); continue; } put(curd, i, -VW / 2 + 0.35 + (i % 10) * 0.43, VY + lv * 0.55, -VD / 2 + 0.3 + ((i / 10) | 0) * 0.4); }
    curd.instanceMatrix.needsUpdate = true; whey.setLevel(ph >= 6 ? 0.7 : 0);
    wheels.forEach((w) => w.scale.setScalar(ph >= 6 ? 1 : 0.001)); dirty = true;
  }
  function clearAll() { ph = 0; run = false; sub = "heat"; tm = 0; Tm = raw ? raw.T0 : 5; Tw = TWC; hd = 0; h63 = h72 = maxT = dn = Q = 0; lastH = -1; tc = G = tf = cutG = 0; cg = null; st = null; res = null; hist = []; gh = []; cutA = 1; }

  const I = {
    title: "Бяслагийн сүүг стандартчилах, саван пастержуулалт, ренинээр бүлэгнүүлэх ба Ван Слайкийн гарц",
    goal: "Түүхий сүүний тос, казеиныг тодорхойлж бяслагийн төрлийн <b>казеин/тосны харьцаанд (C/F)</b> Пирсоны дөрвөлжингөөр стандартчилах; хүрэмтэй ваннд <b>LTLT (63 °C, 30 мин)</b> пастержуулалтыг бичигч термометрээр баримтжуулж ALP шалгуурыг хангах; ренин, CaCl₂, температураар <b>бүлэгнэх хугацаа (t_f)</b> ба хатуулгийг хянаж зөв мөчид зүсэх; бодит гарцыг <b>Ван Слайкийн</b> онолын гарцтай харьцуулж шар сүүний алдагдлыг үнэлэх.",
    kit: ["Түүхий сүүний сав, сепаратор (тосгүй сүү 0.05 %, цөцгий 40 %)", "Сүүний шинжлүүр (MIR, ISO 9622) — тос, уураг, казеин", "Хүрэмтэй бяслагийн ванн, хутгагч ба зүсэгч «ятга»", "Pt100 термометр, бичигч термометр (дугуй диаграм)", "Ренин (IMCU/л), CaCl₂, хэв ба шахуурга", "Шар сүүний дээжийн сав"],
    theory: "<p><b>Стандартчилал:</b> бяслагийн найрлагыг тогтворжуулахын тулд C/F-г тогтооно (Гауда ≈ 0.70). Зорилтот тос F<sub>t</sub> = C/(C/F). <b>Пирсоны дөрвөлжин:</b> түүхий сүү : нэмэх урсгал = |F<sub>t</sub> − F<sub>x</sub>| : |F − F<sub>t</sub>|; масс баланс m·F + s·F<sub>x</sub> = (m + s)·F<sub>t</sub>. Тосгүй сүүний сийвэн дэх казеин өндөр тул бодит C/F зорилтоос бага зэрэг ялгарна.</p>" +
      "<p><b>Саван пастержуулалт:</b> m·c<sub>p</sub>·dT/dt = U·A·(T<sub>w</sub> − T); халаах хугацаа t = (m·c<sub>p</sub>/UA)·ln[(T<sub>w</sub> − T<sub>0</sub>)/(T<sub>w</sub> − T)]. LTLT — ≥ 63 °C-д ≥ 30 мин (эсвэл 72 °C/15 с); үр дүнг шүлтлэг фосфатазын (ALP) сорилоор шалгана (ISO 11816-1, сургалтын шалгуур). Хэт халаавал β-лактоглобулин денатурацад орж (k = k₀·e<sup>−E/RT</sup>, E ≈ 265 кЖ/моль) казеины мицелд наалдаж бүлэгнэлтийг удаашруулна.</p>" +
      "<p><b>Бүлэгнүүлэлт:</b> Холтерын хууль t<sub>f</sub> = k/E + c (E — рениний идэвх); CaCl₂ ба температур t<sub>f</sub>-г богиносгоно. Хатуулаг G(t) = G<sub>∞</sub>·[1 − e<sup>−k(t − t<sub>f</sub>)</sup>]; зүсэх цонх ≈ 30–50 Па (≈ 2.5–3.5·t<sub>f</sub>). Зөөлөн зүсвэл тос, казеины жижиг хэсэг шар сүүнд алдагдана; хатуу зүсвэл чийг ихсэнэ.</p>" +
      "<p><b>Ван Слайкийн гарц:</b> Y = (0.93·F + C − 0.1)·1.09 / (1 − W) кг/100 кг; бодит гарцыг зорилтот чийгт шилжүүлж (Y·(1 − W)/(1 − W₀)) харьцуулна. Тоон коэффициентүүд — сургалтын утга.</p>",
    safety: "Халуун ус, уурын хоолой ба ваннын хананд хүрэхгүй; хутгагч ажиллаж байхад гараа ваннд хийхгүй (түгжээ); CaCl₂, ренинийг бээлийтэй хэмжинэ; CIP-ийн шүлт, хүчил (NaOH, HNO₃) — нүдний хамгаалалт; шал нойтон — гулсахаас болгоомжил; түүхий сүүг ≤ 6 °C-д хадгална.",
    steps: ["Түүхий сүүний тос, уураг, казеиныг шинжилнэ", "C/F зорилтоор Пирсоны дөрвөлжин ба масс балансаар стандартчилна", "Ваннд LTLT пастержуулалт хийж бичигч термометрээр баримтжуулна", "Бүлэгнүүлэх температурт хөргөж CaCl₂, ренин нэмнэ", "Хатуулгийг ажиглаж зүсэх цонхонд зүснэ", "Бодит гарцыг Ван Слайкийн онолтой харьцуулж шар сүүний алдагдлыг дүгнэнэ"],
    params: [
      { k: "chz", n: "Бяслагийн төрөл", opts: Object.keys(CH).map((k) => [k, CH[k][0]]), v: "gouda" },
      { k: "mass", n: "Түүхий сүүний масс", u: "кг", min: 300, max: 3000, step: 50, v: 1000 },
      { k: "smeth", n: "Тосыг бууруулах арга", opts: [["skim", "Тосгүй сүү нэмэх"], ["cream", "Цөцгий салгах (сепаратор)"]], v: "skim" },
      { k: "tp", n: "Пастержуулах температур", u: "°C", min: 60, max: 75, step: 0.5, v: 63.5 },
      { k: "th", n: "Барих хугацаа", u: "мин", min: 5, max: 40, step: 1, v: 30 },
      { k: "tw", n: "Хүрэмний халуун ус", u: "°C", min: 70, max: 92, step: 1, v: 82 },
      { k: "tr", n: "Бүлэгнүүлэх температур", u: "°C", min: 28, max: 40, step: 0.5, v: 32 },
      { k: "ren", n: "Рениний идэвх", u: "IMCU/л", min: 15, max: 70, step: 1, v: 35 },
      { k: "ca", n: "CaCl₂", u: "г/100 кг", min: 0, max: 40, step: 1, v: 20 },
      { k: "spd", n: "Хугацааны хурд", u: "мин/с", min: 1, max: 20, step: 1, v: 5 },
      { k: "cv", n: "График", opts: [["temp", "Пастержуулалтын T(t)"], ["coag", "Бүлэнгийн хатуулаг G(t)"], ["yield", "Гарцын харьцуулалт"]], v: "temp" },
    ],
    actions: [{ k: "anl", n: "Түүхий сүү шинжлэх", icon: "search" }, { k: "std", n: "Стандартчилах (Пирсон)", icon: "drop" }, { k: "past", n: "Пастержуулалт эхлүүлэх", pri: true, icon: "fire" },
      { k: "ren", n: "CaCl₂ ба ренин нэмэх", icon: "flask" }, { k: "skip", n: "Үе шатыг хурдан гүйлгэх", icon: "timer" }, { k: "cut", n: "Бүлэнг зүсэх, шахах", icon: "check" }],
    chart: { x: "Хугацаа, мин", y: "Температур, °C", type: "line", series: [{ n: "Сүү" }, { n: "Хүрэмний ус" }] },
    cols: ["Алхам", "Тос, %", "Казеин, %", "C/F", "Масс, кг", "Тэмдэглэл"],
    view: { pos: [0.4, 8.2, 13.4], target: [0, 1.2, 0] },
    reset() { seed = newSeed(); genRaw(); clearAll(); Tm = raw.T0; visuals(); setChart(); drawRec(); drawHMI(); X.result(null); },
    onParam(k) {
      if (k === "cv") { setChart(); return; }
      if ((k === "chz" || k === "mass" || k === "smeth") && ph === 2) { standardize(); visuals(); }
      if ((k === "chz" || k === "mass" || k === "smeth") && ph > 2) X.note("Пастержуулалт эхэлсэн тул стандартчиллыг өөрчлөхгүй");
      if ((k === "tr" || k === "ren" || k === "ca") && ph === 5 && tc > 0) X.note("Ренин нэмсний дараа өөрчлөлт энэ багцад нөлөөлөхгүй");
      dirty = true;
    },
    onAction(k) {
      if (k === "anl") { if (ph >= 1) { X.note("Сүүг аль хэдийн шинжилсэн"); return; } ph = 1; X.step(0);
        X.row(["Түүхий сүү", nf(raw.F, 2), nf(raw.C, 2), nf(raw.C / raw.F, 3), nf(+P.mass, 0), `уураг ${nf(raw.Pr, 2)} %, лактоз ${nf(raw.L, 2)} %, ${nf(raw.T0, 1)} °C`]); }
      else if (k === "std") { if (ph < 1) { X.note("Эхлээд түүхий сүүг шинжилнэ", true); return; } if (ph > 2) { X.note("Пастержуулалт эхэлсэн — стандартчилал түгжигдсэн"); return; }
        standardize(); ph = 2; X.step(1); flow.set(1); visuals();
        X.row(["Стандартчилсан", nf(st.F, 2), nf(st.C, 2), nf(st.cf, 3), nf(st.m, 0), st.rem ? `цөцгий −${nf(st.rem, 1)} кг` : `${st.Fx === FS ? "тосгүй сүү" : "цөцгий"} +${nf(st.add, 1)} кг (Пирсон ${nf(st.a, 2)} : ${nf(st.b, 2)})`]); }
      else if (k === "past") { if (ph !== 2) { X.note(ph < 2 ? "Эхлээд стандартчилна" : "Пастержуулалт аль хэдийн хийгдсэн/явж байна", ph < 2); return; }
        ph = 3; run = true; sub = "heat"; tm = 0; hd = 0; lastH = -1; hist = []; if (P.cv !== "temp") X.setParam("cv", "temp"); setChart(); }
      else if (k === "ren") { if (ph !== 4) { X.note(ph < 4 ? "Пастержуулж, бүлэгнүүлэх T хүртэл хөргөсний дараа" : "Ренин аль хэдийн нэмсэн", ph < 4); return; }
        coagPar(); ph = 5; run = true; tc = 0; G = 0; gh = []; X.step(3); X.setParam("cv", "coag"); setChart(); X.note(`Бүлэгнэх хугацаа t_f ≈ ${nf(tf, 1)} мин — хатуулгийг ажигла`); }
      else if (k === "skip") {
        if (ph === 3) { for (let i = 0; i < 30000 && ph === 3; i++) stepPast(0.1); setChart(); }
        else if (ph === 5) { const tt = Math.max(tc, 3 * tf); while (tc < tt) stepCoag(Math.min(0.1, tt - tc + 1e-9)); run = true; X.plotSet(0, gh); }
        else X.note("Гүйлгэх үе шат алга (пастержуулалт эсвэл бүлэгнэлт)");
      }
      else if (k === "cut") { if (ph !== 5) { X.note(ph < 5 ? "Ренин нэмээгүй байна" : "Аль хэдийн зүссэн", ph < 5); return; }
        if (G < 2) { X.note("Бүлэн хараахан үүсээгүй (t < t_f)", true); return; }
        cutG = G; run = false; ph = 6; cutA = 0; yieldCalc(); visuals(); X.step(4); X.step(5);
        X.row(["Бүлэгнэлт", "—", "—", "—", nf(st.m, 0), `t_f ${nf(tf, 1)} мин, зүссэн ${nf(tc, 1)} мин (${nf(tc / tf, 2)}·t_f), G ${nf(cutG, 1)} Па`]);
        X.row(["Гарц", nf(res.FR * 100, 1) + " (FR)", nf(res.CR * 100, 1) + " (CR)", "—", nf(res.cheese, 1), `Y ${nf(res.yA, 2)} кг/100 кг, W ${nf(res.W, 1)} %, засвартай ${nf(res.yAd, 2)} / онол ${nf(res.yT, 2)} (${nf(res.eff, 1)} %), шар сүүний тос ${nf(res.wf, 2)} %`]);
        const ok = cutG >= GLO && cutG <= GHI && alp();
        X.result(`<b>${ch()[0]}:</b> C/F ${nf(st.cf, 3)}; LTLT ${alp() ? "хангасан (ALP сөрөг)" : "<b>хангаагүй</b>"}; t<sub>f</sub> ${nf(tf, 1)} мин, зүсэх үеийн G ${nf(cutG, 1)} Па ${cutG < GLO ? "— <b>зөөлөн</b>: тос ба казеины алдагдал ихэссэн" : cutG > GHI ? "— <b>хэт хатуу</b>: чийг ихэссэн" : "— зүсэх цонхонд"}. Гарц ${nf(res.yAd, 2)} кг/100 кг (онол ${nf(res.yT, 2)}, үр ашиг ${nf(res.eff, 1)} %), шар сүүний тос ${nf(res.wf, 2)} %. ${ok ? "Технологийн горим зөв." : "Горимоо засаад дахин туршина уу."}`);
        if (P.cv !== "yield") X.setParam("cv", "yield"); setChart(); }
      dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (run && st) { let dm = dt * +P.spd; while (dm > 1e-9 && run) { const h = Math.min(0.1, dm); dm -= h; if (ph === 3) stepPast(h); else if (ph === 5) stepCoag(h); else run = false; } }
      flow.step(dt, 2.5); if (ph === 2 && st) flow.set(1); else flow.set(0);
      if (cutA < 1) { cutA = Math.min(1, cutA + dt / 1.6); harp.position.x = -VW / 2 + 0.3 + (VW - 0.6) * Math.sin(cutA * Math.PI); }
      else if (ph === 3 || ph === 5 && tc < tf * 0.4) harp.position.x = -VW / 2 + 0.3 + 0.25 * (1 + Math.sin(tm * 3 + tc * 3));
      if (gt(dt) && dirty) { dirty = false; drawHMI(); drawRec(); if (ph === 5 || ph === 6) milkM.color.copy(X.col(ph >= 6 ? "#e9f1c9" : G > 5 ? "#f3ecd2" : "#fbf8ef")); }
    },
    read() {
      const r = [["Фаз", ["Шинжлээгүй", "Шинжилсэн", "Стандартчилсан", "Пастержуулж байна", "Бүлэгнүүлэхэд бэлэн", "Бүлэгнэж байна", "Зүссэн"][ph]]];
      if (raw && ph >= 1) r.push(["Түүхий: тос / казеин", `${nf(raw.F, 2)} / ${nf(raw.C, 2)}`, "%"]);
      if (st) r.push(["Стандартчилсан C/F", nf(st.cf, 3)], ["Ваннын масс", nf(st.m, 0), "кг"]);
      r.push(["Сүүний T", nf(Tm, 1), "°C"], ["≥ 63 °C хугацаа", nf(h63, 1), "мин"], ["β-lg денатурац", nf(dn * 100, 1), "%"], ["Халаалтын энерги", nf(Q, 0), "МЖ"]);
      if (ph >= 5) r.push(["t_f / G", `${nf(tf, 1)} мин / ${nf(G, 1)} Па`]);
      if (res) r.push(["Гарц (засвартай / онол)", `${nf(res.yAd, 2)} / ${nf(res.yT, 2)}`, "кг/100 кг"]);
      return r;
    },
    busy: () => run,
    snap: () => ({ seed, ph, sub, run, tm: r3(tm), Tm: r3(Tm), Tw: r3(Tw), hd: r3(hd), h63: r3(h63), h72: r3(h72), maxT: r3(maxT), dn: r3(dn * 1000) / 1000, Q: r3(Q), tc: r3(tc), cutG: r3(cutG), hist: hist.slice(-240), gh: gh.slice(-240) }),
    load(s) {
      if (!s) return; const sd = (+s.seed >>> 0) || seed; if (sd !== seed) { seed = sd; genRaw(); }
      ph = clamp(s.ph | 0, 0, 6); sub = oneOf(s.sub, ["heat", "hold", "cool"], "heat"); run = !!s.run && (ph === 3 || ph === 5);
      tm = num(s.tm, 0, 1e4, 0); Tm = num(s.Tm, -5, 100, 5); Tw = num(s.Tw, -5, 100, 8); hd = num(s.hd, 0, 1e4, 0); h63 = num(s.h63, 0, 1e4, 0); h72 = num(s.h72, 0, 1e4, 0); maxT = num(s.maxT, -5, 100, 0);
      dn = num(s.dn, 0, 1, 0); Q = num(s.Q, 0, 1e6, 0); tc = num(s.tc, 0, 1e4, 0); cutG = num(s.cutG, 0, 500, 0); hist = arrN(s.hist, 400, 3); gh = arrN(s.gh, 400, 2); lastH = hist.length ? hist[hist.length - 1][0] : -1;
      st = ph >= 2 ? (standardize(), st) : null; if (ph >= 5 && st) { coagPar(); G = ph === 6 ? cutG : Gat(tc); } else { cg = null; G = 0; }
      res = null; if (ph === 6 && st) yieldCalc(); visuals(); setChart(); drawRec(); drawHMI();
    },
    dispose() { rtex.dispose(); },
  };
  return I;
};

/* ======================= meat — pH ангилал, тариур ба давсны тархалт, утаалгын камер, гарц ======================= */
M.meat = (X) => {
  const P = X.p;
  // [нэр, pH₀, хэвийн k (1/ц), pHu, хагас зузаан/радиус (м), геометр 0 — хавтан, 1 — цилиндр]
  const RM = { pork: ["Гахайн гуя — чанасан ветчина", 7.0, 0.6, 5.55, 0.05, 0], beef: ["Үхрийн гуя — утсан чанасан мах", 6.95, 0.28, 5.6, 0.04, 0], mutt: ["Хонины мах — утсан хиам (Ø 44 мм)", 6.9, 0.4, 5.7, 0.022, 1] };
  const ST = { norm: ["Хэвийн", 1, 0], acute: ["Нядлахын өмнөх богино стресс (PSE эрсдэл)", 4, -0.12], chron: ["Урт хугацааны стресс, ядаргаа (DFD эрсдэл)", 0.7, 0.7] };
  const PROG = [["Хатаах", 55, 0.25, 30, 25], ["Утаалах", 62, 0.4, 45, 25], ["Болгох (уур)", 0, 0.95, 0, 150], ["Хүйтэн шүршүүр", 12, 1, 30, 300]]; // [нэр, T, RH, мин, h W/(м²·К)]
  const NT = 16, NS = 21, Tn = new Float64Array(NT), Tq = new Float64Array(NT), sal = new Float64Array(NS), stmp = new Float64Array(NS);
  let seed = 1, ph = 0, g = null, cls = "", jn = null, U = 0, sal0 = [], run = false, stg = 0, ts = 0, tt = 0, evap = 0, CL = 0, bap = 0, smk = 0, hist = [], lastH = -1, needle = 0, drum = 0, dirty = true;
  const rm = () => RM[P.raw] || RM.pork, gt = gate(8), low = isLow();

  /* ---- 3D ---- */
  X.tag(X.add(X.rbox(3.0, 0.9, 2.2, 0.06, "#d7dde4", SS), -6.0, 0, 0.6), "Хөргөсөн мах хүлээн авах ширээ (0…4 °C)");
  const rawM = own(X, "#d98c8c", { r: 0.7 }), ham = X.add(X.sphere(0.6, rawM, { seg: 28 }), -6.0, 1.35, 0.6); ham.scale.set(1.5, 0.75, 1.0); X.tag(ham, "Түүхий мах — pH₄₅ ба pH₂₄ хэмжих");
  const pm = X.device({ w: 1.0, h: 0.7, d: 0.5, color: "#e2e8f0", screen: { w: 0.7, h: 0.3, px: 256 } }); X.add(pm.g, -5.0, 0.9, 1.6); X.tag(pm.g.children[0], "pH метр — жадан электрод, T нөхөлттэй (ISO 2917)");
  const probe = X.add(X.cyl(0.02, 0.02, 0.9, "#94a3b8", SS), -5.6, 1.4, 0.9); probe.rotation.z = 0.7;
  const inj = new T.Group(); X.add(inj, -2.4, 0, -0.4); inj.add(X.rbox(2.4, 2.4, 1.8, 0.08, "#c3cbd4", SS)); X.tag(inj.children[0], "Олон зүүт тариур (давсны уусмал)");
  const belt = X.box(4.2, 0.12, 1.2, "#334155", { r: 0.8 }); belt.position.set(0, 1.0, 1.3); inj.add(belt);
  const head = new T.Group(); head.position.set(0, 2.0, 1.3); inj.add(head); head.add(X.box(1.6, 0.3, 1.0, "#94a3b8", SS));
  const ndl = imesh(X, new T.CylinderGeometry(0.012, 0.012, 0.8, 6), own(X, "#e5e7eb", SS), 24, head); for (let i = 0; i < 24; i++) put(ndl, i, -0.65 + (i % 6) * 0.26, -0.4, -0.35 + ((i / 6) | 0) * 0.23); ndl.instanceMatrix.needsUpdate = true;
  const brine = X.vessel("beaker", { r: 0.5, h: 1.2, color: "#bfdbfe", level: 0.75, op: 0.6 }); X.add(brine.g, -4.0, 0, -1.9); X.tag(brine.glass, "Давсны уусмал: NaCl, NaNO₂, фосфат (2–4 °C)");
  const drumG = new T.Group(); X.add(drumG, 1.0, 1.25, -0.6); const dr = X.cyl(0.85, 0.85, 2.0, "#cbd5e1", SS); dr.position.y = -1.0; dr.rotation.set(0, 0, 0); const dW = new T.Group(); dW.rotation.z = Math.PI / 2; dW.add(dr); drumG.add(dW);
  X.tag(dr, "Вакуум массажлагч (тумблер) — уусмал жигдрэх"); const drFin = X.box(0.12, 2.0, 0.12, "#64748b", SS); drFin.position.set(0.8, -1.0, 0); dW.add(drFin);
  [[-0.9, -0.5], [0.9, -0.5], [-0.9, 0.5], [0.9, 0.5]].forEach(([x, z]) => X.add(X.cyl(0.06, 0.06, 0.45, "#64748b", SS), 1.0 + x, 0, -0.6 + z));
  const SX = 4.9, SZ = -0.5, SW = 2.9, SH = 3.8, SD = 2.4;
  X.tag(X.add(X.box(SW, SH, 0.1, "#3f4650", SS), SX, 0, SZ - SD / 2), "Утаалгын камер (хатаах–утаах–болгох–шүршүүр)");
  X.add(X.box(0.1, SH, SD, "#3f4650", SS), SX - SW / 2, 0, SZ); X.add(X.box(0.1, SH, SD, "#3f4650", SS), SX + SW / 2, 0, SZ); X.add(X.box(SW, 0.1, SD, "#3f4650", SS), SX, SH, SZ);
  const door = X.add(X.box(SW, SH, 0.05, X.glass ? X.glass() : "#9ca3af"), SX, 0, SZ + SD / 2); door.renderOrder = 2;
  const prodM = own(X, "#d98c8c", { r: 0.65 }), npr = 12, prd = imesh(X, new T.CylinderGeometry(1, 1, 1, 16), prodM, npr);
  const rod = X.box(SW - 0.3, 0.05, 0.05, "#94a3b8", SS); rod.position.set(SX, SH - 0.5, SZ); X.g.add(rod);
  const [scv, sx] = canvas(64, 64); { const gr = sx.createRadialGradient(32, 32, 2, 32, 32, 30); gr.addColorStop(0, "rgba(200,200,200,0.9)"); gr.addColorStop(1, "rgba(200,200,200,0)"); sx.fillStyle = gr; sx.fillRect(0, 0, 64, 64); }
  const NP = low ? 120 : 320, sg = new T.BufferGeometry(), spos = new Float32Array(NP * 3), sr = rng(99); for (let i = 0; i < NP; i++) { spos[i * 3] = SX + (sr() - 0.5) * SW * 0.9; spos[i * 3 + 1] = sr() * SH; spos[i * 3 + 2] = SZ + (sr() - 0.5) * SD * 0.9; }
  sg.setAttribute("position", new T.BufferAttribute(spos, 3)); const stx = new T.CanvasTexture(scv), smM = new T.PointsMaterial({ size: 0.55, map: stx, transparent: true, opacity: 0.0, depthWrite: false, color: X.col("#9ca3af") });
  const smoke = new T.Points(sg, smM); smoke.frustumCulled = false; X.g.add(smoke);
  const hmi = X.screen(1.6, 1.3, { px: 600, bg: "#0b1220" }); hmi.mesh.position.set(SX + SW / 2 + 0.95, 2.2, SZ + 0.4); hmi.mesh.rotation.y = -0.5; X.g.add(hmi.mesh);
  X.add(X.box(0.1, 2.2, 0.1, "#475569", SS), SX + SW / 2 + 0.95, 0, SZ + 0.4); X.tag(hmi.mesh, "Камерын удирдлагын самбар: хөтөлбөр, T, RH, голын T");
  const lbl = X.label("", [SX, SH + 0.5, SZ]);
  function placeProd() { const r = rm(), cyl = r[5] === 1, rr = cyl ? 0.16 : 0.34, hh = cyl ? 2.0 : 1.0, n = cyl ? 12 : 6;
    for (let i = 0; i < npr; i++) { if (i >= n) { hide(prd, i); continue; } const x = SX - SW / 2 + 0.45 + (i % 6) * ((SW - 0.9) / 5), z = SZ + (cyl ? (i < 6 ? -0.4 : 0.4) : 0); put(prd, i, x, SH - 0.55 - hh / 2, z, rr, hh, rr); }
    prd.instanceMatrix.needsUpdate = true; }

  /* ---- загвар ---- */
  function genPH() { const r = rng(seed), s = ST[P.str] || ST.norm, k = rm()[2] * s[1] * (0.85 + r() * 0.3), pHu = rm()[3] + s[2] + (r() - 0.5) * 0.1, p0 = rm()[1] + (r() - 0.5) * 0.06;
    const at = (h) => pHu + (p0 - pHu) * Math.exp(-k * h); return { k, pHu, p0, at, p45: at(0.75), p24: at(24) }; }
  const clsOf = (q) => q.p45 < 5.8 ? "PSE" : q.p24 > 6.0 ? "DFD" : "RFN";
  function doInj() { const pse = cls === "PSE", dfd = cls === "DFD", ij = +P.inj, ret = clamp(0.9 - (pse ? 0.12 : 0) + (dfd ? 0.04 : 0) + 0.015 * +P.bph, 0.5, 0.98), ir = ij * ret, f = ir / (100 + ir);
    jn = { ij, ret, ir, f, salt: +P.bs * f + 0.08, nit: +P.bn * f, phos: +P.bph * f, mass: 100 + ir };
    let sum = 0; for (let i = 0; i < NS; i++) { const x = i / (NS - 1); sal[i] = Math.exp(-((x / 0.15) ** 2)); sum += sal[i] * (i === 0 || i === NS - 1 ? 0.5 : 1); }
    const mean = sum / (NS - 1); for (let i = 0; i < NS; i++) sal[i] = sal[i] / mean * (jn.salt - 0.08) + 0.08; sal0 = Array.from(sal, (v) => r3(v)); }
  // Фикийн 2-р хууль, зүү хоорондын хагас зай 6 мм, тэгш хэмийн (урсгалгүй) хил; тумблер D-г ихэсгэнэ (сургалтын утга)
  function diffuse(hours) { const D = P.tum ? 6e-10 : 2e-10, dx = 0.006 / (NS - 1), dt0 = 0.4 * dx * dx / D; let t = 0; const tot = clamp(hours, 0, 72) * 3600;
    while (t < tot) { const h = Math.min(dt0, tot - t), a = D * h / (dx * dx); for (let i = 0; i < NS; i++) { const l = sal[i > 0 ? i - 1 : 1], r = sal[i < NS - 1 ? i + 1 : NS - 2]; stmp[i] = sal[i] + a * (l - 2 * sal[i] + r); } sal.set(stmp); t += h; }
    let mn = 1e9, mx = 0; for (let i = 0; i < NS; i++) { mn = Math.min(mn, sal[i]); mx = Math.max(mx, sal[i]); } U = mx > 0 ? mn / mx : 0; }
  const tMean = () => { let s = 0, w = 0; const gm = rm()[5]; for (let i = 0; i < NT; i++) { const wi = gm ? (i + 0.5) : 1; s += Tn[i] * wi; w += wi; } return s / w; };
  function stepSmk(hm) {
    const r = rm(), Lh = r[4], gm = r[5], a = 1.3e-7, kk = 0.45, dx = Lh / (NT - 1); let left = hm * 60;
    while (left > 1e-6 && run) {
      const S = PROG[stg], Ta0 = stg === 2 ? +P.ck : S[1], Ta = Ta0 - (1 - S[2]) * 12, hc = S[4], dts = Math.min(10, left); left -= dts; const A = a * dts / (dx * dx);
      for (let i = 0; i < NT; i++) {
        const Tm1 = i ? Tn[i - 1] : Tn[1], Tp1 = i < NT - 1 ? Tn[i + 1] : Tn[NT - 2] + 2 * dx * hc / kk * (Ta - Tn[NT - 1]);
        Tq[i] = Tn[i] + A * (i === 0 ? (1 + gm) * (Tp1 - 2 * Tn[0] + Tm1) : (Tp1 - 2 * Tn[i] + Tm1) + gm * (Tp1 - Tm1) / (2 * i)); }
      Tn.set(Tq); const mn = dts / 60; ts += mn; tt += mn;
      if (stg < 2) evap += 0.035 * (1 - S[2]) * (Ta0 / 60) * mn / 60;
      const pse = cls === "PSE" ? 5 : cls === "DFD" ? -3 : 0, CLmax = clamp(14 - 6 * (jn ? jn.phos : 0) + pse + (jn && jn.salt < 1.5 ? 3 : 0), 4, 24) / 100;
      const CLeq = CLmax * Math.pow(clamp((tMean() - 45) / 30, 0, 1), 1.5); if (CLeq > CL) CL += (CLeq - CL) * (1 - Math.exp(-0.04 * mn));
      if (stg === 1) { bap += 0.35 / 60 * Math.exp((+P.tg - 400) / 70) * mn; smk = Math.min(1, smk + mn / 45); }
      if (tt - lastH >= 1) { lastH = tt; hist.push([r3(tt), r3(Ta0), r3(Tn[0])]); if (hist.length > 600) hist.shift(); if (P.cv === "smoke") { X.plot(0, tt, Ta0); X.plot(1, tt, Tn[0]); } dirty = true; }
      if (stg === 0 && ts >= S[3] || stg === 1 && ts >= S[3] || stg === 2 && (Tn[0] >= +P.core || ts > 600) || stg === 3 && ts >= S[3]) {
        X.row([S[0], `${nf(Ta0, 0)} °C / гол ${nf(Tn[0], 1)} °C`, jn ? nf(jn.salt, 2) : "—", jn ? nf(jn.nit, 0) : "—", jn ? nf(jn.mass * (1 - evap - CL), 1) : "—", `${nf(ts, 0)} мин, RH ${nf(S[2] * 100, 0)} %`]);
        stg++; ts = 0; if (stg >= PROG.length) { run = false; ph = 5; finish(); } }
    }
  }
  function finish() {
    const y = jn.mass * (1 - evap - CL), ok = jn.nit <= 150 && jn.salt >= 1.6 && jn.salt <= 2.6 && bap <= 2 && hist.some((p) => p[2] >= +P.core) && +P.core >= 72;
    X.step(4); X.step(5);
    X.result(`<b>${rm()[0]}</b> (${cls}): тариулалт ${nf(jn.ij, 0)} %, тогтоосон ${nf(jn.ir, 1)} %; давс ${nf(jn.salt, 2)} %, NaNO₂ ${nf(jn.nit, 0)} мг/кг${jn.nit > 150 ? " — <b>хязгаараас их</b>" : ""}, фосфат ${nf(jn.phos, 2)} %; жигдрэл ${nf(U * 100, 0)} %. Хатаах–утаах ууршилт ${nf(evap * 100, 1)} %, болгох алдагдал ${nf(CL * 100, 1)} %; <b>гарц ${nf(y, 1)} %</b> (түүхий жинд). Голын T ${nf(+P.core, 0)} °C хүрсэн; БаП ≈ ${nf(bap, 2)} мкг/кг${bap > 2 ? " — <b>ЕХ 835/2011-ийн 2.0 мкг/кг-аас их</b>: генераторын T-г бууруул" : " (≤ 2.0)"}. ${ok ? "Бүтээгдэхүүн шаардлага хангана." : "Горимын зөрчлийг засна уу."}`);
  }

  /* ---- дэлгэц, график ---- */
  function drawHMI() {
    const S = PROG[Math.min(stg, PROG.length - 1)], rows = [["Хөтөлбөр", ph >= 4 ? (ph === 5 ? "Дууссан" : `${stg + 1}/4 ${S[0]}`) : "Хүлээж байна", ph === 4 ? "#fbbf24" : null],
      ["Камерын T / RH", ph >= 4 ? `${nf(stg === 2 ? +P.ck : S[1], 0)} °C / ${nf(S[2] * 100, 0)} %` : "—"], ["Голын T", `${nf(Tn[0], 1)} °C`, Tn[0] >= +P.core ? "#7dffb2" : "#fca5a5"],
      ["Үе / нийт хугацаа", `${nf(ts, 0)} / ${nf(tt, 0)} мин`], ["Масс алдагдал", `${nf((evap + CL) * 100, 1)} %`], ["Утаа (БаП)", `${nf(bap, 2)} мкг/кг`, bap > 2 ? "#fca5a5" : null]];
    hmi.set((c, W, H) => board(c, W, H, "Утаалгын камер", rows));
    pm.scr.set(ph >= 1 && g ? [`pH ${nf(g.p24, 2)}`] : ["pH —"]); lbl.set(ph >= 4 ? `${PROG[Math.min(stg, 3)][0]} · гол ${nf(Tn[0], 1)} °C` : ""); lbl.show(ph >= 4);
  }
  function setChart() {
    if (P.cv === "salt") { X.chartCfg({ x: "Зүүнээс зай, мм", y: "NaCl, %", type: "line", series: [{ n: "Тариулсны дараа", c: "#94a3b8" }, { n: "Массажласны дараа", c: "#2563eb" }], lines: jn ? [{ y: jn.salt, n: "тэнцвэрийн", c: "#16a34a" }] : [] });
      X.plotSet(0, sal0.map((v, i) => [r3(i * 6 / (NS - 1)), v])); X.plotSet(1, ph >= 3 ? Array.from(sal, (v, i) => [r3(i * 6 / (NS - 1)), r3(v)]) : []); }
    else if (P.cv === "smoke") { X.chartCfg({ x: "Хугацаа, мин", y: "Температур, °C", type: "line", series: [{ n: "Камер", c: "#f59e0b" }, { n: "Гол", c: "#e11d48" }], lines: [{ y: +P.core, n: "голын зорилт", c: "#16a34a" }] });
      X.plotSet(0, hist.map((p) => [p[0], p[1]])); X.plotSet(1, hist.map((p) => [p[0], p[2]])); }
    else { X.chartCfg({ x: "Нядалгаанаас хойш, ц", y: "pH", type: "line", series: [{ n: "pH(t)", c: "#7c3aed" }, { n: "Хэмжилт", c: "#e11d48" }], lines: [{ y: 5.8, n: "PSE (pH₄₅ < 5.8)", c: "#f59e0b" }, { y: 6.0, n: "DFD (pHu > 6.0)", c: "#0f766e" }] });
      if (ph >= 1 && g) { const pts = []; for (let h = 0; h <= 24; h += 0.25) pts.push([h, r3(g.at(h))]); X.plotSet(0, pts); X.plotSet(1, [[0.75, r3(g.p45)], [24, r3(g.p24)]]); } }
  }
  function clearAll() { ph = 0; g = null; cls = ""; jn = null; U = 0; sal0 = []; sal.fill(0); run = false; stg = 0; ts = tt = evap = CL = bap = smk = 0; hist = []; lastH = -1; Tn.fill(4); }

  const I = {
    title: "Махан бүтээгдэхүүн: pH ангилал, давсны уусмал тариулах, давсны тархалт, утаалгын камер ба гарц",
    goal: "Нядалгааны дараах <b>pH₄₅ ба pH₂₄</b>-ийг хэмжиж махыг <b>PSE / RFN / DFD</b> гэж ангилах; тариулах түвшин, уусмалын найрлагаар бүтээгдэхүүн дэх <b>давс, NaNO₂, фосфатыг</b> тооцох; массажлалтын хугацаанд <b>давсны тархалт</b>ыг үнэлэх; утаалгын камерын хөтөлбөрөөр <b>голын T ≥ 72 °C</b> хүргэж, жингийн алдагдал, <b>гарц</b>, <b>бенз(а)пирен</b>-ийг шалгах.",
    kit: ["Жадан электродтой pH метр (ISO 2917)", "Олон зүүт тариур, давсны уусмалын сав", "Вакуум массажлагч (тумблер)", "Утаалгын камер: утаа үүсгэгч, уур, шүршүүр", "Голын T-ийн мэдрэгч (Pt100)", "Жин, хүснэгт"],
    theory: "<p><b>Нядалгааны дараах гликолиз:</b> pH(t) = pHu + (pH₀ − pHu)·e<sup>−kt</sup>. Халуун гулуузанд pH хурдан буурвал (pH₄₅ &lt; 5.8) уураг денатурацад орж <b>PSE</b> (цайвар, зөөлөн, шүүрэлтэй) болно; гликоген дутвал pHu &gt; 6.0 — <b>DFD</b> (бараан, хатуу, хуурай; ус барих чадвар өндөр ч хадгалалт муу).</p>" +
      "<p><b>Тариулалт:</b> тогтоосон уусмал I<sub>r</sub> = I·r; бүтээгдэхүүн дэх давс = C<sub>уусмал</sub>·I<sub>r</sub>/(100 + I<sub>r</sub>) (нитрит, фосфат ижил). Нитритийн нэмэлт — сургалтын хязгаар ≤ 150 мг/кг (Codex GSFA, тухайн журмыг шалгана), фосфат ≤ 0.5 % (P₂O₅ 5 г/кг).</p>" +
      "<p><b>Давсны тархалт:</b> ∂c/∂t = D·∂²c/∂x², зүү хоорондын хагас зай 6 мм; массажлагч D-г ≈ 3 дахин ихэсгэнэ. Жигдрэл U = c<sub>min</sub>/c<sub>max</sub>.</p>" +
      "<p><b>Дулааны боловсруулалт:</b> ∂T/∂t = α(∂²T/∂r² + (g/r)·∂T/∂r) (g = 0 хавтан, 1 цилиндр), гадаргуу −k·∂T/∂r = h(T − T<sub>a</sub>); α ≈ 1.3·10⁻⁷ м²/с. Хатаах үед ууршилт гадаргууг хөргөнө. Болгох алдагдал дундаж T 45 °C-аас дээш өснө (фосфат, давс бууруулна). Утааны генераторын T &gt; 450 °C үед ПАН (БаП) эрс нэмэгдэнэ; ЕХ 835/2011: БаП ≤ 2.0 мкг/кг, ПАН4 ≤ 12 мкг/кг. Коэффициентүүд — сургалтын утга.</p>",
    safety: "Тариурын зүү ба массажлагчийн хаалгыг түгжээгүй үед гараа бүү оруул; нитритийг (NaNO₂) тусад нь түгжээтэй хадгалж, жинлэхдээ бээлий, маск хэрэглэ — хортой; утаалгын камерт CO хуримтлагдана — нээхийн өмнө агааржуул; уур ба халуун хананд түлэгдэхээс болгоомжил; хүйтэн өрөөнд дулаан хувцас.",
    steps: ["pH₄₅ ба pH₂₄-ийг хэмжиж PSE/RFN/DFD ангилна", "Давсны уусмалыг тооцож тариулна (давс, NaNO₂, фосфат)", "Массажлаж давсны тархалтыг үнэлнэ", "Утаалгын камерын хөтөлбөрийг ажиллуулж голын T-г хянана", "Жингийн алдагдал ба гарцыг тооцно", "БаП ба нитритийг хязгаартай тулгаж дүгнэнэ"],
    params: [
      { k: "raw", n: "Түүхий эд, бүтээгдэхүүн", opts: Object.keys(RM).map((k) => [k, RM[k][0]]), v: "pork" },
      { k: "str", n: "Нядлахын өмнөх нөхцөл", opts: Object.keys(ST).map((k) => [k, ST[k][0]]), v: "norm" },
      { k: "inj", n: "Тариулах түвшин", u: "% (түүхий жинд)", min: 10, max: 40, step: 1, v: 25 },
      { k: "bs", n: "Уусмал дахь NaCl", u: "%", min: 6, max: 24, step: 0.5, v: 11 },
      { k: "bn", n: "Уусмал дахь NaNO₂", u: "мг/кг", min: 200, max: 1500, step: 10, v: 600 },
      { k: "bph", n: "Уусмал дахь фосфат", u: "%", min: 0, max: 4, step: 0.1, v: 2 },
      { k: "tum", n: "Вакуум массажлагч ашиглах", bool: true, v: true },
      { k: "hrs", n: "Массажлах/тогтоох хугацаа", u: "ц", min: 0, max: 48, step: 1, v: 12 },
      { k: "tg", n: "Утаа үүсгэгчийн шаталтын T", u: "°C", min: 300, max: 700, step: 10, v: 400 },
      { k: "ck", n: "Болгох камерын T", u: "°C", min: 72, max: 90, step: 1, v: 80 },
      { k: "core", n: "Голын зорилтот T", u: "°C", min: 65, max: 78, step: 0.5, v: 72 },
      { k: "spd", n: "Хугацааны хурд", u: "мин/с", min: 1, max: 30, step: 1, v: 8 },
      { k: "cv", n: "График", opts: [["ph", "pH-ийн бууралт"], ["salt", "Давсны профиль"], ["smoke", "Камер ба голын T"]], v: "ph" },
    ],
    actions: [{ k: "ph", n: "pH₄₅ / pH₂₄ хэмжих", icon: "search" }, { k: "inj", n: "Уусмал тариулах", icon: "drop" }, { k: "tum", n: "Массажлах (тархалт)", icon: "reset" },
      { k: "smk", n: "Утаалгын хөтөлбөр эхлүүлэх", pri: true, icon: "fire" }, { k: "skip", n: "Хөтөлбөрийг хурдан гүйлгэх", icon: "timer" }],
    chart: { x: "Нядалгаанаас хойш, ц", y: "pH", type: "line", series: [{ n: "pH(t)" }, { n: "Хэмжилт" }] },
    cols: ["Алхам", "pH / T", "Давс, %", "NaNO₂, мг/кг", "Масс, %", "Тэмдэглэл"],
    view: { pos: [0.2, 8.0, 13.2], target: [0, 1.5, 0] },
    reset() { seed = newSeed(); clearAll(); rawM.color.copy(X.col("#d98c8c")); prodM.color.copy(X.col("#d98c8c")); smM.opacity = 0; placeProd(); setChart(); drawHMI(); X.result(null); },
    onParam(k) {
      if (k === "cv") { setChart(); return; }
      if (k === "raw") { placeProd(); if (ph >= 1) { X.note("Түүхий эд солигдсон — эхнээс хэмжинэ"); clearAll(); setChart(); } }
      if (k === "str" && ph >= 1 && ph < 2) { g = genPH(); cls = clsOf(g); setChart(); }
      if ((k === "inj" || k === "bs" || k === "bn" || k === "bph") && ph === 2) { doInj(); setChart(); }
      if ((k === "tum" || k === "hrs") && ph === 3 && !run) { doInj(); diffuse(+P.hrs); setChart(); }
      dirty = true;
    },
    onAction(k) {
      if (k === "ph") { if (ph >= 1) { X.note("pH аль хэдийн хэмжсэн"); return; } g = genPH(); cls = clsOf(g); ph = 1; X.step(0);
        rawM.color.copy(X.col(cls === "PSE" ? "#e8b4b0" : cls === "DFD" ? "#7f2a2a" : "#d98c8c"));
        X.row(["pH хэмжилт", `pH₄₅ ${nf(g.p45, 2)} / pH₂₄ ${nf(g.p24, 2)}`, "—", "—", "100", `${cls}: ${cls === "PSE" ? "ус барих чадвар бага, болгох алдагдал их" : cls === "DFD" ? "бараан, хадгалалт богино" : "хэвийн чанар"}`]);
        if (P.cv !== "ph") X.setParam("cv", "ph"); setChart(); }
      else if (k === "inj") { if (ph < 1) { X.note("Эхлээд pH хэмжинэ", true); return; } if (ph >= 3) { X.note("Тариулалт хийгдсэн"); return; }
        doInj(); ph = 2; needle = 2.4; X.step(1); X.row(["Тариулалт", "—", nf(jn.salt, 2), nf(jn.nit, 0), nf(jn.mass, 1), `тогтоосон ${nf(jn.ir, 1)} % (r = ${nf(jn.ret * 100, 0)} %), фосфат ${nf(jn.phos, 2)} %`]);
        if (jn.nit > 150) X.note(`NaNO₂ ${nf(jn.nit, 0)} мг/кг — сургалтын хязгаар 150-аас их`, true); }
      else if (k === "tum") { if (ph !== 2) { X.note(ph < 2 ? "Эхлээд тариулна" : "Массажлалт хийгдсэн", ph < 2); return; }
        diffuse(+P.hrs); ph = 3; drum = 3; X.step(2); X.row(["Массажлалт", "—", nf(jn.salt, 2), nf(jn.nit, 0), nf(jn.mass, 1), `${nf(+P.hrs, 0)} ц, ${P.tum ? "тумблер" : "тогтоосон"}, жигдрэл U ${nf(U * 100, 0)} %`]);
        if (P.cv !== "salt") X.setParam("cv", "salt"); setChart(); }
      else if (k === "smk") { if (ph !== 3) { X.note(ph < 3 ? "Эхлээд тариулж, массажлана" : "Хөтөлбөр ажиллаж байна/дууссан", ph < 3); return; }
        ph = 4; run = true; stg = 0; ts = tt = evap = CL = bap = smk = 0; Tn.fill(4); hist = []; lastH = -1; X.step(3); if (P.cv !== "smoke") X.setParam("cv", "smoke"); setChart(); }
      else if (k === "skip") { if (ph !== 4) { X.note("Хөтөлбөр ажиллаагүй байна"); return; } for (let i = 0; i < 2000 && run; i++) stepSmk(1); setChart(); }
      dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (run) stepSmk(dt * +P.spd);
      if (needle > 0) { needle = Math.max(0, needle - dt); head.position.y = 2.0 - 0.45 * Math.max(0, Math.sin(needle * 9)); }
      if (drum > 0) { drum = Math.max(0, drum - dt); dW.rotation.x += dt * 2.4; }
      const sOn = ph === 4 && stg === 1 ? 0.55 : ph === 4 && stg === 2 ? 0.25 : 0; smM.opacity += (sOn - smM.opacity) * Math.min(1, dt * 2);
      if (smM.opacity > 0.01) { for (let i = 0; i < NP; i++) { let y = spos[i * 3 + 1] + dt * (0.3 + (i % 7) * 0.05); if (y > SH) y = 0.1; spos[i * 3 + 1] = y; } sg.attributes.position.needsUpdate = true; }
      smoke.visible = smM.opacity > 0.01;
      if (gt(dt) && dirty) { dirty = false; prodM.color.copy(X.col("#d98c8c")).lerp(X.col("#7a3f22"), smk * 0.8 + (ph >= 4 && stg >= 2 ? 0.1 : 0)); drawHMI(); }
    },
    read() {
      const r = [["Ангилал", g ? `${cls} (pH₄₅ ${nf(g.p45, 2)}, pH₂₄ ${nf(g.p24, 2)})` : "—"]];
      if (jn) r.push(["Давс / NaNO₂", `${nf(jn.salt, 2)} % / ${nf(jn.nit, 0)} мг/кг`], ["Тогтоосон уусмал", nf(jn.ir, 1), "%"]);
      if (ph >= 3) r.push(["Давсны жигдрэл U", nf(U * 100, 0), "%"]);
      r.push(["Голын T", nf(Tn[0], 1), "°C"], ["Хугацаа (хөтөлбөр)", nf(tt, 0), "мин"], ["Масс алдагдал", nf((evap + CL) * 100, 1), "%"]);
      if (jn && ph >= 4) r.push(["Гарц", nf(jn.mass * (1 - evap - CL), 1), "%"], ["БаП", nf(bap, 2), "мкг/кг"]);
      return r;
    },
    busy: () => run,
    snap: () => ({ seed, ph, run, stg, ts: r3(ts), tt: r3(tt), evap: r3(evap * 1e4) / 1e4, CL: r3(CL * 1e4) / 1e4, bap: r3(bap), smk: r3(smk), Tn: Array.from(Tn, r3), hist: hist.slice(-300) }),
    load(s) {
      if (!s) return; seed = (+s.seed >>> 0) || seed; ph = clamp(s.ph | 0, 0, 5); run = !!s.run && ph === 4; stg = clamp(s.stg | 0, 0, PROG.length - 1);
      ts = num(s.ts, 0, 1e4, 0); tt = num(s.tt, 0, 1e4, 0); evap = num(s.evap, 0, 0.5, 0); CL = num(s.CL, 0, 0.5, 0); bap = num(s.bap, 0, 1e3, 0); smk = num(s.smk, 0, 1, 0);
      const tn = Array.isArray(s.Tn) ? s.Tn : []; for (let i = 0; i < NT; i++) Tn[i] = num(tn[i], -20, 150, 4); hist = arrN(s.hist, 600, 3); lastH = hist.length ? hist[hist.length - 1][0] : -1;
      g = ph >= 1 ? genPH() : null; cls = g ? clsOf(g) : ""; jn = null; if (ph >= 2) doInj(); if (ph >= 3) diffuse(+P.hrs); placeProd(); setChart(); dirty = true;
    },
    dispose() { stx.dispose(); sg.dispose(); smM.dispose(); },
  };
  return I;
};

/* ======================= bake — фаринограф, исгэлт, жигнэлт ======================= */
M.bake = (X) => {
  const P = X.p, NB = 14, Tb = new Float64Array(NB), Tq = new Float64Array(NB), wv = new Float64Array(NB);
  let ph = 0, run = false, t = 0, far = null, fh = [], V = 1, vmax = 3, coll = false, ph2 = [], bk = [], lastH = -1, tb = 0, B = 0, loss = 0, Vb = 1, skin = 0, res = null, ang = 0, dirty = true, fhDirty = true;
  const gt = gate(8), CPD = 2800, LAM = 2.26e6, KD = 0.4; // зуурмагийн c_p Ж/(кг·К), ууршилтын дулаан Ж/кг, k Вт/(м·К)
  /* ---- 3D ---- */
  const fg = new T.Group(); X.add(fg, -5.3, 0, -0.6); fg.add(X.rbox(2.4, 1.5, 1.9, 0.1, "#e7ebf1", { r: 0.5 })); X.tag(fg.children[0], "Фаринограф (ICC 115/1, AACC 54-21) — 300 г гурил, 30 °C");
  const bowl = X.box(1.4, 0.7, 1.0, "#9aa5b1", SS); bowl.position.set(0, 1.5, 0); fg.add(bowl);
  const doughM = own(X, "#efe2c2", { r: 0.8 }), dough = X.box(1.25, 0.5, 0.85, doughM); dough.position.set(0, 1.62, 0); dough.scale.y = 0.001; fg.add(dough);
  const blades = [-0.33, 0.33].map((x) => { const b = X.box(0.5, 0.08, 0.12, "#e5e7eb", SS); b.position.set(x, 2.05, 0); fg.add(b); return b; });
  const fmon = X.monitor({ w: 3.0, h: 1.8 }); X.add(fmon.g, -5.6, 0, -2.7); X.tag(fmon.mesh, "Фаринограммын дэлгэц: консистенц (FU) — хугацаа");
  const pr = new T.Group(); X.add(pr, -1.2, 0, -0.6); const prM = own(X, "#d8dee6", SS);
  for (const [w, h, d, x, y, z] of [[2.4, 0.1, 1.9, 0, 0, 0], [2.4, 0.1, 1.9, 0, 3.0, 0], [0.1, 3.0, 1.9, -1.15, 0, 0], [0.1, 3.0, 1.9, 1.15, 0, 0], [2.4, 3.0, 0.1, 0, 0, -0.9]]) { const b = X.box(w, h, d, prM); b.position.set(x, y, z); pr.add(b); }
  const glassF = X.box(2.4, 3.0, 0.04, X.glass()); glassF.position.set(0, 0, 0.95); glassF.renderOrder = 2; pr.add(glassF); X.tag(pr.children[2], "Исгэх шүүгээ: T ба RH удирдлагатай");
  [0.9, 2.0].forEach((y) => { const s = X.box(2.2, 0.04, 1.6, "#94a3b8", SS); s.position.y = y; pr.add(s); });
  const pans = imesh(X, new T.BoxGeometry(0.85, 0.35, 0.5).translate(0, 0.175, 0), own(X, "#475569", { m: 0.6, r: 0.4 }), 4, pr);
  const loafG = new T.SphereGeometry(0.5, 20, 12, 0, TAU, 0, Math.PI / 2), loafM = own(X, "#efe2c2", { r: 0.75 }), loaves = imesh(X, loafG, loafM, 4, pr);
  const ov = new T.Group(); X.add(ov, 3.6, 0, -0.6); const ovM = own(X, "#374151", { m: 0.5, r: 0.45 });
  for (const [w, h, d, x, y, z] of [[3.6, 0.3, 2.4, 0, 0, 0], [3.6, 0.3, 2.4, 0, 2.3, 0], [0.3, 2.3, 2.4, -1.65, 0.3, 0], [0.3, 2.3, 2.4, 1.65, 0.3, 0], [3.6, 2.3, 0.2, 0, 0.3, -1.1]]) { const b = X.box(w, h, d, ovM); b.position.set(x, y, z); ov.add(b); }
  X.tag(ov.children[0], "Тавцант зуух (чулуун тавцан, уур оруулагчтай)"); const glow = own(X, "#3b0d0d", { e: "#ff6a1a", ei: 0 }), inner = X.box(3.0, 0.04, 2.0, glow); inner.position.y = 2.25; ov.add(inner);
  const deck = X.box(3.0, 0.08, 2.0, "#78716c", { r: 0.9 }); deck.position.y = 0.3; ov.add(deck);
  const ovDoor = X.box(3.6, 2.3, 0.06, X.glass()); ovDoor.position.set(0, 0.3, 1.2); ovDoor.renderOrder = 2; ov.add(ovDoor);
  const opan = X.box(1.2, 0.45, 0.7, "#475569", { m: 0.6, r: 0.4 }); opan.position.set(0, 0.38, 0); ov.add(opan);
  const crustM = own(X, "#efe2c2", { r: 0.7 }), oloaf = new T.Mesh(loafG, crustM); oloaf.position.set(0, 0.83, 0); ov.add(oloaf); oloaf.scale.set(1.2, 0.3, 0.7);
  const tp = X.tube([[0.4, 0.9, 0], [0.9, 1.6, 0.6], [1.6, 2.7, 1.2]], 0.02, "#f59e0b"); ov.add(tp); X.tag(tp, "Голын T-ийн зонд (термопар)");
  const hmi = X.screen(2.6, 1.3, { px: 640 }); hmi.mesh.position.set(3.6, 3.35, 0.0); X.g.add(hmi.mesh); X.add(X.box(2.7, 0.08, 0.3, "#1f2937"), 3.6, 2.68, 0.0);
  /* ---- загвар ---- */
  function farPar() { const p = +P.prot, wa = 36 + 1.5 * p + 0.9 * 7, dev = +P.water - wa, ddt = Math.max(0.8, 1.0 + 0.8 * (p - 9)), stb = Math.max(1, 1.5 + 1.6 * (p - 9) - 0.15 * Math.abs(dev)), mti = clamp(110 - 12 * (p - 9) + 3 * Math.max(0, dev), 15, 140);
    const cpk = 500 - 20 * dev, b = 30 + 2.5 * (15 - p), s = mti / 5, d0 = Math.max(0.3, stb - b / s - 0.3 * ddt); return { wa, dev, ddt, stb, mti, cpk, b, s, d0 }; }
  const Cat = (q, tm) => tm <= q.ddt ? q.cpk * (1 - Math.exp(-3 * tm / q.ddt)) / 0.9502 : tm <= q.ddt + q.d0 ? q.cpk : q.cpk - q.s * (tm - q.ddt - q.d0);
  function farEval() { const q = far; let arr = null, dep = null; for (let tm = 0; tm <= 20; tm += 0.05) { const top = Cat(q, tm) + q.b; if (arr == null && top >= 500) arr = tm; if (arr != null && dep == null && top < 500 && tm > q.ddt) dep = tm; }
    const pk = Cat(q, q.ddt + q.d0), m5 = pk - Cat(q, q.ddt + 5); q.arr = arr; q.dep = dep; q.stbM = arr != null && dep != null ? dep - arr : null; q.mtiM = m5; q.waC = +P.water + (pk - 500) / 20; q.pk = pk; }
  const vCap = () => { const q = far || farPar(); return 2.6 + 0.18 * (+P.prot - 9) - 0.4 * Math.abs(q.dev) / 5; };
  const fT = (T) => Math.exp(-(((T - 36) / 9) ** 2)); // мөөгөнцрийн CO₂ ялгаруулалтын температурын хамаарал (сургалтын)
  function stepProof(m) { const r = 0.035 * Math.pow(+P.yeast / 2, 0.8) * fT(+P.tp); V += r * m * Math.max(0, 1 - ((V - 1) / (vmax * 1.3 - 1)) ** 2); if (+P.rh < 70) skin += m * (70 - +P.rh) / 600;
    t += m; if (!coll && V > vmax * 1.08) { coll = true; V *= 0.8; X.note("Хэт исгэлт — зуурмаг суув (хийн хадгалах чадвар хэтэрсэн)", true); }
    if (t - lastH >= 0.5) { lastH = t; ph2.push([r3(t), r3(V)]); if (P.cv === "proof") X.plot(0, t, V); dirty = true; } if (t > 240) { run = false; } }
  const geo = () => { const vol = (+P.mass / 1000) / 1150 * Math.max(1, V), R = Math.sqrt(vol / (Math.PI * 0.22)); return { vol, R }; };
  function bakeInit() { Tb.fill(+P.tp); wv.fill(0); tb = 0; B = 0; loss = 0; Vb = V; bk = []; lastH = -1; }
  function stepBake(m) {
    const { R } = geo(), dr = R / (NB - 1), a = 6e-7, To = +P.ov, hE = 25 + 4 * 0.9 * 5.67e-8 * Math.pow((To + Tb[NB - 1]) / 2 + 273, 3); let left = m * 60;
    while (left > 1e-6) { const dts = Math.min(2, left); left -= dts; const A = a * dts / (dr * dr);
      for (let i = 0; i < NB; i++) { const Tm1 = i ? Tb[i - 1] : Tb[1], Tp1 = i < NB - 1 ? Tb[i + 1] : Tb[NB - 2] + 2 * dr * hE / KD * (To - Tb[NB - 1]);
        Tq[i] = Tb[i] + A * (i === 0 ? 2 * (Tp1 - 2 * Tb[0] + Tm1) : (Tp1 - 2 * Tb[i] + Tm1) + (Tp1 - Tm1) / (2 * i)); }
      for (let i = 0; i < NB; i++) { const outer = i >= NB - 3; if (Tq[i] > 100 && !(outer && wv[i] >= 0.3)) { if (outer) wv[i] += CPD * (Tq[i] - 100) / LAM; Tq[i] = 100; } } Tb.set(Tq);
      const Ts = Tb[NB - 1]; if (Ts > 105) B += dts / 60 * 0.02 * Math.exp(-100000 / RG * (1 / (Ts + 273.15) - 1 / 423.15)); }
    let ev = 0, w = 0; for (let i = 0; i < NB; i++) { const wi = i + 0.5; ev += wv[i] * wi; w += wi; } loss = ev / w * 100;
    tb += m; Vb = V * (1 + 0.2 * (1 - Math.exp(-tb / 3)) * (skin > 0.3 ? 0.5 : 1) * (coll ? 0.3 : 1));
    if (tb - lastH >= 0.5) { lastH = tb; bk.push([r3(tb), r3(Tb[0]), r3(Tb[NB - 1])]); if (P.cv === "bake") { X.plot(0, tb, Tb[0]); X.plot(1, tb, Tb[NB - 1]); } dirty = true; }
    if (Tb[0] >= 97 || tb > 90) { run = false; ph = 6; finish(); }
  }
  const Lstar = () => 80 - 48 * (1 - Math.exp(-B));
  function finish() {
    const sv = Vb / 1.15 / (1 - loss / 100), Ls = Lstar(), pw = V / vmax, okP = pw >= 0.85 && pw <= 1.0 && !coll, okL = Ls >= 45 && Ls <= 60, okW = loss >= 8 && loss <= 14;
    res = { sv, Ls, pw }; X.step(4); X.step(5);
    X.row(["Жигнэлт", `${nf(+P.ov, 0)} °C`, nf(tb, 1), `гол ${nf(Tb[0], 1)} °C`, nf(sv, 2), `L* ${nf(Ls, 0)}, алдагдал ${nf(loss, 1)} %, хуваарь ${nf(pw * 100, 0)} % V_max`]);
    X.result(`<b>Фаринограф:</b> шингээлт ${nf(far.waC, 1)} % (500 FU), DDT ${nf(far.ddt, 1)} мин, тогтвортой ${far.stbM != null ? nf(far.stbM, 1) : "—"} мин, MTI ${nf(far.mtiM, 0)} FU. <b>Исгэлт:</b> V/V₀ ${nf(V, 2)} (хадгалах чадварын ${nf(pw * 100, 0)} %)${coll ? " — <b>суусан</b>" : okP ? " — зөв" : pw < 0.85 ? " — <b>дутуу исгэсэн</b>" : ""}. <b>Жигнэлт:</b> ${nf(tb, 0)} мин, хальс L* ${nf(Ls, 0)} ${okL ? "(алтан шаргал)" : Ls < 45 ? "(<b>хэт бор</b>)" : "(<b>цайвар</b>)"}, жигнэлтийн алдагдал ${nf(loss, 1)} %${okW ? "" : " (<b>8–14 %-аас гадуур</b>)"}, хувийн эзлэхүүн ${nf(sv, 2)} см³/г. ${okP && okL && okW ? "Талх стандартын шаардлага хангана." : "Технологийн горимыг засна уу."}`);
  }
  /* ---- дэлгэц ---- */
  function drawFar() { const c = fmon.ctx, W = fmon.W, H = fmon.H, L0 = 70, B0 = H - 50, w = W - L0 - 20, h = B0 - 60; c.fillStyle = "#fffef7"; c.fillRect(0, 0, W, H);
    txt(c, "Фаринограмм · FU", 20, 28, { px: 26, w: 800, c: "#1e293b" }); c.strokeStyle = "#e2e8f0"; c.lineWidth = 1.5;
    for (let f = 0; f <= 800; f += 100) { const y = B0 - f / 800 * h; c.beginPath(); c.moveTo(L0, y); c.lineTo(L0 + w, y); c.stroke(); if (f % 200 === 0) txt(c, String(f), L0 - 8, y, { px: 18, a: "right", c: "#64748b" }); }
    for (let m = 0; m <= 20; m += 2) { const x = L0 + m / 20 * w; txt(c, String(m), x, B0 + 22, { px: 18, a: "center", c: "#64748b" }); }
    c.strokeStyle = "#dc2626"; c.setLineDash([10, 6]); c.beginPath(); c.moveTo(L0, B0 - 500 / 800 * h); c.lineTo(L0 + w, B0 - 500 / 800 * h); c.stroke(); c.setLineDash([]);
    c.fillStyle = "rgba(37,99,235,0.35)"; c.beginPath(); fh.forEach(([tm, cc], i) => { const x = L0 + tm / 20 * w, y = B0 - clamp(cc + far.b, 0, 800) / 800 * h; i ? c.lineTo(x, y) : c.moveTo(x, y); });
    for (let i = fh.length - 1; i >= 0; i--) { const [tm, cc] = fh[i]; c.lineTo(L0 + tm / 20 * w, B0 - clamp(cc - far.b, 0, 800) / 800 * h); } c.closePath(); c.fill();
    c.strokeStyle = "#1d4ed8"; c.lineWidth = 3; c.beginPath(); fh.forEach(([tm, cc], i) => { const x = L0 + tm / 20 * w, y = B0 - clamp(cc, 0, 800) / 800 * h; i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke(); fmon.refresh(); }
  function drawHMI() {
    const rows = ph <= 2 ? [["Фаринограф", ph === 1 ? `${nf(t, 1)} / 20 мин` : ph === 2 ? "дууссан" : "бэлэн"], ["Ус нэмсэн", `${nf(+P.water, 1)} %`], ["Шингээлт (500 FU)", far && ph === 2 ? `${nf(far.waC, 1)} %` : "—"], ["DDT / тогтвортой", far && ph === 2 ? `${nf(far.ddt, 1)} / ${far.stbM != null ? nf(far.stbM, 1) : "—"} мин` : "—"]]
      : ph <= 4 ? [["Исгэлт", `${nf(t, 0)} мин, ${nf(+P.tp, 0)} °C / ${nf(+P.rh, 0)} %`], ["V/V₀", nf(V, 2), coll ? "#fca5a5" : null], ["Хадгалах чадвар V_max", nf(vmax, 2)], ["Гадаргуу", skin > 0.3 ? "хальс үүссэн" : "хэвийн", skin > 0.3 ? "#fbbf24" : null]]
        : [["Зуух / хугацаа", `${nf(+P.ov, 0)} °C / ${nf(tb, 1)} мин`], ["Гол / гадаргуу", `${nf(Tb[0], 1)} / ${nf(Tb[NB - 1], 0)} °C`, Tb[0] >= 96 ? "#7dffb2" : "#fca5a5"], ["Хальсны L*", nf(Lstar(), 0)], ["Жигнэлтийн алдагдал", `${nf(loss, 1)} %`]];
    hmi.set((c, W, H) => board(c, W, H, ph <= 2 ? "Зуурмагийн реологи" : ph <= 4 ? "Исгэх шүүгээ" : "Тавцант зуух", rows));
  }
  function visuals() { const s = Math.cbrt(Math.max(1, ph >= 5 ? Vb : V)); for (let i = 0; i < 4; i++) { const x = -0.5 + (i % 2) * 1.0, y = i < 2 ? 0.94 : 2.04; put(pans, i, x, y, 0); if (ph >= 5) hide(loaves, i); else put(loaves, i, x, y + 0.33, 0, 0.82 * s * 0.75, 0.35 * s, 0.48 * s * 0.75); }
    pans.instanceMatrix.needsUpdate = loaves.instanceMatrix.needsUpdate = true; oloaf.visible = ph >= 5; const sv = Math.cbrt(Math.max(1, Vb)); oloaf.scale.set(1.15 * sv * 0.7, 0.42 * sv, 0.68 * sv * 0.7);
    crustM.color.copy(X.col("#efe2c2")).lerp(X.col("#7c3f12"), clamp(1 - Math.exp(-B), 0, 1)); glow.emissiveIntensity = ph >= 5 ? clamp((+P.ov - 150) / 110, 0.2, 1) * 1.6 : 0.15; dough.scale.y = ph >= 1 ? 1 : 0.001; }
  function setChart() {
    if (P.cv === "proof") { X.chartCfg({ x: "Исгэлт, мин", y: "Эзлэхүүн V/V₀", type: "line", series: [{ n: "V/V₀", c: "#16a34a" }], lines: [{ y: vmax, n: "хадгалах чадвар V_max", c: "#e11d48" }, { y: vmax * 0.85, n: "0.85·V_max", c: "#f59e0b" }] }); X.plotSet(0, ph2); }
    else if (P.cv === "bake") { X.chartCfg({ x: "Жигнэлт, мин", y: "Температур, °C", type: "line", series: [{ n: "Гол", c: "#e11d48" }, { n: "Гадаргуу", c: "#f59e0b" }], lines: [{ y: 96, n: "96 °C", c: "#16a34a" }, { y: 100, n: "100 °C", c: "#64748b" }] }); X.plotSet(0, bk.map((p) => [p[0], p[1]])); X.plotSet(1, bk.map((p) => [p[0], p[2]])); }
    else { X.chartCfg({ x: "Холилт, мин", y: "Консистенц, FU", type: "line", series: [{ n: "Төв", c: "#1d4ed8" }, { n: "Зурвасын дээд", c: "#93c5fd" }, { n: "доод", c: "#93c5fd" }], lines: [{ y: 500, n: "500 FU", c: "#dc2626" }] });
      X.plotSet(0, fh); X.plotSet(1, fh.map((p) => [p[0], r3(p[1] + (far ? far.b : 0))])); X.plotSet(2, fh.map((p) => [p[0], r3(p[1] - (far ? far.b : 0))])); }
  }
  function farStep(m) { t += m; if (t - lastH >= 0.1) { lastH = t; const c = r3(Cat(far, t)); fh.push([r3(t), c]); if (P.cv === "far") { X.plot(0, t, c); X.plot(1, t, c + far.b); X.plot(2, t, c - far.b); } fhDirty = true; }
    if (t >= 20) { run = false; ph = 2; farEval(); X.step(0); X.step(1); X.row(["Фаринограф", `${nf(+P.water, 1)} % ус`, nf(far.ddt, 1), `пик ${nf(far.pk, 0)} FU`, "—", `шингээлт ${nf(far.waC, 1)} %, тогтвортой ${far.stbM != null ? nf(far.stbM, 1) : "—"} мин, MTI ${nf(far.mtiM, 0)} FU`]); } }
  function clearAll() { ph = 0; run = false; t = 0; far = null; fh = []; V = 1; coll = false; ph2 = []; bk = []; lastH = -1; tb = 0; B = 0; loss = 0; Vb = 1; skin = 0; res = null; Tb.fill(30); wv.fill(0); vmax = vCap(); }

  const I = {
    title: "Гурилан бүтээгдэхүүн: фаринограф, исгэлтийн хий хадгалалт, жигнэлтийн дулаан дамжуулалт",
    goal: "Фаринографаар гурилын <b>усны шингээлт (500 FU)</b>, хөгжих хугацаа (DDT), тогтвортой байдал, MTI-г тодорхойлж зуурмагийн усыг тохируулах; исгэх шүүгээний T, RH, мөөгөнцрийн хэмжээгээр <b>V/V₀</b>-г гурилын хий хадгалах чадварт тохируулж хэт исгэлтээс сэргийлэх; зуухны T-аар голын T 96–98 °C хүрэх хугацаа, <b>хальсны өнгө (L*)</b>, <b>жигнэлтийн алдагдлыг</b> тооцох.",
    kit: ["Фаринограф (Брабендер төрлийн), 300 г хэмжүүр, 30 °C термостат", "Буфер бюретка (ус нэмэх)", "Исгэх шүүгээ (T, RH)", "Тавцант зуух, термопартай зонд", "Талхны хэв, жин, өнгө хэмжигч (L*a*b*)"],
    theory: "<p><b>Фаринограф</b> (ICC 115/1): зуурмагийн эсэргүүцлийг Брабендерийн нэгжээр (FU) бичнэ. Шингээлт — оргил 500 FU байх усны хэмжээ (гурилын 14 % чийгт); 1 % ус ≈ 20 FU. Хөгжих хугацаа (DDT) — оргил хүртэл; тогтвортой байдал — муруйн дээд ирмэг 500 FU-г давж ирсэн ба буцаж огтолсон хоорондох хугацаа; MTI — оргилоос 5 минутын дараах бууралт. Уураг ба цавуулаг их бол шингээлт, DDT, тогтвортой байдал өснө.</p>" +
      "<p><b>Исгэлт:</b> мөөгөнцрийн CO₂ ялгаруулалт T-ийн оптимум ≈ 35–38 °C; зуурмаг хийг цавуулгийн торонд хадгална. V/V₀ хадгалах чадвараас (V<sub>max</sub>) хэтэрвэл тор урагдаж зуурмаг сууна. RH &lt; 70 % үед гадаргуу хатаж хальс үүсэн зуухны өсөлтийг бууруулна.</p>" +
      "<p><b>Жигнэлт:</b> ∂T/∂t = α(∂²T/∂r² + (1/r)·∂T/∂r), гадаргуу −k·∂T/∂r = h<sub>эфф</sub>(T<sub>зуух</sub> − T<sub>s</sub>), h<sub>эфф</sub> = h<sub>конв</sub> + 4εσT³. Дотоод хэсэг 100 °C-д ус ууршиж тавцан үүсгэнэ (алдагдал = c<sub>p</sub>·ΔT/λ); хатсан гадна давхарга 100 °C-аас халж Майярын урвалаар бор өнгө үүснэ: dB/dt = k·e<sup>−E/R(1/T − 1/T<sub>ref</sub>)</sup>, L* = 80 − 48(1 − e<sup>−B</sup>). Голын T 96–98 °C хүрмэгц бэлэн. Коэффициентүүд — сургалтын утга.</p>",
    safety: "Зуурагчийн хутгуур эргэж байхад тагийг бүү нээ; зуухны хаалга, тавцан, хэв 200 °C-аас халуун — дулаан тэсвэртэй бээлий; уур оруулахад нүүрээ ойртуулахгүй; гурилын тоос — амьсгалын замын харшил, тэсрэх тоосны эрсдэл (ATEX) — цэвэрлэгээг соруулагчаар.",
    steps: ["Фаринографаар 20 минутын холилт хийж фаринограмм авна", "Шингээлт, DDT, тогтвортой байдал, MTI-г уншиж зуурмагийн усыг тохируулна", "Исгэх T, RH, мөөгөнцрийг сонгож исгэнэ", "V/V₀-г хадгалах чадвартай харьцуулж зууханд хийнэ", "Голын T 96–98 °C хүртэл жигнэнэ", "Хальсны өнгө, алдагдал, хувийн эзлэхүүнийг дүгнэнэ"],
    params: [
      { k: "prot", n: "Гурилын уураг (N × 5.7)", u: "%", min: 9, max: 15, step: 0.1, v: 12 },
      { k: "water", n: "Нэмэх ус (гурилын жинд)", u: "%", min: 50, max: 72, step: 0.5, v: 58 },
      { k: "yeast", n: "Шинэ мөөгөнцөр", u: "%", min: 0.5, max: 4, step: 0.1, v: 2 },
      { k: "tp", n: "Исгэх T", u: "°C", min: 24, max: 42, step: 0.5, v: 35 },
      { k: "rh", n: "Исгэх RH", u: "%", min: 50, max: 95, step: 1, v: 80 },
      { k: "ov", n: "Зуухны T", u: "°C", min: 180, max: 260, step: 5, v: 220 },
      { k: "mass", n: "Зуурмагийн жин", u: "г", min: 300, max: 1000, step: 10, v: 550 },
      { k: "spd", n: "Хугацааны хурд", u: "мин/с", min: 0.5, max: 10, step: 0.5, v: 2 },
      { k: "cv", n: "График", opts: [["far", "Фаринограмм"], ["proof", "Исгэлт V/V₀"], ["bake", "Жигнэлтийн T"]], v: "far" },
    ],
    actions: [{ k: "far", n: "Фаринограф эхлүүлэх", pri: true, icon: "play" }, { k: "wa", n: "Усыг шингээлтэд тохируулах", icon: "drop" }, { k: "proof", n: "Исгэх шүүгээнд оруулах", icon: "timer" },
      { k: "bake", n: "Зууханд хийх", icon: "fire" }, { k: "skip", n: "Үе шатыг хурдан гүйлгэх", icon: "zap" }],
    chart: { x: "Холилт, мин", y: "Консистенц, FU", type: "line", series: [{ n: "Төв" }, { n: "Зурвасын дээд" }, { n: "доод" }] },
    cols: ["Үе шат", "Нөхцөл", "Хугацаа, мин", "Гол үзүүлэлт", "V/V₀ / см³/г", "Тэмдэглэл"],
    view: { pos: [-0.4, 7.6, 12.6], target: [-0.6, 1.5, -0.6] },
    reset() { clearAll(); far = farPar(); vmax = vCap(); far = null; visuals(); setChart(); drawHMI(); fhDirty = true; X.result(null); },
    onParam(k) {
      if (k === "cv") { setChart(); return; }
      if ((k === "prot" || k === "water") && ph <= 2) { vmax = vCap(); if (ph === 2 && k === "water") X.note("Усыг өөрчилсөн — фаринографыг дахин эхлүүлж шалгана"); if (ph === 2) { ph = 0; far = null; fh = []; t = 0; fhDirty = true; setChart(); } }
      if ((k === "prot" || k === "water") && ph >= 3) X.note("Зуурмаг бэлтгэгдсэн — дараагийн багцад нөлөөлнө");
      dirty = true;
    },
    onAction(k) {
      if (k === "far") { if (ph >= 1) { X.note(ph === 1 ? "Фаринограф ажиллаж байна" : "Фаринограммыг авсан — усыг өөрчилбөл дахин эхэлнэ"); return; } far = farPar(); fh = []; t = 0; lastH = -1; ph = 1; run = true; if (P.cv !== "far") X.setParam("cv", "far"); setChart(); }
      else if (k === "wa") { if (ph !== 2) { X.note("Эхлээд фаринограмм авна", true); return; } const w = Math.round(far.waC * 2) / 2; X.setParam("water", clamp(w, 50, 72)); vmax = vCap();
        X.note(`Ус ${nf(w, 1)} % болгосон — зуурмаг 500 FU-д тохирно`); far = farPar(); farEval(); }
      else if (k === "proof") { if (ph !== 2) { X.note(ph < 2 ? "Эхлээд фаринограмм авна" : "Исгэлт эхэлсэн", ph < 2); return; } far = farPar(); farEval(); vmax = vCap(); ph = 3; run = true; t = 0; V = 1; coll = false; skin = 0; ph2 = []; lastH = -1; X.step(2); if (P.cv !== "proof") X.setParam("cv", "proof"); setChart(); }
      else if (k === "bake") { if (ph !== 3 && ph !== 4) { X.note(ph < 3 ? "Эхлээд исгэнэ" : "Жигнэж байна/дууссан", ph < 3); return; } const pw = V / vmax;
        X.row(["Исгэлт", `${nf(+P.tp, 0)} °C, RH ${nf(+P.rh, 0)} %`, nf(t, 0), `мөөгөнцөр ${nf(+P.yeast, 1)} %`, nf(V, 2), `${coll ? "суусан" : pw < 0.85 ? "дутуу" : "зөв"} (${nf(pw * 100, 0)} % V_max)${skin > 0.3 ? ", хальс үүссэн" : ""}`]);
        X.step(3); ph = 5; run = true; bakeInit(); if (P.cv !== "bake") X.setParam("cv", "bake"); setChart(); }
      else if (k === "skip") { if (!run) { X.note("Явж буй үе шат алга"); return; }
        if (ph === 1) { while (run) farStep(0.1); setChart(); } else if (ph === 3) { const tt = t + 30; while (run && t < tt) stepProof(0.1); setChart(); } else if (ph === 5) { for (let i = 0; i < 2000 && run; i++) stepBake(0.05); setChart(); } }
      dirty = true; fhDirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); const m = dt * +P.spd;
      if (run) { if (ph === 1) farStep(m); else if (ph === 3) stepProof(m); else if (ph === 5) stepBake(m); }
      if (ph === 1) { ang += dt * 9; blades[0].rotation.y = ang; blades[1].rotation.y = -ang * 1.5; }
      if (gt(dt)) { if (dirty) { dirty = false; visuals(); drawHMI(); } if (fhDirty && far) { fhDirty = false; drawFar(); } }
    },
    read() {
      const r = [];
      if (far && ph >= 2) r.push(["Шингээлт (500 FU)", nf(far.waC, 1), "%"], ["DDT / тогтвортой", `${nf(far.ddt, 1)} / ${far.stbM != null ? nf(far.stbM, 1) : "—"}`, "мин"], ["MTI", nf(far.mtiM, 0), "FU"]);
      r.push(["V/V₀ (V_max)", `${nf(V, 2)} (${nf(vmax, 2)})`]);
      if (ph >= 5) r.push(["Голын / гадаргуугийн T", `${nf(Tb[0], 1)} / ${nf(Tb[NB - 1], 0)}`, "°C"], ["Жигнэлтийн хугацаа", nf(tb, 1), "мин"], ["Хальсны L*", nf(Lstar(), 0)], ["Алдагдал", nf(loss, 1), "%"]);
      if (res) r.push(["Хувийн эзлэхүүн", nf(res.sv, 2), "см³/г"]);
      return r;
    },
    busy: () => run,
    snap: () => ({ ph, run, t: r3(t), V: r3(V), coll, skin: r3(skin), tb: r3(tb), B: r3(B), Tb: Array.from(Tb, r3), wv: Array.from(wv, (v) => Math.round(v * 1e5) / 1e5), fh: fh.slice(-220), ph2: ph2.slice(-300), bk: bk.slice(-300) }),
    load(s) {
      if (!s) return; ph = clamp(s.ph | 0, 0, 6); run = !!s.run && (ph === 1 || ph === 3 || ph === 5); t = num(s.t, 0, 1e3, 0); V = num(s.V, 1, 6, 1); coll = !!s.coll; skin = num(s.skin, 0, 10, 0); tb = num(s.tb, 0, 200, 0); B = num(s.B, 0, 50, 0);
      const a = Array.isArray(s.Tb) ? s.Tb : [], w = Array.isArray(s.wv) ? s.wv : []; for (let i = 0; i < NB; i++) { Tb[i] = num(a[i], -10, 400, 30); wv[i] = num(w[i], 0, 1, 0); }
      fh = arrN(s.fh, 220, 2); ph2 = arrN(s.ph2, 300, 2); bk = arrN(s.bk, 300, 3); far = ph >= 1 ? farPar() : null; if (far && ph >= 2) farEval(); vmax = vCap();
      lastH = ph === 1 ? (fh.length ? fh[fh.length - 1][0] : -1) : ph <= 4 ? (ph2.length ? ph2[ph2.length - 1][0] : -1) : (bk.length ? bk[bk.length - 1][0] : -1);
      if (ph >= 5) { let ev = 0, ww = 0; for (let i = 0; i < NB; i++) { ev += wv[i] * (i + 0.5); ww += i + 0.5; } loss = ev / ww * 100; Vb = V * (1 + 0.2 * (1 - Math.exp(-tb / 3)) * (skin > 0.3 ? 0.5 : 1) * (coll ? 0.3 : 1)); }
      res = null; if (ph === 6) { const pw = V / vmax; res = { sv: Vb / 1.15 / (1 - loss / 100), Ls: Lstar(), pw }; }
      setChart(); dirty = true; fhDirty = true;
    },
    dispose() {},
  };
  return I;
};

/* ======================= fruit — бланшлах, шүүс шахах, Brix ба хүчил, холих ======================= */
M.fruit = (X) => {
  const P = X.p;
  // [нэр, Brix, титрлэгдэх хүчил г/100 г, хүчлийн коэф. г/мэкв, Y₀ (ферментгүй), ΔY (пектиназ), өнгө, Codex min Brix (null — заагаагүй)]
  const FR = { sbt: ["Чацаргана", 10.5, 2.4, 0.067, 0.66, 0.14, "#f59e0b", null], apple: ["Алим", 12.5, 0.55, 0.067, 0.72, 0.10, "#e9d57a", 10.0], cur: ["Үхрийн нүд", 14.5, 3.0, 0.064, 0.58, 0.20, "#5b1a3a", 11.0], car: ["Лууван", 8.5, 0.12, 0.064, 0.52, 0.12, "#f97316", null] };
  const PT = { apple: ["Алимны шүүс (12.0 °Bx, 0.50 %)", 12.0, 0.5], syr: ["Элсэн чихрийн сироп (65 °Bx)", 65, 0], wat: ["Ус", 0, 0] };
  let seed = 1, bl = null, bh = [], pr = null, ph_ = [], bx = null, mx = null, dirty = true, ang = 0;
  const fr = () => FR[P.fr] || FR.sbt, gt = gate(8), low = isLow();
  /* ---- 3D ---- */
  const BX = -5.2; X.tag(X.add(X.rbox(3.0, 1.6, 2.0, 0.06, "#c3cbd4", SS), BX, 0, -0.6), "Бланшлагч: халуун ус эсвэл ханасан уур (T удирдлагатай)");
  const watM = own(X, "#7dd3fc", { op: 0.55, r: 0.1 }), wat = X.add(X.box(2.7, 0.05, 1.7, watM), BX, 1.45, -0.6);
  const steam = X.bubbles({ x: BX, z: -0.6, r: 1.0, y0: 1.5, y1: 3.2, size: 0.09, n: low ? 14 : 26, speed: 0.6, color: "#f8fafc" });
  const bask = new T.Group(); X.add(bask, BX, 2.4, -0.6); const bm = X.box(1.6, 0.06, 1.1, "#94a3b8", SS); bask.add(bm); X.tag(bm, "Торон сагс — шоо хэсгүүд");
  [[-0.8, 0], [0.8, 0]].forEach(([x]) => { const s = X.box(0.04, 0.5, 1.1, "#94a3b8", SS); s.position.x = x; bask.add(s); });
  const cubeM = own(X, "#f59e0b", { r: 0.6 }), cubes = imesh(X, new T.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), cubeM, 36, bask);
  const PX = -0.9; X.tag(X.add(X.box(2.6, 0.3, 1.8, "#475569", SS), PX, 0, -0.6), "Хидравлик тавцант шахуурга (даавуун багцтай)");
  [-1.15, 1.15].forEach((x) => X.add(X.cyl(0.09, 0.09, 3.6, "#9ca3af", SS), PX + x, 0, -0.6)); X.add(X.box(2.6, 0.3, 1.0, "#475569", SS), PX, 3.6, -0.6);
  const platen = X.add(X.box(2.0, 0.2, 1.4, "#64748b", SS), PX, 2.6, -0.6), stackM = own(X, "#e8dcc0", { r: 0.9 }), stack = imesh(X, new T.BoxGeometry(1.8, 1, 1.3).translate(0, 0.5, 0), stackM, 6);
  const tray = X.add(X.box(2.4, 0.08, 1.7, "#cbd5e1", SS), PX, 0.3, -0.6);
  const jug = X.vessel("beaker", { r: 0.55, h: 1.1, color: "#f59e0b", level: 0, op: 0.8 }); X.add(jug.g, PX + 1.9, 0, 0.6); X.tag(jug.glass, "Шүүсний хэмжүүр сав — гарц");
  const jf = dots(X, [[PX + 1.2, 0.36, -0.6], [PX + 1.6, 0.36, 0.0], [PX + 1.9, 1.1, 0.6], [PX + 1.9, 0.5, 0.6]], 12, "#f59e0b", 0.05);
  const rf = X.device({ w: 1.3, h: 0.9, d: 0.9, color: "#e5e7eb", screen: { w: 0.95, h: 0.42, px: 320 } }); X.add(rf.g, 2.6, 0, 0.4); X.tag(rf.g.children[0], "Дижитал рефрактометр (°Bx, T нөхөлттэй/нөхөлтгүй)");
  const stn = X.stand(4.2); X.add(stn.g, 4.6, 0, -0.4); const bur = X.vessel("burette", { r: 0.09, h: 3.0, color: "#e0f2fe", level: 0.9, op: 0.6, marks: 50 }); stn.clamp(3.0, 1.2).add(bur.g); bur.g.position.y = -1.5;
  X.tag(bur.glass, "Бюретка — 0.1 н NaOH, фенолфталеин (pH 8.1)"); const flask = X.vessel("flask", { r: 0.45, h: 0.9, color: "#fde68a", level: 0.35, op: 0.7 }); X.add(flask.g, 4.75, 0, -0.4);
  const mixT = X.vessel("beaker", { r: 0.75, h: 1.6, color: "#f59e0b", level: 0, op: 0.8 }); X.add(mixT.g, 6.6, 0, 0.4); X.tag(mixT.glass, "Холих сав — нектар/шүүсний холимог");
  const hmi = stand(X, 2.8, 1.8, 0.3, 700); X.add(hmi.g, 1.8, 0, -2.6);
  /* ---- загвар ---- */
  // хавтангийн цувааны коэффициент (төв ба дундаж): C_n = 4 sinλ/(2λ + sin2λ), дундаж — C_n·sinλ/λ
  function slab(Bi) { const l = slabEig(Bi, 6); return l.map((x) => ({ l: x, c: 4 * Math.sin(x) / (2 * x + Math.sin(2 * x)), m: 4 * Math.sin(x) / (2 * x + Math.sin(2 * x)) * Math.sin(x) / x })); }
  const PODK = [[0.85, 0.25, 150e3], [0.15, 0.012, 120e3]]; // фракц, k(90 °C) 1/с, Ea Ж/моль (сургалтын)
  function blInit() { const a = +P.cube / 1000, L = a / 2, k = 0.5, h = P.med === "st" ? 5000 : 600; bl = { t: 0, a, L, Bi: h * L / k, terms: slab(h * L / k), alpha: 1.4e-7, Tm: P.med === "st" ? 100 : +P.bt, T0: 15, Tc: 15, Tmean: 15, i1: 0, i2: 0, vc: 1, tex: 1, run: true, dur: +P.btime }; bh = []; }
  function blStep(s) { // s — секунд
    const B = bl; let left = Math.min(s, B.dur - B.t); while (left > 1e-9) { const h = Math.min(0.5, left); left -= h; B.t += h; const Fo = B.alpha * B.t / (B.L * B.L);
      let tc = 0, tm = 0; for (const q of B.terms) { const e = Math.exp(-q.l * q.l * Fo); tc += q.c * e; tm += q.m * e; } tc = clamp(tc, 0, 1); tm = clamp(tm, 0, 1);
      B.Tc = B.Tm + (B.T0 - B.Tm) * tc ** 3; B.Tmean = B.Tm + (B.T0 - B.Tm) * tm ** 3; const Tk = B.Tc + 273.15, Tmk = B.Tmean + 273.15;
      B.i1 += h * PODK[0][1] * Math.exp(-PODK[0][2] / RG * (1 / Tk - 1 / 363.15)); B.i2 += h * PODK[1][1] * Math.exp(-PODK[1][2] / RG * (1 / Tk - 1 / 363.15));
      const kl = (P.med === "st" ? 0.15 : 1) * 0.015 / (B.a * 1000), kt = 5e-4 * Math.exp(-60e3 / RG * (1 / Tmk - 1 / 368.15)); B.vc *= Math.exp(-(kl + kt) * h); B.tex *= Math.exp(-h * 2e-3 * Math.exp(-90e3 / RG * (1 / Tmk - 1 / 373.15)));
      if (!bh.length || B.t - bh[bh.length - 1][0] >= 2) { bh.push([r3(B.t), r3(B.Tc), r3(pod() * 100)]); if (P.cv === "bl") { X.plot(0, B.t, B.Tc); X.plot(1, B.t, pod() * 100); } dirty = true; } }
    if (B.t >= B.dur - 1e-9) { B.run = false; const p = pod() * 100;
      X.row(["Бланшлалт", `${P.med === "st" ? "уур 100" : "ус " + nf(B.Tm, 0)} °C, ${nf(+P.cube, 0)} мм, ${nf(B.dur, 0)} с`, `гол ${nf(B.Tc, 1)} °C`, `POD ${nf(p, 1)} %`, `C ${nf(B.vc * 100, 0)} %`, `Bi ${nf(B.Bi, 1)}, бат бөх ${nf(B.tex * 100, 0)} %, ${p <= 5 ? "POD сөрөг" : "POD ЭЕРЭГ"}`]); X.step(0); } }
  const pod = () => bl ? PODK[0][0] * Math.exp(-bl.i1) + PODK[1][0] * Math.exp(-bl.i2) : 1;
  function prInit() { const f = fr(), dose = +P.enz, fe = (1 - Math.exp(-dose / 60)) * Math.exp(-(((+P.mt - 45) / 12) ** 2)); pr = { t: 0, Ym: clamp(f[4] + f[5] * fe, 0.3, 0.92), k: 0.12 * Math.pow(+P.pp / 4, 0.6) * (1 + 0.6 * fe), dur: +P.pt, Y: 0, run: true, fe }; ph_ = []; }
  function prStep(m) { const R = pr; R.t = Math.min(R.dur, R.t + m); R.Y = R.Ym * (1 - Math.exp(-R.k * R.t));
    if (!ph_.length || R.t - ph_[ph_.length - 1][0] >= 0.5) { ph_.push([r3(R.t), r3(R.Y * 100)]); if (P.cv === "pr") X.plot(0, R.t, R.Y * 100); dirty = true; }
    if (R.t >= R.dur) { R.run = false; X.row(["Шахалт", `${nf(+P.pp, 1)} бар, ${nf(R.dur, 0)} мин`, `пектиназ ${nf(+P.enz, 0)} г/т, ${nf(+P.mt, 0)} °C`, `Y ${nf(R.Y * 100, 1)} %`, `Y_max ${nf(R.Ym * 100, 1)} %`, `шахдас ${nf((1 - R.Y) * 100, 1)} %`]); X.step(1); } }
  function measure() { const r = rng(seed ^ 0x51), f = fr(), Bt = f[1] * (1 + (pr ? 0.02 * pr.fe : 0)) + (r() - 0.5) * 0.4, A = f[2] * (1 + (r() - 0.5) * 0.08), Ts = +P.ts;
    const raw = Bt - 0.065 * (Ts - 20), V = A * 10 / (0.1 * f[3] * 100); bx = { Bt, A, Ts, raw, corr: raw + 0.065 * (Ts - 20), V, ratio: Bt / A }; }
  function blend() { const p = PT[P.pt2] || PT.apple, B = bx.corr, A = bx.A, R = +P.ratio, den = (B - p[1]) - R * (A - p[2]); let x = Math.abs(den) > 1e-9 ? (B - R * A) / den : NaN;
    const ok = Number.isFinite(x) && x >= 0 && x <= 0.95; x = clamp(fin(x, 0), 0, 0.95); const Bm = B * (1 - x) + p[1] * x, Am = A * (1 - x) + p[2] * x; mx = { x, Bm, Am, ok, R, p }; }
  /* ---- дэлгэц, график ---- */
  function visuals() { const f = fr(), down = bl && bl.run ? 1 : 0; bask.position.y = lerp(2.4, 1.35, down); steam.set(bl && bl.run ? (P.med === "st" ? 0.9 : 0.35) : 0); cubeM.color.copy(X.col(f[6])).lerp(X.col("#a3a3a3"), bl ? (1 - bl.tex) * 0.6 : 0);
    const sc = clamp(+P.cube / 20, 0.25, 1.5) * 0.16; for (let i = 0; i < 36; i++) put(cubes, i, -0.6 + (i % 6) * 0.24, 0.04, -0.4 + ((i / 6) | 0) * 0.16, sc, sc, sc); cubes.instanceMatrix.needsUpdate = true;
    const comp = pr ? pr.Y / Math.max(0.3, pr.Ym) : 0; platen.position.y = 2.6 - comp * 0.9; for (let i = 0; i < 6; i++) put(stack, i, PX, 0.38 + i * (0.36 - comp * 0.14), -0.6, 1, 0.3 - comp * 0.12, 1); stack.instanceMatrix.needsUpdate = true;
    jug.setLevel(pr ? pr.Y * 1.05 : 0); jug.setColor(f[6], 0.85); mixT.setLevel(mx ? 0.7 : 0); mixT.setColor(f[6], 0.85); flask.setColor(bx ? "#fbcfe8" : "#fde68a");
    stackM.color.copy(X.col("#e8dcc0")).lerp(X.col(f[6]), 0.35); rf.scr.set(bx ? [`${nf(P.tc ? bx.corr : bx.raw, 1)} °Bx`, `${nf(bx.Ts, 1)} °C ${P.tc ? "нөхсөн" : ""}`] : ["— °Bx"]); }
  function drawHMI() { const f = fr(), rows = [["Бланш: гол T / POD", bl ? `${nf(bl.Tc, 1)} °C / ${nf(pod() * 100, 1)} %` : "—", bl && pod() <= 0.05 ? "#7dffb2" : null], ["C аминдэм / бат бөх", bl ? `${nf(bl.vc * 100, 0)} / ${nf(bl.tex * 100, 0)} %` : "—"],
    ["Шахалтын гарц", pr ? `${nf(pr.Y * 100, 1)} % (${nf(pr.t, 0)} мин)` : "—"], ["Brix (засвартай) / хүчил", bx ? `${nf(bx.corr, 2)} / ${nf(bx.A, 2)} %` : "—"], ["Brix/хүчил", bx ? nf(bx.ratio, 1) : "—"], ["Холих хэсэг", mx ? `${nf(mx.x * 100, 1)} % → ${nf(mx.Bm, 1)} °Bx` : "—", mx && !mx.ok ? "#fca5a5" : null]];
    hmi.scr.set((c, W, H) => board(c, W, H, `Жимс, ногоо · ${f[0]}`, rows)); }
  function setChart() {
    if (P.cv === "pr") { X.chartCfg({ x: "Шахалт, мин", y: "Шүүсний гарц, %", type: "line", series: [{ n: "Y(t)", c: "#f59e0b" }], lines: pr ? [{ y: pr.Ym * 100, n: "Y_max", c: "#16a34a" }] : [] }); X.plotSet(0, ph_); }
    else if (P.cv === "mix") { const p = PT[P.pt2] || PT.apple; X.chartCfg({ x: "Холих хэсгийн хувь, %", y: "Brix/хүчил", type: "line", series: [{ n: "Харьцаа", c: "#7c3aed" }, { n: "Шийд", c: "#e11d48" }], lines: [{ y: +P.ratio, n: "зорилт", c: "#16a34a" }] });
      if (bx) { const pts = []; for (let x = 0; x <= 0.95 + 1e-9; x += 0.025) { const a = bx.A * (1 - x) + p[2] * x; pts.push([r3(x * 100), r3(Math.min(200, (bx.corr * (1 - x) + p[1] * x) / Math.max(1e-3, a)))]); } X.plotSet(0, pts); X.plotSet(1, mx ? [[r3(mx.x * 100), r3(mx.Bm / Math.max(1e-3, mx.Am))]] : []); } else { X.plotSet(0, []); X.plotSet(1, []); } }
    else { X.chartCfg({ x: "Бланшлалт, с", y: "T, °C · POD, %", type: "line", series: [{ n: "Голын T, °C", c: "#e11d48" }, { n: "POD үлдэгдэл, %", c: "#2563eb" }], lines: [{ y: 5, n: "POD ≤ 5 %", c: "#16a34a" }] });
      X.plotSet(0, bh.map((p) => [p[0], p[1]])); X.plotSet(1, bh.map((p) => [p[0], p[2]])); }
  }
  function verdict() { if (!bx || !mx) return; const f = fr(), p = pod() * 100, cdx = f[7];
    X.result(`<b>${f[0]}:</b> бланшлалт ${bl ? `POD ${nf(p, 1)} % ${p <= 5 ? "(сөрөг)" : "(<b>эерэг — хугацааг уртасга</b>)"}, C аминдэм ${nf(bl.vc * 100, 0)} %` : "хийгээгүй"}; шахалтын гарц ${pr ? nf(pr.Y * 100, 1) : "—"} %${pr && pr.fe < 0.2 ? " (пектиназгүй — бага)" : ""}. Рефрактометр ${nf(bx.raw, 2)} °Bx @ ${nf(bx.Ts, 1)} °C → 20 °C-д ${nf(bx.corr, 2)} °Bx; хүчил ${nf(bx.A, 2)} % (${nf(bx.V, 2)} мл 0.1 н NaOH); Brix/хүчил ${nf(bx.ratio, 1)}. ${mx.p[0]}-аас ${nf(mx.x * 100, 1)} % нэмж ${nf(mx.Bm, 1)} °Bx, хүчил ${nf(mx.Am, 2)} %${mx.ok ? ` — харьцаа ${nf(mx.R, 0)}` : " — <b>зорилтод хүрэхгүй</b>, өөр холих бүрэлдэхүүн сонго"}. ${cdx ? `Codex STAN 247: 100 % шүүсний доод Brix ${nf(cdx, 1)} — ${bx.corr >= cdx ? "хангана" : "<b>хангахгүй</b>"}.` : "Codex STAN 247-д доод Brix заагаагүй — дотоод стандарт (сургалтын)."}`); }

  const I = {
    title: "Жимс, хүнсний ногоо: бланшлалт (POD), шүүс шахалтын гарц, Brix ба хүчлийн тохируулга",
    goal: "Шоо хэсгийн <b>голын T</b>-г Bi тоотой шийдээр тооцож <b>пероксидаз (POD)</b> идэвхгүй болох бланшлалтын хамгийн бага хугацааг олох, C аминдэмийн алдагдлыг ус ба уураар харьцуулах; пектиназ, нухашны T, даралтаар <b>шүүсний гарц</b>ыг тодорхойлох; рефрактометрийн уншилтыг <b>20 °C-д засаж</b>, титрлэгдэх хүчлээр <b>Brix/хүчлийн харьцаа</b>г тооцож холих хувийг гаргах.",
    kit: ["Бланшлагч (ус/уур), торон сагс, термопар", "Гваяколын сорил (POD)", "Нухагч, пектиназ, хидравлик тавцант шахуурга", "Дижитал рефрактометр (ICUMSA)", "Бюретка, 0.1 н NaOH, фенолфталеин", "Холих сав, жин"],
    theory: "<p><b>Бланшлалт:</b> шоо (тал a) — гурван хавтангийн үржвэр: θ<sub>төв</sub> = [Σ C<sub>n</sub>·e<sup>−λ<sub>n</sub>²Fo</sup>]³, λ<sub>n</sub>·tanλ<sub>n</sub> = Bi = hL/k, C<sub>n</sub> = 4 sinλ<sub>n</sub>/(2λ<sub>n</sub> + sin2λ<sub>n</sub>), Fo = αt/L², L = a/2. Ус h ≈ 600, уур h ≈ 5000 Вт/(м²·К). POD — дулаанд мэдрэг (85 %) ба тэсвэртэй (15 %) изоферментүүд: A = Σ f<sub>i</sub>·exp(−∫k<sub>i</sub>(T)dt), k = k<sub>ref</sub>·e<sup>−E/R(1/T − 1/T<sub>ref</sub>)</sup>. POD ≤ 5 % (гваякол сөрөг) бол хангалттай. C аминдэм усанд уусаж (∝ 1/a) ба дулаанаар задарна.</p>" +
      "<p><b>Шахалт:</b> Y(t) = Y<sub>max</sub>(1 − e<sup>−kt</sup>), k ∝ P<sup>0.6</sup>; пектиназ (оптимум ≈ 45 °C) пектины зуурамтгай байдлыг бууруулж Y<sub>max</sub>-ыг өсгөнө.</p>" +
      "<p><b>Brix:</b> хугарлын илтгэгч T өсөхөд буурна — ICUMSA засвар ≈ +0.065 °Bx/°C (20 °C-аас дээш). Титрлэгдэх хүчил = V·N·f·100/m (f — алимны хүчил 0.067, нимбэгний 0.064 г/мэкв). Холих: (B₁(1−x) + B₂x)/(A₁(1−x) + A₂x) = R → x = (B₁ − R·A₁)/[(B₁ − B₂) − R(A₁ − A₂)]. Codex STAN 247-2005: сэргээсэн алимны шүүс ≥ 10.0, үхрийн нүдний ≥ 11.0 °Bx. Коэффициентүүд — сургалтын утга.</p>",
    safety: "Уур, буцалж буй ус — нүүр, гараа хамгаал, сагсыг бариултай өргө; шахуургын тавцангийн доор гар хийхгүй, хамгаалалтын хаалттай ажиллуул; NaOH — нүдний шил, бээлий; пектиназын нунтгийг амьсгалахаас сэргийл (харшил).",
    steps: ["Хэсгийн хэмжээ, орчин, T, хугацааг сонгож бланшлана", "Голын T ба POD үлдэгдлээр бланшлалтын хүрэлцээг шалгана", "Пектиназ, нухашны T, даралтаар шахаж гарцыг тодорхойлно", "Рефрактометрийн уншилтыг 20 °C-д засаж, хүчлийг титрлэнэ", "Brix/хүчлийн зорилтод хүрэх холих хувийг тооцно"],
    params: [
      { k: "fr", n: "Түүхий эд", opts: Object.keys(FR).map((k) => [k, FR[k][0]]), v: "sbt" },
      { k: "cube", n: "Шоо хэсгийн хэмжээ", u: "мм", min: 5, max: 30, step: 1, v: 12 },
      { k: "med", n: "Бланшлах орчин", opts: [["wat", "Халуун ус"], ["st", "Ханасан уур (100 °C)"]], v: "wat" },
      { k: "bt", n: "Усны T", u: "°C", min: 80, max: 100, step: 1, v: 95 },
      { k: "btime", n: "Бланшлах хугацаа", u: "с", min: 30, max: 600, step: 10, v: 180 },
      { k: "enz", n: "Пектиназ", u: "г/т", min: 0, max: 200, step: 5, v: 60 },
      { k: "mt", n: "Нухашны T", u: "°C", min: 15, max: 60, step: 1, v: 45 },
      { k: "pp", n: "Шахах даралт", u: "бар", min: 1, max: 8, step: 0.5, v: 4 },
      { k: "pt", n: "Шахах хугацаа", u: "мин", min: 5, max: 60, step: 1, v: 30 },
      { k: "ts", n: "Дээжийн T (рефрактометр)", u: "°C", min: 15, max: 30, step: 0.5, v: 25 },
      { k: "tc", n: "Рефрактометрийн T нөхөлт", bool: true, v: false },
      { k: "pt2", n: "Холих бүрэлдэхүүн", opts: Object.keys(PT).map((k) => [k, PT[k][0]]), v: "apple" },
      { k: "ratio", n: "Зорилтот Brix/хүчил", min: 4, max: 30, step: 0.5, v: 8 },
      { k: "cv", n: "График", opts: [["bl", "Бланшлалт: T ба POD"], ["pr", "Шахалтын гарц"], ["mix", "Холих харьцаа"]], v: "bl" },
    ],
    actions: [{ k: "bl", n: "Бланшлах", pri: true, icon: "fire" }, { k: "pr", n: "Нухаш шахах", icon: "play" }, { k: "bx", n: "Brix ба хүчил хэмжих", icon: "search" }, { k: "mix", n: "Холих хувийг тооцох", icon: "flask" }, { k: "skip", n: "Ажиллаж буйг дуусгах", icon: "timer" }],
    chart: { x: "Бланшлалт, с", y: "T, °C · POD, %", type: "line", series: [{ n: "Голын T" }, { n: "POD" }] },
    cols: ["Алхам", "Нөхцөл", "Хэмжилт 1", "Хэмжилт 2", "Хэмжилт 3", "Тэмдэглэл"],
    view: { pos: [0.4, 7.6, 12.8], target: [0.2, 1.3, -0.4] },
    reset() { seed = newSeed(); bl = pr = bx = mx = null; bh = []; ph_ = []; visuals(); drawHMI(); setChart(); X.result(null); },
    onParam(k) { if (k === "cv") { setChart(); return; } if (k === "fr") { bx = mx = null; } if ((k === "pt2" || k === "ratio") && bx) { blend(); verdict(); } if (k === "ts" && bx) { measure(); if (mx) blend(); } if (k === "ratio" || k === "pt2") setChart(); dirty = true; },
    onAction(k) {
      if (k === "bl") { if (bl && bl.run) { X.note("Бланшлалт явж байна"); return; } blInit(); if (P.cv !== "bl") X.setParam("cv", "bl"); setChart(); }
      else if (k === "pr") { if (pr && pr.run) { X.note("Шахалт явж байна"); return; } prInit(); if (P.cv !== "pr" && !(bl && bl.run)) X.setParam("cv", "pr"); setChart(); }
      else if (k === "bx") { if (!pr || pr.Y < 0.005) { X.note("Эхлээд шахаж шүүс авна", true); return; } measure(); X.step(3); X.row(["Brix, хүчил", `дээж ${nf(bx.Ts, 1)} °C`, `${nf(bx.raw, 2)} → ${nf(bx.corr, 2)} °Bx`, `NaOH ${nf(bx.V, 2)} мл`, `хүчил ${nf(bx.A, 2)} %`, `Brix/хүчил ${nf(bx.ratio, 1)}${P.tc ? "" : " (засварыг гараар хийсэн)"}`]); }
      else if (k === "mix") { if (!bx) { X.note("Эхлээд Brix ба хүчлийг хэмжинэ", true); return; } blend(); X.step(4); X.row(["Холих", mx.p[0], `x = ${nf(mx.x * 100, 1)} %`, `${nf(mx.Bm, 2)} °Bx`, `${nf(mx.Am, 2)} %`, mx.ok ? `Brix/хүчил ${nf(mx.Bm / mx.Am, 1)}` : "зорилтод хүрэхгүй"]); if (P.cv !== "mix") X.setParam("cv", "mix"); setChart(); verdict(); }
      else if (k === "skip") { let any = false; if (bl && bl.run) { blStep(1e4); any = true; } if (pr && pr.run) { prStep(1e3); any = true; } if (!any) X.note("Ажиллаж буй процесс алга"); setChart(); }
      dirty = true;
    },
    tick(dt) { dt = clamp(fin(dt), 0, 0.05); if (bl && bl.run) blStep(dt * 20); if (pr && pr.run) prStep(dt * 2); jf.set(pr && pr.run ? 1 : 0); jf.step(dt, 1.2);
      if (gt(dt) && dirty) { dirty = false; visuals(); drawHMI(); } },
    read() { const r = []; if (bl) r.push(["Голын T", nf(bl.Tc, 1), "°C"], ["POD үлдэгдэл", nf(pod() * 100, 1), "%"], ["C аминдэм", nf(bl.vc * 100, 0), "%"], ["Bi", nf(bl.Bi, 1)]);
      if (pr) r.push(["Шахалтын гарц", nf(pr.Y * 100, 1), "%"]); if (bx) r.push(["Brix (20 °C)", nf(bx.corr, 2), "°Bx"], ["Титрлэгдэх хүчил", nf(bx.A, 2), "%"], ["Brix/хүчил", nf(bx.ratio, 1)]); if (mx) r.push(["Холих хэсэг", nf(mx.x * 100, 1), "%"]); return r; },
    busy: () => !!(bl && bl.run || pr && pr.run),
    snap: () => ({ seed, bl: bl ? { t: r3(bl.t), i1: r3(bl.i1), i2: r3(bl.i2), vc: r3(bl.vc), tex: r3(bl.tex), run: bl.run, dur: bl.dur } : null, bh: bh.slice(-300), pr: pr ? { t: r3(pr.t), run: pr.run } : null, ph: ph_.slice(-200), bx: !!bx, mx: !!mx }),
    load(s) {
      if (!s) return; seed = (+s.seed >>> 0) || seed; bh = arrN(s.bh, 300, 3); ph_ = arrN(s.ph, 200, 2);
      if (s.bl && typeof s.bl === "object") { blInit(); bl.dur = num(s.bl.dur, 1, 3600, bl.dur); bl.t = num(s.bl.t, 0, bl.dur, 0); bl.i1 = num(s.bl.i1, 0, 1e4, 0); bl.i2 = num(s.bl.i2, 0, 1e4, 0); bl.vc = num(s.bl.vc, 0, 1, 1); bl.tex = num(s.bl.tex, 0, 1, 1); bl.run = !!s.bl.run && bl.t < bl.dur;
        const Fo = bl.alpha * bl.t / (bl.L * bl.L); let tc = 0; for (const q of bl.terms) tc += q.c * Math.exp(-q.l * q.l * Fo); bl.Tc = bl.Tm + (bl.T0 - bl.Tm) * clamp(tc, 0, 1) ** 3; bh = arrN(s.bh, 300, 3); } else bl = null;
      if (s.pr && typeof s.pr === "object") { const ph0 = ph_; prInit(); ph_ = ph0; pr.t = num(s.pr.t, 0, pr.dur, 0); pr.Y = pr.Ym * (1 - Math.exp(-pr.k * pr.t)); pr.run = !!s.pr.run && pr.t < pr.dur; } else pr = null;
      bx = null; mx = null; if (s.bx && pr) { measure(); if (s.mx) blend(); } setChart(); dirty = true; if (mx) verdict();
    },
    dispose() {},
  };
  return I;
};

/* ======================= ferm — тараг, айраг, хоормог: хүчил үүсэх, pH, °T ======================= */
M.ferm = (X) => {
  const P = X.p;
  // [нэр, буферийн үржвэр, pH₀, A (сүүн хүчил max, ммоль/л), μ_opt (ммоль/(л·ц)), T_opt, w, λ_opt (ц), спирт max % v/v, Codex TA min %, Codex спирт min %, хөрөнгөний хүчил ммоль/л]
  const PR = { yog: ["Тараг (үнээний сүү; S. thermophilus + L. bulgaricus)", 1.0, 6.65, 150, 26, 43, 6.5, 0.9, 0, 0.6, 0, 0], air: ["Айраг (гүүний сүү; сүүн хүчлийн нян + мөөгөнцөр)", 0.45, 7.0, 120, 9, 30, 9, 1.5, 2.5, 0.7, 0.5, 95],
    hoor: ["Хоормог (тэмээний сүү)", 0.85, 6.55, 130, 8, 32, 9, 2.0, 0.8, 0.6, 0, 90] };
  const GB = [[6.9, 26], [5.4, 34], [4.6, 48]], PKL = 3.86, AG = { no: ["Бүлэхгүй", 1.0], lo: ["Бага (≈ 1000 удаа/өдөр)", 1.12], hi: ["Их (≈ 5000 удаа/өдөр)", 1.28] };
  let run = false, on = false, cool = false, done = 0, t = 0, te = 0, Tp = 30, hist = [], lastH = -1, stor = null, dirty = true, pl = 0, B0 = 0;
  const pr = () => PR[P.pr] || PR.yog, ag = () => AG[P.ag] || AG.no, gt = gate(8);
  const a = (pH, pK) => 1 / (1 + Math.pow(10, pK - pH));
  const neg = (pH, LA, sc) => GB.reduce((s, [k, c]) => s + c * sc * a(pH, k), 0) + LA * a(pH, PKL);
  const setB = () => { const q = pr(); B0 = neg(q[2], 0, q[1]) - Math.pow(10, -q[2]) * 1e3; };
  // цэнэгийн тэнцвэр: B + [H⁺] = Σ C·α(pH) + LA·α_L(pH) → pH (хоёртын хуваалт)
  const pHof = (LA) => { const sc = pr()[1]; return bisect((x) => B0 + Math.pow(10, -x) * 1e3 - neg(x, LA, sc), 2.5, 8.5, 48); };
  const T0 = () => GB.reduce((s, [k, c]) => s + c * pr()[1] * (a(8.3, k) - a(pr()[2], k)), 0);
  /* ---- 3D ---- */
  const FX = -3.6; X.tag(X.add(X.cyl(1.0, 1.0, 2.6, "#cfd6de", SS), FX, 0.5, -0.8), "Исгэх сав — хүрэмтэй, хутгууртай (тараг)");
  X.add(X.cyl(1.0, 0.25, 0.45, "#cfd6de", SS), FX, 3.1, -0.8); X.add(X.cyl(0.25, 0.25, 0.5, "#475569", SS), FX, 3.5, -0.8);
  [[-0.7, -0.7], [0.7, -0.7], [0, 0.85]].forEach(([x, z]) => X.add(X.cyl(0.06, 0.06, 0.55, "#94a3b8", SS), FX + x, 0, -0.8 + z));
  const sight = X.add(X.cyl(0.32, 0.32, 0.06, "#0f172a"), FX, 1.9, 0.22); sight.rotation.x = Math.PI / 2; const liqM = own(X, "#fbfaf5", { r: 0.4, e: "#fbfaf5", ei: 0.15 }), win = X.add(X.cyl(0.27, 0.27, 0.07, liqM), FX, 1.9, 0.23); win.rotation.x = Math.PI / 2;
  X.tag(win, "Харах цонх — сүү/гель");
  const tray = X.add(X.box(2.6, 0.08, 1.6, "#e2e8f0"), -0.9, 0, 1.4); X.tag(tray, "Тогтоосон тараг — аяганд исгэх");
  const cupM = own(X, "#f8fafc", { r: 0.35 }), cups = imesh(X, new T.CylinderGeometry(0.2, 0.16, 0.38, 14).translate(0, 0.19, 0), cupM, 12);
  for (let i = 0; i < 12; i++) put(cups, i, -1.95 + (i % 6) * 0.42, 0.08, 1.05 + ((i / 6) | 0) * 0.6); cups.instanceMatrix.needsUpdate = true;
  const KX = 2.8, hx = new T.Group(); X.add(hx, KX, 0.7, -0.6);
  hx.add(X.box(2.0, 0.12, 1.6, "#92400e", { r: 0.8 })); [[-0.85, -0.65], [0.85, -0.65], [-0.85, 0.65], [0.85, 0.65]].forEach(([x, z]) => { const l = X.cyl(0.07, 0.07, 0.7, "#92400e", { r: 0.8 }); l.position.set(x, -0.7, z); hx.add(l); });
  const bagM = own(X, "#6b3f1d", { r: 0.85 }), bag = X.lathe([[0, 0], [0.7, 0.05], [1.0, 0.5], [1.05, 1.3], [0.9, 2.0], [0.45, 2.4], [0.3, 2.6], [0.32, 2.75]], bagM); bag.position.y = 0.12; hx.add(bag);
  X.tag(bag, "Хөхүүр — арьсан сав (айраг, хоормог исгэх)"); const pl0 = new T.Group(); pl0.position.y = 1.4; hx.add(pl0);
  const plg = X.cyl(0.05, 0.05, 3.0, "#a16207", { r: 0.7 }); pl0.add(plg); const pld = X.cyl(0.28, 0.28, 0.06, "#a16207", { r: 0.7 }); pl0.add(pld); X.tag(plg, "Бүлүүр — бүлэх (агааржуулалт, холилт)");
  const pm = X.device({ w: 1.2, h: 0.8, d: 0.7, color: "#e2e8f0", screen: { w: 0.9, h: 0.38, px: 320 } }); X.add(pm.g, 0.4, 0, -1.6); X.tag(pm.g.children[0], "pH метр ба титрлэгч (ISO/TS 11869)");
  const hmi = stand(X, 2.8, 1.8, 0.3, 700); X.add(hmi.g, 5.9, 0, 0.6, -0.5); const lbl = X.label("", [FX, 4.2, -0.8]);
  /* ---- загвар ---- */
  const mu = (T) => pr()[4] * ag()[1] * Math.exp(-(((T - pr()[5]) / pr()[6]) ** 2));
  const lam = () => pr()[7] * Math.pow(2 / clamp(+P.inoc, 0.5, 30), 0.3);
  const gomp = (A, m, l, x) => A * Math.exp(-Math.exp(m * Math.E / A * (l - x) + 1));
  function state(tE) { const q = pr(), LA0 = q[11] * +P.inoc / 100, LA = LA0 + gomp(q[3], q[4], lam(), tE) - gomp(q[3], q[4], lam(), 0), pH = pHof(LA), TA = T0() + LA;
    const n0 = Math.log10(Math.max(1, +P.inoc / 100 * 1e9)), lab = n0 + gomp(Math.max(0.1, 9.3 - n0), 1.1, lam(), tE), y0 = Math.log10(Math.max(1, +P.inoc / 100 * 2e7)), yst = q[8] > 0 ? y0 + gomp(Math.max(0.1, 7.2 - y0), 0.5 * ag()[1], lam() + 1, tE) : 0;
    const eth = q[8] > 0 ? gomp(q[8] * ag()[1] / 1.28, 0.12 * ag()[1], lam() + 3, tE) : 0, gel = P.pr === "yog" ? 420 * Math.pow(clamp((5.2 - pH) / 0.6, 0, 1), 1.3) : 0;
    return { LA, pH, TA, lab, yst, eth, gel, LAp: TA * 0.009 }; }
  let S = null;
  function step(h) { // h — цаг
    const Ta = cool ? 4 : +P.T; Tp += (Ta - Tp) * (1 - Math.exp(-h / (cool ? (P.cm === "ice" ? 0.5 : 2.0) : 0.3))); te += h * mu(Tp) / pr()[4]; t += h; S = state(te);
    if (t - lastH >= 0.1) { lastH = t; hist.push([r3(t), r3(S.pH), r3(S.TA), r3(S.lab), r3(S.yst), r3(Tp)]); if (hist.length > 500) hist.shift(); plotLast(); dirty = true; }
    if (!cool && S.pH <= +P.end) { if (P.auto) { cool = true; X.note(`pH ${nf(S.pH, 2)} — зорилтод хүрч хөргөлт эхэллээ`); } else if (done === 0) { done = 1; run = false; X.note(`pH ${nf(S.pH, 2)} — исгэлтийн төгсгөл. Хөргөнө үү.`); } }
    if (cool && Tp < 6) { run = false; done = 2; X.step(3); }
    if (t > 72) run = false;
  }
  function plotLast() { const p = hist[hist.length - 1]; if (!p) return; if (P.cv === "ph") X.plot(0, p[0], p[1]); else if (P.cv === "ta") X.plot(0, p[0], p[2]); else { X.plot(0, p[0], p[3]); if (pr()[8] > 0) X.plot(1, p[0], p[4]); } }
  function setChart() {
    const q = pr();
    if (P.cv === "ta") { X.chartCfg({ x: "Хугацаа, ц", y: "Титрлэгдэх хүчил, °T", type: "line", series: [{ n: "°T", c: "#e11d48" }], lines: [{ y: q[9] / 0.009, n: `Codex ≥ ${q[9]} % (сүүн хүчил)`, c: "#16a34a" }] }); X.plotSet(0, hist.map((p) => [p[0], p[2]])); }
    else if (P.cv === "cfu") { X.chartCfg({ x: "Хугацаа, ц", y: "lg КФН/мл", type: "line", series: [{ n: "Сүүн хүчлийн нян", c: "#2563eb" }, { n: "Мөөгөнцөр", c: "#f59e0b" }], lines: [{ y: 7, n: "10⁷", c: "#16a34a" }] }); X.plotSet(0, hist.map((p) => [p[0], p[3]])); X.plotSet(1, q[8] > 0 ? hist.map((p) => [p[0], p[4]]) : []); }
    else { X.chartCfg({ x: "Хугацаа, ц", y: "pH", type: "line", series: [{ n: "pH", c: "#7c3aed" }], lines: [{ y: +P.end, n: "төгсгөлийн pH", c: "#e11d48" }, { y: 4.6, n: "казеины изоэлектр цэг 4.6", c: "#94a3b8" }] }); X.plotSet(0, hist.map((p) => [p[0], p[1]])); }
  }
  function drawHMI() { const q = pr(), s = S || state(0), rows = [["Бүтээгдэхүүн", q[0].split(" (")[0]], ["Хугацаа / T", `${nf(t, 2)} ц / ${nf(Tp, 1)} °C`], ["pH", nf(s.pH, 2), s.pH <= +P.end ? "#7dffb2" : null], ["Хүчил", `${nf(s.TA, 0)} °T (${nf(s.LAp, 2)} %)`, s.LAp >= q[9] ? "#7dffb2" : "#fbbf24"],
    q[8] > 0 ? ["Спирт / мөөгөнцөр", `${nf(s.eth, 2)} % / 10^${nf(s.yst, 1)}`] : ["Гелийн хатуулаг G'", `${nf(s.gel, 0)} Па`], ["Сүүн хүчлийн нян", `10^${nf(s.lab, 1)} КФН/мл`]];
    hmi.scr.set((c, W, H) => board(c, W, H, cool ? "Хөргөлт" : run ? "Исгэлт явж байна" : "Исгэлтийн самбар", rows)); pm.scr.set([`pH ${nf(s.pH, 2)}`, `${nf(s.TA, 0)} °T`]); }
  function verdict() { const q = pr(), s = S || state(0), st = stor, okA = s.LAp >= q[9], okE = q[10] ? s.eth >= q[10] : true, okN = s.lab >= 7, okY = q[8] > 0 ? s.yst >= 4 : true;
    X.result(`<b>${q[0]}:</b> ${nf(+P.T, 1)} °C, ${P.pr === "yog" ? "эхлэл" : "хөрөнгө"} ${nf(+P.inoc, 1)} %, λ ≈ ${nf(lam() * pr()[4] / Math.max(1e-6, mu(+P.T)), 1)} ц. Исгэлт ${nf(t, 1)} ц: pH ${nf(s.pH, 2)}, ${nf(s.TA, 0)} °T = ${nf(s.LAp, 2)} % сүүн хүчил ${okA ? "✓" : "✗"} (Codex STAN 243 ≥ ${q[9]} %)` +
      (q[8] > 0 ? `, спирт ${nf(s.eth, 2)} % ${okE ? "✓" : "✗"}${q[10] ? ` (≥ ${q[10]} %)` : ""}, мөөгөнцөр 10^${nf(s.yst, 1)} ${okY ? "✓" : "✗"} (≥ 10⁴)` : `, гель G' ${nf(s.gel, 0)} Па`) + `, нян 10^${nf(s.lab, 1)} ${okN ? "✓" : "✗"} (≥ 10⁷).` +
      (st ? ` 24 ц хадгалсны дараа pH ${nf(st.pH, 2)} (${nf(st.TA, 0)} °T) — ${st.pH < 4.2 ? "<b>хэт исэлт</b>: хөргөлтийг хурдасга" : "дараах исэлт хэвийн"}.` : "") + ` ${okA && okE && okN && okY ? "Шаардлага хангана." : "Горимыг засна уу."}`); }
  function visuals() { const s = S || state(0), q = pr(); liqM.color.copy(X.col(P.pr === "yog" ? (s.gel > 50 ? "#f5f0e1" : "#fbfaf5") : "#eef2f7")); liqM.emissive.copy(liqM.color); cupM.color.copy(X.col(s.gel > 50 ? "#f1ead6" : "#f8fafc"));
    lbl.set(P.pr === "yog" ? "Идэвхтэй: исгэх сав" : "Идэвхтэй: хөхүүр"); lbl.show(true); bagM.color.copy(X.col(q[8] > 0 ? "#6b3f1d" : "#7c5a3a")); }
  function clearAll() { run = cool = on = false; done = 0; t = te = 0; Tp = +P.T; hist = []; lastH = -1; stor = null; setB(); S = state(0); }

  const I = {
    title: "Исгэлэн сүүн бүтээгдэхүүн: тараг, айраг, хоормогийн хүчил үүсгэлт, pH ба °T",
    goal: "Эхлэлийн (хөрөнгө) хэмжээ, температур, бүлэх эрчмээр <b>сүүн хүчил үүсэх муруй</b>г (Гомперц) загварчилж, сүүний <b>буферийн цэнэгийн тэнцвэр</b>ээр pH-ийг тооцох; °T-ийг титрлэж <b>Codex STAN 243</b>-ийн шаардлагатай (тараг ≥ 0.6 %, айраг ≥ 0.7 % сүүн хүчил, спирт ≥ 0.5 %) тулгах; төгсгөлийн pH-д хөргөж <b>дараах исэлт</b>ийг үнэлэх.",
    kit: ["Хүрэмтэй исгэх сав, аяга (тогтоосон тараг)", "Хөхүүр ба бүлүүр (айраг, хоормог)", "pH метр, автомат титрлэгч (0.1 н NaOH, pH 8.3)", "Эхлэлийн өсгөвөр (хоргүй, худалдааны) эсвэл хөрөнгө", "Термостат, хөргөгч"],
    theory: "<p><b>Хүчил үүсгэлт</b> (Цвитеринг-ийн өөрчилсөн Гомперц): LA(t) = LA₀ + A·exp{−exp[μ<sub>m</sub>e/A·(λ − t) + 1]}; температурын нөлөөг физиологийн хугацаагаар dτ/dt = μ(T)/μ<sub>opt</sub>, μ(T) = μ<sub>opt</sub>·exp[−((T − T<sub>opt</sub>)/w)²] (эмпирик). Термофил эхлэл (тараг) T<sub>opt</sub> ≈ 43 °C, айрагны мезофил бичил биет ≈ 25–30 °C.</p>" +
      "<p><b>pH:</b> сүүний буфер (фосфат pK ≈ 6.9, цитрат/коллоид кальцийн фосфат ≈ 5.4, казеины карбоксил ≈ 4.6) ба сүүн хүчил (pKa 3.86) — цэнэгийн тэнцвэр B + [H⁺] = Σ C<sub>i</sub>α<sub>i</sub>(pH) + LA·α<sub>L</sub>(pH). Казеин pH 5.2-оос доош нийлж гель үүсгэнэ (изоэлектр цэг 4.6). Гүүний сүүнд казеин бага тул буфер сул, гель үүсэхгүй.</p>" +
      "<p><b>Титрлэгдэх хүчил:</b> °T = 100 мл дээжийг pH 8.3 хүртэл саармагжуулах 0.1 н NaOH-ийн мл (ISO/TS 11869); 1 °T = 0.009 % сүүн хүчил; °T = °T₀ + LA (ммоль/л). Айрагт мөөгөнцөр спирт ба CO₂ үүсгэнэ; бүлэх нь агааржуулж холино. Тоон утга — сургалтын.</p>",
    safety: "Эхлэлийн өсгөвөр — зөвхөн хоргүй, худалдааны баталгаатай омог; савыг CIP-ээр угааж халдваргүйжүүлнэ; түүхий гүүний сүүг стандартын дагуу шалгана (бруцеллёз г.м.); NaOH уусмал — нүдний шил; айраг спирт агуулна — насанд хүрээгүй хүнд бүү өг.",
    steps: ["Бүтээгдэхүүн, эхлэл/хөрөнгө, температур, бүлэх эрчмийг сонгоно", "Исгэлтийг эхлүүлж pH ба °T-ийг хянана", "Төгсгөлийн pH-д хөргөнө", "Дээжийг pH, °T, спирт, нянгийн тоогоор шинжилнэ", "24 цагийн хадгалалтын дараах исэлтийг шалгаж Codex-той тулгана"],
    params: [
      { k: "pr", n: "Бүтээгдэхүүн", opts: Object.keys(PR).map((k) => [k, PR[k][0]]), v: "yog" },
      { k: "T", n: "Исгэх температур", u: "°C", min: 18, max: 46, step: 0.5, v: 43 },
      { k: "inoc", n: "Эхлэл / хөрөнгө", u: "%", min: 0.5, max: 30, step: 0.5, v: 2.5 },
      { k: "ag", n: "Бүлэх эрчим", opts: Object.keys(AG).map((k) => [k, AG[k][0]]), v: "no" },
      { k: "end", n: "Төгсгөлийн pH", min: 4.0, max: 5.0, step: 0.05, v: 4.6 },
      { k: "auto", n: "Төгсгөлд автоматаар хөргөх", bool: true, v: false },
      { k: "cm", n: "Хөргөх арга", opts: [["air", "Хөргөгч (агаар, τ ≈ 2 ц)"], ["ice", "Мөстэй ус (τ ≈ 0.5 ц)"]], v: "ice" },
      { k: "spd", n: "Хугацааны хурд", u: "ц/с", min: 0.1, max: 3, step: 0.1, v: 0.6 },
      { k: "cv", n: "График", opts: [["ph", "pH(t)"], ["ta", "°T(t)"], ["cfu", "Бичил биетний тоо"]], v: "ph" },
    ],
    actions: [{ k: "start", n: "Исгэлт эхлүүлэх", pri: true, icon: "play" }, { k: "skip", n: "Төгсгөлийн pH хүртэл гүйлгэх", icon: "timer" }, { k: "cool", n: "Хөргөх (4 °C)", icon: "drop" },
      { k: "meas", n: "Дээж шинжлэх", icon: "search" }, { k: "store", n: "24 ц хадгалах (4 °C)", icon: "check" }],
    chart: { x: "Хугацаа, ц", y: "pH", type: "line", series: [{ n: "pH" }] },
    cols: ["Хугацаа, ц", "T, °C", "pH", "°T", "Сүүн хүчил, %", "Тэмдэглэл"],
    view: { pos: [0.2, 7.2, 12.0], target: [-0.2, 1.4, -0.4] },
    reset() { clearAll(); visuals(); setChart(); drawHMI(); X.result(null); },
    onParam(k) {
      if (k === "cv") { setChart(); return; }
      if (k === "pr") { const q = pr(); X.setParam("T", q[5] === 43 ? 43 : 26); X.setParam("inoc", q[11] ? 15 : 2.5); if (on) X.note("Бүтээгдэхүүн солигдлоо — шинэ багц"); clearAll(); visuals(); setChart(); }
      if ((k === "T" || k === "inoc" || k === "ag") && !on) { S = state(0); }
      if (k === "end") setChart(); dirty = true;
    },
    onAction(k) {
      if (k === "start") { if (on) { X.note(run ? "Исгэлт явж байна" : "Багц дууссан — «Эхнээс» товчоор шинэ багц"); return; } setB(); Tp = +P.T; run = true; on = true; X.step(0); X.step(1); X.row([0, nf(+P.T, 1), nf(S.pH, 2), nf(S.TA, 0), nf(S.LAp, 2), `эхлэл ${nf(+P.inoc, 1)} %, ${ag()[0]}`]); }
      else if (k === "skip") { if (!on || cool || done) { X.note(!on ? "Исгэлт эхлээгүй" : "Исгэлтийн үе дууссан"); return; } for (let i = 0; i < 5000 && !cool && S.pH > +P.end && t < 72; i++) step(0.02); if (!cool && S.pH <= +P.end && !P.auto) { done = 1; run = false; } setChart(); }
      else if (k === "cool") { if (!on || cool) { X.note(!on ? "Исгэлт эхлээгүй" : "Хөргөж байна"); return; } cool = true; run = true; X.step(2); X.row([nf(t, 2), nf(Tp, 1), nf(S.pH, 2), nf(S.TA, 0), nf(S.LAp, 2), "хөргөлт эхэллээ"]); }
      else if (k === "meas") { if (!on) { X.note("Исгэлт эхлээгүй", true); return; } const q = pr(); X.row([nf(t, 2), nf(Tp, 1), nf(S.pH, 2), nf(S.TA, 0), nf(S.LAp, 2), q[8] > 0 ? `спирт ${nf(S.eth, 2)} %, мөөгөнцөр 10^${nf(S.yst, 1)}, нян 10^${nf(S.lab, 1)}` : `G' ${nf(S.gel, 0)} Па, нян 10^${nf(S.lab, 1)} КФН/мл`]); X.step(3); verdict(); }
      else if (k === "store") { if (!cool) { X.note("Эхлээд хөргөнө", true); return; } if (stor) { X.note("Хадгалалтыг аль хэдийн шалгасан"); return; } for (let i = 0; i < 4000 && run; i++) step(0.02);
        const t0 = t; while (t < t0 + 24) step(0.05); run = false; done = 2; stor = { pH: S.pH, TA: S.TA }; X.row([nf(t, 1), nf(Tp, 1), nf(S.pH, 2), nf(S.TA, 0), nf(S.LAp, 2), "24 ц, 4 °C хадгалсны дараа"]); X.step(4); setChart(); verdict(); }
      dirty = true;
    },
    tick(dt) { dt = clamp(fin(dt), 0, 0.05); if (run) { let h = dt * +P.spd; while (h > 1e-9 && run) { const s = Math.min(0.02, h); h -= s; step(s); } }
      pl += dt * (P.pr === "yog" ? 0 : ag()[1] > 1.2 ? 5 : ag()[1] > 1.05 ? 2.5 : 0) * (run ? 1 : 0); pl0.position.y = 1.4 + 0.35 * Math.sin(pl);
      if (gt(dt) && dirty) { dirty = false; visuals(); drawHMI(); } },
    read() { const s = S || state(0), q = pr(), r = [["Хугацаа", nf(t, 2), "ц"], ["Температур", nf(Tp, 1), "°C"], ["pH", nf(s.pH, 2)], ["Титрлэгдэх хүчил", `${nf(s.TA, 0)} °T / ${nf(s.LAp, 2)} %`], ["Сүүн хүчлийн нян", `10^${nf(s.lab, 1)}`, "КФН/мл"]];
      if (q[8] > 0) r.push(["Спирт", nf(s.eth, 2), "% v/v"], ["Мөөгөнцөр", `10^${nf(s.yst, 1)}`, "КФН/мл"]); else r.push(["Гелийн G'", nf(s.gel, 0), "Па"]); return r; },
    busy: () => run,
    snap: () => ({ run, on, cool, done, t: r3(t), te: r3(te), Tp: r3(Tp), hist: hist.slice(-300), stor }),
    load(s) {
      if (!s) return; run = !!s.run; on = !!s.on || num(s.t, 0, 200, 0) > 0; cool = !!s.cool; done = clamp(s.done | 0, 0, 2); t = num(s.t, 0, 200, 0); te = num(s.te, 0, 200, 0); Tp = num(s.Tp, -5, 60, +P.T); hist = arrN(s.hist, 500, 6); lastH = hist.length ? hist[hist.length - 1][0] : -1;
      stor = s.stor && typeof s.stor === "object" ? { pH: num(s.stor.pH, 2, 8, 4.5), TA: num(s.stor.TA, 0, 400, 100) } : null; setB(); S = state(te); setChart(); dirty = true; if (stor) verdict();
    },
    dispose() {},
  };
  return I;
};

/* ======================= dry — нимгэн давхаргын хатаалтын кинетик, aw, чанар ======================= */
M.dry = (X) => {
  const P = X.p;
  // [нэр, X₀ (хуурай суурь), GAB Xm, C, K, D_eff(60 °C) м²/с, Ea Ж/моль, ρ_s кг/м³, өнгө, агшилтын b, aw зорилт, C аминдэмтэй эсэх]
  const DP = { apple: ["Алимны зүсмэл", 6.0, 0.12, 2.0, 0.95, 6e-10, 30e3, 130, "#f3e3a1", 0.85, 0.6, 1], car: ["Луувангийн зүсмэл", 7.3, 0.10, 3.0, 0.93, 8e-10, 28e3, 110, "#f97316", 0.8, 0.6, 1],
    beef: ["Үхрийн мах — борц", 2.6, 0.07, 10, 0.88, 3e-10, 25e3, 280, "#8b2e2e", 0.6, 0.7, 0], aar: ["Ааруул (хатаасан ээдэм)", 1.5, 0.06, 8, 0.85, 1.6e-10, 30e3, 400, "#f5f0dc", 0.5, 0.65, 0] };
  const PRT = { none: ["Боловсруулалтгүй", 1, 1, 1], bl: ["Бланшласан (уураар 2 мин)", 1.35, 0.7, 0.8], osm: ["Осмос (сахар 50 °Bx, 2 ц)", 0.75, 0.8, 1.1], cit: ["Нимбэгний хүчилд дүрсэн (1 %)", 1.05, 0.4, 1] }; // D-ийн үржвэр, бор өнгө, C аминдэм k
  const NS0 = 50; let run = false, t = 0, mr = 1, Xn = 0, meas = [], fits = null, aw = null, rr = null, vc = 1, Bn = 0, md = null, lastM = -1, dirty = true, fanA = 0;
  const dp = () => DP[P.dp] || DP.apple, pt = () => PRT[P.pre] || PRT.none, gt = gate(8);
  /* ---- 3D ---- */
  const duct = new T.Group(); X.add(duct, -1.0, 1.3, -0.6); const dM = own(X, "#cbd5e1", { m: 0.6, r: 0.35, op: 0.35 });
  const body = X.box(8.4, 1.6, 1.6, dM); body.position.y = -0.8; duct.add(body); body.renderOrder = 2; X.tag(body, "Нимгэн давхаргын туршилтын хатаагч (T, v, RH удирдлагатай)");
  [[-3.6, 0], [3.6, 0]].forEach(([x]) => { const l = X.cyl(0.06, 0.06, 0.5, "#64748b", SS); l.position.set(x, -1.3, 0); duct.add(l); });
  const fan = new T.Group(); fan.position.set(-3.8, 0, 0); duct.add(fan); for (let i = 0; i < 4; i++) { const b = X.box(0.06, 0.6, 0.18, "#334155", SS); b.position.y = -0.3; b.rotation.x = i * Math.PI / 2; const w = new T.Group(); w.rotation.x = i * Math.PI / 2; w.add(b); fan.add(w); }
  const coilM = own(X, "#3b0d0d", { e: "#ff5a1a", ei: 0 }); for (let i = 0; i < 3; i++) { const c = X.cyl(0.05, 0.05, 1.3, coilM); c.rotation.x = Math.PI / 2; c.position.set(-2.8 + i * 0.25, 0, -0.65); duct.add(c); }
  const cell = X.device({ w: 0.8, h: 0.45, d: 0.6, color: "#e2e8f0", screen: { w: 0.62, h: 0.28, px: 256 } }); X.add(cell.g, 0.6, 2.15, -0.6); X.tag(cell.g.children[0], "Ачааллын эс (жин, 0.01 г)");
  X.add(X.cyl(0.015, 0.015, 1.05, "#94a3b8", SS), 0.6, 1.1, -0.6); const trayG = new T.Group(); X.add(trayG, 0.6, 0.95, -0.6); trayG.add(X.box(1.8, 0.03, 1.1, "#94a3b8", SS)); X.tag(trayG.children[0], "Торон тавиур — дээж 50 г");
  const slM = own(X, "#f3e3a1", { r: 0.7 }), sl = imesh(X, new T.CylinderGeometry(1, 1, 1, 18).translate(0, 0.5, 0), slM, 12, trayG);
  const air = dots(X, [[-5.0, 0.95, -0.6], [-2.0, 0.95, -0.6], [0.6, 1.05, -0.6], [3.2, 0.95, -0.6]], 22, "#bae6fd", 0.04);
  const awm = X.device({ w: 1.3, h: 0.8, d: 1.0, color: "#f1f5f9", screen: { w: 0.95, h: 0.38, px: 320 } }); X.add(awm.g, 5.3, 0, 1.5); X.tag(awm.g.children[0], "aw хэмжигч (шүүдэр цэгийн, AOAC 978.18), 25 °C");
  const hmi = stand(X, 2.8, 1.8, 0.3, 700); X.add(hmi.g, 5.6, 0, -1.6, -0.4);
  /* ---- загвар ---- */
  const gab = (a, q = dp(), T = 25) => { const Xm = q[2] * Math.exp(-0.008 * (T - 25)), K = q[4]; return Xm * q[3] * K * a / ((1 - K * a) * (1 - K * a + q[3] * K * a)); };
  const awOf = (Xv, T = 25) => Xv <= 0 ? 0 : bisect((a) => gab(a, dp(), T) - Xv, 1e-4, 0.995, 50);
  function model() { const q = dp(), Ta = +P.T, TK = Ta + 273.15, L = +P.th / 2000, D = q[5] * Math.exp(-q[6] / RG * (1 / TK - 1 / 333.15)) * pt()[1], rh = +P.rh / 100, Xe = gab(rh, q, Ta);
    const nu = 1.5e-5 * Math.pow(TK / 293, 1.7), Dv = 2.5e-5 * Math.pow(TK / 293, 1.75), Re = +P.v * 0.05 / nu, Sh = 0.664 * Math.sqrt(Re) * Math.cbrt(nu / Dv), hm = Sh * Dv / 0.05;
    const dXda = (gab(0.55, q, Ta) - gab(0.45, q, Ta)) / 0.1, K = psat(Ta) / (461.5 * TK) / (q[7] * dXda), Bi = hm * L * K / D, lam = slabEig(Bi, 8);
    return { L, D, Xe, Bi, hm, terms: lam.map((l) => ({ l, c: 2 * Bi * Bi / (l * l * (l * l + Bi * Bi + Bi)) })), X0: P.pre === "osm" ? q[1] * 0.6 : q[1] }; }
  const MRat = (s) => { let v = 0; for (const q of md.terms) v += q.c * Math.exp(-q.l * q.l * md.D * s / (md.L * md.L)); return clamp(v, 0, 1); };
  function stepDry(m) { // m — мин
    t += m; mr = MRat(t * 60); Xn = md.Xe + mr * (md.X0 - md.Xe); const TK = +P.T + 273.15, awn = awOf(Xn, +P.T);
    if (dp()[11]) vc *= Math.exp(-m * 60 * 2e-5 * Math.exp(-70e3 / RG * (1 / TK - 1 / 333.15)) * (0.3 + 0.7 * Xn / md.X0) * pt()[3]);
    Bn += m / 60 * 0.6 * Math.exp(-100e3 / RG * (1 / TK - 1 / 333.15)) * Math.exp(-(((awn - 0.65) / 0.18) ** 2)) * pt()[2];
    if (t - lastM >= 10 - 1e-9) { lastM = Math.round(t / 10) * 10; const r = rng(0x5eed + meas.length), md0 = NS0 / (1 + md.X0), mass = md0 * (1 + Xn) + (r() - 0.5) * 0.02, Xm = mass / md0 - 1, MRm = clamp((Xm - md.Xe) / (md.X0 - md.Xe), 1e-4, 1.2);
      meas.push([r3(t / 60), r3(mass), r3(MRm)]); if (P.cv === "mr") X.plot(0, t / 60, MRm); else if (P.cv === "ln") X.plot(0, t / 60, Math.log(MRm)); else if (meas.length > 1) { const a = meas[meas.length - 2], b = meas[meas.length - 1], xa = a[1] / md0 - 1, xb = b[1] / md0 - 1; X.plot(0, (xa + xb) / 2, Math.max(0, (xa - xb) / ((b[0] - a[0]) * 60))); }
      if (meas.length % 3 === 1) X.row([nf(t / 60, 2), nf(mass, 2), nf(Xm, 3), nf(MRm, 3), nf(awn, 3), `${nf(+P.T, 0)} °C, v ${nf(+P.v, 1)} м/с`]); dirty = true; }
    if (mr <= +P.stop || t >= 720) { run = false; X.step(1); X.note(`Хатаалт дууслаа: ${nf(t / 60, 1)} ц, MR ${nf(mr, 3)}`); }
  }
  function doFit() { const pts = meas.filter((p) => p[0] > 0 && p[2] > 1e-3 && p[2] < 0.999); if (pts.length < 4) { X.note("Хэмжилт хангалтгүй (≥ 4 цэг)", true); return false; }
    const t_ = pts.map((p) => p[0]), y = pts.map((p) => p[2]), lnY = y.map(Math.log); const st = (pred) => { const mean = y.reduce((a, b) => a + b, 0) / y.length; let ss = 0, sr = 0; y.forEach((v, i) => { ss += (v - mean) ** 2; sr += (v - pred[i]) ** 2; }); return { r2: 1 - sr / Math.max(1e-12, ss), rmse: Math.sqrt(sr / y.length) }; };
    let sxy = 0, sxx = 0; t_.forEach((x, i) => { sxy += x * lnY[i]; sxx += x * x; }); const kL = -sxy / sxx, lew = { k: kL, ...st(t_.map((x) => Math.exp(-kL * x))) };
    const hp0 = lfit(t_, lnY), hp = { a: Math.exp(hp0.a), k: -hp0.b, ...st(t_.map((x) => Math.exp(hp0.a + hp0.b * x))) };
    const pg0 = lfit(t_.map(Math.log), y.map((v) => Math.log(-Math.log(v)))), pg = { k: Math.exp(pg0.a), n: pg0.b, ...st(t_.map((x) => Math.exp(-Math.exp(pg0.a) * Math.pow(x, pg0.b)))) };
    const Dest = 4 * md.L * md.L * (hp.k / 3600) / (Math.PI * Math.PI); fits = { lew, hp, pg, Dest }; return true; }
  function fitCurve() { if (!fits) return []; const out = [], tm = Math.max(0.5, meas.length ? meas[meas.length - 1][0] : 1); for (let i = 0; i <= 40; i++) { const x = tm * i / 40; out.push([r3(x), r3(P.fm === "lew" ? Math.exp(-fits.lew.k * x) : P.fm === "hp" ? fits.hp.a * Math.exp(-fits.hp.k * x) : Math.exp(-fits.pg.k * Math.pow(x, fits.pg.n)))]); } return out; }
  /* ---- дэлгэц ---- */
  function visuals() { const q = dp(), Vr = clamp(1 - q[9] * (1 - (Xn + 1) / (md.X0 + 1)) * 1.0, 0.2, 1), s = Math.cbrt(Vr), dE = 30 * (1 - Math.exp(-Bn));
    slM.color.copy(X.col(q[8])).lerp(X.col("#5b3a1a"), clamp(dE / 45, 0, 0.8)); const th = +P.th / 100 * 0.5;
    for (let i = 0; i < 12; i++) { const x = -0.65 + (i % 4) * 0.43, z = -0.33 + ((i / 4) | 0) * 0.33; if (P.dp === "beef" || P.dp === "aar") put(sl, i, x, 0.02, z, 0.13 * s, th * s * 0.4 + 0.01, 0.13 * s); else put(sl, i, x, 0.02, z, 0.17 * s, th * s * 0.3 + 0.01, 0.17 * s); }
    sl.instanceMatrix.needsUpdate = true; coilM.emissiveIntensity = run ? clamp((+P.T - 30) / 60, 0.1, 1) * 1.8 : 0.05; air.set(run ? 1 : 0.25);
    const md0 = NS0 / (1 + md.X0); cell.scr.set([`${nf(md0 * (1 + Xn), 2)} г`]); awm.scr.set(aw ? [`aw ${nf(aw.aw, 3)}`, "25.0 °C"] : ["aw —"]);
    hmi.scr.set((c, W, H) => board(c, W, H, `Хатаагч · ${q[0]}`, [["Агаар: T / v / RH", `${nf(+P.T, 0)} °C / ${nf(+P.v, 1)} м/с / ${nf(+P.rh, 0)} %`], ["Хугацаа / MR", `${nf(t / 60, 2)} ц / ${nf(mr, 3)}`], ["X (хуурай суурь) / Xe", `${nf(Xn, 3)} / ${nf(md.Xe, 3)}`],
      ["D_eff / Bi_m", `${(md.D * 1e10).toFixed(2)}e-10 / ${nf(md.Bi, 0)}`], ["Бор өнгө ΔE / C амин.", `${nf(dE, 1)} / ${dp()[11] ? nf(vc * 100, 0) + " %" : "—"}`], ["Агшилт V/V₀", nf(Vr, 2)]])); }
  function setChart() {
    if (P.cv === "ln") { X.chartCfg({ x: "Хугацаа, ц", y: "ln MR", type: "scatter", series: [{ n: "ln MR (хэмжилт)", c: "#2563eb" }, { n: "Henderson–Pabis", c: "#e11d48" }], lines: [] }); X.plotSet(0, meas.map((p) => [p[0], r3(Math.log(p[2]))])); X.plotSet(1, fits ? [[0, r3(Math.log(fits.hp.a))], [meas[meas.length - 1][0], r3(Math.log(fits.hp.a) - fits.hp.k * meas[meas.length - 1][0])]] : []); }
    else if (P.cv === "rate") { X.chartCfg({ x: "X, кг ус/кг хуурай", y: "Хатаалтын хурд, кг/(кг·с)×10⁴", type: "both", series: [{ n: "−dX/dt", c: "#16a34a" }], lines: [] }); const md0 = NS0 / (1 + md.X0), pts = []; for (let i = 1; i < meas.length; i++) { const a = meas[i - 1], b = meas[i], xa = a[1] / md0 - 1, xb = b[1] / md0 - 1; pts.push([r3((xa + xb) / 2), r3(Math.max(0, (xa - xb) / ((b[0] - a[0]) * 3600)) * 1e4)]); } X.plotSet(0, pts); }
    else { X.chartCfg({ x: "Хугацаа, ц", y: "Чийгийн харьцаа MR", type: "both", series: [{ n: "Хэмжилт", c: "#2563eb" }, { n: "Загвар", c: "#e11d48" }], lines: [{ y: +P.stop, n: "зогсоох MR", c: "#94a3b8" }] }); X.plotSet(0, meas.map((p) => [p[0], p[2]])); X.plotSet(1, fitCurve()); }
  }
  function clearAll() { run = false; t = 0; mr = 1; meas = []; fits = null; aw = null; rr = null; vc = 1; Bn = 0; lastM = -10; md = model(); Xn = md.X0; }

  const I = {
    title: "Хүнс хатаах кинетик: нимгэн давхаргын загвар, D_eff, aw ба чанарын өөрчлөлт",
    goal: "Нимгэн давхаргын хатаагчид дээжийн жинг тогтмол хугацаанд хэмжиж <b>чийгийн харьцаа MR</b>-ийг тооцох; <b>Lewis, Page, Henderson–Pabis</b> загваруудыг R², RMSE-ээр харьцуулж, Фикийн 2-р хуулиас <b>D_eff</b>-ийг гаргах; масс солилцооны <b>Bi_m</b>-ээр дотоод/гадаад хязгаарлалтыг тодорхойлох; <b>GAB изотерм</b>оор эцсийн <b>aw</b>-г тооцож тогтворжилтын зорилттой тулгах; C аминдэм, бор өнгө (ΔE), агшилт, дахин чийгшүүлэлтийг үнэлэх.",
    kit: ["Нимгэн давхаргын туршилтын хатаагч (сэнс, халаагч, RH)", "Ачааллын эс (0.01 г), торон тавиур", "Шүүдэр цэгийн aw хэмжигч (AOAC 978.18)", "Өнгө хэмжигч (L*a*b*), микрометр", "Чийгийн жишиг арга (AOAC 934.06, вакуум шүүгээ)"],
    theory: "<p><b>Чийгийн харьцаа:</b> MR = (X − X<sub>e</sub>)/(X₀ − X<sub>e</sub>), X — хуурай суурийн чийг. Тэнцвэрийн чийг — <b>GAB</b>: X<sub>e</sub> = X<sub>m</sub>·C·K·a<sub>w</sub>/[(1 − K·a<sub>w</sub>)(1 − K·a<sub>w</sub> + C·K·a<sub>w</sub>)].</p>" +
      "<p><b>Фикийн 2-р хууль</b> (хавтан, хагас зузаан L): MR = Σ C<sub>n</sub>·exp(−λ<sub>n</sub>²·D<sub>eff</sub>·t/L²), λ<sub>n</sub>·tanλ<sub>n</sub> = Bi<sub>m</sub>, C<sub>n</sub> = 2Bi²/[λ<sub>n</sub>²(λ<sub>n</sub>² + Bi² + Bi)]. Bi<sub>m</sub> = h<sub>m</sub>·L·K/D<sub>eff</sub>, h<sub>m</sub> = Sh·D<sub>v</sub>/ℓ, Sh = 0.664·Re<sup>½</sup>·Sc<sup>⅓</sup>, K — уур ба хатуу фазын чийгийн хуваарилалт. Bi<sub>m</sub> ≫ 10 бол дотоод диффуз хязгаарлана (агаарын хурд бага нөлөөтэй). D<sub>eff</sub> = D₀·e<sup>−Ea/RT</sup>; Bi → ∞ үед урт хугацааны налуу k = π²D<sub>eff</sub>/(4L²).</p>" +
      "<p><b>Нимгэн давхаргын загвар:</b> Lewis MR = e<sup>−kt</sup>; Henderson–Pabis MR = a·e<sup>−kt</sup>; Page MR = e<sup>−kt<sup>n</sup></sup>. <b>Чанар:</b> C аминдэм — 1-р эрэмбэ (k нь T ба чийгээр өснө); Майярын бор өнгө a<sub>w</sub> ≈ 0.6–0.7-д хамгийн хурдан; ΔE = 30(1 − e<sup>−B</sup>). a<sub>w</sub> &lt; 0.6 бол бичил биетний өсөлт зогсоно. Тоон утга — сургалтын.</p>",
    safety: "Халаагч, сэнсний хамгаалалтын торыг авч болохгүй; тавиурыг дулаан тэсвэртэй бээлийтэй авна; махан борцыг хатаахын өмнө дулаанаар боловсруулах (голын T) шаардлагыг мөрдөнө; нимбэгний хүчил, сахарын уусмалыг хүнсний зэрэглэлийнхийг хэрэглэнэ.",
    steps: ["Бүтээгдэхүүн, урьдчилсан боловсруулалт, зузаан, агаарын T, v, RH-ийг сонгоно", "Хатаалтыг эхлүүлж жинг 10 минут тутам бүртгэнэ", "MR-ийн загваруудыг тохируулж R², RMSE-ээр харьцуулна", "ln MR-ийн налуугаар D_eff-ийг тооцно", "aw ба чанарын үзүүлэлтийг хэмжинэ", "Дахин чийгшүүлэлтийн сорил хийж дүгнэнэ"],
    params: [
      { k: "dp", n: "Бүтээгдэхүүн", opts: Object.keys(DP).map((k) => [k, DP[k][0]]), v: "apple" },
      { k: "pre", n: "Урьдчилсан боловсруулалт", opts: Object.keys(PRT).map((k) => [k, PRT[k][0]]), v: "none" },
      { k: "th", n: "Зүсмэлийн зузаан", u: "мм", min: 2, max: 15, step: 0.5, v: 5 },
      { k: "T", n: "Агаарын T", u: "°C", min: 40, max: 90, step: 1, v: 60 },
      { k: "v", n: "Агаарын хурд", u: "м/с", min: 0.3, max: 3, step: 0.1, v: 1.5 },
      { k: "rh", n: "Орох агаарын RH (T-д)", u: "%", min: 3, max: 40, step: 1, v: 10 },
      { k: "stop", n: "Зогсоох MR", min: 0.01, max: 0.15, step: 0.005, v: 0.04 },
      { k: "fm", n: "Харуулах загвар", opts: [["pg", "Page"], ["hp", "Henderson–Pabis"], ["lew", "Lewis"]], v: "pg" },
      { k: "spd", n: "Хугацааны хурд", u: "мин/с", min: 2, max: 60, step: 1, v: 15 },
      { k: "cv", n: "График", opts: [["mr", "MR(t) ба загвар"], ["ln", "ln MR (D_eff)"], ["rate", "Хатаалтын хурд − X"]], v: "mr" },
    ],
    actions: [{ k: "start", n: "Хатаалт эхлүүлэх", pri: true, icon: "play" }, { k: "skip", n: "Дуустал гүйлгэх", icon: "timer" }, { k: "fit", n: "Загвар тохируулах", icon: "board" }, { k: "aw", n: "aw ба чанар хэмжих", icon: "search" }, { k: "rehy", n: "Дахин чийгшүүлэх сорил", icon: "drop" }],
    chart: { x: "Хугацаа, ц", y: "Чийгийн харьцаа MR", type: "both", series: [{ n: "Хэмжилт" }, { n: "Загвар" }] },
    cols: ["t, ц", "Масс, г", "X, кг/кг", "MR", "aw (T-д)", "Тэмдэглэл"],
    view: { pos: [0.6, 6.8, 11.6], target: [0.6, 1.1, -0.4] },
    reset() { clearAll(); visuals(); setChart(); X.result(null); },
    onParam(k) { if (k === "cv" || k === "fm" || k === "stop") { setChart(); return; } if (!run && t === 0) { md = model(); Xn = md.X0; } else if (k !== "spd") X.note("Туршилт эхэлсэн — шинэ нөхцөлөөр «Эхнээс»"); dirty = true; },
    onAction(k) {
      if (k === "start") { if (run || t > 0) { X.note(run ? "Хатаалт явж байна" : "Туршилт дууссан — «Эхнээс»"); return; } md = model(); Xn = md.X0; run = true; lastM = -10; stepDry(0); X.step(0); }
      else if (k === "skip") { if (!run) { X.note("Хатаалт явахгүй байна"); return; } for (let i = 0; i < 20000 && run; i++) stepDry(0.5); setChart(); }
      else if (k === "fit") { if (!doFit()) return; X.step(2); X.step(3); const f = fits;
        X.row(["Lewis", "—", `k ${nf(f.lew.k, 3)} 1/ц`, "—", `R² ${nf(f.lew.r2, 4)}`, `RMSE ${nf(f.lew.rmse, 4)}`]); X.row(["Henderson–Pabis", "—", `k ${nf(f.hp.k, 3)} 1/ц`, `a ${nf(f.hp.a, 3)}`, `R² ${nf(f.hp.r2, 4)}`, `RMSE ${nf(f.hp.rmse, 4)}`]);
        X.row(["Page", "—", `k ${nf(f.pg.k, 3)}`, `n ${nf(f.pg.n, 3)}`, `R² ${nf(f.pg.r2, 4)}`, `RMSE ${nf(f.pg.rmse, 4)}`]); X.row(["D_eff (Фик)", "—", `${(f.Dest * 1e10).toFixed(2)}e-10`, `загвар ${(md.D * 1e10).toFixed(2)}e-10`, `Bi_m ${nf(md.Bi, 0)}`, "м²/с"]); setChart(); }
      else if (k === "aw") { if (t === 0) { X.note("Эхлээд хатаана", true); return; } const a = awOf(Xn, 25), wb = Xn / (1 + Xn) * 100, dE = 30 * (1 - Math.exp(-Bn)); aw = { aw: a, wb, dE }; X.step(4);
        X.row([nf(t / 60, 2), "—", nf(Xn, 3), nf(mr, 3), nf(a, 3), `25 °C-д aw; чийг ${nf(wb, 1)} % (нойтон), ΔE ${nf(dE, 1)}${dp()[11] ? `, C амин. ${nf(vc * 100, 0)} %` : ""}`]); verdict(); }
      else if (k === "rehy") { if (t === 0) { X.note("Эхлээд хатаана", true); return; } const ch = clamp(1 - 0.012 * Math.max(0, +P.T - 65), 0.5, 1) * (P.pre === "bl" ? 1.05 : 1), q = dp();
        rr = { RR: 1 + (q[1] * 0.85 - Xn) / (1 + Xn) * ch * (q[9] > 0.7 ? 1 : 0.6), ch }; X.step(5); X.row(["Дахин чийгшүүлэх", "—", `RR ${nf(rr.RR, 2)}`, `${nf(ch * 100, 0)} %`, "—", "25 °C усанд 30 мин; m_чийгшсэн/m_хуурай"]); verdict(); }
      dirty = true;
    },
    tick(dt) { dt = clamp(fin(dt), 0, 0.05); if (run) stepDry(dt * +P.spd); fanA += dt * (run ? 18 : 2); fan.rotation.x = fanA; air.step(dt, 2.0 * (run ? +P.v / 1.5 : 0.3)); if (gt(dt) && dirty) { dirty = false; visuals(); } },
    read() { const r = [["Хугацаа", nf(t / 60, 2), "ц"], ["MR", nf(mr, 3)], ["X / Xe", `${nf(Xn, 3)} / ${nf(md.Xe, 3)}`, "кг/кг"], ["D_eff (загвар)", (md.D * 1e10).toFixed(2) + "e-10", "м²/с"], ["Bi_m", nf(md.Bi, 0)]];
      if (fits) r.push(["Page: k / n / R²", `${nf(fits.pg.k, 3)} / ${nf(fits.pg.n, 3)} / ${nf(fits.pg.r2, 4)}`], ["D_eff (тооцсон)", (fits.Dest * 1e10).toFixed(2) + "e-10", "м²/с"]); if (aw) r.push(["aw (25 °C)", nf(aw.aw, 3)], ["ΔE", nf(aw.dE, 1)]); if (rr) r.push(["Дахин чийгшүүлэх RR", nf(rr.RR, 2)]); return r; },
    busy: () => run,
    snap: () => ({ run, t: r3(t), vc: r3(vc), Bn: r3(Bn), meas: meas.slice(-120), fit: !!fits, aw: !!aw, rr: !!rr }),
    load(s) {
      if (!s) return; md = model(); run = !!s.run; t = num(s.t, 0, 1e4, 0); vc = num(s.vc, 0, 1, 1); Bn = num(s.Bn, 0, 50, 0); meas = arrN(s.meas, 120, 3); lastM = meas.length ? Math.round(meas[meas.length - 1][0] * 6) * 10 : -10;
      mr = t > 0 ? MRat(t * 60) : 1; Xn = md.Xe + mr * (md.X0 - md.Xe); fits = null; if (s.fit) doFit(); aw = s.aw && t > 0 ? { aw: awOf(Xn, 25), wb: Xn / (1 + Xn) * 100, dE: 30 * (1 - Math.exp(-Bn)) } : null; rr = null; setChart(); dirty = true;
    },
    dispose() {},
  };
  function verdict() { const q = dp(), a = aw ? aw.aw : awOf(Xn, 25), f = fits, best = f ? [["Page", f.pg], ["Henderson–Pabis", f.hp], ["Lewis", f.lew]].sort((x, y) => y[1].r2 - x[1].r2)[0] : null;
    X.result(`<b>${q[0]}</b> (${pt()[0]}), ${nf(+P.th, 1)} мм, ${nf(+P.T, 0)} °C, ${nf(+P.v, 1)} м/с: ${nf(t / 60, 1)} ц-т MR ${nf(mr, 3)}. Bi<sub>m</sub> ≈ ${nf(md.Bi, 0)} — ${md.Bi > 10 ? "дотоод диффуз хязгаарлана" : "гадаад масс солилцоо нөлөөтэй"}. ` +
      (best ? `Хамгийн тохиромжтой загвар — <b>${best[0]}</b> (R² ${nf(best[1].r2, 4)}); D<sub>eff</sub> ≈ ${(f.Dest * 1e10).toFixed(2)}·10⁻¹⁰ м²/с. ` : "") + `Эцсийн a<sub>w</sub> ${nf(a, 3)} ${a <= q[10] ? `≤ ${q[10]} — тогтвортой` : `> ${q[10]} — <b>дутуу хатсан</b>`}` +
      (aw ? `, ΔE ${nf(aw.dE, 1)}${aw.dE > 15 ? " (<b>их бор</b>)" : ""}` : "") + (q[11] ? `, C аминдэм ${nf(vc * 100, 0)} %` : "") + (rr ? `, дахин чийгшүүлэлт RR ${nf(rr.RR, 2)}${rr.ch < 0.85 ? " (гадаргуу хатуурсан)" : ""}` : "") + "."); }
  return I;
};

/* ======================= thermal — лаазлах: дулаан нэвтрэх муруй, хүйтэн цэг, F₀ ======================= */
M.thermal = (X) => {
  const P = X.p;
  const CANS = { s: ["211×400 (Ø68×102 мм)", 0.068, 0.102], m: ["307×409 (Ø87×116 мм)", 0.087, 0.116], l: ["603×700 (Ø157×178 мм)", 0.157, 0.178] };
  const PRD = { cond: ["Махан паштет — дамжуулал", 1.6e-7, 0], conv: ["Вандуй давсны уусмалд — конвекц", 1.5e-7, 1], brk: ["Будаатай шөл — хугарсан халалт (85 °C)", 1.6e-7, 2] };
  const TCP = { c: ["Геометрийн төв", 0, 8], q: ["Тэнхлэг, ёроолоос ¼", 0, 4], b: ["Тэнхлэг, ёроолоос ⅛", 0, 2], w: ["Ханаас 1/5 R, дунд", 8, 8] };
  const NR = 10, NZ = 16, nr = NR + 1, nz = NZ + 1, NN = nr * nz;
  const mk = () => ({ T: new Float64Array(NN), Tn: new Float64Array(NN), F: new Float64Array(NN), Lt: new Float64Array(NN), t: 0, mode: 0, Fc: 0, C100: 0, hold: 0, q: true });
  const S = mk(), Q = mk(); let run = false, done = false, hist = [], lastH = -1, ball = null, cold = null, opt = null, dirty = true, lidA = 0;
  const can = () => CANS[P.can] || CANS.m, prd = () => PRD[P.prd] || PRD.cond, tcp = () => TCP[P.tc] || TCP.c, gt = gate(8);
  const TRat = (tm, hold = +P.hold) => { const cut = +P.cut; return tm < cut ? +P.it + (+P.tr - +P.it) * tm / cut : tm < cut + hold ? +P.tr : 20; };
  const wts = new Float64Array(NN); function weights() { let s = 0; for (let j = 0; j < nz; j++) for (let i = 0; i < nr; i++) { const w = (i === 0 ? 0.25 : i) * (j === 0 || j === NZ ? 0.5 : 1); wts[j * nr + i] = w; s += w; } for (let k = 0; k < NN; k++) wts[k] /= s; }
  function init(st, hold = +P.hold) { st.hold = hold; st.T.fill(+P.it); st.F.fill(0); st.Lt.fill(0); st.t = 0; st.mode = prd()[2] ? 1 : 0; st.Fc = 0; st.C100 = 0; }
  // 2D (r, z) тэнхлэгийн тэгш хэмтэй дулаан дамжуулал; конвекц — α_эфф ба тэнхлэгийн доош урсгал (сургалтын хялбаршуулал)
  function adv(st, secs, tcK) {
    const R = can()[1] / 2, H = can()[2], dr = R / NR, dz = H / NZ, a0 = prd()[1], conv = st.mode === 1, al = conv ? a0 * 25 : a0, w0 = conv ? 1.5e-3 : 0;
    const dtMax = Math.min(20, 0.45 / (al * (1 / (dr * dr) + 1 / (dz * dz))), w0 ? 0.5 * dz / w0 : 1e9); let left = secs;
    const T = st.T, Tn = st.Tn;
    while (left > 1e-9) { const dt = Math.min(dtMax, left); left -= dt; const Tr = TRat(st.t / 60, st.hold);
      for (let j = 0; j < nz; j++) for (let i = 0; i < nr; i++) { const k = j * nr + i; if (i === NR || j === 0 || j === NZ) { Tn[k] = Tr; continue; }
        const Tc = T[k], zz = (T[k + nr] - 2 * Tc + T[k - nr]) / (dz * dz); let lap;
        if (i === 0) lap = 4 * (T[k + 1] - Tc) / (dr * dr) + zz; else lap = (T[k + 1] - 2 * Tc + T[k - 1]) / (dr * dr) + (T[k + 1] - T[k - 1]) / (2 * i * dr * dr) + zz;
        let v = Tc + al * dt * lap; if (w0) { const w = w0 * (2 * (i / NR) ** 2 - 1) * Math.sin(Math.PI * j / NZ), g = w > 0 ? (Tc - T[k - nr]) / dz : (T[k + nr] - Tc) / dz; v -= w * g * dt; } Tn[k] = v; }
      T.set(Tn); st.t += dt; const dm = dt / 60;
      for (let k = 0; k < NN; k++) { if (T[k] < 90) continue; st.F[k] += Math.pow(10, (T[k] - 121.1) / 10) * dm; if (st.q) st.Lt[k] += Math.pow(10, (T[k] - 121.1) / 25) / 158 * dm; }
      st.C100 += Math.pow(10, (T[(NZ / 2) * nr + NR - 1] - 100) / 33) * dm;
      if (st.mode === 1 && prd()[2] === 2 && T[(NZ / 2) * nr] >= 85) st.mode = 0; }
    st.Fc = st.F[tcK];
  }
  const tcK = () => tcp()[2] * nr + tcp()[1];
  const endT = () => +P.cut + +P.hold + 25;
  /* ---- 3D ---- */
  const RX = -4.4, rM = own(X, "#aab4bf", { m: 0.7, r: 0.35, op: 0.38 }); const shell = X.add(X.cyl(1.5, 1.5, 3.4, rM, { seg: 40 }), RX, 0.3, -0.6); shell.renderOrder = 2; X.tag(shell, "Босоо автоклав (ханасан уур, 0.1–0.2 МПа)");
  [[-1.1, -1.1], [1.1, -1.1], [0, 1.4]].forEach(([x, z]) => X.add(X.cyl(0.08, 0.08, 0.35, "#475569", SS), RX + x, 0, -0.6 + z * 0.85));
  const lid = new T.Group(); X.add(lid, RX, 3.7, -2.15); const lidM = X.cyl(1.58, 1.58, 0.22, "#8a949f", SS); lidM.position.z = 1.55; lid.add(lidM);
  const gauge = X.add(X.cyl(0.28, 0.28, 0.08, "#f8fafc"), RX + 1.0, 3.2, 0.85); gauge.rotation.x = Math.PI / 2; X.tag(gauge, "Манометр ба MIG термометр (жишиг)");
  X.add(X.tube([[RX - 1.5, 0.6, -0.6], [RX - 2.6, 0.6, -0.6], [RX - 2.6, 0.2, -2.6]], 0.08, "#dc2626")); X.add(X.tube([[RX + 0.6, 3.75, -0.6], [RX + 0.6, 4.6, -0.6], [RX + 1.6, 4.6, -0.6]], 0.06, "#94a3b8"));
  const canM = own(X, "#d4d4d8", { m: 0.85, r: 0.3 }), cans = imesh(X, new T.CylinderGeometry(1, 1, 1, 18).translate(0, 0.5, 0), canM, 21);
  const steam = X.bubbles({ x: RX, z: -0.6, r: 1.2, y0: 0.4, y1: 3.6, size: 0.07, n: isLow() ? 12 : 24, speed: 0.7, color: "#f1f5f9" });
  const CX = 1.0, CVR = 1.0, CVH = 2.8, sec = new T.Group(); X.add(sec, CX, 0.15, -0.4);
  const half = new T.Mesh(new T.CylinderGeometry(CVR, CVR, CVH, 32, 1, true, 0, Math.PI).translate(0, CVH / 2, 0), own(X, "#cbd5e1", { m: 0.8, r: 0.3, side: 1 })); half.rotation.y = Math.PI / 2; sec.add(half); X.tag(half, "Лаазны огтлол — температурын талбар (r, z)");
  const pg = new T.PlaneGeometry(2 * CVR, CVH, 2 * NR, NZ).translate(0, CVH / 2, 0), pcol = new Float32Array(pg.attributes.position.count * 3); pg.setAttribute("color", new T.BufferAttribute(pcol, 3));
  const plane = new T.Mesh(pg, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, toneMapped: false })); sec.add(plane);
  const tcm = new T.Mesh(new T.SphereGeometry(0.06, 12, 8), new T.MeshBasicMaterial({ color: X.col("#111827") })); sec.add(tcm);
  const heat = pal(X, HEAT); const lg = X.device({ w: 1.8, h: 1.1, d: 1.0, color: "#e2e8f0", screen: { w: 1.4, h: 0.62, px: 420 } }); X.add(lg.g, 3.6, 0, 0.8); X.tag(lg.g.children[0], "Өгөгдөл бичигч — термопар (Эклундын холбогч)");
  X.add(X.tube([[3.0, 0.7, 0.8], [1.8, 1.6, 0.4], [-2.8, 1.4, 0.4], [RX + 1.4, 1.2, -0.1]], 0.025, "#f59e0b"));
  const hmi = stand(X, 2.8, 1.9, 0.3, 720); X.add(hmi.g, 6.0, 0, -1.0, -0.45); const lbl = X.label("", [CX, 3.4, -0.4]);
  function placeCans() { const c = can(), r = c[1] / 2 * 10 * 0.9, h = c[2] * 10 * 0.9; let k = 0;
    const big = r > 0.45, nl = Math.min(3, Math.floor(3.2 / (h + 0.05)));
    for (let l = 0; l < 3; l++) for (let i = 0; i < 7; i++, k++) { if (l >= nl || big && i > 2) { hide(cans, k); continue; } const a = i / (big ? 3 : 6) * TAU, rr = i === 6 ? 0 : big ? 0.72 : 0.75; put(cans, k, RX + Math.cos(a) * rr, 0.35 + l * (h + 0.05), -0.6 + Math.sin(a) * rr, r, h, r); }
    cans.instanceMatrix.needsUpdate = true; const p = tcp(); tcm.position.set(p[1] / NR * CVR, p[2] / NZ * CVH, 0.03); }
  function paint() { const pos = pg.attributes.position; for (let v = 0; v < pos.count; v++) { const x = pos.getX(v), y = pos.getY(v), i = clamp(Math.round(Math.abs(x) / CVR * NR), 0, NR), j = clamp(Math.round(y / CVH * NZ), 0, NZ);
      const c = heat((S.T[j * nr + i] - 20) / 110); pcol[v * 3] = c.r; pcol[v * 3 + 1] = c.g; pcol[v * 3 + 2] = c.b; } pg.attributes.color.needsUpdate = true; }
  /* ---- шинжилгээ ---- */
  function doBall() { const tr = +P.tr, it = +P.it, cut = +P.cut, pts = hist.filter((p) => p[0] > cut && p[0] <= cut + +P.hold && tr - p[2] > 0.8 && tr - p[2] < 0.6 * (tr - it));
    if (pts.length < 4) { X.note("Шулуун хэсгийн өгөгдөл хангалтгүй — барих хугацааг уртасга", true); return false; }
    const f = lfit(pts.map((p) => p[0]), pts.map((p) => Math.log10(tr - p[2]))), fh = -1 / f.b, t0 = 0.58 * cut, pih = tr - Math.pow(10, f.a + f.b * t0), jh = (tr - pih) / (tr - it);
    const R = can()[1] / 2, H = can()[2], fth = 2.303 / (prd()[1] * (5.783 / (R * R) + Math.PI * Math.PI / (H * H))) / 60; ball = { fh, jh, pih, f, fth, t0 }; return true; }
  function doCold() { let mn = 1e9, mk_ = 0; for (let k = 0; k < NN; k++) { const i = k % nr, j = (k / nr) | 0; if (i === NR || j === 0 || j === NZ) continue; if (S.F[k] < mn) { mn = S.F[k]; mk_ = k; } }
    let ret = 0; for (let k = 0; k < NN; k++) ret += wts[k] * Math.pow(10, -S.Lt[k]); cold = { F: mn, i: mk_ % nr, j: (mk_ / nr) | 0, ret }; }
  function runTo(hold) { init(Q, hold); Q.q = false; let mn = 1e9; adv(Q, (+P.cut + hold + 25) * 60, 0); for (let k = 0; k < NN; k++) { const i = k % nr, j = (k / nr) | 0; if (i === NR || j === 0 || j === NZ) continue; mn = Math.min(mn, Q.F[k]); } return mn; }
  function doOpt() { const tgt = +P.f0; let lo = 1, hi = 240; if (runTo(hi) < tgt) { opt = { hold: null }; return; } for (let i = 0; i < 11; i++) { const m = (lo + hi) / 2; if (runTo(m) >= tgt) hi = m; else lo = m; } opt = { hold: hi, F: runTo(hi) }; }
  /* ---- дэлгэц ---- */
  function drawHMI() { const tm = S.t / 60, Tr = TRat(tm), Ttc = S.T[tcK()], ph = tm < +P.cut ? "Халаах (CUT)" : tm < +P.cut + +P.hold ? "Барих" : "Хөргөх";
    hmi.scr.set((c, W, H) => board(c, W, H, `Автоклав · ${run ? ph : done ? "Дууссан" : "Бэлэн"}`, [["Хугацаа", `${nf(tm, 1)} мин`], ["Автоклав / термопар", `${nf(Tr, 1)} / ${nf(Ttc, 1)} °C`, Ttc > 100 ? "#fca5a5" : null], ["F₀ (термопар)", `${nf(S.Fc, 2)} мин`, S.Fc >= +P.f0 ? "#7dffb2" : "#fbbf24"],
      ["Халалт", prd()[2] === 2 ? (S.mode === 1 ? "конвекц (85 °C хүртэл)" : "дамжуулал (хугарсан)") : prd()[2] ? "конвекц" : "дамжуулал"], ["C₁₀₀ (хананы дэргэд)", `${nf(S.C100, 1)} мин`], ["Тиамин (дундаж)", cold ? `${nf(cold.ret * 100, 1)} %` : "—"]]));
    lg.scr.set([`TC ${nf(Ttc, 1)} °C`, `F₀ ${nf(S.Fc, 2)}`]); lbl.set(`${tcp()[0]}: ${nf(Ttc, 1)} °C`); }
  function setChart() {
    if (P.cv === "ball") { X.chartCfg({ x: "Хугацаа, мин", y: "T_авт − T, °C (лог)", type: "line", logy: true, series: [{ n: "T_R − T (термопар)", c: "#2563eb" }, { n: "Шулуун (fh)", c: "#e11d48" }], lines: [] });
      X.plotSet(0, hist.filter((p) => p[0] >= +P.cut && p[0] <= +P.cut + +P.hold && +P.tr - p[2] > 0.05).map((p) => [p[0], r3(+P.tr - p[2])]));
      X.plotSet(1, ball ? [[r3(ball.t0), r3(Math.pow(10, ball.f.a + ball.f.b * ball.t0))], [+P.cut + +P.hold, r3(Math.pow(10, ball.f.a + ball.f.b * (+P.cut + +P.hold)))]] : []); }
    else if (P.cv === "F") { X.chartCfg({ x: "Хугацаа, мин", y: "F₀, мин", type: "line", logy: false, series: [{ n: "F₀ (термопар)", c: "#16a34a" }], lines: [{ y: +P.f0, n: "зорилт", c: "#e11d48" }] }); X.plotSet(0, hist.map((p) => [p[0], p[3]])); }
    else { X.chartCfg({ x: "Хугацаа, мин", y: "Температур, °C", type: "line", logy: false, series: [{ n: "Автоклав", c: "#f59e0b" }, { n: "Термопар", c: "#e11d48" }], lines: [{ y: 121.1, n: "121.1 °C", c: "#94a3b8" }] }); X.plotSet(0, hist.map((p) => [p[0], p[1]])); X.plotSet(1, hist.map((p) => [p[0], p[2]])); }
  }
  function step(secs) { adv(S, secs, tcK()); const tm = S.t / 60;
    if (tm - lastH >= 0.5) { lastH = tm; const p = [r3(tm), r3(TRat(tm)), r3(S.T[tcK()]), r3(S.Fc)]; hist.push(p); if (hist.length > 900) hist.shift(); if (P.cv === "T") { X.plot(0, p[0], p[1]); X.plot(1, p[0], p[2]); } else if (P.cv === "F") X.plot(0, p[0], p[3]); dirty = true; }
    if (tm >= endT()) { run = false; done = true; doCold(); X.step(1); X.step(2);
      X.row([`${nf(+P.tr, 1)} °C / ${nf(+P.hold, 0)} мин`, tcp()[0], nf(S.Fc, 2), nf(cold.F, 2), nf(S.C100, 1), `тиамин ${nf(cold.ret * 100, 1)} %, ${S.Fc >= +P.f0 ? "F₀ хангасан" : "F₀ ДУТУУ"}`]); verdict(); } }
  function verdict() { if (!cold) return; X.result(`<b>${prd()[0]}, ${can()[0]}</b>, ${nf(+P.tr, 1)} °C, CUT ${nf(+P.cut, 0)} мин, барих ${nf(+P.hold, 0)} мин: термопарын (${tcp()[0]}) F₀ = <b>${nf(S.Fc, 2)} мин</b>; хамгийн бага F₀ ${nf(cold.F, 2)} мин — r ${nf(cold.i / NR, 2)}R, z ${nf(cold.j / NZ, 2)}H (${Math.abs(cold.F - S.F[(NZ / 2) * nr]) <= 0.03 * Math.max(1e-6, S.F[(NZ / 2) * nr]) ? "геометрийн төвийн орчим" : cold.i <= 1 ? "тэнхлэг дээр, төвөөс доош" : "тэнхлэгээс гадна"}). ` +
    `${cold.F >= +P.f0 ? `Зорилт F₀ ≥ ${nf(+P.f0, 1)} хангасан` : `<b>F₀ зорилт (${nf(+P.f0, 1)}) хангагдаагүй</b> — барих хугацааг уртасга`}; чанар: C₁₀₀ ${nf(S.C100, 0)} мин, тиамины хадгалалт ${nf(cold.ret * 100, 1)} %.` +
    (ball ? ` Болл: f<sub>h</sub> ${nf(ball.fh, 1)} мин (онол — дамжуулал ${nf(ball.fth, 1)}), j<sub>h</sub> ${nf(ball.jh, 2)}.` : "") + (opt ? (opt.hold ? ` F₀ ${nf(+P.f0, 1)}-д шаардлагатай хамгийн бага барих хугацаа ≈ <b>${nf(opt.hold, 1)} мин</b>.` : " 240 мин-д ч зорилтод хүрэхгүй.") : "")); }
  function clearAll() { init(S); run = done = false; hist = []; lastH = -1; ball = cold = opt = null; weights(); }

  const I = {
    title: "Лаазлах: дулаан нэвтрэх муруй, хүйтэн цэг, F₀ ба Боллын параметр",
    goal: "Босоо автоклавт лаазны <b>дулаан нэвтрэх муруй</b>г термопараар бүртгэж ерөнхий аргаар <b>F₀</b>-ийг тооцох; бүтээгдэхүүний төрлөөс (дамжуулал, конвекц, хугарсан халалт) хамаарах <b>хүйтэн цэг</b>ийг 2D талбараас олох; хагас лог муруйгаас <b>Боллын f<sub>h</sub>, j<sub>h</sub></b>-г гаргаж онолын утгатай харьцуулах; F₀ зорилтод хүрэх хамгийн бага барих хугацаа ба чанарын (C₁₀₀, тиамин) алдагдлыг үнэлэх.",
    kit: ["Босоо автоклав (уур, манометр, MIG термометр, агааржуулах хавхлага)", "T төрлийн термопар, Эклундын холбогч, өгөгдөл бичигч", "Лааз 211×400, 307×409, 603×700", "Дулаан нэвтрэх туршилтын протокол (IFTPS)", "Битүүмжлэлийн шалгалт (давхар оёдол)"],
    theory: "<p><b>Дулаан нэвтрэлт:</b> ∂T/∂t = α[∂²T/∂r² + (1/r)∂T/∂r + ∂²T/∂z²], гадаргуу T = T<sub>R</sub>(t) (конденсацийн уур). Конвекцийн бүтээгдэхүүнд халсан шингэн ханаар дээш, тэнхлэгээр доош урсаж хүйтэн цэг тэнхлэг дээр ёроол руу шилжинэ (энд α<sub>эфф</sub> ба тэнхлэгийн урсгалаар хялбаршуулсан). Цардуул 85 °C-д желатинжвал конвекц дамжууллаар солигдож «хугарсан» муруй үүснэ.</p>" +
      "<p><b>Ерөнхий арга (Бигелоу):</b> F₀ = ∫10<sup>(T − 121.1)/z</sup>dt, z = 10 °C. Бага хүчиллэг (pH &gt; 4.6) лаазанд «бочлиний халаалт» 12D ≈ F₀ 3 мин нь доод хэмжээ; үйлдвэрт ихэвчлэн F₀ 5–8 (сургалтын). Чанар: C₁₀₀ = ∫10<sup>(T − 100)/33</sup>dt, тиамин D₁₂₁ ≈ 158 мин, z ≈ 25 °C.</p>" +
      "<p><b>Боллын арга:</b> lg(T<sub>R</sub> − T) = lg[j(T<sub>R</sub> − T<sub>0</sub>)] − t/f<sub>h</sub>; залруулсан тэг — CUT-ийн 58 %. Онолоор (төгсгөлөг цилиндр, дамжуулал) f<sub>h</sub> = 2.303/[α(2.405²/R² + π²/H²)], төвийн j<sub>h</sub> ≈ 2.04. Тоон утга — сургалтын.</p>",
    safety: "Автоклавыг агааржуулалтын (venting) горимоор агааргүй болгоно — агаар үлдвэл хүйтэн цэг үүснэ; даралттай үед тагийг хэзээ ч бүү нээ (түгжээ); хөргөхдөө даралтын тэнцвэрийг барьж лаазны хэв гажилтаас сэргийл; хөргөх усыг хлоржуулна; түлэгдэхээс хамгаалах бээлий, нүүрний хаалт.",
    steps: ["Лааз, бүтээгдэхүүн, термопарын байрлалыг сонгоно", "Автоклавын T, CUT, барих хугацааг тохируулж процессыг ажиллуулна", "Дулаан нэвтрэх муруй ба F₀-ийг бүртгэнэ", "Боллын f_h, j_h-г хагас лог муруйгаас тодорхойлно", "Хүйтэн цэг ба F₀-ийн хамгийн бага утгыг олно", "F₀ зорилтын барих хугацааг тооцож чанарын алдагдалтай харьцуулна"],
    params: [
      { k: "can", n: "Лаазны хэмжээ", opts: Object.keys(CANS).map((k) => [k, CANS[k][0]]), v: "m" },
      { k: "prd", n: "Бүтээгдэхүүн", opts: Object.keys(PRD).map((k) => [k, PRD[k][0]]), v: "cond" },
      { k: "tc", n: "Термопарын байрлал", opts: Object.keys(TCP).map((k) => [k, TCP[k][0]]), v: "c" },
      { k: "it", n: "Анхны T (IT)", u: "°C", min: 20, max: 80, step: 1, v: 40 },
      { k: "tr", n: "Автоклавын T", u: "°C", min: 110, max: 130, step: 0.5, v: 121.1 },
      { k: "cut", n: "Халаах хугацаа (CUT)", u: "мин", min: 3, max: 15, step: 1, v: 10 },
      { k: "hold", n: "Барих хугацаа", u: "мин", min: 10, max: 240, step: 1, v: 70 },
      { k: "f0", n: "Зорилтот F₀", u: "мин", min: 3, max: 12, step: 0.5, v: 6 },
      { k: "spd", n: "Хугацааны хурд", u: "с/с", min: 30, max: 900, step: 30, v: 240 },
      { k: "cv", n: "График", opts: [["T", "Дулаан нэвтрэх муруй"], ["ball", "Хагас лог (Болл)"], ["F", "F₀ хуримтлал"]], v: "T" },
    ],
    actions: [{ k: "start", n: "Процесс эхлүүлэх", pri: true, icon: "play" }, { k: "skip", n: "Процессыг дуусгах", icon: "timer" }, { k: "ball", n: "Боллын f_h, j_h", icon: "board" }, { k: "cold", n: "Хүйтэн цэг (F₀ зураглал)", icon: "search" }, { k: "opt", n: "F₀ зорилтын барих хугацаа", icon: "check" }],
    chart: { x: "Хугацаа, мин", y: "Температур, °C", type: "line", series: [{ n: "Автоклав" }, { n: "Термопар" }] },
    cols: ["Горим", "Термопар", "F₀ TC, мин", "F₀ min, мин", "C₁₀₀, мин", "Тэмдэглэл"],
    view: { pos: [0.2, 7.0, 12.4], target: [-0.2, 1.6, -0.5] },
    reset() { clearAll(); placeCans(); paint(); setChart(); drawHMI(); X.result(null); },
    onParam(k) { if (k === "cv") { setChart(); return; } if (k === "tc") { placeCans(); if (!run) { S.Fc = S.F[tcK()]; } } if (k === "can" || k === "prd" || k === "it") { if (S.t > 0) X.note("Шинэ нөхцөл — процесс эхнээс"); clearAll(); placeCans(); paint(); setChart(); } if (k === "f0" && cold) verdict(); dirty = true; },
    onAction(k) {
      if (k === "start") { if (run) { X.note("Процесс явж байна"); return; } clearAll(); run = true; X.step(0); setChart(); }
      else if (k === "skip") { if (!run) { X.note("Процесс явахгүй байна"); return; } while (run) step(30); setChart(); }
      else if (k === "ball") { if (!done) { X.note("Эхлээд процессыг дуусгана", true); return; } if (!doBall()) return; X.step(3); X.row(["Болл", tcp()[0], `fh ${nf(ball.fh, 1)}`, `jh ${nf(ball.jh, 2)}`, `онол fh ${nf(ball.fth, 1)}`, `T_pih ${nf(ball.pih, 1)} °C, t₀ = 0.58·CUT`]); if (P.cv !== "ball") X.setParam("cv", "ball"); setChart(); verdict(); }
      else if (k === "cold") { if (!done) { X.note("Эхлээд процессыг дуусгана", true); return; } doCold(); X.step(4); X.row(["Хүйтэн цэг", `r ${nf(cold.i / NR, 2)}R, z ${nf(cold.j / NZ, 2)}H`, nf(S.Fc, 2), nf(cold.F, 2), nf(S.C100, 1), `тиамин ${nf(cold.ret * 100, 1)} %`]);
        for (let v = 0; v < pcol.length / 3; v++) { const pos = pg.attributes.position, i = clamp(Math.round(Math.abs(pos.getX(v)) / CVR * NR), 0, NR), j = clamp(Math.round(pos.getY(v) / CVH * NZ), 0, NZ), f = S.F[j * nr + i], cc = heat(clamp(Math.log10(Math.max(1e-3, f / Math.max(1e-3, cold.F))) / 2, 0, 1)); pcol[v * 3] = cc.r; pcol[v * 3 + 1] = cc.g; pcol[v * 3 + 2] = cc.b; } pg.attributes.color.needsUpdate = true;
        X.note("Огтлол F₀-ийн харьцангуй зураглалаар будагдлаа (цэнхэр — хүйтэн цэг)"); verdict(); }
      else if (k === "opt") { doOpt(); X.step(5); X.row(["F₀ зорилт", `${nf(+P.f0, 1)} мин`, "—", opt.hold ? nf(opt.F, 2) : "—", "—", opt.hold ? `барих хугацаа ≈ ${nf(opt.hold, 1)} мин (хүйтэн цэгээр)` : "240 мин-д ч хүрэхгүй"]); verdict(); }
      dirty = true;
    },
    tick(dt) { dt = clamp(fin(dt), 0, 0.05); if (run) step(dt * +P.spd); lidA += ((run ? 0 : -1.2) - lidA) * Math.min(1, dt * 3); lid.rotation.x = lidA;
      const tm = S.t / 60; steam.set(run && tm < +P.cut + +P.hold ? 0.8 : 0);
      if (gt(dt) && (dirty || run)) { dirty = false; if (run) paint(); drawHMI(); } },
    read() { const r = [["Хугацаа", nf(S.t / 60, 1), "мин"], ["Автоклав", nf(TRat(S.t / 60), 1), "°C"], ["Термопар", nf(S.T[tcK()], 1), "°C"], ["F₀ (термопар)", nf(S.Fc, 2), "мин"], ["C₁₀₀", nf(S.C100, 1), "мин"]];
      if (ball) r.push(["f_h / j_h", `${nf(ball.fh, 1)} / ${nf(ball.jh, 2)}`]); if (cold) r.push(["F₀ min (хүйтэн цэг)", nf(cold.F, 2), "мин"], ["Тиамин", nf(cold.ret * 100, 1), "%"]); if (opt && opt.hold) r.push(["Шаардлагатай барих хугацаа", nf(opt.hold, 1), "мин"]); return r; },
    busy: () => run,
    snap: () => ({ run, done, t: r3(S.t), mode: S.mode, C100: r3(S.C100), T: Array.from(S.T, (v) => Math.round(v * 100) / 100), F: Array.from(S.F, (v) => +v.toPrecision(5)), Lt: Array.from(S.Lt, (v) => +v.toPrecision(5)), hist: hist.slice(-400), ball: !!ball, cold: !!cold }),
    load(s) {
      if (!s) return; run = !!s.run; done = !!s.done; S.t = num(s.t, 0, 1e5, 0); S.mode = s.mode === 1 ? 1 : 0; S.C100 = num(s.C100, 0, 1e6, 0);
      const a = Array.isArray(s.T) ? s.T : [], f = Array.isArray(s.F) ? s.F : [], l = Array.isArray(s.Lt) ? s.Lt : []; for (let k = 0; k < NN; k++) { S.T[k] = num(a[k], -20, 200, +P.it); S.F[k] = num(f[k], 0, 1e6, 0); S.Lt[k] = num(l[k], 0, 1e6, 0); }
      S.Fc = S.F[tcK()]; hist = arrN(s.hist, 900, 4); lastH = hist.length ? hist[hist.length - 1][0] : -1; ball = null; cold = null; opt = null; weights(); if (s.ball && done) doBall(); if (s.cold && done) doCold(); placeCans(); paint(); setChart(); dirty = true; if (cold) verdict();
    },
    dispose() { pg.dispose(); },
  };
  return I;
};

/* ======================= pack — хальсны хаалт (OTR/WVTR), MAP толгойн хийн динамик ======================= */
M.pack = (X) => {
  const P = X.p;
  // давхарга: [нэр, OTR (25 мкм, 23 °C, 0 % RH) см³/(м²·өдөр·атм), WVTR (25 мкм, 38 °C/90 %) г/(м²·өдөр), Ea кЖ/моль, RH мэдрэг байдал 1/%, D_O₂ м²/с, тогтмол (зузаанаас үл хамаарах)]
  const LY = { LDPE: ["LDPE", 7750, 18, 42, 0, 4.6e-11], HDPE: ["HDPE", 2000, 6, 36, 0, 1.7e-11], BOPP: ["BOPP", 1700, 5, 40, 0, 1e-11], PET: ["PET", 75, 18, 27, 0, 4e-13], PA: ["PA6", 30, 200, 45, 0.0122, 3e-13],
    EVOH: ["EVOH", 0.3, 50, 50, 0.0256, 1e-14], PVDC: ["PVDC", 2.5, 1.5, 55, 0, 3e-14], AL: ["Al тугалган цаас", 0.02, 0.01, 0, 0, 0, 1], MET: ["Металлжуулсан PET", 1.0, 0.5, 27, 0, 0, 1] };
  const STR = { pe: ["PET12/LDPE50", [["PET", 12], ["LDPE", 50]], "#bfdbfe"], pa: ["BOPA15/LDPE60 (вакуум уут)", [["PA", 15], ["LDPE", 60]], "#ddd6fe"], ev: ["PET12/EVOH5/LDPE50", [["PET", 12], ["EVOH", 5], ["LDPE", 50]], "#bbf7d0"],
    al: ["PET12/Al9/LDPE75", [["PET", 12], ["AL", 9], ["LDPE", 75]], "#d4d4d8"], met: ["metPET12/LDPE50", [["MET", 12], ["LDPE", 50]], "#e5e7eb"], pp: ["BOPP30 (нэг давхарга)", [["BOPP", 30]], "#fef3c7"], ld: ["LDPE60 (нэг давхарга)", [["LDPE", 60]], "#f1f5f9"] };
  // бүтээгдэхүүн: [нэр, O₂, CO₂, N₂ (%), масс кг, усны хувь, O₂ хэрэглээ мл/(кг·өдөр) 2 °C, шалгуур, өнгө]
  const PD = { meat: ["Үхрийн шинэ мах — өндөр O₂ (70/30)", 70, 30, 0, 0.4, 0.74, 8, "meat", "#b91c1c"], chz: ["Хатуу бяслаг — CO₂/N₂ (30/70)", 0, 30, 70, 0.3, 0.38, 0.4, "chz", "#facc15"], nut: ["Шарсан самар — N₂ (O₂ ≤ 1 %)", 1, 0, 99, 0.2, 0.03, 0.6, "nut", "#a16207"] };
  const A = 0.04; let test = null, th = [], st = null, sh = [], dirty = true, lidY = 0;
  const str = () => STR[P.str] || STR.pe, pd = () => PD[P.pd] || PD.meat, gt = gate(8);
  /* ---- загвар ---- */
  function lam(Tc = +P.T, rh = +P.rh) { let ro = 0, rw = 0, dom = null, dmax = -1; const TK = Tc + 273.15;
    for (const [k, L] of str()[1]) { const l = LY[k], fo = l[6] ? l[1] : l[1] * 25 / L, otr = fo * Math.exp(-l[3] * 1e3 / RG * (1 / TK - 1 / 296.15)) * Math.exp(l[4] * rh), wv = l[6] ? l[2] : l[2] * 25 / L; ro += 1 / otr; rw += 1 / wv; if (1 / otr > dmax) { dmax = 1 / otr; dom = { k, L, D: l[5] }; } }
    return { otr: 1 / ro, wvtr: 1 / rw, dom }; }
  const wvAt = (Tc, rhOut, rhIn) => lam(Tc, rhOut).wvtr * psat(Tc) * Math.max(0, rhOut - rhIn) / 100 / (psat(38) * 0.9);
  function testStart() { const q = lam(23, +P.rh), d = q.dom, th0 = d.D > 0 ? Math.pow(d.L * 1e-6, 2) / (6 * d.D) : 30; test = { t: 0, q, th: th0, dur: Math.max(600, th0 * 6), run: true, J: 0, wv: lam(38, 90).wvtr }; th = []; }
  function flux(tt) { const d = test.q.dom, L = d.L * 1e-6; if (!(d.D > 0)) return 1 - Math.exp(-tt / 20); let f = 1; for (let n = 1; n <= 40; n++) f += 2 * (n % 2 ? -1 : 1) * Math.exp(-d.D * n * n * Math.PI * Math.PI * tt / (L * L)); return clamp(f, 0, 1); }
  function testStep(sec) { const T_ = test; T_.t = Math.min(T_.dur, T_.t + sec); const f = flux(T_.t), d = T_.q.dom;
    T_.J = T_.q.otr * f; if (!th.length || T_.t - th[th.length - 1][0] * 60 >= T_.dur / 120) { th.push([r3(T_.t / 60), r3(f)]); if (P.cv === "perm") X.plot(0, T_.t / 60, f); dirty = true; }
    if (T_.t >= T_.dur) { T_.run = false; X.step(0); X.row(["ASTM D3985 / F1249", str()[0], `OTR ${nf(T_.q.otr)}`, `WVTR ${nf(T_.wv)}`, `θ ${nf(T_.th / 60, 1)} мин`, `23 °C, ${nf(+P.rh, 0)} % RH; хаалт — ${LY[d.k][0]} ${d.L} мкм`]); } }
  function packStart() { const p = pd(), V = +P.hs; st = { d: 0, n: [V * 10 * p[1], V * 10 * p[2], V * 10 * p[3]], D: 0, wg: 0, run: false, fail: null, V0: V * 1000 }; sh = [[0, p[1], p[2], r3(V * 1000)]]; }
  function storeStep(days) { const S_ = st, p = pd(), Tc = +P.T, q = lam(Tc, 75), TR = [q.otr, 4 * q.otr, 0.25 * q.otr], out = [0.209, 0.0004, 0.79]; let left = days;
    while (left > 1e-9) { const h = Math.min(0.02, left); left -= h; const V = S_.n[0] + S_.n[1] + S_.n[2], pp = S_.n.map((x) => x / Math.max(1e-6, V));
      for (let i = 0; i < 3; i++) S_.n[i] = Math.max(0, S_.n[i] + TR[i] * A * (out[i] - pp[i]) * h);
      const Seq = 1.71 * Math.exp(-0.0333 * Tc) * p[5] * p[4] * 1000 * pp[1], dD = (Seq - S_.D) * (1 - Math.exp(-h / 0.5)); S_.D += dD; S_.n[1] = Math.max(0, S_.n[1] - dD);
      const rO = p[6] * p[4] * Math.exp(-S_.d / 4) * Math.pow(2.5, (Tc - 2) / 10) * clamp(pp[0] / 0.02, 0, 1); S_.n[0] = Math.max(0, S_.n[0] - rO * h);
      if (p[7] === "nut") S_.wg += wvAt(Tc, 0.75, 0.2) * A * h; S_.d += h;
      const V2 = S_.n[0] + S_.n[1] + S_.n[2], o2 = S_.n[0] / V2 * 100, co2 = S_.n[1] / V2 * 100, mg = S_.wg / (p[4] * 10);
      if (!S_.fail) { const f = p[7] === "meat" ? (o2 < 40 ? "O₂ < 40 % (өнгө бараантна)" : co2 < 15 ? "CO₂ < 15 %" : null) : p[7] === "chz" ? (o2 > 1 ? "O₂ > 1 % (хөгц)" : null) : (o2 > 2 ? "O₂ > 2 % (тос исэлдэнэ)" : mg > 1.5 ? "чийг +1.5 г/100 г (шаржигнах чанар алдагдана)" : null); if (f) S_.fail = { d: S_.d, why: f }; }
      if (S_.d - sh[sh.length - 1][0] >= 0.25) { sh.push([r3(S_.d), r3(o2), r3(co2), r3(V2)]); if (P.cv === "map") { X.plot(0, S_.d, o2); X.plot(1, S_.d, co2); X.plot(2, S_.d, 100 - o2 - co2); } dirty = true; }
      if (S_.d >= +P.days) { S_.run = false; X.step(3); verdict(); break; } } }
  /* ---- 3D ---- */
  const tg = new T.Group(); X.add(tg, -4.6, 0, -0.6); tg.add(X.rbox(2.6, 1.4, 1.9, 0.08, "#e7ebf1", { r: 0.5 })); X.tag(tg.children[0], "Хийн нэвчилтийн багаж — кулонометрийн O₂ мэдрэгч (ASTM D3985), WVTR (ASTM F1249)");
  const c1 = X.cyl(0.55, 0.55, 0.25, "#94a3b8", SS); c1.position.set(0, 1.4, 0); tg.add(c1); const filmM = own(X, "#bfdbfe", { op: 0.75, r: 0.2 }), fd = X.cyl(0.62, 0.62, 0.02, filmM); fd.position.set(0, 1.65, 0); tg.add(fd); const c2 = X.cyl(0.55, 0.55, 0.25, "#94a3b8", SS); c2.position.set(0, 1.67, 0); tg.add(c2);
  X.tag(fd, "Туршилтын хальс — нэвчилтийн нүдэнд хавчсан (50 см²)"); const pscr = X.screen(1.6, 0.6, { px: 420 }); pscr.mesh.position.set(0, 0.85, 0.96); tg.add(pscr.mesh);
  X.add(X.tube([[-5.9, 1.5, -0.6], [-6.6, 1.5, -0.6], [-6.6, 0.1, -1.8]], 0.04, "#60a5fa")); X.tag(X.add(X.cyl(0.35, 0.35, 2.4, "#1e3a8a", SS), -6.9, 0, -1.9), "N₂ зөөгч хий (1 % H₂)");
  const rolls = Object.keys(STR).slice(0, 4).map((k, i) => { const r = X.cyl(0.32, 0.32, 1.4, own(X, STR[k][2], { r: 0.3 })); r.rotation.z = Math.PI / 2; r.position.set(-5.0, 0.33, 0.9 + i * 0.7); X.g.add(r); return r; }); X.tag(rolls[0], "Хальсны ороомгууд (бүтцүүд)");
  const sg = new T.Group(); X.add(sg, 0.6, 0, -0.4); sg.add(X.rbox(3.2, 0.9, 2.4, 0.08, "#cbd5e1", SS)); X.tag(sg.children[0], "Тавиур битүүмжлэгч (вакуум – хий дүүргэх – лацдах)");
  const head = X.box(2.8, 0.35, 2.0, "#64748b", SS); head.position.y = 2.7; sg.add(head); [[-1.4, -1.0], [1.4, -1.0], [-1.4, 1.0], [1.4, 1.0]].forEach(([x, z]) => { const p_ = X.cyl(0.05, 0.05, 2.0, "#94a3b8", SS); p_.position.set(x, 0.9, z); sg.add(p_); });
  const TW = 2.0, TD = 1.4, TH = 0.55, tray = X.box(TW, TH, TD, own(X, "#1f2937", { r: 0.4 })); tray.position.y = 0.9; sg.add(tray); X.tag(tray, "PP/EVOH/PP тавиур (хий нэвтрүүлэхгүй гэж үзнэ)");
  const prodM = own(X, "#b91c1c", { r: 0.7 }), steak = X.rbox(1.4, 0.3, 0.9, 0.12, prodM); steak.position.y = 1.0; sg.add(steak);
  const nuts = imesh(X, new T.SphereGeometry(0.07, 8, 6), own(X, "#a16207", { r: 0.6 }), 60, sg); for (let i = 0; i < 60; i++) put(nuts, i, -0.8 + (i % 10) * 0.18, 1.0 + ((i / 30) | 0) * 0.1, -0.5 + (((i / 10) | 0) % 3) * 0.4); nuts.instanceMatrix.needsUpdate = true;
  const lg = new T.PlaneGeometry(TW, TD, 12, 8); lg.rotateX(-Math.PI / 2); lg.translate(0, 0.9 + TH, 0); const lp0 = Float32Array.from(lg.attributes.position.array), lidM = own(X, "#bfdbfe", { op: 0.55, r: 0.15, side: 1 }); const lid = new T.Mesh(lg, lidM); lid.renderOrder = 2; sg.add(lid); X.tag(lid, "Таглах хальс — савлагаа агших/хөөрөх");
  const ga = X.device({ w: 1.5, h: 1.0, d: 1.0, color: "#f1f5f9", screen: { w: 1.15, h: 0.5, px: 360 } }); X.add(ga.g, 3.7, 0, 0.6); X.tag(ga.g.children[0], "Толгойн хийн анализатор (O₂ — электрохими, CO₂ — NDIR)");
  X.add(X.tube([[3.2, 0.7, 0.6], [2.4, 1.3, 0.3], [1.4, 1.55, 0.0]], 0.02, "#334155"));
  const hmi = stand(X, 2.8, 1.9, 0.3, 720); X.add(hmi.g, 6.1, 0, -1.2, -0.45);
  function visuals() { const s = str(), p = pd(); filmM.color.copy(X.col(s[2])); lidM.color.copy(X.col(s[2])); prodM.color.copy(X.col(p[8])); steak.visible = p[7] !== "nut"; nuts.visible = p[7] === "nut"; steak.scale.set(p[7] === "chz" ? 0.9 : 1, p[7] === "chz" ? 1.6 : 1, 1);
    const V = st ? st.n[0] + st.n[1] + st.n[2] : 0, c = st ? clamp((st.V0 - V) / st.V0, -0.3, 0.9) : 0; const pos = lg.attributes.position;
    for (let v = 0; v < pos.count; v++) { const x = lp0[v * 3] / (TW / 2), z = lp0[v * 3 + 2] / (TD / 2); pos.setY(v, lp0[v * 3 + 1] - c * 0.5 * (1 - x * x) * (1 - z * z)); } pos.needsUpdate = true; lg.computeVertexNormals();
    pscr.set(test ? [`O₂TR ${nf(test.J)}`, "см³/(м²·өдөр)"] : ["O₂TR —"]); const o2 = st ? st.n[0] / V * 100 : 0, co2 = st ? st.n[1] / V * 100 : 0; ga.scr.set(st ? [`O₂ ${nf(o2, 1)} %`, `CO₂ ${nf(co2, 1)} %`] : ["O₂ — / CO₂ —"]);
    const q = lam(); hmi.scr.set((cx, W, H) => board(cx, W, H, `Савлагаа · ${s[0]}`, [["OTR (T, RH)", `${nf(q.otr)} см³/(м²·өдөр)`], ["WVTR (38 °C/90 %)", `${nf(q.wvtr)} г/(м²·өдөр)`], ["Хаалтын давхарга", `${LY[q.dom.k][0]} ${q.dom.L} мкм`],
      ["Хадгалалт", st ? `${nf(st.d, 1)} / ${nf(+P.days, 0)} өдөр` : "—"], ["Толгойн хий, мл", st ? `${nf(V, 0)} (эхэнд ${nf(st.V0, 0)})` : "—"], ["Шалгуур", st && st.fail ? `${nf(st.fail.d, 1)} өдөрт: ${st.fail.why}` : st ? "хангаж байна" : "—", st && st.fail ? "#fca5a5" : null]])); }
  function setChart() {
    if (P.cv === "perm") { X.chartCfg({ x: "Хугацаа, мин", y: "J(t) / J∞", type: "line", series: [{ n: "Нэвчилтийн урсгал", c: "#2563eb" }], lines: test ? [{ x: test.th / 60, n: "θ = L²/6D", c: "#e11d48" }] : [] }); X.plotSet(0, th); }
    else { X.chartCfg({ x: "Хадгалалт, өдөр", y: "Толгойн хий, %", type: "line", series: [{ n: "O₂", c: "#2563eb" }, { n: "CO₂", c: "#e11d48" }, { n: "N₂ (+Ar)", c: "#94a3b8" }], lines: pd()[7] === "meat" ? [{ y: 40, n: "O₂ 40 %", c: "#2563eb" }] : pd()[7] === "chz" ? [{ y: 1, n: "O₂ 1 %", c: "#2563eb" }] : [{ y: 2, n: "O₂ 2 %", c: "#2563eb" }] });
      X.plotSet(0, sh.map((p) => [p[0], p[1]])); X.plotSet(1, sh.map((p) => [p[0], p[2]])); X.plotSet(2, sh.map((p) => [p[0], r3(100 - p[1] - p[2])])); }
  }
  function verdict() { if (!st) return; const p = pd(), q = lam(), V = st.n[0] + st.n[1] + st.n[2];
    X.result(`<b>${str()[0]}</b>: OTR ${nf(q.otr)} см³/(м²·өдөр·атм) (${nf(+P.T, 0)} °C, ${nf(+P.rh, 0)} % RH), WVTR ${nf(q.wvtr)} г/(м²·өдөр). <b>${p[0]}</b>, толгойн хий ${nf(st.V0, 0)} мл, G/P ${nf(st.V0 / (p[4] * 1000), 1)}: ${nf(st.d, 1)} өдрийн дараа O₂ ${nf(st.n[0] / V * 100, 1)} %, CO₂ ${nf(st.n[1] / V * 100, 1)} %, эзлэхүүн ${nf(V / st.V0 * 100, 0)} %` +
      (p[7] === "nut" ? `, чийг +${nf(st.wg / (p[4] * 10), 2)} г/100 г` : "") + (st.D > 1 ? ` (CO₂ ${nf(st.D, 0)} мл бүтээгдэхүүнд уусав)` : "") + `. ${st.fail ? `<b>Хадгалах хугацаа ≈ ${nf(st.fail.d, 1)} өдөр</b> — ${st.fail.why}.` : `Шалгуур ${nf(+P.days, 0)} өдөр хангагдсан.`}`); }

  const I = {
    title: "Сав баглаа боодол: олон давхаргат хальсны OTR/WVTR ба MAP толгойн хийн динамик",
    goal: "Олон давхаргат хальсны <b>OTR ба WVTR</b>-ийг давхаргын цуваа эсэргүүцэл, T (Аррениус), RH-аар тооцож <b>ASTM D3985</b> туршилтын шилжилтийн урсгал, <b>хоцролтын хугацаа θ = L²/6D</b>-г ажиглах; хийн орчныг өөрчилсөн савлагаанд (<b>MAP</b>) толгойн хийн O₂/CO₂/N₂ найрлага, <b>CO₂ уусалтаас болсон агшилт</b>, чийг шингээлтийг хадгалалтын хугацаанд загварчилж хадгалах хугацааг шалгуураар тогтоох.",
    kit: ["Хийн нэвчилтийн багаж (кулонометрийн O₂, ASTM D3985 / ISO 15105-2)", "Усны уурын нэвчилт (ASTM F1249, хэт улаан туяа)", "Хальсны ороомгууд (PET, BOPA, EVOH, Al, metPET, BOPP, LDPE)", "Тавиур битүүмжлэгч (вакуум/хий дүүргэлт), хийн холигч", "Толгойн хийн анализатор (O₂, CO₂)"],
    theory: "<p><b>Олон давхарга:</b> 1/OTR = Σ L<sub>i</sub>/P<sub>i</sub> (цуваа эсэргүүцэл), P(T) = P₂₃·e<sup>−Ea/R(1/T − 1/296)</sup>; EVOH, PA ус шингээж RH өсөхөд хаалт нь эрс муудна (энд e<sup>k·RH</sup>). CO₂ нэвчилт ≈ 4×O₂, N₂ ≈ 0.25×O₂ (полиолефин). WVTR-ийг өөр нөхцөлд уурын даралтын зөрүүгээр шилжүүлнэ.</p>" +
      "<p><b>Шилжилтийн үе:</b> J(t)/J<sub>∞</sub> = 1 + 2Σ(−1)<sup>n</sup>exp(−Dn²π²t/L²); хоцролтын хугацаа θ = L²/(6D) — хаалтын давхаргаар тодорхойлогдоно; тогтворжоогүй үед уншвал OTR бага гарна.</p>" +
      "<p><b>MAP:</b> dn<sub>i</sub>/dt = TR<sub>i</sub>·A·(p<sub>i,гадна</sub> − p<sub>i</sub>) − хэрэглээ; CO₂ бүтээгдэхүүний усанд уусна (Хенри: S ≈ 1.71·e<sup>−0.033T</sup> л/(л·атм)) — толгойн хий багасч савлагаа агшина, тиймээс G/P ≥ 2 байлгана. Шалгуур (сургалтын): мах O₂ ≥ 40 %, CO₂ ≥ 15 %; бяслаг O₂ ≤ 1 %; самар O₂ ≤ 2 %, чийг ≤ +1.5 г/100 г.</p>",
    safety: "Шахсан хийн баллоныг (O₂, CO₂, N₂) бэхэлж, O₂-той тосон гараар бүү ажилла (гал); CO₂ битүү өрөөнд хуримтлагдана — агааржуулалт; битүүмжлэгчийн халуун эрүү, хавчих хэсэгт гар бүү хийх; кулонометрийн мэдрэгчийн H₂ холимог хийн алдагдлыг шалга.",
    steps: ["Хальсны бүтэц ба туршилтын нөхцөлийг (T, RH) сонгоно", "ASTM D3985-аар OTR туршилт хийж θ ба тогтвортой урсгалыг бүртгэнэ", "Бүтээгдэхүүн, хийн найрлага, толгойн хийн эзлэхүүнийг сонгож савлана", "Хадгалалтын T-д толгойн хийг хянана", "Шалгуураар хадгалах хугацааг тогтоож бүтэц, G/P-ийг дүгнэнэ"],
    params: [
      { k: "str", n: "Хальсны бүтэц", opts: Object.keys(STR).map((k) => [k, STR[k][0]]), v: "pe" },
      { k: "rh", n: "Харьцангуй чийгшил (RH)", u: "%", min: 0, max: 90, step: 5, v: 50 },
      { k: "pd", n: "Бүтээгдэхүүн ба хий", opts: Object.keys(PD).map((k) => [k, PD[k][0]]), v: "meat" },
      { k: "hs", n: "Толгойн хийн эзлэхүүн", u: "л", min: 0.2, max: 1.5, step: 0.05, v: 0.8 },
      { k: "T", n: "Хадгалах T", u: "°C", min: 0, max: 25, step: 1, v: 2 },
      { k: "days", n: "Хадгалах хугацаа", u: "өдөр", min: 3, max: 60, step: 1, v: 14 },
      { k: "spd", n: "Хугацааны хурд", u: "өдөр/с", min: 0.2, max: 5, step: 0.1, v: 1 },
      { k: "cv", n: "График", opts: [["map", "Толгойн хий (MAP)"], ["perm", "Нэвчилтийн шилжилт"]], v: "map" },
    ],
    actions: [{ k: "test", n: "OTR туршилт (ASTM D3985)", icon: "search" }, { k: "pack", n: "Хий дүүргэж битүүмжлэх", icon: "check" }, { k: "store", n: "Хадгалалт эхлүүлэх", pri: true, icon: "play" }, { k: "anal", n: "Толгойн хий шинжлэх", icon: "eye" }, { k: "skip", n: "Явж буйг дуусгах", icon: "timer" }],
    chart: { x: "Хадгалалт, өдөр", y: "Толгойн хий, %", type: "line", series: [{ n: "O₂" }, { n: "CO₂" }, { n: "N₂" }] },
    cols: ["Алхам", "Бүтэц / бүтээгдэхүүн", "Хэмжилт 1", "Хэмжилт 2", "Хэмжилт 3", "Тэмдэглэл"],
    view: { pos: [0.0, 7.2, 12.4], target: [-0.2, 1.4, -0.4] },
    reset() { test = null; th = []; st = null; sh = []; visuals(); setChart(); X.result(null); },
    onParam(k) { if (k === "cv") { setChart(); return; } if (k === "str" || k === "rh") { if (test && !test.run) X.note("Бүтэц/нөхцөл өөрчлөгдсөн — туршилтыг дахин хий"); } if ((k === "pd" || k === "hs") && st && !st.run) { st = null; sh = []; setChart(); } if (k === "pd") setChart(); if (st && !st.run && (k === "str" || k === "T")) verdict(); dirty = true; },
    onAction(k) {
      if (k === "test") { if (test && test.run) { X.note("Туршилт явж байна"); return; } testStart(); if (P.cv !== "perm" && !(st && st.run)) X.setParam("cv", "perm"); setChart(); }
      else if (k === "pack") { if (st && st.run) { X.note("Хадгалалт явж байна"); return; } packStart(); X.step(1); X.step(2); const p = pd(); X.row(["Савлах", p[0], `O₂ ${p[1]} %`, `CO₂ ${p[2]} %`, `${nf(+P.hs * 1000, 0)} мл`, `G/P ${nf(+P.hs / p[4], 1)}, ${str()[0]}`]); }
      else if (k === "store") { if (!st) { X.note("Эхлээд савлана", true); return; } if (st.run) { X.note("Хадгалалт явж байна"); return; } if (st.d > 0) packStart(); st.run = true; if (P.cv !== "map") X.setParam("cv", "map"); setChart(); }
      else if (k === "anal") { if (!st) { X.note("Савлаагүй байна", true); return; } const V = st.n[0] + st.n[1] + st.n[2]; X.row(["Толгойн хий", `${nf(st.d, 1)} өдөр, ${nf(+P.T, 0)} °C`, `O₂ ${nf(st.n[0] / V * 100, 1)} %`, `CO₂ ${nf(st.n[1] / V * 100, 1)} %`, `${nf(V, 0)} мл`, st.fail ? st.fail.why : "шалгуур хангана"]); X.step(4); verdict(); }
      else if (k === "skip") { let any = false; if (test && test.run) { testStep(1e9); any = true; } if (st && st.run) { storeStep(+P.days + 1); any = true; } if (!any) X.note("Явж буй процесс алга"); setChart(); }
      dirty = true;
    },
    tick(dt) { dt = clamp(fin(dt), 0, 0.05); if (test && test.run) testStep(dt * test.dur / 12); if (st && st.run) storeStep(dt * +P.spd); head.position.y = lerp(head.position.y, st && st.d === 0 ? 1.55 : 2.7, Math.min(1, dt * 4));
      if (gt(dt) && dirty) { dirty = false; visuals(); } },
    read() { const q = lam(), r = [["OTR", nf(q.otr), "см³/(м²·өдөр·атм)"], ["WVTR (38 °C/90 %)", nf(q.wvtr), "г/(м²·өдөр)"]]; if (test) r.push(["θ (хоцролт)", nf(test.th / 60, 1), "мин"], ["Туршилтын урсгал", nf(test.J)]);
      if (st) { const V = st.n[0] + st.n[1] + st.n[2]; r.push(["Хадгалалт", nf(st.d, 1), "өдөр"], ["O₂ / CO₂", `${nf(st.n[0] / V * 100, 1)} / ${nf(st.n[1] / V * 100, 1)}`, "%"], ["Толгойн хий", nf(V, 0), "мл"]); if (st.fail) r.push(["Хадгалах хугацаа", nf(st.fail.d, 1), "өдөр"]); } return r; },
    busy: () => !!(test && test.run || st && st.run),
    snap: () => ({ test: test ? { t: r3(test.t), run: test.run } : null, th: th.slice(-130), st: st ? { d: r3(st.d), n: st.n.map(r3), D: r3(st.D), wg: r3(st.wg), run: st.run, V0: st.V0, fail: st.fail ? { d: r3(st.fail.d), why: String(st.fail.why).slice(0, 80) } : null } : null, sh: sh.slice(-260) }),
    load(s) {
      if (!s) return; th = arrN(s.th, 130, 2); sh = arrN(s.sh, 260, 4);
      if (s.test && typeof s.test === "object") { const th0 = th; testStart(); th = th0; test.t = num(s.test.t, 0, test.dur, 0); test.run = !!s.test.run && test.t < test.dur; test.J = test.q.otr * flux(test.t); } else test = null;
      if (s.st && typeof s.st === "object") { packStart(); const n = Array.isArray(s.st.n) ? s.st.n : []; st.n = [0, 1, 2].map((i) => num(n[i], 0, 1e5, 0)); st.d = num(s.st.d, 0, 400, 0); st.D = num(s.st.D, 0, 1e5, 0); st.wg = num(s.st.wg, 0, 1e4, 0); st.run = !!s.st.run; st.V0 = num(s.st.V0, 1, 1e5, st.V0);
        st.fail = s.st.fail && typeof s.st.fail === "object" ? { d: num(s.st.fail.d, 0, 400, 0), why: String(s.st.fail.why || "").slice(0, 80) } : null; if (!sh.length) sh = [[0, 0, 0, st.V0]]; } else st = null;
      setChart(); dirty = true; if (st && !st.run && st.d > 0) verdict();
    },
    dispose() { lg.dispose(); },
  };
  return I;
};

/* ======================= store — хүйтэн агуулах: амьсгал, T тархалт, этилен, ачаалал ======================= */
M.store = (X) => {
  const P = X.p;
  // [нэр, f, g (ASHRAE: RR = f·(9T/5+32)^g мг CO₂/(кг·ц)), транспирацийн коэф. мг/(кг·с·МПа), этилен 20 °C мкл/(кг·ц), этиленд мэдрэг (0–2), T_opt мин, T_opt макс, RH_opt, хөргөлтийн гэмтлийн T, өнгө, c_p кЖ/(кг·К)]
  const PD = { apple: ["Алим", 5.6871e-4, 2.5977, 42, 30, 1, -1, 2, 92, -1.5, "#dc2626", 3.6], pot: ["Төмс", 0.017096, 1.769, 25, 0.05, 1, 4, 8, 93, 3, "#c8a26b", 3.4],
    cab: ["Байцаа", 6.0803e-4, 2.6183, 223, 0.05, 2, 0, 1, 98, -1, "#86efac", 3.9], car: ["Лууван", 0.050018, 1.7926, 1207, 0.05, 2, 0, 1, 98, -1, "#f97316", 3.8] };
  const NXg = 6, NZg = 4, NL = 2, NB = NXg * NZg * NL, MB = 400, VR = 480, VA = 440, UAW = 98; // тавиур, кг/тавиур, өрөөний ба агаарын эзлэхүүн м³, ханын UA Вт/К
  const Tb = new Float64Array(NB), isA = new Uint8Array(NB), Tr = new Float64Array(NXg + 1);
  let run = false, t = 0, C2h4 = 0, CO2 = 0.04, wl = 0, cool = true, door = false, t78 = null, Tin = 20, hist = [], lastH = -1, E = { resp: 0, wall: 0, fan: 0, inf: 0, sens: 0, evap: 0 }, Qe = 0, Ts = 0, Tret = 0, dirty = true, fanA = 0, doorA = 0;
  const pd = () => PD[P.pd] || PD.apple, gt = gate(6), heat = pal(X, HEAT);
  const prodOf = (i) => isA[i] ? PD.apple : pd();
  const RR = (q, T) => q[1] * Math.pow(Math.max(1, 9 * T / 5 + 32), q[2]); // мг CO₂/(кг·ц)
  const qR = (q, T) => 10.7 * RR(q, T) / 3600; // Вт/кг
  /* ---- 3D ---- */
  const W = 9.6, D = 5.6, H = 3.6, x0 = -W / 2 + 0.4, z0 = -D / 2 + 0.6; const wallM = own(X, "#e2e8f0", { op: 0.18, r: 0.4 });
  const room = X.add(X.box(W, H, D, wallM), 0, 0, -0.3); room.renderOrder = 2; X.tag(room, "Хүйтэн агуулах 12×8×5 м (PIR хавтан 100 мм, U ≈ 0.25 Вт/(м²·К)) — масштабтай");
  X.add(X.box(W, 0.04, D, "#cbd5e1"), 0, 0, -0.3);
  const binM = new T.MeshStandardMaterial({ roughness: 0.7 }), bins = imesh(X, new T.BoxGeometry(1.05, 0.95, 1.0).translate(0, 0.475, 0), binM, NB);
  const fruitM = own(X, "#dc2626", { r: 0.6 }), fruit = imesh(X, new T.BoxGeometry(0.95, 0.06, 0.9).translate(0, 0.03, 0), fruitM, NB);
  const bx = (ix) => x0 + 0.9 + ix * 1.35, bz = (iz) => z0 + 0.5 + iz * 1.25 - 0.3;
  const evap = new T.Group(); X.add(evap, W / 2 - 0.45, H - 0.9, -0.3); evap.add(X.box(0.6, 0.7, 3.2, "#94a3b8", SS)); X.tag(evap.children[0], "Ууршуулагч (хөргөгч) — 2 сэнстэй, агаарыг таазаар үлээнэ");
  const fans = [-0.8, 0.8].map((z) => { const f = new T.Group(); f.position.set(-0.32, 0.35, z); evap.add(f); for (let k = 0; k < 3; k++) { const b = X.box(0.04, 0.5, 0.12, "#334155"); b.position.y = -0.25; const w = new T.Group(); w.rotation.x = k * TAU / 3; w.add(b); f.add(w); } return f; });
  const scr = X.add(X.rbox(0.8, 1.1, 0.6, 0.06, "#0f766e", { r: 0.5 }), W / 2 - 0.7, 0, D / 2 - 0.9); X.tag(scr, "Этилен шингээгч (каталитик/KMnO₄)"); const scrL = X.add(X.sphere(0.08, own(X, "#334155", { e: "#22c55e", ei: 0 })), W / 2 - 0.7, 1.2, D / 2 - 0.6);
  const doorG = new T.Group(); X.add(doorG, -W / 2 + 1.0, 0, D / 2 - 0.3); const dp = X.box(1.6, 2.6, 0.08, "#cbd5e1", SS); dp.position.x = 0.8; doorG.add(dp); X.tag(dp, "Хаалга — нээх бүрт гадна агаар нэвчинэ");
  const flow = dots(X, [[W / 2 - 0.8, H - 0.6, -0.3], [-W / 2 + 0.4, H - 0.4, -0.3], [-W / 2 + 0.5, 0.6, -0.3], [W / 2 - 0.9, 0.7, -0.3], [W / 2 - 0.8, H - 1.0, -0.3]], isLow() ? 20 : 36, "#93c5fd", 0.06);
  const hmi = stand(X, 2.6, 1.9, 0.3, 720); X.add(hmi.g, W / 2 + 1.6, 0, 1.6, -0.6); const lbl = X.label("", [0, H + 0.5, -0.3]);
  function placeBins() { let k = 0; for (let ix = 0; ix < NXg; ix++) for (let iz = 0; iz < NZg; iz++) for (let l = 0; l < NL; l++, k++) { put(bins, k, bx(ix), l * 1.0, bz(iz)); put(fruit, k, bx(ix), l * 1.0 + 0.9, bz(iz)); fruit.setColorAt(k, X.col(prodOf(k)[10])); }
    bins.instanceMatrix.needsUpdate = fruit.instanceMatrix.needsUpdate = true; if (fruit.instanceColor) fruit.instanceColor.needsUpdate = true; }
  function paint() { for (let k = 0; k < NB; k++) bins.setColorAt(k, heat(clamp((Tb[k] - +P.set + 2) / 22, 0, 1))); if (bins.instanceColor) bins.instanceColor.needsUpdate = true; }
  /* ---- загвар ---- */
  const rowOf = (k) => (k / (NZg * NL)) | 0;
  function step(hh) { // hh — цаг
    const dt = hh * 3600, q0 = pd(), Vair = +P.air, mcp = Vair / 3600 * 1.29 * 1006, vel = Vair / 3600 / 30, UA = 23 * Math.pow(Math.max(0.02, vel) / 0.19, 0.6) * (P.mode === "fa" ? 6 : 1), Tset = +P.set, Tam = +P.amb;
    const ach = +P.ach + (door ? 3 : 0), qfan = 2200 * Vair / 20000, qinf = door ? 8000 * clamp((Tam - Tset) / 25, 0, 2) : 0;
    let Tair = Ts; Tr[0] = Ts; let sumQ = 0, resp = 0;
    for (let ix = 0; ix < NXg; ix++) { let qrow = 0; for (let iz = 0; iz < NZg; iz++) for (let l = 0; l < NL; l++) { const k = (ix * NZg + iz) * NL + l, q = prodOf(k), qq = UA * (Tb[k] - Tair), qr = qR(q, Tb[k]) * MB;
        Tb[k] += (qr - qq) * dt / (MB * q[11] * 1000); qrow += qq; resp += qr; sumQ += qq; }
      Tair += qrow / mcp; Tr[ix + 1] = Tair; }
    const qwall = UAW * (Tam - Tair); Tret = Tair + (qwall + qfan + qinf + 500) / mcp; // + гэрэлтүүлэг 0.5 кВт
    if (cool && Tret < Tset - 0.5) cool = false; else if (!cool && Tret > Tset + 0.5) cool = true;
    Qe = cool ? Math.min(+P.cap * 1000, Math.max(0, mcp * (Tret - (Tset - 3)))) : 0; Ts = Tret - Qe / mcp;
    E.resp += resp * dt / 3.6e6; E.wall += qwall * dt / 3.6e6; E.fan += qfan * dt / 3.6e6; E.inf += qinf * dt / 3.6e6; E.evap += Qe * dt / 3.6e6; E.sens += (sumQ - resp) * dt / 3.6e6;
    let eth = 0, rr = 0, wls = 0; const rh = +P.rh / 100; for (let k = 0; k < NB; k++) { const q = prodOf(k); eth += MB * q[4] * Math.exp(0.0953 * (Tb[k] - 20)); rr += MB * RR(q, Tb[k]); wls += q[3] * 1e-6 * MB * Math.max(0, psat(Tb[k]) - rh * psat(Tr[rowOf(k)])) / 1e6 * dt; }
    const ks = P.scr ? 0.6 : 0; C2h4 += (eth / (VA * 1000) - (ach + ks) * C2h4) * hh; C2h4 = Math.max(0, C2h4); CO2 += (rr / 1000 / 1.98 / (VA * 1000) * 100 - ach * (CO2 - 0.04)) * hh; CO2 = Math.max(0.04, CO2); wl += wls / (MB * NB) * 100;
    t += hh; let mean = 0; for (let k = 0; k < NB; k++) mean += Tb[k]; mean /= NB; if (t78 == null && mean <= Tset + (Tin - Tset) / 8) { t78 = t; X.note(`7/8 хөргөх хугацаа: ${nf(t, 1)} ц`); X.step(1); }
    if (t - lastH >= 0.5) { lastH = t; let mx = -99, mn = 99; for (let k = 0; k < NB; k++) { mx = Math.max(mx, Tb[k]); mn = Math.min(mn, Tb[k]); } hist.push([r3(t), r3(Ts), r3(mean), r3(mx), r3(mn), r3(C2h4), r3(CO2)]); if (hist.length > 700) hist.shift(); plotLast(); dirty = true; }
    if (t >= 336) { run = false; X.note("14 хоногийн туршилт дууслаа"); }
  }
  const stats = () => { let mean = 0, mx = -99, mn = 99, km = 0; for (let k = 0; k < NB; k++) { mean += Tb[k]; if (Tb[k] > mx) { mx = Tb[k]; km = k; } mn = Math.min(mn, Tb[k]); } return { mean: mean / NB, mx, mn, km }; };
  function plotLast() { const p = hist[hist.length - 1]; if (!p) return; if (P.cv === "T") { X.plot(0, p[0], p[1]); X.plot(1, p[0], p[2]); X.plot(2, p[0], p[3]); } else if (P.cv === "eth") X.plot(0, p[0], p[5]); }
  function setChart() {
    X.bars(null);
    if (P.cv === "eth") { X.chartCfg({ x: "Хугацаа, ц", y: "Этилен, ppm (мкл/л)", type: "line", series: [{ n: "C₂H₄", c: "#16a34a" }], lines: [{ y: 0.1, n: "мэдрэг бүтээгдэхүүнд 0.1 ppm", c: "#e11d48" }] }); X.plotSet(0, hist.map((p) => [p[0], p[5]])); }
    else if (P.cv === "load") { X.chartCfg({ x: "Дулааны ачаалал", y: "кВт·ц (хуримтлагдсан)", type: "line", series: [], lines: [] }); X.bars([["Талбайн дулаан", r3(E.sens), "#f59e0b"], ["Амьсгал", r3(E.resp), "#16a34a"], ["Хана", r3(E.wall), "#64748b"], ["Сэнс", r3(E.fan), "#7c3aed"], ["Нэвчилт", r3(E.inf), "#e11d48"], ["Ууршуулагч", r3(E.evap), "#2563eb"]]); }
    else { X.chartCfg({ x: "Хугацаа, ц", y: "Температур, °C", type: "line", series: [{ n: "Нийлүүлэх агаар", c: "#2563eb" }, { n: "Бүтээгдэхүүн (дундаж)", c: "#16a34a" }, { n: "Хамгийн дулаан тавиур", c: "#e11d48" }], lines: [{ y: +P.set, n: "тохируулга", c: "#94a3b8" }] });
      X.plotSet(0, hist.map((p) => [p[0], p[1]])); X.plotSet(1, hist.map((p) => [p[0], p[2]])); X.plotSet(2, hist.map((p) => [p[0], p[3]])); }
  }
  function drawHMI() { const s = stats(), q = pd(); hmi.scr.set((c, W_, H_) => board(c, W_, H_, `Хүйтэн агуулах · ${q[0]}${P.co === "apple" && P.pd !== "apple" ? " + алим" : ""}`, [["Хугацаа", `${nf(t, 1)} ц`], ["Нийлүүлэх / буцах агаар", `${nf(Ts, 1)} / ${nf(Tret, 1)} °C`], ["Бүтээгдэхүүн: дундаж / max", `${nf(s.mean, 1)} / ${nf(s.mx, 1)} °C`, s.mx > q[7] + 2 ? "#fca5a5" : null],
    ["Ууршуулагч", `${nf(Qe / 1000, 1)} / ${nf(+P.cap, 0)} кВт`, Qe >= +P.cap * 1000 - 1 ? "#fbbf24" : null], ["Этилен / CO₂", `${nf(C2h4, 2)} ppm / ${nf(CO2, 2)} %`, C2h4 > 0.1 && (q[5] >= 2) ? "#fca5a5" : null], ["Жингийн алдагдал / 7/8", `${nf(wl, 2)} % / ${t78 != null ? nf(t78, 1) + " ц" : "—"}`]]));
    lbl.set(door ? "Хаалга нээлттэй!" : ""); lbl.show(door); }
  function verdict() { const s = stats(), q = pd(), sens = P.co === "apple" && q[5] >= 2 && P.pd !== "apple";
    X.result(`<b>${q[0]}</b>${P.co === "apple" && P.pd !== "apple" ? " (+ ⅓ тавиур алим)" : ""}, ${P.mode === "fa" ? "албадмал агаар" : "өрөөний хөргөлт"}, ${nf(+P.air, 0)} м³/ц: ${nf(t, 0)} ц-т дундаж ${nf(s.mean, 1)} °C, хамгийн дулаан тавиур ${nf(s.mx, 1)} °C (эгнээ ${rowOf(s.km) + 1}, урсгалын төгсгөл). ` +
      `7/8 хөргөх хугацаа ${t78 != null ? nf(t78, 1) + " ц" : "<b>хүрээгүй</b>"}. Хадгалах оновчтой T ${q[6]}…${q[7]} °C, RH ${q[8]} %${s.mn < q[9] ? ` — <b>${nf(q[9], 1)} °C-аас доош: хөргөлтийн гэмтэл/чихэржилт</b>` : ""}. Этилен ${nf(C2h4, 2)} ppm${sens && C2h4 > 0.1 ? " — <b>мэдрэг бүтээгдэхүүнд хор хөнөөлтэй (хамт бүү хадгал эсвэл шингээгч)</b>" : ""}, CO₂ ${nf(CO2, 2)} %. Жингийн алдагдал ${nf(wl, 2)} %${+P.rh < q[8] - 3 ? " — RH-ийг өсгө" : ""}. ` +
      `Ачаалал: ууршуулагч ${nf(E.evap, 0)} кВт·ц (талбайн дулаан ${nf(E.sens, 0)}, амьсгал ${nf(E.resp, 0)}, хана ${nf(E.wall, 0)}, сэнс ${nf(E.fan, 0)}, нэвчилт ${nf(E.inf, 0)}).`); }
  function load0() { Tin = +P.tin; Tb.fill(Tin); const r = rng(77); for (let k = 0; k < NB; k++) { Tb[k] += (r() - 0.5) * 1.5; isA[k] = P.co === "apple" && P.pd !== "apple" && rowOf(k) % 3 === 2 ? 1 : 0; } t = 0; C2h4 = 0; CO2 = 0.04; wl = 0; t78 = null; hist = []; lastH = -1; E = { resp: 0, wall: 0, fan: 0, inf: 0, sens: 0, evap: 0 }; Ts = +P.set; Tret = +P.set; cool = true; placeBins(); paint(); }

  const I = {
    title: "Хүйтэн агуулах: амьсгалын дулаан, температурын тархалт, этилен ба хөргөлтийн ачаалал",
    goal: "Талбайгаас ирсэн жимс, хүнсний ногоог агуулахад хөргөхөд <b>амьсгалын хурд ба дулааныг</b> (ASHRAE, Fockens–Meffert) T-ээс хамааруулж тооцох; агаарын урсгалын дагуух <b>температурын тархалт</b>, хамгийн дулаан тавиур, <b>7/8 хөргөх хугацаа</b>г өрөөний ба албадмал агаарын хөргөлтөөр харьцуулах; <b>этилен ба CO₂</b>-ийн хуримтлал, агааржуулалт, шингээгчийн нөлөө, хамт хадгалах нийцлийг үнэлэх; <b>транспирацийн жингийн алдагдал</b> ба <b>хөргөлтийн ачааллын тэнцэл</b>ийг гаргах.",
    kit: ["Хүйтэн агуулах 12×8×5 м, 48 тавиур × 400 кг", "Ууршуулагч, сэнс, термостат", "Тавиур бүрт T-ийн мэдрэгч (өгөгдөл бичигч)", "Этилен (фотоионжуулалт/электрохими) ба CO₂ (NDIR) мэдрэгч", "Этилен шингээгч, агааржуулалтын хавхлага"],
    theory: "<p><b>Амьсгал:</b> RR = f·(9T/5 + 32)<sup>g</sup> мг CO₂/(кг·ц), дулаан q = 10.7·RR/3600 Вт/кг (ASHRAE Refrigeration, Fockens–Meffert коэффициент — сургалтын утга). T 10 °C буурахад амьсгал 2–3 дахин багасна.</p>" +
      "<p><b>Тархалт:</b> агаар таазаар үлээгдэж ар хананаас буцахдаа тавиурын эгнээгээр дамжин халдаг: ΔT<sub>агаар</sub> = Σq/(ṁc<sub>p</sub>); тавиур бүр m·c<sub>p</sub>·dT/dt = q<sub>resp</sub> − UA(T − T<sub>агаар</sub>). 7/8 хөргөх хугацаа — бүтээгдэхүүний T анхны ба агаарын T-ийн зөрүүний 7/8-ийг алдах хугацаа (≈ 3 хагас хөргөлт); албадмал агаар UA-г ≈ 6 дахин өсгөнө.</p>" +
      "<p><b>Этилен:</b> V·dC/dt = Σm·r<sub>e</sub>(T) − (ACH + k<sub>шингээгч</sub>)·V·C; лууван, байцаа 0.1 ppm-д мэдрэг (гашуун амт, навч шарлах) тул алимтай хамт хадгалж болохгүй. <b>Транспираци:</b> ṁ = k<sub>t</sub>·m·(p<sub>s</sub>(T<sub>бүт</sub>) − RH·p<sub>s</sub>(T<sub>агаар</sub>)). <b>Ачаалал:</b> талбайн дулаан + амьсгал + хана UA·ΔT + сэнс + нэвчилт + гэрэл.</p>",
    safety: "Хүйтэн өрөөнд ганцаараа удаан бүү ажилла, дотроос нээгддэг хаалга, дохиоллыг шалга; CA/CO₂ өндөр өрөөнд O₂ хангалтгүй — амьсгалын аппаратгүй бүү ор; сэрээт ачигч ба явган хүний зам тусгаарлах; хөргөгч бодис (NH₃ / фреон) алдагдлын мэдрэгч; дулаан хувцас, гулсахаас хамгаалах гутал.",
    steps: ["Бүтээгдэхүүн, тохируулгын T, RH, агаарын урсгал, хөргөлтийн хүчин чадлыг сонгоно", "Талбайн дулаантай ачааг оруулж хөргөлтийг эхлүүлнэ", "Тавиурын T-ийн тархалт ба 7/8 хөргөх хугацааг тодорхойлно", "Этилен, CO₂, жингийн алдагдлыг хянана", "Хөргөлтийн ачааллын тэнцлийг гаргаж дүгнэнэ"],
    params: [
      { k: "pd", n: "Бүтээгдэхүүн", opts: Object.keys(PD).map((k) => [k, PD[k][0]]), v: "apple" },
      { k: "co", n: "Хамт хадгалах", opts: [["none", "Байхгүй"], ["apple", "⅓ тавиур алим (этилен ялгаруулагч)"]], v: "none" },
      { k: "tin", n: "Талбайн T (ачааны)", u: "°C", min: 8, max: 30, step: 1, v: 20 },
      { k: "set", n: "Тохируулгын T", u: "°C", min: -1, max: 10, step: 0.5, v: 1 },
      { k: "rh", n: "Агаарын RH", u: "%", min: 75, max: 98, step: 1, v: 92 },
      { k: "mode", n: "Хөргөх арга", opts: [["room", "Өрөөний хөргөлт"], ["fa", "Албадмал агаар (брезент хонгил)"]], v: "room" },
      { k: "air", n: "Агаарын урсгал", u: "м³/ц", min: 5000, max: 40000, step: 1000, v: 20000 },
      { k: "cap", n: "Ууршуулагчийн хүчин чадал", u: "кВт", min: 10, max: 120, step: 5, v: 45 },
      { k: "amb", n: "Гаднах T", u: "°C", min: -20, max: 35, step: 1, v: 25 },
      { k: "ach", n: "Агааржуулалт", u: "1/ц", min: 0.02, max: 1.5, step: 0.02, v: 0.1 },
      { k: "scr", n: "Этилен шингээгч", bool: true, v: false },
      { k: "spd", n: "Хугацааны хурд", u: "ц/с", min: 0.5, max: 24, step: 0.5, v: 4 },
      { k: "cv", n: "График", opts: [["T", "Температур"], ["eth", "Этилен"], ["load", "Ачааллын тэнцэл"]], v: "T" },
    ],
    actions: [{ k: "start", n: "Ачаа оруулж хөргөх", pri: true, icon: "play" }, { k: "door", n: "Хаалга нээх (барих)", hold: true, icon: "eye" }, { k: "skip", n: "+24 ц гүйлгэх", icon: "timer" }, { k: "meas", n: "Хэмжилт бүртгэх", icon: "rec" }, { k: "bal", n: "Ачааллын тэнцэл", icon: "board" }],
    chart: { x: "Хугацаа, ц", y: "Температур, °C", type: "line", series: [{ n: "Нийлүүлэх агаар" }, { n: "Дундаж" }, { n: "Max" }] },
    cols: ["t, ц", "Агаар, °C", "Бүт. дундаж / max, °C", "C₂H₄, ppm", "CO₂, %", "Тэмдэглэл"],
    view: { pos: [1.0, 9.0, 12.6], target: [0, 1.2, -0.3] },
    reset() { run = false; door = false; load0(); setChart(); drawHMI(); X.result(null); },
    onParam(k) { if (k === "cv") { setChart(); return; } if ((k === "pd" || k === "co" || k === "tin") && !run) { load0(); setChart(); } else if (k === "pd" || k === "co") X.note("Ачаа солихын тулд «Ачаа оруулж хөргөх»"); dirty = true; },
    onAction(k, down) {
      if (k === "start") { load0(); run = true; X.step(0); setChart(); X.row([0, nf(Ts, 1), `${nf(Tin, 1)} / ${nf(Tin, 1)}`, "0", "0.04", `ачаа ${NB} × ${MB} кг, ${pd()[0]}`]); }
      else if (k === "door") { door = !!down; if (down) X.note("Хаалга нээлттэй — гадна агаар нэвчиж байна"); }
      else if (k === "skip") { if (!run && t === 0) { X.note("Эхлээд ачаа оруулна", true); return; } const t1 = Math.min(336, t + 24); while (t < t1 - 1e-9) step(Math.min(0.02, t1 - t)); run = t < 336; setChart(); }
      else if (k === "meas") { const s = stats(); X.row([nf(t, 1), nf(Ts, 1), `${nf(s.mean, 1)} / ${nf(s.mx, 1)}`, nf(C2h4, 2), nf(CO2, 2), `Q ${nf(Qe / 1000, 1)} кВт, алдагдал ${nf(wl, 2)} %${t78 != null ? `, 7/8 = ${nf(t78, 1)} ц` : ""}`]); X.step(2); X.step(3); verdict(); }
      else if (k === "bal") { X.setParam("cv", "load"); setChart(); X.step(4); verdict(); }
      dirty = true;
    },
    tick(dt) { dt = clamp(fin(dt), 0, 0.05); if (run) { let h = dt * +P.spd; while (h > 1e-9 && run) { const s = Math.min(0.02, h); h -= s; step(s); } }
      fanA += dt * (cool && run ? 20 : run ? 8 : 1); fans.forEach((f) => (f.rotation.x = fanA)); flow.step(dt, run ? +P.air / 8000 : 0.2); flow.set(run ? 1 : 0.3); doorA += ((door ? -1.4 : 0) - doorA) * Math.min(1, dt * 4); doorG.rotation.y = doorA;
      scrL.material.emissiveIntensity = P.scr ? 1.5 : 0; if (gt(dt) && (dirty || run)) { dirty = false; paint(); drawHMI(); } },
    read() { const s = stats(); return [["Хугацаа", nf(t, 1), "ц"], ["Нийлүүлэх агаар", nf(Ts, 1), "°C"], ["Дундаж / max / min", `${nf(s.mean, 1)} / ${nf(s.mx, 1)} / ${nf(s.mn, 1)}`, "°C"], ["7/8 хөргөх хугацаа", t78 != null ? nf(t78, 1) : "—", "ц"], ["Ууршуулагч", nf(Qe / 1000, 1), "кВт"], ["Этилен", nf(C2h4, 2), "ppm"], ["CO₂", nf(CO2, 2), "%"], ["Жингийн алдагдал", nf(wl, 2), "%"]]; },
    busy: () => run || door,
    snap: () => ({ run, t: r3(t), Tb: Array.from(Tb, r3), C2h4: r3(C2h4), CO2: r3(CO2), wl: r3(wl), t78, Tin, Ts: r3(Ts), Tret: r3(Tret), cool, E: Object.fromEntries(Object.entries(E).map(([k, v]) => [k, r3(v)])), hist: hist.slice(-400) }),
    load(s) {
      if (!s) return; run = !!s.run; t = num(s.t, 0, 400, 0); const a = Array.isArray(s.Tb) ? s.Tb : []; for (let k = 0; k < NB; k++) Tb[k] = num(a[k], -30, 60, +P.set);
      C2h4 = num(s.C2h4, 0, 1e4, 0); CO2 = num(s.CO2, 0, 100, 0.04); wl = num(s.wl, 0, 100, 0); t78 = s.t78 == null ? null : num(s.t78, 0, 400, 0); Tin = num(s.Tin, -30, 60, +P.tin); Ts = num(s.Ts, -40, 60, +P.set); Tret = num(s.Tret, -40, 60, +P.set); cool = !!s.cool;
      const e = s.E && typeof s.E === "object" ? s.E : {}; E = {}; for (const k of ["resp", "wall", "fan", "inf", "sens", "evap"]) E[k] = num(e[k], -1e7, 1e7, 0);
      for (let k = 0; k < NB; k++) isA[k] = P.co === "apple" && P.pd !== "apple" && rowOf(k) % 3 === 2 ? 1 : 0; hist = arrN(s.hist, 700, 7); lastH = hist.length ? hist[hist.length - 1][0] : -1; placeBins(); setChart(); dirty = true;
    },
    dispose() { binM.dispose(); },
  };
  return I;
};

/* ======================= flow — чацарганы шүүс өтгөрүүлэх шугам: баланс, тулгалт, эрчим хүч ======================= */
M.flow = (X) => {
  const P = X.p;
  const SN = ["Түүхий жимс", "Ангилалтын хаягдал", "Угаасан жимс", "Шахсан шүүс", "Шахдас", "Тунгаасан шүүс", "Тос-лагийн фракц", "Өтгөрүүлсэн шүүс", "Ууршсан ус"];
  const SIG = [0.01, 0.03, 0.02, 0.02, 0.03, 0.02, 0.04, 0.005, 0.02], NODE = ["Ангилах, угаах", "Шахах", "Тунгаах (сепаратор)", "Ууршуулах"];
  const A = [[1, -1, -1, 0, 0, 0, 0, 0, 0], [0, 0, 1, -1, -1, 0, 0, 0, 0], [0, 0, 0, 1, 0, -1, -1, 0, 0], [0, 0, 0, 0, 0, 1, 0, -1, -1]];
  const SE = { "1": 0.95, "2": 1.85, "3": 2.7, "4": 3.5 }, CST = 65, CEL = 300; // уур ₮/кг, цахилгаан ₮/кВт·ц (сургалтын)
  let seed = 1, xt = null, y = null, rc = null, en = null, bad = -1, dirty = true;
  const gt = gate(6);
  function truth() { const F = +P.F, x = new Array(9); x[0] = F; x[1] = F * +P.rej / 100; x[2] = x[0] - x[1]; x[3] = x[2] * +P.py / 100; x[4] = x[2] - x[3]; x[5] = x[3] * (1 - +P.cr / 100); x[6] = x[3] - x[5]; x[7] = x[5] * +P.bxj / +P.bxc; x[8] = x[5] - x[7]; xt = x; }
  function measure() { truth(); const r = rng(seed), ns = +P.ns; bad = P.gross ? (r() * 9) | 0 : -1; y = xt.map((v, i) => v * (1 + SIG[i] * ns * r.g()) * (i === bad ? 1.1 + r() * 0.06 : 1)); rc = null; }
  // 4×4 урвуу матриц (Гаусс–Жордан)
  function inv(Mx) { const n = Mx.length, a = Mx.map((r, i) => r.concat(Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)))); for (let c = 0; c < n; c++) { let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r; [a[c], a[p]] = [a[p], a[c]]; const d = a[c][c] || 1e-18;
      for (let j = 0; j < 2 * n; j++) a[c][j] /= d; for (let r = 0; r < n; r++) if (r !== c) { const f = a[r][c]; for (let j = 0; j < 2 * n; j++) a[r][j] -= f * a[c][j]; } } return a.map((r) => r.slice(n)); }
  function reconcile() { const ex = P.ex === "none" ? -1 : +P.ex - 1, V = y.map((v, i) => Math.pow(SIG[i] * +P.ns * Math.abs(v), 2) * (i === ex ? 1e8 : 1)), r = A.map((row) => row.reduce((s, a, i) => s + a * y[i], 0));
    const S = A.map((ri) => A.map((rj) => ri.reduce((s, a, k) => s + a * rj[k] * V[k], 0))), Si = inv(S), lam = Si.map((row) => row.reduce((s, a, j) => s + a * r[j], 0));
    const xh = y.map((v, i) => v - V[i] * A.reduce((s, row, k) => s + row[i] * lam[k], 0)), g = r.reduce((s, ri, k) => s + ri * lam[k], 0);
    const z = y.map((v, i) => { if (i === ex) return 0; let w = 0; for (let k = 0; k < 4; k++) for (let l = 0; l < 4; l++) w += V[i] * A[k][i] * Si[k][l] * A[l][i] * V[i]; return w > 0 ? Math.abs(v - xh[i]) / Math.sqrt(w) : 0; });
    let zi = 0; z.forEach((v, i) => { if (v > z[zi]) zi = i; }); const crit = ex >= 0 ? 7.815 : 9.488, dof = ex >= 0 ? 3 : 4;
    const eq = z.map((v, i) => i).filter((i) => i !== zi && z[zi] > 0 && Math.abs(z[i] - z[zi]) / z[zi] < 0.01); rc = { xh, r, g, z, zi, ex, crit, dof, eq, ok: g <= crit }; }
  function energy() { const x = rc ? rc.xh : xt, w = x[8], ef = P.eff, Qs = x[5] * 3.9 * 75, Qrec = P.prh ? Math.min(Qs * 0.7, w * 4.19 * 40) : 0, sp = (Qs - Qrec) / 2160, past = x[7] * 3.0 * 70 * 0.2 / 2160;
    const mvr = ef === "mvr", sEv = mvr ? 0.03 * w : w / SE[ef], el = mvr ? w * 0.018 : 0, N = mvr ? 1 : +ef, cw = (mvr ? 0.05 * w : w / N) * 2300 / (4.19 * 10), steam = sEv + sp + past;
    en = { w, steam, sEv, sp, past, el, cw, eco: w / Math.max(1e-9, sEv), cost: (steam * CST + el * CEL) / Math.max(1e-9, x[7]), spec: steam / Math.max(1e-9, w) * 1000 }; }
  /* ---- 3D ---- */
  const U = [[-6.6, "Ангилах тууз"], [-5.0, "Угаах хүрд"], [-3.1, "Туузан шахуурга"], [-1.1, "Сепаратор (тос, лаг)"], [1.6, "Ууршуулагч"], [4.6, "Конденсатор"], [6.4, "Бүтээгдэхүүний сав"]];
  const belt = X.add(X.box(1.6, 0.9, 1.0, "#475569", SS), -6.6, 0, -0.4); X.tag(belt, U[0][1] + " — гэмтэлтэй, ногоон жимс ялгах"); const berries = imesh(X, new T.SphereGeometry(0.06, 8, 6), own(X, "#f59e0b", { r: 0.5 }), 40);
  for (let i = 0; i < 40; i++) put(berries, i, -7.25 + (i % 10) * 0.14, 0.96 + ((i / 20) | 0) * 0.08, -0.7 + (((i / 10) | 0) % 2) * 0.5); berries.instanceMatrix.needsUpdate = true;
  const drum = X.cyl(0.5, 0.5, 1.4, "#cbd5e1", SS); drum.rotation.z = Math.PI / 2; X.add(drum, -4.3, 1.0, -0.4); X.tag(drum, U[1][1]); X.add(X.box(1.4, 0.5, 0.9, "#94a3b8", SS), -5.0, 0, -0.4);
  const press = new T.Group(); X.add(press, -3.1, 0, -0.4); press.add(X.box(1.6, 0.7, 1.2, "#94a3b8", SS)); const rolls = [0.95, 1.3].map((yy, i) => { const r = X.cyl(0.18, 0.18, 1.1, "#64748b", SS); r.rotation.x = Math.PI / 2; r.position.set(i ? 0.2 : -0.2, yy, -0.55); press.add(r); return r; }); X.tag(press.children[0], U[2][1]);
  const sep = X.lathe([[0, 0], [0.5, 0], [0.55, 0.6], [0.7, 1.2], [0.45, 1.8], [0.12, 2.1]], "#cbd5e1", SS); X.add(sep, -1.1, 0, -0.4); X.tag(sep, U[3][1] + " — тос-лагийн фракц салгана");
  const effM = own(X, "#d1d5db", { m: 0.7, r: 0.3 }), effs = [0, 1, 2, 3].map((i) => { const c = X.cyl(0.32, 0.32, 3.2, effM); X.add(c, 0.6 + i * 0.75, 0, -0.9); X.tag(c, `Унжмал хальст ууршуулагч — ${i + 1}-р корпус`); return c; });
  const comp = X.add(X.rbox(0.9, 0.8, 0.8, 0.08, "#2563eb", { m: 0.4, r: 0.4 }), 1.6, 0, 0.6); X.tag(comp, "Механик уур шахагч (MVR)");
  X.tag(X.add(X.cyl(0.3, 0.3, 2.2, "#94a3b8", SS), 4.6, 0, -0.9), U[5][1] + " — хөргөх ус"); const tank = X.vessel("beaker", { r: 0.7, h: 1.6, color: "#ea580c", level: 0.6, op: 0.85 }); X.add(tank.g, 6.4, 0, -0.4); X.tag(tank.glass, U[6][1] + " — өтгөрүүлсэн шүүс");
  const pp = [[[-7.2, 0.95, -0.4], [-5.6, 0.95, -0.4], [-5.1, 0.6, -0.4]], [[-4.4, 0.9, -0.4], [-3.6, 0.9, -0.4], [-3.2, 1.5, -0.4]], [[-2.6, 0.5, -0.4], [-1.6, 0.5, -0.4], [-1.2, 1.9, -0.4]], [[-0.7, 1.4, -0.4], [0.3, 1.4, -0.4], [0.6, 3.2, -0.9]], [[0.6, 3.35, -0.9], [2.9, 3.45, -0.9], [4.0, 3.2, -0.9], [4.6, 2.2, -0.9]], [[3.0, 0.3, -0.5], [5.2, 0.3, -0.5], [6.0, 1.2, -0.4]]];
  const pipes = pp.map((p, i) => { X.add(X.tube(p, 0.05, i === 4 ? "#93c5fd" : "#cbd5e1", { seg: 24 })); const d = dots(X, p, 8, i === 4 ? "#e0f2fe" : "#fb923c", 0.05); d.set(1); return d; });
  X.add(X.tube([[-6.6, 0.2, 0.2], [-6.6, 0.2, 1.2]], 0.04, "#64748b")); X.add(X.tube([[-3.1, 0.2, 0.3], [-3.1, 0.2, 1.4]], 0.04, "#64748b")); X.add(X.tube([[-1.1, 0.3, 0.3], [-1.1, 0.3, 1.4]], 0.04, "#64748b"));
  const LP = [[-7.0, 1.9, -0.4], [-6.6, 0.6, 1.4], [-5.0, 1.8, -0.4], [-3.0, 2.0, -0.4], [-3.1, 0.6, 1.6], [-0.2, 2.4, -0.4], [-1.1, 0.7, 1.6], [5.6, 2.0, -0.4], [3.8, 3.6, -0.9]];
  const lbls = LP.map((p, i) => X.label(`${i + 1}`, p));
  const mon = X.monitor({ w: 4.2, h: 2.4 }); X.add(mon.g, -4.0, 0, -3.0); mon.g.scale.setScalar(0.9); X.tag(mon.mesh, "Урсгалын хүснэгт: хэмжсэн ба тулгасан утга");
  /* ---- дэлгэц ---- */
  function drawMon() { const c = mon.ctx, W = mon.W, H = mon.H; c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H); c.fillStyle = "#1e40af"; c.fillRect(0, 0, W, 50);
    txt(c, `Урсгалын хүснэгт, кг/ц · ${rc ? `γ = ${nf(rc.g, 2)} ${rc.ok ? "≤" : ">"} χ²(${rc.dof}) ${nf(rc.crit, 2)} ${rc.ok ? "✓" : "✗"}` : "тулгаагүй"}`, 16, 26, { px: 26, w: 800, c: "#f8fafc", mw: W - 32 });
    const cx = [16, 70, 470, 660, 850], hy = 74, lh = (H - 90) / 10; ["№", "Урсгал", "Хэмжсэн", "Тулгасан", "|z|"].forEach((h_, i) => txt(c, h_, i < 2 ? cx[i] : cx[i] + 150, hy, { px: 20, w: 800, c: "#93c5fd", a: i < 2 ? "left" : "right" }));
    for (let i = 0; i < 9; i++) { const yy = hy + lh * (i + 1), flag = rc && rc.z[i] > 1.96 && i === rc.zi; if (i % 2) { c.fillStyle = "rgba(148,163,184,0.08)"; c.fillRect(0, yy - lh / 2, W, lh); }
      txt(c, String(i + 1), cx[0], yy, { px: 20, c: "#e2e8f0" }); txt(c, SN[i], cx[1], yy, { px: 20, w: 600, c: "#e2e8f0", mw: 380 }); txt(c, y ? nf(y[i], 0) : "—", cx[2] + 150, yy, { px: 20, c: "#fbbf24", a: "right" });
      txt(c, rc ? (rc.ex === i ? `${nf(rc.xh[i], 0)}*` : nf(rc.xh[i], 0)) : "—", cx[3] + 150, yy, { px: 20, c: "#7dffb2", a: "right" }); txt(c, rc ? nf(rc.z[i], 2) : "—", cx[4] + 150, yy, { px: 20, c: flag ? "#f87171" : "#e2e8f0", a: "right", w: flag ? 800 : 600 }); }
    mon.refresh(); }
  function visuals() { const ef = P.eff, n = ef === "mvr" ? 1 : +ef; effs.forEach((e, i) => (e.visible = i < n)); comp.visible = ef === "mvr";
    lbls.forEach((l, i) => l.set(`${i + 1}${rc ? ": " + nf(rc.xh[i], 0) : y ? ": " + nf(y[i], 0) : ""}${rc && rc.z[i] > 1.96 && i === rc.zi ? " ⚠" : ""}`)); tank.setLevel(clamp(+P.bxc / 80 + 0.1, 0.2, 0.9)); drawMon(); }
  function setChart() { X.bars(null);
    if (P.cv === "z") { X.chartCfg({ x: "Урсгал №", y: "Хэмжилтийн тест |z|", type: "line", series: [], lines: [{ y: 1.96, n: "1.96 (95 %)", c: "#e11d48" }] }); X.bars(rc ? rc.z.map((v, i) => [String(i + 1), r3(v), i === rc.zi && v > 1.96 ? "#e11d48" : "#2563eb"]) : []); }
    else if (P.cv === "steam") { X.chartCfg({ x: "Ууршуулагчийн төрөл", y: "Уур, кг/ц", type: "line", series: [], lines: [] }); const x = rc ? rc.xh : xt || (truth(), xt), w = x[8]; X.bars(["1", "2", "3", "4"].map((k) => [`${k} корпус`, r3(w / SE[k]), "#64748b"]).concat([["MVR", r3(0.03 * w), "#2563eb"]])); }
    else { X.chartCfg({ x: "Урсгал №", y: "Масс урсгал, кг/ц", type: "line", series: [], lines: [] }); const x = rc ? rc.xh : y || xt || (truth(), xt); X.bars(x.map((v, i) => [String(i + 1), r3(v), ["#f59e0b", "#94a3b8", "#f59e0b", "#ea580c", "#a16207", "#ea580c", "#facc15", "#c2410c", "#60a5fa"][i]])); }
  }
  function verdict() { if (!rc) return; const ex = rc.ex, fl = rc.z[rc.zi] > 1.96;
    X.result(`<b>Тулгалт (WLS):</b> γ = ${nf(rc.g, 2)} ${rc.ok ? "≤" : ">"} χ²₀.₉₅(${rc.dof}) = ${nf(rc.crit, 2)} — ${rc.ok ? "бүдүүлэг алдаа илрээгүй" : "<b>бүдүүлэг алдаа байна</b>"}${fl ? `; хэмжилтийн тест: <b>${rc.zi + 1}. ${SN[rc.zi]}</b> |z| = ${nf(rc.z[rc.zi], 2)}` : ""}` +
      `${fl && rc.eq.length ? ` — ${rc.eq.map((i) => `№${i + 1}`).join(", ")}-тэй ижил z (нэг л тэнцэлд орсон тул ялгагдахгүй, хасаж шалгана)` : ""}${ex >= 0 ? ` (${ex + 1}-р хэмжүүрийг хасаж, тэнцлээс тооцсон)` : ""}. ` +
      `Хуурай бодисын шалгалт: тунгаасан шүүсэнд ${nf(rc.xh[5] * +P.bxj / 100, 1)}, өтгөрүүлсэнд ${nf(rc.xh[7] * +P.bxc / 100, 1)} кг/ц (зөрүү ${nf((rc.xh[7] * +P.bxc / (rc.xh[5] * +P.bxj) - 1) * 100, 1)} % — Brix-ийн балансаар 8, 9-р урсгалыг давхар шалгана); бүтээгдэхүүний гарц ${nf(rc.xh[7] / rc.xh[0] * 100, 1)} % түүхий жимснээс.` +
      (en ? ` <b>Эрчим хүч:</b> ${nf(en.w, 0)} кг/ц ус ууршуулахад уур ${nf(en.steam, 0)} кг/ц (ууршуулагч ${nf(en.sEv, 0)}, урьдчилан халаах ${nf(en.sp, 0)}${P.prh ? ", конденсатаар нөхсөн" : ""}), хэмнэлт ${nf(en.eco, 2)} кг/кг${en.el ? `, MVR цахилгаан ${nf(en.el, 0)} кВт` : ""}; хөргөх ус ${nf(en.cw / 1000, 1)} т/ц; өртөг ≈ ${nf(en.cost, 0)} ₮/кг өтгөрүүлсэн шүүс (сургалтын үнэ).` : "")); }

  const I = {
    title: "Процессын урсгал зураг: чацарганы шүүс өтгөрүүлэх шугамын материал, эрчим хүчний баланс ба хэмжилтийн тулгалт",
    goal: "Чацарганы шүүс өтгөрүүлэх шугамын <b>процессын урсгал зураг</b> (PFD) дээр 9 урсгал, 4 зангилааны <b>масс ба хуурай бодисын баланс</b> зохиох; урсгал хэмжүүрийн алдаатай өгөгдлийг <b>жигнэсэн бага квадратын тулгалт</b>аар (WLS) зангилааны тэнцэлд оруулж, <b>χ² глобал тест</b> ба хэмжилтийн тестээр бүдүүлэг алдаатай хэмжүүрийг илрүүлэх; олон корпустай ууршуулагч ба <b>MVR</b>-ийн уурын зарцуулалт, хэмнэлт, өртгийг харьцуулах.",
    kit: ["Ангилах тууз, угаах хүрд, туузан шахуурга", "Тавагт сепаратор (тос-лагийн фракц)", "Унжмал хальст ууршуулагч (1–4 корпус) эсвэл MVR", "Конденсатор, бүтээгдэхүүний сав", "Массын урсгал хэмжүүр (Кориолис), жин, рефрактометр", "SCADA/историан өгөгдөл"],
    theory: "<p><b>Масс баланс:</b> зангилаа бүрт Σ орох = Σ гарах (тогтворжсон горим) — A·x = 0, A — 4×9 холбоосын матриц. Хуурай бодис: m<sub>шүүс</sub>·Bx<sub>шүүс</sub> = m<sub>өтгөрүүлсэн</sub>·Bx<sub>өтг</sub> → ууршуулах ус W = m<sub>шүүс</sub>(1 − Bx₁/Bx₂).</p>" +
      "<p><b>Тулгалт (WLS):</b> min Σ((x̂<sub>i</sub> − y<sub>i</sub>)/σ<sub>i</sub>)², A·x̂ = 0 → x̂ = y − V·Aᵀ(A·V·Aᵀ)⁻¹·A·y. Глобал тест γ = rᵀ(AVAᵀ)⁻¹r ~ χ²(4), 95 %-д 9.49; хэмжилтийн тест z<sub>i</sub> = |a<sub>i</sub>|/√W<sub>ii</sub>, W = VAᵀ(AVAᵀ)⁻¹AV. Сэжигтэй хэмжүүрийг хасаж (σ → ∞) дахин тулгана — илүүдэл 3 болж, шалгуур χ²(3) = 7.81. Зөвхөн нэг зангилаанд орсон урсгалууд (1–2, 8–9) ижил z-тэй тул алдааг аль нь болохыг тест ялгахгүй.</p>" +
      "<p><b>Ууршуулагч:</b> уурын хэмнэлт ≈ 0.95, 1.85, 2.7, 3.5 кг ус/кг уур (1–4 корпус); MVR — ≈ 18 кВт·ц/т ус цахилгаан ба бага хэмжээний нэмэлт уур. Тэжээлийг 20 → 95 °C халаах дулааныг конденсатаар хэсэгчлэн нөхнө. Тоон утга, үнэ — сургалтын.</p>",
    safety: "Уурын шугам, ууршуулагч даралтад ажиллана — хавхлагыг LOTO-гоор түгжиж засвар хийнэ; сепаратор өндөр эргэлттэй — бүрэн зогссоны дараа нээнэ; CIP-ийн халуун шүлт, хүчил; туузан шахуургын хавчих цэгт хамгаалалт; шалны гулгаа.",
    steps: ["Шугамын тохиргоо (тэжээл, гарц, Brix, ууршуулагч) ба хэмжүүрийн нарийвчлалыг сонгоно", "Урсгал хэмжүүрүүдээс өгөгдөл авна", "Зангилаа бүрийн тэнцлийн үлдэгдлийг шалгана", "WLS тулгалт, χ² ба хэмжилтийн тест хийнэ", "Сэжигтэй хэмжүүрийг хасаж дахин тулгана", "Уур, цахилгаан, өртгийг тооцож ууршуулагчийн хувилбарыг харьцуулна"],
    params: [
      { k: "F", n: "Түүхий жимсний тэжээл", u: "кг/ц", min: 1000, max: 6000, step: 100, v: 3000 },
      { k: "rej", n: "Ангилалтын хаягдал", u: "%", min: 1, max: 10, step: 0.5, v: 4 },
      { k: "py", n: "Шахалтын гарц", u: "%", min: 55, max: 85, step: 1, v: 72 },
      { k: "cr", n: "Тос-лагийн фракц", u: "% шүүснээс", min: 2, max: 12, step: 0.5, v: 6 },
      { k: "bxj", n: "Шүүсний Brix", u: "°Bx", min: 8, max: 12, step: 0.1, v: 10 },
      { k: "bxc", n: "Өтгөрүүлсэн шүүсний Brix", u: "°Bx", min: 30, max: 65, step: 1, v: 45 },
      { k: "eff", n: "Ууршуулагч", opts: [["1", "1 корпус"], ["2", "2 корпус"], ["3", "3 корпус"], ["4", "4 корпус"], ["mvr", "MVR (механик уур шахагч)"]], v: "3" },
      { k: "prh", n: "Конденсатаар урьдчилан халаах", bool: true, v: true },
      { k: "ns", n: "Хэмжилтийн σ-ийн үржвэр", min: 0.5, max: 3, step: 0.1, v: 1 },
      { k: "gross", n: "Нэг хэмжүүр бүдүүлэг алдаатай", bool: true, v: true },
      { k: "ex", n: "Тулгалтаас хасах хэмжүүр", opts: [["none", "Хасахгүй"]].concat(SN.map((n, i) => [String(i + 1), `${i + 1}. ${n}`])), v: "none" },
      { k: "cv", n: "График", opts: [["flow", "Урсгалууд"], ["z", "Хэмжилтийн тест |z|"], ["steam", "Ууршуулагчийн уур"]], v: "flow" },
    ],
    actions: [{ k: "meas", n: "Хэмжилт авах", pri: true, icon: "rec" }, { k: "bal", n: "Тэнцлийн үлдэгдэл", icon: "search" }, { k: "rec", n: "Тулгалт (WLS, χ²)", icon: "check" }, { k: "en", n: "Эрчим хүч ба өртөг", icon: "zap" }],
    chart: { x: "Урсгал №", y: "Масс урсгал, кг/ц", type: "line", series: [] },
    cols: ["Алхам", "Зангилаа / урсгал", "Утга 1", "Утга 2", "Утга 3", "Тэмдэглэл"],
    view: { pos: [0.0, 7.6, 13.2], target: [-0.2, 1.3, -0.2] },
    reset() { seed = newSeed(); truth(); y = null; rc = null; en = null; visuals(); setChart(); X.result(null); },
    onParam(k) { if (k === "cv") { setChart(); return; } if (k === "ex") { if (rc) { reconcile(); if (en) energy(); verdict(); } }
      else if (k === "eff" || k === "prh") { if (en) energy(); verdict(); } else if (k !== "gross") { truth(); if (y) { X.note("Горим өөрчлөгдсөн — шинэ хэмжилт авна"); y = null; rc = null; en = null; X.result(null); } } setChart(); dirty = true; },
    onAction(k) {
      if (k === "meas") { seed = (seed * 1664525 + 1013904223) >>> 0; measure(); X.step(0); X.step(1); X.row(["Хэмжилт", `${SN[0]} / ${SN[7]}`, nf(y[0], 0), nf(y[7], 0), nf(y[8], 0), `σ×${nf(+P.ns, 1)}${P.gross ? ", бүдүүлэг алдаа нуугдсан" : ""}`]); }
      else if (k === "bal") { if (!y) { X.note("Эхлээд хэмжилт авна", true); return; } A.forEach((row, n) => { const r = row.reduce((s, a, i) => s + a * y[i], 0), inn = row.reduce((s, a, i) => s + (a > 0 ? y[i] : 0), 0); X.row(["Үлдэгдэл", NODE[n], nf(r, 1), `${nf(r / inn * 100, 2)} %`, "—", Math.abs(r / inn) > 0.03 ? "их — шалгах" : "хэвийн"]); }); X.step(2); }
      else if (k === "rec") { if (!y) { X.note("Эхлээд хэмжилт авна", true); return; } reconcile(); X.step(3); if (rc.ex >= 0) X.step(4);
        X.row(["Тулгалт", rc.ex >= 0 ? `${rc.ex + 1}-р хассан` : "бүх хэмжүүр", `γ ${nf(rc.g, 2)}`, `max |z| ${nf(rc.z[rc.zi], 2)} (№${rc.zi + 1})`, `γ ${rc.ok ? "≤" : ">"} ${nf(rc.crit, 2)}`, rc.ok ? "тэнцэлд орсон" : `сэжигтэй: ${SN[rc.zi]}`]); if (P.cv === "flow") X.setParam("cv", "z"); setChart(); verdict(); }
      else if (k === "en") { if (!rc) { if (!y) measure(); reconcile(); } energy(); X.step(5); X.row(["Эрчим хүч", P.eff === "mvr" ? "MVR" : `${P.eff} корпус`, `уур ${nf(en.steam, 0)} кг/ц`, `хэмнэлт ${nf(en.eco, 2)}`, en.el ? `${nf(en.el, 0)} кВт` : `${nf(en.spec, 0)} кг/т`, `${nf(en.cost, 0)} ₮/кг бүтээгдэхүүн`]); verdict(); }
      setChart(); dirty = true;
    },
    tick(dt) { dt = clamp(fin(dt), 0, 0.05); for (let i = 0; i < pipes.length; i++) pipes[i].step(dt, 1.4); drum.rotation.x += dt * 1.5; rolls[0].rotation.y += dt * 2; rolls[1].rotation.y -= dt * 2; if (gt(dt) && dirty) { dirty = false; visuals(); } },
    read() { const r = []; if (y) r.push(["Хэмжсэн тэжээл / бүтээгдэхүүн", `${nf(y[0], 0)} / ${nf(y[7], 0)}`, "кг/ц"]); if (rc) r.push([`γ (χ², ${rc.dof} ч.з.)`, `${nf(rc.g, 2)} / ${nf(rc.crit, 2)}`], ["Сэжигтэй хэмжүүр", rc.z[rc.zi] > 1.96 ? `${rc.zi + 1}. ${SN[rc.zi]}` : "—"], ["Тулгасан ууршилт", nf(rc.xh[8], 0), "кг/ц"]);
      if (en) r.push(["Уур", nf(en.steam, 0), "кг/ц"], ["Уурын хэмнэлт", nf(en.eco, 2), "кг/кг"], ["Өртөг", nf(en.cost, 0), "₮/кг"]); return r; },
    busy: () => false,
    snap: () => ({ seed, y: !!y, rc: !!rc, en: !!en }),
    load(s) { if (!s) return; seed = (+s.seed >>> 0) || seed; truth(); y = null; rc = null; en = null; if (s.y) { measure(); if (s.rc) reconcile(); if (s.en) energy(); } setChart(); dirty = true; if (rc) verdict(); },
    dispose() {},
  };
  return I;
};

L.sim("ftech", (X, mode, sub) => (M[mode] || M.dairy)(X, sub));
})();
