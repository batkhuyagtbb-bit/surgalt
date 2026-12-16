/* surgalt.mn — лабораторийн хөдөлгүүр «gphy»: хайгуулын геофизик (их сургуулийн геологи, уул уурхайн хөтөлбөр).
   ves    — босоо цахилгаан зондолт (Шлюмбержер / Веннер, 70 цэгийн шугаман дижитал шүүлтүүр, давхаргат загвар, Левенберг–Марквардтын урвуу бодолт, эквивалент)
   mag    — протон соронзон хэмжүүрийн профайл (Лармор, суурь станцын хоногийн вариац, IGRF, бөмбөрцөг/дайк/контакт/хоолойн 2D–3D загвар, x½ ба Петерсийн гүн)
   grav   — харьцангуй гравиметрийн хэмжилт (түрлэг + багажийн дрейф, GRS80 өргөрөг, чөлөөт агаар, Бугегийн хавтан, 2D рельефийн засвар, Неттлтон, Гауссын масс)
   refr   — сейсмийн хугарсан долгион (24 сувгийн синтетик сейсмограмм, анхны ирэлт, годограф, налуу хил, далд давхарга, хурдны инверс)
   refl   — ойсон долгион (CMP цацрагийн мөрдлөг, Рикерийн импульс, semblance, NMO + сунгалтын таслалт, нийлбэрчлэл, Дикс, олон дахин ойлт)
   proc   — өгөгдөл боловсруулалт (радикс-2 FFT, Хэнн цонх, Баттерворт / ховилт шүүлтүүр, алиасинг, регионал–локал, дээш үргэлжлүүлэлт, Спектор–Грант)
   sensor — геофон ба бүртгэгч (SDOF, алхамт туршилт RK4, шунтын сааруулалт, ADC бит / түүвэрлэлт / AA шүүлтүүр, багажийн шалгалт)
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм. Хээрийн хэмжилтийг тавцан дээрх масштабтай диорама (зүсэлтийн нүүртэй) ба бодит хэмжээтэй багажаар үзүүлнэ.
   Хэмжилтийн шуугиан нь үрт (seed) санамсаргүй тоогоор — нэг нөхцөлд давтагдах боломжтой. Кадр бүрд геометр, материал үүсгэхгүй; канвасыг зөвхөн өөрчлөгдөхөд дахин зурна. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180, R2D = 180 / Math.PI;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const nfs = (v, d) => { const t = nf(Math.abs(v), d); return (v < 0 && +t !== 0 ? "−" : "") + t; };
const lg = (v) => Math.log10(Math.max(v, 1e-12));
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0, flatShading: !!o.flat });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; if (o.vc) m.vertexColors = true; return m;
};
const basic = (X, o = {}) => { const tr = o.op != null || !!o.tr; return new T.MeshBasicMaterial({ color: X.col(o.c || "#ffffff"), map: o.map || null, transparent: tr, opacity: o.op ?? 1, side: o.side ? T.DoubleSide : T.FrontSide, depthWrite: !tr, toneMapped: false }); };
const UP = T ? new T.Vector3(0, 1, 0) : null, _d = T ? new T.Vector3() : null;
// seg(mesh, a, b) — y∈[0,1] геометртэй (rod/bar) мешийг a → b хооронд байрлуулна
function seg(m, ax, ay, az, bx, by, bz) { _d.set(bx - ax, by - ay, bz - az); const len = _d.length() || 1e-6; m.position.set(ax, ay, az); m.scale.set(1, len, 1); m.quaternion.setFromUnitVectors(UP, _d.divideScalar(len)); return m; }
const rod = (X, r, c, o) => X.cyl(r, r, 1, c, Object.assign({ seg: 10 }, o || {}));
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
const setS = (scr, lines) => { const key = [].concat(lines).join("|"); if (scr._s !== key) { scr._s = key; scr.set(lines); } };
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
const hex2rgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const mix = (a, b, t) => { const A = hex2rgb(a), B = hex2rgb(b); t = clamp(t, 0, 1); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
const ramp = (stops, t) => { t = clamp(t, 0, 1); for (let i = 1; i < stops.length; i++) if (t <= stops[i][0]) return mix(stops[i - 1][1], stops[i][1], (t - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0] || 1)); return stops[stops.length - 1][1]; };
function shadow(g) { g.traverse((m) => { if (m.isMesh && !m.material.transparent && !m.isInstancedMesh) { m.castShadow = true; m.receiveShadow = true; } }); return g; }
// kill(obj) — үзэгдлээс авч геометр, өөрийн материалыг чөлөөлнө
function kill(g) { if (!g) return; g.traverse((m) => { m.geometry?.dispose?.(); for (const mm of [].concat(m.material || [])) { if (!mm || mm.userData?.shared || mm.userData?.keep) continue; mm.map?.dispose?.(); mm.dispose?.(); } }); g.parent?.remove(g); }
// үрт санамсаргүй тоо (mulberry32) ба Гауссын шуугиан
function rng(seed) { let s = (seed >>> 0) || 1; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const gss = (r) => { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * r()); };
const hsh = (...a) => { let h = 2166136261; for (const v of a) { h ^= Math.round(v * 1000) | 0; h = Math.imul(h, 16777619); } return h >>> 0; };
// Радикс-2 FFT (байран дээр): re, im — Float64Array, урт 2^k
function fft(re, im, inv) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let len = 2; len <= n; len <<= 1) {
    const a = (inv ? TAU : -TAU) / len, wr = Math.cos(a), wi = Math.sin(a), h = len >> 1;
    for (let i = 0; i < n; i += len) { let cr = 1, ci = 0;
      for (let k = 0; k < h; k++) { const ur = re[i + k], ui = im[i + k], xr = re[i + k + h] * cr - im[i + k + h] * ci, xi = re[i + k + h] * ci + im[i + k + h] * cr;
        re[i + k] = ur + xr; im[i + k] = ui + xi; re[i + k + h] = ur - xr; im[i + k + h] = ui - xi; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } }
  }
  if (inv) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
}
// Гауссын арилгалт (тэргүүлэх элемент сонгож) — A: n×n Float64Array (эвдэрнэ), b: n → x эсвэл null
function gsolve(A, b, n) {
  for (let k = 0; k < n; k++) {
    let p = k, mx = Math.abs(A[k * n + k]); for (let i = k + 1; i < n; i++) { const v = Math.abs(A[i * n + k]); if (v > mx) { mx = v; p = i; } }
    if (!(mx > 1e-300)) return null;
    if (p !== k) { for (let j = 0; j < n; j++) { const t = A[k * n + j]; A[k * n + j] = A[p * n + j]; A[p * n + j] = t; } const t = b[k]; b[k] = b[p]; b[p] = t; }
    for (let i = k + 1; i < n; i++) { const f = A[i * n + k] / A[k * n + k]; if (!f) continue; for (let j = k; j < n; j++) A[i * n + j] -= f * A[k * n + j]; b[i] -= f * b[k]; }
  }
  const x = new Float64Array(n); for (let i = n - 1; i >= 0; i--) { let s = b[i]; for (let j = i + 1; j < n; j++) s -= A[i * n + j] * x[j]; x[i] = s / A[i * n + i]; }
  for (let i = 0; i < n; i++) if (!Number.isFinite(x[i])) return null;
  return x;
}
// Левенберг–Марквардтын нэг алхам: f(p) → үлдэгдлийн массив (ажиглалт − тооцоо); буцаана {p, rms, lam}
function lmStep(f, p, lam, lo, hi, dp = 0.01) {
  const r0 = f(p), m = r0.length, n = p.length, J = new Float64Array(m * n);
  for (let j = 0; j < n; j++) { const q = p.slice(); q[j] += dp; const r1 = f(q); for (let i = 0; i < m; i++) J[i * n + j] = (r0[i] - r1[i]) / dp; }
  const ss = (r) => r.reduce((a, v) => a + v * v, 0), s0 = ss(r0);
  for (let tries = 0; tries < 6; tries++) {
    const A = new Float64Array(n * n), b = new Float64Array(n);
    for (let a = 0; a < n; a++) { for (let c = 0; c < n; c++) { let s = 0; for (let i = 0; i < m; i++) s += J[i * n + a] * J[i * n + c]; A[a * n + c] = s; } let s = 0; for (let i = 0; i < m; i++) s += J[i * n + a] * r0[i]; b[a] = s; }
    for (let a = 0; a < n; a++) A[a * n + a] *= 1 + lam;
    const d = gsolve(A, b, n); if (!d) { lam *= 10; continue; }
    const q = p.map((v, j) => clamp(v + d[j], lo[j], hi[j])), s1 = ss(f(q));
    if (s1 < s0) return { p: q, ss: s1, m, lam: Math.max(lam / 4, 1e-6), ok: true };
    lam *= 6;
  }
  return { p, ss: s0, m, lam, ok: false };
}

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; if (o.halo) { c.strokeStyle = o.halo; c.lineWidth = o.hw || 4; c.lineJoin = "round"; c.strokeText(s, x, y); } c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function ticks(a, b, n = 5) { if (!(b > a)) return [a]; const st0 = (b - a) / n, mag = 10 ** Math.floor(Math.log10(st0)), r = st0 / mag, st = (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag, out = []; for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + st * 1e-6 && out.length < 40; v += st) out.push(+v.toPrecision(10)); return out; }
const LOGT = [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 1e4, 2e4, 5e4, 1e5];
// gplot(ctx, x, y, w, h, [{pts, c, w, dash, dots, line}], {xr, yr, logx, logy, xt, yt, xl, yl, lines, fs, under, over, dark}) → {sx, sy, X0, Y0, pw, ph}
function gplot(c, x, y, w, h, S, o = {}) {
  const fs = o.fs || 16, l = o.l ?? fs * 3.3, b = o.b ?? fs * 2.6, t = o.t ?? 10, r = o.r ?? 14, pw = w - l - r, ph = h - t - b;
  const fx = o.logx ? lg : (v) => v, fy = o.logy ? lg : (v) => v, dk = !!o.dark;
  let xa = Infinity, xb = -Infinity, ya = Infinity, yb = -Infinity;
  for (const s of S) for (const p of s.pts) { if (!Number.isFinite(p[0]) || !Number.isFinite(p[1])) continue; xa = Math.min(xa, p[0]); xb = Math.max(xb, p[0]); ya = Math.min(ya, p[1]); yb = Math.max(yb, p[1]); }
  if (o.xr) [xa, xb] = o.xr; if (o.yr) [ya, yb] = o.yr; else if (Number.isFinite(ya)) { if (o.logy) { ya /= 1.3; yb *= 1.3; } else { const pd = (yb - ya) * 0.08 || 1; ya -= pd; yb += pd; } }
  if (!Number.isFinite(xa) || !(xb > xa)) { xa = Number.isFinite(xa) ? xa : 0; xb = xa + 1; }
  if (!Number.isFinite(ya) || !(yb > ya)) { ya = Number.isFinite(ya) ? ya - 1 : 0; yb = ya + 2; if (o.logy) { ya = Math.max(ya, 0.1); yb = ya * 10; } }
  const X0 = x + l, Y0 = y + t, A = fx(xa), B = fx(xb), C = fy(ya), D = fy(yb);
  const sx = (v) => X0 + (fx(v) - A) / (B - A) * pw, sy = (v) => Y0 + ph - (fy(v) - C) / (D - C) * ph;
  c.save(); c.fillStyle = o.bg || (dk ? "#0b1222" : "#ffffff"); c.fillRect(X0, Y0, pw, ph);
  c.lineWidth = 1; c.strokeStyle = dk ? "rgba(148,163,184,.18)" : "#e2e8f0"; c.font = F(fs, 600);
  const xt = o.xt || (o.logx ? LOGT.filter((v) => v >= xa * 0.999 && v <= xb * 1.001) : ticks(xa, xb, o.nx || 5));
  const yt = o.yt || (o.logy ? LOGT.filter((v) => v >= ya * 0.999 && v <= yb * 1.001) : ticks(ya, yb, o.ny || 4));
  const lab = dk ? "#94a3b8" : "#475569", fmtT = o.ft || ((v) => String(v));
  c.textAlign = "right"; c.textBaseline = "middle";
  for (const v of yt) { const yy = sy(v); c.beginPath(); c.moveTo(X0, yy); c.lineTo(X0 + pw, yy); c.stroke(); c.fillStyle = lab; c.fillText(fmtT(v), X0 - 5, yy); }
  c.textAlign = "center"; c.textBaseline = "top";
  for (const v of xt) { const xx = sx(v); c.beginPath(); c.moveTo(xx, Y0); c.lineTo(xx, Y0 + ph); c.stroke(); c.fillStyle = lab; c.fillText(fmtT(v), xx, Y0 + ph + 4); }
  c.strokeStyle = dk ? "#475569" : "#94a3b8"; c.strokeRect(X0, Y0, pw, ph);
  c.beginPath(); c.rect(X0, Y0, pw, ph); c.clip();
  if (o.under) o.under(sx, sy, X0, Y0, pw, ph);
  for (const s of S) {
    if (!s.pts.length) continue; c.strokeStyle = c.fillStyle = s.c || "#2563eb"; c.lineWidth = s.w || 2.5; c.lineJoin = "round"; c.setLineDash(s.dash || []);
    if (s.line !== false && s.pts.length > 1) { c.beginPath(); let on = false; for (const p of s.pts) { if (!Number.isFinite(p[1])) { on = false; continue; } if (on) c.lineTo(sx(p[0]), sy(p[1])); else { c.moveTo(sx(p[0]), sy(p[1])); on = true; } } c.stroke(); }
    c.setLineDash([]);
    if (s.dots) for (const p of s.pts) { if (!Number.isFinite(p[1])) continue; c.beginPath(); c.arc(sx(p[0]), sy(p[1]), s.dots, 0, TAU); c.fill(); }
  }
  for (const ln of o.lines || []) {
    c.strokeStyle = ln.c || "#e11d48"; c.lineWidth = 1.6; c.setLineDash([6, 5]); c.beginPath();
    if (ln.y != null) { c.moveTo(X0, sy(ln.y)); c.lineTo(X0 + pw, sy(ln.y)); } else { c.moveTo(sx(ln.x), Y0); c.lineTo(sx(ln.x), Y0 + ph); }
    c.stroke(); c.setLineDash([]);
    if (ln.n) txt(c, ln.n, ln.y != null ? X0 + pw - 4 : sx(ln.x) + 4, ln.y != null ? sy(ln.y) - 3 : Y0 + 4, { f: F(fs * 0.85, 700), c: ln.c || "#e11d48", a: ln.y != null ? "right" : "left", b: ln.y != null ? "bottom" : "top", halo: dk ? "#0b1222" : "#ffffff", hw: 3 });
  }
  if (o.over) o.over(sx, sy, X0, Y0, pw, ph);
  c.restore();
  if (o.yl) { c.save(); c.translate(x + fs * 0.7, Y0 + ph / 2); c.rotate(-Math.PI / 2); txt(c, o.yl, 0, 0, { f: F(fs, 700), c: dk ? "#cbd5e1" : "#334155", a: "center" }); c.restore(); }
  if (o.xl) txt(c, o.xl, X0 + pw / 2, y + h - fs * 0.6, { f: F(fs, 700), c: dk ? "#cbd5e1" : "#334155", a: "center" });
  return { sx, sy, X0, Y0, pw, ph };
}
// хэлбэлзлийн мөр (wiggle) — тэг шугамаас баруун тийш хазайлтыг будна
function wiggle(c, tr, x0, y0, dy, sc, o = {}) {
  const n = tr.length; c.strokeStyle = o.c || "#0f172a"; c.lineWidth = o.lw || 1; c.beginPath();
  for (let i = 0; i < n; i++) { const xx = x0 + clamp(tr[i] * sc, -o.clip || -1e9, o.clip || 1e9), yy = y0 + i * dy; if (i) c.lineTo(xx, yy); else c.moveTo(xx, yy); } c.stroke();
  if (o.fill !== false) { c.fillStyle = o.fc || o.c || "#0f172a"; c.beginPath(); c.moveTo(x0, y0);
    for (let i = 0; i < n; i++) c.lineTo(x0 + clamp(Math.max(0, tr[i] * sc), 0, o.clip || 1e9), y0 + i * dy); c.lineTo(x0, y0 + (n - 1) * dy); c.closePath(); c.fill(); }
}
// Рикерийн импульс
const ricker = (f, t) => { const a = (Math.PI * f * t) ** 2; return (1 - 2 * a) * Math.exp(-a); };

/* ---------- 3D туслах ---------- */
// хөлтэй самбар (X.screen): {g, scr}
function board(X, w, h, o = {}) {
  const g = new T.Group(), y0 = o.y ?? 1.0;
  const scr = X.screen(w, h, { px: o.px || 1024, bg: o.bg || "#ffffff" });
  const back = X.rbox(w + 0.24, h + 0.24, 0.1, 0.04, o.frame || "#334155", { r: 0.5 }); back.position.set(0, y0 - 0.12, -0.06); g.add(back);
  scr.mesh.position.set(0, y0 + h / 2, 0.0); g.add(scr.mesh);
  [-1, 1].forEach((s) => { const leg = X.cyl(0.05, 0.05, y0 + h * 0.55, "#64748b", { m: 0.6, r: 0.35, seg: 10 }); leg.position.set(s * (w / 2 - 0.4), 0, -0.17); g.add(leg); const ft = X.box(0.16, 0.05, 0.9, "#475569"); ft.position.set(s * (w / 2 - 0.4), 0, -0.17); g.add(ft); });
  return { g, scr };
}
// мини хүн (диорамад): {g, legs, arms, walk(ph, amp)} — өндөр ≈ 1.85·s
function person(X, o = {}) {
  const s = o.s || 0.5, g = new T.Group(), shirt = o.c || "#f97316", pants = o.p || "#334155", skin = "#d6a77a";
  const hip = new T.Group(); hip.position.y = 0.9 * s; g.add(hip);
  const legs = [-1, 1].map((sd) => { const p = new T.Group(); p.position.x = sd * 0.1 * s; hip.add(p); const l = X.cyl(0.07 * s, 0.06 * s, 0.9 * s, pants, { seg: 8 }); l.rotation.x = Math.PI; p.add(l); const b = X.box(0.13 * s, 0.08 * s, 0.24 * s, "#1f2937"); b.position.set(0, -0.92 * s, 0.05 * s); p.add(b); return p; });
  const tor = X.rbox(0.4 * s, 0.6 * s, 0.24 * s, 0.06 * s, shirt, { r: 0.7 }); tor.position.y = 0.9 * s; g.add(tor);
  const vest = X.box(0.42 * s, 0.07 * s, 0.26 * s, "#facc15", { r: 0.5 }); vest.position.y = 1.26 * s; g.add(vest);
  const head = X.sphere(0.12 * s, skin, { seg: 12 }); head.position.y = 1.66 * s; g.add(head);
  const hat = X.cyl(0.13 * s, 0.15 * s, 0.08 * s, o.hat || "#f8fafc", { seg: 12 }); hat.position.y = 1.72 * s; g.add(hat);
  const arms = [-1, 1].map((sd) => { const p = new T.Group(); p.position.set(sd * 0.25 * s, 1.46 * s, 0); g.add(p); const a = X.cyl(0.05 * s, 0.045 * s, 0.6 * s, shirt, { seg: 8 }); a.rotation.x = Math.PI; p.add(a); const hd = X.sphere(0.05 * s, skin, { seg: 8 }); hd.position.y = -0.62 * s; p.add(hd); return p; });
  return { g, legs, arms, s, walk(ph, amp = 0.5) { const a = Math.sin(ph) * amp; legs[0].rotation.x = a; legs[1].rotation.x = -a; arms[0].rotation.x = -a * 0.8; arms[1].rotation.x = a * 0.8; } };
}
/* диорама: тавцан дээрх газрын блок (дээд гадаргуу + канваст зүсэлтийн нүүр)
   diorama(X, {w, h, d, z, px, relief(x) → дм, top, side}) → {g, W, H, D, Y0, HC, CW, CH, cv, c, topY(x), zf, z0, px(x), py(y), refresh()} */
function diorama(X, o = {}) {
  const W = o.w || 15, H = o.h || 2.4, D = o.d || 3.2, NX = o.nx || 120, rel = o.relief || (() => 0), z0 = o.z ?? -1.6, Y0 = 0.1;
  const g = new T.Group(); X.add(g, 0, 0, z0);
  let rmax = 0; for (let i = 0; i <= NX; i++) rmax = Math.max(rmax, rel(-W / 2 + W * i / NX));
  const HC = H + rmax, CW = o.px || 2048, CH = Math.round(CW * HC / W);
  const [cv, c] = canvas(CW, CH), tex = ctex(cv);
  const plinth = X.rbox(W + 0.3, Y0, D + 0.3, 0.03, "#2b2118", { r: 0.8 }); g.add(plinth);
  const fg = new T.PlaneGeometry(W, 1, NX, 1), P = fg.attributes.position, UV = fg.attributes.uv;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i) > 0 ? H + rel(x) : 0; P.setY(i, y); UV.setXY(i, (x + W / 2) / W, y / HC); }
  fg.computeVertexNormals();
  const face = new T.Mesh(fg, new T.MeshStandardMaterial({ map: tex, roughness: 0.92 })); face.position.set(0, Y0, D / 2); g.add(face);
  const sideM = own(X, o.side || "#7a5f43", { r: 0.95 });
  const bg = new T.PlaneGeometry(W, 1, NX, 1), BP = bg.attributes.position;
  for (let i = 0; i < BP.count; i++) { const x = BP.getX(i); BP.setX(i, -x); BP.setY(i, BP.getY(i) > 0 ? H + rel(-x) : 0); }
  bg.computeVertexNormals(); const back = new T.Mesh(bg, sideM); back.rotation.y = Math.PI; back.position.set(0, Y0, -D / 2); g.add(back);
  // back: x' = −x after rotation → вертексийн x-ийг урьдчилан эргүүлсэн
  [-1, 1].forEach((sd) => { const hE = H + rel(sd * W / 2); const e = new T.Mesh(new T.PlaneGeometry(D, hE), sideM); e.rotation.y = sd * Math.PI / 2; e.position.set(sd * W / 2, Y0 + hE / 2, 0); g.add(e); });
  const NZ = 8, tg = new T.PlaneGeometry(W, D, NX, NZ); tg.rotateX(-Math.PI / 2);
  const TP = tg.attributes.position, cA = new T.BufferAttribute(new Float32Array(TP.count * 3), 3); tg.setAttribute("color", cA);
  const r = rng(o.seed || 7), c0 = X.col(o.top || "#a89a6a"), c1 = X.col(o.top2 || "#8c8a55"), cc = new T.Color();
  for (let i = 0; i < TP.count; i++) { const x = TP.getX(i); TP.setY(i, H + rel(x)); cc.copy(c0).lerp(c1, r() * 0.8); cA.setXYZ(i, cc.r, cc.g, cc.b); }
  tg.computeVertexNormals();
  const top = new T.Mesh(tg, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })); top.position.y = Y0; top.receiveShadow = true; g.add(top);
  face.receiveShadow = true; plinth.receiveShadow = true;
  return { g, W, H, D, Y0, HC, CW, CH, cv, c, tex, face, top, z0, zf: z0 + D / 2,
    topY: (x) => Y0 + H + rel(clamp(x, -W / 2, W / 2)), rel,
    px: (x) => (x + W / 2) / W * CW, py: (y) => CH - y / HC * CH, refresh() { tex.needsUpdate = true; } };
}
// дэлгэцтэй багаж (бодит хэмжээ): X.device-ийн дээр бариул, товчлуурууд
function instrument(X, o = {}) {
  const d = X.device({ w: o.w || 2.6, h: o.h || 1.3, d: o.d || 1.9, color: o.color || "#f2c230", screen: { w: (o.w || 2.6) * 0.62, h: (o.h || 1.3) * 0.46, y: (o.h || 1.3) * 0.62, bg: o.bg || "#0b1a12", fg: o.fg || "#7dffb2", px: o.spx || 360 }, label: o.label, labelY: (o.h || 1.3) * 0.16, knobs: o.knobs });
  const w = o.w || 2.6, h = o.h || 1.3, dd = o.d || 1.9;
  if (o.handle !== false) { const hb = X.tube([[-w * 0.38, h - 0.02, 0], [-w * 0.36, h + 0.32, 0], [w * 0.36, h + 0.32, 0], [w * 0.38, h - 0.02, 0]], 0.05, "#1f2937", { seg: 24 }); d.g.add(hb); }
  const keys = []; for (let i = 0; i < (o.keys ?? 4); i++) { const k = X.rbox(0.22, 0.1, 0.06, 0.02, ["#16a34a", "#dc2626", "#334155", "#334155"][i % 4]); k.position.set(w * 0.36, h * 0.72 - i * 0.16, dd / 2); d.g.add(k); keys.push(k); }
  return Object.assign(d, { keys });
}
// хүдний / эсэргүүцлийн өнгөний шкал (бага → их)
const RHO_RAMP = [[0, "#1e3a8a"], [0.18, "#2563eb"], [0.32, "#06b6d4"], [0.46, "#22c55e"], [0.6, "#eab308"], [0.75, "#f97316"], [0.88, "#dc2626"], [1, "#7f1d1d"]];
const rhoCol = (rho) => ramp(RHO_RAMP, lg(rho) / 3.8);

const GP = {};

/* ======================= ves — Босоо цахилгаан зондолт ======================= */
// Шлюмбержерийн хамгийн бага MN-ийн (идеал) хуурмаг эсэргүүцэл: ρa(s) = Σ w_j·T(λ_j), λ_j = e^(−9 + j·ln10/10)/s
// (70 жинтэй шугаман шүүлтүүрийг e^(−2λh) цөмийн аналитик хос s³/(s² + 4h²)^(3/2)-аар хамгийн бага квадратын аргаар тооцсон; 2–4 давхаргад алдаа < 2·10⁻⁴)
const VFW = [0.0005277881575, -0.003577334875, 0.01163554792, -0.02454119972, 0.03837998209, -0.04838135088, 0.05229723766, -0.05096330948, 0.04667676871, -0.04156093821, 0.03690877105, -0.03326189843, 0.03071650049, -0.0291771837, 0.02850020333, -0.02855522692, 0.02924430733, -0.03050252602, 0.03229357401, -0.0346034485, 0.03743762686, -0.04081459617, 0.04477039742, -0.04934442856, 0.05460523377, -0.0605985915, 0.06745237628, -0.07517023296, 0.08404767346, -0.09384830249, 0.1054552593, -0.1175891848, 0.133365511, -0.147249653, 0.1710517942, -0.1822860576, 0.2266648666, -0.2155384331, 0.3243129086, -0.2158921914, 0.5341080517, -0.0955508806, 0.9840626764, 0.1530081209, 1.321380294, -0.8897708909, -0.7790482222, -3.350226674, 4.52237623, -0.6020148179, -2.250939563, 2.582775466, -1.984501964, 1.397853639, -0.9911520269, 0.7194558615, -0.5304380445, 0.3922363595, -0.2872993995, 0.2059442435, -0.1426780382, 0.09421349455, -0.05833259709, 0.03319192598, -0.01691903041, 0.007468442591, -0.002722909175, 0.000763081637, -0.0001449439649, 0.00001387603021];
const VFY = VFW.map((_, j) => Math.exp(-9 + j * Math.LN10 / 10));
// эсэргүүцлийн хувиргалт (Пекерис): T_i = [T_i+1 + ρ_i·th(λh_i)] / [1 + T_i+1·th(λh_i)/ρ_i]
function vesT(rho, h, lam) { let Tv = rho[rho.length - 1]; for (let i = rho.length - 2; i >= 0; i--) { const th = Math.tanh(lam * h[i]); Tv = (Tv + rho[i] * th) / (1 + Tv * th / rho[i]); } return Tv; }
function vesIdeal(rho, h, s) { let v = 0; for (let j = 0; j < 70; j++) v += VFW[j] * vesT(rho, h, VFY[j] / s); return v; }
const GL4 = [[-0.8611363116, 0.3478548451], [-0.3399810436, 0.6521451549], [0.3399810436, 0.6521451549], [0.8611363116, 0.3478548451]];
// бодит MN-тэй Шлюмбержер: ρa = (L² − l²)/(2l)·∫(L−l…L+l) ρa°(r)/r² dr;  Веннер: ρa = 2a·∫(a…2a) ρa°(r)/r² dr
function vesRa(rho, h, L, l, arr) {
  const a = arr === "wen" ? 2 * L / 3 : L - l, b = arr === "wen" ? 4 * L / 3 : L + l; let I = 0;
  for (const [x, w] of GL4) { const r = (a + b) / 2 + (b - a) / 2 * x; I += w * (b - a) / 2 * vesIdeal(rho, h, r) / (r * r); }
  return arr === "wen" ? 2 * a * I : (L * L - l * l) / (2 * l) * I;
}
const vesK = (L, l, arr) => arr === "wen" ? 2 * Math.PI * (2 * L / 3) : Math.PI * (L * L - l * l) / (2 * l);
function curveType(r) {
  if (r.length < 2) return "—"; if (r.length === 2) return r[1] > r[0] ? "2 давхарга (өсөх)" : "2 давхарга (буурах)";
  const t3 = (a, b, c) => a > b && b < c ? "H" : a < b && b > c ? "K" : a < b && b < c ? "A" : "Q";
  let s = t3(r[0], r[1], r[2]); if (r.length > 3) s += t3(r[1], r[2], r[3]); return s;
}
const vesLith = (rho) => rho < 10 ? "давстай устай элс / шавар" : rho < 25 ? "шавар, шорвог устай хурдас" : rho < 160 ? "усаар ханасан элс, хайрга (уст давхарга)" : rho < 600 ? "хуурай хайрга / хагаралтай чулуулаг" : rho < 2500 ? "хуурай хайрга, цул чулуулаг" : "цэвдэг / цул боржин";
GP.ves = (X) => {
  const SITES = {
    gobi: { n: "Говийн уст давхарга хайх (H төрөл)", r: [380, 42, 1400], h: [6, 34], mnF: [1, 1.06, 0.95], seed: 11, wt: 6, top: "#c9b27c", top2: "#b59a62",
      geo: ["Хуурай элс, хайрга (аллюви-пролюви)", "Усаар ханасан хайрга-элс — уст давхарга", "Боржин (үндсэн чулуулаг)"] },
    terr: { n: "Голын дэнж (K төрөл)", r: [55, 1300, 85], h: [1.6, 8.5], mnF: [1, 0.93, 1.08], seed: 23, wt: 10.1, top: "#7d9b4e", top2: "#6b8a40",
      geo: ["Шавранцар хөрс", "Хуурай хайрга (дэнжийн хурдас)", "Усаар ханасан хайрга (гүний ус)"] },
    perm: { n: "Цэвдэгтэй хөндий (KH)", r: [35, 4200, 90, 700], h: [1.8, 22, 38], mnF: [1, 1.08, 0.94], seed: 37, wt: 23.8, top: "#8da36a", top2: "#7a8f5a",
      geo: ["Идэвхтэй үе (зун гэсдэг)", "Цэвдэг — хөлдүү хурдас", "Талик: гэсгэлэн, устай хурдас", "Хагаралтай үндсэн чулуулаг"] },
    salt: { n: "Давсархаг ус (Q төрөл)", r: [160, 28, 4.5], h: [2.5, 14], mnF: [1, 1.05, 0.96], seed: 51, wt: 2.5, top: "#d8c99e", top2: "#cdbb8a",
      geo: ["Хуурай элс", "Шорвог устай элс", "Давстай устай элс, шавар"] },
    unk: { n: "Үл мэдэгдэх цэг (нууц загвар)", r: [210, 60, 12, 900], h: [2.2, 11, 26], mnF: [1, 0.94, 1.07], seed: 77, wt: 2.2, top: "#b3a374", top2: "#9f8f60", hidden: true,
      geo: ["?", "?", "?", "?"] },
  };
  const site = () => SITES[X.p.site] || SITES.gobi;
  const ABL = [1.5, 2.2, 3.2, 4.6, 6.8, 10, 15, 22, 32, 46, 68, 100, 150, 220, 320, 500], MNL = [0.5, 2, 10];
  const MNC = ["#2563eb", "#16a34a", "#d97706"];
  const DW = 15, DH = 3.0;
  const dio = diorama(X, { w: DW, h: DH, d: 3.0, z: -1.75, px: 2048, top: site().top, top2: site().top2, seed: 5 });
  X.tag(dio.face, "Зүсэлт (масштаб нь AB-тэй хамт өөрчлөгдөнө): давхаргууд, гүйдлийн шугам, судалгааны гүн");
  X.tag(dio.top, "Хэмжилтийн шугам (профайл) — электродуудыг нэг шулуунд, төвөөс тэгш хэмтэй байрлуулна");
  const zL = dio.z0 + 0.35; // шугамын z (дээд гадаргуу дээр)
  /* ---- 3D: электрод, кабель, хүмүүс, багаж ---- */
  const mkStake = (c, pot) => { const g = new T.Group(); if (pot) { g.add(X.cyl(0.07, 0.06, 0.16, "#b45309", { r: 0.7 })); const cap = X.cyl(0.045, 0.045, 0.06, "#f8fafc"); cap.position.y = 0.16; g.add(cap); } else { const s = X.cyl(0.025, 0.018, 0.42, "#9ca3af", { m: 0.85, r: 0.3 }); s.position.y = -0.12; g.add(s); const clip = X.box(0.07, 0.05, 0.05, c); clip.position.y = 0.2; g.add(clip); } X.add(g); return g; };
  const eA = mkStake("#dc2626"), eB = mkStake("#dc2626"), eM = mkStake("#2563eb", true), eN = mkStake("#2563eb", true);
  X.tag(eA, "Гүйдлийн электрод A (ган шон) — хуурай үед давстай усаар норгоно"); X.tag(eB, "Гүйдлийн электрод B (ган шон)");
  X.tag(eM, "Хүчдэлийн электрод M — туйлшрахгүй (Cu/CuSO₄ сав)"); X.tag(eN, "Хүчдэлийн электрод N — туйлшрахгүй (Cu/CuSO₄ сав)");
  const cabA = X.add(rod(X, 0.014, "#dc2626")), cabB = X.add(rod(X, 0.014, "#dc2626")), cabM = X.add(rod(X, 0.012, "#2563eb")), cabN = X.add(rod(X, 0.012, "#2563eb"));
  const mini = new T.Group(); X.add(mini, 0, dio.topY(0), zL - 0.3);
  mini.add(X.rbox(0.42, 0.22, 0.3, 0.03, "#f2c230")); const ms = X.box(0.24, 0.1, 0.01, "#0b1a12"); ms.position.set(0, 0.08, 0.152); mini.add(ms);
  X.tag(mini, "Эсэргүүцлийн станц (талбайн төв)");
  const reels = [-1, 1].map((sd) => { const g = new T.Group(); const d = X.cyl(0.11, 0.11, 0.12, "#dc2626", { seg: 16 }); d.rotation.x = Math.PI / 2; d.position.set(0, 0.12, -0.06); g.add(d); [-0.07, 0.07].forEach((z) => { const f = X.cyl(0.14, 0.14, 0.015, "#1f2937", { seg: 16 }); f.rotation.x = Math.PI / 2; f.position.set(0, 0.12, z - 0.06); g.add(f); }); X.add(g, sd * 0.55, dio.topY(sd * 0.55), zL - 0.35); X.tag(g, "Кабелийн ороомог"); return g; });
  const opA = person(X, { s: 0.5, c: "#ea580c" }), opB = person(X, { s: 0.5, c: "#0ea5e9" }), opC = person(X, { s: 0.5, c: "#16a34a" });
  X.add(opA.g); X.add(opB.g); X.add(opC.g, 0.35, dio.topY(0.35), zL - 0.75, Math.PI);
  [opA, opB].forEach((op) => { const hm = new T.Group(); hm.add(X.cyl(0.012, 0.012, 0.32, "#92400e")); const hd = X.box(0.1, 0.06, 0.06, "#374151", { m: 0.5 }); hd.position.y = 0.32; hm.add(hd); hm.position.y = -0.3; hm.rotation.x = Math.PI; op.arms[1].add(hm); });
  // бодит хэмжээтэй станц, ороомог
  const meter = instrument(X, { w: 2.7, h: 1.35, d: 1.9, color: "#f2c230", label: "ЭСЭРГҮҮЦЛИЙН СТАНЦ", spx: 420 }); X.add(meter.g, 5.7, 0, 2.05, -0.32);
  X.tag(meter.g, "Эсэргүүцлийн станц (ABEM SAS төрлийн): гүйдэл 1–500 мА, хүчдэл 400 В хүртэл, ΔV-г 0.001 мВ нарийвчлалтай");
  const reelF = new T.Group(); X.add(reelF, -5.9, 0, 2.15, 0.4);
  { const fr = X.box(1.5, 0.08, 1.0, "#374151", { m: 0.5 }); reelF.add(fr); [-0.55, 0.55].forEach((x) => { const p = X.box(0.07, 1.25, 0.07, "#4b5563", { m: 0.6 }); p.position.set(x, 0, 0); reelF.add(p); });
    const drum = X.cyl(0.42, 0.42, 1.0, "#b91c1c", { seg: 32, r: 0.55 }); drum.rotation.z = Math.PI / 2; drum.position.set(0.5, 1.0, 0); reelF.add(drum);
    [-0.5, 0.5].forEach((x) => { const fl = X.cyl(0.6, 0.6, 0.05, "#1f2937", { seg: 32 }); fl.rotation.z = Math.PI / 2; fl.position.set(x + 0.02 * Math.sign(x), 1.0, 0); reelF.add(fl); });
    const hnd = X.cyl(0.04, 0.04, 0.3, "#f59e0b"); hnd.rotation.z = Math.PI / 2; hnd.position.set(0.7, 1.35, 0); reelF.add(hnd); }
  X.tag(reelF, "Гүйдлийн кабелийн ороомог (AB/2 = 500 м хүртэл)");
  const lbA = X.label("A", eA), lbM = X.label("M", eM), lbN = X.label("N", eN), lbB = X.label("B", eB);
  const lbS = X.label("", [0, dio.topY(0) + 1.3, zL], { cls: "big" });
  const ov = X.overlay({ title: "БЦЗ муруй (хос лог) ба давхаргын загвар", w: 330, h: 268 });

  /* ---- тооцоо, төлөв ---- */
  let abI = 0, mnI = 0, data = [], nMeas = 0, hw = 8, hwFrom = 8, hwTo = 8, abVis = ABL[0], anim = null, inv = null, res = null, flow = 0, lastMeas = null, faceDirty = true;
  const arr = () => X.p.arr || "sch";
  const model = () => { const n = clamp(+X.p.nL | 0, 2, 4), r = [], h = []; for (let i = 0; i < n; i++) r.push(10 ** +X.p["r" + (i + 1)]); for (let i = 0; i < n - 1; i++) h.push(10 ** +X.p["h" + (i + 1)]); return { r, h, n }; };
  const halfW = (ab) => Math.max(ab * 1.6, 9);
  function contactR() { const s = site(); return 2 * 1.93 * s.r[0] * (X.p.wet === "dry" ? 3.2 : 0.8); }
  function measureAt(i, m) {
    const s = site(), L = ABL[i], l = MNL[m], A = arr();
    if (A === "sch" && L < 3 * l) return { err: `MN/2 = ${l} м нь AB/2 = ${L} м-т хэт том (AB ≥ 3·MN байх ёстой)` };
    const raT = vesRa(s.r, s.h, L, A === "wen" ? 0 : l, A) * (A === "sch" ? s.mnF[m] : 1);
    const K = vesK(L, l, A), Rc = contactR(), Imax = 400 / Rc * 1000, Iset = +X.p.cur, I = Math.min(Iset, Imax * 0.96);
    const dVt = raT * (I / 1000) / K * 1000; // мВ
    const r = rng(hsh(s.seed, i, m, nMeas, A === "wen" ? 9 : 1)), sr = 0.02 + (dVt < 1 ? 0.012 * Math.sqrt(1 / Math.max(dVt, 0.01)) : 0);
    const dV = Math.max(1e-4, dVt * (1 + sr * gss(r)) + 0.006 * gss(r));
    return { ab: L, mn: A === "wen" ? +(L / 3).toFixed(2) : l, mnI: m, K, I: +I.toFixed(1), dV, ra: K * (dV / 1000) / (I / 1000), lim: I < Iset - 0.5, q: dV < 0.5 ? (dV < 0.05 ? "муу" : "сул") : "сайн" };
  }
  function plotAll() {
    for (let m = 0; m < 3; m++) X.plotSet(m, data.filter((d) => d.mnI === m).map((d) => [+lg(d.ab).toFixed(4), +d.ra.toPrecision(5)]).sort((a, b) => a[0] - b[0]));
    const M = model(); X.plotSet(3, ABL.map((s) => [+lg(s).toFixed(4), +vesRa(M.r, M.h, s, arr() === "wen" ? 0 : Math.min(MNL[0], s / 3), arr()).toPrecision(5)]));
  }
  function misfit(M) { if (!data.length) return null; let s = 0; for (const d of data) { const c = vesRa(M.r, M.h, d.ab, arr() === "wen" ? 0 : d.mn, arr()); s += (lg(d.ra) - lg(c)) ** 2; } return Math.sqrt(s / data.length) * 230; }
  function obsType() {
    const pts = []; for (const d of data.slice().sort((a, b) => a.ab - b.ab)) if (!pts.length || pts[pts.length - 1].ab !== d.ab) pts.push(d);
    if (pts.length < 4) return "—"; const y = pts.map((d) => lg(d.ra)), sm = y.map((v, i) => (y[Math.max(0, i - 1)] + v + y[Math.min(y.length - 1, i + 1)]) / 3);
    let s = "", dir = 0; for (let i = 1; i < sm.length; i++) { const d = sm[i] - sm[i - 1]; if (Math.abs(d) < 0.015) continue; const nd = Math.sign(d); if (dir && nd !== dir) s += dir < 0 ? "H" : "K"; dir = nd; }
    return s || (dir > 0 ? "A" : dir < 0 ? "Q" : "—");
  }
  function interp(M) {
    let wt = null, aq = null;
    for (let i = 1; i < M.n; i++) { const z = M.h.slice(0, i).reduce((a, b) => a + b, 0); if (wt == null && M.r[i] < 0.6 * M.r[i - 1] && M.r[i] < 260) { wt = z; aq = { z, h: i < M.n - 1 ? M.h[i] : null, rho: M.r[i] }; } }
    return { wt, aq };
  }
  function analyze() {
    const M = model(), rms = misfit(M), mid = M.n >= 3 ? 1 : null;
    res = { M, rms, type: curveType(M.r), otype: obsType(), S: mid != null ? M.h[mid] / M.r[mid] : null, T: mid != null ? M.h[mid] * M.r[mid] : null, ...interp(M) };
    return res;
  }
  function equivRange() {
    const M = model(); if (M.n < 3 || !data.length) return null;
    const cond = M.r[1] < M.r[0] && M.r[1] < M.r[2], base = misfit(M), out = [];
    for (const f of [0.5, 0.7, 1.4, 2.0]) { const r = M.r.slice(), h = M.h.slice(); r[1] *= f; h[1] *= cond ? f : 1 / f; out.push({ f, r: r[1], h: h[1], rms: misfit({ r, h, n: M.n }) }); }
    return { cond, base, out };
  }
  /* ---- зүсэлтийн нүүр ---- */
  function drawFace() {
    const c = dio.c, W = dio.CW, H = dio.CH, s = site(), M = model(), k = (DW / 2) / hw; // дм/м
    const X0 = W / 2, pxm = W / DW * k, depth = (dio.HC) / k; // харагдах гүн, м
    const zy = (z) => H - (DH - z * k) / dio.HC * H; // гүн → канвас y
    c.fillStyle = "#6b4f35"; c.fillRect(0, 0, W, H);
    const lays = s.hidden ? [{ z0: 0, z1: 1e9, rho: null, g: "Тайлагдаагүй зүсэлт" }] : s.r.map((rho, i) => ({ z0: s.h.slice(0, i).reduce((a, b) => a + b, 0), z1: i < s.h.length ? s.h.slice(0, i + 1).reduce((a, b) => a + b, 0) : 1e9, rho, g: s.geo[i] }));
    lays.forEach((ly, i) => {
      const y0 = zy(ly.z0), y1 = Math.min(H, zy(Math.min(ly.z1, depth * 2)));
      if (y0 > H) return;
      c.fillStyle = ly.rho ? mix(rhoCol(ly.rho), "#e7dcc8", 0.42) : "#8b7a66"; c.fillRect(0, y0, W, y1 - y0);
      const pr = rng(31 + i); c.fillStyle = "rgba(0,0,0,.12)";
      const pat = ly.rho == null ? 0 : ly.rho > 2500 ? 3 : ly.rho > 600 ? 2 : ly.rho < 25 ? 1 : 0;
      for (let q = 0; q < 900; q++) { const x = pr() * W, y = y0 + pr() * (y1 - y0); if (pat === 1) c.fillRect(x, y, 14, 2); else if (pat === 3) { c.fillRect(x, y, 10, 2); c.fillRect(x + 4, y - 4, 2, 10); } else c.fillRect(x, y, 3 + pr() * 3, 3); }
      c.strokeStyle = "rgba(30,20,10,.6)"; c.lineWidth = 2; c.beginPath(); c.moveTo(0, y0); c.lineTo(W, y0); c.stroke();
      if (ly.rho && y1 - y0 > 26) txt(c, `${ly.g}: ρ = ${nf(ly.rho)} Ом·м`, 150, Math.min((y0 + y1) / 2, H - 18), { f: F(24, 800), c: "#0f172a", halo: "rgba(255,255,255,.75)", hw: 5 });
    });
    if (s.hidden) txt(c, "Үл мэдэгдэх зүсэлт — давхаргын загварыг тааруулж тайлна", 150, 40 + (H - 40) / 2, { f: F(24, 800), c: "#f8fafc", halo: "rgba(0,0,0,.4)" });
    // загварын хил (тасархай) ба гүний ус
    let z = 0; c.setLineDash([16, 10]); c.lineWidth = 3;
    for (let i = 0; i < M.n - 1; i++) { z += M.h[i]; const y = zy(z); if (y > H) break; c.strokeStyle = "#f8fafc"; c.beginPath(); c.moveTo(W * 0.56, y); c.lineTo(W, y); c.stroke(); txt(c, `загвар: h${i + 1} → ${nf(z, 1)} м`, W - 12, y - 14, { f: F(20, 800), c: "#f8fafc", a: "right", halo: "rgba(0,0,0,.45)" }); }
    c.setLineDash([]);
    if (!s.hidden && s.wt) { const y = zy(s.wt); if (y < H) { c.strokeStyle = "#1d4ed8"; c.lineWidth = 3; c.setLineDash([22, 8]); c.beginPath(); c.moveTo(0, y); c.lineTo(W * 0.5, y); c.stroke(); c.setLineDash([]); c.fillStyle = "#1d4ed8"; c.beginPath(); c.moveTo(110, y - 4); c.lineTo(130, y - 4); c.lineTo(120, y + 10); c.closePath(); c.fill(); txt(c, `УГТ ${s.wt} м`, 136, y - 12, { f: F(20, 800), c: "#1e3a8a", halo: "rgba(255,255,255,.7)" }); } }
    // гүйдлийн шугам (нэгэн төрлийн орчинд A, B-г дайрсан тойргийн нум)
    const Lm = abVis, ax = X0 - Lm * pxm, bx = X0 + Lm * pxm, on = anim && anim.k === "inj";
    c.lineWidth = on ? 4 : 2.4; c.strokeStyle = on ? "rgba(254,240,138,.95)" : "rgba(255,255,255,.42)"; if (on) c.setLineDash([18, 14]), (c.lineDashOffset = -flow * 60);
    for (const f of [0.12, 0.25, 0.42, 0.64, 0.92, 1.3, 1.85]) { const d = Lm * f, R = (Lm * Lm + d * d) / (2 * d), yc = R - d; // м, газрын гадаргаас дээш
      const a0 = Math.atan2(-yc, -Lm), a1 = Math.atan2(-yc, Lm); c.beginPath();
      for (let q = 0; q <= 60; q++) { const a = lerp(a0, a1, q / 60), px = X0 + R * Math.cos(a) * pxm, py = zy(Math.max(0, -(yc + R * Math.sin(a)))); if (q) c.lineTo(px, py); else c.moveTo(px, py); }
      c.stroke(); }
    c.setLineDash([]); c.lineDashOffset = 0;
    // судалгааны гүн AB/4…AB/6
    const yd1 = zy(Lm / 3), yd2 = zy(Lm / 2); c.fillStyle = "rgba(250,204,21,.14)"; c.fillRect(ax, yd1, bx - ax, yd2 - yd1);
    c.strokeStyle = "rgba(250,204,21,.85)"; c.lineWidth = 2; c.setLineDash([8, 8]); c.strokeRect(ax, yd1, bx - ax, yd2 - yd1); c.setLineDash([]);
    if (yd2 < H - 10) txt(c, "судалгааны гүн ≈ AB/4…AB/6", bx + 10, (yd1 + yd2) / 2, { f: F(19, 800), c: "#fde68a", halo: "rgba(0,0,0,.5)" });
    // электродын босоо тэмдэг
    const mx = MNL[mnI] * pxm, mxv = Math.max(mx, 14);
    [[ax, "A", "#dc2626"], [X0 - mxv, "M", "#2563eb"], [X0 + mxv, "N", "#2563eb"], [bx, "B", "#dc2626"]].forEach(([x, n, col]) => { c.fillStyle = col; c.fillRect(x - 3, 0, 6, 22); txt(c, n, x, 34, { f: F(22, 900), c: col, a: "center", halo: "#fff" }); });
    // гүний шкал
    c.fillStyle = "rgba(15,23,42,.72)"; c.fillRect(0, 0, 92, H);
    for (const v of ticks(0, depth, 5)) { const y = zy(v); if (y < 8 || y > H - 4) continue; c.fillStyle = "#e2e8f0"; c.fillRect(70, y - 1, 22, 2); txt(c, `${v}`, 64, y, { f: F(19, 700), c: "#e2e8f0", a: "right" }); }
    txt(c, "гүн, м", 46, 16, { f: F(16, 800), c: "#fde68a", a: "center" });
    const sb = [1, 2, 5, 10, 20, 50, 100, 200].find((v) => v * pxm > 160) || 200; c.fillStyle = "#f8fafc"; c.fillRect(W - 40 - sb * pxm, H - 26, sb * pxm, 8); txt(c, `${sb} м`, W - 40 - sb * pxm / 2, H - 42, { f: F(20, 800), c: "#f8fafc", a: "center", halo: "rgba(0,0,0,.4)" });
    dio.refresh(); faceDirty = false;
  }
  function drawOv() {
    const o = ov.ctx, W = ov.W, H = ov.H, M = model(); o.fillStyle = "#ffffff"; o.fillRect(0, 0, W, H);
    const S = [];
    for (let m = 0; m < 3; m++) S.push({ pts: data.filter((d) => d.mnI === m).map((d) => [d.ab, d.ra]).sort((a, b) => a[0] - b[0]), c: MNC[m], dots: 3.2, w: 1.2 });
    const mc = []; for (let i = 0; i <= 50; i++) { const sv = 10 ** (0 + i * 2.75 / 50); mc.push([sv, vesIdeal(M.r, M.h, sv)]); } S.push({ pts: mc, c: "#0f172a", w: 2 });
    const all = S.flatMap((s) => s.pts.map((p) => p[1])).filter((v) => v > 0), ya = Math.max(0.5, Math.min(...all) / 1.6), yb = Math.max(...all) * 1.6;
    const g1 = gplot(o, 0, 0, W - 70, H - 26, S, { xr: [1, 600], logx: true, logy: true, yr: [10 ** Math.floor(lg(ya)), 10 ** Math.ceil(lg(yb))], xt: [1, 10, 100], fs: 11, xl: "AB/2, м", yl: "ρa, Ом·м" });
    // давхаргын багана
    const bx = W - 62, bw = 26, top = g1.Y0, bot = g1.Y0 + g1.ph, ztot = Math.max(10, M.h.reduce((a, b) => a + b, 0) * 1.35), zy = (z) => top + (bot - top) * Math.sqrt(z / ztot);
    let z = 0; for (let i = 0; i < M.n; i++) { const z1 = i < M.n - 1 ? z + M.h[i] : ztot; o.fillStyle = rhoCol(M.r[i]); o.fillRect(bx, zy(z), bw, zy(z1) - zy(z)); o.strokeStyle = "#0f172a"; o.lineWidth = 1; o.strokeRect(bx, zy(z), bw, zy(z1) - zy(z));
      txt(o, nf(M.r[i]), bx + bw + 3, (zy(z) + zy(z1)) / 2 - 5, { f: F(9.5, 800), c: "#0f172a" }); if (i < M.n - 1) txt(o, nf(z1, 1) + "м", bx + bw + 3, zy(z1) - 1, { f: F(8.5, 700), c: "#64748b", b: "bottom" }); z = z1; }
    txt(o, "ρ, Ом·м", bx + bw / 2, top - 2, { f: F(9, 800), c: "#334155", a: "center", b: "bottom" });
    const r = res || {}; txt(o, `RMS ${nf(r.rms, 1)} %  · төрөл ${r.type || "—"}`, 8, H - 8, { f: F(11, 800), c: "#0f172a" });
    [["MN/2 0.5", 0], ["2", 1], ["10", 2]].forEach(([n, m], i) => { o.fillStyle = MNC[m]; o.beginPath(); o.arc(W - 180 + i * 46, H - 10, 3.5, 0, TAU); o.fill(); txt(o, n, W - 174 + i * 46, H - 9, { f: F(9.5, 700), c: "#334155" }); });
  }
  function placeLine() {
    const k = (DW / 2) / hw, L = Math.min(abVis * k, DW / 2 - 0.15), l = Math.max(MNL[mnI] * k, 0.16), y = (x) => dio.topY(x);
    const set = (e, x) => e.position.set(x, y(x), zL);
    set(eA, -L); set(eB, L); set(eM, -l); set(eN, l);
    const cy = y(0) + 0.03, cz = zL - 0.3;
    seg(cabA, -0.55, cy, cz - 0.05, -L, y(-L) + 0.03, zL); seg(cabB, 0.55, cy, cz - 0.05, L, y(L) + 0.03, zL); seg(cabM, -0.1, cy, cz, -l, y(-l) + 0.03, zL); seg(cabN, 0.1, cy, cz, l, y(l) + 0.03, zL);
    opA.g.position.set(-L - 0.18, y(-L - 0.18), zL + 0.12); opA.g.rotation.y = Math.PI / 2; opB.g.position.set(L + 0.18, y(L + 0.18), zL + 0.12); opB.g.rotation.y = -Math.PI / 2;
  }
  function screen(lines) { setS(meter.scr, lines); }
  function idleScreen() { const d = lastMeas; screen(d ? [`AB/2 ${nf(d.ab, 1)} м  MN/2 ${nf(d.mn, 1)}`, `I  ${nf(d.I, 1)} мА`, `ΔV ${d.dV.toFixed(d.dV < 1 ? 4 : 2)} мВ`, `ρa ${nf(d.ra, 1)} Ом·м`] : [`AB/2 ${ABL[abI]} м  MN/2 ${MNL[mnI]}`, `K = ${nf(vesK(ABL[abI], MNL[mnI], arr()), 1)} м`, "ХЭМЖИХЭД БЭЛЭН"]); }
  function startMeasure() {
    if (anim) { X.note("Өмнөх үйлдэл дуусахыг хүлээнэ үү", true); return false; }
    const d = measureAt(abI, mnI); if (d.err) { X.note(d.err, true); return false; }
    anim = { k: "inj", t: 0, d }; X.step(0); return true;
  }
  function finishMeasure(d) {
    nMeas++; data = data.filter((q) => !(q.ab === d.ab && q.mnI === d.mnI)); data.push(d); lastMeas = d;
    X.row([d.ab, d.mn, +d.K.toPrecision(5), +d.dV.toPrecision(4), d.I, +d.ra.toPrecision(4)]);
    if (d.lim) X.note(`Контакт муу: гүйдэл ${d.I} мА хүртэл хязгаарлагдав (R_k ≈ ${nf(contactR() / 1000, 1)} кОм) — электродыг усална`, true);
    if (d.dV < 0.5) X.note(`ΔV = ${d.dV.toFixed(3)} мВ < 0.5 мВ — дохио сул: MN-ийг томруулах эсвэл гүйдлийг өсгө`, true);
    const ns = new Set(data.map((q) => q.ab)).size; if (ns >= 3) X.step(1); if (ns >= 6) X.step(2);
    const abs = data.filter((q) => q.ab === d.ab); if (abs.length >= 2) X.step(3);
    analyze(); plotAll(); drawOv(); idleScreen(); faceDirty = true; X.sync();
    if (auto) autoNext();
  }
  let auto = false;
  function autoNext() {
    if (abI >= ABL.length - 1) { auto = false; X.note("Автомат зондолт дууслаа — муруйн төрлийг тодорхойлж загвар тааруулна уу"); X.act("auto", { on: false }); return; }
    const d = lastMeas; if (d && d.dV < 0.8 && mnI < 2 && ABL[abI] >= 3 * MNL[mnI + 1]) { mnI++; X.note(`ΔV бага → MN/2 = ${MNL[mnI]} м болгож давхардуулан хэмжинэ`); startMeasure(); return; }
    expand();
  }
  function expand() {
    if (anim) { X.note("Өмнөх үйлдэл дуусахыг хүлээнэ үү", true); return; }
    if (abI >= ABL.length - 1) { X.note("AB/2 = 500 м — хамгийн их зай", true); auto = false; return; }
    const from = ABL[abI]; abI++; X.setParam("ab", abI); anim = { k: "walk", t: 0, from, to: ABL[abI] };
  }
  function startInv() {
    if (data.length < 4) { X.note("Тааруулахад ≥ 4 хэмжилт хэрэгтэй", true); return; }
    const M = model(); inv = { it: 0, lam: 0.05, p: [...M.r.map(lg), ...M.h.map(lg)], n: M.n }; X.act("inv", { on: true });
  }
  function invStep() {
    const n = inv.n, A = arr(), f = (p) => { const r = p.slice(0, n).map((v) => 10 ** v), h = p.slice(n).map((v) => 10 ** v); return data.map((d) => lg(d.ra) - lg(vesRa(r, h, d.ab, A === "wen" ? 0 : d.mn, A))); };
    const lo = [...Array(n).fill(0), ...Array(n - 1).fill(-0.3)], hi = [...Array(n).fill(3.7), ...Array(n - 1).fill(2.3)];
    const st = lmStep(f, inv.p, inv.lam, lo, hi); inv.p = st.p; inv.lam = st.lam; inv.it++;
    inv.p.forEach((v, j) => X.setParam(j < n ? "r" + (j + 1) : "h" + (j - n + 1), +v.toFixed(3)));
    analyze(); plotAll(); drawOv(); faceDirty = true;
    if (inv.it >= 30 || (!st.ok && inv.it > 3) || (res.rms != null && res.rms < 0.6)) { inv = null; X.act("inv", { on: false }); finishInv(); }
  }
  function finishInv() {
    const r = analyze(), eq = equivRange(), M = r.M; X.step(4); X.step(5);
    const lay = M.r.map((rho, i) => `ρ<sub>${i + 1}</sub> = <b>${nf(rho)}</b> Ом·м${i < M.n - 1 ? `, h<sub>${i + 1}</sub> = <b>${nf(M.h[i], 1)}</b> м` : " (суурь)"} — ${vesLith(rho)}`).join("<br>");
    let eqs = "";
    if (eq) { const ok = eq.out.filter((q) => q.rms <= eq.base + 1.0); eqs = `<br><b>Эквивалент</b> (${eq.cond ? "дамжуулагч давхарга: S₂ = h₂/ρ₂ = " + nf(r.S, 3) + " См" : "эсэргүүцэлтэй давхарга: T₂ = h₂·ρ₂ = " + nf(r.T) + " Ом·м²"} тогтмол): ` + eq.out.map((q) => `ρ₂ = ${nf(q.r)}, h₂ = ${nf(q.h, 1)} м → RMS ${nf(q.rms, 1)} %`).join("; ") + (ok.length ? ` — ${ok.length} хувилбар бараг адил тохирно: зузааныг өрөмдлөгөөр баталгаажуулна.` : "."); }
    X.result(`Урвуу бодолт: RMS = <b>${nf(r.rms, 2)} %</b>, загварын муруйн төрөл <b>${r.type}</b> (хэмжсэн: ${r.otype}).<br>${lay}` + (r.aq ? `<br>Тайлал: уст давхаргын орой ≈ <b>${nf(r.aq.z, 1)} м</b>${r.aq.h ? `, зузаан ≈ ${nf(r.aq.h, 1)} м` : ""} (ρ = ${nf(r.aq.rho)} Ом·м).` : "<br>Тайлал: эсэргүүцэл буурсан (уст) давхарга тод илрээгүй.") + eqs);
  }
  const lsl = (k, n, v, lo = 0, hi = 3.7) => ({ k, n, u: "", min: lo, max: hi, step: 0.01, v, fmt: (x) => nf(10 ** x, 10 ** x < 10 ? 1 : 0) + " Ом·м" });
  const hsl = (k, n, v) => ({ k, n, u: "", min: -0.3, max: 2.3, step: 0.01, v, fmt: (x) => nf(10 ** x, 1) + " м" });
  const I = {
    title: "Цахилгаан хайгуул: Шлюмбержерийн босоо цахилгаан зондолт, давхаргат орчны тайлал",
    goal: "AB/2 зайг шатлан өсгөж ΔV, I хэмжилтээс <b>хуурмаг эсэргүүцэл ρ<sub>a</sub></b>-г тооцоолон хос логарифм муруй байгуулах; муруйн төрлийг (H, K, A, Q) таньж, 2–4 давхаргат загварыг муруйд тааруулан <b>давхаргын эсэргүүцэл, зузаан</b>-ыг тодорхойлох; эквивалентын зарчмыг ойлгож, уст давхаргын гүнийг тогтоох.",
    kit: ["Эсэргүүцлийн станц (ABEM SAS төрлийн, гүйдэл 1–500 мА)", "Ган электрод A, B, туйлшрахгүй электрод M, N", "Кабелийн ороомог 4 ш, алх", "Туузан метр", "Давстай ус (контакт сайжруулах)", "Хос лог цаас"],
    theory: "<p><b>Хуурмаг эсэргүүцэл:</b> ρ<sub>a</sub> = K·ΔV/I. Шлюмбержерийн байрлал: K = π·((AB/2)² − (MN/2)²)/MN; Веннер: K = 2π·a (AM = MN = NB = a). Нэгэн төрлийн орчинд ρ<sub>a</sub> = ρ; давхаргат орчинд ρ<sub>a</sub> нь гүйдэл хүрсэн гүний «жигнэсэн дундаж».</p>" +
      "<p><b>Давхаргат орчин:</b> ρ<sub>a</sub>(s) = s²·∫T(λ)·J<sub>1</sub>(λs)·λ dλ, эсэргүүцлийн хувиргалт T<sub>i</sub> = [T<sub>i+1</sub> + ρ<sub>i</sub>·tanh(λh<sub>i</sub>)]/[1 + T<sub>i+1</sub>·tanh(λh<sub>i</sub>)/ρ<sub>i</sub>], T<sub>n</sub> = ρ<sub>n</sub>. Интегралыг шугаман дижитал шүүлтүүрээр (Гош/Гуптасарма) бодно: ρ<sub>a</sub>(s) ≈ Σ w<sub>j</sub>·T(λ<sub>j</sub>/s) — энд 70 цэгийн шүүлтүүр, бодит MN-ийн нөлөөг ΔV-ийн интегралаар тооцно.</p>" +
      "<p><b>Муруйн төрөл:</b> H (ρ₁ &gt; ρ₂ &lt; ρ₃), K (ρ₁ &lt; ρ₂ &gt; ρ₃), A (өсөх), Q (буурах); 4 давхаргад KH, HA г.м. <b>Эквивалент:</b> нимгэн дамжуулагч давхаргыг зөвхөн дамжуулалт S = h/ρ, эсэргүүцэлтэйг T = h·ρ-ээр тодорхойлно; нимгэн завсрын давхарга «дарагдаж» алга болно. Судалгааны гүн ≈ AB/4–AB/6.</p>" +
      "<p>MN-ийг томруулахад муруйн хэсэг шилжинэ (электродын орчмын хажуугийн нэг төрөл бус байдал) — давхардуулан хэмжиж хэсгүүдийг холбоно. Тааруулалтын алдаа: RMS % = √(mean((lg ρ<sub>obs</sub> − lg ρ<sub>calc</sub>)²))·230.</p>" +
      "<p>Ердийн ρ (Ом·м): шавар 5–20, усаар ханасан элс/хайрга 30–150, хуурай хайрга 300–2000, хагаралтай чулуулаг 100–500, цул боржин &gt; 1000, давстай устай элс &lt; 10, цэвдэг 1000–10⁴.</p>",
    safety: "Гүйдлийн электродод 400 В хүртэл хүчдэл — хэмжилтийн үед A, B-д хүрэхгүй, дохиогоор ажиллах; аянгатай үед ажиллахгүй; кабелийг замаар татахдаа тэмдэг тавих.",
    steps: ["Төв цэгийг сонгож MN, AB шугамыг нэг чиглэлд татна", "AB/2 = 1.5 м-ээс эхлэн лог алхмаар (10-тад 6 цэг) өсгөж ΔV, I-г хэмжинэ", "ρa-г тооцож график дээр цэглэнэ", "ΔV хэт багасахад MN-ийг томруулж давхардуулан хэмжинэ", "Муруйн төрлийг тодорхойлж давхаргын загварыг тааруулна", "Геологийн тайлал хийж уст давхаргын гүнийг тогтооно"],
    params: [
      { k: "site", n: "Талбай", opts: Object.entries(SITES).map(([k, v]) => [k, v.n]), v: "gobi" },
      { k: "arr", n: "Байрлал", opts: [["sch", "Шлюмбержер"], ["wen", "Веннер (a = AB/3)"]], v: "sch" },
      { k: "ab", n: "AB/2", u: "", min: 0, max: ABL.length - 1, step: 1, v: 0, fmt: (i) => ABL[clamp(Math.round(i), 0, ABL.length - 1)] + " м" },
      { k: "mn", n: "MN/2", opts: MNL.map((v, i) => [String(i), v + " м"]), v: "0" },
      { k: "cur", n: "Гүйдэл I", u: "мА", min: 5, max: 500, step: 5, v: 50 },
      { k: "wet", n: "Электродын контакт", opts: [["dry", "хуурай"], ["wet", "усалсан"]], v: "dry" },
      { k: "nL", n: "Загварын давхаргын тоо", min: 2, max: 4, step: 1, v: 3 },
      lsl("r1", "ρ₁ (загвар)", 2), lsl("r2", "ρ₂", 2), lsl("r3", "ρ₃", 2), lsl("r4", "ρ₄", 2),
      hsl("h1", "h₁ (загвар)", 0.7), hsl("h2", "h₂", 1.3), hsl("h3", "h₃", 1.6),
    ],
    actions: [{ k: "meas", n: "Хэмжих (гүйдэл өгөх)", pri: true, icon: "play" }, { k: "exp", n: "AB-г дараагийн зай руу", icon: "play" }, { k: "mnup", n: "MN-ийг томруулах", icon: "play" }, { k: "auto", n: "Автомат зондолт", icon: "play" }, { k: "inv", n: "Автомат тааруулалт", icon: "play" }, { k: "rm", n: "Загварыг анхны болгох", icon: "reset" }],
    chart: { x: "lg(AB/2)  [AB/2, м]", y: "ρa, Ом·м (лог)", type: "both", logy: true, series: [{ n: "MN/2 = 0.5", c: MNC[0] }, { n: "MN/2 = 2", c: MNC[1] }, { n: "MN/2 = 10", c: MNC[2] }, { n: "Загвар", c: "#0f172a" }] },
    cols: ["AB/2, м", "MN/2, м", "K, м", "ΔV, мВ", "I, мА", "ρa, Ом·м"],
    view: { pos: [-1.3, 7.6, 17.6], target: [-1.5, 1.3, -0.6] },
    reset() {
      abI = 0; mnI = 0; data = []; nMeas = 0; anim = null; inv = null; auto = false; lastMeas = null; abVis = ABL[0]; hw = halfW(ABL[0]);
      X.setParam("ab", 0); X.setParam("mn", "0"); I.onParam("rm"); X.plotClear(); X.result(null); X.act("auto", { on: false }); X.act("inv", { on: false });
      analyze(); plotAll(); drawOv(); placeLine(); idleScreen(); drawFace();
    },
    onParam(k) {
      if (k === "site") { const s = site(); const cc = dio.top.geometry.attributes.color, c0 = X.col(s.top), c1 = X.col(s.top2), r = rng(5), cl = new T.Color(); for (let i = 0; i < cc.count; i++) { cl.copy(c0).lerp(c1, r() * 0.8); cc.setXYZ(i, cl.r, cl.g, cl.b); } cc.needsUpdate = true; I.reset(); X.clearRows(); return; }
      if (k === "rm") { // загварын эхний таамаг: нэгэн төрлийн ойролцоо
        const n = +X.p.nL; ["r1", "r2", "r3", "r4"].forEach((q, i) => X.setParam(q, 2)); X.setParam("h1", 0.5); X.setParam("h2", 1.1); X.setParam("h3", 1.5); analyze(); plotAll(); drawOv(); faceDirty = true; return n; }
      if (k === "ab") { if (anim) { X.setParam("ab", abI); return; } const ni = clamp(Math.round(+X.p.ab), 0, ABL.length - 1); if (ni !== abI) { const from = ABL[abI]; abI = ni; anim = { k: "walk", t: 0, from, to: ABL[abI] }; } return; }
      if (k === "mn") { mnI = clamp(+X.p.mn | 0, 0, 2); faceDirty = true; placeLine(); idleScreen(); return; }
      if (k === "arr") { data = []; X.clearRows(); X.plotClear(); analyze(); plotAll(); drawOv(); idleScreen(); return; }
      if (/^[rh]\d$|^nL$/.test(k)) { analyze(); plotAll(); drawOv(); faceDirty = true; }
      if (k === "cur" || k === "wet") idleScreen();
    },
    onAction(k) {
      if (k === "meas") startMeasure();
      else if (k === "exp") expand();
      else if (k === "mnup") { if (anim) return; if (mnI >= 2) { X.note("MN/2 = 10 м — хамгийн их", true); return; } if (ABL[abI] < 3 * MNL[mnI + 1]) { X.note(`MN/2 = ${MNL[mnI + 1]} м-д AB/2 ≥ ${3 * MNL[mnI + 1]} м хэрэгтэй`, true); return; } mnI++; X.setParam("mn", String(mnI)); placeLine(); startMeasure(); }
      else if (k === "auto") { auto = !auto; X.act("auto", { on: auto }); if (auto && !anim) { if (!data.some((d) => d.ab === ABL[abI])) startMeasure(); else autoNext(); } }
      else if (k === "inv") { if (inv) { inv = null; X.act("inv", { on: false }); finishInv(); } else startInv(); }
      else if (k === "rm") I.onParam("rm");
    },
    tick(dt, t) {
      if (anim) {
        anim.t += dt;
        if (anim.k === "walk") { const u = clamp(anim.t / 0.9, 0, 1); abVis = 10 ** lerp(lg(anim.from), lg(anim.to), ease(u)); opA.walk(t * 12); opB.walk(t * 12 + 1); faceDirty = true; placeLine();
          if (u >= 1) { hwFrom = hw; hwTo = halfW(anim.to); anim = { k: "zoom", t: 0 }; opA.walk(0, 0); opB.walk(0, 0); } }
        else if (anim.k === "zoom") { const u = clamp(anim.t / 0.7, 0, 1); hw = 10 ** lerp(lg(hwFrom), lg(hwTo), ease(u)); placeLine(); faceDirty = true; if (u >= 1) { anim = null; if (!startMeasure()) { if (auto) { auto = false; X.act("auto", { on: false }); } } } }
        else if (anim.k === "inj") { flow += dt; const u = anim.t / 1.3; [opA, opB].forEach((op) => (op.arms[1].rotation.x = -1.2 + Math.sin(Math.min(u, 0.5) * 6 * Math.PI) * 0.5));
          if (gT(dt)) { faceDirty = true; screen(["ГҮЙДЭЛ ӨГЧ БАЙНА…", `I → ${nf(anim.d.I, 1)} мА`, `стек ${Math.min(4, 1 + Math.floor(u * 4))}/4`]); }
          if (u >= 1) { const d = anim.d; anim = null; [opA, opB].forEach((op) => (op.arms[1].rotation.x = 0)); finishMeasure(d); } }
      }
      if (inv && gI(dt)) invStep();
      if (faceDirty && gF(dt)) drawFace();
      ms.material = anim && anim.k === "inj" ? glowM : darkM;
      setL(lbS, `AB/2 = ${nf(abVis, abVis < 10 ? 1 : 0)} м · MN/2 = ${MNL[mnI]} м`);
    },
    read() {
      const d = lastMeas, r = res || {}, M = model();
      return [["K", d ? nf(d.K, 1) : nf(vesK(ABL[abI], MNL[mnI], arr()), 1), "м"], ["ΔV", d ? d.dV.toFixed(d.dV < 1 ? 4 : 2) : "—", "мВ"], ["I", d ? nf(d.I, 1) : "—", "мА"], ["ρa", d ? nf(d.ra, 1) : "—", "Ом·м"],
        ["Дохионы чанар", d ? (d.dV < 0.5 ? "⚠ ΔV < 0.5 мВ (" + d.q + ")" : "сайн") : "—"], ["Муруйн төрөл", `${r.otype || "—"} / загвар ${r.type || "—"}`],
        ["Загвар ρ", M.r.map((v) => nf(v)).join(" / "), "Ом·м"], ["Загвар h", M.h.map((v) => nf(v, 1)).join(" / "), "м"], ["RMS", nf(r.rms, 2), "%"],
        ["S₂ / T₂", r.S != null ? `${nf(r.S, 3)} См / ${nf(r.T)} Ом·м²` : "—"], ["Уст давхаргын орой", r.aq ? nf(r.aq.z, 1) : "—", r.aq ? "м" : ""]];
    },
    busy: () => !!anim || !!inv || auto,
    snap: () => ({ abI, mnI, nMeas, data }),
    load(s) { if (!s) return; abI = clamp(s.abI | 0, 0, ABL.length - 1); mnI = clamp(s.mnI | 0, 0, 2); nMeas = s.nMeas | 0; data = Array.isArray(s.data) ? s.data.filter((d) => d && d.ab > 0 && d.ra > 0) : []; lastMeas = data[data.length - 1] || null; abVis = ABL[abI]; hw = halfW(abVis); analyze(); plotAll(); drawOv(); placeLine(); idleScreen(); faceDirty = true; },
  };
  const gT = gate(8), gI = gate(8), gF = gate(12);
  const glowM = X.mat("#7dffb2", { e: "#7dffb2", ei: 1.2 }), darkM = ms.material;
  shadow(meter.g); shadow(reelF);
  return I;
};

/* ======================= mag — Соронзон хайгуул (протон соронзон хэмжүүр) ======================= */
// Биетийн бүрэн векторын аномали ΔT (нТл): профайл соронзон меридианы дагуу (x — хойд зүг), z — доош; t̂ = (cos I, sin I)
// бөмбөрцөг: ΔT = κ·F·V·(3c² − 1)/(4π r³);  2D шугаман диполь (хэвтээ цилиндр, дайк/контактын нүд): ΔT = κ·F·A·(2c² − 1)/(2π r²), c = t̂·r̂
function magBody(sh, p, xs, hs, inc, F) {
  const tx = Math.cos(inc), tz = Math.sin(inc), n = xs.length, out = new Float64Array(n), k = p.k, z = p.z, R = p.R, x0 = p.x;
  const add2 = (cx, cz, A) => { for (let i = 0; i < n; i++) { const dx = xs[i] - cx, dz = -hs - cz, r2 = dx * dx + dz * dz, c = (tx * dx + tz * dz) / Math.sqrt(r2); out[i] += k * F * A * (2 * c * c - 1) / (TAU * r2); } };
  if (sh === "sph") { const V = 4 / 3 * Math.PI * R ** 3; for (let i = 0; i < n; i++) { const dx = xs[i] - x0, dz = -hs - z, r = Math.hypot(dx, dz), c = (tx * dx + tz * dz) / r; out[i] = k * F * V * (3 * c * c - 1) / (2 * TAU * r ** 3); } }
  else if (sh === "cyl") add2(x0, z, Math.PI * R * R);
  else if (sh === "dyke") { const nw = 6, w = Math.max(R, 0.2); let zz = z, dz = Math.max(0.5, Math.min(w / 2, z / 3)); while (zz < z + 600) { for (let q = 0; q < nw; q++) add2(x0 - w / 2 + (q + 0.5) * w / nw, zz + dz / 2, w / nw * dz); zz += dz; dz *= 1.25; } }
  else if (sh === "cont") { const th = Math.max(R, 1), nz = 8; let xx = x0, dx = Math.max(0.5, z / 4); while (xx < x0 + 6000) { for (let q = 0; q < nz; q++) add2(xx + dx / 2, z + (q + 0.5) * th / nz, dx * th / nz); xx += dx; dx *= 1.22; } }
  return out;
}
GP.mag = (X) => {
  const TG = {
    sph: { n: "Магнетитын биет (бөмбөрцөг)", sh: "sph", x: 0.56, z: 35, R: 14, k: 0.25, c: "#1f2937", g: "Магнетит-скарны биет (κ ≈ 0.25 SI)" },
    dyke: { n: "Босоо дайк (долерит)", sh: "dyke", x: 0.5, z: 12, R: 18, k: 0.06, c: "#334155", g: "Долеритын дайк (κ ≈ 0.06 SI)" },
    cont: { n: "Базальтын контакт", sh: "cont", x: 0.45, z: 8, R: 60, k: 0.035, c: "#3f3f46", g: "Базальтын бүрхэвч (κ ≈ 0.035 SI)" },
    pipe: { n: "Булсан ган хоолой", sh: "cyl", x: 0.62, z: 1.5, R: 0.25, k: 3, c: "#64748b", g: "Ган хоолой Ø0.5 м (үйлчлэх κ ≈ 3)" },
    unk: { n: "Үл мэдэгдэх (нууц биет)", sh: "sph", x: 0.37, z: 70, R: 28, k: 0.12, c: "#475569", g: "?", hidden: true },
  };
  const SHN = { sph: "бөмбөрцөг", dyke: "босоо дайк", cont: "контакт (хавтан)", cyl: "хэвтээ цилиндр (2D)" };
  const tg = () => TG[X.p.tgt] || TG.sph;
  const F0 = 58420, GRAD = 3.2e-3; // нТл (суурийн IGRF — жишээ), нТл/м хойд зүг рүү өсөх
  const DW = 15, DH = 3.0, XL = 13; // XL — шугамын дм урт
  const dio = diorama(X, { w: DW, h: DH, d: 3.0, z: -1.75, px: 2048, top: "#a99c6c", top2: "#93885a", seed: 9 });
  X.tag(dio.face, "Зүсэлт: соронзлогдсон биет, индукцийн соронзон орны шугам, дэлхийн орны чиглэл (I)");
  const zL = dio.z0 + 0.3;
  /* ---- 3D ---- */
  const op = person(X, { s: 0.5, c: "#2563eb" }); X.add(op.g);
  const staffG = new T.Group(); op.g.add(staffG); staffG.position.set(0.16 * 0.5 + 0.08, 0, 0.08);
  const staff = rod(X, 0.012, "#e5e7eb", { m: 0.2 }); staffG.add(staff);
  const bottle = X.cyl(0.04, 0.04, 0.13, "#f8fafc", { seg: 14 }); staffG.add(bottle);
  const cons = X.box(0.16, 0.1, 0.05, "#f59e0b"); cons.position.set(0, 0.62, 0.12); op.g.add(cons);
  X.tag(op.g, "Хэмжигч: мэдрэгч (протон сав) шонгийн оройд, консол цээжинд — төмөр эд зүйлгүй");
  const base = new T.Group(); X.add(base, -7.05, dio.topY(-7.05), zL - 0.9);
  [0, 1, 2].forEach((i) => { const a = i / 3 * TAU, lgm = rod(X, 0.01, "#9ca3af", { m: 0.6 }); seg(lgm, Math.cos(a) * 0.22, 0, Math.sin(a) * 0.22, 0, 0.62, 0); base.add(lgm); });
  const bS = X.cyl(0.04, 0.04, 0.13, "#f8fafc", { seg: 14 }); bS.position.y = 0.62; base.add(bS);
  const bBox = X.box(0.2, 0.12, 0.14, "#f59e0b"); bBox.position.set(0.25, 0, 0.1); base.add(bBox);
  X.tag(base, "Суурь станц: хоёр дахь соронзон хэмжүүр аномалигүй газар минут тутам T бичнэ");
  const fence = new T.Group(); X.add(fence); const posts = [];
  for (let i = 0; i < 7; i++) { const p = X.cyl(0.018, 0.018, 0.4, "#6b7280", { m: 0.7, r: 0.4, seg: 8 }); p.position.set(0, 0, -1.3 + i * 0.42); fence.add(p); posts.push(p); }
  [0.16, 0.32].forEach((y) => { const w = rod(X, 0.005, "#9ca3af", { m: 0.8 }); seg(w, 0, y, -1.3, 0, y, -1.3 + 6 * 0.42); fence.add(w); });
  X.tag(fence, "Ган утсан хашаа — профайлыг огтолно (хиймэл саад: ±10–500 нТл)");
  const car = new T.Group(); X.add(car);
  { const b = X.rbox(0.7, 0.22, 0.34, 0.05, "#b91c1c"); b.position.y = 0.06; car.add(b); const cb = X.rbox(0.36, 0.16, 0.3, 0.04, "#e5e7eb"); cb.position.set(-0.08, 0.27, 0); car.add(cb);
    [[-0.22, -0.17], [0.22, -0.17], [-0.22, 0.17], [0.22, 0.17]].forEach(([x, z]) => { const w = X.cyl(0.07, 0.07, 0.05, "#111827", { seg: 12 }); w.rotation.x = Math.PI / 2; w.position.set(x, 0.07, z); car.add(w); }); }
  X.tag(car, "Автомашин (≈ 1 т ган) — 5–10 м-т хэдэн арван нТл гажилт өгнө");
  const SG = new T.CylinderGeometry(0.012, 0.012, 0.22, 6); SG.translate(0, 0.11, 0);
  const NST = 101, stakes = new T.InstancedMesh(SG, new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 }), NST); X.add(stakes);
  X.tag(stakes, "Профайлын пикетийн шон (тэмдэглэсэн)");
  const cW = X.col("#f8fafc"), cR = X.col("#dc2626"), _m = new T.Matrix4();
  // бодит хэмжээтэй консол, мэдрэгч
  const con = instrument(X, { w: 2.5, h: 1.2, d: 1.5, color: "#f59e0b", label: "ПРОТОН СОРОНЗОН ХЭМЖҮҮР", spx: 400, keys: 4 }); X.add(con.g, 5.6, 0, 2.15, -0.35);
  X.tag(con.g, "Протон прецессийн соронзон хэмжүүрийн консол (0.1 нТл): прецессийн давтамж f → T = 23.4874·f");
  const sens = new T.Group(); X.add(sens, 3.3, 0.36, 2.55, 0.25);
  { const b = X.cyl(0.34, 0.34, 1.5, "#f8fafc", { seg: 28, r: 0.4 }); b.rotation.z = Math.PI / 2; b.position.x = 0.75; sens.add(b); const cp = X.cyl(0.36, 0.36, 0.2, "#111827", { seg: 28 }); cp.rotation.z = Math.PI / 2; cp.position.x = 0.74; sens.add(cp);
    const cb = X.tube([[1.5, 0, 0], [2.0, -0.2, 0.2], [2.3, 0.1, -0.2]], 0.04, "#111827", { seg: 16 }); sens.add(cb); }
  X.tag(sens, "Мэдрэгч: керосин/усаар дүүргэсэн сав, ороомог — протоны прецесс (Ларморын давтамж ≈ 2.5 кГц)");
  const bc = instrument(X, { w: 1.9, h: 1.0, d: 1.3, color: "#fbbf24", label: "СУУРЬ СТАНЦ", spx: 320, keys: 2, handle: false }); X.add(bc.g, -6.0, 0, 2.2, 0.35);
  X.tag(bc.g, "Суурь станцын бүртгэгч — хоногийн вариацыг минут тутам бичнэ");
  const lbOp = X.label("", [0, 0, 0], { cls: "big" }), lbB = X.label("Суурь", base), lbF = X.label("Хашаа", [0, 0, 0]);
  const ov = X.overlay({ title: "ΔT профайл ба суурь станцын бичлэг", w: 330, h: 262 });

  /* ---- тооцоо ---- */
  let stns = [], nx = 0, st = 0, tNow = 540, anim = null, corrected = false, fit = null, res = null, baseChecks = [], walkX = 0, faceDirty = true, auto = false;
  const len = () => +X.p.len, dx = () => +X.p.dx, hs = () => +X.p.hs, inc = () => +X.p.inc * D2R;
  const xd = (x) => -XL / 2 + x / len() * XL;
  const actv = () => X.p.act || "calm";
  const diur = (() => { const cache = {}; return (tm) => { // tm — минут (00:00-ээс); суурь дахь T-ийн өөрчлөлт, нТл
    const a = actv(), key = a; if (!cache[key]) { const r = rng(hsh(a === "storm" ? 3 : a === "act" ? 2 : 1, 99)); cache[key] = Array.from({ length: 8 }, () => ({ p: (a === "storm" ? 4 : 12) + r() * (a === "storm" ? 14 : 40), ph: r() * TAU, a: r() })); }
    const th = tm / 60, A = a === "calm" ? 22 : a === "act" ? 48 : 60, W = cache[key];
    let v = -A * Math.exp(-(((th - 11.8) / 3.4) ** 2)) + 0.22 * A * Math.sin(TAU * (th - 6) / 24);
    const fa = a === "calm" ? 0.6 : a === "act" ? 6 : 38; for (const w of W) v += fa * (0.4 + 0.6 * w.a) * Math.sin(TAU * tm / w.p + w.ph) / 2.2;
    if (a === "storm") { v += 38 / (1 + Math.exp(-(th - 10.4) * 25)); const q = Math.max(0, th - 10.7); v -= 175 * (1 - Math.exp(-q / 0.5)) * Math.exp(-q / 7); }
    return v; }; })();
  const igrf = (x) => F0 + GRAD * x;
  function truthAt(xs) { const t = tg(), L0 = len(); return magBody(t.sh, { x: t.x * L0, z: t.z, R: t.R, k: t.k }, xs, hs(), inc(), F0); }
  function cultAt(x) {
    if (!X.p.cult) return 0; const L0 = len(), xf = 0.24 * L0, xc = 0.8 * L0, tx = Math.cos(inc()), tz = Math.sin(inc());
    let v = 0; { const ddx = x - xf, dz = -hs() - 0.3, r2 = ddx * ddx + dz * dz, c = (tx * ddx + tz * dz) / Math.sqrt(r2); v += 260 * (2 * c * c - 1) / r2; } // хашаа: 2D, A·κ·F/2π ≈ 260 нТл·м²
    { const ddx = x - xc, dy = 7, dz = -hs() - (-0.6), r = Math.sqrt(ddx * ddx + dy * dy + dz * dz), c = (tx * ddx + tz * dz) / r; v += 4.2e4 * (3 * c * c - 1) / (r ** 3); } // машин: 3D диполь
    return v;
  }
  const modelP = () => ({ sh: X.p.msh || "sph", x: +X.p.mx * len(), z: 10 ** +X.p.mz, R: 10 ** +X.p.mr, k: 10 ** +X.p.mk });
  function modelAt(xs) { const m = modelP(); return magBody(m.sh, m, xs, hs(), inc(), F0); }
  function stationList() { const L0 = len(), d = dx(), n = Math.min(Math.floor(L0 / d) + 1, 501); return Array.from({ length: n }, (_, i) => i * d); }
  function rebuild() {
    const xs = stationList(), L0 = len(), step = Math.max(1, Math.ceil(xs.length / NST)); let j = 0;
    for (let i = 0; i < xs.length && j < NST; i += step, j++) { const x = xd(xs[i]); _m.makeTranslation(x, dio.topY(x), zL + 0.18); stakes.setMatrixAt(j, _m); stakes.setColorAt(j, cW); }
    stakes.count = j; stakes.instanceMatrix.needsUpdate = true; if (stakes.instanceColor) stakes.instanceColor.needsUpdate = true;
    const xf = xd(0.24 * L0), xc = xd(0.88 * L0); fence.position.set(xf, dio.topY(xf), dio.z0 - 0.05); car.position.set(xc, dio.topY(xc), dio.z0 - 1.0); fence.visible = car.visible = !!X.p.cult;
    lbF.pos[0] = xf; lbF.pos[1] = dio.topY(xf) + 0.6; lbF.pos[2] = dio.z0 - 1.2; lbF.show(!!X.p.cult);
    staff.scale.y = hs() * 0.5; bottle.position.y = hs() * 0.5; faceDirty = true;
  }
  function colorStakes() { const xs = stationList(), step = Math.max(1, Math.ceil(xs.length / NST)); for (let j = 0; j < stakes.count; j++) stakes.setColorAt(j, j * step < st ? cR : cW); if (stakes.instanceColor) stakes.instanceColor.needsUpdate = true; }
  function measureNext() {
    const xs = stationList(); if (st >= xs.length) { X.note("Профайлын бүх пикетийг хэмжлээ — суурь цэгт буцна уу", true); return false; }
    const x = xs[st], dt = (st ? dx() / 50 : 0) + 1; const t1 = tNow + dt;
    const r = rng(hsh(77, st, x, actv() === "storm" ? 3 : 1, hs())), b = truthAt([x])[0], T1 = igrf(x) + b + diur(t1) + cultAt(x) + 0.35 * gss(r);
    const Tb = F0 + diur(t1) + 0.15 * gss(r);
    anim = { k: "walk", t: 0, from: walkX, to: x, rec: { x, t: t1, T: T1, Tb } }; return true;
  }
  const hhmm = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(Math.floor(m % 60)).padStart(2, "0")}`;
  function finishStation(rec) {
    stns.push(rec); st++; tNow = rec.t; X.row([rec.x, hhmm(rec.t), +rec.T.toFixed(1), +rec.Tb.toFixed(1), +(rec.T - igrf(rec.x) - (corrected && X.p.dc ? rec.Tb - F0 : 0)).toFixed(1)]);
    if (stns.length >= 5) X.step(1); colorStakes(); analyze(); plotAll(); drawOv(); faceDirty = true; X.sync();
  }
  function series() {
    const dc = corrected && X.p.dc, t0b = baseChecks.length ? 0 : 0;
    return stns.map((s) => ({ x: s.x, raw: s.T - igrf(s.x), cor: s.T - (dc ? s.Tb - F0 + t0b : 0) - igrf(s.x) }));
  }
  function analyze() {
    const S = series(), y = S.map((s) => s.cor); if (S.length < 5) { res = { n: S.length }; return res; }
    let iM = 0, im = 0; y.forEach((v, i) => { if (v > y[iM]) iM = i; if (v < y[im]) im = i; });
    const p2p = y[iM] - y[im], bg = median(y), half = bg + (y[iM] - bg) / 2;
    let a = iM, b = iM; while (a > 0 && y[a] > half) a--; while (b < y.length - 1 && y[b] > half) b++;
    const xh = (b > a) ? (lin(S[a].x, y[a], S[a + 1]?.x, y[a + 1], half) !== null && lin(S[b - 1].x, y[b - 1], S[b].x, y[b], half) !== null ? (lin(S[b - 1].x, y[b - 1], S[b].x, y[b], half) - lin(S[a].x, y[a], S[a + 1].x, y[a + 1], half)) / 2 : null) : null;
    // Петерсийн хагас налуу: хамгийн их налуугийн хагас болох хоёр цэгийн зай d, z ≈ d/1.6
    const g = []; for (let i = 1; i < S.length; i++) g.push([(S[i].x + S[i - 1].x) / 2, (y[i] - y[i - 1]) / (S[i].x - S[i - 1].x)]);
    let ig = 0; g.forEach((q, i) => { if (Math.abs(q[1]) > Math.abs(g[ig][1])) ig = i; }); const gh = Math.abs(g[ig][1]) / 2;
    let ga = ig, gb = ig; while (ga > 0 && Math.abs(g[ga][1]) > gh) ga--; while (gb < g.length - 1 && Math.abs(g[gb][1]) > gh) gb++;
    const dP = g[gb][0] - g[ga][0];
    const mm = modelAt(S.map((s) => s.x)), mis = Math.sqrt(y.reduce((acc, v, i) => acc + (v - mm[i]) ** 2, 0) / y.length);
    const mp = modelP(), kv = mp.k * (mp.sh === "sph" ? 4 / 3 * Math.PI * mp.R ** 3 : mp.sh === "cyl" ? Math.PI * mp.R ** 2 : mp.R * 400);
    res = { n: S.length, p2p, xmax: S[iM].x, xmin: S[im].x, amp: y[iM] - bg, xh, zH: xh != null ? 2 * xh : null, zP: dP > 0 ? dP / 1.6 : null, mis, kv, bg };
    return res;
  }
  function median(a) { const s = a.slice().sort((p, q) => p - q); return s[s.length >> 1]; }
  function lin(x1, y1, x2, y2, yv) { if (x2 == null || !Number.isFinite(y2) || y1 === y2) return x1; return x1 + (yv - y1) * (x2 - x1) / (y2 - y1); }
  function plotAll() {
    const S = series(); X.plotSet(0, S.map((s) => [s.x, +s.raw.toFixed(1)])); X.plotSet(1, corrected ? S.map((s) => [s.x, +s.cor.toFixed(1)]) : []);
    const xs = stationList(), step = Math.max(1, Math.ceil(xs.length / 160)), xm = xs.filter((_, i) => i % step === 0), mm = modelAt(xm); X.plotSet(2, xm.map((x, i) => [x, +mm[i].toFixed(1)]));
  }
  function drawOv() {
    const o = ov.ctx, W = ov.W, H = ov.H, S = series(); o.fillStyle = "#ffffff"; o.fillRect(0, 0, W, H);
    const xs = stationList(), step = Math.max(1, Math.ceil(xs.length / 120)), xm = xs.filter((_, i) => i % step === 0), mm = modelAt(xm);
    gplot(o, 0, 0, W, 168, [{ pts: S.map((s) => [s.x, s.raw]), c: "#94a3b8", w: 1.5, dots: 1.8 }, { pts: corrected ? S.map((s) => [s.x, s.cor]) : [], c: "#2563eb", w: 2, dots: 2 }, { pts: xm.map((x, i) => [x, mm[i]]), c: "#0f172a", w: 1.6, dash: [5, 3] }],
      { xr: [0, len()], fs: 10.5, xl: "пикет, м (өмнөөс → хойш)", yl: "ΔT, нТл", lines: [{ y: 0, c: "#64748b" }] });
    const tt = []; for (let m = 540; m <= Math.max(600, tNow + 10); m += 2) tt.push([m / 60, diur(m)]);
    gplot(o, 0, 170, W, H - 170, [{ pts: tt, c: "#b45309", w: 1.6 }, { pts: stns.map((s) => [s.t / 60, s.Tb - F0]), c: "#dc2626", w: 0, line: false, dots: 2 }], { fs: 10, xl: "цаг (суурь станц)", yl: "δT, нТл", t: 6, b: 24 });
  }
  function drawFace() {
    const c = dio.c, W = dio.CW, H = dio.CH, t = tg(), L0 = len(), k = XL / L0, pxm = W / DW * k, depth = dio.HC / k, X0 = dio.px(xd(0));
    const zy = (z) => H - (DH - z * k) / dio.HC * H, xp = (x) => X0 + x * pxm;
    c.fillStyle = "#8c7558"; c.fillRect(0, 0, W, H);
    const pr = rng(4); for (let q = 0; q < 2600; q++) { c.fillStyle = q % 3 ? "rgba(0,0,0,.07)" : "rgba(255,255,255,.08)"; c.fillRect(pr() * W, pr() * H, 3, 3); }
    c.fillStyle = "#a08a68"; c.fillRect(0, 0, W, zy(Math.min(depth, 6 + 0.02 * L0)));
    // биет
    const I0 = inc(), mx = Math.cos(I0), mz = Math.sin(I0);
    const showB = !t.hidden;
    if (showB) {
      c.fillStyle = t.c; c.strokeStyle = "#0f172a"; c.lineWidth = 3;
      if (t.sh === "sph" || t.sh === "cyl") { const r = Math.max(t.R * pxm, 9); c.beginPath(); c.arc(xp(t.x * L0), zy(t.z), r, 0, TAU); c.fill(); c.stroke(); }
      else if (t.sh === "dyke") { const w = Math.max(t.R * pxm, 8); c.fillRect(xp(t.x * L0) - w / 2, zy(t.z), w, H); }
      else { c.fillRect(xp(t.x * L0), zy(t.z), W, Math.max(6, t.R * k / dio.HC * H)); }
      txt(c, t.g, xp(t.x * L0) + Math.max(t.R * pxm, 9) + 14, Math.min(H - 26, zy(t.z) + 4), { f: F(24, 800), c: "#f8fafc", halo: "rgba(0,0,0,.55)", hw: 5 });
      // индукцийн диполийн хүчний шугамууд (бөмбөрцөг/цилиндр): r = L·sin²θ, тэнхлэг t̂
      if (t.sh === "sph" || t.sh === "cyl") { c.strokeStyle = "rgba(253,224,71,.75)"; c.lineWidth = 2.2; const cx = xp(t.x * L0), cy = zy(t.z), R0 = Math.max(t.R * pxm, 9);
        for (const Lf of [1.8, 2.8, 4.2, 6.2]) for (const sd of [1, -1]) { c.beginPath(); let first = true; for (let q = 4; q <= 176; q += 4) { const th = q * D2R, r = R0 * Lf * Math.sin(th) ** 2, ax = r * Math.cos(th), ay = sd * r * Math.sin(th); const X1 = cx + ax * mx - ay * mz, Y1 = cy + ax * mz + ay * mx; if (first) { c.moveTo(X1, Y1); first = false; } else c.lineTo(X1, Y1); } c.stroke(); } }
      else { c.fillStyle = "rgba(253,224,71,.9)"; for (let q = 0; q < 6; q++) { const ax = (t.sh === "dyke" ? xp(t.x * L0) : xp(t.x * L0) + 60 + q * 150), ay = zy(t.z) + 30 + q * (t.sh === "dyke" ? 46 : 0) + (t.sh === "cont" ? 14 : 0); if (ay > H - 10) continue; arrowC(c, ax - 22 * mx, ay - 22 * mz, ax + 22 * mx, ay + 22 * mz, "#fde047"); } }
    } else txt(c, "Үл мэдэгдэх биет — ΔT-ээр гүн, хэмжээг тодорхойлно", W * 0.3, H * 0.55, { f: F(26, 800), c: "#f8fafc", halo: "rgba(0,0,0,.45)" });
    // загвар (тасархай)
    const m = modelP(); c.setLineDash([14, 9]); c.strokeStyle = "#f8fafc"; c.lineWidth = 3;
    if (m.sh === "sph" || m.sh === "cyl") { c.beginPath(); c.arc(xp(m.x), zy(m.z), Math.max(m.R * pxm, 7), 0, TAU); c.stroke(); }
    else if (m.sh === "dyke") c.strokeRect(xp(m.x) - Math.max(m.R * pxm, 6) / 2, zy(m.z), Math.max(m.R * pxm, 6), H);
    else c.strokeRect(xp(m.x), zy(m.z), W, Math.max(5, m.R * k / dio.HC * H));
    c.setLineDash([]); txt(c, "загвар", xp(m.x), zy(m.z) - Math.max(m.R * pxm, 7) - 14, { f: F(20, 800), c: "#f8fafc", a: "center", halo: "rgba(0,0,0,.45)" });
    // дэлхийн орон
    const ex = W - 170, ey = 80; c.fillStyle = "rgba(15,23,42,.6)"; rr(c, ex - 70, ey - 52, 230, 124, 12); c.fill();
    arrowC(c, ex - 40 * mx, ey - 40 * mz, ex + 40 * mx, ey + 40 * mz, "#38bdf8"); txt(c, `T  (I = ${nf(+X.p.inc, 0)}°)`, ex + 30, ey - 30, { f: F(20, 800), c: "#e0f2fe" }); txt(c, "хойд →", ex + 24, ey + 50, { f: F(18, 700), c: "#cbd5e1" });
    // шкал
    c.fillStyle = "rgba(15,23,42,.72)"; c.fillRect(0, 0, 92, H);
    for (const v of ticks(0, depth, 5)) { const y = zy(v); if (y < 8 || y > H - 4) continue; c.fillStyle = "#e2e8f0"; c.fillRect(70, y - 1, 22, 2); txt(c, `${v}`, 64, y, { f: F(19, 700), c: "#e2e8f0", a: "right" }); }
    txt(c, "гүн, м", 46, 16, { f: F(16, 800), c: "#fde68a", a: "center" });
    const sb = [5, 10, 20, 50, 100, 200].find((v) => v * pxm > 160) || 200; c.fillStyle = "#f8fafc"; c.fillRect(W - 40 - sb * pxm, H - 26, sb * pxm, 8); txt(c, `${sb} м`, W - 40 - sb * pxm / 2, H - 42, { f: F(20, 800), c: "#f8fafc", a: "center", halo: "rgba(0,0,0,.4)" });
    dio.refresh(); faceDirty = false;
  }
  function arrowC(c, x1, y1, x2, y2, col) { c.strokeStyle = col; c.fillStyle = col; c.lineWidth = 5; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); const a = Math.atan2(y2 - y1, x2 - x1); c.beginPath(); c.moveTo(x2, y2); c.lineTo(x2 - 16 * Math.cos(a - 0.45), y2 - 16 * Math.sin(a - 0.45)); c.lineTo(x2 - 16 * Math.cos(a + 0.45), y2 - 16 * Math.sin(a + 0.45)); c.closePath(); c.fill(); }
  function scr() {
    const s = stns[stns.length - 1];
    if (anim && anim.k === "read") { const f = anim.rec.T / 23.4874; setS(con.scr, ["ПОЛЯРИЗАЦ…", `f = ${nf(f, 1)} Гц`, `пикет ${anim.rec.x} м`]); }
    else setS(con.scr, s ? [`T ${s.T.toFixed(1)} нТл`, `f ${(s.T / 23.4874).toFixed(2)} Гц`, `${hhmm(s.t)}  x=${s.x} м`] : ["T ----- нТл", `I = ${nf(+X.p.inc, 0)}°`, "ПИКЕТ 0"]);
    setS(bc.scr, [`${hhmm(tNow)}`, `${(F0 + diur(tNow)).toFixed(1)}`]);
  }
  function startFit() { if (stns.length < 8) { X.note("Загвар тааруулахад ≥ 8 пикет хэрэгтэй", true); return; } if (!corrected) X.note("Засваргүй өгөгдөлд тааруулж байна — хоногийн вариац аномали шиг харагдана", true); fit = { it: 0, lam: 0.05, p: [+X.p.mx, +X.p.mz, +X.p.mr, +X.p.mk] }; X.act("fit", { on: true }); }
  function fitStep() {
    const S = series(), xs = S.map((s) => s.x), y = S.map((s) => s.cor), sh = X.p.msh || "sph", L0 = len(), sc = Math.max(1, (res?.p2p || 10) * 0.02);
    const f = (p) => { const mm = magBody(sh, { x: p[0] * L0, z: 10 ** p[1], R: 10 ** p[2], k: 10 ** p[3] }, xs, hs(), inc(), F0); return y.map((v, i) => (v - mm[i]) / sc); };
    const s = lmStep(f, fit.p, fit.lam, [0, 0, -0.7, -4], [1, 2.3, 2, 1], 0.004); fit.p = s.p; fit.lam = s.lam; fit.it++;
    X.setParam("mx", +s.p[0].toFixed(4)); X.setParam("mz", +s.p[1].toFixed(3)); X.setParam("mr", +s.p[2].toFixed(3)); X.setParam("mk", +s.p[3].toFixed(3));
    analyze(); plotAll(); drawOv(); faceDirty = true;
    if (fit.it >= 40 || (!s.ok && fit.it > 4)) { fit = null; X.act("fit", { on: false }); X.step(5); summary(); }
  }
  function summary() {
    const r = analyze(), m = modelP(), t = tg();
    X.result(`ΔT-ийн далайц (оргилоос оргил) <b>${nf(r.p2p, 1)} нТл</b>, эерэг оргил x = ${nf(r.xmax, 0)} м, сөрөг (хойд талд) x = ${nf(r.xmin, 0)} м. Хагас өргөн x½ = ${nf(r.xh, 1)} м → z ≈ 2·x½ = <b>${nf(r.zH, 1)} м</b>; Петерс: z ≈ d/1.6 = <b>${nf(r.zP, 1)} м</b>.` +
      `<br>Загвар (${SHN[m.sh]}): x₀ = ${nf(m.x, 0)} м, z = <b>${nf(m.z, 1)} м</b>, R/өргөн = ${nf(m.R, m.R < 1 ? 2 : 1)} м, κ = <b>${m.k.toExponential(2)} SI</b>, κ·V ≈ ${r.kv.toExponential(2)}; тааралт ${nf(r.mis, 1)} нТл.` +
      (t.hidden ? "" : `<br>Жинхэнэ: ${t.g}, z = ${t.z} м (бөмбөрцгийн хувьд төв).`) + (!corrected || !X.p.dc ? "<br>⚠️ Хоногийн вариацын засваргүй — цагийн өөрчлөлт геологийн аномалиас ялгагдахгүй." : "") +
      (X.p.cult ? "<br>Хашаа (x ≈ " + nf(0.24 * len(), 0) + " м) ба машин (x ≈ " + nf(0.88 * len(), 0) + " м)-ы хурц гажилтыг тайлалд оруулахгүй." : ""));
  }
  const I = {
    title: "Соронзон хайгуул: протон соронзон хэмжүүрээр профайл хэмжих, хоногийн вариацын засвар, аномалийн тайлал",
    goal: "Протон соронзон хэмжүүрээр профайлын дагуу <b>соронзон орны бүрэн вектор T</b>-г хэмжиж, суурь станцын бичлэгээр <b>хоногийн вариацын засвар</b>, хэвийн орон (IGRF)-г хасаж ΔT аномалийг гаргах; хагас өргөн, налалтын аргаар <b>биетийн гүн</b>-ийг үнэлж, бөмбөрцөг/дайк/контактын загварыг тааруулан соронзлолыг тодорхойлох; саад (төмөр хашаа, шугам)-ын нөлөөг таних.",
    kit: ["Протон прецессийн соронзон хэмжүүр 2 ш (явуул, суурь; 0.1 нТл)", "Мэдрэгчийн шон 2–2.5 м", "GPS", "Каппаметр (соронзон мэдрэг чанар)", "Соронзон бус хувцас хэрэглэл", "Профайлын шон, тууз"],
    theory: "<p><b>Ларморын давтамж:</b> f = γ<sub>p</sub>·T/2π = 0.042576 Гц/нТл·T → <b>T (нТл) = 23.4874·f (Гц)</b>. Монголд T ≈ 58 000–60 000 нТл, налалт I ≈ 65–70° (жишээ; IGRF-ээр шалгана).</p>" +
      "<p><b>Аномали:</b> ΔT = T<sub>obs</sub> − T<sub>diurnal</sub>(t) − T<sub>IGRF</sub>. Индукцийн соронзлол J = κ·T/μ₀ (κ, SI: хурдас 10⁻⁵–10⁻³, базальт 10⁻³–10⁻¹, магнетитын хүдэр 1–10).</p>" +
      "<p><b>Бөмбөрцөг</b> (m = (4/3)π·R³·J) z гүнд: босоо орон ΔZ = (μ₀·m/4π)·(2z² − x²)/(x² + z²)<sup>5/2</sup>; x½ ≈ 0.5·z (z ≈ 2·x½). Бүрэн векторын аномали I налалтад: ΔT = (μ₀/4π)·[3(m·r̂)(r̂·T̂) − m·T̂]/r³ — дунд өргөрөгт эерэг оргил биетийн дээр (бага зэрэг өмнө), сөрөг нь хойд талд (диполь хэлбэр).</p>" +
      "<p><b>Зузаан дайк/контакт:</b> Петерсийн хагас налуу z ≈ d/1.6. Аномали бөмбөрцгөөс 1/r³, шугаман биетээс 1/r²-аар буурна. Суурь станцын (эсвэл давтан хэмжсэн суурь цэгийн) дрейфийг шугаман интерполяцаар засна.</p>" +
      "<p>Саад: ган хашаа, машин нь хэдэн метрт ±10–500 нТл; мэдрэгчийн чиглэлийн алдаа (heading error); соронзон шуургатай үед засваргүй өгөгдөл хуурамч аномали үүсгэнэ.</p>",
    safety: "Хэмжигч хүн төмөр эд зүйл (түлхүүр, утас, бүс) авч явахгүй; цахилгааны шугам, төмөр замын ойр хэмжилт гажина; хээрийн аюулгүй байдлын дүрэм.",
    steps: ["Суурь станцыг аномалигүй газар байрлуулж 1 мин тутам бичүүлнэ", "Профайлын пикет бүрт мэдрэгчийг тогтмол өндөр, чиглэлд барьж T, цагийг бүртгэнэ", "Суурь цэгт эргэн ирж хяналтын хэмжилт хийнэ", "Хоногийн вариац, хэвийн орны засвар хийнэ", "ΔT графикаас аномалийн далайц, хагас өргөнийг тодорхойлно", "Гүнийг үнэлж биетийн загварыг тааруулна"],
    params: [
      { k: "tgt", n: "Зорилтот биет", opts: Object.entries(TG).map(([k, v]) => [k, v.n]), v: "sph" },
      { k: "dx", n: "Пикетийн алхам", u: "м", min: 2, max: 50, step: 1, v: 10 },
      { k: "len", n: "Профайлын урт", u: "м", min: 100, max: 1000, step: 50, v: 400 },
      { k: "hs", n: "Мэдрэгчийн өндөр", u: "м", min: 0.5, max: 4, step: 0.1, v: 2 },
      { k: "act", n: "Соронзон идэвх", opts: [["calm", "тайван"], ["act", "идэвхтэй"], ["storm", "соронзон шуурга"]], v: "calm" },
      { k: "dc", n: "Хоногийн вариацын засвар", bool: true, v: true },
      { k: "cult", n: "Хиймэл саад (хашаа, машин)", bool: true, v: true },
      { k: "inc", n: "Налалт I (жишээ)", u: "°", min: 55, max: 75, step: 1, v: 67 },
      { k: "msh", n: "Загварын хэлбэр", opts: Object.entries(SHN), v: "sph" },
      { k: "mx", n: "Загвар x₀ (профайлын хувь)", u: "", min: 0, max: 1, step: 0.002, v: 0.5, fmt: (v) => nf(v * len(), 0) + " м" },
      { k: "mz", n: "Загвар гүн z", u: "", min: 0, max: 2.3, step: 0.01, v: 1.5, fmt: (v) => nf(10 ** v, 1) + " м" },
      { k: "mr", n: "Радиус / өргөн / зузаан", u: "", min: -0.7, max: 2, step: 0.01, v: 1.1, fmt: (v) => nf(10 ** v, 10 ** v < 1 ? 2 : 1) + " м" },
      { k: "mk", n: "Мэдрэг чанар κ", u: "", min: -4, max: 1, step: 0.01, v: -1.3, fmt: (v) => (10 ** v).toExponential(1) + " SI" },
    ],
    actions: [{ k: "meas", n: "Пикет хэмжих (дараагийн)", pri: true, icon: "play" }, { k: "auto", n: "Автомат: үлдсэн пикетүүд", icon: "play" }, { k: "base", n: "Суурь цэгт буцах", icon: "reset" }, { k: "corr", n: "Засвар хийх", icon: "play" }, { k: "fit", n: "Загвар тааруулах", icon: "play" }, { k: "rec", n: "Тайлал бүртгэх", icon: "play" }],
    chart: { x: "Пикет, м", y: "ΔT, нТл", type: "line", series: [{ n: "Засваргүй", c: "#94a3b8" }, { n: "Засварласан ΔT", c: "#2563eb" }, { n: "Загвар", c: "#0f172a" }], lines: [{ y: 0, c: "#64748b" }] },
    cols: ["Пикет, м", "Цаг", "T, нТл", "Суурь, нТл", "ΔT, нТл"],
    view: { pos: [-1.3, 7.6, 17.6], target: [-1.5, 1.3, -0.6] },
    reset() {
      stns = []; st = 0; tNow = 540; anim = null; corrected = false; fit = null; auto = false; baseChecks = []; walkX = 0;
      const t = tg(); X.setParam("msh", t.hidden ? "sph" : t.sh); X.setParam("mx", 0.5); X.setParam("mz", 1.5); X.setParam("mr", 1.1); X.setParam("mk", -1.3);
      X.plotClear(); X.result(null); X.act("auto", { on: false }); X.act("fit", { on: false }); X.step(0);
      rebuild(); colorStakes(); analyze(); plotAll(); drawOv(); scr(); placeOp(0, 0);
    },
    onParam(k) {
      if (k === "tgt" || k === "len" || k === "dx" || k === "act" || k === "hs" || k === "inc") { if (k !== "inc" || stns.length) X.clearRows(); I.reset(); return; }
      if (k === "cult") { rebuild(); if (stns.length) { X.note("Саадын тохиргоо өөрчлөгдлөө — профайлыг дахин хэмжинэ"); X.clearRows(); I.reset(); } return; }
      if (k === "dc") { analyze(); plotAll(); drawOv(); return; }
      if (/^m[xzrk]$|^msh$/.test(k)) { analyze(); plotAll(); drawOv(); faceDirty = true; }
    },
    onAction(k) {
      if (k === "meas") { if (anim) return; measureNext(); }
      else if (k === "auto") { auto = !auto; X.act("auto", { on: auto }); if (auto && !anim) measureNext(); }
      else if (k === "base") { if (anim) return; const dt = walkX / 60 + 1; anim = { k: "back", t: 0, from: walkX, to: -0.06 * len(), dt }; }
      else if (k === "corr") { if (stns.length < 3) { X.note("Эхлээд пикетүүдийг хэмжинэ үү", true); return; } corrected = true; X.step(3); analyze(); plotAll(); drawOv();
        X.note(X.p.dc ? "Суурь станцаар хоногийн вариацыг хасч, IGRF (F₀ + 3.2 нТл/км) хэвийн орныг хаслаа" : "Зөвхөн IGRF хасав — хоногийн вариацын засвар унтраастай", !X.p.dc); if (stns.length >= 10) X.step(4); }
      else if (k === "fit") { if (fit) { fit = null; X.act("fit", { on: false }); summary(); } else startFit(); }
      else if (k === "rec") { if (stns.length < 5) { X.note("Өгөгдөл хангалтгүй", true); return; } summary(); X.step(4); }
    },
    tick(dt, t) {
      if (anim) {
        anim.t += dt;
        if (anim.k === "walk" || anim.k === "back") { const dur = Math.min(1.1, 0.25 + Math.abs(anim.to - anim.from) / len() * 3); const u = clamp(anim.t / dur, 0, 1); walkX = lerp(anim.from, anim.to, ease(u)); placeOp(walkX, t * 12);
          if (u >= 1) { if (anim.k === "walk") anim = { k: "read", t: 0, rec: anim.rec }; else { const r = rng(hsh(5, baseChecks.length)), tb = tNow + anim.dt, Tr = F0 + diur(tb) + 1.3 + 0.3 * gss(r), Tb = F0 + diur(tb); baseChecks.push({ t: tb, Tr, Tb }); tNow = tb; anim = null; placeOp(walkX, 0, 0);
            X.row(["Суурь", hhmm(tb), +Tr.toFixed(1), +Tb.toFixed(1), +(Tr - Tb).toFixed(1)]); X.step(2); X.note(`Суурь цэг: явуул − суурь = ${nf(Tr - Tb, 1)} нТл (багажийн тогтмол зөрүү); хоногийн өөрчлөлт ${nf(diur(tb) - diur(540), 1)} нТл`); scr(); drawOv(); } } }
        else if (anim.k === "read") { if (anim.t >= 0.6) { const rec = anim.rec; anim = null; finishStation(rec); scr(); if (auto) { if (st < stationList().length) measureNext(); else { auto = false; X.act("auto", { on: false }); X.note("Профайл дууслаа — суурь цэгт буцаж засвар хийнэ"); } } } else scr(); }
      }
      if (fit && gI(dt)) fitStep();
      if (faceDirty && gF(dt)) drawFace();
      if (gS(dt)) setS(bc.scr, [`${hhmm(tNow)}`, `${(F0 + diur(tNow)).toFixed(1)}`]);
    },
    read() {
      const s = stns[stns.length - 1], r = res || {}, S = series(), last = S[S.length - 1];
      return [["Прецессийн давтамж", s ? nf(s.T / 23.4874, 2) : "—", "Гц"], ["T", s ? s.T.toFixed(1) : "—", "нТл"], ["Суурь", s ? s.Tb.toFixed(1) : nf(F0 + diur(tNow), 1), "нТл"], ["Засвар (вариац)", s ? nfs(-(s.Tb - F0), 1) : "—", "нТл"],
        ["ΔT", last ? nfs(last.cor, 1) : "—", "нТл"], ["Далайц (оргил–оргил)", nf(r.p2p, 1), "нТл"], ["x½", nf(r.xh, 1), "м"], ["z (2·x½)", nf(r.zH, 1), "м"], ["z (Петерс)", nf(r.zP, 1), "м"], ["Загварын алдаа", nf(r.mis, 1), "нТл"], ["κ·V", r.kv ? r.kv.toExponential(2) : "—", ""], ["Цаг", hhmm(tNow)]];
    },
    busy: () => !!anim || !!fit || auto,
    snap: () => ({ stns, st, tNow, corrected, baseChecks }),
    load(s) { if (!s) return; stns = Array.isArray(s.stns) ? s.stns.filter((q) => q && Number.isFinite(q.T)) : []; st = s.st | 0; tNow = +s.tNow || 540; corrected = !!s.corrected; baseChecks = s.baseChecks || []; colorStakes(); analyze(); plotAll(); drawOv(); scr(); if (stns.length) placeOp(stns[stns.length - 1].x, 0, 0); },
  };
  function placeOp(x, ph, amp = 0.5) { const d = xd(x); op.g.position.set(d, dio.topY(d), zL + 0.05); op.g.rotation.y = Math.PI / 2; op.walk(ph, anim && (anim.k === "walk" || anim.k === "back") ? amp : 0); lbOp.pos[0] = d; lbOp.pos[1] = dio.topY(d) + 1.35; lbOp.pos[2] = zL; setL(lbOp, `x = ${nf(x, 0)} м`); }
  const gI = gate(8), gF = gate(10), gS = gate(2);
  shadow(con.g); shadow(bc.g);
  return I;
};

/* ======================= grav — Гравиметрийн хэмжилт, Бугегийн аномали ======================= */
const GN = 6.674e-11, MGAL = 1e5; // м³/(кг·с²), м/с² → мГал
// 2D олон өнцөгтийн таталцал (Talwani; Won & Bevis 1987): оройнууд [x, z] (z — доош), Δρ г/см³ → мГал
function talw(poly, xs, drho) {
  let ar = 0; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; ar += a[0] * b[1] - b[0] * a[1]; }
  const P = ar > 0 ? poly : poly.slice().reverse(); let s = 0; const n = P.length;
  for (let i = 0; i < n; i++) { const x1 = P[i][0] - xs, z1 = P[i][1], x2 = P[(i + 1) % n][0] - xs, z2 = P[(i + 1) % n][1];
    const r1 = Math.hypot(x1, z1), r2 = Math.hypot(x2, z2); if (r1 < 1e-9 || r2 < 1e-9) continue;
    const t1 = Math.atan2(z1, x1), t2 = Math.atan2(z2, x2);
    if (Math.abs(x2 - x1) < 1e-12) s += x1 * Math.log(r2 / r1); else { const A = (x2 - x1) * (x1 * z2 - x2 * z1) / ((x2 - x1) ** 2 + (z2 - z1) ** 2), B = (z2 - z1) / (x2 - x1); s += A * ((t1 - t2) + B * Math.log(r2 / r1)); } }
  return 2 * GN * drho * 1000 * s * MGAL;
}
// биетийн таталцал (мГал): sph — бөмбөрцөг, cyl — хэвтээ цилиндр, slab — хагарал (хагас төгсгөлгүй хавтан, z — дунд гүн, t — зузаан), basin — трапец хотгор
function gravBody(sh, p, xs) {
  const out = new Float64Array(xs.length), d = p.d * 1000, G2 = GN * MGAL;
  for (let i = 0; i < xs.length; i++) { const x = xs[i] - p.x, z = p.z;
    if (sh === "sph") out[i] = 4 / 3 * Math.PI * G2 * d * p.R ** 3 * z / (x * x + z * z) ** 1.5;
    else if (sh === "cyl") out[i] = 2 * Math.PI * G2 * d * p.R ** 2 * z / (x * x + z * z);
    else if (sh === "slab") out[i] = 2 * G2 * d * p.R * (Math.PI / 2 + Math.atan(x / z));
    else out[i] = talw([[p.x - p.R, 0.5], [p.x + p.R, 0.5], [p.x + 0.45 * p.R, p.z], [p.x - 0.45 * p.R, p.z]], xs[i], p.d); }
  return out;
}
const gNorm = (phi) => { const s = Math.sin(phi), s2 = Math.sin(2 * phi); return 978032.7 * (1 + 0.0053024 * s * s - 0.0000058 * s2 * s2); }; // GRS80, мГал
GP.grav = (X) => {
  const TG = {
    ore: { n: "Хүдрийн биет (Δρ +1.5)", sh: "sph", L: 1000, dx: 25, x: 0.55, z: 60, R: 30, d: 1.5, rt: 2.55, c: "#475569", g: "Массив сульфидын биет (ρ ≈ 4.1 г/см³)" },
    basin: { n: "Хурдсын сав газар (Δρ −0.4, нүүрс)", sh: "basin", L: 6000, dx: 150, x: 0.5, z: 420, R: 1300, d: -0.4, rt: 2.3, c: "#a16207", g: "Нүүрстэй хурдсын хотгор (ρ ≈ 2.25 г/см³)" },
    fault: { n: "Хагарал (суурийн өргөгдсөн блок)", sh: "slab", L: 3000, dx: 75, x: 0.45, z: 180, R: 160, d: 0.3, rt: 2.45, c: "#57534e", g: "Хагарлаар өргөгдсөн суурь (Δρ +0.3)" },
    karst: { n: "Карст хөндий (Δρ −2.6)", sh: "sph", L: 200, dx: 5, x: 0.52, z: 12, R: 5, d: -2.6, rt: 2.6, c: "#0f172a", g: "Агаартай карст хөндий (шохойн чулуу)" },
    unk: { n: "Үл мэдэгдэх (нууц)", sh: "cyl", L: 1500, dx: 40, x: 0.4, z: 120, R: 60, d: 0.55, rt: 2.4, c: "#475569", g: "?", hidden: true },
  };
  const SHN = { sph: "бөмбөрцөг", cyl: "хэвтээ цилиндр", slab: "хагарал (хавтан)", basin: "хотгор (трапец)" };
  const tg = () => TG[X.p.tgt] || TG.ore;
  const PHI0 = 47.9 * D2R, H0 = 1350, GBASE = 980272.415, C0 = -82; // суурь цэгийн абсолют g (сүлжээний жишээ), мГал
  const DW = 15, DH = 2.8, XL = 13;
  const L0 = () => tg().L, dxs = () => +X.p.dx;
  const hills = () => X.p.ter === "hill";
  // рельеф h(x), м
  const relA = () => Math.min(1, L0() / 2000) * 34;
  const hAt = (x) => { const L = L0(), u = x / L; return H0 + (hills() ? relA() * (0.55 * Math.sin(TAU * 1.3 * u + 0.4) + 0.3 * Math.sin(TAU * 3.1 * u + 1.1) + 0.15 * Math.sin(TAU * 6.3 * u + 2.0)) : 0.4 * Math.sin(TAU * 2 * u)); };
  const xd = (x) => -XL / 2 + x / L0() * XL;
  let kv = 0.02; const relD = (xdm) => { const x = (xdm + XL / 2) / XL * L0(); return (hAt(clamp(x, 0, L0())) - (H0 - relA())) * kv; };
  let dio = null;
  function buildDio() { if (dio) kill(dio.g); kv = hills() ? 0.7 / (2 * relA()) : 0.02; dio = diorama(X, { w: DW, h: DH, d: 3.0, z: -1.75, px: 2048, top: hills() ? "#9aa56a" : "#b6a676", top2: "#8a955a", seed: 13, relief: relD }); X.tag(dio.face, "Зүсэлт: нягтын ялгаатай биет, топографи, Бугегийн хавтан"); dio.g.traverse((m) => { if (m.isMesh) m.receiveShadow = true; }); }
  buildDio();
  const zL = () => dio.z0 + 0.3;
  // 3D: мини гравиметр + хэмжигч, GNSS, суурь багана
  const gm = new T.Group(); X.add(gm);
  { [0, 1, 2].forEach((i) => { const a = i / 3 * TAU + 0.5, l = rod(X, 0.008, "#9ca3af", { m: 0.6 }); seg(l, Math.cos(a) * 0.12, 0, Math.sin(a) * 0.12, 0, 0.1, 0); gm.add(l); });
    const pl = X.cyl(0.1, 0.1, 0.015, "#334155", { seg: 16 }); pl.position.y = 0.1; gm.add(pl); const bx = X.rbox(0.15, 0.17, 0.15, 0.02, "#1d4ed8", { r: 0.5 }); bx.position.y = 0.115; gm.add(bx); }
  X.tag(gm, "Гравиметр тэгшлэх тавцан дээр (пикет дээр)");
  const surv = person(X, { s: 0.5, c: "#dc2626" }); X.add(surv.g);
  const pole = rod(X, 0.008, "#f8fafc"); surv.g.add(pole); pole.position.set(0.2, 0, 0.1); pole.scale.y = 1.05; const ant = X.cyl(0.05, 0.05, 0.03, "#f8fafc"); ant.position.set(0.2, 1.05, 0.1); surv.g.add(ant);
  X.tag(surv.g, "Хэмжигч: RTK GNSS / нивелирээр өндөр тодорхойлно");
  const pillar = X.add(X.box(0.16, 0.16, 0.16, "#d6d3d1")); X.tag(pillar, "Суурь цэг (гравиметрийн сүлжээний бетон багана)");
  const SG = new T.CylinderGeometry(0.01, 0.01, 0.2, 6); SG.translate(0, 0.1, 0);
  const NST = 121, stakes = new T.InstancedMesh(SG, new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 }), NST); X.add(stakes); X.tag(stakes, "Пикет");
  const cW = X.col("#f8fafc"), cB = X.col("#2563eb"), _m = new T.Matrix4();
  // бодит хэмжээтэй гравиметр (CG-5 төрлийн)
  const grav = new T.Group(); X.add(grav, 5.5, 0, 2.15, -0.35);
  { const tri = X.cyl(0.75, 0.82, 0.12, "#374151", { seg: 3, m: 0.4 }); grav.add(tri); [0, 1, 2].forEach((i) => { const a = i / 3 * TAU + Math.PI / 6, sc = X.cyl(0.06, 0.06, 0.28, "#9ca3af", { m: 0.8 }); sc.position.set(Math.cos(a) * 0.62, -0.1, Math.sin(a) * 0.62); grav.add(sc); });
    const body = X.rbox(1.9, 2.0, 1.6, 0.18, "#1e40af", { r: 0.45 }); body.position.y = 0.12; grav.add(body);
    const lid = X.rbox(1.95, 0.18, 1.65, 0.06, "#1e3a8a"); lid.position.y = 2.1; grav.add(lid); const hd = X.tube([[-0.6, 2.28, 0], [-0.5, 2.62, 0], [0.5, 2.62, 0], [0.6, 2.28, 0]], 0.06, "#111827", { seg: 20 }); grav.add(hd);
    const kp = X.rbox(1.2, 0.55, 0.04, 0.03, "#111827"); kp.position.set(0, 0.35, 0.8); grav.add(kp); }
  const gS = X.screen(1.3, 0.72, { px: 420, bg: "#0b1a12", fg: "#7dffb2" }); gS.mesh.position.set(0, 1.45, 0.815); grav.add(gS.mesh);
  X.tag(grav, "Харьцангуй гравиметр (Scintrex CG-5/6 төрлийн: кварцын пүрш, 0.001 мГал уншилт, автомат хазайлт, түрлэгийн засвар)");
  const bub = X.screen(0.42, 0.42, { px: 128, bg: "#111827" }); bub.mesh.position.set(0, 0.85, 0.815); grav.add(bub.mesh);
  const rtk = new T.Group(); X.add(rtk, -6.1, 0, 2.3); { const p = X.cyl(0.05, 0.05, 3.2, "#f8fafc", { seg: 12 }); rtk.add(p); const a = X.cyl(0.32, 0.36, 0.22, "#f8fafc", { seg: 24 }); a.position.y = 3.2; rtk.add(a); const ctl = X.rbox(0.5, 0.7, 0.12, 0.04, "#111827"); ctl.position.set(0.1, 1.6, 0.12); rtk.add(ctl); [0, 1].forEach((i) => { const b = rod(X, 0.02, "#facc15"); seg(b, 0, 1.9, 0, (i ? 0.6 : -0.6), 0, 0.5); rtk.add(b); }); }
  X.tag(rtk, "RTK GNSS шон (өндөр ±3 см)");
  const lbP = X.label("", [0, 0, 0], { cls: "big" }), lbB = X.label("Суурь", pillar);
  const ov = X.overlay({ title: "Засварын шат ба Неттлтоны арга", w: 330, h: 262 });

  /* ---- тооцоо ---- */
  let stns = [], bases = [], st = 0, tNow = 480, anim = null, stage = 0, stageVis = 0, net = null, fit = null, res = null, curX = 0, faceDirty = true, auto = false, sinceBase = 0;
  const sid = () => hsh(X.p.tgt === "unk" ? 5 : 1, X.p.ter === "hill" ? 2 : 1, X.p.hsrc === "baro" ? 3 : X.p.hsrc === "lev" ? 4 : 5);
  const tide = (tm) => { const th = tm / 60; return 0.085 * Math.sin(TAU * th / 12.42 + 1.1) + 0.052 * Math.sin(TAU * th / 23.93 + 0.4); };
  const drift = (tm) => 0.02 * (tm - 480) / 60;
  const stationXs = () => { const L = L0(), d = dxs(), n = Math.min(Math.floor(L / d) + 1, NST); return Array.from({ length: n }, (_, i) => i * d); };
  const tcCache = {};
  function tcU(x) { // нэгж нягттай (1 г/см³) рельефийн засвар, мГал — 2D ойролцоо
    const key = X.p.tgt + "|" + X.p.ter + "|" + Math.round(x * 10); if (tcCache[key] != null) return tcCache[key];
    const L = L0(), h0 = hAt(x), N = 400, dx = (2 * L) / N; let s = 0;
    for (let j = 0; j < N; j++) { const xx = -L / 2 + (j + 0.5) * dx, r = Math.abs(xx - x); if (r < dx / 2) continue; const dh = hAt(clamp(xx, 0, L)) - h0; s += dx * Math.log(1 + dh * dh / (r * r)); }
    return (tcCache[key] = 0.5 * GN * 1000 * MGAL * s);
  }
  const phiAt = (x) => PHI0 + x / 111195 * D2R;
  function truthBody(xs) { const t = tg(); return gravBody(t.sh, { x: t.x * t.L, z: t.z, R: t.R, d: t.d }, xs); }
  const regional = (x) => 0.7e-3 * x; // мГал/м = 0.7 мГал/км
  function gTrue(x) { const t = tg(), h = hAt(x); return gNorm(phiAt(x)) - 0.3086 * h + 0.04193 * t.rt * h - t.rt * tcU(x) + truthBody([x])[0] + regional(x) + C0; }
  const gBaseTrue = () => gTrue(0);
  const hErr = () => X.p.hsrc === "baro" ? 2 : X.p.hsrc === "lev" ? 0.01 : 0.03;
  function readAt(x, tm, k) { const r = rng(hsh(sid(), k, Math.round(x), Math.round(tm))); return { R: 3124.5 + (gTrue(x) - gBaseTrue()) + tide(tm) + drift(tm) + 0.005 * gss(r), hm: hAt(x) + hErr() * gss(r) }; }
  function reading() {
    const xs = stationXs(); if (st >= xs.length) { X.note("Бүх пикетийг хэмжлээ — суурь цэгт буцаж гогцоог хаана уу", true); return false; }
    if (!bases.length) { anim = { k: "base", t: 0, x0: curX }; return true; }
    const x = xs[st], tm = tNow + Math.abs(x - curX) / 60 + 6; anim = { k: "walk", t: 0, from: curX, to: x, tm }; return true;
  }
  function backToBase() { if (!bases.length) { X.note("Эхлээд суурь цэгт хэмжилт хийнэ", true); return; } anim = { k: "base", t: 0, x0: curX }; }
  const hhmm = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(Math.floor(m % 60)).padStart(2, "0")}`;
  function finishBase() {
    const tm = bases.length ? tNow + curX / 80 + 6 : 480, rd = readAt(0, tm, 900 + bases.length); bases.push({ t: tm, R: rd.R }); tNow = tm; curX = 0; sinceBase = 0;
    X.row(["Суурь", hhmm(tm), +rd.R.toFixed(3), "—", +H0.toFixed(2), "—", "—", "—"]); if (bases.length === 1) X.step(0); else X.step(2);
    if (bases.length > 1) { const a = bases[bases.length - 2], b = bases[bases.length - 1]; X.note(`Гогцоо хаагдлаа: дрейф ${nfs((b.R - a.R) / ((b.t - a.t) / 60), 4)} мГал/ц (түрлэг + багаж)`); }
    reduceAll(); X.sync();
  }
  function finishStation(x, tm) {
    const rd = readAt(x, tm, st); stns.push({ x, t: tm, R: rd.R, hm: rd.hm, ht: hAt(x) }); st++; tNow = tm; curX = x; sinceBase = tm - bases[bases.length - 1].t;
    if (stns.length >= 3) X.step(1);
    if (sinceBase / 60 > +X.p.loop) X.note(`Гогцооны хугацаа ${nf(sinceBase / 60, 1)} ц > ${X.p.loop} ц — суурь цэгт буцах цаг боллоо`, true);
    reduceAll(); const s = stns[stns.length - 1]; X.row([s.x, hhmm(s.t), +s.R.toFixed(3), s.dr != null ? +s.dr.toFixed(3) : "—", +s.hm.toFixed(2), s.fa != null ? +s.fa.toFixed(3) : "—", s.bg != null ? +s.bg.toFixed(3) : "—", s.ba != null ? +s.ba.toFixed(3) : "—"]); X.sync();
  }
  function driftAt(tm) { // суурийн уншилтын шугаман интерполяц
    if (!bases.length) return null; if (bases.length === 1 || tm <= bases[0].t) return bases[0].R - (bases.length > 1 ? 0 : 0);
    for (let i = 1; i < bases.length; i++) if (tm <= bases[i].t) { const a = bases[i - 1], b = bases[i]; return a.R + (b.R - a.R) * (tm - a.t) / (b.t - a.t); }
    const a = bases[bases.length - 2], b = bases[bases.length - 1]; return b.R + (b.R - a.R) / (b.t - a.t) * (tm - b.t);
  }
  const rB = () => +X.p.rb;
  function reduce1(s, rho) { const base = driftAt(s.t); const dr = s.R - base, gobs = GBASE + dr, lat = gNorm(phiAt(s.x)), fa = gobs - lat + 0.3086 * s.hm, bg = fa - 0.04193 * rho * s.hm, ba = bg + rho * tcU(s.x); return { dr, gobs, lat, fa, bg, ba, closed: s.t <= bases[bases.length - 1].t }; }
  function reduceAll() { for (const s of stns) Object.assign(s, reduce1(s, rB())); analyze(); plotAll(); drawOv(); faceDirty = true; }
  const demean = (a) => { const m = a.reduce((p, q) => p + q, 0) / (a.length || 1); return a.map((v) => v - m); };
  function stageVals(sg) { // засварын шат бүрийн утга (мГал)
    return stns.map((s) => sg <= 0 ? s.R - 3124.5 : sg === 1 ? s.dr : sg === 2 ? s.gobs - s.lat : sg === 3 ? s.fa : sg === 4 ? s.bg : s.ba);
  }
  const SGN = ["Түүхий уншилт", "Дрейф зассан Δg", "Өргөргийн засвар", "Чөлөөт агаарын аномали", "Бугегийн хавтангийн аномали", "Бугегийн бүрэн аномали (рельеф)"];
  const modelP = () => ({ sh: X.p.msh || "sph", x: +X.p.mx * L0(), z: 10 ** +X.p.mz, R: 10 ** +X.p.mr, d: +X.p.md });
  function analyze() {
    if (stns.length < 5) { res = { n: stns.length }; return res; }
    const xs = stns.map((s) => s.x), ba = stns.map((s) => s.ba), n = xs.length;
    const lf = X.linfit(xs.map((x, i) => [x, ba[i]])), resid = ba.map((v, i) => v - (lf.a * xs[i] + lf.b));
    // хамгийн их (эсвэл бага) далайцтай оргилыг ялгаж хагас өргөн
    let iM = 0; resid.forEach((v, i) => { if (Math.abs(v) > Math.abs(resid[iM])) iM = i; }); const amp = resid[iM], sgn = Math.sign(amp) || 1;
    let a = iM, b = iM; while (a > 0 && sgn * resid[a] > Math.abs(amp) / 2) a--; while (b < n - 1 && sgn * resid[b] > Math.abs(amp) / 2) b++;
    const xh = b > a ? (xs[b] - xs[a]) / 2 : null;
    const mp = modelP(), mm = gravBody(mp.sh, mp, xs), mis = Math.sqrt(ba.reduce((s2, v, i) => s2 + (v - mm[i] - (fitBg ? fitBg.a + fitBg.b * xs[i] : lf.a * xs[i] + lf.b)) ** 2, 0) / n);
    // Гауссын илүүдэл масс: бөмбөрцөгт (тэгш хэмтэй) M = (1/G)·∫Δg·r dr, 2D-д λ = (1/2πG)·∫Δg dx
    let M3 = 0, M2 = 0; for (let i = 1; i < n; i++) { const d = xs[i] - xs[i - 1], g1 = resid[i - 1] / MGAL, g2 = resid[i] / MGAL; M2 += (g1 + g2) / 2 * d; const r1 = Math.abs(xs[i - 1] - xs[iM]), r2 = Math.abs(xs[i] - xs[iM]); M3 += (g1 * r1 + g2 * r2) / 2 * d / 2; }
    const corrT = corr(xs.map((x) => hAt(x)), ba);
    res = { n, amp, xh, xM: xs[iM], zS: xh != null ? 1.305 * xh : null, zC: xh, M3: M3 / GN / 1000, M2: M2 / (TAU * GN) / 1000, mis, lf, corrT, Mmod: mp.sh === "sph" ? mp.d * 1000 * 4 / 3 * Math.PI * mp.R ** 3 / 1000 : null };
    return res;
  }
  function corr(a, b) { const n = a.length, ma = a.reduce((p, q) => p + q, 0) / n, mb = b.reduce((p, q) => p + q, 0) / n; let sab = 0, saa = 0, sbb = 0; for (let i = 0; i < n; i++) { sab += (a[i] - ma) * (b[i] - mb); saa += (a[i] - ma) ** 2; sbb += (b[i] - mb) ** 2; } return sab / Math.sqrt(saa * sbb || 1); }
  let fitBg = null;
  function plotAll() {
    const xs = stns.map((s) => s.x);
    X.plotSet(0, stns.length && stage >= 1 ? xs.map((x, i) => [x, +demean(stageVals(1))[i].toFixed(3)]) : xs.map((x, i) => [x, +demean(stageVals(0))[i].toFixed(3)]));
    X.plotSet(1, stage >= 3 ? xs.map((x, i) => [x, +demean(stageVals(3))[i].toFixed(3)]) : []);
    X.plotSet(2, stage >= 4 ? xs.map((x, i) => [x, +demean(stageVals(Math.min(stage, 5)))[i].toFixed(3)]) : []);
    if (stns.length >= 3) { const mp = modelP(), XM = stationXs(), mm = gravBody(mp.sh, mp, XM), bgv = XM.map((x) => fitBg ? fitBg.a + fitBg.b * x : 0), ba = stns.map((s) => s.ba), mBA = ba.reduce((p, q) => p + q, 0) / ba.length;
      const mmS = XM.map((x, i) => mm[i] + bgv[i]); const off = fitBg ? mBA : 0, mmD = fitBg ? mmS.map((v) => v - off) : demean(mmS); X.plotSet(3, stage >= 4 ? XM.map((x, i) => [x, +mmD[i].toFixed(3)]) : []); } else X.plotSet(3, []);
  }
  function drawOv() {
    const o = ov.ctx, W = ov.W, H = ov.H; o.fillStyle = "#ffffff"; o.fillRect(0, 0, W, H);
    const xs = stns.map((s) => s.x);
    if (net) { // Неттлтоны бүл: BA(ρ) муруйнууд + топографи
      const S = net.rhos.map((rho, j) => ({ pts: stns.map((s, i) => [s.x, net.ba[j][i]]), c: ramp([[0, "#2563eb"], [0.5, "#16a34a"], [1, "#dc2626"]], j / (net.rhos.length - 1)), w: rho === net.best ? 3 : 1.3 }));
      gplot(o, 0, 0, W, 170, S, { fs: 10, xl: "", yl: "BA − дундаж, мГал", b: 12 });
      const hp = stns.map((s) => [s.x, s.ht]); gplot(o, 0, 168, W, 56, [{ pts: hp, c: "#78350f", w: 2 }], { fs: 9, yl: "h, м", b: 14, t: 4 });
      txt(o, `ρ: ${net.rhos.map((r, j) => `${r.toFixed(1)}(${net.cr[j] >= 0 ? "+" : "−"}${Math.abs(net.cr[j]).toFixed(2)})`).join(" ")}`, 6, H - 26, { f: F(9, 700), c: "#334155" });
      txt(o, `Хамгийн бага хамаарал: ρ = ${net.best.toFixed(2)} г/см³`, 6, H - 10, { f: F(11, 800), c: "#0f172a" }); return;
    }
    const sv = clamp(stageVis, 0, 5), a = Math.floor(sv), f = sv - a, va = stns.length ? demean(stageVals(a)) : [], vb = stns.length ? demean(stageVals(Math.min(5, a + 1))) : [];
    const cur = va.map((v, i) => v + (vb[i] - v) * ease(f));
    gplot(o, 0, 0, W, 186, [{ pts: xs.map((x, i) => [x, cur[i]]), c: "#2563eb", w: 2.2, dots: 2.2 }, { pts: stns.length >= 3 && stage >= 4 ? (() => { const mp = modelP(), mm = gravBody(mp.sh, mp, xs), bg = xs.map((x) => fitBg ? fitBg.a + fitBg.b * x : 0), arr = demean(xs.map((x, i) => mm[i] + bg[i])); return xs.map((x, i) => [x, arr[i]]); })() : [], c: "#0f172a", w: 1.5, dash: [5, 3] }],
      { xr: [0, L0()], fs: 10.5, xl: "пикет, м", yl: "мГал (дундажаас)" });
    txt(o, `${Math.round(sv) < 6 ? SGN[Math.round(sv)] : ""}`, 50, 14, { f: F(11.5, 800), c: "#1e3a8a" });
    gplot(o, 0, 190, W, H - 190, [{ pts: xs.map((x) => [x, hAt(x)]), c: "#78350f", w: 2 }, { pts: stns.map((s) => [s.x, s.hm]), c: "#dc2626", w: 0, line: false, dots: 2 }], { xr: [0, L0()], fs: 9.5, yl: "h, м", b: 20, t: 4 });
  }
  function drawFace() {
    const c = dio.c, W = dio.CW, H = dio.CH, t = tg(), L = L0(), k = XL / L, pxm = W / DW * k, X0 = dio.px(xd(0));
    const vk = DH / Math.max(t.z * 2.2 + (t.sh === "slab" ? t.R : 0), 30); // гүний масштаб (босоо өсгөлттэй)
    const topPx = (x) => dio.py(DH + relD(xd(x))), zy = (x, z) => topPx(x) + z * vk / dio.HC * H, xp = (x) => X0 + x * pxm;
    c.clearRect(0, 0, W, H);
    // топографийн доорх чулуулаг
    c.fillStyle = "#9b8461"; c.beginPath(); c.moveTo(0, H); for (let i = 0; i <= 200; i++) { const x = -0.04 * L + i / 200 * 1.08 * L; c.lineTo(xp(x), topPx(clamp(x, 0, L))); } c.lineTo(W, H); c.closePath(); c.fill();
    const pr = rng(6); for (let q = 0; q < 2400; q++) { c.fillStyle = q % 3 ? "rgba(0,0,0,.07)" : "rgba(255,255,255,.08)"; c.fillRect(pr() * W, pr() * H, 3, 3); }
    // Бугегийн хавтан (суурийн түвшнээс дээш) — цайвар зурвас
    const yb = topPx(0); if (hills()) { c.fillStyle = "rgba(255,255,255,.16)"; c.beginPath(); c.moveTo(0, yb); for (let i = 0; i <= 200; i++) { const x = i / 200 * L; const y = topPx(x); c.lineTo(xp(x), Math.min(y, yb)); } c.lineTo(W, yb); c.closePath(); c.fill(); c.setLineDash([10, 8]); c.strokeStyle = "rgba(255,255,255,.7)"; c.lineWidth = 2; c.beginPath(); c.moveTo(0, yb); c.lineTo(W, yb); c.stroke(); c.setLineDash([]); txt(c, "Бугегийн хавтан (h·0.04193·ρ)", W - 20, yb + 16, { f: F(18, 800), c: "#f8fafc", a: "right", halo: "rgba(0,0,0,.4)" }); }
    if (!t.hidden) {
      c.fillStyle = t.d > 0 ? mix(t.c, "#1e293b", 0.2) : t.sh === "basin" ? "#c9a25e" : "#0b1020"; c.strokeStyle = "#0f172a"; c.lineWidth = 3;
      const bx = t.x * L;
      if (t.sh === "sph" || t.sh === "cyl") { c.beginPath(); c.ellipse(xp(bx), zy(bx, t.z), Math.max(t.R * pxm, 8), Math.max(t.R * vk / dio.HC * H, 8), 0, 0, TAU); c.fill(); c.stroke(); }
      else if (t.sh === "slab") { c.fillRect(xp(bx), zy(bx, t.z - t.R / 2), W, t.R * vk / dio.HC * H); }
      else { c.beginPath(); c.moveTo(xp(bx - t.R), topPx(bx - t.R)); c.lineTo(xp(bx + t.R), topPx(bx + t.R)); c.lineTo(xp(bx + 0.45 * t.R), zy(bx, t.z)); c.lineTo(xp(bx - 0.45 * t.R), zy(bx, t.z)); c.closePath(); c.fill(); c.stroke();
        for (let q = 1; q < 5; q++) { c.strokeStyle = "rgba(30,20,10,.5)"; c.beginPath(); const zq = t.z * q / 5, w = t.R * (1 - 0.55 * q / 5); c.moveTo(xp(bx - w), zy(bx, zq)); c.lineTo(xp(bx + w), zy(bx, zq)); c.stroke(); } c.fillStyle = "#111827"; c.fillRect(xp(bx - 0.5 * t.R), zy(bx, t.z * 0.62), t.R * pxm, 6); }
      txt(c, `${t.g}: Δρ = ${t.d > 0 ? "+" : "−"}${Math.abs(t.d)} г/см³`, xp(bx) + 20, Math.min(H - 24, zy(bx, t.z) + 40), { f: F(22, 800), c: "#f8fafc", halo: "rgba(0,0,0,.5)", hw: 5 });
    } else txt(c, "Үл мэдэгдэх нягтын ялгаа — BA-аар гүн, илүүдэл массыг үнэлнэ", 120, H * 0.6, { f: F(24, 800), c: "#f8fafc", halo: "rgba(0,0,0,.45)" });
    const mp = modelP(); c.setLineDash([14, 9]); c.strokeStyle = "#f8fafc"; c.lineWidth = 3;
    if (mp.sh === "sph" || mp.sh === "cyl") { c.beginPath(); c.ellipse(xp(mp.x), zy(mp.x, mp.z), Math.max(mp.R * pxm, 6), Math.max(mp.R * vk / dio.HC * H, 6), 0, 0, TAU); c.stroke(); }
    else if (mp.sh === "slab") c.strokeRect(xp(mp.x), zy(mp.x, mp.z - mp.R / 2), W, mp.R * vk / dio.HC * H);
    else { c.beginPath(); c.moveTo(xp(mp.x - mp.R), topPx(mp.x - mp.R)); c.lineTo(xp(mp.x + mp.R), topPx(mp.x + mp.R)); c.lineTo(xp(mp.x + 0.45 * mp.R), zy(mp.x, mp.z)); c.lineTo(xp(mp.x - 0.45 * mp.R), zy(mp.x, mp.z)); c.closePath(); c.stroke(); }
    c.setLineDash([]);
    c.fillStyle = "rgba(15,23,42,.72)"; c.fillRect(0, 0, 92, H); const zmax = (H - topPx(0)) / H * dio.HC / vk;
    for (const v of ticks(0, zmax, 5)) { const y = zy(0, v); if (y < 8 || y > H - 4) continue; c.fillStyle = "#e2e8f0"; c.fillRect(70, y - 1, 22, 2); txt(c, `${v}`, 64, y, { f: F(19, 700), c: "#e2e8f0", a: "right" }); }
    txt(c, "гүн, м", 46, 16, { f: F(16, 800), c: "#fde68a", a: "center" });
    txt(c, `Хэвтээ масштаб 1:${Math.round(L / XL * 10)}; босоо — ×${nf(vk / k, 1)} өсгөлттэй`, W - 20, H - 18, { f: F(18, 800), c: "#f8fafc", a: "right", halo: "rgba(0,0,0,.4)" });
    dio.refresh(); faceDirty = false;
  }
  function placeStakes() {
    const xs = stationXs(); for (let j = 0; j < xs.length; j++) { const x = xd(xs[j]); _m.makeTranslation(x, dio.topY(x), zL() + 0.2); stakes.setMatrixAt(j, _m); stakes.setColorAt(j, j < st ? cB : cW); }
    stakes.count = xs.length; stakes.instanceMatrix.needsUpdate = true; if (stakes.instanceColor) stakes.instanceColor.needsUpdate = true;
    const bx = xd(0) - 0.35; pillar.position.set(bx, dio.topY(bx), zL() - 0.2);
  }
  function placeCrew(x, ph) { const d = xd(x); gm.position.set(d, dio.topY(d), zL()); surv.g.position.set(d + 0.3, dio.topY(d + 0.3), zL() + 0.35); surv.g.rotation.y = Math.PI / 2; surv.walk(ph, anim && anim.k !== "level" ? 0.5 : 0); lbP.pos[0] = d; lbP.pos[1] = dio.topY(d) + 1.25; lbP.pos[2] = zL(); setL(lbP, `x = ${nf(x, 0)} м · ${hhmm(tNow)}`); }
  function screen(lines) { setS(gS, lines); }
  function bubble(tx, ty) { bub.set((c, W, H) => { c.fillStyle = "#111827"; c.fillRect(0, 0, W, H); c.strokeStyle = "#64748b"; c.lineWidth = 3; c.beginPath(); c.arc(W / 2, H / 2, W * 0.38, 0, TAU); c.stroke(); c.beginPath(); c.arc(W / 2, H / 2, W * 0.12, 0, TAU); c.stroke(); c.fillStyle = Math.hypot(tx, ty) < 0.15 ? "#22c55e" : "#f59e0b"; c.beginPath(); c.arc(W / 2 + tx * W * 0.3, H / 2 + ty * W * 0.3, W * 0.09, 0, TAU); c.fill(); }); }
  function startNet() {
    if (stns.length < 8) { X.note("Неттлтоны аргад ≥ 8 пикет хэрэгтэй", true); return; }
    const rhos = [1.8, 2.0, 2.2, 2.4, 2.6, 2.8, 3.0], ba = rhos.map((rho) => demean(stns.map((s) => reduce1(s, rho).ba))), hs = stns.map((s) => s.ht), cr = ba.map((b) => corr(hs, b));
    // хамгийн бага |r| — шугаман интерполяцаар тэг огтлолцол
    let best = rhos[0], bi = 0; cr.forEach((v, j) => { if (Math.abs(v) < Math.abs(cr[bi])) bi = j; });
    best = rhos[bi]; for (let j = 1; j < cr.length; j++) if (cr[j - 1] * cr[j] < 0) { best = rhos[j - 1] + (rhos[j] - rhos[j - 1]) * cr[j - 1] / (cr[j - 1] - cr[j]); break; }
    net = { rhos, ba, cr, best: +best.toFixed(2) }; X.setParam("rb", net.best); reduceAll(); X.note(`Неттлтон: топографитой хамааралгүй нягт ρ ≈ ${net.best.toFixed(2)} г/см³`); X.step(4); drawOv();
  }
  function startFit() { if (stns.length < 8 || stage < 4) { X.note("Эхлээд ≥ 8 пикетэд засвар (Буге хүртэл) хийнэ үү", true); return; } fit = { it: 0, lam: 0.05, p: [+X.p.mx, +X.p.mz, +X.p.mr, 0, 0] }; X.act("fit", { on: true }); net = null; }
  function fitStep() {
    const xs = stns.map((s) => s.x), ba = stns.map((s) => s.ba), mB = ba.reduce((p, q) => p + q, 0) / ba.length, sh = X.p.msh, L = L0(), d = +X.p.md;
    const f = (p) => { const mm = gravBody(sh, { x: p[0] * L, z: 10 ** p[1], R: 10 ** p[2], d }, xs); return ba.map((v, i) => (v - mB - mm[i] - p[3] - p[4] * xs[i] / L) / 0.02); };
    const s = lmStep(f, fit.p, fit.lam, [0, 0, -0.5, -500, -500], [1, 3.7, 3.5, 500, 500], 0.003); fit.p = s.p; fit.lam = s.lam; fit.it++;
    X.setParam("mx", +s.p[0].toFixed(4)); X.setParam("mz", +s.p[1].toFixed(3)); X.setParam("mr", +s.p[2].toFixed(3)); fitBg = { a: mB + s.p[3], b: s.p[4] / L };
    analyze(); plotAll(); drawOv(); faceDirty = true;
    if (fit.it >= 40 || (!s.ok && fit.it > 4)) { fit = null; X.act("fit", { on: false }); X.step(5); summary(); }
  }
  function summary() {
    const r = analyze(), mp = modelP(), t = tg(), eh = hErr() * (0.3086 - 0.04193 * rB()), lp = bases.length > 1 ? Math.max(...bases.slice(1).map((b, i) => b.t - bases[i].t)) / 60 : (tNow - 480) / 60;
    X.result(`Бугегийн аномали (ρ<sub>B</sub> = ${rB().toFixed(2)}): шугаман регионал хассан далайц <b>${nfs(r.amp, 3)} мГал</b> (x = ${nf(r.xM, 0)} м), x½ = ${nf(r.xh, 0)} м → бөмбөрцөг z = 1.305·x½ = <b>${nf(r.zS, 0)} м</b>, цилиндр z = x½ = ${nf(r.zC, 0)} м.` +
      `<br>Загвар (${SHN[mp.sh]}, Δρ = ${mp.d}): x₀ = ${nf(mp.x, 0)} м, z = <b>${nf(mp.z, 1)} м</b>, R/өргөн = ${nf(mp.R, 1)} м; тааралт ${nf(r.mis, 3)} мГал. Гауссын илүүдэл масс: ${mp.sh === "sph" ? `M ≈ <b>${(r.M3 / 1000).toExponential(2)} мянган т</b> (загвар ${r.Mmod != null ? (r.Mmod / 1000).toExponential(2) : "—"})` : `λ ≈ <b>${nf(r.M2, 0)} т/м</b>`}.` +
      `<br>Алдааны төсөв: өндөр ±${hErr()} м → ±${nf(eh, 3)} мГал; дрейф (гогцоо ${nf(lp, 1)} ц, түрлэгийн шугаман бус хэсэг) ≈ ±${nf(0.012 * lp * lp, 3)} мГал; уншилт ±0.005 мГал.` +
      (eh > Math.abs(r.amp || 0) / 3 ? " ⚠️ Өндрийн алдаа аномалиас их — барометрээр бага аномалийг ялгах боломжгүй!" : "") + (t.hidden ? "" : `<br>Жинхэнэ: ${t.g}, z = ${t.z} м.`));
  }
  const I = {
    title: "Гравиметрийн судалгаа: харьцангуй гравиметрийн хэмжилт, дрейф, өргөрөг, чөлөөт агаар, Буге, рельефийн засвар",
    goal: "Харьцангуй гравиметрээр суурь цэгт буцах гогцоогоор профайлыг хэмжиж <b>дрейф (түрлэг + багаж)</b>-ийг засах; <b>өргөрөг, чөлөөт агаар, Бугегийн хавтан, рельефийн засвар</b> оруулж Бугегийн аномали гаргах; Неттлтоны аргаар завсрын давхаргын нягтыг сонгох; аномалийн далайц, хагас өргөнөөр <b>биетийн гүн, илүүдэл масс</b>-ыг тооцоолж загварт тааруулах.",
    kit: ["Харьцангуй гравиметр (Scintrex CG-5/6, 0.001–0.005 мГал), тэгшлэх тавцан", "Нивелир / RTK GNSS (өндөр ±3 см)", "Суурь цэг", "Цаг", "Чулуулгийн нягтын дээжүүд, гидростатик жин"],
    theory: "<p><b>Дрейф:</b> суурь цэгийн давтан уншилтын хооронд шугаман (түрлэг ±0.15 мГал + багажийн пүршний мөлхөлт). <b>Хэвийн таталцал (GRS80):</b> g<sub>φ</sub> = 978032.7·(1 + 0.0053024·sin²φ − 0.0000058·sin²2φ) мГал; хойд–өмнөд градиент ≈ 0.812·sin2φ мГал/км.</p>" +
      "<p><b>Засварууд:</b> чөлөөт агаар +0.3086·h; Бугегийн хавтан −0.04193·ρ·h (ρ г/см³; 2.67-д 0.1119 мГал/м); рельефийн засвар (үргэлж +). <b>BA = g<sub>obs</sub> − g<sub>φ</sub> + 0.3086h − 0.04193ρh + TC</b>. Өндрийн 3 см алдаа ↔ 0.006–0.01 мГал.</p>" +
      "<p><b>Биетүүд:</b> бөмбөрцөг Δg = (4/3)πGΔρR³·z/(x² + z²)<sup>3/2</sup> (G = 6.674·10⁻¹¹; мГал-д ×10⁵), z = 1.305·x½; хэвтээ цилиндр Δg = 2πGΔρR²·z/(x² + z²), z = x½; хагас төгсгөлгүй хавтан (хагарал): Δg = 2GΔρt·(π/2 + atan(x/z)); илүүдэл масс (Гаусс) M = (1/2πG)·∬Δg dS.</p>" +
      "<p><b>Неттлтон:</b> BA-ийн топографитой хамаарал хамгийн бага болох ρ-г сонгоно. Нягт (г/см³): хурдас 2.0–2.5, нүүрс 1.3–1.5, боржин 2.65, базальт 2.9, массив сульфид 3.5–4.5, хромит 4.3. Энд рельефийн засварыг 2D профайлын ойролцоогоор (ln(1 + Δh²/r²)) тооцно.</p>",
    safety: "Гравиметр нарийн багаж — цохилт, хазайлтаас хамгаалах, зөөхдөө түгжих; замын ойр хөдөлгөөнөөс хамгаалах; хээрийн аюулгүй байдал.",
    steps: ["Суурь цэгт хэмжилт хийж цагийг бүртгэнэ", "Пикет бүрт багажийг тэгшилж 2 удаа уншин өндрийг хэмжинэ", "1–2 цаг тутам суурь цэгт буцаж гогцоог хаана", "Дрейфийн засвар хийнэ", "Өргөрөг, чөлөөт агаар, Буге, рельефийн засвар оруулна", "Аномалийг тайлж гүн, нягтын зөрүүг тодорхойлно"],
    params: [
      { k: "tgt", n: "Зорилт", opts: Object.entries(TG).map(([k, v]) => [k, v.n]), v: "ore" },
      { k: "dx", n: "Пикетийн алхам", u: "м", min: 5, max: 500, step: 5, v: 25 },
      { k: "rb", n: "Бугегийн нягт ρ_B", u: "г/см³", min: 1.8, max: 3.0, step: 0.01, v: 2.67 },
      { k: "hsrc", n: "Өндрийн эх үүсвэр", opts: [["baro", "барометр ±2 м"], ["lev", "нивелир ±1 см"], ["rtk", "RTK ±3 см"]], v: "rtk" },
      { k: "loop", n: "Гогцооны хугацаа", u: "ц", min: 0.5, max: 4, step: 0.5, v: 2 },
      { k: "ter", n: "Рельеф", opts: [["flat", "тэгш"], ["hill", "толгодтой"]], v: "hill" },
      { k: "msh", n: "Загварын хэлбэр", opts: Object.entries(SHN), v: "sph" },
      { k: "md", n: "Загвар Δρ", u: "г/см³", min: -3, max: 3, step: 0.05, v: 1.5 },
      { k: "mx", n: "Загвар x₀ (хувь)", min: 0, max: 1, step: 0.002, v: 0.5, fmt: (v) => nf(v * L0(), 0) + " м" },
      { k: "mz", n: "Загвар гүн z", min: 0, max: 3.7, step: 0.01, v: 1.7, fmt: (v) => nf(10 ** v, 1) + " м" },
      { k: "mr", n: "R / хагас өргөн / зузаан", min: -0.5, max: 3.5, step: 0.01, v: 1.4, fmt: (v) => nf(10 ** v, 1) + " м" },
    ],
    actions: [{ k: "read", n: "Тэгшилж унших (пикет)", pri: true, icon: "play" }, { k: "auto", n: "Автомат: гогцоогоор", icon: "play" }, { k: "base", n: "Суурь цэгт буцах", icon: "reset" }, { k: "red", n: "Засвар (дараагийн шат)", icon: "play" }, { k: "net", n: "Неттлтоны шүүрдэлт", icon: "play" }, { k: "fit", n: "Загвар тааруулах", icon: "play" }, { k: "rec", n: "Тайлал бүртгэх", icon: "play" }],
    chart: { x: "Пикет, м", y: "мГал (дундажаас хазайлт)", type: "line", series: [{ n: "Ажиглалт (дрейф зассан)", c: "#64748b" }, { n: "Чөлөөт агаар", c: "#f59e0b" }, { n: "Буге", c: "#2563eb" }, { n: "Загвар", c: "#0f172a" }] },
    cols: ["Пикет", "Цаг", "Уншилт, мГал", "Дрейф", "h, м", "Чөл. агаар", "Буге", "BA, мГал"],
    view: { pos: [-1.3, 7.6, 17.6], target: [-1.5, 1.3, -0.6] },
    reset() {
      stns = []; bases = []; st = 0; tNow = 480; anim = null; stage = 0; stageVis = 0; net = null; fit = null; fitBg = null; auto = false; curX = 0; sinceBase = 0;
      const t = tg(); X.setParam("msh", t.hidden ? "cyl" : t.sh); X.setParam("md", t.hidden ? 0.3 : t.d); X.setParam("mx", 0.5); X.setParam("mz", lg(t.z * 1.6).toFixed(2)); X.setParam("mr", lg(t.R * 0.8).toFixed(2));
      X.plotClear(); X.result(null); X.act("auto", { on: false }); X.act("fit", { on: false });
      placeStakes(); placeCrew(0, 0); analyze(); plotAll(); drawOv(); drawFace(); screen(["CG-5   ТЭГШЛЭЭГҮЙ", "-- ----.--- мГал", "08:00"]); bubble(0.6, -0.4);
    },
    onParam(k) {
      if (k === "tgt" || k === "ter") { X.setParam("dx", tg().dx); buildDio(); X.clearRows(); I.reset(); return; }
      if (k === "dx" || k === "hsrc") { X.clearRows(); I.reset(); return; }
      if (k === "rb") { net = null; reduceAll(); return; }
      if (k === "loop") return;
      if (/^m[xzrd]$|^msh$/.test(k)) { analyze(); plotAll(); drawOv(); faceDirty = true; }
    },
    onAction(k) {
      if (k === "read") { if (!anim) reading(); }
      else if (k === "auto") { auto = !auto; X.act("auto", { on: auto }); if (auto && !anim) reading(); }
      else if (k === "base") { if (!anim) backToBase(); }
      else if (k === "red") { if (stns.length < 2) { X.note("Эхлээд хэмжилт хийнэ үү", true); return; } if (bases.length < 2) X.note("Гогцоо хаагдаагүй — дрейфийг тооцоолох боломжгүй (суурьт буцна уу)", true);
        stage = Math.min(5, stage + 1); net = null; if (stage === 1) X.step(3); if (stage >= 3) X.step(4); X.note(`${stage}. ${SGN[stage]}` + (stage === 5 && !hills() ? " — тэгш газарт рельефийн засвар бараг 0" : "")); plotAll(); }
      else if (k === "net") startNet();
      else if (k === "fit") { if (fit) { fit = null; X.act("fit", { on: false }); summary(); } else startFit(); }
      else if (k === "rec") { if (stns.length < 5) { X.note("Өгөгдөл хангалтгүй", true); return; } summary(); }
    },
    tick(dt, t) {
      if (anim) {
        anim.t += dt;
        if (anim.k === "walk" || anim.k === "base") { const to = anim.k === "base" ? 0 : anim.to, from = anim.k === "base" ? anim.x0 : anim.from, dur = Math.min(1.2, 0.3 + Math.abs(to - from) / L0() * 2.5), u = clamp(anim.t / dur, 0, 1); curX = lerp(from, to, ease(u)); placeCrew(curX, t * 12);
          if (u >= 1) anim = { k: "level", t: 0, kind: anim.k, tm: anim.tm }; }
        else if (anim.k === "level") { const u = clamp(anim.t / 1.2, 0, 1); bubble(0.6 * (1 - ease(u)) * Math.cos(t * 3), -0.4 * (1 - ease(u))); placeCrew(curX, 0);
          if (gT(dt)) screen(u < 0.5 ? ["ТЭГШЛЭЖ БАЙНА…", `X ${nfs(60 * (1 - u), 0)}″  Y ${nfs(-35 * (1 - u), 0)}″`] : ["УНШИЖ БАЙНА (60 с)…", `${hhmm(tNow)}`, `±${nf(0.02 * (1.2 - u), 3)} мГал`]);
          if (u >= 1) { const kd = anim.kind, tm = anim.tm; anim = null; if (kd === "base") finishBase(); else finishStation(curX, tm); const s = kd === "base" ? bases[bases.length - 1] : stns[stns.length - 1]; screen([`${s.R.toFixed(3)} мГал`, `${hhmm(s.t)}  x = ${nf(curX, 0)} м`, `SD 0.004  N=60`]); placeStakes();
            if (auto) { const xs = stationXs(); if (kd !== "base" && sinceBase / 60 >= +X.p.loop) backToBase(); else if (st < xs.length) reading(); else if (kd !== "base") backToBase(); else { auto = false; X.act("auto", { on: false }); X.note("Профайл дууслаа, гогцоо хаагдлаа — засвар хийнэ үү"); } } } }
      }
      if (Math.abs(stageVis - stage) > 1e-3) { stageVis += clamp(stage - stageVis, -dt * 1.4, dt * 1.4); if (gO(dt)) drawOv(); }
      if (fit && gI(dt)) fitStep();
      if (faceDirty && gF(dt)) drawFace();
    },
    read() {
      const s = stns[stns.length - 1], r = res || {}, b2 = bases.length > 1 ? (bases[bases.length - 1].R - bases[bases.length - 2].R) / ((bases[bases.length - 1].t - bases[bases.length - 2].t) / 60) : null;
      return [["Уншилт", s ? s.R.toFixed(3) : bases.length ? bases[bases.length - 1].R.toFixed(3) : "—", "мГал"], ["Дрейф", b2 != null ? nfs(b2, 4) : "—", "мГал/ц"], ["Өргөрөг g_φ", s ? nf(s.lat, 2) : "—", "мГал"], ["Чөлөөт агаар +0.3086h", s ? nf(0.3086 * s.hm, 3) : "—", "мГал"], ["Буге −0.04193ρh", s ? nfs(-0.04193 * rB() * s.hm, 3) : "—", "мГал"], ["Рельеф TC", s ? nf(rB() * tcU(s.x), 3) : "—", "мГал"], ["BA", s && s.ba != null ? nf(s.ba, 3) : "—", "мГал"],
        ["Далайц", nfs(r.amp, 3), "мГал"], ["x½", nf(r.xh, 0), "м"], ["Гүн (бөмбөрцөг)", nf(r.zS, 0), "м"], ["Илүүдэл масс", r.M3 != null && modelP().sh === "sph" ? (r.M3 / 1000).toExponential(2) + " мян.т" : r.M2 != null ? nf(r.M2, 0) + " т/м" : "—"], ["Тааралт", nf(r.mis, 3), "мГал"],
        ["Алдаа: өндөр/дрейф/уншилт", `${nf(hErr() * (0.3086 - 0.04193 * rB()), 3)} / ${nf(0.012 * (+X.p.loop) ** 2, 3)} / 0.005`, "мГал"], ["BA–h хамаарал r", nf(r.corrT, 2)]];
    },
    busy: () => !!anim || !!fit || auto,
    snap: () => ({ stns, bases, st, tNow, stage }),
    load(s) { if (!s) return; stns = Array.isArray(s.stns) ? s.stns : []; bases = Array.isArray(s.bases) ? s.bases : []; st = s.st | 0; tNow = +s.tNow || 480; stage = stageVis = clamp(s.stage | 0, 0, 5); if (bases.length) reduceAll(); placeStakes(); },
  };
  const gT = gate(6), gO = gate(15), gI = gate(8), gF = gate(10);
  shadow(grav); shadow(rtk);
  return I;
};

/* ======================= refr — Сейсмийн хугарсан долгионы арга ======================= */
// Хэвтээ давхаргат орчин: шууд долгион t = |d|/V₁; k-р хилийн толгой долгион (V_k нь дээрх бүх V_i-ээс их үед л үүснэ):
// t = |d|/V_k + Σ 2h_i·cos θ_ik/V_i, sin θ_ik = V_i/V_k; критик зай x_kr = Σ 2h_i·tg θ_ik.
// Налуу хил (2 давхарга): t = |d|·sin(θc ± δ)/V₁ + 2h⊥·cos θc/V₁, h⊥ — цохилтын цэг доорх перпендикуляр гүн
const RSITES = {
  sed: { n: "Сэвсгэр хурдас — үндсэн чулуулаг", V: [550, 4200], h: [7], geo: ["Сэвсгэр элс, хайрга", "Боржин (үндсэн чулуулаг)"], seed: 3 },
  wt: { n: "Усны түвшин (хуурай / ханасан элс)", V: [420, 1650], h: [3.5], geo: ["Хуурай элс", "Усаар ханасан элс (УГТ-аас доош)"], seed: 5 },
  dip: { n: "Налуу хил 8°", V: [650, 3200], h: [6], dip: 8, geo: ["Хурдас", "Өгөршсөн занар (хил 8° налуу)"], seed: 7 },
  three: { n: "Гурван давхарга", V: [400, 1500, 4500], h: [3, 8], geo: ["Хуурай хөрс", "Усаар ханасан элс", "Цул чулуулаг"], seed: 9 },
  perm: { n: "Цэвдэг (хурдны инверс)", V: [3200, 1700, 4300], h: [5, 12], geo: ["Цэвдэг — хөлдүү хурдас", "Талик — гэсгэлэн устай хурдас", "Үндсэн чулуулаг"], seed: 11 },
};
// цохилт xs, геофон xr (м) → ирэлтүүд [{k, t (мс)}]: k = 0 — шууд, k ≥ 1 — k-р хилийн толгой долгион
function refrEv(S, xs, xr) {
  const d = Math.abs(xr - xs), V = S.V, out = [{ k: 0, t: d / V[0] * 1000 }];
  if (S.dip) {
    const dl = S.dip * D2R, th = Math.asin(V[0] / V[1]), hp = Math.max(0.3, (S.h[0] + xs * Math.tan(dl)) * Math.cos(dl)), sg = xr >= xs ? 1 : -1;
    if (d >= 2 * hp * Math.tan(th)) out.push({ k: 1, t: (d * Math.sin(th + sg * dl) + 2 * hp * Math.cos(th)) / V[0] * 1000 });
    return out;
  }
  for (let k = 1; k < V.length; k++) {
    let ok = true; for (let i = 0; i < k; i++) if (V[i] >= V[k]) ok = false; if (!ok) continue;
    let ti = 0, xc = 0; for (let i = 0; i < k; i++) { const s = V[i] / V[k], c = Math.sqrt(1 - s * s); ti += 2 * S.h[i] * c / V[i]; xc += 2 * S.h[i] * s / c; }
    if (d >= xc) out.push({ k, t: (d / V[k] + ti) * 1000 });
  }
  return out;
}
// хамгийн бага квадратын шулуун (P[a..b−1]) ба 1–3 хэсэгт хуваах (BIC) — годографын шулуун хэсгүүд
function lsqSeg(P, a, b) {
  let sx = 0, sy = 0, sxx = 0, sxy = 0; const n = b - a;
  for (let i = a; i < b; i++) { const [x, y] = P[i]; sx += x; sy += y; sxx += x * x; sxy += x * y; }
  const den = n * sxx - sx * sx; if (!(Math.abs(den) > 1e-9)) return null;
  const m = (n * sxy - sx * sy) / den, c = (sy - m * sx) / n; let e = 0; for (let i = a; i < b; i++) e += (P[i][1] - m * P[i][0] - c) ** 2;
  return { m, b: c, e, i0: a, i1: b - 1 };
}
function segFit(P) {
  const n = P.length; if (n < 3) return null; let best = null;
  const tryS = (segs) => {
    if (segs.some((q) => !q || !(q.m > 0))) return; for (let j = 1; j < segs.length; j++) if (!(segs[j].m < segs[j - 1].m * 0.92)) return;
    const e = segs.reduce((s, q) => s + q.e, 0), bic = n * Math.log(Math.max(e, 0.02 * n) / n) + 1.5 * (3 * segs.length - 1) * Math.log(n);
    if (!best || bic < best.bic) best = { segs, e, bic, rms: Math.sqrt(e / Math.max(1, n - 2 * segs.length)) };
  };
  tryS([lsqSeg(P, 0, n)]);
  for (let b1 = 3; b1 <= n - 4; b1++) { tryS([lsqSeg(P, 0, b1), lsqSeg(P, b1, n)]); for (let b2 = b1 + 4; b2 <= n - 4; b2++) tryS([lsqSeg(P, 0, b1), lsqSeg(P, b1, b2), lsqSeg(P, b2, n)]); }
  return best;
}
const rippa = (v) => v < 2000 ? "хусаж ухна (D9 риппер)" : v < 2500 ? "заагийн — хүнд риппер / сул тэсэлгээ" : "тэсэлгээ шаардлагатай";
const vCol = (v) => ramp([[0, "#e3c48d"], [0.25, "#c09a63"], [0.45, "#8e9a72"], [0.7, "#7d8796"], [1, "#4b5563"]], (v - 300) / 4500);
GP.refr = (X) => {
  let loading = false; const doSync = () => { if (!loading) X.sync(); }, nt = (m, bad) => { if (!loading) X.note(m, bad); };
  const site = () => RSITES[X.p.site] || RSITES.sed;
  const NG = 24, DW = 15, DH = 3.0;
  const dio = diorama(X, { w: DW, h: DH, d: 3.0, z: -1.75, px: 2048, top: "#9c8f62", top2: "#857a50", seed: 13 });
  X.tag(dio.face, "Зүсэлт (босоо масштабыг томруулсан): давхаргууд, долгионы фронт — шууд, толгой (хугарсан) долгион");
  X.tag(dio.top, "Сейсмийн шугам: 24 босоо геофон тэнцүү алхмаар нэг шулуунд");
  const zL = dio.z0 + 0.55, TY = dio.topY(0);
  /* ---- 3D: геофон, кабель, лантуу, сейсмостанц, зөөврийн компьютер ---- */
  const geos = [], cabs = [];
  for (let i = 0; i < NG; i++) {
    const g = new T.Group(), sp = X.cyl(0.012, 0.004, 0.14, "#9ca3af", { m: 0.8, r: 0.3 }); sp.position.y = -0.14; g.add(sp);
    g.add(X.cyl(0.045, 0.05, 0.09, "#16a34a", { r: 0.5 })); const cp = X.cyl(0.03, 0.03, 0.03, "#1f2937"); cp.position.y = 0.09; g.add(cp);
    X.add(g); geos.push(g); if (i) cabs.push(X.add(rod(X, 0.009, "#f59e0b")));
  }
  X.tag(geos[0], "Босоо геофон 10 Гц — шонг хөрсөнд бүрэн суулгаж, босоо байрлуулна");
  const lead = X.add(rod(X, 0.012, "#f59e0b"));
  const plate = X.cyl(0.09, 0.09, 0.02, "#6b7280", { m: 0.7, r: 0.35 }); X.add(plate); X.tag(plate, "Цохих ган хавтан — лантуун дээрх триггер бичлэгийг эхлүүлнэ");
  const op = person(X, { s: 0.5, c: "#dc2626" }); X.add(op.g); X.tag(op.g, "Лантуутай ажилтан: хамгаалалтын шил, гутал");
  const ham = new T.Group(); { ham.add(X.cyl(0.009, 0.009, 0.36, "#92400e")); const hh = X.box(0.12, 0.07, 0.07, "#374151", { m: 0.6 }); hh.position.y = 0.34; ham.add(hh); }
  ham.position.y = -0.3; ham.rotation.x = Math.PI; op.arms[1].add(ham);
  const stn = instrument(X, { w: 2.5, h: 1.25, d: 1.8, color: "#e2e8f0", label: "СЕЙСМОСТАНЦ 24", spx: 420, bg: "#04140c" }); X.add(stn.g, 5.7, 0, 2.1, -0.3);
  X.tag(stn.g, "24 сувгийн инженерийн сейсмостанц: 24 бит, түүвэрлэлт 0.25 мс, нийлбэрчлэл (stack)");
  const lap = new T.Group(); X.add(lap, 2.1, 0, 2.3, -0.12);
  lap.add(X.rbox(2.1, 0.08, 1.45, 0.03, "#475569", { m: 0.4, r: 0.4 })); { const kb = X.box(1.8, 0.012, 0.62, "#1f2937"); kb.position.set(0, 0.08, 0.22); lap.add(kb); }
  const lid = new T.Group(); lid.position.set(0, 0.08, -0.7); lid.rotation.x = -0.26; lap.add(lid);
  { const lb = X.rbox(2.1, 1.38, 0.05, 0.03, "#475569"); lb.position.z = -0.03; lid.add(lb); }
  const ls = X.screen(1.96, 1.24, { px: 640, bg: "#ffffff" }); ls.mesh.position.set(0, 0.69, 0.0); lid.add(ls.mesh);
  X.tag(lap, "Зөөврийн компьютер: сейсмограмм, анхны ирэлт сонгох, годограф");
  const lbS = X.label("", [0, TY + 1.45, zL], { cls: "big" });
  const ov = X.overlay({ title: "Сейсмограмм ба анхны ирэлт", w: 340, h: 292 });

  /* ---- төлөв ---- */
  let rec = null, recs = {}, picks = {}, fits = {}, sec = null, nShot = 0, anim = null, reveal = false, faceDirty = true, ovDirty = true, tau = null;
  const SHN = { start: "эхэнд", end: "төгсгөлд", mid: "дунд", off: "гадагш 15 м" };
  const dxm = () => +X.p.dx, gx = (i) => i * dxm();
  const shotX = (k = X.p.shot) => { const dx = dxm(); return k === "end" ? (NG - 1) * dx + dx / 2 : k === "mid" ? (NG - 1) * dx / 2 : k === "off" ? -15 : -dx / 2; };
  const span = () => { const dx = dxm(); return [Math.min(-dx, X.p.shot === "off" || picks.off ? -16 : -dx), (NG - 1) * dx + dx]; };
  const sxm = (x) => { const [a, b] = span(); return -7 + (x - a) / (b - a) * 14; };
  const NZ = { calm: [0.004, 0.002], wind: [0.013, 0.006], road: [0.008, 0.03] };
  function synth(shot, stk, n0) {
    const S = site(), xs = shotX(shot), dt = 0.25, nz = NZ[X.p.noise] || NZ.calm, evs = [], first = []; let tmax = 0;
    for (let i = 0; i < NG; i++) { const e = refrEv(S, xs, gx(i)); evs.push(e); const f = e.reduce((a, q) => (q.t < a.t ? q : a)); first.push(f); tmax = Math.max(tmax, f.t); }
    const recMs = clamp(Math.ceil((tmax * 1.6 + 30) / 25) * 25, 75, 500), ns = Math.round(recMs / dt), tr = [], amp = [], sig = [];
    const vr = 0.46 * S.V[0]; // Рэлейн долгион ≈ 0.92·Vs, Vs ≈ V₁/2
    for (let i = 0; i < NG; i++) {
      const d = Math.abs(gx(i) - xs), a = new Float32Array(ns), r = rng(hsh(S.seed, xs, dxm(), stk, n0, i, nz[0] * 1000));
      const add = (t0, A, f) => { const w = 1.6 / f * 1000, i0 = Math.max(0, Math.floor((t0 - w) / dt)), i1 = Math.min(ns - 1, Math.ceil((t0 + w) / dt)); for (let j = i0; j <= i1; j++) a[j] += A * ricker(f, (j * dt - t0) / 1000); };
      let A1 = 0;
      for (const e of evs[i]) { const A = e.k === 0 ? Math.pow(8 / (8 + d), 1.2) : 0.6 * (15 / (15 + d)) * (e.k === 2 ? 0.85 : 1), f = e.k === 0 ? 90 / (1 + d / 120) : 75 / (1 + d / 160); add(e.t, A, f); if (e === first[i]) A1 = A; }
      // биеийн долгион тэг фазтай (оргил = ирэлт); гадаргын ба агаарын долгион шалтгаант (эхлэл = ирэлт, төв +0.8/f)
      const gr = 1.8 * Math.pow(6 / (6 + d), 0.55), tg = d / vr * 1000; add(tg + 800 / 24, gr, 24); add(tg + 22 + 800 / 17, -0.6 * gr, 17); // гадаргын (Рэлей) долгион
      add(d / 340 * 1000 + 800 / 140, 0.18 * 8 / (8 + d), 140); // агаарын долгион (лантууны дуу)
      const sn = nz[0] / Math.sqrt(stk), sl = nz[1] / Math.sqrt(stk), p1 = r() * TAU, p2 = r() * TAU, f1 = 8 + r() * 5, f2 = 13 + r() * 6;
      for (let j = 0; j < ns; j++) { const t = j * dt / 1000; a[j] += sn * gss(r) + sl * (Math.sin(TAU * f1 * t + p1) + 0.6 * Math.sin(TAU * f2 * t + p2)); }
      tr.push(a); amp.push(A1); sig.push(Math.hypot(sn, sl * 0.83));
    }
    return { shot, xs, stk, n0, ns, dt, recMs, tr, amp, sig, first: first.map((f) => f.t), fk: first.map((f) => f.k) };
  }
  const getRec = (shot) => { const q = recs[shot]; if (!q) return null; if (rec && rec.shot === shot && rec.stk === q.stk && rec.n0 === q.n0) return rec; return synth(shot, q.stk, q.n0); };
  // автомат сонголт: босго (4σ шуугиан) давсны дараах анхны эерэг оргил (тэг фазын импульсийн төв), параболоор нарийвчилна
  function autoPick(R, i) {
    const a = R.tr[i], A = R.amp[i], sg = R.sig[i], thr = Math.max(4.2 * sg, 0.22 * A), ns = R.ns, win = Math.round(20 / R.dt);
    let j0 = -1; for (let j = 0; j < ns; j++) if (Math.abs(a[j]) > thr) { j0 = j; break; }
    if (j0 < 0) return null;
    let jm = -1; for (let j = Math.max(2, j0); j < Math.min(ns - 2, j0 + win); j++) if (a[j] > thr && a[j] >= a[j - 1] && a[j] >= a[j + 1] && a[j] >= a[j - 2] && a[j] >= a[j + 2]) { jm = j; break; }
    if (jm < 0) jm = j0;
    const y0 = a[Math.max(0, jm - 1)], y1 = a[jm], y2 = a[Math.min(ns - 1, jm + 1)], dd = y0 - 2 * y1 + y2, off = Math.abs(dd) > 1e-9 ? clamp(0.5 * (y0 - y2) / dd, -0.5, 0.5) : 0;
    const r = rng(hsh(R.n0, i, R.stk, 77));
    return +((jm + off) * R.dt + gss(r) * clamp(0.25 + 1.2 * sg / Math.max(A, 1e-6), 0.25, 2)).toFixed(2);
  }
  function doPick() {
    const R = rec; if (!R) { nt("Эхлээд цохилт хийж бичлэг авна уу", true); return; }
    picks[R.shot] = R.tr.map((_, i) => { const t = autoPick(R, i); return t == null ? null : { a: t, t }; });
    const bad = picks[R.shot].filter((p) => !p).length; if (bad) nt(`${bad} сувагт анхны ирэлт шуугианаас ялгагдсангүй — нийлбэрчлэлийг нэмнэ үү`, true);
    X.setParam("nd", 0); X.step(2); if (fits[R.shot]) doFit(true); plotAll(); rows(); ovDirty = true; doSync();
  }
  const ptsOf = (shot) => { const pk = picks[shot]; if (!pk) return []; const xs = shotX(shot); return pk.map((p, i) => (p ? [Math.abs(gx(i) - xs), p.t] : null)).filter(Boolean).sort((a, b) => a[0] - b[0]); };
  function doFit(quiet) {
    const shot = X.p.shot, P = ptsOf(shot); if (P.length < 4) { if (!quiet) nt("Эхлээд энэ цохилтын анхны ирэлтийг сонгоно уу", true); return; }
    const f = segFit(P); if (!f) return; fits[shot] = f; X.step(3); plotAll(); ovDirty = true;
    if (!quiet) { const v = f.segs.map((q) => nf(1000 / q.m, 0)).join(" → "); nt(`Годограф: ${f.segs.length} шулуун хэсэг, V = ${v} м/с, RMS ${nf(f.rms, 2)} мс`); }
  }
  const tFit = (f, d) => Math.min(...f.segs.map((q) => q.m * d + q.b));
  function plotAll() {
    const pf = (shot) => (picks[shot] || []).map((p, i) => (p ? [+gx(i).toFixed(2), p.t] : null)).filter(Boolean);
    const fw = picks.start ? "start" : picks.off ? "off" : null;
    X.plotSet(0, fw ? pf(fw) : []); X.plotSet(1, pf("end")); X.plotSet(4, pf("mid"));
    const fl = (shot) => { const f = fits[shot]; if (!f) return []; const xs = shotX(shot), xx = [xs, ...Array.from({ length: NG }, (_, i) => gx(i))].sort((a, b) => a - b); return xx.map((x) => [+x.toFixed(2), +tFit(f, Math.abs(x - xs)).toFixed(2)]); };
    X.plotSet(2, fw ? fl(fw) : []); X.plotSet(3, fl("end"));
  }
  function rows() {
    X.clearRows(); const F = picks.start || picks.off || picks.mid, R = picks.end; if (!F && !R) return;
    for (let i = 0; i < NG; i++) X.row([i + 1, +gx(i).toFixed(1), F && F[i] ? F[i].t : "—", R && R[i] ? R[i].t : "—"]);
  }
  /* ---- зүсэлт тооцоолох ---- */
  function section() {
    const F = fits.start || fits.off, Rv = fits.end, A = F || Rv, S = site();
    if (!A) { nt("Эхлээд годографын шулуунуудыг тааруулна уу («Шулуун тааруулах»)", true); return; }
    const v1s = [F, Rv].filter(Boolean).map((f) => 1000 / f.segs[0].m), V1 = v1s.reduce((a, b) => a + b, 0) / v1s.length;
    const o = { V1, n: A.segs.length, rms: Math.max(F ? F.rms : 0, Rv ? Rv.rms : 0) };
    if (A.segs.length >= 2) {
      const two = F && Rv && F.segs.length >= 2 && F.segs.length === Rv.segs.length;
      if (two) {
        o.Vd = 1000 / F.segs[1].m; o.Vu = 1000 / Rv.segs[1].m; const a = Math.asin(clamp(V1 / o.Vd, -1, 1)), b = Math.asin(clamp(V1 / o.Vu, -1, 1));
        o.thc = (a + b) / 2; o.dip = (a - b) / 2 * R2D; o.V2 = V1 / Math.sin(o.thc);
        o.hF = F.segs[1].b / 1000 * V1 / (2 * Math.cos(o.thc)); o.hR = Rv.segs[1].b / 1000 * V1 / (2 * Math.cos(o.thc));
      } else { o.V2 = 1000 / A.segs[1].m; o.thc = Math.asin(clamp(V1 / o.V2, -1, 1)); const h = A.segs[1].b / 1000 * V1 / (2 * Math.cos(o.thc)); if (F) o.hF = h; else o.hR = h; }
      o.xc = (A.segs[1].b - A.segs[0].b) / (A.segs[0].m - A.segs[1].m);
      if (A.segs.length >= 3) {
        const V3s = [F, Rv].filter((f) => f && f.segs.length >= 3).map((f) => 1000 / f.segs[2].m); o.V3 = V3s.reduce((a, b) => a + b, 0) / V3s.length;
        const h1 = o.hF ?? o.hR, c13 = Math.sqrt(Math.max(0, 1 - (V1 / o.V3) ** 2)), c23 = Math.sqrt(Math.max(0, 1 - (o.V2 / o.V3) ** 2));
        o.h2 = (A.segs[2].b / 1000 - 2 * h1 * c13 / V1) * o.V2 / (2 * Math.max(c23, 0.05));
      }
    }
    // reciprocal: эсрэг цохилтын цэг дээрх шууд цохилтын хугацаа ≈ шууд цохилтын цэг дээрх эсрэг цохилтын хугацаа
    if (F && Rv) { const xf = shotX(fits.start ? "start" : "off"), xr = shotX("end"); o.tAB = tFit(F, Math.abs(xr - xf)); o.tBA = tFit(Rv, Math.abs(xr - xf)); }
    sec = o; reveal = true; faceDirty = true; X.step(5);
    // үнэн утга
    const hp = (xs) => S.dip ? (S.h[0] + xs * Math.tan(S.dip * D2R)) * Math.cos(S.dip * D2R) : S.h[0];
    const vRef = o.V3 || o.V2 || V1;
    let html = `Годограф: <b>${o.n}</b> шулуун хэсэг, V₁ = <b>${nf(V1, 0)}</b> м/с`;
    if (o.n < 2) html += `. Хилээс ирсэн толгой долгион ажиглагдсангүй — <b>нэг л хуурмаг давхарга</b>.` + (X.p.site === "perm" ? ` Бодит зүсэлтэд цэвдгийн (V = ${S.V[0]} м/с) доор талик (V = ${S.V[1]} м/с) бий: <b>хурдны инверс</b> нь эхний ирэлтэд огт харагддаггүй, шугамыг уртасгавал гүний чулуулгийн (${S.V[2]} м/с) хилийг хэт гүн гэж тооцно.` : ` Шугамыг уртасгах (Δx ихэсгэх) эсвэл гадна цохилт хийнэ үү.`);
    else {
      html += o.Vd ? `, V<sub>d</sub> = ${nf(o.Vd, 0)}, V<sub>u</sub> = ${nf(o.Vu, 0)} м/с → θ<sub>c</sub> = ${nf(o.thc * R2D, 1)}°, налуу δ = <b>${nfs(o.dip, 1)}°</b>, жинхэнэ V₂ = <b>${nf(o.V2, 0)}</b> м/с` : `, V₂ = <b>${nf(o.V2, 0)}</b> м/с (нэг талын цохилт — хилийг хэвтээ гэж үзэв)`;
      html += `; x<sub>c</sub> = ${nf(o.xc, 1)} м. Хилийн гүн (перпендикуляр): ${o.hF != null ? `шууд цохилтын доор <b>${nf(o.hF, 1)} м</b>` : ""}${o.hF != null && o.hR != null ? ", " : ""}${o.hR != null ? `эсрэг цохилтын доор <b>${nf(o.hR, 1)} м</b>` : ""}.`;
      if (o.V3) html += ` Гурав дахь давхарга V₃ = <b>${nf(o.V3, 0)}</b> м/с, h₂ = <b>${nf(o.h2, 1)} м</b> → гүн ${nf((o.hF ?? o.hR) + o.h2, 1)} м.`;
      if (o.tAB != null) html += ` Reciprocal хугацаа: ${nf(o.tAB, 1)} / ${nf(o.tBA, 1)} мс (зөрүү ${nf(Math.abs(o.tAB - o.tBA), 1)} мс).`;
    }
    html += `<br>Сонголтын тодорхойгүй байдал ±${nf(o.rms, 2)} мс. Сийрэгжих чадвар (V = ${nf(vRef, 0)} м/с): <b>${rippa(vRef)}</b>.`;
    html += `<br><i>Бодит загвар:</i> V = ${S.V.join(" / ")} м/с, h = ${S.h.join(" / ")} м${S.dip ? `, налуу ${S.dip}°, шууд цохилтын доор h⊥ = ${nf(hp(shotX("start")), 1)} м, эсрэгийн доор ${nf(hp(shotX("end")), 1)} м` : ""}.`;
    html += `<br>Хугарлын арга зөвхөн дээрхээсээ хурдан давхаргыг «хардаг» — цэвдгийн бүрхэвч доорх гэсгэлэн хөрсийг нууна.`;
    X.result(html); doSync();
  }
  /* ---- 2D: сейсмограмм (оверлей ба компьютерын дэлгэц) ---- */
  function drawGather(c, W, H, prog = 1) {
    const k = W / 340; c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, H);
    const R = rec, l = 30 * k, r = 6 * k, t = 26 * k, b = 16 * k, pw = W - l - r, ph = H - t - b;
    if (!R) { txt(c, "Бичлэг алга — «Цохих (бичлэг авах)»", W / 2, H / 2, { a: "center", f: F(12 * k, 700), c: "#64748b" }); return; }
    const tm = R.recMs, sy = (ms) => t + ms / tm * ph, cw = pw / NG, sx = (i) => l + (i + 0.5) * cw, gn = +X.p.gain || 1, chs = (+X.p.ch | 0) - 1;
    c.strokeStyle = "#e2e8f0"; c.lineWidth = 1; c.font = F(9 * k, 600);
    for (const v of ticks(0, tm, 6)) { const y = sy(v); c.beginPath(); c.moveTo(l, y); c.lineTo(l + pw, y); c.stroke(); txt(c, String(v), l - 3 * k, y, { f: F(9 * k, 600), c: "#475569", a: "right" }); }
    c.fillStyle = "rgba(250,204,21,.25)"; if (chs >= 0) c.fillRect(sx(chs) - cw / 2, t, cw, ph);
    for (let i = 0; i < NG; i += 1) if (i % 4 === 0 || i === NG - 1) txt(c, String(i + 1), sx(i), t - 6 * k, { f: F(8.5 * k, 700), c: "#334155", a: "center" });
    const nShow = Math.max(2, Math.floor(R.ns * clamp(prog, 0, 1)));
    for (let i = 0; i < NG; i++) {
      const a = R.tr[i], t0 = R.first[i]; let nrm = 1e-6; for (let j = Math.max(0, Math.floor((t0 - 3) / R.dt)); j < Math.min(R.ns, Math.ceil((t0 + 12) / R.dt)); j++) nrm = Math.max(nrm, Math.abs(a[j]));
      nrm = Math.max(nrm, 3 * R.sig[i]);
      wiggle(c, a.subarray(0, nShow), sx(i), t, ph / R.ns, 0.45 * cw * gn / nrm, { clip: 0.95 * cw, c: "#0f172a", fc: "#0f172a", lw: 0.7 * k });
    }
    const pk = picks[R.shot];
    if (pk && prog >= 1) { c.strokeStyle = "#e11d48"; c.lineWidth = 2 * k; pk.forEach((p, i) => { if (!p) return; const y = sy(p.t); c.beginPath(); c.moveTo(sx(i) - cw * 0.45, y); c.lineTo(sx(i) + cw * 0.45, y); c.stroke(); }); }
    const f = fits[R.shot];
    if (f && prog >= 1) { c.strokeStyle = "#2563eb"; c.lineWidth = 1.4 * k; c.setLineDash([5 * k, 4 * k]); c.beginPath(); for (let i = 0; i < NG; i++) { const y = sy(tFit(f, Math.abs(gx(i) - R.xs))); if (i) c.lineTo(sx(i), y); else c.moveTo(sx(i), y); } c.stroke(); c.setLineDash([]); }
    c.strokeStyle = "#94a3b8"; c.strokeRect(l, t, pw, ph);
    txt(c, `Цохилт: ${SHN[R.shot]} (x = ${nf(R.xs, 1)} м) · стек ${R.stk} · Δx ${dxm()} м`, l, 9 * k, { f: F(10 * k, 800), c: "#0f172a" });
    c.save(); c.translate(9 * k, t + ph / 2); c.rotate(-Math.PI / 2); txt(c, "t, мс", 0, 0, { f: F(9 * k, 800), c: "#334155", a: "center" }); c.restore();
    const sp = pk && pk[chs]; txt(c, `суваг ${chs + 1}: ${sp ? nf(sp.t, 2) + " мс" + (sp.t !== sp.a ? ` (гар ${nfs(sp.t - sp.a, 2)})` : "") : "—"}`, l + pw, H - 6 * k, { f: F(9 * k, 700), c: "#e11d48", a: "right" });
  }
  /* ---- 3D зүсэлтийн нүүр ---- */
  function zIf(S, k, x) { if (k <= 0) return 0; if (S.dip && k === 1) return Math.max(0.3, S.h[0] + x * Math.tan(S.dip * D2R)); let z = 0; for (let i = 0; i < k && i < S.h.length; i++) z += S.h[i]; return k > S.h.length ? 1e4 : z; }
  function drawFace() {
    const c = dio.c, W = dio.CW, H = dio.CH, S = site(), [xa, xb] = span(), nL = S.V.length;
    const zDeep = zIf(S, nL - 1, xb), zMax = Math.max(12, zDeep * 1.5), ky = H / zMax, px = (x) => dio.px(sxm(x)), xsh = rec ? rec.xs : shotX();
    c.fillStyle = "#6b5a45"; c.fillRect(0, 0, W, H);
    for (let k = 0; k < nL; k++) {
      c.beginPath(); for (let q = 0; q <= 40; q++) { const x = lerp(xa, xb, q / 40); const y = zIf(S, k, x) * ky; if (q) c.lineTo(px(x), y); else c.moveTo(px(x), y); }
      for (let q = 40; q >= 0; q--) { const x = lerp(xa, xb, q / 40); c.lineTo(px(x), Math.min(H, zIf(S, k + 1, x) * ky)); } c.closePath();
      c.fillStyle = mix(vCol(S.V[k]), "#e7dcc8", 0.25); c.fill();
      c.save(); c.clip(); const pr = rng(41 + k); c.fillStyle = "rgba(0,0,0,.13)"; for (let q = 0; q < 700; q++) { const x = pr() * W, y = pr() * H; if (S.V[k] > 2500) { c.fillRect(x, y, 12, 2); c.fillRect(x + 5, y - 5, 2, 12); } else c.fillRect(x, y, 3 + pr() * 3, 3); } c.restore();
      if (k) { c.strokeStyle = "rgba(30,20,10,.7)"; c.lineWidth = 3; c.beginPath(); c.moveTo(px(xa), zIf(S, k, xa) * ky); c.lineTo(px(xb), zIf(S, k, xb) * ky); c.stroke(); }
      const ym = (zIf(S, k, (xa + xb) / 2) + Math.min(zIf(S, k + 1, (xa + xb) / 2), zMax)) / 2 * ky;
      if (ym < H - 12) txt(c, S.geo[k] + (reveal ? ` · V = ${S.V[k]} м/с` : ""), 120, ym + (k === 0 ? 8 : 0), { f: F(24, 800), c: "#0f172a", halo: "rgba(255,255,255,.75)", hw: 5 });
    }
    // долгионы фронт (tau, мс)
    const V1 = S.V[0], kk = S.V.findIndex((v, i) => i > 0 && S.V.slice(0, i).every((u) => u < v));
    if (tau != null) {
      const r1 = V1 * tau / 1000, x0 = px(xsh), sc = 1;
      const pxm = px(1) - px(0);
      c.save(); c.beginPath(); for (let q = 0; q <= 40; q++) { const x = lerp(xa, xb, q / 40); c.lineTo(px(x), Math.min(H, zIf(S, 1, x) * ky)); } c.lineTo(px(xb), 0); c.lineTo(px(xa), 0); c.closePath(); c.clip();
      c.strokeStyle = "rgba(253,224,71,.95)"; c.lineWidth = 5; c.beginPath(); c.ellipse(x0, 0, r1 * pxm * sc, r1 * ky, 0, 0, Math.PI); c.stroke();
      if (kk > 0) { // толгой долгионы шулуун фронт: x·sinθ + (2h − z)·cosθ = V₁τ
        const th = Math.asin(V1 / S.V[kk]), h = zIf(S, kk, xsh); c.strokeStyle = "rgba(249,115,22,.95)"; c.lineWidth = 5;
        [-1, 1].forEach((sd) => { c.beginPath(); let on = false; for (let q = 0; q <= 20; q++) { const z = h * q / 20, X0 = (r1 - (2 * h - z) * Math.cos(th)) / Math.sin(th); if (X0 < (2 * h - z) * Math.tan(th)) { on = false; continue; } const xx = x0 + sd * X0 * pxm, yy = z * ky; if (on) c.lineTo(xx, yy); else { c.moveTo(xx, yy); on = true; } } c.stroke(); });
      }
      c.restore();
      if (S.V.length > 1) { // гүнд нэвтэрсэн фронт (ойролцоо)
        const h = zIf(S, 1, xsh), r2 = S.V[1] * (tau / 1000 - h / V1); if (r2 > 0) { c.save(); c.beginPath(); for (let q = 0; q <= 40; q++) { const x = lerp(xa, xb, q / 40); c.lineTo(px(x), zIf(S, 1, x) * ky); } c.lineTo(px(xb), H); c.lineTo(px(xa), H); c.closePath(); c.clip();
          c.strokeStyle = "rgba(56,189,248,.9)"; c.lineWidth = 4; c.beginPath(); c.ellipse(x0, h * ky, r2 * pxm, r2 * ky, 0, 0, Math.PI); c.stroke(); c.restore(); }
      }
      txt(c, `t = ${nf(tau, 1)} мс`, W - 20, 30, { f: F(26, 900), c: "#fde68a", a: "right", halo: "rgba(0,0,0,.5)" });
    } else if (rec) { // сонгосон суваг хүрэх цацрагийн зам
      const i = clamp((+X.p.ch | 0) - 1, 0, NG - 1), xr = gx(i), k = rec.fk[i]; c.strokeStyle = "rgba(255,255,255,.95)"; c.lineWidth = 4; c.setLineDash([14, 8]); c.beginPath();
      if (!k) { c.moveTo(px(xsh), 6); c.lineTo(px(xr), 6); }
      else { const sg = Math.sign(xr - xsh) || 1, down = [[xsh, 0]]; let x = xsh;
        for (let q = 0; q < k; q++) { const th = Math.asin(S.V[q] / S.V[k]), dz = zIf(S, q + 1, xsh) - zIf(S, q, xsh); x += sg * dz * Math.tan(th); down.push([x, zIf(S, q + 1, xsh)]); }
        const up = [[xr, 0]]; let xu = xr; for (let q = 0; q < k; q++) { const th = Math.asin(S.V[q] / S.V[k]), dz = zIf(S, q + 1, xr) - zIf(S, q, xr); xu -= sg * dz * Math.tan(th); up.push([xu, zIf(S, q + 1, xr)]); }
        const path = down.concat(up.reverse()); path.forEach(([x0, z0], q) => (q ? c.lineTo(px(x0), z0 * ky) : c.moveTo(px(x0), z0 * ky))); }
      c.stroke(); c.setLineDash([]);
      txt(c, `суваг ${i + 1}: ${k ? `${k}-р хилийн толгой долгион` : "шууд долгион"} (t = ${nf(rec.first[i], 1)} мс)`, px(xr) + (xr > (xa + xb) / 2 ? -14 : 14), 34, { f: F(22, 800), c: "#ffffff", a: xr > (xa + xb) / 2 ? "right" : "left", halo: "rgba(0,0,0,.55)" });
    }
    // цохилтын од, геофонууд
    c.fillStyle = "#dc2626"; c.beginPath(); c.arc(px(xsh), 6, 12, 0, TAU); c.fill();
    c.fillStyle = "#14532d"; for (let i = 0; i < NG; i++) c.fillRect(px(gx(i)) - 3, 0, 6, 14);
    // гүний шкал, босоо томруулга
    c.fillStyle = "rgba(15,23,42,.72)"; c.fillRect(0, 0, 84, H);
    for (const v of ticks(0, zMax, 5)) { const y = v * ky; if (y < 8 || y > H - 4) continue; c.fillStyle = "#e2e8f0"; c.fillRect(62, y - 1, 22, 2); txt(c, `${v}`, 56, y, { f: F(19, 700), c: "#e2e8f0", a: "right" }); }
    txt(c, "гүн, м", 42, 16, { f: F(15, 800), c: "#fde68a", a: "center" });
    const ve = (ky) / ((px(1) - px(0))); txt(c, `босоо масштаб ×${nf(ve, 1)}`, W - 20, H - 20, { f: F(20, 800), c: "#f8fafc", a: "right", halo: "rgba(0,0,0,.45)" });
    dio.refresh(); faceDirty = false;
  }
  function placeLine() {
    const y = TY; for (let i = 0; i < NG; i++) geos[i].position.set(sxm(gx(i)), y, zL);
    for (let i = 1; i < NG; i++) seg(cabs[i - 1], sxm(gx(i - 1)), y + 0.05, zL + 0.06, sxm(gx(i)), y + 0.05, zL + 0.06);
    seg(lead, sxm(gx(NG - 1)), y + 0.05, zL + 0.06, 5.0, 1.05, 1.25);
    const xs = sxm(rec ? rec.xs : shotX()); plate.position.set(xs, y, zL); op.g.position.set(xs - 0.02, y, zL - 0.32); op.g.rotation.y = 0;
  }
  function screen(lines) { setS(stn.scr, lines); }
  function idle() { screen(rec ? [`ЦОХИЛТ: ${SHN[rec.shot].toUpperCase()}`, `СТЕК ${rec.stk}  ${rec.recMs} мс`, `0.25 мс · 24 суваг`] : ["СЕЙСМОСТАНЦ БЭЛЭН", `Δx = ${dxm()} м`, "ТРИГГЕР: ЛАНТУУ"]); }
  function strike(hits, add) {
    if (anim) { nt("Өмнөх бичлэг дуусахыг хүлээнэ үү", true); return; }
    const shot = X.p.shot; if (!add) { nShot++; recs[shot] = { stk: 0, n0: nShot }; }
    else if (!recs[shot]) { nt("Энэ цэгээс бичлэг алга — эхлээд «Цохих»", true); return; }
    anim = { k: "swing", t: 0, n: hits, i: 0, shot }; rec = null; tau = null; placeLine(); ovDirty = true;
  }
  const I = {
    title: "Сейсмийн судалгаа: хугарсан долгионы арга — годограф, давхаргын хурд, гүн, налуу хил",
    goal: "Лантуугаар цохиж 24 геофоноор бичсэн сейсмограмм дээр <b>анхны ирэлт</b>-ийг сонгон шууд ба хугарсан долгионы годограф байгуулж, <b>V₁, V₂</b>, огтлолцлын хугацаа/эргэлтийн зайгаар <b>хилийн гүн</b>-ийг тодорхойлох; шууд ба эсрэг цохилтоор налуу хилийн өнцөг, жинхэнэ хурдыг бодох; далд давхарга, хурдны инверс (цэвдэг)-ийн хязгаарлалтыг ойлгож, чулуулгийн сийрэгжих чадварыг үнэлэх.",
    kit: ["24 сувгийн инженерийн сейсмостанц", "Босоо геофон 10–28 Гц 24 ш, сейсмийн кабель", "8 кг лантуу, цохих хавтан, триггер", "Туузан метр", "Зөөврийн компьютер"],
    theory: "<p><b>Шууд долгион:</b> t = x/V₁. <b>Толгой (хугарсан) долгион:</b> t = x/V₂ + t<sub>i</sub>, t<sub>i</sub> = 2h·cos θ<sub>c</sub>/V₁ = 2h·√(V₂² − V₁²)/(V₁·V₂), sin θ<sub>c</sub> = V₁/V₂. Огтлолцлын зай x<sub>c</sub> = 2h·√((V₂ + V₁)/(V₂ − V₁)); эндээс h = t<sub>i</sub>·V₁V₂/(2√(V₂² − V₁²)) = (x<sub>c</sub>/2)·√((V₂ − V₁)/(V₂ + V₁)). Толгой долгион критик зай x<sub>кр</sub> = 2h·tg θ<sub>c</sub>-ээс цааш л үүснэ.</p>" +
      "<p><b>Гурван давхарга:</b> t<sub>i2</sub> = 2h₁·cos θ₁₃/V₁ + 2h₂·cos θ₂₃/V₂, sin θ<sub>i3</sub> = V<sub>i</sub>/V₃.</p>" +
      "<p><b>Налуу хил (δ):</b> налуугийн дагуу доош цохиход хуурмаг хурд V<sub>d</sub> = V₁/sin(θ<sub>c</sub> + δ), өгсүүр V<sub>u</sub> = V₁/sin(θ<sub>c</sub> − δ); θ<sub>c</sub> = ½[asin(V₁/V<sub>d</sub>) + asin(V₁/V<sub>u</sub>)], δ = ½[asin(V₁/V<sub>d</sub>) − asin(V₁/V<sub>u</sub>)], жинхэнэ V₂ = V₁/sin θ<sub>c</sub>. Хоёр цохилтын харилцан (reciprocal) хугацаа тэнцүү байна. Жигд бус хилд саатлын хугацааны (delay-time) буюу Хагедорны «plus–minus» аргыг хэрэглэнэ.</p>" +
      "<p><b>Хязгаарлалт:</b> нимгэн эсвэл хурд нь завсрын давхарга эхний ирэлтэд гарахгүй (<b>далд давхарга</b>); <b>хурдны инверс</b> (V₂ &lt; V₁, жишээ нь цэвдгийн бүрхэвч доорх гэсгэлэн талик) толгой долгион үүсгэхгүй тул зүсэлтэд харагдахгүй, доорх хилийн гүнийг буруу тооцно.</p>" +
      "<p>Ердийн V<sub>p</sub> (м/с): хуурай сэвсгэр хөрс 300–600, усаар ханасан элс 1500–1800, цэвдэг 2500–4000, өгөршсөн чулуулаг 1200–2500, цул боржин 4500–6000. Сийрэгжих чадвар (D9 риппер): &lt; 2000 — хусна, 2000–2500 — заагийн, &gt; 2500 — тэсэлгээ. Нийлбэрчлэл N цохилтод S/N-ийг √N дахин сайжруулна.</p>",
    safety: "Лантуугаар цохихдоо нүдний шил, хөлөө хамгаалах; ойр хүн зогсохгүй; тэсрэх эх үүсвэр хэрэглэвэл тэсэлгээний дүрэм; замын хөдөлгөөн.",
    steps: ["Геофонуудыг 2–5 м алхмаар шулуун шугамд суулгаж кабельд холбоно", "Шугамын эхэнд хавтанг цохиж бичлэг авна (давтан цохиж нийлбэрчилнэ)", "Анхны ирэлтийг суваг бүрт сонгоно", "Годографын шулуун хэсгүүдээс V₁, V₂, t_i-г тодорхойлно", "Эсрэг талаас цохиж давтана", "Гүн, налууг тооцож зүсэлт байгуулна"],
    params: [
      { k: "site", n: "Талбай", opts: Object.entries(RSITES).map(([k, v]) => [k, v.n]), v: "sed" },
      { k: "dx", n: "Геофоны алхам Δx", u: "м", min: 1, max: 10, step: 0.5, v: 3 },
      { k: "shot", n: "Цохилтын цэг", opts: Object.entries(SHN), v: "start" },
      { k: "stk", n: "Нийлбэрчлэх цохилт", min: 1, max: 16, step: 1, v: 4 },
      { k: "noise", n: "Шуугиан", opts: [["calm", "нам гүм"], ["wind", "салхитай"], ["road", "зам ойрхон"]], v: "calm" },
      { k: "gain", n: "Дэлгэцийн өсгөлт", min: 0.25, max: 4, step: 0.05, v: 1, fmt: (v) => "×" + v.toFixed(2) },
      { k: "ch", n: "Сонгосон суваг", min: 1, max: NG, step: 1, v: 1 },
      { k: "nd", n: "Сонголтыг гараар шилжүүлэх", u: "мс", min: -5, max: 5, step: 0.25, v: 0 },
    ],
    actions: [{ k: "hit", n: "Цохих (бичлэг авах)", pri: true, icon: "play" }, { k: "stack", n: "Нэмж цохих (stack)", icon: "play" }, { k: "pick", n: "Анхны ирэлт сонгох (авто)", icon: "play" }, { k: "fit", n: "Шулуун тааруулах", icon: "play" }, { k: "rev", n: "Эсрэг талаас цохих", icon: "play" }, { k: "sect", n: "Зүсэлт тооцоолох", icon: "play" }],
    chart: { x: "x, м (шугамын дагуу)", y: "t, мс", type: "both", series: [{ n: "Шууд цохилт", c: "#2563eb" }, { n: "Эсрэг цохилт", c: "#e11d48" }, { n: "Шууд — шулуунууд", c: "#1e3a8a" }, { n: "Эсрэг — шулуунууд", c: "#9f1239" }, { n: "Дунд цохилт", c: "#16a34a" }] },
    cols: ["Суваг", "x, м", "t шууд, мс", "t эсрэг, мс"],
    view: { pos: [-0.8, 7.6, 17.4], target: [-0.6, 1.5, -0.6] },
    reset() {
      rec = null; recs = {}; picks = {}; fits = {}; sec = null; anim = null; reveal = false; tau = null;
      X.plotClear(); X.clearRows(); X.result(null); X.setParam("nd", 0); placeLine(); idle(); faceDirty = true; ovDirty = true; X.step(0);
    },
    onParam(k) {
      if (k === "site" || k === "dx") { if (anim) anim = null; I.reset(); return; }
      if (k === "shot") { if (anim) { X.setParam("shot", anim.shot); return; } rec = getRec(X.p.shot); tau = null; placeLine(); idle(); faceDirty = ovDirty = true; return; }
      if (k === "ch") { const p = picks[rec ? rec.shot : X.p.shot]?.[(+X.p.ch | 0) - 1]; X.setParam("nd", p ? +(p.t - p.a).toFixed(2) : 0); faceDirty = ovDirty = true; return; }
      if (k === "nd") { const shot = rec ? rec.shot : X.p.shot, p = picks[shot]?.[(+X.p.ch | 0) - 1]; if (!p) return; p.t = +(p.a + +X.p.nd).toFixed(2); if (fits[shot]) doFit(true); plotAll(); rows(); ovDirty = true; return; }
      if (k === "gain") ovDirty = true;
    },
    onAction(k) {
      if (k === "hit") strike(+X.p.stk | 0 || 1, false);
      else if (k === "stack") strike(1, true);
      else if (k === "pick") doPick();
      else if (k === "fit") doFit(false);
      else if (k === "rev") { if (anim) return; X.setParam("shot", X.p.shot === "end" ? "start" : "end"); rec = getRec(X.p.shot); placeLine(); X.step(4); strike(+X.p.stk | 0 || 1, false); }
      else if (k === "sect") section();
    },
    tick(dt, t) {
      if (anim) {
        anim.t += dt;
        if (anim.k === "swing") {
          const T1 = 0.42, u = anim.t / T1, a = u < 0.62 ? lerp(-0.4, -2.9, ease(u / 0.62)) : lerp(-2.9, -0.55, ease((u - 0.62) / 0.38));
          op.arms[1].rotation.x = op.arms[0].rotation.x = a;
          if (gT(dt)) screen(["ЛАНТУУ…", `цохилт ${anim.i + 1}/${anim.n}`, `стек ${(recs[anim.shot]?.stk || 0) + anim.i}`]);
          if (u >= 1) { anim.i++; anim.t = 0; plate.scale.set(1.25, 1, 1.25);
            if (anim.i >= anim.n) { const q = recs[anim.shot]; q.stk = Math.min(64, q.stk + anim.n); rec = synth(anim.shot, q.stk, q.n0); anim = { k: "wave", t: 0, shot: anim.shot }; X.step(0); } }
        } else if (anim.k === "wave") {
          const u = clamp(anim.t / 2.2, 0, 1); tau = u * rec.recMs; op.arms[1].rotation.x = op.arms[0].rotation.x = -0.55;
          if (gF(dt)) drawFace(); if (gO(dt)) { ls.set((c, W, H) => drawGather(c, W, H, u)); screen(["БИЧИЖ БАЙНА…", `${nf(tau, 0)} / ${rec.recMs} мс`, `стек ${rec.stk}`]); }
          if (u >= 1) { anim = null; tau = null; X.step(1); idle(); faceDirty = ovDirty = true; doSync(); op.arms[1].rotation.x = op.arms[0].rotation.x = 0; }
        }
      }
      plate.scale.x = plate.scale.z = Math.max(1, plate.scale.x - dt * 1.5);
      for (let i = 0; i < NG; i++) { const g = geos[i]; let s = 1; if (tau != null && rec) { const d = tau - rec.first[i]; if (d > 0) s = 1 + 0.5 * Math.exp(-d / 6); } g.scale.y = s; }
      if (faceDirty && gF(dt)) drawFace();
      if (ovDirty && !anim) { ovDirty = false; drawGather(ov.ctx, ov.W, ov.H, 1); ls.set((c, W, H) => drawGather(c, W, H, 1)); }
      setL(lbS, `Δx = ${dxm()} м · цохилт: ${SHN[X.p.shot]} · стек ${rec ? rec.stk : 0}`);
    },
    read() {
      const f = fits[rec ? rec.shot : X.p.shot] || fits.start || fits.end || fits.off, s = sec || {}, v = f ? f.segs.map((q) => 1000 / q.m) : [];
      const xc = f && f.segs.length > 1 ? (f.segs[1].b - f.segs[0].b) / (f.segs[0].m - f.segs[1].m) : null;
      return [["V₁", nf(s.V1 ?? v[0], 0), "м/с"], ["V₂ (хуурмаг) / V₃", v.length > 1 ? nf(v[1], 0) + (v[2] ? " / " + nf(v[2], 0) : "") : "—", "м/с"],
        ["t_i (огтлох хугацаа)", f ? f.segs.slice(1).map((q) => nf(q.b, 1)).join(" / ") || "—" : "—", "мс"], ["x_c (огтлолцлын зай)", nf(xc, 1), "м"],
        ["Гүн: шууд / эсрэг цохилт", s.hF != null || s.hR != null ? `${nf(s.hF, 1)} / ${nf(s.hR, 1)}` : "—", "м"], ["Налуу δ", s.dip != null ? nfs(s.dip, 1) + "°" : "—"], ["Жинхэнэ V₂", nf(s.V2, 0), "м/с"],
        ["Сонголтын алдаа (RMS)", f ? "±" + nf(f.rms, 2) : "—", "мс"], ["Стек / S/N өсөлт", rec ? `${rec.stk} / ×${nf(Math.sqrt(rec.stk), 1)}` : "—"], ["Сийрэгжих чадвар", s.V2 || v[1] ? rippa(s.V3 || s.V2 || v[v.length - 1]) : "—"]];
    },
    busy: () => !!anim,
    snap: () => ({ recs, picks, nShot, fitted: Object.keys(fits), sect: !!sec, shot: X.p.shot }),
    load(s) { loading = true; try { I._load(s); } finally { loading = false; } },
    _load(s) {
      if (!s) return; recs = s.recs && typeof s.recs === "object" ? s.recs : {}; picks = s.picks && typeof s.picks === "object" ? s.picks : {}; nShot = s.nShot | 0; anim = null; tau = null;
      fits = {}; for (const sh of s.fitted || []) { const P = ptsOf(sh); if (P.length >= 4) { const f = segFit(P); if (f) fits[sh] = f; } }
      rec = getRec(rec ? rec.shot : X.p.shot) || getRec(s.shot); sec = null; reveal = false; if (s.sect) section();
      plotAll(); rows(); placeLine(); idle(); faceDirty = ovDirty = true;
    },
    dispose() { rec = null; recs = {}; },
  };
  const gT = gate(8), gF = gate(12), gO = gate(10);
  shadow(stn.g); shadow(lap);
  return I;
};

/* ======================= refl — Ойсон долгион: CMP, NMO, хурдны шинжилгээ, нийлбэрчлэл ======================= */
// Давхарга бүр [V (м/с), ρ (г/см³), h (м)] — сүүлийнх нь хагас орон зай. Ойлтын коэффициент R = (ρ₂V₂ − ρ₁V₁)/(ρ₂V₂ + ρ₁V₁)
const RMODELS = {
  l3: { n: "3 хэвтээ давхарга", L: [[1800, 2.0, 300], [2400, 2.2, 450], [3100, 2.35, 600], [3800, 2.5, 0]], g: ["Элсэрхэг шавар", "Алевролит", "Элсэн чулуу", "Шохойн чулуу"] },
  coal: { n: "Нүүрсний давхаргатай зүсэлт", L: [[2000, 2.1, 250], [2700, 2.3, 300], [2300, 1.45, 12], [2900, 2.4, 380], [3500, 2.55, 0]], g: ["Сул хурдас", "Аргиллит", "Нүүрс (12 м)", "Элсэн чулуу", "Суурь чулуулаг"] },
  gas: { n: "Хийн элс (bright spot)", L: [[1900, 2.05, 350], [2500, 2.25, 220], [2000, 2.0, 30], [2600, 2.3, 400], [3300, 2.5, 0]], g: ["Шавар", "Занар", "Хийтэй элс (30 м)", "Элсэн чулуу", "Шохойн чулуу"] },
  mult: { n: "Олон дахин ойлттой", L: [[1700, 1.95, 220], [4200, 2.6, 150], [3000, 2.4, 500], [3600, 2.5, 0]], g: ["Сул хурдас", "Хатуу шохойн чулуу (хүчтэй ойлгогч)", "Элсэн чулуу", "Суурь чулуулаг"] },
};
// давхаргат орчинд ойлтын цацрагийн мөрдлөг: x(p) = Σ k·h_i·p·V_i/√(1 − p²V_i²) = офсет → t = Σ k·h_i/(V_i·√(1 − p²V_i²))
function reflRay(L, j, x, mult) {
  const kf = (i) => (mult && i === 0 ? 4 : 2); let vmax = 0; for (let i = 0; i < j; i++) vmax = Math.max(vmax, L[i][0]);
  const XX = (p) => { let s = 0; for (let i = 0; i < j; i++) { const v = L[i][0]; s += kf(i) * L[i][2] * p * v / Math.sqrt(1 - p * p * v * v); } return s; };
  let p = 0;
  if (x > 0) { let lo = 0, hi = 0.9999999 / vmax; for (let it = 0; it < 56; it++) { const m = (lo + hi) / 2; if (XX(m) < x) lo = m; else hi = m; } p = (lo + hi) / 2; }
  let t = 0; for (let i = 0; i < j; i++) { const v = L[i][0]; t += kf(i) * L[i][2] / (v * Math.sqrt(1 - p * p * v * v)); }
  return { t, p };
}
const gardner = (v) => 0.31 * Math.pow(v, 0.25);
GP.refl = (X) => {
  let loading = false; const doSync = () => { if (!loading) X.sync(); }, nt = (m, bad) => { if (!loading) X.note(m, bad); };
  const mdl = () => RMODELS[X.p.model] || RMODELS.l3;
  const DW = 15, DH = 3.0, VA = 1200, VB = 5000, VS = 50, NV = Math.round((VB - VA) / VS) + 1;
  const dio = diorama(X, { w: DW, h: DH, d: 3.0, z: -1.75, px: 2048, top: "#a59a70", top2: "#8f865c", seed: 21 });
  X.tag(dio.face, "Зүсэлт: давхаргууд (акустик эсэргүүцлээр будсан) ба нэг CMP цэгт ойсон цацрагууд (Снеллийн хуулиар хугарна)");
  X.tag(dio.top, "Ажиглалтын шугам: геофоны бүлгүүд, CMP-ийн хоёр талд тэгш хэмтэй эх үүсвэр–хүлээн авагчийн хосууд");
  const zL = dio.z0 + 0.55, TY = dio.topY(0);
  /* ---- 3D: вибратор машин, геофоны бүлэг, бичлэгийн кабин ---- */
  const truck = new T.Group(); X.add(truck, 0, TY, zL - 0.35);
  { const ch = X.box(0.95, 0.12, 0.4, "#374151", { m: 0.4 }); ch.position.y = 0.07; truck.add(ch);
    const body = X.box(0.6, 0.28, 0.4, "#f59e0b", { r: 0.5 }); body.position.set(-0.12, 0.19, 0); truck.add(body);
    const cab = X.rbox(0.28, 0.3, 0.38, 0.04, "#f8fafc"); cab.position.set(0.32, 0.19, 0); truck.add(cab);
    const win = X.box(0.02, 0.12, 0.3, "#1e3a8a", { m: 0.4, r: 0.2 }); win.position.set(0.465, 0.33, 0); truck.add(win);
    [[-0.3, 1], [-0.3, -1], [0.3, 1], [0.3, -1]].forEach(([x, s]) => { const w = X.cyl(0.08, 0.08, 0.06, "#111827", { seg: 14 }); w.rotation.x = Math.PI / 2; w.position.set(x, 0.08, s * 0.2); truck.add(w); }); }
  const pad = X.box(0.32, 0.035, 0.32, "#4b5563", { m: 0.6 }); pad.position.set(-0.05, 0, 0); truck.add(pad);
  X.tag(truck, "Вибратор (Vibroseis): 8–80 Гц-ийн шугаман sweep, хавтан нь газарт 270 кН хүч өгнө");
  const NGM = 24, gms = [];
  for (let i = 0; i < NGM; i++) { const g = X.cyl(0.028, 0.034, 0.07, "#16a34a", { r: 0.5 }); X.add(g); gms.push(g); }
  X.tag(gms[0], "Геофоны бүлэг (6–12 геофон) — гадаргын долгионыг бүлгээр сулруулна");
  const line = X.add(rod(X, 0.008, "#f59e0b"));
  const cabn = new T.Group(); X.add(cabn, 5.6, 0, 2.05, -0.3);
  { cabn.add(X.rbox(2.4, 1.55, 1.7, 0.06, "#e5e7eb", { r: 0.6 })); const rf = X.box(2.5, 0.08, 1.8, "#94a3b8"); rf.position.y = 1.55; cabn.add(rf);
    const ant = X.cyl(0.02, 0.02, 0.9, "#64748b", { m: 0.6 }); ant.position.set(0.9, 1.6, -0.5); cabn.add(ant); const dish = X.sphere(0.12, "#f8fafc", { seg: 12 }); dish.position.set(0.9, 2.5, -0.5); cabn.add(dish);
    [-1, 1].forEach((s) => { const w = X.cyl(0.18, 0.18, 0.12, "#111827", { seg: 16 }); w.rotation.x = Math.PI / 2; w.position.set(s * 0.75, 0.1, 0.86); cabn.add(w); }); }
  const cs = X.screen(1.5, 0.82, { px: 420, bg: "#04140c", fg: "#7dffb2" }); cs.mesh.position.set(0, 0.95, 0.856); cabn.add(cs.mesh);
  { const bz = X.rbox(1.62, 0.94, 0.03, 0.03, "#111827"); bz.position.set(0, 0.48, 0.84); cabn.add(bz); }
  X.tag(cabn, "Бичлэгийн кабин (doghouse): 48–96 сувгийн станц, боловсруулалтын программ");
  const lbS = X.label("", [0, TY + 1.4, zL], { cls: "big" });
  const ov = X.overlay({ title: "CMP сейсмограмм · semblance · нийлбэр", w: 380, h: 300 });

  /* ---- загвар ---- */
  function geo() {
    const M = mdl(), L = M.L, n = L.length, ifs = []; let z = 0, t0 = 0, s2 = 0, tl = 1;
    for (let j = 1; j < n; j++) {
      z += L[j - 1][2]; const dt = 2 * L[j - 1][2] / L[j - 1][0]; t0 += dt; s2 += L[j - 1][0] ** 2 * dt;
      const Z1 = L[j - 1][0] * L[j - 1][1], Z2 = L[j][0] * L[j][1], R = (Z2 - Z1) / (Z2 + Z1);
      ifs.push({ j, z, t0: t0 * 1000, vrms: Math.sqrt(s2 / t0), vint: L[j - 1][0], R, A: R * tl }); tl *= 1 - R * R;
    }
    return { L, n, ifs };
  }
  let G = null, picks = [], disp = "raw", stk = null, dix = null, reveal = false, anim = null, nShot = 0, ovDirty = true, faceDirty = true, folds = new Set(), semCv = null, nmoB = [];
  const nTr = () => Math.max(1, Math.min(+X.p.fold | 0, Math.floor((+X.p.nch | 0) / 2)));
  function shootGather() {
    const Gm = geo(), f = +X.p.f, Xm = +X.p.xmax, N = nTr(), nch = +X.p.nch | 0, dg = Xm / nch, xmin = dg, dt = 2;
    const tLast = Gm.ifs[Gm.ifs.length - 1].t0, T = Math.min(3000, Math.ceil((tLast * 1.22 + 220) / 50) * 50), ns = Math.round(T / dt) + 1;
    const xs = Array.from({ length: N }, (_, i) => (N === 1 ? xmin : xmin + i * (Xm - xmin) / (N - 1)));
    const sig = [], noi = [], r = rng(hsh(nShot, N, Xm, f, X.p.model === "coal" ? 2 : X.p.model === "gas" ? 3 : X.p.model === "mult" ? 4 : 1));
    const add = (a, tc, A, fr) => { const w = 1.5 / fr * 1000, i0 = Math.max(0, Math.floor((tc - w) / dt)), i1 = Math.min(ns - 1, Math.ceil((tc + w) / dt)); for (let j = i0; j <= i1; j++) a[j] += A * ricker(fr, (j * dt - tc) / 1000); };
    const nz = (+X.p.nz || 0) * 0.05, R1 = Gm.ifs[0].R;
    for (let i = 0; i < N; i++) {
      const s = new Float32Array(ns), q = new Float32Array(ns), x = xs[i];
      for (const e of Gm.ifs) { const rt = reflRay(Gm.L, e.j, x), t = rt.t * 1000; add(s, t, e.A * e.t0 / t, f); }
      if (X.p.mult) { const rt = reflRay(Gm.L, 1, x, true), t = rt.t * 1000, t0m = 2 * Gm.ifs[0].t0; add(q, t, -R1 * Math.abs(R1) * t0m / t, f); }
      if (X.p.gr) for (const [fr, v] of [[8, 520], [11, 430], [15, 350]]) add(q, x / v * 1000 + 800 / fr, 0.32 * Math.pow(300 / (300 + x), 0.5), fr);
      for (let j = 0; j < ns; j++) q[j] += nz * gss(r);
      sig.push(s); noi.push(q);
    }
    const tot = sig.map((s, i) => { const a = new Float32Array(ns); for (let j = 0; j < ns; j++) a[j] = s[j] + noi[i][j]; return a; });
    // тэг офсетын синтетик (анхдагч ойлтууд × Рикер)
    const syn = new Float32Array(ns); for (const e of Gm.ifs) add(syn, e.t0, e.A, f);
    let amax = 1e-6; for (const e of Gm.ifs) amax = Math.max(amax, Math.abs(e.A));
    G = { N, ns, dt, T, xs, sig, noi, tot, syn, amax, Gm, f, Xm, dg, ds: nch * dg / (2 * N), key: { N, Xm, f, model: X.p.model } };
    nmoB = Array.from({ length: N }, () => new Float32Array(ns));
    semblance(); stk = null; folds.add(N); ovDirty = faceDirty = true;
  }
  const at = (a, tt, dt) => { const u = tt / dt, i = Math.floor(u); if (i < 0 || i >= a.length - 1) return 0; const w = u - i; return a[i] * (1 - w) + a[i + 1] * w; };
  function semblance() {
    const { N, ns, dt, xs, tot } = G, mu = (+X.p.mute || 40) / 100, W = Math.max(2, Math.round(500 / G.f / dt / 2)), S = new Float32Array(ns * NV);
    const num = new Float64Array(ns), den = new Float64Array(ns);
    for (let k = 0; k < NV; k++) {
      const v = VA + k * VS;
      for (let j = 0; j < ns; j++) { const t0 = j * dt; let s = 0, e = 0, m = 0;
        for (let i = 0; i < N; i++) { const t = Math.sqrt(t0 * t0 + (xs[i] / v * 1000) ** 2); if (t0 <= 0 || (t - t0) / t0 > mu) continue; const a = at(tot[i], t, dt); s += a; e += a * a; m++; }
        num[j] = s * s; den[j] = m * e; }
      for (let j = 0; j < ns; j++) { let a = 0, b = 0; for (let q = Math.max(0, j - W); q <= Math.min(ns - 1, j + W); q++) { a += num[q]; b += den[q]; } S[j * NV + k] = b > 1e-12 ? a / b : 0; }
    }
    G.sem = S;
    if (!semCv || semCv.height !== ns) { [semCv] = canvas(NV, ns); }
    const c = semCv.getContext("2d"), im = c.createImageData(NV, ns), SR = [[0, "#0b1a4a"], [0.25, "#1d4ed8"], [0.45, "#06b6d4"], [0.62, "#22c55e"], [0.78, "#facc15"], [0.9, "#f97316"], [1, "#dc2626"]];
    const LUT = Array.from({ length: 64 }, (_, i) => hex2rgb(ramp(SR, i / 63)));
    for (let j = 0; j < ns; j++) for (let k = 0; k < NV; k++) { const v = clamp(S[j * NV + k], 0, 1), rgb = LUT[Math.round(Math.pow(v, 0.7) * 63)], o = (j * NV + k) * 4; im.data[o] = rgb[0]; im.data[o + 1] = rgb[1]; im.data[o + 2] = rgb[2]; im.data[o + 3] = 255; }
    c.putImageData(im, 0, 0);
  }
  // хурдны функц V_rms(t₀): сонголтуудын шугаман интерполяц (сонголтгүй бол туршилтын хурд)
  const vfun = (t0, useP = true) => {
    if (!useP || !picks.length) return +X.p.vt;
    if (t0 <= picks[0].t0) return picks[0].v; const l = picks[picks.length - 1]; if (t0 >= l.t0) return l.v;
    for (let i = 1; i < picks.length; i++) if (t0 <= picks[i].t0) { const a = picks[i - 1], b = picks[i]; return lerp(a.v, b.v, (t0 - a.t0) / (b.t0 - a.t0)); }
    return l.v;
  };
  function nmo(src, out, useP) {
    const { N, ns, dt, xs } = G, mu = (+X.p.mute || 40) / 100;
    for (let i = 0; i < N; i++) { const o = out[i], a = src[i]; for (let j = 0; j < ns; j++) { const t0 = j * dt, v = vfun(t0, useP), t = Math.sqrt(t0 * t0 + (xs[i] / v * 1000) ** 2); o[j] = t0 > 0 && (t - t0) / t0 <= mu ? at(a, t, dt) : 0; } }
    return out;
  }
  function doStack() {
    if (!G) { nt("Эхлээд CMP сейсмограмм гаргана уу («Буудах»)", true); return; }
    const useP = picks.length > 0, { N, ns, dt, xs } = G, mu = (+X.p.mute || 40) / 100, sS = new Float32Array(ns), sN = new Float32Array(ns);
    for (let j = 0; j < ns; j++) { const t0 = j * dt, v = vfun(t0, useP); let a = 0, b = 0, m = 0;
      for (let i = 0; i < N; i++) { const t = Math.sqrt(t0 * t0 + (xs[i] / v * 1000) ** 2); if (t0 <= 0 || (t - t0) / t0 > mu) continue; a += at(G.sig[i], t, dt); b += at(G.noi[i], t, dt); m++; }
      sS[j] = m ? a / m : 0; sN[j] = m ? b / m : 0; }
    const t1 = G.Gm.ifs[0].t0 - 60, t2 = G.Gm.ifs[G.Gm.ifs.length - 1].t0 + 60, j1 = Math.max(0, Math.round(t1 / dt)), j2 = Math.min(ns - 1, Math.round(t2 / dt));
    let s1 = 0, n1 = 0, s2 = 0, n2 = 0, sy = 0;
    for (let j = j1; j <= j2; j++) { for (let i = 0; i < N; i++) { s1 += G.sig[i][j] ** 2; n1 += G.noi[i][j] ** 2; } s2 += sS[j] ** 2; n2 += sN[j] ** 2; sy += G.syn[j] ** 2; }
    stk = { sS, sN, useP, snr1: 10 * lg(s1 / Math.max(n1, 1e-12)), snr2: 10 * lg(s2 / Math.max(n2, 1e-12)), amp: Math.sqrt(s2 / Math.max(sy, 1e-12)) * 100, N };
    folds.add(N); X.step(3); if (folds.size >= 2) X.step(4); ovDirty = true;
    nt(`Нийлбэр (fold ${N}): S/N ${nf(stk.snr1, 1)} → ${nf(stk.snr2, 1)} дБ (онол +${nf(10 * lg(N), 1)} дБ), далайц ${nf(stk.amp, 0)} %${stk.amp < 70 ? " — хурд буруу, ойлт сарнисан!" : ""}`);
    doSync();
  }
  function semMax(t0) {
    if (!G) return null; const j0 = Math.round(t0 / G.dt), W = Math.round(30 / G.dt); let best = -1, bj = j0, bk = 0;
    for (let j = Math.max(0, j0 - W); j <= Math.min(G.ns - 1, j0 + W); j++) for (let k = 0; k < NV; k++) { const s = G.sem[j * NV + k]; if (s > best) { best = s; bj = j; bk = k; } }
    return { t0: bj * G.dt, v: VA + bk * VS, s: best };
  }
  function doPick() {
    if (!G) { nt("Эхлээд CMP сейсмограмм гаргана уу", true); return; }
    const t0 = +X.p.t0, v = +X.p.vt; picks = picks.filter((p) => Math.abs(p.t0 - t0) > 24); picks.push({ t0, v }); picks.sort((a, b) => a.t0 - b.t0);
    if (picks.length >= 2) X.step(2); plotV(); ovDirty = true; doSync();
    const sm = semMax(t0); nt(`Сонголт: t₀ = ${t0} мс, V_rms = ${v} м/с` + (sm ? ` (semblance ${nf(G.sem[Math.round(t0 / G.dt) * NV + Math.round((v - VA) / VS)] || 0, 2)}, оргил ${nf(sm.s, 2)} @ ${sm.v} м/с)` : ""));
  }
  function doDix() {
    if (picks.length < 2) { nt("Диксийн томьёонд ≥ 2 хурдны сонголт хэрэгтэй", true); return; }
    const out = []; let z = 0, prev = null;
    for (const p of picks) {
      const t = p.t0 / 1000, q = prev ? (p.v ** 2 * t - prev.v ** 2 * prev.t) / (t - prev.t) : p.v ** 2, vi = q > 0 ? Math.sqrt(q) : NaN, dtw = prev ? t - prev.t : t, h = vi * dtw / 2; if (Number.isFinite(h)) z += h;
      out.push({ t0: p.t0, vr: p.v, vi, z, h, t }); prev = { v: p.v, t };
    }
    out.forEach((o, i) => { const a = i ? out[i - 1].vi : null, b = o.vi; o.R = null; if (i < out.length - 1) { const v2 = out[i + 1].vi, Z1 = gardner(b) * b, Z2 = gardner(v2) * v2; o.R = (Z2 - Z1) / (Z2 + Z1); } void a; });
    dix = out; reveal = true; X.step(5); plotV(); faceDirty = true;
    const ifs = G ? G.Gm.ifs : geo().ifs, near = (t0) => ifs.reduce((a, e) => (Math.abs(e.t0 - t0) < Math.abs(a.t0 - t0) ? e : a));
    const rowsH = out.map((o) => { const e = near(o.t0); return `t₀ ${nf(o.t0, 0)} мс: V<sub>rms</sub> ${nf(o.vr, 0)} (үнэн ${nf(e.vrms, 0)}), V<sub>int</sub> <b>${Number.isFinite(o.vi) ? nf(o.vi, 0) : "⚠ физик утгагүй (V_rms²·t буурсан — сонголтоо шалга)"}</b> (үнэн ${nf(e.vint, 0)}) м/с, гүн <b>${nf(o.z, 0)}</b> м (үнэн ${nf(e.z, 0)})`; }).join("<br>");
    const M = geo(), coal = M.ifs.find((e) => e.R < -0.2), f = +X.p.f;
    X.result(`<b>Диксийн томьёо</b> V<sub>int,n</sub>² = (V<sub>rms,n</sub>²·t<sub>n</sub> − V<sub>rms,n−1</sub>²·t<sub>n−1</sub>)/(t<sub>n</sub> − t<sub>n−1</sub>), h = V<sub>int</sub>·Δt₀/2:<br>${rowsH}` +
      (coal ? `<br>Хүчтэй сөрөг ойлт R = ${nf(coal.R, 2)} (t₀ ≈ ${nf(coal.t0, 0)} мс) — туйл урвуу: ${X.p.model === "coal" ? "нүүрсний давхарга" : "хийтэй элс («bright spot»)"}. Босоо нягтрал λ/4 = ${nf(M.L[0][0] / (4 * f), 1)}–${nf(M.L[M.n - 1][0] / (4 * f), 1)} м.` : "") +
      (X.p.mult ? `<br>Олон дахин ойлт t ≈ 2·t₀₁ = ${nf(2 * M.ifs[0].t0, 0)} мс нь бага хурдтай (≈ ${M.L[0][0]} м/с) — анхдагч ойлтын хурдаар нийлбэрчлэхэд сулардаг.` : "") +
      `<br>Нийлбэрчлэл зөвхөн NMO хурд зөв үед ажиллана — хурдны шинжилгээ бол ойлтын боловсруулалтын зүрх, мөн хугацааг гүн рүү хувиргадаг.`);
    doSync();
  }
  function writeRows() { if (!dix) { nt("Эхлээд «Дикс» тооцоолно уу", true); return; } X.clearRows(); const rn = (v) => (Number.isFinite(v) ? Math.round(v) : "—"); for (const o of dix) X.row([rn(o.t0), rn(o.vr), rn(o.vi), rn(o.z), rn(o.h), o.R == null || !Number.isFinite(o.R) ? "—" : +o.R.toFixed(3)]); }
  function plotV() {
    X.plotSet(0, picks.map((p) => [p.t0, p.v]));
    const st = []; if (dix) dix.forEach((o, i) => { if (Number.isFinite(o.vi)) { st.push([i ? dix[i - 1].t0 : 0, Math.round(o.vi)]); st.push([o.t0, Math.round(o.vi)]); } }); X.plotSet(1, st);
    const ifs = geo().ifs; X.plotSet(2, reveal ? ifs.map((e) => [Math.round(e.t0), Math.round(e.vrms)]) : []);
    const ts = []; if (reveal) ifs.forEach((e, i) => { ts.push([i ? Math.round(ifs[i - 1].t0) : 0, e.vint]); ts.push([Math.round(e.t0), e.vint]); }); X.plotSet(3, ts);
  }
  /* ---- оверлей ---- */
  function drawOv() {
    const c = ov.ctx, W = ov.W, H = ov.H; c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, H);
    if (!G) { txt(c, "«Буудах» — CMP сейсмограмм гаргана", W / 2, H / 2, { a: "center", f: F(12, 700), c: "#64748b" }); return; }
    const top = 30, bot = 26, ph = H - top - bot, T = G.T, sy = (ms) => top + ms / T * ph, l = 30, gw = W * 0.42, s0 = l + gw + 6, sw = W * 0.27, k0 = s0 + sw + 8, kw = W - k0 - 4;
    for (const v of ticks(0, T, 6)) { const y = sy(v); c.strokeStyle = "#eef2f7"; c.lineWidth = 1; c.beginPath(); c.moveTo(l, y); c.lineTo(W - 4, y); c.stroke(); txt(c, String(v), l - 3, y, { f: F(8.5, 600), c: "#475569", a: "right" }); }
    const D = disp === "raw" ? G.tot : nmo(G.tot, nmoB, disp === "nmo"), tw = gw / G.N, sc = 0.55 * tw / (G.amax * 1.1);
    for (let i = 0; i < G.N; i++) wiggle(c, D[i], l + (i + 0.5) * tw, top, ph / (G.ns - 1), sc, { clip: tw * 1.6, c: "#0f172a", lw: 0.55 });
    c.strokeStyle = "#94a3b8"; c.strokeRect(l, top, gw, ph);
    txt(c, disp === "raw" ? "CMP (засваргүй)" : disp === "nmo" ? "NMO (сонгосон V)" : `NMO V = ${X.p.vt} м/с`, l + gw / 2, top - 7, { f: F(9.5, 800), c: disp === "raw" ? "#0f172a" : "#16a34a", a: "center" });
    txt(c, `x: ${nf(G.xs[0], 0)}…${nf(G.Xm, 0)} м`, l, 9, { f: F(9, 700), c: "#475569" });
    // semblance
    c.imageSmoothingEnabled = true; c.drawImage(semCv, s0, top, sw, ph); c.strokeStyle = "#94a3b8"; c.strokeRect(s0, top, sw, ph);
    const svx = (v) => s0 + (v - VA) / (VB - VA) * sw;
    [2000, 3000, 4000].forEach((v) => txt(c, String(v / 1000) + "к", svx(v), top + ph + 8, { f: F(8, 700), c: "#475569", a: "center" }));
    txt(c, "Semblance (V, м/с)", s0 + sw / 2, top - 7, { f: F(9.5, 800), c: "#0f172a", a: "center" });
    if (picks.length) { c.strokeStyle = "#ffffff"; c.lineWidth = 1.5; c.beginPath(); picks.forEach((p, i) => (i ? c.lineTo(svx(p.v), sy(p.t0)) : c.moveTo(svx(p.v), sy(p.t0)))); c.stroke(); c.fillStyle = "#ffffff"; picks.forEach((p) => { c.beginPath(); c.arc(svx(p.v), sy(p.t0), 2.6, 0, TAU); c.fill(); }); }
    c.strokeStyle = "rgba(255,255,255,.85)"; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(svx(+X.p.vt), top); c.lineTo(svx(+X.p.vt), top + ph); c.stroke(); c.setLineDash([]);
    c.strokeStyle = "#e11d48"; c.lineWidth = 1.2; c.setLineDash([5, 3]); c.beginPath(); c.moveTo(l, sy(+X.p.t0)); c.lineTo(s0 + sw, sy(+X.p.t0)); c.stroke(); c.setLineDash([]);
    // нийлбэр ба синтетик
    txt(c, "Нийлбэр | синт.", k0 + kw / 2, top - 7, { f: F(9.5, 800), c: "#0f172a", a: "center" });
    const ks = 0.32 * kw / (G.amax * 1.1);
    if (stk) { const a = new Float32Array(G.ns); for (let j = 0; j < G.ns; j++) a[j] = stk.sS[j] + stk.sN[j]; wiggle(c, a, k0 + kw * 0.3, top, ph / (G.ns - 1), ks, { clip: kw * 0.3, c: "#1d4ed8", fc: "#1d4ed8", lw: 0.8 }); }
    wiggle(c, G.syn, k0 + kw * 0.75, top, ph / (G.ns - 1), ks, { clip: kw * 0.25, c: "#475569", fc: "#94a3b8", lw: 0.8 });
    c.strokeStyle = "#94a3b8"; c.strokeRect(k0, top, kw, ph);
    if (stk) txt(c, `S/N ${nf(stk.snr1, 1)}→${nf(stk.snr2, 1)} дБ · ${nf(stk.amp, 0)}%`, W - 4, 9, { f: F(9, 800), c: stk.amp < 70 ? "#dc2626" : "#16a34a", a: "right" });
    txt(c, `fold ${G.N} · f ${G.f} Гц · таслалт ${X.p.mute}%`, l, H - 6, { f: F(8.5, 700), c: "#475569" });
    ovDirty = false;
  }
  /* ---- 3D зүсэлтийн нүүр ---- */
  function selIf() { const ifs = geo().ifs, t0 = +X.p.t0; return ifs.reduce((a, e) => (Math.abs(e.t0 - t0) < Math.abs(a.t0 - t0) ? e : a)); }
  const hx = () => 0.6 * (+X.p.xmax), sxm = (x) => x / hx() * 7;
  function drawFace(u = 1) {
    const c = dio.c, W = dio.CW, H = dio.CH, M = geo(), zl = M.ifs[M.n - 2].z, zMax = zl * 1.18, ky = H / zMax, px = (x) => dio.px(sxm(x));
    const imp = M.L.map((q) => q[0] * q[1]), ia = Math.min(...imp), ib = Math.max(...imp);
    let z = 0;
    M.L.forEach((q, i) => {
      const z1 = i < M.n - 1 ? z + q[2] : zMax, y0 = z * ky, y1 = Math.min(H, z1 * ky);
      c.fillStyle = ramp([[0, "#e7cf98"], [0.5, "#a3a07c"], [1, "#5b6676"]], (imp[i] - ia) / (ib - ia || 1)); if (q[1] < 1.6) c.fillStyle = "#1f2937"; else if (X.p.model === "gas" && i === 2) c.fillStyle = "#f1e3a6";
      c.fillRect(0, y0, W, y1 - y0); const pr = rng(61 + i); c.fillStyle = "rgba(0,0,0,.1)"; for (let k = 0; k < 500; k++) c.fillRect(pr() * W, y0 + pr() * (y1 - y0), 8, 2);
      c.strokeStyle = "rgba(20,15,10,.6)"; c.lineWidth = 2; c.beginPath(); c.moveTo(0, y0); c.lineTo(W, y0); c.stroke();
      if (y1 - y0 > 22) txt(c, mdl().g[i] + (reveal ? ` · V = ${q[0]} м/с, ρ = ${q[1]}` : ""), 110, Math.min((y0 + y1) / 2, H - 14), { f: F(21, 800), c: q[1] < 1.6 ? "#f8fafc" : "#0f172a", halo: q[1] < 1.6 ? "rgba(0,0,0,.5)" : "rgba(255,255,255,.7)", hw: 4 });
      else if (y1 - y0 > 3) txt(c, mdl().g[i], W - 30, y0 - 10, { f: F(18, 800), c: "#fde68a", a: "right", halo: "rgba(0,0,0,.6)" });
      z = z1;
    });
    // CMP-д ойсон цацрагууд (Снелл): x(p) — давхарга бүрийн хэвтээ шилжилт h·pV/√(1 − p²V²)
    const e = selIf(), cols = ["#fde047", "#fb923c", "#f472b6", "#a78bfa", "#38bdf8", "#4ade80"];
    for (let k = 1; k <= 6; k++) {
      const x = +X.p.xmax * k / 6, rt = reflRay(M.L, e.j, x), pts = [[-x / 2, 0]]; let xx = -x / 2, zz = 0;
      for (let i = 0; i < e.j; i++) { const v = M.L[i][0], dx = M.L[i][2] * rt.p * v / Math.sqrt(1 - rt.p * rt.p * v * v); xx += dx; zz += M.L[i][2]; pts.push([xx, zz]); }
      for (let i = e.j - 1; i >= 0; i--) { const v = M.L[i][0], dx = M.L[i][2] * rt.p * v / Math.sqrt(1 - rt.p * rt.p * v * v); xx += dx; zz -= M.L[i][2]; pts.push([xx, zz]); }
      let Ltot = 0; for (let i = 1; i < pts.length; i++) Ltot += Math.hypot(px(pts[i][0]) - px(pts[i - 1][0]), (pts[i][1] - pts[i - 1][1]) * ky);
      let rem = Ltot * u; c.strokeStyle = cols[k - 1]; c.lineWidth = 3.5; c.beginPath(); c.moveTo(px(pts[0][0]), 0);
      for (let i = 1; i < pts.length && rem > 0; i++) { const ax = px(pts[i - 1][0]), ay = pts[i - 1][1] * ky, bx = px(pts[i][0]), by = pts[i][1] * ky, sl = Math.hypot(bx - ax, by - ay), f = Math.min(1, rem / sl); c.lineTo(lerp(ax, bx, f), lerp(ay, by, f)); rem -= sl; }
      c.stroke(); c.fillStyle = "#dc2626"; c.fillRect(px(-x / 2) - 6, 0, 12, 12); c.fillStyle = "#16a34a"; c.fillRect(px(x / 2) - 5, 0, 10, 14);
    }
    c.fillStyle = "#ffffff"; c.beginPath(); c.arc(px(0), e.z * ky, 9, 0, TAU); c.fill(); txt(c, `CMP · ${nf(e.z, 0)} м${reveal ? `, R = ${nf(e.R, 2)}` : ""}`, px(0) + 16, e.z * ky - 16, { f: F(21, 900), c: "#ffffff", halo: "rgba(0,0,0,.6)" });
    c.fillStyle = "rgba(15,23,42,.72)"; c.fillRect(0, 0, 90, H);
    for (const v of ticks(0, zMax, 5)) { const y = v * ky; if (y < 8 || y > H - 4) continue; c.fillStyle = "#e2e8f0"; c.fillRect(68, y - 1, 22, 2); txt(c, `${v}`, 62, y, { f: F(18, 700), c: "#e2e8f0", a: "right" }); }
    txt(c, "гүн, м", 45, 16, { f: F(15, 800), c: "#fde68a", a: "center" });
    dio.refresh(); faceDirty = false;
  }
  function place() {
    const Xm = +X.p.xmax; for (let i = 0; i < NGM; i++) { const x = -Xm / 2 + Xm * i / (NGM - 1); gms[i].position.set(sxm(x), TY, zL); }
    seg(line, sxm(-Xm / 2), TY + 0.04, zL, sxm(Xm / 2), TY + 0.04, zL); truck.position.set(sxm(-Xm / 2) - 0.1, TY, zL - 0.38);
  }
  function cabScreen() { setS(cs, G ? [`CMP · FOLD ${G.N}`, `V ${X.p.vt} м/с  t₀ ${X.p.t0} мс`, stk ? `S/N ${nf(stk.snr2, 1)} дБ` : `${picks.length} хурд сонгосон`] : ["БИЧЛЭГ БЭЛЭН", `${X.p.nch} суваг · ${X.p.xmax} м`, "VIBROSEIS"]); }
  const I = {
    title: "Сейсмийн ойсон долгионы арга: ерөнхий гүний цэг (CMP), кинематик засвар (NMO), хурдны шинжилгээ, нийлбэрчлэл",
    goal: "CMP сейсмограмм дээр ойлтын <b>гиперболыг</b> таньж, хурдны шинжилгээгээр (тогтмол хурдны цуваа/semblance) <b>V<sub>rms</sub></b>-ийг сонгон <b>NMO засвар</b> хийж нийлбэрчлэх; давталтын тоо дохио/шуугианы харьцааг хэрхэн сайжруулахыг хэмжих; Диксийн томьёогоор <b>завсрын хурд, давхаргын гүн, зузаан</b>-ыг тооцоолж, ойлтын коэффициент, босоо нягтрал (λ/4), олон дахин ойлтыг үнэлэх.",
    kit: ["Сейсмостанц 48–96 суваг, геофоны бүлэг", "Вибратор / тэсрэх эх үүсвэр (загвар)", "Боловсруулалтын программ (хурдны шинжилгээ, NMO, stack)", "Акустик каротажийн өгөгдөл (синтетик сейсмограмм)"],
    theory: "<p><b>Ойлтын гипербол:</b> t² = t₀² + x²/V<sub>rms</sub>²; кинематик засвар (NMO) Δt = t − t₀ ≈ x²/(2·t₀·V²). V<sub>rms</sub>² = Σ(V<sub>i</sub>²·Δt<sub>i</sub>)/ΣΔt<sub>i</sub>. Энд цацрагийг давхарга бүрт Снеллийн хуулиар мөрдсөн тул холын офсетод гиперболоос бага зэрэг хазайна.</p>" +
      "<p><b>Дикс:</b> V<sub>int,n</sub>² = (V<sub>rms,n</sub>²·t<sub>n</sub> − V<sub>rms,n−1</sub>²·t<sub>n−1</sub>)/(t<sub>n</sub> − t<sub>n−1</sub>); зузаан h = V<sub>int</sub>·Δt₀/2. <b>Semblance</b> S = Σ<sub>t</sub>(Σ<sub>i</sub>a<sub>i</sub>)²/(N·Σ<sub>t</sub>Σ<sub>i</sub>a<sub>i</sub>²) — 1-д ойр бол гипербол зөв тэгширсэн.</p>" +
      "<p><b>NMO сунгалт</b> = Δt/t₀ — 30–50 %-иас их хэсгийг таслана (mute). Давталт fold = N<sub>ch</sub>·Δg/(2·Δs); нийлбэрчлэл S/N-ийг √fold дахин (10·lg fold дБ) сайжруулна. Хурд буруу бол ойлт «инээмсэглэл/хөмсөг» хэлбэртэй үлдэж, нийлбэрт сарнина.</p>" +
      "<p><b>Ойлтын коэффициент</b> R = (ρ₂V₂ − ρ₁V₁)/(ρ₂V₂ + ρ₁V₁); нүүрсний давхарга R ≈ −0.3…−0.5 (хүчтэй, туйл урвуу), хийн элс — «bright spot». Рикерийн импульс w(t) = (1 − 2π²f²t²)·e<sup>−π²f²t²</sup>; босоо нягтрал λ/4 = V/(4f); Френелийн бүс r = √(λ·z/2).</p>" +
      "<p><b>Олон дахин ойлт:</b> t ≈ 2·t₀, хурд нь бага (дээд давхаргын); <b>гадаргын долгион</b> — бага хурд, бага давтамжтай шугаман долгион (f–k шүүлтүүр, геофоны бүлгээр дарна). Конволюцийн загвар: мөр = R(t) * w(t) + шуугиан. Гарднер: ρ ≈ 0.31·V<sup>0.25</sup>.</p>",
    safety: "Вибратор, тэсэлгээний эх үүсвэрийн аюулгүйн бүс; кабелийн шугам дээгүүр машин явуулахгүй; виртуал боловсруулалтад тусгай шаардлагагүй.",
    steps: ["Загварын давхаргуудыг үзэж CMP сейсмограммыг гаргана", "Ойлт, шууд долгион, гадаргын долгионыг ялгана", "Хурдыг сольж ойлтын гиперболыг тэгшлэх V_rms-ийг t0 бүрт сонгоно", "NMO засвар, сунгалтын таслалт хийж нийлбэрчилнэ", "Давталтын тоог өөрчилж S/N-ийг харьцуулна", "Диксээр завсрын хурд, гүнийг тооцоолно"],
    params: [
      { k: "model", n: "Загвар", opts: Object.entries(RMODELS).map(([k, v]) => [k, v.n]), v: "l3" },
      { k: "nch", n: "Сувгийн тоо", min: 24, max: 96, step: 12, v: 48 },
      { k: "xmax", n: "Хамгийн их офсет", u: "м", min: 200, max: 3000, step: 50, v: 1200 },
      { k: "f", n: "Эх үүсвэрийн давтамж", u: "Гц", min: 15, max: 80, step: 1, v: 35 },
      { k: "fold", n: "Давталт (fold)", min: 1, max: 48, step: 1, v: 24 },
      { k: "nz", n: "Санамсаргүй шуугиан", min: 0, max: 1, step: 0.05, v: 0.2 },
      { k: "vt", n: "Туршилтын хурд V", u: "м/с", min: VA, max: VB, step: 10, v: 2000 },
      { k: "t0", n: "Сонгосон t₀", u: "мс", min: 0, max: 2000, step: 2, v: 334 },
      { k: "mute", n: "Сунгалтын таслалт", u: "%", min: 20, max: 100, step: 1, v: 40 },
      { k: "gr", n: "Гадаргын долгион (ground roll)", bool: true, v: false },
      { k: "mult", n: "Олон дахин ойлт", bool: true, v: false },
    ],
    actions: [{ k: "shoot", n: "Буудах (CMP сейсмограмм)", pri: true, icon: "play" }, { k: "scan", n: "Хурдны шинжилгээ (скан)", icon: "play" }, { k: "pick", n: "V_rms сонгох (t₀ дээр)", icon: "play" }, { k: "nmo", n: "NMO засвар", icon: "play" }, { k: "stack", n: "Нийлбэрчлэх (stack)", icon: "play" }, { k: "dix", n: "Дикс: V_int, гүн", icon: "play" }, { k: "rec", n: "Хүснэгтэд бичих", icon: "play" }],
    chart: { x: "t₀, мс", y: "V, м/с", type: "both", series: [{ n: "V_rms (сонгосон)", c: "#2563eb" }, { n: "V_int (Дикс)", c: "#e11d48" }, { n: "V_rms (үнэн)", c: "#94a3b8" }, { n: "V_int (үнэн)", c: "#f59e0b" }] },
    cols: ["t0, мс", "V_rms, м/с", "V_int, м/с", "Гүн, м", "Зузаан, м", "R"],
    view: { pos: [-0.8, 7.6, 17.4], target: [-0.6, 1.5, -0.6] },
    reset() { G = null; picks = []; disp = "raw"; stk = null; dix = null; reveal = false; anim = null; folds = new Set(); X.plotClear(); X.clearRows(); X.result(null); place(); cabScreen(); faceDirty = ovDirty = true; },
    onParam(k) {
      if (k === "model") { const t0 = geo().ifs[0].t0; I.reset(); X.setParam("t0", Math.round(t0 / 2) * 2); return; }
      if (k === "xmax") { place(); faceDirty = true; }
      if (k === "t0") { faceDirty = ovDirty = true; return; }
      if (k === "vt") { if (G && disp !== "cv") disp = "cv"; ovDirty = true; return; }
      if (["nch", "xmax", "f", "fold", "nz", "gr", "mult"].includes(k) && G) { shootGather(); if (k === "gr" || k === "mult") X.step(1); }
      if (k === "mute" && G) { semblance(); ovDirty = true; }
      cabScreen();
    },
    onAction(k) {
      if (anim && k !== "scan") { nt("Өмнөх үйлдэл дуусахыг хүлээнэ үү", true); return; }
      if (k === "shoot") { nShot++; anim = { k: "shoot", t: 0 }; }
      else if (k === "scan") { if (!G) { nt("Эхлээд «Буудах»", true); return; } if (anim) { anim = null; return; } anim = { k: "scan", t: 0 }; disp = "cv"; }
      else if (k === "pick") doPick();
      else if (k === "nmo") { if (!G) { nt("Эхлээд «Буудах»", true); return; } disp = disp === "nmo" ? "raw" : "nmo"; if (!picks.length) { disp = disp === "nmo" ? "cv" : "raw"; nt("Хурдны сонголт алга — туршилтын тогтмол хурдаар засав", true); } X.act("nmo", { on: disp !== "raw" }); ovDirty = true; }
      else if (k === "stack") doStack();
      else if (k === "dix") doDix();
      else if (k === "rec") writeRows();
      cabScreen();
    },
    tick(dt, t) {
      if (anim) {
        anim.t += dt;
        if (anim.k === "shoot") { const u = clamp(anim.t / 2.4, 0, 1); pad.position.y = 0.01 * Math.sin(t * 90) * (u < 0.8 ? 1 : 0);
          if (gF(dt)) { drawFace(u); setS(cs, ["SWEEP 8–80 Гц", `${nf(u * 12, 1)} / 12 с`, "КОРРЕЛЯЦИ…"]); }
          if (u >= 1) { anim = null; pad.position.y = 0; shootGather(); disp = "raw"; X.act("nmo", { on: false }); X.step(0); X.step(1); faceDirty = true; cabScreen(); doSync(); } }
        else if (anim.k === "scan") { const u = clamp(anim.t / 3.2, 0, 1); if (gO(dt)) { X.setParam("vt", Math.round((VA + (VB - VA) * u) / 10) * 10); ovDirty = true; }
          if (u >= 1) { anim = null; const m = semMax(+X.p.t0); if (m) { X.setParam("vt", m.v); X.setParam("t0", m.t0); nt(`Semblance-ийн оргил: t₀ = ${m.t0} мс, V = ${m.v} м/с (S = ${nf(m.s, 2)}) — «V_rms сонгох» товчоор бүртгэнэ`); } ovDirty = faceDirty = true; cabScreen(); } }
      }
      if (ovDirty && gO(dt)) drawOv();
      if (faceDirty && !anim && gF(dt)) drawFace(1);
      setL(lbS, G ? `fold ${G.N} · Δs = ${nf(G.ds, 1)} м · x_max ${G.Xm} м` : `${X.p.nch} суваг · x_max ${X.p.xmax} м`);
    },
    read() {
      const ifs = geo().ifs, t0 = +X.p.t0, v = picks.length ? vfun(t0) : +X.p.vt, Xm = +X.p.xmax, e = selIf();
      const tt = reflRay(geo().L, e.j, Xm).t * 1000, ve = picks.length ? vfun(e.t0) : +X.p.vt, res = tt - Math.sqrt(e.t0 ** 2 + (Xm / ve * 1000) ** 2);
      const str = t0 > 0 ? (Math.sqrt(t0 * t0 + (Xm / v * 1000) ** 2) - t0) / t0 * 100 : null, lay = geo().L[e.j - 1], lam = lay[0] / (+X.p.f), N = nTr();
      return [["V_rms(t₀)", nf(v, 0), "м/с"], ["Үлдэгдэл moveout (x_max)", nfs(res, 1), "мс"], ["NMO сунгалт (x_max)", nf(str, 0), "%"], ["Fold / Δs", `${N} / ${nf((+X.p.nch) * (Xm / +X.p.nch) / (2 * N), 1)} м`],
        ["S/N: мөр → нийлбэр", stk ? `${nf(stk.snr1, 1)} → ${nf(stk.snr2, 1)}` : "—", "дБ"], ["Нийлбэрийн далайц", stk ? nf(stk.amp, 0) : "—", "%"],
        ["V_int / гүн (Дикс)", dix ? dix.map((o) => `${nf(o.vi, 0)}/${nf(o.z, 0)}`).join(" · ") : "—", "м/с / м"], ["Үнэн V_int / гүн", reveal ? ifs.map((q) => `${q.vint}/${nf(q.z, 0)}`).join(" · ") : "(Диксийн дараа)"],
        ["Долгионы урт λ", nf(lam, 0), "м"], ["Босоо нягтрал λ/4", nf(lam / 4, 1), "м"], ["Френелийн бүс r", nf(Math.sqrt(lam * e.z / 2), 0), "м"]];
    },
    busy: () => !!anim,
    snap: () => ({ shot: !!G, nShot, picks, disp, st: !!stk, dx: !!dix }),
    load(s) { loading = true; try { I._load(s); } finally { loading = false; } },
    _load(s) {
      if (!s) return; anim = null; nShot = s.nShot | 0; picks = Array.isArray(s.picks) ? s.picks.filter((p) => p && p.t0 > 0 && p.v > 0) : [];
      if (s.shot) shootGather(); else G = null; disp = G && ["raw", "cv", "nmo"].includes(s.disp) ? s.disp : "raw";
      if (s.st && G) doStack(); dix = null; reveal = false; if (s.dx && picks.length >= 2) doDix(); plotV(); place(); cabScreen(); ovDirty = faceDirty = true;
    },
    dispose() { G = null; semCv = null; nmoB = []; },
  };
  const gF = gate(12), gO = gate(10);
  shadow(cabn); shadow(truck);
  return I;
};

/* ======================= proc — Геофизикийн өгөгдөл боловсруулалт ======================= */
// Өгөгдөл: 3 бүрэлдэхүүн — зорилтот дохио s, уялдаатай саад o (регионал / гүний биет / 50 Гц / wow), санамсаргүй шуугиан r.
// Бүх үйлдэл (шүүлтүүр, децимац, регионал ялгалт) шугаман тул бүрэлдэхүүн тус бүрд хэрэглэж S/N = 20·lg(rms s / rms(o + r)) -ийг яг тооцно.
// d — түүвэрлэлтийн алхам (км / мс / нс), fs — давтамжийн нэгж рүү үржүүлэгч (1/км → 1; мс → Гц ×1000; нс → МГц ×1000)
const PD = {
  grav: { n: "Гравитацийн профайл (гүний + ойрын биет)", N: 1024, d: 0.05, fs: 1, xu: "км", fu: "1/км", yu: "мГал", pf: true, Z: [2.5, 0.4], seg: [[0.03, 0.18], [0.35, 1.1]], flt: ["lp", 0.05, 0.6], mw: 121, uh: 40, nz: 0.03 },
  mag: { n: "Соронзон профайл (ΔZ, туйлд)", N: 1024, d: 0.025, fs: 1, xu: "км", fu: "1/км", yu: "нТл", pf: true, mag: true, Z: [1.5, 0.15], seg: [[0.06, 0.35], [0.8, 4]], flt: ["hp", 0.3, 4], mw: 121, uh: 40, nz: 2 },
  seis: { n: "Сейсмийн мөр (50 Гц шуугиантай)", N: 1024, d: 1, fs: 1000, xu: "мс", fu: "Гц", yu: "далайц", flt: ["notch", 8, 80], mw: 41, uh: 10, nz: 0.02, alias: [50, 150] },
  gpr: { n: "GPR мөр (250 МГц антен)", N: 1024, d: 0.2, fs: 1000, xu: "нс", fu: "МГц", yu: "далайц", flt: ["bp", 100, 500], mw: 41, uh: 10, nz: 0.008, alias: [250, 420] },
};
function procGen(k) {
  const D = PD[k], N = D.N, d = D.d, L = N * d, s = new Float64Array(N), o = new Float64Array(N), r = new Float64Array(N), rg = rng(hsh(k === "grav" ? 1 : k === "mag" ? 2 : k === "seis" ? 3 : 4, 17)), refl = [];
  if (k === "grav") for (let i = 0; i < N; i++) { const x = i * d, u = x - L / 2; s[i] = 0.48 * 0.4 / ((x - 0.62 * L) ** 2 + 0.16); o[i] = 10 * 2.5 / ((x - 0.45 * L) ** 2 + 6.25) + 0.15 * u - 0.004 * u * u; }
  else if (k === "mag") for (let i = 0; i < N; i++) { const x = i * d, a = x - 0.6 * L, b = x - 0.4 * L; s[i] = 6.75 * (0.0225 - a * a) / (a * a + 0.0225) ** 2; o[i] = 270 * (2.25 - b * b) / (b * b + 2.25) ** 2 + 2 * (x - L / 2); }
  else if (k === "seis") {
    for (let t = 60; t < 980; t += 25 + rg() * 70) refl.push([t, (rg() < 0.5 ? -1 : 1) * (0.04 + rg() * 0.16)]);
    const p1 = rg() * TAU, p3 = rg() * TAU; for (let i = 0; i < N; i++) { const t = i * d; for (const [tr, R] of refl) if (Math.abs(t - tr) < 60) s[i] += R * ricker(30, (t - tr) / 1000); o[i] = 0.08 * Math.sin(TAU * 50 * t / 1000 + p1) + 0.025 * Math.sin(TAU * 150 * t / 1000 + p3); }
  } else {
    refl.push([6, 1]); for (let t = 22; t < 190; t += 9 + rg() * 22) refl.push([t, (rg() < 0.5 ? -1 : 1) * (0.08 + rg() * 0.22) * Math.exp(-t / 70)]);
    for (let i = 0; i < N; i++) { const t = i * d; for (const [tr, R] of refl) if (Math.abs(t - tr) < 10) s[i] += R * ricker(0.25, t - tr); o[i] = 0.35 * (1 - Math.exp(-t / 8)) * Math.exp(-t / 90); }
  }
  for (let i = 0; i < N; i++) r[i] = D.nz * gss(rg);
  return { s, o, r, refl };
}
// тэг фазын шүүлт давтамжийн мужид (толин тусгалаар 2N болгож ирмэгийн нөлөөг багасгана): H(f) — бодит
function fFilt(a, d, fs, H) {
  const n = a.length, M = 2 * n, re = new Float64Array(M), im = new Float64Array(M);
  for (let i = 0; i < n; i++) { re[i] = a[i]; re[M - 1 - i] = a[i]; }
  fft(re, im, false);
  for (let k = 0; k < M; k++) { const f = (k <= M / 2 ? k : M - k) / (M * d) * fs, h = H(f); re[k] *= h; im[k] *= h; }
  fft(re, im, true); return re.slice(0, n);
}
function polyReg(a, p) {
  const n = a.length, m = p + 1, A = new Float64Array(m * m), b = new Float64Array(m);
  for (let i = 0; i < n; i++) { const x = 2 * i / (n - 1) - 1; let xr = 1; const pw = []; for (let q = 0; q < m; q++) { pw.push(xr); xr *= x; } for (let r = 0; r < m; r++) { b[r] += pw[r] * a[i]; for (let c = 0; c < m; c++) A[r * m + c] += pw[r] * pw[c]; } }
  const cf = gsolve(A, b, m) || new Float64Array(m), out = new Float64Array(n);
  for (let i = 0; i < n; i++) { const x = 2 * i / (n - 1) - 1; let v = 0, xr = 1; for (let q = 0; q < m; q++) { v += cf[q] * xr; xr *= x; } out[i] = v; }
  return out;
}
function movAvg(a, w) { const n = a.length, h = w >> 1, cs = new Float64Array(n + 1), out = new Float64Array(n); for (let i = 0; i < n; i++) cs[i + 1] = cs[i] + a[i]; for (let i = 0; i < n; i++) { const i0 = Math.max(0, i - h), i1 = Math.min(n, i + h + 1); out[i] = (cs[i1] - cs[i0]) / (i1 - i0); } return out; }
// далайцын спектр: шугаман хандлага / дундажийг хасаж, цонхлоод FFT → {f, A}
function ampSpec(a, d, fs, win, detr) {
  const n = a.length, re = new Float64Array(n), im = new Float64Array(n); let sx = 0, sy = 0, sxx = 0, sxy = 0;
  for (let i = 0; i < n; i++) { sx += i; sy += a[i]; sxx += i * i; sxy += i * a[i]; }
  const sl = detr ? (n * sxy - sx * sy) / (n * sxx - sx * sx) : 0, c0 = (sy - sl * sx) / n; let sw = 0;
  for (let i = 0; i < n; i++) { const w = win === "hann" ? 0.5 * (1 - Math.cos(TAU * i / (n - 1))) : 1; sw += w; re[i] = (a[i] - c0 - sl * i) * w; }
  fft(re, im, false); const m = n >> 1, f = new Float64Array(m), A = new Float64Array(m);
  for (let k = 1; k <= m; k++) { f[k - 1] = k / (n * d) * fs; A[k - 1] = 2 * Math.hypot(re[k], im[k]) / sw; }
  return { f, A };
}
const rms = (a) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * a[i]; return Math.sqrt(s / Math.max(1, a.length)); };
GP.proc = (X) => {
  let loading = false; const doSync = () => { if (!loading) X.sync(); }, nt = (m, bad) => { if (!loading) X.note(m, bad); };
  const D = () => PD[X.p.data] || PD.grav, fN0 = () => D().fs / (2 * D().d);
  const uF = (u) => fN0() * Math.pow(10, -3 * (1 - u)), toU = (f) => +clamp(1 + Math.log10(f / fN0()) / 3, 0, 1).toFixed(3);
  const fmtF = (f) => (f >= 100 ? nf(f, 0) : f >= 10 ? nf(f, 1) : f >= 1 ? nf(f, 2) : nf(f, 3)) + " " + D().fu;
  const fmtX = (v) => nf(v, v >= 10 ? 1 : 2) + " " + D().xu;
  /* ---- 3D: ажлын станц, хоёр дэлгэц, урсгалын самбар, модулийн блокууд, жижиг зүсэлт ---- */
  const m1 = X.monitor({ w: 4.6, h: 2.7 }); X.add(m1.g, -2.55, 0, -1.7, 0.12); X.tag(m1.g, "Дэлгэц 1: дохио (зайн / хугацааны муж) — анхны, боловсруулсан, регионал");
  const m2 = X.monitor({ w: 4.6, h: 2.7 }); X.add(m2.g, 2.55, 0, -1.7, -0.12); X.tag(m2.g, "Дэлгэц 2: далайцын спектр (FFT), шүүлтүүрийн хариу, спектрийн налуу");
  const kb = X.rbox(3.0, 0.07, 0.9, 0.03, "#1f2937"); X.add(kb, -0.2, 0, 0.35); X.tag(kb, "Ажлын станц (Oasis montaj / Python орчин)");
  const mouse = X.rbox(0.22, 0.07, 0.34, 0.05, "#334155"); X.add(mouse, 1.75, 0, 0.45);
  const fb = board(X, 3.2, 1.9, { y: 1.2, px: 768 }); X.add(fb.g, 6.35, 0, -0.9, -0.55); X.tag(fb.g, "Боловсруулалтын урсгал (processing flow) ба бүртгэл (processing log)");
  const MODS = [["fft", "FFT"], ["filt", "Шүүлтүүр"], ["dec", "Децимац"], ["reg", "Регионал"], ["depth", "Спектр гүн"]];
  const onM = own(X, "#22c55e", { e: "#22c55e", ei: 0.9, r: 0.4 }), offM = own(X, "#cbd5e1", { r: 0.5 });
  const blocks = MODS.map(([k, n], i) => { const b = X.rbox(0.74, 0.34, 0.5, 0.06, offM); X.add(b, 3.55 + i * 0.86, 0, 2.55); const t = X.text(n, { w: Math.min(0.7, 0.07 * n.length + 0.2), size: 40, color: "#0f172a", bold: true }); t.position.set(0, 0.2, 0.26); b.add(t);
    X.tag(b, `Модуль «${n}» — дарж хэрэглэнэ`, () => I.onAction(k)); return b; });
  const dio = diorama(X, { w: 6.6, h: 0.9, d: 1.1, z: 1.95, px: 1024, top: "#b8aa7a", top2: "#a39466", seed: 3 });
  X.tag(dio.face, "Профайлын доорх эх үүсвэрүүд — регионал/локал ялгалт ба спектрийн гүнээр «илэрнэ»");
  const NL = 256, lpos = new Float32Array(NL * 3), lgeo = new T.BufferGeometry(); lgeo.setAttribute("position", new T.BufferAttribute(lpos, 3));
  const pline = new T.Line(lgeo, new T.LineBasicMaterial({ color: X.col("#1d4ed8") })); X.add(pline); X.tag(pline, "Боловсруулсан профайл / мөр");
  const ov = X.overlay({ title: "Боловсруулалт: дохио ба спектр", w: 360, h: 300 });

  /* ---- төлөв ---- */
  let base = null, chain = [], cur = null, deps = [], reveal = false, dirty = true, lit = new Set();
  const OPN = { filt: "Шүүлтүүр", dec: "Децимац", reg: "Регионал ялгалт", stk: "Нийлбэрчлэл", fft: "FFT", depth: "Спектрийн гүн" };
  const FTN = { none: "байхгүй", lp: "нам давтамжийн", hp: "өндөр давтамжийн", bp: "зурвасын", notch: "ховилт 50 Гц" };
  function hfun(op) { const n = op.ord, lp = (f) => 1 / (1 + Math.pow(f / op.hi, 2 * n)), hp = (f) => (f <= 0 ? 0 : 1 / (1 + Math.pow(op.lo / f, 2 * n)));
    if (op.ft === "lp") return lp; if (op.ft === "hp") return hp; if (op.ft === "bp") return (f) => lp(f) * hp(f);
    if (op.ft === "notch") return (f) => { const q = (f * f - 2500) ** 2; return q / (q + (f * 2.5) ** 2); }; return () => 1; }
  function run() {
    const Dd = D(); if (!base) base = procGen(X.p.data);
    let stkN = 1; for (const op of chain) if (op.op === "stk") stkN = op.n;
    const nl = +X.p.nl; let d = Dd.d, s = Float64Array.from(base.s), o = Float64Array.from(base.o), r = base.r.map((v) => (v * nl) / Math.sqrt(stkN)), reg = null, lastLP = Infinity, decT = 1;
    for (const op of chain) {
      if (op.op === "filt") { const H = hfun(op); [s, o, r] = [s, o, r].map((a) => fFilt(a, d, Dd.fs, H)); if (op.ft === "lp" || op.ft === "bp") lastLP = Math.min(lastLP, op.hi); }
      else if (op.op === "dec") { const fNn = Dd.fs / (2 * d * op.m); op.alias = !(lastLP <= fNn * 1.05); [s, o, r] = [s, o, r].map((a) => a.filter((_, i) => i % op.m === 0)); d *= op.m; decT *= op.m; }
      else if (op.op === "reg") {
        const R = [s, o, r].map((a) => op.rm === "poly" ? polyReg(a, op.pn) : op.rm === "ma" ? movAvg(a, Math.max(3, Math.round(op.mw * Dd.d / d) | 1)) : fFilt(a, d, Dd.fs, (f) => Math.exp(-TAU * (f / Dd.fs) * op.uh * Dd.d)));
        reg = new Float64Array(s.length); for (let i = 0; i < s.length; i++) { reg[i] = R[0][i] + R[1][i] + R[2][i]; s[i] -= R[0][i]; o[i] -= R[1][i]; r[i] -= R[2][i]; }
      }
    }
    const n = s.length, tot = new Float64Array(n), nn = new Float64Array(n); for (let i = 0; i < n; i++) { nn[i] = o[i] + r[i]; tot[i] = s[i] + nn[i]; }
    const raw = new Float64Array(Dd.N); for (let i = 0; i < Dd.N; i++) raw[i] = base.s[i] + base.o[i] + base.r[i] * nl;
    const sp = ampSpec(tot, d, Dd.fs, X.p.win, !!Dd.pf), sp0 = ampSpec(raw, Dd.d, Dd.fs, X.p.win, !!Dd.pf);
    let km = 0; for (let k = 1; k < sp.A.length; k++) if (sp.A[k] > sp.A[km]) km = k;
    cur = { d, n, s, nn, tot, reg, raw, sp, sp0, decT, fdom: sp.f[km], snr: 20 * lg(rms(s) / Math.max(rms(nn), 1e-12)), fN: Dd.fs / (2 * d), stkN, lastLP };
    // локал аномали (профайл): далайц ба хагас өргөн x½ (хэвтээ цилиндрт z ≈ x½)
    if (Dd.pf) { const srt = Array.from(tot).sort((a, b) => a - b), bl = srt[n >> 1]; let im = 0; for (let i = 0; i < n; i++) if (tot[i] - bl > tot[im] - bl) im = i; const amp = tot[im] - bl;
      let a = im, b = im; while (a > 0 && tot[a] - bl > amp / 2) a--; while (b < n - 1 && tot[b] - bl > amp / 2) b++; cur.amp = amp; cur.xh = (b - a) * d / 2; cur.xpk = im * d; }
    dirty = true;
  }
  function logRow(name, ptxt, dep) { X.row([name, ptxt, +cur.snr.toFixed(1), fmtF(cur.fdom), dep == null ? "—" : Math.round(dep)]); }
  const fLo = () => uF(+X.p.lo), fHi = () => uF(+X.p.hi);
  function addOp(op, name, ptxt) { chain.push(op); run(); logRow(name, ptxt); light(op.op); doSync(); }
  function light(k) { lit.add(k); MODS.forEach(([q], i) => (blocks[i].material = lit.has(q) ? onM : offM)); }
  function depthFit() {
    const Dd = D(); if (!Dd.pf) { nt("Спектрийн гүн (Спектор–Грант) — потенциал орны профайлд л утгатай", true); return; }
    const fa = Math.min(uF(+X.p.sa), uF(+X.p.sb)), fb = Math.max(uF(+X.p.sa), uF(+X.p.sb)), { f, A } = cur.sp, P = [];
    for (let k = 0; k < f.length; k++) if (f[k] >= fa && f[k] <= fb && A[k] > 0) { const kk = f[k] / Dd.fs; P.push([kk, Math.log(A[k] * A[k] / (Dd.mag ? kk * kk : 1))]); }
    if (P.length < 4) { nt(`Сонгосон мужид (${fmtF(fa)}–${fmtF(fb)}) спектрийн цэг хангалтгүй — мужийг өргөсгө`, true); return; }
    const L = lsqSeg(P, 0, P.length), h = -L.m / (4 * Math.PI) * 1000; // м
    deps.push({ fa, fb, m: L.m, b: L.b, h }); if (deps.length > 4) deps.shift();
    logRow("Спектрийн гүн", `${fmtF(fa)}–${fmtF(fb)}${Dd.mag ? ", ln(P/k²)" : ", ln P"}`, h); light("depth"); X.step(5); if (deps.length >= 2) reveal = true; dirty = true;
    nt(`ln P налуу = ${nf(L.m, 2)} → h = −налуу/(4π) = ${nf(h, 0)} м`); doSync();
  }
  function plotMain() {
    const c = cur, Dd = D(); if (!c) return;
    if (X.p.cv === "spec") { const pt = (sp) => Array.from(sp.f, (f, k) => [+f.toPrecision(5), +Math.max(sp.A[k], 1e-9).toPrecision(4)]).filter((_, k) => k % Math.max(1, Math.ceil(sp.f.length / 500)) === 0);
      X.plotSet(0, pt(c.sp0)); X.plotSet(1, pt(c.sp)); const df = deps[deps.length - 1]; X.plotSet(2, df ? [df.fa, df.fb].map((f) => { const k = f / Dd.fs; return [+f.toPrecision(4), +Math.sqrt(Math.exp(df.m * k + df.b) * (Dd.mag ? k * k : 1)).toPrecision(4)]; }) : []); return; }
    const ds = (a, d) => { const st = Math.max(1, Math.ceil(a.length / 300)), out = []; for (let i = 0; i < a.length; i += st) out.push([+(i * d).toPrecision(5), +a[i].toPrecision(5)]); return out; };
    X.plotSet(0, ds(c.raw, Dd.d)); X.plotSet(1, ds(c.tot, c.d)); X.plotSet(2, c.reg ? ds(c.reg, c.d) : []); X.plotSet(3, reveal ? ds(base.s, Dd.d) : []);
  }
  function chartMode() {
    const Dd = D(); if (X.p.cv === "spec") X.chartCfg({ x: `f, ${Dd.fu}`, y: "|X| (лог)", type: "line", logy: true, series: [{ n: "Анхны спектр", c: "#94a3b8" }, { n: "Одоогийн спектр", c: "#2563eb" }, { n: "Налуугийн тааруулалт", c: "#7c3aed" }] });
    else X.chartCfg({ x: `${Dd.pf ? "x" : "t"}, ${Dd.xu}`, y: Dd.yu, type: "line", logy: false, series: [{ n: "Анхны", c: "#94a3b8" }, { n: "Боловсруулсан", c: "#2563eb" }, { n: "Регионал", c: "#f59e0b" }, { n: "Зорилтот (үнэн)", c: "#16a34a" }] });
    plotMain();
  }
  /* ---- 2D зураг ---- */
  function drawSig(c, x, y, w, h, fs) {
    const C = cur, Dd = D(), ds = (a, d) => { const st = Math.max(1, Math.ceil(a.length / 500)), out = []; for (let i = 0; i < a.length; i += st) out.push([i * d, a[i]]); return out; };
    const S = [{ pts: ds(C.raw, Dd.d), c: "#cbd5e1", w: 1.2 * fs / 11 }, { pts: ds(C.tot, C.d), c: "#2563eb", w: 1.6 * fs / 11 }];
    if (C.reg) S.push({ pts: ds(C.reg, C.d), c: "#f59e0b", w: 1.6 * fs / 11, dash: [6, 4] }); if (reveal) S.push({ pts: ds(base.s, Dd.d), c: "#16a34a", w: 1.4 * fs / 11, dash: [4, 3] });
    gplot(c, x, y, w, h, S, { fs, xl: `${Dd.pf ? "x" : "t"}, ${Dd.xu}`, yl: Dd.yu, xr: [0, Dd.N * Dd.d] });
  }
  function drawSpec(c, x, y, w, h, fs) {
    const C = cur, Dd = D(), fmax = D().fs / (2 * D().d), pt = (sp) => { const st = Math.max(1, Math.ceil(sp.f.length / 512)), o = []; for (let k = 0; k < sp.f.length; k += st) o.push([sp.f[k], Math.max(sp.A[k], 1e-12)]); return o; };
    let amax = 0; for (const v of C.sp0.A) amax = Math.max(amax, v);
    const S = [{ pts: pt(C.sp0), c: "#cbd5e1", w: 1.1 * fs / 11 }, { pts: pt(C.sp), c: "#2563eb", w: 1.5 * fs / 11 }];
    for (const df of deps) { const pts = []; for (let q = 0; q <= 12; q++) { const f = lerp(df.fa, df.fb, q / 12), k = f / Dd.fs; pts.push([f, Math.sqrt(Math.exp(df.m * k + df.b) * (Dd.mag ? k * k : 1))]); } S.push({ pts, c: "#7c3aed", w: 3 * fs / 11 }); }
    const xr = Dd.pf ? [0, Math.min(fmax, Dd.seg[1][1] * 2.5)] : [0, fmax], op = { ft: X.p.ft, lo: fLo(), hi: fHi(), ord: +X.p.ord }, H = hfun(op);
    const lines = [{ x: C.fN, n: "f_N", c: "#e11d48" }]; if (X.p.data === "seis") lines.push({ x: 50, n: "50 Гц", c: "#f59e0b" });
    const e0 = Math.floor(lg(amax * 1e-6)), e1 = Math.ceil(lg(amax * 3)), yt = []; for (let e = e0; e <= e1; e += e1 - e0 > 5 ? 2 : 1) yt.push(10 ** e);
    gplot(c, x, y, w, h, S, { fs, logy: true, xr, yr: [10 ** e0, 10 ** e1], yt, xl: `f, ${Dd.fu}`, yl: "|X|", lines, ft: (v) => (v >= 1000 ? (v / 1000) + "k" : v > 0 && v < 0.01 ? "1e" + Math.round(Math.log10(v)) : String(+v.toPrecision(3))),
      over: (sx, sy, X0, Y0, pw, ph) => { if (X.p.ft === "none") return; c.strokeStyle = "rgba(220,38,38,.85)"; c.lineWidth = 1.6 * fs / 11; c.setLineDash([5, 4]); c.beginPath();
        for (let q = 0; q <= 160; q++) { const f = xr[0] + (xr[1] - xr[0]) * q / 160, yy = Y0 + ph * (1 - 0.9 * H(f)); if (q) c.lineTo(sx(f), yy); else c.moveTo(sx(f), yy); } c.stroke(); c.setLineDash([]);
        txt(c, "|H(f)| " + FTN[X.p.ft], X0 + pw - 4, Y0 + 4, { f: F(fs * 0.85, 800), c: "#dc2626", a: "right", b: "top", halo: "#fff", hw: 3 }); } });
  }
  function drawAll() {
    if (!cur) return; const c = ov.ctx, W = ov.W, H = ov.H; c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, H);
    drawSig(c, 0, 0, W, H * 0.5, 10); drawSpec(c, 0, H * 0.5, W, H * 0.5, 10);
    const a = m1.ctx; a.fillStyle = "#ffffff"; a.fillRect(0, 0, m1.W, m1.H); drawSig(a, 10, 40, m1.W - 20, m1.H - 50, 22); txt(a, `${D().n} · N = ${cur.n}, Δ = ${nf(cur.d, 3)} ${D().xu} · S/N ${nf(cur.snr, 1)} дБ`, 20, 22, { f: F(22, 800) }); m1.refresh();
    const b = m2.ctx; b.fillStyle = "#ffffff"; b.fillRect(0, 0, m2.W, m2.H); drawSpec(b, 10, 40, m2.W - 20, m2.H - 50, 22); txt(b, `Далайцын спектр (${X.p.win === "hann" ? "Хэнн" : "тэгш өнцөгт"} цонх) · f_N = ${fmtF(cur.fN)} · Δf = ${fmtF(D().fs / (cur.n * cur.d))}`, 20, 22, { f: F(22, 800) }); m2.refresh();
    drawFlow(); drawStrip(); plotMain(); dirty = false;
  }
  function drawFlow() {
    fb.scr.set((c, W, H) => { c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, H); txt(c, "Боловсруулалтын урсгал", 20, 28, { f: F(30, 900) });
      const bw = (W - 60) / MODS.length; MODS.forEach(([k, n], i) => { const x = 20 + i * (bw + 5); rr(c, x, 60, bw - 8, 70, 10); c.fillStyle = lit.has(k) ? "#22c55e" : "#e2e8f0"; c.fill(); txt(c, n, x + (bw - 8) / 2, 95, { f: F(19, 800), c: "#0f172a", a: "center" }); if (i < MODS.length - 1) txt(c, "→", x + bw - 4, 95, { f: F(22, 900), c: "#475569", a: "center" }); });
      txt(c, "Бүртгэл (processing log):", 20, 160, { f: F(22, 800), c: "#334155" });
      const lines = chain.slice(-8).map((op, i) => `${i + 1}. ${OPN[op.op]}: ${op.txt || ""}${op.alias ? " ⚠ алиасинг" : ""}`); if (!lines.length) lines.push("— эх өгөгдөл (өөрчлөхгүй)");
      lines.forEach((s, i) => txt(c, s, 26, 196 + i * 30, { f: F(19, 700), c: s.includes("⚠") ? "#dc2626" : "#0f172a" })); });
  }
  function drawStrip() {
    const c = dio.c, W = dio.CW, H = dio.CH, Dd = D(); c.fillStyle = "#8a7356"; c.fillRect(0, 0, W, H);
    if (Dd.pf) { const L = Dd.N * Dd.d, zM = Dd.Z[0] * 1.9, src = [[Dd.mag ? 0.4 : 0.45, Dd.Z[0], 1.0, deps.some((q) => Math.abs(q.h / 1000 - Dd.Z[0]) < 0.4 * Dd.Z[0]) || chain.some((q) => q.op === "reg")], [Dd.mag ? 0.6 : 0.62, Dd.Z[1], 0.35, deps.some((q) => Math.abs(q.h / 1000 - Dd.Z[1]) < 0.4 * Dd.Z[1]) || chain.some((q) => q.op === "reg")]];
      const pr = rng(5); c.fillStyle = "rgba(0,0,0,.12)"; for (let q = 0; q < 400; q++) c.fillRect(pr() * W, pr() * H, 5, 2);
      src.forEach(([fx, z, rad, on]) => { c.globalAlpha = on ? 1 : 0.18; c.fillStyle = Dd.mag ? "#1f2937" : "#7c2d12"; c.beginPath(); c.arc(fx * W, z / zM * H, Math.max(8, rad / zM * H * 0.6), 0, TAU); c.fill(); c.globalAlpha = 1;
        txt(c, on ? `z = ${nf(z * 1000, 0)} м` : "?", fx * W + 18, z / zM * H, { f: F(16, 800), c: "#fef3c7", halo: "rgba(0,0,0,.5)", hw: 3 }); });
      txt(c, `0 … ${nf(L, 1)} км`, W - 10, H - 12, { f: F(14, 800), c: "#fef3c7", a: "right" });
    } else { (base.refl || []).forEach(([t, R]) => { const x = t / (Dd.N * Dd.d) * W; c.fillStyle = R > 0 ? "#e2e8f0" : "#1e293b"; c.fillRect(x - 2, 0, 4 + Math.abs(R) * 20, H); }); txt(c, Dd.pf ? "" : "ойлтын цуваа R(t)", 10, H - 12, { f: F(14, 800), c: "#fef3c7" }); }
    dio.refresh();
    const C = cur, n = C.n; let mn = Infinity, mx = -Infinity; for (let i = 0; i < n; i++) { mn = Math.min(mn, C.tot[i]); mx = Math.max(mx, C.tot[i]); }
    const ty = dio.topY(0);
    for (let i = 0; i < NL; i++) { const v = C.tot[Math.min(n - 1, Math.round(i * (n - 1) / (NL - 1)))]; lpos[i * 3] = -3.2 + 6.4 * i / (NL - 1); lpos[i * 3 + 1] = ty + 0.12 + 0.6 * (v - mn) / (mx - mn || 1); lpos[i * 3 + 2] = dio.zf - 0.1; }
    lgeo.attributes.position.needsUpdate = true; lgeo.computeBoundingSphere();
  }
  function setDefaults() {
    const Dd = D(); X.setParam("ft", Dd.flt[0]); X.setParam("lo", toU(Dd.flt[1])); X.setParam("hi", toU(Dd.flt[2])); X.setParam("mw", Dd.mw); X.setParam("uh", Dd.uh);
    if (Dd.pf) { X.setParam("sa", toU(Dd.seg[0][0])); X.setParam("sb", toU(Dd.seg[0][1])); } else { X.setParam("sa", 0.5); X.setParam("sb", 0.8); }
    X.setParam("rm", Dd.pf ? "up" : "ma");
  }
  const opTxt = { filt: () => `${FTN[X.p.ft]}${X.p.ft === "lp" || X.p.ft === "bp" ? `, f_c = ${fmtF(fHi())}` : ""}${X.p.ft === "hp" || X.p.ft === "bp" ? `, f_l = ${fmtF(fLo())}` : ""}, n = ${X.p.ord}`,
    reg: () => (X.p.rm === "poly" ? `полином n = ${X.p.pn}` : X.p.rm === "ma" ? `гулсах дундаж ${fmtX(+X.p.mw * D().d)}` : `дээш үргэлжлүүлэлт h = ${fmtX(+X.p.uh * D().d)}`) };
  const I = {
    title: "Геофизикийн өгөгдөл боловсруулалт: түүвэрлэлт, спектр (FFT), шүүлтүүр, регионал–локал ялгалт, спектрийн гүн",
    goal: "Профайлын (гравитаци/соронзон) болон хугацааны (сейсмийн мөр) өгөгдлийг <b>FFT</b>-ээр задалж далайцын спектрийг шинжлэх; түүвэрлэлтийн алхам, <b>Найквистийн давтамж</b>, алиасингийг туршин; нам/өндөр/зурвасын болон 50 Гц-ийн ховилт шүүлтүүрээр шуугианыг дарах; <b>регионал ба локал аномали</b>-ийг (полином, гулсах дундаж, дээш үргэлжлүүлэлт) ялгах; чадлын спектрийн налуугаар эх үүсвэрийн гүнийг үнэлэх.",
    kit: ["Боловсруулалтын ажлын станц (Oasis montaj / Python төрлийн орчин)", "Хээрийн өгөгдлийн файл (профайл, тор, сейсмограмм)", "Спектрийн анализатор", "Тайлангийн загвар"],
    theory: "<p><b>Түүвэрлэлт:</b> f<sub>N</sub> = 1/(2Δt) (орон зайд k<sub>N</sub> = 1/(2Δx)); f &gt; f<sub>N</sub> давтамж |f − n·f<sub>s</sub>| руу «эвхэгдэнэ» (алиасинг) — хээрт алиаслагдсаныг боловсруулалтаар засах боломжгүй, тул децимацын өмнө алиасингийн эсрэг нам давтамжийн шүүлтүүр заавал.</p>" +
      "<p><b>DFT:</b> X<sub>k</sub> = Σx<sub>n</sub>·e<sup>−2πikn/N</sup>; нягтрал Δf = 1/(N·Δt). Хэнн цонх нь «нэвчилт» (leakage)-ийг бууруулна; тэгээр дүүргэх (zero-padding) нь спектрийг нягт дүрсэлнэ. Энд радикс-2 FFT (N = 1024), профайлын шугаман хандлагыг хасаж шинжилнэ.</p>" +
      "<p><b>Шүүлтүүр:</b> Баттерворт |H|² = 1/(1 + (f/f<sub>c</sub>)<sup>2n</sup>); урагш–хойш (тэг фазын) шүүлтээр фазын шилжилтгүй; 50 Гц-ийн ховилт шүүлтүүр. Хугацааны мужийн конволюц ⇔ давтамжийн мужийн үржвэр.</p>" +
      "<p><b>Регионал–локал:</b> полином хандлага (эрэмбэ 1–3), гулсах дундаж (цонх &gt; аномалийн өргөн), дээш үргэлжлүүлэлт F(k, h) = F(k, 0)·e<sup>−2π|k|h</sup> (богино долгионыг сулруулна); доош үргэлжлүүлэлт e<sup>+2π|k|h</sup> шуугианыг өсгөнө. Уламжлал: хэвтээ градиент (хил), босоо уламжлал ×(2π|k|)<sup>n</sup>, аналитик дохионы далайц.</p>" +
      "<p><b>Спектрийн гүн (Спектор–Грант):</b> ln P(k) ≈ −4π·h·k (k — мөчлөг/нэгж) → h = −налуу/(4π); соронзон ΔZ-д ln(P/k²). Гүний эх үүсвэр урт долгион, ойрынх — богино долгион өгнө: аливаа шүүлтүүр далд утгаараа гүний шүүлтүүр. N мөрийг нийлбэрчлэхэд санамсаргүй шуугиан √N дахин багасна (уялдаатай 50 Гц биш); спайк деконволюц, AGC.</p>",
    safety: "Компьютерын ажлын горим; эх өгөгдлийг өөрчлөхгүй, боловсруулалтын алхам бүрийг бүртгэх (processing log).",
    steps: ["Өгөгдлөө сонгож цагийн/зайн мужид харна", "FFT хийж давамгайлах давтамж, шуугианы оргилыг тодорхойлно", "Түүвэрлэлтийн алхмыг ихэсгэж алиасингийг ажиглана", "Шүүлтүүрийн төрөл, таслах давтамжийг сонгож үр дүнг харьцуулна", "Регионал дэвсгэрийг ялган локал аномалийг гаргана", "Спектрийн налуугаар гүнийг үнэлж тайлагнана"],
    params: [
      { k: "data", n: "Өгөгдөл", opts: Object.entries(PD).map(([k, v]) => [k, v.n]), v: "grav" },
      { k: "dec", n: "Түүвэрлэлтийн алхам", opts: [["1", "×1"], ["2", "×2"], ["4", "×4"], ["8", "×8"]], v: "1" },
      { k: "ft", n: "Шүүлтүүр", opts: Object.entries(FTN), v: "lp" },
      { k: "lo", n: "Доод таслах давтамж f_l", min: 0, max: 1, step: 0.005, v: 0.233, fmt: (u) => fmtF(uF(u)) },
      { k: "hi", n: "Дээд таслах давтамж f_c", min: 0, max: 1, step: 0.005, v: 0.593, fmt: (u) => fmtF(uF(u)) },
      { k: "ord", n: "Эрэмбэ n", min: 1, max: 8, step: 1, v: 4 },
      { k: "rm", n: "Регионалын арга", opts: [["poly", "полином"], ["ma", "гулсах дундаж"], ["up", "дээш үргэлжлүүлэлт"]], v: "up" },
      { k: "pn", n: "Полиномын эрэмбэ", min: 1, max: 3, step: 1, v: 2 },
      { k: "mw", n: "Гулсах цонх", min: 3, max: 401, step: 2, v: 121, fmt: (v) => fmtX(v * D().d) },
      { k: "uh", n: "Үргэлжлүүлэх өндөр h", min: 1, max: 200, step: 1, v: 40, fmt: (v) => fmtX(v * D().d) },
      { k: "win", n: "Цонх (FFT)", opts: [["hann", "Хэнн"], ["rect", "тэгш өнцөгт"]], v: "hann" },
      { k: "nl", n: "Шуугианы түвшин", min: 0, max: 3, step: 0.1, v: 1, fmt: (v) => "×" + v.toFixed(1) },
      { k: "stk", n: "Нийлбэрчлэх мөрийн тоо", min: 1, max: 64, step: 1, v: 1 },
      { k: "sa", n: "Налуугийн муж: эхлэл", min: 0, max: 1, step: 0.005, v: 0.159, fmt: (u) => fmtF(uF(u)) },
      { k: "sb", n: "Налуугийн муж: төгсгөл", min: 0, max: 1, step: 0.005, v: 0.418, fmt: (u) => fmtF(uF(u)) },
      { k: "cv", n: "Үндсэн график", opts: [["sig", "дохио (x / t)"], ["spec", "далайцын спектр"]], v: "sig" },
    ],
    actions: [{ k: "fft", n: "FFT", pri: true, icon: "play" }, { k: "filt", n: "Шүүлтүүр хэрэглэх", icon: "play" }, { k: "dec", n: "Децимац", icon: "play" }, { k: "reg", n: "Регионал ялгах", icon: "play" }, { k: "depth", n: "Спектрийн гүн (налуу)", icon: "play" }, { k: "stk", n: "Нийлбэрчлэх", icon: "play" }, { k: "undo", n: "Буцаах (undo)", icon: "reset" }, { k: "rec", n: "Тайлан бичих", icon: "play" }],
    chart: { x: "x, км", y: "мГал", type: "line", series: [{ n: "Анхны", c: "#94a3b8" }, { n: "Боловсруулсан", c: "#2563eb" }, { n: "Регионал", c: "#f59e0b" }, { n: "Зорилтот (үнэн)", c: "#16a34a" }] },
    cols: ["Алхам", "Параметр", "S/N, дБ", "Давамгайлах давтамж", "Тооцоолсон гүн, м"],
    view: { pos: [0.4, 6.4, 13.6], target: [0.6, 2.0, -0.6] },
    reset() { base = null; chain = []; deps = []; reveal = false; lit = new Set(); light("none"); X.clearRows(); X.result(null); run(); chartMode(); logRow("Эх өгөгдөл", `N = ${cur.n}, Δ = ${nf(cur.d, 3)} ${D().xu}`); },
    onParam(k) {
      if (k === "data") { setDefaults(); I.reset(); return; }
      if (k === "cv") { chartMode(); return; }
      if (k === "win" || k === "nl") { run(); return; }
      if (["ft", "lo", "hi", "ord", "sa", "sb"].includes(k)) dirty = true;
    },
    onAction(k) {
      const Dd = D();
      if (k === "fft") { X.setParam("cv", "spec"); chartMode(); light("fft"); X.step(0); X.step(1); logRow("FFT", `${X.p.win === "hann" ? "Хэнн" : "тэгш өнцөгт"} цонх, Δf = ${fmtF(Dd.fs / (cur.n * cur.d))}`); nt(`Давамгайлах давтамж ${fmtF(cur.fdom)}, f_N = ${fmtF(cur.fN)}`); }
      else if (k === "filt") { if (X.p.ft === "none") { nt("Шүүлтүүрийн төрлийг сонгоно уу", true); return; } if (X.p.ft === "notch" && Dd.pf) { nt("50 Гц-ийн ховилт шүүлтүүр — хугацааны мөрд л утгатай", true); return; }
        if (X.p.ft === "bp" && fLo() >= fHi()) { nt("Зурвасын шүүлтүүрт f_l < f_c байх ёстой", true); return; }
        addOp({ op: "filt", ft: X.p.ft, lo: fLo(), hi: fHi(), ord: +X.p.ord, txt: opTxt.filt() }, "Шүүлтүүр", opTxt.filt()); X.step(3); }
      else if (k === "dec") { const m = +X.p.dec / cur.decT; if (!(m >= 2) || Math.round(m) !== m) { nt(`Одоогийн алхам ×${cur.decT} — илүү том алхам сонгоно уу`, true); return; }
        const fNn = cur.fN / m, txtA = `×${+X.p.dec}: Δ = ${nf(cur.d * m, 3)} ${Dd.xu}, f_N = ${fmtF(fNn)}`; addOp({ op: "dec", m, txt: txtA }, "Децимац", txtA); X.step(2);
        const op = chain[chain.length - 1]; if (op.alias) { const fsN = 2 * fNn, al = (Dd.alias || []).filter((f) => f > fNn).map((f) => `${fmtF(f)} → ${fmtF(Math.abs(f - Math.round(f / fsN) * fsN))}`);
          nt(`⚠ Алиасингийн эсрэг шүүлтүүргүй децимац: f_N = ${fmtF(fNn)}-аас дээших агуулга эвхэгдэв${al.length ? " (" + al.join(", ") + ")" : Dd.pf ? " — богино долгион хуурамч урт долгион болж харагдана" : ""}`, true); }
        else nt(`Децимац: өмнөх нам давтамжийн шүүлтүүр (f_c = ${fmtF(cur.lastLP)}) нь алиасингаас хамгаалав`); }
      else if (k === "reg") { addOp({ op: "reg", rm: X.p.rm, pn: +X.p.pn, mw: +X.p.mw, uh: +X.p.uh, txt: opTxt.reg() }, "Регионал ялгалт", opTxt.reg()); X.step(4);
        if (Dd.pf) { const tw = Dd.Z[1] * 2, w = +X.p.mw * Dd.d; if (X.p.rm === "ma" && w < 2 * tw) nt(`Цонх ${fmtX(w)} нь аномалийн өргөнөөс (≈ ${fmtX(2 * tw)}) бага — локал аномалийн нэг хэсгийг «идэв»`, true); nt(`Локал аномали: далайц ${nf(cur.amp, 2)} ${Dd.yu}, x½ = ${nf(cur.xh * 1000, 0)} м (хэвтээ цилиндрт z ≈ x½)`); } }
      else if (k === "depth") depthFit();
      else if (k === "stk") { const n = +X.p.stk | 0; if (n < 2) { nt("Нийлбэрчлэх тоог ≥ 2 болгоно уу", true); return; } chain = chain.filter((q) => q.op !== "stk"); addOp({ op: "stk", n, txt: `N = ${n} (санамсаргүй шуугиан /√N)` }, "Нийлбэрчлэл", `N = ${n}`); }
      else if (k === "undo") { if (!chain.length) { nt("Буцаах алхам алга — эх өгөгдөл хэвээр", true); return; } const op = chain.pop(); run(); X.row([`↶ ${OPN[op.op]}`, "буцаав", +cur.snr.toFixed(1), fmtF(cur.fdom), "—"]); }
      else if (k === "rec") {
        reveal = true; dirty = true; const Dd2 = D(), dd = deps.map((q) => `${nf(q.h, 0)} м (${fmtF(q.fa)}–${fmtF(q.fb)})`).join(", ");
        X.result(`<b>Боловсруулалтын тайлан</b> — ${Dd2.n}: ${chain.length} алхам (${chain.map((q) => OPN[q.op]).join(" → ") || "—"}). N = ${cur.n}, Δ = ${nf(cur.d, 3)} ${Dd2.xu}, f<sub>N</sub> = ${fmtF(cur.fN)}, S/N = <b>${nf(cur.snr, 1)} дБ</b>, давамгайлах давтамж ${fmtF(cur.fdom)}.` +
          (Dd2.pf ? `<br>Локал аномали: ${nf(cur.amp, 2)} ${Dd2.yu}, x½ = ${nf(cur.xh * 1000, 0)} м. Спектрийн гүн: ${dd || "тооцоогүй"}. <i>Үнэн:</i> гүний эх үүсвэр ${Dd2.Z[0] * 1000} м, ойрын ${Dd2.Z[1] * 1000} м.` : `<br>Хугацааны мөрд: уялдаатай саад (${X.p.data === "seis" ? "50/150 Гц" : "wow"}) нийлбэрчлэлээр бус шүүлтүүрээр арилна.`) +
          `<br>Гүн спектрт бичигдсэн: гүний эх үүсвэр урт долгион өгдөг тул шүүлтүүр бүр далд утгаараа гүний шүүлтүүр — хээрт алиаслагдсаныг боловсруулалтаар засахгүй.`);
        doSync();
      }
    },
    tick(dt) { if (dirty && gD(dt)) drawAll(); },
    read() {
      const c = cur || {}, Dd = D(), dd = deps.slice(-2);
      return [["N / Δ", c.n ? `${c.n} / ${nf(c.d, 3)} ${Dd.xu}` : "—"], ["f_N (Найквист)", c.fN ? fmtF(c.fN) : "—"], ["Давамгайлах давтамж", c.fdom ? fmtF(c.fdom) : "—"], ["S/N (эх → одоо)", c.n ? `${nf(20 * lg(rms(base.s) / Math.max(1e-12, rms(Float64Array.from(base.o, (v, i) => v + base.r[i] * +X.p.nl)))), 1)} → ${nf(c.snr, 1)}` : "—", "дБ"],
        ["Локал аномали: далайц / x½", Dd.pf && c.amp != null ? `${nf(c.amp, 2)} ${Dd.yu} / ${nf(c.xh * 1000, 0)} м` : "—"], ["Спектрийн гүн", dd.length ? dd.map((q) => nf(q.h, 0)).join(" / ") : "—", "м"],
        ["Үнэн гүн (гүний / ойрын)", Dd.pf ? (reveal ? `${Dd.Z[0] * 1000} / ${Dd.Z[1] * 1000}` : "(2 тааруулалтын дараа)") : "—", Dd.pf && reveal ? "м" : ""], ["Боловсруулалтын алхам", String(chain.length)]];
    },
    busy: () => false,
    snap: () => ({ chain: chain.map((q) => Object.assign({}, q)), deps, reveal }),
    load(s) { loading = true; try { I._load(s); } finally { loading = false; } },
    _load(s) { if (!s) return; chain = Array.isArray(s.chain) ? s.chain.filter((q) => q && OPN[q.op]) : []; deps = Array.isArray(s.deps) ? s.deps.filter((q) => q && Number.isFinite(q.h)) : []; reveal = !!s.reveal; base = null; run(); lit = new Set(chain.map((q) => q.op)); if (deps.length) lit.add("depth"); light("none"); chartMode(); },
    dispose() { base = null; cur = null; },
  };
  const gD = gate(10);
  shadow(m1.g); shadow(m2.g);
  return I;
};

/* ======================= sensor — Геофон, бүртгэгч, багажийн шалгалт ======================= */
// Хөдөлгөөнт ороомогтой геофон = сааруулсан нэг чөлөөт зэрэгтэй (SDOF) систем:
// |H(f)| = G·(f/f₀)²/√((1 − (f/f₀)²)² + (2h·f/f₀)²), φ = atan2(2h·f/f₀, 1 − (f/f₀)²); h = h₀ + G²/(4π·f₀·m·(R_c + R_s)), G_eff = G·R_s/(R_c + R_s)
const GEOS = {
  g45: { n: "4.5 Гц", f0: 4.5, h0: 0.32, Rc: 380, G: 28.8, m: 0.0236, tk: 0.15, lim: 10 },
  g10: { n: "10 Гц", f0: 10, h0: 0.25, Rc: 375, G: 28.8, m: 0.011, tk: 0.05, lim: 20 },
  g14: { n: "14 Гц", f0: 14, h0: 0.24, Rc: 215, G: 20.0, m: 0.0074, tk: 0.03, lim: 20 },
  bad: { n: "гэмтэлтэй 10 Гц (f₀ шилжсэн)", f0: 11.5, h0: 0.22, Rc: 375, G: 25.9, m: 0.011, tk: 0.05, lim: 20, stick: 0.35, ds: "g10" },
};
const SWEEP = [1, 1.5, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 17, 20, 25, 30, 40, 50, 70, 100, 150, 200];
GP.sensor = (X) => {
  let loading = false; const doSync = () => { if (!loading) X.sync(); }, nt = (m, bad) => { if (!loading) X.note(m, bad); };
  const gp = () => GEOS[X.p.geo] || GEOS.g10, dsh = () => GEOS[gp().ds || X.p.geo] || gp();
  const RsOf = (u) => (u >= 5 ? Infinity : 10 ** u), Rs = () => RsOf(+X.p.rs), rsTxt = (r) => (Number.isFinite(r) ? nf(r, 0) + " Ом" : "∞");
  function eff(rs = Rs()) {
    const g = gp(), tl = +X.p.tilt, f0 = g.f0 * (1 + g.tk * (tl / 15) ** 2), hE = Number.isFinite(rs) ? g.G ** 2 / (4 * Math.PI * g.f0 * g.m * (g.Rc + rs)) : 0;
    const h = g.h0 + hE + (tl > g.lim ? 0.04 * (tl - g.lim) / 10 : 0), Ge = (Number.isFinite(rs) ? g.G * rs / (g.Rc + rs) : g.G) * Math.cos(tl * D2R);
    return { g, f0, h, hE, Ge, rs, tl };
  }
  // мэдрэг чанар S (В/(м/с)) ба фаз; v — тавцангийн хурдны далайц (мм/с) — наалддаг ороомогт сул хөдөлгөөн «алдагдана»
  function resp(f, E = eff(), v) {
    const r = f / E.f0, den = Math.sqrt((1 - r * r) ** 2 + (2 * E.h * r) ** 2), rel = r * r / den, fsp = 22 * E.g.f0;
    let S = E.Ge * rel * (1 + 0.5 / (1 + ((f - fsp) / (0.03 * fsp)) ** 2));
    if (E.g.stick && v != null) S *= clamp(1 - E.g.stick / Math.max(v * rel, 1e-6), 0, 1);
    return { S, ph: Math.atan2(2 * E.h * r, 1 - r * r) * R2D, rel };
  }
  function corner(E = eff()) { for (let r = 0.05; r < 20; r *= 1.004) { const den = Math.sqrt((1 - r * r) ** 2 + (2 * E.h * r) ** 2); if (r * r / den >= Math.SQRT1_2) return r * E.f0; } return null; }
  /* ---- 3D: чичиргээт тавцан, зүсэлттэй геофон, генератор, осциллограф, бүртгэгч, шунтын хайрцаг, шалгалтын тавиур ---- */
  const shk = new T.Group(); X.add(shk, -0.6, 0, 0.7);
  shk.add(X.rbox(2.2, 0.85, 1.7, 0.08, "#334155", { r: 0.5, m: 0.3 }));
  { const lb = X.text("ЧИЧИРГЭЭТ ТАВЦАН", { w: 1.3, size: 44, color: "#e2e8f0" }); lb.position.set(0, 0.42, 0.856); shk.add(lb); }
  const platen = new T.Group(); platen.position.y = 0.85; shk.add(platen);
  platen.add(X.cyl(0.75, 0.75, 0.12, "#94a3b8", { m: 0.7, r: 0.3, seg: 32 }));
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, b = X.cyl(0.04, 0.04, 0.15, "#475569", { m: 0.8 }); b.position.set(Math.cos(a) * 0.62, 0, Math.sin(a) * 0.62); platen.add(b); }
  X.tag(platen, "Чичиргээт тавцан (жишиг акселерометртэй): 1–200 Гц, хурдны далайц 0.1–20 мм/с");
  const acc = X.box(0.18, 0.14, 0.18, "#2563eb", { r: 0.4 }); acc.position.set(0.5, 0.12, -0.25); platen.add(acc); X.tag(acc, "Жишиг акселерометр — тавцангийн хурдыг баталгаажуулна");
  const gph = new T.Group(); gph.position.set(-0.05, 0.12, 0); platen.add(gph);
  const tiltG = new T.Group(); gph.add(tiltG);
  const caseM = own(X, "#9ca3af", { op: 0.3, r: 0.2, m: 0.3, side: true });
  const cs = X.cyl(0.3, 0.3, 0.78, caseM, { seg: 32, open: true }); tiltG.add(cs);
  const cap = X.cyl(0.32, 0.32, 0.06, "#16a34a", { seg: 32 }); cap.position.y = 0.78; tiltG.add(cap);
  const bot = X.cyl(0.32, 0.32, 0.05, "#16a34a", { seg: 32 }); tiltG.add(bot);
  const mag = X.cyl(0.13, 0.13, 0.62, "#1f2937", { m: 0.6, r: 0.3 }); mag.position.y = 0.08; tiltG.add(mag); X.tag(mag, "Байнгын соронз (их бие, газартай хамт хөдөлнө)");
  const coil = new T.Group(); tiltG.add(coil);
  { const cl = X.cyl(0.21, 0.21, 0.3, "#b45309", { m: 0.75, r: 0.35, seg: 28, open: true }); cl.position.y = 0.24; coil.add(cl);
    [0.22, 0.56].forEach((y) => { const s = X.cyl(0.25, 0.25, 0.015, "#e5e7eb", { m: 0.8, seg: 28 }); s.position.y = y; coil.add(s); }); }
  X.tag(coil, "Ороомог (инерцийн масс m) хавтгай пүршээр өлгөгдсөн — газрын хурдтай пропорциональ ЦХХ үүсгэнэ");
  [-0.1, 0.1].forEach((x) => { const t = X.cyl(0.03, 0.03, 0.1, "#f8fafc", { m: 0.8 }); t.position.set(x, 0.84, 0); tiltG.add(t); });
  X.tag(cs, "Геофоны зүсэлт: соронз, ороомог, хавтгай пүршүүд");
  const gen = X.device({ w: 2.2, h: 1.1, d: 1.5, color: "#e2e8f0", screen: { w: 1.4, h: 0.45, y: 0.75, bg: "#04140c", fg: "#7dffb2", px: 320 }, label: "ДОХИОНЫ ГЕНЕРАТОР", knobs: [[-0.7, 0.3], [0.7, 0.3, "#dc2626"]] });
  X.add(gen.g, -5.6, 0, -0.9, 0.3); X.tag(gen.g, "Дохионы генератор + өсгөгч → тавцангийн хөтлөгч");
  const osc = X.device({ w: 3.0, h: 1.8, d: 1.5, color: "#cbd5e1", screen: { w: 2.2, h: 1.2, y: 1.1, bg: "#020617", fg: "#38bdf8", px: 512 }, label: "ОСЦИЛЛОГРАФ", knobs: [[-1.25, 0.35], [1.25, 0.35]] });
  X.add(osc.g, -2.6, 0, -2.2, 0.08); X.tag(osc.g, "Осциллограф: тавцангийн хурд (шар) ба геофоны гаралт (цэнхэр)");
  const recd = X.device({ w: 2.2, h: 1.0, d: 1.5, color: "#1f2937", screen: { w: 1.6, h: 0.5, y: 0.66, bg: "#04140c", fg: "#7dffb2", px: 360 }, label: "", knobs: [] });
  X.add(recd.g, 1.2, 0, -2.2, -0.05); X.tag(recd.g, "24 битийн бүртгэгч: ADC, урьдчилсан өсгөгч, алиасингийн эсрэг шүүлтүүр");
  const shb = X.device({ w: 1.9, h: 0.8, d: 1.3, color: "#f2c230", screen: { w: 1.3, h: 0.32, y: 0.56, bg: "#111827", fg: "#fde68a", px: 320 }, label: "ШУНТ R_s", knobs: [[-0.55, 0.2], [0, 0.2], [0.55, 0.2]] });
  X.add(shb.g, 2.6, 0, 1.0, -0.2); X.tag(shb.g, "Шунт эсэргүүцлийн декад хайрцаг (100 Ом – ∞)");
  // шалгалтын тавиур: эсэргүүцлийн станц + жишиг эсэргүүцэл, Гельмгольцын ороомог + протон мэдрэгч
  const resM = instrument(X, { w: 1.6, h: 0.85, d: 1.2, color: "#f2c230", label: "ЭСЭРГ. СТАНЦ", spx: 280, keys: 2 }); X.add(resM.g, 6.3, 0, 1.6, -0.5);
  const stds = [1, 10, 100].map((R, i) => { const b = X.rbox(0.5, 0.3, 0.36, 0.04, "#e5e7eb"); X.add(b, 5.0 + i * 0.62, 0, 2.75); const t = X.text(`${R} Ом`, { w: 0.42, size: 40, color: "#0f172a" }); t.position.set(0, 0.16, 0.19); b.add(t); X.tag(b, `Жишиг эсэргүүцэл ${R} Ом (±0.01 %)`); return b; });
  X.tag(resM.g, "Эсэргүүцлийн станц — жишиг эсэргүүцлээр R = ΔV/I-г шалгана (±1 %)");
  const hh = new T.Group(); X.add(hh, 6.1, 0, -1.6, -0.4);
  const torM = own(X, "#b45309", { m: 0.75, r: 0.35 }), torG = new T.TorusGeometry(0.78, 0.07, 12, 48);
  [-0.39, 0.39].forEach((x) => { const t = new T.Mesh(torG, torM); t.rotation.y = Math.PI / 2; t.position.set(x, 1.05, 0); hh.add(t); const st = X.box(0.08, 0.3, 0.5, "#475569"); st.position.set(x, 0, 0); hh.add(st); });
  hh.add(X.box(1.0, 0.06, 0.6, "#475569"));
  const psens = X.cyl(0.11, 0.11, 0.36, "#f8fafc", { seg: 16 }); psens.rotation.z = Math.PI / 2; psens.position.set(0.18, 1.05, 0); hh.add(psens);
  X.tag(hh, "Гельмгольцын ороомог (n = 50, r = 0.5 м): B = 0.7155·μ₀·n·I/r — протон соронзон хэмжүүрийн шалгалт");
  [[[-5.0, 1.0, -0.2], [-1.5, 0.95, 0.5]], [[-0.6, 1.9, 0.7], [2.0, 0.85, 1.0]], [[2.0, 0.6, 1.0], [1.2, 0.5, -1.4]], [[-0.6, 1.9, 0.7], [-2.6, 0.6, -1.4]]].forEach(([a, b], i) => X.wire(a, b, ["#dc2626", "#2563eb", "#16a34a", "#f59e0b"][i], { sag: 0.4, r: 0.025 }));
  const ov = X.overlay({ title: "Осциллограф ба тоон бүртгэл (ADC)", w: 350, h: 300 });

  /* ---- төлөв ---- */
  let sets = [], step = null, nStep = 0, rcM = null, dig = null, ver = null, anim = null, ovDirty = true, swI = 0, nRec = 0, phase = 0, stepVis = -1;
  const SC = ["#2563eb", "#e11d48", "#16a34a"];
  function setFor(rs) { const key = Number.isFinite(rs) ? Math.round(rs) : -1; let s = sets.find((q) => q.key === key && q.geo === X.p.geo); if (!s) { s = { key, geo: X.p.geo, rs, pts: [] }; sets.push(s); if (sets.length > 3) sets.shift(); } return s; }
  function plot() {
    for (let i = 0; i < 3; i++) { const s = sets[i]; X.plotSet(i, s ? s.pts.slice().sort((a, b) => a[0] - b[0]) : []);
      X.plotSet(3 + i, s ? Array.from({ length: 61 }, (_, k) => { const f = 10 ** (k * lg(200) / 60), E = eff(s.rs); return [+lg(f).toFixed(4), +resp(f, E).S.toPrecision(4)]; }) : []); }
  }
  function record(quiet) {
    const f = +X.p.f, v = +X.p.va, E = eff(), R = resp(f, E, v), r = rng(hsh(nRec++, f, v, E.h)), V = R.S * v * (1 + 0.01 * gss(r)), S = V / v, ph = R.ph + 0.5 * gss(r);
    const s = setFor(E.rs); s.pts = s.pts.filter((p) => Math.abs(p[0] - lg(f)) > 1e-3); s.pts.push([+lg(f).toFixed(4), +S.toPrecision(4)]);
    X.row([f, +V.toPrecision(4), +S.toPrecision(4), +ph.toFixed(1), +E.h.toFixed(3)]); plot();
    if (sets.reduce((a, q) => a + q.pts.length, 0) >= 8) X.step(2); if (Math.abs(E.h - 0.7) < 0.05 && s.pts.length >= 3) X.step(3);
    if (!quiet) nt(`f = ${f} Гц: V = ${nf(V, 2)} мВ, S = ${nf(S, 2)} В/(м/с), φ = ${nf(ph, 1)}°`); ovDirty = true; doSync();
  }
  // алхамт туршилт: тогтмол гүйдлээр ороомгийг шилжүүлээд тасална → x″ + 2hω₀x′ + ω₀²x = −μω₀²·sgn(x′) (наалдалт), RK4
  function runStep() {
    const E = eff(), w0 = TAU * E.f0, h = E.h, dt = 0.0002, Tm = Math.min(1.4, 5 / E.f0 + 0.05), n = Math.round(Tm / dt), y = new Float32Array(n), mu = E.g.stick ? 0.035 : 0, r = rng(hsh(nStep, E.f0, h));
    const ac = (x, v) => -2 * h * w0 * v - w0 * w0 * x - mu * w0 * w0 * Math.sign(v);
    let x = 1, v = 0, amax = 0;
    for (let i = 0; i < n; i++) { y[i] = v; amax = Math.max(amax, Math.abs(v));
      const k1x = v, k1v = ac(x, v), k2x = v + k1v * dt / 2, k2v = ac(x + k1x * dt / 2, v + k1v * dt / 2), k3x = v + k2v * dt / 2, k3v = ac(x + k2x * dt / 2, v + k2v * dt / 2), k4x = v + k3v * dt, k4v = ac(x + k3x * dt, v + k3v * dt);
      x += dt / 6 * (k1x + 2 * k2x + 2 * k3x + k4x); v += dt / 6 * (k1v + 2 * k2v + 2 * k3v + k4v); }
    for (let i = 0; i < n; i++) y[i] = y[i] / amax + 0.01 * gss(r);
    // тэг огтлолт (гистерезистэй) ба хагас үе бүрийн оргил
    const th = 0.03, zc = [], pk = []; let sgn = 0, best = 0, bi = 0;
    for (let i = 1; i < n; i++) { const s = y[i] > th ? 1 : y[i] < -th ? -1 : 0; if (!s) continue; if (!sgn) sgn = s;
      if (s !== sgn) { pk.push({ a: best, i: bi }); let j = i; while (j > 0 && Math.sign(y[j - 1]) === s) j--; zc.push(j * dt); sgn = s; best = 0; }
      if (Math.abs(y[i]) > best) { best = Math.abs(y[i]); bi = i; } }
    const o = { y, dt, n, Rs: E.rs, pk, f0: null, h: null };
    if (pk.length >= 2 && zc.length >= 2) {
      const L = Math.log(pk[0].a / pk[1].a); o.h = L / Math.sqrt(Math.PI ** 2 + L * L); const Td = 2 * (zc[1] - zc[0]); o.f0 = 1 / (Td * Math.sqrt(Math.max(1e-6, 1 - o.h * o.h)));
      if (pk.length >= 3) { const L2 = Math.log(pk[1].a / pk[2].a); o.h2 = L2 / Math.sqrt(Math.PI ** 2 + L2 * L2); }
    }
    return o;
  }
  function doStep() {
    nStep++; step = runStep(); stepVis = 0; rcM = gp().Rc * (1 + 0.002 * gss(rng(hsh(nStep, 9)))); X.step(0);
    if (step.f0 == null) { nt(`Хэт их сааруулалт (h ≈ ${nf(eff().h, 2)}) — хэлбэлзэл ажиглагдсангүй, f₀-г алхамт туршилтаар тодорхойлох боломжгүй. Шунтыг салгаж (∞) давтана уу.`, true); }
    else { if (!Number.isFinite(step.Rs)) { step.open = true; X.step(1); }
      const nl = step.h2 != null && Math.abs(step.h2 - step.h) > 0.06 * Math.max(step.h, 0.1);
      nt(`Алхамт туршилт: a₁/a₂ = ${nf(step.pk[0].a / step.pk[1].a, 2)} → h = ${nf(step.h, 3)}, T_d → f₀ = ${nf(step.f0, 2)} Гц, R_c = ${nf(rcM, 1)} Ом` + (nl ? ` ⚠ дараагийн хос оргилоор h = ${nf(step.h2, 3)} — шугаман бус (ороомог наалддаг)` : ""), nl); }
    open0 = step.open ? { f0: step.f0, h0: step.h } : open0; ovDirty = true; doSync();
  }
  let open0 = null;
  function doShunt() {
    const ds = dsh(), f0 = open0 ? open0.f0 : ds.f0, h0 = open0 ? open0.h0 : ds.h0, g = gp(), need = 0.7 - h0;
    if (!(need > 0.02)) { nt("Нээлттэй хэлхээний сааруулалт аль хэдийн ≥ 0.7", true); return; }
    const Rsv = ds.G ** 2 / (4 * Math.PI * f0 * ds.m * need) - g.Rc, u = clamp(lg(Math.max(100, Rsv)), 2, 4.99);
    X.setParam("rs", +u.toFixed(2)); ovDirty = true; updScreens();
    nt(`R_s = G²/(4π·f₀·m·(0.7 − h₀)) − R_c = ${nf(Rsv, 0)} Ом (${open0 ? "хэмжсэн f₀, h₀" : "паспортын утга"}) → h = ${nf(eff().h, 3)}, G_eff = ${nf(eff().Ge, 1)} В/(м/с)`);
  }
  // тоон бүртгэл: аналог дохио → AA шүүлтүүр → өсгөлт → хязгаарлалт ±2.5 В → квантчлал (LSB = 5 В/2^N)
  function digit() {
    const f = +X.p.f, v = +X.p.va, E = eff(), S = resp(f, E, v).S, fs = +X.p.sr, N = +X.p.bits, gn = 10 ** (+X.p.gn / 20), fN = fs / 2;
    const Haa = X.p.aa ? 1 / Math.sqrt(1 + (f / (0.8 * fN)) ** 24) : 1, A = S * v / 1000 * gn * Haa, LSB = 5 / 2 ** N, fa = Math.abs(f - Math.round(f / fs) * fs);
    dig = { f, fs, N, A, A0: S * v / 1000 * gn, LSB, fa, al: f > fN && !X.p.aa, clip: A > 2.5, Haa, DR: 6.02 * N + 1.76, Tw: clamp(Math.max(5 / Math.max(fa, 0.5), 24 / fs), 0.02, 1) };
    X.step(4); ovDirty = true; updScreens();
    nt(`ADC ${N} бит: LSB = ${lsbT(LSB)}, динамик муж ${nf(dig.DR, 1)} дБ; дохио ${nf(dig.A * 1000, 2)} мВ = ${nf(dig.A / LSB, 1)} LSB` + (dig.clip ? " ⚠ ХЯЗГААРЛАГДАВ (clipping)" : "") + (dig.al ? ` ⚠ алиасинг: ${f} Гц → ${nf(fa, 1)} Гц` : f > fN ? ` — AA шүүлтүүр ${nf(-20 * lg(Haa), 0)} дБ сулруулав` : ""), dig.clip || dig.al);
    doSync();
  }
  function verify() {
    const k = X.p.chk, r = rng(hsh(nStep, nRec, k === "res" ? 2 : k === "mag" ? 3 : 1)); let html = "", ok = true;
    if (k === "geo") {
      const ds = dsh(), so = sets.find((s) => s.key === -1 && s.geo === X.p.geo), hiF = so ? so.pts.filter((p) => 10 ** p[0] >= 4 * ds.f0 && 10 ** p[0] <= 12 * ds.f0) : [];
      const relT = (f) => { const r = f / open0.f0; return r * r / Math.sqrt((1 - r * r) ** 2 + (2 * open0.h0 * r) ** 2); };
      if (!open0 || !hiF.length) { nt("Шалгахад: шунтгүй (∞) алхамт туршилт (f₀, h₀) ба ≥ 1 цэг f = 4…12·f₀ мужид хэмжсэн байх хэрэгтэй", true); return; }
      const Gm = hiF.reduce((a, p) => a + p[1] / relT(10 ** p[0]), 0) / hiF.length, ef = (open0.f0 - ds.f0) / ds.f0 * 100, eg = (Gm - ds.G) / ds.G * 100, p1 = Math.abs(ef) <= 5, p2 = Math.abs(eg) <= 10; ok = p1 && p2;
      html = `<b>Геофоны шалгалт (паспорт ${ds.n})</b>: f₀ = ${nf(open0.f0, 2)} Гц (паспорт ${ds.f0}, ${nfs(ef, 1)} %, зөвшөөрөх ±5 %) — ${p1 ? "✔" : "✘"}; G = ${nf(Gm, 1)} В/(м/с) (паспорт ${ds.G}, ${nfs(eg, 1)} %, ±10 %) — ${p2 ? "✔" : "✘"}; h₀ = ${nf(open0.h0, 3)} (паспорт ${ds.h0}). R_c = ${rcM ? nf(rcM, 1) : "—"} Ом.` +
        (+X.p.tilt > gp().lim ? ` ⚠ Хазайлт ${X.p.tilt}° &gt; ${gp().lim}° — f₀, h гажсан.` : "") + `<br>Дүгнэлт: <b>${ok ? "ТЭНЦСЭН" : "ТЭНЦЭЭГҮЙ — ашиглалтаас хасна"}</b>.`;
    } else if (k === "res") {
      const I = 10, rows = [1, 10, 100].map((R) => { const Rm = R * (1 + 0.002 + 0.0025 * gss(r)), e = (Rm - R) / R * 100; if (Math.abs(e) > 1) ok = false; return `${R} Ом: ΔV = ${nf(I * Rm, 3)} мВ, I = ${I} мА → R = ${nf(Rm, 4)} Ом (${nfs(e, 2)} %)`; });
      html = `<b>Эсэргүүцлийн станцын шалгалт</b> R = ΔV/I, жишиг эсэргүүцлүүдээр:<br>${rows.join("<br>")}<br>Зөвшөөрөх ±1 % — <b>${ok ? "ТЭНЦСЭН" : "ТЭНЦЭЭГҮЙ"}</b>.`;
    } else {
      const n = 50, rr0 = 0.5, I = 0.8, B = 0.7155 * 4e-7 * Math.PI * n * I / rr0 * 1e9, fL = 0.0425764 * B, fm = fL + 0.012 * gss(r), Bm = fm / 0.0425764, dB = Bm - B; ok = Math.abs(dB) < 1;
      html = `<b>Протон соронзон хэмжүүрийн шалгалт</b> (тэг орны өрөөнд Гельмгольцын ороомог, n = ${n}, r = ${rr0} м, I = ${I} А): B = 0.7155·μ₀·n·I/r = <b>${nf(B, 1)} нТл</b> → Ларморын давтамж f = γ<sub>p</sub>/2π·B = ${nf(fL, 3)} Гц; хэмжсэн f = ${nf(fm, 3)} Гц → B = ${nf(Bm, 1)} нТл (${nfs(dB, 2)} нТл). Зөвшөөрөх ±1 нТл — <b>${ok ? "ТЭНЦСЭН" : "ТЭНЦЭЭГҮЙ"}</b>. Мэдрэгчийн орчмын градиент &lt; 500 нТл/м байх ёстой (их бол дохио хурдан унтарна).`;
    }
    ver = { k, ok }; X.step(5); X.result(html + `<br>Геофон бол пүрштэй масс: зөвхөн хувийн давтамжаасаа дээш, h ≈ 0.7 сааруулалттай үед газрын хурдыг үнэн бичнэ — хязгаарлагдсан далайц, алиаслагдсан давтамжийг ямар ч бүртгэгч сэргээж чадахгүй.`); doSync();
  }
  /* ---- оверлей ба дэлгэцүүд ---- */
  function drawScope(c, x, y, w, h, fs) {
    c.fillStyle = "#020617"; c.fillRect(x, y, w, h);
    if (step && stepVis >= 0) {
      const S = step, nShow = Math.max(2, Math.floor(S.n * clamp(stepVis, 0, 1))), st = Math.max(1, Math.floor(S.n / 600)), pts = []; for (let i = 0; i < nShow; i += st) pts.push([i * S.dt * 1000, S.y[i]]);
      gplot(c, x, y, w, h, [{ pts, c: "#38bdf8", w: 1.6 * fs / 10 }], { fs, dark: true, bg: "#020617", xr: [0, S.n * S.dt * 1000], yr: [-1.15, 1.15], xl: "t, мс (алхамт туршилт)", yl: "U/U_max",
        over: (sx, sy) => { if (stepVis < 1) return; c.fillStyle = "#facc15"; S.pk.slice(0, 3).forEach((p, i) => { c.beginPath(); c.arc(sx(p.i * S.dt * 1000), sy(S.y[p.i]), 3.5 * fs / 10, 0, TAU); c.fill(); txt(c, `a${i + 1}`, sx(p.i * S.dt * 1000) + 5, sy(S.y[p.i]), { f: F(fs * 0.9, 800), c: "#facc15" }); });
          if (S.h != null) txt(c, `h = ${nf(S.h, 3)}  f₀ = ${nf(S.f0, 2)} Гц`, sx(S.n * S.dt * 1000) - 6, sy(1.05), { f: F(fs, 800), c: "#e2e8f0", a: "right" }); } });
      return;
    }
    const f = +X.p.f, R = resp(f, eff(), +X.p.va), T2 = 2 / f, A = [], B = [];
    for (let i = 0; i <= 240; i++) { const t = T2 * i / 240, wt = TAU * f * t + phase; A.push([t * 1000, Math.sin(wt)]); B.push([t * 1000, (R.S / Math.max(1e-6, eff().Ge)) * Math.sin(wt + R.ph * D2R)]); }
    gplot(c, x, y, w, h, [{ pts: A, c: "#facc15", w: 1.5 * fs / 10 }, { pts: B, c: "#38bdf8", w: 1.8 * fs / 10 }], { fs, dark: true, bg: "#020617", yr: [-1.3, 1.3], xl: "t, мс", yl: "норм. далайц",
      over: (sx, sy, X0, Y0, pw) => txt(c, `тавцан v (шар) · геофон U (цэнхэр) · φ = ${nf(R.ph, 0)}°`, X0 + pw - 4, Y0 + 8, { f: F(fs * 0.85, 700), c: "#e2e8f0", a: "right" }) });
  }
  function drawADC(c, x, y, w, h, fs) {
    c.fillStyle = "#ffffff"; c.fillRect(x, y, w, h);
    if (!dig) { txt(c, "«Тоон бүртгэл» — ADC-ийн бит, түүвэрлэлт, AA шүүлтүүрийг шалгана", x + w / 2, y + h / 2, { a: "center", f: F(fs, 700), c: "#64748b" }); return; }
    const D0 = dig, Tw = D0.Tw, an = [], sm = [], st = [], q = (v) => Math.round(clamp(v, -2.5, 2.5) / D0.LSB) * D0.LSB, A = D0.A;
    for (let i = 0; i <= 600; i++) { const t = Tw * i / 600; an.push([t * 1000, clamp(A * Math.sin(TAU * D0.f * t), -2.8, 2.8) * 1000]); }
    const ns = Math.min(400, Math.floor(Tw * D0.fs)); for (let k = 0; k <= ns; k++) { const t = k / D0.fs, v = q(A * Math.sin(TAU * D0.f * t)) * 1000; sm.push([t * 1000, v]); st.push([t * 1000, v]); st.push([(k + 1) / D0.fs * 1000, v]); }
    const ym = Math.min(2600, Math.max(A * 1000 * 1.3, D0.LSB * 1000 * 3));
    gplot(c, x, y, w, h, [{ pts: an, c: "#94a3b8", w: 1.2 * fs / 10 }, { pts: st, c: "#2563eb", w: 1.4 * fs / 10 }, { pts: sm, c: "#e11d48", w: 0, line: false, dots: 2.4 * fs / 10 }],
      { fs, yr: [-ym, ym], xr: [0, Tw * 1000], xl: "t, мс", yl: "U, мВ", lines: D0.clip ? [{ y: 2500, n: "+2.5 В", c: "#dc2626" }, { y: -2500, c: "#dc2626" }] : [],
        over: (sx, sy, X0, Y0, pw) => txt(c, `${D0.N} бит · ${D0.fs} Гц${D0.al ? ` · АЛИАС ${nf(D0.fa, 1)} Гц` : ""}${D0.clip ? " · CLIP" : ""}`, X0 + pw - 4, Y0 + 8, { f: F(fs * 0.9, 800), c: D0.al || D0.clip ? "#dc2626" : "#0f172a", a: "right", halo: "#fff", hw: 3 }) });
  }
  function drawOv() { const c = ov.ctx; drawScope(c, 0, 0, ov.W, ov.H * 0.5, 10); drawADC(c, 0, ov.H * 0.5, ov.W, ov.H * 0.5, 10); osc.scr.set((cc, W, H) => drawScope(cc, 0, 0, W, H, 15)); ovDirty = false; }
  function updScreens() {
    const E = eff(); setS(gen.scr, [`f = ${nf(+X.p.f, 1)} Гц`, `v = ${nf(+X.p.va, 1)} мм/с`]); setS(shb.scr, [`R_s = ${rsTxt(E.rs)}`, `h = ${nf(E.h, 2)}`]);
    setS(recd.scr, [`${X.p.bits} БИТ · ${X.p.sr} Гц`, `AA ${X.p.aa ? "АСААЛТТАЙ" : "УНТРААЛТТАЙ"} · +${X.p.gn} дБ`]); setS(resM.scr, X.p.chk === "res" ? ["ЖИШИГ R", "1 / 10 / 100 Ом"] : ["ЭСЭРГ. СТАНЦ", "БЭЛЭН"]);
  }
  const I = {
    title: "Геофизикийн тоног төхөөрөмж: геофоны давтамжийн шинж, сааруулалт, мэдрэг чанар; тоон бүртгэл (ADC), багажийн шалгалт",
    goal: "Геофоныг чичиргээт тавцан дээр туршиж <b>хувийн давтамж f₀, сааруулалтын коэффициент, мэдрэг чанар</b>-ыг (алхамт ба давтамжийн шинжийн аргаар) тодорхойлж, шунт эсэргүүцлээр сааруулалтыг 0.6–0.7-д тохируулах; тоон бүртгэлийн <b>түүвэрлэлтийн давтамж, битийн тоо, алиасингийн эсрэг шүүлтүүр</b>-ийн нөлөөг шалгах; эсэргүүцлийн станц, соронзон хэмжүүрийг жишиг эсэргүүцэл, жишиг ороомгоор баталгаажуулах.",
    kit: ["Геофон 4.5/10/14 Гц, шунт эсэргүүцлийн хайрцаг", "Чичиргээт тавцан (жишиг акселерометртэй), дохионы генератор", "Осциллограф, 24 битийн бүртгэгч", "Тогтмол гүйдлийн эх үүсвэр (алхамт туршилт)", "Жишиг эсэргүүцэл 1/10/100 Ом (эсэргүүцлийн станцад)", "Гельмгольцын ороомог (соронзон хэмжүүрт)"],
    theory: "<p><b>Хөдөлгөөнт ороомогтой геофон</b> — сааруулсан нэг чөлөөт зэрэгтэй систем: хурдны мэдрэг чанар |H(f)| = G·(f/f₀)²/√((1 − (f/f₀)²)² + (2h·f/f₀)²); фаз φ = atan(2h(f/f₀)/(1 − (f/f₀)²)). h ≈ 0.6–0.7 үед f₀-оос дээш шинж хавтгай.</p>" +
      "<p><b>Сааруулалт:</b> h = h₀ + G²/(4π·f₀·m·(R<sub>c</sub> + R<sub>s</sub>)) (нээлттэй хэлхээнд h₀ ≈ 0.2–0.3; R<sub>c</sub> — ороомог, R<sub>s</sub> — шунт); үйлчлэх мэдрэг чанар G<sub>eff</sub> = G·R<sub>s</sub>/(R<sub>c</sub> + R<sub>s</sub>) (жишээ нь 28.8 В/(м/с)).</p>" +
      "<p><b>Алхамт туршилт:</b> дараалсан эсрэг оргилын харьцаа a₁/a₂ → h = ln(a₁/a₂)/√(π² + ln²(a₁/a₂)); сааруулсан үе T<sub>d</sub> → f₀ = 1/(T<sub>d</sub>·√(1 − h²)). 4.5 Гц-ийн босоо геофон 10–15°-аас их хазайвал гажина; хуурамч резонанс ≈ 20–25·f₀.</p>" +
      "<p><b>ADC:</b> динамик муж ≈ 6.02·N + 1.76 дБ; LSB = V<sub>fs</sub>/2<sup>N</sup> (энд V<sub>fs</sub> = 5 В оргилоос оргил); f<sub>s</sub> ≥ 2·f<sub>max</sub> ба алиасингийн эсрэг нам давтамжийн шүүлтүүр; урьдчилсан өсгөлт ба хязгаарлалтын (clipping) тэнцвэр.</p>" +
      "<p><b>Багажийн шалгалт:</b> эсэргүүцлийн станц R<sub>хэмж</sub> = ΔV/I-г жишигтэй (±1 %); протон соронзон хэмжүүр — Гельмгольцын ороомгийн орон B = 0.7155·μ₀·n·I/r, Ларморын давтамж f = (γ<sub>p</sub>/2π)·B = 0.042576 Гц/нТл·B; градиентийн хязгаар.</p>",
    safety: "Цахилгаан хэмжих хэрэгслийн газардуулга; чичиргээт тавцанд хуруу хавчуулахгүй; геофоны үзүүр хурц; багажийг унагахгүй.",
    steps: ["Геофоныг тавцанд бэхэлж ороомгийн эсэргүүцлийг хэмжинэ", "Алхамт (гүйдэл таслах) туршилтаар f₀, h₀-г тодорхойлно", "Давтамжийг 1–100 Гц шатлан өөрчилж гаралтын далайц, фазыг бичнэ", "Шунт эсэргүүцлийг сонгож h ≈ 0.7 болгоно", "Бүртгэгчийн түүвэрлэлт, бит, шүүлтүүрийг өөрчилж алиасинг, квантчлалыг ажиглана", "Багажийн паспортын утгатай харьцуулж дүгнэнэ"],
    params: [
      { k: "geo", n: "Геофон", opts: Object.entries(GEOS).map(([k, v]) => [k, v.n]), v: "g10" },
      { k: "rs", n: "Шунт эсэргүүцэл R_s", min: 2, max: 5.01, step: 0.01, v: 5.01, fmt: (u) => rsTxt(RsOf(u)) },
      { k: "f", n: "Тавцангийн давтамж", u: "Гц", min: 1, max: 200, step: 0.5, v: 10 },
      { k: "va", n: "Тавцангийн хурдны далайц", u: "мм/с", min: 0.1, max: 20, step: 0.1, v: 2 },
      { k: "tilt", n: "Хазайлт", u: "°", min: 0, max: 30, step: 1, v: 0 },
      { k: "bits", n: "ADC бит", opts: [["8", "8"], ["12", "12"], ["16", "16"], ["24", "24"]], v: "24" },
      { k: "sr", n: "Түүвэрлэлтийн давтамж", opts: [["125", "125 Гц"], ["250", "250 Гц"], ["500", "500 Гц"], ["1000", "1000 Гц"], ["4000", "4000 Гц"]], v: "1000" },
      { k: "aa", n: "Алиасингийн эсрэг шүүлтүүр", bool: true, v: true },
      { k: "gn", n: "Урьдчилсан өсгөлт", opts: [["0", "0 дБ"], ["12", "12 дБ"], ["24", "24 дБ"], ["36", "36 дБ"]], v: "0" },
      { k: "chk", n: "Багажийн шалгалт", opts: [["geo", "геофон"], ["res", "эсэргүүцлийн станц"], ["mag", "соронзон хэмжүүр"]], v: "geo" },
    ],
    actions: [{ k: "step", n: "Алхамт туршилт", pri: true, icon: "play" }, { k: "sweep", n: "Давтамжаар гүйлгэх (авто)", icon: "play" }, { k: "shunt", n: "Шунт тохируулах (h = 0.7)", icon: "play" }, { k: "rec", n: "Бүртгэх", icon: "play" }, { k: "dig", n: "Тоон бүртгэл (ADC)", icon: "play" }, { k: "ver", n: "Паспорттой харьцуулах", icon: "play" }],
    chart: { x: "lg f  [f, Гц]", y: "мэдрэг чанар, В/(м/с)", type: "both", logy: true, series: [{ n: "Хэмжсэн (шунт 1)", c: SC[0] }, { n: "Хэмжсэн (шунт 2)", c: SC[1] }, { n: "Хэмжсэн (шунт 3)", c: SC[2] }, { n: "Онол 1", c: "#93c5fd" }, { n: "Онол 2", c: "#fda4af" }, { n: "Онол 3", c: "#86efac" }] },
    cols: ["f, Гц", "V гар., мВ", "Мэдрэг чанар", "Фаз, °", "h"],
    view: { pos: [0.2, 6.6, 14.2], target: [0.2, 1.4, -0.4] },
    reset() { sets = []; step = null; open0 = null; rcM = null; dig = null; ver = null; anim = null; stepVis = -1; X.plotClear(); X.clearRows(); X.result(null); X.act("sweep", { on: false }); updScreens(); ovDirty = true; },
    onParam(k) {
      if (k === "geo") { X.setParam("rs", 5.01); I.reset(); return; }
      if (k === "rs" || k === "tilt") { stepVis = -1; plot(); }
      if (["bits", "sr", "aa", "gn"].includes(k) && dig) digit();
      if (k === "f" || k === "va") stepVis = -1;
      updScreens(); ovDirty = true;
    },
    onAction(k) {
      if (anim && k !== "sweep") { nt("Автомат гүйлгэлт явагдаж байна", true); return; }
      if (k === "step") { doStep(); anim = { k: "step", t: 0 }; }
      else if (k === "sweep") { if (anim) { anim = null; X.act("sweep", { on: false }); return; } swI = 0; anim = { k: "sweep", t: 0 }; X.act("sweep", { on: true }); stepVis = -1; }
      else if (k === "shunt") doShunt();
      else if (k === "rec") { stepVis = -1; record(); }
      else if (k === "dig") digit();
      else if (k === "ver") verify();
    },
    tick(dt, t) {
      const f = +X.p.f, E = eff(), R = resp(f, E, +X.p.va), fv = Math.min(f, 2.5), A = 0.03 * clamp(+X.p.va / 5, 0.15, 1);
      phase += dt * TAU * fv; const yp = A * Math.sin(phase); platen.position.y = 0.85 + yp;
      tiltG.rotation.z = -(+X.p.tilt) * D2R;
      if (anim && anim.k === "step") { anim.t += dt; stepVis = clamp(anim.t / 1.6, 0, 1); const S = step, i = Math.min(S.n - 1, Math.floor(stepVis * S.n)); coil.position.y = 0.05 * S.y[i];
        platen.position.y = 0.85; if (gO(dt)) drawOv(); if (stepVis >= 1) { anim = null; ovDirty = true; } }
      else coil.position.y = -0.6 * A * R.rel * Math.sin(phase + R.ph * D2R);
      if (anim && anim.k === "sweep") { anim.t += dt; if (anim.t >= 0.28) { anim.t = 0; if (swI >= SWEEP.length) { anim = null; X.act("sweep", { on: false }); nt("Давтамжийн шинж бичигдлээ — онолын муруйтай харьцуулна уу"); } else { X.setParam("f", SWEEP[swI++]); record(true); updScreens(); } } }
      if (ovDirty && gO(dt)) drawOv();
      else if (!anim && stepVis < 0 && gS(dt)) osc.scr.set((cc, W, H) => drawScope(cc, 0, 0, W, H, 15));
    },
    read() {
      const E = eff(), c3 = corner(E), d = dig;
      return [["Ороомгийн эсэргүүцэл R_c", rcM ? nf(rcM, 1) : "—", "Ом"], ["f₀ / h₀ (алхамт, ∞)", open0 ? `${nf(open0.f0, 2)} Гц / ${nf(open0.h0, 3)}` : "—"], ["h (шунттай, онол)", nf(E.h, 3)], ["G / G_eff", `${nf(E.g.G, 1)} / ${nf(E.Ge, 1)}`, "В/(м/с)"],
        ["−3 дБ давтамж", nf(c3, 2), "Гц"], ["Хазайлт", +X.p.tilt > E.g.lim ? `⚠ ${X.p.tilt}° > ${E.g.lim}° — гажилт` : `${X.p.tilt}° (хэвийн)`], ["ADC: LSB / динамик муж", `${lsbT(5 / 2 ** +X.p.bits)} / ${nf(6.02 * +X.p.bits + 1.76, 1)} дБ`],
        ["Алиасинг", f2a()], ["Паспорттой", ver ? (ver.ok ? "✔ тэнцсэн" : "✘ тэнцээгүй") + ` (${ver.k === "geo" ? "геофон" : ver.k === "res" ? "эсэрг. станц" : "соронзон"})` : "—"], ["Сүүлийн тоон бүртгэл", d ? `${nf(d.A * 1000, 2)} мВ = ${nf(d.A / d.LSB, 0)} LSB${d.clip ? " ⚠ CLIP" : ""}` : "—"]];
    },
    busy: () => !!anim,
    snap: () => ({ sets, nStep, nRec, rcM, open0, ver, dg: !!dig }),
    load(s) { loading = true; try { I._load(s); } finally { loading = false; } },
    _load(s) {
      if (!s) return; anim = null; sets = Array.isArray(s.sets) ? s.sets.filter((q) => q && Array.isArray(q.pts)).map((q) => ({ ...q, rs: q.key === -1 ? Infinity : q.key })) : []; nStep = s.nStep | 0; nRec = s.nRec | 0; rcM = s.rcM ?? null; open0 = s.open0 || null; ver = s.ver || null;
      step = nStep ? runStep() : null; stepVis = -1; dig = null; if (s.dg) digit(); plot(); updScreens(); ovDirty = true;
    },
    dispose() { torG.dispose(); step = null; },
  };
  const lsbT = (v) => (v >= 1e-3 ? nf(v * 1000, 2) + " мВ" : v >= 1e-6 ? nf(v * 1e6, 2) + " мкВ" : nf(v * 1e9, 0) + " нВ");
  const f2a = () => { const f = +X.p.f, fs = +X.p.sr; return f > fs / 2 ? (X.p.aa ? `f > f_N, AA сулруулна` : `⚠ ${f} → ${nf(Math.abs(f - Math.round(f / fs) * fs), 1)} Гц`) : `үгүй (f_N = ${fs / 2} Гц)`; };
  const gO = gate(12), gS = gate(8);
  shadow(shk); shadow(gen.g); shadow(osc.g); shadow(recd.g); shadow(shb.g); shadow(resM.g);
  return I;
};

L.sim("gphy", (X, mode, sub) => (GP[mode] || GP.ves)(X, sub));
})();
