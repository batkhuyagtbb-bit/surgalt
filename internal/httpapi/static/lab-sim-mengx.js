/* surgalt.mn — лабораторийн хөдөлгүүр «mengx»: механик инженерчлэлийн 2-р багц (их сургуулийн хийн динамик, машины эд ангийн бат бэх,
   металл зүсэлтийн онол, машины оношилгооны хөтөлбөр; ангилал mecheng).
   nozzle — шахагдах урсгал: Лавалийн хошуу, A/A*–M-ийн Ньютоны тоон шийд, изоэнтроп p/p₀, T/T₀, бөглөрсөн ṁ_max = A*·p₀/√T₀·√(γ/R)·(2/(γ+1))^…,
            хэвийн цохилтын харьцаа (M₂, p₂/p₁, p₀₂/p₀₁), арын даралтын 5 горим, цохилтын байрлалыг хуваах аргаар; Махын талбар (ShaderMaterial)
   fem    — машины эд ангийн хүчдэлийн төвлөрөл: тэнхлэг тэгш хэмт (шатлалт гол) ба хавтгай хүчдэлийн (тээглүүрт чих, шатлалт кронштейн)
            CST/Q4, блок-торон үүсгэгч + орон нутгийн нягтруулалт, CSR + Якоби-CG (tick-д хуваасан), фон Мизес, K_t ↔ Петерсон,
            Ричардсон/GCI нийлэлт, K_f = 1 + q(K_t − 1) (Петерсоны q), Марины коэффициент, Гудманы нөөц
   cut    — ортогональ зүсэлт: r = t/t_c, φ, γ_s, Мерчантын тойрог (F_c, F_t → F, N, F_s, N_s, μ), хувийн энерги (шилжилт + үрэлт + ирмэг),
            Бутройдын зүсэлтийн температур, VB(t) гурван үе (ISO 3685, VB = 0.3 мм), Тейлор V·Tⁿ = C-г log–log тохируулгаар
   align  — тэнхлэг тааруулалт: урвуу индикатор (9–12–3, хүчинтэй байдлын дүрэм, баглааны унжилт) ба лазер, сул хөл, жийрэг/хажуугийн засвар;
            дулааны өсөлт ΔH = α·H·ΔT, хүйтэн зорилт (cold offset), дулааны тэнцвэр (≤ 2 K/ц) ба халуун шалгалт; ИК термограм (160×96 талбар,
            iron палитр, Sp1–Sp6), муфтын халалт ∝ e², холхивчийн ачаалал F = k·e ба L10 = (C/P)³
   Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм; загвар нь SI ба мэргэжлийн нэгжээр (мм, Н, МПа, кПа, г/с, Гц).
   Кадр бүрд геометр, материал, массив үүсгэхгүй; канвасыг зөвхөн өөрчлөгдсөн үед (≤ 10 Гц) зурна; санамсаргүй тоо — seed-тэй mulberry32.
   Норматив биш тоонууд (материалын тогтмол, Тейлорын C, n, хүлцлийн хүснэгт, холхивчийн хэмжээ г.м.) — сургалтын утга. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180, R2D = 180 / Math.PI;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const num = (v, d = 0, a = -1e9, b = 1e9) => clamp(fin(+v, d), a, b);
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : a >= 1 ? 2 : 3)); };
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const LOW = () => innerWidth < 760 || (navigator.deviceMemory || 8) < 4;
// хамтрагчаас ирсэн түлхүүрийг энгийн объектын өөрийн талбараар шүүнэ ("constructor" г.м. давахгүй)
const okey = (o, v, d) => typeof v === "string" && Object.hasOwn(o, v) ? v : d;
const tbl = (head, rows) => `<table style="width:100%;border-collapse:collapse;font-size:12px;table-layout:fixed;word-break:break-word;margin:6px 0"><tr>${head.map((h) => `<th style="text-align:left;border-bottom:1px solid #a7f3d0;padding:2px 3px">${h}</th>`).join("")}</tr>${rows.map((r) => `<tr>${r.map((c) => `<td style="padding:2px 3px;border-bottom:1px solid #d1fae5">${c}</td>`).join("")}</tr>`).join("")}</table>`;
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0, flatShading: !!o.flat });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; return m;
};
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
function shadow(g) { g.traverse((m) => { if (m.isMesh && !m.material.transparent && !m.isInstancedMesh && !m.material.isShaderMaterial) { m.castShadow = true; m.receiveShadow = true; } }); return g; }
// kill(obj) — объектыг үзэгдлээс авч геометр, өөрийн материалыг чөлөөлнө (хуваалцсан материалыг userData.keep/shared-ээр хамгаална)
function kill(g) { if (!g) return; g.traverse((m) => { m.geometry?.dispose?.(); for (const mm of [].concat(m.material || [])) { if (!mm || mm.userData?.shared || mm.userData?.keep) continue; mm.map?.dispose?.(); mm.dispose?.(); } }); g.parent?.remove(g); }
const keep = (m) => { m.userData.keep = true; return m; };
// seed-тэй санамсаргүй тоо (mulberry32) — хамтрагчид ижил өгөгдөл харна; .g() — стандарт хэвийн тархалт
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  return f;
}
const newSeed = () => (Math.random() * 2 ** 31) >>> 0;
// heatS(t) — хөх → ногоон → шар → улаан өнгөний шкал (sRGB 0…1)
function heatS(t, o) { t = clamp(fin(t), 0, 1); o[0] = clamp(1.6 - Math.abs(4.2 * t - 3.3), 0, 1); o[1] = clamp(1.6 - Math.abs(4.2 * t - 2.1), 0, 1); o[2] = clamp(1.6 - Math.abs(4.2 * t - 0.9), 0, 1); return o; }
const heatCss = (t) => { const o = heatS(t, [0, 0, 0]); return `rgb(${Math.round(o[0] * 255)},${Math.round(o[1] * 255)},${Math.round(o[2] * 255)})`; };
// хамтрагчийн бүртгэлийг шүүх: зөвхөн заасан тоон талбар (clamp) + key мөр
function cleanRecs(a, spec, max = 60) {
  if (!Array.isArray(a)) return [];
  return a.slice(-max).filter((q) => q && typeof q === "object").map((q) => { const o = { key: String(q.key ?? "").slice(0, 120) }; for (const [k, lo, hi] of spec) o[k] = num(q[k], 0, lo, hi); return o; });
}

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const FM = (px, w = 700) => `${w} ${px}px ui-monospace, Menlo, Consolas, monospace`;
// канвас текст: ирмэгээс (эсвэл o.mw-ээс) хэтрэх бол measureText-ээр шахна — давхцал, тасралтгүй
function txt(c, s, x, y, o = {}) {
  c.font = o.f || F(18); const a = o.a || "left"; c.textAlign = a; c.textBaseline = o.b || "middle"; s = String(s);
  const W = c.canvas.width, edge = Math.max(8, a === "left" ? W - x - 3 : a === "right" ? x - 3 : 2 * Math.min(x, W - x) - 6), mw = Math.min(edge, o.mw || Infinity);
  const fit = c.measureText(s).width > mw;
  if (o.halo) { c.strokeStyle = o.halo; c.lineWidth = o.hw || 4; c.lineJoin = "round"; fit ? c.strokeText(s, x, y, mw) : c.strokeText(s, x, y); }
  c.fillStyle = o.c || "#0f172a"; fit ? c.fillText(s, x, y, mw) : c.fillText(s, x, y);
}
function ticks(a, b, n = 5) { if (!(b > a)) return [a]; const st0 = (b - a) / n, mag = 10 ** Math.floor(Math.log10(st0)), r = st0 / mag, st = (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag, out = []; for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + st * 1e-6 && out.length < 40; v += st) out.push(+v.toPrecision(10)); return out; }
const decLbl = (e) => e >= 0 && e <= 5 ? String(10 ** e) : e < 0 && e >= -3 ? String(+(10 ** e).toPrecision(1)) : "1e" + e;
// gplot(ctx, x, y, w, h, [{pts, c, w, dash, dots, line}], {xr, yr, xl, yl, lines, fs, lx, ly}) — канвас дээрх жижиг график (lx/ly — log10 тэнхлэг)
function gplot(c, x, y, w, h, S, o = {}) {
  const fs = o.fs || 16, l = o.l ?? fs * 3.4, b = o.b ?? fs * 2.6, t = o.t ?? 10, r = o.r ?? 14, pw = w - l - r, ph = h - t - b, fg = o.fg || "#475569";
  const tx = o.lx ? (v) => Math.log10(Math.max(v, 1e-12)) : (v) => v, ty = o.ly ? (v) => Math.log10(Math.max(v, 1e-12)) : (v) => v;
  let xa = Infinity, xb = -Infinity, ya = Infinity, yb = -Infinity;
  for (const s of S) for (const p of s.pts) { const u = tx(p[0]), v = ty(p[1]); if (!Number.isFinite(u) || !Number.isFinite(v)) continue; xa = Math.min(xa, u); xb = Math.max(xb, u); ya = Math.min(ya, v); yb = Math.max(yb, v); }
  if (o.xr) { xa = tx(o.xr[0]); xb = tx(o.xr[1]); } if (o.yr) { ya = ty(o.yr[0]); yb = ty(o.yr[1]); } else if (Number.isFinite(ya)) { const pd = (yb - ya) * 0.08 || 1; ya -= pd; yb += pd; }
  if (!Number.isFinite(xa) || !(xb > xa)) { xa = Number.isFinite(xa) ? xa : 0; xb = xa + 1; }
  if (!Number.isFinite(ya) || !(yb > ya)) { ya = Number.isFinite(ya) ? ya - 1 : 0; yb = ya + 2; }
  const X0 = x + l, Y0 = y + t, sx = (v) => X0 + (tx(v) - xa) / (xb - xa) * pw, sy = (v) => Y0 + ph - (ty(v) - ya) / (yb - ya) * ph;
  const sxr = (u) => X0 + (u - xa) / (xb - xa) * pw, syr = (u) => Y0 + ph - (u - ya) / (yb - ya) * ph;
  c.save(); c.fillStyle = o.bg || "#ffffff"; c.fillRect(X0, Y0, pw, ph); c.lineWidth = 1; c.strokeStyle = o.grid || "#e2e8f0"; c.font = F(fs, 600);
  c.textAlign = "right"; c.textBaseline = "middle";
  const yt = o.ly ? Array.from({ length: Math.max(0, Math.floor(yb) - Math.ceil(ya) + 1) }, (_, i) => Math.ceil(ya) + i) : ticks(ya, yb, o.ny || 4);
  for (const v of yt) { const yy = syr(v); c.beginPath(); c.moveTo(X0, yy); c.lineTo(X0 + pw, yy); c.stroke(); c.fillStyle = fg; c.fillText(o.ly ? decLbl(v) : String(v), X0 - 6, yy); }
  c.textAlign = "center"; c.textBaseline = "top";
  const xt = o.lx ? Array.from({ length: Math.max(0, Math.floor(xb) - Math.ceil(xa) + 1) }, (_, i) => Math.ceil(xa) + i) : ticks(xa, xb, o.nx || 5);
  for (const v of xt) { const xx = sxr(v); c.beginPath(); c.moveTo(xx, Y0); c.lineTo(xx, Y0 + ph); c.stroke(); c.fillStyle = fg; c.fillText(o.lx ? decLbl(v) : String(v), xx, Y0 + ph + 4); }
  c.strokeStyle = "#94a3b8"; c.strokeRect(X0, Y0, pw, ph); c.beginPath(); c.rect(X0, Y0, pw, ph); c.clip();
  for (const ln of o.lines || []) { c.strokeStyle = ln.c || "#e11d48"; c.lineWidth = 2; c.setLineDash([8, 6]); c.beginPath(); if (ln.y != null) { c.moveTo(X0, sy(ln.y)); c.lineTo(X0 + pw, sy(ln.y)); } else { c.moveTo(sx(ln.x), Y0); c.lineTo(sx(ln.x), Y0 + ph); } c.stroke(); c.setLineDash([]); }
  for (const s of S) {
    if (!s.pts.length) continue; c.strokeStyle = c.fillStyle = s.c || "#2563eb"; c.lineWidth = s.w || 3; c.lineJoin = "round"; c.setLineDash(s.dash || []);
    if (s.line !== false && s.pts.length > 1) { c.beginPath(); let pen = false; for (const p of s.pts) { const u = sx(p[0]), v = sy(p[1]); if (!Number.isFinite(u) || !Number.isFinite(v)) { pen = false; continue; } if (pen) c.lineTo(u, v); else { c.moveTo(u, v); pen = true; } } c.stroke(); }
    c.setLineDash([]); if (s.dots) for (const p of s.pts) { const u = sx(p[0]), v = sy(p[1]); if (!Number.isFinite(u) || !Number.isFinite(v)) continue; c.beginPath(); c.arc(u, v, s.dots, 0, TAU); c.fill(); }
  }
  c.restore();
  if (o.yl) { c.save(); c.translate(x + fs * 0.75, Y0 + ph / 2); c.rotate(-Math.PI / 2); txt(c, o.yl, 0, 0, { f: F(fs, 700), c: "#334155", a: "center" }); c.restore(); }
  if (o.xl) txt(c, o.xl, X0 + pw / 2, y + h - fs * 0.7, { f: F(fs, 700), c: "#334155", a: "center" });
  return { sx, sy, X0, Y0, pw, ph };
}
// хөлтэй самбар (X.screen): {g, scr}
function board(X, w, h, o = {}) {
  const g = new T.Group(), y0 = o.y ?? 1.0, scr = X.screen(w, h, { px: o.px || 1024, bg: o.bg || "#ffffff" });
  const back = X.rbox(w + 0.24, h + 0.24, 0.1, 0.04, o.frame || "#334155", { r: 0.5 }); back.position.set(0, y0 - 0.12, -0.06); g.add(back);
  scr.mesh.position.set(0, y0 + h / 2, 0); g.add(scr.mesh);
  [-1, 1].forEach((s) => { const leg = X.cyl(0.05, 0.05, y0 + h * 0.55, "#64748b", { m: 0.6, r: 0.35, seg: 10 }); leg.position.set(s * (w / 2 - 0.4), 0, -0.17); g.add(leg); const ft = X.box(0.16, 0.05, 0.9, "#475569"); ft.position.set(s * (w / 2 - 0.4), 0, -0.17); g.add(ft); });
  return { g, scr };
}
// заагч багаж (манометр, индикатор): 270° шкал (o.full — 360° индикатор); нүүр +z тийш → {g, set(v)}
function gauge(X, o = {}) {
  const r = o.r || 0.3, max = o.max || 250, min = o.min || 0, g = new T.Group(), span = o.full ? 360 : 270, a0 = o.full ? 0 : -135;
  const body = X.cyl(r, r, 0.12, o.body || "#1f2937", { m: 0.6, r: 0.35, seg: 32 }); body.rotation.x = Math.PI / 2; body.position.z = -0.06; g.add(body);
  const [cv, c] = canvas(256, 256); c.fillStyle = "#fbfbf7"; c.fillRect(0, 0, 256, 256); c.translate(128, 128);
  const st = o.step || ticks(min, max, 5)[1] - ticks(min, max, 5)[0] || (max - min) / 5, ang = (v) => (a0 + span * (v - min) / (max - min)) * D2R;
  for (let v = min; v <= max + 1e-9; v += st / 5) { const a = ang(v), maj = Math.abs((v - min) / st - Math.round((v - min) / st)) < 1e-6, l = maj ? 20 : 10; c.strokeStyle = "#111827"; c.lineWidth = maj ? 3 : 1.4; c.beginPath(); c.moveTo(Math.sin(a) * 116, -Math.cos(a) * 116); c.lineTo(Math.sin(a) * (116 - l), -Math.cos(a) * (116 - l)); c.stroke(); }
  c.font = F(20, 800); c.fillStyle = "#111827"; c.textAlign = "center"; c.textBaseline = "middle";
  for (let v = min; v <= max + 1e-9 - (o.full ? st : 0); v += st) { const a = ang(v); c.fillText(String(+v.toFixed(2)), Math.sin(a) * 80, -Math.cos(a) * 80); }
  c.font = F(19, 800); c.fillStyle = "#334155"; c.fillText(o.unit || "", 0, 52);
  const tex = ctex(cv), face = new T.Mesh(new T.CircleGeometry(r * 0.93, 40), new T.MeshBasicMaterial({ map: tex, toneMapped: false })); face.position.z = 0.063; g.add(face);
  const ng = new T.BoxGeometry(0.018, r * 0.82, 0.006); ng.translate(0, r * 0.82 / 2 - r * 0.12, 0);
  const needle = new T.Mesh(ng, X.mat("#dc2626", { r: 0.4 })); needle.position.z = 0.07; g.add(needle);
  return { g, set(v) { const cur = clamp(fin(v), min - 0.02 * (max - min), max + 0.04 * (max - min)); needle.rotation.z = -ang(cur); } };
}
// хавтгай сум (XY хавтгайд): {g, set(x, y, dx, dy, урт)} — геометрийг нэг удаа үүсгэж, scale/rotation-оор л өөрчилнө
function arrow2(X, hex, r = 0.035) {
  const g = new T.Group(), m = X.mat(hex, { r: 0.4, e: hex, ei: 0.25 });
  const sh = new T.Mesh(new T.CylinderGeometry(r, r, 1, 10), m); sh.geometry.translate(0, 0.5, 0); g.add(sh);
  const hd = new T.Mesh(new T.ConeGeometry(r * 2.6, r * 7, 14), m); g.add(hd);
  return { g, set(x, y, dx, dy, len) { const Ln = Math.max(0.02, fin(len)), hl = Math.min(r * 7, Ln * 0.5); g.position.set(x, y, g.position.z); g.rotation.z = Math.atan2(dy, dx) - Math.PI / 2; sh.scale.y = Math.max(0.001, Ln - hl); hd.position.y = Ln - hl / 2; g.visible = Ln > 0.03; } };
}
const M = {};

/* ======================= nozzle — Лавалийн хошуу, шахагдах урсгал ======================= */
const GAS = { air: { n: "Агаар, γ = 1.40", g: 1.4, R: 287.05 }, co2: { n: "CO₂, γ = 1.29", g: 1.289, R: 188.9 }, he: { n: "Гели, γ = 1.67", g: 1.667, R: 2077.1 } };
const NZ = { L: 120, dT: 8, xt: 0.3, ain: 4 };   // хошууны урт, хоолойн голч d* (мм), хоолойн байрлал x/L, оролтын A/A*
const TAPS = [0.06, 0.16, 0.25, 0.30, 0.40, 0.50, 0.60, 0.70, 0.80, 0.94];
const NX = 121, NYS = 7;
const isA = (M, g) => (1 / M) * ((2 / (g + 1)) * (1 + (g - 1) / 2 * M * M)) ** ((g + 1) / (2 * (g - 1)));
const isP = (M, g) => (1 + (g - 1) / 2 * M * M) ** (-g / (g - 1));
const isT = (M, g) => 1 / (1 + (g - 1) / 2 * M * M);
const nsM2 = (M, g) => Math.sqrt((1 + (g - 1) / 2 * M * M) / (g * M * M - (g - 1) / 2));
const nsP = (M, g) => 1 + 2 * g / (g + 1) * (M * M - 1);
const nsP0 = (M, g) => ((g + 1) * M * M / (2 + (g - 1) * M * M)) ** (g / (g - 1)) * ((g + 1) / (2 * g * M * M - (g - 1))) ** (1 / (g - 1));
// A/A* → M: Ньютон–Рафсон (dA/dM = A·(M² − 1)/(M·(1 + (γ−1)M²/2))) + хуваах аргын хамгаалалт; w.it — давталтын тоо
function machOf(ar, g, sup, w) {
  if (!(ar > 1 + 1e-12)) { if (w) w.it = 0; return 1; }
  let lo = sup ? 1 : 1e-7, hi = sup ? 80 : 1, M = sup ? 1 + Math.sqrt(ar - 1) * 1.2 : Math.min(0.95, 0.5 / ar + 0.1 / (ar * ar)), it = 0;
  for (; it < 60; it++) {
    const a = isA(M, g), f = a - ar; if (Math.abs(f) < 1e-11 * ar) break;
    if ((f > 0) === !!sup) hi = M; else lo = M;
    const d = a * (M * M - 1) / (M * (1 + (g - 1) / 2 * M * M)); let Mn = M - f / d;
    if (!(Mn > lo && Mn < hi) || !Number.isFinite(Mn)) Mn = (lo + hi) / 2; M = Mn;
  }
  if (w) w.it = it + 1; return M;
}
const aOf = (xi, ae) => xi <= NZ.xt ? 1 + (NZ.ain - 1) * (1 - xi / NZ.xt) ** 2 : 1 + (ae - 1) * ((xi - NZ.xt) / (1 - NZ.xt)) ** 2;
const xOfA = (ar, ae) => NZ.xt + (1 - NZ.xt) * Math.sqrt(clamp((ar - 1) / (ae - 1), 0, 1));
// цохилт A_s талбайд байх үеийн гаралтын p_e/p₀ (хуваах аргын функц — объект, closure үүсгэхгүй)
function peOfAs(As, g, ae) { const M1 = machOf(As, g, true), psi = nsP0(M1, g), Me = machOf(ae * psi, g, false); return psi * isP(Me, g); }
const NZW = { it: 0 };   // Ньютоны давталтын тоолуур (модулийн буфер)
// урсгалын горим: pr = p_b/p₀ → o {reg 0 урсгалгүй | 1 дуунаас доош | 2 сарнигч дахь хэвийн цохилт | 3 хэт тэлэлт | 4 тооцоот | 5 дутуу тэлэлт}
function nzSolve(g, ae, pr, o) {
  const w = NZW, Msub = machOf(ae, g, false), Msup = machOf(ae, g, true, w);
  o.pr1 = isP(Msub, g); o.pr3 = isP(Msup, g); o.pr2 = o.pr3 * nsP(Msup, g); o.it = w.it; o.MeSup = Msup; o.MeSub = Msub;
  o.xs = -1; o.As = 0; o.psi = 1; o.M1 = 0; o.mf = 1; o.pe = o.pr3; o.Me = Msup;
  if (pr >= 0.9995) { o.reg = 0; o.mf = 0; o.pe = 1; o.Me = 0; return o; }
  if (pr > o.pr1) { const Me = Math.sqrt(2 / (g - 1) * (pr ** (-(g - 1) / g) - 1)); o.reg = 1; o.Me = Me; o.pe = pr; o.mf = ae / isA(Me, g); return o; }
  if (pr > o.pr2) {
    let lo = 1, hi = ae;
    for (let i = 0; i < 56; i++) { const m = (lo + hi) / 2; if (peOfAs(m, g, ae) > pr) lo = m; else hi = m; }
    const As = (lo + hi) / 2, M1 = machOf(As, g, true), psi = nsP0(M1, g);
    o.reg = 2; o.As = As; o.M1 = M1; o.psi = psi; o.xs = xOfA(As, ae); o.Me = machOf(ae * psi, g, false); o.pe = psi * isP(o.Me, g); return o;
  }
  o.reg = Math.abs(pr / o.pr3 - 1) <= 0.03 ? 4 : pr > o.pr3 ? 3 : 5; return o;
}
// тэнхлэгийн дагуух M(x), p/p₀(x), ρ/ρ₀₁(x) — урьдчилан хуваарилсан массивт
function nzProfile(g, ae, o, Mx, Px, Rx) {
  for (let i = 0; i < Mx.length; i++) {
    const xi = i / (Mx.length - 1), ar = aOf(xi, ae); let M, p, r;
    if (o.reg === 0) { M = 0; p = 1; r = 1; }
    else if (o.reg === 1) { M = machOf(ar / o.mf, g, false); p = isP(M, g); r = p ** (1 / g); }
    else if (xi < NZ.xt) { M = machOf(ar, g, false); p = isP(M, g); r = p ** (1 / g); }
    else if (o.reg === 2 && xi >= o.xs) { M = machOf(ar * o.psi, g, false); p = o.psi * isP(M, g); r = o.psi * isP(M, g) ** (1 / g); }
    else { M = machOf(ar, g, true); p = isP(M, g); r = p ** (1 / g); }
    Mx[i] = M; Px[i] = p; Rx[i] = r;
  }
}
const REG = ["Урсгалгүй (p_b = p₀)", "Дуунаас доош, бөглөрөөгүй", "Сарнигч дахь хэвийн цохилт", "Хэт тэлэлт (гадна ташуу цохилт)", "Тооцоот горим (p_e = p_b)", "Дутуу тэлэлт (гадна тэлэлтийн долгион)"];
const REGS = ["урсгалгүй", "дуунаас доош", "цохилт дотор", "хэт тэлэлт", "тооцоот", "дутуу тэлэлт"];
const NZ_VS = "attribute float aM;attribute float aD;attribute float aU;attribute float aV;varying float vM;varying float vD;varying float vU;varying float vV;void main(){vM=aM;vD=aD;vU=aU;vV=aV;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}";
const NZ_FS = "uniform float uMode;uniform float uXs;uniform float uT;varying float vM;varying float vD;varying float vU;varying float vV;" +
  "vec3 ramp(float t){t=clamp(t,0.0,1.0);return clamp(vec3(1.6-abs(4.2*t-3.3),1.6-abs(4.2*t-2.1),1.6-abs(4.2*t-0.9)),0.0,1.0);}" +
  "void main(){float m=vM;vec3 c;" +
  "if(uMode<0.5){c=ramp(m/3.2);float st=0.5+0.5*sin(vU*110.0-uT*(3.0+9.0*m));c*=0.84+0.16*st;float iso=abs(fract(m*4.0+0.5)-0.5);c=mix(c,vec3(0.04,0.06,0.1),(1.0-smoothstep(0.0,0.035,iso))*0.45);" +
  "c=mix(c,vec3(1.0),(1.0-smoothstep(0.0,0.025,abs(m-1.0)))*0.8);}" +
  "else{float s=clamp(0.55+vD*0.45,0.0,1.0);c=vec3(s*0.95,s,s*0.92);}" +
  "if(uXs>=0.0){float d=abs(vU-uXs+0.014*vV*vV);float k=1.0-smoothstep(0.0,0.0045,d);c=mix(c,uMode<0.5?vec3(1.0,1.0,0.95):vec3(0.02),k);}" +
  "gl_FragColor=vec4(c,0.94);}";
const PL_FS = "uniform float uReg;uniform float uA;uniform float uLam;uniform float uT;uniform float uMode;varying vec2 vUv;" +
  "void main(){float x=vUv.x*3.0;float y=abs(vUv.y-0.5)*2.0;float w;float a=uA*exp(-x*0.6);" +
  "if(uReg<0.5){discard;}" +
  "if(uReg<1.5){w=0.30+0.12*x;}else{w=0.30*(1.0+a*sin(6.2832*x/uLam-1.5708)+0.0*x)+0.03*x;}" +
  "if(y>w)discard;float dia=(uReg<1.5)?0.0:0.5+0.5*cos(6.2832*x/uLam);float fade=exp(-x*0.45);" +
  "vec3 c=uMode<0.5?mix(vec3(0.15,0.45,0.95),vec3(1.0,0.55,0.25),dia*abs(uA)*3.0):vec3(0.6+0.35*dia*abs(uA)*3.0);" +
  "float st=0.5+0.5*sin(x*30.0-uT*12.0);c*=0.85+0.15*st;gl_FragColor=vec4(c,(0.55+0.3*dia)*fade*(1.0-smoothstep(w*0.75,w,y)*0.6));}";
const PL_VS = "varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}";

