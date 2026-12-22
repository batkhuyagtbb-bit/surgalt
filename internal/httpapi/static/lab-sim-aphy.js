/* surgalt.mn — лабораторийн хөдөлгүүр «aphy»: хэрэглээний физик (их сургуулийн «Хэрэглээний физик» хөтөлбөр). Өнцөг — багаж,
   хэмжилтийн тодорхойгүй байдал (JCGM 100 GUM, U k = 2, Eₙ тоо) ба тоон загвар; ерөнхий физикийн phys/kphys туршилтыг давтахгүй.
   mech   — агаарын зам: фото хаалгаар мөргөлдөөн (p′/p, e, ΔK/K, эсэргүүцлийн засвар); эргэх диск: цагираг унагах (L хадгалагдал),
            унжлагаар I (үрэлтийн засвартай хурдатгал/саатал); гироскопын прецесс Ω = mgd/(I·ω) → Ω/τ–1/ω шулуунаас I
   thermo — DSMC хийн бөөмс (Points, тогтмол буфер): хананы импульсээр даралт, Максвелл–Больцманы тархалт, изотерм/адиабат шахалт,
            изохор хийн термометр; Эндрюсийн CO₂: Ван дер Ваальсын изотерм, Максвеллийн тэнцүү талбай, критик цэг
   em     — электролитийн ванн (дүрсийн аргын аналитик орон): датчикаар эквипотенциал зураглал, E = −ΔV/Δs; Гельмгольцын ороомгийн
            B(z) Холлын датчикаар (тэг тохируулга, жигд муж); нарийн цацрагийн туба — e/m шулуунаас
   optic  — оптик ширээ: Майкельсон (λ = 2d/N, хийн камерын n − 1 ~ P); гониометр: торын ялгах чадвар R = mN (Na D);
            Френель Rₛ, Rₚ ба Брюстерийн өнцгөөр n; линзийн бөмбөрцөг ба хроматик аберрац (бүсийн диафрагм)
   wave   — импедансын хоолой: Кундтын нунтгийн хээ (c), SWR арга ISO 10534-1 (R, α, Делани–Базли); хөдөлгөөнт эх: Доплер ба цохилт;
            нийлмэл дууны DFT (цонх, гармоник, THD)
   semi   — 4 датчик R(T): n(T)-ийн хөлдөлт/хольц/дотоод муж, Arrhenius-аас Eg; PN шилжилтийн 3D бүсийн диаграмм; C–V: 1/C² → N, V_bi
   quant  — 1D Шрёдингер (FDM + Штурмын бисекц): нүх, осциллятор, давхар нүх, GaAs/AlGaAs QW; хаалт T(E) ба STM гүйдэл;
            H-ийн орбитал (Points) ба Бальмер → R_H (H/D); электроны дифракц (графит, релятив де Бройль)
   nucl   — Вайцзеккер B/A (Сегре 3D диаграмм, Q); Бейтман: ⁹⁹Mo/⁹⁹ᵐTc генератор, ⁹⁰Sr/⁹⁰Y; NaI(Tl) γ-спектр: калибровк, FWHM, изотоп таних
   plasma — вакуум: форвакуум + турбо, дамжуулалт, хий ялгаруулалт, Пирани/Пеннинг, даралт өсөлтийн тест; тлеющий разряд, Ленгмюрын зонд
   instr  — осциллоскоп (BW, t_r, датчик тохируулга, Лиссажу), DMM ачааллын эффект ба true RMS, Hg шугамаар CCD спектрометрийн
            калибровк, Pt100-ийн GUM төсөв (A/B, Велч–Саттертвейт) ба Монте-Карло (JCGM 101)
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм; тооцоо SI-ээр. Санамсаргүй тоо — seed-тэй mulberry32 (snap/load-д).
   Кадр бүрд геометр, материал үүсгэхгүй; бөөмс — тогтмол буфертэй Points; канвасыг өгөгдөл өөрчлөгдөхөд ≤ 10 Гц. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= тогтмол, жижиг туслахууд ======================= */
const TAU = Math.PI * 2, DEG = Math.PI / 180;
const KB = 1.380649e-23, QE = 1.602176634e-19, ME = 9.1093837015e-31, HP = 6.62607015e-34, HB = HP / TAU, C0 = 299792458;
const EPS0 = 8.8541878128e-12, MU0 = 1.25663706212e-6, NAV = 6.02214076e23, RGAS = 8.314462618, AMU = 1.66053906660e-27, G0 = 9.80665;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const num = (v, a, b, d) => { v = +v; return Number.isFinite(v) ? clamp(v, a, b) : d; }; // load()-д ирсэн тоо
const pickK = (v, obj, d) => typeof v === "string" && Object.hasOwn(obj, v) ? v : d;
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : a >= 1 ? 2 : 3)); };
const SUP = { "-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
const sup = (k) => String(k).replace(/./g, (c) => SUP[c] || c);
const sci = (v, d = 2) => { if (!Number.isFinite(v)) return "—"; if (v === 0) return "0"; const e = Math.floor(Math.log10(Math.abs(v))); if (e >= -2 && e < 4) return nf(v, Math.max(0, d - e)); return (v / 10 ** e).toFixed(d) + "·10" + sup(e); };
// «v ± U»: U-г 2 чухал цифрээр, v-г ижил оронтой (GUM 7.2.6)
function pm(v, U) {
  if (!Number.isFinite(v)) return "—"; if (!(U > 0) || !Number.isFinite(U)) return sci(v, 3);
  let k = 0; const a = Math.abs(v); if (a && (a >= 1e5 || a < 1e-3)) { k = Math.floor(Math.log10(a)); v /= 10 ** k; U /= 10 ** k; }
  const dd = clamp(1 - Math.floor(Math.log10(U)), 0, 8), s = `${v.toFixed(dd)} ± ${U.toFixed(dd)}`;
  return k ? `(${s})·10${sup(k)}` : s;
}
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.55, metalness: o.m ?? 0 });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; return m;
};
const glow = (X, hex, op = 0.85) => new T.MeshBasicMaterial({ color: X.col(hex), transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false });
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  f.poi = (m) => { if (m <= 0) return 0; if (m > 40) return Math.max(0, Math.round(m + Math.sqrt(m) * f.g())); let k = 0, p = Math.exp(-m), s2 = p; const u = f(); while (u > s2 && k < 200) { k++; p *= m / k; s2 += p; } return k; };
  return f;
}
const newSeed = () => (Math.random() * 2 ** 31) >>> 0;
const isLow = () => innerWidth < 760 || (navigator.deviceMemory || 8) < 4;
// статистик: дундаж, стандарт хазайлт, Стьюдентийн t (95 %, хоёр талт), шугаман регресс (a, b, s_a, s_b, r²), Eₙ
const mean = (a) => { let s = 0; for (const v of a) s += v; return a.length ? s / a.length : NaN; };
const sdv = (a) => { const n = a.length; if (n < 2) return NaN; const m = mean(a); let s = 0; for (const v of a) s += (v - m) ** 2; return Math.sqrt(s / (n - 1)); };
const TQ = [12.71, 4.303, 3.182, 2.776, 2.571, 2.447, 2.365, 2.306, 2.262, 2.228, 2.201, 2.179, 2.16, 2.145, 2.131, 2.12, 2.11, 2.101, 2.093, 2.086];
const tq = (nu) => !(nu >= 1) ? 12.71 : nu <= 20 ? TQ[Math.floor(nu) - 1] : 1.96 + 2.4 / nu + 3 / (nu * nu);
function lfit(pts) {
  const n = pts.length; if (n < 2) return null; let sx = 0, sy = 0; for (const q of pts) { sx += q[0]; sy += q[1]; } const mx = sx / n, my = sy / n;
  let sxx = 0, sxy = 0, syy = 0; for (const q of pts) { sxx += (q[0] - mx) ** 2; sxy += (q[0] - mx) * (q[1] - my); syy += (q[1] - my) ** 2; }
  if (!(sxx > 0)) return null; const b = sxy / sxx, a = my - b * mx; let ss = 0; for (const q of pts) ss += (q[1] - a - b * q[0]) ** 2;
  const s2 = n > 2 ? ss / (n - 2) : 0;
  return { a, b, sb: Math.sqrt(s2 / sxx), sa: Math.sqrt(s2 * (1 / n + mx * mx / sxx)), r2: syy > 0 ? 1 - ss / syy : 1, n, mx, u: (x) => Math.sqrt(s2 * (1 / n + (x - mx) ** 2 / sxx)) };
}
// тохируулгын шулууныг цэгэн графикт тасралтгүй харуулах: seg(A, B) — n+1 цэг; fline(f, x0, x1, n, tf) — y = tf(a + b·x)
const seg = (a, b, n = 40) => { const o = []; for (let i = 0; i <= n; i++) { const t = i / n; o.push([+(a[0] + (b[0] - a[0]) * t).toPrecision(7), +(a[1] + (b[1] - a[1]) * t).toPrecision(7)]); } return o; };
const fline = (f, x0, x1, n = 40, tf = (y) => y) => { const o = []; for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n; o.push([+x.toPrecision(7), +tf(f.a + f.b * x).toPrecision(7)]); } return o; };
const En = (x, Ux, r, Ur = 0) => Math.abs(x - r) / Math.max(1e-300, Math.sqrt(Ux * Ux + Ur * Ur));
const enTxt = (e) => e <= 1 ? `<b>Eₙ = ${nf(e, 2)} ≤ 1</b> — лавлах утгатай тодорхойгүй байдлын хүрээнд нийцнэ` : `<b>Eₙ = ${nf(e, 2)} > 1</b> — системийн алдааг (засвар, калибровк, загварын таамаглал) шалга`;
// хувилбар солиход хүснэгтийн мөрийг хувилбар бүрт хадгалж, баганыг солино
function swapEx(X, I, keep, from, to, cols) { if (from) keep[from] = X.rows.slice(); I.cols = cols[to]; X.clearRows(); for (const r of keep[to] || []) X.row(r); }

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; c.fillStyle = o.c || "#e2e8f0"; c.fillText(s, x, y); }
// cplot(c, x, y, w, h, {xr, yr, logy, grid, bg, xl, yl, tr:[{p:[[x,y]…] | f(x), n, c, w, dot}], mk:[{x|y, c}]}) — дэлгэц дээрх график
function cplot(c, x0, y0, w, h, o) {
  const xa = o.xr[0], xb = o.xr[1], ly = !!o.logy, Y = (v) => ly ? Math.log10(Math.max(v, 1e-30)) : v, yA = Y(o.yr[0]), yB = Y(o.yr[1]);
  const sx = (v) => x0 + (v - xa) / ((xb - xa) || 1) * w, sy = (v) => y0 + h - (Y(v) - yA) / ((yB - yA) || 1) * h;
  if (o.bg) { c.fillStyle = o.bg; c.fillRect(x0, y0, w, h); }
  c.strokeStyle = "rgba(148,163,184,.22)"; c.lineWidth = 1; const nx = o.grid ? o.grid[0] : 10, ny = o.grid ? o.grid[1] : 8;
  c.beginPath(); for (let i = 0; i <= nx; i++) { const x = x0 + w * i / nx; c.moveTo(x, y0); c.lineTo(x, y0 + h); } for (let j = 0; j <= ny; j++) { const y = y0 + h * j / ny; c.moveTo(x0, y); c.lineTo(x0 + w, y); } c.stroke();
  c.save(); c.beginPath(); c.rect(x0, y0, w, h); c.clip();
  for (const m of o.mk || []) { c.strokeStyle = m.c || "#f59e0b"; c.lineWidth = 2; c.setLineDash([7, 6]); c.beginPath(); if (m.x != null) { c.moveTo(sx(m.x), y0); c.lineTo(sx(m.x), y0 + h); } else { c.moveTo(x0, sy(m.y)); c.lineTo(x0 + w, sy(m.y)); } c.stroke(); }
  c.setLineDash([]);
  for (const t of o.tr || []) {
    c.strokeStyle = c.fillStyle = t.c || "#22d3ee"; c.lineWidth = t.w || 2.5;
    if (t.f) { const n = t.n || 300; c.beginPath(); for (let i = 0; i <= n; i++) { const x = xa + (xb - xa) * i / n, y = t.f(x); if (!Number.isFinite(y)) continue; const px = sx(x), py = clamp(sy(y), y0 - 50, y0 + h + 50); i ? c.lineTo(px, py) : c.moveTo(px, py); } c.stroke(); continue; }
    const p = t.p; if (!p || !p.length) continue;
    if (t.dot) for (const q of p) { c.beginPath(); c.arc(sx(q[0]), sy(q[1]), t.dot, 0, TAU); c.fill(); }
    else { c.beginPath(); for (let i = 0; i < p.length; i++) { const px = sx(p[i][0]), py = sy(p[i][1]); i ? c.lineTo(px, py) : c.moveTo(px, py); } c.stroke(); }
  }
  c.restore(); c.strokeStyle = "#64748b"; c.lineWidth = 1.5; c.strokeRect(x0, y0, w, h);
  if (o.xl) txt(c, o.xl, x0 + w, y0 + h + 15, { f: F(16, 600), c: "#94a3b8", a: "right" });
  if (o.yl) txt(c, o.yl, x0 + 6, y0 + 14, { f: F(16, 600), c: "#94a3b8" });
  return { sx, sy };
}
// долгионы урт (нм) → өнгө
function wl2hex(nm) {
  let r = 0, g = 0, b = 0;
  if (nm >= 380 && nm < 440) { r = -(nm - 440) / 60; b = 1; } else if (nm < 490) { g = (nm - 440) / 50; b = 1; } else if (nm < 510) { g = 1; b = -(nm - 510) / 20; }
  else if (nm < 580) { r = (nm - 510) / 70; g = 1; } else if (nm < 645) { r = 1; g = -(nm - 645) / 65; } else if (nm <= 780) r = 1;
  const f = nm < 380 || nm > 780 ? 0.25 : nm < 420 ? 0.3 + 0.7 * (nm - 380) / 40 : nm > 700 ? 0.3 + 0.7 * (780 - nm) / 80 : 1;
  const c = (v) => Math.round(255 * Math.pow(Math.max(v * f, 0.12), 0.8)).toString(16).padStart(2, "0");
  return "#" + c(r) + c(g) + c(b);
}

/* ---------- 3D туслах ---------- */
const _m4 = T ? new T.Matrix4() : null, _v = T ? new T.Vector3() : null, _q = T ? new T.Quaternion() : null, _s = T ? new T.Vector3() : null;
const _a = T ? new T.Vector3() : null, _b = T ? new T.Vector3() : null, UPV = T ? new T.Vector3(0, 1, 0) : null;
function imesh(X, geo, mt, n, parent) { const m = new T.InstancedMesh(geo, mt, n); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; (parent || X.g).add(m); return m; }
function put(im, i, x, y, z, sx = 1, sy = 1, sz = 1, ry = 0) { _q.setFromAxisAngle(UPV, ry); _m4.compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz)); im.setMatrixAt(i, _m4); }
function hide(im, i) { _m4.makeScale(0, 0, 0); im.setMatrixAt(i, _m4); }
const boxG = (w, h, d, x = 0, y = 0, z = 0) => { const g = new T.BoxGeometry(w, h, d); g.translate(x, y + h / 2, z); return g; };
// урьдчилан хуваарилсан буфертэй шугам: set(n, (i, a, k) => …) — a[k], a[k+1], a[k+2]-г бөглөнө
function pline(X, n, hex, o = {}) {
  const g = new T.BufferGeometry(), a = new Float32Array(n * 3); g.setAttribute("position", new T.BufferAttribute(a, 3)); g.setDrawRange(0, 0);
  const ln = new T.Line(g, new T.LineBasicMaterial({ color: X.col(hex), transparent: o.op != null, opacity: o.op ?? 1, toneMapped: false })); ln.frustumCulled = false; ln.renderOrder = 3; (o.parent || X.g).add(ln);
  return { ln, a, n, set(m, fn) { m = Math.min(n, m); for (let i = 0; i < m; i++) fn(i, a, i * 3); g.attributes.position.needsUpdate = true; g.setDrawRange(0, m); },
    p(i, x, y, z) { if (i < n) { a[i * 3] = x; a[i * 3 + 1] = y; a[i * 3 + 2] = z; } }, draw(m) { g.attributes.position.needsUpdate = true; g.setDrawRange(0, Math.min(n, m)); } };
}
// туяа: нэгж урттай цилиндр, setBeam(m, ax, ay, az, bx, by, bz)
function beam(X, hex, r = 0.025, op = 0.85, parent) { const g = new T.CylinderGeometry(r, r, 1, 8, 1, true); g.translate(0, 0.5, 0); const m = new T.Mesh(g, glow(X, hex, op)); m.renderOrder = 3; (parent || X.g).add(m); return m; }
function setBeam(m, ax, ay, az, bx, by, bz) { _a.set(ax, ay, az); _b.set(bx - ax, by - ay, bz - az); const l = _b.length(); m.visible = l > 1e-4; if (!m.visible) return; m.position.copy(_a); m.scale.set(1, l, 1); m.quaternion.setFromUnitVectors(UPV, _b.multiplyScalar(1 / l)); }
// хөлтэй дэлгэц
function mon(X, w, h, y0, o = {}) {
  const g = new T.Group(), scr = X.screen(w, h, { px: o.px || 1024, bg: o.bg || "#0b1220" });
  const back = X.rbox(w + 0.16, h + 0.16, 0.08, 0.03, "#1f2937", { r: 0.5 }); back.position.set(0, y0 - 0.08, -0.05); g.add(back);
  scr.mesh.position.set(0, y0 + h / 2, 0); g.add(scr.mesh);
  if (y0 > 0.05) { const leg = X.cyl(0.05, 0.06, y0, "#475569", { m: 0.5 }); leg.position.z = -0.06; g.add(leg); const ft = X.box(Math.min(1.2, w * 0.5), 0.04, 0.5, "#334155"); ft.position.z = -0.06; g.add(ft); }
  if (o.at) { g.position.set(o.at[0], o.at[1], o.at[2]); if (o.ry) g.rotation.y = o.ry; X.g.add(g); }
  return { g, scr };
}
// бөөмсийн үүл (Points, тогтмол буфер, vertex өнгө): upd(m) — эхний m бөөмсийг зурна
let _dot = null;
function dotTex() { const [cv, c] = canvas(64, 64), gr = c.createRadialGradient(32, 32, 2, 32, 32, 31); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.45, "rgba(255,255,255,.85)"); gr.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = gr; c.fillRect(0, 0, 64, 64); return ctex(cv); }
function cloud(X, n, size, o = {}) {
  const g = new T.BufferGeometry(), pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  g.setAttribute("position", new T.BufferAttribute(pos, 3).setUsage(T.DynamicDrawUsage)); g.setAttribute("color", new T.BufferAttribute(col, 3).setUsage(T.DynamicDrawUsage)); g.setDrawRange(0, 0);
  const m = new T.PointsMaterial({ size, vertexColors: true, map: dotTex(), transparent: true, opacity: o.op ?? 1, depthWrite: false, blending: o.add ? T.AdditiveBlending : T.NormalBlending, toneMapped: false });
  const p = new T.Points(g, m); p.frustumCulled = false; p.renderOrder = 4; (o.parent || X.g).add(p);
  return { p, pos, col, n, upd(k) { g.setDrawRange(0, Math.min(n, k)); g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true; }, ucol() { g.attributes.color.needsUpdate = true; } };
}
// өнгөний шатлал: pal(X, [...hex]) → (t ∈ [0,1]) → THREE.Color (хуваалцдаг — хуулахгүй бол бүү өөрчил)
function pal(X, stops, n = 48) {
  const cs = stops.map((h) => X.col(h)), out = [];
  for (let i = 0; i < n; i++) { const t = i / (n - 1) * (cs.length - 1), k = Math.min(cs.length - 2, Math.floor(t)); out.push(cs[k].clone().lerp(cs[k + 1], t - k)); }
  return (t) => out[clamp(Math.round(fin(t) * (n - 1)), 0, n - 1)];
}
const HEAT = ["#1e3a8a", "#0ea5e9", "#22c55e", "#facc15", "#ef4444"];

const M = {};

/* ======================= mech — агаарын зам, эргэх диск, гироскоп ======================= */
M.mech = (X) => {
  const P = X.p, YT = 1.1, ZT = 1.5, GX = [0.40, 0.95], LGL = 0.2, WF = 0.1, xv = (xr) => -6.5 + xr * 10;
  const BUMP = { spr: [0.95, "Пүршин бампер", "#94a3b8"], rub: [0.72, "Резин бампер", "#1f2937"], clay: [0.3, "Хуванцар шавар", "#b45309"], vel: [0, "Наалдамхай (velcro)", "#16a34a"] };
  const MD = 1.5, RD = 0.125, R1 = 0.054, R2 = 0.064, RP = 0.025, HF = 0.6, CPR = 1440, MGR = 0.9, RGR = 0.1, MCW = 0.5, WARP = 4, TAUS = 240;
  const UW = 0.3e-3 / Math.sqrt(3), UT = Math.hypot(1e-4 / Math.sqrt(12), 3e-5), UM = 0.1e-3 / Math.sqrt(3);
  const COLS = { col: ["Бампер", "m₁, г", "m₂, г", "v₁, м/с", "v₁′, м/с", "v₂′, м/с", "p′/p ± U", "e ± U", "ΔK/K, %"],
    rot: ["Туршилт", "ω₀, рад/с", "ω₁, рад/с", "I_д, г·м²", "I_ц, г·м²", "L′/L ± U", "K′/K", "Тайлбар"],
    gyro: ["d, мм", "τ, мН·м", "ω_s, об/мин", "T_p, с", "Ω, рад/с", "Ω/τ, 1/(Н·м·с)"] };
  const keep = {}, g8 = gate(8), cRed = X.col("#ef4444"), cGrn = X.col("#22c55e");
  let seed = 1, R = rng(1), ex = "col", dirty = true;
  // ---------- 3D: агаарын зам (1.3 м), 2 глайдер, 2 фото хаалга ----------
  const [hcv, hc] = canvas(2048, 96); hc.fillStyle = "#cbd5e1"; hc.fillRect(0, 0, 2048, 96); hc.fillStyle = "#475569";
  for (let i = 0; i < 128; i++) for (const y of [26, 70]) { hc.beginPath(); hc.arc(8 + i * 16, y, 3, 0, TAU); hc.fill(); }
  const trk = X.box(13.2, 0.34, 0.62, own(X, "#e2e8f0", { m: 0.6, r: 0.3, map: ctex(hcv) })); X.add(trk, 0, YT - 0.34, ZT);
  for (const x of [-5.6, 5.6]) X.add(X.box(0.3, YT - 0.34, 0.5, "#334155", { m: 0.4 }), x, 0, ZT);
  const [rcv, rc] = canvas(2048, 64); rc.fillStyle = "#fef9c3"; rc.fillRect(0, 0, 2048, 64);
  for (let cm = 0; cm <= 130; cm++) { const x = 4 + cm * (2040 / 130); rc.fillStyle = "#111827"; rc.fillRect(x - 1, 0, 2, cm % 10 ? 14 : cm % 5 ? 20 : 28); if (cm % 10 === 0) txt(rc, String(cm), x, 46, { f: F(22, 700), c: "#111827", a: "center" }); }
  const ruler = new T.Mesh(new T.PlaneGeometry(13, 0.4), new T.MeshBasicMaterial({ map: ctex(rcv), toneMapped: false })); ruler.position.set(0, YT - 0.17, ZT + 0.315); X.g.add(ruler); X.tag(ruler, "Шугам 0–130 см (хаалганы байрлал: 40 ба 95 см)");
  const blow = X.box(1.0, 0.7, 0.8, "#1e40af", { r: 0.5 }); X.add(blow, -7.2, 0, ZT + 1.3); X.tag(blow, "Үлээгч (агаарын зөөлөвч)");
  X.add(X.tube([[-7.2, 0.6, ZT + 1.0], [-7.0, 0.9, ZT + 0.5], [-6.7, YT - 0.2, ZT]], 0.07, "#111827"));
  const gl = [0, 1].map((i) => {
    const g = new T.Group(), body = X.rbox(2.0, 0.4, 0.7, 0.06, i ? "#f97316" : "#2563eb", { m: 0.4, r: 0.35 }); g.add(body);
    const fl = X.box(1.0, 0.5, 0.025, "#111827"); fl.position.y = 0.4; g.add(fl);
    const pad = X.box(0.06, 0.3, 0.45, own(X, "#94a3b8")); pad.position.set(i ? -1.03 : 1.03, 0.05, 0); g.add(pad);
    X.add(g, 0, YT, ZT); X.tag(body, i ? "Глайдер 2 (эхэндээ тайван)" : "Глайдер 1 (хөөргөгчөөс)"); return { g, pad };
  });
  const gates = GX.map((gx, j) => {
    const g = new T.Group(); for (const dz of [-0.62, 0.62]) { const p = X.box(0.12, YT + 1.05, 0.12, "#111827"); p.position.z = dz; g.add(p); }
    const top = X.box(0.16, 0.14, 1.36, "#111827"); top.position.y = YT + 1.0; g.add(top);
    const led = new T.Mesh(new T.SphereGeometry(0.07, 12, 8), new T.MeshBasicMaterial({ color: X.col("#22c55e"), toneMapped: false })); led.position.set(0, YT + 1.2, 0.3); g.add(led);
    const bm = beam(X, "#ef4444", 0.012, 0.9, g); setBeam(bm, 0, YT + 0.7, -0.56, 0, YT + 0.7, 0.56);
    X.add(g, xv(gx), 0, ZT); X.tag(top, `Фото хаалга ${j ? "B" : "A"} (${gx * 100} см): туг 100.0 мм, таймер 0.1 мс`); return { led, bm };
  });
  // ---------- эргэх диск (агаарын холхивчгүй, бөмбөлөг холхивч), шаталсан дамар, цагираг ----------
  const DX = -4.3, DZ = -1.5;
  X.add(X.box(1.9, 0.25, 1.5, "#334155", { m: 0.3 }), DX, 0, DZ); X.add(X.cyl(0.09, 0.09, 0.7, "#94a3b8", { m: 0.8 }), DX, 0.25, DZ);
  const disk = new T.Group(); disk.position.set(DX, 0.82, DZ); X.g.add(disk);
  const dm = X.cyl(1.25, 1.25, 0.12, "#cbd5e1", { m: 0.75, r: 0.3 }); disk.add(dm); X.tag(dm, "Алюмин диск Ø250 мм, 1.500 кг; энкодер 1440 импульс/эргэлт");
  for (let k = 0; k < 4; k++) { const mk = X.box(1.1, 0.02, 0.08, "#111827"); mk.position.set(0.6 * Math.cos(k * TAU / 4), 0.12, 0.6 * Math.sin(k * TAU / 4)); mk.rotation.y = -k * TAU / 4; disk.add(mk); }
  const pul = X.cyl(0.25, 0.25, 0.18, "#475569", { m: 0.6 }); pul.position.y = -0.22; disk.add(pul);
  const ring = new T.Group(); X.g.add(ring); ring.position.set(DX, 1.6, DZ);
  const rm = X.lathe([[0.54, 0], [0.64, 0], [0.64, 0.12], [0.54, 0.12], [0.54, 0]], "#b45309", { seg: 48, m: 0.8, r: 0.3 }); ring.add(rm); X.tag(rm, "Гуулин цагираг R₁ 54 мм, R₂ 64 мм");
  const hm = X.cyl(0.14, 0.14, 0.35, "#facc15", { m: 0.6 }); X.add(hm, DX + 0.25, 0.3, -3.35); const str = pline(X, 3, "#f8fafc");
  // ---------- гироскоп ----------
  const GXp = 4.3, GZp = -1.5, GY = 1.75;
  X.add(X.cyl(0.6, 0.7, 0.1, "#1f2937", { m: 0.4 }), GXp, 0, GZp); X.add(X.cyl(0.06, 0.06, GY, "#94a3b8", { m: 0.8 }), GXp, 0.1, GZp);
  const prec = new T.Group(); prec.position.set(GXp, GY + 0.1, GZp); X.g.add(prec); const tilt = new T.Group(); prec.add(tilt);
  const rod = X.cyl(0.035, 0.035, 3.6, "#cbd5e1", { m: 0.9 }); rod.geometry.translate(0, -1.8, 0); rod.rotation.z = Math.PI / 2; rod.position.x = -0.2; tilt.add(rod);
  const rot = new T.Group(); rot.position.x = 1.3; tilt.add(rot);
  const rdisk = X.cyl(1.0, 1.0, 0.16, "#64748b", { m: 0.8, r: 0.25 }); rdisk.rotation.z = Math.PI / 2; rdisk.position.x = 0.08; rot.add(rdisk); X.tag(rdisk, "Ротор Ø200 мм, 0.900 кг");
  for (let k = 0; k < 3; k++) { const sp = X.box(0.04, 1.8, 0.1, "#f59e0b"); sp.position.set(0.09, -0.9, 0); const pv = new T.Group(); pv.rotation.x = k * TAU / 3; pv.add(sp); rot.add(pv); }
  const cw = X.cyl(0.3, 0.3, 0.4, "#1e293b", { m: 0.6 }); cw.geometry.translate(0, -0.2, 0); cw.rotation.z = Math.PI / 2; tilt.add(cw); X.tag(cw, "Тэнцвэржүүлэх ачаа 0.500 кг (d — тэнцвэрийн цэгээс шилжилт)");
  X.add(X.sphere(0.1, "#e5e7eb", { m: 0.9 }), GXp, GY + 0.05, GZp);
  const flagP = X.box(0.25, 0.3, 0.04, "#ef4444"); flagP.position.set(0.55, -0.75, 0); prec.add(flagP);
  const pg = X.box(0.4, 0.35, 0.16, "#111827"); X.add(pg, GXp + 0.55, 0.9, GZp); X.tag(pg, "Прецессын фото хаалга (эргэлт бүрийн хугацаа T_p)");
  const scrM = mon(X, 3.6, 1.55, 0.95, { at: [0, 0, -2.6] }).scr; X.tag(scrM.mesh, "Хэмжилтийн самбар (таймер, энкодер, тахометр)");

  // ---------- төлөв ----------
  const C = { run: false, t: 0, x: [0.15, 0.7], v: [0, 0], m: [0.2, 0.2], e: 0.95, b: 0.004, b0: 0.004, tc: -1, tin: [[0, 0], [0, 0]], ev: [], a0: null, a1: null, a2: null, t2: 0, res: null, tp: 0 };
  const D = { ph: "idle", t: 0, wd: 0, wr: 0, th: 0, thr: 0, yr: 1.6, Id: 0, Ir: 0, tf: 0, mu: 0.3, td: -1, tc: -1, ta: -1, fall: 0, s: [], c0: 0, ts: 0, Im: 0, uIm: 0, res: null };
  const G = { run: false, t: 0, ws: 0, phi: 0, th: 0, Is: 0, nut: 0, tg: -1, wint: 0, n: 0, pts: [], last: null };
  const eOf = () => BUMP[pickK(P.bump, BUMP, "spr")][0];
  const padCol = () => { const c = X.col(BUMP[pickK(P.bump, BUMP, "spr")][2]); for (const q of gl) q.pad.material.color.copy(c); };
  function colReset() { Object.assign(C, { run: false, t: 0, x: [0.15, 0.7], v: [0, 0], tc: -1, ev: [], a0: null, a1: null, a2: null, res: null, tp: 0 }); C.m = [+P.m1 / 1e3, +P.m2 / 1e3]; }
  function rotReset() { D.ph = "idle"; D.t = 0; D.wd = D.wr = 0; D.yr = 1.6; D.td = D.tc = D.ta = -1; D.fall = 0; D.s = []; D.res = null; D.Ir = 0.5 * (+P.mr / 1e3) * (R1 * R1 + R2 * R2) * (1 + 0.002 * R.g()); }
  function gyReset() { Object.assign(G, { run: false, t: 0, phi: 0, nut: 0, tg: -1, wint: 0, n: 0, last: null }); G.ws = +P.rpm * TAU / 60; }
  function truth() { const r = rng(seed ^ 0x5151); D.Id = 0.5 * MD * RD * RD * (1.018 + 0.004 * r.g()); D.tf = 0.0011 * (1 + 0.15 * r.g()); G.Is = 0.5 * MGR * RGR * RGR * (1.035 + 0.006 * r.g()); }
  function setEx(to) {
    swapEx(X, I, keep, ex === to ? null : ex, to, COLS); ex = to;
    X.act("go", { n: ex === "col" ? "Глайдер 1-ийг хөөргөх" : ex === "rot" ? "Дискийг эргүүлэх" : "Роторыг эргүүлж суллах" });
    X.act("drop", { disabled: ex !== "rot" }); X.act("tq", { disabled: ex !== "rot" }); X.act("fit", { disabled: ex !== "gyro" });
    if (ex === "col") { X.chartCfg({ x: "t, с", y: "x (төв), м", type: "line", series: [{ n: "Глайдер 1", c: "#2563eb" }, { n: "Глайдер 2", c: "#f97316" }], lines: GX.map((g, j) => ({ y: g, n: j ? "Хаалга B" : "Хаалга A", c: "#ef4444" })), xr: null, yr: [0, 1.3], logy: false }); X.look([0, 1.2, ZT], 15); }
    else if (ex === "rot") { X.chartCfg({ x: "t, с", y: "ω, рад/с", type: "scatter", series: [{ n: "Энкодер (10 Гц)", c: "#0f766e" }], lines: [], xr: null, yr: null, logy: false }); X.look([DX, 0.8, DZ], 9); }
    else { X.chartCfg({ x: "1/ω_s, с/рад", y: "Ω/τ, 1/(Н·м·с)", type: "scatter", series: [{ n: "Хэмжсэн", c: "#7c3aed" }, { n: "Шулуун", c: "#0f172a" }], lines: [], xr: null, yr: null, logy: false }); X.look([GXp, 1.4, GZp], 10); for (const q of G.pts) X.plot(0, q[0], q[1]); }
    dirty = true;
  }
  // ---------- мөргөлдөөн ----------
  function cGate(i, xa, xb, t0, s) {
    for (let j = 0; j < 2; j++) {
      const lo = GX[j] - WF / 2, hi = GX[j] + WF / 2, inA = xa > lo && xa < hi, inB = xb > lo && xb < hi; if (inA === inB) continue;
      const edge = inB ? (xb > xa ? lo : hi) : (xb > xa ? hi : lo), f = clamp((edge - xa) / ((xb - xa) || 1e-12), 0, 1), tq4 = Math.round((t0 + f * s) * 1e4) / 1e4;
      if (inB) { C.tin[i][j] = tq4; continue; }
      const dtg = tq4 - C.tin[i][j]; if (!(dtg > 0)) continue; const e = { i, j, t: tq4, dt: dtg, v: Math.sign(xb - xa) * WF / dtg };
      if (C.ev.length < 40) C.ev.push(e);
      if (i === 0 && j === 0 && C.tc < 0 && !C.a0) C.a0 = e; else if (C.tc >= 0 && i === 1 && j === 1 && !C.a2) { C.a2 = e; C.t2 = C.t; } else if (C.tc >= 0 && i === 0 && !C.a1) C.a1 = e;
    }
  }
  function cStep(s) {
    const t0 = C.t; C.t += s;
    for (let i = 0; i < 2; i++) { const x0 = C.x[i]; C.v[i] -= C.b / C.m[i] * C.v[i] * s; C.x[i] += C.v[i] * s;
      if (C.x[i] < 0.1 && C.v[i] < 0) { C.x[i] = 0.1; C.v[i] = 0; } if (C.x[i] > 1.2 && C.v[i] > 0) { C.x[i] = 1.2; C.v[i] = 0; } // төгсгөлийн барьц
      cGate(i, x0, C.x[i], t0, s); }
    if (C.x[1] - C.x[0] <= LGL && C.v[0] > C.v[1]) {
      const m1 = C.m[0], m2 = C.m[1], u1 = C.v[0], u2 = C.v[1], Mt = m1 + m2, pp = m1 * u1 + m2 * u2;
      C.v[0] = (pp - m2 * C.e * (u1 - u2)) / Mt; C.v[1] = (pp + m1 * C.e * (u1 - u2)) / Mt; if (C.tc < 0) C.tc = C.t;
      const ov = LGL - (C.x[1] - C.x[0]); C.x[0] -= ov * m2 / Mt; C.x[1] += ov * m1 / Mt;
    }
  }
  function cAnalyze() {
    C.run = false; X.act("go", { on: false });
    if (C.tc < 0 || !C.a0 || !C.a2) { X.result(`<b>Хэмжилт бүрэн биш:</b> ${C.tc < 0 ? "глайдерууд мөргөлдсөнгүй (хурд бага эсвэл эсэргүүцэл их)" : "хаалгаар өнгөрөх хугацаа бүртгэгдсэнгүй"}. Хурдыг ихэсгээд дахин хөөргө.`); return; }
    const m1 = C.m[0], m2 = C.m[1], k = P.corr ? 1 : 0;
    // эсэргүүцлийн засвар: v(t_c) = v_хаалга·exp(±b/m·|t − t_c|) — хаалга ба мөргөлдөөний хоорондох хугацаагаар
    const cv = (e, m, sg) => e ? e.v * Math.exp(sg * k * C.b0 / m * Math.abs((e.t - e.dt / 2) - C.tc)) : 0;
    const v1 = cv(C.a0, m1, -1), v1p = cv(C.a1, m1, 1), v2p = cv(C.a2, m2, 1);
    const ur = (e) => e ? Math.hypot(UW / WF, UT / e.dt) : 0, uv1 = Math.abs(v1) * ur(C.a0), uv1p = C.a1 ? Math.abs(v1p) * ur(C.a1) : 0.004, uv2p = Math.abs(v2p) * ur(C.a2);
    const p = m1 * v1, pp = m1 * v1p + m2 * v2p, up = Math.hypot(v1 * UM, m1 * uv1), upp = Math.hypot(v1p * UM, m1 * uv1p, v2p * UM, m2 * uv2p);
    const rp = pp / p, Urp = 2 * rp * Math.hypot(up / p, upp / pp), e = (v2p - v1p) / v1, Ue = 2 * Math.hypot(uv2p, uv1p, e * uv1) / Math.abs(v1);
    const K = 0.5 * m1 * v1 * v1, Kp = 0.5 * m1 * v1p * v1p + 0.5 * m2 * v2p * v2p, dK = (1 - Kp / K) * 100, eT = C.e, dKT = (1 - eT * eT) * m2 / (m1 + m2) * 100, en = En(rp, Urp, 1, 0);
    C.res = { v1, v1p, v2p, rp, Urp, e, Ue, dK, dKT, en };
    const bn = BUMP[pickK(P.bump, BUMP, "spr")][1];
    X.row([bn + (k ? " (засвартай)" : ""), m1 * 1e3, m2 * 1e3, +v1.toFixed(4), C.a1 ? +v1p.toFixed(4) : "≈0 (хаалгад хүрсэнгүй)", +v2p.toFixed(4), pm(rp, Urp), pm(e, Ue), +dK.toFixed(2)]);
    X.step(1); if (k) X.step(2);
    X.result(`<b>${bn}:</b> p′/p = ${pm(rp, Urp)} (k = 2); e = ${pm(e, Ue)} (бампер ≈ ${nf(eT, 2)}); ΔK/K = ${nf(dK, 1)} % (онол (1 − e²)·m₂/(m₁+m₂) = ${nf(dKT, 1)} %). ${enTxt(en)}.` +
      (k ? " Хаалга–мөргөлдөөний хоорондох агаарын эсэргүүцлийн алдагдлыг засварласан." : ` Засваргүй: хаалга ба мөргөлдөөний хооронд b/m·Δt ≈ ${nf(C.b0 / m2 * Math.max(0, C.a2.t - C.tc) * 100, 1)} % хурд алдагдсан — «Эсэргүүцлийн засвар»-ыг асаа.`));
  }
  // ---------- эргэх диск ----------
  function rStart(kind) {
    rotReset(); D.ph = kind; D.t = 0; D.th = 0; D.c0 = 0; D.ts = 0;
    if (kind === "spin") { D.wd = +P.w0 * TAU / 60 * (1 + 0.004 * R.g()); D.yr = 1.6; } else { D.wd = 0; D.yr = -9; D.fall = 0; }
    X.plotClear(); X.act("go", { on: kind === "spin" }); X.act("tq", { on: kind === "tq" }); X.act("drop", { disabled: kind !== "spin" });
  }
  function rStep(s) {
    D.t += s; const mh = +P.mh / 1e3;
    if (D.ph === "spin" || D.ph === "slip" || D.ph === "cpl") {
      if (D.ph === "spin" && D.td >= 0) { D.yr -= s * 4; if (D.yr <= 0.95) { D.yr = 0.95; D.ph = "slip"; D.wr = 0; } }
      if (D.ph === "slip") { const ts = D.mu * (+P.mr / 1e3) * G0 * (R1 + R2) / 2, sg = Math.sign(D.wd - D.wr);
        D.wd += (-ts * sg - D.tf * Math.sign(D.wd)) / D.Id * s; D.wr += ts * sg / D.Ir * s;
        if (Math.sign(D.wd - D.wr) !== sg || Math.abs(D.wd - D.wr) < 0.02) { D.wd = D.wr = (D.Id * D.wd + D.Ir * D.wr) / (D.Id + D.Ir); D.ph = "cpl"; D.tc = D.t; } }
      else { const It = D.Id + (D.ph === "cpl" ? D.Ir : 0); D.wd = Math.max(0, D.wd - D.tf / It * s); if (D.ph === "cpl") D.wr = D.wd; }
      D.thr += (D.ph === "spin" ? 0 : D.wr) * s;
    } else if (D.ph === "tq") {
      if (D.fall < HF) { const a = (mh * G0 * RP - D.tf) / (D.Id + mh * RP * RP); D.wd = Math.max(0, D.wd + a * s); D.fall += D.wd * RP * s; if (D.fall >= HF) D.ta = D.t; }
      else D.wd = Math.max(0, D.wd - D.tf / D.Id * s);
    }
    D.th += D.wd * s;
    D.ts += s; if (D.ts >= 0.1) { D.ts -= 0.1; const c = Math.floor(D.th / (TAU / CPR)), w = (c - D.c0) * (TAU / CPR) / 0.1; D.c0 = c; if (D.s.length < 600) { D.s.push([+D.t.toFixed(2), w]); X.plot(0, +D.t.toFixed(2), +w.toFixed(4)); } }
    if (D.ph === "spin" && D.td < 0 && D.t >= 4) rDrop();
    if (D.ph === "cpl" && D.t - D.tc > 3.5) rAnalyze();
    if (D.ph === "tq" && D.ta >= 0 && D.t - D.ta > 4) tqAnalyze();
  }
  function rDrop() { if (D.ph !== "spin" || D.td >= 0) return; D.td = D.t; X.act("drop", { disabled: true }); X.step(3); }
  function fitRange(a, b) { const q = []; for (const p of D.s) if (p[0] >= a && p[0] <= b) q.push(p); return lfit(q); }
  function rAnalyze() {
    D.ph = "idle"; X.act("go", { on: false });
    const f0 = fitRange(0.35, D.td), f1 = fitRange(D.tc + 0.3, D.t); if (!f0 || !f1) { X.result("<b>Энкодерын өгөгдөл хүрэлцээгүй.</b> Дахин эргүүл."); return; }
    const w0 = f0.a + f0.b * D.td, w1 = f1.a + f1.b * D.tc, uw0 = f0.u(D.td), uw1 = f1.u(D.tc);
    const meas = D.Im > 0, Id = meas ? D.Im : 0.5 * MD * RD * RD, uId = meas ? D.uIm : Id * 0.02 / Math.sqrt(3), uIr = D.Ir * 0.0015;
    const rL = (Id + D.Ir) * w1 / (Id * w0), uL = rL * Math.hypot(uw0 / w0, uw1 / w1, uIr / (Id + D.Ir), uId * D.Ir / (Id * (Id + D.Ir))), rK = rL * w1 / w0, en = En(rL, 2 * uL, 1);
    D.res = { w0, w1, rL, UL: 2 * uL, rK, en, meas };
    X.row(["Цагираг унагах", +w0.toFixed(4), +w1.toFixed(4), +(Id * 1e3).toFixed(3), +(D.Ir * 1e3).toFixed(4), pm(rL, 2 * uL), +rK.toFixed(4), meas ? "I_д — хэмжсэн" : "I_д — паспорт ½MR²"]);
    X.step(3);
    X.result(`<b>Импульсийн момент:</b> L′/L = ${pm(rL, 2 * uL)} (k = 2), ${enTxt(en)}. Кинетик энерги K′/K = ${nf(rK, 3)} (онол I_д/(I_д + I_ц) = ${nf(Id / (Id + D.Ir), 3)}) — гулсалтын үрэлтэд дулаан болж алдагдана.` +
      (meas ? " I_д-г унжлагын аргаар хэмжсэн утгаар авсан." : " I_д-г паспортын ½MR²-аар авсан (тэнхлэг, боолт тооцоогүй) — «Унжлагаар I_д хэмжих»-ийг хийж дахин харьцуул."));
  }
  function tqAnalyze() {
    D.ph = "idle"; X.act("tq", { on: false });
    const fa = fitRange(0.4, D.ta - 0.15), fd = fitRange(D.ta + 0.3, D.t); if (!fa || !fd) { X.result("<b>Өгөгдөл хүрэлцээгүй.</b>"); return; }
    const mh = +P.mh / 1e3, aa = fa.b, ad = fd.b, I = mh * RP * (G0 - RP * aa) / (aa - ad), uI = I * Math.hypot(fa.sb / (aa - ad), fd.sb / (aa - ad), 0.02e-3 / RP, UM / mh);
    D.Im = I; D.uIm = uI; const Inom = 0.5 * MD * RD * RD;
    X.row(["Унжлага " + (+P.mh) + " г", "α↑ " + nf(aa, 4), "α↓ " + nf(ad, 4), pm(I * 1e3, 2 * uI * 1e3), "—", "—", "—", `паспорт ½MR² = ${nf(Inom * 1e3, 3)}`]);
    X.step(3);
    X.result(`<b>Инерцийн момент (унжлагын арга):</b> I_д = m·r·(g − r·α↑)/(α↑ − α↓) = ${pm(I * 1e3, 2 * uI * 1e3)} г·м² (k = 2). Паспортын ½MR² = ${nf(Inom * 1e3, 3)} г·м² — зөрүү ${nf((I / Inom - 1) * 100, 1)} % (тэнхлэг, дамар, боолтын хувь нэмэр). Үрэлтийн момент τ_f = −I·α↓ = ${nf(-I * ad * 1e3, 2)} мН·м.`);
  }
  // ---------- гироскоп ----------
  const tauG = () => MCW * G0 * (+P.d / 1e3);
  function gStep(s) {
    G.t += s; G.ws *= Math.exp(-s / TAUS); const tau = tauG(), Om = Math.abs(tau) > 1e-9 ? tau / (G.Is * G.ws) : 0, ph0 = G.phi;
    G.phi += Om * s; G.th += G.ws * s; G.wint += G.ws * s; G.nut *= Math.exp(-s / 3);
    const k0 = Math.floor(ph0 / TAU), k1 = Math.floor(G.phi / TAU);
    if (k0 !== k1) { const tg = Math.round(G.t * 1e3) / 1e3;
      if (G.tg >= 0) { const Tp = tg - G.tg, Wm = TAU / Tp * Math.sign(Om), wsm = G.wint / Tp * (1 + 0.0005 * R.g()) + 0.05 * R.g(); const pt = [1 / wsm, Wm / tau];
        if (G.pts.length < 60) G.pts.push(pt); X.plot(0, +pt[0].toFixed(6), +pt[1].toFixed(4)); G.n++; G.last = { Tp, Wm, wsm };
        X.row([+P.d, +(tau * 1e3).toFixed(2), +(wsm * 60 / TAU).toFixed(0), +Tp.toFixed(3), +Wm.toFixed(4), +pt[1].toFixed(3)]); X.step(4); }
      G.tg = tg; G.wint = 0; }
    if (G.n >= 6 || G.t > 400 || (Math.abs(tau) < 1e-9 && G.t > 30)) { G.run = false; X.act("go", { on: false }); if (Math.abs(tau) < 1e-9) X.note("d = 0: гироскоп тэнцвэртэй — момент алга тул прецесс үүсэхгүй"); }
  }
  function gFit() {
    const f = lfit(G.pts); if (!f || G.pts.length < 3) { X.note("Шулуунд тааруулахад 3-аас доошгүй цэг хэрэгтэй — ротороо өөр хурдаар эргүүлж хэмж", true); return; }
    const Is = 1 / f.b, UIs = 2 * Is * f.sb / Math.abs(f.b) * tq(f.n - 2) / 2, In = 0.5 * MGR * RGR * RGR; let xm = 0; for (const q of G.pts) xm = Math.max(xm, q[0]);
    X.plotSet(1, seg([0, f.a], [xm * 1.05, f.a + f.b * xm * 1.05])); X.step(5);
    X.result(`<b>Гироскоп:</b> Ω/τ = a + (1/I_s)·(1/ω_s); налалт ${nf(f.b, 2)} → I_s = ${pm(Is * 1e3, UIs * 1e3)} г·м² (k = t₉₅, n = ${f.n}, r² = ${nf(f.r2, 4)}). Ротор дискийн ½MR² = ${nf(In * 1e3, 3)} г·м² — ${nf((Is / In - 1) * 100, 1)} % их (төв ступица, тэнхлэг). Огтлол a = ${sci(f.a, 2)} ≈ 0 байх ёстой — үгүй бол нутацийн эсвэл үрэлтийн нөлөө.`);
  }
  // ---------- харагдац ----------
  function draw() {
    for (let i = 0; i < 2; i++) gl[i].g.position.x = xv(C.x[i]);
    for (let j = 0; j < 2; j++) { let blk = false; for (let i = 0; i < 2; i++) if (Math.abs(C.x[i] - GX[j]) < WF / 2) blk = true; gates[j].led.material.color.copy(blk ? cRed : cGrn); gates[j].bm.visible = !blk; }
    disk.rotation.y = -D.th; ring.position.y = D.yr > -5 ? D.yr : 0.95; ring.visible = D.yr > -5; ring.rotation.y = -D.thr;
    const hy = 0.3 - D.fall * 10 * 0.5; hm.position.y = D.ph === "tq" || D.fall > 0 ? hy : 0.3;
    str.p(0, DX + 0.25, 0.6, DZ); str.p(1, DX + 0.25, 0.6, -3.35); str.p(2, DX + 0.25, hm.position.y + 0.35, -3.35); str.draw(D.ph === "tq" ? 3 : 0);
    prec.rotation.y = -G.phi; tilt.rotation.z = G.nut * Math.sin(G.t * 9); rot.rotation.x = G.th % TAU; cw.position.x = -1.0 - (+P.d / 1e3) * 10;
  }
  function drawScr() {
    dirty = false;
    scrM.set((c, W, H) => {
      if (ex === "col") {
        txt(c, "ФОТО ХААЛГАНЫ ТАЙМЕР · туг 100.0 мм", 24, 34, { f: F(26, 800), c: "#93c5fd" });
        const rows = C.ev.slice(-6); if (!rows.length) txt(c, "Хаалга A, B — хүлээж байна…", 24, 110, { f: F(24, 600), c: "#94a3b8" });
        rows.forEach((e, k) => txt(c, `${e.j ? "B" : "A"} · гл.${e.i + 1}  t = ${e.t.toFixed(4)} с   Δt = ${(e.dt * 1e3).toFixed(1)} мс   v = ${e.v.toFixed(4)} м/с`, 24, 86 + k * 38, { f: F(22, 600), c: e.i ? "#fdba74" : "#93c5fd" }));
        if (C.res) txt(c, `p′/p = ${pm(C.res.rp, C.res.Urp)}   e = ${pm(C.res.e, C.res.Ue)}`, 24, H - 30, { f: F(24, 800), c: C.res.en <= 1 ? "#86efac" : "#fca5a5" });
      } else if (ex === "rot") {
        txt(c, "ЭНКОДЕР 1440 имп/эрг · 10 Гц", 24, 34, { f: F(26, 800), c: "#5eead4" });
        const w = D.s.length ? D.s[D.s.length - 1][1] : 0, st = { idle: "зогсож байна", spin: D.td >= 0 ? "цагираг унаж байна" : "чөлөөт эргэлт", slip: "гулсалт (үрэлтээр холбогдож байна)", cpl: "хамтдаа эргэж байна", tq: D.ta >= 0 ? "ачаа салсан — саатал" : "унжлага хурдасгаж байна" }[D.ph] || "";
        txt(c, `ω = ${nf(w, 3)} рад/с  (${nf(w * 60 / TAU, 1)} об/мин)`, 24, 100, { f: F(34, 800), c: "#f8fafc" }); txt(c, `Төлөв: ${st}   t = ${nf(D.t, 1)} с`, 24, 152, { f: F(22, 600), c: "#cbd5e1" });
        txt(c, `I_ц (геометр) = ${nf(D.Ir * 1e3, 4)} г·м²   I_д ${D.Im ? "хэмжсэн " + nf(D.Im * 1e3, 3) : "паспорт " + nf(0.5 * MD * RD * RD * 1e3, 3)} г·м²`, 24, 198, { f: F(20, 600), c: "#94a3b8" });
        if (D.res) txt(c, `L′/L = ${pm(D.res.rL, D.res.UL)}   K′/K = ${nf(D.res.rK, 3)}`, 24, H - 30, { f: F(24, 800), c: D.res.en <= 1 ? "#86efac" : "#fca5a5" });
      } else {
        const tau = tauG(); txt(c, "ГИРОСКОП · тахометр + прецессын хаалга", 24, 34, { f: F(26, 800), c: "#c4b5fd" });
        txt(c, `ω_s = ${nf(G.ws * 60 / TAU, 0)} об/мин   τ = m·g·d = ${nf(tau * 1e3, 1)} мН·м`, 24, 96, { f: F(28, 800), c: "#f8fafc" });
        txt(c, G.last ? `Сүүлийн: T_p = ${nf(G.last.Tp, 3)} с, Ω = ${nf(G.last.Wm, 4)} рад/с` : "Прецессын эхний эргэлтийг хүлээж байна…", 24, 150, { f: F(22, 600), c: "#cbd5e1" });
        txt(c, `Цэг: ${G.pts.length}   Хурдасгасан харагдац ×${WARP}`, 24, 196, { f: F(20, 600), c: "#94a3b8" });
      }
    });
  }

  const I = {
    title: "Механикийн хэмжилт: агаарын замын мөргөлдөөн, импульсийн моментын хадгалагдал, гироскопын прецесс",
    goal: "Фото хаалга, энкодер, тахометрээр <b>импульс, сэргээх коэффициент e, импульсийн момент L</b>-ийг хэмжиж, тодорхойгүй байдлын төсөв (U, k = 2) ба <b>Eₙ</b> шалгуураар хадгалагдах хуулийг баталгаажуулах; агаарын эсэргүүцэл, паспортын инерцийн момент зэрэг <b>системийн алдааг</b> илрүүлж засах; гироскопын <b>Ω/τ–1/ω_s</b> шулуунаас роторын I-г тодорхойлох.",
    kit: ["Агаарын зам 1.3 м, үлээгч, 2 глайдер (бампер: пүрш, резин, шавар, velcro)", "Фото хаалга 2 ш (таймер 0.1 мс, туг 100.0 ± 0.3 мм)", "Электрон жин (0.1 г)", "Эргэх диск Ø250 мм + энкодер 1440 имп/эрг", "Гуулин цагираг, шаталсан дамар r = 25 мм, унжлага", "Гироскоп (ротор Ø200 мм, 0.9 кг), тэнцвэрийн ачаа 0.5 кг, тахометр"],
    theory: "<p><b>Хурд фото хаалгаар:</b> v = w/Δt; u(v)/v = √[(u(w)/w)² + (u(Δt)/Δt)²], u(w) — тугийн үр дүнтэй өргөн (цацрагийн диаметр, B төрөл, тэгш өнцөгт тархалт ±0.3 мм/√3), u(Δt) — таймерын нарийвчлал 0.1 мс/√12 ба гүйцэтгэлийн хэлбэлзэл. <b>Импульс:</b> p = m₁v₁, p′ = m₁v₁′ + m₂v₂′; <b>сэргээх коэффициент</b> e = (v₂′ − v₁′)/(v₁ − v₂); <b>энергийн алдагдал</b> ΔK/K = (1 − e²)·m₂/(m₁ + m₂) (v₂ = 0). Агаарын зөөлөвчийн наалдамхай эсэргүүцэл F = −b·v тул хаалга ба мөргөлдөөний хооронд v(t) = v₀·e<sup>−bt/m</sup> — засвар v(t_c) = v_хаалга·e<sup>b|Δt|/m</sup>.</p>" +
      "<p><b>Импульсийн момент:</b> I_д·ω₀ = (I_д + I_ц)·ω₁, I_ц = ½M(R₁² + R₂²). ω₀, ω₁-ийг энкодерын ω(t)-ийн шулуун тааруулалтыг (холхивчийн үрэлт) унагах мөч рүү экстраполяцлаж авна. <b>Унжлагын арга:</b> m·g·r − τ_f = (I + m·r²)·α↑, ачаа салсны дараа −τ_f = I·α↓ ⇒ I = m·r·(g − r·α↑)/(α↑ − α↓).</p>" +
      "<p><b>Гироскоп:</b> τ = m·g·d, L = I_s·ω_s, прецесс Ω = τ/(I_s·ω_s) (ω_s ≫ Ω). Роторын хурд үрэлтээр буурах тул нэг гүйлтэд олон цэг гарна: Ω/τ = 1/(I_s·ω_s) — 1/ω_s-ийн шулуун, налалт = 1/I_s. Сулласан агшинд нутац (ω_n = I_s·ω_s/I_⊥) үүсэж унтарна.</p>" +
      "<p><b>Үнэлгээ:</b> Eₙ = |x − x_ref|/√(U_x² + U_ref²) ≤ 1 (ISO/IEC 17043); тодорхойгүй байдал JCGM 100:2008 (GUM)-ээр, хэмжигдэхүүний нэр томьёо ISO 80000-4. Ротор, дискийн «бодит» I нь паспортын утгаас бага зэрэг ялгаатай (сургалтын утга).</p>",
    safety: "Агаарын замыг түвшингөөр тэгшилж, үлээгч асаагүй үед глайдерыг бүү гулсуул (гадаргууг зурна). Эргэх диск ба гироскопын роторыг 3000 об/мин-ээс хэтрүүлэхгүй, хамгаалалтын нүдний шил зүү; эргэж буй роторт гар, үс, хувцас бүү ойртуул. Унжлагын ачааны доор хөл бүү тавь.",
    steps: ["Замыг тэгшилж, үлээгчийг асаан, глайдер ба тугийн хэмжээг шалгана", "Мөргөлдөөнийг 2–4 бампероор хийж p′/p, e, ΔK/K-г бүртгэнэ", "Эсэргүүцлийн засвартай/засваргүй үр дүнг Eₙ-ээр харьцуулна", "Унжлагаар I_д хэмжиж, цагираг унагаж L′/L-г шалгана", "Гироскопын прецессийг өөр ω_s, d-д хэмжинэ", "Ω/τ–1/ω_s шулуунаас I_s-г тодорхойлж дүгнэнэ"],
    params: [
      { k: "ex", n: "Туршилт", opts: [["col", "Агаарын зам — мөргөлдөөн"], ["rot", "Эргэх диск — импульсийн момент"], ["gyro", "Гироскопын прецесс"]], v: "col" },
      { k: "bump", n: "Бампер", opts: [["spr", "Пүршин (уян)"], ["rub", "Резин"], ["clay", "Хуванцар шавар"], ["vel", "Наалдамхай (velcro)"]], v: "spr" },
      { k: "m1", n: "Глайдер 1-ийн масса m₁", u: "г", min: 150, max: 500, step: 10, v: 200 },
      { k: "m2", n: "Глайдер 2-ын масса m₂", u: "г", min: 150, max: 600, step: 10, v: 250 },
      { k: "v1", n: "Хөөргөх хурд v₁", u: "м/с", min: 0.15, max: 0.8, step: 0.01, v: 0.4 },
      { k: "bb", n: "Агаарын эсэргүүцэл b", u: "г/с", min: 0, max: 20, step: 0.5, v: 5 },
      { k: "corr", n: "Эсэргүүцлийн засвар", bool: true, v: false },
      { k: "w0", n: "Дискийн эхний хурд", u: "об/мин", min: 30, max: 200, step: 5, v: 90 },
      { k: "mr", n: "Цагирагийн масса", u: "г", min: 200, max: 1500, step: 10, v: 500 },
      { k: "mh", n: "Унжлагын масса", u: "г", min: 20, max: 200, step: 5, v: 100 },
      { k: "rpm", n: "Роторын хурд", u: "об/мин", min: 600, max: 3000, step: 50, v: 1800 },
      { k: "d", n: "Ачааны шилжилт d", u: "мм", min: -80, max: 80, step: 1, v: 40 },
    ],
    actions: [{ k: "go", n: "Глайдер 1-ийг хөөргөх", pri: true, icon: "play" }, { k: "drop", n: "Цагираг унагах", icon: "download" }, { k: "tq", n: "Унжлагаар I_д хэмжих", icon: "ruler" }, { k: "fit", n: "Шулуунд тааруулах", icon: "trend" }, { k: "new", n: "Шинэ дээж (seed)", icon: "shuffle" }],
    chart: { x: "t, с", y: "x (төв), м", type: "line", series: [{ n: "Глайдер 1" }, { n: "Глайдер 2" }] },
    cols: COLS.col,
    view: { pos: [0, 7.5, 13.5], target: [0, 1.0, 0] },
    reset() { seed = newSeed(); R = rng(seed); truth(); colReset(); rotReset(); gyReset(); G.pts = []; D.Im = 0; X.result(null); padCol(); setEx(pickK(P.ex, COLS, "col")); draw(); },
    onParam(k, v) {
      if (k === "ex") { setEx(pickK(v, COLS, "col")); return; }
      if (k === "bump") padCol();
      if ((k === "m1" || k === "m2") && !C.run) C.m = [+P.m1 / 1e3, +P.m2 / 1e3];
      if (k === "mr" && D.ph === "idle") D.Ir = 0.5 * (+P.mr / 1e3) * (R1 * R1 + R2 * R2) * (1 + 0.002 * R.g());
      if (k === "rpm" && !G.run) G.ws = +P.rpm * TAU / 60;
      if (k === "corr" && C.res) cAnalyze();
      dirty = true;
    },
    onAction(k) {
      if (k === "new") { seed = newSeed(); R = rng(seed); truth(); colReset(); rotReset(); gyReset(); G.pts = []; D.Im = 0; X.plotClear(); X.result(null); dirty = true; return; }
      if (ex === "col" && k === "go") { colReset(); C.e = Math.min(1, eOf() * (1 + 0.01 * R.g())); C.b0 = +P.bb / 1e3; C.b = C.b0 * (1 + 0.08 * R.g()); C.v[0] = +P.v1 * (1 + 0.01 * R.g()); C.run = true; X.plotClear(); X.act("go", { on: true }); X.step(0); }
      else if (ex === "rot") { if (k === "go") rStart("spin"); else if (k === "drop") rDrop(); else if (k === "tq") rStart("tq"); }
      else if (ex === "gyro") { if (k === "go") { gyReset(); G.run = true; G.nut = 0.04 + Math.abs(tauG()) * 0.05; X.act("go", { on: true }); } else if (k === "fit") gFit(); }
      dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (C.run) { const n = Math.ceil(dt / 0.002); for (let i = 0; i < n; i++) cStep(dt / n); C.tp += dt; if (C.tp >= 0.05) { C.tp = 0; X.plot(0, +C.t.toFixed(3), +C.x[0].toFixed(4)); X.plot(1, +C.t.toFixed(3), +C.x[1].toFixed(4)); dirty = true; }
        if ((C.a2 && (C.a1 || C.t - C.t2 > 3)) || C.t > 15) cAnalyze(); }
      if (D.ph !== "idle") { const n = Math.ceil(dt / 0.005); for (let i = 0; i < n; i++) rStep(dt / n); dirty = true; }
      if (G.run) { const n = Math.ceil(dt * WARP / 0.01); for (let i = 0; i < n; i++) gStep(dt * WARP / n); dirty = true; }
      draw(); if (dirty && g8(dt)) drawScr();
    },
    read() {
      if (ex === "col") return [["Глайдер 1: x, v", `${nf(C.x[0], 3)} м, ${nf(C.v[0], 3)} м/с`], ["Глайдер 2: x, v", `${nf(C.x[1], 3)} м, ${nf(C.v[1], 3)} м/с`], ["Нийт импульс", nf((C.m[0] * C.v[0] + C.m[1] * C.v[1]) * 1e3, 2), "г·м/с"], ["Хаалганы бүртгэл", C.ev.length], ["p′/p", C.res ? pm(C.res.rp, C.res.Urp) : "—"], ["e", C.res ? pm(C.res.e, C.res.Ue) : "—"]];
      if (ex === "rot") return [["ω диск", nf(D.wd, 3), "рад/с"], ["Цагираг", D.ph === "cpl" ? "дисктэй хамт" : D.ph === "slip" ? "гулсаж байна" : "дээр барьсан"], ["I_ц", nf(D.Ir * 1e3, 4), "г·м²"], ["I_д (хэмжсэн)", D.Im ? pm(D.Im * 1e3, 2 * D.uIm * 1e3) : "—", "г·м²"], ["L′/L", D.res ? pm(D.res.rL, D.res.UL) : "—"]];
      return [["ω_s", nf(G.ws * 60 / TAU, 0), "об/мин"], ["τ = mgd", nf(tauG() * 1e3, 1), "мН·м"], ["Ω (онол)", nf(Math.abs(tauG()) > 1e-9 ? tauG() / (G.Is * G.ws) : 0, 4), "рад/с"], ["Цэгийн тоо", G.pts.length]];
    },
    busy: () => C.run || D.ph !== "idle" || G.run,
    snap: () => ({ seed, ex, Im: D.Im, uIm: D.uIm, gp: G.pts.slice(-60) }),
    load(s) {
      if (!s || typeof s !== "object") return; const ns = (+s.seed >>> 0) || seed;
      if (ns !== seed) { seed = ns; R = rng(seed); truth(); colReset(); rotReset(); gyReset(); }
      D.Im = num(s.Im, 0, 1, 0); D.uIm = num(s.uIm, 0, 1, 0);
      if (Array.isArray(s.gp)) G.pts = s.gp.slice(-60).filter((q) => Array.isArray(q) && Number.isFinite(+q[0]) && Number.isFinite(+q[1])).map((q) => [+q[0], +q[1]]);
      const e2 = pickK(s.ex, COLS, ex); if (e2 !== ex) setEx(e2); dirty = true;
    },
    dispose() {},
  };
  return I;
};

/* ======================= thermo — DSMC хийн камер, Эндрюсийн CO₂ ======================= */
M.thermo = (X) => {
  const P = X.p, NMAX = isLow() ? 600 : 1500, LX = 0.2, LZ = 0.2, HMIN = 0.06, HMAX = 0.4, BX = -2.2, BZ = 0.3, Y0 = 0.35, TS = 3e-4, NB = 30;
  const GAS = { he: [4.0026, "Гели He"], ne: [20.18, "Неон Ne"], ar: [39.948, "Аргон Ar"], xe: [131.29, "Ксенон Xe"] };
  const CA = 0.3640, CB = 4.267e-5, TCV = 8 * CA / (27 * RGAS * CB), PCV = CA / (27 * CB * CB), VCV = 3 * CB;
  const COLS = { kin: ["Төлөв", "V, л", "θ_хана, °C", "T_кин, К", "P ± U, кПа", "nRT/V, кПа", "PV/(nRT)"], vdw: ["θ, °C", "P_sat VdW, МПа", "P_sat Span–Wagner, МПа", "Зөрүү, %", "v_l, см³/моль", "v_g, см³/моль"] };
  const keep = {}, g5 = gate(5), heat = pal(X, HEAT), cOp = X.col("#e2e8f0");
  const px = new Float32Array(NMAX), py = new Float32Array(NMAX), pz = new Float32Array(NMAX), vx = new Float32Array(NMAX), vy = new Float32Array(NMAX), vz = new Float32Array(NMAX), liq = new Uint8Array(NMAX), V3 = [vx, vy, vz];
  const NC = 4 * 4 * 8, cnt = new Int32Array(NC), cst = new Int32Array(NC + 1), cidx = new Int32Array(NMAX), cell = new Int32Array(NMAX);
  const hist = new Float64Array(NB), hpts = Array.from({ length: NB }, () => [0, 0]), mbp = Array.from({ length: 60 }, () => [0, 0]), pw = new Float64Array(12);
  let seed = 1, r = rng(1), ex = "kin", N = NMAX, m = 0, H = 0.2, up = 0, Ht = 0.2, J = 0, tw = 0, tr = 0, npw = 0, ipw = 0, Tk = 300, therm = true, sw = 0, dirty = true, th = 0;
  let pv = [], pt = [], ptH = 0, proc = "", sweep = -1, vS = 700, vdwPts = [], lastSat = null;
  // ---------- 3D: камер, бүлүүр, Пельтье тавцан, мэдрэгч ----------
  const stage = X.box(2.7, Y0, 2.7, own(X, "#334155", { m: 0.4, e: "#000000" })); X.add(stage, BX, 0, BZ); X.tag(stage, "Пельтье/халаагч тавцан — хананы температур θ_хана");
  const glassM = own(X, "#bfdbfe", { op: 0.16, side: true }), gb = X.box(2.04, HMAX * 10 + 0.1, 2.04, glassM); X.add(gb, BX, Y0, BZ); X.tag(gb, "Кварц шилэн камер 200 × 200 мм (сапфир цонх)");
  const eg = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(2.04, HMAX * 10 + 0.1, 2.04)), new T.LineBasicMaterial({ color: X.col("#64748b") })); eg.position.set(BX, Y0 + (HMAX * 10 + 0.1) / 2, BZ); X.g.add(eg);
  const pist = X.box(2.0, 0.16, 2.0, "#94a3b8", { m: 0.8, r: 0.3 }); X.g.add(pist); X.tag(pist, "Бүлүүр (шаталсан мотор, шугаман хөтлүүр)");
  const prod = X.cyl(0.07, 0.07, 1, "#cbd5e1", { m: 0.9 }); X.g.add(prod); const act = X.box(1.0, 0.8, 0.8, "#1e293b", { m: 0.3 }); X.add(act, BX, Y0 + HMAX * 10 + 1.0, BZ); X.tag(act, "Шугаман хөтлүүр, байрлалын энкодер (V)");
  X.add(X.box(0.12, HMAX * 10 + 1.5, 0.12, "#475569", { m: 0.5 }), BX + 1.3, Y0, BZ - 1.0);
  const ptr = X.cyl(0.13, 0.13, 0.45, "#0f766e", { m: 0.5 }); ptr.rotation.z = Math.PI / 2; X.add(ptr, BX + 1.25, Y0 + 0.45, BZ); X.tag(ptr, "Пьезорезистив даралтын хувиргагч (0–200 кПа / 0–10 МПа)");
  const men = new T.Mesh(new T.PlaneGeometry(2.0, 2.0), own(X, "#7dd3fc", { op: 0.45, side: true })); men.rotation.x = -Math.PI / 2; X.add(men, BX, 1, BZ); X.tag(men, "Шингэн–уурын хил (мениск)");
  const pc = cloud(X, NMAX, 0.07);
  const scr = mon(X, 3.4, 1.9, 0.9, { at: [2.6, 0, -0.9], ry: -0.25 }).scr; X.tag(scr.mesh, "Өгөгдөл цуглуулагч: P, T, V, хурдны гистограмм");
  // ---------- загвар ----------
  const gasK = () => pickK(P.gas, GAS, "ar"), wgt = () => +P.n * NAV / N, vp = (T) => Math.sqrt(2 * KB * T / m);
  const area = () => 2 * LX * LZ + 2 * (LX + LZ) * H;
  function init(mono) {
    r = rng(seed); m = GAS[gasK()][0] * AMU; N = NMAX; H = Ht = clamp(+P.h / 100, HMIN, HMAX); up = 0; J = 0; tw = tr = 0; npw = ipw = 0; proc = "";
    const T0 = ex === "kin" ? +P.Tw + 273.15 : 300, s = Math.sqrt(KB * T0 / m), v0 = Math.sqrt(3 * KB * T0 / m);
    for (let i = 0; i < N; i++) {
      px[i] = r() * LX; py[i] = r() * H; pz[i] = r() * LZ; liq[i] = 0;
      if (mono) { const c = 2 * r() - 1, f = TAU * r(), q = Math.sqrt(1 - c * c); vx[i] = v0 * q * Math.cos(f); vy[i] = v0 * c; vz[i] = v0 * q * Math.sin(f); }
      else { vx[i] = s * r.g(); vy[i] = s * r.g(); vz[i] = s * r.g(); }
    }
    Tk = T0; dirty = true;
  }
  function refl(i, ax, sg) {
    const vn = V3[ax][i];
    if (therm) { const out = sw * Math.sqrt(-2 * Math.log(r() || 1e-12)); J += m * (Math.abs(vn) + out); V3[ax][i] = sg * out; V3[(ax + 1) % 3][i] = sw * r.g(); V3[(ax + 2) % 3][i] = sw * r.g(); }
    else { J += 2 * m * Math.abs(vn); V3[ax][i] = sg * Math.abs(vn); }
  }
  function collide(h) {
    const lam = +P.lam * LX, cb = Math.sqrt(8 * KB * Tk / (Math.PI * m)), pc1 = 0.5 * cb * h / lam; cnt.fill(0);
    for (let i = 0; i < N; i++) { const c = clamp((px[i] / LX * 4) | 0, 0, 3) + 4 * (clamp((pz[i] / LZ * 4) | 0, 0, 3) + 4 * clamp((py[i] / H * 8) | 0, 0, 7)); cell[i] = c; cnt[c]++; }
    cst[0] = 0; for (let c = 0; c < NC; c++) cst[c + 1] = cst[c] + cnt[c]; cnt.fill(0); for (let i = 0; i < N; i++) { const c = cell[i]; cidx[cst[c] + cnt[c]++] = i; }
    for (let c = 0; c < NC; c++) {
      const nc = cst[c + 1] - cst[c]; if (nc < 2) continue; const nco = Math.floor(nc * pc1 + r());
      for (let k = 0; k < nco; k++) {
        const i = cidx[cst[c] + ((r() * nc) | 0)]; let j = cidx[cst[c] + ((r() * nc) | 0)]; if (i === j) continue;
        const gx = vx[i] - vx[j], gy = vy[i] - vy[j], gz = vz[i] - vz[j], g = Math.sqrt(gx * gx + gy * gy + gz * gz); if (r() > g / (2.5 * cb)) continue; // хатуу бөмбөлөг: P ∝ g
        const cx = 0.5 * (vx[i] + vx[j]), cy = 0.5 * (vy[i] + vy[j]), cz = 0.5 * (vz[i] + vz[j]), ct = 2 * r() - 1, f = TAU * r(), st = Math.sqrt(1 - ct * ct), hg = 0.5 * g;
        const nx = st * Math.cos(f), ny = ct, nz = st * Math.sin(f); vx[i] = cx + hg * nx; vy[i] = cy + hg * ny; vz[i] = cz + hg * nz; vx[j] = cx - hg * nx; vy[j] = cy - hg * ny; vz[j] = cz - hg * nz;
      }
    }
  }
  function step(h) {
    therm = ex === "kin" && P.wall === "iso"; sw = Math.sqrt(KB * (+P.Tw + 273.15) / m);
    if (up) { H += up * h; if ((up < 0 && H <= Ht) || (up > 0 && H >= Ht)) { H = Ht; up = 0; procEnd(); } }
    const hl = ex === "vdw" ? lastSat ? lastSat.hl * H : 0 : 0;
    for (let i = 0; i < N; i++) {
      let x = px[i] + vx[i] * h, y = py[i] + vy[i] * h, z = pz[i] + vz[i] * h;
      if (x < 0) { x = -x; refl(i, 0, 1); } else if (x > LX) { x = 2 * LX - x; refl(i, 0, -1); }
      if (z < 0) { z = -z; refl(i, 2, 1); } else if (z > LZ) { z = 2 * LZ - z; refl(i, 2, -1); }
      const lo = liq[i] === 2 ? hl : 0, hi = liq[i] === 1 ? Math.max(hl, 1e-4) : H;
      if (y < lo) { y = 2 * lo - y; if (lo === 0) refl(i, 1, 1); else vy[i] = Math.abs(vy[i]); }
      else if (y > hi) { if (hi === H) { const v0 = vy[i]; if (v0 > up) { vy[i] = 2 * up - v0; J += m * (v0 - vy[i]); } y = 2 * hi - y; } else { vy[i] = -Math.abs(vy[i]); y = 2 * hi - y; } }
      px[i] = clamp(x, 0, LX); py[i] = clamp(y, lo, hi); pz[i] = clamp(z, 0, LZ);
    }
    if (ex === "kin" && +P.lam < 5) collide(h);
    tr += h;
  }
  function kinT() { let s = 0; for (let i = 0; i < N; i++) s += vx[i] * vx[i] + vy[i] * vy[i] + vz[i] * vz[i]; return m * s / (3 * N * KB); }
  const Pm = () => { const n = Math.min(npw, pw.length); if (!n) return [NaN, NaN]; let s = 0, s2 = 0; for (let k = 0; k < n; k++) s += pw[k]; const mu = s / n; for (let k = 0; k < n; k++) s2 += (pw[k] - mu) ** 2; return [mu, n > 1 ? 2 * Math.sqrt(s2 / (n - 1) / n) : NaN]; };
  const Pid = () => +P.n * RGAS * Tk / (LX * LZ * H);
  function procStart(f) {
    if (ex !== "kin" || up) return; const h0 = H; Ht = clamp(H * f, HMIN, HMAX); if (Math.abs(Ht - h0) < 1e-4) { X.note("Бүлүүр хязгаартаа хүрсэн", true); return; }
    up = (Ht - h0) / (10 * TS); proc = P.wall === "iso" ? (f < 1 ? "Изотерм шахалт" : "Изотерм тэлэлт") : (f < 1 ? "Адиабат шахалт" : "Адиабат тэлэлт");
    const V0 = LX * LZ * h0, P0 = Pid(), g = P.wall === "iso" ? 1 : 5 / 3, th1 = [];
    for (let k = 0; k <= 40; k++) { const V = V0 + (LX * LZ * Ht - V0) * k / 40; th1.push([+(V * 1e3).toFixed(4), +(P0 * Math.pow(V0 / V, g) / 1e3).toFixed(3)]); }
    pv = []; X.setParam("cv", "pv"); chart(); X.plotSet(1, th1); X.act("go", { on: f < 1 }); X.act("exp", { on: f > 1 });
  }
  function procEnd() {
    X.act("go", { on: false }); X.act("exp", { on: false }); X.setParam("h", +(H * 100).toFixed(1));
    const [pm1] = Pm(); if (!proc) return; X.step(P.wall === "iso" ? 2 : 3);
    X.note(`${proc} дууслаа: V = ${nf(LX * LZ * H * 1e3, 2)} л, T_кин = ${nf(Tk, 1)} К${P.wall === "iso" ? "" : ` (адиабат: T₂ = T₁·(V₁/V₂)^(γ−1), γ = 5/3)`}`); proc = ""; if (pm1) dirty = true;
  }
  // ---------- Ван дер Ваальс (CO₂) ----------
  const vdwP = (v, T) => RGAS * T / (v - CB) - CA / (v * v);
  function roots(p, T) {
    const a2 = -(p * CB + RGAS * T) / p, a1 = CA / p, a0 = -CA * CB / p, Q = (3 * a1 - a2 * a2) / 9, Rr = (9 * a2 * a1 - 27 * a0 - 2 * a2 * a2 * a2) / 54, Dd = Q * Q * Q + Rr * Rr;
    if (Dd > 0) { const sD = Math.sqrt(Dd); return [Math.cbrt(Rr + sD) + Math.cbrt(Rr - sD) - a2 / 3]; }
    const t = Math.acos(clamp(Rr / Math.sqrt(-Q * Q * Q), -1, 1)), k = 2 * Math.sqrt(-Q); return [k * Math.cos(t / 3) - a2 / 3, k * Math.cos((t + TAU) / 3) - a2 / 3, k * Math.cos((t + 2 * TAU) / 3) - a2 / 3].sort((a, b) => a - b);
  }
  const satCache = new Map();
  function sat(T) {
    if (T >= TCV - 1e-6) return null; const key = T.toFixed(3); if (satCache.has(key)) return satCache.get(key);
    let pmin = Infinity, pmax = -Infinity, prev = vdwP(CB * 1.05, T), dir = -1;
    for (let i = 1; i < 600; i++) { const v = CB * 1.05 * Math.pow(200, i / 599), p = vdwP(v, T); if (dir < 0 && p > prev) { pmin = prev; dir = 1; } else if (dir > 0 && p < prev) { pmax = prev; break; } prev = p; }
    let lo = Math.max(pmin, 1e3), hi = pmax, res = null; if (!(hi > lo)) return null;
    for (let it = 0; it < 70; it++) { const p = 0.5 * (lo + hi), q = roots(p, T); if (q.length < 3) { if (p > 0.5 * (pmin + pmax)) hi = p; else lo = p; continue; }
      const vl = q[0], vg = q[2], ar = RGAS * T * Math.log((vg - CB) / (vl - CB)) + CA * (1 / vg - 1 / vl) - p * (vg - vl); res = { p, vl, vg }; if (ar > 0) lo = p; else hi = p; }
    if (satCache.size > 64) satCache.clear(); satCache.set(key, res); return res;
  }
  // CO₂-ийн ханасан уурын даралт — Span & Wagner (1996) туслах тэгшитгэл (лавлах)
  const psw = (T) => { if (T >= 304.1282) return NaN; const t = 1 - T / 304.1282; return 7.3773e6 * Math.exp(304.1282 / T * (-7.0602087 * t + 1.9391218 * Math.pow(t, 1.5) - 1.6463597 * Math.pow(t, 2.7) - 3.2995634 * Math.pow(t, 6.3))); };
  function vdwState(v, T) { const s = sat(T); if (s && v > s.vl && v < s.vg) { const xl = (s.vg - v) / (s.vg - s.vl); return { p: s.p, xl, hl: xl * s.vl / v, s }; } return { p: vdwP(v, T), xl: v <= (s ? s.vl : 0) ? 1 : 0, hl: 0, s }; }
  function arrange() {
    const T = +P.th + 273.15, v = vS * 1e-6, st = vdwState(v, T); lastSat = st; H = clamp(HMAX * vS / 700, HMIN * 0.6, HMAX);
    const nl = Math.round(N * st.xl), hl = st.hl * H, s = Math.sqrt(KB * T / m);
    for (let i = 0; i < N; i++) { const L1 = i < nl; liq[i] = st.hl > 0 ? (L1 ? 1 : 2) : 0; px[i] = r() * LX; pz[i] = r() * LZ; py[i] = L1 && st.hl > 0 ? r() * hl : st.hl > 0 ? hl + r() * (H - hl) : r() * H; const f = L1 ? 0.25 : 1; vx[i] = s * f * r.g(); vy[i] = s * f * r.g(); vz[i] = s * f * r.g(); }
    dirty = true;
  }
  function setPhase(st, Hn) {
    lastSat = st; if (Math.abs(Hn - H) > 1e-6) { const f = Hn / H; for (let i = 0; i < N; i++) py[i] *= f; H = Hn; }
    const nl = st.hl > 0 ? Math.round(N * st.xl) : 0; for (let i = 0; i < N; i++) liq[i] = st.hl > 0 ? (i < nl ? 1 : 2) : 0;
  }
  function vdwCurve() {
    const T = +P.th + 273.15, s = sat(T), a = [], b = [];
    for (let k = 0; k <= 80; k++) { const v = 60 * Math.pow(700 / 60, k / 80), p = vdwP(v * 1e-6, T) / 1e6; if (p > -2 && p < 14) a.push([+v.toFixed(2), +p.toFixed(4)]); }
    if (s) b.push([+(s.vl * 1e6).toFixed(2), +(s.p / 1e6).toFixed(4)], [+(s.vg * 1e6).toFixed(2), +(s.p / 1e6).toFixed(4)]);
    X.plotSet(1, a); X.plotSet(2, b);
  }
  function sweepEnd() {
    sweep = -1; X.act("go", { on: false }); X.setParam("vm", 70); const T = +P.th + 273.15, s = sat(T), ps = psw(T);
    if (s) { const dv = (s.p / ps - 1) * 100; lastSat = vdwState(vS * 1e-6, T); X.row([+P.th, +(s.p / 1e6).toFixed(4), Number.isFinite(ps) ? +(ps / 1e6).toFixed(4) : "—", Number.isFinite(dv) ? +dv.toFixed(1) : "—", +(s.vl * 1e6).toFixed(1), +(s.vg * 1e6).toFixed(1)]); }
    else X.row([+P.th, "—", "—", "—", "критикээс дээш", "фазын хилгүй"]);
    X.step(4); if (!s) X.step(5);
    X.result(s ? `<b>Изотерм ${+P.th} °C:</b> Максвеллийн тэнцүү талбайн хэвтээ шугам P_sat = ${nf(s.p / 1e6, 3)} МПа (VdW), Span–Wagner лавлах ${Number.isFinite(ps) ? nf(ps / 1e6, 3) : "—"} МПа; шингэний ба уурын мольт эзлэхүүн ${nf(s.vl * 1e6, 0)} / ${nf(s.vg * 1e6, 0)} см³/моль. Хэвтээ хэсэгт шахахад даралт тогтмол — уур шингэн болно.`
      : `<b>${+P.th} °C ≥ T_c:</b> изотерм хэвтээ хэсэггүй — шингэн/уур ялгагдахгүй (хэт критик флюид). VdW критик цэг: T_c = ${nf(TCV - 273.15, 1)} °C, P_c = ${nf(PCV / 1e6, 2)} МПа, v_c = 3b = ${nf(VCV * 1e6, 0)} см³/моль; лавлах (NIST): 30.98 °C, 7.377 МПа, 94 см³/моль. Z_c = P_c·v_c/(R·T_c) = 0.375 (VdW) ба 0.274 (бодит) — загварын хязгаарлалт.`);
  }
  // ---------- график, дэлгэц ----------
  function chart() {
    if (ex === "vdw") { X.chartCfg({ x: "v, см³/моль", y: "P, МПа", type: "line", series: [{ n: "Хэмжсэн (манометр)", c: "#dc2626" }, { n: "VdW изотерм", c: "#2563eb" }, { n: "Максвеллийн шугам", c: "#16a34a" }], lines: [{ y: PCV / 1e6, n: "P_c", c: "#f59e0b" }], xr: [50, 700], yr: [0, 12], logy: false }); X.plotSet(0, vdwPts); vdwCurve(); return; }
    const cv = P.cv;
    if (cv === "pv") { X.chartCfg({ x: "V, л", y: "P, кПа", type: "line", series: [{ n: "Симуляц (хананы импульс)", c: "#dc2626" }, { n: P.wall === "iso" ? "Онол: PV = const" : "Онол: PV^γ = const", c: "#2563eb" }], lines: [], xr: null, yr: null, logy: false }); X.plotSet(0, pv); }
    else if (cv === "pt") { X.chartCfg({ x: "θ, °C", y: "P, кПа", type: "scatter", series: [{ n: "Хэмжсэн", c: "#7c3aed" }, { n: "Шулуун → P = 0", c: "#0f172a" }], lines: [{ x: -273.15, n: "−273.15 °C", c: "#dc2626" }], xr: [-300, 750], yr: null, logy: false }); X.plotSet(0, pt); }
    else X.chartCfg({ x: "v, м/с", y: "f(v), с/м", type: "line", series: [{ n: "Симуляц (гистограмм)", c: "#dc2626" }, { n: "Максвелл–Больцман", c: "#2563eb" }], lines: [], xr: null, yr: null, logy: false });
  }
  function histo() {
    const T = Tk, vmax = 3.6 * vp(T), bw = vmax / NB; hist.fill(0);
    for (let i = 0; i < N; i++) { const v = Math.sqrt(vx[i] * vx[i] + vy[i] * vy[i] + vz[i] * vz[i]), b = (v / bw) | 0; if (b < NB) hist[b]++; }
    for (let b = 0; b < NB; b++) { hpts[b][0] = Math.round((b + 0.5) * bw); hpts[b][1] = +(hist[b] / (N * bw)).toPrecision(4); }
    const a = m / (2 * KB * T); for (let k = 0; k < 60; k++) { const v = vmax * k / 59; mbp[k][0] = Math.round(v); mbp[k][1] = +(4 * Math.PI * Math.pow(a / Math.PI, 1.5) * v * v * Math.exp(-a * v * v)).toPrecision(4); }
    X.plotSet(0, hpts); X.plotSet(1, mbp);
  }
  function drawScr() {
    dirty = false; const [pm1, U] = Pm();
    scr.set((c, W, H2) => {
      if (ex === "kin") {
        txt(c, `DSMC · ${GAS[gasK()][1]} · N_sim = ${N} (1 бөөм = ${sci(wgt(), 2)} молекул)`, 22, 30, { f: F(22, 800), c: "#93c5fd" });
        const L1 = [["V", `${nf(LX * LZ * H * 1e3, 3)} л`], ["T_кин = m⟨v²⟩/3k", `${nf(Tk, 1)} К`], ["θ_хана", `${+P.Tw} °C (${P.wall === "iso" ? "дулаан солилцох" : "адиабат, толин"})`], ["P (хана, 0.5 с цонх)", Number.isFinite(pm1) ? `${pm(pm1 / 1e3, U / 1e3)} кПа` : "хэмжиж байна…"], ["nRT/V", `${nf(Pid() / 1e3, 2)} кПа`], ["λ / L", `${+P.lam}`]];
        L1.forEach(([n, v], k) => { txt(c, n, 22, 80 + k * 42, { f: F(21, 600), c: "#94a3b8" }); txt(c, v, 520, 80 + k * 42, { f: F(22, 800), c: "#f8fafc", a: "right" }); });
        let mx = 1e-9; for (let b = 0; b < NB; b++) mx = Math.max(mx, hist[b]);
        cplot(c, 560, 60, W - 590, H2 - 110, { xr: [0, NB], yr: [0, mx * 1.1], grid: [6, 4], xl: "v →", yl: "N(v)", tr: [{ f: (x) => hist[clamp(Math.floor(x), 0, NB - 1)], n: NB * 8, c: "#f97316", w: 3 }] });
      } else {
        const T = +P.th + 273.15, st = lastSat || vdwState(vS * 1e-6, T);
        txt(c, "ЭНДРЮСИЙН ТУРШИЛТ · CO₂ (Ван дер Ваальс)", 22, 30, { f: F(24, 800), c: "#93c5fd" });
        const L1 = [["θ", `${+P.th} °C (T/T_c = ${nf(T / TCV, 3)})`], ["v", `${nf(vS, 1)} см³/моль`], ["P", `${nf(st.p / 1e6, 3)} МПа`], ["Фаз", st.hl > 0 ? `шингэн + уур (x_шингэн = ${nf(st.xl, 2)})` : T >= TCV ? "хэт критик флюид" : st.xl >= 1 ? "шингэн" : "уур"], ["Лавлах P_sat (S–W)", Number.isFinite(psw(T)) ? `${nf(psw(T) / 1e6, 3)} МПа` : "—"]];
        L1.forEach(([n, v], k) => { txt(c, n, 22, 84 + k * 46, { f: F(22, 600), c: "#94a3b8" }); txt(c, v, W - 22, 84 + k * 46, { f: F(24, 800), c: "#f8fafc", a: "right" }); });
      }
    });
  }
  function paint() {
    const T = ex === "kin" ? Tk : +P.th + 273.15, v0 = vp(T) * 2.2, near = ex === "vdw" && Math.abs(T - TCV) < 1.5;
    for (let i = 0; i < N; i++) {
      pc.pos[i * 3] = BX + (px[i] - LX / 2) * 10; pc.pos[i * 3 + 1] = Y0 + py[i] * 10; pc.pos[i * 3 + 2] = BZ + (pz[i] - LZ / 2) * 10;
      const c = near ? cOp : ex === "vdw" && (liq[i] === 1 || (lastSat && lastSat.xl >= 1)) ? heat(0.15) : heat(Math.sqrt(vx[i] * vx[i] + vy[i] * vy[i] + vz[i] * vz[i]) / v0);
      pc.col[i * 3] = c.r; pc.col[i * 3 + 1] = c.g; pc.col[i * 3 + 2] = c.b;
    }
    pc.upd(N);
    pist.position.set(BX, Y0 + H * 10, BZ); prod.position.set(BX, Y0 + H * 10 + 0.16, BZ); prod.scale.y = Math.max(0.05, (HMAX - H) * 10 + 0.9);
    const st = lastSat; men.visible = ex === "vdw" && !!st && st.hl > 0; if (men.visible) men.position.y = Y0 + st.hl * H * 10;
    const tw2 = ex === "kin" ? +P.Tw : +P.th; stage.material.emissive.copy(heat(clamp((tw2 + 100) / 900, 0, 1))); stage.material.emissiveIntensity = 0.35;
  }
  function setEx(to) {
    swapEx(X, I, keep, ex === to ? null : ex, to, COLS); ex = to; sweep = -1; up = 0;
    X.act("go", { n: ex === "kin" ? "Шахах (V → ½V)" : "Изотерм бичих (v: 700 → 70)", on: false }); X.act("exp", { disabled: ex !== "kin" }); X.act("zero", { disabled: ex !== "kin" }); X.act("init", { disabled: ex !== "kin" }); X.act("rec", { disabled: ex !== "kin" });
    if (ex === "kin") { m = GAS[gasK()][0] * AMU; init(true); } else { m = 44.01 * AMU; N = NMAX; vS = clamp(+P.vm, 70, 700); arrange(); }
    chart(); dirty = true;
  }

  const I = {
    title: "Молекул-кинетик ба бодит хий: DSMC симуляц, хананы даралт, Максвелл–Больцман, изопроцесс, Эндрюсийн CO₂ изотерм",
    goal: "Шууд симуляцын Монте-Карло (<b>DSMC</b>) аргаар хийн бөөмсийн хөдөлгөөнийг загварчилж, <b>даралтыг хананд өгөх импульсээр хэмжих</b>, хурдны тархалт <b>Максвелл–Больцман</b> руу тайвшрахыг ажиглах; изотерм ба адиабат шахалтын P–V муруйг онолтой, <b>изохор хийн термометрээр</b> абсолют тэгийг тодорхойлох; CO₂-ийн изотермоор <b>Ван дер Ваальсын</b> загвар, Максвеллийн дүрэм, критик цэгийг лавлах өгөгдөлтэй (Span–Wagner) харьцуулах.",
    kit: ["Кварц камер 200 × 200 × (60–400) мм, бүлүүр + шугаман хөтлүүр", "Пельтье/халаагч тавцан (−100…+700 °C, сургалтын)", "Даралтын хувиргагч, Pt100 термометр", "DSMC загвар: 600–1500 симуляцын бөөм, нүдний сүлжээ 4×4×8", "Өндөр даралтын CO₂ камер (Эндрюсийн туршилт), манометр 0–10 МПа"],
    theory: "<p><b>Даралт = хананы импульс:</b> P = (1/(A·Δt))·Σ m·Δv_n, симуляцын бөөм бүр W = nN_A/N_sim молекулыг төлөөлнө. Толин (адиабат) хана Δv_n = 2v_n; дулаан солилцох хана — диффуз ойлт: гарах хурд хананы T-ийн урсгалын тархалтаар (v_n = √(−2kT/m·ln u)). Хэмжилтийн хэлбэлзэл 1/√(мөргөлдөөний тоо)-той пропорциональ — дундажлах хугацаа ба U-г харьцуул.</p>" +
      "<p><b>DSMC (Bird):</b> бөөмс тогтмол Δt-д чөлөөт хөдөлж, нүд бүрт санамсаргүй хос сонгож хатуу бөмбөлгийн мөргөлдөөн (тусгалын магадлал ∝ |g|, массын төвийн системд изотроп тархалт) хийнэ — импульс, энерги хадгалагдана. Моно-энергийн эхлэлээс хурдны тархалт хэдэн чөлөөт гүйлтийн дараа <b>f(v) = 4π(m/2πkT)<sup>3/2</sup>v²·e<sup>−mv²/2kT</sup></b> болно; v_p = √(2kT/m), ⟨v⟩ = √(8kT/πm), v_rms = √(3kT/m).</p>" +
      "<p><b>Изопроцесс:</b> изотерм PV = nRT; адиабат PV<sup>γ</sup> = const, нэг атомт хийд γ = 5/3 (бүлүүрээс ойх v′ = 2u − v-ээр ажил шилжинэ). Бүлүүрийн хурд u ≪ ⟨v⟩ үед процесс квазистатик. <b>Изохор хийн термометр:</b> P = P₀(1 + θ/T₀) — P(θ) шулууныг P = 0 хүртэл экстраполяцлавал θ₀ = −a/b ≈ −273.15 °C (ITS-90-ийн хийн термометрийн зарчим).</p>" +
      "<p><b>Ван дер Ваальс:</b> (P + a/v²)(v − b) = RT, CO₂: a = 0.3640 Па·м⁶/моль², b = 42.67 см³/моль. T &lt; T_c үед муруй тогтворгүй гогцоотой — <b>Максвеллийн тэнцүү талбайн дүрэм</b> ∫P dv = P_sat(v_g − v_l)-ээр ханасан даралтыг олно; T_c = 8a/27Rb, P_c = a/27b², v_c = 3b. Лавлах ханасан даралт — Span & Wagner (1996) тэгшитгэл.</p>",
    safety: "Өндөр даралтын камерыг (CO₂ 7–10 МПа) зөвхөн хамгаалалтын хаалт, даралтын хамгаалалтын хавхлагатай ажиллуул; шилэн камерыг хурдан халааж/хөргөж болохгүй (дулааны цохилт). Шингэн азот, хуурай мөсийг криогенийн бээлийтэй барь. CO₂ давхарга хаалттай өрөөнд хуримтлагдаж амьсгал боогдуулна — агааржуул.",
    steps: ["Моно-энергийн эхлэлээс хурдны гистограммыг Максвелл–Больцмантай харьцуулна", "Хананы импульсээр хэмжсэн P-г nRT/V-тэй харьцуулж бүртгэнэ (U-тайгаар)", "Изотерм шахалтын P–V-г онолтой харьцуулна", "Адиабат шахалтаар γ = 5/3-г шалгана", "θ_хана-г өөрчилж изохор P(θ) хэмжин абсолют тэгийг тооцно", "CO₂-ийн изотермуудыг T_c-ээс доош ба дээш бичиж критик цэгийг тогтооно"],
    params: [
      { k: "ex", n: "Туршилт", opts: [["kin", "DSMC хийн камер"], ["vdw", "Эндрюс: CO₂ изотерм"]], v: "kin" },
      { k: "gas", n: "Хий", opts: [["ar", "Аргон Ar (40)"], ["he", "Гели He (4)"], ["ne", "Неон Ne (20)"], ["xe", "Ксенон Xe (131)"]], v: "ar" },
      { k: "n", n: "Хийн хэмжээ n", u: "моль", min: 0.05, max: 1, step: 0.01, v: 0.32 },
      { k: "Tw", n: "Хананы температур θ_хана", u: "°C", min: -100, max: 700, step: 5, v: 25 },
      { k: "wall", n: "Хана", opts: [["iso", "Дулаан солилцох (изотерм)"], ["adi", "Толин (адиабат)"]], v: "iso" },
      { k: "h", n: "Камерын өндөр", u: "см", min: 6, max: 40, step: 0.5, v: 20 },
      { k: "lam", n: "Чөлөөт гүйлт λ/L (≥ 5 — мөргөлдөөнгүй)", min: 0.02, max: 5, step: 0.02, v: 0.1 },
      { k: "cv", n: "График", opts: [["hist", "Хурдны тархалт"], ["pv", "P–V диаграмм"], ["pt", "P–θ (изохор)"]], v: "hist" },
      { k: "th", n: "CO₂-ийн температур θ", u: "°C", min: 0, max: 50, step: 0.5, v: 20 },
      { k: "vm", n: "CO₂ мольт эзлэхүүн v", u: "см³/моль", min: 70, max: 700, step: 5, v: 400 },
    ],
    actions: [{ k: "go", n: "Шахах (V → ½V)", pri: true, icon: "play" }, { k: "exp", n: "Тэлэх (V → 2V)", icon: "maximize" }, { k: "rec", n: "Хэмжилт бүртгэх", icon: "rec" }, { k: "zero", n: "Абсолют тэгийг тооцох", icon: "trend" }, { k: "init", n: "Тэнцвэргүй эхлэл (нэг хурд)", icon: "shuffle" }],
    chart: { x: "v, м/с", y: "f(v), с/м", type: "line", series: [{ n: "Симуляц" }, { n: "Максвелл–Больцман" }] },
    cols: COLS.kin,
    view: { pos: [0.6, 6.4, 10.5], target: [-0.4, 2.0, 0] },
    reset() { seed = newSeed(); pv = []; pt = []; vdwPts = []; X.result(null); setEx(pickK(P.ex, COLS, "kin")); },
    onParam(k, v) {
      if (k === "ex") { setEx(pickK(v, COLS, "kin")); return; }
      if (ex === "kin") {
        if (k === "gas") { init(false); if (P.cv === "hist") histo(); }
        else if (k === "h" && !up) { Ht = clamp(+v / 100, HMIN, HMAX); up = (Ht - H) / (10 * TS * 0.25); if (Math.abs(Ht - H) < 1e-5) up = 0; }
        else if (k === "cv" || k === "wall") chart();
        if (["Tw", "gas", "n", "wall", "h"].includes(k)) npw = ipw = 0;
      } else if (k === "th" || k === "vm") { if (k === "vm" && sweep < 0) vS = clamp(+v, 70, 700); arrange(); vdwCurve(); }
      dirty = true;
    },
    onAction(k) {
      if (ex === "vdw") { if (k === "go" && sweep < 0) { sweep = 0; vS = 700; vdwPts = []; X.plotSet(0, []); X.act("go", { on: true }); } return; }
      if (k === "go") procStart(0.5); else if (k === "exp") procStart(2);
      else if (k === "init") { init(true); X.setParam("cv", "hist"); chart(); X.step(0); }
      else if (k === "rec") {
        const [pm1, U] = Pm(); if (!Number.isFinite(pm1)) { X.note("Даралтын дундаж хараахан бэлэн биш — 1–2 с хүлээ", true); return; }
        const pid = Pid(); X.row([proc || (P.wall === "iso" ? "Тэнцвэр (изотерм хана)" : "Адиабат"), +(LX * LZ * H * 1e3).toFixed(3), +P.Tw, +Tk.toFixed(1), pm(pm1 / 1e3, U / 1e3), +(pid / 1e3).toFixed(2), +(pm1 / pid).toFixed(4)]);
        if (!pt.length) ptH = H; if (Math.abs(H - ptH) < 1e-3) { pt.push([+P.Tw, +(pm1 / 1e3).toFixed(3)]); if (pt.length > 40) pt.shift(); if (P.cv === "pt") X.plotSet(0, pt); } else X.note("P–θ шулуунд зөвхөн анхны эзлэхүүнтэй цэгийг авна (изохор)");
        X.step(1); X.result(`<b>Хэмжилт:</b> P = ${pm(pm1 / 1e3, U / 1e3)} кПа (хананы импульс, ${Math.min(npw, pw.length)} цонхны дундаж, k = 2), nRT/V = ${nf(pid / 1e3, 2)} кПа → PV/(nRT) = ${nf(pm1 / pid, 4)}. ${enTxt(En(pm1, U, pid))} (идеал хий).`);
      } else if (k === "zero") {
        const f = lfit(pt); if (!f || pt.length < 3) { X.note("Тогтмол эзлэхүүнд (20 см) 3-аас доошгүй θ_хана-д «Хэмжилт бүртгэх» хий", true); return; }
        const t0 = -f.a / f.b, u0 = f.u(t0) / Math.abs(f.b), U0 = u0 * tq(f.n - 2);
        X.setParam("cv", "pt"); chart(); X.plotSet(1, seg([+t0.toFixed(2), 0], [750, +(f.a + f.b * 750).toFixed(3)])); X.step(4);
        X.result(`<b>Изохор хийн термометр:</b> P = ${nf(f.a, 3)} + ${nf(f.b, 5)}·θ кПа (n = ${f.n}, r² = ${nf(f.r2, 5)}) → P = 0 үед θ₀ = ${pm(t0, U0)} °C (k = t₉₅). ${enTxt(En(t0, U0, -273.15))} (−273.15 °C). Даралтын дундажлах хугацааг уртасгавал U буурна.`);
      }
      dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); th += dt;
      if (ex === "vdw" && sweep >= 0) {
        sweep += dt / 8; vS = 700 * Math.pow(70 / 700, Math.min(1, sweep)); const T = +P.th + 273.15, st = vdwState(vS * 1e-6, T);
        tw += dt; if (tw > 0.12) { tw = 0; const pmeas = st.p * (1 + 0.002 * r.g()) + 4e3 * r.g(); vdwPts.push([+vS.toFixed(1), +(pmeas / 1e6).toFixed(4)]); X.plot(0, +vS.toFixed(1), +(pmeas / 1e6).toFixed(4)); }
        setPhase(st, clamp(HMAX * vS / 700, HMIN * 0.6, HMAX));
        if (sweep >= 1) sweepEnd();
      }
      const h = dt * TS * (ex === "vdw" ? 0.3 : 1); if (h > 0) step(h);
      if (ex === "kin") { Tk = kinT(); tw += dt; if (tw >= 0.5) { tw = 0; const p = J * wgt() / (area() * tr); if (Number.isFinite(p) && tr > 0) { pw[ipw] = p; ipw = (ipw + 1) % pw.length; npw++; if (up) { pv.push([+(LX * LZ * H * 1e3).toFixed(4), +(p / 1e3).toFixed(3)]); if (P.cv === "pv") X.plot(0, pv[pv.length - 1][0], pv[pv.length - 1][1]); if (pv.length > 300) pv.shift(); } } J = 0; tr = 0; if (P.cv === "hist") histo(); }
        if (up) npw = ipw = 0; }
      paint(); dirty = true; if (g5(dt)) drawScr();
    },
    read() {
      if (ex === "vdw") { const st = lastSat || {}; return [["θ", +P.th, "°C"], ["v", nf(vS, 1), "см³/моль"], ["P", nf((st.p || 0) / 1e6, 3), "МПа"], ["x_шингэн", nf(st.xl || 0, 2)], ["T_c (VdW)", nf(TCV - 273.15, 2), "°C"]]; }
      const [pm1, U] = Pm(); return [["V", nf(LX * LZ * H * 1e3, 3), "л"], ["T_кин", nf(Tk, 1), "К"], ["P (хана)", Number.isFinite(pm1) ? pm(pm1 / 1e3, U / 1e3) : "—", "кПа"], ["nRT/V", nf(Pid() / 1e3, 2), "кПа"], ["v_p (онол)", nf(vp(Tk), 0), "м/с"], ["Бөөм", N]];
    },
    busy: () => !!up || sweep >= 0,
    snap: () => ({ seed, ex, H, ptH, pt: pt.slice(-40) }),
    load(s) {
      if (!s || typeof s !== "object") return; const ns = (+s.seed >>> 0) || seed, e2 = pickK(s.ex, COLS, ex);
      if (Array.isArray(s.pt)) pt = s.pt.slice(-40).filter((q) => Array.isArray(q) && Number.isFinite(+q[0]) && Number.isFinite(+q[1])).map((q) => [+q[0], +q[1]]);
      if (ns !== seed || e2 !== ex) { seed = ns; setEx(e2); }
      if (Array.isArray(s.pt) && s.pt.length) ptH = num(s.ptH, HMIN, HMAX, H);
      if (ex === "kin" && !up) { const h2 = num(s.H, HMIN, HMAX, H); if (Math.abs(h2 - H) > 1e-3) { const f = h2 / H; H = h2; for (let i = 0; i < N; i++) py[i] = clamp(py[i] * f, 0, H); } }
      dirty = true;
    },
    dispose() { satCache.clear(); },
  };
  return I;
};

/* ======================= em — электролитийн ванн, Гельмгольцын ороомог, e/m ======================= */
M.em = (X) => {
  const P = X.p, TX = -4.4, TZ = 0.7, TW = 0.3, TH = 0.2, AE = 0.005, CX = 2.7, CY = 2.0, CZ = 0.4, RC = 0.15, NT = 130, EMR = 1.75882001076e11, BEH = 20.9e-6;
  const ELC = { dip: "Хоёр бортого (диполь)", rp: "Бортого — хавтан", cx: "Коаксиал (бортого — цагираг)" };
  const COILS = { hh: "Гельмгольцын хос", one: "Нэг ороомог", ah: "Эсрэг хос (градиент)" }, ORI = { n: [1, "хойд"], s: [-1, "урд"], ew: [0, "зүүн–баруун"] };
  const COLS = { tank: ["Электрод", "x, мм", "y, мм", "V, В", "V_онол, В", "|E|, В/м", "|E|_онол, В/м"], helm: ["Ороомог", "d/R", "z, мм", "B, мТл", "B_онол, мТл", "Зөрүү, %"], em: ["U, В", "I, А", "Тэнхлэг", "2r (тэмдэг), см", "B, мТл", "e/m, 10¹¹ Кл/кг"] };
  const keep = {}, g8 = gate(8), ptr = { e: null, rc: new T.Raycaster() }, hp = (e) => { ptr.e = { clientX: e.clientX, clientY: e.clientY }; };
  addEventListener("pointerdown", hp, true);
  let seed = 1, r = rng(1), ex = "tank", src = [], nrm = [0, 1], dirty = true, mapDirty = true, Ho = 0, zeroed = false, scan = -1, scanT = 0, hall = [], emPts = [], cont = [];
  // ---------- 3D: электролитийн ванн 300 × 200 мм ----------
  X.add(X.box(TW * 10 + 0.16, 0.06, TH * 10 + 0.16, "#1f2937"), TX, 0, TZ);
  for (const [w, d, x, z] of [[TW * 10 + 0.16, 0.08, 0, TH * 5 + 0.04], [TW * 10 + 0.16, 0.08, 0, -TH * 5 - 0.04], [0.08, TH * 10, TW * 5 + 0.04, 0], [0.08, TH * 10, -TW * 5 - 0.04, 0]]) X.add(X.box(w, 0.3, d, own(X, "#cbd5e1", { op: 0.5 })), TX + x, 0.06, TZ + z);
  const [wcv, wc] = canvas(600, 400), wtex = ctex(wcv), [mcv, mc] = canvas(300, 200), mimg = mc.createImageData(300, 200), cmap = pal(X, HEAT, 32);
  const water = new T.Mesh(new T.PlaneGeometry(TW * 10, TH * 10), new T.MeshStandardMaterial({ map: wtex, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.92 })); water.rotation.x = -Math.PI / 2; water.position.set(TX, 0.2, TZ); X.g.add(water);
  const elG = new T.Group(); X.g.add(elG); const elM = own(X, "#b45309", { m: 0.85, r: 0.3 });
  const probe = new T.Group(); X.g.add(probe); { const t = X.cyl(0.015, 0.015, 0.7, "#e5e7eb", { m: 0.9 }); probe.add(t); const h = X.cyl(0.06, 0.06, 0.5, "#dc2626"); h.position.y = 0.7; probe.add(h); }
  X.tag(water, "Ваннд дарж датчикийг шилжүүл (эсвэл x, y гулсуур)", () => { if (!ptr.e) return; const ry = X.ray(ptr.e); if (!ry) return; ptr.rc.ray.copy(ry); const hit = ptr.rc.intersectObject(water, false)[0]; if (!hit) return; X.setParam("px", Math.round(clamp((hit.point.x - TX) * 100, -145, 145))); X.setParam("py", Math.round(clamp(-(hit.point.z - TZ) * 100, -95, 95))); I.onParam("px"); });
  X.tag(probe, "Хос датчик (зай 5 мм) — V ба E = −ΔV/Δs");
  const gen = X.box(0.9, 0.45, 0.6, "#334155"); X.add(gen, TX - 1.2, 0, TZ - 1.6); X.tag(gen, "Функц үүсгэгч 1 кГц, 10 В (хувьсах гүйдэл — электродын туйлшралаас сэргийлнэ)");
  // ---------- Гельмгольцын ороомог, Холлын датчик, нарийн цацрагийн туба ----------
  const coils = [0, 1].map(() => { const g = new T.Group(); const t = new T.Mesh(new T.TorusGeometry(RC * 10, 0.11, 12, 64), own(X, "#b45309", { m: 0.7, r: 0.35 })); t.rotation.y = Math.PI / 2; g.add(t); const leg = X.box(0.12, CY - RC * 10, 0.4, "#1f2937"); leg.position.y = -CY; g.add(leg); X.g.add(g); X.tag(t, `Ороомог N = ${NT}, R = 150 мм`); return g; });
  const rail = X.box(5.6, 0.05, 0.12, "#64748b", { m: 0.6 }); X.add(rail, CX, CY - 0.03, CZ); const hpb = X.box(0.5, 0.08, 0.08, "#0f766e"); X.g.add(hpb); X.tag(hpb, "Холлын датчик (тэнхлэгийн), 0.001 мТл");
  const tubeG = new T.Group(); tubeG.position.set(CX, CY, CZ); X.g.add(tubeG);
  const bulb = X.sphere(0.8, own(X, "#e0f2fe", { op: 0.14 }), { seg: 32 }); tubeG.add(bulb); X.tag(bulb, "Нарийн цацрагийн туба Ø160 мм (He 0.1 Па)");
  const neck = X.cyl(0.18, 0.18, 1.0, own(X, "#e0f2fe", { op: 0.2 })); neck.position.y = -1.75; tubeG.add(neck);
  const gun = X.cyl(0.05, 0.05, 0.22, "#94a3b8", { m: 0.8 }); gun.rotation.x = Math.PI / 2; gun.position.set(0, -0.55, -0.22); tubeG.add(gun);
  const lad = X.box(0.01, 1.0, 0.02, "#fde68a"); lad.position.set(0.02, -0.55, 0); tubeG.add(lad);
  for (const dcm of [4, 6, 8, 10]) { const mk = X.box(0.06, 0.012, 0.06, "#fde68a"); mk.position.set(0.02, -0.55 + dcm / 10, 0); tubeG.add(mk); }
  const bc = cloud(X, 180, 0.06, { add: true, parent: tubeG }); { const c = X.col("#5eead4"); for (let i = 0; i < 180; i++) { bc.col[i * 3] = c.r; bc.col[i * 3 + 1] = c.g; bc.col[i * 3 + 2] = c.b; } }
  const scr = mon(X, 3.0, 1.6, 0.9, { at: [-0.6, 0, -2.4] }).scr; X.tag(scr.mesh, "Вольтметр / тесламетр / тэжээлийн блок");

  // ---------- ванны орон: шугаман цэнэгүүд + дүрс (хананы нөхцөл) ----------
  const phi = (x, y) => { let s = 0; for (const q of src) s -= q[2] * Math.log(Math.max(1e-6, Math.hypot(x - q[0], y - q[1]))); return s; };
  function build() {
    const c = pickK(P.el, ELC, "dip"), d = +P.de / 1e3, imgs = !!P.wall; src = []; let e1, e2;
    const add = (x, y, q, walls) => { src.push([x, y, q]); if (!imgs || !walls) return; src.push([-TW - x, y, q], [TW - x, y, q]); if (walls > 1) src.push([x, -TH - y, q], [x, TH - y, q]); };
    if (c === "dip") { add(-d / 2, 0, 1, 2); add(d / 2, 0, -1, 2); e1 = [-d / 2 + AE, 0]; e2 = [d / 2 - AE, 0]; }
    else if (c === "rp") { const yp = -0.07, yr = Math.min(yp + d, 0.09); add(0, yr, 1, 1); add(0, 2 * yp - yr, -1, 1); e1 = [0, yr - AE]; e2 = [0, yp]; }
    else { src = []; e1 = e2 = null; }
    nrm = e1 ? [phi(e1[0], e1[1]), phi(e2[0], e2[1])] : [0, 1]; mapDirty = true; contour();
  }
  const RO = 0.085;
  function Vt(x, y) {
    const V0 = +P.V0, c = pickK(P.el, ELC, "dip");
    if (c === "cx") { const rr = Math.hypot(x, y); return rr <= AE ? V0 : rr >= RO ? 0 : V0 * Math.log(RO / rr) / Math.log(RO / AE); }
    if (c === "rp" && y < -0.07) return 0;
    return clamp(V0 * (phi(x, y) - nrm[1]) / (nrm[0] - nrm[1]), 0, V0);
  }
  const Et = (x, y) => { const h = 2.5e-4; return [-(Vt(x + h, y) - Vt(x - h, y)) / (2 * h), -(Vt(x, y + h) - Vt(x, y - h)) / (2 * h)]; };
  function contour() {
    const L = +P.lev, pts = []; for (let j = 0; j <= 50; j++) { const y = -TH / 2 + TH * j / 50; let pv = Vt(-TW / 2, y) - L;
      for (let i = 1; i <= 150; i++) { const x = -TW / 2 + TW * i / 150, v = Vt(x, y) - L; if (pv * v < 0 && pts.length < 400) { let a = x - TW / 150, b = x; for (let k = 0; k < 18; k++) { const mm = 0.5 * (a + b); if ((Vt(a, y) - L) * (Vt(mm, y) - L) <= 0) b = mm; else a = mm; } pts.push([+(a * 1e3).toFixed(1), +(y * 1e3).toFixed(1)]); } pv = v; } }
    cont = pts;
  }
  function drawWater() {
    mapDirty = false; const c = wc, W = 600, H = 400, s = 2, theo = !!P.map, V0 = +P.V0;
    if (theo) { const img = mimg, cm = cmap; for (let j = 0; j < H / 2; j++) for (let i = 0; i < W / 2; i++) { const x = (i + 0.5) / (W / 2) * TW - TW / 2, y = TH / 2 - (j + 0.5) / (H / 2) * TH, v = Vt(x, y) / V0, band = Math.abs(((v * 10) % 1 + 1) % 1 - 0.5) > 0.46;
        const k = (j * W / 2 + i) * 4, cc = cm(v); img.data[k] = band ? 20 : 255 * Math.pow(cc.r, 1 / 2.2); img.data[k + 1] = band ? 20 : 255 * Math.pow(cc.g, 1 / 2.2); img.data[k + 2] = band ? 30 : 255 * Math.pow(cc.b, 1 / 2.2); img.data[k + 3] = 255; }
      mc.putImageData(img, 0, 0); c.imageSmoothingEnabled = true; c.drawImage(mcv, 0, 0, W, H); }
    else { c.fillStyle = "#e0f2fe"; c.fillRect(0, 0, W, H); c.strokeStyle = "rgba(14,116,144,.25)"; c.lineWidth = 1; for (let x = 0; x <= 300; x += 10) { c.beginPath(); c.moveTo(x * s, 0); c.lineTo(x * s, H); c.stroke(); } for (let y = 0; y <= 200; y += 10) { c.beginPath(); c.moveTo(0, y * s); c.lineTo(W, y * s); c.stroke(); }
      c.strokeStyle = "rgba(14,116,144,.6)"; c.lineWidth = 2; c.beginPath(); c.moveTo(W / 2, 0); c.lineTo(W / 2, H); c.moveTo(0, H / 2); c.lineTo(W, H / 2); c.stroke(); }
    const mx = (x) => (x / 1e3 + TW / 2) / TW * W, my = (y) => (TH / 2 - y / 1e3) / TH * H;
    for (const q of X.rows) if (ex === "tank" && typeof q[1] === "number") { c.fillStyle = "#dc2626"; c.beginPath(); c.arc(mx(q[1]), my(q[2]), 5, 0, TAU); c.fill(); }
    wtex.needsUpdate = true;
  }
  function placeEl() {
    while (elG.children.length) { const o = elG.children.pop(); o.geometry.dispose(); }
    const c = pickK(P.el, ELC, "dip"), d = +P.de / 1e3, at = (x, y) => [TX + x * 10, TZ - y * 10];
    const rod = (x, y) => { const m = new T.Mesh(new T.CylinderGeometry(AE * 10, AE * 10, 0.6, 16).translate(0, 0.3, 0), elM); const p = at(x, y); m.position.set(p[0], 0.06, p[1]); elG.add(m); };
    if (c === "dip") { rod(-d / 2, 0); rod(d / 2, 0); } else if (c === "rp") { rod(0, Math.min(-0.07 + d, 0.09)); const pl = new T.Mesh(new T.BoxGeometry(TW * 10 - 0.1, 0.5, 0.03).translate(0, 0.25, 0), elM); const p = at(0, -0.07); pl.position.set(p[0], 0.06, p[1]); elG.add(pl); }
    else { rod(0, 0); const ring = new T.Mesh(new T.CylinderGeometry(RO * 10, RO * 10, 0.4, 64, 1, true).translate(0, 0.2, 0), elM); const p = at(0, 0); ring.position.set(p[0], 0.06, p[1]); elG.add(ring); }
  }
  // ---------- ороомог ----------
  const kind = () => pickK(P.coil, COILS, "hh"), sep = () => +P.dr * RC;
  function Bz(z, I) { const R2 = RC * RC, f = (zc) => MU0 * NT * I * R2 / (2 * Math.pow(R2 + (z - zc) ** 2, 1.5)), k = kind(), d = sep(); return k === "one" ? f(0) : k === "ah" ? f(-d / 2) - f(d / 2) : f(-d / 2) + f(d / 2); }
  const hallRead = (z) => { const B = Bz(z, +P.I) + (zeroed ? 0 : Ho), v = B * 1e3 + 0.002 * r.g(); return Math.round(v * 1e3) / 1e3; };
  function scanEnd() {
    scan = -1; X.act("go", { on: false }); const pts = hall.slice(), k = kind(); if (pts.length < 10) return;
    const B0 = Bz(0, +P.I) * 1e3, m0 = pts.reduce((a, q) => Math.abs(q[0]) < Math.abs(a[0]) ? q : a, pts[0]);
    const width = (arr) => { let w = 0; for (const q of arr) if (Math.abs(q[1] / m0[1] - 1) <= 0.01) w = Math.max(w, Math.abs(q[0])); return 2 * w; };
    let wt = 0; for (let z = 0; z <= 0.25; z += 0.001) { if (Math.abs(Bz(z, +P.I) / Bz(0, +P.I) - 1) > 0.01) break; wt = z; }
    const Ub = Math.hypot(0.01 * B0, 0.005 * B0, 0.004) * 2, en = En(m0[1], Ub, B0);
    X.step(2); if (k === "hh" && Math.abs(+P.dr - 1) < 0.01) X.step(3);
    X.result(k === "ah" ? `<b>Эсрэг хос:</b> төвд B ≈ ${nf(m0[1], 3)} мТл, градиент dB/dz ≈ ${nf((Bz(0.01, +P.I) - Bz(-0.01, +P.I)) / 0.02 * 1e3, 2)} мТл/м (онол) — соронзон-оптик хавх, градиент ороомгийн зарчим. d = √3·R үед градиент хамгийн жигд.`
      : `<b>Сканнер (${COILS[k]}, d/R = ${+P.dr}):</b> төвд B₀ = ${nf(m0[1], 3)} мТл, онол (4/5)<sup>3/2</sup>μ₀NI/R ${k === "hh" ? "" : "томьёогоор "}= ${nf(B0, 3)} мТл; ${enTxt(en)}${zeroed ? "" : " — датчикийг I = 0 үед <b>тэглээгүй</b> (Дэлхийн орон + Холлын офсет)"}. ±1 % жигд муж: хэмжсэн ≈ ${nf(width(pts), 0)} мм, онол ${nf(2 * wt * 1e3, 0)} мм.`);
  }
  // ---------- нарийн цацраг ----------
  const kB = Math.pow(0.8, 1.5) * MU0 * NT / RC, Bax = () => kB * +P.Ie + ORI[pickK(P.ori, ORI, "n")][0] * BEH;
  const rTrue = () => Math.sqrt(2 * +P.U / EMR) / Math.max(1e-9, Bax());
  function beamPts() {
    const rr = rTrue() * 10, gy = -0.55; let k = 0;
    for (let i = 0; i < 180; i++) { const a = i / 179 * TAU * 0.98, y = gy + rr - rr * Math.cos(a), z = rr * Math.sin(a); if (y * y + z * z > 0.6 || (i > 2 && z < -0.02 && y < gy + 0.08)) break; bc.pos[k * 3] = 0; bc.pos[k * 3 + 1] = y; bc.pos[k * 3 + 2] = z; k++; }
    bc.upd(k);
  }
  function emFit() {
    const sets = {}; for (const q of emPts) (sets[q[2]] = sets[q[2]] || []).push(q);
    const one = (a) => { let sxy = 0, sxx = 0; for (const q of a) { sxy += q[0] * q[1]; sxx += q[0] * q[0]; } const b = sxy / sxx; let ss = 0; for (const q of a) ss += (q[1] - b * q[0]) ** 2; return { b, u: a.length > 1 ? Math.sqrt(ss / (a.length - 1) / sxx) : b * 0.03, n: a.length }; };
    const res = Object.keys(sets).filter((k) => sets[k].length >= 2).map((k) => [k, one(sets[k])]); if (!res.length) { X.note("Нэг тэнхлэгийн чиглэлд 2-оос доошгүй хэмжилт хэрэгтэй", true); return; }
    const all = one(emPts), ns = res.find((q) => q[0] === "n"), ss = res.find((q) => q[0] === "s"), avg = ns && ss ? (ns[1].b + ss[1].b) / 2 : null, ua = ns && ss ? Math.hypot(ns[1].u, ss[1].u) / 2 : null;
    const best = avg != null ? [avg, ua] : [all.b, all.u], U = 2 * Math.hypot(best[1], best[0] * 0.012), en = En(best[0], U, EMR);
    X.step(5); X.plotSet(1, seg([0, 0], [Math.max(...emPts.map((q) => q[0])) * 1.05, Math.max(...emPts.map((q) => q[0])) * 1.05 * best[0]]));
    X.result(`<b>e/m:</b> ${res.map(([k, f]) => `тэнхлэг ${ORI[k][1]}: ${nf(f.b / 1e11, 4)}·10¹¹ (n = ${f.n})`).join("; ")}. ${avg != null ? "Хойд/урд чиглэлийн дундаж Дэлхийн орны нөлөөг арилгана: " : ""}<b>e/m = ${pm(best[0] / 1e11, U / 1e11)}·10¹¹ Кл/кг</b> (k = 2, ороомгийн геометрийн 1.2 % орсон); CODATA 2018: 1.75882·10¹¹. ${enTxt(en)}.`);
  }
  // ---------- харагдац, дэлгэц ----------
  function layout() {
    const tank = ex === "tank", hh = ex === "helm", d = (hh ? sep() : RC) * 10;
    const one = hh && kind() === "one"; coils[0].position.set(one ? CX : CX - d / 2, CY, CZ); coils[1].position.set(CX + d / 2, CY, CZ); coils[1].visible = !one;
    rail.visible = hpb.visible = hh; tubeG.visible = ex === "em"; probe.visible = tank;
    const o = ORI[pickK(P.ori, ORI, "n")][0]; coils.forEach((c) => (c.rotation.y = 0)); tubeG.rotation.y = 0; if (ex === "em" && o < 0) { tubeG.rotation.y = Math.PI; }
    if (tank) X.look([TX, 0.3, TZ], 6.5); else X.look([CX, CY - 0.3, CZ], hh ? 9 : 6);
  }
  function chart() {
    if (ex === "tank") { X.chartCfg({ x: "x, мм", y: "y, мм", type: "scatter", series: [{ n: "Хэмжсэн цэг", c: "#dc2626" }, { n: `Онол: V = ${+P.lev} В`, c: "#94a3b8" }], lines: [], xr: [-150, 150], yr: [-100, 100], logy: false }); X.plotSet(0, X.rows.filter((q) => typeof q[1] === "number").map((q) => [q[1], q[2]])); X.plotSet(1, cont); }
    else if (ex === "helm") { X.chartCfg({ x: "z, мм", y: "B, мТл", type: "line", series: [{ n: "Холлын датчик", c: "#dc2626" }, { n: "Био–Савар", c: "#2563eb" }], lines: [], xr: [-250, 250], yr: null, logy: false }); X.plotSet(0, hall.map((q) => [q[0], q[1]])); theoB(); }
    else { X.chartCfg({ x: "B²r²/2, Т²·м²", y: "U, В", type: "scatter", series: [{ n: "Хэмжсэн", c: "#0f766e" }, { n: "Шулуун (налалт = e/m)", c: "#0f172a" }], lines: [], xr: null, yr: null, logy: false }); X.plotSet(0, emPts.map((q) => [q[0], q[1]])); }
  }
  function theoB() { const a = []; for (let z = -250; z <= 250; z += 10) a.push([z, +(Bz(z / 1e3, +P.I) * 1e3).toFixed(4)]); X.plotSet(1, a); }
  function draw() {
    const pp = [TX + +P.px / 100, TZ - +P.py / 100]; probe.position.set(pp[0], 0.18, pp[1]); hpb.position.set(CX + +P.zp / 100, CY - 0.04, CZ);
    if (mapDirty) drawWater();
  }
  function drawScr() {
    dirty = false;
    scr.set((c, W, H) => {
      if (ex === "tank") {
        const x = +P.px / 1e3, y = +P.py / 1e3, v = Vt(x, y), e = Et(x, y);
        txt(c, `ВАНН · ${ELC[pickK(P.el, ELC, "dip")]} · ${+P.V0} В, 1 кГц`, 22, 32, { f: F(24, 800), c: "#93c5fd" });
        txt(c, `x = ${+P.px} мм   y = ${+P.py} мм`, 22, 84, { f: F(24, 700), c: "#cbd5e1" });
        txt(c, `V = ${nf(v, 3)} В`, 22, 148, { f: F(46, 800), c: Math.abs(v - +P.lev) < 0.05 ? "#86efac" : "#f8fafc" });
        txt(c, `Зорилт ${+P.lev} В · |E| ≈ ${nf(Math.hypot(e[0], e[1]), 1)} В/м`, 22, 212, { f: F(22, 600), c: "#94a3b8" });
      } else if (ex === "helm") {
        txt(c, `ТЕСЛАМЕТР · ${COILS[kind()]} · I = ${nf(+P.I, 2)} А`, 22, 32, { f: F(24, 800), c: "#93c5fd" });
        txt(c, `z = ${+P.zp} мм`, 22, 84, { f: F(24, 700), c: "#cbd5e1" }); txt(c, `B = ${nf(hallRead(+P.zp / 1e3), 3)} мТл`, 22, 150, { f: F(46, 800), c: "#f8fafc" });
        txt(c, zeroed ? "Тэглэсэн (I = 0)" : "Тэглээгүй — офсет + Дэлхийн орон орно", 22, 214, { f: F(22, 600), c: zeroed ? "#86efac" : "#fca5a5" });
      } else {
        const rr = rTrue(), mk = +P.mark / 100;
        txt(c, `НАРИЙН ЦАЦРАГ · тэнхлэг ${ORI[pickK(P.ori, ORI, "n")][1]}`, 22, 32, { f: F(24, 800), c: "#5eead4" });
        txt(c, `U_a = ${+P.U} В   I = ${nf(+P.Ie, 3)} А   B = ${nf(kB * +P.Ie * 1e3, 3)} мТл`, 22, 88, { f: F(24, 700), c: "#f8fafc" });
        const dd = (2 * rr - mk) * 1e3; txt(c, `Цацрагийн 2r ба тэмдэг ${+P.mark} см: ${Math.abs(dd) < 1 ? "давхцаж байна" : dd > 0 ? `${nf(dd, 0)} мм гадуур` : `${nf(-dd, 0)} мм дотуур`}`, 22, 150, { f: F(24, 700), c: Math.abs(dd) < 1 ? "#86efac" : "#fde68a" });
        txt(c, `Цэг: ${emPts.length}`, 22, 210, { f: F(22, 600), c: "#94a3b8" });
      }
    });
  }
  function setEx(to) {
    swapEx(X, I, keep, ex === to ? null : ex, to, COLS); ex = to; scan = -1;
    X.act("go", { n: ex === "tank" ? "E хэмжих (хос датчик)" : ex === "helm" ? "Тэнхлэгээр сканнердах" : "Тэмдэгт тааруулах (I)", on: false });
    X.act("zero", { disabled: ex !== "helm" }); X.act("fit", { disabled: ex !== "em" });
    layout(); chart(); mapDirty = true; dirty = true; if (ex === "em") beamPts();
  }

  const I = {
    title: "Цахилгаан ба соронзон орон: электролитийн ваннд эквипотенциал зураглал, Гельмгольцын ороомгийн B(z), e/m",
    goal: "Хувьсах гүйдлийн <b>электролитийн ваннд</b> датчикаар эквипотенциал цэгүүдийг олж, хос датчикаар <b>E = −ΔV/Δs</b>-ийг хэмжин дүрсийн аргын аналитик оронтой харьцуулах; <b>Холлын датчикаар</b> Гельмгольцын хосын B(z)-ийг сканнердаж, Био–Саварын хуультай, жигд мужийн өргөнтэй тулгах; <b>нарийн цацрагийн тубагаар</b> e/m-ийг Дэлхийн соронзон орны засвартайгаар тодорхойлох.",
    kit: ["Электролитийн ванн 300 × 200 мм (усны давхарга 10 мм), гуулин электрод", "Функц үүсгэгч 1 кГц, 0–12 В; хос датчик (5 мм), дижитал вольтметр", "Гельмгольцын ороомог 2 × 130 ороодос, R = 150 мм; тэжээл 0–3 А", "Холлын тесламетр (тэнхлэгийн датчик), шугаман рельс", "Нарийн цацрагийн туба (He 0.1 Па), хурдасгах хүчдэл 150–300 В"],
    theory: "<p><b>Электролитийн ванн:</b> жигд дамжуулагч орчинд гүйдлийн нягт j = σE, ∇·j = 0 ⇒ ∇²V = 0 — электростатиктай ижил тэгшитгэл, тиймээс ваннд хэмжсэн потенциал вакуум дахь цэнэгийн системийн оронтой адил. Хоёр бортого (2D шугаман цэнэг): V ∝ ln(r₂/r₁); бортого–хавтан: дүрсийн арга (хавтангийн цаана −λ); коаксиал V = V₀·ln(R/r)/ln(R/a). Тусгаарлагч хана E_n = 0 нөхцөлтэй — ижил тэмдэгтэй дүрсээр (хананы нөлөө). E = −∇V ≈ −ΔV/Δs (хос датчик, Δs = 5 мм).</p>" +
      "<p><b>Био–Савар:</b> ороомгийн тэнхлэг дээр B(z) = μ₀NIR²/[2(R² + z²)<sup>3/2</sup>]. Хос d = R үед d²B/dz² = 0 (Гельмгольц), төвд B = (4/5)<sup>3/2</sup>·μ₀NI/R; эсрэг гүйдэлтэй хос (d = √3R) — жигд градиент. Холлын датчикийг I = 0 үед тэглэж Дэлхийн орон (Улаанбаатарт хэвтээ байгуулагч ≈ 21 мкТл, сургалтын утга) ба офсетыг хасна.</p>" +
      "<p><b>e/m:</b> eU = ½mv², evB = mv²/r ⇒ <b>e/m = 2U/(B²r²)</b>; U-г B²r²/2-ын функцээр зурвал налалт = e/m. Ороомгийн тэнхлэгийг хойд ба урд зүг рүү эргүүлж хэмжээд дундажлавал Дэлхийн орны тэнхлэгийн байгуулагч (B = B_ор ± B_E) нөлөөгүй болно. Лавлах: CODATA 2018, e/m = 1.75882001076·10¹¹ Кл/кг.</p>",
    safety: "Нарийн цацрагийн тубад 300 В хүртэл хүчдэл — залгаас, утсыг тэжээл унтраасан үед л сольж, хамгаалалтын (4 мм) залгуур хэрэглэ; шилэн бөмбөлгийг цохиж, хурдан халааж болохгүй (вакуум — дэлбэрэх аюул). Ороомгийн гүйдлийг 3 А-аас хэтрүүлэхгүй (халалт). Ванны усыг цахилгаан тэжээлээс тусгаарласан трансформатороор тэжээнэ; нойтон гараар залгаас бүү барь.",
    steps: ["Ваннд нэг түвшний эквипотенциал цэгүүдийг (≥ 8) олж бүртгэнэ", "Хос датчикаар E-г хэмжиж онолын градиенттэй харьцуулна", "Холлын датчикийг I = 0 үед тэглээд B(z)-ийг сканнердана", "d = R (Гельмгольц) ба өөр d-д жигд мужийг харьцуулна", "Тэмдэг бүрт гүйдлийг тааруулж U, I-г бүртгэнэ (хоёр чиглэлд)", "U–B²r²/2 шулуунаас e/m-ийг тооцож CODATA-тай харьцуулна"],
    params: [
      { k: "ex", n: "Туршилт", opts: [["tank", "Электролитийн ванн"], ["helm", "Гельмгольцын ороомог B(z)"], ["em", "Нарийн цацрагийн туба e/m"]], v: "tank" },
      { k: "el", n: "Электрод", opts: Object.entries(ELC), v: "dip" },
      { k: "de", n: "Электродын зай / өндөр", u: "мм", min: 40, max: 200, step: 5, v: 120 },
      { k: "V0", n: "Хүчдэл V₀ (RMS)", u: "В", min: 2, max: 12, step: 1, v: 10 },
      { k: "lev", n: "Зорилтот түвшин", u: "В", min: 0.5, max: 11.5, step: 0.5, v: 3 },
      { k: "px", n: "Датчик x", u: "мм", min: -145, max: 145, step: 1, v: -20 },
      { k: "py", n: "Датчик y", u: "мм", min: -95, max: 95, step: 1, v: 30 },
      { k: "wall", n: "Ванны хананы нөлөө", bool: true, v: true },
      { k: "map", n: "Онолын зураглал харуулах", bool: true, v: false },
      { k: "coil", n: "Ороомгийн холболт", opts: Object.entries(COILS), v: "hh" },
      { k: "dr", n: "Ороомгийн зай d/R", min: 0.5, max: 2, step: 0.05, v: 1 },
      { k: "I", n: "Ороомгийн гүйдэл I", u: "А", min: 0, max: 3, step: 0.05, v: 1.5 },
      { k: "zp", n: "Холлын датчик z", u: "мм", min: -250, max: 250, step: 5, v: 0 },
      { k: "U", n: "Хурдасгах хүчдэл U_a", u: "В", min: 150, max: 300, step: 5, v: 200 },
      { k: "Ie", n: "Туба: ороомгийн гүйдэл", u: "А", min: 0.5, max: 3, step: 0.005, v: 1.5 },
      { k: "mark", n: "Тэмдэг (диаметр)", opts: [[4, "4 см"], [6, "6 см"], [8, "8 см"], [10, "10 см"]], v: 8 },
      { k: "ori", n: "Ороомгийн тэнхлэгийн чиглэл", opts: [["n", "Хойд зүг"], ["s", "Урд зүг"], ["ew", "Зүүн–баруун"]], v: "n" },
    ],
    actions: [{ k: "rec", n: "Бүртгэх", pri: true, icon: "rec" }, { k: "go", n: "E хэмжих (хос датчик)", icon: "play" }, { k: "zero", n: "Датчикийг тэглэх (I = 0)", icon: "target" }, { k: "fit", n: "e/m тооцох", icon: "trend" }, { k: "new", n: "Шинэ seed", icon: "shuffle" }],
    chart: { x: "x, мм", y: "y, мм", type: "scatter", series: [{ n: "Хэмжсэн цэг" }, { n: "Онол" }] },
    cols: COLS.tank,
    view: { pos: [-1, 6.5, 10], target: [-1, 1, 0] },
    reset() { seed = newSeed(); r = rng(seed); Ho = (0.05 + 0.03 * r.g()) * 1e-3 + 0.008e-3; zeroed = false; hall = []; emPts = []; build(); placeEl(); X.result(null); setEx(pickK(P.ex, COLS, "tank")); },
    onParam(k) {
      if (k === "ex") { setEx(pickK(P.ex, COLS, "tank")); return; }
      if (["el", "de", "wall"].includes(k)) { build(); placeEl(); if (ex === "tank") chart(); }
      if (k === "lev" || k === "V0") { contour(); mapDirty = true; if (ex === "tank") chart(); }
      if (k === "map") mapDirty = true;
      if (["coil", "dr", "I"].includes(k)) { layout(); if (ex === "helm") theoB(); }
      if (["U", "Ie", "ori"].includes(k)) { layout(); beamPts(); }
      dirty = true;
    },
    onAction(k) {
      if (k === "new") { I.reset(); return; }
      if (ex === "tank" && (k === "rec" || k === "go")) {
        const x = +P.px / 1e3, y = +P.py / 1e3, v = Vt(x, y), e = Et(x, y), s = 0.005, n = () => 0.003 * r.g();
        const vm = v + n(), ex1 = -(Vt(x + s / 2, y) + n() - Vt(x - s / 2, y) - n()) / s, ey1 = -(Vt(x, y + s / 2) + n() - Vt(x, y - s / 2) - n()) / s;
        X.row([ELC[pickK(P.el, ELC, "dip")].split(" (")[0], +P.px, +P.py, +vm.toFixed(3), +v.toFixed(3), +Math.hypot(ex1, ey1).toFixed(1), +Math.hypot(e[0], e[1]).toFixed(1)]);
        X.plot(0, +P.px, +P.py); mapDirty = true; X.step(k === "go" ? 1 : 0);
        const lv = X.rows.filter((q) => typeof q[1] === "number" && Math.abs(q[3] - +P.lev) < 0.15);
        if (k === "go") X.result(`<b>Хос датчик:</b> |E| = ${nf(Math.hypot(ex1, ey1), 1)} В/м (онол ${nf(Math.hypot(e[0], e[1]), 1)} В/м), чиглэл ${nf(Math.atan2(ey1, ex1) / DEG, 0)}° (онол ${nf(Math.atan2(e[1], e[0]) / DEG, 0)}°). Δs = 5 мм тул u(E) ≈ √2·3 мВ/5 мм ≈ 0.85 В/м.`);
        else if (lv.length >= 8) { const dev = mean(lv.map((q) => Math.abs(q[3] - q[4]))); X.result(`<b>${+P.lev} В-ын эквипотенциал:</b> ${lv.length} цэг; датчикийн уншилт ба онолын V-ийн дундаж зөрүү ${nf(dev * 1e3, 1)} мВ. ${P.wall ? "Хананы дүрсийг тооцсон." : "Хананы нөлөөг тооцоогүй — ванны захад зөрүү өснө."}`); }
      } else if (ex === "helm") {
        if (k === "rec") { const z = +P.zp, b = hallRead(z / 1e3), bt = Bz(z / 1e3, +P.I) * 1e3; X.row([COILS[kind()], +P.dr, z, b, +bt.toFixed(4), Math.abs(bt) > 1e-3 ? +((b / bt - 1) * 100).toFixed(2) : "—"]); hall.push([z, b]); X.plot(0, z, b); X.step(2); }
        else if (k === "go") { scan = 0; scanT = 0; hall = []; X.plotSet(0, []); theoB(); X.act("go", { on: true }); }
        else if (k === "zero") { if (+P.I > 0.001) { X.note("Тэглэхийн өмнө ороомгийн гүйдлийг 0 болгов (I = 0) — дахин дар", true); X.setParam("I", 0); I.onParam("I"); return; } zeroed = true; X.note("Холлын датчик тэглэгдлээ: Дэлхийн орон ба офсет хасагдана"); }
      } else if (ex === "em") {
        if (k === "go") { const mk = +P.mark / 200, ob = ORI[pickK(P.ori, ORI, "n")][0] * BEH, Bn = Math.sqrt(2 * +P.U / EMR) / mk, Ie = clamp((Bn - ob) / kB * (1 + 0.004 * r.g()), 0.5, 3); X.setParam("Ie", +Ie.toFixed(3)); layout(); beamPts(); }
        else if (k === "rec") { const mk = +P.mark / 200, B = kB * +P.Ie, x = B * B * mk * mk / 2, em = +P.U / x; const o = pickK(P.ori, ORI, "n"); emPts.push([x, +P.U, o]); X.row([+P.U, +P.Ie, ORI[o][1], +P.mark, +(B * 1e3).toFixed(4), +(em / 1e11).toFixed(4)]); X.plot(0, x, +P.U); X.step(4); if (Math.abs(2 * rTrue() - 2 * mk) > 0.002) X.note("Цацраг тэмдэгтэй давхцаагүй байна — гүйдлийг тааруулаад бүртгэ (системийн алдаа орно)"); }
        else if (k === "fit") emFit();
      }
      dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (scan >= 0) { scanT += dt; if (scanT >= 0.12) { scanT = 0; const z = -250 + scan * 10; X.setParam("zp", z); const b = hallRead(z / 1e3); hall.push([z, b]); X.plot(0, z, b); if (z % 50 === 0) X.row([COILS[kind()], +P.dr, z, b, +(Bz(z / 1e3, +P.I) * 1e3).toFixed(4), Math.abs(Bz(z / 1e3, +P.I)) > 1e-6 ? +((b / (Bz(z / 1e3, +P.I) * 1e3) - 1) * 100).toFixed(2) : "—"]); scan++; if (z >= 250) scanEnd(); } dirty = true; }
      if (ex === "em") { const t = performance.now() / 1e3; bc.p.material.opacity = 0.75 + 0.15 * Math.sin(t * 7); }
      draw(); if (dirty && g8(dt)) drawScr();
    },
    read() {
      if (ex === "tank") { const x = +P.px / 1e3, y = +P.py / 1e3, e = Et(x, y); return [["V (датчик)", nf(Vt(x, y), 3), "В"], ["|E| (онол)", nf(Math.hypot(e[0], e[1]), 1), "В/м"], ["Цэг", X.rows.length]]; }
      if (ex === "helm") return [["B (датчик)", nf(hallRead(+P.zp / 1e3), 3), "мТл"], ["B₀ онол", nf(Bz(0, +P.I) * 1e3, 3), "мТл"], ["Тэглэсэн", zeroed ? "тийм" : "үгүй"]];
      return [["r (цацраг)", nf(rTrue() * 100, 2), "см"], ["B", nf(kB * +P.Ie * 1e3, 3), "мТл"], ["v (электрон)", sci(Math.sqrt(2 * EMR * +P.U), 3), "м/с"], ["Цэг", emPts.length]];
    },
    busy: () => scan >= 0,
    snap: () => ({ seed, ex, zeroed, em: emPts.slice(-40), hl: hall.slice(-60) }),
    load(s) {
      if (!s || typeof s !== "object") return; const ns = (+s.seed >>> 0) || seed; if (ns !== seed) { seed = ns; r = rng(seed); Ho = (0.05 + 0.03 * r.g()) * 1e-3 + 0.008e-3; }
      zeroed = !!s.zeroed;
      if (Array.isArray(s.em)) emPts = s.em.slice(-40).filter((q) => Array.isArray(q) && Number.isFinite(+q[0]) && Number.isFinite(+q[1])).map((q) => [+q[0], +q[1], pickK(q[2], ORI, "n")]);
      if (Array.isArray(s.hl)) hall = s.hl.slice(-60).filter((q) => Array.isArray(q) && Number.isFinite(+q[0]) && Number.isFinite(+q[1])).map((q) => [+q[0], +q[1]]);
      const e2 = pickK(s.ex, COLS, ex); if (e2 !== ex) setEx(e2); mapDirty = true; dirty = true;
    },
    dispose() { removeEventListener("pointerdown", hp, true); },
  };
  return I;
};

/* ======================= optic — оптик ширээ: Майкельсон, гониометр (тор, Брюстер), линзийн аберрац ======================= */
M.optic = (X) => {
  const P = X.p, BY = 0.95, LAS = { he: [632.816, "He-Ne 632.8 нм"], g: [532.0, "DPSS 532 нм"], ld: [652.3, "Лазер диод (≈ 650 нм)"] };
  const GLS = { bk7: [1.51509, "N-BK7"], f2: [1.61656, "F2 (флинт)"], fs: [1.45702, "Кварц шил (fused silica)"] };
  const FIL = { C: [656.27, 1.51432, "C (656 нм)"], d: [587.56, 1.5168, "d (588 нм)"], F: [486.13, 1.52238, "F (486 нм)"] };
  const COLS = { mich: ["Хэмжилт", "Δm, мкм", "ΔP, кПа", "N", "λ, нм", "(n − 1)·10⁴"], grat: ["Тор, мм⁻¹", "m", "W, мм", "N = W/d", "Хотгор I_min/I_max", "Ялгагдсан"],
    brew: ["Туйлшрал", "θ_i, °", "R (хэмжсэн)", "R (Френель)", "Дээж"], aber: ["Линзийн чиглэл", "Шүүлтүүр", "h, мм", "s_фокус, мм", "LSA, мм", "LSA_онол, мм"] };
  const keep = {}, g10 = gate(10), gF = gate(10), MX = -3.4, MZ = -1.0, GXc = 3.6, GZc = -1.1, LX0 = -4.6, LZ0 = 2.3, LC = 0.05, FD = 100;
  let seed = 1, r = rng(1), ex = "mich", lever = 0.1, ph0 = 0, m0 = 0, p0 = 0, dirty = true, fr = true, scan = -1, sT = 0, foc = -1;
  let mpts = [], gpts = [], bpts = { s: [], p: [] }, apts = [], last = null;
  // ---------- 3D: оптик ширээ (M6 нүх, 25 мм алхам) ----------
  const [bcv, bcx] = canvas(1536, 640); bcx.fillStyle = "#1f2937"; bcx.fillRect(0, 0, 1536, 640); bcx.fillStyle = "#0b1220";
  for (let i = 0; i < 60; i++) for (let j = 0; j < 25; j++) { bcx.beginPath(); bcx.arc(13 + i * 25.4, 13 + j * 25.4, 4, 0, TAU); bcx.fill(); }
  X.add(X.box(15.2, 0.22, 6.4, own(X, "#374151", { m: 0.5, r: 0.45, map: ctex(bcv) })), 0, 0, -0.2);
  const post = (x, z, h = BY) => X.add(X.cyl(0.06, 0.07, h - 0.3, "#9ca3af", { m: 0.8 }), x, 0.22, z);
  // Майкельсон
  const laser = new T.Group(); { const b = X.cyl(0.17, 0.17, 1.6, "#111827", { m: 0.4 }); b.rotation.z = -Math.PI / 2; laser.add(b); const h = X.cyl(0.1, 0.1, 0.1, "#ef4444"); h.rotation.z = -Math.PI / 2; h.position.x = 1.6; laser.add(h); }
  X.add(laser, MX - 3.1, BY, MZ); X.tag(laser.children[0], "Лазер (тогтворжсон He-Ne / DPSS / LD)");
  const bs = X.box(0.36, 0.36, 0.36, own(X, "#bae6fd", { op: 0.45 })); X.add(bs, MX, BY - 0.18, MZ); post(MX, MZ); X.tag(bs, "Цацраг хуваагч куб 50:50");
  const mir = (x, z, ry, nm) => { const g = new T.Group(); const m = X.box(0.06, 0.5, 0.5, "#e5e7eb", { m: 1, r: 0.05 }); m.position.y = -0.25; g.add(m); const b = X.box(0.12, 0.6, 0.6, "#1f2937"); b.position.set(0.09, -0.3, 0); g.add(b); g.rotation.y = ry; X.add(g, x, BY, z); post(x, z); X.tag(m, nm); return g; };
  const m2 = mir(MX + 2.2, MZ, 0, "Хөдлөх толь M₂ (микрометр, хөшүүрэг 10:1)"); mir(MX, MZ - 1.9, Math.PI / 2, "Суурин толь M₁");
  const stg = X.box(0.9, 0.25, 0.7, "#475569", { m: 0.5 }); X.add(stg, MX + 2.4, 0.22, MZ); const micro = X.cyl(0.07, 0.07, 0.6, "#cbd5e1", { m: 0.9 }); micro.rotation.z = Math.PI / 2; X.add(micro, MX + 3.4, 0.4, MZ); X.tag(micro, "Микрометр (1 мкм хуваарь)");
  const cell = X.cyl(0.14, 0.14, LC * 10, own(X, "#e0f2fe", { op: 0.35 })); cell.rotation.x = Math.PI / 2; X.add(cell, MX, BY, MZ - 0.95); X.tag(cell, "Хийн камер L = 50.0 мм (шилэн цонх)");
  X.add(X.tube([[MX + 0.15, BY, MZ - 0.7], [MX + 0.8, 0.5, MZ - 1.2], [MX + 1.6, 0.45, -2.9]], 0.04, "#111827"));
  const gauge = X.cyl(0.32, 0.32, 0.14, "#e5e7eb", { m: 0.4 }); gauge.rotation.x = Math.PI / 2; X.add(gauge, MX + 1.7, 0.55, -2.9); X.tag(gauge, "Вакуумметр ба гар насос (0–101 кПа)");
  const [fcv, fcx] = canvas(256, 256), ftex = ctex(fcv), fimg = fcx.createImageData(256, 256);
  const fscr = new T.Mesh(new T.PlaneGeometry(0.9, 0.9), new T.MeshBasicMaterial({ map: ftex, side: T.DoubleSide, toneMapped: false })); X.add(fscr, MX, BY - 0.05, MZ + 1.55); X.tag(fscr, "Ажиглах дэлгэц + фотодиод (цагираг тоологч)");
  const lb = [0, 1, 2, 3].map(() => beam(X, "#ef4444", 0.018));
  // гониометр
  X.add(X.cyl(1.25, 1.35, 0.35, "#1f2937", { m: 0.4 }), GXc, 0.22, GZc); X.add(X.cyl(0.55, 0.55, 0.1, "#94a3b8", { m: 0.7 }), GXc, 0.57, GZc);
  const coll = X.cyl(0.11, 0.11, 1.7, "#334155", { m: 0.5 }); coll.rotation.z = Math.PI / 2; X.add(coll, GXc - 0.4, BY, GZc); const lamp = X.box(0.6, 0.7, 0.6, "#78350f"); X.add(lamp, GXc - 2.4, 0.22, GZc); X.tag(lamp, "Натрийн чийдэн / He-Ne лазер + туйлшруулагч");
  const arm = new T.Group(); arm.position.set(GXc, BY, GZc); X.g.add(arm); const tel = X.cyl(0.12, 0.12, 1.5, "#0f172a", { m: 0.5 }); tel.rotation.z = -Math.PI / 2; tel.position.x = 0.6; arm.add(tel); X.tag(tel, "Телескоп / фотодиод (верньер 1′)");
  const grat = X.box(0.04, 0.5, 0.5, own(X, "#c4b5fd", { op: 0.55 })); X.add(grat, GXc, 0.67, GZc); X.tag(grat, "Дамжуулах дифракцийн тор");
  const smp = new T.Group(); smp.position.set(GXc, 0.67, GZc); X.g.add(smp); const slab = X.box(0.7, 0.55, 0.16, own(X, "#a5f3fc", { op: 0.5 })); slab.position.z = -0.08; smp.add(slab); X.tag(slab, "Шилэн дээж (ойлтын гадаргуу)");
  const pol = X.cyl(0.2, 0.2, 0.05, own(X, "#334155", { op: 0.7 })); pol.rotation.z = Math.PI / 2; X.add(pol, GXc - 1.35, BY, GZc); X.tag(pol, "Туйлшруулагч (Глан–Тейлор)");
  const gb = [beam(X, "#fbbf24", 0.02), beam(X, "#fbbf24", 0.02)];
  // линзийн вандан
  X.add(X.box(9.5, 0.12, 0.35, "#64748b", { m: 0.6 }), 0, 0.22, LZ0);
  const src = X.box(0.5, 0.7, 0.5, "#0f172a"); X.add(src, LX0 - 1.6, 0.34, LZ0); X.tag(src, "Коллиматорт LED эх үүсвэр Ø40 мм");
  const filt = X.box(0.04, 0.5, 0.5, own(X, "#ef4444", { op: 0.6 })); X.add(filt, LX0 - 0.9, BY - 0.25, LZ0); X.tag(filt, "Интерференцийн шүүлтүүр (C, d, F шугам)");
  const zon = X.cyl(0.32, 0.32, 0.02, "#111827"); zon.rotation.z = Math.PI / 2; X.add(zon, LX0 - 0.35, BY, LZ0); X.tag(zon, "Бүсийн диафрагм (цагираг h)");
  const lens = X.lathe([[0, -0.05], [0.25, -0.03], [0.25, 0.03], [0, 0.07]], own(X, "#bfdbfe", { op: 0.55 }), { seg: 32 }); lens.rotation.z = Math.PI / 2; X.add(lens, LX0, BY, LZ0); X.tag(lens, "Хавтгай-гүдгэр линз f = 100 мм, N-BK7");
  const lscr = new T.Group(); X.g.add(lscr); const [scv, scx] = canvas(256, 256), stex = ctex(scv);
  { const pl = new T.Mesh(new T.PlaneGeometry(0.6, 0.6), new T.MeshBasicMaterial({ map: stex, side: T.DoubleSide, toneMapped: false })); pl.rotation.y = Math.PI / 2; lscr.add(pl); const ft = X.box(0.2, BY - 0.5, 0.3, "#334155"); ft.position.y = -BY + 0.28; lscr.add(ft); X.tag(pl, "CCD дэлгэц (толбоны диаметр)"); }
  const rayA = new Float32Array(16 * 4 * 3), rays = new T.LineSegments(new T.BufferGeometry(), new T.LineBasicMaterial({ color: X.col("#fde68a"), transparent: true, opacity: 0.8, toneMapped: false }));
  rays.geometry.setAttribute("position", new T.BufferAttribute(rayA, 3)); rays.frustumCulled = false; X.g.add(rays);
  const scr = mon(X, 3.2, 1.6, 0.8, { at: [0.2, 0.22, -2.9] }).scr; X.tag(scr.mesh, "Хэмжилтийн дэлгэц");
  // ---------- Майкельсон ----------
  const lam = () => LAS[pickK(P.las, LAS, "he")][0] * 1e-9;
  // агаарын хугарлын илтгэгч — Эдлен (1966): стандарт агаар 15 °C, дараа нь P, t-ийн засвар
  function nAir(lnm, Pa, t = 20) { const s2 = (1e3 / lnm) ** 2, ns = (8342.54 + 2406147 / (130 - s2) + 15998 / (38.9 - s2)) * 1e-8; return ns * Pa * (1 + Pa * (0.601 - 0.00972 * t) * 1e-8) / (96095.43 * (1 + 0.003661 * t)); }
  const opd = () => 2 * (0.3e-3 + +P.mic * 1e-6 * lever) + 2 * LC * nAir(lam() * 1e9, +P.pc * 1e3);
  const phase = () => TAU * opd() / lam();
  function fringes() {
    fr = false; const lm = lam(), d = 0.3e-3 + +P.mic * 1e-6 * lever, g = 2 * LC * nAir(lm * 1e9, +P.pc * 1e3), c = X.col(wl2hex(lm * 1e9)), R8 = Math.pow(c.r, 1 / 2.2) * 255, G8 = Math.pow(c.g, 1 / 2.2) * 255, B8 = Math.pow(c.b, 1 / 2.2) * 255;
    for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) { const rr = Math.hypot(i - 128, j - 128) / 128, th = rr * 0.06, I = 0.5 * (1 + 0.92 * Math.cos(TAU * (2 * d * Math.cos(th) + g) / lm)) * Math.exp(-rr * rr * 1.6), k = (j * 256 + i) * 4;
      fimg.data[k] = R8 * I + 8; fimg.data[k + 1] = G8 * I + 8; fimg.data[k + 2] = B8 * I + 8; fimg.data[k + 3] = 255; }
    fcx.putImageData(fimg, 0, 0); ftex.needsUpdate = true;
  }
  const counter = () => Math.floor(Math.abs(phase() - ph0) / TAU);
  const fit0 = (a) => { let sxy = 0, sxx = 0; for (const q of a) { sxy += q[0] * q[1]; sxx += q[0] * q[0]; } const b = sxy / sxx; let ss = 0; for (const q of a) ss += (q[1] - b * q[0]) ** 2; return { b, u: a.length > 1 ? Math.sqrt(ss / (a.length - 1) / sxx) : 0, n: a.length }; };
  function michFit() {
    const A = mpts.filter((q) => q[2] === 0), B = mpts.filter((q) => q[2] === 1), out = [];
    if (A.length >= 2) { const f = fit0(A), L = 2 / f.b * 1e3, u = L * Math.hypot(f.u / f.b, 0.005 / Math.sqrt(3), 1 / Math.max(...A.map((q) => q[1])) / Math.sqrt(3)), Lr = lam() * 1e9; out.push(`λ = 2Δd/N: налалт N/Δd = ${nf(f.b, 4)} мкм⁻¹ → <b>λ = ${pm(L, 2 * u)} нм</b> (k = 2; хөшүүргийн харьцаа 10 ± 0.5 %, тоолох ±1). Нэрлэсэн ${nf(Lr, 1)} нм — ${enTxt(En(L, 2 * u, Lr))}`); X.step(1); }
    if (B.length >= 2) { const f = fit0(B), nm1 = f.b * lam() / (2 * LC) * 101.325, u = nm1 * Math.hypot(f.u / f.b, 0.002, 0.5 / (101.325 * f.b)), nr = nAir(lam() * 1e9, 101325); out.push(`Хийн камер: N/ΔP = ${nf(f.b, 4)} кПа⁻¹ → <b>(n − 1) = ${pm(nm1 * 1e4, 2 * u * 1e4)}·10⁻⁴</b> (101.325 кПа, 20 °C); Эдлен: ${nf(nr * 1e4, 3)}·10⁻⁴ — ${enTxt(En(nm1, 2 * u, nr))}`); X.step(2); }
    if (!out.length) { X.note("Тоолуурыг тэглээд толь эсвэл даралтаар 2-оос доошгүй хэмжилт бүртгэ", true); return; }
    X.result(out.join("<br>"));
  }
  // ---------- тор ----------
  const LD = [588.995e-9, 589.592e-9];
  let gpc = null, gpk = "";
  function gProfile() {
    const key = `${P.lpm}|${P.ord}|${P.W}`; if (key === gpk) return gpc; gpk = key;
    const lpm = +P.lpm, d = 1e-3 / lpm, m = +P.ord | 0, N = Math.max(2, Math.round(+P.W * lpm)), s0 = m * 589.29e-9 / d; if (s0 >= 1) return (gpc = null);
    const th0 = Math.asin(s0), dth = m * 0.597e-9 / (d * Math.cos(th0)), span = Math.max(3 * dth, 2.5 * 589.29e-9 / (N * d * Math.cos(th0))), pts = []; let Imax = 0;
    for (let k = 0; k <= 400; k++) { const th = th0 - span + 2 * span * k / 400, st = Math.sin(th); let I = 0;
      for (const l of LD) { const ph = Math.PI * d * (st - m * l / d) / l, s = Math.sin(ph); I += Math.abs(s) < 1e-12 ? 1 : (Math.sin(N * ph) / (N * s)) ** 2; } pts.push([(th - th0) / DEG * 60, I]); Imax = Math.max(Imax, I); }
    const ths = LD.map((l) => Math.asin(m * l / d)), near = (t) => pts[clamp(Math.round(((t - th0) / DEG * 60 - pts[0][0]) / (pts[1][0] - pts[0][0])), 0, 400)][1];
    let mn = Infinity; for (const q of pts) { const t = th0 + q[0] / 60 * DEG; if (t > ths[0] && t < ths[1]) mn = Math.min(mn, q[1]); }
    return (gpc = { pts, th0, N, R: m * N, dip: Math.min(1, mn / Math.min(near(ths[0]), near(ths[1]))), Imax });
  }
  // ---------- Френель ----------
  const nG = () => GLS[pickK(P.gls, GLS, "bk7")][0];
  function fres(ti, n) { const c = Math.cos(ti), st = Math.sin(ti) / n, ct = Math.sqrt(Math.max(0, 1 - st * st)), rs = (c - n * ct) / (c + n * ct), rp = (n * c - ct) / (n * c + ct); return [rs * rs, rp * rp]; }
  const Rmeas = (deg, pz) => { const [Rs, Rp] = fres(deg * DEG, nG()); const R = pz === "s" ? Rs : Rp + 1e-3 * Rs; return Math.max(0, R * (1 + 0.008 * r.g()) + 4e-4 * r.g()); };
  function brewFit() {
    const a = bpts.p; if (a.length < 7) { X.note("p-туйлшралаар Брюстерийн өнцгийн орчмыг сканнердах хэрэгтэй", true); return; }
    let k = 0; for (let i = 1; i < a.length; i++) if (a[i][1] < a[k][1]) k = i; const sl = a.slice(Math.max(0, k - 4), k + 5); if (sl.length < 5) { X.note("Минимумын хоёр талд цэг дутуу", true); return; }
    const x0 = sl[0][0], S = [0, 0, 0, 0, 0], Y = [0, 0, 0]; for (const p of sl) { const x = p[0] - x0; for (let j = 0; j < 5; j++) S[j] += x ** j; for (let j = 0; j < 3; j++) Y[j] += p[1] * x ** j; }
    const Mx = [[S[0], S[1], S[2]], [S[1], S[2], S[3]], [S[2], S[3], S[4]]], det = (m) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
    const D0 = det(Mx), sub = (c) => Mx.map((row, i) => row.map((v, j) => j === c ? Y[i] : v)), b = det(sub(1)) / D0, c2 = det(sub(2)) / D0; if (!(c2 > 0)) { X.note("Минимум тодорхой биш — өнцгийн алхмыг нягтруул", true); return; }
    const tb = x0 - b / (2 * c2), n = Math.tan(tb * DEG), ut = Math.hypot(0.1 / Math.sqrt(3), 0.05) * DEG, un = (1 + n * n) * ut, nr = nG();
    X.step(3); X.result(`<b>Брюстерийн өнцөг:</b> R_p-ийн минимумд парабол тааруулж θ_B = ${nf(tb, 2)}° → <b>n = tg θ_B = ${pm(n, 2 * un)}</b> (k = 2; u(θ) — ширээний верньер 0.1° ба тааруулга). Каталог (${GLS[pickK(P.gls, GLS, "bk7")][1]}, 632.8 нм): ${nf(nr, 5)} — ${enTxt(En(n, 2 * un, nr))}. R_p-ийн үлдэгдэл ≈ 10⁻³·R_s — туйлшруулагчийн унтралтын харьцаа.`);
  }
  // ---------- аберрац ----------
  const nOf = (f) => FIL[f][1], fpar = (f) => FD * (FIL.d[1] - 1) / (nOf(f) - 1), filK = () => pickK(P.fil, FIL, "d"), oriK = () => P.ori === "pl" ? "pl" : "cx";
  function lsa(h, f, o) { const n = nOf(f), q = o === "cx" ? 1 : -1, p = -1, br = (n + 2) / (n - 1) * q * q + 4 * (n + 1) * p * q + (3 * n + 2) * (n - 1) * p * p + n ** 3 / (n - 1); return h * h / (8 * fpar(f) * n * (n - 1)) * br; }
  const fz = () => fpar(filK()) - lsa(+P.zone, filK(), oriK());
  const spotD = (s) => { const fh = fz(), h = +P.zone, lmm = FIL[filK()][0] * 1e-6; return Math.hypot(2 * h * Math.abs(s - fh) / fh, 2.44 * lmm * fh / (2 * h), 0.008); };
  function spot() {
    const c = scx, D = spotD(+P.scr), px = clamp(D / 6 * 256, 2, 250), col = wl2hex(FIL[filK()][0]); c.fillStyle = "#020617"; c.fillRect(0, 0, 256, 256);
    c.strokeStyle = col; c.lineWidth = clamp(10 - px / 30, 2, 10); c.shadowColor = col; c.shadowBlur = 14; c.beginPath(); c.arc(128, 128, px / 2, 0, TAU); c.stroke(); c.shadowBlur = 0;
    txt(c, `Ø ${nf(D, 3)} мм`, 128, 236, { f: F(20, 800), c: "#f8fafc", a: "center" }); stex.needsUpdate = true;
    const fh = fz() / 100, xs = +P.scr / 100; lscr.position.set(LX0 + xs, BY, LZ0);
    for (let k = 0; k < 16; k++) { const a = k / 16 * TAU, hy = Math.sin(a) * +P.zone / 100, hz = Math.cos(a) * +P.zone / 100, e1 = Math.min(1, xs / fh), e2 = xs / fh, b = k * 12;
      rayA[b] = LX0; rayA[b + 1] = BY + hy; rayA[b + 2] = LZ0 + hz; rayA[b + 3] = LX0 + Math.min(fh, xs); rayA[b + 4] = BY + hy * (1 - e1); rayA[b + 5] = LZ0 + hz * (1 - e1);
      rayA[b + 6] = rayA[b + 3]; rayA[b + 7] = rayA[b + 4]; rayA[b + 8] = rayA[b + 5]; rayA[b + 9] = LX0 + xs; rayA[b + 10] = BY + hy * (1 - e2); rayA[b + 11] = LZ0 + hz * (1 - e2); }
    rays.geometry.attributes.position.needsUpdate = true;
  }
  // ---------- байрлал, график, дэлгэц ----------
  function layout() {
    const lc = X.col(wl2hex(lam() * 1e9)); for (const b of lb) b.material.color.copy(lc);
    setBeam(lb[0], MX - 1.5, BY, MZ, MX, BY, MZ); setBeam(lb[1], MX, BY, MZ, MX + 2.15, BY, MZ); setBeam(lb[2], MX, BY, MZ, MX, BY, MZ - 1.88); setBeam(lb[3], MX, BY, MZ, MX, BY, MZ + 1.52);
    m2.position.x = MX + 2.2 + +P.mic * 1e-4 * lever * 40; cell.material.opacity = 0.2 + 0.3 * +P.pc / 101;
    const g = ex === "grat"; grat.visible = g; smp.visible = pol.visible = ex === "brew"; gb[0].visible = gb[1].visible = true;
    if (g) { const gp = gProfile(), ang = gp ? gp.th0 : 0, c = X.col("#fbbf24"); arm.rotation.y = -ang; gb.forEach((b) => b.material.color.copy(c)); setBeam(gb[0], GXc - 1.3, BY, GZc, GXc, BY, GZc); setBeam(gb[1], GXc, BY, GZc, GXc + 1.3 * Math.cos(ang), BY, GZc + 1.3 * Math.sin(ang)); }
    else if (ex === "brew") { const t = +P.ti * DEG, c = X.col("#ef4444"); smp.rotation.y = -(Math.PI / 2 - t); arm.rotation.y = -(Math.PI - 2 * t); gb.forEach((b) => b.material.color.copy(c)); setBeam(gb[0], GXc - 1.3, BY, GZc, GXc, BY, GZc); setBeam(gb[1], GXc, BY, GZc, GXc - 1.3 * Math.cos(2 * t), BY, GZc + 1.3 * Math.sin(2 * t)); }
    else { gb[0].visible = gb[1].visible = false; arm.rotation.y = 0; }
    filt.material.color.copy(X.col(wl2hex(FIL[filK()][0]))); lens.rotation.y = P.ori === "pl" ? Math.PI : 0;
  }
  function look() { X.look(ex === "mich" ? [MX + 0.3, BY, MZ] : ex === "aber" ? [LX0 + 0.6, BY, LZ0] : [GXc, BY, GZc], ex === "aber" ? 5 : 7.5); }
  function chart() {
    if (ex === "mich") { X.chartCfg({ x: "Δd (толь), мкм  ·  ΔP, кПа", y: "N (цагираг)", type: "scatter", series: [{ n: "Толь: N–Δd", c: "#dc2626" }, { n: "Хийн камер: N–ΔP", c: "#2563eb" }], lines: [], xr: null, yr: null, logy: false }); X.plotSet(0, mpts.filter((q) => q[2] === 0).map((q) => [q[0], q[1]])); X.plotSet(1, mpts.filter((q) => q[2] === 1).map((q) => [q[0], q[1]])); }
    else if (ex === "grat") { const gp = gProfile(); X.chartCfg({ x: "Δθ, нумын минут", y: "I (харьцангуй)", type: "line", series: [{ n: "Na D₂ + D₁ профиль", c: "#d97706" }], lines: [{ y: 0.81, n: "Рэлей 0.81", c: "#dc2626" }], xr: null, yr: [0, 1.1], logy: false }); X.plotSet(0, gp ? gp.pts.map((q) => [+q[0].toFixed(4), +(q[1] / gp.Imax).toFixed(4)]) : []); }
    else if (ex === "brew") { X.chartCfg({ x: "θ_i, °", y: "R", type: "line", series: [{ n: "R_s хэмжсэн", c: "#2563eb" }, { n: "R_p хэмжсэн", c: "#dc2626" }, { n: "R_s Френель", c: "#93c5fd" }, { n: "R_p Френель", c: "#fca5a5" }], lines: [{ x: Math.atan(nG()) / DEG, n: "θ_B", c: "#16a34a" }], xr: [0, 90], yr: [0, 1], logy: false });
      X.plotSet(0, bpts.s); X.plotSet(1, bpts.p); const a = [], b = []; for (let t = 0; t <= 89; t++) { const [Rs, Rp] = fres(t * DEG, nG()); a.push([t, +Rs.toFixed(5)]); b.push([t, +Rp.toFixed(5)]); } X.plotSet(2, a); X.plotSet(3, b); }
    else { X.chartCfg({ x: "h², мм²", y: "LSA, мм", type: "scatter", series: [{ n: "Гүдгэр тал эх үүсвэр рүү", c: "#16a34a" }, { n: "Хавтгай тал эх үүсвэр рүү", c: "#dc2626" }, { n: "Онол (гүдгэр)", c: "#86efac" }, { n: "Онол (хавтгай)", c: "#fca5a5" }], lines: [], xr: [0, 420], yr: null, logy: false });
      X.plotSet(0, apts.filter((q) => q[2] === "cx" && q[3] > 2).map((q) => [q[0], q[1]])); X.plotSet(1, apts.filter((q) => q[2] === "pl" && q[3] > 2).map((q) => [q[0], q[1]]));
      const th = (o) => [4, 8, 12, 16, 20].map((h) => [h * h, +(lsa(h, "d", o) - lsa(2, "d", o)).toFixed(4)]); X.plotSet(2, th("cx")); X.plotSet(3, th("pl")); }
  }
  function drawScr() {
    dirty = false;
    scr.set((c, W, H) => {
      if (ex === "mich") { const N = counter(); txt(c, `МАЙКЕЛЬСОН · ${LAS[pickK(P.las, LAS, "he")][1]}`, 22, 30, { f: F(24, 800), c: "#93c5fd" });
        txt(c, `Тоолуур N = ${N}`, 22, 100, { f: F(48, 800), c: "#f8fafc" }); txt(c, `Микрометр ${+P.mic} мкм (Δm = ${+P.mic - m0})   P_камер ${nf(+P.pc, 1)} кПа (ΔP = ${nf(+P.pc - p0, 1)})`, 22, 170, { f: F(21, 600), c: "#cbd5e1" });
        txt(c, "Толь Δd = Δm/10 (хөшүүрэг); тэглэсний дараа зөвхөн нэг хэмжигдэхүүнийг өөрчил", 22, 216, { f: F(18, 600), c: "#94a3b8" }); }
      else if (ex === "grat") { const gp = gProfile(); txt(c, `ГОНИОМЕТР · ${+P.lpm} ш/мм · m = ${+P.ord} · W = ${nf(+P.W, 2)} мм`, 22, 30, { f: F(23, 800), c: "#fde68a" });
        if (!gp) { txt(c, "Энэ эрэмбэ байхгүй (m·λ/d ≥ 1)", 22, 120, { f: F(30, 800), c: "#fca5a5" }); return; }
        const x0 = 22, w = W - 44; for (let i = 0; i < w; i += 2) { const k = Math.round(i / w * 400), I = gp.pts[k][1] / gp.Imax; c.fillStyle = `rgba(251,191,36,${clamp(I, 0, 1).toFixed(3)})`; c.fillRect(x0 + i, 60, 2, 70); }
        c.strokeStyle = "#64748b"; c.strokeRect(x0, 60, w, 70); txt(c, `θ = ${nf(gp.th0 / DEG, 3)}°   N = ${gp.N}   R = mN = ${gp.R}   λ/Δλ = 987`, 22, 166, { f: F(22, 700), c: "#f8fafc" });
        txt(c, `Хотгор I_min/I_max = ${nf(gp.dip, 3)} ${gp.dip <= 0.81 ? "— ялгагдсан (Рэлей)" : "— ялгагдаагүй"}`, 22, 210, { f: F(22, 700), c: gp.dip <= 0.81 ? "#86efac" : "#fca5a5" }); }
      else if (ex === "brew") { const [Rs, Rp] = fres(+P.ti * DEG, nG()); txt(c, `ФРЕНЕЛЬ · ${GLS[pickK(P.gls, GLS, "bk7")][1]} · 632.8 нм`, 22, 30, { f: F(24, 800), c: "#fca5a5" });
        txt(c, `θ_i = ${nf(+P.ti, 1)}°   туйлшрал ${P.pz === "s" ? "s (⊥)" : "p (∥)"}`, 22, 90, { f: F(26, 700), c: "#f8fafc" }); txt(c, `I_r/I₀ = ${nf(last != null ? last : (P.pz === "s" ? Rs : Rp), 5)}`, 22, 150, { f: F(40, 800), c: "#f8fafc" });
        txt(c, `Цэг: s ${bpts.s.length}, p ${bpts.p.length}`, 22, 210, { f: F(20, 600), c: "#94a3b8" }); }
      else { txt(c, `ЛИНЗ · ${oriK() === "pl" ? "хавтгай" : "гүдгэр"} тал эх үүсвэр рүү · ${FIL[filK()][2]} · h = ${+P.zone} мм`, 22, 30, { f: F(21, 800), c: "#bbf7d0" });
        txt(c, `Дэлгэц s = ${nf(+P.scr, 2)} мм   толбо Ø ${nf(spotD(+P.scr), 3)} мм`, 22, 96, { f: F(26, 800), c: "#f8fafc" }); txt(c, foc >= 0 ? "Фокус хайж байна…" : "«Фокус хайх» — толбо хамгийн жижиг байрлал", 22, 160, { f: F(21, 600), c: "#cbd5e1" });
        txt(c, `Параксиал f(${FIL[filK()][0]} нм) = ${nf(fpar(filK()), 2)} мм (онол)`, 22, 210, { f: F(19, 600), c: "#94a3b8" }); }
    });
  }
  function setEx(to) {
    swapEx(X, I, keep, ex === to ? null : ex, to, COLS); ex = to; scan = foc = -1;
    X.act("go", { n: ex === "mich" ? "Тоолуурыг тэглэх" : ex === "grat" ? "Ялгах чадварыг шалгах" : ex === "brew" ? "Өнцгөөр сканнердах" : "Фокус хайх", on: false });
    X.act("fit", { n: ex === "brew" ? "θ_B олох" : ex === "aber" ? "Аберрацыг дүгнэх" : ex === "mich" ? "λ ба n − 1 тооцох" : "R-ийг дүгнэх" });
    layout(); look(); chart(); fr = true; spot(); dirty = true;
  }

  const I = {
    title: "Оптик ширээ: Майкельсоны интерферометр, торын ялгах чадвар, Френель–Брюстер, линзийн аберрац",
    goal: "Майкельсоны интерферометрээр цагираг тоолж <b>лазерын λ</b> ба хийн камераар <b>агаарын n − 1</b>-ийг (Эдлений тэгшитгэлтэй) тодорхойлох; гониометрт дифракцийн торын <b>ялгах чадвар R = mN</b>-ийг Na D хос шугамаар Рэлейн шалгуураар шалгах; <b>Френелийн R_s, R_p</b>-ийг хэмжиж Брюстерийн өнцгөөс шилний хугарлын илтгэгчийг гаргах; хавтгай-гүдгэр линзийн <b>бөмбөрцөг ба хроматик аберрацыг</b> бүсийн диафрагм ба шүүлтүүрээр хэмжих.",
    kit: ["Оптик ширээ (M6, 25 мм), постууд", "He-Ne 632.8 нм / DPSS 532 нм / LD лазер", "Майкельсон: хуваагч куб, толь, микрометр (хөшүүрэг 10:1), фотодиод тоолуур", "Хийн камер 50 мм + гар насос, вакуумметр", "Гониометр (верньер 1′), дифракцийн тор 300/600/1200 ш/мм, Na чийдэн", "Глан–Тейлор туйлшруулагч, шилэн дээж (N-BK7, F2, кварц)", "Хавтгай-гүдгэр линз f = 100 мм, бүсийн диафрагм, C/d/F шүүлтүүр, CCD"],
    theory: "<p><b>Майкельсон:</b> оптик замын ялгаа Δ = 2d + 2L(n − 1); толь Δd шилжихэд төвд N = 2Δd/λ цагираг гарна ⇒ <b>λ = 2Δd/N</b>. Хийн камерыг вакуумаас агаараар дүүргэхэд N = 2L·Δn/λ, n − 1 ∝ P ⇒ (n − 1)<sub>атм</sub> = (N/ΔP)·λ/(2L)·P_атм. Лавлах — Эдлений тэгшитгэл (1966): (n_s − 1)·10⁸ = 8342.54 + 2406147/(130 − σ²) + 15998/(38.9 − σ²), σ = 1/λ (мкм⁻¹), P, t-ийн засвартай.</p>" +
      "<p><b>Торын ялгах чадвар:</b> d·sin θ = mλ; R = λ/Δλ = mN, N — гэрэлтүүлсэн зурааны тоо (N = W·ш/мм). Рэлейн шалгуур: нэг шугамын оргил нөгөөгийн эхний минимумд таарахад хоёр оргилын хоорондох хотгор ≈ 8/π² = 0.81. Na D: 588.995 ба 589.592 нм ⇒ λ/Δλ ≈ 987 (энд хоёр шугамын эрчмийг тэнцүү гэж авсан).</p>" +
      "<p><b>Френель:</b> r_s = (cos θ_i − n·cos θ_t)/(cos θ_i + n·cos θ_t), r_p = (n·cos θ_i − cos θ_t)/(n·cos θ_i + cos θ_t), R = r². <b>Брюстер:</b> R_p = 0 үед tg θ_B = n; u(n) = (1 + n²)·u(θ_B). Шилний каталогийн n — SCHOTT, 632.8 нм.</p>" +
      "<p><b>Бөмбөрцөг аберрац</b> (3-р эрэмбэ, нимгэн линз, объект хязгааргүйд): LSA(h) = h²/(8f·n(n − 1))·[(n + 2)/(n − 1)·q² + 4(n + 1)pq + (3n + 2)(n − 1)p² + n³/(n − 1)], p = −1; хавтгай-гүдгэр линз гүдгэр талаараа эх үүсвэр рүү (q = +1) ≈ 4 дахин бага LSA-тай. <b>Хроматик:</b> f(λ) = f_d·(n_d − 1)/(n_λ − 1), LCA = f_C − f_F ≈ f/V_d (N-BK7: V_d = 64.2). Оптик зургийн тэмдэглэгээ ISO 10110.</p>",
    safety: "Лазерын анги 2–3R: цацрагийг нүдний түвшнээс доош барь, толь, хуваагчаас ойсон цацрагийг блоклогчоор хаа, бөгж, цаг тайл. Na чийдэн халуун — асаасан үед бүү хүр. Вакуум камерын шилэн цонхыг даралтын зөрүүтэй үед бүү чангал.",
    steps: ["Майкельсоны тоолуурыг тэглээд толийг шилжүүлж N, Δm-ийг бүртгэнэ (≥ 3)", "λ-г шулуунаас тооцож нэрлэсэн утгатай харьцуулна", "Хийн камерыг шахаж/дүүргэж N–ΔP-ээс n − 1-ийг тооцно", "R_s, R_p-ийг сканнердаж Брюстерийн өнцгөөс n-ийг олно", "Торын W-г багасгаж Na D ялгагдах хязгаарыг (R = mN) тогтооно", "Линзийн бүс, чиглэл, шүүлтүүрээр LSA ба LCA-г хэмжиж дүгнэнэ"],
    params: [
      { k: "ex", n: "Туршилт", opts: [["mich", "Майкельсоны интерферометр"], ["grat", "Торын ялгах чадвар (Na D)"], ["brew", "Френель ба Брюстер"], ["aber", "Линзийн аберрац"]], v: "mich" },
      { k: "las", n: "Лазер", opts: Object.entries(LAS).map(([k, v]) => [k, v[1]]), v: "he" },
      { k: "mic", n: "Микрометр", u: "мкм", min: 0, max: 250, step: 1, v: 0 },
      { k: "pc", n: "Хийн камерын даралт", u: "кПа", min: 0, max: 101, step: 0.5, v: 101 },
      { k: "lpm", n: "Тор", opts: [[300, "300 ш/мм"], [600, "600 ш/мм"], [1200, "1200 ш/мм"]], v: 600 },
      { k: "ord", n: "Эрэмбэ m", min: 1, max: 3, step: 1, v: 1 },
      { k: "W", n: "Гэрэлтүүлсэн өргөн W (ангархай)", u: "мм", min: 0.3, max: 6, step: 0.05, v: 3 },
      { k: "gls", n: "Шилэн дээж", opts: Object.entries(GLS).map(([k, v]) => [k, v[1]]), v: "bk7" },
      { k: "pz", n: "Туйлшрал", opts: [["p", "p (тусгалын хавтгайд ∥)"], ["s", "s (⊥)"]], v: "p" },
      { k: "ti", n: "Тусгалын өнцөг θ_i", u: "°", min: 5, max: 85, step: 0.1, v: 45 },
      { k: "ori", n: "Линзийн чиглэл", opts: [["cx", "Гүдгэр тал эх үүсвэр рүү"], ["pl", "Хавтгай тал эх үүсвэр рүү"]], v: "cx" },
      { k: "fil", n: "Шүүлтүүр", opts: Object.entries(FIL).map(([k, v]) => [k, v[2]]), v: "d" },
      { k: "zone", n: "Бүсийн өндөр h", opts: [[2, "2 мм (параксиал)"], [8, "8 мм"], [12, "12 мм"], [16, "16 мм"], [20, "20 мм"]], v: 2 },
      { k: "scr", n: "Дэлгэцийн байрлал s", u: "мм", min: 85, max: 106, step: 0.02, v: 100 },
    ],
    actions: [{ k: "go", n: "Тоолуурыг тэглэх", pri: true, icon: "target" }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "fit", n: "λ ба n − 1 тооцох", icon: "trend" }, { k: "new", n: "Шинэ seed", icon: "shuffle" }],
    chart: { x: "Δd, мкм", y: "N", type: "scatter", series: [{ n: "Толь" }, { n: "Хийн камер" }] },
    cols: COLS.mich,
    view: { pos: [0, 8.5, 10.5], target: [0, 0.8, 0] },
    reset() { seed = newSeed(); r = rng(seed); lever = 0.1 * (1 + 0.003 * r.g()); mpts = []; gpts = []; bpts = { s: [], p: [] }; apts = []; last = null; ph0 = phase(); m0 = +P.mic; p0 = +P.pc; X.result(null); setEx(pickK(P.ex, COLS, "mich")); },
    onParam(k) {
      if (k === "ex") { setEx(pickK(P.ex, COLS, "mich")); return; }
      if (k === "mic" || k === "pc" || k === "las") { fr = true; if (k === "las") { ph0 = phase(); m0 = +P.mic; p0 = +P.pc; } }
      if (["lpm", "ord", "W"].includes(k) && ex === "grat") chart();
      if (k === "gls" && ex === "brew") { bpts = { s: [], p: [] }; chart(); }
      if (k === "pz" || k === "ti") last = null;
      if (["ori", "fil", "zone", "scr"].includes(k)) spot();
      layout(); dirty = true;
    },
    onAction(k) {
      if (k === "new") { I.reset(); return; }
      if (ex === "mich") {
        if (k === "go") { ph0 = phase(); m0 = +P.mic; p0 = +P.pc; X.note("Тоолуур тэглэгдэв — одоо толь ЭСВЭЛ камерын даралтыг өөрчил"); X.step(0); }
        else if (k === "rec") { const N = counter(), dm = +P.mic - m0, dp = +P.pc - p0;
          if (!N) { X.note("Цагираг тоологдоогүй (N = 0) — микрометр эсвэл даралтыг өөрчил", true); return; }
          if (Math.abs(dm) > 0 && Math.abs(dp) > 0.01) { X.note("Толь ба даралт хоёулаа өөрчлөгдсөн — тоолуурыг тэглээд нэгийг нь л өөрчил", true); return; }
          if (dm) { const dd = Math.abs(dm) * 0.1, L = 2 * dd / N * 1e3; mpts.push([dd, N, 0]); X.plot(0, dd, N); X.row(["Толь", dm, 0, N, +L.toFixed(2), "—"]); }
          else { const nm1 = N * lam() / (2 * LC) * 101.325 / Math.abs(dp); mpts.push([Math.abs(dp), N, 1]); X.plot(1, Math.abs(dp), N); X.row(["Хийн камер", 0, +dp.toFixed(1), N, "—", +(nm1 * 1e4).toFixed(3)]); }
          if (mpts.length > 40) mpts.shift(); X.step(0); }
        else if (k === "fit") michFit();
      } else if (ex === "grat") {
        if (k === "go" || k === "rec") { const gp = gProfile(); if (!gp) { X.note("Энэ эрэмбэ байхгүй", true); return; } gpts.push([gp.N, gp.dip, +P.ord]); if (gpts.length > 40) gpts.shift(); X.row([+P.lpm, +P.ord, +P.W, gp.N, +gp.dip.toFixed(3), gp.dip <= 0.81 ? "тийм" : "үгүй"]); X.step(4);
          X.result(`<b>${gp.dip <= 0.81 ? "Ялгагдсан" : "Ялгагдаагүй"}:</b> R = mN = ${+P.ord}·${gp.N} = ${gp.R}; шаардлага λ/Δλ = 987. Хотгор ${nf(gp.dip, 3)} (Рэлейн хил 0.81).`); }
        else if (k === "fit") { const a = gpts.filter((q) => q[1] <= 0.81), b = gpts.filter((q) => q[1] > 0.81); if (!a.length || !b.length) { X.note("Ялгагдсан ба ялгагдаагүй хоёр төлөвт бүртгэл хэрэгтэй", true); return; }
          const lo = Math.max(...b.map((q) => q[0] * q[2])), hi = Math.min(...a.map((q) => q[0] * q[2])); X.result(`<b>Ялгах чадварын хязгаар:</b> ${lo} &lt; R_крит ≤ ${hi} → λ/Δλ ≈ ${nf((lo + hi) / 2, 0)} (Na D-ийн онол 987). Тор ба эрэмбийг сольсон ч хязгаар R = mN-ээр тогтоно — гэрэлтүүлсэн зурааны тоо шийднэ.`); X.step(4); }
      } else if (ex === "brew") {
        if (k === "go") { scan = 0; sT = 0; bpts[P.pz === "s" ? "s" : "p"] = []; X.act("go", { on: true }); }
        else if (k === "rec") { const pz = P.pz === "s" ? "s" : "p", v = Rmeas(+P.ti, pz), fr2 = fres(+P.ti * DEG, nG()); last = v; bpts[pz].push([+P.ti, +v.toFixed(5)]); bpts[pz].sort((a, b) => a[0] - b[0]); if (bpts[pz].length > 90) bpts[pz].shift(); X.plotSet(pz === "s" ? 0 : 1, bpts[pz]); X.row([pz, +P.ti, +v.toFixed(5), +(pz === "s" ? fr2[0] : fr2[1]).toFixed(5), GLS[pickK(P.gls, GLS, "bk7")][1]]); X.step(3); }
        else if (k === "fit") brewFit();
      } else {
        if (k === "go") { foc = 85; X.act("go", { on: true }); }
        else if (k === "rec") { const f = filK(), o = oriK(), h = +P.zone, sf = +P.scr, ref = apts.find((q) => q[3] === 2 && q[2] === o && q[4] === f);
          const L1 = ref ? ref[5] - sf : null, Lt = lsa(h, f, o) - lsa(2, f, o); apts.push([h * h, L1 != null ? +L1.toFixed(3) : 0, o, h, f, sf]); if (apts.length > 40) apts.shift(); if (L1 != null && h > 2) X.plot(o === "cx" ? 0 : 1, h * h, +L1.toFixed(3));
          X.row([o === "cx" ? "гүдгэр → эх" : "хавтгай → эх", FIL[f][2], h, +sf.toFixed(2), L1 != null ? +L1.toFixed(3) : "(эхлээд h = 2 мм)", +Lt.toFixed(3)]); X.step(5); }
        else if (k === "fit") { const A = (o) => apts.filter((q) => q[2] === o && q[3] > 2 && q[4] === "d").map((q) => [q[0], q[1]]), fa = A("cx"), fb = A("pl");
          const par = (f) => apts.find((q) => q[3] === 2 && q[4] === f), C = par("C"), Fq = par("F"), sl = (a) => fit0(a).b;
          const out = []; if (fa.length) out.push(`гүдгэр → эх: LSA/h² = ${sci(sl(fa), 3)} мм⁻¹ (онол ${sci(lsa(1, "d", "cx"), 3)})`); if (fb.length) out.push(`хавтгай → эх: ${sci(sl(fb), 3)} мм⁻¹ (онол ${sci(lsa(1, "d", "pl"), 3)})`); if (fa.length && fb.length) out.push(`харьцаа ${nf(sl(fb) / sl(fa), 2)} (онол ${nf(lsa(1, "d", "pl") / lsa(1, "d", "cx"), 2)})`);
          if (C && Fq && C[2] === Fq[2]) out.push(`хроматик LCA = s_C − s_F = ${nf(C[5] - Fq[5], 3)} мм (онол f/V ≈ ${nf(fpar("C") - fpar("F"), 3)} мм)`);
          if (!out.length) { X.note("h = 2 мм (параксиал) ба том бүсүүдэд фокусыг бүртгэ (d шүүлтүүр); хроматикт C ба F-ээр h = 2 мм", true); return; } X.result(`<b>Аберрац:</b> ${out.join("; ")}.`); X.step(5); }
      }
      dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (scan >= 0) { sT += dt; if (sT >= 0.08) { sT = 0; const t = 10 + scan, pz = P.pz === "s" ? "s" : "p"; X.setParam("ti", t); const v = Rmeas(t, pz); last = v; bpts[pz].push([t, +v.toFixed(5)]); X.plot(pz === "s" ? 0 : 1, t, +v.toFixed(5)); if (t % 10 === 0) { const f2 = fres(t * DEG, nG()); X.row([pz, t, +v.toFixed(5), +(pz === "s" ? f2[0] : f2[1]).toFixed(5), GLS[pickK(P.gls, GLS, "bk7")][1]]); } layout(); scan++; if (t >= 85) { scan = -1; X.act("go", { on: false }); X.step(3); } } dirty = true; }
      if (foc >= 0) { let best = 85, bd = Infinity; for (let s = 85; s <= 106; s += 0.02) { const d = spotD(s); if (d < bd) { bd = d; best = s; } } foc += dt * 12; X.setParam("scr", +(Math.round(Math.min(foc, best) / 0.02) * 0.02).toFixed(2)); spot();
        if (foc >= best) { foc = -1; X.act("go", { on: false }); X.setParam("scr", +(Math.round((best + 0.01 * r.g()) / 0.02) * 0.02).toFixed(2)); spot(); X.note(`Фокус: s = ${nf(+P.scr, 2)} мм (толбо Ø ${nf(bd, 3)} мм) — «Бүртгэх»`); } dirty = true; }
      if (fr && gF(dt)) { fringes(); dirty = true; }
      if (dirty && g10(dt)) drawScr();
    },
    read() {
      if (ex === "mich") return [["Тоолуур N", counter()], ["Толины шилжилт Δd", nf((+P.mic - m0) * 0.1, 1), "мкм"], ["ΔP", nf(+P.pc - p0, 1), "кПа"], ["(n − 1) Эдлен", nf(nAir(lam() * 1e9, +P.pc * 1e3) * 1e4, 3), "·10⁻⁴"]];
      if (ex === "grat") { const gp = gProfile(); return gp ? [["N", gp.N], ["R = mN", gp.R], ["Хотгор", nf(gp.dip, 3)], ["θ", nf(gp.th0 / DEG, 3), "°"]] : [["Эрэмбэ", "байхгүй"]]; }
      if (ex === "brew") { const f2 = fres(+P.ti * DEG, nG()); return [["R_s (онол)", nf(f2[0], 4)], ["R_p (онол)", nf(f2[1], 4)], ["θ_B (онол)", nf(Math.atan(nG()) / DEG, 2), "°"]]; }
      return [["Толбо Ø", nf(spotD(+P.scr), 3), "мм"], ["f_h (онол)", nf(fz(), 3), "мм"], ["Бүртгэл", apts.length]];
    },
    busy: () => scan >= 0 || foc >= 0,
    snap: () => ({ seed, ex, ph0, m0, p0, mp: mpts.slice(-40), gp: gpts.slice(-40), bs: bpts.s.slice(-90), bp: bpts.p.slice(-90), ap: apts.slice(-40) }),
    load(s) {
      if (!s || typeof s !== "object") return; const ns = (+s.seed >>> 0) || seed; if (ns !== seed) { seed = ns; r = rng(seed); lever = 0.1 * (1 + 0.003 * r.g()); }
      ph0 = num(s.ph0, -1e9, 1e9, ph0); m0 = num(s.m0, 0, 250, m0); p0 = num(s.p0, 0, 101, p0);
      const arr = (a, n, f) => Array.isArray(a) ? a.slice(-n).filter((q) => Array.isArray(q) && q.length >= 2 && Number.isFinite(+q[0]) && Number.isFinite(+q[1])).map(f) : [];
      mpts = arr(s.mp, 40, (q) => [+q[0], +q[1], q[2] === 1 ? 1 : 0]); gpts = arr(s.gp, 40, (q) => [+q[0], +q[1], clamp(+q[2] | 0, 1, 3)]);
      bpts = { s: arr(s.bs, 90, (q) => [+q[0], +q[1]]), p: arr(s.bp, 90, (q) => [+q[0], +q[1]]) };
      apts = arr(s.ap, 40, (q) => [+q[0], +q[1], q[2] === "pl" ? "pl" : "cx", num(q[3], 0, 30, 2), pickK(q[4], FIL, "d"), num(q[5], 0, 200, 100)]);
      const e2 = pickK(s.ex, COLS, ex); if (e2 !== ex) setEx(e2); else { layout(); fr = true; } dirty = true;
    },
    dispose() {},
  };
  return I;
};

/* ======================= wave — импедансын хоолой (Кундт, SWR), Доплер ба цохилт, DFT ======================= */
// радикс-2 FFT (байрандаа): re, im — Float64Array, урт 2-ын зэрэг
function fft(re, im) {
  const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let len = 2; len <= n; len <<= 1) { const a = -TAU / len, wr = Math.cos(a), wi = Math.sin(a);
    for (let i = 0; i < n; i += len) { let cr = 1, ci = 0; for (let k = 0; k < len / 2; k++) { const u = i + k, v = u + len / 2, tr = re[v] * cr - im[v] * ci, ti = re[v] * ci + im[v] * cr; re[v] = re[u] - tr; im[v] = im[u] - ti; re[u] += tr; im[u] += ti; const nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr; } } }
}
M.wave = (X) => {
  const P = X.p, TY = 1.0, TZ = -1.7, TX0 = -5.5, LT = 1.0, RZ = 1.7, ND = 200, RHO = 1.204;
  const GASW = { air: [1.4, 0.028965, "Агаар"], co2: [1.289, 0.04401, "CO₂"], he: [1.667, 0.0040026, "Гели"] };
  const SMP = { mel: ["Меламин хөөс 50 мм", 10000, 0.05, 0], mw: ["Эрдэс хөвөн 50 мм", 25000, 0.05, 0], gap: ["Меламин 25 мм + 50 мм агаар", 10000, 0.025, 0.05], rig: ["Хатуу хана (ган)", 0, 0, 0] };
  const SND = { sin: "Цэвэр синус", sq: "Тэгш өнцөгт (сондгой гармоник)", saw: "Хөрөө (бүх гармоник)", cl: "Кларнет маягийн", mk: "Морин хуур (хөрөө + их биеийн формант)" };
  const COLS = { kundt: ["Хий", "θ, °C", "f, Гц", "Оргил", "λ/2, мм", "c ± U, м/с", "c_онол, м/с"], imp: ["Дээж", "f, Гц", "L_max, дБ", "L_min, дБ", "s (SWR)", "|R|", "α", "α (Делани–Базли)"],
    dop: ["Чиглэл", "v (хаалга), м/с", "f′, Гц", "f′ − f₀, Гц", "v (Доплер), м/с", "Зөрүү, %"], fft: ["Дуу", "f₀, Гц", "f_s, кГц", "N", "Цонх", "Δf, Гц", "f₀ хэмжсэн, Гц", "THD, %", "THD онол, %"] };
  const keep = {}, g8 = gate(8), dust = new Float32Array(ND), dT = new Float32Array(ND), rgx = new Float32Array(24), rgt = new Float32Array(24).fill(99), dpl = Array.from({ length: ND / 2 }, () => [0, 0]);
  let rgi = 0;
  let seed = 1, r = rng(1), ex = "kundt", dirty = true, scan = -1, sT = 0, prof = [], kp = [], dp = [], ap = [], cart = { x: -0.5, v: 0, dir: 1, tg: -1, vg: 0, pass: 0 }, spec = null, rf = 0, tt = 0;
  // ---------- 3D: шилэн хоолой Ø40 мм, 1.0 м ----------
  const tube = X.cyl(0.25, 0.25, LT * 10, own(X, "#e0f2fe", { op: 0.22 }), { open: true }); tube.rotation.z = -Math.PI / 2; X.add(tube, TX0, TY, TZ); X.tag(tube, "Импедансын / Кундтын хоолой: дотоод Ø40 мм, урт 1.0 м");
  for (const x of [TX0 + 1, TX0 + 9]) X.add(X.box(0.3, TY - 0.25, 0.5, "#334155"), x, 0, TZ);
  const spk = X.box(0.7, 0.8, 0.8, "#111827"); X.add(spk, TX0 - 0.35, TY - 0.4, TZ); X.tag(spk, "Чанга яригч (жолоодогч), функц үүсгэгч + өсгөгч");
  const pist = X.cyl(0.2, 0.2, 0.08, "#94a3b8", { m: 0.8 }); pist.rotation.z = Math.PI / 2; X.g.add(pist); X.tag(pist, "Хөдлөх бүлүүр (хатуу төгсгөл)");
  const prod = X.cyl(0.03, 0.03, 1, "#cbd5e1", { m: 0.8 }); prod.rotation.z = -Math.PI / 2; X.g.add(prod);
  const samp = X.cyl(0.2, 0.2, 0.5, "#fde68a", { r: 0.95 }); samp.rotation.z = -Math.PI / 2; X.g.add(samp); X.tag(samp, "Дээж (сорьцын хэлбэр Ø40 мм) + хатуу ар тал");
  const probe = X.cyl(0.012, 0.012, 6, "#64748b", { m: 0.8 }); probe.rotation.z = -Math.PI / 2; X.g.add(probe); const ptip = X.sphere(0.04, "#dc2626"); X.g.add(ptip); X.tag(ptip, "Датчик микрофон (тэнхлэгийн дагуу хөдөлнө)");
  const heap = imesh(X, new T.SphereGeometry(0.06, 8, 5, 0, TAU, 0, Math.PI / 2), own(X, "#c2a07a", { r: 0.95 }), ND); X.tag(heap, "Үйсэн нунтаг (ликоподий) — хурдны зангилаанд хуримтлагдана");
  // Доплерын зам
  X.add(X.box(12.4, 0.1, 0.5, "#64748b", { m: 0.6 }), 0, 0.3, RZ);
  const cartG = new T.Group(); X.g.add(cartG); { const b = X.rbox(1.0, 0.4, 0.6, 0.05, "#2563eb", { m: 0.3 }); cartG.add(b); const s = X.cyl(0.2, 0.25, 0.2, "#111827"); s.rotation.z = -Math.PI / 2; s.position.set(0.5, 0.55, 0); cartG.add(s); const fl = X.box(0.5, 0.3, 0.02, "#111827"); fl.position.y = 0.4; cartG.add(fl); X.tag(b, "Тэрэг + чанга яригч f₀ (кварц үүсгэгч)"); }
  const mic = X.cyl(0.06, 0.06, 0.5, "#e5e7eb", { m: 0.6 }); X.add(mic, 6.9, 0.4, RZ); X.tag(mic, "Хэмжилтийн микрофон (IEC 61672 анги 1) + жишиг чанга яригч f₀");
  X.add(X.box(0.4, 0.5, 0.4, "#111827"), 6.9, 0.3, RZ - 0.6);
  const pg = X.box(0.15, 1.0, 0.15, "#111827"); X.add(pg, 0, 0.3, RZ - 0.45); X.tag(pg, "Фото хаалга (тэрэгний хурд, туг 50.0 мм)"); X.tag(cartG.children[0], "Тэрэг + чанга яригч f₀ — цэнхэр цагираг: долгионы фронт (v/c хэтрүүлсэн)");
  const ringM = imesh(X, new T.RingGeometry(0.97, 1, 48).rotateX(-Math.PI / 2), glow(X, "#38bdf8", 0.5), 24); for (let i = 0; i < 24; i++) hide(ringM, i);
  const scr = mon(X, 3.4, 1.7, 0.9, { at: [1.2, 0, -3.0] }).scr; X.tag(scr.mesh, "Осциллограф / FFT анализатор / дуу хэмжигч");
  // ---------- загвар ----------
  const gk = () => pickK(P.gas, GASW, "air"), cS = () => { const g = GASW[gk()]; return Math.sqrt(g[0] * RGAS * (273.15 + +P.th) / g[1]); };
  // Кундт: бүлүүр x = L-д хурдны зангилаа; u(x) ∝ sin k(L − x); резонансын өсгөлт A = 1/√(sin²kL + δ²)
  const kL = () => TAU * +P.f / cS() * (+P.L / 100);
  const amp = () => { const s = Math.sin(kL()); return 1 / Math.sqrt(s * s + 0.0009 * (1 + +P.f / 1000)); };
  function dustTarget() { const k = TAU * +P.f / cS(), L = +P.L / 100, A = Math.min(1, amp() / 30); let s = 0; for (let i = 0; i < ND; i++) { const x = (i + 0.5) / ND * L, u = Math.sin(k * (L - x)); dT[i] = Math.exp(-u * u * 6 * A) * (A > 0.15 ? 1 : 0) + (A > 0.15 ? 0 : 1); s += dT[i]; } for (let i = 0; i < ND; i++) dT[i] *= ND / s; return A; }
  function heaps() { const L = +P.L / 100, pk = []; for (let i = 2; i < ND - 2; i++) if (dust[i] > 1.6 && dust[i] >= dust[i - 1] && dust[i] > dust[i + 1] && dust[i] >= dust[i - 2] && dust[i] >= dust[i + 2]) { let w = 0, s = 0; for (let j = i - 3; j <= i + 3; j++) if (j >= 0 && j < ND) { w += dust[j]; s += dust[j] * (j + 0.5); } pk.push((s / w) / ND * L * 1e3 + r.g() * 0.6); } return pk; }
  // импедансын хоолой: Делани–Базли, давхарга + агаарын зай, хатуу ар тал
  const cm = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]], cdv = (a, b) => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; };
  const ctan = (z) => { const d = Math.cos(2 * z[0]) + Math.cosh(2 * z[1]); return [Math.sin(2 * z[0]) / d, Math.sinh(2 * z[1]) / d]; };
  function refl(f, sk) {
    const s = SMP[sk], c0 = 343.2, Z0 = RHO * c0; if (!s[1]) return [0.995, 0];
    const Xd = RHO * f / s[1], w = TAU * f, Zc = [Z0 * (1 + 0.0571 * Math.pow(Xd, -0.754)), -Z0 * 0.087 * Math.pow(Xd, -0.732)], k = [w / c0 * (1 + 0.0978 * Math.pow(Xd, -0.7)), -w / c0 * 0.189 * Math.pow(Xd, -0.595)];
    const tk = ctan([k[0] * s[2], k[1] * s[2]]); let Zs;
    if (!s[3]) Zs = cdv(cm([0, -1], Zc), tk);
    else { const t0 = Math.tan(w / c0 * s[3]), Zb = [0, -Z0 / t0], jZt = cm([0, 1], cm(Zc, tk)), jZbt = cm([0, 1], cm(Zb, tk)); Zs = cm(Zc, cdv([Zb[0] + jZt[0], Zb[1] + jZt[1]], [Zc[0] + jZbt[0], Zc[1] + jZbt[1]])); }
    return cdv([Zs[0] - Z0, Zs[1]], [Zs[0] + Z0, Zs[1]]);
  }
  const alphaM = (f, sk) => { const R = refl(f, sk); return 1 - (R[0] * R[0] + R[1] * R[1]); };
  function spl(x, f, sk) { const k = TAU * f / 343.2, aw = 1.47e-3 * Math.sqrt(f), R = refl(f, sk), ea = Math.exp(aw * x), eb = Math.exp(-aw * x), pr = Math.cos(k * x) * ea + (R[0] * Math.cos(k * x) + R[1] * Math.sin(k * x)) * eb, pi = Math.sin(k * x) * ea + (R[1] * Math.cos(k * x) - R[0] * Math.sin(k * x)) * eb; return 90 + 20 * Math.log10(Math.hypot(pr, pi) + 1e-6); }
  function impEval() {
    if (prof.length < 20) return; let iMin = 0; for (let i = 1; i < prof.length; i++) if (prof[i][1] < prof[iMin][1]) iMin = i; let lmax = -1e9; for (const q of prof) lmax = Math.max(lmax, q[1]);
    const Lmin = prof[iMin][1], s = Math.pow(10, (lmax - Lmin) / 20), R = (s - 1) / (s + 1), a = 1 - R * R, am = alphaM(+P.fq, pickK(P.smp, SMP, "mel"));
    X.row([SMP[pickK(P.smp, SMP, "mel")][0], +P.fq, +lmax.toFixed(2), +Lmin.toFixed(2), +s.toFixed(3), +R.toFixed(4), +a.toFixed(3), +am.toFixed(3)]); ap.push([+P.fq, +a.toFixed(4), pickK(P.smp, SMP, "mel")]); if (ap.length > 60) ap.shift();
    const ua = 2 * R * (1 - R * R) * Math.log(10) / 20 * 0.15 * 2; X.step(2);
    X.result(`<b>SWR арга (ISO 10534-1), ${+P.fq} Гц:</b> L_max − L_min = ${nf(lmax - Lmin, 2)} дБ → s = ${nf(s, 3)}, |R| = (s − 1)/(s + 1) = ${nf(R, 4)}, <b>α = 1 − |R|² = ${pm(a, ua)}</b> (k = 2, ±0.15 дБ). Делани–Базли загвар: ${nf(am, 3)}. Эхний минимум x = ${nf(prof[iMin][0], 0)} мм — R-ийн фазыг өгнө. Хоолойн ханын алдагдал (Кирхгоф) хатуу төгсгөлд ч s-ийг хязгаартай болгоно.`);
  }
  // Доплер: тэрэг ±0.5 м-ийн хооронд тогтмол хурдтай, төгсгөлд эргэнэ
  function cartStep(h) {
    const v = +P.vc, c = cart; c.x += c.dir * v * h; const x0 = c.x - c.dir * v * h;
    if ((x0 < 0 && c.x >= 0) || (x0 > 0 && c.x <= 0)) { const vg = 0.05 / (Math.round(0.05 / v * 1e4) / 1e4); c.vg = vg * c.dir; c.pass++; dopRec(); }
    if (c.x > 0.55) { c.x = 0.55; c.dir = -1; } else if (c.x < -0.55) { c.x = -0.55; c.dir = 1; }
  }
  function fPrime() { const c = cS(), v = +P.vc * cart.dir; return +P.f0 * c / (c - v); }
  function dopRec() {
    const f1 = fPrime() + 0.02 * r.g(), df = f1 - +P.f0, c = cS(), vD = c * (1 - +P.f0 / f1), vg = cart.vg; dp.push([+vg.toFixed(4), +df.toFixed(3)]); if (dp.length > 60) dp.shift(); X.plot(0, +vg.toFixed(4), +df.toFixed(3));
    X.row([cart.dir > 0 ? "ойртох" : "холдох", +vg.toFixed(4), +f1.toFixed(2), +df.toFixed(2), +vD.toFixed(4), +((vD / vg - 1) * 100).toFixed(2)]); X.step(4);
  }
  // DFT: нийлмэл дуу, цонх, гармоник, THD
  function harm(k) { const n = []; for (let i = 1; i <= 25; i++) { let a = 0; if (k === "sin") a = i === 1 ? 1 : 0; else if (k === "sq") a = i % 2 ? 1 / i : 0; else if (k === "saw") a = 1 / i; else if (k === "cl") a = i % 2 ? Math.pow(0.72, (i - 1) / 2) : 0.04 / i; else a = (1 / i) * (1 + 1.6 * Math.exp(-((((i * +P.f1) - 900) / 450) ** 2))); n.push(a); } return n; }
  const thdT = (h) => { let s = 0; for (let i = 1; i < h.length; i++) s += h[i] * h[i]; return Math.sqrt(s) / h[0] * 100; };
  function doFFT() {
    const N = +P.nfft | 0, fs = +P.fs, f0 = +P.f1, h = harm(pickK(P.snd, SND, "saw")), w = P.win, re = new Float64Array(N), im = new Float64Array(N), rr2 = rng(seed ^ 0x7777); let cg = 0;
    for (let i = 0; i < N; i++) { const t = i / fs; let s = 0; for (let k = 0; k < h.length; k++) if (h[k]) s += h[k] * Math.sin(TAU * (k + 1) * f0 * t + k * 0.7); s += 1e-3 * rr2.g();
      const x = i / (N - 1), wv = w === "hann" ? 0.5 - 0.5 * Math.cos(TAU * x) : w === "flat" ? 0.21557895 - 0.41663158 * Math.cos(TAU * x) + 0.277263158 * Math.cos(2 * TAU * x) - 0.083578947 * Math.cos(3 * TAU * x) + 0.006947368 * Math.cos(4 * TAU * x) : 1; cg += wv; re[i] = s * wv; }
    fft(re, im); const mag = new Float64Array(N / 2); for (let i = 0; i < N / 2; i++) mag[i] = 2 * Math.hypot(re[i], im[i]) / cg;
    const df = fs / N, peak = (fT) => { const b = Math.round(fT / df); let k = clamp(b, 1, N / 2 - 2); for (let j = Math.max(1, b - 2); j <= Math.min(N / 2 - 2, b + 2); j++) if (mag[j] > mag[k]) k = j; const a = Math.log(mag[k - 1] + 1e-12), b2 = Math.log(mag[k] + 1e-12), c = Math.log(mag[k + 1] + 1e-12), d = 0.5 * (a - c) / (a - 2 * b2 + c || 1e-12); return [(k + clamp(d, -0.5, 0.5)) * df, mag[k]]; };
    const p1 = peak(f0); let s2 = 0; for (let k = 2; k <= 25 && k * f0 < fs / 2 - df; k++) s2 += peak(k * f0)[1] ** 2;
    const hT = h.filter((v, i) => (i + 1) * f0 < fs / 2); spec = { mag, df, f0m: p1[0], thd: Math.sqrt(s2) / p1[1] * 100, thdT: thdT(hT.length ? hT : [1]), alias: h.some((v, i) => v > 0.01 && (i + 1) * f0 > fs / 2), N, fs };
    const pts = [], step = Math.max(1, Math.ceil(N / 2 / 560)); for (let i = 0; i < N / 2; i += step) { let m = 0; for (let j = i; j < i + step && j < N / 2; j++) m = Math.max(m, mag[j]); pts.push([+(i * df).toFixed(1), +(20 * Math.log10(m + 1e-9)).toFixed(2)]); }
    if (ex === "fft") X.plotSet(0, pts);
  }
  // ---------- харагдац ----------
  function layout() {
    const L = +P.L / 100, xp = TX0 + L * 10, imp = ex === "imp", kd = ex === "kundt";
    pist.visible = prod.visible = kd; pist.position.set(xp, TY, TZ); prod.position.set(xp, TY, TZ); prod.scale.y = Math.max(0.05, TX0 + 10.8 - xp);
    samp.visible = probe.visible = ptip.visible = imp; const xs = TX0 + LT * 10 - 0.5; samp.position.set(xs, TY, TZ); const xm = xs - +P.xm / 100; ptip.position.set(xm, TY, TZ); probe.position.set(xm, TY, TZ);
    heap.visible = kd; cartG.visible = ringM.visible = ex === "dop";
    X.look(ex === "dop" ? [0, 0.6, RZ] : ex === "fft" ? [3, 1.2, -2.5] : [TX0 + 5, TY, TZ], ex === "dop" ? 11 : 9);
  }
  function drawHeaps() { const L = +P.L / 100; for (let i = 0; i < ND; i++) { const x = TX0 + (i + 0.5) / ND * L * 10, h = clamp(dust[i], 0.05, 4); put(heap, i, x, TY - 0.2, TZ, 0.9, h, 1.2); } heap.instanceMatrix.needsUpdate = true; }
  function chart() {
    if (ex === "kundt") X.chartCfg({ x: "x (дуу яригчаас), мм", y: "нунтгийн нягт", type: "line", series: [{ n: "Нунтаг", c: "#b45309" }], lines: [], xr: [0, +P.L * 10], yr: [0, 4], logy: false });
    else if (ex === "imp") { X.chartCfg({ x: "f, Гц", y: "α", type: "scatter", series: [{ n: "SWR хэмжсэн", c: "#dc2626" }, { n: "Делани–Базли", c: "#2563eb" }], lines: [], xr: [200, 2100], yr: [0, 1.05], logy: false }); const k = pickK(P.smp, SMP, "mel"); X.plotSet(0, ap.filter((q) => q[2] === k).map((q) => [q[0], q[1]])); const a = []; for (let f = 200; f <= 2100; f += 25) a.push([f, +alphaM(f, k).toFixed(4)]); X.plotSet(1, a); }
    else if (ex === "dop") { X.chartCfg({ x: "v (фото хаалга), м/с", y: "f′ − f₀, Гц", type: "scatter", series: [{ n: "Хэмжсэн", c: "#7c3aed" }, { n: "Шулуун (налалт ≈ f₀/c)", c: "#0f172a" }], lines: [], xr: null, yr: null, logy: false }); X.plotSet(0, dp); }
    else { X.chartCfg({ x: "f, Гц", y: "Түвшин, дБ (1 = 0 дБ)", type: "line", series: [{ n: "Амплитудын спектр", c: "#0f766e" }], lines: [{ x: +P.fs / 2, n: "f_s/2 (Найквист)", c: "#dc2626" }], xr: [0, Math.min(+P.fs / 2, 11025)], yr: [-90, 5], logy: false }); doFFT(); }
  }
  function drawScr() {
    dirty = false;
    scr.set((c, W, H) => {
      if (ex === "kundt") { const A = amp(); txt(c, `КУНДТ · ${GASW[gk()][2]} ${+P.th} °C · c = ${nf(cS(), 1)} м/с (онол)`, 22, 30, { f: F(23, 800), c: "#fde68a" });
        txt(c, `f = ${+P.f} Гц   L = ${+P.L} см   λ/2 = ${nf(cS() / (2 * +P.f) * 1e3, 1)} мм (онол)`, 22, 84, { f: F(22, 700), c: "#f8fafc" });
        txt(c, `Бүлүүр дэх дууны түвшин: ${nf(90 + 20 * Math.log10(A), 1)} дБ`, 22, 140, { f: F(30, 800), c: A > 12 ? "#86efac" : "#cbd5e1" }); c.fillStyle = "#334155"; c.fillRect(22, 178, W - 44, 26); c.fillStyle = A > 12 ? "#22c55e" : "#f59e0b"; c.fillRect(22, 178, (W - 44) * clamp(Math.log10(A) / 1.6, 0, 1), 26);
        txt(c, A > 12 ? "Резонанс — нунтаг зангилаанд хуримтлагдаж байна" : "Резонансаас гадна — f эсвэл L-г тааруул", 22, 230, { f: F(19, 600), c: "#94a3b8" }); }
      else if (ex === "imp") { const sk = pickK(P.smp, SMP, "mel"); txt(c, `ISO 10534-1 · ${SMP[sk][0]} · ${+P.fq} Гц`, 22, 30, { f: F(23, 800), c: "#93c5fd" });
        txt(c, `Датчик x = ${+P.xm} мм:  L = ${nf(spl(+P.xm / 1e3, +P.fq, sk), 2)} дБ`, 22, 88, { f: F(28, 800), c: "#f8fafc" });
        if (prof.length > 1) { let mn = 1e9, mx = -1e9; for (const q of prof) { mn = Math.min(mn, q[1]); mx = Math.max(mx, q[1]); } cplot(c, 22, 120, W - 44, H - 150, { xr: [0, 500], yr: [mn - 2, mx + 2], grid: [10, 4], xl: "x, мм", yl: "L, дБ", tr: [{ p: prof, c: "#38bdf8", w: 3 }] }); }
        else txt(c, "«Сканнердах» — датчикийг 0–500 мм-т гүйлгэж L_max, L_min олно", 22, 160, { f: F(20, 600), c: "#94a3b8" }); }
      else if (ex === "dop") { const f1 = fPrime(), fb = Math.abs(f1 - +P.f0); txt(c, `ДОПЛЕР · f₀ = ${+P.f0} Гц · c = ${nf(cS(), 1)} м/с`, 22, 30, { f: F(23, 800), c: "#c4b5fd" });
        txt(c, `f′ = ${nf(f1, 2)} Гц (харилцан тоолуур)   цохилт ${nf(fb, 2)} Гц`, 22, 80, { f: F(24, 800), c: "#f8fafc" });
        cplot(c, 22, 110, W - 44, H - 140, { xr: [0, 0.5], yr: [-2.2, 2.2], grid: [10, 4], xl: "t, с", tr: [{ f: (t) => 2 * Math.cos(Math.PI * fb * t) * Math.sin(TAU * 60 * t), n: 600, c: "#a78bfa", w: 1.5 }, { f: (t) => 2 * Math.abs(Math.cos(Math.PI * fb * t)), n: 200, c: "#fde68a", w: 2 }] }); }
      else if (spec) { txt(c, `FFT · ${SND[pickK(P.snd, SND, "saw")]} · f₀ = ${+P.f1} Гц`, 22, 30, { f: F(22, 800), c: "#5eead4" });
        txt(c, `f_s = ${+P.fs / 1e3} кГц  N = ${spec.N}  Δf = ${nf(spec.df, 2)} Гц  цонх: ${P.win === "hann" ? "Ханн" : P.win === "flat" ? "flat-top" : "тэгш өнцөгт"}`, 22, 76, { f: F(20, 700), c: "#cbd5e1" });
        txt(c, `f₀ (оргил) = ${nf(spec.f0m, 2)} Гц   THD = ${nf(spec.thd, 1)} %`, 22, 130, { f: F(30, 800), c: "#f8fafc" });
        txt(c, spec.alias ? "АНХААР: f_s/2-оос дээш гармоник → алиас (шүүлтүүргүй)" : "Алиасгүй (бүх гармоник f_s/2-оос доош)", 22, 190, { f: F(20, 700), c: spec.alias ? "#fca5a5" : "#86efac" }); }
    });
  }
  function setEx(to) {
    swapEx(X, I, keep, ex === to ? null : ex, to, COLS); ex = to; scan = -1;
    X.act("go", { n: ex === "kundt" ? "Резонанс хайх (f)" : ex === "imp" ? "Сканнердах (0–500 мм)" : ex === "dop" ? "Тэрэг хөдөлгөх" : "Спектр бүртгэх", on: false });
    X.act("fit", { n: ex === "kundt" ? "Нунтгийн оргил хэмжих" : ex === "imp" ? "α тооцох" : ex === "dop" ? "c-г налалтаас тооцох" : "Харьцуулах (бүх цонх)", disabled: false });
    if (ex !== "dop") { cart.v = 0; X.act("go", { on: false }); }
    layout(); chart(); dirty = true;
  }

  const I = {
    title: "Акустик: Кундтын хоолой, SWR аргаар шингээлтийн коэффициент, Доплер ба цохилт, нийлмэл дууны DFT",
    goal: "Кундтын хоолойд резонанс үүсгэж <b>нунтгийн зангилааны алхмаар</b> дууны хурдыг (хий, температураар) тодорхойлох; <b>ISO 10534-1 зогсонги долгионы харьцааны (SWR) аргаар</b> сорьцын шингээлтийн коэффициент α-г давтамжаар хэмжиж <b>Делани–Базлийн</b> загвартай харьцуулах; хөдөлгөөнт эхийн <b>Доплерын шилжилт ба цохилтоос</b> хурд ба c-г олох; нийлмэл дууны <b>DFT спектр</b>, цонх, алиас, THD-г шинжлэх.",
    kit: ["Шилэн/импедансын хоолой Ø40 мм × 1.0 м, чанга яригч, функц үүсгэгч, өсгөгч", "Хөдлөх бүлүүр, үйсэн нунтаг; датчик микрофон + тэрэг", "Дээж: меламин хөөс, эрдэс хөвөн (50 мм), агаарын зай", "Шугаман зам, тэрэг + чанга яригч f₀, фото хаалга, харилцан (reciprocal) давтамж тоолуур", "IEC 61672 анги 1 микрофон, FFT анализатор (N ≤ 4096)"],
    theory: "<p><b>Кундт:</b> хатуу төгсгөлтэй хоолойд резонанс L = nλ/2; хурдны зангилаа (даралтын оргил) хоорондын зай λ/2 ⇒ <b>c = 2f·Δx</b>. Хийн онол c = √(γRT/M) (агаар 20 °C-д 343 м/с). Зангилааны байрлалыг xₙ = x₀ + n·(λ/2) шулуунаар тааруулж u(λ/2) = s_b.</p>" +
      "<p><b>SWR арга (ISO 10534-1):</b> хоолойд p(x) = p₀(e<sup>jkx</sup> + R·e<sup>−jkx</sup>); датчикаар L_max, L_min хэмжиж s = 10<sup>ΔL/20</sup>, |R| = (s − 1)/(s + 1), <b>α = 1 − |R|²</b>; эхний минимумын байрлал R-ийн фазыг өгнө. Хүчинтэй муж: f &lt; 0.58c/d (d = 40 мм ⇒ ≈ 5 кГц). <b>Делани–Базли:</b> X = ρ₀f/σ, Z_c = ρ₀c₀(1 + 0.0571X<sup>−0.754</sup> − j0.087X<sup>−0.732</sup>), k = (ω/c₀)(1 + 0.0978X<sup>−0.700</sup> − j0.189X<sup>−0.595</sup>); хатуу ар талтай давхарга Z_s = −jZ_c·cot(kd); агаарын зайтай бол эсэргүүцлийн шилжүүлгээр. σ — урсгалын эсэргүүцэл (сургалтын утга).</p>" +
      "<p><b>Доплер:</b> хөдөлгөөнт эх, суурин хүлээн авагч: f′ = f₀·c/(c ∓ v); жишиг f₀-тай нийлэхэд цохилт f_b = |f′ − f₀| ≈ f₀·v/c ⇒ f′ − f₀ ба v-ийн шулууны налалт = f₀/c.</p>" +
      "<p><b>DFT:</b> Δf = f_s/N; f_s/2-оос дээш давтамж алиас болно; цонх (Ханн, flat-top) нь дагалдах алдагдлыг (leakage) бууруулж, flat-top амплитудыг нарийн өгнө. THD = √(ΣV_n²)/V₁ (n ≥ 2). Оргилын давтамжийг логарифм параболоор интерполяцлана.</p>",
    safety: "Резонансын үед хоолой дахь дууны түвшин 120 дБ хүрч болно — чихэвч зүү, өсгөгчийг багаас нэмэгдүүл. Шилэн хоолойг бат бэх тулгуурт бэхэл. Гелий/CO₂-ийг даралтын бууруулагчаар бага урсгалтай оруул, өрөөг агааржуул. Тэрэгний замын төгсгөлд хамгаалалтын хаалт байх.",
    steps: ["Кундтын хоолойд резонансыг олж нунтгийн оргилуудаас c-г тооцно", "Өөр хий/температурт c-г онолтой харьцуулна", "Импедансын хоолойд SWR-ийг сканнердаж α(f)-г хэмжинэ", "Дээжүүдийн α(f)-г Делани–Базлитай харьцуулна", "Тэрэгний хурдыг өөрчилж f′ − f₀–v-ээс c-г олно", "Дууны спектрийг цонх, f_s, N-ээр харьцуулж THD, алиасыг дүгнэнэ"],
    params: [
      { k: "ex", n: "Туршилт", opts: [["kundt", "Кундтын хоолой"], ["imp", "Импедансын хоолой (SWR)"], ["dop", "Доплер ба цохилт"], ["fft", "Нийлмэл дууны DFT"]], v: "kundt" },
      { k: "gas", n: "Хоолой дахь хий", opts: Object.entries(GASW).map(([k, v]) => [k, v[2]]), v: "air" },
      { k: "th", n: "Температур θ", u: "°C", min: -10, max: 40, step: 0.5, v: 20 },
      { k: "f", n: "Давтамж (Кундт)", u: "Гц", min: 300, max: 3000, step: 1, v: 1200 },
      { k: "L", n: "Бүлүүрийн байрлал L", u: "см", min: 40, max: 98, step: 0.1, v: 80 },
      { k: "smp", n: "Дээж", opts: Object.entries(SMP).map(([k, v]) => [k, v[0]]), v: "mel" },
      { k: "fq", n: "Терц давтамж (ISO 266)", opts: [250, 315, 400, 500, 630, 800, 1000, 1250, 1600, 2000].map((f) => [f, f + " Гц"]), v: 1000 },
      { k: "xm", n: "Датчикийн зай x (дээжээс)", u: "мм", min: 0, max: 500, step: 1, v: 100 },
      { k: "f0", n: "Эхийн давтамж f₀", u: "Гц", min: 1000, max: 8000, step: 10, v: 4000 },
      { k: "vc", n: "Тэрэгний хурд v", u: "м/с", min: 0.1, max: 2.5, step: 0.05, v: 0.8 },
      { k: "snd", n: "Дуу", opts: Object.entries(SND), v: "saw" },
      { k: "f1", n: "Үндсэн давтамж f₀ (DFT)", u: "Гц", min: 100, max: 2000, step: 1, v: 440 },
      { k: "fs", n: "Түүвэрлэлт f_s", opts: [[8000, "8 кГц"], [22050, "22.05 кГц"], [44100, "44.1 кГц"]], v: 22050 },
      { k: "nfft", n: "DFT урт N", opts: [[1024, "1024"], [4096, "4096"]], v: 4096 },
      { k: "win", n: "Цонх", opts: [["rect", "Тэгш өнцөгт"], ["hann", "Ханн"], ["flat", "Flat-top"]], v: "hann" },
    ],
    actions: [{ k: "go", n: "Резонанс хайх (f)", pri: true, icon: "play" }, { k: "fit", n: "Нунтгийн оргил хэмжих", icon: "ruler" }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "new", n: "Шинэ seed", icon: "shuffle" }],
    chart: { x: "x, мм", y: "нягт", type: "line", series: [{ n: "Нунтаг" }] },
    cols: COLS.kundt,
    view: { pos: [0, 7.5, 11.5], target: [0, 0.9, 0] },
    reset() { seed = newSeed(); r = rng(seed); dust.fill(1); prof = []; kp = []; dp = []; ap = []; Object.assign(cart, { x: -0.5, v: 0, dir: 1, vg: 0, pass: 0 }); rgt.fill(99); for (let i = 0; i < 24; i++) hide(ringM, i); ringM.instanceMatrix.needsUpdate = true; X.result(null); setEx(pickK(P.ex, COLS, "kundt")); drawHeaps(); },
    onParam(k) {
      if (k === "ex") { setEx(pickK(P.ex, COLS, "kundt")); return; }
      if (k === "L") layout(); if (k === "xm") layout();
      if (ex === "imp" && (k === "smp" || k === "fq")) { prof = []; chart(); }
      if (ex === "fft" && ["snd", "f1", "fs", "nfft", "win"].includes(k)) chart();
      dirty = true;
    },
    onAction(k) {
      if (k === "new") { I.reset(); return; }
      if (ex === "kundt") {
        if (k === "go") { const c = cS(), L = +P.L / 100, n = Math.max(1, Math.round(2 * L * +P.f / c)), f = clamp(Math.round(n * c / (2 * L)), 300, 3000); X.setParam("f", f); X.note(`Резонанс: n = ${n}, f ≈ ${f} Гц (бүлүүр дэх түвшин хамгийн их)`); X.step(0); }
        else if (k === "fit" || k === "rec") { const pk = heaps(); if (pk.length < 3) { X.note("Нунтгийн оргил тод бус — резонанст тааруулаад 2–3 с хүлээ", true); return; }
          const f = lfit(pk.map((x, i) => [i, x])), h2 = f.b, U = 2 * Math.hypot(f.sb, 0.5 / Math.sqrt(3) / Math.sqrt(pk.length)) * tq(Math.max(1, f.n - 2)) / 2, c = 2 * +P.f * h2 / 1e3, Uc = 2 * +P.f * U / 1e3, ct = cS();
          X.row([GASW[gk()][2], +P.th, +P.f, pk.length, +h2.toFixed(2), pm(c, Uc), +ct.toFixed(1)]); kp.push([+P.th, c, gk()]); X.step(0); if (kp.length > 1) X.step(1);
          X.result(`<b>Кундт:</b> ${pk.length} оргил, λ/2 = ${pm(h2, U)} мм (шулуун xₙ = x₀ + n·λ/2) → <b>c = 2f·λ/2 = ${pm(c, Uc)} м/с</b>; онол √(γRT/M) = ${nf(ct, 1)} м/с — ${enTxt(En(c, Uc, ct, ct * 0.002))}.`); }
      } else if (ex === "imp") {
        if (k === "go") { scan = 0; sT = 0; prof = []; X.act("go", { on: true }); }
        else if (k === "fit") impEval();
        else if (k === "rec") { const L1 = spl(+P.xm / 1e3, +P.fq, pickK(P.smp, SMP, "mel")) + 0.05 * r.g(); prof.push([+P.xm, +L1.toFixed(2)]); prof.sort((a, b) => a[0] - b[0]); X.note(`x = ${+P.xm} мм: ${nf(L1, 2)} дБ`); }
      } else if (ex === "dop") {
        if (k === "go") { cart.v = cart.v ? 0 : 1; X.act("go", { on: !!cart.v, n: cart.v ? "Тэрэг зогсоох" : "Тэрэг хөдөлгөх" }); X.step(3); }
        else if (k === "fit") { if (dp.length < 3) { X.note("Ойртох ба холдох чиглэлд хэд хэдэн хурдаар өнгөрүүл (≥ 3 цэг)", true); return; }
          const f = lfit(dp), c = +P.f0 / f.b, Uc = 2 * c * f.sb / Math.abs(f.b) * tq(f.n - 2) / 2, ct = cS(); let xm = 0; for (const q of dp) xm = Math.max(xm, Math.abs(q[0]));
          X.plotSet(1, seg([-xm, f.a - f.b * xm], [xm, f.a + f.b * xm])); X.step(4);
          X.result(`<b>Доплер:</b> f′ − f₀ = a + b·v, b = ${nf(f.b, 3)} Гц/(м/с) → <b>c = f₀/b = ${pm(c, Uc)} м/с</b> (k = t₉₅, n = ${f.n}); θ = ${+P.th} °C-ийн онол ${nf(ct, 1)} м/с — ${enTxt(En(c, Uc, ct))}. Огтлол a ≈ 0 (${nf(f.a, 3)} Гц) — үүсгэгчийн давтамжийн зөрүүг илтгэнэ.`); }
        else if (k === "rec") X.note("Тэрэг фото хаалгаар өнгөрөх бүрт автоматаар бүртгэгдэнэ");
      } else {
        if (k === "go" || k === "rec") { if (!spec) doFFT(); const sk = pickK(P.snd, SND, "saw"); X.row([SND[sk].split(" (")[0], +P.f1, +P.fs / 1e3, spec.N, P.win, +spec.df.toFixed(3), +spec.f0m.toFixed(3), +spec.thd.toFixed(2), +spec.thdT.toFixed(2)]); X.step(5);
          X.result(`<b>DFT:</b> f₀ = ${nf(spec.f0m, 2)} Гц (бодит ${+P.f1}, зөрүү ${nf(spec.f0m - +P.f1, 2)} Гц, Δf = ${nf(spec.df, 2)}); THD = ${nf(spec.thd, 1)} % (f_s/2 хүртэлх гармоникаар онол ${nf(spec.thdT, 1)} %). ${spec.alias ? "Алиас: f_s/2-оос дээш гармоник доош нугалагдсан — аналог шүүлтүүр шаардлагатай." : ""} ${P.win === "rect" ? "Тэгш өнцөгт цонхонд оргилын хоорондох дагалдах түвшин өндөр." : ""}`); }
        else if (k === "fit") { const w0 = P.win, out = []; for (const w of ["rect", "hann", "flat"]) { P.win = w; doFFT(); out.push(`${w === "rect" ? "тэгш өнцөгт" : w === "hann" ? "Ханн" : "flat-top"}: f₀ ${nf(spec.f0m, 2)} Гц, THD ${nf(spec.thd, 1)} %`); } P.win = w0; doFFT(); X.result(`<b>Цонхны харьцуулалт:</b> ${out.join("; ")}. Онол THD ${nf(spec.thdT, 1)} %. Flat-top — амплитуд, Ханн — давтамжийн ялгалт сайн.`); X.step(5); }
      }
      dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); tt += dt;
      if (ex === "kundt") { const A = dustTarget(), rate = 1.2 * A * A + 0.05; for (let i = 0; i < ND; i++) dust[i] += (dT[i] - dust[i]) * (1 - Math.exp(-rate * dt)); rf += dt; if (rf > 0.25) { rf = 0; drawHeaps(); for (let i = 0; i < ND; i += 2) { const q = dpl[i / 2]; q[0] = +((i + 0.5) / ND * +P.L * 10).toFixed(1); q[1] = +dust[i].toFixed(3); } X.plotSet(0, dpl); dirty = true; } }
      if (scan >= 0) { sT += dt; if (sT >= 0.05) { sT = 0; const x = scan * 5; X.setParam("xm", x); const L1 = spl(x / 1e3, +P.fq, pickK(P.smp, SMP, "mel")) + 0.05 * r.g(); prof.push([x, +L1.toFixed(2)]); layout(); scan++; if (x >= 500) { scan = -1; X.act("go", { on: false }); impEval(); } } dirty = true; }
      if (ex === "dop") {
        if (cart.v) { const n = Math.ceil(dt / 0.002); for (let i = 0; i < n; i++) cartStep(dt / n); }
        cartG.position.set(cart.x * 10, 0.35, RZ);
        // долгионы фронт: v/c-г 0.3 болгож хэтрүүлсэн харагдац
        rf += dt; if (cart.v && rf > 0.04) { rf = 0; rgx[rgi] = cart.x * 10; rgt[rgi] = 0; rgi = (rgi + 1) % 24; }
        const cv = 10 * +P.vc / 0.3; for (let i = 0; i < 24; i++) { rgt[i] += dt; const rr2 = rgt[i] * cv; if (rr2 > 8 || !cart.v) { hide(ringM, i); continue; } put(ringM, i, rgx[i], 0.9, RZ, rr2 + 0.001, 1, rr2 + 0.001); }
        ringM.instanceMatrix.needsUpdate = true; dirty = true;
      }
      if (dirty && g8(dt)) drawScr();
    },
    read() {
      if (ex === "kundt") return [["c (онол)", nf(cS(), 1), "м/с"], ["λ/2 (онол)", nf(cS() / (2 * +P.f) * 1e3, 1), "мм"], ["Резонансын өсгөлт", nf(amp(), 1)], ["Оргил", heaps().length]];
      if (ex === "imp") return [["L (датчик)", nf(spl(+P.xm / 1e3, +P.fq, pickK(P.smp, SMP, "mel")), 2), "дБ"], ["α (загвар)", nf(alphaM(+P.fq, pickK(P.smp, SMP, "mel")), 3)], ["Сканнерын цэг", prof.length]];
      if (ex === "dop") return [["f′", nf(fPrime(), 2), "Гц"], ["Тэрэг x", nf(cart.x, 3), "м"], ["v (хаалга)", nf(cart.vg, 3), "м/с"], ["Цэг", dp.length]];
      return spec ? [["Δf", nf(spec.df, 2), "Гц"], ["f₀ (оргил)", nf(spec.f0m, 2), "Гц"], ["THD", nf(spec.thd, 1), "%"]] : [];
    },
    busy: () => scan >= 0 || (ex === "dop" && !!cart.v),
    snap: () => ({ seed, ex, dp: dp.slice(-60), ap: ap.slice(-60), pr: prof.slice(-101) }),
    load(s) {
      if (!s || typeof s !== "object") return; const ns = (+s.seed >>> 0) || seed; if (ns !== seed) { seed = ns; r = rng(seed); }
      const arr = (a, n) => Array.isArray(a) ? a.slice(-n).filter((q) => Array.isArray(q) && Number.isFinite(+q[0]) && Number.isFinite(+q[1])) : [];
      dp = arr(s.dp, 60).map((q) => [+q[0], +q[1]]); ap = arr(s.ap, 60).map((q) => [+q[0], +q[1], pickK(q[2], SMP, "mel")]); if (scan < 0) prof = arr(s.pr, 101).map((q) => [+q[0], +q[1]]);
      const e2 = pickK(s.ex, COLS, ex); if (e2 !== ex) setEx(e2); dirty = true;
    },
    dispose() {},
  };
  return I;
};

/* ======================= semi — R(T) ба n(T), PN шилжилтийн бүсийн 3D диаграмм, C–V ======================= */
M.semi = (X) => {
  const P = X.p, KEV = 8.617333e-5, NPT = 121, BXc = 2.2, BYc = 0.7, BW = 4.8, BH = 2.8;
  const MAT = {
    si: { n: "Si", eg0: 1.170, a: 4.73e-4, b: 636, Nc: 2.8e19, Nv: 1.04e19, mn: 1417, an: 2.42, mp: 471, ap: 2.2, er: 11.7, Ed: 0.045, dop: "P" },
    ge: { n: "Ge", eg0: 0.7437, a: 4.774e-4, b: 235, Nc: 1.04e19, Nv: 6.0e18, mn: 3900, an: 1.66, mp: 1900, ap: 2.33, er: 16.0, Ed: 0.0127, dop: "As" },
    gaas: { n: "GaAs", eg0: 1.519, a: 5.405e-4, b: 204, Nc: 4.7e17, Nv: 9.0e18, mn: 8500, an: 1.0, mp: 400, ap: 2.1, er: 12.9, Ed: 0.0058, dop: "Si" } };
  const COLS = { rt: ["T, К", "I, А", "V, В", "ρ, Ом·см", "n (онол), см⁻³", "Муж"], pn: ["N_A, см⁻³", "N_D, см⁻³", "V, В", "V_bi, В", "W, мкм", "x_n, мкм", "x_p, мкм", "E_max, кВ/см"], cv: ["V, В", "C, пФ", "1/C², пФ⁻²", "W, мкм", "N(W), см⁻³"] };
  const keep = {}, g8 = gate(8), e10 = (v) => Math.pow(10, +v);
  let seed = 1, r = rng(1), ex = "rt", dirty = true, sw = -1, sT = 0, rt = [], cv = [], open0 = 0, opened = false, lastC = null;
  const mk = () => MAT[pickK(P.mat, MAT, "si")], Eg = (m, T) => m.eg0 - m.a * T * T / (T + m.b);
  // ---------- 3D: криостат, багаж, бүсийн диаграмм ----------
  const CX = -4.6, CZ = -0.6;
  X.add(X.box(1.4, 0.2, 1.4, "#1f2937"), CX, 0, CZ); X.add(X.cyl(0.1, 0.1, 1.2, "#94a3b8", { m: 0.8 }), CX, 0.2, CZ);
  const cryo = X.cyl(0.55, 0.55, 1.6, "#cbd5e1", { m: 0.85, r: 0.25 }); X.add(cryo, CX, 1.4, CZ); X.tag(cryo, "Хаалттай циклийн He криостат + халаагч (25–700 К), вакуум бүрхүүл");
  const win = X.cyl(0.25, 0.25, 0.05, own(X, "#93c5fd", { op: 0.6 })); win.rotation.x = Math.PI / 2; X.add(win, CX, 2.0, CZ + 0.55); X.tag(win, "Сапфир цонх");
  const smp = X.box(0.5, 0.04, 0.2, "#475569", { m: 0.7 }); X.add(smp, CX, 2.0, CZ + 0.4); X.tag(smp, "Дээж 10 × 2 × 0.5 мм, 4 контакт (I: төгсгөл, V: 5 мм зай)");
  for (const dx of [-0.22, -0.08, 0.08, 0.22]) X.add(X.tube([[CX + dx, 2.02, CZ + 0.4], [CX + dx * 2, 2.6, CZ + 0.2], [CX + 1.6, 2.2, CZ - 0.8], [-2.2, 0.9, -2.3]], 0.012, dx < -0.1 || dx > 0.1 ? "#dc2626" : "#2563eb"));
  const tctl = X.box(1.0, 0.5, 0.8, "#0f172a"); X.add(tctl, CX + 1.6, 0, CZ + 0.9); X.tag(tctl, "Температурын хянагч (Si диод мэдрэгч, PID)");
  const scr = mon(X, 3.2, 1.6, 0.85, { at: [-1.6, 0, -2.6] }).scr; X.tag(scr.mesh, "SMU (эх үүсвэр-хэмжигч) / LCR метр 1 МГц");
  const bd = new T.Group(); bd.position.set(BXc, BYc, 0); X.g.add(bd);
  const back = X.box(BW + 0.4, BH + 0.5, 0.06, own(X, "#0b1220", { r: 0.9 })); back.position.set(0, -0.1, -0.75); bd.add(back); X.tag(back, "PN шилжилтийн энергийн бүсийн диаграмм (x — зай, y — энерги, z — гүн)");
  function ribbon(hex) {
    const g = new T.BufferGeometry(), pos = new Float32Array(NPT * 2 * 3), idx = []; for (let i = 0; i < NPT - 1; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    g.setAttribute("position", new T.BufferAttribute(pos, 3)); g.setIndex(idx); const m = new T.Mesh(g, own(X, hex, { side: true, e: hex, ei: 0.35, op: 0.85 })); m.frustumCulled = false; bd.add(m); return { m, pos, g };
  }
  const rEc = ribbon("#2563eb"), rEv = ribbon("#dc2626"), rFn = ribbon("#22c55e"), rFp = ribbon("#a855f7");
  const dep = X.box(1, BH + 0.3, 1.3, own(X, "#fde68a", { op: 0.12 })); dep.position.y = -0.25; bd.add(dep); X.tag(dep, "Хоосорсон давхарга (W = x_n + x_p)");
  const NCR = 420, crs = cloud(X, NCR, 0.09, { parent: bd });
  const lbl = [X.label("p-тал", [BXc - BW / 2 + 0.4, BYc + BH + 0.1, 0]), X.label("n-тал", [BXc + BW / 2 - 0.4, BYc + BH + 0.1, 0])];
  // ---------- загвар ----------
  function car(m, ND, T) {
    const kT = KEV * T, eg = Eg(m, T), Nc = m.Nc * Math.pow(T / 300, 1.5), Nv = m.Nv * Math.pow(T / 300, 1.5);
    const f = (EF) => Nv * Math.exp(-EF / kT) + ND / (1 + 2 * Math.exp((EF - (eg - m.Ed)) / kT)) - Nc * Math.exp((EF - eg) / kT);
    let lo = -0.3, hi = eg + 0.3; for (let i = 0; i < 90; i++) { const mid = 0.5 * (lo + hi); if (f(mid) > 0) lo = mid; else hi = mid; }
    const EF = 0.5 * (lo + hi); return { n: Nc * Math.exp((EF - eg) / kT), p: Nv * Math.exp(-EF / kT), EF, eg, ni: Math.sqrt(Nc * Nv) * Math.exp(-eg / (2 * kT)) };
  }
  const mob = (m, T, N) => { const ii = 4e3 * Math.pow(T / 100, 1.5) * (1e16 / Math.max(N, 1e12)); return [1 / (1 / (m.mn * Math.pow(T / 300, -m.an)) + 1 / ii), 1 / (1 / (m.mp * Math.pow(T / 300, -m.ap)) + 1 / (ii * 0.6))]; };
  function rho(T) { const m = mk(), ND = e10(P.lND), c = car(m, ND, T), u = mob(m, T, ND); return { rho: 1 / (QE * (c.n * u[0] + c.p * u[1])), c }; }
  function rtPoint(T) {
    const q = rho(T), R = q.rho * 0.5 / (0.2 * 0.05), I = clamp(Math.pow(10, Math.floor(Math.log10(1 / R))), 1e-9, 1e-2), V = I * R * (1 + 0.002 * r.g()) + 2e-6 * r.g(), rm = V / I * 0.2 * 0.05 / 0.5;
    return { T, I, V, rm, n: q.c.n, reg: q.c.n < 0.5 * e10(P.lND) ? "хөлдөлт" : q.c.ni > e10(P.lND) ? "дотоод" : "хольцын" };
  }
  function rtFit() {
    const m = mk(), ND = e10(P.lND), A = [], B = [], cor = !!P.mc;
    for (const q of rt) { const c = car(m, ND, q[0]), s = 1 / q[1], x = 1 / (KEV * q[0]), mu = cor ? Math.pow(q[0] / 300, -m.an) : 1; if (c.ni > 2 * ND) A.push([x, Math.log(s / Math.pow(q[0], 1.5) / mu)]); else if (c.n < 0.3 * ND) B.push([x, Math.log(s / Math.pow(q[0], 0.75) / mu)]); }
    const fa = lfit(A), fb = lfit(B), out = [];
    if (fa && A.length >= 4) { const eg = -2 * fa.b, U = 2 * 2 * fa.sb * tq(fa.n - 2) / 2, Tm = mean(A.map((q) => 1 / (KEV * q[0]))), d = -m.a * Tm * (Tm + 2 * m.b) / (Tm + m.b) ** 2, egl = Eg(m, Tm) - Tm * d;
      out.push(`дотоод муж (${A.length} цэг, ${nf(1 / (KEV * A[0][0]), 0)}–${nf(1 / (KEV * A[A.length - 1][0]), 0)} К): ln(σ/T<sup>3/2</sup>${cor ? "·T<sup>a</sup>" : ""}) налалт → <b>E_g(0) = ${pm(eg, U)} эВ</b>; Варшнигийн шугаман экстраполяц ${nf(egl, 3)} эВ (E_g(${nf(Tm, 0)} К) = ${nf(Eg(m, Tm), 3)} эВ) — ${enTxt(En(eg, U, egl))}${cor ? "" : "; хөдөлгөөнт чанарын T<sup>−a</sup>-г засаагүй"}`); X.step(1); }
    if (fb && B.length >= 3) { const ed = -2 * fb.b, U = 2 * 2 * fb.sb * tq(fb.n - 2) / 2; out.push(`хөлдөлтийн муж: <b>E_d = ${pm(ed * 1e3, U * 1e3)} мэВ</b> (${m.dop} донор, лавлах ${nf(m.Ed * 1e3, 1)} мэВ)`); X.step(2); }
    if (!out.length) { X.note("Температурын сканнер хий (25–700 К) — дотоод ба хөлдөлтийн мужид цэг хэрэгтэй", true); return; }
    X.result(`<b>Arrhenius шинжилгээ:</b> ${out.join("; ")}.`);
  }
  // PN: огцом шилжилт, хоосролтын ойролцоолол
  function pn() {
    const m = mk(), T = 300, kT = KEV * T, NA = e10(P.lNA), ND = e10(P.lND), V = +P.vb, eg = Eg(m, T), Nc = m.Nc, Nv = m.Nv, ni = Math.sqrt(Nc * Nv) * Math.exp(-eg / (2 * kT));
    const vbi = kT * Math.log(NA * ND / (ni * ni)), Vd = Math.max(0.02, vbi - V), eps = m.er * EPS0, NAm = NA * 1e6, NDm = ND * 1e6, W = Math.sqrt(2 * eps * Vd * (NAm + NDm) / (QE * NAm * NDm));
    const xn = W * NAm / (NAm + NDm), xp = W * NDm / (NAm + NDm), Em = QE * NDm * xn / eps, EFp = kT * Math.log(Nv / NA); return { m, kT, NA, ND, V, eg, vbi, Vd, W, xn, xp, Em, EFp, eps, NAm, NDm };
  }
  function psi(s, x) { if (x <= -s.xp) return 0; if (x >= s.xn) return s.Vd; if (x < 0) return QE * s.NAm / (2 * s.eps) * (x + s.xp) ** 2; return s.Vd - QE * s.NDm / (2 * s.eps) * (s.xn - x) ** 2; }
  function drawBands() {
    const s = pn(), xr = Math.max(1.6 * Math.max(s.xn, s.xp) * 2, 0.2e-6), Emin = -s.Vd - 0.25, Emax = s.eg + 0.35, sx = (x) => x / xr * BW / 2, sy = (E) => (E - Emin) / (Emax - Emin) * BH;
    const set = (rb, fn) => { for (let i = 0; i < NPT; i++) { const x = -xr + 2 * xr * i / (NPT - 1), E = fn(x), k = i * 6; rb.pos[k] = sx(x); rb.pos[k + 1] = sy(E); rb.pos[k + 2] = -0.6; rb.pos[k + 3] = sx(x); rb.pos[k + 4] = sy(E); rb.pos[k + 5] = 0.6; } rb.g.attributes.position.needsUpdate = true; rb.g.computeVertexNormals(); rb.g.computeBoundingSphere(); };
    set(rEc, (x) => s.eg - psi(s, x)); set(rEv, (x) => -psi(s, x)); // квази-Ферми: нүхний F_p нь n-талд, электроны F_n нь p-талд диффузын уртаар E_F руу тайвширна (F_n − F_p = qV)
    set(rFp, (x) => x < s.xn ? s.EFp : s.EFp + s.V * (1 - Math.exp(-(x - s.xn) / (xr * 0.3)))); set(rFn, (x) => x > -s.xp ? s.EFp + s.V : s.EFp + s.V * Math.exp((x + s.xp) / (xr * 0.3)));
    dep.scale.x = Math.max(0.02, sx(s.xn) - sx(-s.xp)); dep.position.x = (sx(s.xn) + sx(-s.xp)) / 2;
    const ce = X.col("#38bdf8"), ch = X.col("#fb7185"), cd = X.col("#fbbf24"), ca = X.col("#22d3ee"), rr = rng(seed ^ 0x3c3c); let k = 0;
    const put3 = (x, E, c, z) => { if (k >= NCR) return; crs.pos[k * 3] = sx(x); crs.pos[k * 3 + 1] = sy(E); crs.pos[k * 3 + 2] = z; crs.col[k * 3] = c.r; crs.col[k * 3 + 1] = c.g; crs.col[k * 3 + 2] = c.b; k++; };
    for (let i = 0; i < 130; i++) { const x = s.xn + (xr - s.xn) * rr(); put3(x, s.eg - s.Vd + s.kT * Math.log(1 / (rr() || 1e-9)) * 1.5, ce, (rr() - 0.5) * 1.1); }
    for (let i = 0; i < 130; i++) { const x = -xr + (xr - s.xp) * rr(); put3(x, -s.kT * Math.log(1 / (rr() || 1e-9)) * 1.5, ch, (rr() - 0.5) * 1.1); }
    const inj = clamp(Math.exp(Math.min(30, s.V / s.kT)) * 1e-9, 0, 1); for (let i = 0; i < 60 * inj; i++) { const x = -s.xp - xr * 0.3 * Math.log(1 / (rr() || 1e-9)) * 0.5; put3(Math.max(-xr, x), s.eg - psi(s, x) + s.kT * rr(), ce, (rr() - 0.5) * 1.1); const y = s.xn + xr * 0.3 * Math.log(1 / (rr() || 1e-9)) * 0.5; put3(Math.min(xr, y), -psi(s, y) - s.kT * rr(), ch, (rr() - 0.5) * 1.1); }
    for (let i = 0; i < 40; i++) { put3(rr() * s.xn, Emin + 0.08, cd, (rr() - 0.5) * 1.1); put3(-rr() * s.xp, Emin + 0.08, ca, (rr() - 0.5) * 1.1); }
    crs.upd(k);
    if (ex === "pn") { const a = [], b = [], c = [], d = []; for (let i = 0; i <= 80; i++) { const x = -xr + 2 * xr * i / 80, xm = +(x * 1e6).toFixed(4); a.push([xm, +(s.eg - psi(s, x)).toFixed(4)]); b.push([xm, +(-psi(s, x)).toFixed(4)]); c.push([xm, +(x < s.xn ? s.EFp : s.EFp + s.V).toFixed(4)]); d.push([xm, +(x > -s.xp ? s.EFp + s.V : s.EFp).toFixed(4)]); } X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, c); X.plotSet(3, d); }
    return s;
  }
  // C–V: p⁺n, A = 1 мм², N_D(x): жигд эсвэл эпи давхарга (2 мкм) + субстрат ×30
  const AREA = 1e-6, TEPI = 2e-6, CPAR = 1.6e-12;
  function cvC(V) {
    const m = mk(), N1 = e10(P.lND) * 1e6, N2 = P.prof === "epi" ? N1 * 30 : N1, eps = m.er * EPS0, kT = KEV * 300, eg = Eg(m, 300), ni = Math.sqrt(m.Nc * m.Nv) * Math.exp(-eg / (2 * kT)) * 1e6;
    const vbi = kT * Math.log(1e25 * N1 / (ni * ni)), Vd = Math.max(0.01, vbi - V), q2 = 2 * eps * Vd / QE; let W = Math.sqrt(q2 / N1); if (W > TEPI) W = Math.sqrt((q2 - N1 * TEPI * TEPI + N2 * TEPI * TEPI) / N2);
    return { C: eps * AREA / W, W, vbi };
  }
  function cvEval() {
    if (cv.length < 6) { X.note("C–V сканнер хий (0 → −10 В)", true); return; }
    const pts = cv.map((q) => [q[0], 1 / ((q[1] - (opened ? open0 : 0)) ** 2)]), lin = pts.filter((q, i) => i < Math.max(6, pts.length * 0.35) || P.prof !== "epi"), f = lfit(lin), m = mk(), eps = m.er * EPS0;
    const N = -2 / (QE * eps * AREA * AREA * f.b) / 1e6, vb = -f.a / f.b, uN = Math.abs(N * f.sb / f.b), Nr = e10(P.lND), vr = cvC(0).vbi;
    X.plotSet(1, seg([0, f.a], [-10, f.a - 10 * f.b]).map((q) => [q[0], +(q[1] * 1e-24).toFixed(8)])); X.step(4); if (opened) X.step(5);
    X.result(`<b>C–V (ASTM F1392 / SEMI MF1392 зарчим):</b> 1/C² = a + b·V шулуун (${lin.length} цэг) → <b>N_D = ${pm(N, 2 * uN * tq(f.n - 2) / 2)} см⁻³</b> (тохиргоо ${sci(Nr, 2)}), V_bi = −a/b = ${nf(vb, 3)} В (онол ${nf(vr, 3)} В). ${opened ? "Тэжээлийн шугамын багтаамжийг (нээлттэй засвар) хассан." : `<b>Нээлттэй засвар хийгээгүй</b> — ${nf(CPAR * 1e12, 1)} пФ-ийн шугамын багтаамж N ба V_bi-г гажуудуулна.`} ${P.prof === "epi" ? "Эпи давхаргын ард N(W) огцом өснө — «N(W) профиль» графикаар хар." : ""}`);
  }
  // ---------- график, дэлгэц ----------
  function chart() {
    if (ex === "rt") { X.chartCfg({ x: "1000/T, К⁻¹", y: "ρ, Ом·см", type: "scatter", series: [{ n: `ρ (4 датчик), ${mk().n}`, c: "#dc2626" }], lines: [], xr: [0, 42], yr: null, logy: true }); X.plotSet(0, rt.map((q) => [+(1000 / q[0]).toFixed(4), q[1]])); }
    else if (ex === "pn") { X.chartCfg({ x: "x, мкм", y: "E, эВ", type: "line", series: [{ n: "E_c", c: "#2563eb" }, { n: "E_v", c: "#dc2626" }, { n: "E_Fp", c: "#a855f7" }, { n: "E_Fn", c: "#22c55e" }], lines: [], xr: null, yr: null, logy: false }); drawBands(); }
    else if (P.cvc === "prof") { X.chartCfg({ x: "W, мкм", y: "N(W), см⁻³", type: "line", series: [{ n: "N(W) = 2/(qεA²·|d(1/C²)/dV|)", c: "#7c3aed" }], lines: [{ x: TEPI * 1e6, n: "эпи/субстрат", c: "#f59e0b" }], xr: null, yr: null, logy: true });
      const a = []; for (let i = 1; i < cv.length; i++) { const c1 = cv[i - 1][1] - (opened ? open0 : 0), c2 = cv[i][1] - (opened ? open0 : 0), d = (1 / (c2 * c2) - 1 / (c1 * c1)) / (cv[i][0] - cv[i - 1][0]); if (!(Math.abs(d) > 0)) continue; const eps = mk().er * EPS0, W = eps * AREA / ((c1 + c2) / 2); a.push([+(W * 1e6).toFixed(4), +(2 / (QE * eps * AREA * AREA * Math.abs(d)) / 1e6).toPrecision(4)]); } X.plotSet(0, a); }
    else { X.chartCfg({ x: "V, В", y: "1/C², ·10²⁴ Ф⁻²", type: "scatter", series: [{ n: "Хэмжсэн", c: "#0f766e" }, { n: "Шулуун", c: "#0f172a" }], lines: [], xr: [-10.5, 0.5], yr: null, logy: false }); X.plotSet(0, cv.map((q) => [q[0], +(1e-24 / ((q[1] - (opened ? open0 : 0)) ** 2)).toFixed(8)])); }
  }
  function drawScr() {
    dirty = false; const m = mk();
    scr.set((c, W, H) => {
      if (ex === "rt") { const T = +P.T, q = rtPoint(T), cc = q.n; txt(c, `SMU · 4 датчик · ${m.n}:${m.dop} N_D = ${sci(e10(P.lND), 1)} см⁻³`, 22, 30, { f: F(22, 800), c: "#93c5fd" });
        txt(c, `T = ${nf(T, 1)} К   I = ${sci(q.I, 0)} А   V = ${sci(q.V, 4)} В`, 22, 86, { f: F(24, 800), c: "#f8fafc" }); txt(c, `ρ = ${sci(q.rm, 3)} Ом·см   (${q.reg} муж)`, 22, 140, { f: F(26, 800), c: "#fde68a" });
        const k = car(m, e10(P.lND), T); txt(c, `n = ${sci(cc, 2)}  p = ${sci(k.p, 2)}  n_i = ${sci(k.ni, 2)} см⁻³  E_g = ${nf(k.eg, 3)} эВ`, 22, 196, { f: F(19, 600), c: "#cbd5e1" }); }
      else if (ex === "pn") { const s = pn(); txt(c, `PN ШИЛЖИЛТ · ${m.n} · 300 К`, 22, 30, { f: F(24, 800), c: "#93c5fd" });
        txt(c, `V_bi = ${nf(s.vbi, 3)} В   V = ${nf(s.V, 2)} В   W = ${nf(s.W * 1e6, 3)} мкм`, 22, 86, { f: F(24, 800), c: "#f8fafc" });
        txt(c, `x_n = ${nf(s.xn * 1e6, 3)}  x_p = ${nf(s.xp * 1e6, 3)} мкм   E_max = ${nf(s.Em / 1e5, 1)} кВ/см`, 22, 140, { f: F(22, 700), c: "#fde68a" });
        txt(c, s.V > 0 ? "Шууд хэвийлт: хаалт буурч, үндсэн бус тээвэрлэгч шахагдана" : "Урвуу хэвийлт: W өргөсч, E_max өснө (нэвт цохилтын хязгаар)", 22, 196, { f: F(19, 600), c: "#cbd5e1" }); }
      else { const V = +P.vb, q = cvC(Math.min(V, 0.3)); txt(c, `LCR · 1 МГц, 10 мВ · p⁺n ${m.n}, A = 1 мм²`, 22, 30, { f: F(23, 800), c: "#5eead4" });
        txt(c, `V = ${nf(V, 2)} В   C = ${nf((q.C + CPAR) * 1e12, 3)} пФ`, 22, 90, { f: F(32, 800), c: "#f8fafc" }); txt(c, `W = ${nf(q.W * 1e6, 3)} мкм   ${opened ? "нээлттэй засвар: хийсэн" : "нээлттэй засвар: хийгээгүй"}`, 22, 150, { f: F(21, 600), c: opened ? "#86efac" : "#fca5a5" });
        txt(c, `Цэг: ${cv.length}`, 22, 200, { f: F(20, 600), c: "#94a3b8" }); }
    });
  }
  function setEx(to) {
    swapEx(X, I, keep, ex === to ? null : ex, to, COLS); ex = to; sw = -1;
    X.act("go", { n: ex === "rt" ? "Температурын сканнер (25 → 700 К)" : ex === "pn" ? "Хэвийлтийг гүйлгэх" : "C–V сканнер (0 → −10 В)", on: false });
    X.act("fit", { n: ex === "rt" ? "E_g ба E_d тооцох" : ex === "pn" ? "W ба E_max-г шалгах" : "N_D ба V_bi тооцох" }); X.act("open", { disabled: ex !== "cv" });
    bd.visible = ex === "pn"; lbl.forEach((l) => l.show(ex === "pn")); X.look(ex === "pn" ? [BXc, BYc + 1.4, 0] : [CX + 1, 1.5, CZ], ex === "pn" ? 8 : 7);
    drawBands(); chart(); dirty = true;
  }
  const lg = (v) => `10^${(+v).toFixed(1)} = ${sci(e10(v), 1)}`;

  const I = {
    title: "Хагас дамжуулагч: R(T)-ээс n(T) ба E_g, PN шилжилтийн энергийн бүсийн 3D диаграмм, C–V-ээр хольцын профиль",
    goal: "Криостатад дөрвөн датчикаар <b>ρ(T)</b>-г 25–700 К-д хэмжиж, тээвэрлэгчийн концентрацын <b>хөлдөлт, хольцын, дотоод</b> мужийг тодорхойлох, Arrhenius шулуунаас <b>E_g ба донорын E_d</b>-г гаргах; огцом PN шилжилтийн <b>энергийн бүс, V_bi, W, E_max</b>-ийг хэвийлтээр 3D-д судлах; LCR метрээр <b>C–V</b> хэмжиж 1/C²–V-ээс <b>N_D ба V_bi</b>, N(W) профилийг (эпи давхарга) тогтоох.",
    kit: ["Хаалттай циклийн He криостат + халаагч, PID хянагч (25–700 К)", "SMU (эх үүсвэр-хэмжигч), автомат хүрээтэй гүйдэл 1 нА–10 мА", "Si:P, Ge:As, GaAs:Si дээж 10 × 2 × 0.5 мм, 4 контакт", "p⁺n диод A = 1 мм² (жигд ба эпи давхаргатай)", "LCR метр 1 МГц, 10 мВ; нээлттэй/богино засвар"],
    theory: "<p><b>Тээвэрлэгч:</b> n = N_c·e<sup>−(E_c−E_F)/kT</sup>, p = N_v·e<sup>−(E_F−E_v)/kT</sup>, N_c,v ∝ T<sup>3/2</sup>; цэнэгийн саармаг байдал p + N_D⁺ = n, N_D⁺ = N_D/(1 + 2e<sup>(E_F−E_d)/kT</sup>) — E_F-г бисекцээр олно. Мужууд: <b>хөлдөлт</b> n ≈ √(N_D·N_c/2)·e<sup>−E_d/2kT</sup>, <b>хольцын</b> n ≈ N_D, <b>дотоод</b> n ≈ n_i = √(N_cN_v)·e<sup>−E_g/2kT</sup>. E_g(T) = E_g(0) − αT²/(T + β) (Варшни). ρ = 1/[q(nμ_n + pμ_p)], μ — торны (∝ T<sup>−a</sup>) ба ионжсон хольцын сарнилт (Маттиссен). Дотоод мужид ln(σ/T<sup>3/2</sup>) ба 1/kT-ийн налалт = −E_g/2 (E_g(T)-ийн шугаман экстраполяц). Дөрвөн датчикийн хэмжилт — ASTM F84/F76-ийн зарчим (контактын эсэргүүцэл орохгүй).</p>" +
      "<p><b>PN шилжилт:</b> V_bi = (kT/q)·ln(N_AN_D/n_i²), W = √[2ε(V_bi − V)(N_A + N_D)/(qN_AN_D)], x_n = W·N_A/(N_A + N_D), E_max = qN_Dx_n/ε. Шууд хэвийлтэд квази-Ферми түвшин qV-ээр салж, үндсэн бус тээвэрлэгч шахагдана.</p>" +
      "<p><b>C–V:</b> нэг талт (p⁺n) шилжилт C = εA/W, 1/C² = 2(V_bi − V)/(qεA²N_D) ⇒ N_D = −2/(qεA²·d(1/C²)/dV), V_bi = огтлол. Жигд бус хольцод N(W) = 2/(qεA²|d(1/C²)/dV|), W = εA/C (ASTM F1392 / SEMI MF1392). Шугамын багтаамжийг нээлттэй засвараар хасна.</p>",
    safety: "Криостатын вакуумыг эвдэхгүйгээр халаагчийг 700 К-ээс хэтрүүлэхгүй; хүйтэн толгойтой үед бүрхүүлийг бүү нээ (чийг хөлдөнө). GaAs дээжийг зүсэх, нунтаглахыг хориглоно (хүнцэл) — бээлийтэй барь. SMU-ийн хязгаар хүчдэлийг тохируул; урвуу хэвийлтийг нэвт цохилтоос доош барь.",
    steps: ["Дээжийг сонгож 25–700 К-д ρ(T)-г сканнердана", "Дотоод мужийн налалтаас E_g-г тодорхойлно", "Хөлдөлтийн мужаас донорын E_d-г тооцно", "PN шилжилтийн бүсийн диаграммыг хэвийлтээр (−10…+0.6 В) судална", "C–V сканнераас N_D, V_bi-г 1/C² шулуунаар олно", "Нээлттэй засвар ба эпи профилийн нөлөөг дүгнэнэ"],
    params: [
      { k: "ex", n: "Туршилт", opts: [["rt", "R(T): 4 датчик, n(T), E_g"], ["pn", "PN шилжилтийн 3D диаграмм"], ["cv", "C–V: хольцын профиль"]], v: "rt" },
      { k: "mat", n: "Материал", opts: Object.entries(MAT).map(([k, v]) => [k, `${v.n} (${v.dop} донор)`]), v: "si" },
      { k: "lND", n: "Донор N_D (log₁₀, см⁻³)", min: 13, max: 18, step: 0.1, v: 15, fmt: lg },
      { k: "T", n: "Температур T", u: "К", min: 25, max: 700, step: 1, v: 300 },
      { k: "mc", n: "Хөдөлгөөнт чанарын T^−a засвар", bool: true, v: false },
      { k: "lNA", n: "Акцептор N_A (log₁₀, см⁻³)", min: 14, max: 19, step: 0.1, v: 17, fmt: lg },
      { k: "vb", n: "Хэвийлт V", u: "В", min: -10, max: 0.7, step: 0.05, v: 0 },
      { k: "prof", n: "Диодын профиль", opts: [["uni", "Жигд N_D"], ["epi", "Эпи давхарга 2 мкм + субстрат ×30"]], v: "uni" },
      { k: "cvc", n: "C–V график", opts: [["inv", "1/C² – V"], ["prof", "N(W) профиль"]], v: "inv" },
    ],
    actions: [{ k: "go", n: "Температурын сканнер (25 → 700 К)", pri: true, icon: "play" }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "fit", n: "E_g ба E_d тооцох", icon: "trend" }, { k: "open", n: "Нээлттэй засвар (LCR)", icon: "target" }, { k: "new", n: "Шинэ seed", icon: "shuffle" }],
    chart: { x: "1000/T", y: "ρ", type: "scatter", series: [{ n: "ρ" }] },
    cols: COLS.rt,
    view: { pos: [-0.5, 6.5, 10.5], target: [-0.5, 1.5, -0.3] },
    reset() { seed = newSeed(); r = rng(seed); rt = []; cv = []; opened = false; open0 = 0; X.result(null); setEx(pickK(P.ex, COLS, "rt")); },
    onParam(k) {
      if (k === "ex") { setEx(pickK(P.ex, COLS, "rt")); return; }
      if (k === "mat" || k === "lND") { if (ex === "rt") { rt = []; chart(); } if (ex === "cv") { cv = []; chart(); } }
      if (k === "prof" && ex === "cv") { cv = []; chart(); }
      if (k === "cvc" && ex === "cv") chart();
      if (["mat", "lND", "lNA", "vb"].includes(k)) { drawBands(); if (k === "vb" && ex === "pn") X.step(3); }
      dirty = true;
    },
    onAction(k) {
      if (k === "new") { I.reset(); return; }
      if (k === "open") { open0 = CPAR * (1 + 0.01 * r.g()); opened = true; X.note(`Нээлттэй засвар: шугамын багтаамж ${nf(open0 * 1e12, 2)} пФ хадгалагдлаа`); chart(); dirty = true; return; }
      if (ex === "rt") {
        if (k === "go") { sw = 0; sT = 0; rt = []; chart(); X.act("go", { on: true }); }
        else if (k === "rec") { const q = rtPoint(+P.T); rt.push([q.T, q.rm]); X.plot(0, +(1000 / q.T).toFixed(4), q.rm); X.row([q.T, q.I, +q.V.toPrecision(5), +q.rm.toPrecision(4), +q.n.toPrecision(3), q.reg]); X.step(0); }
        else if (k === "fit") rtFit();
      } else if (ex === "pn") {
        if (k === "go") { sw = 0; sT = 0; X.act("go", { on: true }); }
        else if (k === "rec" || k === "fit") { const s = pn(); X.row([+s.NA.toPrecision(3), +s.ND.toPrecision(3), +s.V.toFixed(2), +s.vbi.toFixed(4), +(s.W * 1e6).toFixed(4), +(s.xn * 1e6).toFixed(4), +(s.xp * 1e6).toFixed(4), +(s.Em / 1e5).toFixed(2)]); X.step(3);
          if (k === "fit") X.result(`<b>PN (${s.m.n}, 300 К):</b> V_bi = ${nf(s.vbi, 3)} В; V = ${nf(s.V, 2)} В үед W = ${nf(s.W * 1e6, 3)} мкм, x_n/x_p = N_A/N_D = ${nf(s.NA / s.ND, 2)}; E_max = ${nf(s.Em / 1e5, 1)} кВ/см${s.Em > 3e7 ? " — Si-ийн нэвт цохилтын орон (~300 кВ/см)-д ойртсон" : ""}. Хөнгөн хольцтой тал руу хоосролт голчлон тархана.`); }
      } else {
        if (k === "go") { sw = 0; sT = 0; cv = []; chart(); X.act("go", { on: true }); }
        else if (k === "rec") { const V = Math.min(+P.vb, 0.3), q = cvC(V), C = (q.C + CPAR) * (1 + 0.001 * r.g()) + 1e-14 * r.g(); cv.push([V, C]); cv.sort((a, b) => b[0] - a[0]); lastC = C; chart(); X.row([+V.toFixed(2), +(C * 1e12).toFixed(4), +(1e-24 / C / C).toFixed(6), +(q.W * 1e6).toFixed(4), "—"]); X.step(4); }
        else if (k === "fit") cvEval();
      }
      dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (sw >= 0) { sT += dt; if (sT >= 0.08) { sT = 0;
        if (ex === "rt") { const T = sw < 40 ? Math.round(25 * Math.pow(6, sw / 39)) : Math.round(150 + (sw - 39) * 550 / 40); X.setParam("T", T); const q = rtPoint(T); rt.push([q.T, q.rm]); X.plot(0, +(1000 / T).toFixed(4), q.rm); if (sw % 6 === 0) X.row([q.T, q.I, +q.V.toPrecision(5), +q.rm.toPrecision(4), +q.n.toPrecision(3), q.reg]); sw++; if (sw >= 80) { sw = -1; X.act("go", { on: false }); X.step(0); } }
        else if (ex === "pn") { const V = -10 + sw * 0.25; X.setParam("vb", +V.toFixed(2)); drawBands(); sw++; if (V >= 0.5) { sw = -1; X.act("go", { on: false }); X.step(3); } }
        else { const V = -sw * 0.25, q = cvC(V), C = (q.C + CPAR) * (1 + 0.001 * r.g()) + 1e-14 * r.g(); X.setParam("vb", V); cv.push([V, C]); lastC = C; if (P.cvc !== "prof") X.plot(0, V, +(1e-24 / ((C - (opened ? open0 : 0)) ** 2)).toFixed(8)); if (sw % 5 === 0) X.row([V, +(C * 1e12).toFixed(4), +(1e-24 / C / C).toFixed(6), +(q.W * 1e6).toFixed(4), +(q.W > TEPI && P.prof === "epi" ? e10(P.lND) * 30 : e10(P.lND)).toPrecision(3)]); sw++; if (V <= -10) { sw = -1; X.act("go", { on: false }); chart(); X.step(4); } }
      } dirty = true; }
      if (dirty && g8(dt)) drawScr();
    },
    read() {
      const m = mk();
      if (ex === "rt") { const q = rtPoint(+P.T), c = car(m, e10(P.lND), +P.T); return [["ρ", sci(q.rm, 3), "Ом·см"], ["n", sci(c.n, 2), "см⁻³"], ["n_i", sci(c.ni, 2), "см⁻³"], ["E_F − E_v", nf(c.EF, 3), "эВ"], ["Муж", q.reg]]; }
      if (ex === "pn") { const s = pn(); return [["V_bi", nf(s.vbi, 3), "В"], ["W", nf(s.W * 1e6, 3), "мкм"], ["E_max", nf(s.Em / 1e5, 1), "кВ/см"]]; }
      const q = cvC(Math.min(+P.vb, 0.3)); return [["C", nf((q.C + CPAR) * 1e12, 3), "пФ"], ["W", nf(q.W * 1e6, 3), "мкм"], ["V_bi (онол)", nf(q.vbi, 3), "В"], ["Цэг", cv.length]];
    },
    busy: () => sw >= 0,
    snap: () => ({ seed, ex, opened, open0, rt: rt.slice(-80), cv: cv.slice(-60) }),
    load(s) {
      if (!s || typeof s !== "object") return; const ns = (+s.seed >>> 0) || seed; if (ns !== seed) { seed = ns; r = rng(seed); }
      opened = !!s.opened; open0 = num(s.open0, 0, 1e-10, 0);
      const arr = (a, n) => Array.isArray(a) ? a.slice(-n).filter((q) => Array.isArray(q) && Number.isFinite(+q[0]) && Number.isFinite(+q[1]) && +q[1] > 0).map((q) => [+q[0], +q[1]]) : [];
      if (sw < 0) { rt = arr(s.rt, 80); cv = arr(s.cv, 60); }
      const e2 = pickK(s.ex, COLS, ex); if (e2 !== ex) setEx(e2); else drawBands(); dirty = true;
    },
    dispose() {},
  };
  return I;
};

/* ======================= quant — 1D Шрёдингер (FDM), туннель ба STM, H орбитал ба Бальмер, электроны дифракц ======================= */
M.quant = (X) => {
  const P = X.p, HB2M = 0.0380998, NG = 400, NLV = 5, PX = 0.8, PY = 0.6, PW = 5.0, PH = 3.0, NPO = isLow() ? 1500 : 4000, RINF = 10973731.568, VQW = 0.67 * 1.247 * 0.3;
  const POT = { fin: "Хязгаартай нүх", har: "Гармоник осциллятор", dbl: "Давхар нүх", qw: "GaAs/Al₀.₃Ga₀.₇As квант нүх" };
  const TIP = { au: [5.1, "Au(111)"], w: [4.5, "W вольфрам"], hopg: [4.8, "HOPG графит"] };
  const COLS = { well: ["Потенциал", "n", "E_n (N = 400), эВ", "E_n (Ричардсон), эВ", "Аналитик, эВ", "Тоон алдаа, %"], tun: ["Туршилт", "E, эВ", "V₀, эВ", "d, нм", "T", "z, Å", "I, нА"],
    orb: ["Чийдэн", "Шугам", "n", "λ (агаар), нм", "λ (засвартай), нм", "1/λ, мкм⁻¹"], dif: ["U, кВ", "λ, пм", "D₁, мм", "D₂, мм", "d₁, пм", "d₂, пм"] };
  const keep = {}, g8 = gate(8), Vg = new Float64Array(NG), ev = new Float64Array(NLV), psi = Array.from({ length: NLV }, () => new Float64Array(NG)), dd = new Float64Array(NG), ee = new Float64Array(NG), bb = new Float64Array(NG);
  let seed = 1, r = rng(1), ex = "well", dirty = true, sw = -1, sT = 0, nl = 0, xr = 4, bal = [], dif = [], stm = [], hasImg = false, scanY = -1, cvMode = "T", sol = null;
  // ---------- 3D: потенциалын самбар ----------
  const pg = new T.Group(); pg.position.set(PX, PY, 0); X.g.add(pg);
  const back = X.box(PW + 0.4, PH + 0.5, 0.06, own(X, "#0b1220", { r: 0.9 })); back.position.set(0, -0.15, -0.65); pg.add(back); X.tag(back, "Потенциал V(x), энергийн түвшин E_n ба долгионы функц ψ_n (тоон шийд)");
  const vr = (() => { const g = new T.BufferGeometry(), pos = new Float32Array(NG * 6), idx = []; for (let i = 0; i < NG - 1; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } g.setAttribute("position", new T.BufferAttribute(pos, 3)); g.setIndex(idx); const m = new T.Mesh(g, own(X, "#64748b", { side: true, m: 0.3, op: 0.85 })); m.frustumCulled = false; pg.add(m); return { pos, g }; })();
  const lvl = [], wf = [], WCOL = ["#22d3ee", "#a3e635", "#facc15", "#fb923c", "#f472b6"];
  for (let k = 0; k < NLV; k++) { lvl.push(pline(X, 2, WCOL[k], { parent: pg, op: 0.6 })); wf.push(pline(X, NG, WCOL[k], { parent: pg })); }
  // STM: HOPG тор (×2·10⁹), зүү
  const SX = -4.6, SZ = 0.6, AS = 2.0, NAT = 18 * 18, lat = imesh(X, new T.SphereGeometry(0.2, 12, 8), own(X, "#475569", { m: 0.3, r: 0.4 }), NAT);
  { let k = 0; for (let j = 0; j < 18; j++) for (let i = 0; i < 18; i++) put(lat, k++, SX + (i + (j % 2) * 0.5 - 8.5) * 0.246 * AS, 0.25, SZ + (j - 8.5) * 0.213 * AS); lat.instanceMatrix.needsUpdate = true; }
  X.tag(lat, "HOPG графитын гадаргуу (a = 0.246 нм, масштаб ×2·10⁹)");
  const tip = new T.Group(); X.g.add(tip); { const c = X.lathe([[0, 0], [0.12, 0.5], [0.22, 1.6]], "#d4d4d8", { m: 0.9, r: 0.2, seg: 20 }); tip.add(c); const p = X.cyl(0.3, 0.3, 0.8, "#475569", { m: 0.5 }); p.position.y = 1.6; tip.add(p); X.tag(c, "W зүү (электрохимийн аргаар хурцалсан), пьезо сканнер"); }
  // Устөрөгчийн орбитал, разрядын хоолой, спектрометр
  const oc = cloud(X, NPO, 0.06, { add: true }); oc.p.position.set(PX, 2.4, 0); const nuc = X.sphere(0.06, own(X, "#fde68a", { e: "#fde68a", ei: 1 })); X.add(nuc, PX, 2.4, 0);
  const lampG = new T.Group(); X.g.add(lampG); { const b = X.box(0.5, 0.2, 0.5, "#334155"); lampG.add(b); const lm = X.cyl(0.08, 0.08, 1.4, own(X, "#fecdd3", { e: "#f472b6", ei: 0.8, op: 0.8 })); lm.position.y = 0.2; lampG.add(lm); X.tag(lm, "H₂ / D₂ газын разрядын хоолой (Бальмерийн цуваа)");
    const sp = X.box(1.6, 0.5, 0.6, "#1e293b"); sp.position.x = 1.5; lampG.add(sp); X.tag(sp, "Торон спектрометр (1200 ш/мм, CCD, нарийвчлал 0.02 нм)"); } lampG.position.set(PX - 4.2, 0, 1.4);
  // Электроны дифракцын туба (буу −z, дэлгэц +z)
  const DX = 5.0, DY = 1.6, DZ = 0.6, tube = new T.Group(); tube.position.set(DX, DY, DZ); X.g.add(tube);
  const bulb = X.sphere(0.85, own(X, "#e0f2fe", { op: 0.15 }), { seg: 32 }); tube.add(bulb); X.tag(bulb, "Электроны дифракцын туба: поликристалл графит, L = 135 мм");
  const nk = X.cyl(0.16, 0.16, 1.2, own(X, "#e0f2fe", { op: 0.2 })); nk.rotation.x = -Math.PI / 2; nk.position.z = -0.7; tube.add(nk);
  const stand = X.cyl(0.06, 0.1, DY - 0.8, "#475569", { m: 0.5 }); stand.position.y = -DY; tube.add(stand);
  const [dcv, dcx] = canvas(256, 256), dtex = ctex(dcv), dscr = new T.Mesh(new T.CircleGeometry(0.7, 48), new T.MeshBasicMaterial({ map: dtex, transparent: true, toneMapped: false, side: T.DoubleSide })); dscr.position.z = 0.6; tube.add(dscr); X.tag(dscr, "Флуоресцент дэлгэц — дифракцын цагираг");
  const MO = mon(X, 3.2, 1.6, 0.85, { at: [-4.6, 0, -2.8], ry: 0.3 }), scr = MO.scr; X.tag(scr.mesh, "Тооцоо / хэмжилтийн дэлгэц");
  const [icv, icx] = canvas(96, 96), img = icx.createImageData(96, 96);
  // ---------- FDM: H = −ħ²/2m·d²/dx² + V, Штурмын бисекц + урвуу итераци ----------
  const potK = () => pickK(P.pot, POT, "fin"), mEff = () => potK() === "qw" ? 0.067 : 1;
  function pot(x) {
    const a = +P.aw, V0 = +P.V0, k = potK();
    if (k === "har") { const w = +P.hw; return w * w * mEff() / (4 * HB2M) * x * x; }
    if (k === "dbl") { const b = +P.bw, ax = Math.abs(x); return ax < b / 2 ? V0 : ax < b / 2 + a ? 0 : V0; }
    return Math.abs(x) < a / 2 ? 0 : k === "qw" ? VQW : V0;
  }
  function solve(N) {
    const k = potK(), a = +P.aw, V0e = k === "qw" ? VQW : +P.V0, mg = Math.max(1.5, 9 / Math.sqrt(V0e * mEff() / HB2M));
    xr = k === "har" ? Math.max(1.2, 3 * Math.sqrt(HB2M / mEff() * 2 * (NLV + 1) / +P.hw)) : k === "dbl" ? a + +P.bw / 2 + mg : a / 2 + mg;
    const dx = 2 * xr / (N + 1), t = HB2M / mEff() / (dx * dx), V = new Float64Array(N);
    for (let i = 0; i < N; i++) { const x = -xr + (i + 1) * dx; let s = 0; for (let q = 0; q < 16; q++) s += pot(x + ((q + 0.5) / 16 - 0.5) * dx); V[i] = s / 16; } // нүдээр дундажласан V
    const cnt = (E) => { let c = 0, q = 2 * t + V[0] - E; if (q < 0) c++; for (let i = 1; i < N; i++) { q = 2 * t + V[i] - E - t * t / (Math.abs(q) < 1e-300 ? 1e-300 : q); if (q < 0) c++; } return c; };
    let vmin = Infinity, vmax = -Infinity; for (const v of V) { vmin = Math.min(vmin, v); vmax = Math.max(vmax, v); }
    const E = []; for (let n = 0; n < NLV; n++) { let lo = vmin, hi = vmax + 4 * t; for (let it = 0; it < 64; it++) { const mid = 0.5 * (lo + hi); if (cnt(mid) > n) hi = mid; else lo = mid; } E.push(0.5 * (lo + hi)); }
    return { E, V, dx, t, N };
  }
  function vec(s, E, out) {
    const N = s.N, sh = E - 1e-9; bb.fill(1);
    for (let it = 0; it < 3; it++) { for (let i = 0; i < N; i++) dd[i] = 2 * s.t + s.V[i] - sh; ee[0] = -s.t / dd[0]; bb[0] /= dd[0];
      for (let i = 1; i < N; i++) { const m = dd[i] + s.t * ee[i - 1]; ee[i] = -s.t / m; bb[i] = (bb[i] + s.t * bb[i - 1]) / m; } for (let i = N - 2; i >= 0; i--) bb[i] -= ee[i] * bb[i + 1];
      let nm = 0; for (let i = 0; i < N; i++) nm += bb[i] * bb[i]; nm = Math.sqrt(nm * s.dx); for (let i = 0; i < N; i++) bb[i] /= nm; }
    let sg = 0; for (let i = 0; i < N; i++) if (Math.abs(bb[i]) > Math.abs(sg)) sg = bb[i]; // хамгийн том хэсэг эерэг
    for (let i = 0; i < N; i++) out[i] = sg < 0 ? -bb[i] : bb[i];
  }
  function analytic(n) {
    const k = potK(); if (k === "har") return (n + 0.5) * +P.hw;
    if (k === "fin" || k === "qw") { const a = +P.aw, V0 = k === "qw" ? VQW : +P.V0, m = mEff(), z0 = a / 2 * Math.sqrt(V0 / (HB2M / m)); let lo = n * Math.PI / 2 + 1e-9, hi = Math.min((n + 1) * Math.PI / 2, z0) - 1e-9; if (lo >= z0) return NaN;
      const f = (z) => { const s = Math.sqrt(Math.max(0, z0 * z0 - z * z)); return n % 2 === 0 ? z * Math.tan(z) - s : -z / Math.tan(z) - s; };
      for (let it = 0; it < 80; it++) { const mid = 0.5 * (lo + hi); if (f(mid) > 0) hi = mid; else lo = mid; } const z = 0.5 * (lo + hi); return HB2M / m * (2 * z / a) ** 2; }
    return NaN;
  }
  const emaxW = () => potK() === "har" ? ev[NLV - 1] * 1.15 : Math.max(...Vg) * 1.25 + 0.02;
  function compute() {
    sol = solve(NG); for (let n = 0; n < NLV; n++) { ev[n] = sol.E[n]; vec(sol, ev[n], psi[n]); } let vtop = -Infinity; for (const v of sol.V) vtop = Math.max(vtop, v);
    nl = 0; for (let n = 0; n < NLV; n++) if (ev[n] < vtop || potK() === "har") nl++;
    for (let i = 0; i < NG; i++) Vg[i] = sol.V[i]; draw3(); if (ex === "well") wellChart(); dirty = true;
  }
  function ribbon(fx, fy) { for (let i = 0; i < NG; i++) { const k6 = i * 6, x = fx(i), y = fy(i); vr.pos[k6] = x; vr.pos[k6 + 1] = y; vr.pos[k6 + 2] = -0.5; vr.pos[k6 + 3] = x; vr.pos[k6 + 4] = y; vr.pos[k6 + 5] = 0.5; } vr.g.attributes.position.needsUpdate = true; vr.g.computeVertexNormals(); vr.g.computeBoundingSphere(); }
  function draw3() {
    const emax = emaxW(), sx = (i) => (-1 + 2 * (i + 1) / (NG + 1)) * PW / 2, sy = (E) => clamp(E / emax, -0.05, 1.05) * PH;
    ribbon(sx, (i) => sy(Vg[i])); let pm0 = 0; for (let i = 0; i < NG; i++) pm0 = Math.max(pm0, Math.abs(psi[0][i])); const amp = PH * 0.09 / (pm0 || 1);
    for (let n = 0; n < NLV; n++) { if (n >= nl) { lvl[n].draw(0); wf[n].draw(0); continue; } const y0 = sy(ev[n]);
      lvl[n].p(0, -PW / 2, y0, 0.02); lvl[n].p(1, PW / 2, y0, 0.02); lvl[n].draw(2); for (let i = 0; i < NG; i++) wf[n].p(i, sx(i), y0 + psi[n][i] * amp, 0.05); wf[n].draw(NG); }
  }
  function wellChart() {
    X.chartCfg({ x: "x, нм", y: "E, эВ", type: "line", series: [{ n: "V(x)", c: "#475569" }].concat(WCOL.map((c, n) => ({ n: `ψ${n + 1} + E${n + 1}`, c }))), lines: [], xr: null, yr: null, logy: false });
    const st = Math.max(1, Math.floor(NG / 150)), a = [], emax = emaxW(); let pm0 = 0; for (let i = 0; i < NG; i++) pm0 = Math.max(pm0, Math.abs(psi[0][i])); const sc = emax * 0.08 / (pm0 || 1);
    for (let i = 0; i < NG; i += st) a.push([+(-xr + (i + 1) * sol.dx).toFixed(4), +Math.min(Vg[i], emax).toFixed(5)]); X.plotSet(0, a);
    for (let n = 0; n < NLV; n++) { const b = []; if (n < nl) for (let i = 0; i < NG; i += st) b.push([+(-xr + (i + 1) * sol.dx).toFixed(4), +(ev[n] + psi[n][i] * sc).toFixed(5)]); X.plotSet(n + 1, b); }
  }
  // ---------- туннель, STM ----------
  function Tb(E, V0, d) { const q = Math.sqrt(Math.abs(V0 - E) / HB2M) * d; if (Math.abs(E - V0) < 1e-9) return 1 / (1 + V0 * d * d / (4 * HB2M)); return E < V0 ? 1 / (1 + V0 * V0 * Math.sinh(q) ** 2 / (4 * E * (V0 - E))) : 1 / (1 + V0 * V0 * Math.sin(q) ** 2 / (4 * E * (E - V0))); }
  const phiT = () => TIP[pickK(P.tip, TIP, "hopg")][0], kap = () => 0.5123 * Math.sqrt(phiT());
  const Icur = (z) => Math.exp(-2 * kap() * (z - 5)) * (1 + 0.03 * r.g()) + 0.0003 * r.g();
  function tunChart() {
    if (cvMode === "I") { X.chartCfg({ x: "z, Å", y: "I, нА", type: "scatter", series: [{ n: "I(z) спектроскопи", c: "#dc2626" }, { n: "Шулуун (ln I)", c: "#0f172a" }], lines: [], xr: [3.5, 10.5], yr: null, logy: true }); X.plotSet(0, stm); return; }
    X.chartCfg({ x: "E, эВ", y: "T (нэвтрэлт)", type: "line", series: [{ n: `Тэгш өнцөгт хаалт V₀ = ${+P.V0} эВ, d = ${+P.bd} нм`, c: "#7c3aed" }], lines: [{ x: +P.V0, n: "V₀", c: "#dc2626" }, { x: +P.E, n: "E", c: "#16a34a" }], xr: [0, 3 * +P.V0], yr: [1e-12, 2], logy: true });
    const a = []; for (let i = 1; i <= 240; i++) { const E = 3 * +P.V0 * i / 240; a.push([+E.toFixed(4), Math.max(1e-12, +Tb(E, +P.V0, +P.bd).toPrecision(5))]); } X.plotSet(0, a);
  }
  function tunDraw() {
    const V0 = +P.V0, d = +P.bd, E = +P.E, emax = Math.max(V0, E) * 1.6, sy = (v) => v / emax * PH, w = Math.max(3 * d, 2), xs = (i) => -w + 2 * w * i / (NG - 1);
    ribbon((i) => xs(i) / w * PW / 2, (i) => sy(Math.abs(xs(i)) < d / 2 ? V0 : 0));
    const k = Math.sqrt(E / HB2M), Tt = Tb(E, V0, d), Rr = Math.sqrt(1 - Tt), q = Math.sqrt(Math.abs(V0 - E) / HB2M), A = 0.12 * PH;
    for (let n = 0; n < NLV; n++) { lvl[n].draw(0); wf[n].draw(0); } lvl[0].p(0, -PW / 2, sy(E), 0.02); lvl[0].p(1, PW / 2, sy(E), 0.02); lvl[0].draw(2);
    for (let i = 0; i < NG; i++) { const x = xs(i); let y; if (x < -d / 2) y = (Math.cos(k * x) + Rr * Math.cos(k * x + 0.6)) * 0.5; else if (x > d / 2) y = Math.sqrt(Tt) * Math.cos(k * x);
      else y = E < V0 ? (1 + Rr) * 0.5 * Math.exp(-q * (x + d / 2)) + Math.sqrt(Tt) * 0.5 * Math.exp(q * (x - d / 2)) : Math.cos(q * x) * 0.8;
      wf[0].p(i, x / w * PW / 2, sy(E) + y * A, 0.05); } wf[0].draw(NG);
  }
  const corr = (x, y) => { const G = 4 * Math.PI / (Math.sqrt(3) * 0.246); let s = 0; for (let k = 0; k < 3; k++) { const t = k * TAU / 3 + Math.PI / 6; s += Math.cos(G * (x * Math.cos(t) + y * Math.sin(t))); } return s; };
  // ---------- орбитал, Бальмер ----------
  function lag(k, al, x) { if (k === 0) return 1; let l0 = 1, l1 = 1 + al - x; for (let j = 1; j < k; j++) { const l2 = ((2 * j + 1 + al - x) * l1 - (j + al) * l0) / (j + 1); l0 = l1; l1 = l2; } return l1; }
  const Rnl = (n, l, x) => { const q = 2 * x / n; return Math.pow(q, l) * Math.exp(-q / 2) * lag(n - l - 1, 2 * l + 1, q); };
  function Y(l, m, x, y, z) { if (l === 0) return 1; if (l === 1) return m === 0 ? z : m > 0 ? x : y;
    if (l === 2) return m === 0 ? 3 * z * z - 1 : m === 1 ? x * z : m === -1 ? y * z : m === 2 ? x * x - y * y : x * y;
    return m === 0 ? z * (5 * z * z - 3) : m === 1 ? x * (5 * z * z - 1) : m === -1 ? y * (5 * z * z - 1) : m === 2 ? z * (x * x - y * y) : m === -2 ? x * y * z : m === 3 ? x * (x * x - 3 * y * y) : y * (3 * x * x - y * y); }
  const qn = () => { const n = clamp(Math.round(+P.n) || 1, 1, 4), l = clamp(Math.round(+P.l) || 0, 0, n - 1); return [n, l, clamp(Math.round(+P.m) || 0, -l, l)]; };
  function orbital() {
    const [n, l, m] = qn(), rr = rng(seed ^ (n * 97 + l * 13 + m + 50)), rm = 2 * n * n + 8 * n, NB = 600, cdf = new Float64Array(NB + 1);
    for (let i = 1; i <= NB; i++) { const x = rm * i / NB, R = Rnl(n, l, x); cdf[i] = cdf[i - 1] + x * x * R * R; } const tot = cdf[NB]; let r95 = rm; for (let i = 1; i <= NB; i++) if (cdf[i] / tot > 0.95) { r95 = rm * i / NB; break; }
    let ym = 0; for (let i = 0; i < 3000; i++) { const z = 2 * rr() - 1, f = TAU * rr(), s = Math.sqrt(1 - z * z), v = Y(l, m, s * Math.cos(f), s * Math.sin(f), z); ym = Math.max(ym, v * v); } ym *= 1.05;
    const sc = 1.9 / r95, cP = X.col("#38bdf8"), cN = X.col("#fb923c");
    for (let k = 0; k < NPO; k++) { const u = rr() * tot; let lo = 0, hi = NB; while (hi - lo > 1) { const md = (lo + hi) >> 1; if (cdf[md] < u) lo = md; else hi = md; } const R0 = rm * (lo + rr()) / NB;
      let x = 0, y = 0, z = 1, v = 1; for (let t = 0; t < 400; t++) { z = 2 * rr() - 1; const f = TAU * rr(), s = Math.sqrt(1 - z * z); x = s * Math.cos(f); y = s * Math.sin(f); v = Y(l, m, x, y, z); if (rr() * ym <= v * v) break; }
      oc.pos[k * 3] = x * R0 * sc; oc.pos[k * 3 + 1] = z * R0 * sc; oc.pos[k * 3 + 2] = y * R0 * sc; const sg = Rnl(n, l, R0) * v >= 0 ? cP : cN; oc.col[k * 3] = sg.r; oc.col[k * 3 + 1] = sg.g; oc.col[k * 3 + 2] = sg.b; }
    oc.upd(NPO); dirty = true;
  }
  const lampK = () => P.lamp === "d" ? "d" : "h", RM = () => RINF / (1 + 1 / (lampK() === "d" ? 3670.48297 : 1836.15267));
  const lvac = (n) => 1e9 / (RM() * (0.25 - 1 / (n * n))), NAIR = 1.000277;
  function orbChart() { X.chartCfg({ x: "1/4 − 1/n²", y: "1/λ, мкм⁻¹", type: "scatter", series: [{ n: "Хэмжсэн", c: "#dc2626" }, { n: "Шулуун", c: "#0f172a" }], lines: [], xr: [0.1, 0.25], yr: null, logy: false }); X.plotSet(0, bal.filter((q) => q[2] === lampK()).map((q) => [q[0], q[1]])); }
  function balFit() {
    const a = bal.filter((q) => q[2] === lampK()); if (a.length < 3) { X.note("Сонгосон чийдэнгийн 3-аас доошгүй шугамыг бүртгэ", true); return; }
    const f = lfit(a.map((q) => [q[0], q[1]])); if (!f) { X.note("Өөр n-тэй шугамуудыг бүртгэ", true); return; } const R = f.b * 1e6, U = tq(f.n - 2) * f.sb * 1e6, ref = RM(); X.plotSet(1, fline(f, 0.1, 0.25)); X.step(4);
    X.result(`<b>Бальмерийн цуваа (${lampK() === "d" ? "D₂" : "H₂"}):</b> 1/λ = a + R·(1/4 − 1/n²), ${f.n} шугам → <b>R = ${pm(R, U)} м⁻¹</b> (k = t₉₅), огтлол a = ${sci(f.a, 2)} мкм⁻¹. Лавлах R_M = R∞/(1 + m_e/M) = ${nf(ref, 0)} м⁻¹ — ${enTxt(En(R, U, ref))}.${P.vac ? " Агаар → вакуумын засвар (n_агаар = 1.000277) хийсэн." : " <b>Агаар → вакуумын засвар хийгээгүй</b> — R ≈ 0.03 % их гарна."} H ба D-ийн R-ийн харьцаа нь бөөмийн массын засварыг (≈ 2.7·10⁻⁴) харуулна.`);
  }
  // ---------- электроны дифракц ----------
  const LD = 0.135, DG = [0.2130, 0.1230];
  const lamE = (U, rel) => HP / Math.sqrt(2 * ME * QE * U * (rel ? 1 + QE * U / (2 * ME * C0 * C0) : 1));
  const ringD = (U, d) => { const th = Math.asin(lamE(U, true) / (2 * d * 1e-9)); return 2 * LD * Math.tan(2 * th) * 1e3; };
  const dOf = (l, D) => l / (2 * Math.sin(Math.atan(D / 2e3 / LD) / 2));
  function difDraw() {
    const U = +P.U * 1e3, c = dcx, sc = 128 / 70; c.fillStyle = "#03120a"; c.fillRect(0, 0, 256, 256);
    for (const d of DG) { const D = ringD(U, d); c.strokeStyle = "rgba(74,222,128,.9)"; c.lineWidth = 3; c.shadowColor = "#4ade80"; c.shadowBlur = 10; c.beginPath(); c.arc(128, 128, D / 2 * sc, 0, TAU); c.stroke(); }
    c.shadowBlur = 0; const g = c.createRadialGradient(128, 128, 0, 128, 128, 16); g.addColorStop(0, "rgba(220,255,220,1)"); g.addColorStop(1, "rgba(74,222,128,0)"); c.fillStyle = g; c.fillRect(100, 100, 56, 56); dtex.needsUpdate = true; dirty = true;
  }
  function difFit() {
    if (dif.length < 3) { X.note("3-аас доошгүй хүчдэлд цагирагийг хэмж", true); return; } const rel = !!P.rel, d1 = [], d2 = [];
    for (const q of dif) { const l = lamE(q[0] * 1e3, rel) * 1e12; d1.push(dOf(l, q[1])); d2.push(dOf(l, q[2])); }
    const m1 = mean(d1), m2 = mean(d2), U1 = Math.hypot(sdv(d1) / Math.sqrt(d1.length) * tq(d1.length - 1), m1 * 0.016), U2 = Math.hypot(sdv(d2) / Math.sqrt(d2.length) * tq(d2.length - 1), m2 * 0.016); X.step(5);
    X.result(`<b>Графитын торны зай:</b> d₁ = ${pm(m1, U1)} пм (лавлах 213 пм), d₂ = ${pm(m2, U2)} пм (лавлах 123 пм); d₁: ${enTxt(En(m1, U1, 213))}. ${rel ? "λ-г релятив засвартай тооцсон." : "Релятив засваргүй λ нь ≈ " + nf(QE * +P.U * 1e3 / (4 * ME * C0 * C0) * 100, 2) + " % урт тул d мөн адил их гарна."} U (±1 %) ба L (±1 мм)-ийн B төрлийн тодорхойгүй байдлыг U-д нэмсэн.`);
  }
  // ---------- харагдац, дэлгэц ----------
  function layout() {
    pg.visible = ex === "well" || ex === "tun"; lat.visible = tip.visible = ex === "tun"; oc.p.visible = nuc.visible = lampG.visible = ex === "orb"; tube.visible = ex === "dif";
    if (ex === "dif") { MO.g.position.set(2.0, 0, -2.6); MO.g.rotation.y = 0.3; } else { MO.g.position.set(-4.6, 0, -2.8); MO.g.rotation.y = 0.3; }
    X.look(ex === "tun" ? [SX + 2.5, 1.2, SZ] : ex === "dif" ? [DX - 1.0, DY, DZ] : ex === "orb" ? [PX - 1, 2.0, 0] : [PX - 1, PY + 1.4, 0], ex === "dif" ? 8 : 10);
  }
  function drawScr() {
    dirty = false;
    scr.set((c, W) => {
      if (ex === "well") { txt(c, `FDM · ${POT[potK()]} · N = ${NG}, m* = ${mEff()}·m_e`, 22, 30, { f: F(22, 800), c: "#93c5fd" });
        for (let n = 0; n < Math.min(nl, 5); n++) txt(c, `E${n + 1} = ${nf(ev[n] * 1e3, 2)} мэВ`, 22 + (n % 3) * 330, 90 + Math.floor(n / 3) * 48, { f: F(26, 800), c: WCOL[n] });
        if (potK() === "qw") txt(c, `GaAs QW: E₁ₑ = ${nf(ev[0] * 1e3, 1)} мэВ → ялгаруулах λ ≈ ${nf(1239.84 / (1.424 + ev[0] + 0.008), 1)} нм (E₁ₕₕ ≈ 8 мэВ)`, 22, 210, { f: F(21, 700), c: "#fde68a" });
        else if (potK() === "dbl" && nl > 1) txt(c, `Туннелийн хуваагдал ΔE = ${nf((ev[1] - ev[0]) * 1e3, 3)} мэВ → ν = ΔE/h = ${sci((ev[1] - ev[0]) * QE / HP, 2)} Гц`, 22, 210, { f: F(21, 700), c: "#fde68a" });
        else txt(c, `Холбогдсон түвшин: ${nl}, Δx = ${sol ? nf(sol.dx * 1e3, 1) : "—"} пм`, 22, 210, { f: F(21, 700), c: "#cbd5e1" });
        txt(c, "«Нийлэлтийн шалгалт»: N = 200/400/800 ба Ричардсон", 22, 270, { f: F(19, 600), c: "#94a3b8" }); }
      else if (ex === "tun") { txt(c, `STM · ${TIP[pickK(P.tip, TIP, "hopg")][1]} · φ = ${phiT()} эВ · V_bias = 0.1 В`, 22, 30, { f: F(22, 800), c: "#93c5fd" });
        txt(c, `z = ${nf(+P.z, 2)} Å   I ≈ ${nf(Math.exp(-2 * kap() * (+P.z - 5)), 3)} нА`, 22, 84, { f: F(24, 800), c: "#f8fafc" });
        txt(c, `Хаалт: T(E = ${+P.E} эВ) = ${sci(Tb(+P.E, +P.V0, +P.bd), 2)}`, 22, 136, { f: F(22, 700), c: "#c4b5fd" });
        txt(c, scanY >= 0 ? `Сканнердаж байна: ${scanY}/96 мөр` : "«Сканнердах» — атомын зураг", 22, 196, { f: F(19, 600), c: "#cbd5e1" }); txt(c, "«I(z)» — ажлын функц φ", 22, 232, { f: F(19, 600), c: "#cbd5e1" });
        if (hasImg) { icx.putImageData(img, 0, 0); c.imageSmoothingEnabled = false; c.drawImage(icv, W - 300, 70, 270, 270); c.imageSmoothingEnabled = true; c.strokeStyle = "#64748b"; c.lineWidth = 2; c.strokeRect(W - 300, 70, 270, 270); txt(c, "Тогтмол гүйдлийн зураг 2×2 нм", W - 300, 368, { f: F(17, 600), c: "#94a3b8" }); } }
      else if (ex === "orb") { const [n, l, m] = qn(); txt(c, `ψ ${n}${"spdf"[l]} (l = ${l}, m = ${m}) · ${NPO} цэг |ψ|²-аар`, 22, 30, { f: F(22, 800), c: "#93c5fd" });
        txt(c, `E_n = −13.606/n² = ${nf(-13.6057 / (n * n), 3)} эВ`, 22, 84, { f: F(24, 800), c: "#f8fafc" });
        const ln = clamp(Math.round(+P.ln) || 3, 3, 7), lv = lvac(ln); txt(c, `${lampK() === "d" ? "D" : "H"}${"αβγδε"[ln - 3]}: λ_вак = ${nf(lv, 3)} нм, λ_агаар = ${nf(lv / NAIR, 3)} нм`, 22, 140, { f: F(22, 700), c: wl2hex(lv) });
        for (let k = 3; k <= 7; k++) { const x = 22 + (lvac(k) - 380) / 300 * (W - 44); c.fillStyle = wl2hex(lvac(k)); c.fillRect(x - 3, 180, 6, 60); } txt(c, "380 нм", 22, 262, { f: F(16, 600), c: "#94a3b8" }); txt(c, "680 нм", W - 22, 262, { f: F(16, 600), c: "#94a3b8", a: "right" }); }
      else { const U = +P.U; txt(c, `ЭЛЕКТРОНЫ ДИФРАКЦ · U = ${U} кВ`, 22, 30, { f: F(24, 800), c: "#86efac" });
        txt(c, `λ = ${nf(lamE(U * 1e3, true) * 1e12, 3)} пм (релятив) · ${nf(lamE(U * 1e3, false) * 1e12, 3)} пм (сонгодог)`, 22, 84, { f: F(22, 700), c: "#f8fafc" });
        txt(c, `D₁ ≈ ${nf(ringD(U * 1e3, DG[0]), 1)} мм   D₂ ≈ ${nf(ringD(U * 1e3, DG[1]), 1)} мм (штангенциркуль ±0.5 мм)`, 22, 140, { f: F(22, 700), c: "#fde68a" }); }
    });
  }
  function setEx(to) {
    swapEx(X, I, keep, ex === to ? null : ex, to, COLS); ex = to; sw = scanY = -1; cvMode = "T";
    X.act("go", { n: ex === "well" ? "Нийлэлтийн шалгалт" : ex === "tun" ? "Сканнердах (тогтмол гүйдэл)" : ex === "orb" ? "Бүх шугамыг бүртгэх" : "Хүчдэлээр гүйлгэх", on: false });
    X.act("iz", { disabled: ex !== "tun", on: false }); X.act("fit", { n: ex === "well" ? "Аналитиктай харьцуулах" : ex === "tun" ? "φ тооцох (ln I)" : ex === "orb" ? "R тооцох" : "d тооцох" });
    layout(); if (ex === "well") compute(); else if (ex === "tun") { tunDraw(); tunChart(); } else if (ex === "orb") { orbital(); orbChart(); }
    else { difDraw(); X.chartCfg({ x: "λ, пм", y: "D, мм", type: "scatter", series: [{ n: "Дотор цагираг D₁", c: "#16a34a" }, { n: "Гадна цагираг D₂", c: "#2563eb" }], lines: [], xr: null, yr: null, logy: false });
      X.plotSet(0, dif.map((q) => [+(lamE(q[0] * 1e3, true) * 1e12).toFixed(3), q[1]])); X.plotSet(1, dif.map((q) => [+(lamE(q[0] * 1e3, true) * 1e12).toFixed(3), q[2]])); }
    dirty = true;
  }
  function recDif() {
    const U = +P.U * 1e3, D1 = ringD(U, DG[0]) + 0.35 * r.g(), D2 = ringD(U, DG[1]) + 0.35 * r.g(), l = lamE(U, true) * 1e12; dif.push([+P.U, +D1.toFixed(2), +D2.toFixed(2)]); if (dif.length > 40) dif.shift();
    X.plot(0, +l.toFixed(3), +D1.toFixed(2)); X.plot(1, +l.toFixed(3), +D2.toFixed(2)); X.row([+P.U, +l.toFixed(3), +D1.toFixed(2), +D2.toFixed(2), +dOf(l, D1).toFixed(1), +dOf(l, D2).toFixed(1)]); X.step(5);
  }
  function recL(n) {
    const lv = lvac(n), la = lv / NAIR + 0.008 * r.g() + 0.003, lc = P.vac ? la * NAIR : la, x = 0.25 - 1 / (n * n), y = 1e3 / lc;
    bal.push([+x.toFixed(6), +y.toFixed(7), lampK()]); if (bal.length > 40) bal.shift(); X.plot(0, +x.toFixed(6), +y.toFixed(7));
    X.row([lampK() === "d" ? "D₂" : "H₂", `${lampK() === "d" ? "D" : "H"}${"αβγδε"[n - 3]}`, n, +la.toFixed(3), +lc.toFixed(3), +y.toFixed(6)]);
  }

  const I = {
    title: "Квант физик: Шрёдингерийн тэгшитгэлийн тоон шийд, туннель ба STM, устөрөгчийн орбитал ба Бальмер, электроны дифракц",
    goal: "1D Шрёдингерийн тэгшитгэлийг <b>төгсгөлөг ялгаврын арга (FDM)</b>-аар бодож нүх, осциллятор, давхар нүх, <b>GaAs/AlGaAs квант нүхний</b> E_n, ψ_n-ийг олж, торын нягтын нийлэлт (Ричардсон) ба аналитик шийдтэй харьцуулах; тэгш өнцөгт хаалтын <b>нэвтрэлт T(E)</b> ба <b>STM-ийн I(z)</b>-ээс ажлын функцийг тодорхойлох; устөрөгчийн <b>орбиталыг |ψ|²</b>-аар 3D-д дүрслэх, <b>Бальмерийн шугамаар Ридбергийн тогтмол</b>, H/D изотопын шилжилтийг хэмжих; графитаар <b>электроны дифракц</b> хийж торны зайг олох.",
    kit: ["Тоон загвар: FDM (N = 400), Штурмын бисекц + урвуу итераци", "STM: W зүү, пьезо сканнер, HOPG/Au(111) дээж, гүйдлийн өсгөгч (шуум 0.3 пА)", "H₂ ба D₂ разрядын хоолой, торон спектрометр (0.02 нм)", "Электроны дифракцын туба (поликристалл графит, L = 135 мм), 2–10 кВ тэжээл, штангенциркуль"],
    theory: "<p><b>FDM:</b> −(ħ²/2m)(ψ<sub>i+1</sub> − 2ψ<sub>i</sub> + ψ<sub>i−1</sub>)/Δx² + V<sub>i</sub>ψ<sub>i</sub> = Eψ<sub>i</sub> — гурван диагональт матрицын хувийн утга; Штурмын дарааллаар n-р утгыг бисекцээр, ψ-г урвуу итерациар олно. V-г нүд бүрт дундажилна. Алдаа O(Δx²) тул Ричардсоны экстраполяц E∞ ≈ (4E<sub>2N</sub> − E<sub>N</sub>)/3. Хязгаартай нүхний аналитик: z·tg z = √(z₀² − z²) (тэгш), −z·ctg z = √(z₀² − z²) (сондгой), z₀ = (a/2)√(2mV₀)/ħ; осциллятор E_n = (n + ½)ħω. Квант нүх: ΔE_c = 0.67·1.247x эВ, m* = 0.067m_e (GaAs, хоёр давхаргад ижил m* гэж үзсэн).</p>" +
      "<p><b>Туннель:</b> E &lt; V₀ үед T = [1 + V₀²sh²(κd)/(4E(V₀ − E))]<sup>−1</sup>, κ = √(2m(V₀ − E))/ħ. <b>STM:</b> I ∝ V·e<sup>−2κz</sup>, κ = 0.5123·√φ Å⁻¹ ⇒ ln I-ийн налалт b = −2κ-аас үзэгдэх хаалтын өндөр φ = (b/1.0246)² эВ; 1 Å-д гүйдэл ~10 дахин өөрчлөгдөнө.</p>" +
      "<p><b>Устөрөгч:</b> ψ_nlm = R_nl(r)·Y_lm, R_nl ∝ ρ<sup>l</sup>e<sup>−ρ/2</sup>L<sup>2l+1</sup><sub>n−l−1</sub>(ρ), ρ = 2r/(na₀). Цэгүүдийг радиал магадлал r²R² (урвуу тархалтын функц) ба |Y|² (татгалзах арга)-аар түүвэрлэнэ; өнгө нь ψ-ийн тэмдэг. <b>Бальмер:</b> 1/λ_вак = R_M(1/4 − 1/n²), R_M = R∞/(1 + m_e/M); спектрометр агаарт λ_агаар = λ_вак/n_агаар хэмждэг. H ба D-ийн Hα ялгаа ≈ 0.18 нм.</p>" +
      "<p><b>Электроны дифракц:</b> λ = h/√(2m_eeU(1 + eU/2m_ec²)); Брэгг 2d·sin θ = λ, туба дээр D = 2L·tg 2θ. Графит: d₁₀₀ = 213 пм, d₁₁₀ = 123 пм. Тогтмолууд CODATA 2018.</p>",
    safety: "Дифракцын тубад 10 кВ хүртэл хүчдэл ба сул рентген цацраг үүснэ — хамгаалалтын хаалттай, газардуулгатай ажилла, 10 кВ-оос бүү хэтрүүл. Разрядын хоолойн тэжээл 5 кВ — залгаасанд бүү хүр. STM-ийн зүүг шүлтээр (KOH/NaOH) хурцлахдаа нүдний шил, бээлий зүү.",
    steps: ["Нүхний E_n, ψ_n-ийг тоон аргаар олж аналитиктай харьцуулна", "Торын N-ийг өөрчилж нийлэлт, Ричардсоны экстраполяцыг шалгана", "Хаалтын T(E) ба STM-ийн I(z)-ээс φ-г тооцно", "H орбиталуудыг n, l, m-ээр харж, Бальмерийн шугамуудыг бүртгэнэ", "1/λ–(1/4 − 1/n²) шулуунаас R_H (ба R_D)-г тооцно", "Электроны дифракцаар графитын d₁, d₂-г тодорхойлно"],
    params: [
      { k: "ex", n: "Туршилт", opts: [["well", "Потенциал нүх (FDM)"], ["tun", "Туннель ба STM"], ["orb", "H орбитал ба Бальмер"], ["dif", "Электроны дифракц"]], v: "well" },
      { k: "pot", n: "Потенциал", opts: Object.entries(POT), v: "fin" },
      { k: "aw", n: "Нүхний өргөн a", u: "нм", min: 0.3, max: 12, step: 0.1, v: 1.0 },
      { k: "V0", n: "Хаалт/нүхний өндөр V₀", u: "эВ", min: 0.1, max: 5, step: 0.05, v: 1.0 },
      { k: "bw", n: "Давхар нүхний хаалт b", u: "нм", min: 0.1, max: 2, step: 0.05, v: 0.4 },
      { k: "hw", n: "Осциллятор ħω", u: "эВ", min: 0.05, max: 1, step: 0.01, v: 0.2 },
      { k: "E", n: "Бөөмийн энерги E", u: "эВ", min: 0.05, max: 5, step: 0.05, v: 0.5 },
      { k: "bd", n: "Хаалтын зузаан d", u: "нм", min: 0.1, max: 2, step: 0.05, v: 0.5 },
      { k: "tip", n: "STM дээж", opts: Object.entries(TIP).map(([k, v]) => [k, `${v[1]} (φ ${v[0]} эВ)`]), v: "hopg" },
      { k: "z", n: "Зүү–гадаргуу z", u: "Å", min: 4, max: 10, step: 0.05, v: 6 },
      { k: "n", n: "Үндсэн квант тоо n", u: "", min: 1, max: 4, step: 1, v: 3 },
      { k: "l", n: "Орбитал квант тоо l", u: "", min: 0, max: 3, step: 1, v: 2 },
      { k: "m", n: "Соронзон квант тоо m", u: "", min: -3, max: 3, step: 1, v: 0 },
      { k: "lamp", n: "Чийдэн", opts: [["h", "H₂ (устөрөгч)"], ["d", "D₂ (дейтери)"]], v: "h" },
      { k: "ln", n: "Бальмерийн шугам n → 2", u: "", min: 3, max: 7, step: 1, v: 3 },
      { k: "vac", n: "Агаар → вакуум засвар", bool: true, v: true },
      { k: "U", n: "Хурдасгах хүчдэл U", u: "кВ", min: 2, max: 10, step: 0.1, v: 5 },
      { k: "rel", n: "Релятив засвар (λ)", bool: true, v: true },
    ],
    actions: [{ k: "go", n: "Нийлэлтийн шалгалт", pri: true, icon: "play" }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "iz", n: "I(z) спектроскопи", icon: "trend" }, { k: "fit", n: "Аналитиктай харьцуулах", icon: "check" }, { k: "new", n: "Шинэ seed", icon: "shuffle" }],
    chart: { x: "x, нм", y: "E, эВ", type: "line", series: [{ n: "V(x)" }] },
    cols: COLS.well,
    view: { pos: [0, 6.5, 11], target: [0, 1.6, 0] },
    reset() { seed = newSeed(); r = rng(seed); bal = []; dif = []; stm = []; hasImg = false; img.data.fill(0); X.result(null); setEx(pickK(P.ex, COLS, "well")); },
    onParam(k) {
      if (k === "ex") { setEx(pickK(P.ex, COLS, "well")); return; }
      if (k === "pot") { const q = potK() === "qw"; if (q && +P.aw < 3) X.setParam("aw", 8); else if (!q && +P.aw > 4) X.setParam("aw", 1); }
      if (ex === "well" && ["pot", "aw", "V0", "bw", "hw"].includes(k)) compute();
      if (ex === "tun" && ["E", "V0", "bd", "tip"].includes(k)) { tunDraw(); cvMode = "T"; tunChart(); }
      if (ex === "orb" && ["n", "l", "m"].includes(k)) { const [, l, m] = qn(); if (+P.l !== l) X.setParam("l", l); if (+P.m !== m) X.setParam("m", m); orbital(); X.step(3); }
      if (ex === "orb" && k === "lamp") orbChart();
      if (ex === "dif" && k === "U") difDraw();
      dirty = true;
    },
    onAction(k) {
      if (k === "new") { I.reset(); return; }
      if (ex === "well") {
        if (k === "go" || k === "rec" || k === "fit") { const s1 = solve(200), s2 = solve(400), s3 = solve(800), pk = POT[potK()], out = []; let mx = 0;
          for (let n = 0; n < nl; n++) { const E2 = s2.E[n], Er = (4 * s3.E[n] - s2.E[n]) / 3, Ea = analytic(n), ok = Number.isFinite(Ea), err = ok ? (E2 / Ea - 1) * 100 : (E2 / Er - 1) * 100; mx = Math.max(mx, Math.abs(err));
            if (k !== "fit") X.row([pk, n + 1, +E2.toFixed(6), +Er.toFixed(6), ok ? +Ea.toFixed(6) : "—", +err.toFixed(4)]);
            out.push(`E${n + 1}: ${nf(s1.E[n] * 1e3, 3)} → ${nf(E2 * 1e3, 3)} → ${nf(s3.E[n] * 1e3, 3)} → R ${nf(Er * 1e3, 3)} мэВ${ok ? ` (аналитик ${nf(Ea * 1e3, 3)})` : ""}`); }
          X.step(0); X.step(1); X.result(`<b>Нийлэлт (${pk}), N = 200 → 400 → 800 → Ричардсон:</b> ${out.join("; ")}. Хамгийн их тоон алдаа ${nf(mx, 4)} %. Алдаа ~Δx² тул N-ийг 2 дахин ихэсгэхэд ~4 дахин буурна.${potK() === "dbl" ? " Давхар нүхэнд аналитик шийд байхгүй тул Ричардсоны утгыг лавлах болгосон." : ""}`); }
      } else if (ex === "tun") {
        if (k === "go") { img.data.fill(0); hasImg = true; scanY = 0; sT = 0; X.act("go", { on: true }); }
        else if (k === "iz") { sw = 0; sT = 0; stm = []; cvMode = "I"; tunChart(); X.act("iz", { on: true }); }
        else if (k === "rec") { const Tt = Tb(+P.E, +P.V0, +P.bd), Ii = Icur(+P.z); X.row(["Хаалт / STM", +P.E, +P.V0, +P.bd, +Tt.toPrecision(4), +P.z, +Ii.toPrecision(4)]); X.step(2); }
        else if (k === "fit") { const a = stm.filter((q) => q[1] > 0.003); if (a.length < 5) { X.note("Эхлээд «I(z) спектроскопи» хий", true); return; } const f = lfit(a.map((q) => [q[0], Math.log(q[1])])); if (!f) return;
          const ph = (f.b / 1.0246) ** 2, U = 2 * ph * f.sb / Math.abs(f.b) * tq(f.n - 2); X.plotSet(1, fline(f, 4, 10, 40, Math.exp)); X.step(2);
          X.result(`<b>STM I(z):</b> ln I = a + b·z, b = ${nf(f.b, 3)} Å⁻¹ = −2κ → <b>φ = (b/1.0246)² = ${pm(ph, U)} эВ</b> (k = t₉₅, ${f.n} цэг); ${TIP[pickK(P.tip, TIP, "hopg")][1]}-ийн ажлын функц ${phiT()} эВ — ${enTxt(En(ph, U, phiT()))}. Гүйдэл 1 Å тутам ${nf(Math.exp(-f.b), 1)} дахин өөрчлөгддөг тул STM босоо чиглэлд пикометрийн мэдрэмжтэй.`); }
      } else if (ex === "orb") {
        if (k === "rec") { recL(clamp(Math.round(+P.ln) || 3, 3, 7)); X.step(3); } else if (k === "go") { for (let n = 3; n <= 7; n++) recL(n); X.step(3); } else if (k === "fit") balFit();
      } else {
        if (k === "go") { sw = 0; sT = 0; X.act("go", { on: true }); } else if (k === "rec") recDif(); else if (k === "fit") difFit();
      }
      dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (sw >= 0) { sT += dt; if (sT >= 0.1) { sT = 0;
        if (ex === "tun") { const z = 4 + sw * 0.25; X.setParam("z", z); const Ii = Math.max(1e-4, +Icur(z).toPrecision(4)); stm.push([z, Ii]); X.plot(0, z, Ii); if (sw % 4 === 0) X.row(["I(z)", "—", "—", "—", "—", z, Ii]); sw++; if (z >= 10) { sw = -1; X.act("iz", { on: false }); X.step(2); } }
        else if (ex === "dif") { const U = 2 + sw; X.setParam("U", U); difDraw(); recDif(); sw++; if (U >= 10) { sw = -1; X.act("go", { on: false }); } }
        else sw = -1; } dirty = true; }
      if (scanY >= 0) { sT += dt; if (sT >= 0.04) { sT = 0; const y = scanY; for (let i = 0; i < 96; i++) { const h = corr(i / 96 * 2.0, y / 96 * 2.0) + 0.03 * r.g(), v = clamp((h + 1.5) / 4.5, 0, 1), k4 = (y * 96 + i) * 4; img.data[k4] = 60 + 195 * v; img.data[k4 + 1] = 40 + 150 * v; img.data[k4 + 2] = 20 + 60 * v; img.data[k4 + 3] = 255; }
        tip.position.set(SX + 1.6 * Math.sin(scanY * 0.7), 0.45 + +P.z * 0.04 + 0.04 * corr(scanY / 48, 0.5), SZ + (scanY / 96 - 0.5) * 3.4); scanY++;
        if (scanY >= 96) { scanY = -1; X.act("go", { on: false }); X.step(2); X.note("Тогтмол гүйдлийн зураг бэлэн: зургаан өнцөгт тор, a = 0.246 нм"); } dirty = true; } }
      else if (ex === "tun") tip.position.set(SX, 0.45 + +P.z * 0.04, SZ);
      if (ex === "orb") oc.p.rotation.y += dt * 0.25;
      if (dirty && g8(dt)) drawScr();
    },
    read() {
      if (ex === "well") return [["Түвшний тоо", nl], ["E₁", nf(ev[0] * 1e3, 3), "мэВ"], ["E₂ − E₁", nl > 1 ? nf((ev[1] - ev[0]) * 1e3, 3) : "—", "мэВ"], ["Δx", sol ? nf(sol.dx * 1e3, 2) : "—", "пм"]];
      if (ex === "tun") return [["T(E)", sci(Tb(+P.E, +P.V0, +P.bd), 3)], ["κ (STM)", nf(kap(), 3), "Å⁻¹"], ["I(z)", nf(Math.exp(-2 * kap() * (+P.z - 5)), 4), "нА"]];
      if (ex === "orb") { const n = clamp(Math.round(+P.ln) || 3, 3, 7); return [["λ_вак", nf(lvac(n), 3), "нм"], ["R_M", nf(RM(), 0), "м⁻¹"], ["Бүртгэл", bal.length]]; }
      return [["λ", nf(lamE(+P.U * 1e3, true) * 1e12, 3), "пм"], ["D₁", nf(ringD(+P.U * 1e3, DG[0]), 1), "мм"], ["D₂", nf(ringD(+P.U * 1e3, DG[1]), 1), "мм"]];
    },
    busy: () => sw >= 0 || scanY >= 0,
    snap: () => ({ seed, ex, bal: bal.slice(-40), dif: dif.slice(-40), stm: stm.slice(-30) }),
    load(s) {
      if (!s || typeof s !== "object") return; const ns = (+s.seed >>> 0) || seed, seedCh = ns !== seed; if (seedCh) { seed = ns; r = rng(seed); }
      const arr = (a, n) => Array.isArray(a) ? a.slice(-n).filter((q) => Array.isArray(q) && q.length >= 2 && Number.isFinite(+q[0]) && Number.isFinite(+q[1])) : [];
      bal = arr(s.bal, 40).map((q) => [num(q[0], 0, 0.25, 0.1), num(q[1], 0, 5, 1), q[2] === "d" ? "d" : "h"]);
      dif = arr(s.dif, 40).filter((q) => Number.isFinite(+q[2])).map((q) => [num(q[0], 2, 10, 5), num(q[1], 0, 200, 0), num(q[2], 0, 200, 0)]);
      if (sw < 0) stm = arr(s.stm, 30).map((q) => [num(q[0], 3, 11, 6), num(q[1], 1e-4, 1e3, 1e-4)]);
      const e2 = pickK(s.ex, COLS, ex); if (e2 !== ex) setEx(e2); else if (seedCh && ex === "orb") orbital(); dirty = true;
    },
    dispose() {},
  };
  return I;
};

/* ======================= nucl — Вайцзеккерийн B/A (МНК), Бейтманы гинж (генератор, секуляр тэнцвэр), NaI(Tl) γ-спектрометр ======================= */
// шугаман тэгшитгэл (Гаусс, хэсэгчилсэн тулгуур) ба олон хувьсагчтай МНК: c, u(c), RMS
function gsolve(A, b) {
  const n = b.length; for (let i = 0; i < n; i++) { let p = i; for (let k = i + 1; k < n; k++) if (Math.abs(A[k][i]) > Math.abs(A[p][i])) p = k; [A[i], A[p]] = [A[p], A[i]]; [b[i], b[p]] = [b[p], b[i]]; if (Math.abs(A[i][i]) < 1e-300) return null;
    for (let k = i + 1; k < n; k++) { const f = A[k][i] / A[i][i]; for (let j = i; j < n; j++) A[k][j] -= f * A[i][j]; b[k] -= f * b[i]; } }
  const x = new Array(n).fill(0); for (let i = n - 1; i >= 0; i--) { let s = b[i]; for (let j = i + 1; j < n; j++) s -= A[i][j] * x[j]; x[i] = s / A[i][i]; } return x;
}
function lsq(rows, ys) {
  const n = rows.length, p = rows[0].length, A = Array.from({ length: p }, () => new Array(p).fill(0)), b = new Array(p).fill(0);
  for (let i = 0; i < n; i++) for (let j = 0; j < p; j++) { b[j] += rows[i][j] * ys[i]; for (let k = 0; k < p; k++) A[j][k] += rows[i][j] * rows[i][k]; }
  const inv = []; for (let j = 0; j < p; j++) { const v = gsolve(A.map((q) => q.slice()), Array.from({ length: p }, (_, k) => +(k === j))); if (!v) return null; inv.push(v); }
  const c = new Array(p).fill(0); for (let j = 0; j < p; j++) for (let k = 0; k < p; k++) c[j] += inv[j][k] * b[k];
  let ss = 0; for (let i = 0; i < n; i++) { let y = 0; for (let j = 0; j < p; j++) y += rows[i][j] * c[j]; ss += (ys[i] - y) ** 2; } const s2 = n > p ? ss / (n - p) : 0;
  return { c, u: c.map((_, j) => Math.sqrt(Math.max(0, s2 * inv[j][j]))), n, p, rms: Math.sqrt(ss / n), inv, s2 };
}
const erf = (x) => { const t = 1 / (1 + 0.3275911 * Math.abs(x)), y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return x < 0 ? -y : y; };

M.nucl = (X) => {
  const P = X.p, LN2 = Math.LN2;
  const COLS = { be: ["Нуклид", "Z", "A", "B/A (AME2020), МэВ", "B/A (загвар), МэВ", "Зөрүү, кэВ"], chain: ["Үйлдэл", "t", "A₁", "A₂", "A₃", "A₂/A₁", "Тайлбар"],
    nai: ["Эх үүсвэр", "E_лавлах, кэВ", "Центроид, суваг", "u(суваг)", "FWHM, кэВ", "R, %", "Цэвэр талбай"] };
  const keep = {}, g8 = gate(8), g10 = gate(10);
  let seed = 1, r = rng(1), ex = "be", dirty = true;
  // ---------- Вайцзеккер, Сегрегийн диаграмм ----------
  const W0 = { aV: 15.75, aS: 17.8, aC: 0.711, aA: 23.7, aP: 11.18 }; let W = { ...W0 }, fitR = null, beRec = [];
  const REF = { h2: ["²H", 1, 2, 1112.283], he4: ["⁴He", 2, 4, 7073.915], li6: ["⁶Li", 3, 6, 5332.331], c12: ["¹²C", 6, 12, 7680.144], o16: ["¹⁶O", 8, 16, 7976.206], ne20: ["²⁰Ne", 10, 20, 8032.240], si28: ["²⁸Si", 14, 28, 8447.744], ca40: ["⁴⁰Ca", 20, 40, 8551.304],
    fe56: ["⁵⁶Fe", 26, 56, 8790.354], ni62: ["⁶²Ni", 28, 62, 8794.553], zr90: ["⁹⁰Zr", 40, 90, 8709.969], sn120: ["¹²⁰Sn", 50, 120, 8504.492], ba138: ["¹³⁸Ba", 56, 138, 8393.420], pb208: ["²⁰⁸Pb", 82, 208, 7867.453], u235: ["²³⁵U", 92, 235, 7590.914], u238: ["²³⁸U", 92, 238, 7570.126] };
  const pairD = (Z, A, w) => { const N = A - Z; return P.pair ? (Z % 2 === 0 && N % 2 === 0 ? 1 : Z % 2 === 1 && N % 2 === 1 ? -1 : 0) * w.aP / Math.sqrt(A) : 0; };
  const BEf = (Z, A, w = W) => { const a3 = Math.cbrt(A); return w.aV * A - w.aS * a3 * a3 - w.aC * Z * (Z - 1) / a3 - w.aA * (A - 2 * Z) ** 2 / A + pairD(Z, A, w); };
  const Z0 = (A) => A / (1.98 + 0.0155 * Math.cbrt(A) ** 2), cx = (N) => -6.4 + N * 0.084, cz = (Z) => 2.9 - Z * 0.056, NBAR = 249 * 7;
  const beG = new T.Group(); X.g.add(beG);
  const bars = imesh(X, boxG(0.075, 1, 0.05), own(X, "#ffffff", { r: 0.6 }), NBAR, beG), hp = pal(X, ["#1e3a8a", "#0891b2", "#22c55e", "#facc15", "#dc2626"]);
  bars.setColorAt(0, X.col("#ffffff")); X.tag(bars, "Сегрегийн диаграмм: x — N, z — Z, баганын өндөр ба өнгө — B/A (Вайцзеккер)");
  const mk = X.sphere(0.08, own(X, "#f8fafc", { e: "#f8fafc", ei: 1.5 })); beG.add(mk);
  { const a = []; for (const m of [2, 8, 20, 28, 50, 82, 126]) { a.push(cx(m), 0.01, cz(0), cx(m), 0.01, cz(100)); if (m <= 100) a.push(cx(0), 0.01, cz(m), cx(160), 0.01, cz(m)); }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(a, 3)); const l = new T.LineSegments(g, new T.LineBasicMaterial({ color: X.col("#f472b6"), transparent: true, opacity: 0.55, toneMapped: false })); beG.add(l); X.tag(l, "Ид шидийн тоо 2, 8, 20, 28, 50, 82, 126 (бүрхүүлийн загвар)"); }
  function segre() {
    let k = 0; for (let A = 2; A <= 250; A++) { const z0 = Math.round(Z0(A)); for (let dz = -3; dz <= 3; dz++, k++) { const Z = z0 + dz, N = A - Z, ba = Z >= 1 && N >= 0 ? BEf(Z, A) / A : 0;
      if (!(ba > 1)) { hide(bars, k); continue; } put(bars, k, cx(N), 0, cz(Z), 1, ba * 0.22, 1); bars.setColorAt(k, hp((ba - 5) / 4)); } }
    bars.instanceMatrix.needsUpdate = true; if (bars.instanceColor) bars.instanceColor.needsUpdate = true;
  }
  const nucK = () => pickK(P.nuc, REF, "fe56");
  function mark() { const [, Z, A] = REF[nucK()]; mk.position.set(cx(A - Z), Math.max(0.1, BEf(Z, A) / A * 0.22) + 0.15, cz(Z)); }
  function beChart() {
    X.chartCfg({ x: "A", y: "B/A, МэВ", type: "line", series: [{ n: "Вайцзеккер (стандарт коэф.)", c: "#2563eb" }, { n: "AME2020 (бүртгэсэн)", c: "#dc2626" }, { n: "Тохируулсан коэф.", c: "#16a34a" }], lines: [{ y: 8.79, n: "⁵⁶Fe / ⁶²Ni", c: "#f59e0b" }], xr: [0, 250], yr: [0, 9.5], logy: false });
    const cur = (w) => { const a = []; for (let A = 4; A <= 250; A += 3) { const Z = Z0(A), a3 = Math.cbrt(A); a.push([A, +((w.aV * A - w.aS * a3 * a3 - w.aC * Z * (Z - 1) / a3 - w.aA * (A - 2 * Z) ** 2 / A) / A).toFixed(4)]); } return a; };
    X.plotSet(0, cur(W0)); X.plotSet(1, beRec.map((k) => [REF[k][2], REF[k][3] / 1e3]).sort((a, b) => a[0] - b[0])); X.plotSet(2, fitR ? cur(W) : []);
  }
  function recBe(k) { const [nm, Z, A, ref] = REF[k], m = BEf(Z, A) / A; if (!beRec.includes(k)) beRec.push(k); X.row([nm, Z, A, +(ref / 1e3).toFixed(4), +m.toFixed(4), Math.round(ref - m * 1e3)]); }
  function beFit() {
    const ks = beRec.filter((k) => REF[k][2] >= 12); if (ks.length < 6) { X.note("A ≥ 12 бүхий 6-аас доошгүй нуклид бүртгэ («Бүгдийг бүртгэх»)", true); return; }
    const rows = [], ys = []; for (const k of ks) { const [, Z, A, ref] = REF[k], a3 = Math.cbrt(A); rows.push([A, -a3 * a3, -Z * (Z - 1) / a3, -((A - 2 * Z) ** 2) / A]); ys.push(ref * A / 1e3 - pairD(Z, A, W0)); }
    const f = lsq(rows, ys); if (!f) { X.note("Тохируулга тогтворгүй — өөр нуклидууд нэм", true); return; }
    const t = tq(f.n - f.p), nm = ["a_V", "a_S", "a_C", "a_A"], ref = [W0.aV, W0.aS, W0.aC, W0.aA]; W = { aV: f.c[0], aS: f.c[1], aC: f.c[2], aA: f.c[3], aP: W0.aP }; fitR = { c: f.c.slice(), u: f.u.map((v) => v * t), n: f.n, rms: f.rms };
    segre(); mark(); beChart(); X.step(1);
    X.result(`<b>Вайцзеккерийн коэффициент (МНК, ${f.n} нуклид, k = t₉₅):</b> ${nm.map((s, i) => `${s} = ${pm(f.c[i], t * f.u[i])} МэВ (сурах бичиг ${ref[i]})`).join("; ")}. Нийт B-ийн үлдэгдлийн RMS = ${nf(f.rms, 2)} МэВ. Ид шидийн тоотой цөмд (¹⁶O, ⁴⁰Ca, ²⁰⁸Pb) үлдэгдэл эерэг — бүрхүүлийн засвар загварт ороогүй. Хослолын гишүүн a_P = ${W0.aP} МэВ тогтмол.`);
  }
  // ---------- Бейтманы гинж ----------
  const CH = {
    mo: { n: "⁹⁹Mo → ⁹⁹ᵐTc генератор", sp: ["⁹⁹Mo", "⁹⁹ᵐTc", "⁹⁹Tc"], T: [65.94, 6.0067, 0], b: [0.876, 1], tu: "ц", win: 240, wp: 4, ds: 1.6, A0: 20000, au: "МБк", eff: 0.9, cnt: 50 },
    sr: { n: "⁹⁰Sr → ⁹⁰Y (секуляр тэнцвэр)", sp: ["⁹⁰Sr", "⁹⁰Y", "⁹⁰Zr"], T: [28.79 * 8766, 64.05, 0], b: [1, 1], tu: "ц", win: 600, wp: 10, ds: 4, A0: 3.7, au: "МБк", eff: 0.98, cnt: 2e4 },
    rn: { n: "²²²Rn ба богино наст охин бүтээгдэхүүн", sp: ["²²²Rn", "²¹⁸Po", "²¹⁴Pb", "²¹⁴Bi", "²¹⁰Pb"], T: [3.8235 * 1440, 3.098, 27.06, 19.9, 0], b: [1, 1, 1, 1], tu: "мин", win: 240, wp: 4, ds: 0.5, A0: 1000, au: "Бк/м³", eff: 1, cnt: 5 },
  };
  const SPC = ["#2563eb", "#dc2626", "#16a34a", "#f59e0b", "#94a3b8"], LM = new Float64Array(5), N0 = new Float64Array(5), Nn = new Float64Array(5);
  let chK = "mo", tC = 0, t0 = 0, tEnd = 0, run = false, hist = [], sepT = [], nextS = 0, NT = 0, lastQC = "";
  const C = () => CH[chK], Aof = (i) => LM[i] * Nn[i];
  function bate(t) {
    const c = C(), ns = c.sp.length; let s = 0;
    for (let j = 0; j < ns - 1; j++) { let v = 0; for (let i = 0; i <= j; i++) { if (!N0[i]) continue; let pr = 1; for (let k = i; k < j; k++) pr *= c.b[k] * LM[k]; let sm = 0;
      for (let m = i; m <= j; m++) { let d = 1; for (let q = i; q <= j; q++) if (q !== m) d *= LM[q] - LM[m]; sm += Math.exp(-LM[m] * t) / d; } v += N0[i] * pr * sm; } Nn[j] = Math.max(0, v); s += Nn[j]; }
    Nn[ns - 1] = Math.max(0, NT - s);
  }
  function chInit() { const c = C(); for (let i = 0; i < 5; i++) { LM[i] = i < c.sp.length && c.T[i] > 0 ? LN2 / c.T[i] : 0; N0[i] = 0; } N0[0] = c.A0 / LM[0]; NT = N0[0]; tC = t0 = nextS = 0; tEnd = c.win; hist = []; sepT = []; lastQC = ""; run = false; bate(0); }
  const chG = new T.Group(); X.g.add(chG);
  { const pot = X.cyl(0.55, 0.6, 1.3, "#6b7280", { m: 0.5, r: 0.4 }); pot.position.set(-2.2, 0, 0); chG.add(pot); X.tag(pot, "Генератор / эх үүсвэрийн хар тугалган хамгаалалт (Al₂O₃ багана дотор)");
    const cap = X.cyl(0.3, 0.35, 0.18, "#334155"); cap.position.set(-2.2, 1.3, 0); chG.add(cap); const pig = X.cyl(0.22, 0.22, 0.5, "#52525b", { m: 0.5 }); pig.position.set(-1.2, 0, 0.7); chG.add(pig); X.tag(pig, "Элюатын шилэн сав хар тугалган «гахай» дотор");
    const dc = X.cyl(0.42, 0.42, 1.0, "#e5e7eb", { r: 0.4 }); dc.position.set(-0.1, 0, 0.4); chG.add(dc); X.tag(dc, "Ионжуулагч камерын идэвх хэмжигч (dose calibrator), нарийвчлал ±3 %");
    const dsp = X.box(0.8, 0.5, 0.12, own(X, "#0f172a", { e: "#22d3ee", ei: 0.25 })); dsp.position.set(-0.1, 1.05, 0.4); chG.add(dsp); }
  const cbar = imesh(X, boxG(0.4, 1, 0.4), own(X, "#ffffff", { r: 0.5 }), 10, chG); for (let i = 0; i < 10; i++) { cbar.setColorAt(i, X.col(SPC[i % 5])); hide(cbar, i); } X.tag(cbar, "Урд эгнээ — идэвх A, хойд эгнээ — атомын тоо N (лог масштаб, зүйл тус бүр)");
  function chBars() { const c = C(), ns = c.sp.length; for (let i = 0; i < 5; i++) { const x = 1.4 + i * 0.75;
      if (i >= ns) { hide(cbar, i); hide(cbar, i + 5); continue; } const ha = LM[i] > 0 ? clamp(Math.log10(Aof(i) / c.A0) + 4, 0, 5) * 0.32 : 0, hn = clamp(Math.log10(Math.max(Nn[i], 1e-30) / NT) + 5, 0, 5) * 0.32;
      if (ha > 0.005) put(cbar, i, x, 0, 0.6, 1, ha, 1); else hide(cbar, i); if (hn > 0.005) put(cbar, i + 5, x, 0, -0.3, 1, hn, 1); else hide(cbar, i + 5); }
    cbar.instanceMatrix.needsUpdate = true; if (cbar.instanceColor) cbar.instanceColor.needsUpdate = true; }
  function chChart() {
    const c = C(); X.chartCfg({ x: `t, ${c.tu}`, y: `A, ${c.au}`, type: "line", series: c.sp.slice(0, -1).map((n, i) => ({ n, c: SPC[i] })), lines: [], xr: null, yr: null, logy: true });
    for (let i = 0; i < c.sp.length - 1; i++) X.plotSet(i, hist.map((q) => [q[0], q[i + 1]]));
  }
  const Fe = () => { const a = Aof(0) || 1; return (0.105 * Aof(1) + 0.516 * Aof(2) + 0.379 * Aof(3)) / a; };
  function sample() {
    const c = C(), ns = c.sp.length, q = [+tC.toFixed(3)]; for (let i = 0; i < ns - 1; i++) { const A = Aof(i), v = r.poi(A * c.cnt) / c.cnt; q.push(+v.toPrecision(5)); X.plot(i, q[0], q[i + 1]); }
    hist.push(q); if (hist.length > 600) hist.shift(); if (hist.length % 15 === 1) X.row(["Хэмжилт", q[0], q[1], q[2], ns > 3 ? q[3] : "—", +(q[2] / (q[1] || 1)).toFixed(4), chK === "rn" ? `F = ${nf(Fe(), 3)}` : ""]);
  }
  function sep() {
    const c = C(), ns = c.sp.length; bate(tC - t0); const Ael = Aof(1) * c.eff, Ap = Aof(0); let rem = 0;
    for (let i = 1; i < ns - 1; i++) { rem += Nn[i] * c.eff; N0[i] = Nn[i] * (1 - c.eff); } N0[0] = Nn[0]; NT -= rem; t0 = tC; sepT.push(+tC.toFixed(3)); if (sepT.length > 40) sepT.shift(); bate(0);
    if (chK === "mo") { const br = 10 ** (-4.6 + 0.5 * r.g()), ratio = br * Ap * 1e3 / Math.max(Ael, 1e-9), ok = ratio <= 0.15; lastQC = `Mo/Tc = ${nf(ratio, 3)} кБк/МБк — ${ok ? "тэнцсэн" : "ТЭНЦЭЭГҮЙ"} (≤ 0.15, Ph. Eur.)`;
      X.row(["Элюци", +tC.toFixed(2), +Ap.toFixed(1), +Ael.toFixed(1), "—", "—", lastQC]); if (!ok) X.note("Mo нэвтрэлт хэтэрсэн — элюатыг өвчтөнд хэрэглэхгүй", true); }
    else X.row([chK === "sr" ? "Y-ийг химийн аргаар ялгав" : "Охин бүтээгдэхүүнийг шүүв", +tC.toFixed(2), +Ap.toPrecision(5), +Ael.toPrecision(4), "—", "—", `үр ашиг ${c.eff * 100} %`]);
    X.step(3); dirty = true;
  }
  function chFit() {
    const c = C(), ts = sepT.length ? sepT[sepT.length - 1] : 0, seg2 = hist.filter((q) => q[0] > ts); if (hist.length < 8) { X.note("Эхлээд гинжийг ажиллуулж хэмжилт цуглуул", true); return; }
    if (chK === "mo") {
      const f = lfit(hist.filter((q) => q[1] > 0).map((q) => [q[0], Math.log(q[1])])); if (!f) return; const l1 = -f.b, T1 = LN2 / l1, U1 = T1 * f.sb / Math.abs(f.b) * tq(f.n - 2);
      let best = null; for (const q of seg2) if (!best || q[2] > best[2]) best = q; if (!best || best === seg2[seg2.length - 1]) { X.note("⁹⁹ᵐTc-ийн максимум хараахан болоогүй — үргэлжлүүл", true); return; }
      const tm = best[0] - ts, tOf = (l2) => Math.log(l2 / l1) / (l2 - l1), solveL = (t) => { let lo = l1 * 1.0001, hi = l1 * 200; for (let i = 0; i < 80; i++) { const m = 0.5 * (lo + hi); if (tOf(m) > t) lo = m; else hi = m; } return 0.5 * (lo + hi); };
      const T2 = LN2 / solveL(tm), Tp = LN2 / solveL(tm + c.ds), Tm = LN2 / solveL(Math.max(0.1, tm - c.ds)), U2 = Math.abs(Tp - Tm) / 2, k = c.b[0] * LM[1] / (LM[1] - LM[0]), last = hist[hist.length - 1];
      X.step(4); X.result(`<b>⁹⁹Mo/⁹⁹ᵐTc:</b> ln A(⁹⁹Mo) налалтаас <b>T½(⁹⁹Mo) = ${pm(T1, U1)} ц</b> (лавлах 65.94 ц) — ${enTxt(En(T1, U1, 65.94))}. Элюцийн дараах ⁹⁹ᵐTc-ийн максимум t_max = ${nf(tm, 1)} ц (онол ${nf(Math.log(LM[1] / LM[0]) / (LM[1] - LM[0]), 1)} ц) ⇒ t_max = ln(λ₂/λ₁)/(λ₂ − λ₁)-ээс <b>T½(⁹⁹ᵐTc) ≈ ${pm(T2, U2)} ц</b> (лавлах 6.0067 ц; U-г түүврийн алхмаар). Шилжилтийн тэнцвэрт A₂/A₁ = ${nf(last[2] / last[1], 3)} (онол BR·λ₂/(λ₂ − λ₁) = ${nf(k, 3)}).${lastQC ? " Сүүлийн элюцийн QC: " + lastQC + "." : ""}`);
    } else {
      const pts = seg2.filter((q) => q[2] / q[1] < 0.9 && q[2] / q[1] > 0.03).map((q) => [q[0] - ts, Math.log(1 - q[2] / q[1])]); if (pts.length < 5) { X.note("Ялгалтын дараах өсөлтийн үеийг (A₂/A₁ < 0.9) хэмж", true); return; }
      const f = lfit(pts); if (!f) return; const l2 = -f.b, T2 = LN2 / l2, U2 = T2 * f.sb / Math.abs(f.b) * tq(f.n - 2), ref = c.T[1], nm = c.sp[1];
      X.step(4); X.result(`<b>${c.n}:</b> ln(1 − A₂/A₁) = −λ₂t (λ₁ ≪ λ₂) налалтаас <b>T½(${nm}) = ${pm(T2, U2)} ${c.tu}</b> (лавлах ${ref} ${c.tu}, ${f.n} цэг) — ${enTxt(En(T2, U2, ref))}. ${chK === "rn" ? `Тэнцвэрийн коэффициент F = (0.105·A(Po-218) + 0.516·A(Pb-214) + 0.379·A(Bi-214))/A(Rn) = <b>${nf(Fe(), 3)}</b> (ICRP 65; гэрийн агаарт ердийн утга ≈ 0.4).` : `Секуляр тэнцвэрт A(⁹⁰Y)/A(⁹⁰Sr) → 1 хүрэх хугацаа ≈ 7·T½(⁹⁰Y) ≈ ${nf(7 * ref / 24, 0)} хоног.`}`);
    }
  }
  // ---------- NaI(Tl) γ-спектрометр ----------
  const SRC = { cs: ["¹³⁷Cs", [[661.657, 0.851], [32.2, 0.07]]], co: ["⁶⁰Co", [[1173.228, 0.9985], [1332.492, 0.9998]]], na: ["²²Na", [[511.0, 1.807], [1274.537, 0.9994]]], am: ["²⁴¹Am", [[59.541, 0.359]]],
    ba: ["¹³³Ba", [[81.0, 0.329], [276.4, 0.0716], [302.85, 0.1834], [356.01, 0.6205], [383.85, 0.0894]]], unk: ["Үл мэдэгдэх", null] };
  const UNK = [["⁵⁴Mn", [[834.848, 0.99976]]], ["⁶⁵Zn", [[1115.539, 0.5004]]], ["⁸⁸Y", [[898.042, 0.937], [1836.063, 0.992]]], ["⁵⁷Co", [[122.061, 0.856], [136.474, 0.1068]]], ["¹³¹I", [[364.49, 0.815], [636.99, 0.0716]]]];
  const NCH = 1024, SPD = 20, TAUD = 5e-6, shape = new Float64Array(NCH), spec = new Float64Array(NCH);
  let unkI = 0, rres = 0.07, e0 = 3, gk = 2.4, q2 = -8e-6, rateT = 0, tr = 0, tl = 0, acq = false, pk = [], lastRoi = null, chartT = 0;
  const srcK = () => pickK(P.src, SRC, "cs"), lib = () => srcK() === "unk" ? UNK[unkI][1] : SRC[srcK()][1], keVch = () => gk * (750 / +P.hv) ** 7;
  const Ech = (ch) => e0 + keVch() * ch * (1 + q2 * ch), chOf = (E) => { let c = (E - e0) / keVch(); for (let i = 0; i < 4; i++) c -= (Ech(c) - E) / (keVch() * (1 + 2 * q2 * c)); return c; };
  const mu = (E) => 0.2 * (662 / E) ** 0.45 + 6.2 * (100 / E) ** 2.8, eInt = (E) => 1 - Math.exp(-mu(E) * 7.62), PT = (E) => 1 / (1 + (E / 700) ** 1.3), fw = (E) => rres * Math.sqrt(662 * E);
  const kn = (s, ep) => 2 + s * s / (ep * ep * (1 - s) ** 2) + s * (s - 2 / ep) / (1 - s);
  function build() {
    const d = +P.dist, om = 0.5 * (1 - d / Math.hypot(d, 3.81)), A = 37000, Ls = lib(), pre = []; let Rtot = 0;
    for (const [El, I] of Ls) { const R = A * I * om * eInt(El), ep = El / 511, Ec = El * 2 * ep / (1 + 2 * ep), sc = Ec / El; let ik = 0; for (let i = 0; i < 200; i++) ik += kn((i + 0.5) / 200 * sc, ep) * sc / 200; Rtot += R;
      pre.push([El, R, PT(El), fw(El) / 2.3548, ep, Ec, fw(Ec) / 2.3548, 1 / (ik * El), El / (1 + 2 * ep), fw(El / (1 + 2 * ep)) / 2.3548 * 1.6]); }
    rateT = 0; for (let j = 0; j < NCH; j++) { const E = Ech(j + 0.5), dE = Ech(j + 1) - Ech(j); if (!(E > 1) || !(dE > 0)) { shape[j] = 0; continue; } let s = 0;
      for (const [El, R, pt, sg, ep, Ec, sgc, nk, Eb, sb] of pre) { const z = (E - El) / sg; s += R * pt * Math.exp(-0.5 * z * z) / (sg * 2.5066);
        s += R * (1 - pt) * 0.9 * nk * kn(Math.min(E, Ec * 0.999) / El, ep) * 0.5 * (1 - erf((E - Ec) / (1.4142 * sgc)));
        if (El > 200) { const zb = (E - Eb) / sb; s += R * 0.035 * Math.exp(-0.5 * zb * zb) / (sb * 2.5066); } }
      const zx = (E - 75) / (fw(75) / 2.3548), zk = (E - 1460.8) / (fw(1460.8) / 2.3548); s += 0.012 * Rtot * Math.exp(-0.5 * zx * zx) / (fw(75) / 2.3548 * 2.5066) + 20 * Math.exp(-E / 200) / 200 + 0.6 * Math.exp(-0.5 * zk * zk) / (fw(1460.8) / 2.3548 * 2.5066);
      shape[j] = s * dE; rateT += shape[j]; }
    dirty = true;
  }
  function roiAn() {
    const c0 = Math.round(+P.roi), w = Math.round(+P.rw), lo = clamp(c0 - w, 4, NCH - 5), hi = clamp(c0 + w, 4, NCH - 5), n = hi - lo + 1; let SL = 0, SR = 0; for (let k = 1; k <= 3; k++) { SL += spec[lo - k]; SR += spec[hi + k]; }
    const bl = SL / 3, br = SR / 3, bg = (j) => bl + (br - bl) * (j - lo) / Math.max(1, n - 1), nv = (j) => spec[j] - bg(j); let G = 0, net = 0, jm = lo, vm = -Infinity;
    for (let j = lo; j <= hi; j++) { const v = nv(j); G += spec[j]; net += v; if (v > vm) { vm = v; jm = j; } } if (!(net > 30) || !(vm > 5)) return null;
    const h = vm / 2; let jl = jm, jr = jm; while (jl > lo && nv(jl) > h) jl--; while (jr < hi && nv(jr) > h) jr++;
    const xl = jl + (h - nv(jl)) / ((nv(jl + 1) - nv(jl)) || 1), xr = jr - (h - nv(jr)) / ((nv(jr - 1) - nv(jr)) || 1), fwc = clamp(xr - xl, 0.5, 2 * w);
    let sm = 0, m1 = 0; for (let j = Math.max(lo, Math.floor(jm - fwc)); j <= Math.min(hi, Math.ceil(jm + fwc)); j++) { const v = Math.max(0, nv(j)); sm += v; m1 += v * j; }
    return { lo, hi, cen: (sm > 0 ? m1 / sm : jm) + 0.5, uc: fwc / 2.3548 / Math.sqrt(Math.max(sm, 1)), fwc, net, uN: Math.sqrt(G + (n / 6) ** 2 * (SL + SR)), edge: jl <= lo || jr >= hi };
  }
  function naiChart() {
    if (P.cv === "cal") { const ps = pk.filter((p) => p.hv === +P.hv && Number.isFinite(p.E)); X.chartCfg({ x: "Центроид, суваг", y: "E, кэВ", type: "scatter", series: [{ n: "Калибровкын оргил", c: "#dc2626" }, { n: "Шугаман калибровк", c: "#0f172a" }], lines: [], xr: [0, NCH], yr: null, logy: false });
      X.plotSet(0, ps.map((p) => [+p.c.toFixed(2), p.E])); const f = ps.length >= 2 ? lfit(ps.map((p) => [p.c, p.E])) : null; X.plotSet(1, f ? fline(f, 0, NCH) : []); return; }
    const a = []; for (let k = 0; k < NCH / 2; k++) a.push([2 * k + 1, spec[2 * k] + spec[2 * k + 1]]);
    X.chartCfg({ x: "Суваг (MCA)", y: "Тоолол / 2 суваг", type: "line", series: [{ n: `${srcK() === "unk" ? "Үл мэдэгдэх" : SRC[srcK()][0]} · ${+P.hv} В`, c: "#7c3aed" }], lines: [{ x: Math.max(0, +P.roi - +P.rw), n: "ROI", c: "#f59e0b" }, { x: Math.min(NCH, +P.roi + +P.rw), c: "#f59e0b" }], xr: [0, NCH], yr: null, logy: !!P.logy });
    X.plotSet(0, P.logy ? a.map((q) => [q[0], Math.max(0.5, q[1])]) : a);
  }
  function naiFit() {
    const hv = +P.hv, ps = pk.filter((p) => p.hv === hv && Number.isFinite(p.E)); if (ps.length < 3) { X.note(`HV = ${hv} В үед мэдэгдэх эх үүсвэрийн 3-аас доошгүй оргил шинжил`, true); return; }
    const f = lfit(ps.map((p) => [p.c, p.E])); if (!f) return; let rmx = 0; for (const p of ps) rmx = Math.max(rmx, Math.abs(p.E - f.a - f.b * p.c));
    const un = pk.filter((p) => p.hv === hv && p.s === "unk"); let idt = "";
    if (un.length) { const es = un.map((p) => { const E = f.a + f.b * p.c, U = 2 * Math.hypot(f.u(p.c), f.b * p.uc, rmx / Math.sqrt(3)); return [E, U]; });
      const sc = UNK.map(([nm, ls]) => [nm, es.reduce((s, [E, U]) => s + Math.min(...ls.map(([El]) => Math.abs(E - El) / U)), 0) / es.length]).sort((a, b) => a[1] - b[1]);
      idt = ` <b>Үл мэдэгдэх эх үүсвэр:</b> ${es.map(([E, U]) => `E = ${pm(E, U)} кэВ`).join(", ")} ⇒ хамгийн тохирох нуклид <b>${sc[0][0]}</b> (|ΔE|/U = ${nf(sc[0][1], 2)})${sc[0][1] <= 1 ? " — таних шалгуурыг хангасан" : " — U-аас хол, калибровкоо шалга"}; дараагийн хувилбар ${sc[1][0]}.`; }
    const cs = pk.filter((p) => p.hv === hv && Math.abs(p.E - 661.657) < 1)[0]; X.step(7); if (P.cv !== "cal") X.setParam("cv", "cal"); naiChart();
    X.result(`<b>Энергийн калибровк (HV ${hv} В, ${f.n} оргил):</b> E = a + b·ch, a = ${pm(f.a, 2 * f.sa)} кэВ, b = ${pm(f.b, 2 * f.sb)} кэВ/суваг; хамгийн их үлдэгдэл ${nf(rmx, 1)} кэВ (NaI-ийн шугаман бус байдал).${cs ? ` ¹³⁷Cs-ийн нарийвчлал R = FWHM/E = ${nf(cs.fw / 661.657 * 100, 1)} % (ердийн 3″×3″ NaI ≈ 7 %).` : ""}${idt} Аргачлал: IEC 61453 / ANSI N42.14-ийн зарчим (сургалтын хялбаршуулсан загвар).`);
  }
  const naG = new T.Group(); X.g.add(naG);
  { for (const [w, h, d, x, z] of [[1.9, 2.4, 0.2, 0, -0.95], [0.2, 2.4, 1.7, -0.95, -0.05], [0.2, 2.4, 1.7, 0.95, -0.05]]) { const b = X.box(w, h, d, "#52525b", { m: 0.4, r: 0.6 }); b.position.set(x - 0.6, 0, z - 0.4); naG.add(b); X.tag(b, "Хар тугалган хамгаалалт (5 см Pb, дотор талд Cu/Sn бүрээс)"); }
    const pmt = X.cyl(0.36, 0.36, 1.0, "#334155", { m: 0.5 }); pmt.position.set(-0.6, 0.1, -0.45); naG.add(pmt); X.tag(pmt, "Фотоүржүүлэгч хоолой (PMT), өсгөлт ∝ U⁷");
    const cr = X.cyl(0.42, 0.42, 0.42, "#cbd5e1", { m: 0.8, r: 0.25 }); cr.position.set(-0.6, 1.1, -0.45); naG.add(cr); X.tag(cr, "NaI(Tl) 3″×3″ сцинтилляцын талст (Al бүрхүүл)");
    const mca = X.box(1.0, 0.35, 0.8, "#1e3a8a", { r: 0.4 }); mca.position.set(1.4, 0, -1.2); naG.add(mca); X.tag(mca, "Олон сувагт анализатор (MCA, 1024 суваг) ба өндөр хүчдэлийн тэжээл"); }
  const puck = X.cyl(0.13, 0.13, 0.03, own(X, "#facc15", { e: "#f59e0b", ei: 0.4 })); naG.add(puck); X.tag(puck, "Хяналтын эх үүсвэр 37 кБк");
  const fl = cloud(X, 160, 0.06, { add: true, parent: naG }), flLife = new Float32Array(160); let flI = 0;
  for (let i = 0; i < 160; i++) { fl.pos[i * 3] = -0.6; fl.pos[i * 3 + 1] = 1.3; fl.pos[i * 3 + 2] = -0.45; } fl.upd(160);
  // ---------- дэлгэц, хувилбар ----------
  const MO = mon(X, 3.2, 1.6, 0.85, { at: [-4.6, 0, -2.9], ry: 0.3 }), scr = MO.scr; X.tag(scr.mesh, "Хэмжилт / MCA-ийн дэлгэц");
  function drawScr() {
    dirty = false;
    scr.set((c, W, H) => {
      if (ex === "be") { const [nm, Z, A, ref] = REF[nucK()], b = BEf(Z, A), sn = b - BEf(Z, A - 1), qa = A > 8 && Z > 4 ? BEf(Z - 2, A - 4) + 28.296 - b : NaN, qf = A > 100 ? 2 * BEf(Z / 2, A / 2) - b : NaN;
        txt(c, `${nm} (Z = ${Z}, N = ${A - Z}) · ${fitR ? "тохируулсан" : "стандарт"} коэффициент`, 22, 30, { f: F(22, 800), c: "#93c5fd" });
        txt(c, `B/A: загвар ${nf(b / A, 3)} МэВ · AME2020 ${nf(ref / 1e3, 3)} МэВ · зөрүү ${Math.round(ref - b / A * 1e3)} кэВ`, 22, 84, { f: F(22, 700), c: "#f8fafc" });
        txt(c, `S_n ≈ ${nf(sn, 2)} МэВ   Q_α ≈ ${nf(qa, 2)} МэВ   Q_хуваагдал(тэгш) ≈ ${nf(qf, 0)} МэВ`, 22, 140, { f: F(21, 700), c: "#fde68a" });
        txt(c, `a_V ${nf(W.aV, 2)} · a_S ${nf(W.aS, 2)} · a_C ${nf(W.aC, 3)} · a_A ${nf(W.aA, 2)} · a_P ${W.aP} МэВ`, 22, 196, { f: F(20, 600), c: "#cbd5e1" });
        txt(c, `Бүртгэсэн нуклид: ${beRec.length}/16 · ягаан шугам — ид шидийн тоо`, 22, 250, { f: F(19, 600), c: "#94a3b8" }); }
      else if (ex === "chain") { const cc = C(), ns = cc.sp.length; txt(c, `${cc.n} · t = ${nf(tC, 2)} ${cc.tu}${run ? " ▶" : ""}`, 22, 30, { f: F(22, 800), c: "#93c5fd" });
        for (let i = 0; i < ns; i++) txt(c, `${cc.sp[i]}  T½ ${cc.T[i] ? (cc.T[i] > 1e4 ? nf(cc.T[i] / 8766, 2) + " жил" : nf(cc.T[i], 3) + " " + cc.tu) : "тогтвортой"}  ·  A = ${LM[i] ? sci(Aof(i), 3) + " " + cc.au : "—"}  ·  N/N₀ = ${sci(Nn[i] / N0[0] || 0, 2)}`, 22, 82 + i * 40, { f: F(19, 700), c: SPC[i] });
        txt(c, chK === "rn" ? `Тэнцвэрийн коэффициент F = ${nf(Fe(), 3)}` : `A₂/A₁ = ${nf(Aof(1) / (Aof(0) || 1), 4)}${lastQC ? " · " + lastQC : ""}`, 22, 300, { f: F(19, 700), c: "#fde68a" }); }
      else { const lf = 1 / (1 + rateT * TAUD), tot = spec.reduce((s, v) => s + v, 0); let ym = 10; for (let j = 0; j < NCH; j++) ym = Math.max(ym, spec[j]);
        txt(c, `MCA · ${srcK() === "unk" ? "Үл мэдэгдэх" : SRC[srcK()][0]} · HV ${+P.hv} В · d = ${+P.dist} см`, 22, 24, { f: F(20, 800), c: "#93c5fd" });
        txt(c, `Бодит ${nf(tr, 0)} с · амьд ${nf(tl, 0)} с · үхэл ${nf((1 - lf) * 100, 1)} % · ${nf(rateT, 0)} имп/с · Σ ${sci(tot, 2)}`, 22, 54, { f: F(17, 600), c: "#cbd5e1" });
        const o = cplot(c, 40, 74, W - 60, H - 104, { xr: [0, NCH], yr: P.logy ? [0.5, ym * 2] : [0, ym * 1.1], logy: !!P.logy, bg: "#020617", xl: "суваг", yl: "тоолол", mk: [{ x: Math.max(0, +P.roi - +P.rw), c: "#f59e0b" }, { x: Math.min(NCH, +P.roi + +P.rw), c: "#f59e0b" }] });
        c.save(); c.beginPath(); c.rect(40, 74, W - 60, H - 104); c.clip(); c.strokeStyle = "#a78bfa"; c.lineWidth = 1.6; c.beginPath(); for (let j = 0; j < NCH; j++) { const x = o.sx(j + 0.5), y = o.sy(Math.max(spec[j], 0.5)); j ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); c.restore();
        if (lastRoi) txt(c, `ROI: центроид ${nf(lastRoi.cen, 2)} ± ${nf(lastRoi.uc, 2)}, FWHM ${nf(lastRoi.fwc, 1)} суваг, цэвэр ${nf(lastRoi.net, 0)} ± ${nf(lastRoi.uN, 0)}`, W - 30, 100, { f: F(17, 700), c: "#fde68a", a: "right" }); }
    });
  }
  function layout() {
    beG.visible = ex === "be"; chG.visible = ex === "chain"; naG.visible = ex === "nai";
    X.look(ex === "be" ? [0, 0.6, 0] : ex === "chain" ? [0.6, 0.8, 0.2] : [-0.4, 1.2, -0.5], ex === "be" ? 13 : ex === "chain" ? 9 : 7);
  }
  function setEx(to) {
    swapEx(X, I, keep, ex === to ? null : ex, to, COLS); ex = to; run = acq = false;
    X.act("go", { n: ex === "be" ? "Бүгдийг бүртгэх" : ex === "chain" ? "Эхлүүлэх / зогсоох" : "Хэмжилт эхлүүлэх / зогсоох", on: false }); X.act("sep", { disabled: ex !== "chain" }); X.act("clr", { disabled: ex !== "nai" });
    X.act("rec", { n: ex === "nai" ? "Оргил шинжлэх (ROI)" : "Бүртгэх" }); X.act("fit", { n: ex === "be" ? "Коэффициент тохируулах (МНК)" : ex === "chain" ? "Хагас задралын хугацаа" : "Калибровк ба таних" });
    layout(); if (ex === "be") { segre(); mark(); beChart(); } else if (ex === "chain") { chBars(); chChart(); } else { puck.position.set(-0.6, 1.52 + +P.dist * 0.1, -0.45); build(); naiChart(); }
    dirty = true;
  }
  function naiReset() { spec.fill(0); tr = tl = 0; lastRoi = null; acq = false; X.act("go", { on: false }); }

  const I = {
    title: "Цөмийн физик: холбоосын энерги (Вайцзеккер), задралын гинж (Бейтман), NaI(Tl) гамма-спектрометр",
    goal: "Вайцзеккерийн хагас эмпирик томьёогоор <b>B/A</b>-г Сегрегийн диаграммаар дүрсэлж, AME2020-ийн өгөгдлөөр коэффициентийг <b>олон хувьсагчтай МНК</b>-аар тохируулах; <b>Бейтманы тэгшитгэлээр</b> ⁹⁹Mo/⁹⁹ᵐTc генераторын шилжилтийн тэнцвэр, элюци ба Mo нэвтрэлтийн QC, ⁹⁰Sr/⁹⁰Y секуляр тэнцвэр, радоны охин бүтээгдэхүүн ба тэнцвэрийн коэффициентийг судлах; <b>NaI(Tl) спектрометрийн</b> энергийн калибровк, нарийвчлал, үхэл хугацааг тодорхойлж үл мэдэгдэх изотопыг таних.",
    kit: ["Нуклидын өгөгдөл: AME2020 (B/A), ENSDF (T½, Eγ, Iγ)", "⁹⁹Mo/⁹⁹ᵐTc генератор, ионжуулагч камерын идэвх хэмжигч, Mo нэвтрэлтийн хар тугалган сав", "⁹⁰Sr/⁹⁰Y эх үүсвэр, радоны камер (1000 Бк/м³)", "NaI(Tl) 3″×3″ + PMT, 1024 сувагт MCA, HV 650–850 В, Pb хамгаалалт", "Хяналтын эх үүсвэр: ¹³⁷Cs, ⁶⁰Co, ²²Na, ²⁴¹Am, ¹³³Ba (37 кБк) ба үл мэдэгдэх U"],
    theory: "<p><b>Вайцзеккер:</b> B = a_V·A − a_S·A<sup>2/3</sup> − a_C·Z(Z − 1)/A<sup>1/3</sup> − a_A·(N − Z)²/A ± a_P/A<sup>1/2</sup>. Эхний дөрвөн коэффициент шугаман тул AME2020-ийн B-ээр МНК (нормаль тэгшитгэл, ковариацын матриц)-аар тохируулна. β-тогтвортой хөндий Z₀ ≈ A/(1.98 + 0.0155A<sup>2/3</sup>). S_n = B(Z, A) − B(Z, A − 1), Q_α = B(Z − 2, A − 4) + B(⁴He) − B(Z, A).</p>" +
      "<p><b>Бейтман:</b> N_j(t) = Σ<sub>i≤j</sub> N_i(0)·Π<sub>k=i</sub><sup>j−1</sup>b_kλ_k·Σ<sub>m=i</sub><sup>j</sup> e<sup>−λ_m t</sup>/Π<sub>p≠m</sub>(λ_p − λ_m). Шилжилтийн тэнцвэр (λ₁ &lt; λ₂): A₂/A₁ → b·λ₂/(λ₂ − λ₁), t_max = ln(λ₂/λ₁)/(λ₂ − λ₁) ≈ 22.9 ц. Секуляр (λ₁ ≪ λ₂): A₂ = A₁(1 − e<sup>−λ₂t</sup>). Радоны тэнцвэрийн коэффициент F = (0.105C₁ + 0.516C₂ + 0.379C₃)/C_Rn.</p>" +
      "<p><b>NaI(Tl):</b> фото оргил (Гаусс, FWHM ≈ 7 %·√(662/E)), Комптоны үргэлжлэл (Клейн–Нишина) ба ирмэг E_C = E·2ε/(1 + 2ε), ε = E/m_ec², буцаж ойсон оргил E/(1 + 2ε), Pb-ийн K рентген 75 кэВ. PMT-ийн өсгөлт ∝ U⁷ тул HV өөрчлөхөд калибровк хүчингүй. Үхэл хугацаа τ = 5 мкс (саадгүй загвар): m = n/(1 + nτ). Оргилын талбай: ROI-ийн ирмэгийн 3 сувгаар шугаман фон хасна, центроидын u = σ/√N.</p>",
    safety: "Нээлттэй цацрагийн эх үүсвэртэй ажиллахдаа ALARA: хугацаа, зай, хамгаалалт; дозиметр зүү. ⁹⁹Mo/⁹⁹ᵐTc элюатыг хар тугалган саванд, хавчаараар бариарай. Радоны камерт агааржуулалтгүй бүү ажилла. NaI-ийн HV (≤ 1 кВ) залгаатай үед холбогчийг бүү салга; талстыг дулааны цочролоос хамгаал (хагардаг).",
    steps: ["Сегрегийн диаграммаар B/A, ид шидийн тоо, Q-утгыг судална", "AME2020-ийн өгөгдлөөр Вайцзеккерийн коэффициентийг тохируулна", "Гинжийг ажиллуулж Бейтманы муруйг хэмжинэ", "Элюци / ялгалт хийж охин бүтээгдэхүүний өсөлтийг ажиглана", "Хагас задралын хугацаа, тэнцвэрийн харьцааг тооцно", "NaI-ийн HV, зайг тохируулж спектр цуглуулна", "Мэдэгдэх эх үүсвэрийн оргилуудыг ROI-оор шинжилнэ", "Калибровк хийж үл мэдэгдэх изотопыг танина"],
    params: [
      { k: "ex", n: "Туршилт", opts: [["be", "Холбоосын энерги B/A"], ["chain", "Задралын гинж (Бейтман)"], ["nai", "NaI(Tl) γ-спектрометр"]], v: "be" },
      { k: "nuc", n: "Нуклид", opts: Object.entries(REF).map(([k, v]) => [k, v[0]]), v: "fe56" },
      { k: "pair", n: "Хослолын гишүүн a_P", bool: true, v: true },
      { k: "ch", n: "Гинж", opts: Object.entries(CH).map(([k, v]) => [k, v.n]), v: "mo" },
      { k: "warp", n: "Хугацааны хурдасгал", u: "×", min: 0.25, max: 4, step: 0.25, v: 1 },
      { k: "src", n: "γ-эх үүсвэр", opts: Object.entries(SRC).map(([k, v]) => [k, v[0]]), v: "cs" },
      { k: "hv", n: "PMT-ийн хүчдэл HV", u: "В", min: 650, max: 850, step: 5, v: 750 },
      { k: "dist", n: "Эх үүсвэр–талст зай", u: "см", min: 1, max: 20, step: 0.5, v: 5 },
      { k: "tp", n: "Амьд хугацааны тохируулга", u: "с", min: 60, max: 1800, step: 60, v: 600 },
      { k: "roi", n: "ROI төв", u: "суваг", min: 10, max: 1010, step: 1, v: 275 },
      { k: "rw", n: "ROI хагас өргөн", u: "суваг", min: 4, max: 80, step: 1, v: 22 },
      { k: "logy", n: "Лог масштаб", bool: true, v: true },
      { k: "cv", n: "График", opts: [["spec", "Спектр"], ["cal", "Калибровк"]], v: "spec" },
    ],
    actions: [{ k: "go", n: "Бүгдийг бүртгэх", pri: true, icon: "play" }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "sep", n: "Элюци / ялгах", icon: "drop" }, { k: "clr", n: "Спектр цэвэрлэх", icon: "reset" }, { k: "fit", n: "Тохируулах", icon: "check" }, { k: "new", n: "Шинэ seed", icon: "shuffle" }],
    chart: { x: "A", y: "B/A, МэВ", type: "line", series: [{ n: "Вайцзеккер" }] },
    cols: COLS.be,
    view: { pos: [0, 8, 12], target: [0, 0.6, 0] },
    reset() {
      seed = newSeed(); r = rng(seed); W = { ...W0 }; fitR = null; beRec = []; pk = []; chK = pickK(P.ch, CH, "mo"); chInit();
      unkI = Math.floor(r() * UNK.length); rres = clamp(0.07 + 0.003 * r.g(), 0.062, 0.078); e0 = 3 + 1.5 * r.g(); gk = 2.4 * (1 + 0.01 * r.g()); q2 = -8e-6 * (1 + 0.3 * r.g()); naiReset(); X.result(null); setEx(pickK(P.ex, COLS, "be"));
    },
    onParam(k) {
      if (k === "ex") { setEx(pickK(P.ex, COLS, "be")); return; }
      if (k === "nuc" || k === "pair") { if (k === "pair") { segre(); if (ex === "be") beChart(); } mark(); X.step(0); }
      if (k === "ch") { chK = pickK(P.ch, CH, "mo"); chInit(); X.act("go", { on: false }); if (ex === "chain") { chBars(); chChart(); } }
      if (["src", "hv", "dist"].includes(k)) { puck.position.set(-0.6, 1.52 + +P.dist * 0.1, -0.45); build(); if (k !== "dist") { naiReset(); X.note(k === "hv" ? "HV өөрчлөгдсөн — өсгөлт ∝ U⁷ тул калибровкыг дахин хий" : "Эх үүсвэр солигдсон — спектрийг цэвэрлэв"); } if (ex === "nai") naiChart(); X.step(5); }
      if (["roi", "rw", "logy", "cv"].includes(k) && ex === "nai") naiChart();
      dirty = true;
    },
    onAction(k) {
      if (k === "new") { I.reset(); return; }
      if (ex === "be") { if (k === "rec") { recBe(nucK()); beChart(); X.step(0); } else if (k === "go") { for (const q of Object.keys(REF)) if (!beRec.includes(q)) recBe(q); beChart(); X.step(0); } else if (k === "fit") beFit(); }
      else if (ex === "chain") {
        if (k === "go") { run = !run; if (run && tC >= tEnd) tEnd = tC + C().win; X.act("go", { on: run }); X.step(2); }
        else if (k === "sep") sep(); else if (k === "fit") chFit();
        else if (k === "rec") { bate(tC - t0); const c = C(); X.row(["Бүртгэл", +tC.toFixed(2), +Aof(0).toPrecision(5), +Aof(1).toPrecision(5), c.sp.length > 3 ? +Aof(2).toPrecision(5) : "—", +(Aof(1) / (Aof(0) || 1)).toFixed(4), chK === "rn" ? `F = ${nf(Fe(), 3)}` : ""]); }
      } else {
        if (k === "go") { acq = !acq; if (acq && tl >= +P.tp) { naiReset(); acq = true; } X.act("go", { on: acq }); X.step(5); }
        else if (k === "clr") naiReset();
        else if (k === "rec") { const a = roiAn(); if (!a) { X.note("ROI-д цэвэр тоолол хангалтгүй — спектр цуглуулж, ROI-г оргил дээр тавь", true); return; } lastRoi = a; if (a.edge) X.note("Оргил ROI-д бүрэн багтаагүй — ROI-г өргөсгө эсвэл төвлөрүүл", true);
          const sk = srcK(); let E = NaN; if (sk !== "unk") { let bd = 1e9; for (const [El] of SRC[sk][1]) { const dc = Math.abs(chOf(El) - a.cen); if (dc < bd) { bd = dc; E = El; } } if (bd > 3 * a.fwc / 2.3548 + 2) E = NaN; }
          const fwk = a.fwc * keVch(); pk.push({ s: sk, E, c: a.cen, uc: a.uc, hv: +P.hv, fw: fwk }); if (pk.length > 60) pk.shift();
          X.row([sk === "unk" ? "Үл мэдэгдэх" : SRC[sk][0], Number.isFinite(E) ? E : "?", +a.cen.toFixed(2), +a.uc.toFixed(3), +fwk.toFixed(1), Number.isFinite(E) ? +(fwk / E * 100).toFixed(2) : "—", `${Math.round(a.net)} ± ${Math.round(a.uN)}`]); X.step(6); if (P.cv === "cal") naiChart(); }
        else if (k === "fit") naiFit();
      }
      dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (ex === "chain" && run) { const c = C(); tC += dt * c.wp * +P.warp; bate(tC - t0); if (tC >= nextS) { sample(); nextS = tC + c.ds; } if (tC >= tEnd) { run = false; X.act("go", { on: false }); X.step(2); } if (g10(dt)) chBars(); dirty = true; }
      if (ex === "nai") {
        if (acq && g10(dt)) { const lf = 1 / (1 + rateT * TAUD), d = 0.1 * SPD; for (let j = 0; j < NCH; j++) if (shape[j] > 0) spec[j] += r.poi(shape[j] * d * lf); tr += d; tl += d * lf; chartT += 0.1;
          if (chartT >= 1 && P.cv !== "cal") { chartT = 0; naiChart(); } if (tl >= +P.tp) { acq = false; X.act("go", { on: false }); X.note("Амьд хугацааны тохируулга дууслаа"); naiChart(); } dirty = true; }
        for (let i = 0; i < 160; i++) { if (flLife[i] > 0) { flLife[i] = Math.max(0, flLife[i] - dt * 6); const v = flLife[i]; fl.col[i * 3] = 0.4 * v; fl.col[i * 3 + 1] = 0.7 * v; fl.col[i * 3 + 2] = v; } }
        if (acq) { const nsp = clamp(Math.round(rateT / 500), 1, 6); for (let s = 0; s < nsp; s++) { const i = flI = (flI + 1) % 160, a = TAU * r(), rr = 0.38 * Math.sqrt(r()); fl.pos[i * 3] = -0.6 + rr * Math.cos(a); fl.pos[i * 3 + 1] = 1.12 + 0.38 * r(); fl.pos[i * 3 + 2] = -0.45 + rr * Math.sin(a); flLife[i] = 1; } }
        fl.upd(160);
      }
      if (dirty && g8(dt)) drawScr();
    },
    read() {
      if (ex === "be") { const [, Z, A, ref] = REF[nucK()]; return [["B/A (загвар)", nf(BEf(Z, A) / A, 3), "МэВ"], ["B/A (AME2020)", nf(ref / 1e3, 3), "МэВ"], ["Бүртгэсэн", beRec.length]]; }
      if (ex === "chain") { const c = C(); return [["t", nf(tC, 2), c.tu], ["A₁", sci(Aof(0), 3), c.au], ["A₂", sci(Aof(1), 3), c.au], [chK === "rn" ? "F" : "A₂/A₁", chK === "rn" ? nf(Fe(), 3) : nf(Aof(1) / (Aof(0) || 1), 4)]]; }
      return [["Тоолох хурд", nf(rateT, 0), "имп/с"], ["Үхэл хугацаа", nf(rateT * TAUD / (1 + rateT * TAUD) * 100, 2), "%"], ["Амьд хугацаа", nf(tl, 0), "с"], ["кэВ/суваг ≈", nf(keVch(), 3)]];
    },
    busy: () => run || acq,
    snap: () => ({ seed, ex, beRec: beRec.slice(), W: fitR ? { aV: W.aV, aS: W.aS, aC: W.aC, aA: W.aA } : null, pk: pk.slice(-60), chain: { k: chK, tC, t0, tEnd, NT, N0: Array.from(N0), sepT: sepT.slice(-40) } }),
    load(s) {
      if (!s || typeof s !== "object") return; const ns = (+s.seed >>> 0) || seed;
      if (ns !== seed) { seed = ns; r = rng(seed); unkI = Math.floor(r() * UNK.length); rres = clamp(0.07 + 0.003 * r.g(), 0.062, 0.078); e0 = 3 + 1.5 * r.g(); gk = 2.4 * (1 + 0.01 * r.g()); q2 = -8e-6 * (1 + 0.3 * r.g()); if (ex === "nai") build(); }
      if (Array.isArray(s.beRec)) beRec = [...new Set(s.beRec.slice(0, 16).filter((k) => typeof k === "string" && Object.hasOwn(REF, k)))];
      const w = s.W && typeof s.W === "object" ? s.W : null, wOld = JSON.stringify(W);
      if (w && [w.aV, w.aS, w.aC, w.aA].every((v) => Number.isFinite(+v))) { W = { aV: num(w.aV, 5, 30, W0.aV), aS: num(w.aS, 5, 40, W0.aS), aC: num(w.aC, 0.1, 2, W0.aC), aA: num(w.aA, 5, 50, W0.aA), aP: W0.aP }; fitR = fitR || { c: [], u: [], n: 0, rms: 0 }; } else if (s.W === null) { W = { ...W0 }; fitR = null; }
      if (JSON.stringify(W) !== wOld) { segre(); mark(); }
      if (Array.isArray(s.pk)) pk = s.pk.slice(-60).filter((p) => p && typeof p === "object" && Number.isFinite(+p.c)).map((p) => ({ s: pickK(p.s, SRC, "cs"), E: Number.isFinite(+p.E) && p.E !== null ? num(p.E, 1, 3000, NaN) : NaN, c: num(p.c, 0, NCH, 0), uc: num(p.uc, 0, 100, 1), hv: num(p.hv, 650, 850, 750), fw: num(p.fw, 0, 1000, 0) }));
      const ch = s.chain; if (ch && typeof ch === "object" && Object.hasOwn(CH, ch.k) && Array.isArray(ch.N0) && ch.N0.length === 5 && !run) {
        if (ch.k !== chK) { chK = ch.k; chInit(); } const cw = CH[chK].win; tC = num(ch.tC, 0, 1e5, 0); t0 = num(ch.t0, 0, tC, 0); tEnd = num(ch.tEnd, 0, 1e5 + cw, cw); NT = num(ch.NT, 0, 1e15, NT);
        for (let i = 0; i < 5; i++) N0[i] = num(ch.N0[i], 0, 1e15, 0); sepT = Array.isArray(ch.sepT) ? ch.sepT.slice(-40).map((v) => num(v, 0, 1e5, 0)) : []; nextS = tC; bate(tC - t0); }
      const e2 = pickK(s.ex, COLS, ex); if (e2 !== ex) setEx(e2); dirty = true;
    },
    dispose() {},
  };
  return I;
};

/* ======================= plasma — вакуум систем (шахах хурд, дамжуулалт, хий ялгаралт, ROR), тлеющий разряд ба Ленгмюрын зонд ======================= */
M.plasma = (X) => {
  const P = X.p, NP = isLow() ? 400 : 900, NG = isLow() ? 500 : 900;
  const GAS = { n2: ["N₂ (агаар)", 28, 1.0, 1.0, 1.0], ar: ["Ar", 39.95, 1.6, 1.29, 1.0], he: ["He", 4.0, 0.8, 0.18, 1.8] }; // нэр, M, Пиранийн засвар C, ионжуулалтын мэдрэмж S, Te-ийн коэффициент
  const LEAK = { no: ["Битүү", 0], s: ["Бага 5·10⁻⁵", 5e-5], b: ["Их 1·10⁻³", 1e-3], u: ["Үл мэдэгдэх", -1] };
  const COLS = { pump: ["Үе шат", "t, с", "P (загвар), Па", "Пирани, Па", "Пеннинг, Па", "S_eff, л/с", "Тайлбар"], lang: ["V, В", "I, мА", "I_e, мА", "ln(I_e/мА)", "Бүс"] };
  const keep = {}, g8 = gate(8);
  let seed = 1, r = rng(1), ex = "pump", dirty = true;
  // ---------- вакуум систем ----------
  const VS = { st: "vent", P: 101325, t: 0, tv: 0, rpm: 0, iso: false, leakU: 1e-4, ror: [], tIso: 0 }; let hist = [], sT = 0, nR = 0; const rT = new Float64Array(400), rP = new Float64Array(400);
  const gasK = () => pickK(P.gas, GAS, "n2"), G = () => GAS[gasK()], leakQ = () => { const v = LEAK[pickK(P.lk, LEAK, "no")][1]; return v < 0 ? VS.leakU : v; };
  const Ach = () => { const rr = Math.cbrt(+P.vol / 1000 / (2 * Math.PI)); return 6 * Math.PI * rr * rr * 1e4; }; // см², цилиндр h = 2r
  function cond(Pm) { const d = +P.pd / 1000, l = +P.pl, sm = Math.sqrt(28 / G()[1]), cm = 1.23e5 * d ** 3 / l * sm, ca = 11.6 * Math.PI * (d * 100) ** 2 / 4 * sm, cv = 1.356e6 * d ** 4 * Pm / l * (G()[1] === 4 ? 0.9 : 1); return 1 / (1 / ca + 1 / cm) + cv; }
  const Srot = (p) => Math.max(0, 4.44 * (1 - 0.3 / Math.max(p, 0.3))), Sturb = (p) => 250 * (G()[1] === 4 ? 0.8 : 1) * VS.rpm / (1 + p / 1.0);
  function Seff(p) { if (VS.iso || VS.st === "vent") return 0; const S = VS.st === "hv" ? Sturb(p) + (VS.rpm < 0.3 ? Srot(p) * 0.2 : 0) : Srot(p), C = cond(p); return S > 0 ? S * C / (S + C) : 0; }
  const Qout = () => { const tv = Math.max(VS.tv, 30), q = (P.bake ? 0.01 : 1) * 2e-7 * Ach() * (3600 / tv) + 1e-5 * 50 * Math.sqrt(3600 / tv); return VS.st === "vent" ? 0 : q; };
  const pir = (p) => { const pi = p / G()[2]; return pi > 1e3 ? 1e3 * (pi / 1e3) ** 0.35 : Math.max(pi, 5e-2); }, pen = (p) => p > 1 ? NaN : Math.max(p * G()[3], 1e-7);
  function vacStep(dt) {
    VS.t += dt; if (VS.st !== "vent") VS.tv += dt; const V = +P.vol;
    if (VS.st === "hv") VS.rpm = Math.min(1, VS.rpm + dt / 90); else VS.rpm = Math.max(0, VS.rpm - dt / 300);
    if (VS.st === "rough" && VS.P < 10) { VS.st = "hv"; X.note("P < 10 Па — bypass хаагдаж, турбо насос асав (90 с эргэлт авна)"); X.row(["Турбо асав", +VS.t.toFixed(1), +VS.P.toPrecision(3), +pir(VS.P).toPrecision(3), "—", +Seff(VS.P).toFixed(1), "сэлгэх даралт 10 Па"]); }
    const S = Seff(VS.P), Q = Qout() * (VS.iso ? Math.max(0, 1 - VS.P / 0.02) : 1) + leakQ(); VS.P = clamp((VS.P + dt * Q / V) / (1 + dt * S / V), 1e-8, 101325);
  }
  // 3D: камер, хоолой, насос, мэдрэгч, хийн бөөмс
  const vacG = new T.Group(); X.g.add(vacG); const CX = -2.2, CY = 0.3, CR = 1.0, CH2 = 1.6;
  { const ch = X.cyl(CR, CR, CH2, own(X, "#cbd5e1", { m: 0.8, r: 0.3, op: 0.35 }), { open: true, seg: 40 }); ch.position.set(CX, CY, 0); vacG.add(ch); X.tag(ch, "Зэвэрдэггүй гангийн вакуум камер (хана хий ялгаруулна)");
    const lid = X.cyl(CR + 0.08, CR + 0.08, 0.08, "#94a3b8", { m: 0.8 }); lid.position.set(CX, CY + CH2, 0); vacG.add(lid); const base = X.cyl(CR + 0.1, CR + 0.1, 0.3, "#64748b", { m: 0.6 }); base.position.set(CX, 0, 0); vacG.add(base);
    const pipe = X.cyl(0.14, 0.14, 2.2, "#a1a1aa", { m: 0.8 }); pipe.rotation.z = -Math.PI / 2; pipe.position.set(CX + CR, CY + 0.6, 0); vacG.add(pipe); X.tag(pipe, "Холбох хоолой (диаметр d, урт L) — дамжуулалт C");
    const gv = X.box(0.4, 0.55, 0.5, "#f59e0b", { m: 0.4 }); gv.position.set(CX + CR + 2.35, CY + 0.33, 0); vacG.add(gv); X.tag(gv, "Хаалтын хавхлага (gate valve) — ROR туршилтад хаана");
    const pr = X.cyl(0.09, 0.09, 0.35, "#0ea5e9"); pr.position.set(CX - 0.4, CY + CH2 + 0.08, 0.3); vacG.add(pr); X.tag(pr, "Пирани мэдрэгч (дулаан дамжууллын, 10⁵…5·10⁻² Па, хийнээс хамаарна)");
    const pn = X.cyl(0.12, 0.12, 0.45, "#7c3aed"); pn.position.set(CX + 0.4, CY + CH2 + 0.08, -0.3); vacG.add(pn); X.tag(pn, "Пеннинг (хүйтэн катодын ионжуулагч) мэдрэгч, < 1 Па");
    const rot = X.box(1.2, 0.7, 0.7, "#1d4ed8", { m: 0.3, r: 0.5 }); rot.position.set(CX + 4.6, 0, 1.3); vacG.add(rot); X.tag(rot, "Хоёр шатлалт сэлүүрт насос 16 м³/ц (4.4 л/с), хязгаар 0.3 Па");
    vacG.add(X.tube([[CX + 4.6, 0.7, 1.3], [CX + 4.3, 0.9, 0.7], [CX + 4.0, 0.5, 0.35]], 0.05, "#111827")); }
  const turb = new T.Group(); turb.position.set(CX + 4.0, 0, 0); vacG.add(turb); { const hs = X.cyl(0.42, 0.42, 0.9, "#9ca3af", { m: 0.8, r: 0.3 }); turb.add(hs); X.tag(hs, "Турбомолекуляр насос 250 л/с (N₂), 60 000 эрг/мин"); }
  const rotor = new T.Group(); rotor.position.y = 0.95; turb.add(rotor); const bl = imesh(X, new T.BoxGeometry(0.34, 0.02, 0.08), own(X, "#e5e7eb", { m: 0.9, r: 0.2 }), 24, rotor);
  for (let i = 0; i < 24; i++) put(bl, i, 0.2 * Math.cos(i * TAU / 24), 0, 0.2 * Math.sin(i * TAU / 24), 1, 1, 1, -i * TAU / 24); bl.instanceMatrix.needsUpdate = true;
  const gc = cloud(X, NG, 0.05, { parent: vacG }), gv3 = new Float32Array(NG * 3);
  for (let i = 0; i < NG; i++) { const a = TAU * r(), q = 0.9 * CR * Math.sqrt(r()); gc.pos[i * 3] = CX + q * Math.cos(a); gc.pos[i * 3 + 1] = CY + 0.1 + (CH2 - 0.2) * r(); gc.pos[i * 3 + 2] = q * Math.sin(a); const b = TAU * r(); gv3[i * 3] = Math.cos(b); gv3[i * 3 + 1] = 2 * r() - 1; gv3[i * 3 + 2] = Math.sin(b); const c = X.col("#38bdf8"); gc.col[i * 3] = c.r; gc.col[i * 3 + 1] = c.g; gc.col[i * 3 + 2] = c.b; }
  gc.upd(0);
  function gasMove(dt) {
    const nv = clamp(Math.round(NG * (Math.log10(VS.P) + 6) / 11), 0, NG), sp = 1.2 * Math.sqrt(28 / G()[1]) * dt;
    for (let i = 0; i < nv; i++) { const k = i * 3; let x = gc.pos[k] - CX, y = gc.pos[k + 1], z = gc.pos[k + 2]; x += gv3[k] * sp; y += gv3[k + 1] * sp; z += gv3[k + 2] * sp;
      if (x * x + z * z > (0.92 * CR) ** 2) { gv3[k] = -gv3[k]; gv3[k + 2] = -gv3[k + 2]; x *= 0.98; z *= 0.98; } if (y < CY + 0.05 || y > CY + CH2 - 0.05) { gv3[k + 1] = -gv3[k + 1]; y = clamp(y, CY + 0.05, CY + CH2 - 0.05); }
      gc.pos[k] = x + CX; gc.pos[k + 1] = y; gc.pos[k + 2] = z; } gc.upd(nv);
  }
  function pumpChart() {
    if (P.cv === "ror") { X.chartCfg({ x: "t (хаасны дараа), с", y: "P, Па", type: "scatter", series: [{ n: "Пирани / Пеннинг", c: "#dc2626" }, { n: "Шулуун (dP/dt)", c: "#0f172a" }], lines: [], xr: null, yr: null, logy: false }); X.plotSet(0, VS.ror.map((q) => [q[0], q[1]])); return; }
    X.chartCfg({ x: "t, с", y: "P, Па", type: "line", series: [{ n: "Пирани (уншилт)", c: "#0ea5e9" }, { n: "Пеннинг (уншилт)", c: "#7c3aed" }, { n: "Бодит P (загвар)", c: "#94a3b8" }], lines: [{ y: 10, n: "турбо асах 10 Па", c: "#f59e0b" }], xr: null, yr: [1e-7, 2e5], logy: true });
    X.plotSet(0, hist.map((q) => [q[0], q[2]])); X.plotSet(1, hist.filter((q) => Number.isFinite(q[3])).map((q) => [q[0], q[3]])); X.plotSet(2, hist.map((q) => [q[0], q[1]]));
  }
  function pumpFit() {
    const out = [], ro = []; for (let i = 0; i < nR; i++) if (rP[i] > 50 && rP[i] < 1e3) ro.push([rT[i], rP[i]]); if (ro.length >= 5) { const f = lfit(ro.map((q) => [q[0], Math.log(q[1])])), S = -f.b * +P.vol, U = S * f.sb / Math.abs(f.b) * tq(f.n - 2), C3 = cond(1e3), s3 = Srot(1e3), Sth = s3 * C3 / (s3 + C3);
      out.push(`<b>Сэлүүрт насосны үе:</b> ln P = a − (S_eff/V)·t ⇒ <b>S_eff = ${pm(S, U)} л/с</b> (V = ${+P.vol} л, Пиранийн шугаман муж 50…1000 Па, ${ro.length} цэг; онол S·C/(S + C) ≈ ${nf(Sth, 2)} л/с)`); }
    if (VS.ror.length >= 9) { const a = VS.ror, m = Math.floor(a.length / 3), f1 = lfit(a.slice(0, m)), f3 = lfit(a.slice(-m)), V = +P.vol;
      if (f1 && f3) { const Q1 = f1.b * V, U1 = Math.abs(f1.sb * V) * tq(f1.n - 2), Q3 = f3.b * V, U3 = Math.abs(f3.sb * V) * tq(f3.n - 2); X.plotSet(1, fline(f3, a[0][0], a[a.length - 1][0]));
        out.push(`<b>ROR (хавхлага хаалттай):</b> эхний налалт Q₁ = V·dP/dt = ${pm(Q1, U1)} Па·л/с (хий ялгаралт + гоожилт), сүүлийн налалт Q₃ = ${pm(Q3, U3)} Па·л/с. ${Q3 >= 0.85 * Q1 ? "Өсөлт шугаман — <b>гоожилт давамгай</b>, Q_гоож ≈ Q₃." : Q3 < 0.3 * Q1 ? "Өсөлт ханаж байна — <b>хий ялгаралт (десорбц) давамгай</b>, гоожилт ≲ Q₃." : "Налалт буурч байна — хий ялгаралт нөлөөтэй; хавхлагыг удаан хааж Q₃ тогтворжихыг хүлээ (тогтворжсон налалт ≈ гоожилт)."} Загварын гоожилт ${sci(leakQ(), 2)} Па·л/с.`); } }
    if (!out.length) { X.note("Эхлээд шахалт хийж, дараа нь хавхлагыг хааж ROR-ийг ≥ 9 цэгээр хэмж", true); return; } const C4 = cond(1e-4), S4 = 250 * (G()[1] === 4 ? 0.8 : 1), Sx = S4 * C4 / (S4 + C4);
    X.step(3); X.result(out.join(" ") + ` Хязгаарын даралт P_ult ≈ Q/S_eff = ${sci((Qout() + leakQ()) / Sx, 2)} Па (турбо, S_eff ≈ ${nf(Sx, 0)} л/с). Аргачлал: ISO 21360-1 (шахах хурд), ISO 3567 (мэдрэгчийн тохируулга) — сургалтын хялбаршуулсан загвар.`);
  }
  // ---------- тлеющий разряд ба Ленгмюрын зонд ----------
  const AP = 2 * Math.PI * 0.1e-3 * 5e-3 + Math.PI * 1e-8, RT = 2.0; let sv = [], swp = -1, lf = null, pl = { Te: 2.5, ne: 1e16, Vp: 4, Vf: -9, Iis: 1e-5, Ies: 1e-3 }, kN = 1;
  function plasmaPar() {
    const g = G(), p = +P.pp, I = +P.id, pR = p * RT, Te0 = (1.6 + 8 / Math.sqrt(pR)) * g[4], rr = clamp(+P.pr / 20, 0, 0.95), J0 = (() => { const x = 2.405 * rr; let s = 0, t = 1; for (let k = 0; k < 10; k++) { s += t; t *= -(x * x / 4) / ((k + 1) ** 2); } return s; })();
    const dc = clamp(0.3 * 133 / p * (gasK() === "he" ? 1.6 : 1), 0.2, 6), inPC = +P.zx > 0.4 + 6 * dc, ne = 2e16 * (I / 10) * (50 / p) ** 0.3 * kN * Math.max(J0, 0.02) * (inPC ? 1 : 0.3), Mi = g[1] * AMU, Te = inPC ? Te0 : 0.6 * Te0, Vp = 3 + 0.04 * I + 0.6 * Te, Vf = Vp - Te * (0.5 * Math.log(Mi / (2 * Math.PI * ME)) + 0.5);
    const Ies = QE * ne * AP * Math.sqrt(QE * Te / (2 * Math.PI * ME)), Iis = 0.61 * QE * ne * AP * Math.sqrt(QE * Te / Mi); pl = { Te, ne, Vp, Vf, Iis, Ies, Mi, inPC };
  }
  const Ipr = (V) => { const { Te, Vp, Iis, Ies } = pl, hot = P.bim ? 0.06 : 0, Th = 3 * Te, ie = (T, f) => (V < Vp ? Math.exp((V - Vp) / T) : Math.sqrt(1 + (V - Vp) / T)) * f * Ies * Math.sqrt(T / Te);
    return ie(Te, 1 - hot) + (hot ? ie(Th, hot) : 0) - Iis * (1 + 0.05 * Math.sqrt(Math.max(0, Vp - V) / Te)); };
  const lgG = new T.Group(); X.g.add(lgG); const TL = 4.0, TX = -2.0, TY = 1.3;
  { const gl = X.cyl(0.25, 0.25, TL, own(X, "#e0f2fe", { op: 0.16 }), { open: true, seg: 32 }); gl.rotation.z = -Math.PI / 2; gl.position.set(TX, TY, 0); lgG.add(gl); X.tag(gl, "Шилэн разрядын хоолой (R = 2 см, урт 40 см), Ar");
    for (const [x, c, n] of [[TX + 0.03, "#64748b", "Катод (хүйтэн, Al)"], [TX + TL - 0.06, "#b45309", "Анод"]]) { const e = X.cyl(0.21, 0.21, 0.03, c, { m: 0.8 }); e.rotation.z = -Math.PI / 2; e.position.set(x, TY, 0); lgG.add(e); X.tag(e, n); }
    for (const x of [TX + 0.4, TX + TL - 0.4]) { const s = X.cyl(0.05, 0.07, TY - 0.25, "#334155"); s.position.set(x, 0, 0); lgG.add(s); }
    const ps = X.box(1.1, 0.6, 0.7, "#1f2937", { r: 0.5 }); ps.position.set(2.8, 0, 1.2); lgG.add(ps); X.tag(ps, "Тогтмол гүйдлийн өндөр хүчдэлийн тэжээл (0–1 кВ, 0–50 мА), балласт эсэргүүцэл"); }
  const [zcv, zcx] = canvas(32, 256), ztex = ctex(zcv), zone = new T.Mesh(new T.CylinderGeometry(0.2, 0.2, TL - 0.1, 24, 1, true), new T.MeshBasicMaterial({ map: ztex, transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false, side: T.DoubleSide }));
  zone.rotation.z = Math.PI / 2; zone.position.set(TX + TL / 2, TY, 0); lgG.add(zone); X.tag(zone, "Разрядын бүсүүд: катодын харанхуй зай, сөрөг гэрэлтэлт, Фарадейн харанхуй зай, эерэг багана");
  const probe = new T.Group(); lgG.add(probe); { const w = X.cyl(0.008, 0.008, 0.6, "#e5e7eb", { m: 0.9 }); w.position.y = -0.05; probe.add(w); const sl = X.cyl(0.03, 0.03, 0.9, "#f5f5f4"); sl.position.y = 0.3; probe.add(sl); X.tag(sl, "Ленгмюрын цилиндр зонд: W утас r = 0.1 мм, l = 5 мм, керамик бүрээс"); }
  const pc = cloud(X, NP, 0.035, { add: true, parent: lgG }), pb = new Float32Array(NP * 3), ph = new Float32Array(NP); let pT = 0;
  for (let i = 0; i < NP; i++) { let q = 1; for (let t = 0; t < 30; t++) { q = Math.sqrt(r()); if (r() < Math.max(0, 1 - (2.405 * q) ** 2 / 5.8)) break; } const a = TAU * r(); pb[i * 3] = TX + 0.9 + (TL - 1.1) * r(); pb[i * 3 + 1] = TY + 0.18 * q * Math.cos(a); pb[i * 3 + 2] = 0.18 * q * Math.sin(a); ph[i] = TAU * r();
    const c = X.col(i % 7 ? "#f0abfc" : "#93c5fd"); pc.col[i * 3] = c.r; pc.col[i * 3 + 1] = c.g; pc.col[i * 3 + 2] = c.b; }
  pc.upd(NP);
  function zones() {
    const p = +P.pp, dc = clamp(0.3 * 133 / p * (gasK() === "he" ? 1.6 : 1), 0.2, 6), px = 256 / 40, c = zcx, I = +P.id, col = gasK() === "ar" ? [240, 120, 220] : gasK() === "he" ? [255, 200, 150] : [255, 140, 170]; c.clearRect(0, 0, 32, 256);
    const band = (a, b, al, rgb) => { c.fillStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${al})`; c.fillRect(0, a * px, 32, (b - a) * px); };
    let x = 0; band(x, x + 0.15, 0.1, [200, 200, 255]); x += 0.15; band(x, x + 0.25, 0.6, [255, 220, 255]); x += 0.25; band(x, x + dc, 0.04, col); x += dc; band(x, x + 2 * dc, 0.9, gasK() === "ar" ? [150, 120, 255] : col); x += 2 * dc; band(x, x + 3 * dc, 0.06, col); x += 3 * dc;
    band(x, 39.5, clamp(0.25 + I / 80, 0.25, 0.8), col); band(39.5, 40, 0.8, [255, 200, 220]); ztex.needsUpdate = true;
  }
  function langChart() {
    if (P.cv === "ln") { X.chartCfg({ x: "V_зонд, В", y: "ln(I_e / мА)", type: "scatter", series: [{ n: "ln I_e (ион хассан)", c: "#dc2626" }, { n: "Шулуун (1/T_e)", c: "#0f172a" }], lines: lf ? [{ x: lf.Vf, n: "V_f", c: "#16a34a" }, { x: lf.Vp, n: "V_p", c: "#f59e0b" }] : [], xr: [-40, 20], yr: null, logy: false });
      if (lf) { X.plotSet(0, sv.map((q) => { const ie = q[1] - (lf.ia + lf.ib * q[0]); return ie > 0 ? [q[0], +Math.log(ie * 1e3).toFixed(4)] : null; }).filter(Boolean)); X.plotSet(1, fline(lf.f, lf.Vf - 2, lf.Vp + 2)); } else X.plotSet(0, []); return; }
    X.chartCfg({ x: "V_зонд, В", y: "I, мА", type: "line", series: [{ n: "Зондын гүйдэл I(V)", c: "#7c3aed" }], lines: lf ? [{ x: lf.Vf, n: "V_f", c: "#16a34a" }, { x: lf.Vp, n: "V_p", c: "#f59e0b" }] : [{ y: 0, c: "#94a3b8" }], xr: [-40, 20], yr: null, logy: false });
    X.plotSet(0, sv.map((q) => [q[0], +(q[1] * 1e3).toPrecision(5)]));
  }
  function langFit() {
    if (sv.length < 150) { X.note("Эхлээд зондын хүчдэлийг бүтэн гүйлгэ (−40…+20 В)", true); return; } let Vf = NaN; for (let i = 1; i < sv.length; i++) if (sv[i - 1][1] < 0 && sv[i][1] >= 0) { Vf = sv[i - 1][0] + (sv[i][0] - sv[i - 1][0]) * (-sv[i - 1][1]) / (sv[i][1] - sv[i - 1][1]); break; }
    if (!Number.isFinite(Vf)) { X.note("Хөвөгч потенциал олдсонгүй", true); return; } const io = sv.filter((q) => q[0] < Vf - 12); if (io.length < 10) { X.note("Ионы ханалтын муж хангалтгүй", true); return; }
    const fi = lfit(io.map((q) => [q[0], q[1]])), ie = sv.map((q) => [q[0], q[1] - (fi.a + fi.b * q[0])]); let Vp = Vf, dm = -Infinity;
    for (let i = 1; i < ie.length - 1; i++) { const d = (ie[i + 1][1] - ie[i - 1][1]) / (ie[i + 1][0] - ie[i - 1][0]); if (d > dm && ie[i][0] > Vf) { dm = d; Vp = ie[i][0]; } }
    const rp = ie.filter((q) => q[0] > Vf + 0.5 && q[0] < Vp - 1.5 && q[1] > 0).map((q) => [q[0], Math.log(q[1] * 1e3)]); if (rp.length < 6) { X.note("Түлхэх мужид цэг цөөн — алхмыг багасга", true); return; }
    const f = lfit(rp), Te = 1 / f.b, UTe = Math.hypot(Te * f.sb / f.b * tq(f.n - 2), 0.06 * Te), Ies = Math.exp(f.a + f.b * Vp) / 1e3, ne = Ies / (QE * AP * Math.sqrt(QE * Te / (2 * Math.PI * ME))), Une = ne * Math.hypot(0.5 * UTe / Te, 0.1, 0.1, 2 * 0.3 / Te);
    const Iis = -(fi.a + fi.b * Vf), ni = Iis / (0.61 * QE * AP * Math.sqrt(QE * Te / pl.Mi)), lD = Math.sqrt(EPS0 * Te / (ne * QE)), fpe = 8.98 * Math.sqrt(ne), ND = 4 / 3 * Math.PI * ne * lD ** 3;
    lf = { f, ia: fi.a, ib: fi.b, Vf, Vp, Te, ne }; X.step(6); if (P.cv !== "ln") X.setParam("cv", "ln"); langChart();
    X.result(`<b>Ленгмюрын зонд (${G()[0]}, ${+P.pp} Па, ${+P.id} мА):</b> V_f = ${nf(Vf, 2)} В, V_p ≈ ${nf(Vp, 1)} В (dI/dV max). ln I_e-ийн налалтаас <b>T_e = ${pm(Te, UTe)} эВ</b> (загвар ${nf(pl.Te, 2)}); I_es = ${sci(Ies * 1e3, 3)} мА ⇒ <b>n_e = ${pm(ne / 1e16, Une / 1e16)}·10¹⁶ м⁻³</b> (загвар ${nf(pl.ne / 1e16, 2)}·10¹⁶), Бомын ионы гүйдлээс n_i ≈ ${sci(ni, 2)} м⁻³. <b>λ_D = ${nf(lD * 1e6, 1)} мкм</b>, f_pe = ${sci(fpe, 2)} Гц, N_D = ${sci(ND, 2)} ≫ 1; r_зонд/λ_D = ${nf(1e-4 / lD, 1)} → ${1e-4 / lD > 5 ? "нимгэн бүрхүүл (Бомын загвар хүчинтэй)" : "OML горим (ионы гүйдэл √V-ээр өснө)"}.${P.bim ? " <b>Хоёр температурт тархалт:</b> ln I_e-д хоёр налалт — хурдан электрон T_h ≈ 3T_e байна; нэг шулуунаар тохируулбал T_e хэтрүү гарна." : ""} U(T_e)-д ионы гүйдлийг хасах ба EEDF-ийн B төрлийн ±3 %, U(n_e)-д V_p-ийн тодорхойгүй байдал (±0.3 В), зондын талбай ±5 %, I_es ±5 % орсон.`);
  }
  // ---------- дэлгэц ----------
  const MO = mon(X, 3.2, 1.6, 0.85, { at: [-0.3, 0, -2.8], ry: 0 }), scr = MO.scr; X.tag(scr.mesh, "Хяналтын самбар");
  function drawScr() {
    dirty = false;
    scr.set((c, W, H) => {
      if (ex === "pump") { const st = { vent: "АГААРТАЙ", rough: "ФОРВАКУУМ", hv: "ТУРБО", }[VS.st] || "", pi = pir(VS.P), pn = pen(VS.P);
        txt(c, `${st}${VS.iso ? " · ХАВХЛАГА ХААЛТТАЙ (ROR)" : ""} · t = ${nf(VS.t, 0)} с · турбо ${nf(VS.rpm * 100, 0)} %`, 22, 30, { f: F(22, 800), c: "#93c5fd" });
        txt(c, `Пирани: ${pi > 999 ? "> 10³ (±30 %)" : sci(pi, 2)} Па`, 22, 92, { f: F(30, 800), c: "#38bdf8" }); txt(c, `Пеннинг: ${Number.isFinite(pn) ? sci(pn, 2) + " Па" : "унтраалттай (P > 1 Па)"}`, 22, 146, { f: F(30, 800), c: "#c4b5fd" });
        txt(c, `S_eff = ${nf(Seff(VS.P), 2)} л/с · C = ${nf(cond(VS.P), 1)} л/с · Q_хий = ${sci(Qout(), 2)} · Q_гоож = ${P.lk === "u" ? "?" : sci(leakQ(), 1)} Па·л/с`, 22, 206, { f: F(18, 700), c: "#fde68a" });
        txt(c, `${G()[0]}: Пирани C = ${G()[2]}, Пеннинг S = ${G()[3]} (N₂-оор тохируулсан мэдрэгч)`, 22, 250, { f: F(18, 600), c: "#94a3b8" }); }
      else { const lD = Math.sqrt(EPS0 * pl.Te / (pl.ne * QE)); txt(c, `Тлеющий разряд · ${G()[0]} · ${+P.pp} Па · ${+P.id} мА`, 22, 30, { f: F(22, 800), c: "#f0abfc" });
        txt(c, `U_разряд ≈ ${nf(165 + 1.2 * Math.sqrt(+P.pp) * 35 * (gasK() === "he" ? 0.7 : 1), 0)} В · катодын харанхуй зай ≈ ${nf(clamp(0.3 * 133 / +P.pp, 0.2, 6), 1)} см (p·d ≈ const)`, 22, 82, { f: F(19, 700), c: "#f8fafc" });
        txt(c, swp >= 0 ? `Зонд гүйлгэж байна: ${nf(-40 + swp * 0.25, 1)} В` : `Зонд: катодоос ${+P.zx} см, тэнхлэгээс ${+P.pr} мм${pl.inPC ? " (эерэг багана)" : " — Фарадейн харанхуй зайд!"}`, 22, 132, { f: F(20, 700), c: "#fde68a" });
        txt(c, lf ? `T_e = ${nf(lf.Te, 2)} эВ · n_e = ${sci(lf.ne, 2)} м⁻³ · λ_D = ${nf(Math.sqrt(EPS0 * lf.Te / (lf.ne * QE)) * 1e6, 0)} мкм` : `λ_D (тооцоолол) ~ ${nf(lD * 1e6, 0)} мкм — хэмжиж шалга`, 22, 184, { f: F(20, 700), c: "#86efac" }); }
    });
  }
  function layout() { vacG.visible = ex === "pump"; lgG.visible = ex === "lang"; X.look(ex === "pump" ? [0, 0.9, 0] : [0, 1.1, 0], ex === "pump" ? 10 : 8); }
  function setEx(to) {
    swapEx(X, I, keep, ex === to ? null : ex, to, COLS); ex = to; swp = -1;
    X.act("go", { n: ex === "pump" ? "Шахалт эхлүүлэх" : "Зонд гүйлгэх (−40…+20 В)", on: false }); X.act("iso", { disabled: ex !== "pump" }); X.act("vent", { disabled: ex !== "pump" });
    X.act("fit", { n: ex === "pump" ? "S_eff ба гоожилт тооцох" : "T_e, n_e тооцох" }); layout(); if (ex === "pump") pumpChart(); else { plasmaPar(); zones(); probe.position.set(TX + +P.zx * TL / 40, TY + 0.05 + +P.pr / 100, 0); langChart(); } dirty = true;
  }
  function vent() { Object.assign(VS, { st: "vent", P: 101325, t: 0, tv: 0, iso: false, ror: [] }); hist = []; nR = 0; X.act("go", { on: false }); X.act("iso", { on: false }); if (ex === "pump") pumpChart(); }

  const I = {
    title: "Вакуум ба плазмын физик: насосны систем, вакуум мэдрэгч, тлеющий разряд, Ленгмюрын зонд",
    goal: "Форвакуум + турбомолекуляр насостой системийн <b>шахалтын муруйг</b> (pump-down) хэмжиж <b>эффектив шахах хурд</b> S_eff = S·C/(S + C)-г хоолойн дамжуулалттай холбох, <b>Пирани ба Пеннинг</b> мэдрэгчийн хийнээс хамаарах уншилтыг засах, <b>даралтын өсөлтийн (ROR) аргаар</b> гоожилт ба хий ялгаралтыг ялгах; DC тлеющий разрядын бүсүүдийг ажиглаж <b>Ленгмюрын зондын I–V муруйгаас</b> T_e, n_e, V_p, V_f, Дебаегийн урт ба плазмын давтамжийг тодорхойлох.",
    kit: ["Вакуум камер 10–200 л (зэвэрдэггүй ган), KF/ISO холбох хоолой", "Сэлүүрт насос 16 м³/ц, турбомолекуляр насос 250 л/с", "Пирани (TPR) ба Пеннинг (хүйтэн катод) мэдрэгч, хаалтын хавхлага", "Разрядын хоолой R = 2 см, DC тэжээл 1 кВ/50 мА", "Цилиндр Ленгмюрын зонд (W, r = 0.1 мм, l = 5 мм), гүйдлийн өсгөгч"],
    theory: "<p><b>Шахалт:</b> V·dP/dt = −S_eff·P + Q_хий(t) + Q_гоож; S_eff = S·C/(S + C). Молекулын урсгал: хоолой C ≈ 123·d³/L м³/с (N₂, 20 °C), нүх 11.6·A(см²) л/с, Клаусингийн нийлбэр; вязкийн урсгал C = πd⁴P̄/(128ηL). Хий ялгаралт q ≈ q₁·(1 ц/t)<sup>α</sup> (метал α ≈ 1, эластомер ≈ 0.5). Хязгаарын даралт P_ult = Q/S_eff.</p>" +
      "<p><b>Мэдрэгч:</b> Пирани нь хийн дулаан дамжууллаар хэмжих тул бодит P = C·P_уншилт (Ar ≈ 1.6); ионжуулагч мэдрэгч P_уншилт = S·P (He ≈ 0.18). <b>ROR:</b> хавхлагыг хаахад гоожилт шугаман (dP/dt = Q/V), десорбц ханах маягийн өсөлт өгнө.</p>" +
      "<p><b>Зонд:</b> I(V) = I_e − I_i; V &lt; V_p үед I_e = I_es·exp((V − V_p)/T_e), I_es = e·n_e·A·√(kT_e/2πm_e); ионы ханалт I_is = 0.61·e·n·A·√(kT_e/M) (Бом). V_f = V_p − T_e(½ln(M/2πm_e) + ½). λ_D = √(ε₀kT_e/(n_e e²)), f_pe = 8.98·√n_e Гц. Эерэг баганын радиал профиль n(r) = n₀·J₀(2.405r/R) (Шоттки).</p>",
    safety: "Вакуум камерыг агааржуулахад (vent) азот ашигла; шилэн хэсгийг хамгаалалтын торгүй бүү шах (имплозоор хагарна). Турбо насос эргэлттэй үед агаар оруулж болохгүй, цохилтоос хамгаал. Разрядын тэжээл 1 кВ — хоолойн электродод бүү хүр, газардуулга шалга; Пеннинг мэдрэгч 3 кВ-тэй.",
    steps: ["Камерыг шахаж эхлэн форвакуумын муруйг бичнэ", "Турбо асаж өндөр вакуумд хүрэхийг ажиглана", "Хоолойн d, L-ийн S_eff-д үзүүлэх нөлөөг харьцуулна", "Хавхлагыг хааж ROR-оор гоожилтыг тооцно", "Разрядын даралт, гүйдлээр бүсүүдийг ажиглана", "Зондын I–V муруйг бичнэ", "T_e, n_e, λ_D, f_pe-г тодорхойлно"],
    params: [
      { k: "ex", n: "Туршилт", opts: [["pump", "Вакуум систем ба мэдрэгч"], ["lang", "Разряд ба Ленгмюрын зонд"]], v: "pump" },
      { k: "gas", n: "Хий", opts: Object.entries(GAS).map(([k, v]) => [k, v[0]]), v: "n2" },
      { k: "vol", n: "Камерын эзлэхүүн V", u: "л", min: 10, max: 200, step: 5, v: 50 },
      { k: "pd", n: "Хоолойн диаметр d", u: "мм", min: 16, max: 100, step: 1, v: 63 },
      { k: "pl", n: "Хоолойн урт L", u: "м", min: 0.1, max: 3, step: 0.05, v: 0.5 },
      { k: "lk", n: "Гоожилт", opts: Object.entries(LEAK).map(([k, v]) => [k, v[0] + (v[1] > 0 ? " Па·л/с" : "")]), v: "no" },
      { k: "bake", n: "Халааж хий гаргасан (bakeout)", bool: true, v: false },
      { k: "warp", n: "Хугацааны хурдасгал", u: "×", min: 1, max: 500, step: 1, v: 50 },
      { k: "pp", n: "Разрядын даралт p", u: "Па", min: 10, max: 200, step: 1, v: 50 },
      { k: "id", n: "Разрядын гүйдэл I", u: "мА", min: 2, max: 50, step: 1, v: 10 },
      { k: "zx", n: "Зондын байрлал (тэнхлэгийн дагуу)", u: "см", min: 12, max: 34, step: 1, v: 24 },
      { k: "pr", n: "Зондын радиал зай r", u: "мм", min: 0, max: 18, step: 1, v: 0 },
      { k: "bim", n: "Хурдан электроны бүлэг (2 температур)", bool: true, v: false },
      { k: "cv", n: "График", opts: [["pd", "P(t) / I(V)"], ["ror", "ROR P(t)"], ["ln", "ln I_e(V)"]], v: "pd" },
    ],
    actions: [{ k: "go", n: "Шахалт эхлүүлэх", pri: true, icon: "play" }, { k: "iso", n: "Хавхлага хаах / нээх (ROR)", icon: "stop" }, { k: "vent", n: "Агааржуулах", icon: "reset" }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "fit", n: "Тооцоолох", icon: "check" }, { k: "new", n: "Шинэ seed", icon: "shuffle" }],
    chart: { x: "t, с", y: "P, Па", type: "line", series: [{ n: "P" }] },
    cols: COLS.pump,
    view: { pos: [0, 6, 11], target: [0, 0.9, 0] },
    reset() { seed = newSeed(); r = rng(seed); VS.leakU = 10 ** (-5 + 2 * r()); kN = 1 + 0.08 * r.g(); sv = []; lf = null; vent(); X.result(null); setEx(pickK(P.ex, COLS, "pump")); },
    onParam(k) {
      if (k === "ex") { setEx(pickK(P.ex, COLS, "pump")); return; }
      if (ex === "pump" && k === "cv") pumpChart();
      if (["gas", "pp", "id", "pr", "bim", "zx"].includes(k) && ex === "lang") { plasmaPar(); zones(); probe.position.set(TX + +P.zx * TL / 40, TY + 0.05 + +P.pr / 100, 0); if (k !== "zx") { sv = []; lf = null; } langChart(); }
      if (ex === "lang" && k === "cv") langChart();
      if (["pd", "pl", "vol"].includes(k)) X.step(2);
      dirty = true;
    },
    onAction(k) {
      if (k === "new") { I.reset(); return; }
      if (ex === "pump") {
        if (k === "go") { if (VS.st === "vent") { VS.st = "rough"; VS.tv = 0; X.act("go", { on: true }); X.row(["Форвакуум", +VS.t.toFixed(1), VS.P, +pir(VS.P).toPrecision(3), "—", +Seff(VS.P).toFixed(2), "bypass нээлттэй"]); X.step(0); } else { X.act("go", { on: VS.st !== "vent" }); } }
        else if (k === "iso") { if (VS.st === "vent") { X.note("Эхлээд шахалт эхлүүл", true); return; } VS.iso = !VS.iso; X.act("iso", { on: VS.iso }); if (VS.iso) { VS.ror = []; VS.tIso = VS.t; X.setParam("cv", "ror"); pumpChart(); } X.row([VS.iso ? "Хавхлага хаав" : "Хавхлага нээв", +VS.t.toFixed(1), +VS.P.toPrecision(3), +pir(VS.P).toPrecision(3), Number.isFinite(pen(VS.P)) ? +pen(VS.P).toPrecision(3) : "—", 0, VS.iso ? "ROR эхэлсэн" : ""]); X.step(3); }
        else if (k === "vent") vent();
        else if (k === "rec") X.row([{ vent: "Агаартай", rough: "Форвакуум", hv: "Турбо" }[VS.st], +VS.t.toFixed(1), +VS.P.toPrecision(3), +pir(VS.P).toPrecision(3), Number.isFinite(pen(VS.P)) ? +pen(VS.P).toPrecision(3) : "—", +Seff(VS.P).toFixed(2), VS.iso ? "ROR" : ""]);
        else if (k === "fit") pumpFit();
      } else {
        if (k === "go") { sv = []; lf = null; swp = 0; sT = 0; X.act("go", { on: true }); if (P.cv === "ln") X.setParam("cv", "pd"); langChart(); X.step(5); }
        else if (k === "rec") { if (!sv.length) { X.note("Эхлээд I(V) муруйг бич", true); return; } for (let i = 0; i < sv.length; i += 12) { const q = sv[i], ie = lf ? q[1] - (lf.ia + lf.ib * q[0]) : NaN; X.row([q[0], +(q[1] * 1e3).toPrecision(4), lf ? +(ie * 1e3).toPrecision(4) : "—", lf && ie > 0 ? +Math.log(ie * 1e3).toFixed(3) : "—", q[0] < pl.Vf - 10 ? "ионы ханалт" : q[0] < pl.Vp ? "түлхэх" : "электрон ханалт"]); } }
        else if (k === "fit") langFit();
      }
      dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (ex === "pump") { if (VS.st !== "vent") { const w = +P.warp * dt, n = Math.ceil(w / 2); for (let i = 0; i < n; i++) vacStep(w / n); if (VS.st === "rough" && nR < 400) { rT[nR] = VS.t; rP[nR] = pir(VS.P) * (1 + 0.01 * r.g()); nR++; } sT += dt;
          if (sT >= 0.25) { sT = 0; const pi = +pir(VS.P).toPrecision(4) * (1 + 0.01 * r.g()), pn = pen(VS.P), pq = Number.isFinite(pn) ? +(pn * (1 + 0.03 * r.g())).toPrecision(3) : NaN, q = [+VS.t.toFixed(1), +VS.P.toPrecision(4), +pi.toPrecision(4), pq];
            hist.push(q); if (hist.length > 600) hist.shift();
            if (VS.iso) { const v = Number.isFinite(pq) ? pq : q[2]; VS.ror.push([+(VS.t - VS.tIso).toFixed(1), v]); if (VS.ror.length > 300) VS.ror.shift(); if (P.cv === "ror") X.plot(0, VS.ror[VS.ror.length - 1][0], v); }
            else if (P.cv !== "ror") { X.plot(0, q[0], q[2]); if (Number.isFinite(pq)) X.plot(1, q[0], pq); X.plot(2, q[0], q[1]); } } }
        rotor.rotation.y += dt * 60 * VS.rpm; gasMove(dt); dirty = true; }
      else { if (swp >= 0) { sT += dt; while (sT >= 0.0125 && swp >= 0) { sT -= 0.0125; const V = -40 + swp * 0.25, I0 = Ipr(V), Im = I0 * (1 + 0.005 * r.g()) + 4e-7 * r.g(); sv.push([V, Im]); if (P.cv !== "ln") X.plot(0, V, +(Im * 1e3).toPrecision(5)); swp++; if (V >= 20) { swp = -1; X.act("go", { on: false }); X.step(5); } } dirty = true; }
        pT += dt; for (let i = 0; i < NP; i++) { const k = i * 3, s = Math.sin(pT * 3 + ph[i]), cc = Math.cos(pT * 2.3 + ph[i] * 1.7); pc.pos[k] = pb[k] + 0.03 * s; pc.pos[k + 1] = pb[k + 1] + 0.01 * cc; pc.pos[k + 2] = pb[k + 2] + 0.01 * s * cc; } pc.upd(NP); }
      if (dirty && g8(dt)) drawScr();
    },
    read() {
      if (ex === "pump") { const pn = pen(VS.P); return [["Пирани", sci(pir(VS.P), 2), "Па"], ["Пеннинг", Number.isFinite(pn) ? sci(pn, 2) : "—", "Па"], ["S_eff", nf(Seff(VS.P), 2), "л/с"], ["t", nf(VS.t, 0), "с"]]; }
      return [["Цэг", sv.length], ["T_e", lf ? nf(lf.Te, 2) : "—", "эВ"], ["n_e", lf ? sci(lf.ne, 2) : "—", "м⁻³"], ["V_f", lf ? nf(lf.Vf, 2) : "—", "В"]];
    },
    busy: () => swp >= 0,
    snap: () => ({ seed, ex, vs: { st: VS.st, P: VS.P, t: VS.t, tv: VS.tv, rpm: VS.rpm, iso: VS.iso, tIso: VS.tIso } }),
    load(s) {
      if (!s || typeof s !== "object") return; const ns = (+s.seed >>> 0) || seed; if (ns !== seed) { seed = ns; r = rng(seed); VS.leakU = 10 ** (-5 + 2 * r()); kN = 1 + 0.08 * r.g(); if (ex === "lang") plasmaPar(); }
      const v = s.vs; if (v && typeof v === "object" && ["vent", "rough", "hv"].includes(v.st)) { VS.st = v.st; VS.P = num(v.P, 1e-8, 101325, 101325); VS.t = num(v.t, 0, 1e6, 0); VS.tv = num(v.tv, 0, 1e6, 0); VS.rpm = num(v.rpm, 0, 1, 0); VS.iso = v.iso === true; VS.tIso = num(v.tIso, 0, VS.t, 0); }
      const e2 = pickK(s.ex, COLS, ex); if (e2 !== ex) setEx(e2); dirty = true;
    },
    dispose() {},
  };
  return I;
};

/* ======================= instr — осциллограф (зурвас, өсөлтийн хугацаа, датчик, Лиссажу), DMM (ачаалал, true RMS), HgAr калибровк, GUM/Монте-Карло ======================= */
M.instr = (X) => {
  const P = X.p, MCN = isLow() ? 30000 : 100000;
  const COLS = { scope: ["Сигнал", "Тохиргоо", "Хэмжсэн", "Тооцсон", "Тайлбар"], dmm: ["Горим", "Тохиргоо", "Уншилт", "Онолын", "Алдаа, %", "Тайлбар"],
    hg: ["Шугам", "λ_лавлах, нм", "Пиксел", "u(пиксел)", "λ_тохируулга, нм", "Үлдэгдэл, пм"], gum: ["Бүрэлдэхүүн", "Төрөл", "Тархалт", "u(xᵢ)", "|cᵢ|", "uᵢ(t), мК", "νᵢ"] };
  const keep = {}, g8 = gate(8);
  let seed = 1, r = rng(1), ex = "scope", dirty = true, hid = {};
  const truth = () => { hid = { bw: 1 + 0.05 * r.g(), pc0: clamp(0.5 * r.g(), -0.8, 0.8), C: 100e-9 * (1 + 0.05 * r.g()), Vth: 10 + 0.002 * r.g(), l0: 345 + 0.5 * r.g(), d1: 0.2052 * (1 + 0.002 * r.g()), d2: -4.5e-6 * (1 + 0.05 * r.g()), unk: Math.floor(r() * 5), tOff: 0.05 * r.g() }; };
  // ---------- 3D: хэмжилтийн ширээ ----------
  const scope = X.rbox(2.6, 1.5, 1.2, 0.06, "#1f2937", { r: 0.5 }); X.add(scope, 0, 0, -1.4); X.tag(scope, "Дижитал осциллограф (2.5 ГС/с, 8 бит), зурвас 20/100/200 МГц");
  const ss = X.screen(1.55, 0.97, { px: 640, bg: "#020617" }); ss.mesh.position.set(-0.4, 0.78, -0.79); X.g.add(ss.mesh); X.tag(ss.mesh, "Осциллографын дэлгэц (10 × 8 хуваалт)");
  const kn = imesh(X, new T.CylinderGeometry(0.07, 0.07, 0.06, 16), own(X, "#94a3b8", { m: 0.6 }), 8); for (let i = 0; i < 8; i++) { _q.setFromAxisAngle(_a.set(1, 0, 0), Math.PI / 2); _m4.compose(_v.set(0.65 + (i % 2) * 0.3, 0.35 + Math.floor(i / 2) * 0.28, -0.78), _q, _s.set(1, 1, 1)); kn.setMatrixAt(i, _m4); } kn.instanceMatrix.needsUpdate = true;
  const gen = X.rbox(1.6, 0.55, 1.0, 0.05, "#334155", { r: 0.5 }); X.add(gen, -2.7, 0, -1.0); X.tag(gen, "Функц генератор / импульсын генератор (t_r 0.5–20 нс)");
  const dut = X.box(0.9, 0.06, 0.6, "#166534", { r: 0.6 }); X.add(dut, -1.0, 0, 0.6); X.tag(dut, "Туршилтын самбар: RC шүүлтүүр R = 1 кОм, C ≈ 100 нФ; Тевениний эх үүсвэр");
  for (const [a, b, c] of [[[-2.2, 0.3, -0.5], [-1.6, 0.15, 0.4], [-1.2, 0.08, 0.6]], [[-0.8, 0.08, 0.6], [-0.3, 0.3, 0.2], [-0.2, 0.4, -0.8]], [[-0.6, 0.08, 0.7], [1.0, 0.2, 0.6], [2.3, 0.3, -0.3]]]) X.add(X.tube([a, b, c], 0.025, "#0f172a"));
  const dmm = X.rbox(1.0, 0.45, 1.0, 0.05, "#e5e7eb", { r: 0.5 }); X.add(dmm, 2.4, 0, -0.8); X.tag(dmm, "6½ оронтой мультиметр (R_in 10 МОм / 10 ГОм, true RMS)");
  const ds = X.screen(0.78, 0.2, { px: 360, bg: "#0b1a0b", fg: "#7dffb2" }); ds.mesh.position.set(2.4, 0.3, -0.29); X.g.add(ds.mesh);
  const bath = X.cyl(0.55, 0.55, 0.9, "#cbd5e1", { m: 0.6, r: 0.3 }); X.add(bath, 4.5, 0, -0.9); X.tag(bath, "Хутгууртай тосон банн (тогтвортой байдал ±10 мК)");
  const pt = X.cyl(0.03, 0.03, 1.1, "#e5e7eb", { m: 0.9 }); X.add(pt, 4.5, 0.5, -0.9); X.tag(pt, "Pt100 мэдрэгч (IEC 60751, 4 утастай), 1 мА гүйдэл");
  const lampH = X.cyl(0.25, 0.25, 0.7, own(X, "#1e293b", { m: 0.5 })); X.add(lampH, -4.7, 0, -0.1); const lampG = X.sphere(0.1, own(X, "#c4b5fd", { e: "#a78bfa", ei: 2 })); X.add(lampG, -4.7, 0.78, -0.1); X.tag(lampH, "HgAr калибровкын чийдэн");
  const spc = X.box(0.9, 0.35, 0.6, "#0f172a", { r: 0.4 }); X.add(spc, -3.8, 0, 0.9); X.tag(spc, "CCD спектрометр (2048 пиксел, Черни–Тернер)"); X.add(X.tube([[-4.6, 0.5, -0.1], [-4.4, 0.2, 0.5], [-3.9, 0.2, 0.9]], 0.02, "#f59e0b"));
  const MO = mon(X, 3.0, 1.5, 0.85, { at: [-4.1, 0, -2.7], ry: 0.35 }), pcs = MO.scr; X.tag(pcs.mesh, "Компьютер: спектр, тодорхойгүй байдлын төсөв");
  // ---------- осциллограф ----------
  const BWS = { 20: 20e6, 100: 100e6, 200: 200e6 }, wv = new Float32Array(500), wx = new Float32Array(500); let sc = { tdiv: 1e-9, tm: NaN, ts: 0, a: NaN, b: NaN }, eP = [], cP = [], lP = [];
  const sigK = () => pickK(P.sig, { edge: 1, cal: 1, lis: 1 }, "edge"), nice = (v) => { const e = 10 ** Math.floor(Math.log10(v)), m = v / e; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * e; };
  const tSys = () => { const bw = BWS[pickK(String(P.bw), BWS, "100")] * hid.bw, tp = P.prb === "x1" ? 0.35 / 6e6 : 0.35 / 500e6, tsrc = +P.tsrc * 1e-9; return { tsc: 0.35 / bw, tp, tsrc, t: Math.sqrt(tsrc * tsrc + (0.35 / bw) ** 2 + tp * tp) }; };
  function acquire() {
    const k = sigK(), av = Math.max(1, +P.avg | 0), nz = 0.012 / Math.sqrt(av), q = (v) => Math.round(v / 0.00625) * 0.00625;
    if (k === "edge") { const s = tSys(), sg = s.t / 2.563, td = nice(s.t * 0.9); sc.tdiv = td; for (let i = 0; i < 500; i++) { const t = (i / 500 * 10 - 3) * td; wv[i] = q(0.5 * (1 + erf(t / (1.4142 * sg))) + nz * r.g()); }
      let t10 = NaN, t90 = NaN; for (let i = 1; i < 500; i++) { const tt = (j) => (j / 500 * 10 - 3) * td; if (Number.isNaN(t10) && wv[i - 1] < 0.1 && wv[i] >= 0.1) t10 = tt(i - 1) + (0.1 - wv[i - 1]) / (wv[i] - wv[i - 1]) * td / 50; if (Number.isNaN(t90) && wv[i - 1] < 0.9 && wv[i] >= 0.9) t90 = tt(i - 1) + (0.9 - wv[i - 1]) / (wv[i] - wv[i - 1]) * td / 50; }
      sc.tm = t90 - t10; sc.ts = s.t; }
    else if (k === "cal") { const kk = (+P.pc - hid.pc0) * 0.35; for (let i = 0; i < 500; i++) { const t = i / 500 * 2e-3, ph = (t % 1e-3) / 1e-3, hi = ph < 0.5, tt = (t % 5e-4); wv[i] = q((hi ? 0.5 : -0.5) + (hi ? 1 : -1) * kk * Math.exp(-tt / 1e-4) + nz * r.g()); }
      const v0 = (wv[0] + wv[1] + wv[2]) / 3; let fl = 0; for (let i = 100; i < 125; i++) fl += wv[i] / 25; sc.a = (v0 - fl) * 100; }
    else { const f = +P.fl, w = TAU * f, wrc = w * 1e3 * hid.C, G = 1 / Math.sqrt(1 + wrc * wrc), ph = -Math.atan(wrc); let A = 0, nA = 0, B = 0;
      for (let i = 0; i < 500; i++) { const t = i / 500 * TAU; wx[i] = q(Math.sin(t) + nz * r.g()); wv[i] = q(G * Math.sin(t + ph) + nz * r.g()); if (Math.abs(wx[i]) < 0.03) { A += Math.abs(wv[i]); nA++; } } for (let i = 2; i < 498; i++) B = Math.max(B, Math.abs(wv[i - 2] + wv[i - 1] + wv[i] + wv[i + 1] + wv[i + 2]) / 5); sc.a = nA ? A / nA : NaN; sc.b = B; }
    dirty = true;
  }
  function scopeChart() {
    const k = sigK(), C = k === "edge" ? { x: "t_эх² , нс²", y: "t_хэмжсэн² , нс²", d: eP } : k === "cal" ? { x: "Тохируулгын эрэг (pc)", y: "Хэт/дутуу хүрэлт, %", d: cP } : { x: "f, Гц", y: "tg φ", d: lP };
    X.chartCfg({ x: C.x, y: C.y, type: "scatter", series: [{ n: "Хэмжсэн", c: "#dc2626" }, { n: "Шулуун", c: "#0f172a" }], lines: [], xr: null, yr: null, logy: false }); X.plotSet(0, C.d.map((q) => [q[0], q[1]]));
  }
  function scopeFit() {
    const k = sigK(), d = k === "edge" ? eP.filter((q) => q[2] === `${P.bw}|${P.prb}`) : k === "cal" ? cP : lP.filter((q) => q[1] < 1.8); if (d.length < 3) { X.note("3-аас доошгүй цэг бүртгэ (тохиргоог өөрчилж)", true); return; }
    const f = lfit(d.map((q) => [q[0], q[1]])); if (!f) return; const xs = d.map((q) => q[0]), x0 = Math.min(0, ...xs), x1 = Math.max(...xs); X.plotSet(1, fline(f, x0, x1)); X.step(2);
    if (k === "edge") { const ti = Math.sqrt(Math.max(f.a, 1e-6)), U = f.sa / (2 * ti) * tq(f.n - 2), tp = P.prb === "x1" ? 0.35 / 6e6 * 1e9 : 0.7, tsc = Math.sqrt(Math.max(f.a - tp * tp, 1e-6)), bw = 0.35 / tsc * 1e3;
      X.result(`<b>t_хэмжсэн² = t_эх² + (t_осц² + t_датчик²):</b> огтлол ${nf(f.a, 3)} нс² ⇒ системийн өөрийн t_r = ${pm(ti, U)} нс; датчик (${P.prb === "x1" ? "1× ≈ 58 нс" : "10× ≈ 0.7 нс"}) хассан осциллографын t_r ≈ ${nf(tsc, 2)} нс ⇒ <b>BW ≈ 0.35/t_r = ${nf(bw, 0)} МГц</b> (нэрлэсэн ${P.bw} МГц). Налалт ${nf(f.b, 3)} (≈ 1 байх ёстой). Дүрэм: t_эх ≥ 3…5·t_систем үед алдаа &lt; 5 %; IEEE 181-ийн 10–90 % тодорхойлолт.`); }
    else if (k === "cal") { const z = -f.a / f.b, U = Math.abs(z) * Math.hypot(f.sa / f.a, f.sb / f.b) * tq(f.n - 2); X.result(`<b>Датчикийн тохируулга:</b> хэт хүрэлт = 0 болох эргийн байрлал <b>pc = ${pm(z, U)}</b> (нуугдмал үнэн ${nf(hid.pc0, 3)}). Тохируулаагүй 10× датчик нь өндөр давтамжид өсгөлтийг (C_comp/C_in харьцаагаар) гажуудуулж, өсөлтийн хугацаа ба далайцын хэмжилтийг алдагдуулна.`); }
    else { const RC = f.b / TAU, C = RC / 1e3, U = C * Math.hypot(f.sb / f.b, 0.001) * tq(f.n - 2); X.result(`<b>Лиссажугаар фазын хэмжилт</b> (φ &lt; 60° цэгүүд — их фазад a/b мэдрэмжгүй): sin φ = a/b, tg φ = ωRC ⇒ налалт 2πRC = ${sci(f.b, 3)} с ⇒ <b>C = ${pm(C * 1e9, U * 1e9)} нФ</b> (R = 1.000 кОм ±0.1 %). f_c = 1/(2πRC) = ${nf(1 / (TAU * RC), 0)} Гц.`); }
  }
  // ---------- мультиметр ----------
  const RIN = { m1: [1e6, "1 МОм (осц. 1×)"], m10: [10e6, "10 МОм (DMM стандарт)"], g10: [10e9, "10 ГОм (өндөр эсэргүүцэл)"] }, WF = { sin: ["Синус", 0.70711, 0.63662, 1.414], sq: ["Тэгш өнцөгт", 1, 1, 1], tri: ["Гурвалжин", 0.57735, 0.5, 1.732], pul: ["Импульс (D = 10 %, AC)", 0.3, 0.18, 3.0], pul5: ["Импульс (D = 4 %, AC)", 0.196, 0.0768, 4.9] };
  let dRead = NaN, dLast = [];
  const dmK = () => P.dm === "rms" ? "rms" : "load";
  function dmmRead() {
    if (dmK() === "load") { const Rt = 10 ** +P.lR, Ri = RIN[pickK(P.rin, RIN, "m10")][0], v = hid.Vth * Ri / (Ri + Rt); dRead = v * (1 + 1.5e-5 * r.g()) + 2e-6 * r.g(); return { th: hid.Vth, v: dRead, Rt, Ri }; }
    const w = WF[pickK(P.wf, WF, "sin")], f = 10 ** +P.lf, avg = 1.1107 * w[2] / Math.sqrt(1 + (f / 2e4) ** 2), cfE = w[3] > 3 ? 1 - 0.004 * (w[3] - 3) ** 2 : 1, tr = w[1] / Math.sqrt(1 + (f / 3e5) ** 2) * cfE; dRead = P.mt === "avg" ? avg * (1 + 2e-4 * r.g()) : tr * (1 + 2e-4 * r.g()); return { th: w[1], v: dRead, avg, tr };
  }
  function dmmFit() {
    if (dmK() === "load") { const Rt = 10 ** +P.lR, a = dLast.filter((q) => q.Rt === Rt), d1 = a[a.length - 1], d2 = [...a].reverse().find((q) => q.Ri !== d1?.Ri); if (!d1 || !d2) { X.note("Нэг R_th-д хоёр өөр оролтын эсэргүүцэлтэйгээр хэмж", true); return; }
      const sol = (v1, v2) => { const R = (v2 - v1) / (v1 / d1.Ri - v2 / d2.Ri); return [R, v1 * (1 + R / d1.Ri)]; }, [R, V] = sol(d1.v, d2.v), e = 3.5e-5, [Ra] = sol(d1.v * (1 + e), d2.v), [Rb] = sol(d1.v, d2.v * (1 + e)), UR = 2 * Math.hypot(Ra - R, Rb - R) / Math.sqrt(3);
      X.step(4); X.result(`<b>Ачааллын эффект:</b> V = V_th·R_in/(R_in + R_th). Хоёр уншилтаас (${RIN[pickK(P.rin, RIN, "m10")][1].split(" (")[0]} ба өөр R_in) <b>R_th = ${pm(R / 1e3, UR / 1e3)} кОм</b> (тохируулсан ${sci(Rt / 1e3, 3)} кОм), V_th = ${nf(V, 5)} В. 10 МОм оролттой үед системийн алдаа −R_th/(R_in + R_th) = ${nf(-Rt / (1e7 + Rt) * 100, 3)} % — өндөр эсэргүүцэлтэй эх үүсвэрт 10 ГОм горим эсвэл засвар хэрэгтэй.`); }
    else { const s = Object.keys(WF).map((k) => { const w = WF[k], e = (1.1107 * w[2] / w[1] - 1) * 100; return `${w[0]}: CF = ${w[3]}, дундаж-хариутай ${e >= 0 ? "+" : ""}${nf(e, 1)} %`; }); X.step(4); X.result(`<b>True RMS ба дундаж хариутай (синусаар тохируулсан, 1.1107·|v|̄) хэмжүүр:</b> ${s.join("; ")}. True RMS нь CF ≤ 3 хүртэл нарийвчлалтай, түүнээс дээш оргил хязгаарлагдаж алдаа өснө; давтамжийн хязгаар (≈ 20 кГц дундаж, 300 кГц TRMS)-ыг шалга. IEC 61010-1: хэмжилтийн ангилал CAT-г анхаар.`); }
  }
  // ---------- HgAr спектрометрийн калибровк ----------
  const HGL = [["Hg", 404.656, 1800], ["Hg", 407.783, 150], ["Hg", 435.833, 4000], ["Hg", 546.074, 5000], ["Hg", 576.960, 1100], ["Hg", 579.066, 1200], ["Ar", 696.543, 500], ["Ar", 706.722, 200], ["Ar", 738.398, 300], ["Ar", 763.511, 900]];
  const UNKL = [["Na D₂", 588.995], ["He", 587.562], ["Hα", 656.279], ["Ne", 640.225], ["Kr", 557.029]], NPX = 2048, sp = new Float64Array(NPX); let hgP = [], hgF = null;
  const lam = (px) => hid.l0 + hid.d1 * px + hid.d2 * px * px, pxOf = (l) => { let p = (l - hid.l0) / hid.d1; for (let i = 0; i < 4; i++) p -= (lam(p) - l) / (hid.d1 + 2 * hid.d2 * p); return p; };
  function spAcq() {
    const fwn = 0.4 + 0.02 * +P.slit, it = +P.it, ls = HGL.map((q) => [q[1], q[2]]).concat(P.unk ? [[UNKL[hid.unk][1], 2500]] : []);
    for (let i = 0; i < NPX; i++) { const l = lam(i); let s = 100; for (const [L0, A] of ls) { const z = (l - L0) / (fwn / 2.3548); if (Math.abs(z) < 6) s += A * it * Math.exp(-0.5 * z * z) * (+P.slit / 50); } sp[i] = Math.min(65535, Math.max(0, r.poi(s) + 10 * r.g())); }
    const pk = [], mx = 65000; for (let i = 2; i < NPX - 2; i++) { if (sp[i] > 800 && sp[i] >= sp[i - 1] && sp[i] > sp[i + 1] && sp[i] >= sp[i - 2] && sp[i] > sp[i + 2]) { const a = Math.log(Math.max(sp[i - 1] - 100, 1)), b = Math.log(sp[i] - 100), c = Math.log(Math.max(sp[i + 1] - 100, 1)), d = 0.5 * (a - c) / (a - 2 * b + c);
      const sat = sp[i] >= mx, sg = fwn / 2.3548 / hid.d1; pk.push({ px: i + clamp(d, -1, 1), u: Math.hypot(sg / Math.sqrt(Math.max(sp[i] * sg, 1)), 0.02) * (sat ? 15 : 1), sat }); } }
    dirty = true; return pk;
  }
  function hgChart() {
    if (P.cv === "res") { X.chartCfg({ x: "λ, нм", y: "Үлдэгдэл, пм", type: "scatter", series: [{ n: "Үлдэгдэл", c: "#dc2626" }], lines: [{ y: 0, c: "#94a3b8" }], xr: null, yr: null, logy: false }); X.plotSet(0, hgF ? hgP.filter((q) => q.ref).map((q) => [q.ref, +((q.ref - polyL(q.px)) * 1e3).toFixed(2)]) : []); return; }
    const a = []; for (let i = 0; i < NPX; i += 4) a.push([i + 2, Math.max(sp[i], sp[i + 1], sp[i + 2], sp[i + 3])]);
    X.chartCfg({ x: "Пиксел", y: "Тоолол (16 бит)", type: "line", series: [{ n: `HgAr · ${+P.slit} мкм · ${+P.it} мс`, c: "#7c3aed" }], lines: [{ y: 65535, n: "ханалт", c: "#dc2626" }], xr: [0, NPX], yr: null, logy: false }); X.plotSet(0, a);
  }
  const polyL = (px) => { if (!hgF) return NaN; const x = px / 1000; let s = 0, t = 1; for (const c of hgF.c) { s += c * t; t *= x; } return s; };
  function hgFit() {
    const ref = hgP.filter((q) => q.ref), dg = clamp(+P.deg | 0, 1, 3); if (ref.length < dg + 2) { X.note(`${dg + 2}-оос доошгүй таних шугам хэрэгтэй («Оргил таних»)`, true); return; }
    const f = lsq(ref.map((q) => Array.from({ length: dg + 1 }, (_, j) => (q.px / 1000) ** j)), ref.map((q) => q.ref)); if (!f) return; hgF = f; let rs = 0; for (const q of ref) rs += (q.ref - polyL(q.px)) ** 2; const rms = Math.sqrt(rs / ref.length) * 1e3;
    const ufit = (px) => { const g = Array.from({ length: dg + 1 }, (_, j) => (px / 1000) ** j); let v = 0; for (let i = 0; i <= dg; i++) for (let j = 0; j <= dg; j++) v += g[i] * g[j] * f.inv[i][j] * f.s2; return Math.sqrt(Math.max(v, 0)); };
    let txtU = ""; const un = hgP.filter((q) => !q.ref && !q.sat); if (un.length) { const q = un[0], l = polyL(q.px), dl = (polyL(q.px + 0.5) - polyL(q.px - 0.5)), U = 2 * Math.hypot(ufit(q.px), dl * q.u, 0.003), best = UNKL.map(([n, L]) => [n, L, Math.abs(L - l) / U]).sort((a, b) => a[2] - b[2])[0];
      txtU = ` <b>Үл мэдэгдэх шугам:</b> λ = ${pm(l, U)} нм ⇒ ${best[0]} (${best[1]} нм, |Δ|/U = ${nf(best[2], 2)}).`; }
    X.clearRows(); for (const q of hgP) if (q.ref) X.row([q.el, q.ref, +q.px.toFixed(3), +q.u.toFixed(3), +polyL(q.px).toFixed(4), +((q.ref - polyL(q.px)) * 1e3).toFixed(1)]);
    X.step(6); if (P.cv !== "res") X.setParam("cv", "res"); hgChart();
    X.result(`<b>${dg}-р зэргийн калибровк λ(p) (${f.n} шугам, ν = ${f.n - f.p}):</b> үлдэгдлийн RMS = ${nf(rms, 1)} пм, дисперс ≈ ${nf(f.c[1] / 1000, 4)} нм/пиксел.${dg === 1 ? " Шугаман загварт системтэй (параболын) үлдэгдэл үлдэнэ — 2-р зэрэг ашигла." : dg === 3 ? " 3-р зэрэгт ν багасаж, шугамаас гадуур экстраполяц тогтворгүй болно." : ""}${hgP.some((q) => q.sat) ? " <b>Ханасан оргил илэрсэн</b> — интеграцын хугацааг багасга." : ""}${txtU}`);
  }
  // ---------- GUM: Pt100-ийн тодорхойгүй байдлын төсөв ----------
  const R0 = 100, CA = 3.9083e-3, CB = -5.775e-7, Rt = (t) => R0 * (1 + CA * t + CB * t * t), tOfR = (R) => (-CA + Math.sqrt(CA * CA - 4 * CB * (1 - R / R0))) / (2 * CB);
  const CAL = { cert: "Тохируулгын гэрчилгээ U = 0.03 K (k = 2)", A: "IEC 60751 А анги ±(0.15 + 0.002|t|)", B: "IEC 60751 B анги ±(0.30 + 0.005|t|)" }; let rd = [], bud = null, mc = null;
  function readPt() { const t = +P.tb + hid.tOff + 0.005 * r.g(), R = Rt(t) + 0.0016 + 0.0012 * r.g(); rd.push(+R.toFixed(4)); if (rd.length > 60) rd.shift(); if (mc) { mc = null; gumChart(); } else X.plot(0, rd.length, +R.toFixed(4)); return R; }
  function gumCalc() {
    const n = rd.length; if (n < 3) { X.note("3-аас доошгүй уншилт ав («10 уншилт»)", true); return null; } const m = mean(rd) - 0.0016, s = sdv(rd), t = tOfR(m), c = 1 / (R0 * (CA + 2 * CB * t)), k = pickK(P.cal, CAL, "cert");
    const tol = k === "A" ? 0.15 + 0.002 * Math.abs(t) : k === "B" ? 0.3 + 0.005 * Math.abs(t) : 0, aR = 5e-5 * m + 2e-3;
    const C = [["Давтагдах чанар s/√n", "A", "Стьюдент", s / Math.sqrt(n), c, n - 1, "t"], [k === "cert" ? "Pt100 тохируулга" : "Pt100 хүлцэл (IEC 60751)", "B", k === "cert" ? "Хэвийн" : "Тэгш өнцөгт", k === "cert" ? 0.015 : tol / Math.sqrt(3), 1, k === "cert" ? 50 : Infinity, k === "cert" ? "n" : "u"],
      ["DMM нарийвчлал ±(0.005 % + 2 мОм)", "B", "Тэгш өнцөгт", aR / Math.sqrt(3), c, Infinity, "u"], ["DMM ялгах чадвар 1 мОм", "B", "Тэгш өнцөгт", 0.5e-3 / Math.sqrt(3), c, Infinity, "u"],
      ["Өөрөө халалт (засварын үлдэгдэл ±2 мК)", "B", "Тэгш өнцөгт", 0.002 / Math.sqrt(3), 1, Infinity, "u"], ["Банны жигд бус байдал ±10 мК", "B", "Тэгш өнцөгт", 0.01 / Math.sqrt(3), 1, Infinity, "u"], ["Дүрэх гүн ±5 мК", "B", "Гурвалжин", 0.005 / Math.sqrt(6), 1, Infinity, "tr"]];
    let uc2 = 0, wd = 0; for (const q of C) { const ui = q[3] * q[4]; uc2 += ui * ui; if (Number.isFinite(q[5])) wd += ui ** 4 / q[5]; } const uc = Math.sqrt(uc2), nu = wd > 0 ? uc ** 4 / wd : Infinity, kf = tq(nu);
    return { t, uc, nu, k: kf, U: kf * uc, C, n, s, c, ex: (s / Math.sqrt(n)) * c };
  }
  function monteCarlo(b) {
    const rr = rng(seed ^ 0x5bd1), M = MCN, v = new Float64Array(M), A = b.C[0][3] * b.C[0][4], nu = Math.max(1, b.n - 1);
    for (let i = 0; i < M; i++) { let x = b.t, tv = 0; for (let it = 0; it < 50; it++) { const u = 2 * rr() - 1, w = u * u + (2 * rr() - 1) ** 2; if (w > 0 && w <= 1) { tv = u * Math.sqrt(nu * (Math.pow(w, -2 / nu) - 1) / w); break; } } x += A * tv;
      for (let j = 1; j < b.C.length; j++) { const q = b.C[j], u = q[3] * q[4]; x += q[6] === "n" ? u * rr.g() : q[6] === "tr" ? u * Math.sqrt(6) * (rr() - rr()) : u * Math.sqrt(3) * (2 * rr() - 1); } v[i] = x; }
    v.sort(); const lo = v[Math.floor(0.025 * M)], hi = v[Math.floor(0.975 * M)], NB = 60, h = new Float64Array(NB), a0 = v[Math.floor(0.001 * M)], a1 = v[Math.floor(0.999 * M)], bw = (a1 - a0) / NB;
    for (let i = 0; i < M; i++) { const k = Math.floor((v[i] - a0) / bw); if (k >= 0 && k < NB) h[k]++; } return { lo, hi, h, a0, bw, M };
  }
  function gumChart() {
    if (!mc || !bud) { X.chartCfg({ x: "Уншилтын №", y: "R, Ом", type: "scatter", series: [{ n: "Pt100-ийн эсэргүүцэл", c: "#2563eb" }], lines: [], xr: null, yr: null, logy: false }); X.plotSet(0, rd.map((v, i) => [i + 1, v])); return; }
    X.chartCfg({ x: "t, °C", y: "Магадлалын нягт", type: "line", series: [{ n: `Монте-Карло (M = ${mc.M})`, c: "#7c3aed" }, { n: "GUM: хэвийн N(t, u_c)", c: "#16a34a" }], lines: [{ x: mc.lo, n: "2.5 %", c: "#dc2626" }, { x: mc.hi, n: "97.5 %", c: "#dc2626" }], xr: null, yr: null, logy: false });
    X.plotSet(0, Array.from(mc.h, (c, i) => [+(mc.a0 + (i + 0.5) * mc.bw).toFixed(5), +(c / (mc.M * mc.bw)).toFixed(3)])); X.plotSet(1, Array.from({ length: 61 }, (_, i) => { const x = mc.a0 + i / 60 * mc.bw * 60; return [+x.toFixed(5), +(Math.exp(-0.5 * ((x - bud.t) / bud.uc) ** 2) / (bud.uc * 2.5066)).toFixed(3)]; }));
  }
  // ---------- дэлгэц, хувилбар ----------
  function drawScr() {
    dirty = false;
    ss.set((c, W, H) => { const k = sigK(), gx = (v) => 20 + v * (W - 40) / 10, gy = (v) => 20 + v * (H - 60) / 8; c.strokeStyle = "rgba(148,163,184,.25)"; c.lineWidth = 1; c.beginPath(); for (let i = 0; i <= 10; i++) { c.moveTo(gx(i), gy(0)); c.lineTo(gx(i), gy(8)); } for (let j = 0; j <= 8; j++) { c.moveTo(gx(0), gy(j)); c.lineTo(gx(10), gy(j)); } c.stroke();
      c.strokeStyle = "#facc15"; c.lineWidth = 2.2; c.beginPath();
      if (k === "lis") for (let i = 0; i < 500; i++) { const x = gx(5 + wx[i] * 4), y = gy(4 - wv[i] * 4); i ? c.lineTo(x, y) : c.moveTo(x, y); }
      else for (let i = 0; i < 500; i++) { const x = gx(i / 50), y = gy(k === "edge" ? 6 - wv[i] * 4 : 4 - wv[i] * 4); i ? c.lineTo(x, y) : c.moveTo(x, y); }
      c.stroke(); const lab = k === "edge" ? `${sci(sc.tdiv * 1e9, 2)} нс/хув · BW ${P.bw} МГц · ${P.prb === "x1" ? "1×" : "10×"} · avg ${+P.avg} · t_r(10–90) = ${nf(sc.tm * 1e9, 3)} нс` : k === "cal" ? `0.2 мс/хув · 1 кГц калибратор · хэт хүрэлт ${nf(sc.a, 1)} %` : `X–Y · f = ${+P.fl} Гц · a = ${nf(sc.a, 3)}, b = ${nf(sc.b, 3)} → φ = ${nf(Math.asin(clamp(sc.a / sc.b, -1, 1)) / DEG, 2)}°`;
      txt(c, lab, 20, H - 20, { f: F(17, 700), c: "#e2e8f0" }); });
    ds.set([`${nf(dRead, 5)}${dmK() === "load" ? " V DC" : P.mt === "avg" ? " V AC~" : " V TRMS"}`]);
    pcs.set((c, W, H) => {
      if (ex === "hg") { let ym = 1000; for (let i = 0; i < NPX; i++) ym = Math.max(ym, sp[i]); txt(c, `CCD спектр · ${+P.slit} мкм · ${+P.it} мс · ${hgP.length} оргил`, 20, 24, { f: F(19, 800), c: "#93c5fd" });
        const o = cplot(c, 40, 46, W - 60, H - 80, { xr: [0, NPX], yr: [0, Math.max(ym * 1.08, 1000)], bg: "#020617", xl: "пиксел", yl: "тоолол" }); c.save(); c.beginPath(); c.rect(40, 46, W - 60, H - 80); c.clip(); c.strokeStyle = "#a78bfa"; c.lineWidth = 1.4; c.beginPath();
        for (let i = 0; i < NPX; i += 2) { const x = o.sx(i), y = o.sy(sp[i]); i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); for (const q of hgP) { c.fillStyle = q.sat ? "#dc2626" : q.ref ? "#22c55e" : "#facc15"; c.fillRect(o.sx(q.px) - 2, 50, 4, 14); } c.restore(); }
      else if (ex === "gum") { txt(c, `Pt100 · банн ${+P.tb} °C · ${rd.length} уншилт`, 20, 28, { f: F(20, 800), c: "#93c5fd" });
        if (bud) { txt(c, `t = ${nf(bud.t, 4)} °C   u_c = ${nf(bud.uc * 1e3, 1)} мК   ν_eff = ${bud.nu > 1000 ? "> 1000" : nf(bud.nu, 0)}   k = ${nf(bud.k, 2)}`, 20, 80, { f: F(21, 800), c: "#f8fafc" }); txt(c, `U(95 %) = ${nf(bud.U * 1e3, 1)} мК`, 20, 130, { f: F(30, 800), c: "#fde68a" });
          if (mc) txt(c, `МК: [${nf(mc.lo, 4)}; ${nf(mc.hi, 4)}] °C · GUM: [${nf(bud.t - bud.U, 4)}; ${nf(bud.t + bud.U, 4)}] °C`, 20, 182, { f: F(19, 700), c: "#c4b5fd" }); }
        else txt(c, "«10 уншилт» → «Төсөв гаргах»", 20, 90, { f: F(22, 700), c: "#cbd5e1" }); }
      else txt(c, ex === "scope" ? "Осциллографын дэлгэцийг хар" : "Мультиметрийн уншилтыг хар", 20, 40, { f: F(22, 700), c: "#64748b" });
    });
  }
  function layout() { lampG.material.emissiveIntensity = ex === "hg" ? 2 : 0.2; X.look(ex === "scope" ? [-0.4, 0.8, -0.8] : ex === "dmm" ? [1.4, 0.4, -0.2] : ex === "hg" ? [-4.0, 0.8, -0.6] : [3.2, 0.7, -1.0], ex === "scope" ? 5 : ex === "dmm" ? 6 : 8); }
  function setEx(to) {
    swapEx(X, I, keep, ex === to ? null : ex, to, COLS); ex = to;
    X.act("go", { n: ex === "scope" ? "Хэмжих" : ex === "dmm" ? "Уншилт авах" : ex === "hg" ? "Спектр авах" : "10 уншилт", on: false }); X.act("rec", { n: ex === "hg" ? "Оргил таних" : ex === "gum" ? "1 уншилт" : "Бүртгэх" });
    X.act("mc", { disabled: ex !== "gum" }); X.act("fit", { n: ex === "scope" ? "Тохируулах" : ex === "dmm" ? "Тооцоолох" : ex === "hg" ? "Калибровк" : "Төсөв гаргах (GUM)" });
    layout(); dmmRead(); if (ex === "scope") { acquire(); scopeChart(); } else if (ex === "dmm") X.chartCfg({ x: "lg R_th, Ом", y: "Алдаа, %", type: "scatter", series: [{ n: "Ачааллын алдаа", c: "#dc2626" }], lines: [], xr: null, yr: null, logy: false }); else if (ex === "hg") hgChart(); else gumChart(); dirty = true;
  }

  const I = {
    title: "Хэмжилзүй ба багаж: осциллограф, мультиметр, спектрометрийн калибровк, тодорхойгүй байдлын төсөв",
    goal: "Осциллографын <b>зурвасын өргөн ба өсөлтийн хугацааг</b> (t_r ≈ 0.35/BW, квадрат нийлбэр) тодорхойлох, <b>10× датчикийг тохируулах</b>, Лиссажугаар фаз хэмжих; мультиметрийн <b>ачааллын эффект</b> ба <b>true RMS/дундаж хариутай</b> хэмжүүрийн алдааг судлах; <b>HgAr чийдэнгээр</b> CCD спектрометрийн долгионы уртыг полиномоор калибровк хийж үл мэдэгдэх шугамыг тодорхойлох; Pt100-ийн хэмжилтэд <b>GUM-ын A/B төсөв</b>, Уэлч–Саттертуэйт ν_eff ба <b>Монте-Карло (JCGM 101)</b> харьцуулалт хийх.",
    kit: ["Дижитал осциллограф 20/100/200 МГц, 1×/10× датчик", "Импульсын ба функц генератор, RC туршилтын самбар", "6½ оронтой DMM (10 МОм / 10 ГОм, TRMS)", "HgAr чийдэн, CCD спектрометр 2048 пиксел", "Pt100 (IEC 60751), хутгууртай банн, тохируулгын гэрчилгээ"],
    theory: "<p><b>Осциллограф:</b> Гауссын хариутай системд t_r ≈ 0.35/BW; цуваа холбоход t_хэмжсэн = √(t_эх² + t_осц² + t_датчик²). 10–90 % тодорхойлолт (IEEE 181). 10× датчикийн тохируулга: R₁C₁ = R₂(C_cable + C_in) үед хариу хавтгай. Лиссажу: sin φ = a/b; RC шүүлтүүр tg φ = ωRC.</p>" +
      "<p><b>DMM:</b> V_уншилт = V_th·R_in/(R_in + R_th) — хоёр өөр R_in-ээр R_th, V_th-г олно. Дундаж хариутай хэмжүүр 1.1107·|v|̄ (синусын хэлбэрийн коэффициент), true RMS = √(v²)̄, оргилын коэффициент CF = V_peak/V_rms.</p>" +
      "<p><b>Спектрометр:</b> λ(p) = Σ a_j p<sup>j</sup> (МНК), центроид 3 цэгийн лог-парабол, u(λ) = √(u_fit² + (dλ/dp)²u_p²). <b>GUM (JCGM 100):</b> u_c² = Σ(cᵢuᵢ)², A төрөл s/√n, B төрөл тэгш өнцөгт a/√3, гурвалжин a/√6; ν_eff = u_c⁴/Σ(uᵢ⁴/νᵢ), U = t₉₅(ν_eff)·u_c. <b>JCGM 101:</b> оролтын тархалтуудаас M удаа түүвэрлэж 95 % хамрах интервал. Pt100: R(t) = R₀(1 + At + Bt²), A = 3.9083·10⁻³, B = −5.775·10⁻⁷ (Каллендар–Ван Дюзен, t ≥ 0).</p>",
    safety: "Осциллографын датчикийг сүлжээний хүчдэлд холбохдоо газардуулгын хавчаарыг зөвхөн газардсан цэгт залга (богино холболт). DMM-ийн хэмжилтийн ангилал (CAT II/III) ба хамгаалалтын гал хамгаалагчийг шалга. HgAr чийдэн хэт ягаан цацруулна — шууд бүү хар. Тосон банн 200 °C хүртэл — халуун тосноос болгоомжил.",
    steps: ["Хурдан фронтоор осциллографын t_r ба BW-г тодорхойлно", "10× датчикийг калибраторын тэгш өнцөгт сигналаар тохируулна", "Лиссажугаар RC шүүлтүүрийн фазыг хэмжинэ", "DMM-ийн ачааллын эффект ба true RMS-ийг шалгана", "HgAr спектр авч оргилуудыг танина", "Полином калибровк хийж үлдэгдлийг үнэлнэ", "Pt100-ийн уншилт авч GUM төсөв гаргана", "Монте-Карлогоор GUM-ын интервалыг баталгаажуулна"],
    params: [
      { k: "ex", n: "Туршилт", opts: [["scope", "Осциллограф"], ["dmm", "Мультиметр"], ["hg", "Спектрометрийн калибровк"], ["gum", "Тодорхойгүй байдал (GUM)"]], v: "scope" },
      { k: "sig", n: "Осциллографын сигнал", opts: [["edge", "Хурдан фронт (t_r)"], ["cal", "Датчик тохируулга 1 кГц"], ["lis", "Лиссажу (RC фаз)"]], v: "edge" },
      { k: "bw", n: "Осциллографын зурвас", opts: [["20", "20 МГц"], ["100", "100 МГц"], ["200", "200 МГц"]], v: "100" },
      { k: "prb", n: "Датчик", opts: [["x10", "10× (500 МГц)"], ["x1", "1× (6 МГц)"]], v: "x10" },
      { k: "tsrc", n: "Эх үүсвэрийн t_r", u: "нс", min: 0.5, max: 20, step: 0.1, v: 2 },
      { k: "avg", n: "Дундажлалт", u: "×", min: 1, max: 64, step: 1, v: 1 },
      { k: "pc", n: "Датчикийн тохируулгын эрэг", u: "", min: -1, max: 1, step: 0.02, v: 0 },
      { k: "fl", n: "Лиссажугийн давтамж f", u: "Гц", min: 100, max: 10000, step: 50, v: 1500 },
      { k: "dm", n: "DMM горим", opts: [["load", "Ачааллын эффект (DC)"], ["rms", "AC: true RMS / дундаж"]], v: "load" },
      { k: "lR", n: "Эх үүсвэрийн эсэргүүцэл lg R_th", u: "lg Ом", min: 3, max: 8, step: 0.1, v: 6 },
      { k: "rin", n: "Оролтын эсэргүүцэл", opts: Object.entries(RIN).map(([k, v]) => [k, v[1]]), v: "m10" },
      { k: "wf", n: "Долгионы хэлбэр", opts: Object.entries(WF).map(([k, v]) => [k, v[0]]), v: "sin" },
      { k: "mt", n: "Хэмжүүрийн төрөл", opts: [["trms", "True RMS"], ["avg", "Дундаж хариутай"]], v: "trms" },
      { k: "lf", n: "Давтамж lg f", u: "lg Гц", min: 1.7, max: 5.5, step: 0.05, v: 3 },
      { k: "slit", n: "Ангархай", u: "мкм", min: 10, max: 100, step: 5, v: 25 },
      { k: "it", n: "Интеграцын хугацаа", u: "мс", min: 1, max: 100, step: 1, v: 10 },
      { k: "deg", n: "Полиномын зэрэг", u: "", min: 1, max: 3, step: 1, v: 2 },
      { k: "unk", n: "Үл мэдэгдэх эх үүсвэр нэмэх", bool: true, v: true },
      { k: "tb", n: "Банны температур", u: "°C", min: 0, max: 200, step: 1, v: 50 },
      { k: "cal", n: "Pt100-ийн мэдээлэл", opts: Object.entries(CAL), v: "cert" },
      { k: "cv", n: "График (спектр)", opts: [["spec", "Спектр"], ["res", "Үлдэгдэл"]], v: "spec" },
    ],
    actions: [{ k: "go", n: "Хэмжих", pri: true, icon: "play" }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "fit", n: "Тохируулах", icon: "check" }, { k: "mc", n: "Монте-Карло (JCGM 101)", icon: "calc" }, { k: "new", n: "Шинэ seed", icon: "shuffle" }],
    chart: { x: "t_эх², нс²", y: "t_хэмжсэн², нс²", type: "scatter", series: [{ n: "Хэмжсэн" }] },
    cols: COLS.scope,
    view: { pos: [0, 4.5, 8], target: [0, 0.8, -0.8] },
    reset() { seed = newSeed(); r = rng(seed); truth(); eP = []; cP = []; lP = []; dLast = []; hgP = []; hgF = null; sp.fill(0); rd = []; bud = null; mc = null; X.result(null); setEx(pickK(P.ex, COLS, "scope")); },
    onParam(k) {
      if (k === "ex") { setEx(pickK(P.ex, COLS, "scope")); return; }
      if (ex === "scope" && ["sig", "bw", "prb", "tsrc", "avg", "pc", "fl"].includes(k)) { acquire(); if (k === "sig") scopeChart(); X.step(k === "pc" ? 1 : k === "fl" ? 2 : 0); }
      if (["dm", "lR", "rin", "wf", "mt", "lf"].includes(k)) dmmRead();
      if (ex === "hg" && k === "cv") hgChart(); if (ex === "hg" && ["slit", "it"].includes(k)) X.step(4);
      if (ex === "gum" && (k === "tb" || k === "cal")) { if (k === "tb") rd = []; mc = null; bud = null; gumChart(); }
      dirty = true;
    },
    onAction(k) {
      if (k === "new") { I.reset(); return; }
      if (ex === "scope") {
        if (k === "go" || k === "rec") { acquire(); const s = sigK();
          if (k === "rec") { if (s === "edge") { const ts = tSys(), est = Math.sqrt(Math.max(sc.tm ** 2 - ts.tsc ** 2 - ts.tp ** 2, 0)); eP.push([+((+P.tsrc) ** 2).toFixed(4), +((sc.tm * 1e9) ** 2).toFixed(4), `${P.bw}|${P.prb}`]); X.plot(0, +((+P.tsrc) ** 2).toFixed(4), +((sc.tm * 1e9) ** 2).toFixed(4)); X.row(["Фронт", `${P.bw} МГц, ${P.prb === "x1" ? "1×" : "10×"}, t_эх ${+P.tsrc} нс`, `t_r = ${nf(sc.tm * 1e9, 3)} нс`, `t_эх ≈ ${nf(est * 1e9, 3)} нс`, `алдаа ${nf((sc.tm * 1e9 / +P.tsrc - 1) * 100, 1)} %`]); }
            else if (s === "cal") { cP.push([+P.pc, +sc.a.toFixed(3)]); X.plot(0, +P.pc, +sc.a.toFixed(3)); X.row(["Калибратор", `pc = ${+P.pc}`, `${nf(sc.a, 2)} %`, "—", sc.a > 2 ? "хэт хүрэлт (over)" : sc.a < -2 ? "дутуу (under)" : "хавтгай"]); }
            else { const sn = clamp(sc.a / sc.b, -1, 1), tg = Math.tan(Math.asin(sn)); lP.push([+P.fl, +tg.toFixed(5)]); X.plot(0, +P.fl, +tg.toFixed(5)); X.row(["Лиссажу", `f = ${+P.fl} Гц`, `a/b = ${nf(sn, 4)}`, `φ = ${nf(Math.asin(sn) / DEG, 2)}°`, "RC бага давтамжийн шүүлтүүр"]); }
            if (eP.length > 60) eP.shift(); if (cP.length > 60) cP.shift(); if (lP.length > 60) lP.shift(); } }
        else if (k === "fit") scopeFit();
      } else if (ex === "dmm") {
        if (k === "go" || k === "rec") { const d = dmmRead(); if (dmK() === "load") { const e = (d.v / d.th - 1) * 100; dLast.push({ Rt: d.Rt, Ri: d.Ri, v: d.v }); if (dLast.length > 40) dLast.shift(); X.plot(0, +P.lR, +e.toFixed(4)); X.row(["DC ачаалал", `R_th ${sci(d.Rt, 2)} Ом, R_in ${RIN[pickK(P.rin, RIN, "m10")][1].split(" (")[0]}`, +d.v.toFixed(6), +d.th.toFixed(5), +e.toFixed(4), Math.abs(e) > 0.1 ? "ачааллын алдаа их" : "зөвшөөрөгдөх"]); }
          else { const w = WF[pickK(P.wf, WF, "sin")]; X.row([P.mt === "avg" ? "Дундаж хариутай" : "True RMS", `${w[0]}, ${nf(10 ** +P.lf, 0)} Гц, CF ${w[3]}`, +d.v.toFixed(5), w[1], +((d.v / w[1] - 1) * 100).toFixed(2), Math.abs(d.v / w[1] - 1) > 0.01 ? "хэлбэрийн/зурвасын алдаа" : "нарийвчлалд"]); }
          X.step(3); }
        else if (k === "fit") dmmFit();
      } else if (ex === "hg") {
        if (k === "go") { hgP = spAcq().map((q) => ({ ...q, ref: null, el: "?" })); hgF = null; if (P.cv !== "spec") X.setParam("cv", "spec"); hgChart(); X.step(4); }
        else if (k === "rec") { if (!hgP.length) { X.note("Эхлээд спектр ав", true); return; } let nr = 0; for (const q of hgP) { const ln = 345 + 0.2052 * q.px - 4.5e-6 * q.px * q.px; let b = null; for (const L of HGL) if (Math.abs(L[1] - ln) < 2.5 && (!b || Math.abs(L[1] - ln) < Math.abs(b[1] - ln))) b = L; if (b && !hgP.some((o) => o !== q && o.ref === b[1])) { q.ref = b[1]; q.el = b[0]; nr++; } else { q.ref = null; q.el = "?"; } }
          X.step(5); X.note(`${nr} шугам танигдлаа, ${hgP.length - nr} оргил тодорхойгүй (нэрлэсэн λ = 345 + 0.2052p − 4.5·10⁻⁶p² нм)`); dirty = true; }
        else if (k === "fit") hgFit();
      } else {
        if (k === "go") { for (let i = 0; i < 10; i++) readPt(); X.step(6); bud = null; } else if (k === "rec") { readPt(); bud = null; }
        else if (k === "fit") { bud = gumCalc(); if (!bud) return; mc = null; X.clearRows(); const dom = bud.C.reduce((m, q) => (q[3] * q[4] > m[3] * m[4] ? q : m)); for (const q of bud.C) X.row([q[0], q[1], q[2], q[0].startsWith("Давт") || q[0].startsWith("DMM") ? `${nf(q[3] * 1e3, 3)} мОм` : `${nf(q[3] * 1e3, 2)} мК`, +q[4].toFixed(4), +(q[3] * q[4] * 1e3).toFixed(3), Number.isFinite(q[5]) ? q[5] : "∞"]);
          X.step(6); X.result(`<b>Pt100 (${+P.tb} °C):</b> t = ${nf(bud.t, 4)} °C, u_c = ${nf(bud.uc * 1e3, 2)} мК, ν_eff = ${bud.nu > 1000 ? "> 1000" : nf(bud.nu, 1)} (Уэлч–Саттертуэйт), k = t₉₅ = ${nf(bud.k, 3)} ⇒ <b>t = ${pm(bud.t, bud.U)} °C</b> (95 %). Мэдрэмжийн коэффициент c_R = ∂t/∂R = ${nf(bud.c, 4)} K/Ом. Давамгайлах бүрэлдэхүүн: <b>${dom[0]}</b> (u_c²-ийн ${nf((dom[3] * dom[4]) ** 2 / bud.uc ** 2 * 100, 0)} %) — сайжруулалтыг үүнээс эхэл.`); gumChart(); }
        else if (k === "mc") { if (!bud) bud = gumCalc(); if (!bud) return; mc = monteCarlo(bud); const half = (mc.hi - mc.lo) / 2, dl = Math.abs(bud.t - bud.U - mc.lo), dh = Math.abs(bud.t + bud.U - mc.hi), tol = 0.5 * 10 ** (Math.floor(Math.log10(bud.U)) - 1);
          X.step(7); gumChart(); X.result(`<b>Монте-Карло (JCGM 101, M = ${mc.M}):</b> 95 % хамрах интервал [${nf(mc.lo, 4)}; ${nf(mc.hi, 4)}] °C (хагас өргөн ${nf(half * 1e3, 1)} мК) · GUM: t ± U = [${nf(bud.t - bud.U, 4)}; ${nf(bud.t + bud.U, 4)}] °C. |d_low| = ${nf(dl * 1e3, 2)} мК, |d_high| = ${nf(dh * 1e3, 2)} мК, тоон хүлцэл δ = ${nf(tol * 1e3, 2)} мК (МК-ын төгсгөлийн тоон стандарт алдаа ≈ ${nf(bud.uc * Math.sqrt(0.025 * 0.975 / mc.M) / 0.0584 * 1e3, 2)} мК) ⇒ ${Math.max(dl, dh) <= tol ? "<b>GUM-ын хандлага баталгаажсан</b>" : "<b>GUM-ын хандлага баталгаажаагүй</b> — тэгш өнцөгт бүрэлдэхүүн давамгайлсан эсвэл n бага; МК-ын интервалыг ашигла"}.`); }
      }
      dirty = true;
    },
    tick(dt) { dt = clamp(fin(dt), 0, 0.05); if (dirty && g8(dt)) drawScr(); },
    read() {
      if (ex === "scope") return [["t_r (10–90 %)", sigK() === "edge" ? nf(sc.tm * 1e9, 3) : "—", "нс"], ["t_систем (онол)", nf(tSys().t * 1e9, 3), "нс"], ["Бүртгэл", eP.length + cP.length + lP.length]];
      if (ex === "dmm") return [["Уншилт", nf(dRead, 5), "В"], ["R_in", RIN[pickK(P.rin, RIN, "m10")][1].split(" (")[0]], ["Бүртгэл", dLast.length]];
      if (ex === "hg") return [["Оргил", hgP.length], ["Танигдсан", hgP.filter((q) => q.ref).length], ["Дисперс", hgF ? nf(hgF.c[1] / 1000, 4) : "—", "нм/пикс"]];
      return [["Уншилт", rd.length], ["t", bud ? nf(bud.t, 4) : "—", "°C"], ["U (95 %)", bud ? nf(bud.U * 1e3, 1) : "—", "мК"]];
    },
    busy: () => false,
    snap: () => ({ seed, ex, eP: eP.slice(-60), cP: cP.slice(-60), lP: lP.slice(-60), rd: rd.slice(-60) }),
    load(s) {
      if (!s || typeof s !== "object") return; const ns = (+s.seed >>> 0) || seed; if (ns !== seed) { seed = ns; r = rng(seed); truth(); }
      const arr = (a, n, f) => Array.isArray(a) ? a.slice(-n).filter((q) => Array.isArray(q) && Number.isFinite(+q[0]) && Number.isFinite(+q[1])).map(f) : [];
      eP = arr(s.eP, 60, (q) => [num(q[0], 0, 1e4, 0), num(q[1], 0, 1e6, 0), typeof q[2] === "string" && /^(20|100|200)\|x(1|10)$/.test(q[2]) ? q[2] : "100|x10"]);
      cP = arr(s.cP, 60, (q) => [num(q[0], -1, 1, 0), num(q[1], -100, 100, 0)]); lP = arr(s.lP, 60, (q) => [num(q[0], 100, 1e4, 1000), num(q[1], -100, 100, 0)]);
      if (Array.isArray(s.rd)) rd = s.rd.slice(-60).filter((v) => Number.isFinite(+v)).map((v) => num(v, 90, 200, 100)); bud = null; mc = null;
      const e2 = pickK(s.ex, COLS, ex); if (e2 !== ex) setEx(e2); else if (ex === "scope") acquire(); dirty = true;
    },
    dispose() {},
  };
  return I;
};

L.sim("aphy", (X, mode, sub) => (M[mode] || M.mech)(X, sub));
})();
