/* surgalt.mn — лабораторийн хөдөлгүүр «herix»: соёлын биет өвийн хадгалалт, хамгаалалт (2-р хөдөлгүүр; их сургуулийн консерваци,
   музей судлал, сэргээн босголтын хөтөлбөрийн түвшин). Бүх зураг, үзмэр, балгас нь процедураар үүссэн ЕРӨНХИЙ ХЭВ ШИНЖИЙН ЗОХИОМОЛ
   загвар — тодорхой музейн үзмэр, тодорхой дурсгалт газрыг хуулаагүй; норматив тоонууд нь «сургалтын утга».
   pigment — будгийн давхаргын судалгаа: Монгол уран зургийн уламжлалт будаг (шунх, номин, азурит, малахит, шар/улаан шороо, нүүрсний
             бэх) — хөндлөн зүсэлтийн стратиграфи (давхарга тоолж зузаан хэмжих), UV флуоресценц (лак, ретуш), IR рефлектографи
             (Si ба InGaAs мужид будгийн нэвтрэлт T = e^(−k) → доод зураг, пентименти), FORS ойлтын спектр (Кубелка–Мунк холимог,
             лакийн шингээлт) → лавлах сантай хэлбэрийн RMS тулгалт
   clim    — үзмэрийн шүүгээний бичил уур амьсгал: агаар солилцоо N, силикагелийн буфер (Томсоны t½ = 4·M·H/N), танхим ↔ шүүгээ ↔ гель ↔
             модны чийгийн тэнцэл (хагас далд схем), Магнусын шүүдэр цэг, модны тэнцвэрт чийг (Hailwood–Horrobin), гадаргуу–цөмийн
             хэмжээний хүчдэл, EN 15757-ийн 30 хоногийн гулсах дундаж ба P7/P93 хэлбэлзэл, хөгцийн эрсдэл, жилийн лк·ц ↔ CIE 157 анги
   museum  — виртуал үзэсгэлэнгийн танхим: үзмэр байрлуулах (snap), консервацийн гэрэлтүүлэг E = I(γ)·cosθ/d² (50/200 лк), 30°-ийн
             дүрэм ба шилний тусгалын гялбаа, гэрэлтэлтийн харьцаа, seeded үзэгчийн урсгал (InstancedMesh) → бөөгнөрөл, хаалганаас
             харах шугам, тайлбарын өндөр (суугаа үзэгч), вэб-3D төсөв: гурвалжин/текстур/шахалт → татах MB, GPU санах ой, ачаалах хугацаа
   recon   — балгасаас нотолгоонд суурилсан виртуал сэргээлт: баганын суурийг хэмжиж тэнхлэгийн торыг LSQ-ээр тааруулах (шилжсэн суурь),
             модульчлалын харьцаа (D ↔ H ↔ алслал, дээврийн өргөлт), архивын зургийн алга болох цэгүүдээс f = √(−(V₁−P)·(V₂−P)),
             загвар–зургийн контурын RMS, унасан хэсгийг байранд нь тавих, Лондонгийн дүрэм (2009) / Севильийн зарчмаар (ICOMOS 2017
             онд баталсан) нотолгооны түвшний өнгө ба хувь
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм. Кадр бүрд геометр, материал үүсгэхгүй; канвас ≤ 10 Гц;
   санамсаргүй тоо — seed-тэй mulberry32 (snap()-д хадгална). */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180, R2D = 180 / Math.PI;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const LOW = () => innerWidth < 760 || (navigator.deviceMemory || 8) < 4;
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0, flatShading: !!o.flat, vertexColors: !!o.vc });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide;
  if (o.map) m.map = o.map;
  return m;
};
const basic = (X, hex, o = {}) => new T.MeshBasicMaterial({ color: X.col(hex), transparent: o.op != null, opacity: o.op ?? 1, side: T.DoubleSide, depthWrite: o.op == null, toneMapped: false, blending: o.add ? T.AdditiveBlending : T.NormalBlending });
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
const drawKey = (scr, k) => (scr._k === k ? false : ((scr._k = k), true));
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
// seed-тэй санамсаргүй тоо (mulberry32) — хамтрагчид ижил өгөгдөл харна
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  return f;
}
const seedOf = (v) => (clamp(Math.round(fin(+v, 1)), 1, 2 ** 31 - 1)) >>> 0;
const nextSeed = (s) => ((Math.imul(s, 1103515245) + 12345) >>> 1) || 7;
// seed-тэй 2D утгын шуугиан [0, 1]
function vnoise(seed) {
  const h = (i, j) => { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(seed | 0, 2246822519); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  return (x, y) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    return lerp(lerp(h(i, j), h(i + 1, j), u), lerp(h(i, j + 1), h(i + 1, j + 1), u), v); };
}
const _m4 = T ? new T.Matrix4() : null, _q = T ? new T.Quaternion() : null, _v = T ? new T.Vector3() : null, _s3 = T ? new T.Vector3() : null, _c = T ? new T.Color() : null;
const mean = (a) => a.length ? a.reduce((s, v) => s + v, 0) / a.length : 0;
// хамтрагчийн массивыг шүүх: уртыг хязгаарлаж, элемент бүрийг f-ээр цэвэрлэнэ
const arrOf = (v, max, f) => (Array.isArray(v) ? v.slice(0, max).map(f) : []);
const pick = (v, list, d) => (list.includes(v) ? v : d);
const num = (v, a, b, d) => clamp(fin(+v, d), a, b);

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
// txt: текст канвасаас хэтрэхгүй — maxWidth (o.mw эсвэл канвасын хүрээ) хүртэл шахна
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); const a = o.a || "left", W = (c.canvas && c.canvas.width) || 4096; c.textAlign = a; c.textBaseline = o.b || "middle";
  const mw = Math.max(8, Math.min(o.mw || 1e9, a === "left" ? W - x - 6 : a === "right" ? x - 6 : 2 * Math.min(x, W - x) - 6));
  if (o.halo) { c.strokeStyle = o.halo; c.lineWidth = o.hw || 4; c.lineJoin = "round"; c.strokeText(s, x, y, mw); } c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y, mw); }
function ticks(a, b, n = 5) { if (!(b > a)) return [a]; const st0 = (b - a) / n, mag = 10 ** Math.floor(Math.log10(st0)), r = st0 / mag, st = (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag, out = []; for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + st * 1e-6 && out.length < 40; v += st) out.push(+v.toPrecision(10)); return out; }
// gplot(ctx, x, y, w, h, [{pts, c, w, dash, dots, fill…}], {xr, yr, xl, yl, lines, fs, bg}) — канвас дээрх жижиг график
function gplot(c, x, y, w, h, S, o = {}) {
  const fs = o.fs || 16, l = o.l ?? fs * 3.3, b = o.b ?? fs * 2.6, t = o.t ?? 10, r = o.r ?? 14, pw = w - l - r, ph = h - t - b, fg = o.fg || "#475569";
  let xa = Infinity, xb = -Infinity, ya = Infinity, yb = -Infinity;
  for (const s of S) for (const p of s.pts) { if (!Number.isFinite(p[0]) || !Number.isFinite(p[1])) continue; xa = Math.min(xa, p[0]); xb = Math.max(xb, p[0]); ya = Math.min(ya, p[1]); yb = Math.max(yb, p[1]); }
  if (o.xr) [xa, xb] = o.xr;
  if (o.yr) [ya, yb] = o.yr; else if (Number.isFinite(ya)) { const pd = (yb - ya) * 0.08 || 1; ya -= pd; yb += pd; }
  if (!Number.isFinite(xa) || !(xb > xa)) { xa = Number.isFinite(xa) ? xa : 0; xb = xa + 1; }
  if (!Number.isFinite(ya) || !(yb > ya)) { ya = Number.isFinite(ya) ? ya - 1 : 0; yb = ya + 2; }
  const X0 = x + l, Y0 = y + t, sx = (v) => X0 + (v - xa) / (xb - xa) * pw, sy = (v) => Y0 + ph - (v - ya) / (yb - ya) * ph;
  c.save(); c.fillStyle = o.bg || "#ffffff"; c.fillRect(X0, Y0, pw, ph);
  c.lineWidth = 1; c.strokeStyle = o.grid || "#e2e8f0"; c.font = F(fs, 600);
  c.textAlign = "right"; c.textBaseline = "middle";
  for (const v of (o.yt || ticks(ya, yb, o.ny || 4))) { const yy = sy(v); c.beginPath(); c.moveTo(X0, yy); c.lineTo(X0 + pw, yy); c.stroke(); c.fillStyle = fg; c.fillText(String(v), X0 - 6, yy); }
  c.textAlign = "center"; c.textBaseline = "top";
  for (const v of (o.xt || ticks(xa, xb, o.nx || 5))) { const xx = sx(v); c.beginPath(); c.moveTo(xx, Y0); c.lineTo(xx, Y0 + ph); c.stroke(); c.fillStyle = fg; c.fillText(o.xf ? o.xf(v) : String(v), xx, Y0 + ph + 4); }
  c.strokeStyle = "#94a3b8"; c.strokeRect(X0, Y0, pw, ph);
  c.beginPath(); c.rect(X0, Y0, pw, ph); c.clip();
  for (const s of S) {
    if (s.fill) { c.fillStyle = s.fill; if (s.fy0 != null) c.fillRect(X0, sy(s.fy1), pw, sy(s.fy0) - sy(s.fy1)); else c.fillRect(sx(s.fill0), Y0, sx(s.fill1) - sx(s.fill0), ph); continue; }
    if (!s.pts.length) continue;
    c.strokeStyle = c.fillStyle = s.c || "#2563eb"; c.lineWidth = s.w || 3; c.lineJoin = "round"; c.setLineDash(s.dash || []);
    if (s.line !== false && s.pts.length > 1) { c.beginPath(); let on = false; for (const p of s.pts) { if (!Number.isFinite(p[1]) || !Number.isFinite(p[0])) { on = false; continue; } const X1 = sx(p[0]), Y1 = sy(p[1]); if (on) c.lineTo(X1, Y1); else c.moveTo(X1, Y1); on = true; } c.stroke(); }
    c.setLineDash([]);
    if (s.dots) for (const p of s.pts) { if (!Number.isFinite(p[1])) continue; c.beginPath(); c.arc(sx(p[0]), sy(p[1]), s.dots, 0, TAU); c.fill(); }
  }
  for (const ln of o.lines || []) {
    c.strokeStyle = ln.c || "#e11d48"; c.lineWidth = 2; c.setLineDash([8, 6]); c.beginPath();
    if (ln.y != null) { c.moveTo(X0, sy(ln.y)); c.lineTo(X0 + pw, sy(ln.y)); } else { c.moveTo(sx(ln.x), Y0); c.lineTo(sx(ln.x), Y0 + ph); }
    c.stroke(); c.setLineDash([]);
    if (ln.n) txt(c, ln.n, ln.y != null ? X0 + pw - 6 : sx(ln.x) + 5, ln.y != null ? sy(ln.y) - 4 : Y0 + 6, { f: F(fs * 0.95, 700), c: ln.c || "#e11d48", a: ln.y != null ? "right" : "left", b: ln.y != null ? "bottom" : "top", halo: o.bg || "#ffffff" });
  }
  c.restore();
  if (o.yl) { c.save(); c.translate(x + fs * 0.75, Y0 + ph / 2); c.rotate(-Math.PI / 2); txt(c, o.yl, 0, 0, { f: F(fs, 700), c: o.lc || "#334155", a: "center", mw: ph }); c.restore(); }
  if (o.xl) txt(c, o.xl, X0 + pw / 2, y + h - fs * 0.7, { f: F(fs, 700), c: o.lc || "#334155", a: "center", mw: pw });
  return { sx, sy, X0, Y0, pw, ph };
}
/* ---------- 3D туслах ---------- */
// хөлтэй самбар (X.screen): {g, scr}
function board(X, w, h, o = {}) {
  const g = new T.Group(), y0 = o.y ?? 1.0;
  const scr = X.screen(w, h, { px: o.px || 1024, bg: o.bg || "#ffffff" });
  const back = X.rbox(w + 0.24, h + 0.24, 0.1, 0.04, o.frame || "#57534e", { r: 0.5 }); back.position.set(0, y0 - 0.12, -0.06); g.add(back);
  scr.mesh.position.set(0, y0 + h / 2, 0.0); g.add(scr.mesh);
  [-1, 1].forEach((s) => { const leg = X.cyl(0.05, 0.05, y0 + h * 0.55, "#78716c", { m: 0.6, r: 0.35, seg: 10 }); leg.position.set(s * (w / 2 - 0.4), 0, -0.17); g.add(leg); const ft = X.box(0.16, 0.05, 0.9, "#57534e"); ft.position.set(s * (w / 2 - 0.4), 0, -0.17); g.add(ft); });
  return { g, scr };
}
// хэрчмүүдийн шугам (урьдчилан нөөцөлсөн): set([[a, b], …]) — tick-д биш, үйлдэлд л дуудна
function segLines(X, hex, cap, op = 0.9) {
  const geo = new T.BufferGeometry(), pos = new Float32Array(cap * 6), at = new T.BufferAttribute(pos, 3);
  at.setUsage(T.DynamicDrawUsage); geo.setAttribute("position", at); geo.setDrawRange(0, 0);
  const line = new T.LineSegments(geo, new T.LineBasicMaterial({ color: X.col(hex), transparent: true, opacity: op })); line.frustumCulled = false;
  return { line, geo, pos, at, n: 0, set(list) { let k = 0; for (let i = 0; i < list.length && i < cap; i++) { const [a, b] = list[i]; pos[k++] = a[0]; pos[k++] = a[1]; pos[k++] = a[2]; pos[k++] = b[0]; pos[k++] = b[1]; pos[k++] = b[2]; } at.needsUpdate = true; geo.setDrawRange(0, k / 3); this.n = k / 6; },
    dispose() { geo.dispose(); line.material.dispose(); } };
}
// квантиль (эрэмбэлсэн хуулбараар)
function quant(a, n, p) { if (!n) return NaN; const b = Array.prototype.slice.call(a, 0, n).sort((x, y) => x - y), i = clamp((n - 1) * p, 0, n - 1), i0 = Math.floor(i); return lerp(b[i0], b[Math.min(n - 1, i0 + 1)], i - i0); }
const hex2rgb = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };

const M = {};