M.nozzle = (X) => {
  const P = X.p, SC = 0.05, XN = -3.0, YN = 2.35, LN = NZ.L * SC, RT = NZ.dT / 2 * SC;
  let seed = newSeed(), RN = rng(seed), p0c = 600, pbc = 600, recs = [], tgt = -1, tgtDone = false, dirty = true, aeK = "", lastTap = new Float64Array(TAPS.length), nzG = null, fld = null, tapG = null;
  const o = {}, Mx = new Float64Array(NX), Px = new Float64Array(NX), Rx = new Float64Array(NX), gB = gate(6), gS = gate(15);
  const gas = () => GAS[okey(GAS, P.gas, "air")], aeV = () => clamp(num(P.ae, 2, 1.2, 3.5), 1.2, 3.5);
  // хавхлагын зорилт: p_b нь p₀-оос хэтрэхгүй (урвуу урсгалгүй) — tick, busy, record бүгд ижил хязгаарласан утгыг ашиглана
  const p0T = () => num(P.p0, 600, 150, 900), pbT = () => Math.min(num(P.pb, 600, 20, 900), p0T());
  let sDirty = true;   // шийдийг дахин бодох шаардлага (параметр, хөдөлгөөн) — кадр бүр бодохгүй
  const mdMax = (p0k) => { const G = gas(), g = G.g, As = Math.PI * (NZ.dT / 2) ** 2 * 1e-6; return As * p0k * 1e3 / Math.sqrt(num(P.T0, 293, 250, 600)) * Math.sqrt(g / G.R) * (2 / (g + 1)) ** ((g + 1) / (2 * (g - 1))); };
  /* --- үзэгдэл: ресивер, хошуу, арын саван, даралтын сканнер, самбар --- */
  X.add(X.rbox(14.6, 0.9, 3.2, 0.08, "#334155", { r: 0.6 }), 0, 0, 0.1);
  const tank = X.cyl(0.85, 0.85, 3.0, "#94a3b8", { m: 0.6, r: 0.35 }); X.add(tank, -6.1, 0.9, -0.6); X.tag(tank, "Шахсан агаарын ресивер (1 МПа хүртэл), хатаагч ба шүүртэй");
  const dome = X.sphere(0.85, "#94a3b8", { m: 0.6, r: 0.35 }); dome.scale.y = 0.4; X.add(dome, -6.1, 3.9, -0.6);
  const sup = X.tube([[-5.3, 3.2, -0.6], [-4.8, 3.2, -0.2], [-4.6, YN, 0], [-3.75, YN, 0]], 0.09, "#64748b", { r: 0.35 }); X.g.add(sup);
  const ple = X.cyl(0.55, 0.55, 0.85, "#cbd5e1", { m: 0.5, r: 0.35 }); ple.rotation.z = -Math.PI / 2; X.add(ple, -3.85, YN, 0); X.tag(ple, "Тайвшруулах камер: p₀, T₀-г хэмжинэ (урсгалын хурд ≈ 0 — тогтонги параметр)");
  const g0 = gauge(X, { r: 0.36, max: 1000, unit: "p₀, кПа" }); X.add(g0.g, -4.3, 3.35, 0.15); X.tag(g0.g, "p₀ — тогтонгийн (stagnation) абсолют даралт");
  const fm = X.device({ w: 1.5, h: 0.95, d: 0.6, color: "#1e293b", screen: { w: 1.3, h: 0.5, y: 0.6, px: 360, bg: "#03140c" }, label: "МАССЫН УРСГАЛ", labelColor: "#94a3b8", labelY: 0.15 });
  X.add(fm.g, -2.2, 0.9, 1.35, 0.15); X.tag(fm.g, "Кориолисын массын урсгал хэмжигч (ṁ, г/с)");
  const recv = X.cyl(0.8, 0.8, 1.9, "#a5b4c3", { m: 0.55, r: 0.35 }); recv.rotation.z = -Math.PI / 2; X.add(recv, 3.2, YN, 0); X.tag(recv, "Арын (back-pressure) сав: хавхлагаар p_b-г тохируулна");
  const vlv = X.cyl(0.12, 0.12, 0.9, "#475569", { m: 0.6 }); X.add(vlv, 5.4, YN - 0.1, 0); const wheel = new T.Mesh(new T.TorusGeometry(0.36, 0.05, 8, 28), X.mat("#dc2626", { r: 0.4 })); wheel.rotation.x = Math.PI / 2; X.add(wheel, 5.4, YN + 0.85, 0);
  X.tag(wheel, "Арын даралтын хавхлага — дарж p_b-г 20 кПа бууруулна", () => { X.setParam("pb", clamp(num(P.pb, 600) - 20, 20, 1000)); I.onParam("pb"); });
  const exh = X.tube([[5.4, YN - 0.1, 0], [5.9, YN - 0.6, 0], [6.4, 0.95, -0.5], [6.6, 0.95, -1.3]], 0.12, "#64748b", { r: 0.4 }); X.g.add(exh);
  const gb = gauge(X, { r: 0.32, max: 1000, unit: "p_b, кПа" }); X.add(gb.g, 3.6, 3.55, 0.2); X.tag(gb.g, "p_b — арын абсолют даралт");
  const scan = X.device({ w: 3.4, h: 1.7, d: 0.7, color: "#1e293b", screen: { w: 3.1, h: 1.2, y: 1.05, px: 900, bg: "#04121f" }, label: "ДАРААЛЛЫН ДАРАЛТ СКАННЕР · 10 СУВАГ", labelColor: "#94a3b8", labelY: 0.2 });
  X.add(scan.g, 2.6, 0.9, 1.25, -0.2); X.tag(scan.g, "Даралтын сканнер: хошууны 10 цэгийн абсолют даралт (±0.2 % FS)");
  const bd = board(X, 6.6, 2.7, { y: 3.6, px: 1024 }); X.add(bd.g, 0.2, 0, -2.9); X.tag(bd.g, "Самбар: p(x)/p₀ — онол ба цэгүүд, горим, ṁ");
  const lbl = X.label("", [XN + LN / 2, YN + 1.05, 0], { cls: "big" });
  // Махын талбарын туузан геометр (шлирен/Мах) ба гадна урсгал (plume)
  const fMat = keep(new T.ShaderMaterial({ uniforms: { uMode: { value: 0 }, uXs: { value: -1 }, uT: { value: 0 } }, vertexShader: NZ_VS, fragmentShader: NZ_FS, transparent: true, side: T.DoubleSide, depthWrite: false }));
  const pMat = keep(new T.ShaderMaterial({ uniforms: { uReg: { value: 0 }, uA: { value: 0 }, uLam: { value: 0.6 }, uT: { value: 0 }, uMode: { value: 0 } }, vertexShader: PL_VS, fragmentShader: PL_FS, transparent: true, side: T.DoubleSide, depthWrite: false }));
  const glassM = keep(own(X, "#dbeafe", { op: 0.22, r: 0.08, side: true }));
  const plume = new T.Mesh(new T.PlaneGeometry(3, 1, 60, 8), pMat); plume.renderOrder = 5; X.g.add(plume);
  function buildNozzle() {
    kill(nzG); nzG = new T.Group(); X.add(nzG, XN, YN, 0); const ae = aeV();
    const prof = []; for (let i = 0; i <= 60; i++) { const xi = i / 60; prof.push(new T.Vector2(RT * Math.sqrt(aOf(xi, ae)) + 0.035, xi * LN)); }
    const lg = new T.LatheGeometry(prof, 40); lg.rotateZ(-Math.PI / 2); const shell = new T.Mesh(lg, glassM); shell.renderOrder = 4; nzG.add(shell);
    X.tag(shell, `Лавалийн хошуу (акрил): d* = ${NZ.dT} мм, A_in/A* = ${NZ.ain}, A_e/A* = ${ae}, L = ${NZ.L} мм`);
    [0, LN].forEach((x, k) => { const fl = X.cyl(RT * Math.sqrt(k ? ae : NZ.ain) + 0.2, RT * Math.sqrt(k ? ae : NZ.ain) + 0.2, 0.1, "#64748b", { m: 0.6, r: 0.35 }); fl.rotation.z = -Math.PI / 2; fl.position.x = x - 0.05; nzG.add(fl); });
    // талбарын тууз: NX × NYS орой, attribute-ууд шинэчлэгдэнэ
    const n = NX * NYS, pos = new Float32Array(n * 3), aM = new Float32Array(n), aD = new Float32Array(n), aU = new Float32Array(n), aV = new Float32Array(n), idx = [];
    for (let i = 0; i < NX; i++) { const xi = i / (NX - 1), rr = RT * Math.sqrt(aOf(xi, ae)); for (let j = 0; j < NYS; j++) { const k = i * NYS + j, v = j / (NYS - 1) * 2 - 1; pos[k * 3] = xi * LN; pos[k * 3 + 1] = v * rr; aU[k] = xi; aV[k] = v; } }
    for (let i = 0; i < NX - 1; i++) for (let j = 0; j < NYS - 1; j++) { const a = i * NYS + j, b = a + NYS; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const fg = new T.BufferGeometry(); fg.setAttribute("position", new T.BufferAttribute(pos, 3)); fg.setAttribute("aM", new T.BufferAttribute(aM, 1).setUsage(T.DynamicDrawUsage)); fg.setAttribute("aD", new T.BufferAttribute(aD, 1).setUsage(T.DynamicDrawUsage));
    fg.setAttribute("aU", new T.BufferAttribute(aU, 1)); fg.setAttribute("aV", new T.BufferAttribute(aV, 1)); fg.setIndex(idx);
    fld = new T.Mesh(fg, fMat); fld.renderOrder = 3; fld.frustumCulled = false; nzG.add(fld);
    tapG = new T.Group(); nzG.add(tapG);
    TAPS.forEach((xi, k) => { const rr = RT * Math.sqrt(aOf(xi, ae)) + 0.035, t = X.cyl(0.03, 0.03, 0.75 - rr, k === 3 ? "#f59e0b" : "#1d4ed8", { m: 0.3, seg: 8 }); t.position.set(xi * LN, rr, 0); tapG.add(t);
      X.tag(t, `Даралтын цэг ${k + 1}: x/L = ${xi}, A/A* = ${nf(aOf(xi, ae), 3)}${k === 3 ? " (хоолой)" : ""}`); });
    const man = X.box(LN * 0.92, 0.08, 0.08, "#1e3a8a", { m: 0.4 }); man.position.set(LN * 0.5, 0.75, 0); tapG.add(man);
    const hose = X.tube([[LN * 0.5, 0.79, 0], [LN * 0.45, 0.9, -0.8], [LN * 0.4, -0.25, -1.4]], 0.04, "#1d4ed8", { r: 0.4 }); tapG.add(hose);
    plume.position.set(XN + LN + 1.5, YN, 0); plume.scale.set(1, RT * Math.sqrt(ae) / 0.15, 1);
    aeK = String(ae); dirty = true;
  }
  function solve() {
    const G = gas(), ae = aeV(), pr = p0c > 1 ? clamp(pbc / p0c, 0, 1) : 1;
    nzSolve(G.g, ae, pr, o); nzProfile(G.g, ae, o, Mx, Px, Rx);
    if (!fld) return;
    const aM = fld.geometry.attributes.aM.array, aD = fld.geometry.attributes.aD.array; let dm = 1e-9;
    for (let i = 0; i < NX; i++) { const d = i > 0 && i < NX - 1 ? (Rx[i + 1] - Rx[i - 1]) : 0; dm = Math.max(dm, Math.abs(d)); }
    for (let i = 0; i < NX; i++) { const d = i > 0 && i < NX - 1 ? (Rx[i + 1] - Rx[i - 1]) / dm : 0; for (let j = 0; j < NYS; j++) { aM[i * NYS + j] = Mx[i]; aD[i * NYS + j] = -d; } }
    fld.geometry.attributes.aM.needsUpdate = true; fld.geometry.attributes.aD.needsUpdate = true;
    fMat.uniforms.uXs.value = o.reg === 2 ? o.xs : -1;
    const pl = pMat.uniforms; pl.uReg.value = o.reg === 0 ? 0 : o.reg === 1 ? 1 : 2;
    const rp = o.reg >= 3 ? o.pr3 / Math.max(pr, 1e-4) : 1; pl.uA.value = o.reg >= 3 ? clamp(0.32 * Math.log(rp), -0.3, 0.35) : 0; pl.uLam.value = o.reg >= 3 ? clamp(0.9 * Math.sqrt(Math.max(0.05, o.MeSup * o.MeSup - 1)) * Math.sqrt(aeV()) * 0.55, 0.25, 1.6) : 1;
    for (let k = 0; k < TAPS.length; k++) { const i = TAPS[k] * (NX - 1), i0 = Math.floor(i), f = i - i0, pv = lerp(Px[i0], Px[Math.min(NX - 1, i0 + 1)], f); lastTap[k] = p0c * pv + 0.002 * 1000 * RN.g(); }
  }
  const pAt = (xi) => { const i = clamp(xi, 0, 1) * (NX - 1), i0 = Math.floor(i); return lerp(Px[i0], Px[Math.min(NX - 1, i0 + 1)], i - i0); };
  function drawScan() {
    scan.scr.set((c, W, H) => {
      txt(c, "Цэгүүдийн абсолют даралт, кПа", 16, 22, { f: F(22, 800), c: "#93c5fd" }); txt(c, `p₀ = ${nf(p0c, 0)}  p_b = ${nf(pbc, 0)}`, W - 16, 22, { f: FM(21, 700), c: "#fde68a", a: "right" });
      const bw = (W - 40) / TAPS.length, base = H - 52, top = 52, mx = Math.max(100, p0c);
      for (let k = 0; k < TAPS.length; k++) { const v = clamp(lastTap[k], 0, mx * 1.05), h = (base - top) * v / mx, x = 20 + k * bw;
        c.fillStyle = k === 3 ? "#f59e0b" : "#38bdf8"; c.fillRect(x + 6, base - h, bw - 12, h);
        txt(c, nf(lastTap[k], 0), x + bw / 2, base - h - 14, { f: FM(17, 700), c: "#e2e8f0", a: "center" }); txt(c, String(k + 1), x + bw / 2, base + 18, { f: F(18, 800), c: "#94a3b8", a: "center" }); }
      c.strokeStyle = "#f43f5e"; c.setLineDash([8, 6]); c.lineWidth = 2; const ys = base - (base - top) * clamp(p0c * isP(1, gas().g), 0, mx) / mx; c.beginPath(); c.moveTo(16, ys); c.lineTo(W - 16, ys); c.stroke(); c.setLineDash([]);
      txt(c, "p*", W - 18, ys - 12, { f: F(17, 800), c: "#f43f5e", a: "right" });
    });
    const md = mdMax(p0c) * o.mf * 1000; fm.scr.set([`ṁ = ${nf(md, 2)} г/с`, o.mf >= 0.9999 ? "БӨГЛӨРСӨН" : "бөглөрөөгүй"]);
  }
  function drawBoard() {
    const G = gas(), ae = aeV();
    bd.scr.set((c, W, H) => {
      txt(c, `p(x)/p₀ — ${G.n}, A_e/A* = ${ae}`, 20, 26, { f: F(25, 800) });
      const th = []; for (let i = 0; i < NX; i += 2) th.push([i / (NX - 1), Px[i]]);
      const tp = TAPS.map((x, k) => [x, lastTap[k] / Math.max(1, p0c)]);
      gplot(c, 10, 46, 640, H - 56, [{ pts: th, c: "#2563eb", w: 3 }, { pts: tp, c: "#e11d48", dots: 6, line: false }], { xr: [0, 1], yr: [0, 1.05], xl: "x/L", yl: "p/p₀", lines: [{ y: isP(1, G.g), c: "#f43f5e" }, { x: NZ.xt, c: "#94a3b8" }].concat(o.reg === 2 ? [{ x: o.xs, c: "#7c3aed" }] : []), fs: 17 });
      const x2 = 676, rows = [["Горим", REG[o.reg]], ["p_b/p₀", nf(pbc / Math.max(1, p0c), 3)], ["Шилжилтийн харьцаа p₁ / p₂ / p₃", `${nf(o.pr1, 3)} / ${nf(o.pr2, 3)} / ${nf(o.pr3, 3)}`],
        ["Хоолойн M / гаралтын M_e", `${nf(o.reg === 1 ? machOf(1 / o.mf, G.g, false) : o.reg === 0 ? 0 : 1, 3)} / ${nf(o.Me, 3)}`], ["Цохилт x_s/L, M₁", o.reg === 2 ? `${nf(o.xs, 3)}, M₁ = ${nf(o.M1, 2)}` : "—"],
        ["ṁ / ṁ_max", `${nf(mdMax(p0c) * o.mf * 1000, 2)} / ${nf(mdMax(p0c) * 1000, 2)} г/с`]];
      rows.forEach(([a, b], i) => { const y = 64 + i * 46; txt(c, a, x2, y, { f: F(17, 600), c: "#475569", mw: W - x2 - 10 }); txt(c, b, x2, y + 21, { f: FM(19, 800), c: "#0f172a", mw: W - x2 - 10 }); });
      if (tgt >= 0) txt(c, `Даалгавар: x_s/L = ${nf(tgt, 3)}`, x2, H - 22, { f: F(19, 800), c: tgtDone ? "#16a34a" : "#b45309", mw: W - x2 - 10 });
    });
  }
  function plotCur() {
    if (P.ch === "mq") { const G = gas(), ae = aeV(), q = {}, pts = []; for (let i = 0; i <= 80; i++) { const pr = i / 80; nzSolve(G.g, ae, pr, q); pts.push([pr, q.mf]); } X.plotSet(0, pts); X.plotSet(1, recs.filter((r) => r.key === cfgKey()).map((r) => [r.pr, r.mf])); }
    else { const th = []; for (let i = 0; i < NX; i += 3) th.push([+(i / (NX - 1)).toFixed(3), +Px[i].toFixed(4)]); X.plotSet(0, th); X.plotSet(1, TAPS.map((x, k) => [x, +(lastTap[k] / Math.max(1, p0c)).toFixed(4)])); }
  }
  function chartMode() {
    if (P.ch === "mq") X.chartCfg({ x: "p_b/p₀", y: "ṁ/ṁ_max", type: "both", series: [{ n: "Онол", c: "#2563eb" }, { n: "Бүртгэл", c: "#e11d48" }], xr: [0, 1], yr: [0, 1.05], lines: [{ x: o.pr1, n: "бөглөрөл", c: "#16a34a" }] });
    else X.chartCfg({ x: "x/L", y: "p/p₀", type: "both", series: [{ n: "Онол", c: "#2563eb" }, { n: "Цэгүүд", c: "#e11d48" }], xr: [0, 1], yr: [0, 1.05], lines: [{ y: isP(1, gas().g), n: "p*/p₀", c: "#f43f5e" }] });
    plotCur();
  }
  const cfgKey = () => [P.gas, aeV()].join("|");
  function record() {
    if (Math.abs(pbc - pbT()) > 1 || Math.abs(p0c - p0T()) > 1) { X.note("Даралт тогтворжоогүй байна — хавхлага тогтохыг хүлээнэ үү", true); return; }
    const md = mdMax(p0c) * o.mf * 1000, q = { key: cfgKey(), p0: Math.round(p0c), pb: Math.round(pbc), pr: +(pbc / Math.max(1, p0c)).toFixed(4), mf: +(o.mf * (1 + 0.003 * RN.g())).toFixed(4), md: +md.toFixed(3), reg: o.reg, xs: o.reg === 2 ? +o.xs.toFixed(3) : -1 };
    recs.push(q); if (recs.length > 60) recs.shift();
    X.row([String(q.p0), String(q.pb), q.pr, nf(md, 2), REGS[o.reg], q.xs >= 0 ? q.xs : "—", String(Math.round(lastTap[3])), String(Math.round(lastTap[9]))]);
    X.step(1); if (recs.some((r) => r.reg >= 2) && recs.some((r) => r.reg === 1)) X.step(2); if (o.reg === 2) X.step(3); if (o.reg >= 3) X.step(5);
    plotCur();
  }
  function newTask() {
    const R = rng(seed ^ (recs.length * 2654435761) ^ 0x51ed), ae = aeV(); tgt = +(lerp(NZ.xt + 0.15 * (1 - NZ.xt), NZ.xt + 0.92 * (1 - NZ.xt), R())).toFixed(3); tgtDone = false;
    X.note(`Даалгавар: хэвийн цохилтыг x/L = ${tgt} (A/A* = ${nf(aOf(tgt, ae), 3)}) байрлалд тогтоох p_b-г тооцоолж тохируулна уу`); dirty = true;
  }
  function checkTask() {
    if (tgt < 0) { X.note("Эхлээд «Даалгавар авах» товчийг дарна уу", true); return; }
    const G = gas(), ae = aeV(), As = aOf(tgt, ae), M1 = machOf(As, G.g, true), psi = nsP0(M1, G.g), Me = machOf(ae * psi, G.g, false), prT = psi * isP(Me, G.g);
    if (o.reg !== 2) { X.note(`Одоо сарнигч хэсэгт цохилт алга (${REG[o.reg]}) — p_b/p₀-г ${nf(o.pr2, 3)}…${nf(o.pr1, 3)} мужид тавина уу`, true); return; }
    const err = Math.abs(o.xs - tgt), ok = err <= 0.02; tgtDone = ok; if (ok) X.step(4);
    X.result(`<b>Цохилтын байрлал:</b> хэмжсэн x<sub>s</sub>/L = ${nf(o.xs, 3)}, даалгавар ${nf(tgt, 3)} (зөрүү ${nf(err * NZ.L, 1)} мм) — ${ok ? "<b>гүйцэтгэв</b>" : "дахин тааруулна уу"}.<br>` +
      `Онолын тооцоо: A<sub>s</sub>/A* = ${nf(As, 3)} → M₁ = ${nf(M1, 3)} → M₂ = ${nf(nsM2(M1, G.g), 3)}, p₂/p₁ = ${nf(nsP(M1, G.g), 3)}, p₀₂/p₀₁ = ${nf(psi, 4)}; ` +
      `цохилтын дараах A*₂ = A*/(p₀₂/p₀₁) → A<sub>e</sub>/A*₂ = ${nf(ae * psi, 3)} → M<sub>e</sub> = ${nf(Me, 3)} → p<sub>b</sub>/p₀ = ${nf(prT, 4)} (p<sub>b</sub> = ${nf(prT * p0c, 1)} кПа).`);
    dirty = true;
  }
  function evaluate() {
    const D = recs.filter((r) => r.key === cfgKey()); if (D.length < 5) { X.note("Нэг тохиргоонд (хий, A_e/A*) дор хаяж 5 бүртгэл хийнэ үү", true); return; }
    const ch = D.filter((r) => r.reg >= 2), un = D.filter((r) => r.reg === 1);
    if (!ch.length || !un.length) { X.note("Бөглөрсөн ба бөглөрөөгүй горимын аль алинд нь бүртгэл хэрэгтэй", true); return; }
    const G = gas(), mfx = ch.reduce((s, r) => s + r.mf, 0) / ch.length, er1 = Math.abs(mfx - 1) * 100;
    const prC = Math.max(...ch.map((r) => r.pr)), prU = Math.min(...un.map((r) => r.pr)), prEst = (prC + prU) / 2, er2 = Math.abs(prEst - o.pr1) / o.pr1 * 100;
    let sc = 100; const bad = []; if (er1 > 1.5) { sc -= 15; bad.push("бөглөрсөн ṁ-ийн дундаж онолоос зөрүүтэй"); } if (er2 > 8) { sc -= Math.min(30, er2); bad.push("бөглөрлийн харьцааг тодорхойлох алхам бүдүүн — p_b-г нарийн шатлана уу"); }
    if (!D.some((r) => r.reg === 2)) { sc -= 15; bad.push("сарнигч дахь цохилтын горим бүртгэгдээгүй"); } if (!tgtDone) { sc -= 15; bad.push("цохилтын байрлалын даалгавар гүйцээгүй"); } if (!D.some((r) => r.reg >= 3)) { sc -= 10; bad.push("хэт/дутуу тэлэлтийн горим бүртгэгдээгүй"); }
    sc = clamp(Math.round(sc), 0, 100); X.step(6);
    X.result(`<b>Үнэлгээ (${esc(G.n)}, A<sub>e</sub>/A* = ${aeV()}):</b>` + tbl(["Хэмжигдэхүүн", "Туршилт", "Онол"], [["ṁ/ṁ<sub>max</sub> (бөглөрсөн)", nf(mfx, 4), "1"], ["Бөглөрлийн p<sub>b</sub>/p₀", `${nf(prU, 3)}…${nf(prC, 3)}`, nf(o.pr1, 4)],
      ["Цохилт гаралтад p<sub>b</sub>/p₀", "—", nf(o.pr2, 4)], ["Тооцоот p<sub>e</sub>/p₀", "—", nf(o.pr3, 4)], ["ṁ<sub>max</sub>, г/с (p₀ = " + nf(p0c, 0) + " кПа)", nf(mfx * mdMax(p0c) * 1000, 2), nf(mdMax(p0c) * 1000, 2)]]) +
      `A/A* → M-ийн Ньютоны шийд ${o.it} давталтаар нийлэв (M<sub>e</sub> = ${nf(o.MeSup, 4)}). Бөглөрсний дараа p<sub>b</sub>-г бууруулахад ṁ өөрчлөгдөхгүй: хоолойд M = 1 тул доод урсгалын мэдээлэл дээш дамжихгүй. ` +
      (bad.length ? `<b>Анхаар:</b> ${esc(bad.join("; "))}. ` : "") + `<b>Оноо: ${sc}/100.</b>`);
  }
  const I = {
    title: "Шахагдах урсгал: Лавалийн хошуу, бөглөрөл ба хэвийн цохилт",
    goal: "Нарийссан-өргөссөн (Лавалийн) хошуунд тогтонгийн даралт p₀ ба арын даралт p<sub>b</sub>-г өөрчилж <b>шахагдах хийн quasi-1D урсгалын</b> горимуудыг судлах: A/A*–M хамаарлыг тоон аргаар шийдэж p(x)/p₀ тархалтыг 10 цэгийн хэмжилттэй тулгах; <b>бөглөрөл</b> (choking) ба <b>ṁ<sub>max</sub></b>-ийг тогтоох; сарнигч хэсэг дэх <b>хэвийн цохилтын</b> байрлалыг тооцож тааруулах; хэт ба дутуу тэлэлт, тооцоот горимыг ялгах.",
    kit: ["Акрил Лавалийн хошуу: d* = 8 мм, A_in/A* = 4, A_e/A* = 1.5–3.0 (солигдох оруулга), L = 120 мм", "Ресивер 1 МПа, хатаагч, даралтын тохируулагч, тайвшруулах камер (p₀, T₀)", "10 сувгийн даралтын сканнер (0–1 МПа абс., ±0.2 % FS)", "Арын даралтын сав ба хавхлага", "Кориолисын массын урсгал хэмжигч", "Шлирен систем (хутганы ирмэг) — Махын/нягтын градиентийн дүрслэл"],
    theory: "<p><b>Изоэнтроп урсгал:</b> T₀/T = 1 + (γ−1)M²/2, p₀/p = (T₀/T)<sup>γ/(γ−1)</sup>, ρ₀/ρ = (T₀/T)<sup>1/(γ−1)</sup>. Талбай–Махын хамаарал A/A* = (1/M)·[(2/(γ+1))(1 + (γ−1)M²/2)]<sup>(γ+1)/(2(γ−1))</sup> нь A/A* &gt; 1 бүрд хоёр шийдтэй (дуунаас доош ба дээш) — Ньютоны аргаар dA/dM = A(M² − 1)/(M(1 + (γ−1)M²/2)) уламжлалаар бодно (жишээ: A/A* = 2, γ = 1.4 → M = 0.306 эсвэл 2.197).</p>" +
      "<p><b>Бөглөрөл:</b> хоолойд M = 1 болоход ṁ<sub>max</sub> = A*·p₀/√T₀ · √(γ/R) · (2/(γ+1))<sup>(γ+1)/(2(γ−1))</sup> (агаарт ≈ 0.0404·A*·p₀/√T₀) — p<sub>b</sub>-г цааш бууруулахад ṁ өөрчлөгдөхгүй. Критик харьцаа p*/p₀ = (2/(γ+1))<sup>γ/(γ−1)</sup> (агаар 0.528).</p>" +
      "<p><b>Хэвийн цохилт:</b> M₂² = (1 + (γ−1)M₁²/2)/(γM₁² − (γ−1)/2), p₂/p₁ = 1 + 2γ(M₁² − 1)/(γ+1), p₀₂/p₀₁ — энтропийн өсөлт; цохилтын дараа A*₂ = A*₁·p₀₁/p₀₂. Цохилтын байрлалыг гаралтын даралт p<sub>e</sub> = p<sub>b</sub> нөхцлөөр хуваах аргаар олно.</p>" +
      "<p><b>Арын даралтын горимууд:</b> p<sub>b</sub>/p₀ &gt; p₁ — бүхэлдээ дуунаас доош (Вентури); p₂ &lt; p<sub>b</sub>/p₀ ≤ p₁ — сарнигч дахь хэвийн цохилт; p₃ &lt; p<sub>b</sub>/p₀ ≤ p₂ — хэт тэлэлт (гадна ташуу цохилт); p<sub>b</sub>/p₀ = p₃ — тооцоот; доош — дутуу тэлэлт (Прандтль–Майерийн тэлэлт, «очир» хэлбэрийн бүтэц). Хилийн давхарга, цохилт–хилийн давхаргын харилцан үйлчлэлийг тооцоогүй (quasi-1D загвар).</p>",
    safety: "Шахсан хийн систем: ресиверийн аюулгүйн хавхлага ба даралтын саваа шалгасан, хоолойн холболт бэхлэгдсэн байна; хошууны урсгалын чиглэлд гар, нүүр оруулахгүй; дуу чимээ 100 дБ(A)-аас их тул чихэвч зүүнэ; акрил хошууг 1 МПа-аас дээш даралтад ашиглахгүй; гели, CO₂-ын үед өрөөний агааржуулалтыг асаана (CO₂ хуримтлагдах аюул).",
    steps: ["Хавхлагыг хааж (p_b = p₀) p₀-г тогтооно", "p_b-г шатлан бууруулж ṁ ба цэгүүдийн даралтыг бүртгэнэ", "Бөглөрөл: ṁ тогтмол болох p_b/p₀-г тогтооно", "Сарнигч хэсэгт хэвийн цохилт үүсгэж байрлалыг хэмжинэ", "Даалгаврын байрлалд цохилтыг тогтооно", "Хэт/дутуу тэлэлт ба тооцоот горимыг ажиглана", "Үнэлгээ: ṁ_max, бөглөрлийн харьцааг онолтой тулгана"],
    params: [
      { k: "gas", n: "Хий", opts: Object.entries(GAS).map(([k, v]) => [k, v.n]), v: "air" },
      { k: "ae", n: "Гаралтын харьцаа A_e/A*", opts: [[1.5, "1.5"], [2, "2.0"], [2.5, "2.5"], [3, "3.0"]], v: 2 },
      { k: "p0", n: "Тогтонгийн даралт p₀", u: "кПа", min: 150, max: 900, step: 10, v: 600 },
      { k: "pb", n: "Арын даралт p_b", u: "кПа", min: 20, max: 900, step: 1, v: 600 },
      { k: "T0", n: "Тогтонгийн температур T₀", u: "K", min: 260, max: 500, step: 5, v: 293 },
      { k: "vis", n: "Дүрслэл", opts: [["mach", "Махын тоо (өнгө)"], ["sch", "Шлирен (∂ρ/∂x)"]], v: "mach" },
      { k: "ch", n: "График", opts: [["px", "p(x)/p₀"], ["mq", "ṁ – p_b/p₀"]], v: "px" },
    ],
    actions: [{ k: "rec", n: "Заалт бүртгэх", icon: "rec", pri: true }, { k: "task", n: "Даалгавар авах", icon: "board" }, { k: "chk", n: "Цохилт шалгах", icon: "check" }, { k: "eval", n: "Үнэлэх", icon: "board" }, { k: "clr", n: "Бүртгэл цэвэрлэх", icon: "reset" }],
    chart: { x: "x/L", y: "p/p₀", type: "both", series: [{ n: "Онол", c: "#2563eb" }, { n: "Цэгүүд", c: "#e11d48" }], xr: [0, 1], yr: [0, 1.05] },
    cols: ["p₀, кПа", "p_b, кПа", "p_b/p₀", "ṁ, г/с", "Горим", "x_s/L", "p₄ (хоолой), кПа", "p₁₀ (гаралт), кПа"],
    view: { pos: [0.2, 4.9, 13.0], target: [0.0, 3.0, -0.4] },
    reset() { seed = newSeed(); RN = rng(seed); recs = []; tgt = -1; tgtDone = false; p0c = p0T(); pbc = pbT(); buildNozzle(); solve(); sDirty = false; chartMode(); X.result(null); dirty = true; },
    onParam(k) {
      if (k === "ae") buildNozzle();
      if (k === "vis") fMat.uniforms.uMode.value = pMat.uniforms.uMode.value = P.vis === "sch" ? 1 : 0;
      if ((k === "pb" || k === "p0") && num(P.pb, 600) >= p0T()) X.note(k === "p0" && num(P.pb, 600) > p0T() ? `p_b > p₀ — арын даралтыг p₀ = ${p0T()} кПа-аар хязгаарлав (урсгалгүй)` : "p_b ≥ p₀ — урсгал үүсэхгүй");
      if (k === "ch" || k === "gas" || k === "ae") { solve(); chartMode(); }
      if (k === "gas" || k === "ae") tgtDone = false;
      if (k === "p0" && num(P.p0, 600) >= 300) X.step(0);
      sDirty = true; dirty = true;
    },
    onAction(k) {
      if (k === "rec") record(); else if (k === "task") newTask(); else if (k === "chk") checkTask(); else if (k === "eval") evaluate();
      else if (k === "clr") { recs = []; X.clearRows(); plotCur(); X.result(null); }
    },
    tick(dt, t) {
      dt = Math.min(dt, 0.05); fMat.uniforms.uT.value = pMat.uniforms.uT.value = o.reg ? t % 1000 : 0;
      const p0t = p0T(), pbt = pbT();
      let mv = false;
      if (Math.abs(p0t - p0c) > 0.05) { p0c += (p0t - p0c) * Math.min(1, dt / 0.35); mv = true; }
      if (Math.abs(pbt - pbc) > 0.05) { pbc += (pbt - pbc) * Math.min(1, dt / 0.5); mv = true; }
      wheel.rotation.z = -pbc / 120;
      if (mv) sDirty = true;   // хөдөлгөөн дууссаны дараа нэг удаа эцсийн шийд
      if ((mv && gS(dt)) || (sDirty && !mv)) { solve(); g0.set(p0c); gb.set(pbc); dirty = true; if (!mv) sDirty = false; }
      if (dirty && gB(dt)) { dirty = mv; drawScan(); drawBoard(); if (P.ch !== "mq") plotCur(); setL(lbl, `${REG[o.reg]} · p_b/p₀ = ${nf(pbc / Math.max(1, p0c), 3)}`); }
    },
    read() {
      return [["p₀", nf(p0c, 0), "кПа"], ["p_b", nf(pbc, 0), "кПа"], ["p_b/p₀", nf(pbc / Math.max(1, p0c), 3), ""], ["Горим", REG[o.reg] || "—", ""], ["ṁ", nf(mdMax(p0c) * o.mf * 1000, 2), "г/с"], ["M_e", nf(o.Me, 3), ""], ["x_s/L", o.reg === 2 ? nf(o.xs, 3) : "—", ""], ["T_e/T₀", nf(isT(o.Me || 0, gas().g), 3), ""]];
    },
    busy: () => Math.abs(pbT() - pbc) > 0.3 || Math.abs(p0T() - p0c) > 0.3,
    snap: () => ({ seed, recs: recs.slice(-40), tgt, tgtDone, p0c, pbc }),
    load(s) {
      if (!s || typeof s !== "object") return;
      const sd = num(s.seed, seed, 0, 2 ** 32) >>> 0; if (sd !== seed) { seed = sd; RN = rng(seed); }
      recs = cleanRecs(s.recs, [["p0", 0, 1000], ["pb", 0, 1000], ["pr", 0, 1], ["mf", 0, 1.1], ["md", 0, 1000], ["reg", 0, 5], ["xs", -1, 1]], 40).map((r) => ((r.reg = r.reg | 0), r));
      tgt = num(s.tgt, -1, -1, 1); tgtDone = !!s.tgtDone && tgt >= 0; p0c = num(s.p0c, p0c, 150, 900); pbc = num(s.pbc, pbc, 20, 900);
      if (String(aeV()) !== aeK) buildNozzle();
      solve(); plotCur(); sDirty = false; dirty = true;
    },
    dispose() { kill(nzG); fMat.dispose(); pMat.dispose(); glassM.dispose(); },
  };
  shadow(tank); shadow(recv);
  return I;
};

/* ======================= fem — машины эд ангийн хүчдэлийн төвлөрөл (CST / Q4) ======================= */
// Тор: блокуудын (Кунсын) интерполяц + давхцсан зангилааг нэгтгэх; гео: shaft — тэнхлэг тэгш хэмт (r, z), lug/brk — хавтгай хүчдэл (x, y), мм
const sgr = (t, k) => k > 1e-6 ? (Math.exp(k * t) - 1) / (Math.exp(k) - 1) : t;   // t = 0 тал руу нягтруулна
const sgr1 = (t, k) => 1 - sgr(1 - t, k);                                          // t = 1 тал руу
function meshB() {
  const xs = [], ys = [], map = new Map(), q = [];
  const node = (x, y) => { const k = Math.round(x * 2e3) + ":" + Math.round(y * 2e3); let i = map.get(k); if (i === undefined) { i = xs.length; xs.push(x); ys.push(y); map.set(k, i); } return i; };
  return { xs, ys, q, node,
    grid(nu, nv, fn) { const id = new Array((nu + 1) * (nv + 1)); for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = fn(i / nu, j / nv, i, j); id[j * (nu + 1) + i] = node(p[0], p[1]); }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = id[j * (nu + 1) + i], b = id[j * (nu + 1) + i + 1], c = id[(j + 1) * (nu + 1) + i + 1], d = id[(j + 1) * (nu + 1) + i];
        const ar = (xs[b] - xs[a]) * (ys[c] - ys[a]) - (xs[c] - xs[a]) * (ys[b] - ys[a]) + (xs[c] - xs[a]) * (ys[d] - ys[a]) - (xs[d] - xs[a]) * (ys[c] - ys[a]);
        if (Math.abs(ar) < 1e-12) continue; if (ar > 0) q.push(a, b, c, d); else q.push(a, d, c, b); } } };
}
const coons = (B, Tp, Lf, Rt) => (u, v) => { const b = B(u), t = Tp(u), l = Lf(v), r = Rt(v), p00 = B(0), p10 = B(1), p01 = Tp(0), p11 = Tp(1);
  return [0, 1].map((k) => (1 - v) * b[k] + v * t[k] + (1 - u) * l[k] + u * r[k] - ((1 - u) * (1 - v) * p00[k] + u * (1 - v) * p10[k] + (1 - u) * v * p01[k] + u * v * p11[k])); };
