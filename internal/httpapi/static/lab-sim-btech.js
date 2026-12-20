/* surgalt.mn — лабораторийн хөдөлгүүр «btech»: биотехнологи (ангилал «Биотехнологи») — 10 горим.
   cell    — хөхтөн эсийн өсгөвөр: логистик өсөлт, давхарга дүүргэлт, амьдрах чадвар (трипан цэнхэр), пассажийн харьцаа,
             хоёрдох хугацаа t_d, популяцийн хоёрдолт PD ба PDL (ISO 20391-1 эсийн тоололт)
   gene    — плазмид векторын зураг: хязгаарлагч сайтын шалгалт, наалдамхай/мохоо үзүүр, лигацийн моль харьцаа,
             трансформацийн үр ашиг CFU/мкг, цэнхэр-цагаан сонголтын суурь түвшин
   na      — нуклейн хүчлийн тоон шинжилгээ: 220–320 нм спектр, A260/280, A260/230, A320 засвар, концентрац ба гарц, RIN (ISO 20395)
   ferm    — Монодын кинетик: batch / fed-batch (тогтмол ба экспоненциал тэжээл), µmax, Ks, Yx/s, арчилгаа m_s,
             Людекинг–Пирет бүтээгдэхүүн үүсэлт, log-фазаас µ-г тохируулах
   reactor — биореакторын масс дамжуулалт: Np ба P/V, Михел–Миллерийн хийтэй чадал, Van't Riet kLa, хийгүйжүүлэх тест (мэдрэгчийн
             хоцролт), OTR/OUR тэнцвэр, масштаб өсгөх шалгуурууд
   tissue  — ургамлын эд, эсийн өсгөвөр: MS орчин, ауксин/цитокинины харьцаа → каллус/найлзуур/үндэс, үржүүлгийн коэффициент,
             гипергидрат ба бохирдлын эрсдэл
   dsp     — доод урсгал (DSP): дискэн центрифуг (Σ-онол), тангенциал урсгалт мембран шүүлт ба диафильтрац, хроматографын
             баганын ялгалт Rs, таваг N, гарц ба цэвэршил, нэгтгэсэн материалын баланс
   enz     — ферментийн кинетик: Михаэлис–Ментен, Лайнуивер–Берк, дарангуйлалын төрөл (өрсөлдөх, өрсөлдөхгүй, холимог)
             үл мэдэгдэх дээжээр тодорхойлох, T/pH профиль, k_cat ба k_cat/K_m
   gmp     — био бүтээгдэхүүний GMP батч: үе шатуудын гарцын каскад, IPC цэгүүд ба тодорхойлолт, орчны хяналт (ISO 14644-1),
             хазайлт — CAPA, батчийн бүртгэл ба багц гаргах шийдвэр
   bioinf  — сангаас хайлт ба филогени: k-mer үр → завсаргүй X-drop өргөтгөл → Карлин–Альтшулын λ, K, bit оноо, E-утга, DUST,
             мэдрэг чанар/хуурамч илрүүлэлт; p / JC69 / K2P зайн матриц, UPGMA ба NJ мод, bootstrap дэмжлэг, Робинсон–Фулдсын зай
   Бүх өсгөвөр, омог нь сургалтын түвшний, хоргүй (BSL-1) загвар; эмгэг төрүүлэгчийн арга зүй, жор агуулаагүй.
   Гэрээ, X туслахуудын тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм; тооцоог бодит SI ба биотехнологийн нэгжээр хийнэ.
   Санамсаргүй тоо — зөвхөн seed-тэй mulberry32 (snap/load-д хадгална); tick дотор геометр, материал үүсгэхгүй;
   канвасыг өгөгдөл өөрчлөгдөхөд л, ≤ 10 Гц шинэчилнэ. */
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
const pois = (r, lam) => { lam = fin(lam, 0); if (lam <= 0) return 0; if (lam > 60) return Math.max(0, Math.round(lam + Math.sqrt(lam) * r.g())); const e = Math.exp(-lam); let k = 0, p = r(); while (p > e && k < 4000) { k++; p *= r(); } return k; };
const isLow = () => innerWidth < 760 || (navigator.deviceMemory || 8) < 4;
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += fin(dt, 0)) >= 1 / hz ? ((a = 0), true) : false); };
// load()-оос ирэх өгөгдлийг шүүх (итгэлгүй: хамтрагчаас ирнэ)
const has = (o, k) => typeof k === "string" && Object.hasOwn(o, k);
const pickKey = (o, k, d) => has(o, k) ? k : d;
const sNum = (v, a, b, d = 0) => { const n = +v; return Number.isFinite(n) ? clamp(n, a, b) : d; };
const sInt = (v, a, b, d = 0) => Math.round(sNum(v, a, b, d));
const h2r = (h) => { const n = parseInt(String(h).slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const mix = (a, b, t) => { const A = h2r(a), B = h2r(b); t = clamp(fin(t), 0, 1); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
const rgba = (h, a) => { const [r, g, b] = h2r(h); return `rgba(${r},${g},${b},${a})`; };

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const MONO = (px, w = 700) => `${w} ${px}px ui-monospace, Menlo, Consolas, monospace`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; if (o.halo) { c.strokeStyle = o.halo; c.lineWidth = o.hw || 4; c.lineJoin = "round"; c.strokeText(s, x, y); } c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
// өргөнд багтаах (канвасын хүрээнээс хэтрэхгүй)
function fitTxt(c, s, x, y, maxW, o = {}) {
  let px = o.px || 16; const w = o.w || 700; c.font = F(px, w);
  while (px > 8 && c.measureText(s).width > maxW) { px -= 1; c.font = F(px, w); }
  let str = String(s);
  while (str.length > 2 && c.measureText(str).width > maxW) str = str.slice(0, -2) + "…";
  txt(c, str, x, y, Object.assign({}, o, { f: F(px, w) }));
}
const kv = (c, k, v, x, y, w, o = {}) => { txt(c, k, x, y, { f: o.kf || F(16, 600), c: o.kc || "#94a3b8" }); txt(c, v, x + w, y, { f: o.vf || F(18), c: o.vc || "#e2e8f0", a: "right" }); };
// самбарын толгой
function head(c, W, title, right, o = {}) {
  c.fillStyle = o.bg || "#0b1220"; c.fillRect(0, 0, W, o.H || 1e4);
  txt(c, title, 18, 26, { f: F(19, 800), c: o.tc || "#5eead4" });
  if (right) txt(c, right, W - 18, 26, { f: F(16, 700), c: o.rc || "#fbbf24", a: "right" });
  c.strokeStyle = "#1e293b"; c.lineWidth = 2; c.beginPath(); c.moveTo(14, 42); c.lineTo(W - 14, 42); c.stroke();
}
// канвас дээрх жижиг муруй: pts = [[x,y],…] өгөгдлийн нэгжээр
function curve(c, pts, box, xr, yr, o = {}) {
  const [bx, by, bw, bh] = box; if (!pts || pts.length < 2) return;
  const sx = (v) => bx + clamp((v - xr[0]) / (xr[1] - xr[0] || 1), 0, 1) * bw, sy = (v) => by + bh - clamp((v - yr[0]) / (yr[1] - yr[0] || 1), 0, 1) * bh;
  c.strokeStyle = o.c || "#38bdf8"; c.lineWidth = o.w || 3; c.lineJoin = "round"; c.beginPath();
  pts.forEach((p, i) => { const x = sx(p[0]), y = sy(p[1]); if (i) c.lineTo(x, y); else c.moveTo(x, y); });
  c.stroke();
}
function frame(c, box, o = {}) {
  const [bx, by, bw, bh] = box;
  c.strokeStyle = o.c || "#334155"; c.lineWidth = 2; c.strokeRect(bx, by, bw, bh);
  if (o.x) txt(c, o.x, bx + bw / 2, by + bh + 20, { f: F(14, 600), c: "#64748b", a: "center" });
  if (o.y) txt(c, o.y, bx, by - 12, { f: F(14, 600), c: "#64748b" });
}

/* ---------- 3D туслах ---------- */
const _m4 = T ? new T.Matrix4() : null, _v = T ? new T.Vector3() : null, _q = T ? new T.Quaternion() : null, _s3 = T ? new T.Vector3() : null, UPV = T ? new T.Vector3(0, 1, 0) : null;
function imesh(X, geo, mt, n, parent) { const m = new T.InstancedMesh(geo, mt, n); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; (parent || X.g).add(m); return m; }
function put(im, i, x, y, z, sx = 1, sy = 1, sz = 1, ry = 0) { _q.setFromAxisAngle(UPV, ry); _m4.compose(_v.set(x, y, z), _q, _s3.set(sx, sy, sz)); im.setMatrixAt(i, _m4); }
function hide(im, i) { _m4.makeScale(0, 0, 0); im.setMatrixAt(i, _m4); }
// хөлтэй дэлгэц — горим бүрийн тоон самбар
function panel(X, w, h, y0, o = {}) {
  const g = new T.Group(), scr = X.screen(w, h, { px: o.px || 860, bg: o.bg || "#0b1220" });
  const back = X.rbox(w + 0.16, h + 0.16, 0.09, 0.03, "#1f2937", { r: 0.5 }); back.position.set(0, y0 - 0.08, -0.06); g.add(back);
  scr.mesh.position.set(0, y0 + h / 2, 0); g.add(scr.mesh);
  if (y0 > 0.05) { const leg = X.cyl(0.05, 0.07, y0, "#475569", { m: 0.5 }); leg.position.z = -0.07; g.add(leg); const ft = X.box(Math.min(1.3, w * 0.5), 0.05, 0.5, "#334155"); ft.position.z = -0.07; g.add(ft); }
  return { g, scr };
}
// өнгөний шатлал: pal(X, […]) → (t ∈ [0,1]) → THREE.Color (дахин ашиглагдана — хуулахгүй бол өөрчилж болохгүй)
function pal(X, stops, n = 40) {
  const cs = stops.map((h) => X.col(h)), out = [];
  for (let i = 0; i < n; i++) { const t = i / (n - 1) * (cs.length - 1), k = Math.min(cs.length - 2, Math.floor(t)); out.push(cs[k].clone().lerp(cs[k + 1], t - k)); }
  return (t) => out[clamp(Math.round(fin(t) * (n - 1)), 0, n - 1)];
}
const HEAT = ["#1e3a8a", "#0ea5e9", "#22c55e", "#facc15", "#ef4444"];
// урьдчилан хуваарилсан буфертэй шугам: set([[x,y,z],…])
function pline(X, n, hex, o = {}) {
  const g = new T.BufferGeometry(), a = new Float32Array(n * 3); g.setAttribute("position", new T.BufferAttribute(a, 3)); g.setDrawRange(0, 0);
  const ln = new T.Line(g, new T.LineBasicMaterial({ color: X.col(hex), transparent: o.op != null, opacity: o.op ?? 1, toneMapped: false })); ln.frustumCulled = false; ln.renderOrder = 2; (o.parent || X.g).add(ln);
  return { ln, set(pts) { const m = Math.min(n, pts.length); for (let i = 0; i < m; i++) { a[i * 3] = pts[i][0]; a[i * 3 + 1] = pts[i][1]; a[i * 3 + 2] = pts[i][2]; } g.attributes.position.needsUpdate = true; g.setDrawRange(0, m); } };
}
// микротүүвэрлэгч
function pipette(X, c = "#16a34a") {
  const g = new T.Group();
  g.add(X.cyl(0.075, 0.1, 1.05, c, { r: 0.4 }));
  const t = X.cyl(0.055, 0.03, 0.42, "#e2e8f0", { r: 0.3, op: 0.85 }); t.position.y = -0.42; t.rotation.x = Math.PI; g.add(t);
  const pl = X.cyl(0.06, 0.06, 0.12, "#111827"); pl.position.y = 1.05; g.add(pl);
  return g;
}
// лабораторийн хоолой/яндан (хоёр цэгийн хооронд)
function hose(X, a, b, r, c) { return X.tube([a, [(a[0] + b[0]) / 2, Math.max(a[1], b[1]) + 0.35, (a[2] + b[2]) / 2], b], r, c, { r: 0.5 }); }
// Хутгуурт биореактор: {g, ves, topY, bub, spin(dt, rpm), broth(hex, op), setType(k), imp:[…]}
function tank(X, o = {}) {
  const r = o.r || 0.85, h = o.h || 2.8, g = new T.Group(), dark = "#94a3b8";
  const ves = X.vessel("cyl", { r, h, color: o.color || "#e8d8a8", op: 0.5, level: o.level ?? 0.5 }); g.add(ves.g);
  const hd = X.cyl(r * 1.14, r * 1.14, 0.18, "#cbd5e1", { m: 0.85, r: 0.25 }); hd.position.y = h - 0.02; g.add(hd);
  const mot = X.cyl(0.3, 0.34, 0.66, "#334155", { m: 0.6, r: 0.4 }); mot.position.y = h + 0.16; g.add(mot);
  const rot = new T.Group(); rot.position.y = 0; g.add(rot);
  const shaft = X.cyl(0.06, 0.06, h * 0.96, "#e2e8f0", { m: 0.9, r: 0.2 }); shaft.position.y = h * 0.04; rot.add(shaft);
  const imp = (o.imp || [0.45, 1.25]).map((y) => {
    const ig = new T.Group(); ig.position.y = y; rot.add(ig);
    const R = new T.Group(), Pb = new T.Group(), Mr = new T.Group(); ig.add(R, Pb, Mr);
    R.add(X.cyl(r * 0.42, r * 0.42, 0.04, dark, { m: 0.8, r: 0.3 }));
    for (let i = 0; i < 6; i++) { const b = X.box(r * 0.26, 0.2, 0.03, dark, { m: 0.8, r: 0.3 }); b.position.set(Math.cos(i / 6 * TAU) * r * 0.5, -0.1, Math.sin(i / 6 * TAU) * r * 0.5); b.rotation.y = -i / 6 * TAU; R.add(b); }
    for (let i = 0; i < 4; i++) { const b = X.box(r * 0.34, 0.22, 0.03, "#cbd5e1", { m: 0.8, r: 0.3 }); b.position.set(Math.cos(i / 4 * TAU) * r * 0.42, -0.11, Math.sin(i / 4 * TAU) * r * 0.42); b.rotation.set(0.7, -i / 4 * TAU, 0); Pb.add(b); }
    for (let i = 0; i < 3; i++) { const b = X.box(r * 0.3, 0.14, 0.05, "#e2e8f0", { m: 0.85, r: 0.25 }); b.position.set(Math.cos(i / 3 * TAU) * r * 0.36, -0.07, Math.sin(i / 3 * TAU) * r * 0.36); b.rotation.set(1.0, -i / 3 * TAU, 0); Mr.add(b); }
    Pb.visible = Mr.visible = false;
    return { g: ig, R, Pb, Mr };
  });
  // 4 хаалт (baffle), агаарын цацагч цагираг, мэдрэгчид
  for (let i = 0; i < 4; i++) { const b = X.box(0.09, h * 0.8, r * 0.22, "#cbd5e1", { m: 0.7, r: 0.3 }); b.position.set(Math.cos(i / 4 * TAU) * r * 0.9, h * 0.12, Math.sin(i / 4 * TAU) * r * 0.9); b.rotation.y = -i / 4 * TAU; g.add(b); }
  const spg = new T.Mesh(new T.TorusGeometry(r * 0.5, 0.035, 8, 26), X.mat("#cbd5e1", { m: 0.85, r: 0.25 })); spg.rotation.x = Math.PI / 2; spg.position.y = 0.14; g.add(spg);
  ["#22c55e", "#0ea5e9", "#f59e0b"].forEach((c, i) => { const p = X.cyl(0.05, 0.05, h * 0.62, c, { r: 0.4 }); p.position.set(-r * 0.62 + i * r * 0.6, h * 0.34, r * 0.55); g.add(p); });
  const bub = X.bubbles({ parent: ves.g, r: r * 0.62, y0: 0.16, y1: () => ves.y, size: 0.028, n: isLow() ? 40 : 90, speed: 0.9, color: "#ffffff" });
  let ang = 0;
  return { g, ves, topY: h, bub, imp, r, h,
    spin(dt, rpm) { ang = (ang + clamp(fin(rpm), 0, 2000) / 60 * TAU * clamp(fin(dt), 0, 0.05) * 0.25) % TAU; rot.rotation.y = ang; },
    broth(hex, op) { ves.setColor(hex, op); },
    setType(k) { imp.forEach((p) => { p.R.visible = k === "rush"; p.Pb.visible = k === "pitch"; p.Mr.visible = k === "mar" || k === "ee"; }); } };
}

const M = {};

/* ======================= cell — хөхтөн эсийн өсгөвөр, пассаж, PDL ======================= */
M.cell = (X) => {
  const P = X.p;
  // эсийн шугам: td — лавлах хоёрдох хугацаа (ц), Nmax — 100 % дүүргэлтийн нягт (эс/см²), hay — Hayflick-ийн хязгаар (PDL), ks — ийлдсийн хагас ханалт (%)
  const LINE = {
    cho: { n: "CHO-K1 — хятад шишүүхэйн өндгөвч (тогтсон шугам)", td: 16, Nmax: 1.6e5, hay: Infinity, ks: 1.0, c: "#86efac" },
    hek: { n: "HEK293 — хүний үр хөврөлийн бөөр (тогтсон шугам)", td: 24, Nmax: 1.9e5, hay: Infinity, ks: 1.4, c: "#a7f3d0" },
    vero: { n: "Vero — бөөрний эпители (тогтсон шугам)", td: 26, Nmax: 1.2e5, hay: Infinity, ks: 1.7, c: "#bae6fd" },
    mrc: { n: "MRC-5 — уушгины фибробласт (диплоид, хязгаартай)", td: 32, Nmax: 0.9e5, hay: 48, ks: 2.2, c: "#fde68a" },
  };
  const AREA = 75, VMED = 0.012;        // T-75 колбо: өсөлтийн талбай см², орчин л
  const DF = { ser: 10, sd: 1.0, split: 6, Tc: 37, co2: 5, tgt: 85, speed: 6 };
  const pn = (k) => { const v = +P[k]; return Number.isFinite(v) ? v : DF[k]; };
  const lineOf = () => LINE[pickKey(LINE, P.line, "cho")];
  const NCELL = isLow() ? 260 : 560;
  let seed = 1, t = 0, tt = 0, N = 0, N0 = 0, pas = 0, pdl = 0, run = false, acc = 0, lact = 0, via = 0.97, cnt = null, hist = [], dirty = true, hv = null;
  const g6 = gate(6);

  /* ---- загвар ---- */
  function env() {
    const Ln = lineOf(), S = clamp(pn("ser"), 0, 20), Tc = clamp(pn("Tc"), 30, 42), co2 = clamp(pn("co2"), 1, 12);
    // бикарбонатын буфер: pH = 6.1 + log10([HCO₃⁻]/(0.0307·pCO₂)), [HCO₃⁻] = 24 мМ; сүүн хүчил хуримтлахад pH буурна
    const pH0 = 6.1 + Math.log10(24 / Math.max(1e-6, 0.0307 * co2 * 7.6));
    const pH = clamp(pH0 - 0.03 * lact, 6.0, 8.2);
    const fS = S / (Ln.ks + S), fT = Math.exp(-(((Tc - 37) / 2.8) ** 2)) / (1 + Math.exp((Tc - 39.6) / 0.45));
    const fP = Math.exp(-(((pH - 7.3) / 0.33) ** 2));
    const sen = Ln.hay === Infinity ? 1 : clamp(1 - Math.max(0, (pdl - Ln.hay * 0.7) / (Ln.hay * 0.3)) ** 2, 0.015, 1);
    const mu = Math.LN2 / Ln.td * fS * fT * fP * sen;
    return { Ln, S, Tc, co2, pH, pH0, fS, fT, fP, sen, mu, td: mu > 1e-6 ? Math.LN2 / mu : Infinity };
  }
  const conf = () => clamp(N / lineOf().Nmax, 0, 1.02);
  function step(dh) {
    const e = env(), sub = dh / 4;
    for (let i = 0; i < 4; i++) {
      N = clamp(N + e.mu * N * (1 - N / e.Ln.Nmax) * sub, 0, e.Ln.Nmax * 1.02);
      lact += 0.5e-12 * N * AREA / VMED * 1000 * sub;        // 0.5 пмоль/(эс·ц) → мМ
    }
    const over = Math.max(0, N / e.Ln.Nmax - 0.92) / 0.1;
    const tv = clamp(0.985 - 0.25 * over - 0.35 * (1 - e.fP) - 0.14 * (1 - e.fS) - 0.25 * (1 - e.sen), 0.25, 0.99);
    via += (tv - via) * clamp(dh * 0.22, 0, 1);
    t += dh; tt += dh;
    if (hist.length < 500) hist.push([tt, Math.max(0.01, N / 1e4), conf() * 100]);
    dirty = true;
  }

  /* ---- 3D: ламинар шүүгээ, T-75 колбо, инкубатор, урвуу микроскоп ---- */
  const hood = new T.Group(); X.add(hood, -0.6, 0, -1.4);
  hood.add(X.box(6.6, 0.12, 2.8, "#cbd5e1", { m: 0.7, r: 0.35 }));
  const back = X.rbox(6.6, 2.4, 0.12, 0.04, "#e2e8f0", { r: 0.5 }); back.position.set(0, 1.32, -1.4); hood.add(back);
  const sash = X.rbox(6.4, 0.7, 0.06, 0.02, X.glass()); sash.position.set(0, 2.3, 1.3); sash.renderOrder = 2; hood.add(sash);
  [-3.25, 3.25].forEach((x) => { const w = X.rbox(0.08, 2.2, 2.8, 0.03, X.glass()); w.position.set(x, 1.22, 0); w.renderOrder = 2; hood.add(w); });
  const hl = X.box(5.8, 0.09, 0.42, "#fff7d6", { e: "#fff3b0", ei: 0.9 }); hl.position.set(0, 2.48, 0.2); hood.add(hl);
  X.tag(hood, "II ангиллын биологийн аюулгүйн шүүгээ (ламинар урсгал)");

  const flask = new T.Group(); X.add(flask, -1.9, 0.12, -1.4);
  const fbody = X.rbox(2.5, 0.52, 1.6, 0.07, X.glass()); fbody.renderOrder = 2; flask.add(fbody);
  const med = X.box(2.36, 0.2, 1.46, X.mat("#f43f5e", { op: 0.55, r: 0.1 })); med.position.set(0, 0.04, 0); flask.add(med);
  const neck = X.cyl(0.16, 0.2, 0.34, X.glass()); neck.position.set(1.3, 0.1, 0); neck.rotation.z = -0.5; flask.add(neck);
  const cap = X.cyl(0.19, 0.19, 0.16, "#2563eb", { r: 0.5 }); cap.position.set(1.46, 0.22, 0); cap.rotation.z = -0.5; flask.add(cap);
  X.tag(flask, "T-75 өсгөврийн колбо (75 см², 12 мл орчин)");
  const mono = imesh(X, new T.SphereGeometry(0.055, 8, 6), new T.MeshStandardMaterial({ roughness: 0.45, metalness: 0 }), NCELL, flask);
  mono.position.set(0, 0.02, 0);
  const cPos = (() => { const r = rng(20250101), a = []; for (let i = 0; i < NCELL; i++) a.push([r.u(-1.12, 1.12), r.u(-0.66, 0.66), r.u(0.8, 1.5), r() * TAU]); return a; })();
  const cLive = X.col("#9ca3af"), cDead = X.col("#2563eb");

  const inc = X.device({ w: 2.8, h: 3.2, d: 2.2, color: "#e9edf3", r: 0.1, label: "CO₂ инкубатор", labelY: -1.3,
    screen: { w: 1.4, h: 0.44, y: 1.15, bg: "#0b1220", fg: "#7dffb2", init: ["37.0 °C  5.0 %"] } });
  X.add(inc.g, 4.4, 1.6, -1.5);
  const door = X.rbox(2.3, 2.1, 0.06, 0.04, X.glass()); door.position.set(0, -0.2, 1.11); door.renderOrder = 2; inc.g.add(door);
  X.tag(inc.g, "CO₂ инкубатор: 37 °C, 5 % CO₂, 95 % чийг");
  const pip = pipette(X, "#0ea5e9"); X.add(pip, -3.0, 0.22, 0.7); pip.rotation.z = Math.PI / 2; X.tag(pip, "Серологийн түүвэрлэгч");
  const tubes = X.rack(4, { gap: 0.52 }); X.add(tubes.g, 1.2, 0, 0.7); X.tag(tubes.g, "15 мл центрифугийн хуруу шил, трипан цэнхэр");
  const pnl = panel(X, 3.4, 2.2, 1.1, { px: 880 }); X.add(pnl.g, -4.6, 0, -1.0, 0.5);
  const ov = X.overlay({ title: "Урвуу фаз-контраст микроскоп, 10×", w: 320, h: 250, hidden: true });

  /* ---- зураглал ---- */
  function draw3D() {
    const e = env(), c = conf(), nv = Math.round(NCELL * clamp(c, 0, 1));
    const dead = cnt ? Math.round(nv * clamp(1 - cnt.v, 0, 1)) : 0;
    for (let i = 0; i < NCELL; i++) {
      if (i < nv) { const p = cPos[i], s = 0.75 + 0.5 * (p[2] - 0.8); put(mono, i, p[0], 0, p[1], s, 0.3, s, p[3]); mono.setColorAt(i, i < dead ? cDead : cLive); }
      else hide(mono, i);
    }
    mono.instanceMatrix.needsUpdate = true; if (mono.instanceColor) mono.instanceColor.needsUpdate = true;
    // фенолын улаан: pH 7.8 ягаан-нил → 7.4 улаан → 7.0 улбар шар → 6.6 шар
    const ph = e.pH, col = ph >= 7.4 ? mix("#f43f5e", "#c026d3", clamp((ph - 7.4) / 0.5, 0, 1)) : mix("#facc15", "#f43f5e", clamp((ph - 6.6) / 0.8, 0, 1));
    med.material.color.copy(X.col(col));
    inc.scr?.set([`${nf(e.Tc, 1)} °C  ${nf(e.co2, 1)} %`, `pH ${nf(ph, 2)}`]);
  }
  function drawPanel() {
    const e = env(), c = conf(), Ln = e.Ln;
    pnl.scr.set((ctx, W, H) => {
      head(ctx, W, "ЭСИЙН ӨСГӨВӨРИЙН ХЯНАЛТ", `Пассаж ${pas} · ${nf(t, 1)} ц`, { H });
      fitTxt(ctx, Ln.n, 18, 60, W - 36, { px: 16, w: 600, c: "#94a3b8" });
      const rows = [["Нягт", `${nf(N / 1e4, 2)} ×10⁴ эс/см²`], ["Нийт эс (75 см²)", grp(N * AREA)],
        ["Давхарга дүүргэлт", `${nf(c * 100, 0)} %`], ["µ = ln2/t_d · γ", `${nf(e.mu, 4)} 1/ц`],
        ["t_d (бодит)", e.td === Infinity ? "өсөлтгүй" : `${nf(e.td, 1)} ц`], ["γ(ийлдэс)/γ(T)/γ(pH)", `${nf(e.fS, 2)} / ${nf(e.fT, 2)} / ${nf(e.fP, 2)}`],
        ["Сүүн хүчил", `${nf(lact, 1)} мМ · pH ${nf(e.pH, 2)}`], ["Амьдрах чадвар", `${nf(via * 100, 1)} %`],
        ["PDL (хуримтлагдсан)", `${nf(pdl, 2)}${Ln.hay === Infinity ? "" : " / " + Ln.hay}`]];
      rows.forEach((r, i) => kv(ctx, r[0], r[1], 18, 88 + i * 25, W - 36));
      // дүүргэлтийн баганан заалт
      const by = 88 + rows.length * 25 + 10;
      txt(ctx, "Дүүргэлт", 18, by + 8, { f: F(14, 600), c: "#64748b" });
      rr(ctx, 18, by + 20, W - 36, 18, 6); ctx.fillStyle = "#1e293b"; ctx.fill();
      rr(ctx, 18, by + 20, (W - 36) * clamp(c, 0, 1), 18, 6); ctx.fillStyle = c > 0.95 ? "#ef4444" : c > 0.7 ? "#22c55e" : "#38bdf8"; ctx.fill();
      const tx = 18 + (W - 36) * clamp(pn("tgt") / 100, 0, 1);
      ctx.strokeStyle = "#fbbf24"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(tx, by + 16); ctx.lineTo(tx, by + 42); ctx.stroke();
      txt(ctx, `зорилт ${nf(pn("tgt"), 0)} %`, W - 18, by + 52, { f: F(13, 600), c: "#fbbf24", a: "right" });
    });
  }
  function drawField() {
    if (ov.el.hidden) return;
    const c = ov.ctx, W = ov.W, H = ov.H, cf = conf(), r = rng(seed ^ 0x5151);
    c.fillStyle = "#cfd8e3"; c.fillRect(0, 0, W, H);
    const n = Math.round(150 * clamp(cf, 0, 1)), dead = cnt ? clamp(1 - cnt.v, 0, 1) : 0;
    for (let i = 0; i < n; i++) {
      const x = r.u(6, W - 6), y = r.u(6, H - 20), a = r.u(0, Math.PI), rx = r.u(5, 9) * (1 + cf * 0.25), ry = rx * r.u(0.45, 0.8);
      const isD = r() < dead;
      c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, TAU);
      c.fillStyle = isD ? "rgba(37,99,235,0.72)" : "rgba(156,163,175,0.42)"; c.fill();
      c.strokeStyle = isD ? "#1d4ed8" : "#64748b"; c.lineWidth = 1.4; c.stroke();
      if (!isD) { c.beginPath(); c.ellipse(0, 0, rx * 0.35, ry * 0.5, 0, 0, TAU); c.fillStyle = "rgba(71,85,105,0.5)"; c.fill(); }
      c.restore();
    }
    c.fillStyle = "rgba(15,23,42,0.78)"; c.fillRect(0, H - 22, W, 22);
    txt(c, `Дүүргэлт ${nf(cf * 100, 0)} %${cnt ? ` · амьд ${nf(cnt.v * 100, 1)} %` : ""}`, 8, H - 11, { f: F(14, 700), c: "#e2e8f0" });
    c.fillStyle = "#e2e8f0"; c.fillRect(W - 96, H - 8, 72, 3);
    txt(c, "200 мкм", W - 60, H - 16, { f: F(12, 700), c: "#e2e8f0", a: "center" });
  }
  function setChart() {
    X.chartCfg({ x: "Өсгөврийн хугацаа, ц", y: "Нягт, ×10⁴ эс/см²", type: "line", logy: true, xr: [0, Math.max(96, tt + 12)], yr: [0.05, 30],
      series: [{ n: "Нягт (загвар)", c: "#2563eb" }, { n: "Тоолсон", c: "#e11d48" }] });
    X.plotSet(0, hist.map((h) => [h[0], h[1]]));
    X.plotSet(1, (hv || []).map((h) => [h[0], h[1]]));
  }

  /* ---- үйлдлүүд ---- */
  function seedFlask(dens) {
    const Ln = lineOf();
    N = clamp(dens * 1e4, 0, Ln.Nmax); N0 = N; t = 0; lact = 0; via = 0.97; cnt = null;
    X.note(`Үр суулгалт: ${nf(dens, 2)} ×10⁴ эс/см² (${grp(N * AREA)} эс / 75 см²)`);
    X.step(0); draw3D(); drawPanel(); drawField(); setChart();
  }
  function count() {
    if (N < 1) { X.note("Колбо хоосон — эхлээд үр суулга", true); return; }
    const r = rng(seed ^ Math.round(tt * 10) ^ 0x33), e = env();
    // автомат тоолуур: Пуассоны статистик + трипан цэнхэрийн 3–5 % хэт үнэлэлт (ISO 20391-1 — шугаман байдлын шалгуур)
    const nm = Math.max(0, N * (1 + 0.035 * r.g())), vm = clamp(via - 0.012 * Math.abs(r.g()), 0.1, 0.995);
    cnt = { n: nm, v: vm, c: conf() };
    (hv || (hv = [])).push([tt, Math.max(0.01, nm / 1e4)]);
    X.row([pas, nf(t, 1), nf(nm / 1e4, 2), nf(conf() * 100, 0), nf(vm * 100, 1), e.td === Infinity ? "—" : nf(e.td, 1), "—", nf(pdl, 2)]);
    X.step(2); draw3D(); drawPanel(); drawField(); setChart();
    X.result(`<b>Эс тоолол (трипан цэнхэр, ISO 20391-1):</b> нягт ${nf(nm / 1e4, 2)}·10⁴ эс/см², нийт ${grp(nm * AREA)} эс, амьдрах чадвар <b>${nf(vm * 100, 1)} %</b>, давхарга дүүргэлт ${nf(conf() * 100, 0)} %. ` +
      (vm < 0.9 ? "Амьдрах чадвар 90 %-аас доош — пассаж хийх, орчин солих шаардлагатай (хэт дүүргэлт, pH уналт, ийлдсийн дутагдлыг шалга)." : "Амьдрах чадвар хэвийн (≥ 90 %), дараагийн шатанд тохиромжтой."));
  }
  function passage() {
    if (N < 1) { X.note("Эхлээд үр суулга", true); return; }
    const k = clamp(pn("split"), 2, 20), e = env(), c = conf(), harv = N;
    if (c < 0.5) X.note("Дүүргэлт 50 %-аас бага үед пассаж хийвэл лаг хугацаа уртасна", true);
    const pd = N0 > 0 ? Math.log2(harv / N0) : 0;
    pdl += Math.max(0, pd); pas += 1;
    N = harv / k; N0 = N; t = 0; lact = 0; cnt = null; hv = null;
    X.row([pas, "пассаж", nf(N / 1e4, 2), nf(c * 100, 0), nf(via * 100, 1), e.td === Infinity ? "—" : nf(e.td, 1), nf(pd, 2), nf(pdl, 2)]);
    const tNext = e.mu > 1e-6 ? Math.log((clamp(pn("tgt"), 10, 99) / 100 * e.Ln.Nmax) / Math.max(1, N) * (1 - N / e.Ln.Nmax) / (1 - clamp(pn("tgt"), 10, 99) / 100)) / e.mu : Infinity;
    X.result(`<b>Пассаж ${pas} (1:${nf(k, 0)}):</b> хурааж авсан ${nf(harv / 1e4, 2)}·10⁴ эс/см² (${grp(harv * AREA)} эс), шинэ колбонд ${nf(N / 1e4, 2)}·10⁴ эс/см². ` +
      `Популяцийн хоёрдолт PD = log₂(N<sub>хураасан</sub>/N<sub>суулгасан</sub>) = <b>${nf(pd, 2)}</b>, хуримтлагдсан PDL = ${nf(pdl, 2)}` +
      `${e.Ln.hay === Infinity ? " (тогтсон шугам — хязгааргүй)" : ` / ${e.Ln.hay} (Hayflick-ийн хязгаар)`}. ` +
      `${Number.isFinite(tNext) ? `${nf(clamp(pn("tgt"), 10, 99), 0)} % дүүргэлтэд ойролцоогоор <b>${nf(tNext, 0)} ц</b> (${nf(tNext / 24, 1)} хоног) дараа хүрнэ — ${1 / k * 100 < 12 ? "өргөн шингэрэлт учир хугацаа урт." : "хуваарьт тохирсон."}` : "Одоогийн нөхцөлд эс өсөхгүй байна — параметрүүдийг шалга."}` +
      `${e.Ln.hay !== Infinity && pdl > e.Ln.hay * 0.7 ? " <b>Анхаар:</b> диплоид шугам хөгшрөлтийн бүсэд орлоо — өсөлт удаашрана." : ""}`);
    X.step(3); draw3D(); drawPanel(); drawField(); setChart();
  }
  function feed() {
    if (N < 1) { X.note("Колбо хоосон", true); return; }
    lact = 0; X.note("Орчин сольсон: сүүн хүчил зайлж, pH сэргэв");
    draw3D(); drawPanel();
  }

  const I = {
    title: "Хөхтөн эсийн өсгөвөр: пассаж, давхарга дүүргэлт, амьдрах чадвар ба PDL",
    goal: "T-75 колбонд эс үр суулгаж, <b>логистик өсөлтийн</b> муруйг хэмжин <b>хоёрдох хугацаа t<sub>d</sub></b>, <b>давхарга дүүргэлт</b>, трипан цэнхэрээр <b>амьдрах чадвар</b>-ыг тодорхойлох; пассажийн харьцааг сонгож <b>PD ба PDL</b>-ийг тооцоолох; ийлдэс, температур, CO₂ (pH)-ийн нөлөөг γ-үржвэрээр үнэлэх.",
    kit: ["II ангиллын биологийн аюулгүйн шүүгээ", "T-75 өсгөврийн колбо, 12 мл орчин", "CO₂ инкубатор (37 °C, 5 % CO₂)", "Урвуу фаз-контраст микроскоп", "Трипан цэнхэр 0.4 %, автомат эс тоолуур", "Серологийн түүвэрлэгч, 15 мл хуруу шил"],
    theory: "<p><b>Логистик (контакт дарангуйллын) өсөлт:</b> dN/dt = µN(1 − N/N<sub>max</sub>); µ = ln2/t<sub>d</sub>·γ(ийлдэс)·γ(T)·γ(pH)·γ(хөгшрөлт). Монослой дүүрэхэд (N → N<sub>max</sub>) өсөлт зогсдог.</p>" +
      "<p><b>Бикарбонатын буфер:</b> pH = 6.1 + log₁₀([HCO₃⁻]/(0.0307·pCO₂)) — 24 мМ HCO₃⁻ ба 5 % CO₂-т pH ≈ 7.4. Сүүн хүчлийн хуримтлал pH-г бууруулж, фенолын улаан улаанаас шар руу шилждэг.</p>" +
      "<p><b>Пассажийн тооцоо:</b> PD = log₂(N<sub>хураасан</sub>/N<sub>суулгасан</sub>); PDL = ΣPD. Диплоид шугам (MRC-5) Hayflick-ийн хязгаарт (≈ 48 PDL) хүрээд хуваагдахаа болино; тогтсон шугамд (CHO, HEK293, Vero) ийм хязгаар байхгүй.</p>" +
      "<p><b>Амьдрах чадвар:</b> V = амьд/(амьд+үхсэн)·100 %. Трипан цэнхэр нь мембран гэмтсэн эсэд нэвтэрнэ. Тоололтын шугаман байдал, давтагдах чанарыг <b>ISO 20391-1/-2</b>-оор үнэлдэг; ≥ 90 % амьдрах чадварыг дараагийн шатанд тавих шалгуур болгодог.</p>" +
      "<p><b>Зорилтод хүрэх хугацаа:</b> t = (1/µ)·ln[(N<sub>т</sub>(N<sub>max</sub>−N₀))/(N₀(N<sub>max</sub>−N<sub>т</sub>))] — пассажийн хуваарь (жишээ нь 1:6 → 3 хоног) үүн дээр тулгуурладаг.</p>",
    safety: "Бүх ажил II ангиллын аюулгүйн шүүгээнд, BSL-1 түвшний тогтсон эсийн шугамаар. Шүүгээг 15 мин урьдчилан ажиллуулж, 70 % этанолоор ариутгана; UV асаалттай үед шүүгээнд гар оруулахгүй. Шингэн азот, CO₂ баллонтой ажиллахад хөлдөлтийн хамгаалалт, агааржуулалтыг шалгана. Бүх шингэн хаягдлыг халдваргүйжүүлж, хатуу хаягдлыг автоклавдана. Трипан цэнхэр нь сэжигтэй хавдар үүсгэгч — бээлийтэй ажиллана.",
    steps: ["Эсийн шугам, ийлдэс, инкубаторын нөхцөлийг сонгож үр суулгана", "Инкубацлаж өсөлтийн муруйг бүртгэнэ", "Трипан цэнхэрээр нягт ба амьдрах чадварыг хэмжинэ", "Зорилтот дүүргэлтэд хүрэхэд пассаж хийж PD, PDL-ийг тооцно", "Орчин сольж pH-г сэргээнэ", "t_d ба хуваарийг загвартай харьцуулж дүгнэнэ"],
    params: [
      { k: "line", n: "Эсийн шугам", opts: Object.entries(LINE).map(([k, v]) => [k, v.n]), v: "cho" },
      { k: "ser", n: "Ийлдэс (FBS)", u: "%", min: 0, max: 20, step: 0.5, v: 10 },
      { k: "sd", n: "Үр суулгах нягт", u: "×10⁴/см²", min: 0.1, max: 5, step: 0.1, v: 1.0 },
      { k: "split", n: "Пассажийн харьцаа 1:", min: 2, max: 20, step: 1, v: 6 },
      { k: "Tc", n: "Инкубаторын температур", u: "°C", min: 30, max: 42, step: 0.5, v: 37 },
      { k: "co2", n: "CO₂", u: "%", min: 1, max: 12, step: 0.5, v: 5 },
      { k: "tgt", n: "Зорилтот дүүргэлт", u: "%", min: 50, max: 98, step: 1, v: 85 },
      { k: "speed", n: "Симуляцын хурд", u: "ц/с", min: 1, max: 24, step: 1, v: 6 },
      { k: "scope", n: "Микроскопын харагдац", bool: true, v: false },
    ],
    actions: [{ k: "seed", n: "Үр суулгах", pri: true, icon: "drop" }, { k: "run", n: "Инкубацлах", icon: "play" }, { k: "fast", n: "+24 цаг", icon: "zap" },
      { k: "count", n: "Эс тоолох", icon: "eye" }, { k: "pass", n: "Пассаж хийх", icon: "shuffle" }, { k: "feed", n: "Орчин солих", icon: "drop" }, { k: "new", n: "Эхнээс", icon: "reset" }],
    chart: { x: "Өсгөврийн хугацаа, ц", y: "Нягт, ×10⁴ эс/см²", type: "line", logy: true, series: [{ n: "Нягт (загвар)", c: "#2563eb" }, { n: "Тоолсон", c: "#e11d48" }] },
    cols: ["Пассаж", "t, ц", "Нягт ×10⁴/см²", "Дүүргэлт, %", "Амьд, %", "t_d, ц", "PD", "PDL"],
    view: { pos: [0.4, 6.4, 9.8], target: [-0.4, 1.0, -0.6] },
    reset() {
      seed = newSeed(); t = 0; tt = 0; N = 0; N0 = 0; pas = 0; pdl = 0; run = false; acc = 0; lact = 0; via = 0.97; cnt = null; hist = []; hv = null;
      X.act("run", { n: "Инкубацлах", on: false, icon: "play" }); ov.show(!!P.scope);
      X.clearRows(); X.result(null); draw3D(); drawPanel(); setChart();
    },
    onParam(k) {
      if (k === "scope") { ov.show(!!P.scope); drawField(); }
      if (k === "line" && N > 0) { N = clamp(N, 0, lineOf().Nmax); }
      dirty = true; draw3D(); drawPanel(); if (k === "tgt" || k === "line") drawField();
    },
    onAction(k) {
      if (k === "seed") seedFlask(clamp(pn("sd"), 0.05, 6));
      else if (k === "run") { if (N < 1) { X.note("Эхлээд үр суулга", true); return; } run = !run; X.act("run", { n: run ? "Түр зогсоох" : "Инкубацлах", on: run, icon: run ? "pause" : "play" }); X.step(1); }
      else if (k === "fast") { if (N < 1) { X.note("Эхлээд үр суулга", true); return; } for (let i = 0; i < 48; i++) step(0.5); run = false; X.act("run", { n: "Инкубацлах", on: false, icon: "play" }); X.step(1); setChart(); draw3D(); drawPanel(); drawField(); }
      else if (k === "count") count();
      else if (k === "pass") passage();
      else if (k === "feed") feed();
      else if (k === "new") { seed = newSeed(); t = 0; tt = 0; N = 0; N0 = 0; pas = 0; pdl = 0; lact = 0; via = 0.97; cnt = null; hist = []; hv = null; run = false; X.act("run", { n: "Инкубацлах", on: false, icon: "play" }); X.clearRows(); X.result(null); setChart(); draw3D(); drawPanel(); drawField(); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (run && N > 0) {
        acc += dt * clamp(pn("speed"), 1, 24); let n = 0;
        while (acc >= 0.25 && n < 60) { step(0.25); acc -= 0.25; n++; }
        if (n) { setChart(); if (conf() >= 0.995) { run = false; X.act("run", { n: "Инкубацлах", on: false, icon: "play" }); X.note("Монослой бүрэн дүүрлээ — пассаж хий", true); } }
      }
      if (dirty && g6(dt)) { dirty = false; draw3D(); drawPanel(); drawField(); }
    },
    read() {
      const e = env();
      return [["Нягт", nf(N / 1e4, 2), "×10⁴/см²"], ["Дүүргэлт", nf(conf() * 100, 0), "%"], ["pH орчин", nf(e.pH, 2)],
        ["t_d", e.td === Infinity ? "—" : nf(e.td, 1), "ц"], ["Амьд", nf(via * 100, 1), "%"], ["Пассаж / PDL", `${pas} / ${nf(pdl, 2)}`], ["Хугацаа", nf(t, 1), "ц"]];
    },
    busy: () => run && N > 0,
    snap: () => ({ seed, t, tt, N, N0, pas, pdl, lact, via, run, nh: hist.length }),
    load(s) {
      if (!s || typeof s !== "object") return;
      const ns = (+s.seed >>> 0) || seed; if (ns !== seed) seed = ns;
      const Ln = lineOf();
      N = sNum(s.N, 0, Ln.Nmax * 1.05, 0); N0 = sNum(s.N0, 0, Ln.Nmax * 1.05, N);
      t = sNum(s.t, 0, 1e4, 0); const ntt = sNum(s.tt, 0, 1e5, 0);
      if (ntt < tt) hist = [];
      tt = ntt; pas = sInt(s.pas, 0, 500, 0); pdl = sNum(s.pdl, 0, 500, 0);
      lact = sNum(s.lact, 0, 80, 0); via = sNum(s.via, 0.05, 1, 0.97);
      run = !!s.run;
      X.act("run", { n: run ? "Түр зогсоох" : "Инкубацлах", on: run, icon: run ? "pause" : "play" });
      if (hist.length < 500) hist.push([tt, Math.max(0.01, N / 1e4), conf() * 100]);
      setChart(); draw3D(); drawPanel(); drawField();
    },
    dispose() { },
  };
  return I;
};

/* ======================= gene — плазмид векторын зураг, лигаци, трансформаци ======================= */
M.gene = (X) => {
  const P = X.p;
  const VEC = { n: "pLab-2686 (сургалтын вектор, pUC зохиомж)", len: 2686,
    feat: [{ n: "lacZα", a: 146, b: 469, c: "#38bdf8" }, { n: "ori", a: 867, b: 1455, c: "#a855f7" }, { n: "bla (AmpR)", a: 1626, b: 2486, c: "#f59e0b" }] };
  // MCS-ийн хязгаарлагч сайтууд: pos — таслах байрлал, ov — наалдамхай үзүүрийн дараалал, pol — 5' / 3' / мохоо, buf — зөвлөмжит буфер
  const ENZ = {
    eco: { n: "EcoRI", st: "G^AATTC", pos: 396, ov: "AATT", pol: "5", buf: "B3", star: true },
    sac: { n: "SacI", st: "GAGCT^C", pos: 402, ov: "AGCT", pol: "3", buf: "B1" },
    kpn: { n: "KpnI", st: "GGTAC^C", pos: 408, ov: "GTAC", pol: "3", buf: "B1" },
    sma: { n: "SmaI", st: "CCC^GGG", pos: 412, ov: "—", pol: "b", buf: "B4" },
    bam: { n: "BamHI", st: "G^GATCC", pos: 417, ov: "GATC", pol: "5", buf: "B3" },
    xba: { n: "XbaI", st: "T^CTAGA", pos: 423, ov: "CTAG", pol: "5", buf: "B2" },
    sal: { n: "SalI", st: "G^TCGAC", pos: 429, ov: "TCGA", pol: "5", buf: "B3" },
    pst: { n: "PstI", st: "CTGCA^G", pos: 439, ov: "TGCA", pol: "3", buf: "B2" },
    hin: { n: "HindIII", st: "A^AGCTT", pos: 447, ov: "AGCT", pol: "5", buf: "B2" },
  };
  const INS = {
    rep: { n: "Флуоресцент репортер (eGFP, 717 н.х.)", len: 717, cut: ["sma", "pst"] },
    pro: { n: "Промотер–терминатор кассет (912 н.х.)", len: 912, cut: ["kpn"] },
    gen: { n: "Фермент кодлогч хэсэг (1428 н.х.)", len: 1428, cut: ["eco", "sal"] },
    tag: { n: "His-таг цэвэршүүлэх кассет (402 н.х.)", len: 402, cut: [] },
  };
  const COMP = { ca: ["CaCl₂ бэлтгэл — 1·10⁶ CFU/мкг", 1e6], kit: ["Худалдааны чадварлаг эс — 1·10⁸", 1e8], ele: ["Электропораци — 2·10⁹", 2e9] };
  const DF = { ratio: 3, vng: 50, plate: 10 };
  const pn = (k) => { const v = +P[k]; return Number.isFinite(v) ? v : DF[k]; };
  const e5 = () => ENZ[pickKey(ENZ, P.e5, "eco")], e3 = () => ENZ[pickKey(ENZ, P.e3, "hin")], ins = () => INS[pickKey(INS, P.ins, "rep")];
  const pmolOf = (ng, bp) => ng * 1000 / (660 * Math.max(1, bp));
  let seed = 1, chk = null, lig = null, tf = null, scan = null, dirty = true;
  const g6 = gate(6);

  /* ---- 3D: дэлгэц дээрх векторын зураг, халаагуур, тавган дээрх колони ---- */
  const mon = X.monitor({ w: 5.6, h: 3.4 }); X.add(mon.g, -2.4, 0, -1.9); X.tag(mon.g, "Векторын зураг зохиох ажлын станц");
  const blk = X.device({ w: 2.4, h: 0.9, d: 1.8, color: "#334155", label: "Хуурай халаагуур", labelY: -0.28,
    screen: { w: 1.0, h: 0.3, y: 0.16, bg: "#0b1220", fg: "#7dffb2", init: ["16 °C"] } });
  X.add(blk.g, 2.6, 0.45, -0.4);
  const ltubes = [0, 1, 2, 3].map((i) => { const t = X.cyl(0.11, 0.07, 0.5, X.glass()); t.renderOrder = 2; X.add(t, 1.9 + i * 0.36, 0.9, -0.4); return t; });
  const lliq = [0, 1, 2, 3].map((i) => { const m = X.cyl(0.085, 0.05, 0.22, X.mat("#60a5fa", { op: 0.8, r: 0.1 })); X.add(m, 1.9 + i * 0.36, 0.92, -0.4); m.visible = false; return m; });
  X.tag(blk.g, "Лигацийн урвалын хуруу шил (T4 ДНХ лигаза, 16 °C)");
  const dish = X.petri({ r: 1.25, agar: "#f6e7bd" }); X.add(dish.g, -0.1, 0, 1.6); X.tag(dish.g, "LB-амп + X-Gal/IPTG тавган дээрх колони");
  const pip = pipette(X, "#e11d48"); X.add(pip, 2.6, 0.22, 1.7); pip.rotation.z = Math.PI / 2;
  const cent = new T.Group(); X.add(cent, 4.6, 0, 1.3);
  cent.add(X.cyl(0.95, 1.0, 0.5, "#e2e8f0", { r: 0.4 }));
  const clid = X.cyl(0.95, 0.9, 0.22, X.glass()); clid.position.y = 0.5; clid.renderOrder = 2; cent.add(clid);
  const crot = X.cyl(0.7, 0.7, 0.1, "#94a3b8", { m: 0.8, r: 0.3 }); crot.position.y = 0.44; cent.add(crot);
  X.tag(cent, "Микроцентрифуг");
  const pnl = panel(X, 3.4, 2.2, 1.0, { px: 860 }); X.add(pnl.g, 4.6, 0, -2.2, -0.5);

  /* ---- шалгалт, лигаци, трансформаци ---- */
  function compat() {
    const A = e5(), B = e3(), inn = ins();
    const msg = [], warn = [];
    let kind = "dir", ok = true;
    if (A === B) { kind = "same"; msg.push("Хоёр үзүүрт нэг фермент — чиглэлгүй (non-directional) клончлол, 50 % нь буруу чиглэлтэй болно"); }
    else if (A.pol === "b" && B.pol === "b") { kind = "blunt"; msg.push("Хоёр үзүүр мохоо (blunt) — лигаци 10–20 дахин бага үр ашигтай"); }
    else if (A.pol === "b" || B.pol === "b") { kind = "half"; msg.push("Нэг үзүүр мохоо — чиглэл тодорхой боловч үр ашиг буурна"); }
    else if (A.ov === B.ov && A.pol === B.pol) { kind = "same"; msg.push(`Үзүүрүүд ижил (${A.ov}) — өөр дээрээ битүүрэх, чиглэлгүй орох эрсдэлтэй`); }
    else msg.push("Хоёр өөр наалдамхай үзүүр — чиглэлт (directional) клончлол");
    if (A.ov === B.ov && A.pol !== B.pol && A.pol !== "b" && B.pol !== "b") warn.push(`${A.n} ба ${B.n} нь ижил ${A.ov} дараалалтай ч өөр туйлшралтай (${A.pol}' ба ${B.pol}') — нийцэхгүй`);
    const inside = inn.cut.filter((k) => k === pickKey(ENZ, P.e5, "eco") || k === pickKey(ENZ, P.e3, "hin"));
    if (inside.length) { ok = false; warn.push(`Сонгосон фермент инсертийн дотор таслана: ${inside.map((k) => ENZ[k].n).join(", ")} — өөр сайт сонго`); }
    if (A === B) warn.push("Нэг ферментээр ажиллавал вектороо фосфатазаар (CIP) боловсруулах шаардлагатай");
    if (A.buf !== B.buf) msg.push(`Давхар задлалд нийтлэг буфер хэрэгтэй: ${A.n} (${A.buf}) + ${B.n} (${B.buf}) — идэвх 50–75 %, хугацааг уртасгана`);
    else msg.push(`Хоёулаа ${A.buf} буферт 100 % идэвхтэй — давхар задлал нэг хуруу шилд`);
    if (A.star || B.star) msg.push("EcoRI-д од (star) идэвх гарч болзошгүй: глицерин < 5 %, pH 7.5, хугацааг хэтрүүлэхгүй");
    const dist = Math.abs(A.pos - B.pos);
    if (dist < 8) { ok = false; warn.push(`Сайтууд хэт ойр (${dist} н.х.) — хоёр дахь фермент таслахад хүрэлцэхгүй`); }
    return { ok, kind, msg, warn, A, B, inn, dist };
  }
  function doCheck() {
    chk = compat(); lig = null; tf = null;
    X.step(0); drawMap(); drawPanel();
    X.result(`<b>Сайтын шалгалт:</b> ${chk.A.n} (${chk.A.st}, ${chk.A.pos} н.х.) ба ${chk.B.n} (${chk.B.st}, ${chk.B.pos} н.х.), MCS-ийн хоорондын зай ${chk.dist} н.х. ` +
      chk.msg.map((m) => `<br>• ${m}`).join("") +
      (chk.warn.length ? `<br><b>Анхаар:</b>` + chk.warn.map((m) => `<br>• ${m}`).join("") : "") +
      `<br>${chk.ok ? "<b>Дүгнэлт:</b> энэ хос ферментээр клончлох боломжтой." : "<b>Дүгнэлт:</b> энэ хос тохирохгүй — өөр сайт сонгоно уу."}`);
  }
  function ligOf(r) {
    const c = chk || compat(), inn = c.inn, V = clamp(pn("vng"), 1, 500), cip = !!P.cip;
    const vpmol = pmolOf(V, VEC.len), ipmol = vpmol * r, Ing = ipmol * 660 * inn.len / 1000;
    const ropt = c.kind === "dir" ? 3 : c.kind === "half" ? 5 : c.kind === "blunt" ? 6 : 5;
    const fr = Math.exp(-(((Math.log(Math.max(0.05, r) / ropt)) ** 2) / (2 * 0.6 * 0.6)));
    const fe = { dir: 1, same: 0.55, half: 0.22, blunt: 0.07 }[c.kind] || 0.5;
    const bg0 = { dir: 0.02, same: 0.38, half: 0.16, blunt: 0.2 }[c.kind] || 0.2;
    const rec = vpmol * 0.45 * fr * fe * (cip ? 0.8 : 1) * (c.ok ? 1 : 0.04);
    const self = vpmol * bg0 * (cip ? 0.08 : 1);
    return { r, V, Ing, vpmol, ipmol, ropt, rec, self, kind: c.kind, cip, ok: c.ok };
  }
  function doLig() {
    if (!chk) { X.note("Эхлээд сайтуудыг шалга", true); return; }
    lig = ligOf(clamp(pn("ratio"), 0.2, 12)); tf = null;
    lliq.forEach((m, i) => (m.visible = i < 3));
    blk.scr?.set(["16 °C", "T4 лигаза"]);
    X.row(["Лигаци", nf(lig.V, 0), nf(lig.Ing, 0), nf(lig.r, 1), "—", "—", "—", "—"]);
    X.step(1); drawMap(); drawPanel();
    X.result(`<b>Лигацийн тооцоо:</b> вектор ${nf(lig.V, 0)} ng = ${nf(lig.vpmol * 1000, 1)} фмоль (pmol = ng·1000/(660·н.х.)). ` +
      `Инсерт:вектор = ${nf(lig.r, 1)}:1 → инсерт <b>${nf(lig.Ing, 0)} ng</b> (${nf(lig.ipmol * 1000, 1)} фмоль). ` +
      `Үзүүрийн төрөл: ${({ dir: "чиглэлт (хоёр өөр наалдамхай)", same: "чиглэлгүй", half: "нэг мохоо", blunt: "хоёр мохоо" })[lig.kind]}, оновчтой харьцаа ≈ ${lig.ropt}:1. ` +
      `${lig.cip ? "Вектор CIP-ээр боловсруулсан — суурь битүүрэлт 10 дахин буурна." : "CIP хэрэглээгүй — чиглэлгүй/мохоо үзүүрт суурь өндөр байна."}`);
  }
  function doTransform() {
    if (!lig) { X.note("Эхлээд лигаци бэлтгэ", true); return; }
    const E = COMP[pickKey(COMP, P.comp, "kit")][1], pl = clamp(pn("plate"), 1, 100) / 100;
    const sz = (3000 / (VEC.len + ins().len)) ** 0.6;
    const r = rng(seed ^ Math.round(lig.r * 10) ^ 0x7f);
    const ngRec = lig.rec * 660 * (VEC.len + ins().len) / 1000, ngSelf = lig.self * 660 * VEC.len / 1000;
    const lamW = ngRec / 1000 * E * 0.1 * sz * pl, lamB = ngSelf / 1000 * E * 0.1 * pl;
    const white = pois(r, lamW), blue = pois(r, lamB);
    const tot = lig.V + lig.Ing;
    tf = { white, blue, eff: tot > 0 ? (white + blue) / (tot / 1000) : 0, pl, E, lamW, lamB };
    drawColonies(); drawPanel(); X.step(2);
    crot.rotation.y += 1.2;
    X.note(`Трансформац: ${white + blue} колони (37 °C, шөнөжин инкубацлав)`);
  }
  function doCount() {
    if (!tf) { X.note("Эхлээд трансформаци хий", true); return; }
    const tot = (lig.V + lig.Ing) / 1000, recP = tf.white + tf.blue > 0 ? tf.white / (tf.white + tf.blue) : 0;
    X.row(["Тоолол", nf(lig.V, 0), nf(lig.Ing, 0), nf(lig.r, 1), tf.white, tf.blue, nf(recP * 100, 0), sci(tf.eff, 1)]);
    X.step(3);
    const ok = tf.white >= 20 && recP > 0.6;
    X.result(`<b>Тавгийн тоолол:</b> цагаан (рекомбинант, lacZα тасарсан) <b>${tf.white}</b>, цэнхэр (өөр дээрээ битүүрсэн вектор) <b>${tf.blue}</b>; рекомбинантын хувь ${nf(recP * 100, 0)} %. ` +
      `Тавган дээр урвалын ${nf(tf.pl * 100, 0)} %-ийг тарьсан тул трансформацийн үр ашиг = нийт CFU / ДНХ (мкг) = <b>${sci(tf.eff, 2)} CFU/мкг</b> ` +
      `(чадварлаг эсийн лавлах утга ${sci(tf.E, 0)} CFU/мкг суперспираль ДНХ-ээр; лигацласан ДНХ 5–10 дахин муу ордог). ` +
      `<br>${ok ? "<b>Дүгнэлт:</b> ялган авах колони хангалттай — 8–10 цагаан колониос плазмид гаргаж, хяналтын задлалаар баталгаажуулна." : tf.white < 20 ? "<b>Дүгнэлт:</b> цагаан колони цөөн — инсерт:вектор харьцаа, ДНХ-ийн хэмжээ, чадварлаг эсийн үр ашиг, үзүүрийн нийцлийг дахин шалга." : "<b>Дүгнэлт:</b> суурь (цэнхэр) өндөр — векторыг CIP-ээр боловсруулах эсвэл хоёр өөр ферментээр чиглэлт клончлол хий."}`);
    drawPanel();
  }
  function doScan() {
    const pts = [], pb = [];
    for (let r = 0.5; r <= 12.01; r += 0.5) {
      const l = ligOf(r), E = COMP[pickKey(COMP, P.comp, "kit")][1], pl = clamp(pn("plate"), 1, 100) / 100;
      const sz = (3000 / (VEC.len + ins().len)) ** 0.6;
      const ngRec = l.rec * 660 * (VEC.len + ins().len) / 1000, ngSelf = l.self * 660 * VEC.len / 1000;
      pts.push([r, ngRec / 1000 * E * 0.1 * sz * pl]); pb.push([r, ngSelf / 1000 * E * 0.1 * pl]);
    }
    scan = pts;
    X.chartCfg({ x: "Инсерт : вектор моль харьцаа", y: "Колони (хүлээгдэх)", type: "line", xr: [0, 12], logy: true,
      series: [{ n: "Цагаан (рекомбинант)", c: "#2563eb" }, { n: "Цэнхэр (суурь)", c: "#0891b2" }] });
    X.plotSet(0, pts); X.plotSet(1, pb);
    const best = pts.reduce((a, b) => b[1] > a[1] ? b : a, pts[0]);
    X.step(4);
    X.result(`<b>Харьцааны шүүрдэлт:</b> хамгийн их цагаан колони (${grp(best[1])}) нь <b>${nf(best[0], 1)}:1</b> харьцаанд. ` +
      `Чиглэлт клончлолд 3:1, мохоо үзүүрт 5–6:1 оновчтой байдаг: инсерт бага бол вектор өөр дээрээ битүүрнэ, хэт их бол инсерт-инсерт олон хэсэгт холбогдоно.`);
    drawPanel();
  }

  /* ---- зураглал ---- */
  function drawMap() {
    const c = mon.ctx, W = mon.W, H = mon.H, A = e5(), B = e3(), inn = ins();
    c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    txt(c, "ПЛАЗМИД ВЕКТОРЫН ЗУРАГ", 24, 30, { f: F(20, 800), c: "#5eead4" });
    const withIns = !!lig && lig.ok, total = VEC.len + (withIns ? inn.len : 0);
    txt(c, `${VEC.n}${withIns ? ` + ${inn.n}` : ""} · ${grp(total)} н.х.`, 24, 58, { f: F(15, 600), c: "#94a3b8" });
    const cx = W * 0.3, cy = H * 0.56, R = Math.min(H * 0.33, W * 0.2);
    c.strokeStyle = "#475569"; c.lineWidth = 8; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.stroke();
    const ang = (bp) => (bp / total) * TAU - Math.PI / 2;
    for (const f of VEC.feat) {
      c.strokeStyle = f.c; c.lineWidth = 16; c.beginPath(); c.arc(cx, cy, R, ang(f.a), ang(f.b)); c.stroke();
      const m = ang((f.a + f.b) / 2);
      txt(c, f.n, cx + Math.cos(m) * (R + 34), cy + Math.sin(m) * (R + 34), { f: F(15, 700), c: f.c, a: Math.cos(m) < 0 ? "right" : "left" });
    }
    if (withIns) {
      const a0 = ang(Math.min(A.pos, B.pos)), a1 = ang(Math.min(A.pos, B.pos) + inn.len);
      c.strokeStyle = "#22c55e"; c.lineWidth = 20; c.beginPath(); c.arc(cx, cy, R, a0, a1); c.stroke();
      const m = (a0 + a1) / 2;
      txt(c, `инсерт ${inn.len} н.х.`, cx + Math.cos(m) * (R + 52), cy + Math.sin(m) * (R + 52), { f: F(15, 700), c: "#22c55e", a: Math.cos(m) < 0 ? "right" : "left" });
    }
    // MCS-ийн сайтууд
    Object.entries(ENZ).forEach(([k, e]) => {
      const a = ang(e.pos), sel = e === A || e === B, cut = inn.cut.includes(k);
      c.strokeStyle = sel ? "#fbbf24" : cut ? "#ef4444" : "#64748b"; c.lineWidth = sel ? 5 : 3;
      c.beginPath(); c.moveTo(cx + Math.cos(a) * (R - 14), cy + Math.sin(a) * (R - 14)); c.lineTo(cx + Math.cos(a) * (R + 16), cy + Math.sin(a) * (R + 16)); c.stroke();
    });
    // баруун талын жагсаалт
    const lx = W * 0.56; let y = 92;
    txt(c, "ОЛОН САЙТЫН ХЭСЭГ (MCS)", lx, y, { f: F(16, 800), c: "#e2e8f0" }); y += 26;
    Object.entries(ENZ).forEach(([k, e]) => {
      const sel = e === A || e === B, cut = inn.cut.includes(k);
      txt(c, `${e.n}`, lx, y, { f: F(15, sel ? 800 : 600), c: sel ? "#fbbf24" : cut ? "#ef4444" : "#94a3b8" });
      txt(c, e.st, lx + 130, y, { f: MONO(15), c: sel ? "#fde68a" : "#64748b" });
      txt(c, `${e.pos}`, lx + 268, y, { f: MONO(14), c: "#64748b", a: "right" });
      txt(c, e.pol === "b" ? "мохоо" : `${e.pol}' ${e.ov}`, lx + 296, y, { f: F(13, 600), c: cut ? "#ef4444" : "#64748b" });
      if (cut) txt(c, "инсертэд", lx + 392, y, { f: F(12, 700), c: "#ef4444" });
      y += 23;
    });
    y += 12; txt(c, `Инсерт: ${inn.n}`, lx, y, { f: F(14, 600), c: "#22c55e" });
    y += 22; txt(c, chk ? (chk.ok ? "Сайтын шалгалт: тохирно" : "Сайтын шалгалт: тохирохгүй") : "Сайтын шалгалт хийгдээгүй", lx, y, { f: F(14, 700), c: chk ? (chk.ok ? "#22c55e" : "#ef4444") : "#64748b" });
    mon.refresh();
  }
  function drawColonies() {
    const ctx = dish.ctx, r = rng(seed ^ 0x2b2b ^ (tf ? tf.white * 7 + tf.blue : 0));
    ctx.fillStyle = "#f6e7bd"; ctx.beginPath(); ctx.arc(256, 256, 256, 0, TAU); ctx.fill();
    if (!tf) { dish.refresh(); return; }
    const total = tf.white + tf.blue, draw = Math.min(total, 520), lawn = total > 900;
    if (lawn) { ctx.fillStyle = "rgba(250,250,245,0.9)"; ctx.beginPath(); ctx.arc(256, 256, 236, 0, TAU); ctx.fill(); }
    for (let i = 0; i < draw; i++) {
      const a = r() * TAU, rad = Math.sqrt(r()) * 232, x = 256 + Math.cos(a) * rad, y = 256 + Math.sin(a) * rad;
      const isW = i < Math.round(draw * (total > 0 ? tf.white / total : 0)), rr0 = r.u(4.5, 8);
      ctx.beginPath(); ctx.arc(x, y, rr0, 0, TAU);
      ctx.fillStyle = isW ? "#fdfdf6" : "#2563eb"; ctx.fill();
      ctx.strokeStyle = isW ? "#cbd5e1" : "#1e40af"; ctx.lineWidth = 1.2; ctx.stroke();
    }
    ctx.fillStyle = "rgba(15,23,42,0.75)"; rr(ctx, 120, 20, 272, 46, 10); ctx.fill();
    txt(ctx, `${tf.white} цагаан / ${tf.blue} цэнхэр`, 256, 43, { f: F(24, 800), c: "#f8fafc", a: "center" });
    dish.refresh();
  }
  function drawPanel() {
    const A = e5(), B = e3(), inn = ins(), V = clamp(pn("vng"), 1, 500), r = clamp(pn("ratio"), 0.2, 12);
    const vp = pmolOf(V, VEC.len), Ing = vp * r * 660 * inn.len / 1000;
    pnl.scr.set((c, W, H) => {
      head(c, W, "ЛИГАЦИ БА ТРАНСФОРМАЦИ", chk ? (chk.ok ? "сайт OK" : "сайт тохирохгүй") : "шалгаагүй", { H, rc: chk && !chk.ok ? "#ef4444" : "#fbbf24" });
      const rows = [["Вектор", `${nf(V, 0)} ng · ${nf(vp * 1000, 1)} фмоль`],
        ["Инсерт", `${nf(Ing, 0)} ng · ${nf(vp * r * 1000, 1)} фмоль`],
        ["I:V моль харьцаа", `${nf(r, 1)} : 1`],
        ["Үзүүр", `${A.pol === "b" ? "мохоо" : A.ov} / ${B.pol === "b" ? "мохоо" : B.ov}`],
        ["CIP (фосфатаза)", P.cip ? "хэрэглэсэн" : "үгүй"],
        ["Чадварлаг эс", sci(COMP[pickKey(COMP, P.comp, "kit")][1], 0) + " CFU/мкг"],
        ["Тарьсан хувь", `${nf(clamp(pn("plate"), 1, 100), 0)} %`],
        ["Нийт плазмид", `${grp(VEC.len + inn.len)} н.х.`]];
      rows.forEach((q, i) => kv(c, q[0], q[1], 18, 76 + i * 25, W - 36));
      let y = 76 + rows.length * 25 + 14;
      if (tf) {
        txt(c, "ТАВГИЙН ҮР ДҮН", 18, y, { f: F(16, 800), c: "#e2e8f0" }); y += 26;
        kv(c, "Цагаан / цэнхэр", `${tf.white} / ${tf.blue}`, 18, y, W - 36); y += 25;
        kv(c, "Үр ашиг", sci(tf.eff, 2) + " CFU/мкг", 18, y, W - 36);
      } else txt(c, "Трансформаци хийгээгүй", 18, y, { f: F(15, 600), c: "#64748b" });
    });
  }

  const I = {
    title: "Генетикийн инженерчлэл: векторын зураг, лигаци ба трансформацийн үр ашиг",
    goal: "MCS-ийн хязгаарлагч сайтуудаас <b>чиглэлт клончлолд</b> тохирох хосыг сонгож (инсертийн дотоод сайтыг шалгаж), <b>инсерт:вектор моль харьцааг</b> тооцоолж лигаци бэлтгэх; трансформацийн дараа цэнхэр-цагаан сонголтоор рекомбинантыг ялгаж <b>CFU/мкг үр ашгийг</b> гаргах.",
    kit: ["Сургалтын вектор pLab-2686 (lacZα, AmpR)", "Хязгаарлагч фермент, давхар задлалын буфер", "T4 ДНХ лигаза, 16 °C халаагуур", "Шүлтлэг фосфатаза (CIP)", "Чадварлаг E. coli K-12 (сургалтын, хоргүй омог)", "LB-амп + X-Gal/IPTG таваг, микроцентрифуг"],
    theory: "<p><b>Моль тооцоо:</b> pmol = ng·1000/(660·н.х.). Инсертийн масс: ng<sub>инсерт</sub> = харьцаа·ng<sub>вектор</sub>·(н.х.<sub>инсерт</sub>/н.х.<sub>вектор</sub>). Чиглэлт клончлолд 3:1, мохоо үзүүрт 5–6:1 харьцаа оновчтой.</p>" +
      "<p><b>Үзүүрийн нийцэл:</b> хоёр өөр наалдамхай үзүүр → чиглэлт (directional) орох, вектор өөр дээрээ бараг битүүрэхгүй. Нэг фермент эсвэл ижил дараалалтай үзүүр → чиглэлгүй, 50 % буруу чиглэл, өндөр суурь. Ижил дараалал ч өөр туйлшралтай (5'-5' эсрэг 3'-3') бол нийцэхгүй. Мохоо үзүүр 10–20 дахин бага үр ашигтай.</p>" +
      "<p><b>Трансформацийн үр ашиг:</b> E = CFU / ДНХ (мкг). Чадварлаг эсийн лавлах утгыг суперспираль плазмидаар тодорхойлдог; лигацласан (нээлттэй цагираг) ДНХ 5–10 дахин муу ордог, том плазмид ордог чанар буурдаг.</p>" +
      "<p><b>Цэнхэр-цагаан сонголт:</b> MCS нь lacZα дотор байрладаг тул инсерт орвол α-комплементаци эвдэрч колони цагаан (X-Gal задрахгүй), өөр дээрээ битүүрсэн вектор цэнхэр болно. Цагаан/нийт харьцаа нь лигацийн чанарын шууд хэмжүүр.</p>" +
      "<p><b>Од (star) идэвх:</b> глицерин > 5 %, өндөр фермент, урт хугацаа, буруу pH-д EcoRI зэрэг фермент өөр дарааллыг таслана — давхар задлалын нөхцөлийг зааврын дагуу барина.</p>",
    safety: "Зөвхөн сургалтын, хоргүй (BSL-1) K-12 омог, антибиотик тэсвэрийн энгийн маркер ашиглана; генетик өөрчлөлттэй бичил биетний хаягдлыг автоклавдаж устгана. UV трансиллюминатортой ажиллахад нүүрний хамгаалалт, этидиум бромидын оронд аюулгүй будаг хэрэглэнэ. Халаагуур, автоклавын халуун гадаргуу, хурц үзүүртэй зүйлийн сав — лабораторийн ерөнхий дүрмийг мөрдөнө. Хориотой: тодорхойлогдоогүй омог, эмгэг төрүүлэгчтэй ажиллах.",
    steps: ["Инсерт ба хоёр хязгаарлагч ферментийг сонгож сайтын шалгалт хийнэ", "Моль харьцааг тооцоолж лигацийн урвал бэлтгэнэ", "Чадварлаг эсийг трансформацилж тавган дээр тарина", "Цэнхэр-цагаан колонийг тоолж үр ашгийг гаргана", "Харьцааны шүүрдэлтээр оновчтой утгыг тогтооно"],
    params: [
      { k: "ins", n: "Оруулах хэсэг (инсерт)", opts: Object.entries(INS).map(([k, v]) => [k, v.n]), v: "rep" },
      { k: "e5", n: "Эхний фермент (5′ тал)", opts: Object.entries(ENZ).map(([k, v]) => [k, `${v.n} — ${v.st}`]), v: "eco" },
      { k: "e3", n: "Хоёр дахь фермент (3′ тал)", opts: Object.entries(ENZ).map(([k, v]) => [k, `${v.n} — ${v.st}`]), v: "hin" },
      { k: "ratio", n: "Инсерт : вектор (моль)", min: 0.5, max: 12, step: 0.5, v: 3 },
      { k: "vng", n: "Вектор", u: "ng", min: 10, max: 200, step: 5, v: 50 },
      { k: "cip", n: "Векторыг CIP-ээр боловсруулах", bool: true, v: false },
      { k: "comp", n: "Чадварлаг эс", opts: Object.entries(COMP).map(([k, v]) => [k, v[0]]), v: "kit" },
      { k: "plate", n: "Тавган дээр тарьсан хувь", u: "%", min: 1, max: 100, step: 1, v: 10 },
    ],
    actions: [{ k: "check", n: "Сайт шалгах", pri: true, icon: "check" }, { k: "lig", n: "Лигаци бэлтгэх", icon: "drop" },
      { k: "tf", n: "Трансформаци", icon: "zap" }, { k: "cnt", n: "Колони тоолох", icon: "eye" }, { k: "scan", n: "Харьцааны шүүрдэлт", icon: "board" }, { k: "new", n: "Эхнээс", icon: "reset" }],
    chart: { x: "Инсерт : вектор моль харьцаа", y: "Колони (хүлээгдэх)", type: "line", logy: true, series: [{ n: "Цагаан (рекомбинант)", c: "#2563eb" }, { n: "Цэнхэр (суурь)", c: "#0891b2" }] },
    cols: ["Үе шат", "Вектор, ng", "Инсерт, ng", "I:V", "Цагаан", "Цэнхэр", "Реком., %", "CFU/мкг"],
    view: { pos: [0.6, 5.6, 9.2], target: [0.0, 1.2, -0.4] },
    reset() {
      seed = newSeed(); chk = null; lig = null; tf = null; scan = null;
      lliq.forEach((m) => (m.visible = false)); blk.scr?.set(["16 °C"]);
      X.clearRows(); X.result(null); X.plotClear(); drawMap(); drawColonies(); drawPanel();
    },
    onParam(k) { if (k === "ins" || k === "e5" || k === "e3") { chk = null; lig = null; tf = null; drawColonies(); } dirty = true; },
    onAction(k) {
      if (k === "check") doCheck();
      else if (k === "lig") doLig();
      else if (k === "tf") doTransform();
      else if (k === "cnt") doCount();
      else if (k === "scan") doScan();
      else if (k === "new") { seed = newSeed(); chk = null; lig = null; tf = null; scan = null; lliq.forEach((m) => (m.visible = false)); X.clearRows(); X.result(null); X.plotClear(); drawMap(); drawColonies(); drawPanel(); }
      dirty = true;
    },
    tick(dt) { if (dirty && g6(dt)) { dirty = false; drawMap(); drawPanel(); } },
    read() {
      const inn = ins(), V = clamp(pn("vng"), 1, 500), r = clamp(pn("ratio"), 0.2, 12), vp = pmolOf(V, VEC.len);
      return [["Вектор", nf(V, 0), "ng"], ["Инсерт", nf(vp * r * 660 * inn.len / 1000, 0), "ng"], ["I:V", nf(r, 1) + " : 1"],
        ["Плазмид", grp(VEC.len + inn.len), "н.х."], ["Цагаан", tf ? tf.white : "—"], ["Цэнхэр", tf ? tf.blue : "—"], ["Үр ашиг", tf ? sci(tf.eff, 1) : "—", "CFU/мкг"]];
    },
    busy: () => false,
    snap: () => ({ seed, chk: chk ? chk.ok : null, r: lig ? lig.r : null, w: tf ? tf.white : null, b: tf ? tf.blue : null, e: tf ? tf.eff : null }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = (+s.seed >>> 0) || seed;
      chk = s.chk == null ? null : compat();
      lig = s.r == null ? null : ligOf(sNum(s.r, 0.2, 12, 3));
      tf = s.w == null ? null : { white: sInt(s.w, 0, 1e6, 0), blue: sInt(s.b, 0, 1e6, 0), eff: sNum(s.e, 0, 1e12, 0), pl: clamp(pn("plate"), 1, 100) / 100, E: COMP[pickKey(COMP, P.comp, "kit")][1] };
      lliq.forEach((m, i) => (m.visible = !!lig && i < 3));
      drawMap(); drawColonies(); drawPanel();
    },
    dispose() { },
  };
  return I;
};

/* ======================= na — нуклейн хүчлийн тоон шинжилгээ, цэвэршил, RIN ======================= */
M.na = (X) => {
  const P = X.p;
  // factor — A260 = 1 нэгжид ногдох концентрац (ng/мкл); r280 — цэвэр дээжийн зорилтот A260/A280
  const SM = {
    gdna: { n: "Геномын ДНХ (хоёр судалт)", f: 50, r280: 1.8, rna: false },
    plas: { n: "Плазмид ДНХ (цэвэршүүлсэн)", f: 50, r280: 1.85, rna: false },
    trna: { n: "Нийт РНХ", f: 40, r280: 2.0, rna: true },
    oligo: { n: "Олигонуклеотид (нэг судалт)", f: 33, r280: 1.75, rna: false },
  };
  const DIL = { d1: ["Шингэлээгүй (1:1)", 1], d5: ["1:5", 5], d10: ["1:10", 10], d50: ["1:50", 50] };
  const DF = { prot: 4, chao: 6, phen: 2, deg: 10, turb: 0.01, vol: 50 };
  const pn = (k) => { const v = +P[k]; return Number.isFinite(v) ? v : DF[k]; };
  const sm = () => SM[pickKey(SM, P.sm, "gdna")], dil = () => DIL[pickKey(DIL, P.dil, "d1")][1];
  let seed = 1, trueC = 600, blanked = false, meas = null, rinR = null, animT = 0, dirty = true, loss = 1;
  const g6 = gate(6);

  /* ---- спектрийн загвар (220–320 нм) ---- */
  const shNA = (l) => Math.exp(-(((l - 258) / 28) ** 2)) + 0.5 * Math.exp(-(((l - 210) / 16) ** 2));
  const shP = (l) => Math.exp(-(((l - 278) / 11) ** 2)) + 7 * Math.exp(-(((l - 200) / 18) ** 2));
  const shG = (l) => Math.exp(-(((l - 230) / 13) ** 2));
  const shF = (l) => Math.exp(-(((l - 270) / 19) ** 2)) + 0.8 * Math.exp(-(((l - 228) / 14) ** 2));
  const NA260 = shNA(260), P280 = shP(280);
  function comp() {
    const S = sm(), d = dil();
    const A0 = trueC * loss / (S.f * Math.max(1, d));          // цэвэр нуклейн хүчлийн A260
    return { S, d, A0, kp: A0 * clamp(pn("prot"), 0, 40) / 100 * 1.5, kg: A0 * clamp(pn("chao"), 0, 40) / 100 * 2.2,
      kf: A0 * clamp(pn("phen"), 0, 20) / 100 * 3.0, kt: clamp(pn("turb"), 0, 0.2) };
  }
  function absAt(l, C, r) {
    const a = C.A0 * shNA(l) / NA260 + C.kp * shP(l) / P280 + C.kg * shG(l) + C.kf * shF(l) + C.kt * (320 / l) ** 4;
    return Math.max(0, a + (r ? 0.004 * r.g() : 0));
  }
  function measure() {
    if (!blanked) { X.note("Эхлээд хоосон (blank) уншилт хий", true); return; }
    const C = comp(), r = rng(seed ^ Math.round((pn("prot") + pn("chao") * 3 + pn("phen") * 7 + pn("turb") * 100) * 10) ^ 0x61);
    const sp = []; for (let l = 220; l <= 320; l += 1) sp.push([l, absAt(l, C, r)]);
    const at = (l) => sp[clamp(Math.round(l) - 220, 0, sp.length - 1)][1];
    const A230 = at(230), A260 = at(260), A280 = at(280), A320 = at(320);
    const conc = Math.max(0, (A260 - A320)) * C.S.f * C.d;
    const yld = conc * clamp(pn("vol"), 1, 500) / 1000;
    meas = { sp, A230, A260, A280, A320, r28: A280 - A320 > 1e-4 ? (A260 - A320) / (A280 - A320) : 0,
      r23: A230 - A320 > 1e-4 ? (A260 - A320) / (A230 - A320) : 0, conc, yld, d: C.d, f: C.S.f, trueC: trueC * loss, S: C.S };
    animT = 1.0;
    X.row([C.S.n.split(" (")[0], nf(A260, 3), nf(A280, 3), nf(A230, 3), nf(meas.r28, 2), nf(meas.r23, 2), nf(conc, 0), nf(yld, 2)]);
    X.step(1); setChart(); drawPanel(); verdict();
  }
  function verdict() {
    if (!meas) return;
    const S = meas.S, lo28 = S.rna ? 1.95 : 1.7, hi28 = S.rna ? 2.2 : 1.95;
    const ok28 = meas.r28 >= lo28 && meas.r28 <= hi28, ok23 = meas.r23 >= 2.0 && meas.r23 <= 2.35;
    const err = meas.trueC > 0 ? (meas.conc - meas.trueC) / meas.trueC * 100 : 0;
    const cause = [];
    if (meas.r28 < lo28) cause.push("A260/A280 бага — уураг эсвэл фенолын үлдэгдэл (280 нм-т шингээлт)");
    if (meas.r28 > hi28) cause.push("A260/A280 өндөр — хэт шингэрүүлсэн эсвэл буферийн нөлөө (A260 < 0.1 бол харьцаа тогтворгүй)");
    if (meas.r23 < 2.0) cause.push("A260/A230 бага — гуанидин/давс, фенол, нүүрс ус (230 нм-т шингээлт)");
    if (meas.A320 > 0.02) cause.push(`A320 = ${nf(meas.A320, 3)} — бөөмс/тунадас, суурь засвар шаардлагатай`);
    if (meas.A260 < 0.1) cause.push("A260 < 0.1 — тоон хэмжилтийн шугаман мужаас гадна, шингэрэлтийг багасга");
    X.result(`<b>Хэмжилт (${S.n}):</b> A260 = ${nf(meas.A260, 3)}, A280 = ${nf(meas.A280, 3)}, A230 = ${nf(meas.A230, 3)}, A320 = ${nf(meas.A320, 3)}. ` +
      `C = (A260 − A320)·${S.f}·${meas.d} = <b>${nf(meas.conc, 0)} ng/мкл</b>, гарц ${nf(meas.yld, 2)} мкг (${nf(clamp(pn("vol"), 1, 500), 0)} мкл). ` +
      `A260/A280 = <b>${nf(meas.r28, 2)}</b> (зорилт ${nf(lo28, 2)}–${nf(hi28, 2)}), A260/A230 = <b>${nf(meas.r23, 2)}</b> (зорилт 2.0–2.2). ` +
      `Жинхэнэ агууламжаас ${err >= 0 ? "+" : ""}${nf(err, 1)} % зөрүүтэй.` +
      (cause.length ? `<br><b>Шалтгаан:</b>` + cause.map((c) => `<br>• ${c}`).join("") : "") +
      `<br><b>Дүгнэлт:</b> ${ok28 && ok23 ? "цэвэршил хангалттай — дараагийн шатанд (PCR, дараалал тогтоох, клончлол) тохиромжтой." : "цэвэршил хүрэлцэхгүй — давсгүйжүүлэх, дахин тунадасжуулах эсвэл баганаар цэвэршүүлэх шаардлагатай (ISO 20395 — тоон аргын гүйцэтгэлийг үнэлэх)."}`);
  }
  function doRin() {
    const S = sm();
    if (!S.rna) { X.note("RIN зөвхөн РНХ дээжид — дээжийн төрлийг «Нийт РНХ» болго", true); rinR = null; drawPanel(); return; }
    const d = clamp(pn("deg"), 0, 100) / 100, r = rng(seed ^ 0x9a ^ Math.round(d * 100));
    const ratio = clamp(2.1 * (1 - d) ** 1.6 + 0.04 * r.g(), 0, 2.6);
    const rin = clamp(10 - 8.5 * d ** 0.9 + 0.2 * r.g(), 1, 10);
    rinR = { ratio, rin, d };
    X.row(["RIN шинжилгээ", "—", "—", "—", nf(ratio, 2), nf(rin, 1), "—", "—"]);
    X.step(3); drawPanel();
    X.result(`<b>РНХ-ийн бүрэн бүтэн байдал:</b> 28S/18S = <b>${nf(ratio, 2)}</b>, RIN = <b>${nf(rin, 1)}</b> / 10 (Schroeder нарын алгоритм, 1 = бүрэн задарсан, 10 = бүтэн). ` +
      `${rin >= 8 ? "RIN ≥ 8 — RNA-seq, qPCR зэрэг нарийн шинжилгээнд тохиромжтой." : rin >= 6 ? "RIN 6–8 — qPCR-т болох боловч богино ампликон сонгоно." : "RIN < 6 — задралтай: дээж авалт, хөлдөөлт, РНХаза-гүй нөхцөлийг хянана."} ` +
      `Задралд ердийн шалтгаан: РНХаза бохирдол, олон удаагийн хөлдөөлт-гэсгээлт, удаан хадгалалт.`);
  }
  function doClean() {
    const before = { p: clamp(pn("prot"), 0, 40), c: clamp(pn("chao"), 0, 40), f: clamp(pn("phen"), 0, 20) };
    X.setParam("prot", +(before.p * 0.5).toFixed(1)); X.setParam("chao", +(before.c * 0.2).toFixed(1));
    X.setParam("phen", +(before.f * 0.15).toFixed(1)); X.setParam("turb", 0.005);
    loss *= 0.85; meas = null;
    X.step(2); setChart(); drawPanel();
    X.result(`<b>Давсгүйжүүлэх / дахин тунадасжуулалт:</b> этанол-натрийн ацетатаар тунадасжуулж, 70 % этанолоор угаалаа. Давс ба фенол 80–85 %, уураг 50 % буурсан боловч материалын <b>15 % алдагдсан</b> (одоогийн нийт сэргээлт ${nf(loss * 100, 0)} %). Дахин хэмжиж A260/A230-ыг шалгана.`);
  }
  function setChart() {
    X.chartCfg({ x: "Долгионы урт, нм", y: "Шингээлт A (1 см)", type: "line", xr: [220, 320],
      series: [{ n: "Дээж", c: "#2563eb" }, { n: "A320 засварласан", c: "#16a34a" }],
      lines: [{ x: 230, n: "230", c: "#f59e0b" }, { x: 260, n: "260", c: "#22c55e" }, { x: 280, n: "280", c: "#e11d48" }] });
    if (!meas) { X.plotClear(); return; }
    X.plotSet(0, meas.sp);
    X.plotSet(1, meas.sp.map((p) => [p[0], Math.max(0, p[1] - meas.A320)]));
  }

  /* ---- 3D: бичил эзлэхүүний спектрофотометр, вортекс, хуруу шил ---- */
  const dev = X.device({ w: 2.8, h: 1.5, d: 2.2, color: "#eef2f7", label: "Бичил эзлэхүүний спектрофотометр", labelY: -0.52,
    screen: { w: 1.7, h: 0.5, y: 0.3, bg: "#0b1220", fg: "#7dffb2", init: ["A260 —"] } });
  X.add(dev.g, -1.6, 0.75, -1.2);
  const ped = X.cyl(0.14, 0.16, 0.1, "#cbd5e1", { m: 0.9, r: 0.2 }); ped.position.set(0, 0.74, 0.45); dev.g.add(ped);
  const arm = new T.Group(); arm.position.set(0, 0.78, -0.2); dev.g.add(arm);
  const armB = X.rbox(1.1, 0.3, 0.9, 0.07, "#cbd5e1", { r: 0.4 }); armB.position.set(0, 0.16, 0.5); arm.add(armB);
  const beam = X.cyl(0.035, 0.035, 0.26, "#a5f3fc", { e: "#67e8f9", ei: 2.2, op: 0.8 }); beam.position.set(0, 0.84, 0.45); beam.visible = false; dev.g.add(beam);
  const drop = X.sphere(0.07, "#bfdbfe", { op: 0.8 }); drop.scale.y = 0.6; drop.position.set(0, 0.86, 0.45); drop.visible = false; dev.g.add(drop);
  X.tag(dev.g, "Бичил эзлэхүүний спектрофотометр (1 мкл дээж, 0.2–1 мм зам)");
  const rack = X.rack(6, { gap: 0.46 }); X.add(rack.g, 2.2, 0, -0.9); X.tag(rack.g, "1.5 мл хуруу шил: дээж, элюци, буфер");
  rack.slots.forEach((s, i) => { const tb = X.cyl(0.14, 0.09, 0.62, X.glass()); tb.renderOrder = 2; tb.position.set(s[0], 0.18, s[2]); rack.g.add(tb);
    const lq = X.cyl(0.11, 0.07, 0.2, X.mat(["#bfdbfe", "#c7d2fe", "#fde68a", "#bbf7d0", "#e2e8f0", "#fecaca"][i % 6], { op: 0.85, r: 0.1 })); lq.position.set(s[0], 0.2, s[2]); rack.g.add(lq); });
  const vor = new T.Group(); X.add(vor, 4.2, 0.4, -0.6);
  vor.add(X.rbox(1.2, 0.8, 1.2, 0.08, "#475569", { r: 0.5 }));
  const vcup = X.cyl(0.26, 0.22, 0.2, "#1f2937"); vcup.position.y = 0.4; vor.add(vcup);
  X.tag(vor, "Вортекс холигч");
  const pip = pipette(X, "#f59e0b"); X.add(pip, -3.6, 0.22, 0.6); pip.rotation.z = Math.PI / 2;
  const pnl = panel(X, 4.4, 2.6, 1.1, { px: 1000 }); X.add(pnl.g, 0.4, 0, -3.2);

  function drawPanel() {
    const C = comp(), S = C.S;
    pnl.scr.set((c, W, H) => {
      head(c, W, "СПЕКТР БА ЦЭВЭРШИЛ", blanked ? "хоосон уншсан" : "хоосон уншаагүй", { H, rc: blanked ? "#22c55e" : "#ef4444" });
      const bx = 60, by = 70, bw = W * 0.52, bh = H - 130;
      frame(c, [bx, by, bw, bh], { x: "λ, нм (220–320)", y: "A" });
      const ymax = Math.max(0.3, (meas ? Math.max(...meas.sp.map((p) => p[1])) : C.A0 * 1.2) * 1.15);
      [230, 260, 280, 320].forEach((l) => {
        const x = bx + (l - 220) / 100 * bw;
        c.strokeStyle = l === 260 ? "#22c55e" : l === 280 ? "#e11d48" : l === 230 ? "#f59e0b" : "#64748b";
        c.lineWidth = 1.6; c.setLineDash([5, 5]); c.beginPath(); c.moveTo(x, by); c.lineTo(x, by + bh); c.stroke(); c.setLineDash([]);
        txt(c, String(l), x, by + bh + 16, { f: F(13, 700), c: "#64748b", a: "center" });
      });
      if (meas) {
        curve(c, meas.sp, [bx, by, bw, bh], [220, 320], [0, ymax], { c: "#38bdf8", w: 3 });
        curve(c, meas.sp.map((p) => [p[0], Math.max(0, p[1] - meas.A320)]), [bx, by, bw, bh], [220, 320], [0, ymax], { c: "#22c55e", w: 2 });
      } else {
        const prev = []; for (let l = 220; l <= 320; l += 2) prev.push([l, absAt(l, C, null)]);
        curve(c, prev, [bx, by, bw, bh], [220, 320], [0, ymax], { c: "#334155", w: 2 });
        txt(c, "хэмжээгүй (урьдчилсан загвар)", bx + 12, by + 16, { f: F(13, 600), c: "#475569" });
      }
      txt(c, nf(ymax, 2), bx - 8, by + 6, { f: F(13), c: "#64748b", a: "right" });
      const rx = bx + bw + 28, rw = W - rx - 20;
      const rows = meas ? [["A260", nf(meas.A260, 3)], ["A280", nf(meas.A280, 3)], ["A230", nf(meas.A230, 3)], ["A320 (суурь)", nf(meas.A320, 3)],
        ["A260/A280", nf(meas.r28, 2)], ["A260/A230", nf(meas.r23, 2)], ["Концентрац", `${nf(meas.conc, 0)} ng/мкл`], ["Гарц", `${nf(meas.yld, 2)} мкг`]]
        : [["Дээж", S.n.split(" (")[0]], ["Хүчин зүйл", `${S.f} ng/мкл`], ["Шингэрэлт", `1:${C.d}`], ["Уураг", `${nf(clamp(pn("prot"), 0, 40), 1)} %`],
          ["Гуанидин/давс", `${nf(clamp(pn("chao"), 0, 40), 1)} %`], ["Фенол", `${nf(clamp(pn("phen"), 0, 20), 1)} %`], ["Сэргээлт", `${nf(loss * 100, 0)} %`], ["Эзлэхүүн", `${nf(clamp(pn("vol"), 1, 500), 0)} мкл`]];
      rows.forEach((q, i) => kv(c, q[0], q[1], rx, 78 + i * 26, rw, { kf: F(15, 600) }));
      let y = 78 + rows.length * 26 + 16;
      if (rinR) {
        txt(c, "РНХ-ИЙН БҮРЭН БҮТЭН БАЙДАЛ", rx, y, { f: F(15, 800), c: "#e2e8f0" }); y += 24;
        kv(c, "28S/18S", nf(rinR.ratio, 2), rx, y, rw); y += 24; kv(c, "RIN", nf(rinR.rin, 1) + " / 10", rx, y, rw); y += 26;
        // электрофореграмм: 18S ба 28S оргил + задралын суурь
        const ex = rx, ey = y, ew = rw, eh = Math.max(40, H - y - 26);
        c.strokeStyle = "#334155"; c.lineWidth = 2; c.strokeRect(ex, ey, ew, eh);
        const pts = [];
        for (let i = 0; i <= 100; i++) {
          const t = i / 100;
          const v = 0.12 + 0.7 * (1 - rinR.d) * Math.exp(-(((t - 0.42) / 0.035) ** 2)) + 0.7 * (1 - rinR.d) ** 1.6 * Math.exp(-(((t - 0.68) / 0.04) ** 2)) + rinR.d * 0.5 * Math.exp(-(((t - 0.18) / 0.16) ** 2));
          pts.push([t, v]);
        }
        curve(c, pts, [ex, ey, ew, eh], [0, 1], [0, 1.0], { c: "#a855f7", w: 2 });
        txt(c, "18S", ex + ew * 0.42, ey + eh - 10, { f: F(12, 700), c: "#94a3b8", a: "center" });
        txt(c, "28S", ex + ew * 0.68, ey + eh - 10, { f: F(12, 700), c: "#94a3b8", a: "center" });
      }
    });
    dev.scr?.set(meas ? [`A260 ${nf(meas.A260, 3)}`, `${nf(meas.conc, 0)} ng/мкл`] : [blanked ? "Хоосон OK" : "Blank хэрэгтэй"]);
  }

  const I = {
    title: "Нуклейн хүчлийн тоон шинжилгээ: спектр, A260/280, A260/230 ба RIN",
    goal: "220–320 нм-ийн шингээлтийн спектрээс <b>концентрац (C = (A260 − A320)·хүчин зүйл·шингэрэлт)</b> ба <b>гарцыг</b> тооцоолох; <b>A260/A280, A260/A230</b> харьцаагаар уураг, фенол, гуанидин/давсны үлдэгдлийг илрүүлж цэвэршүүлэх шийдвэр гаргах; РНХ дээжид <b>28S/18S ба RIN</b>-ээр бүрэн бүтэн байдлыг үнэлэх.",
    kit: ["Бичил эзлэхүүний спектрофотометр (1 мкл)", "Цэвэршүүлэх багана, тунадасжуулах урвалж", "1.5 мл хуруу шил, вортекс, центрифуг", "Автомат капилляр электрофорез (RIN)", "РНХаза-гүй ус, элюцийн буфер", "Калибровкын лавлах дээж"],
    theory: "<p><b>Бээрийн хууль:</b> A = ε·c·l. Практикт лавлах хүчин зүйл ашиглана: A260 = 1 нь хоёр судалт ДНХ-д 50 ng/мкл, РНХ-д 40, нэг судалт олигод 33 ng/мкл (1 см зам).</p>" +
      "<p><b>Суурь засвар:</b> C = (A260 − A320)·f·шингэрэлт. A320 нь нуклейн хүчил шингээдэггүй муж тул бөөмс, тунадас, хөөснөөс үүдэх сарнилыг илэрхийлнэ. Рэлейгийн сарнил λ⁻⁴-ээр хамаарах тул тогтмол A320-г хасахад засвар бага зэрэг дутуу хийгддэг.</p>" +
      "<p><b>Цэвэршлийн харьцаа:</b> A260/A280 ≈ 1.8 (ДНХ), 2.0 (РНХ) — буурвал уураг (280 нм, ароматик амин хүчил) эсвэл фенол. A260/A230 = 2.0–2.2 — буурвал гуанидин, фенол, нүүрс ус, EDTA (230 нм). A260 < 0.1 үед харьцаа статистикийн хувьд тогтворгүй болно.</p>" +
      "<p><b>RIN (RNA Integrity Number):</b> капилляр электрофорезын бүх ул мөрөөс (28S, 18S оргил, задралын бүс) 1–10 оноо тооцдог (Schroeder нар, 2006). 28S/18S ≈ 2.0 ба RIN ≥ 8 бол бүтэн; RIN < 6 бол задралтай.</p>" +
      "<p><b>Арга зүйн баталгаажуулалт:</b> шугаман муж, илрүүлэх хязгаар, давтагдах чанарыг <b>ISO 20395:2019</b>-ийн дагуу үнэлнэ; спектрийн арга нь нийт нуклейн хүчлийг (ДНХ+РНХ) хэмждэг тул сонгомол шаардлагатай үед флуорометрийн аргатай харьцуулна.</p>",
    safety: "Фенол-хлороформ агуулсан урвалжийг зөвхөн сорох шүүгээнд, бээлий, нүдний хамгаалалттай ашиглана; арьсанд хүрвэл их хэмжээний усаар угаана. Гуанидин тиоцианат нь хлоринтай нийлбэл хортой хий ялгаруулах тул цайруулагчтай хольж хаяхыг хориглоно. Этидиум бромидын оронд аюулгүй будаг, UV-д нүүрний бамбай хэрэглэнэ. РНХ-тэй ажиллахад РНХаза-гүй хэрэгсэл, бээлийг тогтмол солино.",
    steps: ["Дээжийн төрөл, шингэрэлт, эзлэхүүнийг тогтооно", "Буферээр хоосон (blank) уншилт хийнэ", "Дээжийг хэмжиж спектр, харьцаануудыг тооцно", "Шаардлагатай бол давсгүйжүүлж дахин хэмжинэ", "РНХ дээжид RIN-ийг тодорхойлж дүгнэнэ"],
    params: [
      { k: "sm", n: "Дээжийн төрөл", opts: Object.entries(SM).map(([k, v]) => [k, v.n]), v: "gdna" },
      { k: "prot", n: "Уургийн үлдэгдэл", u: "%", min: 0, max: 40, step: 0.5, v: 4 },
      { k: "chao", n: "Гуанидин/давсны үлдэгдэл", u: "%", min: 0, max: 40, step: 0.5, v: 6 },
      { k: "phen", n: "Фенолын үлдэгдэл", u: "%", min: 0, max: 20, step: 0.5, v: 2 },
      { k: "turb", n: "Бөөмс, тунадас (A320)", min: 0, max: 0.2, step: 0.005, v: 0.01 },
      { k: "deg", n: "РНХ-ийн задрал", u: "%", min: 0, max: 100, step: 5, v: 10 },
      { k: "dil", n: "Шингэрэлт", opts: Object.entries(DIL).map(([k, v]) => [k, v[0]]), v: "d1" },
      { k: "vol", n: "Элюцийн эзлэхүүн", u: "мкл", min: 10, max: 200, step: 5, v: 50 },
    ],
    actions: [{ k: "blank", n: "Хоосон (blank)", icon: "drop" }, { k: "meas", n: "Дээж хэмжих", pri: true, icon: "zap" },
      { k: "clean", n: "Давсгүйжүүлэх", icon: "shuffle" }, { k: "rin", n: "RIN шинжилгээ", icon: "board" }, { k: "new", n: "Эхнээс", icon: "reset" }],
    chart: { x: "Долгионы урт, нм", y: "Шингээлт A (1 см)", type: "line", xr: [220, 320], series: [{ n: "Дээж", c: "#2563eb" }, { n: "A320 засварласан", c: "#16a34a" }] },
    cols: ["Дээж", "A260", "A280", "A230", "260/280", "260/230", "C, ng/мкл", "Гарц, мкг"],
    view: { pos: [0.6, 5.2, 8.6], target: [0.0, 1.1, -0.8] },
    reset() {
      seed = newSeed(); const r = rng(seed);
      trueC = Math.round(r.u(180, 1100)); loss = 1; blanked = false; meas = null; rinR = null; animT = 0;
      beam.visible = false; drop.visible = false; arm.rotation.x = 0;
      X.clearRows(); X.result(null); X.plotClear(); drawPanel();
    },
    onParam() { meas = null; dirty = true; },
    onAction(k) {
      if (k === "blank") { blanked = true; meas = null; drop.visible = true; animT = 0.8; X.step(0); X.note("Хоосон уншилт: буферийн суурь тэглэгдлээ"); drawPanel(); }
      else if (k === "meas") measure();
      else if (k === "clean") doClean();
      else if (k === "rin") doRin();
      else if (k === "new") { seed = newSeed(); const r = rng(seed); trueC = Math.round(r.u(180, 1100)); loss = 1; blanked = false; meas = null; rinR = null; X.clearRows(); X.result(null); X.plotClear(); drawPanel(); }
      dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (animT > 0) {
        animT = Math.max(0, animT - dt);
        const ph = 1 - animT;                      // гар доошоо → туяа → дээшээ
        arm.rotation.x = -clamp(ph * 3, 0, 1) * 0.5;
        beam.visible = ph > 0.3 && ph < 0.8;
        if (animT === 0) { arm.rotation.x = 0; beam.visible = false; }
      }
      vcup.rotation.y += dt * 2;
      if (dirty && g6(dt)) { dirty = false; drawPanel(); }
    },
    read() {
      const C = comp();
      return [["Дээж", C.S.n.split(" (")[0]], ["Шингэрэлт", "1:" + C.d], ["A260", meas ? nf(meas.A260, 3) : "—"],
        ["A260/A280", meas ? nf(meas.r28, 2) : "—"], ["A260/A230", meas ? nf(meas.r23, 2) : "—"],
        ["Концентрац", meas ? nf(meas.conc, 0) : "—", "ng/мкл"], ["RIN", rinR ? nf(rinR.rin, 1) : "—"]];
    },
    busy: () => animT > 0,
    snap: () => ({ seed, trueC, loss, blanked, m: !!meas, rin: rinR ? rinR.d : null }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = (+s.seed >>> 0) || seed;
      trueC = sNum(s.trueC, 1, 5000, 600); loss = sNum(s.loss, 0.05, 1, 1); blanked = !!s.blanked;
      if (s.m && blanked) { const C = comp(), r = rng(seed ^ 0x61), sp = []; for (let l = 220; l <= 320; l += 1) sp.push([l, absAt(l, C, r)]);
        const at = (l) => sp[clamp(Math.round(l) - 220, 0, sp.length - 1)][1];
        const A230 = at(230), A260 = at(260), A280 = at(280), A320 = at(320), conc = Math.max(0, A260 - A320) * C.S.f * C.d;
        meas = { sp, A230, A260, A280, A320, r28: A280 - A320 > 1e-4 ? (A260 - A320) / (A280 - A320) : 0, r23: A230 - A320 > 1e-4 ? (A260 - A320) / (A230 - A320) : 0,
          conc, yld: conc * clamp(pn("vol"), 1, 500) / 1000, d: C.d, f: C.S.f, trueC: trueC * loss, S: C.S }; }
      else meas = null;
      rinR = s.rin == null ? null : (() => { const d = sNum(s.rin, 0, 1, 0.1), r = rng(seed ^ 0x9a); return { d, ratio: clamp(2.1 * (1 - d) ** 1.6, 0, 2.6), rin: clamp(10 - 8.5 * d ** 0.9, 1, 10) }; })();
      setChart(); drawPanel();
    },
    dispose() { },
  };
  return I;
};

/* ======================= ferm — Монодын кинетик: batch, fed-batch, Людекинг–Пирет ======================= */
M.ferm = (X) => {
  const P = X.p;
  // үйлдвэрлэлийн систем: µmax (1/ц), Ks (г/л), Yxs, m_s (г/г·ц), α, β (Людекинг–Пирет), Ki — субстратын дарангуйлал
  const SYS = {
    yeast: { n: "Мөөгөнцөр / этанол (Saccharomyces cerevisiae)", mu: 0.45, Ks: 0.18, Y: 0.48, ms: 0.025, al: 0.12, be: 0.07, Ki: 160, pn: "Этанол", c: "#f59e0b" },
    lac: { n: "Сүүн хүчлийн нян / сүүн хүчил", mu: 0.55, Ks: 0.35, Y: 0.42, ms: 0.04, al: 1.6, be: 0.25, Ki: 220, pn: "Сүүн хүчил", c: "#38bdf8" },
    ecoli: { n: "E. coli K-12 / рекомбинант уураг (сургалтын)", mu: 0.62, Ks: 0.08, Y: 0.5, ms: 0.03, al: 0.05, be: 0.02, Ki: 300, pn: "Зорилтот уураг", c: "#22c55e" },
    pen: { n: "Мөөг / хоёрдогч метаболит", mu: 0.12, Ks: 0.6, Y: 0.35, ms: 0.02, al: 0.0, be: 0.06, Ki: 90, pn: "Метаболит", c: "#a855f7" },
  };
  const OPM = { batch: "Batch (нэг удаагийн)", cfed: "Fed-batch — тогтмол тэжээл F", efed: "Fed-batch — экспоненциал тэжээл (µ_set)" };
  const DF = { S0: 25, X0: 0.15, Sf: 400, F: 0.08, muset: 0.15, V0: 2.0, Vmax: 4.0, speed: 2 };
  const pn = (k) => { const v = +P[k]; return Number.isFinite(v) ? v : DF[k]; };
  const sys = () => SYS[pickKey(SYS, P.sys, "yeast")];
  const opm = () => pickKey(OPM, P.op, "batch");
  const TEND = 48;
  let seed = 1, t = 0, St = { X: 0.15, S: 25, Pp: 0, V: 2 }, run = false, acc = 0, hist = [], smp = [], dirty = true, feedOn = false, fit = null;
  const g6 = gate(6);

  /* ---- загвар ---- */
  function rates(s) {
    const K = sys();
    const mu = K.mu * s.S / (K.Ks + s.S + (s.S * s.S) / K.Ki);   // Хальданы (субстратын дарангуйлалтай) хэлбэр
    const inh = clamp(1 - s.Pp / (K.pn === "Этанол" ? 95 : 160), 0, 1);  // бүтээгдэхүүний дарангуйлал
    return { mu: Math.max(0, mu * inh), K };
  }
  function feedRate(s) {
    const o = opm(), K = sys();
    if (o === "batch" || !feedOn) return 0;
    if (o === "cfed") return clamp(pn("F"), 0, 1.5);
    const mus = clamp(pn("muset"), 0.01, 0.6), Sf = Math.max(1, pn("Sf"));
    return clamp(mus * s.X * s.V / (K.Y * Sf), 0, 2);             // экспоненциал тэжээл: F = µ_set·X·V/(Y·S_f)
  }
  function deriv(s) {
    const { mu, K } = rates(s), Fr = feedRate(s), D = s.V > 1e-6 ? Fr / s.V : 0;
    const dX = (mu - D) * s.X;
    const dS = -(mu / K.Y + K.ms) * s.X + D * (Math.max(1, pn("Sf")) - s.S);
    const dP = (K.al * mu + K.be) * s.X - D * s.Pp;
    return { dX, dS, dP, dV: Fr, mu, F: Fr };
  }
  function step(dh) {
    const n = 6, sub = dh / n;
    for (let i = 0; i < n; i++) {
      const d = deriv(St);
      St.X = Math.max(0, St.X + d.dX * sub);
      St.S = Math.max(0, St.S + d.dS * sub);
      St.Pp = Math.max(0, St.Pp + d.dP * sub);
      St.V = clamp(St.V + d.dV * sub, 0.1, Math.max(0.2, pn("Vmax")));
      if (St.V >= pn("Vmax") - 1e-9) feedOn = false;
      if (!Number.isFinite(St.X) || !Number.isFinite(St.S)) { St.X = 0.15; St.S = 1; St.Pp = 0; run = false; break; }
    }
    t += dh;
    if (hist.length < 700) hist.push([t, St.X, St.S, St.Pp, St.V]);
    dirty = true;
  }

  /* ---- 3D ---- */
  const tk = tank(X, { r: 0.95, h: 3.0, level: 0.45, color: "#e6d4a3", imp: [0.5, 1.4] });
  X.add(tk.g, -1.2, 0, -0.8); tk.setType("rush"); X.tag(tk.g, "5 л лабораторийн биореактор (хутгуур, цацагч, мэдрэгч)");
  const fb = X.bottle({ r: 0.42, h: 1.5, color: "#c2a06a", label: "Тэжээл" }); X.add(fb, 2.9, 0, -1.6); X.tag(fb, "Тэжээлийн уусмал (концентраци S_f)");
  const pump = new T.Group(); X.add(pump, 1.9, 0.35, -0.5);
  pump.add(X.rbox(0.9, 0.7, 0.7, 0.06, "#1f2937", { r: 0.5 }));
  const prot = X.cyl(0.26, 0.26, 0.12, "#f59e0b", { m: 0.4 }); prot.rotation.x = Math.PI / 2; prot.position.set(0, 0.05, 0.36); pump.add(prot);
  X.tag(pump, "Перистальтик насос — тэжээлийн хурд F");
  hose(X, [2.9, 1.5, -1.6], [1.9, 0.7, -0.5], 0.035, "#94a3b8");
  hose(X, [1.9, 0.7, -0.2], [-1.2, 3.05, -0.8], 0.035, "#94a3b8");
  const pnl = panel(X, 4.2, 2.6, 1.1, { px: 1000 }); X.add(pnl.g, 1.6, 0, -3.0, -0.25);
  const vials = X.rack(6, { gap: 0.44 }); X.add(vials.g, -3.4, 0, 1.2); X.tag(vials.g, "Дээжийн хуруу шил (OD, HPLC-д)");
  const vLiq = vials.slots.map((s, i) => { const m = X.cyl(0.12, 0.08, 0.26, X.mat("#e8d4a0", { op: 0.85, r: 0.15 })); m.position.set(s[0], 0.12, s[2]); m.visible = false; vials.g.add(m); return m; });

  function draw3D() {
    const K = sys(), Vm = Math.max(0.2, pn("Vmax"));
    tk.ves.setLevel(clamp(0.18 + 0.55 * (St.V / Vm), 0.05, 0.92));
    const dens = clamp(St.X / 22, 0, 1);
    tk.broth(mix("#f3e3b8", K.c, dens * 0.85), clamp(0.35 + dens * 0.5, 0.3, 0.92));
    tk.bub.set(run ? 0.55 : 0.12);
    prot.rotation.z += 0;
  }
  function drawPanel() {
    const K = sys(), { mu } = rates(St), Fr = feedRate(St);
    pnl.scr.set((c, W, H) => {
      head(c, W, "ФЕРМЕНТАЦИЙН ХЯНАЛТ", `${nf(t, 1)} / ${TEND} ц · ${run ? "ажиллаж байна" : "зогссон"}`, { H, rc: run ? "#22c55e" : "#94a3b8" });
      const bx = 56, by = 66, bw = W * 0.54, bh = H - 126;
      frame(c, [bx, by, bw, bh], { x: "Хугацаа, ц", y: "г/л" });
      const ymax = Math.max(5, Math.max(pn("S0"), ...hist.map((h) => Math.max(h[1], h[2], h[3]))) * 1.1);
      [[1, "#22c55e"], [2, "#f59e0b"], [3, "#a855f7"]].forEach(([k, col]) => curve(c, hist.map((h) => [h[0], h[k]]), [bx, by, bw, bh], [0, TEND], [0, ymax], { c: col, w: 2.5 }));
      txt(c, nf(ymax, 0), bx - 8, by + 8, { f: F(13), c: "#64748b", a: "right" });
      [["Биомасс X", "#22c55e"], ["Субстрат S", "#f59e0b"], [K.pn + " P", "#a855f7"]].forEach((q, i) => {
        c.fillStyle = q[1]; c.fillRect(bx + 10 + i * 118, by + 8, 12, 12);
        txt(c, q[0], bx + 26 + i * 118, by + 14, { f: F(12, 700), c: "#cbd5e1" });
      });
      const rx = bx + bw + 26, rw = W - rx - 20;
      const rows = [["Горим", OPM[opm()].split(" —")[0]], ["Биомасс X", `${nf(St.X, 2)} г/л`], ["Субстрат S", `${nf(St.S, 2)} г/л`],
        [K.pn, `${nf(St.Pp, 2)} г/л`], ["Эзлэхүүн V", `${nf(St.V, 2)} л`], ["µ (одоо)", `${nf(mu, 3)} 1/ц`],
        ["t_d = ln2/µ", mu > 1e-4 ? `${nf(Math.LN2 / mu, 1)} ц` : "—"], ["Тэжээл F", `${nf(Fr * 1000, 0)} мл/ц`],
        ["Нийт бүтээгдэхүүн", `${nf(St.Pp * St.V, 1)} г`]];
      rows.forEach((q, i) => kv(c, q[0], q[1], rx, 74 + i * 26, rw, { kf: F(15, 600) }));
      let y = 74 + rows.length * 26 + 12;
      txt(c, `µmax ${nf(K.mu, 2)} · Ks ${nf(K.Ks, 2)} г/л · Yx/s ${nf(K.Y, 2)}`, rx, y, { f: F(13, 600), c: "#64748b" });
    });
  }
  function setChart() {
    const K = sys();
    X.chartCfg({ x: "Хугацаа, ц", y: "Концентрац, г/л", type: "line", xr: [0, TEND],
      series: [{ n: "Биомасс X", c: "#16a34a" }, { n: "Субстрат S", c: "#f59e0b" }, { n: K.pn, c: "#a855f7" }] });
    X.plotSet(0, hist.map((h) => [h[0], h[1]]));
    X.plotSet(1, hist.map((h) => [h[0], h[2]]));
    X.plotSet(2, hist.map((h) => [h[0], h[3]]));
  }
  function sample() {
    if (t <= 0 && !run) { X.note("Эхлээд ферментацийг эхлүүл", true); return; }
    const K = sys(), r = rng(seed ^ Math.round(t * 10)), { mu } = rates(St);
    const Xm = Math.max(0, St.X * (1 + 0.03 * r.g())), Sm = Math.max(0, St.S * (1 + 0.04 * r.g())), Pm = Math.max(0, St.Pp * (1 + 0.035 * r.g()));
    smp.push([t, Xm, Sm, Pm]);
    if (smp.length > 60) smp.shift();
    vLiq.forEach((m, i) => (m.visible = i < Math.min(6, smp.length)));
    X.row([nf(t, 2), nf(St.V, 2), nf(Xm, 2), nf(Sm, 2), nf(Pm, 2), nf(mu, 3)]);
    X.step(2); dirty = true;
  }
  function doFit() {
    if (smp.length < 4) { X.note("Дор хаяж 4 дээж хэрэгтэй — «Дээж авах»-ыг хэд хэдэн удаа дар", true); return; }
    const K = sys();
    // log-фаз: S > 2·Ks ба X өссөн хэсэг
    const ex = smp.filter((s) => s[2] > 2 * K.Ks && s[1] > 0.05);
    let mu = 0, r2 = 0;
    if (ex.length >= 3) {
      const lf = X.linfit(ex.map((s) => [s[0], Math.log(s[1])]));
      mu = fin(lf && lf.a, 0); r2 = fin(lf && lf.r2, 0);
    }
    const first = smp[0], last = smp[smp.length - 1];
    const dX = (last[1] * St.V - first[1] * (hist.length ? hist[0][4] : St.V)), dS = Math.max(1e-6, (first[2] * (hist.length ? hist[0][4] : St.V) + (St.V - (hist.length ? hist[0][4] : St.V)) * Math.max(1, pn("Sf")) - last[2] * St.V));
    const Yobs = clamp(dX / dS, 0, 1), Yp = dS > 0 ? clamp((last[3] * St.V - first[3] * St.V) / dS, 0, 1) : 0;
    const prod = t > 0 ? last[3] * St.V / t : 0;
    fit = { mu, r2, Yobs, Yp, prod };
    X.step(3); drawPanel();
    X.result(`<b>Кинетикийн тохируулга:</b> экспоненциал фазад ln X = ln X₀ + µt → <b>µ = ${nf(mu, 3)} 1/ц</b> (R² = ${nf(r2, 3)}), t<sub>d</sub> = ${mu > 1e-4 ? nf(Math.LN2 / mu, 1) + " ц" : "—"}. ` +
      `Загварын µ<sub>max</sub> = ${nf(K.mu, 2)} 1/ц, K<sub>s</sub> = ${nf(K.Ks, 2)} г/л: S ≫ K<sub>s</sub> үед µ → µ<sub>max</sub>, иймээс хэмжсэн утга ${mu > K.mu * 0.85 ? "µmax-д ойр — субстрат хязгаарлаагүй" : "µmax-аас бага — субстрат, бүтээгдэхүүний дарангуйлал эсвэл тэжээлийн хурд хязгаарлаж байна"}. ` +
      `<br>Ажиглагдсан гарц Y<sub>x/s</sub> = ΔX/ΔS = <b>${nf(Yobs, 3)} г/г</b> (онолын ${nf(K.Y, 2)}; зөрүү нь арчилгааны зарцуулалт m<sub>s</sub> = ${nf(K.ms, 3)} г/(г·ц)-ээс). ` +
      `Y<sub>p/s</sub> = ${nf(Yp, 3)} г/г, эзлэхүүний бүтээмж = <b>${nf(prod, 3)} г/(л·ц)</b> (нийт ${nf(last[3] * St.V, 1)} г). ` +
      `<br>Людекинг–Пиретийн загвар: q<sub>p</sub> = α·µ + β, α = ${nf(K.al, 2)}, β = ${nf(K.be, 2)} — ${K.al > 0.5 ? "өсөлттэй холбоотой (growth-associated) бүтээгдэхүүн." : K.al < 0.1 ? "өсөлтөөс үл хамаарах (хоёрдогч метаболит) — тогтвортой фазад хуримтлана." : "холимог хэлбэр."}`);
  }

  const I = {
    title: "Ферментацийн процесс: Монодын кинетик, batch ба fed-batch",
    goal: "Биореакторт <b>Монодын загвараар</b> (µ = µ<sub>max</sub>S/(K<sub>s</sub>+S)) биомасс, субстрат, бүтээгдэхүүний динамикийг симуляцлаж, дээж авч <b>µ, Y<sub>x/s</sub>, Y<sub>p/s</sub>, эзлэхүүний бүтээмжийг</b> тодорхойлох; batch, тогтмол ба экспоненциал тэжээлтэй fed-batch горимуудыг харьцуулах.",
    kit: ["5 л шилэн биореактор (хутгуур, цацагч)", "Перистальтик насос, тэжээлийн уусмал", "pH, pO₂, температурын мэдрэгч", "Дээжийн хуруу шил, OD₆₀₀ хэмжигч", "HPLC — субстрат, бүтээгдэхүүн тодорхойлох", "Хөөс дарагч, ариутгасан шугамууд"],
    theory: "<p><b>Монод (1949):</b> µ = µ<sub>max</sub>·S/(K<sub>s</sub> + S). Өндөр субстратад дарангуйлал орвол Хальданы хэлбэр: µ = µ<sub>max</sub>S/(K<sub>s</sub> + S + S²/K<sub>i</sub>).</p>" +
      "<p><b>Массын баланс (сайн хутгасан реактор):</b> dX/dt = (µ − D)X; dS/dt = −(µ/Y<sub>x/s</sub> + m<sub>s</sub>)X + D(S<sub>f</sub> − S); dP/dt = (αµ + β)X − D·P; dV/dt = F, D = F/V.</p>" +
      "<p><b>Людекинг–Пирет (1959):</b> q<sub>p</sub> = αµ + β. α давамгайлбал бүтээгдэхүүн өсөлттэй холбоотой, β давамгайлбал хоёрдогч метаболит (өсөлт зогссон ч үргэлжилнэ).</p>" +
      "<p><b>Экспоненциал тэжээл:</b> тогтмол µ<sub>set</sub> барихын тулд F(t) = µ<sub>set</sub>·X·V/(Y<sub>x/s</sub>·S<sub>f</sub>) — субстратыг хуримтлуулахгүй (Крабтри/овердоу эффект, хүчилтөрөгчийн хязгаарлалтаас сэргийлнэ).</p>" +
      "<p><b>Үзүүлэлт:</b> эзлэхүүний бүтээмж P<sub>v</sub> = P·V/t (г/л·ц), ажиглагдсан гарц Y<sub>x/s</sub><sup>obs</sup> = ΔX/ΔS (арчилгааны зарцуулалтаас болж онолынхоос бага), хувийн зарцуулалт q<sub>s</sub> = µ/Y + m<sub>s</sub>.</p>",
    safety: "Уурын ариутгал (121 °C) ба даралтат савтай ажиллахад хаалт, хамгаалах хавхлагыг шалгана. Тэжээлийн шугам, цацагчийн шүүлтүүрийг ариутгасан байх; хөөс гарч халих эрсдэлээс хөөс дарагч, түвшний мэдрэгчээр сэргийлнэ. Соёлын шингэнийг халдваргүйжүүлж (автоклав эсвэл химийн) хаягдлын системд нийлүүлнэ. Зөвхөн BSL-1 түвшний сургалтын омог ашиглана; үйлдвэрлэлийн омгийн агуулгыг энд бичихгүй.",
    steps: ["Системээ сонгож эхлэлийн S₀, X₀, V₀-г тогтооно", "Ферментацийг эхлүүлж өсөлтийн фазуудыг ажиглана", "Тодорхой хугацаанд дээж авч бүртгэнэ", "Fed-batch тэжээлийг асааж субстратын хязгаарлалтыг хадгална", "µ, гарц, бүтээмжийг тохируулж дүгнэнэ"],
    params: [
      { k: "sys", n: "Систем (омог / бүтээгдэхүүн)", opts: Object.entries(SYS).map(([k, v]) => [k, v.n]), v: "yeast" },
      { k: "op", n: "Ажиллах горим", opts: Object.entries(OPM).map(([k, v]) => [k, v]), v: "batch" },
      { k: "S0", n: "Эхлэлийн субстрат S₀", u: "г/л", min: 2, max: 120, step: 1, v: 25 },
      { k: "X0", n: "Үрийн биомасс X₀", u: "г/л", min: 0.02, max: 2, step: 0.01, v: 0.15 },
      { k: "Sf", n: "Тэжээлийн концентрац S_f", u: "г/л", min: 50, max: 700, step: 10, v: 400 },
      { k: "F", n: "Тэжээлийн хурд F", u: "л/ц", min: 0, max: 0.6, step: 0.01, v: 0.08 },
      { k: "muset", n: "Зорилтот µ_set (экспоненциал)", u: "1/ц", min: 0.02, max: 0.5, step: 0.01, v: 0.15 },
      { k: "V0", n: "Эхлэлийн эзлэхүүн V₀", u: "л", min: 0.5, max: 4, step: 0.1, v: 2.0 },
      { k: "Vmax", n: "Савны ажлын эзлэхүүн", u: "л", min: 1, max: 5, step: 0.1, v: 4.0 },
      { k: "speed", n: "Симуляцын хурд", u: "ц/с", min: 0.5, max: 8, step: 0.5, v: 2 },
    ],
    actions: [{ k: "run", n: "Эхлүүлэх", pri: true, icon: "play" }, { k: "feed", n: "Тэжээл асаах", icon: "drop" },
      { k: "smp", n: "Дээж авах", icon: "eye" }, { k: "fast", n: "Шууд 48 цаг", icon: "zap" }, { k: "fit", n: "µ ба гарц тооцох", icon: "check" }, { k: "new", n: "Эхнээс", icon: "reset" }],
    chart: { x: "Хугацаа, ц", y: "Концентрац, г/л", type: "line", series: [{ n: "Биомасс X", c: "#16a34a" }, { n: "Субстрат S", c: "#f59e0b" }, { n: "Бүтээгдэхүүн P", c: "#a855f7" }] },
    cols: ["t, ц", "V, л", "X, г/л", "S, г/л", "P, г/л", "µ, 1/ц"],
    view: { pos: [0.8, 5.0, 8.4], target: [-0.4, 1.3, -0.8] },
    reset() {
      seed = newSeed(); t = 0; run = false; acc = 0; hist = []; smp = []; fit = null; feedOn = false;
      St = { X: clamp(pn("X0"), 0.01, 5), S: clamp(pn("S0"), 0, 200), Pp: 0, V: clamp(pn("V0"), 0.2, pn("Vmax")) };
      vLiq.forEach((m) => (m.visible = false));
      X.act("run", { n: "Эхлүүлэх", on: false, icon: "play" }); X.act("feed", { n: "Тэжээл асаах", on: false });
      X.clearRows(); X.result(null); setChart(); draw3D(); drawPanel();
    },
    onParam(k) {
      if ((k === "S0" || k === "X0" || k === "V0") && t <= 0) { St = { X: clamp(pn("X0"), 0.01, 5), S: clamp(pn("S0"), 0, 200), Pp: 0, V: clamp(pn("V0"), 0.2, pn("Vmax")) }; hist = []; setChart(); }
      if (k === "sys" && t <= 0) { hist = []; setChart(); }
      if (k === "op") { feedOn = feedOn && opm() !== "batch"; X.act("feed", { n: feedOn ? "Тэжээл унтраах" : "Тэжээл асаах", on: feedOn }); }
      dirty = true; draw3D();
    },
    onAction(k) {
      if (k === "run") { run = !run; X.act("run", { n: run ? "Түр зогсоох" : "Үргэлжлүүлэх", on: run, icon: run ? "pause" : "play" }); X.step(1); }
      else if (k === "feed") {
        if (opm() === "batch") { X.note("Batch горимд тэжээл өгөхгүй — fed-batch горим сонго", true); return; }
        feedOn = !feedOn; X.act("feed", { n: feedOn ? "Тэжээл унтраах" : "Тэжээл асаах", on: feedOn }); X.step(3);
      } else if (k === "smp") sample();
      else if (k === "fast") { let n = 0; while (t < TEND && n < 400) { step(0.25); if (n % 16 === 0) sample(); n++; } run = false; X.act("run", { n: "Эхлүүлэх", on: false, icon: "play" }); setChart(); }
      else if (k === "fit") doFit();
      else if (k === "new") { seed = newSeed(); t = 0; run = false; hist = []; smp = []; fit = null; feedOn = false; St = { X: clamp(pn("X0"), 0.01, 5), S: clamp(pn("S0"), 0, 200), Pp: 0, V: clamp(pn("V0"), 0.2, pn("Vmax")) }; vLiq.forEach((m) => (m.visible = false)); X.act("run", { n: "Эхлүүлэх", on: false, icon: "play" }); X.act("feed", { n: "Тэжээл асаах", on: false }); X.clearRows(); X.result(null); setChart(); }
      draw3D(); drawPanel(); dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      tk.spin(dt, run ? 420 : 60);
      if (run && t < TEND) {
        acc += dt * clamp(pn("speed"), 0.5, 8); let n = 0;
        while (acc >= 0.1 && n < 80) { step(0.1); acc -= 0.1; n++; }
        if (n) { setChart(); draw3D(); }
        if (t >= TEND) { run = false; X.act("run", { n: "Эхлүүлэх", on: false, icon: "play" }); X.note("48 цагийн ферментаци дууслаа"); }
      }
      if (dirty && g6(dt)) { dirty = false; drawPanel(); }
    },
    read() {
      const { mu } = rates(St), K = sys();
      return [["Хугацаа", nf(t, 1), "ц"], ["X", nf(St.X, 2), "г/л"], ["S", nf(St.S, 2), "г/л"], [K.pn, nf(St.Pp, 2), "г/л"],
        ["V", nf(St.V, 2), "л"], ["µ", nf(mu, 3), "1/ц"], ["Тэжээл", feedOn ? nf(feedRate(St) * 1000, 0) + " мл/ц" : "хаалттай"]];
    },
    busy: () => run && t < TEND,
    snap: () => ({ seed, t, X: St.X, S: St.S, Pp: St.Pp, V: St.V, run, feedOn, ns: smp.length }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = (+s.seed >>> 0) || seed;
      const nt = sNum(s.t, 0, TEND, 0); if (nt < t) hist = [];
      t = nt;
      St = { X: sNum(s.X, 0, 400, 0.15), S: sNum(s.S, 0, 800, 10), Pp: sNum(s.Pp, 0, 400, 0), V: sNum(s.V, 0.05, 20, 2) };
      run = !!s.run; feedOn = !!s.feedOn;
      if (hist.length < 700) hist.push([t, St.X, St.S, St.Pp, St.V]);
      X.act("run", { n: run ? "Түр зогсоох" : "Эхлүүлэх", on: run, icon: run ? "pause" : "play" });
      X.act("feed", { n: feedOn ? "Тэжээл унтраах" : "Тэжээл асаах", on: feedOn });
      setChart(); draw3D(); drawPanel();
    },
    dispose() { },
  };
  return I;
};

/* ======================= reactor — kLa, хутгуурын чадал, масштаб өсгөлт ======================= */
M.reactor = (X) => {
  const P = X.p;
  const IMP = { rush: { n: "Рүштоны дискэн турбин (6 шулуун ир)", Np: 5.0 }, pitch: { n: "45° налуу ирт турбин (PBT, доош шахдаг)", Np: 1.3 },
    mar: { n: "Далайн сэнс (marine, 3 ир)", Np: 0.35 }, ee: { n: "«Заны чих» турбин (эсийн өсгөвөрт)", Np: 1.6 } };
  const BR = { coal: ["Нийлдэг (ус, бага давс)", 0.026, 0.4, 0.5], non: ["Нийлдэггүй (давс, уураг, хөөс дарагч)", 0.002, 0.7, 0.2] };
  const VP = { v50: ["50 л (туршилтын)", 0.05], v200: ["200 л (туршилтын завод)", 0.2], v1000: ["1 000 л (үйлдвэрлэл)", 1.0], v5000: ["5 000 л (үйлдвэрлэл)", 5.0] };
  const DF = { N: 400, DT: 0.35, vvm: 1.0, Tc: 30, bar: 0.3, Xg: 8, qo2: 6, Vw: 2.0, speed: 6 };
  const pn = (k) => { const v = +P[k]; return Number.isFinite(v) ? v : DF[k]; };
  const imp = () => IMP[pickKey(IMP, P.imp, "rush")], brot = () => BR[pickKey(BR, P.broth, "coal")], vpil = () => VP[pickKey(VP, P.vp, "v200")];
  const RHO = 1000, MU = 0.0012;                    // шингэний нягт (кг/м³), зуурамтгай чанар (Па·с)
  let seed = 1, gas = null, run = false, acc = 0, kFit = null, scan = null, dirty = true;
  const g6 = gate(6);

  /* ---- загвар ---- */
  function geo(Vl) {
    const V = Math.max(0.2, Vl) / 1000;             // м³
    const Tt = Math.cbrt(4 * V / Math.PI);          // H/T = 1 гэж үзвэл савны голч
    return { V, Tt, D: clamp(pn("DT"), 0.2, 0.55) * Tt, A: Math.PI * Tt * Tt / 4 };
  }
  function power(Vl, rpm) {
    const G = geo(Vl), N = clamp(fin(rpm), 0, 2000) / 60, D = G.D;
    const Pu = imp().Np * RHO * N ** 3 * D ** 5 * 2;            // хоёр хутгуур
    const Q = clamp(pn("vvm"), 0, 3) * G.V / 60;                 // м³/с
    // Михел–Миллер (1962): хийтэй үеийн чадал
    const Pg = Q > 1e-9 && Pu > 1e-9 ? Math.min(Pu, 0.706 * ((Pu * Pu * N * D ** 3) / Q ** 0.56) ** 0.45) : Pu;
    const vs = Q / G.A;                                          // гадаргуугийн хийн хурд, м/с
    const Re = RHO * N * D * D / MU, tip = Math.PI * N * D;
    return { G, N, Pu, Pg, Q, vs, Re, tip, PV: G.V > 0 ? Pg / G.V : 0, PVu: G.V > 0 ? Pu / G.V : 0 };
  }
  function kla(Vl, rpm) {
    const W = power(Vl, rpm), B = brot();
    const k = W.PV > 1 && W.vs > 1e-6 ? B[1] * W.PV ** B[2] * W.vs ** B[3] : 0;   // Van't Riet (1979), 1/с
    return { W, kla: k * 3600, kS: k };
  }
  function cstar() {
    const Tc = clamp(pn("Tc"), 10, 45);
    const c0 = 14.6 - 0.41 * Tc + 0.008 * Tc * Tc;               // цэвэр усны ууссан O₂, мг/л (1 атм агаар)
    return Math.max(2, c0 * 0.92 * (1 + clamp(pn("bar"), 0, 2) / 1.013));
  }
  function balance() {
    const K = kla(pn("Vw"), pn("N")), Cs = cstar();
    const OUR = clamp(pn("Xg"), 0, 60) * clamp(pn("qo2"), 0, 20);          // ммоль/(л·ц)
    const OTRmax = K.kla * Cs / 32;                                         // ммоль/(л·ц)
    const CL = OTRmax > 0 ? Math.max(0, Cs - OUR * 32 / Math.max(1e-6, K.kla)) : 0;
    return { K, Cs, OUR, OTRmax, CL, doPct: Cs > 0 ? clamp(CL / Cs * 100, 0, 100) : 0, lim: OUR > OTRmax };
  }

  /* ---- 3D: лабораторийн ба туршилтын заводын реактор ---- */
  const lab = tank(X, { r: 0.78, h: 2.5, level: 0.52, color: "#dbeafe", imp: [0.45, 1.25] });
  X.add(lab.g, -2.6, 0, -0.6); lab.setType("rush"); X.tag(lab.g, "Лабораторийн биореактор (геометрийн ижилтгэл)");
  const pil = tank(X, { r: 1.5, h: 4.2, level: 0.52, color: "#dbeafe", imp: [0.8, 2.2] });
  X.add(pil.g, 2.8, 0, -1.4); pil.setType("rush"); X.tag(pil.g, "Туршилтын заводын биореактор (масштаб өсгөлт)");
  const labL = X.label("Лаборатори", [-2.6, 3.0, -0.6]), pilL = X.label("Масштаб", [2.8, 4.6, -1.4]);
  const probe = X.device({ w: 2.2, h: 1.2, d: 1.4, color: "#0f172a", label: "pO₂ хянагч", labelY: -0.42,
    screen: { w: 1.5, h: 0.46, y: 0.22, bg: "#071018", fg: "#7dffb2", init: ["DO 100 %"] } });
  X.add(probe.g, 0.2, 0.6, 0.9); X.tag(probe.g, "Ууссан хүчилтөрөгчийн хянагч (полярографийн мэдрэгч)");
  const pnl = panel(X, 4.4, 2.6, 1.1, { px: 1020 }); X.add(pnl.g, 0.0, 0, -3.4);

  function draw3D() {
    const B = balance(), rpm = clamp(pn("N"), 0, 2000);
    lab.bub.set(clamp(pn("vvm") / 2, 0, 1) * (gas && gas.phase === "strip" ? 0.15 : 1));
    pil.bub.set(clamp(pn("vvm") / 2.5, 0, 1));
    const d = clamp(B.doPct / 100, 0, 1);
    const colr = gas ? mix("#1e3a8a", "#38bdf8", clamp(gas.Cm / Math.max(1e-6, cstar()), 0, 1)) : mix("#1e3a8a", "#38bdf8", d);
    lab.broth(colr, 0.55); pil.broth(mix("#1e3a8a", "#38bdf8", d), 0.55);
    lab.setType(pickKey(IMP, P.imp, "rush")); pil.setType(pickKey(IMP, P.imp, "rush"));
    const show = gas ? gas.Cm / Math.max(1e-6, cstar()) * 100 : B.doPct;
    probe.scr?.set([`DO ${nf(show, 1)} %`, `kLa ${nf(B.K.kla, 0)} 1/ц`]);
    labL.set(`Лаборатори ${nf(pn("Vw"), 1)} л`); pilL.set(`Масштаб ${grp(vpil()[1] * 1000)} л`);
  }
  function drawPanel() {
    const B = balance(), W = B.K.W, K = imp();
    pnl.scr.set((c, Wc, H) => {
      head(c, Wc, "МАСС ДАМЖУУЛАЛТ БА ХУТГУУРЫН ЧАДАЛ", gas ? `Хийгүйжүүлэх тест ${nf(gas.t, 0)} с` : B.lim ? "O₂ хязгаарлалт!" : "тэнцвэртэй", { H, rc: B.lim ? "#ef4444" : "#22c55e" });
      const bx = 56, by = 66, bw = Wc * 0.5, bh = H - 126;
      frame(c, [bx, by, bw, bh], { x: gas ? "Хугацаа, с" : "Эргэлт N, эрг/мин", y: gas ? "DO, %" : "kLa, 1/ц" });
      if (gas) {
        curve(c, gas.pts.map((p) => [p[0], p[2]]), [bx, by, bw, bh], [0, Math.max(60, gas.t)], [0, 105], { c: "#38bdf8", w: 3 });
        curve(c, gas.pts.map((p) => [p[0], p[1]]), [bx, by, bw, bh], [0, Math.max(60, gas.t)], [0, 105], { c: "#22c55e", w: 2 });
        txt(c, "— мэдрэгчийн заалт (хоцролттой)", bx + 10, by + 16, { f: F(13, 700), c: "#38bdf8" });
        txt(c, "— бодит C_L", bx + 10, by + 34, { f: F(13, 700), c: "#22c55e" });
      } else {
        const pts = []; for (let r = 50; r <= 1200; r += 25) pts.push([r, kla(pn("Vw"), r).kla]);
        const ym = Math.max(50, Math.max(...pts.map((p) => p[1])) * 1.1);
        curve(c, pts, [bx, by, bw, bh], [50, 1200], [0, ym], { c: "#38bdf8", w: 3 });
        const cur = kla(pn("Vw"), pn("N")).kla, cx = bx + (clamp(pn("N"), 50, 1200) - 50) / 1150 * bw, cy = by + bh - clamp(cur / ym, 0, 1) * bh;
        c.fillStyle = "#e11d48"; c.beginPath(); c.arc(cx, cy, 6, 0, TAU); c.fill();
        txt(c, nf(ym, 0), bx - 8, by + 8, { f: F(13), c: "#64748b", a: "right" });
        const need = B.OUR * 32 / Math.max(1e-6, cstar());
        const ny = by + bh - clamp(need / ym, 0, 1) * bh;
        if (need < ym) { c.strokeStyle = "#f59e0b"; c.setLineDash([6, 4]); c.lineWidth = 2; c.beginPath(); c.moveTo(bx, ny); c.lineTo(bx + bw, ny); c.stroke(); c.setLineDash([]);
          txt(c, "OUR-д шаардагдах kLa", bx + 8, ny - 12, { f: F(13, 700), c: "#f59e0b" }); }
      }
      const rx = bx + bw + 26, rw = Wc - rx - 20;
      const rows = [["Хутгуур", K.n.split(" (")[0]], ["N_p", nf(K.Np, 2)], ["Сав T / D", `${nf(W.G.Tt * 1000, 0)} / ${nf(W.G.D * 1000, 0)} мм`],
        ["P (хийгүй)", `${nf(W.Pu, 1)} Вт`], ["P_g (хийтэй)", `${nf(W.Pg, 1)} Вт`], ["P_g/V", `${grp(W.PV)} Вт/м³`],
        ["v_s", `${nf(W.vs * 100, 2)} см/с`], ["Re", sci(W.Re, 1)], ["Үзүүрийн хурд", `${nf(W.tip, 2)} м/с`],
        ["kLa", `${nf(B.K.kla, 0)} 1/ц`], ["C* (${}°C)".replace("${}", nf(pn("Tc"), 0)), `${nf(B.Cs, 2)} мг/л`],
        ["OTR_max", `${nf(B.OTRmax, 1)} ммоль/л·ц`], ["OUR", `${nf(B.OUR, 1)} ммоль/л·ц`], ["Тогтворшсон DO", `${nf(B.doPct, 0)} %`]];
      rows.forEach((q, i) => kv(c, q[0], q[1], rx, 72 + i * 24, rw, { kf: F(14, 600), vf: F(16) }));
      if (kFit) txt(c, `Тестээс kLa = ${nf(kFit.app, 0)} 1/ц (бодит ${nf(kFit.real, 0)})`, rx, 72 + rows.length * 24 + 10, { f: F(14, 700), c: "#fbbf24" });
    });
  }
  function setChart() {
    if (gas) {
      X.chartCfg({ x: "Хугацаа, с", y: "Ууссан O₂, %", type: "line", xr: [0, Math.max(60, gas.t)], yr: [0, 105],
        series: [{ n: "Мэдрэгчийн заалт", c: "#2563eb" }, { n: "Бодит C_L", c: "#16a34a" }] });
      X.plotSet(0, gas.pts.map((p) => [p[0], p[2]])); X.plotSet(1, gas.pts.map((p) => [p[0], p[1]]));
    } else if (scan) {
      X.chartCfg({ x: "P_g/V, Вт/м³", y: "kLa, 1/ц", type: "both", logy: false, series: [{ n: "Van't Riet", c: "#2563eb" }] });
      X.plotSet(0, scan); X.plotSet(1, []);
    }
  }

  /* ---- үйлдлүүд ---- */
  function startGas() {
    const Cs = cstar();
    gas = { t: 0, C: Cs, Cm: Cs, pts: [], phase: "strip", Cs };
    run = true; kFit = null;
    X.act("gas", { n: "Тестийг зогсоох", on: true });
    X.step(1); X.note("Азотоор хүчилтөрөгчийг зайлуулж байна…");
  }
  function gstep(ds) {
    if (!gas) return;
    const K = kla(pn("Vw"), pn("N")), tau = 12, Cs = gas.Cs;
    const n = 4, sub = ds / n;
    for (let i = 0; i < n; i++) {
      if (gas.phase === "strip") { gas.C = Math.max(0, gas.C - gas.C * 0.9 * sub); if (gas.C < Cs * 0.03) { gas.phase = "aer"; gas.t = 0; gas.pts = []; X.note("Агааржуулалт эхэллээ — kLa хэмжиж байна"); } }
      else gas.C = Math.min(Cs, gas.C + K.kS * (Cs - gas.C) * sub);
      gas.Cm += (gas.C - gas.Cm) / tau * sub;
    }
    gas.t += ds;
    if (gas.phase === "aer" && gas.pts.length < 400) gas.pts.push([gas.t, gas.C / Cs * 100, gas.Cm / Cs * 100]);
    if (gas.phase === "aer" && (gas.Cm > Cs * 0.97 || gas.t > 900)) { run = false; X.act("gas", { n: "Хийгүйжүүлэх тест", on: false }); fitKla(); }
    dirty = true;
  }
  function fitKla() {
    if (!gas || gas.pts.length < 8) { X.note("Тестийн өгөгдөл хүрэлцэхгүй", true); return; }
    const Cs = gas.Cs, use = gas.pts.filter((p) => p[2] > 8 && p[2] < 88);
    if (use.length < 4) { X.note("Тохируулах цэг цөөн байна", true); return; }
    const lf = X.linfit(use.map((p) => [p[0], Math.log(Math.max(1e-4, 1 - p[2] / 100))]));
    const app = Math.max(0, -fin(lf && lf.a, 0)) * 3600, real = kla(pn("Vw"), pn("N")).kla, tau = 12;
    kFit = { app, real, r2: fin(lf && lf.r2, 0) };
    const err = real > 0 ? (app - real) / real * 100 : 0;
    X.row([imp().n.split(" (")[0], nf(pn("N"), 0), grp(kla(pn("Vw"), pn("N")).W.PV), nf(kla(pn("Vw"), pn("N")).W.vs * 100, 2), nf(app, 0), nf(real, 0), nf(balance().OTRmax, 1), nf(balance().OUR, 1)]);
    X.step(2); setChart(); drawPanel();
    X.result(`<b>Хийгүйжүүлэх (gassing-out) тест:</b> ln[(C* − C)/(C* − C₀)] = −kLa·t шулууны налуугаас <b>kLa = ${nf(app, 0)} 1/ц</b> (R² = ${nf(kFit.r2, 3)}). ` +
      `Van't Riet-ийн хамаарлаар тооцсон бодит утга ${nf(real, 0)} 1/ц, зөрүү ${err >= 0 ? "+" : ""}${nf(err, 0)} %. ` +
      `<br><b>Шалтгаан:</b> мэдрэгчийн хариу урвалын тогтмол τ ≈ ${tau} с. kLa·τ = ${nf(real / 3600 * tau, 2)} ${real / 3600 * tau > 0.1 ? "> 0.1 тул мэдрэгчийн хоцролт kLa-г дутуу үнэлж байна — хариу урвалын загварыг тооцох (эсвэл хурдан мэдрэгч) шаардлагатай." : "≤ 0.1 тул хоцролтыг үл тооцож болно (ердийн шалгуур)."}`);
  }
  function doBalance() {
    const B = balance(), W = B.K.W;
    X.row([imp().n.split(" (")[0], nf(pn("N"), 0), grp(W.PV), nf(W.vs * 100, 2), "—", nf(B.K.kla, 0), nf(B.OTRmax, 1), nf(B.OUR, 1)]);
    X.step(3); drawPanel();
    const tipLim = W.tip > 2.5;
    X.result(`<b>Хүчилтөрөгчийн тэнцвэр:</b> OTR<sub>max</sub> = kLa·C* = ${nf(B.K.kla, 0)}·${nf(B.Cs, 2)}/32 = <b>${nf(B.OTRmax, 1)} ммоль/(л·ц)</b>; ` +
      `OUR = q<sub>O₂</sub>·X = ${nf(pn("qo2"), 1)}·${nf(pn("Xg"), 1)} = <b>${nf(B.OUR, 1)} ммоль/(л·ц)</b>. ` +
      `${B.lim ? `<b>Хүчилтөрөгч хязгаарлаж байна</b> (OUR > OTR<sub>max</sub>): DO → 0, биомассын өсөлт зогсоно. Шийдэл: N эсвэл vvm нэмэх, даралт өсгөх, хүчилтөрөгчөөр баяжуулах, эсвэл тэжээлийн хурдыг бууруулж µ-г хязгаарлах.` :
        `Тогтворшсон DO = C* − OUR·32/kLa = <b>${nf(B.doPct, 0)} %</b> (зорилт ихэвчлэн ≥ 30 %). Нөөц ${nf((B.OTRmax / Math.max(1e-6, B.OUR) - 1) * 100, 0)} %.`} ` +
      `<br>P<sub>g</sub>/V = ${grp(W.PV)} Вт/м³ (хийгүй үед ${grp(W.PVu)}), үзүүрийн хурд ${nf(W.tip, 2)} м/с ${tipLim ? "— хөхтөн эсийн өсгөвөрт (≤ 1.5–2 м/с) хэт их, бичил биетэнд зохистой." : "— зөөлөн, мэдрэмтгий эсэд тохиромжтой."}, Re = ${sci(W.Re, 1)} (${W.Re > 1e4 ? "бүрэн турбулент" : "шилжилтийн/ламинар — хутгалт муу"}).`);
  }
  function doScan() {
    const pts = [];
    for (let r = 50; r <= 1200; r += 25) { const K = kla(pn("Vw"), r); pts.push([K.W.PV, K.kla]); }
    scan = pts; gas = null; setChart(); X.step(4); drawPanel();
    const B = brot();
    X.result(`<b>kLa = ${B[1]}·(P<sub>g</sub>/V)<sup>${B[2]}</sup>·v<sub>s</sub><sup>${B[3]}</sup></b> (Van't Riet, 1979; ${B[0].toLowerCase()} орчин). ` +
      `Эргэлтийг 50 → 1200 эрг/мин болгоход P<sub>g</sub>/V нь N³-тай пропорциональ өсч, kLa нь ${B[2]}-р зэргээр өснө: хоёр дахин их kLa авахын тулд чадлыг ${nf(2 ** (1 / B[2]), 1)} дахин нэмэх хэрэгтэй — эрчим хүчний зардал эрс нэмэгдэнэ. ` +
      `Хийн урсгал (v<sub>s</sub>) нэмэх нь хямд боловч хөөсрөлт, цацагчийн үерлэлт (flooding: Fl<sub>G</sub> > 0.05) хязгаарлана.`);
  }
  function doScale() {
    const Vl = clamp(pn("Vw"), 0.2, 20), Vb = vpil()[1] * 1000;
    const G1 = geo(Vl), G2 = geo(Vb), N1 = clamp(pn("N"), 10, 2000);
    const sc = G2.D / G1.D;
    const nPV = N1 / sc ** (2 / 3), nTip = N1 / sc, nRe = N1 / sc ** 2;
    const k1 = kla(Vl, N1);
    const nK = (() => { let lo = 10, hi = 2000; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (kla(Vb, m).kla < k1.kla) lo = m; else hi = m; } return (lo + hi) / 2; })();
    const rows = [["Тогтмол P/V", nPV], ["Тогтмол үзүүрийн хурд", nTip], ["Тогтмол kLa", nK], ["Тогтмол Re", nRe]];
    rows.forEach((r) => { const W = power(Vb, r[1]), K = kla(Vb, r[1]); X.row([r[0], nf(r[1], 0), grp(W.PV), nf(W.vs * 100, 2), "—", nf(K.kla, 0), nf(K.kla * cstar() / 32, 1), nf(balance().OUR, 1)]); });
    X.step(5); drawPanel();
    X.result(`<b>Масштаб өсгөлт ${nf(Vl, 1)} л → ${grp(Vb)} л</b> (геометрийн ижилтгэл, D/T = ${nf(clamp(pn("DT"), 0.2, 0.55), 2)}, масштабын харьцаа D₂/D₁ = ${nf(sc, 2)}):` +
      `<br>• Тогтмол P/V (N₂ = N₁·(D₁/D₂)<sup>2/3</sup>) → <b>${nf(nPV, 0)} эрг/мин</b> — хамгийн түгээмэл шалгуур, kLa-г ойролцоогоор хадгална.` +
      `<br>• Тогтмол үзүүрийн хурд (N₂ = N₁·D₁/D₂) → ${nf(nTip, 0)} эрг/мин — шахалтын хүчийг (shear) барина, мэдрэмтгий эсэд.` +
      `<br>• Тогтмол kLa → ${nf(nK, 0)} эрг/мин — масс дамжуулалтыг шууд барина (бодит зорилго).` +
      `<br>• Тогтмол Re → ${nf(nRe, 0)} эрг/мин — практикт хэрэгжих боломжгүй (чадал хэт их/бага).` +
      `<br><b>Дүгнэлт:</b> бүх шалгуурыг зэрэг хангах боломжгүй тул процессын хязгаарлагчийг (ихэвчлэн O₂ дамжуулалт) сонгож, бусдыг хүлцлийн хүрээнд барина.`);
  }

  const I = {
    title: "Биореакторын масс дамжуулалт: kLa, P/V ба масштаб өсгөлт",
    goal: "Хутгуурын төрөл, эргэлт, агааржуулалтыг өөрчилж <b>P<sub>g</sub>/V</b>, <b>v<sub>s</sub></b>, <b>kLa</b>-г тооцоолох; <b>хийгүйжүүлэх тестээр</b> kLa-г хэмжиж мэдрэгчийн хоцролтын алдааг үнэлэх; <b>OTR ба OUR</b>-ийн тэнцвэрээр хүчилтөрөгчийн хязгаарлалтыг оношлох; масштаб өсгөх шалгууруудыг харьцуулах.",
    kit: ["Лабораторийн 2 л биореактор (хутгуур, цацагч)", "Туршилтын заводын реактор (50–5 000 л)", "Полярографийн pO₂ мэдрэгч, хянагч", "Азот ба агаарын шугам, масс-урсгал хянагч", "Эргэлтийн хурд, момент хэмжигч", "Хөөс дарагч, даралтын хянагч"],
    theory: "<p><b>Хутгуурын чадал:</b> P = N<sub>p</sub>·ρ·N³·D⁵ (N — эрг/с, D — м). N<sub>p</sub>: Рүштон 5.0, налуу ирт 1.3, далайн сэнс 0.35 (турбулент муж, Re > 10⁴).</p>" +
      "<p><b>Хийтэй үеийн чадал (Михел–Миллер, 1962):</b> P<sub>g</sub> = 0.706·(P²ND³/Q<sup>0.56</sup>)<sup>0.45</sup> — хий цацахад чадал 30–60 % буурна (хийн хөндий).</p>" +
      "<p><b>Масс дамжуулалт (Van't Riet, 1979):</b> нийлдэг орчинд kLa = 0.026(P<sub>g</sub>/V)<sup>0.4</sup>v<sub>s</sub><sup>0.5</sup>, нийлдэггүйд kLa = 0.002(P<sub>g</sub>/V)<sup>0.7</sup>v<sub>s</sub><sup>0.2</sup> (SI: Вт/м³, м/с → 1/с).</p>" +
      "<p><b>Тэнцвэр:</b> OTR = kLa(C* − C<sub>L</sub>), OUR = q<sub>O₂</sub>·X. Тогтвортой үед OTR = OUR → C<sub>L</sub> = C* − OUR/kLa. C<sub>L</sub> нь эгзэгтэй утгаас (ихэвчлэн 10–30 % ханалт) доош орвол бодисын солилцоо өөрчлөгдөнө.</p>" +
      "<p><b>Хийгүйжүүлэх тест:</b> азотоор зайлуулаад агаар өгч dC/dt = kLa(C* − C) → ln[(C*−C)/(C*−C₀)] = −kLa·t. Мэдрэгчийн хариу (τ ≈ 10–30 с) нь kLa·τ > 0.1 үед алдаа оруулна.</p>" +
      "<p><b>Масштаб өсгөх шалгуур:</b> тогтмол P/V, тогтмол үзүүрийн хурд πND (shear), тогтмол kLa, тогтмол хутгалтын хугацаа — бүгдийг зэрэг хангах боломжгүй.</p>",
    safety: "Даралтат сав, уурын ариутгалын шугамтай ажиллахад хамгаалах хавхлаг, даралтын заалтыг шалгана. Азотоор хийгүйжүүлэх үед өрөөний хүчилтөрөгч буурах эрсдэлтэй — агааржуулалт, O₂ мэдрэгч заавал. Хутгуурын гол эргэж байхад тагийг нээхгүй; засвар, цэвэрлэгээг (CIP) цахилгаан тусгаарласны дараа. Хөөс халих, шингэн цацрахаас хамгаалах шил, бээлий хэрэглэнэ.",
    steps: ["Хутгуур, эргэлт, агааржуулалтыг сонгож P/V, v_s-ийг тооцно", "Хийгүйжүүлэх тестээр kLa-г хэмжинэ", "Хэмжсэн ба загварын kLa-г харьцуулж хоцролтыг үнэлнэ", "OTR ба OUR-ийн тэнцвэрийг шалгана", "Масштаб өсгөх шалгууруудыг тооцож харьцуулна"],
    params: [
      { k: "imp", n: "Хутгуурын төрөл", opts: Object.entries(IMP).map(([k, v]) => [k, v.n]), v: "rush" },
      { k: "N", n: "Эргэлтийн хурд", u: "эрг/мин", min: 50, max: 1200, step: 10, v: 400 },
      { k: "DT", n: "D/T харьцаа", min: 0.2, max: 0.55, step: 0.01, v: 0.35 },
      { k: "vvm", n: "Агааржуулалт", u: "vvm", min: 0, max: 2.5, step: 0.1, v: 1.0 },
      { k: "Tc", n: "Температур", u: "°C", min: 15, max: 45, step: 1, v: 30 },
      { k: "bar", n: "Илүүдэл даралт", u: "бар", min: 0, max: 1.5, step: 0.05, v: 0.3 },
      { k: "Xg", n: "Биомасс X", u: "г/л", min: 0, max: 50, step: 0.5, v: 8 },
      { k: "qo2", n: "Хувийн O₂ хэрэглээ q_O₂", u: "ммоль/г·ц", min: 1, max: 15, step: 0.5, v: 6 },
      { k: "broth", n: "Орчны төрөл", opts: Object.entries(BR).map(([k, v]) => [k, v[0]]), v: "coal" },
      { k: "Vw", n: "Лабораторийн ажлын эзлэхүүн", u: "л", min: 0.5, max: 10, step: 0.5, v: 2.0 },
      { k: "vp", n: "Масштаб өсгөх эзлэхүүн", opts: Object.entries(VP).map(([k, v]) => [k, v[0]]), v: "v200" },
      { k: "speed", n: "Тестийн хурд", u: "с/с", min: 1, max: 20, step: 1, v: 6 },
    ],
    actions: [{ k: "gas", n: "Хийгүйжүүлэх тест", pri: true, icon: "play" }, { k: "bal", n: "OTR/OUR тэнцвэр", icon: "check" },
      { k: "scan", n: "N шүүрдэлт (kLa)", icon: "board" }, { k: "scale", n: "Масштаб өсгөх", icon: "shuffle" }, { k: "new", n: "Эхнээс", icon: "reset" }],
    chart: { x: "Хугацаа, с", y: "Ууссан O₂, %", type: "line", yr: [0, 105], series: [{ n: "Мэдрэгчийн заалт", c: "#2563eb" }, { n: "Бодит C_L", c: "#16a34a" }] },
    cols: ["Нөхцөл", "N, эрг/мин", "P/V, Вт/м³", "v_s, см/с", "kLa тест", "kLa загвар", "OTR_max", "OUR"],
    view: { pos: [0.6, 5.6, 10.0], target: [0.0, 1.6, -0.8] },
    reset() {
      seed = newSeed(); gas = null; run = false; acc = 0; kFit = null; scan = null;
      X.act("gas", { n: "Хийгүйжүүлэх тест", on: false });
      X.clearRows(); X.result(null); X.plotClear(); draw3D(); drawPanel();
    },
    onParam() { dirty = true; draw3D(); },
    onAction(k) {
      if (k === "gas") { if (gas && run) { run = false; gas = null; X.act("gas", { n: "Хийгүйжүүлэх тест", on: false }); X.plotClear(); } else startGas(); }
      else if (k === "bal") doBalance();
      else if (k === "scan") doScan();
      else if (k === "scale") doScale();
      else if (k === "new") { seed = newSeed(); gas = null; run = false; kFit = null; scan = null; X.act("gas", { n: "Хийгүйжүүлэх тест", on: false }); X.clearRows(); X.result(null); X.plotClear(); }
      draw3D(); drawPanel(); dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      const rpm = clamp(pn("N"), 0, 1500);
      lab.spin(dt, rpm); pil.spin(dt, rpm * 0.5);
      if (run && gas) { acc += dt * clamp(pn("speed"), 1, 20); let n = 0; while (acc >= 0.5 && n < 60 && gas) { gstep(0.5); acc -= 0.5; n++; } if (n) { setChart(); draw3D(); } }
      if (dirty && g6(dt)) { dirty = false; drawPanel(); }
    },
    read() {
      const B = balance(), W = B.K.W;
      return [["P_g/V", grp(W.PV), "Вт/м³"], ["v_s", nf(W.vs * 100, 2), "см/с"], ["kLa", nf(B.K.kla, 0), "1/ц"],
        ["C*", nf(B.Cs, 2), "мг/л"], ["OTR_max", nf(B.OTRmax, 1), "ммоль/л·ц"], ["OUR", nf(B.OUR, 1), "ммоль/л·ц"],
        ["DO", gas ? nf(gas.Cm / Math.max(1e-6, gas.Cs) * 100, 0) : nf(B.doPct, 0), "%"]];
    },
    busy: () => run && !!gas,
    snap: () => ({ seed, g: gas ? { t: gas.t, C: gas.C, Cm: gas.Cm, p: gas.phase, Cs: gas.Cs } : null, run, k: kFit ? kFit.app : null }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = (+s.seed >>> 0) || seed;
      if (s.g && typeof s.g === "object") {
        const Cs = sNum(s.g.Cs, 1, 30, cstar());
        if (!gas) gas = { t: 0, C: Cs, Cm: Cs, pts: [], phase: "strip", Cs };
        const nt = sNum(s.g.t, 0, 2000, 0); if (nt < gas.t) gas.pts = [];
        gas.t = nt; gas.C = sNum(s.g.C, 0, 40, 0); gas.Cm = sNum(s.g.Cm, 0, 40, 0);
        gas.phase = s.g.p === "aer" ? "aer" : "strip"; gas.Cs = Cs;
        if (gas.phase === "aer" && gas.pts.length < 400) gas.pts.push([gas.t, gas.C / Cs * 100, gas.Cm / Cs * 100]);
      } else gas = null;
      run = !!s.run && !!gas;
      X.act("gas", { n: run ? "Тестийг зогсоох" : "Хийгүйжүүлэх тест", on: run });
      kFit = s.k == null ? kFit : { app: sNum(s.k, 0, 1e5, 0), real: kla(pn("Vw"), pn("N")).kla, r2: 1 };
      setChart(); draw3D(); drawPanel();
    },
    dispose() { },
  };
  return I;
};

/* ======================= tissue — ургамлын эд, эсийн өсгөвөр: MS орчин, PGR харьцаа ======================= */
M.tissue = (X) => {
  const P = X.p;
  // ургамал: mb — үржүүлгийн суурь коэффициент, ropt — найлзуурлахад тохирох BAP/NAA, rt — үндэсжих хялбар, hy — гипергидратад мэдрэг
  const SP = {
    pot: { n: "Төмс (Solanum tuberosum) — зангилаа эксплант", mb: 4.2, ropt: 10, rt: 0.9, hy: 0.8, c: "#4ade80" },
    straw: { n: "Гүзээлзгэнэ (Fragaria × ananassa) — оройн нахиа", mb: 5.0, ropt: 8, rt: 0.8, hy: 1.1, c: "#86efac" },
    pop: { n: "Улиас (Populus) — хөвлөг эксплант", mb: 3.4, ropt: 6, rt: 0.6, hy: 0.7, c: "#a3e635" },
    orc: { n: "Цахилдаг цэцэг (Phalaenopsis) — цэцгийн ишний нахиа", mb: 2.6, ropt: 14, rt: 0.45, hy: 1.3, c: "#6ee7b7" },
  };
  const DF = { naa: 0.1, bap: 1.0, suc: 30, agar: 7, pH: 5.7, light: 16, asep: 95 };
  const pn = (k) => { const v = +P[k]; return Number.isFinite(v) ? v : DF[k]; };
  const sp = () => SP[pickKey(SP, P.sp, "pot")];
  const NJ = 6, SH = 20, RT = 16, CA = 10;
  let seed = 1, stage = "none", cyc = 0, plants = 1, contam = 0, hist = [], last = null, dirty = true, root = null, acc2 = null;
  const g6 = gate(6);

  /* ---- загвар: PGR-ийн хариу урвал ---- */
  function resp() {
    const S = sp(), a = clamp(pn("naa"), 0, 3), c = clamp(pn("bap"), 0, 5), rho = c / (a + 0.02);
    const suc = clamp(pn("suc"), 0, 60), ag = clamp(pn("agar"), 3, 12), ph = clamp(pn("pH"), 4, 7), lt = clamp(pn("light"), 0, 24);
    let morph = "none";
    if (a < 0.03 && c < 0.05) morph = "none";
    else if (rho >= 4) morph = "shoot";
    else if (rho <= 0.4) morph = "root";
    else morph = "callus";
    const fSuc = Math.exp(-(((suc - 30) / 18) ** 2));
    const fPH = Math.exp(-(((ph - 5.75) / 0.45) ** 2));
    const fLt = morph === "root" ? clamp(1 - lt / 48, 0.5, 1) : clamp(0.35 + lt / 20, 0, 1.05);
    const fRho = morph === "shoot" ? Math.exp(-(((Math.log(Math.max(0.05, rho) / S.ropt)) ** 2) / (2 * 0.65 * 0.65))) : 0;
    // гипергидрат (витрификаци): өндөр цитокинин, бага агар, өндөр чийг
    const hyper = clamp(S.hy * (Math.max(0, c - 1.5) * 0.18 + Math.max(0, 7 - ag) * 0.07), 0, 0.85);
    const m = morph === "shoot" ? Math.max(0.6, S.mb * fRho * fSuc * fPH * fLt * (1 - hyper)) : morph === "callus" ? 1.0 : 1.0;
    const callus = morph === "callus" ? clamp(0.5 + (1 - Math.abs(Math.log(Math.max(0.05, rho)) / 2)) * 0.5, 0.2, 1) * fSuc * fPH : 0;
    const rootPct = morph === "root" ? clamp(S.rt * (0.35 + 0.6 * clamp(a / 1.2, 0, 1)) * fSuc * fPH, 0, 0.97) : morph === "shoot" ? 0.05 : 0.15;
    const cont = clamp((1 - clamp(pn("asep"), 50, 100) / 100) * (1 + suc / 90) * 2.2, 0, 0.9);
    return { S, a, c, rho, morph, m, hyper, callus, rootPct, cont, fSuc, fPH, fLt, fRho, suc, ag, ph, lt };
  }
  const MN = { shoot: "Найлзуур үүсэх (олшрол)", root: "Үндэсжилт (ризогенез)", callus: "Каллус (эдийн масс)", none: "Хариу урвалгүй" };

  /* ---- 3D: өсгөврийн тавиур, саванууд ---- */
  const shelf = new T.Group(); X.add(shelf, 0, 0, -0.8);
  [0, 1].forEach((lv) => {
    const y = 0.6 + lv * 2.0;
    const b = X.box(6.4, 0.12, 2.0, "#e2e8f0", { r: 0.5 }); b.position.set(0, y, 0); shelf.add(b);
    const lamp = X.cyl(0.06, 0.06, 5.4, "#fff7d6", { e: "#e8f8c0", ei: 0.8 }); lamp.rotation.z = Math.PI / 2; lamp.position.set(0, y + 1.72, 0.6); shelf.add(lamp);
  });
  [-3.1, 3.1].forEach((x) => { const p = X.box(0.16, 4.6, 2.0, "#cbd5e1", { m: 0.5 }); p.position.set(x, 0, 0); shelf.add(p); });
  X.tag(shelf, "Өсгөврийн тавиур: 25 °C, 16 ц гэрэл / 8 ц харанхуй");
  const JP = Array.from({ length: NJ }, (_, i) => [-2.2 + (i % 3) * 2.2, (i < 3 ? 0.72 : 2.72), (i < 3 ? 0 : 0) - 0.8]);
  const jars = JP.map((p) => {
    const v = X.vessel("cyl", { r: 0.46, h: 1.1, color: "#f7f3e3", op: 0.35, level: 0.3 });
    X.add(v.g, p[0], p[1], p[2]);
    const lid = X.cyl(0.5, 0.5, 0.1, "#cbd5e1", { r: 0.5 }); X.add(lid, p[0], p[1] + 1.1, p[2]);
    return { v, lid };
  });
  const shootM = imesh(X, new T.ConeGeometry(0.035, 0.3, 6), new T.MeshStandardMaterial({ roughness: 0.6 }), NJ * SH);
  const leafM = imesh(X, new T.SphereGeometry(0.06, 7, 5), new T.MeshStandardMaterial({ roughness: 0.55 }), NJ * SH);
  const rootM = imesh(X, new T.CylinderGeometry(0.012, 0.004, 0.22, 5), new T.MeshStandardMaterial({ roughness: 0.8, color: T ? X.col("#f5f5f4") : undefined }), NJ * RT);
  const calM = imesh(X, new T.SphereGeometry(0.075, 8, 6), new T.MeshStandardMaterial({ roughness: 0.85 }), NJ * CA);
  const cPos = (() => { const r = rng(777), a = []; for (let i = 0; i < NJ * SH; i++) a.push([r.u(-0.26, 0.26), r.u(-0.26, 0.26), r.u(0.7, 1.3), r() * TAU, r.u(0.6, 1)]); return a; })();
  const auto = X.device({ w: 2.0, h: 2.0, d: 1.6, color: "#94a3b8", label: "Автоклав 121 °C", labelY: -0.72,
    screen: { w: 1.0, h: 0.32, y: 0.3, bg: "#0b1220", fg: "#7dffb2", init: ["бэлэн"] } });
  X.add(auto.g, -4.6, 1.0, 0.6); X.tag(auto.g, "Автоклав — орчин ба савны ариутгал (121 °C, 15 мин)");
  const pnl = panel(X, 3.8, 2.4, 1.1, { px: 920 }); X.add(pnl.g, 4.0, 0, 1.0, -0.55);

  function draw3D() {
    const R = resp(), col = X.col(R.S.c), colH = X.col("#bbf7d0"), colC = X.col("#fde68a"), colR = X.col("#f5f5f4");
    const grown = stage === "grown" || stage === "rooted" || stage === "acclim";
    const nsh = grown && R.morph === "shoot" ? clamp(Math.round(R.m * 2.2), 1, SH) : grown && R.morph !== "none" ? 1 : stage === "planted" ? 1 : 0;
    const nrt = (stage === "rooted" || stage === "acclim") ? clamp(Math.round((root ? root.pct : R.rootPct) * RT), 0, RT) : grown && R.morph === "root" ? clamp(Math.round(R.rootPct * RT), 0, RT) : 0;
    const nca = grown && R.morph === "callus" ? clamp(Math.round(R.callus * CA), 1, CA) : 0;
    for (let j = 0; j < NJ; j++) {
      const [jx, jy, jz] = JP[j], bad = j < contam;
      for (let i = 0; i < SH; i++) {
        const k = j * SH + i, p = cPos[k];
        if (i < nsh && !bad) {
          const h = p[4] * (0.5 + 0.5 * (nsh > 6 ? 0.7 : 1));
          put(shootM, k, jx + p[0], jy + 0.3, jz + p[1], 1, h * 1.6, 1, p[3]);
          put(leafM, k, jx + p[0], jy + 0.3 + h * 0.26, jz + p[1], 1.2, 0.5, 1.2, p[3]);
          shootM.setColorAt(k, R.hyper > 0.35 ? colH : col); leafM.setColorAt(k, R.hyper > 0.35 ? colH : col);
        } else { hide(shootM, k); hide(leafM, k); }
      }
      for (let i = 0; i < RT; i++) {
        const k = j * RT + i, p = cPos[(k * 3) % cPos.length];
        if (i < nrt && !bad) { put(rootM, k, jx + p[0] * 0.7, jy + 0.22, jz + p[1] * 0.7, 1, p[4] + 0.4, 1, p[3]); rootM.setColorAt(k, colR); }
        else hide(rootM, k);
      }
      for (let i = 0; i < CA; i++) {
        const k = j * CA + i, p = cPos[(k * 5 + 7) % cPos.length];
        if (i < nca && !bad) { put(calM, k, jx + p[0] * 0.5, jy + 0.26 + (i % 3) * 0.05, jz + p[1] * 0.5, 1, 0.8, 1); calM.setColorAt(k, colC); }
        else hide(calM, k);
      }
      jars[j].v.setColor(j < contam ? "#a16207" : stage === "none" ? "#eef2f7" : "#f7f3e3", j < contam ? 0.75 : 0.5);
      jars[j].v.setLevel(stage === "none" ? 0.14 : 0.3);
    }
    [shootM, leafM, rootM, calM].forEach((m) => { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; });
    auto.scr?.set([stage === "none" ? "орчин бэлдэх" : "121 °C OK"]);
  }
  function drawPanel() {
    const R = resp();
    pnl.scr.set((c, W, H) => {
      head(c, W, "MS ОРЧИН БА МОРФОГЕНЕЗ", `Цикл ${cyc}`, { H });
      fitTxt(c, R.S.n, 18, 58, W - 36, { px: 15, w: 600, c: "#94a3b8" });
      const rows = [["Ауксин (NAA)", `${nf(R.a, 2)} мг/л`], ["Цитокинин (BAP)", `${nf(R.c, 2)} мг/л`],
        ["BAP/NAA", R.a > 0.001 ? nf(R.rho, 1) : "∞"], ["Морфогенез", MN[R.morph]],
        ["Үржүүлгийн коэф. m", R.morph === "shoot" ? nf(R.m, 2) : "—"], ["Гипергидрат эрсдэл", pct(R.hyper, 0)],
        ["Үндэсжилт", pct(R.rootPct, 0)], ["Бохирдлын эрсдэл", pct(R.cont, 0)],
        ["Нийт ургамал", grp(plants)]];
      rows.forEach((q, i) => kv(c, q[0], q[1], 18, 84 + i * 25, W - 36));
      // BAP × NAA хариу урвалын зураглал
      const bx = 18, by = 84 + rows.length * 25 + 18, bw = W - 36, bh = Math.max(50, H - by - 30);
      frame(c, [bx, by, bw, bh], { x: "NAA →  (0 … 3 мг/л)" });
      const NXg = 24, NYg = 12;
      for (let i = 0; i < NXg; i++) for (let j = 0; j < NYg; j++) {
        const aa = i / (NXg - 1) * 3, cc = (1 - j / (NYg - 1)) * 5, rr0 = cc / (aa + 0.02);
        const mm = rr0 >= 4 ? "shoot" : rr0 <= 0.4 ? "root" : (aa < 0.03 && cc < 0.05) ? "none" : "callus";
        c.fillStyle = mm === "shoot" ? "rgba(34,197,94,0.55)" : mm === "root" ? "rgba(56,189,248,0.5)" : mm === "callus" ? "rgba(250,204,21,0.45)" : "rgba(71,85,105,0.4)";
        c.fillRect(bx + 1 + i * (bw - 2) / NXg, by + 1 + j * (bh - 2) / NYg, (bw - 2) / NXg + 1, (bh - 2) / NYg + 1);
      }
      const px = bx + clamp(R.a / 3, 0, 1) * bw, py = by + (1 - clamp(R.c / 5, 0, 1)) * bh;
      c.strokeStyle = "#f8fafc"; c.lineWidth = 3; c.beginPath(); c.arc(px, py, 7, 0, TAU); c.stroke();
      txt(c, "найлзуур", bx + 8, by + 14, { f: F(12, 700), c: "#dcfce7" });
      txt(c, "үндэс", bx + bw - 8, by + bh - 12, { f: F(12, 700), c: "#e0f2fe", a: "right" });
      txt(c, "каллус", bx + bw / 2, by + bh / 2, { f: F(12, 700), c: "#fef9c3", a: "center" });
    });
  }
  function setChart() {
    X.chartCfg({ x: "Дэд өсгөврийн цикл", y: "Ургамлын тоо", type: "both", logy: true, xr: [0, 10],
      series: [{ n: "Нийт ургамал", c: "#16a34a" }, { n: "Гипергидрат/бохирдол алдагдал", c: "#e11d48" }] });
    X.plotSet(0, hist.map((h) => [h[0], Math.max(1, h[1])]));
    X.plotSet(1, hist.map((h) => [h[0], Math.max(1, h[2])]));
  }

  /* ---- үйлдлүүд ---- */
  function prep() {
    const R = resp();
    stage = "medium"; cyc = 0; plants = NJ; contam = 0; hist = [[0, NJ, 1]]; root = null; acc2 = null;
    X.step(0); draw3D(); drawPanel(); setChart();
    X.result(`<b>MS орчин бэлтгэв (Murashige & Skoog, 1962):</b> макро давс (NH₄NO₃ 1650, KNO₃ 1900 мг/л), микро элемент, Fe-EDTA, витамин, мио-инозитол 100 мг/л; ` +
      `сахароз <b>${nf(R.suc, 0)} г/л</b>, агар <b>${nf(R.ag, 1)} г/л</b>, pH <b>${nf(R.ph, 2)}</b> (автоклавын өмнө 5.7–5.8 болгож тохируулна — pH буурвал агар хатуурахгүй). ` +
      `Ургалтын зохицуулагч: NAA ${nf(R.a, 2)} мг/л, BAP ${nf(R.c, 2)} мг/л. 121 °C, 15 мин ариутгав (халуунд тэсвэргүй бодисыг шүүлтүүрээр нэмнэ).`);
  }
  function plant() {
    if (stage === "none") { X.note("Эхлээд орчноо бэлтгэ", true); return; }
    const R = resp(), r = rng(seed ^ cyc ^ 0x1234);
    contam = 0; for (let i = 0; i < NJ; i++) if (r() < R.cont) contam++;
    stage = "planted";
    X.step(1); draw3D(); drawPanel();
    X.note(contam ? `${contam} сав бохирдлоо (асептикийг сайжруул)` : "Бүх сав цэвэр — асептик тарилт амжилттай", contam > 0);
  }
  function grow() {
    if (stage === "none" || stage === "medium") { X.note("Эхлээд эксплант тарих хэрэгтэй", true); return; }
    const R = resp();
    stage = "grown"; last = R;
    X.step(2); draw3D(); drawPanel();
    X.result(`<b>4 долоо хоногийн өсөлт — ${MN[R.morph]}:</b> BAP/NAA = ${R.a > 0.001 ? nf(R.rho, 1) : "∞"} ` +
      `(${R.morph === "shoot" ? `цитокинин давамгайлсан → олон найлзуур; тухайн зүйлийн оновчтой харьцаа ≈ ${R.S.ropt}` : R.morph === "root" ? "ауксин давамгайлсан → үндэс үүснэ" : R.morph === "callus" ? "хоёр зохицуулагч тэнцвэртэй → эсийн ялгаагүй масс (каллус)" : "зохицуулагч бараг байхгүй → зөвхөн удаан сунал"}). ` +
      `γ(сахароз) = ${nf(R.fSuc, 2)}, γ(pH) = ${nf(R.fPH, 2)}, γ(гэрэл) = ${nf(R.fLt, 2)}` +
      (R.morph === "shoot" ? ` → үржүүлгийн коэффициент <b>m = ${nf(R.m, 2)}</b> найлзуур/эксплант.` : ".") +
      (R.hyper > 0.3 ? `<br><b>Гипергидрат (витрификаци) ${pct(R.hyper, 0)}:</b> навч тунгалаг, шилэрхэг болж байна — BAP-ыг бууруул, агарыг (${nf(R.ag, 1)} г/л) нэм, савны агаар солилцоог сайжруул.` : "") +
      (contam ? `<br>${contam}/${NJ} сав бохирдсон — үр дүнгээс хасагдана.` : ""));
  }
  function sub() {
    if (stage !== "grown") { X.note("Эхлээд 4 долоо хоног өсгө", true); return; }
    const R = resp(), r = rng(seed ^ (cyc + 1) ^ 0x55);
    if (R.morph !== "shoot") { X.note("Дэд өсгөвөр зөвхөн найлзуурын үе шатанд утгатай — BAP/NAA-г нэмэгдүүл", true); }
    cyc += 1;
    const alive = Math.max(0, NJ - contam) / NJ;
    const mEff = R.morph === "shoot" ? R.m : 1.0;
    const before = plants;
    plants = clamp(Math.round(plants * mEff * alive * (1 - R.hyper * 0.5)), 0, 2e6);
    contam = 0; for (let i = 0; i < NJ; i++) if (r() < R.cont) contam++;
    const lossv = Math.max(0, Math.round(before * mEff) - plants);
    hist.push([cyc, Math.max(1, plants), Math.max(1, lossv)]);
    X.row([cyc, nf(R.a, 2), nf(R.c, 2), R.a > 0.001 ? nf(R.rho, 1) : "∞", MN[R.morph].split(" (")[0], nf(mEff, 2), grp(plants), nf(R.cont * 100, 0)]);
    stage = "planted"; X.step(3); draw3D(); drawPanel(); setChart();
    X.result(`<b>Дэд өсгөвөр ${cyc}:</b> ${grp(before)} → <b>${grp(plants)}</b> ургамал (m = ${nf(mEff, 2)}, амьд савны хувь ${pct(alive, 0)}, гипергидратын алдагдал ${pct(R.hyper * 0.5, 0)}). ` +
      `Онолын хуримтлал N = N₀·mⁿ = ${grp(NJ)}·${nf(mEff, 2)}<sup>${cyc}</sup> = ${grp(NJ * Math.pow(mEff, cyc))}; бодит үр дүн алдагдлаас болж бага. ` +
      `${cyc >= 6 ? "<b>Анхаар:</b> 6–8 циклээс хойш соматик хувирал (somaclonal variation) өсөх эрсдэлтэй — эх материалаа шинэчилнэ." : ""}`);
  }
  function rooting() {
    if (plants <= 0) { X.note("Үржүүлэх ургамал алга", true); return; }
    const R = resp(), r = rng(seed ^ 0x99 ^ cyc);
    const pctv = clamp(R.S.rt * (0.3 + 0.65 * clamp(R.a / 1.2, 0, 1)) * (R.c > 0.5 ? 0.55 : 1) * R.fPH, 0, 0.97);
    const rooted = Math.round(plants * pctv * (1 + 0.02 * r.g()));
    root = { pct: pctv, n: rooted };
    stage = "rooted"; X.step(4); draw3D(); drawPanel();
    X.row(["Үндэсжүүлэлт", nf(R.a, 2), nf(R.c, 2), R.a > 0.001 ? nf(R.rho, 1) : "∞", "Ризогенез", "—", grp(rooted), nf(pctv * 100, 0)]);
    X.result(`<b>Үндэсжүүлэх орчин (½ MS, ауксин ${nf(R.a, 2)} мг/л):</b> үндэсжсэн ${pct(pctv, 0)} = <b>${grp(rooted)}</b> ургамал. ` +
      `${R.c > 0.5 ? "Цитокинин өндөр хэвээр байгаа нь үндэсжилтийг дарангуйлж байна — үндэсжүүлэх шатанд BAP-ыг хасна. " : ""}` +
      `${R.a < 0.1 ? "Ауксин бага — IBA/NAA 0.5–1 мг/л хүртэл нэмбэл үндэсжилт сайжирна. " : ""}` +
      `Зарим зүйлд (${R.S.n.split(" (")[0]}) үндэсжилт хүндрэлтэй тул ex vitro үндэсжүүлэх арга хэрэглэдэг.`);
  }
  function acclim() {
    if (!root) { X.note("Эхлээд үндэсжүүл", true); return; }
    const R = resp(), surv = clamp(0.95 - R.hyper * 0.6 - (1 - root.pct) * 0.25, 0.1, 0.97);
    const n = Math.round(root.n * surv);
    acc2 = { surv, n }; stage = "acclim"; X.step(5); draw3D(); drawPanel();
    X.row(["Хатууруулалт", "—", "—", "—", "Ex vitro", "—", grp(n), nf((1 - surv) * 100, 0)]);
    X.result(`<b>Хатууруулалт (acclimatization):</b> амьдрах чадвар ${pct(surv, 0)} → <b>${grp(n)}</b> ургамал хүлэмжид шилжлээ. ` +
      `Ин витро ургамал нь лав давхарга нимгэн, амьсгалын нүх ажиллагаа султай тул эхний 7–10 хоногт харьцангуй чийгийг 90 %-аас аажим бууруулна. ` +
      `${R.hyper > 0.3 ? "Гипергидраттай ургамлын амьдрах чадвар эрс буурдаг — олшруулах шатандаа BAP-ыг оновчтой болгох шаардлагатай. " : ""}` +
      `<b>Нийт гарц:</b> ${grp(NJ)} эксплантаас ${cyc} цикл дараа ${grp(n)} ургамал (жилд ойролцоогоор ${grp(Math.round(n * Math.pow(Math.max(1, last ? last.m : 1), Math.max(0, 12 - cyc))))} хүртэл өргөжих боломжтой).`);
  }

  const I = {
    title: "Ургамлын эд, эсийн өсгөвөр: MS орчин ба ауксин/цитокинины харьцаа",
    goal: "MS орчны найрлага, pH, агар, сахарозыг тогтоож <b>ауксин/цитокинины харьцаагаар</b> морфогенезийн чиглэлийг (каллус, найлзуур, үндэс) удирдах; <b>үржүүлгийн коэффициент m</b>-ийг хэмжиж дэд өсгөврөөр олшруулалтыг тооцох; гипергидрат ба бохирдлын алдагдлыг үнэлж хатууруулалтаар дуусгах.",
    kit: ["MS макро/микро давс, витамин, мио-инозитол", "NAA (ауксин), BAP (цитокинин) үндсэн уусмал", "Сахароз, агар, pH-метр", "Автоклав, ламинар шүүгээ, ариутгасан багаж", "Өсгөврийн сав, LED гэрэлтүүлэгтэй тавиур", "Хүлэмжийн хатууруулах тавиур, субстрат"],
    theory: "<p><b>Скуг–Миллерийн зарчим (1957):</b> морфогенезийн чиглэлийг ауксин/цитокинины <b>харьцаа</b> тодорхойлдог: цитокинин давамгайлбал найлзуур, ауксин давамгайлбал үндэс, тэнцвэртэй үед ялгаагүй каллус үүснэ.</p>" +
      "<p><b>MS орчин (Murashige & Skoog, 1962):</b> өндөр азотот (NH₄⁺ + NO₃⁻) давсны найрлага; сахароз 20–30 г/л (нүүрсустөрөгчийн эх үүсвэр, осмосын потенциал), агар 6–8 г/л, pH 5.7–5.8 (автоклавын өмнө).</p>" +
      "<p><b>Үржүүлгийн коэффициент:</b> m = шинэ найлзуур/эксплант нэг цикл (3–5 долоо хоног). n цикл дараа N = N₀·mⁿ — экспоненциал олшролын үндэс. Практикт бохирдол, гипергидрат, сонголтын алдагдлаар бодит гарц багасна.</p>" +
      "<p><b>Гипергидрат (витрификаци):</b> өндөр цитокинин, бага агар (өндөр усны потенциал), савны агаар солилцоо муу үед навч шилэрхэг болж, фотосинтез ба хатууруулалтын амьдрах чадвар унана.</p>" +
      "<p><b>Соматик хувирал:</b> удаан хугацааны каллусын өсгөвөр ба олон цикл дэд өсгөвөр нь генетик тогтворгүй байдлыг нэмэгдүүлдэг тул үйлдвэрлэлд 6–8 циклийн хязгаар тавьдаг.</p>",
    safety: "Автоклав: даралт тэглэгдсэний дараа л нээнэ, халуун саванд бээлий хэрэглэнэ. Ламинар шүүгээнд спиртэн дэн, 70 % этанолтой ажиллахад гал түймрийн аюул — шатаах ба спиртийг хольж болохгүй, ариутгагчийг хаалттай байлга. Ургалтын зохицуулагчийг нунтаг хэлбэрээр жинлэхдээ амны хаалт, бээлий; уусмалыг хөргөгчид, тэмдэглэгээтэй хадгална. Бохирдсон өсгөврийг нээлгүй автоклавдаж устгана.",
    steps: ["MS орчны найрлага, pH, PGR-ийг тогтоож автоклавдана", "Асептик нөхцөлд эксплант тарина", "4 долоо хоног өсгөж морфогенезийг тодорхойлно", "Дэд өсгөвөр хийж үржүүлгийн коэффициентийг хэмжинэ", "Үндэсжүүлэх орчинд шилжүүлнэ", "Хүлэмжид хатууруулж амьдрах чадварыг үнэлнэ"],
    params: [
      { k: "sp", n: "Ургамлын зүйл", opts: Object.entries(SP).map(([k, v]) => [k, v.n]), v: "pot" },
      { k: "naa", n: "Ауксин (NAA)", u: "мг/л", min: 0, max: 3, step: 0.05, v: 0.1 },
      { k: "bap", n: "Цитокинин (BAP)", u: "мг/л", min: 0, max: 5, step: 0.1, v: 1.0 },
      { k: "suc", n: "Сахароз", u: "г/л", min: 0, max: 60, step: 2, v: 30 },
      { k: "agar", n: "Агар", u: "г/л", min: 3, max: 12, step: 0.5, v: 7 },
      { k: "pH", n: "Орчны pH", min: 4.0, max: 7.0, step: 0.05, v: 5.7 },
      { k: "light", n: "Гэрлийн үргэлжлэл", u: "ц/хоног", min: 0, max: 24, step: 1, v: 16 },
      { k: "asep", n: "Асептикийн чанар", u: "%", min: 50, max: 100, step: 1, v: 95 },
    ],
    actions: [{ k: "prep", n: "Орчин бэлтгэх", pri: true, icon: "drop" }, { k: "plant", n: "Эксплант тарих", icon: "plus" },
      { k: "grow", n: "4 долоо хоног", icon: "zap" }, { k: "sub", n: "Дэд өсгөвөр", icon: "shuffle" },
      { k: "root", n: "Үндэсжүүлэх", icon: "check" }, { k: "acc", n: "Хатууруулах", icon: "eye" }, { k: "new", n: "Эхнээс", icon: "reset" }],
    chart: { x: "Дэд өсгөврийн цикл", y: "Ургамлын тоо", type: "both", logy: true, series: [{ n: "Нийт ургамал", c: "#16a34a" }, { n: "Алдагдал", c: "#e11d48" }] },
    cols: ["Цикл", "NAA", "BAP", "BAP/NAA", "Морфогенез", "m", "Ургамал, ш", "Бохирдол, %"],
    view: { pos: [0.6, 5.8, 11.4], target: [0.1, 2.0, -0.8] },
    reset() {
      seed = newSeed(); stage = "none"; cyc = 0; plants = 1; contam = 0; hist = []; last = null; root = null; acc2 = null;
      X.clearRows(); X.result(null); X.plotClear(); draw3D(); drawPanel();
    },
    onParam() { dirty = true; },
    onAction(k) {
      if (k === "prep") prep();
      else if (k === "plant") plant();
      else if (k === "grow") grow();
      else if (k === "sub") sub();
      else if (k === "root") rooting();
      else if (k === "acc") acclim();
      else if (k === "new") { seed = newSeed(); stage = "none"; cyc = 0; plants = 1; contam = 0; hist = []; root = null; acc2 = null; X.clearRows(); X.result(null); X.plotClear(); draw3D(); drawPanel(); }
      dirty = true;
    },
    tick(dt) { if (dirty && g6(dt)) { dirty = false; draw3D(); drawPanel(); } },
    read() {
      const R = resp();
      return [["Морфогенез", MN[R.morph]], ["BAP/NAA", R.a > 0.001 ? nf(R.rho, 1) : "∞"],
        ["Коэф. m", R.morph === "shoot" ? nf(R.m, 2) : "—"], ["Цикл", cyc], ["Ургамал", grp(plants)],
        ["Гипергидрат", pct(R.hyper, 0)], ["Бохирдол", `${contam} / ${NJ}`]];
    },
    busy: () => false,
    snap: () => ({ seed, stage, cyc, plants, contam, root: root ? root.pct : null, acc: acc2 ? acc2.surv : null, nh: hist.length }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = (+s.seed >>> 0) || seed;
      stage = ["none", "medium", "planted", "grown", "rooted", "acclim"].includes(s.stage) ? s.stage : "none";
      cyc = sInt(s.cyc, 0, 500, 0); plants = sInt(s.plants, 0, 2e6, 1); contam = sInt(s.contam, 0, NJ, 0);
      root = s.root == null ? null : { pct: sNum(s.root, 0, 1, 0.5), n: Math.round(plants * sNum(s.root, 0, 1, 0.5)) };
      acc2 = s.acc == null ? null : { surv: sNum(s.acc, 0, 1, 0.8), n: Math.round((root ? root.n : plants) * sNum(s.acc, 0, 1, 0.8)) };
      if (!hist.length || hist[hist.length - 1][0] !== cyc) hist.push([cyc, Math.max(1, plants), 1]);
      draw3D(); drawPanel(); setChart();
    },
    dispose() { },
  };
  return I;
};

/* ======================= dsp — доод урсгал: центрифуг (Σ), TFF, хроматограф ======================= */
M.dsp = (X) => {
  const P = X.p;
  const CELL = { yeast: ["Мөөгөнцөр (d ≈ 5 мкм)", 5e-6, 1100], bact: ["Нян (d ≈ 1 мкм)", 1e-6, 1080], mam: ["Хөхтөн эс (d ≈ 15 мкм)", 15e-6, 1050] };
  const DF = { Vb: 100, Xg: 25, ti: 1.2, Qc: 300, rpm: 8000, TMP: 1.0, VCF: 8, DV: 5, load: 80, flow: 150, thr: 15 };
  const pn = (k) => { const v = +P[k]; return Number.isFinite(v) ? v : DF[k]; };
  const cell = () => CELL[pickKey(CELL, P.cell, "yeast")];
  const MU = 0.0015, RHO = 1010, G = 9.81, CV = 0.5, BEDH = 20;   // орчны зуурамтгай чанар, нягт; баганын эзлэхүүн (л), өндөр (см)
  const S_PROD = 0.02;                                             // мембраны шүүлтийн коэффициент (бүтээгдэхүүн саатна)
  let seed = 1, st = null, anim = null, dirty = true, chrom = null;
  const g6 = gate(6);

  /* ---- 1. Центрифуг: Σ-онол ---- */
  function sigma() {
    const w = clamp(pn("rpm"), 1000, 15000) * TAU / 60, n = 60, r1 = 0.04, r2 = 0.11, th = Math.PI / 4;
    return 2 * Math.PI * w * w * n * (r2 ** 3 - r1 ** 3) / (3 * G * Math.tan(th));   // м²
  }
  function centrifuge() {
    const C = cell(), d = C[1], rhoP = C[2];
    const vg = d * d * (rhoP - RHO) * G / (18 * MU);              // Стоксын тунах хурд, м/с
    const Q = clamp(pn("Qc"), 10, 2000) / 1000 / 3600;            // м³/с
    const Sg = sigma(), clar = clamp(vg * Sg / Math.max(1e-12, Q), 0, 0.999);
    const V0 = clamp(pn("Vb"), 1, 2000), Xc = clamp(pn("Xg"), 0, 100), ti = clamp(pn("ti"), 0.05, 20);
    const solidsV = Xc / 1000 / 0.25;                              // эзлэхүүний эзлэх хувь (нойтон биомасс ≈ 25 % хуурай)
    const pelletV = V0 * solidsV * clar * 1.35;                    // шаварт үлдэх шингэн
    const Vout = Math.max(0.1, V0 - pelletV);
    const prod0 = V0 * ti, prod = prod0 * (1 - pelletV / V0);
    const hcpIn = Xc * V0 * 0.06 * (1 - clar) + V0 * ti * 0.8;     // эс задралын уураг + орчны уураг (г)
    return { vg, Sg, Q, clar, V0, Vout, prod0, prod, y: prod / prod0, hcp: hcpIn, pur: prod / (prod + hcpIn) };
  }
  /* ---- 2. TFF: урсгал, концентрац, диафильтрац ---- */
  function tff(c) {
    const A = 2.0, Rm = 2.2e11, TMP = clamp(pn("TMP"), 0.1, 3) * 1e5;
    const cf = clamp(pn("VCF"), 1, 30), DV = clamp(pn("DV"), 0, 12);
    const Cb = c.prod / c.Vout * cf, Cw = 120;                      // туйлшралын давхарга (г/л)
    const kmt = 2.2e-6;                                             // массын дамжуулалтын коэффициент (м/с)
    const Jd = TMP / (MU * Rm), Jl = kmt * Math.log(Math.max(1.05, Cw / Math.max(0.1, Cb)));
    const J = Math.min(Jd, Jl) * 3600 * 1000;                       // л/(м²·ц) → LMH
    const Vr = c.Vout / cf, Vp = c.Vout - Vr;
    const yC = cf > 1 ? (1 / cf) ** S_PROD : 1;
    const yD = Math.exp(-DV * S_PROD);
    const prod = c.prod * yC * yD;
    const hcp = c.hcp * (1 / cf) ** 0.35 * Math.exp(-DV * 0.75) * (Vr / Math.max(1e-6, c.Vout)) * cf;
    const tH = J > 0 ? (Vp + Vr * DV) / (J * A) : Infinity;
    return { J, Jd: Jd * 3600 * 1000, Jl: Jl * 3600 * 1000, Vr, Vp, prod, y: prod / Math.max(1e-9, c.prod), hcp, pur: prod / (prod + hcp), tH, cf, DV, lim: Jl < Jd };
  }
  /* ---- 3. Хроматограф: оргилууд, Rs, цуглуулах цонх ---- */
  function chromat(t) {
    const u = clamp(pn("flow"), 20, 600), DBC = 45;                  // динамик багтаамж, г/л давирхай
    const HETP = 0.015 + 0.00028 * u * 60 / 60;                      // см (ван Деемтерийн хялбар хэлбэр)
    const Npl = Math.max(20, BEDH / HETP);
    const loadPct = clamp(pn("load"), 5, 180) / 100, cap = DBC * CV;
    const loaded = Math.min(t.prod, cap * loadPct);
    const bt = Math.max(0, t.prod - cap) ;                           // багтаамж хэтэрсэн — нэвчилт
    const bound = Math.min(loaded, cap) * (loadPct > 1 ? 1 / loadPct : 1);
    const peaks = [
      { n: "Хольц 1 (HCP)", tr: 2.0, m: t.hcp * 0.55, c: "#f59e0b" },
      { n: "Бүтээгдэхүүн", tr: 3.6, m: bound, c: "#22c55e" },
      { n: "Хольц 2 (агрегат)", tr: 5.0, m: t.hcp * 0.3, c: "#e11d48" },
    ];
    peaks.forEach((p) => (p.s = p.tr / Math.sqrt(Npl)));
    const sig = (v) => peaks.map((p) => p.m / (p.s * Math.sqrt(TAU)) * Math.exp(-(((v - p.tr) / p.s) ** 2) / 2));
    const NSTEP = 400, v0 = 0.5, v1 = 7, dv = (v1 - v0) / NSTEP, tr = [], tot = [];
    for (let i = 0; i <= NSTEP; i++) { const v = v0 + i * dv, s = sig(v); tr.push([v, s]); tot.push(s[0] + s[1] + s[2]); }
    const mx = Math.max(1e-9, ...tot), th = mx * clamp(pn("thr"), 1, 60) / 100;
    let a = -1, b = -1;
    for (let i = 0; i <= NSTEP; i++) { const v = v0 + i * dv; if (Math.abs(v - peaks[1].tr) < peaks[1].s * 4 && tot[i] >= th) { if (a < 0) a = i; b = i; } }
    let col = [0, 0, 0];
    if (a >= 0) for (let i = a; i <= b; i++) for (let k = 0; k < 3; k++) col[k] += tr[i][1][k] * dv;
    const prod = col[1], imp = col[0] + col[2];
    const rs12 = 2 * (peaks[1].tr - peaks[0].tr) / (4 * peaks[0].s + 4 * peaks[1].s);
    const rs23 = 2 * (peaks[2].tr - peaks[1].tr) / (4 * peaks[1].s + 4 * peaks[2].s);
    return { peaks, Npl, HETP, tr, tot, mx, th, a, b, v0, dv, prod, imp, bt, cap, loadPct,
      y: t.prod > 0 ? prod / t.prod : 0, pur: prod + imp > 0 ? prod / (prod + imp) : 0, rs12, rs23, Vc: a >= 0 ? (b - a) * dv * CV : 0 };
  }

  /* ---- 3D ---- */
  const cen = new T.Group(); X.add(cen, -3.6, 0, -0.8);
  cen.add(X.cyl(0.95, 1.0, 1.5, "#cbd5e1", { m: 0.75, r: 0.3 }));
  const cenTop = X.lathe([[0.95, 0], [0.7, 0.35], [0.26, 0.6], [0.2, 0.75]], "#94a3b8", { seg: 28 }); cenTop.position.y = 1.5; cen.add(cenTop);
  const cenRot = new T.Group(); cenRot.position.y = 1.52; cen.add(cenRot);
  for (let i = 0; i < 8; i++) { const d2 = X.cyl(0.52 - i * 0.03, 0.56 - i * 0.03, 0.03, "#e2e8f0", { m: 0.9, r: 0.2 }); d2.position.y = 0.06 * i; cenRot.add(d2); }
  cen.add(X.cyl(0.14, 0.14, 0.9, "#64748b", { m: 0.8 }));
  X.tag(cen, "Дискэн центрифуг (Σ-онолоор масштаблана)");
  const feedT = X.vessel("cyl", { r: 0.62, h: 1.5, color: "#d8c89a", op: 0.55, level: 0.7 }); X.add(feedT.g, -5.4, 0, 0.9); X.tag(feedT.g, "Ферментацийн шингэн (ялгах түүхий эд)");
  const skid = new T.Group(); X.add(skid, -0.4, 0, -0.8);
  skid.add(X.box(2.0, 0.14, 1.4, "#94a3b8", { m: 0.6 }));
  for (let i = 0; i < 3; i++) { const cas = X.rbox(1.1, 0.22, 0.8, 0.04, "#475569", { m: 0.5 }); cas.position.set(0, 0.42 + i * 0.3, 0); skid.add(cas); }
  const pmp = X.cyl(0.26, 0.26, 0.3, "#1f2937", { m: 0.6 }); pmp.position.set(-0.75, 0.14, 0.4); skid.add(pmp);
  X.tag(skid, "Тангенциал урсгалт шүүлтүүр (TFF) ба диафильтрац");
  const retT = X.vessel("cyl", { r: 0.4, h: 1.1, color: "#cfe3f7", op: 0.6, level: 0.5 }); X.add(retT.g, 0.9, 0, 0.6); X.tag(retT.g, "Ретентат (концентрат)");
  const perT = X.vessel("cyl", { r: 0.4, h: 1.1, color: "#e2e8f0", op: 0.5, level: 0.25 }); X.add(perT.g, 1.8, 0, 0.6); X.tag(perT.g, "Пермеат (шүүгдэс)");
  const colG = new T.Group(); X.add(colG, 3.4, 0, -0.6);
  colG.add(X.cyl(0.42, 0.42, 0.14, "#334155", { m: 0.6 }));
  const glass = X.cyl(0.36, 0.36, 2.6, X.glass()); glass.position.y = 0.14; glass.renderOrder = 2; colG.add(glass);
  const bed = X.cyl(0.33, 0.33, 2.0, "#e7e5e4", { r: 0.9 }); bed.position.y = 0.2; colG.add(bed);
  const band = X.cyl(0.335, 0.335, 0.22, "#22c55e", { r: 0.6, op: 0.9 }); band.position.y = 2.0; band.visible = false; colG.add(band);
  const adapt = X.cyl(0.4, 0.4, 0.12, "#334155", { m: 0.6 }); adapt.position.y = 2.72; colG.add(adapt);
  const uv = X.device({ w: 1.4, h: 0.9, d: 1.0, color: "#1f2937", label: "UV 280 нм", labelY: -0.3,
    screen: { w: 0.9, h: 0.3, y: 0.12, bg: "#071018", fg: "#7dffb2", init: ["0 mAU"] } });
  X.add(uv.g, 4.9, 0.45, 0.2); X.tag(uv.g, "UV илрүүлэгч (A280) ба фракц цуглуулагч");
  const pnl = panel(X, 4.6, 2.6, 1.1, { px: 1040 }); X.add(pnl.g, 0.6, 0, -3.4);

  function draw3D() {
    feedT.setLevel(st && st.c ? 0.25 : 0.7);
    retT.setLevel(st && st.t ? clamp(0.2 + 0.5 / Math.max(1, st.t.cf) * 2, 0.1, 0.85) : 0.1);
    perT.setLevel(st && st.t ? 0.75 : 0.12);
    band.visible = !!(anim && anim.k === "chrom");
    if (anim && anim.k === "chrom") band.position.y = lerp(2.1, 0.25, clamp(anim.t / anim.dur, 0, 1));
    uv.scr?.set([st && st.q ? `${grp(st.q.mx * 100)} mAU` : "0 mAU"]);
  }
  function drawPanel() {
    pnl.scr.set((c, W, H) => {
      head(c, W, "ДООД УРСГАЛЫН ТРЕЙН", st && st.q ? `Rs = ${nf(st.q.rs12, 2)} / ${nf(st.q.rs23, 2)}` : "хроматограф хийгээгүй", { H });
      const bx = 56, by = 66, bw = W * 0.56, bh = H - 126;
      frame(c, [bx, by, bw, bh], { x: "Элюцийн эзлэхүүн, баганын эзлэхүүн (CV)", y: "A280" });
      const q = st && st.q;
      if (q) {
        const ym = q.mx * 1.12;
        [0, 1, 2].forEach((k) => curve(c, q.tr.map((p) => [p[0], p[1][k]]), [bx, by, bw, bh], [q.v0, 7], [0, ym], { c: q.peaks[k].c, w: 2.2 }));
        curve(c, q.tr.map((p, i) => [p[0], q.tot[i]]), [bx, by, bw, bh], [q.v0, 7], [0, ym], { c: "#cbd5e1", w: 1.4 });
        const ty = by + bh - clamp(q.th / ym, 0, 1) * bh;
        c.strokeStyle = "#fbbf24"; c.setLineDash([6, 4]); c.lineWidth = 2; c.beginPath(); c.moveTo(bx, ty); c.lineTo(bx + bw, ty); c.stroke(); c.setLineDash([]);
        if (q.a >= 0) {
          const xa = bx + (q.v0 + q.a * q.dv - q.v0) / (7 - q.v0) * bw, xb = bx + (q.v0 + q.b * q.dv - q.v0) / (7 - q.v0) * bw;
          c.fillStyle = "rgba(34,197,94,0.18)"; c.fillRect(xa, by, Math.max(2, xb - xa), bh);
          txt(c, `цуглуулах ${nf(q.Vc, 2)} л`, (xa + xb) / 2, by + 16, { f: F(13, 700), c: "#86efac", a: "center" });
        }
        q.peaks.forEach((p, i) => { c.fillStyle = p.c; c.fillRect(bx + 10 + i * 150, by + bh - 20, 11, 11); txt(c, p.n, bx + 25 + i * 150, by + bh - 14, { f: F(12, 700), c: "#cbd5e1" }); });
      } else txt(c, "Хроматографын шатыг ажиллуулна уу", bx + 14, by + 24, { f: F(15, 600), c: "#475569" });
      const rx = bx + bw + 24, rw = W - rx - 20;
      const rows = [];
      if (st && st.c) rows.push(["Σ (центрифуг)", `${grp(st.c.Sg)} м²`], ["v_g (Стокс)", `${sci(st.c.vg, 2)} м/с`], ["Цэвэршүүлэлт", pct(st.c.clar, 1)], ["Центрифуг гарц", pct(st.c.y, 1)]);
      if (st && st.t) rows.push(["Урсгал J", `${nf(st.t.J, 0)} LMH`], ["Хязгаарлалт", st.t.lim ? "туйлшрал" : "мембран"], ["VCF / DV", `${nf(st.t.cf, 1)} / ${nf(st.t.DV, 1)}`], ["TFF гарц", pct(st.t.y, 1)]);
      if (st && st.q) rows.push(["Таваг N", grp(st.q.Npl)], ["HETP", `${nf(st.q.HETP * 10, 2)} мм`], ["Хром. гарц", pct(st.q.y, 1)], ["Цэвэршил", pct(st.q.pur, 1)]);
      if (!rows.length) rows.push(["Төлөв", "эхлээгүй"]);
      rows.forEach((q2, i) => kv(c, q2[0], q2[1], rx, 74 + i * 25, rw, { kf: F(14, 600), vf: F(16) }));
      if (st && st.c && st.t && st.q) {
        const y = 74 + rows.length * 25 + 14;
        txt(c, `Нийт гарц ${pct(st.c.y * st.t.y * st.q.y, 1)}`, rx, y, { f: F(17, 800), c: "#5eead4" });
      }
    });
  }
  function setChart() {
    const q = st && st.q;
    X.chartCfg({ x: "Элюцийн эзлэхүүн, CV", y: "A280 дохио", type: "line", xr: [0.5, 7],
      series: [{ n: "Хольц 1 (HCP)", c: "#f59e0b" }, { n: "Бүтээгдэхүүн", c: "#16a34a" }, { n: "Хольц 2", c: "#e11d48" }],
      lines: q ? [{ y: q.th, n: "цуглуулах босго", c: "#fbbf24" }] : [] });
    if (!q) { X.plotClear(); return; }
    [0, 1, 2].forEach((k) => X.plotSet(k, q.tr.map((p) => [p[0], p[1][k]])));
  }

  /* ---- үйлдлүүд ---- */
  function runCent() {
    const c = centrifuge();
    st = { c, t: null, q: null }; chrom = null; anim = { k: "cent", t: 0, dur: 2.2 };
    X.row(["Ферментацийн шингэн", nf(c.V0, 1), nf(c.prod0, 1), "100", nf(c.prod0 / (c.prod0 + c.hcp) * 100, 1), "100"]);
    X.row(["Центрифуг (цэвэршүүлэлт)", nf(c.Vout, 1), nf(c.prod, 1), nf(c.y * 100, 1), nf(c.pur * 100, 1), nf(c.y * 100, 1)]);
    X.step(0); draw3D(); drawPanel();
    X.result(`<b>Дискэн центрифуг (Σ-онол):</b> Σ = 2πω²n(r₂³−r₁³)/(3g·tanθ) = <b>${grp(c.Sg)} м²</b> (${nf(pn("rpm"), 0)} эрг/мин). ` +
      `Стоксын тунах хурд v<sub>g</sub> = d²(ρ<sub>p</sub>−ρ)g/18µ = ${sci(c.vg, 2)} м/с. ` +
      `Цэвэршүүлэлт = v<sub>g</sub>·Σ/Q = <b>${pct(c.clar, 1)}</b> (Q = ${nf(pn("Qc"), 0)} л/ц). ` +
      `${c.clar > 0.98 ? "Бараг бүрэн тунгалагжсан." : "Эс дутуу салсан — Q-г бууруулах эсвэл эргэлтийг нэмэх хэрэгтэй."} ` +
      `<br>Бүтээгдэхүүний гарц ${pct(c.y, 1)} (алдагдал нь шаварт үлдсэн шингэнээс — шаврыг угаах (resuspension-wash) замаар сэргээнэ). Масштаб өсгөхөд <b>Q/Σ = const</b> шалгуурыг баримтална.`);
  }
  function runTff() {
    if (!st || !st.c) { X.note("Эхлээд центрифугээр тунгалагжуул", true); return; }
    const t = tff(st.c);
    st.t = t; st.q = null; anim = { k: "tff", t: 0, dur: 2.2 };
    X.row(["TFF концентрац + диафильтрац", nf(t.Vr, 2), nf(t.prod, 1), nf(t.y * 100, 1), nf(t.pur * 100, 1), nf(st.c.y * t.y * 100, 1)]);
    X.step(1); draw3D(); drawPanel();
    X.result(`<b>Тангенциал урсгалт шүүлт:</b> урсгал J = min(TMP/(µ·R<sub>m</sub>), k·ln(C<sub>w</sub>/C<sub>b</sub>)) = <b>${nf(t.J, 0)} л/(м²·ц)</b> ` +
      `(даралтаар хязгаарлагдсан ${nf(t.Jd, 0)}, туйлшралаар ${nf(t.Jl, 0)}) — одоогийн горимд <b>${t.lim ? "концентрацийн туйлшрал" : "мембраны эсэргүүцэл"}</b> хязгаарлагч. ` +
      `<br>VCF = ${nf(t.cf, 1)} → ретентат ${nf(t.Vr, 2)} л; ${nf(t.DV, 1)} диаэзлэхүүн давсгүйжүүлэлт: жижиг хольц e<sup>−N</sup> = ${pct(Math.exp(-t.DV), 1)} хүртэл буурна. ` +
      `Бүтээгдэхүүний гарц ${pct(t.y, 1)} (шүүлтийн коэффициент S = ${S_PROD} — мембран бүрэн саатуулахгүй). Цаг хугацаа ≈ ${nf(t.tH, 1)} ц (2 м² касет).`);
  }
  function runChrom() {
    if (!st || !st.t) { X.note("Эхлээд TFF хий", true); return; }
    const q = chromat(st.t);
    st.q = q; chrom = q; anim = { k: "chrom", t: 0, dur: 3.0 };
    X.row(["Хроматограф (bind-elute)", nf(q.Vc, 2), nf(q.prod, 1), nf(q.y * 100, 1), nf(q.pur * 100, 1), nf(st.c.y * st.t.y * q.y * 100, 1)]);
    X.step(2); setChart(); draw3D(); drawPanel();
    X.result(`<b>Хроматографын ялгалт:</b> N = L/HETP = <b>${grp(q.Npl)} таваг</b> (HETP = ${nf(q.HETP * 10, 2)} мм, ${nf(pn("flow"), 0)} см/ц). ` +
      `R<sub>s</sub> = 2Δt<sub>R</sub>/(w₁+w₂): хольц 1 ↔ бүтээгдэхүүн <b>${nf(q.rs12, 2)}</b>, бүтээгдэхүүн ↔ хольц 2 <b>${nf(q.rs23, 2)}</b> ` +
      `(${Math.min(q.rs12, q.rs23) >= 1.5 ? "суурь хүртэл салсан (Rs ≥ 1.5, USP <621>)" : "бүрэн салаагүй — урсгалыг бууруулах, градиентийг уртасгах эсвэл давирхайгаа солих"}). ` +
      `<br>Ачаалал ${nf(q.loadPct * 100, 0)} % DBC${q.bt > 0.01 ? ` — багтаамж хэтэрч ${nf(q.bt, 2)} г нэвчсэн (breakthrough)` : ""}; цуглуулах босго ${nf(pn("thr"), 0)} % → ${nf(q.Vc, 2)} л фракц. ` +
      `Гарц ${pct(q.y, 1)}, цэвэршил ${pct(q.pur, 1)} — <b>босго бага бол гарц өснө, цэвэршил буурна</b> (гарц–цэвэршлийн солилцоо).`);
  }
  function balance() {
    if (!st || !st.c || !st.t || !st.q) { X.note("Гурван шатыг бүгдийг ажиллуул", true); return; }
    const tot = st.c.y * st.t.y * st.q.y, pf = st.q.pur / Math.max(1e-6, st.c.pur);
    X.bars([["Центрифуг", st.c.y * 100, "#38bdf8"], ["TFF", st.c.y * st.t.y * 100, "#a855f7"], ["Хроматограф", tot * 100, "#22c55e"]]);
    X.step(3); drawPanel();
    X.result(`<b>Материалын баланс (нэгтгэсэн):</b> ${nf(st.c.prod0, 1)} г-аас эцсийн бүтээгдэхүүн <b>${nf(st.c.prod0 * tot, 2)} г</b>. ` +
      `Нийт гарц = ${pct(st.c.y, 2)} × ${pct(st.t.y, 2)} × ${pct(st.q.y, 2)} = <b>${pct(tot, 1)}</b>. ` +
      `Цэвэршил ${pct(st.c.pur, 1)} → ${pct(st.q.pur, 1)}, цэвэршүүлэлтийн коэффициент <b>${nf(pf, 1)}×</b>. ` +
      `<br>Үе шат бүрийн гарц үржигдэх тул 4 шатны 90 % нь нийт 65 % болдог — DSP-д шатын тоог багасгах нь гол зарчим. ` +
      `${tot < 0.5 ? "Одоогийн трейний нийт гарц 50 %-аас бага — хамгийн их алдагдалтай шатыг (харьцуулалтыг баганан график дээр хар) эхлээд сайжруул." : "Нийт гарц үйлдвэрлэлийн зорилтод (≥ 50 %) нийцэж байна."}`);
  }

  const I = {
    title: "Биопроцессын доод урсгал: центрифуг, мембран шүүлт, хроматограф",
    goal: "Ферментацийн шингэнээс <b>Σ-онолоор</b> эсийг тунгалагжуулж, <b>TFF-ээр</b> концентрац ба диафильтрац хийж, <b>хроматографаар</b> ялгаж цэвэршүүлэх; шат бүрийн <b>гарц, цэвэршил</b>-ийг хэмжиж нэгтгэсэн материалын балансаар процессын хязгаарлагчийг тогтоох.",
    kit: ["Дискэн центрифуг (Σ хүчин зүйлтэй)", "TFF касет (30 кДа, 2 м²), шахуурга, даралтын хэмжүүр", "Хроматографын багана (0.5 л), AKTA төрлийн систем", "UV 280 нм илрүүлэгч, фракц цуглуулагч", "Буфер бэлтгэх сав, дамжуулал хэмжигч", "Уургийн тоон шинжилгээ, HCP ELISA"],
    theory: "<p><b>Σ-онол (Ambler, 1959):</b> Q/Σ = const — төрөл бүрийн центрифугийг харьцуулж, масштаб өсгөх үндэс. Дискэн центрифугт Σ = 2πω²n(r₂³−r₁³)/(3g·tanθ). Тунгалагжилт ≈ v<sub>g</sub>Σ/Q, Стоксоор v<sub>g</sub> = d²(ρ<sub>p</sub>−ρ)g/(18µ) — жижиг эс (нян) салгахад хамаагүй их Σ шаардана.</p>" +
      "<p><b>TFF:</b> J = TMP/(µ(R<sub>m</sub>+R<sub>c</sub>)); өндөр концентрацад туйлшралын хязгаарт J = k·ln(C<sub>w</sub>/C<sub>b</sub>) болж даралтаас хамаарахаа болино. Диафильтрац: N диаэзлэхүүнд жижиг хольц e<sup>−N</sup> дахин буурна; бүтээгдэхүүний алдагдал e<sup>−N·S</sup> (S — шүүлтийн коэффициент).</p>" +
      "<p><b>Хроматограф:</b> N = L/HETP, HETP = A + B/u + C·u (ван Деемтер). Ялгалт R<sub>s</sub> = 2(t<sub>R2</sub>−t<sub>R1</sub>)/(w₁+w₂); R<sub>s</sub> ≥ 1.5 бол суурь хүртэл салсан (USP &lt;621&gt;). Динамик багтаамж DBC (г/л давирхай) нь ачааллын хязгаар — хэтрэвэл нэвчилт (breakthrough).</p>" +
      "<p><b>Гарц–цэвэршлийн солилцоо:</b> фракцын цонхыг өргөсгөх (босго бууруулах) бүр гарц өсөж цэвэршил буурна. Нийт гарц = Π(шатуудын гарц) тул шатын тоог багасгах нь DSP-ийн зардлыг хамгийн их бууруулдаг.</p>",
    safety: "Центрифугийн ротор тэнцвэргүй бол эрсдэлтэй — ачааллыг тэнцүүлж, бүрэн зогссоны дараа нээнэ. Өндөр даралтын TFF шугам, хроматографын баганын хязгаарын даралтыг хэтрүүлэхгүй; агаарын бөмбөлөг оруулахгүй. Буфер, цэвэрлэгээний NaOH/хүчилтэй ажиллахад нүүр, нүдний хамгаалалт. Биологийн материалыг BSL-1 дүрмээр, бүх шингэн хаягдлыг халдваргүйжүүлж устгана.",
    steps: ["Түүхий эдийн эзлэхүүн, биомасс, титрыг тогтооно", "Центрифугийн Q, эргэлтийг сонгож тунгалагжуулна", "TFF-ээр концентрац, диафильтрац хийнэ", "Хроматографаар ялгаж фракцын цонхыг сонгоно", "Нэгтгэсэн материалын балансыг гаргана"],
    params: [
      { k: "cell", n: "Эсийн төрөл", opts: Object.entries(CELL).map(([k, v]) => [k, v[0]]), v: "yeast" },
      { k: "Vb", n: "Шингэний эзлэхүүн", u: "л", min: 10, max: 1000, step: 10, v: 100 },
      { k: "Xg", n: "Биомасс", u: "г/л", min: 2, max: 80, step: 1, v: 25 },
      { k: "ti", n: "Бүтээгдэхүүний титр", u: "г/л", min: 0.1, max: 10, step: 0.1, v: 1.2 },
      { k: "Qc", n: "Центрифугийн хоолойн урсгал Q", u: "л/ц", min: 20, max: 1500, step: 10, v: 300 },
      { k: "rpm", n: "Центрифугийн эргэлт", u: "эрг/мин", min: 2000, max: 14000, step: 500, v: 8000 },
      { k: "TMP", n: "Мембраны даралт TMP", u: "бар", min: 0.2, max: 3, step: 0.1, v: 1.0 },
      { k: "VCF", n: "Концентрацийн коэф. VCF", min: 1, max: 25, step: 1, v: 8 },
      { k: "DV", n: "Диаэзлэхүүн", min: 0, max: 12, step: 0.5, v: 5 },
      { k: "load", n: "Баганын ачаалал (DBC-ийн)", u: "%", min: 10, max: 160, step: 5, v: 80 },
      { k: "flow", n: "Шугаман хурд", u: "см/ц", min: 30, max: 500, step: 10, v: 150 },
      { k: "thr", n: "Фракц цуглуулах босго", u: "%", min: 2, max: 50, step: 1, v: 15 },
    ],
    actions: [{ k: "cent", n: "Центрифуг", pri: true, icon: "play" }, { k: "tff", n: "TFF ба диафильтрац", icon: "drop" },
      { k: "chr", n: "Хроматограф", icon: "zap" }, { k: "bal", n: "Материалын баланс", icon: "check" }, { k: "new", n: "Эхнээс", icon: "reset" }],
    chart: { x: "Элюцийн эзлэхүүн, CV", y: "A280 дохио", type: "line", series: [{ n: "Хольц 1 (HCP)", c: "#f59e0b" }, { n: "Бүтээгдэхүүн", c: "#16a34a" }, { n: "Хольц 2", c: "#e11d48" }] },
    cols: ["Үе шат", "V, л", "Бүтээгдэхүүн, г", "Шатны гарц, %", "Цэвэршил, %", "Нийт гарц, %"],
    view: { pos: [0.4, 5.4, 9.4], target: [0.0, 1.2, -0.6] },
    reset() { seed = newSeed(); st = null; chrom = null; anim = null; X.clearRows(); X.result(null); X.plotClear(); draw3D(); drawPanel(); },
    onParam() { dirty = true; },
    onAction(k) {
      if (k === "cent") runCent();
      else if (k === "tff") runTff();
      else if (k === "chr") runChrom();
      else if (k === "bal") balance();
      else if (k === "new") { st = null; chrom = null; anim = null; X.clearRows(); X.result(null); X.plotClear(); draw3D(); drawPanel(); }
      dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      cenRot.rotation.y += dt * (anim && anim.k === "cent" ? 24 : 4);
      pmp.rotation.y += dt * (anim && anim.k === "tff" ? 10 : 1);
      if (anim) { anim.t += dt; if (anim.t >= anim.dur) anim = null; draw3D(); }
      if (dirty && g6(dt)) { dirty = false; drawPanel(); }
    },
    read() {
      const c = st && st.c, t = st && st.t, q = st && st.q;
      return [["Цэвэршүүлэлт", c ? pct(c.clar, 1) : "—"], ["Центрифуг гарц", c ? pct(c.y, 1) : "—"],
        ["Урсгал J", t ? nf(t.J, 0) : "—", "LMH"], ["TFF гарц", t ? pct(t.y, 1) : "—"],
        ["Таваг N", q ? grp(q.Npl) : "—"], ["Хром. гарц / цэвэршил", q ? `${pct(q.y, 0)} / ${pct(q.pur, 0)}` : "—"],
        ["Нийт гарц", c && t && q ? pct(c.y * t.y * q.y, 1) : "—"]];
    },
    busy: () => !!anim,
    snap: () => ({ seed, s: st ? { c: !!st.c, t: !!st.t, q: !!st.q } : null }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = (+s.seed >>> 0) || seed;
      if (!s.s || typeof s.s !== "object") { st = null; chrom = null; setChart(); draw3D(); drawPanel(); return; }
      const c = s.s.c ? centrifuge() : null, t = c && s.s.t ? tff(c) : null, q = t && s.s.q ? chromat(t) : null;
      st = c ? { c, t, q } : null; chrom = q;
      setChart(); draw3D(); drawPanel();
    },
    dispose() { },
  };
  return I;
};

/* ======================= enz — ферментийн кинетик: Михаэлис–Ментен, дарангуйлалын төрөл ======================= */
M.enz = (X) => {
  const P = X.p;
  // Km (мМ), kcat (1/с), оптимум pH ба T; субстратын цуваа (мМ)
  const EZ = {
    alp: { n: "Шүлтлэг фосфатаза — pNPP субстрат", Km: 0.12, kcat: 300, pH: 10.0, pK: [8.6, 11.2], Topt: 37, ser: [0.02, 0.04, 0.08, 0.16, 0.32, 0.64], pr: "p-нитрофенол", c: "#fde047" },
    bgal: { n: "β-галактозидаза — ONPG субстрат", Km: 0.25, kcat: 500, pH: 7.2, pK: [6.0, 8.6], Topt: 37, ser: [0.05, 0.1, 0.2, 0.4, 0.8, 1.6], pr: "o-нитрофенол", c: "#facc15" },
    inv: { n: "Инвертаза — сахароз", Km: 25, kcat: 100, pH: 4.6, pK: [3.4, 6.0], Topt: 55, ser: [4, 8, 16, 32, 64, 128], pr: "Глюкоз + фруктоз", c: "#fcd34d" },
    ure: { n: "Уреаза — мочевин", Km: 3.0, kcat: 2000, pH: 7.0, pK: [5.8, 8.2], Topt: 60, ser: [0.5, 1, 2, 4, 8, 16], pr: "NH₃ + CO₂", c: "#a7f3d0" },
  };
  const INH = { none: "Байхгүй", A: "Дээж A (үл мэдэгдэх)", B: "Дээж B (үл мэдэгдэх)", C: "Дээж C (үл мэдэгдэх)" };
  const TYP = { comp: "Өрсөлдөх (competitive)", uncomp: "Өрсөлдөхгүй-холбоот (uncompetitive)", noncomp: "Холимогүй (non-competitive)", mixed: "Холимог (mixed)" };
  const DF = { E: 10, I: 20, Tc: 37, pH: 7.4 };
  const pn = (k) => { const v = +P[k]; return Number.isFinite(v) ? v : DF[k]; };
  const ez = () => EZ[pickKey(EZ, P.enz, "alp")];
  let seed = 1, sec = {}, dataN = [], dataI = [], prof = { T: [], pH: [] }, dirty = true, verdictDone = false;
  const g6 = gate(6);

  function secrets() {
    const r = rng(seed ^ 0x3b9a), ts = shuffle(["comp", "uncomp", "noncomp", "mixed"], r);
    sec = { A: { t: ts[0], Ki: +nf(r.u(5, 30), 1) }, B: { t: ts[1], Ki: +nf(r.u(5, 30), 1) }, C: { t: ts[2], Ki: +nf(r.u(5, 30), 1) } };
  }
  /* ---- кинетикийн загвар ---- */
  function fT(E, Tc) {
    const R = 8.314, Ea = 52000, Tk = clamp(Tc, 0, 90) + 273.15, T0 = E.Topt + 273.15;
    const arr = Math.exp(-Ea / R * (1 / Tk - 1 / T0));
    const den = 1 + Math.exp((Tc - (E.Topt + 6)) / 2.2);               // дулааны идэвхгүйжилт
    return arr / den * (1 + Math.exp(-6 / 2.2));                       // T = T_opt үед 1 болгож хэвийн болгов
  }
  const fpH = (E, ph) => 1 / (1 + 10 ** (E.pK[0] - ph) + 10 ** (ph - E.pK[1])) * (1 + 10 ** (E.pK[0] - E.pH) + 10 ** (E.pH - E.pK[1]));
  function kin(S, withI, o = {}) {
    const E = o.E || ez(), Ec = clamp(o.Ec ?? pn("E"), 0.1, 200) / 1000;   // мкМ
    const Vmax = E.kcat * Ec * 60 / 1000 * fT(E, o.Tc ?? pn("Tc")) * fpH(E, o.ph ?? pn("pH"));   // мкмоль/(мин·мл)
    const key = pickKey(INH, P.inh, "none");
    let a = 1, ap = 1;
    if (withI && key !== "none" && sec[key]) {
      const s = sec[key], I = clamp(pn("I"), 0, 200);
      if (s.t === "comp") a = 1 + I / s.Ki;
      else if (s.t === "uncomp") ap = 1 + I / s.Ki;
      else if (s.t === "noncomp") { a = 1 + I / s.Ki; ap = 1 + I / s.Ki; }
      else { a = 1 + I / s.Ki; ap = 1 + I / (3 * s.Ki); }
    }
    const v = Vmax * S / (E.Km * a + S * ap);
    return { v, Vmax, a, ap, KmApp: E.Km * a / ap, VmaxApp: Vmax / ap };
  }
  function series(withI) {
    const E = ez(), r = rng(seed ^ (withI ? 0x77 : 0x11) ^ Math.round(pn("I") * 10 + pn("Tc") * 3 + pn("pH") * 7));
    return E.ser.map((S) => { const k = kin(S, withI); return [S, Math.max(1e-6, k.v * (1 + 0.035 * r.g()))]; });
  }
  function lbFit(d) {
    if (!d || d.length < 3) return null;
    const f = X.linfit(d.map(([S, v]) => [1 / S, 1 / v]));
    if (!f || !(f.b > 0)) return null;
    return { Vmax: 1 / f.b, Km: f.a / f.b, r2: f.r2, a: f.a, b: f.b };
  }

  /* ---- 3D: микротавган уншигч, 96 нүхт таваг ---- */
  const rd = X.device({ w: 3.4, h: 1.6, d: 2.4, color: "#e8edf3", label: "Микротавган уншигч (405 нм)", labelY: -0.56,
    screen: { w: 1.9, h: 0.5, y: 0.32, bg: "#071018", fg: "#7dffb2", init: ["Бэлэн"] } });
  X.add(rd.g, -1.4, 0.8, -1.4); X.tag(rd.g, "Кинетик горимд ажилладаг микротавган уншигч");
  const tray = X.rbox(2.2, 0.1, 1.5, 0.03, "#64748b", { m: 0.5 }); tray.position.set(0, -0.3, 1.25); rd.g.add(tray);
  const plate = new T.Group(); X.add(plate, 1.9, 0.12, 0.9); plate.rotation.y = 0.12;
  plate.add(X.rbox(2.7, 0.18, 1.85, 0.05, "#f8fafc", { r: 0.6 }));
  const wells = imesh(X, new T.CylinderGeometry(0.085, 0.085, 0.14, 12), new T.MeshStandardMaterial({ roughness: 0.35 }), 96, plate);
  const W0 = T ? X.col("#e2e8f0") : null;
  for (let i = 0; i < 96; i++) { const r0 = (i / 12) | 0, c0 = i % 12; put(wells, i, -1.21 + c0 * 0.22, 0.12, -0.72 + r0 * 0.23, 1, 1, 1); wells.setColorAt(i, W0); }
  wells.instanceMatrix.needsUpdate = true; if (wells.instanceColor) wells.instanceColor.needsUpdate = true;
  X.tag(plate, "96 нүхт таваг: субстратын цуваа × давталт");
  const mp = new T.Group(); X.add(mp, 4.0, 0.3, 1.2); mp.rotation.z = 0.25;
  mp.add(X.rbox(0.5, 1.5, 0.35, 0.08, "#0ea5e9", { r: 0.4 }));
  for (let i = 0; i < 8; i++) { const tip = X.cyl(0.05, 0.02, 0.4, "#e2e8f0", { op: 0.8 }); tip.rotation.x = Math.PI; tip.position.set(-0.18 + i * 0.05, -0.2, 0); mp.add(tip); }
  X.tag(mp, "8 сувгийн түүвэрлэгч");
  const res = X.rack(3, { gap: 0.8 }); X.add(res.g, -4.3, 0, 1.0);
  res.slots.forEach((s, i) => { const b = X.rbox(0.62, 0.3, 0.5, 0.05, ["#fef9c3", "#dbeafe", "#fee2e2"][i], { op: 0.85 }); b.position.set(s[0], 0.2, s[2]); res.g.add(b); });
  X.tag(res.g, "Субстрат, буфер, дарангуйлагчийн сав");
  const pnl = panel(X, 4.4, 2.6, 1.1, { px: 1020 }); X.add(pnl.g, 0.4, 0, -3.4);

  function paintPlate() {
    const E = ez();
    const col = X.col(E.c), mxv = Math.max(1e-6, ...dataN.map((d) => d[1]), ...dataI.map((d) => d[1]));
    for (let i = 0; i < 96; i++) {
      const r0 = (i / 12) | 0, c0 = i % 12;
      let v = 0;
      if (r0 < 2 && c0 < dataN.length) v = dataN[c0][1] / mxv;
      else if (r0 >= 2 && r0 < 4 && c0 < dataI.length) v = dataI[c0][1] / mxv;
      wells.setColorAt(i, v > 0 ? X.col(mix("#f1f5f9", E.c, clamp(v, 0, 1))) : W0);
    }
    if (wells.instanceColor) wells.instanceColor.needsUpdate = true;
    rd.scr?.set([dataN.length ? `${dataN.length} цэг уншив` : "Бэлэн", `${nf(pn("Tc"), 1)} °C  pH ${nf(pn("pH"), 1)}`]);
  }
  function drawPanel() {
    const E = ez(), k0 = kin(E.Km, false), fn = lbFit(dataN), fi = lbFit(dataI);
    pnl.scr.set((c, W, H) => {
      head(c, W, "ФЕРМЕНТИЙН КИНЕТИК", `${nf(fT(E, pn("Tc")), 2)}·γ(T) · ${nf(fpH(E, pn("pH")), 2)}·γ(pH)`, { H });
      const bx = 60, by = 70, bw = W * 0.5, bh = H - 130;
      const lb = P.view === "lb";
      frame(c, [bx, by, bw, bh], { x: lb ? "1/[S], 1/мМ" : "[S], мМ", y: lb ? "1/v" : "v₀" });
      if (lb) {
        const xs = E.ser.map((s) => 1 / s), xm = Math.max(...xs) * 1.15;
        const ys = [...dataN, ...dataI].map((d) => 1 / d[1]), ym = ys.length ? Math.max(...ys) * 1.2 : 1;
        [[dataN, "#2563eb"], [dataI, "#e11d48"]].forEach(([d, cc]) => {
          d.forEach(([S, v]) => { const x = bx + (1 / S) / xm * bw, y = by + bh - clamp((1 / v) / ym, 0, 1) * bh; c.fillStyle = cc; c.beginPath(); c.arc(x, y, 5, 0, TAU); c.fill(); });
          const f = lbFit(d);
          if (f) { const y0 = by + bh - clamp(f.b / ym, 0, 1) * bh, y1 = by + bh - clamp((f.a * xm + f.b) / ym, 0, 1) * bh;
            c.strokeStyle = cc; c.lineWidth = 2; c.beginPath(); c.moveTo(bx, y0); c.lineTo(bx + bw, y1); c.stroke(); }
        });
        txt(c, `${nf(xm, 1)}`, bx + bw, by + bh + 16, { f: F(12), c: "#64748b", a: "right" });
      } else {
        const Sm = E.ser[E.ser.length - 1] * 1.2, pts = [], ptsI = [];
        for (let i = 0; i <= 80; i++) { const S = Sm * i / 80; pts.push([S, kin(S, false).v]); ptsI.push([S, kin(S, true).v]); }
        const ym = Math.max(1e-6, ...pts.map((p) => p[1])) * 1.15;
        curve(c, pts, [bx, by, bw, bh], [0, Sm], [0, ym], { c: "#2563eb", w: 2.5 });
        if (pickKey(INH, P.inh, "none") !== "none") curve(c, ptsI, [bx, by, bw, bh], [0, Sm], [0, ym], { c: "#e11d48", w: 2.5 });
        [[dataN, "#2563eb"], [dataI, "#e11d48"]].forEach(([d, cc]) => d.forEach(([S, v]) => {
          const x = bx + clamp(S / Sm, 0, 1) * bw, y = by + bh - clamp(v / ym, 0, 1) * bh; c.fillStyle = cc; c.beginPath(); c.arc(x, y, 5, 0, TAU); c.fill(); }));
        const hy = by + bh - clamp(k0.Vmax / 2 / ym, 0, 1) * bh;
        c.strokeStyle = "#475569"; c.setLineDash([5, 5]); c.lineWidth = 1.5; c.beginPath(); c.moveTo(bx, hy); c.lineTo(bx + bw, hy); c.stroke(); c.setLineDash([]);
        txt(c, "V_max/2", bx + 6, hy - 12, { f: F(12, 700), c: "#94a3b8" });
      }
      const rx = bx + bw + 26, rw = W - rx - 20;
      const Ec = clamp(pn("E"), 0.1, 200) / 1000;
      const rows = [["Фермент", E.n.split(" — ")[0]], ["Бүтээгдэхүүн", E.pr], ["K_m (жинхэнэ)", `${nf(E.Km, 3)} мМ`],
        ["k_cat", `${grp(E.kcat)} 1/с`], ["V_max (одоо)", `${nf(k0.Vmax, 3)} мкмоль/мин·мл`],
        ["Дарангуйлагч", INH[pickKey(INH, P.inh, "none")].split(" (")[0]], ["[I]", `${nf(pn("I"), 1)} мкМ`]];
      if (fn) rows.push(["ЛБ: K_m / V_max", `${nf(fn.Km, 3)} / ${nf(fn.Vmax, 3)}`]);
      if (fi) rows.push(["ЛБ+I: K_m' / V_max'", `${nf(fi.Km, 3)} / ${nf(fi.Vmax, 3)}`]);
      if (fn) rows.push(["k_cat/K_m", `${sci(E.kcat / (fn.Km / 1000), 2)} 1/М·с`]);
      rows.forEach((q, i) => kv(c, q[0], q[1], rx, 76 + i * 25, rw, { kf: F(14, 600), vf: F(16) }));
    });
  }
  function setChart() {
    const E = ez(), v = pickKey({ mm: 1, lb: 1, T: 1, pH: 1 }, P.view, "mm");
    if (v === "lb") {
      X.chartCfg({ x: "1/[S], 1/мМ", y: "1/v₀, (мкмоль/мин·мл)⁻¹", type: "scatter", fit: true,
        series: [{ n: "Дарангуйлагчгүй", c: "#2563eb" }, { n: "Дарангуйлагчтай", c: "#e11d48" }] });
      X.plotSet(0, dataN.map(([S, vv]) => [1 / S, 1 / vv])); X.plotSet(1, dataI.map(([S, vv]) => [1 / S, 1 / vv]));
    } else if (v === "T" || v === "pH") {
      const isT = v === "T";
      X.chartCfg({ x: isT ? "Температур, °C" : "pH", y: "v₀, мкмоль/(мин·мл)", type: "both",
        xr: isT ? [5, 85] : [3, 12], series: [{ n: "Загвар", c: "#2563eb" }, { n: "Хэмжилт", c: "#e11d48" }] });
      const mdl = [];
      if (isT) for (let t2 = 5; t2 <= 85; t2 += 1) mdl.push([t2, kin(E.Km * 4, false, { Tc: t2 }).v]);
      else for (let p2 = 3; p2 <= 12; p2 += 0.1) mdl.push([p2, kin(E.Km * 4, false, { ph: p2 }).v]);
      X.plotSet(0, mdl); X.plotSet(1, isT ? prof.T : prof.pH);
    } else {
      X.chartCfg({ x: "[S], мМ", y: "v₀, мкмоль/(мин·мл)", type: "both",
        series: [{ n: "Дарангуйлагчгүй", c: "#2563eb" }, { n: "Дарангуйлагчтай", c: "#e11d48" }] });
      X.plotSet(0, dataN); X.plotSet(1, dataI);
    }
  }

  /* ---- үйлдлүүд ---- */
  function runSeries(withI) {
    const key = pickKey(INH, P.inh, "none");
    if (withI && key === "none") { X.note("Эхлээд дарангуйлагчийн дээжийг сонго", true); return; }
    const d = series(withI);
    if (withI) dataI = d; else dataN = d;
    const E = ez();
    d.forEach(([S, v]) => X.row([withI ? `+${key} ${nf(pn("I"), 0)} мкМ` : "Хяналт", nf(S, 3), nf(v, 4), nf(1 / S, 3), nf(1 / v, 2)]));
    X.step(withI ? 2 : 1); paintPlate(); setChart(); drawPanel();
    const f = lbFit(d);
    if (f) X.result(`<b>${withI ? "Дарангуйлагчтай" : "Хяналтын"} цуваа (${E.n.split(" — ")[0]}):</b> Лайнуивер–Беркийн шулуунаас ` +
      `V<sub>max</sub> = 1/b = <b>${nf(f.Vmax, 3)} мкмоль/(мин·мл)</b>, K<sub>m</sub> = a/b = <b>${nf(f.Km, 3)} мМ</b> (R² = ${nf(f.r2, 4)}). ` +
      `Жинхэнэ K<sub>m</sub> = ${nf(E.Km, 3)} мМ. ${withI ? "Хяналттай харьцуулж налуу (a) ба тэнхлэг огтлолт (b) хэрхэн өөрчлөгдсөнийг ажигла." : "Одоо дарангуйлагчтай цувааг хэмжиж хос шулууныг харьцуул."}`);
  }
  function doProfile() {
    const E = ez(), r = rng(seed ^ 0x5f);
    prof = { T: [], pH: [] };
    for (let t2 = 10; t2 <= 80; t2 += 5) prof.T.push([t2, Math.max(0, kin(E.Km * 4, false, { Tc: t2 }).v * (1 + 0.04 * r.g()))]);
    for (let p2 = 3.5; p2 <= 11.5; p2 += 0.5) prof.pH.push([p2, Math.max(0, kin(E.Km * 4, false, { ph: p2 }).v * (1 + 0.04 * r.g()))]);
    const bt = prof.T.reduce((a, b) => b[1] > a[1] ? b : a, prof.T[0]), bp = prof.pH.reduce((a, b) => b[1] > a[1] ? b : a, prof.pH[0]);
    X.setParam("view", "T"); setChart(); X.step(3); drawPanel();
    X.result(`<b>Температур ба pH-ийн профиль:</b> хамгийн их идэвх ${nf(bt[0], 0)} °C-т (загварын оптимум ${E.Topt} °C) ба pH ${nf(bp[0], 1)}-д (оптимум ${nf(E.pH, 1)}). ` +
      `Температурын муруй тэгш бус: өсөх хэсэг нь <b>Аррениусын</b> (E<sub>a</sub> ≈ 52 кЖ/моль) хуулиар, уналт нь <b>дулааны денатураци</b>-аас — иймээс «оптимум температур» нь термодинамик тогтмол биш, хэмжилтийн хугацаанаас хамаарна. ` +
      `pH-ийн хонхон хэлбэр нь идэвхт төвийн хоёр ионжих бүлгээс (pK<sub>a</sub> ≈ ${E.pK[0]} ба ${E.pK[1]}) үүдэлтэй.`);
  }
  function identify() {
    const key = pickKey(INH, P.inh, "none");
    if (key === "none") { X.note("Үл мэдэгдэх дээж сонгоно уу", true); return; }
    if (!dataN.length || !dataI.length) { X.note("Хяналтын ба дарангуйлагчтай хоёр цувааг хоёуланг нь хэмж", true); return; }
    const fn = lbFit(dataN), fi = lbFit(dataI);
    if (!fn || !fi) { X.note("Тохируулга амжилтгүй — цуваагаа дахин хэмж", true); return; }
    const s = sec[key], g = pickKey(TYP, P.guess, "comp"), ok = g === s.t;
    const dS = fi.a / Math.max(1e-9, fn.a), dB = fi.b / Math.max(1e-9, fn.b);
    verdictDone = true; X.step(4); drawPanel();
    X.row([`Дүгнэлт ${key}`, "—", "—", nf(dS, 2), nf(dB, 2)]);
    X.result(`<b>Дарангуйлалын төрөл тодорхойлох (дээж ${key}):</b> налуу a: ${nf(fn.a, 3)} → ${nf(fi.a, 3)} (${nf(dS, 2)}×), ` +
      `y-огтлол b = 1/V<sub>max</sub>: ${nf(fn.b, 2)} → ${nf(fi.b, 2)} (${nf(dB, 2)}×); K<sub>m</sub>: ${nf(fn.Km, 3)} → ${nf(fi.Km, 3)} мМ, V<sub>max</sub>: ${nf(fn.Vmax, 3)} → ${nf(fi.Vmax, 3)}.` +
      `<br><b>Таны хариулт:</b> ${TYP[g]} — <b>${ok ? "зөв" : "буруу"}</b>. <b>Зөв хариулт:</b> ${TYP[s.t]}, K<sub>i</sub> = ${nf(s.Ki, 1)} мкМ.` +
      `<br><b>Таних дүрэм (Лайнуивер–Берк):</b> өрсөлдөх — V<sub>max</sub> хэвээр, K<sub>m</sub> өснө (шулуунууд y тэнхлэг дээр огтлолцоно); ` +
      `өрсөлдөхгүй-холбоот — K<sub>m</sub> ба V<sub>max</sub> хоёулаа ижил хувиар буурна (шулуунууд параллель); ` +
      `холимогүй — V<sub>max</sub> буурч K<sub>m</sub> хэвээр (x тэнхлэг дээр огтлолцоно); холимог — хоёулаа өөрчлөгдөж хоёр дахь квадрантад огтлолцоно. ` +
      `Хэмжилтийн алдаанаас болж өрсөлдөхгүй ба холимогийг ялгахад илүү өргөн [I] муж, Диксоны график (1/v ~ [I]) хэрэгтэй.`);
  }

  const I = {
    title: "Ферментийн кинетик: Михаэлис–Ментен ба дарангуйлалын төрөл",
    goal: "Субстратын цувааг хэмжиж <b>K<sub>m</sub>, V<sub>max</sub>, k<sub>cat</sub>, k<sub>cat</sub>/K<sub>m</sub></b>-ийг <b>Лайнуивер–Беркийн</b> шулуунаар тодорхойлох; үл мэдэгдэх дарангуйлагчийн <b>төрлийг</b> (өрсөлдөх, өрсөлдөхгүй-холбоот, холимогүй, холимог) график дүн шинжилгээгээр ялгах; температур, pH-ийн профилийг хэмжих.",
    kit: ["Кинетик горимтой микротавган уншигч (405 нм)", "96 нүхт таваг, 8 сувгийн түүвэрлэгч", "Фермент, субстратын цуваа, буферийн багц", "Үл мэдэгдэх дарангуйлагчийн дээж A, B, C", "Термостат, pH-метр", "Хугацаа хэмжигч, тооцооллын хуудас"],
    theory: "<p><b>Михаэлис–Ментен:</b> v = V<sub>max</sub>[S]/(K<sub>m</sub> + [S]); V<sub>max</sub> = k<sub>cat</sub>[E]<sub>0</sub>. K<sub>m</sub> нь v = V<sub>max</sub>/2 болох субстратын концентрац; k<sub>cat</sub>/K<sub>m</sub> — катализын үр ашгийн (specificity) хэмжүүр, дээд хязгаар нь тархалтаар хязгаарлагдсан 10⁸–10⁹ 1/(М·с).</p>" +
      "<p><b>Лайнуивер–Берк:</b> 1/v = (K<sub>m</sub>/V<sub>max</sub>)(1/[S]) + 1/V<sub>max</sub> — шулуун болгодог ч бага [S]-ийн алдааг томруулдаг тул орчин үед шууд шугаман бус тохируулгыг давуу гэж үздэг (энд харьцуулалтын зорилгоор ашиглана).</p>" +
      "<p><b>Дарангуйлал:</b> v = V<sub>max</sub>[S]/(K<sub>m</sub>α + [S]α′), α = 1 + [I]/K<sub>i</sub>, α′ = 1 + [I]/K<sub>i</sub>′. Өрсөлдөх: α > 1, α′ = 1 (K<sub>m</sub><sup>app</sup> өснө). Өрсөлдөхгүй-холбоот: α = 1, α′ > 1 (хоёулаа буурна). Холимогүй: α = α′. Холимог: α ≠ α′.</p>" +
      "<p><b>Температур:</b> идэвхийн өсөлт Аррениусын хуулиар (k = A·e<sup>−Ea/RT</sup>), харин дээд талд денатураци давамгайлна — «оптимум температур» нь хэмжилтийн хугацаанаас хамаарах болзолт утга.</p>" +
      "<p><b>Нэгж:</b> 1 U = 1 мкмоль бүтээгдэхүүн/мин (IUBMB); хувийн идэвх U/мг уураг; katal (моль/с) нь SI нэгж.</p>",
    safety: "pNPP, ONPG зэрэг субстрат, p-нитрофенолын уусмалыг бээлийтэй хэрэглэж, арьс, нүдэнд хүргэхгүй. Шүлтлэг зогсоох уусмал (NaOH, Na₂CO₃) нь түлэгдэл үүсгэнэ — нүдний хамгаалалт. Уреазын урвалаас ялгарах аммиакийг сорох шүүгээнд ажиглана. Бүх урвалжийг тэмдэглэгээтэй, аюулгүйн хуудастай хадгалж, хаягдлыг тусад нь цуглуулна.",
    steps: ["Фермент, [E], температур, pH-ийг тогтооно", "Хяналтын субстратын цувааг хэмжинэ", "Дарангуйлагчийн дээжтэй цувааг хэмжинэ", "Лайнуивер–Беркийн график дээр хоёр шулууныг харьцуулна", "T, pH-ийн профилийг хэмжинэ", "Дарангуйлалын төрлийг таамаглаж шалгуулна"],
    params: [
      { k: "enz", n: "Фермент", opts: Object.entries(EZ).map(([k, v]) => [k, v.n]), v: "alp" },
      { k: "E", n: "Ферментийн концентрац [E]", u: "нМ", min: 0.5, max: 100, step: 0.5, v: 10 },
      { k: "inh", n: "Дарангуйлагчийн дээж", opts: Object.entries(INH).map(([k, v]) => [k, v]), v: "none" },
      { k: "I", n: "Дарангуйлагчийн концентрац [I]", u: "мкМ", min: 0, max: 150, step: 1, v: 20 },
      { k: "Tc", n: "Температур", u: "°C", min: 5, max: 85, step: 1, v: 37 },
      { k: "pH", n: "Буферийн pH", min: 3, max: 12, step: 0.1, v: 7.4 },
      { k: "guess", n: "Таны таамаг (төрөл)", opts: Object.entries(TYP).map(([k, v]) => [k, v]), v: "comp" },
      { k: "view", n: "График", opts: [["mm", "Михаэлис–Ментен v([S])"], ["lb", "Лайнуивер–Берк 1/v"], ["T", "Температурын профиль"], ["pH", "pH-ийн профиль"]], v: "mm" },
    ],
    actions: [{ k: "ctrl", n: "Хяналтын цуваа", pri: true, icon: "play" }, { k: "with", n: "Дарангуйлагчтай цуваа", icon: "drop" },
      { k: "prof", n: "T / pH профиль", icon: "board" }, { k: "id", n: "Төрлийг шалгах", icon: "check" }, { k: "new", n: "Эхнээс", icon: "reset" }],
    chart: { x: "[S], мМ", y: "v₀, мкмоль/(мин·мл)", type: "both", series: [{ n: "Дарангуйлагчгүй", c: "#2563eb" }, { n: "Дарангуйлагчтай", c: "#e11d48" }] },
    cols: ["Нөхцөл", "[S], мМ", "v₀", "1/[S]", "1/v₀"],
    view: { pos: [0.4, 5.0, 8.2], target: [0.2, 0.9, -0.4] },
    reset() {
      seed = newSeed(); secrets(); dataN = []; dataI = []; prof = { T: [], pH: [] }; verdictDone = false;
      X.clearRows(); X.result(null); X.plotClear(); paintPlate(); setChart(); drawPanel();
    },
    onParam(k) {
      if (k === "enz") { dataN = []; dataI = []; prof = { T: [], pH: [] }; X.clearRows(); }
      if (k === "inh") dataI = [];
      dirty = true; setChart();
    },
    onAction(k) {
      if (k === "ctrl") runSeries(false);
      else if (k === "with") runSeries(true);
      else if (k === "prof") doProfile();
      else if (k === "id") identify();
      else if (k === "new") { seed = newSeed(); secrets(); dataN = []; dataI = []; prof = { T: [], pH: [] }; verdictDone = false; X.clearRows(); X.result(null); X.plotClear(); paintPlate(); setChart(); }
      dirty = true;
    },
    tick(dt) { mp.rotation.y += dt * 0.2; if (dirty && g6(dt)) { dirty = false; drawPanel(); } },
    read() {
      const E = ez(), f = lbFit(dataN), fi = lbFit(dataI), k0 = kin(E.Km, false);
      return [["Фермент", E.n.split(" — ")[0]], ["V_max (загвар)", nf(k0.Vmax, 3), "мкмоль/мин·мл"],
        ["K_m (ЛБ)", f ? nf(f.Km, 3) : "—", "мМ"], ["V_max (ЛБ)", f ? nf(f.Vmax, 3) : "—"],
        ["K_m' (+I)", fi ? nf(fi.Km, 3) : "—", "мМ"], ["V_max' (+I)", fi ? nf(fi.Vmax, 3) : "—"],
        ["γ(T)·γ(pH)", nf(fT(E, pn("Tc")) * fpH(E, pn("pH")), 3)]];
    },
    busy: () => false,
    snap: () => ({ seed, n: dataN.length, i: dataI.length, pr: prof.T.length }),
    load(s) {
      if (!s || typeof s !== "object") return;
      const ns = (+s.seed >>> 0) || seed; if (ns !== seed) { seed = ns; secrets(); }
      dataN = sInt(s.n, 0, 12, 0) ? series(false) : [];
      dataI = sInt(s.i, 0, 12, 0) ? series(true) : [];
      if (sInt(s.pr, 0, 40, 0) && !prof.T.length) doProfileSilent();
      paintPlate(); setChart(); drawPanel();
    },
    dispose() { },
  };
  function doProfileSilent() {
    const E = ez(), r = rng(seed ^ 0x5f); prof = { T: [], pH: [] };
    for (let t2 = 10; t2 <= 80; t2 += 5) prof.T.push([t2, Math.max(0, kin(E.Km * 4, false, { Tc: t2 }).v * (1 + 0.04 * r.g()))]);
    for (let p2 = 3.5; p2 <= 11.5; p2 += 0.5) prof.pH.push([p2, Math.max(0, kin(E.Km * 4, false, { ph: p2 }).v * (1 + 0.04 * r.g()))]);
  }
  secrets();
  return I;
};

/* ======================= gmp — био бүтээгдэхүүний GMP батч: гарц, IPC, хазайлт, багц гаргах ======================= */
M.gmp = (X) => {
  const P = X.p;
  // үе шат: нэр, суурь гарц, IPC үзүүлэлт, нэгж, тодорхойлолт [доод, дээд], эгзэгтэй эсэх
  const ST = [
    { n: "Үрийн өсгөвөр (seed)", y: 0.99, ipc: "Амьдрах чадвар", u: "%", lo: 90, hi: 100, cr: false, z: "C" },
    { n: "Үйлдвэрлэлийн биореактор", y: 1.0, ipc: "Титр", u: "г/л", lo: 0.5, hi: 99, cr: true, z: "C" },
    { n: "Хураалт, тунгалагжуулалт", y: 0.9, ipc: "Тунгалаг байдал", u: "NTU", lo: 0, hi: 15, cr: false, z: "C" },
    { n: "Хроматограф цэвэршүүлэлт", y: 0.78, ipc: "Эзэн эсийн уураг (HCP)", u: "ppm", lo: 0, hi: 100, cr: true, z: "C" },
    { n: "Вирус идэвхгүйжүүлэлт, шүүлт", y: 0.93, ipc: "Шүүлтийн бүрэн бүтэн байдал", u: "бар", lo: 3.1, hi: 9, cr: true, z: "B" },
    { n: "Томьёолол, ариутгах шүүлт", y: 0.96, ipc: "Эндотоксин", u: "EU/мл", lo: 0, hi: 0.5, cr: true, z: "B" },
    { n: "Савлалт (fill-finish)", y: 0.97, ipc: "Дүүргэлтийн хазайлт", u: "%", lo: -2.5, hi: 2.5, cr: true, z: "A" },
  ];
  const GR = { ab: ["А зэрэглэл (B доторх) — изолятор", 5, 1], c: ["C зэрэглэлд савлах (зөвшөөрөгдөхгүй)", 7, 12], d: ["D зэрэглэлд савлах (ноцтой зөрчил)", 8, 60] };
  const EMLIM = { 5: 3520, 7: 352000, 8: 3520000 };                // ISO 14644-1, ≥0.5 мкм/м³
  const DF = { bs: 500, ti: 2.5, hold: 12, fv: 5, train: 92 };
  const pn = (k) => { const v = +P[k]; return Number.isFinite(v) ? v : DF[k]; };
  const grade = () => GR[pickKey(GR, P.grade, "ab")];
  let seed = 1, stIdx = -1, mass = 0, mass0 = 0, cum = 1, rows = [], devs = [], ipc = [], em = null, rel = null, anim = 0, dirty = true, vialN = 0;
  const g6 = gate(6);

  /* ---- загвар ---- */
  function ipcValue(i, r) {
    const S = ST[i], hold = clamp(pn("hold"), 0, 96), tr = clamp(pn("train"), 50, 100) / 100, G = grade();
    switch (i) {
      case 0: return clamp(96 - (1 - tr) * 25 + 1.2 * r.g(), 60, 100);
      case 1: return Math.max(0.05, clamp(pn("ti"), 0.1, 12) * (1 + 0.07 * r.g()));
      case 2: return Math.max(0.2, 6 + hold * 0.12 + 2.2 * r.g());
      case 3: return Math.max(1, 45 * Math.exp(hold / 90) * (1 + 0.3 * r.g()) + (1 - tr) * 90);
      case 4: return 3.4 + 0.5 * r.g() - (1 - tr) * 0.8;
      case 5: return Math.max(0.01, (0.08 + hold * 0.006) * Math.exp(0.6 * Math.abs(r.g())) * G[2] / 1.0);
      default: return (1 - tr) * 4 * r.g() + 0.6 * r.g();
    }
  }
  const inSpec = (i, v) => v >= ST[i].lo - 1e-9 && v <= ST[i].hi + 1e-9;
  function stepYield(i, r) {
    const tr = clamp(pn("train"), 50, 100) / 100, hold = clamp(pn("hold"), 0, 96);
    let y = ST[i].y * (1 - (1 - tr) * 0.25) * (1 + 0.025 * r.g());
    if (i === 2) y *= clamp(1 - hold / 260, 0.6, 1);
    if (i === 6) y *= clamp(1 - (grade()[2] - 1) / 260, 0.7, 1);
    return clamp(y, 0.2, 1.0);
  }
  function emCheck() {
    const G = grade(), cls = G[1], r = rng(seed ^ 0x1d ^ stIdx), lim = EMLIM[cls] || 3520;
    const val = Math.max(1, lim * Math.exp(0.55 * r.g()) * (cls === 5 ? 0.35 : 0.5));
    return { cls, lim, val, ok: val <= lim };
  }

  /* ---- 3D: цэвэр өрөөний цогцолбор ---- */
  const ZC = { D: "#e2e8f0", C: "#dbeafe", B: "#ddd6fe", A: "#bbf7d0" };
  const zones = [["D", -5.4, 3.0], ["C", -1.6, 4.4], ["B", 2.4, 2.6], ["A", 4.9, 2.0]];
  zones.forEach(([n, x, w]) => {
    const f = X.box(w, 0.05, 4.4, ZC[n], { r: 0.9 }); X.add(f, x, 0.01, -0.6);
    const t2 = X.text(`${n} зэрэглэл`, { w: Math.min(1.6, w * 0.5), size: 54, color: "#0f172a", bg: "#ffffffcc" });
    t2.rotation.x = -Math.PI / 2; X.add(t2, x, 0.08, 1.35);
  });
  const seedT = tank(X, { r: 0.42, h: 1.3, level: 0.5, color: "#e8e3c8", imp: [0.35] }); X.add(seedT.g, -5.4, 0.05, -0.8); seedT.setType("mar");
  X.tag(seedT.g, "Үрийн биореактор");
  const prodT = tank(X, { r: 0.95, h: 2.6, level: 0.55, color: "#e8e3c8", imp: [0.5, 1.4] }); X.add(prodT.g, -2.9, 0.05, -0.9); prodT.setType("rush");
  X.tag(prodT.g, "Үйлдвэрлэлийн биореактор (USP)");
  const skid = new T.Group(); X.add(skid, -0.6, 0.05, -0.6);
  skid.add(X.box(1.5, 0.12, 1.2, "#94a3b8", { m: 0.6 }));
  const cfg = X.cyl(0.42, 0.45, 0.8, "#cbd5e1", { m: 0.8, r: 0.3 }); cfg.position.y = 0.12; skid.add(cfg);
  X.tag(skid, "Хураалт, тунгалагжуулалтын скид");
  const colmn = new T.Group(); X.add(colmn, 0.9, 0.05, -0.6);
  colmn.add(X.cyl(0.34, 0.34, 0.12, "#334155", { m: 0.6 }));
  const cglass = X.cyl(0.28, 0.28, 1.5, X.glass()); cglass.position.y = 0.12; cglass.renderOrder = 2; colmn.add(cglass);
  const cbed = X.cyl(0.25, 0.25, 1.15, "#e7e5e4", { r: 0.9 }); cbed.position.y = 0.18; colmn.add(cbed);
  X.tag(colmn, "Хроматографын багана (DSP)");
  const filt = new T.Group(); X.add(filt, 2.3, 0.05, -0.6);
  filt.add(X.cyl(0.26, 0.3, 1.0, "#cbd5e1", { m: 0.85, r: 0.25 }));
  const fcap = X.cyl(0.3, 0.3, 0.14, "#64748b", { m: 0.8 }); fcap.position.y = 1.0; filt.add(fcap);
  X.tag(filt, "Вирус шүүлтүүр ба ариутгах шүүлтийн байр");
  const iso = new T.Group(); X.add(iso, 4.9, 0.05, -0.6);
  iso.add(X.box(1.9, 0.12, 1.6, "#94a3b8", { m: 0.6 }));
  const isoG = X.rbox(1.9, 1.3, 1.6, 0.04, X.glass()); isoG.position.y = 0.78; isoG.renderOrder = 2; iso.add(isoG);
  const belt = X.box(1.7, 0.06, 0.4, "#475569"); belt.position.y = 0.14; iso.add(belt);
  const vials = imesh(X, new T.CylinderGeometry(0.055, 0.055, 0.2, 10), new T.MeshStandardMaterial({ roughness: 0.25, color: T ? X.col("#dbeafe") : undefined }), 40, iso);
  for (let i = 0; i < 40; i++) hide(vials, i);
  X.tag(iso, "Савлалтын изолятор (А зэрэглэл) — ампул дүүргэх шугам");
  const mon = X.monitor({ w: 5.4, h: 3.2 }); X.add(mon.g, -1.2, 0, -3.4); X.tag(mon.g, "Батчийн электрон бүртгэл (EBR)");
  const marks = ST.map((s, i) => { const m = X.sphere(0.13, "#64748b", { e: "#000000" });
    X.add(m, [-5.4, -2.9, -0.6, 0.9, 2.3, 2.3, 4.9][i], [1.75, 3.1, 1.3, 2.0, 1.45, 1.75, 2.1][i], [-0.8, -0.9, -0.6, -0.6, -0.6, -1.3, -0.6][i]); return m; });

  function draw3D() {
    marks.forEach((m, i) => { const done = i < stIdx, cur = i === stIdx;
      m.material.color.copy(X.col(done ? "#22c55e" : cur ? "#fbbf24" : "#475569"));
      m.material.emissive.copy(X.col(cur ? "#fbbf24" : "#000000")); m.material.emissiveIntensity = cur ? 1.2 : 0;
      m.scale.setScalar(cur ? 1.3 : 1); });
    seedT.bub.set(stIdx === 0 ? 0.5 : 0.05); prodT.bub.set(stIdx === 1 ? 0.6 : 0.05);
    prodT.ves.setLevel(stIdx >= 1 ? 0.6 : 0.3); seedT.ves.setLevel(stIdx >= 0 ? 0.55 : 0.25);
    const nv = clamp(vialN, 0, 40);
    for (let i = 0; i < 40; i++) { if (i < nv) put(vials, i, -0.8 + (i % 20) * 0.085, 0.2, (i < 20 ? -0.1 : 0.1), 1, 1, 1); else hide(vials, i); }
    vials.instanceMatrix.needsUpdate = true;
  }
  function drawRec() {
    const c = mon.ctx, W = mon.W, H = mon.H, open = devs.filter((d) => d.open).length;
    c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    txt(c, "БАТЧИЙН БҮРТГЭЛ (EBR)", 24, 32, { f: F(21, 800), c: "#5eead4" });
    txt(c, `Багц BT-${String(seed % 9000 + 1000)} · ${grp(clamp(pn("bs"), 10, 5000))} л · ${nf(clamp(pn("ti"), 0.1, 12), 2)} г/л`, 24, 62, { f: F(15, 600), c: "#94a3b8" });
    txt(c, rel ? (rel.ok ? "БАГЦ ГАРГАСАН" : "ТАТГАЛЗСАН") : open ? `НЭЭЛТТЭЙ ХАЗАЙЛТ: ${open}` : "ЯВЦАД", W - 24, 32, { f: F(17, 800), c: rel ? (rel.ok ? "#22c55e" : "#ef4444") : open ? "#fbbf24" : "#94a3b8", a: "right" });
    let y = 96;
    ST.forEach((s, i) => {
      const r0 = rows[i], done = !!r0;
      c.fillStyle = done ? (r0.ok ? "rgba(34,197,94,0.12)" : "rgba(239,68,68,0.14)") : i === stIdx + 1 ? "rgba(251,191,36,0.1)" : "rgba(148,163,184,0.05)";
      rr(c, 24, y - 16, W - 48, 30, 6); c.fill();
      txt(c, `${i + 1}. ${s.n}`, 34, y, { f: F(15, done ? 800 : 600), c: done ? "#e2e8f0" : "#64748b" });
      txt(c, s.z, W - 440, y, { f: F(14, 700), c: "#94a3b8", a: "center" });
      if (done) {
        txt(c, `${nf(r0.y * 100, 1)} %`, W - 350, y, { f: MONO(15), c: "#cbd5e1", a: "right" });
        txt(c, `${s.ipc}: ${nf(r0.v, r0.v < 10 ? 2 : 0)} ${s.u}`, W - 330, y, { f: F(14, 600), c: r0.ok ? "#86efac" : "#fca5a5" });
        txt(c, r0.ok ? "тэнцсэн" : "хазайлт", W - 34, y, { f: F(14, 800), c: r0.ok ? "#22c55e" : "#ef4444", a: "right" });
      } else txt(c, i === stIdx + 1 ? "дараагийн" : "хүлээгдэж байна", W - 34, y, { f: F(13, 600), c: "#475569", a: "right" });
      y += 34;
    });
    y += 10;
    txt(c, "ОРЧНЫ ХЯНАЛТ (ISO 14644-1)", 24, y, { f: F(16, 800), c: "#e2e8f0" }); y += 26;
    if (em) {
      txt(c, `Ангилал ISO ${em.cls} · хязгаар ${grp(em.lim)} тоосонцор/м³ (≥ 0.5 мкм) · хэмжсэн ${grp(em.val)}`, 24, y, { f: F(14, 600), c: em.ok ? "#86efac" : "#fca5a5" });
    } else txt(c, "хэмжилт хийгээгүй", 24, y, { f: F(14, 600), c: "#64748b" });
    y += 28;
    txt(c, "ХАЗАЙЛТ БА CAPA", 24, y, { f: F(16, 800), c: "#e2e8f0" }); y += 24;
    if (!devs.length) txt(c, "бүртгэгдээгүй", 24, y, { f: F(14, 600), c: "#64748b" });
    else devs.slice(-3).forEach((d) => { fitTxt(c, `${d.open ? "◻" : "☑"} ${d.txt}`, 24, y, W - 48, { px: 14, w: 600, c: d.open ? "#fbbf24" : "#86efac" }); y += 22; });
    mon.refresh();
  }
  function setChart() {
    X.chartCfg({ x: "Үе шат", y: "Гарц, %", type: "both", xr: [0, ST.length], yr: [0, 105],
      series: [{ n: "Нэгтгэсэн гарц", c: "#16a34a" }, { n: "Шатны гарц", c: "#2563eb" }] });
    X.plotSet(0, rows.map((r0, i) => r0 ? [i + 1, r0.cum * 100] : null).filter(Boolean));
    X.plotSet(1, rows.map((r0, i) => r0 ? [i + 1, r0.y * 100] : null).filter(Boolean));
  }

  /* ---- үйлдлүүд ---- */
  function start() {
    seed = newSeed(); stIdx = -1; rows = []; devs = []; ipc = []; em = null; rel = null; vialN = 0;
    mass0 = clamp(pn("bs"), 10, 5000) * clamp(pn("ti"), 0.1, 12); mass = mass0; cum = 1;
    X.clearRows(); X.step(0); draw3D(); drawRec(); setChart(); X.result(null);
    X.note(`Багц BT-${String(seed % 9000 + 1000)} эхэллээ: ${grp(clamp(pn("bs"), 10, 5000))} л, онолын ${nf(mass0 / 1000, 2)} кг`);
  }
  function next() {
    if (mass0 <= 0) { X.note("Эхлээд батч эхлүүл", true); return; }
    if (stIdx >= ST.length - 1) { X.note("Бүх үе шат дууссан — багц гаргах шийдвэр гарга", true); return; }
    const i = stIdx + 1, S = ST[i], r = rng(seed ^ (i * 7919));
    const y = stepYield(i, r), v = ipcValue(i, r), ok = inSpec(i, v);
    cum *= y; mass = mass0 * cum; stIdx = i;
    rows[i] = { y, v, ok, cum };
    if (!ok) devs.push({ st: i, open: true, txt: `${i + 1}-р шат: ${S.ipc} = ${nf(v, 2)} ${S.u} (тодорхойлолт ${nf(S.lo, 2)}–${nf(S.hi, 2)}) — ${S.cr ? "эгзэгтэй" : "эгзэгтэй бус"}` });
    if (i === 6) { em = emCheck(); vialN = clamp(Math.round(mass / Math.max(0.1, clamp(pn("fv"), 0.5, 50)) / 1000 / 50), 1, 40);
      if (!em.ok) devs.push({ st: i, open: true, txt: `Орчны хяналт: ${grp(em.val)} тоосонцор/м³ > ISO ${em.cls} хязгаар ${grp(em.lim)}` }); }
    const vialsTot = Math.floor(mass * 1000 / Math.max(0.1, clamp(pn("ti"), 0.1, 12) * clamp(pn("fv"), 0.5, 50)));
    X.row([`${i + 1}. ${S.n}`, nf(y * 100, 1), nf(cum * 100, 1), S.ipc, nf(v, v < 10 ? 2 : 0) + " " + S.u, `${nf(S.lo, 2)}–${nf(S.hi, 2)}`, ok ? "тэнцсэн" : "хазайлт"]);
    anim = 1.2; X.step(Math.min(4, i)); draw3D(); drawRec(); setChart();
    X.result(`<b>${i + 1}. ${S.n}</b> (${S.z} зэрэглэл): шатны гарц ${pct(y, 1)}, нэгтгэсэн гарц <b>${pct(cum, 1)}</b> → ${nf(mass / 1000, 3)} кг. ` +
      `IPC — ${S.ipc} = <b>${nf(v, v < 10 ? 2 : 0)} ${S.u}</b> (тодорхойлолт ${nf(S.lo, 2)}–${nf(S.hi, 2)} ${S.u}): ${ok ? "тэнцсэн." : `<b>хазайлт бүртгэгдлээ</b> — ${S.cr ? "эгзэгтэй үзүүлэлт тул шалгалт, CAPA шаардана." : "эгзэгтэй бус, гэхдээ шалгалт хэрэгтэй."}`} ` +
      (i === 6 ? `<br>Савлалт: ойролцоогоор <b>${grp(vialsTot)}</b> ампул (${nf(clamp(pn("fv"), 0.5, 50), 1)} мл); орчны хяналт ISO ${em.cls}: ${grp(em.val)} / ${grp(em.lim)} тоосонцор/м³ — ${em.ok ? "нийцэж байна" : "хэтэрсэн"}.` : "") +
      (i === 3 ? `<br>Хольцын арилгалт: HCP = ${nf(v, 0)} ppm (ердийн шалгуур ≤ 100 ppm, ICH Q6B).` : ""));
  }
  function capa() {
    const open = devs.filter((d) => d.open);
    if (!open.length) { X.note("Нээлттэй хазайлт байхгүй", true); return; }
    open.forEach((d) => { d.open = false; d.txt += " — шалгалт хийж, үндсэн шалтгааныг тогтоов (CAPA хаалаа)"; });
    X.step(5); drawRec();
    X.result(`<b>Хазайлтын шалгалт ба CAPA (ICH Q9/Q10):</b> ${open.length} хазайлтыг шалгаж, үндсэн шалтгааны дүн шинжилгээ (5 Яагаад, Ишикава) хийж, ` +
      `залруулах (одоо байгаа багцад) ба сэргийлэх (дараагийн багцад) арга хэмжээг тодорхойлов. Чанарын эрсдэлийн үнэлгээг шинэчилж, багцын бүртгэлд хавсаргав. ` +
      `Хазайлт хаагдсан ч эгзэгтэй үзүүлэлт тодорхойлолтоос гарсан бол багцыг гаргах шийдвэр нь чанарын эрх бүхий этгээдийн (QP) үнэлгээнээс хамаарна.`);
  }
  function release() {
    if (stIdx < ST.length - 1) { X.note("Бүх үе шатыг гүйцэтгэ", true); return; }
    const open = devs.filter((d) => d.open).length;
    const critFail = rows.some((r0, i) => r0 && !r0.ok && ST[i].cr);
    const emOk = !em || em.ok;
    const ok = !open && !critFail && emOk;
    rel = { ok, open, critFail, emOk };
    const vialsTot = Math.floor(mass * 1000 / Math.max(0.1, clamp(pn("ti"), 0.1, 12) * clamp(pn("fv"), 0.5, 50)));
    X.row(["Багц гаргах шийдвэр", nf(cum * 100, 1), nf(cum * 100, 1), "QP үнэлгээ", ok ? "Гаргасан" : "Татгалзсан", "—", ok ? "тэнцсэн" : "зөрчилтэй"]);
    X.step(6); drawRec();
    X.result(`<b>Багц гаргах шийдвэр (EU GMP Annex 16, QP):</b> ${ok ? "<b>ГАРГАСАН</b>" : "<b>ТАТГАЛЗСАН</b>"}. ` +
      `Нийт гарц ${pct(cum, 1)} (${nf(mass / 1000, 3)} кг), ойролцоогоор ${grp(vialsTot)} ампул. ` +
      `<br>• Нээлттэй хазайлт: ${open} ${open ? "— бүгдийг шалгаж хаахгүйгээр багц гаргахыг хориглоно." : "(бүгд хаагдсан)"}` +
      `<br>• Эгзэгтэй IPC: ${critFail ? "тодорхойлолтоос гарсан — багцыг гаргах боломжгүй." : "бүгд тодорхойлолтын дотор."}` +
      `<br>• Орчны хяналт: ${emOk ? "ISO 14644-1-ийн хязгаарт нийцсэн." : "хязгаар хэтэрсэн — савлалтын үеийн ариун байдал эргэлзээтэй."}` +
      `<br>• Батчийн бүртгэл бүрэн, гарын үсэг, хоёр дахь хяналт (ALCOA+ өгөгдлийн бүрэн бүтэн байдал) шаардлагатай.` +
      `${ok ? "" : "<br><b>Дараагийн алхам:</b> татгалзсан багцыг тусгаарлаж (quarantine), устгах эсвэл дахин боловсруулах шийдвэрийг чанарын нэгж гаргана."}`);
    draw3D();
  }

  const I = {
    title: "Био бүтээгдэхүүний GMP үйлдвэрлэл: батчийн гарц, IPC ба багц гаргалт",
    goal: "Үрийн өсгөврөөс савлалт хүртэл <b>7 үе шатны гарцын каскадыг</b> хөтлөн, шат бүрд <b>IPC</b> дээж авч тодорхойлолттой харьцуулах; орчны хяналтыг <b>ISO 14644-1</b>-ээр үнэлэх; хазайлт бүртгэж <b>CAPA</b> хаах; эцэст нь багц гаргах (эсвэл татгалзах) шийдвэрийг үндэслэлтэй гаргах.",
    kit: ["Цэвэр өрөөний цогцолбор (A/B/C/D зэрэглэл)", "Үрийн ба үйлдвэрлэлийн биореактор", "Хураалт, хроматограф, вирус шүүлтийн скид", "Савлалтын изолятор, ампул дүүргэх шугам", "Тоосонцор тоолуур, биоачааллын хяналт", "Батчийн электрон бүртгэл (EBR)"],
    theory: "<p><b>Гарцын каскад:</b> нийт гарц = Π(шатуудын гарц). 7 шатны тус бүр 90 % нь нийт 48 % болдог тул шатын тоо ба шат бүрийн гарц хоёулаа эгзэгтэй.</p>" +
      "<p><b>IPC (процессын доторх хяналт):</b> үе шат бүрд урьдчилан тогтоосон тодорхойлолттой (specification) харьцуулж, гарсан тохиолдолд хазайлт (deviation) бүртгэнэ. Эгзэгтэй үзүүлэлт (титр, HCP, эндотоксин, шүүлтийн бүрэн бүтэн байдал, дүүргэлтийн нарийвчлал) нь багц гаргах шийдвэрт шууд нөлөөлнө.</p>" +
      "<p><b>Орчны хяналт:</b> ISO 14644-1-ийн ≥ 0.5 мкм тоосонцрын хязгаар: ISO 5 — 3 520, ISO 7 — 352 000, ISO 8 — 3 520 000 тоосонцор/м³. Ариун бүтээгдэхүүнийг A зэрэглэлд (ISO 5), B зэрэглэлийн дэвсгэр дээр савлана (EU GMP Annex 1).</p>" +
      "<p><b>Чанарын тогтолцоо:</b> ICH Q7 (үйлдвэрлэлийн сайн практик), Q9 (эрсдэлийн удирдлага), Q10 (чанарын систем); өгөгдлийн бүрэн бүтэн байдал ALCOA+ зарчмаар; багцыг QP үнэлж гаргана (Annex 16).</p>" +
      "<p><b>Хадгалах хугацаа (hold time):</b> завсрын бүтээгдэхүүний хадгалалт уртсах тусам биоачаалал, эндотоксин, задралын бүтээгдэхүүн нэмэгдэх тул баталгаажуулсан дээд хугацааг мөрддөг.</p>",
    safety: "Цэвэр өрөөнд орохдоо зэрэглэлд тохирсон хувцас, агаар түгжээний (airlock) дэглэмийг чанд мөрдөнө. Биологийн материал, буфер, ариутгагчийн MSDS-ийг мөрдөж, арьс нүдний хамгаалалт хэрэглэнэ. Изолятор, VHP ариутгалтай ажиллахад устөрөгчийн хэт ислийн үлдэгдлийн хэмжилт дуустал орохгүй. Хурц үзүүртэй зүйл, ампулын хагархайг тусгай саванд. Хазайлтыг нуух, бүртгэлийг хойшлуулах нь өгөгдлийн бүрэн бүтэн байдлын ноцтой зөрчил болно.",
    steps: ["Багцын хэмжээ, титр, хадгалах хугацаа, савлалтын зэрэглэлийг тогтооно", "Батч эхлүүлж үе шатуудыг дарааллаар гүйцэтгэнэ", "Шат бүрийн IPC-г тодорхойлолттой харьцуулна", "Хазайлтыг шалгаж CAPA хаана", "Орчны хяналтыг ISO 14644-1-ээр үнэлнэ", "Багц гаргах шийдвэрийг үндэслэлтэй гаргана"],
    params: [
      { k: "bs", n: "Багцын хэмжээ", u: "л", min: 50, max: 3000, step: 50, v: 500 },
      { k: "ti", n: "Экспрессийн титр", u: "г/л", min: 0.2, max: 10, step: 0.1, v: 2.5 },
      { k: "hold", n: "Завсрын хадгалах хугацаа", u: "ц", min: 0, max: 96, step: 2, v: 12 },
      { k: "fv", n: "Ампулын дүүргэлт", u: "мл", min: 0.5, max: 20, step: 0.5, v: 5 },
      { k: "grade", n: "Савлалтын орчны зэрэглэл", opts: Object.entries(GR).map(([k, v]) => [k, v[0]]), v: "ab" },
      { k: "train", n: "Ажилтны сургалт, ур чадвар", u: "%", min: 50, max: 100, step: 1, v: 92 },
    ],
    actions: [{ k: "start", n: "Батч эхлүүлэх", pri: true, icon: "play" }, { k: "next", n: "Дараагийн үе шат", icon: "check" },
      { k: "capa", n: "Хазайлт шалгах (CAPA)", icon: "rec" }, { k: "rel", n: "Багц гаргах", icon: "flask" }, { k: "new", n: "Эхнээс", icon: "reset" }],
    chart: { x: "Үе шат", y: "Гарц, %", type: "both", yr: [0, 105], series: [{ n: "Нэгтгэсэн гарц", c: "#16a34a" }, { n: "Шатны гарц", c: "#2563eb" }] },
    cols: ["Үе шат", "Шатны гарц, %", "Нэгтгэсэн, %", "IPC", "Хэмжилт", "Тодорхойлолт", "Шийдэл"],
    view: { pos: [-0.2, 7.6, 12.2], target: [-0.6, 1.1, -0.6] },
    reset() {
      seed = newSeed(); stIdx = -1; rows = []; devs = []; em = null; rel = null; mass = 0; mass0 = 0; cum = 1; vialN = 0; anim = 0;
      X.clearRows(); X.result(null); X.plotClear(); draw3D(); drawRec();
    },
    onParam() { dirty = true; },
    onAction(k) {
      if (k === "start") start();
      else if (k === "next") next();
      else if (k === "capa") capa();
      else if (k === "rel") release();
      else if (k === "new") { stIdx = -1; rows = []; devs = []; em = null; rel = null; mass = 0; mass0 = 0; cum = 1; vialN = 0; X.clearRows(); X.result(null); X.plotClear(); draw3D(); drawRec(); }
      dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      seedT.spin(dt, stIdx === 0 ? 300 : 40); prodT.spin(dt, stIdx === 1 ? 260 : 30);
      if (anim > 0) { anim = Math.max(0, anim - dt); }
      if (dirty && g6(dt)) { dirty = false; draw3D(); drawRec(); }
    },
    read() {
      const open = devs.filter((d) => d.open).length;
      return [["Үе шат", stIdx < 0 ? "эхлээгүй" : `${stIdx + 1} / ${ST.length}`], ["Нэгтгэсэн гарц", stIdx < 0 ? "—" : pct(cum, 1)],
        ["Бүтээгдэхүүн", stIdx < 0 ? "—" : nf(mass / 1000, 3), "кг"], ["Нээлттэй хазайлт", open],
        ["Орчны хяналт", em ? (em.ok ? "нийцсэн" : "хэтэрсэн") : "—"], ["Ампул", vialN ? grp(Math.floor(mass * 1000 / Math.max(0.1, clamp(pn("ti"), 0.1, 12) * clamp(pn("fv"), 0.5, 50)))) : "—"],
        ["Шийдвэр", rel ? (rel.ok ? "гаргасан" : "татгалзсан") : "—"]];
    },
    busy: () => anim > 0,
    snap: () => ({ seed, st: stIdx, cum, mass, mass0, dev: devs.map((d) => [d.st | 0, d.open ? 1 : 0]), em: em ? em.val : null, rel: rel ? (rel.ok ? 1 : 0) : null }),
    load(s) {
      if (!s || typeof s !== "object") return;
      const ns = (+s.seed >>> 0) || seed; if (ns !== seed) { seed = ns; rows = []; }
      const nst = sInt(s.st, -1, ST.length - 1, -1);
      mass0 = sNum(s.mass0, 0, 1e7, 0); mass = sNum(s.mass, 0, 1e7, 0); cum = sNum(s.cum, 0, 1, 1);
      if (nst < stIdx) rows = [];
      for (let i = Math.max(0, rows.length); i <= nst; i++) { const r = rng(seed ^ (i * 7919)), y = stepYield(i, r), v = ipcValue(i, r); rows[i] = { y, v, ok: inSpec(i, v), cum }; }
      stIdx = nst;
      devs = Array.isArray(s.dev) ? s.dev.slice(0, 20).map((d) => ({ st: sInt(Array.isArray(d) ? d[0] : 0, 0, ST.length - 1, 0), open: !!(Array.isArray(d) && d[1]), txt: `${sInt(Array.isArray(d) ? d[0] : 0, 0, ST.length - 1, 0) + 1}-р шатны хазайлт` })) : [];
      em = s.em == null ? null : (() => { const e = emCheck(); e.val = sNum(s.em, 1, 1e9, e.val); e.ok = e.val <= e.lim; return e; })();
      rel = s.rel == null ? null : { ok: !!s.rel, open: 0, critFail: false, emOk: true };
      vialN = stIdx >= 6 ? 20 : 0;
      draw3D(); drawRec(); setChart();
    },
    dispose() { },
  };
  return I;
};

/* ======================= bioinf — сангаас хайлт (BLAST: үр → X-drop → E-утга) ба филогени (K2P, NJ, bootstrap) ======================= */
M.bioinf = (X) => {
  const P = X.p, NDB = 30, NSD = 600, NT = 6, TX = ["A", "B", "C", "D", "E", "F"], FULL = (1 << NT) - 1, LC = "ATATATATATATATATATAT";
  const WS = new Set(["7", "11", "16", "28"]), DMS = new Set(["p", "jc", "k2p"]), EVM = new Map([["10", [10, "10"]], ["0.001", [1e-3, "10⁻³"]], ["1e-10", [1e-10, "10⁻¹⁰"]]]);
  const DMN = { p: "p-зай", jc: "Жюкс–Кантор (JC69)", k2p: "Кимура 2P (K2P)" };
  const wsz = () => WS.has(String(P.w)) ? +P.w : 11, pen = () => sInt(P.pen, -5, -1, -3), xdr = () => sNum(P.xd, 4, 40, 20), qLen = () => sInt(P.Lq, 60, 200, 120), evE = () => EVM.get(String(P.ev)) || EVM.get("0.001");
  const dmod = () => DMS.has(P.dm) ? P.dm : "k2p", tmeth = () => P.tm === "upgma" ? "upgma" : "nj", alnL = () => sInt(P.Lp, 200, 1200, 600), kapV = () => sNum(P.kap, 1, 10, 4), nB = () => sInt(P.B, 50, 500, 200);
  const popc = (m) => { let c = 0; for (; m; m &= m - 1) c++; return c; }, spN = (m) => { const k = popc(m) <= NT / 2 ? m : FULL ^ m; return TX.filter((_, i) => (k >> i) & 1).join(""); };
  const eStr = (e) => !Number.isFinite(e) ? "—" : e < 0.01 ? sci(e, 1) : nf(e, 2), jcD = (p) => p < 0.74 ? -0.75 * Math.log(1 - 4 * p / 3) : 3;
  const k2D = (a, b) => { const x1 = 1 - 2 * a - b, x2 = 1 - 2 * b; return x1 > 0.01 && x2 > 0.01 ? -0.5 * Math.log(x1) - 0.25 * Math.log(x2) : 3; };
  // үнэн мод (зохиомол): ((A:0.04,B:0.06):0.05,(C:0.10,(D:0.03,E:0.22):0.04):0.03,F:0.30) — E салбар хурдан хувьсдаг (молекул цаг зөрнө)
  const lf = (t) => ({ t }), nd = (...ch) => ({ ch: ch.map(([l, c]) => ({ l, c })) });
  const TRUE = nd([0.05, nd([0.04, lf(0)], [0.06, lf(1)])], [0.03, nd([0.1, lf(2)], [0.04, nd([0.03, lf(3)], [0.22, lf(4)])])], [0.3, lf(5)]);
  const TS = { A: "G", G: "A", C: "T", T: "C" }, TV = { A: "CT", G: "CT", C: "AG", T: "AG" };
  let seed = 1, Q = "", DBS = [], SR = null, sel = -1, scan = -1, rev = NDB, ALN = [], DIF = [], DMX = null, TREE = null, BS = null, page = "blast", lastSig = "", bk = 0, dirty = true;
  const g6 = gate(6), sig = () => [qLen(), wsz(), pen(), xdr(), evE()[0], !!P.dust, dmod(), tmeth(), alnL(), kapV(), nB()].join("|");

  /* ---- зохиомол өгөгдөл (seed): асуулга + 30 дарааллын сан (8 гомолог 3–40 % ялгаатай, жижиг индел; 3 нь (AT)ₙ давталттай) ---- */
  function genDB() {
    const r = rng(seed), Lq = qLen(), rs = (n) => { let s = ""; for (let i = 0; i < n; i++) s += "ACGT"[(r() * 4) | 0]; return s; }, mut = (c) => { let x; do x = "ACGT"[(r() * 4) | 0]; while (x === c); return x; };
    // (AT)₈ давталт асуулгын 3′ төгсгөлд — гомологийн хэсгээс гадуур (DUST зөвхөн хуурамч үрийг хасна)
    const p0 = Lq - 18; Q = rs(p0) + LC.slice(0, 16) + rs(2); DBS = [];
    for (const dv of [0.03, 0.08, 0.13, 0.18, 0.23, 0.28, 0.34, 0.4]) { const a = (r() * Lq * 0.2) | 0, b = p0 - 2 - ((r() * Lq * 0.1) | 0); let core = "";
      for (let i = a; i < b; i++) { core += r() < dv ? mut(Q[i]) : Q[i]; if (r() < 0.012) core += rs(1 + ((r() * 3) | 0)); }
      DBS.push({ s: rs(20 + ((r() * 50) | 0)) + core + rs(20 + ((r() * 50) | 0)), hom: true, dv }); }
    for (let k = 0; DBS.length < NDB; k++) { let s = rs(150 + ((r() * 110) | 0)); if (k < 3) { const p = 20 + ((r() * 80) | 0); s = s.slice(0, p) + LC + s.slice(p + 20); } DBS.push({ s, hom: false, dv: 1, lc: k < 3 }); }
    shuffle(DBS, r); DBS.forEach((d, i) => (d.id = "S" + String(i + 1).padStart(2, "0")));
  }
  // 6 омгийн тэгшитгэл: үндэснээс K2P загвараар (β = d/(κ+2), α = κβ) салбар бүрээр хувьсгана
  function genAln() {
    const r = rng((seed ^ 0x9e37) >>> 0), Lp = alnL(), kap = kapV(), root = []; for (let i = 0; i < Lp; i++) root.push("ACGT"[(r() * 4) | 0]); ALN = new Array(NT);
    const evo = (n, s) => { if (n.t != null) { ALN[n.t] = s.join(""); return; }
      for (const e of n.ch) { const b = e.l / (kap + 2), pT = 0.25 + 0.25 * Math.exp(-4 * b) - 0.5 * Math.exp(-2 * (kap + 1) * b), qV = 0.5 - 0.5 * Math.exp(-4 * b);
        evo(e.c, s.map((c) => { const u = r(); return u < pT ? TS[c] : u < pT + qV ? TV[c][(r() * 2) | 0] : c; })); } };
    evo(TRUE, root); DIF = [];
    for (let i = 0; i < NT; i++) for (let j = i + 1; j < NT; j++) { const d = new Uint8Array(Lp); for (let k = 0; k < Lp; k++) { const x = ALN[i][k], y = ALN[j][k]; d[k] = x === y ? 0 : TS[x] === y ? 1 : 2; } DIF.push({ i, j, d }); }
  }
  // DUST-маягийн далдлалт (хялбаршуулсан): 16 н.х. цонхны триплетийн давталт Σc(c−1)/2/(l−1) > 2 бол далдална
  function dust(s) { const m = new Uint8Array(s.length), W = 16; for (let i = 0; i + W <= s.length; i++) { const c = new Map(); for (let k = i; k < i + W - 2; k++) { const t = s.slice(k, k + 3); c.set(t, (c.get(t) || 0) + 1); } let sc = 0; for (const v of c.values()) sc += v * (v - 1) / 2; if (sc / (W - 3) > 2) m.fill(1, i, i + W); } return m; }
  // Карлин–Альтшул: 0.25·e^λ + 0.75·e^(λb) = 1 (тэнцүү давтамж, шагнал 1); H = λ·E[s·e^(λs)]; дээд оноо 1 үед K = (H/λ)(1 − e^(−λ))
  function kaStats(b) { let lo = 1e-3, hi = 5; for (let t = 0; t < 60; t++) { const m = (lo + hi) / 2; if (0.25 * Math.exp(m) + 0.75 * Math.exp(b * m) > 1) hi = m; else lo = m; }
    const lam = (lo + hi) / 2, es = 0.25 * Math.exp(lam) + 0.75 * b * Math.exp(b * lam); return { lam, H: lam * es, K: es * (1 - Math.exp(-lam)) }; }
  // үрээс хоёр тийш завсаргүй өргөтгөл: хамгийн их онооноос X-ээс илүү буурвал зогсоно
  function extend(s, i, j, w, pn, x0) { let sc = w, bs = w, bl = 0, br = 0;
    for (let k = 1; i - k >= 0 && j - k >= 0; k++) { sc += Q[i - k] === s[j - k] ? 1 : pn; if (sc > bs) { bs = sc; bl = k; } else if (bs - sc > x0) break; }
    sc = bs; for (let k = 0; i + w + k < Q.length && j + w + k < s.length; k++) { sc += Q[i + w + k] === s[j + w + k] ? 1 : pn; if (sc > bs) { bs = sc; br = k + 1; } else if (bs - sc > x0) break; }
    return { sc: bs, qs: i - bl, qe: i + w + br, ss: j - bl, se: j + w + br }; }
  function search() {
    const w = wsz(), pn = pen(), x0 = xdr(), m = Q.length, dm = P.dust ? dust(Q) : null, idx = new Map(); let nW = 0, nMask = 0, nSeed = 0, nExt = 0;
    for (let i = 0; i + w <= m; i++) { if (dm && dm.subarray(i, i + w).some((v) => v)) { nMask++; continue; } const k = Q.slice(i, i + w); if (!idx.has(k)) idx.set(k, []); idx.get(k).push(i); nW++; }
    const recs = [];
    DBS.forEach((d, si) => { const s = d.s, last = new Map(), seeds = []; let best = null;
      for (let j = 0; j + w <= s.length; j++) { const hs = idx.get(s.slice(j, j + w)); if (!hs) continue;
        for (const i of hs) { nSeed++; if (seeds.length < 40) seeds.push(j); const dg = j - i; if ((last.get(dg) ?? -1) >= j + w) continue; nExt++; const h = extend(s, i, j, w, pn, x0); last.set(dg, h.se); if (!best || h.sc > best.sc) best = h; } }
      if (best) { let mt = 0; for (let k = 0; k < best.qe - best.qs; k++) if (Q[best.qs + k] === s[best.ss + k]) mt++; recs.push(Object.assign(best, { si, seeds, id: mt / Math.max(1, best.qe - best.qs) })); } });
    const ka = kaStats(pn), n = DBS.reduce((a, d) => a + d.s.length, 0), ell = Math.max(0, Math.log(ka.K * m * n) / ka.H), mp = Math.max(1, m - ell), npr = Math.max(1, n - NDB * ell), thr = evE()[0];
    let tp = 0, fp = 0, fpl = 0;
    for (const h of recs) { h.E = ka.K * mp * npr * Math.exp(-ka.lam * h.sc); h.bit = (ka.lam * h.sc - Math.log(ka.K)) / Math.LN2; h.sig = h.E <= thr; const d = DBS[h.si]; if (h.sig) { if (d.hom) tp++; else { fp++; if (d.lc) fpl++; } } }
    recs.sort((a, b) => a.E - b.E);
    const miss = DBS.filter((d) => d.hom && !recs.some((h) => h.sig && DBS[h.si] === d)).map((d) => d.dv).sort((a, b) => a - b);
    SR = { w, pn, x0, recs, nW, nMask, nSeed, nExt, ka, m, n, ell, mp, npr, thr, tp, fp, fpl, nh: DBS.filter((d) => d.hom).length, miss, dm }; sel = -1;
  }
  /* ---- филогени: зай (баганын жинтэй — bootstrap), UPGMA, NJ, хуваалт, RF ---- */
  function dists(wt) {
    const D = Array.from({ length: NT }, () => new Array(NT).fill(0)), md = dmod(), Lp = ALN[0].length, raw = [];
    for (const pr of DIF) { let p1 = 0, q1 = 0, n = 0; for (let k = 0; k < Lp; k++) { const w = wt ? wt[k] : 1; if (!w) continue; n += w; if (pr.d[k] === 1) p1 += w; else if (pr.d[k] === 2) q1 += w; }
      const Pp = p1 / Math.max(1, n), Qq = q1 / Math.max(1, n), p = Pp + Qq, d = md === "p" ? p : md === "jc" ? jcD(p) : k2D(Pp, Qq);
      D[pr.i][pr.j] = D[pr.j][pr.i] = d; raw.push({ i: pr.i, j: pr.j, p, Pp, Qq, d }); }
    return { D, raw };
  }
  function upgma(D) {
    let cl = TX.map((_, i) => ({ nd: { t: i }, h: 0, n: 1 })), d = D.map((r) => r.slice());
    while (cl.length > 1) { let bi = 0, bj = 1, bv = Infinity; for (let i = 0; i < cl.length; i++) for (let j = i + 1; j < cl.length; j++) if (d[i][j] < bv) { bv = d[i][j]; bi = i; bj = j; }
      const a = cl[bi], b = cl[bj], h = bv / 2, nn = { nd: { ch: [{ l: Math.max(0, h - a.h), c: a.nd }, { l: Math.max(0, h - b.h), c: b.nd }] }, h, n: a.n + b.n }, keep = [];
      for (let i = 0; i < cl.length; i++) if (i !== bi && i !== bj) keep.push(i); const du = keep.map((i) => (d[bi][i] * a.n + d[bj][i] * b.n) / nn.n);
      d = keep.map((i, q) => keep.map((j) => d[i][j]).concat([du[q]])).concat([du.concat([0])]); cl = keep.map((i) => cl[i]).concat([nn]); }
    return cl[0].nd;
  }
  function nj(D) {
    let cl = TX.map((_, i) => ({ t: i })), d = D.map((r) => r.slice());
    while (cl.length > 3) { const n = cl.length, rs = d.map((r) => r.reduce((s, v) => s + v, 0)); let bi = 0, bj = 1, bq = Infinity;
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const q = (n - 2) * d[i][j] - rs[i] - rs[j]; if (q < bq) { bq = q; bi = i; bj = j; } }
      const li = Math.max(0, d[bi][bj] / 2 + (rs[bi] - rs[bj]) / (2 * (n - 2))), lj = Math.max(0, d[bi][bj] - li), nn = { ch: [{ l: li, c: cl[bi] }, { l: lj, c: cl[bj] }] }, keep = [];
      for (let i = 0; i < n; i++) if (i !== bi && i !== bj) keep.push(i); const du = keep.map((i) => Math.max(0, (d[bi][i] + d[bj][i] - d[bi][bj]) / 2));
      d = keep.map((i, q) => keep.map((j) => d[i][j]).concat([du[q]])).concat([du.concat([0])]); cl = keep.map((i) => cl[i]).concat([nn]); }
    const la = Math.max(0, (d[0][1] + d[0][2] - d[1][2]) / 2);
    return { ch: [{ l: la, c: cl[0] }, { l: Math.max(0, d[0][1] - la), c: cl[1] }, { l: Math.max(0, d[0][2] - la), c: cl[2] }] };
  }
  const maskOf = (n) => n.t != null ? 1 << n.t : n.ch.reduce((a, e) => a | maskOf(e.c), 0), canon = (m) => m & 1 ? FULL ^ m : m;
  function splits(n, out, root = true) { if (n.t != null) return 1 << n.t; let m = 0; for (const e of n.ch) m |= splits(e.c, out, false); const c = canon(m), k = popc(c); if (!root && k >= 2 && k <= NT - 2) out.add(c); return m; }
  function nwk(n, sup, root = true) { if (n.t != null) return TX[n.t]; const s = "(" + n.ch.map((e) => nwk(e.c, sup, false) + ":" + nf(e.l, 3)).join(",") + ")"; const c = canon(maskOf(n)); return !root && sup && sup.has(c) ? s + Math.round(sup.get(c)) : s; }
  function distM() { const r = dists(null); let sp = 0, sq = 0; for (const q of r.raw) { sp += q.Pp; sq += q.Qq; } DMX = Object.assign(r, { tstv: sp / Math.max(1e-9, sq) }); TREE = null; BS = null; }
  function mkTree() { const root = tmeth() === "upgma" ? upgma(DMX.D) : nj(DMX.D), sp = new Set(), st = new Set(); splits(root, sp); splits(TRUE, st); let rf = 0; for (const x of sp) if (!st.has(x)) rf++; for (const x of st) if (!sp.has(x)) rf++; TREE = { root, sp, rf, m: tmeth() }; BS = null; }
  // bootstrap (Felsenstein 1985): баганыг буцаан сонголтоор Lp удаа түүвэрлэж модыг дахин байгуулна; салаа бүрийн давтамж
  function boot() { const B = nB(), r = rng((seed ^ 0xb007) >>> 0), Lp = ALN[0].length, wt = new Uint16Array(Lp), cnt = new Map();
    for (let b = 0; b < B; b++) { wt.fill(0); for (let k = 0; k < Lp; k++) wt[(r() * Lp) | 0]++; const D = dists(wt).D, s = new Set(); splits(tmeth() === "upgma" ? upgma(D) : nj(D), s); for (const x of s) cnt.set(x, (cnt.get(x) || 0) + 1); }
    BS = { B, sup: new Map([...TREE.sp].map((x) => [x, 100 * (cnt.get(x) || 0) / B])) }; }
  function layoutT(root) {
    const o = { lv: [], ed: [], nn: [] };
    const rec = (n, x0, isRoot) => { if (n.t != null) { o.lv.push({ t: n.t, x: x0, y: o.lv.length }); return { y: o.lv.length - 1, m: 1 << n.t }; }
      let y0 = Infinity, y1 = -Infinity, m = 0; for (const e of n.ch) { const q = rec(e.c, x0 + e.l, false); o.ed.push([x0, q.y, x0 + e.l, q.y]); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); m |= q.m; }
      o.ed.push([x0, y0, x0, y1]); const c = canon(m), k = popc(c); if (!isRoot && k >= 2 && k <= NT - 2) o.nn.push({ x: x0, y: (y0 + y1) / 2, m: c }); return { y: (y0 + y1) / 2, m }; };
    rec(root, 0, true); return o;
  }

  /* ---- 3D: мэдээллийн сангийн самбар (дараалал — зурвас, үр — шар, HSP — өнгөт), ажлын станц, филогенийн модны самбар ---- */
  const WX0 = -7.3, WZ = -2.3, SX = 6.0 / 360, RY = (i) => 0.5 + (NDB - 1 - i) * 0.112, QY = 0.5 + NDB * 0.112 + 0.12, NBAR = 2 * NDB + 4;
  X.add(X.box(6.4, 4.35, 0.08, "#0f172a", { r: 0.6 }), WX0 + 3.0, 0, WZ - 0.06);
  X.label("Мэдээллийн сан: 30 дараалал", [WX0 + 3, 4.55, WZ]); X.label("Асуулга (query)", [WX0 + 0.9, QY + 0.14, WZ]);
  const BAR = imesh(X, new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ color: X.col("#ffffff"), roughness: 0.5 }), NBAR), SEED = imesh(X, new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ color: X.col("#fde047"), toneMapped: false }), NSD);
  const cW = X.col("#ffffff"); for (let i = 0; i < NBAR; i++) { hide(BAR, i); BAR.setColorAt(i, cW); } for (let i = 0; i < NSD; i++) hide(SEED, i);
  X.tag(BAR, "Сангийн дараалал (урт ∝ н.х.); HSP: ногоон — гомолог, улаан — хуурамч, саарал — босгоос доош; шар — үр");
  const cBase = X.col("#475569"), cQ = X.col("#3b82f6"), cMask = X.col("#f97316"), cTP = X.col("#22c55e"), cFP = X.col("#ef4444"), cNS = X.col("#a8a29e");
  const cur = X.box(6.3, 0.025, 0.05, "#22d3ee", { e: "#22d3ee", ei: 1 }); cur.visible = false; X.add(cur, WX0 + 3.0, 0, WZ + 0.1);
  const selB = X.box(6.3, 0.1, 0.02, "#facc15", { e: "#facc15", ei: 0.5, op: 0.5 }); selB.visible = false; X.add(selB, WX0 + 3.0, 0, WZ - 0.005);
  X.add(X.box(5.6, 0.12, 2.4, "#dde3ea", { r: 0.7 }), 1.6, 0, -1.6); X.add(X.rbox(1.7, 0.07, 0.55, 0.03, "#334155", { r: 0.5 }), 1.6, 0.12, -0.9);
  const mon = X.monitor({ w: 5.0, h: 3.0 }); X.add(mon.g, 1.6, 0.12, -2.4); X.tag(mon.g, "Биоинформатикийн ажлын станц: BLAST ба филогенийн тайлан");
  const TX0 = 4.75, TW = 2.1, TY0 = 0.75, TH = 0.44, TZ = -1.4, NE = 20, NN = 12;
  X.add(X.box(3.3, 3.3, 0.06, "#0b1220", { r: 0.6 }), 5.95, 0, TZ - 0.07); X.label("Филогенийн мод", [5.95, 3.5, TZ]);
  const EDG = imesh(X, new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ color: X.col("#5eead4"), roughness: 0.4, emissive: X.col("#0f766e"), emissiveIntensity: 0.5 }), NE);
  const NOD = imesh(X, new T.SphereGeometry(1, 14, 10), new T.MeshStandardMaterial({ color: X.col("#ffffff"), roughness: 0.4 }), NN);
  for (let i = 0; i < NE; i++) hide(EDG, i); for (let i = 0; i < NN; i++) { hide(NOD, i); NOD.setColorAt(i, cW); }
  const cLeaf = X.col("#f8fafc"), cHi = X.col("#22c55e"), cMid = X.col("#facc15"), cLo = X.col("#ef4444"), cNode = X.col("#94a3b8");
  const LP = TX.map(() => [0, 0, 0]), LL = TX.map((n, i) => X.label(n, LP[i])), SP = [0, 1, 2, 3].map(() => [0, 0, 0]), SL = SP.map((p) => X.label("", p));

  const bar = (s, len, y, z, h, c) => { put(BAR, bk, WX0 + (s + len / 2) * SX, y, WZ + z, Math.max(0.01, len * SX), h, 0.03); BAR.setColorAt(bk++, c); };
  function drawWall() {
    bk = 0; bar(0, Q.length, QY, 0.02, 0.08, cQ);
    if (SR && SR.dm) { let a = -1, nm = 0; for (let i = 0; i <= Q.length && nm < 3; i++) { const on = i < Q.length && SR.dm[i]; if (on && a < 0) a = i; else if (!on && a >= 0) { bar(a, i - a, QY, 0.04, 0.1, cMask); a = -1; nm++; } } }
    DBS.forEach((d, i) => bar(0, d.s.length, RY(i), 0.02, 0.06, cBase));
    let s = 0; if (SR) for (const h of SR.recs) { if (h.si >= rev) continue; bar(h.ss, h.se - h.ss, RY(h.si), 0.045, 0.085, h.sig ? (DBS[h.si].hom ? cTP : cFP) : cNS);
      for (const j of h.seeds) if (s < NSD) put(SEED, s++, WX0 + (j + SR.w / 2) * SX, RY(h.si), WZ + 0.075, Math.max(0.025, SR.w * SX), 0.1, 0.03); }
    for (; bk < NBAR; bk++) hide(BAR, bk); for (; s < NSD; s++) hide(SEED, s);
    BAR.instanceMatrix.needsUpdate = true; if (BAR.instanceColor) BAR.instanceColor.needsUpdate = true; SEED.instanceMatrix.needsUpdate = true;
    const h = SR && sel >= 0 ? SR.recs[sel] : null; selB.visible = !!h && scan < 0; if (h) selB.position.y = RY(h.si) - 0.05;
  }
  function draw3T() {
    let e = 0, k = 0; LL.forEach((l) => l.show(false)); SL.forEach((l) => l.show(false));
    if (TREE) { const o = layoutT(TREE.root), mx = Math.max(1e-6, ...o.lv.map((q) => q.x)), PX = (x) => TX0 + x / mx * TW, PY = (y) => TY0 + (NT - 1 - y) * TH;
      for (const [x0, y0, x1, y1] of o.ed) { if (e >= NE) break; const hz = y0 === y1; put(EDG, e++, (PX(x0) + PX(x1)) / 2, (PY(y0) + PY(y1)) / 2, TZ, hz ? Math.abs(PX(x1) - PX(x0)) + 0.05 : 0.05, hz ? 0.05 : Math.abs(PY(y1) - PY(y0)) + 0.05, 0.05); }
      for (const q of o.lv) { put(NOD, k, PX(q.x), PY(q.y), TZ, 0.09, 0.09, 0.09); NOD.setColorAt(k++, cLeaf); const p = LP[q.t]; p[0] = PX(q.x) + 0.2; p[1] = PY(q.y) + 0.12; p[2] = TZ; LL[q.t].show(true); }
      o.nn.forEach((q, i) => { const s = BS ? BS.sup.get(q.m) : null; put(NOD, k, PX(q.x), PY(q.y), TZ + 0.03, 0.08, 0.08, 0.08); NOD.setColorAt(k++, s == null ? cNode : s >= 70 ? cHi : s >= 50 ? cMid : cLo);
        if (s != null && i < SL.length) { const p = SP[i]; p[0] = PX(q.x) - 0.1; p[1] = PY(q.y) + 0.22; p[2] = TZ; SL[i].set(nf(s, 0) + " %"); SL[i].show(true); } }); }
    for (; e < NE; e++) hide(EDG, e); for (; k < NN; k++) hide(NOD, k);
    EDG.instanceMatrix.needsUpdate = true; NOD.instanceMatrix.needsUpdate = true; if (NOD.instanceColor) NOD.instanceColor.needsUpdate = true;
  }
  /* ---- дэлгэц: BLAST тайлан эсвэл филогени ---- */
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    if (page === "blast") {
      txt(c, "blastn — нуклеотидын сангаас хайлт (завсаргүй HSP)", 22, 28, { f: F(22, 800), c: "#5eead4" });
      fitTxt(c, `w = ${wsz()} · шагнал 1 / торгууль ${pen()} · X-drop ${nf(xdr(), 0)} · E ≤ ${evE()[1]} · DUST ${P.dust ? "асаалттай" : "унтраалттай"}`, 22, 58, W - 44, { px: 18, w: 600, c: "#94a3b8" });
      if (!SR) txt(c, "«BLAST хайлт» товчоор эхлүүлнэ үү", 22, 110, { f: F(20, 600), c: "#64748b" });
      else { const k = SR.ka, CX = [22, 62, 150, 220, 300, 450, 540, 630];
        fitTxt(c, `λ = ${nf(k.lam, 3)} · K = ${nf(k.K, 3)} · H = ${nf(k.H, 3)} · m = ${SR.m}, n = ${grp(SR.n)} → m′ = ${nf(SR.mp, 1)}, n′ = ${grp(SR.npr)}`, 22, 88, W - 44, { px: 18, w: 600, c: "#cbd5e1" });
        ["#", "Дараалал", "S", "bit", "E", "Ижил", "Урт", "Үнэн (сургалтын)"].forEach((h, i) => txt(c, h, CX[i], 122, { f: F(17, 800), c: "#94a3b8" }));
        SR.recs.slice(0, 8).forEach((h, i) => { const y = 152 + i * 28, d = DBS[h.si], col = h.sig ? (d.hom ? "#86efac" : "#fca5a5") : "#64748b";
          if (i === sel) { c.fillStyle = "rgba(94,234,212,0.16)"; c.fillRect(14, y - 13, W - 28, 26); }
          [String(i + 1), d.id, String(h.sc), nf(h.bit, 1), eStr(h.E), pct(h.id, 0), String(h.qe - h.qs), d.hom ? `гомолог (${pct(d.dv, 0)})` : d.lc ? "(AT)ₙ давталт" : "санамсаргүй"].forEach((v, j) => txt(c, v, CX[j], y, { f: F(17, 700), c: col })); });
        const h = SR.recs[Math.max(0, sel)];
        if (h) { const a = Q.slice(h.qs, h.qe), b = DBS[h.si].s.slice(h.ss, h.se); let mid = ""; for (let t = 0; t < a.length; t++) mid += a[t] === b[t] ? "|" : " ";
          txt(c, `HSP #${Math.max(0, sel) + 1}: ${DBS[h.si].id}, S = ${h.sc}, bit ${nf(h.bit, 1)}, E = ${eStr(h.E)}`, 22, 398, { f: F(17, 800), c: "#e2e8f0" });
          for (let o = 0, y = 428; o < a.length && y < H - 70; o += 56, y += 70) { txt(c, `Query ${String(h.qs + o + 1).padStart(4)} ${a.slice(o, o + 56)}`, 22, y, { f: MONO(16), c: "#93c5fd" });
            txt(c, " ".repeat(11) + mid.slice(o, o + 56), 22, y + 19, { f: MONO(16), c: "#fbbf24" }); txt(c, `Sbjct ${String(h.ss + o + 1).padStart(4)} ${b.slice(o, o + 56)}`, 22, y + 38, { f: MONO(16), c: "#86efac" }); } }
        fitTxt(c, `E ≤ ${evE()[1]}: ${SR.tp + SR.fp} HSP · гомолог ${SR.tp}/${SR.nh} · хуурамч ${SR.fp} · үр ${grp(SR.nSeed)} · өргөтгөл ${grp(SR.nExt)}`, 22, H - 22, W - 44, { px: 18, w: 700, c: "#fbbf24" }); }
    } else {
      txt(c, "Филогени: зайн матриц → мод → bootstrap", 22, 28, { f: F(22, 800), c: "#5eead4" });
      fitTxt(c, `6 омог × ${alnL()} байрлал · симуляцын κ = ${nf(kapV(), 1)} · ${DMN[dmod()]} · ${tmeth() === "nj" ? "NJ" : "UPGMA"}${BS ? ` · B = ${BS.B}` : ""}`, 22, 58, W - 44, { px: 18, w: 600, c: "#94a3b8" });
      if (DMX) { TX.forEach((n, j) => txt(c, n, 96 + j * 62, 96, { f: F(17, 800), c: "#94a3b8", a: "center" }));
        TX.forEach((n, i) => { txt(c, n, 30, 126 + i * 28, { f: F(17, 800), c: "#94a3b8" }); TX.forEach((_, j) => txt(c, i === j ? "—" : nf(DMX.D[i][j], 3), 96 + j * 62, 126 + i * 28, { f: MONO(16), c: i === j ? "#475569" : "#e2e8f0", a: "center" })); });
        const fr = DMX.raw.reduce((a, b) => (b.p > a.p ? b : a));
        fitTxt(c, `Хамгийн хол ${TX[fr.i]}–${TX[fr.j]}: p ${nf(fr.p, 3)} → JC ${nf(jcD(fr.p), 3)}, K2P ${nf(k2D(fr.Pp, fr.Qq), 3)}`, 22, 310, 440, { px: 17, w: 600, c: "#cbd5e1" });
        fitTxt(c, `Транзиц/трансверс P/Q = ${nf(DMX.tstv, 2)} (JC69-д 0.5)`, 22, 338, 440, { px: 17, w: 600, c: "#cbd5e1" });
      } else txt(c, "«Зайн матриц» товчоор тооцно", 22, 110, { f: F(18, 600), c: "#64748b" });
      if (TREE) { const o = layoutT(TREE.root), mx = Math.max(1e-6, ...o.lv.map((q) => q.x)), PX = (x) => 490 + x / mx * 420, PY = (y) => 100 + y * 44;
        c.strokeStyle = "#5eead4"; c.lineWidth = 3; for (const [x0, y0, x1, y1] of o.ed) { c.beginPath(); c.moveTo(PX(x0), PY(y0)); c.lineTo(PX(x1), PY(y1)); c.stroke(); }
        o.lv.forEach((q) => txt(c, TX[q.t], PX(q.x) + 10, PY(q.y), { f: F(19, 800), c: "#f8fafc" }));
        o.nn.forEach((q) => { const s = BS ? BS.sup.get(q.m) : null; if (s != null) txt(c, nf(s, 0), PX(q.x) - 6, PY(q.y) - 14, { f: F(16, 800), c: s >= 70 ? "#86efac" : s >= 50 ? "#fde047" : "#fca5a5", a: "right" }); });
        fitTxt(c, "Newick: " + nwk(TREE.root, BS ? BS.sup : null) + ";", 22, 400, W - 44, { px: 17, w: 600, c: "#cbd5e1" });
        fitTxt(c, `Үнэн мод: ${nwk(TRUE, null)};`, 22, 432, W - 44, { px: 17, w: 600, c: "#94a3b8" });
        txt(c, `Робинсон–Фулдсын зай RF = ${TREE.rf} / ${2 * (NT - 3)}${TREE.rf ? " — топологи ялгаатай" : " — үнэн топологи"}`, 22, 468, { f: F(19, 800), c: TREE.rf ? "#fca5a5" : "#86efac" });
        if (BS) [...TREE.sp].forEach((m, i) => { const s = BS.sup.get(m) || 0; txt(c, `${spN(m)}: ${nf(s, 0)} %`, 22 + i * 220, 510, { f: F(19, 800), c: s >= 70 ? "#86efac" : s >= 50 ? "#fde047" : "#fca5a5" }); });
      } else txt(c, "Мод байгуулаагүй", 490, 110, { f: F(18, 600), c: "#64748b" });
    }
    mon.refresh();
  }
  function setChart() {
    X.plotClear();
    if (page === "blast") { X.chartCfg({ x: "Түүхий оноо S", y: "log₁₀ E", type: "scatter", yr: undefined, lines: SR ? [{ y: Math.log10(SR.thr), n: "E-ийн босго", c: "#e11d48" }] : [], series: [{ n: "Гомолог", c: "#16a34a" }, { n: "Санамсаргүй", c: "#f97316" }, { n: "Онол E(S)", c: "#94a3b8" }] });
      if (!SR) return; const lg = (e) => Math.log10(Math.max(1e-300, e)), s1 = Math.max(SR.w + 10, ...SR.recs.map((h) => h.sc)), th = [];
      for (let i = 0; i <= 40; i++) { const s = SR.w + (s1 - SR.w) * i / 40; th.push([s, lg(SR.ka.K * SR.mp * SR.npr) - SR.ka.lam * s / Math.LN10]); }
      X.plotSet(0, SR.recs.filter((h) => DBS[h.si].hom).map((h) => [h.sc, lg(h.E)])); X.plotSet(1, SR.recs.filter((h) => !DBS[h.si].hom).map((h) => [h.sc, lg(h.E)])); X.plotSet(2, th); return; }
    X.chartCfg({ x: BS ? "Салаа (хуваалт)" : "Омгийн хос", y: BS ? "Bootstrap дэмжлэг, %" : `Зай d (${DMN[dmod()]})`, type: "line", yr: BS ? [0, 100] : undefined, lines: BS ? [{ y: 70, n: "70 %", c: "#16a34a" }] : [], series: [{ n: "", c: "#0891b2" }] });
    if (BS) X.bars([...TREE.sp].map((m) => { const s = BS.sup.get(m) || 0; return [spN(m), s, s >= 70 ? "#16a34a" : s >= 50 ? "#eab308" : "#dc2626"]; })); else if (DMX) X.bars(DMX.raw.map((q) => [TX[q.i] + TX[q.j], q.d, "#0891b2"]));
  }
  function refresh() { drawWall(); draw3T(); setChart(); dirty = true; }
  const scoreS = () => !SR ? 0 : SR.tp / SR.nh >= 0.75 && !SR.fp ? 40 : SR.tp / SR.nh >= 0.5 ? 20 : 5;
  const supAll = (t) => [...TREE.sp].every((m) => (BS.sup.get(m) || 0) >= t);
  const score = () => scoreS() + (TREE ? (TREE.rf === 0 ? 30 : TREE.rf <= 2 ? 15 : 0) : 0) + (BS ? (supAll(70) ? 30 : supAll(50) ? 15 : 0) : 0);
  /* ---- тайлан ---- */
  function resRun() {
    const s = SR, k = s.ka, hint = [];
    if (s.miss.length) { if (s.pn <= -3) hint.push("1/−3 оноо ≈ 99 % ижил дараалалд тохирдог — хол гомологт 1/−1 эсвэл 1/−2 (States, Gish, Altschul 1991)"); if (s.w >= 16) hint.push("урт үгэнд үр олдох магадлал буурна — w-г багасга"); if (!hint.length) hint.push("завсаргүй HSP инделд тасардаг — X-drop-ыг өсгө"); }
    X.result(`<b>BLAST хайлт</b> (w = ${s.w}, шагнал 1 / торгууль ${s.pn}, X = ${nf(s.x0, 0)}${P.dust ? ", DUST" : ""}): индекс ${s.nW} үг${s.nMask ? ` (${s.nMask} далдалсан)` : ""}, үр <b>${grp(s.nSeed)}</b>, X-drop өргөтгөл ${grp(s.nExt)}. ` +
      `λ = ${nf(k.lam, 3)}, K = ${nf(k.K, 3)}, H = ${nf(k.H, 3)} нат; ℓ = ${nf(s.ell, 1)} → m′ = ${nf(s.mp, 1)}, n′ = ${grp(s.npr)}. E ≤ ${evE()[1]}: гомолог <b>${s.tp}/${s.nh}</b> (мэдрэг ${pct(s.tp / s.nh, 0)}), хуурамч <b>${s.fp}</b>.` +
      (s.fpl ? " Хуурамч илрүүлэлт (AT)ₙ бага нарийн төвөгтэй давталтаас үүдсэн — DUST далдлалтыг асаа." : "") +
      (s.miss.length ? ` Олдоогүй гомолог (${s.miss.map((v) => pct(v, 0)).join(", ")} ялгаатай): ${hint.join("; ")}.` : " Бүх гомологийг олов.") + `<br><b>Оноо (хайлт): ${scoreS()}/40</b>`);
  }
  function resHsp() { const h = SR.recs[sel]; if (!h) { X.note("HSP олдсонгүй", true); return; } const d = DBS[h.si];
    X.result(`<b>HSP #${sel + 1} — ${d.id}</b> (${d.hom ? `гомолог, ${pct(d.dv, 0)} ялгаатайгаар үүсгэсэн` : d.lc ? "санамсаргүй, (AT)ₙ давталттай" : "санамсаргүй"}): асуулга ${h.qs + 1}–${h.qe}, сан ${h.ss + 1}–${h.se}, урт ${h.qe - h.qs}, ижил ${pct(h.id, 0)}; ` +
      `S = ${h.sc} → bit = (λS − ln K)/ln 2 = <b>${nf(h.bit, 1)}</b>, E = K·m′·n′·e<sup>−λS</sup> = <b>${eStr(h.E)}</b> ${h.sig ? "— ач холбогдолтой" : "— босгоос дээш, санамсаргүйгээр гарч болзошгүй"}. Завсаргүй HSP индел дээр тасардаг (gapped өргөтгөл энд хийгээгүй).`); }
  function resDist() { const fr = DMX.raw.reduce((a, b) => (b.p > a.p ? b : a));
    X.result(`<b>Зайн матриц (${DMN[dmod()]}), ${alnL()} байрлал:</b> хамгийн хол хос ${TX[fr.i]}–${TX[fr.j]}: p = ${nf(fr.p, 3)} (транзиц P = ${nf(fr.Pp, 3)}, трансверс Q = ${nf(fr.Qq, 3)}) → JC69 d = ${nf(jcD(fr.p), 3)}, K2P d = <b>${nf(k2D(fr.Pp, fr.Qq), 3)}</b> орлуулалт/байрлал. ` +
      `P/Q = ${nf(DMX.tstv, 2)}: ${DMX.tstv > 0.8 ? "транзиц давамгай (JC69-д 0.5) тул K2P нь олон дахин орлуулалтыг илүү бодитой засна" : "харьцаа 0.5-д ойр — JC69 хангалттай"}; p-зай ханах тул хол хосыг дутуу үнэлнэ.`); }
  function resTree() {
    X.result(`<b>${TREE.m === "nj" ? "Хөршийг нэгтгэх (NJ, Saitou & Nei 1987)" : "UPGMA"} мод (${DMN[dmod()]}):</b> <code>${nwk(TREE.root, null)};</code><br>Үнэн мод: <code>${nwk(TRUE, null)};</code> → Робинсон–Фулдсын зай <b>RF = ${TREE.rf}</b> / ${2 * (NT - 3)}. ` +
      (TREE.rf ? (TREE.m === "upgma" ? "UPGMA молекул цагийг таамагладаг: E хурдан хувьсдаг тул D-г C-тэй буруу нэгтгэв — NJ-ээр давт." : "Топологи буруу — тэгшитгэлийг уртасгаж, K2P загвар ашиглаж давт.") : "Топологи үнэн модтой бүрэн давхцав.")); }
  function resBoot() { const v = [...TREE.sp].map((m) => `${spN(m)} — <b>${nf(BS.sup.get(m) || 0, 0)} %</b>`);
    X.result(`<b>Bootstrap (Felsenstein 1985), B = ${BS.B}, ${TREE.m === "nj" ? "NJ" : "UPGMA"} + ${DMN[dmod()]}:</b> ${v.join(", ")}. ≥ 70 % салааг найдвартай гэж үзнэ (Hillis & Bull 1993). ` +
      `Богино дотоод салбар (D–E-ийн 0.04) ба богино тэгшитгэлд дэмжлэг буурна — байрлалын тоог (${alnL()}) өөрчилж харьцуул. RF = ${TREE.rf}.<br><b>Оноо: ${score()}/100</b>`); }
  function resLatest() { if (page === "blast" && SR) resRun(); else if (BS) resBoot(); else if (TREE) resTree(); else if (DMX) resDist(); }
  function redoPhy() { const t = !!TREE, b = !!BS; if (DMX) distM(); if (DMX && t) mkTree(); if (TREE && b) boot(); }
  const spList = () => [...TREE.sp].map((m) => spN(m) + (BS ? " " + nf(BS.sup.get(m) || 0, 0) : "")).join(" · ");
  function regen() { genDB(); genAln(); SR = null; DMX = null; TREE = null; BS = null; sel = -1; scan = -1; rev = NDB; cur.visible = false; page = "blast"; }

  return {
    title: "Биоинформатик: сангаас хайлт (BLAST, E-утга) ба филогени (K2P, NJ, bootstrap)",
    goal: "Асуулгын дарааллыг 30 дараалалтай мэдээллийн сангаас <b>BLAST</b>-ийн аргаар хайх: k-mer <b>үр</b> → <b>завсаргүй X-drop</b> өргөтгөл → <b>Карлин–Альтшулын</b> λ, K, H, <b>bit оноо ба E-утга</b>; үгийн урт, онооны схем, <b>DUST</b> далдлалтын мэдрэг чанар ба хуурамч илрүүлэлтэд үзүүлэх нөлөөг тогтоох. 6 омгийн тэгшитгэлээс <b>p-зай, Жюкс–Кантор, Кимура 2P</b> зайн матриц, <b>UPGMA ба NJ</b> мод байгуулж, <b>bootstrap</b> дэмжлэг ба үнэн модтой <b>Робинсон–Фулдсын</b> зайг тооцох.",
    kit: ["Биоинформатикийн ажлын станц (BLAST+ маягийн хайлтын хэрэгсэл)", "Зохиомол нуклеотидын сан: 30 дараалал (8 гомолог, 3 (AT)ₙ давталттай)", "6 омгийн олон дарааллын тэгшитгэл (K2P загвараар симуляцлагдсан)", "Зайн загвар (p, JC69, K2P), UPGMA, NJ, bootstrap", "Newick формат, Робинсон–Фулдсын харьцуулалт"],
    theory: "<p><b>BLAST (Altschul 1990):</b> асуулгын w урттай үг бүрийг индекслэж (blastn w = 11, blastn-short 7, megablast 28), сангийн дараалалд яг таарсан үгийг <b>үр</b> гэнэ; үрээс хоёр тийш онооны нийлбэрийг тооцож, хамгийн их утгаас X-ээс илүү буурвал зогсооно (<b>X-drop</b>) → HSP. Нэг диагональ дээр өмнөх HSP-д багтсан үрийг алгасна.</p>" +
      "<p><b>Карлин–Альтшул (1990):</b> λ нь Σp<sub>i</sub>p<sub>j</sub>e<sup>λs<sub>ij</sub></sup> = 1-ийн эерэг шийд (энд 0.25e<sup>λ</sup> + 0.75e<sup>λb</sup> = 1, b — торгууль); H = λ·Σp<sub>i</sub>p<sub>j</sub>s<sub>ij</sub>e<sup>λs<sub>ij</sub></sup>; шагнал 1 үед K = (H/λ)(1 − e<sup>−λ</sup>). <b>E = K·m′·n′·e<sup>−λS</sup></b>, bit оноо S′ = (λS − ln K)/ln 2, E = m′n′·2<sup>−S′</sup>; уртын засвар ℓ = ln(Kmn)/H, m′ = m − ℓ, n′ = n − N·ℓ.</p>" +
      "<p><b>Онооны схем:</b> 1/−3 нь ≈ 99 %, 1/−1 нь ≈ 75 % ижил төстэй дарааллыг олоход тохиромжтой (States, Gish, Altschul 1991). <b>DUST</b> (Morgulis 2006) — бага нарийн төвөгтэй мужийг үрээс хасна; энд 16 н.х. цонхны триплетийн давталтын оноогоор хялбаршуулсан.</p>" +
      "<p><b>Зай:</b> p = P + Q (P — транзиц, Q — трансверсийн хувь); JC69: d = −¾ln(1 − 4p/3); <b>K2P (Kimura 1980):</b> d = −½ln(1 − 2P − Q) − ¼ln(1 − 2Q). <b>Мод:</b> UPGMA — молекул цагийг шаардана; NJ (Saitou & Nei 1987) — Q<sub>ij</sub> = (n − 2)d<sub>ij</sub> − r<sub>i</sub> − r<sub>j</sub>. <b>Bootstrap</b> — баганыг буцаан сонголтоор B удаа дахин түүвэрлэж салаа бүрийн давтамжийг тоолно. <b>RF</b> — хоёр модны ялгаатай хуваалтын тоо (6 омогт ≤ 6).</p>",
    safety: "Тооцооллын лаборатори — биологийн эрсдэлгүй; бүх дараалал зохиомол. Өгөгдлийн ёс зүй: хүний болон эмнэлгийн дарааллыг зөвшөөрөлгүй нийтийн серверт (NCBI BLAST г.м.) илгээхгүй, нууцлалтай өгөгдлийг дотоод серверт ажиллуулна. Том сангийн хайлтад E-утгын босгыг сангийн хэмжээтэй уялдуулж, олон харьцуулалтын хуурамч илрүүлэлтийг тооцно.",
    steps: ["Асуулга, үгийн урт, онооны схем, DUST-ийг сонгоно", "BLAST хайлт: үр → X-drop өргөтгөл → HSP", "E-утга, bit оноо, мэдрэг чанар, хуурамч илрүүлэлтийг үнэлнэ", "6 омгийн зайн матрицыг (p / JC69 / K2P) тооцно", "UPGMA эсвэл NJ мод байгуулж үнэн модтой (RF) харьцуулна", "Bootstrap-аар салаа бүрийн дэмжлэгийг үнэлнэ"],
    params: [
      { k: "Lq", n: "Асуулгын урт", u: "н.х.", min: 60, max: 200, step: 10, v: 120 },
      { k: "w", n: "Үгийн урт (word size)", opts: [["11", "11 (blastn)"], ["7", "7 (blastn-short)"], ["16", "16"], ["28", "28 (megablast)"]], v: "11" },
      { k: "pen", n: "Тааралтгүйн торгууль (шагнал +1)", min: -5, max: -1, step: 1, v: -3 },
      { k: "xd", n: "X-drop (түүхий оноо)", min: 4, max: 40, step: 2, v: 20 },
      { k: "ev", n: "E-утгын босго", opts: [["0.001", "10⁻³"], ["10", "10"], ["1e-10", "10⁻¹⁰"]], v: "0.001" },
      { k: "dust", n: "Бага нарийн төвөгтэй мужийг далдлах (DUST)", bool: true, v: false },
      { k: "Lp", n: "Олон дарааллын тэгшитгэлийн урт", u: "байрлал", min: 200, max: 1200, step: 100, v: 600 },
      { k: "kap", n: "Симуляцын транзиц/трансверс κ", min: 1, max: 10, step: 0.5, v: 4 },
      { k: "dm", n: "Зайн загвар", opts: [["k2p", "Кимура 2P (K2P)"], ["jc", "Жюкс–Кантор (JC69)"], ["p", "p-зай (засваргүй)"]], v: "k2p" },
      { k: "tm", n: "Модны арга", opts: [["nj", "Хөршийг нэгтгэх (NJ)"], ["upgma", "UPGMA"]], v: "nj" },
      { k: "B", n: "Bootstrap давталт B", min: 50, max: 500, step: 50, v: 200 },
    ],
    actions: [{ k: "run", n: "BLAST хайлт", icon: "play", pri: true }, { k: "hsp", n: "Дараагийн HSP", icon: "eye" }, { k: "dist", n: "Зайн матриц", icon: "board" },
      { k: "tree", n: "Мод байгуулах", icon: "check" }, { k: "boot", n: "Bootstrap", icon: "shuffle" }, { k: "new", n: "Шинэ өгөгдөл", icon: "reset" }],
    chart: { x: "Түүхий оноо S", y: "log₁₀ E", type: "scatter", series: [{ n: "Гомолог", c: "#16a34a" }, { n: "Санамсаргүй", c: "#f97316" }, { n: "Онол E(S)", c: "#94a3b8" }] },
    cols: ["Алхам", "Тохиргоо", "Үр дүн", "Үзүүлэлт", "Үнэлгээ"],
    view: { pos: [0.3, 6.6, 14.6], target: [0.2, 1.9, -1.6] },
    reset() { seed = newSeed(); regen(); X.clearRows(); X.result(null); lastSig = sig(); refresh(); },
    onParam(k) {
      scan = -1; rev = NDB; cur.visible = false;
      if (k === "Lq") { genDB(); if (SR) search(); }
      else if (k === "w" || k === "pen" || k === "xd" || k === "ev" || k === "dust") { if (SR) search(); }
      else if (k === "kap" || k === "Lp") { genAln(); redoPhy(); }
      else if (k === "dm" || k === "tm") redoPhy();
      else if (k === "B") { if (BS) boot(); }
      lastSig = sig(); refresh(); resLatest();
    },
    onAction(k) {
      if (k === "new") { seed = newSeed(); regen(); X.clearRows(); X.result(null); }
      else if (k === "run") { search(); scan = 0; rev = 0; cur.visible = true; page = "blast"; X.step(0); X.step(1); X.step(2);
        X.row(["BLAST хайлт", `w ${SR.w} · 1/${SR.pn} · X ${nf(SR.x0, 0)}${P.dust ? " · DUST" : ""}`, `үр ${grp(SR.nSeed)}, өргөтгөл ${grp(SR.nExt)}`, `E ≤ ${evE()[1]}: ${SR.tp + SR.fp} HSP`, `мэдрэг ${pct(SR.tp / SR.nh, 0)}, хуурамч ${SR.fp}`]); resRun(); }
      else if (k === "hsp") { if (!SR) search(); scan = -1; rev = NDB; cur.visible = false; sel = SR.recs.length ? (sel + 1) % Math.min(8, SR.recs.length) : -1; page = "blast"; X.step(2); resHsp(); }
      else if (k === "dist") { distM(); page = "phylo"; X.step(3); X.row(["Зайн матриц", DMN[dmod()], `max d ${nf(Math.max(...DMX.raw.map((q) => q.d)), 3)}`, `P/Q ${nf(DMX.tstv, 2)}`, `${alnL()} байрлал`]); resDist(); }
      else if (k === "tree") { if (!DMX) distM(); mkTree(); page = "phylo"; X.step(3); X.step(4); X.row(["Мод", `${TREE.m === "nj" ? "NJ" : "UPGMA"} · ${dmod().toUpperCase()}`, spList(), `RF ${TREE.rf}`, TREE.rf ? "буруу салаатай" : "үнэн топологи"]); resTree(); }
      else if (k === "boot") { if (!DMX) distM(); if (!TREE) mkTree(); boot(); page = "phylo"; X.step(5);
        X.row(["Bootstrap", `B ${BS.B} · ${TREE.m === "nj" ? "NJ" : "UPGMA"}`, spList(), `RF ${TREE.rf}`, `≥ 70 %: ${[...TREE.sp].filter((m) => (BS.sup.get(m) || 0) >= 70).length}/${TREE.sp.size}`]); resBoot(); }
      lastSig = sig(); refresh();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (scan >= 0) { scan = Math.min(NDB, scan + dt * 9); cur.position.y = RY(Math.min(NDB - 1, scan)) - 0.06; const r2 = Math.floor(scan);
        if (r2 !== rev) { rev = r2; drawWall(); } if (scan >= NDB) { scan = -1; rev = NDB; cur.visible = false; drawWall(); dirty = true; } }
      if (dirty && g6(dt)) { dirty = false; drawMon(); }
    },
    read() { const h = SR ? SR.recs[Math.max(0, sel)] : null;
      return [["Асуулга", `${Q.length} н.х.`], ["λ / K", SR ? `${nf(SR.ka.lam, 3)} / ${nf(SR.ka.K, 3)}` : "—"], ["Шилдэг E", h ? eStr(h.E) : "—"], ["Мэдрэг чанар", SR ? pct(SR.tp / SR.nh, 0) : "—"],
        ["Зайн загвар", DMN[dmod()]], ["RF зай", TREE ? TREE.rf : "—"], ["Bootstrap min", BS ? nf(Math.min(...BS.sup.values()), 0) + " %" : "—"]]; },
    busy: () => scan >= 0,
    snap: () => ({ seed, sr: !!SR, sel, dm: !!DMX, tr: !!TREE, bs: !!BS, page }),
    load(s) {
      if (!s || typeof s !== "object") return; const ns = (+s.seed >>> 0) || seed, f = ns !== seed || sig() !== lastSig; let ch = f;
      if (f) { seed = ns; genDB(); genAln(); }
      if (s.sr && (!SR || f)) { search(); ch = true; } else if (!s.sr && SR) { SR = null; ch = true; }
      if (s.dm && (!DMX || f)) { distM(); ch = true; } else if (!s.dm && DMX) { DMX = null; TREE = null; BS = null; ch = true; }
      if (DMX && s.tr && !TREE) { mkTree(); ch = true; } else if (!s.tr && TREE) { TREE = null; BS = null; ch = true; }
      if (TREE && s.bs && !BS) { boot(); ch = true; } else if (!s.bs && BS) { BS = null; ch = true; }
      const sl = SR ? sInt(s.sel, -1, Math.min(8, SR.recs.length) - 1, -1) : -1, pg = s.page === "phylo" ? "phylo" : "blast"; if (sl !== sel || pg !== page) { sel = sl; page = pg; ch = true; }
      if (ch) { scan = -1; rev = NDB; cur.visible = false; lastSig = sig(); refresh(); resLatest(); }
    },
    dispose() { },
  };
};

/* ======================= бүртгэл ======================= */
L.sim("btech", (X, mode, sub) => (M[mode] || M.cell)(X, sub));
})();