/* ======================= pigment — давхаргын стратиграфи, UV флуоресценц, IR рефлектографи, FORS спектр ======================= */
M.pigment = (X) => {
  const P = X.p, LW = LOW(), TW = LW ? 160 : 224, TH = Math.round(TW * 1.3), NPX = TW * TH;
  const PW = 3.0, PH = PW * TH / TW, EZ = [-3.6, 0, -0.9], PC = [EZ[0], 1.15 + PH / 2, EZ[2] + 0.1];
  // ---- будгийн лавлах сан: R(λ) — хэлбэр (сургалтын, хэвлэгдсэн FORS муруйн ерөнхий шинжээр), kSi/kIG — 30 мкм давхаргын IR оптик
  //      гүн (Si ≈ 900 нм, InGaAs ≈ 1300 нм), rir — бүрэн хучсан давхаргын IR ойлт ----
  const sg = (x) => 1 / (1 + Math.exp(-x)), gs = (l, c, w) => Math.exp(-(((l - c) / w) ** 2));
  const PG = [
    { k: "ver", n: "Шунх (HgS)", s: "шунх", hex: "#c23a22", R: (l) => 0.05 + 0.62 * sg((l - 598) / 11), kSi: 0.9, kIG: 0.36, rir: 0.62 },
    { k: "lap", n: "Номин (лазурит)", s: "номин", hex: "#30509f", R: (l) => 0.05 + 0.24 * gs(l, 455, 45) + 0.5 * sg((l - 742) / 22), kSi: 0.5, kIG: 0.2, rir: 0.55 },
    { k: "azu", n: "Азурит", s: "азурит", hex: "#2d5b95", R: (l) => 0.05 + 0.25 * gs(l, 472, 42) + 0.05 * sg((l - 880) / 50), kSi: 1.6, kIG: 0.64, rir: 0.12 },
    { k: "mal", n: "Малахит", s: "малахит", hex: "#2f8a5a", R: (l) => 0.05 + 0.27 * gs(l, 528, 40) + 0.08 * sg((l - 930) / 35) - 0.02 * gs(l, 800, 80), kSi: 1.4, kIG: 0.56, rir: 0.15 },
    { k: "och", n: "Шар шороо (гётит)", s: "шар шороо", hex: "#c9993c", R: (l) => 0.1 + 0.42 * sg((l - 545) / 24) - 0.14 * gs(l, 920, 70), kSi: 0.7, kIG: 0.28, rir: 0.6 },
    { k: "red", n: "Улаан шороо (гематит)", s: "улаан шороо", hex: "#9b3d27", R: (l) => 0.07 + 0.42 * sg((l - 588) / 20) - 0.13 * gs(l, 865, 60), kSi: 0.8, kIG: 0.32, rir: 0.55 },
    { k: "ink", n: "Нүүрсний бэх", s: "бэх", hex: "#1d1b19", R: (l) => 0.045 + 0.01 * (l - 400) / 600, kSi: 6, kIG: 5, rir: 0.05 },
    { k: "wht", n: "Цагаан шавар (каолин)", s: "цагаан", hex: "#ebe5d3", R: (l) => 0.7 + 0.14 * sg((l - 430) / 22), kSi: 0.3, kIG: 0.12, rir: 0.85 },
  ];
  const IVER = 0, ILAP = 1, IAZU = 2, IMAL = 3, IOCH = 4, IRED = 5, IINK = 6, IWHT = 7;
  const LAM = []; for (let l = 400; l <= 1000; l += 10) LAM.push(l);
  const REF = PG.map((p) => LAM.map((l) => p.R(l)));
  const KS = (r) => (1 - r) ** 2 / (2 * r), RKS = (k) => 1 + k - Math.sqrt(k * k + 2 * k);
  const LIGHT = { vis: "Харагдах гэрэл (D65)", uv: "UV флуоресценц (365 нм)", irsi: "IR рефлектографи Si (≈ 900 нм)", irig: "IR рефлектографи InGaAs (≈ 1300 нм)" };
  const LK = Object.keys(LIGHT), WT = { vis: [1, 0, 0], uv: [0, 1, 0], irsi: [0, 0, 1], irig: [0, 0, 1] };

  // ---- 3D: тавиур (мольберт), зураг (ShaderMaterial), UV чийдэн, IR камер, FORS спектрометр, микроскоп, самбар ----
  [-1, 1].forEach((s) => { const lg = X.box(0.12, PH + 1.6, 0.12, "#6b4f35", { r: 0.8 }); lg.position.set(EZ[0] + s * (PW / 2 - 0.25), 0, EZ[2] - 0.15); lg.rotation.x = -0.06; X.g.add(lg); });
  const ledge = X.box(PW + 0.4, 0.1, 0.36, "#6b4f35", { r: 0.8 }); X.add(ledge, EZ[0], 1.02, EZ[2] + 0.05);
  const backB = X.box(PW + 0.12, PH + 0.12, 0.06, "#3f2d1e", { r: 0.8 }); X.add(backB, PC[0], PC[1] - PH / 2 - 0.06, PC[2] - 0.05);
  X.tag(ledge, "Мольберт: зургийг босоо, хөдөлгөөнгүй байрлуулна (бүх зураглал нэг байрлалаас — давхарлаж харьцуулна)");
  const VS = "varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}";
  // tA: RGB — харагдах альбедо (sRGB), A — лакийн зузаан; tB: R — доод зураг, G — kIR/6, B — ретуш, A — IR ойлт
  const FS = "uniform sampler2D tA;uniform sampler2D tB;uniform vec3 uW;uniform float uBand;uniform float uYel;varying vec2 vUv;" +
    "void main(){vec4 a=texture2D(tA,vUv);vec4 b=texture2D(tB,vUv);vec3 alb=pow(a.rgb,vec3(2.2));float v=a.a;" +
    "vec3 cv=alb*mix(vec3(1.0),vec3(1.0,0.9,0.62),v*uYel);" +
    "vec3 cu=vec3(0.30,0.37,0.15)*v*(1.0-0.92*b.b)+vec3(0.035,0.025,0.075)+alb*0.05;" +
    "float k=b.g*6.0*mix(1.0,uBand,step(b.g,0.8));float T2=exp(-2.0*k);float rg=mix(0.85,0.08,b.r);float ir=b.a*(1.0-T2)+rg*T2;" +
    "vec3 c=cv*uW.x+cu*uW.y+vec3(ir)*uW.z;gl_FragColor=vec4(pow(clamp(c,0.0,1.0),vec3(1.0/2.2)),1.0);}";
  const U = { tA: { value: null }, tB: { value: null }, uW: { value: new T.Vector3(1, 0, 0) }, uBand: { value: 1 }, uYel: { value: 1 } };
  const paintM = new T.ShaderMaterial({ uniforms: U, vertexShader: VS, fragmentShader: FS });
  const paint = new T.Mesh(new T.PlaneGeometry(PW, PH), paintM); paint.position.set(PC[0], PC[1], PC[2]); X.g.add(paint);
  X.tag(paint, "Зохиомол уламжлалт будгийн зураг (даавуун дэвсгэр, шавар-цавуун суурь, эрдэс будаг) — процедураар үүссэн");
  // UV чийдэн (зүүн урд), IR камер (баруун урд), FORS спектрометр + шилэн кабель + зонд
  const uvG = new T.Group(); X.add(uvG, EZ[0] - 2.5, 0, EZ[2] + 1.6, 0.7);
  uvG.add(X.cyl(0.05, 0.05, 2.6, "#71717a", { m: 0.6, seg: 10 })); const uvH = X.rbox(0.9, 0.32, 0.34, 0.05, "#27272a", { r: 0.5 }); uvH.position.set(0, 2.6, 0); uvG.add(uvH);
  const uvM = own(X, "#3b0764", { e: "#7c3aed", ei: 0 }), uvF = new T.Mesh(new T.PlaneGeometry(0.8, 0.2), uvM); uvF.position.set(0, 2.76, 0.18); uvG.add(uvF);
  X.tag(uvH, "UV-A чийдэн 365 нм (Wood-ын шүүлтүүртэй LED), харанхуй өрөөнд; камерт UV/IR хаах шүүлтүүр");
  const irG = new T.Group(); X.add(irG, EZ[0] + 2.9, 0, EZ[2] + 2.6, 0.84);
  [[0.5, 0], [-0.25, 0.43], [-0.25, -0.43]].forEach(([dx, dz]) => { const lg = X.cyl(0.03, 0.03, 2.1, "#52525b", { m: 0.5, seg: 8 }); lg.position.set(dx * 0.6, 0, dz * 0.6); lg.rotation.set(-dz * 0.25, 0, dx * 0.25); irG.add(lg); });
  const irB = X.rbox(0.55, 0.42, 0.5, 0.05, "#111827", { r: 0.5 }); irB.position.set(0, 2.0, 0); irG.add(irB);
  const irL = X.cyl(0.13, 0.15, 0.4, "#1f2937", { m: 0.4 }); irL.rotation.x = Math.PI / 2; irL.position.set(0, 2.2, -0.3); irG.add(irL);
  const irM = own(X, "#450a0a", { e: "#dc2626", ei: 0 }), irLed = X.sphere(0.04, irM, { seg: 8 }); irLed.position.set(0.18, 2.35, 0.26); irG.add(irLed);
  X.tag(irB, "IR рефлектографийн камер: Si CCD (≤ 1000 нм) ба InGaAs (900–1700 нм) мэдрэгчтэй, урт долгионы шүүлтүүр");
  const fors = X.device({ w: 1.4, h: 0.6, d: 1.0, color: "#e2e8f0", screen: { w: 0.9, h: 0.3, px: 256, bg: "#0b1220", fg: "#7dd3fc" } }); X.add(fors.g, EZ[0] + 2.7, 0, EZ[2] - 0.5);
  X.tag(fors.g, "FORS спектрометр (шилэн кабелийн ойлтын спектроскопи, 400–1000 нм), 45°/0° зонд, цагаан стандарт (Spectralon)");
  const probe = new T.Group(); X.g.add(probe); const prB = X.cyl(0.07, 0.09, 0.5, "#334155", { m: 0.5, r: 0.4 }); prB.rotation.x = Math.PI / 2; prB.position.z = 0.25; probe.add(prB);
  const fbG = new T.BufferGeometry(), fbP = new Float32Array(16 * 3); fbG.setAttribute("position", new T.BufferAttribute(fbP, 3));
  const fiber = new T.Line(fbG, new T.LineBasicMaterial({ color: X.col("#f97316") })); fiber.frustumCulled = false; X.g.add(fiber);
  const mic = X.microscope(); X.add(mic.g, 1.7, 0, 1.1, -0.5); mic.g.scale.setScalar(0.7);
  X.tag(mic.g, "Туссан гэрлийн микроскоп (харагдах + UV флуоресценц), 200–500×, окулярын микрометр");
  const bd = board(X, 5.4, 3.2, { px: 1100, y: 0.95 }); X.add(bd.g, 5.0, 0, -2.0, -0.28); X.tag(bd.g, "Шинжилгээний самбар: хөндлөн зүсэлт, стратиграфи, илрүүлэлт");
  const mk = segLines(X, "#22d3ee", 80, 1), rk = segLines(X, "#f43f5e", 60, 1); X.g.add(mk.line, rk.line);
  const lbl = X.label("", [PC[0], PC[1] + PH / 2 + 0.5, PC[2]], { cls: "big" });
  const ptL = []; for (let i = 0; i < 6; i++) ptL.push(X.label("", [0, -50, 0]));

  /* ---- зураг үүсгэх (seed): будгийн муж, хүрээ, доод зураг (иконометрийн тор + пентименти), ретуш, лак, гэмтэл ---- */
  let G = null, texA = null, texB = null;
  const uvOf = (i, j) => [(i + 0.5) / TW, (j + 0.5) / TH];
  function gen() {
    const r = rng(S.seed), nz = vnoise(S.seed + 5), W = TW, H = TH, asp = H / W;
    const pig = new Uint8Array(NPX), out = new Uint8Array(NPX), ud = new Uint8Array(NPX), pent = new Int8Array(NPX).fill(-1), ret = new Int8Array(NPX).fill(-1), vv = new Float32Array(NPX), loss = new Uint8Array(NPX);
    const hc = [0.5 + (r() - 0.5) * 0.05, 0.5 * asp + (r() - 0.5) * 0.05], hr = 0.2 + r() * 0.03, ph = r() * TAU;
    const mts = [[0.2 + r() * 0.06, 0.62 * asp], [0.8 - r() * 0.06, 0.6 * asp]], mh = 0.25 * asp, mw = 0.15;
    const clouds = [[0.18 + r() * 0.1, 0.86 * asp, 0.09], [0.78 - r() * 0.08, 0.88 * asp, 0.08], [0.5 + (r() - 0.5) * 0.1, 0.95 * asp, 0.07]];
    const hill = (x) => (0.2 + 0.035 * Math.sin(x * 9 + ph) + 0.02 * Math.sin(x * 23 + 2 * ph)) * asp;
    const inTri = (x, y, m, dx = 0) => { const ax = m[0] + dx, h = y - (m[1] - mh); if (h < 0 || h > mh) return false; return Math.abs(x - ax) <= mw * (1 - h / mh); };
    const region = (x, y) => {
      const bw = 0.045; if (x < bw || x > 1 - bw || y < bw || y > asp - bw) return IVER;
      const d = Math.hypot(x - hc[0], y - hc[1]);
      if (Math.abs(d - hr) < 0.018) return IVER;
      if (d < hr - 0.018) { const q = Math.abs(x - hc[0]) + Math.abs(y - hc[1]); return q > 0.07 && q < 0.1 ? IWHT : IRED; }
      for (const c of clouds) { const e = ((x - c[0]) / c[2]) ** 2 + ((y - c[1]) / (c[2] * 0.45)) ** 2; if (e < 1) return IWHT; }
      if (y > 0.68 * asp + 0.015 * Math.sin(x * 7 + ph)) return ILAP;
      if (y < hill(x)) return IMAL;
      for (const m of mts) if (inTri(x, y, m)) return IAZU;
      return IOCH;
    };
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const [u, v] = uvOf(i, j); pig[j * W + i] = region(u, v * asp); }
    // хар хүрээ (бэхээр зурсан контур): хөрш мужтай хил
    for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) { const k = j * W + i, p = pig[k]; if (pig[k + 1] !== p || pig[k - 1] !== p || pig[k + W] !== p || pig[k - W] !== p) out[k] = 1; }
    // доод зураг: контурын ихэнх (бэхтэй давхцана) + иконометрийн тор + 3 пентименти
    for (let k = 0; k < NPX; k++) if (out[k] && ((k * 2654435761) >>> 0) % 7 !== 0) ud[k] = 1;
    const plot = (x, y, id) => { const i = Math.round(x * W - 0.5), j = Math.round(y / asp * H - 0.5); if (i < 1 || j < 1 || i >= W - 1 || j >= H - 1) return; const k = j * W + i; ud[k] = 1; if (id >= 0 && !out[k]) pent[k] = id; };
    const line = (x0, y0, x1, y1, id) => { const n = Math.ceil(Math.hypot(x1 - x0, (y1 - y0) / asp) * W * 1.5) + 1; for (let s = 0; s <= n; s++) plot(lerp(x0, x1, s / n), lerp(y0, y1, s / n), id); };
    line(hc[0], 0.08 * asp, hc[0], 0.94 * asp, -1); [-1, 1].forEach((s) => line(0.08, hc[1] + s * hr, 0.92, hc[1] + s * hr, -1));
    [-1, 1].forEach((s) => line(hc[0] - hr, hc[1] - s * hr, hc[0] + hr, hc[1] + s * hr, -1));
    const hz = 0.025 + r() * 0.015; for (let s = 0; s < 360; s++) { const a = s * D2R; plot(hc[0] + Math.cos(a) * (hr + hz), hc[1] + Math.sin(a) * (hr + hz), 0); }
    const m0 = mts[0], sh = 0.05 + r() * 0.03; line(m0[0] + sh - mw, m0[1] - mh, m0[0] + sh, m0[1], 1); line(m0[0] + sh, m0[1], m0[0] + sh + mw, m0[1] - mh, 1);
    let hx = 0.75, hy = 0.5 * asp; for (let t = 0; t < 60; t++) { const x = 0.12 + r() * 0.76, y = (0.32 + r() * 0.3) * asp; if (region(x, y) === IOCH && region(x + 0.05, y) === IOCH && region(x - 0.05, y + 0.04) === IOCH) { hx = x; hy = y; break; } }
    for (let s = 0; s < 240; s++) { const a = s / 240 * TAU * 2, rr = 0.012 + 0.018 * s / 240; plot(hx + Math.cos(a) * rr * 1.6, hy + Math.sin(a) * rr, 2); }
    // сорьцын цэгүүд: хүрээ, тэнгэр, уул, толгод, дэвсгэр, гэрэлт хүрээний дотор — 3 нь гэмтлийн ирмэг дээр
    const want = [IVER, ILAP, IAZU, IMAL, IOCH, IRED], edge = [1, 0, 1, 0, 1, 0], pts = [];
    const homog = (i, j, p) => { for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) { const ii = i + a, jj = j + b; if (ii < 0 || jj < 0 || ii >= W || jj >= H) return false; const k = jj * W + ii; if (pig[k] !== p || out[k]) return false; } return true; };
    want.forEach((p, n) => { let best = null; for (let t = 0; t < 400 && !best; t++) { const i = 4 + Math.floor(r() * (W - 8)), j = 4 + Math.floor(r() * (H - 8)); if (homog(i, j, p) && pts.every((q) => Math.hypot(q.i - i, q.j - j) > W * 0.12)) best = { i, j }; }
      if (!best) { for (let k = 0; k < NPX && !best; k++) if (pig[k] === p && !out[k]) best = { i: k % W, j: Math.floor(k / W) }; }
      if (!best) best = { i: W >> 1, j: H >> 1 };
      pts.push({ i: best.i, j: best.j, p, edge: edge[n], fw: 0.03 + r() * 0.15, tp: Math.round(16 + r() * 26), tg: Math.round(70 + r() * 90), tu: Math.round(2 + r() * 3), tr: Math.round(6 + r() * 6) }); });
    // гэмтэл (lacuna): ирмэгийн цэгийн хажууд суурь ил гарсан жижиг хэсэг
    pts.forEach((q) => { if (!q.edge) return; const ci = q.i + 3, cj = q.j - 2, rr = 2.6 + r() * 1.5; for (let b = -5; b <= 5; b++) for (let a = -5; a <= 5; a++) { const ii = ci + a, jj = cj + b; if (ii < 1 || jj < 1 || ii >= W - 1 || jj >= H - 1) continue; if (Math.hypot(a, b * 1.2) + 0.8 * (nz(ii * 0.7, jj * 0.7) - 0.5) < rr) loss[jj * W + ii] = 1; } });
    // ретуш: 1 нь дэвсгэрийн цэг дээр (ирмэг), 2 нь санамсаргүй — хуучин лакан дээр түрхсэн
    const rets = [[pts[4].i, pts[4].j, 6]]; for (let t = 0; t < 200 && rets.length < 3; t++) { const i = 10 + Math.floor(r() * (W - 20)), j = 10 + Math.floor(r() * (H - 20)), p = pig[j * W + i]; if ((p === ILAP || p === IOCH || p === IMAL) && rets.every((q) => Math.hypot(q[0] - i, q[1] - j) > W * 0.15) && pts.every((q) => Math.hypot(q.i - i, q.j - j) > 10)) rets.push([i, j, 4 + r() * 4]); }
    rets.forEach(([ci, cj, rr], id) => { for (let b = -12; b <= 12; b++) for (let a = -12; a <= 12; a++) { const ii = ci + a, jj = cj + b; if (ii < 0 || jj < 0 || ii >= W || jj >= H) continue; if (Math.hypot(a * 0.8, b) + 2.5 * (nz(ii * 0.5 + 40, jj * 0.5) - 0.5) < rr) ret[jj * W + ii] = id; } });
    // лак: 0.55–0.95, цэвэрлэгээний туршилтын цонх (лак арилгасан) — UV-д харанхуй тэгш өнцөгт, ретуш биш
    const cw = [Math.floor(W * (0.62 + r() * 0.2)), Math.floor(H * (0.07 + r() * 0.06))];
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = j * W + i; vv[k] = clamp(0.75 + 0.35 * (nz(i / 14, j / 14) - 0.5), 0.5, 0.95); if (i >= cw[0] && i < cw[0] + 9 && j >= cw[1] && j < cw[1] + 7) vv[k] = 0; if (loss[k]) vv[k] = 0.15; }
    // DataTexture-ууд
    const A = new Uint8Array(NPX * 4), B = new Uint8Array(NPX * 4), cols = PG.map((p) => hex2rgb(p.hex));
    for (let k = 0; k < NPX; k++) {
      const i = k % W, j = (k / W) | 0, p = loss[k] ? IWHT : out[k] ? IINK : pig[k], c = cols[p], n0 = 0.88 + 0.24 * nz(i * 0.9, j * 0.9), cr = nz(i * 0.33 + 7, j * 0.33) > 0.82 ? 0.82 : 1, rt = ret[k] >= 0 ? 1.035 : 1;
      A[k * 4] = clamp(c[0] * n0 * cr * rt, 0, 255); A[k * 4 + 1] = clamp(c[1] * n0 * cr, 0, 255); A[k * 4 + 2] = clamp(c[2] * n0 * cr / rt, 0, 255); A[k * 4 + 3] = Math.round(vv[k] * 255);
      const pg = PG[loss[k] ? IWHT : out[k] ? IINK : pig[k]];
      B[k * 4] = ud[k] && !loss[k] ? 255 : 0; B[k * 4 + 1] = Math.round(clamp(pg.kSi / 6, 0, 1) * 255); B[k * 4 + 2] = ret[k] >= 0 ? 255 : 0; B[k * 4 + 3] = Math.round(pg.rir * 255);
    }
    if (texA) texA.dispose(); if (texB) texB.dispose();
    const mkT = (d) => { const t = new T.DataTexture(d, W, H, T.RGBAFormat); t.magFilter = T.LinearFilter; t.minFilter = T.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; return t; };
    texA = mkT(A); texB = mkT(B); U.tA.value = texA; U.tB.value = texB;
    // цэг бүрийн хөндлөн зүсэлтийн давхаргууд (дээрээс доош)
    pts.forEach((q, n) => { const k = q.j * W + q.i; let udn = 0; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const kk = k + b * W + a; if (kk >= 0 && kk < NPX && ud[kk]) udn = 1; }
      const lay = [], v = vv[k]; if (ret[k] >= 0 || n === 4) lay.push({ n: "Ретуш (лакан дээр)", s: "ретуш", t: q.tr, c: PG[q.p].hex, u: "#1f1630" });
      if (v > 0.05) lay.push({ n: "Хамгаалах лак (байгалийн давирхай)", s: "лак", t: Math.round(6 + 14 * v), c: "#e8d9a0", u: "#c7f05a" });
      lay.push({ n: PG[q.p].n, s: PG[q.p].s, t: q.tp, c: PG[q.p].hex, u: "#2a2238" });
      if (q.p === IAZU) lay.push({ n: "Доод будаг — шар шороо (дэвсгэр)", s: "шар шороо", t: Math.round(q.tp * 0.6), c: PG[IOCH].hex, u: "#2a2238" });
      if (udn || n === 1) lay.push({ n: "Доод зураг (нүүрсний шугам)", s: "доод зураг", t: q.tu, c: "#1d1b19", u: "#0c0a12" });
      lay.push({ n: "Шавар-цавуун суурь (каолин + арьсны цавуу)", s: "суурь", t: q.tg, c: "#ece6d6", u: "#3b3a5a" });
      q.lay = lay; q.ifs = [0]; let d = 0; for (const l of lay) { d += l.t; q.ifs.push(d); } q.v = v; q.udn = udn; q.ret = ret[k] >= 0 || n === 4; });
    // пентименти ба доод зургийн пикселийн тоо
    const pentN = [0, 0, 0]; let udTot = 0; for (let k = 0; k < NPX; k++) { if (pent[k] >= 0) pentN[pent[k]]++; if (ud[k] && !out[k] && !loss[k]) udTot++; }
    G = { pig, out, ud, pent, ret, vv, loss, pts, rets, cw, pentN, udTot, hc, hr, hx, hy, asp, mt: [m0[0] + sh, m0[1] - mh / 2] };
    ptL.forEach((l, i) => { const q = pts[i]; l.pos = wpos(q.i, q.j, 0.06); });
    drawMarks();
  }
  const wpos = (i, j, dz = 0.02) => [PC[0] - PW / 2 + (i + 0.5) / TW * PW, PC[1] - PH / 2 + (j + 0.5) / TH * PH, PC[2] + dz];
  function drawMarks() {
    const Lm = [], Lr = [], box = (i, j, rr, Lx) => { const c = [[-rr, -rr], [rr, -rr], [rr, rr], [-rr, rr]].map(([a, b]) => wpos(i + a, j + b, 0.015)); for (let s = 0; s < 4; s++) Lx.push([c[s], c[(s + 1) % 4]]); };
    G.pts.forEach((q, i) => { if (i === ptIdx()) box(q.i, q.j, 4, Lm); });
    G.rets.forEach((q, id) => { if (S.ret[id]) box(q[0], q[1], q[2] + 3, Lr); });
    if (S.pent) [[G.hc, 0], [G.mt, 1], [[G.hx, G.hy], 2]].forEach(([c, id]) => { if (!(S.pent & (1 << id)) || !c) return; box(c[0] * TW, c[1] / G.asp * TH, id === 0 ? G.hr * TW + 4 : id === 1 ? 16 : 7, Lm); });
    mk.set(Lm); rk.set(Lr);
    G.pts.forEach((q, i) => { ptL[i].set(`P${i + 1}${S.ids[i] >= 0 ? (S.ids[i] === q.p ? " ✓" : " ✗") : ""}${q.edge ? " ◊" : ""}`); });
  }
  const ptIdx = () => clamp((+P.pt | 0) - 1, 0, 5);

  /* ---- FORS: Кубелка–Мунк холимог (цагаантай), лакийн шингээлт, шуугиан → хэлбэрийн RMS тулгалт ---- */
  const tv2 = (l, v) => Math.exp(-2 * 1.15 * v * Math.exp(-(l - 400) / 90));
  function specOf(n, cnt) {
    const q = G.pts[n], r = rng(S.seed + 131 * (n + 1) + 977 * cnt), rv = q.ret ? 0.05 : 0;
    return LAM.map((l, i) => { const ks = (1 - q.fw) * KS(REF[q.p][i]) + q.fw * KS(REF[IWHT][i]); return RKS(ks) * tv2(l, q.v + rv) + 0.012 + r.g() * 0.006; });
  }
  const vEst = (n) => { const m = S.lay[n], q = G.pts[n], li = q.lay.findIndex((l) => l.s === "лак"); return m && li >= 0 && m[li] > 0 ? clamp((m[li] - 6) / 14, 0, 1) : 0.7; };
  function corrected(sp, n) { return P.vcor ? sp.map((v, i) => (v - 0.012) / tv2(LAM[i], vEst(n))) : sp; }
  function match(sp) {
    const i1 = P.rng === "vis" ? LAM.indexOf(700) : LAM.length - 1, nrm = (a) => { let m = 1e-6; for (let i = 0; i <= i1; i++) m = Math.max(m, a[i]); return m; }, ms = nrm(sp);
    return PG.map((p, k) => { const mr = nrm(REF[k]); let s = 0; for (let i = 0; i <= i1; i++) s += (sp[i] / ms - REF[k][i] / mr) ** 2; return { k, rms: Math.sqrt(s / (i1 + 1)) }; }).sort((a, b) => a.rms - b.rms);
  }
  // IR: доод зургийн тодрол ΔR = (0.85 − 0.08)·T², T² = e^(−2k) — үнэмлэхүй босго 0.06 (сургалтын)
  const kOf = (p, band) => (band === "irig" ? PG[p].kIG : PG[p].kSi), dR = (p, band) => 0.77 * Math.exp(-2 * kOf(p, band));

  /* ---- төлөв, үйлдэл ---- */
  let S = null, dirty = true, prb = null, specN = 0, lastSp = null, fade = 0; const gT = gate(8), _w = [1, 0, 0];
  const fresh = (seed) => ({ seed, ids: [-1, -1, -1, -1, -1, -1], samp: [0, 0, 0, 0, 0, 0], lay: [null, null, null, null, null, null], xs: -1, udF: 0, udB: "", pent: 0, ret: [0, 0, 0], bad: 0, spec: 0 });
  const SNAPK = ["seed", "ids", "samp", "lay", "xs", "udF", "udB", "pent", "ret", "bad", "spec"];   // snap() ↔ load()-ийн түлхүүрүүд
  function specAct() {
    const n = ptIdx(), q = G.pts[n]; specN++; S.spec++;
    const raw = specOf(n, specN), sp = corrected(raw, n), mt = match(sp), i1 = P.rng === "vis" ? LAM.indexOf(700) : LAM.length - 1; lastSp = { n, sp, mt };
    const toPts = (a, sc) => { const o = []; for (let i = 0; i <= i1; i++) o.push([LAM[i], +(a[i] * sc).toFixed(4)]); return o; };
    const ms = Math.max(...sp.slice(0, i1 + 1)), sc = (k) => ms / Math.max(...REF[k].slice(0, i1 + 1));
    X.chartCfg({ xr: [400, P.rng === "vis" ? 700 : 1000] }); X.plotSet(0, toPts(sp, 1)); X.plotSet(1, toPts(REF[mt[0].k], sc(mt[0].k))); X.plotSet(2, toPts(REF[mt[1].k], sc(mt[1].k)));
    fors.scr.set([`P${n + 1}: ${PG[mt[0].k].s}`, `RMS ${nf(mt[0].rms, 3)}`]);
    prb = { t: 0, from: probe.position.clone(), to: new T.Vector3(...wpos(q.i, q.j, 0.02)) };
    X.row([`P${n + 1}`, P.rng === "vis" ? "400–700" : "400–1000", P.vcor ? "тийм" : "үгүй", PG[mt[0].k].s, +mt[0].rms.toFixed(3), PG[mt[1].k].s, +mt[1].rms.toFixed(3), +(mt[1].rms / Math.max(1e-4, mt[0].rms)).toFixed(2)]);
    X.step(0); dirty = true;
    X.note(`P${n + 1}: хамгийн ойр ${PG[mt[0].k].s} (RMS ${nf(mt[0].rms, 3)}), дараагийнх ${PG[mt[1].k].s} (${nf(mt[1].rms, 3)})${mt[1].rms / Math.max(1e-4, mt[0].rms) < 1.5 ? " — ялгаа бага, хүрээг өргөтгө эсвэл лакийг залруул" : ""}`, mt[1].rms / Math.max(1e-4, mt[0].rms) < 1.5);
  }
  function regAct() {
    const n = ptIdx(), q = G.pts[n], k = clamp(PG.findIndex((p) => p.k === P.id), 0, PG.length - 1); S.ids[n] = k; drawMarks();
    X.row([`P${n + 1}`, "бүртгэл", "", PG[k].s, "", k === q.p ? "зөв" : "буруу", "", ""]);
    if (S.ids.every((v, i) => v === G.pts[i].p)) X.step(1);
    X.note(k === q.p ? `P${n + 1} = ${PG[k].n} — зөв` : `P${n + 1}: ${PG[k].s} гэж бүртгэв — буруу. Спектрийн хэлбэр, NIR мужийг дахин шалга`, k !== q.p); dirty = true;
  }
  function xsAct() {
    const n = ptIdx(), q = G.pts[n];
    if (!q.edge) { S.bad++; dirty = true; return X.note(`P${n + 1} бүрэн бүтэн будгийн гадаргуу — эвдэх дээж авахгүй (зөвхөн ◊ гэмтлийн ирмэгээс, Ø ≤ 0.5 мм). Ёс зүйн зөрчил тэмдэглэв`, true); }
    S.samp[n] = 1; S.xs = n; if (!S.lay[n]) S.lay[n] = q.lay.map(() => 0); X.step(2); drawSlide(); dirty = true;
    X.note(`P${n + 1}: бичил дээж (≈ 0.3 мм) → нийлэг давирхайд цутгаж, өнгөлсөн хөндлөн зүсэлт. Давхаргуудыг тоолж, торлолоор зузааныг хэмж`);
  }
  function measAct() {
    if (S.xs < 0) return X.note("Эхлээд гэмтлийн ирмэгээс хөндлөн зүсэлтийн дээж ав", true);
    const n = S.xs, q = G.pts[n], a = Math.min(+P.ra, +P.rb), b = Math.max(+P.ra, +P.rb), I = q.ifs;
    let hit = -1; for (let i = 0; i < I.length - 1; i++) { const tol = Math.max(2.5, 0.1 * (I[i + 1] - I[i])); if (Math.abs(a - I[i]) <= tol && Math.abs(b - I[i + 1]) <= tol) hit = i; }
    if (hit < 0) { X.row([`P${n + 1}`, "давхарга", `${a}–${b} мкм`, "", "", "хил таарсангүй", "", ""]); return X.note("Торлолын шугамууд хоёр зэргэлдээ давхаргын хил дээр биш — шугамыг хил рүү шилжүүл", true); }
    S.lay[n][hit] = b - a; const l = q.lay[hit];
    X.row([`P${n + 1}`, `${hit + 1}-р давхарга`, `${a}–${b} мкм`, l.s, b - a, `жинх. ${l.t}`, "", ""]);
    if (S.lay[n].every((v) => v > 0)) { X.step(3); X.result(`<b>P${n + 1}-ийн стратиграфи (${q.lay.length} давхарга, дээрээс):</b> ` + q.lay.map((x, i) => `${i + 1}) ${esc(x.n)} — ${S.lay[n][i]} мкм`).join("; ") + `. Нийт ${q.ifs[q.ifs.length - 1]} мкм.` + scoreHTML()); }
    X.note(`${hit + 1}-р давхарга (${l.s}): ${b - a} мкм`); dirty = true;
  }
  function udAct() {
    if (P.light !== "irsi" && P.light !== "irig") return X.note("Доод зураг зөвхөн IR рефлектографид (Si эсвэл InGaAs) харагдана", true);
    let n = 0; const pn = [0, 0, 0];
    for (let k = 0; k < NPX; k++) { if (!G.ud[k] || G.out[k] || G.loss[k]) continue; const ok = dR(G.pig[k], P.light) >= 0.06; if (ok) n++; if (G.pent[k] >= 0 && ok) pn[G.pent[k]]++; }
    const f = n / Math.max(1, G.udTot); S.udF = Math.max(S.udF, f); S.udB = P.light;
    pn.forEach((c, i) => { if (c >= 0.6 * G.pentN[i]) S.pent |= 1 << i; }); drawMarks();
    const pN = [0, 1, 2].filter((i) => S.pent & (1 << i)).length;
    X.row(["IR", P.light === "irig" ? "InGaAs" : "Si", "", "доод зураг", +(f * 100).toFixed(1), `пент. ${pN}/3`, "", ""]); if (f >= 0.8) X.step(4);
    X.result(`<b>IR рефлектографи (${P.light === "irig" ? "InGaAs ≈ 1300 нм" : "Si ≈ 900 нм"}):</b> доод зургийн шугамын <b>${nf(f * 100, 0)} %</b> нь ΔR ≥ 0.06 тодролтой. ` +
      `Будаг бүрийн нэвтрэлт T² = e^(−2k): ${[IVER, ILAP, IAZU, IMAL, IOCH].map((p) => `${PG[p].s} ${nf(Math.exp(-2 * kOf(p, P.light)), 2)}`).join(", ")}. ` +
      `Пентименти: ${["гэрэлт хүрээний радиус өөрчлөгдсөн", "уулын байрлал шилжсэн", "будгаар далдлагдсан бэлгэ тэмдэг"].map((s, i) => (S.pent & (1 << i) ? "✓ " : "— ") + s).join("; ")}. ` +
      (P.light === "irsi" ? "Зэсийн хөх, ногоон (азурит, малахит) Si мужид шингээгч тул доорх шугам далд — InGaAs-аар дахин зураглана уу." : "Урт долгионд сарнилт буурч будаг нэвт харагдана; нүүрсний бэх бүх мужид шингээгч.") + scoreHTML());
    dirty = true;
  }
  function uvAct() {
    if (P.light !== "uv") return X.note("Ретуш UV флуоресценцид (365 нм) харанхуй толбо болж ялгарна — гэрлийг UV-д шилжүүл", true);
    let n = 0; G.rets.forEach((q, id) => { const k = q[1] * TW + q[0], v = Math.max(...[-9, 9, -9 * TW, 9 * TW].map((d) => G.vv[k + d] || 0)); if (!S.ret[id] && 0.92 * v * 0.37 >= 0.15) { S.ret[id] = 1; n++; } }); drawMarks();
    const f = S.ret.reduce((a, v) => a + v, 0); if (f >= G.rets.length) X.step(5);
    X.row(["UV", "365 нм", "", "ретуш", f, `/${G.rets.length}`, "", ""]);
    X.note(`${n} шинэ ретуш тэмдэглэв (${f}/${G.rets.length}). Баруун доор лакгүй тэгш өнцөгт — цэвэрлэгээний туршилтын цонх, ретуш биш`); dirty = true;
  }
  function score() { const okId = S.ids.filter((v, i) => v === G.pts[i].p).length, full = S.lay.filter((a, i) => a && a.length && a.every((v) => v > 0) && G.pts[i].edge).length;
    const p = [["будаг таних", okId * 5], ["стратиграфи", Math.min(2, full) * 12.5], ["доод зураг", S.udF >= 0.8 ? 10 : Math.round(S.udF * 8)], ["пентименти", [0, 1, 2].filter((i) => S.pent & (1 << i)).length * 10 / 3], ["ретуш", S.ret.reduce((a, v) => a + v, 0) * 5], ["ёс зүй", S.samp.some((v) => v) && !S.bad ? 10 : 0]];
    return { p, s: Math.round(p.reduce((a, q) => a + q[1], 0)) }; }
  const scoreHTML = () => { const s = score(); return `<br>Оноо: ${s.p.map((q) => `${q[0]} ${Math.round(q[1])}`).join(" · ")} → <b>${s.s}/100</b>`; };
  function setLight() { const w = WT[P.light] || WT.vis; _w[0] = w[0]; _w[1] = w[1]; _w[2] = w[2]; fade = 1; U.uBand.value = P.light === "irig" ? 0.4 : 1;
    uvM.emissiveIntensity = P.light === "uv" ? 2.2 : 0; irM.emissiveIntensity = P.light === "irsi" || P.light === "irig" ? 2 : 0; }
  function drawSlide() { const c = mic.slide.ctx; c.fillStyle = "#f8fafc"; c.fillRect(0, 0, 256, 256); if (S.xs < 0) { mic.slide.refresh(); return; } const q = G.pts[S.xs], tot = q.ifs[q.ifs.length - 1]; let y = 60;
    q.lay.forEach((l) => { const h = Math.max(3, l.t / tot * 130); c.fillStyle = l.c; c.fillRect(70, y, 116, h); y += h; }); mic.slide.refresh(); }
  function drawXS(c, x0, y0, w, h) {
    c.fillStyle = "#0b0b10"; c.fillRect(x0, y0, w, h);
    if (S.xs < 0) { txt(c, "Хөндлөн зүсэлт хийгээгүй", x0 + w / 2, y0 + h / 2 - 16, { f: F(22, 800), c: "#e2e8f0", a: "center" }); txt(c, "◊ — гэмтлийн ирмэгийн цэг", x0 + w / 2, y0 + h / 2 + 18, { f: F(19, 600), c: "#94a3b8", a: "center" }); return; }
    const q = G.pts[S.xs], tot = q.ifs[q.ifs.length - 1], sc = (h - 60) / Math.max(tot + 30, 120), top = y0 + 24, r = rng(S.seed + 51 * S.xs), uv = P.light === "uv";
    c.save(); c.beginPath(); c.rect(x0, y0, w, h); c.clip();
    q.lay.forEach((l, i) => { const ya = top + q.ifs[i] * sc, hh = l.t * sc; c.fillStyle = uv ? l.u : l.c; c.globalAlpha = l.s === "лак" && !uv ? 0.55 : 1; c.fillRect(x0 + 70, ya, w - 90, hh); c.globalAlpha = 1;
      const n = Math.min(160, Math.round(hh * (w - 90) / 90)); for (let s = 0; s < n; s++) { const px = x0 + 70 + r() * (w - 90), py = ya + r() * hh, d = 1 + r() * (l.s === "суурь" ? 2 : 3); c.fillStyle = uv ? "rgba(255,255,255,0.07)" : `rgba(0,0,0,${0.12 + r() * 0.2})`; c.fillRect(px, py, d, d); } });
    const yb = top + tot * sc; c.fillStyle = uv ? "#141022" : "#a8a29e"; c.fillRect(x0 + 70, yb, w - 90, h); c.strokeStyle = uv ? "#2d2440" : "#78716c"; c.lineWidth = 2;
    for (let s = 0; s < 10; s++) { c.beginPath(); c.ellipse(x0 + 90 + s * (w - 110) / 10, yb + 14, 12, 6, 0, 0, TAU); c.stroke(); }
    c.fillStyle = "#e2e8f0"; c.font = F(16, 600); c.textAlign = "right"; c.textBaseline = "middle";
    for (let d = 0; d <= tot + 20; d += tot > 200 ? 50 : 20) { const yy = top + d * sc; c.fillRect(x0 + 52, yy, 12, 2); c.fillText(String(d), x0 + 48, yy); }
    [[+P.ra, "#22d3ee"], [+P.rb, "#f472b6"]].forEach(([d, col]) => { const yy = top + d * sc; c.strokeStyle = col; c.lineWidth = 2; c.setLineDash([10, 6]); c.beginPath(); c.moveTo(x0 + 66, yy); c.lineTo(x0 + w - 10, yy); c.stroke(); c.setLineDash([]); });
    c.restore();
    txt(c, `P${S.xs + 1} · ${uv ? "UV флуоресценц" : "туссан гэрэл"} · мкм`, x0 + 8, y0 + 12, { f: F(16, 700), c: "#cbd5e1", mw: w - 16 });
  }
  function drawBoard() {
    const key = [S.seed, P.light, P.pt, S.xs, +P.ra, +P.rb, S.ids.join(), JSON.stringify(S.lay), S.udF, S.pent, S.ret.join(), S.bad, P.rng, P.vcor].join("|"); if (!drawKey(bd.scr, key)) return;
    bd.scr.set((c, W, H) => {
      c.fillStyle = "#fbfaf7"; c.fillRect(0, 0, W, H);
      txt(c, `Гэрэл: ${LIGHT[P.light] || ""}`, 20, 26, { f: F(22, 800), mw: W - 40 });
      drawXS(c, 16, 50, 520, H - 66);
      const x = 560; txt(c, "Сорьцын цэг · будаг · дээж", x, 70, { f: F(20, 800) });
      G.pts.forEach((q, i) => { const y = 104 + i * 34, id = S.ids[i], m = S.lay[i];
        txt(c, `P${i + 1}${q.edge ? " ◊" : ""}`, x, y, { f: F(19, 800), c: i === ptIdx() ? "#0369a1" : "#0f172a" });
        txt(c, id >= 0 ? `${PG[id].s} ${id === q.p ? "✓" : "✗"}` : "—", x + 80, y, { f: F(18, 700), c: id < 0 ? "#94a3b8" : id === q.p ? "#15803d" : "#b91c1c", mw: 200 });
        txt(c, S.samp[i] ? `зүсэлт: ${m ? m.filter((v) => v > 0).length : 0}/${q.lay.length} давх.` : q.edge ? "дээж авах боломжтой" : "дээж авахгүй", x + 290, y, { f: F(17, 600), c: "#475569", mw: 230 }); });
      const y2 = 330, pN = [0, 1, 2].filter((i) => S.pent & (1 << i)).length;
      txt(c, `IR доод зураг: ${nf(S.udF * 100, 0)} % ${S.udB ? "(" + (S.udB === "irig" ? "InGaAs" : "Si") + ")" : ""} · пентименти ${pN}/3`, x, y2, { f: F(19, 700), mw: W - x - 16 });
      txt(c, `UV ретуш: ${S.ret.reduce((a, v) => a + v, 0)}/${G.rets.length} · ёс зүйн зөрчил: ${S.bad}`, x, y2 + 34, { f: F(19, 700), c: S.bad ? "#b91c1c" : "#0f172a", mw: W - x - 16 });
      if (lastSp) { const mt = lastSp.mt; txt(c, `FORS P${lastSp.n + 1} (${P.rng === "vis" ? "VIS" : "VIS–NIR"}${P.vcor ? ", лак залруулсан" : ""}):`, x, y2 + 80, { f: F(19, 800), mw: W - x - 16 });
        mt.slice(0, 3).forEach((m, i) => txt(c, `${i + 1}. ${PG[m.k].n} — RMS ${nf(m.rms, 3)}`, x + 10, y2 + 114 + i * 30, { f: F(18, 600), c: i ? "#475569" : "#0f172a", mw: W - x - 26 })); }
      const s = score(); txt(c, `Оноо: ${s.s}/100`, W - 20, H - 24, { f: F(22, 800), a: "right", c: "#7c2d12" });
    });
  }
  function status() { return `${LIGHT[P.light] || ""} · P${ptIdx() + 1}${G.pts[ptIdx()].edge ? " ◊" : ""}`; }
  const I = {
    title: "Будгийн шинжилгээ: хөндлөн зүсэлтийн стратиграфи, UV флуоресценц, IR рефлектографи, FORS спектр",
    goal: "Зохиомол уламжлалт будгийн зургийн <b>6 цэгийн будгийг</b> ойлтын спектрээр (FORS) лавлах сантай тулгаж тодорхойл; гэмтлийн ирмэгээс бичил дээж авч <b>давхаргуудыг тоолж, зузааныг хэмж</b> (≥ 2 цэг); " +
      "IR рефлектографиар <b>доод зургийн ≥ 80 %</b> ба 3 пентиментийг, UV флуоресценцоор хуучин лакан дээрх <b>ретушийг</b> илрүүл. Эвдэх дээжийг зөвхөн шаардлагатай, гэмтэлтэй хэсгээс ав.",
    kit: ["FORS спектрометр (400–1000 нм, шилэн кабель, 45°/0° зонд), Spectralon цагаан стандарт", "UV-A чийдэн 365 нм, UV/IR хаах шүүлтүүртэй камер", "IR рефлектографийн камер: Si CCD ба InGaAs", "Скальпель, бичил дээжийн хайрцаг, нийлэг давирхай (цутгах), өнгөлгөөний цаас", "Туссан гэрлийн микроскоп 200–500×, окулярын микрометр", "Нитрил бээлий, UV хамгаалах нүдний шил"],
    theory: "<p><b>Давхаргын бүтэц:</b> дэвсгэр (даавуу) → шавар-цавуун суурь (каолин/шохой + арьсны цавуу) → доод зураг (нүүрс) → будгийн давхарга(ууд) → хамгаалах лак/давирхай → (хожмын ретуш). " +
      "Хөндлөн зүсэлтийг гэмтлийн ирмэгээс ≤ 0.5 мм дээжээр хийж, давхарга бүрийн зузааныг окулярын микрометрээр хэмжинэ; UV-д байгалийн давирхай ногоовтор-шар флуоресценц өгдөг тул лакийн давхарга ялгарна.</p>" +
      "<p><b>UV флуоресценц:</b> хөгширсөн байгалийн лак 365 нм-т флуоресценцлэнэ; лакийг цэвэрлэсний дараа түрхсэн ретуш, будаг UV-ийг шингээж <b>харанхуй толбо</b> болно. Эрдэс будаг өөрөө бараг флуоресценцгүй.</p>" +
      "<p><b>IR рефлектографи:</b> будгийн давхаргын IR нэвтрэлт T ≈ e^(−k) (k ∝ шингээлт + сарнилт, урт долгионд сарнилт буурна), цагаан суурьнаас ойсон гэрэл давхаргыг хоёр удаа дамждаг: R = R_п(1 − T²) + R_с·T². " +
      "Нүүрсний доод зураг суурийн ойлтыг 0.85 → 0.08 болгож ΔR = 0.77·T² тодрол өгнө (энд босго 0.06). Зэсийн будаг (азурит, малахит) 900 нм орчимд шингээгч — <b>InGaAs</b> (1000–1700 нм) мужид илүү нэвт; нүүрс бүх мужид шингээгч.</p>" +
      "<p><b>FORS:</b> холимгийг Кубелка–Мункаар: K/S = (1 − R)²/(2R) жингээр нэмэгдэнэ, R = 1 + K/S − √((K/S)² + 2K/S). Шарласан лак цэнхэр мужийг шингээнэ: R_ажиг = R·T_л(λ)². " +
      "Хэлбэрийн тулгалт: R/R_max-ийн RMS зөрүү. Лазурит NIR-д (> 720 нм) огцом өсдөг, азурит бага хэвээр — 400–700 нм-д хоёулаа хөх оргилтой тул <b>NIR хэрэгтэй</b>. Шунх 600 нм-ийн S-муруй, гематит/гётит 860–920 нм-ийн Fe³⁺ шингээлттэй. " +
      "Муруйнууд ба k, босго — сургалтын утга (хэвлэгдсэн FORS лавлах сангийн ерөнхий хэлбэр); бодит ажилд XRF, Раман, FTIR-ээр давхар баталгаажуулна.</p>",
    safety: "UV-A чийдэнтэй ажиллахад UV хаах нүдний шил, бээлий; зургийг UV-д хамгийн бага хугацаагаар (нэг зураглалд хэдэн секунд) гэрэлтүүл. IR камерын гэрлийн эх үүсвэр (галоген) халдаг — зурагнаас ≥ 1 м зайтай, нийт гэрлийн тунг бүртгэ. " +
      "Бичил дээжийг зөвхөн консерваторын зөвшөөрлөөр, хуучин гэмтэл/хагарлын ирмэгээс, скальпелиар, томруулагчийн дор ав; дээж бүрийн байршлыг зураг дээр баримтжуул. Нийлэг давирхайг татах шүүгээнд цутга.",
    steps: ["Цэг сонгож «Спектр авах» (FORS) — хамгийн бага RMS", "Будгийг сонгож «Будгийг бүртгэх» (6 цэг)", "◊ цэгээс «Хөндлөн зүсэлт»", "Торлолын 2 шугамыг давхаргын хил дээр тавьж «Давхарга хэмжих»", "IR (Si/InGaAs)-д «Доод зураг илрүүлэх» — ≥ 80 %", "UV-д «Ретуш тэмдэглэх»"],
    params: [
      { k: "light", n: "Гэрэл / зураглал", opts: LK.map((k) => [k, LIGHT[k]]), v: "vis" },
      { k: "pt", n: "Сорьцын цэг", opts: [1, 2, 3, 4, 5, 6].map((i) => [String(i), "P" + i]), v: "1" },
      { k: "rng", n: "Спектрийн муж", opts: [["vis", "400–700 нм (VIS)"], ["nir", "400–1000 нм (VIS–NIR)"]], v: "nir" },
      { k: "vcor", n: "Лакийн шингээлтийг залруулах", bool: true, v: false },
      { k: "id", n: "Будаг (бүртгэх)", opts: PG.map((p) => [p.k, p.s]), v: "ver" },
      { k: "ra", n: "Торлол 1 (гадаргаас)", u: "мкм", min: 0, max: 360, step: 1, v: 0 },
      { k: "rb", n: "Торлол 2 (гадаргаас)", u: "мкм", min: 0, max: 360, step: 1, v: 20 },
    ],
    actions: [{ k: "spec", n: "Спектр авах (FORS)", pri: true, icon: "eye" }, { k: "reg", n: "Будгийг бүртгэх", icon: "plus" }, { k: "xs", n: "Хөндлөн зүсэлт", icon: "rec" }, { k: "meas", n: "Давхарга хэмжих", icon: "rec" },
      { k: "ud", n: "Доод зураг илрүүлэх", icon: "eye" }, { k: "uvr", n: "Ретуш тэмдэглэх", icon: "drop" }, { k: "new", n: "Шинэ зураг", icon: "shuffle" }],
    chart: { x: "Долгионы урт λ, нм", y: "Ойлт R (хэлбэр)", xr: [400, 1000], yr: [0, 1], series: [{ n: "Дээж", c: "#0f172a" }, { n: "1-р тохирол", c: "#dc2626" }, { n: "2-р тохирол", c: "#2563eb" }] },
    cols: ["Цэг", "Муж / үйлдэл", "Лак залр.", "1-р", "RMS₁", "2-р", "RMS₂", "RMS₂/RMS₁"],
    view: { pos: [0.4, 4.6, 11.2], target: [-0.8, 2.3, -0.6] },
    reset() { const sd0 = S?.seed || 7311; S = fresh(sd0); gen(); lastSp = null; prb = null; specN = 0; probe.position.set(EZ[0] + 2.0, 1.4, EZ[2] + 0.9); setLight(); _w.forEach((v, i) => U.uW.value.setComponent(i, v)); fade = 0; drawSlide(); X.plotClear(); X.result(null); dirty = true; drawBoard(); setL(lbl, status()); },
    onParam(k) {
      if (k === "light") setLight();
      if (k === "pt") drawMarks();
      dirty = true;
    },
    onAction(k) {
      if (k === "spec") specAct(); else if (k === "reg") regAct(); else if (k === "xs") xsAct(); else if (k === "meas") measAct(); else if (k === "ud") udAct(); else if (k === "uvr") uvAct();
      else if (k === "new") { S = fresh(nextSeed(S.seed)); gen(); lastSp = null; specN = 0; drawSlide(); X.plotClear(); X.result(null); X.note("Шинэ зохиомол зураг (үр " + S.seed + ")"); }
      dirty = true;
    },
    tick(dt) {
      dt = Math.min(dt, 0.05);
      if (fade > 0) { fade = Math.max(0, fade - dt * 3); const a = 1 - Math.exp(-dt * 10); for (let i = 0; i < 3; i++) U.uW.value.setComponent(i, lerp(U.uW.value.getComponent(i), _w[i], fade > 0 ? a : 1)); }
      if (prb) { prb.t = Math.min(1, prb.t + dt * 1.6); const e = prb.t * prb.t * (3 - 2 * prb.t); probe.position.lerpVectors(prb.from, prb.to, e); if (prb.t >= 1) prb = null; }
      const p0 = probe.position, d0 = fors.g.position; for (let i = 0; i < 16; i++) { const t = i / 15; fbP[i * 3] = lerp(d0.x, p0.x, t); fbP[i * 3 + 1] = lerp(d0.y + 0.5, p0.y, t) - Math.sin(t * Math.PI) * 0.5; fbP[i * 3 + 2] = lerp(d0.z, p0.z + 0.5, t); }
      fbG.attributes.position.needsUpdate = true;
      if (gT(dt) && dirty) { dirty = false; drawBoard(); setL(lbl, status()); }
    },
    read() {
      const q = G.pts[ptIdx()], v = G.vv[q.j * TW + q.i];
      return [["Гэрэл", (LIGHT[P.light] || "").split(" (")[0]], ["Цэг", `P${ptIdx() + 1}${q.edge ? " (гэмтлийн ирмэг)" : ""}`], ["Лакийн зузаан (харьц.)", nf(v, 2)], ["Торлолын зай", Math.abs(+P.rb - +P.ra), "мкм"],
        ["IR доод зураг", nf(S.udF * 100, 0), "%"], ["Бүртгэсэн будаг", `${S.ids.filter((x) => x >= 0).length}/6`]];
    },
    busy: () => !!prb || fade > 0.02,
    snap: () => ({ seed: S.seed, ids: S.ids.slice(), samp: S.samp.slice(), lay: S.lay.map((a) => (a ? a.slice(0, 8) : null)), xs: S.xs, udF: S.udF, udB: S.udB, pent: S.pent, ret: S.ret.slice(), bad: S.bad, spec: S.spec }),
    load(o0) {
      // зөвхөн pigment-ийн snap()-ийн түлхүүрүүд (Object.hasOwn — прототипийн «constructor» г.м. орохгүй); утга бүрийг шүүнэ
      if (!o0 || typeof o0 !== "object") return; const o = {}; for (const k of SNAPK) if (Object.hasOwn(o0, k)) o[k] = o0[k];
      const xs0 = S.xs, lay0 = S.xs >= 0 ? JSON.stringify(S.lay[S.xs]) : "", seed = Object.hasOwn(o, "seed") ? seedOf(o.seed) : S.seed, sch = seed !== S.seed;
      if (sch) { S = fresh(seed); gen(); lastSp = null; prb = null; }
      S.ids = arrOf(o.ids, 6, (v) => clamp(Math.round(fin(+v, -1)), -1, PG.length - 1)); while (S.ids.length < 6) S.ids.push(-1);
      S.samp = arrOf(o.samp, 6, (v) => (v ? 1 : 0)); while (S.samp.length < 6) S.samp.push(0);
      const la = Array.isArray(o.lay) ? o.lay.slice(0, 6) : []; S.lay = G.pts.map((q, i) => (Array.isArray(la[i]) ? q.lay.map((_, j) => Math.round(num(la[i][j], 0, 400, 0))) : null));
      S.xs = clamp(Math.round(fin(+o.xs, -1)), -1, 5); if (S.xs >= 0 && !G.pts[S.xs].edge) S.xs = -1;
      S.udF = num(o.udF, 0, 1, 0); S.udB = pick(o.udB, ["irsi", "irig", ""], ""); S.pent = clamp(Math.round(fin(+o.pent, 0)), 0, 7);
      S.ret = arrOf(o.ret, 3, (v) => (v ? 1 : 0)); while (S.ret.length < 3) S.ret.push(0); S.bad = clamp(Math.round(fin(+o.bad, 0)), 0, 99); S.spec = clamp(Math.round(fin(+o.spec, 0)), 0, 1e6); specN = S.spec;
      // гэрэл (P.light) нь параметрээр onParam-аар ирнэ — энд fade/busy-г дахин эхлүүлэхгүй; зүсэлтийн дүрсийг өөрчлөгдсөн үед л
      drawMarks(); if (sch || S.xs !== xs0 || (S.xs >= 0 && JSON.stringify(S.lay[S.xs]) !== lay0)) drawSlide(); dirty = true;
    },
    dispose() { if (texA) texA.dispose(); if (texB) texB.dispose(); paintM.dispose(); fbG.dispose(); mk.dispose(); rk.dispose(); },
  };
  S = fresh(7311); return I;
};