// шатлалт (гол эсвэл хавтгай савааны) хагас огтлол: s — «радиаль» (r эсвэл y), a — тэнхлэгийн (z эсвэл x) координат
// R1 = D/2, R2 = d/2, ρ — булангийн радиус, L1 — том хэсгийн урт (a < 0), L2 — жижиг хэсгийн урт мөрнөөс (a > 0); n — нягт, k — нягтруулалт
function stepMesh(R1, R2, rho, L1, L2, n, k) {
  const mb = meshB(), rB = R2 + rho, hF = Math.max(2.2 * rho, rho + 4), nr1 = 2 * n, nr2 = Math.max(2, Math.round(n * 0.8)), nz1 = n, nf = Math.max(3, n), nu = Math.max(3, Math.round(n * 1.4));
  mb.grid(nr1, nz1, (u, v) => [rB * sgr1(u, k * 0.6), -L1 * (1 - sgr1(v, k))]);
  mb.grid(nr2, nz1, (u, v) => [rB + (R1 - rB) * sgr(u, k * 0.6), -L1 * (1 - sgr1(v, k))]);
  const arcL = rho * Math.PI / 2, lin = hF - rho, tot = arcL + lin;
  const Rt = (v) => { const s = v * tot; if (s <= arcL) { const th = s / rho; return [rB - rho * Math.sin(th), rho - rho * Math.cos(th)]; } return [R2, rho + (s - arcL)]; };
  mb.grid(nr1, nf, coons((u) => [rB * sgr1(u, k * 0.6), 0], (u) => [R2 * sgr1(u, k * 0.6), hF], (v) => [0, hF * v], Rt));
  mb.grid(nr1, nu, (u, v) => [R2 * sgr1(u, k * 0.6), hF + (L2 - hF) * sgr(v, k * 0.8)]);
  return mb;
}
// тээглүүрт чихний баруун хагас: нүхний радиус a, толгойн радиус Ro (= H/2), хөлийн урт Ls
function lugMesh(a, Ro, Ls, n, k) {
  const mb = meshB(), m = n, nt = 4 * m, nr = 2 * n, nv = 2 * n;
  const rho = (th) => th >= 0 ? Ro : th >= -Math.PI / 4 ? Ro / Math.cos(th) : Ro / Math.abs(Math.sin(th));
  mb.grid(nr, nt, (u, v) => { const th = -Math.PI / 2 + v * Math.PI, r = a + (rho(th) - a) * sgr(u, k); return [r * Math.cos(th), r * Math.sin(th)]; });
  mb.grid(m, nv, (u, v, i) => [Ro * Math.tan(i * Math.PI / (4 * m)), -Ro - Ls * (1 - sgr1(v, k * 0.7))]);
  return mb;
}
// хавтгай хүчдэл ба тэнхлэг тэгш хэмт D матриц
function dMat(E, nu, axi) {
  if (!axi) { const c = E / (1 - nu * nu); return [c, c * nu, 0, 0, c * nu, c, 0, 0, 0, 0, c * (1 - nu) / 2, 0, 0, 0, 0, 0]; }
  const c = E / ((1 + nu) * (1 - 2 * nu));
  return [c * (1 - nu), c * nu, 0, c * nu, c * nu, c * (1 - nu), 0, c * nu, 0, 0, c * (1 - 2 * nu) / 2, 0, c * nu, c * nu, 0, c * (1 - nu)];
}
// D-ийн мөрийн дараалал: [σx(σr), σy(σz), τxy, σθ] — 4×4 (хавтгайд σθ = 0)
const GQ = 1 / Math.sqrt(3), GPX = [-GQ, GQ, GQ, -GQ], GPY = [-GQ, -GQ, GQ, GQ], NXI = [-1, 1, 1, -1], NET = [-1, -1, 1, 1];
// элементийн B-г тооцно (Q4: Гауссын цэг g, CST: тогтмол) → Bm[4×8], буцаах: жин (det·r эсвэл талбай·r̄)
function bQ4(xe, ye, xi, et, axi, Bm) {
  let j11 = 0, j12 = 0, j21 = 0, j22 = 0, r = 0; const dx = [0, 0, 0, 0], de = [0, 0, 0, 0], N = [0, 0, 0, 0];
  for (let i = 0; i < 4; i++) { dx[i] = NXI[i] * (1 + NET[i] * et) / 4; de[i] = NET[i] * (1 + NXI[i] * xi) / 4; N[i] = (1 + NXI[i] * xi) * (1 + NET[i] * et) / 4; j11 += dx[i] * xe[i]; j12 += dx[i] * ye[i]; j21 += de[i] * xe[i]; j22 += de[i] * ye[i]; r += N[i] * xe[i]; }
  const det = j11 * j22 - j12 * j21; if (!(Math.abs(det) > 1e-14)) return 0;
  Bm.fill(0);
  for (let i = 0; i < 4; i++) { const nx = (j22 * dx[i] - j12 * de[i]) / det, ny = (-j21 * dx[i] + j11 * de[i]) / det;
    Bm[0 * 8 + 2 * i] = nx; Bm[1 * 8 + 2 * i + 1] = ny; Bm[2 * 8 + 2 * i] = ny; Bm[2 * 8 + 2 * i + 1] = nx; if (axi) Bm[3 * 8 + 2 * i] = N[i] / Math.max(r, 1e-9); }
  return Math.abs(det) * (axi ? r : 1);
}
function bT3(xe, ye, axi, Bm) {
  const A2 = (xe[1] - xe[0]) * (ye[2] - ye[0]) - (xe[2] - xe[0]) * (ye[1] - ye[0]); if (!(Math.abs(A2) > 1e-14)) return 0; Bm.fill(0);
  const rb = (xe[0] + xe[1] + xe[2]) / 3;
  for (let i = 0; i < 3; i++) { const j = (i + 1) % 3, k = (i + 2) % 3, b = (ye[j] - ye[k]) / A2, c = (xe[k] - xe[j]) / A2;
    Bm[2 * i] = b; Bm[8 + 2 * i + 1] = c; Bm[16 + 2 * i] = c; Bm[16 + 2 * i + 1] = b; if (axi) Bm[24 + 2 * i] = 1 / (3 * Math.max(rb, 1e-9)); }
  return Math.abs(A2) / 2 * (axi ? rb : 1);
}
// FEM загвар: тор → CSR K (2×2 блок), ачаа, бэхэлгээ; CG-ийн ажлын массивууд
function femBuild(mb, tri, axi, E, nu) {
  const nn = mb.xs.length, x = Float64Array.from(mb.xs), y = Float64Array.from(mb.ys), Q = mb.q, nq = Q.length / 4;
  const nen = tri ? 3 : 4, ne = tri ? nq * 2 : nq, el = new Int32Array(ne * nen);
  for (let e = 0; e < nq; e++) { const a = Q[4 * e], b = Q[4 * e + 1], c = Q[4 * e + 2], d = Q[4 * e + 3];
    if (!tri) el.set([a, b, c, d], 4 * e); else if (e % 2) { el.set([a, b, c], 6 * e); el.set([a, c, d], 6 * e + 3); } else { el.set([a, b, d], 6 * e); el.set([b, c, d], 6 * e + 3); } }
  const adj = Array.from({ length: nn }, (_, i) => new Set([i]));
  for (let e = 0; e < ne; e++) for (let i = 0; i < nen; i++) for (let j = 0; j < nen; j++) adj[el[e * nen + i]].add(el[e * nen + j]);
  const nb = adj.map((s) => Int32Array.from([...s].sort((p, q) => p - q))), nd = 2 * nn, rp = new Int32Array(nd + 1);
  for (let i = 0; i < nn; i++) { rp[2 * i + 1] = rp[2 * i] + 2 * nb[i].length; rp[2 * i + 2] = rp[2 * i + 1] + 2 * nb[i].length; }
  const nnz = rp[nd], ci = new Int32Array(nnz), K = new Float64Array(nnz);
  for (let i = 0; i < nn; i++) for (let a = 0; a < 2; a++) { let p = rp[2 * i + a]; for (const j of nb[i]) { ci[p++] = 2 * j; ci[p++] = 2 * j + 1; } }
  const D = dMat(E, nu, axi), Bm = new Float64Array(32), DB = new Float64Array(32), ke = new Float64Array(64), xe = [0, 0, 0, 0], ye = [0, 0, 0, 0], nd8 = 2 * nen;
  for (let e = 0; e < ne; e++) {
    for (let i = 0; i < nen; i++) { xe[i] = x[el[e * nen + i]]; ye[i] = y[el[e * nen + i]]; }
    ke.fill(0);
    for (let g = 0; g < (tri ? 1 : 4); g++) {
      const w = tri ? bT3(xe, ye, axi, Bm) : bQ4(xe, ye, GPX[g], GPY[g], axi, Bm); if (!w) continue;
      for (let r = 0; r < 4; r++) for (let c = 0; c < nd8; c++) { let s = 0; for (let k = 0; k < 4; k++) s += D[r * 4 + k] * Bm[k * 8 + c]; DB[r * 8 + c] = s; }
      for (let i = 0; i < nd8; i++) for (let j = 0; j < nd8; j++) { let s = 0; for (let k = 0; k < 4; k++) s += Bm[k * 8 + i] * DB[k * 8 + j]; ke[i * nd8 + j] += s * w; }
    }
    for (let i = 0; i < nen; i++) { const ni = el[e * nen + i], L = nb[ni];
      for (let j = 0; j < nen; j++) { const nj = el[e * nen + j]; let p = 0; while (L[p] !== nj) p++;
        for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) K[rp[2 * ni + a] + 2 * p + b] += ke[(2 * i + a) * nd8 + 2 * j + b]; } }
  }
  return { nn, nd, x, y, el, nen, ne, tri, axi, rp, ci, K, D, F: new Float64Array(nd), fix: new Uint8Array(nd), u: new Float64Array(nd), nq };
}
// бэхэлгээг K-д хэрэгжүүлэх (мөр/багана тэглэж диагональ 1), CG-ийн төлөв бэлтгэх
function femBC(m) {
  const { rp, ci, K, fix, F, nd } = m;
  for (let i = 0; i < nd; i++) for (let p = rp[i]; p < rp[i + 1]; p++) { const j = ci[p]; if (fix[i] || fix[j]) K[p] = i === j ? 1 : 0; }
  for (let i = 0; i < nd; i++) if (fix[i]) F[i] = 0;
  const dg = new Float64Array(nd); for (let i = 0; i < nd; i++) for (let p = rp[i]; p < rp[i + 1]; p++) if (ci[p] === i) dg[i] = K[p];
  m.cg = { r: Float64Array.from(F), z: new Float64Array(nd), p: new Float64Array(nd), q: new Float64Array(nd), dg, it: 0, rz: 0, f2: 0, res: 1, done: false, max: Math.min(20000, 8 * nd) };
  m.u.fill(0); const c = m.cg; c.f2 = Math.sqrt(F.reduce((s, v) => s + v * v, 0)) || 1;
  for (let i = 0; i < nd; i++) { c.z[i] = c.r[i] / (dg[i] || 1); c.p[i] = c.z[i]; c.rz += c.r[i] * c.z[i]; }
}
// Якоби-урьдчилсан CG: maxIt давталт эсвэл хугацааны төсөв (мс) дуустал — UI-г гацаахгүйн тулд tick-д хуваана
function femCG(m, maxIt, ms = 1e9) {
  const c = m.cg, { rp, ci, K, nd, u } = m, t0 = performance.now(); if (c.done) return true;
  for (let n = 0; n < maxIt; n++) {
    let pq = 0;
    for (let i = 0; i < nd; i++) { let s = 0; for (let p = rp[i]; p < rp[i + 1]; p++) s += K[p] * c.p[ci[p]]; c.q[i] = s; pq += c.p[i] * s; }
    if (!(Math.abs(pq) > 1e-300)) { c.done = true; break; }
    const al = c.rz / pq; let rr = 0, rz = 0;
    for (let i = 0; i < nd; i++) { u[i] += al * c.p[i]; c.r[i] -= al * c.q[i]; rr += c.r[i] * c.r[i]; c.z[i] = c.r[i] / (c.dg[i] || 1); rz += c.r[i] * c.z[i]; }
    c.it++; c.res = Math.sqrt(rr) / c.f2;
    if (c.res < 1e-9 || c.it >= c.max || !Number.isFinite(c.res)) { c.done = true; break; }
    const be = rz / c.rz; c.rz = rz; for (let i = 0; i < nd; i++) c.p[i] = c.z[i] + be * c.p[i];
    if ((n & 7) === 7 && performance.now() - t0 > ms) break;
  }
  return c.done;
}
// зангилааны хүчдэл (Q4: Гауссын цэгээс экстраполяц, CST: тогтмол) → S[4·nn] = σx, σy, τxy, σθ, VM[nn], S1[nn]
function femStress(m, S, VM, S1) {
  const { nn, el, nen, ne, x, y, u, D, axi, tri } = m, cnt = new Float64Array(nn), Bm = new Float64Array(32), xe = [0, 0, 0, 0], ye = [0, 0, 0, 0], ue = new Float64Array(8), sg = new Float64Array(16), e4 = [0, 0, 0, 0];
  S.fill(0);
  for (let e = 0; e < ne; e++) {
    for (let i = 0; i < nen; i++) { const k = el[e * nen + i]; xe[i] = x[k]; ye[i] = y[k]; ue[2 * i] = u[2 * k]; ue[2 * i + 1] = u[2 * k + 1]; }
    const ng = tri ? 1 : 4;
    for (let g = 0; g < ng; g++) { tri ? bT3(xe, ye, axi, Bm) : bQ4(xe, ye, GPX[g], GPY[g], axi, Bm);
      for (let r = 0; r < 4; r++) { let s = 0; for (let c = 0; c < 2 * nen; c++) s += Bm[r * 8 + c] * ue[c]; e4[r] = s; }
      for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += D[r * 4 + k] * e4[k]; sg[g * 4 + r] = s; } }
    for (let i = 0; i < nen; i++) { const k = el[e * nen + i]; cnt[k]++;
      for (let r = 0; r < 4; r++) { let s = 0; if (tri) s = sg[r]; else for (let g = 0; g < 4; g++) s += (1 + 3 ** 0.5 * NXI[g] * NXI[i]) * (1 + 3 ** 0.5 * NET[g] * NET[i]) / 4 * sg[g * 4 + r]; S[4 * k + r] += s; } }
  }
  let vm = 0, s1m = -Infinity, at = 0;
  for (let k = 0; k < nn; k++) { const c = cnt[k] || 1, a = S[4 * k] /= c, b = S[4 * k + 1] /= c, t = S[4 * k + 2] /= c, h = S[4 * k + 3] /= c;
    const cc = (a + b) / 2, R = Math.hypot((a - b) / 2, t), p1 = cc + R, p2 = cc - R, p3 = axi ? h : 0;
    VM[k] = Math.sqrt(0.5 * ((p1 - p2) ** 2 + (p2 - p3) ** 2 + (p3 - p1) ** 2)); S1[k] = Math.max(p1, p3);
    if (VM[k] > vm) vm = VM[k]; if (S1[k] > s1m) { s1m = S1[k]; at = k; } }
  return { vm, s1: s1m, at };
}
// ачаа: ирмэгийн шугаман тархалттай (хэсэгчилсэн шугаман) зүтгэлт — нийцтэй зангилааны хүч (тэнхлэг тэгш хэмтэд r-ээр жинлэнэ)
function edgeLoad(m, a, b, ta, tb, dirx, diry, axi, th) {
  const L = Math.hypot(m.x[b] - m.x[a], m.y[b] - m.y[a]); let fa, fb;
  if (axi) { const ra = m.x[a], rb = m.x[b]; fa = L * (ta * (3 * ra + rb) + tb * (ra + rb)) / 12; fb = L * (ta * (ra + rb) + tb * (ra + 3 * rb)) / 12; }
  else { fa = L * (2 * ta + tb) / 6 * th; fb = L * (ta + 2 * tb) / 6 * th; }
  m.F[2 * a] += fa * dirx; m.F[2 * a + 1] += fa * diry; m.F[2 * b] += fb * dirx; m.F[2 * b + 1] += fb * diry;
}
// ирмэг дээрх зангилаануудыг (шүүлтүүрээр) координатаар эрэмбэлж буцаана
function edgeNodes(m, pred, key) { const o = []; for (let i = 0; i < m.nn; i++) if (pred(m.x[i], m.y[i])) o.push(i); return o.sort((p, q) => key(p) - key(q)); }
// Петерсоны муруйн тохируулга (Pilkey, Formulas for Stress, Strain and Structural Matrices; K = C1 + C2(2h/D) + C3(2h/D)² + C4(2h/D)³,
// h = (D − d)/2): shaft — дугуй шатлалт голын суналт, flatb — хавтгай шатлалт савааны гулзайлт. Лавлах (сургалтын) утга, ±5–25 %
function ktPet(kind, D, d, r) {
  const h = (D - d) / 2, q = h / r, s = Math.sqrt(q), t = 2 * h / D; let C;
  if (kind === "shaft") C = q <= 2 ? [0.926 + 1.157 * s - 0.099 * q, 0.012 - 3.036 * s + 0.961 * q, -0.302 + 3.977 * s - 1.744 * q, 0.365 - 2.098 * s + 0.878 * q]
    : [1.200 + 0.860 * s - 0.022 * q, -1.805 - 0.346 * s - 0.038 * q, 2.198 - 0.486 * s + 0.165 * q, -0.593 - 0.028 * s - 0.106 * q];
  else C = q <= 2 ? [1.006 + 0.967 * s + 0.013 * q, -0.270 - 2.372 * s + 0.708 * q, 0.662 + 1.157 * s - 0.908 * q, -0.405 + 0.249 * s - 0.200 * q]
    : [1.058 + 1.002 * s - 0.038 * q, -3.652 + 1.639 * s - 0.436 * q, 6.170 - 5.687 * s + 1.175 * q, -2.558 + 3.046 * s - 0.701 * q];
  return C[0] + C[1] * t + C[2] * t * t + C[3] * t ** 3;
}
// загвар бүтээх: гео, элемент, нягт, нягтруулалт, харьцаа → {m, snom, ref, rN (ховилын радиус, мм), info}
const FGEO = { shaft: "Шатлалт гол (тэнхлэг тэгш хэмт, суналт)", lug: "Тээглүүрт чих (lug): контакт даралт", brk: "Шатлалт кронштейн (хавтгай, гулзайлт)" };
const FLEV = { shaft: [3, 5, 7, 9, 12], lug: [2, 3, 4, 6, 8], brk: [3, 5, 7, 9, 12] };
function femModel(geo, tri, lev, k, rf, dh) {
  const E = 206e3, nu = 0.3, S0 = 100, TH = 10; let mb, m, ref = NaN, rN, snom = S0, axi = false, dims;
  const n = FLEV[geo][clamp(lev | 0, 1, 5) - 1];
  if (geo === "lug") {
    const Ro = 20, a = clamp(dh, 0.25, 0.65) * Ro, Ls = 40; mb = lugMesh(a, Ro, Ls, n, k); m = femBuild(mb, tri, false, E, nu);
    // хагас загварт P/2: σ_net = P/((H − d)·t) = 100 МПа; K нь 1 мм зузаантай тул зангилааны хүчийг t-д хуваана
    const P2 = S0 * (Ro - a) * TH;
    for (let i = 0; i < m.nn; i++) { if (Math.abs(m.x[i]) < 1e-6) m.fix[2 * i] = 1; if (m.y[i] < -Ro - Ls + 1e-6) m.fix[2 * i + 1] = 1; }
    const hole = edgeNodes(m, (xx, yy) => Math.abs(Math.hypot(xx, yy) - a) < 1e-5 && yy > -1e-6, (i) => Math.atan2(m.y[i], m.x[i]));
    const p0 = 2 * (2 * P2) / (Math.PI * a * TH); let sum = 0;
    for (let j = 0; j + 1 < hole.length; j++) { const A = hole[j], B = hole[j + 1], ta = Math.atan2(m.y[A], m.x[A]), tb = Math.atan2(m.y[B], m.x[B]), tm = (ta + tb) / 2, f = p0 * Math.sin(tm) * a * (tb - ta) * TH;
      m.F[2 * A] += f / 2 * Math.cos(tm); m.F[2 * A + 1] += f / 2 * Math.sin(tm); m.F[2 * B] += f / 2 * Math.cos(tm); m.F[2 * B + 1] += f / 2 * Math.sin(tm); sum += f * Math.sin(tm); }
    const cf = P2 / TH / (sum || 1); for (const i of hole) { m.F[2 * i] *= cf; m.F[2 * i + 1] *= cf; }
    rN = a; ref = 2 + (1 - a / Ro) ** 3; dims = { Ro, a, Ls, H: 2 * Ro, d: 2 * a, P: 2 * P2 };
  } else {
    axi = geo === "shaft"; const D = axi ? 45 : 60, d = axi ? 30 : 40, R1 = D / 2, R2 = d / 2, rho = clamp(rf, 0.02, 0.3) * d, L1 = axi ? 45 : 60, L2 = axi ? 45 : 80;
    mb = stepMesh(R1, R2, rho, L1, L2, n, k);
    if (!axi) {   // хавтгай (s = y, a = x): координатыг сольж (тусгал) дөрвөлжингүүдийг CCW болгоно — K-г угсрахаас өмнө
      const t = mb.xs.slice(); mb.xs.splice(0, t.length, ...mb.ys); mb.ys.splice(0, t.length, ...t);
      for (let e = 0; e < mb.q.length; e += 4) { const b = mb.q[e + 1]; mb.q[e + 1] = mb.q[e + 3]; mb.q[e + 3] = b; }
    }
    m = femBuild(mb, tri, axi, E, nu);
    if (axi) {   // (r, z): тэнхлэг дээр u_r = 0, доод нүүр u_z = 0, дээд нүүрэнд σ_z = σ₀
      for (let i = 0; i < m.nn; i++) { if (m.x[i] < 1e-6) m.fix[2 * i] = 1; if (m.y[i] < -L1 + 1e-6) m.fix[2 * i + 1] = 1; }
      const top = edgeNodes(m, (xx, yy) => yy > L2 - 1e-6, (i) => m.x[i]); for (let j = 0; j + 1 < top.length; j++) edgeLoad(m, top[j], top[j + 1], S0, S0, 0, 1, true, 1);
    } else {     // хавтгай: y = 0 — саармаг тэнхлэг (антисимметр: u_x = 0), x = −L1 — бэхэлсэн нүүр (u_x = 0), нэг зангилаанд v = 0
      for (let i = 0; i < m.nn; i++) { if (m.y[i] < 1e-6) m.fix[2 * i] = 1; if (m.x[i] < -L1 + 1e-6) m.fix[2 * i] = 1; }
      let c0 = 0; for (let i = 0; i < m.nn; i++) if (m.x[i] < -L1 + 1e-6 && m.y[i] < 1e-6) c0 = i; m.fix[2 * c0 + 1] = 1;
      const end = edgeNodes(m, (xx) => xx > L2 - 1e-6, (i) => m.y[i]); for (let j = 0; j + 1 < end.length; j++) { const A = end[j], B = end[j + 1]; edgeLoad(m, A, B, S0 * m.y[A] / R2, S0 * m.y[B] / R2, 1, 0, false, 1); }
    }
    rN = rho; ref = ktPet(axi ? "shaft" : "flatb", D, d, rho); dims = { D, d, rho, L1, L2 };
  }
  return { m, snom, ref, rN, axi, dims, n, geo };
}
// Ричардсоны экстраполяц ба GCI (Roache; Celik нар, 2008): h₁ < h₂ < h₃ (нарийнаас бүдүүн), f — K_t
function gci3(h1, h2, h3, f1, f2, f3) {
  const r21 = h2 / h1, r32 = h3 / h2, e21 = f2 - f1, e32 = f3 - f2;
  if (!(r21 > 1.01 && r32 > 1.01) || Math.abs(e21) < 1e-9) return { p: NaN, fext: f1, gci: 0, osc: false, r21, r32, asr: NaN };
  const s = Math.sign(e32 / e21) || 1; let p = Math.abs(Math.log(Math.abs(e32 / e21))) / Math.log(r21);
  for (let i = 0; i < 40; i++) { const q = Math.log(Math.abs((r21 ** p - s) / (r32 ** p - s))), pn = Math.abs(Math.log(Math.abs(e32 / e21)) + q) / Math.log(r21); if (!Number.isFinite(pn)) break; p = clamp(pn, 0.2, 8); }
  const rp = r21 ** p, fext = (rp * f1 - f2) / (rp - 1), ea = Math.abs((f1 - f2) / f1), gci = 1.25 * ea / (rp - 1);
  // бүдүүн хосын GCI₃₂ ба асимптот мужийн шалгалт GCI₃₂/(r₂₁ᵖ·GCI₂₁) ≈ 1 (Roache)
  const g32 = 1.25 * Math.abs((f2 - f3) / f2) / (r32 ** p - 1), asr = gci > 0 ? g32 / (rp * gci) : NaN;
  return { p, fext, gci, osc: s < 0, r21, r32, asr };
}
// материал (Shigley-ийн хүснэгтийн төрлийн утга — сургалтын): S_u, S_y (МПа), S_e' (МПа, null → 0.5·S_u), Петерсоны a (мм, null → ганы томьёо)
const FMAT2 = { s1045: { n: "AISI 1045 хүйтэн татсан", Su: 625, Sy: 530, Se: null, a: null }, s4140: { n: "AISI 4140 сайжруулсан", Su: 1020, Sy: 860, Se: null, a: null }, al7075: { n: "Al 7075-T6", Su: 572, Sy: 503, Se: 159, a: 0.51 } };
const FSURF = { gr: ["Нунтагласан", 1.58, -0.085], mc: ["Боловсруулсан / хүйтэн татсан", 4.51, -0.265], hr: ["Халуун цувисан", 57.7, -0.718] };

