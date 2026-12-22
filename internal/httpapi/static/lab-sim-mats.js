/* surgalt.mn — лабораторийн хөдөлгүүр «mats»: материал судлал, инженерчлэл (их сургуулийн материал судлалын хөтөлбөр, үйлдвэрийн сорилтын
   лабораторийн дадлага; 3D орчин — материал судлалын лаб, металлографийн өрөө, суналтын машин, дулааны зуух, 3D хэвлэгч).
   cryst   — керамик ба полимерын бүтэц: Паулингийн радиусын харьцаа → CN (3D торноос хөршийг тоолно), торны параметр ба нягт (NaCl, MgO,
             CsCl, ZnS, CaF₂, BaTiO₃ — t-фактор); Шоттки/Френкелийн дефект ба хольцын (CaCl₂) нөлөө — ионы дамжуулалтын Arrhenius муруйн
             хугарлаас Q; полимерын нягтын градиент багана (ASTM D1505) → кристаллшил X_c, DP, гинжний урт ба rms зай
   metallo — дээж бэлтгэл: зүсэх, суулгах, FEPA P зүлгүүр, өнгөлгөө, нитал сийлбэр; ASTM E45 оролцуулгын үнэлгээ (A/B/C/D, нимгэн/зузаан),
             E112 Жеффрисийн талбайн арга (N_A → G, ≥ 50 ширхэг), E562 цэгийн тоолол → V_V, 95 % CI ба %RA
   tensile — ISO 6892-1 (A арга) хуудас металлын суналт 0/45/90°: видео экстенсометр, Rp0.2, Rm, Ag, A80, Лэнкфордын r (ISO 10113),
             r̄, Δr (чихжилт), n-утга (ISO 10275); Кийлер–Гудвины FLC₀ ба Накажимагийн бөмбөгөр (ISO 12004-2) — хэв гажилтын зураглал
   hard    — портатив ба бичил хатуулаг: Leeb (ASTM A956 — масс, зузаан, муруйлт, Ra, чиглэлийн засвар), UCI (A1038 — E-ийн тохируулга);
             цементжүүлсэн/индукц/азотжуулсан давхаргын бичил хатуулгийн траверс (ISO 2639, ISO 18203, DIN 50190-3); Кнупын анизотропи
   impact  — багажжуулсан Шарпи (ISO 14556): F–s муруй, F_gy/F_m/F_iu/F_a, W_m/W_p, σ_yd, муруйн төрөл; хоолойн DWTT (API 5L3) — SA %,
             хэвийн бус хугарал, T85; Пеллинийн break/no-break → NDT (ASTM E208), ASME NB-2331 → RT_NDT
   ht      — гадаргуун хатууруулалт: хийн цементжүүлэлт (Гуннарсоны C_p, D(C,T)-тэй Фикийн FD, Харрис √t, 0.35 % C гүн), азотжуулалт
             (K_N, Лерерийн муж, γ′ давхарга, NHD), индукц (δ = 503√(ρ/μ_r f), давхаргат халаалт, шүршүүр, ISO 3754 DS)
   phase   — фазын тэнцвэрийн термодинамик: энгийн уусмалын G(x, T) → нийтлэг шүргэгч → диаграмм (Cu–Ni, Ag–Cu); Шейл ба тэнцвэрийн
             хатуурал, Клайн–Курц, λ₂, гомогенжүүлэлт (Al–Cu/Si/Mg); Fe–Cr–Ni гурвалсан изотерм огтлол — Гиббсийн гурвалжин, холбох шугам
   corr    — потенциостат: Тафелийн экстраполяц (ASTM G5/G102) → i_corr, β, CR; Стерн–Гири R_p; Fe–H₂O Пурбэгийн диаграмм; гальваник
             хос (холимог потенциал, A_к/A_а); протекторын катодын хамгаалалт (I_c, масс, Дуайтын эсэргүүцэл); ISO 9227 NSS камер
   comp    — композит үйлдвэрлэл ба сорилт: вакуум инфуз (Дарси x_f = √(2KΔp·t/(φμ)), Козени–Карман K, урсгалын тор, t_gel, Ca*,
             race-tracking → хуурай толбо, вакуумын уналт); ASTM D3171/D2734 V_f ба хоосон зай; D2344 SBS; D5528 DCB (MBT, CC, MCC)
   am      — нэмэлт үйлдвэрлэл: FDM (PLA/ABS/PETG) ба SLM (Ti-6Al-4V): E = P/(v·h·t), хайлалтгүй/түлхүүр нүхний сүвшил, Архимедийн нягт,
             хэвлэх чиглэлийн анизотропи (XY/XZ/Z), хэвлэх хугацаа, өртөг
   ndt     — гол, хоолой, цутгамал: MT (тойрог/уртааш соронзлол), PT (хүлээх хугацаа), ET (δ = 1/√(πfμσ), импедансын хавтгай),
             UT зузаан ба DAC (FBH), RT (exp(−μx)); hit/miss → POD a90 (MIL-HDBK-1823A)
   fract   — инженерийн хугарлын үнэлгээ: SENB CTOD/J (BS 7448, ASTM E1820 — δ_c/δ_u/δ_m, J–R, J_Q), Мастер муруй, MOE → K_mat;
             FAD (BS 7910 Option 1 / API 579-1 Level 2, ρ), хоолойн LBB (Фолиас, гоожилт, 10×/2× нөөц); rainflow (E1049) + IIW S–N + Майнер
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм (жижиг дээжийг масштабтай). Норматив тоонуудын заримыг «сургалтын утга» гэж
   тэмдэглэсэн. Кадр бүрд геометр, материал үүсгэхгүй; канвасыг өөрчлөгдсөн үед ≤ 10 Гц; санамсаргүй тоо — seed-тэй mulberry32. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE; if (!T) return;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180, KB = 8.617333e-5, NAV = 6.02214e23, RGAS = 8.314;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const num = (v, a, b, d) => { const x = +v; return Number.isFinite(x) ? clamp(x, a, b) : d; };
const ease = (t) => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const SUP = { "-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
const sci = (v, d = 2) => { if (!Number.isFinite(v)) return "—"; if (v === 0) return "0"; const [m, e] = v.toExponential(d).split("e"); return `${m}·10${String(+e).replace(/./g, (ch) => SUP[ch] || ch)}`; };
const has = (o, k) => typeof k === "string" && Object.prototype.hasOwnProperty.call(o, k);
const opt = (v, o, d) => has(o, v) ? v : d;
const isLow = () => innerWidth < 760 || (navigator.deviceMemory || 8) < 4;
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
// seed-тэй санамсаргүй тоо (mulberry32) — хамтрагчид ижил өгөгдөл харна; .g() — стандарт хэвийн
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  return f;
}
const newSeed = () => (Math.random() * 2 ** 31) >>> 0;
const erf = (x) => { const s = x < 0 ? -1 : 1, a = Math.abs(x), t = 1 / (1 + 0.3275911 * a); return s * (1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-a * a)); };
// шугаман регресс y = a + b·x → {a, b, r2, sse, n}
function lfit(pts) {
  const n = pts.length; if (n < 2) return null; let sx = 0, sy = 0, sxx = 0, sxy = 0, syy = 0;
  for (const [x, y] of pts) { sx += x; sy += y; sxx += x * x; sxy += x * y; syy += y * y; }
  const d = n * sxx - sx * sx; if (Math.abs(d) < 1e-15) return null;
  const b = (n * sxy - sx * sy) / d, a = (sy - b * sx) / n; let sse = 0; for (const [x, y] of pts) sse += (y - a - b * x) ** 2;
  const sst = syy - sy * sy / n; return { a, b, sse, n, r2: sst > 1e-15 ? clamp(1 - sse / sst, 0, 1) : 1 };
}
// хүснэгтийн шугаман интерполяц (x өсөх дараалалтай)
const interp = (tab, x) => { if (x <= tab[0][0]) return tab[0][1]; for (let i = 1; i < tab.length; i++) if (x <= tab[i][0]) { const [x0, y0] = tab[i - 1], [x1, y1] = tab[i]; return y0 + (y1 - y0) * (x - x0) / (x1 - x0); } return tab[tab.length - 1][1]; };
// Стьюдентийн t (95 %, хоёр талт)
const TQ = [12.706, 4.303, 3.182, 2.776, 2.571, 2.447, 2.365, 2.306, 2.262, 2.228, 2.201, 2.179, 2.160, 2.145, 2.131, 2.120, 2.110, 2.101, 2.093, 2.086, 2.080, 2.074, 2.069, 2.064, 2.060, 2.056, 2.052, 2.048, 2.045, 2.042];
const tq = (df) => df < 1 ? NaN : df <= 30 ? TQ[df - 1] : 1.96 + 2.5 / df;
function mstat(a) {
  const n = a.length; if (!n) return { n: 0, m: NaN, s: NaN, ci: NaN, ra: NaN };
  const m = a.reduce((p, q) => p + q, 0) / n, s = n > 1 ? Math.sqrt(a.reduce((p, q) => p + (q - m) ** 2, 0) / (n - 1)) : 0, ci = n > 1 ? tq(n - 1) * s / Math.sqrt(n) : NaN;
  return { n, m, s, ci, ra: m ? Math.abs(ci / m) * 100 : NaN };
}
// хамтрагчийн тоон массивыг шүүх: [[x, y], …] (урт ≤ max)
const ptsIn = (a, max = 60) => Array.isArray(a) ? a.slice(0, max).filter((p) => Array.isArray(p) && p.length >= 2).map((p) => p.map((v) => fin(+v))) : [];

/* ---------- 2D канвас ---------- */
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; if (o.mw) { while (c.measureText(s).width > o.mw && s.length > 4) s = s.slice(0, -2) + "…"; } c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
// тэнхлэг, тор → {X, Y, b}: утгыг пиксел рүү
function axes(c, x, y, w, h, xr, yr, o = {}) {
  const lg = !!o.logy, ly0 = lg ? Math.log10(yr[0]) : 0, ly1 = lg ? Math.log10(yr[1]) : 1;
  const A = { X: (v) => x + (v - xr[0]) / (xr[1] - xr[0]) * w, Y: lg ? (v) => y + h - (Math.log10(Math.max(v, 1e-30)) - ly0) / (ly1 - ly0) * h : (v) => y + h - (v - yr[0]) / (yr[1] - yr[0]) * h, b: [x, y, w, h] };
  c.fillStyle = o.bg || "#0f172a"; c.fillRect(x, y, w, h); c.strokeStyle = "#334155"; c.lineWidth = 1;
  const nx = o.nx || 5, ny = o.ny || 4;
  for (let i = 0; i <= nx; i++) { const v = lerp(xr[0], xr[1], i / nx), px = A.X(v); c.beginPath(); c.moveTo(px, y); c.lineTo(px, y + h); c.stroke(); txt(c, nf(v, o.dx), px, y + h + 15, { f: F(16, 600), c: "#94a3b8", a: "center" }); }
  for (let i = 0; i <= ny; i++) { const v = lg ? Math.pow(10, lerp(ly0, ly1, i / ny)) : lerp(yr[0], yr[1], i / ny), py = A.Y(v); c.beginPath(); c.moveTo(x, py); c.lineTo(x + w, py); c.stroke(); txt(c, lg ? sci(v, 0) : nf(v, o.dy), x - 6, py, { f: F(16, 600), c: "#94a3b8", a: "right" }); }
  c.strokeStyle = "#64748b"; c.strokeRect(x, y, w, h);
  if (o.xl) txt(c, o.xl, x + w, y + h + 36, { f: F(17, 700), c: "#cbd5e1", a: "right" });
  if (o.yl) txt(c, o.yl, x, y - 16, { f: F(17, 700), c: "#cbd5e1" });
  return A;
}
function poly(c, pts, A, col, lw = 3, dash) {
  if (!pts || pts.length < 2) return; const [x, y, w, h] = A.b; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  c.strokeStyle = col; c.lineWidth = lw; if (dash) c.setLineDash(dash); c.beginPath(); pts.forEach(([u, v], i) => (i ? c.lineTo(A.X(u), A.Y(v)) : c.moveTo(A.X(u), A.Y(v)))); c.stroke(); c.restore();
}
function dots(c, pts, A, col, r = 5) { const [x, y, w, h] = A.b; c.save(); c.beginPath(); c.rect(x - r, y - r, w + 2 * r, h + 2 * r); c.clip(); c.fillStyle = col; for (const [u, v] of pts) { c.beginPath(); c.arc(A.X(u), A.Y(v), r, 0, TAU); c.fill(); } c.restore(); }
// мөрүүдтэй самбар: rows = [[нэр, утга, өнгө?], …]
function board(c, W, H, title, rows, o = {}) {
  const x0 = o.x0 || 22, x1 = o.x1 || W * 0.56, lh = o.lh || 38, y0 = o.y0 || 80;
  txt(c, title, x0, 34, { f: F(o.ts || 25, 800), c: o.tc || "#93c5fd", mw: (o.w || W) - x0 - 16 });
  rows.forEach(([n, v, cc], i) => { const y = y0 + i * lh; if (y > H - 12) return; txt(c, n, x0, y, { f: F(o.fs || 20, 600), c: "#94a3b8", mw: x1 - x0 - 12 }); txt(c, String(v), x1, y, { f: F((o.fs || 20) + 1, 800), c: cc || "#f8fafc", mw: (o.w || W) - x1 - 10 }); });
}

/* ---------- 3D туслах ---------- */
const _m4 = new T.Matrix4(), _v = new T.Vector3(), _q = new T.Quaternion(), _s = new T.Vector3(), _e = new T.Euler();
function imesh(X, geo, mt, n, parent) { const m = new T.InstancedMesh(geo, mt, n); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; (parent || X.g).add(m); return m; }
function put(im, i, x, y, z, sx = 1, sy = sx, sz = sx, ry = 0, rx = 0, rz = 0) { _q.setFromEuler(_e.set(rx, ry, rz)); _m4.compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz)); im.setMatrixAt(i, _m4); }
function hide(im, i) { _m4.makeScale(0, 0, 0); im.setMatrixAt(i, _m4); }
function fillC(im, n, c) { for (let i = 0; i < n; i++) { im.setColorAt(i, c); hide(im, i); } im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; }
const upd = (im) => { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0 });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; return m;
};
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
// өнгөний шатлал: pal(X, ["#..",…]) → (t ∈ [0,1]) → THREE.Color (дахин ашиглагдана — өөрчилж болохгүй)
function pal(X, stops, n = 48) {
  const cs = stops.map((h) => X.col(h)), out = [];
  for (let i = 0; i < n; i++) { const t = i / (n - 1) * (cs.length - 1), k = Math.min(cs.length - 2, Math.floor(t)); out.push(cs[k].clone().lerp(cs[k + 1], t - k)); }
  return (t) => out[clamp(Math.round(fin(t) * (n - 1)), 0, n - 1)];
}
// урьдчилан хуваарилсан буфертэй шугам: set([[x,y,z],…])
function pline(X, n, hex, o = {}) {
  const g = new T.BufferGeometry(), a = new Float32Array(n * 3); g.setAttribute("position", new T.BufferAttribute(a, 3)); g.setDrawRange(0, 0);
  const ln = new (o.seg ? T.LineSegments : T.Line)(g, new T.LineBasicMaterial({ color: X.col(hex), transparent: o.op != null, opacity: o.op ?? 1, toneMapped: false })); ln.frustumCulled = false; ln.renderOrder = 2; (o.parent || X.g).add(ln);
  return { ln, a, n, set(pts) { const m = Math.min(n, pts.length); for (let i = 0; i < m; i++) { a[i * 3] = pts[i][0]; a[i * 3 + 1] = pts[i][1]; a[i * 3 + 2] = pts[i][2]; } g.attributes.position.needsUpdate = true; g.setDrawRange(0, m); } };
}
// хөлтэй дэлгэц (X.screen): {g, scr}
function panel(X, w, h, x, y, z, o = {}) {
  const g = new T.Group(), y0 = o.y0 ?? 0.6, scr = X.screen(w, h, { px: o.px || 1024, bg: o.bg || "#0b1220" });
  const back = X.rbox(w + 0.16, h + 0.16, 0.08, 0.03, "#1f2937", { r: 0.5 }); back.position.set(0, y0 - 0.08, -0.05); g.add(back);
  scr.mesh.position.set(0, y0 + h / 2, 0); g.add(scr.mesh);
  if (y0 > 0.05) { const leg = X.cyl(0.05, 0.06, y0, "#475569", { m: 0.5 }); leg.position.z = -0.06; g.add(leg); const ft = X.box(Math.min(1.2, w * 0.5), 0.04, 0.5, "#334155"); ft.position.z = -0.06; g.add(ft); }
  X.add(g, x, y, z, o.ry || 0); if (o.tag) X.tag(scr.mesh, o.tag); return { g, scr };
}
// камерын зуух: {g, set(T °C, нээлттэй)} — дотор хана температураар гэрэлтэнэ (хар биеийн ойролцоо өнгө)
function furnace(X, o = {}) {
  const g = new T.Group(), w = o.w || 2.4, h = o.h || 2.2, d = o.d || 2.0, col = pal(X, ["#1c1917", "#7f1d1d", "#dc2626", "#f97316", "#fde68a"]);
  g.add(X.rbox(w, h, d, 0.1, o.c || "#64748b", { r: 0.5, m: 0.25 }));
  const cm = new T.MeshStandardMaterial({ color: X.col("#292524"), emissive: X.col("#000000"), roughness: 0.9 });
  const ch = new T.Mesh(new T.BoxGeometry(w * 0.62, h * 0.5, 0.04), cm); ch.position.set(0, h * 0.42, d / 2 + 0.01); g.add(ch);
  const door = X.rbox(w * 0.7, h * 0.58, 0.14, 0.04, "#475569", { r: 0.45, m: 0.3 }); door.position.set(0, h * 0.13, d / 2 + 0.08); g.add(door);
  const lcd = X.screen(0.8, 0.3, { px: 256, bg: "#1a0505", fg: "#f87171" }); lcd.mesh.position.set(w * 0.28, h * 0.87, d / 2 + 0.012); g.add(lcd.mesh);
  if (o.x != null) X.add(g, o.x, o.y || 0, o.z || 0); if (o.name) X.tag(g.children[0], o.name);
  let ls = "", lt = 0;
  return { g, set(Tc, open) {
    const t = clamp((Tc - 450) / 900, 0, 1); cm.emissive.copy(col(t)); cm.emissiveIntensity = Tc > 450 ? 0.6 + t * 1.4 : 0; door.position.y = h * 0.13 + (open ? h * 0.52 : 0);
    const s = `${Math.round(Tc)} °C`, now = performance.now(); if (s !== ls && now - lt > 110) { ls = s; lt = now; lcd.set(s); } } };
}
// универсал сорилтын машин (2 багана): {g, xh — хөдлөх траверс, sp, H}
function utm(X, o = {}) {
  const g = new T.Group(), sp = o.sp || 1.8, H = o.H || 6.6;
  const base = X.rbox(sp + 1.5, 1.0, 1.7, 0.08, o.c || "#334155", { r: 0.5, m: 0.2 }); g.add(base);
  for (const s of [-1, 1]) { const c = X.cyl(0.11, 0.11, H - 1.0, "#d1d5db", { m: 0.85, r: 0.22 }); c.position.set(s * sp / 2, 1.0, 0); g.add(c); }
  const top = X.rbox(sp + 0.8, 0.55, 0.9, 0.06, o.c || "#334155", { r: 0.5 }); top.position.y = H; g.add(top);
  const xh = new T.Group(); g.add(xh); xh.add(X.rbox(sp + 0.7, 0.5, 0.8, 0.06, o.xc || "#1d4ed8", { r: 0.45, m: 0.2 }));
  const lc = X.cyl(0.2, 0.2, 0.32, "#9ca3af", { m: 0.7, r: 0.3 }); lc.position.y = -0.32; xh.add(lc);
  X.add(g, o.x || 0, 0, o.z || 0); X.tag(base, o.name || "Универсал сорилтын машин");
  return { g, xh, sp, H };
}

const M = {};

/* ======================= cryst — керамик ба полимерын бүтэц, цэгэн дефект ======================= */
M.cryst = (X) => {
  const P = X.p, S3 = Math.sqrt(3), BX = -1.0, YC = 2.2;
  // r — Шэнноны ионы радиус (нм, бодит CN-д), A — атомын масс, ρ — лавлах нягт (г/см³), ca/cc — анион/катионы өнгө
  const ION = {
    nacl: { n: "NaCl (хадны давс)", c: "Na⁺", a: "Cl⁻", rc: 0.102, ra: 0.181, Ac: 22.99, Aa: 35.45, rho: 2.165, st: "rs", cn: 6, ca: "#22c55e", cc: "#8b5cf6" },
    mgo: { n: "MgO (периклаз)", c: "Mg²⁺", a: "O²⁻", rc: 0.072, ra: 0.140, Ac: 24.31, Aa: 16.0, rho: 3.58, st: "rs", cn: 6, ca: "#ef4444", cc: "#f59e0b" },
    cscl: { n: "CsCl", c: "Cs⁺", a: "Cl⁻", rc: 0.174, ra: 0.181, Ac: 132.91, Aa: 35.45, rho: 3.99, st: "cc", cn: 8, ca: "#22c55e", cc: "#a855f7" },
    zns: { n: "ZnS (сфалерит)", c: "Zn²⁺", a: "S²⁻", rc: 0.060, ra: 0.184, Ac: 65.38, Aa: 32.06, rho: 4.09, st: "zb", cn: 4, ca: "#eab308", cc: "#94a3b8" },
    caf2: { n: "CaF₂ (флюорит)", c: "Ca²⁺", a: "F⁻", rc: 0.112, ra: 0.133, Ac: 40.08, Aa: 19.0, rho: 3.18, st: "fl", cn: 8, ca: "#a3e635", cc: "#38bdf8" },
    bto: { n: "BaTiO₃ (перовскит)", c: "Ti⁴⁺", a: "O²⁻", rc: 0.0605, ra: 0.140, Ac: 47.87, Aa: 16.0, rho: 6.02, st: "pv", cn: 6, rA: 0.161, AA: 137.33, A: "Ba²⁺", ca: "#ef4444", cc: "#cbd5e1" },
  };
  const STN = { rs: "хадны давсны (Fm3̄m)", cc: "CsCl-ийн (Pm3̄m)", zb: "цайрын хольцын (F4̄3m)", fl: "флюоритын (Fm3̄m)", pv: "перовскитын (Pm3̄m)" };
  const FCC = [[0, 0, 0], [0.5, 0.5, 0], [0.5, 0, 0.5], [0, 0.5, 0.5]], TET4 = [[0.25, 0.25, 0.25], [0.75, 0.75, 0.25], [0.75, 0.25, 0.75], [0.25, 0.75, 0.75]];
  const TET8 = [0.25, 0.75].flatMap((x) => [0.25, 0.75].flatMap((y) => [0.25, 0.75].map((z) => [x, y, z])));
  const BAS = { rs: [FCC, [[0.5, 0, 0], [0, 0.5, 0], [0, 0, 0.5], [0.5, 0.5, 0.5]]], cc: [[[0, 0, 0]], [[0.5, 0.5, 0.5]]], zb: [FCC, TET4], fl: [TET8, FCC], pv: [[[0.5, 0.5, 0], [0.5, 0, 0.5], [0, 0.5, 0.5]], [[0.5, 0.5, 0.5]], [[0, 0, 0]]] };
  // Q — хос дефект үүсэх энерги (эВ), Em — шилжих энерги, es = exp(S/2k), Tm — хайлах (K) — сургалтын утга
  const DEF = {
    nacl: { n: "NaCl — Шоттки хос (V′Na + V•Cl)", Q: 2.3, Em: 0.70, es: 150, Tm: 1074, f: false },
    kcl: { n: "KCl — Шоттки хос (V′K + V•Cl)", Q: 2.5, Em: 0.75, es: 100, Tm: 1043, f: false },
    agbr: { n: "AgBr — катионы Френкель (Ag•i + V′Ag)", Q: 1.1, Em: 0.15, es: 50, Tm: 705, f: true },
    caf2: { n: "CaF₂ — анионы Френкель (F′i + V•F)", Q: 2.7, Em: 0.60, es: 30, Tm: 1691, f: true },
  };
  // ρc/ρa — кристалл/аморф нягт, mu — давтагдах нэгжийн масс, nb — нэгж дэх гол гинжний холбоо, cinf — Флорийн харьцаа, xc — хөргөлтөөр X_c (%)
  const POL = {
    hdpe: { n: "HDPE (их нягттай полиэтилен)", rc: 1.0, ra: 0.855, mu: 28.05, nb: 2, cinf: 6.7, xc: [62, 70, 76, 81] },
    ldpe: { n: "LDPE (салаалсан полиэтилен)", rc: 1.0, ra: 0.855, mu: 28.05, nb: 2, cinf: 6.7, xc: [36, 42, 47, 50] },
    pp: { n: "iPP (изотакт полипропилен)", rc: 0.946, ra: 0.855, mu: 42.08, nb: 2, cinf: 5.8, xc: [40, 50, 57, 63] },
    pet: { n: "PET (полиэтилентерефталат)", rc: 1.455, ra: 1.335, mu: 192.2, nb: 10, cinf: 4.2, xc: [3, 22, 33, 40] },
    pa66: { n: "PA66 (полиамид 6,6)", rc: 1.24, ra: 1.07, mu: 226.3, nb: 14, cinf: 6.1, xc: [24, 34, 41, 46] },
  };
  const COOL = { q: "Мөсөн усанд түргэн хөргөсөн", a: "Агаарт хөргөсөн", s: "Зууханд удаан хөргөсөн", n: "T_m − 30 °C-д зөөлрүүлсэн" }, CK = ["q", "a", "s", "n"];
  const aOf = (c) => { const s = c.rc + c.ra; return c.st === "rs" || c.st === "pv" ? 2 * s : c.st === "cc" ? 2 * s / S3 : 4 * s / S3; };
  const massOf = (c) => c.st === "cc" ? c.Ac + c.Aa : c.st === "pv" ? c.AA + c.Ac + 3 * c.Aa : c.st === "fl" ? 4 * c.Ac + 8 * c.Aa : 4 * (c.Ac + c.Aa);
  const vs = (r) => 4 / 3 * Math.PI * r ** 3;
  const volIon = (c) => c.st === "cc" ? vs(c.rc) + vs(c.ra) : c.st === "pv" ? vs(c.rA) + vs(c.rc) + 3 * vs(c.ra) : c.st === "fl" ? 4 * vs(c.rc) + 8 * vs(c.ra) : 4 * (vs(c.rc) + vs(c.ra));
  const cnOf = (x) => x < 0.155 ? 2 : x < 0.225 ? 3 : x < 0.414 ? 4 : x < 0.732 ? 6 : x < 1 ? 8 : 12;
  function ionCalc(k) { const c = ION[k], x = c.rc / c.ra, a = aOf(c), rho = massOf(c) / (a ** 3 * 1e-21 * NAV); return { k, c, x, cn: cnOf(x), a, rho, err: (rho - c.rho) / c.rho * 100, apf: volIon(c) / a ** 3, t: c.rA ? (c.rA + c.ra) / (Math.SQRT2 * (c.rc + c.ra)) : null }; }
  // масс үйлчлэлийн хууль: [V_c][V_a] = x_i², [V_c] = [V_a] + x_d (хольцоор үүссэн катионы сул орон)
  const xv = (d, Tk, ppm) => { const xi = d.es * Math.exp(-d.Q / (2 * KB * Tk)), xd = ppm * 1e-6; return { xi, x: xd / 2 + Math.sqrt(xd * xd / 4 + xi * xi) }; };
  const lnST = (d, Tk, ppm) => Math.log(4.0e7 * xv(d, Tk, ppm).x) - d.Em / (KB * Tk);

  /* ---- 3D: эргэдэг загварын тавцан, зуух + импеданс анализатор, нягтын градиент багана ---- */
  X.add(X.cyl(2.5, 2.7, 0.22, "#334155", { m: 0.3, r: 0.5 }), BX, 0, 0.2);
  const mg = new T.Group(); X.add(mg, BX, 0, 0.2);
  const atoms = imesh(X, new T.SphereGeometry(1, 18, 12), new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, metalness: 0.05 }), 340, mg); atoms.castShadow = true;
  const ghost = imesh(X, new T.SphereGeometry(1, 14, 10), own(X, "#ffffff", { op: 0.3, e: "#ef4444", ei: 0.6 }), 16, mg);
  const inter = imesh(X, new T.SphereGeometry(1, 12, 8), own(X, "#fde047", { e: "#facc15", ei: 0.5 }), 16, mg);
  const beads = imesh(X, new T.SphereGeometry(1, 8, 6), new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 }), 700, mg);
  const cW = X.col("#ffffff"), cCr = X.col("#2563eb"), cAm = X.col("#f59e0b");
  fillC(atoms, 340, cW); fillC(beads, 700, cW); fillC(ghost, 16, cW); fillC(inter, 16, cW);
  const bonds = pline(X, 24, "#fbbf24", { seg: true, parent: mg });
  X.tag(atoms, "Ионы талстын загвар (2×2×2 эгэл үүр) — шар шугам: төв катионы координацийн олон талт");
  X.tag(beads, "Полимерын гинж: цэнхэр — нугалсан ламель (кристалл), улбар шар — аморф хэсэг");
  const lbl = X.label("", [BX, 4.6, 0.2]);
  const gDef = new T.Group(); X.add(gDef, 0, 0, 0);
  const fur = furnace(X, { w: 2.0, h: 1.7, d: 1.6, name: "Хоолой зуух — дээжийг тогтмол T-д барина (±1 K)" }); fur.g.position.set(4.6, 0, -0.6); gDef.add(fur.g);
  const imp = X.device({ w: 2.0, h: 1.2, d: 1.3, label: "Импеданс анализатор", screen: { bg: "#04120c", fg: "#7dffb2", px: 256 } }); imp.g.position.set(4.6, 0, 1.6); gDef.add(imp.g); X.tag(imp.g.children[0], "Импеданс анализатор: Найквист → эзэлхүүний эсэргүүцэл R_b → σ = t/(R_b·A)");
  gDef.add(X.wire([4.0, 0.9, 2.2], [4.2, 0.6, 0.2], "#dc2626", { sag: 0.4 }));
  const gPol = new T.Group(); X.add(gPol, 5.4, 0, 0.7);
  const CH = 4.4, Y0C = 0.3; gPol.add(X.cyl(0.62, 0.7, 0.3, "#334155", { m: 0.3 }));
  const [gcv, gc] = canvas(32, 256); { const gr = gc.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#e0f2fe"); gr.addColorStop(1, "#0ea5e9"); gc.fillStyle = gr; gc.fillRect(0, 0, 32, 256); }
  const liq = X.cyl(0.3, 0.3, CH, own(X, "#ffffff", { op: 0.55, map: ctex(gcv) })); liq.position.y = Y0C; gPol.add(liq);
  const tubeG = X.cyl(0.34, 0.34, CH + 0.4, X.glass(), { open: true }); tubeG.position.y = Y0C; gPol.add(tubeG);
  const floats = imesh(X, new T.SphereGeometry(0.075, 12, 8), new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 }), 5, gPol);
  const FC = ["#ef4444", "#f59e0b", "#22c55e", "#3b82f6", "#a855f7"].map((h) => X.col(h)); for (let i = 0; i < 5; i++) floats.setColorAt(i, FC[i]);
  const pellet = X.cyl(0.11, 0.11, 0.06, "#f8fafc", { r: 0.4 }); gPol.add(pellet);
  X.tag(tubeG, "Нягтын градиент багана (ASTM D1505): дээрээс доош нягт өснө; өнгөт бөмбөлгүүд — нягт нь мэдэгдэх калибровкийн хөвүүр");
  const pnl = panel(X, 5.6, 2.2, BX + 0.6, 0, -2.7, { y0: 4.0, tag: "Тооцооны самбар" });

  let seed = 1, sec = "ion", ic = null, dpts = [], dfit = null, pol = null, pm = [], sink = -1, sinkY = 0, seen = [], dirty = true, rot = 0;
  const g8 = gate(8);
  const colY = (r) => Y0C + (1 - clamp((r - pol.lo) / (pol.hi - pol.lo), 0, 1)) * CH;

  function buildIon() {
    const k = opt(P.cmp, ION, "nacl"), c = ION[k], a = aOf(c), sc = 3.2 / (2 * a), f = P.sf ? 1 : 0.5, B = BAS[c.st], rr = [c.ra, c.rc, c.rA || 0], cl = [X.col(c.ca), X.col(c.cc), X.col("#0ea5e9")], pos = [];
    let n = 0; const wp = (p) => [(p[0] - 1) * a * sc, YC + (p[2] - 1) * a * sc, (p[1] - 1) * a * sc];
    for (let t = 0; t < B.length; t++) for (const b of B[t]) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (let q = 0; q < 3; q++) {
      const p = [b[0] + i, b[1] + j, b[2] + q]; if (p[0] > 2.001 || p[1] > 2.001 || p[2] > 2.001 || n >= 340) continue;
      const w = wp(p); put(atoms, n, w[0], w[1], w[2], rr[t] * sc * f); atoms.setColorAt(n, cl[t]); pos.push([t, p]); n++; }
    for (let i = n; i < 340; i++) hide(atoms, i);
    let ci = -1, bd = 1e9; pos.forEach(([t, p], i) => { if (t !== 1) return; const d = (p[0] - 1) ** 2 + (p[1] - 1) ** 2 + (p[2] - 1) ** 2; if (d < bd - 1e-9) { bd = d; ci = i; } });
    const seg = []; if (ci >= 0) { const q = pos[ci][1], ds = pos.map(([t, p]) => t === 0 ? Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) : 1e9), dm = Math.min(...ds);
      ds.forEach((d, i) => { if (d < dm * 1.05 && seg.length < 24) seg.push(wp(q), wp(pos[i][1])); }); }
    bonds.set(seg); bonds.ln.visible = true; upd(atoms); ic = ionCalc(k); ic.ncn = seg.length / 2;
    for (let i = 0; i < 16; i++) { hide(ghost, i); hide(inter, i); } upd(ghost); upd(inter);
    setL(lbl, `${c.n}: ${c.c} (катион) — ${c.a} (анион)`);
  }
  function buildDef() {
    const d = DEF[opt(P.dsys, DEF, "nacl")], Tk = num(P.T, 300, 1700, 800), s = xv(d, Math.min(Tk, d.Tm), num(P.ppm, 0, 500, 20)), r = rng(seed ^ 0x51), NXY = 8, sp = 0.42, cA = X.col("#22c55e"), cC = X.col("#8b5cf6");
    let n = 0; for (let i = 0; i < NXY; i++) for (let j = 0; j < NXY; j++) for (let k = 0; k < 2; k++) { const t = (i + j + k) & 1; put(atoms, n, (i - 3.5) * sp, 1.3 + k * sp, (j - 3.5) * sp, t ? 0.1 : 0.165); atoms.setColorAt(n, t ? cC : cA); n++; }
    for (let i = n; i < 340; i++) hide(atoms, i);
    const nd = clamp(Math.round(1.6 * (Math.log10(s.x) + 8.5)), 0, 8);
    for (let i = 0; i < 16; i++) { hide(ghost, i); hide(inter, i); }
    for (let q = 0; q < nd; q++) {
      const i = 1 + ((r() * 6) | 0), j = 1 + ((r() * 6) | 0), base = (i * NXY + j) * 2 + 1, t = (i + j + 1) & 1;
      hide(atoms, base); put(ghost, q * 2, (i - 3.5) * sp, 1.3 + sp, (j - 3.5) * sp, 0.15);
      if (d.f) put(inter, q, (i - 3) * sp, 1.3 + sp * 1.5, (j - 3) * sp, t ? 0.08 : 0.12);
      else { const i2 = clamp(i + 1, 0, 7), b2 = (i2 * NXY + j) * 2 + 1; hide(atoms, b2); put(ghost, q * 2 + 1, (i2 - 3.5) * sp, 1.3 + sp, (j - 3.5) * sp, 0.15); }
    }
    upd(atoms); upd(ghost); upd(inter); bonds.ln.visible = false; fur.set(Tk - 273, false);
    setL(lbl, `${d.n}: x_v ≈ ${sci(s.x, 1)} (шар/улаан — дефект, логарифм масштабаар)`);
  }
  function buildPol() {
    const pk = opt(P.pol, POL, "hdpe"), p = POL[pk], ci = Math.max(0, CK.indexOf(P.cool)), r = rng(seed ^ 0x77 ^ (ci * 131) ^ (pk.length * 977)), xc = clamp(p.xc[ci] + r.g() * 1.2, 1, 95), rho = 1 / (xc / 100 / p.rc + (1 - xc / 100) / p.ra);
    const Mn = num(P.mn, 5, 500, 120), DP = Mn * 1000 / p.mu, Nb = DP * p.nb, Lc = Nb * 0.154 * 0.816, Rrms = 0.154 * Math.sqrt(p.cinf * Nb), lo = p.ra - 0.012, hi = p.rc + 0.012;
    pol = { pk, p, ci, xc, rho, Mn, DP, Lc, Rrms, lo, hi, fl: [0, 1, 2, 3, 4].map((i) => lo + (hi - lo) * (0.08 + i * 0.21)) };
    const NB = isLow() ? 420 : 680, nc = Math.round(NB * xc / 100), lam = [1.2, 2.3, 3.4]; let n = 0;
    for (let st = 0; n < nc; st++) { const Lm = st % 3, k = (st / 3) | 0, gx = k % 13, gz = (k / 13) | 0; if (gz > 7) break; for (let s = 0; s < 6 && n < nc; s++) { put(beads, n, -1.65 + gx * 0.27, lam[Lm] - 0.22 + s * 0.088, -0.95 + gz * 0.27, 0.05); beads.setColorAt(n, cCr); n++; } }
    let x = 0, y = 1.75, z = 0;
    for (; n < NB; n++) { x = clamp(x + r.g() * 0.15, -1.8, 1.8); z = clamp(z + r.g() * 0.15, -1.1, 1.1); y = clamp(y + r.g() * 0.15, 0.5, 4.0); for (const l of lam) if (Math.abs(y - l) < 0.3) y = y > l ? l + 0.31 : l - 0.31; put(beads, n, x, y, z, 0.05); beads.setColorAt(n, cAm); }
    for (let i = NB; i < 700; i++) hide(beads, i); upd(beads);
    pol.fl.forEach((rf, i) => put(floats, i, (i % 2 ? 0.12 : -0.12), colY(rf), (i % 2 ? -0.08 : 0.08))); upd(floats);
    if (sink < 0) pellet.position.y = Y0C + CH + 0.15;
    setL(lbl, `${p.n}: ${COOL[CK[ci]]}`);
  }
  function show() {
    atoms.visible = sec !== "poly"; ghost.visible = inter.visible = sec === "def"; beads.visible = sec === "poly"; gDef.visible = sec === "def"; gPol.visible = sec === "poly"; bonds.ln.visible = sec === "ion";
    X.act("fit", { disabled: sec !== "def" }); X.act("meas", { disabled: sink >= 0 });
  }
  function refresh() { sec = opt(P.sec, { ion: 1, def: 1, poly: 1 }, "ion"); show(); if (sec === "ion") buildIon(); else if (sec === "def") buildDef(); else buildPol(); setChart(); dirty = true; }

  function fit2() {
    const s = dpts.slice().sort((p, q) => p[0] - q[0]); if (s.length < 3) return null; const one = lfit(s); let best = null;
    for (let k = 2; k <= s.length - 2; k++) { const a = lfit(s.slice(0, k)), b = lfit(s.slice(k)); if (!a || !b) continue; const e = a.sse + b.sse; if (!best || e < best.e) best = { a, b, e, k, xk: (b.a - a.a) / (a.b - b.b) }; }
    const two = best && best.e < one.sse * 0.5 && best.a.b < best.b.b - 1e-6;
    return two ? { two: true, Ehi: -best.a.b * KB * 1000, Elo: -best.b.b * KB * 1000, A: best.a, B: best.b, xk: best.xk, s } : { two: false, Ehi: -one.b * KB * 1000, A: one, s };
  }
  function measDef(Tk) {
    const d = DEF[opt(P.dsys, DEF, "nacl")], ppm = num(P.ppm, 0, 500, 20), r = rng(seed ^ Math.round(Tk * 7) ^ dpts.length * 31);
    if (Tk >= d.Tm) { X.note(`${nf(Tk, 0)} K ≥ хайлах цэг ${d.Tm} K — талст хайлна, хэмжилт хийхгүй`, true); return null; }
    const y = lnST(d, Tk, ppm) + r.g() * 0.04, sig = Math.exp(y) / Tk; dpts.push([+(1000 / Tk).toFixed(4), +y.toFixed(4)]); if (dpts.length > 40) dpts.shift();
    X.row(["Дефект", d.n.split(" — ")[0], `T = ${nf(Tk, 0)} K, ${nf(ppm, 0)} ppm Ca²⁺`, `σ = ${sci(sig, 2)} S/см`, `ln σT = ${nf(y, 3)}`, `x_v = ${sci(xv(d, Tk, ppm).x, 2)}`]); return y;
  }
  function measPol() {
    const r = rng(seed ^ 0x99 ^ pm.length * 17), rm = pol.rho + r.g() * 0.0006, x = pol.p.rc * (rm - pol.p.ra) / (rm * (pol.p.rc - pol.p.ra)) * 100;
    pm.push([+rm.toFixed(4), +x.toFixed(2)]); if (pm.length > 30) pm.shift();
    X.row(["Полимер", pol.p.n.split(" (")[0], COOL[CK[pol.ci]], `ρ = ${nf(rm, 4)} г/см³`, `X_c = ${nf(x, 1)} %`, `DP ${nf(pol.DP, 0)}, r_rms ${nf(pol.Rrms, 1)} нм`]);
    X.step(4); X.step(5); return x;
  }
  function setChart() {
    if (sec === "ion") {
      X.chartCfg({ x: "r_c / r_a", y: "Координацийн тоо (CN)", type: "both", series: [{ n: "Паулингийн муж", c: "#64748b" }, { n: "Шалгасан нэгдэл (бодит CN)", c: "#dc2626" }], xr: [0, 1.1], yr: [0, 13], logy: false, lines: [0.155, 0.225, 0.414, 0.732, 1].map((x) => ({ x, n: nf(x, 3), c: "#94a3b8" })) });
      const st = []; for (let i = 0; i <= 110; i++) st.push([i / 100, cnOf(i / 100)]); X.plotSet(0, st); X.plotSet(1, seen.map((k) => ionCalc(k)).sort((a, b) => a.x - b.x).map((q) => [+q.x.toFixed(3), q.c.cn]));
    } else if (sec === "def") {
      X.chartCfg({ x: "1000/T, K⁻¹", y: "ln(σT), S·K/см", type: "both", series: [{ n: "Хэмжилт", c: "#2563eb" }, { n: "Дотоод муж (тохируулга)", c: "#dc2626" }, { n: "Гадаад муж (тохируулга)", c: "#16a34a" }], xr: null, yr: null, logy: false, lines: [] });
      X.plotSet(0, dpts.slice().sort((p, q) => p[0] - q[0])); const f = dfit;
      if (f) { const x0 = f.s[0][0], x1 = f.s[f.s.length - 1][0], xm = f.two ? f.xk : x1; X.plotSet(1, [[x0, f.A.a + f.A.b * x0], [xm, f.A.a + f.A.b * xm]].map((p) => p.map((v) => +v.toFixed(4)))); X.plotSet(2, f.two ? [[xm, f.B.a + f.B.b * xm], [x1, f.B.a + f.B.b * x1]].map((p) => p.map((v) => +v.toFixed(4))) : []); } else { X.plotSet(1, []); X.plotSet(2, []); }
    } else {
      const p = pol.p, cur = []; for (let i = 0; i <= 40; i++) { const rr = lerp(p.ra, p.rc, i / 40); cur.push([+rr.toFixed(4), +(p.rc * (rr - p.ra) / (rr * (p.rc - p.ra)) * 100).toFixed(2)]); }
      X.chartCfg({ x: "Нягт ρ, г/см³", y: "Кристаллшил X_c, %", type: "both", series: [{ n: `${p.n.split(" (")[0]}: X_c(ρ)`, c: "#64748b" }, { n: "Хэмжсэн дээж", c: "#dc2626" }], xr: [p.ra, p.rc], yr: [0, 100], logy: false, lines: [] });
      X.plotSet(0, cur); X.plotSet(1, pm.filter((q) => q[0] >= p.ra - 0.02 && q[0] <= p.rc + 0.02));
    }
  }
  function drawScr() {
    dirty = false;
    pnl.scr.set((c, W, H) => {
      if (sec === "ion") { const q = ic, c0 = q.c, ok = q.ncn === q.cn;
        board(c, W, H, `ИОНЫ ТАЛСТ · ${c0.n} · ${STN[c0.st]} бүтэц`, [["r_c / r_a (Шэннон)", `${nf(c0.rc, 4)} / ${nf(c0.ra, 3)} = ${nf(q.x, 3)}`], ["Паулингийн таамаг CN", `${q.cn}`, "#fde68a"], ["3D торноос тоолсон хөрш", `${q.ncn} ${ok ? "✓ тохирсон" : "≠"}`, ok ? "#86efac" : "#fca5a5"],
          ["Торны параметр a", `${nf(q.a, 4)} нм`], ["Нягт ρ = n′ΣA/(V_c·N_A)", `${nf(q.rho, 3)} г/см³ (лавлах ${nf(c0.rho, 2)}, ${q.err >= 0 ? "+" : ""}${nf(q.err, 1)} %)`, Math.abs(q.err) < 5 ? "#86efac" : "#fde68a"],
          ["Ионы савлалтын хувь", `${nf(q.apf * 100, 1)} %`], q.t ? ["Гольдшмидтын t-фактор", `${nf(q.t, 3)} ${q.t > 1 ? "→ тетрагонал (сегнетоцахилгаан)" : "→ куб/ромбо"}`, "#c4b5fd"] : ["Цахилгаан саармаг байдал", "катион/анионы цэнэг тэнцүү ✓"]], { x1: W * 0.47 }); }
      else if (sec === "def") { const d = DEF[opt(P.dsys, DEF, "nacl")], Tk = num(P.T, 300, 1700, 800), ppm = num(P.ppm, 0, 500, 20), s = xv(d, Math.min(Tk, d.Tm), ppm), f = dfit;
        board(c, W, H, `ЦЭГЭН ДЕФЕКТ · ${d.n}`, [["T / хольц", `${nf(Tk, 0)} K / ${nf(ppm, 0)} ppm Ca²⁺${Tk >= d.Tm ? " — ХАЙЛСАН" : ""}`, Tk >= d.Tm ? "#fca5a5" : null], ["Дотоод x_i = e^(S/2k)·e^(−Q/2kT)", sci(s.xi, 2)], ["Сул орны хувь x_v", `${sci(s.x, 2)} (${s.xi > ppm * 1e-6 ? "дотоод муж" : "гадаад муж"})`, "#fde68a"],
          ["Хэмжсэн цэг", `${dpts.length}`], ["E (өндөр T) = Q/2 + E_m", f ? `${nf(f.Ehi, 3)} эВ` : "—"], ["E (бага T) = E_m", f && f.two ? `${nf(f.Elo, 3)} эВ` : "—"], ["Q = 2(E_өндөр − E_бага)", f && f.two ? `${nf(2 * (f.Ehi - f.Elo), 2)} эВ (лавлах ${nf(d.Q, 1)})` : "хугарал хараахан алга", "#86efac"], ["Хугарлын T", f && f.two ? `${nf(1000 / f.xk, 0)} K` : "—"]], { x1: W * 0.5 }); }
      else { const q = pol, last = pm[pm.length - 1];
        board(c, W, H, `ПОЛИМЕР · ${q.p.n}`, [["ρ_c / ρ_a (100 % / 0 %)", `${nf(q.p.rc, 3)} / ${nf(q.p.ra, 3)} г/см³`], ["Хөргөлт", COOL[CK[q.ci]]], ["Баганын муж (калибровк 5 хөвүүр)", `${nf(q.lo, 3)}–${nf(q.hi, 3)} г/см³`], ["Хэмжсэн ρ → X_c", last ? `${nf(last[0], 4)} г/см³ → ${nf(last[1], 1)} %` : "дээжийг баганад хий", "#fde68a"],
          ["M_n → DP = M_n/M₀", `${nf(q.Mn, 0)} кг/моль → ${nf(q.DP, 0)}`], ["Гол гинжний холбоо N", nf(q.DP * q.p.nb, 0)], ["Контурын урт L = N·l·sin(θ/2)", `${nf(q.Lc / 1000, 2)} мкм`], ["rms зай √(C∞·N)·l", `${nf(q.Rrms, 1)} нм (C∞ ${q.p.cinf})`, "#c4b5fd"]], { x1: W * 0.5 }); }
    });
  }

  let ldK = ""; // load(): ижил snap дахин ирвэл юу ч хийхгүй
  const I = {
    title: "Керамик ба полимерын бүтэц: радиусын харьцаа ба координац, цэгэн дефектийн тэнцвэр, полимерын кристаллшил",
    goal: "Ионы талстад <b>Паулингийн радиусын харьцаагаар</b> координацийн тоог таамаглаж 3D торноос шалгах, торны параметр ба <b>онолын нягтыг</b> тооцох; <b>Шоттки/Френкелийн</b> дефектийн концентрацыг ионы дамжуулалтын Arrhenius муруйн дотоод/гадаад мужаас <b>Q</b>-г тодорхойлох; полимерын нягтыг <b>градиент баганаар</b> хэмжиж кристаллшил, полимержилтийн зэрэг, гинжний хэмжээг олох.",
    kit: ["Ионы талстын 3D загвар (NaCl, MgO, CsCl, ZnS, CaF₂, BaTiO₃)", "Хоолой зуух + импеданс анализатор (ионы дамжуулалт)", "CaCl₂ хольцтой NaCl, KCl, AgBr, CaF₂ дээж", "Нягтын градиент багана (ASTM D1505), калибровкийн 5 хөвүүр", "HDPE, LDPE, iPP, PET, PA66 мөхлөг"],
    theory: "<p><b>Паулингийн 1-р дүрэм:</b> катион хамгийн олон анионтой хүрэлцэх CN: r_c/r_a &lt; 0.155 → 2; 0.155–0.225 → 3; 0.225–0.414 → 4; 0.414–0.732 → 6; 0.732–1 → 8; &gt; 1 → 12. Цахилгаан саармаг байдал томьёог тодорхойлно.</p>" +
      "<p><b>Торны параметр:</b> хадны давс a = 2(r_c + r_a); CsCl a√3 = 2(r_c + r_a); сфалерит, флюорит a√3 = 4(r_c + r_a); перовскит a = 2(r_B + r_O). <b>Нягт:</b> ρ = n′(ΣA_C + ΣA_A)/(V_c·N_A). Гольдшмидт t = (r_A + r_O)/(√2(r_B + r_O)).</p>" +
      "<p><b>Шоттки:</b> n_s/N = exp(S/2k)·exp(−Q_s/2kT); <b>Френкель:</b> n_f/√(N·N_i) = exp(−Q_f/2kT). Хоёр валенттай хольц (Ca²⁺ → Na⁺ байранд) нэмэлт катионы сул орон үүсгэнэ: [V′] = [V•] + x_d. Ионы дамжуулалт σT = A·x_v·exp(−E_m/kT): өндөр T-д налуу −(Q/2 + E_m)/k, бага T-д −E_m/k → Q = 2(E₁ − E₂).</p>" +
      "<p><b>Полимерын кристаллшил:</b> X_c = ρ_c(ρ − ρ_a)/(ρ(ρ_c − ρ_a)); DP = M_n/M₀; чөлөөт холбоост гинж r_rms = l√(C∞·N), контурын урт L = N·l·sin(θ/2), θ = 109.5°. Q, E_m, C∞ — сургалтын утга.</p>",
    safety: "Зуух 1000 K хүртэл халдаг — дулаан тусгаарлах бээлий, дээжийг хямсаагаар. Градиент баганын шингэн (усан этанол, ZnCl₂ эсвэл CCl₄-гүй орлуулагч) — хий сорогч шүүгээнд, нүдний хамгаалалттай; баганыг доргиовол градиент эвдэрнэ.",
    steps: ["3-аас доошгүй ионы нэгдэлд r_c/r_a → CN таамаглаж, 3D торноос хөршийг тоолж шалгана", "Онолын нягтыг лавлах утгатай харьцуулж зөрүүг тайлбарлана", "Дефектийн системийг сонгож 6+ температурт σ хэмжинэ (Arrhenius)", "Хоёр мужийн налуугаас Q ба E_m-ийг тодорхойлно", "Полимерын мөхлөгийг градиент баганад хийж нягтыг уншина", "Хөргөлтийн нөлөө, X_c, DP, гинжний хэмжээг дүгнэнэ"],
    params: [
      { k: "sec", n: "Хэсэг", opts: [["ion", "Ионы талст: радиусын харьцаа → CN, нягт"], ["def", "Цэгэн дефект: Шоттки/Френкель, хольц"], ["poly", "Полимер: кристаллшил, гинж"]], v: "ion" },
      { k: "cmp", n: "Ионы нэгдэл", opts: Object.keys(ION).map((k) => [k, ION[k].n]), v: "nacl" },
      { k: "sf", n: "Ионыг бодит хэмжээгээр (хүрэлцэх)", bool: true, v: false },
      { k: "dsys", n: "Дефектийн систем", opts: Object.keys(DEF).map((k) => [k, DEF[k].n]), v: "nacl" },
      { k: "T", n: "Температур", u: "K", min: 400, max: 1600, step: 10, v: 800 },
      { k: "ppm", n: "Хоёр валенттай хольц (Ca²⁺)", u: "ppm", min: 0, max: 200, step: 1, v: 20 },
      { k: "pol", n: "Полимер", opts: Object.keys(POL).map((k) => [k, POL[k].n]), v: "hdpe" },
      { k: "cool", n: "Хөргөлтийн горим", opts: CK.map((k) => [k, COOL[k]]), v: "a" },
      { k: "mn", n: "Тоон дундаж молекул масс M_n", u: "кг/моль", min: 5, max: 500, step: 5, v: 120 },
    ],
    actions: [{ k: "meas", n: "Хэмжих / тооцоолох", pri: true, icon: "play" }, { k: "all", n: "Цуврал (бүх нэгдэл / T-шүүрдэлт / бүх хөргөлт)", icon: "list" }, { k: "fit", n: "Arrhenius тохируулга", icon: "chart" }, { k: "new", n: "Шинэ дээж (seed)", icon: "shuffle" }],
    chart: { x: "r_c / r_a", y: "CN", type: "both", series: [{ n: "Паулингийн муж" }, { n: "Нэгдэл" }] },
    cols: ["Хэсэг", "Объект", "Нөхцөл", "Хэмжсэн", "Тооцоолсон", "Дүгнэлт / лавлах"],
    view: { pos: [1.2, 6.4, 12.2], target: [0.6, 2.6, 0] },
    reset() { seed = newSeed(); dpts = []; dfit = null; pm = []; seen = []; sink = -1; X.result(null); refresh(); },
    onParam(k) { if (k === "dsys" || k === "ppm") { dpts = []; dfit = null; } if (k === "pol" || k === "cool") sink = -1; refresh(); },
    onAction(k) {
      if (k === "new") { seed = newSeed(); dpts = []; dfit = null; pm = []; sink = -1; refresh(); X.note("Шинэ дээж: хэмжилтийн хэлбэлзэл шинэчлэгдлээ"); return; }
      if (sec === "ion") {
        const list = k === "all" ? Object.keys(ION) : [opt(P.cmp, ION, "nacl")];
        for (const key of list) { const q = ionCalc(key); if (!seen.includes(key)) seen.push(key); X.row(["Ионы талст", q.c.n, `r_c/r_a = ${nf(q.x, 3)}`, `CN бодит ${q.c.cn}`, `CN ${q.cn}; ρ ${nf(q.rho, 3)} г/см³`, `${q.cn === q.c.cn ? "тохирсон" : "зөрсөн"}; ρ лавлах ${q.c.rho} (${nf(q.err, 1)} %)`]); }
        X.step(0); if (seen.length >= 3) X.step(1); setChart(); dirty = true;
        const bad = seen.map(ionCalc).filter((q) => q.cn !== q.c.cn);
        X.result(`<b>Радиусын харьцааны дүрэм:</b> ${seen.length} нэгдэл шалгав — ${seen.length - bad.length} нь тохирсон${bad.length ? `, ${bad.map((q) => q.c.n).join(", ")} зөрсөн (ковалент холбоо, туйлшрал)` : ""}. ${ic ? `${ic.c.n}: a = ${nf(ic.a, 4)} нм, ρ = ${nf(ic.rho, 3)} г/см³ (лавлахаас ${nf(ic.err, 1)} %) — Шэнноны радиус CN-ээс хамаардаг тул бага зөрүү гарна.` : ""}`);
      } else if (sec === "def") {
        if (k === "meas") { if (measDef(num(P.T, 300, 1700, 800)) != null) X.step(2); }
        else if (k === "all") { const d = DEF[opt(P.dsys, DEF, "nacl")], t1 = Math.min(d.Tm - 15, 1600), t0 = Math.max(400, t1 * 0.5); for (let i = 0; i < 8; i++) measDef(Math.round(lerp(t0, t1, i / 7))); X.step(2); }
        else if (k === "fit") { dfit = fit2(); if (!dfit) { X.note("Тохируулгад 3-аас доошгүй хэмжилт хэрэгтэй", true); return; } X.step(3); const d = DEF[opt(P.dsys, DEF, "nacl")];
          X.result(dfit.two ? `<b>Arrhenius тохируулга:</b> өндөр T-ийн налуу E₁ = ${nf(dfit.Ehi, 3)} эВ, бага T-ийн E₂ = E_m = ${nf(dfit.Elo, 3)} эВ, хугарал ≈ ${nf(1000 / dfit.xk, 0)} K → <b>Q = 2(E₁ − E₂) = ${nf(2 * (dfit.Ehi - dfit.Elo), 2)} эВ</b> (лавлах ${d.Q} эВ). Хольц ихсэх тусам хугарал өндөр T рүү шилжинэ.`
            : `<b>Нэг налуу:</b> E = ${nf(dfit.Ehi, 3)} эВ — бүх цэг нэг мужид байна. Хоёр мужийг ялгахын тулд T-ийн мужийг өргөсгө эсвэл хольцын хэмжээг өөрчил.`); }
        setChart(); dirty = true;
      } else {
        if (k === "meas") { if (sink >= 0) return; sink = 0; sinkY = Y0C + CH + 0.15; X.act("meas", { disabled: true }); }
        else if (k === "all") { const ci0 = P.cool; for (const ck of CK) { P.cool = ck; buildPol(); measPol(); } P.cool = ci0; buildPol(); setChart(); dirty = true;
          X.result(`<b>${pol.p.n}:</b> хөргөлт удаашрах ба зөөлрүүлэх тусам ламель зузаарч X_c өснө (${pm.slice(-4).map((q) => nf(q[1], 0) + " %").join(" → ")}). Кристаллшил ихсэхэд нягт, хатуулаг, уян модуль өсөж, тунгалаг байдал, цохилтын бат бэх буурна.`); }
      }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); rot += dt * 0.12; if (sec === "ion") mg.rotation.y = rot;
      if (sink >= 0 && pol) { sink += dt; const ty = colY(pol.rho); sinkY = lerp(sinkY, ty, 1 - Math.exp(-dt * 2.2)); pellet.position.y = sinkY;
        if (sink > 3.2) { sink = -1; pellet.position.y = ty; X.act("meas", { disabled: false }); const x = measPol(); setChart(); dirty = true;
          X.result(`<b>Градиент баганын уншилт:</b> мөхлөг ${nf(pm[pm.length - 1][0], 4)} г/см³ түвшинд тогтов → X_c = ${nf(x, 1)} % (${COOL[CK[pol.ci]]}). DP = ${nf(pol.DP, 0)}, контурын урт ${nf(pol.Lc / 1000, 2)} мкм боловч ороомгийн rms зай ердөө ${nf(pol.Rrms, 0)} нм.`); } }
      if (dirty && g8(dt)) drawScr();
    },
    read() {
      if (sec === "ion" && ic) return [["Нэгдэл", ic.c.n], ["r_c/r_a", nf(ic.x, 3)], ["CN (таамаг / 3D)", `${ic.cn} / ${ic.ncn}`], ["a", nf(ic.a, 4), "нм"], ["ρ", nf(ic.rho, 3), "г/см³"]];
      if (sec === "def") { const d = DEF[opt(P.dsys, DEF, "nacl")], Tk = num(P.T, 300, 1700, 800), s = xv(d, Math.min(Tk, d.Tm), num(P.ppm, 0, 500, 20)); return [["T", nf(Tk, 0), "K"], ["x_i", sci(s.xi, 2)], ["x_v", sci(s.x, 2)], ["Хэмжилт", dpts.length]]; }
      return pol ? [["Полимер", pol.p.n.split(" (")[0]], ["X_c (үнэн)", nf(pol.xc, 1), "%"], ["ρ", nf(pol.rho, 4), "г/см³"], ["DP", nf(pol.DP, 0)]] : [];
    },
    busy: () => sink >= 0,
    snap: () => ({ seed, dpts, pm, seen }),
    load(s) {
      if (!s || typeof s !== "object") return; const lk = JSON.stringify(s); if (lk === ldK) return; ldK = lk; const ns = (+s.seed >>> 0) || seed; seed = ns; dpts = ptsIn(s.dpts, 40); pm = ptsIn(s.pm, 30);
      seen = Array.isArray(s.seen) ? s.seen.filter((k) => has(ION, k)).slice(0, 6) : []; dfit = dpts.length >= 3 ? fit2() : null; refresh();
    },
    dispose() {},
  };
  return I;
};

/* ======================= metallo — дээж бэлтгэл, ASTM E45 оролцуулга, E112 Жеффрисийн талбайн арга, E562 ======================= */
M.metallo = (X) => {
  const P = X.p, IMG = 512;
  const STEEL = { c15: { n: "C15 (0.15 % C)", C: 0.15 }, c45: { n: "C45 (0.45 % C)", C: 0.45 }, c60: { n: "C60 (0.60 % C)", C: 0.60 } };
  const HT = { norm: { n: "Нормалчилсан 880 °C, агаарт", G: 8.0 }, ann: { n: "Зөөлрүүлсэн 900 °C, зууханд", G: 6.5 }, over: { n: "Хэт халсан 1100 °C (бүдүүн ширхэг)", G: 4.0 } };
  const GRIT = { 120: 125, 240: 58.5, 400: 35, 800: 21.8, 1200: 15.3 }; // FEPA P → зүлгүүрийн ширхэгийн дундаж хэмжээ, мкм
  const POLS = { d6: ["Алмаз 6 мкм", 6], d3: ["Алмаз 3 мкм", 3], d1: ["Алмаз 1 мкм", 1], cs: ["Коллоид SiO₂ 0.05 мкм", 0.05] };
  const FOV = { 100: 1100, 200: 550, 500: 220 }; // харагдах талбайн өргөн, мкм
  const fpOf = (C) => clamp((C - 0.022) / (0.76 - 0.022), 0, 1);
  const NAof = (G) => Math.pow(10, (G + 2.954) / 3.321928), GofNA = (na) => 3.321928 * Math.log10(Math.max(na, 1e-6)) - 2.954; // N_A — ширхэг/мм² (1×)
  // ASTM E45 A арга: 0.50 мм² талбайд (100×) хүнд байдлын 0.5…3 түвшний хил — A, B, C: нийт урт (мкм), D: тоо; нимгэн/зузаан — өргөнөөр
  const CLN = { clean: { n: "Цэвэр (вакуумаар боловсруулсан)", A: [2, 8, 25, 2, 4], B: [0.3, 15, 40], C: [0, 0, 0], D: [4, 3, 7] }, std: { n: "Энгийн бүтцийн ган", A: [6, 15, 60, 2, 6], B: [1, 30, 100], C: [0.8, 20, 60], D: [8, 3, 10] },
    free: { n: "Хурдан зүсэгдэх (0.3 % S)", A: [25, 20, 70, 3, 10], B: [0, 0, 0], C: [0, 0, 0], D: [4, 4, 10] } };
  const E45T = { A: [37, 127, 261, 436, 649, 898], B: [17, 77, 184, 343, 555, 822], C: [18, 76, 176, 320, 510, 746], D: [1, 4, 9, 16, 25, 36] }, E45W = { A: 4, B: 9, C: 5, D: 8 };
  const sev = (v, th) => { for (let i = th.length - 1; i >= 0; i--) if (v >= th[i]) return 0.5 * (i + 1); return 0; };
  const contrast = (te) => te <= 0 ? 0 : 1 - Math.exp(-te / 5), over = (te) => clamp((te - 25) / 30, 0, 1);

  /* ---- 3D: зүсэгч, суулгах пресс, зүлгэх/өнгөлөх машин, сийлбэрийн аяга, металлографийн микроскоп ---- */
  const STX = [-6.4, -3.9, -1.3, 1.2, 3.6], Z0 = 0.4;
  const cutB = X.add(X.rbox(2.2, 1.3, 1.8, 0.08, "#e5e7eb", { r: 0.5 }), STX[0], 0, Z0); X.tag(cutB, "Зүлгүүр дискт зүсэгч (хөргөх шингэнтэй): тэжээлийн хурд их бол дээж халж бичил бүтэц өөрчлөгдөнө");
  X.add(X.box(2.0, 1.0, 1.6, own(X, "#fb923c", { op: 0.3 })), STX[0], 1.3, Z0);
  const disc = X.add(X.cyl(0.62, 0.62, 0.04, "#7c2d12", { r: 0.8 }), STX[0] + 0.3, 1.95, Z0); disc.rotation.x = Math.PI / 2;
  const pr = X.add(X.rbox(1.4, 1.0, 1.4, 0.08, "#1e3a8a", { r: 0.45 }), STX[1], 0, Z0); X.tag(pr, "Халуун суулгах пресс: фенол нунтаг, 180 °C, ≈ 25 МПа, 6 мин + хөргөлт");
  X.add(X.cyl(0.42, 0.42, 1.1, "#94a3b8", { m: 0.8, r: 0.25 }), STX[1], 1.0, Z0);
  const hw = X.add(new T.Mesh(new T.TorusGeometry(0.35, 0.04, 8, 28), X.mat("#111827")), STX[1] + 0.75, 1.3, Z0); hw.rotation.y = Math.PI / 2;
  const gr = X.add(X.rbox(2.4, 0.85, 2.4, 0.1, "#e2e8f0", { r: 0.45 }), STX[2], 0, Z0); X.tag(gr, "Зүлгэх-өнгөлөх машин (Ø250 мм тавцан, 150–300 эрг/мин, усан хөргөлт)");
  X.add(X.cyl(1.1, 1.1, 0.22, X.mat("#94a3b8", { m: 0.6 }), { open: true }), STX[2], 0.85, Z0);
  const platM = new T.MeshStandardMaterial({ color: X.col("#78716c"), roughness: 0.9 }), plat = X.add(new T.Mesh(new T.CylinderGeometry(1.0, 1.0, 0.06, 40), platM), STX[2], 0.9, Z0);
  const bk = X.vessel("beaker", { r: 0.45, h: 1.0, color: "#fde68a", level: 0.45, op: 0.5 }); X.add(bk.g, STX[3], 0, Z0); X.tag(bk.glass, "2 % нитал (HNO₃ этанолд) — ферритийн ширхэгийн хил ба перлитийг илрүүлнэ");
  const ms = X.microscope(); X.add(ms.g, STX[4], 0, Z0 - 0.2); X.tag(ms.g.children[0], "Металлографийн (тусгасан гэрлийн) микроскоп + камер");
  const raw = X.box(0.5, 0.28, 0.32, "#9ca3af", { m: 0.85, r: 0.3 }), puck = X.cyl(0.32, 0.32, 0.24, "#1f2937", { r: 0.6 }), face = X.cyl(0.14, 0.14, 0.01, own(X, "#d1d5db", { m: 0.9, r: 0.15 }));
  const FC = [X.col("#a8a29e"), X.col("#f1f5f9"), X.col("#9ca3af")];
  face.position.y = 0.24; puck.add(face); const spec = new T.Group(); spec.add(raw, puck); X.add(spec, STX[0], 1.3, Z0); X.tag(puck, "Суулгасан дээж (Ø30 мм)");
  const pnl = panel(X, 6.4, 3.4, 1.8, 0, -2.7, { y0: 2.7, tag: "Микроскопын камер: бичил зураг ба хэмжилт" });
  const [mcv, mctx] = canvas(IMG, IMG);
  const SPOS = [[STX[0], 1.3, Z0 + 0.2], [STX[1], 2.1, Z0], [STX[2] + 0.45, 0.96, Z0], [STX[3], 0.45, Z0], [STX[4], 1.71, Z0 + 0.05]];

  let seed = 1, field = 0, st = null, op = null, img = null, fG = [], fV = [], fI = [], jef = null, cv = "g", dirty = true, rot = 0;
  const g8 = gate(8), tgt = [0, 0, 0];
  function fresh() { st = { stage: 0, dmg: 0, sc: 0, res: 0, burn: 0, last: 0, removed: 0, etch: 0, mount: "", n: 0, ret: 1 }; fG = []; fV = []; fI = []; jef = null; field = 0; genImg(); }
  const scrVis = () => !st || st.stage < 2 ? 0 : st.res > 0.05 ? 1 : clamp((st.sc - 0.3) / 3, 0, 1) * 0.8;
  const burnLeft = () => Math.max(0, st.burn - st.removed);
  const station = () => op ? op.at : st.stage === 0 ? 0 : st.stage === 1 ? 1 : st.etch > 0 ? 4 : 2;

  function genImg() {
    const stl = STEEL[opt(P.steel, STEEL, "c45")], ht = HT[opt(P.ht, HT, "norm")], mag = opt(String(P.mag), FOV, "200"), px = FOV[mag] / IMG, fp = fpOf(stl.C);
    const r = rng(seed ^ (field * 104729) ^ 0x3c3c), lt = 1000 / Math.sqrt(NAof(ht.G)) * (1 + r.g() * 0.05), g = clamp(lt / px, 6, 300), nc = Math.ceil(IMG / g) + 3;
    const sx = new Float32Array(nc * nc), sy = new Float32Array(nc * nc), ph = new Uint8Array(nc * nc), tone = new Float32Array(nc * nc), ang = new Float32Array(nc * nc);
    for (let j = 0; j < nc; j++) for (let i = 0; i < nc; i++) { const k = j * nc + i; sx[k] = (i - 1 + 0.12 + 0.76 * r()) * g; sy[k] = (j - 1 + 0.12 + 0.76 * r()) * g; ph[k] = r() < fp ? 1 : 0; tone[k] = r(); ang[k] = r() * Math.PI; }
    const lab = new Int32Array(IMG * IMG);
    for (let y = 0; y < IMG; y++) for (let x = 0; x < IMG; x++) {
      const ci = Math.floor(x / g) + 1, cj = Math.floor(y / g) + 1; let bd = 1e18, bk = 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const a = ci + di, b = cj + dj; if (a < 0 || b < 0 || a >= nc || b >= nc) continue; const k = b * nc + a, d = (x - sx[k]) ** 2 + (y - sy[k]) ** 2; if (d < bd) { bd = d; bk = k; } }
      lab[y * IMG + x] = bk; }
    // оролцуулга: цувилтын чиглэл хэвтээ; t, x, y (px), L — урт (мкм), w — өргөн (мкм), n — B мөрийн ширхэг
    const ri = rng(seed ^ (field * 7907) ^ 0x45), cl = CLN[opt(P.cln, CLN, "std")], Amm = (IMG * px / 1000) ** 2, inc = [];
    const add = (t, d, L0, L1, w0, w1) => { const n = Math.round(d * Amm * (0.6 + 0.8 * ri())); for (let i = 0; i < n && inc.length < 160; i++) inc.push({ t, x: ri() * IMG, y: ri() * IMG, L: lerp(L0, L1, ri() ** 1.5), w: lerp(w0, w1, ri()), n: 3 + Math.floor(ri() * 6) }); };
    add("A", cl.A[0], cl.A[1], cl.A[2], cl.A[3], cl.A[4]); add("B", cl.B[0], cl.B[1], cl.B[2], 3, 12); add("C", cl.C[0], cl.C[1], cl.C[2], 2, 7); add("D", cl.D[0], cl.D[1], cl.D[2], cl.D[1], cl.D[2]);
    img = { lab, ph, tone, ang, px, fp, mag, G: ht.G, lt, inc }; renderImg();
  }
  function renderImg() {
    const d = mctx.createImageData(IMG, IMG), D = d.data, I = img, et = st ? st.etch : 0, ce = contrast(et), ov = over(et), sp = 0.4 / I.px, bl = st ? burnLeft() : 0;
    for (let y = 0; y < IMG; y++) for (let x = 0; x < IMG; x++) {
      const o = y * IMG + x, k = I.lab[o], bw = ov > 0.4 ? 2 : 1;
      const b = (x < IMG - bw && I.lab[o + bw] !== k) || (y < IMG - bw && I.lab[o + bw * IMG] !== k);
      let v = 222;
      if (et > 0) {
        if (I.ph[k]) { const s = sp < 2.5 ? 0 : Math.sin((x * Math.cos(I.ang[k]) + y * Math.sin(I.ang[k])) * TAU / sp); v = lerp(214, sp < 2.5 ? 108 : 112 + 42 * s, ce); }
        else v = lerp(222, 226 - 20 * I.tone[k], ce);
        if (b) v = lerp(v, 38, ce); if (bl > 0) v *= 0.62; v *= 1 - 0.38 * ov;
      }
      D[o * 4] = v; D[o * 4 + 1] = v * 0.96; D[o * 4 + 2] = v * 0.86; D[o * 4 + 3] = 255;
    }
    mctx.putImageData(d, 0, 0);
    for (const q of I.inc) { const L = Math.max(1.5, q.L / I.px), w = Math.max(1, q.w / I.px); // оролцуулга — сийлбэрээс үл хамааран харагдана
      if (q.t === "A" || q.t === "C") { mctx.fillStyle = q.t === "A" ? "#8b8f96" : "#3f3f46"; mctx.beginPath(); mctx.ellipse(q.x, q.y, L / 2, w / 2, 0, 0, TAU); mctx.fill(); }
      else if (q.t === "B") { mctx.fillStyle = "#18181b"; for (let i = 0; i < q.n; i++) { mctx.beginPath(); mctx.arc(q.x - L / 2 + i / Math.max(1, q.n - 1) * L, q.y, Math.max(1, w / 2), 0, TAU); mctx.fill(); } }
      else { mctx.fillStyle = "#111827"; mctx.beginPath(); mctx.arc(q.x, q.y, Math.max(1, w / 2), 0, TAU); mctx.fill(); } }
    const sv = scrVis();
    if (sv > 0 || ov > 0) { const r = rng(seed ^ 0xabc ^ ((st ? st.n : 0) * 977)); mctx.save();
      if (sv > 0) { const a0 = r() * Math.PI; mctx.strokeStyle = `rgba(25,25,25,${0.2 + 0.5 * sv})`; for (let i = 0; i < 8 + 34 * sv; i++) { const a = a0 + r.g() * 0.06, cx = r() * IMG, cy = r() * IMG, L = 120 + r() * 500; mctx.lineWidth = 0.6 + r() * 2.2 * sv; mctx.beginPath(); mctx.moveTo(cx - Math.cos(a) * L, cy - Math.sin(a) * L); mctx.lineTo(cx + Math.cos(a) * L, cy + Math.sin(a) * L); mctx.stroke(); } }
      if (ov > 0) { mctx.fillStyle = "rgba(20,15,10,0.8)"; for (let i = 0; i < 60 * ov; i++) { mctx.beginPath(); mctx.arc(r() * IMG, r() * IMG, 1 + r() * 2.5, 0, TAU); mctx.fill(); } }
      mctx.restore(); }
    dirty = true;
  }

  function doOp(k) {
    if (op) return;
    const need = (s, m) => { if (st.stage < s) { X.note(m, true); return false; } return true; };
    if (k === "cut") { if (st.stage > 0) { X.note("Дээж аль хэдийн зүсэгдсэн — шинээр эхлэх бол «Шинэ дээж»", true); return; } op = { k, at: 0, t: 0, dur: 2.2 }; }
    else if (k === "mount") { if (!need(1, "Эхлээд дээжийг зүс")) return; if (st.stage >= 2) { X.note("Дээж аль хэдийн суулгагдсан", true); return; } op = { k, at: 1, t: 0, dur: 1.8 }; }
    else if (k === "grind" || k === "polish") { if (!need(2, "Эхлээд дээжийг суулга")) return; op = { k, at: 2, t: 0, dur: 1.6 }; }
    else if (k === "etch") { if (!need(2, "Эхлээд дээжийг суулгаж, өнгөл")) return; op = { k, at: 3, t: 0, dur: 1.4 }; }
    if (op) { platM.color.copy(X.col(k === "polish" ? "#e0e7ff" : k === "grind" ? ["#57534e", "#78716c", "#a8a29e", "#d6d3d1", "#e7e5e4"][[120, 240, 400, 800, 1200].indexOf(+P.grit)] || "#78716c" : "#78716c")); }
  }
  // зүлгэх/өнгөлөх: зураасны гүн s ≈ 0.5·d_p, деформацийн давхарга ≈ 3·s, авах хурд ∝ d_p (сургалтын загвар)
  function abrade(dp, rate, t, name) {
    const s = 0.5 * dp, d = Math.max(0.08, 3 * s), rem = rate * t, left = st.dmg - rem;
    st.res = Math.max(0, left - d); st.sc = st.res > 0 ? Math.max(st.sc, s) : s; st.dmg = Math.max(d, left); st.removed += rem; st.n++;
    if (st.etch > 0) { st.etch = 0; X.note("Дахин зүлгэсэн тул сийлбэр арилав — дахин сийлнэ"); }
    X.row([`${name}`, `${nf(t, 0)} с`, `авсан ${nf(rem, rem < 10 ? 2 : 0)} мкм`, st.res > 0 ? `өмнөх гэмтэл ${nf(st.res, 1)} мкм үлдсэн` : `зураас ≈ ${nf(s, 2)} мкм`, st.res > 0 ? "ҮРГЭЛЖЛҮҮЛ — өмнөх шатны зураас арилаагүй" : burnLeft() > 0 ? `дулааны гэмтэл ${nf(burnLeft(), 0)} мкм үлдсэн` : "дараагийн шат руу"]);
  }
  function finish() {
    const k = op.k; op = null;
    if (k === "cut") { const f = num(P.feed, 0.02, 0.5, 0.1); st.burn = Math.max(0, f - 0.12) * 4000; st.dmg = 250 + st.burn; st.sc = 60; st.stage = 1;
      X.row(["Зүсэх", `тэжээл ${nf(f, 2)} мм/с`, `деформац ≈ ${nf(st.dmg, 0)} мкм`, st.burn > 0 ? `хэт халалт ${nf(st.burn, 0)} мкм` : "хөргөлт хангалттай", st.burn > 0 ? "АНХААР: хөх/хүрэн өнгө — давхаргыг бүрэн зүлгэж ав" : "хэвийн"]); X.step(0); }
    else if (k === "mount") { const hot = P.mnt !== "cold"; st.mount = hot ? "фенол (халуун)" : "эпокси (хүйтэн)"; st.ret = hot ? 1 : 0.85; st.stage = 2;
      X.row(["Суулгах", hot ? "180 °C, 25 МПа, 6+6 мин" : "эпокси, 8 ц хатаана", hot ? "ирмэг хадгалалт сайн" : "ирмэг бага зэрэг мохоорно", "—", hot ? "хурдан; дулаанд мэдрэмтгий бус дээжид" : "дулаанд мэдрэмтгий / сүвэрхэг дээжид"]); X.step(0); }
    else if (k === "grind") { const g = +opt(String(P.grit), GRIT, "240"); if (st.last && g < st.last) X.note("Бүдүүн ширхэг рүү буцсан — гүн зураас дахин үүснэ", true); abrade(GRIT[g], 0.08 * GRIT[g], num(P.gt, 5, 300, 30), `Зүлгэх P${g}`); st.last = g; if (g >= 1200 && st.res <= 0.05) X.step(1); }
    else if (k === "polish") { const q = POLS[opt(P.pol, POLS, "d3")]; if (st.last < 800) X.note("P800–P1200 хүртэл зүлгэлгүй өнгөлөх нь удаан, зураас үлдэнэ", true); abrade(q[1], 0.05 * q[1] + 0.0125, num(P.gt, 5, 300, 30), `Өнгөлөх: ${q[0]}`); if (st.sc < 0.3 && st.res <= 0.05) X.step(2); }
    else if (k === "etch") { const te = num(P.et, 1, 90, 12); st.etch = te; st.stage = Math.max(st.stage, 3); st.n++;
      const q = te < 5 ? "дутуу — хил бүдэг" : te <= 25 ? "зөв — хил, перлит тод" : "хэт — бараан, нүх сүв, хил өргөссөн";
      X.row(["Сийлэх: 2 % нитал", `${nf(te, 0)} с, дараа нь спиртээр угааж хатаана`, `тодрол ${nf(contrast(te) * 100, 0)} %`, scrVis() > 0.05 ? "зураас сийлбэрээр тодорсон" : "гадаргуу цэвэр", q]); }
    renderImg(); setChart();
  }

  // ASTM E112 Жеффрисийн (талбайн) арга: тойрог доторх бүтэн ширхэг N_in + хил огтлох N_int/2 → N_A = (N_in + ½N_int)/A, G = 3.3219·lg N_A − 2.954
  function cntJef() {
    if (!st.etch) { X.note("Эхлээд сийл — ширхэгийн хил харагдахгүй байна", true); return; }
    const I = img, r = rng(seed ^ (field * 31) ^ 0x112), ce = contrast(st.etch), Rc = 200, n = I.ph.length, fin1 = new Uint8Array(n), fout = new Uint8Array(n), cx = new Float32Array(n), cy = new Float32Array(n), cc = new Uint16Array(n);
    for (let y = 256 - Rc - 2; y <= 256 + Rc + 2; y++) for (let x = 256 - Rc - 2; x <= 256 + Rc + 2; x++) { const k = I.lab[y * IMG + x], d2 = (x - 256) ** 2 + (y - 256) ** 2; if (d2 <= Rc * Rc) { fin1[k] = 1; cx[k] += x; cy[k] += y; cc[k]++; } else fout[k] = 1; }
    let Nin = 0, Nint = 0; const pin = [], pint = [];
    for (let k = 0; k < n; k++) if (fin1[k]) { const c = [cx[k] / cc[k], cy[k] / cc[k]]; if (fout[k]) { Nint++; if (pint.length < 400) pint.push(c); } else { Nin++; if (pin.length < 600) pin.push(c); } }
    const lost = Math.round(Nin * (1 - (0.7 + 0.3 * ce)) * (0.8 + 0.4 * r())), fake = Math.round(Nin * (0.2 * scrVis() + 0.1 * over(st.etch)) * (0.7 + 0.6 * r())), NinE = Math.max(0, Nin - lost + fake);
    const A = Math.PI * (Rc * I.px / 1000) ** 2, NA = (NinE + 0.5 * Nint) / A, G = GofNA(NA); fG.push(NA); if (fG.length > 30) fG.shift(); cv = "g"; jef = { pin, pint };
    const s = mstat(fG.map(GofNA)), Gm = GofNA(fG.reduce((p, q) => p + q, 0) / fG.length);
    X.row([`E112 Жеффрис, талбай ${fG.length} (${I.mag}×)`, `тойрог A = ${nf(A, 4)} мм²`, `N_in ${NinE}, N_int ${Nint}`, `N_A = ${nf(NA, 0)} мм⁻² → G = ${nf(G, 2)}`, NinE < 50 ? "N_in < 50 — томруулалтыг багасга" : fG.length >= 2 ? `дундаж G ${nf(Gm, 2)}, %RA(G) ${nf(s.ra, 1)}` : "дор хаяж 5 талбай"]);
    if (fG.length >= 5 && s.ra <= 10) X.step(4);
    X.result(`<b>ASTM E112 — Жеффрисийн талбайн арга:</b> ${fG.length} талбай, N̄_A = ${nf(fG.reduce((p, q) => p + q, 0) / fG.length, 0)} ширхэг/мм² (1×) → <b>G = ${nf(Gm, 1)}</b> (${HT[opt(P.ht, HT, "norm")].n}, зорилтот ≈ ${HT[opt(P.ht, HT, "norm")].G}); ширхэгийн дундаж талбай ā = ${nf(1e6 / Math.max(1, fG[fG.length - 1]), 0)} мкм². Тойргийн хил огтолсон ширхэгийг ½-аар тооцдог тул тойрог доторх ≥ 50 ширхэг шаардлагатай.${NinE < 50 ? " <b>Одоо 50-аас цөөн — томруулалтыг багасга.</b>" : ""}${scrVis() > 0.05 ? " Зураас хуурамч хил үүсгэж N_A-г өсгөв!" : ""}${ce < 0.6 ? " Дутуу сийлбэр — зарим хил үл харагдаж ширхэгүүд нийлэв." : ""}`);
    setChart(); dirty = true;
  }
  // ASTM E45 A арга: сийлэхээс өмнө, 100×, 0.50 мм² талбай — A (сульфид), B (хөнгөн цагааны исэл мөр), C (силикат), D (бөмбөлөг исэл)
  function cntE45() {
    if (st.stage < 2 || st.res > 0.05 || st.sc > 1) { X.note("E45-ыг өнгөлсөн (зураасгүй) гадаргуу дээр хийнэ — зүлгэж, өнгөл", true); return; }
    if (st.etch > 0) { X.note("Оролцуулгыг сийлбэрийн өмнө үнэлнэ — дахин өнгөлж сийлбэрийг ав", true); return; }
    if (img.mag !== "100") { X.note("ASTM E45 нь 100× томруулалтад 0.50 мм² талбайг харьцуулна — 100× сонго", true); return; }
    const I = img, S = 710 / I.px, x0 = (IMG - S) / 2, y0 = x0, sum = { A: [0, 0], B: [0, 0], C: [0, 0], D: [0, 0] };
    for (const q of I.inc) { if (q.x < x0 || q.x > x0 + S || q.y < y0 || q.y > y0 + S) continue; const h = q.w > E45W[q.t] ? 1 : 0; sum[q.t][h] += q.t === "D" ? 1 : q.L; }
    if (scrVis() > 0.02) sum.A[0] += scrVis() * 300; // зураасыг A төрөл гэж андуурна
    const rt = {}; for (const t of ["A", "B", "C", "D"]) rt[t] = [sev(sum[t][0], E45T[t]), sev(sum[t][1], E45T[t])]; fI.push(rt); if (fI.length > 30) fI.shift(); cv = "i"; jef = null;
    X.row([`E45 талбай ${fI.length} (100×, 0.50 мм²)`, `A ${nf(sum.A[0] + sum.A[1], 0)} мкм, B ${nf(sum.B[0] + sum.B[1], 0)} мкм`, `C ${nf(sum.C[0] + sum.C[1], 0)} мкм, D ${sum.D[0] + sum.D[1]} ш`, ["A", "B", "C", "D"].map((t) => `${t} ${rt[t][0]}/${rt[t][1]}`).join(" · "), scrVis() > 0.02 ? "зураас A гэж тоологдов!" : "нимгэн/зузаан"]);
    X.step(3); const w = worst();
    X.result(`<b>ASTM E45, A арга (хамгийн муу талбай, ${fI.length} талбай):</b> ${["A", "B", "C", "D"].map((t) => `${t}: нимгэн ${w[t][0]}, зузаан ${w[t][1]}`).join("; ")}. ${CLN[opt(P.cln, CLN, "std")].n} — ${w.A[0] + w.A[1] >= 3 ? "MnS (A) их: зүсэгдэх чанар сайн ч хөндлөн чиглэлийн уян чанар, ядаргааны эсэргүүцэл муу." : w.B[0] + w.B[1] >= 2 ? "Al₂O₃ мөр (B) — ядаргааны эх үүсвэр; холхивчийн ганд хориотой." : "цэвэр — хариуцлагатай эд ангид тохирно."}`);
    setChart(); dirty = true;
  }
  const worst = () => { const w = { A: [0, 0], B: [0, 0], C: [0, 0], D: [0, 0] }; for (const f of fI) for (const t in w) { w[t][0] = Math.max(w[t][0], f[t][0]); w[t][1] = Math.max(w[t][1], f[t][1]); } return w; };
  function cntE562() {
    if (!st.etch) { X.note("Эхлээд сийл — перлит ялгарахгүй байна", true); return; }
    const I = img, r = rng(seed ^ (field * 57) ^ 0x562), ce = contrast(st.etch), n = clamp(Math.round(Math.sqrt(+P.grid || 25)), 4, 10), PT = n * n; let h = 0;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = Math.round(30 + (i + 0.5) / n * (IMG - 60)), y = Math.round(30 + (j + 0.5) / n * (IMG - 60)), o = y * IMG + x, k = I.lab[o];
      const nb = [I.lab[o + 2], I.lab[o - 2], I.lab[o + 2 * IMG], I.lab[o - 2 * IMG]].some((q) => I.ph[q] !== I.ph[k]);
      if (nb) h += 0.5; else if (I.ph[k] && r() < 0.35 + 0.65 * ce) h += 1; }
    const Pp = h / PT; fV.push(Pp * 100); if (fV.length > 30) fV.shift(); cv = "v"; jef = null;
    const s = mstat(fV), need = s.n > 1 && s.m > 0 ? Math.ceil((tq(Math.max(1, s.n - 1)) * s.s / (0.1 * s.m)) ** 2) : NaN;
    X.row([`E562 талбай ${fV.length}`, `P_T = ${PT} цэг`, `P_P = ${nf(h, 1)} оноо`, `V_V = ${nf(Pp * 100, 1)} %`, fV.length >= 2 ? `дундаж ${nf(s.m, 1)} ± ${nf(s.ci, 1)} %, %RA ${nf(s.ra, 0)}` : "талбай нэмнэ"]);
    if (fV.length >= 5) X.step(5);
    X.result(`<b>ASTM E562 цэгийн тоолол:</b> ${fV.length} талбай × ${PT} цэг → перлитийн V̄_V = ${nf(s.m, 1)} %, s = ${nf(s.s, 1)} %, 95 % CI ±${nf(s.ci, 1)} %, %RA = ${nf(s.ra, 0)} %. Хөшүүргийн дүрмээр (${nf(STEEL[opt(P.steel, STEEL, "c45")].C, 2)} % C): ${nf(img.fp * 100, 0)} %. %RA ≤ 10 %-д хүрэхэд ≈ ${Number.isFinite(need) ? need : "—"} талбай хэрэгтэй (цэгийн сүлжээг нягтруулах нь талбай нэмэхээс бага үр дүнтэй).`);
    setChart(); dirty = true;
  }
  function setChart() {
    if (cv === "i") { const w = worst(); X.chartCfg({ x: "Оролцуулгын төрөл (н — нимгэн, з — зузаан)", y: "E45 хүнд байдал (хамгийн муу талбай)", type: "line", series: [], xr: null, yr: [0, 3], lines: [{ y: 1.5, n: "жишээ хязгаар 1.5", c: "#dc2626" }] });
      X.bars(["A", "B", "C", "D"].flatMap((t, i) => [[`${t}-н`, w[t][0], ["#94a3b8", "#111827", "#52525b", "#1e3a8a"][i]], [`${t}-з`, w[t][1], ["#64748b", "#000000", "#3f3f46", "#1e40af"][i]]])); return; }
    X.bars(null); const a = cv === "g" ? fG.map(GofNA) : fV, run = [], s = [];
    a.forEach((v, i) => { s.push([i + 1, +v.toFixed(3)]); run.push([i + 1, +(a.slice(0, i + 1).reduce((p, q) => p + q, 0) / (i + 1)).toFixed(3)]); });
    if (cv === "g") X.chartCfg({ x: "Талбайн №", y: "ASTM ширхэгийн дугаар G (Жеффрис)", type: "both", series: [{ n: "Талбай бүрийн G", c: "#2563eb" }, { n: "Хуримтлагдсан дундаж", c: "#dc2626" }], xr: [0, Math.max(6, a.length + 1)], yr: null, lines: [{ y: HT[opt(P.ht, HT, "norm")].G, n: "зорилтот G", c: "#16a34a" }] });
    else X.chartCfg({ x: "Талбайн №", y: "Перлитийн V_V, %", type: "both", series: [{ n: "Талбай бүрийн V_V", c: "#7c3aed" }, { n: "Хуримтлагдсан дундаж", c: "#dc2626" }], xr: [0, Math.max(6, a.length + 1)], yr: [0, 100], lines: [{ y: img ? img.fp * 100 : 50, n: "хөшүүргийн дүрэм", c: "#16a34a" }] });
    X.plotSet(0, s); X.plotSet(1, run);
  }
  function drawScr() {
    dirty = false;
    pnl.scr.set((c, W, H) => {
      const S = H - 70; c.drawImage(mcv, 20, 52, S, S); const k = S / IMG, mag = img.mag;
      txt(c, `${STEEL[opt(P.steel, STEEL, "c45")].n} · ${mag}× · талбай ${field + 1}`, 20, 26, { f: F(22, 800), c: "#93c5fd" });
      c.strokeStyle = "#f8fafc"; c.lineWidth = 4; const bar = 50 / img.px * k * (mag === "100" ? 2 : mag === "500" ? 0.4 : 1); c.beginPath(); c.moveTo(34, 52 + S - 20); c.lineTo(34 + bar, 52 + S - 20); c.stroke();
      txt(c, `${mag === "100" ? 100 : mag === "500" ? 20 : 50} мкм`, 34, 52 + S - 40, { f: F(18, 800), c: "#f8fafc" });
      c.save(); c.translate(20, 52); c.scale(k, k);
      if (cv === "i" && mag === "100") { const Sq = 710 / img.px, q0 = (IMG - Sq) / 2; c.strokeStyle = "rgba(234,88,12,0.95)"; c.lineWidth = 3 / k; c.strokeRect(q0, q0, Sq, Sq); }
      else if (st.etch > 0 && cv === "g") { c.strokeStyle = "rgba(37,99,235,0.9)"; c.lineWidth = 3 / k; c.beginPath(); c.arc(256, 256, 200, 0, TAU); c.stroke();
        if (jef) { c.fillStyle = "rgba(22,163,74,0.9)"; for (const p of jef.pin) { c.beginPath(); c.arc(p[0], p[1], 3.2 / k, 0, TAU); c.fill(); } c.fillStyle = "rgba(234,88,12,0.95)"; for (const p of jef.pint) { c.beginPath(); c.arc(p[0], p[1], 3.2 / k, 0, TAU); c.fill(); } } }
      else if (st.etch > 0) { const n = clamp(Math.round(Math.sqrt(+P.grid || 25)), 4, 10); c.strokeStyle = "rgba(220,38,38,0.95)"; c.lineWidth = 2 / k; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = 30 + (i + 0.5) / n * (IMG - 60), y = 30 + (j + 0.5) / n * (IMG - 60); c.beginPath(); c.moveTo(x - 6, y); c.lineTo(x + 6, y); c.moveTo(x, y - 6); c.lineTo(x, y + 6); c.stroke(); } }
      c.restore();
      const sv = mstat(fV), q = st, x0 = S + 40, w = worst(), Gm = fG.length ? GofNA(fG.reduce((p, v) => p + v, 0) / fG.length) : NaN;
      board(c, W, H, "ДЭЭЖ БЭЛТГЭЛ БА ХЭМЖИЛТ", [["Шат", ["түүхий", "зүсэгдсэн", "суулгасан", "сийлсэн"][Math.min(3, q.stage)]], ["Сүүлийн зүлгүүр", q.last ? `P${q.last}` : "—"], ["Үлдсэн гэмтэл", q.res > 0.05 ? `${nf(q.res, 1)} мкм ✗` : `зураас ${nf(q.sc, 2)} мкм`, q.res > 0.05 || q.sc > 0.3 ? "#fca5a5" : "#86efac"],
        ["Сийлбэр", q.etch ? `${nf(q.etch, 0)} с (${q.etch < 5 ? "дутуу" : q.etch <= 25 ? "зөв" : "хэт"})` : "өнгөлсөн (E45-д бэлэн)"], ["E45 хамгийн муу A/B/C/D", fI.length ? ["A", "B", "C", "D"].map((t) => Math.max(w[t][0], w[t][1])).join(" / ") : "—", "#fdba74"],
        ["E112 Жеффрис G (n)", fG.length ? `${nf(Gm, 2)} (${fG.length})` : "—", "#fde68a"], ["E562: V_V перлит", sv.n ? `${nf(sv.m, 1)} ± ${nf(sv.ci, 1)} %` : "—", "#c4b5fd"]], { x0, x1: x0 + 230, w: W, ts: 21, fs: 18, lh: 52, y0: 84 });
    });
  }

  let ldK = ""; // load(): ижил snap дахин ирвэл юу ч хийхгүй
  const I = {
    title: "Металлографийн дээж бэлтгэл ба тоон металлографи: оролцуулга (ASTM E45), ширхэгийн хэмжээ (E112 Жеффрис), фазын хувь (E562)",
    goal: "Нүүрстөрөгчит гангийн дээжийг <b>зүсэж, суулгаж, FEPA P зүлгүүрийн дарааллаар зүлгэж, алмаз ба коллоид өнгөлгөөгөөр</b> толин гадаргуу гаргах; <b>сийлэхээс өмнө</b> 100×-д <b>ASTM E45</b>-ын A аргаар сульфид, хөнгөн цагааны исэл, силикат, бөмбөлөг исэл оролцуулгын хүнд байдлыг үнэлэх; <b>2 % ниталаар</b> сийлээд <b>Жеффрисийн талбайн аргаар</b> (E112) N_A ба G-г, <b>ASTM E562</b> цэгийн тоололоор перлитийн хувийг 95 % итгэлийн интервалтай тодорхойлох.",
    kit: ["Зүлгүүр дискт зүсэгч (хөргөлттэй)", "Халуун суулгах пресс / хүйтэн эпокси", "Зүлгэх-өнгөлөх машин, SiC цаас P120–P1200", "Алмаз суспенз 6/3/1 мкм, коллоид SiO₂ 0.05 мкм", "2 % нитал, этанол, хатаагч", "Металлографийн микроскоп 100–500×, E45 жишиг зураг, Жеффрисийн тойрог, цэгийн сүлжээ"],
    theory: "<p><b>Зүлгэх дүрэм:</b> шат бүр өмнөх шатны зураас ба деформацийн давхаргыг (≈ зураасны гүний 3 дахин) бүрэн авах ёстой; ширхэг ойролцоогоор хоёр дахин багасах дараалал хамгийн үр ашигтай.</p>" +
      "<p><b>ASTM E45 (A арга):</b> сийлээгүй, өнгөлсөн дээжийг 100×-д 0.50 мм² талбайгаар харьцуулна. A — сунасан саарал MnS, B — мөр болсон хар Al₂O₃, C — сунасан бараан силикат, D — бөмбөлөг исэл; түвшин 0.5…3 (A: 37…898 мкм нийт урт, D: 1…36 ширхэг), нимгэн/зузаан цувааг өргөнөөр ялгана; хамгийн муу талбайг тайлагнана.</p>" +
      "<p><b>ASTM E112 — Жеффрисийн арга:</b> мэдэгдэх талбайтай тойрог доторх бүтэн ширхэг N_in ба хил огтолсон N_int → N_A = (N_in + ½N_int)/A (1×-д), <b>G = 3.3219·lg N_A − 2.954</b>; тойрог дотор ≥ 50 ширхэг байхаар томруулалт сонгоно. <b>E562:</b> P_P = (хит + ½·хил)/P_T, 95 % CI = t·s/√n, %RA ≤ 10 %. Тоон загвар — сургалтын.</p>",
    safety: "Зүсэгчийн хаалтыг хаагаад л асаана; хөргөлтийг тасалбал дээж түлэгдэнэ. Пресс 180 °C — хөргөсний дараа гаргана. Нитал (азотын хүчил + этанол) — хий сорогч шүүгээ, нитрил бээлий, нүдний шил; битүү саванд удаан хадгалахгүй (даралт үүснэ).",
    steps: ["Дээжийг зүсэж (тэжээлийг хянаж), суулгана", "P120 → P240 → P400 → P800 → P1200 дарааллаар өмнөх гэмтлийг бүрэн авна", "Алмаз 6–3–1 мкм ба коллоид SiO₂-оор зураасгүй гадаргуу гаргана", "Сийлэхээс өмнө 100×-д ASTM E45-аар оролцуулгыг үнэлнэ", "Ниталаар 5–25 с сийлж, Жеффрисийн аргаар ≥ 5 талбайд G-г олно", "E562 цэгийн тоололоор перлитийн V_V-г CI-тай тайлагнана"],
    params: [
      { k: "steel", n: "Ган", opts: Object.keys(STEEL).map((k) => [k, STEEL[k].n]), v: "c45" },
      { k: "cln", n: "Хайлшийн цэвэр байдал", opts: Object.keys(CLN).map((k) => [k, CLN[k].n]), v: "std" },
      { k: "ht", n: "Дулааны боловсруулалт", opts: Object.keys(HT).map((k) => [k, HT[k].n]), v: "norm" },
      { k: "feed", n: "Зүсэлтийн тэжээл", u: "мм/с", min: 0.02, max: 0.5, step: 0.01, v: 0.1 },
      { k: "mnt", n: "Суулгалт", opts: [["hot", "Халуун (фенол, 180 °C)"], ["cold", "Хүйтэн (эпокси)"]], v: "hot" },
      { k: "grit", n: "Зүлгүүр (FEPA)", opts: Object.keys(GRIT).map((k) => [k, `P${k} (≈ ${GRIT[k]} мкм)`]), v: "120" },
      { k: "pol", n: "Өнгөлгөө", opts: Object.keys(POLS).map((k) => [k, POLS[k][0]]), v: "d6" },
      { k: "gt", n: "Шатны хугацаа", u: "с", min: 10, max: 300, step: 5, v: 60 },
      { k: "et", n: "Сийлэх хугацаа", u: "с", min: 1, max: 90, step: 1, v: 12 },
      { k: "mag", n: "Томруулалт", opts: [["100", "100×"], ["200", "200×"], ["500", "500×"]], v: "100" },
      { k: "grid", n: "E562 цэгийн сүлжээ P_T", opts: [["16", "16 (4×4)"], ["25", "25 (5×5)"], ["49", "49 (7×7)"], ["100", "100 (10×10)"]], v: "25" },
    ],
    actions: [{ k: "cut", n: "Зүсэх", icon: "zap" }, { k: "mount", n: "Суулгах", icon: "fire" }, { k: "grind", n: "Зүлгэх (сонгосон P)", icon: "reset", pri: true }, { k: "polish", n: "Өнгөлөх", icon: "drop" },
      { k: "e45", n: "E45 оролцуулга үнэлэх", icon: "eye" }, { k: "etch", n: "Сийлэх (нитал)", icon: "flask" }, { k: "field", n: "Талбай солих", icon: "shuffle" }, { k: "jef", n: "E112 Жеффрис тоолох", icon: "search" }, { k: "e562", n: "E562 цэг тоолох", icon: "check" }, { k: "new", n: "Шинэ дээж", icon: "refresh" }],
    chart: { x: "Талбайн №", y: "G", type: "both", series: [{ n: "G" }, { n: "Дундаж" }] },
    cols: ["Шат / талбай", "Нөхцөл", "Хэмжсэн", "Үр дүн", "Дүгнэлт"],
    view: { pos: [-0.6, 6.8, 12.6], target: [-0.8, 2.0, 0] },
    reset() { seed = newSeed(); op = null; cv = "g"; fresh(); setChart(); X.result(null); },
    onParam(k) {
      if (k === "steel" || k === "ht" || k === "cln") { fresh(); setChart(); X.note("Шинэ дээж: бэлтгэлийг эхнээс нь хийнэ"); }
      else if (k === "mag") { jef = null; genImg(); if (fG.length) X.note("Томруулалт солигдлоо — нэг цувралд нэг томруулалт хэрэглэнэ"); }
      else if (k === "grid") { cv = "v"; jef = null; setChart(); dirty = true; }
      else dirty = true;
    },
    onAction(k) {
      if (k === "new") { seed = newSeed(); op = null; fresh(); setChart(); X.result(null); return; }
      if (k === "field") { field++; jef = null; genImg(); return; }
      if (k === "jef") { cntJef(); return; }
      if (k === "e45") { cntE45(); return; }
      if (k === "e562") { cntE562(); return; }
      doOp(k);
    },
    tick(dt) {
      if (!st) return; dt = clamp(fin(dt), 0, 0.05); rot += dt;
      const sp = SPOS[station()]; tgt[0] = sp[0]; tgt[1] = sp[1]; tgt[2] = sp[2];
      spec.position.x = lerp(spec.position.x, tgt[0], 1 - Math.exp(-dt * 5)); spec.position.y = lerp(spec.position.y, tgt[1], 1 - Math.exp(-dt * 5)); spec.position.z = lerp(spec.position.z, tgt[2], 1 - Math.exp(-dt * 5));
      raw.visible = st.stage < 2 && !(op && op.k === "mount" && op.t > op.dur * 0.6); puck.visible = !raw.visible; face.material.color.copy(FC[st.etch ? 0 : st.sc < 0.3 && st.stage >= 2 ? 1 : 2]);
      if (op) { op.t += dt; if (op.k === "cut") disc.rotation.y += dt * 40; if (op.k === "grind" || op.k === "polish") { plat.rotation.y += dt * 18; spec.rotation.y += dt * 3; } if (op.t >= op.dur) finish(); }
      if (dirty && g8(dt)) drawScr();
    },
    read() { const sv = mstat(fV), w = worst(); return [["Үлдсэн гэмтэл", st.res > 0.05 ? nf(st.res, 1) : 0, "мкм"], ["Зураасны гүн", nf(st.sc, 2), "мкм"], ["Сийлбэр", nf(st.etch, 0), "с"], ["E45 A (муу)", fI.length ? Math.max(w.A[0], w.A[1]) : "—"], ["G (Жеффрис)", fG.length ? nf(GofNA(fG.reduce((p, v) => p + v, 0) / fG.length), 2) : "—"], ["V_V перлит", sv.n ? nf(sv.m, 1) : "—", "%"]]; },
    busy: () => !!op,
    snap: () => ({ seed, field, st, fG, fV, fI, cv }),
    load(s) {
      if (!s || typeof s !== "object") return; const lk = JSON.stringify(s); if (lk === ldK) return; ldK = lk; const ns = (+s.seed >>> 0) || seed, nfld = clamp(+s.field | 0, 0, 999), q = s.st && typeof s.st === "object" ? s.st : {};
      const re = ns !== seed || nfld !== field; seed = ns; field = nfld; op = null; jef = null;
      st = { stage: clamp(+q.stage | 0, 0, 3), dmg: num(q.dmg, 0, 5000, 0), sc: num(q.sc, 0, 100, 0), res: num(q.res, 0, 5000, 0), burn: num(q.burn, 0, 3000, 0), last: has(GRIT, String(q.last)) ? +q.last : 0, removed: num(q.removed, 0, 1e5, 0), etch: num(q.etch, 0, 90, 0), mount: String(q.mount || "").slice(0, 30), n: clamp(+q.n | 0, 0, 999), ret: num(q.ret, 0.5, 1, 1) };
      fG = Array.isArray(s.fG) ? s.fG.slice(0, 30).map((v) => num(v, 1e-2, 1e7, 1)) : []; fV = Array.isArray(s.fV) ? s.fV.slice(0, 30).map((v) => num(v, 0, 100, 0)) : [];
      const sv3 = (v) => Math.round(num(v, 0, 3, 0) * 2) / 2; fI = Array.isArray(s.fI) ? s.fI.slice(0, 30).filter((f) => f && typeof f === "object").map((f) => { const o = {}; for (const t of ["A", "B", "C", "D"]) o[t] = Array.isArray(f[t]) ? [sv3(f[t][0]), sv3(f[t][1])] : [0, 0]; return o; }) : [];
      cv = s.cv === "v" ? "v" : s.cv === "i" ? "i" : "g";
      if (re || !img) genImg(); else renderImg(); setChart();
    },
    dispose() {},
  };
  return I;
};

/* ======================= tensile — ISO 6892-1 хуудас металлын суналт, анизотропи, FLD ======================= */
M.tensile = (X) => {
  const P = X.p, SPD = 14, DE = 0.0015, GX = -2.2, SW = 0.32, SG = 1.28, YB = 1.95, NS = 48;
  // K, n, e0 — Свифтийн σ = K(e0 + εp)ⁿ; kt/kn — 0/45/90°-ын үржвэр; r — Лэнкфорд; post — нийт сунамтгай − Ag (сургалтын утга)
  const MAT = {
    dc04: { n: "DC04 гүн татлагын ган, t 0.8 мм", t: 0.8, E: 210e3, K: 540, nn: 0.22, e0: 0.005, kt: [1, 1.03, 1.0], kn: [1, 0.97, 1.0], r: [1.9, 1.5, 2.3], post: 0.16, al: false },
    dp600: { n: "DP600 хоёр фазын ган, t 1.2 мм", t: 1.2, E: 210e3, K: 1000, nn: 0.17, e0: 0.002, kt: [1, 1.01, 1.02], kn: [1, 1, 0.98], r: [0.9, 1.0, 1.1], post: 0.06, al: false },
    aa5182: { n: "AA5182-O Al–Mg, t 1.0 мм", t: 1.0, E: 70e3, K: 530, nn: 0.25, e0: 0.005, kt: [1, 0.98, 0.99], kn: [1, 1, 1], r: [0.8, 0.65, 0.75], post: 0.03, al: true },
    aa6016: { n: "AA6016-T4 Al–Mg–Si, t 1.0 мм", t: 1.0, E: 70e3, K: 480, nn: 0.23, e0: 0.01, kt: [1, 0.97, 0.98], kn: [1, 1.02, 1], r: [0.7, 0.45, 0.65], post: 0.04, al: true },
    ss304: { n: "AISI 304 аустенит, t 0.8 мм", t: 0.8, E: 193e3, K: 1300, nn: 0.45, e0: 0.04, kt: [1, 0.98, 1.0], kn: [1, 1, 1], r: [1.0, 1.15, 0.95], post: 0.06, al: false },
  };
  const ANG = [0, 45, 90], WN = [20, 50, 80, 100, 125, 150, 200], WB = [null, -0.3, -0.12, 0, 0.25, 0.5, 0.95];
  const hashS = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };

  /* ---- 3D: машин, хавтгай дээж (сегменттэй геометр), видео экстенсометр, Накажимагийн туршигч ---- */
  const U = utm(X, { x: GX, sp: 1.9, H: 7.0, name: "Универсал сорилтын машин 100 кН (ISO 7500-1, 1-р анги)" });
  const gripM = X.mat("#475569", { m: 0.6, r: 0.4 });
  const gL = X.add(X.rbox(0.7, 0.55, 0.5, 0.04, gripM), GX, YB - 0.55, 0); X.tag(gL, "Доод шаантаг хавчаар");
  const gU = X.rbox(0.7, 0.55, 0.5, 0.04, gripM); X.g.add(gU); X.tag(gU, "Дээд шаантаг хавчаар (траверсад)");
  const geo = new T.BoxGeometry(SW, SG + 0.9, 0.03, 1, NS, 1), base = Float32Array.from(geo.attributes.position.array);
  const specM = own(X, "#cbd5e1", { m: 0.85, r: 0.3 }), spec = new T.Mesh(geo, specM); spec.castShadow = true; X.add(spec, GX, YB + SG / 2, 0); spec.frustumCulled = false; X.tag(spec, "Хавтгай дээж (ISO 6892-1, B хавсралт, 2-р төрөл: b₀ = 20 мм, L₀ = 80 мм; масштаб ×1.6)");
  const mk = X.add(X.box(SW + 0.02, 0.025, 0.04, own(X, "#111827")), GX, 0, 0), mk2 = X.add(X.box(SW + 0.02, 0.025, 0.04, own(X, "#111827")), GX, 0, 0);
  const cam = new T.Group(); X.add(cam, GX + 0.2, 0, 2.6); cam.add(X.cyl(0.04, 0.06, 2.6, "#374151", { m: 0.5 })); const cb = X.rbox(0.5, 0.35, 0.6, 0.04, "#111827", { r: 0.4 }); cb.position.set(0, 2.6, 0); cam.add(cb);
  const lens = X.cyl(0.11, 0.11, 0.2, "#1f2937", { m: 0.6 }); lens.rotation.x = -Math.PI / 2; lens.position.set(0, 2.78, -0.3); cam.add(lens); X.tag(cb, "Видео экстенсометр (ISO 9513, 0.5-р анги): уртааш ба хөндлөн суналтыг тэмдгээр хэмжинэ");
  // Накажимагийн туршигч
  const NX = 4.2, NZ = 0.4; X.add(X.rbox(2.6, 1.0, 2.4, 0.1, "#334155", { r: 0.5 }), NX, 0, NZ); X.add(X.cyl(1.15, 1.2, 0.3, X.mat("#64748b", { m: 0.6 }), { open: false }), NX, 1.0, NZ);
  const ring = X.add(new T.Mesh(new T.TorusGeometry(1.05, 0.08, 10, 40), X.mat("#94a3b8", { m: 0.8, r: 0.3 })), NX, 1.45, NZ); ring.rotation.x = Math.PI / 2; X.tag(ring, "Хавчих цагираг ба Ø100 мм бөмбөлөг цоолтуур (ISO 12004-2)");
  const DR = 0.95, dGeo = new T.CircleGeometry(DR, 48, 0, TAU), dBase = Float32Array.from(dGeo.attributes.position.array), dCol = new Float32Array(dGeo.attributes.position.count * 3);
  dGeo.setAttribute("color", new T.BufferAttribute(dCol, 3));
  const dome = new T.Mesh(dGeo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.3, side: T.DoubleSide })); dome.rotation.x = -Math.PI / 2; X.add(dome, NX, 1.36, NZ); X.tag(dome, "Тойргийн тортой хуудас: ногоон — аюулгүй, шар — FLC-ийн 10 %-д, улаан — хүзүүжилт");
  const risk = pal(X, ["#16a34a", "#facc15", "#dc2626"]);
  const pnl = panel(X, 4.6, 2.6, 1.6, 0, -2.6, { y0: 3.2, tag: "Туршилтын программын дэлгэц (σ–e, r, n)" });

  let seed = 1, sec = "ten", run = null, res = {}, curves = {}, fpts = [], dirty = true, lastE = -1, fldOld = "", ldK = "";
  const g8 = gate(8);
  function swiftS(K, e0, n, E, eps) { const s0 = K * Math.pow(e0, n); if (E * eps <= s0) return E * eps; let a = s0, b = E * eps; for (let i = 0; i < 44; i++) { const m = (a + b) / 2; if (m - K * Math.pow(e0 + eps - m / E, n) < 0) a = m; else b = m; } return (a + b) / 2; }
  function mkTest(key, th) {
    const m = MAT[key], ti = ANG.indexOf(th), r = rng(seed ^ (th * 131 + 7) ^ hashS(key)), E = m.E, K = m.K * m.kt[ti] * (1 + r.g() * 0.008), n = m.nn * m.kn[ti], rv = m.r[ti] * (1 + r.g() * 0.02), post = m.post * (1 + r.g() * 0.05);
    const D = []; let Rm = 0, eu = 0, neck = false, lew = 0;
    for (let e = 0; e < 1.2 && D.length < 800; e += DE) {
      const eps = Math.log(1 + e); let se, st, ew = 0;
      if (!neck) { st = swiftS(K, m.e0, n, E, eps); const ep = Math.max(0, eps - st / E); se = st / (1 + e); ew = -rv / (1 + rv) * ep + r.g() * 0.0003; lew = ew; if (ep >= n - m.e0) { neck = true; Rm = se; eu = e; } }
      else { const u = (e - eu) / post; ew = lew; if (u >= 1) { D.push([e, se * 0.3, lew]); break; } se = Rm * (1 - 0.32 * Math.pow(u, 1.7)); }
      D.push([e, se + r.g() * 0.25, ew]);
    }
    return { key, th, D, E, rv, n, K };
  }
  function evalTest(t) {
    const D = t.D, E = t.E; let rp = NaN; for (let i = 1; i < D.length; i++) if (D[i][0] - D[i][1] / E >= 0.002) { const a = D[i - 1], b = D[i], fa = a[0] - a[1] / E - 0.002, fb = b[0] - b[1] / E - 0.002; rp = lerp(a[1], b[1], fa / (fa - fb)); break; }
    let im = 0; D.forEach((p, i) => { if (p[1] > D[im][1]) im = i; }); const Rm = D[im][1], Ag = (D[im][0] - Rm / E) * 100, f = D[D.length - 2] || D[D.length - 1], A80 = (f[0] - f[1] / E) * 100;
    const e1 = 0.10, e2 = Math.min(0.20, D[im][0] - 0.005), rw = [], nw = [];
    for (const p of D) if (p[0] >= e1 && p[0] <= e2 && Number.isFinite(p[2])) { const el = Math.log(1 + p[0]), st = p[1] * (1 + p[0]); rw.push([el - st / E, p[2]]); nw.push([Math.log(el), Math.log(st)]); }
    const fr = lfit(rw), fn = lfit(nw), mr = fr ? fr.b : NaN;
    return { Rp: rp, Rm, Ag, A80, r: Number.isFinite(mr) ? -mr / (1 + mr) : NaN, nv: fn ? fn.b : NaN, ok: e2 > e1 + 0.02 };
  }
  const fld0 = (m) => Math.min(60, (23.3 + 14.13 * m.t) * m.nn / 0.21 * (m.al ? 0.72 : 1));
  const flc = (m, e2) => { const f = fld0(m); return e2 < 0 ? f - 1.0 * e2 : Math.min(f + 0.6 * e2, f + 25); };
  const rbar = (key) => { const q = res[key] || {}; return q[0] && q[45] && q[90] ? (q[0].r + 2 * q[45].r + q[90].r) / 4 : (MAT[key].r[0] + 2 * MAT[key].r[1] + MAT[key].r[2]) / 4; };
  function nak() {
    const key = opt(P.mat, MAT, "dc04"), m = MAT[key], W = +opt(String(P.w), Object.fromEntries(WN.map((w) => [String(w), 1])), "100"), wi = WN.indexOf(W), rb = rbar(key), beta = wi === 0 ? -rb / (1 + rb) : WB[wi], h = num(P.h, 0, 60, 25);
    const k1 = 0.42 * (1 - 0.25 * (beta > 0 ? beta : 0)), eps1 = k1 * Math.pow(h / 35, 1.8) * (0.21 / Math.max(0.12, m.nn)) ** 0.35, e1 = (Math.exp(eps1) - 1) * 100, e2 = (Math.exp(beta * eps1) - 1) * 100, lim = flc(m, e2);
    return { key, m, W, beta, h, e1, e2, lim, mar: lim - e1, st: e1 >= lim ? "хүзүүжилт / хагарал" : e1 >= lim - 10 ? "эрсдэлтэй (FLC − 10 %)" : "аюулгүй" };
  }
  function domeDraw() {
    const q = nak(), key = `${q.key}|${q.W}|${nf(q.h, 1)}|${seed}`; if (key === fldOld) return; fldOld = key;
    const a = dGeo.attributes.position.array, H = q.h / 50 * 0.9, wl = q.W / 200 * DR;
    for (let i = 0; i < a.length / 3; i++) { const x = dBase[i * 3], y = dBase[i * 3 + 1], rr = Math.hypot(x, y) / DR, inS = Math.abs(x) <= wl + 1e-6;
      a[i * 3] = inS ? x : Math.sign(x) * wl; a[i * 3 + 1] = y; a[i * 3 + 2] = (rr < 0.8 ? H * (1 - (rr / 0.8) ** 2) : 0);
      const loc = q.e1 * Math.exp(-(((rr - 0.25) / 0.35) ** 2)), c = risk(clamp(loc / Math.max(1, q.lim) * 1.05, 0, 1)); dCol[i * 3] = c.r; dCol[i * 3 + 1] = c.g; dCol[i * 3 + 2] = c.b; }
    dGeo.attributes.position.needsUpdate = true; dGeo.attributes.color.needsUpdate = true; dGeo.computeVertexNormals();
  }
  function specDraw(e, ew, broke) {
    const a = geo.attributes.position.array, hl = (SG + 0.9) / 2, sw = 1 + (Number.isFinite(ew) ? Math.exp(ew) - 1 : 0) * 1.0, k = 1 + e;
    for (let i = 0; i < a.length / 3; i++) { const y0 = base[i * 3 + 1], inG = Math.abs(y0) <= SG / 2 + 1e-6, yy = inG ? y0 * k : Math.sign(y0) * (SG / 2 * k + (Math.abs(y0) - SG / 2));
      const nk = run && run.neck ? Math.exp(-((y0 / 0.12) ** 2)) * clamp((e - run.eu) / 0.08, 0, 1) * 0.35 : 0, cut = broke && Math.abs(y0) < 0.03 ? 0.02 : 1;
      a[i * 3] = base[i * 3] * (inG ? sw * (1 - nk) : 1) * cut; a[i * 3 + 1] = yy; }
    geo.attributes.position.needsUpdate = true; // дээж: доод толгой доод хавчаарт (YB − 0.45 … YB), дээд толгой дээд хавчаарт
    spec.position.y = YB + SG / 2 * k; gU.position.set(GX, YB + SG * k, 0); U.xh.position.y = YB + SG * k + 0.55 + 0.32; mk.position.y = YB + SG / 2 * k - 0.4 * k; mk2.position.y = YB + SG / 2 * k + 0.4 * k;
  }
  function startTest() {
    if (run) return; const key = opt(P.mat, MAT, "dc04"), th = +opt(String(P.ang), { 0: 1, 45: 1, 90: 1 }, "0"); run = Object.assign(mkTest(key, th), { i: 0, t: 0, neck: false, eu: 0 });
    run.ie = run.D.findIndex((p, i, D) => i > 0 && p[1] < D[i - 1][1] - 0.5 && p[0] > 0.02); run.eu = run.ie > 0 ? run.D[run.ie][0] : 1; X.act("run", { n: "Туршилт явж байна…", disabled: true });
    setChart(); dirty = true;
  }
  function endTest() {
    const t = run, ev = evalTest(t); (res[t.key] ||= {})[t.th] = ev; curves[`${t.key}|${t.th}`] = t.D.filter((p, i) => i % 3 === 0).map((p) => [+(p[0] * 100).toFixed(2), +p[1].toFixed(1)]);
    run = null; X.act("run", { n: "Туршилт эхлүүлэх", disabled: false });
    X.row([`${MAT[t.key].n.split(",")[0]} ${t.th}°`, nf(ev.Rp, 0), nf(ev.Rm, 0), nf(ev.Ag, 1), nf(ev.A80, 1), nf(ev.r, 2), nf(ev.nv, 3)]); X.step(0); X.step(1);
    const q = res[t.key]; if (q[0] && q[45] && q[90]) { X.step(2); const rb = (q[0].r + 2 * q[45].r + q[90].r) / 4, dr = (q[0].r - 2 * q[45].r + q[90].r) / 2;
      X.result(`<b>${MAT[t.key].n} — анизотропи (ISO 10113):</b> r₀ = ${nf(q[0].r, 2)}, r₄₅ = ${nf(q[45].r, 2)}, r₉₀ = ${nf(q[90].r, 2)} → <b>r̄ = ${nf(rb, 2)}</b>, <b>Δr = ${nf(dr, 2)}</b> (${dr > 0.05 ? "0/90°-д 4 чих" : dr < -0.05 ? "45°-д 4 чих" : "чихжилт бага"}). n (ISO 10275, 10–20 %) = ${nf((q[0].nv + 2 * q[45].nv + q[90].nv) / 4, 3)}. ${rb > 1.4 ? "r̄ их → гүн татлагад тохиромжтой (LDR их)." : rb < 1 ? "r̄ < 1 → зузаан чиглэлд нимгэрэлт амархан, гүн татлагын хязгаар бага." : ""}`); }
    else X.result(`<b>${MAT[t.key].n}, ${t.th}°:</b> Rp0.2 = ${nf(ev.Rp, 0)} МПа, Rm = ${nf(ev.Rm, 0)} МПа, Ag = ${nf(ev.Ag, 1)} %, A80 = ${nf(ev.A80, 1)} %, r = ${nf(ev.r, 2)}, n = ${nf(ev.nv, 3)}. Бусад чиглэлд (0/45/90°) давтаж r̄, Δr-г тодорхойл.`);
    setChart(); dirty = true;
  }
  function setChart() {
    if (sec === "ten") { const key = opt(P.mat, MAT, "dc04");
      X.chartCfg({ x: "Инженерийн суналт e, %", y: "Инженерийн хүчдэл R, МПа", type: "line", series: [{ n: "0°", c: "#2563eb" }, { n: "45°", c: "#16a34a" }, { n: "90°", c: "#dc2626" }, { n: "Явж буй", c: "#f59e0b" }], xr: null, yr: null, lines: [] });
      ANG.forEach((a, i) => X.plotSet(i, curves[`${key}|${a}`] || [])); X.plotSet(3, []); }
    else { const q = nak(), m = q.m, c1 = [], c2 = []; for (let e2 = -40; e2 <= 40; e2 += 2) { c1.push([e2, +flc(m, e2).toFixed(2)]); c2.push([e2, +(flc(m, e2) - 10).toFixed(2)]); }
      X.chartCfg({ x: "Бага гол суналт e₂, %", y: "Их гол суналт e₁, %", type: "both", series: [{ n: "FLC (Кийлер–Бразиер)", c: "#dc2626" }, { n: "Аюулгүйн зааг FLC − 10 %", c: "#f59e0b" }, { n: "Хэмжсэн эллипс", c: "#2563eb" }], xr: [-40, 40], yr: [0, 80], lines: [{ x: 0, n: "хавтгай деформац", c: "#94a3b8" }] });
      X.plotSet(0, c1); X.plotSet(1, c2); X.plotSet(2, fpts.filter((p) => p[2] === q.key).map((p) => [p[0], p[1]])); }
  }
  function drawScr() {
    dirty = false; const key = opt(P.mat, MAT, "dc04"), m = MAT[key];
    pnl.scr.set((c, W, H) => {
      if (sec === "ten") { const D = run ? run.D.slice(0, run.i + 1) : curves[`${key}|${+P.ang || 0}`] ? null : [], last = run ? run.D[Math.min(run.i, run.D.length - 1)] : null, q = res[key] || {};
        const A = axes(c, 90, 56, 470, H - 130, [0, 60], [0, m.K * 0.75], { xl: "e, %", yl: "R, МПа", nx: 6, ny: 5 });
        ANG.forEach((a, i) => poly(c, curves[`${key}|${a}`] || [], A, ["#60a5fa", "#4ade80", "#f87171"][i], 2.5)); if (D && D.length > 1) poly(c, D.map((p) => [p[0] * 100, p[1]]), A, "#fbbf24", 3.5);
        board(c, W, H, `ISO 6892-1 · ${m.n}`, [["Чиглэл / хурд", `${+P.ang || 0}° · ė = 0.00025 → 0.0067 с⁻¹`], ["e / R (одоо)", last ? `${nf(last[0] * 100, 1)} % / ${nf(last[1], 0)} МПа` : "—", "#fde68a"], ["r₀ / r₄₅ / r₉₀", ANG.map((a) => q[a] ? nf(q[a].r, 2) : "—").join(" / ")],
          ["r̄ / Δr", q[0] && q[45] && q[90] ? `${nf((q[0].r + 2 * q[45].r + q[90].r) / 4, 2)} / ${nf((q[0].r - 2 * q[45].r + q[90].r) / 2, 2)}` : "3 чиглэл хэрэгтэй", "#86efac"], ["n (10–20 %)", ANG.map((a) => q[a] ? nf(q[a].nv, 3) : "—").join(" / ")], ["FLC₀ (Кийлер)", `${nf(fld0(m), 1)} %`]], { x0: 590, x1: 790, w: W, ts: 20, fs: 18, lh: 44 });
      } else { const q = nak(), A = axes(c, 90, 56, 470, H - 130, [-40, 40], [0, 80], { xl: "e₂, %", yl: "e₁, %", nx: 4, ny: 4 }), cc = [], c2 = []; for (let e2 = -40; e2 <= 40; e2 += 2) { cc.push([e2, flc(m, e2)]); c2.push([e2, flc(m, e2) - 10]); }
        poly(c, cc, A, "#f87171", 3); poly(c, c2, A, "#fbbf24", 2, [8, 6]); dots(c, fpts.filter((p) => p[2] === key).map((p) => [p[0], p[1]]), A, "#60a5fa", 6); dots(c, [[q.e2, q.e1]], A, "#f8fafc", 8);
        board(c, W, H, "FLD · Накажимагийн бөмбөгөр", [["Туузны өргөн / β", `${q.W} мм / ${nf(q.beta, 2)}`], ["Цоолтуурын гүн h", `${nf(q.h, 1)} мм`], ["e₁ / e₂", `${nf(q.e1, 1)} / ${nf(q.e2, 1)} %`, "#fde68a"], ["FLC(e₂)", `${nf(q.lim, 1)} %`], ["Нөөц", `${nf(q.mar, 1)} %`, q.mar < 0 ? "#fca5a5" : q.mar < 10 ? "#fde68a" : "#86efac"], ["Төлөв", q.st, q.mar < 0 ? "#fca5a5" : q.mar < 10 ? "#fde68a" : "#86efac"]], { x0: 590, x1: 790, w: W, ts: 20, fs: 18, lh: 44 }); }
    });
  }
  function show() { sec = P.sec === "fld" ? "fld" : "ten"; dome.visible = ring.visible = true; X.act("run", { disabled: sec !== "ten" || !!run }); X.act("form", { disabled: sec !== "fld" }); X.act("sweep", { disabled: sec !== "fld" }); }

  const I = {
    title: "Хуудас металлын суналт ISO 6892-1: анизотропи r (Лэнкфорд), n-утга ба хэв гажилтын хязгаарын диаграмм (FLD)",
    goal: "Хуудас металлын дээжийг цувилтын чиглэлээс <b>0°, 45°, 90°</b> өнцгөөр огтолж ISO 6892-1-ийн A аргаар (хүчдэлийн хурдны хяналттай) суналтын туршилт хийх, видео экстенсометрээр <b>Rp0.2, Rm, Ag, A80</b>, хөндлөн суналтаас <b>r</b> (ISO 10113), <b>n</b> (ISO 10275), <b>r̄, Δr</b>-г тодорхойлох; дараа нь <b>Накажимагийн бөмбөгөр</b> туршилтын тойргийн торны суналтыг <b>FLC</b>-тэй харьцуулж хэлбэржүүлэлтийн нөөцийг үнэлэх.",
    kit: ["Универсал сорилтын машин 100 кН, шаантаг хавчаар", "Видео экстенсометр (уртааш + хөндлөн)", "ISO 6892-1 2-р төрлийн хавтгай дээж (0/45/90°)", "Накажимагийн туршигч (Ø100 мм цоолтуур), тойргийн тор (Ø2 мм)", "DC04, DP600, AA5182-O, AA6016-T4, AISI 304 хуудас"],
    theory: "<p><b>ISO 6892-1 (A арга):</b> уян мужид ė ≈ 0.00025 с⁻¹ (2-р муж), урсалтаас хойш 0.0067 с⁻¹ (4-р муж). Rp0.2 — e − R/E = 0.2 % шугамын огтлол; Rm = F_max/S₀; Ag — хамгийн их хүчин дэх пластик суналт; A80 — L₀ = 80 мм дээрх тасарсны дараах суналт.</p>" +
      "<p><b>Лэнкфордын r (ISO 10113):</b> r = ε_w/ε_t, эзэлхүүн тогтмол: ε_t = −(ε_l + ε_w); налуугийн арга: ε_w = m·ε_l → r = −m/(1 + m). <b>r̄ = (r₀ + 2r₄₅ + r₉₀)/4</b> (гүн татах чадвар), <b>Δr = (r₀ − 2r₄₅ + r₉₀)/2</b> (чихжилт).</p>" +
      "<p><b>n-утга (ISO 10275):</b> ln σ = ln K + n·ln ε (жинхэнэ хүчдэл, суналт), 10–20 % (эсвэл 10 % – Ag); Консидерийн нөхцөл: хүзүүжилт ε_u ≈ n. Загвар: Свифт σ = K(ε₀ + ε_p)ⁿ.</p>" +
      "<p><b>FLD:</b> Кийлер–Бразиер FLC₀ ≈ (23.3 + 14.13·t)·n/0.21 % (ган, t мм; хөнгөн цагаанд ≈ 0.7 дахин — сургалтын утга). Накажима: туузны өргөн 20–200 мм → суналтын зам β = ε₂/ε₁ (−r/(1+r) … 1). Үйлдвэрийн аюулгүйн зааг — FLC-ээс 10 % доош.</p>",
    safety: "Хавчаарыг дээжийн тэнхлэгт яг тааруулж хавчина (гулзайлтын ачаалал). Тасрах үед хэлтэрхий үсэрч болзошгүй — хамгаалалтын хаалтыг хаана. Накажимагийн туршигчийн хавчих хүч 400 кН хүртэл — гараа ажлын бүсэд бүү оруул, хоёр гарын удирдлага.",
    steps: ["Материал, 0° чиглэл сонгож туршилт хийнэ", "Rp0.2, Rm, Ag, A80, r, n-ийг программын дэлгэцээс уншина", "45° ба 90° чиглэлд давтаж r̄, Δr-г тооцно", "FLD хэсэгт туузны өргөн ба цоолтуурын гүнээр хэлбэржүүлнэ", "Өргөний цуврал хийж FLC-тэй харьцуулна", "Хэлбэржүүлэлтийн нөөцийг дүгнэнэ"],
    params: [
      { k: "sec", n: "Хэсэг", opts: [["ten", "Суналт 0/45/90° (r, n)"], ["fld", "FLD: Накажимагийн бөмбөгөр"]], v: "ten" },
      { k: "mat", n: "Хуудас материал", opts: Object.keys(MAT).map((k) => [k, MAT[k].n]), v: "dc04" },
      { k: "ang", n: "Цувилтын чиглэлээс өнцөг", opts: [["0", "0° (RD)"], ["45", "45° (DD)"], ["90", "90° (TD)"]], v: "0" },
      { k: "w", n: "Накажимагийн туузны өргөн", opts: WN.map((w) => [String(w), `${w} мм${w === 20 ? " (нэг тэнхлэг)" : w === 100 ? " (хавтгай деф.)" : w === 200 ? " (тэнцүү 2 тэнхлэг)" : ""}`]), v: "100" },
      { k: "h", n: "Цоолтуурын гүн h", u: "мм", min: 0, max: 50, step: 0.5, v: 20 },
    ],
    actions: [{ k: "run", n: "Туршилт эхлүүлэх", pri: true, icon: "play" }, { k: "all3", n: "0/45/90° бүгдийг (хурдан)", icon: "list" }, { k: "form", n: "Хэлбэржүүлж эллипс хэмжих", icon: "search" }, { k: "sweep", n: "Өргөний цуврал (хагарал хүртэл)", icon: "chart" }],
    chart: { x: "e, %", y: "R, МПа", type: "line", series: [{ n: "0°" }, { n: "45°" }, { n: "90°" }, { n: "Явж буй" }] },
    cols: ["Дээж / тууз", "Rp0.2 МПа / e₁ %", "Rm МПа / e₂ %", "Ag % / FLC %", "A80 % / нөөц", "r / төлөв", "n"],
    view: { pos: [0.6, 6.0, 12.4], target: [0.6, 2.8, 0] },
    reset() { seed = newSeed(); run = null; res = {}; curves = {}; fpts = []; fldOld = ""; show(); specDraw(0, 0, false); domeDraw(); setChart(); X.result(null); X.act("run", { n: "Туршилт эхлүүлэх", disabled: sec !== "ten" }); },
    onParam(k) { show(); if (k === "mat" && !run) specDraw(0, 0, false); domeDraw(); setChart(); dirty = true; },
    onAction(k) {
      if (k === "run") { if (sec === "ten") startTest(); }
      else if (k === "all3") { if (run) return; const key = opt(P.mat, MAT, "dc04"); for (const a of ANG) { run = Object.assign(mkTest(key, a), { i: 0 }); endTest(); } specDraw(0, 0, false); }
      else if (k === "form" || k === "sweep") {
        if (sec !== "fld") return; const h0 = P.h, w0 = P.w, list = k === "form" ? [w0] : WN.map(String);
        for (const w of list) { P.w = w; let q = nak(); if (k === "sweep") { let h = 0; for (; h <= 50; h += 0.5) { P.h = h; q = nak(); if (q.e1 >= q.lim) break; } }
          fpts.push([+q.e2.toFixed(2), +q.e1.toFixed(2), q.key]); if (fpts.length > 60) fpts.shift();
          X.row([`Накажима W ${q.W} мм, h ${nf(q.h, 1)} мм`, nf(q.e1, 1), nf(q.e2, 1), nf(q.lim, 1), nf(q.mar, 1), q.st, `β ${nf(q.beta, 2)}`]); }
        P.h = h0; P.w = w0; X.step(3); if (k === "sweep") { X.step(4); X.step(5); const pl = fpts.filter((p) => p[2] === opt(P.mat, MAT, "dc04")), mn = pl.reduce((a, p) => (p[1] < a[1] ? p : a), [0, 1e9]);
          X.result(`<b>FLD (${MAT[opt(P.mat, MAT, "dc04")].n}):</b> FLC₀ ≈ ${nf(fld0(MAT[opt(P.mat, MAT, "dc04")]), 1)} %. Хамгийн бага хагарлын их суналт ${nf(mn[1], 1)} % — e₂ ≈ ${nf(mn[0], 1)} % (хавтгай деформацийн ойролцоо) — штамповкийн хамгийн эмзэг бүс. Нэг тэнхлэгийн замд (W 20 мм) e₁ их байж болох ч зузаан нимгэрнэ.`); }
        fldOld = ""; domeDraw(); setChart(); dirty = true;
      }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); const gt = g8(dt);
      if (run) { const rate = run.i < 40 ? 0.00025 * 6 : 0.0067; run.t += dt; const de = rate * SPD * dt; run.ei = (run.ei || 0) + de; const ni = Math.min(run.D.length - 1, Math.floor(run.ei / DE)); run.i = ni;
        const p = run.D[ni]; run.neck = p[0] >= run.eu; specDraw(p[0], p[2], ni >= run.D.length - 1);
        if (gt) { dirty = true; X.plotSet(3, run.D.slice(0, ni + 1).filter((q, i) => i % 3 === 0).map((q) => [+(q[0] * 100).toFixed(2), +q[1].toFixed(1)])); }
        if (ni >= run.D.length - 1) endTest(); }
      if (dirty && gt) drawScr();
    },
    read() {
      const key = opt(P.mat, MAT, "dc04"); if (sec === "fld") { const q = nak(); return [["e₁ / e₂", `${nf(q.e1, 1)} / ${nf(q.e2, 1)}`, "%"], ["FLC", nf(q.lim, 1), "%"], ["Нөөц", nf(q.mar, 1), "%"]]; }
      const p = run ? run.D[run.i] : null; return [["Суналт e", p ? nf(p[0] * 100, 2) : "0", "%"], ["Хүчдэл R", p ? nf(p[1], 0) : "0", "МПа"], ["Хүч F", p ? nf(p[1] * 20 * MAT[key].t / 1000, 2) : "0", "кН"], ["Туршсан чиглэл", Object.keys(res[key] || {}).join("/") || "—"]];
    },
    busy: () => !!run,
    snap: () => ({ seed, fpts, done: Object.keys(curves) }),
    load(s) {
      if (!s || typeof s !== "object") return; const lk = JSON.stringify([s.seed, s.fpts, s.done]); if (lk === ldK) return; ldK = lk; const ns = (+s.seed >>> 0) || seed; if (ns !== seed) { seed = ns; res = {}; curves = {}; }
      fpts = Array.isArray(s.fpts) ? s.fpts.slice(0, 60).filter((p) => Array.isArray(p) && has(MAT, p[2])).map((p) => [fin(+p[0]), fin(+p[1]), p[2]]) : [];
      if (Array.isArray(s.done)) for (const k of s.done.slice(0, 15)) { const [kk, a] = String(k).split("|"); if (has(MAT, kk) && ANG.includes(+a) && !curves[k]) { const t = mkTest(kk, +a); (res[kk] ||= {})[+a] = evalTest(t); curves[k] = t.D.filter((p, i) => i % 3 === 0).map((p) => [+(p[0] * 100).toFixed(2), +p[1].toFixed(1)]); } }
      show(); fldOld = ""; domeDraw(); setChart(); dirty = true;
    },
    dispose() {},
  };
  return I;
};

/* ======================= hard — портатив ба бичил хатуулаг: Leeb (ASTM A956), UCI (ASTM A1038), давхаргын траверс (ISO 2639 / 18203), Кнупын анизотропи ======================= */
M.hard = (X) => {
  const P = X.p;
  // эд анги: HV — лабын лавлах утга (купон, HV10); m кг; t — хэмжих цэгийн зузаан, мм; R — гүдгэр радиус, мм (0 — хавтгай); cd — хатуурсан давхарга, мм; g — Leeb-ийн материалын бүлэг; E — ГПа
  const PT = {
    sh: { n: "Турбины гол 42CrMo4 Q+T, Ø300 мм, 1.2 т", HV: 300, m: 1200, t: 150, R: 150, cd: 0, g: "st", E: 210 },
    tc: { n: "Хэвний блок X153CrMoV12, 60 HRC, 250 кг", HV: 700, m: 250, t: 120, R: 0, cd: 0, g: "st", E: 210 },
    gr: { n: "Араа 18CrNiMo7-6, шүдний хажуу (CHD 1.0 мм)", HV: 690, m: 45, t: 9, R: 22, cd: 1.0, g: "st", E: 210 },
    pl: { n: "Хавтан S355, 8 мм, 0.9 кг", HV: 170, m: 0.9, t: 8, R: 0, cd: 0, g: "st", E: 210 },
    pp: { n: "Хоолой X65 Ø114×6.3, гагнуурын HAZ", HV: 235, m: 17, t: 6.3, R: 57, cd: 0, g: "st", E: 210 },
    al: { n: "Цутгамал AlSi7Mg0.3 T6, 15 кг", HV: 95, m: 15, t: 30, R: 0, cd: 0, g: "al", E: 72 },
  };
  // HL_D ↔ HV хувиргах муруй (материалын бүлгээр, ASTM A956 хүснэгтийн хэлбэр — сургалтын ойролцоо)
  const HLT = { st: [[60, 320], [80, 358], [100, 390], [150, 455], [200, 505], [250, 545], [300, 580], [350, 610], [400, 637], [450, 662], [500, 685], [550, 706], [600, 726], [650, 745], [700, 763], [800, 795], [900, 822]], al: [[40, 230], [60, 275], [80, 315], [100, 350], [120, 380], [150, 420]] };
  const GRP = { st: "Ган, цутгамал ган", al: "Al хайлш" }, HLof = (g, hv) => interp(HLT[g], hv), HVofHL = (g, hl) => interp(HLT[g].map(([a, b]) => [b, a]), hl);
  const DIR = { dn: ["Доош (↓)", 0], hz: ["Хэвтээ (→)", -6], up: ["Дээш (↑)", -14] }, RA = { r63: ["Ra 6.3 мкм (нүүрэн тэгшилсэн)", 6.3], r16: ["Ra 1.6 мкм (зүлгэсэн)", 1.6], r04: ["Ra 0.4 мкм (нарийн зүлгэсэн)", 0.4] };
  const ME = { leeb: ["Leeb D (ASTM A956, 11 мЖ)", 0], uci5: ["UCI HV5 (ASTM A1038, 49 Н)", 5], uci1: ["UCI HV1 (ASTM A1038, 9.8 Н)", 1] };
  const Er = (E) => 1 / ((1 - 0.09) / E + (1 - 0.0049) / 1141); // бууруулсан модуль, алмаз E = 1141 ГПа
  // давхаргын траверс: hv(x) — бодит профайл (мм → HV), lim — шалгуур, sp — зургийн хүлцэл, ld — стандартын ачаа
  const CS = {
    carb: { n: "Цементжүүлсэн араа 20MnCr5 — CHD", std: "ISO 2639", ld: "hv1", lim: 550, lt: "550 HV", hv: (x) => 380 + 340 / (1 + Math.exp((x - 0.95) / 0.17)), sp: [0.8, 1.1], xm: 2.0, st: 0.1 },
    ind: { n: "Индукцээр хатууруулсан гол C45 — SHD", std: "ISO 18203", ld: "hv1", lim: 464, lt: "0.8 × 580 HV", hv: (x) => 225 + 440 / (1 + Math.exp((x - 2.1) / 0.14)), sp: [1.8, 2.6], xm: 3.5, st: 0.1 },
    nit: { n: "Азотжуулсан 31CrMoV9 — NHD", std: "DIN 50190-3", ld: "hv05", lim: 370, lt: "цөм + 50 HV", hv: (x) => x < 0.5 ? 320 + 530 * (1 - Math.pow(x / 0.5, 1.6)) : 320, sp: [0.35, 0.5], xm: 0.8, st: 0.05 },
  };
  const LD = { hv01: ["HV0.1 (0.98 Н)", 0.1], hv05: ["HV0.5 (4.9 Н)", 0.5], hv1: ["HV1 (9.8 Н)", 1] }, PAT = { l1: ["Нэг шугам", 1], l2: ["Шатлалтай 2 шугам", 2], l3: ["Шатлалтай 3 шугам", 3] };
  // Кнуп: HK(θ) = HK₀·(1 − a·cos(sθ)) — тэгш хэмийн эрэмбэ s (сургалтын утга)
  const KM = { si: { n: "Si (001) пластин, θ = 0 ∥ <100>", hk: 1100, a: 0.06, s: 4 }, mgo: { n: "MgO (001) нэг кристалл", hk: 560, a: 0.3, s: 4 }, sap: { n: "Сапфир Al₂O₃ (0001) суурь хавтгай", hk: 2000, a: 0.03, s: 6 }, ti: { n: "Ti Gr.2 цувисан хуудас, θ = 0 ∥ RD", hk: 185, a: 0.06, s: 2 } };

  /* ---- 3D: том эд анги + Leeb/UCI мэдрэгч, бичил хатуулаг хэмжигч + огтлолын дээж, дэлгэц ---- */
  const LX = -4.8, LY = 1.4;
  X.add(X.box(0.5, LY - 0.5, 0.9, "#475569"), LX - 1.3, 0, 0); X.add(X.box(0.5, LY - 0.5, 0.9, "#475569"), LX + 1.3, 0, 0);
  const shp = {
    sh: X.add(X.cyl(0.75, 0.75, 3.6, "#9ca3af", { m: 0.8, r: 0.35 }), LX + 1.8, LY + 0.25, 0), tc: X.add(X.rbox(2.6, 1.1, 1.5, 0.05, "#6b7280", { m: 0.7, r: 0.4 }), LX, LY - 0.5, 0),
    gr: X.add(X.cyl(0.95, 0.95, 0.45, "#a1a1aa", { m: 0.85, r: 0.3 }), LX, LY + 0.5, -0.22), pl: X.add(X.box(2.4, 0.08, 0.7, "#94a3b8"), LX, LY - 0.5, 0),
    pp: X.add(X.cyl(0.57, 0.57, 3.4, "#78716c", { m: 0.6, r: 0.5, open: true }), LX + 1.7, LY + 0.07, 0), al: X.add(X.rbox(1.8, 0.9, 1.2, 0.08, "#cbd5e1", { m: 0.5, r: 0.5 }), LX, LY - 0.5, 0),
  };
  shp.sh.rotation.z = Math.PI / 2; shp.pp.rotation.z = Math.PI / 2; shp.gr.rotation.x = Math.PI / 2;
  const teeth = imesh(X, new T.BoxGeometry(0.16, 0.16, 0.45), own(X, "#a1a1aa", { m: 0.85, r: 0.3 }), 28); fillC(teeth, 28, X.col("#a1a1aa"));
  for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; put(teeth, i, LX + Math.cos(a) * 1.0, LY + 0.5 + Math.sin(a) * 1.0, 0, 1, 1, 1, 0, 0, a); } upd(teeth);
  // мэдрэгчийн цэг: дээд (↓), урд тал (→, z), доод (↑)
  const TOP = { sh: [[LX, 2.4, 0], [LX, 1.65, 0.75], [LX, 0.9, 0]], tc: [[LX, 2.0, 0], [LX, 1.45, 0.75], [LX, 0.9, 0]], gr: [[LX + 0.3, 2.96, 0], [LX, 1.9, 0.23], [LX, 0.82, 0]],
    pl: [[LX, 0.98, 0], [LX, 0.94, 0.35], [LX, 0.9, 0]], pp: [[LX, 2.04, 0], [LX, 1.47, 0.57], [LX, 0.9, 0]], al: [[LX, 1.8, 0], [LX, 1.35, 0.6], [LX, 0.9, 0]] };
  const prb = new T.Group(); prb.add(X.cyl(0.07, 0.07, 0.95, own(X, "#1f2937", { r: 0.4, op: 0.55 }))); const prc = X.cyl(0.09, 0.09, 0.08, "#64748b", { m: 0.7 }); prb.add(prc);
  const ball = new T.Mesh(new T.SphereGeometry(0.035, 12, 8), own(X, "#e5e7eb", { m: 0.9, r: 0.2 })); prb.add(ball); X.g.add(prb); X.tag(prb.children[0], "Leeb D мэдрэгч (WC бөмбөлөг Ø3 мм, 5.5 г) / UCI мэдрэгч (Викерс алмаз, 70 кГц-ийн резонанс саваа)");
  const hh = X.device({ w: 0.8, h: 1.2, d: 0.25, color: "#1e293b", screen: { w: 0.62, h: 0.62, y: 0.78, px: 256, bg: "#04130b", fg: "#4ade80" } }); X.add(hh.g, -2.3, 0, 1.6, -0.3); X.tag(hh.g.children[0], "Гар төхөөрөмж: HL / HV, дундаж, хазайлт, хувиргах муруй");
  const TX = 0.9, TZ = 0.2, body = "#e5e7eb";
  X.add(X.rbox(2.2, 1.0, 2.4, 0.1, body, { r: 0.45 }), TX, 0, 0); const col = X.add(X.rbox(1.2, 4.0, 1.1, 0.1, body, { r: 0.45 }), TX, 1.0, -0.8); X.add(X.rbox(2.0, 1.2, 1.9, 0.1, body, { r: 0.45 }), TX, 4.0, -0.2);
  X.tag(col, "Бичил хатуулаг хэмжигч (Викерс / Кнуп, 0.098–9.8 Н, автомат XY ширээ, ×400 объектив)");
  const lcd = X.screen(1.0, 0.46, { px: 320, bg: "#03140c", fg: "#7dffb2" }); lcd.mesh.position.set(TX, 4.7, 0.76); X.g.add(lcd.mesh);
  const ind = new T.Group(); X.add(ind, TX, 3.3, TZ); ind.add(X.cyl(0.07, 0.07, 0.5, "#cbd5e1", { m: 0.9, r: 0.2 }));
  const tip = new T.Mesh(new T.ConeGeometry(0.06, 0.1, 4), own(X, "#f8fafc", { m: 0.3, r: 0.1 })); tip.rotation.x = Math.PI; tip.position.y = -0.05; ind.add(tip); X.tag(tip, "Алмаз индентор: Викерс 136° эсвэл Кнуп 172.5°/130°");
  X.add(X.cyl(0.1, 0.1, 0.5, "#475569", { m: 0.8 }), TX, 1.0, TZ); X.add(X.cyl(0.55, 0.6, 0.2, "#64748b", { m: 0.7, r: 0.35 }), TX, 1.5, TZ);
  const [pcv, pcx] = canvas(256, 256), ptex = ctex(pcv), puck = X.add(new T.Mesh(new T.CylinderGeometry(0.5, 0.5, 0.3, 40), [own(X, "#1f2937", { r: 0.6 }), new T.MeshStandardMaterial({ map: ptex, roughness: 0.3, metalness: 0.5 }), own(X, "#1f2937")]), TX, 1.85, TZ);
  X.tag(puck, "Бакелитэд суулгасан огтлол (өнгөлж, 2 % ниталаар бага зэрэг сийлсэн)");
  const pnl = panel(X, 4.6, 2.6, -1.4, 0, -2.7, { y0: 3.4, tag: "Хатуулгийн хэмжилтийн дэлгэц" });

  let seed = 1, sec = "port", anim = -1, pend = null, ms = [], tv = null, ks = [], kOne = null, dirty = true, lastS = "", lcdS = "", hhS = -1, pk = "";
  const g8 = gate(8);
  const part = () => PT[opt(P.pt, PT, "sh")], me = () => opt(P.me, ME, "leeb");
  // Leeb / UCI — 5 хэмжилт ба хүчинтэй байдлын дүрэм
  function portRun(r) {
    const pt = part(), m = me(), ra = RA[opt(P.ra, RA, "r16")][1], cp = !!P.cp, R = [], v = []; let bias = 0, sd = 0, HV = NaN;
    if (m === "leeb") {
      const dir = opt(P.dir, DIR, "dn"), grp = opt(P.grp, GRP, "st"), hl0 = HLof(pt.g, pt.HV);
      const okM = pt.m >= 5 || (pt.m >= 0.05 && cp), okT = pt.t >= 25 || (cp && pt.t >= 3), okR = pt.R === 0 || pt.R >= 30, okRa = ra <= 2, okD = dir === "dn" || !!P.dc, okG = grp === pt.g, okC = !pt.cd || pt.cd >= 0.8;
      R.push([`Масс ≥ 5 кг (0.05–5 кг: холбох паст + суурь) — ${pt.m} кг`, okM], [`Зузаан ≥ 25 мм (холбосон бол ≥ 3 мм) — ${pt.t} мм`, okT], [`Гүдгэр радиус ≥ 30 мм — ${pt.R || "хавтгай"}`, okR], [`Ra ≤ 2 мкм — ${ra} мкм`, okRa], [`Чиглэлийн засвар (${DIR[dir][0]})`, okD], [`Хувиргах муруй: ${GRP[grp]}`, okG]);
      if (pt.cd) R.push([`Хатуурсан давхарга ≥ 0.8 мм — ${pt.cd} мм`, okC]);
      bias = (okM ? 0 : -55) + (okT ? 0 : -45 * (1 - Math.min(1, pt.t / 25))) + (okR ? 0 : -15) + (okRa ? 0 : -6 * (ra - 2)) + (okD ? 0 : DIR[dir][1]); sd = 4 + (okM && okT ? 0 : 14) + (okR ? 0 : 6) + (okRa ? 0.5 * ra : 3 * ra);
      for (let i = 0; i < 5; i++) v.push(Math.round(hl0 + bias + r.g() * sd));
      const mHL = v.reduce((a, b) => a + b, 0) / 5; HV = HVofHL(grp, mHL); return { m, pt: opt(P.pt, PT, "sh"), v, mean: mHL, s: mstat(v).s, HV, err: (HV - pt.HV) / pt.HV * 100, R, u: "HL" };
    }
    const Fk = ME[m][1], d = Math.sqrt(1.8544 * Fk / pt.HV), h = d / 7 * 1000, cal = !!P.cal;
    const okM = pt.m >= 0.3 || cp, okT = pt.t >= 2, okRa = ra <= 0.3 * h, okE = cal || Math.abs(pt.E - 210) < 15;
    R.push([`Масс ≥ 0.3 кг (бага бол холбох) — ${pt.m} кг`, okM], [`Зузаан ≥ 2 мм — ${pt.t} мм`, okT], [`Ra ≤ 0.3·h = ${nf(0.3 * h, 1)} мкм (h = d/7) — ${ra} мкм`, okRa], [`Уян модуль: ${cal ? "эталоноор тохируулсан" : "гангийн тохируулга"} (E = ${pt.E} ГПа)`, okE]);
    const ef = okE ? 1 : Math.pow(Er(210) / Er(pt.E), 2); sd = 0.012 + 0.45 * ra / h + (okM ? 0 : 0.05);
    for (let i = 0; i < 5; i++) v.push(Math.round(pt.HV * ef * (okM ? 1 : 0.95) * (1 + r.g() * sd)));
    HV = v.reduce((a, b) => a + b, 0) / 5; return { m, pt: opt(P.pt, PT, "sh"), v, mean: HV, s: mstat(v).s, HV, err: (HV - pt.HV) / pt.HV * 100, R, u: `HV${Fk}`, d, h };
  }
  // траверс: бодит профайл + диагоналийн уншилтын алдаа ±0.4 мкм, хөршийн (≤ 2.5d) хатуурсан бүс, ирмэгийн нөлөө
  function travRun(r) {
    const c = CS[opt(P.cs, CS, "carb")], lk = opt(P.ld, LD, "hv1"), Fk = LD[lk][1], dx = num(P.dx, 0.03, 0.25, 0.1), x1 = num(P.x1, 0.02, 0.3, 0.05), nl = PAT[opt(P.pat, PAT, "l1")][1], pts = [];
    let maxD = 0;
    for (let i = 0, x = x1; x <= c.xm + 1e-9 && i < 70; i++, x = x1 + i * dx) {
      const hv = c.hv(x), d = Math.sqrt(1.8544 * Fk / hv); maxD = Math.max(maxD, d);
      const edge = x < 2.5 * d, near = nl * dx < 2.5 * d, dm = d * (1 + r.g() * 0.006) + r.g() * 0.0004; let hm = 1.8544 * Fk / (dm * dm);
      if (edge) hm *= 0.93; if (near && i >= nl) hm *= 1.06; pts.push([+x.toFixed(3), +hm.toFixed(1), edge || (near && i >= nl) ? 1 : 0, i % nl]);
    }
    const ok = pts.filter((p) => !p[2]), cross = (arr) => { for (let i = 1; i < arr.length; i++) if (arr[i - 1][1] >= c.lim && arr[i][1] < c.lim) return lerp(arr[i - 1][0], arr[i][0], (arr[i - 1][1] - c.lim) / (arr[i - 1][1] - arr[i][1])); return NaN; };
    let tru = NaN; for (let x = 0.005; x <= c.xm; x += 0.001) if (c.hv(x) < c.lim) { tru = x; break; }
    const D = Number.isFinite(cross(ok)) ? cross(ok) : cross(pts), R = [[`Ачаа: ${c.std}-д ${LD[c.ld][0].split(" ")[0]}`, lk === c.ld, "ачаа"], [`Нэг шугам дээрх зай ${nf(nl * dx, 2)} мм ≥ 2.5d (цөмд) = ${nf(2.5 * maxD, 3)} мм`, nl * dx >= 2.5 * maxD, "зай < 2.5d"], [`Эхний ул мөр ${nf(x1, 2)} мм ≥ 2.5d`, pts.length > 0 && !pts[0][2], "ирмэг"], [`Гүний алхам ${nf(dx, 2)} ≤ ${c.st} мм`, dx <= c.st + 1e-9, "алхам"]];
    return { c, k: opt(P.cs, CS, "carb"), lk, dx, x1, nl, pts, D, tru, R, ok: R.every((q) => q[1]) && Number.isFinite(D), inSp: D >= c.sp[0] && D <= c.sp[1] };
  }
  const km = () => KM[opt(P.km, KM, "si")], hkAt = (k, th) => k.hk * (1 - k.a * Math.cos(k.s * th * D2R));
  function knoopOne(th, r) { const k = km(), hk = hkAt(k, th), L = Math.sqrt(14.229 * 0.1 / hk), Lm = L + r.g() * 0.0005, v = 14.229 * 0.1 / (Lm * Lm); return [th, +v.toFixed(0), +(Lm * 1000).toFixed(1)]; }
  function kfit() {
    if (ks.length < 6) return null; const s = km().s, n = ks.length; let a0 = 0, a = 0, b = 0; for (const [th, v] of ks) { a0 += v / n; a += 2 / n * v * Math.cos(s * th * D2R); b += 2 / n * v * Math.sin(s * th * D2R); }
    const A = Math.hypot(a, b); return { a0, A, ph: Math.atan2(b, a) / s / D2R, rat: (a0 + A) / Math.max(1, a0 - A) };
  }
  function drawPuck() {
    const k = `${sec}|${opt(P.cs, CS, "carb")}|${opt(P.km, KM, "si")}|${tv ? tv.pts.length : 0}|${ks.length}|${kOne ? kOne[0] : ""}`; if (k === pk) return; pk = k; const c = pcx;
    if (sec === "knoop") { c.fillStyle = opt(P.km, KM, "si") === "ti" ? "#a8a29e" : "#94a3b8"; c.fillRect(0, 0, 256, 256); c.strokeStyle = "rgba(255,255,255,0.25)"; c.beginPath(); c.moveTo(128, 10); c.lineTo(128, 40); c.stroke(); txt(c, "θ = 0", 140, 24, { f: F(16, 800), c: "#0f172a" });
      const arr = ks.length ? ks : kOne ? [kOne] : []; arr.forEach((q, i) => { const a = q[0] * D2R, cx = 60 + (i % 4) * 46, cy = 80 + Math.floor(i / 4) * 52, L = q[2] * 0.7; c.save(); c.translate(cx, cy); c.rotate(a); c.fillStyle = "#0f172a"; c.beginPath(); c.moveTo(-L / 2, 0); c.lineTo(0, -L / 14); c.lineTo(L / 2, 0); c.lineTo(0, L / 14); c.closePath(); c.fill(); c.restore(); }); }
    else { const cs = CS[opt(P.cs, CS, "carb")]; for (let x = 0; x < 256; x++) { const v = cs.hv(x / 256 * cs.xm * 1.1), g = clamp(Math.round(200 - (v - 200) / 700 * 120), 60, 230); c.fillStyle = `rgb(${g},${g - 6},${g - 14})`; c.fillRect(x, 0, 1, 256); }
      c.fillStyle = "#e2e8f0"; c.fillRect(0, 0, 3, 256); txt(c, "← гадарга", 8, 20, { f: F(16, 800), c: "#0f172a" });
      if (tv) for (const p of tv.pts) { const x = p[0] / (cs.xm * 1.1) * 256, y = 128 + (p[3] - (tv.nl - 1) / 2) * 30, s = 2 + Math.sqrt(1.8544 * LD[tv.lk][1] / p[1]) * 40; c.fillStyle = p[2] ? "#dc2626" : "#0f172a"; c.beginPath(); c.moveTo(x, y - s); c.lineTo(x + s, y); c.lineTo(x, y + s); c.lineTo(x - s, y); c.fill(); } }
    ptex.needsUpdate = true;
  }
  function placeProbe() {
    const pt = opt(P.pt, PT, "sh"), dir = me() === "leeb" ? opt(P.dir, DIR, "dn") : "dn", q = TOP[pt][dir === "dn" ? 0 : dir === "hz" ? 1 : 2];
    for (const k in shp) shp[k].visible = k === pt; teeth.visible = pt === "gr";
    if (dir === "dn") { prb.position.set(q[0], q[1] + 0.01, q[2]); prb.rotation.set(0, 0, 0); }
    else if (dir === "hz") { prb.position.set(q[0], q[1], q[2] + 0.01); prb.rotation.set(Math.PI / 2, 0, 0); }
    else { prb.position.set(q[0], q[1] - 0.01, q[2]); prb.rotation.set(0, 0, Math.PI); }
  }
  function show() {
    sec = opt(P.sec, { port: 1, trav: 1, knoop: 1 }, "port"); X.look(sec === "port" ? [-4.0, 1.6, 0] : [1.4, 2.4, 0]);
    X.act("run", { disabled: anim >= 0, n: sec === "port" ? "5 хэмжилт хийх" : sec === "trav" ? "Траверс хийх (автомат ширээ)" : "Кнуп ул мөр (θ)" });
    X.act("aux", { disabled: anim >= 0 || sec === "port", n: sec === "knoop" ? "θ = 0…165° эргүүлэх (12 ул мөр)" : sec === "trav" ? "Ачаа бүрээр харьцуулах" : "—" });
    placeProbe(); drawPuck();
  }
  function setChart() {
    X.bars(null);
    if (sec === "port") { X.chartCfg({ x: "Хэмжилт", y: "Алдаа (лавлах HV10-оос), %", type: "line", series: [{ n: "алдаа" }], xr: null, yr: [-60, 60], lines: [{ y: 5, n: "+5 %", c: "#16a34a" }, { y: -5, n: "−5 %", c: "#16a34a" }] });
      X.bars(ms.slice(-10).map((q) => [`${q.m === "leeb" ? "L" : "U"}-${q.pt}`, +q.err.toFixed(1), q.R.every((z) => z[1]) ? "#16a34a" : "#dc2626"])); }
    else if (sec === "trav") { const c = CS[opt(P.cs, CS, "carb")];
      X.chartCfg({ x: "Гадаргуугаас зай, мм", y: "Хатуулаг, HV", type: "both", series: [{ n: "Хүчинтэй ул мөр", c: "#2563eb" }, { n: "Хүчингүй (ирмэг / хөрш)", c: "#dc2626" }], xr: [0, c.xm], yr: [150, 950], lines: [{ y: c.lim, n: c.lt, c: "#f59e0b" }, { x: c.sp[0], n: "хүлцэл", c: "#16a34a" }, { x: c.sp[1], n: "", c: "#16a34a" }] });
      X.plotSet(0, tv ? tv.pts.filter((p) => !p[2]).map((p) => [p[0], p[1]]) : []); X.plotSet(1, tv ? tv.pts.filter((p) => p[2]).map((p) => [p[0], p[1]]) : []); }
    else { const k = km(), f = kfit(), fl = []; if (f) for (let th = 0; th <= 180; th += 5) fl.push([th, +(f.a0 + f.A * Math.cos((th - f.ph) * k.s * D2R)).toFixed(0)]);
      X.chartCfg({ x: "Индентерийн чиглэл θ, °", y: "HK0.1", type: "both", series: [{ n: "Хэмжсэн", c: "#2563eb" }, { n: `Фурье cos(${k.s}θ) тохируулга`, c: "#dc2626" }], xr: [0, 180], yr: [Math.floor(k.hk * (1 - k.a * 1.6) / 50) * 50, Math.ceil(k.hk * (1 + k.a * 1.6) / 50) * 50] });
      X.plotSet(0, ks.length ? ks.map((q) => [q[0], q[1]]) : kOne ? [[kOne[0], kOne[1]]] : []); X.plotSet(1, fl); }
  }
  function drawScr() {
    dirty = false; const q = ms[ms.length - 1];
    pnl.scr.set((c, W, H) => {
      if (sec === "port") { if (!q) { board(c, W, H, "ПОРТАТИВ ХАТУУЛАГ", [["Эд анги", part().n], ["Арга", ME[me()][0]], ["Хэмжилт", "хийгээгүй"]], { x1: W * 0.3 }); return; }
        board(c, W, H, `${ME[q.m][0].split(" (")[0]} · ${PT[q.pt].n.split(",")[0]}`, [["Уншилт (5)", q.v.join(" · ")], ["Дундаж ± s", `${nf(q.mean, 0)} ± ${nf(q.s, 1)} ${q.u}`], ["HV (хувиргасан / лавлах)", `${nf(q.HV, 0)} / ${PT[q.pt].HV}`, Math.abs(q.err) <= 5 ? "#86efac" : "#fca5a5"], ["Алдаа", `${nf(q.err, 1)} %`]], { x1: W * 0.36, lh: 44, fs: 20 });
        q.R.forEach((z, i) => txt(c, `${z[1] ? "✓" : "✗"} ${z[0]}`, 22, 268 + i * 34, { f: F(18, 700), c: z[1] ? "#86efac" : "#fca5a5", mw: W - 40 })); }
      else if (sec === "trav") { const c0 = CS[opt(P.cs, CS, "carb")], t = tv;
        board(c, W, H, `${c0.n} · ${c0.std}`, [["Шалгуур", c0.lt], ["Ачаа / алхам / шугам", t ? `${LD[t.lk][0].split(" ")[0]} / ${nf(t.dx, 2)} мм / ${t.nl}` : "—"], ["Гүн (интерполяц)", t ? `${nf(t.D, 3)} мм` : "траверс хийгээгүй", t && t.inSp ? "#86efac" : "#fde68a"], ["Бодит (загвар) / хүлцэл", `${nf(t ? t.tru : NaN, 3)} мм / ${c0.sp[0]}–${c0.sp[1]} мм`], ["Хүчингүй ул мөр", t ? `${t.pts.filter((p) => p[2]).length} / ${t.pts.length}` : "—"]], { x1: W * 0.4, lh: 44, fs: 20 });
        if (t) t.R.forEach((z, i) => txt(c, `${z[1] ? "✓" : "✗"} ${z[0]}`, 22, 316 + i * 36, { f: F(18, 700), c: z[1] ? "#86efac" : "#fca5a5", mw: W - 40 })); }
      else { const k = km(), f = kfit(), cx = W * 0.78, cy = H * 0.55, R0 = H * 0.36, sc = (v) => R0 * clamp((v - k.hk * (1 - 2 * k.a)) / (k.hk * 4 * k.a), 0.08, 1);
        c.strokeStyle = "#334155"; c.lineWidth = 1; for (const rr of [0.33, 0.66, 1]) { c.beginPath(); c.arc(cx, cy, R0 * rr, 0, TAU); c.stroke(); }
        const arr = ks.length ? ks : kOne ? [kOne] : []; c.fillStyle = "#60a5fa"; for (const [th, v] of arr) for (const s of [0, 180]) { const a = (th + s) * D2R, r0 = sc(v); c.beginPath(); c.arc(cx + Math.cos(a) * r0, cy - Math.sin(a) * r0, 6, 0, TAU); c.fill(); }
        if (f) { c.strokeStyle = "#f87171"; c.lineWidth = 3; c.beginPath(); for (let i = 0; i <= 72; i++) { const th = i * 5, v = f.a0 + f.A * Math.cos((th - f.ph) * k.s * D2R), a = th * D2R, r0 = sc(v); if (i) c.lineTo(cx + Math.cos(a) * r0, cy - Math.sin(a) * r0); else c.moveTo(cx + Math.cos(a) * r0, cy - Math.sin(a) * r0); } c.stroke(); }
        const L = kOne ? kOne[2] : Math.sqrt(14.229 * 0.1 / k.hk) * 1000, dV = Math.sqrt(1.8544 * 0.1 / k.hk) * 1000;
        board(c, W, H, `КНУП HK0.1 · ${k.n.split(",")[0]}`, [["Сүүлийн θ / HK", kOne ? `${kOne[0]}° / ${kOne[1]}` : "—"], ["Урт диагональ L / өргөн", `${nf(L, 1)} / ${nf(L / 7.11, 1)} мкм`], ["Гүн: Кнуп L/30.5 · Викерс d/7", `${nf(L / 30.5, 2)} · ${nf(dV / 7, 2)} мкм`], ["HK_max / HK_min", f ? `${nf(f.a0 + f.A, 0)} / ${nf(f.a0 - f.A, 0)}` : "θ-ээр эргүүлээгүй", "#fde68a"], ["Анизотропийн харьцаа", f ? nf(f.rat, 3) : "—", "#c4b5fd"], [`Хамгийн хатуу чиглэл`, f ? `θ ≈ ${nf(((f.ph % (360 / k.s)) + 360 / k.s) % (360 / k.s), 0)}° (+${360 / k.s}°·n)` : "—"]], { x1: W * 0.36, w: W * 0.6, lh: 52, fs: 19 }); }
    });
  }
  function recPort(q) {
    ms.push(q); if (ms.length > 30) ms.shift(); const ok = q.R.every((z) => z[1]);
    X.row([ME[q.m][0].split(" (")[0], PT[q.pt].n.split(",")[0], q.v.join(" "), `${nf(q.mean, 0)} ± ${nf(q.s, 1)} ${q.u}`, `${nf(q.HV, 0)} HV (лавлах ${PT[q.pt].HV}) · ${nf(q.err, 1)} %`, ok ? "хүчинтэй" : "ХҮЧИНГҮЙ: " + q.R.filter((z) => !z[1]).map((z) => z[0].split(" —")[0].split(" (")[0]).join("; ")]);
    X.step(0); if (ok && Math.abs(q.err) <= 5) X.step(1);
    const both = ms.filter((z) => z.pt === q.pt && z.R.every((w) => w[1])); if (both.some((z) => z.m === "leeb") && both.some((z) => z.m !== "leeb")) X.step(2);
    X.result(`<b>${ME[q.m][0]}, ${PT[q.pt].n}:</b> ${q.v.join(", ")} → ${nf(q.mean, 0)} ± ${nf(q.s, 1)} ${q.u} → <b>${nf(q.HV, 0)} HV</b> (лавлах ${PT[q.pt].HV} HV, алдаа ${nf(q.err, 1)} %). ${ok ? "Бүх нөхцөл хангагдсан." : `<b>Зөрчил:</b> ${q.R.filter((z) => !z[1]).map((z) => z[0]).join("; ")}.`} ` +
      `${q.m === "leeb" ? "Leeb нь буцах хурдны харьцаа HL = 1000·v_r/v_i — эд ангийн масс, хатуу байдал (чичиргээ) энергийг шингээж HL-г бууруулна; хувиргалт материалын бүлэг бүрт тусдаа." : "UCI нь резонансын давтамжийн шилжилт Δf ∝ E_r·√A — уян модуль өөр материалд тухайн материалын эталоноор тохируулна; ул мөр жижиг тул нимгэн, нарийн гадаргуунд тохиромжтой."}`);
    setChart(); dirty = true;
  }
  function recTrav() {
    const t = tv; X.row([`Траверс ${t.c.std}`, t.c.n.split(" — ")[0], `${LD[t.lk][0].split(" ")[0]}, Δx ${nf(t.dx, 2)} мм, ${t.nl} шугам`, `${t.c.n.split(" — ")[1]} = ${nf(t.D, 3)} мм`, `бодит ${nf(t.tru, 3)} · хүлцэл ${t.c.sp[0]}–${t.c.sp[1]}`, t.ok ? (t.inSp ? "хүчинтэй, тэнцсэн" : "хүчинтэй, хүлцлээс гадуур") : "ХҮЧИНГҮЙ: " + t.R.filter((z) => !z[1]).map((z) => z[2]).join(", ")]);
    X.step(3); if (t.ok) X.step(4);
    X.result(`<b>${t.c.n} (${t.c.std}):</b> ${t.pts.length} ул мөр, шалгуур ${t.c.lt} → хоёр хөрш цэгийн шугаман интерполяцаар <b>${nf(t.D, 3)} мм</b> (загварын бодит ${nf(t.tru, 3)} мм). ${t.inSp ? "Зургийн хүлцэлд багтсан." : `Хүлцэл ${t.c.sp[0]}–${t.c.sp[1]} мм.`} ` +
      `${t.R.every((z) => z[1]) ? "" : `<b>Зөрчил:</b> ${t.R.filter((z) => !z[1]).map((z) => z[0]).join("; ")}. Хөрш ул мөрийн хатуурсан бүс уншилтыг өсгөж, ирмэг бууруулна — шатлалтай байрлалаар нарийн алхмыг хадгалж болно. `}Бага ачаа гүнээр нарийн боловч диагоналийн уншилтын алдаа (±0.4 мкм) харьцангуй их.`);
    setChart(); dirty = true;
  }

  let ldK = "";
  const I = {
    title: "Хатуулгийн хэмжилт (портатив ба бичил): Leeb (ASTM A956), UCI (ASTM A1038), хатуурсан давхаргын траверс (ISO 2639, ISO 18203, DIN 50190-3), Кнупын анизотропи",
    goal: "Лабораторид багтахгүй <b>том эд ангид</b> Leeb ба UCI аргаар хатуулгийг хэмжиж, масс, зузаан, муруйлт, барзгаржилт, чиглэл, уян модулийн нөлөөг <b>хүчинтэй байх дүрмээр</b> шалгах; цементжүүлсэн, индукцээр хатууруулсан, азотжуулсан давхаргын <b>бичил хатуулгийн траверсаар</b> CHD/SHD/NHD-г стандартын шалгуураар тодорхойлох; " +
      "кристалл ба бүтэцтэй материалд <b>Кнупын индентерийг эргүүлж</b> хатуулгийн анизотропийг хэмжих.",
    kit: ["Leeb D мэдрэгч (WC бөмбөлөг, 11 мЖ), тулгуур цагираг, холбох паст", "UCI мэдрэгч HV1/HV5 (Викерс алмаз, резонанс саваа)", "Эталон блок (ган 300/700 HV, Al 95 HV), HV10 лавлах купон", "Бичил хатуулаг хэмжигч HV0.1–HV1, HK0.1, автомат XY ширээ", "Огтлолын суулгалт, өнгөлгөө, 2 % нитал", "Si, MgO, сапфир кристалл, цувисан Ti хуудас"],
    theory: "<p><b>Leeb (ASTM A956, ISO 16859):</b> HL = 1000·v_r/v_i. HL-ээс HV/HB руу хувиргах нь материалын бүлэг бүрт тусдаа. D төхөөрөмжид: масс ≥ 5 кг (2–5 кг хатуу суурь, 0.05–2 кг холбох паст), зузаан ≥ 25 мм (холбосон бол ≥ 3 мм), хатуурсан давхарга ≥ 0.8 мм, Ra ≤ 2 мкм, гүдгэр радиус ≥ 30 мм, ≥ 5 цохилт, хоорондын зай ≥ 3 мм; дээш/хэвтээ цохилтод чиглэлийн засвар.</p>" +
      "<p><b>UCI (ASTM A1038):</b> Викерс алмазтай саваа резонансаар чичирч, ул мөрийн талбай өсөхөд давтамж шилжинэ: Δf ∝ E_r·√A; E_r = [(1−ν²)/E + (1−ν_d²)/E_d]⁻¹. Ганаар тохируулсан төхөөрөмжөөр өөр E-тэй материал хэмжвэл HV ∝ (E_r,ган/E_r)² дахин алдана. Ra ≤ 0.3·h (h = d/7).</p>" +
      "<p><b>Давхаргын гүн:</b> ISO 2639 — CHD: 550 HV1 хүртэлх зай; ISO 18203 — SHD: 0.8 × гадаргын хамгийн бага хатуулаг; DIN 50190-3 — NHD: цөм + 50 HV0.5. Хөрш ул мөрийн төв хоорондын зай ≥ 2.5d, шатлалтай (zig-zag) байрлалаар нарийн алхам авна; хязгаар хоёр цэгийн шугаман интерполяцаар.</p>" +
      "<p><b>Кнуп:</b> HK = 14.229·F/L² (F кгф, L мм), L/w = 7.11, гүн ≈ L/30.5 — Викерсээс гүехэн. Кристаллд HK(θ) нь гулсалтын системийн чиглэлээс хамаарна: куб (001)-д cos 4θ, суурь хавтгайд cos 6θ, цувисан хуудсанд cos 2θ.</p>",
    safety: "Leeb мэдрэгчийг цэнэглэсэн үед хүн рүү бүү чиглүүл; том эд ангийг кранаар байрлуулахдаа хаалт, тулгуурыг шалга, дор нь бүү зогс. Холбох пастыг цэвэрлэ. Бичил хатуулаг хэмжигчийн объективыг дээжинд бүү хүргэ; өнгөлгөө, сийлбэрийн бодистой бээлий, нүдний шилтэй ажилла.",
    steps: ["Том эд ангид Leeb эсвэл UCI-гаар 5 хэмжилт хийнэ", "Масс, зузаан, барзгаржилт, муруйлт, чиглэл, E-ийн нөхцөлийг хангаж ±5 %-д хүргэнэ", "Нэг эд ангид Leeb ба UCI-г хоёуланг нь хүчинтэй хэмжинэ", "Хатуурсан давхаргад бичил хатуулгийн траверс хийнэ", "Стандартын ачаа, зай, алхмыг хангаж CHD/SHD/NHD-г тодорхойлно", "Кнупын индентерийг θ-ээр эргүүлж анизотропийн харьцааг олно"],
    params: [
      { k: "sec", n: "Хэсэг", opts: [["port", "Портатив: Leeb / UCI (том эд анги)"], ["trav", "Давхаргын траверс (ISO 2639 / 18203)"], ["knoop", "Кнупын анизотропи"]], v: "port" },
      { k: "pt", n: "Эд анги", opts: Object.keys(PT).map((k) => [k, PT[k].n]), v: "sh" },
      { k: "me", n: "Арга", opts: Object.keys(ME).map((k) => [k, ME[k][0]]), v: "leeb" },
      { k: "grp", n: "Leeb хувиргах муруй", opts: Object.keys(GRP).map((k) => [k, GRP[k]]), v: "st" },
      { k: "dir", n: "Цохилтын чиглэл", opts: Object.keys(DIR).map((k) => [k, DIR[k][0]]), v: "dn" },
      { k: "dc", n: "Чиглэлийн засвар оруулсан", bool: true, v: false },
      { k: "cp", n: "Холбох паст + ≥ 5 кг суурь", bool: true, v: false },
      { k: "ra", n: "Гадаргын бэлтгэл", opts: Object.keys(RA).map((k) => [k, RA[k][0]]), v: "r16" },
      { k: "cal", n: "UCI-г тухайн материалын эталоноор тохируулсан", bool: true, v: false },
      { k: "cs", n: "Давхаргатай дээж", opts: Object.keys(CS).map((k) => [k, CS[k].n]), v: "carb" },
      { k: "ld", n: "Траверсын ачаа", opts: Object.keys(LD).map((k) => [k, LD[k][0]]), v: "hv1" },
      { k: "x1", n: "Эхний ул мөр (гадаргаас)", u: "мм", min: 0.02, max: 0.3, step: 0.01, v: 0.05 },
      { k: "dx", n: "Гүний алхам", u: "мм", min: 0.03, max: 0.25, step: 0.01, v: 0.1 },
      { k: "pat", n: "Ул мөрийн байрлал", opts: Object.keys(PAT).map((k) => [k, PAT[k][0]]), v: "l1" },
      { k: "km", n: "Кнупын дээж", opts: Object.keys(KM).map((k) => [k, KM[k].n]), v: "si" },
      { k: "th", n: "Индентерийн чиглэл θ", u: "°", min: 0, max: 180, step: 5, v: 0 },
    ],
    actions: [{ k: "run", n: "5 хэмжилт хийх", pri: true, icon: "play" }, { k: "aux", n: "—", icon: "list" }, { k: "new", n: "Шинэ цуврал (seed)", icon: "shuffle" }],
    chart: { x: "Хэмжилт", y: "Алдаа, %", type: "line", series: [{ n: "алдаа" }] },
    cols: ["Арга", "Эд анги / дээж", "Уншилт / нөхцөл", "Дундаж / гүн", "HV / харьцуулалт", "Дүгнэлт"],
    view: { pos: [-0.2, 6.6, 13.6], target: [-0.2, 2.2, 0] },
    reset() { seed = newSeed(); ms = []; tv = null; ks = []; kOne = null; anim = -1; pend = null; pk = ""; hhS = -1; show(); setChart(); X.result(null); dirty = true; },
    onParam(k) { if (["cs", "ld", "x1", "dx", "pat"].includes(k)) tv = null; if (k === "km") { ks = []; kOne = null; } show(); setChart(); dirty = true; },
    onAction(k) {
      if (k === "new") { seed = newSeed(); ms = []; tv = null; ks = []; kOne = null; setChart(); X.result(null); dirty = true; return; }
      if (anim >= 0) return; const r = rng(seed ^ (ms.length * 7919 + ks.length * 131 + 0x51));
      if (k === "run") { if (sec === "port") { pend = portRun(r); hhS = -1; } else if (sec === "trav") tv = travRun(r); else kOne = knoopOne(num(P.th, 0, 180, 0), r); anim = 0; show(); return; }
      if (k === "aux") {
        if (sec === "knoop") { ks = []; for (let th = 0; th < 180; th += 15) ks.push(knoopOne(th, r)); kOne = ks[ks.length - 1]; anim = 0; show(); return; }
        if (sec === "trav") { const l0 = P.ld; for (const lk of ["hv01", "hv05", "hv1"]) { P.ld = lk; const t = travRun(rng(seed ^ lk.length * 977)); X.row([`Ачааны харьцуулалт`, t.c.n.split(" — ")[0], `${LD[lk][0].split(" ")[0]}, Δx ${nf(t.dx, 2)} мм`, `${nf(t.D, 3)} мм`, `ул мөр d ≈ ${nf(Math.sqrt(1.8544 * LD[lk][1] / t.c.lim) * 1000, 1)} мкм`, t.ok ? "хүчинтэй" : "зөрчил: " + t.R.filter((z) => !z[1]).map((z) => z[2]).join(", ")]); } P.ld = l0;
          X.result("<b>Ачааны сонголт:</b> их ачаа — том ул мөр, уншилтын харьцангуй алдаа бага боловч 2.5d зайн шаардлагаар алхам томорно; бага ачаа — нимгэн давхаргад (NHD) тохиромжтой, сарнил их. Стандартын заасан ачааг хэрэглэнэ."); }
      }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (anim >= 0) { anim += dt;
        if (sec === "port") { const i = Math.min(4, Math.floor(anim / 0.5)), u = (anim % 0.5) / 0.5, hl = pend && pend.m === "leeb" ? pend.v[i] : 600;
          ball.visible = !!pend && pend.m === "leeb"; ball.position.y = u < 0.4 ? lerp(0.85, 0.03, u / 0.4) : lerp(0.03, 0.03 + 0.82 * clamp(hl / 1000, 0, 1) ** 2, Math.sin((u - 0.4) / 0.6 * Math.PI / 2));
          if (pend && i !== hhS) { hhS = i; hh.scr.set([pend.u, ...pend.v.slice(0, i + 1).map(String)]); }
          if (anim >= 2.5) { anim = -1; ball.position.y = 0.85; const q = pend; pend = null; if (q) { recPort(q); hh.scr.set([`${nf(q.mean, 0)} ${q.u}`, `${nf(q.HV, 0)} HV`, `s ${nf(q.s, 1)}`]); } show(); } }
        else { const y0 = 3.3, y1 = 2.05, a = anim % 0.6; ind.position.y = a < 0.25 ? lerp(y0, y1, a / 0.25) : lerp(y1, y0, (a - 0.25) / 0.35);
          const st = sec === "trav" ? "ТРАВЕРС" : "КНУП"; if (st !== lcdS) { lcdS = st; lcd.set([st, sec === "trav" ? LD[opt(P.ld, LD, "hv1")][0].split(" ")[0] : "HK0.1"]); }
          if (anim >= (sec === "knoop" && ks.length ? 3.0 : 2.4)) { anim = -1; ind.position.y = y0; lcdS = ""; if (sec === "trav" && tv) recTrav();
            else if (sec === "knoop" && kOne) { if (ks.length >= 12 && kOne === ks[ks.length - 1]) { const f = kfit(); X.row(["Кнуп θ-цуврал", km().n.split(",")[0], "θ = 0…165°, 12 ул мөр", `HK ${nf(f.a0 - f.A, 0)}–${nf(f.a0 + f.A, 0)}`, `харьцаа ${nf(f.rat, 3)}`, `cos ${km().s}θ тэгш хэм`]); X.step(5);
                X.result(`<b>Кнупын анизотропи (${km().n}):</b> HK0.1 = ${nf(f.a0, 0)} ± ${nf(f.A, 0)} (cos ${km().s}θ), HK_max/HK_min = <b>${nf(f.rat, 3)}</b>. Кнупын урт диагональ нэг чиглэлд сунасан тул гулсалтын системийн чиглэлд мэдрэмтгий; Викерсийн хоёр диагональ дунджилж анизотропийг нуудаг.`); }
              else { X.row(["Кнуп", km().n.split(",")[0], `θ = ${kOne[0]}°`, `L = ${kOne[2]} мкм`, `${kOne[1]} HK0.1`, `гүн ≈ ${nf(kOne[2] / 30.5, 2)} мкм`]); } }
            pk = ""; drawPuck(); setChart(); dirty = true; show(); } }
      }
      const s2 = `${sec}|${anim >= 0}`; if (s2 !== lastS) { lastS = s2; dirty = true; }
      if (dirty && g8(dt)) drawScr();
    },
    read() {
      if (sec === "port") { const q = ms[ms.length - 1]; return q ? [["Дундаж", `${nf(q.mean, 0)} ${q.u}`], ["HV", nf(q.HV, 0)], ["Алдаа", nf(q.err, 1), "%"]] : [["Хэмжилт", 0]]; }
      if (sec === "trav") return [["Гүн", tv ? nf(tv.D, 3) : "—", "мм"], ["Ул мөр", tv ? tv.pts.length : 0]];
      const f = kfit(); return [["HK0.1", kOne ? kOne[1] : "—"], ["Харьцаа", f ? nf(f.rat, 3) : "—"]];
    },
    busy: () => anim >= 0,
    snap: () => ({ seed, ms: ms.map((q) => [q.m, q.pt, q.v, Math.round(q.HV), +q.err.toFixed(1), q.R.every((z) => z[1]) ? 1 : 0]), tv: !!tv, ks: ks.length >= 12 }),
    load(s) {
      if (!s || typeof s !== "object") return; const lk = JSON.stringify(s); if (lk === ldK) return; ldK = lk; seed = (+s.seed >>> 0) || seed; anim = -1; pend = null; ball.position.y = 0.85; ind.position.y = 3.3;
      ms = Array.isArray(s.ms) ? s.ms.slice(-30).filter((q) => Array.isArray(q) && has(ME, q[0]) && has(PT, q[1]) && Array.isArray(q[2])).map((q) => { const v = q[2].slice(0, 5).map((z) => num(z, 0, 2000, 0)), st = mstat(v);
        return { m: q[0], pt: q[1], v, mean: st.m, s: st.s, HV: num(q[3], 0, 3000, 0), err: num(q[4], -500, 500, 0), R: [["хамтрагчийн хэмжилт", !!q[5]]], u: q[0] === "leeb" ? "HL" : `HV${ME[q[0]][1]}` }; }) : [];
      tv = s.tv ? travRun(rng(seed ^ 0x51)) : null; ks = []; kOne = null; if (s.ks) { const r = rng(seed ^ 0x52); for (let th = 0; th < 180; th += 15) ks.push(knoopOne(th, r)); kOne = ks[ks.length - 1]; }
      pk = ""; show(); setChart(); dirty = true;
    },
    dispose() {},
  };
  return I;
};
/* ======================= impact — багажжуулсан Шарпи (ISO 14556), DWTT (API 5L3), Пеллинийн NDT (ASTM E208) ба RT_NDT (ASME NB-2331) ======================= */
M.impact = (X) => {
  const P = X.p, MX = -4.6, AX = 4.6, LV = 3.4;
  // sy — σ_y (20 °C), МПа; t — зузаан, мм; T0/C — Шарпигийн тогтворгүй хугарлын шилжилт (F–s загварт); US — дээд тавцан, Ж; d50/dw — DWTT-ийн SA муруй; ndt — Пеллинийн бодит NDT; cv0/cC/cU — NB-2331-ийн Шарпи (сургалтын утга)
  const MAT = {
    s355: { n: "S355J2 хавтан, t = 20 мм", sy: 375, t: 20, T0: -35, C: 14, US: 190, d50: -15, dw: 8, ndt: -25, cv0: -35, cC: 18, cU: 190, hi: false },
    snl: { n: "S355NL нормалчилсан, t = 20 мм", sy: 380, t: 20, T0: -65, C: 13, US: 220, d50: -38, dw: 7, ndt: -50, cv0: -65, cC: 16, cU: 220, hi: true },
    x70: { n: "API 5L X70M PSL2 хоолой, t = 19 мм", sy: 520, t: 19, T0: -80, C: 14, US: 280, d50: -30, dw: 7, ndt: -45, cv0: -80, cC: 15, cU: 280, hi: true },
    a508: { n: "SA-508 Gr.3 Cl.1, гагнуурын HAZ, t = 25 мм", sy: 450, t: 25, T0: -20, C: 16, US: 150, d50: -2, dw: 9, ndt: -25, cv0: 20, cC: 15, cU: 150, hi: false },
  };
  const PSP = { p1: { n: "P-1: 25×90×360 мм, тулгуур 305 мм", t: 25, stop: 7.6, E: 800 }, p2: { n: "P-2: 19×51×127 мм, тулгуур 102 мм", t: 19, stop: 1.5, E: 340 }, p3: { n: "P-3: 16×51×127 мм, тулгуур 102 мм", t: 16, stop: 1.9, E: 340 } };
  const NT = { pn: "Дарсан ховил (PN, 5.1 мм)", cn: "Шеврон ховил (CN)" };
  const sig = (z) => 1 / (1 + Math.exp(-z)), mat = () => MAT[opt(P.mat, MAT, "s355")], mk = () => opt(P.mat, MAT, "s355");
  // ISO 14556: F–s муруй (цохигчийн хүч ба шилжилт), 0.05 мм алхам
  function ich(m, T, r, cal) {
    const sy = m.sy * (1 + 0.0025 * (20 - T)), Fgy = sy * 64 / 2.99 / 1000 * (1 + r.g() * 0.015), k = 28, sgy = Fgy / k, Fm = Fgy * (1.3 + r.g() * 0.01), sm = 1.9 + r.g() * 0.08;
    const Wm0 = 0.5 * Fgy * sgy + (Fgy + 2 * Fm) / 3 * (sm - sgy), se = Math.min(36, sm + Math.max(1, (m.US - Wm0) / (Fm * 0.625))), siu = 0.15 + 1.15 * se * sig(1.2 * (T - m.T0) / m.C) * (1 + r.g() * 0.05);
    const Fa0 = sig((T - m.T0 - 15) / 8), gain = cal ? 1 : 1.08, pts = []; let Fiu = NaN, Fa = NaN, Wt = 0, Wm = 0, Fmax = 0, smx = 0, prev = 0, drop = false;
    const Fd = (s) => s <= sgy ? k * s : s <= sm ? Fgy + (Fm - Fgy) * (1 - (1 - (s - sgy) / (sm - sgy)) ** 2) : Fm * Math.pow(Math.max(0, 1 - (s - sm) / (se - sm)), 0.6);
    for (let s = 0; s <= 36.0001; s += 0.05) {
      let F; if (!drop && s >= siu && siu < se) { drop = true; Fiu = Fd(siu); Fa = Fiu * Fa0; }
      if (drop) { const L = Math.max(0.5, (se - siu) * (0.25 + 0.75 * Fa0)), v = (s - siu) / L; F = s - siu < 0.15 ? lerp(Fiu, Fa, (s - siu) / 0.15) : Fa * Math.pow(Math.max(0, 1 - v), 1.2); } else F = Fd(s);
      if (s < sgy * 1.4) F *= 1 + 0.22 * Math.sin(TAU * s / 0.22) * Math.exp(-s / 0.25);
      F = Math.max(0, F + r.g() * 0.06); if (s > 0) Wt += 0.5 * (F + prev) * 0.05; if (F > Fmax) { Fmax = F; smx = s; Wm = Wt; } prev = F;
      if (pts.length < 400 && (s < 6 || Math.round(s * 20) % 3 === 0)) pts.push([+s.toFixed(2), +(F * gain).toFixed(3)]); if (s > siu + 1 && F < 0.05 || s > se + 0.5) break;
    }
    const KV = Wt * (1 + r.g() * 0.008), Wti = Wt * gain, Wmi = Wm * gain, d = Math.abs(Wti - KV) / KV * 100;
    const typ = !drop ? "F" : siu <= sgy ? "A" : siu <= smx + 0.06 ? (Fa < 0.1 * Fmax ? "B" : "C") : Fa < 0.1 * Fmax ? "D" : "E";
    const TFa = m.T0 + 15 + 8 * Math.log(clamp(4 / Fm, 0.01, 0.99) / (1 - clamp(4 / Fm, 0.01, 0.99)));
    const fg = typ === "A" ? NaN : Fgy * gain; return { T, pts, Fgy: fg, Fm: Fmax * gain, sm: smx, Fiu: Fiu * gain, Fa: Fa * gain, Wm: Wmi, Wt: Wti, Wp: Wti - Wmi, KV, d, ok: d <= 5, typ, syd: 2.99 * fg * 1000 * 10 / (10 * 64), TFa };
  }
  // API 5L3: SA % — гадаргуугаас (ховилоос t, алхнаас t-г хасна); дарсан ховилтой өндөр бат бөхтэй ганд хэвийн бус (урвуу) хугарал
  function dwtt(m, T, r) {
    const nt = opt(P.nt, NT, "pn"), sa = clamp(100 * sig((T - m.d50) / m.dw) + r.g() * 3, 0, 100), ab = nt === "pn" && m.hi && T > m.d50 - 8 && r() < 0.4, lig = (76.2 - 5.1) * m.t, net = (76.2 - 5.1 - 2 * m.t) * m.t;
    return { T, sa: +sa.toFixed(0), ab, E: lig * (0.5 + 5.4 * sa / 100) / 1000, net, lig, nt };
  }
  // ASTM E208: break / no-break; энерги ба зузаан шаардлага
  function pell(m, T, r) {
    const sp = PSP[opt(P.ps, PSP, "p2")], En = num(P.En, 200, 1700, 400), Ereq = sp.E * (m.sy <= 410 ? 1 : m.sy <= 550 ? 1.2 : 1.4), why = [];
    if (sp.t > m.t) why.push(`хавтан ${m.t} мм < дээжийн ${sp.t} мм`); if (En < Ereq) why.push(`энерги ${En} Ж < ${nf(Ereq, 0)} Ж — тулгуурт хүрээгүй`);
    const br = r() < 1 / (1 + Math.exp((T - m.ndt) / 1.2)); return { T, br, nt: why.length > 0, why, sp, En, Ereq };
  }
  const cvn = (m, T, r) => { const v = 5 + (m.cU - 5) / 2 * (1 + Math.tanh((T - m.cv0) / m.cC)) + r.g() * 4; return [Math.max(3, v), Math.max(0.05, 2.0 * (1 - Math.exp(-v / 110)) + r.g() * 0.04)]; };

  /* ---- 3D: багажжуулсан дүүжин + DAQ, унах ачааны цамхаг (DWTT / Пеллини), хөргөх ванн, хугарлын гадаргуу ---- */
  X.add(X.rbox(3.0, 0.6, 2.0, 0.1, "#334155", { r: 0.45 }), MX, 0, 0); for (const s of [-1, 1]) X.add(X.rbox(0.4, AX - 0.3, 0.5, 0.06, "#475569", { r: 0.45 }), MX + s * 0.9, 0.6, -0.55);
  X.add(X.rbox(2.3, 0.4, 0.6, 0.06, "#475569", { r: 0.45 }), MX, AX - 0.1, -0.55); const hub = X.add(X.cyl(0.22, 0.22, 0.9, "#1f2937", { m: 0.5 }), MX, AX, -0.9); hub.rotation.x = Math.PI / 2;
  const pend = new T.Group(); X.add(pend, MX, AX, 0); const arm = X.box(0.12, LV, 0.12, X.mat("#94a3b8", { m: 0.8, r: 0.3 })); arm.position.y = -LV; pend.add(arm);
  const ham = X.rbox(0.8, 0.6, 0.45, 0.06, "#dc2626", { r: 0.4, m: 0.3 }); ham.position.set(0, -LV - 0.3, 0); pend.add(ham); const sg = X.box(0.14, 0.1, 0.3, "#facc15"); sg.position.set(0, -LV - 0.38, 0.1); pend.add(sg);
  X.tag(ham, "Дүүжин 300 Ж, цохигч (2 мм радиус) дээр тензометрийн гүүр — хүчний сигнал ≥ 100 кГц"); X.tag(sg, "Тензометртэй цохигч (статик тохируулга ISO 14556 Annex)");
  X.add(X.box(0.16, 0.5, 0.5, "#64748b"), MX - 0.3, 0.6, 0); X.add(X.box(0.16, 0.5, 0.5, "#64748b"), MX + 0.3, 0.6, 0); const cvs = X.add(X.box(0.55, 0.1, 0.1, "#9ca3af"), MX, 1.1, 0); X.tag(cvs, "Шарпи V дээж 10×10×55 мм, тулгуур 40 мм");
  const daq = X.device({ w: 1.3, h: 0.9, d: 0.8, color: "#e2e8f0", label: "DAQ 1 МГц", screen: { w: 1.05, h: 0.45, y: 0.6, px: 320, bg: "#04130b", fg: "#4ade80" } }); X.add(daq.g, MX + 2.3, 0, 1.2, -0.3); X.tag(daq.g.children[0], "Өгөгдөл цуглуулагч: хүч F(t), хурд v₀ = 5.2 м/с → шилжилт s(t)");
  const DX = 0.6; X.add(X.rbox(2.6, 0.5, 1.6, 0.08, "#1e3a8a", { r: 0.45 }), DX, 0, 0); for (const s of [-1, 1]) X.add(X.cyl(0.1, 0.1, 5.4, "#cbd5e1", { m: 0.8 }), DX + s * 1.0, 0.5, -0.2);
  X.add(X.box(2.4, 0.3, 0.5, "#334155"), DX, 5.8, -0.2); const wt = X.add(X.rbox(1.4, 0.7, 0.8, 0.06, "#b91c1c", { m: 0.4 }), DX, 4.6, -0.2); X.tag(wt, "Унах ачаа: DWTT 40 кЖ хүртэл; Пеллини (ASTM E208) 340–1650 Ж, тулгуур-хязгаарлагч");
  const anv = [-1, 1].map((s) => X.add(X.box(0.25, 0.45, 0.6, "#64748b"), DX + s * 0.9, 0.5, -0.2));
  const sM = own(X, "#9ca3af", { m: 0.8, r: 0.4 }), dws = [X.add(X.box(1.25, 0.32, 0.2, sM), DX - 0.63, 0.95, -0.2), X.add(X.box(1.25, 0.32, 0.2, sM), DX + 0.63, 0.95, -0.2)]; X.tag(dws[0], "DWTT дээж 76×305 мм × бүтэн хана (t), ховил доор");
  const pel = X.add(X.box(1.3, 0.2, 0.55, sM), DX, 0.95, -0.2), bead = X.add(X.box(0.65, 0.05, 0.12, "#57534e"), DX, 0.9, -0.2); X.tag(pel, "Пеллинийн дээж, доод талдаа хэврэг гагнуурын хурц (ховилтой)");
  const BXX = 3.6; X.add(X.rbox(1.8, 1.0, 1.4, 0.1, "#e2e8f0", { r: 0.5 }), BXX, 0, 0.6); const liqM = own(X, "#bae6fd", { op: 0.7, e: "#0ea5e9", ei: 0.1 }); X.add(X.box(1.5, 0.08, 1.1, liqM), BXX, 0.92, 0.6);
  const bscr = X.screen(0.8, 0.3, { px: 256, bg: "#0b1220", fg: "#93c5fd" }); bscr.mesh.position.set(BXX, 0.55, 1.31); X.g.add(bscr.mesh); X.tag(X.g.children[X.g.children.length - 1], "Хөргөх ванн (этанол + хуурай мөс / LN₂), ±1 °C");
  const [fcv, fcx] = canvas(512, 160), ftex = ctex(fcv), fface = X.add(new T.Mesh(new T.PlaneGeometry(2.4, 0.75), new T.MeshBasicMaterial({ map: ftex, toneMapped: false })), 5.6, 1.6, 0.3); fface.rotation.y = -0.4; X.tag(fface, "Хугарлын гадаргуу (томруулсан)");
  X.add(X.box(0.1, 1.25, 0.1, "#475569"), 5.6, 0, 0.3);
  const pnl = panel(X, 4.8, 2.6, -1.4, 0, -2.7, { y0: 3.2, tag: "Цохилтын сорилтын дэлгэц" });

  let seed = 1, sec = "ich", anim = -1, cur = null, prev = null, ichs = [], dws2 = [], pls = [], nb = null, dirty = true, lastS = "", hs = NaN;
  const g8 = gate(8);
  const ndtOf = () => { const m = mk(), L = pls.filter((p) => p.m === m && !p.nt); for (const b of L.filter((p) => p.br).map((p) => p.T).sort((a, b) => b - a)) { const up = L.filter((p) => Math.abs(p.T - (b + 5)) < 0.5); if (up.length >= 2 && up.every((p) => !p.br) && !L.some((p) => p.br && p.T > b)) return b; } return NaN; };
  function t85() { const m = mk(), by = {}; dws2.filter((q) => q.m === m && !q.ab).forEach((q) => { (by[q.T] = by[q.T] || []).push(q.sa); }); const A = Object.keys(by).map((k) => [+k, by[k].reduce((a, b) => a + b, 0) / by[k].length]).sort((a, b) => a[0] - b[0]);
    for (let i = 1; i < A.length; i++) if (A[i - 1][1] < 85 && A[i][1] >= 85) return { T: lerp(A[i - 1][0], A[i][0], (85 - A[i - 1][1]) / (A[i][1] - A[i - 1][1])), A }; return { T: NaN, A }; }
  function drawFace(q) {
    const c = fcx, W = 512, H = 160; c.fillStyle = "#0f172a"; c.fillRect(0, 0, W, H);
    if (sec === "dwtt" && q) { const x0 = 20, x1 = W - 20, y0 = 30, y1 = 130, ex = (x1 - x0) * mat().t / (76.2 - 5.1);
      c.fillStyle = "#9ca3af"; c.fillRect(x0, y0, x1 - x0, y1 - y0); const br = 1 - q.sa / 100, bw = (x1 - x0 - 2 * ex) * br; c.fillStyle = "#e5e7eb"; c.fillRect(x0 + ex + (x1 - x0 - 2 * ex - bw) / 2, y0 + 12, bw, y1 - y0 - 24);
      if (q.ab) { c.fillStyle = "#f8fafc"; c.fillRect(x1 - ex * 1.4, y0 + 8, ex * 1.2, y1 - y0 - 16); }
      c.fillStyle = "rgba(220,38,38,0.35)"; c.fillRect(x0, y0, ex, y1 - y0); c.fillRect(x1 - ex, y0, ex, y1 - y0);
      txt(c, "ховил → t хасна", x0 + 2, 16, { f: F(16, 800), c: "#fca5a5" }); txt(c, "t хасна ← алх", x1 - 2, 16, { f: F(16, 800), c: "#fca5a5", a: "right" }); txt(c, `SA ${q.sa} %${q.ab ? " · хэвийн бус" : ""}`, W / 2, 148, { f: F(18, 800), c: "#fde68a", a: "center" }); }
    else if (sec === "pell" && q) { c.fillStyle = "#9ca3af"; c.fillRect(20, 40, W - 40, 80); c.fillStyle = "#57534e"; c.fillRect(W / 2 - 60, 40, 120, 80); c.strokeStyle = "#0f172a"; c.lineWidth = 4; c.beginPath(); c.moveTo(W / 2, 40);
      if (q.br) { c.lineTo(W / 2 - 10, 80); c.lineTo(W / 2 + 6, 120); } else c.lineTo(W / 2 + 2, 62); c.stroke(); txt(c, q.nt ? "СОРИЛ БОЛООГҮЙ" : q.br ? "BREAK — ирмэг хүртэл" : "NO-BREAK — хурцанд зогссон", W / 2, 20, { f: F(18, 800), c: q.br ? "#fca5a5" : "#86efac", a: "center" }); }
    else { txt(c, "Хугарлын гадаргуу — сорил хийгээгүй", W / 2, H / 2, { f: F(18, 700), c: "#94a3b8", a: "center" }); }
    ftex.needsUpdate = true;
  }
  function setup() {
    const sp = PSP[opt(P.ps, PSP, "p2")]; dws.forEach((d) => { d.visible = sec === "dwtt"; d.rotation.z = 0; d.position.y = 0.95; }); dws[0].position.x = DX - 0.63; dws[1].position.x = DX + 0.63;
    pel.visible = bead.visible = sec === "pell"; pel.scale.set(sp.t === 25 ? 1.6 : 1, 1, 1); pel.rotation.z = 0; anv.forEach((a, i) => { a.position.x = DX + (i ? 1 : -1) * (sec === "pell" ? (sp.t === 25 ? 0.95 : 0.55) : 0.9); }); wt.position.y = 4.6; cvs.visible = true;
  }
  function show() {
    sec = opt(P.sec, { ich: 1, dwtt: 1, pell: 1 }, "ich"); X.look(sec === "ich" ? [-4.0, 2.2, 0] : [1.2, 2.0, 0]);
    X.act("run", { disabled: anim >= 0, n: sec === "ich" ? "Дүүжин суллах (F–s бүртгэх)" : sec === "dwtt" ? "2 DWTT дээж цохих" : "Ачаа унагах (E208)" });
    X.act("aux", { disabled: anim >= 0 || sec === "ich", n: sec === "dwtt" ? "T85 (хоёр T-ийн интерполяц)" : sec === "pell" ? "ASME NB-2331: RT_NDT" : "—" });
  }
  function setChart() {
    X.bars(null);
    if (sec === "ich") { X.chartCfg({ x: "Шилжилт s, мм", y: "Хүч F, кН", type: "line", series: [{ n: cur && cur.pts ? `${nf(cur.T, 0)} °C (${cur.typ})` : "одоогийн", c: "#dc2626" }, { n: prev ? `${nf(prev.T, 0)} °C (${prev.typ})` : "өмнөх", c: "#94a3b8" }], xr: [0, 36], yr: [0, 18], lines: cur && cur.pts ? (Number.isFinite(cur.Fgy) ? [{ y: +cur.Fgy.toFixed(2), n: "F_gy", c: "#2563eb" }] : []).concat([{ y: 4, n: "4 кН", c: "#f59e0b" }]) : [] });
      X.plotSet(0, cur && cur.pts ? cur.pts : []); X.plotSet(1, prev ? prev.pts : []); }
    else if (sec === "dwtt") { const tt = t85(), m = mk(), D = dws2.filter((q) => q.m === m);
      X.chartCfg({ x: "Туршилтын T, °C", y: "Зүсэлтийн талбай SA, %", type: "both", series: [{ n: "Хүчинтэй дээж", c: "#2563eb" }, { n: "Хэвийн бус хугарал", c: "#dc2626" }, { n: "T бүрийн дундаж", c: "#16a34a" }], xr: [-80, 20], yr: [0, 100], lines: [{ y: 85, n: "85 %", c: "#f59e0b" }, { x: num(P.Td, -50, 10, -10), n: "дизайны T", c: "#7c3aed" }].concat(Number.isFinite(tt.T) ? [{ x: +tt.T.toFixed(1), n: "T85", c: "#0f172a" }] : []) });
      X.plotSet(0, D.filter((q) => !q.ab).map((q) => [q.T, q.sa])); X.plotSet(1, D.filter((q) => q.ab).map((q) => [q.T, q.sa])); X.plotSet(2, tt.A.map((a) => [a[0], +a[1].toFixed(1)])); }
    else { const m = mk(), L = pls.filter((p) => p.m === m && !p.nt), ndt = ndtOf();
      X.chartCfg({ x: "Туршилтын T, °C", y: "Үр дүн (1 — break, 0 — no-break)", type: "scatter", series: [{ n: "Break", c: "#dc2626" }, { n: "No-break", c: "#16a34a" }, { n: "NB-2331 Шарпи (Ж/100)", c: "#2563eb" }], xr: [-80, 40], yr: [-0.2, 2.2], lines: Number.isFinite(ndt) ? [{ x: ndt, n: "NDT", c: "#0f172a" }].concat(nb ? [{ x: nb.rt, n: "RT_NDT", c: "#7c3aed" }] : []) : [] });
      X.plotSet(0, L.filter((p) => p.br).map((p) => [p.T, 1])); X.plotSet(1, L.filter((p) => !p.br).map((p) => [p.T, 0])); X.plotSet(2, nb ? nb.rows.map((q) => [q[0], +(Math.min(q[1], q[2], q[3]) / 100).toFixed(2)]) : []); }
  }
  function drawScr() {
    dirty = false;
    pnl.scr.set((c, W, H) => {
      if (sec === "ich") { const q = cur && cur.pts ? cur : null;
        if (!q) { board(c, W, H, "ISO 14556 · БАГАЖЖУУЛСАН ШАРПИ", [["Материал", mat().n], ["Туршилтын T", `${num(P.T, -120, 60, -20)} °C`], ["Сигнал", P.cal ? "статик тохируулгатай" : "тохируулаагүй"]], { x1: W * 0.32 }); return; }
        board(c, W, H, `ISO 14556 · ${mat().n.split(",")[0]} · ${nf(q.T, 0)} °C · төрөл ${q.typ}`, [["F_gy / σ_yd", `${nf(q.Fgy, 2)} кН / ${nf(q.syd, 0)} МПа`], ["F_m / s_m", `${nf(q.Fm, 2)} кН / ${nf(q.sm, 2)} мм`], ["F_iu / F_a", Number.isFinite(q.Fiu) ? `${nf(q.Fiu, 2)} / ${nf(q.Fa, 2)} кН` : "тогтворгүй хугарал үгүй"],
          ["W_m (эхлэл) / W_p (тархалт)", `${nf(q.Wm, 1)} / ${nf(q.Wp, 1)} Ж`, "#fde68a"], ["W_t / KV (дүүжингийн заалт)", `${nf(q.Wt, 1)} / ${nf(q.KV, 1)} Ж`], ["Зөрүү (≤ 5 %)", `${nf(q.d, 1)} %`, q.ok ? "#86efac" : "#fca5a5"], ["T_Fa = 4 кН (тооцоо)", `${nf(q.TFa, 0)} °C`, "#c4b5fd"]], { x1: W * 0.46, lh: 52, fs: 21 }); }
      else if (sec === "dwtt") { const q = cur && cur.sa != null ? cur : null, tt = t85(), m = mat();
        board(c, W, H, `API 5L3 DWTT · ${m.n.split(",")[0]} · t = ${m.t} мм`, [["Дээж / ховил", `76.2 × 305 × ${m.t} мм · ${NT[opt(P.nt, NT, "pn")]}`], ["Үнэлэх талбай (ховил, алхаас t хасна)", `${nf((76.2 - 5.1 - 2 * m.t) * m.t, 0)} мм²`], ["Сүүлийн хос", q ? `${q.T} °C: ${q.pair.map((z) => z.sa + (z.ab ? "*" : "")).join(" / ")} %` : "—", "#fde68a"],
          ["Энерги (дээж бүр)", q ? `${q.pair.map((z) => nf(z.E, 1)).join(" / ")} кЖ` : "—"], ["T85 (интерполяц)", Number.isFinite(tt.T) ? `${nf(tt.T, 1)} °C` : "хоёр талаас нь туршаагүй", "#c4b5fd"], ["Дизайны T", `${num(P.Td, -50, 10, -10)} °C`]], { x1: W * 0.48, lh: 52, fs: 20 }); }
      else { const ndt = ndtOf(), m = mat(), L = pls.filter((p) => p.m === mk() && !p.nt).slice(-8);
        board(c, W, H, `ASTM E208 ПЕЛЛИНИ · ${m.n.split(",")[0]}`, [["Дээж / энерги", `${PSP[opt(P.ps, PSP, "p2")].n.split(":")[0]} · ${num(P.En, 200, 1700, 400)} Ж`], ["Сүүлийн дээжүүд", L.map((p) => `${p.T}${p.br ? "B" : "N"}`).join(" ") || "—"], ["NDT", Number.isFinite(ndt) ? `${ndt} °C` : "тогтоогоогүй (NDT + 5 °C-д 2 no-break)", "#fde68a"],
          ["FTE ≈ NDT + 33 · FTP ≈ NDT + 67", Number.isFinite(ndt) ? `${ndt + 33} · ${ndt + 67} °C` : "—"], ["RT_NDT (NB-2331)", nb ? `${nb.rt} °C (${nb.rt > nb.ndt ? "Шарпи шийдсэн" : "= NDT"})` : "—", "#c4b5fd"]], { x1: W * 0.44, lh: 56, fs: 21 }); }
    });
  }
  function finish() {
    const m = mat(), mkk = mk();
    if (sec === "ich") { const q = cur; prev = ichs.length ? ichs[ichs.length - 1] : null; ichs.push(q); if (ichs.length > 20) ichs.shift();
      X.row([`ISO 14556 · ${m.n.split(",")[0]}`, `${nf(q.T, 0)} °C`, `төрөл ${q.typ}: F_gy ${nf(q.Fgy, 2)}, F_m ${nf(q.Fm, 2)}${Number.isFinite(q.Fiu) ? `, F_iu ${nf(q.Fiu, 2)}, F_a ${nf(q.Fa, 2)}` : ""} кН`, `W_m ${nf(q.Wm, 1)} + W_p ${nf(q.Wp, 1)} = ${nf(q.Wt, 1)} Ж`, `KV ${nf(q.KV, 1)} Ж (Δ ${nf(q.d, 1)} %)`, q.ok ? `σ_yd ${nf(q.syd, 0)} МПа` : "Δ > 5 % — хүчний сигналыг тохируул"]);
      X.step(0); if (q.ok) X.step(1); const ty = new Set(ichs.map((z) => z.typ)); if ((ty.has("A") || ty.has("B")) && ty.has("F")) X.step(2);
      X.result(`<b>Багажжуулсан Шарпи (${nf(q.T, 0)} °C), муруйн төрөл ${q.typ}:</b> F_gy = ${nf(q.Fgy, 2)} кН → σ_yd = 2.99·F_gy·W/(B(W−a)²) = <b>${nf(q.syd, 0)} МПа</b>; F_m = ${nf(q.Fm, 2)} кН. Эхлэлийн энерги W_m = ${nf(q.Wm, 1)} Ж, тархалтын W_p = ${nf(q.Wp, 1)} Ж. ` +
        `${Number.isFinite(q.Fiu) ? `Тогтворгүй хугарал F_iu = ${nf(q.Fiu, 2)} кН-д эхэлж F_a = ${nf(q.Fa, 2)} кН-д зогссон. ` : "Тогтворгүй хугарал байхгүй — бүрэн уян. "}${q.ok ? `W_t ба дүүжингийн KV ${nf(q.d, 1)} %-иар зөрсөн — зөвшөөрөгдөх.` : `<b>W_t ба KV ${nf(q.d, 1)} % зөрсөн (> 5 %)</b> — цохигчийн хүчний сигналыг статик тохируулгаар зас.`}`); }
    else if (sec === "dwtt") { const pr = cur.pair; pr.forEach((z) => { dws2.push(Object.assign({ m: mkk }, z)); }); while (dws2.length > 60) dws2.shift();
      const val = pr.filter((z) => !z.ab), av = val.length ? val.reduce((a, z) => a + z.sa, 0) / val.length : NaN, Td = num(P.Td, -50, 10, -10), tt = t85();
      X.row([`DWTT · ${m.n.split(",")[0]}`, `${cur.T} °C, ${NT[pr[0].nt].split(" (")[0]}`, `SA ${pr.map((z) => z.sa + (z.ab ? " (хэвийн бус)" : "")).join(" / ")} %`, `дундаж ${nf(av, 0)} %`, `${pr.map((z) => nf(z.E, 1)).join(" / ")} кЖ`, val.length < 2 ? "хэвийн бус хугарал — CN ховилоор давт" : av >= 85 ? (cur.T <= Td ? "ТЭНЦСЭН (≥ 85 % @ ≤ дизайны T)" : "≥ 85 %") : "< 85 %"]);
      if (val.length === 2 && av >= 85 && cur.T <= Td) X.step(3);
      X.result(`<b>DWTT ${cur.T} °C:</b> зүсэлтийн талбай ${pr.map((z) => `${z.sa} %`).join(", ")} (ховил ба алхны талаас t = ${m.t} мм хассан цэвэр талбайгаар). ${val.length < 2 ? "<b>Хэвийн бус (урвуу) хугарал:</b> дарсан ховилоос уян эхэлж алхны доор хэврэг — API 5L3-аар үнэлэхгүй; шеврон ховилоор давтана. " : ""}${Number.isFinite(tt.T) ? `T85 ≈ <b>${nf(tt.T, 1)} °C</b> (85 %-ийг хүрээлсэн хоёр температурын шугаман интерполяц). ` : "T85-д 85 %-ийн доор ба дээр туршсан температур хэрэгтэй. "}Бүтэн зузаантай тул шилжилт Шарпигаас өндөр температурт гардаг.`); }
    else { const q = cur; pls.push({ m: mkk, T: q.T, br: q.br, nt: q.nt }); if (pls.length > 60) pls.shift(); const ndt = ndtOf();
      X.row([`E208 · ${m.n.split(",")[0]}`, `${q.T} °C`, `${q.sp.n.split(":")[0]}, ${q.En} Ж`, q.nt ? "СОРИЛ БОЛООГҮЙ" : q.br ? "BREAK" : "NO-BREAK", q.nt ? q.why.join("; ") : `хурцны хагарал ${q.br ? "ирмэг хүртэл" : "зогссон"}`, Number.isFinite(ndt) ? `NDT = ${ndt} °C` : "—"]);
      if (Number.isFinite(ndt)) X.step(4);
      X.result(`<b>Пеллини ${q.T} °C:</b> ${q.nt ? `сорил хүчингүй — ${q.why.join("; ")}.` : q.br ? "хэврэг хурцнаас хагарал хавтгайн ирмэг хүртэл гүйсэн — <b>break</b>." : "хагарал хурцны бүсэд зогссон — <b>no-break</b>."} ${Number.isFinite(ndt) ? `<b>NDT = ${ndt} °C</b> (break болсон хамгийн өндөр T, NDT + 5 °C-д 2 no-break). FTE ≈ ${ndt + 33} °C, FTP ≈ ${ndt + 67} °C.` : "5 °C алхмаар үргэлжлүүл: break-ийн дээд T ба түүнээс 5 °C дээш 2 no-break."}`); }
    setChart(); drawFace(sec === "dwtt" ? cur.pair[0] : cur); dirty = true;
  }

  let ldK = "";
  const I = {
    title: "Цохилтын хугарлын шинжилгээ: багажжуулсан Шарпи (ISO 14556), хоолойн гангийн DWTT (API 5L3), Пеллинийн NDT (ASTM E208) ба RT_NDT (ASME NB-2331)",
    goal: "Цохигчийн тензометрээр <b>хүч–шилжилтийн муруй</b> бүртгэж F_gy, F_m, F_iu, F_a, эхлэл ба тархалтын энерги, динамик урсалтын хүчдэл, муруйн төрлийг тодорхойлж, дүүжингийн заалттай тулгах; бүтэн зузаантай хоолойн дээжинд <b>DWTT</b>-ээр зүсэлтийн талбай ба T85-ийг тогтоох; " +
      "<b>Пеллинийн унах ачааны</b> break/no-break-ээр NDT-г олж, <b>ASME NB-2331</b>-ээр RT_NDT-г тогтоох.",
    kit: ["Багажжуулсан дүүжин 300 Ж, тензометртэй цохигч, 1 МГц DAQ", "Унах ачааны цамхаг (DWTT 40 кЖ, E208 340–1650 Ж), тулгуур-хязгаарлагч", "Хөргөх ванн −120…+60 °C (±1 °C)", "DWTT дээж 76×305 мм × t, дарах/шеврон ховил", "Пеллинийн P-1/P-2/P-3 дээж, хатуу гагнуурын электрод (хурц)", "Хажуугийн тэлэлтийн хэмжигч, томруулагч"],
    theory: "<p><b>ISO 14556:</b> F_gy — уян муруйгаас салах хүч, F_m — их хүч, F_iu — тогтворгүй хугарлын эхлэл, F_a — зогсолт. W_m = ∫₀^{s_m} F ds (эхлэл), W_p = W_t − W_m (тархалт). σ_yd = 2.99·F_gy·W/(B(W−a)²). Муруйн төрөл A (хэврэг) … F (бүрэн уян). W_t ба дүүжингийн KV ±5 %-д таарахгүй бол хүчний сигналыг тохируулна. T_Fa = 4 кН — хагарал зогсох температур (тооцоо).</p>" +
      "<p><b>API 5L3 DWTT:</b> 76.2×305 мм, бүтэн хана, 254 мм тулгуур; SA % — ховил ба алхны талаас тус бүр t-г хассан цэвэр талбайд. Хоолойн PSL2-т дундаж SA ≥ 85 % (захиалгаар). Дарсан ховилоос уян эхэлсэн хэвийн бус хугарлыг үнэлэхгүй — шеврон ховил.</p>" +
      "<p><b>ASTM E208:</b> хурцтай дээжийг унах ачаагаар тулгуур хүртэл нугална; break — хагарал ирмэг хүртэл. NDT — break болсон хамгийн өндөр T, NDT + 5 °C-д хоёр no-break. Пеллинийн FAD: FTE ≈ NDT + 33 °C, FTP ≈ NDT + 67 °C. <b>ASME NB-2331:</b> NDT + 33 °C-д 3 Шарпи бүр ≥ 68 Ж ба LE ≥ 0.89 мм; хангахгүй бол T_CV-г олж RT_NDT = max(NDT, T_CV − 33 °C). Материалын тоонууд — сургалтын утга.</p>",
    safety: "Дүүжин ба унах ачааны бүсэд хаалт, түгжээ ажиллаж байхад л суллана; хугарсан хэсэг ойно — нүдний шил. Хөргөх ванны хуурай мөс/LN₂ — криоген түлэгдэл, CO₂/N₂-оор амьсгал боогдох: агааржуулалт, хамгаалалтын бээлий. Хүнд дээжийг (DWTT 4–8 кг) хямсаагаар 10 с-д багтаан шилжүүл.",
    steps: ["Багажжуулсан Шарпигаар F–s муруйгаас F_gy, F_m, W_m, W_p-г тодорхойлно", "Хүчний сигналыг тохируулж |W_t − KV| ≤ 5 % болгоно", "Хэврэг (A/B) ба бүрэн уян (F) муруйн төрлийг хоёуланг нь гаргана", "DWTT: дизайны T-д хоёр дээжийн дундаж SA ≥ 85 % (хэвийн хугарал)", "Пеллини: 5 °C алхмаар NDT-г тогтооно (NDT + 5 °C-д 2 no-break)", "ASME NB-2331-ээр RT_NDT-г тогтооно"],
    params: [
      { k: "sec", n: "Сорил", opts: [["ich", "Багажжуулсан Шарпи (ISO 14556)"], ["dwtt", "DWTT — хоолойн ган (API 5L3)"], ["pell", "Пеллини NDT (ASTM E208) + RT_NDT"]], v: "ich" },
      { k: "mat", n: "Материал", opts: Object.keys(MAT).map((k) => [k, MAT[k].n]), v: "s355" },
      { k: "T", n: "Туршилтын температур", u: "°C", min: -120, max: 60, step: 1, v: -20 },
      { k: "cal", n: "Хүчний сигналыг статик тохируулгаар засах", bool: true, v: false },
      { k: "nt", n: "DWTT ховил", opts: Object.keys(NT).map((k) => [k, NT[k]]), v: "pn" },
      { k: "Td", n: "Хоолойн дизайны хамгийн бага T", u: "°C", min: -50, max: 10, step: 1, v: -10 },
      { k: "ps", n: "Пеллинийн дээж", opts: Object.keys(PSP).map((k) => [k, PSP[k].n]), v: "p2" },
      { k: "En", n: "Унах ачааны энерги", u: "Ж", min: 200, max: 1700, step: 10, v: 400 },
    ],
    actions: [{ k: "run", n: "Дүүжин суллах (F–s бүртгэх)", pri: true, icon: "play" }, { k: "aux", n: "—", icon: "calc" }, { k: "new", n: "Шинэ цуврал (seed)", icon: "shuffle" }],
    chart: { x: "s, мм", y: "F, кН", type: "line", series: [{ n: "F–s" }] },
    cols: ["Сорил", "Нөхцөл", "Хэмжилт 1", "Хэмжилт 2", "Хэмжилт 3", "Дүгнэлт"],
    view: { pos: [-1.0, 6.0, 12.8], target: [-1.0, 2.2, 0] },
    reset() { seed = newSeed(); anim = -1; cur = prev = null; ichs = []; dws2 = []; pls = []; nb = null; show(); setup(); pend.rotation.z = 150 * D2R; setChart(); drawFace(null); X.result(null); dirty = true; },
    onParam(k) { if (k === "mat") { cur = prev = null; nb = null; } show(); setup(); if (k === "sec") drawFace(null); setChart(); dirty = true; },
    onAction(k) {
      if (k === "new") { seed = newSeed(); cur = prev = null; ichs = []; dws2 = []; pls = []; nb = null; setChart(); drawFace(null); X.result(null); dirty = true; return; }
      if (anim >= 0) return; const m = mat(), T0 = num(P.T, -120, 60, -20), r = rng(seed ^ (ichs.length * 7919 + dws2.length * 131 + pls.length * 31 + 0x2b));
      if (k === "run") { if (sec === "ich") cur = ich(m, T0, r, !!P.cal); else if (sec === "dwtt") cur = { T: T0, sa: 0, pair: [dwtt(m, T0, r), dwtt(m, T0, r)] }; else cur = pell(m, T0, r); anim = 0; show(); return; }
      if (k === "aux" && sec === "dwtt") { const tt = t85(); X.result(Number.isFinite(tt.T) ? `<b>T85 = ${nf(tt.T, 1)} °C</b> — ${tt.A.map((a) => `${a[0]} °C: ${nf(a[1], 0)} %`).join(", ")}. Дизайны T (${num(P.Td, -50, 10, -10)} °C) ${tt.T <= num(P.Td, -50, 10, -10) ? "-аас доош — хоолой хэврэг хугарлын тархалтаас хамгаалагдсан." : "-аас дээш — шаардлага хангахгүй."}` : "<b>T85:</b> 85 %-иас доош ба дээш дундажтай дор хаяж хоёр температурт (хэвийн хугаралтай) туршина."); return; }
      if (k === "aux" && sec === "pell") { const ndt = ndtOf(); if (!Number.isFinite(ndt)) { X.note("Эхлээд NDT-г тогтоо (NDT + 5 °C-д 2 no-break).", true); return; }
        const rows = []; let Tcv = ndt + 33; for (let i = 0; i < 12; i++, Tcv += 5) { const a = cvn(m, Tcv, r), b = cvn(m, Tcv, r), c = cvn(m, Tcv, r); rows.push([Tcv, a[0], b[0], c[0], Math.min(a[1], b[1], c[1])]); if (Math.min(a[0], b[0], c[0]) >= 68 && Math.min(a[1], b[1], c[1]) >= 0.89) break; }
        const last = rows[rows.length - 1], rt = Math.max(ndt, last[0] - 33); nb = { ndt, rt, rows };
        rows.forEach((q) => X.row(["NB-2331 Шарпи", `${q[0]} °C`, `${nf(q[1], 0)} / ${nf(q[2], 0)} / ${nf(q[3], 0)} Ж`, `LE_min ${nf(q[4], 2)} мм`, Math.min(q[1], q[2], q[3]) >= 68 && q[4] >= 0.89 ? "≥ 68 Ж, ≥ 0.89 мм" : "хангахгүй", q === last ? `RT_NDT = ${rt} °C` : "+5 °C"]));
        X.step(5); X.result(`<b>ASME NB-2331:</b> NDT = ${ndt} °C; NDT + 33 = ${ndt + 33} °C-д ${rows.length === 1 ? "гурван Шарпи шаардлага хангасан" : `шаардлага хангаагүй тул ${last[0]} °C хүртэл өсгөсөн`} → <b>RT_NDT = ${rt} °C</b>${rt > ndt ? " (Шарпи шийдсэн — T_CV − 33 °C)" : " (= NDT)"}. RT_NDT нь даралтат савны K_IC/K_IR лавлах муруйн температурын шилжилт.`); setChart(); dirty = true; }
    },
    tick(dt, t) {
      dt = clamp(fin(dt), 0, 0.05); const Tb = num(P.T, -120, 60, -20); if (Tb !== hs) { hs = Tb; bscr.set([`${Tb} °C`, Tb < -70 ? "LN₂ + изопентан" : Tb < 0 ? "этанол + мөс" : "ус"]); }
      if (anim >= 0 && cur) { anim += dt;
        if (sec === "ich") { const a0 = 150 * D2R, E = 300, b = Math.acos(clamp(1 - (E - cur.KV - 1.2) / E * (1 - Math.cos(a0)), -1, 1)), u = anim / 1.6;
          pend.rotation.z = u < 0.5 ? lerp(a0, 0, (u / 0.5) ** 1.6) : -lerp(0, b, Math.sin(clamp((u - 0.5) / 0.5, 0, 1) * Math.PI / 2)); if (u >= 0.5) cvs.visible = false;
          if (anim > 1.6) { anim = -1; daq.scr.set([`KV ${nf(cur.KV, 1)} Ж`, `W_t ${nf(cur.Wt, 1)} Ж`]); finish(); show(); } }
        else { const u = clamp(anim / 0.8, 0, 1); wt.position.y = lerp(4.6, sec === "dwtt" ? 1.27 : 1.17, u * u); const brk = sec === "dwtt" || (cur.br && !cur.nt);
          if (u >= 1 && brk) { const v = clamp((anim - 0.8) / 0.6, 0, 1); if (sec === "dwtt") { dws[0].rotation.z = 0.5 * v; dws[1].rotation.z = -0.5 * v; } else pel.rotation.z = 0.05 * v; }
          if (anim > 1.6) { anim = -1; finish(); setup(); show(); } }
      }
      else if (anim < 0 && sec === "ich") pend.rotation.z = lerp(pend.rotation.z, 150 * D2R, 1 - Math.exp(-dt * 1.5));
      const s2 = `${sec}|${anim >= 0}`; if (s2 !== lastS) { lastS = s2; dirty = true; }
      if (dirty && g8(dt)) drawScr(); void t;
    },
    read() {
      if (sec === "ich") { const q = ichs[ichs.length - 1]; return q ? [["F_m", nf(q.Fm, 2), "кН"], ["W_m / W_p", `${nf(q.Wm, 0)} / ${nf(q.Wp, 0)}`, "Ж"], ["Төрөл", q.typ]] : [["Ванн", num(P.T, -120, 60, -20), "°C"]]; }
      if (sec === "dwtt") { const tt = t85(); return [["T85", Number.isFinite(tt.T) ? nf(tt.T, 1) : "—", "°C"], ["Дээж", dws2.length]]; }
      const ndt = ndtOf(); return [["NDT", Number.isFinite(ndt) ? ndt : "—", "°C"], ["RT_NDT", nb ? nb.rt : "—", "°C"]];
    },
    busy: () => anim >= 0,
    snap: () => ({ seed, ich: ichs.map((q) => [q.T, P.cal ? 1 : 0]).slice(-12), dw: dws2.map((q) => [q.m, q.T, q.sa, q.ab ? 1 : 0, +q.E.toFixed(2), q.nt]), pl: pls.map((p) => [p.m, p.T, p.br ? 1 : 0, p.nt ? 1 : 0]), nb: nb ? [nb.ndt, nb.rt] : null }),
    load(s) {
      if (!s || typeof s !== "object") return; const lk = JSON.stringify(s); if (lk === ldK) return; ldK = lk; seed = (+s.seed >>> 0) || seed; anim = -1; cur = prev = null; show(); setup();
      ichs = []; if (Array.isArray(s.ich)) s.ich.slice(-12).forEach((q, i) => { if (Array.isArray(q)) ichs.push(ich(mat(), num(q[0], -120, 60, 20), rng(seed ^ (i * 7919 + 0x2b)), !!q[1])); });
      if (ichs.length) { cur = ichs[ichs.length - 1]; prev = ichs.length > 1 ? ichs[ichs.length - 2] : null; }
      dws2 = Array.isArray(s.dw) ? s.dw.slice(-60).filter((q) => Array.isArray(q) && has(MAT, q[0])).map((q) => ({ m: q[0], T: num(q[1], -120, 60, 0), sa: num(q[2], 0, 100, 0), ab: !!q[3], E: num(q[4], 0, 100, 0), nt: opt(q[5], NT, "pn") })) : [];
      pls = Array.isArray(s.pl) ? s.pl.slice(-60).filter((q) => Array.isArray(q) && has(MAT, q[0])).map((q) => ({ m: q[0], T: num(q[1], -120, 60, 0), br: !!q[2], nt: !!q[3] })) : [];
      nb = Array.isArray(s.nb) ? { ndt: num(s.nb[0], -150, 100, 0), rt: num(s.nb[1], -150, 150, 0), rows: [] } : null; setChart(); drawFace(null); dirty = true;
    },
    dispose() {},
  };
  return I;
};
/* ======================= ht — гадаргуун хатууруулалт: хийн цементжүүлэлт (C_p), азотжуулалт (K_N), индукц (δ, давтамж, чадал) ======================= */
M.ht = (X) => {
  const P = X.p;
  // найрлага (жин %), hc — сайжруулсан төвийн хатуулаг (HV), ac3 — тэнцвэрийн Ac₃ (°C) — сургалтын утга
  const ST = {
    mc5: { n: "20MnCr5 (1.7147)", C: 0.20, Si: 0.25, Mn: 1.25, Cr: 1.15, Ni: 0.10, Mo: 0.02, Al: 0.02, V: 0, hc: 330, ac3: 840 },
    cnm: { n: "18CrNiMo7-6 (1.6587)", C: 0.18, Si: 0.25, Mn: 0.70, Cr: 1.65, Ni: 1.55, Mo: 0.30, Al: 0.02, V: 0, hc: 370, ac3: 820 },
    cmv: { n: "31CrMoV9 (1.8519)", C: 0.31, Si: 0.25, Mn: 0.55, Cr: 2.50, Ni: 0.10, Mo: 0.20, Al: 0.02, V: 0.15, hc: 320, ac3: 820 },
    can: { n: "34CrAlNi7-10 (1.8550)", C: 0.34, Si: 0.30, Mn: 0.55, Cr: 1.70, Ni: 1.00, Mo: 0.20, Al: 1.00, V: 0, hc: 300, ac3: 860 },
    c45: { n: "C45 (1.0503)", C: 0.45, Si: 0.25, Mn: 0.70, Cr: 0.15, Ni: 0.10, Mo: 0.02, Al: 0.02, V: 0, hc: 210, ac3: 780 },
    cm4: { n: "42CrMo4 (1.7225)", C: 0.42, Si: 0.25, Mn: 0.75, Cr: 1.05, Ni: 0.10, Mo: 0.22, Al: 0.02, V: 0, hc: 300, ac3: 790 },
  };
  const SEC = { carb: 1, nit: 1, ind: 1 }, sn = (s) => s.n.split(" (")[0];
  const steel = () => ST[opt(P.st, ST, "mc5")];
  const bis = (f, a, b) => { for (let i = 0; i < 48; i++) { const m = (a + b) / 2; if (f(m) < 0) a = m; else b = m; } return (a + b) / 2; };
  const zInv = (v) => bis((m) => erf(m) - v, 0, 4);

  /* ---- цементжүүлэлт: эндогаз (CO 20 %), C + CO₂ ⇌ 2CO; a_C (Гуннарсон); D(C, T) (Тиббеттс); гадаргуу дээр J = β(C_p/q − C_s) ---- */
  const PCO = 0.20, BETA = 1.25e-7;
  const K1 = (Tk) => Math.exp((174.5 * Tk - 170700) / (RGAS * Tk));
  const lgaC = (c, Tk) => 2300 / Tk - 2.21 + 0.15 * c + Math.log10(Math.max(c, 1e-4));
  const Csat = (Tk) => bis((c) => lgaC(c, Tk), 0.3, 2.5);
  const co2Of = (cp, Tk) => PCO * PCO / (K1(Tk) * Math.pow(10, lgaC(cp, Tk))) * 100;
  const qAl = (s) => Math.pow(10, 0.055 * s.Si - 0.013 * s.Mn - 0.040 * s.Cr + 0.014 * s.Ni - 0.013 * s.Mo);
  const harris = (th, Tk) => 802.6 * Math.sqrt(th) / Math.pow(10, 3722 / Tk);
  const CN = 101, CDX = 0.05, cA = new Float64Array(CN), cB = new Float64Array(CN), dTab = new Float64Array(161);
  function carbCalc(full) {
    const s = steel(), Tc = num(P.Tc, 880, 980, 930), Tk = Tc + 273.15, Cpb = num(P.Cpb, 0.7, 1.4, 1.1), Cpd = num(P.Cpd, 0.6, 1.1, 0.8), tb = num(P.tb, 0.5, 20, 5), td = num(P.td, 0, 10, 2), cd = num(P.cd, 0.3, 2.5, 1.0);
    const qa = qAl(s), C0 = s.C, sat = Csat(Tk), cs = sat / qa;
    for (let i = 0; i <= 160; i++) { const c = i / 100; dTab[i] = 0.47e-4 * Math.exp(-1.6 * c) * Math.exp(-(37000 - 6600 * c) / (1.987 * Tk)); }
    const Dof = (c) => dTab[clamp(Math.round(c * 100), 0, 160)];
    const Cse = Math.min(Cpb / qa, cs), De = Dof((Cse + C0) / 2), tt = tb + td, Lr = Math.sqrt(De * tt * 3600) * 1000, v = (Cse - 0.35) / (Cse - C0), ok = C0 < 0.35 && v > 0 && v < 1;
    const xe = ok ? 2 * zInv(v) * Lr : NaN, tNeed = ok ? (cd / (2 * zInv(v))) ** 2 / (De * 1e6) / 3600 : NaN, erfP = [];
    for (let x = 0; x <= 3.0001; x += 0.1) erfP.push([+x.toFixed(2), +(Cse - (Cse - C0) * erf(x / (2 * Lr))).toFixed(4)]);
    const q = { s, Tc, Tk, Cpb, Cpd, tb, td, tt, cd, qa, C0, sat, cs, soot: Cpb >= sat || Cpd >= sat, De, Lr, xe, tNeed, erfP, H: harris(tt, Tk), co2b: co2Of(Cpb, Tk), co2d: co2Of(Cpd, Tk), aC: Math.pow(10, lgaC(Cpb, Tk)), fd: null, Csurf: NaN, x35: NaN };
    if (!full) return q;
    // хязгаарлагдмал ялгавар (explicit), хоёр шат: boost (C_p,b) → diffuse (C_p,d)
    const dx = CDX * 1e-3, dt = Math.min(0.4 * dx * dx / dTab[160], 0.3 * dx / BETA), t1 = tb * 3600, t2 = t1 + td * 3600;
    cA.fill(C0); cB.fill(C0); let t = 0, A = cA, B = cB;
    while (t < t2) {
      const cp = (t < t1 ? Cpb : Cpd) / qa, h = Math.min(dt, t2 - t);
      B[0] = A[0] + h * (BETA * (cp - A[0]) - Dof((A[0] + A[1]) / 2) * (A[0] - A[1]) / dx) / (dx / 2);
      for (let i = 1; i < CN - 1; i++) B[i] = A[i] + h * (Dof((A[i] + A[i + 1]) / 2) * (A[i + 1] - A[i]) - Dof((A[i - 1] + A[i]) / 2) * (A[i] - A[i - 1])) / (dx * dx);
      B[CN - 1] = C0; const sw = A; A = B; B = sw; t += h;
    }
    const fd = []; for (let i = 0; i <= 60; i += 2) fd.push([+(i * CDX).toFixed(2), +A[i].toFixed(4)]);
    let x35 = NaN; if (C0 < 0.35) for (let i = 1; i < CN; i++) if (A[i - 1] >= 0.35 && A[i] < 0.35) { x35 = (i - 1 + (A[i - 1] - 0.35) / (A[i - 1] - A[i])) * CDX; break; }
    q.fd = fd; q.Csurf = A[0]; q.x35 = x35; return q;
  }

  /* ---- азотжуулалт: NH₃ ⇌ ½N₂ + 3/2H₂; K_N = p_NH₃/p_H₂^1.5; Лерерийн хилүүд (сургалтын ойролцоо); Вагнерын дотоод азотжилт ---- */
  const KnOf = (a) => ((1 - a) / (1 + a)) / Math.pow(1.5 * a / (1 + a), 1.5);
  const KAg = (Tk) => Math.pow(10, 2.63 * 1000 / Tk - 4.005), KGe = (Tk) => Math.pow(10, 3.80 * 1000 / Tk - 4.66);
  const PHN = { a: "давхаргагүй (α + нитридууд)", g: "γ′-Fe₄N нэг фазтай", e: "ε-Fe₂₋₃N + γ′" };
  function nitCalc() {
    const s = steel(), Tn = num(P.Tn, 480, 590, 520), Tk = Tn + 273.15, a = num(P.ad, 10, 90, 30) / 100, th = num(P.tn, 2, 100, 40);
    const Kn = KnOf(a), KA = KAg(Tk), KE = KGe(Tk), ph = Kn < KA ? "a" : Kn < KE ? "g" : "e";
    const cl = ph === "a" ? 0 : 1.2 * Math.sqrt(th) * Math.exp(-12000 * (1 / Tk - 1 / 793.15)) * Math.log(Kn / KA);
    const Nmax = 0.04 + 0.0009 * (Tn - 480), Ns = Nmax * Math.min(1, Kn / KA), DN = 7.8e-7 * Math.exp(-79100 / (RGAS * Tk));
    const cap = s.Cr * 0.269 + s.Al * 0.519 + s.V * 0.275 + s.Mo * 0.073, ce = 0.6 * cap + 0.05;
    const xdz = Math.sqrt(2 * DN * Ns * th * 3600 / ce) * 1000, dHV = 680 * Math.pow(cap, 0.75) * (Tn > 550 ? 1 - (Tn - 550) / 120 : 1), m = 1.3 + 1.2 * s.Al;
    const hv = (x) => x < xdz ? s.hc + dHV * (1 - Math.pow(x / xdz, m)) : s.hc;
    const nhd = dHV > 50 ? xdz * Math.pow(1 - 50 / dHV, 1 / m) : 0;
    return { s, Tn, Tk, a, th, Kn, KA, KE, ph, cl, Nmax, Ns, DN, cap, xdz, dHV, m, hv, nhd, por: ph === "e" && Kn > 3 * KE, hvS: hv(0.05) };
  }

  /* ---- индукц: δ = 503·√(ρ/(μr·f)); 1D дулааны тэгшитгэл, эх үүсвэр q(x) = (2p/δ)·e^(−2x/δ), Кюри цэгээс дээш μr = 1; спрей хөргөлт ---- */
  const RHO_H = 1.15e-6, RHO_C = 0.21e-6, MU_C = 16, RCU = 2.0e-8, WIN = 30, CURIE = 768;
  const dHot = (f) => 503 * Math.sqrt(RHO_H / (f * 1e3)) * 1e3, dCold = (f) => 503 * Math.sqrt(RHO_C / (MU_C * f * 1e3)) * 1e3;
  const HVM = [[0.1, 400], [0.2, 500], [0.3, 580], [0.4, 650], [0.5, 700], [0.6, 750], [0.8, 800], [1.0, 820]];
  const IN = 81, IDX = 0.15, NH = 240, tA = new Float64Array(IN), tB = new Float64Array(IN), tMx = new Float64Array(IN), gq = new Float64Array(IN), hS = new Float32Array(NH), hX = new Float32Array(NH);
  let hN = 0, hT = 1;
  function indCalc(full) {
    const s = steel(), f = num(P.f, 1, 400, 20), Pg = num(P.Pg, 10, 300, 30), th = num(P.th, 0.5, 10, 2.5), D = num(P.D, 20, 120, 40), xt = num(P.xt, 0.5, 5, 2);
    const dc = dCold(f), dh = dHot(f), fLo = (dHot(1) / (2.5 * xt)) ** 2, fHi = (dHot(1) / (1.2 * xt)) ** 2;
    const kD = clamp(1 - Math.exp(-(D / dh - 1)), 0.1, 1), eta = 1 / (1 + (D + 6) / D * Math.sqrt(RCU / RHO_H)), Ar = Math.PI * D * WIN * 1e-6, p = Pg * 1e3 * eta * kD / Ar;
    const Ac3i = s.ac3 + 80, Ac1i = 770, hvM = interp(HVM, s.C) - 15;
    const q = { s, f, Pg, th, D, xt, dc, dh, fLo, fHi, kD, eta, p, E: p * th / 1e6, Ac3i, Ac1i, hvM, inBand: f >= fLo && f <= fHi, Dok: D >= 4 * dh, Ts: NaN, Tx: NaN, ds: NaN, hvS: NaN, prof: null };
    if (!full) return q;
    const rc = 7800 * 650, al = 30 / rc, dx = IDX * 1e-3, dt = 0.4 * dx * dx / al, hq = 25000, tEnd = th + 0.3 + 2.5, ix = clamp(Math.round(xt / IDX), 1, IN - 2);
    // давхаргат загвар: T ≥ 768 °C зангилаанд δ_халуун, бусад нь δ_хүйтэн; q ∝ e^(−2∫dx/δ)/δ, нийлбэр нь p
    const eC = Math.exp(-2 * dx / (dc * 1e-3)), eH = Math.exp(-2 * dx / (dh * 1e-3));
    tA.fill(20); tB.fill(20); tMx.fill(20); hN = 0; hT = tEnd; let t = 0, A = tA, B = tB, ns = 0;
    while (t < tEnd) {
      const heat = t < th, qs = t >= th + 0.3 ? hq * (A[0] - 25) : 0;
      if (heat) { let at = 1, sm = 0; for (let i = 0; i < IN; i++) { const hot = A[i] >= CURIE; gq[i] = at / (hot ? dh : dc); sm += gq[i] * (i ? dx : dx / 2); at *= hot ? eH : eC; } const k = p / sm; for (let i = 0; i < IN; i++) gq[i] *= k; } else gq.fill(0);
      B[0] = A[0] + dt * (2 * al * (A[1] - A[0]) / (dx * dx) + (gq[0] - 2 * qs / dx) / rc);
      for (let i = 1; i < IN - 1; i++) B[i] = A[i] + dt * (al * (A[i - 1] - 2 * A[i] + A[i + 1]) / (dx * dx) + gq[i] / rc);
      B[IN - 1] = B[IN - 2];
      for (let i = 0; i < IN; i++) if (B[i] > tMx[i]) tMx[i] = Math.min(B[i], 1500);
      const sw = A; A = B; B = sw; t += dt;
      if (t >= ns * tEnd / (NH - 1) && hN < NH) { hS[hN] = A[0]; hX[hN] = A[ix]; hN++; ns++; }
    }
    const hvAt = (Tm) => Tm >= Ac3i ? hvM : Tm > Ac1i ? lerp(s.hc, hvM, (Tm - Ac1i) / (Ac3i - Ac1i)) : s.hc, prof = [];
    for (let i = 1; i <= 53; i++) prof.push([+(i * IDX).toFixed(2), Math.round(hvAt(tMx[i]))]);
    const hvS = prof[0][1], lim = 0.8 * hvS; let ds = 0;
    if (hvS > s.hc + 50) { ds = 8; for (let i = 1; i < prof.length; i++) if (prof[i][1] < lim) { ds = prof[i - 1][0] + IDX * (prof[i - 1][1] - lim) / Math.max(1e-6, prof[i - 1][1] - prof[i][1]); break; } }
    Object.assign(q, { Ts: tMx[0], Tx: tMx[ix], ds, hvS, lim, prof }); return q;
  }

  /* ---- 3D: босоо цементжүүлэх зуух + хийн анализатор, хонх азотжуулах реторт + NH₃ ротаметр, индукцийн машин + IGBT генератор ---- */
  const glowC = pal(X, ["#475569", "#7f1d1d", "#dc2626", "#f97316", "#fde68a"]);
  const PX = -5.5; X.add(X.cyl(1.0, 1.05, 2.0, "#64748b", { m: 0.4, r: 0.5 }), PX, 0, 0);
  const lid = X.add(X.cyl(1.08, 1.08, 0.18, "#334155", { m: 0.4 }), PX, 2.0, 0); X.tag(lid, "Босоо (pit) цементжүүлэх зуух: эндогаз (CO 20 %) + CH₄ баяжуулалт, C_p-г CO₂-оор хянана");
  const pitM = own(X, "#1c1917", { e: "#f97316", ei: 0.3 }); X.add(X.cyl(0.8, 0.8, 0.02, pitM), PX, 2.19, 0);
  const gear = X.add(new T.Mesh(new T.TorusGeometry(0.42, 0.12, 8, 24), own(X, "#9ca3af", { m: 0.85, r: 0.3 })), PX, 2.9, 0); gear.rotation.x = Math.PI / 2; X.tag(gear, "Цементжүүлэх араа (20MnCr5 / 18CrNiMo7-6)");
  const ga = X.device({ w: 1.3, h: 1.1, d: 0.8, color: "#e2e8f0", label: "CO/CO₂ IR", screen: { w: 1.1, h: 0.5, y: 0.78, px: 320, bg: "#04130b", fg: "#4ade80" } }); X.add(ga.g, -3.75, 0, 1.4); X.tag(ga.g.children[0], "Хэт улаан туяаны хийн анализатор (CO, CO₂, CH₄) → C_p");
  const NX = -1.1; X.add(X.rbox(2.0, 0.5, 2.0, 0.06, "#334155", { r: 0.5 }), NX, 0, 0);
  const bell = X.add(X.cyl(0.85, 0.85, 1.9, "#94a3b8", { m: 0.6, r: 0.35 }), NX, 0.5, 0); X.add(X.cyl(0.3, 0.85, 0.4, "#94a3b8", { m: 0.6, r: 0.35 }), NX, 2.4, 0);
  X.tag(bell, "Хонх хэлбэрийн азотжуулах реторт: NH₃ + задарсан NH₃, K_N-г H₂ мэдрэгчээр хянана");
  const nGlow = own(X, "#1c1917", { e: "#b45309", ei: 0 }); X.add(X.cyl(0.88, 0.88, 0.14, nGlow), NX, 0.62, 0);
  X.add(X.cyl(0.07, 0.07, 1.3, own(X, "#e0f2fe", { op: 0.35 })), 0.3, 0.6, 0.7); const flt = X.add(X.sphere(0.065, "#dc2626"), 0.3, 1.0, 0.7); X.tag(flt, "NH₃ ротаметр (м³/ц)");
  const nm = X.device({ w: 1.0, h: 0.9, d: 0.7, color: "#e2e8f0", screen: { w: 0.85, h: 0.42, y: 0.6, px: 256, bg: "#0b1020", fg: "#93c5fd" } }); X.add(nm.g, 0.9, 0, 1.5); X.tag(nm.g.children[0], "H₂ мэдрэгч — NH₃-ын задралын зэрэг α");
  const IX = 3.7, YC = 2.2; X.add(X.rbox(2.2, 0.5, 1.6, 0.06, "#1e3a8a", { r: 0.45 }), IX, 0, 0); X.add(X.cyl(0.12, 0.12, 4.0, "#cbd5e1", { m: 0.7 }), IX + 0.9, 0.5, -0.5);
  X.add(X.box(1.0, 0.16, 0.22, "#475569"), IX + 0.45, 3.95, -0.5); X.add(X.cyl(0.1, 0.02, 0.3, "#9ca3af", { m: 0.8 }), IX, 0.5, 0);
  const shaft = X.add(X.cyl(1, 1, 3.2, "#9ca3af", { m: 0.85, r: 0.3 }), IX, 0.75, 0); X.tag(shaft, "Гол (тэнхлэг) — төвүүдийн хооронд эргэнэ");
  const bandM = new T.MeshStandardMaterial({ color: X.col("#6b7280"), emissive: X.col("#000000"), roughness: 0.5, metalness: 0.4 });
  const band = X.add(new T.Mesh(new T.CylinderGeometry(1.004, 1.004, 0.3, 28, 1, true), bandM), IX, YC, 0);
  const coil = X.add(new T.Mesh(new T.TorusGeometry(1, 0.14, 10, 32), own(X, "#b45309", { m: 0.9, r: 0.25 })), IX, YC, 0); coil.rotation.x = Math.PI / 2; X.tag(coil, "Нэг ороодой индуктор (Cu хоолой, усан хөргөлттэй), өргөн 30 мм, завсар 3 мм");
  const ring = X.add(new T.Mesh(new T.TorusGeometry(1, 0.08, 8, 32), own(X, "#64748b", { m: 0.6 })), IX, YC - 0.4, 0); ring.rotation.x = Math.PI / 2;
  X.add(X.box(2.2, 0.1, 0.14, "#b45309", { m: 0.9 }), IX + 1.4, YC - 0.05, 0);
  const gen = X.device({ w: 1.6, h: 2.6, d: 1.3, color: "#cbd5e1", label: "IGBT", screen: { w: 1.2, h: 0.6, y: 2.0, px: 320, bg: "#04130b", fg: "#4ade80" } }); X.add(gen.g, 6.6, 0, -0.2); X.tag(gen.g.children[0], "Транзистор (IGBT) генератор 1–400 кГц, ≤ 300 кВт, тааруулах конденсаторын блок");
  const WN = isLow() ? 90 : 220, wg = new T.BufferGeometry(), wa = new Float32Array(WN * 3), wph = new Float32Array(WN); wg.setAttribute("position", new T.BufferAttribute(wa, 3));
  const spray = new T.Points(wg, new T.PointsMaterial({ color: X.col("#7dd3fc"), size: 0.06, transparent: true, opacity: 0.8, depthWrite: false })); spray.frustumCulled = false; spray.visible = false; X.g.add(spray);
  { const wr = rng(11); for (let i = 0; i < WN; i++) wph[i] = wr(); }
  const pnl = panel(X, 4.8, 2.6, -0.9, 0, -2.7, { y0: 3.3, tag: "Гадаргуун хатууруулалтын тооцооны дэлгэц" });

  let sec = "carb", anim = -1, carbR = null, carbP = null, nitR = null, nits = [], indR = null, indP = null, dirty = true, lastS = "", lcdK = "";
  const g8 = gate(8), rs = () => 0.12 + num(P.D, 20, 120, 40) / 600;
  function geom() { const r = rs(); shaft.scale.set(r, 1, r); band.scale.set(r, 1, r); coil.scale.setScalar(r + 0.1); ring.scale.setScalar(r + 0.16); }
  function bandT(Tc) { const on = Tc > 450; bandM.emissive.copy(on ? glowC(clamp((Tc - 450) / 900, 0, 1)) : glowC(0)); bandM.emissiveIntensity = on ? 1.3 : 0; }
  function show() {
    sec = opt(P.sec, SEC, "carb"); X.look(sec === "carb" ? [-4.6, 1.6, 0.4] : sec === "nit" ? [-0.6, 1.5, 0.4] : [4.6, 2.0, 0]);
    X.act("run", { disabled: anim >= 0, n: sec === "carb" ? "Цементжүүлэх (boost → diffuse)" : sec === "nit" ? "Азотжуулах процесс" : "Халааж, спрейгээр хөргөх" });
    X.act("ser", { disabled: anim >= 0, n: sec === "carb" ? "Хугацааны цуврал (erf / Харрис)" : sec === "nit" ? "Задралын цуврал (K_N, фаз)" : "Давтамжийн цуврал (δ, η)" });
  }
  function lcd() {
    const k = `${sec}|${P.Tc}|${P.Cpb}|${P.Tn}|${P.ad}|${P.f}|${P.Pg}|${P.st}`; if (k === lcdK) return; lcdK = k;
    const c = carbCalc(false), n = nitCalc(), d = indCalc(false);
    ga.scr.set([`CO 20.0 %  CO₂ ${nf(c.co2b, 3)} %`, `Cp ${nf(c.Cpb, 2)} %  ${c.Tc} °C`]);
    nm.scr.set([`α ${nf(n.a * 100, 0)} %`, `KN ${nf(n.Kn, 2)}`]);
    gen.scr.set([`${nf(d.f, 0)} кГц`, `${nf(d.Pg, 0)} кВт`]);
  }
  function setChart() {
    if (sec === "carb") { const q = carbCalc(false);
      X.chartCfg({ x: "Гадаргуугаас зай x, мм", y: "Нүүрстөрөгч C, жин %", type: "line", series: [{ n: "FD: boost + diffuse", c: "#dc2626" }, { n: "erf (нэг шат, C_p,b)", c: "#2563eb" }, { n: "Өмнөх процесс", c: "#94a3b8" }], xr: [0, 3], yr: [0, 1.5], lines: [{ y: 0.35, n: "0.35 % C", c: "#16a34a" }, { x: q.cd, n: "зорилт", c: "#7c3aed" }, { y: q.cs, n: "Acm (ган)", c: "#f59e0b" }] });
      X.plotSet(0, carbR ? carbR.fd : []); X.plotSet(1, q.erfP); X.plotSet(2, carbP ? carbP.fd : []); }
    else if (sec === "nit") { const q = nitCalc(), a = [], e = [];
      for (let T0 = 470; T0 <= 600; T0 += 10) { a.push([T0, +KAg(T0 + 273.15).toFixed(4)]); e.push([T0, +KGe(T0 + 273.15).toFixed(4)]); }
      X.chartCfg({ x: "Температур, °C", y: "Нитрлэх потенциал K_N, атм⁻⁰·⁵", type: "both", logy: true, series: [{ n: "α / γ′ хил", c: "#16a34a" }, { n: "γ′ / ε хил", c: "#dc2626" }, { n: "Одоогийн горим", c: "#2563eb" }, { n: "Явуулсан процесс", c: "#7c3aed" }], xr: [470, 600], yr: [0.05, 20] });
      X.plotSet(0, a); X.plotSet(1, e); X.plotSet(2, [[q.Tn, +q.Kn.toFixed(4)]]); X.plotSet(3, nits.map((r) => [r[0], r[1]])); }
    else { const q = indCalc(false);
      X.chartCfg({ x: "Гадаргуугаас зай, мм", y: "Хатуулаг HV", type: "both", series: [{ n: "Одоогийн гол", c: "#dc2626" }, { n: "Өмнөх", c: "#94a3b8" }], xr: [0, Math.max(3, Math.ceil(q.xt * 2.2))], yr: [150, 900], lines: [{ y: indR ? indR.lim : 0.8 * q.hvM, n: "0.8·HV_s (ISO 3754)", c: "#16a34a" }, { x: q.xt, n: "зорилт", c: "#7c3aed" }] });
      X.plotSet(0, indR ? indR.prof : []); X.plotSet(1, indP ? indP.prof : []); }
  }
  function drawScr() {
    dirty = false;
    pnl.scr.set((c, W, H) => {
      if (sec === "carb") { const q = carbR || carbCalc(false);
        board(c, W, H, `ХИЙН ЦЕМЕНТЖҮҮЛЭЛТ · ${q.s.n} · ${q.Tc} °C`, [["C₀ / хайлшийн q (Гуннарсон)", `${q.C0} % / ${nf(q.qa, 3)} → C_ган = C_p/q`], ["Boost C_p / хугацаа → CO₂", `${nf(q.Cpb, 2)} % / ${q.tb} ц → ${nf(q.co2b, 3)} %`, q.soot ? "#fca5a5" : "#fde68a"],
          ["Diffuse C_p / хугацаа → CO₂", `${nf(q.Cpd, 2)} % / ${q.td} ц → ${nf(q.co2d, 3)} %`], ["a_C (boost) / хөө тогтох C_sat", `${nf(q.aC, 2)} / ${nf(q.sat, 2)} %`, q.soot ? "#fca5a5" : "#86efac"], ["D (дундаж C) / √(Dt)", `${sci(q.De, 2)} м²/с / ${nf(q.Lr, 3)} мм`],
          ["erf: 0.35 % C гүн", `${nf(q.xe, 2)} мм`], ["Харрис: 802.6√t / 10^(3722/T)", `${nf(q.H, 2)} мм`], ["FD: C_s / 0.35 % C гүн", carbR ? `${nf(q.Csurf, 2)} % / ${nf(q.x35, 2)} мм` : "процесс явуулаагүй", carbR ? (Math.abs(q.x35 - q.cd) <= 0.1 ? "#86efac" : "#fde68a") : "#94a3b8"],
          [`${q.cd} мм-д хугацаа (erf)`, `${nf(q.tNeed, 1)} ц`, "#c4b5fd"]], { x1: W * 0.5, lh: 50, fs: 22 }); }
      else if (sec === "nit") { const q = nitR || nitCalc();
        board(c, W, H, `АЗОТЖУУЛАЛТ · ${sn(q.s)} · ${q.Tn} °C`, [["α → K_N", `${nf(q.a * 100, 0)} % → ${nf(q.Kn, 2)}`, "#fde68a"], ["Хил α/γ′ · γ′/ε", `${nf(q.KA, 3)} · ${nf(q.KE, 2)}`], ["Нэгдлийн давхарга", q.ph === "a" ? "үүсэхгүй" : `${PHN[q.ph]}`, q.ph === "g" ? "#86efac" : q.ph === "e" ? "#fca5a5" : null],
          ["Зузаан", `${nf(q.cl, 1)} мкм${q.por ? " · сүвэрхэг" : ""}`], ["[N]_s / D_N", `${nf(q.Ns, 3)} % / ${sci(q.DN, 2)}`], ["Диффузийн бүс / NHD", nitR ? `${nf(q.xdz, 2)} / ${nf(q.nhd, 2)} мм` : "—", "#c4b5fd"], ["HV гадарга / төв", `${nf(q.hvS, 0)} / ${q.s.hc}`]], { x1: W * 0.3, w: W * 0.56, lh: 52, fs: 21 });
        const A = axes(c, W * 0.6 + 40, 70, W * 0.38 - 52, H - 150, [0, 0.8], [200, 1100], { nx: 4, ny: 3, dx: 1, dy: 0, xl: "x, мм", yl: "HV0.5" });
        if (nitR) { const pts = []; for (let i = 0; i <= 40; i++) pts.push([i * 0.02, q.hv(i * 0.02)]); poly(c, pts, A, "#f59e0b", 3); poly(c, [[0, q.s.hc + 50], [0.8, q.s.hc + 50]], A, "#16a34a", 2, [6, 5]); }
        else txt(c, "процесс явуулаагүй", W * 0.79, H / 2, { f: F(18, 700), c: "#94a3b8", a: "center" }); }
      else { const q = indR || indCalc(false);
        board(c, W, H, `ИНДУКЦ · ${sn(q.s)} Ø${q.D} мм`, [["δ хүйтэн / халуун", `${nf(q.dc, 2)} / ${nf(q.dh, 2)} мм`, "#fde68a"], ["Санал болгох f", `${nf(q.fLo, 0)}–${nf(q.fHi, 0)} кГц`, q.inBand ? "#86efac" : "#fca5a5"], ["D/δ · η_эл", `${nf(q.D / q.dh, 1)} · ${nf(q.eta * q.kD * 100, 0)} %`, q.Dok ? null : "#fca5a5"],
          ["p · E", `${nf(q.p / 1e7, 2)} кВт/см² · ${nf(q.E, 1)} Ж/мм²`], ["T_s,max · T(x)", indR ? `${nf(q.Ts, 0)} · ${nf(q.Tx, 0)} °C` : "—", indR && q.Ts > 1100 ? "#fca5a5" : null], ["DS (ISO 3754)", indR ? `${nf(q.ds, 2)} мм` : "—", "#c4b5fd"]], { x1: W * 0.27, w: W * 0.56, lh: 56, fs: 21 });
        const A = axes(c, W * 0.6 + 40, 70, W * 0.38 - 52, H - 150, [0, Math.ceil(hT)], [0, 1400], { nx: 4, ny: 4, dx: 0, dy: 0, xl: "t, с", yl: "T, °C" });
        if (indR && hN > 1) { const a = [], b = []; for (let i = 0; i < hN; i++) { const tt = i * hT / (NH - 1); a.push([tt, hS[i]]); b.push([tt, hX[i]]); } poly(c, a, A, "#f97316", 3); poly(c, b, A, "#38bdf8", 3); poly(c, [[0, q.Ac3i], [hT, q.Ac3i]], A, "#16a34a", 2, [6, 5]);
          txt(c, "гадарга", A.X(hT) - 6, A.Y(1300), { f: F(16, 800), c: "#f97316", a: "right" }); txt(c, `x = ${q.xt} мм`, A.X(hT) - 6, A.Y(1180), { f: F(16, 800), c: "#38bdf8", a: "right" }); }
        else txt(c, "процесс явуулаагүй", W * 0.79, H / 2, { f: F(18, 700), c: "#94a3b8", a: "center" }); }
    });
  }
  function recCarb() {
    carbP = carbR; const q = carbCalc(true); carbR = q;
    const csOk = q.Csurf >= 0.65 && q.Csurf <= 0.9, dOk = Number.isFinite(q.x35) && Math.abs(q.x35 - q.cd) <= 0.1;
    X.row(["Цементжүүлэлт", sn(q.s), `${q.Tc} °C · ${nf(q.Cpb, 2)}/${q.tb} ц + ${nf(q.Cpd, 2)}/${q.td} ц`, `C_s ${nf(q.Csurf, 2)} %, 0.35 % C → ${nf(q.x35, 2)} мм`, `erf ${nf(q.xe, 2)} · Харрис ${nf(q.H, 2)} мм`, q.soot ? "ХӨӨ тогтоно (a_C ≥ 1)" : q.C0 >= 0.35 ? "C₀ ≥ 0.35 % — шалгуур хэрэгжихгүй" : dOk && csOk ? "зорилтод хүрсэн" : !csOk ? "гадаргын C 0.65–0.90 %-аас гадуур" : `зорилт ${q.cd} мм`]);
    X.step(0); if (dOk && csOk && !q.soot) X.step(1);
    X.result(`<b>Хоёр шатны цементжүүлэлт (${q.s.n}, ${q.Tc} °C):</b> boost C_p ${nf(q.Cpb, 2)} % (CO₂ ${nf(q.co2b, 3)} %) ${q.tb} ц → diffuse C_p ${nf(q.Cpd, 2)} % (CO₂ ${nf(q.co2d, 3)} %) ${q.td} ц. Хязгаарлагдмал ялгаврын шийд: гадаргын C <b>${nf(q.Csurf, 2)} %</b>, 0.35 % C хүртэлх гүн <b>${nf(q.x35, 2)} мм</b>; нэг шатны erf ${nf(q.xe, 2)} мм, Харрисын эмпирик ${nf(q.H, 2)} мм. ` +
      `${q.soot ? "<b>Анхаар:</b> C_p ≥ C_sat — зуухны хана, эд ангид хөө тогтоно; CO₂-ыг нэмэгдүүл. " : ""}${q.Csurf > 0.9 ? "Гадаргын C > 0.9 % — үлдэгдэл аустенит, торон карбидын эрсдэл: diffuse шатыг уртасга. " : q.Csurf < 0.65 ? "Гадаргын C < 0.65 % — гадаргын хатуулаг, ядаргааны бат бөх дутна. " : ""}` +
      `Гүн ∝ √t: ${q.cd} мм-д erf-ээр ≈ ${nf(q.tNeed, 1)} ц хэрэгтэй.`);
    setChart(); dirty = true;
  }
  function recNit() {
    const q = nitCalc(); nitR = q; nits.push([q.Tn, +q.Kn.toFixed(4)]); if (nits.length > 20) nits.shift();
    const ok = q.ph === "g" && q.cl >= 4 && q.cl <= 12 && q.nhd >= 0.3;
    X.row(["Азотжуулалт", sn(q.s), `${q.Tn} °C · α ${nf(q.a * 100, 0)} % · ${q.th} ц`, `K_N ${nf(q.Kn, 2)} → ${q.ph === "a" ? "давхаргагүй" : PHN[q.ph]} ${nf(q.cl, 1)} мкм`, `NHD ${nf(q.nhd, 2)} мм · ${nf(q.hvS, 0)} HV`, ok ? "зорилтод хүрсэн" : q.por ? "сүвэрхэг ε — хэт өндөр K_N" : q.cl > 12 ? "давхарга хэт зузаан (хальцарна)" : q.nhd < 0.3 ? "NHD < 0.3 мм" : "γ′ 4–12 мкм биш"]);
    X.step(2); if (ok) X.step(3);
    X.result(`<b>Хийн азотжуулалт (${q.s.n}):</b> ${q.Tn} °C-д α = ${nf(q.a * 100, 0)} % → K_N = <b>${nf(q.Kn, 2)}</b> атм⁻⁰·⁵ (хил α/γ′ ${nf(q.KA, 3)}, γ′/ε ${nf(q.KE, 2)}) → ${q.ph === "a" ? "нэгдлийн давхарга үүсэхгүй" : `<b>${PHN[q.ph]}</b>, ${nf(q.cl, 1)} мкм`}. ` +
      `Диффузийн бүс ${nf(q.xdz, 2)} мм (Вагнер: x = √(2D_N[N]_s t / ν[M])), NHD (төв + 50 HV, DIN 50190-3) = <b>${nf(q.nhd, 2)} мм</b>, гадарга ≈ ${nf(q.hvS, 0)} HV. ${q.cap < 0.15 ? "Нитрид үүсгэгч (Cr, Al, V) бага — хатуулгийн өсөлт сул. " : ""}${q.por ? "K_N хэт өндөр — ε давхаргад сүв үүснэ. " : ""}${q.Tn > 550 ? "550 °C-ээс дээш нитридууд томорч хатуулаг буурна. " : ""}`);
    setChart(); dirty = true;
  }
  function recInd() {
    const q = indR, ok = q.inBand && q.Dok && q.Ts <= 1100 && Math.abs(q.ds - q.xt) <= 0.15 * q.xt;
    X.row(["Индукц", `${sn(q.s)} Ø${q.D}`, `${nf(q.f, 0)} кГц · ${nf(q.Pg, 0)} кВт · ${q.th} с`, `δ ${nf(q.dc, 2)} / ${nf(q.dh, 2)} мм · ${nf(q.p / 1e7, 2)} кВт/см²`, `T_s ${nf(q.Ts, 0)} °C · DS ${nf(q.ds, 2)} мм · ${nf(q.hvS, 0)} HV`, ok ? "зорилтод хүрсэн" : q.Ts > 1100 ? "хэт халсан" : q.ds < 0.05 ? "хатуураагүй" : !q.inBand ? "давтамж тохиромжгүй" : `зорилт ${q.xt} мм`]);
    if (q.inBand) X.step(4); if (ok) X.step(5);
    X.result(`<b>Индукцийн хатууруулалт (${q.s.n}, Ø${q.D} мм):</b> ${nf(q.f, 0)} кГц-д нэвтрэх гүн хүйтэн ${nf(q.dc, 2)} мм (μr ≈ ${MU_C}) → Кюри цэгээс дээш <b>${nf(q.dh, 2)} мм</b>. ${q.xt} мм-д санал болгох давтамж ${nf(q.fLo, 0)}–${nf(q.fHi, 0)} кГц. ` +
      `η_эл ≈ ${nf(q.eta * q.kD * 100, 0)} %, p = ${nf(q.p / 1e7, 2)} кВт/см² × ${q.th} с → гадарга ${nf(q.Ts, 0)} °C, ${q.xt} мм-д ${nf(q.Tx, 0)} °C (Ac₃ хурдан халаалтад ≈ ${q.Ac3i} °C). DS = <b>${nf(q.ds, 2)} мм</b>, гадарга ${nf(q.hvS, 0)} HV. ` +
      `${q.Ts > 1250 ? "<b>Хайлах, хагарах эрсдэл</b> — чадлыг бууруул. " : q.Ts > 1100 ? "Гадарга хэт халсан — ширхэг томорно: чадлыг бууруулж хугацааг уртасга. " : ""}${!q.Dok ? "D < 4δ — гүйдэл өөрийгөө саармагжуулна: давтамжийг өсгө. " : ""}${q.s.C < 0.35 ? "C < 0.35 % — мартенситын хатуулаг хангалтгүй, индукцэд C45/42CrMo4 сонго." : ""}`);
    setChart(); dirty = true;
  }
  function series() {
    if (sec === "carb") { const s = steel(), Tk = num(P.Tc, 880, 980, 930) + 273.15, qa = qAl(s), Cse = Math.min(num(P.Cpb, 0.7, 1.4, 1.1) / qa, Csat(Tk) / qa), D = 0.47e-4 * Math.exp(-1.6 * (Cse + s.C) / 2) * Math.exp(-(37000 - 6600 * (Cse + s.C) / 2) / (1.987 * Tk)), v = (Cse - 0.35) / (Cse - s.C);
      for (const th of [2, 4, 6, 8, 12, 16, 24]) { const xe = v > 0 && v < 1 ? 2 * zInv(v) * Math.sqrt(D * th * 3600) * 1000 : NaN; X.row(["Хугацааны цуврал", sn(s), `${Math.round(Tk - 273.15)} °C, ${th} ц`, `erf 0.35 % C: ${nf(xe, 2)} мм`, `Харрис: ${nf(harris(th, Tk), 2)} мм`, `√t = ${nf(Math.sqrt(th), 2)}`]); }
      X.result("<b>Гүн ∝ √t:</b> хугацааг 4 дахин уртасгахад гүн 2 дахин л өснө. erf (0.35 % C) ба Харрисын (нийт гүн) ялгаа нь шалгуурын ялгаанаас."); }
    else if (sec === "nit") { const Tk = num(P.Tn, 480, 590, 520) + 273.15, KA = KAg(Tk), KE = KGe(Tk);
      for (const a of [0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8]) { const Kn = KnOf(a), ph = Kn < KA ? "a" : Kn < KE ? "g" : "e"; X.row(["Задралын цуврал", sn(steel()), `${Math.round(Tk - 273.15)} °C, α ${a * 100} %`, `K_N = ${nf(Kn, 3)}`, ph === "a" ? "давхаргагүй" : PHN[ph], `хил ${nf(KA, 3)} / ${nf(KE, 2)}`]); }
      X.result("<b>Лерерийн диаграмм:</b> задралын зэрэг α өсөхөд K_N буурна. γ′ нэг фазтай давхаргад K_N-ийг α/γ′ ба γ′/ε хилийн хооронд барина; давхаргагүй (ядаргааны эд анги) бол α/γ′ хилээс доош."); }
    else { const xt = num(P.xt, 0.5, 5, 2), D = num(P.D, 20, 120, 40);
      for (const f of [1, 3, 10, 30, 100, 200, 400]) { const dh = dHot(f), b = dh >= 1.2 * xt && dh <= 2.5 * xt; X.row(["Давтамжийн цуврал", `Ø${D} мм`, `${f} кГц`, `δ хүйтэн ${nf(dCold(f), 2)} / халуун ${nf(dh, 2)} мм`, `D/δ = ${nf(D / dh, 1)}`, b ? `${xt} мм-д тохирно` : dh < 1.2 * xt ? "хэт өндөр (гүн хүрэхгүй)" : "хэт бага (гүн хэт их)"]); }
      X.result("<b>Давтамж сонгох:</b> δ ∝ 1/√f; Кюри цэгээс (768 °C) дээш μr = 1 болж δ хэд дахин өснө. Хатуурах гүнд δ_халуун ≈ 1.2–2.5·x, D ≥ 4δ байх давтамжийг сонгоно."); }
  }

  let ldK = "";
  const I = {
    title: "Гадаргуун хатууруулалт: хийн цементжүүлэлт (нүүрстөрөгчийн потенциал, Фик, Харрис), азотжуулалт (K_N, Лерерийн диаграмм), индукцийн хатууруулалт (δ, давтамж, чадал)",
    goal: "Эндогазын <b>CO₂-оос нүүрстөрөгчийн потенциал C_p</b>-г тооцож, boost/diffuse цементжүүлэлтээр <b>0.35 % C-ийн гүнг</b> зорилтод хүргэх (FD шийд, erf, Харрисын √t-тэй харьцуулна); NH₃-ын задралаас <b>нитрлэх потенциал K_N</b>-г олж Лерерийн диаграммаар γ′ нэгдлийн давхарга, NHD-г төлөвлөх; " +
      "<b>нэвтрэх гүн δ = 503√(ρ/(μr·f))</b>-ээр индукцийн давтамж ба генераторын чадлыг сонгож, гадаргууг хэт халаахгүйгээр ISO 3754-ийн үр дүнтэй гүнд (DS) хүрэх.",
    kit: ["Босоо цементжүүлэх зуух (эндогаз + CH₄), IR хийн анализатор (CO, CO₂)", "Хонх азотжуулах реторт, NH₃ ротаметр, H₂ мэдрэгч", "Индукцийн машин: IGBT генератор 1–400 кГц, нэг ороодой индуктор, спрей цагираг", "Микрохатуулаг хэмжигч (HV0.5–HV1), металлографийн огтлол", "20MnCr5, 18CrNiMo7-6, 31CrMoV9, 34CrAlNi7-10, C45, 42CrMo4"],
    theory: "<p><b>Нүүрстөрөгчийн потенциал:</b> C + CO₂ ⇌ 2CO, K₁ = p²_CO/(p_CO₂·a_C), ΔG° = 170 700 − 174.5T Ж/моль; аустенит дахь идэвх lg a_C = 2300/T − 2.21 + 0.15·C + lg C (Гуннарсон). a_C ≥ 1 бол хөө тогтоно. Хайлштай ганд C_ган = C_p/q, lg q = 0.055Si − 0.013Mn − 0.040Cr + 0.014Ni − 0.013Mo.</p>" +
      "<p><b>Диффуз:</b> ∂C/∂t = ∂/∂x(D(C)·∂C/∂x), D = 0.47·e^(−1.6C)·e^(−(37000 − 6600C)/RT) см²/с (Тиббеттс); гадаргуу дээр J = β(C_p/q − C_s), β ≈ 1.25·10⁻⁷ м/с. Тогтмол C_s-д C(x,t) = C_s − (C_s − C₀)·erf(x/2√(Dt)). Харрис: гүн (мм) = 802.6√t / 10^(3722/T). Хатуурсан давхаргын гүн — 0.35 % C хүртэлх зай.</p>" +
      "<p><b>Азотжуулалт:</b> K_N = p_NH₃/p_H₂^1.5; α задралтай NH₃-д p_NH₃ = (1−α)/(1+α), p_H₂ = 1.5α/(1+α). Лерерийн диаграмм: K_N < хил α/γ′ — давхаргагүй; хилүүдийн хооронд γ′-Fe₄N; дээш нь ε-Fe₂₋₃N. Давхарга ∝ √t. Диффузийн бүс x = √(2D_N[N]_s t/ν[M]) (Вагнер), NHD = төв + 50 HV (DIN 50190-3). Хилүүдийн коэффициент — сургалтын ойролцоо.</p>" +
      "<p><b>Индукц:</b> δ = 503√(ρ/(μr·f)) м; хүйтэн ган ρ ≈ 0.21 мкОм·м, μr ≈ 16; Кюри (768 °C)-ээс дээш ρ ≈ 1.15 мкОм·м, μr = 1. Давтамж: δ_халуун ≈ (1.2–2.5)·x, D ≥ 4δ. η_эл = 1/(1 + (D_и/D)·√(ρ_Cu/(μr·ρ))). Халаалт — 1D дулааны тэгшитгэл, эх үүсвэр (2p/δ)·e^(−2x/δ); Ac₃ хурдан халаалтад ≈ Ac₃ + 80 °C. DS (ISO 3754) — 0.8·HV_s хүртэлх гүн.</p>",
    safety: "Эндогаз CO 20 %, H₂ 40 % — хортой, тэсрэмтгий: зуухыг 750 °C-ээс доош хийгээр бүү дүүргэ, N₂-оор цэвэрлэ, дөлний хөшиг, CO мэдрэгч ажиллаж байх. NH₃ — хортой, цочроогч: реторт, шугамын нягтыг шалга, хийн маск бэлэн. Индукцийн генератор — өндөр хүчдэл, хүчтэй соронзон орон: индуктор ажиллаж байхад гар, металл бөгж, цаг ойртуулахгүй, зүрхний аппараттай хүн ойртохгүй; индукторын усан хөргөлтгүйгээр асаахгүй.",
    steps: ["Эндогазын CO₂-оос C_p-г тооцож, boost/diffuse цементжүүлэлт явуулна", "0.35 % C гүнг зорилтод ±0.1 мм, гадаргын C-г 0.65–0.90 %-д хүргэнэ (хөөгүй)", "Азотжуулалтын K_N-г Лерерийн диаграммаар сонгож процесс явуулна", "γ′ нэг фазтай 4–12 мкм нэгдлийн давхарга ба NHD ≥ 0.3 мм авна", "Индукцийн давтамжийг δ_халуун = 1.2–2.5·x мужид сонгож халаана", "Гадаргыг 1100 °C-ээс хэтрүүлэхгүйгээр DS-г зорилтод ±15 %-д хүргэнэ"],
    params: [
      { k: "sec", n: "Процесс", opts: [["carb", "Хийн цементжүүлэлт (C_p, Фик)"], ["nit", "Хийн азотжуулалт (K_N, Лерер)"], ["ind", "Индукцийн хатууруулалт (δ, f, P)"]], v: "carb" },
      { k: "st", n: "Ган", opts: Object.keys(ST).map((k) => [k, ST[k].n]), v: "mc5" },
      { k: "Tc", n: "Цементжүүлэх T", u: "°C", min: 880, max: 980, step: 5, v: 930 },
      { k: "Cpb", n: "Boost C_p", u: "%", min: 0.7, max: 1.4, step: 0.05, v: 1.1 },
      { k: "tb", n: "Boost хугацаа", u: "ц", min: 0.5, max: 20, step: 0.5, v: 5 },
      { k: "Cpd", n: "Diffuse C_p", u: "%", min: 0.6, max: 1.1, step: 0.05, v: 0.8 },
      { k: "td", n: "Diffuse хугацаа", u: "ц", min: 0, max: 10, step: 0.5, v: 2 },
      { k: "cd", n: "Зорилтот гүн (0.35 % C)", u: "мм", min: 0.3, max: 2.5, step: 0.1, v: 1.0 },
      { k: "Tn", n: "Азотжуулах T", u: "°C", min: 480, max: 590, step: 5, v: 520 },
      { k: "ad", n: "NH₃-ын задрал α", u: "%", min: 10, max: 90, step: 1, v: 30 },
      { k: "tn", n: "Азотжуулах хугацаа", u: "ц", min: 2, max: 100, step: 1, v: 40 },
      { k: "f", n: "Индукцийн давтамж", u: "кГц", min: 1, max: 400, step: 1, v: 20 },
      { k: "Pg", n: "Генераторын чадал", u: "кВт", min: 10, max: 300, step: 5, v: 30 },
      { k: "th", n: "Халаах хугацаа", u: "с", min: 0.5, max: 10, step: 0.5, v: 2.5 },
      { k: "D", n: "Голын диаметр", u: "мм", min: 20, max: 120, step: 5, v: 40 },
      { k: "xt", n: "Зорилтот DS", u: "мм", min: 0.5, max: 5, step: 0.1, v: 2 },
    ],
    actions: [{ k: "run", n: "Цементжүүлэх (boost → diffuse)", pri: true, icon: "fire" }, { k: "ser", n: "Хугацааны цуврал (erf / Харрис)", icon: "list" }, { k: "clr", n: "Үр дүнг цэвэрлэх", icon: "reset" }],
    chart: { x: "x, мм", y: "C, %", type: "line", series: [{ n: "FD" }, { n: "erf" }, { n: "Өмнөх" }] },
    cols: ["Процесс", "Ган", "Горим", "Үр дүн 1", "Үр дүн 2", "Дүгнэлт"],
    view: { pos: [-0.4, 6.0, 12.6], target: [-0.6, 2.0, 0] },
    reset() { anim = -1; carbR = carbP = nitR = indR = indP = null; nits = []; hN = 0; show(); geom(); bandT(20); spray.visible = false; gear.position.y = 2.9; lid.position.y = 2.0; nGlow.emissiveIntensity = 0; lcdK = ""; lcd(); setChart(); X.result(null); dirty = true; },
    onParam(k) {
      if (k === "st") { carbR = nitR = indR = null; hN = 0; }
      show(); geom(); lcd(); setChart(); dirty = true;
      pitM.emissiveIntensity = sec === "carb" ? 0.3 + (num(P.Tc, 880, 980, 930) - 880) / 120 : 0.2;
      if (k === "sec") { const s = steel(); if (sec === "ind" && s.C < 0.35) X.note("Индукцийн хатууруулалтад C ≥ 0.35 % ган (C45, 42CrMo4) сонго.", true); else if (sec === "nit" && s.Cr + s.Al < 1) X.note("Азотжуулалтад нитрид үүсгэгчтэй ган (31CrMoV9, 34CrAlNi7-10) сонго.", true); else if (sec === "carb" && s.C >= 0.35) X.note("Цементжүүлэлтэд бага нүүрстөрөгчтэй ган (20MnCr5, 18CrNiMo7-6) сонго.", true); }
    },
    onAction(k) {
      if (k === "clr") { carbR = carbP = nitR = indR = indP = null; nits = []; hN = 0; setChart(); X.result(null); dirty = true; return; }
      if (anim >= 0) return;
      if (k === "ser") { series(); return; }
      if (k === "run") { if (sec === "ind") { indP = indR; indR = indCalc(true); } anim = 0; show(); }
    },
    tick(dt, t) {
      dt = clamp(fin(dt), 0, 0.05);
      if (anim >= 0) { anim += dt;
        if (sec === "carb") { gear.position.y = anim < 1.2 ? lerp(2.9, 1.2, ease(anim / 1.2)) : anim < 2.6 ? 1.2 : lerp(1.2, 2.9, ease((anim - 2.6) / 1.0)); lid.position.y = anim < 2.6 ? 2.6 : 2.0; pitM.emissiveIntensity = 1.4;
          if (anim > 3.6) { anim = -1; gear.position.y = 2.9; lid.position.y = 2.0; pitM.emissiveIntensity = 0.6; recCarb(); show(); } }
        else if (sec === "nit") { nGlow.emissiveIntensity = Math.min(1.2, anim); flt.position.y = 1.0 + 0.25 * (1 - num(P.ad, 10, 90, 30) / 100) + Math.sin(t * 9) * 0.02;
          if (anim > 3.0) { anim = -1; nGlow.emissiveIntensity = 0.3; recNit(); show(); } }
        else { const q = indR, hd = 2.2, u = clamp(anim / hd, 0, 1), th = q ? q.th : 1, hf = th / hT;
          if (!q) anim = 4;
          if (anim < hd) { const i = clamp(Math.round(u * hf * (NH - 1)), 0, Math.max(0, hN - 1)); bandT(hN ? hS[i] : 20); spray.visible = false; shaft.rotation.y += dt * 4; }
          else { const v = clamp((anim - hd) / 1.6, 0, 1), i = clamp(Math.round((hf + v * (1 - hf)) * (NH - 1)), 0, Math.max(0, hN - 1)); bandT(hN ? hS[i] : 20); spray.visible = v < 1; shaft.rotation.y += dt * 4;
            const r0 = rs() + 0.16, r1 = rs();
            for (let j = 0; j < WN; j++) { const ph = (wph[j] + t * 2.2) % 1, a = wph[j] * TAU * 13; wa[j * 3] = IX + Math.cos(a) * lerp(r0, r1, ph); wa[j * 3 + 1] = YC - 0.4 + ph * 0.38; wa[j * 3 + 2] = Math.sin(a) * lerp(r0, r1, ph); } wg.attributes.position.needsUpdate = true; }
          if (anim > hd + 1.7) { anim = -1; spray.visible = false; bandT(20); if (q) recInd(); show(); } }
      }
      const s2 = `${sec}|${anim >= 0}`; if (s2 !== lastS) { lastS = s2; dirty = true; }
      if (dirty && g8(dt)) drawScr();
    },
    read() {
      if (sec === "carb") { const q = carbR || carbCalc(false); return [["C_p,b → CO₂", nf(q.co2b, 3), "%"], ["0.35 % C гүн", carbR ? nf(q.x35, 2) : nf(q.xe, 2), "мм"], ["Харрис", nf(q.H, 2), "мм"]]; }
      if (sec === "nit") { const q = nitCalc(); return [["K_N", nf(q.Kn, 2), "атм⁻⁰·⁵"], ["Давхарга", q.ph === "a" ? "үгүй" : q.ph === "g" ? "γ′" : "ε + γ′"], ["NHD", nf(q.nhd, 2), "мм"]]; }
      const q = indR || indCalc(false); return [["δ хүйтэн / халуун", `${nf(q.dc, 2)} / ${nf(q.dh, 2)}`, "мм"], ["p", nf(q.p / 1e7, 2), "кВт/см²"], ["DS", indR ? nf(q.ds, 2) : "—", "мм"]];
    },
    busy: () => anim >= 0,
    snap: () => ({ c: !!carbR, n: !!nitR, i: !!indR, nits }),
    load(s) {
      if (!s || typeof s !== "object") return; const lk = JSON.stringify(s); if (lk === ldK) return; ldK = lk; anim = -1; spray.visible = false; bandT(20); show(); geom();
      nits = Array.isArray(s.nits) ? s.nits.slice(-20).filter((r) => Array.isArray(r)).map((r) => [num(r[0], 480, 590, 520), num(r[1], 0.01, 50, 1)]) : [];
      carbR = s.c ? carbCalc(true) : null; nitR = s.n ? nitCalc() : null; indR = s.i ? indCalc(true) : null; carbP = indP = null; lcdK = ""; lcd(); setChart(); dirty = true;
    },
    dispose() {},
  };
  return I;
};
/* ======================= phase — фазын тэнцвэрийн термодинамик: G(x) → нийтлэг шүргэгч, Шейл / Клайн–Курц, Fe–Cr–Ni гурвалсан огтлол ======================= */
M.phase = (X) => {
  const P = X.p, DSM = 9.6;
  // хоёрт системүүд: T_m (K); ΔS_m ≈ 9.6 Ж/(моль·K) (Ричардын дүрэм); Ω — регуляр уусмалын харилцан үйлчлэл (хэрэглэгч сонгоно)
  const SYS = { cuni: { n: "Cu–Ni (T_m 1085 / 1455 °C)", a: "Cu", b: "Ni", ta: 1357.8, tb: 1728.2 }, agcu: { n: "Ag–Cu (T_m 962 / 1085 °C)", a: "Ag", b: "Cu", ta: 1234.9, tb: 1357.8 }, gen: { n: "A–B (T_m 900 / 1200 °C)", a: "A", b: "B", ta: 1173.15, tb: 1473.15 } };
  const sys = () => SYS[opt(P.sys, SYS, "cuni")], oS = () => num(P.oS, -10, 40, 0) * 1000, oL = () => num(P.oL, -20, 20, 0) * 1000;
  const xl = (x) => x > 0 ? x * Math.log(x) : 0;
  const gL = (x, Tk, wL) => RGAS * Tk * (xl(x) + xl(1 - x)) + wL * x * (1 - x);
  const gS = (x, Tk, wS, s) => (1 - x) * DSM * (Tk - s.ta) + x * DSM * (Tk - s.tb) + RGAS * Tk * (xl(x) + xl(1 - x)) + wS * x * (1 - x);
  const NG = 241, gx = new Float64Array(NG), gm = new Float64Array(NG), gp = new Uint8Array(NG), hl = new Int32Array(NG);
  for (let i = 0; i < NG; i++) gx[i] = 0.0005 + 0.999 * i / (NG - 1);
  let hLiq = 0;
  // G_min(x)-ийн доод гүдгэр бүрхүүл (Эндрюгийн арга): алгассан хэсэг = нийтлэг шүргэгч → [x₁, x₂, фаз₁, фаз₂] (1 — хатуу α, 0 — шингэн L)
  function hullAt(Tk, wS, wL, s) {
    for (let i = 0; i < NG; i++) { const a = gS(gx[i], Tk, wS, s), b = gL(gx[i], Tk, wL); gm[i] = Math.min(a, b); gp[i] = a <= b ? 1 : 0; }
    let h = 0; for (let i = 0; i < NG; i++) { while (h >= 2) { const o = hl[h - 2], a = hl[h - 1]; if ((gx[a] - gx[o]) * (gm[i] - gm[o]) - (gm[a] - gm[o]) * (gx[i] - gx[o]) > 0) break; h--; } hl[h++] = i; }
    const ties = []; hLiq = 0; for (let j = 0; j < h; j++) { if (!gp[hl[j]]) hLiq++; if (j && hl[j] - hl[j - 1] > 2) ties.push([gx[hl[j - 1]], gx[hl[j]], gp[hl[j - 1]], gp[hl[j]]]); }
    return ties;
  }
  const phN = (p) => p ? "α" : "L";
  function stateAt(x0, Tk) { const s = sys(), ties = hullAt(Tk, oS(), oL(), s); for (const t of ties) if (x0 >= t[0] && x0 <= t[1]) { const f2 = (x0 - t[0]) / (t[1] - t[0]); return { two: true, t, f2, n: t[2] === t[3] ? (t[2] ? "α₁ + α₂" : "L₁ + L₂") : `${phN(t[2])} + ${phN(t[3])}` }; }
    const i = clamp(Math.round((x0 - 0.0005) / 0.999 * (NG - 1)), 0, NG - 1); return { two: false, n: gp[i] ? "α (хатуу уусмал)" : "L (шингэн)", ties }; }
  function diagram() {
    const s = sys(), wS = oS(), wL = oL(), hi = Math.max(s.ta, s.tb) + 60, lo = Math.max(300, Math.min(s.ta, s.tb) * 0.45), NT = 72, B = [[], [], []], lq = [];
    let TE = NaN, xE = NaN, prevL = true, prevX = [];
    for (let k = 0; k < NT; k++) {
      const Tk = hi - (hi - lo) * k / (NT - 1), Tc = +(Tk - 273.15).toFixed(1), ties = hullAt(Tk, wS, wL, s), xs = []; let gap = false;
      for (const [a, b, pa, pb] of ties) { if (pa !== pb) { const xq = pa ? b : a, xa = pa ? a : b; B[0].push([+(xq * 100).toFixed(2), Tc]); B[1].push([+(xa * 100).toFixed(2), Tc]); xs.push(xq); } else { B[2].push([+(a * 100).toFixed(2), Tc], [+(b * 100).toFixed(2), Tc]); if (pa) gap = true; } }
      const liq = hLiq > 0 || xs.length > 0;
      if (prevL && !liq && gap && !Number.isFinite(TE)) { let a = Tk, b = Tk + (hi - lo) / (NT - 1); for (let i = 0; i < 22; i++) { const m = (a + b) / 2; hullAt(m, wS, wL, s); if (hLiq > 0) b = m; else a = m; } TE = (a + b) / 2 - 273.15; xE = prevX.length ? prevX.reduce((p, q) => p + q, 0) / prevX.length : NaN; }
      prevL = liq; prevX = xs; lq.push(Tc);
    }
    const typ = Number.isFinite(TE) ? "эвтектик" : B[2].length ? "изоморф + задрал" : "изоморф (линз)";
    return { B, TE, xE, typ, Tcr: wS > 0 ? wS / (2 * RGAS) - 273.15 : NaN, hi: hi - 273.15, lo: lo - 273.15 };
  }

  /* ---- талсжилт: шулуун ликвидус T = T_m + m·C_L, C_S = k·C_L; Шейл C_L = C₀(1 − f_s)^(k−1); Клайн–Курц (буцах диффуз α) ---- */
  const ALY = {
    alcu: { n: "Al–Cu (2xxx, A206)", e: "Cu", tm: 660.3, k: 0.17, m: -3.38, ce: 33.2, te: 548, csm: 5.65, d0: 6.5e-5, q: 136000, c0: 4.5 },
    alsi: { n: "Al–Si (A356, 4xxx)", e: "Si", tm: 660.3, k: 0.131, m: -6.61, ce: 12.6, te: 577, csm: 1.65, d0: 2.02e-4, q: 136000, c0: 7 },
    almg: { n: "Al–Mg (5xxx)", e: "Mg", tm: 660.3, k: 0.50, m: -6.0, ce: 35, te: 450, csm: 17.4, d0: 1.24e-4, q: 130000, c0: 5 },
  };
  const aly = () => ALY[opt(P.al, ALY, "alcu")];
  function scheil() {
    const a = aly(), C0 = Math.min(num(P.c0, 0.5, 12, 4.5), a.ce * 0.9), cr = num(P.cr, 0.05, 100, 1), k = a.k, m = a.m, TL = a.tm + m * C0;
    const eqE = C0 > a.csm ? (C0 - a.csm) / (a.ce - a.csm) : 0, Tsol = C0 > a.csm ? a.te : a.tm + m * C0 / k, fE = Math.pow(a.ce / C0, 1 / (k - 1));
    const lam = 50 * Math.pow(cr, -1 / 3), tf = (TL - a.te) / cr, Ds = a.d0 * Math.exp(-a.q / (RGAS * ((TL + a.te) / 2 + 273.15)));
    const al = 4 * Ds * tf / (lam * 1e-6) ** 2, Om = al * (1 - Math.exp(-1 / al)) - 0.5 * Math.exp(-1 / (2 * al)), b = 1 - 2 * Om * k, fECK = clamp(1 - (1 - Math.pow(a.ce / C0, b / (k - 1))) / b, 0, 1);
    const eq = [], sc = [], ck = [], cs = [], cc = [];
    for (let i = 0; i <= 40; i++) { const CL = lerp(C0, Math.min(C0 / k, a.ce), i / 40); eq.push([+((CL - C0) / (CL * (1 - k))).toFixed(4), +(a.tm + m * CL).toFixed(2)]); }
    if (eqE > 0) eq.push([+(1 - eqE).toFixed(4), a.te], [1, a.te]);
    for (let i = 0; i <= 50; i++) { const fs = (1 - fE) * i / 50, CL = C0 * Math.pow(1 - fs, k - 1); sc.push([+fs.toFixed(4), +(a.tm + m * CL).toFixed(2)]); cs.push([+fs.toFixed(4), +(k * CL).toFixed(3)]); }
    sc.push([1, a.te]); cs.push([1 - fE + 1e-4, a.ce], [1, a.ce]);
    for (let i = 0; i <= 50; i++) { const fs = (1 - fECK) * i / 50, CL = C0 * Math.pow(Math.max(1e-9, 1 - b * fs), (k - 1) / b); ck.push([+fs.toFixed(4), +(a.tm + m * CL).toFixed(2)]); cc.push([+fs.toFixed(4), +(k * CL).toFixed(3)]); }
    ck.push([1, a.te]);
    const Th = a.te - 15, Dh = a.d0 * Math.exp(-a.q / (RGAS * (Th + 273.15))), th = Math.log(100) * (lam * 1e-6) ** 2 / (4 * Math.PI * Math.PI * Dh) / 3600;
    return { a, C0, cr, k, m, TL, Tsol, eqE, fE, fECK, lam, tf, Ds, al, Om, b, eq, sc, ck, cs, cc, SR: a.csm / (k * C0), Th, Dh, th };
  }

  /* ---- Fe–Cr–Ni изотерм огтлол (жин %): γ/(γ+α) ба α/(γ+α) хил, ижил индекстэй цэгүүд — холбох шугам (сургалтын ойролцоо) ---- */
  const TER = {
    "1100": { g: [[12, 0], [16, 3], [19.5, 6.5], [22, 9.5], [25, 13], [29, 18], [33, 24], [37, 31], [41, 39], [44, 47], [46.5, 53.5]], a: [[13.5, 0], [18, 1.2], [22, 2.3], [26, 3.2], [31, 4.0], [38, 4.8], [48, 5.5], [60, 6.0], [72, 6.2], [84, 6.2], [94, 6]] },
    "1300": { g: [[8, 0], [12, 3], [16, 6.5], [20, 10.5], [24, 15], [28, 20], [32, 26], [36, 33], [40, 41], [43, 49], [45, 55]], a: [[10, 0], [14, 1.6], [18, 3.0], [22, 4.3], [27, 5.6], [34, 6.8], [44, 7.8], [56, 8.4], [70, 8.6], [84, 8.4], [91, 9]] },
  };
  const NTL = 11, at = (arr, s) => { const u = clamp(s, 0, 1) * (NTL - 1), i = Math.min(NTL - 2, Math.floor(u)), f = u - i; return [lerp(arr[i][0], arr[i + 1][0], f), lerp(arr[i][1], arr[i + 1][1], f)]; };
  function inPoly(p, poly) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > p[1]) !== (yj > p[1]) && p[0] < (xj - xi) * (p[1] - yi) / (yj - yi) + xi) c = !c; } return c; }
  function ternAt(Cr, Ni, key) {
    const d = TER[key], two = d.g.concat(d.a.slice().reverse()), aP = d.a.concat([[100, 0]]), p = [Cr, Ni];
    if (inPoly(p, two)) { const side = (s) => { const g = at(d.g, s), a = at(d.a, s); return (a[0] - g[0]) * (Ni - g[1]) - (a[1] - g[1]) * (Cr - g[0]); };
      let lo = 0, hi = 1; const s0 = side(0); for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if ((side(m) > 0) === (s0 > 0)) lo = m; else hi = m; }
      const s = (lo + hi) / 2, g = at(d.g, s), a = at(d.a, s), L2 = (a[0] - g[0]) ** 2 + (a[1] - g[1]) ** 2, fa = clamp(((Cr - g[0]) * (a[0] - g[0]) + (Ni - g[1]) * (a[1] - g[1])) / Math.max(1e-9, L2), 0, 1);
      return { r: "γ + α", g, a, fa }; }
    return inPoly(p, aP) ? { r: "α (феррит)", fa: 1 } : { r: "γ (аустенит)", fa: 0 };
  }

  /* ---- 3D: G(x, T) гадаргуу (хатуу ба шингэн) + T-ийн огтлол, дендритын огтлол (коринг), Гиббсийн гурвалжин ---- */
  const GX0 = -7.2, GW = 4.2, NXs = 30, NZs = 20, Ys = (g) => 1.75 + g / 8000;
  function surf(hex) { const geo = new T.PlaneGeometry(1, 1, NXs, NZs), m = new T.Mesh(geo, own(X, hex, { op: 0.72, side: 2, r: 0.45 })); X.g.add(m); return m; }
  const sfS = surf("#3b82f6"), sfL = surf("#f97316"); X.tag(sfS, "G_α(x, T) — хатуу уусмалын Гиббсийн энерги"); X.tag(sfL, "G_L(x, T) — шингэний Гиббсийн энерги");
  X.add(X.box(GW + 0.4, 0.08, 3.0, "#1f2937"), GX0 + GW / 2, 0, 0);
  const slab = X.add(X.box(GW + 0.2, 2.8, 0.02, own(X, "#e2e8f0", { op: 0.18 })), GX0 + GW / 2, 0.2, 0);
  const cvS = pline(X, 61, "#93c5fd"), cvL = pline(X, 61, "#fdba74"), tng = pline(X, 8, "#22c55e", { seg: true });
  const bufS = [], bufL = []; for (let i = 0; i < 61; i++) { bufS.push([0, 0, 0]); bufL.push([0, 0, 0]); } const bufT = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]];
  X.label("x_B →", [GX0 + GW + 0.3, 0.3, 1.5]); X.label("T ↑ (ар тал руу)", [GX0 - 0.4, 0.3, -1.3]);
  // дендритын огтлол: 32×20 эс, гол ба хоёрдогч мөчрөөс зай → талсжих дараалал (f_i)
  const CW = 32, CH = 20, NC = CW * CH, CS = 0.11, DX0 = -1.75, cell = imesh(X, new T.BoxGeometry(CS * 0.96, CS * 0.96, 0.05), own(X, "#ffffff", { r: 0.5 }), NC), fI = new Float32Array(NC);
  X.tag(cell, "Дендритын огтлол: эс бүрийн өнгө — хатуурах үеийн найрлага C_S (коринг), хар — эвтектик");
  { const dd = []; for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) { let best = 1e9; for (const tx of [8, 24]) { best = Math.min(best, Math.abs(i - tx)); for (let y = 1.5; y < CH; y += 3) { const dxx = clamp(i, tx - 6, tx + 6) - i, dyy = y - j; best = Math.min(best, Math.hypot(dxx, dyy) * 1.05); } } dd.push([best + ((i * 7 + j * 13) % 5) * 0.03, j * CW + i]); }
    dd.sort((p, q) => p[0] - q[0]); dd.forEach((p, r) => { fI[p[1]] = (r + 0.5) / NC; }); }
  fillC(cell, NC, X.col("#7c2d12")); for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) put(cell, j * CW + i, DX0 + (i + 0.5) * CS, 0.75 + (j + 0.5) * CS, 0.3); upd(cell);
  X.add(X.rbox(CW * CS + 0.3, CH * CS + 0.3, 0.1, 0.04, "#334155", { r: 0.5 }), DX0 + CW * CS / 2, 0.6, 0.22); X.add(X.box(1.6, 0.6, 0.8, "#475569"), DX0 + CW * CS / 2, 0, 0.3);
  const segC = pal(X, ["#1d4ed8", "#22d3ee", "#facc15", "#dc2626"]), liqC = X.col("#7c2d12"), eutC = X.col("#111827");
  // Гиббсийн гурвалжин (Fe зүүн доор, Ni баруун доор, Cr дээр)
  const [tcv, tcx] = canvas(512, 512), ttex = ctex(tcv), tri = new T.Group();
  tri.add(new T.Mesh(new T.PlaneGeometry(2.9, 2.9), new T.MeshBasicMaterial({ map: ttex, transparent: true, toneMapped: false, side: T.DoubleSide })));
  const pin = new T.Mesh(new T.SphereGeometry(0.07, 16, 12), own(X, "#facc15", { e: "#facc15", ei: 0.6 })); tri.add(pin); X.add(tri, 4.9, 2.05, 0.2); tri.rotation.x = -0.32;
  X.add(X.box(0.12, 1.2, 0.12, "#475569"), 4.9, 0, -0.1); X.add(X.box(1.8, 0.1, 0.9, "#334155"), 4.9, 0, 0); X.tag(tri.children[0], "Fe–Cr–Ni изотерм огтлол (Гиббсийн гурвалжин, жин %)");
  const pnl = panel(X, 5.0, 2.8, -0.6, 0, -2.7, { y0: 3.3, tag: "Фазын тэнцвэрийн тооцооны дэлгэц" });
  const tXY = (Cr, Ni) => [(Ni + Cr / 2) / 100, Cr / 100 * 0.8660254];

  let sec = "gibbs", dg = null, sh = null, shN = 0, tn = [], anim = -1, scanT = NaN, dirty = true, lastS = "", surfK = "", triK = "", crs = {};
  const g8 = gate(8), g15 = gate(15), g6 = gate(6);
  const Tsel = () => num(P.Tg, 400, 1600, 1280) + 273.15, x0 = () => num(P.x0, 0, 100, 50) / 100;
  const zOf = (Tk, d) => lerp(1.3, -1.3, clamp((Tk - 273.15 - d.lo) / (d.hi - d.lo), 0, 1));
  const rng0 = () => { const s = sys(); return { hi: Math.max(s.ta, s.tb) + 60 - 273.15, lo: Math.max(300, Math.min(s.ta, s.tb) * 0.45) - 273.15 }; };
  function buildSurf() {
    const s = sys(), wS = oS(), wL = oL(), k = `${opt(P.sys, SYS, "cuni")}|${wS}|${wL}`; if (k === surfK) return; surfK = k; const d = rng0();
    for (const [m, f] of [[sfS, (x, Tk) => gS(x, Tk, wS, s)], [sfL, (x, Tk) => gL(x, Tk, wL)]]) { const pos = m.geometry.attributes.position;
      for (let iz = 0; iz <= NZs; iz++) for (let ix = 0; ix <= NXs; ix++) { const x = 0.002 + 0.996 * ix / NXs, Tc = lerp(d.hi, d.lo, iz / NZs), i = iz * (NXs + 1) + ix; pos.setXYZ(i, GX0 + x * GW, Ys(f(x, Tc + 273.15)), zOf(Tc + 273.15, d)); }
      pos.needsUpdate = true; m.geometry.computeVertexNormals(); m.geometry.computeBoundingSphere(); }
  }
  function slice(Tk) {
    const s = sys(), wS = oS(), wL = oL(), d = rng0(), z = zOf(Tk, d); slab.position.z = z;
    for (let i = 0; i < 61; i++) { const x = 0.002 + 0.996 * i / 60, a = bufS[i], b = bufL[i]; a[0] = b[0] = GX0 + x * GW; a[2] = b[2] = z + 0.01; a[1] = Ys(gS(x, Tk, wS, s)); b[1] = Ys(gL(x, Tk, wL)); }
    cvS.set(bufS); cvL.set(bufL); const ties = hullAt(Tk, wS, wL, s); let n = 0;
    for (const t of ties) { if (n > 6) break; const ya = Ys(t[2] ? gS(t[0], Tk, wS, s) : gL(t[0], Tk, wL)), yb = Ys(t[3] ? gS(t[1], Tk, wS, s) : gL(t[1], Tk, wL)); bufT[n][0] = GX0 + t[0] * GW; bufT[n][1] = ya; bufT[n][2] = z + 0.02; bufT[n + 1][0] = GX0 + t[1] * GW; bufT[n + 1][1] = yb; bufT[n + 1][2] = z + 0.02; n += 2; }
    for (let i = n; i < 8; i++) { bufT[i][0] = GX0; bufT[i][1] = -5; bufT[i][2] = 0; } tng.set(bufT);
  }
  function colorCells(fs, sch, done) {
    if (!sch) { for (let i = 0; i < NC; i++) cell.setColorAt(i, liqC); upd(cell); return; }
    const lo = sch.k * sch.C0, hi = sch.a.csm, fe = 1 - sch.fECK, b = sch.b, kk = sch.k;
    for (let i = 0; i < NC; i++) { const f = fI[i]; if (f > fs) { cell.setColorAt(i, liqC); continue; } if (f > fe && done) { cell.setColorAt(i, eutC); continue; }
      const CL = sch.C0 * Math.pow(Math.max(1e-9, 1 - b * Math.min(f, fe)), (kk - 1) / b); cell.setColorAt(i, segC(clamp((kk * CL - lo) / Math.max(1e-6, hi - lo), 0, 1))); }
    upd(cell);
  }
  function drawTri() {
    const key = `${opt(P.Tt, TER, "1100")}|${P.cr2}|${P.ni}`; if (key === triK) return; triK = key;
    const c = tcx, S = 512, m = 40, w = S - 2 * m, h = w * 0.8660254, y0 = S - 70, d = TER[opt(P.Tt, TER, "1100")], toP = (Cr, Ni) => { const [u, v] = tXY(Cr, Ni); return [m + u * w, y0 - v / 0.8660254 * h]; };
    c.clearRect(0, 0, S, S); c.fillStyle = "rgba(15,23,42,0.88)"; c.fillRect(0, 0, S, S);
    const path = (pts) => { c.beginPath(); pts.forEach((p, i) => { const q = toP(p[0], p[1]); if (i) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); }); };
    path([[0, 0], [100, 0], [0, 100]]); c.closePath(); c.fillStyle = "#dbeafe"; c.fill();
    path(d.a.concat([[100, 0]])); c.closePath(); c.fillStyle = "#fde68a"; c.fill();
    path(d.g.concat(d.a.slice().reverse())); c.closePath(); c.fillStyle = "#bbf7d0"; c.fill();
    c.strokeStyle = "rgba(51,65,85,0.35)"; c.lineWidth = 1; for (let v = 10; v < 100; v += 10) { path([[v, 0], [v, 100 - v]]); c.stroke(); path([[0, v], [100 - v, v]]); c.stroke(); path([[v, 100 - v], [0, 100 - v]]); c.stroke(); }
    c.strokeStyle = "#15803d"; c.lineWidth = 1.5; for (let i = 0; i < NTL; i++) { path([d.g[i], d.a[i]]); c.stroke(); }
    c.strokeStyle = "#0f172a"; c.lineWidth = 2.5; path([[0, 0], [100, 0], [0, 100]]); c.closePath(); c.stroke();
    const Cr = num(P.cr2, 0, 60, 18), Ni = Math.min(num(P.ni, 0, 60, 8), 100 - Cr), r = ternAt(Cr, Ni, opt(P.Tt, TER, "1100")), q = toP(Cr, Ni);
    if (r.g) { c.strokeStyle = "#dc2626"; c.lineWidth = 3.5; path([r.g, r.a]); c.stroke(); }
    c.fillStyle = "#dc2626"; c.beginPath(); c.arc(q[0], q[1], 7, 0, TAU); c.fill();
    txt(c, "Fe", m - 6, y0 + 22, { f: F(22, 800), c: "#f8fafc", a: "center" }); txt(c, "Ni", m + w + 6, y0 + 22, { f: F(22, 800), c: "#f8fafc", a: "center" }); txt(c, "Cr", m + w / 2, y0 - h - 18, { f: F(22, 800), c: "#f8fafc", a: "center" });
    const pg = toP(10, 40), pa = toP(70, 3), pm = toP(32, 8); txt(c, "γ", pg[0], pg[1], { f: F(28, 800), c: "#1d4ed8", a: "center" }); txt(c, "α", pa[0], pa[1] - 14, { f: F(28, 800), c: "#b45309", a: "center" }); txt(c, "γ+α", pm[0] + 10, pm[1] - 26, { f: F(20, 800), c: "#15803d", a: "center" });
    txt(c, `${opt(P.Tt, TER, "1100")} °C · Fe–${nf(Cr, 1)}Cr–${nf(Ni, 1)}Ni`, S / 2, 24, { f: F(20, 800), c: "#fde68a", a: "center" }); ttex.needsUpdate = true;
    const [u, v] = tXY(Cr, Ni); pin.position.set((m + u * w) / S * 2.9 - 1.45, 1.45 - (y0 - v / 0.8660254 * h) / S * 2.9, 0.05);
  }
  function show() {
    sec = opt(P.sec, { gibbs: 1, scheil: 1, tern: 1 }, "gibbs"); X.look(sec === "gibbs" ? [-5.0, 1.6, 0] : sec === "scheil" ? [0.0, 1.6, 0.2] : [4.9, 1.9, 0.2]);
    X.act("run", { disabled: anim >= 0, n: sec === "gibbs" ? "Диаграмм байгуулах (T-ээр гүйлгэх)" : sec === "scheil" ? "Талсжуулах (Шейл / тэнцвэр / Клайн–Курц)" : "Цэгийг шинжлэх (холбох шугам)" });
    X.act("aux", { disabled: anim >= 0, n: sec === "gibbs" ? "T-д нийтлэг шүргэгч бүртгэх" : sec === "scheil" ? "Нэгэн төрөлжүүлэх хугацаа" : "Изоплет хүснэгт (Ni тогтмол)" });
  }
  function setChart() {
    if (sec === "gibbs") { const s = sys(), d = dg || rng0(), Tq = Tsel() - 273.15;
      X.chartCfg({ x: `x_${s.b}, ат. %`, y: "Температур, °C", type: "scatter", series: [{ n: "Ликвидус", c: "#dc2626" }, { n: "Солидус", c: "#2563eb" }, { n: "Задралын хил (сольвус)", c: "#7c3aed" }], xr: [0, 100], yr: [Math.floor(d.lo / 50) * 50, Math.ceil(d.hi / 50) * 50], lines: [{ y: Tq, n: "T", c: "#16a34a" }, { x: x0() * 100, n: "x₀", c: "#f59e0b" }].concat(dg && Number.isFinite(dg.TE) ? [{ y: +dg.TE.toFixed(1), n: "T_E", c: "#0f172a" }] : []) });
      if (dg) { const n = anim >= 0 ? clamp(Math.round(anim / 3 * 72), 0, 72) : 72, cut = (arr) => arr.filter((p) => p[1] >= dg.hi - (dg.hi - dg.lo) * n / 71 - 0.05); dg.B.forEach((b, i) => X.plotSet(i, cut(b))); } else for (let i = 0; i < 3; i++) X.plotSet(i, []); }
    else if (sec === "scheil") { const q = sh || scheil(), u = anim >= 0 ? clamp(anim / 3, 0, 1) : 1, cut = (arr) => sh ? arr.filter((p) => p[0] <= u + 1e-6) : [];
      X.chartCfg({ x: "Хатуу фазын хувь f_s", y: "Температур, °C", type: "line", series: [{ n: "Тэнцвэрт (хөшүүрэг)", c: "#16a34a" }, { n: "Шейл", c: "#dc2626" }, { n: `Клайн–Курц (${nf(q.cr, 2)} K/с)`, c: "#2563eb" }], xr: [0, 1], yr: [Math.floor((q.a.te - 20) / 10) * 10, Math.ceil((q.a.tm + 5) / 10) * 10], lines: [{ y: q.a.te, n: "T_E", c: "#64748b" }] });
      X.plotSet(0, cut(q.eq)); X.plotSet(1, cut(q.sc)); X.plotSet(2, cut(q.ck)); }
    else { const Ni = num(P.ni, 0, 60, 8), s1 = [], s2 = []; for (let Cr = 0; Cr <= Math.min(60, 100 - Ni); Cr += 1) { s1.push([Cr, +(ternAt(Cr, Ni, "1100").fa * 100).toFixed(1)]); s2.push([Cr, +(ternAt(Cr, Ni, "1300").fa * 100).toFixed(1)]); }
      X.chartCfg({ x: `Cr, жин % (Ni = ${nf(Ni, 1)} %)`, y: "Ферритийн (α) хувь, %", type: "line", series: [{ n: "1100 °C", c: "#2563eb" }, { n: "1300 °C", c: "#dc2626" }], xr: [0, 60], yr: [0, 100], lines: [{ x: num(P.cr2, 0, 60, 18), n: "хайлш", c: "#f59e0b" }, { y: 50, n: "дуплекс 50/50", c: "#16a34a" }] });
      X.plotSet(0, s1); X.plotSet(1, s2); }
  }
  function drawScr() {
    dirty = false;
    pnl.scr.set((c, W, H) => {
      if (sec === "gibbs") { const s = sys(), Tk = anim >= 0 && Number.isFinite(scanT) ? scanT : Tsel(), wS = oS(), wL = oL(), a = [], b = []; let lo = 1e9, hi = -1e9;
        for (let i = 0; i <= 80; i++) { const x = 0.002 + 0.996 * i / 80, u = gS(x, Tk, wS, s) / 1000, v = gL(x, Tk, wL) / 1000; a.push([x * 100, u]); b.push([x * 100, v]); lo = Math.min(lo, u, v); hi = Math.max(hi, u, v); }
        const A = axes(c, 90, 70, W * 0.46, H - 150, [0, 100], [Math.floor(lo) - 0.5, Math.ceil(hi) + 0.5], { nx: 5, ny: 4, dx: 0, dy: 1, xl: `x_${s.b}, ат. %`, yl: `G, кЖ/моль · ${nf(Tk - 273.15, 0)} °C` });
        poly(c, a, A, "#60a5fa", 3); poly(c, b, A, "#fb923c", 3); const ties = hullAt(Tk, wS, wL, s), st = stateAt(x0(), Tk);
        for (const t of ties) poly(c, [[t[0] * 100, (t[2] ? gS(t[0], Tk, wS, s) : gL(t[0], Tk, wL)) / 1000], [t[1] * 100, (t[3] ? gS(t[1], Tk, wS, s) : gL(t[1], Tk, wL)) / 1000]], A, "#22c55e", 4);
        poly(c, [[x0() * 100, Math.floor(lo) - 0.5], [x0() * 100, Math.ceil(hi) + 0.5]], A, "#f59e0b", 2, [5, 5]); txt(c, "ГИББСИЙН ЭНЕРГИ → НИЙТЛЭГ ШҮРГЭГЧ", 22, 30, { f: F(24, 800), c: "#93c5fd" });
        const R = [["Ω_α / Ω_L", `${nf(wS / 1000, 1)} / ${nf(wL / 1000, 1)} кЖ/моль`], ["x₀ дахь төлөв", st.n, "#fde68a"]];
        if (st.two) R.push([`${phN(st.t[2])}${st.t[2] === st.t[3] ? "₁" : ""} найрлага`, `${nf(st.t[0] * 100, 1)} ат. %`], [`${phN(st.t[3])}${st.t[2] === st.t[3] ? "₂" : ""} найрлага`, `${nf(st.t[1] * 100, 1)} ат. %`], ["Хувь (2-р фаз)", `${nf(st.f2 * 100, 1)} %`]);
        if (dg) R.push(["Диаграмм", dg.typ, "#c4b5fd"], ["T_E / x_E", Number.isFinite(dg.TE) ? `${nf(dg.TE, 0)} °C / ${nf(dg.xE * 100, 1)} %` : "—"]);
        if (wS > 0) R.push(["T_кр = Ω/2R (хатуу)", `${nf(wS / (2 * RGAS) - 273.15, 0)} °C`]);
        board(c, W, H, `${nf(Tk - 273.15, 0)} °C-ийн тэнцвэр`, R, { x0: W * 0.58, x1: W * 0.77, w: W, lh: 44, fs: 19, y0: 90, ts: 22 }); }
      else if (sec === "scheil") { const q = sh || scheil(), A = axes(c, 90, 70, W * 0.42, H - 150, [0, 1], [0, Math.ceil(q.a.csm * 1.25)], { nx: 4, ny: 4, dx: 1, dy: 1, xl: "f_s (дендритын төвөөс)", yl: `C_S, жин % ${q.a.e}` });
        if (sh) { const u = anim >= 0 ? clamp(anim / 3, 0, 1) : 1; poly(c, q.cs.filter((p) => p[0] <= u), A, "#f87171", 3); poly(c, q.cc.filter((p) => p[0] <= u), A, "#60a5fa", 3); poly(c, [[0, q.C0], [1, q.C0]], A, "#22c55e", 2, [6, 5]); poly(c, [[0, q.a.csm], [1, q.a.csm]], A, "#94a3b8", 2, [3, 5]); }
        else txt(c, "талсжуулаагүй", 90 + W * 0.21, H / 2, { f: F(18, 700), c: "#94a3b8", a: "center" });
        board(c, W, H, `ТАЛСЖИЛТ · ${q.a.n.split(" (")[0]}-${nf(q.C0, 1)}`, [["k / m_L", `${q.k} / ${q.m} K/%`], ["T_L / T_sol", `${nf(q.TL, 1)} / ${nf(q.Tsol, 1)} °C`], ["Эвтектик тэнцв./Шейл", `${nf(q.eqE * 100, 1)} / ${nf(q.fE * 100, 1)} %`, "#fde68a"],
          ["Клайн–Курц α / эвт.", `${nf(q.al, 3)} / ${nf(q.fECK * 100, 1)} %`, "#93c5fd"], ["λ₂ (SDAS) / t_f", `${nf(q.lam, 1)} мкм / ${nf(q.tf, 0)} с`], ["Сегрегацийн харьцаа", `${nf(q.SR, 1)}`], [`Нэгэн төрөлж. ${nf(q.Th, 0)} °C`, `${nf(q.th, 1)} ц`, "#c4b5fd"]], { x0: W * 0.55, x1: W * 0.78, w: W, lh: 50, fs: 19, y0: 92, ts: 22 }); }
      else { const Cr = num(P.cr2, 0, 60, 18), Ni = Math.min(num(P.ni, 0, 60, 8), 100 - Cr), key = opt(P.Tt, TER, "1100"), r = ternAt(Cr, Ni, key), R = [["Хайлш (жин %)", `Fe–${nf(Cr, 1)}Cr–${nf(Ni, 1)}Ni (Fe ${nf(100 - Cr - Ni, 1)})`], ["Температур", `${key} °C`], ["Фазын муж", r.r, "#fde68a"]];
        if (r.g) R.push(["γ найрлага (холбох шугам)", `${nf(r.g[0], 1)} Cr · ${nf(r.g[1], 1)} Ni`], ["α найрлага", `${nf(r.a[0], 1)} Cr · ${nf(r.a[1], 1)} Ni`], ["f_α / f_γ", `${nf(r.fa * 100, 1)} / ${nf((1 - r.fa) * 100, 1)} %`, r.fa >= 0.4 && r.fa <= 0.6 ? "#86efac" : "#c4b5fd"]);
        else R.push(["f_α", `${nf(r.fa * 100, 0)} %`]);
        board(c, W, H, "Fe–Cr–Ni ИЗОТЕРМ ОГТЛОЛ (ГИББСИЙН ГУРВАЛЖИН)", R, { x1: W * 0.45, lh: 54, fs: 22 }); txt(c, "Хилүүд — сургалтын ойролцоо (ASM-ийн огтлолд үндэслэв)", 22, H - 24, { f: F(16, 600), c: "#64748b" }); }
    });
  }
  function recTan() {
    const Tk = Tsel(), st = stateAt(x0(), Tk), s = sys();
    X.row(["Шүргэгч", `${s.a}–${s.b}, Ω_α ${nf(oS() / 1000, 1)} / Ω_L ${nf(oL() / 1000, 1)}`, `${nf(Tk - 273.15, 0)} °C, x₀ ${nf(x0() * 100, 0)} %`, st.n, st.two ? `${nf(st.t[0] * 100, 1)} ↔ ${nf(st.t[1] * 100, 1)} ат. %` : "нэг фаз", st.two ? `2-р фаз ${nf(st.f2 * 100, 1)} %` : "—"]);
    X.step(0); X.result(`<b>${nf(Tk - 273.15, 0)} °C:</b> G_α ба G_L-ийн доод гүдгэр бүрхүүл → ${st.two ? `нийтлэг шүргэгч ${nf(st.t[0] * 100, 1)} ба ${nf(st.t[1] * 100, 1)} ат. %-д шүргэнэ: x₀ = ${nf(x0() * 100, 0)} % нь <b>${st.n}</b> (химийн потенциал хоёр фазад тэнцүү, μ_A^α = μ_A^L, μ_B^α = μ_B^L).` : `x₀ нь <b>${st.n}</b> — нэг фаз.`}`);
  }
  function finDiag() {
    const d = dg; X.row(["Диаграмм", `${sys().a}–${sys().b}`, `Ω_α ${nf(oS() / 1000, 1)}, Ω_L ${nf(oL() / 1000, 1)} кЖ/моль`, d.typ, Number.isFinite(d.TE) ? `T_E ${nf(d.TE, 0)} °C, x_E ${nf(d.xE * 100, 1)} %` : "—", Number.isFinite(d.Tcr) ? `T_кр ${nf(d.Tcr, 0)} °C` : "Ω_α ≤ 0"]);
    X.step(1); X.result(`<b>Байгуулсан диаграмм — ${d.typ}.</b> T бүрд G_α, G_L-ийн доод гүдгэр бүрхүүлийн «гүүр» (нийтлэг шүргэгч)-ийн үзүүрүүд ликвидус, солидус, сольвусыг өгнө. ${Number.isFinite(d.TE) ? `Эвтектик ${nf(d.TE, 0)} °C, ${nf(d.xE * 100, 1)} ат. %. ` : ""}Ω_α > 0 өсөхөд хатуу уусмалд задралын муж (T_кр = Ω/2R) үүсэж, солидустай огтлолцоход эвтектик болно; Ω_L < 0 шингэнийг тогтворжуулж ликвидусыг доошлуулна.`);
    setChart(); dirty = true;
  }
  function finSch() {
    const q = sh; crs[nf(q.cr, 2)] = 1;
    X.row(["Талсжилт", `${q.a.n.split(" (")[0]}-${nf(q.C0, 1)} %`, `${nf(q.cr, 2)} K/с, λ₂ ${nf(q.lam, 0)} мкм`, `эвтектик: тэнцв. ${nf(q.eqE * 100, 1)} / Шейл ${nf(q.fE * 100, 1)} / CK ${nf(q.fECK * 100, 1)} %`, `C_S ${nf(q.k * q.C0, 2)} → ${q.a.csm} %`, `нэгэн төрөлж. ${nf(q.th, 1)} ц`]);
    X.step(2); if (Object.keys(crs).length >= 2) X.step(3);
    X.result(`<b>${q.a.n}, C₀ = ${nf(q.C0, 1)} %:</b> тэнцвэрт талсжилтад ${q.eqE > 0 ? `${nf(q.eqE * 100, 1)} % эвтектик` : `${nf(q.Tsol, 0)} °C-д бүрэн хатуурч эвтектик үүсэхгүй`}; Шейлээр (хатууд диффузгүй) C_L эвтектикт хүрч <b>${nf(q.fE * 100, 1)} % тэнцвэргүй эвтектик</b> үлдэнэ. ` +
      `${nf(q.cr, 2)} K/с-д λ₂ ≈ ${nf(q.lam, 0)} мкм, t_f ≈ ${nf(q.tf, 0)} с, α = ${nf(q.al, 3)} → Клайн–Курц ${nf(q.fECK * 100, 1)} %. Дендритын төв ${nf(q.k * q.C0, 2)} %, зах ${q.a.csm} % (коринг, харьцаа ${nf(q.SR, 1)}). ${nf(q.Th, 0)} °C-д (T_E-ээс доош — эвтектик хайлахаас сэргийлнэ) нэгэн төрөлжүүлэх ≈ ${nf(q.th, 1)} ц.`);
    setChart(); dirty = true;
  }
  function recTern() {
    const Cr = num(P.cr2, 0, 60, 18), Ni = Math.min(num(P.ni, 0, 60, 8), 100 - Cr), key = opt(P.Tt, TER, "1100"), r = ternAt(Cr, Ni, key); tn.push([Cr, Ni, key]); if (tn.length > 20) tn.shift();
    X.row(["Гурвалсан", `Fe–${nf(Cr, 1)}Cr–${nf(Ni, 1)}Ni`, `${key} °C`, r.r, r.g ? `γ ${nf(r.g[0], 1)}Cr–${nf(r.g[1], 1)}Ni · α ${nf(r.a[0], 1)}Cr–${nf(r.a[1], 1)}Ni` : "—", `f_α ${nf(r.fa * 100, 1)} %`]);
    if (r.g) X.step(4); if (r.g && key === "1100" && r.fa >= 0.4 && r.fa <= 0.6) X.step(5);
    X.result(`<b>${key} °C, Fe–${nf(Cr, 1)}Cr–${nf(Ni, 1)}Ni:</b> ${r.g ? `хайлшийн цэгийг дайрсан холбох шугам γ (${nf(r.g[0], 1)} Cr, ${nf(r.g[1], 1)} Ni) ба α (${nf(r.a[0], 1)} Cr, ${nf(r.a[1], 1)} Ni)-г холбоно; шугамын дагуух хөшүүргээр <b>α ${nf(r.fa * 100, 1)} %</b>, γ ${nf((1 - r.fa) * 100, 1)} %. Cr α-д, Ni γ-д баяждаг тул холбох шугам налуу.` : `<b>${r.r}</b> — нэг фазын муж.`} ${key === "1300" ? "1300 °C-д α-ийн муж томордог — гагнуурын δ-феррит үүний улмаас." : ""}`);
    dirty = true;
  }

  let ldK = "";
  const I = {
    title: "Фазын тэнцвэрийн термодинамик: регуляр уусмалын G(x)-ээс нийтлэг шүргэгчээр диаграмм байгуулах, Шейлийн тэнцвэргүй талсжилт ба коринг, Fe–Cr–Ni гурвалсан изотерм огтлол",
    goal: "Регуляр уусмалын <b>Гиббсийн энергийн муруйнуудаас</b> (Ω_α, Ω_L) доод гүдгэр бүрхүүл буюу <b>нийтлэг шүргэгчээр</b> хоёрт фазын диаграммыг T-ээр гүйлгэн байгуулах; Al хайлшийн талсжилтыг <b>тэнцвэрт, Шейлийн ба Клайн–Курцын</b> загвараар харьцуулж тэнцвэргүй эвтектик, коринг, нэгэн төрөлжүүлэх хугацааг тооцох; " +
      "<b>Fe–Cr–Ni изотерм огтлолд</b> (Гиббсийн гурвалжин) холбох шугамаар зэвэрдэггүй гангийн γ/α фазын найрлага, хувийг олох.",
    kit: ["Термодинамик тооцооны програм (регуляр уусмал, CALPHAD-ийн зарчим)", "Al–Cu, Al–Si, Al–Mg цутгамал дээж, SDAS хэмжих металлограф", "Нэгэн төрөлжүүлэх зуух (±3 °C)", "Fe–Cr–Ni изотерм огтлолын атлас (ASM)", "EDS/WDS бичил шинжилгээ (коринг хэмжих)"],
    theory: "<p><b>Регуляр уусмал:</b> G_φ = (1−x)G°_A,φ + xG°_B,φ + RT[x ln x + (1−x) ln(1−x)] + Ω_φ x(1−x); G°_α − G°_L = ΔS_m(T − T_m), ΔS_m ≈ 9.6 Ж/(моль·K). Тэнцвэрт фазууд — G-ийн доод гүдгэр бүрхүүл (нийтлэг шүргэгч: μ_A, μ_B хоёр фазад тэнцүү). Ω > 0 бол задрал, T_кр = Ω/2R. Жишээ: Ag–Cu-д Ω_α ≈ 35, Ω_L ≈ 15 кЖ/моль үед T_E ≈ 785 °C (бодит 779 °C).</p>" +
      "<p><b>Шейл:</b> C_S = kC₀(1 − f_s)^(k−1) (хатууд диффузгүй, шингэнд бүрэн холилдоно); эвтектикийн хувь f_E = (C_E/C₀)^(1/(k−1)). <b>Клайн–Курц:</b> C_L = C₀[1 − (1 − 2Ω′k)f_s]^((k−1)/(1−2Ω′k)), Ω′ = α(1 − e^(−1/α)) − ½e^(−1/2α), α = 4D_s t_f/λ₂². λ₂ ≈ 50·Ṫ^(−1/3) мкм (Al, сургалтын). Нэгэн төрөлжүүлэлт: δ = exp(−4π²Dt/λ₂²).</p>" +
      "<p><b>Гурвалсан систем:</b> Гиббсийн гурвалжинд оройнууд цэвэр элемент; хоёр фазын мужид хайлшийн цэгийг дайрах холбох шугам фазуудын найрлагыг, шугамын дагуух хөшүүрэг хувийг өгнө. Fe–Cr–Ni-д Cr α (феррит)-г, Ni γ (аустенит)-г тогтворжуулна; дуплекс ган ≈ 50/50.</p>",
    safety: "Хайлмал Al (700 °C) — хуурай хэрэгсэл, урьдчилан халаасан хэв; чийг хайлмалд орвол тэсэрнэ. Нүүрний хамгаалалт, дулааны бээлий, гутал. Нэгэн төрөлжүүлэх зуухны T-г T_E-ээс доош барина (эвтектик хайлж дээж эвдэрнэ). Сийлбэрийн HF, Келлерийн уусмал — хий сорогчтой, неопрен бээлийтэй.",
    steps: ["Ω_α, Ω_L-г сонгож T-д нийтлэг шүргэгчээр тэнцвэрт фазуудыг олно", "T-ээр гүйлгэж фазын диаграмм (ликвидус, солидус, сольвус) байгуулна", "Al хайлшийг талсжуулж тэнцвэрт, Шейл, Клайн–Курцыг харьцуулна", "Хоёр өөр хөргөлтийн хурдаар SDAS ба буцах диффузийн нөлөөг үнэлнэ", "Гиббсийн гурвалжинд холбох шугамаар γ/α найрлага, хувийг олно", "1100 °C-д α 40–60 % (дуплекс) өгөх Cr–Ni найрлагыг олно"],
    params: [
      { k: "sec", n: "Хэсэг", opts: [["gibbs", "G(x) → нийтлэг шүргэгч → диаграмм"], ["scheil", "Шейл ба тэнцвэрт талсжилт (коринг)"], ["tern", "Fe–Cr–Ni гурвалсан изотерм огтлол"]], v: "gibbs" },
      { k: "sys", n: "Хоёрт систем", opts: Object.keys(SYS).map((k) => [k, SYS[k].n]), v: "cuni" },
      { k: "oS", n: "Ω_α (хатуу уусмал)", u: "кЖ/моль", min: -10, max: 40, step: 0.5, v: 0 },
      { k: "oL", n: "Ω_L (шингэн)", u: "кЖ/моль", min: -20, max: 20, step: 0.5, v: 0 },
      { k: "Tg", n: "Температур (G муруй)", u: "°C", min: 400, max: 1600, step: 5, v: 1280 },
      { k: "x0", n: "Хайлшийн найрлага x₀", u: "ат. %", min: 0, max: 100, step: 1, v: 50 },
      { k: "al", n: "Цутгамал хайлш", opts: Object.keys(ALY).map((k) => [k, ALY[k].n]), v: "alcu" },
      { k: "c0", n: "Хайлуулах элемент C₀", u: "жин %", min: 0.5, max: 12, step: 0.1, v: 4.5 },
      { k: "cr", n: "Хөргөлтийн хурд", u: "K/с", min: 0.05, max: 100, step: 0.05, v: 1 },
      { k: "Tt", n: "Изотерм огтлол", opts: [["1100", "1100 °C"], ["1300", "1300 °C"]], v: "1100" },
      { k: "cr2", n: "Cr", u: "жин %", min: 0, max: 60, step: 0.5, v: 18 },
      { k: "ni", n: "Ni", u: "жин %", min: 0, max: 60, step: 0.5, v: 8 },
    ],
    actions: [{ k: "run", n: "Диаграмм байгуулах (T-ээр гүйлгэх)", pri: true, icon: "play" }, { k: "aux", n: "T-д нийтлэг шүргэгч бүртгэх", icon: "calc" }, { k: "clr", n: "Үр дүнг цэвэрлэх", icon: "reset" }],
    chart: { x: "x, ат. %", y: "T, °C", type: "scatter", series: [{ n: "Ликвидус" }, { n: "Солидус" }, { n: "Сольвус" }] },
    cols: ["Хэсэг", "Систем / хайлш", "Нөхцөл", "Үр дүн 1", "Үр дүн 2", "Үр дүн 3"],
    view: { pos: [-0.6, 6.2, 12.6], target: [-0.6, 2.0, 0] },
    reset() { anim = -1; dg = sh = null; tn = []; crs = {}; surfK = ""; triK = ""; show(); buildSurf(); slice(Tsel()); colorCells(0, null, false); drawTri(); setChart(); X.result(null); dirty = true; },
    onParam(k) {
      if (["sys", "oS", "oL"].includes(k)) { dg = null; buildSurf(); }
      if (["al", "c0", "cr"].includes(k)) { sh = null; colorCells(0, null, false); }
      show(); if (anim < 0) slice(Tsel()); drawTri(); setChart(); dirty = true;
    },
    onAction(k) {
      if (k === "clr") { dg = sh = null; tn = []; crs = {}; colorCells(0, null, false); setChart(); X.result(null); dirty = true; return; }
      if (anim >= 0) return;
      if (k === "aux") { if (sec === "gibbs") recTan(); else if (sec === "scheil") { const q = scheil(); for (const T0 of [q.a.te - 40, q.a.te - 25, q.a.te - 15]) { const D = q.a.d0 * Math.exp(-q.a.q / (RGAS * (T0 + 273.15))); X.row(["Нэгэн төрөлжүүлэлт", q.a.n.split(" (")[0], `${nf(T0, 0)} °C, λ₂ ${nf(q.lam, 0)} мкм`, `D = ${sci(D, 2)} м²/с`, `δ = 0.01 хүртэл ${nf(Math.log(100) * (q.lam * 1e-6) ** 2 / (4 * Math.PI * Math.PI * D) / 3600, 1)} ц`, "T_E-ээс доош"]); } X.result("<b>Нэгэн төрөлжүүлэлт:</b> t ∝ λ₂²/D — хурдан хөргөсөн (жижиг SDAS) цутгамал хэд дахин богино хугацаанд нэгэн төрөлжинө; T-г T_E-д ойртуулах тусам D өснө, гэхдээ тэнцвэргүй эвтектик хайлах эрсдэлтэй."); }
        else { const Ni = num(P.ni, 0, 60, 8); for (const Cr of [12, 16, 18, 20, 22, 25, 28, 32]) { const a = ternAt(Cr, Ni, "1100"), b = ternAt(Cr, Ni, "1300"); X.row(["Изоплет", `Ni ${nf(Ni, 1)} %`, `Cr ${Cr} %`, `1100 °C: ${a.r}`, `f_α ${nf(a.fa * 100, 0)} %`, `1300 °C: f_α ${nf(b.fa * 100, 0)} %`]); } X.result("<b>Изоплет:</b> Ni тогтмол үед Cr өсөхөд γ → γ + α → α; өндөр температурт α-ийн муж өргөснө."); }
        return; }
      if (k === "run") { if (sec === "gibbs") { dg = diagram(); anim = 0; } else if (sec === "scheil") { sh = scheil(); anim = 0; } else { recTern(); drawTri(); return; } show(); setChart(); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (anim >= 0) { anim += dt; const u = clamp(anim / 3, 0, 1);
        if (sec === "gibbs" && dg) { if (g15(dt)) { scanT = (dg.hi - (dg.hi - dg.lo) * u) + 273.15; slice(scanT); dirty = true; } if (g6(dt)) setChart(); if (u >= 1) { anim = -1; scanT = NaN; slice(Tsel()); finDiag(); show(); } }
        else if (sec === "scheil" && sh) { if (g15(dt)) { colorCells(u, sh, false); dirty = true; } if (g6(dt)) setChart(); if (u >= 1) { anim = -1; colorCells(1, sh, true); finSch(); show(); } }
        else { anim = -1; show(); }
      }
      const s2 = `${sec}|${anim >= 0}`; if (s2 !== lastS) { lastS = s2; dirty = true; }
      if (dirty && g8(dt)) drawScr();
    },
    read() {
      if (sec === "gibbs") { const st = stateAt(x0(), Tsel()); return [["Төлөв", st.n], ["T", nf(Tsel() - 273.15, 0), "°C"], ["T_E", dg && Number.isFinite(dg.TE) ? nf(dg.TE, 0) : "—", "°C"]]; }
      if (sec === "scheil") { const q = sh || scheil(); return [["Шейл эвтектик", nf(q.fE * 100, 1), "%"], ["λ₂", nf(q.lam, 0), "мкм"], ["Клайн–Курц α", nf(q.al, 3)]]; }
      const Cr = num(P.cr2, 0, 60, 18), r = ternAt(Cr, Math.min(num(P.ni, 0, 60, 8), 100 - Cr), opt(P.Tt, TER, "1100")); return [["Муж", r.r], ["f_α", nf(r.fa * 100, 1), "%"]];
    },
    busy: () => anim >= 0,
    snap: () => ({ d: !!dg, s: !!sh, crs: Object.keys(crs).slice(0, 10), tn }),
    load(s) {
      if (!s || typeof s !== "object") return; const lk = JSON.stringify(s); if (lk === ldK) return; ldK = lk; anim = -1; scanT = NaN; surfK = ""; triK = ""; show(); buildSurf(); slice(Tsel());
      dg = s.d ? diagram() : null; sh = s.s ? scheil() : null; colorCells(sh ? 1 : 0, sh, !!sh);
      crs = {}; if (Array.isArray(s.crs)) s.crs.slice(0, 10).forEach((v) => { const x = num(v, 0.05, 100, NaN); if (Number.isFinite(x)) crs[nf(x, 2)] = 1; });
      tn = Array.isArray(s.tn) ? s.tn.slice(-20).filter((r) => Array.isArray(r)).map((r) => [num(r[0], 0, 60, 0), num(r[1], 0, 60, 0), opt(String(r[2]), TER, "1100")]) : [];
      drawTri(); setChart(); dirty = true;
    },
    dispose() {},
  };
  return I;
};
/* ======================= corr — Тафел, Пурбэ, гальваник хос, протекторын хамгаалалт, давсны мананцар ======================= */
M.corr = (X) => {
  const P = X.p;
  // E — V (SCE), i — А/см², β — В/декад, iL — O₂ диффузийн хязгаар, ip/Ep — идэвхгүй гүйдэл/питтингийн потенциал (сургалтын утга)
  const SYS = {
    st: { n: "Нүүрстөрөгчит ган — 3.5 % NaCl, агааржсан", E: -0.65, i: 15e-6, ba: 0.065, bc: 0.16, iL: 45e-6, EW: 27.92, rho: 7.87, pH: 7.5 },
    sti: { n: "Ган — 3.5 % NaCl + ингибитор 100 ppm", E: -0.58, i: 1.6e-6, ba: 0.09, bc: 0.17, iL: 45e-6, EW: 27.92, rho: 7.87, pH: 7.5 },
    sta: { n: "Ган — 0.5 M H₂SO₄, хийгүйжүүлсэн", E: -0.50, i: 300e-6, ba: 0.055, bc: 0.12, iL: 1, EW: 27.92, rho: 7.87, pH: 0.3 },
    ss: { n: "AISI 304 — 3.5 % NaCl", E: -0.20, i: 0.06e-6, ba: 0.30, bc: 0.14, iL: 45e-6, EW: 25.1, rho: 7.9, pH: 7.5, ip: 0.6e-6, Ep: 0.30 },
    zn: { n: "Цайр — 3.5 % NaCl", E: -1.03, i: 8e-6, ba: 0.04, bc: 0.18, iL: 45e-6, EW: 32.69, rho: 7.13, pH: 7.5 },
    al: { n: "Al 5083 — 3.5 % NaCl", E: -0.76, i: 0.5e-6, ba: 0.09, bc: 0.22, iL: 45e-6, EW: 8.99, rho: 2.66, pH: 7.5, ip: 2e-6, Ep: -0.70 },
    cu: { n: "Зэс — 3.5 % NaCl", E: -0.22, i: 2e-6, ba: 0.06, bc: 0.15, iL: 45e-6, EW: 31.77, rho: 8.96, pH: 7.5 },
  };
  const ANO = { mg: { n: "Mg (өндөр потенциалтай)", E: -1.75, cap: 1230, u: 0.5, rho: 1.74 }, zn: { n: "Zn (ASTM B418)", E: -1.05, cap: 780, u: 0.9, rho: 7.13 }, al: { n: "Al–Zn–In (далайн усанд)", E: -1.05, cap: 2000, u: 0.85, rho: 2.75 } };
  const COAT = { bare: ["Бүрээсгүй ган", 0, 18], ez: ["Цахилгаан цайр 8 мкм + пассивац", 8, 120], zn: ["Zn–Ni 8 мкм", 8, 720], hdg: ["Халуун цайр 85 мкм (ISO 1461)", 85, 1500], ep: ["Эпокси праймер 60 + PU 60 мкм", 120, 2400], pw: ["Нунтаг будаг 80 мкм", 80, 1000] };
  const B10 = 2.302585;
  function iNet(s, E) { // нэг металлын цэвэр гүйдлийн нягт (анод +)
    const eta = E - s.E, i0c = s.i / Math.max(1e-6, 1 - s.i / s.iL); let ia = s.i * Math.exp(B10 * eta / s.ba); const ica = i0c * Math.exp(-B10 * eta / s.bc), ic = ica / (1 + ica / s.iL);
    if (s.ip) { ia = ia / (1 + ia / s.ip); if (E > s.Ep) ia += s.ip * Math.exp((E - s.Ep) / 0.025) * 0.05; } return ia - ic;
  }
  const CR = (i, s) => 3.27e-3 * i * 1e6 * s.EW / s.rho; // мм/жил (ASTM G102)
  // Пурбэ (Fe–H₂O, 25 °C, [Fe²⁺] = 10⁻⁶ М), E — V (SHE)
  function pour(pH, E) {
    const imm = pH < 9.03 ? E < -0.618 : E < -0.085 - 0.059 * pH; if (imm) return ["Иммунитет (Fe тогтвортой)", "#16a34a"];
    if (E >= 0.771 && pH < 1.76) return ["Зэврэлт (Fe³⁺)", "#dc2626"]; if (E < 1.082 - 0.177 * pH && E < 1.51 - 0.236 * pH) return ["Зэврэлт (Fe²⁺)", "#dc2626"];
    return E < 0.221 - 0.059 * pH ? ["Идэвхгүйжилт (Fe₃O₄)", "#2563eb"] : ["Идэвхгүйжилт (Fe₂O₃)", "#2563eb"];
  }

  /* ---- 3D: потенциостат + 3 электродтой эс, гальваник хос, хөрсөнд суулгасан хоолой ба протектор, давсны мананцарын камер ---- */
  const pot = X.device({ w: 2.2, h: 1.3, d: 1.5, label: "Потенциостат / ZRA", screen: { bg: "#04120c", fg: "#7dffb2", px: 256 } }); X.add(pot.g, -5.6, 0, 0.4); X.tag(pot.g.children[0], "Потенциостат: E-г SCE-ээр, 0.167 мВ/с шүүрдэлт (ASTM G59)");
  const cell = X.vessel("beaker", { r: 0.62, h: 1.4, color: "#e0f2fe", level: 0.75, op: 0.45 }); X.add(cell.g, -3.4, 0, 0.4); X.tag(cell.glass, "Корроз эс (1 л): ажлын (WE, 1 см²), лавлах (SCE, Луггины капилляр), туслах (графит) электрод");
  const rods = [["#9ca3af", -0.25, "WE — ажлын электрод"], ["#facc15", 0.05, "RE — каломель (SCE)"], ["#1f2937", 0.3, "CE — графит"]].map(([c, dx, n]) => { const r = X.add(X.cyl(0.05, 0.05, 1.6, c, { m: 0.6 }), -3.4 + dx, 0.5, 0.4 + (dx > 0 ? -0.15 : 0.1)); X.tag(r, n); return r; });
  const plates = [0, 1].map((i) => { const p = X.add(X.box(0.04, 0.9, 0.4, own(X, i ? "#b45309" : "#9ca3af", { m: 0.8, r: 0.3 })), -3.75 + i * 0.7, 0.35, 0.4); return p; }); X.tag(plates[0], "Гальваник хос: анод ба катод ZRA-аар (тэг эсэргүүцлийн амперметр) холбогдоно");
  rods.concat(plates).forEach((r, i) => X.wire([r.position.x, i < 3 ? 2.1 : 1.25, r.position.z], [-5.0 + i * 0.12, 1.0, 1.15], ["#16a34a", "#facc15", "#dc2626", "#2563eb", "#dc2626"][i], { sag: 0.4, r: 0.015 }));
  const SX = 1.6; X.add(X.box(4.0, 1.3, 2.0, own(X, "#78350f", { op: 0.55 })), SX, 0, 0.3); X.tag(X.g.children[X.g.children.length - 1], "Хөрсний зүсэлт (ρ = 20–500 Ом·м; хөлдсөн хөрсөнд маш их)");
  const pipe = X.add(X.cyl(0.32, 0.32, 3.8, "#1e3a8a", { m: 0.3, r: 0.6 }), SX - 1.9, 0.7, 0.1); pipe.rotation.z = -Math.PI / 2; pipe.position.y = 0.7; X.tag(pipe, "Бүрээстэй ган хоолой (FBE), катодын хамгаалалттай");
  const anod = imesh(X, new T.CylinderGeometry(0.1, 0.1, 0.7, 12), own(X, "#cbd5e1", { m: 0.7, r: 0.4 }), 8); fillC(anod, 8, X.col("#ffffff")); X.tag(anod, "Протектор анод (бэлтгэсэн дүүргэгчтэй): кабелиар хоолойтой холбогдоно");
  const post = X.add(X.cyl(0.06, 0.06, 1.9, "#f59e0b"), SX + 1.7, 0, -0.5); X.tag(post, "Хэмжилтийн багана: хоолой-хөрсний потенциал (CSE) ≤ −0.85 В");
  const CX = 5.8; X.add(X.rbox(2.4, 1.0, 1.9, 0.08, "#e2e8f0", { r: 0.5 }), CX, 0, 0.3); const hood = X.add(X.box(2.3, 1.3, 1.8, own(X, "#bfdbfe", { op: 0.25 })), CX, 1.0, 0.3); X.tag(hood, "Давсны мананцарын камер ISO 9227 NSS: 5 % NaCl, 35 ± 2 °C, pH 6.5–7.2, 1.5 ± 0.5 мл/80 см²·ц");
  const [ccv, cc] = canvas(512, 128), ctx2 = ctex(ccv), panM = new T.MeshStandardMaterial({ map: ctx2, roughness: 0.6, metalness: 0.2 });
  const pans = Object.keys(COAT).map((k, i) => { const g = new T.PlaneGeometry(0.3, 0.55), uv = g.attributes.uv; for (let j = 0; j < uv.count; j++) uv.setX(j, (i + uv.getX(j)) / 6); const m = new T.Mesh(g, panM); m.rotation.x = -0.35; X.add(m, CX - 0.9 + i * 0.36, 1.45, 0.3); return m; });
  X.tag(pans[0], "Туршилтын хавтангууд (15–25° налуу), зураастай (ISO 17872)");
  const FN = isLow() ? 150 : 400, fgeo = new T.BufferGeometry(), fa = new Float32Array(FN * 3); fgeo.setAttribute("position", new T.BufferAttribute(fa, 3)); const fr0 = rng(5); for (let i = 0; i < FN; i++) { fa[i * 3] = CX + (fr0() - 0.5) * 2.1; fa[i * 3 + 1] = 1.05 + fr0() * 1.2; fa[i * 3 + 2] = 0.3 + (fr0() - 0.5) * 1.6; }
  const fog = new T.Points(fgeo, new T.PointsMaterial({ color: X.col("#ffffff"), size: 0.05, transparent: true, opacity: 0.5, depthWrite: false })); fog.frustumCulled = false; X.g.add(fog);
  const pnl = panel(X, 5.0, 2.7, -1.2, 0, -2.7, { y0: 3.0, tag: "Корроз шинжилгээний программ" });

  let seed = 1, sec = "tafel", scan = null, sc = null, fitR = null, ssh = 0, ssRun = -1, ssRes = null, dirty = true;
  const g8 = gate(8);
  const sysK = () => opt(P.sys, SYS, "st");
  function mkScan() { const s = SYS[sysK()], r = rng(seed ^ 0x7a ^ sysK().length * 131), D = []; for (let mv = -250; mv <= 250; mv += 2) { const E = s.E + mv / 1000, i = iNet(s, E) * (1 + r.g() * 0.02) + r.g() * 2e-9; D.push([+E.toFixed(4), i]); } return D; }
  function tafelFit(D) {
    const s = SYS[sysK()], a = num(P.fs, 30, 150, 60) / 1000, w = num(P.fw, 40, 200, 100) / 1000, an = [], ca = [], lp = [];
    for (const [E, i] of D) { const eta = E - s.E; if (eta >= a && eta <= a + w && i > 0) an.push([E, Math.log10(i)]); if (-eta >= a && -eta <= a + w && i < 0) ca.push([E, Math.log10(-i)]); if (Math.abs(eta) <= 0.010) lp.push([i, E]); }
    const fa2 = lfit(an), fc2 = lfit(ca), fl = lfit(lp); if (!fa2 || !fc2) return null;
    const ba = 1 / fa2.b, bc = -1 / fc2.b, Ec = (fc2.a - fa2.a) / (fa2.b - fc2.b), ic = Math.pow(10, fa2.a + fa2.b * Ec), Rp = fl ? fl.b : NaN, B = ba * bc / (B10 * (ba + bc));
    return { ba, bc, Ec, ic, Rp, B, isg: B / Rp, cr: CR(ic, s), crSG: CR(B / Rp, s), fa2, fc2 };
  }
  function galv() {
    const A = SYS[opt(P.ga, SYS, "st")], C = SYS[opt(P.gc, SYS, "cu")], ar = num(P.ar, 0.01, 100, 10); let lo = Math.min(A.E, C.E) - 0.3, hi = Math.max(A.E, C.E) + 0.3;
    for (let k = 0; k < 80; k++) { const m = (lo + hi) / 2, I = iNet(A, m) + ar * iNet(C, m); if (I > 0) hi = m; else lo = m; } const Eg = (lo + hi) / 2, ia = iNet(A, Eg), ic = iNet(C, Eg);
    return { A, C, ar, Eg, ia, ic, cr: CR(Math.max(0, ia), A), cr0: CR(A.i, A), an: A.E < C.E };
  }
  function cpCalc() {
    const D = num(P.pd, 50, 1000, 219) / 1000, Lp = num(P.pl, 10, 5000, 1000), Ap = Math.PI * D * Lp, ic = num(P.ic, 5, 150, 20) / 1000, fc = num(P.fc, 1, 100, 5) / 100, yr = num(P.yr, 5, 50, 25), rh = num(P.rh, 5, 1000, 50), an = ANO[opt(P.an, ANO, "mg")], La = 1.5, ra = 0.05 / 2 + 0.05;
    const Ic = Ap * ic * fc, Ra = rh / (TAU * La) * (Math.log(4 * La / ra) - 1), dV = Math.abs(an.E - -0.85), Ia = dV / Ra, ma = 7.7 * (an.rho / 1.74) * (an === ANO.mg ? 1 : 1), M = Ic * yr * 8760 / (an.u * an.cap), Ni = Math.ceil(Ic / Ia), Nm = Math.ceil(M / ma), N = Math.max(Ni, Nm, 1), life = N * ma * an.u * an.cap / Math.max(1e-9, Ic) / 8760;
    return { Ap, Ic, Ra, dV, Ia, M, ma, Ni, Nm, N, life, an, rh };
  }
  function saltRun(h) { const r = rng(seed ^ 0x9227), o = {}; Object.keys(COAT).forEach((k) => { const [, , tr] = COAT[k], t = tr * (0.8 + 0.4 * r()), A = h <= t ? 0 : clamp(Math.pow((h - t) / (t * 1.5 + 50), 1.3) * 30, 0, 60), cr = k === "ep" || k === "pw" ? clamp(0.09 * Math.sqrt(h) * (k === "pw" ? 1.8 : 1) * (0.8 + 0.4 * r()), 0, 20) : NaN;
    o[k] = { t, A, R: A <= 0 ? 10 : clamp(Math.round(3 * (2 - Math.log10(A))), 0, 9), Ri: A <= 0 ? 0 : A < 0.05 ? 1 : A < 0.5 ? 2 : A < 1 ? 3 : A < 8 ? 4 : 5, cr }; }); return o; }
  function drawPans() {
    const c = cc; Object.keys(COAT).forEach((k, i) => { const x = i * 512 / 6, q = ssRes ? ssRes[k] : null; c.fillStyle = { bare: "#9ca3af", ez: "#e5e7eb", zn: "#d4d4d8", hdg: "#a1a1aa", ep: "#1e40af", pw: "#166534" }[k]; c.fillRect(x, 0, 512 / 6, 128);
      if (q) { const r = rng(seed ^ i * 77); c.fillStyle = "rgba(255,255,255,0.7)"; for (let j = 0; j < (k === "ez" || k === "zn" || k === "hdg" ? Math.min(60, ssh / 10) : 0); j++) c.fillRect(x + r() * 80, r() * 128, 3, 3); c.fillStyle = "rgba(146,64,14,0.95)"; for (let j = 0; j < q.A * 25; j++) { c.beginPath(); c.arc(x + r() * 85, r() * 128, 1 + r() * 4, 0, TAU); c.fill(); } }
      c.strokeStyle = "#111827"; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 15, 20); c.lineTo(x + 70, 108); c.stroke(); if (q && Number.isFinite(q.cr)) { c.strokeStyle = "rgba(146,64,14,0.9)"; c.lineWidth = 2 + q.cr * 3; c.beginPath(); c.moveTo(x + 15, 20); c.lineTo(x + 70, 108); c.stroke(); } });
    ctx2.needsUpdate = true;
  }
  function layout() {
    sec = opt(P.sec, { tafel: 1, galv: 1, cp: 1, ssc: 1 }, "tafel"); rods.forEach((r) => (r.visible = sec === "tafel")); plates.forEach((p) => (p.visible = sec === "galv")); fog.visible = sec === "ssc" && ssRun >= 0;
    const q = cpCalc(); for (let i = 0; i < 8; i++) { if (i < Math.min(8, q.N)) put(anod, i, SX - 1.7 + i * (3.4 / Math.max(1, Math.min(8, q.N) - 1 || 1)), 0.35, 0.8); else hide(anod, i); } upd(anod);
    X.act("scan", { disabled: sec !== "tafel" || !!scan }); X.act("fit", { disabled: sec !== "tafel" }); X.act("rec", { disabled: sec === "tafel" }); X.act("salt", { disabled: sec !== "ssc" || ssRun >= 0 });
  }
  function setChart() {
    if (sec === "tafel") { const D = scan ? scan.D.slice(0, scan.k + 1) : sc || []; X.chartCfg({ x: "lg |i|, А/см²", y: "E, В (SCE)", type: "line", series: [{ n: "Поляризацын муруй", c: "#2563eb" }, { n: "Анод Тафел", c: "#dc2626" }, { n: "Катод Тафел", c: "#16a34a" }], xr: [-9, -2], yr: null, lines: [] });
      X.plotSet(0, D.map(([E, i]) => [+Math.log10(Math.abs(i) + 1e-12).toFixed(3), E])); const f = fitR; if (f) { const L = (fl, e) => [+(fl.a + fl.b * e).toFixed(3), +e.toFixed(4)]; X.plotSet(1, [L(f.fa2, f.Ec), L(f.fa2, f.Ec + 0.25)]); X.plotSet(2, [L(f.fc2, f.Ec), L(f.fc2, f.Ec - 0.25)]); } else { X.plotSet(1, []); X.plotSet(2, []); } }
    else if (sec === "galv") { const pts = []; const g0 = galv(); for (const ar of [0.01, 0.03, 0.1, 0.3, 1, 3, 10, 30, 100]) { const s0 = P.ar; P.ar = ar; const g = galv(); P.ar = s0; pts.push([+Math.log10(ar).toFixed(2), +g.cr.toFixed(4)]); }
      X.chartCfg({ x: "lg(A_катод / A_анод)", y: "Анодын зэврэлтийн хурд, мм/жил", type: "both", series: [{ n: `${g0.A.n.split(" —")[0]} анод`, c: "#dc2626" }], xr: [-2, 2], yr: null, lines: [{ y: g0.cr0, n: "хосгүй үед", c: "#94a3b8" }] }); X.plotSet(0, pts); }
    else if (sec === "cp") { const s0 = P.rh, pts = []; for (const rh of [10, 20, 50, 100, 200, 500, 1000]) { P.rh = rh; const q = cpCalc(); pts.push([rh, q.N]); } P.rh = s0; X.chartCfg({ x: "Хөрсний хувийн эсэргүүцэл ρ, Ом·м", y: "Шаардлагатай анодын тоо", type: "both", series: [{ n: ANO[opt(P.an, ANO, "mg")].n, c: "#7c3aed" }], xr: [0, 1000], yr: null, lines: [] }); X.plotSet(0, pts); }
    else { const R = ssRes; X.chartCfg({ x: "Бүрээс", y: "Улаан зэв хүртэлх хугацаа, ц", type: "line", series: [{ n: "t" }], xr: null, yr: null, lines: [] }); X.bars(R ? Object.keys(COAT).map((k) => [COAT[k][0].split(" ")[0] + " " + (COAT[k][0].split(" ")[1] || ""), Math.round(R[k].t), R[k].t > ssh ? "#16a34a" : "#dc2626"]) : null); return; }
    X.bars(null);
  }
  function drawScr() {
    dirty = false;
    pnl.scr.set((c, W, H) => {
      if (sec === "tafel" || sec === "galv") { const s = SYS[sysK()], f = fitR, Eshe = (sec === "galv" ? galv().Eg : f ? f.Ec : s.E) + 0.241, pH = num(P.pH, 0, 14, s.pH), A = axes(c, 80, 50, 430, H - 120, [0, 14], [-1.4, 1.4], { xl: "pH", yl: "E, В (SHE)", nx: 7, ny: 7 }), pr = pour(pH, Eshe);
        poly(c, [[0, -0.618], [9.03, -0.618]], A, "#e2e8f0", 2); poly(c, [[9.03, -0.618], [14, -0.911]], A, "#e2e8f0", 2); poly(c, [[0, 0.771], [1.76, 0.771]], A, "#e2e8f0", 2); poly(c, [[1.76, 0.771], [8, -0.334]], A, "#e2e8f0", 2); poly(c, [[6.4, 0.0], [9.03, -0.62]], A, "#e2e8f0", 2); poly(c, [[2, 0.103], [14, -0.605]], A, "#e2e8f0", 1.5, [4, 4]);
        poly(c, [[0, 0], [14, -0.826]], A, "#38bdf8", 1.5, [8, 6]); poly(c, [[0, 1.229], [14, 0.403]], A, "#38bdf8", 1.5, [8, 6]); dots(c, [[pH, Eshe]], A, pr[1] === "#dc2626" ? "#f87171" : pr[1] === "#16a34a" ? "#4ade80" : "#60a5fa", 9);
        txt(c, "Fe", A.X(3), A.Y(-1.0), { f: F(20, 800), c: "#86efac" }); txt(c, "Fe²⁺", A.X(3), A.Y(0.1), { f: F(20, 800), c: "#fca5a5" }); txt(c, "Fe₂O₃", A.X(10), A.Y(0.4), { f: F(20, 800), c: "#93c5fd" }); txt(c, "Fe₃O₄", A.X(11), A.Y(-0.55), { f: F(18, 800), c: "#93c5fd" });
        if (sec === "tafel") board(c, W, H, s.n.split(" —")[0], [["E_corr (тохируулга)", f ? `${nf(f.Ec * 1000, 0)} мВ SCE` : "—"], ["i_corr", f ? `${nf(f.ic * 1e6, 2)} мкА/см²` : "—", "#fde68a"], ["β_a / β_c", f ? `${nf(f.ba * 1000, 0)} / ${nf(f.bc * 1000, 0)} мВ/дек` : "—"], ["R_p (±10 мВ)", f ? `${nf(f.Rp / 1000, 2)} кОм·см²` : "—"], ["CR (Тафел / R_p)", f ? `${nf(f.cr, 3)} / ${nf(f.crSG, 3)} мм/жил` : "—", "#86efac"], ["Пурбэ (pH " + nf(pH, 1) + ")", pr[0], pr[1] === "#dc2626" ? "#fca5a5" : pr[1] === "#16a34a" ? "#86efac" : "#93c5fd"]], { x0: 540, x1: 740, w: W, ts: 20, fs: 18, lh: 44 });
        else { const g = galv(); board(c, W, H, "ГАЛЬВАНИК ХОС", [["Анод / катод", `${g.an ? g.A.n.split(" —")[0] : g.C.n.split(" —")[0]} / ${g.an ? g.C.n.split(" —")[0] : g.A.n.split(" —")[0]}`], ["A_к / A_а", nf(g.ar, 2)], ["E_хос", `${nf(g.Eg * 1000, 0)} мВ SCE`], ["i (A металл)", `${nf(g.ia * 1e6, 2)} мкА/см²`, "#fde68a"], ["CR (A) хостой / ганцаар", `${nf(g.cr, 3)} / ${nf(g.cr0, 3)} мм/жил`, g.cr > g.cr0 * 1.5 ? "#fca5a5" : "#86efac"]], { x0: 540, x1: 740, w: W, ts: 20, fs: 18, lh: 46 }); } }
      else if (sec === "cp") { const q = cpCalc(); board(c, W, H, `ПРОТЕКТОРЫН КАТОДЫН ХАМГААЛАЛТ · ${q.an.n}`, [["Гадаргуу A = πDL", `${nf(q.Ap, 0)} м²`], ["Шаардлагатай гүйдэл I_c = A·i_c·f_c", `${nf(q.Ic, 2)} А`, "#fde68a"], ["Анодын эсэргүүцэл (Дуайт), ρ " + q.rh + " Ом·м", `${nf(q.Ra, 2)} Ом`], ["Хөдөлгөх хүчдэл ΔE (−0.85 В CSE хүртэл)", `${nf(q.dV, 2)} В`], ["Нэг анодын гүйдэл", `${nf(q.Ia * 1000, 0)} мА`], ["Масс M = I·t·8760/(u·ε)", `${nf(q.M, 0)} кг → ${q.Nm} анод`], ["Гүйдлээр / массаар", `${q.Ni} / ${q.Nm} → N = ${q.N}`, "#86efac"], ["Тооцооны ашиглалт", `${nf(q.life, 0)} жил`]], { x1: W * 0.62 }); }
      else { const R = ssRes; board(c, W, H, `ISO 9227 NSS · ${ssRun >= 0 ? nf(ssh, 0) + " ц (явж байна)" : ssh ? nf(ssh, 0) + " ц" : "эхлээгүй"}`, Object.keys(COAT).map((k) => { const q = R ? R[k] : null; return [COAT[k][0], q ? `Ri${q.Ri}, R ${q.R}${Number.isFinite(q.cr) ? `, зураас ${nf(q.cr, 1)} мм` : ""}` : "—", q ? (q.A > 0 ? "#fca5a5" : "#86efac") : null]; }), { x1: W * 0.55 }); }
    });
  }
  const pHk = () => num(P.pH, 0, 14, SYS[sysK()].pH);

  let ldK = ""; // load(): ижил snap дахин ирвэл юу ч хийхгүй
  const I = {
    title: "Зэврэлт ба хамгаалалт: Тафелийн экстраполяц, Пурбэгийн диаграмм, гальваник хос, протекторын хамгаалалт, давсны мананцар",
    goal: "Потенциостатаар <b>потенциодинамик поляризац</b> (±250 мВ, 0.167 мВ/с) хийж <b>Тафелийн шулуунуудаар</b> i_corr, β_a, β_c, <b>Стерн–Гиригээр</b> R_p-г тодорхойлон зэврэлтийн хурдыг ASTM G102-оор тооцох, E_corr-ыг <b>Fe–H₂O Пурбэгийн диаграмм</b> дээр байрлуулах; <b>гальваник хосын</b> холимог потенциал ба талбайн харьцааны нөлөөг; хөрсөнд суулгасан хоолойн <b>протектор анодын</b> тоо, массыг; <b>ISO 9227</b> камерт бүрээсүүдийг харьцуулах.",
    kit: ["Потенциостат/ZRA, корроз эс (WE 1 см², SCE, графит CE)", "3.5 % NaCl, 0.5 M H₂SO₄, ингибитор", "Ган, AISI 304, Zn, Al 5083, Cu дээж", "Хөрсний хувийн эсэргүүцэл хэмжигч (Веннер), Mg/Zn/Al протектор", "Давсны мананцарын камер (ISO 9227 NSS), бүрээстэй хавтан"],
    theory: "<p><b>Батлер–Фольмер + диффуз:</b> i = i_corr·[10^(η/β_a) − 10^(−η/β_c)/(1 + i_c/i_L)]. Тафелийн шулуунуудыг |η| ≥ 50 мВ мужид тохируулж огтлолцлоос i_corr, E_corr. <b>Стерн–Гири:</b> i_corr = B/R_p, B = β_aβ_c/(2.303(β_a + β_c)). <b>ASTM G102:</b> CR (мм/жил) = 3.27·10⁻³·i_corr(мкА/см²)·EW/ρ.</p>" +
      "<p><b>Пурбэ (Fe–H₂O, [Fe²⁺] = 10⁻⁶):</b> Fe/Fe²⁺: E = −0.618 В; Fe₃O₄/Fe: E = −0.085 − 0.059pH; Fe₂O₃/Fe²⁺: E = 1.082 − 0.177pH; E_SHE = E_SCE + 0.241 В. Термодинамик — хурдыг заахгүй.</p>" +
      "<p><b>Гальваник хос:</b> I_a(E) + (A_к/A_а)·I_к(E) = 0 → E_хос; жижиг анод + том катод — хамгийн аюултай. <b>Протектор:</b> I_c = A·i_c·f_c; Дуайт R = ρ/(2πL)·(ln(4L/r) − 1); I_a = ΔE/R; M = I_c·t·8760/(u·ε). Шалгуур: −0.85 В (CSE). <b>ISO 9227:</b> ISO 10289 R = 3(2 − lg A), ISO 4628 Ri0–Ri5, зураасны тархалт. Тоонууд — сургалтын.</p>",
    safety: "H₂SO₄ — хүчилд тэсвэртэй бээлий, нүдний хамгаалалт; уусмалыг усанд хий (эсрэгээр биш). Потенциостатын CE утсыг ажиллаж байхад бүү салга. Давсны камерыг нээхийн өмнө мананцарыг зогсоож агааржуул. Протектор анод суурилуулахад шуудуу нурахаас сэргийл (≥ 1.5 м гүнд бэхэлгээ).",
    steps: ["Систем сонгож поляризацын муруй бичнэ", "Тафелийн мужийг сонгож i_corr, β, R_p, CR тодорхойлно", "E_corr-ыг Пурбэгийн диаграмм дээр тайлбарлана", "Гальваник хосын талбайн харьцааг шинжилнэ", "Хоолойн протекторын тоо ба массыг тооцно", "ISO 9227-д бүрээсүүдийг харьцуулна"],
    params: [
      { k: "sec", n: "Хэсэг", opts: [["tafel", "Тафел + Пурбэ"], ["galv", "Гальваник хос"], ["cp", "Протекторын хамгаалалт"], ["ssc", "Давсны мананцар ISO 9227"]], v: "tafel" },
      { k: "sys", n: "Металл — орчин", opts: Object.keys(SYS).map((k) => [k, SYS[k].n]), v: "st" },
      { k: "fs", n: "Тафелийн муж: эхлэл |η|", u: "мВ", min: 30, max: 150, step: 5, v: 60 },
      { k: "fw", n: "Тафелийн муж: өргөн", u: "мВ", min: 40, max: 200, step: 10, v: 100 },
      { k: "pH", n: "Уусмалын pH (Пурбэ)", min: 0, max: 14, step: 0.1, v: 7.5 },
      { k: "ga", n: "Хос: металл A", opts: Object.keys(SYS).map((k) => [k, SYS[k].n.split(" —")[0]]), v: "st" },
      { k: "gc", n: "Хос: металл B", opts: Object.keys(SYS).map((k) => [k, SYS[k].n.split(" —")[0]]), v: "cu" },
      { k: "ar", n: "Талбайн харьцаа A_B / A_A", opts: [["0.01", "0.01"], ["0.1", "0.1"], ["1", "1"], ["10", "10"], ["100", "100"]], v: "10" },
      { k: "pd", n: "Хоолойн гадна диаметр", u: "мм", min: 50, max: 1000, step: 1, v: 219 },
      { k: "pl", n: "Хоолойн урт", u: "м", min: 10, max: 5000, step: 10, v: 1000 },
      { k: "fc", n: "Бүрээсийн эвдрэлийн коэфф. f_c", u: "%", min: 1, max: 100, step: 1, v: 5 },
      { k: "ic", n: "Гүйдлийн нягт (нүцгэн ган)", u: "мА/м²", min: 5, max: 150, step: 1, v: 20 },
      { k: "rh", n: "Хөрсний хувийн эсэргүүцэл", u: "Ом·м", min: 5, max: 1000, step: 5, v: 50 },
      { k: "an", n: "Анодын төрөл", opts: Object.keys(ANO).map((k) => [k, ANO[k].n]), v: "mg" },
      { k: "yr", n: "Ашиглалтын хугацаа", u: "жил", min: 5, max: 50, step: 1, v: 25 },
      { k: "hh", n: "Давсны камерын хугацаа", u: "ц", min: 24, max: 2000, step: 24, v: 480 },
    ],
    actions: [{ k: "scan", n: "Поляризац эхлүүлэх", pri: true, icon: "play" }, { k: "fit", n: "Тафелийн тохируулга", icon: "chart" }, { k: "rec", n: "Тооцоог бүртгэх", icon: "rec" }, { k: "salt", n: "Камер ажиллуулах", icon: "drop" }, { k: "new", n: "Шинэ дээж (seed)", icon: "shuffle" }],
    chart: { x: "lg |i|", y: "E", type: "line", series: [{ n: "E–lg i" }] },
    cols: ["Хэсэг", "Систем / нөхцөл", "Үр дүн 1", "Үр дүн 2", "Үр дүн 3", "Дүгнэлт"],
    view: { pos: [0.0, 6.4, 12.6], target: [0.0, 2.0, 0] },
    reset() { seed = newSeed(); scan = null; sc = null; fitR = null; ssh = 0; ssRun = -1; ssRes = null; layout(); drawPans(); setChart(); X.result(null); dirty = true; },
    onParam(k) { if (k === "sys") { sc = null; fitR = null; X.setParam("pH", SYS[sysK()].pH); } if ((k === "fs" || k === "fw") && sc) fitR = tafelFit(sc); layout(); setChart(); dirty = true; },
    onAction(k) {
      if (k === "new") { seed = newSeed(); sc = null; fitR = null; ssRes = null; ssh = 0; drawPans(); setChart(); X.result(null); dirty = true; return; }
      if (k === "scan") { if (sec !== "tafel" || scan) return; scan = { D: mkScan(), k: 0, t: 0 }; sc = null; fitR = null; layout(); return; }
      if (k === "fit") { if (!sc) { X.note("Эхлээд поляризацын муруй бич", true); return; } fitR = tafelFit(sc); if (!fitR) { X.note("Сонгосон мужид Тафелийн цэг хүрэлцэхгүй", true); return; } const s = SYS[sysK()], f = fitR, pr = pour(pHk(), f.Ec + 0.241);
        X.row(["Тафел", s.n, `E_corr ${nf(f.Ec * 1000, 0)} мВ; i_corr ${nf(f.ic * 1e6, 2)} мкА/см²`, `β_a ${nf(f.ba * 1000, 0)}, β_c ${nf(f.bc * 1000, 0)} мВ/дек`, `R_p ${nf(f.Rp / 1000, 2)} кОм·см²`, `CR ${nf(f.cr, 3)} мм/жил; ${pr[0]}`]); X.step(1); X.step(2);
        X.result(`<b>Тафелийн экстраполяц:</b> i_corr = ${nf(f.ic * 1e6, 2)} мкА/см² (загварын ${nf(s.i * 1e6, 2)}), β_a = ${nf(f.ba * 1000, 0)}, β_c = ${nf(f.bc * 1000, 0)} мВ/декад → <b>CR = ${nf(f.cr, 3)} мм/жил</b>; Стерн–Гири B = ${nf(f.B * 1000, 1)} мВ, R_p = ${nf(f.Rp / 1000, 2)} кОм·см² → ${nf(f.crSG, 3)} мм/жил. ${f.bc > 0.3 ? "Катодын налуу хэт их — O₂-ийн диффузийн хязгаарт хүрсэн тул катодын Тафел найдваргүй; анодын шулуунаар тооцоорой. " : ""}Пурбэ (pH ${nf(pHk(), 1)}, ${nf((f.Ec + 0.241) * 1000, 0)} мВ SHE): <b>${pr[0]}</b>.`); setChart(); dirty = true; return; }
      if (k === "rec") {
        if (sec === "galv") { const g = galv(); X.row(["Гальваник", `${g.A.n.split(" —")[0]} + ${g.C.n.split(" —")[0]}`, `A_B/A_A ${nf(g.ar, 2)}`, `E_хос ${nf(g.Eg * 1000, 0)} мВ SCE`, `i_A ${nf(g.ia * 1e6, 2)} мкА/см²`, `CR_A ${nf(g.cr, 3)} мм/жил (ганцаар ${nf(g.cr0, 3)})`]); X.step(3);
          X.result(`<b>Гальваник хос:</b> ${g.an ? `${g.A.n.split(" —")[0]} нь анод` : `${g.A.n.split(" —")[0]} нь катод — хамгаалагдана`}. Талбайн харьцаа ${nf(g.ar, 2)}-д A-ийн зэврэлт ${nf(g.cr, 3)} мм/жил (ганцаараа ${nf(g.cr0, 3)}) — ${g.cr > g.cr0 * 3 ? "<b>жижиг анод/том катод — огцом хурдсав</b>; катодыг будах, тусгаарлагч жийргэвч, ижил потенциалтай металл хэрэглэ." : "нөлөө бага."}`); }
        else if (sec === "cp") { const q = cpCalc(); X.row(["Протектор", `${q.an.n}, ρ ${q.rh} Ом·м`, `I_c ${nf(q.Ic, 2)} А`, `R ${nf(q.Ra, 1)} Ом → ${nf(q.Ia * 1000, 0)} мА/анод`, `M ${nf(q.M, 0)} кг`, `N = ${q.N} анод (${nf(q.life, 0)} жил)`]); X.step(4);
          X.result(`<b>Протекторын тооцоо:</b> ${nf(q.Ap, 0)} м² гадаргуу, f_c ${num(P.fc, 1, 100, 5)} % → I_c = ${nf(q.Ic, 2)} А. Хөрс ${q.rh} Ом·м: нэг анод ${nf(q.Ia * 1000, 0)} мА → гүйдлээр ${q.Ni}, массаар ${q.Nm} → <b>${q.N} анод</b>. ${q.rh > 150 ? "Хуурай тал/говийн өндөр эсэргүүцэлтэй (өвөлд хөлддөг) хөрсөнд протекторын гаралт хангалтгүй — Mg анод, бэнтонит дүүргэгч эсвэл гадаад гүйдлийн (ICCP) систем сонгоно." : ""}${q.an === ANO.al ? " Al–Zn–In анод хөрсөнд идэвхгүйжинэ — зөвхөн далайн усанд." : ""}`); }
        else if (sec === "ssc") { if (!ssRes) { X.note("Эхлээд камерыг ажиллуул", true); return; } Object.keys(COAT).forEach((k) => { const q = ssRes[k]; X.row(["ISO 9227", COAT[k][0], `${nf(ssh, 0)} ц`, `улаан зэв ${q.t > ssh ? "> " + nf(ssh, 0) : "≈ " + nf(q.t, 0)} ц`, `R ${q.R}, Ri${q.Ri}`, Number.isFinite(q.cr) ? `зураас ${nf(q.cr, 1)} мм` : "—"]); }); X.step(5); }
        setChart(); dirty = true; return; }
      if (k === "salt") { if (sec !== "ssc" || ssRun >= 0) return; ssRun = 0; ssh = 0; ssRes = null; layout(); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); const gt = g8(dt);
      if (scan) { scan.t += dt; scan.k = Math.min(scan.D.length - 1, Math.floor(scan.t / 4.5 * scan.D.length)); rods[0].material.emissiveIntensity = 0; pot.scr && gt && pot.scr.set([`${nf(scan.D[scan.k][0] * 1000, 0)} мВ`, `${sci(scan.D[scan.k][1], 1)} А`]);
        if (gt) { setChart(); dirty = true; } if (scan.k >= scan.D.length - 1) { sc = scan.D; scan = null; layout(); X.step(0); setChart(); X.note("Поляризац дууслаа — Тафелийн мужийг сонгож тохируул"); } }
      if (ssRun >= 0) { ssRun += dt; const H0 = num(P.hh, 24, 2000, 480); ssh = Math.min(H0, ssRun / 5 * H0); for (let i = 0; i < FN; i++) { fa[i * 3 + 1] -= dt * 0.15; if (fa[i * 3 + 1] < 1.05) fa[i * 3 + 1] = 2.25; } fgeo.attributes.position.needsUpdate = true;
        if (gt) { ssRes = saltRun(ssh); drawPans(); dirty = true; } if (ssh >= H0) { ssRun = -1; ssRes = saltRun(ssh); drawPans(); layout(); setChart(); X.result(`<b>ISO 9227 NSS ${nf(ssh, 0)} ц:</b> ${Object.keys(COAT).map((k) => `${COAT[k][0].split(" (")[0]} — ${ssRes[k].A > 0 ? `улаан зэв ${nf(ssRes[k].A, 1)} %` : "зэвгүй"}`).join("; ")}. Давсны мананцар нь бүрээсийн чанарын хяналтын туршилт — ашиглалтын хугацааг шууд таамаглахгүй (ISO 12944-6 мөчлөгт туршилт).`); } }
      if (dirty && gt) drawScr();
    },
    read() { if (sec === "tafel") return fitR ? [["i_corr", nf(fitR.ic * 1e6, 2), "мкА/см²"], ["CR", nf(fitR.cr, 3), "мм/жил"]] : [["E (шүүрдэлт)", scan ? nf(scan.D[scan.k][0] * 1000, 0) : "—", "мВ"]]; if (sec === "galv") { const g = galv(); return [["E_хос", nf(g.Eg * 1000, 0), "мВ"], ["CR_A", nf(g.cr, 3), "мм/жил"]]; } if (sec === "cp") { const q = cpCalc(); return [["I_c", nf(q.Ic, 2), "А"], ["N анод", q.N]]; } return [["Хугацаа", nf(ssh, 0), "ц"]]; },
    busy: () => !!scan || ssRun >= 0,
    snap: () => ({ seed, sc: !!sc, ssh, ssRun: ssRun >= 0 ? ssRun : -1 }),
    load(s) {
      if (!s || typeof s !== "object") return; const lk = JSON.stringify(s); if (lk === ldK) return; ldK = lk; seed = (+s.seed >>> 0) || seed; sc = s.sc ? mkScan() : null; fitR = sc ? tafelFit(sc) : null; ssh = num(s.ssh, 0, 2000, 0); ssRun = num(s.ssRun, -1, 10, -1); ssRes = ssh > 0 ? saltRun(ssh) : null; scan = null; drawPans(); layout(); setChart(); dirty = true;
    },
    dispose() {},
  };
  return I;
};

/* ======================= comp — композит үйлдвэрлэл ба сорилт: вакуум инфуз (Дарси), D3171/D2734 V_f ба хоосон зай, D2344 SBS, D5528 DCB ======================= */
M.comp = (X) => {
  const P = X.p, DB = 25, A0 = 50, UX = 5.0, IX = -4.9, IZ = 0.2, PL = 4.8, PW = 2.2, X0 = IX - PL / 2, X1 = IX + PL / 2;
  const FX = 0.5, FZ = 0.0, BX = 0.2, BZ = 2.3, HX = 1.6, HZ = 2.3;
  // ширхэг: ρ г/см³, E/G ГПа, faw г/м²; хуурай шахалт V_f = V0·(1 + Δp/1 кПа)^B; K0 — даавууны Козени–Карманы тогтмол, м²; kI/kG — завсрын гадаргуу;
  // sf — UD гулзайлтын бат бэх (V_f 0.55), МПа; dG/dA — 565 °C-д шатаах / HNO₃-д уусгахад ширхгийн массын өөрчлөлт (сургалтын утга)
  const FIB = {
    eg: { n: "E-шил, UD NCF 600 г/м²", rho: 2.54, E: 72, G: 30, faw: 600, V0: 0.40, B: 0.070, K0: 1.2e-9, kI: 1.0, kG: 1.15, sf: 1000, dG: -0.004, dA: -0.025, c: "#e2e8f0", cw: "#c9a45c" },
    cf: { n: "Нүүрстөрөгч T700, UD NCF 300 г/м²", rho: 1.80, E: 230, G: 15, faw: 300, V0: 0.38, B: 0.076, K0: 0.7e-9, kI: 1.25, kG: 1.0, sf: 1500, dG: -0.30, dA: -0.002, c: "#3f3f46", cw: "#0c0a09" },
    bs: { n: "Базальт, UD 400 г/м² (Монголын базальтаас)", rho: 2.67, E: 89, G: 35, faw: 400, V0: 0.39, B: 0.072, K0: 1.0e-9, kI: 0.92, kG: 1.1, sf: 1050, dG: 0.003, dA: -0.045, c: "#8b6b47", cw: "#4a2f14" },
  };
  // давирхай: μ Па·с (25 °C), Ea Ж/моль, tg — гель болох хугацаа 25 °C-д (мин), tau — матрицын зүсэлт МПа, G1c Ж/м², hw — халуун/чийгт хадгалагдах хувь
  const RES = {
    ep: { n: "Инфузийн эпокси (амин хатууруулагч)", rho: 1.16, E: 3.1, nu: 0.35, mu: 0.30, Ea: 52000, tg: 180, tau: 55, G1c: 300, hw: 0.72 },
    ve: { n: "Винилэфир (MEKP 1.5 %)", rho: 1.10, E: 3.3, nu: 0.35, mu: 0.20, Ea: 45000, tg: 40, tau: 48, G1c: 240, hw: 0.8 },
    tep: { n: "Бат бэхжүүлсэн эпокси (термопласттай)", rho: 1.19, E: 2.9, nu: 0.37, mu: 0.90, Ea: 60000, tg: 300, tau: 60, G1c: 650, hw: 0.75 },
  };
  const SITE = { ub: ["Улаанбаатар, 1350 м — 86.6 кПа", 86.6], sea: ["Далайн түвшин — 101.3 кПа", 101.3] };
  const MET = { g: "G — шатаах (муфель 565 °C)", a: "A — HNO₃-д уусгах (80 °C)" }, RD = { cast: "Хатуурсан цутгамал дээжээр хэмжсэн", liq: "Шингэн давирхайн паспортын утга" };
  const CND = { rt: "23 °C, хуурай", hw: "Чийгшүүлсэн 85 % RH / 70 °C, 82 °C-д" }, MOD = { sh: "давхарга хоорондын зүсэлт", fl: "гулзайлт (гадна давхарга)", in: "ачааны дор няцрах" };
  const RUN = { inf: "Давирхай нээх — инфуз", burn: "3 дээж: жин → шатаах/уусгах", sbs: "5 дээж турших (1 мм/мин)", dcb: "DCB сорил эхлүүлэх" };
  const AUX = { inf: "Вакуумын уналтын сорил (10 мин)", burn: "D2734: V_v-ийн тодорхойгүй байдал", sbs: "σ/τ шинжилгээ: s/h-ийн нөлөө", dcb: "MBT / CC / MCC харьцуулах" };
  const fk = () => opt(P.fib, FIB, "eg"), rk = () => opt(P.res, RES, "ep"), nm = (s) => s.split(/[,(]/)[0].trim();

  // Дарси: x_f = √(2KΔp·t/(φμ)), t_fill = φμL²/(2KΔp); урсгалын тор — давхаргын эквивалент K, φ
  function infCalc() {
    const f = FIB[fk()], r = RES[rk()], n = Math.round(num(P.n, 6, 20, 10)), pa = SITE[opt(P.site, SITE, "ub")][1], pv = num(P.pv, 1, 40, 3), dP = Math.max(5, pa - pv), Tc = num(P.T, 12, 40, 23);
    const Vf = f.V0 * Math.pow(1 + dP, f.B), h = n * f.faw / (f.rho * Vf * 1000), phi = 1 - Vf, K = f.K0 * phi ** 3 / (Vf * Vf), mesh = !!P.fm, hm = 0.8;
    const Ke = mesh ? (K * h + 2e-8 * hm) / (h + hm) : K, phe = mesh ? (phi * h + 0.8 * hm) / (h + hm) : phi;
    const mu = r.mu * Math.exp(r.Ea / RGAS * (1 / (Tc + 273.15) - 1 / 298.15)), tg = r.tg * 60 * Math.pow(2, -(Tc - 25) / 10);
    const L0 = num(P.L, 0.3, 2.5, 1.2), cen = P.inl === "c", Lf = cen ? L0 / 2 : L0, tf = phe * mu * Lf * Lf / (2 * Ke * dP * 1000), tz = phi * mu * (h / 1000) ** 2 / (2 * K * 0.01 * dP * 1000);
    return { f, r, n, pa, pv, dP, Tc, Vf, h, phi, K, Ke, phe, mu, tg, L0, Lf, cen, tf, tz, Ca: mu * (Lf / tf) / (0.035 * 0.9), mesh };
  }
  const newLeak = (r) => { const bad = r() < 0.55; return { q: bad ? 3 + 5 * r() : 0.25 + 0.45 * r(), ok: false }; };
  // одоогийн ширхэг/давирхай/давхаргын тоонд тохирох ламинат (инфуз хийгээгүй бол — жишиг)
  function lamNow() { const f = fk(), m = rk(), n = Math.round(num(P.n, 6, 20, 10)); if (lam && lam.fk === f && lam.rk === m && lam.n === n) return lam; const c = infCalc(); return { fk: f, rk: m, n, Vf: c.Vf, h: c.h, Vv: 1.2, dry: 0, ok: false, nom: true }; }
  // D3171 / D2734: ρ_c = m_a·ρ_w/(m_a − m_w); W_f = m_r/m_a; V_f = W_f·ρ_c/ρ_f; V_m = (1 − W_f)·ρ_c/ρ_m; V_v = 100 − V_f − V_m
  function calcB(ma, mw, mr, f, m, rd) { const rc = ma * 0.9975 / Math.max(1e-6, ma - mw), rm = rd === "liq" ? m.rho * 0.955 : m.rho, Wf = mr / ma, Vf = Wf * rc / f.rho, Vm = (1 - Wf) * rc / rm; return { ma, mw, mr, rc, rm, Wf, Vf: Vf * 100, Vm: Vm * 100, Vv: (1 - Vf - Vm) * 100 }; }
  function mkB(sp, met, rd, fkk, rkk, nom) { const f = FIB[fkk], d = met === "g" ? f.dG : f.dA, sv = mstat(sp.map((s) => s.Vv)), sf = mstat(sp.map((s) => s.Vf));
    return { sp, met, rd, fk: fkk, rk: rkk, nom, mOK: Math.abs(d) <= 0.01, Vv: sv.m, sd: sv.s, Vf: sf.m, rc: sp.reduce((a, s) => a + s.rc, 0) / sp.length, Wf: sp.reduce((a, s) => a + s.Wf, 0) / sp.length * 100 }; }
  // D2344: F_sbs = 0.75·P_m/(b·h); σ/τ = 2s/h; δ = Ps³/(4E₁bh³) + 0.3·Ps/(G₁₃bh); E₁ — хольцын дүрэм, G₁₃ — урвуу хольцын дүрэм
  function sbsCalc(l) {
    const f = FIB[l.fk], m = RES[l.rk], hw = P.cnd === "hw", sr = num(P.sr, 3, 14, 4), h = l.h, b = 2 * h, Ls = sr * h, Gm = m.E / (2 * (1 + m.nu));
    const E1 = (f.E * l.Vf + m.E * (1 - l.Vf)) * 1000, G13 = 1000 / (l.Vf / f.G + (1 - l.Vf) / Gm), ils = m.tau * f.kI * (1 - 0.07 * Math.min(4, l.Vv)) * (hw ? m.hw : 1), sfl = f.sf * l.Vf / 0.55 * (hw ? 0.9 : 1);
    const cb = Ls ** 3 / (4 * E1 * b * h ** 3), cs = 0.3 * Ls / (G13 * b * h);
    return { f, m, hw, sr, h, b, Ls, len: Math.max(6 * h, Ls + 2 * h), E1, G13, ils, sfl, cb, cs, C: cb + cs };
  }
  function mkS(F5, modes, sr, hw) { const st = mstat(F5); return { F5, modes, sr, hw, F: st.m, sd: st.s, cv: st.m ? st.s / st.m * 100 : NaN, ok: F5.length === 5 && modes.every((m) => m === "sh") && Math.abs(sr - 4) < 1e-6 }; }
  const modeTxt = (ms) => { const c = {}; ms.forEach((m) => { c[m] = (c[m] || 0) + 1; }); return Object.keys(c).map((k) => `${c[k]}× ${MOD[k]}`).join(", "); };
  // DCB (D5528): C = 8(a + Δ)³/(E₁₁·b·h³) (h — нэг мөрний зузаан); R муруй — ширхгийн гүүр
  function dcbMat() { const l = lamNow(), f = FIB[l.fk], m = RES[l.rk], Gm = m.E / (2 * (1 + m.nu)), E1 = (f.E * l.Vf + m.E * (1 - l.Vf)) * 1000, G13 = 1000 / (l.Vf / f.G + (1 - l.Vf) / Gm), ha = l.h / 2;
    return { l, f, m, E1, G13, ha, Dl: 0.42 * ha * Math.sqrt(E1 / G13), Gc: m.G1c * f.kG * (1 - 0.04 * Math.min(4, l.Vv)) }; }
  const dcbC = (d, a) => 8 * (a + d.Dl) ** 3 / (d.E1 * DB * d.ha ** 3), GR = (d, da) => d.Gc * (1 + 0.35 * (1 - Math.exp(-da / 8)));

  /* ---- 3D: инфузийн ширээ, шатаах/уусгах станц, сорилтын машин (SBS ба DCB) ---- */
  const tbl = X.rbox(PL + 1.0, 0.18, PW + 0.8, 0.04, "#9ca3af", { m: 0.6, r: 0.25 }); X.add(tbl, IX, 0, IZ); X.tag(tbl, "Шилэн хэв: хуурай UD даавуу, хуулах даавуу, урсгалын тор, вакуумын уут (VARTM)");
  const dryM = own(X, "#e2e8f0", { r: 0.85 }), wetM = own(X, "#c9a45c", { r: 0.25, m: 0.05 }), pre = X.box(PL, 0.08, PW, dryM); X.add(pre, IX, 0.18, IZ); X.tag(pre, "Хуурай даавууны багц (бэлдэц)");
  const wg = new T.BoxGeometry(1, 0.09, PW); wg.translate(0, 0.045, 0); const wet = new T.Mesh(wg, wetM); X.add(wet, IX, 0.18, IZ); X.tag(wet, "Давирхайгаар нэвчсэн хэсэг; шар зураас — урсгалын фронт");
  const frM = own(X, "#fde047", { e: "#facc15", ei: 0.8 }), fg = new T.BoxGeometry(0.035, 0.1, PW + 0.02); fg.translate(0, 0.05, 0); const fr = [0, 1].map(() => { const m = new T.Mesh(fg, frM); X.add(m, X0, 0.18, IZ); return m; });
  const eg = new T.BoxGeometry(1, 0.096, 0.16); eg.translate(0, 0.048, 0); const ed = [-1, 1].map((s) => { const m = new T.Mesh(eg, wetM); X.add(m, X0, 0.18, IZ + s * (PW / 2 - 0.08)); m.visible = false; return m; });
  const drM = own(X, "#f8fafc", { r: 0.95, e: "#ffffff", ei: 0.15 }), drs = [0, 1].map(() => { const m = X.cyl(1, 1, 0.1, drM); X.add(m, X1, 0.18, IZ); m.visible = false; return m; }); X.tag(drs[0], "Хуурай толбо: агааржуулалтын өмнө хаагдсан агаар (Бойлийн хууль)");
  const bag = X.box(PL + 0.6, 0.012, PW + 0.6, own(X, "#bae6fd", { op: 0.2, r: 0.1 })); X.add(bag, IX, 0.3, IZ); X.tag(bag, "Вакуумын уут (нейлон хальс) ба битүүмжлэх тууз");
  const tp = imesh(X, new T.BoxGeometry(1, 1, 1), own(X, "#facc15", { r: 0.7 }), 4);
  put(tp, 0, IX, 0.24, IZ - PW / 2 - 0.3, PL + 0.7, 0.12, 0.1); put(tp, 1, IX, 0.24, IZ + PW / 2 + 0.3, PL + 0.7, 0.12, 0.1); put(tp, 2, X0 - 0.35, 0.24, IZ, 0.1, 0.12, PW + 0.7); put(tp, 3, X1 + 0.35, 0.24, IZ, 0.1, 0.12, PW + 0.7); upd(tp);
  const inM = own(X, "#16a34a", { r: 0.4 }), vnM = own(X, "#2563eb", { r: 0.4 }), spi = [X0 - 0.12, X1 + 0.12, IX].map((x) => { const m = X.cyl(0.05, 0.05, PW + 0.2, inM); m.rotation.x = Math.PI / 2; X.add(m, x, 0.24, IZ - (PW + 0.2) / 2); return m; });
  X.tag(spi[0], "Спираль шланг: ногоон — давирхайн оролт, цэнхэр — агааржуулалт (вакуум)");
  const bkt = X.cyl(0.36, 0.31, 0.75, own(X, "#e2e8f0", { op: 0.35 })); X.add(bkt, X0 - 0.1, 0, IZ + 2.25); const rsn = X.cyl(0.33, 0.29, 0.62, own(X, "#d97706", { r: 0.2 })); X.add(rsn, X0 - 0.1, 0.02, IZ + 2.25); X.tag(rsn, "Давирхайн сав (хатууруулагчтай хольсон)");
  const pot = X.cyl(0.3, 0.3, 0.7, own(X, "#e2e8f0", { op: 0.3 })); X.add(pot, X1 + 0.5, 0, IZ + 2.25); X.tag(pot, "Давирхай барих сав — насосыг хамгаална");
  const pump = X.device({ w: 0.9, h: 0.7, d: 0.7, color: "#334155", screen: { w: 0.76, h: 0.3, y: 0.46, px: 256, bg: "#03140a", fg: "#4ade80" } }); X.add(pump.g, -1.05, 0, 2.6); X.tag(pump.g.children[0], "Вакуум насос ба даралт мэдрэгч (мбар, абсолют)");
  const tIn = pline(X, 4, "#16a34a"), tVn = pline(X, 4, "#2563eb");
  const fur = furnace(X, { x: FX, z: FZ, w: 1.8, h: 1.7, d: 1.5, name: "Муфель зуух: D3171 G — 565 ± 30 °C, тогтмол жин хүртэл" });
  const bal = X.device({ w: 1.0, h: 0.45, d: 0.9, color: "#e5e7eb", screen: { w: 0.72, h: 0.2, y: 0.26, px: 256, bg: "#0b1220", fg: "#a5f3fc" } }); X.add(bal.g, BX, 0, BZ); X.tag(bal.g.children[0], "Аналитик жин 0.1 мг, D792 дүрэх хэрэгсэл (усан дахь жин)");
  const pan = X.cyl(0.28, 0.28, 0.03, "#cbd5e1", { m: 0.8 }); X.add(pan, BX, 0.45, BZ - 0.1);
  const crG = new T.Group(); X.add(crG, BX, 0.48, BZ - 0.1); crG.add(X.cyl(0.16, 0.12, 0.18, "#f8fafc", { r: 0.4 })); const cM = own(X, "#c9a45c", { r: 0.5 }), cnt = X.cyl(0.12, 0.11, 0.06, cM); cnt.position.y = 0.06; crG.add(cnt);
  const hp = X.rbox(0.8, 0.16, 0.8, 0.03, "#e5e7eb", { r: 0.5 }); X.add(hp, HX, 0, HZ); const bk = X.cyl(0.27, 0.25, 0.55, own(X, "#e0f2fe", { op: 0.25, r: 0.05 })); X.add(bk, HX, 0.16, HZ);
  const lqM = own(X, "#fef3c7", { op: 0.7, r: 0.1 }), lq = X.cyl(0.24, 0.23, 0.3, lqM); X.add(lq, HX, 0.17, HZ); X.tag(lq, "D3171 A: HNO₃-д уусгах (80 °C, татах шүүгээнд)");
  const LQ0 = X.col("#fef3c7"), LQ1 = X.col("#b45309");
  const U = utm(X, { x: UX, sp: 1.7, H: 6.2, name: "Сорилтын машин 5 кН: SBS (D2344) ба DCB (D5528)" }), xhD = new T.Group(), xhS = new T.Group(); U.xh.add(xhD, xhS);
  // DCB: 1 нэгж = 100 мм; доод мөр тогтмол, дээд мөр ан цавын оройг тойрон эргэнэ (tan θ = δ/a)
  const gD = new T.Group(); X.add(gD, 0, 0, 0); const armM = own(X, "#c9a45c", { r: 0.5 }), gArm = new T.BoxGeometry(0.25, 0.06, 1), gUnc = new T.BoxGeometry(0.25, 0.06, 1); gArm.translate(0, 0.03, -0.5); gUnc.translate(0, 0.03, 0.5);
  const lowA = X.box(0.25, 0.06, 1.6, armM); lowA.position.set(UX, 2.54, 0.8); gD.add(lowA); X.tag(lowA, "DCB дээж 25 мм × 2h, 150 мм, 13 мкм хальсан эхлэл a₀ = 50 мм, нугастай");
  const unc = new T.Mesh(gUnc, armM); gD.add(unc); const piv = new T.Group(); gD.add(piv); const upA = new T.Mesh(gArm, armM); piv.add(upA);
  const hM = X.mat("#94a3b8", { m: 0.8 }), hingeL = X.box(0.2, 0.15, 0.3, hM), hingeU = X.box(0.2, 0.15, 0.3, hM); hingeL.position.set(UX, 2.39, 0); gD.add(hingeL, hingeU);
  const rodL = X.cyl(0.04, 0.04, 1.39, hM); rodL.position.set(UX, 1.0, 0); gD.add(rodL); const rodU = X.cyl(0.04, 0.04, 0.45, hM); rodU.position.y = -0.77; xhD.add(rodU);
  const front = X.box(0.27, 0.07, 0.02, own(X, "#facc15", { e: "#facc15", ei: 0.5 })); gD.add(front);
  function dcbPose(a, d) { const aa = a * 0.01, th = Math.atan2(Math.max(0, d), a); unc.position.set(UX, 2.6, aa); unc.scale.z = Math.max(0.01, 1.6 - aa); piv.position.set(UX, 2.6, aa); upA.scale.z = aa; piv.rotation.x = th;
    hingeU.position.set(UX, 2.66 + aa * Math.sin(th) - 0.02, aa * (1 - Math.cos(th))); if (sec !== "sbs") U.xh.position.y = hingeU.position.y + 0.15 + 0.77; front.position.set(UX, 2.565, aa); }
  // SBS: тулгуурын зай s = (s/h)·h; дүрслэлийн масштаб sS (нэгж/мм)
  const gS = new T.Group(); X.add(gS, 0, 0, 0); const ped = X.rbox(1.5, 1.0, 0.8, 0.04, "#475569", { r: 0.5, m: 0.3 }); ped.position.set(UX, 1.0, 0); gS.add(ped); X.tag(ped, "D2344 тоноглол: тулгуур Ø3 мм, ачааны хошуу Ø6 мм (томруулсан)");
  const rlM = X.mat("#e5e7eb", { m: 0.85, r: 0.2 }), rl = [0, 1].map(() => { const m = X.cyl(0.05, 0.05, 0.8, rlM); m.rotation.x = Math.PI / 2; m.position.set(UX, 2.07, -0.4); gS.add(m); return m; });
  const spM = own(X, "#c9a45c", { r: 0.45 }), sgeo = new T.BoxGeometry(1, 1, 1); sgeo.translate(0, 0.5, 0); const spc = new T.Mesh(sgeo, spM); spc.position.set(UX, 2.12, 0); gS.add(spc); X.tag(spc, "SBS дээж: b = 2h, ℓ = 6h");
  const crk = X.box(1, 1, 1, own(X, "#0f172a", { r: 0.9 })); crk.visible = false; gS.add(crk);
  const nRod = X.cyl(0.035, 0.035, 0.5, hM); nRod.position.y = -0.82; xhS.add(nRod); const nHd = X.box(0.14, 0.1, 0.5, hM); nHd.position.y = -0.86; xhS.add(nHd);
  const nose = X.cyl(0.07, 0.07, 0.5, rlM); nose.rotation.x = Math.PI / 2; nose.position.set(0, -0.9, -0.25); xhS.add(nose);
  let sS = 0.05, sTh = 0.2, sSp = 1;
  function setSbsGeo() { const l = lamNow(), h = l.h, sr = num(P.sr, 3, 14, 4), Ls = sr * h, len = Math.max(6 * h, Ls + 2 * h); sS = Math.min(0.075, 1.35 / len); sTh = h * sS; sSp = Ls * sS;
    spc.scale.set(len * sS, sTh, 2 * h * sS); rl[0].position.x = UX - sSp / 2; rl[1].position.x = UX + sSp / 2; crk.visible = false; setNose(0); }
  function setNose(dmm) { if (sec === "sbs") U.xh.position.y = 2.12 + sTh + 0.97 - dmm * sS * 3; }
  function showCrack(mode, side) { if (mode === "in") { crk.visible = false; return; } crk.visible = true; const bw = spc.scale.z + 0.008;
    if (mode === "sh") { crk.scale.set(sSp * 0.42, 0.012, bw); crk.position.set(UX + side * sSp * 0.25, 2.12 + sTh / 2 - 0.006, 0); } else { crk.scale.set(0.016, sTh * 0.55, bw); crk.position.set(UX, 2.115, 0); } }
  const pnl = panel(X, 5.4, 2.8, -0.3, 0, -2.9, { y0: 3.1, tag: "Тооцооны дэлгэц: инфуз, D3171/D2734, D2344, D5528" });

  let seed = 1, sec = "inf", lookS = "", an = null, lam = null, leak = { q: 0.3, ok: false }, inf = null, bLast = null, bns = [], sbsL = null, sbsC = null, ret = {}, dcb = null, dRes = [], red = null, pdLast = [], dirty = true, ldK = "", nRun = 0, pS = "";
  const g8 = gate(8), setPump = (a, b) => { const s = a + "|" + b; if (s !== pS) { pS = s; pump.scr.set([a, b]); } };
  function colors() { const f = FIB[fk()]; dryM.color.copy(X.col(f.c)); wetM.color.copy(X.col(f.cw)); armM.color.copy(X.col(f.cw)); spM.color.copy(X.col(f.cw)); }
  function setTubes(cen) { spi[0].material = cen ? vnM : inM; spi[1].material = vnM; spi[2].visible = cen; const xi = cen ? IX : X0 - 0.12, zt = IZ + PW / 2 + 0.12;
    tIn.set([[X0 - 0.1, 0.7, IZ + 2.25], [X0 - 0.1, 0.95, IZ + 1.75], [xi, 0.6, zt + 0.2], [xi, 0.3, zt]]); tVn.set([[X1 + 0.12, 0.3, zt], [X1 + 0.3, 0.8, zt + 0.5], [X1 + 0.5, 0.75, IZ + 2.25], [-1.5, 0.45, 2.6]]); }
  function setFlow(fc, fe, cen) { const Lw = Math.max(0.001, fc * PL), Le = Math.max(0.001, fe * PL);
    wet.scale.x = Lw; wet.position.x = cen ? IX : X0 + Lw / 2; wet.visible = fc > 0.0005; fr[0].position.x = cen ? IX - Lw / 2 : X0 + Lw; fr[1].position.x = IX + Lw / 2; fr[0].visible = fc > 0.0005 && fc < 0.999; fr[1].visible = cen && fr[0].visible;
    for (let i = 0; i < 2; i++) { const m = ed[i]; m.scale.x = Le; m.position.x = cen ? IX : X0 + Le / 2; m.visible = fe > fc + 0.002; } }
  function setDry(f2, cen) { const len = f2 * (cen ? PL / 2 : PL); drs.forEach((m, i) => { m.visible = f2 > 0.001 && (i === 0 || cen); m.scale.set(Math.max(0.01, len / 2), 1, PW * 0.38); m.position.x = i === 0 ? X1 - len / 2 : X0 + len / 2; }); }
  function idleInf() { const cen = inf ? inf.cen : P.inl === "c"; setTubes(cen); const fw = inf ? (inf.gel ? inf.xEnd / inf.Lf : 1) : 0; setFlow(fw, inf && inf.rt && !inf.gel ? 1 : fw, cen); setDry(inf && inf.rt && !inf.gel ? inf.ld / inf.Lf : 0, cen); }
  function resetD() { dcb = null; dRes = []; red = null; pdLast = []; dcbPose(A0, 0); }
  function show() {
    sec = opt(P.sec, RUN, "inf"); const busy = !!an || !!dcb;
    if (sec !== lookS) { lookS = sec; X.look(sec === "inf" ? [-4.6, 0.8, 0.6] : sec === "burn" ? [0.6, 1.0, 1.0] : [UX, 2.4, 0.3]); }
    X.act("run", { disabled: busy, n: RUN[sec] }); X.act("aux", { disabled: busy || (sec === "dcb" && dRes.length < 4) || (sec === "burn" && !bLast), n: AUX[sec] });
    gS.visible = xhS.visible = sec === "sbs"; gD.visible = xhD.visible = sec !== "sbs";
    if (!an) { if (sec === "sbs") setSbsGeo(); else if (!dcb) { const z = dRes[dRes.length - 1]; dcbPose(z ? z.a : A0, z ? z.d : 0); } }
  }

  /* ---- инфуз ---- */
  function infStart() {
    const c = infCalc(), r = rng(seed ^ (nRun++ * 7919 + 0x1f)), g = clamp(r.g(), -2.5, 2.5), Ka = c.Ke * (1 + 0.12 * g), tfa = c.phe * c.mu * c.Lf * c.Lf / (2 * Ka * c.dP * 1000);
    const rt = !P.edge, te = tfa / 8, xc = rt ? c.Lf / Math.sqrt(8) : c.Lf, ld = rt ? (c.Lf - xc) * c.pv / ((c.pa + c.pv) / 2) : 0; // хаагдсан агаар p_вак → (p_атм + p_вак)/2
    const gel = tfa * ((c.Lf - ld) / c.Lf) ** 2 > c.tg, xEnd = gel ? c.Lf * Math.sqrt(c.tg / tfa) : c.Lf - ld, tEnd = tfa * (xEnd / c.Lf) ** 2, pts = [];
    for (let i = 1; i <= 16; i++) { const t = tEnd * i / 16; pts.push([t / 60, c.Lf * Math.sqrt(t / tfa) * (1 + 0.012 * r.g())]); }
    const fit = lfit(pts.map((p) => [p[0] * 60, p[1] * p[1]])), Km = fit ? fit.b * c.phe * c.mu / (2 * c.dP * 1000) : NaN;
    const vCa = Math.min(3, 0.8 * Math.log10(Math.max(1e-6, c.mu * (c.Lf / tfa) / 0.0315) / 2.5e-3) ** 2), Vv = Math.max(0.1, 0.25 + (P.dg ? 0 : 0.6) + 0.35 * leak.q + vCa + 0.08 * Math.abs(r.g()));
    an = { k: "inf", t: 0, D: 4, c, cen: c.cen, tfa, tEnd, xEnd, rt, te, ld, gel, pts, np: 0, Km, Vv, lok: leak.ok, xf: 0, tr: 0 };
    setTubes(c.cen); setDry(0, c.cen); setFlow(0, 0, c.cen); X.plotSet(0, []);
  }
  function infAnim(u, gt) {
    const q = an, c = q.c, tr = u * q.tEnd, xf = Math.min(q.xEnd, c.Lf * Math.sqrt(tr / q.tfa)), xe = q.rt ? Math.min(c.Lf, xf * Math.sqrt(8)) : xf; q.xf = xf; q.tr = tr;
    setFlow(xf / c.Lf, xe / c.Lf, q.cen); rsn.scale.y = Math.max(0.05, 1 - 0.7 * u);
    while (q.np < 16 && q.pts[q.np][0] * 60 <= tr + 1e-6) q.np++;
    if (gt) { X.plotSet(0, q.pts.slice(0, q.np)); setPump(`${nf(c.pv * 10, 0)} мбар`, `${nf(tr / 60, 1)} мин · ${nf(xf, 2)} м`); dirty = true; }
  }
  function finishInf() {
    const q = an, c = q.c, fill = q.gel ? q.xEnd / c.Lf * 100 : 100 - (q.rt ? q.ld / c.Lf * 60 : 0), okT = !q.gel && q.tfa <= 0.5 * c.tg, ok = okT && !q.rt;
    inf = { tf: q.tfa, tg: c.tg, Km: q.Km, fill, rt: q.rt, gel: q.gel, Lf: c.Lf, xEnd: q.xEnd, ok, cen: q.cen, ld: q.ld, pts: q.pts.map((p) => [+p[0].toFixed(2), +p[1].toFixed(3)]) };
    lam = { fk: fk(), rk: rk(), n: c.n, Vf: c.Vf, h: c.h, Vv: +q.Vv.toFixed(2), dry: +(100 - fill).toFixed(2), ok, nom: false }; an = null; idleInf(); rsn.scale.y = 1;
    X.row(["VARTM инфуз", `${nm(c.f.n)}/${nm(c.r.n)}, ${c.n} давх., L ${nf(c.L0, 1)} м${c.cen ? " (төв)" : ""}${c.mesh ? ", тор" : ""}`, `t_fill ${nf(q.tfa / 60, 1)} мин (½t_gel ${nf(c.tg / 120, 0)})`, `K_хэмж ${sci(q.Km, 2)} м²`,
      q.gel ? `гель: ${nf(fill, 0)} % дүүрсэн` : q.rt ? `хуурай толбо ${nf(100 - fill, 1)} %` : "бүрэн дүүрсэн", ok ? "ТЭНЦСЭН" : q.gel ? "ГЕЛЬ БОЛСОН" : q.rt ? "ХУУРАЙ ТОЛБО" : "½t_gel нөөцгүй"]);
    if (ok) X.step(1);
    X.result(`<b>Инфуз ${q.gel ? "дуусаагүй" : "дууссан"}:</b> t_fill = ${nf(q.tfa / 60, 1)} мин (нэрлэсэн K-аар ${nf(c.tf / 60, 1)} мин), t_gel(${nf(c.Tc, 0)} °C) = ${nf(c.tg / 60, 0)} мин. ` +
      (q.gel ? `<b>Давирхай x = ${nf(q.xEnd, 2)} м-т гель болж зогссон</b> — урсгалын тор, төвийн оролт, бага зуурамтгай давирхай эсвэл богино L хэрэгтэй. ` : q.tfa > 0.5 * c.tg ? "Дүүрсэн ч ½t_gel-ийн нөөц хангагдаагүй — үйлдвэрлэлд эрсдэлтэй. " : "") +
      (q.rt && !q.gel ? `<b>Ирмэгийн суваг (race-tracking):</b> ирмэгийн фронт ${nf(Math.sqrt(8), 1)} дахин хол түрүүлж ${nf(q.te / 60, 1)} мин-д агааржуулалтыг хаасан; хаагдсан агаар Бойлийн хуулиар шахагдаж ≈ ${nf(q.ld * 100, 1)} см хуурай толбо үлдэв — бэлдэцийг хэвний ирмэгт нягт тааруул. ` : "") +
      `x_f²–t шулууны налалтаас <b>K_хэмж = ${sci(q.Km, 2)} м²</b> (нэрлэсэн ${sci(c.Ke, 2)}, зөрүү ${nf((q.Km / c.Ke - 1) * 100, 0)} % — даавууны давхарлалт, nesting). ` +
      `${c.Tc < 18 ? "18 °C-аас доош: амин хатууруулагчийн «blush», дутуу хатуурал — дараах халаалт заавал. " : ""}${q.lok ? "" : "Уутыг шалгаагүй — гоожилт байсан бол хоосон зай ихсэнэ (шатаалтаар шалга). "}Дараагийн хавтанд шинэ уут — дахин шалгана.`);
    leak = newLeak(rng(seed ^ (nRun * 31 + 0x1ea))); setChart(); dirty = true;
  }
  function finishLeak() {
    const q = an.q, dp = q * 10, ok = dp <= 10, pv = num(P.pv, 1, 40, 3); an = null;
    X.row(["Вакуумын уналт", `${SITE[opt(P.site, SITE, "ub")][0].split(" —")[0]}, ${nf(pv * 10, 0)} мбар абс.`, `Δp ${nf(dp, 1)} мбар / 10 мин`, `${nf(q, 2)} мбар/мин`, ok ? "≤ 10 мбар" : "> 10 мбар", ok ? "ТЭНЦСЭН — давирхай нээж болно" : "ГООЖИЛТ — засаад дахин шалга"]);
    if (ok) { leak.ok = true; X.step(0); X.result(`<b>Вакуумын уналтын сорил:</b> насосыг хааж 10 мин-д даралт ${nf(dp, 1)} мбар өссөн (≤ 10 мбар) — уут битүү. Давирхайг нээж болно.`); }
    else { const r = rng(seed ^ (nRun++ * 53 + 0x1eb)); leak = { q: 0.25 + 0.45 * r(), ok: false }; X.result(`<b>Гоожилт:</b> 10 мин-д ${nf(dp, 1)} мбар өссөн (> 10 мбар). Чихэвч/хэт авианы гоожилт илрүүлэгчээр хайж, туузыг дарж, шлангийн холболтыг солив — <b>дахин шалга</b>. Гоожилттой уутаар инфуз хийвэл агаар нэвтэрч хоосон зай ихсэнэ.`); }
    setPump(`${nf(pv * 10, 0)} мбар`, ok ? "битүү" : "гоожилт"); dirty = true;
  }
  /* ---- D3171 / D2734 ---- */
  function burnStart() {
    const l = lamNow(), f = FIB[l.fk], m = RES[l.rk], met = opt(P.met, MET, "g"), rd = P.rd === "liq" ? "liq" : "cast", r = rng(seed ^ (nRun++ * 131 + 0xb0)), sp = [];
    for (let i = 0; i < 3; i++) {
      const Vf = l.Vf * (1 + 0.015 * r.g()), Vv = Math.max(0, l.Vv * (1 + 0.25 * r.g())) / 100, Vm = 1 - Vf - Vv, V = 0.625 * l.h * (1 + 0.02 * r.g()); // см³: 25×25 мм × h
      const ma = V * (Vf * f.rho + Vm * m.rho) + 1e-4 * r.g(), mw = ma - V * 0.9975 + 1e-4 * r.g(), mr = V * Vf * f.rho * (1 + (met === "g" ? f.dG : f.dA)) + 2e-4 * r.g();
      sp.push(calcB(ma, mw, mr, f, m, rd));
    }
    an = { k: "burn", t: 0, D: 3, sp, met, rd, l, ph: -1 };
  }
  function burnAnim(u, gt) {
    const q = an, ph = u < 0.25 ? 0 : u < 0.8 ? 1 : 2, s = q.sp[0], f = FIB[q.l.fk];
    if (ph !== q.ph) { q.ph = ph;
      if (ph === 0) { crG.position.set(BX, 0.48, BZ - 0.1); cM.color.copy(X.col(f.cw)); bal.scr.set([`${nf(s.ma, 4)} г`, "агаарт (m_a)"]); }
      else if (ph === 1) { if (q.met === "g") crG.position.set(FX, 0.5, FZ); else crG.position.set(HX, 0.3, HZ); bal.scr.set([`${nf(s.mw, 4)} г`, "усанд (m_w)"]); }
      else { crG.position.set(BX, 0.48, BZ - 0.1); cM.color.copy(X.col(q.met === "g" && q.l.fk === "cf" ? "#71717a" : f.c)); bal.scr.set([`${nf(s.mr, 4)} г`, q.met === "g" ? "үлдэгдэл (ширхэг)" : "шүүсэн ширхэг"]); fur.set(20, false); lqM.color.copy(LQ0); } }
    if (ph === 1) { const v = (u - 0.25) / 0.55; if (q.met === "g") { if (gt) fur.set(20 + 545 * Math.min(1, v * 1.6), false); } else lqM.color.copy(LQ0).lerp(LQ1, v); }
  }
  function finishBurn() {
    const q = an, l = q.l, f = FIB[l.fk], b = mkB(q.sp, q.met, q.rd, l.fk, l.rk, l.nom); an = null; bLast = b; crG.position.set(BX, 0.48, BZ - 0.1);
    q.sp.forEach((s) => bns.push([s.Vv, b.mOK && b.rd === "cast" ? 1 : 0])); while (bns.length > 12) bns.shift();
    q.sp.forEach((s, i) => X.row([`D3171-${q.met.toUpperCase()} · ${i + 1}`, `${nm(f.n)}/${nm(RES[l.rk].n)}${l.nom ? " (жишиг)" : ""}`, `m_a ${nf(s.ma, 4)} г, ρ_c ${nf(s.rc, 3)} г/см³`, `W_f ${nf(s.Wf * 100, 2)} %`, `V_f ${nf(s.Vf, 2)} %, V_v ${nf(s.Vv, 2)} %`,
      !b.mOK ? "арга тохирохгүй" : s.Vv < -0.3 ? "сөрөг V_v — ρ_m буруу" : s.Vv <= 2 ? "≤ 2 %" : "> 2 %"]));
    const val = b.mOK && b.rd === "cast"; if (val) X.step(2); if (val && !l.nom && b.Vv <= 2) X.step(3);
    X.result(`<b>D3171-${q.met.toUpperCase()} / D2734 (3 дээж):</b> ρ_c = ${nf(b.rc, 3)} г/см³, W_f = ${nf(b.Wf, 1)} %, <b>V_f = ${nf(b.Vf, 1)} %</b>, <b>V_v = ${nf(b.Vv, 2)} ± ${nf(b.sd, 2)} %</b>. ` +
      (!b.mOK ? (q.met === "g" ? "Нүүрстөрөгч 500 °C орчмоос исэлдэж масс алдсан тул V_f дутуу, V_v хэт их гарсан — <b>A арга (HNO₃-д уусгах)</b> хэрэглэ. " : "Шил/базальт HNO₃-д хэсэгчлэн уусаж масс алдсан — <b>G арга (шатаах)</b> хэрэглэ. ") : "") +
      (b.rd === "liq" ? "Шингэн давирхайн нягт хатуурснаас ≈ 4.5 % бага (хатуурлын агшилт) тул V_m хэт их, V_v дутуу/сөрөг гарна — <b>цутгамал дээжийн нягтыг</b> хэрэглэ. " : "") +
      (b.mOK && q.met === "g" && l.fk === "eg" ? "Шилний замаск ≈ 0.4 % шатсан тул V_f ба V_v бага зэрэг дутуу гарна (D3171-д засвар оруулж болно). " : "") +
      (l.nom ? "Энэ нь жишиг ламинат — өөрийн инфузийн хавтанг шалгахын тулд эхлээд инфуз хий." : val ? (b.Vv <= 2 ? "Хоосон зай ≤ 2 % — хүлээн авна." : "<b>Хоосон зай > 2 %</b> — уутны гоожилт, хийгүйжүүлэлт, урсгалын хурдыг (Ca*) шалга.") : ""));
    setChart(); dirty = true;
  }
  function burnUnc() {
    const b = bLast; if (!b) return; const f = FIB[b.fk], s = b.sp[0], rc = s.rc, Wf = s.Wf, rm = s.rm;
    const U2 = [["ρ_c (D792)", 0.002, -100 * (Wf / f.rho + (1 - Wf) / rm), "г/см³"], ["ρ_m (цутгамал)", 0.005, 100 * (1 - Wf) * rc / (rm * rm), "г/см³"], ["ρ_f (паспорт)", 0.01, 100 * Wf * rc / (f.rho * f.rho), "г/см³"], ["W_f (жин, замаск)", 0.002, 100 * rc * (1 / rm - 1 / f.rho), ""]];
    const u = Math.sqrt(U2.reduce((a, z) => a + (z[1] * z[2]) ** 2, 0)), top = U2.reduce((a, z) => (Math.abs(z[1] * z[2]) > Math.abs(a[1] * a[2]) ? z : a));
    U2.forEach((z) => X.row(["D2734 тодорхойгүй байдал", z[0], `u = ${z[1]} ${z[3]}`, `∂V_v/∂x = ${nf(z[2], 1)}`, `${nf(Math.abs(z[1] * z[2]), 2)} %`, z === top ? "хамгийн их хувь нэмэр" : ""]));
    X.result(`<b>D2734 хоосон зайн тодорхойгүй байдал:</b> V_v = 100·[1 − W_f·ρ_c/ρ_f − (1 − W_f)·ρ_c/ρ_m] нь хоёр том тооны бага зөрүү тул u(V_v) ≈ <b>±${nf(u, 2)} %</b> (k = 1), U ≈ ±${nf(2 * u, 2)} % (k = 2). Хамгийн их нөлөө — ${top[0]}. 0.5 %-аас бага хоосон зайг энэ аргаар найдвартай ялгахгүй — микроскоп/КТ-ээр баталгаажуулна.`);
  }
  /* ---- D2344 SBS ---- */
  function sbsStart() {
    const l = lamNow(), s = sbsCalc(l), r = rng(seed ^ (nRun++ * 977 + 0x5b5)), sp = [];
    for (let i = 0; i < 5; i++) {
      const ti = s.ils * (1 + 0.05 * r.g()), fi = s.sfl * (1 + 0.04 * r.g()), Psh = 4 * s.b * s.h * ti / 3, Pfl = 2 * s.b * s.h * s.h * fi / (3 * s.Ls), mode = s.sr < 3.5 ? "in" : Pfl < Psh ? "fl" : "sh";
      const Pm = mode === "in" ? Psh * (1 + 0.3 * (3.5 - s.sr)) : Math.min(Psh, Pfl), C = s.C * (1 + 0.03 * r.g()), dm = Pm * C * 1.12, pts = [];
      for (let j = 0; j <= 14; j++) { const p = Pm * j / 14; pts.push([+(p * C * (1 + 0.12 * (j / 14) ** 4)).toFixed(4), +(p / 1000).toFixed(3)]); }
      if (mode === "sh") pts.push([+(dm + 0.02).toFixed(4), +(Pm * 0.72 / 1000).toFixed(3)], [+(dm + 0.12).toFixed(4), +(Pm * 0.66 / 1000).toFixed(3)]);
      else if (mode === "fl") pts.push([+(dm + 0.01).toFixed(4), +(Pm * 0.2 / 1000).toFixed(3)]);
      else pts.push([+(dm * 1.4).toFixed(4), +(Pm * 1.02 / 1000).toFixed(3)], [+(dm * 1.8).toFixed(4), +(Pm * 0.98 / 1000).toFixed(3)]);
      sp.push({ Pm, F: 0.75 * Pm / (s.b * s.h), mode, pts, side: r() < 0.5 ? -1 : 1 });
    }
    an = { k: "sbs", t: 0, D: 4, s, sp, l, i: -1 }; sbsC = sp; setChart();
  }
  function sbsAnim(u, gt) {
    const q = an, i = Math.min(4, Math.floor(u * 5)), v = u * 5 - i, z = q.sp[i], j = v < 0.8 ? Math.round(v / 0.8 * 14) : z.pts.length - 1;
    if (i !== q.i) { if (q.i >= 0) X.plotSet(q.i, q.sp[q.i].pts); q.i = i; crk.visible = false; }
    setNose(z.pts[Math.min(j, 14)][0]); if (v >= 0.8 && !crk.visible && sec === "sbs") showCrack(z.mode, z.side);
    if (gt) { X.plotSet(i, z.pts.slice(0, j + 1)); dirty = true; }
  }
  function finishSbs() {
    const q = an, s = q.s, l = q.l, F5 = q.sp.map((z) => z.F), modes = q.sp.map((z) => z.mode), S2 = mkS(F5, modes, s.sr, s.hw); an = null; sbsL = S2; q.sp.forEach((z, i) => X.plotSet(i, z.pts));
    const key = `${l.fk}|${l.rk}|${l.n}|${s.sr}`, rr2 = ret[key] || (ret[key] = {}); if (S2.modes.every((m) => m === "sh")) rr2[s.hw ? "hw" : "rt"] = S2.F;
    const nFl = modes.filter((m) => m === "fl").length, allSh = modes.every((m) => m === "sh"), std = Math.abs(s.sr - 4) < 1e-6;
    X.row(["D2344 SBS", `${nm(s.f.n)}/${nm(s.m.n)}, ${s.hw ? "халуун/чийг" : "23 °C хуурай"}`, `h ${nf(s.h, 2)} мм, s/h ${nf(s.sr, 1)}`, `F_sbs ${F5.map((v) => nf(v, 1)).join(" / ")} МПа`, `x̄ ${nf(S2.F, 1)} ± ${nf(S2.sd, 1)} МПа (CV ${nf(S2.cv, 1)} %)`, S2.ok ? "ХҮЧИНТЭЙ" : allSh ? "s/h ≠ 4 — стандарт бус" : "ХҮЧИНГҮЙ эвдрэл"]);
    if (S2.ok) X.step(4);
    X.result(`<b>D2344 (${CND[s.hw ? "hw" : "rt"]}), s/h = ${nf(s.sr, 1)}:</b> F_sbs = 0.75·P_m/(b·h) = <b>${nf(S2.F, 1)} ± ${nf(S2.sd, 1)} МПа</b> (CV ${nf(S2.cv, 1)} %). Эвдрэл: ${modeTxt(modes)}. ` +
      (allSh ? (std ? "Бүх дээж давхарга хоорондын зүсэлтээр эвдэрсэн — <b>хүчинтэй</b>. " : "Зүсэлтээр эвдэрсэн ч s/h ≠ 4 — D2344-ийн стандарт бус тохиргоо. ") : nFl ? `<b>${nFl} дээж гулзайлтаар эвдэрсэн</b>: σ/τ = 2s/h тул s/h ихсэхэд гадна давхарга түрүүлнэ — хүчингүй, s/h = 4 болго. ` : "<b>Богино зайд ачааны хошууны дор няцарсан</b> (уян бус хэв гажилт) — хүчингүй. ") +
      `Хотойлтын ${nf(s.cs / s.C * 100, 0)} % нь зүсэлтийн — SBS-ээс модуль тооцдоггүй. ` + (bLast && !bLast.nom && bLast.fk === l.fk && bLast.rk === l.rk ? `D2734-өөр V_v = ${nf(bLast.Vv, 2)} % — 1 % хоосон зай ILSS-ийг ≈ 7 %-иар бууруулна. ` : "") +
      (rr2.rt && rr2.hw ? `Халуун/чийгийн хадгалалт: ${nf(rr2.hw / rr2.rt * 100, 0)} % (${nf(rr2.hw, 1)} / ${nf(rr2.rt, 1)} МПа) — матриц ба завсрын гадаргуу чийгт мэдрэг.` : ""));
    setChart(); dirty = true;
  }
  function sbsAna() {
    const l = lamNow(), s = sbsCalc(l), srs = s.sfl / (2 * s.ils);
    [3, 4, 6, 8, 10, 12].forEach((sr) => { const Ls = sr * s.h, cb = Ls ** 3 / (4 * s.E1 * s.b * s.h ** 3), cs = 0.3 * Ls / (s.G13 * s.b * s.h);
      X.row(["σ/τ шинжилгээ", `s/h = ${sr}`, `σ_max/τ_max = ${2 * sr}`, `зүсэлтийн хотойлт ${nf(cs / (cb + cs) * 100, 0)} %`, `P_гулз/P_зүс = ${nf(srs / sr, 2)}`, sr < 3.5 ? "няцрах эрсдэл" : sr > srs ? "гулзайлт түрүүлнэ" : sr === 4 ? "D2344 стандарт" : "зүсэлт"]); });
    X.result(`<b>Богино дам нурууны хүчдэл:</b> σ_max = 3Ps/(2bh²), τ_max = 3P/(4bh) → σ/τ = 2s/h. Гулзайлт түрүүлэх зааг s/h* = σ_f/(2·τ_ILSS) ≈ <b>${nf(srs, 1)}</b> (σ_f ≈ ${nf(s.sfl, 0)} МПа, хольцын дүрмээр E₁ = ${nf(s.E1 / 1000, 1)} ГПа, G₁₃ = ${nf(s.G13 / 1000, 2)} ГПа). s/h = 4-т τ давамгайлж, хотойлтын их хэсэг зүсэлтийн тул SBS нь зөвхөн <b>харьцуулах (apparent) ILSS</b> өгнө.`);
  }
  /* ---- D5528 DCB: MBT, CC, MCC ---- */
  function reduce() {
    const d = dcbMat(), pr = dRes.filter((q) => q.a > A0 + 0.5), ok = pr.length >= 3;
    const f1 = ok ? lfit(pr.map((q) => [q.a, Math.cbrt(q.d / q.P)])) : null, Dl = f1 && Math.abs(f1.b) > 1e-12 ? clamp(f1.a / f1.b, -50, 50) : 0;
    const f2 = ok ? lfit(pr.map((q) => [Math.log(q.a), Math.log(q.d / q.P)])) : null, nC = f2 ? f2.b : NaN;
    const f3 = ok ? lfit(pr.map((q) => [Math.cbrt(q.d / q.P), q.a / (2 * d.ha)])) : null, A1 = f3 && f3.b > 1e-9 ? f3.b : NaN;
    dRes.forEach((q) => { const C = q.d / q.P, Fc = q.d / q.a > 0.4 ? 1 - 0.3 * (q.d / q.a) ** 2 - 1.5 * q.d * 3 / (q.a * q.a) : 1; q.Fc = Fc;
      q.Gm = 3 * q.P * q.d / (2 * DB * (q.a + Math.abs(Dl))) * Fc * 1000; q.Gc = nC * q.P * q.d / (2 * DB * q.a) * Fc * 1000; q.Gx = 3 * q.P * q.P * Math.pow(C, 2 / 3) / (2 * A1 * DB * 2 * d.ha) * Fc * 1000; });
    return { Dl, nC, A1, r2: f1 ? f1.r2 : NaN };
  }
  function dcbFinish() {
    red = reduce(); const d = dcbMat(), g0 = dRes[0], pr = dRes.slice(1), mG = pr.length ? pr.reduce((a, q) => a + q.Gm, 0) / pr.length : NaN, dmx = dRes.reduce((a, q) => Math.max(a, q.d / q.a), 0);
    dRes.forEach((q, i) => X.row(["DCB D5528", `${nm(d.f.n)}/${nm(d.m.n)}, 2h ${nf(2 * d.ha, 2)} мм`, `a = ${nf(q.a, 1)} мм`, `P ${nf(q.P, 1)} Н, δ ${nf(q.d, 2)} мм`, `MBT ${nf(q.Gm, 0)} · CC ${nf(q.Gc, 0)} · MCC ${nf(q.Gx, 0)} Ж/м²`, i === 0 ? "эхлэл (NL)" : "тархалт (R муруй)"]));
    if (dRes.length >= 4 && Number.isFinite(red.A1)) X.step(5);
    X.result(g0 ? `<b>ASTM D5528:</b> эхлэлийн (NL) G_IC = <b>${nf(g0.Gm, 0)} Ж/м²</b> (MBT, Δ = ${nf(red.Dl, 1)} мм), CC ${nf(g0.Gc, 0)} (n = ${nf(red.nC, 2)}), MCC ${nf(g0.Gx, 0)} Ж/м²; тархалтын дундаж ${nf(mG, 0)} Ж/м² — ширхгийн гүүрээр R муруй өссөн. ` +
      `${dmx > 0.4 ? `δ/a хамгийн их ${nf(dmx, 2)} > 0.4 — их шилжилтийн засвар F хэрэглэв (нимгэн мөр).` : `δ/a ≤ ${nf(dmx, 2)} — F засвар шаардлагагүй.`} ${d.m.G1c > 400 ? "Бат бэхжүүлсэн матриц давхарга салалтыг их эсэргүүцнэ, харин зуурамтгай — инфузийн хугацааг шалга." : "Хэврэг матрицтай ламинатад цохилтын дараах давхарга салалт гол эрсдэл."}` : "<b>DCB:</b> ан цав тархаагүй.");
    setChart(); dirty = true;
  }
  function dcbCmp() {
    if (dRes.length < 4) return; const pr = dRes.slice(1), mm = (k) => pr.reduce((a, q) => a + q[k], 0) / pr.length, g0 = dRes[0], v = [["MBT", g0.Gm, mm("Gm")], ["CC", g0.Gc, mm("Gc")], ["MCC", g0.Gx, mm("Gx")]];
    v.forEach((z) => X.row(["D5528 өгөгдөл боловсруулах", z[0], `NL: ${nf(z[1], 0)} Ж/м²`, `тархалт: ${nf(z[2], 0)} Ж/м²`, `MBT-ээс ${nf((z[1] / v[0][1] - 1) * 100, 1)} %`, z[1] <= Math.min(v[0][1], v[1][1], v[2][1]) + 1e-9 ? "хамгийн консерватив" : ""]));
    X.result(`<b>Гурван арга:</b> MBT (дам нурууны засвартай онол), CC (C = Raⁿ, n = ${nf(red ? red.nC : NaN, 2)}), MCC (a/2h – C^⅓, A₁ = ${nf(red ? red.A1 : NaN, 1)}) нь 1–3 %-д тохирно; D5528 бүгдийг тайлагнах ба MBT-г ихэвчлэн консерватив гэж үздэг. Хамгийн их зөрүү: ${nf(Math.max(...v.map((z) => Math.abs(z[1] / v[0][1] - 1))) * 100, 1)} %.`);
  }

  function setChart() {
    X.bars(null);
    if (sec === "inf") { const c = infCalc(), th = [];
      X.chartCfg({ x: "Хугацаа t, мин", y: "Фронтын байрлал x_f, м", type: "both", series: [{ n: "Хэмжсэн фронт", c: "#2563eb" }, { n: "Дарси, нэрлэсэн K", c: "#94a3b8" }], xr: null, yr: [0, +(c.Lf * 1.05).toFixed(2)], logy: false, lines: [{ x: +(c.tg / 120).toFixed(1), n: "½ t_gel", c: "#dc2626" }] });
      for (let i = 0; i <= 20; i++) th.push([+(c.tf * i / 20 / 60).toFixed(2), +(c.Lf * Math.sqrt(i / 20)).toFixed(3)]); X.plotSet(0, an && an.k === "inf" ? an.pts.slice(0, an.np) : inf ? inf.pts : []); X.plotSet(1, th); }
    else if (sec === "burn") { X.chartCfg({ x: "Дээж (сүүлийн 12)", y: "Хоосон зай V_v, %", type: "line", series: [{ n: "V_v", c: "#2563eb" }], xr: null, yr: null, logy: false, lines: [{ y: 2, n: "2 % шалгуур", c: "#dc2626" }] });
      if (bns.length) X.bars(bns.map((z, i) => [`${i + 1}`, +z[0].toFixed(2), !z[1] ? "#94a3b8" : z[0] > 2 ? "#dc2626" : "#16a34a"])); }
    else if (sec === "sbs") { const S5 = ["#dc2626", "#2563eb", "#16a34a", "#d97706", "#7c3aed"];
      X.chartCfg({ x: "Хошууны шилжилт δ, мм", y: "Ачаа P, кН", type: "line", series: S5.map((c, i) => ({ n: `${i + 1}-р дээж`, c })), xr: null, yr: null, logy: false, lines: [] });
      if (sbsC && !an) sbsC.forEach((z, i) => X.plotSet(i, z.pts)); }
    else if (!dcb && dRes.length >= 3 && Number.isFinite(dRes[0].Gm)) {
      X.chartCfg({ x: "Ан цавын урт a, мм", y: "G_I, Ж/м² (R муруй)", type: "both", series: [{ n: "MBT", c: "#dc2626" }, { n: "CC", c: "#2563eb" }, { n: "MCC", c: "#16a34a" }], xr: [A0 - 2, 102], yr: null, logy: false, lines: [] });
      ["Gm", "Gc", "Gx"].forEach((k, i) => X.plotSet(i, dRes.filter((q) => Number.isFinite(q[k])).map((q) => [q.a, +q[k].toFixed(1)]))); }
    else { X.chartCfg({ x: "Нээлт δ, мм", y: "Ачаа P, Н", type: "line", series: [{ n: "P–δ (DCB)", c: "#dc2626" }], xr: null, yr: null, logy: false, lines: [] }); X.plotSet(0, dcb ? dcb.pd : pdLast); }
  }
  function drawScr() {
    dirty = false;
    pnl.scr.set((cx, W, H) => {
      if (sec === "inf") { const c = infCalc(), q = an && an.k === "inf" ? an : null, okT = c.tf <= 0.5 * c.tg;
        board(cx, W, H, `VARTM · ${nm(c.f.n)} / ${nm(c.r.n)} · ${c.n} давхарга`, [["Δp = p_атм − p_вак", `${nf(c.pa, 1)} − ${nf(c.pv, 1)} = ${nf(c.dP, 1)} кПа`], ["V_f (шахалт) / зузаан h", `${nf(c.Vf * 100, 1)} % / ${nf(c.h, 2)} мм`],
          ["K (Козени–Карман) / K_eff", `${sci(c.K, 2)} / ${sci(c.Ke, 2)} м²`], ["μ(T) / t_gel(T)", `${nf(c.mu, 3)} Па·с / ${nf(c.tg / 60, 0)} мин`], ["t_fill = φμL²/(2KΔp)", `${nf(c.tf / 60, 1)} мин ${okT ? "≤" : ">"} ½t_gel`, okT ? "#86efac" : "#fca5a5"],
          ["Ca* = μv/(γcosθ) / t_z", `${sci(c.Ca, 1)} / ${nf(c.tz, 0)} с`], ["Уут / сүүлийн K_хэмж", `${leak.ok ? "битүү" : "шалгаагүй"} / ${inf ? sci(inf.Km, 2) + " м²" : "—"}`, leak.ok ? "#86efac" : "#fde68a"]], { x1: W * 0.5, lh: 36, fs: 19 });
        const xf = q ? q.xf : inf ? inf.xEnd : 0, A = axes(cx, 90, H - 160, W - 130, 100, [0, c.Lf], [0, c.pa], { nx: 5, ny: 2, dy: 0, xl: "x, м (оролтоос)", yl: "Давирхайн даралт p(x), кПа" });
        if (xf > 0.001) poly(cx, [[0, c.pa], [Math.min(xf, c.Lf), c.pv], [c.Lf, c.pv]], A, "#f59e0b", 3); }
      else if (sec === "burn") { const b = bLast, l = lamNow();
        if (!b) { board(cx, W, H, "ASTM D3171 / D2734 — V_f ба хоосон зай", [["Ламинат", l.nom ? "жишиг (инфуз хийгээгүй)" : "инфузийн хавтан"], ["Ширхэг / давирхай", `${nm(FIB[l.fk].n)} / ${nm(RES[l.rk].n)}`], ["Арга", MET[opt(P.met, MET, "g")]], ["ρ_m", RD[P.rd === "liq" ? "liq" : "cast"]], ["Дээж", "25 × 25 мм × h, 3 ширхэг"]], { x1: W * 0.34 }); return; }
        const rows = []; b.sp.forEach((s, i) => { rows.push([`${i + 1}: m_a / m_w / m_r, г`, `${nf(s.ma, 4)} / ${nf(s.mw, 4)} / ${nf(s.mr, 4)}`]); rows.push(["     ρ_c · W_f · V_f · V_v", `${nf(s.rc, 3)} · ${nf(s.Wf * 100, 1)} · ${nf(s.Vf, 1)} · ${nf(s.Vv, 2)} %`, s.Vv < -0.3 || s.Vv > 2 ? "#fca5a5" : "#86efac"]); });
        rows.push(["Дундаж V_f / V_v", `${nf(b.Vf, 2)} % / ${nf(b.Vv, 2)} ± ${nf(b.sd, 2)} %`, "#fde68a"]); rows.push(["Арга / ρ_m", `${b.mOK ? "тохирох" : "ТОХИРОХГҮЙ"} / ${b.rd === "liq" ? "шингэний (буруу)" : "цутгамал"}`, b.mOK && b.rd !== "liq" ? "#86efac" : "#fca5a5"]);
        board(cx, W, H, `D3171-${b.met.toUpperCase()} / D2734 · ${nm(FIB[b.fk].n)} / ${nm(RES[b.rk].n)}${b.nom ? " (жишиг)" : ""}`, rows, { x1: W * 0.42, lh: 46, fs: 19 }); }
      else if (sec === "sbs") { const l = lamNow(), s = sbsCalc(l), z = sbsL, std = Math.abs(s.sr - 4) < 1e-6;
        board(cx, W, H, `ASTM D2344 · ${nm(s.f.n)} / ${nm(s.m.n)} · ${CND[s.hw ? "hw" : "rt"]}`, [["Дээж h × b × ℓ", `${nf(s.h, 2)} × ${nf(s.b, 2)} × ${nf(s.len, 1)} мм`], ["s/h · σ_max/τ_max = 2s/h", `${nf(s.sr, 1)} · ${nf(2 * s.sr, 1)}${std ? " (стандарт)" : ""}`, std ? "#86efac" : "#fde68a"],
          ["E₁ / G₁₃ (хольцын дүрэм)", `${nf(s.E1 / 1000, 1)} / ${nf(s.G13 / 1000, 2)} ГПа`], ["Хотойлтын зүсэлтийн хэсэг", `${nf(s.cs / s.C * 100, 0)} %`], ["F_sbs (5 дээж), МПа", z ? z.F5.map((v) => nf(v, 1)).join(" / ") : "—", "#fde68a"],
          ["x̄ ± s (CV)", z ? `${nf(z.F, 1)} ± ${nf(z.sd, 1)} МПа (${nf(z.cv, 1)} %)` : "—"], ["Эвдрэлийн хэлбэр", z ? modeTxt(z.modes) : "—", z ? (z.ok ? "#86efac" : "#fca5a5") : null]], { x1: W * 0.44, lh: 50, fs: 19 }); }
      else { const d = dcbMat(), q = dcb, z = q || dRes[dRes.length - 1], g0 = dRes[0], pr = dRes.slice(1), mG = pr.length && Number.isFinite(pr[0].Gm) ? pr.reduce((a, w) => a + w.Gm, 0) / pr.length : NaN;
        board(cx, W, H, `ASTM D5528 DCB · ${nm(d.f.n)} / ${nm(d.m.n)}`, [["b × 2h, a₀", `${DB} × ${nf(2 * d.ha, 2)} мм, ${A0} мм`], ["E₁₁ (хольцын дүрэм)", `${nf(d.E1 / 1000, 1)} ГПа`], ["δ / P / a", z ? `${nf(z.d, 1)} мм / ${nf(z.P, 1)} Н / ${nf(z.a, 1)} мм` : "—", "#fde68a"],
          ["MBT Δ / CC n / MCC A₁", red ? `${nf(red.Dl, 1)} / ${nf(red.nC, 2)} / ${nf(red.A1, 1)}` : "—"], ["G_IC (NL) MBT/CC/MCC", g0 && Number.isFinite(g0.Gm) ? `${nf(g0.Gm, 0)} / ${nf(g0.Gc, 0)} / ${nf(g0.Gx, 0)}` : "—", "#86efac"], ["G_R тархалт (MBT)", Number.isFinite(mG) ? `${nf(mG, 0)} Ж/м²` : "—"]], { x1: W * 0.33, w: W * 0.63, lh: 52, fs: 19 });
        const pd = q ? q.pd : pdLast; if (pd.length > 1) { let dm = 1, pm = 1; for (const p of pd) { if (p[0] > dm) dm = p[0]; if (p[1] > pm) pm = p[1]; } const A = axes(cx, W * 0.7, 90, W * 0.27, H - 190, [0, dm * 1.05], [0, pm * 1.1], { nx: 2, ny: 3, dx: 0, dy: 0, xl: "δ, мм", yl: "P, Н" }); poly(cx, pd, A, "#f87171", 3); } }
    });
  }

  const I = {
    title: "Композит үйлдвэрлэл ба сорилт: вакуум инфуз (Дарсийн хууль), шатаах аргаар V_f ба хоосон зай (ASTM D3171/D2734), богино дам нурууны зүсэлт (D2344), давхарга салалт DCB (D5528)",
    goal: "Хуурай даавуунд <b>вакуум инфуз</b> хийж Дарсийн хуулиар дүүргэх хугацаа ба x_f(t)-ийг гель болох хугацаатай тулгаж, нэвчилт K-г хэмжих; уутны битүүмжлэл ба ирмэгийн урсгалын (race-tracking) нөлөөг харах; гарсан ламинатаас <b>шатаах/уусгах</b> аргаар V_f, хоосон зайг тодорхойлох; " +
      "<b>богино дам нурууны</b> сорилоор давхарга хоорондын зүсэлтийн бат бэх ба эвдрэлийн хэлбэрийн хүчинтэй байдлыг шалгах; <b>DCB</b>-ээр G_IC ба R муруйг MBT, CC, MCC аргаар үнэлэх.",
    kit: ["Шилэн хэв, хуурай UD даавуу: E-шил / T700 нүүрстөрөгч / базальт", "Вакуумын уут, битүүмжлэх тууз, урсгалын тор, хуулах даавуу, спираль шланг", "Вакуум насос (≤ 5 мбар абс.), барих сав, даралт мэдрэгч 0.1 мбар", "Муфель зуух 600 °C, шаазан тигель, HNO₃ уусгалтын төхөөрөмж, аналитик жин 0.1 мг, D792 дүрэх хэрэгсэл", "Сорилтын машин 5 кН: D2344 тоноглол (Ø6/Ø3 мм), DCB нугас, ан цавын томруулагч"],
    theory: "<p><b>Вакуум инфуз, Дарсийн хууль:</b> u = −(K/μ)·∂p/∂x; шугаман урсгалд x_f(t) = √(2KΔp·t/(φμ)), t_fill = φμL²/(2KΔp), φ = 1 − V_f. Хуурай бэлдэцийн шахалт Δp = p_атм − p_вак → V_f = V₀(1 + Δp)^B; K = K₀(1 − V_f)³/V_f² (Козени–Карманы хэлбэр). Урсгалын тор (K ≈ 2·10⁻⁸ м², 0.8 мм) эквивалент K-г ихэсгэнэ; зузаанаар нэвчих хугацаа t_z = φμh²/(2K_zΔp), K_z ≈ K/100. x_f²–t шулууны налалтаас K-г буцааж олно (нэг чиглэлт урсгалын арга, ISO 4410). Улаанбаатарт p_атм ≈ 86.6 кПа тул Δp ба V_f бага.</p>" +
      "<p>μ(T) = μ₂₅·exp[E_a/R·(1/T − 1/298)], t_gel ≈ t_gel,25·2^{−(T−25)/10}; дүрэм: t_fill ≤ ½·t_gel. Хувиргасан капилляр тоо Ca* = μv/(γcosθ) ≈ 2.5·10⁻³ орчимд хоосон зай хамгийн бага (бага Ca* — боодол хоорондын, их Ca* — боодол доторх бөмбөлөг). Ирмэгийн завсраар урсгал түрүүлж агааржуулалтыг хаавал хаагдсан агаар Бойлийн хуулиар p_вак-аас ≈ (p_атм + p_вак)/2 хүртэл шахагдаж хуурай толбо үлдэнэ.</p>" +
      "<p><b>ASTM D3171 / D2734:</b> ρ_c = m_a·ρ_w/(m_a − m_w) (D792); W_f = m_r/m_a; V_f = W_f·ρ_c/ρ_f; V_m = (1 − W_f)·ρ_c/ρ_m; V_v = 100 − (V_f + V_m). G арга (565 °C-д шатаах) — шил, базальт; нүүрстөрөгч исэлддэг тул A арга (HNO₃). Хоосон зай нь хоёр том тооны бага зөрүү — ρ_m-ийг хатуурсан цутгамал дээжээр хэмжинэ (хатуурлын агшилт 4–6 %).</p>" +
      "<p><b>ASTM D2344:</b> b = 2h, s = 4h, хошуу Ø6 мм, тулгуур Ø3 мм, 1 мм/мин; F_sbs = 0.75·P_m/(b·h). σ_max/τ_max = 2s/h — s/h ихсэхэд гулзайлт түрүүлж, бага үед ачааны дор няцарна; зөвхөн давхарга хоорондын зүсэлтээр эвдэрсэн дээж хүчинтэй. E₁ = E_fV_f + E_m(1 − V_f), 1/G₁₃ = V_f/G_f + (1 − V_f)/G_m (хольцын дүрэм).</p>" +
      "<p><b>ASTM D5528 DCB:</b> ≤ 13 мкм хальсан эхлэл a₀ ≈ 50 мм, 1–5 мм/мин. MBT: G_I = 3Pδ/(2b(a + |Δ|)); CC: C = Raⁿ → G_I = nPδ/(2ba); MCC: a/2h = A₁C^⅓ + A₀ → G_I = 3P²C^⅔/(2A₁b·2h). δ/a > 0.4 бол F = 1 − 0.3(δ/a)² − 1.5(δt/a²). Эхлэл — NL цэг; цааш ширхгийн гүүрээр R муруй өснө. Материалын тоонууд — сургалтын утга.</p>",
    safety: "Эпокси ба амин хатууруулагч — арьс, амьсгалын харшил: нитрил бээлий, агааржуулалт; саванд их хэмжээгээр хатуурвал экзотерм 150 °C хүрч утаа гарна. MEKP — хүчтэй исэлдүүлэгч, нүдэнд аюултай, хурдасгууртай шууд бүү холь. Шилэн/нүүрстөрөгч тоос — FFP3 маск, усан хөргөлттэй зүсэлт. HNO₃ уусгалт — татах шүүгээ, NO₂ хий, нүүрний хаалт. Муфель 565 °C — хямсаа, халуунд тэсвэртэй бээлий. DCB дээж огцом салж болно — нүдний шил.",
    steps: ["Вакуумын уналтын сорилоор уутны битүүмжлэлийг баталгаажуулна (≤ 10 мбар / 10 мин)", "Инфузийг t_fill ≤ ½·t_gel-д хуурай толбогүй дүүргэж, x_f²–t-ээс K-г тооцно", "D3171-ийн тохирох арга ба цутгамал ρ_m-ээр V_f, V_v-г 3 дээжээр тодорхойлно",
      "Инфузийн хавтангийн хоосон зай V_v ≤ 2 % болохыг баталгаажуулна", "D2344: s/h = 4, 5 дээж бүгд давхарга хоорондын зүсэлтээр эвдэрнэ", "D5528: DCB-ээр G_IC-г MBT, CC, MCC-ээр тооцож R муруй байгуулна"],
    params: [
      { k: "sec", n: "Хэсэг", opts: [["inf", "Вакуум инфуз (VARTM) — Дарси"], ["burn", "V_f ба хоосон зай (D3171 / D2734)"], ["sbs", "Богино дам нуруу — ILSS (D2344)"], ["dcb", "DCB давхарга салалт (D5528)"]], v: "inf" },
      { k: "fib", n: "Ширхэг (даавуу)", opts: Object.keys(FIB).map((k) => [k, FIB[k].n]), v: "eg" },
      { k: "res", n: "Давирхай", opts: Object.keys(RES).map((k) => [k, RES[k].n]), v: "ep" },
      { k: "n", n: "Давхаргын тоо", min: 6, max: 20, step: 1, v: 10 },
      { k: "L", n: "Урсгалын урт L", u: "м", min: 0.3, max: 2.5, step: 0.1, v: 1.2 },
      { k: "inl", n: "Давирхайн оролт", opts: [["e", "Нэг ирмэгээс (шугаман урсгал)"], ["c", "Төвөөс хоёр тийш (L/2)"]], v: "e" },
      { k: "fm", n: "Урсгалын тор (flow mesh)", bool: true, v: false },
      { k: "site", n: "Байршил (агаарын даралт)", opts: Object.keys(SITE).map((k) => [k, SITE[k][0]]), v: "ub" },
      { k: "pv", n: "Уутан доторх даралт (абс.)", u: "кПа", min: 1, max: 40, step: 0.5, v: 3 },
      { k: "T", n: "Давирхай ба цехийн температур", u: "°C", min: 12, max: 40, step: 1, v: 23 },
      { k: "dg", n: "Давирхайг вакуумд хийгүйжүүлсэн", bool: true, v: false },
      { k: "edge", n: "Бэлдэцийн ирмэгийг хэвтэй нягт тааруулсан", bool: true, v: false },
      { k: "met", n: "D3171 арга", opts: Object.keys(MET).map((k) => [k, MET[k]]), v: "g" },
      { k: "rd", n: "Давирхайн нягт ρ_m", opts: Object.keys(RD).map((k) => [k, RD[k]]), v: "cast" },
      { k: "sr", n: "Тулгуурын зай / зузаан s/h", min: 3, max: 14, step: 0.5, v: 4 },
      { k: "cnd", n: "SBS нөхцөлжүүлэлт", opts: Object.keys(CND).map((k) => [k, CND[k]]), v: "rt" },
      { k: "rate", n: "DCB шилжилтийн хурд", u: "мм/мин", min: 1, max: 5, step: 0.5, v: 2 },
    ],
    actions: [{ k: "run", n: RUN.inf, pri: true, icon: "play" }, { k: "aux", n: AUX.inf, icon: "calc" }, { k: "new", n: "Шинэ цуврал (seed)", icon: "shuffle" }],
    chart: { x: "t, мин", y: "x_f, м", type: "both", series: [{ n: "x_f" }] },
    cols: ["Сорил", "Материал / нөхцөл", "Хэмжилт 1", "Хэмжилт 2", "Хэмжилт 3", "Дүгнэлт"],
    view: { pos: [0, 6.6, 13.4], target: [0, 2.0, 0] },
    reset() { seed = newSeed(); an = null; leak = newLeak(rng(seed ^ 0x1ea)); lam = inf = bLast = sbsL = sbsC = null; bns = []; ret = {}; resetD(); colors(); lookS = ""; show(); idleInf(); rsn.scale.y = 1; crG.position.set(BX, 0.48, BZ - 0.1); setPump(`${nf(num(P.pv, 1, 40, 3) * 10, 0)} мбар`, "вакуум"); bal.scr.set(["0.0000 г", "бэлэн"]); setChart(); X.result(null); dirty = true; },
    onParam(k) {
      if ((k === "fib" || k === "res" || k === "n") && !an && !dcb) { resetD(); bLast = null; sbsL = null; sbsC = null; }
      colors(); show(); if (!an && (k === "inl" || k === "sec")) idleInf(); if (!an) setPump(`${nf(num(P.pv, 1, 40, 3) * 10, 0)} мбар`, "вакуум"); setChart(); dirty = true;
    },
    onAction(k) {
      if (k === "new") { an = null; seed = newSeed(); leak = newLeak(rng(seed ^ 0x1ea)); lam = inf = bLast = sbsL = sbsC = null; bns = []; ret = {}; resetD(); idleInf(); rsn.scale.y = 1; crk.visible = false; fur.set(20, false); lqM.color.copy(LQ0); crG.position.set(BX, 0.48, BZ - 0.1); show(); setChart(); X.result(null); dirty = true; return; }
      if (an || dcb) return;
      if (k === "run") { if (sec === "inf") infStart(); else if (sec === "burn") burnStart(); else if (sec === "sbs") sbsStart(); else { resetD(); const dm = dcbMat(); dcb = { d: 0, a: A0, P: 0, pd: [[0, 0]], da: 0, dm, r: rng(seed ^ (nRun++ * 17 + 0xdcb)) }; setChart(); } show(); dirty = true; return; }
      if (k === "aux") { if (sec === "inf") { an = { k: "leak", t: 0, D: 2, q: leak.q }; show(); } else if (sec === "burn") burnUnc(); else if (sec === "sbs") sbsAna(); else dcbCmp(); dirty = true; }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); const gt = g8(dt);
      if (an) { an.t += dt; const u = clamp(an.t / an.D, 0, 1), k = an.k;
        if (k === "inf") infAnim(u, gt); else if (k === "leak") { if (gt) setPump(`${nf(num(P.pv, 1, 40, 3) * 10 + an.q * 10 * u, 1)} мбар`, `насос хаалттай ${nf(10 * u, 1)} мин`); } else if (k === "burn") burnAnim(u, gt); else sbsAnim(u, gt);
        if (an.t >= an.D) { if (k === "inf") finishInf(); else if (k === "leak") finishLeak(); else if (k === "burn") finishBurn(); else finishSbs(); show(); } }
      if (dcb) { const q = dcb, d = q.dm, v = num(P.rate, 1, 5, 2) * 2.5; q.d += v * dt; let C = dcbC(d, q.a); q.P = q.d / C;
        for (let it = 0; it < 60; it++) { const G = 3 * q.P * q.d / (2 * DB * (q.a + d.Dl)) * 1000, Gr = GR(d, q.a - A0) * (1 + q.r.g() * 0.01); if (G < Gr) break; q.a += 0.1; C = dcbC(d, q.a); q.P = q.d / C; }
        if (q.a >= A0 + q.da + 5 || (q.a > A0 + 0.05 && q.da === 0)) { q.da = q.a - A0; dRes.push({ a: +(q.a + 0.3 * q.r.g()).toFixed(1), P: q.P, d: q.d }); } // a — томруулагчаар уншсан (±0.5 мм)
        if (gt) { q.pd.push([+q.d.toFixed(3), +q.P.toFixed(2)]); if (q.pd.length > 400) q.pd.shift(); X.plotSet(0, q.pd); dirty = true; }
        dcbPose(q.a, q.d);
        if (q.a >= 100 || q.d > 60) { pdLast = q.pd; dcb = null; dcbFinish(); show(); } }
      if (dirty && gt) drawScr();
    },
    read() {
      if (sec === "inf") { if (an && an.k === "inf") return [["x_f", nf(an.xf, 2), "м"], ["t", nf(an.tr / 60, 1), "мин"]]; const c = infCalc(); return [["t_fill", nf(c.tf / 60, 1), "мин"], ["½t_gel", nf(c.tg / 120, 0), "мин"], ["V_f", nf(c.Vf * 100, 1), "%"]]; }
      if (sec === "burn") return bLast ? [["V_f", nf(bLast.Vf, 1), "%"], ["V_v", nf(bLast.Vv, 2), "%"]] : [["Ламинат", lamNow().nom ? "жишиг" : "инфузийн"]];
      if (sec === "sbs") return sbsL ? [["F_sbs", nf(sbsL.F, 1), "МПа"], ["CV", nf(sbsL.cv, 1), "%"]] : [["s/h", nf(num(P.sr, 3, 14, 4), 1)]];
      return dcb ? [["δ", nf(dcb.d, 2), "мм"], ["P", nf(dcb.P, 1), "Н"], ["a", nf(dcb.a, 1), "мм"]] : [["G_IC (MBT)", dRes.length && Number.isFinite(dRes[0].Gm) ? nf(dRes[0].Gm, 0) : "—", "Ж/м²"]];
    },
    busy: () => !!an || !!dcb,
    snap: () => ({ seed, lam: lam ? [lam.fk, lam.rk, lam.n, +lam.Vf.toFixed(4), +lam.h.toFixed(3), lam.Vv, lam.dry, lam.ok ? 1 : 0] : null, lk: [+leak.q.toFixed(3), leak.ok ? 1 : 0],
      inf: inf ? [+inf.tf.toFixed(1), +inf.tg.toFixed(1), inf.Km, +inf.fill.toFixed(2), inf.rt ? 1 : 0, inf.gel ? 1 : 0, inf.Lf, +inf.xEnd.toFixed(3), inf.ok ? 1 : 0, inf.cen ? 1 : 0, +inf.ld.toFixed(4)] : null, ip: inf ? inf.pts : null,
      bl: bLast ? [bLast.met, bLast.rd, bLast.fk, bLast.rk, bLast.nom ? 1 : 0, bLast.sp.map((s) => [+s.ma.toFixed(5), +s.mw.toFixed(5), +s.mr.toFixed(5)])] : null, bn: bns.map((z) => [+z[0].toFixed(3), z[1]]),
      sb: sbsL ? [sbsL.sr, sbsL.hw ? 1 : 0, sbsL.F5.map((v) => +v.toFixed(2)), sbsL.modes] : null, dR: dRes.map((q) => [q.a, +q.P.toFixed(3), +q.d.toFixed(3)]) }),
    load(s) {
      if (!s || typeof s !== "object") return; const lk = JSON.stringify(s); if (lk === ldK) return; ldK = lk; seed = (+s.seed >>> 0) || seed; an = null; dcb = null;
      const a = s.lam; lam = Array.isArray(a) && has(FIB, a[0]) && has(RES, a[1]) ? { fk: a[0], rk: a[1], n: Math.round(num(a[2], 6, 20, 10)), Vf: num(a[3], 0.3, 0.7, 0.55), h: num(a[4], 0.5, 20, 4), Vv: num(a[5], 0, 10, 1), dry: num(a[6], 0, 100, 0), ok: !!a[7], nom: false } : null;
      if (Array.isArray(s.lk)) leak = { q: num(s.lk[0], 0, 20, 1), ok: !!s.lk[1] };
      const b = s.inf; inf = Array.isArray(b) ? { tf: num(b[0], 0, 1e7, 0), tg: num(b[1], 1, 1e6, 1), Km: num(b[2], 0, 1, 0), fill: num(b[3], 0, 100, 0), rt: !!b[4], gel: !!b[5], Lf: num(b[6], 0.1, 3, 1), xEnd: num(b[7], 0, 3, 0), ok: !!b[8], cen: !!b[9], ld: num(b[10], 0, 3, 0), pts: ptsIn(s.ip, 20) } : null;
      bLast = null; const c = s.bl; if (Array.isArray(c) && has(FIB, c[2]) && has(RES, c[3]) && Array.isArray(c[5])) { const rd = c[1] === "liq" ? "liq" : "cast", sp = c[5].slice(0, 3).filter((z) => Array.isArray(z)).map((z) => calcB(num(z[0], 0.01, 100, 1), num(z[1], 0, 100, 0.5), num(z[2], 0, 100, 0.5), FIB[c[2]], RES[c[3]], rd)); if (sp.length) bLast = mkB(sp, opt(c[0], MET, "g"), rd, c[2], c[3], !!c[4]); }
      bns = Array.isArray(s.bn) ? s.bn.slice(-12).filter((z) => Array.isArray(z)).map((z) => [num(z[0], -50, 100, 0), z[1] ? 1 : 0]) : [];
      sbsL = null; sbsC = null; const e = s.sb; if (Array.isArray(e) && Array.isArray(e[2]) && Array.isArray(e[3])) { const F5 = e[2].slice(0, 5).map((v) => num(v, 0, 500, 0)), ms = e[3].slice(0, 5).map((v) => opt(v, MOD, "sh")); if (F5.length) sbsL = mkS(F5, ms, num(e[0], 3, 14, 4), !!e[1]); }
      resetD(); dRes = Array.isArray(s.dR) ? s.dR.slice(0, 24).filter((q) => Array.isArray(q)).map((q) => ({ a: num(q[0], A0, 110, A0), P: num(q[1], 1e-3, 1e4, 1), d: num(q[2], 1e-3, 80, 1) })) : [];
      if (dRes.length) { red = reduce(); pdLast = [[0, 0]].concat(dRes.map((q) => [q.d, q.P])); }
      colors(); show(); idleInf(); setChart(); dirty = true;
    },
    dispose() {},
  };
  return I;
};

/* ======================= am — нэмэлт үйлдвэрлэл: слайсер, процессын цонх, Архимедийн нягт, анизотропи, өртөг ======================= */
M.am = (X) => {
  const P = X.p;
  // s — цул материалын суналтын бат бэх, МПа; w — давхарга хоорондын гагнаасын коэффициент (h = 0.2 мм-д); v0 — растер хоорондын хоосон зай, %
  const FM = { pla: { n: "PLA", rho: 1.24, s: 60, w: 0.6, v0: 3.0, Tn: "200–215 °C", Tb: "60 °C", pr: 55000, c: "#2563eb" }, abs: { n: "ABS", rho: 1.04, s: 40, w: 0.45, v0: 5.0, Tn: "240–250 °C", Tb: "100 °C, хаалттай камер", pr: 60000, c: "#e2e8f0" },
    petg: { n: "PETG", rho: 1.27, s: 50, w: 0.75, v0: 2.5, Tn: "235–245 °C", Tb: "80 °C", pr: 65000, c: "#0ea5e9" } };
  const ORI = { xy: "XY — хэвтээ", xz: "XZ — ирмэгээрээ", z: "Z — босоо" };
  const TI = { rho: 4.43, c: 670, rhoK: 4430, dT: 1475, A: 0.6, Dth: 4e-6, sg: 40e-6 }; // Ti-6Al-4V, 200 °C урьдчилан халаалт
  const tg = (v) => Number.isFinite(v) ? String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " ₮" : "—", hm = (h) => Number.isFinite(h) ? `${Math.floor(h)} ц ${Math.round((h % 1) * 60)} мин` : "—";
  function geo(proc, ori) { const d = proc === "slm" ? [70, 14, 10] : [170, 20, 4], fa = proc === "slm" ? 1 : 0.8; const [a, b, H] = ori === "z" ? [d[1], d[2], d[0]] : ori === "xz" ? [d[0], d[2], d[1]] : [d[0], d[1], d[2]]; return { a, b, H, fa, A: a * b * fa, V: d[0] * d[1] * d[2] * fa }; }
  function cap(g, W, D) { const cols = Math.max(1, Math.floor(W / (g.a / 100 + 0.1))), rows = Math.max(1, Math.floor(D / (g.b / 100 + 0.1))); return { cols, rows, n: cols * rows }; }
  // FDM слайсер: давхарга бүрийн хана + дүүргэлт → хугацаа, масс, бат бэх
  function fdm(ori) {
    const m = FM[opt(P.fmat, FM, "pla")], h = num(P.lh, 0.1, 0.3, 0.2), inf = num(P.inf, 10, 100, 20) / 100, g = geo("fdm", ori), ew = 0.45, spd = 60, c = cap(g, 2.2, 1.8), N = Math.min(num(P.n, 1, 20, 4) | 0, c.n);
    const nl = Math.ceil(g.H / h), nb = Math.ceil(0.8 / h), ns = Math.min(nl, 2 * nb), nsp = nl - ns, per = 2 * (g.a + g.b) * 1.1, wallA = Math.min(g.A, per * 2 * ew), infA = g.A - wallA;
    const tL = (f) => (wallA / ew) / (spd * 0.5) + (infA * f / ew) / spd, time = (N * (ns * tL(1) + nsp * tL(inf)) + nl * 1.2 + nl * N * 1.5) / 3600 + 0.1;
    const vd = m.v0 * Math.sqrt(h / 0.2) / 100, Vdep = (ns * g.A + nsp * (wallA + infA * inf)) * h, mass = Vdep * (1 - vd) * m.rho / 1000, rApp = mass * 1000 / (g.A * g.H);
    const phiIn = (Wl, nl2) => { const s = Math.min(1, 2 * nb / nl2), wf = clamp(4 * ew / Wl, 0, 1); return s * 0.8 + (1 - s) * (wf + (1 - wf) * inf * 0.8); }; // Wl — давхарга доторх хэмжүүрийн өргөн; ±45° растер ≈ 0.8
    const weld = Math.min(0.95, m.w * (1 + 0.8 * (0.2 - h))), phiZ = (wallA + infA * inf) / g.A;
    const sig = { xy: m.s * (1 - vd) * phiIn(10, Math.ceil(4 / h)), xz: m.s * (1 - vd) * phiIn(4, Math.ceil(20 / h)), z: m.s * (1 - vd) * phiZ * weld };
    const cost = time * 4000 + N * mass * m.pr / 1000 + 2000, warp = m === FM.abs && ori === "xy" ? 1 : 0;
    return { proc: "fdm", m, h, inf, g, N, cap: c.n, nl, ns, time, mass, rApp, rRel: rApp / m.rho, vd, sig, s: sig[ori] || sig.xy, cost, warp, weld };
  }
  // SLM Ti-6Al-4V: E = P/(v·h·t), Розенталийн хайлмалын өргөн, түлхүүр нүхний тоо Ke, Тангийн шалгуур (h/W)² + t/D ≤ 1
  function slmPhys(Pw, v, hs, tl) {
    const vs = v / 1000, W = 1e6 * Math.sqrt(8 * TI.A * Pw / (Math.E * Math.PI * TI.rhoK * TI.c * vs * TI.dT)), Ke = TI.A * Pw / (TI.rhoK * TI.c * TI.dT * Math.sqrt(Math.PI * TI.Dth * vs * TI.sg ** 3));
    const D = 0.6 * W * Math.max(1, (Ke / 55) ** 1.5), Lt = (hs / W) ** 2 + tl / D, lof = Lt > 1 ? Math.min(25, 14 * (Lt - 1) ** 1.3) : 0, kh = Ke > 55 ? Math.min(8, 0.06 * (Ke - 55) ** 1.1) : 0;
    return { E: Pw / (v * hs / 1000 * tl / 1000), W, D, Ke, Lt, lof, kh, cls: lof > 0.5 ? 0 : kh > 0.5 ? 2 : 1 };
  }
  function slm(ori, seedR) {
    const Pw = num(P.pw, 100, 400, 280), v = num(P.v, 400, 2000, 1200), hs = num(P.hs, 60, 160, 120), tl = num(P.tl, 20, 60, 30), g = geo("slm", ori), c = cap(g, 2.1, 1.5), N = Math.min(num(P.n, 1, 20, 4) | 0, c.n), hip = !!P.hip;
    const ph = slmPhys(Pw, v, hs, tl), r = seedR || rng(seed ^ 0x51), gas = 0.06 + 0.06 * r(), pAB = ph.lof + ph.kh + gas, pFin = hip ? 0.35 * ph.lof : pAB, pArch = pFin - 0.35 * ph.lof; // нээлттэй сүвийг ус дүүргэнэ
    const nl = Math.ceil((g.H + 3) / (tl / 1000)), per = 2 * (g.a + g.b), tLay = N * (g.A / (v * hs / 1000) + per / (v * 0.8)) + 9, time = nl * tLay / 3600 + 0.75, mass = g.V * (1 - pFin / 100) * TI.rho / 1000;
    const base = hip ? { xy: [960, 14], z: [950, 13.5] } : { xy: [1150, 9], z: [1100, 6.5] }, bz = ori === "z" ? base.z : base.xy, kl = ori === "z" ? 0.5 : 0.25;
    const uts = bz[0] * (1 - 0.03 * pFin), el = bz[1] * Math.exp(-kl * (hip ? 0.35 * ph.lof : ph.lof) - 0.1 * (hip ? 0 : ph.kh + gas));
    const cost = time * 280000 + N * mass * 1.1 * 1200 + 60000 + N * 15000 + (hip ? 400000 : 0);
    return { proc: "slm", Pw, v, hs, tl, g, N, cap: c.n, nl, ph, gas, pAB, pFin, pArch: Math.max(0, pArch), hip, time, mass, uts, el, s: uts, cost, r };
  }
  const isS = () => P.proc === "slm", calc = (ori, r) => isS() ? slm(ori, r) : fdm(ori, r);

  /* ---- 3D: FDM хэвлэгч, SLM камер, Архимедийн жин, слайсерын дэлгэц ---- */
  const FX = -4.3, SX = 3.9, bedY = 0.9;
  const fr = X.mat("#334155", { m: 0.5 }); for (const [dx, dz] of [[-1.3, -1.05], [1.3, -1.05], [-1.3, 1.05], [1.3, 1.05]]) X.add(X.cyl(0.05, 0.05, 3.3, fr), FX + dx, 0, dz);
  X.add(X.rbox(2.9, 0.12, 2.4, 0.03, "#1f2937"), FX, 3.3, 0); const bed = X.add(X.rbox(2.5, 0.08, 2.0, 0.03, "#111827", { r: 0.3 }), FX, bedY - 0.08, 0); X.tag(bed, "FDM хэвлэгч: халаалттай ширээ 220 × 180 мм, хошуу 0.4 мм");
  const gan = new T.Group(); X.add(gan, FX, bedY + 0.3, 0); gan.add(X.box(2.7, 0.08, 0.1, "#64748b", { m: 0.6 })); const car = new T.Group(); gan.add(car); car.add(X.rbox(0.32, 0.36, 0.3, 0.04, "#f97316"));
  const noz = X.cyl(0.05, 0.01, 0.12, "#d4a017", { m: 0.8 }); noz.rotation.x = Math.PI; noz.position.y = 0.02; car.add(noz);
  const spool = X.cyl(0.42, 0.42, 0.25, "#2563eb", { r: 0.5 }); spool.rotation.z = Math.PI / 2; X.add(spool, FX - 1.6, 2.4, 0); X.tag(spool, "Филамент 1.75 мм");
  const fM = own(X, "#2563eb", { r: 0.55 }), bx = new T.BoxGeometry(1, 1, 1); bx.translate(0, 0.5, 0); const fP = imesh(X, bx, fM, 20); fillC(fP, 20, X.col("#ffffff"));
  // SLM камер
  X.add(X.rbox(3.4, 1.2, 2.4, 0.06, "#cbd5e1", { r: 0.5 }), SX, 0, 0); X.add(X.box(3.4, 2.6, 0.1, "#e2e8f0"), SX, 1.2, -1.15); X.add(X.box(3.4, 0.2, 2.4, "#cbd5e1"), SX, 3.8, 0);
  for (const s of [-1, 1]) X.add(X.box(0.1, 2.6, 2.4, "#e2e8f0"), SX + s * 1.65, 1.2, 0);
  const glassF = X.add(X.box(3.2, 2.5, 0.03, own(X, "#bae6fd", { op: 0.18 })), SX, 1.25, 1.18); X.tag(glassF, "SLM камер: аргон (O₂ < 0.1 %), 200 °C ширээ, 250 × 250 мм, Yb шилэн лазер 400 Вт");
  const head = X.add(X.cyl(0.22, 0.28, 0.4, "#475569", { m: 0.6 }), SX, 3.4, 0);
  const [pcv, pcx] = canvas(256, 192), pTex = ctex(pcv), powder = X.add(X.box(2.2, 0.06, 1.6, own(X, "#ffffff", { r: 0.95, map: pTex })), SX, 1.2, 0); X.tag(powder, "Ti-6Al-4V нунтаг (15–45 мкм), давхарга 20–60 мкм");
  const plate = X.add(X.box(2.2, 0.12, 1.6, "#78716c", { m: 0.6 }), SX, 1.08, 0), coat = X.add(X.box(0.08, 0.12, 1.7, "#1e293b", { m: 0.7 }), SX - 1.1, 1.26, 0);
  const spot = X.add(X.sphere(0.04, own(X, "#e0f2fe", { e: "#7dd3fc", ei: 3 })), SX, 1.28, 0); spot.visible = false; const beam = pline(X, 2, "#7dd3fc", { op: 0.7 });
  const sM = own(X, "#a8a29e", { m: 0.75, r: 0.35 }), sP = imesh(X, bx, sM, 20); fillC(sP, 20, X.col("#ffffff"));
  // Архимедийн жин (ISO 3369 / ASTM B962)
  const bal = X.device({ w: 1.5, h: 0.5, d: 1.2, screen: { w: 0.9, h: 0.26, y: 0.3, px: 256, bg: "#0b1220", fg: "#7dffb2" } }); X.add(bal.g, -1.1, 0, 1.6); X.tag(bal.g.children[0], "Аналитик жин 0.1 мг, Архимедийн иж бүрдэл (нэрмэл ус 22 °C, ρ = 0.9978 г/см³)");
  const bk = X.vessel("beaker", { r: 0.32, h: 0.6, color: "#bfdbfe", level: 0.7 }); X.add(bk.g, -1.1, 0.5, 1.6); X.add(X.box(0.9, 0.05, 0.08, "#94a3b8", { m: 0.7 }), -1.1, 1.3, 1.6);
  const smp = X.add(X.box(0.14, 0.14, 0.14, sM), -1.1, 0.62, 1.6); X.tag(smp, "Дээж усанд дүрсэн (m_w)"); pline(X, 2, "#cbd5e1").set([[-1.1, 1.3, 1.6], [-1.1, 0.76, 1.6]]);
  for (const s of [-1, 1]) X.add(X.cyl(0.02, 0.02, 0.8, "#94a3b8", { m: 0.7 }), -1.1 + s * 0.42, 0.5, 1.6);
  const pnl = panel(X, 4.0, 2.3, -0.6, 0, -2.8, { y0: 2.9, tag: "Слайсер ба хэмжилтийн дэлгэц" });

  let seed = 1, run = null, built = null, pos = [], dirty = true, lastK = "", lay = -1;
  const bA = [SX, 3.4, 0], bB = [0, 0, 0], bPts = [bA, bB], bNone = [], P0 = [FX, 0, 0];
  const g10 = gate(10);
  function layout() {
    const s = isS(), q = calc(P.ori || "xy"), g = q.g, W = s ? 2.1 : 2.2, D = s ? 1.5 : 1.8, c = cap(g, W, D), cx = s ? SX : FX, y0 = s ? 1.2 : bedY;
    pos = []; for (let i = 0; i < q.N; i++) { const ci = i % c.cols, ri = Math.floor(i / c.cols); pos.push([cx + (ci - (c.cols - 1) / 2) * (W / c.cols), y0, (ri - (Math.min(c.rows, Math.ceil(q.N / c.cols)) - 1) / 2) * (D / c.rows)]); }
    fM.color.copy(X.col(FM[opt(P.fmat, FM, "pla")].c)); return q;
  }
  function pose(k, q) { // k — хэвлэлтийн явц 0…1
    const s = q.proc === "slm", g = q.g, im = s ? sP : fP, other = s ? fP : sP; for (let i = 0; i < 20; i++) hide(other, i);
    const vis = s ? k >= 1 : k > 0; for (let i = 0; i < 20; i++) { if (i < pos.length && vis) { const [x, y, z] = pos[i]; put(im, i, x, y, z, g.a / 100, Math.max(0.002, g.H / 100 * (s ? 1 : k)), g.b / 100); } else hide(im, i); } upd(im); upd(other);
    powder.position.y = s && k >= 1 ? 0.9 : 1.2; gan.position.y = bedY + 0.3 + (s ? 0 : g.H / 100 * k);
  }
  function drawPowder(q, li, cur) {
    pcx.fillStyle = "#9ca3af"; pcx.fillRect(0, 0, 256, 192); if (!q || q.proc !== "slm") { pTex.needsUpdate = true; return; }
    const g = q.g; for (let i = 0; i < pos.length; i++) { const [x, , z] = pos[i], px = (x - SX + 1.1) / 2.2 * 256, pz = (z + 0.8) / 1.6 * 192, w = g.a / 100 / 2.2 * 256, h = g.b / 100 / 1.6 * 192;
      pcx.fillStyle = i < cur ? "#52525b" : i === cur ? "#fb923c" : "#a1a1aa"; pcx.fillRect(px - w / 2, pz - h / 2, w, h); }
    pcx.fillStyle = "#334155"; pcx.font = F(16, 700); pcx.fillText(`давхарга ${li}`, 8, 182); pTex.needsUpdate = true;
  }
  function setChart() {
    if (isS()) { X.bars(null); const hs = num(P.hs, 60, 160, 120), tl = num(P.tl, 20, 60, 30), s0 = [], s1 = [], s2 = [];
      for (let v = 400; v <= 2000; v += 200) for (let Pw = 100; Pw <= 400; Pw += 50) [s0, s1, s2][slmPhys(Pw, v, hs, tl).cls].push([v, Pw]);
      X.chartCfg({ x: "Скан хурд v, мм/с", y: "Лазерын чадал P, Вт", type: "scatter", series: [{ n: "Хайлалтгүй (LOF)", c: "#dc2626" }, { n: "Тогтвортой", c: "#16a34a" }, { n: "Түлхүүр нүх", c: "#7c3aed" }, { n: "Одоогийн горим", c: "#0f172a" }], xr: [300, 2100], yr: [50, 450], lines: [] });
      X.plotSet(0, s0); X.plotSet(1, s1); X.plotSet(2, s2); X.plotSet(3, [[num(P.v, 400, 2000, 1200), num(P.pw, 100, 400, 280)]]); return; }
    const q = fdm(P.ori || "xy"); X.chartCfg({ x: "Хэвлэх чиглэл", y: "Таамагласан бат бэх σ, МПа", type: "line", series: [], xr: null, yr: [0, q.m.s * 1.1], lines: [{ y: q.m.s, n: `цул ${q.m.n}`, c: "#64748b" }] });
    X.bars([["XY", +q.sig.xy.toFixed(1), "#2563eb"], ["XZ", +q.sig.xz.toFixed(1), "#16a34a"], ["Z", +q.sig.z.toFixed(1), "#dc2626"]]);
  }
  function drawScr() {
    dirty = false; const q = calc(P.ori || "xy"), b = built;
    pnl.scr.set((c, W, H) => { const rows = q.proc === "fdm" ? [["Материал / хошуу, ширээ", `${q.m.n} · ${q.m.Tn} · ${q.m.Tb}`], ["Давхарга / дүүргэлт", `${nf(q.h, 2)} мм × ${q.nl} · ${nf(q.inf * 100, 0)} %`], ["Хэсэг / ширээнд багтах", `${q.N} / ${q.cap}`], ["Хугацаа / масс", `${hm(q.time)} · ${nf(q.mass * q.N, 1)} г`], ["Өртөг", tg(q.cost), "#fde68a"]]
      : [["E = P/(v·h·t)", `${nf(q.ph.E, 1)} Ж/мм³`, q.ph.cls === 1 ? "#86efac" : "#fca5a5"], ["Хайлмал W / D (мкм)", `${nf(q.ph.W, 0)} / ${nf(q.ph.D, 0)} · Танг ${nf(q.ph.Lt, 2)}`], ["Ke (түлхүүр нүх > 55)", nf(q.ph.Ke, 1)], ["Давхарга / хугацаа", `${q.nl} · ${hm(q.time)}`], ["Өртөг (N = " + q.N + ")", tg(q.cost), "#fde68a"]];
      if (b) rows.push(["Архимед: ρ / харьцангуй", `${nf(b.rho, 4)} г/см³ · ${nf(b.rel, 2)} %`, "#93c5fd"]);
      board(c, W, H, q.proc === "fdm" ? `FDM слайсер · ISO 527-2 1A · ${ORI[opt(P.ori, ORI, "xy")]}` : `SLM Ti-6Al-4V · ASTM E8 бэлдэц · ${ORI[opt(P.ori, ORI, "xy")]}`, rows, { x1: W * 0.47, lh: 40 }); });
  }
  // Архимедийн хэмжилт: m_a агаарт, m_w усанд → ρ = m_a·ρ_w/(m_a − m_w)
  function measure(q) {
    const r = rng(seed ^ 0xa7c), rw = 0.9978, Venv = (q.proc === "slm" ? q.g.V : q.g.A * q.g.H) / 1000, rhoT = q.proc === "slm" ? TI.rho * (1 - q.pArch / 100) : q.rApp, ma = Venv * rhoT + r.g() * 1e-4, mw = ma - Venv * rw + r.g() * 1e-4;
    const rho = ma * rw / (ma - mw), rel = rho / (q.proc === "slm" ? TI.rho : q.m.rho) * 100; return { ma, mw, rho, rel, q };
  }
  function finish() {
    const q = calc(P.ori || "xy"), m = measure(q); built = m; X.step(3); X.step(4); bal.scr && bal.scr.set([`${nf(m.mw, 4)} г`]);
    if (q.proc === "fdm") { X.row(["FDM", `${q.m.n}, h ${nf(q.h, 2)} мм, ${nf(q.inf * 100, 0)} %`, `${ORI[opt(P.ori, ORI, "xy")]}, N = ${q.N}`, `${hm(q.time)}, ${tg(q.cost)}`, `m_a ${nf(m.ma, 4)} г, m_w ${nf(m.mw, 4)} г → ρ ${nf(m.rho, 3)} г/см³ (${nf(m.rel, 1)} %)`, `σ ≈ ${nf(q.s, 1)} МПа${q.warp ? ", гулзайлтын эрсдэл" : ""}`]);
      X.result(`<b>FDM ${q.m.n}, ${ORI[opt(P.ori, ORI, "xy")]}:</b> ${q.nl} давхарга, ${hm(q.time)}, ${nf(q.mass * q.N, 1)} г, ${tg(q.cost)}. Архимедийн нягт ${nf(m.rho, 3)} г/см³ — цул ${q.m.n}-ийн ${nf(m.rel, 1)} % (дүүргэлт ба растер хоорондын ${nf(q.vd * 100, 1)} % хоосон зай). Бат бэх: XY ${nf(q.sig.xy, 1)}, XZ ${nf(q.sig.xz, 1)}, <b>Z ${nf(q.sig.z, 1)} МПа</b> — давхарга хоорондын гагнаас (${nf(q.weld * 100, 0)} %) Z чиглэлийг сулруулна. ${q.warp ? "ABS-ийг хаалттай камергүй хэвтээ хэвлэвэл булан гулзайна." : ""} ${m.rho < 0.9978 ? "ρ < ρ_ус тул дээж хөвнө (m_w < 0) — живүүлэгчтэй жинлэнэ (ASTM D792)." : ""}`); }
    else { X.row(["SLM", `Ti-6Al-4V, ${nf(q.Pw, 0)} Вт, ${nf(q.v, 0)} мм/с, h ${nf(q.hs, 0)}, t ${nf(q.tl, 0)} мкм`, `${ORI[opt(P.ori, ORI, "xy")]}, N = ${q.N}${q.hip ? ", HIP" : ""}`, `E ${nf(q.ph.E, 1)} Ж/мм³, ${hm(q.time)}, ${tg(q.cost)}`, `Архимед ${nf(m.rel, 2)} % · CT сүвшил ${nf(q.pFin, 2)} %`, `Rm ${nf(q.uts, 0)} МПа, A ${nf(q.el, 1)} %`]);
      X.result(`<b>SLM Ti-6Al-4V, E = ${nf(q.ph.E, 1)} Ж/мм³:</b> ${["хайлалтгүй (LOF) бүс — Тангийн шалгуур " + nf(q.ph.Lt, 2) + " > 1", "тогтвортой цонх", "түлхүүр нүхний бүс — Ke " + nf(q.ph.Ke, 0) + " > 55"][q.ph.cls]}. Сүвшил: LOF ${nf(q.ph.lof, 2)} %, түлхүүр нүх ${nf(q.ph.kh, 2)} %, хий ${nf(q.gas, 2)} %${q.hip ? " → HIP-ийн дараа " + nf(q.pFin, 2) + " %" : ""}. Архимед ${nf(m.rel, 2)} % — ${q.ph.lof > 0.3 ? "гадаргад нээлттэй LOF сүвийг ус дүүргэж сүвшлийг дутуу үнэлнэ, CT-ээр шалга" : "битүү сүвтэй тул CT-тэй ойролцоо"}. Rm ≈ ${nf(q.uts, 0)} МПа, A ≈ ${nf(q.el, 1)} % (${opt(P.ori, ORI, "xy") === "z" ? "Z чиглэлд LOF сүв ачаалалд перпендикуляр" : "давхаргатай зэрэгцээ ачаалал"}). Хугацаа ${hm(q.time)}, өртөг ${tg(q.cost)} (${tg(q.cost / q.N)}/ш).`); }
    dirty = true;
  }
  function show() { X.act("map", { disabled: !isS() }); X.act("build", { disabled: !!run }); }
  function refresh() { if (!run) { built = null; const q = layout(); pose(0, q); drawPowder(q.proc === "slm" ? q : null, 0, -1); } show(); setChart(); dirty = true; }

  const I = {
    title: "Нэмэлт үйлдвэрлэл: слайсер, SLM процессын цонх (E = P/vht), Архимедийн нягт, хэвлэх чиглэлийн анизотропи, хугацаа ба өртөг",
    goal: "CAD бэлдцийг <b>слайсердаж</b> давхарга, дүүргэлт, хэвлэх чиглэлээс <b>хугацаа, масс, өртгийг</b> тооцох; Ti-6Al-4V-ийн SLM-д <b>энергийн нягт E = P/(v·h·t)</b>, хайлмалын хэмжээ, Тангийн шалгуураар <b>хайлалтгүй ба түлхүүр нүхний сүвшилгүй цонхыг</b> олох; <b>Архимедийн аргаар</b> (ASTM B962) нягтыг хэмжиж, XY/XZ/Z чиглэлийн <b>бат бэхийн анизотропийг</b> үнэлэх.",
    kit: ["FDM хэвлэгч (хошуу 0.4 мм, халаалттай ширээ), PLA/ABS/PETG филамент", "SLM машин: Yb шилэн лазер 400 Вт, аргон камер, Ti-6Al-4V нунтаг 15–45 мкм", "Слайсер програм (давхарга, дүүргэлт, тулгуур)", "Аналитик жин 0.1 мг + Архимедийн иж бүрдэл, нэрмэл ус", "HIP (920 °C, 100 МПа, 2 ц) — сонголтоор"],
    theory: "<p><b>FDM:</b> давхарга бүрд хана (2 × 0.45 мм) ба дүүргэлт; хугацаа ≈ Σ(хана/0.5v + дүүргэлт/v) + давхарга солих. Z чиглэлийн бат бэх ≈ σ_цул · φ_талбай · η_гагнаас — давхарга хоорондын диффузийн гагнаас дутуу тул хамгийн сул.</p>" +
      "<p><b>SLM:</b> E = P/(v·h·t), Ж/мм³. Хайлмалын өргөн (Розентал–Игар–Цай) W = √(8AP/(eπρcvΔT)), түлхүүр нүхний тоо Ke = AP/(ρcΔT√(πDvσ³)). Танг: (h/W)² + t/D ≤ 1 бол давхарга бүрэн хайлна; Ke > 55 бол уурын хөндий (түлхүүр нүх) сүв үүсгэнэ. Утгууд — сургалтын ойролцоолол.</p>" +
      "<p><b>Архимед:</b> ρ = m_a·ρ_w/(m_a − m_w). Гадаргад нээлттэй сүвийг ус дүүргэдэг тул лакаар битүүмжлэх эсвэл CT-тэй харьцуулна.</p>",
    safety: "Ti нунтаг — шатамхай, тэсрэх тоос: зөвхөн аргон орчинд, газардуулсан хэрэгсэл, ATEX тоос сорогч, P3 маск. Лазер — 4-р анги: камерын хаалга түгжээтэй. FDM: ABS-ийн уур (стирол) — агааржуулалт; хошуу 250 °C — түлэгдэх.",
    steps: ["CAD бэлдэц (ISO 527 / E8) ба хэвлэх чиглэлийг сонгоно", "Слайсераар давхарга, дүүргэлт, хугацаа, массыг тооцно", "SLM процессын цонхонд горимыг байрлуулна (E = P/(v·h·t))", "Хэвлэж, Архимедийн аргаар нягтыг хэмжинэ", "Чиглэлээс хамаарах бат бэхийг үнэлнэ", "XY/XZ/Z-ийн хугацаа, өртгийг харьцуулж шийднэ"],
    params: [
      { k: "proc", n: "Технологи", opts: [["fdm", "FDM — полимер"], ["slm", "SLM — Ti-6Al-4V"]], v: "fdm" },
      { k: "ori", n: "Хэвлэх чиглэл", opts: Object.keys(ORI).map((k) => [k, ORI[k]]), v: "xy" },
      { k: "n", n: "Хэсгийн тоо N", min: 1, max: 20, step: 1, v: 4 },
      { k: "fmat", n: "FDM: материал", opts: Object.keys(FM).map((k) => [k, FM[k].n]), v: "pla" },
      { k: "lh", n: "FDM: давхаргын зузаан", u: "мм", min: 0.1, max: 0.3, step: 0.05, v: 0.2 },
      { k: "inf", n: "FDM: дүүргэлт", u: "%", min: 10, max: 100, step: 5, v: 100 },
      { k: "pw", n: "SLM: лазерын чадал P", u: "Вт", min: 100, max: 400, step: 10, v: 280 },
      { k: "v", n: "SLM: скан хурд v", u: "мм/с", min: 400, max: 2000, step: 50, v: 1200 },
      { k: "hs", n: "SLM: штрихын зай h", u: "мкм", min: 60, max: 160, step: 10, v: 120 },
      { k: "tl", n: "SLM: давхарга t", u: "мкм", min: 20, max: 60, step: 10, v: 30 },
      { k: "hip", n: "SLM: HIP дараах боловсруулалт", bool: true, v: false },
    ],
    actions: [{ k: "slice", n: "Слайс хийх", pri: true, icon: "calc" }, { k: "build", n: "Хэвлэх ба нягт хэмжих", icon: "play" }, { k: "map", n: "Процессын цонхны хил", icon: "chart" }, { k: "ori", n: "3 чиглэлийг харьцуулах", icon: "list" }, { k: "new", n: "Шинэ бэлдэц (seed)", icon: "shuffle" }],
    chart: { x: "Чиглэл", y: "σ, МПа", type: "line", series: [] },
    cols: ["Технологи", "Горим", "Чиглэл / тоо", "Хугацаа, өртөг", "Нягт / сүвшил", "Шинж чанар"],
    view: { pos: [-0.2, 6.3, 13.4], target: [-0.2, 1.8, 0] },
    reset() { seed = newSeed(); run = null; refresh(); X.result(null); },
    onParam() { if (run) run = null; refresh(); },
    onAction(k) {
      if (k === "new") { seed = newSeed(); run = null; refresh(); X.result(null); return; }
      if (k === "slice") { const q = calc(P.ori || "xy"); X.step(0); X.step(1);
        X.row(q.proc === "fdm" ? ["FDM слайс", `${q.m.n}, h ${nf(q.h, 2)} мм, ${nf(q.inf * 100, 0)} %`, `${ORI[opt(P.ori, ORI, "xy")]}, N = ${q.N}/${q.cap}`, `${q.nl} давхарга, ${hm(q.time)}`, `${nf(q.mass * q.N, 1)} г, ${tg(q.cost)}`, `σ ≈ ${nf(q.s, 1)} МПа`]
          : ["SLM слайс", `E ${nf(q.ph.E, 1)} Ж/мм³, W ${nf(q.ph.W, 0)} мкм`, `${ORI[opt(P.ori, ORI, "xy")]}, N = ${q.N}/${q.cap}`, `${q.nl} давхарга, ${hm(q.time)}`, `${nf(q.mass * q.N, 0)} г, ${tg(q.cost)}`, ["LOF эрсдэл", "тогтвортой", "түлхүүр нүх"][q.ph.cls]]);
        if (P.n > q.cap) X.note(`Ширээнд ${q.cap} хэсэг л багтана — N-ийг багасгасан.`, true); dirty = true; return; }
      if (k === "map") { if (!isS()) return; const hs = num(P.hs, 60, 160, 120), tl = num(P.tl, 20, 60, 30), Pw = num(P.pw, 100, 400, 280); let lo = NaN, hi = NaN;
        for (let v = 400; v <= 2000; v += 25) if (slmPhys(Pw, v, hs, tl).cls === 1) { if (!Number.isFinite(lo)) lo = v; hi = v; }
        X.row(["SLM цонх", `P = ${nf(Pw, 0)} Вт, h ${nf(hs, 0)}, t ${nf(tl, 0)} мкм`, "Танг ≤ 1, Ke ≤ 55", Number.isFinite(lo) ? `v = ${lo}–${hi} мм/с` : "цонх алга", Number.isFinite(lo) ? `E = ${nf(Pw / (hi * hs * tl / 1e6), 0)}–${nf(Pw / (lo * hs * tl / 1e6), 0)} Ж/мм³` : "—", "P–v зураглал графикт"]); X.step(2); setChart(); return; }
      if (k === "ori") { const r0 = rng(seed ^ 0x0e); for (const o of Object.keys(ORI)) { const q = calc(o, r0); X.row([q.proc === "fdm" ? "FDM" : "SLM", q.proc === "fdm" ? `${q.m.n}, h ${nf(q.h, 2)} мм` : `E ${nf(q.ph.E, 1)} Ж/мм³${q.hip ? ", HIP" : ""}`, `${ORI[o]}, N = ${q.N}`, `${hm(q.time)}, ${tg(q.cost)}`, q.proc === "fdm" ? `${q.nl} давхарга, ρ ${nf(q.rApp, 3)} г/см³` : `${q.nl} давхарга, сүвшил ${nf(q.pFin, 2)} %`, q.proc === "fdm" ? `σ ≈ ${nf(q.s, 1)} МПа` : `Rm ${nf(q.uts, 0)} МПа, A ${nf(q.el, 1)} %`]); } X.step(5); return; }
      if (k === "build") { if (run) return; built = null; const q = layout(); pose(0, q); run = { t: 0, dur: 7, s: q.proc === "slm", q }; lay = -1; show(); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); const gt = g10(dt);
      if (run) { run.t += dt; const k = Math.min(1, run.t / run.dur), tt = run.t;
        if (run.s) { const NL = 40, li = Math.min(NL - 1, Math.floor(k * NL)), ph = k * NL - li, cur = ph < 0.3 ? -1 : Math.min(pos.length - 1, Math.floor((ph - 0.3) / 0.7 * pos.length));
          coat.position.x = SX - 1.1 + (ph < 0.3 ? ph / 0.3 * 2.2 : 2.2); spot.visible = cur >= 0 && k < 1;
          if (cur >= 0 && pos[cur]) { const g = run.q.g, sx = pos[cur][0] + Math.sin(tt * 37) * g.a / 200, sz = pos[cur][2] + ((tt * 5) % 1 - 0.5) * g.b / 100; spot.position.set(sx, 1.27, sz); bB[0] = sx; bB[1] = 1.27; bB[2] = sz; beam.set(bPts); } else beam.set(bNone);
          if (gt && (li !== lay || cur >= 0)) { lay = li; drawPowder(run.q, Math.round(li / NL * run.q.nl), cur); } }
        else { const g = run.q.g, p0 = pos[Math.floor(tt * 3) % Math.max(1, pos.length)] || P0; car.position.set(p0[0] - FX + Math.sin(tt * 11) * g.a / 200, 0, 0); gan.position.z = p0[2] + Math.cos(tt * 7) * g.b / 200; pose(k, run.q); }
        if (k >= 1) { const q = run.q; run = null; spot.visible = false; beam.set(bNone); coat.position.x = SX - 1.1; pose(1, q); drawPowder(null); finish(); show(); } }
      if (dirty && gt) drawScr();
    },
    read() { const q = calc(P.ori || "xy"); return q.proc === "fdm" ? [["Давхарга", q.nl, ""], ["Хугацаа", nf(q.time, 1), "ц"], ["Масс", nf(q.mass * q.N, 1), "г"], ["Явц", run ? nf(run.t / run.dur * 100, 0) : built ? "100" : "0", "%"]] : [["E", nf(q.ph.E, 1), "Ж/мм³"], ["Сүвшил", nf(q.pFin, 2), "%"], ["Хугацаа", nf(q.time, 1), "ц"], ["Явц", run ? nf(run.t / run.dur * 100, 0) : built ? "100" : "0", "%"]]; },
    busy: () => !!run,
    snap: () => ({ seed, built: !!built }),
    load(s) {
      if (!s || typeof s !== "object") return; const k = `${s.seed}|${!!s.built}`; if (k === lastK) return; lastK = k; seed = (+s.seed >>> 0) || seed; run = null; refresh();
      if (s.built) { const q = calc(P.ori || "xy"); built = measure(q); pose(1, q); bal.scr && bal.scr.set([`${nf(built.mw, 4)} г`]); dirty = true; }
    },
    dispose() { pTex.dispose(); bx.dispose(); },
  };
  return I;
};

/* ======================= ndt — гол, хоолой, цутгамал: MT, PT, ET, UT (0°, DAC, зузаан), RT, POD ======================= */
M.ndt = (X) => {
  const P = X.p;
  // o: L — уртааш, T — хөндлөн, P — гадаргатай зэрэгцээ хавтгай, "-" — эзэлхүүнт; z — гадаргаас гүн (мм); x — уртын дагуух байрлал 0…1
  const PART = {
    shaft: { n: "Гол 42CrMo4, Ø80 × 600 мм", fe: true, mu: 80, sg: 4.5e6, v: 5.92, T: 80, D: 80, L: 600, ak: 0.004, rough: 0.15, mat: "fe", x: 80, Lh: 2.6, R: 0.42, gn: -40,
      def: [{ n: "Хөндлөн ядаргааны ан цав (мөрний радиус)", k: "surf", o: "T", a: 2.0, len: 12, z: 0, x: 0.36 }, { n: "Уртааш давхарлалт (хуурамчлалын)", k: "surf", o: "L", a: 1.2, len: 25, z: 0, x: 0.62 },
        { n: "Шаарын орц, гадаргаас 3 мм", k: "sub", o: "-", a: 1.5, len: 3, z: 3, x: 0.8 }, { n: "Төвийн флокен (устөрөгчийн ан цав)", k: "vol", o: "P", a: 4, len: 4, z: 40, x: 0.18 }] },
    pipe: { n: "Хоолой API 5L X52, Ø219 × 12 мм", fe: true, mu: 100, sg: 5.0e6, v: 5.92, T: 12, D: 219, L: 1000, ak: 0.004, rough: 0.2, mat: "fe", x: 24, Lh: 2.6, R: 0.9, gn: -40,
      def: [{ n: "Гадна уртааш ан цав", k: "surf", o: "L", a: 1.5, len: 30, z: 0, x: 0.3 }, { n: "Дотор зэврэлт (хана 12 → 7.4 мм)", k: "id", o: "-", a: 4.6, len: 40, z: 7.4, x: 0.55 },
        { n: "Ламинац (хананы дунд, 6 мм)", k: "lam", o: "P", a: 10, len: 20, z: 6, x: 0.8 }] },
    cast: { n: "Цутгамал A356 (AlSi7Mg), хана 25 мм", fe: false, mu: 1, sg: 22e6, v: 6.32, T: 25, D: 160, L: 400, ak: 0.012, rough: 0.6, mat: "al", x: 25, Lh: 1.8, R: 1.0, gn: -26,
      def: [{ n: "Хийн сүвшлийн бөөгнөрөл (Ø 2 мм)", k: "vol", o: "-", a: 2, len: 8, z: 10, x: 0.25 }, { n: "Агшилтын хөндий (зузаан хэсэг)", k: "vol", o: "-", a: 6, len: 10, z: 12, x: 0.55 },
        { n: "Хүйтэн залгаас (гадаргын)", k: "surf", o: "L", a: 0.8, len: 15, z: 0, x: 0.82 }] } };
  const METH = { mt: "MT — соронзон нунтаг (ISO 9934)", pt: "PT — шингэн нэвчүүлэх (ISO 3452)", et: "ET — хуйлрах гүйдэл (ISO 15549)", ut: "UT — 0° цацраг, DAC, зузаан (ISO 16810/16809)", rt: "RT — рентген (ISO 5579)" };
  const MAG = { circ: "Тойрог (гүйдэл дамжуулах)", long: "Уртааш (ороомог, 5 ороодос)", both: "Хоёулаа (ISO 9934-д шаардлагатай)" };
  const MU = { fe: [[100, 2.4], [150, 1.4], [200, 1.05], [250, 0.88], [300, 0.78]], al: [[100, 0.46], [150, 0.36], [200, 0.31], [250, 0.28], [300, 0.26]] }; // эффектив μ, 1/см
  const WIRE = [3.2, 2.5, 2.0, 1.6, 1.25, 1.0, 0.8, 0.63, 0.5, 0.4, 0.32, 0.25, 0.2, 0.16, 0.125, 0.1, 0.08, 0.063, 0.05];
  const pt = () => PART[opt(P.part, PART, "shaft")], me = () => opt(P.meth, METH, "mt");
  const delta = (p) => 1000 / Math.sqrt(Math.PI * num(P.ef, 1, 500, 100) * 1000 * 4e-7 * Math.PI * p.mu * p.sg); // мм
  function field(p) { const I = num(P.amp, 200, 3000, 1000), m = opt(P.mag, MAG, "circ"), Hc = I / (Math.PI * p.D / 1000) / 1000, Hl = 2 * 5 * I / (45000 / clamp(p.L / p.D, 2, 15)); return { I, Hc: m === "long" ? 0 : Hc, Hl: m === "circ" ? 0 : Hl, m }; }
  function rtPar(p) { const kv = num(P.kv, 100, 300, 200), mu = interp(MU[p.mat], kv), xc = p.x / 10, SR = 0.4 + 0.25 * xc * (p.mat === "fe" ? 1 : 0.5), E = 0.8 * Math.exp(mu * xc) / (kv / 200) ** 2, dw = 0.15 * (1 + SR) / mu;
    let wi = 0; for (let i = 0; i < WIRE.length; i++) if (WIRE[i] >= dw) wi = i; // харагдах хамгийн нарийн утас
    return { kv, mu, SR, E, Ug: 2 * p.x / (700 - p.x), dw, W: WIRE[wi], Wn: wi + 1, sens: WIRE[wi] / p.x * 100, ok: E <= 300 }; }
  function utPar(p) { const f = num(P.uf, 1, 10, 4), lam = p.v / f, N = 100 * f / (4 * p.v), al = p.ak * f ** 1.5, nz = 100 * 10 ** ((p.gn + 9 * Math.log2(f / 2)) / 20); return { f, lam, N, al, nz }; }
  // аргын дохио / босго (≥ 1 — илэрнэ) ба тайлбар
  function sig(m, p, d, a, len) {
    a = a ?? d.a; len = len ?? d.len;
    if (m === "mt") { if (!p.fe) return [0, "ферросоронзон биш — MT боломжгүй"]; const fl = field(p), H = d.o === "L" ? fl.Hc : d.o === "T" ? fl.Hl : Math.max(fl.Hc, fl.Hl) * (d.o === "P" ? 0.2 : 0.7), g = d.k === "surf" ? Math.min(1.5, a / 0.4) * Math.min(1, len / 2) : d.k === "sub" ? Math.exp(-d.z / 1.5) * a : 0;
      return [H / 2 * g, H < 0.01 ? "соронзон орон ан цавтай зэрэгцээ" : g < 0.05 ? "гадаргаас хэт гүн" : `H_t ${nf(H, 1)} кА/м`]; }
    if (m === "pt") { if (d.k !== "surf") return [0, "гадаргад гараагүй — PT илрүүлэхгүй"]; const dw = num(P.dwell, 1, 30, 10), w = 1 + a * 2, fill = 1 - Math.exp(-dw / (12 / w));
      return [fill * Math.sqrt(a * len) / 2 / (1 + p.rough), `дүүрэлт ${nf(fill * 100, 0)} %`]; }
    if (m === "et") { const dl = delta(p), nz = (p.fe ? 0.5 : 0.15) + p.rough * 0.3; let A, z = d.k === "surf" ? 0 : d.z;
      A = d.k === "surf" ? 3 * (1 - Math.exp(-a / dl)) * Math.min(1, len / 5) : (2 * a / 3) * Math.exp(-z / dl) * (d.k === "lam" ? 0.3 : 1); return [A / (3 * nz), `δ ${nf(dl, 2)} мм, z/δ ${nf(z / dl, 1)}`, 0.6 + (d.k === "surf" ? Math.min(1.2, a / dl) * 0.6 : z / dl)]; }
    if (m === "ut") { const u = utPar(p); if (d.k === "id") { const loss = a / p.T; return [loss / 0.1, `хамгийн бага хана ${nf(p.T - a, 1)} мм`]; }
      if (d.k === "surf") return [0.02, "0° цацраг ан цавын хавтгайтай зэрэгцээ — налуу датчик хэрэгтэй"];
      let s = Math.min(a * (d.k === "lam" ? 1 : d.o === "P" ? 0.8 : d.k === "sub" ? 0.5 : a > 4 ? 0.6 : 0.4), 8); if (s < u.lam / 4) s *= (s / (u.lam / 4)) ** 2; const dac = (s / 3) ** 2 * 100;
      return [Math.min(dac / 50, dac / (u.nz * 2)), `${nf(dac, 0)} % DAC${d.z < u.N ? ", ойрын бүс" : ""}${u.nz > 25 ? ", ширхэгийн шуугиан" : ""}`, dac]; }
    const r = rtPar(p); if (!r.ok) return [0, "экспозиц хэт урт — кВ нэмэх эсвэл Ir-192/Co-60"]; const dx = d.k === "lam" ? 0.2 : d.k === "id" ? a : d.k === "surf" ? a * (d.o === "L" ? 0.25 : 0.1) : d.k === "sub" ? 0.7 * a : d.o === "P" ? 0.3 * a : a;
    const C = r.mu * dx / 10 / (1 + r.SR); return [C / 0.015 * Math.min(1, a / (2 * r.Ug)), `контраст ${nf(C * 100, 2)} %`];
  }
  function evalAll(r) { const p = pt(), m = me(); return p.def.map((d) => { const s = sig(m, p, d), v = s[0] * (1 + 0.08 * r.g()); return { d, s: v, why: s[1], hit: v >= 1 }; }); }
  // POD: 60 ан цав (ln a жигд), hit/miss → логистик регресс (Ньютон), a90 ба a90/95 (дельта арга)
  function pod() {
    const p = pt(), m = me(), r = rng(seed ^ 0x90d), proto = { k: "surf", o: p.fe ? "L" : "L", z: 0 }, pts = [];
    for (let i = 0; i < 60; i++) { const a = Math.exp(Math.log(0.1) + r() * Math.log(50)), s = sig(m, p, proto, a, 3 * a)[0], ph = 1 / (1 + Math.exp(-Math.log(Math.max(s, 1e-9)) / 0.25)); pts.push([a, r() < ph ? 1 : 0]); }
    let b0 = 0, b1 = 1, H = null; for (let it = 0; it < 40; it++) { let g0 = 0, g1 = 0, h00 = 0, h01 = 0, h11 = 0; for (const [a, y] of pts) { const x = Math.log(a), q = 1 / (1 + Math.exp(-(b0 + b1 * x))), w = q * (1 - q); g0 += y - q; g1 += (y - q) * x; h00 += w; h01 += w * x; h11 += w * x * x; }
      const det = h00 * h11 - h01 * h01; if (!(det > 1e-12)) break; H = [h11 / det, -h01 / det, h00 / det]; const d0 = (h11 * g0 - h01 * g1) / det, d1 = (h00 * g1 - h01 * g0) / det; b0 += d0; b1 += d1; if (Math.abs(d0) + Math.abs(d1) < 1e-8 || Math.abs(b1) > 60) break; }
    const hits = pts.reduce((s, q) => s + q[1], 0), ok = H && b1 > 0.2 && b1 < 60 && hits > 2 && hits < 58, L9 = Math.log(9), la90 = (L9 - b0) / b1;
    const se = ok ? Math.sqrt(Math.max(0, H[0] / b1 ** 2 + 2 * H[1] * (L9 - b0) / b1 ** 3 + H[2] * (L9 - b0) ** 2 / b1 ** 4)) : NaN;
    return { pts, ok, hits, a50: ok ? Math.exp(-b0 / b1) : NaN, a90: ok ? Math.exp(la90) : NaN, a9095: ok ? Math.exp(la90 + 1.645 * se) : NaN, b0, b1 };
  }

  /* ---- 3D: V-тулгуур дээрх эд анги, MT ороомог/контакт, PT шүршигч, ET/UT датчик, RT хоолой ба хальс, багажийн дэлгэц ---- */
  const parts = {}, mF = X.mat("#9ca3af", { m: 0.75, r: 0.35 });
  parts.shaft = X.lathe([[0, -2.6], [0.42, -2.6], [0.42, -0.8], [0.37, -0.72], [0.32, -0.6], [0.32, 2.6], [0, 2.6]], mF, { seg: 40 });
  parts.pipe = X.lathe([[0.75, -2.6], [0.9, -2.6], [0.9, 2.6], [0.75, 2.6], [0.75, -2.6]], X.mat("#6b7280", { m: 0.6, r: 0.5, side: 2 }), { seg: 40 });
  parts.cast = X.lathe([[0.3, -1.8], [1.0, -1.8], [1.0, -1.5], [0.55, -1.4], [0.55, 1.2], [0.8, 1.3], [0.8, 1.8], [0.3, 1.8], [0.3, -1.8]], X.mat("#cbd5e1", { m: 0.35, r: 0.75, side: 2 }), { seg: 40 });
  for (const k in parts) { parts[k].rotation.z = -Math.PI / 2; X.add(parts[k], 0, 0, 0); X.tag(parts[k], PART[k].n); }
  const vb = [X.add(X.box(0.6, 0.4, 0.8, "#475569", { m: 0.3 }), -2, 0, 0), X.add(X.box(0.6, 0.4, 0.8, "#475569", { m: 0.3 }), 2, 0, 0)];
  const indM = new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), ind = imesh(X, new T.BoxGeometry(1, 1, 1), indM, 4); fillC(ind, 4, X.col("#ffffff"));
  const coil = X.add(new T.Mesh(new T.TorusGeometry(1, 0.07, 8, 32), X.mat("#b45309", { m: 0.7, r: 0.3 })), 0, 1, 0); coil.rotation.y = Math.PI / 2; X.tag(coil, "Соронзлох ороомог (5 ороодос)");
  const heads = [X.add(X.box(0.3, 0.5, 0.5, "#b45309", { m: 0.6 }), -2.8, 0.6, 0), X.add(X.box(0.3, 0.5, 0.5, "#b45309", { m: 0.6 }), 2.8, 0.6, 0)]; X.tag(heads[0], "Контакт толгой — гүйдэл эд ангиар дамжина (тойрог соронзлол)");
  const probe = X.add(X.cyl(0.06, 0.06, 0.4, "#1d4ed8", { m: 0.4 }), 0, 1, 0); X.tag(probe, "Датчик (ET — үзүүр ороомог, UT — 0° 10 мм пьезо, гель тосолгоотой)");
  const can = X.add(X.cyl(0.11, 0.11, 0.5, "#dc2626", { m: 0.5 }), 0, 1, 0.6); X.tag(can, "Нэвчүүлэгч / хөгжүүлэгч шүршигч (Type I флуоресцент)");
  const tube = new T.Group(); X.add(tube, 0, 1.6, 3.0); tube.add(X.rbox(1.0, 0.7, 0.9, 0.06, "#1f2937", { m: 0.4 })); const tW = X.cyl(0.18, 0.18, 0.2, own(X, "#334155", { e: "#38bdf8", ei: 0 })); tW.rotation.x = Math.PI / 2; tW.position.set(0, 0.35, -0.5); tube.add(tW); X.tag(tube.children[0], "Рентген хоолой 100–300 кВ, фокус 2 мм");
  const film = X.screen(5.6, 1.5, { px: 768, bg: "#0b0f14" }); X.add(film.mesh, 0, 1.2, -1.3); X.tag(film.mesh, "Хальс / дижитал хавтан (D7, Pb дэлгэцтэй)");
  const cable = pline(X, 2, "#111827"), cA = [4.4, 2.4, -2.2], cB = [0, 1, 0], cP = [cA, cB], c0 = [];
  const pnl = panel(X, 3.4, 2.1, 5.0, 0, -2.3, { y0: 2.6, tag: "Хяналтын багажийн дэлгэц" });
  const etTr = new Float32Array(400), etN = { n: 0 };

  let seed = 1, run = null, res = null, pd = null, lastK = "", dirty = true, px = 0;
  const g10 = gate(10);
  const yc = () => 0.4 + pt().R, wx = (p, x) => -p.Lh + x * 2 * p.Lh, rAt = (k, x) => k === "shaft" ? (x < -0.72 ? 0.42 : 0.32) : k === "pipe" ? 0.9 : Math.abs(x) > 1.45 ? 1.0 : Math.abs(x) > 1.25 ? 0.8 : 0.55;
  function scene() {
    const k = opt(P.part, PART, "shaft"), p = PART[k], m = me(), y = yc(); for (const q in parts) { parts[q].visible = q === k; parts[q].position.y = y; }
    vb[0].position.x = -p.Lh * 0.7; vb[1].position.x = p.Lh * 0.7; const fl = field(p);
    coil.visible = m === "mt" && fl.Hl > 0; coil.scale.setScalar(p.R + 0.25); coil.position.set(-p.Lh, y, 0); heads.forEach((h, i) => { h.visible = m === "mt" && fl.Hc > 0; h.position.set((i ? 1 : -1) * (p.Lh + 0.15), y - 0.25, 0); });
    probe.visible = m === "et" || m === "ut"; probe.material = X.mat(m === "et" ? "#7c3aed" : "#1d4ed8", { m: 0.4 }); can.visible = m === "pt"; tube.visible = film.mesh.visible = m === "rt";
    probe.position.set(-p.Lh, y + rAt(k, -p.Lh), 0); can.position.set(-p.Lh, y + p.R + 0.5, 0.7); film.mesh.position.y = y; tube.position.y = y - 0.35;
    if (!probe.visible) cable.set(c0); film.set((c, W, H) => { c.fillStyle = "#0b0f14"; c.fillRect(0, 0, W, H); txt(c, m === "rt" ? "Экспозиц хийгээгүй" : "", W / 2, H / 2, { f: F(26, 700), c: "#64748b", a: "center" }); });
  }
  function showInd() {
    const p = pt(), k = opt(P.part, PART, "shaft"), y = yc(), cm = { mt: "#a3e635", pt: "#ef4444", et: "#f59e0b", ut: "#f59e0b", rt: "#38bdf8" }[me()];
    for (let i = 0; i < 4; i++) { const e = res && res[i]; if (e && e.hit && me() !== "rt") { const x = wx(p, e.d.x), L = Math.max(0.08, e.d.len / p.L * 2 * p.Lh), tr = e.d.o === "T"; put(ind, i, x, y + rAt(k, x) + 0.01, 0, tr ? 0.05 : L, 0.02, tr ? L * 0.8 + 0.1 : 0.05); ind.setColorAt(i, X.col(cm)); } else hide(ind, i); } upd(ind);
  }
  function radiograph() { const p = pt(), r = rtPar(p); film.set((c, W, H) => {
    const base = r.ok ? 70 + 40 * Math.min(1, 60 / r.E) : 15; c.fillStyle = "#0b0f14"; c.fillRect(0, 0, W, H); const x0 = W * 0.04, x1 = W * 0.96;
    for (let i = 0; i < 60; i++) { const u = i / 59, rr = p === PART.shaft ? (u < 0.36 ? 1 : 0.76) : p === PART.cast ? (u < 0.08 || u > 0.92 ? 1 : 0.55) : 1, g = Math.round(base * (p === PART.pipe ? 1 : 1.25 - rr * 0.5)); c.fillStyle = `rgb(${g},${g},${g + 6})`; c.fillRect(x0 + u * (x1 - x0), H * (0.5 - 0.4 * rr), (x1 - x0) / 59 + 1, H * 0.8 * rr); }
    if (r.ok && res) res.forEach((e) => { if (e.s < 0.4) return; const x = x0 + e.d.x * (x1 - x0), a = Math.min(1, e.s / 3), wpx = Math.max(4, e.d.len / p.L * (x1 - x0)); c.fillStyle = `rgba(226,232,240,${0.25 + 0.6 * a})`; if (e.d.k === "surf") c.fillRect(x - (e.d.o === "T" ? 2 : wpx / 2), H * 0.22, e.d.o === "T" ? 4 : wpx, e.d.o === "T" ? H * 0.5 : 4); else { c.beginPath(); c.ellipse(x, H * 0.5, wpx / 2, Math.max(4, wpx / 3), 0, 0, TAU); c.fill(); } });
    txt(c, `${r.kv} кВ · μ ${nf(r.mu, 2)} 1/см · IQI W${r.Wn} (${r.W} мм, ${nf(r.sens, 1)} %) · U_g ${nf(r.Ug, 2)} мм${r.ok ? "" : " · дутуу экспозиц"}`, 16, H - 20, { f: F(20, 700), c: "#e2e8f0", mw: W - 30 }); }); }
  function drawScr() {
    dirty = false; const p = pt(), m = me();
    pnl.scr.set((c, W, H) => {
      if (m === "ut") { const u = utPar(p), A = axes(c, 70, 60, W - 100, H - 130, [0, p.T * 1.25], [0, 110], { xl: "гүн, мм", yl: `A-скан · ${nf(u.f, 1)} МГц · N ${nf(u.N, 1)} мм · λ ${nf(u.lam, 2)} мм` });
        const xn = (px + p.Lh) / (2 * p.Lh); let bw = p.T, bA = 80; c.strokeStyle = "#4ade80"; c.lineWidth = 3; c.beginPath(); c.moveTo(A.X(0), A.Y(100)); c.lineTo(A.X(0.6), A.Y(2));
        for (const d of p.def) { if (Math.abs(xn - d.x) > d.len / p.L / 2 + 0.03) continue; const s = sig("ut", p, d); if (d.k === "id") bw = p.T - d.a; else if (s[2] > 3) { const z = d.z, h = Math.min(100, s[2] * 0.8); c.lineTo(A.X(z - 0.6), A.Y(2)); c.lineTo(A.X(z), A.Y(h)); c.lineTo(A.X(z + 0.6), A.Y(2)); if (d.k === "lam") bA = 10; } }
        c.lineTo(A.X(bw - 0.6), A.Y(2)); c.lineTo(A.X(bw), A.Y(bA)); c.lineTo(A.X(bw + 0.6), A.Y(2)); c.lineTo(A.X(p.T * 1.25), A.Y(2)); c.stroke(); return; }
      if (m === "et") { const A = axes(c, 70, 60, W - 100, H - 130, [-4, 4], [-4, 4], { xl: "R (норм.)", yl: `Импедансын хавтгай · f ${nf(num(P.ef, 1, 500, 100), 0)} кГц · δ ${nf(delta(p), 2)} мм` });
        c.strokeStyle = "#94a3b8"; c.setLineDash([6, 5]); c.beginPath(); c.moveTo(A.X(-3.5), A.Y(0)); c.lineTo(A.X(3.5), A.Y(0)); c.stroke(); c.setLineDash([]); txt(c, "хөндийрөлт (lift-off)", A.X(3.4), A.Y(0) - 14, { f: F(16, 600), c: "#94a3b8", a: "right" });
        c.strokeStyle = "#f59e0b"; c.lineWidth = 3; c.beginPath(); for (let i = 0; i < etN.n; i++) { const X1 = A.X(etTr[i * 2]), Y1 = A.Y(etTr[i * 2 + 1]); i ? c.lineTo(X1, Y1) : c.moveTo(X1, Y1); } c.stroke(); return; }
      const F2 = field(p), r = rtPar(p), rows = m === "mt" ? [["Гүйдэл I", `${nf(F2.I, 0)} А (${MAG[F2.m].split(" (")[0]})`], ["H_t тойрог / уртааш", `${nf(F2.Hc, 2)} / ${nf(F2.Hl, 2)} кА/м`, F2.Hc > 8 || F2.Hl > 8 ? "#fca5a5" : "#86efac"], ["Шаардлага (ISO 9934-3)", "H_t ≥ 2 кА/м, 2 перпендикуляр чиглэл"], ["Нунтаг", "флуоресцент, нойтон, UV-A ≥ 10 Вт/м²"]]
        : m === "pt" ? [["Хүлээх хугацаа", `${nf(num(P.dwell, 1, 30, 10), 0)} мин`, num(P.dwell, 1, 30, 10) < 10 ? "#fca5a5" : "#86efac"], ["Гадаргын барзгар", p.rough > 0.4 ? "цутгамал Ra ≈ 12 мкм — арын гэрэлтэлт" : "боловсруулсан"], ["Дараалал", "цэвэрлэх → нэвчүүлэх → угаах → хатаах → хөгжүүлэх 10 мин"], ["Гэрэлтүүлэг", "UV-A ≥ 10 Вт/м², харанхуй ≤ 20 лк"]]
        : [["Хүчдэл / μ", `${r.kv} кВ / ${nf(r.mu, 2)} 1/см`], ["Радиографын зузаан", `${p.x} мм${p === PART.pipe ? " (DWSI)" : ""}`], ["Экспозиц", r.ok ? `${nf(r.E, 0)} мА·мин` : `${nf(r.E, 0)} мА·мин — хэт урт`, r.ok ? "#86efac" : "#fca5a5"], ["IQI (ISO 19232-1)", `W${r.Wn} — ${r.W} мм (${nf(r.sens, 1)} %)`], ["U_g = F·b/(SFD − b)", `${nf(r.Ug, 2)} мм`]];
      board(c, W, H, `${METH[m].split(" (")[0]} · ${p.n.split(",")[0]}`, rows, { x1: W * 0.45, fs: 19, lh: 40 });
    });
  }
  function setChart(kind) {
    if (kind === "pod" && pd) { const c = [], h = pd.pts.map((q) => [q[0], q[1]]); if (pd.ok) for (let i = 0; i <= 50; i++) { const a = Math.exp(Math.log(0.1) + i / 50 * Math.log(50)); c.push([+a.toFixed(3), +(1 / (1 + Math.exp(-(pd.b0 + pd.b1 * Math.log(a))))).toFixed(3)]); }
      X.bars(null); X.chartCfg({ x: "Ан цавын гүн a, мм", y: "POD / hit (1) – miss (0)", type: "scatter", series: [{ n: "hit/miss", c: "#64748b" }, { n: "POD(a) логистик", c: "#2563eb" }], xr: [0, 5], yr: [-0.05, 1.05], lines: pd.ok ? [{ x: pd.a90, n: "a90", c: "#16a34a" }, { x: Math.min(5, pd.a9095), n: "a90/95", c: "#dc2626" }] : [] }); X.plotSet(0, h); X.plotSet(1, c); return; }
    if (kind === "dac") { const p = pt(), u = utPar(p), d = [], d50 = []; for (let i = 0; i <= 30; i++) { const z = Math.max(1, p.T * 1.1 * i / 30), A = 20 * Math.log10(9 / (u.lam * Math.max(z, u.N))) - 2 * u.al * z; d.push([+z.toFixed(1), +A.toFixed(1)]); d50.push([+z.toFixed(1), +(A - 6).toFixed(1)]); }
      X.bars(null); X.chartCfg({ x: "Гүн z, мм", y: "Эхо, дБ (харьц.)", type: "line", series: [{ n: "DAC (FBH Ø3)", c: "#dc2626" }, { n: "50 % DAC (−6 дБ)", c: "#f59e0b" }], xr: null, yr: null, lines: [] }); X.plotSet(0, d); X.plotSet(1, d50); return; }
    X.chartCfg({ x: "Согог", y: "Дохио / босго", type: "line", series: [], xr: null, yr: [0, 4], lines: [{ y: 1, n: "илрэх босго", c: "#dc2626" }] });
    X.bars(res ? res.map((e, i) => [`${i + 1}`, +Math.min(4, e.s).toFixed(2), e.hit ? "#16a34a" : "#94a3b8"]) : [["—", 0, "#94a3b8"]]);
  }
  function finish(emit) {
    res = evalAll(rng(seed ^ (me().charCodeAt(0) * 131) ^ (opt(P.part, PART, "shaft").length * 7919))); showInd(); if (me() === "rt") radiograph(); setChart("sig"); dirty = true; if (!emit) return;
    const p = pt(), m = me(); res.forEach((e, i) => X.row([METH[m].split(" —")[0], p.n.split(",")[0], `${i + 1}. ${e.d.n}`, e.why, nf(e.s, 2), e.hit ? "ИЛЭРСЭН" : "илрээгүй"])); X.step(1); X.step(2);
    const n = res.filter((e) => e.hit).length; X.result(`<b>${METH[m]}, ${p.n}:</b> ${n}/${res.length} согог илэрсэн. ${n < res.length ? res.filter((e) => !e.hit).map((e) => `«${e.d.n}» — ${e.why}`).join("; ") + "." : "Бүх согог илэрсэн."} ${n < res.length ? "Нэг арга бүх согогийг илрүүлдэггүй — гадаргын (MT/PT/ET) ба эзэлхүүний (UT/RT) аргыг хослуулна." : ""}`);
  }
  function refresh() { run = null; res = null; pd = null; etN.n = 0; scene(); showInd(); setChart(me() === "ut" ? "dac" : "sig"); dirty = true; X.act("insp", { disabled: false }); }

  const I = {
    title: "Үл эвдэх сорил: гол, хоолой, цутгамалд MT, PT, ET, UT (DAC, зузаан), RT ба илрүүлэх магадлал (POD)",
    goal: "Нэг эд ангид <b>таван аргыг</b> хэрэглэж, согог бүрийг аль арга илрүүлэх, аль нь <b>яагаад</b> алгасахыг тайлбарлах: MT-ийн <b>соронзлолын чиглэл ба H_t</b>, PT-ийн <b>хүлээх хугацаа</b>, ET-ийн <b>арьсны гүн δ</b> ба импедансын хавтгай, UT-ийн <b>DAC</b>, ойрын бүс, ханын зузаан, RT-ийн <b>μ, контраст, IQI</b>; hit/miss өгөгдлөөс <b>POD(a)</b>, a90 ба a90/95-ийг (MIL-HDBK-1823A) тооцох.",
    kit: ["MT: контакт толгой, ороомог, флуоресцент нойтон нунтаг, UV-A гэрэл, Холлын тесламетр", "PT: Type I флуоресцент нэвчүүлэгч, хөгжүүлэгч, PSM-5 харьцуулах хавтан", "ET: үзүүр ороомогтой датчик, EDM ховилтой жишиг (0.2/0.5/1.0 мм)", "UT: 0° 10 мм датчик 1–10 МГц, FBH Ø3 жишиг блок, гель", "RT: рентген 100–300 кВ, хальс D7, IQI утаслаг (ISO 19232-1)"],
    theory: "<p><b>MT:</b> тойрог соронзлолд H_t = I/(πD) (уртааш согог), ороомогт NI ≈ 45000/(L/D) (хөндлөн согог); H_t ≥ 2 кА/м, хоёр перпендикуляр чиглэл. <b>PT:</b> зөвхөн гадаргад гарсан нээлттэй согог; нарийн ан цав удаан дүүрнэ.</p>" +
      "<p><b>ET:</b> δ = 1/√(πfμ₀μ_rσ) — гүн z дахь дохио ∝ e^(−z/δ), фаз ≈ z/δ рад. Ган (μ_r ≈ 80) δ маш бага — зөвхөн гадаргын. <b>UT 0°:</b> N = D²f/(4v), λ = v/f; DAC — FBH Ø3-ын далайц гүнээр, % DAC = (s/3)²·100; ≥ 50 % тэмдэглэх, ≥ 100 % гологдол. t = v·Δt/2.</p>" +
      "<p><b>RT:</b> I = I₀·B·e^(−μx); контраст ΔI/I ≈ μΔx/(1 + SR); U_g = F·b/(SFD − b). <b>POD:</b> logit(POD) = β₀ + β₁ ln a, a90 = exp((ln 9 − β₀)/β₁), a90/95 — дельта аргын 95 % дээд хязгаар. Утгууд — сургалтын загвар.</p>",
    safety: "RT — ионжуулагч цацраг: хяналттай бүс, дозиметр, хамгаалалтын хаалт, «ALARA». UV-A — нүдний шүүлтүүр. MT — их гүйдэл (3000 А): контактын оч, түлэгдэх. PT — шатамхай аэрозоль, агааржуулалт.",
    steps: ["Эд анги ба аргыг сонгоно", "Тохируулга: H_t, хүлээх хугацаа, ховилт жишиг, DAC эсвэл IQI", "Эд ангийг шалгаж, заалтыг тэмдэглэнэ", "Арга бүрийн илрүүлсэн/алгассан согогийг харьцуулна", "60 ан цавын hit/miss-ээс POD(a)-г тооцно", "a90/95-аар хяналтын аргыг сонгоно"],
    params: [
      { k: "part", n: "Эд анги", opts: Object.keys(PART).map((k) => [k, PART[k].n]), v: "shaft" },
      { k: "meth", n: "Арга", opts: Object.keys(METH).map((k) => [k, METH[k]]), v: "mt" },
      { k: "mag", n: "MT: соронзлол", opts: Object.keys(MAG).map((k) => [k, MAG[k]]), v: "circ" },
      { k: "amp", n: "MT: гүйдэл", u: "А", min: 200, max: 3000, step: 50, v: 1000 },
      { k: "dwell", n: "PT: хүлээх хугацаа", u: "мин", min: 1, max: 30, step: 1, v: 10 },
      { k: "ef", n: "ET: давтамж", u: "кГц", min: 1, max: 500, step: 1, v: 100 },
      { k: "uf", n: "UT: датчикийн давтамж", u: "МГц", min: 1, max: 10, step: 0.5, v: 4 },
      { k: "kv", n: "RT: хүчдэл", u: "кВ", min: 100, max: 300, step: 10, v: 200 },
    ],
    actions: [{ k: "cal", n: "Тохируулга / жишиг", icon: "check" }, { k: "insp", n: "Шалгах", pri: true, icon: "search" }, { k: "pod", n: "POD (60 ан цав)", icon: "chart" }, { k: "new", n: "Шинэ цуврал (seed)", icon: "shuffle" }],
    chart: { x: "Согог", y: "Дохио / босго", type: "line", series: [] },
    cols: ["Арга", "Эд анги", "Согог / жишиг", "Үзүүлэлт", "Дохио/босго", "Дүгнэлт"],
    view: { pos: [0.6, 5.4, 11.6], target: [0.6, 1.4, 0] },
    reset() { seed = newSeed(); refresh(); X.result(null); },
    onParam() { refresh(); },
    onAction(k) {
      const p = pt(), m = me();
      if (k === "new") { seed = newSeed(); refresh(); X.result(null); return; }
      if (k === "cal") { X.step(1);
        if (m === "mt") { const F2 = field(p); X.row(["MT", p.n.split(",")[0], "Холлын тесламетр", `H_t ${nf(F2.Hc, 2)} / ${nf(F2.Hl, 2)} кА/м`, p.fe ? (Math.max(F2.Hc, F2.Hl) >= 2 ? "≥ 2 кА/м" : "< 2 кА/м") : "—", !p.fe ? "Al — MT боломжгүй" : F2.Hc > 8 || F2.Hl > 8 ? "хэт соронзлол — арын бохирдол" : F2.m === "both" ? "2 чиглэл — OK" : "нэг чиглэл — хангалтгүй"]); }
        else if (m === "pt") { const seen = [0.2, 0.4, 0.6, 0.9, 1.3].filter((a) => sig("pt", { rough: 0 }, { k: "surf", a, len: 10 })[0] >= 1).length; X.row(["PT", "PSM-5 хавтан", "5 одон ан цав", `хүлээх ${nf(num(P.dwell, 1, 30, 10), 0)} мин`, `${seen}/5`, seen >= 3 ? "систем хэвийн" : "хүлээх хугацааг уртасга"]); }
        else if (m === "et") { etN.n = 0; for (const a of [0.2, 0.5, 1.0]) { const s = sig("et", p, { k: "surf", a, len: 10, z: 0 }), amp = s[0] * 3 * ((p.fe ? 0.5 : 0.15) + p.rough * 0.3); X.row(["ET", "EDM ховил", `${a} мм`, s[1], `A ${nf(amp, 2)}, φ ${nf(s[2] * 57.3, 0)}°`, s[0] >= 1 ? "харагдана" : "шуугианд"]); for (let i = 0; i < 24 && etN.n < 200; i++) { const u = i / 23 * TAU, rr = amp * Math.sin(u / 2); etTr[etN.n * 2] = rr * Math.cos(s[2] + 0.15 * Math.sin(u)); etTr[etN.n * 2 + 1] = rr * Math.sin(s[2] + 0.15 * Math.sin(u)); etN.n++; } } dirty = true; }
        else if (m === "ut") { const u = utPar(p); [0.2, 0.4, 0.6, 0.8].forEach((f) => { const z = p.T * f, A = 20 * Math.log10(9 / (u.lam * Math.max(z, u.N))) - 2 * u.al * z; X.row(["UT", "FBH Ø3 жишиг", `z = ${nf(z, 1)} мм`, `N ${nf(u.N, 1)} мм, α ${nf(u.al, 3)} дБ/мм`, `${nf(A, 1)} дБ`, z < u.N ? "ойрын бүс" : "DAC цэг"]); }); setChart("dac"); }
        else { const r = rtPar(p); X.row(["RT", p.n.split(",")[0], `${r.kv} кВ, ${p.x} мм`, `экспозиц ${nf(r.E, 0)} мА·мин`, `IQI W${r.Wn} (${r.W} мм, ${nf(r.sens, 1)} %)`, r.ok ? (r.sens <= 2 ? "2 %-ийн мэдрэмж хангана" : "мэдрэмж муу — кВ буулга") : "Ir-192 / Co-60 хэрэгтэй"]); }
        return; }
      if (k === "insp") { if (run) return; res = null; showInd(); etN.n = 0; const nz = (p.fe ? 0.5 : 0.15) + p.rough * 0.3;
        run = { t: 0, dur: m === "rt" ? 2.5 : 4, et: m === "et" ? p.def.map((d) => { const s = sig("et", p, d); return [s[0] * 3 * nz * Math.cos(s[2]), s[0] * 3 * nz * Math.sin(s[2]), d.x, Math.max(4, d.len / 2)]; }) : [] }; X.act("insp", { disabled: true }); return; }
      if (k === "pod") { pd = pod(); setChart("pod"); X.step(4); X.step(5);
        X.row([METH[m].split(" —")[0], p.n.split(",")[0], `60 ан цав, ${pd.hits} hit`, pd.ok ? `a50 ${nf(pd.a50, 2)} мм` : "тохируулга нийлээгүй", pd.ok ? `a90 ${nf(pd.a90, 2)} / a90/95 ${nf(pd.a9095, 2)} мм` : "—", pd.ok ? (pd.a9095 <= 1 ? "≤ 1 мм — гэмтлийн тэсвэрт тохирно" : "их — өөр арга эсвэл тохиргоо") : "энэ арга гадаргын ан цавыг илрүүлэхгүй"]);
        X.result(pd.ok ? `<b>POD (MIL-HDBK-1823A):</b> ${METH[m]}, ${p.n}: a50 = ${nf(pd.a50, 2)} мм, <b>a90 = ${nf(pd.a90, 2)} мм</b>, a90/95 = ${nf(pd.a9095, 2)} мм. Гэмтлийн тэсвэрийн тооцоонд эхний ан цавыг a90/95-аар авна.` : `<b>POD:</b> ${pd.hits}/60 hit — логистик загвар тохирохгүй (тусгаарлалт эсвэл бүгд алгассан). Энэ арга/тохиргоо гадаргын ан цавд тохиромжгүй.`); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); const gt = g10(dt);
      if (run) { const p = pt(), m = me(), k = opt(P.part, PART, "shaft"), y = yc(); run.t += dt; const u = Math.min(1, run.t / run.dur); px = -p.Lh + u * 2 * p.Lh;
        if (m === "mt") coil.position.x = px; else if (m === "pt") can.position.x = px; else if (m === "rt") tW.material.emissiveIntensity = u < 1 ? 2.5 : 0;
        else { probe.position.set(px, y + rAt(k, px), 0); cB[0] = px; cB[1] = y + rAt(k, px) + 0.4; cable.set(cP);
          if (m === "et" && gt && etN.n < 200) { const xn = (px + p.Lh) / (2 * p.Lh); let ar = 0, ai = 0; for (let i = 0; i < run.et.length; i++) { const q = run.et[i], w = (xn - q[2]) * p.L / q[3], e = Math.exp(-w * w); ar += q[0] * e; ai += q[1] * e; }
            etTr[etN.n * 2] = clamp(ar + 0.05 * Math.sin(run.t * 31), -4, 4); etTr[etN.n * 2 + 1] = clamp(ai, -4, 4); etN.n++; } }
        if (gt) dirty = true; if (u >= 1) { run = null; tW.material.emissiveIntensity = 0; finish(true); X.act("insp", { disabled: false }); } }
      if (dirty && gt) drawScr();
    },
    read() { const p = pt(), m = me(); if (m === "mt") { const F2 = field(p); return [["H_t тойрог", nf(F2.Hc, 2), "кА/м"], ["H_t уртааш", nf(F2.Hl, 2), "кА/м"]]; } if (m === "et") return [["δ", nf(delta(p), 3), "мм"]]; if (m === "ut") { const u = utPar(p); return [["λ", nf(u.lam, 2), "мм"], ["N", nf(u.N, 1), "мм"]]; } if (m === "rt") { const r = rtPar(p); return [["μ", nf(r.mu, 2), "1/см"], ["Экспозиц", nf(r.E, 0), "мА·мин"]]; } return [["Хүлээх", nf(num(P.dwell, 1, 30, 10), 0), "мин"]]; },
    busy: () => !!run,
    snap: () => ({ seed, ins: !!res, pod: !!pd }),
    load(s) {
      if (!s || typeof s !== "object") return; const k = `${s.seed}|${!!s.ins}|${!!s.pod}`; if (k === lastK) return; lastK = k; seed = (+s.seed >>> 0) || seed; refresh();
      if (s.ins) finish(false); if (s.pod) { pd = pod(); setChart("pod"); }
    },
    dispose() {},
  };
  return I;
};

/* ======================= fract — инженерийн хугарлын үнэлгээ: CTOD/J (BS 7448, ASTM E1820), FAD (BS 7910 / API 579), LBB, спектр ба Майнер ======================= */
M.fract = (X) => {
  const P = X.p, NU2 = 0.91, CX = -4.6, PX = 4.7, PZ = 1.5, GX = 4.7, GZ = -1.7;
  // sy/su — МПа, E — ГПа, T0 — Мастер муруйн лавлах температур (°C), J–R: J = C1·Δa^C2 (кЖ/м², мм) — сургалтын утга
  const MAT = {
    x65: { n: "API 5L X65 PSL2 — хоолойн ган", sy: 485, su: 570, E: 207, T0: -85, C1: 520, C2: 0.5 },
    s355: { n: "S355J2 — гагнуурын HAZ", sy: 380, su: 520, E: 207, T0: -35, C1: 300, C2: 0.48 },
    st20: { n: "Ст20 / P265GH — дулааны шугамын ган", sy: 265, su: 430, E: 205, T0: -15, C1: 230, C2: 0.55 },
  };
  const PIPE = { dh: { n: "Дулааны магистраль Ø1020×12, 1.6 МПа, 130 °C ус", D: 1020, t: 12, p: 1.6, rho: 935 }, ol: { n: "Газрын тосны шугам Ø530×9, 6.3 МПа", D: 530, t: 9, p: 6.3, rho: 850 }, hp: { n: "Өндөр даралтын шугам Ø323.9×12.7, 10 МПа, ус", D: 323.9, t: 12.7, p: 10, rho: 998 } };
  const RS = { aw: "Гагнасан чигээр (Q = σ_y, сулралтай)", pw: "Дулааны боловсруулалттай (Q = 0.2σ_y)", no: "Үндсэн металл (Q = 0)" };
  const FAT = { f125: ["FAT 125 — тэгшилсэн нэвт гагнуур", 125, 0.1], f90: ["FAT 90 — гагнасан нэвт гагнуур", 90, 0.2], f71: ["FAT 71 — хөндлөн бэхэлгээний булан гагнуур", 71, 0.3], f50: ["FAT 50 — ачаа даах булан гагнуурын үндэс", 50, 0.3] };
  const SPT = { br: ["Гүүрийн дам нуруу — ачааны машин", 100], wt: ["Салхин сэнсний цамхаг — нарийн зурвас", 25], cr: ["Краны зам — өргөлтийн мөчлөг", 25] };
  const TYP = { c: "δ_c — хэврэг (Δa < 0.2 мм)", u: "δ_u — тогтвортой өсөлтийн дараа хэврэг", m: "δ_m / J–R — уян (дээд тавцан)" }, SNM = { hb: "Хайбах (m₂ = 5)", m3: "m = 3, хязгааргүй", cafl: "ядаргааны хязгаартай (CAFL)" };
  const RUN = { ctod: "SENB сорил (P–CMOD, хэсэгчилсэн буулгалт)", fad: "FAD үнэлгээ: цэг, нөөц, критик гүн", lbb: "LBB шинжилгээ: 2c_crit ба гоожилт", miner: "Ачааллын түүх бичих → rainflow" };
  const AUX = { ctod: "MOE: ижил T-ийн 3 сорилоос K_mat", fad: "BS 7910 ↔ API 579 харьцуулах", lbb: "√2·p ачааллын нөөц шалгах", miner: "S–N хувилбар: Хайбах / m = 3 / CAFL" };
  const mk = () => opt(P.mat, MAT, "x65"), mt = () => MAT[mk()], pp = () => PIPE[opt(P.pipe, PIPE, "dh")], Ep = (m) => m.E / NU2, Tt = () => Math.round(num(P.T, -120, 40, -20));
  const Lmax = (m) => (m.sy + m.su) / (2 * m.sy), sYf = (m) => (m.sy + m.su) / 2;
  function bis(g, lo, hi) { if (g(lo) > 0) return lo; if (g(hi) <= 0) return Infinity; for (let i = 0; i < 48; i++) { const md = (lo + hi) / 2; if (g(md) > 0) hi = md; else lo = md; } return (lo + hi) / 2; }

  /* ---- SENB (BS 7448-1 / ASTM E1820): K = PS/(BW^1.5)·f(a/W); J = J_el + J_pl (η = 1.9, γ = 0.9); δ = K²(1−ν²)/(2σ_ysE) + 0.4b₀V_p/(0.4W + 0.6a₀) ---- */
  const fK = (al) => 3 * Math.sqrt(al) * (1.99 - al * (1 - al) * (2.15 - 3.93 * al + 2.7 * al * al)) / (2 * (1 + 2 * al) * (1 - al) ** 1.5);
  const Vm = (al) => 0.76 - 2.28 * al + 3.87 * al * al - 2.04 * al ** 3 + 0.66 / (1 - al) ** 2;
  function senb(m, T, B, r) {
    const W = 2 * B, a0 = 0.5 * W, b0 = W - a0, S = 4 * W, E1 = Ep(m) * 1000, sY = sYf(m);
    const Kof = (Pn, a) => Pn * S / (B * W ** 1.5) * fK(a / W) / Math.sqrt(1000), Cll = (a) => { const al = a / W; return (S / (W - a)) ** 2 * (1.193 - 1.98 * al + 4.478 * al * al - 4.443 * al ** 3 + 1.739 * al ** 4) / (E1 * B); };
    const PLm = (a) => 1.456 * B * (W - a) ** 2 * sY / S, dA = (J) => 0.25 * J / sY + Math.pow(J / m.C1, 1 / m.C2);
    const K0 = 31 + 77 * Math.exp(0.019 * (T - m.T0)), Kj25 = 20 + (K0 - 20) * Math.pow(-Math.log(1 - 0.999 * r()), 0.25), Kjc = 20 + (Kj25 - 20) * Math.pow(25 / B, 0.25); // Мастер муруй (E1921), хэмжээний засвар
    const vmax = 1.2 * m.C1 * 2.5 ** m.C2 * B * b0 / 1.9 / PLm(a0) + 2 * PLm(a0) * Cll(a0), pts = [[0, 0]], jr = [], vv = [[0, 0, 0]];
    let a = a0, Jpl = 0, vplP = 0, Pp = 0, J = 0, typ = "m", Pmx = 0, dMx = 0, JMx = 0, del = 0, KJ = 0;
    for (let i = 1; i <= 300; i++) {
      const v = vmax * i / 300, C = Cll(a), PL = PLm(a), x = v / (C * PL), Pn = PL * Math.tanh(x) * (1 + 0.05 * Math.max(0, x - 1)), vpl = Math.max(0, v - Pn * C), b = W - a;
      Jpl += 1.9 / b * (Pn + Pp) / 2 * Math.max(0, vpl - vplP) / B; const K = Kof(Pn, a); J = K * K / E1 * 1000 + Jpl;
      const an = Math.min(a0 + dA(J), a0 + 0.4 * b0); Jpl *= 1 - 0.9 * Math.max(0, an - a) / b; a = an; vplP = vpl; Pp = Pn;
      const Vp = 4 * vpl * (a + 0.4 * (W - a)) / S, cm = 6 * Pn * S * a / (E1 * B * W * W) * Vm(a / W) + Vp; del = K * K * NU2 / (2 * m.sy * m.E) + 0.4 * b0 * Vp / (0.4 * W + 0.6 * a0);
      pts.push([cm, Pn / 1000]); vv.push([v, a - a0, del]); if (i % 10 === 0 && a - a0 > 0.03) jr.push([Math.max(0.01, a - a0 + 0.02 * r.g()), J]);
      if (Pn > Pmx) { Pmx = Pn; dMx = del; JMx = J; }
      KJ = Math.sqrt(J * Ep(m)); if (KJ >= Kjc) { typ = a - a0 < 0.2 ? "c" : "u"; pts.push([cm * 1.01, Pn * 0.04 / 1000]); vv.push([v, a - a0, del]); break; }
      if (a - a0 >= 0.4 * b0 - 1e-9) break;
    }
    return { W, a0, b0, S, B, T, typ, J, del, KJ, Kjc, pts, jr, vv, Pmx, dMx, JMx, sY, da: a - a0, vmax };
  }
  // E1820: 0.15…1.5 мм-ийн хооронд J = C1·Δa^C2, 0.2 мм офсет шугамтай (J = 2σ_Y(Δa − 0.2)) огтлолцол → J_Q; B, b₀ ≥ 10J_Q/σ_Y
  function jq(c) { const d = c.jr.filter((q) => q[0] >= 0.15 && q[0] <= 1.5); if (d.length < 4) return null; const f = lfit(d.map((q) => [Math.log(q[0]), Math.log(q[1])])); if (!f || f.b <= 0 || f.b >= 1) return null;
    const C1 = Math.exp(f.a), C2 = f.b, x = bis((z) => 2 * c.sY * (z - 0.2) - C1 * z ** C2, 0.2, 5); if (!Number.isFinite(x)) return null; const JQ = C1 * x ** C2, lim = 10 * JQ / c.sY;
    return { C1, C2, JQ, x, lim, n: d.length, ok: c.B >= lim && c.b0 >= lim }; }
  const jqMat = (m) => { const x = bis((z) => 2 * sYf(m) * (z - 0.2) - m.C1 * z ** m.C2, 0.2, 5); return m.C1 * (Number.isFinite(x) ? x : 5) ** m.C2; };
  // K_mat: ижил материал, T-ийн сүүлийн ≤ 3 сорилын хамгийн бага (MOE) эсвэл Мастер муруйн 5 % доод хязгаар
  function kmat() { const m = mt(), T = Tt(), L = tests.filter((q) => q.m === mk() && q.T === T).slice(-3);
    if (L.length) return { K: L.reduce((a, q) => Math.min(a, q.K), Infinity), src: `${L.length} сорилын хамгийн бага${L.length >= 3 ? " (MOE)" : " — MOE-д 3 хэрэгтэй"}`, n: L.length };
    const K05 = 25.4 + 37.8 * Math.exp(0.019 * (T - m.T0)), Kus = Math.sqrt(jqMat(m) * Ep(m)); return { K: Math.min(K05, Kus), src: K05 < Kus ? "Мастер муруй 5 % (E1921)" : "дээд тавцан √(J_Ic·E′)", n: 0 }; }

  /* ---- FAD: Ньюман–Ража гадаргын ан цав (хамгийн гүн цэг), NG-18 Фолиас M, ρ — хоёрдогч хүчдэлийн харилцан нөлөө ---- */
  const folias = (L, D, t) => { const z = L * L / (D * t); return z <= 50 ? Math.sqrt(1 + 0.6275 * z - 0.003375 * z * z) : 0.032 * z + 3.3; };
  function fL(m, Lr, code) { if (Lr > Lmax(m)) return 0; if (code === "api") return (1 - 0.14 * Lr * Lr) * (0.3 + 0.7 * Math.exp(-0.65 * Lr ** 6));
    const mu = Math.min(0.001 * m.E * 1000 / m.sy, 0.6), f1 = (Lr2) => (1 + 0.5 * Lr2 * Lr2) ** -0.5 * (0.3 + 0.7 * Math.exp(-mu * Lr2 ** 6)); if (Lr <= 1) return f1(Lr);
    const N = 0.3 * (1 - m.sy / m.su); return f1(1) * Lr ** ((N - 1) / (2 * N)); }
  function rsQ(m, sref) { const r = P.rs; return r === "aw" ? m.sy * clamp(1.4 - sref / sYf(m), 0, 1) : r === "pw" ? 0.2 * m.sy : 0; }
  function rhoF(Kp, Ks, Lr) { if (Kp <= 0 || Ks <= 0) return 0; const ch = Math.min(4, Ks * Lr / Kp), r1 = 0.1 * ch ** 0.714 - 0.007 * ch * ch + 0.00003 * ch ** 5; return Lr <= 0.8 ? r1 : Lr < 1.05 ? 4 * r1 * (1.05 - Lr) : 0; }
  function fadPt(m, pi, a, L, Km, sc) {
    const t = pi.t, D = pi.D, c = L / 2, p = pi.p * num(P.pf, 0.5, 2, 1) * sc, sh = p * (D - t) / (2 * t), at = Math.min(a / t, 0.95), ac = Math.min(1, a / c);
    const Qs = 1 + 1.464 * ac ** 1.65, Fd = 1.13 - 0.09 * ac + (-0.54 + 0.89 / (0.2 + ac)) * at * at + (0.5 - 1 / (0.65 + ac) + 14 * (1 - ac) ** 24) * at ** 4, Y = Fd * Math.sqrt(Math.PI * a / 1000 / Qs);
    const Mf = folias(L, D, t), sref = sh * (1 - at / Mf) / (1 - at), Lr = sref / m.sy, Kp = (sh + p) * Y, Qr = rsQ(m, sref), Ks = Qr * Y, rho = rhoF(Kp, Ks, Lr);
    return { p, sh, Y, Mf, sref, Lr, Kp, Ks, Qr, rho, Kr: (Kp + Ks) / Km + rho };
  }
  const gFad = (m, z, code) => (z.Lr > Lmax(m) ? 1 : z.Kr - fL(m, z.Lr, code));
  function fadAll(code) { const m = mt(), pi = pp(), km = kmat(), t = pi.t, a = num(P.at, 0.05, 0.9, 0.25) * t, L = Math.max(num(P.L2c, 5, 400, 40), 2 * a), q = fadPt(m, pi, a, L, km.K, 1);
    return { m, pi, km, a, L, q, code, ok: gFad(m, q, code) <= 0, lam: bis((s) => gFad(m, fadPt(m, pi, a, L, km.K, s), code), 0.01, 6), ac: bis((x) => gFad(m, fadPt(m, pi, x, Math.max(L, 2 * x), km.K, 1), code), 0.02 * t, 0.95 * t) }; }
  /* ---- LBB: тэнхлэгийн нэвт ан цав K = Mσ_h√(πc), σ_ref = Mσ_h; гоожилт Q = A√(2Δp/(ρ(1.5 + f·t/D_h))), A = 2πσ_hc²M/E ---- */
  function lbbAll(sc) { const m = mt(), pi = pp(), km = kmat(), t = pi.t, D = pi.D, p = pi.p * num(P.pf, 0.5, 2, 1) * sc, sh = p * (D - t) / (2 * t), qd = num(P.qd, 0.5, 40, 3.8);
    const tw = (L) => { const Mf = folias(L, D, t), Y = Mf * Math.sqrt(Math.PI * L / 2000), sref = Mf * sh, Lr = sref / m.sy, Kp = sh * Y, Ks = rsQ(m, sref) * Y; return { Lr, Kr: (Kp + Ks) / km.K + rhoF(Kp, Ks, Lr) }; };
    const Q = (L) => { const c = L / 2, A = 2 * Math.PI * sh * c * c * folias(L, D, t) / (m.E * 1000), Dh = Math.max(1e-4, A / L); return A * 1e-6 * Math.sqrt(2 * p * 1e6 / (pi.rho * (1.5 + 0.1 * t / Dh))) * 60000; };
    const Lc = bis((L) => gFad(m, tw(L), "bs"), 2, 4000), Ld = bis((L) => Q(L) - 10 * qd, 1, 4000), Ll = num(P.L2c, 5, 400, 40) / num(P.at, 0.05, 0.9, 0.25) + t;
    return { m, pi, km, p, sh, qd, Lc, Ld, Ll, Ql: Q(Ll), Q, ok: Ll < Lc && 2 * Ld <= Lc, leak: Ll < Lc }; }
  /* ---- Майнер: ASTM E1049 rainflow, IIW S–N: N = 2·10⁶(FAT·f_t/Δσ)³, 10⁷-оос хойш хувилбар ---- */
  function revs(h) { const o = [h[0]]; for (let i = 1; i < h.length; i++) { const x = h[i], n = o.length; if (n >= 2 && (o[n - 1] - o[n - 2]) * (x - o[n - 1]) >= 0) o[n - 1] = x; else if (x !== o[n - 1]) o.push(x); } return o; }
  function rainflow(h) { const st = [], out = [];
    for (const x of h) { st.push(x); while (st.length >= 3) { const n = st.length, dx = Math.abs(st[n - 1] - st[n - 2]), dy = Math.abs(st[n - 2] - st[n - 3]); if (dx < dy) break;
      if (n === 3) { out.push([dy, 0.5]); st.shift(); } else { out.push([dy, 1]); const l = st.pop(); st.pop(); st.pop(); st.push(l); } } }
    for (let i = 0; i + 1 < st.length; i++) out.push([Math.abs(st[i + 1] - st[i]), 0.5]); return out; }
  function history(r) { const s = num(P.smx, 20, 250, 60), ty = opt(P.spt, SPT, "br"), h = [0];
    for (let e = 0; e < 150; e++) {
      if (ty === "br") { const A = s * clamp(0.35 * Math.exp(0.45 * r.g()), 0.05, 1); h.push(0.03 * s * r.g(), A * (0.15 + 0.1 * r()), A, A * 0.55, A * 0.8, 0.02 * s * r.g()); }
      else if (ty === "wt") { const A = s * 0.5 * Math.min(1, 0.3 * Math.sqrt(-2 * Math.log(1 - 0.999 * r()))); h.push(0.2 * s + A, 0.2 * s - A); }
      else { const A = r() < 0.03 ? s : s * (0.55 + 0.35 * r()); h.push(0, 0.1 * s * r(), A, A * 0.92, A, 0); } }
    return revs(h); }
  const Nsn = (ds, fc, sn) => { if (ds <= 1e-9) return Infinity; const N1 = 2e6 * (fc / ds) ** 3; if (N1 <= 1e7 || sn === "m3") return N1; return sn === "cafl" ? Infinity : 1e7 * (fc * 0.5848 / ds) ** 5; };
  function minerCalc(h, sn) { const fa = FAT[opt(P.fat, FAT, "f71")], t = num(P.tp, 8, 80, 30), ft = t > 25 ? (25 / t) ** fa[2] : 1, fc = fa[1] * ft, k = num(P.nd, 100, 20000, 1000) / 150 * 365, rf = rainflow(h), nb = 12, bins = new Array(nb).fill(0), dmg = new Array(nb).fill(0);
    let mx = 1e-6, D = 0, n = 0, s3 = 0; for (const q of rf) if (q[0] > mx) mx = q[0]; const w = mx / nb;
    for (const [ds, c] of rf) { const d = c / Nsn(ds, fc, sn), j = Math.min(nb - 1, Math.floor(ds / w)); D += d; n += c; s3 += c * ds ** 3; bins[j] += c; dmg[j] += d; }
    const Dy = D * k, yr = SPT[opt(P.spt, SPT, "br")][1]; return { sn, fa, ft, fc, D, Dy, life: Dy > 0 ? 0.5 / Dy : Infinity, n: n * k, seq: Math.cbrt(s3 / Math.max(1e-9, n)), bins, dmg, w, yr, ok: Dy > 0 ? 0.5 / Dy >= yr : true, nrf: rf.length }; }

  /* ---- 3D: сервогидравлик машин + SENB, хоолой (FAD/LBB), гагнасан дам нуруу (Майнер) ---- */
  const U = utm(X, { x: CX, sp: 2.2, H: 6.4, name: "Сервогидравлик машин 250 кН, хөргөх камертай (BS 7448 / ASTM E1820)" }), xhC = new T.Group(); U.xh.add(xhC);
  const SL = 1.9, Wv = SL / 4.6, Bv = Wv / 2, Sv = 4 * Wv, yb = 2.14, hy = 0.7 * Wv; // нугас: a₀ + 0.4b₀ доод гадаргуугаас
  const fx = X.rbox(2.4, 1.0, 0.8, 0.04, "#475569", { r: 0.5, m: 0.3 }); X.add(fx, CX, 1.0, 0); X.tag(fx, "Гурван цэгийн гулзайлт S = 4W, тулгуурын өнхрүүш");
  const rM = X.mat("#e5e7eb", { m: 0.85, r: 0.2 }); [-1, 1].forEach((s) => { const rl = X.cyl(0.06, 0.06, 0.5, rM); rl.rotation.x = Math.PI / 2; X.add(rl, CX + s * Sv / 2, 2.08, -0.25); });
  const sM = own(X, "#9ca3af", { m: 0.75, r: 0.35 }), hg = new T.BoxGeometry(SL / 2, Wv, Bv), hL = new T.Group(), hR = new T.Group(), mL = new T.Mesh(hg, sM), mR = new T.Mesh(hg, sM); hL.add(mL); hR.add(mR); X.add(hL, CX, yb, 0); X.add(hR, CX, yb, 0);
  mL.position.set(-SL / 4, Wv / 2 - hy, 0); mR.position.set(SL / 4, Wv / 2 - hy, 0); X.tag(mL, "SENB дээж B × 2B, a₀/W = 0.5 — хагас бүр пластик нугасыг (0.4b₀) тойрон эргэнэ");
  const nch = X.box(0.014, 1, Bv + 0.004, own(X, "#0f172a", { r: 0.9 })); hL.add(nch); const cf = X.box(0.03, 0.012, Bv + 0.012, own(X, "#ef4444", { e: "#ef4444", ei: 0.8 })); hL.add(cf);
  const clip = X.box(0.1, 0.12, 0.08, "#f59e0b"); X.add(clip, CX, yb - 0.14, Bv / 2 + 0.05); X.tag(clip, "Клип датчик — ан цавын амны нээлт (CMOD)");
  const chM = own(X, "#bfdbfe", { op: 0.14, r: 0.1 }), chb = X.box(2.7, 1.7, 1.3, chM); X.add(chb, CX, 1.3, 0); X.tag(chb, "Хөргөх камер (LN₂), −150…+50 °C, ±2 °C");
  const lr = X.cyl(0.07, 0.07, 0.5, rM); lr.rotation.x = Math.PI / 2; lr.position.set(0, -0.9, -0.25); xhC.add(lr); const lrod = X.cyl(0.045, 0.045, 0.55, X.mat("#94a3b8", { m: 0.8 })); lrod.position.y = -0.85; xhC.add(lrod);
  function pose(vv, da, split) { const th = Math.atan2(vv, Sv / 2) + (split ? 0.2 : 0); hL.position.set(CX, yb + hy - vv, 0); hR.position.set(CX, yb + hy - vv, 0); hL.rotation.z = -th; hR.rotation.z = th;
    nch.position.set(-0.007, -hy, 0); nch.scale.y = split ? Wv : (0.5 + da) * Wv; cf.visible = !split; cf.position.set(-0.007, -hy + (0.5 + da) * Wv - 0.006, 0); U.xh.position.y = yb + Wv - vv + 0.97 + (split ? 0.06 : 0); }
  const pM = own(X, "#475569", { m: 0.6, r: 0.4 }), pipe = X.cyl(0.55, 0.55, 4.0, pM); pipe.rotation.z = -Math.PI / 2; X.add(pipe, PX - 2.0, 1.25, PZ); X.tag(pipe, "Хоолой: тэнхлэгийн дагуух ан цав, цагирган хүчдэл σ_h = p(D − t)/(2t)");
  [-1.4, 1.4].forEach((s) => X.add(X.box(0.4, 0.75, 0.9, "#334155"), PX + s, 0, PZ));
  const flw = X.box(1, 1, 0.07, own(X, "#111827", { r: 0.9 })); X.add(flw, PX, 1.77, PZ); const jet = X.cyl(0.015, 0.16, 0.9, own(X, "#60a5fa", { op: 0.35, e: "#60a5fa", ei: 0.3 })); X.add(jet, PX, 1.8, PZ); jet.visible = false; X.tag(jet, "Гоожилт: ан цав нэвтэрсэн — мэдрэгчээр илрүүлнэ");
  const gG = new T.Group(); X.add(gG, GX, 0, GZ); const stM = own(X, "#64748b", { m: 0.5, r: 0.45 }), fb = X.box(4.0, 0.06, 0.6, stM), wb = X.box(4.0, 0.7, 0.05, stM), ftp = X.box(4.0, 0.06, 0.6, stM);
  fb.position.y = 1.0; wb.position.y = 1.06; ftp.position.y = 1.76; const att = X.box(0.05, 0.25, 0.4, stM); att.position.y = 0.75; const wld = X.box(0.14, 0.03, 0.4, "#a16207"); wld.position.y = 0.97; const sg = X.box(0.07, 0.006, 0.06, "#facc15"); sg.position.set(0.14, 0.99, 0.12); gG.add(fb, wb, ftp, att, wld, sg);
  X.tag(att, "Гагнасан дам нуруу: доод тавцангийн бэхэлгээ, булан гагнуурын хуруу (FAT), тензометр"); [-1.85, 1.85].forEach((s) => X.add(X.box(0.3, 1.0, 0.7, "#334155"), GX + s, 0, GZ));
  const lgr = X.device({ w: 0.9, h: 0.6, d: 0.6, color: "#1f2937", screen: { w: 0.76, h: 0.28, y: 0.4, px: 256, bg: "#03140a", fg: "#4ade80" } }); X.add(lgr.g, GX + 2.6, 0, GZ + 0.9); X.tag(lgr.g.children[0], "Өгөгдөл бичигч: тензометрийн σ(t), 100 Гц");
  const pnl = panel(X, 4.8, 2.7, -0.4, 0, -2.9, { y0: 3.2, tag: "Тооцооны дэлгэц: CTOD/J, FAD, LBB, Майнер" });

  let seed = 1, sec = "ctod", lookS = "", an = null, cur = null, prev = null, cq = null, tests = [], fad = null, lbb = null, mn = null, mH = null, mRi = 0, dirty = true, ldK = "", nRun = 0, lgS = "";
  const g8 = gate(8), setLg = (a, b) => { const s = a + "|" + b; if (s !== lgS) { lgS = s; lgr.scr.set([a, b]); } };
  function show() {
    sec = opt(P.sec, RUN, "ctod"); const busy = !!an;
    if (sec !== lookS) { lookS = sec; X.look(sec === "ctod" ? [CX, 2.4, 0] : sec === "miner" ? [GX, 1.4, GZ + 0.6] : [PX, 1.3, PZ - 0.4]); }
    X.act("run", { disabled: busy, n: RUN[sec] }); X.act("aux", { disabled: busy || (sec === "ctod" && !tests.length), n: AUX[sec] });
    chM.opacity = Tt() < 0 ? 0.24 : 0.12; chM.color.copy(X.col(Tt() < -60 ? "#e0f2fe" : "#bfdbfe"));
  }
  function idle3D() { const c = cur; if (c && !an) { const z = c.vv[c.vv.length - 1]; pose(z[0] / c.W * Wv * 3, z[1] / c.W, c.typ !== "m"); } else if (!an) pose(0, 0, false);
    const pi = pp(), kp = 0.55 / (pi.D / 2) * 4, Lv = (q) => Math.min(3.8, Math.max(0.02, q * kp));
    if (sec === "lbb" && lbb) { flw.scale.set(Lv(Number.isFinite(lbb.Lc) ? Math.min(lbb.Ll, lbb.Lc) : lbb.Ll), 0.06, 1); jet.visible = lbb.leak; }
    else { const a = num(P.at, 0.05, 0.9, 0.25); flw.scale.set(Lv(num(P.L2c, 5, 400, 40)), 0.02 + 0.06 * a, 1); jet.visible = false; } }
  function setChart() {
    X.bars(null);
    if (sec === "ctod") { X.chartCfg({ x: "Ан цавын амны нээлт CMOD, мм", y: "Ачаа P, кН", type: "line", series: [{ n: cur ? `${cur.T} °C, B ${cur.B} мм` : "P–CMOD", c: "#2563eb" }, { n: prev ? `өмнөх: ${prev.T} °C` : "өмнөх", c: "#94a3b8" }], xr: null, yr: null, logy: false, lines: [] });
      const n = an && an.k === "ctod" ? an.i + 1 : cur ? cur.pts.length : 0; X.plotSet(0, cur ? cur.pts.slice(0, n).map((q) => [+q[0].toFixed(4), +q[1].toFixed(3)]) : []); X.plotSet(1, prev ? prev.pts.map((q) => [+q[0].toFixed(4), +q[1].toFixed(3)]) : []); }
    else if (sec === "fad") { const m = mt(), Lm = Lmax(m), cb = [], ca = [];
      for (let i = 0; i <= 30; i++) { const Lr = Lm * i / 30; cb.push([+Lr.toFixed(3), +fL(m, Lr, "bs").toFixed(4)]); ca.push([+Lr.toFixed(3), +fL(m, Lr, "api").toFixed(4)]); } cb.push([+Lm.toFixed(3), 0]); ca.push([+Lm.toFixed(3), 0]);
      X.chartCfg({ x: "L_r = σ_ref/σ_y", y: "K_r", type: "both", series: [{ n: "BS 7910 Option 1", c: "#2563eb" }, { n: "API 579-1 Level 2", c: "#16a34a" }, { n: "Үнэлгээний цэг (ачааллын шугам)", c: "#dc2626" }], xr: [0, +(Lm * 1.1).toFixed(2)], yr: [0, 1.25], logy: false, lines: [] });
      X.plotSet(0, cb); X.plotSet(1, ca); X.plotSet(2, fad ? [[0, 0], [+fad.q.Lr.toFixed(4), +fad.q.Kr.toFixed(4)]] : []); }
    else if (sec === "lbb") { const L = lbb || lbbAll(1), pts = [], top = Math.min(3000, Math.max(200, (Number.isFinite(L.Lc) ? L.Lc : 1000) * 1.3));
      for (let i = 1; i <= 30; i++) { const x = top * i / 30; pts.push([+x.toFixed(1), +Math.max(1e-4, L.Q(x)).toPrecision(4)]); }
      X.chartCfg({ x: "Нэвт ан цавын урт 2c, мм", y: "Гоожилт Q, л/мин", type: "line", series: [{ n: "Q(2c) — ажлын даралтад", c: "#2563eb" }], xr: [0, +top.toFixed(0)], yr: null, logy: true,
        lines: [{ y: L.qd, n: "мэдрэгч", c: "#f59e0b" }, { y: 10 * L.qd, n: "10× нөөц", c: "#dc2626" }, { x: +L.Ll.toFixed(0), n: "2c_leak", c: "#7c3aed" }].concat(Number.isFinite(L.Lc) ? [{ x: +L.Lc.toFixed(0), n: "2c_crit", c: "#0f172a" }] : []) }); X.plotSet(0, pts); }
    else { X.chartCfg({ x: "Хүчдэлийн хүрээ Δσ, МПа (бүлгийн дунд)", y: "Гэмтлийн хувь D_i/D, %", type: "line", series: [{ n: "D_i", c: "#2563eb" }], xr: null, yr: null, logy: false, lines: [] });
      if (mn && mn.D > 0) X.bars(mn.dmg.map((d, j) => [nf(mn.w * (j + 0.5), 0), +(d / mn.D * 100).toFixed(2), j * mn.w >= mn.fc * 0.5848 ? "#dc2626" : "#2563eb"])); }
  }
  function drawScr() {
    dirty = false;
    pnl.scr.set((cx, W, H) => {
      const m = mt();
      if (sec === "ctod") { const c = cur, k = an && an.k === "ctod" ? an.i : c ? c.vv.length - 1 : 0, z = c ? c.vv[Math.min(k, c.vv.length - 1)] : null, pz = c ? c.pts[Math.min(k, c.pts.length - 1)] : null, q = an ? null : cq;
        board(cx, W, H, `BS 7448 / E1820 SENB · ${m.n.split(" —")[0]}`, [["B × W, S", c ? `${c.B} × ${c.W} мм, ${c.S} мм` : `${num(+P.B, 10, 50, 25)} мм`], ["T / T₀ (Мастер муруй)", `${Tt()} / ${m.T0} °C`], ["P / CMOD", pz ? `${nf(pz[1], 1)} кН / ${nf(pz[0], 3)} мм` : "—", "#fde68a"],
          ["δ / Δa", z ? `${nf(z[2], 3)} / ${nf(z[1], 2)} мм` : "—"], ["Төрөл", c && !an ? c.typ === "m" ? "δ_m, J–R (уян)" : c.typ === "u" ? "δ_u" : "δ_c" : "—", c && !an ? (c.typ === "m" ? "#86efac" : "#fca5a5") : null],
          ["J_Q / B, b₀ ≥ 10J_Q/σ_Y", q ? `${nf(q.JQ, 0)} кЖ/м² / ${nf(q.lim, 1)} мм` : "—", q ? (q.ok ? "#86efac" : "#fca5a5") : null], ["K_J = √(J·E′)", c && !an ? `${nf(Math.sqrt((c.typ === "m" && q ? q.JQ : c.J) * Ep(m)), 0)} МПа√м` : "—", "#93c5fd"]], { x1: W * 0.3, w: W * 0.56, lh: 48, fs: 18 });
        const jr = c ? c.jr : [], Jm = Math.max(100, ...jr.map((p) => p[1])) * 1.15, A = axes(cx, W * 0.64, 80, W * 0.33, H - 180, [0, 2], [0, Jm], { nx: 4, ny: 3, dx: 1, dy: 0, xl: "Δa, мм", yl: "J, кЖ/м²" }), sY = c ? c.sY : sYf(m);
        poly(cx, [[0, 0], [Jm / (2 * sY), Jm]], A, "#64748b", 2); poly(cx, [[0.2, 0], [0.2 + Jm / (2 * sY), Jm]], A, "#f59e0b", 2); poly(cx, [[0.15, 0], [0.15, Jm]], A, "#475569", 1, [6, 6]); poly(cx, [[1.5, 0], [1.5, Jm]], A, "#475569", 1, [6, 6]);
        dots(cx, jr.slice(0, an ? Math.floor(k / 10) : jr.length), A, "#38bdf8", 5); if (q) { const fp = []; for (let i = 1; i <= 20; i++) { const x = 0.1 + 1.9 * i / 20; fp.push([x, q.C1 * x ** q.C2]); } poly(cx, fp, A, "#f87171", 3); dots(cx, [[q.x, q.JQ]], A, "#facc15", 8); } }
      else if (sec === "fad") { const f = fad, km = kmat(), Lm = Lmax(m);
        board(cx, W, H, `FAD · ${pp().n.split(",")[0]} · ${m.n.split(" —")[0]}`, [["σ_h / σ_ref", f ? `${nf(f.q.sh, 0)} / ${nf(f.q.sref, 0)} МПа` : "—"], ["K_I^P / K_I^S", f ? `${nf(f.q.Kp, 1)} / ${nf(f.q.Ks, 1)} МПа√м` : "—"], ["K_mat", `${nf(km.K, 0)} МПа√м`, "#93c5fd"], ["", km.src],
          ["L_r / K_r (ρ)", f ? `${nf(f.q.Lr, 3)} / ${nf(f.q.Kr, 3)} (${nf(f.q.rho, 3)})` : "—", "#fde68a"], ["Нөөц F_L / a_c", f ? `${Number.isFinite(f.lam) ? nf(f.lam, 2) : "> 6"} / ${Number.isFinite(f.ac) ? nf(f.ac, 1) + " мм" : "> 0.95t"}` : "—", f ? (f.ok ? "#86efac" : "#fca5a5") : null]], { x1: W * 0.3, w: W * 0.58, lh: 50, fs: 18 });
        const A = axes(cx, W * 0.66, 80, W * 0.31, H - 180, [0, Lm * 1.1], [0, 1.2], { nx: 3, ny: 3, dx: 1, dy: 1, xl: "L_r", yl: "K_r" }), cb = [], ca = [];
        for (let i = 0; i <= 40; i++) { const Lr = Lm * i / 40; cb.push([Lr, fL(m, Lr, "bs")]); ca.push([Lr, fL(m, Lr, "api")]); } cb.push([Lm, 0]); ca.push([Lm, 0]); poly(cx, ca, A, "#4ade80", 2); poly(cx, cb, A, "#60a5fa", 3);
        if (f) { poly(cx, [[0, 0], [f.q.Lr, f.q.Kr]], A, "#f87171", 2, [8, 6]); dots(cx, [[f.q.Lr, f.q.Kr]], A, f.ok ? "#86efac" : "#ef4444", 9); } }
      else if (sec === "lbb") { const L = lbb;
        board(cx, W, H, `LBB · ${pp().n.split(",")[0]} · ${m.n.split(" —")[0]}`, [["p / σ_h", L ? `${nf(L.p, 2)} МПа / ${nf(L.sh, 0)} МПа` : "—"], ["K_mat", L ? `${nf(L.km.K, 0)} МПа√м` : "—", "#93c5fd"], ["2c_leak (нэвтрэх үеийн)", L ? `${nf(L.Ll, 0)} мм → Q ${nf(L.Ql, 1)} л/мин` : "—", "#c4b5fd"],
          ["2c_det (Q = 10 × мэдрэгч)", L ? `${Number.isFinite(L.Ld) ? nf(L.Ld, 0) : "> 4000"} мм` : "—"], ["2c_crit (FAD)", L ? `${Number.isFinite(L.Lc) ? nf(L.Lc, 0) : "> 4000"} мм` : "—", "#fca5a5"], ["Дүгнэлт", L ? (L.ok ? "LBB хангагдсан" : L.leak ? "нөөц хүрэлцэхгүй" : "гоожихоос өмнө хугарна") : "—", L ? (L.ok ? "#86efac" : "#fca5a5") : null]], { x1: W * 0.42, lh: 46, fs: 19 });
        if (L) { const mx = Math.max(L.Ll, Number.isFinite(L.Ld) ? 2 * L.Ld : 0, Number.isFinite(L.Lc) ? L.Lc : 0, 1) * 1.1, bw = W - 340, y0 = H - 140;
          [[`2c_leak`, L.Ll, "#a78bfa"], ["2·2c_det", 2 * L.Ld, "#fbbf24"], ["2c_crit", L.Lc, "#f87171"]].forEach(([n, v, cc], i) => { const y = y0 + i * 40; txt(cx, n, 24, y + 12, { f: F(18, 700), c: "#cbd5e1" }); cx.fillStyle = cc; cx.fillRect(170, y, Number.isFinite(v) ? bw * Math.min(1, v / mx) : bw, 24); txt(cx, Number.isFinite(v) ? `${nf(v, 0)} мм` : "∞", 180 + bw, y + 12, { f: F(18, 700), c: "#f8fafc" }); }); } }
      else { const r = mn, h = an && an.k === "miner" ? an.h : mH, s = num(P.smx, 20, 250, 60);
        board(cx, W, H, `IIW · ${FAT[opt(P.fat, FAT, "f71")][0].split(" —")[0]} · ${SPT[opt(P.spt, SPT, "br")][0].split(" —")[0]}`, [["FAT·f_t (t = " + nf(num(P.tp, 8, 80, 30), 0) + " мм)", r ? `${nf(r.fc, 1)} МПа (f_t ${nf(r.ft, 3)})` : "—"], ["Цикл / жил", r ? sci(r.n, 2) : "—"], ["Δσ_eq (m = 3)", r ? `${nf(r.seq, 1)} МПа` : "—"],
          ["D / жил (" + SNM[r ? r.sn : "hb"].split(" (")[0] + ")", r ? sci(r.Dy, 2) : "—", "#fde68a"], ["Амьдрал D = 0.5 / 1.0", r ? `${nf(r.life, 1)} / ${nf(2 * r.life, 1)} жил` : "—", r ? (r.ok ? "#86efac" : "#fca5a5") : null], ["Тооцооны хугацаа", `${SPT[opt(P.spt, SPT, "br")][1]} жил`]], { x1: W * 0.36, w: W * 0.6, lh: 50, fs: 18 });
        if (h && h.length > 2) { const n = an && an.k === "miner" ? Math.max(2, an.i) : h.length, k0 = Math.max(0, n - 120), A = axes(cx, W * 0.66, 80, W * 0.31, H - 180, [k0, k0 + 120], [-0.3 * s, 1.1 * s], { nx: 2, ny: 3, dx: 0, dy: 0, xl: "урвалт", yl: "σ, МПа" }), pts = [];
          for (let i = k0; i < n; i++) pts.push([i, h[i]]); poly(cx, pts, A, "#4ade80", 2); } }
    });
  }

  /* ---- үйлдлүүд ---- */
  function ctodFinish() {
    const c = an.c, m = mt(); an = null; prev = cur && cur !== c ? cur : prev; cur = c; cq = c.typ === "m" ? jq(c) : null; const J = c.typ === "m" ? (cq ? cq.JQ : c.JMx) : c.J, lim = Math.sqrt(m.E * 1000 * c.b0 / 1000 * m.sy / (30 * NU2)), K = Math.min(Math.sqrt(J * Ep(m)), c.typ === "m" ? Infinity : lim);
    tests.push({ m: mk(), T: c.T, B: c.B, typ: c.typ, J, K, del: c.typ === "m" ? c.dMx : c.del }); while (tests.length > 24) tests.shift();
    X.row(["SENB (BS 7448 / E1820)", `${m.n.split(" —")[0]}, B ${c.B} мм`, `${c.T} °C`, `δ ${nf(c.typ === "m" ? c.dMx : c.del, 3)} мм, Δa ${nf(c.da, 2)} мм`, `J ${nf(J, 0)} кЖ/м² → K_J ${nf(K, 0)} МПа√м`, TYP[c.typ].split(" — ")[0] + (c.typ === "m" ? (cq ? (cq.ok ? ", J_Ic хүчинтэй" : ", J_Q хэмжээнээс хамаарна") : ", J_Q тодорхойлогдсонгүй") : "")]);
    X.step(0); if (c.typ === "m" && cq && cq.ok) X.step(1); const nT = tests.filter((q) => q.m === mk() && q.T === c.T).length; if (nT >= 3) X.step(2);
    X.result(`<b>SENB ${c.T} °C, ${m.n.split(" —")[0]}:</b> ${TYP[c.typ].replace("<", "&lt;")}. ` + (c.typ === "m" ? (cq ? `J–R муруйн ${cq.n} цэгээс J = ${nf(cq.C1, 0)}·Δa^${nf(cq.C2, 2)}; 0.2 мм офсет шугамтай огтлолцолд <b>J_Q = ${nf(cq.JQ, 0)} кЖ/м²</b> (Δa = ${nf(cq.x, 2)} мм). ${cq.ok ? `B, b₀ ≥ 10J_Q/σ_Y = ${nf(cq.lim, 1)} мм — <b>J_Ic = J_Q</b>.` : `B эсвэл b₀ < 10J_Q/σ_Y = ${nf(cq.lim, 1)} мм — J_Q нь дээжийн хэмжээнээс хамаарна (зузаан дээж хэрэгтэй).`} ` : "Хүрэлцэхүйц өгөгдөл (0.15–1.5 мм) олдсонгүй. ") +
      `Их ачааллын δ_m = ${nf(c.dMx, 3)} мм.` : `Клевеж Δa = ${nf(c.da, 2)} мм-т: <b>δ = ${nf(c.del, 3)} мм, J = ${nf(c.J, 0)} кЖ/м², K_Jc = ${nf(K, 0)} МПа√м</b>${Math.sqrt(c.J * Ep(m)) > lim ? ` (E1921-ийн хязгаар ${nf(lim, 0)}-аар хязгаарласан)` : ""}. Шилжилтийн мужид K_Jc их тархалттай (Вейбулл, Мастер муруй) — ижил T-д 3 сорил хийж хамгийн бага утгыг (MOE) авна.`));
    setChart(); idle3D(); dirty = true;
  }
  function fadRun() { fad = fadAll("bs"); const f = fad, q = f.q, apiOk = gFad(f.m, q, "api") <= 0;
    X.row(["FAD BS 7910 Opt.1", `${f.pi.n.split(",")[0]}, ${f.m.n.split(" —")[0]}`, `a ${nf(f.a, 1)} мм (a/t ${nf(f.a / f.pi.t, 2)}), 2c ${nf(f.L, 0)} мм, ${RS[opt(P.rs, RS, "aw")].split(" (")[0]}`, `L_r ${nf(q.Lr, 3)}, K_r ${nf(q.Kr, 3)}`, `F_L ${Number.isFinite(f.lam) ? nf(f.lam, 2) : "> 6"}, a_c ${Number.isFinite(f.ac) ? nf(f.ac, 1) + " мм" : "> 0.95t"}`, f.ok ? "ХҮЛЭЭН АВАХ" : "ХҮЛЭЭН АВАХГҮЙ"]); X.step(3);
    X.result(`<b>FAD (BS 7910 Option 1):</b> σ_h = ${nf(q.sh, 0)} МПа, Фолиас M = ${nf(q.Mf, 2)}, σ_ref = ${nf(q.sref, 0)} МПа → <b>L_r = ${nf(q.Lr, 3)}</b>; K_I^P = ${nf(q.Kp, 1)} (ан цавын гадаргууд p нэмсэн), K_I^S = ${nf(q.Ks, 1)} МПа√м (Q = ${nf(q.Qr, 0)} МПа), ρ = ${nf(q.rho, 3)} → <b>K_r = ${nf(q.Kr, 3)}</b> (K_mat = ${nf(f.km.K, 0)} МПа√м, ${f.km.src}). ` +
      `Цэг муруйн ${f.ok ? "<b>дотор — хүлээн авна</b>" : "<b>гадна — хүлээн авахгүй</b>"}; анхдагч ачааллын нөөц F_L = ${Number.isFinite(f.lam) ? nf(f.lam, 2) : "> 6"}, одоогийн ачаалалд критик гүн a_c = ${Number.isFinite(f.ac) ? nf(f.ac, 1) + " мм" : "> 0.95t (хана нэвтэрнэ — LBB-г шалга)"}. API 579 Level 2-оор: ${apiOk ? "хүлээн авна" : "хүлээн авахгүй"}.${f.km.n === 0 ? " K_mat-ыг сорилоор (CTOD/J) баталгаажуулаагүй." : ""}`);
    setChart(); idle3D(); dirty = true; }
  function fadCmp() { const b = fadAll("bs"), a = fadAll("api"), q = b.q, fb = fL(b.m, q.Lr, "bs"), fa = fL(b.m, q.Lr, "api"); fad = b;
    [["BS 7910 Option 1", b, fb], ["API 579-1 Level 2", a, fa]].forEach(([n, z, f]) => X.row(["FAD код", n, `f(L_r = ${nf(q.Lr, 3)}) = ${nf(f, 3)}`, `K_r/f = ${nf(q.Kr / Math.max(1e-6, f), 3)}`, `F_L ${Number.isFinite(z.lam) ? nf(z.lam, 2) : "> 6"}, a_c ${Number.isFinite(z.ac) ? nf(z.ac, 1) + " мм" : "> 0.95t"}`, z.ok ? "хүлээн авна" : "хүлээн авахгүй"]));
    X.result(`<b>Хоёр FAD муруй:</b> BS 7910 Option 1 — f = (1 + ½L_r²)^−½·[0.3 + 0.7e^(−μL_r⁶)], μ = min(0.001E/σ_y, 0.6), L_r > 1-д N = 0.3(1 − σ_y/σ_u) зэрэгтэй; API 579-1 Level 2 — f = (1 − 0.14L_r²)[0.3 + 0.7e^(−0.65L_r⁶)]. Хоёулаа L_r,max = (σ_y + σ_u)/(2σ_y) = ${nf(Lmax(b.m), 3)}-аар таслагдана. Энэ цэгт зөрүү ${nf((fa / Math.max(1e-6, fb) - 1) * 100, 1)} % — уян-хуванцар бүсэд (L_r ≈ 0.6–1.0) хамгийн их.`); setChart(); dirty = true; }
  function lbbRun() { lbb = lbbAll(1); const L = lbb;
    X.row(["LBB", `${L.pi.n.split(",")[0]}, ${L.m.n.split(" —")[0]}`, `p ${nf(L.p, 2)} МПа, σ_h ${nf(L.sh, 0)} МПа, ${Tt()} °C`, `2c_leak ${nf(L.Ll, 0)} мм (Q ${nf(L.Ql, 1)} л/мин)`, `2c_det ${Number.isFinite(L.Ld) ? nf(L.Ld, 0) : "> 4000"} · 2c_crit ${Number.isFinite(L.Lc) ? nf(L.Lc, 0) : "> 4000"} мм`, L.ok ? "LBB ХАНГАГДСАН" : L.leak ? "НӨӨЦ ХҮРЭЛЦЭХГҮЙ" : "ГООЖИХООС ӨМНӨ ХУГАРНА"]);
    if (L.ok) X.step(4);
    X.result(`<b>Гоожихоос өмнө хугарахгүй (LBB):</b> гадаргын ан цав 2c/a = ${nf(num(P.L2c, 5, 400, 40) / (num(P.at, 0.05, 0.9, 0.25) * L.pi.t), 1)} харьцаагаа хадгалан хана нэвтэрмэгц 2c + t ≈ <b>${nf(L.Ll, 0)} мм</b> нэвт ан цав болж ${nf(L.Ql, 1)} л/мин гоожино. Мэдрэгч ${nf(L.qd, 1)} л/мин-ийг 10 дахин нөөцтэй илрүүлэх урт 2c_det = ${Number.isFinite(L.Ld) ? nf(L.Ld, 0) : "> 4000"} мм; FAD-аар критик урт <b>2c_crit = ${Number.isFinite(L.Lc) ? nf(L.Lc, 0) : "> 4000"} мм</b>. ` +
      (L.ok ? "2c_leak < 2c_crit ба 2·2c_det ≤ 2c_crit — <b>LBB хангагдсан</b>: ан цав хугарахаас өмнө гоожиж илэрнэ." : L.leak ? "Гоожино, гэхдээ уртын 2 дахин нөөц хангагдахгүй — илүү мэдрэмжтэй мэдрэгч, бага даралт эсвэл илүү бат бөх материал хэрэгтэй." : "<b>Нэвтэрмэгц хугарна</b> — LBB-д найдаж болохгүй, ан цавыг заавал илрүүлэх (UT/ILI) хяналт шаардлагатай."));
    setChart(); idle3D(); dirty = true; }
  function lbbS2() { const a = lbbAll(1), b = lbbAll(Math.SQRT2); lbb = a;
    X.row(["LBB ачааллын нөөц", `${a.pi.n.split(",")[0]}`, `√2·p = ${nf(b.p, 2)} МПа`, `2c_crit(√2p) ${Number.isFinite(b.Lc) ? nf(b.Lc, 0) : "> 4000"} мм`, `2c_det ${Number.isFinite(a.Ld) ? nf(a.Ld, 0) : "> 4000"} мм`, b.Lc >= a.Ld ? "√2 нөөц хангагдсан" : "√2 нөөц хангагдахгүй"]);
    X.result(`<b>Ачааллын нөөц:</b> даралтыг √2 дахин өсгөхөд 2c_crit = ${Number.isFinite(b.Lc) ? nf(b.Lc, 0) : "> 4000"} мм ${b.Lc >= a.Ld ? "≥" : "<"} 2c_det = ${Number.isFinite(a.Ld) ? nf(a.Ld, 0) : "> 4000"} мм. LBB-д гоожилтод 10, уртад 2, ачаалалд √2 нөөц шаарддаг (уламжлалт атомын станцын шугамын практик).`); setChart(); dirty = true; }
  function minerFinish() { mH = an.h; an = null; mn = minerCalc(mH, "hb"); const r = mn, top = r.dmg.indexOf(Math.max(...r.dmg));
    X.row(["Майнер (IIW)", `${r.fa[0].split(" —")[0]}, t ${nf(num(P.tp, 8, 80, 30), 0)} мм`, `${SPT[opt(P.spt, SPT, "br")][0].split(" —")[0]}, σ_max ${nf(num(P.smx, 20, 250, 60), 0)} МПа`, `${sci(r.n, 2)} цикл/жил, Δσ_eq ${nf(r.seq, 1)} МПа`, `D ${sci(r.Dy, 2)}/жил → ${nf(r.life, 1)} жил (D = 0.5)`, r.ok ? `≥ ${r.yr} жил — ТЭНЦСЭН` : `< ${r.yr} жил — ТЭНЦЭХГҮЙ`]);
    if (r.ok) X.step(5);
    X.result(`<b>Rainflow (ASTM E1049):</b> ${r.nrf} хагас/бүтэн мөчлөг → жилд ${sci(r.n, 2)} цикл, Δσ_eq = ${nf(r.seq, 1)} МПа. S–N: FAT ${r.fa[1]}·f_t(${nf(r.ft, 3)}) = ${nf(r.fc, 1)} МПа, 10⁷-оос хойш Хайбахын m₂ = 5. <b>D = ${sci(r.Dy, 2)}/жил</b> → IIW-ийн хувьсах далайцын D = 0.5-аар <b>${nf(r.life, 1)} жил</b> (D = 1.0-аар ${nf(2 * r.life, 1)}). ` +
      `Хамгийн их гэмтэл ${nf(r.w * top, 0)}–${nf(r.w * (top + 1), 0)} МПа бүлгээс (${nf(r.dmg[top] / r.D * 100, 0)} %). ${r.ok ? "Тооцооны хугацааг хангана." : "Хугацаа хүрэхгүй — гагнуурын хурууг тэгшлэх (FAT ↑), зузааныг/хүчдэлийг өөрчлөх."} Гагнуурт үлдэгдэл хүчдэл их тул дундаж хүчдэлийн засвар хийхгүй.`);
    setChart(); dirty = true; }
  function minerCmp() { if (!mH) mH = history(rng(seed ^ (mRi = nRun++ * 41 + 0x3e1))); const v = ["hb", "m3", "cafl"].map((s) => minerCalc(mH, s)); mn = v[0];
    v.forEach((r) => X.row(["S–N хувилбар", SNM[r.sn], `FAT·f_t ${nf(r.fc, 1)} МПа`, `D ${sci(r.Dy, 2)}/жил`, `${Number.isFinite(r.life) ? nf(r.life, 1) : "∞"} жил`, r.ok ? "тэнцсэн" : "тэнцэхгүй"]));
    X.result(`<b>S–N муруйн сонголт:</b> m = 3 хязгааргүй — хамгийн консерватив; Хайбах (m₂ = 5) — хувьсах далайцад зөвлөдөг; ядаргааны хязгаартай (CAFL) — ${nf(v[2].life / Math.max(1e-9, v[0].life), 1)} дахин урт амьдрал өгч <b>аюултай</b>: том мөчлөгөөр ан цав эхэлмэгц Δσ_L-ээс бага мөчлөгүүд ч гэмтэл үүсгэнэ.`); setChart(); dirty = true; }

  const I = {
    title: "Инженерийн хугарлын үнэлгээ: CTOD ба J–R (BS 7448, ASTM E1820), FAD (BS 7910 / API 579), даралтат хоолойн LBB, ачааллын спектр ба Майнер (IIW)",
    goal: "SENB дээжийг хөргөх камерт туршиж <b>CTOD (δ)</b> ба <b>J</b>-г тодорхойлж, клевеж (δ_c, δ_u) эсвэл уян (J–R, J_Q) үр дүнг ялгах; ижил T-ийн 3 сорилоос <b>K_mat</b> тогтоох; хоолойн гадаргын ан цавыг <b>FAD</b>-аар үнэлж нөөц ба критик гүнийг олох; " +
      "<b>гоожихоос өмнө хугарахгүй (LBB)</b> нөхцөлийг гоожилтын хурд ба критик уртаар шалгах; бодит ачааллын түүхийг <b>rainflow</b>-оор тоолж <b>Майнерийн</b> гэмтэл ба гагнуурын амьдралыг тооцох.",
    kit: ["Сервогидравлик машин 250 кН, гурван цэгийн тоноглол S = 4W, хөргөх камер (LN₂)", "SENB дээж B × 2B, a₀/W = 0.5 (ядаргааны урьдчилсан ан цав), клип датчик", "Хэсэгчилсэн буулгалтын уян хатан чанараар Δa хэмжих програм", "Хоолойн геометр ба ан цавын хэмжээ (UT/TOFD), гоожилтын мэдрэгч", "Тензометр ба өгөгдөл бичигч (100 Гц), rainflow програм"],
    theory: "<p><b>SENB (BS 7448-1, ASTM E1820):</b> K = PS/(BW^1.5)·f(a/W); J = K²(1 − ν²)/E + J_pl, J_pl,i = [J_pl,i−1 + (η/b)·ΔA_pl/B]·[1 − γΔa/b], η = 1.9, γ = 0.9. CTOD: δ = K²(1 − ν²)/(2σ_ysE) + 0.4b₀V_p/(0.4W + 0.6a₀ + z) — пластик нугас ан цавын оройгоос 0.4b₀-д. Клевеж: δ_c (Δa < 0.2 мм), δ_u; уян: δ_m ба J–R. J_Q — 0.15–1.5 мм-ийн цэгүүдийн J = C₁Δa^C₂ ба J = 2σ_Y(Δa − 0.2) огтлолцол; B, b₀ ≥ 10J_Q/σ_Y бол J_Ic. Шилжилтийн мужид K_Jc-г Мастер муруйгаар (E1921): K_med = 30 + 70e^{0.019(T−T₀)}, хэмжээний засвар (25/B)^¼.</p>" +
      "<p><b>FAD:</b> K_r = (K_I^P + K_I^S)/K_mat + ρ, L_r = σ_ref/σ_y. BS 7910 Option 1: f = (1 + ½L_r²)^−½[0.3 + 0.7e^(−μL_r⁶)]; API 579-1 Level 2: f = (1 − 0.14L_r²)[0.3 + 0.7e^(−0.65L_r⁶)]; L_r,max = (σ_y + σ_u)/(2σ_y). Гадаргын ан цав — Ньюман–Ража, тэнхлэгийн ан цавын σ_ref = σ_h(1 − a/(tM))/(1 − a/t), M — NG-18 Фолиас. Гагнасан чигээр Q = σ_y (σ_ref ихсэхэд сулрана).</p>" +
      "<p><b>LBB:</b> нэвт ан цав K = Mσ_h√(πc), σ_ref = Mσ_h; нээлтийн талбай A ≈ 2πσ_hc²M/E; гоожилт Q = A√(2Δp/(ρ(1.5 + f·t/D_h))). Шалгуур: 2c_leak < 2c_crit, гоожилтод 10, уртад 2 нөөц.</p>" +
      "<p><b>Майнер (IIW):</b> D = Σn_i/N_i ≤ 0.5 (хувьсах далайц), N = 2·10⁶(FAT·f_t/Δσ)³, f_t = (25/t)^n; 10⁷-оос хойш Хайбах m₂ = 5. Rainflow (ASTM E1049) — урвалтын цуваанаас мөчлөг тоолно. Материалын тоонууд — сургалтын утга.</p>",
    safety: "Сервогидравлик машин — их даралттай тос, хавчих аюул: хаалт, яаралтай зогсоох товч. LN₂ — криоген түлэгдэл, хүчилтөрөгчийн дутагдал: нүүрний хаалт, криоген бээлий, агааржуулалт, O₂ мэдрэгч. Клевежийн үед дээж огцом хугарч хэлтэрхий үсэрнэ — камерын хаалгыг хаа. Даралтат хоолойд ан цавын үнэлгээ хийхдээ даралтыг бууруулж, хяналтын бүсийг хаана.",
    steps: ["SENB-г T-д туршиж P–CMOD-оос δ ба J-г тодорхойлно (BS 7448 / E1820)", "Уян үед J–R-ээс J_Q-г 0.2 мм офсетоор олж, B, b₀ ≥ 10J_Q/σ_Y-г хангуулна", "Ижил T-д 3 сорилын хамгийн бага утгаар (MOE) K_mat тогтооно",
      "Хоолойн ан цавыг FAD дээр үнэлж нөөц F_L ба критик гүнийг олно", "LBB: 2c_leak < 2c_crit ба 2·2c_det ≤ 2c_crit-ийг хангуулна", "Ачааллын түүхийг rainflow-оор тоолж Майнерийн амьдрал ≥ тооцооны хугацаа болгоно"],
    params: [
      { k: "sec", n: "Хэсэг", opts: [["ctod", "CTOD / J — SENB (BS 7448, E1820)"], ["fad", "FAD — BS 7910 / API 579"], ["lbb", "LBB — даралтат хоолой"], ["miner", "Спектр ба Майнер (IIW)"]], v: "ctod" },
      { k: "mat", n: "Материал", opts: Object.keys(MAT).map((k) => [k, MAT[k].n]), v: "x65" },
      { k: "T", n: "Туршилт / ашиглалтын температур", u: "°C", min: -120, max: 40, step: 5, v: -40 },
      { k: "B", n: "SENB зузаан B (W = 2B)", opts: [["15", "B 15 мм"], ["25", "B 25 мм"], ["40", "B 40 мм"]], v: "25" },
      { k: "pipe", n: "Хоолой", opts: Object.keys(PIPE).map((k) => [k, PIPE[k].n]), v: "dh" },
      { k: "pf", n: "Даралт / нэрлэсэн", min: 0.5, max: 2, step: 0.05, v: 1 },
      { k: "at", n: "Ан цавын гүн a/t", min: 0.05, max: 0.9, step: 0.01, v: 0.3 },
      { k: "L2c", n: "Ан цавын урт 2c", u: "мм", min: 5, max: 400, step: 1, v: 40 },
      { k: "rs", n: "Үлдэгдэл хүчдэл", opts: Object.keys(RS).map((k) => [k, RS[k]]), v: "aw" },
      { k: "qd", n: "Гоожилтын мэдрэгч", u: "л/мин", min: 0.5, max: 40, step: 0.1, v: 3.8 },
      { k: "spt", n: "Ачааллын төрөл", opts: Object.keys(SPT).map((k) => [k, SPT[k][0]]), v: "br" },
      { k: "fat", n: "Гагнуурын ангилал (IIW)", opts: Object.keys(FAT).map((k) => [k, FAT[k][0]]), v: "f71" },
      { k: "tp", n: "Хавтангийн зузаан t", u: "мм", min: 8, max: 80, step: 1, v: 30 },
      { k: "smx", n: "Хамгийн их хүчдэл σ_max", u: "МПа", min: 20, max: 250, step: 5, v: 60 },
      { k: "nd", n: "Өдөрт ногдох ачааллын үзэгдэл", min: 100, max: 20000, step: 100, v: 1000 },
    ],
    actions: [{ k: "run", n: RUN.ctod, pri: true, icon: "play" }, { k: "aux", n: AUX.ctod, icon: "calc" }, { k: "new", n: "Шинэ цуврал (seed)", icon: "shuffle" }],
    chart: { x: "CMOD, мм", y: "P, кН", type: "line", series: [{ n: "P–CMOD" }] },
    cols: ["Сорил / шинжилгээ", "Материал / объект", "Нөхцөл", "Хэмжилт 1", "Хэмжилт 2", "Дүгнэлт"],
    view: { pos: [0, 6.4, 13.6], target: [0, 2.2, 0] },
    reset() { seed = newSeed(); an = null; cur = prev = cq = fad = lbb = mn = mH = null; tests = []; lookS = ""; show(); idle3D(); gG.position.y = 0; setLg("σ = 0 МПа", "бэлэн"); setChart(); X.result(null); dirty = true; },
    onParam(k) { if (k === "mat" || k === "T") { fad = null; lbb = null; } if (k === "pipe" || k === "pf" || k === "at" || k === "L2c" || k === "rs" || k === "qd") { fad = null; lbb = null; } if (k === "spt" || k === "fat" || k === "tp" || k === "smx" || k === "nd") { mn = null; if (k === "spt" || k === "smx") mH = null; }
      show(); idle3D(); setChart(); dirty = true; },
    onAction(k) {
      if (k === "new") { an = null; seed = newSeed(); cur = prev = cq = fad = lbb = mn = mH = null; tests = []; idle3D(); gG.position.y = 0; show(); setChart(); X.result(null); dirty = true; return; }
      if (an) return;
      if (k === "run") {
        if (sec === "ctod") { const B = opt(P.B, { 15: 1, 25: 1, 40: 1 }, "25"), ri = nRun++ * 7919 + 0x7448, c = senb(mt(), Tt(), +B, rng(seed ^ ri)); c.ri = ri; an = { k: "ctod", t: 0, D: 5, c, i: 0 }; prev = cur; cur = c; cq = null; }
        else if (sec === "fad") fadRun(); else if (sec === "lbb") lbbRun(); else { mRi = nRun++ * 41 + 0x3e1; an = { k: "miner", t: 0, D: 4, h: history(rng(seed ^ mRi)), i: 0 }; }
        show(); setChart(); dirty = true; return; }
      if (k === "aux") {
        if (sec === "ctod") { const T = Tt(), L = tests.filter((q) => q.m === mk() && q.T === T); if (!L.length) { X.note("Энэ материал ба температурт сорил алга — эхлээд SENB турши.", true); return; } const km = kmat();
          L.slice(-3).forEach((q, i) => X.row(["MOE", `${mt().n.split(" —")[0]}, ${T} °C`, `${i + 1}-р сорил, B ${q.B} мм`, TYP[q.typ].split(" — ")[0], `K ${nf(q.K, 0)} МПа√м`, q.K === km.K ? "хамгийн бага → K_mat" : ""])); if (L.length >= 3) X.step(2);
          X.result(`<b>K_mat (${T} °C):</b> ${nf(km.K, 0)} МПа√м — ${km.src}. ${L.length >= 3 ? "Гурван сорилын хамгийн бага утга (MOE) нь BS 7910-д шилжилтийн мужийн тархалтыг хамардаг." : "MOE-д ижил нөхцөлийн 3 сорил хэрэгтэй — дахин турши."} Энэ K_mat-ыг FAD ба LBB хэсэг автоматаар ашиглана.`); }
        else if (sec === "fad") fadCmp(); else if (sec === "lbb") lbbS2(); else minerCmp();
        show(); dirty = true; }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); const gt = g8(dt);
      if (an) { an.t += dt; const u = clamp(an.t / an.D, 0, 1);
        if (an.k === "ctod") { const c = an.c, n = c.vv.length, i = Math.min(n - 1, Math.floor(u * (n - 1))), z = c.vv[i]; an.i = i; pose(z[0] / c.W * Wv * 3, z[1] / c.W, c.typ !== "m" && i === n - 1);
          if (gt) { X.plotSet(0, c.pts.slice(0, i + 1).map((q) => [+q[0].toFixed(4), +q[1].toFixed(3)])); dirty = true; } if (an.t >= an.D) { ctodFinish(); show(); } }
        else { const h = an.h, i = Math.min(h.length - 1, Math.floor(u * (h.length - 1))), s = h[i]; an.i = i; gG.position.y = -0.04 * s / num(P.smx, 20, 250, 60);
          if (gt) { setLg(`σ = ${nf(s, 0)} МПа`, `${i}/${h.length}`); dirty = true; } if (an.t >= an.D) { gG.position.y = 0; minerFinish(); show(); } } }
      if (dirty && gt) drawScr();
    },
    read() {
      if (sec === "ctod") { const c = cur, z = c ? c.vv[an && an.k === "ctod" ? an.i : c.vv.length - 1] : null; return z ? [["δ", nf(z[2], 3), "мм"], ["Δa", nf(z[1], 2), "мм"]] : [["T", Tt(), "°C"]]; }
      if (sec === "fad") return fad ? [["L_r", nf(fad.q.Lr, 3)], ["K_r", nf(fad.q.Kr, 3)]] : [["K_mat", nf(kmat().K, 0), "МПа√м"]];
      if (sec === "lbb") return lbb ? [["2c_crit", Number.isFinite(lbb.Lc) ? nf(lbb.Lc, 0) : "—", "мм"], ["Q_leak", nf(lbb.Ql, 1), "л/мин"]] : [["K_mat", nf(kmat().K, 0), "МПа√м"]];
      return mn ? [["D/жил", sci(mn.Dy, 2)], ["Амьдрал", nf(mn.life, 1), "жил"]] : [["σ_max", num(P.smx, 20, 250, 60), "МПа"]];
    },
    busy: () => !!an,
    snap: () => ({ seed, ts: tests.slice(-12).map((q) => [q.m, q.T, q.B, q.typ, +q.J.toFixed(1), +q.K.toFixed(1), +q.del.toFixed(4)]), lc: cur ? [cur.T, cur.B, cur.ri, mk()] : null, fd: fad ? 1 : 0, lb: lbb ? 1 : 0, mn: mn ? mRi : null }),
    load(s) {
      if (!s || typeof s !== "object") return; const lk = JSON.stringify(s); if (lk === ldK) return; ldK = lk; seed = (+s.seed >>> 0) || seed; an = null; prev = null;
      tests = Array.isArray(s.ts) ? s.ts.slice(-12).filter((q) => Array.isArray(q) && has(MAT, q[0]) && has(TYP, q[3])).map((q) => ({ m: q[0], T: Math.round(num(q[1], -120, 40, 0)), B: num(q[2], 10, 50, 25), typ: q[3], J: num(q[4], 0, 5000, 0), K: num(q[5], 0, 1000, 0), del: num(q[6], 0, 10, 0) })) : [];
      cur = null; cq = null; const c = s.lc; if (Array.isArray(c) && has(MAT, c[3])) { const B = [15, 25, 40].includes(+c[1]) ? +c[1] : 25, ri = (+c[2] >>> 0) || 1; cur = senb(MAT[c[3]], Math.round(num(c[0], -120, 40, 0)), B, rng(seed ^ ri)); cur.ri = ri; cq = cur.typ === "m" ? jq(cur) : null; }
      fad = s.fd ? fadAll("bs") : null; lbb = s.lb ? lbbAll(1) : null; mn = null; mH = null; if (s.mn != null && Number.isFinite(+s.mn)) { mRi = +s.mn >>> 0; mH = history(rng(seed ^ mRi)); mn = minerCalc(mH, "hb"); }
      show(); idle3D(); setChart(); dirty = true;
    },
    dispose() {},
  };
  return I;
};

L.sim("mats", (X, mode, sub) => (M[mode] || M.cryst)(X, sub));
})();
