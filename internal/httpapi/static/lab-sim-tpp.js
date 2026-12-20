/* surgalt.mn — лабораторийн хөдөлгүүр «tpp»: дулааны цахилгаан станцын инженерчлэл (их сургуулийн «ДЦС» хөтөлбөр).
   boiler — бөмбөрт уурын зуух (БКЗ маягийн): асаалтын дараалал (вентиляц → мазутаар асаах → даралт өсгөх → тоосон нүүрс), түлш/агаар → уурын
            даралт ба гарц (хуримтлалын динамик), бөмбөрийн түвшин (shrink–swell), буцах тэнцлийн аргаар q₂…q₆ ба шууд тэнцэл, утааны хий, продувк
   turb   — уурын турбин: шатны бүлгүүдийн h–s (Молье) тэлэлт, изэнтроп ашигт үйл (Бауманы чийгийн засвар), Стодолын конус хууль, дулаан сорогч,
            хурдны регулятор (droop), ачаалал хаях үеийн хурд, автомат хамгаалалт 110 %, хүйтэн асаалтын роторын дулааны хүчдэл (радиаль дулаан дамжуулалт)
   rank   — Ренкиний цикл: энгийн / дахин халаалт / 1–3 регенерацийн халаагуур (нээлттэй, хаалттай), T–s диаграмм, η_th, Карно, чийгшил
   cond   — гадаргуут конденсатор: HEI-ийн дулаан дамжуулалт, ε-NTU, TTD, вакуум, агаар нэвчилт ба эжектор, бохирдол, Меркелийн хөргөх цамхаг,
            ЦНД-ийн гаралтын хурдны алдагдал → вакуумын турбины чадалд нөлөө, вакуумын нягтын туршилт
   comb   — нүүрсний шаталт: элементийн найрлага, нормативын аргын эзэлхүүн (V⁰, V_RO₂ …), α, утааны хийн O₂/CO₂/CO, q₂/q₃/q₄ ба α-ийн оновч,
            адиабат дөлийн температур, NOₓ-ийн хандлага (дулааны + түлшний), тоосон нүүрсний тээрэм (R₉₀, хувийн зарцуулалт, гаралтын температур)
   water  — ус бэлтгэл: H-катион, OH-анион солилцуур (ажлын багтаамж, сэргээлтийн хувийн зарцуулалт, нэвтрэлтийн муруй), урвуу осмос, деаэратор,
            зуухны усны хими (фосфатын pH, SiO₂-ийн уурт шилжилт, дамжуулах чанар), продувкийн тооцоо
   plant  — ДЦС-ын блок (БКЗ-420-140 + Т-100-130): 3D масштаб загвар + HMI мнемосхем, асаалтын алхмууд, удирдлагын горим (зуух/турбин даган,
            хосолсон), CHP горим, гэмтэл (тэжээлийн насос, хөргөх усны насос, сүлжээ салах)
   eff    — станцын үр ашиг: gross/net heat rate, нөхцөлт түлшний хувийн зарцуулалт, CHP түлш хуваарилалт (физик, эксерги), өөрийн хэрэгцээ,
            хэсэгчилсэн ачааллын муруй, блокуудын хооронд тэнцүү өсөлтийн хувиар (λ) оновчтой хуваарилах, B–P туршилтаас квадрат муруй тааруулах
   Уурын шинж — IAPWS-IF97 (1, 2, 4-р муж; албан ёсны туршилтын цэгүүдтэй таарна). Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. 1 = 1 дм (том
   тоног төхөөрөмжийг масштабтай загвараар). Кадр бүрд геометр, материал үүсгэхгүй; канвасыг өөрчлөгдсөн үед, хязгаарлагдсан давтамжтай зурна. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, SQ3 = Math.sqrt(3), W50 = TAU * 50;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : a >= 1 ? 2 : 3)); };
const lg = (v) => Math.log10(Math.max(v, 1e-12));
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0 });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; return m;
};
const basic = (X, o = {}) => { const tr = o.op != null || !!o.tr; return new T.MeshBasicMaterial({ color: X.col(o.c || "#ffffff"), map: o.map || null, transparent: tr, opacity: o.op ?? 1, side: o.side ? T.DoubleSide : T.FrontSide, depthWrite: !tr, toneMapped: false, blending: o.add ? T.AdditiveBlending : T.NormalBlending }); };
const UP = T ? new T.Vector3(0, 1, 0) : null, _d = T ? new T.Vector3() : null;
function seg(m, ax, ay, az, bx, by, bz) { _d.set(bx - ax, by - ay, bz - az); const len = _d.length() || 1e-6; m.position.set(ax, ay, az); m.scale.set(1, len, 1); m.quaternion.setFromUnitVectors(UP, _d.divideScalar(len)); return m; }
const rod = (X, r, c, o) => X.cyl(r, r, 1, c, Object.assign({ seg: 12 }, o || {}));
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
function shadow(g) { g.traverse((m) => { if (m.isMesh && !m.material.transparent && !m.isInstancedMesh) { m.castShadow = true; m.receiveShadow = true; } }); return g; }
// сийдтэй санамсаргүй тоо (mulberry32) ба Гауссын шуугиан — хамтрагчид ижил дараалал авна
function rng(seed) { let s = (seed >>> 0) || 1; const r = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  r.g = () => { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * r()); }; r.seed = (v) => { s = (v >>> 0) || 1; }; return r; }

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const FONT = (px, w) => F(px, w);
const FM = (px) => `700 ${px}px ui-monospace, Menlo, Consolas, monospace`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; if (o.halo) { c.strokeStyle = o.halo; c.lineWidth = o.hw || 4; c.lineJoin = "round"; c.strokeText(s, x, y); } c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function ticks(a, b, n = 5) { if (!(b > a)) return [a]; const st0 = (b - a) / n, mag = 10 ** Math.floor(Math.log10(st0)), r = st0 / mag, st = (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag, out = []; for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + st * 1e-6 && out.length < 40; v += st) out.push(+v.toPrecision(10)); return out; }
// gplot(ctx, x, y, w, h, [{pts, c, w, dash, dots}], {xr, yr, logx, logy, xl, yl, lines, fs, dark}) — самбар / HMI дээрх график
function gplot(c, x, y, w, h, S, o = {}) {
  const fs = o.fs || 16, l = o.l ?? fs * 3.3, b = o.b ?? fs * 2.6, t = o.t ?? 10, r = o.r ?? 14, pw = w - l - r, ph = h - t - b, dk = !!o.dark;
  const fx = o.logx ? lg : (v) => v, fy = o.logy ? lg : (v) => v;
  let xa = Infinity, xb = -Infinity, ya = Infinity, yb = -Infinity;
  for (const s of S) for (const p of s.pts) { if (!Number.isFinite(p[0]) || !Number.isFinite(p[1])) continue; xa = Math.min(xa, p[0]); xb = Math.max(xb, p[0]); ya = Math.min(ya, p[1]); yb = Math.max(yb, p[1]); }
  if (o.xr) [xa, xb] = o.xr; if (o.yr) [ya, yb] = o.yr; else if (Number.isFinite(ya)) { const pd = (yb - ya) * 0.08 || 1; ya -= pd; yb += pd; }
  if (!Number.isFinite(xa) || !(xb > xa)) { xa = Number.isFinite(xa) ? xa : 0; xb = xa + 1; }
  if (!Number.isFinite(ya) || !(yb > ya)) { ya = Number.isFinite(ya) ? ya - 1 : 0; yb = ya + 2; }
  const X0 = x + l, Y0 = y + t, A = fx(xa), B = fx(xb), Cc = fy(ya), D = fy(yb);
  const sx = (v) => X0 + (fx(v) - A) / (B - A) * pw, sy = (v) => Y0 + ph - (fy(v) - Cc) / (D - Cc) * ph;
  c.save(); c.fillStyle = o.bg || (dk ? "#0b1220" : "#ffffff"); c.fillRect(X0, Y0, pw, ph);
  c.lineWidth = 1; c.strokeStyle = dk ? "#1e293b" : "#e2e8f0"; c.font = F(fs, 600);
  const xt = o.xt || (o.logx ? [0.01, 0.1, 1, 10, 100, 1000, 1e4, 1e5].filter((v) => v >= xa - 1e-9 && v <= xb + 1e-9) : ticks(xa, xb, o.nx || 5));
  const yt = o.yt || (o.logy ? [0.01, 0.1, 1, 10, 100, 1000].filter((v) => v >= ya && v <= yb) : ticks(ya, yb, o.ny || 4));
  const lc = dk ? "#94a3b8" : "#475569";
  c.textAlign = "right"; c.textBaseline = "middle";
  for (const v of yt) { const yy = sy(v); c.beginPath(); c.moveTo(X0, yy); c.lineTo(X0 + pw, yy); c.stroke(); c.fillStyle = lc; c.fillText(String(v), X0 - 6, yy); }
  c.textAlign = "center"; c.textBaseline = "top";
  for (const v of xt) { const xx = sx(v); c.beginPath(); c.moveTo(xx, Y0); c.lineTo(xx, Y0 + ph); c.stroke(); c.fillStyle = lc; c.fillText(String(v), xx, Y0 + ph + 4); }
  c.strokeStyle = dk ? "#475569" : "#94a3b8"; c.strokeRect(X0, Y0, pw, ph);
  c.beginPath(); c.rect(X0, Y0, pw, ph); c.clip();
  if (o.under) o.under(sx, sy, X0, Y0, pw, ph);
  for (const s of S) {
    if (!s.pts.length) continue; c.strokeStyle = c.fillStyle = s.c || "#2563eb"; c.lineWidth = s.w || 3; c.lineJoin = "round"; c.setLineDash(s.dash || []);
    if (s.line !== false && s.pts.length > 1) { c.beginPath(); let pen = false; for (const p of s.pts) { if (!Number.isFinite(p[1])) { pen = false; continue; } if (pen) c.lineTo(sx(p[0]), sy(p[1])); else { c.moveTo(sx(p[0]), sy(p[1])); pen = true; } } c.stroke(); }
    c.setLineDash([]);
    if (s.dots) for (const p of s.pts) { c.beginPath(); c.arc(sx(p[0]), sy(p[1]), s.dots, 0, TAU); c.fill(); }
  }
  for (const ln of o.lines || []) {
    c.strokeStyle = ln.c || "#e11d48"; c.lineWidth = 2; c.setLineDash([8, 6]); c.beginPath();
    if (ln.y != null) { c.moveTo(X0, sy(ln.y)); c.lineTo(X0 + pw, sy(ln.y)); } else { c.moveTo(sx(ln.x), Y0); c.lineTo(sx(ln.x), Y0 + ph); }
    c.stroke(); c.setLineDash([]);
    if (ln.n) txt(c, ln.n, ln.y != null ? X0 + pw - 6 : sx(ln.x) + 5, ln.y != null ? sy(ln.y) - 4 : Y0 + 6, { f: F(fs * 0.9, 700), c: ln.c || "#e11d48", a: ln.y != null ? "right" : "left", b: ln.y != null ? "bottom" : "top", halo: dk ? "#0b1220" : "#ffffff" });
  }
  if (o.over) o.over(sx, sy, X0, Y0, pw, ph);
  c.restore();
  if (o.yl) { c.save(); c.translate(x + fs * 0.75, Y0 + ph / 2); c.rotate(-Math.PI / 2); txt(c, o.yl, 0, 0, { f: F(fs, 700), c: dk ? "#cbd5e1" : "#334155", a: "center" }); c.restore(); }
  if (o.xl) txt(c, o.xl, X0 + pw / 2, y + h - fs * 0.7, { f: F(fs, 700), c: dk ? "#cbd5e1" : "#334155", a: "center" });
  return { sx, sy, X0, Y0, pw, ph };
}
// өнгөт шошготой хайрцаг (HMI/самбарын тэмдэглэгээ)
function chip(c, s, x, y, bg, fg = "#ffffff", fs = 16) { c.font = F(fs, 800); const w = c.measureText(s).width + fs; rr(c, x, y - fs * 0.75, w, fs * 1.5, fs * 0.4); c.fillStyle = bg; c.fill(); txt(c, s, x + fs / 2, y, { f: F(fs, 800), c: fg }); return w; }

/* ---------- 3D туслахууд ---------- */
// хөлтэй / хананд өлгөх самбар (X.screen): {g, scr}
function board(X, w, h, o = {}) {
  const g = new T.Group(), y0 = o.y ?? 1.0;
  const scr = X.screen(w, h, { px: o.px || 1024, bg: o.bg || "#ffffff" });
  const back = X.rbox(w + 0.24, h + 0.24, 0.1, 0.04, o.frame || "#334155", { r: 0.5 }); back.position.set(0, y0 - 0.12, -0.06); g.add(back);
  scr.mesh.position.set(0, y0 + h / 2, 0.0); g.add(scr.mesh);
  if (o.legs !== false) [-1, 1].forEach((s) => { const leg = X.cyl(0.05, 0.05, y0 + h * 0.55, "#64748b", { m: 0.6, r: 0.35, seg: 10 }); leg.position.set(s * (w / 2 - 0.4), 0, -0.17); g.add(leg); const ft = X.box(0.16, 0.05, 0.9, "#475569"); ft.position.set(s * (w / 2 - 0.4), 0, -0.17); g.add(ft); });
  return { g, scr };
}
// гэрэлт дохио: {g, set(on, hex?)} — материалын emissive-г л өөрчилнө
function lamp(X, hex = "#22c55e", r = 0.09, o = {}) {
  const m = own(X, hex, { r: 0.3, e: hex, ei: 0 }), g = new T.Group();
  const base = X.cyl(r * 1.25, r * 1.25, 0.06, "#1f2937", { seg: 16 }); base.rotation.x = Math.PI / 2; g.add(base);
  const lens = new T.Mesh(new T.SphereGeometry(r, 16, 10, 0, TAU, 0, Math.PI / 2), m); lens.rotation.x = Math.PI / 2; lens.position.z = 0.06; g.add(lens);
  let st = null, hc = hex;
  return { g, m, set(on, hx) { const c = hx || hex; if (st === on && hc === c) return; st = on; if (hc !== c) { hc = c; m.color.copy(X.col(c)); m.emissive.copy(X.col(c)); } m.emissiveIntensity = on ? (o.ei || 1.6) : 0.02; } };
}
// самбарын аналог хэмжүүр: {g, set(0..1)} — нүүр +z, канвасыг нэг удаа зурна
function meter(X, title, o = {}) {
  const w = o.w || 0.9, h = o.h || 0.75, g = new T.Group();
  const fr = X.box(w, h, 0.18, o.frame || "#1f2937", { r: 0.5 }); fr.position.set(0, -h / 2, -0.095); g.add(fr);
  const [cv, c] = canvas(256, 214); c.fillStyle = "#fbfbf5"; c.fillRect(0, 0, 256, 214);
  c.translate(128, 170); c.strokeStyle = "#111827"; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 118, -Math.PI * 0.8, -Math.PI * 0.2); c.stroke();
  const sc = o.scale || [0, 1], n = 10;
  for (let i = 0; i <= n * 5; i++) { const a = -Math.PI * 0.8 + (i / (n * 5)) * Math.PI * 0.6, l = i % 5 ? 8 : 16; c.lineWidth = i % 5 ? 1.2 : 2.4; c.beginPath(); c.moveTo(Math.cos(a) * 118, Math.sin(a) * 118); c.lineTo(Math.cos(a) * (118 - l), Math.sin(a) * (118 - l)); c.stroke(); }
  c.font = F(17, 800); c.fillStyle = "#111827"; c.textAlign = "center"; c.textBaseline = "middle";
  for (let i = 0; i <= n; i += 2) { const a = -Math.PI * 0.8 + (i / n) * Math.PI * 0.6, v = sc[0] + (sc[1] - sc[0]) * i / n; c.fillText(String(+v.toPrecision(3)), Math.cos(a) * 86, Math.sin(a) * 86); }
  if (o.red != null) { const a = -Math.PI * 0.8 + o.red * Math.PI * 0.6; c.strokeStyle = "#dc2626"; c.lineWidth = 6; c.beginPath(); c.arc(0, 0, 112, a, -Math.PI * 0.2); c.stroke(); }
  c.font = F(26, 800); c.fillText(title, 0, -36);
  const face = new T.Mesh(new T.PlaneGeometry(w * 0.9, h * 0.9), new T.MeshBasicMaterial({ map: ctex(cv), toneMapped: false })); face.position.z = 0.005; g.add(face);
  const pv = new T.Group(); pv.position.set(0, -h * 0.45 + h * 0.9 * (44 / 214), 0.012); g.add(pv);
  const ng = new T.BoxGeometry(0.012, h * 0.62, 0.004); ng.translate(0, h * 0.31, 0);
  const needle = new T.Mesh(ng, X.mat("#b91c1c", { r: 0.4 })); pv.add(needle);
  let lastA = 99;
  return { g, set(f) { const a = 0.3 * Math.PI * (1 - 2 * clamp(fin(f), -0.02, 1.05)); if (Math.abs(a - lastA) > 1e-4) { lastA = a; needle.rotation.z = a; } } };
}
// аппаратын шүүгээ (хаалганы заадас, бариултай)
function cabinet(X, w, h, d, hex = "#d4d9df", o = {}) {
  const g = new T.Group(); g.add(X.rbox(w, h, d, 0.04, hex, { r: 0.55, m: 0.15 }));
  const nd = o.doors || 1, dw = w / nd;
  for (let i = 0; i < nd; i++) {
    const s = X.box(0.012, h * 0.94, 0.01, "#6b7280"); s.position.set(-w / 2 + dw * i + 0.02, h * 0.03, d / 2 + 0.004); if (i) g.add(s);
    const hd = X.box(0.05, 0.28, 0.05, "#374151", { m: 0.5 }); hd.position.set(-w / 2 + dw * (i + 1) - 0.12, h * 0.48, d / 2 + 0.02); g.add(hd);
  }
  if (o.plinth !== false) { const p = X.box(w, 0.12, d * 0.96, "#1f2937"); g.add(p); }
  return g;
}
// ребертэй асинхрон хөдөлгүүрийн их бие (тэнхлэг +x): {g, shaft, box}
function motorBody(X, r = 0.45, len = 1.2, hex = "#2f6f9f", o = {}) {
  const g = new T.Group(), m = typeof hex === "string" ? X.mat(hex, { r: 0.45, m: 0.35 }) : hex;
  const body = X.cyl(r, r, len, m, { seg: 32 }); body.rotation.z = -Math.PI / 2; body.position.set(-len / 2, r + 0.12, 0); g.add(body);
  const fg = new T.BoxGeometry(len * 0.92, 0.05, r * 0.16);
  for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; if (Math.abs(Math.sin(a) + 1) < 0.25) continue; const f = new T.Mesh(fg, m); f.position.set(0, r + 0.12 + Math.sin(a) * r, Math.cos(a) * r); f.rotation.x = a; g.add(f); }
  [-1, 1].forEach((s) => { const sh = X.cyl(r * 0.92, r * 1.02, 0.1, m, { seg: 32 }); sh.rotation.z = -Math.PI / 2; sh.position.set(s > 0 ? len / 2 : -len / 2 - 0.1, r + 0.12, 0); g.add(sh); });
  const cowl = X.cyl(r * 0.95, r * 0.95, len * 0.24, "#3b4652", { seg: 32, r: 0.5 }); cowl.rotation.z = -Math.PI / 2; cowl.position.set(-len / 2 - 0.1 - len * 0.24, r + 0.12, 0); g.add(cowl);
  const box = X.box(r * 0.8, r * 0.4, r * 0.8, m); box.position.set(0, 2 * r + 0.1, 0); g.add(box);
  [-1, 1].forEach((s) => { const ft = X.box(len * 0.75, 0.14, 0.16, "#27313b", { m: 0.4 }); ft.position.set(0, 0, s * r * 0.72); g.add(ft); });
  const shaft = new T.Group(); shaft.position.set(len / 2 + 0.1, r + 0.12, 0); g.add(shaft);
  const sm = X.cyl(o.shaftR || r * 0.14, o.shaftR || r * 0.14, o.shaftL || 0.45, "#c7ccd4", { m: 0.85, r: 0.25, seg: 16 }); sm.rotation.z = -Math.PI / 2; shaft.add(sm);
  const key = X.box(0.2, 0.03, 0.04, "#9ca3af", { m: 0.8 }); key.position.set(0.2, r * 0.14, 0); shaft.add(key);
  return { g, shaft, box, axisY: r + 0.12 };
}
// гүйдлийн «импульс» (зам дагуу хөдлөх бөмбөлгүүд): {mesh, set(on, speed), tick(dt)} — нэг InstancedMesh
function pulses(X, pts, n = 24, r = 0.07, hex = "#fde047") {
  const V = pts.map((p) => new T.Vector3(...p)), Ls = [0]; for (let i = 1; i < V.length; i++) Ls.push(Ls[i - 1] + V[i].distanceTo(V[i - 1]));
  const tot = Ls[Ls.length - 1] || 1, im = new T.InstancedMesh(new T.SphereGeometry(r, 10, 8), basic(X, { c: hex, op: 0.95, add: true }), n);
  im.renderOrder = 5; const m4 = new T.Matrix4(), v = new T.Vector3(); let ph = 0, on = false, sp = 1, lim = tot;
  const at = (d) => { let i = 1; while (i < Ls.length - 1 && Ls[i] < d) i++; const u = (d - Ls[i - 1]) / Math.max(1e-6, Ls[i] - Ls[i - 1]); v.lerpVectors(V[i - 1], V[i], clamp(u, 0, 1)); return v; };
  const P = { mesh: im, set(o, s = 1, upTo) { on = o; sp = s; lim = upTo != null ? clamp(upTo, 0, 1) * tot : tot; },
    tick(dt) { if (!on) { if (P._v) { for (let i = 0; i < n; i++) { m4.makeScale(0, 0, 0); im.setMatrixAt(i, m4); } im.instanceMatrix.needsUpdate = true; P._v = false; } return; }
      P._v = true; ph = (ph + dt * sp) % 1;
      for (let i = 0; i < n; i++) { const d = ((i / n + ph) % 1) * tot; if (d > lim) m4.makeScale(0, 0, 0); else { const p = at(d); m4.makeScale(1, 1, 1); m4.setPosition(p.x, p.y, p.z); } im.setMatrixAt(i, m4); }
      im.instanceMatrix.needsUpdate = true; } };
  for (let i = 0; i < n; i++) { m4.makeScale(0, 0, 0); im.setMatrixAt(i, m4); } return P;
}

/* ---------- ДЦС-ын 3D туслахууд ---------- */
// pipe(X, [[x,y,z],…], r, hex|mat, parent) — шулуун хэсгүүд + булангийн бөмбөрцөг
function pipe(X, pts, r, m, parent) {
  const P = parent || X.g, mm = typeof m === "string" ? X.mat(m, { r: 0.45, m: 0.5 }) : m;
  for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], c = rod(X, r, mm); P.add(c); seg(c, a[0], a[1], a[2], b[0], b[1], b[2]); }
  for (let i = 1; i < pts.length - 1; i++) { const s = X.sphere(r, mm, { seg: 10 }); P.add(s); s.position.set(...pts[i]); }
  return mm;
}
// хэвтээ сав (бөмбөр, деаэратор, конденсатор): тэнхлэг x, төв (0, r, 0) — {g, body}
function hvessel(X, len, r, hex = "#9aa3ad", o = {}) {
  const g = new T.Group(), m = typeof hex === "string" ? X.mat(hex, { r: 0.45, m: 0.45 }) : hex;
  const b = X.cyl(r, r, len, m, { seg: 28 }); b.rotation.z = Math.PI / 2; b.position.set(len / 2, r, 0); g.add(b);
  [-1, 1].forEach((s) => { const e = X.sphere(r, m, { seg: 24 }); e.scale.set(o.flat ?? 0.45, 1, 1); e.position.set(s * len / 2, r, 0); g.add(e); });
  return { g, body: b, mat: m };
}
// хиперболоид хөргөх цамхаг: {g, plume}
function towerM(X, h, rb, hex = "#a3aab2") {
  const pts = []; for (let i = 0; i <= 12; i++) { const y = h * i / 12, u = (y / h - 0.72); pts.push([rb * (0.56 + 0.9 * u * u + (i === 0 ? 0.05 : 0)), y]); }
  const g = new T.Group(); const sh = X.lathe(pts, own(X, hex, { r: 0.85, side: true }), { seg: 40 }); g.add(sh);
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, c = X.cyl(0.06, 0.06, h * 0.08, "#9aa1a8", { seg: 6 }); c.position.set(Math.cos(a) * rb * 1.02, 0, Math.sin(a) * rb * 1.02); c.rotation.z = Math.cos(a) * 0.25; c.rotation.x = -Math.sin(a) * 0.25; g.add(c); }
  const pool = X.cyl(rb * 1.05, rb * 1.05, 0.06, own(X, "#3b82a6", { r: 0.2, op: 0.85 })); g.add(pool);
  return { g, shell: sh, top: h, rTop: pts[12][0] };
}
// утааны яндан (улаан-цагаан тууз)
function stackM(X, h, r = 0.35) {
  const g = new T.Group(); g.add(X.cyl(r * 0.75, r, h, "#d6d3d1", { seg: 20, r: 0.8 }));
  for (let i = 0; i < 3; i++) { const b = X.cyl(r * 0.78 - i * 0.02, r * 0.8 - i * 0.02, h * 0.06, "#dc2626", { seg: 20 }); b.position.y = h * (0.7 + i * 0.1); g.add(b); }
  return g;
}
// төвөөс зугтах насос + хөдөлгүүр (тэнхлэг x): {g, shaft}
function pumpM(X, s = 1, hex = "#2563eb") {
  const g = new T.Group(); g.add(X.box(1.5 * s, 0.12 * s, 0.6 * s, "#374151", { m: 0.4 }));
  const mo = X.cyl(0.24 * s, 0.24 * s, 0.7 * s, X.mat("#475569", { m: 0.4, r: 0.45 }), { seg: 20 }); mo.rotation.z = Math.PI / 2; mo.position.set(-0.35 * s, 0.38 * s, 0); g.add(mo);
  const vo = X.cyl(0.32 * s, 0.32 * s, 0.26 * s, X.mat(hex, { m: 0.4, r: 0.4 }), { seg: 24 }); vo.rotation.z = Math.PI / 2; vo.position.set(0.42 * s, 0.42 * s, 0); g.add(vo);
  const nz = X.cyl(0.1 * s, 0.1 * s, 0.4 * s, X.mat(hex, { m: 0.4 })); nz.position.set(0.42 * s, 0.6 * s, 0); g.add(nz);
  const shaft = new T.Group(); shaft.position.set(0.05 * s, 0.38 * s, 0); g.add(shaft);
  const cp = X.cyl(0.1 * s, 0.1 * s, 0.14 * s, "#facc15", { seg: 8 }); cp.rotation.z = Math.PI / 2; shaft.add(cp);
  return { g, shaft };
}
// дөл: {g, set(0..1, hex?)} — нэмэгдэх (additive) конусууд
function flameM(X, r = 0.3, h = 1.2, hex = "#ff9a3c") {
  const g = new T.Group(), mo = basic(X, { c: hex, op: 0.55, add: true }), mi = basic(X, { c: "#fff1b8", op: 0.75, add: true });
  const o = new T.Mesh(new T.ConeGeometry(r, h, 16, 1, true), mo), i = new T.Mesh(new T.ConeGeometry(r * 0.5, h * 0.55, 16, 1, true), mi);
  o.position.y = h / 2; i.position.y = h * 0.28; g.add(o, i); let lv = 0, ph = Math.random() * 9;
  return { g, mo, set(v, hx) { lv = clamp(v, 0, 1.4); if (hx && hx !== this._h) { this._h = hx; mo.color.copy(X.col(hx)); } },
    tick(dt) { ph += dt; const f = lv * (0.9 + 0.08 * Math.sin(ph * 21) + 0.06 * Math.sin(ph * 33)); g.visible = lv > 0.01; g.scale.set(Math.max(0.01, 0.6 + 0.4 * lv), Math.max(0.01, f), Math.max(0.01, 0.6 + 0.4 * lv)); } };
}
// утаа/уурын бөөмс (InstancedMesh): {mesh, set(rate 0..1), tick(dt)} — y0-оос дээш хөөрч томорно
function puffs(X, o = {}) {
  const n = o.n || 40, im = new T.InstancedMesh(new T.SphereGeometry(1, 10, 8), own(X, o.c || "#e5e7eb", { op: o.op ?? 0.35, r: 1 }), n), m4 = new T.Matrix4(), R = rng(o.seed || 7);
  im.renderOrder = 6; const P = Array.from({ length: n }, () => ({ a: R() * 3, x: 0, z: 0 })); let rate = 0;
  (o.parent || X.g).add(im);
  return { mesh: im, set(v) { rate = clamp(v, 0, 1.5); }, tick(dt) {
    const life = o.life || 3;
    P.forEach((p, i) => { p.a += dt; if (p.a > life) { p.a = 0; p.x = (R() - 0.5) * (o.r || 0.3); p.z = (R() - 0.5) * (o.r || 0.3); p.on = R() < rate; }
      const u = p.a / life, s = p.on ? (o.s0 || 0.15) + u * (o.s1 || 0.6) : 0;
      m4.makeScale(s, s, s); m4.setPosition(o.x + p.x + u * (o.drift || 0.6), o.y + u * (o.rise || 2.5), o.z + p.z); im.setMatrixAt(i, m4); });
    im.instanceMatrix.needsUpdate = true; } };
}
// уурын турбины загвар (тэнхлэг x): ЦВД, ЦСД, ЦНД (хос урсгалтай) + генератор. {g, rotor, shells[], cut(b), len}
function turbM(X, o = {}) {
  const g = new T.Group(), secs = o.secs || [["ЦВД", 1.7, 0.55, 0.42], ["ЦСД", 1.9, 0.7, 0.55], ["ЦНД", 2.4, 1.05, 0.95]], rotor = new T.Group(), shells = [];
  const sm = own(X, o.c || "#7c8b99", { r: 0.45, m: 0.5 }); let x = 0; const axY = o.axY || 1.25;
  g.add(X.box(o.len || 8.6, 0.5, 1.9, "#9ca3af", { r: 0.9 })); // суурь (бетон)
  rotor.position.y = axY; g.add(rotor);
  const shaft = X.cyl(0.08, 0.08, o.len || 8.6, "#c7ccd4", { m: 0.85, r: 0.25, seg: 12 }); shaft.rotation.z = Math.PI / 2; shaft.position.x = (o.len || 8.6) / 2 - 0.3; rotor.add(shaft);
  const bladeG = new T.BoxGeometry(0.04, 1, 0.07), bm = X.mat("#d4b26a", { m: 0.8, r: 0.3 }), dm = X.mat("#9aa3ad", { m: 0.7, r: 0.35 });
  for (const [nm, L, r0, r1] of secs) {
    const sh = new T.Group(); sh.position.set(x + L / 2, axY, 0); g.add(sh);
    const pts = [[r0 * 0.7, -L / 2], [r0, -L / 2 + 0.15], [r1, L / 2 - 0.15], [r1 * 0.7, L / 2]];
    const cas = X.lathe(pts.map(([a, b]) => [a, b]), sm, { seg: 30 }); cas.rotation.z = -Math.PI / 2; sh.add(cas); shells.push(cas);
    const n = Math.round(L / 0.22);
    for (let k = 0; k < n; k++) { const u = (k + 0.5) / n, rr0 = lerp(r0, r1, u) * 0.86, d = X.cyl(rr0 * 0.45, rr0 * 0.45, 0.06, dm, { seg: 16 }); d.rotation.z = Math.PI / 2; d.position.x = x + L * u - 0.3; rotor.add(d);
      const nb = 10; for (let j = 0; j < nb; j++) { const b = new T.Mesh(bladeG, bm), a = j / nb * TAU; b.scale.y = rr0 * 0.5; b.position.set(x + L * u - 0.3, Math.cos(a) * rr0 * 0.68, Math.sin(a) * rr0 * 0.68); b.rotation.x = a; rotor.add(b); } }
    const t = X.text(nm, { w: 0.7, size: 50, color: "#0f172a", bg: "#f1f5f9" }); t.position.set(x + L / 2, axY + Math.max(r0, r1) + 0.28, 0); g.add(t);
    x += L + 0.25;
  }
  const brg = (bx) => { const b = X.box(0.32, axY, 0.6, "#4b5563", { m: 0.4 }); b.position.set(bx, 0.5, 0); g.add(b); };
  brg(-0.2); let xx = 0; for (const s of secs) { xx += s[1] + 0.25; brg(xx - 0.12); }
  return { g, rotor, shells, mat: sm, axY, len: x, cut(on) { sm.transparent = on; sm.opacity = on ? 0.28 : 1; sm.depthWrite = !on; sm.needsUpdate = true; } };
}
// синхрон генератор (тэнхлэг x): {g, len}
function genM(X, len = 2.2, r = 0.75, hex = "#2f6f9f") {
  const g = new T.Group(), m = X.mat(hex, { r: 0.4, m: 0.35 });
  const b = X.cyl(r, r, len, m, { seg: 32 }); b.rotation.z = Math.PI / 2; b.position.set(len / 2, r + 0.5, 0); g.add(b);
  [0, len].forEach((x) => { const e = X.cyl(r * 0.85, r * 1.02, 0.18, m, { seg: 32 }); e.rotation.z = Math.PI / 2; e.position.set(x, r + 0.5, 0); g.add(e); });
  const base = X.box(len + 0.4, 0.5, r * 1.8, "#9ca3af", { r: 0.9 }); base.position.x = len / 2; g.add(base);
  const ex = X.cyl(r * 0.45, r * 0.45, 0.6, "#475569", { seg: 20 }); ex.rotation.z = Math.PI / 2; ex.position.set(len + 0.5, r + 0.5, 0); g.add(ex);
  return { g, len: len + 0.8 };
}
// бөмбөрт зуух (П-хэлбэр): галлах камер (зүүн), конвектив шахт (баруун), бөмбөр дээр. {g, furnM, drum, burners[], win, H}
function boilerM(X, o = {}) {
  const g = new T.Group(), H = o.H || 6.2, W = o.W || 2.4, D = o.D || 2.2;
  const [tcv, tc] = canvas(256, 256); tc.fillStyle = "#aeb5be"; tc.fillRect(0, 0, 256, 256); for (let i = 0; i < 32; i++) { tc.fillStyle = i % 2 ? "#c9cfd6" : "#8f98a3"; tc.fillRect(i * 8, 0, 5, 256); }
  tc.fillStyle = "#7b8490"; for (let j = 0; j < 4; j++) tc.fillRect(0, 30 + j * 64, 256, 4);
  const tmap = ctex(tcv); tmap.wrapS = tmap.wrapT = T.RepeatWrapping; tmap.repeat.set(3, 2);
  const furnM = own(X, "#ffffff", { r: 0.7, m: 0.2, map: tmap });
  const f = X.box(W, H, D, furnM); g.add(f);
  const sh = X.box(W * 0.8, H * 0.82, D, own(X, "#aab2bb", { r: 0.7, m: 0.2 })); sh.position.set(W * 0.95, 0, 0); g.add(sh);
  const top = X.box(W * 1.95, 0.6, D, "#9aa3ad", { r: 0.7 }); top.position.set(W * 0.42, H, 0); g.add(top);
  for (let i = 0; i < 6; i++) { const c = X.box(0.12, H + 0.6, 0.12, "#6b7280", { m: 0.5 }); c.position.set(-W / 2 - 0.08 + (i % 3) * (W * 0.9), 0, (i < 3 ? -1 : 1) * (D / 2 + 0.08)); g.add(c); }
  const drum = hvessel(X, W * 1.3, 0.32, "#8b949e"); drum.g.position.set(-W * 0.2, H + 0.6, 0); g.add(drum.g);
  // доош урсгах хоолой
  [-1, 1].forEach((s) => pipe(X, [[-W * 0.45, H + 0.85, s * 0.3], [-W / 2 - 0.25, H + 0.6, s * 0.3], [-W / 2 - 0.25, 0.3, s * 0.3]], 0.07, "#6b7280", g));
  // шатаагчид (урд хана, 2 эгнээ)
  const burners = [];
  for (let r = 0; r < 2; r++) for (let k = 0; k < 2; k++) { const b = X.cyl(0.16, 0.2, 0.35, "#57534e", { seg: 14 }); b.rotation.x = Math.PI / 2; b.position.set(-W * 0.22 + k * W * 0.44, H * 0.22 + r * 0.7, D / 2 + 0.17); g.add(b); burners.push(b); }
  // харах цонх (галын гэрэлтэлт)
  const winM = basic(X, { c: "#ff7a1a", op: 0.0, add: true });
  const win = new T.Mesh(new T.PlaneGeometry(W * 0.86, H * 0.55), winM); win.position.set(0, H * 0.45, D / 2 + 0.012); g.add(win);
  if (o.name) { const t = X.text(o.name, { w: 1.6, size: 56, color: "#0f172a", bg: "#facc15" }); t.position.set(W * 0.95, H * 0.62, D / 2 + 0.02); g.add(t); }
  return { g, furnM, drum, burners, win, winM, H, W, D };
}
// хурдны/даралтын нийтлэг HMI: зүүн дээд гарчиг
function hmiHead(c, W, s, col = "#0ea5e9") { c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, 44); c.fillStyle = col; c.fillRect(0, 42, W, 3); txt(c, s, 16, 23, { f: F(24, 800), c: "#e2e8f0" }); }
// цагийн цуваа (HMI трэнд): {push(t, [..]), get(i) → [[t,v],…]}
function trend(n = 240) { const T0 = [], V = []; return { push(t, v) { T0.push(t); V.push(v); if (T0.length > n) { T0.shift(); V.shift(); } }, get(i) { return T0.map((t, k) => [t, V[k][i]]); }, clear() { T0.length = 0; V.length = 0; }, get n() { return T0.length; }, last(i) { return V.length ? V[V.length - 1][i] : NaN; } }; }
// мнемосхемийн тэмдэг: насос (тойрог + гурвалжин), хавхлага (хоёр гурвалжин)
function mPump(c, x, y, r, on, rot) { c.lineWidth = 3; c.strokeStyle = on ? "#22c55e" : "#64748b"; c.fillStyle = on ? "rgba(34,197,94,.18)" : "#0f172a"; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.stroke();
  c.beginPath(); for (let k = 0; k < 3; k++) { const a = (rot || 0) + k * TAU / 3; c.moveTo(x, y); c.lineTo(x + Math.cos(a) * r * 0.85, y + Math.sin(a) * r * 0.85); } c.stroke(); }
function mValve(c, x, y, s, open, vert) { c.fillStyle = open > 0.02 ? "#22c55e" : "#ef4444"; c.strokeStyle = "#e2e8f0"; c.lineWidth = 1.5; c.beginPath();
  if (vert) { c.moveTo(x - s, y - s); c.lineTo(x + s, y - s); c.lineTo(x - s, y + s); c.lineTo(x + s, y + s); } else { c.moveTo(x - s, y - s); c.lineTo(x + s, y + s); c.lineTo(x + s, y - s); c.lineTo(x - s, y + s); }
  c.closePath(); c.fill(); c.stroke(); }
function mLine(c, pts, col, w = 5, dash) { c.strokeStyle = col; c.lineWidth = w; c.lineJoin = "round"; c.setLineDash(dash || []); c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); c.setLineDash([]); }
function mBox(c, x, y, w, h, s, col = "#334155", fg = "#e2e8f0") { rr(c, x, y, w, h, 8); c.fillStyle = col; c.fill(); c.strokeStyle = "#94a3b8"; c.lineWidth = 2; c.stroke(); if (s) txt(c, s, x + w / 2, y + 18, { f: F(20, 800), c: fg, a: "center" }); }
function mVal(c, s, x, y, col = "#fde047", fs = 19) { c.font = FM(fs); const w = c.measureText(s).width + 10; c.fillStyle = "rgba(2,6,23,.85)"; c.fillRect(x - 5, y - fs * 0.7, w, fs * 1.4); txt(c, s, x, y, { f: FM(fs), c: col }); }
// T–s / h–s диаграмын суурь (ханалтын бүрхүүл) — gplot-ийн цуваа
const domeTS = () => ({ pts: dome().ts, c: "#94a3b8", w: 2 });
const domeHS = () => ({ pts: dome().hs, c: "#94a3b8", w: 2 });
const nfs = (v, d) => { const t = nf(Math.abs(v), d); return (v < 0 && +t !== 0 ? "−" : "+") + t; };

/* ======================= Ус, уурын шинж (IAPWS-IF97: 1, 2, 4-р муж) =======================
   p — МПа, T — K (дотооддоо), h — кЖ/кг, s — кЖ/(кг·К), v — м³/кг. 1-р муж (шингэн) T ≤ 623.15 K, 2-р муж (уур) T ≤ 1073 K.
   Ханалтын шинж p ≤ 16.5 МПа хүртэл (3-р мужийг ашиглахгүй — дэд критик станцад хангалттай). Буцах функцуудыг Ньютоны аргаар. */
const RW = 0.461526, TK = 273.15;
const I1 = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 3, 3, 3, 4, 4, 4, 5, 8, 8, 21, 23, 29, 30, 31, 32];
const J1 = [-2, -1, 0, 1, 2, 3, 4, 5, -9, -7, -1, 0, 1, 3, -3, 0, 1, 3, 17, -4, 0, 6, -5, -2, 10, -8, -11, -6, -29, -31, -38, -39, -40, -41];
const N1 = [0.14632971213167, -0.84548187169114, -3.7563603672040, 3.3855169168385, -0.95791963387872, 0.15772038513228, -0.016616417199501, 8.1214629983568e-4,
  2.8319080123804e-4, -6.0706301565874e-4, -0.018990068218419, -0.032529748770505, -0.021841717175414, -5.2838357969930e-5, -4.7184321073267e-4, -3.0001780793026e-4,
  4.7661393906987e-5, -4.4141845330846e-6, -7.2694996297594e-16, -3.1679644845054e-5, -2.8270797985312e-6, -8.5205128120103e-10, -2.2425281908000e-6, -6.5171222895601e-7,
  -1.4341729937924e-13, -4.0516996860117e-7, -1.2734301741641e-9, -1.7424871230634e-10, -6.8762131295531e-19, 1.4478307828521e-20, 2.6335781662795e-23, -1.1947622640071e-23,
  1.8228094581404e-24, -9.3537087292458e-26];
const J0 = [0, 1, -5, -4, -3, -2, -1, 2, 3];
const N0 = [-9.6927686500217, 10.086655968018, -0.005608791128302, 0.071452738081455, -0.40710498223928, 1.4240819171444, -4.3839511319450, -0.28408632460772, 0.021268463753307];
const I2 = [1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 4, 4, 4, 5, 6, 6, 6, 7, 7, 7, 8, 8, 9, 10, 10, 10, 16, 16, 18, 20, 20, 20, 21, 22, 23, 24, 24, 24];
const J2 = [0, 1, 2, 3, 6, 1, 2, 4, 7, 36, 0, 1, 3, 6, 35, 1, 2, 3, 7, 3, 16, 35, 0, 11, 25, 8, 36, 13, 4, 10, 14, 29, 50, 57, 20, 35, 48, 21, 53, 39, 26, 40, 58];
const N2 = [-1.7731742473213e-3, -0.017834862292358, -0.045996013696365, -0.057581259083432, -0.050325278727930, -3.3032641670203e-5, -1.8948987516315e-4, -3.9392777243355e-3,
  -0.043797295650573, -2.6674547914087e-5, 2.0481737692309e-8, 4.3870667284435e-7, -3.2277677238570e-5, -1.5033924542148e-3, -0.040668253562649, -7.8847309559367e-10,
  1.2790717852285e-8, 4.8225372718507e-7, 2.2922076337661e-6, -1.6714766451061e-11, -2.1171472321355e-3, -23.895741934104, -5.9059564324270e-18, -1.2621808899101e-6,
  -0.038946842435739, 1.1256211360459e-11, -8.2311340897998, 1.9809712802088e-8, 1.0406965210174e-19, -1.0234747095929e-13, -1.0018179379511e-9, -8.0882908646985e-11,
  0.10693031879409, -0.33662250574171, 8.9185845355421e-25, 3.0629316876232e-13, -4.2002467698208e-6, -5.9056029685639e-26, 3.7826947613457e-6, -1.2768608934681e-15,
  7.3087610595061e-29, 5.5414715350778e-17, -9.4369707241210e-7];
const N4 = [1167.0521452767, -724213.16703206, -17.073846940092, 12020.824702470, -3232555.0322333, 14.915108613530, -4823.2657361591, 405113.40542057, -0.23855557567849, 650.17534844798];
// 1-р муж: шингэн ус
function r1(p, T) {
  T = clamp(T, 273.16, 623.15); const pi = p / 16.53, tau = 1386 / T, a = 7.1 - pi, b = tau - 1.222;
  let g = 0, gp = 0, gt = 0, gtt = 0;
  for (let i = 0; i < 34; i++) { const n = N1[i], I = I1[i], J = J1[i], aI = a ** I, bJ = b ** J; g += n * aI * bJ;
    if (I) gp -= n * I * a ** (I - 1) * bJ; if (J) { gt += n * aI * J * b ** (J - 1); if (J !== 1) gtt += n * aI * J * (J - 1) * b ** (J - 2); } }
  return { p, T, v: pi * gp * RW * T / (p * 1000), h: tau * gt * RW * T, s: (tau * gt - g) * RW, cp: -tau * tau * gtt * RW, x: 0 };
}
// 2-р муж: хэт халсан (ба ханасан) уур
function r2(p, T) {
  T = clamp(T, 273.16, 1100); p = Math.max(p, 1e-4); const pi = p, tau = 540 / T, b = tau - 0.5;
  let g0 = Math.log(pi), g0t = 0, g0tt = 0, gr = 0, grp = 0, grt = 0, grtt = 0;
  for (let i = 0; i < 9; i++) { const J = J0[i], n = N0[i]; g0 += n * tau ** J; if (J) { g0t += n * J * tau ** (J - 1); if (J !== 1) g0tt += n * J * (J - 1) * tau ** (J - 2); } }
  for (let i = 0; i < 43; i++) { const n = N2[i], I = I2[i], J = J2[i], pI = pi ** I, bJ = b ** J; gr += n * pI * bJ; grp += n * I * pi ** (I - 1) * bJ;
    if (J) { grt += n * pI * J * b ** (J - 1); if (J !== 1) grtt += n * pI * J * (J - 1) * b ** (J - 2); } }
  return { p, T, v: pi * (1 / pi + grp) * RW * T / (p * 1000), h: tau * (g0t + grt) * RW * T, s: (tau * (g0t + grt) - (g0 + gr)) * RW, cp: -tau * tau * (g0tt + grtt) * RW, x: 1 };
}
// 4-р муж: ханалтын даралт (МПа) ба температур (K)
function psat(T) { T = clamp(T, 273.16, 647.096); const th = T + N4[8] / (T - N4[9]), A = th * th + N4[0] * th + N4[1], B = N4[2] * th * th + N4[3] * th + N4[4], C = N4[5] * th * th + N4[6] * th + N4[7];
  return (2 * C / (-B + Math.sqrt(Math.max(0, B * B - 4 * A * C)))) ** 4; }
function tsat(p) { p = clamp(p, 611.2e-6, 22.064); const be = p ** 0.25, E = be * be + N4[2] * be + N4[5], Fq = N4[0] * be * be + N4[3] * be + N4[6], G = N4[1] * be * be + N4[4] * be + N4[7];
  const D = 2 * G / (-Fq - Math.sqrt(Math.max(0, Fq * Fq - 4 * E * G))); return (N4[9] + D - Math.sqrt(Math.max(0, (N4[9] + D) ** 2 - 4 * (N4[8] + N4[9] * D)))) / 2; }
// ханалтын шинж (шингэн ', уур ″): {T, hf, hg, sf, sg, vf, vg, r}
const SATC = new Map();
function sat(p) {
  p = clamp(p, 0.0007, 16.5); const key = Math.round(p * 1e6); let o = SATC.get(key); if (o) return o;
  const T = tsat(p), L = r1(p, T), V = r2(p, T); o = { p, T, t: T - TK, hf: L.h, hg: V.h, sf: L.s, sg: V.s, vf: L.v, vg: V.v, r: V.h - L.h };
  if (SATC.size > 4000) SATC.clear(); SATC.set(key, o); return o;
}
// Ньютоны буцаалт: f(T) → утга, df/dT ≈ cp эсвэл cp/T
function solveT(fn, key, target, T0, lo, hi) {
  let T = clamp(T0, lo, hi);
  for (let i = 0; i < 30; i++) { const st = fn(T), d = key === "h" ? st.cp : st.cp / T, e = st[key] - target; if (Math.abs(e) < 1e-6) return st; T = clamp(T - e / Math.max(d, 1e-3), lo, hi); }
  return fn(T);
}
// p, T (°C) → төлөв
function stPT(p, tC) { const T = tC + TK, Ts = tsat(Math.min(p, 22)); return T < Ts ? r1(p, T) : r2(p, T); }
// p, s → төлөв (нойтон мужид x)
function stPS(p, s) {
  const S = sat(p);
  if (s <= S.sf) return solveT((T) => r1(p, T), "s", s, S.T - 10, 273.16, S.T);
  if (s < S.sg) { const x = (s - S.sf) / (S.sg - S.sf); return { p, T: S.T, x, h: S.hf + x * S.r, s, v: S.vf + x * (S.vg - S.vf), cp: NaN, wet: true }; }
  return solveT((T) => r2(p, T), "s", s, S.T + 40, S.T, 1100);
}
// p, h → төлөв
function stPH(p, h) {
  const S = sat(p);
  if (h <= S.hf) return solveT((T) => r1(p, T), "h", h, S.T - 10, 273.16, S.T);
  if (h < S.hg) { const x = (h - S.hf) / S.r; return { p, T: S.T, x, h, s: S.sf + x * (S.sg - S.sf), v: S.vf + x * (S.vg - S.vf), cp: NaN, wet: true }; }
  return solveT((T) => r2(p, T), "h", h, S.T + 40, S.T, 1100);
}
// турбины тэлэлт: оролт (h, s), гаралтын p, изэнтроп ашигт үйл (Баумангийн чийгийн засвартай — bau = true)
function expand(st, p2, eta, bau) {
  const hs = stPS(p2, st.s).h; let h2 = st.h - eta * (st.h - hs), o = stPH(p2, h2);
  if (bau && o.wet) { const ym = (1 - o.x) / 2; h2 = st.h - eta * (1 - ym) * (st.h - hs); o = stPH(p2, h2); }
  o.hs = hs; return o;
}
// насос: шингэн (p1 дэх ханасан шингэн эсвэл өгсөн төлөв) → p2, ашигт үйл
function pump(st, p2, eta) { const w = st.v * (p2 - st.p) * 1000 / eta; return Object.assign(stPH(p2, st.h + w), { w }); }
// ханалтын бүрхүүл (T–s ба h–s), изобар — нэг удаа тооцоод кэшлэнэ
let DOME = null;
function dome() {
  if (DOME) return DOME;
  const L = [], V = [];
  for (let tC = 0.01; tC <= 350; tC += tC < 300 ? 10 : 5) { const p = psat(tC + TK), a = r1(p, tC + TK), b = r2(p, tC + TK); L.push({ s: a.s, h: a.h, t: tC }); V.push({ s: b.s, h: b.h, t: tC }); }
  const cr = { s: 4.412, h: 2087.5, t: 373.95 }, la = L[L.length - 1], va = V[V.length - 1];
  for (let k = 1; k <= 4; k++) { const u = k / 5, e = Math.sqrt(1 - u); L.push({ s: cr.s + (la.s - cr.s) * e, h: cr.h + (la.h - cr.h) * e, t: la.t + (cr.t - la.t) * u }); }
  const Vt = []; for (let k = 4; k >= 1; k--) { const u = k / 5, e = Math.sqrt(1 - u); Vt.push({ s: cr.s + (va.s - cr.s) * e, h: cr.h + (va.h - cr.h) * e, t: va.t + (cr.t - va.t) * u }); }
  DOME = { ts: L.map((q) => [q.s, q.t]).concat([[cr.s, cr.t]], Vt.map((q) => [q.s, q.t]), V.slice().reverse().map((q) => [q.s, q.t])),
    hs: L.map((q) => [q.s, q.h]).concat([[cr.s, cr.h]], Vt.map((q) => [q.s, q.h]), V.slice().reverse().map((q) => [q.s, q.h])), L, V };
  return DOME;
}
// изобар h–s диаграммд: нойтон хэсэг шулуун, хэт халсан хэсэг T-ээр
const ISO = new Map();
function isobarHS(p, tMax = 600) {
  const k = p + ":" + tMax; if (ISO.has(k)) return ISO.get(k);
  const S = sat(p), out = [[S.sf, S.hf], [S.sg, S.hg]];
  for (let t = S.t + 10; t <= tMax; t += 20) { const o = r2(p, t + TK); out.push([o.s, o.h]); }
  ISO.set(k, out); return out;
}
// Утааны хий, агаарын дундаж эзэлхүүний дулаан багтаамж (0…t °C), кЖ/(м³·К) — хүснэгт (нормативный метод)
const CT = [0, 100, 200, 300, 400, 500, 600, 700, 800, 900, 1000, 1200, 1400, 1600, 1800, 2000, 2200];
const CG = {
  CO2: [1.5998, 1.7003, 1.7873, 1.8627, 1.9297, 1.9887, 2.0411, 2.0884, 2.1311, 2.1692, 2.2035, 2.2638, 2.3136, 2.3555, 2.3915, 2.4221, 2.4489],
  N2: [1.2946, 1.2959, 1.2996, 1.3068, 1.3164, 1.3277, 1.3402, 1.3536, 1.3670, 1.3795, 1.3917, 1.4143, 1.4344, 1.4520, 1.4675, 1.4813, 1.4935],
  O2: [1.3059, 1.3176, 1.3352, 1.3561, 1.3775, 1.3980, 1.4168, 1.4344, 1.4499, 1.4645, 1.4775, 1.5005, 1.5202, 1.5378, 1.5541, 1.5692, 1.5830],
  H2O: [1.4943, 1.5052, 1.5223, 1.5424, 1.5654, 1.5897, 1.6148, 1.6412, 1.6680, 1.6957, 1.7229, 1.7769, 1.8280, 1.8761, 1.9213, 1.9628, 2.0010],
  air: [1.2971, 1.3004, 1.3071, 1.3172, 1.3289, 1.3427, 1.3565, 1.3708, 1.3842, 1.3976, 1.4097, 1.4327, 1.4528, 1.4700, 1.4855, 1.4994, 1.5114],
};
function cmean(g, t) { t = clamp(t, 0, 2200); let i = 1; while (i < CT.length - 1 && CT[i] < t) i++; const u = (t - CT[i - 1]) / (CT[i] - CT[i - 1]); return lerp(CG[g][i - 1], CG[g][i], u); }
/* Нүүрс: ажлын масс (as received), % — C, H, N, O, S, A (үнс), W (чийг); V — дэгдэмхий (шатах масст); Q — доод илчлэг (Менделеев) */
const COAL = {
  bag: { n: "Багануур (хүрэн, Б2)", C: 40.5, H: 2.6, N: 0.6, O: 12.4, S: 0.4, A: 10.0, W: 33.5, V: 44 },
  shv: { n: "Шивээ-Овоо (хүрэн, Б1)", C: 36.0, H: 2.4, N: 0.5, O: 11.6, S: 0.5, A: 11.0, W: 38.0, V: 46 },
  nal: { n: "Налайх (чулуун, Д)", C: 52.0, H: 3.4, N: 0.8, O: 11.0, S: 0.8, A: 15.0, W: 17.0, V: 38 },
  tt: { n: "Таван толгой (чулуун, энергийн)", C: 64.0, H: 4.0, N: 1.0, O: 6.4, S: 0.6, A: 18.0, W: 6.0, V: 30 },
};
// чийгийг өөрчлөхөд бусад бүрэлдэхүүнийг дахин тооцно (хуурай масс хадгалагдана)
function coalW(c, W) { W = clamp(W, 0, 60); const k = (100 - W) / (100 - c.W), o = Object.assign({}, c, { W }); for (const e of ["C", "H", "N", "O", "S", "A"]) o[e] = c[e] * k; o.Q = qnet(o); return o; }
const qnet = (c) => 339 * c.C + 1030 * c.H - 108.9 * (c.O - c.S) - 25.1 * c.W; // кЖ/кг (Менделеевийн томьёо)
// шаталтын эзэлхүүн (м³/кг, хэвийн нөхцөл), α — агаарын илүүдэл; α < 1 үед дутуу шаталт → CO
function gasV(c, a) {
  const V0 = 0.0889 * (c.C + 0.375 * c.S) + 0.265 * c.H - 0.0333 * c.O, VRO2 = 1.866 * (c.C + 0.375 * c.S) / 100, VN20 = 0.79 * V0 + 0.008 * c.N, VH2O0 = 0.111 * c.H + 0.0124 * c.W + 0.0161 * V0;
  // CO: агаар дутвал (α<1) хүчилтөрөгчийн дутагдлаас; α ≥ 1 үед холилдолтын төгс бусаас (ppm)
  const ppm = 80 + 30000 * Math.exp(-Math.max(0, a - 1) / 0.03), Vdg0 = VRO2 + VN20 + Math.max(0, a - 1) * V0;
  const VCO = Math.min(VRO2, (a < 1 ? 2 * 0.21 * (1 - a) * V0 : 0) + ppm * 1e-6 * Vdg0);
  const VO2 = Math.max(0, 0.21 * (a - 1) * V0 + VCO / 2), VN2 = VN20 + 0.79 * (a - 1) * V0, VCO2 = VRO2 - VCO;
  const VH2O = VH2O0 + 0.0161 * (a - 1) * V0, Vdg = VCO2 + VCO + VN2 + VO2, Vg = Vdg + VH2O;
  return { V0, VRO2, VN20, VH2O0, VCO, VCO2, VO2, VN2, VH2O, Vdg, Vg, O2: VO2 / Vdg * 100, CO2: VCO2 / Vdg * 100, CO: VCO / Vdg * 100, CO2max: VRO2 / (VRO2 + VN20) * 100 };
}
// утааны хийн энтальпи, кЖ/кг түлш (t °C)
function Ig(c, a, t, G) { G = G || gasV(c, a); return t * (G.VCO2 * cmean("CO2", t) + G.VCO * cmean("N2", t) + G.VN2 * cmean("N2", t) + G.VO2 * cmean("O2", t) + G.VH2O * cmean("H2O", t)) + 0.01 * c.A * 0.95 * (0.71 + 0.0005 * t) * t; }
// адиабат дөлийн температур (°C): Q_r + агаарын физик дулаан − дутуу шаталт = I_g(T)
function tAd(c, a, tAir, Q) {
  const G = gasV(c, a), Qin = (Q ?? qnet(c)) + a * G.V0 * cmean("air", tAir) * tAir - 12640 * G.VCO; let lo = 300, hi = 2600;
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (Ig(c, a, m, G) > Qin) hi = m; else lo = m; }
  return (lo + hi) / 2;
}

const ME = {};

/* ======================= boiler — бөмбөрт уурын зуух ======================= */
ME.boiler = (X) => {
  const BT = {
    b75: { n: "БКЗ-75-39ФБ (75 т/ц, 3.9 МПа, 440 °C)", D: 75, p: 3.9, pd: 4.4, t: 440, tfw: 145, tux: 155, q5: 1.2, A: 10 },
    b220: { n: "БКЗ-220-100 (220 т/ц, 9.8 МПа, 540 °C)", D: 220, p: 9.8, pd: 11.0, t: 540, tfw: 215, tux: 148, q5: 0.65, A: 20 },
    b420: { n: "БКЗ-420-140 (420 т/ц, 13.8 МПа, 560 °C)", D: 420, p: 13.8, pd: 15.2, t: 560, tfw: 230, tux: 142, q5: 0.45, A: 30 },
  };
  // загварын хугацааны хурдасгал: ажлын үед 1 бодит с = 10 с, мазутаар халаах үед 1 с = 3 мин
  const TSx = () => (ph === "ign" ? 180 : ph === "purge" ? 20 : 10);
  const bt = () => BT[X.p.bt] || BT.b420, coal = () => COAL[X.p.coal] || COAL.bag;
  const R = rng(1907);
  let N = null, ph = "cold", tm = 0, purge = 0, pd = 0.1, lev = 0, levV = 0, levM = 0, Qf = 0, Bc = 0, ui = 0, Fw = 0, Fwi = 0, D = 0, dpdt = 0, tsR = 0, tsPrev = 100;
  let tds = 20, pbd = 0, trip = "", warnT = 0, recs = [], tr = trend(300), trT = 0, dirty = true, lastAl = "", oilOn = false;
  // нэрлэсэн төлөв ба нормчлол
  function nominal() {
    const b = bt(), c = coal(), Dn = b.D / 3.6, hsh = stPT(b.p, b.t).h, hfw = stPT(b.pd + 1.5, b.tfw).h, Qn = Dn * (hsh - hfw), Qr = qnet(c);
    const e0 = losses(1, 1.2, 0, b, c).eta, Bn = Qn / (e0 / 100 * Qr);
    N = { b, c, Dn, hsh, hfw, Qn, Qr, Bn, Kv: Dn / b.pd, CT: 4.2 * Qn, tsN: tsat(b.pd) - TK, e0 };
  }
  // буцах тэнцэл: q₂…q₆ (%), ld = D/Dн
  function losses(ld, a, foul, b = bt(), c = coal()) {
    const Qr = qnet(c), aux = a + 0.25, tux = b.tux + 25 * (ld - 1) + 40 * foul + 25 * (a - 1.2), tcold = 20;
    const kV = 40 / c.V, G = (1.0 + 6 * Math.exp(-(a - 1.02) / 0.07)) * kV * (1 + 0.6 * Math.max(0, ld - 0.9)) + 1.5 * Math.max(0, 0.6 - ld);
    const q4 = 32.7 * c.A * (0.95 * G / (100 - G) + 0.05 * 2 * G / (100 - 2 * G)) / (Qr / 1000);
    const Gx = gasV(c, aux), q2 = (Ig(c, aux, tux, Gx) - aux * Gx.V0 * cmean("air", tcold) * tcold) * (100 - q4) / Qr;
    const Gt = gasV(c, a), q3 = 126.4 * Gt.CO * Gt.Vdg * (100 - q4) / Qr;
    const q5 = b.q5 / Math.max(0.3, ld), q6 = 0.05 * 560 * c.A / Qr;
    return { tux, aux, q2, q3, q4, q5, q6, G, O2t: Gt.O2, O2x: Gx.O2, CO: Gt.CO * 1e4 * Gt.Vdg / Gx.Vdg, eta: 100 - q2 - q3 - q4 - q5 - q6 };
  }
  const aEff = () => +X.p.alpha * (X.p.flt === "fd" && ph === "run" ? 0.55 : 1);
  const loadF = () => D / N.Dn, foulF = () => (X.p.flt === "foul" ? 0.7 : 0); // гадаргуугийн бохирдол (сажилт, шлак)

  /* ---- 3D: зуухны цех (масштаб загвар) ---- */
  const BX = -3.6, BO = boilerM(X, { H: 6.2, W: 2.4, D: 2.2, name: "БКЗ" }); X.add(BO.g, BX, 0, -0.6);
  X.tag(BO.g, "Бөмбөрт уурын зуух (П-хэлбэр): галлах камер (экран хоолой), дээд хэсэгт бөмбөр, баруун талд конвектив шахт (пароперегреватель, экономайзер, агаар халаагч)");
  X.tag(BO.drum.g, "Бөмбөр (барабан): уур–усны хольцыг салгах, тасралтгүй продувк эндээс авна");
  const flames = BO.burners.map((b) => { const f = flameM(X, 0.22, 1.1, "#ff8a2a"); f.g.rotation.x = -Math.PI / 2; f.g.position.set(b.position.x, b.position.y, BO.D / 2 - 0.25); BO.g.add(f.g); return f; });
  // бункер, тээрэм, тэжээгч
  const mg = new T.Group(); X.add(mg, -6.9, 0, 0.9);
  const bunk = X.cyl(0.75, 0.25, 1.6, "#6b7280", { seg: 6, m: 0.3 }); bunk.position.y = 2.4; mg.add(bunk);
  const mill = X.cyl(0.55, 0.55, 1.3, X.mat("#4b5563", { m: 0.5, r: 0.4 }), { seg: 24 }); mill.rotation.z = Math.PI / 2; mill.position.set(0, 0.85, 0); mg.add(mill);
  [-0.55, 0.55].forEach((x) => { const s = X.box(0.25, 0.3, 0.9, "#374151"); s.position.set(x, 0, 0); mg.add(s); });
  const feeder = X.box(0.5, 0.3, 0.5, "#a16207"); feeder.position.set(0, 1.9, 0); mg.add(feeder);
  X.tag(mg, "Нүүрсний бункер → тэжээгч → молотковая/шаровая тээрэм (тоосон нүүрс) → шатаагч");
  pipe(X, [[-6.9, 1.6, 0.9], [-6.9, 2.0, 1.9], [BX - 0.6, 2.0, 1.9], [BX - 0.6, 1.4, 0.75]], 0.11, "#78716c");
  // ДВ (агаар үлээгч), ДС (утаа сорогч), яндан
  const fd = pumpM(X, 1.0, "#0ea5e9"); X.add(fd.g, -0.6, 0, 2.2); X.tag(fd.g, "ДВ — агаар үлээгч сэнс: α (илүүдэл агаар)-ыг тохируулна");
  const idf = pumpM(X, 1.0, "#64748b"); X.add(idf.g, 1.7, 0, -2.4); X.tag(idf.g, "ДС — утаа сорогч: галлах камерт −20…−30 Па сийрэгжилт барина");
  const stk = stackM(X, 7.2, 0.4); X.add(stk, 3.0, 0, -2.6); X.tag(stk, "Утааны яндан");
  pipe(X, [[-1.6, 0.8, -1.0], [0.6, 0.8, -1.6], [1.6, 0.6, -2.4]], 0.2, "#9aa3ad"); pipe(X, [[2.2, 0.6, -2.4], [3.0, 0.6, -2.6]], 0.2, "#9aa3ad");
  pipe(X, [[-0.2, 0.55, 2.2], [-1.4, 0.55, 1.4], [-1.9, 0.9, 0.6]], 0.16, "#7dd3fc");
  const smoke = puffs(X, { x: 3.0, y: 7.3, z: -2.6, n: 36, c: "#d1d5db", op: 0.3, rise: 3, drift: 1.6, s0: 0.25, s1: 0.9, seed: 3 });
  // уурын шугам, тэжээлийн шугам
  const sx0 = BX - 0.1, sy0 = BO.H + 1.25;
  pipe(X, [[sx0, sy0, -0.6], [sx0, sy0 + 0.4, -0.6], [5.5, sy0 + 0.4, -0.6], [7.6, sy0 + 0.4, -0.6]], 0.12, "#b91c1c");
  const stF = pulses(X, [[sx0, sy0 + 0.4, -0.6], [7.6, sy0 + 0.4, -0.6]], 18, 0.09, "#fca5a5"); X.g.add(stF.mesh);
  pipe(X, [[7.6, 0.5, 0.2], [0.8, 0.5, 0.2], [-1.0, 0.5, 0.2], [-1.0, 6.6, -0.2], [BX + 0.6, 6.6, -0.6]], 0.08, "#2563eb");
  const fwF = pulses(X, [[7.6, 0.5, 0.2], [-1.0, 0.5, 0.2], [-1.0, 6.6, -0.2]], 18, 0.07, "#93c5fd"); X.g.add(fwF.mesh);
  X.label("Үндсэн уурын шугам → турбин", [5.6, sy0 + 0.9, -0.6]); X.label("Тэжээлийн ус", [0.4, 0.95, 0.2]);
  // түвшний шил (бөмбөрийн хажууд) ба манометр
  const lgG = new T.Group(); X.add(lgG, BX - 1.95, BO.H + 0.1, -0.1);
  const lgT = X.cyl(0.07, 0.07, 1.4, X.glass(), { seg: 12 }); lgT.renderOrder = 2; lgG.add(lgT);
  const lgW = X.box(0.1, 1, 0.1, own(X, "#38bdf8", { op: 0.85 })); lgG.add(lgW);
  [0.25, 0.7, 1.15].forEach((y, i) => { const m = X.box(0.22, 0.015, 0.02, ["#ef4444", "#22c55e", "#ef4444"][i]); m.position.set(0, y, 0.08); lgG.add(m); });
  X.tag(lgG, "Бөмбөрийн түвшний шил (±200 мм — MFT)");
  const pg = meter(X, "МПа", { scale: [0, 20], red: 0.82 }); pg.g.position.set(BX + 1.6, BO.H + 1.75, 0.0); X.g.add(pg.g);
  // HMI самбар
  const bd = board(X, 4.8, 2.9, { px: 1100, y: 0.9, bg: "#0b1220", frame: "#1e293b" }); X.add(bd.g, 3.9, 0, 1.0, -0.42);
  X.tag(bd.g, "Зуухны операторын HMI: даралт, түвшин, дулааны алдагдлууд, трэнд");
  const lblP = X.label("", [BX, BO.H + 2.2, -0.6]), lblF = X.label("", [BX, 1.0, 1.6]), lblS = X.label("", [3.0, 7.9, -2.6]);
  shadow(BO.g);

  /* ---- HMI зурах ---- */
  function drawHMI() {
    const c = bd.scr.ctx, W = bd.scr.W, H = bd.scr.H, b = N.b, ld = loadF(), Lq = losses(Math.max(ld, 0.2), aEff(), foulF());
    c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
    hmiHead(c, W, `${b.n.split(" (")[0]} · операторын HMI · ${nf(tm / 60, 1)} мин`, ph === "trip" ? "#ef4444" : "#0ea5e9");
    const PH = { cold: ["ЗОГСОЛТ", "#64748b"], purge: ["ВЕНТИЛЯЦ", "#0ea5e9"], ign: ["МАЗУТААР АСААЛТ", "#f59e0b"], run: ["АЖИЛЛАЖ БАЙНА", "#16a34a"], trip: ["MFT: " + trip, "#dc2626"] }[ph];
    chip(c, PH[0], W - 16 - Math.min(520, c.measureText(PH[0]).width + 60), 23, PH[1], "#fff", 18);
    const S = sat(pd); let y = 76; const row = (a, v, col) => { txt(c, a, 16, y, { f: F(23, 600), c: "#94a3b8" }); txt(c, v, 520, y, { f: FM(25), a: "right", c: col || "#e2e8f0" }); y += 37; };
    row("Бөмбөрийн даралт", `${nf(pd, 2)} МПа`); row("t_s / өсөлт", `${nf(S.t, 1)} °C · ${nfs(tsR, 2)} °C/мин`, Math.abs(tsR) > 2 ? "#f87171" : null);
    row("Уурын гарц D", `${nf(D * 3.6, 0)} т/ц (${nf(ld * 100, 0)} %)`); row("Тэжээлийн ус", `${nf(Fw * 3.6, 0)} т/ц`, X.p.flt === "fw" ? "#f87171" : null);
    row("Түвшин", `${nfs(lev, 0)} мм`, Math.abs(lev) > 120 ? "#f87171" : null); row("Түлш B", `${nf(Bc * N.Bn * 3.6, 1)} т/ц ${X.p.auto ? "(авто)" : ""}`);
    row("α″т / O₂", `${nf(aEff(), 2)} / ${nf(Lq.O2x, 1)} %`); row("CO", `${nf(Lq.CO, 0)} ppm`, Lq.CO > 400 ? "#f87171" : null);
    row("t_ух", `${nf(ph === "run" ? Lq.tux : 60 + 60 * Qf / N.Qn, 0)} °C`); row("Давс (зуухны ус)", `${nf(tds, 0)} мг/кг`, tds > 150 ? "#f87171" : null);
    row("η (буцах тэнцэл)", ph === "run" ? `${nf(Lq.eta, 2)} %` : "—", "#86efac");
    const tp = tr.get(0), tl = tr.get(1);
    gplot(c, 540, 54, W - 548, 300, [{ pts: tp, c: "#38bdf8", w: 4 }], { dark: true, fs: 21, yl: "p, МПа", xl: "", yr: [0, Math.max(4, N.b.pd * 1.15)], lines: [{ y: N.b.pd, n: "p ном.", c: "#22c55e" }], bg: "#020617" });
    gplot(c, 540, 356, W - 548, H - 362, [{ pts: tl, c: "#fbbf24", w: 4 }], { dark: true, fs: 21, yl: "түвшин, мм", xl: "t, мин", yr: [-260, 260], lines: [{ y: 200, c: "#ef4444" }, { y: -200, n: "MFT ±200", c: "#ef4444" }], bg: "#020617" });
    // алдагдлын баганан диаграм
    const qs = [["q₂", Lq.q2, "#f97316"], ["q₃", Lq.q3, "#eab308"], ["q₄", Lq.q4, "#a855f7"], ["q₅", Lq.q5, "#06b6d4"], ["q₆", Lq.q6, "#94a3b8"]], tot = qs.reduce((a, q) => a + q[1], 0), bw = 500;
    txt(c, `Алдагдал Σq = ${nf(tot, 2)} %`, 16, H - 96, { f: F(23, 700), c: "#cbd5e1" }); let x0 = 16;
    for (const [n, v, col] of qs) { const w = Math.max(2, v / Math.max(12, tot) * bw); c.fillStyle = col; c.fillRect(x0, H - 74, w, 30); if (w > 34) txt(c, n, x0 + 4, H - 57, { f: F(15, 800), c: "#0f172a" }); x0 += w; }
    txt(c, qs.map((q) => `${q[0]} ${nf(q[1], 2)}`).join("  "), 16, H - 24, { f: FM(19), c: "#e2e8f0" });
  }

  /* ---- үйлдлүүд ---- */
  function mft(why) { if (ph === "trip") return; ph = "trip"; trip = why; Bc = 0; ui = 0; oilOn = false; X.note("MFT — зуух аваарын зогслоо: " + why, true); X.act("coal", { on: false }); X.act("ign", { on: false }); dirty = true; }
  function record() {
    if (ph !== "run") { X.note("Тэнцлийг тогтворжсон ажлын горимд (тоосон нүүрсээр) бүртгэнэ", true); return; }
    const ld = loadF(), a = aEff(), Lq = losses(ld, a, foulF()), nz = () => 1 + R.g() * 0.004;
    if (Math.abs(tsR) > 0.6) X.note(`Горим тогтворжоогүй (t_s ${nfs(tsR, 1)} °C/мин) — шууд тэнцэлд хуримтлалын дулаан нөлөөлнө; тогтворжихыг хүлээ`, true);
    const Qu = (D * (I._dh || N.hsh - N.hfw) + (+X.p.bd / 100) * D * (sat(pd).hf - N.hfw)) * nz(), Bm = Qf / N.Qr * nz(), edir = Qu / (Bm * N.Qr) * 100;
    const r = { ld: ld * 100, a, tux: Lq.tux, q2: Lq.q2 * nz(), q3: Lq.q3, q4: Lq.q4 * nz(), q56: Lq.q5 + Lq.q6, ei: 0, ed: edir };
    r.ei = 100 - r.q2 - r.q3 - r.q4 - r.q56; recs.push(r);
    X.row([r.ld, r.a, r.tux, r.q2, r.q3, r.q4, r.q56, r.ei, r.ed]); X.step(4); if (recs.length >= 3 && new Set(recs.map((q) => Math.round(q.ld / 10))).size >= 2) X.step(5);
    plot(); conclude();
  }
  function plot() {
    const a = aEff(), f = foulF(), crv = [], q2c = [];
    for (let l = 0.35; l <= 1.101; l += 0.05) { const q = losses(l, a, f); crv.push([l * 100, q.eta]); q2c.push([l * 100, 100 - q.q2]); }
    X.plotSet(0, crv); X.plotSet(1, recs.map((r) => [r.ld, r.ei])); X.plotSet(2, recs.map((r) => [r.ld, r.ed])); X.plotSet(3, q2c);
  }
  function conclude() {
    if (!recs.length) return; const r = recs[recs.length - 1], b = N.b;
    X.result(`<b>Буцах тэнцэл:</b> η = 100 − (q₂ + q₃ + q₄ + q₅ + q₆) = 100 − (${nf(r.q2, 2)} + ${nf(r.q3, 2)} + ${nf(r.q4, 2)} + ${nf(r.q56, 2)}) = <b>${nf(r.ei, 2)} %</b>; шууд тэнцэл η = Q₁/(B·Q<sub>r</sub>) = <b>${nf(r.ed, 2)} %</b> (зөрүү ${nf(Math.abs(r.ei - r.ed), 2)} % — хэмжилтийн алдаа, хуримтлал).<br>` +
      `Хамгийн их алдагдал q₂ — утааны хийн дулаан (t<sub>ух</sub> = ${nf(r.tux, 0)} °C, α<sub>ух</sub> = ${nf(r.a + 0.25, 2)}): α 0.1-ээр буурахад q₂ ≈ 0.5 % буурна, харин α &lt; 1.1 үед CO огцом өсөж q₃, q₄ нэмэгдэнэ — оновчтой α″т ≈ 1.15–1.25. ` +
      `t<sub>ух</sub> 10 °C өсөх нь q₂-ыг ≈ 0.6 % нэмнэ (бохирдлыг үлээлгээр цэвэрлэ). Нэрлэсэн η<sub>тооц</sub> ≈ ${nf(N.e0, 1)} %.`);
  }
  function setAuto() { ui = Bc; }

  const I = {
    title: "Уурын зуух: бөмбөрт зуухны асаалт, даралт ба түвшний динамик, буцах тэнцлийн аргаар ашигт үйл (q₂…q₆)",
    goal: "Монголын ДЦС-д ажилладаг <b>БКЗ маягийн бөмбөрт уурын зууху</b>-ыг журмын дагуу асааж (вентиляц → мазутын шатаагч → даралт өсгөх → тоосон нүүрс), түлш ба агаарын зарцуулалт, уурын хэрэглээний өөрчлөлтөд <b>бөмбөрийн даралт, уурын гарц, түвшин</b> (хавдалт/агшилт) хэрхэн хариу үзүүлэхийг судлах; утааны хийн шинжилгээ ба температураар <b>буцах тэнцлийн аргаар</b> ашигт үйлийг (q₂…q₆) тодорхойлж шууд тэнцэлтэй харьцуулах, продувк ба гадаргуугийн бохирдлын нөлөөг үнэлэх.",
    kit: ["БКЗ-75/220/420 зуухны масштаб загвар ба операторын HMI", "Тоосон нүүрсний бункер, тэжээгч, тээрэм, шатаагч (мазутын гэрэлтүүлэгч)", "ДВ агаар үлээгч, ДС утаа сорогч, агаар халаагч", "Утааны хийн анализатор (O₂, CO), термопар (t_ух)", "Бөмбөрийн манометр, түвшний шил ба дифманометр", "Тасралтгүй ба үечилсэн продувкийн шугам"],
    theory: "<p><b>Шууд тэнцэл:</b> η = Q₁/(B·Q<sub>r</sub>), Q₁ = D(h<sub>пп</sub> − h<sub>пв</sub>) + D<sub>пр</sub>(h′ − h<sub>пв</sub>). <b>Буцах тэнцэл:</b> η = 100 − (q₂ + q₃ + q₄ + q₅ + q₆), %.</p>" +
      "<p>q₂ = (I<sub>ух</sub> − α<sub>ух</sub>·I⁰<sub>хв</sub>)(100 − q₄)/Q<sub>r</sub> — утааны хийн алдагдал (I<sub>ух</sub> = Σ V<sub>i</sub>(c·t)<sub>i</sub>, нормативын аргаар; хүрэн нүүрсэнд 6–9 %); q₃ = 126.4·CO·V<sub>сх</sub>(100 − q₄)/Q<sub>r</sub> (CO — %); q₄ = 32.7·A<sup>r</sup>·Σ a<sub>i</sub>Г<sub>i</sub>/(100 − Г<sub>i</sub>)/Q<sub>r</sub> — механик дутуу шаталт (Г — үнсэн дэх нүүрстөрөгч, %); q₅ = q₅<sub>ном</sub>·D<sub>ном</sub>/D — гадна хөргөлт; q₆ = a<sub>шл</sub>(ct)<sub>шл</sub>A<sup>r</sup>/Q<sub>r</sub> — шлакийн физик дулаан.</p>" +
      "<p><b>Даралтын динамик:</b> C·dp/dt = η·B·Q<sub>r</sub> − D·Δh — зуухны ус, металлын хуримтлалын багтаамж C (τ ≈ 5 мин); D ≈ K<sub>v</sub>·y·p. <b>Хавдалт (swell):</b> уурын хэрэглээ огцом өсөхөд даралт унаж ус буцалж, хоолой дахь уурын бөмбөлгийн эзэлхүүн нэмэгдэн түвшин түр <i>өснө</i> — нэг импульст (зөвхөн түвшний) регулятор буруу чиглэлд ажилладаг тул 3 элементийн удирдлага хэрэглэдэг (pctl.level лабораторийг үз).</p>" +
      "<p><b>Асаалт:</b> вентиляц ≥ 5 мин, ≥ 25 % агаараар (дэлбэрэлтээс сэргийлнэ); халаалтын үед бөмбөрийн ханалтын температурын өсөлт ≤ 1.5–2 °C/мин (бөмбөрийн дээд–доод ханын ΔT ≤ 40 °C). <b>Продувк:</b> давсны тэнцэл S<sub>зу</sub> ≈ S<sub>пв</sub>(1 + p)/p, p = D<sub>пр</sub>/D (тасралтгүй продувк 1–3 %).</p>",
    safety: "Вентиляцгүйгээр асаахыг хатуу хориглоно; дөл тасарвал (флейм-сканер) түлшийг тэр даруй хаана (MFT). Түвшин харагдахгүй болох, тэжээлийн ус тасрах үед зуухыг зогсооно — хоосон хоолойд ус өгвөл хагарна. Бөмбөрийн аюулгүйн хавхлага, манометрийг үүрэг хүлээхэд шалгана.",
    steps: ["Зуухны төрөл, нүүрсийг сонгож галлах камерыг 5 минут вентиляцлана", "Мазутын шатаагчаар асааж, ханалтын температурын өсөлтийг ≤ 2 °C/мин байлгаж даралт өсгөнө", "Даралт ≥ 25 % болмогц тоосон нүүрсэнд шилжиж, уурын хавхлагыг нээн ачаалал авна", "Уурын хэрэглээг огцом өөрчилж бөмбөрийн түвшний хавдалт/агшилтыг ажиглана", "α″т-г 1.05–1.5 хооронд өөрчилж O₂, CO, q₂, q₃-ыг бүртгэнэ («Тэнцэл бүртгэх»)", "Ачааллыг 40–100 % хооронд өөрчилж буцах ба шууд тэнцлийн η-г харьцуулна", "Продувк ба гадаргуугийн бохирдлын нөлөөг (давсжилт, q₂) үнэлнэ", "Гэмтэл оруулж (тэжээлийн ус, ДВ сэнс, хоолой цоорох) хамгаалалтыг шалгана"],
    params: [
      { k: "bt", n: "Зуух", opts: Object.entries(BT).map(([k, v]) => [k, v.n]), v: "b420" },
      { k: "coal", n: "Нүүрс", opts: Object.entries(COAL).map(([k, v]) => [k, `${v.n} · Q = ${nf(qnet(v) / 1000, 1)} МЖ/кг`]), v: "bag" },
      { k: "fuel", n: "Түлш (гар): мазут / тоосон нүүрс", u: "%", min: 0, max: 110, step: 1, v: 10 },
      { k: "auto", n: "Даралтын автомат регулятор (түлшээр)", bool: true, v: false },
      { k: "valve", n: "Уурын хавхлага (хэрэглээ)", u: "%", min: 0, max: 110, step: 1, v: 5 },
      { k: "alpha", n: "Агаарын илүүдэл α″т", min: 1.02, max: 1.6, step: 0.01, v: 1.2 },
      { k: "bd", n: "Тасралтгүй продувк", u: "% D", min: 0, max: 5, step: 0.1, v: 1.0 },
      { k: "flt", n: "Гэмтэл", opts: [["", "Хэвийн"], ["fw", "Тэжээлийн ус тасрах"], ["fd", "ДВ сэнсний нэг нь унах"], ["tube", "Экран хоолой цоорох"], ["flame", "Дөл тасрах"], ["foul", "Халах гадаргуу бохирдсон (сажилт)"]], v: "" },
    ],
    actions: [{ k: "purge", n: "Вентиляц (5 мин)", icon: "reset" }, { k: "ign", n: "Мазутаар асаах", icon: "fire" }, { k: "coal", n: "Тоосон нүүрс өгөх", icon: "play", pri: true },
      { k: "blow", n: "Үечилсэн продувк", icon: "drop" }, { k: "rec", n: "Тэнцэл бүртгэх", icon: "rec" }, { k: "mft", n: "MFT (зогсоох)", icon: "stop" }],
    chart: { x: "D/Dн, %", y: "η, %", type: "both", series: [{ n: "η загвар (одоогийн α)", c: "#2563eb" }, { n: "η буцах (хэмжсэн)", c: "#e11d48", type: "scatter" }, { n: "η шууд (хэмжсэн)", c: "#16a34a", type: "scatter" }, { n: "100 − q₂", c: "#f59e0b" }], xr: [30, 115] },
    cols: ["D/Dн, %", "α″т", "t_ух, °C", "q₂, %", "q₃, %", "q₄, %", "q₅+q₆, %", "η буцах, %", "η шууд, %"],
    view: { pos: [1.2, 7.2, 16.5], target: [-0.6, 3.2, 0] },
    reset() {
      nominal(); ph = "cold"; tm = 0; purge = 0; pd = 0.101; lev = 0; levV = 0; levM = 0; Qf = 0; Bc = 0; ui = 0; Fw = 0; Fwi = 0; D = 0; dpdt = 0; tsR = 0; tsPrev = 100; tds = 20; pbd = 0; trip = ""; recs = []; tr.clear(); oilOn = false;
      R.seed(1907); X.plotClear(); X.result(null); X.act("coal", { on: false }); X.act("ign", { on: false }); X.act("purge", { on: false }); plot(); dirty = true;
    },
    onParam(k, v) {
      if (k === "bt" || k === "coal") { nominal(); if (k === "bt") { X.clearRows(); I.reset(); return; } plot(); }
      if (k === "auto") { setAuto(); X.note(v ? "Даралтын регулятор түлшний зарцуулалтыг өөрчилж бөмбөрийн даралтыг нэрлэсэнд барина" : "Түлшийг гараар («Түлшний тэжээл») удирдана"); }
      if (k === "alpha" || k === "flt") plot(); if (k === "flt" && v === "foul") X.step(6);
      if (k === "flt" && v) X.note({ fw: "Тэжээлийн насос унав — түвшин хурдан буурна!", fd: "ДВ сэнсний нэг нь унав — агаар дутаж CO өснө", tube: "Экран хоолой цоорлоо — тэжээлийн ус ба уурын зарцуулалтын зөрүүг ажигла", flame: "Галлах камерт дөл тасарлаа!", foul: "Конвектив гадаргуу сажилтаж t_ух ≈ 30 °C өслөө — үлээлгээр цэвэрлэх шаардлагатай" }[v], true);
      dirty = true;
    },
    onAction(k) {
      if (k === "purge") { if (ph === "run" || ph === "ign") { X.note("Ажиллаж байгаа зууханд вентиляц хийхгүй — эхлээд MFT", true); return; } ph = "purge"; purge = 0; trip = ""; X.act("purge", { on: true }); X.note("ДВ, ДС асаалттай: ≥ 25 % агаараар галлах камер, утааны замыг 5 минут үлээлгэнэ"); }
      else if (k === "ign") { if (ph !== "purge" || purge < 300) { X.note("Вентиляц дуусаагүй байна — асаахыг хориглоно (тэсрэлтийн аюул)!", true); return; } ph = "ign"; oilOn = true; X.act("ign", { on: true }); X.act("purge", { on: false }); X.step(0); X.note("Мазутын гэрэлтүүлэгч асав (халаалт: 1 с = 3 мин). Мазутын тунг «Түлш»-ээр (10–20 %) тохируулж t_s-ийн өсөлтийг ≤ 2 °C/мин байлга"); }
      else if (k === "coal") { if (ph !== "ign") { X.note(ph === "run" ? "Тоосон нүүрс аль хэдийн өгч байна" : "Эхлээд мазутаар асааж даралт өсгөнө", true); return; } if (pd < 0.25 * N.b.pd) { X.note(`Даралт ${nf(pd, 2)} МПа — ${nf(0.25 * N.b.pd, 1)} МПа-аас бага: галлах камер хангалттай халаагүй, тоосон нүүрсний дөл тогтворгүй`, true); return; } ph = "run"; X.act("coal", { on: true }); X.step(1); if (+X.p.fuel < 20 && !X.p.auto) X.setParam("fuel", 30); setAuto(); X.note("Тоосон нүүрс өгөв. Хавхлагыг нээж ачаалал аваарай; мазут p ≥ 50 % үед автоматаар хаагдана"); }
      else if (k === "blow") { pbd = 6; X.note("Доод коллекторын үечилсэн продувк (≈30 с): шлам, давс зайлуулна — түвшин түр буурна"); X.step(6); }
      else if (k === "rec") record();
      else if (k === "mft") mft("гараар");
    },
    tick(dt) {
      if (!N) nominal();
      const b = N.b, h = dt * TSx(), ld0 = D / N.Dn;
      tm += h;
      // түлш ба дөл
      if (ph === "purge") { purge = Math.min(300, purge + h); if (purge >= 300 && !I._pn) { I._pn = 1; X.note("Вентиляц дууслаа — асааж болно"); } } else I._pn = 0;
      if (ph === "run") {
        if (X.p.auto) { const e = (b.pd - pd) / b.pd; ui = clamp(ui + e * h / 40, 0.25, 1.1); Bc = clamp(ui + 2.5 * e, 0.25, 1.1); } else Bc = +X.p.fuel / 100;
        if (oilOn && pd > 0.5 * b.pd) { oilOn = false; X.act("ign", { on: false }); X.note("Мазутын гэрэлтүүлэгчийг хаав (даралт ≥ 50 %)"); }
        if (X.p.flt === "flame") mft("дөл тасарсан (флейм-сканер)"); else if (aEff() < 0.95) mft("агаар дутагдсан (α < 0.95)"); else if (Bc < 0.18 && !oilOn) mft("тоосон нүүрсний дөл тогтворгүй (B < 18 %)");
      } else Bc = 0;
      const oil = ph === "ign" ? clamp(+X.p.fuel / 100, 0.04, 0.3) : ph === "run" && oilOn ? 0.12 : 0, qT = (Bc + oil) * N.Bn * N.Qr;
      Qf += (qT - Qf) * (1 - Math.exp(-h / 40));
      // уур ба даралт
      const S = sat(pd), Lq = losses(Math.max(ld0, 0.2), aEff(), foulF()), eta = ph === "run" ? Lq.eta / 100 : 0.8;
      const tsh = S.t + 1 + (b.t - S.t) * clamp(ld0 / 0.5, 0.35, 1) - 10 * foulF(), I_ = I; I_.tsh = tsh; // пароперегревателийн гаралт (впрыск t_ном-д барина)
      const dh = Math.max(200, stPT(Math.max(0.15, Math.min(b.p, pd * 0.92)), Math.max(tsh, S.t + 1)).h - N.hfw); I._dh = dh;
      D = Math.max(0, N.Kv * (+X.p.valve / 100) * Math.max(0, pd - 0.1)) * (pd > 0.12 ? 1 : 0);
      const bdF = (+X.p.bd / 100 + (pbd > 0 ? 0.03 : 0)) * Math.max(D, 0.05 * N.Dn) * (ph === "cold" ? 0 : 1), leak = X.p.flt === "tube" && ph !== "cold" ? 0.06 * N.Dn : 0;
      // хуримтлал: C_T·dt_s/dt = η·Q − D·Δh − ... (ус + металлын дулаан багтаамж), p = p_s(t_s)
      const tsx = tsat(b.pd * 1.08) - TK, dts = (eta * Qf - D * dh - bdF * (S.hf - N.hfw) - leak * (S.hg - N.hfw) - 0.006 * N.Qn * (S.t - 20) / (N.tsN - 20)) / N.CT;
      const ts = clamp(S.t + dts * h, 99.6, tsx), p0 = pd; pd = Math.max(0.101, psat(ts + TK)); dpdt = (pd - p0) / Math.max(h, 1e-6);
      if (ts >= tsx - 0.01 && !I._sv) { I._sv = 1; X.note("Бөмбөрийн аюулгүйн хавхлага онгойлоо (p > 1.08·p_ном)!", true); } if (pd < b.pd) I._sv = 0;
      tsR = lerp(tsR, dts * 60, 0.08); tsPrev = ts;
      if (ph === "ign" && tsR > 2.2 && (warnT -= dt) < 0) { warnT = 6; X.note(`Ханалтын t ${nf(tsR, 1)} °C/мин өсөж байна (≤ 2) — бөмбөрт дулааны хүчдэл! Мазутыг багасгах эсвэл хавхлагыг нээ`, true); }
      // тэжээлийн ус: нэг импульст PI (түвшингээр)
      const kp = N.Dn / 150; Fwi = clamp(Fwi + kp * (-lev) * h / 60, 0, 1.3 * N.Dn); Fw = X.p.flt === "fw" || ph === "cold" ? 0 : clamp(Fwi + kp * (-lev), 0, 1.3 * N.Dn);
      if (ph !== "cold" && Fwi === 0 && D > 0) Fwi = D;
      levM += (Fw - D - bdF - leak) * h / (600 * b.A) * 1000;
      const lvT = clamp(70 * (Qf / N.Qn) - 6000 * dpdt, -150, 160); levV += (lvT - levV) * (1 - Math.exp(-h / 8)); lev = levM + levV - 0; if (ph === "cold") { levM = 0; levV = 0; lev = 0; }
      if (ph === "run" || ph === "ign") { if (lev < -200) mft("бөмбөрийн түвшин хэт бага (−200 мм)"); if (lev > 200) mft("бөмбөрийн түвшин хэт их (+200 мм) — турбинд ус орох аюул"); }
      // давсны тэнцэл
      tds += (Fw * 1.0 - (bdF + D * 2e-4) * tds) * h / (b.A * 2 * 600) * 40 * (ph === "cold" ? 0 : 1); tds = clamp(tds, 0, 2000);
      if (pbd > 0) { pbd -= h / 5; if (pbd <= 0) X.row(["продувк", "—", "—", "—", "—", "—", "—", "—", `давс ${nf(tds, 0)} мг/кг`]); }
      if (ph === "run" && D > 0.3 * N.Dn) X.step(2); if (Math.abs(levV) > 40 && ph === "run") X.step(3); if (X.p.flt && ph === "trip") X.step(7);
      // 3D
      const fl = clamp(Qf / N.Qn / 1.1, 0, 1.2), coalFl = ph === "run" ? fl : 0;
      flames.forEach((f, i) => { f.set(i < 2 ? (oil ? 0.5 : 0) + coalFl : coalFl, ph === "run" ? (aEff() < 1.1 ? "#ff5a1a" : "#ffae42") : "#ffd27a"); f.tick(dt); });
      BO.winM.opacity = clamp(fl * 0.6, 0, 0.6); BO.winM.color.copy(X.col(aEff() < 1.1 && ph === "run" ? "#ff4d1a" : "#ff9a3c"));
      mill.rotation.x += dt * (ph === "run" ? 6 * Bc : 0); fd.shaft.rotation.x += dt * (ph === "cold" ? 0 : 30); idf.shaft.rotation.x += dt * (ph === "cold" ? 0 : 30);
      smoke.set(ph === "cold" ? 0 : 0.25 + 0.6 * fl); smoke.tick(dt); stF.set(D > 0.01, 0.3 + D / N.Dn); stF.tick(dt); fwF.set(Fw > 0.01, 0.3 + Fw / N.Dn); fwF.tick(dt);
      lgW.scale.y = clamp(0.7 + lev / 300 * 0.45, 0.02, 1.38); lgW.position.y = 0; pg.set(pd / 20);
      setL(lblP, `p = ${nf(pd, 2)} МПа · D = ${nf(D * 3.6, 0)} т/ц`); setL(lblF, ph === "run" ? `B = ${nf(Bc * N.Bn * 3.6, 1)} т/ц · α = ${nf(aEff(), 2)}` : ph === "ign" ? "мазутын дөл" : ph === "purge" ? `вентиляц ${nf(purge / 60, 1)}/5 мин` : "—");
      setL(lblS, ph === "cold" ? "" : `O₂ ${nf(Lq.O2x, 1)} % · CO ${nf(Lq.CO, 0)} ppm`);
      if ((trT += h) >= (ph === "ign" ? 60 : 5)) { trT = 0; tr.push(tm / 60, [pd, lev]); dirty = true; }
      if (dirty && (I._g = (I._g || 0) + dt) > 0.25) { I._g = 0; dirty = false; bd.scr.set(drawHMI); }
    },
    read() {
      const b = N.b, ld = loadF(), Lq = losses(Math.max(ld, 0.2), aEff(), foulF()), S = sat(pd);
      return [["Горим", { cold: "зогсолт", purge: `вентиляц ${nf(purge / 60, 1)} мин`, ign: "мазутаар асаалт", run: "ажиллаж байна", trip: "MFT: " + trip }[ph]], ["Бөмбөрийн даралт", nf(pd, 2), "МПа"], ["t_s / өсөлт", `${nf(S.t, 1)} °C / ${nfs(tsR, 2)} °C/мин`],
        ["Уурын гарц D", nf(D * 3.6, 1), "т/ц"], ["Тэжээлийн ус", nf(Fw * 3.6, 1), "т/ц"], ["Бөмбөрийн түвшин", nfs(lev, 0), "мм"], ["Түлш B", nf(Bc * N.Bn * 3.6, 2), "т/ц"],
        ["O₂ (экономайзерын ард)", ph === "run" ? nf(Lq.O2x, 2) : "—", "%"], ["CO", ph === "run" ? nf(Lq.CO, 0) : "—", "ppm"], ["t_ух", ph === "run" ? nf(Lq.tux, 0) : "—", "°C"],
        ["q₂ / q₄", ph === "run" ? `${nf(Lq.q2, 2)} / ${nf(Lq.q4, 2)} %` : "—"], ["η брутто (буцах)", ph === "run" ? nf(Lq.eta, 2) : "—", "%"], ["Зуухны усны давс", nf(tds, 0), "мг/кг"], ["Q_r нүүрс", nf(N.Qr / 1000, 2), "МЖ/кг"]];
    },
    busy: () => ph === "purge" || ph === "ign" || ph === "run",
    snap: () => ({ ph, tm, purge, pd, lev, levM, levV, Qf, Bc, ui, Fwi, tds, trip, recs, oilOn }),
    load(s) {
      if (!s) return; ph = ["cold", "purge", "ign", "run", "trip"].includes(s.ph) ? s.ph : "cold"; tm = +s.tm || 0; purge = +s.purge || 0; pd = clamp(+s.pd || 0.101, 0.101, 20);
      lev = +s.lev || 0; levM = +s.levM || 0; levV = +s.levV || 0; Qf = +s.Qf || 0; Bc = +s.Bc || 0; ui = +s.ui || 0; Fwi = +s.Fwi || 0; tds = +s.tds || 20; trip = String(s.trip || ""); oilOn = !!s.oilOn;
      recs = Array.isArray(s.recs) ? s.recs.slice(-60) : []; X.act("coal", { on: ph === "run" }); X.act("ign", { on: ph === "ign" || oilOn }); plot(); conclude(); dirty = true;
    },
  };
  return I;
};

/* ======================= turb — уурын турбин: h–s, регулятор, асаалтын дулааны хүчдэл ======================= */
ME.turb = (X) => {
  const TT = {
    k200: { n: "К-200-130 (конденсацын, дахин халаалттай)", P: 200, p0: 12.75, t0: 540, G0: 158, php: 2.75, rh: true, trh: 540, pip: 0.24, pk: 3.5, aR: 0.86, aL: 0.84, A: 16, H: 5.0, Frh: 6, ext: false },
    t100: { n: "Т-100/120-130 (дулаан сорогчтой)", P: 100, p0: 12.75, t0: 555, G0: 120, php: 2.9, rh: false, pip: 0.12, pk: 5.0, aR: 0.86, aL: 0.76, A: 7, H: 5.5, Frh: 0.6, ext: true },
  };
  const tt = () => TT[X.p.tt] || TT.k200, R = rng(2203);
  const ETA = { hp: 0.835, ip: 0.905, lp: 0.865 };
  // тогтвортой горимын тэлэлт: y — хавхлагын нээлт (0..1.05) → {pts, N, …}
  function steady(y) {
    const t = tt(), deg = X.p.flt === "ero" ? 0.92 : 1, yy = clamp(y, 0.02, 1.06), G = t.G0 * yy, part = (e) => e * deg * (1 - 0.25 * (1 - Math.min(1, yy)) ** 2);
    const s0 = stPT(t.p0, +X.p.t0), p1 = t.p0 * 0.95 * yy, s1 = stPH(Math.max(0.05, p1), s0.h); // дроссельдох (h = const)
    const php = Math.max(0.03, t.php * yy), e1 = expand(s1, php, part(ETA.hp), true), Ghp = G;
    let s2 = e1, Gip = G * t.aR, qrh = 0;
    if (t.rh) { s2 = stPT(php * 0.92, t.trh); qrh = Gip * (s2.h - e1.h); }
    const pip = t.ext ? t.pip : Math.max(0.012, t.pip * yy), e2 = expand(s2, pip, part(ETA.ip), true);
    const gx = t.ext ? Math.min(+X.p.gext / 3.6, Math.max(0, Gip * t.aL - 0.08 * t.G0 * t.aR * t.aL)) : 0, Glp = Math.max(0.01, Gip * t.aL - gx);
    const pk = +X.p.pk / 1000, e3 = expand(e2, pk, part(ETA.lp), true), cx = Glp * e3.v / t.A, hl = cx * cx / 2000, h3 = e3.h + hl, e3a = stPH(pk, h3);
    const Nhp = Ghp * (s1.h - e1.h), Nip = Gip * (s2.h - e2.h), Nlp = Glp * (e2.h - e3.h), Nreg = (Ghp - Gip) * 0 + (Gip * (1 - t.aL)) * 0;
    const Nm = (Nhp + Nip + Nlp + Nreg) * 0.99, Ne = Nm * 0.985 / 1000, hfw = 990, Q = G * (s0.h - hfw) + qrh - gx * (e2.h - 440);
    const isen = (a, b) => (a.h - b.h) / Math.max(1e-6, a.h - stPS(b.p, a.s).h);
    return { y: yy, G, Ghp, Gip, Glp, gx, s0, s1, e1, s2, e2, e3, e3a, hl, cx, Nhp, Nip, Nlp, Ne, q: Q / Math.max(1, Ne * 1000) * 3600, Qh: gx * (e2.h - 440) / 1000,
      eh: isen(s1, e1), ei: isen(s2, e2), el: isen(e2, e3a), x: e3a.x, pk, php, pip };
  }
  // ---- динамик (бодит хугацаа): ω — хурд (о.н.), y — хавхлага, x1 (ЦВД) ба x2 (ЦСД+ЦНД, дахин халаагчийн хоцрогдол) ----
  let wref = 1, w = 1, y = 0.8, x1 = 0, x2 = 0, brk = true, trip = false, tsim = 0, fev = 0, ost = false, peak = 1, ss = null, dyn = trend(400), dT = 0, dirty = true, lastRej = null, recs = [], mode = "dyn";
  // ---- ротор: 1D радиаль дулаан дамжуулалт (цул цилиндр R = 0.42 м, 12 зангилаа) ----
  const RN = 12, RR = 0.42, Ka = 8.2e-6, EAV = 2.05e5 * 1.25e-5 / 0.7; // a — температур дамжуулах, E·α/(1−ν) МПа/K
  let rot = null, st = null;
  function rotInit() { rot = new Float64Array(RN + 1).fill(150); st = { t: 0, ts: 150, run: true, smax: 0, smin: 0, hist: [] }; }
  function rotStep(hdt) { // hdt — с
    const dr = RR / RN, n = Math.max(1, Math.ceil(hdt / 40)), dd = hdt / n, prog = clamp((st.ts - 150) / 300, 0, 1), hc = 500 + 2000 * prog, k = 35;
    for (let s = 0; s < n; s++) {
      st.ts = Math.min(+X.p.t0 - 20, st.ts + (+X.p.ramp) / 60 * dd);
      const nw = rot.slice();
      for (let i = 0; i <= RN; i++) {
        const r = i * dr;
        if (i === 0) nw[0] = rot[0] + Ka * dd * 4 * (rot[1] - rot[0]) / (dr * dr);
        else if (i === RN) { const q = hc * (st.ts - rot[RN]); nw[RN] = rot[RN] + dd * Ka * (2 * (rot[RN - 1] - rot[RN]) / (dr * dr) + 2 * q / (k * dr) + q / (k * r)); }
        else nw[i] = rot[i] + Ka * dd * ((rot[i + 1] - 2 * rot[i] + rot[i - 1]) / (dr * dr) + (rot[i + 1] - rot[i - 1]) / (2 * dr * r));
      }
      rot = nw; st.t += dd;
    }
    let num = 0, den = 0; for (let i = 0; i <= RN; i++) { const r = i * RR / RN, wgt = i === 0 || i === RN ? 0.5 : 1; num += rot[i] * r * wgt; den += r * wgt; }
    const tm = num / Math.max(den, 1e-9); st.tm = tm; st.ss = -EAV * (rot[RN] - tm); st.sc = EAV * (tm - rot[0]); st.dT = rot[RN] - tm;
    st.smin = Math.min(st.smin, st.ss); st.smax = Math.max(st.smax, st.sc);
  }

  /* ---- 3D: турбины цех ---- */
  const TX = -7.2, TB = turbM(X, { len: 6.9, secs: [["ЦВД", 1.6, 0.5, 0.42], ["ЦСД", 1.8, 0.62, 0.55], ["ЦНД", 2.6, 1.0, 1.0]] }); X.add(TB.g, TX + 0.3, 0, -0.4);
  X.tag(TB.g, "Уурын турбин: ЦВД (өндөр даралт), ЦСД (дунд), ЦНД (бага, хоёр урсгалт) — шатны бүлгүүд, роторын дискнүүд ба далбаанууд");
  const GN = genM(X, 2.3, 0.72); X.add(GN.g, TX + 0.3 + TB.len + 0.2, 0, -0.4); X.tag(GN.g, "Синхрон генератор ТВФ (устөрөгчөөр хөргөнө) + өдөөгч");
  const cnd = X.box(2.4, 0.9, 1.6, "#64748b", { m: 0.4 }); X.add(cnd, TX + 0.3 + 5.4, 0, -0.4); X.tag(cnd, "Конденсатор (ЦНД-ийн доор)");
  // уурын хавхлагууд (стоп-хавхлага + регулятор)
  const sv = X.sphere(0.32, X.mat("#6b7280", { m: 0.6, r: 0.35 })); X.add(sv, TX - 0.1, 2.2, 1.2); X.tag(sv, "Стоп-хавхлага (СК): хамгаалалт ажиллахад 0.3 с-д хаагдана");
  const cvs = [0, 1, 2].map((i) => { const v = X.cyl(0.16, 0.16, 0.45, "#475569", { seg: 14 }); X.add(v, TX + 0.4 + i * 0.42, 2.25, 0.8); return v; });
  const cvStem = cvs.map((v) => { const s = X.cyl(0.035, 0.035, 0.4, "#e5e7eb", { seg: 8 }); X.add(s, v.position.x, 2.7, 0.8); return s; });
  X.tag(cvs[1], "Регуляторын хавхлагууд (РК): хурдны регулятор нээлтийг удирдана");
  pipe(X, [[TX - 2.0, 2.2, 1.2], [TX - 0.1, 2.2, 1.2], [TX + 0.4, 2.2, 0.8], [TX + 1.25, 2.2, 0.8], [TX + 1.25, 1.85, 0.0]], 0.12, "#b91c1c");
  const stIn = pulses(X, [[TX - 2.0, 2.2, 1.2], [TX - 0.1, 2.2, 1.2], [TX + 1.25, 2.2, 0.8], [TX + 1.25, 1.85, 0.0]], 16, 0.09, "#fecaca"); X.g.add(stIn.mesh);
  // ЦВД → (дахин халаагч) → ЦСД, ЦСД → ЦНД дамжуулах хоолой
  const rhG = new T.Group(); X.g.add(rhG); pipe(X, [[TX + 1.7, 1.7, -0.8], [TX + 1.7, 2.9, -1.6], [TX + 2.6, 2.9, -1.6], [TX + 2.6, 1.9, -0.9]], 0.11, "#c2410c", rhG);
  pipe(X, [[TX + 3.7, 2.0, -0.4], [TX + 3.7, 2.75, -0.4], [TX + 5.3, 2.75, -0.4], [TX + 5.3, 2.3, -0.4]], 0.16, "#9a3412");
  // дулааны сорогч → сүлжээний бойлер (Т төрөл)
  const bo = hvessel(X, 1.6, 0.35, "#a3a3a3"); bo.g.position.set(TX + 3.8, 0.1, 2.3); X.g.add(bo.g); X.tag(bo.g, "Сүлжээний бойлер (ПСГ): дулаан сорогчийн уураар сүлжээний усыг халаана");
  pipe(X, [[TX + 4.3, 2.75, -0.4], [TX + 4.3, 2.75, 1.4], [TX + 4.3, 0.8, 2.3]], 0.08, "#ea580c"); const exF = pulses(X, [[TX + 4.3, 2.75, -0.4], [TX + 4.3, 2.75, 1.4], [TX + 4.3, 0.8, 2.3]], 10, 0.07, "#fdba74"); X.g.add(exF.mesh);
  // тахометр, HMI
  const tach = meter(X, "об/мин ×1000", { scale: [0, 3.6], red: 0.92 }); tach.g.position.set(-1.2, 1.9, 2.4); tach.g.rotation.x = -0.25; X.g.add(tach.g);
  const tachP = X.box(1.1, 1.5, 0.4, "#334155"); X.add(tachP, -1.2, 0, 2.25); X.tag(tachP, "Тахометр: 3000 об/мин = 50 Гц; хамгаалалт 3300–3360 об/мин (110–112 %)");
  const tripL = lamp(X, "#ef4444", 0.12); tripL.g.position.set(-1.55, 1.35, 2.47); X.g.add(tripL.g); const brkL = lamp(X, "#22c55e", 0.12); brkL.g.position.set(-0.85, 1.35, 2.47); X.g.add(brkL.g);
  const bd = board(X, 5.0, 2.9, { px: 1200, y: 0.8, bg: "#ffffff" }); X.add(bd.g, 3.9, 0, -0.9, -0.42);
  X.tag(bd.g, "Тооцооны самбар: Молье (h–s) диаграм, шатны бүлгүүдийн ашигт үйл, регуляторын статик шинж / роторын дулааны хүчдэл");
  const lblW = X.label("", [-1.2, 3.0, 2.4]), lblG = X.label("", [TX + 8.6, 2.4, -0.4]);
  shadow(TB.g); shadow(GN.g);

  /* ---- самбар ---- */
  function drawBoard() {
    const c = bd.scr.ctx, W = bd.scr.W, H = bd.scr.H, t = tt(), s = ss; c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
    txt(c, `${t.n.split(" (")[0]} · h–s (Молье) · y = ${nf(s.y * 100, 0)} %`, 18, 28, { f: F(30, 800) });
    const S = [domeHS()], pa = [t.p0, s.s1.p, s.php, s.pip, s.pk];
    for (const p of [t.p0, s.php, s.pip, s.pk].filter((p) => p <= 16.4)) S.push({ pts: isobarHS(p), c: "#cbd5e1", w: 1.5 });
    const line = [[s.s0.s, s.s0.h], [s.s1.s, s.s1.h], [s.e1.s, s.e1.h]]; if (t.rh) line.push([s.s2.s, s.s2.h]); line.push([s.e2.s, s.e2.h], [s.e3.s, s.e3.h], [s.e3a.s, s.e3a.h]);
    S.push({ pts: line, c: "#e11d48", w: 4, dots: 5 });
    S.push({ pts: [[s.s1.s, s.s1.h], [s.s1.s, s.e1.hs]], c: "#2563eb", w: 2, dash: [6, 5] }, { pts: [[s.s2.s, s.s2.h], [s.s2.s, s.e2.hs]], c: "#2563eb", w: 2, dash: [6, 5] }, { pts: [[s.e2.s, s.e2.h], [s.e2.s, s.e3.hs]], c: "#2563eb", w: 2, dash: [6, 5] });
    gplot(c, 6, 52, W * 0.52, H - 58, S, { fs: 22, xr: [5.6, 8.4], yr: [1900, 3600], xl: "s, кЖ/(кг·К)", yl: "h, кЖ/кг",
      over: (sx, sy) => { const lab = [["0", s.s0], ["0′", s.s1], ["1", s.e1]].concat(t.rh ? [["1′", s.s2]] : [], [["2", s.e2], ["k", s.e3a]]); lab.forEach(([n, q]) => txt(c, n, sx(q.s) + 8, sy(q.h) - 10, { f: F(18, 800), c: "#9f1239", halo: "#fff" }));
        [["x = 1", 8.1, 2575]].forEach(([n, a, b]) => txt(c, n, sx(a), sy(b), { f: F(15, 700), c: "#64748b" })); } });
    const x0 = W * 0.545, cw = W - x0 - 16; let yy = 74;
    const L2 = (a, v, col) => { txt(c, a, x0, yy, { f: F(21, 600), c: "#475569" }); txt(c, v, W - 14, yy, { f: FM(22), a: "right", c: col || "#0f172a" }); yy += 32; };
    L2("Уурын зарцуулалт G₀", `${nf(s.G * 3.6, 0)} т/ц`); L2("p₀ / t₀ → p₀′", `${nf(t.p0, 2)} МПа / ${nf(+X.p.t0, 0)} °C → ${nf(s.s1.p, 2)}`);
    L2("η_oi ЦВД / ЦСД / ЦНД", `${nf(s.eh * 100, 1)} / ${nf(s.ei * 100, 1)} / ${nf(s.el * 100, 1)} %`); L2("N ЦВД / ЦСД / ЦНД", `${nf(s.Nhp / 1000, 1)} / ${nf(s.Nip / 1000, 1)} / ${nf(s.Nlp / 1000, 1)} МВт`);
    L2("Сорогч: регенерац", `${nf((s.Ghp - s.Gip + s.Gip - s.Glp - s.gx) * 3.6, 0)} т/ц`); if (t.ext) L2("Дулаан сорогч / Q_т", `${nf(s.gx * 3.6, 0)} т/ц / ${nf(s.Qh, 1)} МВт`);
    L2("ЦНД-ийн гаралт x / c₂", `${nf(s.x, 3)} / ${nf(s.cx, 0)} м/с`, s.x < 0.88 ? "#dc2626" : null); L2("N_э (генератор)", `${nf(s.Ne, 1)} МВт`, "#16a34a"); L2("Дулааны хувийн зарцуулалт q_т", `${nf(s.q, 0)} кЖ/кВт·ц`);
    yy += 6; const gy = yy, gh = H - gy - 10;
    if (mode === "start" && rot) {
      const pr = []; for (let i = 0; i <= RN; i++) pr.push([i * RR / RN * 1000, rot[i]]);
      gplot(c, x0 - 20, gy, cw + 24, gh, [{ pts: pr, c: "#ea580c", w: 4, dots: 4 }], { fs: 19, xr: [0, 420], xl: "r, мм (төв → гадаргуу)", yl: "T, °C", lines: [{ y: st.ts, n: `уур ${nf(st.ts, 0)} °C`, c: "#dc2626" }, { y: st.tm, n: `дундаж ${nf(st.tm, 0)}`, c: "#2563eb" }] });
    } else {
      const dr = +X.p.droop / 100, f0 = 50, pts = []; for (let f = 47.5; f <= 52.5; f += 0.25) pts.push([f, clamp(+X.p.lr - (f / f0 - 1) / dr * 100, 0, 110)]);
      gplot(c, x0 - 20, gy, cw + 24, gh, [{ pts, c: "#2563eb", w: 3 }, { pts: [[w * 50, clamp(x1 + x2, 0, 120) / Math.max(1, tt().P) * 100]], c: "#e11d48", dots: 8, line: false }], { fs: 19, xr: [47.5, 52.5], yr: [0, 115], xl: `f, Гц (статик шинж, droop ${nf(+X.p.droop, 1)} %)`, yl: "P, %", lines: [{ x: 50, c: "#94a3b8" }] });
    }
  }

  /* ---- үйлдэл ---- */
  function recalc() { ss = steady(y); dirty = true; }
  function setMode(m) {
    mode = m;
    if (m === "dyn") X.chartCfg({ x: "t, с", y: "n, % · P, % Pном", type: "line", series: [{ n: "n (хурд), %", c: "#e11d48" }, { n: "P_мех, %", c: "#2563eb" }, { n: "хавхлага y, %", c: "#16a34a" }], lines: [{ y: 110, n: "хамгаалалт 110 %", c: "#dc2626" }], xr: undefined, yr: undefined });
    else X.chartCfg({ x: "t, мин", y: "σ, МПа", type: "line", series: [{ n: "гадаргуу (шахалт)", c: "#ea580c" }, { n: "төв (сунгалт)", c: "#2563eb" }, { n: "ΔT гадаргуу−дундаж ×2", c: "#94a3b8" }], lines: [{ y: -300, n: "−300 МПа (ядаргааны хязгаар)", c: "#dc2626" }, { y: 250, n: "+250 МПа (хүйтэн роторын хэврэг хугаралт)", c: "#7c3aed" }], xr: undefined, yr: undefined });
  }
  function record() {
    const s = ss, t = tt(), nz = () => 1 + R.g() * 0.003;
    recs.push({ G: s.G * 3.6, N: s.Ne });
    X.row([nf(s.G * 3.6 * nz(), 0), nf(+X.p.t0, 0), nf(+X.p.pk, 1), t.ext ? nf(s.gx * 3.6, 0) : "—", nf(s.Ne * nz(), 2), nf(s.eh * 100, 1), nf(s.ei * 100, 1), nf(s.el * 100, 1), nf(s.x, 3), nf(s.q * nz(), 0)]);
    X.step(0); X.step(1); if (t.ext && s.gx > 1) X.step(2); if (recs.length > 2) X.step(3);
    X.result(`<b>Тэлэлтийн шугам:</b> ЦВД η<sub>oi</sub> = ${nf(s.eh * 100, 1)} %, ЦСД ${nf(s.ei * 100, 1)} %, ЦНД ${nf(s.el * 100, 1)} % (гаралтын хурдны алдагдал c₂²/2 = ${nf(s.hl, 1)} кЖ/кг, x<sub>k</sub> = ${nf(s.x, 3)}). ` +
      `N<sub>э</sub> = Σ G<sub>i</sub>·H<sub>i</sub>·η<sub>м</sub>·η<sub>г</sub> = <b>${nf(s.Ne, 1)} МВт</b>, q<sub>т</sub> = ${nf(s.q, 0)} кЖ/(кВт·ц) (η<sub>э</sub> ≈ ${nf(360000 / s.q, 1)} %). ` +
      (t.ext ? `Дулаан сорогчийн уур ${nf(s.gx * 3.6, 0)} т/ц нь ЦНД-ээр дамжих урсгалыг бууруулж цахилгаан ${nf(s.gx * (s.e2.h - s.e3.h) / 1000, 1)} МВт-аар багасгах боловч ${nf(s.Qh, 1)} МВт дулааныг конденсаторт алдахгүй өгнө (CHP-ийн үндэс).` : `Дроссель удирдлагатай: хэсэгчилсэн ачаалалд p₀′ буурч энтропи өснө — сопловой удирдлагатай харьцуулахад хэмнэлт муу.`));
  }
  function loadReject() {
    if (trip) { X.note("Турбин хамгаалалтаар зогссон байна — эхлээд сэргээ", true); return; }
    if (brk) { brk = false; peak = w; lastRej = { P0: (x1 + x2) / tt().P * 100, t: tsim }; X.note(`Генераторын таслуур салав — ачаалал ${nf(lastRej.P0, 0)} % хаягдлаа! Хурдыг ажигла`, true); X.step(4); setMode("dyn"); }
    else { if (Math.abs(w - 1) > 0.003) { X.note(`Синхрончлох боломжгүй: n = ${nf(w * 3000, 0)} об/мин (±9 об/мин). «Ачааллын даалгавар»-ыг багасгаж 3000 об/мин-д тааруул`, true); return; } brk = true; X.note("Синхрончлон сүлжээнд залгав"); }
    X.act("brk", { on: !brk }); dirty = true;
  }

  const I = {
    title: "Уурын турбин: h–s (Молье) тэлэлт, изэнтроп ашигт үйл, сорогч, хурдны регулятор, ачаалал хаях ба асаалтын дулааны хүчдэл",
    goal: "К-200-130, Т-100-130 турбины <b>шатны бүлгүүдийн тэлэлтийг h–s диаграммд</b> байгуулж изэнтроп ашигт үйл, цахилгаан чадал, дулааны хувийн зарцуулалт, <b>дулаан сорогчийн</b> нөлөөг тодорхойлох; <b>хурдны регуляторын статик шинж (droop)</b>, сүлжээний давтамжийн өөрчлөлтөд оролцох, <b>ачаалал хаях</b> үеийн хурдны өсөлт, <b>хэт хурдны хамгаалалт (110 %)</b>-ыг шалгах; хүйтэн асаалтын үед <b>роторын дулааны хүчдэл</b>-ийг халаалтын хурдаас хамааруулан үнэлэх.",
    kit: ["Турбины масштаб загвар (ЦВД, ЦСД, ЦНД, генератор)", "Стоп- ба регуляторын хавхлага, сервомотор", "Тахометр, хамгаалалтын автомат (бойок)", "Сүлжээний бойлер (дулаан сорогч)", "Термопарууд: уур, роторын гадаргуу (тооцоот)", "IF97 уурын шинжийн програм"],
    theory: "<p><b>Изэнтроп ашигт үйл</b> η<sub>oi</sub> = (h₀ − h₂)/(h₀ − h₂ₛ); чадал N<sub>э</sub> = Σ G<sub>i</sub>·(h<sub>i</sub> − h<sub>i+1</sub>)·η<sub>м</sub>·η<sub>г</sub>. Нойтон уурт Бауманы засвар η<sub>нойт</sub> = η<sub>хуурай</sub>(1 − y<sub>дунд</sub>). ЦНД-ийн гаралтын хурдны алдагдал Δh = c₂²/2, c₂ = G·v₂/A.</p>" +
      "<p><b>Стодолын конус хууль:</b> шатны бүлгийн өмнөх даралт урсгалтай пропорциональ: p₁/p₁ₙ ≈ G/Gₙ (конденсацын бүлэгт). Дроссель удирдлагад h₀ = const, p₀′ буурч энтропи өснө.</p>" +
      "<p><b>Хурдны регулятор:</b> ΔP/Pₙ = −(1/δ)·Δf/fₙ, δ = 4–5 % (droop). Роторын тэгшитгэл 2H·dω/dt = P<sub>м</sub> − P<sub>э</sub> (H ≈ 5 с). Ачаалал хаяхад хурд эхлээд ΔP/(2H) хурдаар өсөж, ЦВД (τ ≈ 0.3 с) ба дахин халаагч (τ ≈ 6 с) дахь уур хоцрогдол үүсгэнэ; тогтворжсон хурд 1 + δ·(y<sub>з</sub> − y₀). Хамгаалалтын автомат 110–112 %-д стоп-хавхлагыг хаана.</p>" +
      "<p><b>Роторын дулааны хүчдэл:</b> σ = E·α·ΔT/(1 − ν), ΔT = T<sub>гадаргуу</sub> − T<sub>дундаж</sub>; тогтмол хурдтай халаалтад ΔT ≈ (dT/dt)·R²/(8a) — зөвшөөрөгдөх халаалтын хурд ЦВД-ийн роторт ≈ 1–1.5 °C/мин (хүйтэн асаалт 6–8 цаг).</p>",
    safety: "Турбиныг хамгаалалтын автомат, стоп-хавхлагын нягт байдлыг шалгаагүй бол асаахгүй. Хэт хурдны туршилтыг зөвхөн сүлжээнээс салгасан, ачаалалгүй үед журмын дагуу хийнэ. Чичиргээ 7.1 мм/с, роторын харьцангуй сунгалт, тэнхлэгийн шилжилтийн хамгаалалт ажиллагаатай байх.",
    steps: ["Турбины төрөл, t₀, p_к-г сонгож тэлэлтийн шугамыг h–s диаграммд байгуулна", "Хавхлагын нээлтийг (ачаалал) өөрчилж ЦВД, ЦСД, ЦНД-ийн η_oi, чадлыг бүртгэнэ", "Дулаан сорогчийн урсгалыг өөрчилж цахилгаан ба дулааны чадлын хамаарлыг тодорхойлно", "Сүлжээний давтамжийн өөрчлөлтөд регуляторын хариу (droop)-г шалгана", "Генераторыг салгаж (ачаалал хаях) хурдны өсөлт, тогтворжсон хурдыг хэмжинэ", "Ачаалалгүй үед хэт хурдны хамгаалалтыг (110 %) шалгана", "Хүйтэн асаалтыг халаалтын өөр хурдаар хийж роторын дулааны хүчдэлийг харьцуулна"],
    params: [
      { k: "tt", n: "Турбин", opts: Object.entries(TT).map(([k, v]) => [k, v.n]), v: "k200" },
      { k: "lr", n: "Ачааллын даалгавар (МУТ)", u: "%", min: 0, max: 105, step: 0.5, v: 80 },
      { k: "t0", n: "Шинэ уурын температур t₀", u: "°C", min: 480, max: 565, step: 1, v: 540 },
      { k: "pk", n: "Конденсаторын даралт p_к", u: "кПа", min: 2, max: 15, step: 0.1, v: 3.5 },
      { k: "gext", n: "Дулаан сорогчийн уур (Т төрөл)", u: "т/ц", min: 0, max: 320, step: 5, v: 0 },
      { k: "droop", n: "Регуляторын статизм δ", u: "%", min: 2, max: 8, step: 0.5, v: 4.5 },
      { k: "ramp", n: "Асаалтын халаалтын хурд", u: "°C/мин", min: 0.5, max: 5, step: 0.1, v: 1.0 },
      { k: "flt", n: "Гэмтэл / нөхцөл", opts: [["", "Хэвийн"], ["stuck", "Регуляторын хавхлага гацсан"], ["slow", "Сервомотор удаан (τ 1.5 с)"], ["ero", "Далбааны элэгдэл, давсжилт (η −8 %)"]], v: "" },
    ],
    actions: [{ k: "brk", n: "Сүлжээнээс салгах / залгах", icon: "zap" }, { k: "fstep", n: "Сүлжээний давтамж −0.2 Гц", icon: "minus" }, { k: "ost", n: "Хэт хурдны хамгаалалт шалгах", icon: "timer" },
      { k: "cold", n: "Хүйтэн асаалт (ротор халаах)", icon: "fire" }, { k: "rec", n: "h–s цэг бүртгэх", icon: "rec", pri: true }, { k: "rst", n: "Хамгаалалтыг сэргээх", icon: "reset" }],
    chart: { x: "t, с", y: "n, % · P, % Pном", type: "line", series: [{ n: "n (хурд), %", c: "#e11d48" }, { n: "P_мех, %", c: "#2563eb" }, { n: "хавхлага y, %", c: "#16a34a" }] },
    cols: ["G₀, т/ц", "t₀, °C", "p_к, кПа", "G_сор, т/ц", "N_э, МВт", "η ЦВД, %", "η ЦСД, %", "η ЦНД, %", "x_к", "q_т, кЖ/кВт·ц"],
    view: { pos: [0.2, 6.4, 14.6], target: [-0.9, 1.7, -0.4] },
    reset() {
      const t = tt(); w = 1; y = +X.p.lr / 100; brk = true; trip = false; tsim = 0; fev = 0; ost = false; peak = 1; dyn.clear(); lastRej = null; recs = []; rot = null; st = null;
      if (+X.p.t0 > 565 || +X.p.t0 < 480) X.setParam("t0", t.t0); recalc(); x1 = ss.Ne; x2 = 0; const P0 = ss.Ne; x1 = P0 * 0.3; x2 = P0 * 0.7;
      R.seed(2203); X.plotClear(); X.result(null); setMode("dyn"); X.act("brk", { on: false }); X.act("cold", { on: false }); dirty = true;
    },
    onParam(k, v) {
      if (k === "tt") { const t = tt(); X.setParam("t0", t.t0); X.setParam("pk", t.pk); X.clearRows(); I.reset(); return; }
      if (k === "gext" && !tt().ext && +v > 0) X.note("К-200 конденсацын турбинд зохицуулалттай дулаан сорогч байхгүй — Т-100-г сонго", true);
      if (k === "pk" && +v > 12) X.note("p_к > 12 кПа: вакуум муудсан — ЦНД-ийн гаралт халж, хамгаалалт (≈ 20 кПа) ойртож байна", true);
      if (k === "ramp" && +v > 2) X.note("Халаалтын хурд > 2 °C/мин: роторын гадаргуугийн шахалтын хүчдэл өснө");
      recalc();
    },
    onAction(k) {
      if (k === "brk") loadReject();
      else if (k === "fstep") { if (!brk) { X.note("Сүлжээнд залгагдаагүй үед давтамжийг сүлжээ тогтоохгүй", true); return; } fev = 20; X.note("Сүлжээний давтамж 49.8 Гц болов (20 с) — анхдагч зохицуулалтаар турбин ачаалал нэмнэ"); X.step(3); setMode("dyn"); }
      else if (k === "ost") { if (brk) { X.note("Хэт хурдны туршилтыг зөвхөн сүлжээнээс салгасан, ачаалалгүй үед хийнэ", true); return; } if (trip) { X.note("Эхлээд хамгаалалтыг сэргээ", true); return; } ost = true; peak = w; wref = w; X.note("Хурдны даалгаврыг аажим өсгөж байна (≈ 0.6 %/с)…"); setMode("dyn"); }
      else if (k === "cold") { rotInit(); setMode("start"); X.plotClear(); X.act("cold", { on: true }); X.note(`Хүйтэн асаалт: ЦВД-ийн уурын температур 150 °C-аас ${nf(+X.p.ramp, 1)} °C/мин хурдтай өснө (1 с = 6 мин)`); }
      else if (k === "rec") record();
      else if (k === "rst") { if (!trip) { X.note("Хамгаалалт ажиллаагүй байна"); return; } if (w > 1.02) { X.note("Хурд 102 %-иас буурсны дараа сэргээнэ", true); return; } trip = false; ost = false; X.note("Хамгаалалтыг сэргээв — стоп-хавхлага нээгдэнэ"); }
    },
    tick(dt) {
      const t = tt(), P = t.P, dr = +X.p.droop / 100;
      // ---- регулятор ба роторын динамик (бодит хугацаа) ----
      tsim += dt; if (fev > 0) fev -= dt;
      const fg = fev > 0 ? 49.8 : 50; if (brk) w = fg / 50;
      if (ost && !trip) wref += dt * 0.006; // туршилтын горим: хурдны даалгаврыг 0.6 %/с-ээр өсгөнө
      const yref = trip ? 0 : ost ? clamp(0.02 + (wref - w) / dr, 0, 1.06) : clamp(+X.p.lr / 100 - (w - 1) / dr, 0, 1.06), tauS = X.p.flt === "slow" ? 1.5 : 0.25;
      if (!(X.p.flt === "stuck" && !trip)) y += (yref - y) * (1 - Math.exp(-dt / (trip ? 0.1 : tauS)));
      const Pss = y > 0.021 ? steadyP(y) : 0, iv = trip ? 0 : X.p.flt === "stuck" ? 1 : clamp(1 - (w - 1.015) / 0.03, 0, 1);
      x1 += (0.3 * Pss - x1) * (1 - Math.exp(-dt / 0.25)); x2 += (0.7 * Pss * iv - x2) * (1 - Math.exp(-dt / (trip || iv < 1 ? 0.4 : t.Frh)));
      const Pm = x1 + x2, Pe = brk ? Pm : 0.004 * P;
      if (!brk) { const acc = ((Pm - Pe) / P - 0.03 * w * w - (trip ? 0.01 : 0)) / (2 * t.H * Math.max(w, 0.2)); w = clamp(w + acc * dt, 0, 1.2); peak = Math.max(peak, w); }
      if (!trip && w > 1.103 + 0.004 * Math.sin(7)) { trip = true; ost = false; X.note(`Хэт хурдны хамгаалалт ажиллав: n = ${nf(w * 3000, 0)} об/мин (${nf(w * 100, 1)} %) — стоп-хавхлагууд хаагдав`, true); X.row(["хамгаалалт", "—", "—", "—", nf(Pm, 1), "—", "—", "—", "—", `n = ${nf(w * 100, 2)} %`]); X.step(5); }
      if (lastRej && !brk && tsim - lastRej.t > 25 && !lastRej.done) { lastRej.done = true; X.row(["ачаалал хаях", "—", "—", "—", nf(lastRej.P0 * P / 100, 1), "—", "—", "—", "—", `n_max = ${nf(peak * 100, 2)} %, n_тогт = ${nf(w * 100, 2)} %`]);
        X.result(`<b>Ачаалал хаях:</b> ${nf(lastRej.P0, 0)} %-иас — хурдны оргил <b>${nf(peak * 100, 2)} %</b> (${nf(peak * 3000, 0)} об/мин), тогтворжсон ${nf(w * 100, 2)} % ≈ 1 + δ·(y<sub>з</sub> − y₀) = ${nf((1 + dr * (+X.p.lr / 100 - 0.02)) * 100, 2)} %. ${trip ? "Хамгаалалт ажилласан — регулятор хурдыг барьж чадсангүй." : "Хамгаалалт (110 %) ажиллаагүй — регулятор хэвийн."} Дахин халаагч дахь уур (τ ≈ ${t.Frh} с) оргилыг нэмэгдүүлдэг тул завсрын хавхлага (ПСК) хаагдах ёстой.`); }
      if (mode === "dyn" && (I._d = (I._d || 0) + dt) > 0.1) { I._d = 0; dyn.push(tsim, [w * 100, Pm / P * 100, y * 100]); X.plotSet(0, dyn.get(0)); X.plotSet(1, dyn.get(1)); X.plotSet(2, dyn.get(2)); }
      // ---- асаалтын дулааны хүчдэл (1 с = 6 мин) ----
      if (mode === "start" && st && st.run) {
        rotStep(dt * 360); if ((I._s = (I._s || 0) + dt) > 0.15) { I._s = 0; st.hist.push([st.t / 60, st.ss, st.sc, st.dT * 2]); X.plotSet(0, st.hist.map((q) => [q[0], q[1]])); X.plotSet(1, st.hist.map((q) => [q[0], q[2]])); X.plotSet(2, st.hist.map((q) => [q[0], q[3]])); dirty = true; }
        if (st.ts >= +X.p.t0 - 20.01 && st.dT < 8) { st.run = false; X.act("cold", { on: false }); X.step(6);
          X.row(["асаалт", "—", nf(+X.p.ramp, 1) + " °C/мин", "—", "—", "—", "—", "—", "—", `σ_гад = ${nf(st.smin, 0)}, σ_төв = ${nf(st.smax, 0)} МПа, ${nf(st.t / 3600, 1)} ц`]);
          X.result(`<b>Хүйтэн асаалт</b> ${nf(+X.p.ramp, 1)} °C/мин: гадаргуугийн хамгийн их шахалтын хүчдэл <b>${nf(st.smin, 0)} МПа</b>, төвийн сунгалт ${nf(st.smax, 0)} МПа, хугацаа ${nf(st.t / 3600, 1)} цаг. ${st.smin < -300 ? "Хязгаарыг (−300 МПа) давсан — бага циклийн ядаргаагаар роторын нөөц хорогдоно; халаалтыг удаашруул." : "Хязгаарт багтсан."} Онол: ΔT ≈ (dT/dt)·R²/(8a) = ${nf(+X.p.ramp / 60 * RR * RR / (8 * Ka), 0)} °C.`); }
      }
      // ---- 3D ----
      TB.rotor.rotation.x += dt * w * 9; stIn.set(y > 0.03 && !trip, 0.4 + y); stIn.tick(dt); exF.set(t.ext && ss.gx > 0.5 && !trip, 0.6); exF.tick(dt); exF.mesh.visible = t.ext;
      bo.g.visible = t.ext; rhG.visible = t.rh;
      cvStem.forEach((s, i) => (s.position.y = 2.6 + clamp(y * 3 - i, 0, 1) * 0.25)); sv.scale.setScalar(trip ? 0.85 : 1);
      tach.set(w * 3 / 3.6); tripL.set(trip, "#ef4444"); brkL.set(brk, "#22c55e");
      setL(lblW, `n = ${nf(w * 3000, 0)} об/мин · y = ${nf(y * 100, 0)} %`); setL(lblG, brk ? `P = ${nf(Pm, 1)} МВт · ${nf(fg, 2)} Гц` : trip ? "ХАМГААЛАЛТ" : "сүлжээнээс салгасан");
      if (Math.abs(clamp(y, 0.02, 1.06) - (ss ? ss.y : 0)) > 0.01) recalc();
      if (dirty && (I._b = (I._b || 0) + dt) > 0.3) { I._b = 0; dirty = false; bd.scr.set(drawBoard); }
    },
    read() {
      const s = ss, t = tt(), Pm = x1 + x2;
      return [["Хурд n", `${nf(w * 3000, 0)} об/мин (${nf(w * 100, 2)} %)`], ["Генератор", brk ? "сүлжээнд" : "салгасан"], ["P механик", nf(Pm, 1), "МВт"], ["Хавхлага y", nf(y * 100, 1), "%"],
        ["G₀", nf(s.G * 3.6, 0), "т/ц"], ["p₀′ / p_ЦВД / p_ЦСД", `${nf(s.s1.p, 2)} / ${nf(s.php, 2)} / ${nf(s.pip, 3)} МПа`], ["η_oi ЦВД/ЦСД/ЦНД", `${nf(s.eh * 100, 1)}/${nf(s.ei * 100, 1)}/${nf(s.el * 100, 1)} %`],
        ["N_э тогтворжсон", nf(s.Ne, 1), "МВт"], ["Дулаан сорогч", t.ext ? `${nf(s.gx * 3.6, 0)} т/ц · ${nf(s.Qh, 1)} МВт` : "—"], ["x_к / c₂", `${nf(s.x, 3)} / ${nf(s.cx, 0)} м/с`], ["q_т", nf(s.q, 0), "кЖ/кВт·ц"],
        ["Хамгаалалт", trip ? "АЖИЛЛАСАН" : "бэлэн"], ["Роторын σ_гад / σ_төв", st ? `${nf(st.ss, 0)} / ${nf(st.sc, 0)} МПа` : "—"], ["Уур / роторын ΔT", st ? `${nf(st.ts, 0)} °C / ${nf(st.dT, 0)} K` : "—"]];
    },
    busy: () => !brk || (st && st.run) || fev > 0 || ost,
    snap: () => ({ w, y, x1, x2, brk, trip, peak, recs }),
    load(s) { if (!s) return; w = clamp(+s.w || 1, 0, 1.2); y = clamp(+s.y || 0, 0, 1.06); x1 = +s.x1 || 0; x2 = +s.x2 || 0; brk = s.brk !== false; trip = !!s.trip; peak = +s.peak || 1; recs = Array.isArray(s.recs) ? s.recs : []; X.act("brk", { on: !brk }); recalc(); },
  };
  // steady() нь хүнд тул P(y)-г 0.01 алхмаар кэшлэнэ (параметр солигдоход цэвэрлэнэ)
  const PC = new Map(); let pcKey = "";
  function steadyP(yv) { const key = [X.p.tt, X.p.t0, X.p.pk, X.p.gext, X.p.flt].join("|"); if (key !== pcKey) { PC.clear(); pcKey = key; } const k = Math.round(clamp(yv, 0, 1.06) * 100);
    const f = (kk) => { if (!PC.has(kk)) PC.set(kk, steady(kk / 100).Ne); return PC.get(kk); }; const a = f(k), b = f(Math.min(106, k + 1)), u = clamp(yv * 100 - k, 0, 1); return Math.max(0, lerp(a, b, u)); }
  return I;
};

/* ======================= rank — Ренкиний цикл: дахин халаалт, регенерац, T–s ======================= */
// P = {cfg, rh, p1 (МПа), t1, pc (кПа), prh (МПа), trh, eT, eP} → цикл (1 кг шинэ уурт)
function rankine(P) {
  const p1 = clamp(P.p1, 1, 16), t1 = Math.max(P.t1, tsat(p1) - TK + 15), pc = clamp(P.pc, 2, 50) / 1000, eT = P.eT, eP = P.eP || 0.8;
  const rh = !!P.rh, prh = rh ? clamp(P.prh, Math.max(pc * 20, 0.2), p1 * 0.5) : 0, trh = rh ? Math.max(P.trh ?? t1, tsat(prh) - TK + 20) : 0;
  const s1 = stPT(p1, t1), Sc = sat(pc), Tc = Sc.T, Tb = tsat(p1), nH = { simple: 0, o1: 1, c1o1: 2, c2o1: 3 }[P.cfg] ?? 0;
  const sp2 = rh ? expand(s1, prh, eT, false) : null, s3 = rh ? stPT(prh, trh) : null;
  // экстракцийн цэгүүд: ханалтын T-г тэнцүү хуваана (өндрөөс доош)
  const ex = []; for (let i = nH; i >= 1; i--) { const Te = Tc + (Tb - Tc) * i / (nH + 1), pe = psat(Te); const st = rh && pe < prh ? expand(s3, pe, eT, false) : expand(s1, pe, eT, false); ex.push({ p: pe, st, pre: !rh || pe >= prh }); }
  const s4 = rh ? expand(s3, pc, eT, false) : expand(s1, pc, eT, false), f1 = r1(pc, Tc);
  const wt = (e) => (e.pre ? s1.h - e.st.h : s1.h - sp2.h + s3.h - e.st.h), wtx = rh ? s1.h - sp2.h + s3.h - s4.h : s1.h - s4.h;
  let y = [], hfw, wp = 0, pumps = [], heaters = [];
  const fl = { ...f1, p: pc };
  if (nH === 0) { const a = pump(fl, p1, eP); wp = a.w; hfw = a.h; pumps.push({ p: p1, st: a, m: 1 }); }
  else if (nH === 1) {
    const pd = ex[0].p, a = pump(fl, pd, eP), fd = sat(pd), yd = (fd.hf - a.h) / (ex[0].st.h - a.h), b = pump(r1(pd, fd.T), p1, eP);
    y = [yd]; wp = (1 - yd) * a.w + b.w; hfw = b.h; pumps.push({ p: pd, st: a, m: 1 - yd }, { p: p1, st: b, m: 1 }); heaters.push({ k: "о", p: pd, y: yd });
  } else {
    const ph = ex[0].p, pd = ex[1].p, a = pump(fl, pd, eP), fd = sat(pd), fh = sat(ph), b = pump(r1(pd, fd.T), p1, eP), hout = r1(p1, fh.T).h;
    const y1 = (hout - b.h) / (ex[0].st.h - fh.hf);
    let hin = a.h, y3 = 0;
    if (nH === 3) { const pl = ex[2].p, fl3 = sat(pl), hlo = r1(pd, fl3.T).h; const y2t = (fd.hf - y1 * fh.hf - (1 - y1) * hlo) / (ex[1].st.h - hlo); y3 = (1 - y1 - y2t) * (hlo - a.h) / (ex[2].st.h - fl3.hf); hin = hlo; }
    const y2 = (fd.hf - y1 * fh.hf - (1 - y1) * hin) / (ex[1].st.h - hin);
    y = nH === 3 ? [y1, y2, y3] : [y1, y2]; wp = (1 - y1 - y2) * a.w + b.w; hfw = hout;
    pumps.push({ p: pd, st: a, m: 1 - y1 - y2 }, { p: p1, st: b, m: 1 });
    heaters.push({ k: "х", p: ph, y: y1 }, { k: "о", p: pd, y: y2 }); if (nH === 3) heaters.push({ k: "х", p: ex[2].p, y: y3 });
  }
  const ysum = y.reduce((a, v) => a + v, 0), mrh = rh ? 1 - ex.reduce((a, e, i) => a + (e.pre ? y[i] : 0), 0) : 0;
  const WT = ex.reduce((a, e, i) => a + y[i] * wt(e), 0) + (1 - ysum) * wtx, qin = s1.h - hfw + (rh ? mrh * (s3.h - sp2.h) : 0), wn = WT - wp, eta = wn / qin;
  const sfw = stPH(p1, hfw).s, Tm = qin / (s1.s - sfw + (rh ? mrh * (s3.s - sp2.s) : 0));
  return { p1, t1, pc, prh, trh, s1, sp2, s3, s4, f1, ex, y, heaters, pumps, hfw, wp, WT, wn, qin, eta, x4: s4.x, Tc, Tb, Tm, carnot: 1 - Tc / (Math.max(t1, trh) + TK), etaTm: 1 - Tc / Tm, ssc: 3600 / wn, hr: 3600 / eta, qout: qin - wn, nH, rh };
}

ME.rank = (X) => {
  const CFG = { simple: "Энгийн Ренкин", o1: "Регенерац: 1 нээлттэй (деаэратор)", c1o1: "Регенерац: ДЗХ (хаалттай) + деаэратор", c2o1: "Регенерац: ДЗХ + деаэратор + НЗХ (3)" };
  const par = (o = {}) => Object.assign({ cfg: X.p.cfg, rh: !!X.p.rh, p1: +X.p.p1, t1: +X.p.t1, pc: +X.p.pc, prh: +X.p.prh, trh: +X.p.t1, eT: +X.p.eT / 100, eP: 0.8 }, o);
  let C = null, dirty = true, sweep = null, recs = [], tq = 0;

  /* ---- 3D: циклын суурилуулалт (схем загвар) ---- */
  const bo = boilerM(X, { H: 3.6, W: 1.5, D: 1.4 }); X.add(bo.g, -6.9, 0, -1.6); X.tag(bo.g, "Уурын генератор (зуух): тэжээлийн ус → ханасан уур → хэт халсан уур (1)");
  const rhB = X.box(0.6, 1.2, 1.2, "#b45309", { m: 0.3 }); X.add(rhB, -5.6, 2.2, -1.6); X.tag(rhB, "Дахин халаагч (промперегреватель): ЦВД-ээс гарсан уурыг t_rh хүртэл дахин халаана");
  const TB = turbM(X, { len: 4.4, axY: 1.15, secs: [["ЦВД", 1.3, 0.36, 0.33], ["ЦНД", 2.4, 0.62, 0.8]] }); X.add(TB.g, -3.6, 0, -1.6); X.tag(TB.g, "Турбин: ЦВД ба ЦНД, регенерацийн сорогчтой");
  const GN = genM(X, 1.4, 0.5); X.add(GN.g, 0.6, 0, -1.6); X.tag(GN.g, "Генератор: W_net·η_г");
  const cd = X.box(1.8, 0.75, 1.0, "#64748b", { m: 0.4 }); X.add(cd, -1.1, 0, 0.35); X.tag(cd, "Конденсатор: p_к = const, уур ханасан шингэн болно (3)");
  const cp = pumpM(X, 0.7, "#16a34a"); X.add(cp.g, -2.3, 0, 2.3); X.tag(cp.g, "Конденсатын насос");
  const fp = pumpM(X, 0.8, "#2563eb"); X.add(fp.g, -6.4, 0, 2.3); X.tag(fp.g, "Тэжээлийн насос: w_p = v·Δp/η_н");
  const hpH = hvessel(X, 1.0, 0.22, "#a16207"); hpH.g.position.set(-6.4, 0.3, 0.8); X.g.add(hpH.g); X.tag(hpH.g, "Даралт өндөр халаагуур (ДЗХ, хаалттай): ус гадаргуугаар халаагдана, конденсат деаэратор руу шаталж урсна");
  const dea = hvessel(X, 1.4, 0.3, "#9ca3af"); dea.g.position.set(-4.4, 1.2, 1.5); X.g.add(dea.g); const deaC = X.cyl(0.16, 0.16, 0.6, "#9ca3af"); X.add(deaC, -4.8, 1.75, 1.5);
  [-5.0, -3.8].forEach((x) => { const l = X.cyl(0.05, 0.05, 1.2, "#6b7280"); X.add(l, x, 0, 1.5); });
  X.tag(dea.g, "Деаэратор (нээлттэй халаагуур): уур ба ус шууд холилдоно, гаралт — ханасан шингэн, O₂-г зайлуулна");
  const lpH = hvessel(X, 1.0, 0.2, "#a16207"); lpH.g.position.set(-2.6, 0.3, 1.0); X.g.add(lpH.g); X.tag(lpH.g, "Даралт нам халаагуур (НЗХ, хаалттай): конденсат конденсатор руу буцна");
  // хоолойнууд
  const pR = "#b91c1c", pB = "#2563eb", pO = "#ea580c";
  pipe(X, [[-6.9, 3.8, -1.6], [-6.9, 4.1, -1.6], [-3.4, 4.1, -1.6], [-3.4, 1.7, -1.6]], 0.08, pR);
  const fS = pulses(X, [[-6.9, 4.1, -1.6], [-3.4, 4.1, -1.6], [-3.4, 1.7, -1.6]], 14, 0.07, "#fecaca"); X.g.add(fS.mesh);
  const rhPipe = new T.Group(); X.g.add(rhPipe); pipe(X, [[-2.3, 1.6, -1.6], [-2.3, 3.0, -1.0], [-5.6, 3.0, -1.0], [-5.6, 3.0, -1.6]], 0.07, pO, rhPipe); pipe(X, [[-5.6, 2.2, -1.2], [-5.6, 2.6, -0.4], [-1.6, 2.6, -0.4], [-1.6, 1.9, -1.3]], 0.07, pR, rhPipe);
  pipe(X, [[-1.0, 0.6, -1.0], [-1.0, 0.75, 0.0]], 0.15, "#94a3b8");
  pipe(X, [[-1.1, 0.1, 0.9], [-1.6, 0.25, 2.3], [-2.0, 0.25, 2.3]], 0.06, pB);
  const fW = pulses(X, [[-1.6, 0.25, 2.3], [-2.6, 0.3, 2.3], [-4.4, 0.4, 2.3], [-6.4, 0.3, 2.3], [-6.9, 0.3, 1.0], [-6.9, 0.3, -0.8]], 18, 0.06, "#bfdbfe"); X.g.add(fW.mesh);
  pipe(X, [[-2.6, 0.3, 2.3], [-4.4, 0.4, 2.3], [-6.4, 0.3, 2.3], [-6.9, 0.3, 1.0], [-6.9, 0.3, -0.8]], 0.06, pB);
  const ex1 = new T.Group(), ex2 = new T.Group(), ex3 = new T.Group(); X.g.add(ex1, ex2, ex3);
  pipe(X, [[-2.9, 0.9, -1.2], [-2.9, 0.9, 0.0], [-6.2, 0.9, 0.0], [-6.2, 0.6, 0.8]], 0.045, pO, ex1);
  pipe(X, [[-1.9, 1.1, -0.9], [-1.9, 2.2, 0.6], [-4.4, 2.2, 1.5], [-4.4, 1.85, 1.5]], 0.045, pO, ex2);
  pipe(X, [[-0.8, 0.9, -1.0], [-0.8, 0.9, 0.6], [-2.4, 0.9, 0.6], [-2.4, 0.55, 1.0]], 0.045, pO, ex3);
  const bd = board(X, 5.0, 3.0, { px: 1200, y: 0.6 }); X.add(bd.g, 3.9, 0, -1.2, -0.42); X.tag(bd.g, "T–s диаграм ба циклын тэнцэл");
  const lab = ["1", "2", "3", "4"].map(() => X.label("", [0, 0, 0]));
  shadow(TB.g); shadow(bo.g);

  /* ---- T–s диаграм ---- */
  function cycleTS(c) {
    const P = [], add = (q) => P.push([q.s, (q.T ?? q.t + TK) - TK]), p1 = c.p1;
    // тэжээлийн ус → ханалт → хэт халалт (изобар p₁)
    const sfw = stPH(p1, c.hfw), Sb = sat(Math.min(p1, 16.4));
    P.push([c.f1.s, c.Tc - TK]); c.pumps.forEach((q) => add(stPH(q.p, q.st.h))); add(sfw);
    for (let tC = sfw.T - TK + 10; tC < Sb.t; tC += 12) add(r1(p1, tC + TK));
    P.push([Sb.sf, Sb.t], [Sb.sg, Sb.t]); for (let tC = Sb.t + 10; tC < c.t1; tC += 15) add(r2(p1, tC + TK)); add(c.s1);
    const exp = [], seg = (a, pE) => { for (let k = 1; k <= 6; k++) { const pp = Math.exp(lerp(Math.log(a.p), Math.log(pE), k / 6)); const q = expand(a, pp, +X.p.eT / 100, false); exp.push([q.s, q.T - TK]); } };
    exp.push([c.s1.s, c.t1]);
    if (c.rh) { seg(c.s1, c.prh); for (let tC = c.sp2.T - TK; tC < c.trh; tC += 15) exp.push([r2(c.prh, tC + TK).s, tC]); exp.push([c.s3.s, c.trh]); seg(c.s3, c.pc); } else seg(c.s1, c.pc);
    return { heat: P, exp, cond: [[c.s4.s, c.Tc - TK], [c.f1.s, c.Tc - TK]] };
  }
  function draw() {
    const cv = bd.scr.ctx, W = bd.scr.W, H = bd.scr.H; cv.fillStyle = "#fff"; cv.fillRect(0, 0, W, H);
    txt(cv, `T–s диаграм · ${CFG[X.p.cfg]}${C.rh ? " + дахин халаалт" : ""}`, 18, 26, { f: F(24, 800) });
    const L = cycleTS(C), S = [domeTS(), { pts: L.heat, c: "#dc2626", w: 4 }, { pts: L.exp, c: "#7c3aed", w: 4 }, { pts: L.cond, c: "#2563eb", w: 4 }];
    C.ex.forEach((e) => S.push({ pts: [[e.st.s, e.st.T - TK], [sat(e.p).sf, e.st.T - TK]], c: "#ea580c", w: 2, dash: [6, 5] }));
    gplot(cv, 8, 44, W * 0.6, H - 52, S, { fs: 18, xr: [0, 9.2], yr: [0, Math.max(C.t1, C.trh || 0) + 40], xl: "s, кЖ/(кг·К)", yl: "t, °C", lines: [{ y: C.Tc - TK, n: `t_к = ${nf(C.Tc - TK, 1)} °C`, c: "#2563eb" }, { y: C.Tm - TK, n: `T̄₁ = ${nf(C.Tm - TK, 0)} °C`, c: "#dc2626" }],
      over: (sx, sy) => { [["1", C.s1], ["2", C.s4], ["3", { s: C.f1.s, T: C.Tc }]].concat(C.rh ? [["1′", C.sp2], ["1″", C.s3]] : []).forEach(([n, q]) => txt(cv, n, sx(q.s) + 8, sy(q.T - TK) - 12, { f: F(19, 800), c: "#0f172a", halo: "#fff" }));
        C.ex.forEach((e, i) => txt(cv, "e" + (i + 1), sx(e.st.s) + 6, sy(e.st.T - TK) + 12, { f: F(15, 700), c: "#ea580c", halo: "#fff" })); } });
    const x0 = W * 0.63; let y = 70; const row = (a, v, col) => { txt(cv, a, x0, y, { f: F(19, 600), c: "#475569" }); txt(cv, v, W - 18, y, { f: FM(19), a: "right", c: col || "#0f172a" }); y += 30; };
    row("1: p₁, t₁", `${nf(C.p1, 1)} МПа, ${nf(C.t1, 0)} °C`); row("h₁ / s₁", `${nf(C.s1.h, 0)} / ${nf(C.s1.s, 3)}`); if (C.rh) row("Дахин халаалт", `${nf(C.prh, 2)} МПа → ${nf(C.trh, 0)} °C`);
    row("2: h₂ / x₂", `${nf(C.s4.h, 0)} / ${nf(C.x4, 3)}`, C.x4 < 0.88 ? "#dc2626" : null); row("t_к / p_к", `${nf(C.Tc - TK, 1)} °C / ${nf(C.pc * 1000, 1)} кПа`);
    C.heaters.forEach((h, i) => row(`Халаагуур ${i + 1} (${h.k === "о" ? "нээлттэй" : "хаалттай"})`, `${nf(h.p, h.p < 1 ? 3 : 2)} МПа · y = ${nf(h.y, 3)}`, "#9a3412"));
    row("w_T / w_P", `${nf(C.WT, 0)} / ${nf(C.wp, 1)} кЖ/кг`); row("q₁ / q₂", `${nf(C.qin, 0)} / ${nf(C.qout, 0)} кЖ/кг`); row("t_тэжээл", `${nf(stPH(C.p1, C.hfw).T - TK, 0)} °C`);
    row("η_th", `${nf(C.eta * 100, 2)} %`, "#16a34a"); row("η Карно / 1 − T₂/T̄₁", `${nf(C.carnot * 100, 1)} / ${nf(C.etaTm * 100, 1)} %`); row("d (уурын хувийн зарц.)", `${nf(C.ssc, 2)} кг/кВт·ц`);
  }
  function calc() { C = rankine(par()); dirty = true; place(); }
  function place() { // 3D: тохиргооны хэсгүүдийг харуулах
    const n = C.nH; hpH.g.visible = ex1.visible = n >= 2; dea.g.visible = deaC.visible = ex2.visible = n >= 1; lpH.g.visible = ex3.visible = n >= 3; rhB.visible = rhPipe.visible = !!C.rh;
    lab[0].set(`1: ${nf(C.p1, 1)} МПа ${nf(C.t1, 0)} °C`); lab[0].pos = [-5.2, 4.5, -1.6]; lab[1].set(`2: x = ${nf(C.x4, 3)}`); lab[1].pos = [-0.6, 2.6, -1.6];
    lab[2].set(`3: ${nf(C.Tc - TK, 1)} °C`); lab[2].pos = [-1.1, 1.1, 0.4]; lab[3].set(`η_th = ${nf(C.eta * 100, 1)} %`); lab[3].pos = [1.2, 2.6, -1.6];
  }
  function record() {
    const c = C; recs.push({ eta: c.eta }); X.row([CFG[X.p.cfg].replace("Регенерац: ", "Р: ") + (c.rh ? " + ДХ" : ""), nf(c.p1, 1), nf(c.t1, 0), nf(c.pc * 1000, 1), nf(c.eta * 100, 2), nf(c.carnot * 100, 1), nf(c.x4, 3), nf(c.wn, 0), nf(c.ssc, 2)]);
    X.step(0); if (c.rh) X.step(3); if (c.nH > 0) X.step(4); if (recs.length >= 4) X.step(6);
    X.result(`<b>η<sub>th</sub> = (w<sub>T</sub> − w<sub>P</sub>)/q₁ = (${nf(c.WT, 0)} − ${nf(c.wp, 1)})/${nf(c.qin, 0)} = ${nf(c.eta * 100, 2)} %</b>; Карно (T₁ = ${nf(Math.max(c.t1, c.trh || 0), 0)} °C, T₂ = ${nf(c.Tc - TK, 1)} °C) — ${nf(c.carnot * 100, 1)} %. ` +
      `Дулаан нэмэх дундаж температур T̄₁ = q₁/Δs = ${nf(c.Tm - TK, 0)} °C → 1 − T₂/T̄₁ = ${nf(c.etaTm * 100, 1)} % — Ренкиний ашигт үйл Карногоос бага байдгийн шалтгаан нь дулааныг бага температурт (тэжээлийн ус халаах) нэмдэг явдал; регенерац ба дахин халаалт T̄₁-ийг өсгөнө. ` +
      `Турбины төгсгөлийн хуурайшил x₂ = ${nf(c.x4, 3)}${c.x4 < 0.88 ? " — <b>0.88-аас бага: сүүлийн шатны далбааны эрозийн аюултай</b>, дахин халаалт хэрэглэ" : ""}.`);
  }
  function doSweep(k) {
    const base = par(), pts = { eta: [], car: [], x: [] }, rngs = { p1: [1, 16, 0.5, "p₁, МПа"], t1: [300, 600, 10, "t₁, °C"], pc: [3, 20, 0.5, "p_к, кПа"] }[k], [a, b, st, nm] = rngs;
    for (let v = a; v <= b + 1e-9; v += st) { const c = rankine(Object.assign({}, base, { [k]: v, trh: k === "t1" ? v : base.trh })); pts.eta.push([v, c.eta * 100]); pts.car.push([v, c.carnot * 100]); pts.x.push([v, c.x4 * 100]); }
    sweep = k; X.chartCfg({ x: nm, y: "%", type: "line", series: [{ n: "η_th", c: "#16a34a" }, { n: "η Карно", c: "#dc2626" }, { n: "x₂ (хуурайшил), %", c: "#2563eb" }], lines: [{ y: 88, n: "x₂ = 0.88", c: "#94a3b8" }, { x: +X.p[k], n: "одоо", c: "#f59e0b" }], xr: [a, b], yr: [20, 102] });
    X.plotSet(0, pts.eta); X.plotSet(1, pts.car); X.plotSet(2, pts.x); X.step({ p1: 1, t1: 1, pc: 2 }[k]);
    X.note({ p1: "p₁ өсөхөд η өснө, гэхдээ x₂ буурна (дахин халаалтгүй бол)", t1: "t₁ өсөхөд η ба x₂ хоёулаа өснө — металлын хязгаар 540–565 °C", pc: "p_к буурахад (вакуум сайжрах) η мэдэгдэхүйц өснө, x₂ буурна" }[k]);
  }
  function compare() {
    const out = []; for (const k of Object.keys(CFG)) for (const r of [false, true]) { const c = rankine(par({ cfg: k, rh: r })); out.push([(k === "simple" ? "Энгийн" : k === "o1" ? "Р1" : k === "c1o1" ? "Р2" : "Р3") + (r ? "+ДХ" : ""), +(c.eta * 100).toFixed(2), r ? "#7c3aed" : "#2563eb"]); }
    sweep = "cmp"; X.chartCfg({ x: "Тохиргоо", y: "η_th, %", type: "line", series: [{ n: "" }], lines: [], xr: undefined, yr: undefined }); X.bars(out); X.step(5);
    const best = out.reduce((a, b) => (b[1] > a[1] ? b : a)); X.note(`Хамгийн өндөр η: ${best[0]} — ${best[1]} %`);
  }

  const I = {
    title: "Ренкиний цикл: энгийн, дахин халаалттай, регенерацийн халаагууртай — T–s диаграм ба термик ашигт үйл",
    goal: "Уурын цахилгаан станцын <b>Ренкиний циклийг</b> IAPWS-IF97 уурын шинжээр тооцоолж <b>T–s диаграммд</b> байгуулах; шинэ уурын даралт, температур, конденсаторын даралт (вакуум), турбины изэнтроп ашигт үйлийн <b>термик ашигт үйл ба турбины төгсгөлийн чийгшилд</b> үзүүлэх нөлөөг судлах; <b>дахин халаалт</b> ба <b>1–3 регенерацийн халаагуур</b> (нээлттэй — деаэратор, хаалттай — гадаргуут)-ын үр ашгийг Карногийн циклтэй харьцуулан үнэлэх.",
    kit: ["Ренкиний циклийн схем загвар (зуух, турбин, конденсатор, насос, халаагуур)", "IF97 уурын шинжийн тооцоолуур", "T–s, h–s диаграм", "Тооцооны хүснэгт"],
    theory: "<p>Энгийн цикл: 3→4 насос (w<sub>P</sub> = v·Δp/η<sub>н</sub>), 4→1 зууханд p₁ = const дулаан нэмэх q₁ = h₁ − h₄, 1→2 турбин (h₂ = h₁ − η<sub>T</sub>(h₁ − h₂ₛ)), 2→3 конденсатор. <b>η<sub>th</sub> = (w<sub>T</sub> − w<sub>P</sub>)/q₁</b>.</p>" +
      "<p>Ижил T-ийн хязгаарт ажиллах Карногийн цикл η<sub>C</sub> = 1 − T₂/T₁; бодит циклийг <b>дулаан нэмэх дундаж температур</b> T̄₁ = q₁/(s₁ − s₄)-ээр илэрхийлж болно: η = 1 − T₂/T̄₁. Иймд p₁, t₁-ийг өсгөх, p_к-г бууруулах, регенерац ба дахин халаалт хийх нь η-г өсгөнө.</p>" +
      "<p><b>Нээлттэй халаагуур</b> (деаэратор): y = (h′<sub>д</sub> − h<sub>орох</sub>)/(h<sub>сор</sub> − h<sub>орох</sub>). <b>Хаалттай</b>: y(h<sub>сор</sub> − h′) = (h<sub>гарах</sub> − h<sub>орох</sub>) (TTD = 0, конденсатыг доош шаталж урсгана). Сорогчийн даралтыг ханалтын температурын тэнцүү алхмаар сонгоно. <b>Дахин халаалт</b> x₂-ыг ≥ 0.88 байлгаж, T̄₁-ийг өсгөнө.</p>",
    safety: "Тооцооны лаборатори. Бодит станцад турбины төгсгөлийн чийгшил 12 %-иас их бол сүүлийн шатны далбаа эрозид орно; шинэ уурын температур металлын (перлит 545–565 °C) хязгаараар хязгаарлагдана.",
    steps: ["Энгийн циклийг тооцоолж T–s диаграмм, η_th, x₂-ыг бүртгэнэ", "p₁ ба t₁-ийн муруйг байгуулж η_th, x₂-д үзүүлэх нөлөөг харьцуулна", "Конденсаторын даралтын (вакуум) нөлөөг судална", "Дахин халаалтыг идэвхжүүлж p_rh-ийн нөлөөг судална", "1–3 регенерацийн халаагуурын y-ийг тооцож η-тэй харьцуулна", "Бүх тохиргоог нэг дор харьцуулна", "Карногийн ба T̄₁-ийн ашигт үйлтэй харьцуулж дүгнэнэ"],
    params: [
      { k: "cfg", n: "Циклийн тохиргоо", opts: Object.entries(CFG), v: "simple" },
      { k: "rh", n: "Дахин халаалт", bool: true, v: false },
      { k: "p1", n: "Шинэ уурын даралт p₁", u: "МПа", min: 1, max: 16, step: 0.1, v: 12.8 },
      { k: "t1", n: "Шинэ уурын температур t₁ (= t_rh)", u: "°C", min: 300, max: 600, step: 1, v: 540 },
      { k: "pc", n: "Конденсаторын даралт p_к", u: "кПа", min: 3, max: 20, step: 0.1, v: 5 },
      { k: "prh", n: "Дахин халаалтын даралт p_rh", u: "МПа", min: 0.5, max: 6, step: 0.1, v: 2.5 },
      { k: "eT", n: "Турбины изэнтроп ашигт үйл η_T", u: "%", min: 70, max: 100, step: 1, v: 85 },
    ],
    actions: [{ k: "rec", n: "Циклийг бүртгэх", icon: "rec", pri: true }, { k: "sp1", n: "p₁-ийн муруй", icon: "board" }, { k: "st1", n: "t₁-ийн муруй", icon: "board" }, { k: "spc", n: "p_к-ийн муруй", icon: "board" }, { k: "cmp", n: "Тохиргоонуудыг харьцуулах", icon: "shuffle" }],
    chart: { x: "p₁, МПа", y: "%", type: "line", series: [{ n: "η_th", c: "#16a34a" }, { n: "η Карно", c: "#dc2626" }, { n: "x₂ (хуурайшил), %", c: "#2563eb" }] },
    cols: ["Тохиргоо", "p₁, МПа", "t₁, °C", "p_к, кПа", "η_th, %", "η_C, %", "x₂", "w_net, кЖ/кг", "d, кг/кВт·ц"],
    view: { pos: [-0.8, 6.4, 13.8], target: [-1.2, 1.7, -0.6] },
    reset() { recs = []; sweep = null; X.plotClear(); X.result(null); calc(); doSweep("p1"); },
    onParam(k) { calc(); if (k === "rh" && X.p.rh) X.note("Дахин халаалт: ЦВД-ийн гаралтын уурыг p_rh даралтад t₁ хүртэл дахин халаана"); if (k === "prh" && !X.p.rh) X.note("p_rh зөвхөн дахин халаалттай үед нөлөөлнө"); if (sweep && sweep !== "cmp") doSweep(sweep); else if (sweep === "cmp") compare(); },
    onAction(k) { if (k === "rec") record(); else if (k === "sp1") doSweep("p1"); else if (k === "st1") doSweep("t1"); else if (k === "spc") doSweep("pc"); else if (k === "cmp") compare(); },
    tick(dt) {
      if (!C) calc();
      fS.set(true, 0.6); fS.tick(dt); fW.set(true, 0.5); fW.tick(dt); TB.rotor.rotation.x += dt * 6; cp.shaft.rotation.x += dt * 20; fp.shaft.rotation.x += dt * 20;
      bo.winM.opacity = 0.4 + 0.1 * Math.sin((tq += dt) * 9);
      if (dirty && (I._g = (I._g || 0) + dt) > 0.2) { I._g = 0; dirty = false; bd.scr.set(draw); }
    },
    read() {
      const c = C; if (!c) return [];
      return [["p₁ / t₁", `${nf(c.p1, 1)} МПа / ${nf(c.t1, 0)} °C`], ["h₁ / s₁", `${nf(c.s1.h, 1)} кЖ/кг / ${nf(c.s1.s, 4)}`], ["h₂ / x₂", `${nf(c.s4.h, 1)} / ${nf(c.x4, 3)}`], ["t_к", nf(c.Tc - TK, 2), "°C"],
        ["Тэжээлийн ус t", nf(stPH(c.p1, c.hfw).T - TK, 1), "°C"], ["Сорогчийн хувь y", c.y.length ? c.y.map((v) => nf(v, 3)).join(" / ") : "—"], ["w_T", nf(c.WT, 1), "кЖ/кг"], ["w_P", nf(c.wp, 2), "кЖ/кг"],
        ["q₁", nf(c.qin, 1), "кЖ/кг"], ["η_th", nf(c.eta * 100, 2), "%"], ["η Карно", nf(c.carnot * 100, 2), "%"], ["T̄₁", nf(c.Tm - TK, 1), "°C"], ["d", nf(c.ssc, 3), "кг/кВт·ц"], ["Дулааны хувийн зарц.", nf(c.hr, 0), "кЖ/кВт·ц"]];
    },
    snap: () => ({ sweep }),
    load(s) { if (s && s.sweep) { if (s.sweep === "cmp") compare(); else doSweep(s.sweep); } calc(); },
  };
  return I;
};

/* ======================= cond — гадаргуут конденсатор, вакуум, хөргөх цамхаг ======================= */
ME.cond = (X) => {
  // 200-КЦС маягийн: A = 9000 м², Ø28×1 мм гуулин хоолой, L = 9 м, 2 цохилт; ЦНД-ийн оролт 0.24 МПа, 2938 кЖ/кг (К-200)
  const CD = { A: 9000, d: 0.026, L: 9, n: 11370, pass: 2, Ga: 15.5, hin: 2938, pin: 0.24, Vst: 320 };
  const PATM = 86.5, R = rng(3301); // Улаанбаатар: агаарын даралт ≈ 86.5 кПа
  // ханасан чийглэг агаарын энтальпи (кЖ/кг хуурай агаар)
  const hsA = (t) => { const ps = psat(t + TK) * 1000; return 1.006 * t + 0.622 * ps / Math.max(1, PATM - ps) * (2501 + 1.86 * t); };
  // Меркелийн тоо (Чебышевийн 4 цэгээр) — хүйтэн усны t2, халуун усны t1, L/G, оролтын агаар h_a1
  function merkel(t2, t1, lg, ha1) { const R0 = t1 - t2; let s = 0; for (const f of [0.1, 0.4, 0.6, 0.9]) { const t = t2 + f * R0, ha = ha1 + lg * 4.19 * (t - t2); s += 1 / Math.max(0.3, hsA(t) - ha); } return 4.19 * R0 * s / 4; }
  // цамхаг: хүйтэн усны температур (KaV/L = 1.55·(L/G)^−0.6)
  function tower(thot, lg, twb) { const need = 1.55 * Math.pow(lg, -0.6), ha1 = hsA(twb); let a = twb + 0.05, b = thot - 0.02; if (b <= a) return thot;
    for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (merkel(m, thot, lg, ha1) > need) a = m; else b = m; } return (a + b) / 2; }
  // конденсаторын тэнцвэр
  function solve(o = {}) {
    const P = Object.assign({ G: +X.p.G, W: +X.p.W, tw: +X.p.tw, clean: +X.p.clean, air: +X.p.air, ej: +X.p.ej, src: X.p.src, flt: X.p.flt }, o);
    const Gs = P.G / 3.6, Wm = (P.flt === "pump" ? 0.55 : 1) * P.W / 3.6 * 0.998, A = CD.A * (P.flt === "level" ? 0.86 : 1);
    const v = Wm / 998 / (CD.n / CD.pass * Math.PI / 4 * CD.d * CD.d), cap = 45 * P.ej;
    const pair = P.ej === 0 ? 6 + 0.05 * P.air : P.air <= cap ? 0.12 * P.air / cap : 0.12 + 2.2 * (P.air / cap - 1), Fair = 1 / (1 + 0.35 * pair);
    let tw1 = P.src === "tower" ? P.tw + 6 : P.tw, ts = tw1 + 12, pk = 5, Q = 0, U = 0, dt = 0, eps = 0, hex = 2300, hl = 0, lg = 1.2 * Wm / (25000 / 3.6);
    for (let it = 0; it < 40; it++) {
      const tm = tw1 + dt / 2, Ft = clamp(1 + 0.0145 * (tm - 21) - 0.00022 * (tm - 21) ** 2, 0.55, 1.16);
      U = 2705 * Math.sqrt(Math.max(0.05, v)) * Ft * P.clean * Fair; const NTU = U * A / (Wm * 4186); eps = 1 - Math.exp(-NTU);
      pk = Math.max(1.2, psat(ts + TK) * 1000 + pair) / 1000; const e = expand(stPH(CD.pin, CD.hin), pk, 0.86, true), cx = Gs * 0.9 * e.v / 22; hl = cx * cx / 2000; hex = e.h + hl;
      Q = Gs * (hex - sat(pk).hf + 0.0) ; dt = Q / (Wm * 4.186);
      const tsn = tw1 + dt / eps; ts = lerp(ts, tsn, 0.5);
      if (P.src === "tower") tw1 = lerp(tw1, tower(tw1 + dt, lg, P.tw), 0.5);
    }
    const ps = psat(ts + TK) * 1000, pkk = ps + pair, tw2 = tw1 + dt, ttd = ts - tw2, lmtd = dt / Math.log(Math.max(1.0001, (ts - tw1) / Math.max(0.01, ts - tw2)));
    // ЦНД-ийн чадал (ачааллын урсгалаар): жишиг 3.5 кПа-тай харьцуулна
    const N = (p) => { const e = expand(stPH(CD.pin, CD.hin), p / 1000, 0.86, true), cx = Gs * 0.9 * e.v / 22; return Gs * 0.9 * (CD.hin - e.h - cx * cx / 2000) / 1000; };
    const Nlp = N(pkk), Nref = N(3.5), sub = 0.5 + 6 * pair / Math.max(pkk, 1);
    return { P, Gs, Wm, v, U, eps, Q, dt, tw1, tw2, ts, ps, pk: pkk, pair, ttd, lmtd, Nlp, dN: Nlp - Nref, hl, sub, O2: 15 + 400 * pair / Math.max(pkk, 1), lg, cap, range: dt, appr: tw1 - P.tw, x: stPH(pkk / 1000, hex).x };
  }

  let S = null, dirty = true, leak = null, recs = [], tq = 0, cOn = false;
  /* ---- 3D ---- */
  const CX = -1.2, sh = new T.Group(); X.add(sh, CX, 0, 0.2);
  const shM = own(X, "#7b8794", { r: 0.5, m: 0.4 }); const shell = X.box(3.4, 1.9, 2.0, shM); shell.position.y = 0.3; sh.add(shell);
  const neck = X.box(2.4, 0.8, 1.6, "#6b7280", { m: 0.4 }); neck.position.y = 2.2; sh.add(neck);
  const lp = X.cyl(0.9, 0.9, 2.6, own(X, "#8a97a5", { m: 0.5, r: 0.4 }), { seg: 28 }); lp.rotation.z = Math.PI / 2; lp.position.set(0, 3.5, 0); sh.add(lp);
  const lpT = X.text("ЦНД", { w: 0.7, size: 50, color: "#0f172a", bg: "#e2e8f0" }); lpT.position.set(0, 3.5, 0.92); sh.add(lpT);
  [-1, 1].forEach((s) => { const wb = X.cyl(0.85, 0.85, 0.4, "#3b82f6", { seg: 24 }); wb.rotation.z = Math.PI / 2; wb.position.set(s * 1.9, 1.25, 0); sh.add(wb); });
  const hw = X.box(1.2, 0.35, 1.0, "#475569"); hw.position.set(0, 0, 0); sh.add(hw);
  // хоолойн багц (зүсэлт)
  const tubeG = new T.CylinderGeometry(0.025, 0.025, 3.3, 6); tubeG.rotateZ(Math.PI / 2);
  const tubeM = X.mat("#c08a3e", { m: 0.7, r: 0.35 }), tubes = new T.InstancedMesh(tubeG, tubeM, 140), m4 = new T.Matrix4();
  for (let i = 0; i < 140; i++) { const r = Math.floor(i / 14), c = i % 14; m4.makeTranslation(0, 0.65 + r * 0.12, -0.75 + c * 0.115 + (r % 2) * 0.05); tubes.setMatrixAt(i, m4); } sh.add(tubes); tubes.visible = false;
  X.tag(shell, "Гадаргуут конденсатор (200-КЦС): 11 370 гуулин хоолой Ø28×1, L = 9 м, A = 9000 м², 2 цохилт"); X.tag(lp, "Турбины ЦНД-ийн гаралт → конденсаторын хүзүү");
  // эжектор
  const ejG = new T.Group(); X.add(ejG, CX - 1.0, 2.3, 1.3); ejG.add(X.cyl(0.12, 0.12, 0.9, "#9ca3af", { m: 0.6 })); const ejN = X.cyl(0.05, 0.12, 0.4, "#6b7280", { m: 0.6 }); ejN.rotation.z = Math.PI / 2; ejN.position.set(0.3, 0.6, 0); ejG.add(ejN);
  X.tag(ejG, "Уурын эжектор (ЭП-3): агаар ба конденсацгүй хийг сорж вакуум барина");
  pipe(X, [[CX - 1.0, 2.3, 1.3], [CX - 1.0, 1.8, 1.0], [CX - 0.6, 1.6, 1.0]], 0.05, "#9ca3af");
  // хөргөх усны насос, цамхаг
  const pumps = [0, 1].map((i) => { const p = pumpM(X, 0.9, "#0ea5e9"); X.add(p.g, -4.2, 0, 0.9 + i * 1.1, Math.PI); X.tag(p.g, `Хөргөх усны насос ЦН-${i + 1}`); return p; });
  const TW = towerM(X, 5.2, 1.7); X.add(TW.g, -5.3, 0, -1.8); X.tag(TW.g, "Хиперболоид хөргөх цамхаг (байгалийн татал): ууршилтаар усыг нойтон термометрийн температур хүртэл хөргөнө");
  const plume = puffs(X, { x: -5.3, y: 5.3, z: -1.8, n: 34, c: "#f8fafc", op: 0.4, r: 1.6, rise: 3, drift: 1.2, s0: 0.4, s1: 1.3, seed: 5 });
  const river = X.box(2.6, 0.05, 1.6, own(X, "#2563eb", { op: 0.75, r: 0.2 })); X.add(river, -5.6, 0, -1.4); river.visible = false;
  pipe(X, [[-4.1, 0.35, -1.4], [-4.1, 0.35, 0.9], [-3.6, 0.6, 0.9], [CX - 2.1, 0.9, -0.2]], 0.13, "#1d4ed8"); pipe(X, [[CX - 2.1, 1.6, 0.3], [-3.0, 1.6, 0.3], [-3.0, 2.4, -1.7], [-4.4, 2.4, -1.7]], 0.13, "#dc2626");
  const fC = pulses(X, [[-4.1, 0.35, -1.4], [-4.1, 0.35, 0.9], [-3.6, 0.6, 0.9], [CX - 2.1, 0.9, -0.2]], 14, 0.09, "#93c5fd"); X.g.add(fC.mesh);
  const fH = pulses(X, [[CX - 2.1, 1.6, 0.3], [-3.0, 1.6, 0.3], [-3.0, 2.4, -1.7], [-4.4, 2.4, -1.7]], 14, 0.09, "#fca5a5"); X.g.add(fH.mesh);
  const vg = meter(X, "кПа (абс.)", { scale: [0, 20], red: 0.6 }); vg.g.position.set(CX + 0.9, 2.9, 1.1); X.g.add(vg.g);
  const bd = board(X, 4.4, 2.6, { px: 1100, y: 0.7, bg: "#ffffff" }); X.add(bd.g, 3.9, 0, 0.9, -0.45); X.tag(bd.g, "Конденсаторын температурын диаграм ба гол үзүүлэлт");
  const lbP = X.label("", [CX, 4.7, 0.2]), lbW = X.label("", [-5.6, 6.0, -1.7]);
  shadow(sh);

  function draw() {
    const c = bd.scr.ctx, W = bd.scr.W, H = bd.scr.H, s = S; c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
    txt(c, "Конденсатор: t(A) диаграм ба дулааны тэнцэл", 16, 30, { f: F(30, 800) });
    const pw = [], pt = []; for (let i = 0; i <= 30; i++) { const a = i / 30; pw.push([a * 100, s.ts - (s.ts - s.tw1) * Math.exp(-(-Math.log(1 - s.eps)) * a)]); pt.push([a * 100, s.ts]); }
    gplot(c, 6, 50, W * 0.55, H - 56, [{ pts: pt, c: "#dc2626", w: 5 }, { pts: pw, c: "#2563eb", w: 5 }], { fs: 22, xr: [0, 100], yr: [Math.min(s.tw1, 0) - 2, s.ts + 6], xl: "A, % (хоолойн урт дагуу)", yl: "t, °C",
      over: (sx, sy) => { txt(c, `t_s = ${nf(s.ts, 1)} °C`, sx(4), sy(s.ts) - 16, { f: F(22, 800), c: "#dc2626" }); txt(c, `t_w1 = ${nf(s.tw1, 1)}`, sx(3), sy(s.tw1) + 18, { f: F(21, 700), c: "#2563eb" }); txt(c, `t_w2 = ${nf(s.tw2, 1)}`, sx(97), sy(s.tw2) + 20, { f: F(21, 700), c: "#2563eb", a: "right" });
        c.strokeStyle = "#16a34a"; c.lineWidth = 3; c.beginPath(); c.moveTo(sx(92), sy(s.tw2)); c.lineTo(sx(92), sy(s.ts)); c.stroke(); txt(c, `δt = ${nf(s.ttd, 1)}`, sx(90), (sy(s.tw2) + sy(s.ts)) / 2, { f: F(21, 800), c: "#16a34a", a: "right" }); } });
    const x0 = W * 0.58; let y = 78; const row = (a, v, col) => { txt(c, a, x0, y, { f: F(23, 600), c: "#475569" }); txt(c, v, W - 14, y, { f: FM(25), a: "right", c: col || "#0f172a" }); y += 39; };
    row("p_к", `${nf(s.pk, 2)} кПа`, s.pk > 8 ? "#dc2626" : "#0f172a"); row("Δt / δt", `${nf(s.dt, 1)} / ${nf(s.ttd, 1)} °C`); row("U", `${nf(s.U, 0)} Вт/м²К`); row("v (хоолойд)", `${nf(s.v, 2)} м/с`);
    row("Q", `${nf(s.Q / 1000, 0)} МВт`); row("Агаар: p_аг", `${nf(s.pair, 2)} кПа`, s.pair > 0.5 ? "#dc2626" : null); row("ΔN_ЦНД (3.5 кПа-тай)", `${nfs(s.dN, 2)} МВт`, s.dN < -1 ? "#dc2626" : "#16a34a");
    if (s.P.src === "tower") row("Цамхаг: approach / range", `${nf(s.appr, 1)} / ${nf(s.range, 1)} K`);
  }
  function calc() { S = solve(); dirty = true; }
  function curve() {
    const Wn = +X.p.W, ser = [0.7, 1, 1.3].map((k) => { const pts = []; for (let t = 0; t <= 34; t += 2) pts.push([t, solve({ W: Wn * k, tw: t, src: "river" }).pk]); return pts; });
    X.chartCfg({ x: "t_w1, °C (хөргөх усны орох)", y: "p_к, кПа", type: "both", series: [{ n: `W = ${nf(Wn * 0.7, 0)} м³/ц`, c: "#f59e0b" }, { n: `W = ${nf(Wn, 0)} м³/ц`, c: "#2563eb" }, { n: `W = ${nf(Wn * 1.3, 0)} м³/ц`, c: "#16a34a" }, { n: "хэмжсэн", c: "#e11d48", type: "scatter" }], xr: [0, 34], yr: undefined, lines: [] });
    ser.forEach((p, i) => X.plotSet(i, p)); X.plotSet(3, recs.map((r) => [r.tw1, r.pk])); X.step(5);
  }
  function record() {
    const s = S, nz = () => 1 + R.g() * 0.006; recs.push({ tw1: s.tw1, pk: s.pk * nz() });
    X.row([nf(+X.p.G, 0), nf(+X.p.W * (X.p.flt === "pump" ? 0.55 : 1), 0), nf(s.tw1, 1), nf(s.dt, 2), nf(s.ts, 1), nf(s.ttd, 2), nf(s.pk * nz(), 2), nf(s.U, 0), nfs(s.dN, 2)]);
    X.plotSet(3, recs.map((r) => [r.tw1, r.pk])); X.step(0); X.step(1);
    X.result(`<b>Тэнцэл:</b> Q = G(h<sub>ух</sub> − h′) = ${nf(s.Q / 1000, 1)} МВт = W·c·Δt → Δt = ${nf(s.dt, 2)} K; U = 2705·√v·F<sub>t</sub>·β<sub>ц</sub>${s.pair > 0.2 ? "·F<sub>агаар</sub>" : ""} = ${nf(s.U, 0)} Вт/(м²·К), ε = 1 − e<sup>−UA/Wc</sup> = ${nf(s.eps, 3)}; ` +
      `t<sub>s</sub> = t<sub>w1</sub> + Δt/ε = ${nf(s.ts, 1)} °C, δt (TTD) = ${nf(s.ttd, 2)} K, p<sub>к</sub> = p<sub>s</sub>(t<sub>s</sub>) + p<sub>агаар</sub> = <b>${nf(s.pk, 2)} кПа</b>. ` +
      `ЦНД-ийн чадал жишиг 3.5 кПа-тай харьцуулахад ${nfs(s.dN, 2)} МВт (≈ ${nf(Math.abs(s.dN / Math.max(0.1, s.pk - 3.5)), 2)} МВт/кПа). ${s.P.clean < 0.75 ? "Цэвэр байдлын коэф. бага — хоолойг бөмбөлгөөр цэвэрлэ." : ""}${s.ttd > 8 ? " δt их — бохирдол эсвэл агаар хуримтлалыг шалга." : ""}`);
  }
  function leakTest() { if (leak && leak.run) return; leak = { run: true, t: 0, p0: S.pk, pts: [] }; X.chartCfg({ x: "t, мин", y: "p_к, кПа", type: "line", series: [{ n: "p_к (эжектор хаалттай)", c: "#e11d48" }], xr: [0, 5], yr: undefined, lines: [] }); X.plotClear(); X.note("Эжекторыг 5 минут хаав (1 с = 30 с): p_к-ийн өсөлтийн хурдаар агаар нэвчилтийг үнэлнэ"); }

  const I = {
    title: "Конденсатор: дулааны тэнцэл, хөргөх ус, TTD, вакуум, агаар нэвчилт, бохирдол ба хөргөх цамхаг",
    goal: "Турбины <b>гадаргуут конденсаторын</b> дулааны тэнцэл ба HEI-ийн дулаан дамжуулалтын загвараар <b>вакуум (p_к)</b>-ыг хөргөх усны зарцуулалт, орох температур, уурын ачаалал, <b>хоолойн бохирдол, агаар нэвчилт</b>-ээс хамааруулан тодорхойлох; <b>температурын дутуу халалт (TTD)</b>, хөргөх цамхагийн approach/range-ийг (Меркелийн арга) тооцож, <b>вакуумын нягтын туршилт</b> хийн, вакуум муудахад турбины чадал хэрхэн буурахыг үнэлэх.",
    kit: ["200-КЦС маягийн конденсатор (A = 9000 м²), ЦНД-ийн гаралт", "Хөргөх усны 2 насос, хоолойн бөмбөлгөн цэвэрлэгээ", "Уурын эжектор (2 ш)", "Хиперболоид хөргөх цамхаг / гол (шууд урсгал)", "Вакуумметр (абс. даралт), термометр t_w1, t_w2, t_к", "Агаарын тоолуур (эжекторын гаралт)"],
    theory: "<p><b>Дулааны тэнцэл:</b> Q = G<sub>к</sub>(h<sub>ух</sub> − h′<sub>к</sub>) = W·c<sub>w</sub>·(t<sub>w2</sub> − t<sub>w1</sub>). <b>Конденсацын температур</b> t<sub>s</sub> = t<sub>w1</sub> + Δt + δt, δt = Δt/(e<sup>UA/Wc</sup> − 1) — TTD (хэвийн 3–6 K). p<sub>к</sub> = p<sub>s</sub>(t<sub>s</sub>) + p<sub>агаар</sub>.</p>" +
      "<p><b>HEI:</b> U = C₁·√v·F<sub>t</sub>·F<sub>m</sub>·β<sub>ц</sub>, C₁ ≈ 2705 Вт/(м²К) (Ø25–28 мм), v — хоолой дахь усны хурд (1.5–2.5 м/с), F<sub>t</sub> — усны температурын засвар, β<sub>ц</sub> — цэвэр байдлын коэффициент (0.85 загварын). Агаар хоолойн гадаргууд «хөнжил» үүсгэж U-г бууруулна, эжекторын багтаамжаас хэтэрвэл p<sub>агаар</sub> огцом өснө.</p>" +
      "<p><b>Хөргөх цамхаг (Меркел):</b> KaV/L = ∫ c<sub>w</sub>dt/(h<sub>s</sub>(t) − h<sub>a</sub>) = C·(L/G)<sup>−n</sup>; approach = t<sub>w1</sub> − t<sub>нойт</sub>, range = Δt. <b>Вакуумын нягт:</b> эжекторыг хаахад dp/dt = ṁ<sub>агаар</sub>·R·T/V; норм ≤ 0.13 кПа/мин (≤ 100 МВт), ≤ 0.05 кПа/мин (&gt; 100 МВт). Вакуум 1 кПа муудахад турбины чадал ≈ 0.8–1.2 %-иар буурна.</p>",
    safety: "Вакуум муудахад (p_к > 12–15 кПа) ЦНД-ийн гаралтын хэсэг халж, турбиныг вакуумын хамгаалалт (≈ 20–25 кПа) зогсооно. Хөргөх усны насос унахад ачааллыг яаралтай бууруулна. Цамхагийн ус хөлдөхөөс (өвөл) сэргийлж эргэлтийн горимыг хянах.",
    steps: ["Нэрлэсэн ачаалал, хөргөх усны зарцуулалтад p_к, Δt, TTD-г бүртгэнэ", "Хөргөх усны зарцуулалт ба орох температурыг өөрчилж нөлөөг тогтооно", "Хоолойн бохирдлыг (β_ц) бууруулж TTD өсөхийг ажиглан цэвэрлэгээ хийнэ", "Агаар нэвчилт ба эжекторын тоог өөрчилж вакуумд нөлөөг судална", "Вакуумын нягтын туршилт хийж нормтой харьцуулна", "p_к = f(t_w1, W) нормативын шинжийг байгуулна", "Хөргөх цамхагийн горимд нойтон термометрийн температурын нөлөө ба турбины чадлын алдагдлыг үнэлнэ"],
    params: [
      { k: "G", n: "Конденсаторт орох уур G_к", u: "т/ц", min: 150, max: 480, step: 5, v: 400 },
      { k: "W", n: "Хөргөх усны зарцуулалт W", u: "м³/ц", min: 10000, max: 32000, step: 500, v: 25000 },
      { k: "src", n: "Хөргөлтийн систем", opts: [["tower", "Эргэлтийн (хөргөх цамхаг)"], ["river", "Шууд урсгал (гол, цөөрөм)"]], v: "tower" },
      { k: "tw", n: "t_нойт (цамхаг) / t_w1 (гол)", u: "°C", min: 0, max: 30, step: 0.5, v: 12 },
      { k: "clean", n: "Цэвэр байдлын коэффициент β_ц", min: 0.4, max: 1, step: 0.01, v: 0.85 },
      { k: "air", n: "Агаар нэвчилт", u: "кг/ц", min: 2, max: 120, step: 1, v: 15 },
      { k: "ej", n: "Ажиллаж буй эжектор", opts: [["2", "2 ш (90 кг/ц)"], ["1", "1 ш (45 кг/ц)"], ["0", "Эжектор зогссон"]], v: "2" },
      { k: "flt", n: "Гэмтэл", opts: [["", "Хэвийн"], ["pump", "Хөргөх усны нэг насос унах"], ["level", "Хотвеллийн түвшин өндөр (хоолой усанд)"]], v: "" },
    ],
    actions: [{ k: "rec", n: "Цэг бүртгэх", icon: "rec", pri: true }, { k: "curve", n: "p_к = f(t_w1) шинж", icon: "board" }, { k: "leak", n: "Вакуумын нягтын туршилт", icon: "timer" }, { k: "clean", n: "Хоолой цэвэрлэх (бөмбөлөг)", icon: "drop" }, { k: "cut", n: "Хоолойн багц харах", icon: "eye" }],
    chart: { x: "t_w1, °C (хөргөх усны орох)", y: "p_к, кПа", type: "both", series: [{ n: "W·0.7" }, { n: "W" }, { n: "W·1.3" }, { n: "хэмжсэн", type: "scatter" }] },
    cols: ["G_к, т/ц", "W, м³/ц", "t_w1, °C", "Δt, K", "t_s, °C", "δt, K", "p_к, кПа", "U, Вт/м²К", "ΔN, МВт"],
    view: { pos: [-0.4, 6.6, 14.6], target: [-0.9, 2.0, -0.4] },
    reset() { recs = []; leak = null; R.seed(3301); X.plotClear(); X.result(null); calc(); curve(); },
    onParam(k, v) {
      calc(); if (k === "clean" && +v < 0.7) X.step(2); if (k === "air" || k === "ej") { X.step(3); if (+X.p.ej === 0) X.note("Эжектор зогсов — агаар хуримтлагдаж вакуум хурдан муудна!", true); }
      if (k === "flt" && v) X.note(v === "pump" ? "Хөргөх усны насос унав: W ≈ 55 % — p_к огцом өснө, ачааллыг буурууул!" : "Хотвеллийн түвшин өндөр: доод хоолойнууд усанд автаж идэвхтэй гадаргуу 14 % буурав", true);
      if (k === "src" || k === "tw") X.step(6); if (!(leak && leak.run)) curve();
    },
    onAction(k) {
      if (k === "rec") record(); else if (k === "curve") curve(); else if (k === "leak") leakTest();
      else if (k === "clean") { X.setParam("clean", 0.92); calc(); X.note("Бөмбөлгөн (Taprogge) цэвэрлэгээ: β_ц = 0.92 болов"); X.step(2); curve(); }
      else if (k === "cut") { cOn = !cOn; shM.transparent = cOn; shM.opacity = cOn ? 0.25 : 1; shM.depthWrite = !cOn; shM.needsUpdate = true; tubes.visible = cOn; X.act("cut", { on: cOn }); }
    },
    tick(dt) {
      if (!S) calc(); const s = S; tq += dt;
      if (leak && leak.run) {
        leak.t += dt * 30; const rate = (+X.p.air / 3600) * 287 * (s.ts + TK) / CD.Vst / 1000 * 60; // кПа/мин
        const p = leak.p0 + rate * leak.t / 60 * (1 + R.g() * 0.01); if ((I._l = (I._l || 0) + dt) > 0.15) { I._l = 0; leak.pts.push([leak.t / 60, p]); X.plotSet(0, leak.pts); }
        if (leak.t >= 300) { leak.run = false; const r = (p - leak.p0) / 5, ok = r <= 0.053; X.row(["нягт", "—", "—", "—", "—", "—", nf(p, 2), "—", `${nf(r, 3)} кПа/мин`]); X.step(4);
          X.result(`<b>Вакуумын нягтын туршилт:</b> 5 минутад p<sub>к</sub> ${nf(leak.p0, 2)} → ${nf(p, 2)} кПа, хурд <b>${nf(r, 3)} кПа/мин</b> (${nf(r / 0.1333, 2)} мм м.у.б/мин). Норм (&gt; 100 МВт): ≤ 0.053 кПа/мин (0.4 мм/мин) — ${ok ? "<b>хангана</b>" : "<b>хангахгүй</b>: фланц, лабиринт тосгуур, вакуум доорх хавхлагуудыг шалга (гелийн/галогены илрүүлэгч)"}. Тооцоот агаар нэвчилт ≈ ${nf(r * CD.Vst * 1000 / 60 / 287 / (s.ts + TK) * 3600, 1)} кг/ц.`); curve(); }
      }
      const pkShow = leak && leak.run ? leak.p0 + (+X.p.air / 3600) * 287 * (s.ts + TK) / CD.Vst / 1000 * leak.t : s.pk;
      vg.set(pkShow / 20); const tw = X.p.src === "tower"; TW.g.visible = tw; plume.set(tw ? 0.4 + s.Q / 9e5 : 0); plume.tick(dt); river.visible = !tw;
      fC.set(true, s.Wm / 6000); fC.tick(dt); fH.set(true, s.Wm / 6000); fH.tick(dt); pumps.forEach((p, i) => (p.shaft.rotation.x += dt * (X.p.flt === "pump" && i === 1 ? 0 : 25)));
      setL(lbP, `p_к = ${nf(pkShow, 2)} кПа · t_s = ${nf(s.ts, 1)} °C`); setL(lbW, tw ? `t_w1 = ${nf(s.tw1, 1)} °C · approach ${nf(s.appr, 1)} K` : "");
      if (dirty && (I._g = (I._g || 0) + dt) > 0.2) { I._g = 0; dirty = false; bd.scr.set(draw); }
    },
    read() {
      const s = S; if (!s) return [];
      return [["p_к (абс.)", nf(s.pk, 2), "кПа"], ["t_s / p_s", `${nf(s.ts, 2)} °C / ${nf(s.ps, 2)} кПа`], ["t_w1 / t_w2", `${nf(s.tw1, 2)} / ${nf(s.tw2, 2)} °C`], ["Δt (халалт)", nf(s.dt, 2), "K"], ["δt (TTD)", nf(s.ttd, 2), "K"], ["LMTD", nf(s.lmtd, 2), "K"],
        ["Q", nf(s.Q / 1000, 1), "МВт"], ["U / ε", `${nf(s.U, 0)} Вт/м²К / ${nf(s.eps, 3)}`], ["Хоолойд усны хурд", nf(s.v, 2), "м/с"], ["Агаарын парциал даралт", nf(s.pair, 3), "кПа"],
        ["Конденсатын хэт хөргөлт / O₂", `${nf(s.sub, 1)} K / ${nf(s.O2, 0)} мкг/кг`], ["ЦНД-ийн гаралтын x / c₂²/2", `${nf(s.x, 3)} / ${nf(s.hl, 1)} кЖ/кг`], ["ΔN (жишиг 3.5 кПа)", nfs(s.dN, 2), "МВт"], ["Цамхаг L/G", X.p.src === "tower" ? nf(s.lg, 2) : "—"]];
    },
    busy: () => !!(leak && leak.run),
    snap: () => ({ recs, cOn }),
    load(st) { if (!st) return; recs = Array.isArray(st.recs) ? st.recs : []; calc(); curve(); },
  };
  return I;
};

/* ======================= comb — нүүрсний шаталт: стехиометр, утааны хий, Tад, NOₓ, тээрэм ======================= */
ME.comb = (X) => {
  const R = rng(5150);
  const cl = () => coalW(COAL[X.p.coal] || COAL.bag, +X.p.W);
  // нэг төлөвийн бүрэн тооцоо
  function state(o = {}) {
    const P = Object.assign({ a: +X.p.alpha, ta: +X.p.tair, tux: +X.p.tux, R90: +X.p.R90, ofa: !!X.p.ofa }, o), c = o.c || cl(), Q = qnet(c), G = gasV(c, P.a);
    const Tad = tAd(c, P.a, P.ta, Q), kV = 40 / c.V, Gm = Math.min(30, (0.8 + 5 * Math.exp(-(P.a - 1.02) / 0.07)) * Math.pow(P.R90 / 20, 0.8) * kV + (P.a < 1 ? 25 * (1 - P.a) : 0));
    const q4 = 32.7 * c.A * (0.95 * Gm / (100 - Gm) + 0.05 * 2 * Gm / (100 - 2 * Gm)) / (Q / 1000);
    const q2 = Math.max(0, (Ig(c, P.a, P.tux, G) - P.a * G.V0 * cmean("air", 20) * 20) * (100 - q4) / Q), q3 = 126.4 * G.CO * G.Vdg * (100 - q4) / Q, q56 = 0.5 + 0.05 * 560 * c.A / Q;
    const n6 = (21 - 6) / Math.max(0.5, 21 - G.O2), Tf = Tad - 150 - (P.ofa ? 90 : 0);
    const CR = 0.2 * Math.sqrt(clamp(G.O2, 0.05, 5) / 3.5) * (P.ofa ? 0.58 : 1), NOf = CR * c.N / 100 * 46 / 14 * 1e6 / G.Vdg * n6, NOt = 50 * Math.exp((Tf - 1750) / 120) * (P.a < 1 ? P.a ** 4 : 1);
    const SO2 = 2 * c.S / 100 * 0.55 * 1e6 / G.Vdg * n6, E = 11 * Math.pow(20 / P.R90, 0.55) * (c.W > 25 ? 1.15 : 1), tm = 20 + 0.42 * (P.ta - 20) * (1 - c.W / 60), tLim = c.V > 40 ? 70 : c.V > 32 ? 100 : 130;
    return { P, c, Q, G, Tad, Gm, q2, q3, q4, q56, sum: q2 + q3 + q4 + q56, eta: 100 - q2 - q3 - q4 - q56, NOx: NOf + NOt, NOf, NOt, SO2, E, tm, tLim, COppm: G.CO * 1e4 };
  }
  let S = null, dirty = true, recs = [], sw = "a", tq = 0;

  /* ---- 3D: шаталтын туршилтын стенд ---- */
  const FX = -2.2, fu = new T.Group(); X.add(fu, FX, 0, -0.6);
  const shellM = own(X, "#9aa3ad", { r: 0.55, m: 0.4 }); fu.add(X.cyl(0.95, 1.05, 4.6, shellM, { seg: 32 }));
  for (let i = 0; i < 5; i++) { const r = X.cyl(1.07, 1.07, 0.08, "#6b7280", { seg: 32, m: 0.5 }); r.position.y = 0.5 + i * 0.95; fu.add(r); }
  const win = X.box(0.5, 0.9, 0.05, basic(X, { c: "#ff8a2a", op: 0.8, add: true })); win.position.set(0, 1.3, 1.02); fu.add(win);
  const fl = flameM(X, 0.4, 1.8); fl.g.position.set(0, 0.6, 0.2); fu.add(fl.g);
  const top = X.cyl(0.5, 0.95, 0.5, "#6b7280", { seg: 24 }); top.position.y = 4.6; fu.add(top);
  X.tag(fu, "Тоосон нүүрсний туршилтын зуух (1 МВт): шатаагч доор, харах цонх, шамот доторлогоо, гаралтад термопар ба хийн дээж авагч");
  const brn = X.cyl(0.22, 0.28, 0.7, "#57534e", { seg: 16 }); brn.rotation.z = Math.PI / 2; X.add(brn, FX - 1.3, 0.9, -0.6);
  // бункер, шнек, бөмбөлөгт тээрэм, ангилагч
  const hop = X.cyl(0.6, 0.15, 1.1, "#6b7280", { seg: 6 }); X.add(hop, -6.6, 2.4, -0.4); const coalPile = X.cyl(0.5, 0.5, 0.06, "#1c1917", { seg: 6 }); X.add(coalPile, -6.6, 3.4, -0.4);
  const scr = X.cyl(0.12, 0.12, 1.4, "#a16207", { seg: 10 }); scr.rotation.z = Math.PI / 2; X.add(scr, -5.9, 2.2, -0.4);
  const mill = X.cyl(0.55, 0.55, 1.4, X.mat("#475569", { m: 0.55, r: 0.4 }), { seg: 24 }); mill.rotation.z = Math.PI / 2; X.add(mill, -5.6, 1.0, -0.4);
  for (let i = 0; i < 6; i++) { const b = X.box(1.42, 0.05, 0.05, "#94a3b8"); b.position.set(0, 0, 0.55); const gg = new T.Group(); gg.add(b); gg.rotation.x = i / 6 * TAU; mill.add(gg); }
  [-6.2, -5.0].forEach((x) => { const s = X.box(0.25, 0.5, 0.8, "#334155"); X.add(s, x, 0, -0.4); });
  const cls = X.cyl(0.35, 0.15, 0.8, "#64748b", { seg: 16 }); X.add(cls, -4.5, 1.5, -0.4);
  X.tag(mill, "Бөмбөлөгт тээрэм: нүүрсийг нунтаглаж халуун агаараар хатаана"); X.tag(cls, "Ангилагч (сепаратор): нунтгийн нарийн ширхэг R₉₀-ийг тохируулна"); X.tag(hop, "Нүүрсний бункер ба шнек тэжээгч");
  pipe(X, [[-4.5, 2.3, -0.4], [-4.5, 2.6, -0.4], [-3.6, 2.6, -0.6], [-3.6, 0.9, -0.6], [FX - 1.6, 0.9, -0.6]], 0.09, "#78716c");
  const fPC = pulses(X, [[-4.5, 2.6, -0.4], [-3.6, 2.6, -0.6], [-3.6, 0.9, -0.6], [FX - 1.6, 0.9, -0.6]], 14, 0.05, "#292524"); X.g.add(fPC.mesh);
  // сэнс ба агаар халаагч
  const fan = pumpM(X, 0.9, "#0ea5e9"); X.add(fan.g, -4.9, 0, 2.2); X.tag(fan.g, "Агаар үлээгч сэнс (α тохируулна)");
  const ahM = own(X, "#7c2d12", { e: "#ff5a1f", ei: 0, r: 0.6 }); const ah = X.box(0.9, 1.1, 0.9, ahM); X.add(ah, -3.4, 0, 2.2); X.tag(ah, "Цахилгаан агаар халаагч (t_агаар)");
  pipe(X, [[-4.4, 0.55, 2.2], [-3.85, 0.55, 2.2]], 0.1, "#7dd3fc"); pipe(X, [[-3.4, 1.1, 2.2], [-3.4, 1.4, 1.2], [FX - 1.4, 1.4, 0.2], [FX - 0.9, 1.0, -0.2]], 0.1, "#f97316");
  // утааны суваг, циклон, яндан
  pipe(X, [[FX, 4.95, -0.6], [FX, 5.3, -0.6], [1.0, 5.3, -0.6], [1.0, 3.2, -0.6]], 0.18, "#9aa3ad");
  const cyc = X.cyl(0.45, 0.12, 1.2, "#9ca3af", { seg: 20 }); X.add(cyc, 1.0, 1.9, -0.6); X.add(X.cyl(0.45, 0.45, 0.9, "#9ca3af", { seg: 20 }), 1.0, 3.0, -0.6); X.tag(cyc, "Циклон — үнс барих");
  const stk = stackM(X, 5.4, 0.3); X.add(stk, 2.4, 0, -1.6); pipe(X, [[1.0, 3.9, -0.6], [1.0, 4.2, -1.2], [2.4, 4.2, -1.6]], 0.14, "#9aa3ad");
  const smk = puffs(X, { x: 2.4, y: 5.5, z: -1.6, n: 30, c: "#cbd5e1", op: 0.3, rise: 2.5, drift: 1.0, s0: 0.2, s1: 0.7, seed: 9 });
  // хийн анализатор + зонд
  const probe = X.cyl(0.03, 0.03, 1.2, "#e5e7eb", { m: 0.7 }); probe.rotation.z = Math.PI / 2; X.add(probe, -0.2, 5.3, -0.6);
  const ana = X.device({ w: 1.8, h: 1.2, d: 1.0, color: "#1f2937", screen: { w: 1.6, h: 0.8, y: 0.7, bg: "#04110c", px: 420 } }); X.add(ana.g, -0.2, 0, 1.6, -0.15);
  X.tag(ana.g, "Утааны хийн анализатор (электрохимийн O₂, CO, NO; NDIR CO₂) — хуурай хийн %"); pipe(X, [[-0.2, 5.3, -0.6], [-0.2, 5.0, 0.6], [-0.2, 1.3, 1.4]], 0.025, "#facc15");
  const bd = board(X, 4.2, 2.6, { px: 1100, y: 0.7 }); X.add(bd.g, 4.1, 0, 0.6, -0.5); X.tag(bd.g, "Шаталтын тооцоо: хийн найрлага, эзэлхүүн, адиабат дөлийн температур, NOₓ");
  const lbF = X.label("", [FX, 5.0, 0.6]), lbM = X.label("", [-5.6, 2.0, 0.3]);
  shadow(fu);

  function draw() {
    const c = bd.scr.ctx, W = bd.scr.W, H = bd.scr.H, s = S, G = s.G; c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
    txt(c, `${s.c.n.split(" (")[0]}: Q_net = ${nf(s.Q / 1000, 2)} МЖ/кг · α = ${nf(s.P.a, 2)}`, 16, 30, { f: F(29, 800) });
    // хуурай утааны хийн найрлагын багана
    const parts = [["CO₂", G.CO2, "#64748b"], ["O₂", G.O2, "#0ea5e9"], ["CO", G.CO, "#dc2626"], ["N₂", 100 - G.CO2 - G.O2 - G.CO, "#cbd5e1"]], bx = 30, by = 70, bh = H - 120, bw = 120; let yy = by;
    for (const [n, v, col] of parts) { const h = Math.max(1, v / 100 * bh); c.fillStyle = col; c.fillRect(bx, yy, bw, h); if (h > 24) txt(c, `${n} ${nf(v, 1)}%`, bx + bw + 10, yy + h / 2, { f: F(22, 800), c: "#0f172a" }); yy += h; }
    txt(c, "хуурай хий", bx + bw / 2, H - 30, { f: F(20, 700), c: "#475569", a: "center" });
    const x0 = 360; let y = 80; const row = (a, v, col) => { txt(c, a, x0, y, { f: F(23, 600), c: "#475569" }); txt(c, v, W - 16, y, { f: FM(24), a: "right", c: col || "#0f172a" }); y += 38; };
    row("V⁰ (онолын агаар)", `${nf(G.V0, 3)} м³/кг`); row("V_г / V_сх (α)", `${nf(G.Vg, 2)} / ${nf(G.Vdg, 2)} м³/кг`); row("RO₂max", `${nf(G.CO2max, 1)} %`);
    row("CO", `${nf(s.COppm, 0)} ppm`, s.COppm > 1000 ? "#dc2626" : null); row("t_ад (адиабат дөл)", `${nf(s.Tad, 0)} °C`, "#c2410c"); row("NOₓ (6 % O₂)", `${nf(s.NOx, 0)} мг/нм³`, s.NOx > 640 ? "#dc2626" : null);
    row("SO₂ (6 % O₂)", `${nf(s.SO2, 0)} мг/нм³`); row("q₂ / q₃ / q₄", `${nf(s.q2, 2)} / ${nf(s.q3, 2)} / ${nf(s.q4, 2)} %`); row("η_бр", `${nf(s.eta, 2)} %`, "#16a34a");
    row("Тээрэм: E / t₂", `${nf(s.E, 1)} кВт·ц/т / ${nf(s.tm, 0)} °C`, s.tm > s.tLim ? "#dc2626" : null);
  }
  function calc() { S = state(); dirty = true; }
  function sweepA() {
    sw = "a"; const pts = [[], [], [], []]; let best = null;
    for (let a = 0.9; a <= 2.001; a += 0.02) { const s = state({ a }); pts[0].push([a, s.q2]); pts[1].push([a, s.q3]); pts[2].push([a, s.q4]); pts[3].push([a, s.sum]); if (!best || s.sum < best.sum) best = { a, sum: s.sum }; }
    X.chartCfg({ x: "α (агаарын илүүдэл)", y: "алдагдал q, %", type: "line", series: [{ n: "q₂ (утааны хий)", c: "#f97316" }, { n: "q₃ (химийн)", c: "#dc2626" }, { n: "q₄ (механик)", c: "#7c3aed" }, { n: "Σq", c: "#0f172a" }, { n: "хэмжсэн Σq", c: "#16a34a", type: "scatter" }], xr: [0.9, 2], yr: [0, 25], lines: [{ x: best.a, n: `α_opt ≈ ${nf(best.a, 2)}`, c: "#16a34a" }] });
    pts.forEach((p, i) => X.plotSet(i, p)); X.plotSet(4, recs.map((r) => [r.a, r.sum])); return best;
  }
  function sweepW() {
    sw = "w"; const q = [], t = [], base = COAL[X.p.coal] || COAL.bag;
    for (let w = 0; w <= 50; w += 2) { const c = coalW(base, w), s = state({ c }); q.push([w, s.Q / 1000]); t.push([w, s.Tad / 100]); }
    X.chartCfg({ x: "W, % (ажлын чийг)", y: "Q_net, МЖ/кг · t_ад/100, °C", type: "line", series: [{ n: "Q_net, МЖ/кг", c: "#2563eb" }, { n: "t_ад / 100, °C", c: "#c2410c" }], xr: [0, 50], yr: [0, 30], lines: [{ x: +X.p.W, n: "одоо", c: "#94a3b8" }] });
    X.plotSet(0, q); X.plotSet(1, t); X.step(5);
  }
  function record() {
    const s = S, nz = (k) => 1 + R.g() * k; recs.push({ a: s.P.a, sum: s.sum });
    X.row([s.c.n.split(" (")[0], nf(s.P.a, 2), nf(s.G.O2 * nz(0.01), 2), nf(s.G.CO2 * nz(0.01), 2), nf(s.COppm * nz(0.04), 0), nf(s.NOx * nz(0.03), 0), nf(s.Tad, 0), nf(s.q2, 2), nf(s.q3 + s.q4, 2), nf(s.eta, 2)]);
    if (sw === "a") X.plotSet(4, recs.map((r) => [r.a, r.sum])); X.step(1); X.step(2); if (new Set(recs.map((r) => r.a.toFixed(2))).size >= 3) X.step(3); if (s.P.ofa) X.step(6);
    const aG = 21 / (21 - s.G.O2);
    X.result(`<b>Хийн шинжилгээнээс α:</b> α ≈ 21/(21 − O₂) = 21/(21 − ${nf(s.G.O2, 2)}) = <b>${nf(aG, 3)}</b> (тохируулсан ${nf(s.P.a, 2)}; ялгаа — N-ийн хувь, CO). RO₂ + O₂ ≈ ${nf(s.G.CO2 + s.G.O2, 1)} % (Оствальд: бүрэн шатвал RO₂max(1 − O₂/21) = ${nf(s.G.CO2max * (1 - s.G.O2 / 21), 1)} %). ` +
      `V⁰ = 0.0889(C + 0.375S) + 0.265H − 0.0333O = ${nf(s.G.V0, 3)} м³/кг; t<sub>ад</sub> = ${nf(s.Tad, 0)} °C. ${s.P.a < 1.1 ? "α бага: CO, q₃, q₄ огцом өсч NOₓ буурна." : s.P.a > 1.4 ? "α их: q₂ өсөж, дөлийн температур буурна." : "α оновчтой мужид."} NOₓ = ${nf(s.NOx, 0)} мг/нм³ (түлшний ${nf(s.NOf, 0)} + дулааны ${nf(s.NOt, 0)})${s.P.ofa ? " — шатлалт агаар (OFA) түлшний NOₓ-ийг ≈ 40 % бууруулав" : ""}.`);
  }

  const I = {
    title: "Түлш шатаах процесс: нүүрсний найрлага, стехиометр, агаарын илүүдэл, утааны хий, адиабат дөлийн температур, NOₓ",
    goal: "Монголын нүүрсний (Багануур, Шивээ-Овоо, Налайх, Таван толгой) <b>элементийн найрлагаас</b> онолын агаар V⁰, утааны хийн эзэлхүүн, <b>адиабат дөлийн температур</b>-ыг тооцоолж, туршилтын зууханд <b>агаарын илүүдэл α</b>-ыг өөрчлөн утааны хийн O₂, CO₂, CO, NOₓ-ийг хэмжих; q₂, q₃, q₄ алдагдлын нийлбэр хамгийн бага байх <b>оновчтой α</b>-ыг олох, чийг, халуун агаар, нунтгийн нарийн ширхэг (R₉₀), шатлалт агаарын (OFA) нөлөөг үнэлэх. Нүүрсний илчлэгийг бомбон калориметрээр хэмжих туршилт — энэ лабораторийн хоёр дахь таб.",
    kit: ["Тоосон нүүрсний туршилтын зуух (1 МВт), шатаагч, харах цонх", "Бункер, шнек тэжээгч, бөмбөлөгт тээрэм, ангилагч", "Агаар үлээгч, цахилгаан агаар халаагч", "Утааны хийн анализатор (O₂, CO, CO₂, NO, SO₂)", "Термопар (дөл, утааны хий), циклон", "Нүүрсний элементийн шинжилгээ (C, H, N, S, O), техник шинжилгээ (W, A, V)"],
    theory: "<p><b>Онолын агаар:</b> V⁰ = 0.0889(C<sup>r</sup> + 0.375S<sup>r</sup>) + 0.265H<sup>r</sup> − 0.0333O<sup>r</sup>, м³/кг. <b>Утааны хий:</b> V<sub>RO₂</sub> = 1.866(C + 0.375S)/100, V⁰<sub>N₂</sub> = 0.79V⁰ + 0.8N/100, V⁰<sub>H₂O</sub> = 0.111H + 0.0124W + 0.0161V⁰, V<sub>г</sub> = V⁰<sub>г</sub> + 1.0161(α − 1)V⁰.</p>" +
      "<p><b>Илчлэг (Менделеев):</b> Q<sup>r</sup><sub>i</sub> = 339C + 1030H − 108.9(O − S) − 25.1W, кЖ/кг. <b>Агаарын илүүдэл</b> α ≈ 21/(21 − O₂) (хуурай хийн O₂, %). <b>Адиабат дөл:</b> Q<sup>r</sup> + αV⁰(ct)<sub>агаар</sub> = Σ V<sub>i</sub>(c̄·t)<sub>i</sub> — хийн дундаж дулаан багтаамжийн хүснэгтээр.</p>" +
      "<p><b>Алдагдал:</b> q₂ ∝ α·(t<sub>ух</sub> − t<sub>хв</sub>), q₃ = 126.4·CO·V<sub>сх</sub>/Q, q₄ — үнсэн дэх шатаагүй нүүрстөрөгч (R₉₀, α, дэгдэмхий бодисоос). Σq хамгийн бага α — <b>оновчтой</b> (тоосон хүрэн нүүрсэнд α″т ≈ 1.15–1.25). <b>NOₓ:</b> түлшний (N-ийн 15–30 % → NO, O₂-оос хамаарна) + дулааны (Зельдович, T &gt; 1500 °C-д экспоненциал) — шатлалт агаар, дөлийн температур бууруулах аргаар хязгаарлана.</p>" +
      "<p><b>Тээрэм:</b> хувийн зарцуулалт E ∝ R₉₀<sup>−0.5</sup>; хүрэн нүүрсний тоосны тэсрэлтээс сэргийлж тээрмийн гаралтын температур ≤ 70 °C (V<sup>daf</sup> &gt; 40 %), чулуун нүүрсэнд ≤ 100–130 °C.</p>",
    safety: "Тоосон нүүрс тэсрэх аюултай: тээрмийн гаралтын температур, хүчилтөрөгчийн агууламжийг хянах; галлах камерыг асаахын өмнө вентиляцлах. CO хортой — анализаторын хийг гадагш гаргах. Халуун гадаргуу, харах цонхоор хамгаалалтын шилээр харах.",
    steps: ["Нүүрсийг сонгож элементийн найрлагаас V⁰, Q_net-ийг тооцно", "α = 1.2 үед утааны хийг шинжилж (O₂, CO₂, CO) бүртгэнэ", "Хийн шинжилгээнээс α-г тооцож тохируулсантай харьцуулна", "α-г 0.95–1.8 хооронд өөрчилж q₂, q₃, q₄-ийн муруйгаар оновчтой α-г олно", "Халуун агаарын температурын t_ад, NOₓ-д нөлөөг судална", "Ажлын чийгийн Q_net ба t_ад-д нөлөөг байгуулна", "Шатлалт агаар (OFA) ба R₉₀-ийн NOₓ, q₄, тээрмийн зарцуулалтад нөлөөг үнэлнэ"],
    params: [
      { k: "coal", n: "Нүүрс", opts: Object.entries(COAL).map(([k, v]) => [k, v.n]), v: "bag" },
      { k: "W", n: "Ажлын чийг W", u: "%", min: 2, max: 50, step: 0.5, v: 33.5 },
      { k: "alpha", n: "Агаарын илүүдэл α", min: 0.9, max: 2, step: 0.01, v: 1.2 },
      { k: "tair", n: "Халуун агаарын температур", u: "°C", min: 20, max: 400, step: 5, v: 300 },
      { k: "tux", n: "Утааны хийн гаралтын температур", u: "°C", min: 110, max: 220, step: 1, v: 145 },
      { k: "R90", n: "Нунтгийн нарийн ширхэг R₉₀", u: "%", min: 5, max: 60, step: 1, v: 35 },
      { k: "ofa", n: "Шатлалт агаар (OFA, 20 %)", bool: true, v: false },
    ],
    actions: [{ k: "rec", n: "Утааны хий шинжлэх", icon: "rec", pri: true }, { k: "sa", n: "α-ийн муруй (оновч)", icon: "board" }, { k: "sw", n: "Чийгийн нөлөө", icon: "drop" }, { k: "opt", n: "α-г оновчтой болгох", icon: "check" }],
    chart: { x: "α (агаарын илүүдэл)", y: "алдагдал q, %", type: "line", series: [{ n: "q₂" }, { n: "q₃" }, { n: "q₄" }, { n: "Σq" }, { n: "хэмжсэн", type: "scatter" }] },
    cols: ["Нүүрс", "α", "O₂, %", "CO₂, %", "CO, ppm", "NOₓ, мг/нм³", "t_ад, °C", "q₂, %", "q₃+q₄, %", "η, %"],
    view: { pos: [0.4, 6.2, 14.2], target: [-0.6, 2.2, -0.2] },
    reset() { recs = []; R.seed(5150); X.plotClear(); X.result(null); calc(); sweepA(); X.step(0); },
    onParam(k, v) {
      if (k === "coal") { X.setParam("W", (COAL[v] || COAL.bag).W); X.step(0); }
      calc(); if (S.tm > S.tLim && (k === "tair" || k === "W" || k === "coal")) X.note(`Тээрмийн гаралтын температур ${nf(S.tm, 0)} °C > ${S.tLim} °C — тоосны тэсрэлтийн аюул! Агаарын температурыг бууруул эсвэл утааны хий холь`, true);
      if (k === "alpha" && +v < 1) X.note("α < 1: агаар дутуу — CO огцом өсч, галлах камерт тэсрэх хольц үүсэх аюултай!", true);
      if (k === "tair") X.step(4); if (k === "ofa" || k === "R90") X.step(6);
      if (sw === "a") sweepA(); else sweepW();
    },
    onAction(k) {
      if (k === "rec") record(); else if (k === "sa") { sweepA(); X.step(3); } else if (k === "sw") sweepW();
      else if (k === "opt") { const b = sweepA(); X.setParam("alpha", +b.a.toFixed(2)); calc(); X.note(`Σq хамгийн бага: α = ${nf(b.a, 2)} (Σq = ${nf(b.sum, 2)} %)`); X.step(3); }
    },
    tick(dt) {
      if (!S) calc(); const s = S; tq += dt;
      const a = s.P.a, fcol = a < 1 ? "#ff5a1a" : a < 1.1 ? "#ff8a2a" : a > 1.5 ? "#ffd27a" : "#ffb347";
      fl.set(clamp((s.Tad - 900) / 1000, 0.2, 1.2), fcol); fl.tick(dt); win.material.opacity = clamp((s.Tad - 1000) / 1000, 0.2, 0.9);
      mill.rotation.x += dt * 3; scr.rotation.x += dt * 5; fan.shaft.rotation.x += dt * 10 * a; ahM.emissiveIntensity = clamp((s.P.ta - 40) / 360, 0, 1) * 1.4;
      fPC.set(true, 0.8); fPC.tick(dt); smk.set(a < 1 ? 1.2 : 0.4); smk.tick(dt);
      setL(lbF, `t_ад ${nf(s.Tad, 0)} °C · CO ${nf(s.COppm, 0)} ppm`); setL(lbM, `R₉₀ ${nf(s.P.R90, 0)} % · t₂ ${nf(s.tm, 0)} °C`);
      if (dirty && (I._g = (I._g || 0) + dt) > 0.2) { I._g = 0; dirty = false; bd.scr.set(draw);
        ana.scr.set([`O₂  ${nf(s.G.O2, 2)} %`, `CO₂ ${nf(s.G.CO2, 2)} %`, `CO  ${nf(s.COppm, 0)} ppm`, `NOₓ ${nf(s.NOx, 0)} мг/м³`]); }
    },
    read() {
      const s = S; if (!s) return []; const c = s.c;
      return [["Найрлага C/H/O/N/S", `${nf(c.C, 1)}/${nf(c.H, 2)}/${nf(c.O, 1)}/${nf(c.N, 2)}/${nf(c.S, 2)} %`], ["A / W", `${nf(c.A, 1)} / ${nf(c.W, 1)} %`], ["Q_net (Менделеев)", `${nf(s.Q / 1000, 2)} МЖ/кг (${nf(s.Q / 4.1868, 0)} ккал/кг)`],
        ["V⁰", nf(s.G.V0, 3), "м³/кг"], ["V_г", nf(s.G.Vg, 3), "м³/кг"], ["O₂ / CO₂ (хуурай)", `${nf(s.G.O2, 2)} / ${nf(s.G.CO2, 2)} %`], ["CO", nf(s.COppm, 0), "ppm"], ["t_ад", nf(s.Tad, 0), "°C"],
        ["NOₓ / SO₂ (6 % O₂)", `${nf(s.NOx, 0)} / ${nf(s.SO2, 0)} мг/нм³`], ["q₂ / q₃ / q₄", `${nf(s.q2, 2)} / ${nf(s.q3, 2)} / ${nf(s.q4, 2)} %`], ["η брутто", nf(s.eta, 2), "%"], ["Үнсэн дэх C (Г)", nf(s.Gm, 2), "%"],
        ["Тээрэм E / t₂", `${nf(s.E, 1)} кВт·ц/т / ${nf(s.tm, 0)} °C`], ["B_ут (1 МВт)", nf(1000 / (s.Q * s.eta / 100) * 3600, 1), "кг/ц"]];
    },
    snap: () => ({ recs, sw }),
    load(st) { if (!st) return; recs = Array.isArray(st.recs) ? st.recs : []; calc(); if (st.sw === "w") sweepW(); else sweepA(); },
  };
  return I;
};

/* ======================= water — ус бэлтгэл: ион солилцуур, RO, деаэратор, зуухны усны хими ======================= */
ME.water = (X) => {
  // түүхий ус: мг-экв/л (Ca, Mg, Na, Щ — HCO₃, SA — хүчтэй хүчлийн анион SO₄+Cl), SiO₂ мг/л, TDS мг/л
  const SRC = {
    tuul: { n: "Туулын хөндийн гүний ус (УБ)", Ca: 1.9, Mg: 0.7, Na: 0.5, HCO3: 2.4, SA: 0.7, Si: 14, TDS: 230 },
    hard: { n: "Хатуу гүний ус (говийн бүс)", Ca: 3.5, Mg: 2.5, Na: 2.0, HCO3: 3.5, SA: 4.5, Si: 22, TDS: 690 },
  };
  const VR = { H: 10, OH: 12 }, R = rng(6060);
  const PDR = { p4: { n: "4 МПа (БКЗ-75-39)", Kd: 0.0006, si: 2000, po: [5, 15] }, p10: { n: "10–11 МПа (БКЗ-220-100)", Kd: 0.006, si: 600, po: [2, 8] }, p14: { n: "15 МПа (БКЗ-420-140)", Kd: 0.025, si: 250, po: [1, 6] } };
  const src = () => SRC[X.p.src] || SRC.tuul, pdr = () => PDR[X.p.pd] || PDR.p14;
  // урвуу осмос (шийдэл–диффузийн загвар, 12 °C, 1776 м², гарц 75 %)
  function ro() {
    const P = +X.p.ro, s = src(); if (!P) return { on: false, pass: 1, siPass: 1, Qp: Infinity, J: 0, rej: 0 };
    const TCF = Math.exp(2640 * (1 / 298 - 1 / 285)), pi = 0.0007 * s.TDS * 2, J = Math.max(0.5, 3.0 * TCF * (P - 0.6 - pi)), pass = clamp(0.16 * 2 / J, 0.004, 0.5);
    return { on: true, P, J, pass, siPass: Math.min(1, pass * 1.6), Qp: J * 1776 / 1000, rej: (1 - pass) * 100, TCF };
  }
  const cap = (d, m) => m * (1 - Math.exp(-d / 45));
  const logi = (x) => 1 / (1 + Math.exp(-x));
  // тухайн V-д (м³) гаралтын үзүүлэлт
  function outAt(V, o = {}) {
    const s = src(), r = ro(), d = +X.p.dose, Ck = (s.Ca + s.Mg + s.Na) * r.pass, Na = s.Na * r.pass, SA = s.SA * r.pass, Si = s.Si * r.siPass, HC = s.HCO3 * r.pass;
    const EH = cap(d, 950), EA = cap(d, 820), VbH = EH * VR.H / Math.max(Ck, 1e-3), loadA = SA + Si / 60 + 5 / 44, VbA = EA * VR.OH / Math.max(loadA, 1e-3);
    const leak0 = Na * (0.004 + 0.06 * Math.exp(-d / 35)), naLeak = leak0 + Na * logi((V - VbH * 0.93) / (0.035 * VbH)) + (Ck - Na) * logi((V - VbH) / (0.03 * VbH));
    const siLeak = Si * 1000 * (0.002 + 0.012 * Math.exp(-d / 40)) + Si * 1000 * logi((V - VbA * 0.96) / (0.03 * VbA)), saLeak = SA * logi((V - VbA) / (0.03 * VbA));
    const kH = (SA - naLeak * 0) * 420 + 6, kappa = clamp(naLeak * 248 + saLeak * 420 + 0.08 + siLeak * 0.0008, 0.06, 2000);
    return { Ck, Na, SA, Si, HC, EH, EA, VbH, VbA, naLeak, siLeak, kappa, kH, fma: Math.max(0, SA - naLeak), ro: r };
  }
  // деаэратор ба зуухны ус
  function boiler(mk) {
    const p = pdr(), bd = +X.p.bd, frac = 0.03, siFw = mk.siLeak * frac + 4, naFw = mk.naLeak * 23 * 1000 * frac + 3; // мкг/кг
    const cf = (100 + bd) / bd, siBW = siFw * cf, siSt = siBW * p.Kd, po4 = +X.p.po4d * cf, c = po4 / 94.97 / 1000, Kb = 0.0208, x = (-Kb + Math.sqrt(Kb * Kb + 4 * Kb * c)) / 2;
    const naOH = Math.max(0, naFw * cf / 23e6 - 3 * c) * 0.2, oh = x + naOH, pH = 14 + Math.log10(Math.max(oh, 1e-9)), tds = po4 * 1.73 + (naFw * cf / 1000) * 2.5 + siBW / 1000, kap = 1.9 * tds + 2;
    const dt = +X.p.dt, phi = clamp(1 - dt / 6, 0, 1) * 0.95, o2 = 5 + 8000 * Math.exp(-9 * phi), bdReq = siFw / Math.max(1, p.si - siFw) * 100;
    return { siFw, naFw, cf, siBW, siSt, po4, pH, tds, kap, o2, bd, bdReq, qbd: bd / 100 * (1610 - 990) / (3480 - 990) * 100 };
  }
  let V = 0, run = false, M = null, B = null, hist = [], recs = [], regenN = 0, chem = { acid: 0, naoh: 0 }, dirty = true, tq = 0, warnK = false;

  /* ---- 3D: химийн ус цэвэршүүлэх цех (ХВО) ---- */
  function column(x, z, h, r, col, nm, tip) {
    const g = new T.Group(); X.add(g, x, 0, z);
    const sh = X.cyl(r, r, h, own(X, col, { op: 0.35, r: 0.3 }), { seg: 28 }); sh.position.y = 0.35; g.add(sh);
    const dome = X.sphere(r, own(X, col, { r: 0.4, m: 0.3 }), { seg: 20 }); dome.scale.y = 0.4; dome.position.y = h + 0.35; g.add(dome);
    [0, 1, 2].forEach((i) => { const l = X.cyl(0.05, 0.05, 0.4, "#475569"); l.position.set(Math.cos(i * 2.1) * r * 0.8, 0, Math.sin(i * 2.1) * r * 0.8); g.add(l); });
    const fresh = X.cyl(r * 0.94, r * 0.94, 1, "#f59e0b", { seg: 24, r: 0.8 }), used = X.cyl(r * 0.94, r * 0.94, 1, "#7c2d12", { seg: 24, r: 0.8 }); g.add(fresh, used);
    const t = X.text(nm, { w: r * 1.6, size: 48, color: "#0f172a", bg: "#f8fafc" }); t.position.set(0, h + 0.75, 0); g.add(t); X.tag(g, tip);
    const bedH = h * 0.62, y0 = 0.5;
    return { g, set(f) { f = clamp(f, 0, 1); used.scale.y = Math.max(0.001, bedH * f); used.position.y = y0 + bedH * (1 - f); fresh.scale.y = Math.max(0.001, bedH * (1 - f)); fresh.position.y = y0; } };
  }
  const cH = column(-6.4, -0.8, 3.0, 0.7, "#cbd5e1", "H-катион", "H-катион солилцуур (КУ-2-8, 10 м³): Ca²⁺, Mg²⁺, Na⁺ → H⁺; сэргээлт — H₂SO₄/HCl");
  const dc = X.cyl(0.35, 0.35, 3.6, "#94a3b8", { seg: 20 }); X.add(dc, -4.9, 0, -1.2); const dcf = pumpM(X, 0.5, "#0ea5e9"); X.add(dcf.g, -4.9, 0, -0.2); X.tag(dc, "Декарбонизатор: HCO₃⁻ + H⁺ → CO₂↑ (агаараар үлээлгэн ≤ 5 мг/л)");
  const cA = column(-3.4, -0.8, 3.0, 0.75, "#cbd5e1", "OH-анион", "OH-анион солилцуур (АВ-17-8, 12 м³): SO₄²⁻, Cl⁻, HSiO₃⁻ → OH⁻; сэргээлт — NaOH");
  // RO блок
  const roG = new T.Group(); X.add(roG, -0.9, 0, 1.4); roG.add(X.box(2.6, 0.12, 1.0, "#334155"));
  for (let i = 0; i < 6; i++) { const v = X.cyl(0.13, 0.13, 2.4, "#e5e7eb", { seg: 16, r: 0.3 }); v.rotation.z = Math.PI / 2; v.position.set(0, 0.4 + (i % 3) * 0.32, -0.2 + Math.floor(i / 3) * 0.4); roG.add(v); }
  const hpP = pumpM(X, 0.6, "#7c3aed"); hpP.g.position.set(-1.6, 0, 0.2); roG.add(hpP.g); X.tag(roG, "Урвуу осмосын блок: 8 даралтат сав × 6 мембран (1776 м²), өндөр даралтын насос");
  // деаэратор, зуух, фосфатын насос
  const de = hvessel(X, 2.2, 0.42, "#9ca3af"); de.g.position.set(2.6, 1.6, -1.2); X.g.add(de.g); const deC = X.cyl(0.25, 0.25, 1.0, "#9ca3af"); X.add(deC, 2.0, 2.3, -1.2);
  [1.8, 3.4].forEach((x) => X.add(X.cyl(0.07, 0.07, 1.7, "#6b7280"), x, 0, -1.2)); X.tag(de.g, "Деаэратор ДП-500 (0.6 МПа): ус ханалтын температурт халж O₂, CO₂ ялгарна; уурын агааржуулалт (выпар)");
  const vent = puffs(X, { x: 2.0, y: 3.3, z: -1.2, n: 16, c: "#f1f5f9", op: 0.35, rise: 1.2, drift: 0.3, s0: 0.08, s1: 0.3, seed: 4 });
  const bo = X.box(1.4, 2.6, 1.2, "#b8bec6"); X.add(bo, 5.0, 0, -1.8); const drum = hvessel(X, 1.4, 0.24, "#8b949e"); drum.g.position.set(5.0, 2.6, -1.8); X.g.add(drum.g);
  X.tag(bo, "Бөмбөрт зуух (загвар): зуухны усны хими, продувк"); const dosP = pumpM(X, 0.45, "#16a34a"); X.add(dosP.g, 4.2, 0, 0.3); X.tag(dosP.g, "Фосфатын тунлах насос (Na₃PO₄)");
  const tank = X.cyl(0.5, 0.5, 1.4, "#e2e8f0", { seg: 20 }); X.add(tank, 0.9, 0, -1.6); X.tag(tank, "Цэвэршүүлсэн (обессоленный) усны сав");
  // хоолой
  const pB = "#2563eb"; pipe(X, [[-7.6, 0.4, 0.6], [-6.4, 0.4, 0.6], [-6.4, 3.6, -0.8]], 0.07, pB); pipe(X, [[-6.4, 0.4, -0.8], [-5.6, 0.25, -0.2], [-4.9, 0.25, -0.6]], 0.07, pB); pipe(X, [[-4.9, 3.4, -1.2], [-4.2, 3.5, -0.8], [-3.4, 3.6, -0.8]], 0.07, pB);
  pipe(X, [[-3.4, 0.3, -0.8], [0.9, 0.3, -0.8], [0.9, 0.3, -1.6]], 0.07, pB); pipe(X, [[0.9, 1.4, -1.6], [1.6, 2.4, -1.6], [1.6, 2.4, -1.2], [1.8, 2.0, -1.2]], 0.06, pB); pipe(X, [[3.8, 1.6, -1.2], [4.9, 1.2, -1.6]], 0.06, "#1e40af");
  const fl = pulses(X, [[-7.6, 0.4, 0.6], [-6.4, 0.4, 0.6], [-6.4, 3.6, -0.8], [-4.9, 3.4, -1.2], [-3.4, 3.6, -0.8], [-3.4, 0.3, -0.8], [0.9, 0.3, -0.8]], 26, 0.07, "#93c5fd"); X.g.add(fl.mesh);
  const bd = board(X, 4.4, 2.6, { px: 1100, y: 0.6 }); X.add(bd.g, 3.7, 0, 1.6, -0.42); X.tag(bd.g, "Химийн хяналтын самбар: нэвтрэлтийн муруй, зуухны усны норм");
  const lbH = X.label("", [-6.4, 4.4, -0.8]), lbA = X.label("", [-3.4, 4.4, -0.8]), lbD = X.label("", [2.6, 3.8, -1.2]), lbR = X.label("", [-0.9, 1.9, 1.4]);
  const kap = X.device({ w: 1.0, h: 0.6, d: 0.6, color: "#1f2937", screen: { w: 0.86, h: 0.34, y: 0.4, bg: "#04110c", px: 260 } }); X.add(kap.g, -2.2, 0, 0.6); X.tag(kap.g, "Кондуктометр (25 °C-д шилжүүлсэн κ) + силикатомер");

  function calc() { M = outAt(V); B = boiler(M); dirty = true; }
  function draw() {
    const c = bd.scr.ctx, W = bd.scr.W, H = bd.scr.H, m = M, b = B, p = pdr(); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
    txt(c, `Нэвтрэлтийн муруй · V = ${nf(V, 0)} м³ · сэргээлт №${regenN}`, 16, 30, { f: F(28, 800) });
    const vmax = Math.max(m.VbH, m.VbA) * 1.15, k = [], si = []; for (let i = 0; i <= 60; i++) { const v = vmax * i / 60, o = outAt(v); k.push([v, Math.min(o.kappa, 12)]); si.push([v, Math.min(o.siLeak / 20, 12)]); }
    gplot(c, 6, 48, W * 0.56, H - 54, [{ pts: k, c: "#2563eb", w: 4 }, { pts: si, c: "#f59e0b", w: 4 }], { fs: 20, xr: [0, vmax], yr: [0, 12], xl: "V, м³ (шүүсэн)", yl: "κ мкСм/см · SiO₂/20 мкг/л",
      lines: [{ x: V, n: "одоо", c: "#e11d48" }, { y: 2, n: "κ ≤ 2", c: "#2563eb" }, { y: 5, n: "SiO₂ ≤ 100", c: "#f59e0b" }] });
    const x0 = W * 0.59; let y = 76; const row = (a, v, bad) => { txt(c, a, x0, y, { f: F(22, 600), c: "#475569" }); txt(c, v, W - 14, y, { f: FM(23), a: "right", c: bad ? "#dc2626" : "#0f172a" }); y += 37; };
    row("κ (OH-ийн дараа)", `${nf(m.kappa, 2)} мкСм/см`, m.kappa > 2); row("SiO₂ алдагдал", `${nf(m.siLeak, 0)} мкг/л`, m.siLeak > 100); row("Деаэратор O₂", `${nf(b.o2, 0)} мкг/кг`, b.o2 > 10);
    row(`Зуухны ус pH (${p.n.split(" ")[0]})`, nf(b.pH, 2), b.pH < 9.3 || b.pH > 10.2); row("PO₄³⁻ зуухны ус", `${nf(b.po4, 1)} мг/кг`, b.po4 < p.po[0] || b.po4 > p.po[1]);
    row("SiO₂ зуухны ус / уур", `${nf(b.siBW, 0)} / ${nf(b.siSt, 1)} мкг/кг`, b.siSt > 15); row("Продувк / шаардлага", `${nf(b.bd, 1)} / ${nf(b.bdReq, 2)} %`, b.bd < b.bdReq);
    if (m.ro.on) row("RO: J / татгалзалт", `${nf(m.ro.J, 1)} л/м²ц / ${nf(m.ro.rej, 1)} %`);
  }
  function sample() {
    const m = M, b = B, nz = () => 1 + R.g() * 0.03; recs.push([V, m.kappa]);
    X.row([nf(V, 0), nf(m.naLeak * 1000 * nz(), 0), nf(m.fma, 2), nf(m.kappa * nz(), 2), nf(m.siLeak * nz(), 0), nf(b.o2 * nz(), 0), nf(b.pH, 2), nf(b.po4, 1), nf(b.siSt, 1)]);
    X.step(1); if (recs.length >= 4) X.step(2);
  }
  function analyze() {
    const b = B, p = pdr(), m = M; X.step(5); X.step(6);
    X.result(`<b>Зуухны ус (${p.n}):</b> концентрацийн коэффициент (1 + p)/p = ${nf(b.cf, 1)}; SiO₂: тэжээлийн ус ${nf(b.siFw, 1)} → зуухны ус ${nf(b.siBW, 0)} мкг/кг, уурт K<sub>d</sub> = ${nf(p.Kd * 100, 2)} % → <b>${nf(b.siSt, 1)} мкг/кг</b> (норм ≤ 15). ` +
      `PO₄³⁻ = ${nf(b.po4, 1)} мг/кг (норм ${p.po[0]}–${p.po[1]}), Na₃PO₄-ийн гидролиз PO₄³⁻ + H₂O ⇌ HPO₄²⁻ + OH⁻ (K<sub>b</sub> = 0.021) → <b>pH₂₅ = ${nf(b.pH, 2)}</b>. Деаэраторын гаралт O₂ = ${nf(b.o2, 0)} мкг/кг (норм ≤ 10)${+X.p.dt > 1 ? " — дутуу халаалт их, ханалтын температурт хүртэл халаа" : ""}.<br>` +
      `<b>Продувкийн тооцоо:</b> p = S<sub>тус</sub>/(S<sub>зу,зөвш</sub> − S<sub>тус</sub>)·100 = ${nf(b.siFw, 1)}/(${p.si} − ${nf(b.siFw, 1)})·100 = <b>${nf(b.bdReq, 2)} %</b> (одоо ${nf(b.bd, 1)} %); продувкийн дулааны алдагдал ≈ ${nf(b.qbd, 2)} % зуухны ачааллаас. ` +
      `Ион солилцуур: E<sub>H</sub> = ${nf(m.EH, 0)}, E<sub>OH</sub> = ${nf(m.EA, 0)} г-экв/м³; ажлын цикл V<sub>H</sub> = E·V<sub>ш</sub>/ΣC = ${nf(m.VbH, 0)} м³, V<sub>OH</sub> = ${nf(m.VbA, 0)} м³.`);
  }
  function regen() {
    const m = M, d = +X.p.dose, used = Math.min(1, V / Math.max(1, m.VbH)), acid = d * m.EH * VR.H / 1000 * Math.max(0.2, used), naoh = d * 0.85 * m.EA * VR.OH / 1000 * Math.max(0.2, Math.min(1, V / Math.max(1, m.VbA)));
    chem.acid += acid; chem.naoh += naoh; regenN++; X.row([`сэргээлт ${regenN}`, "—", "—", "—", "—", "—", "—", "—", `H₂SO₄ ${nf(acid, 0)} кг, NaOH ${nf(naoh, 0)} кг`]);
    X.note(`Сэргээлт: суларуулах → H₂SO₄ ${nf(acid, 0)} кг (${nf(d, 0)} г/г-экв), NaOH ${nf(naoh, 0)} кг → угаалга. ${V < 0.8 * m.VbH ? "Анхаар: багтаамж бүрэн шавхагдаагүй байхад сэргээвэл химийн бодис хэтрүүлэн зарцуулна" : ""}`);
    V = 0; run = false; X.act("run", { on: false }); warnK = false; X.step(3); calc(); hist = []; X.plotClear();
  }

  const I = {
    title: "Ус бэлтгэл: H-катион, OH-анион солилцуур, урвуу осмос, деаэратор, зуухны усны хими ба продувк",
    goal: "ДЦС-ын <b>химийн ус цэвэршүүлэх</b> (ХВО) хоёр шатлалт давсгүйжүүлэх схемийн <b>H-катион ба OH-анион солилцуурын</b> ажлын цикл, нэвтрэлтийн муруйг (дамжуулах чанар, цахиурын алдагдал) хэмжиж, <b>сэргээлтийн хувийн зарцуулалтын</b> ажлын багтаамжид нөлөөг тогтоох; <b>урвуу осмос</b>-ын даралтаас хамаарах урсгал, давсны татгалзалтыг үнэлэх; <b>деаэратор</b>-ын дутуу халаалтын O₂-д нөлөөг, <b>зуухны усны хими</b>-д (фосфатын pH, SiO₂-ийн уурт шилжилт) үндэслэн продувкийн хувийг тооцоолох.",
    kit: ["H-катион (КУ-2-8, 10 м³), декарбонизатор, OH-анион (АВ-17-8, 12 м³) солилцуур", "Урвуу осмосын блок (1776 м², 12 °C)", "Деаэратор ДП-500, фосфатын тунлах насос", "Кондуктометр, силикатомер, pH-метр, O₂-метр (мкг/кг)", "H₂SO₄, NaOH сэргээлтийн систем"],
    theory: "<p><b>Ион солилцоо:</b> 2R–H + Ca²⁺ → R₂Ca + 2H⁺ (H-катион), R–OH + Cl⁻ → R–Cl + OH⁻ (OH-анион); H⁺ + HCO₃⁻ → CO₂↑ (декарбонизатор). Ажлын цикл V = E<sub>p</sub>·V<sub>ш</sub>/ΣC (м³), E<sub>p</sub> — ажлын багтаамж (г-экв/м³) нь сэргээлтийн хувийн зарцуулалт d (г/г-экв)-аас хамаарна: E<sub>p</sub> ≈ E<sub>max</sub>(1 − e<sup>−d/45</sup>). Na⁺ анх нэвтэрнэ → OH-анионы дараа NaOH болж κ өснө (1 мг-экв/л NaOH ≈ 248 мкСм/см); сул суурьт SiO₂ сүүлд нэвтэрнэ.</p>" +
      "<p><b>Урвуу осмос:</b> J<sub>w</sub> = A·TCF·(ΔP − Δπ), давс нэвтрэлт ≈ B/J<sub>w</sub> — даралт өсөхөд урсгал өсч татгалзалт сайжирна; TCF = exp(2640(1/298 − 1/T)).</p>" +
      "<p><b>Деаэратор:</b> Генрийн хуулиар хийн уусах чанар нь хийн парциал даралттай пропорциональ; ус ханалтын температурт хүрэхэд уурын даралт ≈ нийт даралт → O₂ ≈ 0. Дутуу халаалт 1–2 °C ч O₂-г огцом нэмнэ (норм ≤ 10 мкг/кг).</p>" +
      "<p><b>Зуухны ус:</b> S<sub>зу</sub> = S<sub>тус</sub>(1 + p)/p; уурт шилжих SiO₂ = K<sub>d</sub>(p)·S<sub>зу</sub> (15 МПа-д K<sub>d</sub> ≈ 2–3 %). Шаардлагатай продувк p = S<sub>тус</sub>/(S<sub>зу,зөвш</sub> − S<sub>тус</sub>)·100 %. Фосфатын горим: Na₃PO₄ гидролизоор pH 9.3–10, Ca-г шлам (гидроксиапатит) болгоно.</p>",
    safety: "H₂SO₄, NaOH — идэмхий: нүүрний хаалт, резин бээлий, хормогч; хүчлийг ус руу хийнэ. Деаэраторын хамгаалалтын хавхлага, түвшний хамгаалалт ажиллагаатай байх. Дээжийг хөргөгчөөр 25 °C хүртэл хөргөж авна.",
    steps: ["Түүхий усны найрлага, RO-гийн горимыг сонгоно", "Шүүлтийг эхлүүлж 4-өөс доошгүй дээжээр κ, SiO₂-ийг бүртгэнэ", "Нэвтрэлтийн муруйг байгуулж ажлын циклийн хэмжээг тогтооно", "Сэргээлт хийж хувийн зарцуулалтын нөлөөг харьцуулна", "Деаэраторын дутуу халаалтын O₂-д нөлөөг шалгана", "Фосфатын тун ба продувкийн зуухны усны pH, SiO₂-д нөлөөг шинжилнэ", "Продувкийн шаардлагатай хувийг тооцоолж тохируулна"],
    params: [
      { k: "src", n: "Түүхий ус", opts: Object.entries(SRC).map(([k, v]) => [k, v.n]), v: "tuul" },
      { k: "ro", n: "Урвуу осмос (өмнөх шат)", opts: [["0", "Байхгүй (зөвхөн ион солилцуур)"], ["10", "RO 10 бар"], ["14", "RO 14 бар"], ["18", "RO 18 бар"]], v: "0" },
      { k: "Q", n: "Ион солилцуурын ачаалал", u: "м³/ц", min: 10, max: 100, step: 1, v: 50 },
      { k: "dose", n: "Сэргээлтийн хувийн зарцуулалт", u: "г/г-экв", min: 40, max: 160, step: 5, v: 75 },
      { k: "dt", n: "Деаэраторын дутуу халаалт Δt", u: "°C", min: 0, max: 8, step: 0.1, v: 0.3 },
      { k: "pd", n: "Зуухны даралт", opts: Object.entries(PDR).map(([k, v]) => [k, v.n]), v: "p14" },
      { k: "po4d", n: "Фосфатын тун (тэжээлийн усанд)", u: "мг/кг", min: 0, max: 0.12, step: 0.002, v: 0.03 },
      { k: "bd", n: "Тасралтгүй продувк p", u: "%", min: 0.3, max: 5, step: 0.1, v: 1.0 },
    ],
    actions: [{ k: "run", n: "Шүүлт эхлүүлэх / зогсоох", icon: "play", pri: true }, { k: "smp", n: "Дээж авах", icon: "flask" }, { k: "reg", n: "Сэргээлт хийх", icon: "reset" }, { k: "ana", n: "Зуухны ус шинжлэх", icon: "search" }, { k: "bdc", n: "Продувкийг тооцоолж тохируулах", icon: "check" }],
    chart: { x: "V, м³ (шүүсэн ус)", y: "κ, мкСм/см · SiO₂/20, мкг/л", type: "line", series: [{ n: "κ (OH-анионы дараа)", c: "#2563eb" }, { n: "SiO₂ / 20", c: "#f59e0b" }, { n: "дээж κ", c: "#e11d48", type: "scatter" }] },
    cols: ["V, м³", "Na⁺ алдаг., мкг-экв/л", "ХХ (FMA), мг-экв/л", "κ, мкСм/см", "SiO₂, мкг/л", "O₂ деаэр., мкг/кг", "pH зуухны ус", "PO₄, мг/кг", "SiO₂ уур, мкг/кг"],
    view: { pos: [-0.6, 6.0, 13.6], target: [-0.6, 1.9, -0.4] },
    reset() { V = 0; run = false; hist = []; recs = []; regenN = 0; chem = { acid: 0, naoh: 0 }; warnK = false; R.seed(6060); X.plotClear(); X.result(null); X.act("run", { on: false }); calc(); X.step(0); },
    onParam(k, v) {
      calc(); if (k === "ro" && +v) { const r = M.ro; X.note(`RO ${v} бар: J = ${nf(r.J, 1)} л/(м²·ц), пермеат ${nf(r.Qp, 0)} м³/ц, татгалзалт ${nf(r.rej, 1)} %`); if (r.Qp < +X.p.Q) X.note(`RO-ийн пермеат (${nf(r.Qp, 0)} м³/ц) ион солилцуурын ачааллаас бага!`, true); }
      if (k === "dt") { X.step(4); if (B.o2 > 10) X.note(`Деаэраторын гаралтын O₂ = ${nf(B.o2, 0)} мкг/кг > 10 — коррозийн аюул`, true); }
      if (k === "po4d" || k === "bd" || k === "pd") X.step(5);
    },
    onAction(k) {
      if (k === "run") { run = !run; X.act("run", { on: run }); if (run) X.note("Шүүлт: 1 с = 1 цаг. κ ба SiO₂-ийг кондуктометр, силикатомероор хянана"); X.step(1); }
      else if (k === "smp") sample(); else if (k === "reg") regen(); else if (k === "ana") analyze();
      else if (k === "bdc") { const req = Math.max(0.3, Math.ceil(B.bdReq * 1.15 * 10) / 10); X.setParam("bd", Math.min(5, req)); calc(); X.note(`Продувк p = ${nf(+X.p.bd, 1)} % (тооцоот ${nf(B.bdReq, 2)} % + 15 % нөөц)`); X.step(6); analyze(); }
    },
    tick(dt) {
      if (!M) calc(); tq += dt;
      if (run) { V += +X.p.Q * dt; calc(); if ((I._h = (I._h || 0) + dt) > 0.2) { I._h = 0; hist.push([V, M.kappa, M.siLeak / 20]); X.plotSet(0, hist.map((h) => [h[0], h[1]])); X.plotSet(1, hist.map((h) => [h[0], h[2]])); X.plotSet(2, recs); }
        if (!warnK && (M.kappa > 2 || M.siLeak > 100)) { warnK = true; X.note(`Нэвтрэлт: κ = ${nf(M.kappa, 2)} мкСм/см, SiO₂ = ${nf(M.siLeak, 0)} мкг/л — шүүлтийг зогсоож сэргээ!`, true); X.step(2); }
        if (M.kappa > 30) { run = false; X.act("run", { on: false }); X.note("Солилцуур бүрэн шавхагдлаа — автоматаар зогсоов", true); } }
      const fH = Math.min(1, V / Math.max(1, M.VbH)), fA = Math.min(1, V / Math.max(1, M.VbA)); cH.set(fH); cA.set(fA);
      fl.set(run, 0.5 + +X.p.Q / 60); fl.tick(dt); dcf.shaft.rotation.x += dt * (run ? 25 : 0); hpP.shaft.rotation.x += dt * (+X.p.ro && run ? 25 : 0);
      vent.set(0.6); vent.tick(dt); dosP.shaft.rotation.x += dt * 12 * (+X.p.po4d > 0 ? 1 : 0);
      setL(lbH, `H: ${nf(fH * 100, 0)} % шавхагдсан`); setL(lbA, `OH: ${nf(fA * 100, 0)} % · κ ${nf(M.kappa, 2)}`); setL(lbD, `O₂ ${nf(B.o2, 0)} мкг/кг`); setL(lbR, +X.p.ro ? `RO ${X.p.ro} бар · ${nf(M.ro.rej, 1)} %` : "RO унтраалттай");
      if (dirty && (I._g = (I._g || 0) + dt) > 0.3) { I._g = 0; dirty = false; bd.scr.set(draw); kap.scr.set([`${nf(M.kappa, 2)} мкСм/см`, `SiO₂ ${nf(M.siLeak, 0)} мкг/л`]); }
    },
    read() {
      const m = M, b = B; if (!m) return [];
      return [["Шүүсэн V", nf(V, 0), "м³"], ["Ажлын цикл H / OH", `${nf(m.VbH, 0)} / ${nf(m.VbA, 0)} м³`], ["E_p H / OH", `${nf(m.EH, 0)} / ${nf(m.EA, 0)} г-экв/м³`], ["Na⁺ алдагдал", nf(m.naLeak * 1000, 0), "мкг-экв/л"],
        ["κ (давсгүйжүүлсэн)", nf(m.kappa, 3), "мкСм/см"], ["SiO₂ алдагдал", nf(m.siLeak, 0), "мкг/л"], ["RO J / татгалзалт", m.ro.on ? `${nf(m.ro.J, 1)} л/м²ц / ${nf(m.ro.rej, 2)} %` : "—"], ["O₂ деаэраторын дараа", nf(b.o2, 1), "мкг/кг"],
        ["Зуухны ус pH₂₅", nf(b.pH, 2)], ["PO₄³⁻ зуухны ус", nf(b.po4, 2), "мг/кг"], ["SiO₂ зуухны ус / уур", `${nf(b.siBW, 0)} / ${nf(b.siSt, 1)} мкг/кг`], ["κ зуухны ус", nf(b.kap, 0), "мкСм/см"],
        ["Продувк одоо / шаардлага", `${nf(b.bd, 1)} / ${nf(b.bdReq, 2)} %`], ["Нийт химийн бодис", `H₂SO₄ ${nf(chem.acid, 0)} · NaOH ${nf(chem.naoh, 0)} кг`]];
    },
    busy: () => run,
    snap: () => ({ V, run, recs, regenN, chem }),
    load(s) { if (!s) return; V = Math.max(0, +s.V || 0); run = !!s.run; recs = Array.isArray(s.recs) ? s.recs : []; regenN = +s.regenN || 0; chem = s.chem || { acid: 0, naoh: 0 }; X.act("run", { on: run }); calc(); },
  };
  return I;
};

/* ======================= plant — ДЦС-ын блок: 3D масштаб загвар + HMI мнемосхем ======================= */
ME.plant = (X) => {
  // хугацааны хурдасгал: вентиляц 1 с = 1 мин, халаалт 1 с = 1.5 мин, турбин эргүүлэх 1 с = 20 с, ажлын горим 1 с = 15 с
  const TSx = () => (st === 2 ? 60 : st === 3 || st === 4 ? 90 : st === 5 || st === 6 ? 20 : 15);
  const Dn = 420 / 3.6, pN = 15.2, Pn = 120, Qr = 14260;
  const SEQ = ["Зогсолт", "Тэжээлийн насос асаах, зуух дүүргэх", "Галлах камерыг вентиляцлах (5 мин)", "Мазутаар асаах", "Даралт өсгөх (≥ 4 МПа), тоосон нүүрс", "Турбин эргүүлэх (3000 об/мин)", "Синхрончлох, сүлжээнд залгах", "Ачаалал авах — хэвийн ажиллагаа"];
  const R = rng(7007);
  let st = 0, stT = 0, tm = 0, ts = 100, pd = 0.1, Qf = 0, uB = 0, iB = 0, mu = 0, iMu = 0, Ds = 0, Dx = 0, P = 0, n = 0, lev = 0, Fw = 0, pk = 101, brk = false, mft = "", fpA = true, fpB = false, cw = true, grid = true, fwT = 0, Pr = 0, oil = 0, Pmf = 0;
  let tr = trend(360), trT = 0, dirty = true, recs = [], th = null, flash = 0;
  const hfw = 990;
  // турбины дулааны тооцоо (t_out-оос сорогчийн даралт) — параметр солигдоход
  function thermo() {
    const to = +X.p.tout, tsup = clamp(70 + 80 * (18 - to) / 43, 70, 130), pext = clamp(psat(tsup + 8 + TK), 0.06, 0.25), s0 = stPT(12.75, 555), e = expand(s0, pext, 0.86, true), c = expand(e, Math.max(0.004, pk / 1000), 0.80, true);
    th = { tsup, tret: tsup > 70 ? 40 + (tsup - 70) * 0.35 : 40, pext, h0: s0.h, he: e.h, hc: c.h, hdr: sat(pext).hf };
  }
  const aux = () => (st >= 1 ? 2.2 : 0) + (st >= 2 ? 1.6 : 0) + (Ds / Dn) * 5.4 + (cw && st >= 5 ? 1.2 : 0);
  function trip(why) { if (mft) return; mft = why; st = Math.min(st, 1); brk = false; uB = 0; iB = 0; oil = 0; X.note("АВАРЫН ЗОГСОЛТ: " + why, true); flash = 3; dirty = true; }

  /* ---- 3D масштаб загвар ---- */
  const pile = X.cyl(1.0, 1.4, 0.8, "#1c1917", { seg: 10, r: 0.95 }); X.add(pile, -7.2, 0, 1.6); X.tag(pile, "Нүүрсний агуулах (Багануур, хүрэн нүүрс)");
  const conv = X.box(0.35, 0.08, 4.2, "#374151"); conv.rotation.x = 0.55; X.add(conv, -6.0, 2.0, 0.4); conv.rotation.y = 0.9; X.tag(conv, "Нүүрсний туузан дамжуулга → бункер");
  const cF = pulses(X, [[-6.9, 0.9, 1.6], [-4.6, 3.6, -0.4]], 14, 0.09, "#292524"); X.g.add(cF.mesh);
  const BO = boilerM(X, { H: 4.6, W: 1.7, D: 1.6, name: "БКЗ-420" }); X.add(BO.g, -3.9, 0, -0.6); X.tag(BO.g, "Уурын зуух БКЗ-420-140 (420 т/ц, 13.8 МПа, 560 °C)");
  const flames = BO.burners.map((b) => { const f = flameM(X, 0.16, 0.8); f.g.rotation.x = -Math.PI / 2; f.g.position.set(b.position.x, b.position.y, BO.D / 2 - 0.2); BO.g.add(f.g); return f; });
  const stk = stackM(X, 6.8, 0.36); X.add(stk, -1.5, 0, -2.4); X.tag(stk, "Яндан"); pipe(X, [[-2.2, 0.6, -1.2], [-1.5, 0.6, -2.4]], 0.18, "#9aa3ad");
  const smoke = puffs(X, { x: -1.5, y: 6.9, z: -2.4, n: 30, c: "#d1d5db", op: 0.3, rise: 2.4, drift: 1.4, s0: 0.2, s1: 0.8, seed: 2 });
  const TB = turbM(X, { len: 3.6, axY: 0.95, secs: [["ЦВД", 0.9, 0.3, 0.27], ["ЦСД", 1.0, 0.38, 0.34], ["ЦНД", 1.3, 0.55, 0.55]] }); X.add(TB.g, -0.4, 0, 0.2); X.tag(TB.g, "Турбин Т-100/120-130: ЦВД, ЦСД, ЦНД; дулаан сорогч");
  const GN = genM(X, 1.2, 0.42); X.add(GN.g, 3.6, 0, 0.2); X.tag(GN.g, "Генератор ТВФ-120 (10.5 кВ)");
  const xf = X.box(0.9, 1.1, 0.8, "#5b6b78", { m: 0.3 }); X.add(xf, 5.3, 0, 0.9); X.tag(xf, "Блокийн трансформатор 10.5/110 кВ");
  const brkL = lamp(X, "#22c55e", 0.11); brkL.g.position.set(5.3, 1.3, 1.32); X.g.add(brkL.g);
  const TW = towerM(X, 3.6, 1.05); X.add(TW.g, 5.6, 0, -2.5); X.tag(TW.g, "Хөргөх цамхаг ба эргэлтийн усны насос (ЦН)");
  const plume = puffs(X, { x: 5.6, y: 3.7, z: -2.5, n: 26, c: "#f8fafc", op: 0.4, r: 1.2, rise: 2.4, drift: 1.0, s0: 0.3, s1: 1.0, seed: 8 });
  const psg = hvessel(X, 1.5, 0.3, "#a3a3a3"); psg.g.position.set(1.0, 0.05, 2.2); X.g.add(psg.g); X.tag(psg.g, "Сүлжээний бойлер (ПСГ-2300): дулаан сорогчийн уураар сүлжээний усыг халаана");
  const fpm = [0, 1].map((i) => { const p = pumpM(X, 0.6, i ? "#64748b" : "#2563eb"); X.add(p.g, -2.0 + i * 1.0, 0, 2.3); X.tag(p.g, i ? "Нөөц тэжээлийн насос ПЭН-Б (АВР)" : "Тэжээлийн насос ПЭН-А"); return p; });
  pipe(X, [[-3.6, 5.25, -0.6], [-2.3, 5.25, 0.4], [-2.3, 1.9, 0.4], [-0.3, 1.9, 0.3], [0.0, 1.35, 0.2]], 0.09, "#b91c1c");
  const sF = pulses(X, [[-3.6, 5.25, -0.6], [-2.3, 5.25, 0.4], [-2.3, 1.9, 0.4], [-0.3, 1.9, 0.3], [0.0, 1.35, 0.2]], 16, 0.08, "#fecaca"); X.g.add(sF.mesh);
  pipe(X, [[1.6, 1.4, 0.2], [1.6, 1.4, 2.2], [1.6, 0.6, 2.2]], 0.07, "#ea580c"); const xF = pulses(X, [[1.6, 1.4, 0.2], [1.6, 1.4, 2.2], [1.6, 0.6, 2.2]], 10, 0.07, "#fdba74"); X.g.add(xF.mesh);
  pipe(X, [[1.8, 0.45, 2.2], [7.6, 0.45, 2.2]], 0.1, "#dc2626"); pipe(X, [[1.8, 0.2, 2.6], [7.6, 0.2, 2.6]], 0.1, "#1d4ed8");
  const hS = pulses(X, [[1.8, 0.45, 2.2], [7.6, 0.45, 2.2]], 14, 0.08, "#fca5a5"), hR = pulses(X, [[7.6, 0.2, 2.6], [1.8, 0.2, 2.6]], 14, 0.08, "#93c5fd"); X.g.add(hS.mesh, hR.mesh);
  X.label("Дулааны сүлжээ → хот", [5.6, 0.95, 2.4]);
  const bd = board(X, 5.8, 2.9, { px: 1400, y: 2.9, bg: "#0b1220", frame: "#1e293b", legs: true }); X.add(bd.g, 1.7, 0, -3.0, 0);
  X.tag(bd.g, "Блокийн HMI мнемосхем: түлш – зуух – турбин – генератор – конденсатор – тэжээлийн ус – дулааны сүлжээ");
  const lbB = X.label("", [-3.9, 6.1, -0.6]), lbT = X.label("", [1.4, 2.2, 0.2]);
  shadow(BO.g); shadow(TB.g);

  /* ---- мнемосхем ---- */
  function mimic() {
    const c = bd.scr.ctx, W = bd.scr.W, H = bd.scr.H, on = (v) => v > 0.01, dash = (tm * 6) % 40;
    c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
    hmiHead(c, W, `Блок №1 · ${SEQ[st]} · ${{ bf: "зуух даган", tf: "турбин даган", cc: "хосолсон удирдлага" }[X.p.ctl]}`, mft ? "#ef4444" : "#0ea5e9");
    if (mft) chip(c, "MFT: " + mft, W - 560, 23, flash > 0 && Math.sin(tm * 8) > 0 ? "#dc2626" : "#7f1d1d", "#fff", 18);
    const ln = (pts, col, f) => { mLine(c, pts, "#1e293b", 9); mLine(c, pts, f ? col : "#334155", 5, f ? [24, 16] : null); if (f) { c.lineDashOffset = -dash; mLine(c, pts, col, 5, [24, 16]); c.lineDashOffset = 0; } };
    // хоолойнууд
    ln([[300, 150], [300, 90], [560, 90], [560, 160]], "#f87171", on(Ds)); // шинэ уур
    ln([[760, 230], [820, 230], [820, 440], [930, 440]], "#fb923c", on(Dx)); // сорогч → ПСГ
    ln([[700, 300], [700, 470]], "#94a3b8", on(Ds)); // ЦНД → конденсатор
    ln([[640, 560], [470, 560], [470, 620], [380, 620]], "#60a5fa", on(Fw)); // конденсат → деаэратор
    ln([[300, 620], [200, 620], [200, 420], [230, 380]], "#60a5fa", on(Fw)); // тэжээлийн ус → зуух
    ln([[1000, 470], [1210, 470]], "#f87171", on(Dx)); ln([[1210, 520], [1000, 520]], "#60a5fa", on(Dx)); // сүлжээ
    ln([[760, 540], [980, 640], [1100, 640]], "#38bdf8", cw && st >= 1); // эргэлтийн ус
    ln([[60, 300], [150, 300]], "#a8a29e", uB > 0.01); // нүүрс
    // тоног төхөөрөмж
    mBox(c, 150, 140, 220, 330, "Зуух БКЗ-420", mft ? "#450a0a" : "#1e293b");
    c.fillStyle = `rgba(255,140,40,${clamp(Qf / 330e3, 0, 1) * 0.8})`; c.fillRect(170, 300, 180, 150);
    mBox(c, 470, 160, 300, 140, "Турбин Т-100-130", "#1e293b"); [["ЦВД", 490], ["ЦСД", 580], ["ЦНД", 670]].forEach(([nm, x]) => { rr(c, x, 200, 80, 80, 6); c.strokeStyle = "#64748b"; c.lineWidth = 2; c.stroke(); txt(c, nm, x + 40, 240, { f: F(17, 700), c: "#cbd5e1", a: "center" }); });
    mBox(c, 800, 170, 150, 110, "Генератор", "#1e293b"); mLine(c, [[950, 225], [1010, 225]], brk ? "#22c55e" : "#ef4444", 6); txt(c, brk ? "Q1 ●" : "Q1 ○", 1020, 225, { f: F(20, 800), c: brk ? "#22c55e" : "#ef4444" });
    mBox(c, 1080, 170, 280, 110, "Сүлжээ 110 кВ", grid ? "#14532d" : "#450a0a");
    mBox(c, 600, 470, 200, 90, "Конденсатор", "#1e293b"); mBox(c, 930, 420, 160, 130, "ПСГ (бойлер)", "#1e293b"); mBox(c, 1210, 420, 160, 130, "Дулааны сүлжээ", "#1e293b");
    mBox(c, 300, 590, 160, 70, "Деаэратор", "#1e293b"); mBox(c, 1100, 600, 180, 70, "Хөргөх цамхаг", cw ? "#1e293b" : "#450a0a");
    mPump(c, 250, 660, 22, fpA && Fw > 0, tm * 9); mPump(c, 310, 690, 18, fpB && Fw > 0, tm * 9); txt(c, "ПЭН-А / Б", 340, 660, { f: F(16, 700), c: "#94a3b8" });
    mPump(c, 520, 560, 18, Fw > 0, tm * 9); mPump(c, 1060, 640, 18, cw && st >= 1, tm * 9); mValve(c, 470, 90, 12, mu); txt(c, "РК", 456, 66, { f: F(15, 700), c: "#94a3b8" });
    mBox(c, 20, 250, 120, 90, "Тээрэм", uB > 0.01 ? "#422006" : "#1e293b");
    // утгууд
    mVal(c, `p ${nf(pd, 2)} МПа`, 170, 180); mVal(c, `D ${nf(Ds * 3.6, 0)} т/ц`, 170, 210); mVal(c, `түвшин ${nfs(lev, 0)} мм`, 170, 240, Math.abs(lev) > 120 ? "#f87171" : "#fde047"); mVal(c, `B ${nf(Qf / Qr * 3.6, 1)} т/ц`, 30, 370);
    mVal(c, `μ ${nf(mu * 100, 0)} %`, 480, 120); mVal(c, `n ${nf(n, 0)} об/мин`, 600, 320); mVal(c, `P ${nf(P, 1)} МВт`, 810, 310, "#86efac"); mVal(c, `p_к ${nf(pk, 1)} кПа`, 610, 590, pk > 12 ? "#f87171" : "#fde047");
    mVal(c, `G_сор ${nf(Dx * 3.6, 0)} т/ц`, 830, 400); mVal(c, `Q_т ${nf(Qh(), 0)} МВт`, 1220, 580, "#fdba74"); mVal(c, `${nf(th.tsup, 0)}/${nf(th.tret, 0)} °C`, 1220, 400); mVal(c, `F_w ${nf(Fw * 3.6, 0)} т/ц`, 40, 600);
    // доод мөр: гол үзүүлэлт
    const net = Math.max(0, P - aux()), eta = Qf > 1 ? (net * 1000 + Qh() * 1000) / Qf * 100 : 0;
    txt(c, `P_нет = ${nf(net, 1)} МВт · өөрийн хэрэгцээ ${nf(aux(), 1)} МВт · нийт ашиглалтын коэф. ${nf(eta, 1)} % · t_гадна ${nf(+X.p.tout, 0)} °C`, 20, H - 24, { f: F(22, 700), c: "#e2e8f0" });
  }
  const Qh = () => Dx * (th.he - th.hdr) / 1000;

  /* ---- үйлдэл ---- */
  function next() {
    if (mft) { X.note("Эхлээд аваарын шалтгааныг арилгаж «Сэргээх» дар", true); return; }
    if (st === 0) { st = 1; stT = 0; X.note("ПЭН-А асав — зуухыг тэжээлийн усаар дүүргэж байна"); }
    else if (st === 1) { if (stT < 30) { X.note("Зуух дүүрээгүй байна (түвшин тогтоогүй)", true); return; } st = 2; stT = 0; X.note("ДВ, ДС асав: вентиляц 5 мин"); }
    else if (st === 2) { if (stT < 300) { X.note("Вентиляц дуусаагүй — асаахыг хориглоно", true); return; } st = 3; stT = 0; oil = 0.2; X.note("Мазутын гэрэлтүүлэгч асав (халаалт: 1 с = 1.5 мин)"); }
    else if (st === 3) { if (pd < 4) { X.note(`Даралт ${nf(pd, 2)} МПа — 4 МПа хүрсний дараа тоосон нүүрс өгнө`, true); return; } st = 4; stT = 0; uB = 0.3; iB = 0.3; X.note("Тоосон нүүрс өгөв — даралтыг нэрлэсэн хүртэл өсгөнө"); }
    else if (st === 4) { if (pd < 10) { X.note(`Даралт ${nf(pd, 2)} МПа — турбины түлхэлтэд ≥ 10 МПа хэрэгтэй`, true); return; } st = 5; stT = 0; X.note("Турбиныг эргүүлж 3000 об/мин хүргэж байна (халаалт)"); }
    else if (st === 5) { if (n < 2985) { X.note("Хурд 3000 об/мин хүрээгүй", true); return; } if (!grid) { X.note("Сүлжээ хүчдэлгүй — синхрончлох боломжгүй", true); return; } st = 6; stT = 0; brk = true; X.note("Синхрончлон сүлжээнд залгав (P ≈ 5 %)"); }
    else if (st === 6) { st = 7; stT = 0; Pr = Math.max(P, 6); X.note("Ачааллын даалгаврыг дагаж ачаалал авна"); }
    else { X.note("Блок хэвийн ажиллаж байна. Ачаалал, дулааны ачааллыг өөрчилнө үү"); return; }
    X.step(Math.min(1, st - 1)); if (st >= 5) X.step(1); if (st === 7) X.step(2); dirty = true;
  }
  function fault() {
    const f = X.p.flt; if (!f) { X.note("Гэмтлийн төрлийг сонгоно уу"); return; }
    if (f === "fwp") { fpA = false; fwT = 0; X.note("ПЭН-А унав!" + (X.p.avr ? " АВР: нөөц насос 3 с-ийн дараа асна" : " АВР идэвхгүй — түвшин унаж байна!"), true); }
    else if (f === "cwp") { cw = false; X.note("Эргэлтийн усны насос унав — вакуум муудаж байна!", true); }
    else if (f === "grid") { grid = false; if (brk) { brk = false; X.note("Сүлжээ салав: генератор ачаалал хаяв, БРОУ нээгдэж уурыг сүлжээний бойлер руу дамжуулна", true); } }
    else if (f === "mill") { flash = 0; X.note("Нэг тээрэм унав: түлшний 25 % алдагдлаа — даралт, чадал буурна", true); I._mill = 1; }
    X.step(4); dirty = true;
  }
  function restore() { fpA = true; fpB = false; cw = true; grid = true; I._mill = 0; if (mft) { mft = ""; st = 0; stT = 0; X.note("Хамгаалалт сэргээгдэв — асаалтыг эхнээс нь хий"); } else X.note("Тоног төхөөрөмж сэргээгдэв"); X.setParam("flt", ""); dirty = true; }
  function record() {
    if (st < 7) { X.note("Хэвийн ачааллын горимд бүртгэнэ", true); return; }
    const net = P - aux(), B = Qf / Qr * 3.6, Bu = Qf / 29308 * 3.6, q = Qh(), bE = (Bu * 1000 - q * 3.6 / 0.92 / 29.308 * 1000 * (1 / 1000) * 1000) / Math.max(1, net);
    recs.push({ P, q }); X.row([nf(+X.p.Pset, 0), nf(P, 1), nf(net, 1), nf(q, 1), nf(+X.p.tout, 0), nf(Dx * 3.6, 0), nf(B, 1), nf(aux() / P * 100, 1), nf((net + q) * 1000 / Qf * 100, 1)]);
    X.step(3); if (recs.length >= 3) X.step(5);
    X.result(`<b>Блокийн горим:</b> P = ${nf(P, 1)} МВт, Q<sub>т</sub> = ${nf(q, 1)} МВт (${nf(q * 0.86, 0)} Гкал/ц), сорогчийн уур ${nf(Dx * 3.6, 0)} т/ц (p = ${nf(th.pext * 1000, 0)} кПа, t<sub>шуд</sub> = ${nf(th.tsup, 0)} °C). Түлш B = ${nf(B, 1)} т/ц (${nf(Bu, 1)} т н.т/ц). ` +
      `Нийт ашиглалтын коэффициент (P<sub>нет</sub> + Q<sub>т</sub>)/(B·Q<sub>r</sub>) = <b>${nf((net + q) * 1000 / Qf * 100, 1)} %</b> — конденсацын горимд ≈ 33–35 %-ийнхтэй харьцуул. Дулааны ачаалал 1 МВт өсөхөд цахилгаан ≈ ${nf((th.he - th.hc) / (th.he - th.hdr) * 0.97, 2)} МВт буурна (ЦНД-ийн урсгал багасна). Гадна агаар хүйтрэх тусам сорогчийн даралт өсч цахилгаан бүтээмж буурна.`);
  }

  const I = {
    title: "ДЦС-ын технологийн процесс: блокийн мнемосхем, асаалт, ачааллын удирдлага, CHP горим, гэмтэл",
    goal: "БКЗ-420-140 зуух ба Т-100/120-130 турбинтай <b>ДЦС-ын блокийн</b> технологийн схемийг (түлш – зуух – турбин – генератор – конденсатор – тэжээлийн ус – дулааны сүлжээ) <b>HMI мнемосхем</b> ба 3D масштаб загвараар судалж, <b>асаалтын дарааллыг</b> журмын дагуу гүйцэтгэх; <b>ачаалал өөрчлөх</b> үеийн зуух/турбин даган ба хосолсон удирдлагын динамикийг харьцуулах; <b>дулаан ба цахилгааны хослол</b> (гадна температур, дулааны ачаалал → цахилгаан чадал); <b>гэмтэл</b> (тэжээлийн насос, эргэлтийн насос, сүлжээ салах, тээрэм унах)-ийн үеийн хамгаалалт, АВР-ын ажиллагааг шалгах.",
    kit: ["ДЦС-ын блокийн 3D масштаб загвар", "Операторын HMI (мнемосхем, трэнд)", "Зуухны ба турбины автомат удирдлага (АРМ)", "Тэжээлийн насос ПЭН-А/Б (АВР)", "Сүлжээний бойлер ПСГ, хөргөх цамхаг"],
    theory: "<p><b>Энерги дамжлага:</b> B·Q<sub>r</sub>·η<sub>з</sub> → D(h₀ − h<sub>пв</sub>) → N<sub>э</sub> = η<sub>м</sub>η<sub>г</sub>[D(h₀ − h<sub>сор</sub>) + D<sub>к</sub>(h<sub>сор</sub> − h<sub>к</sub>)], Q<sub>т</sub> = D<sub>сор</sub>(h<sub>сор</sub> − h′<sub>др</sub>). Дулааны сүлжээний температурын график (150/70 °C, УБ-ын тооцоот −25 °C) нь сорогчийн даралтыг тодорхойлно.</p>" +
      "<p><b>Удирдлагын горим:</b> <i>Зуух даган</i> — турбины хавхлага чадлыг хурдан барьж, зуух даралтыг удаан сэргээнэ (даралт хэлбэлзэнэ); <i>турбин даган</i> — хавхлага даралтыг барьж чадал зуухны инерцээр удаан өөрчлөгдөнө; <i>хосолсон</i> — хоёуланд урьдчилсан дохио (feedforward) өгнө.</p>" +
      "<p><b>Хамгаалалт:</b> бөмбөрийн түвшин ±200 мм, вакуум &gt; 20 кПа, хэт хурд 110 % → MFT/турбины хаалт. АВР — ажлын насос унахад нөөцийг автоматаар асаана. Өөрийн хэрэгцээ ≈ 7–10 % (ПЭН, ДВ/ДС, тээрэм, ЦН).</p>",
    safety: "Асаалтын алхам бүрийн нөхцөл (блоклол)-ийг алгасахгүй. Гэмтлийн үед операторын анхны үйлдэл: ачааллыг бууруулах, нөөц тоног төхөөрөмжийг асаах, шалтгааныг тогтоох. Сүлжээ салахад БРОУ-гаар дулаан хангамжийг үргэлжлүүлнэ.",
    steps: ["Асаалтын дарааллыг (ПЭН → вентиляц → асаалт → даралт → турбин → синхрончлол) гүйцэтгэнэ", "Ачааллын даалгаврыг өөрчилж удирдлагын гурван горимын хариуг харьцуулна", "Ачааллыг 60–120 МВт хооронд өөрчилж мнемосхем, трэндийг ажиглана", "Дулааны ачаалал ба гадна агаарын температурыг өөрчилж CHP горимыг бүртгэнэ", "Гэмтэл оруулж хамгаалалт ба АВР-ын ажиллагааг шалгана", "Хэд хэдэн горимыг бүртгэж ашиглалтын коэффициентийг харьцуулна"],
    params: [
      { k: "Pset", n: "Цахилгаан ачааллын даалгавар", u: "МВт", min: 40, max: 120, step: 1, v: 100 },
      { k: "Qset", n: "Дулааны ачаалал", u: "МВт", min: 0, max: 190, step: 1, v: 90 },
      { k: "tout", n: "Гадна агаарын температур", u: "°C", min: -35, max: 15, step: 1, v: -15 },
      { k: "ctl", n: "Удирдлагын горим", opts: [["cc", "Хосолсон (координацын)"], ["bf", "Зуух даган (турбин → P)"], ["tf", "Турбин даган (турбин → p₀)"]], v: "cc" },
      { k: "ramp", n: "Ачаалал өөрчлөх хурд", u: "МВт/мин", min: 1, max: 12, step: 0.5, v: 8 },
      { k: "avr", n: "Нөөц насосны АВР", bool: true, v: true },
      { k: "flt", n: "Гэмтэл (сонгоод идэвхжүүл)", opts: [["", "—"], ["fwp", "Тэжээлийн насос ПЭН-А унах"], ["cwp", "Эргэлтийн усны насос унах"], ["grid", "Сүлжээ салах (ачаалал хаях)"], ["mill", "Тээрэм унах (−25 % түлш)"]], v: "" },
    ],
    actions: [{ k: "seq", n: "Дараагийн асаалтын алхам", icon: "play", pri: true }, { k: "flt", n: "Гэмтэл идэвхжүүлэх", icon: "zap" }, { k: "rst", n: "Сэргээх", icon: "reset" }, { k: "rec", n: "Горим бүртгэх", icon: "rec" }, { k: "mft", n: "Аваарын зогсоолт", icon: "stop" }],
    chart: { x: "t, мин", y: "МВт · p×5, МПа", type: "line", series: [{ n: "P_э, МВт", c: "#16a34a" }, { n: "Q_т, МВт", c: "#ea580c" }, { n: "p_бөмб × 5", c: "#2563eb" }, { n: "P даалгавар", c: "#94a3b8" }] },
    cols: ["P_даалг, МВт", "P_э, МВт", "P_нет, МВт", "Q_т, МВт", "t_гадна, °C", "G_сор, т/ц", "B, т/ц", "Өөрийн хэр., %", "Ашигл. коэф., %"],
    view: { pos: [-0.6, 7.4, 16.4], target: [-0.7, 2.5, -0.6] },
    reset() { st = 0; stT = 0; tm = 0; ts = 100; pd = 0.101; Qf = 0; uB = 0; iB = 0; mu = 0; iMu = 0; Ds = 0; Dx = 0; P = 0; n = 0; lev = 0; Fw = 0; pk = 101; brk = false; mft = ""; fpA = true; fpB = false; cw = true; grid = true; oil = 0; Pr = 0; Pmf = 0; I._mill = 0; tr.clear(); recs = []; R.seed(7007); X.plotClear(); X.result(null); thermo(); dirty = true; },
    onParam(k, v) { thermo(); if (k === "ctl") { X.note({ cc: "Хосолсон: хавхлага P-г, түлш p₀-ийг барина + урьдчилсан дохио", bf: "Зуух даган: турбины хавхлага P-г хурдан барина, даралт хэлбэлзэнэ", tf: "Турбин даган: хавхлага даралтыг барина, P зуухны инерцээр удаан" }[v]); X.step(1); } if (k === "Qset" || k === "tout") X.step(3); dirty = true; },
    onAction(k) { if (k === "seq") next(); else if (k === "flt") fault(); else if (k === "rst") restore(); else if (k === "rec") record(); else if (k === "mft") trip("гараар"); },
    tick(dt) {
      if (!th) thermo(); const h = dt * TSx(); tm += h; stT += h; if (flash > 0) flash -= dt;
      // асаалтын явц
      if (st >= 1) { if (!fpA && X.p.avr && !fpB && (fwT += h) > 3) { fpB = true; X.note("АВР: нөөц тэжээлийн насос ПЭН-Б асав"); } }
      const fwOK = st >= 1 && (fpA || fpB);
      // түлш: хэвийн удирдлага
      const Pset = st === 7 ? +X.p.Pset : st === 6 ? 6 : 0; if (st === 7) Pr += clamp(Pset - Pr, -X.p.ramp / 60 * h, X.p.ramp / 60 * h); else Pr = Pset;
      const ff = (Pr + 0.0 * Qh()) / Pn * 0.95 + Dx / Dn * 0.3, ep = (pN - pd) / pN, eP = (Pr - P) / Pn, ctl = X.p.ctl;
      if (st >= 4 && !mft) {
        if (st < 7) { iB = clamp(iB + ep * h / 60, 0.1, 1.1); uB = clamp(iB + 1.5 * ep, 0.1, 1.1); }
        else if (ctl === "tf") { iB = clamp(iB + eP * h / 90, 0.2, 1.1); uB = clamp(ff * 0.5 + iB + 0.8 * eP, 0.2, 1.1); }
        else { iB = clamp(iB + ep * h / (ctl === "cc" ? 80 : 50), -0.4, 1.1); uB = clamp((ctl === "cc" ? ff : 0.55) + iB + 2.0 * ep, 0.2, 1.1); }
      } else if (mft || st < 3) uB = 0;
      const fuelT = (uB * (I._mill ? 0.75 : 1) + (st === 3 || st === 4 ? oil : 0)) * Dn * (3480 - hfw) / 0.91;
      Qf += (fuelT - Qf) * (1 - Math.exp(-h / 40)); if (st === 4 && oil > 0 && pd > 8) oil = 0;
      // турбины хавхлага
      if (st >= 5 && !mft) {
        if (st === 5) { mu = clamp(mu + h * 0.01, 0, 0.06); }
        else if (st === 6 || !brk) { mu += (0.05 - mu) * 0.1; }
        else if (ctl === "tf") { iMu = clamp(iMu - ep * h / 8, 0, 1.05); mu = clamp(iMu - 3 * ep, 0.02, 1.05); }
        else { iMu = clamp(iMu + eP * h / (ctl === "cc" ? 10 : 6) - (ctl === "cc" ? 0.3 * ep * h / 30 : 0), 0, 1.05); mu = clamp(iMu + 1.2 * eP, 0.02, 1.05); }
      } else mu = 0;
      // зуухны хуримтлал
      const S = sat(pd), Dt = Dn / pN * mu * Math.max(0, pd - 0.1), brou = (!brk && st >= 5 && pd > pN * 1.02 ? Dn * 0.3 * (pd / pN - 1.02) / 0.04 : 0) + (st >= 4 && st <= 6 && !mft ? 0.08 * Dn * Math.min(1, pd / 4) : 0); // БРОУ / асаалтын ус зайлуулах
      Ds = Dt; const dh = Math.max(300, S.hg + 380 - hfw), dts = (0.91 * Qf - (Ds + brou) * dh - 0.004 * 330e3 * (S.t - 20) / 320) / (4.2 * 330e3);
      ts = clamp(S.t + dts * h, 99.6, tsat(pN * 1.08) - TK); pd = Math.max(0.101, psat(ts + TK));
      // сорогч ба дулаан
      const dxT = st >= 7 && brk ? +X.p.Qset * 1000 / (th.he - th.hdr) : 0, dxMax = Math.max(0, Ds * 0.78 - 0.06 * Dn); Dx += (Math.min(dxT, dxMax) - Dx) * (1 - Math.exp(-h / 20));
      if (dxT > dxMax + 1 && st === 7 && (I._qw = (I._qw || 0) + dt) > 8) { I._qw = 0; X.note("Дулааны ачааллыг бүрэн хангахгүй байна: ЦНД-ийн хамгийн бага урсгал — цахилгаан ачааллыг нэмэх эсвэл пиковая зуух", true); }
      // вакуум
      const pkT = st >= 1 && st >= 5 ? (cw ? 4.2 + 3.0 * Math.max(0, Ds * 0.78 - Dx) / Dn + Math.max(0, +X.p.tout) * 0.12 : 25) : st >= 1 ? 6 : 101;
      pk += (pkT - pk) * (1 - Math.exp(-h / (cw ? 15 : 25))); if (st >= 5 && pk > 20 && !mft) trip("вакуум муудсан (p_к > 20 кПа)");
      if (Math.abs(pk - (I._pk || 0)) > 0.3) { I._pk = pk; thermo(); }
      // чадал ба хурд
      const Pm = st >= 5 && !mft ? 0.97 * (Ds * (th.h0 - th.he) + Math.max(0, Ds * 0.78 - Dx) * (th.he - th.hc)) / 1000 : 0;
      Pmf += (Pm - Pmf) * (1 - Math.exp(-h / 2.5)); // уурын эзэлхүүний хоцрогдол (τ ≈ 2.5 с)
      if (brk && grid) { n = 3000; P = Pmf; } else { P = 0; const tgt = st >= 5 && !mft ? (st === 5 ? Math.min(3000, n + 120 * h / 6) : 3000 + (Pm > aux() ? 40 : 0)) : 0; n += (tgt - n) * (1 - Math.exp(-h / (mft ? 60 : 5))); if (st === 5) n = Math.min(3000, n); }
      if (!grid && brk) brk = false;
      // тэжээлийн ус ба түвшин
      Fw = fwOK ? clamp(Ds + brou + 0.01 * Dn + (-lev) * Dn / 400, 0, 1.3 * Dn) : 0; if (st >= 1 && st < 2) Fw = fwOK ? 0.08 * Dn * (lev < 0 ? 1 : 0.2) : 0;
      lev += (Fw - Ds - brou - 0.01 * Dn * (st >= 3 ? 1 : 0)) * h / (600 * 30) * 1000; lev = clamp(lev, -400, 400); if (st === 0) lev = -60;
      if (st >= 3 && !mft) { if (lev < -200) trip("бөмбөрийн түвшин −200 мм (тэжээлийн ус)"); if (lev > 200) trip("бөмбөрийн түвшин +200 мм"); }
      if (mft && n < 1) n = 0;
      // трэнд ба 3D
      if ((trT += h) >= 6) { trT = 0; tr.push(tm / 60, [P, Qh(), pd * 5, Pr]); for (let i = 0; i < 4; i++) X.plotSet(i, tr.get(i)); }
      const fl = clamp(Qf / 330e3, 0, 1.2); flames.forEach((f) => { f.set(fl, "#ffae42"); f.tick(dt); }); BO.winM.opacity = fl * 0.55;
      TB.rotor.rotation.x += dt * n / 3000 * 8; sF.set(Ds > 0.5, 0.3 + Ds / Dn); sF.tick(dt); xF.set(Dx > 0.5, 0.5); xF.tick(dt); hS.set(Dx > 0.5, 0.4); hS.tick(dt); hR.set(Dx > 0.5, 0.4); hR.tick(dt);
      cF.set(uB > 0.01 && !mft, 0.3 + uB * 0.4); cF.tick(dt); smoke.set(Qf > 1000 ? 0.3 + fl * 0.6 : 0); smoke.tick(dt); plume.set(cw && st >= 5 ? 0.3 + Ds / Dn * 0.6 : 0); plume.tick(dt);
      fpm[0].shaft.rotation.x += dt * (fpA && st >= 1 ? 30 : 0); fpm[1].shaft.rotation.x += dt * (fpB ? 30 : 0); brkL.set(true, brk ? "#22c55e" : "#ef4444");
      setL(lbB, st ? `p ${nf(pd, 1)} МПа · D ${nf(Ds * 3.6, 0)} т/ц` : "зогсолт"); setL(lbT, st >= 5 ? `${nf(n, 0)} об/мин · ${nf(P, 1)} МВт` : "");
      if ((I._g = (I._g || 0) + dt) > 0.2) { I._g = 0; bd.scr.set(mimic); }
    },
    read() {
      const net = P - aux();
      return [["Алхам", `${st}/7 · ${SEQ[st]}`], ["Хамгаалалт", mft || "хэвийн"], ["Бөмбөрийн даралт", nf(pd, 2), "МПа"], ["Уурын зарцуулалт", nf(Ds * 3.6, 0), "т/ц"], ["Түвшин", nfs(lev, 0), "мм"],
        ["Түлш B", nf(Qf / Qr * 3.6, 1), "т/ц"], ["Турбины хурд", nf(n, 0), "об/мин"], ["P_э / P_нет", `${nf(P, 1)} / ${nf(net, 1)} МВт`], ["Дулаан Q_т", nf(Qh(), 1), "МВт"], ["Сорогч: G / p", `${nf(Dx * 3.6, 0)} т/ц / ${nf(th.pext * 1000, 0)} кПа`],
        ["Сүлжээний ус", `${nf(th.tsup, 0)} / ${nf(th.tret, 0)} °C`], ["Конденсатор p_к", nf(pk, 1), "кПа"], ["Тэжээлийн насос", `${fpA ? "А" : "—"}${fpB ? " Б" : ""}`], ["Өөрийн хэрэгцээ", nf(aux(), 1), "МВт"]];
    },
    busy: () => st > 0,
    snap: () => ({ st, ts, pd, Qf, uB, iB, mu, iMu, Dx, n, lev, pk, brk, mft, fpA, fpB, cw, grid, Pr, recs }),
    load(s) { if (!s) return; for (const k of ["st", "ts", "pd", "Qf", "uB", "iB", "mu", "iMu", "Dx", "n", "lev", "pk", "Pr"]) if (Number.isFinite(+s[k])) eval0(k, +s[k]); brk = !!s.brk; mft = String(s.mft || ""); fpA = s.fpA !== false; fpB = !!s.fpB; cw = s.cw !== false; grid = s.grid !== false; recs = Array.isArray(s.recs) ? s.recs : []; thermo(); },
  };
  function eval0(k, v) { ({ st: () => (st = clamp(Math.round(v), 0, 7)), ts: () => (ts = v), pd: () => (pd = v), Qf: () => (Qf = v), uB: () => (uB = v), iB: () => (iB = v), mu: () => (mu = v), iMu: () => (iMu = v), Dx: () => (Dx = v), n: () => (n = v), lev: () => (lev = v), pk: () => (pk = v), Pr: () => (Pr = v) })[k](); }
  return I;
};

/* ======================= eff — станцын үр ашиг: heat rate, b_э, CHP хуваарилалт, λ-оновчлол ======================= */
ME.eff = (X) => {
  // түлшний шинж B = a + b·P + c·P² + k_q·Q (т н.т/ц, P — МВт, Q — Гкал/ц)
  const U = [
    { n: "Блок 1 · Т-100/120-130", a: 6.0, b: 0.240, c: 0.00060, mn: 40, mx: 110, qx: 175, col: "#2563eb" },
    { n: "Блок 2 · Т-100/120-130", a: 6.6, b: 0.246, c: 0.00055, mn: 40, mx: 110, qx: 175, col: "#16a34a" },
    { n: "Блок 3 · ПТ-80/100-130", a: 5.2, b: 0.268, c: 0.00085, mn: 30, mx: 90, qx: 120, col: "#f59e0b" },
    { n: "Блок 4 · К-50-90 (хуучин)", a: 4.6, b: 0.330, c: 0.00125, mn: 20, mx: 50, qx: 0, col: "#e11d48" },
  ];
  const KQ = 0.128, QUT = 29.308, R = rng(8080);
  const avail = () => U.map((u, i) => X.p.out !== String(i));
  const Bf = (u, P, Q) => u.a + u.b * P + u.c * P * P + KQ * Q, inc = (u, P) => u.b + 2 * u.c * P;
  // хуваарилалт: prop — хүчин чадалд пропорциональ, eq — тэнцүү өсөлтийн хувь (λ)
  function dispatch(Ptot, how) {
    const av = avail(), on = U.map((u, i) => av[i]), mn = U.reduce((s, u, i) => s + (on[i] ? u.mn : 0), 0), mx = U.reduce((s, u, i) => s + (on[i] ? u.mx : 0), 0), Pt = clamp(Ptot, mn, mx);
    let P;
    if (how === "prop") { P = U.map((u, i) => (on[i] ? u.mn + (u.mx - u.mn) * (Pt - mn) / Math.max(1e-6, mx - mn) : 0)); }
    else { let lo = 0, hi = 1; const at = (l) => U.map((u, i) => (on[i] ? clamp((l - u.b) / (2 * u.c), u.mn, u.mx) : 0));
      for (let k = 0; k < 60; k++) { const m = (lo + hi) / 2, s = at(m).reduce((a, v) => a + v, 0); if (s < Pt) lo = m; else hi = m; } P = at((lo + hi) / 2); }
    return { P, Pt, on, lam: U.reduce((l, u, i) => (on[i] && P[i] > u.mn + 0.1 && P[i] < u.mx - 0.1 ? Math.max(l, inc(u, P[i])) : l), 0), ok: Ptot >= mn && Ptot <= mx, mn, mx };
  }
  function station(how = X.p.disp) {
    const D = dispatch(+X.p.Ptot, how), Qt = +X.p.Qh, qcap = U.map((u, i) => (D.on[i] ? u.qx : 0)), qs = qcap.reduce((a, v) => a + v, 0), Qi = qcap.map((q) => (qs > 0 ? Math.min(q, Qt * q / qs) : 0)), Qd = Qi.reduce((a, v) => a + v, 0);
    const Bi = U.map((u, i) => (D.on[i] ? Bf(u, D.P[i], Qi[i]) : 0)), B = Bi.reduce((a, v) => a + v, 0), P = D.Pt, aux = +X.p.aux / 100, Pn = P * (1 - aux), QMW = Qd / 0.86;
    const to = +X.p.tout, tsup = clamp(70 + 80 * (18 - to) / 43, 70, 130), tret = 40 + (tsup - 70) * 0.35, Tm = (tsup - tret) / Math.log((tsup + TK) / (tret + TK)), Ex = QMW * (1 - (to + TK) / Tm);
    const BtPh = Qd * 1000 / (0.90 * 0.98 * 7000), BtEx = B * Ex / (P + Ex), Bt = X.p.alloc === "ex" ? BtEx : BtPh, Be = B - Bt;
    const bE = Be * 1e6 / (Pn * 1000), bEg = Be * 1e6 / (P * 1000), bT = Bt * 1000 / Math.max(Qd, 1e-6);
    return { D, Qi, Qd, Bi, B, P, Pn, aux, QMW, Ex, Tm, tsup, tret, BtPh, BtEx, Bt, Be, bE, bEg, bT, HRg: Be * QUT / P * 1000, HRn: Be * QUT / Pn * 1000, etaTot: (Pn + QMW) / (B * QUT / 3.6) * 100, short: Qt - Qd };
  }
  let S = null, view = "sankey", test = null, recs = [], dirty = true, tq = 0;

  /* ---- 3D: станцын тойм ба диспетчерийн самбар ---- */
  const blocks = U.map((u, i) => {
    const g = new T.Group(); X.add(g, -6.6 + i * 2.35, 0, -0.9);
    const bh = i === 3 ? 2.6 : 3.4, bo = X.box(1.0, bh, 0.9, i === 3 ? "#8d877f" : "#8b95a1", { r: 0.7 }); g.add(bo);
    for (let k = 0; k < 3; k++) { const w = X.box(0.7, 0.12, 0.02, "#1e293b"); w.position.set(0, bh * (0.35 + k * 0.2), 0.46); g.add(w); }
    const tb = X.cyl(0.28, 0.36, 1.3, X.mat("#7c8b99", { m: 0.5, r: 0.4 }), { seg: 18 }); tb.rotation.z = Math.PI / 2; tb.position.set(0.15, 0.55, 1.0); g.add(tb);
    const ch = stackM(X, bh + 1.6, 0.16); ch.position.set(-0.35, 0, -0.65); g.add(ch);
    const barM = own(X, u.col, { e: u.col, ei: 0.6, r: 0.4 }), bar = X.box(0.22, 1, 0.22, barM); bar.position.set(0.62, 0, 0.5); g.add(bar);
    const t = X.text(`Б${i + 1}`, { w: 0.5, size: 60, color: "#fff", bg: u.col }); t.position.set(0, bh + 0.3, 0.46); g.add(t);
    const sm = puffs(X, { x: -6.6 + i * 2.35 - 0.35, y: bh + 1.7, z: -1.55, n: 12, c: "#d1d5db", op: 0.3, rise: 1.6, drift: 0.8, s0: 0.1, s1: 0.4, seed: 11 + i });
    const lb = X.label("", [-6.6 + i * 2.35, bh + 1.0, -0.4]); X.tag(g, `${u.n}: P = ${u.mn}–${u.mx} МВт${u.qx ? `, Q ≤ ${u.qx} Гкал/ц` : ""}`);
    return { g, bar, barM, sm, lb, tb };
  });
  const desk = X.rbox(2.4, 0.8, 0.9, 0.06, "#334155"); X.add(desk, -6.3, 0, 2.4, 0.45); X.tag(desk, "Диспетчерийн пульт");
  const mon = X.monitor({ w: 1.8, h: 1.0 }); X.add(mon.g, -6.3, 0.8, 2.4, 0.45);
  const bd = board(X, 5.0, 3.0, { px: 1200, y: 0.7, bg: "#ffffff" }); X.add(bd.g, 3.7, 0, -0.6, -0.45); X.tag(bd.g, "Станцын энергийн урсгал (Санки) / ачааллын хуваарилалт");
  shadow(X.g);

  function sankey(c, W, H, s) {
    txt(c, `Энергийн урсгал (Санки) · B = ${nf(s.B, 1)} т н.т/ц = ${nf(s.B * QUT / 3.6, 0)} МВт`, 16, 30, { f: F(26, 800) });
    const tot = s.B * QUT / 3.6, k = (H - 140) / tot, x0 = 40, x1 = 380, x2 = 760, y0 = 70, boilerLoss = tot * 0.09, steam = tot - boilerLoss, cond = Math.max(0, steam - s.P - s.QMW - 0.02 * tot), mech = steam - s.P - s.QMW - cond;
    const band = (xa, ya, xb, yb, v, col) => { const h = v * k; c.fillStyle = col; c.beginPath(); c.moveTo(xa, ya); c.bezierCurveTo((xa + xb) / 2, ya, (xa + xb) / 2, yb, xb, yb); c.lineTo(xb, yb + h); c.bezierCurveTo((xa + xb) / 2, yb + h, (xa + xb) / 2, ya + h, xa, ya + h); c.closePath(); c.fill(); return h; };
    c.fillStyle = "#57534e"; c.fillRect(x0 - 20, y0, 20, tot * k); txt(c, "Түлш 100 %", x0 - 16, y0 - 14, { f: F(20, 800) });
    let y = y0, yb = y0; const out = [["Цахилгаан (нет)", s.Pn, "#16a34a"], ["Өөрийн хэрэгцээ", s.P - s.Pn, "#86efac"], ["Дулаан (сүлжээ)", s.QMW, "#ea580c"], ["Конденсатор", cond, "#60a5fa"], ["Зуух, бусад", boilerLoss + Math.max(0, mech), "#94a3b8"]];
    let yy = y0 - 6; for (const [nm, v, col] of out) { const h = band(x0, y, x2, yy, v, col + "cc"); txt(c, `${nm}: ${nf(v, 0)} МВт (${nf(v / tot * 100, 1)} %)`, x2 + 12, yy + h / 2, { f: F(22, 700), c: "#0f172a" }); y += h; yy += h + 14; }
    txt(c, `Нийт ашиглалт η = (P_нет + Q)/B·Q = ${nf(s.etaTot, 1)} %`, 16, H - 24, { f: F(22, 800), c: "#16a34a" });
  }
  function bars(c, W, H, s) {
    txt(c, `Ачааллын хуваарилалт (${X.p.disp === "eq" ? "λ — тэнцүү өсөлтийн хувь" : "хүчин чадалд пропорциональ"})`, 16, 30, { f: F(26, 800) });
    const S2 = U.map((u, i) => { const pts = []; for (let p = u.mn; p <= u.mx; p += 2) pts.push([p, inc(u, p) * 1000]); return { pts, c: u.col, w: 4 }; });
    const dots = U.map((u, i) => ({ pts: s.D.on[i] ? [[s.D.P[i], inc(u, s.D.P[i]) * 1000]] : [], c: u.col, dots: 9, line: false }));
    gplot(c, 6, 46, W * 0.6, H - 52, S2.concat(dots), { fs: 20, xr: [20, 112], yr: [250, 480], xl: "P, МВт", yl: "dB/dP, г н.т/кВт·ц", lines: s.D.lam ? [{ y: s.D.lam * 1000, n: `λ = ${nf(s.D.lam * 1000, 0)}`, c: "#7c3aed" }] : [] });
    const x0 = W * 0.63; let y = 80;
    U.forEach((u, i) => { txt(c, `Б${i + 1}`, x0, y, { f: F(24, 800), c: u.col }); txt(c, s.D.on[i] ? `${nf(s.D.P[i], 1)} МВт · ${nf(s.Qi[i], 0)} Гкал/ц · ${nf(s.Bi[i], 1)} т/ц` : "засварт", W - 14, y, { f: FM(21), a: "right" }); y += 40; });
    const alt = station(X.p.disp === "eq" ? "prop" : "eq"); y += 10;
    txt(c, `ΣB = ${nf(s.B, 2)} т н.т/ц; өөр аргаар ${nf(alt.B, 2)} → Δ = ${nfs(s.B - alt.B, 2)} т/ц`, x0, y, { f: F(21, 700), c: s.B <= alt.B ? "#16a34a" : "#dc2626" }); y += 36;
    txt(c, `Жилд (6500 ц): ${nfs((s.B - alt.B) * 6500, 0)} т н.т`, x0, y, { f: F(21, 700), c: "#475569" });
  }
  function draw() { const c = bd.scr.ctx, W = bd.scr.W, H = bd.scr.H; c.fillStyle = "#fff"; c.fillRect(0, 0, W, H); if (view === "sankey") sankey(c, W, H, S); else bars(c, W, H, S); }
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H, s = S; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    txt(c, "Станцын үзүүлэлт (цагийн)", 30, 50, { f: F(44, 800), c: "#e2e8f0" });
    const L = [["P брутто / нет", `${nf(s.P, 1)} / ${nf(s.Pn, 1)} МВт`], ["Q дулаан", `${nf(s.Qd, 0)} Гкал/ц`], ["B (нөхц. түлш)", `${nf(s.B, 2)} т/ц`], ["b_э (нет)", `${nf(s.bE, 0)} г/кВт·ц`], ["b_т", `${nf(s.bT, 1)} кг/Гкал`], ["HR нет", `${nf(s.HRn, 0)} кЖ/кВт·ц`]];
    L.forEach(([a, v], i) => { txt(c, a, 30, 120 + i * 72, { f: F(38, 600), c: "#94a3b8" }); txt(c, v, W - 30, 120 + i * 72, { f: FM(40), a: "right", c: "#fde047" }); }); mon.refresh();
  }
  function calc() { S = station(); dirty = true; }
  function plotInc() {
    X.chartCfg({ x: "P, МВт", y: "dB/dP, г н.т/кВт·ц", type: "line", series: U.map((u) => ({ n: u.n.split(" · ")[0], c: u.col })).concat([{ n: "ажлын цэг", c: "#0f172a", type: "scatter" }]), xr: [20, 112], yr: [250, 480], lines: S.D.lam ? [{ y: S.D.lam * 1000, n: "λ", c: "#7c3aed" }] : [] });
    U.forEach((u, i) => { const pts = []; for (let p = u.mn; p <= u.mx; p += 2) pts.push([p, inc(u, p) * 1000]); X.plotSet(i, pts); });
    X.plotSet(4, U.map((u, i) => (S.D.on[i] ? [S.D.P[i], inc(u, S.D.P[i]) * 1000] : null)).filter(Boolean));
  }
  function plotPart() {
    X.chartCfg({ x: "P, МВт", y: "b_э = B/P, г н.т/кВт·ц (Q = 0)", type: "line", series: U.map((u) => ({ n: u.n.split(" · ")[0], c: u.col })).concat([{ n: "туршилт", c: "#0f172a", type: "scatter" }]), xr: [20, 112], yr: [300, 620], lines: [] });
    U.forEach((u, i) => { const pts = []; for (let p = u.mn; p <= u.mx; p += 2) pts.push([p, Bf(u, p, 0) / p * 1000]); X.plotSet(i, pts); });
    X.plotSet(4, test ? test.pts.map(([p, b]) => [p, b / p * 1000]) : []); X.step(3);
  }
  function record() {
    const s = S; recs.push(1);
    X.row([X.p.disp === "eq" ? "λ" : "проп.", nf(s.P, 0), nf(s.Qd, 0), nf(s.B, 2), nf(s.bEg, 0), nf(s.bE, 0), nf(s.bT, 1), nf(s.HRn, 0), nf(s.etaTot, 1), X.p.alloc === "ex" ? "эксерги" : "физик"]);
    X.step(0); X.step(1); if (recs.length > 2) X.step(5);
    X.result(`<b>Цахилгааны түлш:</b> B<sub>э</sub> = B − B<sub>т</sub> = ${nf(s.B, 2)} − ${nf(s.Bt, 2)} = ${nf(s.Be, 2)} т н.т/ц → b<sub>э</sub><sup>бр</sup> = ${nf(s.bEg, 0)}, b<sub>э</sub><sup>нет</sup> = <b>${nf(s.bE, 0)} г н.т/(кВт·ц)</b> (өөрийн хэрэгцээ ${nf(s.aux * 100, 1)} %); heat rate нет = ${nf(s.HRn, 0)} кЖ/кВт·ц (η<sub>э</sub> = ${nf(3600 / s.HRn * 100, 1)} %).<br>` +
      `<b>Дулааны түлш:</b> физик арга B<sub>т</sub> = Q/(η<sub>з</sub>η<sub>тп</sub>·7) = ${nf(s.BtPh, 2)} т/ц (${nf(s.BtPh * 1000 / Math.max(1, s.Qd), 1)} кг/Гкал) — CHP-ийн бүх хэмнэлт цахилгаанд; эксергийн арга B<sub>т</sub> = B·E<sub>Q</sub>/(P + E<sub>Q</sub>), E<sub>Q</sub> = Q(1 − T₀/T̄) = ${nf(s.Ex, 1)} МВт (T̄ = ${nf(s.Tm - TK, 0)} °C) → ${nf(s.BtEx, 2)} т/ц (${nf(s.BtEx * 1000 / Math.max(1, s.Qd), 1)} кг/Гкал). ` +
      `${s.short > 1 ? `<br>Анхаар: ${nf(s.short, 0)} Гкал/ц дулаан дутна — оргил зуух хэрэгтэй.` : ""}`);
  }
  function runTest() {
    const k = +X.p.unit, u = U[k], pts = []; R.seed(8080 + k * 13);
    for (let i = 0; i < 8; i++) { const p = u.mn + (u.mx - u.mn) * i / 7; pts.push([p, Bf(u, p, 0) * (1 + R.g() * 0.006)]); }
    // хамгийн бага квадратын арга (квадрат олон гишүүнт)
    let s = Array(5).fill(0), t = Array(3).fill(0); for (const [x, y] of pts) { for (let j = 0; j < 5; j++) s[j] += x ** j; for (let j = 0; j < 3; j++) t[j] += y * x ** j; }
    const M = [[s[0], s[1], s[2]], [s[1], s[2], s[3]], [s[2], s[3], s[4]]], det = (m) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
    const d = det(M), co = [0, 1, 2].map((j) => det(M.map((r, i) => r.map((v, c) => (c === j ? t[i] : v)))) / d);
    test = { k, pts, co }; pts.forEach(([p, b]) => X.row([`туршилт Б${k + 1}`, nf(p, 1), "0", nf(b, 2), nf(b / p * 1000, 0), "—", "—", nf(b * QUT / p * 1000, 0), "—", "—"]));
    X.note(`Б${k + 1}: B = ${nf(co[0], 2)} + ${nf(co[1], 4)}·P + ${nf(co[2], 6)}·P² (паспорт: ${u.a} + ${u.b}·P + ${u.c}·P²)`); X.step(2); plotPart();
    X.result(`<b>Блок ${k + 1}-ийн туршилт</b> (8 горим, Q = 0): хамгийн бага квадратын аргаар B(P) = ${nf(co[0], 3)} + ${nf(co[1], 4)}·P + ${nf(co[2], 6)}·P² т н.т/ц. Өсөлтийн хувь dB/dP = ${nf(co[1], 4)} + ${nf(2 * co[2], 6)}·P; хувийн зарцуулалт b = B/P хамгийн бага нь P = √(a/c) = ${nf(Math.sqrt(Math.max(0, co[0] / Math.max(co[2], 1e-9))), 0)} МВт-д (хязгаар ${u.mx} МВт). Хэсэгчилсэн ачаалалд b огцом өсдөг нь сул явалтын зарцуулалт (a)-аас.`);
  }

  const I = {
    title: "Станцын эрчим хүчний үр ашиг: heat rate, нөхцөлт түлшний хувийн зарцуулалт, CHP түлш хуваарилалт, блокуудын оновчтой ачаалал",
    goal: "Дөрвөн блоктой ДЦС-ын (Т-100 ×2, ПТ-80, К-50) <b>брутто ба нетто heat rate</b>, <b>нөхцөлт түлшний хувийн зарцуулалт</b> b<sub>э</sub> (г н.т/кВт·ц), b<sub>т</sub> (кг н.т/Гкал)-ыг тооцоолох; хосолсон үйлдвэрлэлийн түлшийг цахилгаан ба дулаанд <b>физик ба эксергийн аргаар</b> хуваарилж харьцуулах; <b>өөрийн хэрэгцээ</b>-ний нөлөө, блокийн <b>хэсэгчилсэн ачааллын муруй</b>-г туршилтаар (B–P) тодорхойлох; станцын ачааллыг блокуудын хооронд <b>тэнцүү өсөлтийн хувийн (λ) зарчмаар</b> оновчтой хуваарилж түлшний хэмнэлтийг үнэлэх.",
    kit: ["Станцын 4 блокийн загвар, диспетчерийн пульт", "Блок тус бүрийн түлшний шинж B(P, Q)", "Цахилгаан ба дулааны тоолуур, нүүрсний жин", "Санки диаграм, тооцооны програм"],
    theory: "<p><b>Нөхцөлт түлш:</b> 1 кг н.т = 29.308 МЖ (7000 ккал). <b>Heat rate</b> HR = B·Q<sub>н.т</sub>/P (кЖ/кВт·ц); нетто — P<sub>нет</sub> = P(1 − э<sub>өх</sub>)-ээр. b<sub>э</sub> = B<sub>э</sub>/P<sub>нет</sub> = 123/η<sub>э</sub> г/кВт·ц.</p>" +
      "<p><b>CHP-ийн түлш хуваарилалт:</b> <i>физик (дулааны) арга</i> — B<sub>т</sub> = Q/(η<sub>з</sub>·η<sub>тп</sub>·Q<sub>н.т</sub>), хосолсон үйлдвэрлэлийн бүх хэмнэлт цахилгаанд; <i>эксергийн арга</i> — B<sub>т</sub> = B·E<sub>Q</sub>/(P + E<sub>Q</sub>), E<sub>Q</sub> = Q(1 − T₀/T̄), T̄ = (t<sub>ш</sub> − t<sub>б</sub>)/ln(T<sub>ш</sub>/T<sub>б</sub>) — дулааны «чанар»-ыг тооцно (бага температурын дулаан хямд).</p>" +
      "<p><b>Оновчтой хуваарилалт:</b> ΣB<sub>i</sub>(P<sub>i</sub>) → min, ΣP<sub>i</sub> = P → Лагранжийн нөхцөл dB<sub>i</sub>/dP<sub>i</sub> = λ (хязгаараас бусад блокт). Квадрат шинжид P<sub>i</sub> = (λ − b<sub>i</sub>)/(2c<sub>i</sub>). Хувийн зарцуулалт b = B/P нь a/P + b + cP — хамгийн бага нь P = √(a/c).</p>",
    safety: "Тооцооны лаборатори. Бодит диспетчерийн шийдвэрт сүлжээний тогтворжилт, нөөц, блокийн техникийн хязгаар (P_min, хурдны хязгаар), дулааны графикийг заавал тооцно.",
    steps: ["Станцын ачаалал ба дулааны ачааллыг тохируулж үзүүлэлтийг бүртгэнэ", "Физик ба эксергийн аргаар b_э, b_т-г харьцуулна", "Нэг блокийн B–P туршилт хийж квадрат шинжийг тааруулна", "Хэсэгчилсэн ачааллын муруйгаар b(P)-ийн хамаарлыг шинжилнэ", "Пропорциональ ба λ хуваарилалтыг харьцуулж хэмнэлтийг тооцно", "Өөрийн хэрэгцээ, гадна температур, блок засварт гарсны нөлөөг үнэлнэ"],
    params: [
      { k: "Ptot", n: "Станцын цахилгаан ачаалал", u: "МВт", min: 110, max: 360, step: 1, v: 250 },
      { k: "Qh", n: "Дулааны ачаалал", u: "Гкал/ц", min: 0, max: 470, step: 5, v: 300 },
      { k: "tout", n: "Гадна агаарын температур", u: "°C", min: -35, max: 10, step: 1, v: -15 },
      { k: "aux", n: "Өөрийн хэрэгцээ", u: "%", min: 5, max: 14, step: 0.1, v: 8.5 },
      { k: "disp", n: "Хуваарилалтын арга", opts: [["prop", "Хүчин чадалд пропорциональ"], ["eq", "Тэнцүү өсөлтийн хувь (λ)"]], v: "prop" },
      { k: "alloc", n: "CHP түлш хуваарилах арга", opts: [["ph", "Физик (дулааны) арга"], ["ex", "Эксергийн арга"]], v: "ph" },
      { k: "out", n: "Засварт байгаа блок", opts: [["-1", "Бүгд ажиллана"], ["0", "Блок 1"], ["1", "Блок 2"], ["2", "Блок 3"], ["3", "Блок 4"]], v: "-1" },
      { k: "unit", n: "Туршилтын блок", opts: U.map((u, i) => [String(i), u.n]), v: "0" },
    ],
    actions: [{ k: "rec", n: "Горим бүртгэх", icon: "rec", pri: true }, { k: "opt", n: "λ-аар оновчлох", icon: "check" }, { k: "test", n: "Блокийн B–P туршилт", icon: "timer" }, { k: "part", n: "Хэсэгчилсэн ачааллын муруй", icon: "board" }, { k: "view", n: "Санки ↔ хуваарилалт", icon: "eye" }],
    chart: { x: "P, МВт", y: "dB/dP, г н.т/кВт·ц", type: "line", series: [{ n: "Б1" }, { n: "Б2" }, { n: "Б3" }, { n: "Б4" }, { n: "ажлын цэг", type: "scatter" }] },
    cols: ["Арга", "P, МВт", "Q, Гкал/ц", "B, т н.т/ц", "b_э бр, г/кВт·ц", "b_э нет, г/кВт·ц", "b_т, кг/Гкал", "HR нет, кЖ/кВт·ц", "η нийт, %", "Хуваарилалт"],
    view: { pos: [0.0, 6.2, 14.0], target: [-0.6, 1.8, -0.4] },
    reset() { recs = []; test = null; view = "sankey"; X.plotClear(); X.result(null); calc(); plotInc(); },
    onParam(k, v) {
      calc(); if (!S.D.ok && k !== "unit") X.note(`Ачаалал ажиллаж буй блокуудын мужаас гарав (${S.D.mn}–${S.D.mx} МВт)`, true);
      if (k === "alloc") X.step(1); if (k === "out" || k === "aux" || k === "tout") X.step(5); if (k === "disp") { X.step(4); view = "bars"; }
      if (k !== "unit") plotInc();
    },
    onAction(k) {
      if (k === "rec") record();
      else if (k === "opt") { const a = station("prop"); X.setParam("disp", "eq"); calc(); view = "bars"; plotInc(); X.step(4); X.note(`λ = ${nf(S.D.lam * 1000, 0)} г/кВт·ц: түлш ${nf(a.B - S.B, 2)} т н.т/ц хэмнэв (жилд ≈ ${nf((a.B - S.B) * 6500, 0)} т)`); }
      else if (k === "test") runTest(); else if (k === "part") plotPart(); else if (k === "view") { view = view === "sankey" ? "bars" : "sankey"; dirty = true; }
    },
    tick(dt) {
      if (!S) calc(); tq += dt; const s = S;
      blocks.forEach((b, i) => { const u = U[i], on = s.D.on[i], f = on ? s.D.P[i] / 110 : 0; b.bar.scale.y = Math.max(0.02, f * 3.2); b.barM.emissiveIntensity = on ? 0.3 + 0.9 * f : 0; b.sm.set(on ? 0.3 + f : 0); b.sm.tick(dt); b.tb.rotation.x += dt * (on ? 6 : 0);
        setL(b.lb, on ? `${nf(s.D.P[i], 0)} МВт` : "засвар"); });
      if (dirty && (I._g = (I._g || 0) + dt) > 0.25) { I._g = 0; dirty = false; bd.scr.set(draw); drawMon(); }
    },
    read() {
      const s = S; if (!s) return [];
      return [["P брутто / нет", `${nf(s.P, 1)} / ${nf(s.Pn, 1)} МВт`], ["Дулаан Q", `${nf(s.Qd, 0)} Гкал/ц (${nf(s.QMW, 0)} МВт)`], ["Түлш B", nf(s.B, 2), "т н.т/ц"], ["B_т физик / эксерги", `${nf(s.BtPh, 2)} / ${nf(s.BtEx, 2)} т/ц`],
        ["b_э брутто / нет", `${nf(s.bEg, 0)} / ${nf(s.bE, 0)} г/кВт·ц`], ["b_т", nf(s.bT, 1), "кг н.т/Гкал"], ["Heat rate бр / нет", `${nf(s.HRg, 0)} / ${nf(s.HRn, 0)} кЖ/кВт·ц`], ["Нийт ашиглалт", nf(s.etaTot, 1), "%"],
        ["Сүлжээний ус t_ш / t_б", `${nf(s.tsup, 0)} / ${nf(s.tret, 0)} °C`], ["Дулааны эксерги E_Q", nf(s.Ex, 1), "МВт"], ["λ (өсөлтийн хувь)", s.D.lam ? nf(s.D.lam * 1000, 0) : "—", "г/кВт·ц"], ["Блокууд P", s.D.P.map((p) => nf(p, 0)).join(" / ") + " МВт"]];
    },
    snap: () => ({ view, test: test ? { k: test.k } : null }),
    load(st) { if (!st) return; view = st.view === "bars" ? "bars" : "sankey"; calc(); plotInc(); },
  };
  return I;
};

L.sim("tpp", (X, mode, sub) => (ME[mode] || ME.boiler)(X, sub));
})();