M.fem = (X) => {
  const P = X.p, BX = -2.0;
  let R = null, solving = false, solved = false, res = null, recs = [], gres = null, fres = null, builtKey = "", dirty = true, nT = 0, umax = 0;
  let fromLoad = false, rbT = 0;   // хамтрагчаас эхэлсэн бодолт (мөр, бүртгэл давхардуулахгүй); гулсуурын дахин барилтын debounce (с)
  let S = null, VM = null, S1 = null, posA = null, posB = null, colA = null, wA = null, wB = null, edges = null;
  const fg = new T.Group(); X.add(fg, BX, 0, 0.2); const ctx = new T.Group(); fg.add(ctx);
  const vcM = keep(new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, toneMapped: false }));
  const wM = keep(new T.LineBasicMaterial({ color: X.col("#0f172a"), transparent: true, opacity: 0.55 }));
  const ghostM = keep(own(X, "#9aa6b2", { m: 0.6, r: 0.35, side: true }));
  let meshA = null, meshB2 = null, lineA = null, lineB = null;
  const arr = [arrow2(X, "#dc2626", 0.9), arrow2(X, "#dc2626", 0.9), arrow2(X, "#dc2626", 0.9)]; arr.forEach((a) => fg.add(a.g));
  X.add(X.rbox(6.4, 0.9, 3.0, 0.08, "#334155", { r: 0.6 }), BX, 0, 0);
  const ws = X.monitor({ w: 3.0, h: 1.9 }); X.add(ws.g, -6.0, 0.9, 0.9, 0.45); X.tag(ws.g, "Ажлын станц: CG шийдэгчийн явц ба үлдэгдэл");
  const bd = board(X, 5.4, 3.1, { y: 3.6, px: 1024 }); X.add(bd.g, 4.5, 0, -2.6, -0.3); X.tag(bd.g, "Самбар: K_t-ийн торны нийлэлт ба Гудманы диаграмм");
  const lbl = X.label("", [BX, 6.6, 0], { cls: "big" });
  const cfgKey = () => [P.geo, P.geo === "lug" ? "d" + num(P.dh, 0.5) : "r" + num(P.rf, 0.1)].join("|");
  const fullKey = () => [cfgKey(), P.el, P.lev, P.bias].join("|");
  const SCL = () => P.geo === "brk" ? 0.042 : 0.052;
  function build() {
    const geo = okey(FGEO, P.geo, "shaft"), tri = P.el === "cst", lev = clamp(num(P.lev, 2) | 0, 1, 5), k = num(P.bias, 1.5, 0, 3);
    R = femModel(geo, tri, lev, k, num(P.rf, 0.1, 0.03, 0.25), num(P.dh, 0.5, 0.3, 0.65)); femBC(R.m); solving = false; solved = false; res = null; builtKey = fullKey();
    const m = R.m, nn = m.nn; S = new Float64Array(4 * nn); VM = new Float64Array(nn); S1 = new Float64Array(nn);
    [meshA, meshB2, lineA, lineB].forEach((o) => { if (o) { o.geometry.dispose(); fg.remove(o); } });
    posA = new Float32Array(nn * 3); posB = new Float32Array(nn * 3); colA = new Float32Array(nn * 3).fill(0.62);
    const idx = []; for (let e = 0; e < m.ne; e++) { const o = e * m.nen, el = m.el; if (m.nen === 3) idx.push(el[o], el[o + 1], el[o + 2]); else idx.push(el[o], el[o + 1], el[o + 2], el[o], el[o + 2], el[o + 3]); }
    const eset = new Set(), eL = []; for (let e = 0; e < m.ne; e++) for (let i = 0; i < m.nen; i++) { const a = m.el[e * m.nen + i], b = m.el[e * m.nen + (i + 1) % m.nen], key = a < b ? a * 65536 + b : b * 65536 + a; if (!eset.has(key)) { eset.add(key); eL.push(a, b); } }
    edges = Int32Array.from(eL); wA = new Float32Array(edges.length * 3); wB = new Float32Array(edges.length * 3);
    const ia = new T.BufferAttribute(Uint32Array.from(idx), 1), ca = new T.BufferAttribute(colA, 3).setUsage(T.DynamicDrawUsage);
    const gA = new T.BufferGeometry(); gA.setAttribute("position", new T.BufferAttribute(posA, 3).setUsage(T.DynamicDrawUsage)); gA.setAttribute("color", ca); gA.setIndex(ia);
    const gB = new T.BufferGeometry(); gB.setAttribute("position", new T.BufferAttribute(posB, 3).setUsage(T.DynamicDrawUsage)); gB.setAttribute("color", ca); gB.setIndex(ia);
    meshA = new T.Mesh(gA, vcM); meshB2 = new T.Mesh(gB, vcM); [meshA, meshB2].forEach((o) => { o.frustumCulled = false; o.renderOrder = 2; fg.add(o); });
    const lA = new T.BufferGeometry(); lA.setAttribute("position", new T.BufferAttribute(wA, 3).setUsage(T.DynamicDrawUsage)); const lB = new T.BufferGeometry(); lB.setAttribute("position", new T.BufferAttribute(wB, 3).setUsage(T.DynamicDrawUsage));
    lineA = new T.LineSegments(lA, wM); lineB = new T.LineSegments(lB, wM); [lineA, lineB].forEach((o) => { o.frustumCulled = false; o.renderOrder = 3; fg.add(o); });
    X.tag(meshA, `FEM тор: ${m.ne} ${tri ? "CST" : "Q4"} элемент, ${m.nn} зангилаа, ${m.nd} чөлөөний зэрэг — дарж шийднэ`, () => I.onAction("solve"));
    umax = 0; placeViz(); upd(); dirty = true;
  }
  // эд анги ба 3D орчин (гео, харьцаа өөрчлөгдөхөд л дахин барина)
  let ctxKey = "";
  function placeViz() {
    const s = SCL(), geo = R.geo, dm = R.dims; fg.scale.set(s, s, s);
    fg.position.set(BX + (geo === "brk" ? -0.3 : 0), geo === "shaft" ? 0.92 + 51 * s : geo === "lug" ? 0.92 + 66 * s : 3.3, 0.2);
    const ck = cfgKey(); if (ck === ctxKey) return; ctxKey = ck;
    for (const c of ctx.children.slice()) kill(c);
    const add = (o, x, y, z) => { o.position.set(x, y, z); ctx.add(o); return o; };
    if (geo === "shaft") {
      const pts = [[0.01, -dm.L1], [dm.D / 2, -dm.L1], [dm.D / 2, 0]]; for (let i = 0; i <= 12; i++) { const th = i / 12 * Math.PI / 2; pts.push([dm.d / 2 + dm.rho - dm.rho * Math.sin(th), dm.rho - dm.rho * Math.cos(th)]); } pts.push([dm.d / 2, dm.L2], [0.01, dm.L2]);
      const lg = new T.LatheGeometry(pts.map(([a, b]) => new T.Vector2(a, b)), 48, Math.PI / 2, Math.PI); const sh = new T.Mesh(lg, ghostM); ctx.add(sh);
      X.tag(sh, `Шатлалт гол: D = ${dm.D}, d = ${dm.d}, r = ${nf(dm.rho, 2)} мм (r/d = ${nf(dm.rho / dm.d, 3)}) — огтлолын хагаст тэнхлэг тэгш хэмт FEM`);
      const base = add(new T.Mesh(new T.BoxGeometry(60, 6, 60), X.mat("#475569", { m: 0.4 })), 0, -dm.L1 - 3, 0); X.tag(base, "Тулгуур: доод нүүрэнд u_z = 0 (тэгш хэмийн хавтгай)");
      [-9, 0, 9].forEach((x, i) => arr[i].set(x, dm.L2 + 2, 0, 1, 14));
    } else if (geo === "lug") {
      const pin = add(new T.Mesh(new T.CylinderGeometry(dm.a * 0.97, dm.a * 0.97, 34, 32), X.mat("#9ca3af", { m: 0.85, r: 0.25 })), 0, 0, 0); pin.rotation.x = Math.PI / 2; X.tag(pin, `Тээглүүр Ø${nf(dm.d, 1)} мм (нягт суулт): даралт p(θ) = p₀·sin θ нүхний дээд хагаст`);
      const rod = add(new T.Mesh(new T.BoxGeometry(14, 34, 46), X.mat("#64748b", { m: 0.5 })), 0, dm.Ro + 24, 0); X.tag(rod, "Сэрээ (clevis): P хүчийг тээглүүрээр дамжуулна");
      [-1, 1].forEach((sz) => add(new T.Mesh(new T.BoxGeometry(14, 48, 6), X.mat("#64748b", { m: 0.5 })), 0, dm.Ro / 2 + 3, sz * 20));
      const base = add(new T.Mesh(new T.BoxGeometry(60, 6, 40), X.mat("#475569", { m: 0.4 })), 0, -dm.Ro - dm.Ls - 3, 0); X.tag(base, "Хөлийн бэхэлгээ: v = 0; x = 0 — тэгш хэмийн тэнхлэг (u = 0)");
      arr[0].set(0, dm.Ro + 42, 0, 1, 16); arr[1].g.visible = arr[2].g.visible = false;
    } else {
      const wall = add(new T.Mesh(new T.BoxGeometry(8, 100, 50), X.mat("#64748b", { m: 0.3, r: 0.7 })), -dm.L1 - 4, 0, 0); X.tag(wall, "Бэхэлсэн нүүр (x = −60 мм): хавтгай хэвээр (u = 0)");
      const t1 = add(new T.Mesh(new T.TorusGeometry(dm.d / 2 + 6, 1.6, 8, 40, Math.PI * 0.9), X.mat("#dc2626", { e: "#dc2626", ei: 0.3 })), dm.L2 + 2, 0, 0); t1.rotation.z = -Math.PI * 0.45;
      X.tag(t1, `Гулзайлтын момент M: σ_ном = 6M/(t·d²) = 100 МПа (d = ${dm.d}, t = 10 мм)`);
      arr[0].set(dm.L2 + 1, dm.d / 4, 1, 0, 12); arr[1].set(dm.L2 + 1, -dm.d / 4, -1, 0, 12); arr[2].g.visible = false;
    }
    if (geo === "shaft") arr.forEach((a) => (a.g.visible = true)); else if (geo === "brk") arr[0].g.visible = arr[1].g.visible = true; else arr[0].g.visible = true;
  }
  // хэв гажилт (томруулсан) ба толин хувь: гол/чих — x → −x тусгал, кронштейн — антисимметр (x − u, −y + v)
  function upd() {
    const m = R.m, kd = num(P.kd, 1, 0, 3), Lc = R.geo === "brk" ? 140 : 90, sc = umax > 0 ? kd * 0.05 * Lc / umax : 0, brk = R.geo === "brk";
    for (let i = 0; i < m.nn; i++) { const u = m.u[2 * i] * sc, v = m.u[2 * i + 1] * sc, x = m.x[i], y = m.y[i];
      posA[3 * i] = x + u; posA[3 * i + 1] = y + v; posA[3 * i + 2] = 0.3;
      if (brk) { posB[3 * i] = x - u; posB[3 * i + 1] = -y + v; } else { posB[3 * i] = -(x + u); posB[3 * i + 1] = y + v; } posB[3 * i + 2] = 0.3; }
    for (let j = 0; j < edges.length; j++) { const k = edges[j]; for (let c = 0; c < 3; c++) { wA[3 * j + c] = posA[3 * k + c] + (c === 2 ? 0.2 : 0); wB[3 * j + c] = posB[3 * k + c] + (c === 2 ? 0.2 : 0); } }
    meshA.geometry.attributes.position.needsUpdate = meshB2.geometry.attributes.position.needsUpdate = true; lineA.geometry.attributes.position.needsUpdate = lineB.geometry.attributes.position.needsUpdate = true;
    lineA.visible = lineB.visible = P.wire !== false;
  }
  function colorize() {
    const m = R.m, F_ = P.fld === "s1" ? S1 : VM, o = [0, 0, 0]; let mx = 1e-9; for (let i = 0; i < m.nn; i++) mx = Math.max(mx, F_[i]);
    for (let i = 0; i < m.nn; i++) { heatS(F_[i] / mx, o); colA[3 * i] = o[0] * o[0]; colA[3 * i + 1] = o[1] * o[1]; colA[3 * i + 2] = o[2] * o[2]; }
    meshA.geometry.attributes.color.needsUpdate = true; res.fmax = mx;
  }
  function finish() {
    const m = R.m, st = femStress(m, S, VM, S1); umax = 0; for (let i = 0; i < m.nd; i++) umax = Math.max(umax, Math.abs(m.u[i]));
    res = { kt: st.s1 / R.snom, s1: st.s1, vm: st.vm, it: m.cg.it, resd: m.cg.res, dof: m.nd, ne: m.ne, at: st.at, fmax: 1 };
    solving = false; solved = true; colorize(); upd();
    if (fromLoad) { fromLoad = false; plotC(); dirty = true; return; }   // удирдагч мөр, бүртгэлийг аль хэдийн илгээсэн
    const q = { key: cfgKey(), el: P.el === "cst" ? 1 : 0, lev: clamp(num(P.lev, 2) | 0, 1, 5), k: num(P.bias, 1.5, 0, 3), dof: m.nd, kt: +res.kt.toFixed(4), it: m.cg.it };
    recs = recs.filter((r) => !(r.key === q.key && r.el === q.el && r.lev === q.lev && r.k === q.k)); recs.push(q); if (recs.length > 60) recs.shift();
    X.row([R.geo === "shaft" ? "гол" : R.geo === "lug" ? "чих" : "кронш.", P.el === "cst" ? "CST" : "Q4", String(q.lev), nf(q.k, 1), String(q.dof), String(q.it), nf(res.s1, 1), nf(res.kt, 3), nf(R.ref, 3), nf((res.kt / R.ref - 1) * 100, 1)]);
    X.step(0); const D = recs.filter((r) => r.key === q.key); if (new Set(D.filter((r) => r.el === q.el).map((r) => r.lev)).size >= 3) X.step(1); if (D.some((r) => r.k >= 1.5) && D.some((r) => r.k < 0.5)) X.step(2);
    plotC(); dirty = true;
  }
  function plotC() { const D = recs.filter((r) => r.key === cfgKey()); [0, 1].forEach((e) => X.plotSet(e, D.filter((r) => r.el === e).sort((a, b) => a.dof - b.dof).map((r) => [r.dof, r.kt]))); X.chartCfg({ lines: [{ y: R ? R.ref : 2, n: R && R.geo === "lug" ? "нээлттэй нүх (Хейвуд)" : "Петерсон", c: "#16a34a" }] }); }
  function doGci() {
    const e = P.el === "cst" ? 1 : 0, k = num(P.bias, 1.5, 0, 3), D = recs.filter((r) => r.key === cfgKey() && r.el === e && r.k === k).sort((a, b) => b.dof - a.dof);
    if (D.length < 3) { X.note("GCI-д ижил элемент ба нягтруулалттай дор хаяж 3 өөр нягттай шийд хэрэгтэй (жишээ нь нягт 3, 4, 5)", true); return; }
    const [f1, f2, f3] = D, h = (r) => 1 / Math.sqrt(r.dof), G = gci3(h(f1), h(f2), h(f3), f1.kt, f2.kt, f3.kt); gres = { key: cfgKey(), e, k, ...G, f1: f1.kt };
    X.step(3); X.step(4); dirty = true;
    const rOk = G.r21 >= 1.3 && G.r32 >= 1.3;
    X.result(`<b>Торны нийлэлт (${e ? "CST" : "Q4"}, k = ${k}):</b> DOF ${f3.dof} → ${f2.dof} → ${f1.dof}: K<sub>t</sub> = ${nf(f3.kt, 3)} → ${nf(f2.kt, 3)} → ${nf(f1.kt, 3)}.<br>` +
      `Торны алхмын харьцаа r₂₁ = h₂/h₁ = ${nf(G.r21, 2)}, r₃₂ = ${nf(G.r32, 2)} ${rOk ? "(Celik: r ≥ 1.3 ✓)" : "— <b>Celik 2008: r ≥ 1.3 байх ёстой</b>, нягтын шатыг алгасч сонгоно уу"}.<br>` +
      (Number.isFinite(G.p) ? `Ажиглагдсан нийлэлтийн эрэмбэ p = ${nf(G.p, 2)}${G.osc ? " (хэлбэлзэлтэй нийлэлт)" : ""}; Ричардсон: K<sub>t,∞</sub> ≈ <b>${nf(G.fext, 3)}</b>; GCI<sub>нарийн</sub> = ${nf(G.gci * 100, 2)} % ${G.gci < 0.03 ? "— тор хангалттай." : "— цааш нягтруулна уу (зорилт &lt; 3 %)."} Асимптот муж: GCI₃₂/(r₂₁ᵖ·GCI₂₁) = ${nf(G.asr, 3)} ${Math.abs(G.asr - 1) < 0.1 ? "≈ 1 ✓" : "(1-ээс хол — тор асимптот мужид ороогүй)"}.<br>` : "Нийлэлтийн эрэмбийг тодорхойлох боломжгүй (утгууд бараг ижил).<br>") +
      `Лавлах: ${R.geo === "lug" ? `нээлттэй нүхний Хейвуд K<sub>tn</sub> = 2 + (1 − d/H)³ = ${nf(R.ref, 3)} — тээглүүрийн контакт даралт хүчдэлийг ${nf(G.fext / R.ref, 2)} дахин өсгөж байна (Фрохт–Хиллийн туршилтын дүгнэлттэй нийцнэ).` :
        `Петерсон/Пилки ${nf(R.ref, 3)} → зөрүү ${nf((G.fext / R.ref - 1) * 100, 1)} %. ${R.geo === "shaft" ? "Дугуй голын суналтын Петерсоны муруй хавтгай загвараас Нейберийн хувиргалтаар гаргасан тул 10–25 % бага гардгийг Типтон нар (1996), Нода нар FEM/BFM-ээр харуулсан." : "Хавтгай шатлалт савааны гулзайлтад FEM ба Петерсон сайн нийцдэг."}`}`);
  }
  function fatigue() {
    if (!solved) { X.note("Эхлээд FEM-ээр шийдэж K_t-г олно уу", true); return; }
    const mt = FMAT2[okey(FMAT2, P.mat, "s1045")], sf = FSURF[okey(FSURF, P.fin, "mc")], Kt = gres && gres.key === cfgKey() && Number.isFinite(gres.fext) ? gres.fext : res.kt;
    const rN = R.rN, a = mt.a ?? 0.0254 * (2070 / mt.Su) ** 1.8, q = 1 / (1 + a / rN), Kf = 1 + q * (Kt - 1), bend = R.geo === "brk";
    const ka = sf[1] * mt.Su ** sf[2], kb = bend ? 1.24 * (0.808 * Math.sqrt(40 * 10)) ** -0.107 : 1, kc = bend ? 1 : 0.85, Se0 = mt.Se ?? Math.min(0.5 * mt.Su, 700), Se = ka * kb * kc * Se0;
    const smx = num(P.smax, 150, 10, 500), Rr = num(P.rr, 0, -1, 0.8), sa0 = smx * (1 - Rr) / 2, sm0 = smx * (1 + Rr) / 2, sa = Kf * sa0, sm = Kf * Math.max(0, sm0);
    const nf_ = 1 / (sa / Se + sm / mt.Su), ny = mt.Sy / (sa + sm);
    fres = { Se, Su: mt.Su, Sy: mt.Sy, sa, sm, nf: nf_, ny, Kf, q, Kt }; X.step(5); dirty = true;
    const D = recs.filter((r) => r.key === cfgKey()); let sc = 40; const bad = [];
    if (new Set(D.map((r) => r.lev)).size >= 3) sc += 15; else bad.push("торны нийлэлт (≥ 3 нягт) хийгээгүй");
    if (gres && gres.key === cfgKey() && gres.r21 >= 1.3 && gres.r32 >= 1.3) sc += 10; else bad.push("GCI-ийн торны алхмын харьцаа r ≥ 1.3 (Celik 2008) хангагдаагүй");
    if (D.some((r) => r.k >= 1.5) && D.some((r) => r.k < 0.5)) sc += 10; else bad.push("орон нутгийн нягтруулалтын нөлөөг шалгаагүй");
    if (gres && gres.key === cfgKey() && gres.gci < 0.03) sc += 25; else bad.push("GCI < 3 % хүрээгүй эсвэл тооцоогүй");
    X.result(`<b>Ядаргааны нөөц (${esc(mt.n)}, ${esc(sf[0])}):</b>` + tbl(["Хэмжигдэхүүн", "Утга"], [["K<sub>t</sub> " + (Kt === res.kt ? "(одоогийн тор)" : "(Ричардсон)"), nf(Kt, 3)], [`Петерсоны q = 1/(1 + a/r), a = ${nf(a, 3)} мм, r = ${nf(rN, 2)} мм`, nf(q, 3)], ["K<sub>f</sub> = 1 + q(K<sub>t</sub> − 1)", nf(Kf, 3)],
      [`S<sub>e</sub> = k<sub>a</sub>k<sub>b</sub>k<sub>c</sub>·S<sub>e</sub>' = ${nf(ka, 3)}·${nf(kb, 3)}·${nf(kc, 2)}·${nf(Se0, 0)}`, nf(Se, 0) + " МПа"], [`σ<sub>a</sub>, σ<sub>m</sub> (K<sub>f</sub>·нэрлэсэн, R = ${nf(Rr, 1)})`, `${nf(sa, 1)}, ${nf(sm, 1)} МПа`],
      ["Гудман n<sub>f</sub> = 1/(σ<sub>a</sub>/S<sub>e</sub> + σ<sub>m</sub>/S<sub>u</sub>)", `<b>${nf(nf_, 2)}</b>`], ["Лангер (урсалт) n<sub>y</sub> = S<sub>y</sub>/(σ<sub>a</sub> + σ<sub>m</sub>)", nf(ny, 2)]]) +
      `${nf_ < 1 ? "<b>Хязгаарлагдмал насжилт</b> — ховилын радиусыг ихэсгэх, гадаргууг нунтаглах, эсвэл ачааг бууруулна." : nf_ < 1.5 ? "Нөөц бага (машины эд ангид ихэвчлэн n ≥ 1.5)." : "Хязгааргүй насжилтын нөөц хангалттай."} ` +
      (bad.length ? `<b>Дутуу:</b> ${esc(bad.join("; "))}. ` : "") + `<b>Оноо: ${clamp(sc, 0, 100)}/100.</b>`);
  }
  function drawBoard() {
    const D = recs.filter((r) => r.key === cfgKey());
    bd.scr.set((c, W, H) => {
      txt(c, FGEO[R.geo], 16, 24, { f: F(22, 800), mw: 500 }); txt(c, "Гудманы диаграмм", 530, 24, { f: F(22, 800) });
      const S_ = [0, 1].map((e) => ({ pts: D.filter((r) => r.el === e).sort((a, b) => a.dof - b.dof).map((r) => [r.dof, r.kt]), c: e ? "#f59e0b" : "#2563eb", dots: 6 }));
      if (gres && gres.key === cfgKey() && Number.isFinite(gres.fext)) S_.push({ pts: [[100, gres.fext], [4000, gres.fext]], c: "#7c3aed", w: 2, dash: [6, 5] });
      gplot(c, 6, 44, 500, H - 140, S_, { lx: true, xr: [100, 4000], xl: "DOF (log)", yl: "K_t", lines: [{ y: R.ref, c: "#16a34a" }], fs: 16 });
      txt(c, "● Q4", 70, H - 80, { f: F(18, 800), c: "#2563eb" }); txt(c, "● CST", 150, H - 80, { f: F(18, 800), c: "#f59e0b" }); txt(c, R.geo === "lug" ? "— Хейвуд (нээлттэй нүх)" : "— Петерсон", 240, H - 80, { f: F(17, 700), c: "#16a34a" });
      if (fres) { const Su = fres.Su, sm = fres.sm, sa = fres.sa, ym = Math.max(fres.Se, sa) * 1.25;
        const gp = gplot(c, 520, 44, 494, H - 140, [{ pts: [[0, fres.Se], [Su, 0]], c: "#dc2626" }, { pts: [[0, fres.Sy], [fres.Sy, 0]], c: "#64748b", dash: [7, 5], w: 2 }, { pts: [[0, 0], [sm * fres.nf, sa * fres.nf]], c: "#94a3b8", w: 2 }, { pts: [[sm, sa]], c: "#2563eb", dots: 8, line: false }], { xr: [0, Su * 1.05], yr: [0, ym], xl: "σ_m, МПа", yl: "σ_a, МПа", fs: 16 });
        txt(c, `n_f = ${nf(fres.nf, 2)}  K_f = ${nf(fres.Kf, 2)}`, gp.X0 + 8, gp.Y0 + 16, { f: F(19, 800), c: "#0f172a", halo: "#fff" }); }
      else txt(c, "«Ядаргааны нөөц» товчоор тооцно", 540, 140, { f: F(18, 600), c: "#64748b" });
      const y0 = H - 40; for (let i = 0; i < 200; i++) { c.fillStyle = heatCss(i / 199); c.fillRect(16 + i * 2.5, y0, 2.6, 22); }
      txt(c, solved ? `${P.fld === "s1" ? "σ₁" : "σ_vm"}: 0 … ${nf(res.fmax, 0)} МПа (σ_ном = 100)` : "Шийдээгүй", 530, y0 + 11, { f: F(18, 700), c: "#334155" });
    });
  }
  function drawWs() {
    const c = ws.ctx, W = ws.W, H = ws.H, m = R.m; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    txt(c, "FEM ШИЙДЭГЧ · Якоби-CG", 24, 40, { f: F(34, 800), c: "#93c5fd" });
    const L_ = [`Элемент: ${m.tri ? "CST (тогтмол деформаци)" : "Q4 (2×2 Гаусс)"}${R.axi ? ", тэнхлэг тэгш хэмт" : ", хавтгай хүчдэл"}`, `Зангилаа ${m.nn}, элемент ${m.ne}, DOF ${m.nd}`, `CG давталт: ${m.cg.it} / ${m.cg.max}`, `Үлдэгдэл ‖r‖/‖F‖ = ${m.cg.res.toExponential(2)}`,
      solved ? `σ₁,max = ${nf(res.s1, 1)} МПа  →  K_t = ${nf(res.kt, 3)}` : solving ? "Бодож байна…" : "«Шийдэх» товчийг дарна уу"];
    L_.forEach((s, i) => txt(c, s, 24, 100 + i * 64, { f: FM(29, 700), c: i === 4 ? "#fde047" : "#e2e8f0", mw: W - 40 }));
    const bw = W - 48, f = clamp(Math.log10(1 / Math.max(1e-12, m.cg.res)) / 9, 0, 1); c.fillStyle = "#1e293b"; c.fillRect(24, H - 56, bw, 26); c.fillStyle = solved ? "#22c55e" : "#3b82f6"; c.fillRect(24, H - 56, bw * f, 26);
    ws.refresh();
  }
  const gW = gate(5);
  const I = {
    title: "Машины эд ангийн FEM: шатлалт гол, тээглүүрт чих — K_t, GCI-ийн баталгаажуулалт, ядаргааны нөөц",
    goal: "Машины эд ангийн гурван бодит зангилаа — <b>тэнхлэг тэгш хэмт шатлалт гол</b> (r, z), <b>тээглүүрт чих</b> (lug, тээглүүрийн контакт даралт p₀·sin θ) ба <b>гулзайлттай шатлалт кронштейн</b>-ий хүчдэлийн төвлөрөл K<sub>t</sub>-г FEM-ээр тодорхойлж, үр дүнгийн <b>тоон тодорхойгүй байдлыг</b> ASME V&amp;V 20 / Celik нар (2008)-ын журмаар баталгаажуулах: r ≥ 1.3 алхамтай гурван тор, ажиглагдсан эрэмбэ p, <b>Ричардсоны экстраполяц</b>, <b>GCI</b>, асимптот мужийн шалгалт; K<sub>t,∞</sub>-г Петерсон/Хейвудын лавлахтай тулгаж, ховилын мэдрэмж <b>K<sub>f</sub></b>, Марины коэффициентууд, <b>Гудман ба Лангерийн</b> шалгуураар ядаргааны нөөцийг тогтоох.",
    kit: ["FEM программ (дотоод): блок-торон үүсгэгч, CST/Q4, CSR хадгалалт, Якоби-урьдчилсан CG; GCI/Ричардсоны тооцоолуур", "Шатлалт гол D/d = 45/30 мм, r/d = 0.03–0.25 (суналт)", "Тээглүүрт чих (lug) H = 40 мм, t = 10 мм, тээглүүрийн голч d/H = 0.30–0.65", "Шатлалт кронштейн D/d = 60/40 мм, t = 10 мм (гулзайлт)", "Материал: AISI 1045, AISI 4140, Al 7075-T6 (сургалтын утга)"],
    theory: "<p><b>Элементүүд:</b> CST — шугаман шилжилт, тогтмол деформаци (B тогтмол, k = t·A·BᵀDB); Q4 — изопараметр, 2×2 Гауссын интеграл, хүчдэлийг Гауссын цэгээс зангилаа руу экстраполяц хийж дундажлана. Тэнхлэг тэгш хэмт загварт ε<sub>θ</sub> = u<sub>r</sub>/r нэмэгдэж, интегралыг r·dA-аар жинлэнэ. Хавтгай хүчдэл: D = E/(1 − ν²)[1 ν 0; ν 1 0; 0 0 (1 − ν)/2]. K·u = F-г Якоби-урьдчилсан хосмог градиентийн (CG) аргаар ‖r‖/‖F‖ &lt; 10⁻⁹ хүртэл бодно.</p>" +
      "<p><b>Хүчдэлийн төвлөрөл:</b> K<sub>t</sub> = σ<sub>max</sub>/σ<sub>ном</sub> (гол: σ<sub>ном</sub> = 4P/(πd²); кронштейн: 6M/(td²); чих: P/((H − d)t)). Петерсоны муруйн тохируулга (Pilkey): K<sub>t</sub> = C₁ + C₂(2h/D) + C₃(2h/D)² + C₄(2h/D)³, h = (D − d)/2, C<sub>i</sub> = f(√(h/r), h/r). Тэгш хэм: голд тэнхлэг дээр u<sub>r</sub> = 0; кронштейнд саармаг тэнхлэгт u<sub>x</sub> = 0 (антисимметр); чихэнд x = 0 дээр u = 0. Тээглүүрийн даралтыг p(θ) = p₀·sin θ (нягт суулт) гэж авна.</p>" +
      "<p><b>Тоон тодорхойгүй байдал (лабораторийн гол алхам):</b> h ~ DOF<sup>−1/2</sup>, гурван тор h₁ &lt; h₂ &lt; h₃, r = h<sub>бүдүүн</sub>/h<sub>нарийн</sub> ≥ 1.3 (Celik нар, 2008, J. Fluids Eng. 130); ажиглагдсан эрэмбэ p = |ln|ε₃₂/ε₂₁| + q(p)|/ln r₂₁ (давталтаар); Ричардсон K<sub>∞</sub> = (r<sup>p</sup>f₁ − f₂)/(r<sup>p</sup> − 1); GCI<sub>нарийн</sub> = 1.25·|f₁ − f₂|/|f₁|/(r<sup>p</sup> − 1) (Roache; ASME V&amp;V 20); асимптот муж: GCI₃₂ ≈ r₂₁<sup>p</sup>·GCI₂₁. Хэлбэлзэлтэй нийлэлт (ε₃₂/ε₂₁ &lt; 0) үед экстраполяц найдваргүй. Орон нутгийн нягтруулалт (геометр прогресс) ижил DOF-оор нарийвчлалыг өсгөнө; CST/Q4 нь зөвхөн бодогчийн сонголт.</p>" +
      "<p><b>Ядаргаа:</b> Петерсоны q = 1/(1 + a/r), ган: a = 0.0254·(2070/S<sub>u</sub>)<sup>1.8</sup> мм; K<sub>f</sub> = 1 + q(K<sub>t</sub> − 1). S<sub>e</sub> = k<sub>a</sub>k<sub>b</sub>k<sub>c</sub>·S<sub>e</sub>' (S<sub>e</sub>' = 0.5S<sub>u</sub> ган), k<sub>a</sub> = a·S<sub>u</sub><sup>b</sup>, k<sub>b</sub> = 1.24d<sub>e</sub><sup>−0.107</sup> (гулзайлт), k<sub>c</sub> = 0.85 (тэнхлэгийн ачаа). Гудман: σ<sub>a</sub>/S<sub>e</sub> + σ<sub>m</sub>/S<sub>u</sub> = 1/n; Лангер: σ<sub>a</sub> + σ<sub>m</sub> = S<sub>y</sub>/n. Материалын болон Марины тоонууд — сургалтын утга.</p>",
    safety: "FEM-ийн үр дүнг туршилтын (тензометр, фотоуян) өгөгдөл, гарын авлагын утгаар заавал баталгаажуулна; торны нийлэлтгүй «өнгөт зураг»-аар зохиомжийн шийдвэр гаргахгүй; хурц булан (r → 0) нь сингуляр — K<sub>t</sub> торыг нягтруулах тусам хязгааргүй өснө; ядаргааны тооцоонд найдвартай ажиллагааны (k<sub>e</sub>) ба температурын коэффициентыг стандарт (ISO, ГОСТ, DIN 743)-ын дагуу нэмж авна.",
    steps: ["Эд анги (гол, чих, кронштейн) ба элемент сонгож бүдүүн тор дээр шийднэ", "Торыг r ≥ 1.3 алхамтай дор хаяж 3 нягтаар бодож K_t-г бүртгэнэ", "Орон нутгийн нягтруулалтын (k) үр ашгийг ижил DOF-оор үнэлнэ", "Ричардсон/GCI (Celik 2008): p, K_t,∞, GCI < 3 %, асимптот мужийг тогтооно", "K_t,∞-г Петерсон / Хейвудын лавлахтай тулгана", "K_f, Марин, Гудман ба Лангераар ядаргааны нөөцийг тооцно"],
    params: [
      { k: "geo", n: "Эд анги", opts: [["shaft", "Шатлалт гол (суналт)"], ["lug", "Тээглүүрт чих (lug)"], ["brk", "Кронштейн (гулзайлт)"]], v: "shaft" },
      { k: "el", n: "Элемент", opts: [["q4", "Q4 изопараметр"], ["cst", "CST гурвалжин"]], v: "q4" },
      { k: "lev", n: "Торын нягт", u: "", min: 1, max: 5, step: 1, v: 2 },
      { k: "bias", n: "Орон нутгийн нягтруулалт k", u: "", min: 0, max: 3, step: 0.5, v: 0 },
      { k: "rf", n: "Булангийн радиус r/d (гол, кронштейн)", u: "", min: 0.03, max: 0.25, step: 0.01, v: 0.1 },
      { k: "dh", n: "Нүхний харьцаа d/H (чих)", u: "", min: 0.3, max: 0.65, step: 0.05, v: 0.5 },
      { k: "fld", n: "Өнгө", opts: [["vm", "фон Мизес σ_vm"], ["s1", "Гол хүчдэл σ₁"]], v: "vm" },
      { k: "kd", n: "Хэв гажилтын томруулалт", u: "×", min: 0, max: 3, step: 0.5, v: 1 },
      { k: "wire", n: "Торын шугам", bool: true, v: true },
      { k: "mat", n: "Материал", opts: Object.entries(FMAT2).map(([k, m]) => [k, m.n]), v: "s1045" },
      { k: "fin", n: "Гадаргуу", opts: Object.entries(FSURF).map(([k, v]) => [k, v[0]]), v: "mc" },
      { k: "smax", n: "Нэрлэсэн σ_max", u: "МПа", min: 20, max: 400, step: 10, v: 150 },
      { k: "rr", n: "Мөчлөгийн харьцаа R = σ_min/σ_max", u: "", min: -1, max: 0.8, step: 0.1, v: 0 },
    ],
    actions: [{ k: "solve", n: "Шийдэх (FEM)", icon: "play", pri: true }, { k: "gci", n: "Ричардсон / GCI", icon: "board" }, { k: "fat", n: "Ядаргааны нөөц", icon: "check" }, { k: "clr", n: "Бүртгэл цэвэрлэх", icon: "reset" }],
    chart: { x: "Чөлөөний зэрэг (DOF)", y: "K_t", type: "both", series: [{ n: "Q4", c: "#2563eb" }, { n: "CST", c: "#f59e0b" }] },
    cols: ["Эд анги", "Элемент", "Нягт", "k", "DOF", "CG", "σ₁max, МПа", "K_t (FEM)", "K_t (лавлах)", "Зөрүү, %"],
    view: { pos: [0.0, 5.0, 16.4], target: [0.0, 3.1, -0.3] },
    reset() { recs = []; gres = null; fres = null; ctxKey = ""; rbT = 0; fromLoad = false; build(); plotC(); X.result(null); },
    onParam(k) {
      // сонголт (гео, элемент) — шууд; гулсуур (нягт, k, r/d, d/H) — 150 мс debounce (чирэх бүрт тор дахин барихгүй)
      if (k === "geo" || k === "el") { rbT = 0; if (fullKey() !== builtKey) build(); }
      else if (k === "lev" || k === "bias" || k === "rf" || k === "dh") rbT = 0.15;
      if (k === "geo" || k === "rf" || k === "dh") { gres = null; fres = null; if (!rbT) plotC(); }
      if (k === "rf" && P.geo === "lug") X.note("r/d нь гол ба кронштейнд хамаарна (чихэнд d/H)");
      if (k === "dh" && P.geo !== "lug") X.note("d/H нь зөвхөн чихэнд хамаарна");
      if (k === "fld" && solved) colorize(); if (k === "kd" || k === "wire") upd();
      if ((k === "mat" || k === "fin" || k === "smax" || k === "rr") && fres) fatigue();
      dirty = true;
    },
    onAction(k) {
      if (k === "solve") { rbT = 0; if (fullKey() !== builtKey) build(); fromLoad = false; if (solved) { X.note("Энэ тор аль хэдийн шийдэгдсэн — нягт эсвэл элементийг өөрчилнө үү"); return; } if (!solving) { femBC(R.m); solving = true; solved = false; nT = 0; } }
      else if (k === "gci") doGci(); else if (k === "fat") fatigue();
      else if (k === "clr") { recs = []; gres = null; fres = null; X.clearRows(); plotC(); X.result(null); dirty = true; }
    },
    tick(dt) {
      if (rbT > 0 && (rbT -= dt) <= 0) { rbT = 0; if (fullKey() !== builtKey) build(); plotC(); }
      if (solving && R) { const done = femCG(R.m, 600, LOW() ? 4 : 7); nT += dt; if (done) finish(); else if (nT > 40) { solving = false; X.note("CG хязгаарт нийлсэнгүй", true); } dirty = true; }
      if (dirty && gW(dt) && R) { dirty = solving; drawWs(); drawBoard(); setL(lbl, solved ? `K_t = ${nf(res.kt, 3)} · σ₁max = ${nf(res.s1, 0)} МПа · DOF ${res.dof}` : solving ? `CG: ${R.m.cg.it} давталт` : `${R.m.ne} элемент · ${R.m.nd} DOF`); }
    },
    read() {
      const m = R?.m; return [["Эд анги", FGEO[R?.geo] || "—", ""], ["Элемент / DOF", m ? `${m.tri ? "CST" : "Q4"} / ${m.nd}` : "—", ""], ["CG давталт", m ? String(m.cg.it) : "—", ""], ["K_t (FEM)", solved ? nf(res.kt, 3) : "—", ""], ["K_t (лавлах)", R ? nf(R.ref, 3) : "—", ""], ["Ричардсон K_t,∞", gres && Number.isFinite(gres.fext) ? nf(gres.fext, 3) : "—", ""], ["Гудман n_f", fres ? nf(fres.nf, 2) : "—", ""]];
    },
    busy: () => solving,
    snap: () => ({ recs: recs.slice(-40), solved, g: gres ? { key: gres.key, e: gres.e, k: gres.k, p: gres.p, fext: gres.fext, gci: gres.gci, r21: gres.r21, r32: gres.r32, asr: gres.asr } : null }),
    load(s) {
      if (!s || typeof s !== "object") return;
      recs = cleanRecs(s.recs, [["el", 0, 1], ["lev", 1, 5], ["k", 0, 3], ["dof", 0, 1e5], ["kt", 0, 100], ["it", 0, 1e5]], 40).map((r) => ((r.el = r.el ? 1 : 0), (r.lev = r.lev | 0), r));
      const g = s.g && typeof s.g === "object" ? s.g : null; gres = g ? { key: String(g.key ?? "").slice(0, 60), e: g.e ? 1 : 0, k: num(g.k, 0, 0, 3), p: num(g.p, NaN, 0, 10), fext: num(g.fext, NaN, 0, 100), gci: num(g.gci, 1, 0, 10), osc: false, r21: num(g.r21, 1, 0, 10), r32: num(g.r32, 1, 0, 10), asr: num(g.asr, NaN, 0, 100) } : null;
      if (fullKey() !== builtKey) { rbT = 0; build(); }
      if (s.solved && !solved && !solving) { femBC(R.m); solving = true; nT = 0; fromLoad = true; }   // дагагч өөрөө бодож өнгө/хэв гажилтыг харуулна — мөр нэмэхгүй
      plotC(); dirty = true;
    },
    dispose() { [meshA, meshB2, lineA, lineB].forEach((o) => o?.geometry.dispose()); vcM.dispose(); wM.dispose(); ghostM.dispose(); for (const c of ctx.children.slice()) kill(c); },
  };
  return I;
};

/* ======================= cut — ортогональ зүсэлтийн механик ======================= */
// ts — шилжилтийн хавтгайн урсалтын хүчдэл τ_s (МПа), Cm — Мерчантын өөрчилсөн тогтмол 2φ + β − γ = C (°), b0 — үрэлтийн өнцөг (°, V = 100 м/мин),
// rc — ρc (Ж/м³K), k — дулаан дамжуулалт (Вт/мK), pc/pt — ирмэгийн (ploughing) хүч Н/мм, al — дулааны зөөлрөлт 1/K. Бүгд сургалтын утга.
const CMAT = {
  c45: { n: "AISI 1045 (C45), 200 HB", ts: 560, Cm: 78, b0: 36, rc: 3.6e6, k: 45, pc: 30, pt: 45, al: 3.5e-4 },
  al6061: { n: "Al 6061-T6", ts: 210, Cm: 88, b0: 30, rc: 2.43e6, k: 167, pc: 12, pt: 18, al: 6e-4 },
  ti64: { n: "Ti-6Al-4V (ялтсан зоргодос)", ts: 640, Cm: 72, b0: 32, rc: 2.36e6, k: 7, pc: 35, pt: 55, al: 4e-4 },
};
// Тейлорын [n, C] (T — мин, VB_B = 0.3 мм, t = 0.2 мм-ийн үед; сургалтын утга), db — бүрээсийн үрэлтийн өнцгийн бууралт (°)
const CTOOL = { unc: { n: "Бүрээсгүй карбид (P20/K20)", tay: { c45: [0.25, 350], al6061: [0.35, 1800], ti64: [0.25, 110] }, db: 0 },
  tin: { n: "TiAlN бүрээстэй карбид", tay: { c45: [0.30, 520], al6061: [0.36, 2000], ti64: [0.28, 150] }, db: -4 } };