/* ======================= clim — үзмэрийн шүүгээний бичил уур амьсгал ======================= */
// Магнус (WMO/Sonntag): e_s = 6.112·exp(17.62·T/(243.12 + T)) гПа; ханасан нягт c = 216.7·e_s/(T + 273.15) г/м³
const esat = (t) => 6.112 * Math.exp(17.62 * t / (243.12 + t)), csat = (t) => 216.7 * esat(t) / (t + 273.15);
const dewPt = (t, rh) => { const g = Math.log(clamp(rh, 0.5, 100) / 100) + 17.62 * t / (243.12 + t); return 243.12 * g / (17.62 - g); };
// модны тэнцвэрт чийг — Hailwood–Horrobin (Wood Handbook 2010, SI коэффициент; T °C), h = RH/100 → MC %
function emcW(rh, t) {
  const h = clamp(rh, 1, 98) / 100, W = 349 + 1.29 * t + 0.0135 * t * t, K = 0.805 + 0.000736 * t - 0.00000273 * t * t, K1 = 6.27 - 0.00938 * t - 0.000303 * t * t, K2 = 1.91 + 0.0407 * t - 0.000293 * t * t, Kh = K * h;
  return 1800 / W * (Kh / (1 - Kh) + (K1 * Kh + 2 * K1 * K2 * Kh * Kh) / (1 + K1 * Kh + K1 * K2 * Kh * Kh));
}
M.clim = (X) => {
  const P = X.p, NH = 8760, DT = 0.25, LW = LOW();
  const SC = { win: { n: "Өвөл (30 хоног, халаалттай)", d0: 15, len: 720 }, spr: { n: "Хавар (30 хоног)", d0: 105, len: 720 }, sum: { n: "Зун (30 хоног)", d0: 196, len: 720 }, year: { n: "Бүтэн жил (365 хоног)", d0: 1, len: NH } };
  // объект: α — тангенциал хэмжээний коэфф. (1/%MC), εкр — будаг/суурийн хагарлын суналт, CIE 157 гэрлийн анги (сургалтын утга)
  const OBJ = {
    wood: { n: "Будагтай модон баримал (дунд мэдрэг)", s: "модон баримал", m: 6, ts: 18, tc: 480, a: 0.003, ec: 0.0025, lx: 50, dose: 150000, cls: "дунд (BW 4–6)" },
    silk: { n: "Торгон хатгамал (өндөр мэдрэг)", s: "торгон хатгамал", m: 0.5, ts: 6, tc: 48, a: 0.0012, ec: 0.004, lx: 50, dose: 15000, cls: "өндөр (BW 1–3)" },
    lthr: { n: "Арьсан эмээл, хэрэглэл (дунд мэдрэг)", s: "арьсан эдлэл", m: 2.5, ts: 12, tc: 144, a: 0.0018, ec: 0.003, lx: 50, dose: 150000, cls: "дунд (BW 4–6)" },
  };
  const HG = { rd: 1.0, art: 4.5 };   // г/(кг·%RH) — RH 40–60 %-д (сургалтын)
  const sc = () => SC[P.scen] || SC.win, ob = () => OBJ[P.obj] || OBJ.wood;
  const POS = { center: [-1.2, 0.6], ext: [-1.2, -1.2], win: [-4.6, -1.2] };
  // ---- 3D: танхимын хана + цонх, шүүгээ (суурь, шилэн бүрхүүл), үзмэр, силикагелийн тавиур, логгер, гэрэл, RH заагч, самбар ----
  const wall = X.box(9, 5.6, 0.2, "#e7e0d4", { r: 0.95 }); X.add(wall, -2.2, 0, -2.6); X.tag(wall, "Танхимын гадна хана (өвөл хүйтэн) — шүүгээг хананаас ≥ 30 см зайтай, агаар эргэлдэхээр тавина");
  const winF = X.box(2.4, 2.6, 0.24, "#57534e", { r: 0.6 }); X.add(winF, -4.6, 1.6, -2.6);
  const skyM = basic(X, "#93c5fd"), sky = new T.Mesh(new T.PlaneGeometry(2.1, 2.3), skyM); X.add(sky, -4.6, 2.9, -2.47);
  X.tag(sky, "Цонх: нарны шууд туяа шүүгээг халааж, шөнө хүйтэн шил ойрын агаарыг хөргөнө");
  const caseG = new T.Group(); X.g.add(caseG);
  const plinth = X.box(2.2, 1.5, 1.6, "#d6cfc2", { r: 0.8 }); caseG.add(plinth);
  const deck = X.box(2.24, 0.08, 1.64, "#57534e", { r: 0.5 }); deck.position.y = 1.5; caseG.add(deck);
  const hoodM = own(X, "#e0f2fe", { op: 0.16, r: 0.05 }), hood = new T.Mesh(new T.BoxGeometry(2.1, 2.3, 1.5), hoodM); hood.position.y = 1.58 + 1.15; caseG.add(hood);
  const edM = X.mat("#334155", { m: 0.6, r: 0.4 }); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => { const e = new T.Mesh(new T.BoxGeometry(0.04, 2.3, 0.04), edM); e.position.set(sx * 1.05, 2.73, sz * 0.75); caseG.add(e); });
  X.tag(hood, "Шилэн бүрхүүл (ламинат шил, битүүмжлэх жийргэвч): агаар солилцоо N, 1/хоног");
  const gelM = own(X, "#f59e0b", { r: 0.9 }), gel = X.box(1.7, 0.12, 0.05, gelM); gel.position.set(0, 1.0, 0.81); caseG.add(gel);
  const slot = X.box(1.8, 0.24, 0.02, "#44403c", { r: 0.8 }); slot.position.set(0, 0.94, 0.8); caseG.add(slot);
  X.tag(gel, "Силикагелийн тавиур (суурийн доод хэсэгт, сүвэрхэг хавтангаар бүрхүүлтэй холбоотой): өнгө нь гелийн RH-ийг заана");
  const objG = { wood: new T.Group(), silk: new T.Group(), lthr: new T.Group() }; Object.values(objG).forEach((g) => { g.position.y = 1.58; caseG.add(g); });
  { const g = objG.wood, wm = X.mat("#8a5a34", { r: 0.75 }), pm = X.mat("#9b2c2c", { r: 0.6 }); g.add(X.cyl(0.42, 0.48, 0.18, wm)); const b = X.lathe([[0.36, 0], [0.4, 0.25], [0.3, 0.7], [0.24, 1.05], [0.12, 1.15], [0.001, 1.18]], pm); b.position.y = 0.18; g.add(b);
    const hd = X.sphere(0.17, wm, { seg: 16 }); hd.position.y = 1.5; g.add(hd); const hl = X.cyl(0.3, 0.3, 0.03, X.mat("#ca8a04", { m: 0.4 })); hl.rotation.x = Math.PI / 2; hl.position.set(0, 1.52, -0.12); g.add(hl); X.tag(b, "Будагтай модон баримал (зохиомол): мод + шавар-цавуун суурь + будаг"); }
  { const g = objG.silk, [cv, c] = canvas(256, 320); c.fillStyle = "#7f1d1d"; c.fillRect(0, 0, 256, 320); c.strokeStyle = "#fcd34d"; c.lineWidth = 6; c.strokeRect(14, 14, 228, 292);
    for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(128, 160, 20 + i * 18, 0, TAU); c.strokeStyle = ["#fde68a", "#60a5fa", "#34d399", "#f9a8d4", "#fde68a", "#93c5fd"][i]; c.lineWidth = 5; c.stroke(); }
    const pl = new T.Mesh(new T.PlaneGeometry(1.2, 1.5), own(X, "#ffffff", { r: 0.9, map: ctex(cv) })); pl.position.set(0, 0.95, 0); pl.rotation.x = -0.12; g.add(pl); const st = X.box(1.3, 0.12, 0.5, "#57534e"); g.add(st); X.tag(pl, "Торгон хатгамал (зохиомол хээ), налуу тавиур дээр"); }
  { const g = objG.lthr, lm = X.mat("#7c4a24", { r: 0.7 }); const sd = X.lathe([[0.001, 0], [0.5, 0.05], [0.55, 0.3], [0.35, 0.42], [0.001, 0.45]], lm, { seg: 24 }); sd.scale.set(1.3, 1, 0.8); sd.position.y = 0.3; g.add(sd);
    g.add(X.box(0.9, 0.3, 0.6, "#57534e")); X.tag(sd, "Арьсан эмээл (зохиомол): арьс, мод, төмөр"); }
  const lg = X.rbox(0.36, 0.22, 0.12, 0.03, "#f8fafc", { r: 0.4 }); lg.position.set(0.72, 1.6, 0.5); caseG.add(lg);
  const lgS = X.screen(0.3, 0.14, { px: 200, bg: "#052e16", fg: "#86efac" }); lgS.mesh.position.set(0.72, 1.71, 0.565); caseG.add(lgS.mesh); X.tag(lg, "Мэдээллийн логгер (RH ±2 %, T ±0.2 °C, 15 мин тутам)");
  const ringM = new T.MeshBasicMaterial({ color: X.col("#16a34a"), toneMapped: false }), ring = new T.Mesh(new T.TorusGeometry(1.3, 0.035, 8, 64), ringM); ring.rotation.x = Math.PI / 2; ring.scale.set(1, 0.8, 1); ring.position.y = 1.56; caseG.add(ring);
  const ledM = own(X, "#fef9c3", { e: "#fef08a", ei: 0 }), led = X.box(1.6, 0.05, 0.08, ledM); led.position.set(0, 3.82, 0.5); caseG.add(led);
  const lamp = X.cyl(0.14, 0.18, 0.4, "#1f2937", { m: 0.5 }); X.g.add(lamp); const trk = X.box(3, 0.08, 0.12, "#334155", { m: 0.6 }); X.g.add(trk);
  const coneM = basic(X, "#fde68a", { op: 0.0, add: true }), cone = new T.Mesh(new T.ConeGeometry(1.0, 3.2, 24, 1, true), coneM); X.g.add(cone);
  X.tag(lamp, "Трекийн LED прожектор (UV < 10 мкВт/лм, Ra ≥ 90): үзмэр дээрх гэрэлтэлт E, лк");
  const NPt = LW ? 60 : 140, ptG = new T.BufferGeometry(), ptP = new Float32Array(NPt * 3), ptPh = new Float32Array(NPt);
  for (let i = 0; i < NPt; i++) { ptPh[i] = (i * 0.618) % 1; } ptG.setAttribute("position", new T.BufferAttribute(ptP, 3));
  const ptM = new T.PointsMaterial({ color: X.col("#38bdf8"), size: 0.07, transparent: true, opacity: 0.8, depthWrite: false }), pts = new T.Points(ptG, ptM); pts.frustumCulled = false; caseG.add(pts);
  const bd = board(X, 5.6, 3.3, { px: 1100, y: 0.95 }); X.add(bd.g, 4.6, 0, -1.6, -0.3); X.tag(bd.g, "Логгерын самбар: T, шүүдэр цэг, модны чийг, хүчдэл, эрсдэл");
  const lbl = X.label("", [-1.2, 5.2, 0.6], { cls: "big" });
  const cDry = X.col("#dc2626"), cOk = X.col("#16a34a"), cWet = X.col("#2563eb"), gDry = X.col("#f59e0b"), gWet = X.col("#166534"), skN = X.col("#0f172a"), skD = X.col("#bae6fd");

  /* ---- танхимын уур амьсгал (сургалтын эх газрын хуурай уур амьсгалын загвар) ---- */
  const R = { T: 20, RH: 40, Tout: 0, AH: 7 };
  function room(t) {
    const doy = sc().d0 + t / 24, hod = t % 24, sea = Math.sin(TAU * (doy - 105) / 365), Tm = -2 + 20 * sea, To = Tm + 6 * Math.sin(TAU * (hod - 9) / 24), RHo = 66 + 6 * sea;
    const open = hod >= 10 && hod < 18 ? 1 : 0, ahO = csat(Tm) * RHo / 100 + 0.3 + 1.2 * open;
    const Tr = Tm < 12 ? 20 + 0.8 * Math.sin(TAU * (hod - 14) / 24) : 20 + 0.45 * (Tm - 12) + 1.5 * Math.sin(TAU * (hod - 15) / 24);
    let rh = 100 * ahO / csat(Tr) + +P.amp * Math.sin(TAU * (hod - 15) / 24);
    if (P.hvac === "hum") rh = Math.max(rh, 37 + 0.5 * +P.amp * Math.sin(TAU * (hod - 15) / 24)); else if (P.hvac === "ac") rh = 45 + clamp(rh - 45, -4, 4) + 0.2 * +P.amp * Math.sin(TAU * (hod - 15) / 24);
    R.T = Tr; R.RH = clamp(rh, 5, 95); R.Tout = To; R.AH = R.RH * csat(Tr) / 100;
  }
  /* ---- шүүгээний загвар (DT = 0.25 ц): T — 2 ц хоцрогдол; агаар ↔ танхим — яг экспоненц; агаар ↔ мод — тодорхой; агаар ↔ гель — далд Эйлер ---- */
  const D = { rhR: new Float32Array(NH + 1), rhC: new Float32Array(NH + 1), tC: new Float32Array(NH + 1), td: new Float32Array(NH + 1), ts: new Float32Array(NH + 1), eps: new Float32Array(NH + 1), mc: new Float32Array(NH + 1), gl: new Float32Array(NH + 1) };
  const Z = {};
  function zero() {
    Object.assign(Z, { t: 0, n: 0, tC: 20, ah: 7, g: 50, mcS: 9, mcC: 9, mould: 0, dose: 0, minM: 99, condH: 0, h65: 0, h70: 0, epsM: 0, lit: 0, door: 0, rhC: 50, tS: 20, td: 5, lx: 0 });
    room(0); Z.tC = R.T; const gk = +P.gel > 0, rh0 = gk ? +P.g0 : R.RH; Z.ah = rh0 * csat(Z.tC) / 100; Z.g = +P.g0; Z.rhC = rh0; Z.mcS = Z.mcC = emcW(50, 20); Z.tS = Z.tC; Z.td = dewPt(Z.tC, rh0); rec(0);
  }
  function rec(i) { D.rhR[i] = R.RH; D.rhC[i] = Z.rhC; D.tC[i] = Z.tC; D.td[i] = Z.td; D.ts[i] = Z.tS; D.mc[i] = Z.mcS; D.gl[i] = Z.g; D.eps[i] = ob().a * (Z.mcS - Z.mcC); Z.n = i; }
  function inDoor(t) { const a = S.doors; for (let i = 0; i < a.length; i++) if (t >= a[i] && t < a[i] + 1) return true; return false; }
  function step() {
    const o = ob(), t = Z.t, hod = t % 24, day = Math.floor(t / 24), V = +P.V; room(t);
    const lit = day % 7 !== 6 && hod >= 10 && hod < 10 + +P.hrs ? 1 : 0, dT = R.T - R.Tout;
    let tgt = R.T; if (P.loc === "ext") tgt -= 0.03 * Math.max(0, dT); else if (P.loc === "win") tgt += hod >= 8 && hod < 18 ? 4.5 * Math.sin(Math.PI * (hod - 8) / 10) : 0;
    if (P.lamp === "in" && lit) tgt += 0.5 + 0.006 * +P.lux;
    Z.tC += (tgt - Z.tC) * (1 - Math.exp(-DT / 2));
    const cs = csat(Z.tC), Ca = V * cs / 100, door = inDoor(t), Nh = +P.N / 24 * (door ? 80 : 1);
    Z.ah = R.AH + (Z.ah - R.AH) * Math.exp(-Nh * DT);
    // мод: гадаргуу (25 %) ↔ агаар, цөм (75 %) ↔ гадаргуу
    let a = 100 * Z.ah / cs; const ms = o.m * 0.25, dm = (emcW(a, Z.tC) - Z.mcS) * (1 - Math.exp(-DT / o.ts)); Z.mcS += dm; Z.ah -= ms * 10 * dm / V;
    const dc = (Z.mcS - Z.mcC) * (1 - Math.exp(-DT / o.tc)); Z.mcC += dc; Z.mcS -= dc * 3;
    // силикагель (τ = 4 ц): Ca(a' − a*) = Δt·k(g' − a'), Cg(g' − g) = Δt·k(a' − g')
    const Cg = +P.gel * V * (HG[P.gtype] || 1); a = 100 * Z.ah / cs;
    if (Cg > 0) { const k = Cg / 4, Q = Ca * a + Cg * Z.g, Dd = (Z.g - a) / (1 + DT * k * (1 / Ca + 1 / Cg)); a = (Q - Cg * Dd) / (Ca + Cg); Z.g = a + Dd; }
    if (a > 100) { a = 100; Z.condH += DT; } a = Math.max(0.5, a); Z.ah = a * cs / 100; Z.rhC = a;
    // гадаргуу: гадна хана/цонхны дэргэд арын шил хүйтэн
    Z.tS = Z.tC - (P.loc === "ext" ? 0.25 : P.loc === "win" ? 0.2 : 0.02) * Math.max(0, dT); Z.td = dewPt(Z.tC, a);
    const m = Z.tS - Z.td; if (m < Z.minM) Z.minM = m; if (m <= 0) Z.condH += DT;
    // хөгц: RH_кр(T) = 70 % (T ≥ 20), хүйтэнд өндөр; соёолох хугацаа 10·e^(−(RH − RH_кр)/5) хоног (сургалтын)
    const rc = Z.tC >= 20 ? 70 : 70 + (20 - Z.tC) * 0.6;
    if (a >= rc && Z.tC > 2) Z.mould += DT / 24 / (10 * Math.exp(-(a - rc) / 5)); else Z.mould = Math.max(0, Z.mould - DT / 24 / 60);
    if (a >= 65) Z.h65 += DT; if (a >= 70) Z.h70 += DT;
    const e = Math.abs(o.a * (Z.mcS - Z.mcC)); if (e > Z.epsM) Z.epsM = e;
    Z.lit = lit; Z.lx = lit ? +P.lux : 0; Z.dose += Z.lx * DT; Z.door = door ? 1 : 0;
    Z.t += DT; const hi = Math.floor(Z.t + 1e-6); if (hi > Z.n && hi <= NH) rec(hi);
  }
  // h цаг хүртэл (дээд тал нь maxH цаг) гүйлгэнэ
  function advance(h, maxH) { const end = Math.min(h, sc().len, Z.t + maxH); let k = 0; while (Z.t < end - 1e-9 && k < 40000) { step(); k++; } }
  /* ---- дүгнэлт: Томсон, EN 15757 (30 хоногийн төвлөрсөн гулсах дундаж, P7/P93), CIE 157 ---- */
  const fl = new Float32Array(NH + 1), ma = new Float32Array(NH + 1), pre = new Float64Array(NH + 2);
  function analyze() {
    const n = Z.n + 1; if (n < 48) return null; pre[0] = 0; for (let i = 0; i < n; i++) pre[i + 1] = pre[i] + D.rhC[i];
    let mn = 1e9, mx = -1e9, lo30 = 0, hi75 = 0, inR = 0;
    for (let i = 0; i < n; i++) { const a = Math.max(0, i - 360), b = Math.min(n, i + 361); ma[i] = (pre[b] - pre[a]) / (b - a); fl[i] = D.rhC[i] - ma[i]; mn = Math.min(mn, ma[i]); mx = Math.max(mx, ma[i]); if (D.rhC[i] < 30) lo30++; if (D.rhC[i] > 75) hi75++; if (D.rhC[i] >= 35 && D.rhC[i] <= 65) inR++; }
    const p7 = quant(fl, n, 0.07), p93 = quant(fl, n, 0.93);
    for (let i = 0; i < n; i++) pre[i + 1] = pre[i] + D.rhR[i];
    for (let i = 0; i < n; i++) { const a = Math.max(0, i - 360), b = Math.min(n, i + 361); fl[i] = D.rhR[i] - (pre[b] - pre[a]) / (b - a); }
    const r7 = quant(fl, n, 0.07), r93 = quant(fl, n, 0.93);
    const days = Z.t / 24, o = ob(), doseY = days > 0 ? Z.dose / days * 365 : 0, Hh = HG[P.gtype] || 1, th = +P.gel > 0 ? 4 * +P.gel * Hh / +P.N : 0.693 / +P.N;
    return { p7, p93, r7, r93, mn, mx, lo30, hi75, doseY, th, days, inR: inR / n, okR: inR / n >= 0.95, okB: p93 - p7 <= 10, okC: Z.condH <= 0 && Z.minM > 0, okM: Z.mould < 1 && Z.h70 <= 0, okE: Z.epsM < o.ec, okL: doseY <= o.dose && +P.lux <= Math.max(o.lx, 50) * 1.0001 };
  }
  function score(A) { const p = [["хэлбэлзэл ±5 %", A && A.okB ? 20 : 0], ["RH 35–65 %", A && A.okR ? 10 : 0], ["конденсацгүй", A && A.okC ? 15 : 0], ["хөгцгүй", A && A.okM ? 15 : 0], ["модны хүчдэл", A && A.okE ? 20 : 0], ["гэрлийн тун", A && A.okL ? 20 : 0]]; return { p, s: p.reduce((a, q) => a + q[1], 0) }; }
  const scoreHTML = (A) => { const s = score(A); return `<br>Оноо: ${s.p.map((q) => `${q[0]} ${q[1]}`).join(" · ")} → <b>${s.s}/100</b>`; };
  function report(final) {
    const A = analyze(); if (!A) return X.note("Хангалттай өгөгдөл алга — эхлээд гүйлгэ (≥ 2 хоног)", true);
    const o = ob(), sN = sc();
    X.row([sN.n.split(" (")[0], +P.N, +P.gel, +A.th.toFixed(A.th < 10 ? 2 : 0), +(A.r93 - A.r7).toFixed(1), +(A.p93 - A.p7).toFixed(1), `${nf(A.mn, 0)}–${nf(A.mx, 0)}`, +Z.minM.toFixed(1), +Z.h70.toFixed(0), +Z.mould.toFixed(2), +(Z.epsM * 1000).toFixed(2), +(A.doseY / 1000).toFixed(0)]);
    // алхмууд: 1 — гүйлт дууссан; 2 — дууссаны дараа «Дүгнэлт» (EN 15757, t½); 3 — конденсац, хөгц, модны хүчдэл босгод; 4 — гэрлийн тун
    if (final) X.step(1); else if (S.done) X.step(2);
    if (final || S.done) { if (A.okC && A.okM && A.okE) X.step(3); if (A.okL) X.step(4); }
    X.result(`<b>${esc(sN.n)}, ${nf(A.days, 0)} хоног · ${esc(o.s)}:</b> Томсон t½ = 4·M·H/N = ${+P.gel > 0 ? `4·${+P.gel}·${HG[P.gtype]}/${+P.N}` : "(гельгүй, зөвхөн агаар)"} ≈ <b>${nf(A.th, A.th < 10 ? 2 : 0)} хоног</b>. ` +
      `Богино хугацааны хэлбэлзэл (EN 15757: RH − 30 хоногийн гулсах дундаж, P7…P93): танхим ${nf(A.r7, 1)}…+${nf(A.r93, 1)} %, <b>шүүгээ ${nf(A.p7, 1)}…+${nf(A.p93, 1)} %</b> ${A.okB ? "(≤ ±5 % — будагтай модонд аюулгүй)" : "(&gt; ±5 % — буферийг нэмэгдүүл эсвэл N-ийг багасга)"}; улирлын дундаж ${nf(A.mn, 0)}–${nf(A.mx, 0)} %, 35–65 %-д ${nf(A.inR * 100, 0)} % цаг${A.lo30 ? ` (RH &lt; 30 %: ${A.lo30} ц — хэт хуурай)` : ""}. ` +
      `Шүүдэр цэгийн хамгийн бага нөөц T_гадаргуу − T_d = <b>${nf(Z.minM, 1)} °C</b>${Z.condH > 0 ? ` — <b>конденсац ${nf(Z.condH, 0)} цаг</b>` : ""}. Хөгцийн индекс ${nf(Z.mould, 2)} (RH ≥ 70 %: ${nf(Z.h70, 0)} ц, ≥ 65 %: ${nf(Z.h65, 0)} ц). ` +
      `Үзмэр сан хөмрөгт 50 %-д дассан; гадаргуу–цөмийн суналт |ε|max = α·ΔMC = <b>${nf(Z.epsM * 1000, 2)}·10⁻³</b> (будаг/суурийн хагарлын босго ${o.ec * 1000}·10⁻³). ` +
      `Гэрэл: ${+P.lux} лк × ${+P.hrs} ц × 6 өдөр/долоо хоног → жилд <b>${nf(A.doseY / 1000, 0)} мян. лк·ц</b>; CIE 157 «${o.cls}»: ≤ ${o.lx} лк, ≤ ${o.dose / 1000} мян. лк·ц/жил${A.doseY > o.dose ? ` — <b>хэтэрсэн</b>: үзүүлэх хугацааг ${nf(o.dose / A.doseY * 12, 1)} сар/жил болгох эсвэл гэрэлтэлтийг бууруул` : ""}.` + scoreHTML(A));
    return A;
  }
  /* ---- төлөв ---- */
  let S = null, dirty = true, plotAt = 0, flow = 0, zL = -1; const gT = gate(4), gP = gate(2);   // zL — сүүлийн load-оор ирсэн удирдагчийн h (−1: синк хийгээгүй / өөрөө удирдсан)
  const fresh = () => ({ rid: 0, run: 0, h: 0, doors: [], done: 0 });
  const plotStep = () => (sc().len > 1000 ? 24 : 2);
  function replot() { X.plotClear(); const st = plotStep(), pr = [], pc = [], pg = []; for (let i = 0; i <= Z.n; i += st) { pr.push([+(i / 24).toFixed(2), +D.rhR[i].toFixed(1)]); pc.push([+(i / 24).toFixed(2), +D.rhC[i].toFixed(1)]); if (+P.gel > 0) pg.push([+(i / 24).toFixed(2), +D.gl[i].toFixed(1)]); } X.plotSet(0, pr); X.plotSet(1, pc); X.plotSet(2, pg); plotAt = Z.n - (Z.n % st) + st; }
  function plotNew() { const st = plotStep(); while (plotAt <= Z.n) { const i = plotAt, d = +(i / 24).toFixed(2); X.plot(0, d, +D.rhR[i].toFixed(1)); X.plot(1, d, +D.rhC[i].toFixed(1)); if (+P.gel > 0) X.plot(2, d, +D.gl[i].toFixed(1)); plotAt += st; } }
  function place() { const p = POS[P.loc] || POS.center; caseG.position.set(p[0], 0, p[1]); lamp.position.set(p[0], 4.6, p[1] + 1.4); trk.position.set(p[0], 5.0, p[1] + 1.4); cone.position.set(p[0], 3.2, p[1] + 0.85); cone.rotation.x = 0.35; Object.keys(objG).forEach((k) => (objG[k].visible = k === P.obj)); }
  function startRun() { if (Z.t >= sc().len - 1e-6 || S.done) { S.rid++; S.h = 0; S.doors = []; S.done = 0; zero(); X.plotClear(); X.result(null); plotAt = 0; } S.run = 1; X.step(0); X.note(`${sc().n}: ${P.spd} хоног/с хурдтай гүйлгэж байна`); }
  function visuals(dt) {
    const a = Z.rhC; if (a < 40) ringM.color.copy(cDry).lerp(cOk, clamp((a - 30) / 10, 0, 1)); else if (a <= 60) ringM.color.copy(cOk); else ringM.color.copy(cOk).lerp(cWet, clamp((a - 60) / 10, 0, 1));
    gelM.color.copy(gDry).lerp(gWet, clamp((Z.g - 30) / 40, 0, 1));
    const hod = Z.t % 24, day = clamp(Math.sin(Math.PI * (hod - 6) / 12), 0, 1); skyM.color.copy(skN).lerp(skD, day);
    const on = P.lamp === "out" ? Z.lit : 0; coneM.opacity = on ? clamp(+P.lux / 600, 0.05, 0.45) : 0; ledM.emissiveIntensity = P.lamp === "in" && Z.lit ? 1.5 : 0;
    flow = (flow + dt * (0.15 + Math.min(3, +P.N) * 0.35) * (Z.door ? 6 : 1)) % 1; const inF = R.AH > Z.ah;
    ptM.color.copy(inF ? cWet : gDry); ptM.opacity = clamp(0.15 + Math.log10(+P.N * 10 + 1) * 0.3, 0.15, 0.85);
    for (let i = 0; i < NPt; i++) { const u = (ptPh[i] + flow) % 1, s = i % 4, along = ((i * 0.37) % 1) * 2 - 1, d = inF ? 1 - u : u, x = s < 2 ? along * 1.05 : (s === 2 ? -1 : 1) * (1.05 + d * 0.6), z = s < 2 ? (s ? -1 : 1) * (0.75 + d * 0.6) : along * 0.75;
      ptP[i * 3] = s < 2 ? x : x; ptP[i * 3 + 1] = 1.6 + d * 0.5; ptP[i * 3 + 2] = z; }
    ptG.attributes.position.needsUpdate = true;
  }
  function drawBoard() {
    const key = [Z.n, P.obj, P.loc, P.gel, P.N, P.lux, P.hrs, P.scen, S.done].join("|"); if (!drawKey(bd.scr, key)) return;
    const o = ob(), n = Z.n, st = Math.max(1, Math.ceil(n / 400));
    bd.scr.set((c, W, H) => {
      c.fillStyle = "#fbfaf7"; c.fillRect(0, 0, W, H);
      txt(c, `Хоног ${nf(Z.t / 24, 1)} · танхим ${nf(R.T, 1)} °C / ${nf(R.RH, 0)} % · шүүгээ ${nf(Z.tC, 1)} °C / ${nf(Z.rhC, 1)} % · гель ${+P.gel > 0 ? nf(Z.g, 1) + " %" : "—"}`, 18, 26, { f: F(21, 800), mw: W - 36 });
      const tp = [], dp = [], sp = [], ep = [];
      for (let i = 0; i <= n; i += st) { const d = i / 24; tp.push([d, D.tC[i]]); dp.push([d, D.td[i]]); sp.push([d, D.ts[i]]); ep.push([d, D.eps[i] * 1000]); }
      gplot(c, 8, 48, 540, 330, [{ pts: tp, c: "#ea580c", w: 2.5 }, { pts: sp, c: "#0891b2", w: 2, dash: [6, 4] }, { pts: dp, c: "#7c3aed", w: 2.5 }], { fs: 16, xl: "хоног (улбар — T, цэнхэр — арын шил, ягаан — T_d)", yl: "°C", xr: [0, Math.max(1, sc().len / 24)] });
      gplot(c, 556, 48, 536, 330, [{ fill: "rgba(22,163,74,0.12)", fy0: -o.ec * 1000, fy1: o.ec * 1000, pts: [] }, { pts: ep, c: "#0f766e", w: 2.5 }], { fs: 16, xl: "хоног", yl: "ε = α·(MC_гад − MC_цөм), ·10⁻³", xr: [0, Math.max(1, sc().len / 24)], yr: [-o.ec * 2000, o.ec * 2000], lines: [{ y: o.ec * 1000, n: "босго", c: "#dc2626" }, { y: -o.ec * 1000, c: "#dc2626" }] });
      const Hh = HG[P.gtype] || 1, th = +P.gel > 0 ? 4 * +P.gel * Hh / +P.N : 0.693 / +P.N, days = Math.max(1e-3, Z.t / 24), doseY = Z.dose / days * 365, y0 = 420;
      const L1 = [[`Томсон t½ = 4·M·H/N ≈ ${nf(th, th < 10 ? 2 : 0)} хоног`, `Модны чийг MC: гадаргуу ${nf(Z.mcS, 2)} %, цөм ${nf(Z.mcC, 2)} % (EMC ${nf(emcW(Z.rhC, Z.tC), 2)} %)`],
        [`Шүүдэр цэгийн нөөц (min): ${Z.minM >= 99 ? "—" : nf(Z.minM, 1)} °C${Z.condH > 0 ? " — конденсац!" : ""}`, `Хөгцийн индекс ${nf(Z.mould, 2)} · RH ≥ 70 %: ${nf(Z.h70, 0)} ц`],
        [`Гэрэл: ${+P.lux} лк → жилд ≈ ${nf(doseY / 1000, 0)} мян. лк·ц (≤ ${o.dose / 1000} мян.)`, `|ε|max = ${nf(Z.epsM * 1000, 2)}·10⁻³ (босго ${o.ec * 1000}·10⁻³)`]];
      L1.forEach((r, i) => { txt(c, r[0], 20, y0 + i * 46, { f: F(20, 700), mw: 520, c: /конденсац|хэтэр/.test(r[0]) || (i === 2 && doseY > o.dose) ? "#b91c1c" : "#0f172a" }); txt(c, r[1], 570, y0 + i * 46, { f: F(20, 700), mw: W - 590, c: i === 2 && Z.epsM >= o.ec ? "#b91c1c" : "#0f172a" }); });
    });
    lgS.set([`${nf(Z.rhC, 1)} %RH`, `${nf(Z.tC, 1)} °C`]);
  }
  function status() { const hod = Math.floor(Z.t % 24); return `${sc().n.split(" (")[0]} · хоног ${Math.floor(Z.t / 24) + 1}, ${String(hod).padStart(2, "0")}:00 · шүүгээ ${nf(Z.rhC, 1)} %RH${S.run ? " ▶" : ""}`; }
  const I = {
    title: "Үзмэрийн шүүгээний бичил уур амьсгал: буфер, агаар солилцоо, шүүдэр цэг, модны чийг, гэрлийн тун",
    goal: "Будагтай модон (эсвэл торгон, арьсан) үзмэрийн шүүгээг хуурай, хүйтэн өвөлтэй уур амьсгалд тохируулан зохио: <b>агаар солилцоо N</b>, <b>силикагелийн масс ба төрөл</b>, байрлал, гэрэлтүүлгийг сонгож 30 хоног эсвэл бүтэн жилийг гүйлгэ. " +
      "Зорилт: шүүгээний RH-ийн богино хугацааны хэлбэлзэл <b>≤ ±5 %</b> (EN 15757-ийн аргаар), конденсацгүй, хөгцийн эрсдэлгүй, модны гадаргуу–цөмийн суналт босгоос бага, жилийн гэрлийн тун CIE 157-ийн ангийн хязгаарт.",
    kit: ["Үзмэрийн шүүгээ (ламинат шил, жийргэвч, 0.3–3 м³)", "Силикагель: RD эсвэл Art-Sorb/Prosorb төрлийн буфер, тавиур, урьдчилан тохируулсан RH", "Мэдээллийн логгер (RH ±2 %, T ±0.2 °C)", "Люксметр, UV хэмжигч (мкВт/лм)", "Цэвэрлэгээний бээлий, тавиурын түлхүүр"],
    theory: "<p><b>Чийгийн тэнцэл:</b> V·dc/dt = N·V·(c_танхим − c) − (гель ба үзмэр рүү урсгал). Буферийн өвөрмөц багтаамж H (г ус / кг гель / %RH) — <b>Томсоны хагас тэнцвэржих хугацаа t½ = 4·M·H/N</b> хоног (M — кг/м³, N — 1/хоног; 4 ≈ ln2/0.173, 20 °C-ийн агаарын 1 м³ дахь 1 %RH-ийн ус ≈ 0.173 г). " +
      "Гельгүй битүү шүүгээнд үнэмлэхүй чийг тогтмол тул T 1 °C өсөхөд RH ≈ 3 % буурна; гель RH-ийг бараг T-ээс үл хамааран барина. Шүүгээн доторх чийдэн өдөр бүр халааж RH-ийн хоногийн хэлбэлзэл үүсгэнэ.</p>" +
      "<p><b>Шүүдэр цэг (Магнус):</b> γ = ln(RH/100) + 17.62·T/(243.12 + T), T_d = 243.12·γ/(17.62 − γ). Гадна хана, цонхны дэргэдэх арын шил хүйтэн (T_гад) — T_гад ≤ T_d бол конденсац.</p>" +
      "<p><b>Модны тэнцвэрт чийг</b> (Hailwood–Horrobin, Wood Handbook 2010, SI): EMC = 1800/W·[Kh/(1 − Kh) + (K₁Kh + 2K₁K₂K²h²)/(1 + K₁Kh + K₁K₂K²h²)], W = 349 + 1.29T + 0.0135T², K = 0.805 + 0.000736T − 0.00000273T², K₁ = 6.27 − 0.00938T − 0.000303T², K₂ = 1.91 + 0.0407T − 0.000293T² (T, °C); 20 °C, 50 % → ≈ 9.3 %. Гадаргуу хурдан (τ ≈ 18 ц), цөм удаан (τ ≈ 20 хоног) дасна — " +
      "ялгаа ε = α·(MC_гад − MC_цөм) (α ≈ 0.003/%, тангенциал) нь гадаргуу дээрх суурь, будгийг хагалах хүчдэл үүсгэнэ (шавар-цавуун суурийн босго ≈ 0.25 %). Иймээс <b>EN 15757</b> нь үзмэрийн дассан улирлын дунджийг (30 хоногийн төвлөрсөн гулсах дундаж) хадгалж, " +
      "богино хугацааны хэлбэлзлийг тухайн уур амьсгалын P7…P93 мужаар (дээд тал нь ±10 %) хязгаарлахыг зөвлөдөг.</p>" +
      "<p><b>Хөгц:</b> RH ≳ 70 % (20 °C) удаан үргэлжлэхэд соёолно (изоплетийн зарчим); энд соёолох хугацаа 10·e^(−(RH − RH_кр)/5) хоногоор хуримтлуулна. " +
      "<b>Гэрэл (CIE 157:2004):</b> өндөр мэдрэг — 50 лк, 15 мян. лк·ц/жил; дунд — 50 лк, 150 мян.; бага — 200 лк, 600 мян. EN 16893 — шүүгээ, сав баглаа, байршлын шаардлага. Загварын бүх коэффициент — сургалтын утга.</p>",
    safety: "Шүүгээг нээхдээ цэвэр нитрил бээлий, үзмэрт хүрэхгүй; силикагелийг солих/тохируулахдаа тоосноос сэргийлж амны хаалт (кобальт хлоридтой заагч гель хортой — кобальтгүй заагч хэрэглэ). " +
      "Шилэн бүрхүүлийг хоёр хүн өргөнө; гэрлийн хэрэгслийн цахилгааныг тасалж байж засна. Конденсац, хөгц илэрвэл шүүгээг шууд нээж хатаахгүй — консерваторт мэдэгдэж, аажмаар тэнцвэржүүл.",
    steps: ["Улирал/жил, танхимын RH удирдлага, шүүгээний байрлалыг сонго", "N, гелийн масс ба төрөл, эзлэхүүнийг тохируулж «Гүйлгэх»", "Дууссаны дараа «Дүгнэлт» — EN 15757-ийн хэлбэлзэл, t½", "Конденсац, хөгц, модны хүчдэлийг босгод багтаа", "Гэрэлтэлт, цагийг CIE 157-ийн жилийн тунд багтаа"],
    params: [
      { k: "scen", n: "Хугацаа", opts: Object.keys(SC).map((k) => [k, SC[k].n]), v: "win" },
      { k: "hvac", n: "Танхимын RH", opts: [["none", "Удирдлагагүй (халаалт)"], ["hum", "Чийгшүүлэгч (≥ 37 %)"], ["ac", "Агаар бэлтгэл (45 ± 4 %)"]], v: "none" },
      { k: "amp", n: "Танхимын хоногийн RH хэлбэлзэл ±", u: "%", min: 0, max: 15, step: 1, v: 6 },
      { k: "loc", n: "Шүүгээний байрлал", opts: [["center", "Танхимын төв"], ["ext", "Гадна ханын дэргэд"], ["win", "Цонхны дэргэд"]], v: "center" },
      { k: "N", n: "Агаар солилцоо N", u: "1/хоног", opts: [["0.1", "0.1 (сайн битүү)"], ["0.3", "0.3"], ["1", "1"], ["3", "3 (энгийн)"], ["10", "10 (ангархай)"]], v: "3" },
      { k: "gel", n: "Силикагель M", u: "кг/м³", min: 0, max: 25, step: 1, v: 0 },
      { k: "gtype", n: "Гелийн төрөл", opts: [["rd", "RD силикагель (H ≈ 1)"], ["art", "Art-Sorb төрөл (H ≈ 4.5)"]], v: "art" },
      { k: "g0", n: "Гелийн урьдчилсан RH", u: "%", min: 35, max: 65, step: 1, v: 50 },
      { k: "V", n: "Шүүгээний эзлэхүүн", u: "м³", min: 0.3, max: 3, step: 0.1, v: 1 },
      { k: "obj", n: "Үзмэр", opts: Object.keys(OBJ).map((k) => [k, OBJ[k].s]), v: "wood" },
      { k: "lux", n: "Гэрэлтэлт E", u: "лк", min: 20, max: 300, step: 5, v: 150 },
      { k: "hrs", n: "Гэрэлтэй цаг", u: "ц/өдөр", min: 4, max: 12, step: 1, v: 8 },
      { k: "lamp", n: "Гэрэл", opts: [["out", "Шүүгээний гадна (трек)"], ["in", "Шүүгээн дотор LED"]], v: "out" },
      { k: "spd", n: "Хурд", u: "хоног/с", opts: [["1", "1"], ["5", "5"], ["30", "30"]], v: "5" },
    ],
    actions: [{ k: "run", n: "Гүйлгэх", pri: true, icon: "play" }, { k: "pause", n: "Зогсоох", icon: "x" }, { k: "door", n: "Шүүгээг 1 цаг нээх", icon: "drop" }, { k: "rep", n: "Дүгнэлт", icon: "rec" }],
    chart: { x: "Хугацаа, хоног", y: "RH, %", yr: [0, 100], series: [{ n: "Танхим", c: "#94a3b8" }, { n: "Шүүгээ", c: "#2563eb" }, { n: "Силикагель", c: "#f59e0b" }], lines: [{ y: 45, n: "45 %", c: "#16a34a" }, { y: 55, n: "55 %", c: "#16a34a" }] },
    cols: ["Хугацаа", "N, 1/хон", "M, кг/м³", "t½, хон", "Танхим P93−P7", "Шүүгээ P93−P7", "Дундаж RH", "T_гад − T_d, °C", "≥70 %, ц", "Хөгц", "|ε|·10³", "мян. лк·ц/жил"],
    view: { pos: [0.4, 5.2, 12.6], target: [-0.6, 2.2, -0.6] },
    reset() { S = fresh(); zero(); plotAt = 0; zL = -1; place(); X.plotClear(); X.chartCfg({ xr: [0, sc().len / 24] }); X.result(null); visuals(0); dirty = true; drawBoard(); setL(lbl, status()); },
    onParam(k) {
      if (k === "scen") { S.run = 0; S.rid++; S.h = 0; S.doors = []; S.done = 0; zero(); X.plotClear(); X.chartCfg({ xr: [0, sc().len / 24] }); plotAt = 0; X.result(null); }
      if (k === "loc" || k === "obj") place();
      if ((k === "gel" || k === "g0" || k === "gtype" || k === "V") && Z.t === 0) zero();
      dirty = true;
    },
    onAction(k) {
      zL = -1;
      if (k === "run") startRun();
      else if (k === "pause") { if (S.run) { S.run = 0; X.note(`Зогсоов: хоног ${nf(Z.t / 24, 1)}`); } }
      else if (k === "door") { if (S.doors.length >= 20) return X.note("Нээлтийн тоо хязгаарт хүрэв", true); S.doors.push(Math.floor(Z.t)); X.note(`Хоног ${nf(Z.t / 24, 1)}: шүүгээг 1 цаг нээв — ${+P.gel > 0 ? "гель RH-ийг сэргээнэ" : "буфергүй тул танхимын RH-д шилжинэ"}`); }
      else if (k === "rep") report(false);
      dirty = true;
    },
    tick(dt) {
      dt = Math.min(dt, 0.05);
      if (S.run) { const len = sc().len; advance(Z.t + dt * +P.spd * 24, 240); S.h = Z.t;
        if (gP(dt)) plotNew();
        if (Z.t >= len - 1e-6) { S.run = 0; S.done = 1; plotNew(); const A = report(true); X.note(A ? `Гүйлт дууслаа (${nf(len / 24, 0)} хоног)` : "Гүйлт дууслаа"); }
        dirty = true; }
      visuals(dt);
      if (gT(dt) && dirty) { dirty = false; drawBoard(); setL(lbl, status()); }
    },
    read() {
      const o = ob(), Hh = HG[P.gtype] || 1;
      return [["Танхим T / RH", `${nf(R.T, 1)} °C / ${nf(R.RH, 0)} %`], ["Шүүгээ T / RH", `${nf(Z.tC, 1)} °C / ${nf(Z.rhC, 1)} %`], ["Шүүдэр цэг T_d", nf(Z.td, 1), "°C"], ["Модны EMC / MC_гад", `${nf(emcW(Z.rhC, Z.tC), 2)} / ${nf(Z.mcS, 2)}`, "%"],
        ["Томсон t½", nf(+P.gel > 0 ? 4 * +P.gel * Hh / +P.N : 0.693 / +P.N, 2), "хоног"], ["Гэрлийн тун (одоог хүртэл)", nf(Z.dose / 1000, 1), "мян. лк·ц"], ["Ангилал", o.cls]];
    },
    busy: () => !!S.run,
    snap: () => ({ rid: S.rid, run: S.run, h: +Z.t.toFixed(2), doors: S.doors.slice(0, 20), done: S.done }),
    load(o) {
      if (!o || typeof o !== "object") return; const len = sc().len, h = num(o.h, 0, len, 0), rid = clamp(Math.round(fin(+o.rid, 0)), 0, 1e9), run = o.run ? 1 : 0, done = o.done ? 1 : 0;
      const doors = arrOf(o.doors, 20, (v) => num(v, 0, NH, 0)).sort((a, b) => a - b), dch = doors.join() !== S.doors.join();
      // дагагч өмнөх load-оос хойш өөрөө гүйлгэсэн хэмжээгээр л удирдагчаас түрүүлж болно (сүлжээний саатал) — үүнээс их, эсвэл
      // удирдагч зогссон үед өөр түүх гэж үзээд эхнээс нь дахин гүйлгэнэ (40000 алхмын хязгаар хэвээр)
      const lead = (run && zL >= 0 ? Math.min(+P.spd * 24 * 3, Math.max(0, Z.t - zL)) : 0) + 0.02, diverged = h < Z.t - lead || (!run && done !== S.done && !(done && h >= len - 1e-6));
      if (rid !== S.rid || dch || diverged) { S.rid = rid; S.doors = doors; zero(); plotAt = 0; advance(h, NH); replot(); }
      else if (h > Z.t) { advance(h, NH); plotNew(); }
      S.run = run && Z.t < len - 1e-6 ? 1 : 0; S.done = done; S.h = Z.t; zL = h; dirty = true;
    },
    dispose() { ptG.dispose(); ptM.dispose(); },
  };
  S = fresh(); return I;
};

