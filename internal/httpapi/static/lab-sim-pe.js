/* surgalt.mn — лабораторийн хөдөлгүүр «pe»: цахилгаан (хүчний) электроник, их сургуулийн «Цахилгаан электроник» хөтөлбөр.
   sw    — хүчний хагас дамжуулагч (MOSFET / IGBT / тиристор): давхар импульсийн туршилт — тоон загвар (RK4, 0.1 нс алхам, шугаман бус
           C_gd/C_oss, Миллерийн тавцан, L_σ, диодын сэргээлтийн цэнэгийн загвар, IGBT-ийн сүүлний гүйдэл), E_on/E_off, SOA, R_th хэлхээ, снаббер
   bjt   — биполяр транзистор: Эберс–Моллын загвар, оролт/гаралтын шинжийн гэр бүл (курв трейсер), хуваагчийн хэвийлэлт, нийтлэг
           эмиттер өсгөгч (хязгаарлагдах/ханалт, THD), түлхүүр горим (реле, чөлөөт диод, индуктив хэт хүчдэл), стабилитрон
   rect  — шулуутгагч: m-импульсийн ерөнхий загвар (M1, B2, B6), тиристорын α, сэлгэлтийн давхцал μ (L_s), R / RL / RLE / C ачаалал,
           тасалдалтай гүйдэл, инвертер горим ба сэлгэлтийн бүтэлгүйтэл, оролтын гүйдлийн FFT, PF, THD
   dcdc  — buck / boost / buck-boost: сэлгүүрийн төлөвтэй шилжилтийн загвар (бодит хугацаанд), CCM/DCM, долгионт байдал, PI давталт,
           ачааллын үсрэлт, бодит элементийн алдагдал, ороомгийн ханалт
   inv   — инвертер: 1ф H-гүүр (тэгш өнцөгт, 2/3 түвшний SPWM), 3ф 2 түвшний, m_a, m_f, хэт модуляц, dead-time, LC шүүлтүүр, R-L/мотор, FFT
   pwm   — PWM: тээгч/лавлах, дүүргэлт, SPWM / 3-р гармоник нэмэлт / SVPWM (сектор, T₁ T₂ T₀, гексагон) / DPWM, DC шинийн ашиглалт, спектр, f_s
   drive — хөдөлгүүрийн драйвер: DC мотор H-гүүр (4 квадрант, гүйдэл+хурдны каскад), BLDC 6 алхам (Холл), алхамт мотор (резонанс, алхам алдах)
   sim   — хүчний хэлхээний загварчлал: Эйлер / трапец / RK4, алхмын нөлөө, дундажлагдсан ба жижиг дохионы загвар, G_vd Боде, Type II (k-фактор)
   eff   — үр ашиг: алдагдлын задаргаа (дамжуулалт, сэлгэлт, Q_rr, C_oss, dead-time, Steinmetz, ороомгийн Cu, драйвер, тогтмол), η(ачаалал),
           f_s оновчлол, Si / SiC / GaN, R_th хэлхээ, радиатор, сэнс
   Нийтлэг: osc() — 4 сувагтай осциллографын канвас (цаг/див, курсор, хэмжилт, XY, FFT), spec() — FFT спектр/THD, sch — схемийн тэмдэг (ГОСТ/IEC),
   rk4 — тоон интеграц. Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм (жижиг эд ангийг сургалтын стенд шиг томруулсан).
   Кадр бүрд геометр, материал үүсгэхгүй; канвасыг өөрчлөгдсөн үед л, хязгаарлагдсан давтамжтай дахин зурна. Шуугиан — сийдтэй rng. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, SQ2 = Math.SQRT2, SQ3 = Math.sqrt(3), D2R = Math.PI / 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : a >= 1 ? 2 : 3)); };
const lg = (v) => Math.log10(Math.max(v, 1e-12));
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0 });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; return m;
};
const basic = (X, o = {}) => { const tr = o.op != null || !!o.tr; return new T.MeshBasicMaterial({ color: X.col(o.c || "#ffffff"), map: o.map || null, transparent: tr, opacity: o.op ?? 1, side: o.side ? T.DoubleSide : T.FrontSide, depthWrite: !tr, toneMapped: false, blending: o.add ? T.AdditiveBlending : T.NormalBlending }); };
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
function shadow(g) { g.traverse((m) => { if (m.isMesh && !m.material.transparent && !m.isInstancedMesh) { m.castShadow = true; m.receiveShadow = true; } }); return g; }
// сийдтэй санамсаргүй тоо (mulberry32) ба Гауссын шуугиан — хамтрагчид ижил дараалал авна
function rng(seed) { let s = (seed >>> 0) || 1; const r = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  r.g = () => { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * r()); }; r.seed = (v) => { s = (v >>> 0) || 1; }; return r; }
const avg = (a) => { let s = 0; for (const v of a) s += v; return a.length ? s / a.length : 0; };
const rms = (a) => { let s = 0; for (const v of a) s += v * v; return a.length ? Math.sqrt(s / a.length) : 0; };
const mx = (a) => { let m = -Infinity; for (const v of a) if (v > m) m = v; return m; }, mn = (a) => { let m = Infinity; for (const v of a) if (v < m) m = v; return m; };
// цаг, давтамжийн бичлэг (SI угтвартай)
const fT = (s) => { const a = Math.abs(s); return a >= 1 ? nf(s, 2).replace(/\.?0+$/, "") + " с" : a >= 1e-3 ? +(s * 1e3).toPrecision(3) + " мс" : a >= 1e-6 ? +(s * 1e6).toPrecision(3) + " мкс" : +(s * 1e9).toPrecision(3) + " нс"; };
const fHz = (f) => f >= 1e6 ? +(f / 1e6).toPrecision(3) + " МГц" : f >= 1e3 ? +(f / 1e3).toPrecision(3) + " кГц" : +f.toPrecision(3) + " Гц";
const fE = (j) => { const a = Math.abs(j); return a >= 1 ? nf(j, 2) + " Ж" : a >= 1e-3 ? nf(j * 1e3, 2) + " мЖ" : nf(j * 1e6, 1) + " мкЖ"; };
// «1–2–5» дараалалд тохирох хуваарь (осциллографын В/див, с/див)
const div125 = (span) => { const v = Math.max(Math.abs(span), 1e-15), e = 10 ** Math.floor(Math.log10(v)), r = v / e; return (r <= 1 ? 1 : r <= 2 ? 2 : r <= 5 ? 5 : 10) * e; };

/* ---------- тоон интеграц ба спектр ---------- */
// rk4(f, t, y, h) — f(t, y) → dy (массив); шинэ y-г буцаана
function rk4(f, t, y, h) {
  const n = y.length, k1 = f(t, y), a = new Array(n);
  for (let i = 0; i < n; i++) a[i] = y[i] + h / 2 * k1[i]; const k2 = f(t + h / 2, a);
  for (let i = 0; i < n; i++) a[i] = y[i] + h / 2 * k2[i]; const k3 = f(t + h / 2, a);
  for (let i = 0; i < n; i++) a[i] = y[i] + h * k3[i]; const k4 = f(t + h, a);
  for (let i = 0; i < n; i++) a[i] = y[i] + h / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]);
  return a;
}
// радикс-2 FFT (in-place)
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = -TAU / len, wr = Math.cos(ang), wi = Math.sin(ang), h = len >> 1;
    for (let i = 0; i < n; i += len) { let cr = 1, ci = 0;
      for (let k = 0; k < h; k++) { const p = i + k, q = p + h, vr = re[q] * cr - im[q] * ci, vi = re[q] * ci + im[q] * cr;
        re[q] = re[p] - vr; im[q] = im[p] - vi; re[p] += vr; im[p] += vi; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } }
  }
}
// spec(y, P) — P үндсэн үеийг жигд түүвэрлэсэн y → a[h] (оргил амплитуд, h — үндсэн гармоникийн эрэмбэ), ph[h]
function spec(y, P = 1, hmax = 400) {
  const Lr = y.length; let N = 1024; while (N < Lr && N < 65536) N <<= 1;
  const re = new Float64Array(N), im = new Float64Array(N);
  for (let i = 0; i < N; i++) { const x = i * Lr / N, k = Math.floor(x), u = x - k; re[i] = fin(y[k % Lr] * (1 - u) + y[(k + 1) % Lr] * u); }
  fft(re, im); const H = Math.min(hmax, Math.floor(N / 2 / P) - 1), a = [Math.abs(re[0]) / N], ph = [0];
  for (let h = 1; h <= H; h++) { const k = h * P; a.push(2 * Math.hypot(re[k], im[k]) / N); ph.push(Math.atan2(im[k], re[k])); }
  return { a, ph };
}
const thd = (a, hmax = 400) => { let s = 0; for (let h = 2; h < Math.min(a.length, hmax + 1); h++) s += a[h] * a[h]; return a[1] > 1e-9 ? Math.sqrt(s) / a[1] * 100 : 0; };
// дулааны тэнцвэр: P(Tj) хамааралтай үед Tj = Ta + P·ΣR (давталтаар); дулааны «гүйлт» бол {run:true}
function tjSolve(Pf, Rsum, Ta) { let Tj = Ta + 10, P = 0; for (let i = 0; i < 40; i++) { P = Pf(Tj); const n = Ta + P * Rsum; if (!Number.isFinite(n) || n > 400) return { Tj: 400, P, run: true }; if (Math.abs(n - Tj) < 0.01) { Tj = n; break; } Tj = 0.5 * Tj + 0.5 * n; } return { Tj, P, run: false }; }

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const FM = (px) => `700 ${px}px ui-monospace, Menlo, Consolas, monospace`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; if (o.halo) { c.strokeStyle = o.halo; c.lineWidth = o.hw || 4; c.lineJoin = "round"; c.strokeText(s, x, y); } c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function ticks(a, b, n = 5) { if (!(b > a)) return [a]; const st0 = (b - a) / n, mag = 10 ** Math.floor(Math.log10(st0)), r = st0 / mag, st = (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag, out = []; for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + st * 1e-6 && out.length < 40; v += st) out.push(+v.toPrecision(10)); return out; }
const tkl = (v) => { const a = Math.abs(v); return a >= 1e4 ? (v / 1e3) + "k" : String(+v.toPrecision(4)); };
// gplot(ctx, x, y, w, h, [{pts, c, w, dash, dots}], {xr, yr, logx, logy, xl, yl, lines, fs, dark}) — самбар / дэлгэц дээрх график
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
  const dec = (a, b2) => { const o2 = []; for (let e = Math.floor(lg(a)); e <= Math.ceil(lg(b2)); e++) { const v = 10 ** e; if (v >= a * 0.999 && v <= b2 * 1.001) o2.push(v); } return o2; };
  const xt = o.xt || (o.logx ? dec(xa, xb) : ticks(xa, xb, o.nx || 5)), yt = o.yt || (o.logy ? dec(ya, yb) : ticks(ya, yb, o.ny || 4));
  const lc = dk ? "#94a3b8" : "#475569";
  c.textAlign = "right"; c.textBaseline = "middle";
  for (const v of yt) { const yy = sy(v); c.beginPath(); c.moveTo(X0, yy); c.lineTo(X0 + pw, yy); c.stroke(); c.fillStyle = lc; c.fillText(tkl(v), X0 - 6, yy); }
  c.textAlign = "center"; c.textBaseline = "top";
  for (const v of xt) { const xx = sx(v); c.beginPath(); c.moveTo(xx, Y0); c.lineTo(xx, Y0 + ph); c.stroke(); c.fillStyle = lc; c.fillText(tkl(v), xx, Y0 + ph + 4); }
  c.strokeStyle = dk ? "#475569" : "#94a3b8"; c.strokeRect(X0, Y0, pw, ph);
  c.beginPath(); c.rect(X0, Y0, pw, ph); c.clip();
  if (o.under) o.under(sx, sy, X0, Y0, pw, ph);
  for (const s of S) {
    if (!s.pts.length) continue; c.strokeStyle = c.fillStyle = s.c || "#2563eb"; c.lineWidth = s.w || 3; c.lineJoin = "round"; c.setLineDash(s.dash || []);
    if (s.line !== false && s.pts.length > 1) { c.beginPath(); let pen = false; for (const p of s.pts) { if (!Number.isFinite(p[1]) || !Number.isFinite(p[0])) { pen = false; continue; } if (pen) c.lineTo(sx(p[0]), sy(p[1])); else { c.moveTo(sx(p[0]), sy(p[1])); pen = true; } } c.stroke(); }
    c.setLineDash([]);
    if (s.dots) for (const p of s.pts) { if (!Number.isFinite(p[1])) continue; c.beginPath(); c.arc(sx(p[0]), sy(p[1]), s.dots, 0, TAU); c.fill(); }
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
function chip(c, s, x, y, bg, fg = "#ffffff", fs = 16) { c.font = F(fs, 800); const w = c.measureText(s).width + fs; rr(c, x, y - fs * 0.75, w, fs * 1.5, fs * 0.4); c.fillStyle = bg; c.fill(); txt(c, s, x + fs / 2, y, { f: F(fs, 800), c: fg }); return w; }
// тоон утга, нэгж → «100 В/дв» шошго
const perDiv = (v, u) => { const a = Math.abs(v); return (a >= 1e3 ? +(v / 1e3).toPrecision(3) + " к" : a >= 1 ? +v.toPrecision(3) + " " : a >= 1e-3 ? +(v * 1e3).toPrecision(3) + " м" : +(v * 1e6).toPrecision(3) + " мк") + u + "/дв"; };

/* ---------- 4 сувагтай осциллографын дэлгэц ----------
   osc(ctx, W, H, {ch:[{n, c, pts:[[t, v]…], div, off (див, төвөөс), u}], x0, xdiv, xu ("с" → цаг), title, meas:[[текст, өнгө]…],
                   cur:[ta, tb], xy:bool, spec:{pts:[[h, %]…], xmax, ymax, xl}, run}) */
const CHC = ["#facc15", "#22d3ee", "#f472b6", "#4ade80"];
function osc(c, W, H, o) {
  c.fillStyle = "#05080d"; c.fillRect(0, 0, W, H);
  const top = 50, bot = o.meas?.length ? 26 + 34 * Math.ceil(o.meas.length / 2) : 34, l = 12, r = 12, gw = W - l - r, gh = H - top - bot;
  // толгой: суваг, хуваарь, гарчиг
  let hx = l; (o.ch || []).forEach((ch, i) => { if (!ch.div) return; hx += chip(c, `${i + 1}  ${perDiv(ch.div, ch.u || "В")}`, hx, 24, ch.c || CHC[i], "#05080d", 21) + 8; });
  if (o.spec) txt(c, "FFT", hx + 6, 24, { f: F(22, 800), c: "#e2e8f0" });
  else if (o.xdiv) txt(c, o.xu === "с" || !o.xu ? fT(o.xdiv) + "/дв" : perDiv(o.xdiv, o.xu), W - r, 24, { f: F(22, 800), c: "#e2e8f0", a: "right" });
  if (o.title) txt(c, o.title, W - r - (o.xdiv ? 170 : 0), 24, { f: F(19, 700), c: "#94a3b8", a: "right" });
  // тор 10×8
  c.strokeStyle = "#1c2a3a"; c.lineWidth = 1.2;
  for (let i = 0; i <= 10; i++) { const x = l + gw * i / 10; c.beginPath(); c.moveTo(x, top); c.lineTo(x, top + gh); c.stroke(); }
  for (let j = 0; j <= 8; j++) { const y = top + gh * j / 8; c.beginPath(); c.moveTo(l, y); c.lineTo(l + gw, y); c.stroke(); }
  c.strokeStyle = "#2e4256"; c.beginPath(); c.moveTo(l + gw / 2, top); c.lineTo(l + gw / 2, top + gh); c.moveTo(l, top + gh / 2); c.lineTo(l + gw, top + gh / 2); c.stroke();
  for (let i = 0; i <= 50; i++) { const x = l + gw * i / 50; c.beginPath(); c.moveTo(x, top + gh / 2 - 5); c.lineTo(x, top + gh / 2 + 5); c.stroke(); }
  c.save(); c.beginPath(); c.rect(l, top, gw, gh); c.clip();
  if (o.spec) {
    const s = o.spec, xm = s.xmax || 50, ym = s.ymax || 100;
    c.fillStyle = "#64748b"; c.font = F(17, 700); c.textAlign = "center"; c.textBaseline = "bottom";
    for (let k = 0; k <= 10; k++) { const h = xm * k / 10; c.fillText(String(+h.toPrecision(3)), l + gw * k / 10, top + gh - 4); }
    c.textAlign = "left"; for (let j = 1; j < 8; j++) c.fillText(String(+(ym * (8 - j) / 8).toPrecision(3)), l + 4, top + gh * j / 8 - 2);
    c.lineWidth = Math.max(2, Math.min(8, gw / xm * 0.5)); c.strokeStyle = s.c || "#22d3ee";
    for (const [h, v] of s.pts) { if (h > xm || !(v > 0)) continue; const x = l + gw * h / xm, y = top + gh - Math.min(1, v / ym) * gh; c.beginPath(); c.moveTo(x, top + gh); c.lineTo(x, y); c.stroke(); }
    if (s.xl) txt(c, s.xl, l + gw - 8, top + 22, { f: F(19, 700), c: "#94a3b8", a: "right" });
  } else {
    const x0 = o.x0 || 0, xd = o.xdiv || 1, sx = (t) => l + (t - x0) / (xd * 10) * gw;
    (o.ch || []).forEach((ch, i) => {
      if (!ch.pts?.length || !ch.div) return; const col = ch.c || CHC[i], off = ch.off || 0, sy = (v) => top + gh / 2 - (v / ch.div + off) * gh / 8;
      let pen = false, n = ch.pts.length, st = Math.max(1, Math.floor(n / 1600));
      c.strokeStyle = col; c.lineWidth = ch.w || 2.6; c.lineJoin = "miter"; c.shadowColor = col; c.shadowBlur = n / st < 700 ? 5 : 0; c.beginPath();
      for (let k = 0; k < n; k += st) { const p = ch.pts[k]; if (!Number.isFinite(p[0]) || !Number.isFinite(p[1])) { pen = false; continue; } const X1 = sx(p[0]), Y1 = clamp(sy(p[1]), top - 20, top + gh + 20); if (pen) c.lineTo(X1, Y1); else { c.moveTo(X1, Y1); pen = true; } }
      c.stroke(); c.shadowBlur = 0;
      // нулийн тэмдэг
      const y0 = sy(0); if (y0 > top && y0 < top + gh) { c.fillStyle = col; c.beginPath(); c.moveTo(l, y0 - 9); c.lineTo(l + 14, y0); c.lineTo(l, y0 + 9); c.fill(); }
    });
    if (o.cur) { c.strokeStyle = "#e2e8f0"; c.setLineDash([7, 6]); c.lineWidth = 1.6; o.cur.forEach((t) => { const x = sx(t); c.beginPath(); c.moveTo(x, top); c.lineTo(x, top + gh); c.stroke(); }); c.setLineDash([]);
      txt(c, `Δt = ${fT(Math.abs(o.cur[1] - o.cur[0]))}`, Math.min(sx(o.cur[0]), sx(o.cur[1])) + 8, top + 22, { f: F(20, 800), c: "#e2e8f0", halo: "#05080d" }); }
    if (o.trig != null) { const x = sx(o.trig); c.fillStyle = "#fb923c"; c.beginPath(); c.moveTo(x - 9, top); c.lineTo(x + 9, top); c.lineTo(x, top + 13); c.fill(); }
    if (o.xy && o.xlab) txt(c, o.xlab, l + gw - 8, top + gh - 18, { f: F(19, 700), c: "#94a3b8", a: "right" });
  }
  c.restore();
  if (o.run != null) chip(c, o.run ? "RUN" : "STOP", W - r - 88, H - bot + 2 + 18, o.run ? "#16a34a" : "#b91c1c", "#ffffff", 17);
  // хэмжилт
  (o.meas || []).forEach((m, i) => { const col = i % 2, row = Math.floor(i / 2); txt(c, m[0], l + 6 + col * (gw / 2), top + gh + 22 + row * 34, { f: F(23, 700), c: m[1] || "#e2e8f0" }); });
}

/* ---------- схемийн тэмдэг (ГОСТ 2.7xx / IEC 60617) ----------
   sch(ctx) → {w(pts, col), R(x,y,v,lbl), Lc(x,y,v,lbl), Cp(x,y,v,lbl,pol), D(x,y,dir,lbl,on), Q(x,y,kind,on,lbl), V(x,y,lbl,ac), gnd, dot, t, arr}
   Элемент бүр (x, y) төвтэй, 80 px урт; v — босоо эсэх. on — дамжуулж буй (ногоон). */
function sch(c, o = {}) {
  const K = o.c || "#0f172a", ON = "#16a34a", OFF = "#94a3b8", LW = o.lw || 4;
  const ln = (pts, col = K, w = LW) => { c.strokeStyle = col; c.lineWidth = w; c.lineJoin = "round"; c.lineCap = "round"; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };
  const rot = (x, y, v, f) => { c.save(); c.translate(x, y); if (v) c.rotate(Math.PI / 2); f(); c.restore(); };
  const lab = (s, x, y, a = "left", col = K, fs = 22) => s && txt(c, s, x, y, { f: F(fs, 800), c: col, a, halo: "#ffffff", hw: 5 });
  return {
    w: ln,
    t: lab,
    dot(x, y, col = K) { c.fillStyle = col; c.beginPath(); c.arc(x, y, 6, 0, TAU); c.fill(); },
    R(x, y, v, s, col = K) { rot(x, y, v, () => { ln([[-40, 0], [-24, 0]], col); ln([[24, 0], [40, 0]], col); c.strokeStyle = col; c.lineWidth = LW; c.strokeRect(-24, -10, 48, 20); }); lab(s, v ? x + 18 : x, v ? y : y - 22, v ? "left" : "center"); },
    Lc(x, y, v, s, col = K) { rot(x, y, v, () => { ln([[-40, 0], [-28, 0]], col); ln([[28, 0], [40, 0]], col); c.strokeStyle = col; c.lineWidth = LW; c.beginPath(); for (let i = 0; i < 4; i++) c.arc(-21 + i * 14, 0, 7, Math.PI, 0); c.stroke(); }); lab(s, v ? x + 18 : x, v ? y : y - 22, v ? "left" : "center"); },
    Cp(x, y, v, s, pol, col = K) { rot(x, y, v, () => { ln([[-40, 0], [-6, 0]], col); ln([[6, 0], [40, 0]], col); ln([[-6, -18], [-6, 18]], col, LW + 1); if (pol) { c.strokeStyle = col; c.lineWidth = LW + 1; c.beginPath(); c.arc(16, 0, 12, Math.PI * 0.68, Math.PI * 1.32); c.stroke(); } else ln([[6, -18], [6, 18]], col, LW + 1); }); lab(s, v ? x + 24 : x, v ? y : y - 28, v ? "left" : "center"); },
    // dir: "r" (анод зүүн → катод баруун), "l", "u" (доороос дээш), "d"; g — тиристорын хаалга
    D(x, y, dir, s, on, g, col) { const cc = col || (on == null ? K : on ? ON : OFF), a = { r: 0, d: Math.PI / 2, l: Math.PI, u: -Math.PI / 2 }[dir] || 0;
      c.save(); c.translate(x, y); c.rotate(a); ln([[-40, 0], [-14, 0]]); ln([[14, 0], [40, 0]]); c.fillStyle = on ? "#bbf7d0" : "#ffffff"; c.strokeStyle = cc; c.lineWidth = LW;
      c.beginPath(); c.moveTo(-14, -16); c.lineTo(14, 0); c.lineTo(-14, 16); c.closePath(); c.fill(); c.stroke(); ln([[14, -16], [14, 16]], cc, LW + 1);
      if (g) ln([[6, 6], [18, 22], [30, 22]], cc, 3); c.restore(); lab(s, x + (dir === "u" || dir === "d" ? 22 : 0), y + (dir === "u" || dir === "d" ? 0 : -26), dir === "u" || dir === "d" ? "left" : "center", cc === OFF ? "#64748b" : cc, 20); },
    // kind: "nmos" | "igbt" | "npn" | "sw"; C/D дээр, E/S доор, хаалга зүүн
    Q(x, y, kind, on, s) { const cc = on == null ? K : on ? ON : OFF;
      c.save(); c.translate(x, y); ln([[0, -40], [0, -22], [12, -22]], K); ln([[0, 40], [0, 22], [12, 22]], K);
      if (kind === "sw") { ln([[0, -22], [0, -40]], K); ln([[0, 22], [on ? 0 : -18, -18]], cc, LW + 1); }
      else if (kind === "npn") { ln([[12, -26], [12, 26]], cc, LW + 2); ln([[12, -10], [0, -22]], cc); ln([[12, 10], [0, 22]], cc); ln([[-26, 0], [12, 0]], K); c.fillStyle = cc; c.beginPath(); c.moveTo(0, 22); c.lineTo(9, 13); c.lineTo(2, 11); c.fill(); }
      else { ln([[12, -26], [12, 26]], cc, LW + (kind === "igbt" ? 1 : 0)); ln([[0, -22], [12, -22]], cc); ln([[0, 22], [12, 22]], cc); ln([[-2, -24], [-2, 24]], K); ln([[-26, 14], [-2, 14]], K);
        if (kind === "igbt") { c.fillStyle = cc; c.beginPath(); c.moveTo(4, 22); c.lineTo(12, 14); c.lineTo(12, 26); c.fill(); }
        else { c.fillStyle = cc; c.beginPath(); c.moveTo(12, 0); c.lineTo(24, -6); c.lineTo(24, 6); c.fill(); ln([[12, 0], [0, 0], [0, 22]], cc, 3); } }
      c.restore(); lab(s, x + 28, y - 30, "left", on ? ON : K, 20); },
    V(x, y, s, ac, col = K) { ln([[x, y - 40], [x, y - 26]], col); ln([[x, y + 26], [x, y + 40]], col); c.strokeStyle = col; c.lineWidth = LW; c.beginPath(); c.arc(x, y, 26, 0, TAU); c.stroke();
      if (ac) { c.beginPath(); for (let i = 0; i <= 20; i++) { const u = i / 20; c.lineTo(x - 14 + 28 * u, y - 9 * Math.sin(u * TAU)); } c.stroke(); } else { txt(c, "+", x, y - 11, { f: F(22, 900), c: col, a: "center" }); txt(c, "−", x, y + 12, { f: F(22, 900), c: col, a: "center" }); }
      lab(s, x - 34, y, "right"); },
    gnd(x, y) { ln([[x, y], [x, y + 12]]); ln([[x - 16, y + 12], [x + 16, y + 12]]); ln([[x - 10, y + 19], [x + 10, y + 19]]); ln([[x - 4, y + 26], [x + 4, y + 26]]); },
    arr(x1, y1, x2, y2, col = "#e11d48", s) { ln([[x1, y1], [x2, y2]], col, 3); const a = Math.atan2(y2 - y1, x2 - x1); c.fillStyle = col; c.beginPath(); c.moveTo(x2, y2); c.lineTo(x2 - 14 * Math.cos(a - 0.4), y2 - 14 * Math.sin(a - 0.4)); c.lineTo(x2 - 14 * Math.cos(a + 0.4), y2 - 14 * Math.sin(a + 0.4)); c.fill(); if (s) lab(s, (x1 + x2) / 2 + 8, (y1 + y2) / 2 - 14, "left", col, 19); },
  };
}

/* ======================= 3D тоног төхөөрөмж ======================= */
// 4 сувагтай тоон осциллограф: {g, draw(o), bnc[]}; дэлгэц +z тийш
function scope3D(X, o = {}) {
  const g = new T.Group(), w = o.w || 6.0, h = o.h || 3.9, d = 1.7, sw = w * 0.7, sh = h * 0.74;
  const body = X.rbox(w, h, d, 0.12, "#2a3039", { r: 0.55 }); g.add(body); X.tag(body, "Тоон осциллограф: 4 суваг, 200 МГц, 2 ГС/с, FFT, курсор, автомат хэмжилт");
  const fr = X.rbox(w - 0.1, h - 0.1, 0.06, 0.05, "#3b4350", { r: 0.5 }); fr.position.set(0, 0.05, d / 2 - 0.02); g.add(fr);
  const W = 1024, H = Math.round(1024 * sh / sw), [cv, c] = canvas(W, H), tex = ctex(cv);
  const scr = new T.Mesh(new T.PlaneGeometry(sw, sh), new T.MeshBasicMaterial({ map: tex, toneMapped: false })); scr.position.set(-w / 2 + 0.18 + sw / 2, h * 0.55, d / 2 + 0.045); g.add(scr);
  const px = -w / 2 + 0.18 + sw + (w - sw - 0.18) / 2;
  CHC.forEach((cc, i) => { const k = X.cyl(0.11, 0.11, 0.1, "#111827", { seg: 16 }); k.rotation.x = Math.PI / 2; k.position.set(px - 0.45 + i * 0.3, h * 0.42, d / 2 + 0.05); g.add(k);
    const ring = X.cyl(0.12, 0.12, 0.02, cc, { seg: 16, e: cc, ei: 0.5 }); ring.rotation.x = Math.PI / 2; ring.position.set(px - 0.45 + i * 0.3, h * 0.42, d / 2 + 0.02); g.add(ring); });
  [[0, 0.78], [-0.3, 0.62], [0.3, 0.62]].forEach(([dx, fy]) => { const k = X.cyl(0.16, 0.16, 0.12, "#4b5563", { seg: 20 }); k.rotation.x = Math.PI / 2; k.position.set(px + dx, h * fy, d / 2 + 0.06); g.add(k); });
  const bnc = CHC.map((cc, i) => { const b = X.cyl(0.075, 0.075, 0.14, "#cbd5e1", { m: 0.85, r: 0.25, seg: 12 }); b.rotation.x = Math.PI / 2; b.position.set(px - 0.45 + i * 0.3, h * 0.16, d / 2 + 0.07); g.add(b); return [px - 0.45 + i * 0.3, h * 0.16, d / 2 + 0.14]; });
  const hd = X.box(w * 0.5, 0.1, 0.14, "#111827"); hd.position.set(0, h, 0.2); g.add(hd);
  const lb = X.text("ОСЦИЛЛОГРАФ · 4 СУВАГ · 200 МГц", { w: 2.4, size: 40, color: "#cbd5e1" }); lb.position.set(-w / 2 + 0.18 + sw / 2, h * 0.08, d / 2 + 0.045); g.add(lb);
  return { g, cv, c, W, H, scr, bnc, draw(op) { osc(c, W, H, op); tex.needsUpdate = true; } };
}
// сургалтын стенд (босоо самбар, хөлтэй): {g, c, W, H, draw(fn)} — канвас цагаан, схем/график зурна
function panel(X, w, h, o = {}) {
  const g = new T.Group(), y0 = o.y ?? 0.5;
  const W = o.px || 1024, H = Math.round(W * h / w), [cv, c] = canvas(W, H), tex = ctex(cv);
  const back = X.rbox(w + 0.3, h + 0.3, 0.14, 0.05, o.frame || "#9aa5b1", { r: 0.45, m: 0.5 }); back.position.set(0, y0 - 0.15, -0.08); g.add(back);
  const scr = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex, toneMapped: false })); scr.position.set(0, y0 + h / 2, 0.0); g.add(scr);
  [-1, 1].forEach((s) => { const leg = X.box(0.14, y0 + 0.1, 0.14, "#64748b", { m: 0.6 }); leg.position.set(s * (w / 2 - 0.3), 0, -0.1); g.add(leg); const ft = X.box(0.2, 0.06, 1.1, "#475569"); ft.position.set(s * (w / 2 - 0.3), 0, -0.1); g.add(ft); });
  if (o.tag) X.tag(scr, o.tag);
  return { g, c, W, H, scr, draw(fn) { c.fillStyle = o.bg || "#ffffff"; c.fillRect(0, 0, W, H); fn(c, W, H); tex.needsUpdate = true; } };
}
// лабораторийн тэжээлийн блок: {g, set(V, A, on)}
function psu3D(X, o = {}) {
  const g = new T.Group(); g.add(X.rbox(2.7, 1.5, 2.2, 0.08, o.c || "#e5e7eb", { r: 0.5 }));
  const sV = X.screen(0.95, 0.42, { px: 256, bg: "#1a0606", fg: "#ff4d4d" }), sA = X.screen(0.95, 0.42, { px: 256, bg: "#03140a", fg: "#4ade80" });
  sV.mesh.position.set(-0.6, 1.05, 1.111); sA.mesh.position.set(0.6, 1.05, 1.111); g.add(sV.mesh, sA.mesh);
  [-0.6, 0.6].forEach((x) => { const k = X.cyl(0.17, 0.17, 0.14, "#1f2937"); k.rotation.x = Math.PI / 2; k.position.set(x, 0.55, 1.15); g.add(k); });
  [["#dc2626", 0.55], ["#111827", 0.85], ["#16a34a", 1.15]].forEach(([cc, x]) => { const t = X.cyl(0.07, 0.07, 0.14, cc, { seg: 12 }); t.rotation.x = Math.PI / 2; t.position.set(x - 0.85, 0.22, 1.16); g.add(t); });
  const lb = X.text(o.label || "DC ТЭЖЭЭЛ", { w: 1.0, size: 40, color: "#334155" }); lb.position.set(0, 1.38, 1.105); g.add(lb);
  X.tag(g.children[0], o.tag || "Лабораторийн тэжээлийн блок (CV/CC)");
  return { g, set(v, a) { setL(sV, v); setL(sA, a); } };
}
// алюминан радиатор (сэлбэгүүд +y, урт x): {g}
function heatsink(X, w, h, d, n = 12, hex = "#b8c0ca") {
  const g = new T.Group(), m = X.mat(hex, { m: 0.75, r: 0.35 }); const base = X.box(w, 0.12, d, m); g.add(base);
  const fg = new T.BoxGeometry(w, h, 0.05); fg.translate(0, h / 2, 0);
  for (let i = 0; i < n; i++) { const f = new T.Mesh(fg, m); f.position.set(0, 0.1, -d / 2 + 0.04 + i * (d - 0.08) / (n - 1)); g.add(f); }
  return g;
}
// TO-247 хүчний транзистор (томруулсан): {g, body}; тэнхлэг +y (хөл доош)
function to247(X, lbl = "IGBT", s = 1) {
  const g = new T.Group(); const tab = X.box(0.62 * s, 0.9 * s, 0.06 * s, "#c7ccd4", { m: 0.9, r: 0.3 }); tab.position.set(0, 0.55 * s, -0.05 * s); g.add(tab);
  const hole = X.cyl(0.09 * s, 0.09 * s, 0.08 * s, "#334155", { seg: 14 }); hole.rotation.x = Math.PI / 2; hole.position.set(0, 1.15 * s, -0.05 * s); g.add(hole);
  const body = X.rbox(0.62 * s, 0.82 * s, 0.2 * s, 0.03 * s, "#1c1f24", { r: 0.6 }); body.position.set(0, 0.4 * s, 0.06 * s); g.add(body);
  [-0.21, 0, 0.21].forEach((x) => { const lg2 = X.box(0.06 * s, 0.6 * s, 0.03 * s, "#d4d4d8", { m: 0.85, r: 0.3 }); lg2.position.set(x * s, -0.2 * s, 0.06 * s); g.add(lg2); });
  const t = X.text(lbl, { w: 0.5 * s, size: 44, color: "#e5e7eb" }); t.position.set(0, 0.5 * s, 0.17 * s); g.add(t);
  return { g, body };
}
// IGBT/тиристорын модуль (62 мм маягийн): {g}
function module3D(X, lbl = "IGBT", w = 1.3, d = 0.75) {
  const g = new T.Group(); const base = X.box(w, 0.06, d, "#c7ccd4", { m: 0.85, r: 0.3 }); g.add(base);
  const b = X.rbox(w * 0.94, 0.32, d * 0.9, 0.04, "#1f2937", { r: 0.6 }); b.position.y = 0.06; g.add(b);
  [-0.32, 0, 0.32].forEach((x) => { const s = X.cyl(0.07, 0.07, 0.06, "#d4d4d8", { m: 0.9, r: 0.3, seg: 12 }); s.position.set(x * w, 0.38, -d * 0.12); g.add(s); });
  [-0.4, -0.3].forEach((x) => { const p = X.box(0.04, 0.12, 0.04, "#fbbf24", { m: 0.6 }); p.position.set(x * w, 0.38, d * 0.28); g.add(p); });
  const t = X.text(lbl, { w: w * 0.55, size: 44, color: "#e5e7eb" }); t.rotation.x = -Math.PI / 2; t.position.set(0.12 * w, 0.385, d * 0.22); g.add(t);
  return { g, top: b };
}
// тороид ороомог: {g}; тэнхлэг z
function toroid(X, R = 0.45, r = 0.16, core = "#3f4651", n = 22) {
  const g = new T.Group(); const c0 = new T.Mesh(new T.TorusGeometry(R, r, 12, 36), X.mat(core, { r: 0.6 })); g.add(c0);
  const wg = new T.TorusGeometry(r * 1.12, 0.028, 6, 14), wm = X.mat("#c2702d", { m: 0.75, r: 0.3 });
  const z = new T.Vector3(0, 0, 1), tg = new T.Vector3(), im = new T.InstancedMesh(wg, wm, n), o = new T.Object3D();
  for (let i = 0; i < n; i++) { const a = i / n * TAU; o.position.set(Math.cos(a) * R, Math.sin(a) * R, 0); o.quaternion.setFromUnitVectors(z, tg.set(-Math.sin(a), Math.cos(a), 0)); o.updateMatrix(); im.setMatrixAt(i, o.matrix); } g.add(im);
  return g;
}
// электролит конденсатор: {g}
function ecap(X, r = 0.22, h = 0.7, hex = "#1e3a8a", lbl) {
  const g = new T.Group(); g.add(X.cyl(r, r, h, hex, { r: 0.45, seg: 22 }));
  const top = X.cyl(r * 0.96, r * 0.96, 0.02, "#cbd5e1", { m: 0.8, r: 0.3, seg: 22 }); top.position.y = h; g.add(top);
  if (lbl) { const t = X.text(lbl, { w: r * 1.8, size: 40, color: "#e5e7eb" }); t.position.set(0, h * 0.55, r + 0.01); g.add(t); }
  return g;
}
// хүчний резистор (керамик хоолойнууд, хайрцагтай): {g, heat(0..1)}
function resBank(X, w = 1.8, n = 4) {
  const g = new T.Group(); const fr = X.box(w, 0.06, 1.0, "#64748b", { m: 0.5 }); g.add(fr);
  [-1, 1].forEach((s) => { const p = X.box(0.08, 1.1, 1.0, "#475569", { m: 0.5 }); p.position.set(s * w / 2, 0, 0); g.add(p); });
  const hm = own(X, "#d6c7a1", { r: 0.7, e: "#ff5a1f", ei: 0 }), wm = X.mat("#9ca3af", { m: 0.7, r: 0.4 });
  for (let i = 0; i < n; i++) { const t = X.cyl(0.12, 0.12, w - 0.1, hm, { seg: 16 }); t.rotation.z = Math.PI / 2; t.position.set(w / 2 - 0.05, 0.25 + i * 0.22, -0.3 + (i % 2) * 0.6); g.add(t);
    const wd = new T.InstancedMesh(new T.TorusGeometry(0.125, 0.012, 4, 16), wm, 9), o = new T.Object3D(); for (let k = 0; k < 9; k++) { o.rotation.set(0, Math.PI / 2, 0); o.position.set(-w / 2 + 0.2 + k * (w - 0.4) / 8, 0.37 + i * 0.22, -0.3 + (i % 2) * 0.6); o.updateMatrix(); wd.setMatrixAt(i * 0 + k, o.matrix); } g.add(wd); }
  return { g, heat(v) { hm.emissiveIntensity = clamp(v, 0, 1) * 1.4; } };
}
// хэвлэмэл хавтан (PCB)
function pcb(X, w, d, hex = "#14532d") { const g = new T.Group(); g.add(X.box(w, 0.05, d, hex, { r: 0.55 })); [-1, 1].forEach((sx) => [-1, 1].forEach((sz) => { const s = X.cyl(0.04, 0.04, 0.25, "#d4d4d8", { m: 0.8, seg: 8 }); s.position.set(sx * (w / 2 - 0.1), -0.25, sz * (d / 2 - 0.1)); g.add(s); })); g.children[0].position.y = 0; g.position.y = 0.25; return g; }
// сэнс: {g, rotor}
function fan3D(X, s = 0.8) {
  const g = new T.Group(); const fr = X.box(s, s, 0.18, "#1f2937", { r: 0.6 }); fr.position.y = -s / 2; g.add(fr);
  const rotor = new T.Group(); rotor.position.z = 0.1; g.add(rotor); const hub = X.cyl(s * 0.15, s * 0.15, 0.06, "#111827", { seg: 16 }); hub.rotation.x = Math.PI / 2; rotor.add(hub);
  for (let k = 0; k < 7; k++) { const b = X.box(s * 0.12, s * 0.36, 0.02, "#374151"); b.position.y = s * 0.12; const p = new T.Group(); p.rotation.z = k / 7 * TAU; b.rotation.y = 0.4; p.add(b); rotor.add(p); }
  return { g, rotor };
}
// гэрэлт дохио: {g, set(on, hex?)}
function lamp(X, hex = "#22c55e", r = 0.09) {
  const m = own(X, hex, { r: 0.3, e: hex, ei: 0 }), g = new T.Group();
  const base = X.cyl(r * 1.25, r * 1.25, 0.06, "#1f2937", { seg: 16 }); base.rotation.x = Math.PI / 2; g.add(base);
  const lens = new T.Mesh(new T.SphereGeometry(r, 16, 10, 0, TAU, 0, Math.PI / 2), m); lens.rotation.x = Math.PI / 2; lens.position.z = 0.06; g.add(lens);
  let st = null, hc = hex;
  return { g, m, set(on, hx) { const c = hx || hex; if (st === on && hc === c) return; st = on; if (hc !== c) { hc = c; m.color.copy(X.col(c)); m.emissive.copy(X.col(c)); } m.emissiveIntensity = on ? 1.6 : 0.02; } };
}
// гар мультиметр: {g, scr}
function dmm(X, lbl = "V") {
  const g = new T.Group(); const b = X.rbox(0.8, 1.4, 0.25, 0.08, "#f59e0b", { r: 0.6 }); g.add(b);
  const scr = X.screen(0.6, 0.3, { px: 192, bg: "#c9d6b8", fg: "#111827" }); scr.mesh.position.set(0, 1.1, 0.13); g.add(scr.mesh);
  const k = X.cyl(0.2, 0.2, 0.06, "#1f2937", { seg: 18 }); k.rotation.x = Math.PI / 2; k.position.set(0, 0.62, 0.14); g.add(k);
  const t = X.text(lbl, { w: 0.3, size: 40, color: "#111827" }); t.position.set(0, 0.3, 0.13); g.add(t);
  return { g, scr };
}
// гүйдлийн «импульс» (зам дагуу хөдлөх бөөмс): {mesh, set(on, speed), tick(dt)} — нэг InstancedMesh
function pulses(X, pts, n = 24, r = 0.06, hex = "#fde047") {
  const V = pts.map((p) => new T.Vector3(...p)), Ls = [0]; for (let i = 1; i < V.length; i++) Ls.push(Ls[i - 1] + V[i].distanceTo(V[i - 1]));
  const tot = Ls[Ls.length - 1] || 1, im = new T.InstancedMesh(new T.SphereGeometry(r, 10, 8), basic(X, { c: hex, op: 0.95, add: true }), n);
  im.renderOrder = 5; const m4 = new T.Matrix4(), v = new T.Vector3(); let ph = 0, on = false, sp = 1;
  const at = (d) => { let i = 1; while (i < Ls.length - 1 && Ls[i] < d) i++; const u = (d - Ls[i - 1]) / Math.max(1e-6, Ls[i] - Ls[i - 1]); v.lerpVectors(V[i - 1], V[i], clamp(u, 0, 1)); return v; };
  const P = { mesh: im, set(o, s = 1) { on = o; sp = s; },
    tick(dt) { if (!on) { if (P._v) { for (let i = 0; i < n; i++) { m4.makeScale(0, 0, 0); im.setMatrixAt(i, m4); } im.instanceMatrix.needsUpdate = true; P._v = false; } return; }
      P._v = true; ph = ((ph + dt * sp) % 1 + 1) % 1;
      for (let i = 0; i < n; i++) { const d = ((i / n + ph) % 1) * tot, p = at(d); m4.makeScale(1, 1, 1); m4.setPosition(p.x, p.y, p.z); im.setMatrixAt(i, m4); }
      im.instanceMatrix.needsUpdate = true; } };
  for (let i = 0; i < n; i++) { m4.makeScale(0, 0, 0); im.setMatrixAt(i, m4); } return P;
}
// туршилтын ширээний суурь: антистатик дэвсгэр + осциллограф (зүүн) + стенд (баруун); {scope, pan}
function rig(X, o = {}) {
  const mat0 = X.box(15.6, 0.04, 6.6, "#2f5d7c", { r: 0.9 }); X.add(mat0, 0, 0, 0); X.tag(mat0, "Антистатик (ESD) дэвсгэр, газардуулгын бугуйвчтай");
  const scope = scope3D(X, o.scope); X.add(scope.g, o.sx ?? -3.4, 0.04, o.sz ?? -2.2, o.sry ?? 0.12);
  const pan = panel(X, o.pw || 5.6, o.ph || 3.5, { y: o.py ?? 0.45, tag: o.ptag || "Сургалтын стендийн самбар: хэлхээний схем, дамжуулж буй элемент (ногоон)" }); X.add(pan.g, o.px ?? 3.3, 0.04, o.pz ?? -2.5, o.pry ?? -0.1);
  return { scope, pan };
}
// хэмжүүрийн утас (scope BNC → цэг)
const probe = (X, sc, i, to, hex) => { const p = new T.Vector3(...sc.bnc[i]).applyEuler(sc.g.rotation).add(sc.g.position); return X.wire([p.x, p.y, p.z], to, hex || CHC[i], { sag: 0.6, r: 0.03 }); };

const ME = {};

/* ============================ sw — хүчний хагас дамжуулагч, давхар импульсийн туршилт ============================ */
// Төхөөрөмжийн загвар (өгөгдлийн хуудастай ойролцоо): C_gd(v) = C_m + C₀/(1+v/V_k)^1.6, C_ds(v) = C_m + C₀/(1+v/V_k)^1.5
const SWD = {
  mos: { n: "Si SJ MOSFET 650 В / 30 А (TO-247)", sh: "MOSFET", sym: "nmos", Vbr: 650, Vth: 3.6, K: 4.5, Ron: 0.08, kR: 0.0075, Cgs: 2.4e-9, Cgd0: 2e-9, Vgd: 8, Cgdm: 10e-12, Cds0: 5e-9, Vds: 6, Cdsm: 70e-12, Vg: [12, 0], Rgi: 1.2, alpha: 0, tau: 1, tauD: 12e-9, Inom: 30, Ipk: 90, Rjc: 0.45, Tjm: 150 },
  igbt: { n: "Trench-FS IGBT 1200 В / 40 А (модуль)", sh: "IGBT", sym: "igbt", Vbr: 1200, Vth: 5.8, K: 2.0, V0: 0.85, r: 0.026, kR: 0.004, Cgs: 2.5e-9, Cgd0: 4e-9, Vgd: 10, Cgdm: 30e-12, Cds0: 2e-9, Vds: 10, Cdsm: 100e-12, Vg: [15, -8], Rgi: 4, alpha: 0.35, tau: 250e-9, tauD: 25e-9, Inom: 40, Ipk: 160, Rjc: 0.35, Tjm: 175 },
  scr: { n: "Тиристор 1200 В / 50 А (модуль)", sh: "SCR", Vbr: 1200, V0: 0.9, r: 0.008, IGT: 0.05, IL: 0.15, IH: 0.08, dvdt: 500e6, Cj: 150e-12, Inom: 50, Ipk: 900, Rjc: 0.3, Tjm: 125 },
};
const SNUB = { "0": null, rc: { Cs: 2.2e-9, Rs: 10, rcd: false, n: "RC" }, rcd: { Cs: 4.7e-9, Rs: 47, rcd: true, n: "RCD" } };
const SNUBT = { "0": null, rc: { Cs: 100e-9, Rs: 10, rcd: false }, rcd: { Cs: 100e-9, Rs: 47, rcd: true } };
const LLOAD = 250e-6, HSK = [{ n: "Жижиг радиатор (байгалийн)", R: 1.6 }, { n: "Дунд радиатор (байгалийн)", R: 0.8 }, { n: "Радиатор + сэнс (албадмал)", R: 0.25 }];
// нэг сэлгэлтийн тоон загвар (RK4): төлөв [v_GS, v_DS, i_S (L_σ), q_D эсвэл v_R (диод), i_p (IGBT нүхний гүйдэл), v_Cs]
function swTrans(D, o, on) {
  const V = o.V, IL = Math.max(o.I, 0.02), Ls = o.Ls, Rl = 1.5, Rg = o.Rg + D.Rgi, Tj = o.Tj ?? 25, ig = D.sym === "igbt";
  const Ron = D.Ron * (1 + D.kR * (Tj - 25)), rce = (D.r || 1) * (1 + D.kR * (Tj - 25)), V0 = (D.V0 || 0) * (1 - 0.002 * (Tj - 25));
  const al = D.alpha * (1 + 0.004 * (Tj - 25)), tT = D.tau * (1 + 0.006 * (Tj - 25)), tD = D.tauD * (o.kD || 1) * (1 + 0.008 * (Tj - 25)), VF = 1.0, Cj = 60e-12, sn = SNUB[o.snub] || null;
  const Cgd = (v) => D.Cgdm + D.Cgd0 / (1 + Math.max(v, 0) / D.Vgd) ** 1.6, Cds = (v) => D.Cdsm + D.Cds0 / (1 + Math.max(v, 0) / D.Vds) ** 1.5;
  const ich = (vg, v) => { const ov = vg - D.Vth; if (ov <= 0) return 0; const is = D.K * ov * ov, il = ig ? Math.max(0, v - V0) / rce : v / Ron; return is * Math.tanh(il / is); };
  const [Gon, Goff] = D.Vg; let vdrv = on ? Goff : Gon, dOn = on;
  let lo = 0, hi = 60; for (let k = 0; k < 50; k++) { const m = (lo + hi) / 2; if (ich(Gon, m) < IL) lo = m; else hi = m; } const von = (lo + hi) / 2;
  let irec = 0, tS = 0; const tSoft = 0.5 * tD;
  let y = on ? [Goff, V + VF, 0, IL * tD, 0, V + VF] : [Gon, von, IL, V - von - Rl * IL, ig ? al / (1 + al) * IL : 0, von];
  let iav = 0;
  const f = (t, s) => {
    const vgs = s[0], vds = s[1], is = s[2], ip = s[4], vcs = s[5];
    const igt = (vdrv - vgs) / Rg, it = ich(vgs, vds), ie = ig ? it / (1 + al) : it;
    const isn = sn ? (sn.rcd && vds > vcs ? (vds - vcs) / 2 : (vds - vcs) / sn.Rs) : 0; iav = vds > D.Vbr ? (vds - D.Vbr) / 3 : 0;
    const idn = is - ie - ip - isn - iav, cgd = Cgd(vds - vgs), cds = Cds(vds), cgs = D.Cgs, det = cgs * cds + cgd * (cgs + cds);
    const vr = dOn ? -VF : s[3];
    return [(igt * (cds + cgd) + cgd * idn) / det, (cgd * igt + (cgs + cgd) * idn) / det, (V - vds - vr - Rl * is) / Ls,
      dOn ? (IL - is) - s[3] / tD : (is - IL - irec * Math.exp(-(t - tS) / tSoft)) / Cj, ig ? (al * ie - ip) / tT : 0, sn ? isn / sn.Cs : 0];
  };
  const h = 0.1e-9, tg = 20e-9; let t = 0, tEnd = 2.5e-6, stop = false;
  const S = { t: [], vg: [], vd: [], is: [], p: [] }; let k = 0;
  let E = 0, Eav = 0, Ipk = 0, Vpk = 0, Qrr = 0, dv = 0, di = 0, t10 = 0, t90 = 0, t2 = 0, tV = 0, prevV = y[1], prevI = y[2], done = false;
  const vth = Math.max(0.02 * V, von * 1.2 + 0.3);
  while (t < tEnd) {
    if (t >= tg) vdrv = on ? Gon : Goff;
    y = rk4(f, t, y, h); t += h;
    if (!y.every(Number.isFinite)) break;
    if (dOn && y[3] <= 0 && IL - y[2] < 0) { dOn = false; y[3] = -VF; irec = y[2] - IL; tS = t; } else if (!dOn && y[3] < -VF) { dOn = true; y[3] = 0; }
    const vds = y[1], isn = sn ? (sn.rcd && vds > y[5] ? (vds - y[5]) / 2 : (vds - y[5]) / sn.Rs) : 0, is = y[2] - isn, p = vds * is, dvdt = Math.abs(vds - prevV) / h, didt = Math.abs(is - prevI) / h; prevV = vds; prevI = is;
    Eav += iav * vds * h;
    if (on) {
      if (!t10 && is >= 0.1 * IL) t10 = t; if (!t90 && is >= 0.9 * IL) t90 = t;
      if (is > Ipk) Ipk = is; if (is > IL) Qrr += (is - IL) * h;
      if (t10 && !tV) { E += p * h; if (vds > 0.1 * V && vds < 0.9 * V) dv = Math.max(dv, dvdt); if (vds <= vth && t90) tV = t; }
      if (is > 0.1 * IL && is < 0.9 * IL && !t90) di = Math.max(di, didt);
    } else {
      if (t > tg && !t90 && is <= 0.9 * IL) t90 = t; if (t90 && !t10 && is <= 0.1 * IL) t10 = t; if (t > tg && !t2) { E += p * h; if (is <= 0.02 * IL && vds > 0.5 * V) t2 = t; }
      if (vds > Vpk) Vpk = vds; if (vds > 0.1 * V && vds < 0.9 * V) dv = Math.max(dv, dvdt); if (is < 0.9 * IL && is > 0.1 * IL) di = Math.max(di, didt);
    }
    if (++k % 4 === 0) { S.t.push(t); S.vg.push(y[0]); S.vd.push(vds); S.is.push(is); S.p.push(p); }
    if (!stop && k % 200 === 0 && t > tg + 40e-9) {
      const ok = on ? (y[0] > Gon - 0.03 * (Gon - Goff) && Math.abs(vds - von) < 0.05 * V + 1 && Math.abs(is - IL) < 0.05 * IL) : (y[0] < D.Vth - 0.5 && is < 0.01 * IL && y[4] < 0.01 * IL && Math.abs(vds - V) < 0.03 * V);
      if (ok) { stop = true; tEnd = Math.min(tEnd, t * 1.25 + 30e-9); }
    }
  }
  if (on) { if (!tV) tV = t; } else if (!t2) t2 = t;
  return { S, E, Eav, Ipk, Vpk, Qrr, dv, di, von, td: Math.max(0, (on ? t10 : t90) - tg), tr: Math.max(0, on ? t90 - t10 : t10 - t90), tg, tA: on ? t10 : tg, tB: on ? tV : t2, T: t };
}
function dpt(o) { const D = SWD[o.dev], off = swTrans(D, o, false), on = swTrans(D, o, true); return { D, off, on, t1: LLOAD * o.I / o.V, I2: o.I + o.V * 2e-6 / LLOAD }; }
// тиристор: L_s (20 мкГн) – R_ачаалал – SCR ∥ (C_j + снаббер); асах — I_G ≥ I_GT эсвэл C_jg·dv/dt ≥ I_GT; I_L, I_H
function scrSim(o) {
  const D = SWD.scr, Tj = o.Tj ?? 25, kT = Math.exp(-0.012 * (Tj - 25)), IGT = D.IGT * kT, IL = D.IL * kT, IH = D.IH * kT, Cjg = D.IGT / D.dvdt, Cj = D.Cj;
  const V = o.V, Rl = V / Math.max(o.I, 0.005), Ls = 20e-6, sn = SNUBT[o.snub] || null, rT = D.r, V0 = D.V0, h = 2e-9, tG0 = 20e-6, tG1 = 30e-6, tEnd = 60e-6;
  let on = false, tOn = 0, i = 0, v = 0, vc = 0, t = 0, trig = null, dvm = 0, latched = null, ipk = 0, kk = 0; const S = { t: [], v: [], i: [], g: [] };
  // u_AK — шууд бус Эйлер (C_j ∥ G_SCR ∥ снаббер), i_L ба u_Cs — ил: G их үед ч тогтвортой
  while (t < tEnd) {
    const ig = t >= tG0 && t < tG1 ? o.ig : 0, G = on && t >= tOn ? 1 / Math.max(rT, 1e5 * Math.exp(-(t - tOn) / 0.07e-6)) : 0;
    const gs = sn ? 1 / (sn.rcd && v > vc ? 10 : sn.Rs) : 0;
    const vn = (Cj * v / h + i + vc * gs + G * V0) / (Cj / h + gs + G + 1e-6), dvdt = (vn - v) / h; v = vn;
    if (sn) vc += h * (v - vc) * gs / sn.Cs;
    i += h * (V - Rl * i - v) / Ls; t += h;
    if (!Number.isFinite(v + i)) break;
    if (!on) dvm = Math.max(dvm, dvdt);
    const iA = Math.max(0, G * (v - V0)); if (iA > ipk) ipk = iA;
    if (!on && (ig >= IGT || Cjg * Math.max(0, dvdt) >= IGT)) { on = true; trig = trig || (ig >= IGT ? "gate" : "dvdt"); tOn = t + (ig >= IGT ? 0.8e-6 * Math.sqrt(IGT / ig) : 0.5e-6); }
    if (on && t > tOn + 3e-6 && t >= tG1) { if (latched == null) latched = iA >= IL; if (iA < (latched ? IH : Infinity)) on = false; }
    if (++kk % 10 === 0) { S.t.push(t); S.v.push(v); S.i.push(iA); S.g.push(ig); }
  }
  return { S, trig, dvm, ipk, IGT, IL, IH, latched, on, Rl };
}
// SOA муж (log-log): I_max, V_max, P_DC, P(10 мкс)
function drawSOA(c, x, y, w, h, D, tr, o = {}) {
  const Pdc = (D.Tjm - 25) / D.Rjc, P10 = Pdc / 0.02, Vm = D.Vbr, Im = D.Ipk, In = D.Inom;
  const bnd = (P) => { const a = []; for (let e = 0; e <= 3.4; e += 0.05) { const v = 10 ** e; a.push([v, Math.min(Im, P / v)]); } return a; };
  gplot(c, x, y, w, h, [{ pts: bnd(Pdc).filter((p) => p[0] <= Vm), c: "#64748b", w: 2.5, dash: [8, 6] }, { pts: bnd(P10).filter((p) => p[0] <= Vm), c: "#334155", w: 3 },
    ...(D.sym === "igbt" ? [{ pts: [[1, 2 * In], [Vm, 2 * In], [Vm, 0.1]], c: "#7c3aed", w: 3 }] : []),
    ...tr.map((p, i) => ({ pts: p.filter((q) => q[0] > 0.5 && q[1] > 0.05), c: i ? "#16a34a" : "#dc2626", w: 3 }))],
  { logx: true, logy: true, xr: [1, 2000], yr: [0.1, 400], xl: "U, В (log)", yl: "I, А (log)", fs: 17, lines: [{ x: Vm, n: `V_max ${Vm} В`, c: "#dc2626" }],
    over: (sx, sy) => { txt(c, "SOA: 10 мкс", sx(30), sy(Math.min(Im, P10 / 30)) - 14, { f: F(16, 800), c: "#334155" }); txt(c, "DC", sx(300), sy(Pdc / 300) + 14, { f: F(16, 800), c: "#64748b" }); if (D.sym === "igbt") txt(c, "RBSOA 2·I_н", sx(4), sy(2 * In) - 14, { f: F(16, 800), c: "#7c3aed" }); txt(c, "● унтрах  ● асах", sx(1.2), sy(0.18), { f: F(16, 800), c: "#475569" }); } });
}

ME.sw = (X) => {
  const R = rng(4242), gT = gate(6);
  let res = null, scr = null, zoom = 0, heat = false, hsI = 1, flt = 0, Th = 40, failed = false, dirty = true, pend = true, pendT = 0, flashT = -1, run = false, runT = 0, ihRes = null;
  const Ta = 40, dev = () => X.p.dev, isS = () => X.p.dev === "scr";
  const opt = () => ({ dev: X.p.dev, V: +X.p.V, I: +X.p.I, Rg: +X.p.Rg, Ls: (+X.p.Ls + (flt === 3 ? 150 : 0)) * 1e-9, snub: X.p.snub, kD: flt === 2 ? 5 : 1, Tj: 25, ig: +X.p.ig / 1000 });
  function sim() { pend = false; const o = opt(); if (isS()) { scr = scrSim(o); res = null; } else { res = dpt(o); scr = null; } dirty = true; }
  // дулаан: P(Tj) — дамжуулалт (D = 0.5) + сэлгэлт (E_on+E_off)·f_s
  function therm() {
    const D = SWD[dev()], I = +X.p.I, fs = +X.p.fs * 1e3, Rch = 0.25 * (flt === 1 ? 4 : 1), Rha = HSK[hsI].R, Es = res ? res.on.E + res.off.E : 0;
    const Pc = (Tj) => isS() ? 0.5 * (D.V0 + D.r * I) * I : D.sym === "nmos" ? 0.5 * I * I * D.Ron * (1 + D.kR * (Tj - 25)) : 0.5 * (D.V0 * (1 - 0.002 * (Tj - 25)) * I + D.r * (1 + D.kR * (Tj - 25)) * I * I);
    const Ps = (Tj) => isS() ? 0 : Es * (1 + 0.003 * (Tj - 25)) * fs;
    const s = tjSolve((Tj) => Pc(Tj) + Ps(Tj), D.Rjc + Rch + Rha, Ta);
    return { ...s, Pc: Pc(s.Tj), Ps: Ps(s.Tj), Rch, Rha, Rsum: D.Rjc + Rch + Rha, Tc: Ta + s.P * (Rch + Rha), Th: Ta + s.P * Rha, Rreq: (D.Tjm - 25 - Ta - s.P * (D.Rjc + Rch)) / Math.max(s.P, 1e-6) + 25 / Math.max(s.P, 1e-6) };
  }
  /* ---------------- 3D: давхар импульсийн туршилтын ширээ ---------------- */
  const { scope, pan } = rig(X, { sx: -3.4, px: 3.3 });
  const board = pcb(X, 4.6, 2.4); X.add(board, -0.4, 0.04, 1.0); X.tag(board.children[0], "Давхар импульсийн туршилтын хавтан: DC шин (ламинатан), хаалтын драйвер, туршигдах төхөөрөмж");
  const caps = [0, 1, 2].map((i) => { const cg = X.rbox(0.7, 0.55, 0.42, 0.05, "#1d4ed8", { r: 0.5 }); cg.position.set(-2.2 + i * 0.75, 0.3, 0.45); board.add(cg); X.tag(cg, "DC шингийн хальсан конденсатор (C_DC = 3 × 20 мкФ, бага ESL)"); return cg; });
  const bus = X.box(3.2, 0.04, 0.7, "#b87333", { m: 0.8, r: 0.3 }); bus.position.set(-0.6, 0.3, -0.35); board.add(bus); X.tag(bus, "Ламинатан DC шин — тархмал индуктив L_σ-г багасгана");
  const hs = heatsink(X, 1.5, 0.7, 1.2, 11); X.add(hs, 1.2, 0.3, 1.0); X.tag(hs.children[0], "Радиатор (R_th,ha)");
  const hsM = hs.children[0].material; const hsE = hsM.clone(); hs.children.forEach((m) => (m.material = hsE)); hsE.emissive = X.col("#ff3b1f"); hsE.emissiveIntensity = 0;
  const dMos = to247(X, "MOSFET", 1.1); dMos.g.position.set(1.2, 0.95, 1.62); X.g.add(dMos.g); X.tag(dMos.body, "Туршигдах MOSFET (TO-247), дулаан дамжуулах дэвсгэртэй");
  const dIg = module3D(X, "IGBT"); dIg.g.position.set(1.2, 0.95, 1.0); X.g.add(dIg.g); X.tag(dIg.top, "IGBT модуль (хагас гүүр: доод — туршигдах, дээд — чөлөөт диод)");
  const dScr = module3D(X, "SCR", 1.1, 0.7); dScr.g.position.set(1.2, 0.95, 1.0); X.g.add(dScr.g); X.tag(dScr.top, "Тиристорын модуль (асаах импульсийн трансформатортой)");
  const devM = own(X, "#1c1f24", { r: 0.6, e: "#ff4d1f", ei: 0 }); [dMos.body, dIg.top, dScr.top].forEach((m) => (m.material = devM));
  const fan = fan3D(X, 0.9); fan.g.rotation.y = -Math.PI / 2; X.add(fan.g, 2.1, 1.0, 1.0); fan.g.position.y = 1.0; fan.g.rotation.y = -Math.PI / 2;
  const gdrv = pcb(X, 1.0, 0.7, "#7f1d1d"); X.add(gdrv, -0.1, 0.34, 2.1); X.tag(gdrv.children[0], "Хаалтын драйвер (тусгаарласан, +15/−8 В, R_G)");
  const lpG = lamp(X, "#22c55e", 0.06); lpG.g.rotation.x = -Math.PI / 2; lpG.g.position.set(-0.1, 0.7, 2.1); X.g.add(lpG.g);
  const Lc = toroid(X, 0.6, 0.2, "#c8a165", 26); Lc.rotation.x = -Math.PI / 2; X.add(Lc, -2.0, 0.3, 2.3); Lc.position.y = 0.32; X.tag(Lc.children[0], "Ачааллын ороомог L = 250 мкГн (агаарын/нунтаг цөм)");
  const rog = new T.Mesh(new T.TorusGeometry(0.18, 0.035, 8, 24), X.mat("#0f766e", { r: 0.5 })); rog.position.set(0.55, 0.7, 1.55); rog.rotation.y = 0.3; X.g.add(rog); X.tag(rog, "Роговскийн гүйдлийн хэмжүүр (i_C)");
  const hv = psu3D(X, { label: "ӨНДӨР ХҮЧДЭЛ 0–1000 В", tag: "Өндөр хүчдэлийн DC тэжээл (гүйдэл хязгаарлагчтай)", c: "#dbe3ea" }); X.add(hv.g, 6.3, 0.04, 1.3, -0.5);
  probe(X, scope, 0, [-0.1, 0.6, 2.0]); probe(X, scope, 1, [1.0, 1.3, 1.6]); probe(X, scope, 2, [0.55, 0.75, 1.5]);
  X.wire([5.6, 0.3, 1.8], [-1.2, 0.35, 0.6], "#dc2626", { sag: 0.3, r: 0.04 });
  const curP = pulses(X, [[-2.1, 0.75, 0.6], [-1.6, 0.7, 1.8], [-2.0, 0.6, 2.3], [0.9, 0.65, 1.4], [1.2, 0.9, 1.2], [0.6, 0.62, 0.3], [-2.2, 0.62, 0.3]], 22, 0.06);
  X.g.add(curP.mesh);
  const flash = X.sphere(0.35, basic(X, { c: "#fde68a", op: 0.9, add: true }), { seg: 14 }); flash.visible = false; flash.position.set(1.2, 1.3, 1.1); X.g.add(flash);
  const lblD = X.label("", [1.4, 1.75, 2.2]), lblH = X.label("", [2.2, 0.3, 2.6]);

  function drawPanel() {
    pan.draw((c, W, H) => {
      const S = sch(c), D = SWD[dev()], s = isS();
      txt(c, s ? "Тиристорын туршилт: асах, барих, dv/dt" : "Давхар импульсийн туршилт (индуктив ачаалал)", 20, 28, { f: F(25, 800) });
      if (!s) {
        S.V(70, 230, "U_DC"); S.w([[70, 190], [70, 90], [300, 90]]); S.w([[70, 270], [70, 420], [300, 420]]);
        S.D(300, 170, "u", "VD", res ? null : null); S.Lc(390, 170, true, "L"); S.w([[300, 90], [300, 130]]); S.w([[390, 90], [390, 130]]); S.w([[300, 90], [390, 90]]);
        S.w([[300, 210], [300, 250], [390, 250], [390, 210]]); S.dot(300, 250); S.Lc(300, 290, true, "L_σ " + X.p.Ls + (flt === 3 ? "+150" : "") + " нГн"); S.Q(300, 370, D.sym, null, D.sh); S.w([[300, 410], [300, 420]]);
        S.R(215, 384, false, "R_G " + X.p.Rg + " Ом"); S.w([[255, 384], [274, 384]]); S.V(150, 384 + 0, "", false); S.w([[150, 344], [175, 384]]);
        if (SNUB[X.p.snub]) { S.Cp(440, 345, true, "C_s"); S.R(440, 420, true, ""); S.w([[300, 330], [440, 330], [440, 305]]); S.w([[440, 460], [440, 470], [300, 470], [300, 420]]); txt(c, SNUB[X.p.snub].n, 470, 470, { f: F(19, 800), c: "#7c3aed" }); }
        S.arr(420, 170, 420, 250, "#e11d48", "i_L");
        if (res) drawSOA(c, 520, 50, 490, 400, D, [res.off.S.vd.map((v, i) => [v, res.off.S.is[i]]), res.on.S.vd.map((v, i) => [v, res.on.S.is[i]])]);
      } else {
        S.V(70, 230, "U"); S.w([[70, 190], [70, 90], [140, 90]]); S.Lc(180, 90, false, "L_s 20 мкГн"); S.R(300, 90, false, "R_ач"); S.w([[220, 90], [260, 90]]); S.w([[340, 90], [400, 90], [400, 190]]);
        S.D(400, 230, "d", "VS", scr ? scr.on : null, true); S.w([[400, 270], [400, 420], [70, 420], [70, 270]]); S.w([[430, 252], [470, 252]]); txt(c, "I_G", 478, 252, { f: F(20, 800), c: "#ca8a04" });
        if (SNUBT[X.p.snub]) { S.R(330, 200, true, ""); S.Cp(330, 300, true, "C_s"); S.w([[330, 160], [400, 160]]); S.w([[330, 340], [330, 380], [400, 380]]); }
        // тиристорын I–U шинж
        const IG = +X.p.ig / 1000, bo = (ig) => 1000 * Math.max(0.05, 1 - (ig / SWD.scr.IGT) ** 2);
        const pts = (ig) => { const a = []; const Vb = bo(ig); for (let v = 0; v <= Vb; v += Vb / 30) a.push([v, 0.01 + 0.002 * v / 100]); a.push([Vb, 0.12], [1.5, 0.12]); for (let i = 0.12; i < 60; i *= 1.4) a.push([0.9 + 0.008 * i, i]); return a; };
        gplot(c, 520, 50, 490, 400, [{ pts: pts(0), c: "#94a3b8", w: 2.5 }, { pts: pts(Math.min(IG, 0.049)), c: "#2563eb", w: 3 }, { pts: [[-1000, -0.02], [0, 0]], c: "#64748b", w: 2.5 }],
          { xr: [-300, 1100], yr: [-1, 20], xl: "U_AK, В", yl: "I_A, А", fs: 17, lines: [{ y: SWD.scr.IH * 10, n: "I_H (×10)", c: "#16a34a" }, { y: SWD.scr.IL * 10, n: "I_L (×10)", c: "#ea580c" }],
            over: (sx, sy) => txt(c, "U_BO(I_G)", sx(bo(Math.min(IG, 0.049))) - 6, sy(1.2), { f: F(16, 800), c: "#2563eb", a: "right" }) });
      }
      // дулааны хэлхээ
      const th = therm(), y = 520; txt(c, "Дулааны хэлхээ:", 20, y - 34, { f: F(21, 800) });
      const nodes = [["T_j", heat ? Th + (th.P) * (D.Rjc + th.Rch) : th.Tj], ["T_c", heat ? Th + th.P * th.Rch : th.Tc], ["T_h", heat ? Th : th.Th], ["T_a", Ta]];
      const Rs = [["R_th,jc", D.Rjc], ["R_th,ch", th.Rch], ["R_th,ha", th.Rha]];
      nodes.forEach(([n, v], i) => { const x = 60 + i * 300; c.fillStyle = i === 0 && v > D.Tjm ? "#fee2e2" : "#f1f5f9"; rr(c, x - 50, y - 20, 140, 64, 12); c.fill(); txt(c, n, x + 20, y - 2, { f: F(19, 800), a: "center" }); txt(c, nf(v, 0) + " °C", x + 20, y + 26, { f: F(22, 800), c: i === 0 && v > D.Tjm * 0.9 ? "#dc2626" : "#0f172a", a: "center" }); });
      Rs.forEach(([n, v], i) => { const x = 210 + i * 300; S.R(x + 20, y + 12, false, ""); txt(c, `${n} ${nf(v, 2)} K/Вт`, x + 20, y + 56, { f: F(17, 700), c: "#475569", a: "center" }); });
      txt(c, `P = ${nf(th.P, 1)} Вт (дамжуулалт ${nf(th.Pc, 1)} + сэлгэлт ${nf(th.Ps, 1)})`, W - 20, y - 34, { f: F(20, 800), c: "#b45309", a: "right" });
    });
  }
  function drawScope() {
    const D = SWD[dev()], V = +X.p.V, I = +X.p.I;
    if (isS()) { if (!scr) return; const S = scr.S, z = zoom, x0 = z === 1 ? 0 : z === 2 ? 19.5e-6 : 0, xd = z === 1 ? 0.5e-6 : z === 2 ? 1e-6 : 6e-6;
      const sel = (a) => S.t.map((t, i) => [t, a[i]]).filter((p) => p[0] >= x0 && p[0] <= x0 + 10 * xd);
      scope.draw({ x0, xdiv: xd, ch: [{ pts: sel(S.v), div: div125(V / 2.5), off: -3, u: "В" }, { pts: sel(S.i), div: div125(Math.max(I, 0.05) / 2.5), off: -3, u: "А" }, { pts: sel(S.g.map((g) => g * 1000)), div: div125(+X.p.ig / 2), off: 2, u: "мА" }],
        trig: 20e-6, title: ["Бүтэн", "dv/dt", "Асалт"][z], run: false,
        meas: [[`dv/dt max ${nf(scr.dvm / 1e6, 0)} В/мкс`, CHC[0]], [`I_A ${nf(scr.on ? I : 0, 2)} А`, CHC[1]], [`I_GT ${nf(scr.IGT * 1000, 0)} мА`, CHC[2]], [scr.trig === "dvdt" ? "ХУУРАМЧ АСАЛТ (dv/dt)!" : scr.trig ? (scr.on ? "Асаалттай (түгжсэн)" : "Унтарсан (I < I_L)") : "Асаагүй (I_G < I_GT)", scr.trig === "dvdt" ? "#f87171" : "#e2e8f0"]] }); return; }
    if (!res) return; const { off, on, t1 } = res, Gon = D.Vg[0], Goff = D.Vg[1];
    if (zoom === 0) {
      const tg2 = t1 + 5e-6, te = tg2 + 2e-6, I2 = res.I2, ec = 0.06e-6;
      const vg = [[-2e-6, Goff], [0, Goff], [0, Gon], [t1, Gon], [t1, Goff], [tg2, Goff], [tg2, Gon], [te, Gon], [te, Goff], [te + 6e-6, Goff]];
      const vd = [[-2e-6, V], [0, V], [ec, on.von], [t1, on.von + I / 100], [t1 + ec, off.Vpk], [t1 + 2 * ec, V], [tg2, V], [tg2 + ec, on.von], [te, on.von], [te + ec, off.Vpk], [te + 2 * ec, V], [te + 6e-6, V]];
      const ic = [[-2e-6, 0], [0, 0], [t1, I], [t1 + ec, 0], [tg2, 0], [tg2 + ec, on.Ipk], [tg2 + 2 * ec, I], [te, I2], [te + ec, 0], [te + 6e-6, 0]];
      const iL = [[-2e-6, 0], [0, 0], [t1, I], [tg2, I * 0.995], [te, I2], [te + 6e-6, I2 * 0.99]];
      const xd = div125((te + 6e-6) / 10);
      scope.draw({ x0: -2e-6, xdiv: xd, ch: [{ pts: vg, div: div125((Gon - Goff) / 3), off: 1.5, u: "В" }, { pts: vd, div: div125(Math.max(V, off.Vpk) / 4), off: -3.5, u: "В" }, { pts: ic, div: div125(I2 / 3), off: -3.5, u: "А" }, { pts: iL, div: div125(I2 / 3), off: -3.5, u: "А" }],
        trig: 0, title: "Давхар импульс", run: false, meas: [[`t₁ = L·I/U = ${fT(t1)}`, "#e2e8f0"], [`I(t₁) = ${nf(I, 1)} А`, CHC[2]], [`U_pk ${nf(off.Vpk, 0)} В`, CHC[1]], [`I_pk ${nf(on.Ipk, 1)} А`, CHC[2]]] });
    } else {
      const r = zoom === 1 ? off : on, S = r.S, span = Math.max(r.T * 0.95, 60e-9), xd = div125(span / 10), x0 = 0;
      const sel = (a, k = 1) => S.t.map((t, i) => [t, a[i] * k]);
      scope.draw({ x0, xdiv: xd, ch: [{ pts: sel(S.vg), div: div125((Gon - Goff) / 3), off: 1.5, u: "В" }, { pts: sel(S.vd), div: div125(Math.max(V, r.Vpk) / 4), off: -3.5, u: "В" }, { pts: sel(S.is), div: div125(Math.max(I, r.Ipk) / 3), off: -3.5, u: "А" }, { pts: sel(S.p, 1e-3), div: div125(Math.max(1e-3, mx(S.p) * 1e-3) / 3), off: -3.5, u: "кВт" }],
        cur: [r.tA, r.tB], trig: r.tg, title: zoom === 1 ? "Унтралт" : "Асалт", run: false,
        meas: zoom === 1 ? [[`E_off ${fE(off.E)}`, CHC[3]], [`U_pk ${nf(off.Vpk, 0)} В`, CHC[1]], [`t_d(off) ${fT(off.td)} · t_f ${fT(off.tr)}`, CHC[2]], [`dv/dt ${nf(off.dv / 1e9, 1)} кВ/мкс`, CHC[1]]]
          : [[`E_on ${fE(on.E)}`, CHC[3]], [`I_rr ${nf(on.Ipk - I, 1)} А · Q_rr ${nf(on.Qrr * 1e9, 0)} нКл`, CHC[2]], [`t_d(on) ${fT(on.td)} · t_r ${fT(on.tr)}`, CHC[2]], [`di/dt ${nf(on.di / 1e9, 2)} кА/мкс`, CHC[2]]] });
    }
  }
  function show() {
    const d = dev(); dMos.g.visible = d === "mos"; dIg.g.visible = d === "igbt"; dScr.g.visible = d === "scr"; fan.g.visible = hsI === 2;
  }
  function rec(tag) {
    if (isS()) { if (!scr) sim(); X.row([tag || "SCR", nf(+X.p.V, 0), nf(+X.p.I, 2), X.p.ig + " мА", X.p.snub === "0" ? "—" : SNUBT[X.p.snub].rcd ? "RCD" : "RC", "—", "—", nf(scr.dvm / 1e6, 0) + " В/мкс", scr.trig === "dvdt" ? "dv/dt-ээр асав!" : scr.trig ? (scr.on ? "асаалттай" : "унтрав (I<I_L)") : "асаагүй"]); return; }
    if (!res) sim(); const n = () => 1 + 0.015 * R.g(), th = therm();
    X.row([tag || SWD[dev()].sh, nf(+X.p.V, 0), nf(+X.p.I, 1), X.p.Rg + " Ом", nf(+X.p.Ls + (flt === 3 ? 150 : 0), 0) + " нГн", nf(res.on.E * 1e6 * n(), 0), nf(res.off.E * 1e6 * n(), 0), nf(res.off.Vpk * n(), 0) + " В", `T_j ${nf(th.Tj, 0)} °C, P ${nf(th.P, 1)} Вт`]);
    X.plot(0, +X.p.I, res.on.E * 1e6); X.plot(1, +X.p.I, res.off.E * 1e6); X.plot(2, +X.p.I, (res.on.E + res.off.E) * 1e6);
  }
  function verdict() {
    const D = SWD[dev()], th = therm();
    if (isS()) { X.result(`<b>Тиристор</b> (T<sub>j</sub> 25 °C): I<sub>GT</sub> = ${nf(SWD.scr.IGT * 1000, 0)} мА, I<sub>L</sub> = ${nf(SWD.scr.IL * 1000, 0)} мА, I<sub>H</sub> = ${nf(SWD.scr.IH * 1000, 0)} мА, (dv/dt)<sub>cr</sub> = ${SWD.scr.dvdt / 1e6} В/мкс. Одоогийн dv/dt = <b>${nf(scr?.dvm / 1e6, 0)} В/мкс</b>${scr?.trig === "dvdt" ? " — хуурамч асалт! RC снаббер (C_s 0.1 мкФ) хэрэглэ." : " — зөвшөөрөгдөх."} ${ihRes ? `Хэмжсэн I<sub>H</sub> ≈ ${nf(ihRes * 1000, 0)} мА.` : ""} Дамжуулалтын алдагдал ${nf(th.P, 1)} Вт → T<sub>j</sub> = ${nf(th.Tj, 0)} °C (≤ ${D.Tjm} °C).`); return; }
    const { on, off } = res, Es = on.E + off.E, ok = !th.run && th.Tj < D.Tjm, ovs = off.Vpk > D.Vbr;
    X.result(`<b>${D.sh}</b>, ${X.p.V} В / ${X.p.I} А, R<sub>G</sub> = ${X.p.Rg} Ом: E<sub>on</sub> = <b>${fE(on.E)}</b>, E<sub>off</sub> = <b>${fE(off.E)}</b>${D.sym === "igbt" ? " (сүүлний гүйдэл орсон)" : ""}; U<sub>pk</sub> = ${nf(off.Vpk, 0)} В (L<sub>σ</sub>·di/dt ≈ ${nf((+X.p.Ls + (flt === 3 ? 150 : 0)) * 1e-9 * off.di, 0)} В)${ovs ? " — <b>V<sub>max</sub>-аас давсан: нурангийн горим/эвдрэл!</b>" : ""}. f<sub>s</sub> = ${X.p.fs} кГц үед P<sub>sw</sub> = ${nf(th.Ps, 1)} Вт, P<sub>cond</sub> = ${nf(th.Pc, 1)} Вт → T<sub>j</sub> = <b>${th.run ? "дулааны гүйлт!" : nf(th.Tj, 0) + " °C"}</b> (${ok ? "OK" : "хэтэрсэн"}, ${HSK[hsI].n}). T<sub>j</sub> ≤ 125 °C байлгах R<sub>th,ha</sub> ≤ ${nf(Math.max(0, (125 - Ta) / Math.max(th.P, 1e-6) - D.Rjc - th.Rch), 2)} K/Вт.`);
  }
  const I = {
    title: "Хүчний хагас дамжуулагч: MOSFET, IGBT, тиристор — давхар импульсийн туршилт, сэлгэлтийн алдагдал, SOA, дулааны тооцоо",
    goal: "Индуктив ачаалалтай <b>давхар импульсийн туршилт</b>аар MOSFET ба IGBT-ийн асах/унтрах долгионыг хэмжиж <b>t<sub>d</sub>, t<sub>r</sub>, t<sub>f</sub>, dv/dt, di/dt, E<sub>on</sub>, E<sub>off</sub></b>, диодын сэргээлтийн гүйдэл, тархмал индуктивын хэт хүчдэлийг тодорхойлох; R<sub>G</sub>, L<sub>σ</sub>, снабберын нөлөөг судлах; сэлгэлтийн замыг <b>SOA</b> дээр шалгах; дамжуулалт ба сэлгэлтийн алдагдлаас <b>T<sub>j</sub></b>-г дулааны хэлхээгээр тооцож радиатор сонгох; тиристорын I<sub>GT</sub>, I<sub>L</sub>, I<sub>H</sub>, (dv/dt)<sub>cr</sub>-г шалгах.",
    kit: ["Давхар импульсийн туршилтын хавтан (DC шин, C_DC 60 мкФ, ачааллын ороомог 250 мкГн)", "Туршигдах төхөөрөмж: Si SJ MOSFET 650 В/30 А, IGBT модуль 1200 В/40 А, тиристор 1200 В/50 А", "Тусгаарласан хаалтын драйвер (R_G солих)", "Тоон осциллограф 200 МГц, өндөр хүчдэлийн дифференциал зонд, Роговскийн гүйдлийн зонд", "Өндөр хүчдэлийн DC тэжээл 0–1000 В", "Радиатор (3 хэмжээ), сэнс, RC/RCD снаббер"],
    theory: "<p><b>Давхар импульс:</b> 1-р импульсийн урт t<sub>1</sub> = L·I/U<sub>DC</sub>; түүний төгсгөлд <b>унтралт</b> (E<sub>off</sub>), 2-р импульсийн эхэнд ижил гүйдэлд <b>асалт</b> (E<sub>on</sub>, чөлөөт диодын сэргээлттэй). E = ∫u<sub>DS</sub>·i<sub>D</sub> dt (IEC 60747-8/9: 10 % → 2 %).</p>" +
      "<p><b>Хаалтын цэнэг:</b> Миллерийн тавцан U<sub>pl</sub> = U<sub>th</sub> + √(I/K); хүчдэлийн уналт/өсөлтийн хугацаа ≈ Q<sub>gd</sub>·R<sub>G</sub>/(U<sub>dr</sub> − U<sub>pl</sub>); dv/dt ≈ i<sub>G</sub>/C<sub>gd</sub>(u). R<sub>G</sub> ↑ → dv/dt, di/dt ↓, E<sub>sw</sub> ↑. Хэт хүчдэл ΔU = L<sub>σ</sub>·di/dt, хэлбэлзэл f = 1/(2π√(L<sub>σ</sub>·C<sub>oss</sub>)).</p>" +
      "<p><b>Дамжуулалт:</b> MOSFET P = I²<sub>rms</sub>·R<sub>DS(on)</sub>(T) (R(150 °C) ≈ 2·R(25 °C)); IGBT P = U<sub>CE0</sub>·I<sub>av</sub> + r<sub>CE</sub>·I²<sub>rms</sub>; IGBT-ийн унтралтад <b>сүүлний гүйдэл</b> (нүхний рекомбинац, τ ≈ 0.1–0.3 мкс). Сэлгэлт P<sub>sw</sub> = (E<sub>on</sub> + E<sub>off</sub>)·f<sub>s</sub>.</p>" +
      "<p><b>Дулаан:</b> T<sub>j</sub> = T<sub>a</sub> + P·(R<sub>th,jc</sub> + R<sub>th,ch</sub> + R<sub>th,ha</sub>); T<sub>j</sub> ≤ T<sub>j,max</sub> (150/175 °C), зураг төсөлд ≤ 125 °C. <b>SOA</b>: I<sub>max</sub>, U<sub>max</sub>, P = (T<sub>j,max</sub> − T<sub>c</sub>)/Z<sub>th</sub>(t<sub>p</sub>); IGBT RBSOA — 2·I<sub>н</sub> × U<sub>CES</sub>.</p>" +
      "<p><b>Тиристор:</b> асах — I<sub>G</sub> ≥ I<sub>GT</sub>; импульс дуусахад I<sub>A</sub> ≥ I<sub>L</sub> (түгжих) бол асаалттай үлдэнэ; I<sub>A</sub> < I<sub>H</sub> болоход унтарна. Шилжилтийн багтаамжийн гүйдэл C<sub>j</sub>·dv/dt ≥ I<sub>GT</sub> бол <b>хуурамч асалт</b> ((dv/dt)<sub>cr</sub>) → RC снаббер; асахад снабберын цэнэг U/R<sub>s</sub>-ээр хязгаарлагдана.</p>",
    safety: "Өндөр хүчдэл (≤ 1000 В DC)! Туршилтыг хамгаалалтын бүхээгтэй, түгжээтэй хийж, конденсаторын цэнэгийг гоожуулах эсэргүүцлээр бууруулж, вольтметрээр шалгасны дараа хүрнэ. Зондын газардуулга — зөвхөн дифференциал зонд. Радиатор халуун байж болно.",
    steps: ["Төхөөрөмж, U_DC, туршилтын гүйдэл I-г тохируулна (t₁ = L·I/U_DC)", "Давхар импульсийн туршилт хийж осциллограмм авна", "Унтралт ба асалтыг томруулж t_d, t_r, t_f, dv/dt, di/dt, E-г хэмжинэ", "R_G-ийн нөлөөг (E_on, E_off, dv/dt) харьцуулна", "L_σ ба снабберын нөлөөг (хэт хүчдэл, хэлбэлзэл) шалгана", "Гүйдлийн цуврал хэмжиж E(I) муруйг байгуулна", "Дулааны тооцоо: P, T_j-г тооцож радиатор сонгоно", "Тиристор: I_GT, I_L, I_H, dv/dt-г шалгана"],
    params: [
      { k: "dev", n: "Төхөөрөмж", opts: [["mos", "Si SJ MOSFET 650 В / 30 А"], ["igbt", "IGBT 1200 В / 40 А"], ["scr", "Тиристор 1200 В / 50 А"]], v: "igbt" },
      { k: "V", n: "DC шингийн хүчдэл U_DC", u: "В", min: 50, max: 800, step: 10, v: 400 },
      { k: "I", n: "Туршилтын (ачааллын) гүйдэл I", u: "А", min: 0.05, max: 60, step: 0.05, v: 20 },
      { k: "Rg", n: "Хаалтын эсэргүүцэл R_G", u: "Ом", min: 1, max: 47, step: 1, v: 10 },
      { k: "Ls", n: "Тархмал индуктив L_σ", u: "нГн", min: 10, max: 200, step: 5, v: 40 },
      { k: "snub", n: "Снаббер", opts: [["0", "Байхгүй"], ["rc", "RC"], ["rcd", "RCD"]], v: "0" },
      { k: "fs", n: "Ажлын сэлгэлтийн давтамж f_s", u: "кГц", min: 1, max: 100, step: 1, v: 16 },
      { k: "ig", n: "Тиристорын хаалтын гүйдэл I_G", u: "мА", min: 5, max: 200, step: 5, v: 100 },
    ],
    actions: [{ k: "dpt", n: "Давхар импульс / асаах импульс", icon: "play", pri: true }, { k: "zoom", n: "Харагдац: бүтэн → унтралт → асалт", icon: "search" }, { k: "rec", n: "Хэмжилт бүртгэх", icon: "rec" }, { k: "sweep", n: "Гүйдлийн цуврал E(I)", icon: "timer" },
      { k: "heat", n: "Ачаалалтай ажиллуулах (дулаан)", icon: "bolt" }, { k: "hs", n: "Радиатор солих", icon: "reset" }, { k: "ih", n: "Барих гүйдэл I_H хэмжих", icon: "minus" }, { k: "flt", n: "Гэмтэл оруулах", icon: "zap" }],
    chart: { x: "I, А", y: "E, мкЖ", type: "both", series: [{ n: "E_on", c: "#16a34a" }, { n: "E_off", c: "#dc2626" }, { n: "E_on+E_off", c: "#2563eb" }] },
    cols: ["Төхөөрөмж", "U, В", "I, А", "R_G / I_G", "L_σ / снаб.", "E_on, мкЖ", "E_off, мкЖ", "U_pk / dv/dt", "Дулаан / үр дүн"],
    view: { pos: [0.4, 6.6, 12.4], target: [0.2, 1.6, -0.6] },
    reset() { zoom = 0; heat = false; failed = false; Th = Ta; flashT = -1; ihRes = null; run = false; X.act("heat", { on: false }); X.result(null); pend = true; dirty = true; show(); },
    onParam(k) { if (k === "dev") { zoom = 0; X.plotClear(); } if (k === "Rg") X.step(3); if (k === "Ls" || k === "snub") X.step(4); if (k !== "fs") { pend = true; pendT = 0; } dirty = true; show(); },
    onAction(k) {
      if (failed && k !== "flt" && k !== "hs") { X.note("Төхөөрөмж эвдэрсэн байна — «Шинэчлэх»-ээр сольж, шалтгааныг (T_j, U_pk) арилга.", true); return; }
      if (k === "dpt") { sim(); run = true; runT = 0; X.step(0); X.step(1); if (!isS() && res.off.Vpk > SWD[dev()].Vbr) X.note(`U_pk = ${nf(res.off.Vpk, 0)} В > V_max ${SWD[dev()].Vbr} В — нурангийн горим (E_AV ${fE(res.off.Eav)})! L_σ-г багасгах, R_G-г ихэсгэх эсвэл снаббер хэрэглэх.`, true);
        if (isS()) { X.step(7); X.note(scr.trig === "dvdt" ? `Хаалтын импульсгүйгээр асав: dv/dt = ${nf(scr.dvm / 1e6, 0)} В/мкс > (dv/dt)_cr — хуурамч асалт.` : scr.trig ? (scr.on ? `Асав, импульс дууссаны дараа I_A ${nf(+X.p.I, 2)} А ≥ I_L — түгжигдсэн.` : `Асав, гэвч I_A ${nf(+X.p.I, 2)} А < I_L ${nf(scr.IL * 1000, 0)} мА — импульс дуусахад унтарлаа.`) : `I_G ${X.p.ig} мА < I_GT ${nf(scr.IGT * 1000, 0)} мА — асаагүй.`); }
        rec(); verdict(); }
      else if (k === "zoom") { if (!res && !scr) sim(); zoom = (zoom + 1) % 3; if (zoom) X.step(2); dirty = true; }
      else if (k === "rec") { rec(); verdict(); }
      else if (k === "sweep") { if (isS()) { X.note("Цуврал нь MOSFET/IGBT-д зориулагдсан."); return; } const I0 = +X.p.I; X.plotClear(); [5, 10, 20, 30, 40, 50, 60].forEach((i) => { X.setParam("I", i); sim(); rec(`I ${i} А`); }); X.setParam("I", I0); sim(); X.step(5); verdict(); }
      else if (k === "heat") { heat = !heat; X.act("heat", { on: heat }); if (heat) { if (!res && !scr) sim(); X.step(6); X.note(`Ачаалал: I = ${X.p.I} А, D = 0.5, f_s = ${X.p.fs} кГц. Радиаторын температур хурдасгасан хугацаагаар өснө.`); } }
      else if (k === "hs") { hsI = (hsI + 1) % HSK.length; X.note(`${HSK[hsI].n}: R_th,ha = ${HSK[hsI].R} K/Вт`); show(); verdict(); }
      else if (k === "ih") { if (!isS()) { X.note("I_H — тиристорын үзүүлэлт. «Төхөөрөмж»-өөс тиристорыг сонго."); return; } const ih = SWD.scr.IH * (1 + 0.03 * R.g()); ihRes = ih; X.row(["I_H хэмжилт", nf(+X.p.V, 0), "1 → 0 (налуу)", "—", "—", "—", "—", "—", `унтарсан I_A = ${nf(ih * 1000, 0)} мА`]); X.note(`Анодын гүйдлийг аажмаар бууруулахад ${nf(ih * 1000, 0)} мА-д унтарлаа (I_H).`); X.step(7); verdict(); }
      else if (k === "flt") { if (failed) { failed = false; Th = Ta; X.note("Шинэ төхөөрөмж суурилуулав."); } else { flt = (flt + 1) % 4; X.note(["Гэмтэлгүй хэвийн төлөв.", "Гэмтэл: дулаан дамжуулах зуурмаг хатсан — R_th,ch ×4.", "Гэмтэл: удаан чөлөөт диод (Q_rr ×5) — асалтын алдагдал өснө.", "Гэмтэл: урт холболтын утас — L_σ +150 нГн."][flt], flt > 0); } pend = true; }
      dirty = true;
    },
    tick(dt) {
      if (pend) { pendT += dt; if (pendT > 0.15 || (!res && !scr)) sim(); }
      const D = SWD[dev()], th = therm();
      if (heat && !failed) { const P = th.P, Rha = HSK[hsI].R, Ch = 60; Th += (P - (Th - Ta) / Rha) / Ch * dt * 25; const Tj = Th + P * (D.Rjc + th.Rch);
        if (Tj > D.Tjm + 10 || th.run) { failed = true; heat = false; X.act("heat", { on: false }); flashT = 0; X.note(`T_j = ${nf(Tj, 0)} °C > ${D.Tjm} °C — төхөөрөмж эвдэрлээ (дулааны)! Радиатор, f_s, I-г шалга.`, true); X.row([D.sh + " ЭВДЭРСЭН", nf(+X.p.V, 0), nf(+X.p.I, 1), "—", "—", "—", "—", "—", `T_j ${nf(Tj, 0)} °C`]); } }
      else if (!heat) Th += (Ta - Th) * Math.min(1, dt * 0.5);
      const Tj = Th + (heat ? th.P * (D.Rjc + th.Rch) : 0);
      hsE.emissiveIntensity = clamp((Th - 60) / 80, 0, 1) * 0.8; devM.emissiveIntensity = failed ? 0.2 : clamp((Tj - 90) / 80, 0, 1) * 1.2;
      if (hsI === 2) fan.rotor.rotation.z -= dt * 25;
      if (flashT >= 0) { flashT += dt; flash.visible = flashT < 0.6 && Math.sin(flashT * 50) > -0.3; flash.scale.setScalar(1 + flashT * 2); if (flashT > 0.6) { flashT = -1; flash.visible = false; } }
      if (run) { runT += dt; if (runT > 1.2) run = false; } lpG.set(run || heat); curP.set(run || heat, 0.6); curP.tick(dt);
      if (gT(dt) || dirty) { dirty = false; drawScope(); drawPanel();
        setL(lblD, failed ? "ЭВДЭРСЭН" : `${D.sh} · T_j ${nf(Tj, 0)} °C`); setL(lblH, `${HSK[hsI].n} · R_th,ha ${HSK[hsI].R} K/Вт${flt ? " · гэмтэл #" + flt : ""}`);
        hv.set(`${nf(+X.p.V, 0)} V`, `${nf(heat ? +X.p.I * 0.5 * +X.p.V / Math.max(1, +X.p.V) * 0.02 : 0.01, 2)} A`); }
    },
    read() {
      const D = SWD[dev()], th = therm();
      if (isS()) return [["Төхөөрөмж", D.n], ["U / I_ачаалал", `${X.p.V} В / ${X.p.I} А (R = ${nf(scr?.Rl, 1)} Ом)`], ["I_G / I_GT", `${X.p.ig} / ${nf((scr?.IGT || D.IGT) * 1000, 0)} мА`], ["I_L / I_H (25 °C)", `${nf(D.IL * 1000, 0)} / ${nf(D.IH * 1000, 0)} мА`],
        ["dv/dt max / (dv/dt)_cr", `${nf((scr?.dvm || 0) / 1e6, 0)} / ${D.dvdt / 1e6} В/мкс`], ["Асалтын шалтгаан", scr?.trig === "dvdt" ? "dv/dt (хуурамч)" : scr?.trig === "gate" ? "хаалтын импульс" : "—"], ["Төлөв", failed ? "эвдэрсэн" : scr?.on ? "асаалттай" : "унтраалттай"], ["Анодын оргил гүйдэл", nf(scr?.ipk, 1), "А"], ["Алдагдал / T_j", `${nf(th.P, 1)} Вт / ${nf(th.Tj, 0)} °C`], ["Радиатор", HSK[hsI].n]];
      if (!res) return [["Төхөөрөмж", D.n]];
      const { on, off } = res;
      return [["Төхөөрөмж", D.n], ["t₁ (1-р импульс)", fT(res.t1)], ["U_on (дамжуулах)", nf(off.von, 2), "В"], ["t_d(on) / t_r", `${fT(on.td)} / ${fT(on.tr)}`], ["t_d(off) / t_f", `${fT(off.td)} / ${fT(off.tr)}`],
        ["E_on / E_off", `${fE(on.E)} / ${fE(off.E)}`], ["U_pk (хэт хүчдэл)", nf(off.Vpk, 0), "В"], ["I_rr / Q_rr", `${nf(on.Ipk - +X.p.I, 1)} А / ${nf(on.Qrr * 1e9, 0)} нКл`], ["dv/dt (унтр.) / di/dt (асах)", `${nf(off.dv / 1e9, 1)} кВ/мкс / ${nf(on.di / 1e9, 2)} кА/мкс`],
        ["P_cond / P_sw", `${nf(th.Pc, 1)} / ${nf(th.Ps, 1)} Вт`], ["T_j (тогтворжсон)", th.run ? "дулааны гүйлт!" : nf(th.Tj, 0), th.run ? "" : "°C"], ["Радиаторын T_h (одоо)", nf(Th, 0), "°C"], ["Радиатор", `${HSK[hsI].n} (${HSK[hsI].R} K/Вт)`]];
    },
    busy: () => heat,
    snap: () => ({ zoom, heat, hsI, flt, failed, Th }),
    load(s) { if (!s) return; zoom = s.zoom | 0; heat = !!s.heat; hsI = clamp(s.hsI | 0, 0, 2); flt = clamp(s.flt | 0, 0, 3); failed = !!s.failed; Th = fin(s.Th, Ta); X.act("heat", { on: heat }); pend = true; dirty = true; show(); },
  };
  shadow(board); shadow(hs); show();
  return I;
};

/* ============================ bjt — биполяр транзистор: шинж, ажлын цэг, өсгөгч, түлхүүр, стабилитрон ============================ */
// Эберс–Моллын (тээвэрлэлтийн) загвар, NPN BC547B маягийн: I_S 2·10⁻¹⁴ А, β_F 290, β_R 8, U_A 80 В; I_S(T) ∝ T³·e^(−E_g/kT)
const BJ = { Is: 2e-14, bF: 290, bR: 8, VA: 80, Eg: 1.11, BV: 45, Pmax: 0.5, Rth: 250 };
const VTt = (T) => 8.617e-5 * (T + 273.15);
function bjtI(vbe, vce, T = 25, bF = BJ.bF) {
  const Tk = T + 273.15, VT = VTt(T), Is = BJ.Is * (Tk / 298.15) ** 3 * Math.exp(BJ.Eg / 8.617e-5 * (1 / 298.15 - 1 / Tk)), b = bF * (Tk / 298.15) ** 1.5;
  const ef = Math.exp(Math.min(vbe / VT, 60)) - 1, er = Math.exp(Math.min((vbe - vce) / VT, 60)) - 1;
  return { ic: Is * (ef - er) * (1 + Math.max(vce, 0) / BJ.VA) - Is / BJ.bR * er, ib: Is / b * ef + Is / BJ.bR * er };
}
const bis = (f, a, b, n = 48) => { let fa = f(a); for (let k = 0; k < n; k++) { const m = (a + b) / 2, fm = f(m); if ((fm > 0) === (fa > 0)) { a = m; fa = fm; } else b = m; } return (a + b) / 2; };
const vbeIB = (ib, vce, T, bF) => bis((v) => bjtI(v, vce, T, bF).ib - ib, 0, 1.1);
// хуваагчийн хэвийлэлттэй НЭ өсгөгчийн ажлын цэг (U_cc 12 В, R₂ 10 к, R_E 1 к)
function bjtQ(o) {
  const Vcc = 12, R2 = o.r2open ? 1e9 : 10e3, R1 = o.R1, Rc = o.Rc, Re = 1e3, Vth = Vcc * R2 / (R1 + R2), Rth = R1 * R2 / (R1 + R2);
  let q = null;
  const solve = (vbe) => { const vce = bis((v) => { const r = bjtI(vbe, v, o.T, o.bF); return v - (Vcc - r.ic * Rc - (r.ic + r.ib) * Re); }, -0.5, Vcc + 0.5, 40); const r = bjtI(vbe, vce, o.T, o.bF); q = { vbe, vce, ic: r.ic, ib: r.ib, ve: (r.ic + r.ib) * Re }; return q; };
  bis((vbe) => { const s = solve(vbe); return (Vth - (vbe + s.ve)) / Rth - s.ib; }, 0.2, 0.95, 36);
  return Object.assign(q, { Vth, Rth, vc: Vcc - q.ic * Rc, Vcc, Rc, Re });
}
// өсгөгчийн хугацааны хариу: u_BE = U_BEQ + u_in(t), u_E = const (C_E шунттай) эсвэл R_E-ээр сөрөг холбоо
function bjtAmp(o) {
  const q = bjtQ(o), RL = 10e3, N = 256, vin = [], vout = [], ic = [], vce = [];
  for (let k = 0; k < N; k++) {
    const u = o.A * Math.sin(TAU * k / N);
    let vbe = q.vbe + u, ve = q.ve;
    if (o.ceOpen) { vbe = bis((vb) => { const vc0 = q.vc; const r = bjtI(vb, vc0 - (q.vbe + u + q.ve - vb), o.T, o.bF); return (q.vbe + u + q.ve - vb) - (r.ic + r.ib) * q.Re; }, 0.2, 1.0, 30); ve = q.vbe + u + q.ve - vbe; }
    const vc = bis((x) => { const r = bjtI(vbe, x - ve, o.T, o.bF); return (q.Vcc - x) / q.Rc - (x - q.vc) / RL - r.ic; }, ve - 0.5, q.Vcc + 0.5, 36);
    const r = bjtI(vbe, vc - ve, o.T, o.bF); vin.push(u); vout.push(vc - q.vc); ic.push(r.ic); vce.push(vc - ve);
  }
  const s = spec(vout, 1, 20), Rac = q.Rc * RL / (q.Rc + RL), gm = q.ic / VTt(o.T);
  return { q, vin, vout, ic, vce, s, thd: thd(s.a, 20), Av: s.a[1] / Math.max(o.A, 1e-9), Avt: o.ceOpen ? Rac / (q.Re + 1 / gm) : gm * Rac, gm, rbe: (q.ic / Math.max(q.ib, 1e-12)) / gm, beta: q.ic / Math.max(q.ib, 1e-12), Rac };
}
// түлхүүр: логик 5 В → R_B → транзистор → реле (400 Ом, 0.3 Гн) ∥ чөлөөт диод; i_L — төлөв, u_CE — алгебр (хоёр хуваалт)
function bjtRelay(o) {
  const Vcc = 12, Rc = 400, Lc = 0.3, h = 10e-6, tE = 0.05, ton = 0.005, toff = 0.025, Is = 1e-12, nVT = 0.05, bF = o.bF * ((o.T + 273.15) / 298.15) ** 1.5;
  const ibOn = Math.max(0, (5 - 0.72 - 0.0025 * (o.T - 25) * -1) / o.RB);
  let i = 0, t = 0, kk = 0, Eav = 0, Eev = 0, nAv = 0, Pt = 0, pulled = false, tPull = null, tRel = null; const S = { t: [], vin: [], vce: [], il: [], k: [] };
  while (t < tE) {
    const vin = t >= ton && t < toff ? 5 : 0, ib = vin ? ibOn : 0, imax = bF * ib;
    const ict = (v) => o.short ? v / 0.5 : imax * (1 + v / BJ.VA) * (1 - Math.exp(-Math.max(v, 0) / 0.035)) + 1e-9 * v;
    const iD = (v) => o.fd ? Is * (Math.exp(Math.min((v - Vcc) / nVT, 60)) - 1) : 0, iav = (v) => v > BJ.BV ? (v - BJ.BV) / 20 : 0;
    const vce = bis((v) => ict(v) + Math.max(0, iD(v)) + iav(v) - i, 0, 120, 30);
    i += h * (Vcc - Rc * i - vce) / Lc; if (i < 0) i = 0; t += h;
    const pa = iav(vce) * vce * h; Eav += pa; if (pa > 0) Eev += pa; else if (Eev > 0) { if (Eev > 20e-6) nAv++; Eev = 0; }
    Pt += vce * ict(vce) * h;
    if (!pulled && i > 0.021) { pulled = true; if (tPull == null) tPull = t - ton; } if (pulled && i < 0.009) { pulled = false; if (tRel == null && t > toff) tRel = t - toff; }
    if (++kk % 10 === 0) { S.t.push(t); S.vin.push(vin); S.vce.push(vce); S.il.push(i); S.k.push(pulled ? 1 : 0); }
  }
  const ion = Vcc / Rc;
  return { S, Eav, nAv, P: Pt / tE, ib: ibOn, sat: ibOn * bF > ion * 1.2, odf: ibOn * bF / ion, vpk: mx(S.vce), tPull, tRel, ion };
}
// стабилитроны тогтворжуулагч: U_in (100 Гц 1 В долгионтой) – R_s 100 Ом – VD (5.1 В, r_z 6 Ом) ∥ R_L
const zI = (v, T) => { const Vz = 5.1 + 0.0002 * (T - 25); return 0.04 * Math.log1p(Math.exp((v - Vz + 0.03) / 0.04)) / 6 + 1e-9 * v; };
function zener(o) {
  const Rs = 100, N = 200, vo = [], vi = [], iz = []; let Pz = 0;
  for (let k = 0; k < N; k++) { const u = o.Us + 0.5 * Math.sin(TAU * k / N); const v = bis((x) => (u - x) / Rs - x / o.RL - zI(x, o.T), 0, u + 0.1, 40); vi.push(u); vo.push(v); iz.push(zI(v, o.T)); Pz += v * zI(v, o.T) / N; }
  const vDC = (u, RL) => bis((x) => (u - x) / Rs - x / RL - zI(x, o.T), 0, u + 0.1, 40);
  const Sline = 1 / Math.max(1e-6, (vDC(o.Us + 0.5, o.RL) - vDC(o.Us - 0.5, o.RL))), dLoad = vDC(o.Us, 1e6) - vDC(o.Us, o.RL);
  return { vo, vi, iz, Pz, Vo: avg(vo), rip: mx(vo) - mn(vo), Iz: avg(iz), IL: avg(vo) / o.RL, Sline, dLoad, vDC };
}

ME.bjt = (X) => {
  const R = rng(547), gT = gate(6);
  let cv = "out", data = [], dirty = true, A = null, Rl = null, Z = null, flt = 0, dead = false, run = false, runT = 0, lastE = 0;
  const cfg = () => X.p.cfg, bF = () => (flt === 3 ? 80 : BJ.bF);
  const ampO = () => ({ R1: +X.p.r1 * 1e3, Rc: +X.p.rc * 1e3, T: +X.p.T, A: +X.p.vin / 1000, bF: bF(), r2open: flt === 1, ceOpen: flt === 2 });
  function calc() { if (cfg() === "amp") A = bjtAmp(ampO()); else if (cfg() === "sw") Rl = bjtRelay({ RB: +X.p.rb * 1e3, fd: !!X.p.fd, T: +X.p.T, bF: bF(), short: dead }); else if (cfg() === "zen") Z = zener({ Us: +X.p.us, RL: +X.p.rl, T: +X.p.T }); dirty = true; }
  const op = () => { const T = +X.p.T, ib = +X.p.ib * 1e-6, uce = +X.p.uce, vbe = vbeIB(ib, uce, T, bF()), r = bjtI(vbe, uce, T, bF()); return { ib, uce, vbe, ic: r.ic, h21: r.ic / Math.max(ib, 1e-12) }; };
  const fam = (T, vmax = 20) => [10, 20, 30, 40, 50, 60].map((ua) => { const ib = ua * 1e-6, pts = []; for (let v = 0; v <= vmax + 1e-9; v += v < 0.6 ? 0.03 : 0.4) { const vb = vbeIB(ib, v, T, bF()); pts.push([v, bjtI(vb, v, T, bF()).ic * 1e3]); } return pts; });
  /* ---------------- 3D: макет самбар, хэмжих багаж ---------------- */
  const { scope, pan } = rig(X, { sx: -3.4, px: 3.3 });
  const [bcv, bc] = canvas(512, 256); bc.fillStyle = "#f4f4f0"; bc.fillRect(0, 0, 512, 256); bc.fillStyle = "#9ca3af";
  for (let x = 12; x < 512; x += 12) for (let y = 14; y < 256; y += 12) if (y < 34 || y > 222 || (y > 46 && y < 122) || (y > 136 && y < 212)) bc.fillRect(x - 2, y - 2, 4, 4);
  bc.fillStyle = "#dc2626"; bc.fillRect(8, 8, 496, 2); bc.fillStyle = "#2563eb"; bc.fillRect(8, 246, 496, 2);
  const bb = new T.Mesh(new T.BoxGeometry(4.8, 0.2, 2.4), [X.mat("#e5e7eb"), X.mat("#e5e7eb"), new T.MeshStandardMaterial({ map: ctex(bcv), roughness: 0.7 }), X.mat("#e5e7eb"), X.mat("#e5e7eb"), X.mat("#e5e7eb")]);
  bb.position.set(-0.4, 0.14, 1.1); X.g.add(bb); X.tag(bb, "Макет самбар (breadboard)");
  const tr = new T.Group(); tr.position.set(-0.5, 0.24, 1.0); X.g.add(tr);
  const trM = own(X, "#1f2328", { r: 0.5, e: "#ff4d1f", ei: 0 });
  const trB = new T.Mesh(new T.CylinderGeometry(0.32, 0.32, 0.75, 24, 1, false, Math.PI / 2, Math.PI), trM); trB.position.y = 0.75; tr.add(trB);
  const trF = X.box(0.64, 0.75, 0.02, trM); trF.position.set(0, 0.375, 0); tr.add(trF);
  [-0.2, 0, 0.2].forEach((x) => { const l = X.box(0.04, 0.4, 0.04, "#d4d4d8", { m: 0.8 }); l.position.set(x, 0, 0.05); tr.add(l); });
  const trT = X.text("BC547", { w: 0.55, size: 44, color: "#e5e7eb" }); trT.position.set(0, 0.5, 0.015); tr.add(trT); X.tag(trB, "NPN транзистор BC547B (h21э 200–450, U_CEO 45 В, P 0.5 Вт)");
  const resM = X.mat("#d6c49a", { r: 0.6 });
  const res = [[-1.9, 1.6, "R₁"], [-1.9, 0.6, "R₂"], [0.6, 1.6, "R_C"], [0.6, 0.6, "R_E / R_B"]].map(([x, z, n]) => { const g = new T.Group(); const b = X.cyl(0.1, 0.1, 0.7, resM, { seg: 14 }); b.rotation.z = Math.PI / 2; b.position.set(0.35, 0.12, 0); g.add(b);
    ["#a16207", "#111827", "#dc2626", "#ca8a04"].forEach((cc, i) => { const s = X.cyl(0.104, 0.104, 0.05, cc, { seg: 14 }); s.rotation.z = Math.PI / 2; s.position.set(0.12 + i * 0.12, 0.12, 0); g.add(s); }); g.position.set(x, 0.24, z); X.g.add(g); X.tag(b, "Резистор " + n); return g; });
  const ce = ecap(X, 0.16, 0.45, "#1e3a8a", "100µ"); ce.position.set(1.4, 0.24, 0.6); X.g.add(ce); X.tag(ce.children[0], "C_E — эмиттерийн шунт конденсатор 100 мкФ");
  const relay = new T.Group(); relay.position.set(1.4, 0.24, 1.5); X.g.add(relay);
  const rB = X.box(0.7, 0.55, 0.5, own(X, "#93c5fd", { op: 0.55, r: 0.2 })); relay.add(rB); X.tag(rB, "Реле 12 В (ороомог 400 Ом, 0.3 Гн; татах 21 мА, тавих 9 мА)");
  const coil = X.cyl(0.12, 0.12, 0.3, "#b45309", { seg: 14 }); coil.position.set(-0.15, 0.06, 0); relay.add(coil);
  const arm = new T.Group(); arm.position.set(-0.05, 0.42, 0); relay.add(arm); const ab = X.box(0.32, 0.03, 0.12, "#64748b", { m: 0.7 }); ab.position.x = 0.16; arm.add(ab);
  const bulb = X.sphere(0.24, own(X, "#fef9c3", { op: 0.85, e: "#fde047", ei: 0 })); bulb.position.set(2.3, 0.75, 1.5); X.g.add(bulb); X.tag(bulb, "Ачааллын чийдэн (реленийн контактаар)");
  const sock = X.cyl(0.12, 0.14, 0.5, "#374151"); sock.position.set(2.3, 0.04, 1.5); X.g.add(sock);
  const zd = X.cyl(0.08, 0.08, 0.38, own(X, "#fb923c", { op: 0.85 }), { seg: 12 }); zd.rotation.z = Math.PI / 2; zd.position.set(-1.0, 0.36, 0.25); X.g.add(zd); X.tag(zd, "Стабилитрон BZX55C5V1 (U_Z 5.1 В, P_max 0.5 Вт)");
  const fg = X.device({ w: 2.4, h: 1.2, d: 1.8, color: "#e2e8f0", screen: { w: 1.4, h: 0.5, bg: "#04120a", fg: "#4ade80", px: 256 }, knobs: [[0.85, 0.35], [0.4, 0.3]], label: "ФУНКЦ ҮҮСГҮҮР" }); X.add(fg.g, 4.7, 0.04, 1.6, -0.35); X.tag(fg.g.children[0], "Функц үүсгүүр (синус 1 кГц, тэгш өнцөгт 5 В логик)");
  const ps = psu3D(X); X.add(ps.g, 6.5, 0.04, -1.2, -0.55);
  const m1 = dmm(X, "V"); m1.g.position.set(-5.4, 0.45, 2.3); m1.g.rotation.x = -0.9; X.g.add(m1.g);
  const m2 = dmm(X, "A"); m2.g.position.set(-4.4, 0.45, 2.4); m2.g.rotation.x = -0.9; X.g.add(m2.g);
  probe(X, scope, 0, [-1.5, 0.4, 1.2]); probe(X, scope, 1, [0.3, 0.4, 1.4]); probe(X, scope, 2, [1.1, 0.45, 1.3]);
  const flash = X.sphere(0.3, basic(X, { c: "#fde68a", op: 0.9, add: true }), { seg: 12 }); flash.visible = false; flash.position.set(-0.5, 1.2, 1.0); X.g.add(flash); let flashT = -1;
  const lbl = X.label("", [-0.5, 1.5, 1.7]);
  function show() { const c = cfg(); relay.visible = bulb.visible = sock.visible = c === "sw"; zd.visible = c === "zen"; ce.visible = c === "amp"; tr.visible = c !== "zen"; res[0].visible = res[1].visible = c === "amp"; }
  function drawPanel() {
    pan.draw((c, W, H) => {
      const S = sch(c), k = cfg(), o = op();
      if (k === "char") { txt(c, "Шинж хэмжих схем (нийтлэг эмиттер)", 20, 28, { f: F(25, 800) });
        S.V(90, 280, "U_BB"); S.w([[90, 240], [90, 160], [150, 160]]); S.R(190, 160, false, "R_Б 100 к"); S.w([[230, 160], [300, 160], [300, 300], [348, 300]]); S.Q(374, 300, "npn", o.ic > 1e-6, "VT");
        S.w([[374, 260], [374, 120], [560, 120], [560, 240]]); S.V(560, 280, "U_KK"); S.w([[90, 320], [90, 420], [560, 420], [560, 320]]); S.w([[374, 340], [374, 420]]);
        txt(c, `I_B = ${nf(o.ib * 1e6, 1)} мкА`, 140, 210, { f: F(22, 800), c: "#2563eb" }); txt(c, `U_BE = ${nf(o.vbe, 3)} В`, 140, 240, { f: F(22, 800), c: "#2563eb" });
        txt(c, `I_C = ${nf(o.ic * 1e3, 2)} мА`, 400, 180, { f: F(22, 800), c: "#dc2626" }); txt(c, `U_CE = ${nf(o.uce, 2)} В`, 400, 210, { f: F(22, 800), c: "#dc2626" }); txt(c, `h21э = ${nf(o.h21, 0)}`, 620, 300, { f: F(30, 800), c: "#7c3aed" });
        txt(c, "Курв трейсер: U_CE-г 0…20 В гүйлгэж, I_B-г шатлана", 20, H - 30, { f: F(20, 700), c: "#475569" }); }
      else if (k === "amp") { const q = A.q; txt(c, "Нийтлэг эмиттер өсгөгч (хуваагчийн хэвийлэлт)", 20, 28, { f: F(25, 800) });
        S.w([[80, 80], [620, 80]]); txt(c, "+12 В", 640, 80, { f: F(22, 800) }); S.R(200, 150, true, `R₁ ${X.p.r1} к`); S.w([[200, 80], [200, 110]]); S.R(200, 330, true, flt === 1 ? "R₂ тасарсан!" : "R₂ 10 к", flt === 1 ? "#dc2626" : undefined); S.w([[200, 190], [200, 290]]);
        S.R(400, 150, true, `R_C ${X.p.rc} к`); S.w([[400, 80], [400, 110]]); S.Q(400, 240, "npn", q.ic > 1e-6, "VT"); S.w([[200, 240], [374, 240]]); S.w([[400, 190], [400, 200]]);
        S.R(400, 330, true, "R_E 1 к"); S.w([[400, 280], [400, 290]]); S.Cp(500, 330, true, flt === 2 ? "C_E тасарсан" : "C_E", true); S.w([[400, 285], [500, 285], [500, 290]]); S.w([[80, 420], [620, 420]]); S.w([[200, 370], [200, 420]]); S.w([[400, 370], [400, 420]]); S.w([[500, 370], [500, 420]]);
        S.Cp(110, 240, false, "C_in"); S.w([[150, 240], [200, 240]]); S.V(30, 320, "", true); S.w([[30, 280], [30, 240], [70, 240]]); S.w([[30, 360], [30, 420], [80, 420]]); S.Cp(520, 175, false, "C_out"); S.w([[400, 175], [480, 175]]); S.R(600, 300, true, "R_L 10 к"); S.w([[560, 175], [600, 175], [600, 260]]); S.w([[600, 340], [600, 420]]);
        txt(c, `Q: I_C ${nf(q.ic * 1e3, 2)} мА · U_CE ${nf(q.vce, 2)} В · U_B ${nf(q.vbe + q.ve, 2)} В`, 20, 470, { f: F(22, 800), c: "#2563eb" });
        txt(c, `K_u = ${nf(A.Av, 1)} (онол ${nf(A.Avt, 1)}) · THD ${nf(A.thd, 1)} %`, 20, 505, { f: F(22, 800), c: A.thd > 5 ? "#dc2626" : "#16a34a" });
        txt(c, `g_m ${nf(A.gm * 1e3, 1)} мСм · h11э ${nf(A.rbe / 1e3, 2)} кОм · β ${nf(A.beta, 0)}`, 20, 540, { f: F(20, 700), c: "#475569" }); }
      else if (k === "sw") { txt(c, "Түлхүүр горим: логик (5 В) → транзистор → реле", 20, 28, { f: F(25, 800) });
        S.w([[300, 80], [560, 80]]); txt(c, "+12 В", 580, 80, { f: F(22, 800) }); S.Lc(400, 150, true, "K (реле)"); S.w([[400, 80], [400, 110]]); S.w([[400, 190], [400, 230]]);
        if (X.p.fd) { S.D(500, 150, "u", "VD", null); S.w([[400, 100], [500, 100], [500, 110]]); S.w([[400, 205], [500, 205], [500, 190]]); } else txt(c, "чөлөөт диодгүй!", 470, 150, { f: F(20, 800), c: "#dc2626" });
        S.Q(400, 270, "npn", Rl && Rl.sat, "VT"); S.R(250, 270, false, `R_B ${X.p.rb} к`); S.w([[290, 270], [374, 270]]); S.V(130, 330, "5 В ⎍", false); S.w([[130, 290], [130, 270], [210, 270]]); S.w([[130, 370], [130, 420], [400, 420], [400, 310]]);
        if (Rl) { txt(c, `I_B = ${nf(Rl.ib * 1e3, 2)} мА · β·I_B / I_C = ${nf(Rl.odf, 1)} (${Rl.sat ? "ханалт ✓" : "идэвхтэй муж!"})`, 20, 480, { f: F(21, 800), c: Rl.sat ? "#16a34a" : "#dc2626" });
          txt(c, `U_CE,max = ${nf(Rl.vpk, 1)} В${Rl.vpk > BJ.BV - 1 ? " — U_CEO нуранги!" : ""} · реле таслах ${Rl.tRel != null ? nf(Rl.tRel * 1e3, 1) + " мс" : "—"}`, 20, 515, { f: F(21, 800), c: Rl.vpk > BJ.BV - 1 ? "#dc2626" : "#0f172a" });
          txt(c, dead ? "ТРАНЗИСТОР ЭВДЭРСЭН (К–Э богино)" : `Алдагдал P_T ≈ ${nf(Rl.P * 1e3, 1)} мВт`, 20, 550, { f: F(21, 800), c: dead ? "#dc2626" : "#475569" }); } }
      else { txt(c, "Стабилитроны хүчдэл тогтворжуулагч", 20, 28, { f: F(25, 800) });
        S.V(90, 260, "U_in"); S.w([[90, 220], [90, 140], [150, 140]]); S.R(190, 140, false, "R_s 100 Ом"); S.w([[230, 140], [400, 140], [400, 210]]); S.D(400, 250, "u", "VD 5.1 В", Z && Z.Iz > 1e-3); S.w([[400, 290], [400, 380]]);
        S.w([[400, 140], [560, 140], [560, 210]]); S.R(560, 250, true, `R_L ${X.p.rl} Ом`); S.w([[560, 290], [560, 380], [90, 380], [90, 300]]);
        if (Z) { txt(c, `U_out = ${nf(Z.Vo, 3)} В · долгион ${nf(Z.rip * 1e3, 1)} мВ (оролт 1000 мВ)`, 20, 450, { f: F(21, 800), c: "#2563eb" });
          txt(c, `I_Z ${nf(Z.Iz * 1e3, 1)} мА · I_L ${nf(Z.IL * 1e3, 1)} мА · P_Z ${nf(Z.Pz * 1e3, 0)} мВт ${Z.Pz > BJ.Pmax ? "> 500 мВт!" : ""}`, 20, 485, { f: F(21, 800), c: Z.Pz > BJ.Pmax ? "#dc2626" : "#0f172a" });
          txt(c, `Тогтворжуулалтын коэф. K_ст = ${nf(Z.Sline * Z.Vo / +X.p.us, 1)}${Z.Iz < 1e-3 ? " — I_Z < I_Z,min: тогтворжихгүй!" : ""}`, 20, 520, { f: F(21, 800), c: Z.Iz < 1e-3 ? "#dc2626" : "#16a34a" }); }
      }
    });
  }
  function drawScope() {
    const k = cfg();
    if (k === "char") { const T = +X.p.T, F0 = fam(T), o = op(), ym = Math.max(5, ...F0.map((p) => p[p.length - 1][1]));
      const ch = F0.map((p) => p.map(([v, i]) => [v, i])), yd = div125(ym / 7);
      scope.draw({ x0: 0, xdiv: 2, xu: "В", xy: true, xlab: "X: U_CE 2 В/дв", ch: [{ pts: [].concat(...ch.map((p) => [...p, [NaN, NaN]])), div: yd, off: -4, u: "мА" }, { pts: [[o.uce, o.ic * 1e3], [o.uce + 0.05, o.ic * 1e3]], div: yd, off: -4, u: "мА", w: 9 }],
        title: "Курв трейсер", meas: [[`I_B: 10…60 мкА (алхам 10)`, CHC[0]], [`● Q: I_C ${nf(o.ic * 1e3, 2)} мА`, CHC[1]], [`h21э = ${nf(o.h21, 0)}`, "#e2e8f0"], [`T = ${X.p.T} °C`, "#e2e8f0"]] }); return; }
    if (k === "amp" && A) { const per = 1e-3, tt = (i) => i / 256 * per, rep = (a) => { const o = []; for (let p = 0; p < 2; p++) a.forEach((v, i) => o.push([tt(i) + p * per, v])); return o; };
      const vo = Math.max(0.05, mx(A.vout.map(Math.abs)));
      scope.draw({ x0: 0, xdiv: 0.2e-3, ch: [{ pts: rep(A.vin), div: div125(+X.p.vin / 1000 / 2), off: 2, u: "В" }, { pts: rep(A.vout), div: div125(vo / 2.5), off: -1.5, u: "В" }], title: "u_in, u_out (AC)", run: true,
        meas: [[`U_in ${nf(+X.p.vin, 0)} мВ (амп.)`, CHC[0]], [`U_out ${nf(A.s.a[1], 3)} В (1-р гарм.)`, CHC[1]], [`K_u = ${nf(A.Av, 1)}`, "#e2e8f0"], [`THD ${nf(A.thd, 2)} %`, A.thd > 5 ? "#f87171" : "#e2e8f0"]] }); return; }
    if (k === "sw" && Rl) { const S = Rl.S, sel = (a, m = 1) => S.t.map((t, i) => [t, a[i] * m]);
      scope.draw({ x0: 0, xdiv: 5e-3, ch: [{ pts: sel(S.vin), div: 5, off: 2.5, u: "В" }, { pts: sel(S.vce), div: div125(Math.max(14, Rl.vpk) / 4), off: -3.5, u: "В" }, { pts: sel(S.il, 1e3), div: div125(Rl.ion * 1e3 / 3), off: -3.5, u: "мА" }, { pts: sel(S.k), div: 1, off: 0.5, u: "" }], title: "Реле удирдах", trig: 5e-3, run: run,
        meas: [[`U_CE,max ${nf(Rl.vpk, 1)} В`, CHC[1]], [`i_K ${nf(Rl.ion * 1e3, 0)} мА`, CHC[2]], [`Татах ${Rl.tPull != null ? nf(Rl.tPull * 1e3, 2) + " мс" : "—"}`, CHC[3]], [`Тавих ${Rl.tRel != null ? nf(Rl.tRel * 1e3, 2) + " мс" : "—"}`, CHC[3]]] }); return; }
    if (k === "zen" && Z) { const per = 10e-3, rep = (a) => { const o = []; for (let p = 0; p < 2; p++) a.forEach((v, i) => o.push([i / 200 * per + p * per, v])); return o; };
      scope.draw({ x0: 0, xdiv: 2e-3, ch: [{ pts: rep(Z.vi), div: 5, off: -3, u: "В" }, { pts: rep(Z.vo), div: 2, off: -3, u: "В" }, { pts: rep(Z.vo.map((v) => (v - Z.Vo) * 1000)), div: div125(Math.max(1, Z.rip * 1000) / 2), off: 2.5, u: "мВ" }], title: "Тогтворжуулалт", run: true,
        meas: [[`U_in ${nf(+X.p.us, 1)} В ± 0.5 В`, CHC[0]], [`U_out ${nf(Z.Vo, 3)} В`, CHC[1]], [`Долгион ${nf(Z.rip * 1e3, 1)} мВ pp`, CHC[2]], [`P_Z ${nf(Z.Pz * 1e3, 0)} мВт`, Z.Pz > BJ.Pmax ? "#f87171" : "#e2e8f0"]] }); }
  }
  function setChart() {
    const k = cfg(), T = +X.p.T;
    if (k === "char" && cv === "in") { X.chartCfg({ x: "U_BE, В", y: "I_B, мкА", type: "line", series: [{ n: "U_CE = 5 В", c: "#2563eb" }, { n: "U_CE = 0 В", c: "#94a3b8" }, { n: "Хэмжилт", c: "#dc2626" }], xr: [0.4, 0.8], yr: [0, 100], lines: [] });
      const a = [], b = []; for (let v = 0.4; v <= 0.8001; v += 0.005) { a.push([v, bjtI(v, 5, T, bF()).ib * 1e6]); b.push([v, bjtI(v, 0, T, bF()).ib * 1e6]); } X.plotSet(0, a.filter((p) => p[1] < 120)); X.plotSet(1, b.filter((p) => p[1] < 120)); X.plotSet(2, data.filter((d) => d.T === T).map((d) => [d.vbe, d.ib * 1e6])); }
    else if (k === "char" || k === "amp") { const F0 = fam(T, 12.5), s = F0.map((p, i) => ({ n: i === 0 ? "I_B 10…60 мкА" : "", c: "#94a3b8" }));
      if (k === "char") { X.chartCfg({ x: "U_CE, В", y: "I_C, мА", type: "line", series: [...s, { n: "Хэмжилт", c: "#dc2626" }], xr: [0, 12], yr: null, lines: [] }); F0.forEach((p, i) => X.plotSet(i, p)); X.plotSet(6, data.filter((d) => d.T === T).map((d) => [d.uce, d.ic * 1e3])); }
      else { const q = A.q, Rdc = q.Rc + q.Re, Ic0 = (q.Vcc) / Rdc * 1e3;
        X.chartCfg({ x: "U_CE, В", y: "I_C, мА", type: "line", series: [...s, { n: "DC ачааллын шулуун", c: "#2563eb" }, { n: "AC шулуун", c: "#16a34a" }, { n: "Ажлын замнал", c: "#dc2626" }], xr: [0, 12.5], yr: [0, Math.max(6, Ic0 * 1.1)], lines: [] });
        F0.forEach((p, i) => X.plotSet(i, p)); X.plotSet(6, [[0, Ic0], [q.Vcc, 0]]); X.plotSet(7, [[Math.max(0, q.vce - q.ic * A.Rac * 3), q.ic * 1e3 * 4], [q.vce + q.ic * A.Rac, 0]].map(([v, i]) => [v, i]).map((p, j) => j ? p : [q.vce - (Math.min(q.ic * 1e3 * 4, 20) / 1e3 - q.ic) * A.Rac, Math.min(q.ic * 1e3 * 4, 20)]));
        X.plotSet(8, A.vce.map((v, i) => [v, A.ic[i] * 1e3])); } }
    else if (k === "sw" && Rl) { X.chartCfg({ x: "t, мс", y: "i_K, мА  ·  U_CE, В", type: "line", series: [{ n: "i_K, мА", c: "#db2777" }, { n: "U_CE, В", c: "#0891b2" }, { n: "U_in, В", c: "#ca8a04" }], xr: [0, 50], yr: null, lines: [{ y: 21, n: "татах 21 мА", c: "#16a34a" }, { y: 9, n: "тавих 9 мА", c: "#f59e0b" }] });
      const st = Math.max(1, Math.floor(Rl.S.t.length / 400)), pk = (a, m) => Rl.S.t.filter((_, i) => i % st === 0).map((t, j) => [t * 1e3, a[j * st] * m]); X.plotSet(0, pk(Rl.S.il, 1e3)); X.plotSet(1, pk(Rl.S.vce, 1)); X.plotSet(2, pk(Rl.S.vin, 1)); }
    else if (k === "zen" && Z) { X.chartCfg({ x: "U_in, В", y: "U_out, В  ·  I_Z/10, мА", type: "line", series: [{ n: "U_out", c: "#2563eb" }, { n: "I_Z / 10, мА", c: "#ea580c" }, { n: "Ажлын цэг", c: "#dc2626" }], xr: [0, 20], yr: [0, 12], lines: [{ y: 5.1, n: "U_Z 5.1 В", c: "#64748b" }] });
      const a = [], b = []; for (let u = 0; u <= 20.001; u += 0.25) { const v = Z.vDC(u, +X.p.rl); a.push([u, v]); b.push([u, zI(v, T) * 100]); } X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, [[+X.p.us, Z.Vo]]); }
  }
  function meas() {
    const k = cfg(), n = () => 1 + 0.004 * R.g();
    if (k === "char") { const o = op(); data.push({ T: +X.p.T, ...o }); X.row(["Шинж", X.p.T, nf(o.ib * 1e6 * n(), 1), nf(o.vbe * n(), 3), nf(o.uce, 2), nf(o.ic * 1e3 * n(), 3), nf(o.h21, 0), "—"]); X.step(0); X.step(1); }
    else if (k === "amp") { X.row(["Өсгөгч", X.p.T, nf(A.q.ib * 1e6 * n(), 2), nf(A.q.vbe, 3), nf(A.q.vce * n(), 2), nf(A.q.ic * 1e3 * n(), 3), nf(A.Av * n(), 1), `THD ${nf(A.thd, 1)} %, R₁ ${X.p.r1} к, R_C ${X.p.rc} к, U_in ${X.p.vin} мВ`]); X.step(2); X.step(3); }
    else if (k === "sw") { X.row(["Түлхүүр", X.p.T, nf(Rl.ib * 1e6, 0), "—", `${nf(Rl.vpk, 1)} max`, nf(Rl.ion * 1e3, 1), nf(Rl.odf, 1) + " (β·I_B/I_C)", `R_B ${X.p.rb} к, ${X.p.fd ? "диодтой" : "диодгүй"}, тавих ${Rl.tRel != null ? nf(Rl.tRel * 1e3, 2) + " мс" : "—"}`]); X.step(4); }
    else { X.row(["Стабилитрон", X.p.T, "—", "—", nf(+X.p.us, 1), nf(Z.Iz * 1e3, 1), "—", `U_out ${nf(Z.Vo, 3)} В, R_L ${X.p.rl} Ом, долгион ${nf(Z.rip * 1e3, 1)} мВ, P_Z ${nf(Z.Pz * 1e3, 0)} мВт`]); X.step(5); }
    setChart();
  }
  function verdict() {
    const k = cfg();
    if (k === "char") { const o = op(); X.result(`T = ${X.p.T} °C, I<sub>B</sub> = ${nf(o.ib * 1e6, 0)} мкА, U<sub>CE</sub> = ${X.p.uce} В: I<sub>C</sub> = ${nf(o.ic * 1e3, 2)} мА → <b>h<sub>21э</sub> = β = ${nf(o.h21, 0)}</b> (BC547B: 200–450). U<sub>BE</sub> = ${nf(o.vbe, 3)} В — температур 1 °C өсөхөд ≈ −2 мВ буурна. Гаралтын шинжийн налуу — Эрлийн нөлөө (U<sub>A</sub> ≈ ${BJ.VA} В): r<sub>CE</sub> = (U<sub>A</sub>+U<sub>CE</sub>)/I<sub>C</sub> ≈ ${nf((BJ.VA + o.uce) / Math.max(o.ic, 1e-9) / 1e3, 0)} кОм.`); }
    else if (k === "amp") { const q = A.q, mode = q.vce < 0.4 ? "ханалт (Q ханалтад ойр)" : q.ic < 50e-6 ? "хаалт" : "идэвхтэй"; X.result(`Ажлын цэг: I<sub>CQ</sub> = ${nf(q.ic * 1e3, 2)} мА, U<sub>CEQ</sub> = ${nf(q.vce, 2)} В (${mode}). K<sub>u</sub> = −g<sub>m</sub>·(R<sub>C</sub>∥R<sub>L</sub>) = ${nf(A.Avt, 1)}; хэмжсэн ${nf(A.Av, 1)}. THD = <b>${nf(A.thd, 1)} %</b>${A.thd > 5 ? " — гажуудал: " + (q.vce < 3 ? "доод хагас ханалтад хайчлагдана" : "дээд хагас хаалтад/экспоненциал шинж") : ""}. Хамгийн их тэгш хэмт гаралт ≈ min(U<sub>CEQ</sub> − 0.3, I<sub>CQ</sub>·R<sub>ac</sub>) = ${nf(Math.min(q.vce - 0.3, q.ic * A.Rac), 2)} В.`); }
    else if (k === "sw") X.result(`I<sub>C</sub> = ${nf(Rl.ion * 1e3, 0)} мА реле: I<sub>B</sub> = ${nf(Rl.ib * 1e3, 2)} мА, ханалтын нөөц k = β·I<sub>B</sub>/I<sub>C</sub> = <b>${nf(Rl.odf, 1)}</b> (${Rl.sat ? "ханалт — U<sub>CE(sat)</sub> бага" : "идэвхтэй муж — транзистор халж, реле сул татна"}; зөвлөмж k ≥ 3…10 → R<sub>B</sub> ≤ ${nf((5 - 0.75) * BJ.bF / (3 * Rl.ion) / 1e3, 1)} кОм). Унтрахад ${X.p.fd ? `чөлөөт диод U<sub>CE</sub>-г ${nf(Rl.vpk, 1)} В-д хязгаарлаж, гүйдэл τ = L/R ≈ 0.75 мс-ээр унтарна (реле удаан тавина)` : `L·di/dt хэт хүчдэл ${nf(Rl.vpk, 0)} В — U<sub>CEO</sub> ${BJ.BV} В-ын нуранги (E ≈ ${nf(Rl.Eav * 1e6, 0)} мкЖ)! Чөлөөт диод заавал`}.`);
    else X.result(`U<sub>out</sub> = ${nf(Z.Vo, 3)} В, долгион ${nf(Z.rip * 1e3, 1)} мВ (оролтын 1 В-оос ×${nf(1000 / Math.max(Z.rip * 1e3, 0.01), 0)} бага). I<sub>Z</sub> = ${nf(Z.Iz * 1e3, 1)} мА (I<sub>Z,min</sub> ≈ 1 мА ≤ I<sub>Z</sub> ≤ P<sub>max</sub>/U<sub>Z</sub> = 98 мА), P<sub>Z</sub> = ${nf(Z.Pz * 1e3, 0)} мВт${Z.Pz > BJ.Pmax ? " — <b>хэт их!</b> R<sub>s</sub>-г ихэсгэ" : ""}. Ачааллын тогтворжуулалт ΔU (сул → R<sub>L</sub>) = ${nf(Z.dLoad * 1e3, 0)} мВ. R<sub>s</sub> сонголт: (U<sub>in,min</sub> − U<sub>Z</sub>)/(I<sub>L,max</sub> + I<sub>Z,min</sub>).`);
  }
  const I = {
    title: "Биполяр транзистор: оролт/гаралтын шинж, h21э, ажлын цэг, нийтлэг эмиттер өсгөгч, түлхүүр горим, стабилитрон",
    goal: "NPN транзисторын <b>оролтын I<sub>B</sub>(U<sub>BE</sub>)</b> ба <b>гаралтын I<sub>C</sub>(U<sub>CE</sub>)</b> шинжийн гэр бүлийг хэмжиж h<sub>21э</sub>-г тодорхойлох; хуваагчийн хэвийлэлттэй <b>нийтлэг эмиттер өсгөгч</b>ийн ажлын цэг, ачааллын шулууныг байгуулж өсгөлт, гажуудлыг (хязгаарлагдах/ханалт) осциллограмаар шинжлэх; <b>түлхүүр горим</b>оор реле удирдаж ханалтын нөхцөл ба чөлөөт диодын үүргийг шалгах; <b>стабилитрон</b>ы тогтворжуулагчийн шугам/ачааллын тогтворжуулалтыг хэмжих. (Диодын I–U шинжийг «Диодын характеристик» туршилтаар.)",
    kit: ["NPN транзистор BC547B, стабилитрон BZX55C5V1, реле 12 В, чийдэн", "Резисторууд (R₁, R₂, R_C, R_E, R_B), конденсатор C_in, C_out, C_E", "Макет самбар", "Хос тэжээл 0–30 В", "Функц үүсгүүр", "Тоон осциллограф (XY — курв трейсер)", "Мультиметр ×2"],
    theory: "<p><b>Эберс–Молл:</b> I<sub>C</sub> = I<sub>S</sub>(e<sup>U<sub>BE</sub>/U<sub>T</sub></sup> − e<sup>U<sub>BC</sub>/U<sub>T</sub></sup>)(1 + U<sub>CE</sub>/U<sub>A</sub>) − …; I<sub>B</sub> = I<sub>C</sub>/β<sub>F</sub>; U<sub>T</sub> = kT/q. Гүйдлийн өсгөлт <b>h<sub>21э</sub> = I<sub>C</sub>/I<sub>B</sub></b>; оролтын эсэргүүцэл h<sub>11э</sub> = β/g<sub>m</sub>, g<sub>m</sub> = I<sub>C</sub>/U<sub>T</sub>.</p>" +
      "<p><b>Хэвийлэлт:</b> U<sub>Th</sub> = U<sub>cc</sub>·R<sub>2</sub>/(R<sub>1</sub>+R<sub>2</sub>), I<sub>E</sub> ≈ (U<sub>Th</sub> − U<sub>BE</sub>)/(R<sub>E</sub> + R<sub>Th</sub>/(β+1)); DC ачааллын шулуун U<sub>CE</sub> = U<sub>cc</sub> − I<sub>C</sub>(R<sub>C</sub>+R<sub>E</sub>); AC шулуун — налуу −1/(R<sub>C</sub>∥R<sub>L</sub>).</p>" +
      "<p><b>НЭ өсгөгч:</b> K<sub>u</sub> = −g<sub>m</sub>(R<sub>C</sub>∥R<sub>L</sub>) (C<sub>E</sub> шунттай), −(R<sub>C</sub>∥R<sub>L</sub>)/(R<sub>E</sub> + 1/g<sub>m</sub>) (шунтгүй). Гаралтын далайц Q-ээс ханалт (U<sub>CE(sat)</sub>) ба хаалт хүртэлх зайгаар хязгаарлагдана; экспоненциал шинжийн улмаас u<sub>in</sub> > U<sub>T</sub> үед 2-р гармоник өснө.</p>" +
      "<p><b>Түлхүүр:</b> ханалт β·I<sub>B</sub> > I<sub>C</sub> (k = 3–10); индуктив ачаалал унтрахад u = L·di/dt → U<sub>CEO</sub>-оос давна → <b>чөлөөт диод</b> (гэхдээ реле удаан тавина). <b>Стабилитрон:</b> R<sub>s</sub> = (U<sub>in</sub> − U<sub>Z</sub>)/(I<sub>Z</sub>+I<sub>L</sub>), K<sub>ст</sub> = (ΔU<sub>in</sub>/U<sub>in</sub>)/(ΔU<sub>out</sub>/U<sub>out</sub>) ≈ R<sub>s</sub>/r<sub>z</sub>·U<sub>out</sub>/U<sub>in</sub>, P<sub>Z</sub> = U<sub>Z</sub>·I<sub>Z</sub> ≤ P<sub>max</sub>.</p>",
    safety: "Транзисторын U_CEO (45 В), P (0.5 Вт)-аас хэтрүүлэхгүй; индуктив ачааллыг чөлөөт диодгүй таслахгүй; тэжээлийг унтраасны дараа хэлхээг өөрчилнө.",
    steps: ["Оролтын шинж I_B(U_BE)-г хэмжинэ", "Гаралтын шинжийн гэр бүл I_C(U_CE)-г хэмжиж h21э-г олно", "Өсгөгчийн ажлын цэг, ачааллын шулууныг байгуулна", "Оролтын далайцыг ихэсгэж өсгөлт, гажуудлыг (THD) хэмжинэ", "Түлхүүр горимд R_B, чөлөөт диодын нөлөөг шалгана", "Стабилитроны шугам/ачааллын тогтворжуулалтыг хэмжинэ"],
    params: [
      { k: "cfg", n: "Туршилт", opts: [["char", "Шинж (курв трейсер)"], ["amp", "Нийтлэг эмиттер өсгөгч"], ["sw", "Түлхүүр: реле удирдах"], ["zen", "Стабилитрон тогтворжуулагч"]], v: "char" },
      { k: "ib", n: "Шинж: I_B", u: "мкА", min: 0, max: 100, step: 1, v: 20 },
      { k: "uce", n: "Шинж: U_CE", u: "В", min: 0, max: 20, step: 0.1, v: 5 },
      { k: "T", n: "Температур", u: "°C", min: 0, max: 100, step: 5, v: 25 },
      { k: "r1", n: "Өсгөгч: R₁ (хуваагч)", u: "кОм", min: 10, max: 150, step: 1, v: 47 },
      { k: "rc", n: "Өсгөгч: R_C", u: "кОм", min: 0.5, max: 10, step: 0.1, v: 2.2 },
      { k: "vin", n: "Өсгөгч: оролтын далайц", u: "мВ", min: 1, max: 200, step: 1, v: 5 },
      { k: "rb", n: "Түлхүүр: R_B", u: "кОм", min: 0.5, max: 100, step: 0.5, v: 4.7 },
      { k: "fd", n: "Түлхүүр: чөлөөт диод", bool: true, v: true },
      { k: "us", n: "Стабилитрон: U_in", u: "В", min: 4, max: 20, step: 0.5, v: 12 },
      { k: "rl", n: "Стабилитрон: R_L", u: "Ом", min: 50, max: 2000, step: 10, v: 330 },
    ],
    actions: [{ k: "meas", n: "Хэмжих / бүртгэх", icon: "rec", pri: true }, { k: "sweep", n: "Автомат шинж (цуврал)", icon: "timer" }, { k: "cv", n: "График: оролт ↔ гаралт", icon: "search" }, { k: "pulse", n: "Удирдлагын импульс өгөх", icon: "play" }, { k: "flt", n: "Гэмтэл оруулах", icon: "zap" }, { k: "rep", n: "Транзистор солих", icon: "reset" }],
    chart: { x: "U_CE, В", y: "I_C, мА", type: "line", series: [{ n: "I_C" }] },
    cols: ["Туршилт", "T, °C", "I_B, мкА", "U_BE, В", "U_CE / U_in, В", "I_C, мА", "h21э / K_u", "Тайлбар"],
    view: { pos: [0.4, 6.4, 12.2], target: [0.2, 1.5, -0.4] },
    reset() { data = []; dead = false; run = false; flt = 0; X.result(null); calc(); setChart(); show(); },
    onParam(k) { if (k === "cfg") { X.result(null); show(); } calc(); setChart(); if (k === "T") X.note(`T = ${X.p.T} °C: U_BE ${nf(op().vbe, 3)} В, h21э ${nf(op().h21, 0)} (температур өсөхөд β өснө, U_BE буурна).`); },
    onAction(k) {
      const c = cfg();
      if (k === "meas") { meas(); verdict(); }
      else if (k === "sweep") {
        if (c === "char") { const ib0 = +X.p.ib, u0 = +X.p.uce; [0.55, 0.6, 0.62, 0.64, 0.66, 0.68, 0.7].forEach((v) => { const ib = bjtI(v, 5, +X.p.T, bF()).ib; X.setParam("ib", clamp(Math.round(ib * 1e6), 0, 100)); X.setParam("uce", 5); meas(); });
          [20, 40].forEach((ib) => [0.1, 0.2, 0.5, 1, 5, 10].forEach((u) => { X.setParam("ib", ib); X.setParam("uce", u); meas(); })); X.setParam("ib", ib0); X.setParam("uce", u0); }
        else if (c === "amp") { const v0 = +X.p.vin; [2, 5, 10, 20, 40, 80, 150].forEach((v) => { X.setParam("vin", v); calc(); meas(); }); X.setParam("vin", v0); calc(); }
        else if (c === "sw") { const r0 = +X.p.rb; [1, 2.2, 4.7, 10, 22, 47, 100].forEach((r) => { X.setParam("rb", r); calc(); meas(); }); X.setParam("rb", r0); calc(); }
        else { const r0 = +X.p.rl; [100, 200, 330, 680, 1000, 2000].forEach((r) => { X.setParam("rl", r); calc(); meas(); }); X.setParam("rl", r0); calc(); }
        setChart(); verdict(); }
      else if (k === "cv") { cv = cv === "in" ? "out" : "in"; if (c !== "char") X.note("Оролт/гаралтын график солих нь «Шинж» туршилтад."); setChart(); }
      else if (k === "pulse") { if (c !== "sw") { X.setParam("cfg", "sw"); show(); } calc(); run = true; runT = 0; lastE = Rl.nAv;
        if (!X.p.fd && Rl.nAv > 0 && !dead) { flt = flt; const dmg = (I.dmg = (I.dmg || 0) + 1); if (dmg >= 3) { dead = true; flashT = 0; calc(); X.note("Давтан нурангийн импульсээр транзистор эвдэрлээ (К–Э богино) — реле тавихгүй боллоо!", true); } else X.note(`Хэт хүчдэл ${nf(Rl.vpk, 0)} В — нурангийн энерги ${nf(Rl.Eav * 1e6, 0)} мкЖ (${dmg}/3). Чөлөөт диодыг залга!`, true); }
        meas(); verdict(); setChart(); }
      else if (k === "flt") { flt = (flt + 1) % 4; X.note(["Гэмтэлгүй.", "Гэмтэл: R₂ тасарсан — хэвийлэлт ханалт руу шилжинэ.", "Гэмтэл: C_E тасарсан — өсгөлт ≈ R_C/R_E болж буурна.", "Гэмтэл: бага β (h21э ≈ 80) транзистор."][flt], flt > 0); calc(); setChart(); }
      else if (k === "rep") { dead = false; I.dmg = 0; X.note("Транзисторыг солив."); calc(); setChart(); }
      dirty = true;
    },
    tick(dt) {
      const c = cfg();
      if (flashT >= 0) { flashT += dt; flash.visible = flashT < 0.6 && Math.sin(flashT * 50) > -0.3; if (flashT > 0.6) { flashT = -1; flash.visible = false; } }
      let P = 0; if (c === "amp" && A) P = A.q.ic * A.q.vce; else if (c === "sw" && Rl) P = Rl.P; else if (c === "char") { const o = op(); P = o.ic * o.uce; }
      trM.emissiveIntensity = clamp((P - 0.15) / 0.4, 0, 1) * 1.2;
      if (c === "sw" && Rl) { if (run) { runT += dt; if (runT > 2.5) run = false; } const ph = run ? Math.min(runT / 2.5, 0.999) : 0.999, k = Rl.S.k[Math.floor(ph * (Rl.S.k.length - 1))] || (dead ? 1 : 0);
        arm.rotation.z = (k ? -0.25 : 0); bulb.material.emissiveIntensity = k ? 2.2 : 0; }
      if (gT(dt) || dirty) { dirty = false; drawScope(); drawPanel();
        const o = op(); setL(lbl, c === "char" ? `I_C ${nf(o.ic * 1e3, 2)} мА · h21э ${nf(o.h21, 0)}` : c === "amp" ? `K_u ${nf(A?.Av, 1)} · THD ${nf(A?.thd, 1)} %` : c === "sw" ? (dead ? "ЭВДЭРСЭН (К–Э богино)" : `k = ${nf(Rl?.odf, 1)} · U_CE,max ${nf(Rl?.vpk, 0)} В`) : `U_out ${nf(Z?.Vo, 2)} В · P_Z ${nf((Z?.Pz || 0) * 1e3, 0)} мВт`);
        setL(m1.scr, c === "char" ? nf(o.vbe, 3) : c === "amp" ? nf(A?.q.vce, 2) : c === "zen" ? nf(Z?.Vo, 3) : nf(Rl?.vpk, 1)); setL(m2.scr, c === "char" ? nf(o.ic * 1e3, 2) + "m" : c === "amp" ? nf((A?.q.ic || 0) * 1e3, 2) + "m" : c === "zen" ? nf((Z?.Iz || 0) * 1e3, 1) + "m" : nf((Rl?.ion || 0) * 1e3, 1) + "m");
        setL(fg.scr, c === "amp" ? `1 kHz ${X.p.vin} mV` : c === "sw" ? "SQR 5V 20 Hz" : "OFF"); ps.set(c === "zen" ? `${nf(+X.p.us, 1)} V` : "12.00 V", c === "zen" ? `${nf(((Z?.Iz || 0) + (Z?.IL || 0)) * 1000, 0)} mA` : c === "sw" ? "0.03 A" : "0.01 A"); }
    },
    read() {
      const c = cfg(), o = op();
      if (c === "char") return [["I_B / U_BE", `${nf(o.ib * 1e6, 1)} мкА / ${nf(o.vbe, 3)} В`], ["U_CE / I_C", `${nf(o.uce, 2)} В / ${nf(o.ic * 1e3, 3)} мА`], ["h21э (β)", nf(o.h21, 0)], ["g_m = I_C/U_T", nf(o.ic / VTt(+X.p.T) * 1e3, 1), "мСм"], ["h11э = β/g_m", nf(o.h21 / Math.max(o.ic / VTt(+X.p.T), 1e-9) / 1e3, 2), "кОм"], ["Эрлийн r_CE", nf((BJ.VA + o.uce) / Math.max(o.ic, 1e-9) / 1e3, 0), "кОм"], ["P_C", nf(o.ic * o.uce * 1e3, 1), "мВт"], ["Хэмжилтийн цэг", data.length]];
      if (c === "amp" && A) { const q = A.q; return [["U_Th / R_Th", `${nf(q.Vth, 2)} В / ${nf(q.Rth / 1e3, 2)} кОм`], ["I_BQ / I_CQ", `${nf(q.ib * 1e6, 1)} мкА / ${nf(q.ic * 1e3, 2)} мА`], ["U_CEQ / U_E", `${nf(q.vce, 2)} / ${nf(q.ve, 2)} В`], ["β (Q)", nf(A.beta, 0)], ["g_m / h11э", `${nf(A.gm * 1e3, 1)} мСм / ${nf(A.rbe / 1e3, 2)} кОм`], ["K_u хэмжсэн / онол", `${nf(A.Av, 1)} / ${nf(A.Avt, 1)}`], ["2-р / 3-р гармоник", `${nf(A.s.a[2] / Math.max(A.s.a[1], 1e-9) * 100, 2)} % / ${nf(A.s.a[3] / Math.max(A.s.a[1], 1e-9) * 100, 2)} %`], ["THD", nf(A.thd, 2), "%"], ["P_C (Q)", nf(q.ic * q.vce * 1e3, 1), "мВт"]]; }
      if (c === "sw" && Rl) return [["I_B (идэвх)", nf(Rl.ib * 1e3, 3), "мА"], ["I_C (реле)", nf(Rl.ion * 1e3, 1), "мА"], ["Ханалтын нөөц k", nf(Rl.odf, 2)], ["Төлөв", dead ? "эвдэрсэн" : Rl.sat ? "ханалт" : "идэвхтэй муж"], ["U_CE,max (унтрах)", nf(Rl.vpk, 1), "В"], ["Нурангийн энерги", nf(Rl.Eav * 1e6, 0), "мкЖ"], ["Татах / тавих хугацаа", `${Rl.tPull != null ? nf(Rl.tPull * 1e3, 2) : "—"} / ${Rl.tRel != null ? nf(Rl.tRel * 1e3, 2) : "—"} мс`], ["P_T (дундаж)", nf(Rl.P * 1e3, 1), "мВт"]];
      if (Z) return [["U_in / U_out", `${nf(+X.p.us, 1)} / ${nf(Z.Vo, 3)} В`], ["Гаралтын долгион", nf(Z.rip * 1e3, 1), "мВ"], ["I_Z / I_L", `${nf(Z.Iz * 1e3, 1)} / ${nf(Z.IL * 1e3, 1)} мА`], ["P_Z", nf(Z.Pz * 1e3, 0), "мВт"], ["ΔU_out/ΔU_in", nf(1 / Z.Sline, 4)], ["K_ст", nf(Z.Sline * Z.Vo / +X.p.us, 1)], ["Ачааллын ΔU", nf(Z.dLoad * 1e3, 0), "мВ"]];
      return [];
    },
    busy: () => run,
    snap: () => ({ data: data.slice(-80), flt, dead, cv }),
    load(s) { if (!s) return; data = Array.isArray(s.data) ? s.data : []; flt = clamp(s.flt | 0, 0, 3); dead = !!s.dead; cv = s.cv === "in" ? "in" : "out"; calc(); setChart(); show(); },
  };
  shadow(tr);
  return I;
};

/* ============================ rect — шулуутгагч: M1, B2, B6; α, μ, R/RL/RLE/C, PF, THD, инвертер горим ============================ */
// m-импульсийн ерөнхий загвар: «хос» k (B6 — шугамын хүчдэл u_ab, u_ac, …, B2 — ±u) сэлгэгддэг; давхцлын үед
// di_k/dt = (u_k − u_j)/L_ком, u_d = (u_j + u_k)/2. Тогтмол гүйдлийн тал: L·di/dt = u_d − R·i − E (яг экспоненциал шийд) эсвэл L–C–R.
const RT = { m1: { m: 1, U: 230, n: "1ф хагас долгион (M1)" }, b2: { m: 2, U: 230, n: "1ф гүүр (B2)" }, b6: { m: 6, U: 400, n: "3ф гүүр (B6)" } };
const P6 = [[0, 1], [0, 2], [1, 2], [1, 0], [2, 0], [2, 1]], TUP = ["T1", "T3", "T5"], TLO = ["T4", "T6", "T2"];
function rectSim(o) {
  const tp = RT[o.top], m = tp.m, U = tp.U, w = TAU * 50, Uh = SQ2 * U, psi = o.top === "b6" ? Math.PI / 6 : 0, Ls = Math.max(o.Ls, 1e-6);
  const Ld = { R: 0.3e-3, RL: 50e-3, RLE: 30e-3, C: 0.1e-3 }[o.load], Lloop = Ld + (m === 6 ? 2 : 1) * Ls, Lcom = m === 6 ? 2 * Ls : 4 * Ls, al = o.thy ? o.al * D2R : 0;
  const E = o.load === "RLE" ? o.E : 0, R = o.R, Cf = o.C * (o.flt === 2 ? 0.2 : 1);
  const u = (k, th) => Uh * Math.sin(th + psi - TAU * k / m), nat = (k) => m === 1 ? 0 : Math.PI / 2 - Math.PI / m - psi + TAU * k / m;
  const Wg = m === 1 ? Math.PI : TAU / m;
  const gated = (k, th) => { if (!o.thy) return true; if (o.flt === 1 && (m === 6 ? P6[k][0] === 0 : k === 0)) return false; const d = (((th - nat(k) - al) % TAU) + TAU) % TAU; return d < Wg; };
  const h = 1 / (50 * 2000), N = 2000, cyc = o.load === "C" ? 16 : 10;
  let on = -1, com = -1, iin = 0, i = 0, prev = -1, thc = 0, vc = o.load === "C" ? 0 : 0, nCom = 0, comT = 0, fail = 0;
  const S = { th: [], vd: [], id: [], va: [], ia: [], vl: [], on: [] }, Ud00 = m === 1 ? 0.45 * U : m === 2 ? 0.9 * U : 1.35 * U;
  if (o.load === "RLE" || o.load === "RL") { let k0 = -1, bu = -Infinity; for (let k = 0; k < m; k++) if (gated(k, 0) && u(k, 0) > bu) { bu = u(k, 0); k0 = k; } if (k0 >= 0) { on = k0; i = clamp((Ud00 * Math.cos(al) - E) / R, 0, 3000); } }
  for (let n = 0; n < cyc * N; n++) {
    const th = w * n * h, last = n >= (cyc - 2) * N, vb = o.load === "C" ? vc : E;
    if (on < 0) { let best = -1, bu = -Infinity; for (let k = 0; k < m; k++) { const uk = u(k, th); if (gated(k, th) && uk > vb + 0.5 && uk > bu) { bu = uk; best = k; } } if (best >= 0) { on = best; i = Math.max(i, 0); } }
    else if (com < 0 && m > 1) {
      let k = -1; if (o.thy) { const c = (on + 1) % m; if (gated(c, th) && u(c, th) > u(on, th)) k = c; }
      else { let bu = u(on, th); for (let q = 0; q < m; q++) if (q !== on && u(q, th) > bu) { bu = u(q, th); k = q; } }
      if (k >= 0) { com = k; iin = 0; nCom++; }
    }
    if (com >= 0) { iin += h * (u(com, th) - u(on, th)) / Lcom; if (last) comT += h; if (iin >= i) { prev = on; thc = th; on = com; com = -1; iin = 0; } else if (iin <= 0 && th > 0) { com = -1; iin = 0; fail++; } }
    if (prev >= 0 && on >= 0) { if (th - thc > 8 * D2R) prev = -1; else if (o.thy && u(prev, th) > u(on, th)) { on = prev; prev = -1; fail++; } }
    const vd = on < 0 ? vb : com >= 0 ? (u(on, th) + u(com, th)) / 2 : u(on, th);
    if (o.load === "C") { if (on >= 0) { i += h * (vd - vc) / Lloop; if (i <= 0) { i = 0; on = -1; com = -1; } } vc += h * (i - vc / R) / Cf; }
    else if (on >= 0) { const L2 = com >= 0 ? Lloop - (m === 6 ? 0.5 : 1) * Ls : Lloop, ii = (vd - E) / R; i = ii + (i - ii) * Math.exp(-h * R / L2); if (i <= 0) { i = 0; on = -1; com = -1; iin = 0; } }
    if (Math.abs(i) > 5000 || !Number.isFinite(i)) { i = 5000; fail += 100; }
    if (last) {
      // эх үүсвэрийн гүйдэл (a фаз)
      const ip = (k, cur) => m === 6 ? (P6[k][0] === 0 ? cur : P6[k][1] === 0 ? -cur : 0) : m === 2 ? (k === 0 ? cur : -cur) : cur;
      let ia = 0; if (on >= 0) { ia += ip(on, com >= 0 ? i - iin : i); if (com >= 0) ia += ip(com, iin); }
      S.th.push(th); S.vd.push(vd); S.id.push(i); S.va.push(m === 6 ? Uh / SQ3 * Math.sin(th) : Uh * Math.sin(th)); S.ia.push(ia); S.vl.push(o.load === "C" ? vc : vd); S.on.push(on * 10 + com);
    }
  }
  const one = (a) => a.slice(N), sp = spec(one(S.ia), 1, 50), Ud = avg(one(S.vd)), Id = avg(one(S.id)), Vl = avg(one(S.vl));
  const Vph = m === 6 ? U / SQ3 : U, Irms = rms(one(S.ia)), I1 = sp.a[1] / SQ2, phi = sp.ph[1] - spec(one(S.va), 1, 3).ph[1];
  const P = (m === 6 ? 3 : 1) * avg(one(S.va).map((v, k) => v * one(S.ia)[k])), Sap = (m === 6 ? 3 : 1) * Vph * Irms;
  const Ud0 = m === 1 ? 0.45 * U : m === 2 ? 0.9 * U : 1.35 * U, dUm = (m === 6 ? 3 : 2) * w * Ls * Id / Math.PI;
  const mu = comT / 2 / Math.max(1, m) * 50 * 360 * (m === 1 ? 0 : 1);
  return { S, sp, Ud, Id, Vl, Irms, I1, dpf: Math.cos(phi), pf: Sap > 1e-6 ? P / Sap : 0, thdI: thd(sp.a, 50), P, Ud0, dUm, mu, ripV: mx(one(S.vl)) - mn(one(S.vl)), ripI: mx(one(S.id)) - mn(one(S.id)),
    ipk: mx(one(S.ia).map(Math.abs)), fail, cont: mn(one(S.id)) > 0.01 * Math.max(Id, 0.01), m, U, Ld, gam: 180 - (o.thy ? o.al : 0) - mu, Ithy: Id / Math.max(1, m === 6 ? 3 : m === 2 ? 2 : 1) };
}

ME.rect = (X) => {
  const R = rng(606), gT = gate(6);
  let r = null, fftV = false, flt = 0, dirty = true, pend = true, pendT = 0, alSw = [], anim = 0;
  const o = () => ({ top: X.p.top, thy: X.p.ctl === "thy", al: +X.p.al, load: X.p.load, R: +X.p.R, Ls: +X.p.Ls * 1e-3, C: +X.p.C * 1e-6, E: +X.p.E, flt });
  function sim() { pend = false; r = rectSim(o()); dirty = true; if (r.fail > 0 && X.p.ctl === "thy" && +X.p.al > 90) X.note(`Инвертер горимд сэлгэлт бүтэлгүйтэв (γ = ${nf(r.gam, 0)}° < γ_min ≈ 10°): гүйдэл хэт өслөө! α-г багасга эсвэл L_s-г бууруул.`, true); }
  /* ---------------- 3D ---------------- */
  const { scope, pan } = rig(X, { sx: -3.4, px: 3.3 });
  const xf = new T.Group(); X.add(xf, -5.3, 0.04, 2.3, 0.45); xf.scale.setScalar(0.8);
  xf.add(X.rbox(1.9, 1.6, 1.2, 0.06, "#4b5563", { r: 0.5, m: 0.3 })); X.tag(xf.children[0], "Гурван фазын тусгаарлах трансформатор / автотрансформатор (L_s — сүлжээний индуктив)");
  [-0.6, 0, 0.6].forEach((x) => { const c = X.cyl(0.24, 0.24, 1.0, "#b45309", { m: 0.5, r: 0.35, seg: 20 }); c.position.set(x, 1.6, 0); xf.add(c); const b = X.cyl(0.05, 0.05, 0.3, "#e5e7eb", { seg: 10 }); b.position.set(x, 2.6, 0); xf.add(b); });
  const bridge = new T.Group(); X.add(bridge, -1.6, 0.04, 1.0);
  const hs = heatsink(X, 2.6, 0.55, 1.2, 12); bridge.add(hs); X.tag(hs.children[0], "Радиатор, тиристорын гүүр (6 × тиристор)");
  const thy = [0, 1, 2, 3, 4, 5].map((k) => { const md = X.cyl(0.2, 0.2, 0.22, "#c7ccd4", { m: 0.85, r: 0.3, seg: 18 }); md.position.set(-1.0 + (k % 3) * 1.0, 0.68, k < 3 ? -0.3 : 0.32); bridge.add(md);
    const cap = X.cyl(0.14, 0.14, 0.06, own(X, "#1f2937", { e: "#22c55e", ei: 0 }), { seg: 14 }); cap.position.set(md.position.x, 0.9, md.position.z); bridge.add(cap); X.tag(md, `Тиристор ${k < 3 ? TUP[k] : TLO[k - 3]}`); return cap; });
  const fire = X.device({ w: 1.6, h: 1.0, d: 1.0, color: "#e2e8f0", screen: { w: 1.1, h: 0.42, bg: "#0b1220", fg: "#fbbf24", px: 256 }, knobs: [[0.5, 0.22]], label: "АСААХ БЛОК" }); X.add(fire.g, -1.6, 0.04, -0.5); X.tag(fire.g.children[0], "Асаах импульсийн блок (α, сүлжээний синхрончлол, импульсийн цуваа)");
  const choke = new T.Group(); X.add(choke, 1.4, 0.04, 1.3); const core = X.box(0.9, 0.9, 0.5, "#64748b", { m: 0.6 }); choke.add(core); const cw = X.cyl(0.28, 0.28, 0.55, "#b45309", { m: 0.5, seg: 18 }); cw.rotation.x = Math.PI / 2; cw.position.set(0, 0.45, 0); choke.add(cw); X.tag(core, "Тогтмол гүйдлийн дроссель L_d");
  const rb = resBank(X, 1.6, 4); X.add(rb.g, 3.3, 0.04, 1.4); X.tag(rb.g.children[0], "Ачааллын резистор R (тохируулгатай)");
  const capG = new T.Group(); X.add(capG, 1.4, 0.04, 2.6); [0, 1].forEach((i) => { const c = ecap(X, 0.3, 0.9, "#1e3a8a", "4700µ"); c.position.set(i * 0.7 - 0.35, 0, 0); capG.add(c); }); X.tag(capG.children[0].children[0], "Шүүлтүүрийн электролит конденсатор");
  const mot = new T.Group(); X.add(mot, 5.4, 0.04, 1.5); const mb = X.cyl(0.55, 0.55, 1.3, "#1d4ed8", { m: 0.35, r: 0.45, seg: 28 }); mb.rotation.z = Math.PI / 2; mb.position.set(0, 0.62, 0); mot.add(mb); X.tag(mb, "Тогтмол гүйдлийн хөдөлгүүр (RLE ачаалал, эсрэг ЭХХ E)");
  const sh = X.cyl(0.08, 0.08, 0.5, "#c7ccd4", { m: 0.85, seg: 12 }); sh.rotation.z = Math.PI / 2; sh.position.set(0.85, 0.62, 0); mot.add(sh); const key = X.box(0.06, 0.2, 0.06, "#f59e0b"); key.position.set(0.95, 0.72, 0); mot.add(key);
  const pw = X.device({ w: 2.0, h: 1.2, d: 1.4, color: "#f1f5f9", screen: { w: 1.6, h: 0.6, bg: "#04110c", fg: "#7dffb2", px: 320 }, label: "ЧАДЛЫН АНАЛИЗАТОР" }); X.add(pw.g, 6.2, 0.04, -1.6, -0.4); X.tag(pw.g.children[0], "Чадлын анализатор: U, I, P, S, PF, cos φ₁, THD (IEC 61000-4-7)");
  probe(X, scope, 0, [1.0, 0.6, 1.2]); probe(X, scope, 1, [2.4, 0.4, 1.4]); probe(X, scope, 2, [-4.7, 0.8, 1.3]); probe(X, scope, 3, [-4.2, 0.5, 1.5]);
  const acP = pulses(X, [[-4.8, 1.0, 2.2], [-3.4, 0.7, 1.6], [-2.6, 0.9, 1.0]], 12, 0.06, "#38bdf8"); X.g.add(acP.mesh);
  const dcP = pulses(X, [[-0.6, 0.9, 1.0], [1.0, 0.6, 1.3], [1.8, 0.6, 1.3], [2.6, 0.5, 1.4], [4.0, 0.5, 1.4], [4.0, 0.2, 2.2], [-0.6, 0.2, 2.2], [-0.6, 0.9, 1.0]], 26, 0.06, "#fde047"); X.g.add(dcP.mesh);
  const lbl = X.label("", [-1.6, 1.8, 1.6]);
  function show() { const ld = X.p.load; capG.visible = ld === "C"; mot.visible = ld === "RLE"; choke.visible = ld !== "C" && ld !== "R"; rb.g.visible = ld !== "RLE"; const m = RT[X.p.top].m; thy.forEach((t, k) => (t.parent.children[t.parent.children.indexOf(t) - 1].visible = t.visible = m === 6 || (m === 2 ? k % 3 !== 2 : k === 0))); }
  function conducting() { if (!r) return new Set(); const n = r.S.on.length, s = r.S.on[Math.floor(anim * (n - 1))] ?? -11, on = Math.floor((s + 1) / 10), com = s - on * 10, set = new Set(); const add = (k) => { if (k < 0) return; if (r.m === 6) { set.add(TUP[P6[k][0]]); set.add(TLO[P6[k][1]]); } else if (r.m === 2) { if (k === 0) { set.add("T1"); set.add("T2"); } else { set.add("T3"); set.add("T4"); } } else set.add("T1"); }; add(on); add(com); return set; }
  function drawPanel() {
    pan.draw((c, W, H) => {
      const S = sch(c), m = RT[X.p.top].m, cs = conducting(), D = X.p.ctl === "dio";
      txt(c, `${RT[X.p.top].n}, ${D ? "диод" : "тиристор, α = " + X.p.al + "°"}, ачаалал ${X.p.load}`, 20, 28, { f: F(24, 800) });
      const legs = m === 6 ? [0, 1, 2] : m === 2 ? [0, 1] : [0], xs = (j) => 300 + j * 110, nm = m === 6 ? [["T1", "T4"], ["T3", "T6"], ["T5", "T2"]] : [["T1", "T4"], ["T3", "T2"]];
      S.w([[xs(0), 90], [xs(legs.length - 1) + (m === 1 ? 0 : 0), 90], [640, 90]]); S.w([[xs(0), 420], [640, 420]]);
      legs.forEach((j) => { const [a, b] = nm[j]; S.D(xs(j), 150, "u", a, cs.has(a), !D); S.w([[xs(j), 110], [xs(j), 90]]); S.w([[xs(j), 190], [xs(j), 250]]);
        if (m > 1) { S.D(xs(j), 330, "u", b, cs.has(b), !D); S.w([[xs(j), 250], [xs(j), 290]]); S.w([[xs(j), 370], [xs(j), 420]]); } });
      if (m === 6) [0, 1, 2].forEach((j) => { const y = 220 + j * 30; S.w([[60, y], [100, y]]); S.Lc(140, y, false, ""); S.w([[180, y], [xs(j), y]]); S.dot(xs(j), y); txt(c, "abc"[j], 44, y, { f: F(22, 800), c: "#7c3aed" }); });
      else { S.V(90, 300, "u_s", true); S.w([[90, 260], [90, 250], [100, 250]]); S.Lc(140, 250, false, "L_s"); S.w([[180, 250], [xs(0), 250]]); S.dot(xs(0), 250); if (m === 2) { S.w([[90, 340], [90, 380], [250, 380], [250, 270], [xs(1), 270], [xs(1), 250]]); S.dot(xs(1), 250); } else S.w([[90, 340], [90, 420], [xs(0), 420]]); }
      if (m === 6) txt(c, "L_s", 140, 196, { f: F(20, 800), a: "center" });
      const ld = X.p.load; let y = 90;
      if (ld !== "C") { const el = (ld === "R" ? [] : ["L"]).concat(["R"], ld === "RLE" ? ["E"] : []);
        el.forEach((e) => { const cy = y + 40; if (e === "L") S.Lc(640, cy, true, "L_d"); else if (e === "R") S.R(640, cy, true, `R ${X.p.R} Ом`); else S.V(640, cy, `E ${X.p.E} В`); y += 80; }); S.w([[640, y], [640, 420]]); }
      else { S.Cp(600, 255, true, `C ${X.p.C} мкФ`, true); S.R(700, 255, true, `R ${X.p.R}`); S.w([[600, 90], [700, 90], [700, 215]]); S.w([[600, 90], [600, 215]]); S.w([[600, 295], [600, 420], [700, 420], [700, 295]]); }
      if (r) { const yy = 480, rows = [[`U_d = ${nf(r.Ud, 1)} В (онол U_d0·cos α − ΔU_μ = ${nf(r.Ud0 * Math.cos((X.p.ctl === "thy" ? +X.p.al : 0) * D2R) - r.dUm, 1)} В)`, "#2563eb"], [`I_d = ${nf(r.Id, 2)} А · долгион ${nf(r.ripI, 2)} А · ${r.cont ? "тасралтгүй" : "тасалдалтай"} гүйдэл`, "#dc2626"],
        [`PF = ${nf(r.pf, 3)} · cos φ₁ = ${nf(r.dpf, 3)} · THD_i = ${nf(r.thdI, 1)} %`, "#7c3aed"], [`μ = ${nf(r.mu, 1)}° ${+X.p.al > 90 && X.p.ctl === "thy" ? "· γ = " + nf(r.gam, 1) + "°" : ""} · P = ${nf(r.P / 1000, 2)} кВт ${r.P < 0 ? "(инвертер: DC → AC)" : ""}`, "#0f172a"]];
        rows.forEach(([s, cc], i) => txt(c, s, 20, yy + i * 34, { f: F(21, 800), c: cc })); }
    });
  }
  function drawScope() {
    if (!r) return; const S = r.S, n = S.th.length, tt = (k) => k * 1e-5;
    if (fftV) { scope.draw({ spec: { pts: r.sp.a.map((a, h) => [h, a / Math.max(r.sp.a[1], 1e-9) * 100]).slice(1), xmax: 40, ymax: 100, xl: "i_a гармоник, % I₁" }, ch: [{ div: 0 }], meas: [[`THD_i ${nf(r.thdI, 1)} %`, "#22d3ee"], [`I₅ ${nf(r.sp.a[5] / Math.max(r.sp.a[1], 1e-9) * 100, 1)} % · I₇ ${nf(r.sp.a[7] / Math.max(r.sp.a[1], 1e-9) * 100, 1)} %`, "#22d3ee"], [`PF ${nf(r.pf, 3)}`, "#e2e8f0"], [`cos φ₁ ${nf(r.dpf, 3)}`, "#e2e8f0"]] }); return; }
    const pts = (a) => a.map((v, k) => [tt(k), v]), Vm = SQ2 * r.U * (r.m === 6 ? 1 : 1), Im = Math.max(0.1, mx(S.id), mx(S.ia.map(Math.abs)));
    scope.draw({ x0: 0, xdiv: 4e-3, ch: [{ pts: pts(S.vl), div: div125(Vm / 3), off: 0, u: "В" }, { pts: pts(S.id), div: div125(Im / 3), off: -3.5, u: "А" }, { pts: pts(S.va), div: div125(Vm / 3), off: 0, u: "В" }, { pts: pts(S.ia), div: div125(Im / 3), off: 0, u: "А" }],
      cur: [anim * 0.04, anim * 0.04], title: "u_d, i_d, u_a, i_a", run: true,
      meas: [[`U_d ${nf(r.Ud, 1)} В`, CHC[0]], [`I_d ${nf(r.Id, 2)} А`, CHC[1]], [`U_a ${nf(r.m === 6 ? r.U / SQ3 : r.U, 0)} В rms`, CHC[2]], [`I_a ${nf(r.Irms, 2)} А rms · î ${nf(r.ipk, 1)}`, CHC[3]]] });
  }
  function setChart() {
    const tp = RT[X.p.top], Ud0 = tp.m === 1 ? 0.45 * tp.U : tp.m === 2 ? 0.9 * tp.U : 1.35 * tp.U, a = [], b = [];
    for (let al = 0; al <= 180; al += 5) { a.push([al, Ud0 * Math.cos(al * D2R)]); if (tp.m > 1) b.push([al, al < (tp.m === 6 ? 60 : 0) ? Ud0 * Math.cos(al * D2R) : tp.m === 6 ? Ud0 * (1 + Math.cos((al + 60) * D2R)) : Ud0 * (1 + Math.cos(al * D2R)) / 2]); else b.push([al, Ud0 * (1 + Math.cos(al * D2R)) / 2]); }
    X.chartCfg({ x: "α, °", y: "U_d, В", type: "line", series: [{ n: "U_d0·cos α (тасралтгүй)", c: "#2563eb" }, { n: "R ачаалал (тасалдалтай)", c: "#94a3b8" }, { n: "Хэмжилт", c: "#dc2626" }], xr: [0, 180], yr: [-Ud0 * 1.05, Ud0 * 1.1], lines: [{ y: 0, c: "#64748b" }] });
    X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, alSw);
  }
  function meas(tag) {
    if (!r) sim(); const n = () => 1 + 0.005 * R.g();
    X.row([tag || RT[X.p.top].n, X.p.ctl === "thy" ? X.p.al : "0 (D)", X.p.load, nf(r.Ud * n(), 1), nf(r.Id * n(), 2), nf(r.ripI, 2), nf(r.mu, 1), nf(r.pf, 3), nf(r.dpf, 3), nf(r.thdI, 1)]);
    alSw.push([X.p.ctl === "thy" ? +X.p.al : 0, r.Ud]); X.plotSet(2, alSw);
  }
  function verdict() {
    const tp = RT[X.p.top], al = X.p.ctl === "thy" ? +X.p.al : 0;
    X.result(`<b>${tp.n}</b>, U = ${tp.U} В: U<sub>d0</sub> = ${nf(r.Ud0, 1)} В; α = ${al}° → U<sub>d</sub> = <b>${nf(r.Ud, 1)} В</b> (онол U<sub>d0</sub>cos α = ${nf(r.Ud0 * Math.cos(al * D2R), 1)} В, сэлгэлтийн уналт ΔU<sub>μ</sub> = ${tp.m === 6 ? 3 : 2}ωL<sub>s</sub>I<sub>d</sub>/π = ${nf(r.dUm, 1)} В, μ = ${nf(r.mu, 1)}°). ` +
      `${r.cont ? "Гүйдэл тасралтгүй." : "Гүйдэл тасалдалтай — U<sub>d</sub> cos α томьёоноос их."} Оролт: PF = ${nf(r.pf, 3)} = (I<sub>1</sub>/I)·cos φ<sub>1</sub> = ${nf(r.I1 / Math.max(r.Irms, 1e-9), 3)}·${nf(r.dpf, 3)}, THD<sub>i</sub> = ${nf(r.thdI, 1)} % (${tp.m === 6 ? "6k±1: 5, 7, 11, 13-р" : "сондгой"} гармоник). ` +
      `${X.p.load === "C" ? `Конденсатор: долгион ${nf(r.ripV, 1)} В pp (≈ I/(${tp.m === 1 ? "f" : tp.m === 2 ? "2f" : "6f"}·C) = ${nf(r.Id / ((tp.m === 1 ? 50 : tp.m === 2 ? 100 : 300) * +X.p.C * 1e-6), 1)} В), оргил гүйдэл ${nf(r.ipk, 1)} А (I<sub>d</sub>-ээс ${nf(r.ipk / Math.max(r.Id, 1e-3), 1)} дахин).` : ""}${r.P < 0 ? " <b>Инвертер горим</b>: P = " + nf(r.P / 1000, 2) + " кВт DC талаас сүлжээ рүү; γ = " + nf(r.gam, 1) + "°." : ""}`);
  }
  const I = {
    title: "Шулуутгагч хэлхээ: M1, B2, B6, тиристорын удирдлагын өнцөг α, сэлгэлтийн давхцал, шүүлтүүр, PF ба THD, инвертер горим",
    goal: "Нэг ба гурван фазын шулуутгагчийн гаралтын хүчдэл <b>U<sub>d</sub>(α)</b>-г хэмжиж U<sub>d</sub> = U<sub>d0</sub>·cos α − ΔU<sub>μ</sub> томьёотой харьцуулах; R / RL / RLE / C ачааллын долгионы хэлбэр, тасралтгүй ба тасалдалтай гүйдлийн горим, <b>сэлгэлтийн давхцал μ</b>-г судлах; багтаамжит шүүлтүүрийн долгионт байдал ба оргил гүйдлийг үнэлэх; сүлжээний гүйдлийн <b>спектр, THD, PF, cos φ<sub>1</sub></b>-г тодорхойлох; α > 90° үед <b>инвертер горим</b> ба сэлгэлтийн бүтэлгүйтлийг ажиглах.",
    kit: ["Гурван фазын трансформатор 400/230 В (тохируулах L_s)", "Тиристор/диодын гүүр (6 × 50 А) радиатортой", "Асаах импульсийн блок (α 0–180°)", "Ачаалал: резистор, дроссель 50 мГн, тогтмол гүйдлийн хөдөлгүүр, конденсатор 100–4700 мкФ", "Тоон осциллограф, дифференциал зонд, гүйдлийн хавчаар", "Чадлын анализатор (THD, PF)"],
    theory: "<p><b>Удирдлагагүй:</b> U<sub>d0</sub> = 0.45U (M1), 0.9U (B2), <b>1.35U<sub>ш</sub></b> (B6). <b>Удирдлагатай</b> (тасралтгүй гүйдэл): U<sub>dα</sub> = U<sub>d0</sub>·cos α; R ачаалалд (тасалдалтай) B2: U<sub>d</sub> = 0.45U(1 + cos α), B6: α > 60° үед U<sub>d</sub> = 1.35U[1 + cos(α + 60°)].</p>" +
      "<p><b>Сэлгэлт:</b> L<sub>s</sub>-ийн улмаас гүйдэл нэг тиристороос нөгөөд μ өнцгийн хугацаанд шилжинэ: cos α − cos(α+μ) = 2ωL<sub>s</sub>I<sub>d</sub>/(√2U<sub>ш</sub>) (B6); ΔU<sub>μ</sub> = 3ωL<sub>s</sub>I<sub>d</sub>/π (B6), 2ωL<sub>s</sub>I<sub>d</sub>/π (B2).</p>" +
      "<p><b>Оролтын гүйдэл:</b> B6-д h = 6k ± 1, I<sub>h</sub> ≈ I<sub>1</sub>/h; THD<sub>i</sub> ≈ 31 % (тэгш өнцөгт); PF = (I<sub>1</sub>/I)·cos φ<sub>1</sub>, cos φ<sub>1</sub> ≈ cos(α + μ/2); 0.955·cos α (B6, μ = 0). <b>Багтаамжит шүүлтүүр:</b> ΔU ≈ I<sub>d</sub>/(f<sub>p</sub>·C), гүйдэл оргилд импульс хэлбэртэй (PF ≈ 0.5–0.7).</p>" +
      "<p><b>Инвертер горим:</b> α > 90°, E < 0 (эх үүсвэр) → U<sub>d</sub> < 0, P = U<sub>d</sub>I<sub>d</sub> < 0 — энерги сүлжээ рүү. Унтрах өнцөг γ = 180° − α − μ ≥ γ<sub>min</sub> (тиристорын t<sub>q</sub>) байх ёстой, үгүй бол <b>сэлгэлтийн бүтэлгүйтэл</b> (богино залгаа).</p>",
    safety: "Сүлжээний хүчдэл (230/400 В)! Хэлхээг тэжээлгүй үед угсарна; осциллографт зөвхөн дифференциал зонд. Конденсатор цэнэгтэй үлдэнэ — гоожуулж шалгана. Инвертер горимд хөдөлгүүрийн эргэлтийг хязгаарлах.",
    steps: ["Топологи, ачааллыг сонгож удирдлагагүй (диод) U_d0-г хэмжинэ", "Тиристор горимд α-г өөрчилж U_d(α)-г бүртгэнэ (α цуврал)", "R ба RL ачааллын тасалдалтай/тасралтгүй гүйдлийг харьцуулна", "L_s-ийг ихэсгэж сэлгэлтийн давхцал μ, ΔU_μ-г хэмжинэ", "Багтаамжит шүүлтүүрийн долгионт байдал, оргил гүйдлийг хэмжинэ", "Оролтын гүйдлийн спектр, THD, PF-г тодорхойлно", "RLE (E < 0), α > 90° — инвертер горимыг туршина"],
    params: [
      { k: "top", n: "Топологи", opts: [["m1", "1ф хагас долгион (M1)"], ["b2", "1ф гүүр (B2)"], ["b6", "3ф гүүр (B6)"]], v: "b6" },
      { k: "ctl", n: "Хавхлага", opts: [["thy", "Тиристор (удирдлагатай)"], ["dio", "Диод (удирдлагагүй)"]], v: "thy" },
      { k: "al", n: "Удирдлагын өнцөг α", u: "°", min: 0, max: 170, step: 1, v: 30 },
      { k: "load", n: "Ачаалал", opts: [["R", "R"], ["RL", "RL (L_d 50 мГн)"], ["RLE", "RLE (хөдөлгүүр)"], ["C", "C шүүлтүүр + R"]], v: "RL" },
      { k: "R", n: "Ачааллын эсэргүүцэл R", u: "Ом", min: 2, max: 200, step: 1, v: 20 },
      { k: "Ls", n: "Сүлжээний индуктив L_s (фаз)", u: "мГн", min: 0, max: 5, step: 0.1, v: 0.5 },
      { k: "C", n: "Шүүлтүүрийн C", u: "мкФ", min: 100, max: 4700, step: 100, v: 1000 },
      { k: "E", n: "Эсрэг ЭХХ E (RLE)", u: "В", min: -500, max: 500, step: 10, v: 200 },
    ],
    actions: [{ k: "meas", n: "Хэмжих (бүртгэх)", icon: "rec", pri: true }, { k: "sweep", n: "α цуврал (0…165°)", icon: "timer" }, { k: "fft", n: "Осциллограф: долгион ↔ FFT", icon: "search" }, { k: "inv", n: "Инвертер горимын жишээ", icon: "reset" }, { k: "flt", n: "Гэмтэл оруулах", icon: "zap" }],
    chart: { x: "α, °", y: "U_d, В", type: "line", series: [{ n: "U_d" }] },
    cols: ["Топологи", "α, °", "Ачаалал", "U_d, В", "I_d, А", "ΔI_d, А", "μ, °", "PF", "cos φ₁", "THD_i, %"],
    view: { pos: [0.2, 6.6, 12.6], target: [0, 1.5, -0.5] },
    reset() { alSw = []; fftV = false; flt = 0; X.result(null); pend = true; setChart(); show(); },
    onParam(k) { if (k === "top" || k === "ctl" || k === "load") { alSw = []; if (k === "load" && X.p.load === "C") X.step(4); } if (k === "Ls") X.step(3); if (k === "ctl" && X.p.ctl === "dio") X.note("Диод: α = 0 (байгалийн сэлгэлтийн цэгт) — α параметр нөлөөгүй."); pend = true; pendT = 0; show(); setChart(); dirty = true; },
    onAction(k) {
      if (k === "meas") { if (pend) sim(); meas(); verdict(); X.step(0); if (X.p.load === "R" || X.p.load === "RL") X.step(2); }
      else if (k === "sweep") { if (X.p.ctl !== "thy") X.setParam("ctl", "thy"); const a0 = +X.p.al; alSw = []; for (let a = 0; a <= 165; a += 15) { X.setParam("al", a); sim(); meas(`α ${a}°`); } X.setParam("al", a0); sim(); X.step(1); verdict(); setChart(); }
      else if (k === "fft") { fftV = !fftV; X.step(5); }
      else if (k === "inv") { X.setParam("top", "b6"); X.setParam("ctl", "thy"); X.setParam("load", "RLE"); X.setParam("E", -450); X.setParam("al", 140); X.setParam("R", 2); show(); sim(); meas("Инвертер"); X.step(6); verdict(); X.note(`α = 140°, E = −450 В: U_d = ${nf(r.Ud, 0)} В, P = ${nf(r.P / 1000, 2)} кВт → сүлжээ рүү. E-г −540 В, α-г 165° хүртэл өсгөж L_s-ийг 3 мГн болговол (γ < γ_min ≈ 8°) сэлгэлт бүтэлгүйтнэ.`); }
      else if (k === "flt") { flt = (flt + 1) % 3; X.note(["Гэмтэлгүй.", "Гэмтэл: T1-ийн асаах импульс тасарсан — U_d-д импульс дутна, гармоник (тэгш эрэмбэ) гарна.", "Гэмтэл: шүүлтүүрийн конденсатор хатсан (C × 0.2) — долгион өснө."][flt], flt > 0); pend = true; }
      dirty = true;
    },
    tick(dt) {
      if (pend) { pendT += dt; if (pendT > 0.12 || !r) sim(); }
      anim = (anim + dt * 0.25) % 1;
      if (r) { const cs = conducting(); thy.forEach((t, k) => (t.material.emissiveIntensity = cs.has(k < 3 ? TUP[k] : TLO[k - 3]) ? 1.6 : 0)); rb.heat(clamp(r.Id * r.Id * +X.p.R / 20000, 0, 1)); mot.children[1].rotation.x += X.p.load === "RLE" ? dt * clamp(+X.p.E / 40, -12, 12) : 0; key.rotation.x = mot.children[1].rotation.x;
        acP.set(r.Irms > 0.05, 0.5); dcP.set(Math.abs(r.Id) > 0.05, 0.25 * Math.sign(r.Id) * clamp(Math.abs(r.Id) / 10, 0.3, 2)); acP.tick(dt); dcP.tick(dt); }
      if (gT(dt) || dirty) { dirty = false; drawScope(); drawPanel(); if (!r) return;
        setL(fire.scr, X.p.ctl === "thy" ? [`α = ${X.p.al}°`, flt === 1 ? "T1 ИМПУЛЬСГҮЙ" : "СИНХРОН OK"] : ["ДИОД", "α = 0°"]);
        setL(pw.scr, [`Ud ${nf(r.Ud, 1)}V Id ${nf(r.Id, 1)}A`, `PF ${nf(r.pf, 3)} THD ${nf(r.thdI, 1)}%`, `P ${nf(r.P / 1000, 2)} kW`]);
        setL(lbl, `U_d ${nf(r.Ud, 0)} В · I_d ${nf(r.Id, 1)} А${r.P < 0 ? " · ИНВЕРТЕР" : ""}`); }
    },
    read() {
      if (!r) return [];
      const al = X.p.ctl === "thy" ? +X.p.al : 0;
      return [["Топологи", RT[X.p.top].n], ["U_d0 (онол)", nf(r.Ud0, 1), "В"], ["U_d (хэмжсэн)", nf(r.Ud, 1), "В"], ["U_d0·cos α − ΔU_μ", nf(r.Ud0 * Math.cos(al * D2R) - r.dUm, 1), "В"], ["I_d / долгион", `${nf(r.Id, 2)} / ${nf(r.ripI, 2)} А`],
        ["Гүйдлийн горим", r.cont ? "тасралтгүй" : "тасалдалтай"], ["Давхцал μ / γ", `${nf(r.mu, 1)}° / ${al > 90 ? nf(r.gam, 1) + "°" : "—"}`], ["I_a rms / I₁ / оргил", `${nf(r.Irms, 2)} / ${nf(r.I1, 2)} / ${nf(r.ipk, 1)} А`], ["PF / cos φ₁", `${nf(r.pf, 3)} / ${nf(r.dpf, 3)}`], ["THD_i", nf(r.thdI, 1), "%"],
        ["P (идэвхтэй)", nf(r.P / 1000, 3), "кВт"], ["Ачааллын хүчдэлийн долгион", nf(r.ripV, 1), "В pp"], ["Тиристорын дундаж гүйдэл", nf(r.Ithy, 2), "А"]];
    },
    busy: () => false,
    snap: () => ({ alSw, fftV, flt }),
    load(s) { if (!s) return; alSw = Array.isArray(s.alSw) ? s.alSw : []; fftV = !!s.fftV; flt = clamp(s.flt | 0, 0, 2); pend = true; setChart(); show(); },
  };
  shadow(xf); shadow(bridge);
  return I;
};

/* ============================ dcdc — buck / boost / buck-boost: сэлгүүрийн загвар бодит хугацаанд ============================ */
// Төлөв: i_L, u_C; сэлгүүр — хөрөөн тээгчтэй PWM (үе бүрт 200 алхам); диод: i_L ≤ 0 бол хаагдана (DCM).
// Бодит элемент: r_L 0.08 Ом, R_on 0.05 Ом, U_F 0.5 В, ESR 0.05 Ом. Хаалттай давталт — үе бүрт дискрет PI (Ki ∝ 1/K_v, K_v = ∂U_o/∂D).
const DCT = { buck: { n: "Buck (бууруулагч)", M: (d) => d, Kc: (d) => 1 - d }, boost: { n: "Boost (өсгөгч)", M: (d) => 1 / (1 - d), Kc: (d) => d * (1 - d) ** 2 }, bb: { n: "Buck-boost (урвуулагч)", M: (d) => d / (1 - d), Kc: (d) => (1 - d) ** 2 } };
const etaS = (s) => Math.min(99.9, s.Pout / Math.max(s.Pin || 0, 1e-9) * 100);
function dcState() { return { i: 0, v: 0, t: 0, ph: 0, d: 0.05, xi: 0, Pin: 0, Pout: 0, n: 0, imax: -1e9, imin: 1e9, vmax: -1e9, vmin: 1e9, vs: 0, dcm: false, buf: [], last: null, sat: false }; }
// n алхам (h = T_s/200) урагшлуулна; p — {top, Vin, D, fs, L, C, R, real, cl, Vref, flt}
function dcStep(st, p, steps, rec) {
  const Ts = 1 / p.fs, h = Ts / 200, rl = p.real ? 0.08 : 0, ron = p.real ? 0.05 : 0, VF = p.real ? 0.5 : 0, C = p.C * (p.flt === 1 ? 0.3 : 1), esr = p.flt === 1 ? 0.5 : p.real ? 0.05 : 0.002, R = p.R;
  const Leff = (i) => p.flt === 2 ? p.L * (0.15 + 0.85 / (1 + (Math.abs(i) / 3) ** 6)) : p.L;
  for (let k = 0; k < steps; k++) {
    if (st.ph === 0) { // үеийн эхэнд: хэмжилт, удирдлага
      if (st.n > 0) { st.last = { vo: st.vs / st.n, Pin: st.Pin / st.n, Pout: st.Pout / st.n, imax: st.imax, imin: st.imin, vmax: st.vmax, vmin: st.vmin, dcm: st.dcm, d: st.d }; }
      if (p.cl) { const vo = st.last ? st.last.vo : st.v, e = p.Vref - vo, dd = clamp(st.d, 0.05, 0.9), Kv = p.top === "buck" ? p.Vin : p.Vin / (1 - dd) ** 2, Ki = TAU * 120 / Math.max(Kv, 1), Kp = 0.15 / Math.max(Kv, 1);
        const u = Kp * e + st.xi; st.d = clamp(u, 0.02, 0.9); st.sat = u !== st.d; if (!st.sat || (u > 0.9 ? e < 0 : e > 0)) st.xi += Ki * e * Ts; st.xi = clamp(st.xi, -0.1, 1); }
      else st.d = p.D;
      st.n = 0; st.vs = 0; st.Pin = 0; st.Pout = 0; st.imax = -1e9; st.imin = 1e9; st.vmax = -1e9; st.vmin = 1e9; st.dcm = false;
    }
    const on = st.ph < st.d * 200, i = st.i, L = Leff(i), cd = !on && i > 0, bk = p.top === "buck";
    const ic = bk ? i : cd ? i : 0, iin = on ? i : bk ? 0 : p.top === "boost" ? i : 0, vo = (st.v + esr * ic) / (1 + esr / R);
    let vL = 0;
    if (on) vL = p.Vin - i * (ron + rl) - (bk ? vo : 0);
    else if (cd) vL = (p.top === "boost" ? p.Vin : 0) - VF - i * rl - vo;
    const vsw = bk ? (on ? p.Vin : cd ? -VF : vo) : p.top === "boost" ? (on ? 0 : cd ? vo + VF : p.Vin) : (on ? p.Vin : cd ? -(vo + VF) : 0);
    st.i = i + h * vL / L; if (st.i < 0) { st.i = 0; if (!on) st.dcm = true; } if (!on && i <= 0) st.dcm = true;
    st.v += h * (ic - vo / R) / C;
    st.vs += vo; st.n++; st.Pin += p.Vin * iin; st.Pout += vo * vo / R; if (st.i > st.imax) st.imax = st.i; if (st.i < st.imin) st.imin = st.i; if (vo > st.vmax) st.vmax = vo; if (vo < st.vmin) st.vmin = vo;
    if (rec) { st.buf.push([st.t, on ? 1 : 0, vo, st.i, vsw]); if (st.buf.length > 2400) st.buf.splice(0, st.buf.length - 1200); }
    st.t += h; st.ph = (st.ph + 1) % 200;
    if (!Number.isFinite(st.i) || !Number.isFinite(st.v)) { st.i = 0; st.v = 0; }
  }
  return st;
}
// тогтворжсон үзүүлэлт: 4τ хүртэл хурдан гүйлгэнэ
function dcSteady(p) { const st = dcState(), M = DCT[p.top].M(p.cl ? 0.5 : p.D); st.v = p.cl ? p.Vref : 0.9 * p.Vin * Math.min(M, 6); st.i = Math.max(0, st.v / p.R * (p.top === "buck" ? 1 : 1 + M)); st.d = st.xi = p.D;
  const tau = Math.max(3 * p.R * p.C, 20 * TAU * Math.sqrt(p.L * p.C), 2e-3); dcStep(st, p, Math.min(160000, Math.ceil(tau * p.fs) * 200)); dcStep(st, p, 200); return st.last; }

ME.dcdc = (X) => {
  const R = rng(1717), gT = gate(8);
  let st = dcState(), stepOn = false, cm = "roll", md = [], flt = 0, dirty = true, tPlot = 0, lastPl = -1;
  const P = () => ({ top: X.p.top, Vin: +X.p.Vin, D: +X.p.D, fs: +X.p.fs * 1e3, L: +X.p.L * 1e-6, C: +X.p.C * 1e-6, R: +X.p.R * (stepOn ? 0.5 : 1), real: !!X.p.real, cl: !!X.p.cl, Vref: +X.p.Vref, flt });
  const theo = () => { const p = P(), d = p.cl && st.last ? st.last.d : p.D, M = DCT[p.top].M(d), K = 2 * p.L / (p.R * (1 / p.fs)), Kc = DCT[p.top].Kc(d), Vo = p.Vin * M;
    const Io = Vo / p.R, Iin = Vo * Io / p.Vin, IL = p.top === "buck" ? Io : Io / (1 - d), dI = (p.top === "buck" ? (p.Vin - Vo) * d : p.Vin * d) / (p.L * p.fs);
    const dV = p.top === "buck" ? dI / (8 * p.fs * p.C) : Io * d / (p.fs * p.C), Lc = DCT[p.top].Kc(d) * p.R / (2 * p.fs);
    return { d, M, K, Kc, Vo, Io, IL, dI, dV, Lc, ccm: K > Kc, Iin }; };
  /* ---------------- 3D ---------------- */
  const { scope, pan } = rig(X, { sx: -3.4, px: 3.3 });
  const board = pcb(X, 4.4, 2.4); X.add(board, -0.6, 0.04, 1.2); X.tag(board.children[0], "DC-DC хувиргагчийн хавтан (сольж болох L, C, топологийн холбогч)");
  const q1 = to247(X, "MOSFET", 0.9); q1.g.position.set(-1.6, 0.55, 0.5); board.add(q1.g); X.tag(q1.body, "Сэлгүүр S — MOSFET (R_on 50 мОм)");
  const hsq = heatsink(X, 0.9, 0.4, 0.6, 7); hsq.position.set(-1.6, 0.04, 0.15); board.add(hsq);
  const d1 = to247(X, "SBD", 0.75); d1.g.position.set(-0.6, 0.5, 0.5); board.add(d1.g); X.tag(d1.body, "Шоттки диод D (U_F 0.5 В)");
  const ind = toroid(X, 0.5, 0.18, "#6b7280", 24); ind.rotation.x = -Math.PI / 2; ind.position.set(0.6, 0.27, -0.2); board.add(ind); X.tag(ind.children[0], "Хүчний ороомог L (нунтаг цөм, I_sat)");
  const indM = ind.children[0].material;
  const cout = [0, 1].map((i) => { const c = ecap(X, 0.24, 0.75, "#1e3a8a", "C"); c.position.set(1.5 + i * 0.55, 0.0, 0.3); board.add(c); X.tag(c.children[0], "Гаралтын конденсатор C (ESR)"); return c; });
  const cin = ecap(X, 0.2, 0.6, "#065f46", "Cin"); cin.position.set(-1.9, 0.0, -0.6); board.add(cin);
  const ctrl = pcb(X, 1.0, 0.7, "#1e3a8a"); ctrl.position.set(-0.4, 0.25, -0.6); board.add(ctrl); X.tag(ctrl.children[0], "PWM удирдлагын хавтан (PI давталт, U_ref)");
  const ledC = lamp(X, "#22c55e", 0.06); ledC.g.rotation.x = -Math.PI / 2; ledC.g.position.set(-0.4, 0.34, -0.6); board.add(ledC.g);
  const ld = X.device({ w: 2.0, h: 1.3, d: 2.0, color: "#e5e7eb", screen: { w: 1.5, h: 0.5, bg: "#0b1220", fg: "#fbbf24", px: 256 }, knobs: [[0.6, 0.3]], label: "ЦАХ. АЧААЛАЛ" }); X.add(ld.g, 4.6, 0.04, 1.5, -0.35); X.tag(ld.g.children[0], "Электрон ачаалал (тогтмол R горим, үсрэлт)");
  const ps = psu3D(X); X.add(ps.g, 6.5, 0.04, -1.2, -0.55);
  probe(X, scope, 0, [-0.9, 0.8, 0.9]); probe(X, scope, 1, [1.2, 0.9, 1.6]); probe(X, scope, 2, [0.0, 0.6, 1.0]); probe(X, scope, 3, [-1.2, 0.7, 1.4]);
  X.wire([3.6, 0.5, 1.4], [1.6, 0.5, 1.6], "#dc2626", { sag: 0.2, r: 0.035 }); X.wire([5.6, 0.3, -0.8], [-2.6, 0.4, 0.7], "#dc2626", { sag: 0.3, r: 0.035 });
  const pOn = pulses(X, [[-2.4, 0.5, 0.6], [-1.6, 0.9, 1.0], [0.0, 0.6, 1.0], [1.4, 0.7, 1.4], [1.8, 0.7, 1.6]], 16, 0.06, "#4ade80"); X.g.add(pOn.mesh);
  const pOff = pulses(X, [[-1.0, 0.4, 1.7], [-0.6, 0.8, 1.6], [0.0, 0.6, 1.0], [1.4, 0.7, 1.4]], 12, 0.06, "#fde047"); X.g.add(pOff.mesh);
  const lbl = X.label("", [0.0, 1.6, 2.2]);
  function drawPanel() {
    const t = theo(), p = P(), s = st.last;
    pan.draw((c, W, H) => {
      const S = sch(c), on = (st.t * p.fs * 0.0) % 1 < 0, ph = (performance.now() / 900) % 1 < (s ? s.d : p.D);
      txt(c, `${DCT[p.top].n}: M = ${p.top === "buck" ? "D" : p.top === "boost" ? "1/(1−D)" : "−D/(1−D)"}`, 20, 28, { f: F(24, 800) });
      S.V(60, 230, "U_in");
      if (p.top === "buck") { S.w([[60, 190], [60, 110], [100, 110]]); S.Q(140, 110, "sw", ph, "S"); S.w([[140, 70], [100, 70], [100, 110]].slice(0, 0)); S.w([[100, 110], [120, 110]]);
        c.save(); c.translate(140, 110); c.rotate(-Math.PI / 2); c.translate(-140, -110); S.Q(140, 110, "sw", ph, ""); c.restore(); S.w([[180, 110], [220, 110]]); S.dot(220, 110); S.D(220, 200, "u", "D", !ph && (s?.imin ?? 1) >= 0); S.w([[220, 110], [220, 160]]); S.w([[220, 240], [220, 330]]);
        S.Lc(270, 110, false, "L"); S.w([[310, 110], [360, 110]]); }
      else if (p.top === "boost") { S.w([[60, 190], [60, 110], [100, 110]]); S.Lc(140, 110, false, "L"); S.w([[180, 110], [220, 110]]); S.dot(220, 110); S.Q(220, 200, "sw", ph, "S"); S.w([[220, 110], [220, 160]]); S.w([[220, 240], [220, 330]]); S.D(270, 110, "r", "D", !ph); S.w([[310, 110], [360, 110]]); }
      else { S.w([[60, 190], [60, 110], [100, 110]]); c.save(); c.translate(140, 110); c.rotate(-Math.PI / 2); c.translate(-140, -110); S.Q(140, 110, "sw", ph, ""); c.restore(); txt(c, "S", 140, 80, { f: F(20, 800), c: ph ? "#16a34a" : "#0f172a", a: "center" }); S.w([[180, 110], [220, 110]]); S.dot(220, 110); S.Lc(220, 200, true, "L"); S.w([[220, 110], [220, 160]]); S.w([[220, 240], [220, 330]]); S.D(270, 110, "l", "D", !ph); S.w([[310, 110], [360, 110]]); }
      S.Cp(360, 200, true, "C", true); S.w([[360, 110], [360, 160]]); S.w([[360, 240], [360, 330]]); S.w([[360, 110], [450, 110], [450, 160]]); S.R(450, 200, true, `R ${nf(p.R, 1)} Ом`); S.w([[450, 240], [450, 330]]); S.w([[60, 270], [60, 330], [450, 330]]);
      txt(c, p.top === "bb" ? "U_o < 0" : "U_o", 470, 110, { f: F(20, 800), c: "#2563eb" });
      // CCM/DCM хил: K = 2L/(R·T_s) ба K_crit(D)
      const pts = []; for (let d = 0.01; d <= 0.99; d += 0.02) pts.push([d, DCT[p.top].Kc(d)]);
      gplot(c, 560, 60, 450, 330, [{ pts, c: "#dc2626", w: 3 }, { pts: [[t.d, t.K]], c: t.ccm ? "#16a34a" : "#ea580c", line: false, dots: 9 }], { xr: [0, 1], yr: [0, Math.max(1.1, Math.min(4, t.K * 1.2))], xl: "D", yl: "K = 2L/(R·T_s)", fs: 16,
        over: (sx, sy) => { txt(c, "CCM", sx(0.5), sy(Math.max(1.1, Math.min(4, t.K * 1.2)) * 0.85), { f: F(20, 800), c: "#16a34a", a: "center" }); txt(c, "DCM", sx(0.5), sy(0.08), { f: F(20, 800), c: "#ea580c", a: "center" }); txt(c, "K_crit(D)", sx(0.75), sy(DCT[p.top].Kc(0.75)) - 14, { f: F(16, 800), c: "#dc2626" }); } });
      const rows = s ? [[`U_o = ${nf(p.top === "bb" ? -s.vo : s.vo, 2)} В (онол ${nf(p.top === "bb" ? -t.Vo : t.Vo, 2)} В) · D = ${nf(s.d, 3)}`, "#2563eb"], [`ΔI_L = ${nf(s.imax - s.imin, 3)} А (онол ${nf(t.dI, 3)}) · ${s.dcm ? "DCM" : "CCM"}`, "#dc2626"], [`ΔU_o = ${nf((s.vmax - s.vmin) * 1e3, 1)} мВ (онол ${nf(t.dV * 1e3, 1)}) · L_crit = ${nf(t.Lc * 1e6, 1)} мкГн`, "#7c3aed"], [`η = ${nf(etaS(s), 1)} % · P_o = ${nf(s.Pout, 1)} Вт${p.cl ? " · PI: U_ref " + p.Vref + " В" : ""}`, "#0f172a"]] : [];
      rows.forEach(([s2, cc], i) => txt(c, s2, 20, 420 + i * 36, { f: F(21, 800), c: cc }));
    });
  }
  function drawScope() {
    const b = st.buf; if (b.length < 10) return; const p = P(), Ts = 1 / p.fs, t1 = b[b.length - 1][0], t0 = t1 - 4 * Ts, sel = b.filter((q) => q[0] >= t0), s = st.last || { vo: 0 };
    const vo = s.vo, vpp = Math.max(1e-3, (s.vmax ?? vo) - (s.vmin ?? vo)), iM = Math.max(0.05, ...sel.map((q) => Math.abs(q[3]))), vsM = Math.max(1, ...sel.map((q) => Math.abs(q[4])));
    scope.draw({ x0: t0, xdiv: 0.4 * Ts, ch: [{ pts: sel.map((q) => [q[0], q[1] * 5]), div: 5, off: 2.6, u: "В" }, { pts: sel.map((q) => [q[0], (q[2] - vo) * 1e3]), div: div125(vpp * 1e3 / 3), off: 0.8, u: "мВ" }, { pts: sel.map((q) => [q[0], q[3]]), div: div125(iM / 2.5), off: -3.6, u: "А" }, { pts: sel.map((q) => [q[0], q[4]]), div: div125(vsM / 2.5), off: -1.2, u: "В" }],
      title: "AC: u_o", run: true, meas: [[`f_s ${fHz(p.fs)} · D ${nf(s.d ?? p.D, 3)}`, CHC[0]], [`U_o ${nf(p.top === "bb" ? -vo : vo, 3)} В · ΔU ${nf(vpp * 1e3, 1)} мВ`, CHC[1]], [`I_L ${nf(s.imin, 2)}…${nf(s.imax, 2)} А`, CHC[2]], [`${s.dcm ? "DCM" : "CCM"}  η ${nf(etaS(s), 1)} %`, CHC[3]]] });
  }
  function setChart() {
    const p = P();
    if (cm === "md") { const a = [], b = []; for (let d = 0.05; d <= 0.951; d += 0.01) { a.push([d, DCT[p.top].M(d)]); const rl = 0.13, Rr = p.R, ad = p.top === "buck" ? d / (1 + rl / Rr) : (DCT[p.top].M(d)) / (1 + rl / (Rr * (1 - d) ** 2)); b.push([d, ad]); }
      X.chartCfg({ x: "D", y: "M = |U_o|/U_in", type: "line", series: [{ n: "Идеал", c: "#2563eb" }, { n: "Бодит (r_L, R_on)", c: "#16a34a" }, { n: "Хэмжилт", c: "#dc2626" }], xr: [0, 1], yr: [0, p.top === "buck" ? 1.1 : 8], lines: [] }); X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, md); }
    else { X.chartCfg({ x: "t, мс", y: "U_o, В · I_L, А", type: "line", series: [{ n: "U_o (дундаж)", c: "#2563eb" }, { n: "I_L (дундаж)", c: "#dc2626" }, { n: "D × 10", c: "#16a34a" }], xr: null, yr: null, lines: p.cl ? [{ y: p.Vref, n: "U_ref", c: "#64748b" }] : [] }); lastPl = -1; }
  }
  function restart() { st = dcState(); tPlot = 0; lastPl = -1; if (cm === "roll") setChart(); }
  function rec(tag) {
    const p = P(), s = dcSteady(p), t = theo(), n = () => 1 + 0.003 * R.g();
    X.row([tag || DCT[p.top].n, nf(s.d, 3), nf(p.fs / 1e3, 0), nf(p.L * 1e6, 0), nf((p.top === "bb" ? -s.vo : s.vo) * n(), 3), nf(t.Vin ?? p.Vin * t.M, 2), nf(s.imax - s.imin, 3), nf((s.vmax - s.vmin) * 1e3, 1), s.dcm ? "DCM" : "CCM", nf(etaS(s), 1)]);
    return s;
  }
  function verdict() {
    const p = P(), t = theo(), s = st.last || dcSteady(p);
    X.result(`<b>${DCT[p.top].n}</b>, U<sub>in</sub> = ${p.Vin} В, D = ${nf(t.d, 3)}, f<sub>s</sub> = ${fHz(p.fs)}: U<sub>o</sub> = <b>${nf(p.top === "bb" ? -s.vo : s.vo, 2)} В</b> (идеал ${nf(p.top === "bb" ? -t.Vo : t.Vo, 2)} В${p.real ? ", бодит элементийн алдагдлаар бага" : ""}). ` +
      `ΔI<sub>L</sub> = ${nf(s.imax - s.imin, 3)} А, ΔU<sub>o</sub> = ${nf((s.vmax - s.vmin) * 1e3, 1)} мВ. K = 2L/(RT<sub>s</sub>) = ${nf(t.K, 2)} ${t.ccm ? ">" : "<"} K<sub>crit</sub> = ${nf(t.Kc, 3)} → <b>${s.dcm ? "DCM" : "CCM"}</b> (L<sub>crit</sub> = ${nf(t.Lc * 1e6, 1)} мкГн). η = ${nf(etaS(s), 1)} %.` +
      `${p.top !== "buck" && p.real && t.d > 0.8 ? " Boost-ийн бодит өсгөлт D → 1 үед r<sub>L</sub>-ээс болж хязгаарлагдана: M<sub>max</sub> ≈ ½·√(R/r<sub>L</sub>) = " + nf(0.5 * Math.sqrt(p.R / 0.13), 1) + "." : ""}`);
  }
  const I = {
    title: "DC-DC хувиргагч: buck, boost, buck-boost — CCM/DCM, долгионт байдал, L ба C сонголт, хаалттай давталт, ачааллын үсрэлт",
    goal: "Buck, boost, buck-boost хувиргагчийн <b>хувиргалтын коэффициент M(D)</b>-г хэмжиж идеал ба бодит (r<sub>L</sub>, R<sub>on</sub>, U<sub>F</sub>) загвартай харьцуулах; индукторын гүйдлийн ба гаралтын хүчдэлийн <b>долгионт байдал</b>-ыг осциллограмаас тодорхойлж L, C, f<sub>s</sub>-ийн нөлөөг судлах; <b>CCM/DCM</b> хил (L<sub>crit</sub>)-ийг олох; хүчдэлийн <b>PI давталт</b>ыг асааж ачааллын үсрэлтийн хариуг (давалт, тогтворжих хугацаа) хэмжих; L-ийн ханалт, конденсаторын хуучралын нөлөөг шалгах.",
    kit: ["DC-DC хувиргагчийн сургалтын хавтан (MOSFET, Шоттки диод, сольж болох L 5–500 мкГн, C 10–1000 мкФ)", "PWM удирдлагын хавтан (10–200 кГц, PI давталт)", "Тэжээлийн блок 0–60 В / 10 А", "Электрон ачаалал (R горим, үсрэлт)", "Тоон осциллограф, гүйдлийн зонд"],
    theory: "<p><b>CCM тэнцвэр</b> (вольт-секунд): buck U<sub>o</sub> = D·U<sub>in</sub>; boost U<sub>o</sub> = U<sub>in</sub>/(1−D); buck-boost U<sub>o</sub> = −D·U<sub>in</sub>/(1−D).</p>" +
      "<p><b>Долгион:</b> buck ΔI<sub>L</sub> = (U<sub>in</sub> − U<sub>o</sub>)·D/(L·f<sub>s</sub>), ΔU<sub>o</sub> = ΔI<sub>L</sub>/(8·f<sub>s</sub>·C) (+ ESR·ΔI); boost/buck-boost ΔI<sub>L</sub> = U<sub>in</sub>·D/(L·f<sub>s</sub>), ΔU<sub>o</sub> = I<sub>o</sub>·D/(f<sub>s</sub>·C).</p>" +
      "<p><b>CCM/DCM хил:</b> K = 2L/(R·T<sub>s</sub>) > K<sub>crit</sub>(D): buck 1−D, boost D(1−D)², buck-boost (1−D)². L<sub>crit</sub> = K<sub>crit</sub>·R/(2f<sub>s</sub>). DCM-д U<sub>o</sub> ачааллаас хамаарна (buck: M = 2/(1+√(1+4K/D²))).</p>" +
      "<p><b>Бодит элемент:</b> boost M = 1/(1−D)·1/(1 + r<sub>L</sub>/(R(1−D)²)) — D → 1 үед M буурна (хамгийн их ≈ ½√(R/r<sub>L</sub>)). <b>Хаалттай давталт:</b> d = K<sub>p</sub>·e + K<sub>i</sub>∫e dt, e = U<sub>ref</sub> − U<sub>o</sub>; ачааллын үсрэлтэд давалт ба сэргэх хугацаа; boost-ийн баруун хагас хавтгайн тэг ω<sub>RHP</sub> = R(1−D)²/L давталтын зурвасыг хязгаарлана.</p>",
    safety: "Тэжээлийн хүчдэл ≤ 60 В. Boost-ийг ачаалалгүй хаалтгүй давталтад ажиллуулбал гаралтын хүчдэл хязгааргүй өснө — конденсаторын хүчдэлийн нөөцийг шалгах. Ороомог, MOSFET халж болно.",
    steps: ["Топологи сонгож D-г өөрчлөн M(D)-г хэмжинэ", "ΔI_L ба ΔU_o-г осциллограмаас хэмжиж онолтой харьцуулна", "L эсвэл R-г өөрчилж CCM/DCM хилийг (L_crit) олно", "Бодит элементийн алдагдлын нөлөөг (boost, D → 1) шалгана", "PI давталтыг асааж U_ref-г барина", "Ачааллын үсрэлт хийж хариуг ажиглана", "Гэмтэл (L ханалт, C хуучирсан)-ийн нөлөөг шалгана"],
    params: [
      { k: "top", n: "Топологи", opts: [["buck", "Buck"], ["boost", "Boost"], ["bb", "Buck-boost"]], v: "buck" },
      { k: "Vin", n: "Оролтын хүчдэл U_in", u: "В", min: 5, max: 48, step: 1, v: 24 },
      { k: "D", n: "Дүүргэлт D (нээлттэй давталт)", min: 0.05, max: 0.95, step: 0.01, v: 0.5 },
      { k: "fs", n: "Сэлгэлтийн давтамж f_s", u: "кГц", min: 10, max: 200, step: 5, v: 50 },
      { k: "L", n: "Индуктив L", u: "мкГн", min: 5, max: 500, step: 5, v: 100 },
      { k: "C", n: "Багтаамж C", u: "мкФ", min: 10, max: 1000, step: 10, v: 100 },
      { k: "R", n: "Ачаалал R", u: "Ом", min: 1, max: 100, step: 1, v: 10 },
      { k: "real", n: "Бодит элемент (r_L, R_on, U_F, ESR)", bool: true, v: true },
      { k: "cl", n: "Хаалттай давталт (PI)", bool: true, v: false },
      { k: "Vref", n: "Гаралтын хүчдэлийн даалгавар U_ref", u: "В", min: 1, max: 60, step: 0.5, v: 12 },
    ],
    actions: [{ k: "rec", n: "Хэмжих (тогтворжсон)", icon: "rec", pri: true }, { k: "step", n: "Ачааллын үсрэлт (R ↔ R/2)", icon: "bolt" }, { k: "md", n: "M(D) цуврал", icon: "timer" }, { k: "rst", n: "Дахин асаах", icon: "reset" }, { k: "cm", n: "График: хугацаа ↔ M(D)", icon: "search" }, { k: "flt", n: "Гэмтэл оруулах", icon: "zap" }],
    chart: { x: "t, мс", y: "U_o, В", type: "line", series: [{ n: "U_o" }] },
    cols: ["Топологи", "D", "f_s, кГц", "L, мкГн", "U_o, В", "U_o идеал", "ΔI_L, А", "ΔU_o, мВ", "Горим", "η, %"],
    view: { pos: [0.3, 6.4, 12.4], target: [0.2, 1.5, -0.4] },
    reset() { stepOn = false; flt = 0; md = []; cm = "roll"; X.act("step", { on: false }); X.result(null); restart(); setChart(); },
    onParam(k) { if (k === "top") { md = []; restart(); } if (k === "cl" && X.p.cl) { st.xi = st.d; X.step(4); } if (k === "L" || k === "R") X.step(2); if (k === "real") X.step(3); if (k === "D") X.step(0); setChart(); dirty = true; },
    onAction(k) {
      if (k === "rec") { const s = rec(); X.step(1); verdict(); X.note(`U_o = ${nf(X.p.top === "bb" ? -s.vo : s.vo, 2)} В, ΔI_L = ${nf(s.imax - s.imin, 3)} А, ${s.dcm ? "DCM" : "CCM"}.`); }
      else if (k === "step") { stepOn = !stepOn; X.act("step", { on: stepOn }); X.step(5); X.note(stepOn ? `Ачаалал R → ${nf(+X.p.R / 2, 1)} Ом (гүйдэл 2×). ${X.p.cl ? "PI давталт U_o-г сэргээнэ." : "Нээлттэй давталт: U_o бодит алдагдлаар буурна."}` : "Ачаалал хэвийн."); }
      else if (k === "md") { const D0 = +X.p.D; md = []; for (let d = 0.1; d <= 0.91; d += 0.1) { X.setParam("D", +d.toFixed(2)); const s = dcSteady(P()); md.push([d, Math.abs(s.vo) / +X.p.Vin]); X.row([`M(D) ${nf(d, 2)}`, nf(d, 2), X.p.fs, X.p.L, nf(X.p.top === "bb" ? -s.vo : s.vo, 3), nf(+X.p.Vin * DCT[X.p.top].M(d), 2), nf(s.imax - s.imin, 3), nf((s.vmax - s.vmin) * 1e3, 1), s.dcm ? "DCM" : "CCM", nf(etaS(s), 1)]); }
        X.setParam("D", D0); cm = "md"; setChart(); X.step(0); X.step(3); verdict(); }
      else if (k === "rst") { restart(); X.note("Тэжээлийг дахин асаав (U_C = 0) — эхлэлийн гүйдэл, давалтыг ажигла."); }
      else if (k === "cm") { cm = cm === "md" ? "roll" : "md"; setChart(); }
      else if (k === "flt") { flt = (flt + 1) % 3; X.step(6); X.note(["Гэмтэлгүй.", "Гэмтэл: гаралтын конденсатор хуучирсан (C × 0.3, ESR 0.5 Ом) — долгион өснө.", "Гэмтэл: ороомгийн цөм ханана (I_sat ≈ 3 А) — гүйдлийн оргил огцом өснө."][flt], flt > 0); }
      dirty = true;
    },
    tick(dt) {
      const p = P(), simDt = Math.min(dt, 0.05) * 4e-3, steps = Math.max(1, Math.round(simDt * p.fs * 200));
      dcStep(st, p, Math.min(steps, 60000), true);
      if (cm === "roll" && st.last && st.t - lastPl > 2e-5 * Math.max(1, 50e3 / p.fs)) { lastPl = st.t; const s = st.last; X.plot(0, st.t * 1e3, p.top === "bb" ? -s.vo : s.vo); X.plot(1, st.t * 1e3, (s.imax + s.imin) / 2); X.plot(2, st.t * 1e3, s.d * 10); }
      const s = st.last, iav = s ? (s.imax + s.imin) / 2 : 0;
      pOn.set(iav > 0.02, clamp(iav / 3, 0.2, 2)); pOff.set(iav > 0.02, clamp(iav / 3, 0.2, 2)); pOn.tick(dt); pOff.tick(dt); ledC.set(!!X.p.cl);
      indM.emissive = indM.emissive || X.col("#000000"); if (flt === 2 && s && s.imax > 3) { indM.emissive.copy(X.col("#ff4d1f")); indM.emissiveIntensity = clamp((s.imax - 3) / 4, 0, 1); } else indM.emissiveIntensity = 0;
      if (gT(dt) || dirty) { dirty = false; drawScope(); drawPanel();
        if (s) { setL(ld.scr, [`${nf(Math.abs(s.vo), 2)}V ${nf(Math.abs(s.vo) / p.R, 2)}A`, `R ${nf(p.R, 1)} Ом${stepOn ? " STEP" : ""}`]); ps.set(`${nf(p.Vin, 2)} V`, `${nf(s.Pin / Math.max(p.Vin, 1e-6), 2)} A`);
          setL(lbl, `U_o ${nf(p.top === "bb" ? -s.vo : s.vo, 2)} В · ${s.dcm ? "DCM" : "CCM"} · D ${nf(s.d, 2)}`); } }
    },
    read() {
      const p = P(), s = st.last, t = theo(); if (!s) return [["Төлөв", "эхэлж байна…"]];
      return [["Топологи", DCT[p.top].n], ["D (бодит)", nf(s.d, 3)], ["U_o (дундаж)", nf(p.top === "bb" ? -s.vo : s.vo, 3), "В"], ["U_o идеал (D·…)", nf(p.top === "bb" ? -t.Vo : t.Vo, 3), "В"], ["I_L min / max", `${nf(s.imin, 3)} / ${nf(s.imax, 3)} А`], ["ΔI_L хэмжсэн / онол", `${nf(s.imax - s.imin, 3)} / ${nf(t.dI, 3)} А`],
        ["ΔU_o хэмжсэн / онол", `${nf((s.vmax - s.vmin) * 1e3, 1)} / ${nf(t.dV * 1e3, 1)} мВ`], ["Горим", s.dcm ? "DCM" : "CCM"], ["K / K_crit", `${nf(t.K, 3)} / ${nf(t.Kc, 3)}`], ["L_crit", nf(t.Lc * 1e6, 1), "мкГн"], ["P_in / P_o", `${nf(s.Pin, 2)} / ${nf(s.Pout, 2)} Вт`], ["η", nf(etaS(s), 1), "%"], ["Загварчлалын хугацаа", nf(st.t * 1e3, 2), "мс"]];
    },
    busy: () => true,
    snap: () => ({ stepOn, flt, md, cm }),
    load(s) { if (!s) return; stepOn = !!s.stepOn; flt = clamp(s.flt | 0, 0, 2); md = Array.isArray(s.md) ? s.md : []; cm = s.cm === "md" ? "md" : "roll"; X.act("step", { on: stepOn }); setChart(); },
  };
  shadow(board);
  return I;
};

/* ============================ inv — инвертер: 1ф H-гүүр (тэгш өнцөгт, 2/3 түвшний SPWM), 3ф 2 түвшин ============================ */
// Хөл бүр: тушаал S = (u_ref > тээгч); dead-time t_d-ийн үед хоёр сэлгүүр хаалттай → гаралтыг гүйдлийн чиглэлээр диод тодорхойлно.
// Ачаалал: R-L (+ эсрэг ЭХХ «мотор»), LC шүүлтүүр (L_f 2 мГн, f_c = max(f_s/8, 250 Гц), чийгшүүлэх R_d); 3ф — тусгаарлагдсан тэг цэг.
const IVT = { sq: { n: "1ф H-гүүр, тэгш өнцөгт", ph: 1 }, bip: { n: "1ф SPWM, 2 түвшин (биполяр)", ph: 1 }, uni: { n: "1ф SPWM, 3 түвшин (униполяр)", ph: 1 }, "3ph": { n: "3ф 2 түвшний SPWM", ph: 3 } };
const tri = (x) => { const u = ((x % 1) + 1) % 1; return u < 0.5 ? 4 * u - 1 : 3 - 4 * u; };
function invSim(o) {
  const f1 = 50, T1 = 1 / f1, w = TAU * f1, fs = o.mf * f1, N = Math.max(20000, o.mf * 160), h = T1 / N, P = o.lc ? 6 : 3, td = o.td * 1e-6, three = o.top === "3ph";
  const L = Math.max(o.L, 1e-4), Rl = o.R, Lf = 2e-3, fc = Math.max(fs / 8, 250), Cf = 1 / ((TAU * fc) ** 2 * Lf), Rd = 0.5 * Math.sqrt(Lf / Cf), Em = o.mot ? 0.7 * (three ? SQ3 / 2 : 1) * Math.min(o.ma, 1) * o.Vdc / (three ? SQ3 : 1) : 0;
  const nl = three ? 3 : 2, cmd = new Array(nl).fill(0), act = new Array(nl).fill(0), tch = new Array(nl).fill(-1);
  const iL = [0, 0, 0], vc = [0, 0, 0], ifl = [0, 0, 0], S = { t: [], car: [], ref: [], v: [], i: [], vinv: [] };
  for (let n = 0; n < P * N; n++) {
    const t = n * h, th = w * t, car = tri(t * fs + 0.25), Vd = o.Vdc * (o.flt === 2 ? 1 + 0.12 * Math.sin(2 * th) : 1);
    // тушаал
    if (o.top === "sq") { cmd[0] = Math.sin(th) >= 0 ? 1 : 0; cmd[1] = 1 - cmd[0]; }
    else if (o.top === "bip") { cmd[0] = o.ma * Math.sin(th) > car ? 1 : 0; cmd[1] = 1 - cmd[0]; }
    else if (o.top === "uni") { cmd[0] = o.ma * Math.sin(th) > car ? 1 : 0; cmd[1] = -o.ma * Math.sin(th) > car ? 1 : 0; }
    else for (let k = 0; k < 3; k++) cmd[k] = o.ma * Math.sin(th - k * TAU / 3) > car ? 1 : 0;
    // dead-time ба гэмтэл (S1 импульсгүй)
    const ileg = three ? [o.lc ? ifl[0] : iL[0], o.lc ? ifl[1] : iL[1], o.lc ? ifl[2] : iL[2]] : [o.lc ? ifl[0] : iL[0], -(o.lc ? ifl[0] : iL[0])];
    for (let k = 0; k < nl; k++) {
      if (cmd[k] !== act[k] && tch[k] < 0) tch[k] = t;
      const dead = tch[k] >= 0 && t - tch[k] < td, miss = o.flt === 1 && k === 0 && cmd[k] === 1;
      if (dead || miss) act[k] = ileg[k] > 0 ? 0 : ileg[k] < 0 ? 1 : act[k]; else { act[k] = cmd[k]; tch[k] = -1; }
      if (!dead && cmd[k] === act[k]) tch[k] = -1;
    }
    // фазын/гаралтын хүчдэл
    let vph;
    if (three) { const m = (act[0] + act[1] + act[2]) / 3; vph = [0, 1, 2].map((k) => Vd * (act[k] - m)); } else vph = [Vd * (act[0] - act[1])];
    const np = three ? 3 : 1;
    for (let k = 0; k < np; k++) {
      const e = Em * Math.sin(th - k * TAU / 3 - 0.35), vload = o.lc ? vc[k] : vph[k];
      if (o.lc) { const ic = ifl[k] - iL[k]; ifl[k] += h * (vph[k] - (vc[k] + Rd * ic) - 0.05 * ifl[k]) / Lf; vc[k] += h * ic / Cf; }
      const ii = (vload - e) / Rl; iL[k] = ii + (iL[k] - ii) * Math.exp(-h * Rl / L);
    }
    if (n >= (P - 1) * N) { const vo = three ? (o.lc ? vc[0] - vc[1] : vph[0] - vph[1]) : (o.lc ? vc[0] : vph[0]); S.t.push(t - (P - 1) * T1); S.car.push(car); S.ref.push(o.top === "sq" ? Math.sign(Math.sin(th)) : o.ma * Math.sin(th)); S.v.push(vo); S.i.push(iL[0]); S.vinv.push(three ? vph[0] - vph[1] : vph[0]); }
  }
  const sv = spec(S.v, 1, 400), si = spec(S.i, 1, 400), V1 = sv.a[1], I1 = si.a[1];
  const V1t = o.top === "sq" ? 4 / Math.PI * o.Vdc * (three ? SQ3 / 2 : 1) : (three ? SQ3 / 2 : 1) * o.Vdc * (o.ma <= 1 ? o.ma : Math.min(4 / Math.PI, o.ma));
  return { S, sv, si, V1, I1, V1t, thdV: thd(sv.a), thdI: thd(si.a), Vrms: rms(S.v), Irms: rms(S.i), fs, Cf, fc, P: (three ? 3 : 1) * avg(S.i.map((x) => x * x)) * Rl, h, N, lin: o.ma <= 1, dVdt: td * fs * o.Vdc * (three ? 1 : 2) };
}

ME.inv = (X) => {
  const R = rng(5050), gT = gate(6);
  let r = null, r0 = null, zoom = false, cm = "spec", sw = [], flt = 0, dirty = true, pend = true, pendT = 0, anim = 0;
  const O = (o2 = {}) => Object.assign({ top: X.p.top, Vdc: +X.p.Vdc, ma: +X.p.ma, mf: +X.p.mf, R: +X.p.R, L: +X.p.L * 1e-3, lc: !!X.p.lc, td: +X.p.td, mot: !!X.p.mot, flt }, o2);
  function sim() { pend = false; r = invSim(O()); r0 = +X.p.td > 0 ? invSim(O({ td: 0 })) : r; dirty = true; setChart(); }
  /* ---------------- 3D ---------------- */
  const { scope, pan } = rig(X, { sx: -3.4, px: 3.3 });
  const dc = psu3D(X, { label: "DC ШИН 0–800 В", tag: "DC тэжээл (шулуутгагч), U_DC", c: "#dbe3ea" }); X.add(dc.g, -5.9, 0.04, 1.5, 0.35);
  const capB = new T.Group(); X.add(capB, -3.6, 0.04, 1.4); [0, 1, 2, 3].forEach((i) => { const c = ecap(X, 0.26, 0.8, "#111827", "450V"); c.position.set((i % 2) * 0.6 - 0.3, 0, Math.floor(i / 2) * 0.6 - 0.3); capB.add(c); }); X.tag(capB.children[0].children[0], "DC шингийн конденсаторын батерей");
  const invG = new T.Group(); X.add(invG, -1.3, 0.04, 1.2); const hs = heatsink(X, 2.6, 0.6, 1.3, 12); invG.add(hs); X.tag(hs.children[0], "Инвертерийн радиатор");
  const legs = [0, 1, 2].map((k) => { const m = module3D(X, `${"UVW"[k]}: ½ гүүр`, 0.75, 0.95); m.g.position.set(-0.85 + k * 0.85, 0.7, 0); invG.add(m.g); X.tag(m.top, `Хагас гүүрийн IGBT модуль — хөл ${"ABC"[k]}`); return m; });
  const legM = legs.map((m) => { const mm = own(X, "#1f2937", { r: 0.6, e: "#22c55e", ei: 0 }); m.top.material = mm; return mm; });
  const fan = fan3D(X, 0.8); fan.g.rotation.y = Math.PI / 2; X.add(fan.g, -2.75, 0.9, 1.2); fan.g.rotation.y = Math.PI / 2;
  const drv = pcb(X, 2.2, 0.6, "#7f1d1d"); X.add(drv, -1.3, 1.1, 0.2); X.tag(drv.children[0], "Хаалтын драйвер + DSP (SPWM, dead-time)");
  const filt = new T.Group(); X.add(filt, 1.5, 0.04, 1.4); [0, 1, 2].forEach((k) => { const t = toroid(X, 0.32, 0.12, "#4b5563", 16); t.rotation.x = -Math.PI / 2; t.position.set(-0.6 + k * 0.6, 0.15, -0.35); filt.add(t); const c = X.rbox(0.42, 0.5, 0.28, 0.04, "#facc15", { r: 0.5 }); c.position.set(-0.6 + k * 0.6, 0, 0.35); filt.add(c); });
  X.tag(filt.children[0].children[0], "LC шүүлтүүр: L_f 2 мГн, хальсан C_f");
  const rb = resBank(X, 1.5, 3); X.add(rb.g, 3.5, 0.04, 1.6); X.tag(rb.g.children[0], "R-L ачаалал (резистор + ороомог)");
  const lcore = X.box(0.7, 0.7, 0.45, "#64748b", { m: 0.6 }); X.add(lcore, 4.7, 0.04, 1.6); const lcw = X.cyl(0.22, 0.22, 0.5, "#b45309", { m: 0.5, seg: 16 }); lcw.rotation.x = Math.PI / 2; X.add(lcw, 4.7, 0.39, 1.6); X.tag(lcore, "Ачааллын ороомог L");
  const motG = new T.Group(); X.add(motG, 4.4, 0.04, 1.8); const mb = X.cyl(0.6, 0.6, 1.4, "#2f6f9f", { m: 0.35, r: 0.45, seg: 28 }); mb.rotation.z = Math.PI / 2; mb.position.y = 0.7; motG.add(mb); const msh = X.cyl(0.08, 0.08, 0.5, "#c7ccd4", { m: 0.85 }); msh.rotation.z = Math.PI / 2; msh.position.set(0.95, 0.7, 0); motG.add(msh); X.tag(mb, "Асинхрон хөдөлгүүр (R-L + эсрэг ЭХХ загвар)");
  probe(X, scope, 0, [-1.3, 1.3, 0.2]); probe(X, scope, 1, [-0.4, 1.2, 0.2]); probe(X, scope, 2, [2.2, 0.6, 1.4]); probe(X, scope, 3, [2.8, 0.5, 1.6]);
  const pP = pulses(X, [[-5.2, 0.8, 1.5], [-3.6, 0.9, 1.4], [-1.3, 1.0, 1.2], [1.5, 0.6, 1.4], [3.5, 0.7, 1.6]], 20, 0.06, "#38bdf8"); X.g.add(pP.mesh);
  const lbl = X.label("", [-1.3, 1.9, 1.9]);
  function show() { const t3 = X.p.top === "3ph"; legs[2].g.visible = t3; filt.visible = !!X.p.lc; filt.children.forEach((c, i) => (c.visible = t3 || i < 2)); motG.visible = !!X.p.mot; rb.g.visible = lcore.visible = lcw.visible = !X.p.mot; }
  function drawPanel() {
    pan.draw((c, W, H) => {
      const S = sch(c), t3 = X.p.top === "3ph", n = r ? r.S.t.length : 1, k = Math.floor(anim * (n - 1));
      txt(c, `${IVT[X.p.top].n}${X.p.lc ? " + LC шүүлтүүр" : ""}${X.p.mot ? ", мотор" : ""}`, 20, 28, { f: F(24, 800) });
      S.V(60, 250, "U_DC"); S.w([[60, 210], [60, 90], [480, 90]]); S.w([[60, 290], [60, 410], [480, 410]]);
      const nl = t3 ? 3 : 2, ref = r ? r.S.ref[k] : 0, car = r ? r.S.car[k] : 0, ma = +X.p.ma, th = anim * TAU;
      for (let j = 0; j < nl; j++) { const x = 170 + j * 130, cmd = t3 ? ma * Math.sin(th - j * TAU / 3) > car : X.p.top === "uni" ? (j ? -ref > car : ref > car) : X.p.top === "sq" ? (j ? ref < 0 : ref >= 0) : (j ? !(ref > car) : ref > car);
        S.Q(x, 150, "igbt", cmd, `S${2 * j + 1}`); S.Q(x, 330, "igbt", !cmd, `S${2 * j + 2}`); S.w([[x, 110], [x, 90]]); S.w([[x, 190], [x, 290]]); S.w([[x, 370], [x, 410]]); S.dot(x, 240); txt(c, "ABC"[j], x - 26, 240, { f: F(22, 800), c: "#7c3aed" }); }
      const xo = 170 + (nl - 1) * 130 + 60; S.w([[170, 240], [170, 460], [xo + 100, 460]]); S.w([[300, 240], [xo, 240]]);
      if (X.p.lc) { S.Lc(xo + 40, 240, false, "L_f"); S.Cp(xo + 100, 300, true, "C_f"); S.w([[xo + 80, 240], [xo + 160, 240]]); S.w([[xo + 100, 240], [xo + 100, 260]]); S.w([[xo + 100, 340], [xo + 100, 460]]); }
      else S.w([[xo, 240], [xo + 160, 240]]);
      S.R(xo + 200, 240, false, `R ${X.p.R}`); S.Lc(xo + 200, 330, true, `L ${X.p.L} мГн`); S.w([[xo + 240, 240], [xo + 260, 240], [xo + 260, 290], [xo + 200, 290]].slice(0, 2)); S.w([[xo + 240, 240], [xo + 240, 290], [xo + 200, 290]]); S.w([[xo + 200, 370], [xo + 200, 460], [xo + 100, 460]]);
      if (t3) txt(c, "(3 фаз — нэг фазыг харуулав)", xo + 60, 500, { f: F(18, 700), c: "#64748b" });
      if (r) { const rows = [[`U₁ = ${nf(r.V1, 1)} В оргил (онол ${nf(r.V1t, 1)} В) · m_a = ${X.p.ma} ${r.lin ? "(шугаман)" : "(хэт модуляц)"}`, "#2563eb"], [`THD_u = ${nf(r.thdV, 1)} % · THD_i = ${nf(r.thdI, 1)} % · f_s = ${fHz(r.fs)}`, "#dc2626"],
        [`I₁ = ${nf(r.I1, 2)} А оргил · P = ${nf(r.P, 0)} Вт${X.p.lc ? ` · f_c(LC) = ${nf(r.fc, 0)} Гц` : ""}`, "#0f172a"], [+X.p.td > 0 ? `Dead-time ${X.p.td} мкс: U₁ ${nf(r0.V1, 1)} → ${nf(r.V1, 1)} В (ΔU ≈ t_d·f_s·U_DC ≈ ${nf(r.dVdt, 1)} В)` : "Dead-time = 0 (идеал)", "#7c3aed"]];
        rows.forEach(([s, cc], i) => txt(c, s, 20, 520 + i * 34, { f: F(20, 800), c: cc })); }
    });
  }
  function drawScope() {
    if (!r) return; const S = r.S, Vd = +X.p.Vdc, Im = Math.max(0.05, mx(S.i.map(Math.abs)));
    const x0 = zoom ? 0.25 / 50 - 1 / r.fs : 0, x1 = zoom ? x0 + 2 / r.fs : 0.02, sel = (a, m = 1) => { const o = []; for (let k = 0; k < S.t.length; k += zoom ? 1 : Math.max(1, Math.floor(S.t.length / 3000))) if (S.t[k] >= x0 && S.t[k] <= x1) o.push([S.t[k], a[k] * m]); return o; };
    scope.draw({ x0, xdiv: (x1 - x0) / 10, ch: [{ pts: sel(S.car), div: 0.5, off: 2.5, u: "" }, { pts: sel(S.ref), div: 0.5, off: 2.5, u: "" }, { pts: sel(S.v), div: div125(Vd * (X.p.top === "3ph" ? 1 : 1) / 2), off: -1.5, u: "В" }, { pts: sel(S.i), div: div125(Im / 1.5), off: -1.5, u: "А" }],
      title: zoom ? "2 тээгчийн үе" : "Нэг үе (50 Гц)", run: true, meas: [[`m_a ${X.p.ma} · m_f ${X.p.mf}`, CHC[0]], [`U₁ ${nf(r.V1, 0)} В · THD ${nf(r.thdV, 1)} %`, CHC[2]], [`U_rms ${nf(r.Vrms, 0)} В`, CHC[2]], [`I₁ ${nf(r.I1, 2)} А · THD ${nf(r.thdI, 1)} %`, CHC[3]]] });
  }
  function setChart() {
    if (!r) return;
    if (cm === "spec") { const hx = Math.min(400, Math.max(60, 3 * +X.p.mf + 20)), st = []; r.sv.a.forEach((a, h) => { if (h >= 1 && h <= hx) { const v = a / Math.max(r.V1, 1e-9) * 100; if (v > 0.3 || h === 1) st.push([h, 0], [h, v], [h, 0]); } });
      X.chartCfg({ x: "Гармоникийн эрэмбэ h", y: "U_h / U₁, %", type: "line", series: [{ n: "U_h (гаралт)", c: "#2563eb" }, { n: "", c: "#dc2626" }], xr: [0, hx], yr: [0, 105], lines: [{ x: +X.p.mf, n: "m_f", c: "#94a3b8" }] }); X.plotSet(0, st); X.plotSet(1, []); }
    else { const t3 = X.p.top === "3ph", k = t3 ? SQ3 / 2 : 1, a = [], b = []; for (let m = 0; m <= 1.6001; m += 0.05) { a.push([m, k * Math.min(m, 1.6)]); } b.push([0, k * 4 / Math.PI], [1.6, k * 4 / Math.PI]);
      X.chartCfg({ x: "m_a", y: "U₁ / U_DC (оргил)", type: "line", series: [{ n: "Шугаман онол", c: "#2563eb" }, { n: "Тэгш өнцөгтийн хязгаар", c: "#94a3b8" }, { n: "Хэмжилт", c: "#dc2626" }], xr: [0, 1.6], yr: [0, 1.4], lines: [{ x: 1, n: "m_a = 1", c: "#64748b" }] }); X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, sw); }
  }
  function rec(tag) { if (!r) sim(); const n = () => 1 + 0.004 * R.g(); X.row([tag || IVT[X.p.top].n, X.p.ma, X.p.mf, nf(r.V1 * n(), 1), nf(r.V1t, 1), nf(r.thdV, 1), nf(r.thdI, 1), nf(r.I1 * n(), 2), X.p.td, X.p.lc ? "LC" : "—"]); }
  function verdict() {
    const t3 = X.p.top === "3ph", h = (k) => nf(r.sv.a[k] / Math.max(r.V1, 1e-9) * 100, 1);
    X.result(`<b>${IVT[X.p.top].n}</b>, U<sub>DC</sub> = ${X.p.Vdc} В, m<sub>a</sub> = ${X.p.ma}, m<sub>f</sub> = ${X.p.mf} (f<sub>s</sub> = ${fHz(r.fs)}): U<sub>1</sub> = <b>${nf(r.V1, 1)} В</b> оргил (${t3 ? "шугамын, онол √3/2·m<sub>a</sub>·U<sub>DC</sub>" : "онол m<sub>a</sub>·U<sub>DC</sub>"} = ${nf(r.V1t, 1)} В${r.lin ? "" : "; m<sub>a</sub> > 1 — хэт модуляц: U<sub>1</sub> шугаман бус, бага эрэмбийн гармоник гарна"}). ` +
      `THD<sub>u</sub> = ${nf(r.thdV, 1)} %, THD<sub>i</sub> = ${nf(r.thdI, 1)} % (R-L ачаалал өндөр гармоникийг шүүнэ). Гармоникууд ${X.p.top === "uni" ? "2m<sub>f</sub> ± 1" : "m<sub>f</sub> ± 2, 2m<sub>f</sub> ± 1"} орчим${X.p.top === "sq" ? " — тэгш өнцөгтөд 3, 5, 7-р: " + h(3) + ", " + h(5) + ", " + h(7) + " %" : ""}${t3 ? "; 3-ын үржвэр гармоник шугамын хүчдэлд байхгүй" : ""}. ` +
      `${+X.p.td > 0 ? `Dead-time ${X.p.td} мкс: U<sub>1</sub> ${nf(r0.V1 - r.V1, 1)} В буурч, 3, 5, 7-р гармоник өсөв (${h(3)}/${h(5)}/${h(7)} %).` : ""}${X.p.lc ? ` LC шүүлтүүр (f<sub>c</sub> ≈ ${nf(r.fc, 0)} Гц) гаралтыг синус болгоно.` : ""}`);
  }
  const I = {
    title: "Инвертер: H-гүүр ба гурван фазын инвертер — SPWM, модуляцын индекс, m_f, THD, LC шүүлтүүр, dead-time, R-L / мотор ачаалал",
    goal: "1ф H-гүүрийн <b>тэгш өнцөгт</b>, <b>2 ба 3 түвшний SPWM</b>, 3ф хоёр түвшний инвертерийн гаралтын долгионыг хэмжиж <b>U<sub>1</sub>(m<sub>a</sub>)</b> шугаман ба хэт модуляцын мужийг тогтоох; <b>m<sub>f</sub></b>-ээс хамаарах спектр, <b>THD</b>-г тодорхойлох; LC шүүлтүүр, R-L ба хөдөлгүүрийн ачааллын нөлөө, <b>dead-time</b>-ийн хүчдэлийн алдагдал ба гажуудлыг судлах. (Сүлжээнд холбогдох инвертер, MPPT, PLL — «Сүлжээнд холбогдох инвертер» туршилтаар.)",
    kit: ["IGBT хагас гүүрийн модуль ×3, радиатор, сэнс", "DSP удирдлага ба хаалтын драйвер (SPWM, dead-time 0–5 мкс)", "DC тэжээл 0–800 В, DC шингийн конденсатор", "LC шүүлтүүр (2 мГн, хальсан C)", "R-L ачаалал, асинхрон хөдөлгүүр", "Тоон осциллограф (FFT), дифференциал зонд, гүйдлийн зонд"],
    theory: "<p><b>SPWM:</b> m<sub>a</sub> = Û<sub>ref</sub>/Û<sub>tri</sub>, m<sub>f</sub> = f<sub>s</sub>/f<sub>1</sub>. 1ф H-гүүр: U<sub>1</sub> = m<sub>a</sub>·U<sub>DC</sub> (оргил, m<sub>a</sub> ≤ 1); 3ф: U<sub>LL1</sub> = (√3/2)·m<sub>a</sub>·U<sub>DC</sub> = 0.612·m<sub>a</sub>·U<sub>DC</sub> (rms). Тэгш өнцөгт: U<sub>1</sub> = (4/π)·U<sub>DC</sub>, гармоник U<sub>h</sub> = U<sub>1</sub>/h (h сондгой).</p>" +
      "<p><b>Спектр:</b> 2 түвшин (биполяр) — m<sub>f</sub>, m<sub>f</sub> ± 2, 2m<sub>f</sub> ± 1…; 3 түвшин (униполяр) — m<sub>f</sub> орчмын гармоник хасагдаж, анхны бүлэг 2m<sub>f</sub> ± 1 (үр дүнтэй давтамж 2f<sub>s</sub>). 3ф-д m<sub>f</sub>-г 3-ын үржвэр сондгой авбал шугамын хүчдэлд m<sub>f</sub> гармоник байхгүй. <b>Хэт модуляц</b> (m<sub>a</sub> > 1): 5, 7-р гармоник гарч U<sub>1</sub> өсөлт удаашрана.</p>" +
      "<p><b>THD</b> = √(Σ U<sub>h</sub>²)/U<sub>1</sub>; гүйдлийн THD нь ωL-ээр шүүгдэнэ: I<sub>h</sub> ≈ U<sub>h</sub>/(h·ω·L). <b>LC шүүлтүүр:</b> f<sub>c</sub> = 1/(2π√(L<sub>f</sub>C<sub>f</sub>)), 10f<sub>1</sub> < f<sub>c</sub> < f<sub>s</sub>/5; хэлбэлзлийг R<sub>d</sub>-ээр чийгшүүлнэ.</p>" +
      "<p><b>Dead-time:</b> t<sub>d</sub>-ийн үед гаралт гүйдлийн чиглэлээр тодорхойлогдож ΔU ≈ t<sub>d</sub>·f<sub>s</sub>·U<sub>DC</sub>·sign(i) алдаа үүсгэнэ → U<sub>1</sub> буурч, гүйдэл тэгийг дайрахад «хавтгай» гажуудал, 3, 5, 7-р гармоник.</p>",
    safety: "DC шин 800 В хүртэл — салгасны дараа конденсатор цэнэгээ алдтал (≥ 5 мин) хүлээ. IGBT-ийн нэг хөлийн хоёр сэлгүүрийг зэрэг асаахгүй (dead-time); хөдөлгүүрийн гол эргэлдэж байхад хүрэхгүй.",
    steps: ["Топологи, U_DC, m_a = 0.8, m_f-г тохируулж долгионыг ажиглана", "Гаралтын спектр, THD_u, THD_i-г хэмжинэ", "m_a цуврал (0.1…1.5) хийж шугаман ба хэт модуляцыг тогтооно", "2 ба 3 түвшний SPWM, тэгш өнцөгтийг харьцуулна", "m_f-ийн нөлөө (гармоникийн байрлал, THD_i)-г шалгана", "LC шүүлтүүр залгаж гаралтын THD-г бууруулна", "Dead-time оруулж U₁-ийн бууралт, гажуудлыг хэмжинэ"],
    params: [
      { k: "top", n: "Топологи / модуляц", opts: Object.entries(IVT).map(([k, v]) => [k, v.n]), v: "bip" },
      { k: "Vdc", n: "DC шингийн хүчдэл U_DC", u: "В", min: 100, max: 800, step: 10, v: 400 },
      { k: "ma", n: "Модуляцын индекс m_a", min: 0.05, max: 1.6, step: 0.05, v: 0.8 },
      { k: "mf", n: "Давтамжийн харьцаа m_f", min: 3, max: 201, step: 2, v: 21 },
      { k: "R", n: "Ачааллын R", u: "Ом", min: 2, max: 100, step: 1, v: 10 },
      { k: "L", n: "Ачааллын L", u: "мГн", min: 0.1, max: 50, step: 0.1, v: 10 },
      { k: "lc", n: "LC шүүлтүүр", bool: true, v: false },
      { k: "td", n: "Dead-time t_d", u: "мкс", min: 0, max: 5, step: 0.5, v: 0 },
      { k: "mot", n: "Хөдөлгүүрийн ачаалал (эсрэг ЭХХ)", bool: true, v: false },
    ],
    actions: [{ k: "rec", n: "Хэмжих (FFT)", icon: "rec", pri: true }, { k: "sweep", n: "m_a цуврал", icon: "timer" }, { k: "zoom", n: "Осциллограф: үе ↔ тээгч", icon: "search" }, { k: "cm", n: "График: спектр ↔ U₁(m_a)", icon: "search" }, { k: "flt", n: "Гэмтэл оруулах", icon: "zap" }],
    chart: { x: "h", y: "U_h/U₁, %", type: "line", series: [{ n: "U_h" }] },
    cols: ["Топологи", "m_a", "m_f", "U₁, В", "U₁ онол", "THD_u, %", "THD_i, %", "I₁, А", "t_d, мкс", "Шүүлтүүр"],
    view: { pos: [0.2, 6.4, 12.4], target: [0, 1.5, -0.5] },
    reset() { sw = []; zoom = false; cm = "spec"; flt = 0; X.result(null); pend = true; show(); },
    onParam(k) { if (k === "top") { sw = []; X.step(3); } if (k === "mf") X.step(4); if (k === "lc" && X.p.lc) X.step(5); if (k === "td" && +X.p.td > 0) X.step(6); if (k === "mf" && X.p.top === "3ph" && +X.p.mf % 3) X.note("3ф-д m_f-г 3-ын үржвэр (сондгой) сонговол шугамын хүчдэлд m_f гармоник хасагдана."); pend = true; pendT = 0; show(); },
    onAction(k) {
      if (k === "rec") { if (pend) sim(); rec(); verdict(); X.step(0); X.step(1); }
      else if (k === "sweep") { const m0 = +X.p.ma; sw = []; for (const m of [0.1, 0.3, 0.5, 0.7, 0.9, 1.0, 1.2, 1.5]) { X.setParam("ma", m); sim(); sw.push([m, r.V1 / +X.p.Vdc]); rec(`m_a ${m}`); } X.setParam("ma", m0); cm = "ma"; sim(); X.step(2); verdict(); }
      else if (k === "zoom") zoom = !zoom;
      else if (k === "cm") { cm = cm === "spec" ? "ma" : "spec"; setChart(); }
      else if (k === "flt") { flt = (flt + 1) % 3; X.note(["Гэмтэлгүй.", "Гэмтэл: S1-ийн хаалтын импульс тасарсан — эерэг хагас долгион гажина, DC бүрэлдэхүүн, тэгш гармоник гарна.", "Гэмтэл: DC шингийн конденсатор хатсан — 2f долгион (±12 %) гаралтад модуляцлагдана."][flt], flt > 0); pend = true; }
      dirty = true;
    },
    tick(dt) {
      if (pend) { pendT += dt; if (pendT > 0.15 || !r) sim(); }
      anim = (anim + dt * 0.12) % 1; const run = r && r.I1 > 0.01;
      if (r) { const k = Math.floor(anim * (r.S.t.length - 1)), ma = +X.p.ma, car = r.S.car[k], th = anim * TAU; legM.forEach((m, j) => { const on = X.p.top === "3ph" ? ma * Math.sin(th - j * TAU / 3) > car : j === 0 ? r.S.ref[k] > car : X.p.top === "uni" ? -r.S.ref[k] > car : !(r.S.ref[k] > car); m.emissiveIntensity = on ? 1.3 : 0.05; }); }
      fan.rotor.rotation.z -= dt * 20; pP.set(!!run, 0.5); pP.tick(dt); if (X.p.mot) msh.rotation.x += dt * 12; rb.heat(r ? clamp(r.P / 4000, 0, 1) : 0);
      if (gT(dt) || dirty) { dirty = false; drawScope(); drawPanel(); dc.set(`${X.p.Vdc} V`, r ? `${nf(r.P / Math.max(+X.p.Vdc, 1), 2)} A` : "0.00 A"); if (r) setL(lbl, `U₁ ${nf(r.V1, 0)} В · THD_u ${nf(r.thdV, 1)} % · THD_i ${nf(r.thdI, 1)} %`); }
    },
    read() {
      if (!r) return [];
      return [["Топологи", IVT[X.p.top].n], ["f_s = m_f·f₁", fHz(r.fs)], ["U₁ (оргил) хэмжсэн / онол", `${nf(r.V1, 1)} / ${nf(r.V1t, 1)} В`], ["U₁ / U_DC", nf(r.V1 / +X.p.Vdc, 3)], ["U_rms (нийт)", nf(r.Vrms, 1), "В"], ["THD_u", nf(r.thdV, 2), "%"], ["I₁ (оргил) / I_rms", `${nf(r.I1, 2)} / ${nf(r.Irms, 2)} А`], ["THD_i", nf(r.thdI, 2), "%"],
        ["3, 5, 7-р гармоник", [3, 5, 7].map((k) => nf(r.sv.a[k] / Math.max(r.V1, 1e-9) * 100, 1)).join(" / ") + " %"], ["Ачааллын чадал P", nf(r.P, 0), "Вт"], ["LC: C_f / f_c", X.p.lc ? `${nf(r.Cf * 1e6, 1)} мкФ / ${nf(r.fc, 0)} Гц` : "—"], ["Dead-time алдагдал ΔU₁", +X.p.td > 0 ? nf(r0.V1 - r.V1, 1) + " В" : "0"]];
    },
    busy: () => false,
    snap: () => ({ sw, zoom, cm, flt }),
    load(s) { if (!s) return; sw = Array.isArray(s.sw) ? s.sw : []; zoom = !!s.zoom; cm = s.cm === "ma" ? "ma" : "spec"; flt = clamp(s.flt | 0, 0, 2); pend = true; show(); },
  };
  shadow(invG);
  return I;
};

/* ============================ pwm — PWM, SPWM, 3-р гармоник нэмэлт, SVPWM, DPWM ============================ */
// Байгалийн түүвэрлэлт: u*_x = m·sin(θ_x) + u₀ (тэг дарааллын нэмэлт) ↔ тээгч [−1, 1] (U_DC/2-оор нормчилсон).
// SVPWM = тэгш хэмт min–max нэмэлт (u₀ = −(max+min)/2); DPWM1 — хамгийн их модультай фазыг ±1-д хавчина.
const PWMM = { dc: "Тогтмол дүүргэлт (нэг суваг)", spwm: "Синус PWM (SPWM)", thi: "SPWM + 3-р гармоник (1/6)", svpwm: "Орон зайн вектор (SVPWM)", dpwm: "Тасалдалтай (DPWM1)" };
const zseq = (mod, v) => { if (mod === "thi") return null; const M = Math.max(...v), m = Math.min(...v); if (mod === "svpwm") return -(M + m) / 2; if (mod === "dpwm") return Math.abs(M) >= Math.abs(m) ? 1.002 - M : -1.002 - m; return 0; };
function pwmSim(o) {
  const Vdc = 600, f1 = o.f1, T1 = 1 / f1, fs = o.fs, N = clamp(Math.round(fs / f1) * 60, 12000, 48000), h = T1 / N, Rl = 10, Ll = 10e-3, ex = Math.exp(-h * Rl / Ll), car = (t) => o.car === "saw" ? 2 * (((t * fs) % 1 + 1) % 1) - 1 : tri(t * fs + 0.25);
  const S = { t: [], c: [], ref: [], vab: [], van: [], ia: [], g: [] }, i = [0, 0, 0], last = [-1, -1, -1]; let nsw = 0, Psw = 0;
  for (let n = 0; n < 2 * N; n++) {
    const t = n * h, th = TAU * f1 * t, cr = car(t); let s, ref;
    if (o.mod === "dc") { const d = o.duty / 100; s = [d * 2 - 1 > cr ? 1 : 0, 0, 0]; ref = d * 2 - 1; }
    else { const v = [0, 1, 2].map((k) => o.ma * Math.sin(th - k * TAU / 3)); let z = zseq(o.mod, v); if (z === null) z = o.ma / 6 * Math.sin(3 * th); s = v.map((x) => (x + z > cr ? 1 : 0)); ref = v[0] + z; }
    const vn = o.mod === "dc" ? [Vdc * s[0], 0, 0] : (() => { const m = (s[0] + s[1] + s[2]) / 3; return s.map((x) => Vdc * (x - m)); })();
    for (let k = 0; k < (o.mod === "dc" ? 1 : 3); k++) { const ii = vn[k] / Rl; i[k] = ii + (i[k] - ii) * ex; }
    if (n >= N) { for (let k = 0; k < 3; k++) if (last[k] >= 0 && s[k] !== last[k]) { nsw++; Psw += 1e-3 * (Vdc / 600) * Math.abs(i[k]) / 10; }
      S.t.push(t - T1); S.c.push(cr); S.ref.push(ref); S.vab.push(o.mod === "dc" ? Vdc * s[0] : Vdc * (s[0] - s[1])); S.van.push(vn[0]); S.ia.push(i[0]); S.g.push(s[0] + 2 * s[1] + 4 * s[2]); }
    for (let k = 0; k < 3; k++) last[k] = s[k];
  }
  const sv = spec(S.vab, 1, 400), si = spec(S.ia, 1, 400), V1 = sv.a[1];
  const Pc = (o.mod === "dc" ? 1 : 3) * (0.9 * avg(S.ia.map(Math.abs)) + 0.03 * rms(S.ia) ** 2);
  return { S, sv, si, V1, Vll: V1 / SQ2, thdV: thd(sv.a, 400), thdI: thd(si.a, 400), fsw: nsw / (o.mod === "dc" ? 1 : 3) * f1 / 2, Psw: Psw * f1, Pc, Iavg: avg(S.ia), Irip: mx(S.ia.slice(-Math.round(N / 4))) - mn(S.ia.slice(-Math.round(N / 4))), Vdc, N };
}
// SVPWM: сектор, T₁ T₂ T₀ (нормчилсон m: |U*| = m·U_DC/2)
function svt(m, th) { const a = ((th % TAU) + TAU) % TAU, sec = Math.floor(a / (Math.PI / 3)), tp = a - sec * Math.PI / 3, k = SQ3 / 2 * m; let T1 = k * Math.sin(Math.PI / 3 - tp), T2 = k * Math.sin(tp); const s = T1 + T2; if (s > 1) { T1 /= s; T2 /= s; } return { sec: sec + 1, tp, T1, T2, T0: Math.max(0, 1 - T1 - T2) }; }

ME.pwm = (X) => {
  const R = rng(3131), gT = gate(8);
  let r = null, cm = "spec", ms = [], fsw = [], dirty = true, pend = true, pendT = 0, th = 0;
  const O = (o2 = {}) => Object.assign({ mod: X.p.mod, duty: +X.p.duty, ma: +X.p.ma, fs: +X.p.fs * 1e3, f1: +X.p.f1, car: X.p.car }, o2);
  function sim() { pend = false; r = pwmSim(O()); dirty = true; setChart(); }
  /* ---------------- 3D ---------------- */
  const { scope, pan } = rig(X, { sx: -3.4, px: 3.3 });
  const dsp = pcb(X, 2.2, 1.5, "#1e3a8a"); X.add(dsp, -1.6, 0.04, 1.6); X.tag(dsp.children[0], "DSP удирдлагын хавтан (ePWM модуль, тээгч 1–20 кГц)");
  const chip = X.box(0.6, 0.08, 0.6, "#111827"); chip.position.set(-0.3, 0.05, 0); dsp.add(chip); const ct = X.text("DSP", { w: 0.4, size: 40, color: "#e5e7eb" }); ct.rotation.x = -Math.PI / 2; ct.position.set(-0.3, 0.1, 0); dsp.add(ct);
  const leds = [0, 1, 2, 3, 4, 5].map((k) => { const l = lamp(X, k % 2 ? "#ef4444" : "#22c55e", 0.06); l.g.rotation.x = -Math.PI / 2; l.g.position.set(0.5 + (k % 2) * 0.22, 0.05, -0.45 + Math.floor(k / 2) * 0.32); dsp.add(l.g); return l; });
  const invG = new T.Group(); X.add(invG, 1.0, 0.04, 1.4); invG.add(heatsink(X, 1.8, 0.5, 1.0, 10)); const im = module3D(X, "6-in-1 IGBT", 1.4, 0.8); im.g.position.y = 0.6; invG.add(im.g); X.tag(im.top, "Гурван фазын IGBT модуль (6 сэлгүүр)");
  const loadG = new T.Group(); X.add(loadG, 3.5, 0.04, 1.6); [0, 1, 2].forEach((k) => { const t = toroid(X, 0.3, 0.11, "#4b5563", 14); t.rotation.x = -Math.PI / 2; t.position.set(-0.6 + k * 0.6, 0.14, 0); loadG.add(t); const rr2 = X.cyl(0.1, 0.1, 0.6, "#d6c49a", { seg: 12 }); rr2.rotation.x = Math.PI / 2; rr2.position.set(-0.6 + k * 0.6, 0.12, 0.6); loadG.add(rr2); }); X.tag(loadG.children[0].children[0], "Гурван фазын R-L ачаалал (10 Ом, 10 мГн, од)");
  const la = X.device({ w: 2.4, h: 1.5, d: 1.4, color: "#e2e8f0", screen: { w: 2.0, h: 1.05, y: 0.85, bg: "#020617", px: 512 }, label: "" }); X.add(la.g, 6.0, 0.04, 0.2, -0.5); X.tag(la.g.children[0], "Логик анализатор: 6 хаалтын дохио (S1…S6)");
  probe(X, scope, 0, [-1.2, 0.5, 1.6]); probe(X, scope, 1, [-0.8, 0.5, 1.7]); probe(X, scope, 2, [1.0, 1.0, 1.6]); probe(X, scope, 3, [3.0, 0.4, 1.7]);
  const lbl = X.label("", [0.8, 1.7, 2.2]);
  function drawLA() {
    if (!r) return; const S = r.S, Ts = 1 / (+X.p.fs * 1e3), t0 = 0.25 / +X.p.f1 - Ts, n = S.t.length;
    la.scr.set((c, W, H) => { c.fillStyle = "#020617"; c.fillRect(0, 0, W, H); const rows = 6, rh = (H - 20) / rows;
      for (let k = 0; k < rows; k++) { const ph = Math.floor(k / 2), lo = k % 2, y0 = 14 + k * rh; c.fillStyle = "#64748b"; c.font = F(15, 800); c.fillText(`S${k + 1}`, 4, y0 + rh * 0.55);
        c.strokeStyle = ["#facc15", "#facc15", "#22d3ee", "#22d3ee", "#f472b6", "#f472b6"][k]; c.lineWidth = 2; c.beginPath(); let pen = false;
        for (let i = 0; i < n; i++) { const t = S.t[i]; if (t < t0 || t > t0 + 2 * Ts) continue; const bit = (S.g[i] >> ph) & 1, on = lo ? 1 - bit : bit, x = 36 + (t - t0) / (2 * Ts) * (W - 44), y = y0 + rh * (on ? 0.15 : 0.75); if (pen) c.lineTo(x, y); else { c.moveTo(x, y); pen = true; } } c.stroke(); } });
  }
  function drawPanel() {
    pan.draw((c, W, H) => {
      const m = +X.p.ma, mod = X.p.mod, cx = 250, cy = 290, Rv = 150, sc = Rv / (4 / 3);
      txt(c, mod === "dc" ? "Нэг сувгийн PWM: тээгч ба лавлах" : "Орон зайн векторын гексагон (U_DC/2 нэгжээр)", 20, 28, { f: F(24, 800) });
      if (mod === "dc") { const d = +X.p.duty / 100, x0 = 40, w = 600, y0 = 120, hh = 140; c.strokeStyle = "#94a3b8"; c.lineWidth = 2; c.strokeRect(x0, y0, w, hh);
        c.strokeStyle = "#2563eb"; c.lineWidth = 3; c.beginPath(); for (let i = 0; i <= 400; i++) { const t = i / 400 * 3, cv = X.p.car === "saw" ? (t % 1) : 1 - Math.abs(((t + 0.5) % 1) * 2 - 1); c.lineTo(x0 + w * i / 400, y0 + hh - cv * hh); } c.stroke();
        c.strokeStyle = "#dc2626"; c.beginPath(); c.moveTo(x0, y0 + hh - d * hh); c.lineTo(x0 + w, y0 + hh - d * hh); c.stroke();
        c.strokeStyle = "#16a34a"; c.lineWidth = 4; c.beginPath(); for (let i = 0; i <= 600; i++) { const t = i / 600 * 3, cv = X.p.car === "saw" ? (t % 1) : 1 - Math.abs(((t + 0.5) % 1) * 2 - 1), on = d > cv; c.lineTo(x0 + w * i / 600, y0 + hh + 120 - (on ? 80 : 0)); } c.stroke();
        txt(c, `D = ${nf(d * 100, 0)} %, f_s = ${X.p.fs} кГц, T_on = ${fT(d / (+X.p.fs * 1e3))}, U_дундаж = D·U_DC = ${nf(d * 600, 0)} В`, 20, 470, { f: F(22, 800), c: "#0f172a" });
        if (r) txt(c, `Гүйдлийн долгион ΔI = ${nf(r.Irip, 2)} А (R-L 10 Ом / 10 мГн) · гармоник k·f_s: U_k = 2U_DC/(kπ)·|sin(kπD)|`, 20, 510, { f: F(19, 700), c: "#475569" }); return; }
      // гексагон
      const V = (k) => [cx + sc * (4 / 3) * Math.cos(k * Math.PI / 3), cy - sc * (4 / 3) * Math.sin(k * Math.PI / 3)];
      c.strokeStyle = "#334155"; c.lineWidth = 3; c.beginPath(); for (let k = 0; k <= 6; k++) { const [x, y] = V(k % 6); k ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
      c.setLineDash([8, 6]); c.lineWidth = 2; c.strokeStyle = "#16a34a"; c.beginPath(); c.arc(cx, cy, sc * 2 / SQ3, 0, TAU); c.stroke(); c.strokeStyle = "#f59e0b"; c.beginPath(); c.arc(cx, cy, sc, 0, TAU); c.stroke(); c.setLineDash([]);
      const nm = ["100", "110", "010", "011", "001", "101"];
      for (let k = 0; k < 6; k++) { const [x, y] = V(k); c.strokeStyle = "#94a3b8"; c.lineWidth = 2; c.beginPath(); c.moveTo(cx, cy); c.lineTo(x, y); c.stroke(); txt(c, `V${k + 1} (${nm[k]})`, cx + (x - cx) * 1.2, cy + (y - cy) * 1.2, { f: F(17, 800), c: "#334155", a: "center" }); }
      const sv = svt(m, th); c.fillStyle = "rgba(37,99,235,0.12)"; c.beginPath(); c.moveTo(cx, cy); const [ax, ay] = V(sv.sec - 1), [bx, by] = V(sv.sec % 6); c.lineTo(ax, ay); c.lineTo(bx, by); c.fill();
      txt(c, `${sv.sec}`, cx + ((ax + bx) / 2 - cx) * 0.55, cy + ((ay + by) / 2 - cy) * 0.55, { f: F(30, 900), c: "#2563eb", a: "center" });
      const rx = cx + sc * m * Math.cos(th), ry = cy - sc * m * Math.sin(th); sch(c).arr(cx, cy, rx, ry, "#dc2626", "U*"); txt(c, "V0/V7", cx, cy + 22, { f: F(15, 800), c: "#64748b", a: "center" });
      txt(c, "— SPWM хязгаар (m = 1)", 20, 520, { f: F(17, 800), c: "#f59e0b" }); txt(c, "— шугаман хязгаар SVPWM (m = 2/√3 = 1.155)", 20, 548, { f: F(17, 800), c: "#16a34a" });
      // 7 сегментийн дараалал
      const x0 = 520, w = 470, y0 = 120; txt(c, `Сектор ${sv.sec}, θ' = ${nf(sv.tp / D2R, 0)}°`, x0, 62, { f: F(19, 800), c: "#0f172a" }); txt(c, `T₁ = ${nf(sv.T1, 3)}·T_s, T₂ = ${nf(sv.T2, 3)}·T_s, T₀ = ${nf(sv.T0, 3)}·T_s`, x0, 92, { f: F(18, 800), c: "#0f172a" });
      const segs = [["V0", sv.T0 / 4, "#e2e8f0"], [`V${sv.sec}`, sv.T1 / 2, "#bfdbfe"], [`V${sv.sec % 6 + 1}`, sv.T2 / 2, "#fecaca"], ["V7", sv.T0 / 2, "#e2e8f0"], [`V${sv.sec % 6 + 1}`, sv.T2 / 2, "#fecaca"], [`V${sv.sec}`, sv.T1 / 2, "#bfdbfe"], ["V0", sv.T0 / 4, "#e2e8f0"]];
      let xx = x0; segs.forEach(([n, d, cc]) => { const ww = d * w; c.fillStyle = cc; c.fillRect(xx, y0, ww, 50); c.strokeStyle = "#475569"; c.strokeRect(xx, y0, ww, 50); if (ww > 26) txt(c, n, xx + ww / 2, y0 + 25, { f: F(15, 800), a: "center" }); xx += ww; });
      txt(c, "← T_s (7 сегментийн тэгш хэмт дараалал) →", x0 + w / 2, y0 + 70, { f: F(16, 700), c: "#64748b", a: "center" });
      if (r) { const rows = [[`${PWMM[mod]}: m = ${m}, f_s = ${X.p.fs} кГц`, "#0f172a"], [`U_LL1 = ${nf(r.Vll, 0)} В rms = ${nf(r.Vll / 600, 3)}·U_DC`, "#2563eb"], [`THD_u ${nf(r.thdV, 1)} % · THD_i ${nf(r.thdI, 2)} %`, "#dc2626"], [`f_sw (дундаж) = ${nf(r.fsw / 1e3, 2)} кГц · P_sw ≈ ${nf(r.Psw, 1)} Вт`, "#7c3aed"]];
        rows.forEach(([s, cc], i) => txt(c, s, x0, 250 + i * 40, { f: F(20, 800), c: cc })); }
    });
  }
  function drawScope() {
    if (!r) return; const S = r.S, f1 = +X.p.f1, Ts = 1 / (+X.p.fs * 1e3), dc = X.p.mod === "dc", x0 = dc ? 0 : 0, x1 = dc ? 4 * Ts : 1 / f1, Im = Math.max(0.05, mx(S.ia.map(Math.abs)));
    const sel = (a, k = 1) => { const o = [], st = Math.max(1, Math.floor(S.t.length / 3000)); for (let i = 0; i < S.t.length; i += dc ? 1 : st) if (S.t[i] >= x0 && S.t[i] <= x1) o.push([S.t[i], a[i] * k]); return o; };
    scope.draw({ x0, xdiv: (x1 - x0) / 10, ch: [{ pts: sel(S.c), div: 0.5, off: 2.2, u: "" }, { pts: sel(S.ref), div: 0.5, off: 2.2, u: "" }, { pts: sel(S.vab), div: div125(600 / 2), off: dc ? -3 : -1.4, u: "В" }, { pts: sel(S.ia), div: div125((dc ? Math.max(Im, 1) : Im) / 1.6), off: dc ? -3.5 : -1.4, u: "А" }],
      title: dc ? "Тээгч, PWM" : "u*_a + u₀, u_ab, i_a", run: true, meas: dc ? [[`f_s ${X.p.fs} кГц · D ${X.p.duty} %`, CHC[0]], [`U_avg ${nf(+X.p.duty * 6, 0)} В`, CHC[2]], [`I_avg ${nf(r.Iavg, 2)} А`, CHC[3]], [`ΔI ${nf(r.Irip, 3)} А`, CHC[3]]]
        : [[`${PWMM[X.p.mod]}`, CHC[1]], [`U_LL1 ${nf(r.Vll, 0)} В rms`, CHC[2]], [`THD_u ${nf(r.thdV, 1)} %`, CHC[2]], [`THD_i ${nf(r.thdI, 2)} %`, CHC[3]]] });
  }
  function setChart() {
    if (!r) return;
    if (cm === "spec") { const fs = +X.p.fs * 1e3, hx = Math.min(400, Math.round(2.6 * fs / +X.p.f1)), st = []; r.sv.a.forEach((a, h) => { if (h >= 1 && h <= hx) { const v = a / Math.max(r.V1, 1e-9) * 100; if (v > 0.3 || h === 1) st.push([h, 0], [h, v], [h, 0]); } });
      X.chartCfg({ x: "Гармоникийн эрэмбэ h (f₁-ийн)", y: X.p.mod === "dc" ? "U_h / U_(f_s), %" : "U_ab,h / U_ab,1, %", type: "line", series: [{ n: X.p.mod === "dc" ? "Спектр (f₁ = 50 Гц нэгжээр)" : "u_ab спектр", c: "#2563eb" }, { n: "", c: "#dc2626" }, { n: "", c: "#16a34a" }], xr: [0, hx], yr: [0, 105], lines: [{ x: fs / +X.p.f1, n: "f_s", c: "#94a3b8" }] }); X.plotSet(0, st); X.plotSet(1, []); X.plotSet(2, []); }
    else if (cm === "ma") { X.chartCfg({ x: "m (фазын оргил / (U_DC/2))", y: "U_LL1 / U_DC (rms)", type: "line", series: [{ n: "SPWM", c: "#f59e0b" }, { n: "SVPWM", c: "#16a34a" }, { n: "Тэгш өнцөгт 0.78", c: "#94a3b8" }], xr: [0, 1.4], yr: [0, 0.85], lines: [{ y: 0.612, n: "0.612 (SPWM, m=1)", c: "#f59e0b" }, { y: 0.707, n: "0.707 (SVPWM)", c: "#16a34a" }] });
      X.plotSet(0, ms.filter((p) => p[2] === "spwm").map((p) => [p[0], p[1]])); X.plotSet(1, ms.filter((p) => p[2] === "svpwm").map((p) => [p[0], p[1]])); X.plotSet(2, [[0, 0.78], [1.4, 0.78]]); }
    else { X.chartCfg({ x: "f_s, кГц", y: "THD_i, % · P_sw, Вт", type: "both", series: [{ n: "THD_i, %", c: "#dc2626" }, { n: "P_sw, Вт", c: "#7c3aed" }, { n: "P_sw + P_cond, Вт", c: "#0f172a" }], xr: [0, 21], yr: null, lines: [] });
      X.plotSet(0, fsw.map((p) => [p[0], p[1]])); X.plotSet(1, fsw.map((p) => [p[0], p[2]])); X.plotSet(2, fsw.map((p) => [p[0], p[3]])); }
  }
  function rec(tag, rr = r) { const n = () => 1 + 0.003 * R.g(); X.row([tag || PWMM[X.p.mod], X.p.mod === "dc" ? X.p.duty + " %" : X.p.ma, X.p.fs, nf(rr.Vll * n(), 1), nf(rr.Vll / 600, 3), nf(rr.thdV, 1), nf(rr.thdI, 2), nf(rr.fsw / 1e3, 2), nf(rr.Psw, 1)]); }
  function verdict() {
    const m = +X.p.ma, mod = X.p.mod;
    if (mod === "dc") { X.result(`Нэг сувгийн PWM: D = ${X.p.duty} %, f<sub>s</sub> = ${X.p.fs} кГц → U<sub>дундаж</sub> = D·U<sub>DC</sub> = ${nf(+X.p.duty * 6, 0)} В, I = ${nf(r.Iavg, 2)} А, гүйдлийн долгион ΔI = ${nf(r.Irip, 3)} А (f<sub>s</sub> өсөхөд буурна: ΔI ≈ U<sub>DC</sub>·D(1−D)/(L·f<sub>s</sub>)). ${X.p.car === "saw" ? "Хөрөөн тээгч — ирмэгийн (захын) модуляц." : "Гурвалжин тээгч — төвлөрсөн (тэгш хэмт) импульс, гармоник бага."}`); return; }
    const lim = mod === "spwm" ? 1 : mod === "dpwm" ? 1.155 : 1.155;
    X.result(`<b>${PWMM[mod]}</b>, m = ${m}: U<sub>LL1</sub> = <b>${nf(r.Vll, 1)} В</b> (rms) = ${nf(r.Vll / 600, 3)}·U<sub>DC</sub>${m > lim ? " — хэт модуляц (шугаман бус)" : ""}. Шугаман мужийн хязгаар: SPWM m = 1 → 0.612·U<sub>DC</sub> (тэгш өнцөгтийн 1-р гармоникийн <b>78.5 %</b>), 3-р гармоник/SVPWM m = 1.155 → 0.707·U<sub>DC</sub> (<b>90.7 %</b>) — DC шинийг 15.5 % илүү ашиглана. ` +
      `THD<sub>i</sub> = ${nf(r.thdI, 2)} %, дундаж сэлгэлтийн давтамж ${nf(r.fsw / 1e3, 2)} кГц${mod === "dpwm" ? " (DPWM: 1/3 хугацаанд хавчигдаж сэлгэлт ≈ 33 % бага, алдагдал бага, харин THD өндөр)" : ""}, P<sub>sw</sub> ≈ ${nf(r.Psw, 1)} Вт.`);
  }
  const I = {
    title: "PWM удирдлага: тээгч ба лавлах дохио, дүүргэлт, SPWM, 3-р гармоник нэмэлт, SVPWM (сектор, вектор, хугацаа), DC шинийн ашиглалт, спектр",
    goal: "PWM дохиог тээгч ба лавлах дохионы харьцуулалтаар үүсгэх зарчим, <b>давтамж/дүүргэлт</b>-ийн нөлөөг судлах; гурван фазын инвертерт <b>SPWM</b>, <b>3-р гармоник нэмэлт</b>, <b>SVPWM</b>, <b>DPWM</b>-ийг харьцуулж DC шинийн хүчдэлийн ашиглалт (<b>0.785 ↔ 0.907</b>), гармоникийн спектр, THD-г хэмжих; SVPWM-ийн <b>сектор, идэвхтэй/тэг вектор, T₁ T₂ T₀</b> хугацааг гексагон дээр тооцох; сэлгэлтийн давтамжийн <b>алдагдал ↔ THD</b> харилцааг гаргах.",
    kit: ["DSP хавтан (ePWM, тээгч гурвалжин/хөрөө)", "Гурван фазын IGBT инвертер (U_DC 600 В)", "R-L ачаалал (од, 10 Ом / 10 мГн)", "Тоон осциллограф (FFT), логик анализатор (6 суваг)"],
    theory: "<p><b>PWM:</b> S = 1, хэрэв u<sub>ref</sub> > u<sub>тээгч</sub>; D = t<sub>on</sub>/T<sub>s</sub>, U<sub>дундаж</sub> = D·U<sub>DC</sub>; спектр k·f<sub>s</sub>: U<sub>k</sub> = (2U<sub>DC</sub>/kπ)·|sin(kπD)|.</p>" +
      "<p><b>SPWM:</b> u*<sub>x</sub> = m·sin(ωt − φ<sub>x</sub>), U<sub>LL1,rms</sub> = (√3/(2√2))·m·U<sub>DC</sub> = 0.612·m·U<sub>DC</sub>, m ≤ 1. <b>Тэг дарааллын нэмэлт</b> u<sub>0</sub>: шугамын хүчдэлд нөлөөгүй, оргилыг бууруулна — u<sub>0</sub> = (m/6)·sin 3ωt (THI) эсвэл u<sub>0</sub> = −(max+min)/2 (SVPWM-тэй тэнцүү) → m<sub>max</sub> = 2/√3 = 1.155, U<sub>LL1</sub> = U<sub>DC</sub>/√2 = 0.707·U<sub>DC</sub>.</p>" +
      "<p><b>SVPWM:</b> 8 төлөв (6 идэвхтэй V1–V6, |V| = 2U<sub>DC</sub>/3; V0, V7 тэг). Сектор k-д: T<sub>1</sub> = T<sub>s</sub>·(√3|U*|/U<sub>DC</sub>)·sin(60° − θ'), T<sub>2</sub> = T<sub>s</sub>·(√3|U*|/U<sub>DC</sub>)·sin θ', T<sub>0</sub> = T<sub>s</sub> − T<sub>1</sub> − T<sub>2</sub>; шугаман муж — гексагонд багтсан тойрог |U*| ≤ U<sub>DC</sub>/√3. <b>DC шин ашиглалт</b> (тэгш өнцөгтийн 1-р гармоникт харьцуулсан): SPWM π/4 = 0.785, SVPWM π/(2√3) = 0.907.</p>" +
      "<p><b>f<sub>s</sub>-ийн нөлөө:</b> P<sub>sw</sub> = f<sub>s</sub>·ΣE<sub>sw</sub> ∝ f<sub>s</sub>, гүйдлийн долгион ба THD<sub>i</sub> ∝ 1/f<sub>s</sub>; DPWM нь сэлгэлтийг ⅓-ээр бууруулна.</p>",
    safety: "U_DC 600 В — инвертерийн хаалтын дохиог DSP-ийн туршилтын горимд (бага хүчдэлд) эхлээд шалгах. Нэг хөлийн S_x ба S_x' зэрэг асахгүй байх (dead-time).",
    steps: ["Нэг сувгийн PWM-д f_s ба D-г өөрчилж дундаж хүчдэл, долгионыг хэмжинэ", "SPWM-д m-г өөрчилж U_LL1, спектрийг хэмжинэ", "3-р гармоник нэмэлт ба SVPWM-ийн модуляцлагч дохиог харьцуулна", "Гексагон дээр сектор, T₁, T₂, T₀-г тооцно", "DC шин ашиглалтыг (SPWM ↔ SVPWM) m цувралаар харьцуулна", "f_s цуврал хийж алдагдал ↔ THD-г гаргана"],
    params: [
      { k: "mod", n: "Модуляцын арга", opts: Object.entries(PWMM), v: "svpwm" },
      { k: "duty", n: "Дүүргэлт D (нэг суваг)", u: "%", min: 0, max: 100, step: 1, v: 40 },
      { k: "ma", n: "Модуляцын индекс m", min: 0, max: 1.3, step: 0.01, v: 0.9 },
      { k: "fs", n: "Тээгчийн давтамж f_s", u: "кГц", min: 1, max: 20, step: 0.5, v: 5 },
      { k: "f1", n: "Гаралтын давтамж f₁", u: "Гц", min: 10, max: 100, step: 5, v: 50 },
      { k: "car", n: "Тээгч", opts: [["tri", "Гурвалжин (тэгш хэмт)"], ["saw", "Хөрөө"]], v: "tri" },
    ],
    actions: [{ k: "rec", n: "Хэмжих", icon: "rec", pri: true }, { k: "cmp", n: "4 аргыг харьцуулах", icon: "search" }, { k: "ms", n: "DC шин ашиглалт (m цуврал)", icon: "timer" }, { k: "fsw", n: "f_s цуврал (алдагдал ↔ THD)", icon: "timer" }, { k: "cm", n: "График солих", icon: "reset" }],
    chart: { x: "h", y: "%", type: "line", series: [{ n: "спектр" }] },
    cols: ["Арга", "m / D", "f_s, кГц", "U_LL1, В", "U_LL1/U_DC", "THD_u, %", "THD_i, %", "f_sw, кГц", "P_sw, Вт"],
    view: { pos: [0.3, 6.4, 12.4], target: [0.2, 1.5, -0.5] },
    reset() { cm = "spec"; ms = []; fsw = []; X.result(null); pend = true; },
    onParam(k) { if (k === "duty" || (k === "fs" && X.p.mod === "dc")) X.step(0); if (k === "ma") X.step(1); if (k === "mod" && X.p.mod !== "dc" && X.p.mod !== "spwm") X.step(2); if (k === "mod") cm = "spec"; pend = true; pendT = 0; },
    onAction(k) {
      if (pend) sim();
      if (k === "rec") { rec(); verdict(); if (X.p.mod === "svpwm") X.step(3); }
      else if (k === "cmp") { if (X.p.mod === "dc") X.setParam("mod", "spwm"); ["spwm", "thi", "svpwm", "dpwm"].forEach((m) => { const rr = pwmSim(O({ mod: m })); rec(PWMM[m], rr); }); sim(); X.step(2); verdict(); }
      else if (k === "ms") { ms = []; for (const mm of ["spwm", "svpwm"]) for (let m = 0.1; m <= 1.301; m += 0.1) { const rr = pwmSim(O({ mod: mm, ma: +m.toFixed(2), fs: 5e3 })); ms.push([+m.toFixed(2), rr.Vll / 600, mm]); } cm = "ma"; setChart(); X.step(4); X.note(`m = 1: SPWM ${nf(ms.find((p) => p[2] === "spwm" && p[0] === 1)?.[1], 3)}·U_DC; SVPWM m = 1.155 хүртэл шугаман (≈ 0.707·U_DC).`); }
      else if (k === "fsw") { fsw = []; for (const f of [1, 2, 3, 5, 8, 12, 16, 20]) { const rr = pwmSim(O({ fs: f * 1e3, mod: X.p.mod === "dc" ? "svpwm" : X.p.mod })); fsw.push([f, rr.thdI, rr.Psw, rr.Psw + rr.Pc]); X.row([`f_s ${f} кГц`, X.p.ma, f, nf(rr.Vll, 1), nf(rr.Vll / 600, 3), nf(rr.thdV, 1), nf(rr.thdI, 2), nf(rr.fsw / 1e3, 2), nf(rr.Psw, 1)]); } cm = "fs"; setChart(); X.step(5); }
      else if (k === "cm") { cm = cm === "spec" ? (ms.length ? "ma" : fsw.length ? "fs" : "spec") : cm === "ma" ? (fsw.length ? "fs" : "spec") : "spec"; setChart(); }
      dirty = true;
    },
    tick(dt) {
      if (pend) { pendT += dt; if (pendT > 0.15 || !r) sim(); }
      th = (th + dt * 0.6) % TAU;
      if (r) { const n = r.S.t.length, k = Math.floor(((performance.now() / 4000) % 1) * (n - 1)), g = r.S.g[k]; leds.forEach((l, j) => { const bit = (g >> Math.floor(j / 2)) & 1; l.set(j % 2 ? !bit : !!bit); }); }
      if (gT(dt) || dirty) { dirty = false; drawScope(); drawPanel(); drawLA(); if (r) setL(lbl, X.p.mod === "dc" ? `D ${X.p.duty} % · U ${nf(+X.p.duty * 6, 0)} В` : `U_LL1 ${nf(r.Vll, 0)} В · THD_i ${nf(r.thdI, 1)} %`); }
    },
    read() {
      if (!r) return []; const sv = svt(+X.p.ma, th);
      return [["Арга", PWMM[X.p.mod]], ["m_f = f_s/f₁", nf(+X.p.fs * 1000 / +X.p.f1, 1)], ["U_LL1 (rms)", nf(r.Vll, 1), "В"], ["U_LL1 / U_DC", nf(r.Vll / 600, 3)], ["Тэгш өнцөгтөд харьцуулсан ашиглалт", nf(r.V1 / (4 / Math.PI * 600 * SQ3 / 2), 3)], ["THD_u / THD_i", `${nf(r.thdV, 1)} / ${nf(r.thdI, 2)} %`],
        ["Сэлгэлтийн давтамж (дундаж)", nf(r.fsw / 1e3, 2), "кГц"], ["P_sw / P_cond (ойролц.)", `${nf(r.Psw, 1)} / ${nf(r.Pc, 1)} Вт`], ["SVPWM сектор / θ'", `${sv.sec} / ${nf(sv.tp / D2R, 0)}°`], ["T₁ / T₂ / T₀ (×T_s)", `${nf(sv.T1, 3)} / ${nf(sv.T2, 3)} / ${nf(sv.T0, 3)}`]];
    },
    busy: () => false,
    snap: () => ({ cm, ms, fsw }),
    load(s) { if (!s) return; cm = ["spec", "ma", "fs"].includes(s.cm) ? s.cm : "spec"; ms = Array.isArray(s.ms) ? s.ms : []; fsw = Array.isArray(s.fsw) ? s.fsw : []; pend = true; },
  };
  shadow(invG);
  return I;
};

/* ============================ drive — хөдөлгүүрийн драйвер: DC H-гүүр, BLDC 6 алхам, алхамт хөдөлгүүр ============================ */
// DC: L·di/dt = u_AB − R·i − k·ω, J·dω/dt = k·i − T_L − B·ω; каскад: хурдны PI → i* (±I_max) → гүйдлийн PI (+k·ω урьдчилсан) → PWM.
// BLDC: трапец ЭХХ e_x = k_e·ω·f(θ_e − φ_x), Холлоор 6 алхам, дээд талын PWM; сул фазын гүйдэл диодоор унтарна (сэлгэлтийн моментийн долгион).
// Алхамт: 2 фазын гибрид (N_r = 50, 1.8°), хоппер (гистерезис) гүйдлийн удирдлага, T = K_t(−i_A·sin N_rθ + i_B·cos N_rθ) − T_d·sin 4N_rθ.
const MOT = {
  dc: { n: "Тогтмол гүйдлийн мотор 24 В / 150 Вт", V: 24, R: 0.6, L: 0.8e-3, k: 0.07, J: 2e-4, B: 2e-5, Imax: 10, slow: 0.03 },
  bldc: { n: "BLDC 24 В, 4 хос туйл", V: 24, R: 0.4, L: 0.6e-3, ke: 0.035, p: 4, J: 1e-4, B: 1e-5, Imax: 12, slow: 0.03 },
  step: { n: "Алхамт мотор NEMA17 (1.8°, 1.5 А)", V: 24, R: 1.5, L: 3e-3, Kt: 0.3, Nr: 50, I: 1.5, J: 2.6e-5, B: 2e-5, Bd: 0.004, Td: 0.015, slow: 0.25 },
};
const trap = (x) => clamp(3 * (2 / Math.PI) * Math.asin(Math.sin(x)), -1, 1);
const BTAB = [[0, 1], [0, 2], [1, 2], [1, 0], [2, 0], [2, 1]], HSEC = [0, 1, 3, 2, 5, 0, 4, 0]; // сектор → [дээд, доод] фаз (θ_e: 30°…90° = 0)
function drvState() { return { t: 0, i: [0, 0, 0], w: 0, th: 0, xi: 0, xw: 0, iref: 0, d: 0.5, vab: 0, ph: 0, buf: [], k: 0, pos: 0, kStep: 0, tStep: 0, lost: 0, fl: [false, false, false], Pdc: 0, sec: 0, hall: 0, T: 0, vterm: [0, 0, 0], pps: 0, lostShown: 0 }; }
function drvStep(st, o, simT) {
  const M = MOT[o.drv], fs = o.fs, Ts = 1 / fs, sub = o.drv === "step" ? 5e-6 : Math.min(1e-6, Ts / 50), n = Math.max(1, Math.round(simT / sub)), wref = o.run ? o.nref * TAU / 60 : 0;
  for (let k = 0; k < n; k++) {
    const t = st.t, h = sub;
    if (o.drv === "dc") {
      const car = tri(t * fs + 0.25), pq = Math.floor(t * fs) !== Math.floor((t - h) * fs);
      if (pq) { // үеийн эхэнд удирдлага
        if (st.ph++ % 10 === 0) { const ew = wref - st.w, Kp = M.J * 126 / M.k, Ki = Kp * 25; let ir = Kp * ew + st.xw; const irc = clamp(ir, -M.Imax, M.Imax); if (ir === irc || Math.sign(ew) !== Math.sign(ir)) st.xw += Ki * ew * Ts * 10; st.xw = clamp(st.xw, -M.Imax, M.Imax); st.iref = o.cl ? irc : 0; }
        let vr; if (o.cl) { const ei = st.iref - st.i[0] - (o.flt === 1 ? 1.5 : 0), Kp = M.L * TAU * 1000, Ki = M.R * TAU * 1000; vr = Kp * ei + st.xi + M.k * st.w; const vc = clamp(vr, -M.V, M.V); if (vr === vc) st.xi += Ki * ei * Ts; st.xi = clamp(st.xi, -M.V, M.V); vr = vc; }
        else vr = o.run ? clamp(wref * M.k + M.R * 2, -M.V, M.V) : 0;
        st.d = vr / M.V; }
      let vab; if (o.pw) { const sa = (st.d > car) ? 1 : 0, sb = (-st.d > car) ? 1 : 0; vab = M.V * (sa - sb); } else vab = M.V * (((st.d + 1) / 2 * 2 - 1 > car) ? 1 : -1);
      if (!o.run && !o.cl) vab = 0;
      const di = (vab - M.R * st.i[0] - M.k * st.w) / M.L; st.i[0] += h * di; st.vab = vab;
      const Te = M.k * st.i[0], TL = o.TL; st.T = Te; st.w += h * (Te - TL - M.B * st.w) / M.J; st.th += h * st.w; st.Pdc = vab * st.i[0];
    } else if (o.drv === "bldc") {
      const p = M.p, the = p * st.th, f0 = trap(the), f1 = trap(the - TAU / 3), f2 = trap(the - 2 * TAU / 3), kw = M.ke * st.w, e0 = kw * f0, e1 = kw * f1, e2 = kw * f2;
      const h1 = Math.sin(the - Math.PI / 6) >= 0 ? 1 : 0, h2 = o.flt === 1 ? 0 : Math.sin(the - Math.PI / 6 - TAU / 3) >= 0 ? 1 : 0, h3 = Math.sin(the - Math.PI / 6 - 2 * TAU / 3) >= 0 ? 1 : 0; st.hall = h1 + 2 * h2 + 4 * h3;
      const sec = HSEC[st.hall]; st.sec = sec; // Холл (30°-аар шилжсэн: ирмэг = сэлгэлтийн цэг) → сектор
      const pq = Math.floor(t * fs) !== Math.floor((t - h) * fs), dir = o.nref < 0 ? -1 : 1;
      if (pq && st.ph++ % 10 === 0) { const ew = dir * (wref - st.w); if (o.cl) { const Kp = 0.02, Ki = 0.4; const u = Kp * ew + st.xw, uc = clamp(u, 0, 0.98); if (u === uc) st.xw += Ki * ew * Ts * 10; st.xw = clamp(st.xw, 0, 0.98); st.d = o.run ? uc : 0; } else st.d = o.run ? clamp(Math.abs(wref) * 2 * M.ke / M.V + 0.05, 0, 0.98) : 0; }
      const on = st.d > (t * fs) % 1 && o.run, tb = BTAB[(sec + (dir < 0 ? 3 : 0)) % 6], H = tb[0], Lw = tb[1], F = 3 - H - Lw, v = st.vterm, e = st.e3 || (st.e3 = [0, 0, 0]), cond = st.c3 || (st.c3 = [true, true, true]);
      e[0] = e0; e[1] = e1; e[2] = e2;
      for (let x = 0; x < 3; x++) { const ix = st.i[x]; if (o.run && x === H) { v[x] = on ? M.V : 0; cond[x] = true; } else if (o.run && x === Lw) { v[x] = 0; cond[x] = true; } else if (ix > 1e-3) { v[x] = 0; cond[x] = true; } else if (ix < -1e-3) { v[x] = M.V; cond[x] = true; } else cond[x] = false; }
      let nc = 0, sv = 0, se = 0; for (let x = 0; x < 3; x++) if (cond[x]) { nc++; sv += v[x]; se += e[x]; }
      if (nc >= 2) { const vn = (sv - se) / nc; let s3 = 0;
        for (let x = 0; x < 3; x++) { if (!cond[x]) { st.i[x] = 0; v[x] = e[x] + vn; continue; } const prev = st.i[x]; st.i[x] += h * (v[x] - e[x] - vn - M.R * prev) / M.L; if (x !== H && x !== Lw && prev * st.i[x] < 0) st.i[x] = 0; s3 += st.i[x]; }
        if (Math.abs(s3) > 1e-9) for (let x = 0; x < 3; x++) if (cond[x]) st.i[x] -= s3 / nc; }
      else { st.i[0] = st.i[1] = st.i[2] = 0; v[0] = e0; v[1] = e1; v[2] = e2; }
      const Te = M.ke * (f0 * st.i[0] + f1 * st.i[1] + f2 * st.i[2]); st.T = Te;
      st.w += h * (Te - o.TL * (Math.abs(st.w) > 0.5 ? Math.sign(st.w) : st.w / 0.5) - M.B * st.w) / M.J; st.th += h * st.w; st.Pdc = (on ? M.V : 0) * Math.max(0, st.i[H]);
    } else {
      // алхамт: алхмын командын давтамж (налуутай эхлэл)
      const ppsT = o.run ? o.pps : 0; st.pps += clamp(ppsT - st.pps, -o.acc * h, o.acc * h); const micro = o.sm === "full" ? 1 : o.sm === "half" ? 2 : 16;
      if (st.pps > 0.5) { st.tStep += h * st.pps * micro; while (st.tStep >= 1) { st.tStep -= 1; st.kStep++; } }
      const ang = st.kStep * (Math.PI / 2) / micro + (o.sm === "full" ? Math.PI / 4 : 0), amp = o.sm === "full" ? M.I : M.I;
      let iA = amp * Math.cos(ang), iB = amp * Math.sin(ang); if (o.sm === "full") { iA = M.I * Math.sign(Math.cos(ang)); iB = M.I * Math.sign(Math.sin(ang)); } if (o.flt === 1) iB = 0;
      const Nr = M.Nr, eA = -M.Kt * st.w * Math.sin(Nr * st.th), eB = M.Kt * st.w * Math.cos(Nr * st.th), ref = [iA, iB];
      for (let x = 0; x < 2; x++) { const e2 = x ? eB : eA, err = ref[x] - st.i[x], vv = Math.abs(err) > 0.04 ? Math.sign(err) * M.V : (st.vterm[x] || 0); st.vterm[x] = (o.flt === 1 && x === 1) ? 0 : vv; st.i[x] += h * (st.vterm[x] - M.R * st.i[x] - e2) / M.L; if (o.flt === 1 && x === 1) st.i[1] = 0; }
      const Te = M.Kt * (-st.i[0] * Math.sin(Nr * st.th) + st.i[1] * Math.cos(Nr * st.th)) - M.Td * Math.sin(4 * Nr * st.th); st.T = Te;
      const TL = o.TL * (Math.abs(st.w) > 0.2 ? Math.sign(st.w) : st.w / 0.2); st.w += h * (Te - TL - M.B * st.w - M.Bd * (st.w - (st.pps > 0.5 ? st.pps * TAU / 200 : 0))) / M.J; st.th += h * st.w;
      const cmd = ang / Nr; st.pos = cmd; const errS = (cmd - st.th) / (TAU / 200); const lost = Math.round(errS / 4) * 4; if (Math.abs(errS - lost) < 1.5 && lost !== 0 && Math.abs(lost) > Math.abs(st.lost)) st.lost = lost;
    }
    st.t += h;
    if (k % (o.drv === "step" ? 4 : o.drv === "dc" ? 1 : 5) === 0) { st.buf.push([st.t, o.drv === "dc" ? st.vab : o.drv === "bldc" ? st.vterm[0] : st.i[0], st.i[0], o.drv === "step" ? st.i[1] : st.w, o.drv === "dc" ? st.iref : o.drv === "bldc" ? st.T : (st.th - st.pos) / D2R, st.hall]); if (st.buf.length > 8000) st.buf.splice(0, st.buf.length - 4000); }
    if (!Number.isFinite(st.w) || !Number.isFinite(st.i[0])) { st.w = 0; st.i = [0, 0, 0]; }
  }
  return st;
}

ME.drive = (X) => {
  const gT = gate(8), gP = gate(25);
  let st = drvState(), run = false, loadOn = false, flt = 0, dirty = true, trail = [], tq = [], tEv = 0;
  const O = () => ({ drv: X.p.drv, nref: +X.p.nref, TL: loadOn ? +X.p.TL : 0, cl: !!X.p.cl, fs: +X.p.fs * 1e3, pw: !!X.p.pw, pps: +X.p.pps, sm: X.p.sm, acc: 4000, run, flt });
  const rpm = () => st.w * 60 / TAU;
  /* ---------------- 3D: моторын туршилтын стенд ---------------- */
  const { scope, pan } = rig(X, { sx: -3.4, px: 3.3 });
  const bed = X.box(5.2, 0.18, 1.6, "#475569", { m: 0.5, r: 0.5 }); X.add(bed, 0.9, 0.04, 1.4); X.tag(bed, "Моторын туршилтын стенд (холбох муфт, тормоз, энкодер)");
  const motDC = new T.Group(); X.add(motDC, -0.6, 0.22, 1.4); const b1 = X.cyl(0.6, 0.6, 1.5, "#1d4ed8", { m: 0.35, r: 0.45, seg: 28 }); b1.rotation.z = Math.PI / 2; b1.position.y = 0.62; motDC.add(b1); const brs = X.box(0.4, 0.3, 0.5, "#111827"); brs.position.set(-0.55, 1.25, 0); motDC.add(brs); X.tag(b1, "Тогтмол гүйдлийн мотор (сойзтой)");
  const motBL = new T.Group(); X.add(motBL, -0.6, 0.22, 1.4); const b2 = X.cyl(0.55, 0.55, 1.2, "#334155", { m: 0.6, r: 0.35, seg: 28 }); b2.rotation.z = Math.PI / 2; b2.position.y = 0.6; motBL.add(b2); const hc = X.box(0.3, 0.2, 0.3, "#f59e0b"); hc.position.set(-0.4, 1.2, 0); motBL.add(hc); X.tag(b2, "BLDC мотор (Холлын мэдрэгчтэй, 4 хос туйл)");
  const motST = new T.Group(); X.add(motST, -0.4, 0.22, 1.4); const b3 = X.rbox(0.9, 0.85, 0.85, 0.08, "#111827", { r: 0.5, m: 0.4 }); b3.position.y = 0.2; motST.add(b3); const b3c = X.rbox(0.92, 0.85, 0.5, 0.06, "#9ca3af", { m: 0.8, r: 0.3 }); b3c.position.y = 0.2; motST.add(b3c); X.tag(b3, "Алхамт мотор NEMA17 (1.8°/алхам, 2 фаз)");
  const shaft = new T.Group(); shaft.position.set(0.5, 0.84, 1.4); X.g.add(shaft); const sh = X.cyl(0.07, 0.07, 1.4, "#c7ccd4", { m: 0.85, r: 0.25, seg: 12 }); sh.rotation.z = Math.PI / 2; sh.position.x = 0.7; shaft.add(sh);
  const disk = new T.Group(); disk.position.set(1.3, 0, 0); shaft.add(disk); const dk = X.cyl(0.55, 0.55, 0.08, "#e5e7eb", { m: 0.6, seg: 32 }); dk.rotation.z = Math.PI / 2; disk.add(dk); const mk = X.box(0.1, 0.45, 0.06, "#dc2626"); mk.position.set(0.05, 0.25, 0); disk.add(mk); X.tag(dk, "Инерцийн диск (тэмдэгтэй) + энкодер");
  const brake = X.rbox(0.9, 1.1, 1.0, 0.06, "#0f766e", { r: 0.5 }); X.add(brake, 2.5, 0.22, 1.4); X.tag(brake, "Гистерезисийн тормоз (ачааллын момент T_L)");
  const drvB = pcb(X, 1.8, 1.2, "#14532d"); X.add(drvB, -2.6, 0.04, 2.1); X.tag(drvB.children[0], "Драйверийн хавтан: H-гүүр / 3ф гүүр (MOSFET), гүйдлийн мэдрэгч, микроконтроллер");
  const drvL = [0, 1, 2, 3, 4, 5].map((k) => { const l = lamp(X, "#22c55e", 0.05); l.g.rotation.x = -Math.PI / 2; l.g.position.set(-0.6 + (k % 3) * 0.6, 0.05, k < 3 ? -0.3 : 0.3); drvB.add(l.g); return l; });
  const ps = psu3D(X); X.add(ps.g, 6.4, 0.04, -1.2, -0.55); const brR = resBank(X, 1.1, 2); X.add(brR.g, 4.4, 0.04, 2.3); X.tag(brR.g.children[0], "Тоормосны резистор (сэргээх энергийн chopper)");
  probe(X, scope, 0, [-2.6, 0.6, 2.0]); probe(X, scope, 1, [-2.2, 0.6, 2.2]); probe(X, scope, 2, [-1.0, 1.0, 1.6]);
  const lbl = X.label("", [0.6, 2.0, 1.4]);
  function show() { const d = X.p.drv; motDC.visible = d === "dc"; motBL.visible = d === "bldc"; motST.visible = d === "step"; drvL.forEach((l, k) => (l.g.visible = d === "bldc" || k < 4)); }
  function drawPanel() {
    const d = X.p.drv, M = MOT[d];
    pan.draw((c, W, H) => {
      const S = sch(c);
      if (d === "dc") { txt(c, "H-гүүр ба 4 квадрант (T–n)", 20, 28, { f: F(24, 800) });
        const sA = st.vab > 0, sB = st.vab < 0; S.V(60, 250, "24 В"); S.w([[60, 210], [60, 90], [300, 90]]); S.w([[60, 290], [60, 410], [300, 410]]);
        [[140, sA, !sA, "A"], [300, sB || (!sA && !X.p.pw), !sB, "B"]].forEach(([x, up, dn, n], j) => { S.Q(x, 150, "nmos", up, `S${j * 2 + 1}`); S.Q(x, 330, "nmos", dn, `S${j * 2 + 2}`); S.w([[x, 110], [x, 90]]); S.w([[x, 190], [x, 290]]); S.w([[x, 370], [x, 410]]); S.dot(x, 240); });
        S.w([[140, 240], [180, 240]]); c.strokeStyle = "#1d4ed8"; c.lineWidth = 4; c.beginPath(); c.arc(220, 240, 30, 0, TAU); c.stroke(); txt(c, "M", 220, 240, { f: F(26, 900), c: "#1d4ed8", a: "center" }); S.w([[250, 240], [300, 240]]);
        S.arr(185, 270, 255, 270, st.i[0] >= 0 ? "#e11d48" : "#2563eb", `i ${nf(st.i[0], 1)} А`);
        const nmax = 3500, tmax = 0.8, g = gplot(c, 440, 50, 570, 430, [{ pts: trail, c: "#2563eb", w: 2 }, { pts: [[rpm(), st.T]], c: "#dc2626", line: false, dots: 9 }], { xr: [-nmax, nmax], yr: [-tmax, tmax], xl: "n, эрг/мин", yl: "T, Н·м", fs: 16,
          over: (sx, sy) => { c.strokeStyle = "#475569"; c.lineWidth = 2; c.beginPath(); c.moveTo(sx(0), sy(-tmax)); c.lineTo(sx(0), sy(tmax)); c.moveTo(sx(-nmax), sy(0)); c.lineTo(sx(nmax), sy(0)); c.stroke();
            [["I мотор", 0.5, 0.5], ["II генератор", -0.5, 0.5], ["III мотор (урвуу)", -0.5, -0.5], ["IV генератор", 0.5, -0.5]].forEach(([s, a, b]) => txt(c, s, sx(a * nmax), sy(b * tmax), { f: F(18, 800), c: "#94a3b8", a: "center" })); } });
        const q = st.w >= 0 ? (st.T >= 0 ? "I" : "IV") : (st.T >= 0 ? "II" : "III"); txt(c, `Квадрант ${q}: P_DC = ${nf(st.Pdc, 0)} Вт ${st.Pdc < -1 ? "(сэргээх — тоормос/эх үүсвэр рүү)" : ""}`, 20, 470, { f: F(21, 800), c: st.Pdc < -1 ? "#16a34a" : "#0f172a" });
        txt(c, `D = ${nf(st.d, 3)} · i* = ${nf(st.iref, 2)} А · ${X.p.cl ? "каскад (хурд → гүйдэл)" : "нээлттэй (U ≈ k·ω*)"} · ${X.p.pw ? "униполяр" : "биполяр"} PWM`, 20, 505, { f: F(19, 700), c: "#475569" }); }
      else if (d === "bldc") { txt(c, "BLDC: Холлын төлөв → 6 алхамт сэлгэлт", 20, 28, { f: F(24, 800) });
        const rows = ["H3 H2 H1", "001", "011", "010", "110", "100", "101"], act = ["A+ B−", "A+ C−", "B+ C−", "B+ A−", "C+ A−", "C+ B−"];
        txt(c, "Холл (H3H2H1) → дээд+/доод− фаз", 30, 80, { f: F(19, 800), c: "#334155" });
        [5, 1, 3, 2, 6, 4].forEach((hc2, i) => { const y = 120 + i * 40, cur = st.hall === hc2; c.fillStyle = cur ? "#dcfce7" : "#f8fafc"; c.fillRect(30, y - 18, 380, 36); txt(c, hc2.toString(2).padStart(3, "0"), 60, y, { f: FM(22), c: cur ? "#16a34a" : "#334155" }); txt(c, `сектор ${i + 1}: ${act[(i + (+X.p.nref < 0 ? 3 : 0)) % 6]}`, 170, y, { f: F(20, 800), c: cur ? "#16a34a" : "#334155" }); });
        if (flt === 1) txt(c, "H2 гэмтэлтэй (үргэлж 0) — буруу сэлгэлт!", 30, 380, { f: F(20, 800), c: "#dc2626" });
        const buf = st.buf.slice(-800); gplot(c, 440, 50, 570, 380, [{ pts: buf.map((b) => [b[0] * 1e3, b[4]]), c: "#7c3aed", w: 2.5 }], { xl: "t, мс", yl: "T_e, Н·м", fs: 16 });
        txt(c, `n = ${nf(rpm(), 0)} эрг/мин · D = ${nf(st.d, 2)} · T_e = ${nf(st.T, 3)} Н·м`, 20, 470, { f: F(21, 800) }); txt(c, "Моментийн долгион — сэлгэлтийн агшинд сул фазын гүйдэл диодоор унтарна", 20, 505, { f: F(18, 700), c: "#475569" }); }
      else { txt(c, "Алхамт мотор: гүйдлийн вектор ба роторын байрлал", 20, 28, { f: F(24, 800) });
        const cx = 220, cy = 270, Rr = 160, mic = X.p.sm === "full" ? 1 : X.p.sm === "half" ? 2 : 16; c.strokeStyle = "#cbd5e1"; c.lineWidth = 2; c.beginPath(); c.arc(cx, cy, Rr, 0, TAU); c.stroke();
        for (let k = 0; k < 4 * mic; k++) { const a = k * TAU / (4 * mic) + (X.p.sm === "full" ? Math.PI / 4 : 0); c.fillStyle = "#94a3b8"; c.beginPath(); c.arc(cx + Rr * Math.cos(a), cy - Rr * Math.sin(a), mic > 4 ? 3 : 6, 0, TAU); c.fill(); }
        const ia = st.i[0] / MOT.step.I, ib = st.i[1] / MOT.step.I; sch(c).arr(cx, cy, cx + Rr * ia * (X.p.sm === "full" ? 0.707 : 1), cy - Rr * ib * (X.p.sm === "full" ? 0.707 : 1), "#dc2626", "i⃗");
        const ra = MOT.step.Nr * st.th; c.strokeStyle = "#2563eb"; c.lineWidth = 5; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Rr * 0.8 * Math.cos(ra), cy - Rr * 0.8 * Math.sin(ra)); c.stroke(); txt(c, "ротор (цахилгаан өнцөг)", cx, cy + Rr + 30, { f: F(17, 800), c: "#2563eb", a: "center" });
        const buf = st.buf.slice(-1500); gplot(c, 440, 50, 570, 380, [{ pts: buf.map((b) => [b[0] * 1e3, b[4]]), c: "#dc2626", w: 2.5 }], { xl: "t, мс", yl: "θ − θ* , °", fs: 16, lines: [{ y: 3.6, c: "#94a3b8" }, { y: -3.6, c: "#94a3b8" }] });
        txt(c, `${X.p.sm === "full" ? "Бүтэн алхам" : X.p.sm === "half" ? "Хагас алхам" : "Микро алхам 1/16"} · ${nf(st.pps, 0)} алхам/с · n = ${nf(rpm(), 0)} эрг/мин`, 20, 470, { f: F(21, 800) });
        txt(c, st.lost ? `АЛХАМ АЛДСАН: ${Math.abs(st.lost)} бүтэн алхам (${nf(Math.abs(st.lost) * 1.8, 1)}°)` : "Алхам алдаагүй (θ − θ* < 3.6°)", 20, 505, { f: F(21, 800), c: st.lost ? "#dc2626" : "#16a34a" }); }
    });
  }
  function drawScope() {
    const d = X.p.drv, b = st.buf; if (b.length < 5) return; const M = MOT[d];
    const win = d === "dc" ? 5 / (+X.p.fs * 1e3) : d === "bldc" ? Math.min(0.02, Math.max(2e-3, 2 * TAU / Math.max(1, Math.abs(st.w) * M.p))) : 0.02, t1 = b[b.length - 1][0], sel = b.filter((q) => q[0] >= t1 - win);
    const im = Math.max(0.2, ...sel.map((q) => Math.abs(q[2])));
    if (d === "dc") scope.draw({ x0: t1 - win, xdiv: win / 10, ch: [{ pts: sel.map((q) => [q[0], q[1]]), div: 10, off: 2, u: "В" }, { pts: sel.map((q) => [q[0], q[2]]), div: div125(im / 2), off: -2, u: "А" }, { pts: sel.map((q) => [q[0], q[3] * 60 / TAU]), div: 1000, off: -1, u: "эрг/мин" }, { pts: sel.map((q) => [q[0], q[4]]), div: div125(im / 2), off: -2, u: "А" }],
      title: "u_AB, i_a, n, i*", run, meas: [[`f_s ${X.p.fs} кГц · D ${nf(st.d, 3)}`, CHC[0]], [`i ${nf(st.i[0], 2)} А · Δi ${nf(mx(sel.map((q) => q[2])) - mn(sel.map((q) => q[2])), 2)} А`, CHC[1]], [`n ${nf(rpm(), 0)} эрг/мин`, CHC[2]], [`i* ${nf(st.iref, 2)} А`, CHC[3]]] });
    else if (d === "bldc") scope.draw({ x0: t1 - win, xdiv: win / 10, ch: [{ pts: sel.map((q) => [q[0], q[1]]), div: 10, off: 1.5, u: "В" }, { pts: sel.map((q) => [q[0], q[2]]), div: div125(im / 2), off: -1, u: "А" }, { pts: sel.map((q) => [q[0], q[5]]), div: 2, off: -3.8, u: "" }, { pts: sel.map((q) => [q[0], q[4]]), div: div125(Math.max(0.02, ...sel.map((q) => Math.abs(q[4]))) / 2), off: -1, u: "Н·м" }],
      title: "u_a, i_a, Холл, T_e", run, meas: [[`n ${nf(rpm(), 0)} эрг/мин`, CHC[0]], [`i_a,max ${nf(im, 2)} А`, CHC[1]], [`Холл ${st.hall.toString(2).padStart(3, "0")} · сектор ${st.sec + 1}`, CHC[2]], [`T_e ${nf(st.T, 3)} Н·м`, CHC[3]]] });
    else scope.draw({ x0: t1 - win, xdiv: win / 10, ch: [{ pts: sel.map((q) => [q[0], q[2]]), div: 1, off: 1.5, u: "А" }, { pts: sel.map((q) => [q[0], q[3]]), div: 1, off: -1.5, u: "А" }, { pts: sel.map((q) => [q[0], q[4]]), div: 2, off: -3, u: "°" }],
      title: "i_A, i_B, θ − θ*", run, meas: [[`${X.p.sm} · ${nf(st.pps, 0)} алхам/с`, CHC[0]], [`n ${nf(rpm(), 0)} эрг/мин`, CHC[1]], [`Алдсан алхам ${Math.abs(st.lost)}`, st.lost ? "#f87171" : CHC[2]], [`T_e ${nf(st.T, 3)} Н·м`, "#e2e8f0"]] });
  }
  function setChart() { const d = X.p.drv; X.chartCfg({ x: "t, с", y: d === "step" ? "n, эрг/мин · алдсан алхам ×10" : "n, эрг/мин", type: "line", series: [{ n: "n", c: "#2563eb" }, { n: d === "step" ? "n* (командын)" : "n*", c: "#94a3b8" }, { n: d === "step" ? "алдсан ×10" : "i × 100, А", c: "#dc2626" }], xr: null, yr: null, lines: [] }); }
  function restart() { st = drvState(); trail = []; tq = []; X.plotClear(); }
  function rec(tag) {
    const d = X.p.drv, M = MOT[d];
    X.row([tag || M.n, run ? "ажиллаж байна" : "зогссон", d === "step" ? `${nf(st.pps, 0)} алх/с` : nf(+X.p.nref, 0), nf(rpm(), 0), nf(st.T, 3), nf(d === "bldc" ? Math.max(...st.i.map(Math.abs)) : st.i[0], 2), d === "step" ? X.p.sm : nf(st.d, 3), nf(loadOn ? +X.p.TL : 0, 2), d === "step" ? `алдсан ${Math.abs(st.lost)}` : `P_DC ${nf(st.Pdc, 0)} Вт`]);
  }
  function verdict() {
    const d = X.p.drv, M = MOT[d];
    if (d === "dc") X.result(`DC мотор (k = ${M.k} В·с/рад, R<sub>a</sub> = ${M.R} Ом, L<sub>a</sub> = ${M.L * 1e3} мГн): n = ${nf(rpm(), 0)} эрг/мин, T = ${nf(st.T, 3)} Н·м. Хоосон явалтын хурд ω<sub>0</sub> = U/k = ${nf(M.V / M.k * 60 / TAU, 0)} эрг/мин; механик хугацааны тогтмол τ<sub>m</sub> = J·R/k² = ${nf(M.J * M.R / M.k ** 2 * 1e3, 1)} мс, цахилгаан τ<sub>e</sub> = L/R = ${nf(M.L / M.R * 1e3, 2)} мс. Гүйдлийн долгион Δi ≈ U·(1−D²)/(2·L·f<sub>s</sub>) (униполяр 2× давтамжтай). Каскад: гүйдлийн давталт 1 кГц, хурдны 20 Гц; I<sub>max</sub> = ${M.Imax} А-аар хурдатгал хязгаарлагдана. ${st.Pdc < -1 ? "<b>Сэргээх тоормос</b> — энерги DC шин рүү." : ""}`);
    else if (d === "bldc") X.result(`BLDC: n = ${nf(rpm(), 0)} эрг/мин, Холлын 3 мэдрэгч 60° тутам сэлгэлт хийж хоёр фазыг (120° дамжуулалт) тэжээнэ; трапец ЭХХ-ийн хавтгай хэсэгт момент T = 2k<sub>e</sub>·I тогтмол, сэлгэлтийн агшинд унтарч буй фазын гүйдэл диодоор урсаж <b>моментийн долгион</b> үүснэ. ${flt === 1 ? "H2 гэмтэлтэй — сектор алдагдаж момент огцом хэлбэлзэнэ/зогсоно." : ""}`);
    else X.result(`Алхамт мотор: ${nf(st.pps, 0)} алхам/с, ${X.p.sm === "full" ? "бүтэн" : X.p.sm === "half" ? "хагас" : "микро 1/16"} алхам. Байгалийн давтамж f<sub>n</sub> = (1/2π)·√(N<sub>r</sub>·K<sub>t</sub>·I/J) ≈ ${nf(Math.sqrt(MOT.step.Nr * MOT.step.Kt * MOT.step.I / MOT.step.J) / TAU, 0)} Гц — бүтэн алхмын давтамж түүнд ойртоход <b>резонанс</b>; өндөр хурдад ЭХХ (K<sub>t</sub>·ω) гүйдлийг хязгаарлаж момент буурна → <b>алхам алдах</b> (${Math.abs(st.lost)}). Микро алхам ба хурдатгалын налуу нь резонанс, алхам алдалтыг багасгана.`);
  }
  const I = {
    title: "Цахилгаан хөдөлгүүрийн драйвер: DC моторын H-гүүр (4 квадрант, каскад давталт), BLDC 6 алхамт сэлгэлт, алхамт мотор",
    goal: "<b>DC моторын H-гүүр</b>ийн 4 квадрантын ажиллагаа, униполяр/биполяр PWM-ийн гүйдлийн долгион, гүйдэл ба хурдны <b>каскад давталт</b>ын хариуг (хурдатгал, ачааллын үсрэлт, урвуулалт, сэргээх тоормос) судлах; <b>BLDC</b>-ийн Холлын мэдрэгчээр 6 алхамт сэлгэлт, фазын гүйдэл, моментийн долгионыг хэмжих; <b>алхамт мотор</b>ын бүтэн/хагас/микро алхам, резонанс, алхам алдах нөхцөлийг тогтоох.",
    kit: ["Моторын стенд: DC мотор 24 В, BLDC 24 В (Холл), NEMA17 алхамт мотор", "Драйверийн хавтан: H-гүүр, 3ф MOSFET гүүр, хоппер драйвер (микро алхам 1/16)", "Гистерезисийн тормоз (T_L), энкодер, инерцийн диск", "Тэжээл 24 В, тоормосны резистор", "Осциллограф, гүйдлийн зонд"],
    theory: "<p><b>DC мотор:</b> u = R·i + L·di/dt + k·ω, T = k·i, J·dω/dt = T − T<sub>L</sub> − B·ω. H-гүүр: биполяр u<sub>AB</sub> = ±U (D = (1+m)/2), униполяр u<sub>AB</sub> ∈ {+U, 0, −U} — гүйдлийн долгион 2 дахин давтамжтай, бага. 4 квадрант: I (мотор, урагш), II (генератор, урвуу момент), III, IV; сэргээх тоормост P<sub>DC</sub> < 0.</p>" +
      "<p><b>Каскад:</b> гүйдлийн PI (K<sub>p</sub> = L·ω<sub>c</sub>, K<sub>i</sub> = R·ω<sub>c</sub>, ω<sub>c</sub> ≈ 2π·1 кГц) + ЭХХ-ийн урьдчилсан нөхөлт; хурдны PI (ω<sub>c</sub> ≈ 2π·20 Гц, K<sub>p</sub> = J·ω<sub>c</sub>/k) гаралтыг ±I<sub>max</sub>-аар хязгаарлана.</p>" +
      "<p><b>BLDC:</b> трапец ЭХХ, Холлын 3 мэдрэгч (120°) → 6 сектор, нэг агшинд 2 фаз дамжуулна (120° дамжуулалт), T = 2k<sub>e</sub>·I; хурдыг PWM дүүргэлтээр (U ≈ 2k<sub>e</sub>ω/D). Сэлгэлтийн агшинд унтрах фазын гүйдэл диодоор урсана → моментийн долгион (≈ 10–30 %).</p>" +
      "<p><b>Алхамт мотор:</b> θ<sub>алхам</sub> = 360°/(2·m·N<sub>r</sub>) = 1.8°; микро алхам: i<sub>A</sub> = I·cos θ<sub>e</sub>, i<sub>B</sub> = I·sin θ<sub>e</sub>; T = −K<sub>t</sub>i<sub>A</sub>sin(N<sub>r</sub>θ) + K<sub>t</sub>i<sub>B</sub>cos(N<sub>r</sub>θ). Байгалийн давтамж f<sub>n</sub> = √(N<sub>r</sub>K<sub>t</sub>I/J)/2π — резонанс; хурд өсөхөд ЭХХ ба L·di/dt нь гүйдлийн өсөлтийг хязгаарлаж момент буурна → <b>pull-out</b>, алхам алдах.</p>",
    safety: "Эргэлдэх голд хүрэхгүй, хамгаалах тор; урвуулах, тоормослоход DC шингийн хүчдэл өснө (тоормосны резистор). Алхамт моторын драйверийг тэжээлтэй үед салгахгүй.",
    steps: ["Драйвер сонгож моторыг эхлүүлнэ", "DC: униполяр/биполяр PWM-ийн гүйдлийн долгионыг харьцуулна", "DC: каскад давталтаар хурдны алхам, ачааллын үсрэлтийн хариуг хэмжинэ", "DC: чиглэл солих/сөрөг T_L-ээр 4 квадрант, сэргээх тоормосыг ажиглана", "BLDC: Холлын төлөв, фазын гүйдэл, моментийн долгионыг хэмжинэ", "Алхамт: бүтэн/хагас/микро алхамыг харьцуулж резонансыг олно", "Алхамт: алхмын давтамжийг өсгөж алхам алдах хязгаарыг тогтооно"],
    params: [
      { k: "drv", n: "Драйвер / мотор", opts: [["dc", "DC мотор, H-гүүр"], ["bldc", "BLDC, 6 алхам (Холл)"], ["step", "Алхамт мотор"]], v: "dc" },
      { k: "nref", n: "Хурдны даалгавар n* (DC, BLDC)", u: "эрг/мин", min: -3000, max: 3000, step: 50, v: 2000 },
      { k: "TL", n: "Ачааллын момент T_L (үсрэлтээр)", u: "Н·м", min: -0.4, max: 0.6, step: 0.01, v: 0.3 },
      { k: "cl", n: "Хаалттай давталт (каскад / хурдны PI)", bool: true, v: true },
      { k: "fs", n: "PWM давтамж f_s", u: "кГц", min: 2, max: 40, step: 1, v: 20 },
      { k: "pw", n: "Униполяр PWM (DC)", bool: true, v: true },
      { k: "pps", n: "Алхмын давтамж (алхамт)", u: "алхам/с", min: 20, max: 3000, step: 10, v: 400 },
      { k: "sm", n: "Алхмын горим", opts: [["full", "Бүтэн алхам"], ["half", "Хагас алхам"], ["micro", "Микро 1/16"]], v: "full" },
    ],
    actions: [{ k: "run", n: "Эхлүүлэх / зогсоох", icon: "play", pri: true }, { k: "rev", n: "Чиглэл солих", icon: "reset" }, { k: "load", n: "Ачааллын үсрэлт (T_L)", icon: "bolt" }, { k: "rec", n: "Хэмжих", icon: "rec" }, { k: "res", n: "Резонансын хайлт (алхамт)", icon: "timer" }, { k: "flt", n: "Гэмтэл оруулах", icon: "zap" }],
    chart: { x: "t, с", y: "n", type: "line", series: [{ n: "n" }] },
    cols: ["Мотор", "Төлөв", "n* / алх/с", "n, эрг/мин", "T_e, Н·м", "I, А", "D / горим", "T_L, Н·м", "Тайлбар"],
    view: { pos: [0.3, 6.4, 12.4], target: [0.2, 1.5, -0.4] },
    reset() { run = false; loadOn = false; flt = 0; X.act("run", { on: false }); X.act("load", { on: false }); X.result(null); restart(); setChart(); show(); },
    onParam(k) { if (k === "drv") { restart(); setChart(); show(); X.result(null); } if (k === "pw") X.step(1); if (k === "sm") X.step(5); if (k === "pps" && X.p.drv === "step") X.step(6); dirty = true; },
    onAction(k) {
      if (k === "run") { run = !run; X.act("run", { on: run }); X.step(0); if (X.p.drv === "bldc") X.step(4); if (run && X.p.drv === "dc" && X.p.cl) X.step(2); }
      else if (k === "rev") { X.setParam("nref", -+X.p.nref); if (!run) { run = true; X.act("run", { on: true }); } X.step(3); X.note(`n* = ${X.p.nref} эрг/мин — урвуулалтын үед гүйдэл сөрөг болж (II/IV квадрант) энерги буцна.`); }
      else if (k === "load") { loadOn = !loadOn; X.act("load", { on: loadOn }); X.note(loadOn ? `Ачаалал T_L = ${X.p.TL} Н·м${+X.p.TL < 0 ? " (сөрөг — гол түлхэж байна: генератор горим)" : ""}` : "Ачаалал салгав"); if (X.p.drv === "dc") X.step(2); }
      else if (k === "rec") { rec(); verdict(); }
      else if (k === "res") { if (X.p.drv !== "step") { X.setParam("drv", "step"); restart(); setChart(); show(); }
        const M = MOT.step, base = { drv: "step", nref: 0, TL: 0.02, cl: false, fs: 20e3, pw: true, sm: X.p.sm, acc: 1e6, run: true, flt };
        [60, 100, 140, 180, 220, 300, 600, 1200, 2400].forEach((p) => { const s = drvState(); drvStep(s, Object.assign({}, base, { pps: p }), 0.25); X.row([`Резонансын хайлт`, "тест", `${p} алх/с`, nf(s.w * 60 / TAU, 0), "—", "—", X.p.sm, "0.02", `алдсан ${Math.abs(s.lost)}`]); });
        X.step(5); X.note(`f_n ≈ ${nf(Math.sqrt(M.Nr * M.Kt * M.I / M.J) / TAU, 0)} Гц орчимд бүтэн алхамд алхам алдагдана; микро алхамд илүү тогтвортой.`); verdict(); }
      else if (k === "flt") { flt = (flt + 1) % 2; const d = X.p.drv; X.note(flt ? (d === "dc" ? "Гэмтэл: гүйдлийн мэдрэгчийн офсет +1.5 А — момент алдаатай, сул явалтад гүйдэл урсана." : d === "bldc" ? "Гэмтэл: Холлын мэдрэгч H2 тасарсан (үргэлж 0)." : "Гэмтэл: B фазын ороомог тасарсан — момент хагас, алхам алдана.") : "Гэмтэлгүй.", !!flt); }
      dirty = true;
    },
    tick(dt) {
      const o = O(), M = MOT[o.drv], simT = Math.min(dt, 0.05) * M.slow;
      drvStep(st, o, simT); tEv += dt;
      if (o.drv === "step" && st.lost && Math.abs(st.lost) !== st.lostShown) { st.lostShown = Math.abs(st.lost); X.note(`Алхам алдлаа: ${Math.abs(st.lost)} бүтэн алхам! (${nf(st.pps, 0)} алх/с, ${X.p.sm})`, true); X.step(6); }
      shaft.rotation.x = -st.th; [motDC, motBL].forEach((g) => (g.children[0].rotation.x = 0));
      const pq = st.vab; drvL.forEach((l, k) => { if (o.drv === "dc") l.set(k === 0 ? pq > 0 : k === 1 ? pq < 0 : k === 2 ? st.i[0] > 0.1 : st.i[0] < -0.1, k < 2 ? "#22c55e" : "#ef4444"); else if (o.drv === "bldc") { const [H, Lw] = BTAB[(st.sec + (o.nref < 0 ? 3 : 0)) % 6]; l.set(k < 3 ? k === H : k - 3 === Lw); } else l.set(k < 2 ? Math.abs(st.i[k]) > 0.2 : false); });
      brR.heat(clamp(-st.Pdc / 60, 0, 1));
      if (gP(dt)) { const t = st.t; X.plot(0, t, rpm()); X.plot(1, t, o.drv === "step" ? st.pps * (o.sm === "full" ? 1 : o.sm === "half" ? 0.5 : 1 / 16) * 0.3 : (run ? o.nref : 0)); X.plot(2, t, o.drv === "step" ? Math.abs(st.lost) * 10 : st.i[0] * 100); trail.push([rpm(), st.T]); if (trail.length > 300) trail.shift(); }
      if (gT(dt) || dirty) { dirty = false; drawScope(); drawPanel(); ps.set("24.00 V", `${nf(Math.max(0, st.Pdc) / 24, 2)} A`); setL(lbl, `n ${nf(rpm(), 0)} эрг/мин · T ${nf(st.T, 3)} Н·м${o.drv === "step" && st.lost ? " · АЛХАМ АЛДСАН" : ""}`); }
    },
    read() {
      const d = X.p.drv, M = MOT[d], q = st.w >= 0 ? (st.T >= 0 ? "I" : "IV") : (st.T >= 0 ? "II" : "III");
      const base = [["Мотор", M.n], ["Хурд n", nf(rpm(), 0), "эрг/мин"], ["Момент T_e", nf(st.T, 3), "Н·м"], ["Загварчлалын хугацаа", nf(st.t, 3), "с"]];
      if (d === "dc") return base.concat([["Гүйдэл i / i*", `${nf(st.i[0], 2)} / ${nf(st.iref, 2)} А`], ["Дүүргэлт D", nf(st.d, 3)], ["Квадрант", q], ["P_DC", nf(st.Pdc, 0), "Вт"], ["ЭХХ k·ω", nf(M.k * st.w, 2), "В"], ["τ_m / τ_e", `${nf(M.J * M.R / M.k ** 2 * 1e3, 1)} / ${nf(M.L / M.R * 1e3, 2)} мс`]]);
      if (d === "bldc") return base.concat([["Фазын гүйдэл a/b/c", st.i.map((x) => nf(x, 2)).join(" / ") + " А"], ["Холл (H3H2H1) / сектор", `${st.hall.toString(2).padStart(3, "0")} / ${st.sec + 1}`], ["PWM дүүргэлт", nf(st.d, 3)], ["Шугамын ЭХХ 2k_e·ω", nf(2 * M.ke * st.w, 2), "В"], ["Цахилгаан давтамж", nf(Math.abs(st.w) * M.p / TAU, 1), "Гц"]]);
      return base.concat([["Алхмын давтамж", nf(st.pps, 0), "алхам/с"], ["Горим", X.p.sm], ["i_A / i_B", `${nf(st.i[0], 2)} / ${nf(st.i[1], 2)} А`], ["θ − θ*", nf((st.th - st.pos) / D2R, 2), "°"], ["Алдсан алхам", Math.abs(st.lost)], ["Байгалийн давтамж f_n", nf(Math.sqrt(M.Nr * M.Kt * M.I / M.J) / TAU, 0), "Гц"]]);
    },
    busy: () => run,
    snap: () => ({ run, loadOn, flt }),
    load(s) { if (!s) return; run = !!s.run; loadOn = !!s.loadOn; flt = s.flt ? 1 : 0; X.act("run", { on: run }); X.act("load", { on: loadOn }); show(); },
  };
  shadow(bed);
  return I;
};

/* ============================ eff — хувиргагчийн алдагдал, ашигт үйл, дулаан, радиатор ============================ */
// Синхрон buck 400 → 200 В (D = 0.5), P_н 1–5 кВт. Алдагдал: HS/LS дамжуулалт (R_on(T) эсвэл U₀ + r·I), сэлгэлт E_on(I_v) + E_off(I_p) (∝ U·I),
// диодын сэргээлт Q_rr·U·f (Si), dead-time 2·t_dt·f·U_SD·I, Steinmetz P_v = k·f^α·B̂^β (ферритэн цөм), Cu (DC + AC), конденсаторын ESR,
// хаалтын драйвер 2·Q_g·U_g·f, тогтмол (удирдлага, сэнс). Дулаан: хоёр сэлгүүр нэг радиатор дээр, T_j-ээс R_on хамаарна (давталтаар).
const EFT = {
  si: { n: "Si IGBT 650 В + Si FRD", c: "#64748b", V0: 0.8, r: 0.025, kT: 0.004, Eon: 0.6e-3, Eoff: 0.5e-3, Qrr: 0.5e-6, Qg: 100e-9, Vg: 23, tdt: 500e-9, Vsd: 1.3, Rjc: 0.6, Tjm: 150, igbt: true },
  sic: { n: "SiC MOSFET 650 В / 40 мОм", c: "#16a34a", Ron: 0.04, kT: 0.003, Eon: 60e-6, Eoff: 25e-6, Qrr: 0.06e-6, Qg: 60e-9, Vg: 23, tdt: 100e-9, Vsd: 3.5, Rjc: 0.5, Tjm: 175 },
  gan: { n: "GaN HEMT 650 В / 50 мОм", c: "#7c3aed", Ron: 0.05, kT: 0.008, Eon: 20e-6, Eoff: 6e-6, Qrr: 0, Qg: 6e-9, Vg: 6, tdt: 30e-9, Vsd: 2.5, Rjc: 0.4, Tjm: 150 },
};
const RHA = [[2.0, "Жижиг (байгалийн) 2.0 K/Вт"], [1.0, "Дунд (байгалийн) 1.0 K/Вт"], [0.5, "Том (байгалийн) 0.5 K/Вт"], [0.15, "Сэнстэй (албадмал) 0.15 K/Вт"]];
function effCalc(o) {
  const Vin = 400, Vo = 200, D = 0.5, Pn = o.Pn * 1e3, Po = Pn * o.ld / 100, I = Po / Vo, f = o.fs * 1e3, T = EFT[o.tech];
  const L = 250e-6 * (3e3 / Pn), dI = Vin * D * (1 - D) / (L * f), Iv = I - dI / 2, Ip = I + dI / 2, I2 = I * I + dI * dI / 12;
  const dB = 0.12 * (1e5 / f) * 1, Bpk = 0.22 * (I / (Pn / Vo)) + dB / 2, Ve = 5e-5 * (Pn / 3e3), Pfe = 3.2 * f ** 1.4 * (dB / 2) ** 2.5 * Ve * (o.flt === 2 ? 2.5 : 1);
  const DCR = 0.03 * (3e3 / Pn), Pcu = DCR * I * I + DCR * (1 + 3 * Math.sqrt(f / 20e3)) * dI * dI / 12, Pcap = 0.02 * dI * dI / 12 + 0.01 * I * I * D * (1 - D) * (o.flt === 1 ? 6 : 1);
  const Pg = 2 * T.Qg * T.Vg * f + 0.5, Pfix = 3 + (o.Rha === 0.15 ? 5 : 0);
  const Rha = o.Rha, Rch = 0.2;
  const swl = (Tj) => { const k = 1 + 0.003 * (Tj - 25), Eon = T.Eon * (Vin / 400) * Math.max(Iv, T.igbt ? 0.05 * I : 0) / 20 * k, Eoff = T.Eoff * (Vin / 400) * Math.max(Ip, 0) / 20 * k;
    const Err = T.Qrr * Math.sqrt(Math.max(Iv, 0.1) / 20) * k * Vin * (T.igbt ? 1 : 0.5); return { Psw: (Eon + Eoff) * f, Prr: Err * f + (T.igbt ? 0.25 * T.Qrr * Vin * f : 0) }; };
  const cond = (Tj, duty) => T.igbt ? (duty === D ? duty * (T.V0 * I + T.r * (1 + T.kT * (Tj - 25)) * I2) : (1 - D) * (1.0 * I + 0.015 * I2)) : duty * T.Ron * (1 + T.kT * (Tj - 25)) * I2;
  const Pdt = 2 * T.tdt * f * T.Vsd * I;
  let Tj1 = o.Ta + 30, Tj2 = o.Ta + 20, it = 0, run = false, r = {};
  for (; it < 50; it++) { const s = swl(Tj1), Phs = cond(Tj1, D) + s.Psw, Pls = cond(Tj2, 1 - D) + s.Prr + Pdt, Th = o.Ta + (Phs + Pls) * Rha, n1 = Th + Phs * (T.Rjc + Rch), n2 = Th + Pls * (T.Rjc + Rch);
    r = { Phs, Pls, Th, s }; if (!Number.isFinite(n1) || n1 > 400) { run = true; Tj1 = 400; break; } if (Math.abs(n1 - Tj1) < 0.01 && Math.abs(n2 - Tj2) < 0.01) { Tj1 = n1; Tj2 = n2; break; } Tj1 = 0.5 * (Tj1 + n1); Tj2 = 0.5 * (Tj2 + n2); }
  const Pc1 = cond(Tj1, D), Pc2 = cond(Tj2, 1 - D), Ploss = r.Phs + r.Pls + Pfe + Pcu + Pcap + Pg + Pfix;
  const parts = [["Дамж. HS", Pc1, "#2563eb"], ["Дамж. LS", Pc2, "#60a5fa"], ["Сэлгэлт", r.s.Psw, "#dc2626"], ["Q_rr", r.s.Prr, "#f97316"], ["Dead-t", Pdt, "#f59e0b"], ["Цөм", Pfe, "#16a34a"], ["Зэс", Pcu, "#a16207"], ["Конд.", Pcap, "#0891b2"], ["Драйвер", Pg, "#7c3aed"], ["Тогтмол", Pfix, "#64748b"]];
  return { Po, I, dI, L, dB, Bpk, sat: Bpk > 0.38, Pfe, Pcu, Pcap, Pg, Pfix, Pdt, Psw: r.s.Psw, Prr: r.s.Prr, Pc1, Pc2, Phs: r.Phs, Pls: r.Pls, Ploss, eta: Po / (Po + Ploss) * 100, Th: Math.min(r.Th, 400), Tj1: Math.min(Tj1, 400), Tj2: Math.min(Tj2, 400), run, parts, Psemi: r.Phs + r.Pls, T, Rha,
    Rreq: Math.max(0, (Math.min(125, T.Tjm - 25) - o.Ta - Math.max(r.Phs, r.Pls) * (T.Rjc + Rch)) / Math.max(r.Phs + r.Pls, 1e-6)), Tind: o.Ta + (Pfe + Pcu) * 4.5 };
}

ME.eff = (X) => {
  const R = rng(9090), gT = gate(5);
  let r = null, ir = false, etaS = [], fsS = [], flt = 0, dirty = true;
  const O = (o2 = {}) => Object.assign({ tech: X.p.tech, Pn: +X.p.Pn, ld: +X.p.ld, fs: +X.p.fs, Rha: +X.p.Rha, Ta: +X.p.Ta, flt }, o2);
  function calc() { r = effCalc(O()); dirty = true; setChart(); }
  /* ---------------- 3D: хувиргагчийн туршилтын стенд ---------------- */
  const { scope, pan } = rig(X, { sx: -3.4, px: 3.3, ptag: "Алдагдлын задаргаа, дулааны хэлхээ" });
  const box = new T.Group(); X.add(box, -0.3, 0.04, 1.3);
  const base = X.box(3.4, 0.08, 2.2, "#cbd5e1", { m: 0.5 }); box.add(base); [-1, 1].forEach((sx) => { const w = X.box(0.05, 0.6, 2.2, "#cbd5e1", { m: 0.5 }); w.position.x = sx * 1.7; box.add(w); }); X.tag(base, "3 кВт синхрон buck хувиргагч (нээлттэй хайрцаг), 400 → 200 В");
  const hs = heatsink(X, 1.6, 0.6, 1.3, 13); hs.position.set(-0.7, 0.08, 0.1); box.add(hs); X.tag(hs.children[0], "Радиатор (R_th,ha сонгоно)");
  const hsM = own(X, "#b8c0ca", { m: 0.75, r: 0.35, e: "#ff3b1f", ei: 0 }); hs.children.forEach((m) => (m.material = hsM));
  const sw = [0, 1].map((i) => { const d = to247(X, i ? "LS" : "HS", 0.8); d.g.position.set(-1.15 + i * 0.9, 0.8, 0.82); box.add(d.g); const m = own(X, "#1c1f24", { r: 0.6, e: "#ff4d1f", ei: 0 }); d.body.material = m; X.tag(d.body, i ? "Доод сэлгүүр (синхрон шулуутгагч)" : "Дээд сэлгүүр (хатуу сэлгэлт)"); return m; });
  const indG = new T.Group(); indG.position.set(0.8, 0.08, 0.1); box.add(indG); const cM = own(X, "#4b5563", { r: 0.6, e: "#ff4d1f", ei: 0 }); [-0.3, 0.3].forEach((x) => { const e = X.box(0.18, 0.75, 0.7, cM); e.position.x = x; indG.add(e); }); const top = X.box(0.78, 0.15, 0.7, cM); top.position.y = 0.75; indG.add(top);
  const wnd = X.cyl(0.24, 0.24, 0.55, own(X, "#b45309", { m: 0.6, r: 0.35, e: "#ff4d1f", ei: 0 }), { seg: 20 }); wnd.position.y = 0.1; indG.add(wnd); X.tag(top, "Хүчний ороомог (ферритэн E-цөм): Steinmetz цөмийн + Cu алдагдал");
  [0, 1, 2].forEach((i) => { const c = ecap(X, 0.2, 0.6, "#111827", "450V"); c.position.set(1.3, 0.08, -0.6 + i * 0.45); box.add(c); });
  const fan = fan3D(X, 0.8); fan.g.rotation.y = Math.PI / 2; X.add(fan.g, -2.05, 1.0, 1.4); fan.g.rotation.y = Math.PI / 2;
  const pa = X.device({ w: 2.4, h: 1.4, d: 1.6, color: "#f1f5f9", screen: { w: 2.0, h: 0.75, bg: "#04110c", fg: "#7dffb2", px: 320 }, label: "ЧАДЛЫН АНАЛИЗАТОР" }); X.add(pa.g, 3.6, 0.04, 1.6, -0.3); X.tag(pa.g.children[0], "Нарийвчлалтай чадлын анализатор (±0.05 %), P_in, P_out, η");
  const ps = psu3D(X, { label: "DC 400 В / 6 кВт" }); X.add(ps.g, 6.4, 0.04, -1.2, -0.55);
  const cam = new T.Group(); X.add(cam, -5.6, 0.04, 2.3, 0.6); const leg = X.cyl(0.04, 0.06, 1.4, "#334155"); cam.add(leg); const cb = X.rbox(0.5, 0.4, 0.7, 0.05, "#f59e0b"); cb.position.y = 1.4; cam.add(cb); const lens = X.cyl(0.13, 0.13, 0.15, "#111827"); lens.rotation.x = Math.PI / 2; lens.position.set(0, 1.6, 0.42); cam.add(lens); X.tag(cb, "Дулааны камер (IR)");
  probe(X, scope, 0, [-0.9, 1.2, 2.0]); probe(X, scope, 1, [0.6, 0.8, 1.6]);
  const lbl = X.label("", [-0.3, 1.9, 2.2]);
  function drawPanel() {
    if (!r) return;
    pan.draw((c, W, H) => {
      txt(c, `${EFT[X.p.tech].n}, ${X.p.Pn} кВт, ачаалал ${X.p.ld} %, f_s ${X.p.fs} кГц`, 20, 28, { f: F(23, 800) });
      // хуримтлагдсан багана
      const x0 = 30, y0 = 70, w = 130, h = 390, tot = r.Ploss; let y = y0 + h;
      r.parts.forEach(([n, v, cc]) => { const hh = v / Math.max(tot, 1e-6) * h; c.fillStyle = cc; c.fillRect(x0, y - hh, w, hh); if (hh > 22) txt(c, `${n} ${nf(v, 1)}`, x0 + w + 10, y - hh / 2, { f: F(16, 800), c: cc }); y -= hh; });
      txt(c, `Σ ${nf(tot, 1)} Вт`, x0, y0 - 18, { f: F(21, 800) }); txt(c, `η = ${nf(r.eta, 2)} %`, x0, y0 + h + 30, { f: F(26, 900), c: "#16a34a" });
      // дулааны хэлхээ
      const S = sch(c), bx = 520; txt(c, "Дулааны хэлхээ", bx, 78, { f: F(21, 800) });
      const node = (x, yy, n, v, hot) => { c.fillStyle = hot ? "#fee2e2" : "#f1f5f9"; rr(c, x - 70, yy - 28, 140, 56, 12); c.fill(); txt(c, n, x, yy - 10, { f: F(17, 800), a: "center" }); txt(c, nf(v, 0) + " °C", x, yy + 14, { f: F(20, 800), c: hot ? "#dc2626" : "#0f172a", a: "center" }); };
      node(bx + 70, 130, "T_j HS", r.Tj1, r.Tj1 > 125); node(bx + 330, 130, "T_j LS", r.Tj2, r.Tj2 > 125);
      S.R(bx + 70, 220, true, `R_jc+R_ch ${nf(r.T.Rjc + 0.2, 2)}`); S.R(bx + 330, 220, true, ""); S.w([[bx + 70, 158], [bx + 70, 180]]); S.w([[bx + 330, 158], [bx + 330, 180]]); S.w([[bx + 70, 260], [bx + 70, 290], [bx + 330, 290], [bx + 330, 260]]);
      node(bx + 200, 320, "T_h", r.Th, r.Th > 100); S.R(bx + 200, 410, true, `R_th,ha ${X.p.Rha}`); S.w([[bx + 200, 348], [bx + 200, 370]]); node(bx + 200, 480, "T_a", +X.p.Ta, false); S.w([[bx + 200, 450], [bx + 200, 452]]);
      txt(c, `P_HS ${nf(r.Phs, 1)} Вт · P_LS ${nf(r.Pls, 1)} Вт → радиатор ${nf(r.Psemi, 1)} Вт`, bx - 10, 545, { f: F(18, 800), c: "#b45309" });
      txt(c, `Шаардлагатай R_th,ha ≤ ${nf(r.Rreq, 2)} K/Вт ${r.Rha <= r.Rreq ? "✓" : "✗"} · B̂ ${nf(r.Bpk * 1000, 0)} мТл${r.sat ? " — ХАНАЛТ!" : ""}`, bx - 10, 578, { f: F(18, 800), c: r.Rha <= r.Rreq && !r.sat ? "#16a34a" : "#dc2626" });
    });
  }
  function drawScope() {
    if (!r) return; const f = +X.p.fs * 1e3, Ts = 1 / f, tr2 = { si: 60e-9, sic: 15e-9, gan: 4e-9 }[X.p.tech], pts = [], ip = [];
    for (let k = 0; k <= 800; k++) { const t = k / 800 * 2 * Ts, ph = (t % Ts) / Ts, tt = t % Ts; let v; if (ph < 0.5) v = 400 * clamp(tt / tr2, 0, 1); else v = 400 * clamp(1 - (tt - 0.5 * Ts) / tr2, 0, 1); pts.push([t, v]); ip.push([t, ph < 0.5 ? r.I - r.dI / 2 + r.dI * ph * 2 : r.I + r.dI / 2 - r.dI * (ph - 0.5) * 2]); }
    scope.draw({ x0: 0, xdiv: Ts / 5, ch: [{ pts, div: 200, off: -1, u: "В" }, { pts: ip, div: div125(Math.max(1, r.I + r.dI) / 2.5), off: -3.5, u: "А" }], title: "u_sw, i_L", run: true,
      meas: [[`dv/dt ≈ ${nf(400 / tr2 / 1e9, 1)} кВ/мкс`, CHC[0]], [`I_L ${nf(r.I, 2)} А · ΔI ${nf(r.dI, 2)} А`, CHC[1]], [`P_out ${nf(r.Po, 0)} Вт`, "#e2e8f0"], [`η ${nf(r.eta, 2)} %`, "#4ade80"]] });
  }
  function setChart() {
    if (!r) return; const gv = X.p.gv;
    if (gv === "bars") { X.chartCfg({ x: "Алдагдлын бүрэлдэхүүн", y: "P, Вт", series: [], lines: [], xr: null, yr: null }); X.bars(r.parts.map(([n, v, c]) => [n, +v.toFixed(2), c])); }
    else if (gv === "eta") { X.bars(null); X.chartCfg({ x: "Ачаалал, %", y: "η, %", type: "line", series: Object.keys(EFT).map((k) => ({ n: EFT[k].n.split(" ")[0] + " " + EFT[k].n.split(" ")[1], c: EFT[k].c })).concat([{ n: "Хэмжилт", c: "#dc2626" }]), xr: [0, 120], yr: [85, 100], lines: [] });
      Object.keys(EFT).forEach((k, i) => { const a = []; for (let l = 5; l <= 120; l += 5) a.push([l, effCalc(O({ tech: k, ld: l })).eta]); X.plotSet(i, a); }); X.plotSet(3, etaS); }
    else { X.bars(null); X.chartCfg({ x: "f_s, кГц", y: "P, Вт", type: "line", series: [{ n: "Нийт", c: "#0f172a" }, { n: "Сэлгэлт+Q_rr", c: "#dc2626" }, { n: "Соронзон (цөм+Cu)", c: "#16a34a" }, { n: "Дамжуулалт", c: "#2563eb" }], xr: [10, 300], yr: null, lines: [{ x: +X.p.fs, n: "одоо", c: "#94a3b8" }] });
      const a = [[], [], [], []]; for (let f = 10; f <= 300; f += 5) { const q = effCalc(O({ fs: f })); a[0].push([f, q.Ploss]); a[1].push([f, q.Psw + q.Prr]); a[2].push([f, q.Pfe + q.Pcu]); a[3].push([f, q.Pc1 + q.Pc2]); } a.forEach((s, i) => X.plotSet(i, s)); }
  }
  function rec(tag, q = r) { const n = () => 1 + 0.0005 * R.g(); X.row([tag || EFT[X.p.tech].n, X.p.ld, X.p.fs, nf(q.Po * n(), 0), nf((q.Po + q.Ploss) * n(), 0), nf(q.Ploss, 1), nf(q.eta, 2), nf(q.Tj1, 0), nf(q.Th, 0), q.sat ? "ханалт!" : nf(q.Bpk * 1000, 0) + " мТл"]); }
  function verdict() {
    const top = r.parts.slice().sort((a, b) => b[1] - a[1]).slice(0, 3).map(([n, v]) => `${n} ${nf(v, 1)} Вт`).join(", ");
    X.result(`<b>${EFT[X.p.tech].n}</b>, P<sub>o</sub> = ${nf(r.Po, 0)} Вт, f<sub>s</sub> = ${X.p.fs} кГц: P<sub>алд</sub> = <b>${nf(r.Ploss, 1)} Вт</b>, η = <b>${nf(r.eta, 2)} %</b>. Гол алдагдал: ${top}. ` +
      `T<sub>j</sub> (HS/LS) = ${nf(r.Tj1, 0)}/${nf(r.Tj2, 0)} °C, T<sub>h</sub> = ${nf(r.Th, 0)} °C (${RHA.find((q) => q[0] === r.Rha)?.[1] || ""}); T<sub>j</sub> ≤ 125 °C-д R<sub>th,ha</sub> ≤ ${nf(r.Rreq, 2)} K/Вт ${r.Rha <= r.Rreq ? "— хангаж байна" : "— <b>том радиатор/сэнс хэрэгтэй</b>"}. ` +
      `Цөм: ΔB = ${nf(r.dB * 1000, 0)} мТл, B̂ = ${nf(r.Bpk * 1000, 0)} мТл${r.sat ? " — <b>ханалт</b> (f<sub>s</sub>-г өсгө эсвэл L-ийг ихэсгэ)" : ""}. Si → SiC → GaN: сэлгэлтийн энерги ба Q<sub>rr</sub> багасаж f<sub>s</sub>-г өсгөх, ороомгийг жижигрүүлэх боломж олгоно.`);
  }
  const I = {
    title: "Цахилгаан хувиргагчийн үр ашиг: алдагдлын задаргаа, η(ачаалал), f_s-ийн оновчлол, Si / SiC / GaN, дулааны эсэргүүцэл, радиатор сонголт",
    goal: "1–5 кВт синхрон buck хувиргагчийн <b>алдагдлын задаргаа</b>г (дамжуулалт, сэлгэлт, диодын сэргээлт, dead-time, цөмийн — Steinmetz, ороомгийн Cu, конденсатор, хаалтын драйвер, тогтмол) тооцож чадлын анализатороор хэмжсэн <b>η</b>-тэй тулгах; <b>η(ачаалал)</b> муруй, <b>f<sub>s</sub>-ийн оновчлол</b> (сэлгэлт ↔ соронзон алдагдал); <b>Si IGBT, SiC MOSFET, GaN HEMT</b>-ийг харьцуулах; <b>дулааны эсэргүүцлийн хэлхээ</b>гээр T<sub>j</sub>-г тооцож радиатор (R<sub>th,ha</sub>), сэнс сонгох.",
    kit: ["3 кВт синхрон buck хувиргагч (400 → 200 В), сольж болох сэлгүүр: Si IGBT, SiC MOSFET, GaN HEMT", "Ферритэн E-цөмт ороомог (250 мкГн·3 кВт/P_н)", "Радиатор (2.0, 1.0, 0.5 K/Вт), сэнс (0.15 K/Вт)", "DC тэжээл 400 В / 6 кВт, электрон ачаалал", "Нарийвчлалтай чадлын анализатор, дулааны камер, осциллограф"],
    theory: "<p><b>Дамжуулалт:</b> MOSFET P = D·I²<sub>rms</sub>·R<sub>on</sub>(T<sub>j</sub>), I²<sub>rms</sub> = I² + ΔI²/12; IGBT P = D(U<sub>0</sub>I + rI²). <b>Сэлгэлт:</b> P<sub>sw</sub> = f<sub>s</sub>·[E<sub>on</sub>(I<sub>v</sub>) + E<sub>off</sub>(I<sub>p</sub>)]·(U/U<sub>ref</sub>); <b>сэргээлт</b> P<sub>rr</sub> ≈ Q<sub>rr</sub>·U·f<sub>s</sub>; <b>dead-time</b> P = 2t<sub>dt</sub>f<sub>s</sub>U<sub>SD</sub>I; <b>драйвер</b> P = 2Q<sub>g</sub>U<sub>g</sub>f<sub>s</sub>.</p>" +
      "<p><b>Соронзон:</b> Steinmetz P<sub>v</sub> = k·f<sup>α</sup>·B̂<sup>β</sup> (феррит α ≈ 1.4, β ≈ 2.5), ΔB = L·ΔI/(N·A<sub>e</sub>), ΔI = U<sub>in</sub>D(1−D)/(Lf<sub>s</sub>); Cu: P = R<sub>DC</sub>I² + R<sub>AC</sub>ΔI²/12 (скин/ойрын нөлөө). f<sub>s</sub> ↑ → цөм ↓, сэлгэлт ↑ → <b>оновчтой f<sub>s</sub></b>.</p>" +
      "<p><b>η</b> = P<sub>o</sub>/(P<sub>o</sub> + ΣP); хөнгөн ачаалалд тогтмол ба сэлгэлтийн, хүнд ачаалалд дамжуулалтын (∝ I²) алдагдал давамгайлна — η-ийн оргил P<sub>тогтмол+сэлг</sub> = P<sub>дамж</sub> орчимд.</p>" +
      "<p><b>Дулаан:</b> T<sub>j</sub> = T<sub>a</sub> + ΣP·R<sub>th,ha</sub> + P<sub>i</sub>(R<sub>th,jc</sub> + R<sub>th,ch</sub>); радиатор: R<sub>th,ha</sub> ≤ (T<sub>j,max</sub> − T<sub>a</sub> − P<sub>i</sub>(R<sub>jc</sub>+R<sub>ch</sub>))/ΣP. Байгалийн конвекцоор ≈ 0.5 K/Вт хүртэл, түүнээс бага бол сэнс (албадмал).</p>",
    safety: "400 В DC — хайрцаг нээлттэй үед зөвхөн хамгаалалтын хаалттай стендэд; конденсатор цэнэгээ алдсаныг шалгах. Радиатор, ороомог 100 °C хүрч болно — дулааны камераар хэмжинэ.",
    steps: ["Технологи, P_н, ачааллыг сонгож чадлын анализатороор η-г хэмжинэ", "Алдагдлын задаргааг (багана) шинжилнэ", "η(ачаалал) муруйг хэмжиж оргил цэгийг олно", "f_s-ийн цуврал хийж оновчтой давтамжийг тодорхойлно", "Si, SiC, GaN-ийг ижил нөхцөлд харьцуулна", "Дулааны хэлхээгээр T_j-г тооцож радиатор, сэнс сонгоно"],
    params: [
      { k: "tech", n: "Сэлгүүрийн технологи", opts: Object.entries(EFT).map(([k, v]) => [k, v.n]), v: "sic" },
      { k: "Pn", n: "Нэрлэсэн чадал P_н", u: "кВт", min: 1, max: 5, step: 0.5, v: 3 },
      { k: "ld", n: "Ачаалал", u: "%", min: 5, max: 120, step: 5, v: 50 },
      { k: "fs", n: "Сэлгэлтийн давтамж f_s", u: "кГц", min: 10, max: 300, step: 5, v: 100 },
      { k: "Rha", n: "Радиатор R_th,ha", opts: RHA.map(([v, n]) => [String(v), n]), v: "1" },
      { k: "Ta", n: "Орчны температур T_a", u: "°C", min: 0, max: 60, step: 5, v: 35 },
      { k: "gv", n: "График", opts: [["bars", "Алдагдлын задаргаа"], ["eta", "η(ачаалал), Si/SiC/GaN"], ["fs", "Алдагдал(f_s)"]], v: "bars" },
    ],
    actions: [{ k: "rec", n: "Хэмжих (анализатор)", icon: "rec", pri: true }, { k: "esw", n: "η(ачаалал) цуврал", icon: "timer" }, { k: "fopt", n: "f_s оновчлол", icon: "search" }, { k: "cmp", n: "Si / SiC / GaN харьцуулах", icon: "check" }, { k: "hs", n: "Радиатор сонгох (автомат)", icon: "reset" }, { k: "ir", n: "Дулааны камер", icon: "zap" }, { k: "flt", n: "Гэмтэл оруулах", icon: "bolt" }],
    chart: { x: "", y: "P, Вт", series: [] },
    cols: ["Технологи", "Ачаалал, %", "f_s, кГц", "P_o, Вт", "P_in, Вт", "ΣP, Вт", "η, %", "T_j HS, °C", "T_h, °C", "B̂"],
    view: { pos: [0.3, 6.4, 12.4], target: [0.2, 1.5, -0.5] },
    reset() { etaS = []; fsS = []; ir = false; flt = 0; X.act("ir", { on: false }); X.result(null); calc(); },
    onParam(k) { if (k === "fs") X.step(3); if (k === "tech") X.step(4); if (k === "Rha") X.step(5); calc(); },
    onAction(k) {
      if (!r) calc();
      if (k === "rec") { rec(); etaS.push([+X.p.ld, r.eta]); X.step(0); X.step(1); verdict(); setChart(); if (r.Tj1 > EFT[X.p.tech].Tjm) X.note(`T_j = ${nf(r.Tj1, 0)} °C > T_j,max — радиатор хангалтгүй!`, true); }
      else if (k === "esw") { const l0 = +X.p.ld; etaS = []; [10, 20, 30, 50, 75, 100, 120].forEach((l) => { const q = effCalc(O({ ld: l })); rec(`η(ачаалал) ${l} %`, q); etaS.push([l, q.eta + 0.02 * R.g()]); }); X.setParam("gv", "eta"); setChart(); X.step(2); const best = etaS.reduce((a, b) => (b[1] > a[1] ? b : a)); X.note(`η-ийн оргил ≈ ${nf(best[1], 2)} % (${best[0]} % ачаалалд).`); }
      else if (k === "fopt") { let best = null; for (let f = 10; f <= 300; f += 5) { const q = effCalc(O({ fs: f })); if (!q.sat && (!best || q.Ploss < best.q.Ploss)) best = { f, q }; } X.setParam("gv", "fs"); setChart(); if (best) { rec(`f_s оновчтой ${best.f} кГц`, best.q); X.note(`Оновчтой f_s ≈ ${best.f} кГц (ΣP ${nf(best.q.Ploss, 1)} Вт, η ${nf(best.q.eta, 2)} %). Бага f_s-д цөм ханах/их ΔB, өндөрт сэлгэлт давамгайлна.`); } X.step(3); }
      else if (k === "cmp") { Object.keys(EFT).forEach((t) => rec(EFT[t].n, effCalc(O({ tech: t })))); X.setParam("gv", "eta"); setChart(); X.step(4); }
      else if (k === "hs") { const opt = RHA.map(([v]) => v).filter((v) => v <= effCalc(O({ Rha: v })).Rreq); const pick = opt.length ? Math.max(...opt) : 0.15; X.setParam("Rha", String(pick)); calc(); X.step(5); X.note(`Шаардлагатай R_th,ha ≤ ${nf(r.Rreq, 2)} K/Вт → сонгосон: ${RHA.find((q) => q[0] === pick)[1]}${pick === 0.15 && r.Rreq < 0.15 ? " — сэнстэй ч хангалтгүй, f_s/ачааллыг бууруул!" : ""}.`); }
      else if (k === "ir") { ir = !ir; X.act("ir", { on: ir }); }
      else if (k === "flt") { flt = (flt + 1) % 3; X.note(["Гэмтэлгүй.", "Гэмтэл: оролтын конденсаторын ESR өссөн (×6) — алдагдал, халалт.", "Гэмтэл: ороомгийн цөм хагарсан/буруу материал — цөмийн алдагдал ×2.5."][flt], flt > 0); calc(); }
      dirty = true;
    },
    tick(dt) {
      if (!r) calc();
      if (+X.p.Rha === 0.15) fan.rotor.rotation.z -= dt * 25; fan.g.visible = +X.p.Rha === 0.15;
      const heat = (T) => ir ? clamp((T - 30) / 90, 0, 1) * 1.6 : clamp((T - 90) / 80, 0, 1) * 0.8;
      hsM.emissiveIntensity = heat(r.Th); sw[0].emissiveIntensity = heat(r.Tj1); sw[1].emissiveIntensity = heat(r.Tj2); cM.emissiveIntensity = wnd.material.emissiveIntensity = heat(r.Tind);
      if (gT(dt) || dirty) { dirty = false; drawScope(); drawPanel(); const n = 1 + 0.0003 * R.g(); setL(pa.scr, [`Pin ${nf((r.Po + r.Ploss) * n, 1)} W`, `Pout ${nf(r.Po * n, 1)} W`, `η ${nf(r.eta, 2)} %`]); ps.set("400.0 V", `${nf((r.Po + r.Ploss) / 400, 2)} A`);
        setL(lbl, ir ? `IR: T_h ${nf(r.Th, 0)} °C · L ${nf(r.Tind, 0)} °C · T_j ${nf(r.Tj1, 0)} °C` : `η ${nf(r.eta, 2)} % · ΣP ${nf(r.Ploss, 0)} Вт`); }
    },
    read() {
      if (!r) return [];
      return [["P_o / I_o", `${nf(r.Po, 0)} Вт / ${nf(r.I, 2)} А`], ["L / ΔI_L", `${nf(r.L * 1e6, 0)} мкГн / ${nf(r.dI, 2)} А`], ["Дамжуулалт HS / LS", `${nf(r.Pc1, 2)} / ${nf(r.Pc2, 2)} Вт`], ["Сэлгэлт / Q_rr / dead-time", `${nf(r.Psw, 2)} / ${nf(r.Prr, 2)} / ${nf(r.Pdt, 2)} Вт`], ["Цөм (Steinmetz) / Cu", `${nf(r.Pfe, 2)} / ${nf(r.Pcu, 2)} Вт`],
        ["ΔB / B̂", `${nf(r.dB * 1000, 0)} / ${nf(r.Bpk * 1000, 0)} мТл${r.sat ? " ханалт!" : ""}`], ["Конденсатор / драйвер / тогтмол", `${nf(r.Pcap, 2)} / ${nf(r.Pg, 2)} / ${nf(r.Pfix, 1)} Вт`], ["ΣP алдагдал", nf(r.Ploss, 1), "Вт"], ["η", nf(r.eta, 2), "%"],
        ["T_j HS / LS", `${nf(r.Tj1, 0)} / ${nf(r.Tj2, 0)} °C`], ["T_h (радиатор)", nf(r.Th, 0), "°C"], ["Шаардлагатай R_th,ha", nf(r.Rreq, 2), "K/Вт"], ["Ороомгийн температур", nf(r.Tind, 0), "°C"]];
    },
    busy: () => false,
    snap: () => ({ etaS, ir, flt }),
    load(s) { if (!s) return; etaS = Array.isArray(s.etaS) ? s.etaS : []; ir = !!s.ir; flt = clamp(s.flt | 0, 0, 2); X.act("ir", { on: ir }); calc(); },
  };
  shadow(box);
  return I;
};

/* ============================ sim — хүчний хэлхээний загварчлал: интеграцийн арга, дундажлагдсан загвар, G_vd, Type II ============================ */
// Сэлгүүрийн загвар ẋ = A(s)·x + b(s), x = [i_L, u_C]: Эйлер (ил), трапец (далд, 2×2), RK4; жишиг — RK4, h = T_s/400.
// Жижиг дохио: buck G_vd = U_in(1+sCr_c)/(1+s(L/R+Cr_c)+s²LC); boost/flyback — баруун хагас хавтгайн тэгтэй. Type II — Венаблийн k-фактор.
const SMT = { buck: { n: "Buck 12 → 5 В", Vin: 12, Vo: 5 }, boost: { n: "Boost 5 → 12 В", Vin: 5, Vo: 12 }, fly: { n: "Flyback 48 → 12 В (n = 2:1)", Vin: 48, Vo: 12, n: 2 }, rlc: { n: "RLC шүүлтүүр (алхам 12 В)", Vin: 12, Vo: 12 } };
const FS0 = 100e3, RC0 = 0.05, VM = 1, VREF = 2.5;
const smD = (tp) => tp === "buck" ? 5 / 12 : tp === "boost" ? 1 - 5 / 12 : tp === "fly" ? 1 / 3 : 1;
// A, b тухайн сэлгүүрийн төлөвт (flyback — хоёрдогч тал руу шилжүүлсэн L)
function smAB(tp, s, p) {
  const L = p.L, C = p.C, R = p.R, Vin = SMT[tp].Vin, Vi2 = tp === "fly" ? Vin / SMT.fly.n : Vin;
  const k = 1 + RC0 / R, Aon = [-(0.02 + RC0 / k) / L, -1 / (k * L), (1 - RC0 / (k * R)) / C, -1 / (k * R * C)], Aiso = [-0.02 / L, 0, 0, -1 / (k * R * C)];
  if (tp === "buck" || tp === "rlc") return [Aon, [(tp === "rlc" || s ? Vin : 0) / L, 0]];
  if (tp === "boost") return s ? [Aiso, [Vin / L, 0]] : [Aon, [Vin / L, 0]];
  return s ? [Aiso, [Vi2 / L, 0]] : [Aon, [0, 0]];
}
function smRun(tp, p, meth, h, Tsim, nOut = 600) {
  const D = smD(tp), sw = (t) => tp === "rlc" ? 1 : ((t * FS0) % 1) < D ? 1 : 0, out = [], N = Math.ceil(Tsim / h), every = Math.max(1, Math.floor(N / nOut));
  let x = [0, 0], blow = false;
  const f = (t, y) => { const [A, b] = smAB(tp, sw(t), p); return [A[0] * y[0] + A[1] * y[1] + b[0], A[2] * y[0] + A[3] * y[1] + b[1]]; };
  for (let n = 0; n < N; n++) {
    const t = n * h;
    if (meth === "euler") { const d = f(t, x); x = [x[0] + h * d[0], x[1] + h * d[1]]; }
    else if (meth === "rk4") x = rk4(f, t, x, h);
    else { const [A, b0] = smAB(tp, sw(t), p), [, b1] = smAB(tp, sw(t + h), p), a = 1 - h / 2 * A[0], bb = -h / 2 * A[1], c = -h / 2 * A[2], d = 1 - h / 2 * A[3];
      const r0 = x[0] + h / 2 * (A[0] * x[0] + A[1] * x[1]) + h / 2 * (b0[0] + b1[0]), r1 = x[1] + h / 2 * (A[2] * x[0] + A[3] * x[1]) + h / 2 * (b0[1] + b1[1]), det = a * d - bb * c; x = [(r0 * d - bb * r1) / det, (a * r1 - c * r0) / det]; }
    if (tp !== "rlc" && x[0] < 0) x[0] = 0; // диод: DCM
    if (!Number.isFinite(x[0]) || Math.abs(x[1]) > 1e4) { blow = true; break; }
    if (n % every === 0) out.push([t, x[1], x[0]]);
  }
  return { out, blow, steps: N };
}
// дундажлагдсан загвар (d тасралтгүй), хаалттай давталт Type II-оор, ачааллын үсрэлт t_step
function smAvgCL(tp, p, comp, Tsim, tStep) {
  const D0 = smD(tp), Vin = SMT[tp].Vin, Vi2 = tp === "fly" ? Vin / SMT.fly.n : Vin, H = VREF / SMT[tp].Vo, h = 0.2e-6, out = [];
  let x = [0, 0, 0, 0]; // i, v, q1 (интегратор), q2 (туйл)
  const A = comp ? comp.wI : 0, B = comp ? comp.wI * (1 / comp.wz - 1 / comp.wp) : 0;
  const f = (t, y) => { const R = t >= tStep ? p.R / 2 : p.R, u = comp ? y[2] + y[3] : D0 * VM, d = tp === "rlc" ? 1 : clamp(u / VM, 0, 0.9), bk = tp === "buck" || tp === "rlc", ic = bk ? y[0] : (1 - d) * y[0], vo = (y[1] + RC0 * ic) / (1 + RC0 / R), e = VREF - H * vo;
    let di; if (bk) di = (d * Vin - vo - 0.02 * y[0]) / p.L; else if (tp === "boost") di = (Vin - (1 - d) * vo - 0.02 * y[0]) / p.L; else di = (d * Vi2 - (1 - d) * vo - 0.02 * y[0]) / p.L;
    const dv = (ic - vo / R) / p.C;
    return [di, dv, comp ? A * e : 0, comp ? comp.wp * (B * e - y[3]) : 0]; };
  if (comp) x[2] = D0 * VM; x[1] = SMT[tp].Vo * (comp ? 1 : 0); x[0] = tp === "buck" || tp === "rlc" ? x[1] / p.R : x[1] / p.R / (1 - D0);
  const N = Math.ceil(Tsim / h); for (let n = 0; n < N; n++) { x = rk4(f, n * h, x, h); if (!x.every(Number.isFinite)) break; if (n % 25 === 0) out.push([n * h, x[1], x[0]]); }
  return out;
}
// G_vd(jω) ба Type II
function smG(tp, p, w) {
  const D = smD(tp), s = C(0, w), L = p.L, Cc = p.C, R = p.R, one = C(1), zc = cadd(one, cmul(s, C(Cc * RC0)));
  if (tp === "buck" || tp === "rlc") return cmul(C(SMT[tp].Vin), cdiv(zc, cadd(cadd(one, cmul(s, C(L / R + Cc * RC0))), cmul(cmul(s, s), C(L * Cc)))));
  const Le = L, D1 = 1 - D, Vg = tp === "fly" ? SMT.fly.Vin / SMT.fly.n : SMT.boost.Vin, K = tp === "boost" ? Vg / D1 ** 2 : Vg / D1 ** 2, wz = R * D1 * D1 / (Le * (tp === "fly" ? D : 1));
  return cmul(C(K), cdiv(cmul(csub(one, cmul(s, C(1 / wz))), zc), cadd(cadd(one, cmul(s, C(Le / (R * D1 * D1)))), cmul(cmul(s, s), C(Le * Cc / (D1 * D1))))));
}
const C = (a, b = 0) => [a, b], cadd = (a, b) => [a[0] + b[0], a[1] + b[1]], csub = (a, b) => [a[0] - b[0], a[1] - b[1]], cmul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
const cdiv = (a, b) => { const d = b[0] * b[0] + b[1] * b[1] || 1e-30; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; }, cabs = (a) => Math.hypot(a[0], a[1]), carg = (a) => Math.atan2(a[1], a[0]);
const smGc = (cp, w) => cp ? cdiv(cmul(C(cp.wI), cadd(C(1), C(0, w / cp.wz))), cmul(C(0, w), cadd(C(1), C(0, w / cp.wp)))) : C(1);
function smDesign(tp, p, fc, pm) {
  const wc = TAU * fc, H = VREF / SMT[tp].Vo, Gp = cmul(smG(tp, p, wc), C(H / VM));
  let php = 0; for (let e = 0; e <= lg(fc) + 1e-9; e += 0.01) { const f = Math.min(10 ** e, fc), a = carg(smG(tp, p, TAU * f)) / D2R; while (a - php > 180) php += 360; while (a - php < -180) php -= 360; php = a + Math.round((php - a) / 360) * 360; }
  const boost = pm - 90 - php;
  const feas = boost < 85, bst = clamp(boost, 0, 85), k = Math.tan((bst / 2 + 45) * D2R), wz = wc / k, wp = wc * k;
  const g0 = cmul(Gp, cdiv(cadd(C(1), C(0, wc / wz)), cmul(C(0, wc), cadd(C(1), C(0, wc / wp))))), wI = 1 / Math.max(cabs(g0), 1e-12);
  const R1 = 10e3, Ct = 1 / (wI * R1), R2 = 1 / (wz * Ct * (1 - wz / wp)), C1 = Ct * (1 - wz / wp), C2 = Ct * wz / wp;
  return { wI, wz, wp, k, boost, feas, php, R1, R2, C1, C2, H };
}
function smBode(tp, p, cp) {
  const pts = [], H = VREF / SMT[tp].Vo; let fc = null, pmM = null, gm = null, prevM = null, prevP = null;
  for (let e = 1; e <= 5.0001; e += 0.02) { const f = 10 ** e, w = TAU * f, Gp = cmul(smG(tp, p, w), C(H / VM)), Gc = smGc(cp, w), Tl = cmul(Gp, Gc);
    let ph = carg(Tl) / D2R; if (pts.length) { const pp = pts[pts.length - 1].pT; while (ph - pp > 180) ph -= 360; while (ph - pp < -180) ph += 360; }
    const mT = 20 * lg(cabs(Tl)); pts.push({ f, mG: 20 * lg(cabs(Gp)), pG: carg(Gp) / D2R, mC: 20 * lg(cabs(Gc)), mT, pT: ph });
    if (prevM != null && prevM > 0 && mT <= 0 && fc == null) { fc = f; pmM = 180 + ph; } if (prevP != null && prevP > -180 && ph <= -180 && gm == null) gm = -mT; prevM = mT; prevP = ph; }
  let pu = pts.map((q) => q.pG); for (let i = 1; i < pu.length; i++) { while (pu[i] - pu[i - 1] > 180) pu[i] -= 360; while (pu[i] - pu[i - 1] < -180) pu[i] += 360; } pts.forEach((q, i) => (q.pG = pu[i]));
  return { pts, fc, pm: pmM, gm };
}

ME.sim = (X) => {
  const R = rng(8080), gT = gate(5);
  let tr = null, ref = null, avgO = null, cl = null, cp = null, bd = null, meas = [], cm = "bode", dirty = true, pend = true, pendT = 0;
  const P = () => ({ L: +X.p.L * 1e-6, C: +X.p.C * 1e-6, R: +X.p.R });
  const Tsim = 2e-3;
  function sim() {
    pend = false; const tp = X.p.top, p = P(), h = +X.p.h * 1e-6;
    tr = smRun(tp, p, X.p.meth, h, Tsim); ref = smRun(tp, p, "rk4", 1 / FS0 / 200, Tsim); avgO = smAvgCL(tp, p, null, Tsim, 1);
    cp = smDesign(tp, p, +X.p.fc * 1e3, +X.p.pm); bd = smBode(tp, p, cp); dirty = true; setChart();
  }
  const errOf = () => { if (!tr || !ref) return NaN; let e = 0; const rv = ref.out; for (const [t, v] of tr.out) { const k = clamp(Math.round(t / Tsim * (rv.length - 1)), 0, rv.length - 1); e = Math.max(e, Math.abs(v - rv[k][1])); } return tr.blow ? Infinity : e; };
  /* ---------------- 3D: загварчлалын ширээ, прототип, сүлжээний анализатор ---------------- */
  const { scope, pan } = rig(X, { sx: -3.4, px: 3.3, ptag: "Загварчлалын программын дэлгэц: G_vd, G_c, T(s) Боде, Type II" });
  const board = pcb(X, 3.0, 1.8); X.add(board, -0.4, 0.04, 1.3); X.tag(board.children[0], "Прототип хувиргагч (хэмжилтийн цэгтэй)");
  const L1 = toroid(X, 0.4, 0.14, "#6b7280", 18); L1.rotation.x = -Math.PI / 2; L1.position.set(0.2, 0.2, 0); board.add(L1);
  [0, 1].forEach((i) => { const c = ecap(X, 0.2, 0.6, "#1e3a8a", "C"); c.position.set(0.9 + i * 0.45, 0, 0.2); board.add(c); });
  const q = to247(X, "MOSFET", 0.7); q.g.position.set(-0.9, 0.4, 0.3); board.add(q.g);
  const opa = X.box(0.4, 0.08, 0.3, "#111827"); opa.position.set(-0.6, 0.05, -0.5); board.add(opa); X.tag(opa, "Type II компенсатор (ОУ, R₁ R₂ C₁ C₂)");
  const na = X.device({ w: 2.6, h: 1.4, d: 1.8, color: "#e2e8f0", screen: { w: 1.9, h: 0.7, bg: "#0b1220", fg: "#38bdf8", px: 320 }, knobs: [[0.95, 0.3]], label: "СҮЛЖЭЭНИЙ АНАЛИЗАТОР" }); X.add(na.g, 3.6, 0.04, 1.6, -0.3); X.tag(na.g.children[0], "Давтамжийн хариуны анализатор (10 Гц–100 кГц, тарилгын трансформатор)");
  const inj = toroid(X, 0.25, 0.09, "#0f766e", 12); inj.rotation.x = -Math.PI / 2; X.add(inj, 1.8, 0.3, 1.9); X.tag(inj.children[0], "Тарилгын трансформатор (R_inj 10 Ом давталтад)");
  const lap = X.monitor({ w: 2.0, h: 1.2 }); X.add(lap.g, 6.1, 0.04, -1.0, -0.55); X.tag(lap.mesh, "Загварчлалын программ: интеграцийн арга, алхам");
  probe(X, scope, 0, [0.9, 0.7, 1.5]); probe(X, scope, 1, [0.2, 0.5, 1.3]); X.wire([2.5, 0.6, 1.6], [1.9, 0.4, 1.9], "#0f766e", { sag: 0.2, r: 0.03 });
  const lbl = X.label("", [-0.4, 1.4, 2.0]);
  function drawPanel() {
    if (!bd) return; const tp = X.p.top;
    pan.draw((c, W, H) => {
      txt(c, `${SMT[tp].n}: G_vd, G_c, T = G_c·G_vd·H/V_M`, 20, 28, { f: F(23, 800) });
      const pts = bd.pts, mk = (k) => pts.map((q) => [q.f, q[k]]), lines = bd.fc ? [{ x: bd.fc, n: `f_c ${fHz(bd.fc)}`, c: "#16a34a" }] : [];
      gplot(c, 300, 44, 715, 285, [{ pts: mk("mG"), c: "#2563eb", w: 2.5 }, { pts: mk("mC"), c: "#f59e0b", w: 2.5, dash: [8, 5] }, { pts: mk("mT"), c: "#dc2626", w: 3.5 }], { logx: true, xr: [10, 1e5], yr: [-60, 80], yl: "|·|, дБ", fs: 16, lines: [{ y: 0, c: "#64748b" }, ...lines] });
      gplot(c, 300, 325, 715, 300, [{ pts: mk("pG"), c: "#2563eb", w: 2.5 }, { pts: mk("pT"), c: "#dc2626", w: 3.5 }], { logx: true, xr: [10, 1e5], yr: [-270, 90], yt: [-270, -180, -90, 0, 90], yl: "∠, °", xl: "f, Гц (log)", fs: 16, lines: [{ y: -180, c: "#64748b" }, ...lines] });
      const rows = [["— G_vd·H/V_M", "#2563eb"], ["- - G_c (Type II)", "#f59e0b"], ["— T (давталт)", "#dc2626"], [""], [`D = ${nf(smD(tp), 3)}, f_s = 100 кГц`], [`f₀ = ${fHz(1 / (TAU * Math.sqrt(+X.p.L * 1e-6 * +X.p.C * 1e-6)) * (tp === "buck" || tp === "rlc" ? 1 : 1 - smD(tp)))}`],
        [tp === "boost" || tp === "fly" ? `RHP тэг ${fHz(+X.p.R * (1 - smD(tp)) ** 2 / (+X.p.L * 1e-6 * (tp === "fly" ? smD(tp) : 1)) / TAU)}` : `ESR тэг ${fHz(1 / (TAU * +X.p.C * 1e-6 * RC0))}`], [""],
        [`k = ${nf(cp.k, 2)}, φ_boost = ${nf(cp.boost, 0)}°`, cp.feas ? "#0f172a" : "#dc2626"], [`f_z = ${fHz(cp.wz / TAU)}, f_p = ${fHz(cp.wp / TAU)}`], [`R₁ 10 к, R₂ ${nf(cp.R2 / 1e3, 2)} к`], [`C₁ ${nf(cp.C1 * 1e9, 2)} нФ, C₂ ${nf(cp.C2 * 1e12, 0)} пФ`], [""],
        [`f_c = ${bd.fc ? fHz(bd.fc) : "—"}`, "#16a34a"], [`PM = ${bd.pm != null ? nf(bd.pm, 1) + "°" : "—"}`, bd.pm != null && bd.pm < 30 ? "#dc2626" : "#16a34a"], [`GM = ${bd.gm != null ? nf(bd.gm, 1) + " дБ" : "∞"}`, "#16a34a"]];
      rows.forEach(([s, cc], i) => s && txt(c, s, 16, 70 + i * 34, { f: F(19, 800), c: cc || "#334155" }));
      if (!cp.feas) txt(c, "φ_boost > 85° — Type III шаардлагатай!", 16, H - 20, { f: F(19, 800), c: "#dc2626" });
    });
  }
  function drawScope() {
    if (!tr) return; const sel = (o, k) => o.map((q) => [q[0], q[k]]), vm = Math.max(1, ...ref.out.map((q) => Math.abs(q[1]))), im = Math.max(0.2, ...ref.out.map((q) => Math.abs(q[2]))), e = errOf();
    scope.draw({ x0: 0, xdiv: Tsim / 10, ch: [{ pts: sel(tr.out, 1), div: div125(vm / 3), off: -3, u: "В" }, { pts: sel(ref.out, 1), div: div125(vm / 3), off: -3, u: "В" }, { pts: sel(tr.out, 2), div: div125(im / 2.5), off: -3.5, u: "А" }, { pts: sel(avgO, 1), div: div125(vm / 3), off: -3, u: "В" }],
      title: "Эхлэлийн шилжилт", run: false, meas: [[`${{ euler: "Эйлер", trap: "Трапец", rk4: "RK4" }[X.p.meth]}, h = ${X.p.h} мкс`, CHC[0]], ["Жишиг RK4 (T_s/200)", CHC[1]], [`Алхмын тоо ${tr.steps}`, CHC[2]], [tr.blow ? "ТОГТВОРГҮЙ (тархсан)!" : `max|e| = ${nf(e, 3)} В`, tr.blow || e > 0.5 ? "#f87171" : CHC[3]]] });
  }
  function setChart() {
    if (!bd) return;
    if (cm === "bode") { X.chartCfg({ x: "lg f (Гц)", y: "|T|, дБ", type: "line", series: [{ n: "|G_vd·H/V_M|", c: "#2563eb" }, { n: "|T|", c: "#dc2626" }, { n: "Хэмжилт (анализатор)", c: "#16a34a" }], xr: [1, 5], yr: [-60, 80], lines: [{ y: 0, c: "#64748b" }] });
      X.plotSet(0, bd.pts.map((q) => [lg(q.f), q.mG])); X.plotSet(1, bd.pts.map((q) => [lg(q.f), q.mT])); X.plotSet(2, meas); }
    else { X.chartCfg({ x: "t, мс", y: "U_o, В", type: "line", series: [{ n: "Type II хаалттай", c: "#dc2626" }, { n: "Нээлттэй (D тогтмол)", c: "#94a3b8" }, { n: "", c: "#16a34a" }], xr: null, yr: null, lines: [{ y: SMT[X.p.top].Vo, c: "#64748b" }, { x: 1, n: "R → R/2", c: "#f59e0b" }] });
      X.plotSet(0, (cl?.c || []).map((q) => [q[0] * 1e3, q[1]])); X.plotSet(1, (cl?.o || []).map((q) => [q[0] * 1e3, q[1]])); X.plotSet(2, []); }
  }
  function rowM(tag) { const e = errOf(); X.row([tag || SMT[X.p.top].n, { euler: "Эйлер", trap: "Трапец", rk4: "RK4" }[X.p.meth], X.p.h, tr.steps, tr.blow ? "тархсан" : nf(e, 4), bd.fc ? nf(bd.fc / 1e3, 2) : "—", bd.pm != null ? nf(bd.pm, 1) : "—", bd.gm != null ? nf(bd.gm, 1) : "∞", cl ? `давалт ${nf(cl.os, 1)} %, t_s ${nf(cl.ts * 1e3, 2)} мс` : "—"]); }
  function verdict() {
    const e = errOf(), meth = { euler: "Эйлер (ил)", trap: "трапец (далд)", rk4: "RK4" }[X.p.meth], h = +X.p.h, Ts = 10;
    X.result(`<b>${meth}</b>, h = ${h} мкс (T<sub>s</sub> = 10 мкс-ийн ${nf(h / Ts * 100, 1)} %): ${tr.blow ? "<b>тархсан (тогтворгүй)</b> — ил аргын тогтворжилтын муж |1 + hλ| < 1 зөрчигдөв" : `max|e| = ${nf(e, 3)} В`}. ${h >= Ts / 2 ? "Алхам T_s-тэй ойролцоо — сэлгэлтийн агшин алдагдаж дүүргэлт гажина (aliasing)." : ""} Трапец нь A-тогтвортой (хэлбэлзэл унтрахгүй, «рингинг»), Эйлер нь бага чийгшилтэй LC-д энергийг өсгөнө, RK4 ωh < 2.8 үед нарийвчлалтай. ` +
      `Жижиг дохионы загвар: f<sub>c</sub> = ${bd.fc ? fHz(bd.fc) : "—"}, <b>PM = ${bd.pm != null ? nf(bd.pm, 1) : "—"}°</b>, GM = ${bd.gm != null ? nf(bd.gm, 1) + " дБ" : "∞"}${X.p.top === "boost" || X.p.top === "fly" ? " (RHP тэгийн улмаас f<sub>c</sub> ≤ f<sub>RHP</sub>/5 байх ёстой)" : ""}.${cl ? ` Ачааллын үсрэлтэд давалт/доош уналт ${nf(cl.os, 1)} %, тогтворжих хугацаа ${nf(cl.ts * 1e3, 2)} мс (PM бага бол хэлбэлзэлтэй).` : ""}`);
  }
  const I = {
    title: "Хүчний хэлхээний загварчлал: шилжилтийн шинжилгээ, интеграцийн арга ба алхам, дундажлагдсан ба жижиг дохионы загвар, Боде, Type II компенсатор",
    goal: "Buck / boost / flyback / RLC хэлхээний <b>шилжилтийн загварчлал</b>ыг Эйлер, трапец, RK4 аргаар өөр өөр алхмаар хийж жишиг шийдтэй харьцуулан <b>тогтворжилт, нарийвчлал</b>-ыг үнэлэх; сэлгүүрийн ба <b>дундажлагдсан</b> загварыг харьцуулах; <b>U<sub>o</sub>/d дамжуулах функц</b>ийн Боде диаграмм (резонанс, ESR тэг, RHP тэг)-ыг гаргаж сүлжээний анализаторын хэмжилттэй тулгах; <b>Type II</b> компенсаторыг k-фактор аргаар тохируулж ашиг ба фазын нөөц, ачааллын үсрэлтийн хариуг шалгах.",
    kit: ["Загварчлалын программ (SPICE/PLECS маягийн), компьютер", "Прототип хувиргагч (L 5–500 мкГн, C 10–1000 мкФ), Type II ОУ компенсатор", "Давтамжийн хариуны (сүлжээний) анализатор, тарилгын трансформатор", "Тоон осциллограф"],
    theory: "<p><b>Тоон интеграц:</b> ẋ = A(s)x + b. Эйлер x<sub>n+1</sub> = x<sub>n</sub> + h·f — ил, тогтвортой муж |1 + hλ| < 1 (бага чийгшилтэй LC-д үргэлж энергийг өсгөнө); трапец x<sub>n+1</sub> = x<sub>n</sub> + h/2·(f<sub>n</sub> + f<sub>n+1</sub>) — далд, A-тогтвортой; RK4 — 4-р эрэмбэ, ωh < 2.8. Алхам h ≪ T<sub>s</sub> ба ≪ 1/ω<sub>0</sub> байх ёстой; h ≈ T<sub>s</sub> үед сэлгэлт алдагдана.</p>" +
      "<p><b>Дундажлагдсан загвар</b> (CCM): buck L·dī/dt = d·U<sub>in</sub> − ū, boost L·dī/dt = U<sub>in</sub> − (1−d)ū. Шугаманчлахад <b>G<sub>vd</sub></b>: buck U<sub>in</sub>·(1+sCr<sub>c</sub>)/(1 + s(L/R) + s²LC); boost (U<sub>o</sub>/(1−D))·(1 − sL/(R(1−D)²))/(1 + sL/(R(1−D)²) + s²LC/(1−D)²) — <b>баруун хагас хавтгайн тэг</b> ω<sub>RHP</sub> = R(1−D)²/L.</p>" +
      "<p><b>Type II:</b> G<sub>c</sub> = ω<sub>I</sub>(1 + s/ω<sub>z</sub>)/(s(1 + s/ω<sub>p</sub>)); k-фактор: φ<sub>boost</sub> = PM − 90° − ∠G<sub>p</sub>(jω<sub>c</sub>), k = tan(φ<sub>boost</sub>/2 + 45°), f<sub>z</sub> = f<sub>c</sub>/k, f<sub>p</sub> = k·f<sub>c</sub>, ω<sub>I</sub>-г |T(jω<sub>c</sub>)| = 1-ээр. ОУ: ω<sub>z</sub> = 1/(R<sub>2</sub>C<sub>1</sub>), ω<sub>p</sub> ≈ 1/(R<sub>2</sub>C<sub>2</sub>), ω<sub>I</sub> = 1/(R<sub>1</sub>(C<sub>1</sub>+C<sub>2</sub>)). Зөвлөмж: f<sub>c</sub> ≤ f<sub>s</sub>/10, PM 45–60°, GM ≥ 10 дБ.</p>",
    safety: "Прототипт сүлжээний анализаторын тарилгыг бага далайцаар (≤ 50 мВ) эхэлж, давталт тогтворгүй болбол тэжээлийг даруй таслах.",
    steps: ["Топологи, L, C, R-г сонгож RK4, жижиг алхмаар эхлэлийн шилжилтийг загварчилна", "Эйлер, трапец, RK4-ийг ижил алхмаар харьцуулна", "Алхмыг ихэсгэж тогтворгүй болох ба сэлгэлт алдагдах хязгаарыг олно", "Сэлгүүрийн ба дундажлагдсан загварыг харьцуулна", "G_vd-ийн Боде диаграмм, резонанс, RHP тэгийг тодорхойлно", "Type II-г k-фактороор тохируулж f_c, PM, GM-г шалгана", "Ачааллын үсрэлтийн хариуг (давалт, t_s) хэмжинэ"],
    params: [
      { k: "top", n: "Топологи", opts: Object.entries(SMT).map(([k, v]) => [k, v.n]), v: "buck" },
      { k: "meth", n: "Интеграцийн арга", opts: [["euler", "Эйлер (ил)"], ["trap", "Трапец (далд)"], ["rk4", "Рунге–Кутта 4"]], v: "rk4" },
      { k: "h", n: "Интеграцийн алхам h", u: "мкс", min: 0.05, max: 12, step: 0.05, v: 0.1 },
      { k: "L", n: "Индуктив L", u: "мкГн", min: 5, max: 500, step: 1, v: 22 },
      { k: "C", n: "Багтаамж C (ESR 50 мОм)", u: "мкФ", min: 10, max: 1000, step: 10, v: 470 },
      { k: "R", n: "Ачаалал R", u: "Ом", min: 1, max: 50, step: 0.5, v: 5 },
      { k: "fc", n: "Огтлолын давтамж f_c (зорилт)", u: "кГц", min: 0.1, max: 20, step: 0.1, v: 15 },
      { k: "pm", n: "Фазын нөөц PM (зорилт)", u: "°", min: 20, max: 75, step: 1, v: 55 },
    ],
    actions: [{ k: "run", n: "Шилжилтийн загварчлал", icon: "play", pri: true }, { k: "cmp", n: "3 аргыг харьцуулах", icon: "search" }, { k: "hsw", n: "Алхмын цуврал (тогтворжилт)", icon: "timer" }, { k: "bode", n: "Анализатороор Боде хэмжих", icon: "rec" }, { k: "step", n: "Хаалттай давталтын үсрэлт", icon: "bolt" }, { k: "cm", n: "График: Боде ↔ үсрэлт", icon: "reset" }],
    chart: { x: "lg f", y: "дБ", type: "line", series: [{ n: "|T|" }] },
    cols: ["Загвар", "Арга", "h, мкс", "Алхам", "max|e|, В", "f_c, кГц", "PM, °", "GM, дБ", "Үсрэлт"],
    view: { pos: [0.3, 6.4, 12.4], target: [0.2, 1.5, -0.5] },
    reset() { meas = []; cl = null; cm = "bode"; X.result(null); pend = true; },
    onParam(k) { if (k === "top") X.setParam("fc", { buck: 15, rlc: 15, boost: 0.1, fly: 0.4 }[X.p.top]); if (k === "meth" || k === "h") X.step(1); if (k === "fc" || k === "pm") X.step(5); if (k !== "meth" && k !== "h") { cl = null; meas = []; } pend = true; pendT = 0; },
    onAction(k) {
      if (pend) sim();
      if (k === "run") { rowM(); X.step(0); X.step(3); verdict(); if (tr.blow) X.note(`h = ${X.p.h} мкс: ${X.p.meth === "euler" ? "Эйлерийн" : "аргын"} шийд тархлаа — алхмыг багасга эсвэл далд арга хэрэглэ.`, true); }
      else if (k === "cmp") { const m0 = X.p.meth; ["euler", "trap", "rk4"].forEach((m) => { X.setParam("meth", m); sim(); rowM(`${SMT[X.p.top].n}`); }); X.setParam("meth", m0); sim(); X.step(1); verdict(); }
      else if (k === "hsw") { const h0 = +X.p.h; [0.1, 0.5, 1, 2, 5, 10].forEach((h) => { X.setParam("h", h); sim(); rowM(`h ${h} мкс`); }); X.setParam("h", h0); sim(); X.step(2); verdict(); }
      else if (k === "bode") { meas = []; const tp = X.p.top, p = P(), H = VREF / SMT[tp].Vo; for (let e = 1.5; e <= 4.71; e += 0.2) { const f = 10 ** e, Tl = cmul(cmul(smG(tp, p, TAU * f), C(H / VM)), smGc(cp, TAU * f)); meas.push([e, 20 * lg(cabs(Tl)) + 0.4 * R.g()]); } cm = "bode"; setChart(); X.step(4); X.note(`Анализатор: f_c ≈ ${bd.fc ? fHz(bd.fc) : "—"}, PM ≈ ${bd.pm != null ? nf(bd.pm, 1) : "—"}°.`); }
      else if (k === "step") { const tp = X.p.top, p = P(), c2 = smAvgCL(tp, p, cp, 3e-3, 1e-3), o2 = smAvgCL(tp, p, null, 3e-3, 1e-3), Vo = SMT[tp].Vo, after = c2.filter((q) => q[0] >= 1e-3), pk = Math.max(...after.map((q) => Math.abs(q[1] - Vo)));
        let ts = 0; for (let i = after.length - 1; i >= 0; i--) if (Math.abs(after[i][1] - Vo) > 0.02 * Vo) { ts = after[i][0] - 1e-3; break; }
        cl = { c: c2, o: o2, os: pk / Vo * 100, ts }; cm = "step"; setChart(); rowM("Хаалттай давталт"); X.step(6); verdict(); }
      else if (k === "cm") { cm = cm === "bode" ? "step" : "bode"; setChart(); }
      dirty = true;
    },
    tick(dt) {
      if (pend) { pendT += dt; if (pendT > 0.2 || !tr) sim(); }
      L1.rotation.z += dt * 0.5;
      if (gT(dt) || dirty) { dirty = false; drawScope(); drawPanel(); if (!bd) return;
        setL(na.scr, [`fc ${bd.fc ? fHz(bd.fc) : "—"}`, `PM ${bd.pm != null ? nf(bd.pm, 1) : "—"}° GM ${bd.gm != null ? nf(bd.gm, 0) : "∞"}`]);
        const c = lap.ctx; c.fillStyle = "#0b1020"; c.fillRect(0, 0, lap.W, lap.H); txt(c, `${{ euler: "Euler", trap: "Trapezoidal", rk4: "RK4" }[X.p.meth]}  h = ${X.p.h} µs`, 30, 60, { f: F(54, 800), c: "#e2e8f0" });
        txt(c, tr?.blow ? "DIVERGED" : `max|e| = ${nf(errOf(), 4)} V`, 30, 150, { f: F(60, 800), c: tr?.blow ? "#f87171" : "#4ade80" }); txt(c, `steps: ${tr?.steps ?? 0}`, 30, 240, { f: F(48, 700), c: "#94a3b8" }); lap.refresh();
        setL(lbl, `${SMT[X.p.top].n} · PM ${bd.pm != null ? nf(bd.pm, 0) : "—"}°`); }
    },
    read() {
      if (!bd) return []; const tp = X.p.top, p = P(), D = smD(tp), f0 = 1 / (TAU * Math.sqrt(p.L * p.C)) * (tp === "buck" || tp === "rlc" ? 1 : 1 - D), e = errOf();
      return [["Топологи / D", `${SMT[tp].n} / ${nf(D, 3)}`], ["Резонанс f₀", fHz(f0)], ["Q = R·√(C/L)", nf(p.R * Math.sqrt(p.C / p.L), 2)], ["RHP тэг", tp === "boost" || tp === "fly" ? fHz(p.R * (1 - D) ** 2 / (p.L * (tp === "fly" ? D : 1)) / TAU) : "—"], ["Арга / алхам", `${X.p.meth} / ${X.p.h} мкс (${tr?.steps} алхам)`], ["max|e| (жишигтэй)", tr?.blow ? "тархсан" : nf(e, 4), tr?.blow ? "" : "В"], ["ω₀·h", nf(TAU * f0 * +X.p.h * 1e-6, 3)],
        ["φ_boost / k", `${nf(cp.boost, 1)}° / ${nf(cp.k, 2)}`], ["f_z / f_p", `${fHz(cp.wz / TAU)} / ${fHz(cp.wp / TAU)}`], ["R₂ / C₁ / C₂", `${nf(cp.R2 / 1e3, 2)} к / ${nf(cp.C1 * 1e9, 2)} нФ / ${nf(cp.C2 * 1e12, 0)} пФ`], ["f_c / PM / GM", `${bd.fc ? fHz(bd.fc) : "—"} / ${bd.pm != null ? nf(bd.pm, 1) + "°" : "—"} / ${bd.gm != null ? nf(bd.gm, 1) + " дБ" : "∞"}`], ["Үсрэлт: давалт / t_s", cl ? `${nf(cl.os, 1)} % / ${nf(cl.ts * 1e3, 2)} мс` : "—"]];
    },
    busy: () => false,
    snap: () => ({ meas, cm }),
    load(s) { if (!s) return; meas = Array.isArray(s.meas) ? s.meas : []; cm = s.cm === "step" ? "step" : "bode"; pend = true; },
  };
  shadow(board);
  return I;
};

L.sim("pe", (X, mode, sub) => (ME[mode] || ME.sw)(X, sub));
})();