const CB = 3, VBL = 0.3;   // зүсэлтийн өргөн b (мм), элэгдлийн шалгуур VB_B (ISO 3685)
// зүсэлтийн загвар: γ (°), t (мм), V (м/мин), VB (мм) → хүч, өнцөг, энерги, температур; o — гаралтын объект (дахин ашиглана, tick-д allocation үгүй)
function cutCalc(mk, tk, g, t, V, VB, o = {}) {
  const m = CMAT[mk], tl = CTOOL[tk], gr = g * D2R, Vs_ = V / 60;
  const be = clamp(m.b0 + tl.db - 4 * Math.log(V / 100), 12, 45), br = be * D2R, ph = clamp((m.Cm - be + g) / 2, 8, 45), pr = ph * D2R;
  const r = Math.sin(pr) / Math.cos(pr - gr), tc = t / r, Vc = V * r, Vsh = V * Math.cos(gr) / Math.cos(pr - gr), gs = 1 / Math.tan(pr) + Math.tan(pr - gr);
  let Ts = 300, tau = m.ts;
  for (let it = 0; it < 3; it++) {
    tau = m.ts * clamp(1 - m.al * (Ts - 20), 0.55, 1.05);
    const Fs = tau * CB * t / Math.sin(pr), R = Fs / Math.cos(pr + br - gr), Fc0 = R * Math.cos(br - gr), Ft0 = R * Math.sin(br - gr);
    const Ff = Fc0 * Math.sin(gr) + Ft0 * Math.cos(gr), us = Fs * Vsh / (V * CB * t), uf = Ff * Vc / (V * CB * t);
    const RT = m.rc * Vs_ * t * 1e-3 / m.k, x = RT * Math.tan(pr), Gm = clamp(x <= 10 ? 0.5 - 0.35 * Math.log10(Math.max(x, 0.04)) : 0.3 - 0.15 * Math.log10(x), 0.05, 0.9);
    const dTs = (1 - Gm) * us * 1e6 / m.rc, dTf = uf * 1e6 / m.rc, lc = Math.max(1.6 * tc, 0.3), dTm = 0.75 * 1.13 * Math.sqrt(RT * t / lc) * dTf;
    Ts = 20 + dTs; o.Fs = Fs; o.R = R; o.Fc0 = Fc0; o.Ft0 = Ft0; o.Ff = Ff; o.us = us; o.uf = uf; o.RT = RT; o.Gm = Gm; o.dTs = dTs; o.dTf = dTf; o.dTm = dTm; o.lc = lc;
  }
  const sN = 1.2 * tau, Fcw = 0.45 * sN * VB * CB, Ftw = sN * VB * CB;
  const Fc = o.Fc0 + m.pc * CB + Fcw, Ft = o.Ft0 + m.pt * CB + Ftw;
  o.be = be; o.ph = ph; o.r = r; o.tc = tc; o.Vc = Vc; o.Vsh = Vsh; o.gs = gs; o.tau = tau; o.Fc = Fc; o.Ft = Ft; o.u = Fc / (CB * t) / 1000; o.Tsh = 20 + o.dTs;
  o.Tint = clamp(20 + o.dTs + o.dTm + 900 * VB * Math.sqrt(V / 200) * 0.4, 20, 1400); o.Pc = Fc * V / 60;
  return o;
}
// Мерчантын тойрог: хэмжсэн F_c, F_t, γ, t, t_c → бүх бүрэлдэхүүн (сурагчийн тооцоолох ёстой утгууд)
function merchant(Fc, Ft, g, t, tc) {
  const gr = g * D2R, r = t / tc, ph = Math.atan(r * Math.cos(gr) / (1 - r * Math.sin(gr))), F = Fc * Math.sin(gr) + Ft * Math.cos(gr), N = Fc * Math.cos(gr) - Ft * Math.sin(gr);
  const Fs = Fc * Math.cos(ph) - Ft * Math.sin(ph), Ns = Fc * Math.sin(ph) + Ft * Math.cos(ph), mu = F / N, be = Math.atan(mu);
  return { r, ph: ph * R2D, F, N, Fs, Ns, mu, be: be * R2D, R: Math.hypot(Fc, Ft), tau: Fs * Math.sin(ph) / (CB * t), u: Fc / (CB * t) / 1000, Cm: (2 * ph + be - gr) * R2D };
}
const tlife = (mk, tk, V, t) => { const [n, C] = CTOOL[tk].tay[mk]; return (C / (V * (t / 0.2) ** 0.25)) ** (1 / n); };
// VB(τ), τ = t/T_L: гүйлтийн (break-in), тогтвортой, хурдасгасан үе — g(1) = 1 → VB = 0.3 мм
const vbOf = (tau) => VBL * (0.35 * (1 - Math.exp(-tau / 0.06)) + 0.45 * tau + 0.2 * tau ** 6);
// чиргүүрийн тууз (зоргодос): γ, φ, t, t_c (мм) → BufferGeometry (4 тусдаа тууз: тармуурын тал, чөлөөт тал, урд/хойд хажуу), uv.x — урт
function chipGeo(g, ph, t, tc, K, W) {
  const gr = g * D2R, pr = ph * D2R, d = [Math.sin(gr), Math.cos(gr)], n = [-Math.cos(gr), Math.sin(gr)], A = [-t / Math.tan(pr), t];
  const sA = t * Math.sin(pr - gr) / Math.sin(pr), lc = Math.max(1.8 * tc, sA + 0.5), Rc = 1.3 + 0.7 * tc, NS1 = 10, NS2 = 30, TH = Math.PI * 1.05, sec = [];
  sec.push([0, 0, A[0], A[1], 0]);
  for (let i = 1; i <= NS1; i++) { const s = sA + (lc - sA) * i / NS1, ix = s * d[0], iy = s * d[1]; sec.push([ix, iy, ix + tc * n[0], iy + tc * n[1], s]); }
  const C0 = [lc * d[0] + Rc * n[0], lc * d[1] + Rc * n[1]];
  for (let i = 1; i <= NS2; i++) { const th = TH * i / NS2, c = Math.cos(th), s_ = Math.sin(th), nn = [n[0] * c - n[1] * s_, n[0] * s_ + n[1] * c], ix = C0[0] - Rc * nn[0], iy = C0[1] - Rc * nn[1]; sec.push([ix, iy, ix + tc * nn[0], iy + tc * nn[1], lc + Rc * th]); }
  const ns = sec.length, pos = new Float32Array(ns * 8 * 3), uv = new Float32Array(ns * 8 * 2), idx = [], L_ = sec[ns - 1][4];
  for (let i = 0; i < ns; i++) { const [ix, iy, ox, oy, s] = sec[i], u = s / L_ * 6, P_ = [[ix, iy, W / 2], [ix, iy, -W / 2], [ox, oy, W / 2], [ox, oy, -W / 2], [ix, iy, W / 2], [ox, oy, W / 2], [ix, iy, -W / 2], [ox, oy, -W / 2]];
    for (let k = 0; k < 8; k++) { const o = (i * 8 + k) * 3; pos[o] = P_[k][0] * K; pos[o + 1] = P_[k][1] * K; pos[o + 2] = P_[k][2]; uv[(i * 8 + k) * 2] = u; uv[(i * 8 + k) * 2 + 1] = k % 2; } }
  for (let i = 0; i + 1 < ns; i++) for (let f = 0; f < 4; f++) { const a = i * 8 + 2 * f, b = a + 1, c = a + 8, e = b + 8; idx.push(a, c, b, b, c, e); }
  const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.BufferAttribute(pos, 3)); geo.setAttribute("uv", new T.BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  return { geo, A, len: L_ };
}
function stripeTex(bg, fg, n, vert) {
  const [cv, c] = canvas(256, 64); c.fillStyle = bg; c.fillRect(0, 0, 256, 64); c.strokeStyle = fg; c.lineWidth = 3;
  for (let i = 0; i < n; i++) { const x = (i + 0.5) * 256 / n; c.beginPath(); if (vert) { c.moveTo(x, 0); c.lineTo(x - 10, 64); } else { c.moveTo(0, (i + 0.5) * 64 / n); c.lineTo(256, (i + 0.5) * 64 / n); } c.stroke(); }
  const t = ctex(cv); t.wrapS = t.wrapT = T.RepeatWrapping; return t;
}

M.cut = (X) => {
  const P = X.p, K = 0.8, W = 1.5, ZX = -0.6, ZY = 2.9;
  let seed = newSeed(), RN = rng(seed), meas = [], tests = [], wt = null, last = null, mres = null, chipKey = "", dirty = true, cur = null, vbNow = 0, tay = null, wid = 0;
  const curB = {}, fr = [0, 0], fm = [0, 0], TIP = [0.05, 0.12];   // cutCalc-ийн гаралт, хүчний буфер (tick-д allocation үгүй); wid — элэгдлийн туршилтын үйл явдлын тоолуур
  const zg = new T.Group(); X.add(zg, ZX, ZY, 0);
  const keyOf = () => [P.mat, P.tool, num(P.t, 0.2)].join("|");
  /* --- бэлдэц, багаж, зоргодос --- */
  const wTex = stripeTex("#9aa3ad", "#7b8591", 14, true), cTex = stripeTex("#b7791f", "#7c4a12", 22, true);
  const wM = keep(new T.MeshStandardMaterial({ map: wTex, color: X.col("#d7dde4"), metalness: 0.55, roughness: 0.35 })), cM = keep(new T.MeshStandardMaterial({ map: cTex, color: X.col("#ffffff"), metalness: 0.5, roughness: 0.4, emissive: X.col("#ff5a1f"), emissiveIntensity: 0, side: T.DoubleSide }));
  const tM = keep(own(X, "#4b5563", { m: 0.6, r: 0.3, e: "#ff3d00", ei: 0 })), shM = keep(own(X, "#ef4444", { op: 0.45, e: "#ef4444", ei: 0.6, side: true }));
  const body = new T.Mesh(new T.BoxGeometry(9.0, 1.3, W), wM); body.position.set(-1.0, -0.65, 0); zg.add(body); X.tag(body, "Бэлдэц (×80 томруулсан огтлол): V хурдтай баруун тийш хөдөлнө");
  let layer = null, chip = null, shear = null, tool = null;
  const holder = X.box(1.6, 1.6, W + 0.4, "#334155", { m: 0.5, r: 0.4 }); zg.add(holder);
  const dyn = X.rbox(2.2, 0.7, 2.2, 0.06, "#1d4ed8", { m: 0.4, r: 0.35 }); zg.add(dyn); X.tag(dyn, "Пьезо динамометр (3 бүрэлдэхүүнт): F_c ба F_t-г хэмжинэ");
  const aFc = arrow2(X, "#dc2626", 0.06), aFt = arrow2(X, "#2563eb", 0.06), aR = arrow2(X, "#7c3aed", 0.05); [aFc, aFt, aR].forEach((a) => { a.g.position.z = W / 2 + 0.25; zg.add(a.g); });
  const lFc = X.label("F_c", [0, 0, 0]), lFt = X.label("F_t", [0, 0, 0]), lph = X.label("φ", [0, 0, 0]);
  const amp = X.device({ w: 2.6, h: 1.4, d: 1.1, color: "#1e293b", screen: { w: 2.3, h: 0.8, y: 0.92, px: 520, bg: "#03140c" }, label: "ЦЭНЭГИЙН ӨСГӨГЧ · DAQ", labelColor: "#94a3b8", labelY: 0.2 });
  X.add(amp.g, 4.9, 0.9, 1.0, -0.35); X.tag(amp.g, "Цэнэгийн өсгөгч: F_c, F_t ба зүсэлтийн чадал P_c = F_c·V");
  const tcm = X.device({ w: 1.6, h: 1.0, d: 0.8, color: "#292524", screen: { w: 1.4, h: 0.55, y: 0.66, px: 360, bg: "#1c0a00", fg: "#fdba74" }, label: "ТЕРМОПАР", labelColor: "#a8a29e", labelY: 0.14 });
  X.add(tcm.g, 2.8, 0.9, 1.6, -0.2); X.tag(tcm.g, "Багаж–бэлдэцийн термопар: зүсэлтийн бүсийн температур (ойролцоо)");
  const mic = X.device({ w: 1.8, h: 1.6, d: 1.4, color: "#e2e8f0", screen: { w: 1.5, h: 0.95, y: 1.0, px: 400, bg: "#0b1020", fg: "#e2e8f0" }, label: "БАГАЖНЫ МИКРОСКОП", labelColor: "#334155", labelY: 0.2 });
  X.add(mic.g, -5.6, 0.9, 1.0, 0.35); X.tag(mic.g, "Багажны микроскоп (×30): арын гадаргуугийн элэгдэл VB_B-г хэмжинэ (ISO 3685)");
  X.add(X.rbox(14.6, 0.9, 3.0, 0.08, "#334155", { r: 0.6 }), 0, 0, 0.3);
  const ped = X.box(9.4, ZY - 1.3 - 0.9, W + 0.6, "#475569", { m: 0.3 }); X.add(ped, ZX - 1.0, 0.9, 0);
  const bd = board(X, 5.6, 2.6, { y: 4.0, px: 1024 }); X.add(bd.g, 5.9, 0, -2.9, -0.3); X.tag(bd.g, "Самбар: Мерчантын тойрог ба арын гадаргуугийн элэгдэл");
  const lbl = X.label("", [ZX - 3.2, ZY + 3.6, 0], { cls: "big" });
  function buildZone() {
    const g = num(P.g, 6, -10, 20), t = num(P.t, 0.2, 0.05, 0.4); cur = cutCalc(okey(CMAT, P.mat, "c45"), okey(CTOOL, P.tool, "unc"), g, t, num(P.V, 150, 20, 600), vbNow, curB);
    const ph = cur.ph, tc = cur.tc;
    [layer, chip, shear, tool].forEach((o) => { if (o) { o.geometry.dispose(); zg.remove(o); } });
    const C = chipGeo(g, ph, t, tc, K, W); chip = new T.Mesh(C.geo, cM); zg.add(chip); X.tag(chip, `Зоргодос: t_c = ${nf(tc, 3)} мм, r = t/t_c = ${nf(cur.r, 3)}, V_c = r·V`);
    const sh = new T.Shape(); sh.moveTo(-9 / K, 0); sh.lineTo(0, 0); sh.lineTo(C.A[0], C.A[1]); sh.lineTo(-9 / K, t); sh.closePath();
    const lg = new T.ExtrudeGeometry(sh, { depth: W, bevelEnabled: false }); lg.scale(K, K, 1); lg.translate(0, 0, -W / 2); layer = new T.Mesh(lg, wM); zg.add(layer); X.tag(layer, `Зүсэгдэх давхарга t = ${t} мм (өгөлт)`);
    const sp = new T.PlaneGeometry(Math.hypot(C.A[0], C.A[1]) * K, W + 0.02); sp.rotateX(Math.PI / 2); sp.rotateY(0); shear = new T.Mesh(sp, shM); shear.rotation.set(0, 0, Math.PI - ph * D2R); shear.position.set(C.A[0] * K / 2, C.A[1] * K / 2, 0);
    shear.renderOrder = 5; zg.add(shear); X.tag(shear, `Шилжилтийн хавтгай: φ = ${nf(ph, 1)}°`);
    const gr = g * D2R, ac = 7 * D2R, ts = new T.Shape(), Lr = 2.4, F1 = [3.2 * Math.cos(ac), 3.2 * Math.sin(ac)], R1 = [Lr * Math.sin(gr), Lr * Math.cos(gr)];
    ts.moveTo(0, 0); ts.lineTo(F1[0], F1[1]); ts.lineTo(F1[0] + 0.3, R1[1]); ts.lineTo(R1[0], R1[1]); ts.closePath();
    const tg = new T.ExtrudeGeometry(ts, { depth: W + 0.1, bevelEnabled: false }); tg.scale(K, K, 1); tg.translate(0, 0, -(W + 0.1) / 2); tool = new T.Mesh(tg, tM); zg.add(tool);
    X.tag(tool, `Карбид багаж: урд өнцөг γ = ${g}°, арын өнцөг α = 7° — дарж хүч хэмжинэ`, () => I.onAction("meas"));
    holder.position.set((R1[0] + F1[0]) / 2 * K + 0.2, R1[1] * K - 0.1, 0); dyn.position.set(holder.position.x, holder.position.y + 1.55, 0);
    lph.pos[0] = ZX + C.A[0] * K * 0.5 - 0.4; lph.pos[1] = ZY + C.A[1] * K * 0.5 + 0.1; lph.set(`φ = ${nf(ph, 1)}°`);
    cTex.repeat.set(1, 1); chipKey = [g, t, P.mat, P.tool, Math.round(num(P.V, 150) / 5)].join("|"); dirty = true;
  }
  function forcesNow(noise, out) {
    const c = cur; if (!c || !P.run) { out[0] = out[1] = 0; return out; }
    out[0] = c.Fc * (1 + (noise ? 0.012 * RN.g() : 0)); out[1] = c.Ft * (1 + (noise ? 0.015 * RN.g() : 0)); return out;
  }
  function measure() {
    if (!P.run) { X.note("Зүсэлт зогсож байна — «Зүсэлт явуулах»-ыг асаана уу", true); return; }
    forcesNow(true, fm); const g = num(P.g, 6), t = num(P.t, 0.2), V = num(P.V, 150), Fc = fm[0], Ft = fm[1], tc = cur.tc * (1 + 0.02 * RN.g());
    const mr = merchant(Fc, Ft, g, t, tc), q = { key: keyOf(), g, t, V, Fc: +Fc.toFixed(1), Ft: +Ft.toFixed(1), tc: +tc.toFixed(4), ph: +mr.ph.toFixed(2), bg: +(mr.be - g).toFixed(2), u: +mr.u.toFixed(3), T: Math.round(cur.Tint), vb: +vbNow.toFixed(3) };
    meas.push(q); if (meas.length > 60) meas.shift(); last = q;
    X.row(["Хүч", String(g), String(t), String(V), String(Math.round(Fc)), String(Math.round(Ft)), nf(tc, 3), nf(mr.ph, 1), nf(mr.mu, 3), nf(mr.u, 2), String(q.T)]);
    X.step(0); X.step(1); if (new Set(meas.map((m) => m.g)).size > 1 || new Set(meas.map((m) => m.t)).size > 1) X.step(3); plot(); dirty = true;
  }
  function merchRes() {
    if (!last) { X.note("Эхлээд хүч ба зоргодосны зузааныг хэмжинэ үү", true); return; }
    const q = last, m = merchant(q.Fc, q.Ft, q.g, q.t, q.tc), mt = CMAT[okey(CMAT, P.mat, "c45")]; mres = { ...m, Fc: q.Fc, Ft: q.Ft, g: q.g }; X.step(2); dirty = true;
    const phM = 45 + q.g / 2 - m.be / 2, phLS = 45 + q.g - m.be;
    X.result(`<b>Мерчантын тойрог</b> (γ = ${q.g}°, t = ${q.t} мм, b = ${CB} мм, V = ${q.V} м/мин): F<sub>c</sub> = ${nf(q.Fc, 0)} Н, F<sub>t</sub> = ${nf(q.Ft, 0)} Н, t<sub>c</sub> = ${nf(q.tc, 3)} мм.` +
      tbl(["Хэмжигдэхүүн", "Томьёо", "Утга"], [["r", "t/t<sub>c</sub>", nf(m.r, 3)], ["φ", "tan φ = r·cos γ/(1 − r·sin γ)", nf(m.ph, 2) + "°"], ["F, N (тармуурын нүүр)", "F<sub>c</sub>sin γ + F<sub>t</sub>cos γ; F<sub>c</sub>cos γ − F<sub>t</sub>sin γ", `${nf(m.F, 0)}; ${nf(m.N, 0)} Н`],
        ["μ = tan β", "F/N", `${nf(m.mu, 3)} (β = ${nf(m.be, 1)}°)`], ["F<sub>s</sub>, N<sub>s</sub>", "F<sub>c</sub>cos φ − F<sub>t</sub>sin φ; F<sub>c</sub>sin φ + F<sub>t</sub>cos φ", `${nf(m.Fs, 0)}; ${nf(m.Ns, 0)} Н`],
        ["τ<sub>s</sub>", "F<sub>s</sub>·sin φ/(b·t)", nf(m.tau, 0) + " МПа"], ["u = F<sub>c</sub>/(b·t)", "хувийн энерги (1 Н/мм² = 10⁻³ Ж/мм³)", nf(m.u, 2) + " Ж/мм³"], ["γ<sub>s</sub>", "cot φ + tan(φ − γ)", nf(1 / Math.tan(m.ph * D2R) + Math.tan((m.ph - q.g) * D2R), 2)]]) +
      `Онолын φ: Мерчант 45° + γ/2 − β/2 = ${nf(phM, 1)}°, Ли–Шаффер 45° + γ − β = ${nf(phLS, 1)}°, хэмжсэн ${nf(m.ph, 1)}° → «өөрчилсөн» тогтмол C = 2φ + β − γ = <b>${nf(m.Cm, 1)}°</b> (${esc(mt.n)}). ` +
      `Ирмэгийн (ploughing) хүч, арын гадаргуугийн элэгдэл F<sub>t</sub>-д нэмэгдэж μ-г хэтрүүлэн үнэлүүлдэг тул нимгэн t-д u өсдөг (масштабын нөлөө).`);
  }
  function startWear() {
    if (wt && wt.on) { wt.on = false; wid++; X.act("wear", { n: "Элэгдлийн туршилт", on: false }); X.note("Туршилт зогсов (үр дүн бүртгэгдээгүй)"); return; }
    if (!P.run) { X.note("Зүсэлтийг асаана уу", true); return; }
    const V = num(P.V, 150, 20, 600), t = num(P.t, 0.2), TL = tlife(okey(CMAT, P.mat, "c45"), okey(CTOOL, P.tool, "unc"), V, t) * Math.exp(0.08 * RN.g());
    wt = { on: true, V, t, key: keyOf(), TL, ts: 0, nx: 0, pts: [] }; vbNow = 0; wid++; X.act("wear", { n: "Туршилт зогсоох", on: true }); X.plotClear(); chartMode(); dirty = true;
  }
  function wearTick(dt) {
    const w = wt, dts = dt * w.TL / 16; w.ts += dts; vbNow = vbOf(w.ts / w.TL);
    if (w.ts >= w.nx) { w.pts.push([+w.ts.toFixed(3), +Math.max(0, vbNow + 0.004 * RN.g()).toFixed(4)]); if (w.pts.length > 40) w.pts.shift(); w.nx += w.TL / 12; if (P.ch === "vb") X.plotSet(0, w.pts); }
    if (vbNow >= VBL) {
      const p = w.pts, n = p.length; let T_ = w.TL; if (n >= 2 && p[n - 1][1] > p[n - 2][1]) { const [x1, y1] = p[n - 2], [x2, y2] = p[n - 1]; T_ = x1 + (VBL - y1) * (x2 - x1) / (y2 - y1); if (!Number.isFinite(T_) || T_ <= 0) T_ = w.TL; }
      tests.push({ key: w.key, V: w.V, T: +T_.toFixed(3) }); if (tests.length > 30) tests.shift(); w.on = false; wid++; X.act("wear", { n: "Элэгдлийн туршилт", on: false });
      X.row(["Элэгдэл", String(num(P.g, 6)), String(w.t), String(w.V), "—", "—", "—", "—", "—", "—", `T = ${nf(T_, 2)} мин`]); X.note(`VB_B = 0.3 мм хүрэв: V = ${w.V} м/мин → T = ${nf(T_, 2)} мин`);
      if (new Set(tests.filter((q) => q.key === w.key).map((q) => q.V)).size >= 3) X.step(4); plot();
    }
    dirty = true;
  }
  function fitTaylor() {
    const D = tests.filter((q) => q.key === keyOf()), Vs = new Set(D.map((q) => q.V));
    if (Vs.size < 3) { X.note("Ижил материал, багаж, өгөлттэйгээр дор хаяж 3 өөр хурдаар элэгдлийн туршилт хийнэ үү", true); return; }
    const f = X.linfit(D.map((q) => [Math.log(q.V), Math.log(q.T)])); if (!f || !(f.a < 0)) { X.note("Тохируулга боломжгүй — хурдны мужийг өргөсгөнө үү", true); return; }
    const n = -1 / f.a, C = Math.exp(-f.b / f.a), [n0, C0] = CTOOL[okey(CTOOL, P.tool, "unc")].tay[okey(CMAT, P.mat, "c45")], C0t = C0 / (num(P.t, 0.2) / 0.2) ** 0.25;
    const en = Math.abs(n / n0 - 1) * 100, eC = Math.abs(C / C0t - 1) * 100, sp = Math.max(...Vs) / Math.min(...Vs); tay = { n, C, r2: f.r2 }; X.step(5); plot();
    let sc = 100; const bad = []; if (en > 10) { sc -= Math.min(30, en); bad.push("n-ийн зөрүү их"); } if (eC > 8) { sc -= Math.min(20, eC); bad.push("C-ийн зөрүү их"); } if (sp < 1.4) { sc -= 15; bad.push("хурдны муж нарийн (V_max/V_min < 1.4)"); }
    if (!mres) { sc -= 10; bad.push("Мерчантын тойргийг тооцоогүй"); } if (new Set(meas.map((m) => m.g)).size < 2) { sc -= 10; bad.push("урд өнцгийн нөлөөг судлаагүй"); }
    sc = clamp(Math.round(sc), 0, 100);
    X.result(`<b>Тейлорын тохируулга</b> (${esc(CMAT[okey(CMAT, P.mat, "c45")].n)}, ${esc(CTOOL[okey(CTOOL, P.tool, "unc")].n)}, t = ${num(P.t, 0.2)} мм, ${D.length} туршилт): ln T = ${nf(f.b, 3)} ${f.a < 0 ? "−" : "+"} ${nf(Math.abs(f.a), 3)}·ln V (R² = ${nf(f.r2, 4)}) → ` +
      `<b>n = ${nf(n, 3)}</b>, <b>C = ${nf(C, 0)} м/мин</b> (T = 1 мин үеийн хурд). Лавлах (сургалтын): n = ${n0}, C ≈ ${nf(C0t, 0)}. Насжилтын тархалт (±8 %) тул туршилтыг давтах нь нарийвчлалыг өсгөнө. ` +
      `Жишээ нь T = 15 мин насжилтад V = C/15ⁿ = ${nf(C / 15 ** n, 0)} м/мин. ` + (bad.length ? `<b>Анхаар:</b> ${esc(bad.join("; "))}. ` : "") + `<b>Оноо: ${sc}/100.</b>`);
  }
  function chartMode() {
    const ch = P.ch;
    if (ch === "u") X.chartCfg({ x: "Өгөлт t, мм", y: "u, Ж/мм³", type: "scatter", series: [{ n: "Хэмжилт", c: "#e11d48" }], xr: [0, 0.42], yr: undefined, lines: [] });
    else if (ch === "vb") X.chartCfg({ x: "Хугацаа, мин", y: "VB_B, мм", type: "both", series: [{ n: "Одоогийн", c: "#e11d48" }, { n: "Өмнөх", c: "#94a3b8" }], xr: undefined, yr: [0, 0.4], lines: [{ y: VBL, n: "VB = 0.3 мм", c: "#16a34a" }] });
    else if (ch === "tay") X.chartCfg({ x: "lg V (м/мин)", y: "lg T (мин)", type: "both", series: [{ n: "Туршилт", c: "#e11d48" }, { n: "Тейлор", c: "#2563eb" }], xr: undefined, yr: undefined, lines: [] });
    else X.chartCfg({ x: "β − γ, °", y: "φ, °", type: "both", series: [{ n: "Хэмжилт", c: "#e11d48" }, { n: "Мерчант", c: "#2563eb" }, { n: "Ли–Шаффер", c: "#94a3b8" }], xr: [0, 50], yr: [0, 50], lines: [] });
    plot();
  }
  function plot() {
    const ch = P.ch, D = meas.filter((m) => m.key.split("|")[0] === P.mat);
    if (ch === "u") X.plotSet(0, D.map((m) => [m.t, m.u]));
    else if (ch === "vb") { X.plotSet(0, wt ? wt.pts : []); const q = tests.filter((z) => z.key === keyOf()).pop(), prev = []; if (q) for (let i = 0; i <= 12; i++) prev.push([+(q.T * i / 12).toFixed(3), +vbOf(i / 12).toFixed(4)]); X.plotSet(1, prev); }
    else if (ch === "tay") { const T_ = tests.filter((q) => q.key === keyOf()); X.plotSet(0, T_.map((q) => [+Math.log10(q.V).toFixed(4), +Math.log10(q.T).toFixed(4)])); X.plotSet(1, tay && T_.length ? [Math.min(...T_.map((q) => q.V)) * 0.9, Math.max(...T_.map((q) => q.V)) * 1.1].map((V) => [+Math.log10(V).toFixed(4), +((Math.log10(tay.C) - Math.log10(V)) / tay.n).toFixed(4)]) : []); }
    else { X.plotSet(0, D.map((m) => [m.bg, m.ph])); X.plotSet(1, [[0, 45], [50, 20]]); X.plotSet(2, [[0, 45], [45, 0]]); }
  }
  function drawBoard() {
    bd.scr.set((c, W_, H) => {
      txt(c, "Мерчантын тойрог (багаж дээрх хүч)", 18, 26, { f: F(24, 800), mw: 560 });
      const m = mres; const cx = 40, cy = 50, cw = 560, chh = H - 70; c.fillStyle = "#f8fafc"; c.fillRect(cx, cy, cw, chh); c.strokeStyle = "#cbd5e1"; c.strokeRect(cx, cy, cw, chh);
      if (m) {
        const R_ = m.R, sc = Math.min(cw, chh) * 0.78 / R_, ox = cx + 90, oy = cy + chh - 40, P_ = (x, y) => [ox + x * sc, oy - y * sc], gr = m.g * D2R, phr = m.ph * D2R;
        const ln = (a, b, col, lab, w = 3) => { const [x1, y1] = P_(...a), [x2, y2] = P_(...b); c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); const an = Math.atan2(y2 - y1, x2 - x1); c.fillStyle = col; c.beginPath(); c.moveTo(x2, y2); c.lineTo(x2 - 12 * Math.cos(an - 0.35), y2 - 12 * Math.sin(an - 0.35)); c.lineTo(x2 - 12 * Math.cos(an + 0.35), y2 - 12 * Math.sin(an + 0.35)); c.fill(); if (lab) txt(c, lab, (x1 + x2) / 2 + 8, (y1 + y2) / 2 - 12, { f: F(19, 800), c: col, halo: "#f8fafc" }); };
        const [ccx, ccy] = P_(m.Fc / 2, m.Ft / 2); c.strokeStyle = "#94a3b8"; c.lineWidth = 2; c.setLineDash([6, 5]); c.beginPath(); c.arc(ccx, ccy, R_ / 2 * sc, 0, TAU); c.stroke(); c.setLineDash([]);
        const d = [Math.sin(gr), Math.cos(gr)], nt = [Math.cos(gr), -Math.sin(gr)], sd = [Math.cos(phr), -Math.sin(phr)];
        ln([0, 0], [m.Fc, 0], "#dc2626", "F_c"); ln([m.Fc, 0], [m.Fc, m.Ft], "#2563eb", "F_t"); ln([0, 0], [m.Fc, m.Ft], "#7c3aed", "R", 4);
        ln([0, 0], [m.F * d[0], m.F * d[1]], "#16a34a", "F"); ln([m.F * d[0], m.F * d[1]], [m.Fc, m.Ft], "#15803d", "N", 2);
        ln([0, 0], [m.Fs * sd[0], m.Fs * sd[1]], "#ea580c", "F_s"); ln([m.Fs * sd[0], m.Fs * sd[1]], [m.Fc, m.Ft], "#c2410c", "N_s", 2);
        txt(c, `φ = ${nf(m.ph, 1)}°  β = ${nf(m.be, 1)}°  γ = ${m.g}°  μ = ${nf(m.mu, 3)}`, cx + 10, cy + 18, { f: F(18, 700), c: "#0f172a", mw: cw - 20 });
      } else txt(c, "«Мерчантын тойрог» товчоор байгуулна", cx + 20, cy + 40, { f: F(19, 600), c: "#64748b" });
      const x2 = 630, w2 = W_ - x2 - 18; txt(c, "Арын гадаргуу (×30)", x2, 26, { f: F(22, 800) });
      c.fillStyle = "#475569"; c.fillRect(x2, 50, w2, 170); c.fillStyle = "#94a3b8"; c.fillRect(x2, 50, w2, 14);
      const R2 = rng(seed ^ 0x77), pxmm = 170 / 0.5; c.fillStyle = "#e5e7eb"; c.beginPath(); c.moveTo(x2, 64);
      for (let i = 0; i <= 30; i++) { const x = x2 + w2 * i / 30, v = vbNow * (1 + 0.18 * (R2() - 0.5)) * (i < 3 || i > 27 ? 1.3 : 1); c.lineTo(x, 64 + v * pxmm); } c.lineTo(x2 + w2, 64); c.fill();
      c.strokeStyle = "#f43f5e"; c.setLineDash([6, 4]); c.beginPath(); c.moveTo(x2, 64 + VBL * pxmm); c.lineTo(x2 + w2, 64 + VBL * pxmm); c.stroke(); c.setLineDash([]);
      txt(c, `VB_B = ${nf(vbNow, 3)} мм`, x2, 244, { f: FM(22, 800), c: vbNow >= VBL ? "#dc2626" : "#0f172a" });
      if (wt && wt.on) txt(c, `Туршилт: V = ${wt.V} м/мин, t = ${nf(wt.ts, 2)} мин`, x2, 278, { f: F(18, 700), c: "#b45309", mw: w2 });
      if (tay) txt(c, `Тейлор: n = ${nf(tay.n, 3)}, C = ${nf(tay.C, 0)}`, x2, 312, { f: F(19, 800), c: "#2563eb", mw: w2 });
      const nT = tests.filter((q) => q.key === keyOf()).length; txt(c, `Туршилт (энэ тохиргоо): ${nT}`, x2, H - 26, { f: F(18, 700), c: "#475569", mw: w2 });
    });
  }
  function drawDev() {
    const [Fc, Ft] = fr, V = num(P.V, 150);
    amp.scr.set([`F_c ${nf(Fc, 0).padStart(5)} Н`, `F_t ${nf(Ft, 0).padStart(5)} Н`, `P_c ${nf(Fc * V / 60000, 2)} кВт`]);
    tcm.scr.set([cur && P.run ? `${nf(cur.Tint, 0)} °C` : "20 °C"]);
    mic.scr.set([`VB_B = ${nf(vbNow, 3)} мм`, vbNow >= VBL ? "ШАЛГУУР ХҮРСЭН" : "ISO 3685: 0.3 мм"]);
  }
  const gD = gate(6), gF = gate(8);
  const I = {
    title: "Ортогональ зүсэлт: Мерчантын тойрог, зүсэлтийн энерги, багажийн насжилт (Тейлор)",
    goal: "Ортогональ зүсэлтийн бүсэд <b>шилжилтийн өнцөг φ</b>, зоргодосны зузааны харьцаа <b>r = t/t<sub>c</sub></b>-г хэмжиж, динамометрийн F<sub>c</sub>, F<sub>t</sub>-ээр <b>Мерчантын тойрог</b> байгуулан үрэлтийн коэффициент μ, шилжилтийн хүч F<sub>s</sub>, хувийн зүсэх энергийг тооцох; урд өнцөг ба өгөлтийн нөлөөг судлах; зүсэлтийн температурыг үнэлэх; гурваас доошгүй хурдаар <b>VB<sub>B</sub> = 0.3 мм</b> хүртэл элэгдлийн туршилт хийж <b>Тейлорын V·Tⁿ = C</b> тэгшитгэлийн n, C-г log–log тохируулгаар олох.",
    kit: ["Ортогональ зүсэлтийн стенд (хоолойн төгсгөл / хавтгай зүсэлт), b = 3 мм", "Карбид ялтас: бүрээсгүй P20/K20, TiAlN бүрээстэй; γ = −10…+20°, α = 7°", "3 бүрэлдэхүүнт пьезо динамометр, цэнэгийн өсгөгч, DAQ", "Микрометр (зоргодосны зузаан), багажны микроскоп ×30 (VB_B)", "Багаж–бэлдэцийн термопар"],
    theory: "<p><b>Геометр:</b> r = t/t<sub>c</sub> = sin φ/cos(φ − γ) ⇒ tan φ = r·cos γ/(1 − r·sin γ); шилжилтийн деформаци γ<sub>s</sub> = cot φ + tan(φ − γ); хурд V<sub>c</sub> = r·V, V<sub>s</sub> = V·cos γ/cos(φ − γ).</p>" +
      "<p><b>Мерчантын тойрог:</b> F = F<sub>c</sub>sin γ + F<sub>t</sub>cos γ, N = F<sub>c</sub>cos γ − F<sub>t</sub>sin γ, μ = F/N = tan β; F<sub>s</sub> = F<sub>c</sub>cos φ − F<sub>t</sub>sin φ, N<sub>s</sub> = F<sub>c</sub>sin φ + F<sub>t</sub>cos φ, τ<sub>s</sub> = F<sub>s</sub>sin φ/(b·t). Хамгийн бага энергийн зарчим: φ = 45° + γ/2 − β/2 (Мерчант); Ли–Шаффер: φ = 45° + γ − β; бодит материалд 2φ + β − γ = C (өөрчилсөн Мерчант).</p>" +
      "<p><b>Энерги:</b> u = F<sub>c</sub>/(b·t) = u<sub>s</sub> + u<sub>f</sub> (+ ирмэгийн/ploughing), u<sub>s</sub> = F<sub>s</sub>V<sub>s</sub>/(V·b·t), u<sub>f</sub> = F·V<sub>c</sub>/(V·b·t); нимгэн t-д u өсдөг (масштабын нөлөө). <b>Температур</b> (Бутройд): R<sub>T</sub> = ρcVt/k, ажлын хэсэгт орох хувь Γ(R<sub>T</sub>tan φ), ΔT<sub>s</sub> = (1 − Γ)u<sub>s</sub>/(ρc), ΔT<sub>m</sub> = 1.13·√(R<sub>T</sub>t/l)·u<sub>f</sub>/(ρc).</p>" +
      "<p><b>Элэгдэл ба насжилт:</b> VB(t) — гүйлтийн, тогтвортой, хурдасгасан үе; насжилтын шалгуур VB<sub>B</sub> = 0.3 мм (ISO 3685:1993). Тейлор: V·Tⁿ = C ⇒ lg T = (lg C − lg V)/n; өргөтгөсөн хэлбэр V·Tⁿ·t<sup>a</sup> = C'. Материал, Тейлорын тогтмолууд — сургалтын утга.</p>",
    safety: "Зүсэлтийн үед хамгаалалтын хаалтыг хааж, нүдний шил зүүнэ; зоргодос халуун (300–900 °C) бөгөөд хурц ирмэгтэй — гараар бус дэгээ, сойзоор цэвэрлэнэ; Ti хайлшийн нарийн зоргодос шатамхай тул ус-эмульсээр хөргөж, гал унтраагуурыг (D анги) бэлэн байлгана; динамометр, термопарын утсыг эргэлдэх хэсгээс хол бэхэлнэ; багажийн ялтас солихдоо машиныг LOTO-гоор унтраана.",
    steps: ["Материал, багаж, γ, t, V сонгож зүсэлт хийнэ", "F_c, F_t ба t_c-г хэмжиж r, φ-г тооцно", "Мерчантын тойргоор F, N, F_s, N_s, μ-г олно", "γ болон t-г өөрчилж φ ба хувийн энергийн хамаарлыг үзнэ", "3+ хурдаар VB = 0.3 мм хүртэл элэгдлийн туршилт хийнэ", "Тейлорын n, C-г log–log тохируулгаар олно"],
    params: [
      { k: "mat", n: "Бэлдэц", opts: Object.entries(CMAT).map(([k, m]) => [k, m.n]), v: "c45" },
      { k: "tool", n: "Багаж", opts: Object.entries(CTOOL).map(([k, m]) => [k, m.n]), v: "unc" },
      { k: "g", n: "Урд өнцөг γ", u: "°", min: -10, max: 20, step: 1, v: 6 },
      { k: "t", n: "Өгөлт (зүсэгдэх зузаан) t", u: "мм", min: 0.05, max: 0.4, step: 0.01, v: 0.2 },
      { k: "V", n: "Зүсэх хурд V", u: "м/мин", min: 20, max: 600, step: 5, v: 150 },
      { k: "run", n: "Зүсэлт явуулах", bool: true, v: true },
      { k: "ch", n: "График", opts: [["phi", "φ – (β − γ)"], ["u", "u – t (масштаб)"], ["vb", "VB – хугацаа"], ["tay", "Тейлор lg T – lg V"]], v: "phi" },
    ],
    actions: [{ k: "meas", n: "Хүч, t_c хэмжих", icon: "rec", pri: true }, { k: "merch", n: "Мерчантын тойрог", icon: "board" }, { k: "wear", n: "Элэгдлийн туршилт", icon: "play" }, { k: "tay", n: "Тейлорын тохируулга", icon: "check" }, { k: "newt", n: "Шинэ ялтас", icon: "reset" }, { k: "clr", n: "Бүртгэл цэвэрлэх", icon: "reset" }],
    chart: { x: "β − γ, °", y: "φ, °", type: "both", series: [{ n: "Хэмжилт", c: "#e11d48" }, { n: "Мерчант", c: "#2563eb" }, { n: "Ли–Шаффер", c: "#94a3b8" }] },
    cols: ["Төрөл", "γ, °", "t, мм", "V, м/мин", "F_c, Н", "F_t, Н", "t_c, мм", "φ, °", "μ", "u, Ж/мм³", "T, °C / насжилт"],
    view: { pos: [0.7, 5.6, 15.8], target: [0.6, 3.3, 0] },
    reset() { seed = newSeed(); RN = rng(seed); meas = []; tests = []; wt = null; last = null; mres = null; tay = null; vbNow = 0; wid = 0; X.act("wear", { n: "Элэгдлийн туршилт", on: false }); buildZone(); chartMode(); X.result(null); },
    onParam(k) {
      if (wt && wt.on && (k === "V" || k === "t" || k === "mat" || k === "tool" || k === "run")) { wt.on = false; wid++; X.act("wear", { n: "Элэгдлийн туршилт", on: false }); X.note("Горим өөрчлөгдсөн тул элэгдлийн туршилт зогсов", true); }
      if (k === "ch") chartMode(); else if (k !== "run") { buildZone(); plot(); }
      if (k === "mat" || k === "tool") { vbNow = 0; tay = null; }
      dirty = true;
    },
    onAction(k) {
      if (k === "meas") measure(); else if (k === "merch") merchRes(); else if (k === "wear") startWear(); else if (k === "tay") fitTaylor();
      else if (k === "newt") { if (wt && wt.on) { X.note("Туршилт явж байна", true); return; } vbNow = 0; buildZone(); X.note("Шинэ ялтас суулгав (VB = 0)"); }
      else if (k === "clr") { meas = []; tests = []; tay = null; mres = null; last = null; X.clearRows(); plot(); X.result(null); }
      dirty = true;
    },
    tick(dt) {
      dt = Math.min(dt, 0.05);
      if (P.run && cur) { const V = num(P.V, 150) / 150; wTex.offset.x -= dt * 0.9 * V; cTex.offset.x -= dt * 0.9 * V * cur.r * 1.2; }
      if (wt && wt.on) wearTick(dt);
      if (gF(dt)) {
        if (wt && wt.on) cur = cutCalc(okey(CMAT, P.mat, "c45"), okey(CTOOL, P.tool, "unc"), num(P.g, 6, -10, 20), num(P.t, 0.2, 0.05, 0.4), num(P.V, 150, 20, 600), vbNow, curB);
        forcesNow(true, fr); const s = 1 / 600, run = !!P.run && cur;
        aFc.set(TIP[0], TIP[1], 1, 0, run ? fr[0] * s : 0); aFt.set(TIP[0], TIP[1], 0, 1, run ? fr[1] * s : 0); aR.set(TIP[0], TIP[1], fr[0], fr[1], run ? Math.hypot(fr[0], fr[1]) * s : 0);
        lFc.pos[0] = ZX + 0.1 + fr[0] * s; lFc.pos[1] = ZY + 0.2; lFt.pos[0] = ZX + 0.25; lFt.pos[1] = ZY + 0.2 + fr[1] * s; lFc.show(!!run); lFt.show(!!run);
        const T_ = run ? cur.Tint : 20; tM.emissiveIntensity = clamp((T_ - 350) / 700, 0, 1) * 0.3; cM.emissiveIntensity = clamp((T_ - 300) / 800, 0, 1) * 0.9;
        drawDev();
      }
      if (dirty && gD(dt)) { dirty = !!(wt && wt.on); drawBoard(); if (cur) setL(lbl, P.run ? `φ = ${nf(cur.ph, 1)}° · r = ${nf(cur.r, 3)} · T ≈ ${nf(cur.Tint, 0)} °C` : "Зүсэлт зогссон"); }
    },
    read() {
      const c = cur; return [["F_c / F_t", `${nf(fr[0], 0)} / ${nf(fr[1], 0)}`, "Н"], ["t_c", c ? nf(c.tc, 3) : "—", "мм"], ["φ", c ? nf(c.ph, 1) : "—", "°"], ["Зүсэлтийн чадал", nf(fr[0] * num(P.V, 150) / 60000, 2), "кВт"], ["Температур", c && P.run ? nf(c.Tint, 0) : "20", "°C"], ["VB_B", nf(vbNow, 3), "мм"], ["Тестийн тоо", String(tests.filter((q) => q.key === keyOf()).length), ""]];
    },
    busy: () => !!(wt && wt.on),
    snap: () => ({ seed, wid, meas: meas.slice(-40), tests: tests.slice(-30), vb: vbNow, wt: wt ? { on: wt.on, V: wt.V, t: wt.t, key: wt.key, TL: wt.TL, ts: wt.ts, nx: wt.nx, pts: wt.pts.slice(-40) } : null, tay, m: mres ? { Fc: mres.Fc, Ft: mres.Ft, g: mres.g, t: last ? last.t : 0.2, tc: last ? last.tc : 0.4 } : null }),
    load(s) {
      if (!s || typeof s !== "object") return;
      const sd = num(s.seed, seed, 0, 2 ** 32) >>> 0, sdCh = sd !== seed; if (sdCh) { seed = sd; RN = rng(seed); }
      meas = cleanRecs(s.meas, [["g", -10, 20], ["t", 0.05, 0.4], ["V", 20, 600], ["Fc", 0, 1e5], ["Ft", -1e5, 1e5], ["tc", 0.01, 5], ["ph", 0, 60], ["bg", -60, 90], ["u", 0, 100], ["T", 0, 2000], ["vb", 0, 1]], 40);
      // элэгдлийн туршилтын үйл явдлын тоолуур: локал төлөв илүү шинэ (туршилт дуусгасан/зогсоосон/шинээр эхэлсэн) бол хуучин snapshot-ын
      // туршилт, VB, туршилтын жагсаалтыг сэргээхгүй — дууссан туршилт дахин эхлэхгүй
      const sw = clamp(num(s.wid, 0, 0, 1e9) | 0, 0, 1e9), stale = !sdCh && sw < wid;   // seed солигдсон (reset) бол тоолуур дахин эхэлнэ
      if (!stale) { wid = sw; tests = cleanRecs(s.tests, [["V", 20, 600], ["T", 1e-4, 1e5]], 30); vbNow = num(s.vb, 0, 0, 0.5); }
      const w = !stale && s.wt && typeof s.wt === "object" ? s.wt : null;
      if (w) { const pts = Array.isArray(w.pts) ? w.pts.slice(-40).filter((p) => Array.isArray(p) && p.length === 2).map((p) => [num(p[0], 0, 0, 1e5), num(p[1], 0, 0, 1)]) : [];
        const same = wt && wt.key === String(w.key ?? "") && wt.V === num(w.V, 150);
        wt = { on: !!w.on, V: num(w.V, 150, 20, 600), t: num(w.t, 0.2, 0.05, 0.4), key: String(w.key ?? "").slice(0, 80), TL: num(w.TL, 10, 1e-3, 1e6), ts: same && wt.on && w.on ? Math.max(wt.ts, num(w.ts, 0, 0, 1e6)) : num(w.ts, 0, 0, 1e6), nx: num(w.nx, 0, 0, 1e6), pts };
        X.act("wear", { n: wt.on ? "Туршилт зогсоох" : "Элэгдлийн туршилт", on: wt.on }); } else if (!stale) wt = null;
      tay = s.tay && typeof s.tay === "object" ? { n: num(s.tay.n, 0.25, 0.01, 2), C: num(s.tay.C, 100, 1, 1e5), r2: num(s.tay.r2, 0, 0, 1) } : null;
      const m = s.m && typeof s.m === "object" ? s.m : null; if (m) { const t = num(m.t, 0.2, 0.05, 0.4), tc = num(m.tc, 0.4, 0.01, 5), g = num(m.g, 6, -10, 20); mres = { ...merchant(num(m.Fc, 500, 0, 1e5), num(m.Ft, 300, -1e5, 1e5), g, t, tc), Fc: num(m.Fc, 500, 0, 1e5), Ft: num(m.Ft, 300, -1e5, 1e5), g }; } else mres = null;
      last = meas.length ? meas[meas.length - 1] : null;
      const ck = [num(P.g, 6), num(P.t, 0.2), P.mat, P.tool, Math.round(num(P.V, 150) / 5)].join("|"); if (ck !== chipKey) buildZone();
      plot(); dirty = true;
    },
    dispose() { [layer, chip, shear, tool].forEach((o) => o?.geometry.dispose()); wM.dispose(); cM.dispose(); tM.dispose(); shM.dispose(); wTex.dispose(); cTex.dispose(); },
  };
  shadow(holder); shadow(dyn);
  return I;
};