/* ======================= museum — виртуал үзэсгэлэнгийн танхим: консервацийн гэрэлтүүлэг, урсгал, вэб-3D төсөв ======================= */
const hsh = (a, b, c = 0) => { let n = Math.imul((a | 0) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul((b | 0) + 0x632be5ab, 0xc2b2ae35) ^ Math.imul((c | 0) + 7, 0x27d4eb2f); n ^= n >>> 15; n = Math.imul(n, 0x2c1b3c6d); n ^= n >>> 12; return (n >>> 0) / 4294967296; };
M.museum = (X) => {
  const P = X.p, K = 0.75, HC = [-2.2, 0.02, 0.2], HR = 3.4, WZ = -3.2, NA = LOW() ? 60 : 120, DTS = 0.25, TRUN = 1800;
  // үзмэр: тип (wall/floor), хэмжээ (м), гэрлийн анги ба зорилтот муж (CIE 157; сургалтын), шилтэй эсэх
  const EX = [
    { n: "Торгон дээрх будгийн зураг (шилтэй)", s: "Будгийн зураг", w: 1.0, h: 1.4, wall: 1, glz: 1, cls: "өндөр", lo: 40, hi: 55 },
    { n: "Хатгамал хивс (шилгүй)", s: "Хатгамал", w: 1.6, h: 1.1, wall: 1, glz: 0, cls: "өндөр", lo: 40, hi: 55 },
    { n: "Гар бичмэл судар (хэвтээ шүүгээ)", s: "Гар бичмэл", w: 0.9, h: 0.5, wall: 0, glz: 1, cls: "өндөр", lo: 40, hi: 55, flat: 1 },
    { n: "Будагтай модон баримал", s: "Модон баримал", w: 0.5, h: 0.9, wall: 0, glz: 0, cls: "дунд", lo: 40, hi: 55 },
    { n: "Шавар ваар (бага мэдрэг)", s: "Шавар ваар", w: 0.45, h: 0.6, wall: 0, glz: 0, cls: "бага", lo: 120, hi: 200 },
    { n: "Хүрэл баримал (мэдрэг биш)", s: "Хүрэл", w: 0.5, h: 0.8, wall: 0, glz: 0, cls: "мэдрэг биш", lo: 120, hi: 300 },
  ];
  const SL = [[-5, WZ, 1], [-2.5, WZ, 1], [0, WZ, 1], [2.5, WZ, 1], [5, WZ, 1], [-4.5, -0.6, 0], [-1.5, -0.6, 0], [1.5, -0.6, 0], [4.5, -0.6, 0], [-3, 1.5, 0], [3, 1.5, 0]];
  const SLN = ["Хана 1", "Хана 2", "Хана 3", "Хана 4", "Хана 5", "Шал 1", "Шал 2", "Шал 3", "Шал 4", "Шал 5", "Шал 6"];
  const ZA = EX.map((e) => (e.wall ? 3.5 : 3.0));   // харах бүсийн талбай, м² (сургалтын)
  const DOOR = [-6.6, 2.0], EXIT = [6.6, 2.0], BEAM = { "10": 10, "24": 24, "40": 40 };
  const hall = new T.Group(); hall.position.set(HC[0], HC[1], HC[2]); hall.scale.setScalar(K); X.g.add(hall);
  const toW = (x, y, z) => [HC[0] + x * K, HC[1] + y * K, HC[2] + z * K];
  // ---- танхим: шал, арын хана (люксийн vertex color), хажуу хана (хаалгатай), трек ----
  const mkSurf = (w, h, nx, ny) => { const g = new T.PlaneGeometry(w, h, nx, ny), n = g.attributes.position.count; g.setAttribute("color", new T.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); return g; };
  const floorG = mkSurf(14, 6.4, 56, 26), floorM = own(X, "#ffffff", { vc: true, r: 0.9 }), floor = new T.Mesh(floorG, floorM); floor.rotation.x = -Math.PI / 2; hall.add(floor); floor.receiveShadow = true;
  const backG = mkSurf(14, 3.6, 56, 14), backM = own(X, "#ffffff", { vc: true, r: 0.95 }), back = new T.Mesh(backG, backM); back.position.set(0, 1.8, WZ - 0.01); hall.add(back);
  X.tag(floor, "Танхимын шал (14 × 6.4 м, 1:13 масштабын загвар) — «Люксийн өнгөт зураглал»-аар хэвтээ гэрэлтэлт");
  const wm = own(X, "#ece6da", { r: 0.95 }); [[-7, -0.9, 4.6], [7, -0.9, 4.6]].forEach(([x, z, d]) => { const w = new T.Mesh(new T.BoxGeometry(0.15, 3.6, d), wm); w.position.set(x, 1.8, z); hall.add(w); const t = new T.Mesh(new T.BoxGeometry(0.15, 0.8, 1.2), wm); t.position.set(x, 3.2, 2.0); hall.add(t); });
  const dm = own(X, "#16a34a", { e: "#16a34a", ei: 0.6 }); [DOOR, EXIT].forEach(([x, z], i) => { const s = new T.Mesh(new T.BoxGeometry(0.2, 0.3, 0.8), dm); s.position.set(x + (i ? 0.35 : -0.35), 2.6, z); hall.add(s); });
  const trkM = X.mat("#1f2937", { m: 0.6, r: 0.4 }), wTrk = new T.Mesh(new T.BoxGeometry(12, 0.06, 0.08), trkM), fTrk = new T.Mesh(new T.BoxGeometry(12, 0.06, 0.08), trkM); hall.add(wTrk, fTrk);
  // ---- үзмэрүүд (процедур) ----
  const canv = (draw) => { const [cv, c] = canvas(256, 256); draw(c); return ctex(cv); };
  const paintT = canv((c) => { c.fillStyle = "#1e3a5f"; c.fillRect(0, 0, 256, 256); c.fillStyle = "#c2410c"; c.beginPath(); c.arc(128, 120, 70, 0, TAU); c.fill(); c.fillStyle = "#facc15"; c.beginPath(); c.arc(128, 120, 46, 0, TAU); c.fill(); c.fillStyle = "#15803d"; c.fillRect(0, 200, 256, 56); c.strokeStyle = "#111"; c.lineWidth = 4; c.strokeRect(6, 6, 244, 244); });
  const textT = canv((c) => { c.fillStyle = "#7f1d1d"; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { c.fillStyle = (i + j) % 2 ? "#fcd34d" : "#1d4ed8"; c.beginPath(); c.arc(16 + i * 32, 16 + j * 32, 9, 0, TAU); c.fill(); } c.strokeStyle = "#fde68a"; c.lineWidth = 8; c.strokeRect(4, 4, 248, 248); });
  const pageT = canv((c) => { c.fillStyle = "#efe3c2"; c.fillRect(0, 0, 256, 256); c.fillStyle = "#1f2937"; for (let l = 0; l < 14; l++) for (let k = 0; k < 18; k++) if ((l * 7 + k * 3) % 5) c.fillRect(20 + k * 12, 24 + l * 16, 8, 3); c.fillStyle = "#b91c1c"; c.fillRect(8, 8, 240, 6); });
  const EXG = EX.map((e, i) => {
    const g = new T.Group(); hall.add(g); let main;
    if (i === 0) { const fr = new T.Mesh(new T.BoxGeometry(e.w + 0.12, e.h + 0.12, 0.06), X.mat("#6b4f35", { r: 0.6 })); g.add(fr); main = new T.Mesh(new T.PlaneGeometry(e.w, e.h), own(X, "#ffffff", { r: 0.8, map: paintT })); main.position.z = 0.035; g.add(main); const gl = new T.Mesh(new T.PlaneGeometry(e.w, e.h), own(X, "#e0f2fe", { op: 0.15, r: 0.02 })); gl.position.z = 0.05; g.add(gl); }
    else if (i === 1) { main = new T.Mesh(new T.PlaneGeometry(e.w, e.h), own(X, "#ffffff", { r: 0.95, map: textT, side: true })); main.position.z = 0.02; g.add(main); }
    else if (i === 2) { const cs = X.box(1.1, 1, 0.7, "#e7e5e4", { r: 0.7 }); g.add(cs); g.userData.sc = cs; main = new T.Mesh(new T.PlaneGeometry(e.w, e.h), own(X, "#ffffff", { r: 0.9, map: pageT })); main.rotation.x = -Math.PI / 2; g.add(main); const gl = new T.Mesh(new T.BoxGeometry(1.1, 0.3, 0.7), own(X, "#e0f2fe", { op: 0.15, r: 0.02 })); g.add(gl); g.userData.gl = gl; }
    else { const pl = X.box(0.7, 0.8, 0.7, "#f5f5f4", { r: 0.8 }); g.add(pl); const mt = i === 3 ? X.mat("#9b2c2c", { r: 0.6 }) : i === 4 ? X.mat("#b5683f", { r: 0.85 }) : X.mat("#7c6a3a", { m: 0.7, r: 0.35 });
      main = i === 4 ? X.lathe([[0.001, 0], [0.16, 0.02], [0.24, 0.25], [0.15, 0.5], [0.11, 0.6]], mt, { seg: 28 }) : X.lathe([[0.001, 0], [0.2, 0], [0.22, 0.15], [0.16, 0.5], [0.12, 0.72], [0.1, 0.78], [0.001, e.h]], mt, { seg: 24 }); main.position.y = 0.8; g.add(main); }
    X.tag(main, e.n + " — зохиомол"); g.traverse((m) => { if (m.isMesh) m.userData.pick = () => { X.setParam("ex", String(i)); I.onParam("ex"); }; });
    const cap = new T.Mesh(new T.PlaneGeometry(0.3, 0.2), own(X, "#fafaf9", { r: 0.7 })); hall.add(cap); X.tag(cap, "Тайлбар (ялгаа ≥ 70 %, үсэг ≥ 18 пт)");
    const fx = X.cyl(0.07, 0.09, 0.22, "#111827", { m: 0.5, seg: 12 }); hall.add(fx); const cn = new T.Mesh(new T.ConeGeometry(1, 1, 20, 1, true), basic(X, "#fef3c7", { op: 0.1, add: true })); hall.add(cn);
    return { g, main, cap, fx, cn };
  });
  // боломжит байрлалын тэмдэг (дарж сонгоно)
  const ringG = new T.RingGeometry(0.3, 0.42, 24), slM = basic(X, "#0ea5e9", { op: 0.7 }), SLM = SL.map(([x, z, w], k) => { const m = new T.Mesh(ringG, slM); if (w) m.position.set(x, 0.6, z + 0.02); else { m.position.set(x, 0.02, z); m.rotation.x = -Math.PI / 2; } m.userData.pick = () => { X.setParam("slot", String(k)); I.onParam("slot"); }; X.tag(m, SLN[k] + " — дарж байрлуулна"); hall.add(m); return m; });
  // 2 бодит SpotLight (сонгосон үзмэр), бусад нь тооцоолсон люксээр
  const spots = [0, 1].map(() => { const s = new T.SpotLight(0xfff1d6, 1, 14, 0.3, 0.5, 1); s.castShadow = false; hall.add(s); hall.add(s.target); return s; });
  // үзэгчид: InstancedMesh (бие + толгой)
  const bodyI = new T.InstancedMesh(new T.CylinderGeometry(0.2, 0.22, 1.45, 10), own(X, "#ffffff", { r: 0.7 }), NA), headI = new T.InstancedMesh(new T.SphereGeometry(0.12, 10, 8), own(X, "#e7c9a9", { r: 0.7 }), NA);
  bodyI.instanceMatrix.setUsage(T.DynamicDrawUsage); headI.instanceMatrix.setUsage(T.DynamicDrawUsage); bodyI.count = headI.count = 0; hall.add(bodyI, headI); X.tag(bodyI, "Үзэгч (seeded урсгалын агент)");
  const cW = X.col("#475569"), cV = X.col("#0d9488"), cC = X.col("#dc2626");
  for (let i = 0; i < NA; i++) bodyI.setColorAt(i, cW);
  const bd = board(X, 4.8, 3.3, { px: 1000, y: 0.95 }); X.add(bd.g, 5.2, 0, -2.0, -0.45); X.tag(bd.g, "Үзэсгэлэнгийн төлөвлөлтийн самбар");
  const lbl = X.label("", toW(0, 4.4, WZ), { cls: "big" }), exL = EX.map(() => X.label("", [0, -50, 0]));

  /* ---- геометр: үзмэрийн төв, хэвийн, гэрлийн байрлал ---- */
  const G6 = EX.map(() => ({ c: [0, 0, 0], n: [0, 0, 1], f: [0, 0, 0], pts: [] }));
  function geom() {
    EX.forEach((e, i) => { const [x, z, w] = SL[S.slot[i]], q = G6[i];
      if (w) { const hc = i === 0 ? +P.hc : 1.6; q.c = [x, hc, z + 0.04]; q.a = [x, hc - +P.aim, z + 0.04]; q.n = [0, 0, 1]; q.f = [x, HR, z + +P.rail]; q.pts = [[0, 0], [0, e.h / 2], [0, -e.h / 2], [-e.w / 2, 0], [e.w / 2, 0]].map(([dx, dy]) => [x + dx, hc + dy, z + 0.04]); }
      else { q.a = null; const off = P.ftr === "vis" ? 1.2 : P.ftr === "far" ? -1.0 : 0.01, top = e.flat ? +P.chH - 0.28 : 0.8 + e.h * 0.55;
        q.f = [x, HR, z + off]; if (e.flat) { q.c = [x, top, z]; q.n = [0, 1, 0]; q.pts = [[0, 0], [e.w / 2, 0], [-e.w / 2, 0], [0, e.h / 2], [0, -e.h / 2]].map(([dx, dz]) => [x + dx, top, z + dz]); }
        else { q.c = [x, top, z + e.w / 2]; q.n = [0, 0.6, 0.8]; q.pts = [[0, 0], [0, e.h * 0.4], [0, -e.h * 0.4], [-e.w * 0.4, 0], [e.w * 0.4, 0]].map(([dx, dy]) => [x + dx, top + dy, z + e.w / 2]); } } });
  }
  // E = I(γ)·cosθ/d², I(γ) = I₀·0.5^((γ/(β/2))²) — ойсон гэрэлгүй (шууд тусгал); бусад гэрлийн тусгал нэмэгдэнэ
  function Ep(j, p, n) {
    const q = G6[j], f = q.f, t = q.a || q.c, ax = t[0] - f[0], ay = t[1] - f[1], az = t[2] - f[2], al = Math.hypot(ax, ay, az) || 1, dx = p[0] - f[0], dy = p[1] - f[1], dz = p[2] - f[2], d = Math.hypot(dx, dy, dz) || 1;
    const cg = clamp((ax * dx + ay * dy + az * dz) / (al * d), -1, 1), g = Math.acos(cg) * R2D, hb = (BEAM[S.B[j]] || 24) / 2; if (g > hb * 3) return 0;
    const cth = -(dx * n[0] + dy * n[1] + dz * n[2]) / d; if (cth <= 0) return 0; return S.I[j] * Math.pow(0.5, (g / hb) ** 2) * cth / (d * d);
  }
  const Eall = (p, n) => { let s = 0; for (let j = 0; j < 6; j++) s += Ep(j, p, n); return s; };
  function lux() { return EX.map((e, i) => { const q = G6[i], v = q.pts.map((p) => Eall(p, q.n)), mx = Math.max(...v), mn = Math.min(...v); return { E: v[0], U: mx > 0 ? mn / mx : 0, ok: v[0] >= e.lo && v[0] <= e.hi }; }); }
  // 30°-ийн дүрэм ба шилний тусгал (толин дүрс F′ → нүд), хүрээний сүүдэр
  function glare(i) {
    const e = EX[i], q = G6[i], f = q.f, out = { a: 0, gl: false, sh: 0 };
    if (SL[S.slot[i]][2]) { const s = Math.max(0.05, f[2] - WZ), hv = HR - q.c[1]; out.a = Math.atan2(s, hv) * R2D; out.sh = 0.05 / Math.tan(Math.max(0.05, out.a * D2R));
      if (e.glz) for (const he of [1.2, 1.5, 1.6, 1.75]) for (const dv of [1.2, 1.5, 2, 3]) { const y = he + (HR - he) * dv / (dv + s); if (y >= q.c[1] - e.h / 2 && y <= q.c[1] + e.h / 2) out.gl = true; } }
    else { const top = +P.chH, dz0 = f[2] - q.c[2]; out.a = Math.atan2(Math.abs(dz0), HR - q.c[1]) * R2D;
      if (e.glz) for (const he of [1.1, 1.2, 1.5, 1.6, 1.75]) for (const dv of [0.4, 0.6, 0.8]) { const fy = 2 * top - HR, t = (he - top) / (he - fy), zc = dv + (dz0 - dv) * t; if (Math.abs(zc) <= 0.35) out.gl = true; } }
    return out;
  }
  // хаалганаас харах шугам (шалны тавцангууд саад, r = 0.5 м)
  function sight() { return EX.map((e, i) => { const [x, z, w] = SL[S.slot[i]], tz = w ? z + 0.2 : z; for (let j = 0; j < 6; j++) { if (j === i || SL[S.slot[j]][2]) continue; const [ox, oz] = SL[S.slot[j]], dx = x - DOOR[0], dz = tz - DOOR[1], l2 = dx * dx + dz * dz, t = clamp(((ox - DOOR[0]) * dx + (oz - DOOR[1]) * dz) / l2, 0, 1); if (t > 0.02 && t < 0.98 && Math.hypot(DOOR[0] + dx * t - ox, DOOR[1] + dz * t - oz) < 0.5) return false; } return true; }); }
  // вэб-3D төсөв (сургалтын коэфф.): тор 28 Б/△ (glTF), Draco ≈ 2.5 Б/△; 2 зураглал: JPG+PNG 1.75 Б/пикс, KTX2 0.72; GPU: RGBA8 10.6, KTX2 2.0 Б/пикс
  function web() {
    const tri = +P.tri * 1000, tx = +P.tex, c = !!P.comp, n = 6, net = +P.net, shellT = 40000, shellB = 2.5e6;
    const mB = (t) => t * (c ? 2.5 : 28), tB = (s) => s * s * (c ? 0.72 : 1.75), gB = (s) => s * s * (c ? 2.0 : 10.6);
    const total = shellB + n * (mB(tri) + tB(tx)), first = shellB + (P.lod ? n * (mB(20000) + tB(512)) : n * (mB(tri) + tB(tx)));
    const req = 0.15 * (1 + 3 * n), dec = (c ? 0.15 * n * tri / 1e6 + 0.05 * n * (tx / 4096) ** 2 : 0.03 * n * (tx / 4096) ** 2 * 4);
    const tFirst = req + first * 8 / (net * 1e6) + (P.lod ? dec * 0.1 : dec), tAll = req + total * 8 / (net * 1e6) + dec, gpu = (n * (tri * 28 + gB(tx)) + shellT * 28 + 4 * gB(2048)) / 1048576, tris = n * tri + shellT;
    return { total: total / 1048576, first: first / 1048576, tFirst, tAll, gpu, tris, ok: tFirst <= 5 && gpu <= 256 && tris <= 1.5e6 };
  }
  /* ---- люксийн өнгөт зураглал (өөрчлөгдөхөд л) ---- */
  const cmap = (E, out) => { const t = clamp(Math.log10(Math.max(1, E)) / Math.log10(600), 0, 1); _c.setHSL(0.66 - 0.66 * t, 0.85, 0.35 + 0.3 * t); out[0] = _c.r; out[1] = _c.g; out[2] = _c.b; };
  const _o = [0, 0, 0], _p = [0, 0, 0];
  function paintLux() {
    const heat = !!P.heat;
    for (const [g, hor] of [[floorG, 1], [backG, 0]]) { const pa = g.attributes.position.array, ca = g.attributes.color.array, n = pa.length / 3;
      for (let k = 0; k < n; k++) { if (!heat) { ca[k * 3] = hor ? 0.55 : 0.92; ca[k * 3 + 1] = hor ? 0.45 : 0.89; ca[k * 3 + 2] = hor ? 0.36 : 0.84; continue; }
        if (hor) { _p[0] = pa[k * 3]; _p[1] = 0; _p[2] = -pa[k * 3 + 1]; } else { _p[0] = pa[k * 3]; _p[1] = pa[k * 3 + 1] + 1.8; _p[2] = WZ; }
        cmap(Eall(_p, hor ? [0, 1, 0] : [0, 0, 1]), _o); ca[k * 3] = _o[0]; ca[k * 3 + 1] = _o[1]; ca[k * 3 + 2] = _o[2]; }
      g.attributes.color.needsUpdate = true; }
  }
  function layout() {
    geom();
    EX.forEach((e, i) => { const [x, z, w] = SL[S.slot[i]], o = EXG[i], q = G6[i];
      if (w) { o.g.position.set(x, q.c[1], z + 0.04); o.g.rotation.set(0, 0, 0); o.cap.position.set(x + e.w / 2 + 0.3, +P.hl, z + 0.03); o.cap.rotation.set(0, 0, 0); }
      else { o.g.position.set(x, 0, z); if (e.flat) { const sc = o.g.userData.sc; sc.scale.y = (+P.chH - 0.3) / 1; o.main.position.y = +P.chH - 0.28; o.g.userData.gl.position.y = +P.chH - 0.15; } o.cap.position.set(x, Math.min(+P.hl, 1.2), z + (e.flat ? 0.45 : 0.42)); o.cap.rotation.set(-0.6, 0, 0); }
      o.fx.position.set(q.f[0], q.f[1] - 0.22, q.f[2]);
      const ax = q.c[0] - q.f[0], ay = q.c[1] - q.f[1], az = q.c[2] - q.f[2], d = Math.hypot(ax, ay, az), hb = (BEAM[S.B[i]] || 24) / 2 * D2R, r = d * Math.tan(hb * 1.4);
      o.cn.position.set((q.f[0] + q.c[0]) / 2, (q.f[1] + q.c[1]) / 2, (q.f[2] + q.c[2]) / 2); _v.set(-ax, -ay, -az).normalize(); _q.setFromUnitVectors(_s3.set(0, 1, 0), _v); o.cn.quaternion.copy(_q); o.cn.scale.set(r, d, r);
      o.cn.material.opacity = clamp(S.I[i] / 25000, 0.015, 0.07); exL[i].pos = toW(q.c[0], q.c[1] + (w ? e.h / 2 + 0.35 : 1.25), q.c[2]); });
    wTrk.position.set(0, HR + 0.03, WZ + +P.rail); fTrk.position.set(0, HR + 0.03, -0.6 + (P.ftr === "vis" ? 1.2 : P.ftr === "far" ? -1.0 : 0.01));
    const e = sel(); spots.forEach((s, k) => { const j = k === 0 ? e : (e + 1) % 6, q = G6[j]; s.position.set(q.f[0], q.f[1] - 0.25, q.f[2]); s.target.position.set(q.c[0], q.c[1], q.c[2]); s.angle = Math.min(1.2, (BEAM[S.B[j]] || 24) * D2R * 0.9); s.intensity = clamp(S.I[j] / 500, 0.1, 3); });
    SLM.forEach((m, k) => { m.visible = SL[k][2] === EX[e].wall && !S.slot.includes(k); });
    paintLux(); labels();
  }
  function labels() { const L1 = lux(); EX.forEach((e, i) => exL[i].set(`${e.s}: ${nf(L1[i].E, 0)} лк${L1[i].ok ? " ✓" : ""}`)); }
  const sel = () => clamp(+P.ex | 0, 0, 5);
  /* ---- үзэгчийн урсгал (seeded, DT = 0.25 с, ×60) ---- */
  const A = { x: new Float32Array(NA), z: new Float32Array(NA), st: new Uint8Array(NA), tg: new Int8Array(NA), tm: new Float32Array(NA), seen: new Uint8Array(NA), id: new Int32Array(NA), sx: new Float32Array(NA), sz: new Float32Array(NA) };
  const C = { t: 0, k: 0, next: 0, served: 0, dmax: 0, tOver: 0, nOcc: [0, 0, 0, 0, 0, 0], occT: [0, 0, 0, 0, 0, 0], vmax: [0, 0, 0, 0, 0, 0] };
  function flowZero() { A.st.fill(0); C.t = 0; C.k = 0; C.next = 0; C.served = 0; C.dmax = 0; C.tOver = 0; for (let e = 0; e < 6; e++) { C.occT[e] = 0; C.vmax[e] = 0; } }
  function order(i) { const id = A.id[i], ok = (e) => !(A.seen[i] & (1 << e)) && hsh(S.seed, id, e + 11) > (P.route === "free" ? 0.25 : 0.1);
    let best = -1, bv = 1e9; for (let e = 0; e < 6; e++) { if (!ok(e)) continue; const v = P.route === "free" ? hsh(S.seed, id, e + 31) : SL[S.slot[e]][0] + (SL[S.slot[e]][2] ? 0 : 0.5); if (v < bv) { bv = v; best = e; } } return best; }
  function spot(i, e) { const id = A.id[i], [x, z, w] = SL[S.slot[e]], u = hsh(S.seed, id, e + 51) - 0.5, d = 1.1 + 0.6 * hsh(S.seed, id, e + 71);
    if (w) { A.sx[i] = x + u * 1.6; A.sz[i] = z + d; } else { const ph = Math.PI / 2 + u * 2.4; A.sx[i] = x + Math.cos(ph) * d; A.sz[i] = z + Math.sin(ph) * d; } }
  function fstep() {
    const dt = DTS, rate = +P.rate;
    while (C.t >= C.next && C.next < TRUN) { let f = -1; for (let i = 0; i < NA; i++) if (!A.st[i]) { f = i; break; } C.k++; C.next += -Math.log(1 - 0.999 * hsh(S.seed, S.rid, C.k)) * 3600 / rate;
      if (f >= 0) { A.st[f] = 1; A.id[f] = C.k; A.x[f] = DOOR[0] + 0.2; A.z[f] = DOOR[1] + (hsh(S.seed, C.k, 5) - 0.5) * 0.8; A.seen[f] = 0; A.tg[f] = -1; } }
    for (let e = 0; e < 6; e++) C.nOcc[e] = 0;
    for (let i = 0; i < NA; i++) { if (A.st[i] === 2) C.nOcc[A.tg[i]]++; }
    for (let i = 0; i < NA; i++) {
      const s = A.st[i]; if (!s) continue;
      if (s === 2) { A.tm[i] -= dt; if (A.tm[i] <= 0) { A.seen[i] |= 1 << A.tg[i]; const nx = order(i); if (nx < 0) { A.st[i] = 3; A.tg[i] = -1; } else { A.st[i] = 1; A.tg[i] = nx; spot(i, nx); } } continue; }
      if (s === 1 && A.tg[i] < 0) { const nx = order(i); if (nx < 0) { A.st[i] = 3; } else { A.tg[i] = nx; spot(i, nx); } }
      const tx = A.st[i] === 3 ? EXIT[0] + 0.3 : A.sx[i], tz = A.st[i] === 3 ? EXIT[1] : A.sz[i], v0 = 0.8 + 0.4 * hsh(S.seed, A.id[i], 3);
      let dx = tx - A.x[i], dz = tz - A.z[i]; const dl = Math.hypot(dx, dz);
      if (dl < 0.35) { if (A.st[i] === 3) { A.st[i] = 0; C.served++; continue; } A.st[i] = 2; const e = A.tg[i], att = EX[e].wall ? 1 : 0.8; A.tm[i] = 25 * att * Math.exp(0.5 * (hsh(S.seed, A.id[i], e + 91) * 2 - 1) * 1.6) * (C.nOcc[e] > 3 ? 0.6 : 1); continue; }
      let vx = dx / dl * v0, vz = dz / dl * v0;
      for (let j = 0; j < NA; j++) { if (j === i || !A.st[j]) continue; const ex = A.x[i] - A.x[j], ez = A.z[i] - A.z[j], d2 = ex * ex + ez * ez; if (d2 < 0.36 && d2 > 1e-6) { const d = Math.sqrt(d2), k = (0.6 - d) / d * 1.6; vx += ex * k; vz += ez * k; } }
      for (let e = 0; e < 6; e++) { const [ox, oz, w] = SL[S.slot[e]]; if (w) continue; const ex = A.x[i] - ox, ez = A.z[i] - oz, d = Math.hypot(ex, ez); if (d < 0.85 && d > 1e-6) { const k = (0.85 - d) / d * 3; vx += ex * k; vz += ez * k; } }
      const vl = Math.hypot(vx, vz), vm = 1.4; if (vl > vm) { vx *= vm / vl; vz *= vm / vl; }
      A.x[i] = clamp(A.x[i] + vx * dt, -6.8, 6.9); A.z[i] = clamp(A.z[i] + vz * dt, WZ + 0.3, 3.0);
    }
    // бөөгнөрөл: харах бүс ≈ 2.5 м² (сургалтын)
    let over = false; for (let e = 0; e < 6; e++) { const n = C.nOcc[e], d = n / ZA[e]; C.vmax[e] = Math.max(C.vmax[e], n); C.occT[e] += n * dt; if (d > C.dmax) C.dmax = d; if (d > 1.0) over = true; } if (over) C.tOver += dt;
    C.t += dt;
  }
  function drawAgents() {
    let k = 0; for (let i = 0; i < NA; i++) { if (!A.st[i]) continue; const crowd = A.st[i] === 2 && C.nOcc[A.tg[i]] / ZA[A.tg[i]] > 1.0;
      _v.set(A.x[i], 0.725, A.z[i]); _m4.makeTranslation(_v.x, _v.y, _v.z); bodyI.setMatrixAt(k, _m4); _m4.makeTranslation(_v.x, 1.57, _v.z); headI.setMatrixAt(k, _m4); bodyI.setColorAt(k, crowd ? cC : A.st[i] === 2 ? cV : cW); k++; }
    bodyI.count = headI.count = k; bodyI.instanceMatrix.needsUpdate = true; headI.instanceMatrix.needsUpdate = true; if (bodyI.instanceColor) bodyI.instanceColor.needsUpdate = true;
  }
  /* ---- оноо, тайлан ---- */
  function access() { const hc = +P.hc, hl = +P.hl, ch = +P.chH; return { hc: hc >= 1.35 && hc <= 1.6, hl: hl >= 1.0 && hl <= 1.3, ch: ch <= 0.9, ok: hc >= 1.35 && hc <= 1.6 && hl >= 1.0 && hl <= 1.3 && ch <= 0.9 }; }
  function ratioOk(Ls) { const ord = EX.map((_, i) => i).sort((a, b) => SL[S.slot[a]][0] - SL[S.slot[b]][0]); let m = 1; for (let k = 1; k < 6; k++) { const a = Ls[ord[k - 1]].E, b = Ls[ord[k]].E; m = Math.max(m, Math.max(a, b) / Math.max(1, Math.min(a, b))); } return m; }
  function score() {
    const Ls = lux(), gl = EX.map((_, i) => glare(i)), sg = sight(), W = web(), ac = access(), rt = ratioOk(Ls);
    const p = [["гэрэлтэлт", Ls.reduce((a, l) => a + (l.ok && l.U >= 0.33 ? 4 : 0), 0)], ["гялбаа/30°", (gl[0].gl ? 0 : 4) + (gl[2].gl ? 0 : 4) + (Math.abs(gl[0].a - 30) <= 5 ? 4 : 0)], ["тэнцвэр ≤ 3:1", rt <= 3 ? 8 : 0],
      ["хүртээмж", (ac.hc ? 4 : 0) + (ac.hl ? 4 : 0) + (ac.ch ? 4 : 0)], ["урсгал", S.fdone && C.tOver / TRUN <= 0.05 ? 16 : S.fdone && C.tOver / TRUN <= 0.15 ? 8 : 0], ["харах шугам", sg.filter((v) => v).length >= 5 ? 8 : 0], ["вэб төсөв", S.web && W.ok ? 20 : 0]];
    return { p, s: p.reduce((a, q) => a + q[1], 0), Ls, gl, sg, W, ac, rt };
  }
  const scoreHTML = () => { const s = score(); return `<br>Оноо: ${s.p.map((q) => `${q[0]} ${q[1]}`).join(" · ")} → <b>${s.s}/100</b>`; };
  function luxAct() {
    const R0 = score(); R0.Ls.forEach((l, i) => { const g = R0.gl[i]; X.row([EX[i].s, SLN[S.slot[i]], S.I[i], S.B[i] + "°", +l.E.toFixed(0), `${EX[i].lo}–${EX[i].hi}`, +l.U.toFixed(2), +g.a.toFixed(0), EX[i].glz ? (g.gl ? "гялбаатай" : "үгүй") : "—", l.ok && l.U >= 0.33 ? "✓" : "✗"]); });
    if (R0.Ls.every((l) => l.ok)) X.step(1); if (!R0.gl[0].gl && !R0.gl[2].gl) X.step(2);
    X.result(`<b>Люксметр (үзмэрийн төв ба 4 захын цэг):</b> ` + R0.Ls.map((l, i) => `${EX[i].s} ${nf(l.E, 0)} лк (U = ${nf(l.U, 2)})`).join("; ") + `. Хөрш үзмэрийн гэрэлтэлтийн харьцаа max ${nf(R0.rt, 1)}:1 ${R0.rt <= 3 ? "(≤ 3:1 — нүд дасахад хангалттай)" : "(&gt; 3:1 — харанхуй үзмэр рүү ороход нүд дасахгүй)"}. ` +
      `Ханын гэрлийн өнцөг босоо тэнхлэгээс ${nf(R0.gl[0].a, 0)}° (30° ± 5°), хүрээний сүүдэр ${nf(R0.gl[0].sh * 100, 0)} см; шилэн дээрх тусгал: зураг ${R0.gl[0].gl ? "<b>үзэгчийн нүдэнд ойно</b>" : "үгүй"}, гар бичмэлийн шүүгээ ${R0.gl[2].gl ? "<b>ойно</b>" : "үгүй"}.` + scoreHTML());
  }
  function webAct() { const W = web(); S.web = 1; if (W.ok) X.step(5);
    X.row(["Вэб", `${P.tri}k △ × 6`, `${P.tex}²`, P.comp ? "Draco+KTX2" : "шахалтгүй", +W.first.toFixed(1), +W.total.toFixed(1), +W.tFirst.toFixed(1), +W.gpu.toFixed(0), +(W.tris / 1e6).toFixed(2), W.ok ? "✓" : "✗"]);
    X.result(`<b>Вэб-3D төсөв (${+P.net} Мбит/с):</b> эхний харагдац ${nf(W.first, 1)} МБ → <b>${nf(W.tFirst, 1)} с</b>${P.lod ? " (LOD: эхлээд 20 мян. △ + 512² текстур)" : ""}; бүгд ${nf(W.total, 1)} МБ → ${nf(W.tAll, 1)} с; GPU санах ой ≈ <b>${nf(W.gpu, 0)} МБ</b> (гар утас ≤ 256), гурвалжин ${nf(W.tris / 1e6, 2)} сая (≤ 1.5). ` +
      `${P.comp ? "Draco торыг ~10×, KTX2 текстурыг татахад ~2.5×, GPU-д ~5× багасгана." : "Шахалтгүй PNG/JPG текстур GPU-д RGBA8 болж задрах тул санах ойг хамгийн их иднэ."} Архивын эх скан хэвээр — вэб хувилбар нь түгээлтийн LOD.` + scoreHTML()); }
  function repAct() { const R0 = score(), ac = R0.ac; X.step(4);
    X.result(`<b>Үзэсгэлэнгийн дүгнэлт.</b> Гэрэлтэлт: ${R0.Ls.filter((l) => l.ok).length}/6 зорилтот мужид. Хүртээмж: зургийн төв ${+P.hc} м ${ac.hc ? "✓" : "(1.35–1.6 м)"}, тайлбар ${+P.hl} м ${ac.hl ? "✓" : "(1.0–1.3 м — суугаа ба зогсоо үзэгч)"}, хэвтээ шүүгээ ${+P.chH} м ${ac.ch ? "✓" : "(≤ 0.9 м — тэргэнцэртэй үзэгч)"}. ` +
      `Хаалганаас харагдах үзмэр ${R0.sg.filter((v) => v).length}/6. Урсгал: ${S.fdone ? `${C.served} үзэгч, хамгийн их нягт ${nf(C.dmax, 2)} хүн/м², 1 хүн/м²-ээс их ${nf(C.tOver / 60, 1)} мин` : "загварчлаагүй"}.` + scoreHTML()); }
  /* ---- төлөв ---- */
  let S = null, dirty = true; const gT = gate(5);
  const fresh = (seed) => ({ seed, slot: [1, 3, 6, 7, 5, 8], I: [300, 300, 300, 300, 300, 300], B: ["24", "40", "24", "24", "24", "24"], rid: 0, frun: 0, fdone: 0, web: 0 });
  function drawBoard() {
    const R0 = score(), key = JSON.stringify([S.slot, S.I, S.B, P.rail, P.ftr, P.hc, P.hl, P.chH, Math.floor(C.t / 10), S.fdone, S.web, P.tri, P.tex, P.comp, P.lod, P.net, P.ex]); if (!drawKey(bd.scr, key)) return;
    bd.scr.set((c, W, H) => {
      c.fillStyle = "#fbfaf7"; c.fillRect(0, 0, W, H); txt(c, "Үзмэр · байрлал · E, лк (зорилт) · U · гялбаа", 16, 24, { f: F(20, 800) });
      R0.Ls.forEach((l, i) => { const y = 58 + i * 34, g = R0.gl[i]; c.fillStyle = i === sel() ? "#e0f2fe" : "#ffffff"; c.fillRect(10, y - 15, W - 20, 30);
        txt(c, EX[i].s, 18, y, { f: F(18, 800), mw: 190 }); txt(c, SLN[S.slot[i]], 215, y, { f: F(17, 600), mw: 90 });
        txt(c, `${nf(l.E, 0)} (${EX[i].lo}–${EX[i].hi})`, 310, y, { f: F(18, 800), c: l.ok ? "#15803d" : "#b91c1c", mw: 170 }); txt(c, `U ${nf(l.U, 2)}`, 490, y, { f: F(17, 700), c: l.U >= 0.33 ? "#0f172a" : "#b45309", mw: 90 });
        txt(c, `${nf(g.a, 0)}°${EX[i].glz ? (g.gl ? " гялбаа!" : " тусгалгүй") : ""}`, 590, y, { f: F(17, 700), c: g.gl ? "#b91c1c" : "#334155", mw: 200 }); txt(c, R0.sg[i] ? "харагдана" : "далд", 800, y, { f: F(17, 600), c: R0.sg[i] ? "#0f766e" : "#94a3b8", mw: 180 }); });
      // бөөгнөрлийн баганан диаграм
      const bx = 18, by = 290, bw = 460, bh = 170; txt(c, `Урсгал: ${nf(C.t / 60, 1)}/${TRUN / 60} мин · ${C.served} үзэгч · max ${nf(C.dmax, 2)} хүн/м²`, bx, by - 14, { f: F(18, 800), mw: 470 });
      c.strokeStyle = "#cbd5e1"; c.strokeRect(bx, by, bw, bh); const yL = by + bh - bh * 1.0 / 2.0; c.strokeStyle = "#dc2626"; c.setLineDash([8, 6]); c.beginPath(); c.moveTo(bx, yL); c.lineTo(bx + bw, yL); c.stroke(); c.setLineDash([]);
      EX.forEach((e, i) => { const d = C.vmax[i] / ZA[i], h = clamp(d / 2.0, 0, 1) * bh, x = bx + 12 + i * (bw - 24) / 6; c.fillStyle = d > 1 ? "#dc2626" : "#0d9488"; c.fillRect(x, by + bh - h, (bw - 24) / 6 - 14, h); txt(c, e.s.slice(0, 7), x, by + bh + 16, { f: F(16, 600), mw: (bw - 24) / 6 - 4 }); });
      txt(c, "1 хүн/м²", bx + bw - 6, yL - 12, { f: F(16, 700), c: "#dc2626", a: "right", halo: "#fbfaf7" });
      const Wb = R0.W, x2 = 520; txt(c, "Вэб-3D төсөв", x2, by - 14, { f: F(18, 800) });
      [[`Эхний харагдац: ${nf(Wb.first, 1)} МБ → ${nf(Wb.tFirst, 1)} с`, Wb.tFirst <= 5], [`Нийт татах: ${nf(Wb.total, 1)} МБ (${nf(Wb.tAll, 1)} с)`, true], [`GPU санах ой: ${nf(Wb.gpu, 0)} МБ (≤ 256)`, Wb.gpu <= 256], [`Гурвалжин: ${nf(Wb.tris / 1e6, 2)} сая (≤ 1.5)`, Wb.tris <= 1.5e6]].forEach(([s, ok], k) => txt(c, s, x2, by + 20 + k * 36, { f: F(18, 700), c: ok ? "#0f172a" : "#b91c1c", mw: W - x2 - 16 }));
      const ac = R0.ac; txt(c, `Хүртээмж: зураг ${+P.hc} м ${ac.hc ? "✓" : "✗"} · тайлбар ${+P.hl} м ${ac.hl ? "✓" : "✗"} · шүүгээ ${+P.chH} м ${ac.ch ? "✓" : "✗"}`, 16, H - 56, { f: F(18, 700), mw: W - 32 });
      txt(c, `Харьцаа max ${nf(R0.rt, 1)}:1 · Оноо ${R0.s}/100`, 16, H - 22, { f: F(19, 800), c: "#7c2d12", mw: W - 32 });
    });
  }
  function status() { return `${EX[sel()].s} · ${SLN[S.slot[sel()]]} · ${S.frun ? `урсгал ${nf(C.t / 60, 1)} мин ▶` : "сонгосон"}`; }
  const I = {
    title: "Виртуал үзэсгэлэн: консервацийн гэрэлтүүлэг, үзэгчийн урсгал, хүртээмж, вэб-3D төсөв",
    goal: "Хоосон танхимд 6 зохиомол үзмэрийг байрлуулж (хана/шал), мэдрэг чанарт нь тохирох <b>гэрэлтэлт (50 ба 200 лк)</b>, жигд байдал U ≥ 0.33 (≤ 3:1), хөрш үзмэрийн харьцаа ≤ 3:1-ийг хангаж, шилтэй үзмэр дээр <b>тусгалын гялбаагүй</b> (30°-ийн дүрэм) гэрэлтүүл; " +
      "суугаа/зогсоо үзэгчид тохирох өндрийг сонгож, seeded <b>үзэгчийн урсгалаар</b> 1 хүн/м²-ээс их бөөгнөрлийг хугацааны ≤ 5 % болго; танхимыг вэбд <b>≤ 5 с-д</b> ачаалагдах 3D хувилбар болгож төсөвт багтаа.",
    kit: ["Танхимын 1:13 загвар, үзмэрийн тавцан, хэвтээ ба босоо шүүгээ", "Трекийн LED прожектор (10°/24°/40° линз, бүдгэрүүлэгч)", "Люксметр, UV хэмжигч", "Тайлбарын хавтан", "3D скан (glTF), Draco ба KTX2 хувиргагч, сүлжээний хурдны профайл"],
    theory: "<p><b>Цэгэн гэрлийн хууль:</b> E = I(γ)·cosθ/d²; I(γ) = I₀·0.5^((γ/(β/2))²) — β нь хагас эрчмийн цацрагийн өнцөг (энд ойсон гэрэлгүй, шууд тусгал + хөрш прожекторын тусгал). Жигд байдал U = E_min/E_max (төв + 4 зах; ≥ 0.33, өөрөөр хэлбэл ≤ 3:1) — өндөр зурагт гэрлийг төвөөс бага зэрэг доош чиглүүлж дээд/доод захын зөрүүг багасгана. " +
      "<b>CIE 157:2004 / ISO 11799</b>-ийн зарчим: өндөр ба дунд мэдрэг (будаг, нэхмэл, цаас, будагтай мод) — 50 лк, бага мэдрэг (шавар, ясан эдлэл) — 200 лк, мэдрэг биш (чулуу, металл) — харааны тав тухаар (≤ 300 лк). Хөрш үзмэрийн харьцаа ≤ 3:1 — нүдний дасал.</p>" +
      "<p><b>30°-ийн дүрэм:</b> ханын үзмэрийн төв рүү чиглэсэн гэрэл босоо тэнхлэгээс ≈ 30°: бага өнцөгт хүрээний сүүдэр (сүүдрийн урт = гүн/tanα), их өнцөгт прожекторын толин дүрс F′ (ханаар толилсон) → үзэгчийн нүд (1.1–1.75 м, 1–3 м зайд) шугам шилэн дээр тусаж <b>гялбаа</b> үүсгэнэ, үзэгч өөрийн сүүдрийг үзмэр дээр унагана. Хэвтээ шүүгээнд прожекторыг үзэгчийн талд байрлуулна.</p>" +
      "<p><b>Урсгал:</b> seeded Пуассоны ирэлт (λ хүн/ц), агент бүр маршрутын дагуу (тогтоосон эсвэл чөлөөт), харилцан түлхэлт, саадаас зайлсхийлт, лог-хэвийн үзэх хугацаа (медиан ≈ 25 с). Харах бүс ≈ 3–3.5 м² — нягт &gt; 1 хүн/м² бол бөөгнөрөл. " +
      "<b>Хүртээмж</b> (сургалтын утга): зургийн төв 1.35–1.6 м, тайлбарын төв 1.0–1.3 м, хэвтээ шүүгээ ≤ 0.9 м. <b>Вэб-3D:</b> glTF тор ≈ 28 Б/△, Draco ≈ 2.5 Б/△; текстур GPU-д RGBA8 4 Б/пикс × 1.33 (mipmap), KTX2 (BC7/ASTC) ≈ 1 Б/пикс; хугацаа = хүсэлт·RTT + байт·8/хурд + задлах. Коэффициентүүд — сургалтын утга.</p>",
    safety: "Бодит танхимд прожекторыг тохируулахдаа шатыг хоёр хүн барих, гэрэлтэлтийг үзмэр дээр бус ижил өндрийн самбар дээр хэмжинэ; халогеныг LED-ээр сольж UV ба дулааныг бууруул. " +
      "Үзэгчийн урсгалд яаралтай гарцыг хаахгүй, гарцын өргөнийг хадгал; шилэн шүүгээний ирмэгийг хамгаалж, хүүхдийн өндрийг тооц.",
    steps: ["Үзмэрийг сонгож байрлалыг нь (цэнхэр цагираг) тогтоо", "Прожекторын хүч I, цацрагийн өнцөг, трекийн зай → «Люксметр»", "Шилтэй үзмэр дээр гялбаагүй, 30° орчим болгох", "Өндрүүдийг тохируулж «Урсгал загварчлах»", "«Дүгнэлт»", "«Вэб төсөв» — ≤ 5 с, ≤ 256 МБ"],
    params: [
      { k: "ex", n: "Үзмэр", opts: EX.map((e, i) => [String(i), e.s]), v: "0" },
      { k: "slot", n: "Байрлал", opts: SLN.map((s, i) => [String(i), s]), v: "1" },
      { k: "I", n: "Прожекторын хүч I₀", u: "кд", min: 50, max: 3000, step: 10, v: 300 },
      { k: "beam", n: "Цацрагийн өнцөг β", opts: [["10", "10° (нарийн)"], ["24", "24° (дунд)"], ["40", "40° (өргөн)"]], v: "24" },
      { k: "rail", n: "Ханын трек — хананаас зай", u: "м", min: 0.3, max: 2.5, step: 0.05, v: 0.6 },
      { k: "aim", n: "Ханын гэрэл: төвөөс доош чиглүүлэх", u: "м", min: 0, max: 0.6, step: 0.05, v: 0 },
      { k: "ftr", n: "Шалны үзмэрийн трек", opts: [["vis", "Үзэгчийн тал (+1.2 м)"], ["top", "Яг дээр"], ["far", "Цаад тал (−1.0 м)"]], v: "top" },
      { k: "hc", n: "Зургийн төвийн өндөр", u: "м", min: 1.2, max: 1.9, step: 0.05, v: 1.75 },
      { k: "hl", n: "Тайлбарын өндөр", u: "м", min: 0.8, max: 1.7, step: 0.05, v: 1.5 },
      { k: "chH", n: "Хэвтээ шүүгээний өндөр", u: "м", min: 0.7, max: 1.1, step: 0.05, v: 1.0 },
      { k: "rate", n: "Үзэгч", u: "хүн/ц", min: 60, max: 600, step: 20, v: 300 },
      { k: "route", n: "Маршрут", opts: [["fixed", "Тогтоосон (зүүнээс баруун)"], ["free", "Чөлөөт"]], v: "free" },
      { k: "heat", n: "Люксийн өнгөт зураглал", bool: true, v: false },
      { k: "tri", n: "Үзмэр бүрийн тор", u: "мян. △", opts: [["50", "50 мян."], ["200", "200 мян."], ["1000", "1 сая"]], v: "1000" },
      { k: "tex", n: "Текстур", opts: [["1024", "1K"], ["2048", "2K"], ["4096", "4K"]], v: "4096" },
      { k: "comp", n: "Draco + KTX2 шахалт", bool: true, v: false },
      { k: "lod", n: "LOD (эхлээд бүдүүвч)", bool: true, v: false },
      { k: "net", n: "Сүлжээ", u: "Мбит/с", opts: [["3", "3 (3G)"], ["15", "15 (4G)"], ["50", "50 (Wi-Fi)"]], v: "15" },
    ],
    actions: [{ k: "lux", n: "Люксметр", pri: true, icon: "eye" }, { k: "flow", n: "Урсгал загварчлах", icon: "play" }, { k: "web", n: "Вэб төсөв", icon: "rec" }, { k: "rep", n: "Дүгнэлт", icon: "plus" }, { k: "new", n: "Шинэ үзэгчид", icon: "shuffle" }],
    chart: { x: "Хугацаа, мин", y: "Үзэж буй хүн (бүх үзмэр)", series: [{ n: "Үзэж буй", c: "#0d9488" }, { n: "Хамгийн их нягт ×10", c: "#dc2626" }] },
    cols: ["Үзмэр", "Байрлал", "I₀, кд / △", "β / текстур", "E, лк / эхний МБ", "Зорилт / нийт МБ", "U / с", "α° / GPU МБ", "Гялбаа / сая △", "Дүн"],
    view: { pos: [0.9, 9.6, 14.6], target: [0.7, 0.6, -0.9] },
    reset() { const sd0 = S?.seed || 4711; S = fresh(sd0); flowZero(); X.setParam("ex", "0"); X.setParam("slot", String(S.slot[0])); X.setParam("I", S.I[0]); X.setParam("beam", S.B[0]); layout(); drawAgents(); X.plotClear(); X.result(null); dirty = true; drawBoard(); setL(lbl, status()); },
    onParam(k) {
      const e = sel();
      if (k === "ex") { X.setParam("slot", String(S.slot[e])); X.setParam("I", S.I[e]); X.setParam("beam", S.B[e]); }
      else if (k === "slot") { const s = clamp(+P.slot | 0, 0, SL.length - 1);
        if (SL[s][2] !== EX[e].wall) { X.setParam("slot", String(S.slot[e])); X.note(`${EX[e].s} ${EX[e].wall ? "хананд" : "шалан дээр"} л байрлана`, true); }
        else { const o = S.slot.indexOf(s); if (o >= 0 && o !== e) S.slot[o] = S.slot[e]; S.slot[e] = s; X.step(0); } }
      else if (k === "I") S.I[e] = clamp(Math.round(+P.I), 50, 3000);
      else if (k === "beam") S.B[e] = pick(P.beam, ["10", "24", "40"], "24");
      if (k !== "rate" && k !== "route" && k !== "tri" && k !== "tex" && k !== "comp" && k !== "lod" && k !== "net") layout();
      dirty = true;
    },
    onAction(k) {
      if (k === "lux") luxAct();
      else if (k === "flow") { if (S.frun) { S.frun = 0; X.note("Урсгалыг зогсоов"); } else { S.rid++; flowZero(); S.frun = 1; S.fdone = 0; X.plotClear(); X.note(`Урсгал: ${+P.rate} хүн/ц, 30 мин (×60 хурдан)`); } }
      else if (k === "web") webAct(); else if (k === "rep") repAct();
      else if (k === "new") { S.seed = nextSeed(S.seed); S.rid++; flowZero(); S.frun = 0; S.fdone = 0; drawAgents(); X.plotClear(); X.note("Шинэ үзэгчдийн үр " + S.seed); }
      dirty = true;
    },
    tick(dt) {
      dt = Math.min(dt, 0.05);
      if (S.frun) { const n = Math.min(12, Math.round(dt * 60 / DTS)); for (let s = 0; s < n && C.t < TRUN; s++) { const m0 = Math.floor(C.t / 30); fstep(); if (Math.floor(C.t / 30) > m0) { let v = 0; for (let e = 0; e < 6; e++) v += C.nOcc[e]; X.plot(0, +(C.t / 60).toFixed(2), v); X.plot(1, +(C.t / 60).toFixed(2), +(C.dmax * 10).toFixed(1)); } }
        drawAgents(); if (C.t >= TRUN) { S.frun = 0; S.fdone = 1; X.step(3); X.row(["Урсгал", P.route === "free" ? "чөлөөт" : "тогтоосон", +P.rate, "хүн/ц", C.served, "үзэгч", +C.dmax.toFixed(2), "хүн/м²", +(C.tOver / 60).toFixed(1), C.tOver / TRUN <= 0.05 ? "✓" : "✗"]); X.note(`Урсгал дууслаа: ${C.served} үзэгч, max ${nf(C.dmax, 2)} хүн/м², 1 хүн/м²-ээс их ${nf(C.tOver / TRUN * 100, 0)} % хугацаа`, C.tOver / TRUN > 0.05); }
        dirty = true; }
      if (gT(dt) && dirty) { dirty = false; drawBoard(); setL(lbl, status()); }
    },
    read() { const L1 = lux(), e = sel(), g = glare(e); return [["Сонгосон", EX[e].s], ["E (зорилт)", `${nf(L1[e].E, 0)} (${EX[e].lo}–${EX[e].hi})`, "лк"], ["Жигд байдал U", nf(L1[e].U, 2)], ["Гэрлийн өнцөг (босооноос)", nf(g.a, 0), "°"], ["Урсгал", `${nf(C.t / 60, 1)} мин, ${C.served} хүн`], ["Нягт max", nf(C.dmax, 2), "хүн/м²"]]; },
    busy: () => !!S.frun,
    snap: () => { const ag = []; for (let i = 0; i < NA; i++) if (A.st[i]) ag.push(A.id[i], +A.x[i].toFixed(2), +A.z[i].toFixed(2), A.st[i], A.tg[i], +A.tm[i].toFixed(1), A.seen[i]);
      return { seed: S.seed, slot: S.slot.slice(), I: S.I.slice(), B: S.B.slice(), rid: S.rid, frun: S.frun, fdone: S.fdone, web: S.web, c: [+C.t.toFixed(2), C.k, +C.next.toFixed(2), C.served, +C.dmax.toFixed(3), +C.tOver.toFixed(1)], vmax: C.vmax.slice(), ag }; },
    load(o) {
      if (!o || typeof o !== "object") return; const seed = seedOf(o.seed), sch = seed !== S.seed; S.seed = seed;
      const lk0 = [S.slot.join(), S.I.join(), S.B.join()].join("|");
      const sl = arrOf(o.slot, 6, (v) => clamp(Math.round(fin(+v, 0)), 0, SL.length - 1)); if (sl.length === 6 && new Set(sl).size === 6 && sl.every((s, i) => SL[s][2] === EX[i].wall)) S.slot = sl;
      const Iv = arrOf(o.I, 6, (v) => num(v, 50, 3000, 300)); if (Iv.length === 6) S.I = Iv; const Bv = arrOf(o.B, 6, (v) => pick(String(v), ["10", "24", "40"], "24")); if (Bv.length === 6) S.B = Bv;
      S.frun = o.frun ? 1 : 0; S.fdone = o.fdone ? 1 : 0; S.web = o.web ? 1 : 0; const rid = clamp(Math.round(fin(+o.rid, 0)), 0, 1e9);
      // хамтын горим: дагагч урсгалыг өөрөө үргэлжлүүлнэ (×60 хурдад сүлжээний саатал 3–12 с) — зөвхөн шинэ гүйлт (rid, seed),
      // их зөрүү (> 30 с) эсвэл удирдагч зогссон үед л агентуудыг удирдагчийнхаар солино
      const c = Array.isArray(o.c) ? o.c : [], tL = num(c[0], 0, TRUN, 0), dT = Math.abs(tL - C.t);
      if (sch || rid !== S.rid || dT > 30 || (!S.frun && dT > 0.01)) { S.rid = rid; flowZero(); C.t = num(c[0], 0, TRUN, 0); C.k = clamp(Math.round(fin(+c[1], 0)), 0, 1e6); C.next = num(c[2], 0, 1e6, 0); C.served = clamp(Math.round(fin(+c[3], 0)), 0, 1e6); C.dmax = num(c[4], 0, 100, 0); C.tOver = num(c[5], 0, TRUN, 0);
        const vm = arrOf(o.vmax, 6, (v) => clamp(Math.round(fin(+v, 0)), 0, NA)); vm.forEach((v, e) => (C.vmax[e] = v));
        const ag = Array.isArray(o.ag) ? o.ag.slice(0, NA * 7) : []; A.st.fill(0); for (let i = 0, k = 0; k + 6 < ag.length && i < NA; k += 7, i++) { const st = clamp(Math.round(fin(+ag[k + 3], 0)), 0, 3); if (!st) continue; A.id[i] = clamp(Math.round(fin(+ag[k], 1)), 1, 1e6); A.x[i] = num(ag[k + 1], -6.8, 6.9, 0); A.z[i] = num(ag[k + 2], WZ + 0.3, 3, 0); A.st[i] = st;
          A.tg[i] = clamp(Math.round(fin(+ag[k + 4], -1)), -1, 5); if (A.st[i] === 2 && A.tg[i] < 0) A.st[i] = 1; A.tm[i] = num(ag[k + 5], 0, 600, 0); A.seen[i] = clamp(Math.round(fin(+ag[k + 6], 0)), 0, 63); if (A.tg[i] >= 0) spot(i, A.tg[i]); } }
      const e = sel(); X.setParam("slot", String(S.slot[e])); X.setParam("I", S.I[e]); X.setParam("beam", S.B[e]);
      if ([S.slot.join(), S.I.join(), S.B.join()].join("|") !== lk0) layout(); drawAgents(); dirty = true;
    },
    dispose() { ringG.dispose(); slM.dispose(); bodyI.geometry.dispose(); headI.geometry.dispose(); bodyI.material.dispose(); headI.material.dispose(); [paintT, textT, pageT].forEach((t) => t.dispose()); spots.forEach((s) => s.dispose?.()); },
  };
  S = fresh(4711); return I;
};

/* ======================= recon — балгасаас нотолгоонд суурилсан виртуал сэргээлт ======================= */
M.recon = (X) => {
  const P = X.p, K = 0.3, SC0 = [-2.5, 0, 0.7], PWD = 1024, PHT = 680, PX = 512, PY = 340;
  const LV = [null, { n: "1 — байрандаа хадгалагдсан (in situ)", c: "#1d4ed8" }, { n: "2 — археологийн олдвор (унасан хэсэг)", c: "#16a34a" }, { n: "3 — архивын баримт (гэрэл зураг)", c: "#eab308" }, { n: "4 — аналоги (ижил үеийн барилга)", c: "#f97316" }, { n: "5 — таамаг (харьцааны дүрэм)", c: "#dc2626" }];
  const CMP = ["Суурь тавцан", "Баганын суурь чулуу", "Багана", "Тагт толгой (бракет)", "Дам нуруу, дүнз", "Дээврийн хэлбэр, налуу", "Оройн чимэглэл", "Хана, хаалга, цонх"];
  const REAL = ["#a8a29e", "#78716c", "#8b1e1e", "#1e5e4a", "#7c2d12", "#4b5563", "#ca8a04", "#cdb48c"];
  const site = new T.Group(); site.position.set(SC0[0], SC0[1], SC0[2]); site.scale.setScalar(K); X.g.add(site);
  // ---- газар, балгас ----
  const [gcv, gc] = canvas(512, 512); { const nz = vnoise(99); const im = gc.createImageData(512, 512); for (let j = 0; j < 512; j++) for (let i = 0; i < 512; i++) { const v = nz(i / 24, j / 24) * 0.6 + nz(i / 6, j / 6) * 0.4, k = (j * 512 + i) * 4; im.data[k] = 120 + v * 60; im.data[k + 1] = 112 + v * 50; im.data[k + 2] = 70 + v * 30; im.data[k + 3] = 255; } gc.putImageData(im, 0, 0); }
  const gT0 = ctex(gcv); gT0.wrapS = gT0.wrapT = T.RepeatWrapping; gT0.repeat.set(3, 2);
  const ground = new T.Mesh(new T.PlaneGeometry(44, 26), own(X, "#ffffff", { r: 0.95, map: gT0 })); ground.rotation.x = -Math.PI / 2; site.add(ground); ground.receiveShadow = true;
  X.tag(ground, "Балгасын талбай (зохиомол): шавар-шороон тавцан, баганын суурь чулуу, унасан мод, ваарын хэлтэрхий");
  const matC = CMP.map((_, i) => own(X, REAL[i], { r: i === 6 ? 0.4 : 0.75, m: i === 6 ? 0.5 : 0 }));
  matC[5].side = T.DoubleSide;
  let platform = null;
  const baseI = new T.InstancedMesh(new T.CylinderGeometry(0.5, 0.56, 0.22, 16), matC[1], 40); baseI.count = 0; site.add(baseI); X.tag(baseI, "Баганын суурь чулуу (байрандаа) — төвийг тахеометрээр хэмжинэ, ховилын Ø → баганын D");
  const colI = new T.InstancedMesh(new T.CylinderGeometry(1, 1, 1, 14), matC[2], 40); colI.count = 0; site.add(colI);
  const brkI = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), matC[3], 40); brkI.count = 0; site.add(brkI);
  const beamI = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), matC[4], 20); beamI.count = 0; site.add(beamI);
  const panI = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), matC[7], 30); panI.count = 0; site.add(panI);
  const ornG = new T.ConeGeometry(0.35, 1.2, 10), orn = [0, 1].map(() => { const m = new T.Mesh(ornG, matC[6]); site.add(m); return m; });
  const ridge = new T.Mesh(new T.BoxGeometry(1, 0.35, 0.35), matC[6]); site.add(ridge);
  let roof = null;
  // унасан хэсгүүд: баганын 2 хэсэг, тагт толгой, оройн чимэглэл; ваарын хэлтэрхий (InstancedMesh)
  const fragM = own(X, "#6b3a1e", { r: 0.85 }), drumG = new T.CylinderGeometry(1, 1, 1, 14), drums = [0, 1].map(() => { const m = new T.Mesh(drumG, fragM); site.add(m); X.tag(m, "Унасан баганын хэсэг (Ø хэмжиж суурийн ховилтой тулгана)"); return m; });
  const brkF = new T.Mesh(new T.BoxGeometry(0.7, 0.45, 0.7), own(X, "#3f5f4f", { r: 0.8 })); site.add(brkF); X.tag(brkF, "Унасан тагт толгойн хэсэг (будгийн ул мөртэй)");
  const ornF = new T.Mesh(new T.ConeGeometry(0.3, 0.7, 8), own(X, "#a16207", { r: 0.6, m: 0.3 })); site.add(ornF); X.tag(ornF, "Оройн чимэглэлийн хэлтэрхий (шавар, паалантай)");
  const NTI = LOW() ? 60 : 140, tileI = new T.InstancedMesh(new T.BoxGeometry(0.32, 0.04, 0.24), own(X, "#57534e", { r: 0.9 }), NTI); site.add(tileI); X.tag(tileI, "Дээврийн ваарын хэлтэрхий — дээврийн материалын нотолгоо");
  const camG = new T.Group(); site.add(camG); const camB = X.rbox(0.9, 0.6, 0.6, 0.06, "#111827", { r: 0.5 }); camB.position.y = -0.3; camG.add(camB); const camL = X.cyl(0.2, 0.24, 0.5, "#374151"); camL.rotation.x = Math.PI / 2; camL.position.z = -0.5; camG.add(camL);
  X.tag(camB, "Таамагласан камерын байрлал (архивын зураг авсан цэг) — азимут, зай, өндөр");
  const camLine = segLines(X, "#0ea5e9", 4, 0.9); site.add(camLine.line);
  const bd = board(X, 6.0, 3.5, { px: 1100, y: 0.9 }); X.add(bd.g, 4.3, 0, -2.3, -0.42); X.tag(bd.g, "Архивын гэрэл зураг + загварын контур, тооцооны самбар");
  const lbl = X.label("", [SC0[0], 4.6, SC0[2]], { cls: "big" });

  /* ---- үнэн загвар (seed) ба балгас ---- */
  let TM = null, G = null; const [phcv, phc] = canvas(PWD, PHT);
  function gen() {
    const r = rng(S.seed), nx = r() < 0.5 ? 3 : 5, nz = r() < 0.55 ? 2 : 3, b0 = 4.2 + r() * 1.0, b1 = b0 * (0.72 + r() * 0.13), b2 = b1 * (0.85 + r() * 0.1), d = b1 * (0.9 + r() * 0.15);
    const half = nx === 3 ? [b0 / 2, b0 / 2 + b1] : [b0 / 2, b0 / 2 + b1, b0 / 2 + b1 + b2], xs = half.map((v) => -v).reverse().concat(half), zs = []; for (let k = 0; k <= nz; k++) zs.push((k - nz / 2) * d);
    const H = b0 * (0.78 + r() * 0.16), D = H / (9 + r() * 2), az = r() < 0.7 ? 25 + r() * 30 : 125 + r() * 30;
    TM = { nx, nz, xs, zs, D, H, hb: 0.55 + r() * 0.25, rise: 0.26 + r() * 0.1, ovh: 1.0 + r() * 0.6, hp: 0.8 + r() * 0.6, m: 1.3 + r() * 0.7, brk: r() < 0.6, orn: r() < 0.5,
      cam: { az, d: 34 + r() * 20, h: r() < 0.2 ? 6 + r() * 3 : 1.6 + r() * 2.6, f: 35 + r() * 30 } };
    TM.front = TM.cam.az < 90; TM.truth = [1, 1, 2, TM.brk ? 2 : 4, 4, 3, TM.orn ? 2 : 5, TM.front ? 3 : 4];
    // суурийн чулуу: 15 % алга, 12 % шилжсэн; 4 булан үлдэнэ
    // нүд бүр: 0 байрандаа, 1 алга, 2 шилжсэн; тэнхлэг бүрт ≥ 2 байрандаа суурь үлдэнэ (торыг тодорхойлох боломжтой)
    const cell = [], ok = (i, k) => cell[i * zs.length + k].st === 0, cnt = (i, k) => { let a = 0, b = 0; for (let q = 0; q < zs.length; q++) a += ok(i, q); for (let q = 0; q < xs.length; q++) b += ok(q, k); return Math.min(a, b); };
    xs.forEach((x, i) => zs.forEach((z, k) => { const corner = (i === 0 || i === xs.length - 1) && (k === 0 || k === zs.length - 1), u = r(); cell.push({ i, k, st: corner ? 0 : u < 0.15 ? 1 : u < 0.27 ? 2 : 0, a: r() * TAU, dd: 0.35 + r() * 0.45, s: 1.01 + r() * 0.03 }); }));
    for (const c of cell) if (c.st && cnt(c.i, c.k) < 2) c.st = 0;
    if (!cell.some((c) => c.st === 2)) { const c = cell.find((q) => q.st === 0 && q.i > 0 && q.i < xs.length - 1 && cnt(q.i, q.k) >= 3); if (c) c.st = 2; }
    const bases = cell.filter((c) => c.st !== 1).map((c) => { const dis = c.st === 2; return { x: xs[c.i] + (dis ? Math.cos(c.a) * c.dd : 0), z: zs[c.k] + (dis ? Math.sin(c.a) * c.dd : 0), dis, sock: TM.D * c.s }; });
    const rm = rng(S.seed + 77); bases.forEach((b) => { b.mx = b.x + rm.g() * 0.012; b.mz = b.z + rm.g() * 0.012; b.ms = b.sock + rm.g() * 0.005; });
    const drumL = [TM.H * (0.3 + r() * 0.12), TM.H * (0.24 + r() * 0.12)], tiles = []; for (let k = 0; k < NTI; k++) { const a = r() * TAU, rr = 0.6 + r() * 0.5; tiles.push([Math.cos(a) * (xs[xs.length - 1] + TM.m) * rr * 1.2, Math.sin(a) * (zs[zs.length - 1] + TM.m) * rr * 1.25, r() * TAU]); }
    G = { bases, drumL, tiles };
    // балгасын 3D
    if (platform) { site.remove(platform); platform.geometry.dispose(); }
    const Wp = 2 * (xs[xs.length - 1] + TM.m), Dp = 2 * (zs[zs.length - 1] + TM.m); platform = new T.Mesh(rboxG(Wp, TM.hp, Dp), matC[0]); site.add(platform); X.tag(platform, `Шавар-шороон суурь тавцан (байрандаа): ${nf(Wp, 1)} × ${nf(Dp, 1)} м, өндөр ${nf(TM.hp, 2)} м`);
    platform.castShadow = platform.receiveShadow = true;
    bases.forEach((b, i) => { _m4.makeTranslation(b.x, TM.hp + 0.11, b.z); baseI.setMatrixAt(i, _m4); }); baseI.count = bases.length; baseI.instanceMatrix.needsUpdate = true;
    tiles.forEach((t, i) => { _q.setFromAxisAngle(_s3.set(0, 1, 0), t[2]); _m4.compose(_v.set(t[0], 0.03, t[1]), _q, _s3.set(1, 1, 1)); tileI.setMatrixAt(i, _m4); }); tileI.instanceMatrix.needsUpdate = true;
    ornF.visible = TM.orn; brkF.visible = TM.brk; fragHome(); drawPhoto();
  }
  function rboxG(w, h, d) { const g = new T.BoxGeometry(w, h, d, 6, 2, 6), p = g.attributes.position, nz = vnoise(S.seed + 3); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (y > 0) { const e = 0.25 * nz(x * 0.6, z * 0.6); p.setY(i, y - e * (Math.abs(x) > w / 2 - 0.1 || Math.abs(z) > d / 2 - 0.1 ? 1.4 : 0.4)); } } g.translate(0, h / 2, 0); g.computeVertexNormals(); return g; }
  // унасан хэсгүүдийн анхны (балгас дахь) байрлал
  const fragA = [new T.Vector3(), new T.Vector3(), new T.Vector3(), new T.Vector3()], fragB = fragA.map(() => new T.Vector3()), fqA = fragA.map(() => new T.Quaternion()), fqB = fragA.map(() => new T.Quaternion());
  function fragHome() {
    const x1 = TM.xs[TM.xs.length - 1] + TM.m + 1.6, z1 = TM.zs[TM.zs.length - 1] + TM.m;
    fragA[0].set(x1, TM.D, z1 * 0.3); fragA[1].set(x1 + 0.6, TM.D, -z1 * 0.4); fragA[2].set(-x1, 0.23, z1 * 0.5); fragA[3].set(-x1 + 0.5, 0.35, -z1 * 0.2);
    _q.setFromAxisAngle(_s3.set(0, 0, 1), Math.PI / 2); fqA[0].copy(_q); _q.setFromAxisAngle(_s3.set(1, 0, 0), Math.PI / 2); fqA[1].copy(_q); fqA[2].identity(); _q.setFromAxisAngle(_s3.set(0, 0, 1), 1.2); fqA[3].copy(_q);
    fragPose(S.ana ? 1 : 0);
  }
  function fragPose(t) {
    const e = t * t * (3 - 2 * t), cx = UM ? UM.xs[0] : TM.xs[0], cz = UM ? UM.zs[UM.zs.length - 1] : TM.zs[TM.zs.length - 1], hp = TM.hp, l0 = G.drumL[0];
    fragB[0].set(cx, hp + l0 / 2, cz); fragB[1].set(cx, hp + l0 + G.drumL[1] / 2, cz); fqB[0].identity(); fqB[1].identity();
    const top = hp + (UM ? UM.H : TM.H); fragB[2].set(cx, top + 0.23, cz); fqB[2].identity(); fragB[3].set(UM ? -UM.Lr : 0, UM ? UM.yr + 0.6 : top + 4, 0); fqB[3].identity();
    drums.forEach((m, i) => { m.position.lerpVectors(fragA[i], fragB[i], e); m.quaternion.copy(fqA[i]).slerp(fqB[i], e); m.scale.set(TM.D / 2, G.drumL[i], TM.D / 2); });
    brkF.position.lerpVectors(fragA[2], fragB[2], e); brkF.quaternion.copy(fqA[2]).slerp(fqB[2], e); ornF.position.lerpVectors(fragA[3], fragB[3], e); ornF.quaternion.copy(fqA[3]).slerp(fqB[3], e);
  }
  /* ---- параметрт загвар ---- */
  function model(m) {
    const Wc = m.xs[m.xs.length - 1] - m.xs[0], Dc = m.zs[m.zs.length - 1] - m.zs[0], Wt = Wc + 2 * m.ovh, Dt = Dc + 2 * m.ovh, Lr = Math.max(0, (Wt - Dt) / 2), ye = m.hp + m.H + m.hb, Rh = m.rise * Dt;
    return Object.assign(m, { Wc, Dc, Wt, Dt, Lr, ye, Rh, yr: ye + Rh, Wp: 2 * (TM.xs[TM.xs.length - 1] + TM.m), Dp: 2 * (TM.zs[TM.zs.length - 1] + TM.m) });
  }
  // дээврийн цэг: нүүр f (0 урд, 1 ар, 2 баруун, 3 зүүн), a — дагуу, b — хормойноос нуруу хүртэл
  function roofPt(m, f, a, b, out) {
    const s = f === 0 || f === 2 ? 1 : -1, sh = (m.Wt / 2 - m.Lr) * b, y = m.ye + m.Rh * Math.pow(b, 1.35) + 0.35 * (1 - b) ** 3 * Math.abs(2 * a - 1) ** 6;
    if (f < 2) { out[0] = lerp(-m.Wt / 2 + sh, m.Wt / 2 - sh, a); out[2] = s * m.Dt / 2 * (1 - b); } else { out[0] = s * (m.Wt / 2 - sh); out[2] = lerp(-m.Dt / 2, m.Dt / 2, a) * (1 - b); }
    out[1] = y; return out;
  }
  // загварын онцлог цэгүүд (зурагтай тулгах)
  function feats(m) {
    const o = [], hw = m.Wp / 2, hd = m.Dp / 2;
    [[-hw, hd], [hw, hd], [hw, -hd], [-hw, -hd]].forEach(([x, z]) => o.push([x, m.hp, z]));
    [[-1, 1], [1, 1], [1, -1], [-1, -1]].forEach(([sx, sz]) => o.push([sx * m.Wt / 2, m.ye + 0.35, sz * m.Dt / 2]));
    o.push([-m.Lr, m.yr, 0], [m.Lr, m.yr, 0]);
    const zf = TM.front ? m.zs[m.zs.length - 1] : m.zs[0]; [m.xs[0], m.xs[m.xs.length - 1]].forEach((x) => { o.push([x, m.hp + m.H, zf]); o.push([x, m.hp, zf]); });
    return o;
  }
  /* ---- камер, проекц ---- */
  const camOf = (c) => { const a = c.az * D2R; return { C: [c.d * Math.sin(a), c.h, c.d * Math.cos(a)], F: [-Math.sin(a), 0, -Math.cos(a)], R: [Math.cos(a), 0, -Math.sin(a)], fp: c.f / 36 * PWD }; };
  function proj(o, p, out) { const dx = p[0] - o.C[0], dy = p[1] - o.C[1], dz = p[2] - o.C[2], zc = dx * o.F[0] + dz * o.F[2]; if (zc < 0.5) return null; out[0] = PX + o.fp * (dx * o.R[0] + dz * o.R[2]) / zc; out[1] = PY - o.fp * dy / zc; out[2] = zc; return out; }
  const ucam = () => ({ az: +P.caz, d: +P.cd, h: +P.ch, f: +P.cf });
  /* ---- архивын зураг: үнэн загварыг будгийн алгоритмаар (гүнээр эрэмбэлсэн олон өнцөгт) зурж, сепиа, ширхэглэг, зураас нэмнэ ---- */
  function drawPhoto() {
    const m = model(Object.assign({}, TM)), o = camOf(TM.cam), c = phc, r = rng(S.seed + 5), polys = [], q = [0, 0, 0];
    const add = (pts, shade) => { const pp = []; let zs = 0; for (const p of pts) { if (!proj(o, p, q)) return; pp.push(q[0], q[1]); zs += q[2]; } polys.push({ pp, z: zs / pts.length, s: shade }); };
    const L = [0.45, 0.75, 0.5], sh = (n) => 0.35 + 0.6 * Math.max(0, n[0] * L[0] + n[1] * L[1] + n[2] * L[2]);
    const hw = m.Wp / 2, hd = m.Dp / 2, hp = m.hp;
    add([[-hw, hp, hd], [hw, hp, hd], [hw, hp, -hd], [-hw, hp, -hd]], sh([0, 1, 0]) * 0.9); add([[-hw, 0, hd], [hw, 0, hd], [hw, hp, hd], [-hw, hp, hd]], sh([0, 0, 1])); add([[-hw, 0, -hd], [hw, 0, -hd], [hw, hp, -hd], [-hw, hp, -hd]], sh([0, 0, -1]));
    add([[hw, 0, -hd], [hw, 0, hd], [hw, hp, hd], [hw, hp, -hd]], sh([1, 0, 0])); add([[-hw, 0, -hd], [-hw, 0, hd], [-hw, hp, hd], [-hw, hp, -hd]], sh([-1, 0, 0]));
    const yt = hp + m.H, bw = m.Wc / 2 + 0.4, bdp = m.Dc / 2 + 0.4;
    [[0, 0, 1], [0, 0, -1], [1, 0, 0], [-1, 0, 0]].forEach((n) => { const pts = n[2] ? [[-bw, yt, n[2] * bdp], [bw, yt, n[2] * bdp], [bw, m.ye, n[2] * bdp], [-bw, m.ye, n[2] * bdp]] : [[n[0] * bw, yt, -bdp], [n[0] * bw, yt, bdp], [n[0] * bw, m.ye, bdp], [n[0] * bw, m.ye, -bdp]]; add(pts, sh(n) * 0.45); });
    const wz = m.zs[m.zs.length - 1] - 0.15, wb = m.zs[0] + 0.15; for (let i = 0; i < m.xs.length - 1; i++) { const x0 = m.xs[i], x1 = m.xs[i + 1], mid = i === (m.xs.length - 2) / 2; add([[x0, hp, wz], [x1, hp, wz], [x1, yt, wz], [x0, yt, wz]], sh([0, 0, 1]) * (mid ? 0.55 : 0.75)); add([[x0, hp, wb], [x1, hp, wb], [x1, yt, wb], [x0, yt, wb]], sh([0, 0, -1]) * 0.7); }
    [m.xs[0] + 0.15, m.xs[m.xs.length - 1] - 0.15].forEach((x, k) => { for (let i = 0; i < m.zs.length - 1; i++) add([[x, hp, m.zs[i]], [x, hp, m.zs[i + 1]], [x, yt, m.zs[i + 1]], [x, yt, m.zs[i]]], sh([k ? 1 : -1, 0, 0]) * 0.7); });
    m.xs.forEach((x) => m.zs.forEach((z) => { const rr = m.D / 2, rx = o.R[0] * rr, rz = o.R[2] * rr; add([[x - rx, hp, z - rz], [x + rx, hp, z + rz], [x + rx, yt, z + rz], [x - rx, yt, z - rz]], 0.42); }));
    const a0 = [0, 0, 0], a1 = [0, 0, 0], b0 = [0, 0, 0], b1 = [0, 0, 0], NS = 6, NA2 = 8;
    for (let f = 0; f < 4; f++) for (let k = 0; k < NS; k++) { const pts = []; for (let j = 0; j <= NA2; j++) pts.push(roofPt(m, f, j / NA2, k / NS, [0, 0, 0]).slice()); for (let j = NA2; j >= 0; j--) pts.push(roofPt(m, f, j / NA2, (k + 1) / NS, [0, 0, 0]).slice());
      roofPt(m, f, 0, k / NS, a0); roofPt(m, f, 1, k / NS, a1); roofPt(m, f, 0.5, (k + 1) / NS, b0); roofPt(m, f, 0.5, k / NS, b1);
      const ux = a1[0] - a0[0], uy = a1[1] - a0[1], uz = a1[2] - a0[2], vx = b0[0] - b1[0], vy = b0[1] - b1[1], vz = b0[2] - b1[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nzz = ux * vy - uy * vx; const nl = Math.hypot(nx, ny, nzz) || 1; if (ny < 0) { nx = -nx; ny = -ny; nzz = -nzz; }
      add(pts, sh([nx / nl, ny / nl, nzz / nl]) * 0.8); }
    add([[-m.Lr, m.yr, -0.2], [m.Lr, m.yr, -0.2], [m.Lr, m.yr + 0.4, 0], [-m.Lr, m.yr + 0.4, 0]], 0.3);
    if (TM.orn) [-1, 1].forEach((s) => add([[s * m.Lr - 0.3, m.yr + 0.3, 0], [s * m.Lr + 0.3, m.yr + 0.3, 0], [s * m.Lr, m.yr + 1.4, 0]], 0.35));
    polys.sort((a, b) => b.z - a.z);
    const g = c.createLinearGradient(0, 0, 0, PHT); g.addColorStop(0, "#d9cbb0"); g.addColorStop(PY / PHT, "#efe4cc"); g.addColorStop(PY / PHT + 0.001, "#a89676"); g.addColorStop(1, "#8a7758"); c.fillStyle = g; c.fillRect(0, 0, PWD, PHT);
    for (const p of polys) { const v = clamp(p.s, 0, 1), R = Math.round(60 + 150 * v), Gc = Math.round(48 + 128 * v), B = Math.round(34 + 96 * v); c.fillStyle = `rgb(${R},${Gc},${B})`; c.strokeStyle = `rgba(30,22,14,0.5)`; c.lineWidth = 1; c.beginPath(); c.moveTo(p.pp[0], p.pp[1]); for (let i = 2; i < p.pp.length; i += 2) c.lineTo(p.pp[i], p.pp[i + 1]); c.closePath(); c.fill(); c.stroke(); }
    const im = c.getImageData(0, 0, PWD, PHT), dd = im.data; for (let i = 0; i < dd.length; i += 4) { const px = (i >> 2) % PWD, py = (i >> 2) / PWD | 0, vg = 1 - 0.45 * (((px - PX) / PX) ** 2 + ((py - PY) / PY) ** 2), n = (r() - 0.5) * 34; dd[i] = clamp(dd[i] * vg + n, 0, 255); dd[i + 1] = clamp(dd[i + 1] * vg + n, 0, 255); dd[i + 2] = clamp(dd[i + 2] * vg + n * 0.8, 0, 255); }
    c.putImageData(im, 0, 0); c.strokeStyle = "rgba(255,250,235,0.5)"; for (let k = 0; k < 14; k++) { c.lineWidth = 0.5 + r() * 1.5; const x = r() * PWD; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + (r() - 0.5) * 60, PHT); c.stroke(); }
    // зурган дээрх үнэн онцлог цэгүүд (хэмжилтийн алдаа ±1.5 пикс)
    G.fp = feats(m).map((p) => { const z = proj(o, p, [0, 0, 0]); return z ? [z[0] + r.g() * 1.5, z[1] + r.g() * 1.5] : null; });
    // алга болох цэгүүд (хормой, тавцангийн хэвтээ шугамаас, ±3 пикс)
    const fx = o.fp, a = TM.cam.az * D2R; G.vp = [PX - fx / Math.tan(a) + r.g() * 3, PX + fx * Math.tan(a) + r.g() * 3];
  }
  /* ---- тэнхлэгийн тор: 1D нягтын оргил (±5 см цонх, хоорондын зай ≥ 1.5 м) → k = n + 1 тэнхлэг, тэгш хэмжүүлэх; үлдэгдэл > 15 см суурийг «шилжсэн» гэж хасна ---- */
  // тавцангийн төв (0) мэдэгдэх тул |x|-ээр нугалж, тэгш хэмтэй оргилуудыг хайна; k сондгой бол төвийн тэнхлэг 0
  function km1(vals, k) { const odd = k % 2 === 1, h = k >> 1, v = vals.map(Math.abs).filter((x) => x > 0.75).sort((a, b) => a - b), c = [];
    const sc = v.map((x) => { let n = 0, s = 0; for (const y of v) if (Math.abs(y - x) <= 0.05) { n++; s += y; } return [n, s / n]; }), ord = sc.map((q, i) => i).sort((i, j) => sc[j][0] - sc[i][0] || v[i] - v[j]);
    for (const i of ord) { if (c.length >= h) break; const x = sc[i][1]; if (c.some((u) => Math.abs(u - x) < 1.5) || (odd && x < 1.5)) continue; c.push(x); }
    while (c.length < h) c.push(c.length ? Math.max(...c) + 4 : 3);
    c.sort((a, b) => a - b); return c.map((x) => -x).reverse().concat(odd ? [0] : [], c); }
  function fitGrid(nx, nz) {
    let pts = G.bases.map((b, i) => [b.mx, b.mz, i]), xs = null, zs = null, out = [], rms = 0;
    for (let pass = 0; pass < 2; pass++) { xs = km1(pts.map((p) => p[0]), nx + 1); zs = km1(pts.map((p) => p[1]), nz + 1);
      const res = G.bases.map((b) => { let bx = 1e9, bz = 1e9; for (const x of xs) bx = Math.min(bx, Math.abs(b.mx - x)); for (const z of zs) bz = Math.min(bz, Math.abs(b.mz - z)); return Math.hypot(bx, bz); });
      out = res.map((v, i) => (v > 0.15 ? i : -1)).filter((i) => i >= 0); const inl = res.filter((v) => v <= 0.15); rms = inl.length ? Math.sqrt(inl.reduce((a, v) => a + v * v, 0) / inl.length) : 9;
      if (out.length > G.bases.length / 2) { rms = Math.sqrt(res.reduce((a, v) => a + v * v, 0) / res.length); break; } pts = G.bases.map((b, i) => [b.mx, b.mz, i]).filter((p) => !out.includes(p[2])); }
    const sup = (L, key) => L.map((c) => G.bases.filter((b, i) => !out.includes(i) && Math.abs(b[key] - c) <= 0.15).length), emp = sup(xs, "mx").concat(sup(zs, "mz")).filter((n) => n < 2).length;
    return { nx, nz, xs, zs, rms, out, emp };
  }
  /* ---- хэрэглэгчийн загвар ба 3D ---- */
  let UM = null, mKey = "";
  const Dm = () => mean(G.bases.filter((b) => !b.dis).map((b) => b.ms));
  function userModel() {
    const f = S.fit ? fitGrid(+P.nx, +P.nz) : null, D = Dm(), nx = +P.nx, nz = +P.nz, bw = 4.0;
    const xs = f ? f.xs : Array.from({ length: nx + 1 }, (_, i) => (i - nx / 2) * bw), zs = f ? f.zs : Array.from({ length: nz + 1 }, (_, i) => (i - nz / 2) * bw);
    return model({ xs, zs, D, H: +P.hd * D, hb: +P.hb, rise: +P.rise, ovh: +P.ovh, hp: TM.hp, fit: f });
  }
  function build() {
    UM = userModel(); const m = UM, key = [m.xs.map((v) => v.toFixed(3)).join(), m.zs.map((v) => v.toFixed(3)).join(), m.H.toFixed(3), m.hb, m.rise, m.ovh, S.seed].join("|");
    if (key !== mKey) { mKey = key;
      let k = 0; m.xs.forEach((x) => m.zs.forEach((z) => { _m4.compose(_v.set(x, m.hp + m.H / 2, z), _q.identity(), _s3.set(m.D / 2, m.H, m.D / 2)); colI.setMatrixAt(k, _m4); _m4.compose(_v.set(x, m.hp + m.H + m.hb / 2, z), _q, _s3.set(m.D * 1.8, m.hb, m.D * 1.8)); brkI.setMatrixAt(k, _m4); k++; }));
      colI.count = brkI.count = Math.min(40, k); colI.instanceMatrix.needsUpdate = brkI.instanceMatrix.needsUpdate = true;
      let b = 0; const yb = m.hp + m.H + m.hb * 0.15; m.zs.forEach((z) => { _m4.compose(_v.set(0, yb, z), _q, _s3.set(m.Wc + 0.6, m.D * 0.7, m.D * 0.6)); beamI.setMatrixAt(b++, _m4); }); m.xs.forEach((x) => { _m4.compose(_v.set(x, yb, 0), _q, _s3.set(m.D * 0.6, m.D * 0.7, m.Dc + 0.6)); beamI.setMatrixAt(b++, _m4); }); beamI.count = Math.min(20, b); beamI.instanceMatrix.needsUpdate = true;
      let p = 0; const ph = m.H * 0.92, pt = (x, z, w, d) => { if (p >= 30) return; _m4.compose(_v.set(x, m.hp + ph / 2, z), _q, _s3.set(w, ph, d)); panI.setMatrixAt(p++, _m4); };
      for (let i = 0; i < m.xs.length - 1; i++) { const cx = (m.xs[i] + m.xs[i + 1]) / 2, w = m.xs[i + 1] - m.xs[i] - m.D; pt(cx, m.zs[m.zs.length - 1] - 0.1, w, 0.12); pt(cx, m.zs[0] + 0.1, w, 0.18); }
      for (let i = 0; i < m.zs.length - 1; i++) { const cz = (m.zs[i] + m.zs[i + 1]) / 2, d = m.zs[i + 1] - m.zs[i] - m.D; pt(m.xs[0] + 0.1, cz, 0.18, d); pt(m.xs[m.xs.length - 1] - 0.1, cz, 0.18, d); }
      panI.count = p; panI.instanceMatrix.needsUpdate = true;
      if (roof) { site.remove(roof); roof.geometry.dispose(); }
      const NA2 = 16, NB = 8, pos = [], idx = [], q = [0, 0, 0]; for (let f = 0; f < 4; f++) { const o0 = pos.length / 3; for (let j = 0; j <= NB; j++) for (let i = 0; i <= NA2; i++) { roofPt(m, f, i / NA2, j / NB, q); pos.push(q[0], q[1], q[2]); }
        for (let j = 0; j < NB; j++) for (let i = 0; i < NA2; i++) { const a = o0 + j * (NA2 + 1) + i, bq = a + 1, c = a + NA2 + 1, d = c + 1; idx.push(a, c, bq, bq, c, d); } }
      const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); roof = new T.Mesh(g, matC[5]); roof.castShadow = true; site.add(roof); X.tag(roof, "Сэргээсэн дээвэр (дөрвөн налуу, хотгор профиль): өргөлт h/L, цухуйлт");
      ridge.position.set(0, m.yr + 0.12, 0); ridge.scale.set(Math.max(0.4, 2 * m.Lr + 0.4), 1, 1); orn.forEach((o, s) => o.position.set((s ? 1 : -1) * m.Lr, m.yr + 0.75, 0)); }
    const sh = !!P.show; [colI, brkI, beamI, panI, ridge, ...orn].forEach((o) => (o.visible = sh)); if (roof) roof.visible = sh;
    colors(); camGizmo(); if (!anim) fragPose(S.ana ? 1 : 0);
  }
  function colors() { CMP.forEach((_, i) => { const lv = S.ev[i]; matC[i].color.copy(X.col(P.evc ? (lv ? LV[lv].c : "#cbd5e1") : REAL[i])); }); }
  function camGizmo() { const c = camOf(ucam()), d = Math.min(14, +P.cd * 0.3), a = +P.caz * D2R; camG.position.set(d * Math.sin(a), Math.min(+P.ch, 6), d * Math.cos(a)); camG.rotation.y = a; camLine.set([[[0, 1, 0], [camG.position.x, camG.position.y, camG.position.z]]]); return c; }
  /* ---- тооцоо ---- */
  function contour() { const o = camOf(ucam()), fp = feats(UM), q = [0, 0, 0]; let s = 0, n = 0; const res = fp.map((p, i) => { const t = G.fp[i], z = proj(o, p, q); if (!t || !z) return null; const e = Math.hypot(q[0] - t[0], q[1] - t[1]); s += e * e; n++; return [q[0], q[1], t[0], t[1]]; }); return { rms: n ? Math.sqrt(s / n) : 999, res }; }
  function vpEst() { const v1 = G.vp[0], v2 = G.vp[1], f2 = -(v1 - PX) * (v2 - PX), fpx = Math.sqrt(Math.max(1, f2)), az = Math.atan2(v2 - PX, fpx) * R2D, fmm = fpx * 36 / PWD;
    const azd = az < 0 ? az + 180 : az, o = camOf(TM.cam), hw = TM.xs[TM.xs.length - 1] + TM.m, hd = TM.zs[TM.zs.length - 1] + TM.m, cs = [[hw, hd], [-hw, hd], [hw, -hd], [-hw, -hd]], q0 = [0, 0, 0], q1 = [0, 0, 0];
    let best = null; for (const [x, z] of cs) { if (!proj(o, [x, 0, z], q0) || !proj(o, [x, TM.hp, z], q1)) continue; if (!best || q0[2] < best.zc) best = { x, z, vb: q0[1], vt: q1[1], zc: q0[2] }; }
    const hc = TM.hp * (best.vb - PY) / (best.vb - best.vt), zc = fpx * TM.hp / (best.vb - best.vt), a = azd * D2R, dist = zc - (best.x * -Math.sin(a) + best.z * -Math.cos(a));
    return { v1, v2, fpx, fmm, az: azd, h: hc, d: dist }; }
  function score() {
    const f = UM.fit, gOk = !!(f && f.nx === TM.nx && f.nz === TM.nz && f.rms <= 0.05 && !f.emp && f.out.length === G.bases.filter((b) => b.dis).length), cr = contour().rms, evN = S.ev.filter((v, i) => v === TM.truth[i]).length;
    const p = [["тэнхлэгийн тор", gOk ? 20 : 0], ["алга болох цэг", S.vp ? 10 : 0], ["контур ≤ 6 пикс", S.cmp && cr <= 6 ? 25 : S.cmp && cr <= 12 ? 12 : 0], ["анастилоз", S.ana ? 10 : 0], ["нотолгоо", Math.round(25 * evN / 8)], ["тайлан", S.rep ? 10 : 0]];
    return { p, s: p.reduce((a, q) => a + q[1], 0), gOk, cr, evN };
  }
  const scoreHTML = () => { const s = score(); return `<br>Оноо: ${s.p.map((q) => `${q[0]} ${q[1]}`).join(" · ")} → <b>${s.s}/100</b>`; };
  // нотолгооны түвшний хувь (бүрэлдэхүүний гадаргуугаар жинлэв)
  function evShare() { const m = UM, n = m.xs.length * m.zs.length, w = [m.Wp * m.Dp, n * 0.8, n * Math.PI * m.D * m.H, n * m.hb * m.D * 6, (m.Wc + m.Dc) * 2 * m.D * 2, m.Wt * m.Dt * 1.15, 2 + 2 * m.Lr, (m.Wc + m.Dc) * 2 * m.H * 0.9], sum = w.reduce((a, v) => a + v, 0), out = [0, 0, 0, 0, 0, 0];
    w.forEach((v, i) => (out[S.ev[i] || 0] += v / sum)); return out; }
  /* ---- үйлдэл ---- */
  let S = null, dirty = true, anim = 0; const gT = gate(6);
  const fresh = (seed) => ({ seed, meas: 0, fit: 0, vp: 0, cmp: 0, best: 999, ana: 0, ev: [0, 0, 0, 0, 0, 0, 0, 0], rep: 0 });
  function measAct() { S.meas = 1; X.step(0); G.bases.forEach((b, i) => X.row([`С${i + 1}`, +b.mx.toFixed(3), +b.mz.toFixed(3), +(b.ms * 1000).toFixed(0), "", "", ""])); X.note(`${G.bases.length} суурь чулууг хэмжив (σ ≈ 1 см), ховилын дундаж Ø = ${nf(Dm() * 1000, 0)} мм → баганын D`); }
  function gridAct() {
    if (!S.meas) return X.note("Эхлээд суурийн чулуунуудыг хэмж", true);
    S.fit = 1; build(); const f = UM.fit, bw = []; for (let i = 0; i < f.xs.length - 1; i++) bw.push(f.xs[i + 1] - f.xs[i]);
    X.row(["Тор", `${+P.nx}×${+P.nz}`, +f.rms.toFixed(3), f.emp ? `${f.out.length}; хоосон ${f.emp}` : f.out.length, bw.map((v) => v.toFixed(2)).join("/"), +(f.zs[1] - f.zs[0]).toFixed(2), score().gOk ? "✓" : "✗"]);
    if (score().gOk) X.step(1);
    X.result(`<b>Тэнхлэгийн тор (${+P.nx} × ${+P.nz} алслал):</b> хэмжсэн ${G.bases.length} суурийн төвд 1D k-means + тэгш хэмээр тааруулав — үлдэгдэл RMS <b>${nf(f.rms * 100, 1)} см</b>, байрнаасаа шилжсэн ${f.out.length} суурь (> 15 см) хасав. ` +
      `Урд талын алслал: ${bw.map((v) => nf(v, 2)).join(" / ")} м (голын алслал ${nf(bw[(bw.length - 1) / 2 | 0], 2)} м), гүний алслал ${nf(f.zs[1] - f.zs[0], 2)} м. ${f.emp ? `<b>${f.emp} тэнхлэгт суурь (≥ 2) алга — алслалын тоо буруу.</b>` : f.out.length > 0.25 * G.bases.length ? "<b>Шилжсэн гэж хасагдсан суурь хэт олон (&gt; 25 %) — алслалын тоо буруу байж магадгүй.</b>" : f.rms > 0.08 ? "Үлдэгдэл их — алслалын тоо буруу байж магадгүй." : ""} ` +
      `Баганын D = ${nf(UM.D * 1000, 0)} мм (ховилын Ø), H/D = ${+P.hd} → H = ${nf(UM.H, 2)} м, H/голын алслал = ${nf(UM.H / bw[(bw.length - 1) / 2 | 0], 2)}.` + scoreHTML());
  }
  function vpAct() { const v = vpEst(); S.vp = 1; X.step(2);
    X.setParam("cf", clamp(+v.fmm.toFixed(1), 24, 120)); X.setParam("caz", clamp(+v.az.toFixed(1), 0, 180)); X.setParam("ch", clamp(+v.h.toFixed(2), 1, 10)); X.setParam("cd", clamp(+v.d.toFixed(1), 20, 90)); build();
    X.row(["VP", +v.v1.toFixed(0), +v.v2.toFixed(0), +v.fmm.toFixed(1), +v.az.toFixed(1), +v.h.toFixed(2), +v.d.toFixed(1)]);
    X.result(`<b>Хоёр цэгийн перспектив:</b> хормой ба тавцангийн хэвтээ ирмэгүүд V₁ = ${nf(v.v1, 0)} пикс, V₂ = ${nf(v.v2, 0)} пикс (тэнгэрийн хаяа y = ${PY}) цэгт нийлнэ. ` +
      `f = √(−(V₁ − P)(V₂ − P)) = <b>${nf(v.fpx, 0)} пикс = ${nf(v.fmm, 1)} мм</b> (36 мм кадр), азимут = atan((V₂ − P)/f) = ${nf(v.az, 1)}°; тавцангийн буланг (өндөр ${nf(TM.hp, 2)} м) хэмжүүр болгож камерын өндөр h = ${nf(v.h, 2)} м, зай ≈ ${nf(v.d, 1)} м. ` +
      `Камерын параметрийг тохируулав — одоо загварын харьцааг тааруулж «Контур харьцуулах».` + scoreHTML()); }
  function cmpAct() { const c = contour(); S.cmp = 1; S.best = Math.min(S.best, c.rms); if (c.rms <= 6) X.step(3);
    X.row(["Контур", +P.hd, +P.rise, +P.ovh, +P.hb, `${+P.caz}°/${+P.cd} м/${+P.ch} м/${+P.cf} мм`, +c.rms.toFixed(1)]);
    X.note(`Онцлог цэгийн RMS зөрүү ${nf(c.rms, 1)} пикс${c.rms <= 6 ? " — тохирлоо" : " (зорилт ≤ 6)"}`, c.rms > 6); }
  function anaAct() {
    if (!S.fit) return X.note("Эхлээд тэнхлэгийн торыг тааруул", true);
    const dOk = Math.abs(TM.D - UM.D) / TM.D < 0.06, hOk = G.drumL[0] + G.drumL[1] <= UM.H + 0.05;
    if (!dOk || !hOk) return X.note(!dOk ? "Унасан хэсгийн Ø суурийн ховилтой таарахгүй байна" : `Хоёр хэсгийн урт ${nf(G.drumL[0] + G.drumL[1], 2)} м > H = ${nf(UM.H, 2)} м — H/D-г шалга`, true);
    S.ana = 1; anim = 0.001; X.step(4); X.note(`Анастилоз (виртуал): баганын 2 хэсэг (Ø ${nf(TM.D * 1000, 0)} мм)${TM.brk ? ", тагт толгой" : ""}${TM.orn ? ", оройн чимэглэл" : ""} байрандаа — шинэ материалыг ялгаж харуулна`);
  }
  function evAct() { const i = clamp(+P.comp | 0, 0, 7), l = clamp(+P.lvl | 0, 1, 5); S.ev[i] = l; colors(); X.row(["Нотолгоо", CMP[i], l, LV[l].n.split(" — ")[1], "", "", l === TM.truth[i] ? "✓" : "?"]); if (S.ev.every((v) => v)) X.step(5); dirty = true; }
  function repAct() { const sc = score(), sh = evShare(); S.rep = 1; X.step(6);
    X.result(`<b>Сэргээлтийн тайлан (Лондонгийн дүрэм, 2009; Севильийн зарчим, 2011):</b> тэнхлэгийн тор ${sc.gOk ? "зөв" : "<b>шалгах</b>"} (RMS ${UM.fit ? nf(UM.fit.rms * 100, 1) : "—"} см), D = ${nf(UM.D * 1000, 0)} мм, H = ${nf(UM.H, 2)} м (H/D = ${+P.hd}), дээврийн өргөлт ${+P.rise}, цухуйлт ${+P.ovh} м; ` +
      `архивын зурагтай контурын зөрүү <b>${nf(sc.cr, 1)} пикс</b>. Нотолгооны түвшин (гадаргуугаар): ` + [1, 2, 3, 4, 5].map((l) => `${l} — ${nf(sh[l] * 100, 0)} %`).join(", ") + (sh[0] > 0 ? `, оноогоогүй ${nf(sh[0] * 100, 0)} %` : "") +
      `. Оноолт ${sc.evN}/8 эх сурвалжтай нийцсэн${sc.evN < 8 ? " — «таамаг»-ийг «архив», «олдвор»-оос ялгаж, нэг бүрэлдэхүүнд хамгийн сул нотолгоог өг" : ""}. Сэргээлтийг өнгөөр ялгаж, эх өгөгдөл, параметр, шийдвэр бүрийг паради-өгөгдөлд (paradata) баримтжуулна.` + scoreHTML()); }
  /* ---- самбар ---- */
  function drawBoard() {
    const key = JSON.stringify([S, +P.nx, +P.nz, +P.hd, +P.rise, +P.ovh, +P.hb, +P.caz, +P.cd, +P.ch, +P.cf, !!P.ovl]); if (!drawKey(bd.scr, key)) return;
    const cr = contour(), sc = score();
    bd.scr.set((c, W, H) => {
      c.fillStyle = "#fbfaf7"; c.fillRect(0, 0, W, H); const pw = 640, ph = pw * PHT / PWD, ox = 12, oy = 44, s = pw / PWD;
      txt(c, "Архивын гэрэл зураг (зохиомол) + загварын контур", ox, 22, { f: F(19, 800), mw: pw });
      c.drawImage(phcv, ox, oy, pw, ph);
      if (P.ovl) { c.save(); c.beginPath(); c.rect(ox, oy, pw, ph); c.clip(); const o = camOf(ucam()), m = UM, q = [0, 0, 0], q2 = [0, 0, 0];
        const seg = (a, b) => { if (!proj(o, a, q) || !proj(o, b, q2)) return; c.moveTo(ox + q[0] * s, oy + q[1] * s); c.lineTo(ox + q2[0] * s, oy + q2[1] * s); };
        c.strokeStyle = "#22d3ee"; c.lineWidth = 2; c.beginPath(); const hw = m.Wp / 2, hd = m.Dp / 2, rc = [[-1, 1], [1, 1], [1, -1], [-1, -1]];
        for (let i = 0; i < 4; i++) { const a = rc[i], b = rc[(i + 1) % 4]; seg([a[0] * hw, m.hp, a[1] * hd], [b[0] * hw, m.hp, b[1] * hd]); seg([a[0] * m.Wt / 2, m.ye + 0.35, a[1] * m.Dt / 2], [b[0] * m.Wt / 2, m.ye + 0.35, b[1] * m.Dt / 2]); seg([a[0] * m.Wt / 2, m.ye + 0.35, a[1] * m.Dt / 2], [a[0] * m.Lr, m.yr, 0]); }
        seg([-m.Lr, m.yr, 0], [m.Lr, m.yr, 0]); const zf = TM.front ? m.zs[m.zs.length - 1] : m.zs[0]; m.xs.forEach((x) => seg([x, m.hp, zf], [x, m.hp + m.H, zf])); c.stroke();
        cr.res.forEach((r0) => { if (!r0) return; c.strokeStyle = "#f43f5e"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(ox + r0[0] * s, oy + r0[1] * s); c.lineTo(ox + r0[2] * s, oy + r0[3] * s); c.stroke(); c.fillStyle = "#f43f5e"; c.beginPath(); c.arc(ox + r0[2] * s, oy + r0[3] * s, 3.5, 0, TAU); c.fill(); });
        if (S.vp) { c.strokeStyle = "rgba(250,204,21,0.9)"; c.setLineDash([6, 5]); c.beginPath(); c.moveTo(ox, oy + PY * s); c.lineTo(ox + pw, oy + PY * s); c.stroke(); c.setLineDash([]); }
        c.restore(); }
      c.strokeStyle = "#57534e"; c.lineWidth = 2; c.strokeRect(ox, oy, pw, ph);
      const x2 = 672, L1 = [
        [`Тор: ${+P.nx}×${+P.nz}${UM.fit ? `, RMS ${nf(UM.fit.rms * 100, 1)} см, шилжсэн ${UM.fit.out.length}` : " (тааруулаагүй)"}`, sc.gOk ? "#15803d" : "#0f172a"],
        [`D = ${nf(UM.D * 1000, 0)} мм · H = ${nf(UM.H, 2)} м (H/D ${+P.hd})`, "#0f172a"], [`H / голын алслал = ${nf(UM.H / Math.max(0.1, UM.xs[(UM.xs.length >> 1)] - UM.xs[(UM.xs.length >> 1) - 1]), 2)}`, "#0f172a"],
        [`Дээвэр: h/L ${+P.rise}, цухуйлт ${+P.ovh} м`, "#0f172a"], [`Камер: ${+P.caz}° · ${+P.cd} м · ${+P.ch} м · ${+P.cf} мм`, "#0f172a"],
        [`Контурын RMS: ${nf(cr.rms, 1)} пикс (≤ 6)`, cr.rms <= 6 ? "#15803d" : "#b91c1c"]];
      L1.forEach(([t, col], i) => txt(c, t, x2, 36 + i * 34, { f: F(18, 700), c: col, mw: W - x2 - 12 }));
      txt(c, "Нотолгооны түвшин:", x2, 250, { f: F(18, 800) });
      CMP.forEach((n, i) => { const y = 280 + i * 30, l = S.ev[i]; c.fillStyle = l ? LV[l].c : "#e2e8f0"; c.fillRect(x2, y - 11, 22, 22); txt(c, `${n}${l ? " — " + l : ""}`, x2 + 30, y, { f: F(16, 600), mw: W - x2 - 44 }); });
      const sh = evShare(); let bx = 12; const by = oy + ph + 22, bw = pw; txt(c, "Загварын гадаргуу нотолгооны түвшнээр:", 12, by - 4, { f: F(17, 800), b: "bottom", mw: pw });
      [1, 2, 3, 4, 5, 0].forEach((l) => { const w = sh[l] * bw; if (w < 1) return; c.fillStyle = l ? LV[l].c : "#cbd5e1"; c.fillRect(bx, by + 4, w, 26); if (w > 44) txt(c, `${nf(sh[l] * 100, 0)}%`, bx + w / 2, by + 17, { f: F(16, 800), c: "#fff", a: "center", mw: w - 4 }); bx += w; });
      txt(c, `Оноо ${sc.s}/100`, W - 16, H - 20, { f: F(20, 800), a: "right", c: "#7c2d12" });
    });
  }
  function status() { return `${UM.fit ? `тор ${+P.nx}×${+P.nz}` : "тор тогтоогоогүй"} · контур ${nf(contour().rms, 1)} пикс${anim ? " · анастилоз ▶" : ""}`; }
  const I = {
    title: "Балгасаас 3D сэргээн босголт: тэнхлэгийн тор, модульчлал, архивын зургийн перспектив, нотолгооны түвшин",
    goal: "Балгас болсон модон сүмийн (зохиомол) <b>суурийн чулуунуудыг хэмжиж тэнхлэгийн торыг</b> тааруул (шилжсэн суурийг ялга), модульчлалын харьцаагаар (D ↔ H ↔ алслал, дээврийн өргөлт) параметрт загвар бүтээ; " +
      "архивын гэрэл зургийн <b>алга болох цэгүүдээс</b> камерыг сэргээж, загвар–зургийн контурын зөрүүг <b>≤ 6 пикс</b> болго; унасан хэсгийг байранд нь тавьж (виртуал анастилоз), бүрэлдэхүүн бүрт <b>нотолгооны түвшин</b> оноож өнгөөр ялга.",
    kit: ["Тахеометр (±5 мм), GNSS, хэмжилтийн гадас", "Штангенциркуль, хэмжүүрийн тууз (ховил, хэлтэрхий)", "Архивын гэрэл зураг (сканнердсан, 1024 пикс өргөн)", "Параметрт загварчлалын программ, перспектив тулгах хэрэгсэл", "Нотолгооны түвшний өнгөний хуудас, паради-өгөгдлийн маягт"],
    theory: "<p><b>Тэнхлэгийн тор:</b> модон хүрээт сүмд багануудыг тэгш өнцөгт торын зангилаанд тавьдаг — урд талын алслал тэгш хэмтэй (голын алслал хамгийн өргөн, хажуу руу багасна), гүний алслал ойролцоо тэнцүү. " +
      "Суурийн төвүүдийг 1D k-means-аар (k = n + 1) бүлэглэж, тэгш хэм тулган тааруулна; үлдэгдэл &gt; 15 см суурийг «байрнаасаа шилжсэн» гэж хасна. Зөв алслалын тоо: үлдэгдэл бага, <b>хасагдсан суурь цөөн</b>, тэнхлэг бүрт ≥ 2 суурь; буруу тоо хоосон тэнхлэг эсвэл олон «шилжсэн» суурь үүсгэнэ.</p>" +
      "<p><b>Модульчлал</b> (ерөнхий хэв шинжийн сургалтын дүрэм, тодорхой дурсгалын хэмжүүр биш): баганын диаметр D-г суурийн ховилоос; өндөр H ≈ 9–11·D ба H ≈ 0.8–0.95·(голын алслал); тагт толгой 0.5–0.8 м; дээврийн өргөлт h/L ≈ 1/4–1/3 (хотгор профиль), хормойн цухуйлт 1–1.6 м.</p>" +
      "<p><b>Перспектив:</b> камер тэгш (тэнгэрийн хаяа = зургийн төвийн мөр) бол хоёр хэвтээ чиглэлийн алга болох цэг V₁ = P − f·cot(az), V₂ = P + f·tan(az) → <b>f = √(−(V₁ − P)(V₂ − P))</b>, az = atan((V₂ − P)/f). " +
      "Өндөр нь мэдэгдэх босоо ирмэгээр (тавцангийн булан): h_камер = h_т·(v_доод − y_хаяа)/(v_доод − v_дээд), гүн z = f·h_т/(v_доод − v_дээд). Загвар–зургийн зөрүүг 14 онцлог цэгийн RMS-ээр (пикс) үнэлнэ.</p>" +
      "<p><b>Нотолгоо:</b> <b>Лондонгийн дүрэм</b> (2009; соёлын өвийн компьютерт суурилсан дүрслэлийн олон улсын баримт бичиг) ба <b>Севильийн зарчим</b> (2011; ICOMOS-ийн Ерөнхий ассамблей 2017 онд баталсан) —сэргээлт бүр эх сурвалжтай, ил тод, «хамгийн сул нотолгоо»-гоор ангилагдана: 1 байрандаа, 2 олдвор (анастилоз), 3 архив, 4 аналоги, 5 таамаг. " +
      "Венецийн хартийн 15-р зүйл — анастилоз зөвхөн байрнаасаа гарсан эх хэсгийг буцааж тавих; нэмэлт нь ялгагдана. Тоон дүрмүүд — сургалтын утга.</p>",
    safety: "Балгасын талбайд зөвхөн зөвшөөрөгдсөн зам, гадсаар явж, суурийн чулуу, тавцан дээр гарахгүй; унасан хэсгийг хөдөлгөхгүй — хэмжилтийг байранд нь хийнэ. " +
      "Тахеометрийн лазерыг хүний нүд рүү чиглүүлэхгүй (2-р анги), шатаар өндөрт гарахдаа хамгаалалтын бүс; зун нарны цохилт, өвөл хөлдөлтөөс сэргийл.",
    steps: ["«Суурь хэмжих» (тахеометр)", "Алслалын тоог сонгож «Тэнхлэгийн тор» — RMS ≤ 5 см", "«Алга болох цэг» — камерыг сэргээх", "H/D, өргөлт, цухуйлт, тагт толгойг тааруулж «Контур харьцуулах» ≤ 6 пикс", "«Унасан хэсгийг байршуулах» (анастилоз)", "8 бүрэлдэхүүнд нотолгооны түвшин оноох", "«Тайлан»"],
    params: [
      { k: "nx", n: "Урд талын алслал", opts: [["3", "3"], ["5", "5"], ["7", "7"]], v: "3" },
      { k: "nz", n: "Гүний алслал", opts: [["2", "2"], ["3", "3"], ["4", "4"]], v: "2" },
      { k: "hd", n: "Баганын H/D", min: 7, max: 13, step: 0.1, v: 8 },
      { k: "hb", n: "Тагт толгойн өндөр", u: "м", min: 0.3, max: 1.0, step: 0.01, v: 0.5 },
      { k: "rise", n: "Дээврийн өргөлт h/L", min: 0.18, max: 0.45, step: 0.005, v: 0.3 },
      { k: "ovh", n: "Хормойн цухуйлт", u: "м", min: 0.6, max: 2.2, step: 0.02, v: 1.0 },
      { k: "caz", n: "Камерын азимут", u: "°", min: 0, max: 180, step: 0.1, v: 45 },
      { k: "cd", n: "Камерын зай", u: "м", min: 20, max: 90, step: 0.1, v: 50 },
      { k: "ch", n: "Камерын өндөр", u: "м", min: 1, max: 10, step: 0.01, v: 3 },
      { k: "cf", n: "Фокусын зай", u: "мм", min: 24, max: 120, step: 0.1, v: 50 },
      { k: "comp", n: "Бүрэлдэхүүн", opts: CMP.map((n, i) => [String(i), n]), v: "0" },
      { k: "lvl", n: "Нотолгооны түвшин", opts: [1, 2, 3, 4, 5].map((l) => [String(l), LV[l].n.replace(" (in situ)", "").replace(" (унасан хэсэг)", "").replace(" (гэрэл зураг)", "").replace(" (ижил үеийн барилга)", "").replace(" (харьцааны дүрэм)", "")]), v: "1" },
      { k: "ovl", n: "Зураг дээр контур", bool: true, v: true },
      { k: "evc", n: "Нотолгооны өнгө", bool: true, v: false },
      { k: "show", n: "Сэргээлтийг харуулах", bool: true, v: true },
    ],
    actions: [{ k: "meas", n: "Суурь хэмжих", pri: true, icon: "rec" }, { k: "grid", n: "Тэнхлэгийн тор", icon: "plus" }, { k: "vp", n: "Алга болох цэг", icon: "eye" }, { k: "cmp", n: "Контур харьцуулах", icon: "eye" },
      { k: "ana", n: "Унасан хэсгийг байршуулах", icon: "play" }, { k: "ev", n: "Нотолгоо оноох", icon: "plus" }, { k: "rep", n: "Тайлан", icon: "rec" }, { k: "new", n: "Шинэ балгас", icon: "shuffle" }],
    chart: null,
    cols: ["Хэмжилт", "x, м / утга", "z, м / RMS", "Ø, мм / шилж.", "алслал, м", "гүн, м", "Дүн"],
    view: { pos: [0.8, 6.8, 13.4], target: [0.6, 1.5, -0.8] },
    reset() { const sd0 = S?.seed || 8128; S = fresh(sd0); anim = 0; gen(); mKey = ""; build(); X.result(null); dirty = true; drawBoard(); setL(lbl, status()); },
    onParam(k) {
      if (["nx", "nz", "hd", "hb", "rise", "ovh", "caz", "cd", "ch", "cf", "show"].includes(k)) build();
      else if (k === "evc") colors();
      else if (k === "comp") { const l = S.ev[clamp(+P.comp | 0, 0, 7)]; if (l) X.setParam("lvl", String(l)); }
      dirty = true;
    },
    onAction(k) {
      if (k === "meas") measAct(); else if (k === "grid") gridAct(); else if (k === "vp") vpAct(); else if (k === "cmp") cmpAct(); else if (k === "ana") anaAct(); else if (k === "ev") evAct(); else if (k === "rep") repAct();
      else if (k === "new") { S = fresh(nextSeed(S.seed)); anim = 0; gen(); mKey = ""; build(); X.result(null); X.note("Шинэ зохиомол балгас (үр " + S.seed + ")"); }
      dirty = true;
    },
    tick(dt) {
      dt = Math.min(dt, 0.05);
      if (anim) { anim = Math.min(1, anim + dt / 2.2); fragPose(anim); if (anim >= 1) anim = 0; dirty = true; }
      if (gT(dt) && dirty) { dirty = false; drawBoard(); setL(lbl, status()); }
    },
    read() { const f = UM.fit; return [["Тор", f ? `${+P.nx}×${+P.nz}, RMS ${nf(f.rms * 100, 1)} см` : "—"], ["D / H", `${nf(UM.D * 1000, 0)} мм / ${nf(UM.H, 2)} м`], ["Хормой / нуруу", `${nf(UM.ye, 2)} / ${nf(UM.yr, 2)}`, "м"], ["Контурын RMS", nf(contour().rms, 1), "пикс"], ["Нотолгоо оноосон", `${S.ev.filter((v) => v).length}/8`]]; },
    busy: () => anim > 0,
    snap: () => ({ seed: S.seed, meas: S.meas, fit: S.fit, vp: S.vp, cmp: S.cmp, best: +S.best.toFixed(2), ana: S.ana, ev: S.ev.slice(), rep: S.rep }),
    load(o) {
      if (!o) return; const seed = seedOf(o.seed), sch = seed !== S.seed; if (sch) { S = fresh(seed); gen(); mKey = ""; }
      const a0 = S.ana; S.meas = o.meas ? 1 : 0; S.fit = o.fit && S.meas ? 1 : 0; S.vp = o.vp ? 1 : 0; S.cmp = o.cmp ? 1 : 0; S.best = num(o.best, 0, 999, 999); S.ana = o.ana && S.fit ? 1 : 0; S.rep = o.rep ? 1 : 0;
      const ev = arrOf(o.ev, 8, (v) => clamp(Math.round(fin(+v, 0)), 0, 5)); while (ev.length < 8) ev.push(0); S.ev = ev;
      if (S.ana && !a0 && !anim) anim = 0.001; if (!S.ana) anim = 0; build(); dirty = true;
    },
    dispose() { if (roof) roof.geometry.dispose(); if (platform) platform.geometry.dispose(); [baseI, colI, brkI, beamI, panI, tileI].forEach((m) => m.geometry.dispose()); ornG.dispose(); drumG.dispose(); gT0.dispose(); camLine.dispose(); matC.forEach((m) => m.dispose()); },
  };
  S = fresh(8128); return I;
};

/* @@NEXT@@ */
L.sim("herix", (X, mode, sub) => (M[mode] || M.pigment)(X, sub));
})();