/* ======================= align — тэнхлэг тааруулалт: дулааны өсөлт, хүйтэн зорилт, халуун шалгалт, ИК термографи ======================= */
// Геометр (мм, x — муфтын төвөөс суурин машин руу): индикаторын хавтгай M (моторын гол) ба S (редукторын гол), моторын урд/хойд хөл
const AG = { xM: -75, xS: 75, xF: -220, xB: -480, rpm: 1480 };
// хүлцэл 1480 эрг/мин (1800 эрг/мин ангийн түгээмэл хүснэгт — сургалтын утга): [офсет мм, өнцөг мм/100 мм]
const ATOL = { ex: [0.05, 0.03], ok: [0.10, 0.05] };
// дулааны өсөлт ΔH = α·H·ΔT (сургалтын утга): α — ган/ширэм (1/K), H — суурийн хавтгайгаас голын төв хүртэл (мм): мотор IEC 200L, редукторын оролтын гол;
// τ — халах/хөрөх хугацааны тогтмол (мин), sp — загварын хурдасгал (ажиллах үед, хурдасгасан хөргөлтөд)
const ATH = { al: 11.0e-6, HM: 200, HS: 400, tauH: 30, tauC: 45, spH: 360, spC: 900 };
// муфтын радиаль хөшүүн k (Н/мм), редукторын оролтын холхивч 6312: C, үндсэн эквивалент ачаалал P₀ (кН) — сургалтын утга
const ACP = { k: 3000, C: 81.9, P0: 6.0 };
const AKIND = { ok: "Хэвийн: муфт, холхивч хэвийн халалттай", mis: "Тэнхлэгийн зөрөлт (муфт халж байна)", lub: "Холхивчийн тосолгооны гэмтэл" };
const ATOLT = [0.012, 0.004];   // хүйтэн зорилтыг батлах хүлцэл: офсет мм, өнцөг мм/100 мм
const STK = ["cold", "hot", "tr"], ST = { cold: "хүйтэн", hot: "халуун", tr: "шилжилт" };
// термограмын цэгүүд: [бүтэн нэр, товч, x (дм), y (дм), шошго −1 дээр / +1 доор]
const SPOTS = [["Мотор DE тулгуур (хөл)", "DE хөл", -2.2, 1.42, 1], ["Мотор NDE тулгуур (хөл)", "NDE хөл", -4.8, 1.42, 1], ["Редукторын их бие (голын түвшин)", "Редуктор", 3.0, 2.2, -1],
  ["Уян муфт", "Муфт", 0, 2.45, -1], ["Мотор DE холхивч", "DE холх.", -1.78, 2.45, 1], ["Редукторын оролтын холхивч", "Ред. холх.", 1.2, 2.45, 1]];
const SPC = ["#2563eb", "#0891b2", "#64748b", "#dc2626", "#7c3aed", "#f59e0b"];
const IRSPEC = [["fr", 0, 1], ["s0", -50, 250], ["s1", -50, 250], ["s2", -50, 250], ["s3", -50, 250], ["s4", -50, 250], ["s5", -50, 250], ["s6", -50, 250]];
const IRW = 160, IRH = 96, IRX0 = -6.2, IRX1 = 6.2, IRY0 = 5.0, IRY1 = 0.3, TRN = 96, TRS = 6;
// «iron» палитр: хар → нил ягаан → улаан → улбар шар → шар → цагаан (256 × RGB)
const IRON = (() => {
  const k = [[0, 0, 0, 0], [0.18, 40, 0, 110], [0.4, 170, 20, 120], [0.6, 235, 90, 20], [0.8, 255, 190, 20], [1, 255, 255, 235]], o = new Uint8Array(768);
  for (let i = 0; i < 256; i++) { const t = i / 255; let j = 0; while (j < k.length - 2 && t > k[j + 1][0]) j++; const a = k[j], b = k[j + 1], f = clamp((t - a[0]) / (b[0] - a[0]), 0, 1); for (let c = 0; c < 3; c++) o[3 * i + c] = Math.round(lerp(a[c + 1], b[c + 1], f)); }
  return o;
})();
// цагны төрлийн индикатор (0.01 мм хуваарь, 1 эргэлт = 1 мм); нүүр +z, плунжер −y тийш
function dial(X, sl, own_) {
  const r = 0.17, g = new T.Group(), body = X.cyl(r, r, 0.1, "#cbd5e1", { m: 0.6, r: 0.3, seg: 28 }); body.rotation.x = Math.PI / 2; body.position.z = -0.1; g.add(body);
  const [cv, c] = canvas(256, 256); c.fillStyle = "#fbfbf7"; c.fillRect(0, 0, 256, 256); c.translate(128, 128); c.strokeStyle = "#111827";
  for (let i = 0; i < 100; i++) { const a = i / 100 * TAU, l = i % 10 ? (i % 5 ? 9 : 14) : 20; c.lineWidth = i % 10 ? 1.4 : 3; c.beginPath(); c.moveTo(Math.sin(a) * 118, -Math.cos(a) * 118); c.lineTo(Math.sin(a) * (118 - l), -Math.cos(a) * (118 - l)); c.stroke(); }
  c.font = F(19, 800); c.fillStyle = "#111827"; c.textAlign = "center"; c.textBaseline = "middle";
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; c.fillText(String(i * 10), Math.sin(a) * 84, -Math.cos(a) * 84); }
  c.font = F(17, 700); c.fillText("0.01 мм", 0, 40);
  const tex = ctex(cv), fm = new T.MeshBasicMaterial({ map: tex, toneMapped: false }), face = new T.Mesh(new T.CircleGeometry(r * 0.94, 36), fm); face.position.z = 0.002; g.add(face);
  const nm = X.mat("#dc2626", { r: 0.4 }), ng = new T.BoxGeometry(0.014, r * 0.85, 0.005); ng.translate(0, r * 0.85 / 2 - r * 0.1, 0); const nd = new T.Mesh(ng, nm); nd.position.z = 0.008; g.add(nd);
  const stem = X.cyl(0.018, 0.018, sl, "#9ca3af", { m: 0.8, seg: 8 }); stem.position.y = -r - sl; g.add(stem);
  own_.push(tex, fm);
  return { g, set(mm) { nd.rotation.z = -fin(mm) * TAU; } };
}

M.align = (X) => {
  const P = X.p, YC = 2.45, YB = 1.25, SH0 = 0.15, MU = 0.01;   // голын төвийн өндөр, суурийн дээд тал, жийрэгний нэрлэсэн зузаан (дүрслэл), мм → нэгж
  const owned = [];
  let seed = newSeed(), RN = rng(seed), RS = rng(seed ^ 0x9e37), mis = { y0: 0, a: 0, z0: 0, b: 0 }, soft = null, S6 = -0.05, sagMeas = null, sfChk = false, sfFix = false, hint = false;
  let nApply = 0, measAfter = true, meas = [], th = 0, rot = null, dirty = true, aRes = null, thv = 0;
  // дулааны төлөв: frac 0 (хүйтэн) … 1 (тэнцвэрт халуун); tp — тулгуур бүрийн ΔT (K) ба орчны T₀; kind — тохиолдлын төрөл; lub — тосолгооны гэмтэлтэй холхивч (M | S)
  let frac = 1, cool = false, simMin = 0, tp = { F: 22, B: 12, S: 56, amb: 20 }, kind = "mis", lub = null, lubFix = false;
  let tgt = null, nTgt = 0, coldOk = false, hotChk = false, dxDone = false, dxOk = false, dxN = 0, eqN = false, irs = [], anF = -1, anD = true, lSig = "";
  const bias = new Float64Array(7), spT = new Float64Array(7), th6 = { e: 0, F: 0, dTc: 0, dTm: 0, dTs: 0 };
  const HB = { y0: 0, a: 0, z0: 0, b: 0 }, RB = { y0: 0, a: 0, z0: 0, b: 0 };   // халуун зөрөлт ба зорилтын үлдэгдлийн буфер (tick-д объект үүсгэхгүй)
  const LIM = [20, 0.1];   // загварын зөрөлтийн хязгаар: офсет мм, налуу мм/мм (shift ба load-д ижил)
  const hcyl = (r, h, c, o) => { const m = X.cyl(r, r, h, c, o); m.geometry.translate(0, -h / 2, 0); m.geometry.rotateZ(Math.PI / 2); return m; };
  /* --- суурь, мотор, муфт, редуктор --- */
  X.add(X.rbox(14.6, 0.9, 4.2, 0.08, "#334155", { r: 0.6 }), 0, 0, 0.6);
  const base = X.box(12.2, YB - 0.9, 2.4, "#3f4a5a", { m: 0.5, r: 0.45 }); X.add(base, -0.6, 0.9, 0); X.tag(base, "Гагнасан ган суурь (бетон суурин дээр цутгалттай)");
  const motG = new T.Group(); X.add(motG, 0, YC, 0);
  const finsP = []; for (let i = 0; i <= 24; i++) finsP.push([0.92 + (i % 2 ? 0.07 : 0), i / 24 * 3.3]);
  const mBody = X.lathe(finsP, "#2563eb", { seg: 40 }); mBody.rotation.z = Math.PI / 2; mBody.position.x = -1.75; motG.add(mBody);
  X.tag(mBody, `Асинхрон мотор 30 кВт, 1480 эрг/мин, IEC 200L (H = ${ATH.HM} мм) — хөдлөх машин: жийрэг ба хажуугийн түлхэлтээр засна`);
  const fan = hcyl(0.88, 0.5, "#1e3a8a", { m: 0.4 }); fan.position.x = -5.3; motG.add(fan);
  const tbox = X.box(0.8, 0.45, 0.7, "#1e40af", { m: 0.4 }); tbox.position.set(-3.4, 0.9, 0); motG.add(tbox);
  const loto = X.box(0.2, 0.28, 0.12, "#dc2626", { e: "#dc2626", ei: 0.3 }); loto.position.set(-3.4, 1.35, 0.25); motG.add(loto); X.tag(loto, "LOTO цоож: хэмжилт, засварын үед мотор тэжээлээс салгагдсан");
  const feet = [], FY0 = -(YC - YB) + SH0;
  for (const x of [AG.xF, AG.xB]) for (const sz of [-1, 1]) { const f = X.box(0.5, 0.45, 0.36, "#1e3a8a", { m: 0.4 }); f.position.set(x * MU, FY0, sz * 0.78); motG.add(f); feet.push(f); }
  const shims = feet.map((f, i) => X.add(X.box(0.5, 0.1, 0.36, "#d4d4d8", { m: 0.85, r: 0.25 }), (i < 2 ? AG.xF : AG.xB) * MU, YB, (i % 2 ? 1 : -1) * 0.78));
  shims.forEach((s) => X.tag(s, "Жийрэгний багц (нерж. ган 0.05–1 мм) — дарж сул хөлийг шалгана", () => I.onAction("sf")));
  const mShaft = new T.Group(); mShaft.position.x = -0.02; motG.add(mShaft);
  const msh = hcyl(0.19, 1.6, "#9ca3af", { m: 0.85, r: 0.25 }); msh.position.x = -0.85; mShaft.add(msh);
  const hubM = hcyl(0.55, 0.5, "#6b7280", { m: 0.7, r: 0.3 }); hubM.position.x = -0.25; mShaft.add(hubM);
  const sShaft = new T.Group(); X.add(sShaft, 0.02, YC, 0);
  const hubS = hcyl(0.55, 0.5, "#6b7280", { m: 0.7, r: 0.3 }); hubS.position.x = 0.25; sShaft.add(hubS);
  const ssh = hcyl(0.19, 1.0, "#9ca3af", { m: 0.85, r: 0.25 }); ssh.position.x = 0.9; sShaft.add(ssh);
  const spider = hcyl(0.5, 0.04, "#f59e0b", { r: 0.6 }); X.add(spider, 0, YC, 0); X.tag(spider, "Уян муфт (эластомер од), D = 110 мм: зөрөлт ихсэхэд эластомер халж, хөрш холхивчийг ачаална");
  [hubM, hubS].forEach((h) => X.tag(h, "Муфтын хаб: индикаторын баглааг энд бэхэлнэ"));
  const gbx = X.rbox(3.8, 2.6, 2.4, 0.12, "#64748b", { m: 0.35, r: 0.5 }); X.add(gbx, 3.0, YB, 0);
  X.tag(gbx, `Цилиндр араат редуктор — суурин машин: оролтын гол H = ${ATH.HS} мм, холхивч 6312; ажиллах үед тосны ваннаас их бие ${"≈"}50–65 K халж гол дээшилнэ`);
  const seal = X.add(hcyl(0.45, 0.1, "#475569", { m: 0.5 }), 1.1, YC, 0);
  const outS = X.add(hcyl(0.24, 1.2, "#9ca3af", { m: 0.85, r: 0.25 }), 5.4, YB + 0.9, 0);
  const gY0 = gbx.position.y, sealY0 = seal.position.y, outY0 = outS.position.y;
  // инфраред термокамер гурван хөлт тавиур дээр (муфт ба моторын тал руу чиглэсэн)
  const irG = new T.Group(); X.add(irG, -6.3, 0, 3.4, Math.atan2(-5.3, 3.4));
  for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.5, lg = X.cyl(0.03, 0.03, 2.6, "#1f2937", { m: 0.5, seg: 6 }); lg.position.set(Math.cos(a) * 0.7, 0, Math.sin(a) * 0.7); lg.rotation.set(-0.27 * Math.sin(a), 0, 0.27 * Math.cos(a)); irG.add(lg); }
  const camB = X.rbox(0.44, 0.38, 0.62, 0.05, "#374151", { m: 0.3, r: 0.5 }); camB.position.set(0, 2.6, 0); irG.add(camB);
  const lens = X.cyl(0.13, 0.13, 0.16, "#111827", { m: 0.4, seg: 18 }); lens.rotation.x = Math.PI / 2; lens.position.set(0, 2.79, -0.46); irG.add(lens);
  const grip = X.box(0.1, 0.06, 0.4, "#f59e0b", { r: 0.5 }); grip.position.set(0, 3.02, 0); irG.add(grip);
  X.tag(irG, "Инфраред (IR) термокамер 320×240, NETD ≤ 0.05 K, ±2 °C, ε = 0.95: муфт, холхивч, их биеийн гадаргуугийн температур — дарж термограм бүртгэнэ", () => I.onAction("ir"));
  // индикаторын баглаа: A — суурин голд бэхэлж моторын голыг M хавтгайд, B — моторын голд бэхэлж редукторын голыг S хавтгайд уншина
  const brA = new T.Group(), brB = new T.Group(); brA.position.z = 0.12; brB.position.z = -0.12; sShaft.add(brA); mShaft.add(brB);
  const mkBr = (grp, xa, xb, yb, own_) => {
    const bar = hcyl(0.03, Math.abs(xb - xa), "#e5e7eb", { m: 0.8, seg: 8 }); bar.position.set((xa + xb) / 2, yb, 0); grp.add(bar);
    const cl = X.box(0.16, yb + 0.03 - 0.55, 0.16, "#111827", { m: 0.4 }); cl.position.set(xa, 0.55, 0); grp.add(cl);
    const yd = yb - 0.2, d = dial(X, yd - 0.17 - 0.2, own_); d.g.position.set(xb, yd, 0); grp.add(d.g); return d;
  };
  const dA = mkBr(brA, 0.25, AG.xM * MU - 0.02, 0.9, owned), dB = mkBr(brB, -0.25, AG.xS * MU + 0.02, 1.15, owned);
  X.tag(brA, "Индикатор A (суурин голд): моторын голыг M хавтгайд уншина", () => I.onAction("meas"));
  X.tag(brB, "Индикатор B (моторын голд): редукторын голыг S хавтгайд уншина", () => I.onAction("meas"));
  const lzA = X.box(0.3, 0.36, 0.3, "#dc2626", { m: 0.3 }), lzB = X.box(0.3, 0.36, 0.3, "#111827", { m: 0.3 }); lzA.position.set(-0.8, 0.19, 0); lzB.position.set(0.8, 0.19, 0); mShaft.add(lzA); sShaft.add(lzB);
  const bGeo = new T.CylinderGeometry(0.008, 0.008, 1, 6), bMat = new T.MeshBasicMaterial({ color: 0xff2020, toneMapped: false }), beam = new T.Mesh(bGeo, bMat); X.g.add(beam); owned.push(bGeo, bMat);
  X.tag(lzA, "Лазер тааруулалтын толгой (2 тэнхлэгт PSD) — 9–12–3 байрлалд хэмжинэ", () => I.onAction("meas"));
  const tab = X.device({ w: 2.8, h: 1.95, d: 0.5, color: "#0f172a", screen: { w: 2.6, h: 1.5, y: 1.12, px: 640, bg: "#0b1020" }, label: "ТААРУУЛАЛТ", labelColor: "#94a3b8", labelY: 0.16 });
  X.add(tab.g, 5.4, 0.9, 2.1, -0.4); X.tag(tab.g, "Тааруулалтын дэлгэц: 9–12–3 заалт, офсет, өнцөг, хүйтэн зорилт, дулааны төлөв");
  const an = board(X, 5.0, 2.5, { y: 4.4, px: 1024, bg: "#0b1020", frame: "#111827" }); X.add(an.g, 2.9, 0, -2.7);
  X.tag(an.g, "ИК термограм: камерын дүрс (iron палитр), Sp1–Sp6 цэгийн температур, орчны T₀, дулааны төлөв ба dT/dt");
  const lbl = X.label("", [-2.8, 4.5, 0], { cls: "big" });
  /* --- дулааны загвар --- */
  const gF = () => ATH.al * ATH.HM * tp.F, gB = () => ATH.al * ATH.HM * tp.B, dHS = () => ATH.al * ATH.HS * tp.S;
  const gSl = () => (gB() - gF()) / (AG.xB - AG.xF), gM = (x) => gF() + gSl() * (x - AG.xF);
  // хүйтэн зорилт: халуун үед харьцангуй зөрөлт 0 байхын тулд моторын голыг хүйтэн үед y_t(x) = ΔH_S − g_M(x)-д тавина
  const tgtTrue = () => ({ y0: dHS() - gM(0), a: -gSl() });
  // бүрэн халуун (frac = 1) үеийн харьцангуй зөрөлт ба муфтын нэгдсэн зөрөлт e (мм)
  const hotMis = () => { HB.y0 = mis.y0 + gM(0) - dHS(); HB.a = mis.a + gSl(); HB.z0 = mis.z0; HB.b = mis.b; return HB; };
  const eMis = (h) => Math.hypot(h.y0, h.z0) + 1.1 * Math.hypot(h.a, h.b) * 100;
  const stOf = () => frac < 0.05 ? "cold" : frac >= 0.95 ? "hot" : "tr";
  // гадаргуугийн температурын хурд, K/ц (редукторын их бие): ажиллах үед халалт, бусад үед хөргөлт (загварын цагаар)
  const rateKh = () => P.run ? tp.S * (1 - frac) * 60 / ATH.tauH : -tp.S * frac * 60 / ATH.tauC;
  function mkBias() { const R2 = rng(seed ^ 0x51ed27); for (let i = 0; i < 7; i++) bias[i] = 0.3 * R2.g(); }
  // цэгүүдийн температур (Sp1–Sp6, T₀) — урьдчилан хуваарилсан массивт; холхивч: хөрш хэсэг + 4 (3) K + 0.01·F, тосолгооны гэмтэлд +24 K
  function therm() {
    const h = hotMis(), e = eMis(h), F = ACP.k * e, lb = lubFix ? null : lub;
    th6.e = e; th6.F = F; th6.dTc = Math.min(80, 5 + 900 * e * e);
    th6.dTm = tp.F + 4 + 0.01 * F + (lb === "M" ? 24 : 0); th6.dTs = tp.S + 3 + 0.01 * F + (lb === "S" ? 24 : 0);
    const a = tp.amb, f = frac;
    spT[0] = a + f * tp.F + bias[0]; spT[1] = a + f * tp.B + bias[1]; spT[2] = a + f * tp.S + bias[2];
    spT[3] = a + f * th6.dTc + bias[3]; spT[4] = a + f * th6.dTm + bias[4]; spT[5] = a + f * th6.dTs + bias[5]; spT[6] = a + 0.3 * bias[6];
  }
  /* --- тааруулалтын загвар --- */
  const ymh = (x) => mis.y0 + mis.a * x + frac * (gM(x) - dHS()), zm = (x) => mis.z0 + mis.b * x;
  function newCase() {
    const r = RS, sg = () => (r() < 0.5 ? -1 : 1), nz = () => 2 * r() - 1;
    tp = { F: +lerp(15, 28, r()).toFixed(1), B: +lerp(8, 16, r()).toFixed(1), S: +lerp(50, 65, r()).toFixed(1), amb: +lerp(12, 28, r()).toFixed(1) };
    const u = r(); kind = u < 0.6 ? "mis" : u < 0.8 ? "lub" : "ok"; lub = kind === "lub" ? (r() < 0.5 ? "M" : "S") : null; lubFix = false;
    const t = tgtTrue();
    if (kind === "mis" && r() < 0.5) mis = { y0: sg() * lerp(0.25, 0.6, r()), a: sg() * lerp(0.05, 0.25, r()) / 100, z0: sg() * lerp(0.1, 0.45, r()), b: sg() * lerp(0.05, 0.2, r()) / 100 };
    else if (kind === "mis") mis = { y0: 0.02 * nz(), a: 0.008 * nz() / 100, z0: 0.025 * nz(), b: 0.008 * nz() / 100 };   // өмнө нь хүйтэн үед «0»-д тааруулсан
    else mis = { y0: t.y0 + 0.015 * nz(), a: t.a + 0.006 * nz() / 100, z0: 0.02 * nz(), b: 0.006 * nz() / 100 };
    soft = r() < 0.7 ? { foot: Math.floor(r() * 4) % 4, gap: lerp(0.08, 0.16, r()) } : null; S6 = -lerp(0.03, 0.07, r());
    mkBias();
  }
  function clearCase() {
    sagMeas = null; sfChk = sfFix = hint = false; nApply = 0; measAfter = true; meas = []; aRes = null; rot = null; th = 0;
    frac = 1; cool = false; simMin = 0; tgt = null; nTgt = 0; coldOk = hotChk = dxDone = dxOk = false; dxN = 0; eqN = true; irs = []; anF = -1; anD = true; lSig = ""; trClear();
  }
  // урд/хойд хөлийн босоо (hz = false) эсвэл хэвтээ шилжилт → голын шугам
  function shift(f, b, hz) { const d = (b - f) / (AG.xB - AG.xF), o = f - d * AG.xF; if (hz) { mis.b = clamp(mis.b + d, -LIM[1], LIM[1]); mis.z0 = clamp(mis.z0 + o, -LIM[0], LIM[0]); } else { mis.a = clamp(mis.a + d, -LIM[1], LIM[1]); mis.y0 = clamp(mis.y0 + o, -LIM[0], LIM[0]); } anD = true; }
  // засаагүй сул хөл: боолт чангалах бүрт байрлал санамсаргүй өөрчлөгдөнө
  function distort() { if (!soft || sfFix) return; const e = (RN() - 0.5) * 1.2 * soft.gap; soft.foot < 2 ? shift(e, 0, false) : shift(0, e, false); }
  // индикаторын заалт (θ = 0 — 12 цаг, +90° — 3 цаг): гадаргуу ойртох тусам +; баглааны унжилт −S₆/2·cos θ; дулааны өсөлт frac-аар
  const rawR = (dv, dh, t, sag) => dv * Math.cos(t) + dh * Math.sin(t) - sag / 2 * Math.cos(t);
  const sagOf = () => P.meth === "laser" ? 0 : S6;
  const readA = (t) => rawR(ymh(AG.xM), zm(AG.xM), t, sagOf()), readB = (t) => rawR(-ymh(AG.xS), -zm(AG.xS), t, sagOf());
  function evalReadings(A, B, useSag) {
    const sc = useSag ? (sagMeas ?? 0) / 2 : 0, yM = A[1] - A[2] / 2 + sc, zM = A[2] / 2, yS = -(B[1] - B[2] / 2 + sc), zS = -B[2] / 2, D = AG.xS - AG.xM;
    const a = (yS - yM) / D, b = (zS - zM) / D, y0 = yM - a * AG.xM, z0 = zM - b * AG.xM;
    return { y0, a, z0, b };
  }
  const inTol = (e, t) => Math.max(Math.abs(e.y0), Math.abs(e.z0)) <= t[0] && Math.max(Math.abs(e.a), Math.abs(e.b)) * 100 <= t[1];
  const resid = (e) => { if (!tgt) return e; RB.y0 = e.y0 - tgt.y0; RB.a = e.a - tgt.a; RB.z0 = e.z0; RB.b = e.b; return RB; };
  function startMeas() {
    if (P.run) { X.note("Машин ажиллаж байна — зогсоож, LOTO цоожоор тэжээлийг салгасны дараа хэмжинэ", true); return; }
    if (rot) return;
    distort(); th = ((th + Math.PI) % TAU + TAU) % TAU - Math.PI;
    rot = newRot(false); dirty = true;
  }
  const ROTQ = [-Math.PI / 2, 0, Math.PI / 2];
  const newRot = (remote) => ({ seq: ROTQ, i: 0, wait: 0, z: [0, 0], A: [0, 0, 0], B: [0, 0, 0], remote });
  function rotTick(dt) {
    const R_ = rot;
    if (R_.wait > 0) { R_.wait -= dt; return; }
    if (R_.i >= 3) return;
    const tg = R_.seq[R_.i], d = tg - th, st = Math.PI / 2 * dt * 1.2;
    if (Math.abs(d) > st) { th += Math.sign(d) * st; return; }
    th = tg; if (R_.remote) return;   // хамтрагчийн эргэлт: дараагийн байрлал/заалтыг snapshot-оор хүлээнэ
    const lz = P.meth === "laser", q = lz ? 1000 : 100, nz = lz ? 0.001 : 0.004;
    if (R_.i === 0) { R_.z[0] = readA(th); R_.z[1] = readB(th); }
    R_.A[R_.i] = Math.round((readA(th) - R_.z[0] + (R_.i ? nz * RN.g() : 0)) * q) / q;
    R_.B[R_.i] = Math.round((readB(th) - R_.z[1] + (R_.i ? nz * RN.g() : 0)) * q) / q;
    R_.i++; R_.wait = 0.45; dirty = true;
    if (R_.i >= 3) { rot = null; finishMeas(R_.A, R_.B); }
  }
  const sgn = (v, d = 3) => (v >= 0 ? "+" : "") + nf(v, d);
  function finishMeas(A, B) {
    const lz = P.meth === "laser", e = evalReadings(A, B, !!P.sagc && !lz), st = stOf(); aRes = e; measAfter = true;
    meas.push({ A: A.slice(), B: B.slice(), lz: lz ? 1 : 0, st: STK.indexOf(st), ...e }); if (meas.length > 20) meas.shift();
    const dg = lz ? 3 : 2, v3 = (r) => r.map((v) => v.toFixed(dg)).join(" / ");
    X.row([lz ? "лазер" : "урвуу инд.", st === "tr" ? `шилжилт ${nf(frac * 100, 0)} %` : ST[st], v3(A), v3(B), nf(e.y0, 3), nf(e.z0, 3), nf(e.a * 100, 3), nf(e.b * 100, 3)]);
    if (st === "cold") {
      if (lz || (sagMeas != null && P.sagc)) X.step(2);
      if (tgt) { const r = resid(e), ok = inTol(r, ATOL.ok); if (ok) { coldOk = true; X.step(4); }
        X.note(`Хүйтэн хэмжилт: зорилтоос офсет V ${sgn(r.y0)} / H ${sgn(r.z0)} мм, өнцөг V ${sgn(r.a * 100)} / H ${sgn(r.b * 100)} мм/100 — ${ok ? "зорилтод хүрлээ; одоо ажиллуулж тэнцвэрт хүргэнэ" : "зорилтод хүрээгүй"}`); }
      else X.note(`Хүйтэн хэмжилт: офсет V ${sgn(e.y0)} / H ${sgn(e.z0)} мм, өнцөг V ${sgn(e.a * 100)} / H ${sgn(e.b * 100)} мм/100. Хүйтэн зорилтыг (ΔH) батлаагүй — «0» нь халуун үед зөв биш`);
    } else if (st === "hot") {
      const ok = inTol(e, ATOL.ok); if (coldOk) hotChk = true; if (ok && coldOk) X.step(6);
      X.note(ok ? `Халуун хэмжилт: ажлын төлөвт офсет V ${sgn(e.y0)} мм — зөрөлт хүлцэлд` : `Халуун хэмжилт: офсет V ${sgn(e.y0)} / H ${sgn(e.z0)} мм, өнцөг V ${sgn(e.a * 100)} мм/100 — ажлын төлөвт хүлцлээс гарсан`, !ok);
    } else X.note(`Шилжилтийн төлөвт (дулаан ${nf(frac * 100, 0)} %) хэмжив — хүйтэн ч, халуун ч биш тул дүгнэлтэд ашиглахгүй`, true);
    plotAl();
  }
  function applyFix() {
    if (P.run) { X.note("Машин ажиллаж байна — засвар хийхгүй", true); return; }
    if (rot) return;
    const f = num(P.shf, 0, -3, 3), b = num(P.shb, 0, -3, 3), hf = num(P.mvf, 0, -3, 3), hb = num(P.mvb, 0, -3, 3);
    if (!f && !b && !hf && !hb) { X.note("Жийрэг эсвэл хажуугийн шилжилтийн утгыг оруулна уу", true); return; }
    shift(f + 0.006 * RN.g(), b + 0.006 * RN.g(), false); shift(hf + 0.012 * RN.g(), hb + 0.012 * RN.g(), true); distort(); nApply++; measAfter = false; coldOk = hotChk = false; anD = true;
    for (const k of ["shf", "shb", "mvf", "mvb"]) X.setParam(k, 0);
    X.note(`Засвар: жийрэг урд ${nf(f, 2)} / хойд ${nf(b, 2)} мм, хажуу урд ${nf(hf, 2)} / хойд ${nf(hb, 2)} мм — хүйтэн үед дахин хэмжинэ үү`); dirty = true;
  }
  function softFoot() {
    if (P.run) { X.note("Машин ажиллаж байна — зогсооно уу", true); return; }
    sfChk = true;
    const v = [0, 1, 2, 3].map((i) => +(soft && i === soft.foot && !sfFix ? soft.gap + 0.005 * RN.g() : Math.abs(0.008 * RN.g())).toFixed(3)), bad = Math.max(...v) > 0.05;
    if (!bad) X.step(1);
    X.result(`<b>Сул хөлийн шалгалт</b> (хөл бүрийн боолтыг сулруулж өргөлтийг индикатороор хэмжив): урд-зүүн ${v[0]}, урд-баруун ${v[1]}, хойд-зүүн ${v[2]}, хойд-баруун ${v[3]} мм. ` +
      (bad ? "<b>0.05 мм-ээс их — сул хөл байна.</b> «Сул хөлийг засах»-аар тухайн хөлд жийрэг нэмнэ; засахгүй бол боолт чангалах бүрт байрлал өөрчлөгдөж хэмжилт давтагдахгүй." : "Бүх хөл 0.05 мм-ээс бага — хэвийн."));
    dirty = true;
  }
  function sagCheck() {
    if (P.meth === "laser") { X.note("Лазерын аргад баглааны унжилт байхгүй", true); return; }
    sagMeas = +(S6 + 0.003 * RN.g()).toFixed(3); X.note(`Баглааны унжилт (туршилтын хоолой дээр, 12 → 6 цаг): ${sagMeas} мм`);
    if (aRes && meas.length) { const m = meas[meas.length - 1]; aRes = evalReadings(m.A, m.B, !!P.sagc && !m.lz); plotAl(); }
    dirty = true;
  }
  /* --- термографи: термограм бүртгэх, онош --- */
  function irRecord() {
    therm(); const st = stOf(), q = { key: "", fr: +frac.toFixed(3) }, b0 = irs.find((r) => r.fr >= 0.95);
    for (let i = 0; i < 7; i++) q["s" + i] = +spT[i].toFixed(1);
    irs.push(q); if (irs.length > 12) irs.splice(1, 1);   // эхний (суурь) термограмыг хадгална
    const rows = SPOTS.map((s, i) => [`Sp${i + 1} ${esc(s[0])}`, nf(spT[i], 1), nf(spT[i] - spT[6], 1)]); rows.push(["T₀ орчин (тусгагдсан)", nf(spT[6], 1), "—"]);
    X.result(`<b>Термограм</b> (ε = 0.95, дулаан ${nf(frac * 100, 0)} % — ${ST[st]}):` + tbl(["Цэг", "T, °C", "ΔT = T − T₀, K"], rows) +
      `Муфт − T₀ = <b>${nf(spT[3] - spT[6], 1)} K</b>; DE холхивч − DE хөл = <b>${nf(spT[4] - spT[0], 1)} K</b>; ред. холхивч − редуктор = <b>${nf(spT[5] - spT[2], 1)} K</b> (сургалтын шалгуур 15 K). ` +
      (st !== "hot" || !P.run ? "<b>Анхаар:</b> машин ажиллаж буй тэнцвэрт халуун төлөвт биш — ΔT бага гарч, дулааны өсөлт ба зорилт буруу тооцогдоно." : "ΔT-г ΔH = α·H·ΔT-д ашиглана.") +
      (b0 && st === "hot" ? ` Эхний халуун термограмтай харьцуулбал: муфт − T₀ ${nf(b0.s3 - b0.s6, 1)} → ${nf(q.s3 - q.s6, 1)} K, DE холхивч − хөл ${nf(b0.s4 - b0.s0, 1)} → ${nf(q.s4 - q.s0, 1)} K, ред. холхивч − редуктор ${nf(b0.s5 - b0.s2, 1)} → ${nf(q.s5 - q.s2, 1)} K.` : ""));
  }
  function diag() {
    if (!P.run || stOf() !== "hot") { X.note("Онош тавихын тулд машин ажиллаж, дулааны тэнцвэрт ойр (дулаан ≥ 95 %) байх ёстой", true); return; }
    // үнэн нь термограм дээр харагдах шалгуураар: муфт T₀-оос > 15 K → зөрөлт; эс бөгөөс холхивч хөршөөсөө > 15 K → тосолгоо
    therm(); const cT = spT[3] - spT[6], misP = cT > 15, lbV = spT[4] - spT[0] > 15 || spT[5] - spT[2] > 15, lb = lubFix ? null : lub;
    const truth = misP ? "mis" : lbV ? "lub" : "ok", d = okey(AKIND, P.dx, "ok"), ok = d === truth || (misP && !!lb && d === "lub");
    const first = !dxDone; dxDone = true; dxN++; if (first) dxOk = ok; const reveal = ok || dxN >= 2;
    if (ok) X.step(0);
    if (ok && d === "lub") { lubFix = true; anD = true; }   // зөв оношилсон бол холхивчийг дахин тосолж засна
    X.result(`<b>Онош:</b> ${esc(AKIND[d])} — ${ok ? "<b>зөв</b>" : reveal ? `<b>буруу</b>; бодит төлөв: ${esc(AKIND[truth])}` : "<b>буруу</b> — термограмын шалгуурыг (муфт, холхивч − хөрш) дахин харна уу"}. ` +
      `Шинж: муфт T₀-оос ${nf(spT[3] - spT[6], 1)} K, DE холхивч − DE хөл ${nf(spT[4] - spT[0], 1)} K, ред. холхивч − редуктор ${nf(spT[5] - spT[2], 1)} K (сургалтын шалгуур 15 K). ` +
      (truth === "mis" && reveal ? `Ажлын төлөвт муфтын зөрөлт e ≈ ${nf(th6.e, 2)} мм → холхивчид радиаль хүч F = k·e ≈ ${nf(th6.F, 0)} Н. Зогсоож LOTO хийгээд хүйтэн зорилт руу тааруулна. ` : "") +
      (ok && d === "lub" ? "Холхивчийг дахин тосолж засав — термограм хэвийн болно. " : "") + (misP && lb && reveal ? "Зөрөлттэй зэрэг нэг холхивчийн тосолгоо муу байна. " : "") + (first ? `<b>Оноо (эхний оролдлого): ${ok ? 100 : 30}/100.</b>` : "Давтан оролдлого — эцсийн үнэлгээнд эхний оношийн дүн тооцогдоно.")); anD = true;
    dirty = true;
  }
  function tgtCheck() {
    const t = tgtTrue(), v = num(P.tgV, 0, -0.5, 0.5), a = num(P.tgA, 0, -0.1, 0.1), dv = v - t.y0, da = a - t.a * 100;
    if (Math.abs(dv) <= ATOLT[0] && Math.abs(da) <= ATOLT[1]) {
      tgt = { y0: v, a: a / 100 }; coldOk = hotChk = false; X.step(3); plotAl();
      X.result(`<b>Хүйтэн зорилт батлагдлаа:</b> офсет V ${sgn(v)} мм, өнцөг V ${sgn(a)} мм/100 мм (муфтын төвд). ` +
        `Тооцоо: ΔH<sub>S</sub> = α·H<sub>S</sub>·ΔT<sub>S</sub> = ${nf(dHS(), 3)} мм, g<sub>F</sub> = ${nf(gF(), 3)}, g<sub>B</sub> = ${nf(gB(), 3)} мм → g<sub>M</sub>(0) = ${nf(gM(0), 3)} мм; ` +
        `хүйтэн үед мотор урд хөлөөрөө ${nf(t.y0 + t.a * AG.xF, 3)}, хойд хөлөөрөө ${nf(t.y0 + t.a * AG.xB, 3)} мм өндөр байна. Хэвтээ хавтгайд зорилт 0.`);
    } else {
      nTgt++;
      X.note(`Зорилт зөрүүтэй (${Math.abs(dv) > ATOLT[0] ? "офсет" : ""}${Math.abs(dv) > ATOLT[0] && Math.abs(da) > ATOLT[1] ? ", " : ""}${Math.abs(da) > ATOLT[1] ? "өнцөг" : ""}): ` +
        "ΔT-г тэнцвэрт халуун термограмаас (T − T₀) аваад ΔH = α·H·ΔT, g_M(x)-г хөлүүдээс муфтын төв рүү шугаман үргэлжлүүлж тооцно уу", true);
    }
    dirty = true;
  }
  const L10h = (F) => 1e6 / (60 * AG.rpm) * (ACP.C / (ACP.P0 + F / 1000)) ** 3;
  function evaluate() {
    therm();
    const h = hotMis(), ex = inTol(h, ATOL.ex), ok = inTol(h, ATOL.ok), bad = [], t = tgtTrue(), e0 = Math.abs(t.y0) + 1.1 * Math.abs(t.a) * 100;
    let sc = ex ? 100 : ok ? 80 : 30;
    if (!sfChk) { sc -= 10; bad.push("сул хөлийг шалгаагүй"); } else if (soft && !sfFix) { sc -= 20; bad.push("сул хөлийг засаагүй"); }
    if (P.meth !== "laser" && (sagMeas == null || !P.sagc)) { sc -= 10; bad.push("баглааны унжилтыг тооцоонд оруулаагүй"); }
    if (!tgt) { sc -= 15; bad.push("хүйтэн зорилтыг (ΔH) батлаагүй"); } else if (nTgt > 2) { sc -= Math.min(15, 5 * (nTgt - 2)); bad.push(`зорилтыг ${nTgt + 1} оролдлогоор батлав`); }
    if (!measAfter) { sc -= 15; bad.push("сүүлийн засварын дараа дахин хэмжээгүй"); }
    if (!hotChk) { sc -= 15; bad.push("зорилтод хүрсний дараа халуун хэмжилтээр шалгаагүй"); }
    if (!dxDone) { sc -= 10; bad.push("термографын онош тавиагүй"); } else if (!dxOk) { sc -= 10; bad.push("эхний онош буруу"); }
    if (lub && !lubFix) { sc -= 15; bad.push("холхивчийн тосолгооны гэмтэл засагдаагүй"); }
    if (hint) { sc -= 15; bad.push("тооцооны зөвлөгөө ашигласан"); }
    if (nApply > 3) { sc -= 5 * (nApply - 3); bad.push(`${nApply} удаа засвар хийсэн`); }
    sc = clamp(sc, 0, 100); const l0 = L10h(0), l1 = L10h(th6.F), hotI = irs.filter((r) => r.fr >= 0.95), ir0 = hotI.length > 1 ? hotI[0] : null, ir1 = ir0 ? hotI[hotI.length - 1] : null;
    X.result(`<b>Тааруулалтын дүн — ажлын (халуун) төлөвт</b>, муфтын төвд: офсет V ${sgn(h.y0)}, H ${sgn(h.z0)} мм; өнцөг V ${sgn(h.a * 100)}, H ${sgn(h.b * 100)} мм/100 мм. ` +
      `Хүлцэл (1480 эрг/мин, сургалтын): маш сайн ≤ ${ATOL.ex[0]} мм ба ≤ ${ATOL.ex[1]} мм/100, зөвшөөрөгдөх ≤ ${ATOL.ok[0]} ба ≤ ${ATOL.ok[1]} → <b>${ex ? "маш сайн" : ok ? "зөвшөөрөгдөх" : "хүлцэлд хүрээгүй"}</b>.<br>` +
      (tgt ? `Бодит хүйтэн зорилт: V ${sgn(t.y0)} мм, ${sgn(t.a * 100)} мм/100 (таны батлсан ${sgn(tgt.y0)} мм, ${sgn(tgt.a * 100)} мм/100). Хүйтэн үед «0»-д тааруулсан бол халуун үед офсет ${sgn(-t.y0)} мм, муфт T₀-оос ≈ ${nf(Math.min(80, 5 + 900 * e0 * e0), 0)} K халах байсан. `
        : "Хүйтэн зорилтыг батлаагүй тул бодит утгыг харуулахгүй — термограмын ΔT-ээр тооцож «Зорилт батлах»-аар шалгана уу. ") +
      (ir0 && ir1 ? `Термограм: муфт − T₀ эхэнд ${nf(ir0.s3 - ir0.s6, 1)} K → сүүлд ${nf(ir1.s3 - ir1.s6, 1)} K. ` : "") +
      `Одоо: муфт ≈ ${nf(th6.dTc, 0)} K, F = k·e ≈ ${nf(th6.F, 0)} Н → 6312-ын L<sub>10h</sub> ≈ ${nf(l1 / 1000, 1)}·10³ ц (зөрөлтгүй ${nf(l0 / 1000, 1)}·10³ ц, −${nf((1 - l1 / l0) * 100, 0)} %). ` +
      (bad.length ? `<b>Анхаар:</b> ${esc(bad.join("; "))}. ` : "") + `<b>Оноо: ${sc}/100.</b>`);
    dirty = true;
  }
  function showHint() {
    if (!aRes) { X.note("Эхлээд хэмжилт хийнэ үү", true); return; }
    hint = true; const e = aRes, t = tgt || { y0: 0, a: 0 }, dy = (x) => -(e.y0 + e.a * x - (t.y0 + t.a * x)), dz = (x) => -(e.z0 + e.b * x), sgt = P.sagc && P.meth !== "laser" ? " + S₆/2" : "";
    X.result(`<b>Тооцоо (ижил гурвалжин):</b> y(x) = y₀ + α·x, α = (y<sub>S</sub> − y<sub>M</sub>)/D, D = ${AG.xS - AG.xM} мм; y<sub>M</sub> = A₁₂ − A₃/2${sgt}, y<sub>S</sub> = −(B₁₂ − B₃/2${sgt}); хэвтээ: z<sub>M</sub> = A₃/2, z<sub>S</sub> = −B₃/2. ` +
      `Жийрэг Δ = y<sub>t</sub>(x) − y(x), y<sub>t</sub> — ${tgt ? `батлагдсан хүйтэн зорилт (${sgn(t.y0)} мм, ${sgn(t.a * 100)} мм/100)` : "зорилт батлаагүй тул 0 (халуун үед зөрөлт үлдэнэ!)"}. Засварыг <b>хүйтэн</b> хэмжилтээр тооцно.<br>` +
      `Урд хөл (x = ${AG.xF} мм): жийрэг <b>${sgn(dy(AG.xF), 2)} мм</b>, хажуу <b>${sgn(dz(AG.xF), 2)} мм</b>; хойд хөл (x = ${AG.xB} мм): жийрэг <b>${sgn(dy(AG.xB), 2)} мм</b>, хажуу <b>${sgn(dz(AG.xB), 2)} мм</b> (+ = нэмэх / 3 цагийн тал руу).`);
  }
  /* --- температурын тренд: урьдчилан хуваарилсан цэгүүд, дүүрэхэд 2 дахин сийрүүлнэ --- */
  const trP = Array.from({ length: TRS }, () => Array.from({ length: TRN }, () => [0, 0])), trS = Array.from({ length: TRS }, () => []);
  let trN = 0, trIv = 2, trNext = 0, trD = false;
  function trClear() { trN = 0; trIv = 2; trNext = 0; for (let s = 0; s < TRS; s++) trS[s].length = 0; trD = true; }
  function trAdd() {
    if (trN >= TRN) {
      for (let s = 0; s < TRS; s++) { const p = trP[s]; for (let i = 0; i < TRN / 2; i++) { p[i][0] = p[2 * i][0]; p[i][1] = p[2 * i][1]; } trS[s].length = TRN / 2; }
      trN = TRN / 2; trIv *= 2;
    }
    therm();
    for (let s = 0; s < TRS; s++) { const p = trP[s][trN]; p[0] = Math.round(simMin); p[1] = Math.round(spT[s] * 10) / 10; trS[s].push(p); }
    trN++; trNext = simMin + trIv; trD = true;
  }
  function trSnap() { const d = []; for (let i = 0; i < trN; i++) { d.push(trP[0][i][0]); for (let s = 0; s < TRS; s++) d.push(trP[s][i][1]); } return { iv: trIv, nx: +trNext.toFixed(1), d }; }
  function trLoad(o) {
    if (!o || typeof o !== "object" || !Array.isArray(o.d)) return;
    const d = o.d, w = TRS + 1, n = Math.min(TRN, Math.floor(d.length / w)), lastT = n ? num(d[(n - 1) * w], -1) : -1, curT = trN ? trP[0][trN - 1][0] : -1;
    if (n === trN && Math.abs(lastT - curT) < 0.5) return;
    for (let s = 0; s < TRS; s++) trS[s].length = 0;
    for (let i = 0; i < n; i++) for (let s = 0; s < TRS; s++) { const p = trP[s][i]; p[0] = num(d[i * w], 0, 0, 1e6); p[1] = num(d[i * w + 1 + s], 20, -50, 250); trS[s].push(p); }
    trN = n; trIv = num(o.iv, 2, 1, 1e6); trNext = num(o.nx, simMin, 0, 1e7); trD = true;
  }
  function plotTr() { if (P.ch !== "trend") return; for (let s = 0; s < TRS; s++) X.plotSet(s, trS[s]); }
  const CLK = ["9", "12", "3"];
  function plotAl() {
    if (P.ch !== "aln") return;
    const e = aRes, ln = (y0, s) => [[-650, +(y0 - 650 * s).toFixed(4)], [150, +(y0 + 150 * s).toFixed(4)]];
    X.plotSet(0, [[-650, 0], [150, 0]]);
    X.plotSet(1, e ? ln(e.y0, e.a) : []); X.plotSet(2, e ? ln(e.z0, e.b) : []);
    X.plotSet(3, e ? [[AG.xF, +(e.y0 + e.a * AG.xF).toFixed(4)], [AG.xB, +(e.y0 + e.a * AG.xB).toFixed(4)]] : []);
    X.plotSet(4, tgt ? ln(tgt.y0, tgt.a) : []);
  }
  const SERA = [{ n: "Суурин гол", c: "#64748b" }, { n: "Мотор V (хэмжсэн)", c: "#2563eb" }, { n: "Мотор H (хэмжсэн)", c: "#16a34a" }, { n: "Хөл V", c: "#dc2626" }, { n: "Хүйтэн зорилт V", c: "#f59e0b" }];
  const SERT = SPOTS.map((s, i) => ({ n: `Sp${i + 1} ${s[1]}`, c: SPC[i] }));
  function chartMode() {
    if (P.ch === "trend") { X.chartCfg({ x: "t, мин (загварын цаг)", y: "Гадаргуугийн температур, °C", type: "line", series: SERT, xr: undefined, yr: undefined, lines: [] }); plotTr(); }
    else { X.chartCfg({ x: "x, мм (муфтын төвөөс)", y: "Моторын голын шилжилт, мм", type: "both", series: SERA, xr: [-700, 200], yr: undefined, lines: [{ x: AG.xF, n: "урд хөл", c: "#94a3b8" }, { x: AG.xB, n: "хойд хөл", c: "#94a3b8" }] }); plotAl(); }
  }
  /* --- ИК термограм: 160×96 талбар → ImageData → offscreen канвас (бүх буфер урьдчилан хуваарилсан) --- */
  const NR = 11, rid = new Uint8Array(IRW * IRH), wv = new Float32Array(IRW * IRH), nzI = new Float32Array(IRW * IRH), fT = new Float32Array(IRW * IRH), fBl = new Float32Array(IRW * IRH);
  const rA = new Float64Array(NR), rB = new Float64Array(NR);
  const gxOf = (x) => (x - IRX0) / (IRX1 - IRX0) * IRW, gyOf = (y) => (IRY0 - y) / (IRY0 - IRY1) * IRH;
  // бүсүүд: 0 фон, 1 моторын их бие, 2/3 урд/хойд хөл, 4 муфт, 5 мотор DE холхивч, 6 редуктор, 7 ред. холхивч, 8 гол, 9 сэнсний бүрхүүл, 10 суурь
  (() => {
    const R = rng(0x7a11);
    for (let j = 0; j < IRH; j++) for (let i = 0; i < IRW; i++) {
      const x = IRX0 + (i + 0.5) / IRW * (IRX1 - IRX0), y = IRY0 - (j + 0.5) / IRH * (IRY0 - IRY1), k = j * IRW + i, dy = Math.abs(y - YC);
      let r = 0, w = 0;
      if (Math.abs(x) < 0.5 && dy < 0.55) r = 4;
      else if (x >= -1.95 && x <= -1.6 && dy < 0.62) r = 5;
      else if (x > -1.6 && x < -0.5 && dy < 0.19) r = 8;
      else if (x >= 1.0 && x <= 1.4 && dy < 0.45) r = 7;
      else if (x > 0.5 && x < 1.0 && dy < 0.19) r = 8;
      else if (x >= -5.05 && x < -1.95 && dy < 0.95) { r = 1; w = (x + 5.05) / 3.1; }
      else if (x >= -5.8 && x < -5.05 && dy < 0.88) r = 9;
      else if (x > 1.4 && x <= 4.9 && y >= 1.25 && y <= 3.85) { r = 6; w = 1 - (y - 1.25) / 2.6; }
      else if (y >= 1.2 && y < 1.62 && Math.abs(x + 2.2) < 0.25) r = 2;
      else if (y >= 1.2 && y < 1.62 && Math.abs(x + 4.8) < 0.25) r = 3;
      else if (y >= 0.9 && y < 1.25 && x > -6.0 && x < 5.0) r = 10;
      else w = (y - IRY1) / (IRY0 - IRY1);   // ханын босоо градиент
      rid[k] = r; wv[k] = w; nzI[k] = 0.18 * R.g();
    }
  })();
  const [irCv, irC] = canvas(IRW, IRH), irImg = irC.createImageData(IRW, IRH), irD = irImg.data;
  const [sbCv, sbC] = canvas(1, 256); for (let i = 0; i < 256; i++) { const q = (255 - i) * 3; sbC.fillStyle = `rgb(${IRON[q]},${IRON[q + 1]},${IRON[q + 2]})`; sbC.fillRect(0, i, 1, 1); }
  let irLo = 0, irHi = 1;
  function irPaint() {
    const f = frac;
    rA[0] = -0.6; rB[0] = 1.2;
    rA[1] = f * tp.B * 1.1; rB[1] = f * (tp.F - tp.B) * 1.1; rA[2] = f * tp.F; rB[2] = 0; rA[3] = f * tp.B; rB[3] = 0;
    rA[4] = f * th6.dTc; rB[4] = 0; rA[5] = f * th6.dTm; rB[5] = 0; rA[6] = f * tp.S * 0.85; rB[6] = f * tp.S * 0.2; rA[7] = f * th6.dTs; rB[7] = 0;
    rA[8] = f * 0.4 * (th6.dTc + th6.dTm); rB[8] = 0; rA[9] = f * 0.35 * tp.B; rB[9] = 0; rA[10] = f * 0.12 * tp.S; rB[10] = 0;
    const a = tp.amb, n = fT.length;
    for (let k = 0; k < n; k++) { const r = rid[k]; fT[k] = a + rA[r] + rB[r] * wv[k] + nzI[k]; }
    fBl.set(fT);   // 3×3 хайрцган бүдгэрүүлэлт (оптикийн PSF), хүрээний нүд хэвээр
    for (let j = 1; j < IRH - 1; j++) for (let i = 1; i < IRW - 1; i++) { const k = j * IRW + i; fBl[k] = (fT[k - IRW - 1] + fT[k - IRW] + fT[k - IRW + 1] + fT[k - 1] + fT[k] + fT[k + 1] + fT[k + IRW - 1] + fT[k + IRW] + fT[k + IRW + 1]) / 9; }
    let mx = spT[6]; for (let i = 0; i < 6; i++) mx = Math.max(mx, spT[i]);
    irLo = Math.floor(a - 2); irHi = Math.max(irLo + 10, Math.ceil((mx + 4) / 5) * 5);
    const sc = 255 / (irHi - irLo);
    for (let k = 0; k < n; k++) { const q = clamp(Math.round((fBl[k] - irLo) * sc), 0, 255) * 3, p = k * 4; irD[p] = IRON[q]; irD[p + 1] = IRON[q + 1]; irD[p + 2] = IRON[q + 2]; irD[p + 3] = 255; }
    irC.putImageData(irImg, 0, 0);
  }
  function drawAn() {
    therm(); irPaint(); anF = frac; anD = false; an.scr.set(anDraw);
  }
  function anDraw(c, W, H) {
    {
      txt(c, "ИК ТЕРМОГРАМ · 320×240 · ε = 0.95", 16, 22, { f: F(22, 800), c: "#93c5fd", mw: 590 });
      txt(c, P.run ? "АЖИЛЛАЖ БАЙНА" : cool ? "ХӨРГӨЖ БАЙНА" : "ЗОГССОН · LOTO", W - 16, 22, { f: F(20, 800), c: P.run ? "#fca5a5" : "#94a3b8", a: "right", mw: 380 });
      c.imageSmoothingEnabled = true; c.drawImage(irCv, 16, 44, 640, 384); c.strokeStyle = "#334155"; c.lineWidth = 2; c.strokeRect(16, 44, 640, 384);
      for (let i = 0; i < 6; i++) {
        const s = SPOTS[i], x = 16 + gxOf(s[2]) * 4, y = 44 + gyOf(s[3]) * 4;
        c.strokeStyle = "#ffffff"; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 9, y); c.lineTo(x + 9, y); c.moveTo(x, y - 9); c.lineTo(x, y + 9); c.stroke();
        txt(c, "Sp" + (i + 1), x, y + s[4] * 22, { f: F(17, 800), c: "#ffffff", a: "center", halo: "#000000" });
      }
      c.imageSmoothingEnabled = false; c.drawImage(sbCv, 676, 64, 20, 344); c.imageSmoothingEnabled = true; c.strokeStyle = "#475569"; c.strokeRect(676, 64, 20, 344);
      txt(c, irHi + "°", 686, 50, { f: FM(16, 700), c: "#e2e8f0", a: "center" }); txt(c, irLo + "°", 686, 424, { f: FM(16, 700), c: "#e2e8f0", a: "center" });
      for (let i = 0; i < 7; i++) {
        const y = 62 + i * 46;
        txt(c, i < 6 ? `Sp${i + 1} ${SPOTS[i][1]}` : "T₀ орчин", 712, y, { f: F(17, 700), c: "#cbd5e1", mw: W - 712 - 12 });
        txt(c, nf(spT[i], 1) + " °C", W - 16, y + 21, { f: FM(20, 800), c: i === 3 && spT[3] - spT[6] > 15 ? "#fca5a5" : "#fde68a", a: "right", mw: W - 712 - 12 });
      }
      txt(c, `Дулаан ${nf(frac * 100, 0)} % (${ST[stOf()]}) · t = ${nf(simMin, 0)} мин · dT/dt ≈ ${sgn(rateKh(), 1)} K/ц · T₀ = ${nf(spT[6], 1)} °C`, 16, 452, { f: F(19, 800), c: "#e2e8f0", mw: W - 32 });
      txt(c, "Сургалтын шалгуур: муфт T₀-оос > 15 K → зөрөлт; холхивч хөршөөсөө > 15 K → тосолгоо", 16, 487, { f: F(17, 700), c: "#94a3b8", mw: W - 32 });
    }
  }
  const okc = (v, t0, t1) => v <= t0 ? "#4ade80" : v <= t1 ? "#fbbf24" : "#f87171";
  function drawTab() { tab.scr.set(tabDraw); }
  function tabDraw(c, W, H) {
    {
      const lz = P.meth === "laser", R_ = rot, m = meas[meas.length - 1], A = R_ ? R_.A : m ? m.A : null, B = R_ ? R_.B : m ? m.B : null, n = R_ ? R_.i : m ? 3 : 0, st = stOf();
      txt(c, lz ? "Лазер · 9–12–3" : "Урвуу индикатор · 9–12–3", 14, 24, { f: F(24, 800), c: "#93c5fd", mw: 370 });
      txt(c, `${ST[st].toUpperCase()} ${nf(frac * 100, 0)} %`, W - 14, 24, { f: F(20, 800), c: st === "hot" ? "#fca5a5" : st === "cold" ? "#7dd3fc" : "#fbbf24", a: "right", mw: 220 });
      for (let i = 0; i < 3; i++) {
        const s = CLK[i], x = 30 + i * 205, on = i < n;
        txt(c, s + " цаг", x, 66, { f: F(20, 800), c: on ? "#e2e8f0" : "#475569" });
        txt(c, "A " + (on ? A[i].toFixed(lz ? 3 : 2) : "—"), x, 102, { f: FM(22, 700), c: "#7dffb2", mw: 190 });
        txt(c, "B " + (on ? B[i].toFixed(lz ? 3 : 2) : "—"), x, 136, { f: FM(22, 700), c: "#7dffb2", mw: 190 });
      }
      if (aRes) {
        const rs = tgt && m && m.st === 0 ? resid(aRes) : aRes, e = aRes;
        const of = Math.max(Math.abs(rs.y0), Math.abs(rs.z0)), ag = Math.max(Math.abs(rs.a), Math.abs(rs.b)) * 100, rl = rs !== e;
        txt(c, `Офсет  V ${nf(e.y0, 3)}${rl ? ` (Δ ${sgn(rs.y0)})` : ""}  H ${nf(e.z0, 3)} мм`, 14, 184, { f: FM(20, 800), c: okc(of, ATOL.ex[0], ATOL.ok[0]), mw: W - 24 });
        txt(c, `Өнцөг  V ${nf(e.a * 100, 3)}${rl ? ` (Δ ${sgn(rs.a * 100)})` : ""}  H ${nf(e.b * 100, 3)} /100`, 14, 218, { f: FM(20, 800), c: okc(ag, ATOL.ex[1], ATOL.ok[1]), mw: W - 24 });
      }
      txt(c, tgt ? `Хүйтэн зорилт: V ${sgn(tgt.y0)} мм · ${sgn(tgt.a * 100)} /100` : "Хүйтэн зорилт: батлаагүй (ΔH = α·H·ΔT)", 14, 258, { f: F(19, 800), c: tgt ? "#fde68a" : "#64748b", mw: W - 24 });
      txt(c, `Унжилт S₆: ${lz ? "лазер — хамаарахгүй" : sagMeas == null ? "хэмжээгүй" : sagMeas + " мм" + (P.sagc ? " (засвартай)" : " (тооцоонд ороогүй)")}`, 14, H - 56, { f: F(18, 700), c: "#94a3b8", mw: W - 24 });
      txt(c, `Сул хөл: ${!sfChk ? "шалгаагүй" : soft && !sfFix ? "ИЛЭРСЭН" : "хэвийн"} · засвар ${nApply}`, 14, H - 22, { f: F(18, 700), c: sfChk && soft && !sfFix ? "#f87171" : "#94a3b8", mw: W - 24 });
    }
  }
  function pose() {
    const g0 = gM(0), sl = gSl(), hs = dHS();
    const mx = Math.max(Math.abs(ymh(AG.xF)), Math.abs(ymh(AG.xB)), Math.abs(zm(AG.xF)), Math.abs(zm(AG.xB)), frac * hs, 1e-3), mag = P.mag ? Math.min(40, 13 / mx) : 1;
    const yM0 = mag * (mis.y0 + frac * g0) * MU, dg = mag * frac * hs * MU;
    motG.position.set(0, YC + yM0, mag * mis.z0 * MU); motG.rotation.set(0, -mag * mis.b, mag * (mis.a + frac * sl));
    // дулааны өсөлт: их бие голын төвтэйгээ дээшилнэ, хөл жийрэг дээрээ үлдэнэ
    for (let i = 0; i < feet.length; i++) feet[i].position.y = FY0 - mag * frac * gM(i < 2 ? AG.xF : AG.xB) * MU;
    for (let i = 0; i < shims.length; i++) { const s = shims[i], x = i < 2 ? AG.xF : AG.xB; s.scale.y = Math.max(0.05, (SH0 + mag * (mis.y0 + mis.a * x) * MU) / 0.1); s.position.z = (i % 2 ? 1 : -1) * 0.78 + mag * zm(x) * MU; }
    gbx.position.y = gY0 + dg; sShaft.position.y = YC + dg; seal.position.y = sealY0 + dg; outS.position.y = outY0 + dg; spider.position.y = YC + 0.5 * (yM0 + dg);
    const stop = !P.run, lz = P.meth === "laser"; brA.visible = brB.visible = stop && !lz; lzA.visible = lzB.visible = beam.visible = stop && lz; loto.visible = stop;
    if (beam.visible) { beam.position.set(0, YC + dg + 0.37 * Math.cos(th), 0.37 * Math.sin(th)); beam.scale.y = 1.3; beam.rotation.set(th, 0, Math.PI / 2); }
  }
  const gT = gate(5);
  const I = {
    title: "Тэнхлэг тааруулалт: дулааны өсөлт, хүйтэн зорилт, халуун шалгалт ба ИК термографи",
    goal: "Мотор – уян муфт – редукторын голын <b>тэнхлэгийн зөрөлтийг ажлын (халуун) төлөвт</b> тэг болгох: ажиллаж буй машиныг <b>инфраред термограмаар</b> шалгаж муфт, холхивчийн халалтаас онош тавих; зогсоож LOTO хийн сул хөл, баглааны унжилтыг шалгаад хөргөж урвуу индикатор/лазераар 9–12–3 <b>хүйтэн хэмжилт</b> авах; термограмын ΔT-ээр <b>ΔH = α·H·ΔT</b> дулааны өсөлтийг тооцож <b>хүйтэн зорилтыг</b> батлах; жийрэг, хажуугийн засвараар зорилтод хүргээд машиныг дулааны тэнцвэрт (≤ 2 K/ц) хүргэж, зогсоосон даруйд <b>халуун хэмжилтээр</b> зөрөлт ≈ 0, муфтын халалт буурсныг батлах.",
    kit: [`Мотор 30 кВт, 1480 эрг/мин, IEC 200L (H = ${ATH.HM} мм); уян муфт D = 110 мм; цилиндр араат редуктор (оролтын гол H = ${ATH.HS} мм, холхивч 6312)`, "Хоёр цагны төрлийн индикатор (0.01 мм), гинжин баглаа, туршилтын хоолой (унжилт)", "Лазер тааруулалтын систем (2 толгой, PSD мэдрэгч)", "Нерж. ган жийрэг 0.05–1 мм, хажуугийн түлхэх боолт", "Инфраред термокамер 320×240 (NETD ≤ 0.05 K, ±2 °C), гурван хөлт тавиур, ε-ийн лавлах наалт (ε = 0.95)", "Орчны термометр, хүчээр хөргөх сэнс"],
    theory: `<p><b>Урвуу индикатор:</b> A индикатор суурин голоос моторын голыг (M хавтгай), B индикатор моторын голоос редукторын голыг (S хавтгай) уншина; хавтгай хоорондын зай D = ${AG.xS - AG.xM} мм. 9 цагт тэглэж 12, 3 цагт уншина; хүчинтэй байдлын дүрэм 12 + 6 = 9 + 3. Хэвтээ: δ<sub>H</sub> = R₃/2; босоо: δ<sub>V</sub> = R₁₂ − R₃/2 + S₆/2 (S₆ — туршилтын хоолой дээр 12→6 хэмжсэн баглааны унжилт, сөрөг). y<sub>M</sub> = δ<sub>V,A</sub>, y<sub>S</sub> = −δ<sub>V,B</sub>, α = (y<sub>S</sub> − y<sub>M</sub>)/D. Лазерт баглааны унжилт байхгүй.</p>` +
      `<p><b>Хөлийн засвар (ижил гурвалжин):</b> y(x) = y₀ + α·x; урд хөл x<sub>F</sub> = ${AG.xF} мм, хойд хөл x<sub>B</sub> = ${AG.xB} мм: жийрэг Δ<sub>F</sub> = y<sub>t</sub>(x<sub>F</sub>) − y(x<sub>F</sub>), Δ<sub>B</sub> = y<sub>t</sub>(x<sub>B</sub>) − y(x<sub>B</sub>), y<sub>t</sub> — хүйтэн зорилт; хэвтээ хавтгайд зорилт 0. Эхлээд <b>сул хөлийг</b> (&gt; 0.05 мм) засна — эс бөгөөс боолт чангалах бүрт байрлал өөрчлөгдөнө. Хүлцэл (1480 эрг/мин, сургалтын): офсет ≤ ${ATOL.ex[0]}/${ATOL.ok[0]} мм, өнцөг ≤ ${ATOL.ex[1]}/${ATOL.ok[1]} мм/100 мм (маш сайн/зөвшөөрөгдөх) — <b>ажлын (халуун) төлөвт</b> хангагдах ёстой.</p>` +
      `<p><b>Дулааны өсөлт:</b> ажиллах үед их бие халж суурийн хавтгайгаас голын төв хүртэлх өндөр ΔH = α·H·ΔT-ээр өснө (α = ${ATH.al * 1e6}·10⁻⁶ 1/K — ган/ширэм, сургалтын утга). Мотор H<sub>M</sub> = ${ATH.HM} мм, редукторын оролтын гол H<sub>S</sub> = ${ATH.HS} мм. Жишээ: ΔT<sub>S</sub> = 55 K → ΔH<sub>S</sub> = ${nf(ATH.al * ATH.HS * 55, 3)} мм, моторын тулгуур ΔT = 20 K → ${nf(ATH.al * ATH.HM * 20, 3)} мм. Хүйтэн үед «0»-д тааруулбал халуун үед мотор ≈ 0.2 мм доор үлдэж хүлцлээс гарна.</p>` +
      `<p><b>Хүйтэн зорилт (cold offset target):</b> моторын урд/хойд тулгуурын өсөлт g<sub>F</sub> = α·H<sub>M</sub>·ΔT<sub>F</sub>, g<sub>B</sub> = α·H<sub>M</sub>·ΔT<sub>B</sub>; g<sub>M</sub>(x) = g<sub>F</sub> + (g<sub>B</sub> − g<sub>F</sub>)·(x − x<sub>F</sub>)/(x<sub>B</sub> − x<sub>F</sub>). Халуун үед харьцангуй зөрөлт 0 байх нөхцөл: y<sub>t</sub>(x) = ΔH<sub>S</sub> − g<sub>M</sub>(x) → муфтад офсет V<sub>t</sub> = ΔH<sub>S</sub> − g<sub>M</sub>(0), өнцөг α<sub>t</sub> = −(g<sub>B</sub> − g<sub>F</sub>)/(x<sub>B</sub> − x<sub>F</sub>) (×100 → мм/100 мм). ΔT = T<sub>Sp</sub> − T₀-г ажиллаж буй, тэнцвэрт халуун машины термограмаас авна (Sp1 — урд, Sp2 — хойд тулгуур, Sp3 — редуктор). Хэвтээ хавтгайд өсөлтийг тэгш хэмтэй гэж үзнэ (сургалтын хялбарчлал).</p>` +
      `<p><b>Дулааны тэнцвэр ба халуун шалгалт:</b> T(t) = T₀ + ΔT·(1 − e<sup>−t/τ</sup>), τ ≈ ${ATH.tauH} мин (сургалтын); IEC 60034-1-ийн дагуу температурын өөрчлөлт ≤ 2 K/ц болоход тэнцвэрт хүрсэнд тооцно. Зогсоосны дараа хөргөлт τ ≈ ${ATH.tauC} мин тул эхний ≈ 2 минутад (дулаан ≥ 95 %) хэмжихэд бодит ажлын зөрөлт гарна. Загварт ажиллах үед ×${ATH.spH}, «Хурдасгасан хөргөлт»-өд ×${ATH.spC} хурдасгасан цаг ашиглана.</p>` +
      `<p><b>Инфраред термографи (ISO 18434-1):</b> камер гадаргуугийн цацрагаар температур хэмжинэ — цацруулалтын коэффициент ε (будсан ган ≈ 0.95), тусгагдсан орчны температур, зайг зөв тохируулна; гялгар металл (ε &lt; 0.3) дээр хэмжилт худал гарна. Хэвийн бус байдлыг ижил төрлийн хэсэг эсвэл орчноос ялгаварлах ΔT-ээр үнэлнэ. Уян муфтын эластомерын гистерезисийн алдагдал зөрөлтийн квадраттай өснө (загвар ΔT<sub>c</sub> = 5 + 900·e² K, e = офсет + 1.1·өнцөг/100, мм — сургалтын). Сургалтын шалгуур: муфт T₀-оос &gt; 15 K → зөрөлт; муфт хэвийн атлаа нэг холхивч хөрш хэсгээсээ &gt; 15 K халуун → тосолгооны гэмтэл.</p>` +
      `<p><b>Зөрөлт ба холхивчийн наслалт:</b> уян муфт зөрөлтийг радиаль хүчээр хөрш холхивчид дамжуулна: F = k·e (k = ${ACP.k} Н/мм — сургалтын). Редукторын оролтын 6312 холхивч (C = ${ACP.C} кН, P₀ = ${ACP.P0} кН — сургалтын): L<sub>10h</sub> = 10⁶/(60·n)·(C/P)³, P = P₀ + F; e = 0.2 мм-д наслалт ≈ 25 % буурна.</p>`,
    safety: "Хэмжилт, засварын өмнө моторыг <b>LOTO</b>-гоор (цоож, пайз) тэжээлээс салгаж, эхлүүлэх оролдлогоор шалгана; халуун хэмжилтийн үед их биеийн гадаргуу 60–90 °C хүрдэг тул халуунаас хамгаалах бээлий өмсөнө; голыг гараар эргүүлэхэд муфтын хамгаалалт авагдсан тул хувцас, гар орооцолдохоос сэргийлнэ; машиныг ажиллуулахаас өмнө индикатор, лазерын баглааг салгаж хамгаалалтыг буцааж суулгана; ажиллаж буй машиныг термокамераар зөвхөн хамгаалалтын хаалт, тавиурын цаанаас зайнаас хэмжинэ; жийрэг солихдоо моторыг шаардлагатайгаас их өргөхгүй, гараа хөлийн доор оруулахгүй.",
    steps: ["ИК термографаар ажиллаж буй машиныг шалгаж онош тавина", "Зогсоож LOTO хийн, сул хөлийг шалгаж засна", "Хөргөөд 9–12–3 хүйтэн хэмжилт авна (унжилтыг тооцно)", "ΔH = α·H·ΔT-ээр хүйтэн зорилтыг тооцож батална", "Зорилт руу жийрэг/хажуугаар засаж хүйтэн хэмжилтээр шалгана", "Ажиллуулж дулааны тэнцвэрт (≤ 2 K/ц) хүргэнэ", "Зогсоосон даруйд халуун хэмжилтээр зөрөлт ≈ 0-ийг батална"],
    params: [
      { k: "meth", n: "Хэмжих арга", opts: [["rev", "Урвуу индикатор"], ["laser", "Лазер (PSD)"]], v: "rev" },
      { k: "sagc", n: "Унжилтын засвар оруулах", bool: true, v: false },
      { k: "tgV", n: "Хүйтэн зорилт: офсет V (муфтад, + дээш)", u: "мм", min: -0.5, max: 0.5, step: 0.005, v: 0 },
      { k: "tgA", n: "Хүйтэн зорилт: өнцөг V", u: "мм/100", min: -0.1, max: 0.1, step: 0.001, v: 0 },
      { k: "shf", n: "Урд хөлийн жийрэг (+ нэмэх)", u: "мм", min: -3, max: 3, step: 0.01, v: 0 },
      { k: "shb", n: "Хойд хөлийн жийрэг (+ нэмэх)", u: "мм", min: -3, max: 3, step: 0.01, v: 0 },
      { k: "mvf", n: "Урд хөл хажуу тийш (+ 3 цаг)", u: "мм", min: -3, max: 3, step: 0.01, v: 0 },
      { k: "mvb", n: "Хойд хөл хажуу тийш (+ 3 цаг)", u: "мм", min: -3, max: 3, step: 0.01, v: 0 },
      { k: "mag", n: "Зөрөлтийг томруулж харуулах", bool: true, v: true },
      { k: "run", n: "Машин ажиллуулах (LOTO авах)", bool: true, v: true },
      { k: "dx", n: "Таны онош (термограм)", opts: Object.keys(AKIND).map((k) => [k, AKIND[k]]), v: "ok" },
      { k: "ch", n: "График", opts: [["aln", "Тааруулалтын диаграмм"], ["trend", "Температурын тренд"]], v: "aln" },
    ],
    actions: [
      { k: "ir", n: "Термограм бүртгэх", icon: "rec" }, { k: "diag", n: "Онош батлах", icon: "check" },
      { k: "sf", n: "Сул хөл шалгах", icon: "check" }, { k: "sff", n: "Сул хөлийг засах", icon: "check" }, { k: "sag", n: "Унжилт хэмжих", icon: "rec" }, { k: "cool", n: "Хурдасгасан хөргөлт", icon: "play" },
      { k: "meas", n: "Хэмжих (9–12–3)", icon: "rec", pri: true }, { k: "tchk", n: "Зорилт батлах", icon: "check" }, { k: "fix", n: "Засвар хийх", icon: "play" },
      { k: "hint", n: "Тооцоо харуулах", icon: "board" }, { k: "eval", n: "Тааруулалт үнэлэх", icon: "board" }, { k: "case", n: "Шинэ тохиолдол", icon: "reset" },
    ],
    chart: { x: "x, мм (муфтын төвөөс)", y: "Моторын голын шилжилт, мм", type: "both", series: SERA },
    cols: ["Арга", "Төлөв", "A 9/12/3, мм", "B 9/12/3, мм", "Офсет V, мм", "Офсет H, мм", "Өнцөг V, /100", "Өнцөг H, /100"],
    view: { pos: [0.3, 7.4, 19.4], target: [0.3, 2.9, 0.0] },
    reset() {
      seed = newSeed(); RN = rng(seed); RS = rng(seed ^ 0x9e37); newCase(); clearCase();
      chartMode(); pose(); X.result(null); dirty = true;
    },
    onParam(k) {
      if (k === "run") {
        rot = null; anD = true;
        if (P.run) { cool = false; X.note(`LOTO авч, баглааг салгаж хамгаалалтыг суулгасан — машин ажиллаж байна (дулааны процесс ×${ATH.spH} хурдасгасан)`); }
        else { eqN = false; X.note("Зогсоов (LOTO). Халуун хэмжилтийг дулаан ≥ 95 % үед (≈ 2 мин дотор), хүйтэн хэмжилтийг «Хурдасгасан хөргөлт»-ийн дараа хийнэ"); }
      }
      else if (k === "ch") chartMode();
      else if (k === "meth") { rot = null; }
      else if (k === "sagc" && meas.length) { const m = meas[meas.length - 1]; aRes = evalReadings(m.A, m.B, !!P.sagc && !m.lz); plotAl(); }
      dirty = true;
    },
    onAction(k) {
      if (k === "meas") startMeas(); else if (k === "fix") applyFix(); else if (k === "sf") softFoot(); else if (k === "sag") sagCheck(); else if (k === "hint") showHint(); else if (k === "eval") evaluate();
      else if (k === "ir") irRecord(); else if (k === "diag") diag(); else if (k === "tchk") tgtCheck();
      else if (k === "cool") {
        if (P.run) { X.note("Эхлээд машиныг зогсооно уу", true); return; }
        if (frac < 0.02) { X.note("Машин аль хэдийн хүйтэн байна"); return; }
        cool = true; anD = true; X.note(`Сэнсээр хүчээр хөргөж байна (загварын цаг ×${ATH.spC}) — дулаан 2 %-иас доош буухыг хүлээнэ`);
      }
      else if (k === "sff") { if (!sfChk) { X.note("Эхлээд сул хөлийг шалгана уу", true); return; } sfFix = true; X.step(1); X.note(soft ? "Сул хөлд жийрэг нэмж засав — дахин хэмжинэ үү" : "Сул хөл илрээгүй байсан"); }
      else if (k === "case") {
        seed = (seed + 0x9e3779b9) >>> 0; RN = rng(seed); RS = rng(seed ^ 0x9e37); newCase(); clearCase();
        X.setParam("run", true); X.clearRows(); chartMode(); X.result(null); X.note("Шинэ тохиолдол: машин ажиллаж буй, тэнцвэрт халуун төлөвт — эхлээд термограмаар шалгана уу");
      }
      dirty = true;
    },
    tick(dt) {
      dt = Math.min(dt, 0.05);
      if (rot) rotTick(dt);
      // дулааны төлөв: ажиллах үед халах (×spH), хурдасгасан хөргөлт (×spC), бусад үед бодит хурдаар хөрнө
      const sp = P.run ? ATH.spH : cool ? ATH.spC : 1;
      if (P.run) frac = 1 - (1 - frac) * Math.exp(-dt * sp / (ATH.tauH * 60)); else frac *= Math.exp(-dt * sp / (ATH.tauC * 60));
      simMin = Math.min(1e6, simMin + dt * sp / 60);
      if (cool && frac < 0.02) { cool = false; dirty = anD = true; X.note("Хөргөлт дууслаа (дулаан < 2 %) — хүйтэн хэмжилт хийж болно"); }
      if (P.run && !eqN && rateKh() <= 2) { eqN = true; if (coldOk) X.step(5); X.note("Дулааны тэнцвэрт хүрэв (dT/dt ≤ 2 K/ц) — зогсоож даруй халуун хэмжилт хийнэ үү"); }
      if (simMin >= trNext) trAdd();
      if (P.run) { thv = (thv + dt * TAU * 2.2) % TAU; mShaft.rotation.x = sShaft.rotation.x = spider.rotation.x = thv; }
      else { mShaft.rotation.x = sShaft.rotation.x = spider.rotation.x = th; dA.set(readA(th) - readA(-Math.PI / 2)); dB.set(readB(th) - readB(-Math.PI / 2)); }
      if (gT(dt)) {
        pose(); if (dirty || rot) drawTab();
        if (anD || Math.abs(frac - anF) > 0.004) drawAn(); else therm();
        if (trD) { trD = false; plotTr(); }
        dirty = false;
        setL(lbl, P.run ? `Ажиллаж байна · дулаан ${nf(frac * 100, 0)} % · муфт ${nf(spT[3], 0)} °C` : rot ? `Эргүүлж байна: ${CLK[Math.min(2, rot.i)]} цаг` : cool ? `Хөргөж байна · дулаан ${nf(frac * 100, 0)} %` : `Зогссон (LOTO) · ${ST[stOf()]} · засвар ${nApply}`);
      }
    },
    read() {
      const e = aRes; therm();
      return [["Арга", P.meth === "laser" ? "лазер" : "урвуу индикатор", ""], ["Дулааны төлөв", `${nf(frac * 100, 0)} % (${ST[stOf()]})`, ""], ["Офсет V / H (хэмжсэн)", e ? `${nf(e.y0, 3)} / ${nf(e.z0, 3)}` : "—", "мм"], ["Өнцөг V / H (хэмжсэн)", e ? `${nf(e.a * 100, 3)} / ${nf(e.b * 100, 3)}` : "—", "мм/100"],
        ["Хүйтэн зорилт V / өнцөг", tgt ? `${nf(tgt.y0, 3)} / ${nf(tgt.a * 100, 3)}` : "батлаагүй", "мм · мм/100"], ["Муфт T − T₀", nf(spT[3] - spT[6], 1), "K"], ["Унжилт S₆", sagMeas == null ? "—" : nf(sagMeas, 3), "мм"]];
    },
    busy: () => (!!rot && !rot.remote) || cool || (!!P.run && frac < 0.995),
    snap: () => ({ seed, kind, lub, lubFix, tp: { ...tp }, mis: { ...mis }, soft: soft ? { ...soft } : null, S6, sag: sagMeas, sfChk, sfFix, hint, nApply, measAfter, coldOk, hotChk, dxDone, dxOk, dxN, eqN, nTgt,
      tgt: tgt ? [tgt.y0, tgt.a * 100] : null, meas: meas.map((q) => ({ A: q.A, B: q.B, lz: q.lz, st: q.st })), th, frac: +frac.toFixed(4), cool, simMin: +simMin.toFixed(1), irs: irs.slice(), tr: trSnap(),
      rot: rot ? { i: rot.i, w: +Math.max(0, rot.wait).toFixed(2), A: rot.A.slice(), B: rot.B.slice() } : null }),
    load(s) {
      if (!s || typeof s !== "object") return;
      const ok3 = (a) => Array.isArray(a) && a.length === 3;
      // тааруулалтын төлөв: зөвхөн өөрчлөгдсөн үед дахин тавьж, дэлгэцийг шинэчилнэ (дулааны/эргэлтийн хэсэг доор тусдаа)
      const sig = JSON.stringify([s.seed, s.mis, s.tp, s.kind, s.lub, s.lubFix, s.soft, s.S6, s.sag, s.sfChk, s.sfFix, s.hint, s.nApply, s.measAfter, s.coldOk, s.hotChk, s.dxDone, s.dxOk, s.dxN, s.eqN, s.nTgt, s.tgt, s.meas, s.irs, !!P.sagc]);
      if (sig !== lSig) {
        lSig = sig; dirty = anD = true;
        const sd = num(s.seed, seed, 0, 4294967295) >>> 0; if (sd !== seed) { seed = sd; RN = rng(seed); RS = rng(seed ^ 0x9e37); mkBias(); }
        const m = s.mis && typeof s.mis === "object" ? s.mis : null;
        if (m) mis = { y0: num(m.y0, 0, -LIM[0], LIM[0]), a: num(m.a, 0, -LIM[1], LIM[1]), z0: num(m.z0, 0, -LIM[0], LIM[0]), b: num(m.b, 0, -LIM[1], LIM[1]) };
        const t = s.tp && typeof s.tp === "object" ? s.tp : null;
        if (t) tp = { F: num(t.F, 22, 0, 60), B: num(t.B, 12, 0, 60), S: num(t.S, 56, 0, 100), amb: num(t.amb, 20, -10, 45) };
        kind = okey(AKIND, s.kind, kind); lub = s.lub === "M" || s.lub === "S" ? s.lub : null; lubFix = s.lubFix === true;
        soft = s.soft && typeof s.soft === "object" ? { foot: clamp(Math.floor(num(s.soft.foot, 0)), 0, 3), gap: num(s.soft.gap, 0.1, 0, 0.5) } : null;
        S6 = num(s.S6, -0.05, -0.2, 0); sagMeas = s.sag == null ? null : num(s.sag, 0, -0.2, 0.2);
        sfChk = s.sfChk === true; sfFix = s.sfFix === true; hint = s.hint === true; measAfter = s.measAfter !== false; nApply = clamp(Math.floor(num(s.nApply, 0)), 0, 999);
        coldOk = s.coldOk === true; hotChk = s.hotChk === true; dxDone = s.dxDone === true; dxOk = dxDone && s.dxOk === true; dxN = clamp(Math.floor(num(s.dxN, 0)), 0, 999);
        eqN = s.eqN === true; nTgt = clamp(Math.floor(num(s.nTgt, 0)), 0, 999);
        tgt = Array.isArray(s.tgt) && s.tgt.length === 2 ? { y0: num(s.tgt[0], 0, -0.5, 0.5), a: num(s.tgt[1], 0, -0.1, 0.1) / 100 } : null;
        meas = Array.isArray(s.meas) ? s.meas.slice(-20).filter((q) => q && ok3(q.A) && ok3(q.B)).map((q) => {
          const A = q.A.map((v) => num(v, 0, -9, 9)), B = q.B.map((v) => num(v, 0, -9, 9)), lz = q.lz ? 1 : 0;
          return { A, B, lz, st: clamp(Math.floor(num(q.st, 2)), 0, 2), ...evalReadings(A, B, !!P.sagc && !lz) };
        }) : [];
        aRes = meas.length ? meas[meas.length - 1] : null;
        irs = cleanRecs(s.irs, IRSPEC, 12);
      }
      // дулааны төлөв: хоёр тал өөрөө загварчилдаг тул зөвхөн мэдэгдэхүйц зөрүүд тавина (термограм frac-ын зөрүүгээр дахин зурагдана)
      const fr = num(s.frac, frac, 0, 1); if (Math.abs(fr - frac) > 0.02) frac = fr;
      const cl = s.cool === true && !P.run; if (cl !== cool) { cool = cl; anD = true; }
      const sm = num(s.simMin, simMin, 0, 1e6); if (Math.abs(sm - simMin) > 5) simMin = sm;
      trLoad(s.tr);
      // 9–12–3 эргэлт: удирдагчийнх бол гол/зүүг дагуулж хөдөлгөнө (заалт, мөрийг удирдагч гаргана)
      const sr = s.rot && typeof s.rot === "object" && ok3(s.rot.A) && ok3(s.rot.B) ? s.rot : null;
      if (sr && (!rot || rot.remote)) {
        const i = clamp(Math.floor(num(sr.i, 0)), 0, 3);
        if (!rot) { rot = newRot(true); th = num(s.th, th, -TAU, TAU); }
        if (i !== rot.i || rot.A[0] !== num(sr.A[0], 0, -9, 9)) dirty = true;
        rot.i = i; rot.wait = num(sr.w, 0, 0, 1); for (let k = 0; k < 3; k++) { rot.A[k] = num(sr.A[k], 0, -9, 9); rot.B[k] = num(sr.B[k], 0, -9, 9); }
      } else if (!sr && rot && rot.remote) { rot = null; dirty = true; th = num(s.th, th, -TAU, TAU); }
      else if (!rot) { const t2 = num(s.th, th, -TAU, TAU); if (Math.abs(t2 - th) > 1e-6) th = t2; }
    },
    dispose() { for (const o of owned) o.dispose(); },
  };
  shadow(motG); shadow(gbx);
  return I;
};

L.sim("mengx", (X, mode, sub) => (M[mode] || M.nozzle)(X, sub));
})();
