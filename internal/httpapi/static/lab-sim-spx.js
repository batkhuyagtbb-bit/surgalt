/* surgalt.mn — лабораторийн хөдөлгүүр «spx»: молекулын спектроскопи (салбар «Органик хими», «Эмийн хими», «Химийн багаж»).
   ir   — органик нэгдлийн ИУ спектр унших дасгал: 12 лавлах нэгдэл + seed-ээр сонгосон 3 үл мэдэгдэх; курсороор оргил олж холбоо оноох,
          функциональ бүлгийн мужийн шингээлт (багана), Гуковын хуулиар ν̃ ≈ 1303·√(k/μ), холбооны хэлбэлзлийн 3D анимаци, ангилал тогтоох.
   ftir — FTIR багажийн зарчим: Майкельсоны интерферометр (хөдөлгөөнт толь, HeNe лазерын лавлах), жинхэнэ FFT (32768 цэг), нарийвчлал = 1/L,
          аподизаци (тэгш өнцөгт / гурвалжин / Хапп–Гензел), фон ба нэвтрүүлэлтийн харьцаа, SNR ∝ √N, ATR (алмаз, Ge — нэвтрэлтийн гүн dp), CO₂/H₂O.
   nmr  — ¹H ЦСР: соронз 60–600 МГц, импульсийн өнцөг, Блохын вектор, FID → FFT, химийн шилжилт (TMS), интеграл, n+1 салаалал, J, 2-р эрэмбийн
          «дээвэр»; 6 лавлах нэгдэл ба томьёо нь өгөгдсөн 2 үл мэдэгдэх (ижил томьёотой изомеруудаас бүтэц сонгох).
   id   — үл мэдэгдэх эмийн бодисыг UV, ИУ (ATR), масс (EI + HRMS), ¹H ЦСР-ийн өгөгдлийг нэгтгэж 12 нэр дэвшигчээс (изомер хосууд) таних.
   Спектрүүд — «сургалтын спектр»: оргилын байрлал стандарт лавлах мужид, хэлбэр нь Гаусс/Лоренцын загвар. Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд.
   Кадр бүрд геометр, материал, канвас үүсгэхгүй; санамсаргүй тоо — зөвхөн seed-тэй mulberry32 (snap/load-д хадгална); канвас ≤ 10 Гц. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const num = (v, a, b, d) => clamp(fin(+v, d), a, b);
const int = (v, a, b, d) => Math.round(num(v, a, b, d));
const oneOf = (v, list, d) => list.includes(v) ? v : d;
const nf = (v, d = 1) => Number.isFinite(v) ? (v < 0 ? "−" : "") + Math.abs(v).toFixed(d) : "—";
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const smooth = (x) => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
const LOW = () => (typeof innerWidth === "number" && innerWidth < 760) || (navigator.deviceMemory || 8) < 4;
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  return f;
}
let SEEDC = 0;
const newSeed = () => (Math.imul((Date.now() | 0) ^ Math.imul(++SEEDC, 0x9e3779b9), 2654435761 | 0) >>> 0) || 1;
const hashS = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const SUBD = "₀₁₂₃₄₅₆₇₈₉", sub = (n) => String(n).split("").map((c) => SUBD[+c] ?? c).join("");
const bits = (m) => { let n = 0; for (m >>>= 0; m; m &= m - 1) n++; return n; };
const shuffle = (a, r) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const gau = (x, c, w) => Math.exp(-2.7725887 * ((x - c) / w) ** 2); // w — хагас өндрийн өргөн (FWHM)
const lor = (x, c, w) => 1 / (1 + 4 * ((x - c) / w) ** 2);
const BIN = [[1]]; for (let n = 1; n <= 10; n++) BIN.push(BIN[n - 1].map((v, i) => v + (BIN[n - 1][i - 1] || 0)).concat(1));
// Радикс-2 FFT (байрандаа): re, im — Float64Array, урт 2-ын зэрэг; inv — урвуу тэмдэг (хуваахгүй)
function fft(re, im, inv) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let len = 2; len <= n; len <<= 1) {
    const a = (inv ? 2 : -2) * Math.PI / len, wr = Math.cos(a), wi = Math.sin(a), h = len >> 1;
    for (let i = 0; i < n; i += len) { let cr = 1, ci = 0;
      for (let j = 0; j < h; j++) { const p = i + j, q = p + h, tr = re[q] * cr - im[q] * ci, ti = re[q] * ci + im[q] * cr;
        re[q] = re[p] - tr; im[q] = im[p] - ti; re[p] += tr; im[p] += ti; const nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr; } }
  }
}
// y = a + b·x + c·x² хамгийн бага квадратаар → үлдэгдлийн RMS
function rmsQuad(xs, ys) {
  const n = xs.length; if (n < 5) return NaN; let s = [0, 0, 0, 0, 0], t = [0, 0, 0];
  for (let i = 0; i < n; i++) { const x = xs[i], y = ys[i]; let p = 1; for (let k = 0; k < 5; k++) { s[k] += p; if (k < 3) t[k] += p * y; p *= x; } }
  const A = [[s[0], s[1], s[2], t[0]], [s[1], s[2], s[3], t[1]], [s[2], s[3], s[4], t[2]]];
  for (let c = 0; c < 3; c++) { let m = c; for (let r = c + 1; r < 3; r++) if (Math.abs(A[r][c]) > Math.abs(A[m][c])) m = r; [A[c], A[m]] = [A[m], A[c]];
    if (Math.abs(A[c][c]) < 1e-30) return NaN; for (let r = 0; r < 3; r++) if (r !== c) { const f = A[r][c] / A[c][c]; for (let k = c; k < 4; k++) A[r][k] -= f * A[c][k]; } }
  const a = A[0][3] / A[0][0], b = A[1][3] / A[1][1], cc = A[2][3] / A[2][2]; let e = 0;
  for (let i = 0; i < n; i++) { const x = xs[i], d = ys[i] - (a + b * x + cc * x * x); e += d * d; } return Math.sqrt(e / n);
}
const linR2 = (pts) => { const n = pts.length; if (n < 3) return NaN; let sx = 0, sy = 0, sxx = 0, sxy = 0, syy = 0;
  for (const [x, y] of pts) { sx += x; sy += y; sxx += x * x; sxy += x * y; syy += y * y; }
  const d = n * sxx - sx * sx, e = n * syy - sy * sy; return d > 0 && e > 0 ? (n * sxy - sx * sy) ** 2 / (d * e) : NaN; };

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${Math.max(6, px).toFixed(1)}px Manrope, system-ui, sans-serif`;
function txt(c, s, x, y, o = {}) { c.font = o.f || F(16); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
const TH = { d: { bg: "#0b1220", grid: "#1b2638", tick: "#94a3b8", lab: "#cbd5e1", frame: "#475569", txt: "#e2e8f0", mute: "#64748b", cur: "#fbbf24" },
  l: { bg: "#ffffff", grid: "#eef2f7", tick: "#64748b", lab: "#475569", frame: "#94a3b8", txt: "#0f172a", mute: "#94a3b8", cur: "#d97706" } };
function nstep(r, n) { const s0 = r / Math.max(1, n), m = 10 ** Math.floor(Math.log10(s0)), q = s0 / m; return (q < 1.5 ? 1 : q < 3 ? 2 : q < 7 ? 5 : 10) * m; }
const tickF = (v, st) => { const d = Math.max(0, -Math.floor(Math.log10(st) + 1e-9)); return (Math.abs(v) < st * 1e-6 ? 0 : v).toFixed(d).replace("-", "−"); };
// axes(ctx, x0, y0, w, h, {xr, yr (буурах муж болно), xl, yl, title, sub, s (үсгийн масштаб), dark, bands:[[a, b, өнгө, нэр]], noYt})
function axes(c, x0, y0, w, h, o) {
  const s = o.s || 1, th = o.dark ? TH.d : TH.l, ml = (o.noYt ? 14 : 58) * s, mr = 12 * s, mt = (o.title ? 34 : 10) * s, mb = (o.xl ? 44 : 26) * s;
  const px = x0 + ml, py = y0 + mt, pw = Math.max(10, w - ml - mr), ph = Math.max(10, h - mt - mb), [xa, xb] = o.xr, [ya, yb] = o.yr;
  const PX = (v) => px + (v - xa) / (xb - xa) * pw, PY = (v) => py + ph - (clamp(v, Math.min(ya, yb), Math.max(ya, yb)) - ya) / (yb - ya) * ph;
  c.save(); c.fillStyle = th.bg; c.fillRect(x0, y0, w, h);
  if (o.title) txt(c, o.title, x0 + 12 * s, y0 + 17 * s, { f: F(18 * s, 800), c: th.txt });
  if (o.sub) txt(c, o.sub, x0 + w - 12 * s, y0 + 17 * s, { f: F(13 * s, 700), c: th.tick, a: "right" });
  c.save(); c.beginPath(); c.rect(px, py, pw, ph); c.clip();
  (o.bands || []).forEach((b, i) => { const a1 = PX(b[0]), a2 = PX(b[1]); c.fillStyle = b[2]; c.fillRect(Math.min(a1, a2), py, Math.abs(a2 - a1), ph);
    if (b[3]) txt(c, b[3], (a1 + a2) / 2, py + (9 + (i % 2) * 13) * s, { f: F(11 * s, 800), c: th.tick, a: "center" }); });
  c.restore();
  c.lineWidth = 1; c.strokeStyle = th.grid; c.font = F(13 * s, 600); c.fillStyle = th.tick;
  const lo = Math.min(xa, xb), hi = Math.max(xa, xb), sx = nstep(hi - lo, o.nx || Math.max(3, Math.round(pw / (86 * s))));
  c.textAlign = "center"; c.textBaseline = "top";
  for (let v = Math.ceil(lo / sx - 1e-9) * sx; v <= hi + sx * 1e-6; v += sx) { const X = PX(v); c.beginPath(); c.moveTo(X, py); c.lineTo(X, py + ph); c.stroke(); c.fillText(tickF(v, sx), X, py + ph + 5 * s); }
  const ylo = Math.min(ya, yb), yhi = Math.max(ya, yb), sy = nstep(yhi - ylo, o.ny || Math.max(2, Math.round(ph / (44 * s))));
  c.textAlign = "right"; c.textBaseline = "middle";
  for (let v = Math.ceil(ylo / sy - 1e-9) * sy; v <= yhi + sy * 1e-6; v += sy) { const Y = PY(v); c.beginPath(); c.moveTo(px, Y); c.lineTo(px + pw, Y); c.stroke(); if (!o.noYt) c.fillText(tickF(v, sy), px - 6 * s, Y); }
  c.strokeStyle = th.frame; c.strokeRect(px, py, pw, ph);
  if (o.xl) txt(c, o.xl, px + pw / 2, y0 + h - 11 * s, { f: F(13 * s, 700), c: th.lab, a: "center" });
  if (o.yl && !o.noYt) { c.save(); c.translate(x0 + 12 * s, py + ph / 2); c.rotate(-Math.PI / 2); txt(c, o.yl, 0, 0, { f: F(13 * s, 700), c: th.lab, a: "center" }); c.restore(); }
  c.restore();
  return { PX, PY, px, py, pw, ph, s, th };
}
// Нягт өгөгдөл: пиксель баганад min/max (нарийн оргил алдагдахгүй); x_i = x0 + i·dx
function trace(c, A, x0, dx, ys, i0, i1, col, lw = 2, sc = 1, off = 0) {
  c.save(); c.beginPath(); c.rect(A.px, A.py, A.pw, A.ph); c.clip(); c.strokeStyle = col; c.lineWidth = lw * A.s; c.lineJoin = "round"; c.beginPath();
  let cx = null, fy = 0, ly = 0, mn = 0, mx = 0, st = false;
  const flush = () => { if (cx === null) return; if (!st) { c.moveTo(cx, fy); st = true; } else c.lineTo(cx, fy); if (mx - mn > 1) { c.lineTo(cx, mn); c.lineTo(cx, mx); } c.lineTo(cx, ly); };
  for (let i = Math.max(0, i0); i < Math.min(ys.length, i1); i++) { const v = ys[i] * sc + off; if (!Number.isFinite(v)) continue; const X = Math.round(A.PX(x0 + i * dx)), Y = A.PY(v);
    if (X !== cx) { flush(); cx = X; fy = ly = mn = mx = Y; } else { ly = Y; if (Y < mn) mn = Y; if (Y > mx) mx = Y; } }
  flush(); c.stroke(); c.restore();
}
// Шошго давхцахгүй: x-ээр эрэмбэлж, давхцвал дараагийн мөрөнд
function tags(c, A, list, down) {
  const rows = [[], [], []], s = A.s; c.save(); c.font = F(11.5 * s, 800); c.textAlign = "center"; c.textBaseline = "middle";
  list.slice().sort((a, b) => A.PX(a.x) - A.PX(b.x)).forEach((t) => {
    const X = A.PX(t.x), Y = A.PY(t.y), w = c.measureText(t.t).width + 6 * s; if (X < A.px - 2 || X > A.px + A.pw + 2) return;
    let r = 0; while (r < 2 && rows[r].some(([a, b]) => X - w / 2 < b && X + w / 2 > a)) r++; rows[r].push([X - w / 2, X + w / 2]);
    const ty = clamp(Y + (down ? 1 : -1) * (12 + r * 14) * s, A.py + 7 * s, A.py + A.ph - 7 * s);
    c.fillStyle = t.c || "#e11d48"; c.beginPath(); c.arc(X, Y, 3 * s, 0, TAU); c.fill();
    c.fillStyle = A.th.bg; c.globalAlpha = 0.78; c.fillRect(X - w / 2, ty - 7 * s, w, 14 * s); c.globalAlpha = 1; c.fillStyle = t.c || "#e11d48"; c.fillText(t.t, X, ty);
  });
  c.restore();
}
function vline(c, A, x, col, dash = [6, 5], lw = 1.5) { const X = A.PX(x); if (X < A.px || X > A.px + A.pw) return;
  c.save(); c.strokeStyle = col; c.lineWidth = lw * A.s; c.setLineDash(dash.map((d) => d * A.s)); c.beginPath(); c.moveTo(X, A.py); c.lineTo(X, A.py + A.ph); c.stroke(); c.restore(); }
function hint(c, A, s1, s2) { txt(c, s1, A.px + A.pw / 2, A.py + A.ph / 2 - (s2 ? 10 : 0) * A.s, { f: F(15 * A.s, 700), c: A.th.mute, a: "center" });
  if (s2) txt(c, s2, A.px + A.pw / 2, A.py + A.ph / 2 + 12 * A.s, { f: F(12.5 * A.s, 600), c: A.th.mute, a: "center" }); }
// Хажуугийн самбарын канвас (X.ui) — урвуу тэнхлэгтэй спектрийг тод харуулна. renderSide() factory-ийн дараа самбарыг дахин зурдаг тул
// анхны зурах үед (reset/tick-ээс) үүсгэнэ; тасарсан бол (≤ 4 удаа) дахин холбоно.
function uiPanel(X, h, aria) {
  let cv = null, inf = null, last = null, tries = 0;
  const build = () => { if (tries++ > 4) return; last = null;
    const box = X.ui(`<canvas data-spx role="img" aria-label="${esc(aria)}" style="display:block;width:100%;height:${h}px;border:1px solid #e2e8f0;border-radius:12px;background:#fff"></canvas>` +
      `<div data-spxi aria-live="polite" style="margin-top:6px;font:600 12.5px/1.5 Manrope,system-ui,sans-serif;color:#334155"></div>`);
    cv = box.querySelector ? box.querySelector("canvas[data-spx]") : null; inf = box.querySelector ? box.querySelector("[data-spxi]") : null; };
  return {
    draw(fn) { if (!cv || !cv.isConnected) build(); if (!cv || !cv.isConnected) return; const w = Math.max(220, cv.clientWidth || 340), dpr = Math.min(2, devicePixelRatio || 1);
      const W = Math.round(w * dpr), H = Math.round(h * dpr); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      const c = cv.getContext("2d"); c.setTransform(dpr, 0, 0, dpr, 0, 0); fn(c, w, h); },
    info(html) { if (inf && inf.isConnected && html !== last) { inf.innerHTML = html; last = html; } },
  };
}
const verdict = (title, items, extra) => { const sc = Math.round(items.reduce((a, it) => a + it[1], 0));
  return { sc, html: `<b>${title} — ${sc}/100</b><br>` + items.map(([ok, p, m, t]) => `${ok ? "✓" : "✗"} ${t} <i>(${Math.round(p)}/${m})</i>`).join("<br>") + (extra ? "<br>" + extra : "") }; };

/* ---------- 3D туслах ---------- */
const _m4 = T ? new T.Matrix4() : null, _v = T ? new T.Vector3() : null, _q = T ? new T.Quaternion() : null, _s = T ? new T.Vector3() : null, UPV = T ? new T.Vector3(0, 1, 0) : null;
const _a = T ? new T.Vector3() : null, _b = T ? new T.Vector3() : null;
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.5, metalness: o.m ?? 0 });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; return m;
};
const glow = (X, hex, op = 0.8) => new T.MeshBasicMaterial({ color: X.col(hex), transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false });
function hide(im, i) { _m4.makeScale(0, 0, 0); im.setMatrixAt(i, _m4); }
function put(im, i, x, y, z, s) { _m4.makeScale(s, s, s); _m4.setPosition(x, y, z); im.setMatrixAt(i, _m4); }
function link(im, i, ax, ay, az, bx, by, bz, r) {
  _a.set(bx - ax, by - ay, bz - az); const len = _a.length() || 1e-6; _a.multiplyScalar(1 / len); _q.setFromUnitVectors(UPV, _a);
  _m4.compose(_v.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2), _q, _s.set(r, len, r)); im.setMatrixAt(i, _m4);
}
const U = (im) => { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; };
// Туяа: нимгэн хайрцаг (урт нь X тэнхлэгээр) — a, b цэгийн хооронд байрлуулна
function beam(X, hex, op, r = 0.035) { const m = new T.Mesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ color: X.col(hex), transparent: true, opacity: op, depthWrite: false, toneMapped: false }));
  m.renderOrder = 5; m.userData.r = r; X.g.add(m); return m; }
function beamAt(m, a, b) { _a.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const len = Math.max(1e-4, _a.length()); _a.multiplyScalar(1 / len);
  _q.setFromUnitVectors(_b.set(1, 0, 0), _a); m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); m.quaternion.copy(_q); m.scale.set(len, m.userData.r, m.userData.r); }

/* ======================= молекул: жижиг SMILES задлагч, томьёо, 3D байршил ======================= */
const VAL = { C: 4, N: 3, O: 2, S: 2, F: 1, Cl: 1, Br: 1 };
const AW = { C: 12.011, H: 1.008, N: 14.007, O: 15.999, S: 32.06, F: 18.998, Cl: 35.45, Br: 79.904 };
const XW = { C: 12, H: 1.00782503, N: 14.00307401, O: 15.99491462, S: 31.97207117, F: 18.99840316, Cl: 34.96885268, Br: 78.9183371 };
const RCOV = { H: 0.31, C: 0.76, N: 0.71, O: 0.66, S: 1.05, F: 0.57, Cl: 1.02, Br: 1.2 };
const CPK = { H: "#f1f5f9", C: "#3f3f46", N: "#2563eb", O: "#dc2626", S: "#eab308", F: "#22c55e", Cl: "#16a34a", Br: "#9a3412" };
const RDS = { H: 0.24, C: 0.36, N: 0.35, O: 0.34, S: 0.45, F: 0.3, Cl: 0.42, Br: 0.46 };
const MOLC = new Map();
function mol(smi) {
  if (MOLC.has(smi)) return MOLC.get(smi);
  const at = [], bd = [], st = [], ring = {}; let prev = -1, ord = 1;
  for (let i = 0; i < smi.length; i++) {
    const ch = smi[i];
    if (ch === "(") { st.push(prev); continue; } if (ch === ")") { prev = st.pop(); continue; }
    if (ch === "=") { ord = 2; continue; } if (ch === "#") { ord = 3; continue; } if (ch === "-") { ord = 1; continue; }
    if (ch >= "0" && ch <= "9") { const r = ring[ch]; if (r) { bd.push([r.a, prev, Math.max(r.o, ord)]); delete ring[ch]; } else ring[ch] = { a: prev, o: ord }; ord = 1; continue; }
    let el = ch; const nx = smi[i + 1]; if ((ch === "C" && nx === "l") || (ch === "B" && nx === "r")) { el += nx; i++; }
    at.push({ el, h: 0, p: -1 }); const k = at.length - 1; if (prev >= 0) bd.push([prev, k, ord]); prev = k; ord = 1;
  }
  const nh = at.length, vs = new Array(nh).fill(0); for (const [a, b, o] of bd) { vs[a] += o; vs[b] += o; }
  for (let i = 0; i < nh; i++) { const h = Math.max(0, (VAL[at[i].el] || 0) - vs[i]); at[i].h = h; for (let j = 0; j < h; j++) { at.push({ el: "H", h: 0, p: i }); bd.push([i, at.length - 1, 1]); } }
  const cnt = {}; for (const a of at) cnt[a.el] = (cnt[a.el] || 0) + 1;
  const order = ["C", "H"].concat(Object.keys(cnt).filter((e) => e !== "C" && e !== "H").sort());
  const f = order.filter((e) => cnt[e]).map((e) => e + (cnt[e] > 1 ? sub(cnt[e]) : "")).join("");
  let mw = 0, mono = 0; for (const e in cnt) { mw += AW[e] * cnt[e]; mono += XW[e] * cnt[e]; }
  const hal = (cnt.F || 0) + (cnt.Cl || 0) + (cnt.Br || 0), dbe = (cnt.C || 0) - ((cnt.H || 0) + hal) / 2 + (cnt.N || 0) / 2 + 1;
  const M = { smi, at, bd, nh, cnt, f, mw, mono, dbe, P: null }; MOLC.set(smi, M); return M;
}
// 3D байршил: (1) хүнд атомын 2D пүрш-түлхэлт, (2) холбооны урт + валентын өнцгийн хязгаарлалтын тайвшруулалт (Å)
function molP(M) {
  if (M.P) return M.P;
  const at = M.at, n = at.length, nh = M.nh, P = new Float32Array(n * 3), r = rng(hashS(M.smi)), nb = at.map(() => []);
  for (const [a, b, o] of M.bd) { nb[a].push([b, o]); nb[b].push([a, o]); }
  const blen = (a, b, o) => (RCOV[at[a].el] + RCOV[at[b].el]) * (o === 3 ? 0.78 : o === 2 ? 0.87 : 1);
  const conj = (j) => nb[j].some(([k]) => nb[k].some(([, o]) => o === 2));
  const ang = (j) => { let d = 0, t = 0; for (const [, o] of nb[j]) { if (o === 2) d++; if (o === 3) t++; } return t || d >= 2 ? 180 : d ? 120 : at[j].el === "N" && conj(j) ? 120 : 109.5; };
  for (let i = 0; i < nh; i++) { const a = r() * TAU, rr = 1.3 * Math.sqrt(nh) * Math.sqrt(r()); P[i * 3] = Math.cos(a) * rr; P[i * 3 + 1] = Math.sin(a) * rr; P[i * 3 + 2] = (r() - 0.5) * 0.2; }
  const hb = M.bd.filter(([a, b]) => a < nh && b < nh);
  for (let it = 0; it < 320; it++) {
    const stp = 0.5 * (1 - it / 320) + 0.02;
    for (let i = 0; i < nh; i++) for (let j = i + 1; j < nh; j++) { const dx = P[i * 3] - P[j * 3], dy = P[i * 3 + 1] - P[j * 3 + 1], d2 = dx * dx + dy * dy + 0.01; if (d2 > 30) continue;
      const f = stp * 0.6 / d2; P[i * 3] += dx * f; P[i * 3 + 1] += dy * f; P[j * 3] -= dx * f; P[j * 3 + 1] -= dy * f; }
    for (const [a, b, o] of hb) { const dx = P[b * 3] - P[a * 3], dy = P[b * 3 + 1] - P[a * 3 + 1], d = Math.hypot(dx, dy) || 1e-3, f = (d - blen(a, b, o)) / d * 0.3;
      P[a * 3] += dx * f; P[a * 3 + 1] += dy * f; P[b * 3] -= dx * f; P[b * 3 + 1] -= dy * f; }
  }
  for (let i = nh; i < n; i++) { const p = at[i].p, a = r() * TAU, z = r() * 2 - 1, s = Math.sqrt(1 - z * z);
    P[i * 3] = P[p * 3] + Math.cos(a) * s; P[i * 3 + 1] = P[p * 3 + 1] + Math.sin(a) * s; P[i * 3 + 2] = P[p * 3 + 2] + z; }
  const C = [], key = new Set(), K = (i, j) => i < j ? i * 4096 + j : j * 4096 + i;
  for (const [a, b, o] of M.bd) { C.push(a, b, blen(a, b, o), 1); key.add(K(a, b)); }
  for (let j = 0; j < n; j++) { const Lq = nb[j]; if (Lq.length < 2) continue; const th = ang(j) * D2R;
    for (let p = 0; p < Lq.length; p++) for (let q = p + 1; q < Lq.length; q++) { const i = Lq[p][0], k = Lq[q][0], d1 = blen(i, j, Lq[p][1]), d2 = blen(j, k, Lq[q][1]);
      C.push(i, k, Math.sqrt(d1 * d1 + d2 * d2 - 2 * d1 * d2 * Math.cos(th)), 0.6); key.add(K(i, k)); } }
  for (let it = 0; it < 520; it++) {
    for (let c = 0; c < C.length; c += 4) { const a = C[c] * 3, b = C[c + 1] * 3, dx = P[b] - P[a], dy = P[b + 1] - P[a + 1], dz = P[b + 2] - P[a + 2], d = Math.hypot(dx, dy, dz) || 1e-3;
      const f = (d - C[c + 2]) / d * 0.5 * C[c + 3]; P[a] += dx * f; P[a + 1] += dy * f; P[a + 2] += dz * f; P[b] -= dx * f; P[b + 1] -= dy * f; P[b + 2] -= dz * f; }
    if (it % 2) continue;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { if (key.has(K(i, j))) continue; const hi = at[i].el === "H", hj = at[j].el === "H", rm = hi && hj ? 2.0 : hi || hj ? 2.4 : 2.6;
      const a = i * 3, b = j * 3, dx = P[b] - P[a], dy = P[b + 1] - P[a + 1], dz = P[b + 2] - P[a + 2], d = Math.hypot(dx, dy, dz) || 1e-3; if (d >= rm) continue;
      const f = (d - rm) / d * 0.12; P[a] += dx * f; P[a + 1] += dy * f; P[a + 2] += dz * f; P[b] -= dx * f; P[b + 1] -= dy * f; P[b + 2] -= dz * f; }
  }
  let cx = 0, cy = 0, cz = 0; for (let i = 0; i < n; i++) { cx += P[i * 3]; cy += P[i * 3 + 1]; cz += P[i * 3 + 2]; }
  for (let i = 0; i < n; i++) { P[i * 3] -= cx / n; P[i * 3 + 1] -= cy / n; P[i * 3 + 2] -= cz / n; }
  M.P = P; return P;
}
// Бөмбөлөг-савхан загвар (InstancedMesh): show(smiles), color(fn), vib([[хүнд, хөдлөх, 0 сунах | 1 хэлбийх]]), tick(dt)
function molView(X, o = {}) {
  const cap = o.cap || 48, g = new T.Group(); X.g.add(g);
  const am = new T.InstancedMesh(new T.SphereGeometry(1, LOW() ? 12 : 18, LOW() ? 8 : 12), own(X, "#ffffff", { r: 0.32, m: 0.05 }), cap);
  const bm = new T.InstancedMesh(new T.CylinderGeometry(1, 1, 1, 10), own(X, "#cbd5e1", { r: 0.4 }), cap * 2);
  for (const m of [am, bm]) { m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; g.add(m); }
  const white = X.col("#ffffff"); for (let i = 0; i < cap; i++) { hide(am, i); am.setColorAt(i, white); } for (let i = 0; i < cap * 2; i++) { hide(bm, i); bm.setColorAt(i, X.col("#cbd5e1")); }
  U(am); U(bm);
  const W = new Float32Array(cap * 3); let M = null, B = [], n = 0, vib = [], vt = 0, sc = o.s || 0.4, spin = o.spin ?? 0.35;
  function draw() {
    for (let i = 0; i < n; i++) put(am, i, W[i * 3], W[i * 3 + 1], W[i * 3 + 2], RDS[M.at[i].el] * sc);
    let k = 0;
    for (const b of B) {
      const a = b[0] * 3, c = b[1] * 3, ord = b[2], ax = W[a], ay = W[a + 1], az = W[a + 2], bx = W[c], by = W[c + 1], bz = W[c + 2];
      if (ord === 1) { if (k < cap * 2) link(bm, k++, ax, ay, az, bx, by, bz, 0.075 * sc); continue; }
      _a.set(bx - ax, by - ay, bz - az).normalize();
      if (b[3] >= 0) { const r3 = b[3] * 3; _b.set(W[r3] - ax, W[r3 + 1] - ay, W[r3 + 2] - az); _b.addScaledVector(_a, -_b.dot(_a)); } else _b.set(0, 0, 1).cross(_a);
      if (_b.lengthSq() < 1e-6) _b.set(1, 0, 0).cross(_a); _b.normalize();
      const offs = ord === 2 ? [-0.1, 0.1] : [-0.13, 0, 0.13];
      for (const f of offs) { if (k >= cap * 2) break; const ox = _b.x * f * sc, oy = _b.y * f * sc, oz = _b.z * f * sc; link(bm, k++, ax + ox, ay + oy, az + oz, bx + ox, by + oy, bz + oz, 0.05 * sc); }
    }
    for (; k < cap * 2; k++) hide(bm, k);
    for (let i = n; i < cap; i++) hide(am, i); U(am); U(bm);
  }
  const V = {
    g, get M() { return M; },
    show(smi) {
      M = smi ? mol(smi) : null; n = M ? Math.min(cap, M.at.length) : 0; vib = [];
      if (!M) { for (let i = 0; i < cap; i++) hide(am, i); for (let i = 0; i < cap * 2; i++) hide(bm, i); U(am); U(bm); return; }
      const P = molP(M); for (let i = 0; i < n * 3; i++) W[i] = P[i] * sc;
      const nb = M.at.map(() => []); for (const [a, b] of M.bd) { nb[a].push(b); nb[b].push(a); }
      B = M.bd.filter(([a, b]) => a < n && b < n).map(([a, b, ord]) => [a, b, ord, nb[a].find((x) => x !== b) ?? nb[b].find((x) => x !== a) ?? -1]);
      V.color(null); draw();
    },
    color(fn) { if (!M) return; for (let i = 0; i < n; i++) am.setColorAt(i, X.col((fn && fn(i, M.at[i])) || CPK[M.at[i].el] || "#a1a1aa")); U(am); },
    vib(list) { vib = (list || []).filter((v) => v[0] < n && v[1] < n).slice(0, 14); vt = 0; if (!vib.length && M) { const P = molP(M); for (let i = 0; i < n * 3; i++) W[i] = P[i] * sc; draw(); } },
    tick(dt) {
      g.rotation.y += dt * spin; if (!vib.length || !M) return; vt += dt; const P = molP(M); for (let i = 0; i < n * 3; i++) W[i] = P[i] * sc;
      const w = Math.sin(vt * 9);
      for (const [a, b, kind] of vib) { const A3 = a * 3, B3 = b * 3; _a.set(P[B3] - P[A3], P[B3 + 1] - P[A3 + 1], P[B3 + 2] - P[A3 + 2]).normalize(); const light = M.at[b].el === "H";
        if (kind === 1) { _b.set(0, 1, 0).cross(_a); if (_b.lengthSq() < 1e-4) _b.set(1, 0, 0).cross(_a); _b.normalize();
          const d = 0.28 * w * sc; W[B3] += _b.x * d; W[B3 + 1] += _b.y * d; W[B3 + 2] += _b.z * d; continue; }
        const d = (light ? 0.22 : 0.1) * w * sc; W[B3] += _a.x * d; W[B3 + 1] += _a.y * d; W[B3 + 2] += _a.z * d; if (!light) { W[A3] -= _a.x * d; W[A3 + 1] -= _a.y * d; W[A3 + 2] -= _a.z * d; } }
      draw();
    },
  };
  return V;
}

/* ======================= ИУ спектрийн загвар (ir, id) ======================= */
const IRN = 1801, irNu = (i) => 4000 - 2 * i, irIdx = (nu) => clamp(Math.round((4000 - nu) / 2), 0, IRN - 1);
const irAbs = (bands, nu) => { let A = 0; for (const b of bands) { const c = b[0], w = b[1]; if (Math.abs(nu - c) > w * 5 + 40) continue;
  A += b[2] * (w >= 100 ? gau(nu, c, w) : 0.55 * lor(nu, c, w) + 0.45 * gau(nu, c, w)); } return A; };
function irSpec(bands, seed) {
  const r = rng(seed), y = new Float32Array(IRN);
  for (let i = 0; i < IRN; i++) { const nu = irNu(i), base = 98 - 3 * (nu - 400) / 3600; y[i] = clamp(base * 10 ** -irAbs(bands, nu) + r.g() * 0.22, 0, 100); }
  return y;
}
// Хамгийн ойрын оргил (T-ийн хамгийн бага цэг ±40 см⁻¹ дотор, гүн ≥ 4 %)
function irPeak(y, bands, nu) {
  const i0 = irIdx(nu); let im = i0; for (let i = Math.max(0, i0 - 20); i <= Math.min(IRN - 1, i0 + 20); i++) if (y[i] < y[im]) im = i;
  let base = 0; for (let i = Math.max(0, im - 70); i <= Math.min(IRN - 1, im + 70); i++) base = Math.max(base, y[i]);
  if (base - y[im] < 4) return null;
  const pn = irNu(im); let bi = -1, bv = 0.03; bands.forEach((b, k) => { const v = b[2] * (b[1] >= 100 ? gau(pn, b[0], b[1]) : lor(pn, b[0], b[1])); if (v > bv) { bv = v; bi = k; } });
  return bi < 0 ? null : { nu: pn, T: y[im], b: bi, band: bands[bi] };
}
const BK = [ // [түлхүүр, нэр, k (мдин/Å — сургалтын, байрлалд тааруулсан), атом1, атом2, ердийн муж]
  ["oh", "O–H (спирт, фенол)", 7.2, "O", "H", "3200–3550 см⁻¹, өргөн"], ["ohc", "O–H (карбон хүчил)", 7.2, "O", "H", "2500–3300 см⁻¹, маш өргөн"],
  ["nh", "N–H (амин, амид)", 6.4, "N", "H", "3300–3500 см⁻¹"], ["ch1", "≡C–H (алкин)", 5.9, "C", "H", "≈3300 см⁻¹, нарийн"],
  ["ch2", "=C–H (алкен, арен)", 5.2, "C", "H", "3000–3100 см⁻¹"], ["ch3", "C–H (sp³, алкил)", 4.7, "C", "H", "2850–2970 см⁻¹"],
  ["cho", "C–H (альдегид)", 4.4, "C", "H", "2700–2850 см⁻¹ (хос)"], ["cn", "C≡N (нитрил)", 19.3, "C", "N", "2210–2260 см⁻¹"],
  ["cc3", "C≡C (алкин)", 16.3, "C", "C", "2100–2260 см⁻¹, сул"], ["co", "C=O (карбонил)", 11.9, "C", "O", "1670–1780 см⁻¹, хүчтэй"],
  ["cc2", "C=C (алкен, арен)", 9.6, "C", "C", "1600–1680; арен 1600, 1500 см⁻¹"], ["chb", "C–H хэлбийлт", 0, "C", "H", "1350–1470 см⁻¹"],
  ["c_o", "C–O (спирт, эфир, хүчил)", 4.9, "C", "O", "1000–1300 см⁻¹"], ["oop", "=C–H гадуур хэлбийлт", 0, "C", "H", "650–1000 см⁻¹"],
  ["fp", "Хурууны хээ (бусад)", 0, "", "", "400–1500 см⁻¹"],
];
const BKI = Object.fromEntries(BK.map((b, i) => [b[0], i]));
const SHORT = { oh: "O–H", ohc: "O–H", nh: "N–H", ch1: "≡C–H", ch2: "=C–H", ch3: "C–H", cho: "CHO", cn: "C≡N", cc3: "C≡C", co: "C=O", cc2: "C=C", chb: "δC–H", c_o: "C–O", oop: "γC–H", fp: "х.х." };
// Гуковын хууль; d = 1 бол H-ийг дейтери (²H, 2.014) болгоно — изотопын шилжилт
const hooke = (key, d) => { const b = BK[BKI[key]]; if (!b || !b[2] || (d && b[4] !== "H")) return NaN; const m1 = AW[b[3]], m2 = d ? 2.014 : AW[b[4]];
  return 1303 * Math.sqrt(b[2] / (m1 * m2 / (m1 + m2))); };
// Тухайн холбооны төрлийн холбоонууд (3D хэлбэлзлийн анимацид)
function bondsFor(M, key) {
  if (!M) return []; const at = M.at, out = [], nb = at.map(() => []); for (const [a, b, o] of M.bd) { nb[a].push([b, o]); nb[b].push([a, o]); }
  const has = (i, o, el) => nb[i].some(([k, q]) => q === o && (!el || at[k].el === el));
  for (const [a0, b0, o] of M.bd) {
    const [x, y] = at[a0].el === "H" ? [b0, a0] : [a0, b0], ex = at[x].el, ey = at[y].el, H = ey === "H", sp3 = !nb[x].some(([, q]) => q > 1);
    let k = -1;
    if ((key === "oh" || key === "ohc") && ex === "O" && H) k = 0;
    else if (key === "nh" && ex === "N" && H) k = 0;
    else if (key === "ch1" && ex === "C" && H && has(x, 3)) k = 0;
    else if ((key === "ch2" || key === "oop") && ex === "C" && H && has(x, 2, "C")) k = key === "oop" ? 1 : 0;
    else if ((key === "ch3" || key === "chb") && ex === "C" && H && sp3) k = key === "chb" ? 1 : 0;
    else if (key === "cho" && ex === "C" && H && has(x, 2, "O")) k = 0;
    else if (key === "cn" && o === 3 && ((ex === "C" && ey === "N") || (ex === "N" && ey === "C"))) k = 0;
    else if (key === "cc3" && o === 3 && ex === "C" && ey === "C") k = 0;
    else if (key === "co" && o === 2 && ((ex === "C" && ey === "O") || (ex === "O" && ey === "C"))) k = 0;
    else if (key === "cc2" && o === 2 && ex === "C" && ey === "C") k = 0;
    else if (key === "c_o" && o === 1 && !H && ((ex === "C" && ey === "O") || (ex === "O" && ey === "C"))) k = 0;
    else if (key === "fp" && o === 1 && !H) k = 0;
    if (k >= 0) out.push(ex === "O" && ey === "C" ? [y, x, k] : [x, y, k]);
  }
  return out.slice(0, 14);
}

/* ======================= ir — органик нэгдлийн ИУ спектр унших дасгал ======================= */
const CLS = [["alkan", "Алкан"], ["alken", "Алкен"], ["alkin", "Алкин"], ["aren", "Арен (ароматик)"], ["spirt", "Спирт"], ["efir", "Энгийн эфир"], ["ald", "Альдегид"],
  ["ket", "Кетон"], ["acid", "Карбон хүчил"], ["ester", "Нийлмэл эфир"], ["amin", "Амин"], ["nitril", "Нитрил"]];
const CLSN = Object.fromEntries(CLS);
const NEED = { alkan: "зөвхөн sp³ C–H (2850–2970) ба хэлбийлт (1465, 1375); 3000-аас дээш ба 1500–2300 мужид оргилгүй",
  alken: "3080 орчим =C–H, 1640 орчим C=C, 910/990 гадуур хэлбийлт", alkin: "≈3300 нарийн хүчтэй ≡C–H ба 2100–2260 сул C≡C",
  aren: "3030 орчим Ar C–H, 1600 ба 1500 C=C, 690–770 хүчтэй гадуур хэлбийлт", spirt: "3200–3550 өргөн O–H ба 1000–1100 C–O; C=O байхгүй",
  efir: "1050–1150 хүчтэй C–O; O–H ба C=O байхгүй", ald: "1700–1740 хүчтэй C=O ба 2720, 2820 хос C–H", ket: "≈1715 хүчтэй C=O; O–H, 2720 C–H, 1240 хүчтэй C–O байхгүй",
  acid: "2500–3300 маш өргөн O–H ба ≈1710 C=O", ester: "1720–1750 C=O ба 1150–1300 хүчтэй C–O; O–H байхгүй",
  amin: "3300–3500 N–H (анхдагч амин — 2 оргил), 1600 орчим N–H хэлбийлт", nitril: "2210–2260 нарийн, дунд хүчтэй C≡N" };
// [id, нэр, ангилал, SMILES, лавлах (1) | үл мэдэгдэхийн сан (0), оргилууд [[ν̃, FWHM, A, холбоо]]] — сургалтын спектр (лавлах мужийн утгаар)
const IRC = [
  ["hex", "Гексан", "alkan", "CCCCCC", 1, [[2958, 22, 0.9, "ch3"], [2925, 22, 1.0, "ch3"], [2873, 18, 0.6, "ch3"], [2858, 18, 0.65, "ch3"], [1467, 16, 0.45, "chb"], [1379, 12, 0.3, "chb"], [727, 12, 0.2, "fp"]]],
  ["hxe", "1-Гексен", "alken", "C=CCCCC", 1, [[3080, 16, 0.35, "ch2"], [2960, 22, 0.8, "ch3"], [2928, 22, 0.85, "ch3"], [2860, 18, 0.5, "ch3"], [1642, 12, 0.4, "cc2"], [1465, 16, 0.4, "chb"],
    [1378, 12, 0.2, "chb"], [993, 10, 0.45, "oop"], [910, 10, 0.7, "oop"]]],
  ["hxy", "1-Гексин", "alkin", "C#CCCCC", 1, [[3312, 16, 0.75, "ch1"], [2960, 22, 0.8, "ch3"], [2935, 22, 0.8, "ch3"], [2870, 18, 0.5, "ch3"], [2120, 12, 0.25, "cc3"], [1466, 16, 0.4, "chb"],
    [1380, 12, 0.2, "chb"], [630, 14, 0.7, "fp"]]],
  ["tol", "Толуол", "aren", "CC1=CC=CC=C1", 1, [[3087, 14, 0.25, "ch2"], [3062, 14, 0.3, "ch2"], [3028, 14, 0.4, "ch2"], [2920, 18, 0.3, "ch3"], [2870, 16, 0.15, "ch3"], [1605, 10, 0.3, "cc2"],
    [1496, 10, 0.55, "cc2"], [1460, 12, 0.35, "chb"], [1081, 10, 0.15, "fp"], [1030, 10, 0.2, "fp"], [729, 10, 0.9, "oop"], [695, 10, 0.85, "oop"]]],
  ["buoh", "1-Бутанол", "spirt", "CCCCO", 1, [[3330, 260, 0.9, "oh"], [2958, 22, 0.85, "ch3"], [2933, 22, 0.8, "ch3"], [2873, 18, 0.6, "ch3"], [1465, 16, 0.35, "chb"], [1380, 12, 0.25, "chb"],
    [1070, 18, 0.5, "c_o"], [1030, 16, 0.6, "c_o"], [955, 12, 0.2, "fp"]]],
  ["dee", "Диэтил эфир", "efir", "CCOCC", 1, [[2978, 22, 0.8, "ch3"], [2933, 20, 0.5, "ch3"], [2868, 18, 0.55, "ch3"], [1445, 14, 0.3, "chb"], [1380, 12, 0.3, "chb"], [1122, 22, 1.0, "c_o"],
    [1070, 14, 0.3, "fp"], [845, 12, 0.2, "fp"]]],
  ["bual", "Бутаналь", "ald", "CCCC=O", 1, [[2965, 22, 0.7, "ch3"], [2938, 20, 0.5, "ch3"], [2878, 18, 0.45, "ch3"], [2820, 16, 0.3, "cho"], [2720, 16, 0.3, "cho"], [1730, 18, 1.0, "co"],
    [1460, 14, 0.35, "chb"], [1390, 12, 0.25, "chb"], [1110, 14, 0.25, "fp"]]],
  ["mek", "Бутан-2-он", "ket", "CCC(=O)C", 1, [[2980, 22, 0.5, "ch3"], [2940, 20, 0.35, "ch3"], [1715, 18, 1.0, "co"], [1460, 14, 0.35, "chb"], [1365, 12, 0.45, "chb"], [1172, 16, 0.55, "fp"],
    [1088, 12, 0.2, "fp"], [760, 12, 0.15, "fp"]]],
  ["buac", "Бутаны хүчил", "acid", "CCCC(=O)O", 1, [[3000, 500, 0.55, "ohc"], [2965, 22, 0.6, "ch3"], [2878, 18, 0.4, "ch3"], [2670, 60, 0.2, "ohc"], [1712, 20, 1.0, "co"], [1415, 14, 0.4, "chb"],
    [1290, 18, 0.5, "c_o"], [1215, 16, 0.4, "c_o"], [935, 40, 0.4, "fp"]]],
  ["etac", "Этил ацетат", "ester", "CC(=O)OCC", 1, [[2984, 22, 0.4, "ch3"], [2940, 18, 0.25, "ch3"], [1742, 18, 1.0, "co"], [1447, 14, 0.3, "chb"], [1373, 12, 0.55, "chb"], [1240, 22, 1.0, "c_o"],
    [1047, 16, 0.6, "c_o"], [938, 12, 0.2, "fp"], [847, 12, 0.15, "fp"]]],
  ["buam", "1-Бутиламин", "amin", "CCCCN", 1, [[3370, 40, 0.3, "nh"], [3290, 40, 0.3, "nh"], [2958, 22, 0.85, "ch3"], [2930, 22, 0.8, "ch3"], [2873, 18, 0.6, "ch3"], [1605, 24, 0.3, "nh"],
    [1465, 14, 0.35, "chb"], [1380, 12, 0.2, "chb"], [1072, 16, 0.3, "fp"], [800, 60, 0.45, "fp"]]],
  ["bucn", "Бутаннитрил", "nitril", "CCCC#N", 1, [[2968, 22, 0.7, "ch3"], [2940, 20, 0.5, "ch3"], [2880, 18, 0.4, "ch3"], [2250, 14, 0.6, "cn"], [1465, 14, 0.4, "chb"], [1385, 12, 0.25, "chb"],
    [1095, 12, 0.15, "fp"], [750, 12, 0.15, "fp"]]],
  ["chx", "Циклогексан", "alkan", "C1CCCCC1", 0, [[2927, 24, 1.0, "ch3"], [2853, 20, 0.8, "ch3"], [1450, 16, 0.5, "chb"], [1260, 10, 0.1, "fp"], [903, 10, 0.25, "fp"], [863, 10, 0.15, "fp"]]],
  ["oct", "1-Октен", "alken", "C=CCCCCCC", 0, [[3080, 16, 0.3, "ch2"], [2958, 22, 0.85, "ch3"], [2926, 22, 0.95, "ch3"], [2856, 18, 0.65, "ch3"], [1642, 12, 0.35, "cc2"], [1465, 16, 0.4, "chb"],
    [993, 10, 0.4, "oop"], [910, 10, 0.65, "oop"], [722, 10, 0.15, "fp"]]],
  ["ocy", "1-Октин", "alkin", "C#CCCCCCC", 0, [[3310, 16, 0.7, "ch1"], [2958, 22, 0.85, "ch3"], [2930, 22, 0.95, "ch3"], [2858, 18, 0.6, "ch3"], [2119, 12, 0.2, "cc3"], [1466, 16, 0.4, "chb"],
    [630, 14, 0.6, "fp"]]],
  ["etb", "Этилбензол", "aren", "CCC1=CC=CC=C1", 0, [[3086, 14, 0.25, "ch2"], [3063, 14, 0.3, "ch2"], [3027, 14, 0.4, "ch2"], [2966, 20, 0.5, "ch3"], [2932, 18, 0.35, "ch3"], [2874, 16, 0.25, "ch3"],
    [1605, 10, 0.3, "cc2"], [1496, 10, 0.5, "cc2"], [1453, 12, 0.4, "chb"], [1030, 10, 0.15, "fp"], [746, 10, 0.85, "oop"], [697, 10, 0.85, "oop"]]],
  ["chol", "Циклогексанол", "spirt", "OC1CCCCC1", 0, [[3350, 260, 0.9, "oh"], [2932, 22, 0.95, "ch3"], [2856, 20, 0.75, "ch3"], [1450, 16, 0.45, "chb"], [1365, 12, 0.2, "chb"], [1068, 16, 0.5, "c_o"],
    [1028, 14, 0.35, "c_o"], [968, 12, 0.3, "fp"], [890, 12, 0.2, "fp"]]],
  ["dbe", "Дибутил эфир", "efir", "CCCCOCCCC", 0, [[2958, 22, 0.9, "ch3"], [2933, 22, 0.8, "ch3"], [2865, 18, 0.65, "ch3"], [1465, 14, 0.4, "chb"], [1378, 12, 0.3, "chb"], [1125, 22, 1.0, "c_o"],
    [740, 10, 0.15, "fp"]]],
  ["bzal", "Бензальдегид", "ald", "O=CC1=CC=CC=C1", 0, [[3065, 14, 0.3, "ch2"], [2820, 16, 0.35, "cho"], [2738, 16, 0.35, "cho"], [1702, 18, 1.0, "co"], [1597, 10, 0.5, "cc2"],
    [1584, 10, 0.4, "cc2"], [1455, 12, 0.4, "cc2"], [1312, 12, 0.35, "fp"], [1203, 12, 0.45, "fp"], [828, 10, 0.3, "fp"], [746, 10, 0.6, "oop"], [688, 10, 0.7, "oop"]]],
  ["pen", "Пентан-3-он", "ket", "CCC(=O)CC", 0, [[2978, 22, 0.6, "ch3"], [2940, 20, 0.4, "ch3"], [2882, 18, 0.3, "ch3"], [1716, 18, 1.0, "co"], [1460, 14, 0.4, "chb"], [1378, 12, 0.25, "chb"],
    [1110, 14, 0.35, "fp"], [948, 12, 0.2, "fp"]]],
  ["prac", "Пропаны хүчил", "acid", "CCC(=O)O", 0, [[3000, 500, 0.55, "ohc"], [2985, 22, 0.5, "ch3"], [2650, 60, 0.2, "ohc"], [1715, 20, 1.0, "co"], [1465, 14, 0.35, "chb"], [1420, 14, 0.3, "chb"],
    [1240, 18, 0.5, "c_o"], [935, 40, 0.35, "fp"]]],
  ["mbz", "Метил бензоат", "ester", "COC(=O)C1=CC=CC=C1", 0, [[3065, 14, 0.2, "ch2"], [2952, 18, 0.25, "ch3"], [1725, 18, 1.0, "co"], [1602, 10, 0.35, "cc2"], [1452, 12, 0.45, "cc2"],
    [1280, 22, 1.0, "c_o"], [1112, 14, 0.6, "c_o"], [1027, 12, 0.3, "fp"], [712, 10, 0.8, "oop"]]],
  ["anl", "Анилин", "amin", "NC1=CC=CC=C1", 0, [[3430, 40, 0.45, "nh"], [3355, 40, 0.5, "nh"], [3215, 40, 0.15, "nh"], [3035, 14, 0.25, "ch2"], [1620, 14, 0.75, "nh"], [1602, 10, 0.7, "cc2"],
    [1500, 10, 0.85, "cc2"], [1278, 14, 0.6, "fp"], [753, 10, 0.8, "oop"], [692, 10, 0.75, "oop"]]],
  ["bzn", "Бензонитрил", "nitril", "N#CC1=CC=CC=C1", 0, [[3068, 14, 0.25, "ch2"], [2229, 12, 0.75, "cn"], [1599, 10, 0.4, "cc2"], [1491, 10, 0.5, "cc2"], [1448, 12, 0.5, "cc2"],
    [1070, 10, 0.2, "fp"], [758, 10, 0.8, "oop"], [688, 10, 0.75, "oop"]]],
].map(([id, n, cls, smi, ref, bands]) => {
  const r = rng(hashS(id)), fp = []; for (let i = 0; i < 4; i++) fp.push([Math.round(760 + r() * 560), 9 + r() * 7, 0.06 + r() * 0.12, "fp"]); // «хурууны хээ»-ний жижиг оргилууд
  return { id, n, cls, smi, ref: !!ref, bands: bands.concat(fp) };
});
const IREF = IRC.filter((c) => c.ref), IPOOL = IRC.filter((c) => !c.ref);
const REGB = [[3650, 3200, "rgba(239,68,68,.11)", "O–H / N–H"], [3100, 2850, "rgba(100,116,139,.13)", "C–H"], [2270, 2100, "rgba(168,85,247,.14)", "C≡N, C≡C"],
  [1780, 1670, "rgba(245,158,11,.17)", "C=O"], [1670, 1590, "rgba(16,185,129,.14)", "C=C"], [1500, 400, "rgba(148,163,184,.10)", "хурууны хээ"]];
const REG = [["O–H", 3200, 3600, "#ef4444"], ["N–H", 3300, 3500, "#3b82f6"], ["C–H", 2850, 3100, "#64748b"], ["C≡N, C≡C", 2100, 2270, "#a855f7"],
  ["C=O", 1670, 1780, "#f59e0b"], ["C=C", 1590, 1680, "#10b981"], ["C–O", 1000, 1300, "#0ea5e9"], ["Хур. хээ", 400, 1500, "#94a3b8"]];

const M = {};
M.ir = (X) => {
  const P = X.p, SK = IREF.map((c) => c.id).concat(["u0", "u1", "u2"]), NS = SK.length, SCAN = 0.9;
  let seed = newSeed(), U3 = [0, 1, 2], rec = 0, marks = [], solved = 0, wrong = 0, scan = null, dirty = true, specs = new Array(NS).fill(null);
  const si = () => Math.max(0, SK.indexOf(P.smp)), cmpOf = (i) => i < 12 ? IREF[i] : IPOOL[U3[i - 12]];
  const known = (i) => i < 12 || ((solved >> (i - 12)) & 1);
  const lbl = (i) => i < 12 ? `${i + 1}. ${cmpOf(i).n}` : `Үл мэдэгдэх №${i - 11}` + (known(i) ? ` — ${cmpOf(i).n}` : "");
  const spec = (i) => specs[i] || (specs[i] = irSpec(cmpOf(i).bands, (seed ^ hashS(cmpOf(i).id)) >>> 0));
  const cmpI = () => IREF.findIndex((c) => c.id === P.cmp);
  function pickU() { const r = rng(seed ^ 0x51ed27), a = shuffle(IPOOL.map((_, k) => k), r); U3 = a.slice(0, 3); specs = new Array(NS).fill(null); }

  /* ---- 3D: спектрометр, дээжийн тавиур, молекулын загвар, монитор ---- */
  const sp = X.device({ w: 3.6, h: 1.25, d: 2.4, screen: { w: 1.3, h: 0.45, x: -0.95, y: 0.86 }, label: "ИУ спектрометр", labelY: 0.32 }); X.add(sp.g, -4.5, 0, -1.0);
  X.tag(sp.g, "ИУ спектрометр (нэвтрүүлэлтийн горим): үүсвэр → дээжийн нүд → монохроматор/интерферометр → детектор");
  const cmp3 = X.add(X.box(1.5, 0.5, 1.7, "#1f2937", { r: 0.5 }), -3.55, 1.25, -1.0); X.tag(cmp3, "Дээжийн тасалгаа");
  const cell = X.add(X.box(0.5, 0.36, 0.12, X.glass()), -3.55, 1.32, -0.6); X.tag(cell, "Шингэний нүд (NaCl цонх, 0.025 мм) — ИУ-д тунгалаг");
  const bm = beam(X, "#ff6b3d", 0.0, 0.03); beamAt(bm, [-4.3, 1.5, -0.6], [-2.8, 1.5, -0.6]);
  X.tag(X.add(X.box(7.9, 0.16, 0.8, "#e2e8f0", { r: 0.6 }), -2.75, 0, 2.05), "Дээжийн тавиур: 1–12 лавлах (хөх таг), ?1–?3 үл мэдэгдэх (шар таг)");
  const vgeo = new T.CylinderGeometry(0.13, 0.13, 0.56, 16), cgeo = new T.CylinderGeometry(0.145, 0.145, 0.12, 16), lgeo = new T.CylinderGeometry(0.11, 0.11, 0.3, 14);
  const cRef = own(X, "#2563eb", { r: 0.5 }), cUnk = own(X, "#f59e0b", { r: 0.5 }), liq = own(X, "#e0f2fe", { op: 0.75 });
  const vials = SK.map((k, i) => {
    const g = new T.Group(), x = -6.25 + i * 0.5; g.position.set(x, 0.16, 2.05); X.g.add(g);
    const gl = new T.Mesh(vgeo, X.glass()); gl.position.y = 0.28; gl.renderOrder = 2; g.add(gl);
    const lq = new T.Mesh(lgeo, liq); lq.position.y = 0.17; g.add(lq);
    const cp = new T.Mesh(cgeo, i < 12 ? cRef : cUnk); cp.position.y = 0.62; g.add(cp);
    const t = X.text(i < 12 ? String(i + 1) : "?" + (i - 11), { w: 0.3, size: 56, color: "#0f172a", bg: "#f8fafc" }); t.position.set(0, 0.3, 0.14); g.add(t);
    X.tag(g, `${i < 12 ? "Лавлах дээж" : "Үл мэдэгдэх дээж"}: ${lbl(i)} — дарж сонгоно`, () => { X.setParam("smp", k); selS(); });
    return g;
  });
  X.add(X.cyl(0.55, 0.6, 0.08, "#334155", { m: 0.4 }), -0.4, 0, -0.7); X.add(X.cyl(0.035, 0.035, 1.55, "#94a3b8", { m: 0.8 }), -0.4, 0.08, -0.7);
  const mv = molView(X, { s: 0.42 }); mv.g.position.set(-0.4, 2.55, -0.7); X.tag(mv.g, "Молекулын бөмбөлөг-савхан загвар: сонгосон холбооны хэлбэлзэл");
  const qm = X.text("?", { w: 1.1, size: 150, color: "#f59e0b" }); qm.position.set(-0.4, 2.55, -0.7); X.g.add(qm);
  const mlab = X.label("", [-0.4, 4.25, -0.7]);
  const mon = X.monitor({ w: 5.2, h: 3.1 }); X.add(mon.g, 3.55, 0, -1.3, -0.3); X.tag(mon.g, "Компьютер — ИУ спектр (дарж томруулна)");
  X.label("ИУ спектрометр", [-4.5, 2.25, -1.0]);
  const ui = uiPanel(X, 230, "ИУ спектр: нэвтрүүлэлт ба долгионы тоо");

  function bars() {
    const i = si(); if (!((rec >> i) & 1)) { X.bars(null); X.plotClear(); return; } const y = spec(i);
    X.bars(REG.map(([n, a, b, c]) => { let mn = 100; for (let k = irIdx(b); k <= irIdx(a); k++) mn = Math.min(mn, y[k]); return [n, +(100 - mn).toFixed(1), c]; }));
  }
  function vibSet() { mv.vib(known(si()) ? bondsFor(mv.M, P.bond) : []); }
  function selS() {
    const i = si(), c = cmpOf(i), kn = known(i); mv.show(kn ? c.smi : null); mv.g.visible = kn; qm.visible = !kn;
    mlab.set(kn ? `${c.n} · ${mol(c.smi).f} · ${CLSN[c.cls]}` : `Үл мэдэгдэх №${i - 11} — бүтэц нууц`); vibSet();
    vials.forEach((g, k) => { g.position.y = k === i ? 0.42 : 0.16; }); bars(); dirty = true;
  }
  function plotIR(c, W, H, s, dark) {
    const i = si(), y = (rec >> i) & 1 ? spec(i) : null, th = dark ? TH.d : TH.l;
    const A = axes(c, 0, 0, W, H, { s, dark, xr: [4000, 400], yr: [0, 105], xl: "Долгионы тоо ν̃, см⁻¹", yl: "T, %", title: `ИУ спектр — ${lbl(i)}`, sub: "сургалтын спектр", bands: REGB });
    const scanning = scan && scan.i === i, n = scanning ? Math.floor(IRN * scan.t / SCAN) : IRN;
    if (y || scanning) { trace(c, A, 4000, -2, spec(i), 0, n, dark ? "#7dd3fc" : "#1d4ed8", 1.8); if (scanning) vline(c, A, irNu(Math.min(IRN - 1, n)), "#f97316", [], 2); }
    else hint(c, A, "«Спектр бичих» дарж спектрийг бичнэ", "Лавлах мужуудыг өнгөөр тэмдэглэсэн");
    const ci = cmpI(); // давхцуулсан лавлах спектр (тасархай) — үл мэдэгдэхийг лавлахтай шууд харьцуулна
    if (y && ci >= 0 && ci !== i && (rec >> ci) & 1) {
      c.save(); c.globalAlpha = 0.8; c.setLineDash([7 * s, 4 * s]); trace(c, A, 4000, -2, spec(ci), 0, IRN, dark ? "#fbbf24" : "#d97706", 1.3); c.restore();
      txt(c, `– – ${ci + 1}. ${IREF[ci].n}`, A.px + 8 * s, A.py + A.ph - 12 * s, { f: F(12.5 * s, 800), c: dark ? "#fbbf24" : "#b45309" });
    }
    vline(c, A, +P.cur, th.cur, [5, 4], 1.4);
    if (y) tags(c, A, marks.filter((m) => m.s === i).map((m) => ({ x: m.nu, y: y[irIdx(m.nu)], t: `${m.nu} ${SHORT[BK[m.g][0]]}`, c: m.ok ? "#16a34a" : "#e11d48" })), true);
  }
  function draw() {
    if (!dirty) return; dirty = false;
    plotIR(mon.ctx, mon.W, mon.H, 2, true); mon.refresh();
    ui.draw((c, w, h) => plotIR(c, w, h, 0.72, false));
    const i = si(), ms = marks.filter((m) => m.s === i), ci = cmpI();
    const ov = ci < 0 ? "" : ci === i ? " Давхцуулах спектр нь сонгосон дээжтэй ижил." : (rec >> ci) & 1 ? ` Тасархай шугам — ${esc(IREF[ci].n)} (лавлах).` :
      ` Давхцуулахын тулд ${esc(IREF[ci].n)}-ийн спектрийг эхлээд бичнэ үү.`;
    ui.info((ms.length ? "Тэмдэглэсэн: " + ms.map((m) => `${m.nu} см⁻¹ → ${esc(SHORT[BK[m.g][0]])} ${m.ok ? "✓" : "✗"}`).join(" · ") :
      "Курсорыг оргил дээр аваачаад холбоог сонгож «Оргил тэмдэглэх» дарна.") + ov);
  }
  function mark() {
    const i = si(); if (!((rec >> i) & 1)) return X.note("Эхлээд энэ дээжийн спектрийг бичнэ үү", true);
    const pk = irPeak(spec(i), cmpOf(i).bands, +P.cur); if (!pk) return X.note(`${+P.cur} см⁻¹ орчимд тод оргил алга — курсорыг шингээлтийн дээр аваачна уу`, true);
    if (marks.some((m) => m.s === i && m.b === pk.b)) return X.note(`${pk.nu} см⁻¹ оргилыг аль хэдийн тэмдэглэсэн`, true);
    const g = BKI[P.bond] ?? 0, key = pk.band[3], ok = BK[g][0] === key || (BK[g][0] === "fp" && pk.nu < 1500) || (BK[g][0] === "oh" && key === "ohc");
    marks.push({ s: i, nu: pk.nu, b: pk.b, g, ok }); if (marks.length > 60) marks.shift();
    const w = pk.band[1] >= 100 ? "өргөн" : pk.band[1] >= 35 ? "дунд өргөн" : "нарийн", st = pk.band[2] >= 0.6 ? "хүчтэй" : pk.band[2] >= 0.3 ? "дунд" : "сул";
    X.row([lbl(i), String(pk.nu), nf(pk.T, 1), `${st}, ${w}`, BK[g][1], ok ? "✓ зөв" : `✗ (${BK[BKI[key]][1]})`]); X.step(1);
    X.note(ok ? `✓ ${pk.nu} см⁻¹ — ${BK[g][1]}` : `✗ ${pk.nu} см⁻¹ нь «${BK[g][1]}» биш. Хэлбэр (${w}), хүч (${st}) ба мужийг харьцуул`, !ok); dirty = true;
  }
  function check() {
    const i = si(); if (i < 12) return X.note("Энэ бол лавлах дээж — ангилал нь мэдэгдэж байна. Үл мэдэгдэх ?1–?3-ыг сонгоно уу", true);
    if (!((rec >> i) & 1)) return X.note("Эхлээд энэ дээжийн спектрийг бичнэ үү", true);
    const b = 1 << (i - 12); if (solved & b) return X.note("Энэ дээжийг аль хэдийн тогтоосон");
    const c = cmpOf(i);
    if (P.cls === c.cls) { solved |= b; X.row([`Үл мэдэгдэх №${i - 11}`, "—", "—", "ангилал", CLSN[P.cls], `✓ ${c.n}`]); X.note(`✓ Зөв! Үл мэдэгдэх №${i - 11} — ${c.n} (${CLSN[c.cls]})`); X.step(4); selS(); }
    else { wrong++; X.row([`Үл мэдэгдэх №${i - 11}`, "—", "—", "ангилал", CLSN[P.cls], "✗ буруу"]); X.note(`✗ «${CLSN[P.cls]}» бол: ${NEED[P.cls]}. Спектрээ дахин шалгана уу`, true); }
  }
  function summary() {
    const nRef = bits(rec & 0xfff), ok = marks.filter((m) => m.ok).length, acc = marks.length ? ok / marks.length : 0;
    const items = [[nRef >= 4, Math.min(15, nRef * 15 / 4), 15, `Лавлах нэгдлийн спектр бичсэн: ${nRef}/12 (≥ 4)`],
      [ok >= 6 && acc >= 0.7, Math.min(25, ok * 25 / 6 * Math.min(1, acc / 0.7)), 25, `Оргил зөв оноосон: ${ok}/${marks.length} (≥ 6, нарийвчлал ${nf(acc * 100, 0)} % ≥ 70 %)`]];
    for (let k = 0; k < 3; k++) items.push([!!((solved >> k) & 1), (solved >> k) & 1 ? 15 : 0, 15, `Үл мэдэгдэх №${k + 1}: ${(solved >> k) & 1 ? IPOOL[U3[k]].n + " (" + CLSN[IPOOL[U3[k]].cls] + ")" : "тогтоогоогүй"}`]);
    items.push([solved > 0 && wrong <= 2, solved > 0 ? (wrong <= 2 ? 15 : wrong <= 4 ? 8 : 0) : 0, 15,
      `Буруу таамаг: ${wrong} (≤ 2)${solved > 0 ? "" : " — нэг ч дээж тогтоогоогүй"}`]);
    let tb = "<table><tr><th>Дээж</th><th>Гол оргил (лавлах, см⁻¹)</th><th>Таны тэмдэглэсэн</th></tr>";
    for (let k = 0; k < 3; k++) { const c = IPOOL[U3[k]], s = (solved >> k) & 1, mk = marks.filter((m) => m.s === 12 + k);
      tb += `<tr><td>№${k + 1}</td><td>${s ? esc(c.bands.filter((b) => b[2] >= 0.5 && b[3] !== "fp").slice(0, 5).map((b) => `${b[0]} (${SHORT[b[3]]})`).join(", ")) : "тогтоосны дараа"}</td>` +
        `<td>${esc(mk.map((m) => `${m.nu}${m.ok ? "✓" : "✗"}`).join(", ") || "—")}</td></tr>`; }
    const v = verdict("ИУ спектрийн дүгнэлт", items, tb + "</table><small>Спектр — сургалтын (Гаусс/Лоренцын загвар); оргилын байрлал стандарт лавлах мужид. k — сургалтын утга.</small>");
    X.result(v.html); X.step(5); return v.sc;
  }
  const g10 = gate(10);
  const I = {
    title: "ИУ спектрээс функциональ бүлэг тогтоох: долгионы тоо, холбооны хэлбэлзэл, «хурууны хээ»",
    goal: "Органик нэгдлийн <b>ИУ (IR) спектрийг</b> бичиж, оргилын байрлал (ν̃, см⁻¹), хүч ба хэлбэрээр <b>O–H, N–H, C–H, C=O, C≡N, C=C</b> бүлгийн шингээлтийг таних; " +
      "Гуковын хуулиар хэлбэлзлийн давтамжийг тайлбарлах; лавлах спектртэй харьцуулан <b>3 үл мэдэгдэх нэгдлийн</b> ангиллыг тогтоох.",
    kit: ["ИУ спектрометр (4000–400 см⁻¹, нэвтрүүлэлтийн горим)", "NaCl цонхтой шингэний нүд (0.025 мм)", "Лавлах нэгдэл 12 (алкан … нитрил)", "Үл мэдэгдэх дээж 3 (seed-ээр)",
      "Корреляцын хүснэгт (функциональ бүлгийн муж)", "Молекулын бөмбөлөг-савхан загвар", "Спектр — сургалтын (лавлах мужийн утгаар загварчилсан)"],
    theory: "<p><b>ИУ шингээлт:</b> молекулын холбоо хэлбэлзэхэд диполь момент өөрчлөгдвөл тухайн давтамжийн гэрлийг шингээнэ. Долгионы тоо ν̃ = 1/λ (см⁻¹); 4000–1500 см⁻¹ — " +
      "<b>функциональ бүлгийн муж</b>, 1500–400 см⁻¹ — нэгдэл бүрт өвөрмөц <b>«хурууны хээ»</b>.</p><p><b>Гуковын хууль:</b> ν̃ = (1/2πc)·√(k/μ) ≈ 1303·√(k/μ), k — холбооны хатуулаг (мдин/Å), " +
      "μ = m₁m₂/(m₁+m₂) — бууруулсан масс (а.м.н). Хөнгөн H-тэй холбоо (O–H, N–H, C–H) өндөр ν̃-д; гуравласан &gt; давхар &gt; дан холбоо (k ихсэх тусам).</p>" +
      "<p><b>Гол муж:</b> O–H 3200–3550 (устөрөгчийн холбоотой — өргөн), карбон хүчлийн O–H 2500–3300 (маш өргөн); N–H 3300–3500 (анхдагч амин — 2 оргил); ≡C–H ≈3300 нарийн; " +
      "=C–H 3000–3100; C–H (sp³) 2850–2970; альдегидийн C–H 2720 + 2820; C≡N 2210–2260; C≡C 2100–2260 (сул); C=O 1670–1780 (кетон 1715, альдегид 1730, хүчил 1710, нийлмэл эфир 1740); " +
      "C=C 1620–1680, арен 1600 ба 1500; C–O 1000–1300.</p><p>Ангилал: функциональ бүлгээр (жишээ нь бензальдегид — альдегид, анилин — амин). Нэгдлийн ИУ-ын эрчим нь зөвхөн чанарын (хүчтэй/дунд/сул).</p>" +
      "<p><b>Изотопын нөлөө:</b> H-ийг дейтери (²H)-ээр солиход μ бараг 2 дахин ихсэж ν̃ ≈ √2 дахин буурна (O–H ≈ 3400 → O–D ≈ 2500 см⁻¹) — оргил нь тухайн холбооных гэдгийг батална.</p>",
    safety: "Органик уусгагч (гексан, эфир, альдегид, амин) шатамхай, зарим нь хортой — <b>татах шүүгээнд</b>, хамгаалах шил, нитрил бээлийтэй ажиллана. NaCl цонх усанд уусдаг — " +
      "усан дээж хийхгүй, хуурай уусгагчаар (CH₂Cl₂ биш, гексанаар) угаана. Диэтил эфир — маш шатамхай, ил галгүй; аминыг (хурц үнэртэй) битүү саванд хадгална.",
    steps: ["Лавлах дээжийг сонгож «Спектр бичих» — 4000 → 400 см⁻¹ мужид спектр бичигдэнэ", "Курсорыг оргил дээр аваачиж холбоог сонгоод «Оргил тэмдэглэх» (байрлал, хэлбэр, хүч)",
      "Холбооны төрлийг сольж Гуковын ν̃ ≈ 1303·√(k/μ)-г уншиж, 3D загварт хэлбэлзлийг ажигла", "≥ 4 лавлах нэгдлийн функциональ бүлгийн мужийн шингээлтийг (график) харьцуул",
      "Үл мэдэгдэх ?1–?3-ын спектрийг бичиж оргилыг оноогоод «Ангиллыг шалгах»", "«Дүгнэлт» — оноо, лавлах утгатай харьцуулалт"],
    params: [
      { k: "smp", n: "Дээж", opts: SK.map((k, i) => [k, i < 12 ? `${i + 1}. ${IREF[i].n}` : `?${i - 11}. Үл мэдэгдэх №${i - 11}`]), v: "hex" },
      { k: "cur", n: "Курсор ν̃", u: "см⁻¹", min: 400, max: 4000, step: 2, v: 2930 },
      { k: "bond", n: "Таамаг холбоо (оноох / хэлбэлзэл)", opts: BK.map((b) => [b[0], `${b[1]} · ${b[5]}`]), v: "ch3" },
      { k: "cls", n: "Нэгдлийн ангилал (үл мэдэгдэхэд)", opts: CLS, v: "ket" },
      { k: "cmp", n: "Давхцуулах лавлах спектр", opts: [["none", "—"]].concat(IREF.map((c, i) => [c.id, `${i + 1}. ${c.n}`])), v: "none" },
    ],
    actions: [{ k: "rec", n: "Спектр бичих", icon: "play", pri: true }, { k: "mark", n: "Оргил тэмдэглэх", icon: "tag" }, { k: "cls", n: "Ангиллыг шалгах", icon: "search" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Функциональ бүлгийн муж", y: "Шингээлт 100 − T_min, %", type: "line", series: [{ n: "%" }], yr: [0, 100] },
    cols: ["Дээж", "ν̃, см⁻¹", "T, %", "Хүч, хэлбэр", "Таамаг", "Үнэлгээ"],
    view: { pos: [-0.5, 7.3, 15.6], target: [-0.7, 1.35, 0] },
    reset() { seed = newSeed(); pickU(); rec = 0; marks = []; solved = 0; wrong = 0; scan = null; X.clearRows(); X.result(null); selS(); },
    onParam(k) { if (k === "smp") selS(); if (k === "bond") { vibSet(); X.step(2); } dirty = true; },
    onAction(k) {
      if (k === "rec") { if (scan) return X.note("Спектр бичигдэж байна…", true); scan = { i: si(), t: 0 }; }
      else if (k === "mark") mark(); else if (k === "cls") check(); else if (k === "chk") summary();
      dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); mv.tick(dt);
      if (scan) { scan.t += dt; bm.material.opacity = 0.55 + 0.25 * Math.sin(scan.t * 30); dirty = true;
        if (scan.t >= SCAN) { rec |= 1 << scan.i; scan = null; bm.material.opacity = 0; X.step(0); if (bits(rec & 0xfff) >= 4) X.step(3); bars(); } }
      if (g10(dt)) draw();
    },
    read() {
      const i = si(), r = (rec >> i) & 1, y = r ? spec(i) : null, pk = y ? irPeak(y, cmpOf(i).bands, +P.cur) : null, hk = hooke(P.bond), hd = hooke(P.bond, 1), ok = marks.filter((m) => m.ok).length;
      return [["Дээж", lbl(i)], ["Курсор", String(+P.cur), "см⁻¹"], ["T (курсор)", y ? nf(y[irIdx(+P.cur)], 1) : "—", y ? "%" : ""],
        ["Ойрын оргил", pk ? `${pk.nu} (${pk.band[2] >= 0.6 ? "хүчтэй" : pk.band[2] >= 0.3 ? "дунд" : "сул"})` : "—", pk ? "см⁻¹" : ""],
        ["Гуковын ν̃ (k/μ)", Number.isFinite(hk) ? nf(hk, 0) : "— (хэлбийлт)", Number.isFinite(hk) ? "см⁻¹" : ""],
        ["X–D (²H) ν̃", Number.isFinite(hd) ? nf(hd, 0) : "—", Number.isFinite(hd) ? "см⁻¹" : ""], ["Зөв оноосон оргил", `${ok}/${marks.length}`], ["Тогтоосон", `${bits(solved)}/3`]];
    },
    busy: () => !!scan,
    snap: () => ({ seed, rec, solved, wrong, mk: marks.map((m) => [m.s, m.nu, m.b, m.g, m.ok ? 1 : 0]) }),
    load(s) {
      if (!s || typeof s !== "object") return; seed = int(s.seed, 1, 4294967295, seed); pickU(); rec = int(s.rec, 0, (1 << NS) - 1, 0); solved = int(s.solved, 0, 7, 0); wrong = int(s.wrong, 0, 999, 0);
      marks = (Array.isArray(s.mk) ? s.mk.slice(-60) : []).filter(Array.isArray).map((m) => { const i = int(m[0], 0, NS - 1, 0), nb = cmpOf(i).bands.length;
        return { s: i, nu: int(m[1], 400, 4000, 2000), b: int(m[2], 0, nb - 1, 0), g: int(m[3], 0, BK.length - 1, 0), ok: m[4] === 1 }; });
      scan = null; bm.material.opacity = 0; selS();
    },
    dispose() { vgeo.dispose(); cgeo.dispose(); lgeo.dispose(); X.ui(""); },
  };
  return I;
};

/* ======================= ftir — Майкельсоны интерферометр, FFT, нарийвчлал, фон, ATR, CO₂/H₂O ======================= */
const FN = 32768, FDD = 6.328e-5, FDK = 1 / (FN * FDD), FK0 = 820, FK1 = 8300, FNB = FK1 - FK0, FH = FN / 2; // δ-ийн алхам = HeNe λ (632.8 нм)
const fnu = (k) => k * FDK, fk = (nu) => Math.round(nu / FDK);
// Агаарын шугамууд (seed-ээс үл хамаарах): CO₂ ν₃ (2349) ба ν₂ (667) P/R салаа, H₂O ν₂ (1300–1950) ба ν₁/ν₃ (3450–3950) — сургалтын эрчим
let FAT = null;
function ftAtm() {
  if (FAT) return FAT; const co2 = [], h2o = [], r = rng(0x1f2e3d), B = 0.39, kT = 207;
  for (let J = 0; J <= 64; J += 2) { const w = (2 * J + 1) * Math.exp(-B * J * (J + 1) / kT); co2.push([2349.1 + 2 * B * (J + 1), w], [2349.1 - 2 * B * J, w]);
    if (J <= 50) co2.push([667.4 + 2 * B * (J + 1), w * 0.3], [667.4 - 2 * B * J, w * 0.3]); }
  co2.push([667.4, 14]);
  for (let i = 0; i < 120; i++) { const nu = 1300 + r() * 650; h2o.push([nu, (0.12 + r() ** 3 * 1.5) * Math.exp(-(((nu - 1595) / 220) ** 2))]); }
  for (let i = 0; i < 120; i++) { const nu = 3450 + r() * 500; h2o.push([nu, (0.12 + r() ** 3 * 1.5) * Math.exp(-(((nu - 3740) / 170) ** 2))]); }
  const arr = (list, top) => { const a = new Float32Array(FH + 1), mx = Math.max(...list.map((l) => l[1]));
    for (const [nu, s] of list) { const k0 = fk(nu); for (let k = k0 - 14; k <= k0 + 14; k++) if (k > 0 && k <= FH) a[k] += s / mx * top * lor(fnu(k), nu, 0.55); } return a; };
  const src = new Float32Array(FH + 1); let mx = 0;
  for (let k = 1; k <= FH; k++) { const nu = fnu(k); if (nu < 250 || nu > 7800) continue; const x = 1.4388 * nu / 1250;
    src[k] = nu ** 3 / Math.expm1(x) * smooth((nu - 330) / 170) * (1 - smooth((nu - 5200) / 2200)); mx = Math.max(mx, src[k]); }
  for (let k = 0; k <= FH; k++) src[k] /= mx;
  return (FAT = { c: arr(co2, 1.25), w: arr(h2o, 0.75), src });
}
// Дээж: шингээлт / мкм (сургалтын, лавлах байрлалаар); n — хугарлын илтгэгч, d — нэвтрүүлэлтийн зузаан (мкм)
const FS = {
  air: { n: "Хоосон (агаар) — 100 % шугам", n2: 1, d: 0, b: [] },
  ps: { n: "Полистирол хальс (стандарт)", n2: 1.59, d: 25, b: [[3082, 8, 0.25], [3060, 8, 0.55], [3026, 9, 0.85], [3001, 8, 0.2], [2924, 14, 0.95], [2850, 10, 0.55], [1943, 12, 0.08],
    [1870, 12, 0.07], [1802, 12, 0.06], [1745, 10, 0.04], [1601.2, 6, 0.35], [1583, 6, 0.15], [1493, 7, 1.0], [1452, 9, 1.0], [1370, 10, 0.08], [1155, 8, 0.12], [1069, 8, 0.15],
    [1028, 7, 0.35], [906, 7, 0.4], [842, 8, 0.08], [757, 9, 1.6], [698, 9, 2.2], [540, 12, 0.6]].map(([a, w, A]) => [a, w, A / 25]) },
  etoh: { n: "Этанол (шингэн)", n2: 1.36, d: 15, b: [[3320, 250, 0.41], [2972, 30, 0.35], [2928, 25, 0.18], [2880, 25, 0.15], [1450, 20, 0.07], [1380, 20, 0.06], [1330, 20, 0.05],
    [1087, 18, 0.12], [1045, 20, 0.22], [880, 18, 0.12]] },
  acet: { n: "Ацетон (шингэн)", n2: 1.36, d: 15, b: [[3005, 20, 0.03], [2925, 20, 0.02], [1715, 20, 0.55], [1420, 20, 0.12], [1360, 15, 0.28], [1222, 18, 0.25], [1092, 15, 0.04],
    [902, 12, 0.03], [530, 15, 0.1]] },
  h2o: { n: "Ус (шингэн)", n2: 1.33, d: 15, b: [[3330, 380, 1.15], [2125, 250, 0.05], [1640, 80, 0.18], [700, 350, 0.17]] },
};
const FSK = Object.keys(FS), FACC = [["trans", "Нэвтрүүлэлт (хальс / кювет 15–25 мкм)"], ["dia", "ATR — алмаз (n = 2.40)"], ["ge", "ATR — германий (n = 4.0)"]];
const FACCN = { trans: 2.4, dia: 2.4, ge: 4.0 }, FRES = ["16", "8", "4", "2", "1"], FNSC = ["1", "4", "16", "64"], FAPO = [["box", "Тэгш өнцөгт (boxcar)"], ["tri", "Гурвалжин"], ["hg", "Хапп–Гензел"]];
const dpATR = (nu, acc, n2) => { const n1 = FACCN[acc], q = 0.5 - (n2 / n1) ** 2; return q > 0 ? (1e4 / nu) / (TAU * n1 * Math.sqrt(q)) : 5; };
const apodF = (ap, j, J) => ap === "tri" ? 1 - j / J : ap === "hg" ? 0.54 + 0.46 * Math.cos(Math.PI * j / J) : 1;

M.ftir = (X) => {
  const P = X.p, AT = ftAtm(), re = new Float64Array(FN), im = new Float64Array(FN), SC = 0.9, MM0 = -2.0, Y0 = 1.1;
  const J4 = Math.round(1 / (4 * FDD)), SIGA = 0.004 * AT.src[fk(2550)] * FN / Math.sqrt(2 * J4 * (0.54 ** 2 + 0.46 ** 2 / 2));
  const absC = new Map(), accC = new Map();
  let seed = newSeed(), mc = 0, bg = null, sm = null, last = "", live = null, recs = [], scan = null, met = null, dirty = true, ph = 0, sig = 0;
  function accArr(acc) {
    if (accC.has(acc)) return accC.get(acc); const a = new Float32Array(FH + 1);
    for (let k = 0; k <= FH; k++) { const nu = fnu(k); a[k] = acc === "trans" ? 0.92 : acc === "dia" ? 0.42 * 10 ** (-0.75 * gau(nu, 2120, 420)) : 0.3 * smooth((nu - 560) / 180); }
    accC.set(acc, a); return a;
  }
  function absArr(smp, acc) {
    const key = smp + "|" + acc; if (absC.has(key)) return absC.get(key); const a = new Float32Array(FH + 1), S = FS[smp];
    if (S.b.length) for (let k = fk(380); k <= fk(4100); k++) { const nu = fnu(k), d = acc === "trans" ? S.d : dpATR(nu, acc, S.n2); a[k] = d * irAbs(S.b, nu); }
    absC.set(key, a); return a;
  }
  // Хэмжилт: жинхэнэ спектр S(ν̃) → интерферограмм (FFT) → ±L-ээр тасдах + аподизаци + детекторын шуугиан → FFT → нэг цацрагийн спектр
  function measure(cfg, ms, quiet) {
    const r = rng(ms), hum = Math.max(0, (cfg.purge ? 0.04 : 1) * (1 + 0.12 * r.g())), co2 = Math.max(0, (cfg.purge ? 0.03 : 1) * (1 + 0.06 * r.g()));
    const As = absArr(cfg.smp, cfg.acc), ac = accArr(cfg.acc); let sum = 0; re.fill(0); im.fill(0);
    for (let k = 1; k <= FH; k++) { const v = AT.src[k] * ac[k] * 10 ** -(hum * AT.w[k] + co2 * AT.c[k] + As[k]); re[k] = v; if (k < FH) re[FN - k] = v; sum += k < FH ? 2 * v : v; }
    fft(re, im);
    const J = Math.min(FH - 2, Math.round(1 / (+cfg.res * FDD))), sg = quiet ? 0 : SIGA / Math.sqrt(+cfg.nsc), nI = Math.min(J, 2400), ifg = new Float32Array(nI + 1);
    for (let j = 0; j < FN; j++) { const jj = j <= FH ? j : FN - j; if (jj > J) { re[j] = 0; continue; }
      const raw = (re[j] + (sg ? sg * r.g() : 0)) / sum; if (j <= nI) ifg[j] = raw; re[j] = raw * apodF(cfg.apod, jj, J); }
    if (quiet) return { cfg, ifg, J };
    im.fill(0); fft(re, im);
    const sb = new Float32Array(FNB); for (let k = FK0; k < FK1; k++) sb[k - FK0] = re[k] * sum / FN;
    return { cfg, ms, sb, ifg, J, hum, co2 };
  }
  const cfgNow = (kind) => ({ smp: kind === "bg" ? "air" : P.smp, acc: P.acc, res: +P.res, nsc: +P.nsc, apod: P.apod, purge: !!P.purge });
  const sameCfg = (a, b) => a && b && a.acc === b.acc && a.res === b.res && a.apod === b.apod;
  function derive() {
    met = null; if (!sm || !bg) return;
    const tr = new Float32Array(FNB); for (let i = 0; i < FNB; i++) tr[i] = bg.sb[i] > 2e-4 ? sm.sb[i] / bg.sb[i] : NaN;
    const A = (k) => { const t = tr[k - FK0]; return Number.isFinite(t) ? -Math.log10(Math.max(1e-4, t)) : NaN; };
    const xs = [], ys = []; let mean = 0; for (let k = fk(2450); k <= fk(2650); k++) { xs.push(fnu(k) - 2550); ys.push(sm.sb[k - FK0]); mean += sm.sb[k - FK0]; } mean /= ys.length;
    const snr = mean / rmsQuad(xs, ys); let co2r = 0, amax = 0; for (let k = fk(2300); k <= fk(2380); k++) co2r = Math.max(co2r, Math.abs(fin(A(k))));
    for (let k = fk(600); k <= fk(3800); k++) amax = Math.max(amax, fin(A(k)));
    let pk = NaN, fw = NaN;
    if (sm.cfg.smp === "ps") { let kb = fk(1594); for (let k = fk(1594); k <= fk(1608); k++) if (fin(A(k), -9) > fin(A(kb), -9)) kb = k;
      const a0 = A(kb - 1), a1 = A(kb), a2 = A(kb + 1), dd = a0 - 2 * a1 + a2, off = Math.abs(dd) > 1e-9 ? clamp(0.5 * (a0 - a2) / dd, -0.5, 0.5) : 0; pk = fnu(kb + off);
      let base = Infinity; for (let k = fk(1630); k <= fk(1650); k++) base = Math.min(base, fin(A(k), Infinity)); const half = base + (a1 - base) / 2;
      for (let k = kb; k < fk(1650); k++) { const v = A(k), v2 = A(k + 1); if (v >= half && v2 < half) { fw = 2 * (fnu(k) + (v - half) / Math.max(1e-9, v - v2) * FDK - pk); break; } } }
    met = { tr, snr: fin(snr, NaN), co2r, amax, pk, fw };
  }
  function setChart() {
    const l = recs[recs.length - 1]; if (!l) { X.plotClear(); return; }
    X.plotSet(0, recs.filter((r) => r[2] === l[2] && r[4] === l[4] && r[1] === l[1] && Number.isFinite(r[6])).map((r) => [+Math.sqrt(r[3]).toFixed(3), r[6]]));
  }
  function doLive() { live = !bg && !sm ? measure(cfgNow("sm"), 1, true) : null; dirty = true; }

  /* ---- 3D: оптик ширээ ---- */
  X.tag(X.add(X.rbox(8.2, 0.35, 5.1, 0.1, "#cbd5e1", { r: 0.6 }), -3.7, 0, -0.95), "Оптик ширээ (чичиргээ сааруулагчтай)");
  const srcG = X.add(X.box(0.75, 0.8, 0.75, "#334155", { m: 0.3 }), -7.0, 0.35, -1.6); X.tag(srcG, "ИУ үүсвэр — SiC глобар (~1250 K, хар биеийн цацраг)");
  const glob = X.add(X.cyl(0.07, 0.07, 0.45, "#7c2d12", { e: "#ff7a1a", ei: 1.6 }), -6.6, Y0 - 0.22, -1.6); glob.rotation.z = Math.PI / 2;
  const bsM = own(X, "#bae6fd", { op: 0.45, r: 0.1 }), bs = new T.Mesh(new T.BoxGeometry(0.05, 0.85, 0.85), bsM); bs.position.set(-4.6, Y0, -1.6); bs.rotation.y = Math.PI / 4; X.g.add(bs);
  X.tag(bs, "Цацраг хуваагч (KBr дээр Ge бүрхүүл): гэрлийн 50 % ойж, 50 % нэвтэрнэ");
  X.add(X.cyl(0.06, 0.08, Y0 - 0.75, "#64748b", { m: 0.6 }), -4.6, 0.35, -1.6);
  const gold = own(X, "#e7c66a", { m: 0.9, r: 0.18 });
  const fm = new T.Mesh(new T.CylinderGeometry(0.36, 0.36, 0.06, 32), gold); fm.rotation.x = Math.PI / 2; fm.position.set(-4.6, Y0, -3.2); X.g.add(fm); X.tag(fm, "Суурин толь");
  X.add(X.box(0.5, Y0 - 0.35, 0.12, "#475569"), -4.6, 0.35, -3.3);
  X.tag(X.add(X.box(1.9, 0.14, 0.32, "#94a3b8", { m: 0.7 }), -2.0, 0.35, -1.6), "Хөдөлгөөнт толины чиглүүлэгч (агаарын холхивч)");
  const car = new T.Group(); car.position.set(MM0, 0, -1.6); X.g.add(car);
  const mmM = new T.Mesh(new T.CylinderGeometry(0.36, 0.36, 0.06, 32), gold); mmM.rotation.z = Math.PI / 2; mmM.position.set(0, Y0, 0); car.add(mmM);
  const cb = X.box(0.32, Y0 - 0.49, 0.5, "#475569"); cb.position.set(0.12, 0.49, 0); car.add(cb); X.tag(car, "Хөдөлгөөнт толь: оптик замын зөрүү δ = 2·x");
  const hene = X.add(X.cyl(0.1, 0.1, 1.3, "#b91c1c", { m: 0.3, r: 0.4 }), -6.0, Y0 - 0.3, -1.6); hene.rotation.z = Math.PI / 2;
    X.tag(hene, "HeNe лазер (632.8 нм) — толины байрлалын лавлах (хэлбэлзлийн тэг огтлол бүрт түүвэр)");
  const pd = X.add(X.box(0.22, 0.22, 0.14, "#111827"), -4.6, Y0 - 0.41, -0.55); X.tag(pd, "HeNe фотодиод — хэлбэлзлийн тоолуур");
  const atrG = new T.Group(); atrG.position.set(-4.6, 0.35, 0.05); X.g.add(atrG);
  atrG.add(X.box(0.95, 0.5, 0.95, "#e2e8f0")); const cry = X.cyl(0.13, 0.13, 0.05, "#e0f2fe", { m: 0.1, r: 0.05 }); cry.position.y = 0.5; atrG.add(cry);
  const arm = X.box(0.14, 0.14, 0.95, "#334155", { m: 0.4 }); arm.position.set(0, 1.05, -0.3); atrG.add(arm); const anv = X.cyl(0.06, 0.06, 0.45, "#94a3b8", { m: 0.8 }); anv.position.set(0, 0.6, 0.12); atrG.add(anv);
  const drop = new T.Mesh(new T.SphereGeometry(0.15, 16, 10), own(X, "#93c5fd", { op: 0.7, r: 0.1 })); drop.scale.y = 0.35; drop.position.y = 0.55; atrG.add(drop);
  X.tag(atrG, "ATR дагалдах хэрэгсэл: гэрэл кристалл дотор бүрэн ойж, дээж рүү dp гүнд нэвтэрнэ");
  const film = new T.Group(); film.position.set(-4.6, 0.35, 0.05); X.g.add(film);
  film.add(X.box(0.1, Y0 - 0.1, 0.1, "#475569")); const fr = X.box(0.9, 0.9, 0.05, "#64748b"); fr.position.y = Y0 - 0.8; film.add(fr);
  const flm = new T.Mesh(new T.PlaneGeometry(0.72, 0.72), own(X, "#f1f5f9", { op: 0.55, side: true })); flm.position.y = Y0 - 0.35; flm.position.z = 0.03; film.add(flm);
  X.tag(film, "Нэвтрүүлэлтийн дээж барьц (хальс / KBr цонхтой кювет)");
  const det = X.add(X.cyl(0.3, 0.3, 0.6, "#1f2937", { m: 0.4 }), -4.6, Y0, 1.45); det.rotation.x = Math.PI / 2; X.tag(det, "Детектор (DTGS) — интерферограммыг цахилгаан дохио болгоно");
  const detW = new T.Mesh(new T.CircleGeometry(0.2, 24), glow(X, "#fde047", 0.2)); detW.position.set(-4.6, Y0, 1.14); detW.rotation.y = Math.PI; X.g.add(detW);
  const bIR = [0, 1, 2, 3].map(() => beam(X, "#ff9a3c", 0.32, 0.07)), bHe = [0, 1, 2, 3].map(() => beam(X, "#ff2a2a", 0.85, 0.018));
  beamAt(bIR[0], [-6.6, Y0, -1.6], [-4.6, Y0, -1.6]); beamAt(bIR[2], [-4.6, Y0, -1.6], [-4.6, Y0, -3.15]); beamAt(bIR[3], [-4.6, Y0, -1.6], [-4.6, Y0, 1.15]);
  const yH = Y0 - 0.3; beamAt(bHe[0], [-5.35, yH, -1.6], [-4.6, yH, -1.6]); beamAt(bHe[2], [-4.6, yH, -1.6], [-4.6, yH, -3.15]); beamAt(bHe[3], [-4.6, yH, -1.6], [-4.6, yH, -0.62]);
  const ctl = X.device({ w: 1.9, h: 1.0, d: 0.8, screen: { w: 1.6, h: 0.62, y: 0.58, px: 360 }, color: "#e9edf3" }); X.add(ctl.g, -1.3, 0.35, 1.0); X.tag(ctl.g, "Багажийн төлөв: скан, HeNe хэлбэлзлийн тоолуур");
  const mon = X.monitor({ w: 5.0, h: 3.0 }); X.add(mon.g, 2.55, 0, -1.05, -0.32); X.tag(mon.g, "Компьютер — интерферограмм / спектр (дарж томруулна)");
  const lSrc = X.label("ИУ үүсвэр", [-7.0, 1.75, -1.6]), lBs = X.label("Цацраг хуваагч", [-3.75, 1.85, -1.6]); X.label("Хөдөлгөөнт толь", [-1.6, 1.95, -1.6]);
  X.label("Детектор", [-5.5, 1.2, 1.5]); const accL = X.label("", [-3.0, 1.55, 0.1]);
  let narrow = null; // утсан дээр (≤ 560 px) шошго давхцахгүйн тулд гол 2-ыг л үлдээнэ
  const fitL = () => { const nw = innerWidth <= 560; if (nw !== narrow) { narrow = nw; for (const l of [lSrc, lBs, accL]) l.show(!nw); } };
  const ui = uiPanel(X, 230, "FTIR: интерферограмм ба спектр");

  function place() {
    const atr = P.acc !== "trans", S = FS[P.smp]; atrG.visible = atr; film.visible = !atr; cry.material.color.copy(X.col(P.acc === "ge" ? "#6b7280" : "#e0f2fe"));
    drop.visible = atr && P.smp !== "air" && P.smp !== "ps"; flm.visible = P.smp !== "air"; drop.material.color.copy(X.col(P.smp === "h2o" ? "#93c5fd" : "#e0e7ff"));
    accL.set(atr ? `ATR ${P.acc === "ge" ? "(Ge)" : "(алмаз)"} · ${S.n.split(" (")[0]}` : `Нэвтрүүлэлт · ${S.n.split(" (")[0]}`);
  }
  function drawPlot(c, W, H, s, dark) {
    const v = P.view, th = dark ? TH.d : TH.l, run = scan ? scan.res : null, src = run || (last === "bg" ? bg : last === "sm" ? sm : null) || live;
    if (v === "ifg") {
      const h1 = H * 0.55, n = src ? src.ifg.length - 1 : 0, frac = scan ? clamp(scan.t / SC, 0, 1) : 1, nn = Math.floor(n * frac), L = n * FDD * 10;
      const A = axes(c, 0, 0, W, h1, { s, dark, xr: [-L || -1, L || 1], yr: [-0.45, 1.05], xl: "Оптик замын зөрүү δ, мм", yl: "I(δ)", title: "Интерферограмм" + (src === live ? " (урьдчилсан)" : ""),
        sub: src ? `2J = ${2 * src.J} цэг` : "" });
      if (src) { const y = src.ifg; c.save(); trace(c, A, 0, FDD * 10, y, 0, nn + 1, dark ? "#7dd3fc" : "#1d4ed8", 1.2); const mir = new Float32Array(nn + 1); for (let j = 0; j <= nn; j++) mir[j] = y[j];
        trace(c, A, 0, -FDD * 10, mir, 0, nn + 1, dark ? "#7dd3fc" : "#1d4ed8", 1.2); c.restore(); } else hint(c, A, "Дохио алга");
      const B = axes(c, 0, h1, W, H - h1, { s, dark, xr: [-0.12, 0.12], yr: [-0.45, 1.05], xl: "δ, мм (төв тэсрэлт — centerburst)", yl: "I(δ)" });
      if (src) { const m = Math.min(nn, 200), y = src.ifg; trace(c, B, 0, FDD * 10, y, 0, m + 1, "#f472b6", 1.8);
        const mir = new Float32Array(m + 1); for (let j = 0; j <= m; j++) mir[j] = y[j]; trace(c, B, 0, -FDD * 10, mir, 0, m + 1, "#f472b6", 1.8); }
      return;
    }
    const ttl = { sb: "Нэг цацрагийн спектр (фон ба дээж)", tr: "Нэвтрүүлэлт T = I/I₀", ab: "Шингээлт A = −lg T" }[v];
    if (v === "sb") {
      let mx = 0.05; for (const m of [bg, sm]) if (m) for (let i = 0; i < FNB; i++) mx = Math.max(mx, m.sb[i]);
      const A = axes(c, 0, 0, W, H, { s, dark, xr: [4000, 400], yr: [-0.02 * mx, mx * 1.1], xl: "ν̃, см⁻¹", yl: "I (харьц.)", title: ttl, sub: "саарал — фон, хөх — дээж" });
      if (bg) trace(c, A, fnu(FK0), FDK, bg.sb, 0, FNB, dark ? "#94a3b8" : "#64748b", 1.3); if (sm) trace(c, A, fnu(FK0), FDK, sm.sb, 0, FNB, dark ? "#7dd3fc" : "#1d4ed8", 1.3);
      if (!bg && !sm) hint(c, A, "«Фон бичих», «Дээж скан» дарна уу");
      return;
    }
    const atrc = P.atrc && sm && sm.cfg.acc !== "trans", m = met;
    const yv = (i) => { const t = m.tr[i]; if (!Number.isFinite(t)) return NaN; if (v === "tr" && !atrc) return 100 * t;
      const a = -Math.log10(clamp(t, 1e-4, 10)) * (atrc ? fnu(FK0 + i) / 1000 : 1); return v === "tr" ? 100 * 10 ** -a : a; };
    const yr = v === "tr" ? [0, 112] : [-0.05, Math.max(0.3, Math.min(4.2, (m ? m.amax * (atrc ? 2.5 : 1) : 1) * 1.12))];
    const A = axes(c, 0, 0, W, H, { s, dark, xr: [4000, 400], yr, xl: "ν̃, см⁻¹", yl: v === "tr" ? "T, %" : "A", title: ttl + (atrc ? " · ATR засвартай" : ""), sub: m ? FS[sm.cfg.smp].n : "" });
    if (!m) return hint(c, A, bg ? "«Дээж скан» дарна уу" : "Эхлээд «Фон бичих», дараа нь «Дээж скан»");
    const ys = new Float32Array(FNB); for (let i = 0; i < FNB; i++) ys[i] = yv(i);
    trace(c, A, fnu(FK0), FDK, ys, 0, FNB, dark ? "#7dd3fc" : "#1d4ed8", 1.3);
    if (Number.isFinite(m.pk)) tags(c, A, [{ x: m.pk, y: ys[fk(m.pk) - FK0], t: `${nf(m.pk, 1)}`, c: "#16a34a" }], v === "tr");
    if (m.co2r > 0.02) tags(c, A, [{ x: 2349, y: ys[fk(2349) - FK0], t: "CO₂", c: "#e11d48" }], v === "tr");
  }
  function draw() {
    if (!dirty) return; dirty = false;
    drawPlot(mon.ctx, mon.W, mon.H, 2, true); mon.refresh(); ui.draw((c, w, h) => drawPlot(c, w, h, 0.72, false));
    const fr = scan ? Math.round(2 * scan.res.J * +scan.res.cfg.nsc * clamp(scan.t / SC, 0, 1)) : 0;
    ctl.scr.set([scan ? `${scan.kind === "bg" ? "ФОН" : "ДЭЭЖ"} скан…` : bg ? (sm ? "Бэлэн · T = I/I₀" : "Фон бичсэн") : "Фон бичээгүй", `HeNe: ${fr}`, `${P.res} см⁻¹ · N=${P.nsc}`]);
    ui.info(met ? `SNR ≈ <b>${nf(met.snr, 0)}</b> (нэг цацраг, 2450–2650 см⁻¹) · CO₂ үлдэгдэл A = ${nf(met.co2r, 3)}` +
      (Number.isFinite(met.pk) ? ` · полистирол ${nf(met.pk, 2)} см⁻¹ (лавлах 1601.2), FWHM ${nf(met.fw, 1)} см⁻¹` : "") +
      (met.amax > 2.5 ? " · <b>⚠ ханасан</b> (A &gt; 2.5): нимгэн давхарга эсвэл ATR хэрэглэ" : "")
      : "Интерферограммыг FFT-ээр спектр болгоно. Эхлээд <b>фон</b> (дээжгүй), дараа нь <b>дээж</b>; T = I<sub>дээж</sub>/I<sub>фон</sub>.");
  }
  function startScan(kind) {
    if (scan) return X.note("Скан явагдаж байна…", true); if (kind === "sm" && !bg) return X.note("Эхлээд дээжгүйгээр «Фон бичих» — T = I/I₀-д фон хэрэгтэй", true);
    const cfg = cfgNow(kind), ms = (seed ^ Math.imul(++mc, 0x85ebca6b)) >>> 0; scan = { kind, t: 0, res: measure(cfg, ms) }; scan.res.ms = ms; dirty = true;
    if (kind === "sm" && !sameCfg(cfg, bg.cfg)) X.note("⚠ Фон өөр нарийвчлал/аподизац/дагалдах хэрэгсэлтэй — харьцаанд хуурамч оргил гарна. Фоныг дахин бич", true);
    else if (kind === "sm" && cfg.purge !== bg.cfg.purge) X.note("⚠ Фон ба дээжийн N₂ цэвэрлэгээ ялгаатай — CO₂, H₂O-ийн үлдэгдэл гарна", true);
  }
  function finish() {
    const r = scan.res; if (scan.kind === "bg") { bg = r; last = "bg"; X.step(0); X.setParam("view", "sb"); }
      else { sm = r; last = "sm"; X.step(1); X.setParam("view", P.view === "ifg" || P.view === "sb" ? "tr" : P.view); }
    scan = null; live = null; derive(); dirty = true;
  }
  function record() {
    if (!met) return X.note("Фон ба дээжийн скан хоёулаа хэрэгтэй", true);
    const c = sm.cfg, rr = [FSK.indexOf(c.smp), FACC.findIndex((a) => a[0] === c.acc), c.res, c.nsc, FAPO.findIndex((a) => a[0] === c.apod), c.purge && bg.cfg.purge ? 1 : 0,
      Math.round(fin(met.snr)), Number.isFinite(met.pk) ? +met.pk.toFixed(2) : -1, Number.isFinite(met.fw) ? +met.fw.toFixed(2) : -1, +met.co2r.toFixed(4), +met.amax.toFixed(3)];
    recs.push(rr); if (recs.length > 30) recs.shift();
    const t1 = 2 * (1 / c.res) / 0.6328 + 0.15;
    X.row([FS[c.smp].n.split(" (")[0], String(c.res), String(c.nsc), FAPO[rr[4]][1].split(" (")[0], c.acc === "trans" ? "нэвтрүүлэлт" : c.acc === "dia" ? "ATR алмаз" : "ATR Ge",
      String(rr[6]), rr[7] > 0 ? nf(rr[7], 2) : "—", rr[8] > 0 ? nf(rr[8], 1) : "—", nf(rr[9], 3), nf(c.nsc * t1, 1)]);
    setChart(); X.step(2); if (new Set(recs.map((q) => q[3])).size >= 3) X.step(3); if (rr[1] > 0 && rr[0] >= 2) X.step(4);
  }
  function summary() {
    const ps = recs.filter((r) => r[0] === 1 && r[7] > 0), cal = ps.find((r) => r[2] <= 4 && Math.abs(r[7] - 1601.2) <= 1);
    const g = new Map(); for (const r of recs) { const k = `${r[0]}|${r[1]}|${r[2]}|${r[4]}`; if (!g.has(k)) g.set(k, []); g.get(k).push(r); }
    let best = null; for (const L0 of g.values()) { const ns = new Set(L0.map((r) => r[3])); if (ns.size >= 2 && (!best || ns.size > best.n)) best = { n: ns.size, r2: linR2(L0.map((r) => [Math.sqrt(r[3]), r[6]])) }; }
    const rs = [...new Set(ps.map((r) => r[2]))].sort((a, b) => a - b), fwLo = ps.filter((r) => r[2] === rs[0]).map((r) => r[8]), fwHi = ps.filter((r) => r[2] === rs[rs.length - 1]).map((r) => r[8]);
    const resOk = rs.length >= 2 && Math.max(...fwHi) > Math.min(...fwLo) * 1.15, atr = recs.find((r) => r[1] > 0 && r[0] >= 2 && r[10] < 2.5), sat = recs.find((r) => r[1] === 0 && r[0] >= 2 && r[10] >= 2.5);
    const pur = recs.filter((r) => r[5] === 1).reduce((a, r) => Math.min(a, r[9]), Infinity);
    const items = [[recs.length > 0, recs.length ? 15 : 0, 15, "Фон (I₀) ба дээжийн (I) скан, T = I/I₀ харьцаагаар спектр гаргасан"],
      [!!cal, cal ? 15 : 0, 15, `Полистиролын 1601.2 см⁻¹ оргил ±1 см⁻¹ (Δν̃ ≤ 4): ${cal ? nf(cal[7], 2) + " см⁻¹ — HeNe лавлахын ачаар нарийвчлалтай (Конны давуу тал)" : "бүртгэгдээгүй"}`],
      [!!best && best.n >= 3 && best.r2 >= 0.9, best ? (best.n >= 3 && best.r2 >= 0.9 ? 20 : 10) : 0, 20, `SNR ∝ √N: ${best ? `${best.n} өөр N, R² = ${nf(best.r2, 3)}` : "≥ 3 өөр скан тоогоор ижил нөхцөлд бүртгэ"}`],
      [resOk, resOk ? 15 : 0, 15,
        `Нарийвчлалын нөлөө: ${rs.length >= 2 ? `Δν̃ ${rs[0]} → ${rs[rs.length - 1]} см⁻¹ үед FWHM ${nf(Math.min(...fwLo), 1)} → ${nf(Math.max(...fwHi), 1)} см⁻¹` : "полистиролыг ≥ 2 нарийвчлалаар бүртгэ"}`],
      [!!atr, atr ? 15 : 0, 15, `ATR-аар шингэн дээж ханалтгүй хэмжсэн${atr ? ` (A_max = ${nf(atr[10], 2)})` : ""}${sat ? "; нэвтрүүлэлтийн 15 мкм кюветэд ханасныг ажигласан" : ""}`],
      [pur < 0.02, pur < 0.02 ? 20 : pur < 0.05 ? 10 : 0, 20, `N₂ цэвэрлэгээтэй фон ба дээж: CO₂ үлдэгдэл ${Number.isFinite(pur) ? "A = " + nf(pur, 3) : "—"} (≤ 0.02)`]];
    const v = verdict("FTIR-ийн дүгнэлт", items, "<small>Интерферограмм — жинхэнэ FFT (32 768 цэг, δ-ийн алхам = HeNe λ); дээжийн шингээлт, агаарын шугам, шуугиан — сургалтын утга.</small>");
    X.result(v.html); X.step(5); return v.sc;
  }
  const g10 = gate(10);
  const I = {
    title: "FTIR спектроскопи: Майкельсоны интерферометр, Фурье хувиргалт, нарийвчлал, фон, ATR",
    goal: "Майкельсоны интерферометрээр <b>интерферограмм</b> бичиж <b>Фурье хувиргалтаар</b> спектр гаргах; нарийвчлал (Δν̃ = 1/L), аподизац, скан тоо (SNR ∝ √N)-ны нөлөөг хэмжих; " +
      "<b>фон</b>-оор харьцуулж T = I/I₀ авах; <b>CO₂ ба усны уурын</b> шингээлтийг N₂ цэвэрлэгээгээр арилгах; <b>ATR</b> дагалдах хэрэгслээр шингэн дээж хэмжих.",
    kit: ["FTIR спектрометр: SiC глобар, KBr/Ge цацраг хуваагч, хөдөлгөөнт толь, DTGS детектор", "HeNe лазер (632.8 нм) — толины байрлалын лавлах", "ATR: алмаз (n = 2.40), германий (n = 4.0)",
      "Полистирол хальс (долгионы тооны стандарт, 1601.2 см⁻¹)", "Этанол, ацетон, нэрмэл ус", "N₂ цэвэрлэгээний шугам", "Тооцоо: FFT 32 768 цэг; эрчим, шуугиан — сургалтын утга"],
    theory: "<p><b>Интерферометр:</b> цацраг хуваагч гэрлийг хоёр толь руу хуваана; хөдөлгөөнт толь x-ээр шилжихэд оптик замын зөрүү δ = 2x. Детектор дээрх дохио " +
      "I(δ) = ∫ B(ν̃)·cos(2πν̃δ) dν̃ — <b>интерферограмм</b>; δ = 0 үед бүх долгион нэг фазтай — төв тэсрэлт (centerburst). Спектр B(ν̃) = ∫ I(δ)·cos(2πν̃δ) dδ — <b>Фурье хувиргалт</b>.</p>" +
      "<p><b>Түүвэрлэлт:</b> HeNe лазерын интерференцийн хэлбэлзэл бүрт (Δδ = 632.8 нм) — Найквистын хязгаар ν̃<sub>max</sub> = 1/(2Δδ) ≈ 7900 см⁻¹, долгионы тоо лазераар " +
      "калибровклогдоно (<b>Конны давуу тал</b>). <b>Нарийвчлал</b> Δν̃ ≈ 1/L (L — толины замын хамгийн их зөрүү); тасалснаас sinc «долгиолол» үүсэх тул <b>аподизац</b> " +
      "(гурвалжин, Хапп–Гензел) хэрэглэж оргилыг бага зэрэг өргөсгөнө.</p><p><b>SNR</b> ∝ √N (N — скан тоо, <b>Фелгеттийн</b> олон сувгийн давуу тал), өндөр нарийвчлалд нэг цэгийн шуугиан ихэснэ. " +
      "T = I<sub>дээж</sub>/I<sub>фон</sub>; фон ба дээжийн нөхцөл (нарийвчлал, аподизац, цэвэрлэгээ) ижил байх ёстой — эс бөгөөс CO₂ (2349, 667 см⁻¹), H₂O (1300–1900, 3500–3900 см⁻¹) " +
      "үлдэгдэл гарна.</p><p><b>ATR:</b> гэрэл өндөр хугарлын кристаллд (n₁) бүрэн ойж, дээж рүү d<sub>p</sub> = λ/(2πn₁√(sin²θ − (n₂/n₁)²)) гүнд нэвтэрнэ (θ = 45°): алмазад ~2 мкм, " +
      "Ge-д ~0.7 мкм (1000 см⁻¹-д). d<sub>p</sub> ∝ λ тул бага долгионы тоонд оргил хүчтэй — «ATR засвар» A·ν̃/1000.</p>",
    safety: "<b>HeNe лазер (2-р анги)</b> — туяа руу шууд бүү хар, тагийг нээж ажиллахгүй. ATR кристаллыг зөөлөн даавуу ба изопропанолоор цэвэрлэ; хүчил, хатуу зүйлээр бүү зурж гэмтээ; " +
      "даралтын хавчаарыг хэт чангалахгүй. Ацетон, этанол — шатамхай, татах шүүгээнд. Глобар халуун (~1250 K) — тагийг нээж хүрэхгүй. KBr цонх чийгэнд мууддаг — хатаагчтай хадгална.",
    steps: ["Дээжгүйгээр «Фон бичих» — интерферограмм ба фоны нэг цацрагийн спектр (CO₂, H₂O-ийн шингээлттэй)", "Полистирол хальсыг тавьж «Дээж скан» — T = I/I₀, 1601.2 см⁻¹ оргилыг шалга",
      "«Хэмжилт бүртгэх» — SNR, оргилын байрлал, FWHM хүснэгтэд", "Скан тоог (1, 4, 16, 64) сольж SNR ∝ √N-г шалга; нарийвчлалыг сольж FWHM-ийг харьцуул",
      "ATR (алмаз/Ge)-аар этанол, ацетон, усыг хэмж (нэвтрүүлэлтийн кюветтэй харьцуул)", "N₂ цэвэрлэгээгээр фон+дээжийг дахин авч CO₂ үлдэгдлийг арилгаад «Дүгнэлт»"],
    params: [
      { k: "smp", n: "Дээж", opts: FSK.map((k) => [k, FS[k].n]), v: "ps" },
      { k: "acc", n: "Дагалдах хэрэгсэл", opts: FACC, v: "trans" },
      { k: "res", n: "Нарийвчлал Δν̃", opts: FRES.map((r) => [r, r + " см⁻¹"]), v: "4" },
      { k: "nsc", n: "Скан тоо N", opts: FNSC.map((r) => [r, r]), v: "16" },
      { k: "apod", n: "Аподизац", opts: FAPO, v: "hg" },
      { k: "purge", n: "N₂ цэвэрлэгээ (CO₂, H₂O уурыг зайлуулах)", bool: true, v: false },
      { k: "atrc", n: "ATR засвар (A·ν̃/1000)", bool: true, v: false },
      { k: "view", n: "Дэлгэц", opts: [["ifg", "Интерферограмм"], ["sb", "Нэг цацрагийн спектр"], ["tr", "Нэвтрүүлэлт T"], ["ab", "Шингээлт A"]], v: "ifg" },
    ],
    actions: [{ k: "bg", n: "Фон бичих", icon: "rec" }, { k: "scan", n: "Дээж скан", icon: "play", pri: true }, { k: "rec", n: "Хэмжилт бүртгэх", icon: "tag" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "√N (скан тооны язгуур)", y: "SNR (нэг цацраг, 2450–2650 см⁻¹)", type: "scatter", fit: true, series: [{ n: "SNR", c: "#2563eb" }] },
    cols: ["Дээж", "Δν̃, см⁻¹", "N", "Аподизац", "Дагалдах", "SNR", "Оргил ν̃", "FWHM, см⁻¹", "CO₂ үлдэгдэл, A", "Хугацаа, с"],
    view: { pos: [-1.3, 8.6, 14.8], target: [-1.7, 1.0, -0.8] },
    reset() { seed = newSeed(); mc = 0; bg = sm = null; last = ""; recs = []; scan = null; met = null; X.clearRows(); X.plotClear(); X.result(null); place(); doLive(); },
    onParam(k) { if (k === "smp" || k === "acc") place(); if (["smp", "acc", "purge", "res", "apod"].includes(k) && !bg && !sm) doLive(); dirty = true; },
    onAction(k) { if (k === "bg" || k === "scan") startScan(k === "bg" ? "bg" : "sm"); else if (k === "rec") record(); else if (k === "chk") summary(); dirty = true; },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (scan) { scan.t += dt; ph += dt * TAU * (+scan.res.cfg.nsc > 1 ? 3 : 1.6); const n = scan.res.ifg.length - 1, j = Math.floor(Math.abs(Math.sin(ph)) * n);
        sig = clamp(Math.abs(scan.res.ifg[j]) * 1.6 + 0.15, 0, 1); car.position.x = MM0 + 0.35 * Math.sin(ph); dirty = true; if (scan.t >= SC) finish(); }
      else { car.position.x += (MM0 - car.position.x) * Math.min(1, dt * 6); sig += (0.12 - sig) * Math.min(1, dt * 4); }
      beamAt(bIR[1], [-4.6, Y0, -1.6], [car.position.x - 0.03, Y0, -1.6]); beamAt(bHe[1], [-4.6, yH, -1.6], [car.position.x - 0.03, yH, -1.6]);
      detW.material.opacity = 0.15 + 0.75 * sig; glob.material.emissiveIntensity = 1.4 + 0.2 * Math.sin(ph * 0.1);
      if (g10(dt)) { fitL(); draw(); }
    },
    read() {
      const res = +P.res, L = 1 / res, J = Math.round(L / FDD), t1 = 2 * L / 0.6328 + 0.15, S = FS[P.smp];
      return [["Нарийвчлал Δν̃", String(res), "см⁻¹"], ["Толины замын зөрүү L", nf(L, 4), "см"], ["Интерферограммын цэг 2J", String(2 * J)], ["Хугацаа (N скан)", nf(+P.nsc * t1, 1), "с"],
        ["Фон", bg ? `${bg.cfg.res} см⁻¹ · N ${bg.cfg.nsc}${bg.cfg.purge ? " · N₂" : ""}` : "бичээгүй"], ["SNR", met ? nf(met.snr, 0) : "—"],
        ["dp (1000 см⁻¹)", P.acc === "trans" ? `— (зузаан ${S.d || "—"} мкм)` : nf(dpATR(1000, P.acc, S.n2), 2), P.acc === "trans" ? "" : "мкм"], ["CO₂ үлдэгдэл A", met ? nf(met.co2r, 3) : "—"]];
    },
    busy: () => !!scan,
    snap: () => { const cs = (m) => m ? [FSK.indexOf(m.cfg.smp), FACC.findIndex((a) => a[0] === m.cfg.acc), m.cfg.res, m.cfg.nsc, FAPO.findIndex((a) => a[0] === m.cfg.apod), m.cfg.purge ? 1 : 0, m.ms] : null;
      return { seed, mc, last, bg: cs(bg), sm: cs(sm), recs }; },
    load(s) {
      if (!s || typeof s !== "object") return; seed = int(s.seed, 1, 4294967295, seed); mc = int(s.mc, 0, 1e6, 0); last = oneOf(s.last, ["", "bg", "sm"], "");
      const mk = (a, kind) => { if (!Array.isArray(a) || a.length < 7) return null; const cfg = { smp: kind === "bg" ? "air" : FSK[int(a[0], 0, FSK.length - 1, 0)], acc: FACC[int(a[1], 0, 2, 0)][0],
        res: +oneOf(String(a[2]), FRES, "4"), nsc: +oneOf(String(a[3]), FNSC, "16"), apod: FAPO[int(a[4], 0, 2, 2)][0], purge: a[5] === 1 };
          const ms = int(a[6], 0, 4294967295, 1), m = measure(cfg, ms); m.ms = ms; return m; };
      bg = mk(s.bg, "bg"); sm = bg ? mk(s.sm, "sm") : null; if (!sm && last === "sm") last = bg ? "bg" : ""; if (!bg) last = "";
      recs = (Array.isArray(s.recs) ? s.recs.slice(-30) : []).filter((r) => Array.isArray(r) && r.length >= 11).map((r) => [int(r[0], 0, FSK.length - 1, 0), int(r[1], 0, 2, 0),
        +oneOf(String(r[2]), FRES, "4"), +oneOf(String(r[3]), FNSC, "16"), int(r[4], 0, 2, 2), r[5] === 1 ? 1 : 0, int(r[6], 0, 1e6, 0), num(r[7], -1, 5000, -1), num(r[8], -1, 500, -1),
        num(r[9], 0, 10, 0), num(r[10], 0, 10, 0)]);
      scan = null; derive(); place(); doLive(); setChart();
    },
    dispose() { X.ui(""); },
  };
  return I;
};

/* ======================= ¹H ЦСР-ийн загвар (nmr, id): мультиплет → FID (комплекс) → FFT ======================= */
const NN = 16384, NCAR = 6, NSW = 14, NI0 = NN / 2; // цэг, тээгч (ppm), спектрийн өргөн (ppm): −1 … 13 ppm
const nppm = (i) => NCAR + (i - NI0) * NSW / NN, nidx = (ppm) => clamp(Math.round((ppm - NCAR) * NN / NSW + NI0), 0, NN - 1);
const MULT = ["s", "d", "t", "q", "квинт", "секст", "септ", "окт", "нонет"];
const multName = (cp) => !cp.length ? "s (дан)" : cp.length === 1 ?
  (["s", "d (хос)", "t (гурвалсан)", "q (дөрвөлсөн)", "квинтет", "секстет", "септет", "октет", "нонет"][cp[0][1]] || "m") : cp.map((c) => MULT[c[1]] || "m").join("");
const SOLV = { cdcl3: { n: "CDCl₃", l: [[7.26, 0.12, 0]] }, dmso: { n: "DMSO-d₆", l: [[2.50, 0.15, 0], [3.33, 0.3, 6]] } };
const ENVC = ["#e11d48", "#2563eb", "#16a34a", "#d97706", "#7c3aed", "#0891b2", "#db2777", "#65a30d"];
const SIG600 = 0.035; // 600 МГц, 1 скан: 1H дан оргилын SNR ≈ 1000 (сургалтын); мэдрэмж ∝ B₀^1.5
// env: [[δ, nH, [[J (Гц), хөршийн H-ийн тоо, хөрш орчны индекс?]], нэмэлт өргөн (Гц), тайлбар, ...]]
function nmrLines(env, mhz, lw0, solv) {
  const out = [];
  env.forEach((e, ei) => {
    const d = e[0], nH = e[1], cp = e[2]; let ls = [[0, 1]];
    for (const [J, n] of cp) { const nx = []; for (const [o, w] of ls) for (let m = 0; m <= n; m++) nx.push([o + (m - n / 2) * J, w * BIN[n][m]]); ls = nx; }
    const pc = cp.find((c) => c[2] != null && env[c[2]]); let roof = 0, dir = 0;
    if (pc) { const dn = (env[pc[2]][0] - d) * mhz; dir = Math.sign(dn); roof = clamp(pc[0] / Math.max(1e-6, Math.abs(dn)), 0, 1) * 0.8; } // 2-р эрэмбийн «дээвэр» (Δν/J бага үед)
    const span = ls.reduce((a, l) => Math.max(a, Math.abs(l[0])), 0) || 1; let ws = 0;
    const w = ls.map(([o, q]) => { const f = q * Math.max(0.05, 1 + roof * dir * o / span); ws += f; return f; });
    ls.forEach(([o], i) => out.push({ ppm: d + o / mhz, I: nH * w[i] / ws, lw: lw0 + (e[3] || 0), e: ei }));
  });
  out.push({ ppm: 0, I: 0.5, lw: lw0, e: -1 }); for (const [d, I, x] of (SOLV[solv] || SOLV.cdcl3).l) out.push({ ppm: d, I, lw: lw0 + x, e: -2 });
  return out;
}
// FID: s(t) = sin θ · Σ I·e^{i2πft}·e^{−π·lw·t} + шуугиан/√N (фазор давталтаар — тригонометргүй)
function nmrAcq(lines, mhz, ang, ns, nseed, fr, fi) {
  const SW = NSW * mhz, dt = 1 / SW, sa = Math.sin(ang * D2R); fr.fill(0); fi.fill(0);
  for (const l of lines) {
    const f = (l.ppm - NCAR) * mhz, dec = Math.exp(-Math.PI * l.lw * dt), p = TAU * f * dt, cr = Math.cos(p) * dec, ci = Math.sin(p) * dec, stop = 1e-6 * l.I;
    let zr = l.I * sa, zi = 0;
    for (let j = 0; j < NN; j++) { fr[j] += zr; fi[j] += zi; const t = zr * cr - zi * ci; zi = zr * ci + zi * cr; zr = t; if ((j & 63) === 0 && Math.abs(zr) + Math.abs(zi) < stop) break; }
  }
  const r = rng(nseed), sg = SIG600 * Math.sqrt(600 / mhz) / Math.sqrt(ns); for (let j = 0; j < NN; j++) { fr[j] += sg * r.g(); fi[j] += sg * r.g(); }
}
function nmrFT(fr, fi, mhz, re, im, sp) {
  for (let j = 0; j < NN; j++) { re[j] = fr[j]; im[j] = fi[j]; } re[0] *= 0.5; im[0] *= 0.5; fft(re, im);
  const k2 = 2 / (NSW * mhz); for (let i = 0; i < NN; i++) sp[i] = re[(i + NI0) % NN] * k2;
}
// Интегралын бүлэг (давхцсан мультиплетийг нэгтгэнэ) + хэмжсэн интеграл (H-ийн нийлбэрт хэвийнжүүлсэн)
function nmrGroups(env, mhz, lw0, solv, sp) {
  const L = nmrLines(env, mhz, lw0, solv), gs = [];
  env.forEach((e, ei) => { const ls = L.filter((l) => l.e === ei), pad = (5 * (lw0 + (e[3] || 0)) + 3) / mhz;
    gs.push({ lo: Math.min(...ls.map((l) => l.ppm)) - pad, hi: Math.max(...ls.map((l) => l.ppm)) + pad, es: [ei] }); });
  gs.sort((a, b) => a.lo - b.lo); const m = [];
  for (const g of gs) { const p = m[m.length - 1]; if (p && g.lo <= p.hi) { p.hi = Math.max(p.hi, g.hi); p.es.push(...g.es); } else m.push({ lo: g.lo, hi: g.hi, es: g.es.slice() }); }
  const dHz = NSW * mhz / NN; let tot = 0;
  for (const g of m) { let s = 0; if (sp) for (let i = nidx(g.lo); i <= nidx(g.hi); i++) s += sp[i] * dHz; g.raw = s; g.H = g.es.reduce((a, ei) => a + env[ei][1], 0); tot += s; }
  const nH = env.reduce((a, e) => a + e[1], 0); for (const g of m) g.v = tot > 0 ? g.raw * nH / tot : NaN;
  return m;
}
// Спектр (урвуу ppm тэнхлэг) + интегралын муруй + бүлгийн тоо + сонгосон мультиплетийн томруулга (Гц)
function drawNMR(c, x0, y0, w, h, o) {
  const sp = o.sp, xr = o.xr || [12.8, -0.6], i0 = nidx(Math.min(...xr)), i1 = nidx(Math.max(...xr)); let mx = 1e-9; if (sp) for (let i = i0; i <= i1; i++) mx = Math.max(mx, sp[i]);
  const A = axes(c, x0, y0, w, h, { s: o.s, dark: o.dark, xr, yr: [-0.17 * mx, 1.32 * mx], xl: "Химийн шилжилт δ, ppm (TMS = 0)", noYt: true, title: o.title, sub: o.sub });
  if (!sp) { hint(c, A, o.empty || "Спектр алга", o.empty2); return A; }
  trace(c, A, nppm(0), NSW / NN, sp, i0, i1 + 1, o.dark ? "#7dd3fc" : "#1d4ed8", 1.3);
  const gs = o.groups || [];
  if (o.integ && gs.length) {
    const tot = gs.reduce((a, g) => a + Math.max(0, g.raw), 0) || 1; let cum = 0; c.save(); c.beginPath(); c.rect(A.px, A.py, A.pw, A.ph); c.clip();
    c.strokeStyle = "#16a34a"; c.lineWidth = 1.6 * A.s; c.beginPath(); c.moveTo(A.PX(xr[0]), A.PY(0.02 * mx));
    const dHz = NSW * (o.mhz || 300) / NN, sorted = gs.slice().sort((a, b) => b.hi - a.hi);
    for (const g of sorted) { c.lineTo(A.PX(g.hi), A.PY(0.02 * mx + 1.2 * mx * cum / tot)); for (let i = nidx(g.hi); i >= nidx(g.lo); i -= 2) { cum += (sp[i] + (sp[i - 1] || 0)) * dHz;
      c.lineTo(A.PX(nppm(i)), A.PY(0.02 * mx + 1.2 * mx * cum / tot)); } }
    c.lineTo(A.PX(xr[1]), A.PY(0.02 * mx + 1.2 * mx * cum / tot)); c.stroke(); c.restore();
    c.save(); c.font = F(11.5 * A.s, 800); c.textAlign = "center"; c.fillStyle = "#16a34a"; const lastX = [-1e9, -1e9, -1e9];
    for (const g of gs.slice().sort((a, b) => A.PX((a.lo + a.hi) / 2) - A.PX((b.lo + b.hi) / 2))) { const X = A.PX((g.lo + g.hi) / 2), t = nf(g.v, 2); const wd = c.measureText(t).width + 4 * A.s;
      let row = lastX.findIndex((lx) => X - lx >= wd); if (row < 0) row = 2; lastX[row] = X; c.fillText(t, X, A.PY(-0.06 * mx) + (row - 1) * 11 * A.s); }
    c.restore();
  }
  const lb = []; gs.forEach((g, k) => { let im = nidx(g.lo); for (let i = nidx(g.lo); i <= nidx(g.hi); i++) if (sp[i] > sp[im]) im = i;
    lb.push({ x: nppm(im), y: sp[im], t: o.letters ? o.letters(g) : String.fromCharCode(97 + k), c: o.col ? o.col(g) : "#e11d48" }); });
  lb.push({ x: 0, y: 0.04 * mx, t: "TMS", c: A.th.tick }); for (const [x, t] of o.marks || []) lb.push({ x, y: sp[nidx(x)], t, c: A.th.tick }); tags(c, A, lb, false);
  if (o.zoom) { // мультиплетийн томруулга
    const z = o.zoom, zw = A.pw * 0.32, zh = A.ph * 0.4, zx = A.px + 4 * A.s, zy = A.py + 4 * A.s, span = z.hz, cHz = z.ppm * z.mhz;
    c.save(); c.fillStyle = A.th.bg; c.globalAlpha = 0.94; c.fillRect(zx, zy, zw, zh); c.globalAlpha = 1; c.strokeStyle = A.th.frame; c.strokeRect(zx, zy, zw, zh);
    const ia = nidx((cHz + span) / z.mhz), ib = nidx((cHz - span) / z.mhz); let zm = 1e-9; for (let i = ib; i <= ia; i++) zm = Math.max(zm, sp[i]);
    c.beginPath(); c.rect(zx, zy, zw, zh); c.clip(); c.strokeStyle = z.col || "#e11d48"; c.lineWidth = 1.6 * A.s; c.beginPath();
    for (let i = ia; i >= ib; i--) { const X = zx + (cHz + span - nppm(i) * z.mhz) / (2 * span) * zw, Y = zy + zh - 6 * A.s - sp[i] / zm * (zh - 22 * A.s); i === ia ? c.moveTo(X, Y) : c.lineTo(X, Y); }
    c.stroke(); txt(c, z.t, zx + 6 * A.s, zy + 9 * A.s, { f: F(11 * A.s, 800), c: A.th.txt }); txt(c, `±${nf(span, 0)} Гц`, zx + zw - 6 * A.s, zy + 9 * A.s, { f: F(10 * A.s, 700), c: A.th.tick, a: "right" });
    c.restore();
  }
  return A;
}

/* ======================= nmr — ¹H ЦСР: соронз, импульс, FID, FFT, химийн шилжилт, интеграл, n+1, J ======================= */
// env: [δ, nH, [[J, n, хөрш]], нэмэлт өргөн, тайлбар, H-тэй хүнд атомын индекс (3D өнгө)] — CDCl₃, лавлах утгад ойролцоо (сургалтын)
const NREF = [
  { id: "etoh", n: "Этанол", smi: "CCO", env: [[1.22, 3, [[7.0, 2, 1]], 0, "CH₃", [0]], [3.69, 2, [[7.0, 3, 0]], 0, "CH₂–O", [1]], [2.61, 1, [], 5, "O–H (солилцоо)", [2]]] },
  { id: "etac", n: "Этил ацетат", smi: "CC(=O)OCC", env: [[2.05, 3, [], 0, "CH₃–C=O", [0]], [4.12, 2, [[7.1, 3, 2]], 0, "O–CH₂", [4]], [1.26, 3, [[7.1, 2, 1]], 0, "CH₃ (этил)", [5]]] },
  { id: "ipa", n: "Пропан-2-ол", smi: "CC(O)C", env: [[1.20, 6, [[6.1, 1, 1]], 0, "2 × CH₃", [0, 3]], [4.01, 1, [[6.1, 6, 0]], 0, "CH–O", [1]], [2.16, 1, [], 5, "O–H (солилцоо)", [2]]] },
  { id: "tol", n: "Толуол", smi: "CC1=CC=CC=C1", env: [[2.36, 3, [], 0, "Ar–CH₃", [0]], [7.17, 2, [[7.6, 1, 2]], 0, "орто-H", [2, 6]], [7.26, 2, [[7.6, 2, 1]], 0, "мета-H", [3, 5]],
    [7.15, 1, [[7.5, 2, 2]], 0, "пара-H", [4]]] },
  { id: "acal", n: "Ацетальдегид", smi: "CC=O", env: [[2.20, 3, [[2.9, 1, 1]], 0, "CH₃", [0]], [9.79, 1, [[2.9, 3, 0]], 0, "CHO", [1]]] },
  { id: "brp", n: "1-Бромпропан", smi: "CCCBr", env: [[1.03, 3, [[7.4, 2, 1]], 0, "CH₃", [0]], [1.89, 2, [[7.0, 5, 0]], 0, "CH₂ (дунд)", [1]], [3.39, 2, [[6.8, 2, 1]], 0, "CH₂–Br", [2]]] },
];
const NPOOL = [
  { id: "mek", n: "Бутан-2-он", smi: "CC(=O)CC", env: [[2.14, 3, [], 0, "CH₃–C=O", [0]], [2.44, 2, [[7.3, 3, 2]], 0, "CH₂–C=O", [3]], [1.06, 3, [[7.3, 2, 1]], 0, "CH₃", [4]]] },
  { id: "acoh", n: "Уксусны хүчил", smi: "CC(=O)O", env: [[2.10, 3, [], 0, "CH₃", [0]], [11.42, 1, [], 8, "COOH", [3]]] },
  { id: "dee", n: "Диэтил эфир", smi: "CCOCC", env: [[1.21, 6, [[7.0, 2, 1]], 0, "2 × CH₃", [0, 4]], [3.48, 4, [[7.0, 3, 0]], 0, "2 × O–CH₂", [1, 3]]] },
  { id: "mtbe", n: "Метил трет-бутил эфир", smi: "COC(C)(C)C", env: [[3.22, 3, [], 0, "O–CH₃", [0]], [1.19, 9, [], 0, "C(CH₃)₃", [3, 4, 5]]] },
  { id: "pxy", n: "1,4-Диметилбензол", smi: "CC1=CC=C(C)C=C1", env: [[2.30, 6, [], 0, "2 × Ar–CH₃", [0, 5]], [7.05, 4, [], 0, "4 × Ar–H", [2, 3, 6, 7]]] },
  { id: "etbr", n: "Бромэтан", smi: "CCBr", env: [[1.67, 3, [[7.3, 2, 1]], 0, "CH₃", [0]], [3.43, 2, [[7.3, 3, 0]], 0, "CH₂–Br", [1]]] },
  { id: "mepr", n: "Метил пропаноат", smi: "CCC(=O)OC", env: [[1.14, 3, [[7.6, 2, 1]], 0, "CH₃", [0]], [2.32, 2, [[7.6, 3, 0]], 0, "CH₂–C=O", [1]], [3.67, 3, [], 0, "O–CH₃", [5]]] },
];
const NANS = NPOOL.map((c) => [c.id, c.n, c.smi]).concat([["buac", "Бутаны хүчил", "CCCC(=O)O"], ["etac", "Этил ацетат", "CC(=O)OCC"], ["buoh", "Бутан-1-ол", "CCCCO"],
  ["tbuoh", "2-Метилпропан-2-ол", "CC(C)(C)O"], ["bual", "Бутаналь", "CCCC=O"], ["etbz", "Этилбензол", "CCC1=CC=CC=C1"], ["peoh", "Пентан-1-ол", "CCCCCO"], ["mefo", "Метил формиат", "COC=O"]])
  .sort((a, b) => mol(a[2]).f.localeCompare(mol(b[2]).f) || a[1].localeCompare(b[1]));

M.nmr = (X) => {
  const P = X.p, SK = NREF.map((c) => c.id).concat(["uA", "uB"]), MHZ = ["60", "100", "300", "600"], PUL = 0.2, FIDT = 0.7;
  const fr = new Float32Array(NN), fi = new Float32Array(NN), re = new Float64Array(NN), im = new Float64Array(NN), sp = new Float32Array(NN);
  let seed = newSeed(), mc = 0, U2 = [0, 1], ins = false, ia = -1, acq = null, ftd = false, intd = false, sel = -1, solved = 0, w2 = [0, 0], recs = [], angs = [], flds = [], intE = NaN;
  let anim = -1, groups = [], dirty = true;
  const si = () => Math.max(0, SK.indexOf(P.smp)), cmpOf = (i) => i < 6 ? NREF[i] : NPOOL[U2[i - 6]], known = (i) => i < 6 || ((solved >> (i - 6)) & 1);
  const lbl = (i) => i < 6 ? cmpOf(i).n : `Үл мэдэгдэх ${i === 6 ? "А" : "Б"}` + (known(i) ? ` — ${cmpOf(i).n}` : "");
  const lw0 = (shim) => shim === "poor" ? 3.0 : 0.6;
  function pickU() { const a = shuffle(NPOOL.map((_, k) => k), rng(seed ^ 0x3c6ef372)); U2 = a.slice(0, 2); }

  /* ---- 3D: хэт дамжуулагч соронз, дээжийн хоолой, консол, Блохын бөмбөрцөг, молекул, монитор ---- */
  const MX = -4.4, MZ = -1.1, TIN = 3.0, TOUT = 4.6;
  for (let k = 0; k < 3; k++) { const a = k * TAU / 3 + 0.5; X.add(X.cyl(0.07, 0.07, 0.95, "#64748b", { m: 0.6 }), MX + Math.cos(a) * 0.85, 0, MZ + Math.sin(a) * 0.85); }
  const mag = X.add(X.cyl(1.25, 1.25, 2.6, "#cbd5e1", { m: 0.55, r: 0.3 }), MX, 0.9, MZ); X.tag(mag, "Хэт дамжуулагч соронз: NbTi ороомог шингэн He-д (4.2 K), гадна талд шингэн N₂ — B₀ тогтмол");
  X.add(X.cyl(1.28, 1.28, 0.12, "#94a3b8", { m: 0.6 }), MX, 3.45, MZ); X.add(X.cyl(0.32, 0.38, 0.95, "#e2e8f0", { m: 0.4 }), MX, 3.5, MZ);
  [[-0.75, 0], [0.75, 0], [0, 0.75]].forEach(([dx, dz]) => X.add(X.cyl(0.07, 0.07, 0.42, "#94a3b8", { m: 0.7 }), MX + dx, 3.5, MZ + dz));
  X.add(X.text("B₀", { w: 0.6, size: 90, color: "#1e40af" }), MX, 2.2, MZ + 1.27);
  const tube = new T.Group(); tube.position.set(MX, TOUT, MZ); X.g.add(tube);
  const tg = X.cyl(0.05, 0.05, 1.8, X.glass()); tg.renderOrder = 2; tube.add(tg);
  const tl = X.cyl(0.04, 0.04, 0.4, "#bfdbfe", { op: 0.8 }); tl.position.y = 0.02; tube.add(tl);
  const spn = X.cyl(0.1, 0.1, 0.28, "#2563eb", { r: 0.4 }); spn.position.y = 1.5; tube.add(spn); X.tag(tube, "ЦСР-ийн 5 мм хоолой (CDCl₃ + TMS) ба эргүүлэгч (spinner)");
  const con = X.device({ w: 2.3, h: 1.3, d: 1.4, screen: { w: 1.9, h: 0.62, y: 0.92, px: 380 }, label: "ЦСР консол", labelY: 0.3 }); X.add(con.g, -1.3, 0, -1.4);
  X.tag(con.g, "Консол: RF дамжуулагч (B₁ импульс), хүлээн авагч, ADC (квадратурын илрүүлэлт)");
  X.add(X.cyl(0.03, 0.03, 1.1, "#94a3b8", { m: 0.8 }), -1.3, 1.3, -1.4);
  const BL = new T.Group(); BL.position.set(-1.3, 3.15, -1.4); X.g.add(BL); X.tag(BL, "Блохын вектор M (эргэх системд): импульс θ-аар хазайлгаж, прецесс, T₂* унтралт, T₁ сэргэлт");
  const ringM = own(X, "#94a3b8", { op: 0.55 });
  for (const [rx, ry] of [[Math.PI / 2, 0], [0, 0], [0, Math.PI / 2]]) { const r = new T.Mesh(new T.TorusGeometry(0.7, 0.008, 6, 64), ringM); r.rotation.set(rx, ry, 0); BL.add(r); }
  const zax = X.cyl(0.012, 0.012, 1.5, "#2563eb"); zax.position.y = -0.75; BL.add(zax);
  const arrM = own(X, "#e11d48", { r: 0.35, e: "#7f1d1d", ei: 0.4 }), arr = new T.Group(); BL.add(arr);
  const shaft = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 1, 12), arrM); shaft.position.y = 0.5; arr.add(shaft);
  const head = new T.Mesh(new T.ConeGeometry(0.075, 0.18, 16), arrM); head.position.y = 1.0; arr.add(head);
  const trailN = LOW() ? 24 : 48, trail = new T.InstancedMesh(new T.SphereGeometry(1, 6, 4), new T.MeshBasicMaterial({ color: X.col("#f472b6"), toneMapped: false }), trailN);
  trail.frustumCulled = false; BL.add(trail); for (let i = 0; i < trailN; i++) hide(trail, i); U(trail); let tri = 0;
  X.add(X.cyl(0.5, 0.55, 0.08, "#334155", { m: 0.4 }), 0.4, 0, 1.5); X.add(X.cyl(0.03, 0.03, 1.2, "#94a3b8", { m: 0.8 }), 0.4, 0.08, 1.5);
  const mv = molView(X, { s: 0.5 }); mv.g.position.set(0.4, 2.05, 1.5); X.tag(mv.g, "Молекул: H атомын өнгө = спектрийн мультиплетийн өнгө (ижил орчин)");
  const qm = X.text("?", { w: 1.1, size: 150, color: "#f59e0b" }); qm.position.set(0.4, 2.05, 1.5); X.g.add(qm); const mlab = X.label("", [0.4, 3.3, 1.5]);
  const mon = X.monitor({ w: 5.0, h: 3.1 }); X.add(mon.g, 3.7, 0, -1.4, -0.32); X.tag(mon.g, "Компьютер — FID ба ¹H ЦСР спектр (дарж томруулна)");
  X.label("Соронз B₀", [MX, 4.0, MZ + 1.0]); X.label("Блохын вектор M", [-1.3, 4.15, -1.4]);
  const ui = uiPanel(X, 250, "¹H ЦСР спектр");

  function env() { return cmpOf(si()).env; }
  function acqEnv() { return acq ? cmpOf(acq.si).env : null; }
  function selS() {
    const i = si(), c = cmpOf(i), kn = known(i); mv.show(kn ? c.smi : null); mv.g.visible = kn; qm.visible = !kn;
    if (kn) { const m = mol(c.smi); mv.color((k, a) => { if (a.el !== "H") return null; const e = c.env.findIndex((q) => (q[5] || []).includes(a.p)); return e >= 0 ? ENVC[e % ENVC.length] : "#f1f5f9"; }); }
    const f = mol(c.smi); mlab.set(kn ? `${c.n} · ${f.f}` : `${lbl(i)} · ${f.f} · ханаагүйн зэрэг ${nf(f.dbe, 0)}`); dirty = true;
  }
  function eject() { if (ins) { ins = false; ia = -1; } acq = null; ftd = intd = false; sel = -1; groups = []; X.plotClear(); dirty = true; }
  function acquire() {
    if (!ins || ia >= 0) return X.note("Эхлээд дээжийг соронзонд оруулна уу («Дээж оруулах»)", true); if (anim >= 0) return;
    acq = { si: si(), mhz: +P.mhz, ang: +P.ang, ns: +P.ns, shim: P.shim, nseed: (seed ^ Math.imul(++mc, 0x27d4eb2f)) >>> 0 };
    nmrAcq(nmrLines(cmpOf(acq.si).env, acq.mhz, lw0(acq.shim), "cdcl3"), acq.mhz, acq.ang, acq.ns, acq.nseed, fr, fi);
    ftd = intd = false; sel = -1; groups = []; anim = 0; if (!angs.includes(acq.ang)) { angs.push(acq.ang); if (angs.length > 8) angs.shift(); }
    X.step(1); if (Math.abs(acq.ang - 180) < 8) X.note("θ ≈ 180°: M −z руу эргэж хөндлөн бүрэлдэхүүнгүй — FID бараг тэг", true);
  }
  function fidPlot(frac = 1) { if (!acq) return X.plotClear(); const n = Math.floor(600 * frac), dt = 1 / (NSW * acq.mhz); let mx = 1e-9; for (let j = 0; j < 600; j++) mx = Math.max(mx, Math.abs(fr[j]));
    const pts = []; for (let j = 0; j < n; j++) pts.push([+(j * dt * 1000).toFixed(3), +(fr[j] / mx).toFixed(4)]); X.plotSet(0, pts); }
  function doFT() {
    if (!acq || anim >= 0) return X.note("Эхлээд «Импульс → FID»-ээр дохио бичнэ үү", true);
    nmrFT(fr, fi, acq.mhz, re, im, sp); groups = nmrGroups(acqEnv(), acq.mhz, lw0(acq.shim), "cdcl3", sp); ftd = true; dirty = true; X.step(2);
    const key = acq.si * 1000 + acq.mhz; if (!flds.includes(key)) { flds.push(key); if (flds.length > 24) flds.shift(); }
    if (new Set(flds.filter((k) => Math.floor(k / 1000) === acq.si).map((k) => k % 1000)).size >= 2) X.step(4);
  }
  function integ() {
    if (!ftd) return X.note("Эхлээд Фурье хувиргалт хийнэ үү", true);
    intd = true; dirty = true; let e = 0; for (const g of groups) e = Math.max(e, Math.abs(g.v - g.H) / g.H); if (acq.si < 6) intE = e; X.step(3);
    X.note(`Интеграл (нийт ${acqEnv().reduce((a, q) => a + q[1], 0)} H-д хэвийнжүүлсэн): ` + groups.slice().sort((a, b) => b.hi - a.hi).map((g) => nf(g.v, 2)).join(" : "));
  }
  function peakInfo(e) {
    const E = acqEnv()[e], lw = lw0(acq.shim) + (E[3] || 0), Js = E[2].map((c) => c[0]), res = !Js.length || lw < 0.6 * Math.min(...Js);
    const ls = nmrLines(acqEnv(), acq.mhz, lw0(acq.shim), "cdcl3").filter((l) => l.e === e), lo = Math.min(...ls.map((l) => l.ppm)) - 2 * lw / acq.mhz, hi = Math.max(...ls.map((l) => l.ppm)) + 2 * lw / acq.mhz;
    let s = 0, sw = 0; for (let i = nidx(lo); i <= nidx(hi); i++) { const v = Math.max(0, sp[i]); s += v * nppm(i); sw += v; }
    const g = groups.find((q) => q.es.includes(e)), dHz = NSW * acq.mhz / NN, span = (hi - lo) * acq.mhz / 2 + 3 * lw;
    return { d: sw > 0 ? s / sw : E[0], mult: res ? multName(E[2]) : "өргөн (ялгагдахгүй)", J: res && Js.length ? Math.round(Js[0] / dHz) * dHz : NaN, g, lw, span: Math.max(span, 6), share: g && g.es.length > 1 };
  }
  function pick() {
    if (!ftd) return X.note("Эхлээд Фурье хувиргалт хийнэ үү", true);
    const E = acqEnv(); sel = (sel + 1) % E.length; const q = peakInfo(sel), kn = known(acq.si);
    X.row([lbl(acq.si), nf(q.d, 2), q.mult, Number.isFinite(q.J) ? nf(q.J, 1) : "—", intd && q.g ? nf(q.g.v, 2) + (q.share ? " (бүлэг)" : "") : "—", kn ? E[sel][4] : "?", `${acq.mhz} МГц`]);
    recs.push([acq.si, sel, acq.mhz]); if (recs.length > 40) recs.shift(); dirty = true;
    if (recs.filter((r) => r[0] < 6).length >= 3) X.step(3);
  }
  function answer() {
    const i = si(); if (i < 6) return X.note("Энэ бол лавлах дээж. «Үл мэдэгдэх А/Б»-г сонгоно уу", true);
    if (!ftd || acq.si !== i) return X.note("Энэ дээжийн спектрийг эхлээд бичиж (FID → FFT) шинжилнэ үү", true);
    const b = 1 << (i - 6); if (solved & b) return X.note("Аль хэдийн тогтоосон");
    const c = cmpOf(i), a = NANS.find((q) => q[0] === P.ans) || NANS[0];
    if (a[0] === c.id) { solved |= b; X.note(`✓ Зөв! ${lbl(i)} — ${c.n}`); X.step(5); selS(); X.row([lbl(i), "—", "—", "—", "—", "бүтэц ✓", ""]); }
    else { w2[i - 6]++; const fa = mol(a[2]).f, fu = mol(c.smi).f;
      X.note(fa !== fu ? `✗ Томьёо таарахгүй: ${a[1]} — ${fa}, дээж — ${fu}` : `✗ ${a[1]} (${fa}) томьёо таарч байна, гэхдээ протоны орчны тоо, δ, салаалал таарахгүй`, true); }
  }
  function summary() {
    const fid = flds.length > 0, a90 = angs.some((a) => Math.abs(a - 90) <= 10), nr = recs.filter((r) => r[0] < 6), nc = new Set(nr.map((r) => r[0])).size;
    const fld = [...new Set(flds.map((k) => Math.floor(k / 1000)))].some((s0) => new Set(flds.filter((k) => Math.floor(k / 1000) === s0)).size >= 2);
    const items = [[fid, fid ? 10 : 0, 10, "Дээжийг оруулж импульс өгөөд FID → Фурье хувиргалтаар спектр гаргасан"],
      [a90 && angs.length >= 2, (a90 ? 5 : 0) + (angs.length >= 2 ? 5 : 0), 10, `Импульсийн өнцөг: ${angs.length ? angs.join("°, ") + "°" : "—"} (90° — хамгийн их дохио, ≥ 2 өнцөг харьцуулах)`],
      [nr.length >= 5 && nc >= 2, Math.min(20, nr.length * 2 + (nc >= 2 ? 10 : 0)), 20, `Лавлах нэгдлийн мультиплет бүртгэсэн: ${nr.length} (≥ 5), нэгдэл ${nc} (≥ 2) — δ, n+1, J, интеграл`],
      [intE <= 0.1, Number.isFinite(intE) ? (intE <= 0.1 ? 10 : intE <= 0.2 ? 5 : 0) : 0, 10, `Интегралын харьцаа: ${Number.isFinite(intE) ? "хамгийн их зөрүү " + nf(intE * 100, 1) + " % (≤ 10 %)" : "интегралчлаагүй"}`],
      [fld, fld ? 10 : 0, 10, "Нэг дээжийг ≥ 2 талбайд (МГц) хэмжиж J (Гц) тогтмол, мультиплет ppm-ээр нарийсахыг харьцуулсан"]];
    for (let k = 0; k < 2; k++) { const ok = !!((solved >> k) & 1);
      items.push([ok, ok ? Math.max(10, 20 - 5 * w2[k]) : 0, 20, `Үл мэдэгдэх ${k ? "Б" : "А"} (${mol(NPOOL[U2[k]].smi).f}): ${ok ? NPOOL[U2[k]].n : "тогтоогоогүй"}${w2[k] ? `, буруу ${w2[k]}` : ""}`]); }
    const v = verdict("¹H ЦСР-ийн дүгнэлт", items, "<small>Спектр — FID-ийн жинхэнэ FFT (16 384 цэг); δ, J нь CDCl₃-ийн лавлах утгад ойролцоо, мэдрэмж ба шуугиан — сургалтын утга.</small>");
    X.result(v.html); X.step(5); return v.sc;
  }
  function drawFID(c, x0, y0, w, h, s, dark) {
    const T2 = acq ? 1 / (Math.PI * lw0(acq.shim)) : 0.5, tmax = acq ? Math.min(NN / (NSW * acq.mhz), 5 * T2) : 1;
    const A = axes(c, x0, y0, w, h, { s, dark, xr: [0, tmax], yr: [-1.1, 1.1], xl: "Хугацаа t, с", yl: "Re", title: "FID — чөлөөт индукцийн унтралт", sub: acq ? `T₂* ≈ ${nf(T2 * 1000, 0)} мс` : "" });
    if (!acq) return hint(c, A, "«Импульс → FID» дарна уу");
    const n = Math.min(NN, Math.round(tmax * NSW * acq.mhz)), frac = anim >= 0 ? clamp((anim - PUL) / FIDT, 0, 1) : 1; let mx = 1e-9; for (let j = 0; j < 400; j++) mx = Math.max(mx, Math.abs(fr[j]));
    trace(c, A, 0, 1 / (NSW * acq.mhz), fr, 0, Math.floor(n * frac), dark ? "#f472b6" : "#db2777", 1.1, 1 / mx);
  }
  function specOpts(s, dark) {
    const i = acq ? acq.si : si(), kn = known(i), z = sel >= 0 && ftd ? peakInfo(sel) : null;
    return { sp: ftd ? sp : null, s, dark, mhz: acq ? acq.mhz : 300, title: `¹H ЦСР — ${lbl(i)}`, sub: acq ? `${acq.mhz} МГц · θ = ${acq.ang}° · N = ${acq.ns}` : "сургалтын спектр", integ: intd, groups,
      empty: acq ? "«Фурье хувиргалт» дарна уу" : "Дээж оруулж импульс өгнө үү", col: (g) => kn ? ENVC[g.es[0] % ENVC.length] : "#e11d48",
      letters: (g) => g.es.map((e) => String.fromCharCode(97 + e)).join(""),
      zoom: z ? { ppm: z.d, mhz: acq.mhz, hz: z.span, col: kn ? ENVC[sel % ENVC.length] : "#e11d48",
        t: `${String.fromCharCode(97 + sel)}: δ ${nf(z.d, 2)} · ${z.mult.split(" ")[0]}${Number.isFinite(z.J) ? ` · J ${nf(z.J, 1)} Гц` : ""}` } : null };
  }
  function draw() {
    if (!dirty) return; dirty = false;
    const c = mon.ctx, h1 = mon.H * 0.34; drawFID(c, 0, 0, mon.W, h1, 1.8, true); drawNMR(c, 0, h1, mon.W, mon.H - h1, specOpts(1.8, true)); mon.refresh();
    ui.draw((cx, w, h) => drawNMR(cx, 0, 0, w, h, specOpts(0.72, false)));
    const i = si(), f = mol(cmpOf(i).smi);
    ui.info(`${esc(lbl(i))}: <b>${f.f}</b>, ханаагүйн зэрэг ${nf(f.dbe, 0)}. ` +
      (ftd ? (intd ? "Интеграл — ногоон тоо (H)." : "«Интеграл» дарж протоны харьцааг ол.") + " «Оргил сонгох» — мультиплет бүрийн δ, n+1, J." : "Дээжийг оруулж → импульс → FFT."));
    con.scr.set([`${P.mhz} МГц · B₀ ${nf(+P.mhz / 42.577, 2)} Тл`, anim >= 0 ? (anim < PUL ? "RF ИМПУЛЬС" : "FID бичиж байна…") : ins ? "LOCK ✓ SHIM ✓" : "Дээж алга", `θ ${P.ang}° · N ${P.ns}`]);
  }
  function setM(x, y, z) { const L0 = Math.hypot(x, y, z) || 1e-4; _a.set(x / L0, y / L0, z / L0); arr.quaternion.setFromUnitVectors(UPV, _a); arr.scale.set(1, L0 * 0.7, 1); }
  const g10 = gate(10);
  const I = {
    title: "¹H ЦСР спектроскопи: соронз, радио импульс, FID, Фурье хувиргалт, химийн шилжилт, интеграл, n+1 салаалал",
    goal: "ЦСР багажийн зарчмыг (B₀, Ларморын давтамж, θ импульс, <b>чөлөөт индукцийн унтралт</b>, FFT) туршиж, лавлах нэгдлийн ¹H спектрээс <b>химийн шилжилт δ</b>, <b>интеграл</b>, " +
      "<b>n+1 салаалал</b>, J тогтмолыг хэмжих; томьёо нь өгөгдсөн <b>2 үл мэдэгдэх нэгдлийн бүтцийг</b> ижил томьёотой изомеруудаас ялгаж тогтоох.",
    kit: ["ЦСР спектрометр 60–600 МГц (хэт дамжуулагч соронз, ¹H дээж барьц)", "5 мм ЦСР хоолой, эргүүлэгч", "Уусгагч CDCl₃ + 0.03 % TMS (0 ppm)", "Лавлах нэгдэл 6, үл мэдэгдэх 2 (seed-ээр)",
      "Консол: RF дамжуулагч/хүлээн авагч, квадратурын ADC", "Тооцоо: FID → FFT 16 384 цэг; δ, J — лавлах утгад ойролцоо, мэдрэмж — сургалтын утга"],
    theory: "<p><b>Ларморын давтамж:</b> ν₀ = γB₀/2π; ¹H-д γ/2π = 42.58 МГц/Тл (14.1 Тл → 600 МГц). B₀-д спинүүд ялгаатай энергийн түвшинд хуваагдаж, нийлбэр соронзлол M нь B₀-ийн дагуу.</p>" +
      "<p><b>Импульс:</b> ν₀ давтамжтай B₁ импульс M-ийг θ өнцгөөр хазайлгана; хөндлөн бүрэлдэхүүн ∝ sin θ (90° — хамгийн их, 180° — тэг). M прецесслэж ороомогт <b>FID</b> өдөөнө; " +
      "T₂* хугацаанд унтарна, T₁-ээр M<sub>z</sub> сэргэнэ. FID-ийн <b>Фурье хувиргалт</b> → спектр; оргилын өргөн Δν = 1/(πT₂*) — шимм муу бол өргөсөнө.</p>" +
      "<p><b>Химийн шилжилт</b> δ = (ν − ν<sub>TMS</sub>)/ν₀·10⁶ ppm — талбайгаас үл хамаарна; электрон татагч атом (O, Br, C=O) H-ийг «нүцгэлж» δ-г ихэсгэнэ. " +
      "<b>Интеграл</b> ∝ тухайн орчны H-ийн тоо. <b>n+1 дүрэм:</b> хөрш n ижил H-тэй бол n+1 шугам (Паскалийн гурвалжны эрчим); J (Гц) талбайгаас үл хамаарах тул " +
      "өндөр талбайд мультиплет ppm-ээр нарийсна. Δν/J бага (&lt; 5) үед 2-р эрэмбийн «дээвэр» — дотор шугам өсөнө. O–H хурдан солилцоотой — дан, өргөн.</p>",
    safety: "<b>Хүчтэй соронзон орон:</b> 5 Гс-ийн шугамаас дотогш зүрхний аппараттай хүн орохгүй; төмөр багаж, түлхүүр, банкны карт ойртуулахгүй. Шингэн He, N₂ — хүйтний түлэгдэл, " +
      "битүү өрөөнд хүчилтөрөгчийн дутагдал (quench). CDCl₃ — хортой, татах шүүгээнд; хоолойг хагарахаас болгоомжилж, хаягдлыг галоген уусгагчийн саванд хийнэ.",
    steps: ["Дээжийг сонгож «Дээж оруулах» — хоолой соронзон дунд орж lock, shim хийгдэнэ", "θ = 90° импульс өгч FID бич; өнцгийг (30°, 180°) сольж дохио sin θ-аар өөрчлөгдөхийг шалга",
      "«Фурье хувиргалт» — спектр; TMS (0 ppm)-ээс δ-г унш", "«Интеграл» ба «Оргил сонгох»-оор мультиплет бүрийн δ, n+1, J, H-ийн тоог бүртгэ (≥ 2 лавлах нэгдэл)",
      "Талбайг (60 ↔ 600 МГц) сольж J тогтмол, мультиплет ppm-ээр нарийсч, дээвэр арилахыг харьцуул", "Үл мэдэгдэх А, Б-ийн томьёо ба спектрээс бүтцийг сонгож «Бүтэц шалгах» → «Дүгнэлт»"],
    params: [
      { k: "smp", n: "Дээж", opts: SK.map((k, i) => [k, i < 6 ? `${i + 1}. ${NREF[i].n}` : `Үл мэдэгдэх ${i === 6 ? "А" : "Б"}`]), v: "etoh" },
      { k: "mhz", n: "Спектрометр (ν₀, B₀)", opts: MHZ.map((m) => [m, `${m} МГц (${nf(+m / 42.577, 2)} Тл)`]), v: "300" },
      { k: "ang", n: "Импульсийн өнцөг θ", u: "°", min: 10, max: 180, step: 5, v: 90 },
      { k: "ns", n: "Скан тоо N", opts: [["1", "1"], ["4", "4"], ["16", "16"], ["64", "64"]], v: "4" },
      { k: "shim", n: "Шимм (B₀-ийн жигд байдал)", opts: [["good", "Сайн — 0.6 Гц"], ["poor", "Муу — 3 Гц"]], v: "good" },
      { k: "ans", n: "Бүтцийн таамаг (үл мэдэгдэхэд)", opts: NANS.map((a) => [a[0], `${a[1]} — ${mol(a[2]).f}`]), v: NANS[0][0] },
    ],
    actions: [{ k: "ins", n: "Дээж оруулах", icon: "arrow" }, { k: "pulse", n: "Импульс → FID", icon: "zap", pri: true }, { k: "ft", n: "Фурье хувиргалт", icon: "play" },
      { k: "int", n: "Интеграл", icon: "plus" }, { k: "pk", n: "Оргил сонгох", icon: "tag" }, { k: "ans", n: "Бүтэц шалгах", icon: "search" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "t, мс (FID-ийн эхний 600 цэг)", y: "Re(FID), харьц.", type: "line", series: [{ n: "FID", c: "#db2777" }] },
    cols: ["Дээж", "δ, ppm", "Мультиплет", "J, Гц", "Интеграл, H", "Орчин", "ν₀"],
    view: { pos: [-0.2, 7.0, 14.8], target: [-0.3, 2.0, -0.4] },
    reset() { seed = newSeed(); mc = 0; pickU(); ins = false; ia = -1; acq = null; ftd = intd = false; sel = -1; solved = 0; w2 = [0, 0]; recs = []; angs = []; flds = []; intE = NaN; anim = -1; groups = [];
      X.clearRows(); X.plotClear(); X.result(null); tube.position.y = TOUT; setM(0, 1, 0); selS(); },
    onParam(k) { if (k === "smp") { eject(); selS(); } dirty = true; },
    onAction(k) {
      if (k === "ins") { if (ins && ia < 0) return X.note("Дээж аль хэдийн соронзон дотор байна"); ins = true; ia = 0; X.step(0); }
      else if (k === "pulse") acquire(); else if (k === "ft") doFT(); else if (k === "int") integ(); else if (k === "pk") pick(); else if (k === "ans") answer(); else if (k === "chk") summary();
      dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); mv.tick(dt);
      if (ia >= 0) { ia = Math.min(1, ia + dt / 0.8); tube.position.y = lerp(TOUT, TIN, smooth(ia)); if (ia >= 1) ia = -1; } else tube.position.y = ins ? TIN : TOUT;
      spn.rotation.y += dt * (ins ? 12 : 0);
      if (anim >= 0 && acq) {
        anim += dt; const th = acq.ang * D2R;
        if (anim < PUL) { const a = th * anim / PUL; setM(Math.sin(a), Math.cos(a), 0); }
        else { const tt = anim - PUL, mxy = Math.sin(th) * Math.exp(-tt / 0.22), ph = TAU * 2.2 * tt, mz = 1 - (1 - Math.cos(th)) * Math.exp(-tt / 0.35);
          const x = mxy * Math.cos(ph), z = mxy * Math.sin(ph); setM(x, mz, z); put(trail, tri, x * 0.7, mz * 0.7, z * 0.7, 0.018); tri = (tri + 1) % trailN; U(trail); }
        if ((anim * 10 | 0) !== ((anim - dt) * 10 | 0)) fidPlot(clamp((anim - PUL) / FIDT, 0, 1));
        if (anim >= PUL + FIDT) { anim = -1; setM(0, 1, 0); fidPlot(1); for (let i = 0; i < trailN; i++) hide(trail, i); U(trail); }
        dirty = true;
      }
      if (g10(dt)) draw();
    },
    read() {
      const i = si(), f = mol(cmpOf(i).smi), q = ftd && sel >= 0 ? peakInfo(sel) : null;
      return [["Дээж", lbl(i)], ["Томьёо", `${f.f} · ХЗ ${nf(f.dbe, 0)}`], ["ν₀ / B₀", `${P.mhz} МГц / ${nf(+P.mhz / 42.577, 2)} Тл`], ["Дохио ∝ sin θ", nf(Math.sin(+P.ang * D2R), 3)],
        ["T₂* (шимм)", nf(1000 / (Math.PI * lw0(P.shim)), 0), "мс"], ["Хоолой", ins ? (ia >= 0 ? "орж байна…" : "соронзон дотор") : "гадна"],
        ["Сонгосон оргил", q ? `${String.fromCharCode(97 + sel)}: δ ${nf(q.d, 2)} · ${q.mult.split(" ")[0]}${Number.isFinite(q.J) ? ` · J ${nf(q.J, 1)} Гц` : ""}` : "—"], ["Тогтоосон", `${bits(solved)}/2`]];
    },
    busy: () => anim >= 0 || ia >= 0,
    snap: () => ({ seed, mc, ins: ins ? 1 : 0, acq: acq ? [acq.si, acq.mhz, acq.ang, acq.ns, acq.shim === "poor" ? 1 : 0, acq.nseed] : null, ftd: ftd ? 1 : 0, intd: intd ? 1 : 0, sel, solved, w2,
      recs, angs, flds, intE: Number.isFinite(intE) ? +intE.toFixed(4) : -1 }),
    load(s) {
      if (!s || typeof s !== "object") return; seed = int(s.seed, 1, 4294967295, seed); mc = int(s.mc, 0, 1e6, 0); pickU(); ins = s.ins === 1; ia = -1; anim = -1;
      const a = Array.isArray(s.acq) && s.acq.length >= 6 ? s.acq : null;
      acq = a ? { si: int(a[0], 0, SK.length - 1, 0), mhz: +oneOf(String(a[1]), MHZ, "300"), ang: int(a[2], 10, 180, 90), ns: +oneOf(String(a[3]), ["1", "4", "16", "64"], "4"), shim: a[4] === 1 ? "poor" : "good",
        nseed: int(a[5], 0, 4294967295, 1) } : null;
      ftd = !!acq && s.ftd === 1; intd = ftd && s.intd === 1; solved = int(s.solved, 0, 3, 0); w2 = Array.isArray(s.w2) ? [int(s.w2[0], 0, 99, 0), int(s.w2[1], 0, 99, 0)] : [0, 0];
      recs = (Array.isArray(s.recs) ? s.recs.slice(-40) : []).filter(Array.isArray).map((r) => [int(r[0], 0, SK.length - 1, 0), int(r[1], 0, 7, 0), +oneOf(String(r[2]), MHZ, "300")]);
      angs = (Array.isArray(s.angs) ? s.angs.slice(-8) : []).map((v) => int(v, 10, 180, 90)); flds = (Array.isArray(s.flds) ? s.flds.slice(-24) : []).map((v) => int(v, 0, 8000, 0));
      intE = num(s.intE, -1, 100, -1); if (intE < 0) intE = NaN; groups = [];
      if (acq) { nmrAcq(nmrLines(cmpOf(acq.si).env, acq.mhz, lw0(acq.shim), "cdcl3"), acq.mhz, acq.ang, acq.ns, acq.nseed, fr, fi); fidPlot(1);
        if (ftd) { nmrFT(fr, fi, acq.mhz, re, im, sp); groups = nmrGroups(acqEnv(), acq.mhz, lw0(acq.shim), "cdcl3", sp); } }
      sel = ftd ? int(s.sel, -1, acqEnv().length - 1, -1) : -1; setM(0, 1, 0); tube.position.y = ins ? TIN : TOUT; selS();
    },
    dispose() { X.ui(""); },
  };
  return I;
};

/* ======================= id — үл мэдэгдэх эмийн бодисыг UV, ИУ, MS, ¹H ЦСР-ийн өгөгдлийг нэгтгэж таних ======================= */
// Нэр дэвшигч 12 (изомерийн хос: C₈H₉NO₂, C₇H₆O₃, C₈H₈O₃; нэрлэсэн масс 180 — C₉H₈O₄ ба C₇H₈N₄O₂). UV [[λ, ε, FWHM]], ИУ [[ν̃, FWHM, A, холбоо]],
// EI-MS [[m/z, I]], ¹H ЦСР орчин — лавлах утгад ойролцоо (сургалтын утга)
const DRG = [
  { id: "asa", n: "Ацетилсалицилын хүчил", smi: "CC(=O)OC1=CC=CC=C1C(=O)O", sol: "cdcl3", fg: "карбон хүчил –COOH, фенолын нийлмэл эфир –O–CO–CH₃, 1,2-орлуулсан бензол",
    uv: [[229, 8300, 22], [276, 1100, 24]],
    ir: [[3000, 500, 0.45, "ohc"], [2870, 60, 0.15, "ohc"], [1753, 16, 0.95, "co"], [1690, 18, 1.0, "co"], [1605, 10, 0.5, "cc2"], [1485, 10, 0.4, "cc2"], [1305, 16, 0.55, "c_o"],
      [1185, 18, 0.85, "c_o"], [917, 16, 0.4, "fp"], [755, 10, 0.6, "oop"]],
    ms: [[180, 5], [163, 3], [138, 45], [121, 60], [120, 100], [92, 35], [65, 15], [43, 40]],
    env: [[2.36, 3, [], 0, "CH₃–CO–O", [0]], [7.13, 1, [[8.1, 1, 2]], 0, "H-3", [5]], [7.62, 1, [[7.8, 2, 1]], 0, "H-4", [6]], [7.35, 1, [[7.7, 2, 4]], 0, "H-5", [7]],
      [8.12, 1, [[7.9, 1, 3]], 0, "H-6", [8]], [11.0, 1, [], 12, "COOH", [12]]] },
  { id: "par", n: "Парацетамол", smi: "CC(=O)NC1=CC=C(O)C=C1", sol: "dmso", fg: "фенол –OH, хоёрдогч амид –NH–CO–CH₃, 1,4-орлуулсан бензол",
    uv: [[245, 10100, 30]],
    ir: [[3325, 40, 0.6, "nh"], [3160, 200, 0.65, "oh"], [1655, 16, 1.0, "co"], [1610, 10, 0.55, "cc2"], [1565, 14, 0.8, "nh"], [1505, 10, 0.9, "cc2"], [1260, 14, 0.6, "c_o"],
      [1225, 14, 0.6, "c_o"], [837, 10, 0.6, "oop"]],
    ms: [[151, 35], [109, 100], [108, 20], [81, 15], [80, 15], [53, 10], [43, 25]],
    env: [[1.98, 3, [], 0, "CH₃–CO", [0]], [9.65, 1, [], 2, "N–H (амид)", [3]], [7.34, 2, [[8.8, 1, 3]], 0, "Ar–H (NH талд)", [5, 10]],
      [6.68, 2, [[8.8, 1, 2]], 0, "Ar–H (OH талд)", [6, 9]], [9.14, 1, [], 2, "O–H (фенол)", [8]]] },
  { id: "mab", n: "Метил 4-аминобензоат", smi: "COC(=O)C1=CC=C(N)C=C1", sol: "cdcl3", fg: "анхдагч ароматик амин –NH₂, нийлмэл эфир –CO–O–CH₃, 1,4-орлуулсан бензол",
    uv: [[289, 18500, 34], [222, 8000, 20]],
    ir: [[3420, 35, 0.55, "nh"], [3340, 35, 0.6, "nh"], [3225, 40, 0.2, "nh"], [1685, 16, 1.0, "co"], [1632, 14, 0.6, "nh"], [1600, 10, 0.8, "cc2"], [1515, 10, 0.5, "cc2"],
      [1435, 12, 0.45, "chb"], [1280, 20, 1.0, "c_o"], [1170, 16, 0.8, "c_o"], [845, 10, 0.4, "oop"], [770, 10, 0.5, "oop"]],
    ms: [[151, 60], [120, 100], [92, 40], [65, 30], [39, 10]],
    env: [[3.85, 3, [], 0, "O–CH₃", [0]], [7.85, 2, [[8.7, 1, 2]], 0, "Ar–H (C=O талд)", [5, 10]], [6.63, 2, [[8.7, 1, 1]], 0, "Ar–H (NH₂ талд)", [6, 9]],
      [4.05, 2, [], 10, "NH₂", [8]]] },
  { id: "phn", n: "Фенацетин", smi: "CCOC1=CC=C(NC(C)=O)C=C1", sol: "cdcl3", fg: "ароматик энгийн эфир –O–C₂H₅, хоёрдогч амид –NH–CO–CH₃, 1,4-орлуулсан бензол",
    uv: [[250, 15000, 32]],
    ir: [[3280, 40, 0.6, "nh"], [2980, 20, 0.3, "ch3"], [1660, 16, 1.0, "co"], [1610, 10, 0.55, "cc2"], [1555, 14, 0.8, "nh"], [1510, 10, 0.9, "cc2"], [1245, 18, 1.0, "c_o"],
      [1045, 14, 0.6, "c_o"], [835, 10, 0.6, "oop"]],
    ms: [[179, 55], [137, 35], [109, 100], [108, 55], [81, 15], [43, 20]],
    env: [[1.40, 3, [[7.0, 2, 1]], 0, "CH₃ (этокси)", [0]], [4.00, 2, [[7.0, 3, 0]], 0, "O–CH₂", [1]], [6.84, 2, [[9.0, 1, 3]], 0, "Ar–H (OEt талд)", [4, 12]],
      [7.37, 2, [[9.0, 1, 2]], 0, "Ar–H (NH талд)", [5, 11]], [7.12, 1, [], 6, "N–H (амид)", [7]], [2.13, 3, [], 0, "CH₃–CO", [9]]] },
  { id: "bzc", n: "Бензокаин", smi: "CCOC(=O)C1=CC=C(N)C=C1", sol: "cdcl3", fg: "анхдагч ароматик амин –NH₂, нийлмэл эфир –CO–O–C₂H₅, 1,4-орлуулсан бензол",
    uv: [[292, 19500, 34], [222, 8500, 20]],
    ir: [[3425, 35, 0.55, "nh"], [3345, 35, 0.6, "nh"], [3225, 40, 0.2, "nh"], [2980, 20, 0.3, "ch3"], [1680, 16, 1.0, "co"], [1635, 14, 0.6, "nh"], [1600, 10, 0.8, "cc2"],
      [1515, 10, 0.5, "cc2"], [1280, 20, 1.0, "c_o"], [1170, 16, 0.8, "c_o"], [1110, 14, 0.5, "c_o"], [845, 10, 0.4, "oop"], [770, 10, 0.5, "oop"]],
    ms: [[165, 40], [137, 20], [120, 100], [92, 25], [65, 25]],
    env: [[1.36, 3, [[7.1, 2, 1]], 0, "CH₃", [0]], [4.32, 2, [[7.1, 3, 0]], 0, "O–CH₂", [1]], [7.86, 2, [[8.7, 1, 3]], 0, "Ar–H (C=O талд)", [6, 11]],
      [6.64, 2, [[8.7, 1, 2]], 0, "Ar–H (NH₂ талд)", [7, 10]], [4.05, 2, [], 10, "NH₂", [9]]] },
  { id: "sal", n: "Салицилын хүчил", smi: "OC(=O)C1=CC=CC=C1O", sol: "dmso", fg: "карбон хүчил –COOH, фенол –OH (орто, дотоод H-холбоо), 1,2-орлуулсан бензол",
    uv: [[236, 7800, 24], [303, 3600, 30]],
    ir: [[3235, 200, 0.55, "oh"], [2860, 500, 0.45, "ohc"], [1655, 18, 1.0, "co"], [1610, 10, 0.6, "cc2"], [1485, 10, 0.5, "cc2"], [1295, 16, 0.6, "c_o"], [1245, 16, 0.7, "c_o"],
      [890, 14, 0.3, "fp"], [760, 10, 0.8, "oop"]],
    ms: [[138, 60], [120, 100], [92, 55], [64, 25], [39, 15]],
    env: [[7.80, 1, [[7.8, 1, 1]], 0, "H-6", [4]], [6.89, 1, [[7.6, 2, 0]], 0, "H-5", [5]], [7.50, 1, [[7.8, 2, 3]], 0, "H-4", [6]], [6.94, 1, [[8.3, 1, 2]], 0, "H-3", [7]],
      [11.5, 2, [], 30, "COOH + O–H (солилцоо)", [0, 9]]] },
  { id: "phb", n: "4-Гидроксибензойн хүчил", smi: "OC(=O)C1=CC=C(O)C=C1", sol: "dmso", fg: "карбон хүчил –COOH, фенол –OH (пара), 1,4-орлуулсан бензол",
    uv: [[255, 14500, 30]],
    ir: [[3390, 60, 0.6, "oh"], [2900, 500, 0.4, "ohc"], [1675, 16, 1.0, "co"], [1605, 10, 0.9, "cc2"], [1590, 10, 0.6, "cc2"], [1510, 10, 0.5, "cc2"], [1290, 16, 0.8, "c_o"],
      [1240, 16, 0.7, "c_o"], [1165, 12, 0.5, "fp"], [850, 10, 0.6, "oop"]],
    ms: [[138, 70], [121, 100], [93, 25], [65, 25], [39, 10]],
    env: [[7.79, 2, [[8.7, 1, 1]], 0, "Ar–H (COOH талд)", [4, 9]], [6.82, 2, [[8.7, 1, 0]], 0, "Ar–H (OH талд)", [5, 8]], [12.4, 1, [], 15, "COOH", [0]],
      [10.2, 1, [], 8, "O–H (фенол)", [7]]] },
  { id: "msa", n: "Метил салицилат", smi: "COC(=O)C1=CC=CC=C1O", sol: "cdcl3", fg: "нийлмэл эфир –CO–O–CH₃, фенол –OH (орто, дотоод H-холбоо), 1,2-орлуулсан бензол",
    uv: [[237, 9000, 24], [306, 4300, 30]],
    ir: [[3190, 120, 0.45, "oh"], [3010, 16, 0.2, "ch2"], [2955, 18, 0.25, "ch3"], [1680, 16, 1.0, "co"], [1615, 10, 0.6, "cc2"], [1585, 10, 0.4, "cc2"], [1485, 10, 0.5, "cc2"],
      [1440, 12, 0.6, "chb"], [1305, 16, 0.8, "c_o"], [1250, 16, 0.9, "c_o"], [1215, 14, 0.8, "c_o"], [1090, 12, 0.4, "fp"], [755, 10, 0.8, "oop"]],
    ms: [[152, 55], [121, 25], [120, 100], [92, 60], [65, 20], [39, 10]],
    env: [[3.95, 3, [], 0, "O–CH₃", [0]], [7.84, 1, [[8.0, 1, 2]], 0, "H-6", [5]], [6.87, 1, [[7.6, 2, 1]], 0, "H-5", [6]], [7.45, 1, [[7.8, 2, 4]], 0, "H-4", [7]],
      [6.98, 1, [[8.4, 1, 3]], 0, "H-3", [8]], [10.76, 1, [], 1, "O–H (дотоод H-холбоо)", [10]]] },
  { id: "mpb", n: "Метилпарабен", smi: "COC(=O)C1=CC=C(O)C=C1", sol: "cdcl3", fg: "нийлмэл эфир –CO–O–CH₃, фенол –OH (пара), 1,4-орлуулсан бензол",
    uv: [[256, 16000, 30]],
    ir: [[3290, 120, 0.7, "oh"], [2955, 18, 0.2, "ch3"], [1680, 16, 1.0, "co"], [1605, 10, 0.8, "cc2"], [1590, 10, 0.6, "cc2"], [1510, 10, 0.5, "cc2"], [1435, 12, 0.5, "chb"],
      [1280, 18, 0.9, "c_o"], [1190, 14, 0.6, "c_o"], [1165, 12, 0.8, "c_o"], [850, 10, 0.5, "oop"], [770, 10, 0.5, "oop"]],
    ms: [[152, 35], [121, 100], [93, 15], [65, 20], [39, 10]],
    env: [[3.89, 3, [], 0, "O–CH₃", [0]], [7.96, 2, [[8.8, 1, 2]], 0, "Ar–H (C=O талд)", [5, 10]], [6.88, 2, [[8.8, 1, 1]], 0, "Ar–H (OH талд)", [6, 9]],
      [5.9, 1, [], 10, "O–H (фенол)", [8]]] },
  { id: "caf", n: "Кофеин", smi: "CN1C=NC2=C1C(=O)N(C)C(=O)N2C", sol: "cdcl3", fg: "пурины гетероцикл, хоёр C=O (амид/имид), N–CH₃ ×3; N–H ба O–H байхгүй",
    uv: [[273, 9700, 30]],
    ir: [[3110, 14, 0.25, "ch2"], [2955, 18, 0.25, "ch3"], [1700, 16, 1.0, "co"], [1655, 16, 1.0, "co"], [1600, 10, 0.5, "cc2"], [1550, 10, 0.6, "cc2"], [1485, 12, 0.5, "chb"],
      [1240, 14, 0.5, "fp"], [745, 10, 0.6, "fp"], [610, 12, 0.4, "fp"]],
    ms: [[194, 100], [109, 55], [82, 35], [67, 25], [55, 30], [42, 25]],
    env: [[7.51, 1, [], 0, "H-8 (имидазол)", [2]], [4.00, 3, [], 0, "N7–CH₃", [0]], [3.57, 3, [], 0, "N1–CH₃", [9]], [3.40, 3, [], 0, "N3–CH₃", [13]]] },
  { id: "tbr", n: "Теобромин", smi: "CN1C=NC2=C1C(=O)NC(=O)N2C", sol: "dmso", fg: "пурины гетероцикл, имид –CO–NH–CO–, хоёр C=O, N–CH₃ ×2",
    uv: [[273, 10200, 30]],
    ir: [[3160, 60, 0.45, "nh"], [3110, 14, 0.2, "ch2"], [3020, 30, 0.3, "nh"], [1690, 16, 1.0, "co"], [1665, 16, 0.9, "co"], [1595, 10, 0.5, "cc2"], [1550, 10, 0.5, "cc2"],
      [1225, 14, 0.3, "fp"], [745, 10, 0.5, "fp"]],
    ms: [[180, 100], [137, 25], [109, 40], [82, 25], [67, 40], [55, 20], [42, 25]],
    env: [[11.08, 1, [], 10, "N1–H (имид)", [8]], [7.98, 1, [], 0, "H-8", [2]], [3.86, 3, [], 0, "N7–CH₃", [0]], [3.38, 3, [], 0, "N3–CH₃", [12]]] },
  { id: "ibu", n: "Ибупрофен", smi: "CC(C)CC1=CC=C(C=C1)C(C)C(=O)O", sol: "cdcl3", fg: "карбон хүчил –COOH, изобутил бүлэг, 1,4-орлуулсан бензол",
    uv: [[222, 9000, 18], [264, 380, 10], [273, 290, 8]],
    ir: [[3000, 500, 0.5, "ohc"], [2955, 20, 0.9, "ch3"], [2925, 18, 0.6, "ch3"], [2870, 16, 0.5, "ch3"], [2630, 60, 0.15, "ohc"], [1720, 18, 1.0, "co"], [1510, 10, 0.4, "cc2"],
      [1420, 14, 0.5, "chb"], [1230, 16, 0.6, "c_o"], [935, 30, 0.4, "fp"], [780, 10, 0.4, "oop"]],
    ms: [[206, 18], [163, 25], [161, 100], [119, 30], [117, 22], [91, 35], [43, 20]],
    env: [[0.90, 6, [[6.6, 1, 1]], 0, "2 × CH₃ (изобутил)", [0, 2]], [1.85, 1, [[6.8, 8, 0]], 0, "CH (изобутил)", [1]], [2.45, 2, [[7.2, 1, 1]], 0, "Ar–CH₂", [3]],
      [7.10, 2, [[8.0, 1, 4]], 0, "Ar–H (CH₂ талд)", [5, 9]], [7.22, 2, [[8.0, 1, 3]], 0, "Ar–H (CH талд)", [6, 8]], [3.70, 1, [[7.2, 3, 6]], 0, "CH–COOH", [10]],
      [1.50, 3, [[7.2, 1, 5]], 0, "CH₃–CH", [11]], [11.5, 1, [], 15, "COOH", [14]]] },
].map((d) => { const r = rng(hashS(d.id + "fp")), fp = []; for (let i = 0; i < 4; i++) fp.push([Math.round(700 + r() * 600), 9 + r() * 6, 0.08 + r() * 0.14, "fp"]);
  const f = mol(d.smi), cn = f.cnt; return Object.assign(d, { irb: d.ir.concat(fp), nom: 12 * (cn.C || 0) + (cn.H || 0) + 14 * (cn.N || 0) + 16 * (cn.O || 0), ion: f.mono - 0.000549 }); });
const UVN = 191, ME = 0.000549; // 210–400 нм, 1 нм алхам; электроны масс (M⁺• = M − mₑ)
const MTH = ["uv", "ir", "ms", "nmr"], MTN = { uv: "UV-Vis", ir: "ИУ (ATR)", ms: "Масс-спектр", nmr: "¹H ЦСР" }, UL = ["А", "Б", "В"], UKEY = ["a", "b", "c"];
const cF = (c) => `${nf(c * 1e5, 1)}·10⁻⁵`;
const irZone = (nu, w) => nu > 3200 ? "O–H/N–H" : nu >= 2500 && w >= 200 ? "COOH O–H" : nu >= 2800 ? "C–H" : nu >= 2100 && nu <= 2270 ? "C≡X" : nu >= 1650 && nu <= 1780 ? "C=O" :
  nu >= 1500 && nu < 1650 ? "C=C/δN–H" : nu >= 1000 && nu <= 1320 ? "C–O" : "х.х.";

M.id = (X) => {
  const P = X.p, MEAS = 1.3, fr = new Float32Array(NN), fi = new Float32Array(NN), re = new Float64Array(NN), im = new Float64Array(NN);
  let seed = newSeed(), U3 = [0, 1, 2], meas = 0, solved = 0, wr = [0, 0, 0], used = [0, 0, 0], anim = null, dirty = true, C = {};
  const uk = () => Math.max(0, UKEY.indexOf(P.unk)), has = (k, m) => (meas >> (k * 4 + MTH.indexOf(m))) & 1, nMeth = (k) => bits((meas >> (k * 4)) & 15);
  const cand = () => DRG.find((d) => d.id === P.cand) || DRG[0], lbl = (k) => `Үл мэдэгдэх ${UL[k]}` + ((solved >> k) & 1 ? ` — ${DRG[U3[k]].n}` : "");
  function pickU() { U3 = shuffle(DRG.map((_, i) => i), rng(seed ^ 0x2545f491)).slice(0, 3); C = {}; }
  // Хэмжилтийн өгөгдөл: seed-ээс тодорхойлогдоно (snap-д хадгалахгүй, дахин тооцно)
  function dat(k, m) {
    const key = k + m; if (C[key]) return C[key]; const d = DRG[U3[k]], s = (seed ^ hashS(d.id + m)) >>> 0, r = rng(s); let o;
    if (m === "uv") {
      const em = Math.max(...d.uv.map((b) => b[1])), c = em > 15000 ? 4e-5 : em > 6000 ? 6e-5 : 1e-4, y = new Float32Array(UVN), pk = [];
      for (let i = 0; i < UVN; i++) { let e = 0; for (const [l0, eps, w] of d.uv) e += eps * gau(210 + i, l0, w); y[i] = e * c + 0.004 + r.g() * 0.0015; }
      for (let i = 3; i < UVN - 3; i++) { let ok = y[i] > 0.03, lo = y[i];
        for (let j = Math.max(0, i - 20); j <= Math.min(UVN - 1, i + 20); j++) { if (Math.abs(j - i) <= 6 && y[j] > y[i]) ok = false; lo = Math.min(lo, y[j]); }
        if (ok && y[i] - lo > 0.015) pk.push([210 + i, y[i], y[i] / c]); }
      o = { y, c, pk };
    } else if (m === "ir") {
      const y = irSpec(d.irb, s), pk = [];
      for (const b of d.irb) { if (b[2] < 0.4) continue; const i0 = irIdx(b[0]); let im2 = i0; for (let i = Math.max(0, i0 - 8); i <= Math.min(IRN - 1, i0 + 8); i++) if (y[i] < y[im2]) im2 = i;
        const nu = irNu(im2), q = pk.find((p) => Math.abs(p[0] - nu) < 14); if (q) { if (y[im2] < q[1]) { q[0] = nu; q[1] = y[im2]; } } else pk.push([nu, y[im2], b[1]]); }
      o = { y, pk: pk.sort((a, b) => b[0] - a[0]) };
    } else if (m === "ms") {
      const cn = mol(d.smi).cnt, p1 = 1.07 * (cn.C || 0) + 0.0115 * (cn.H || 0) + 0.364 * (cn.N || 0) + 0.038 * (cn.O || 0), p2 = 0.0057 * (cn.C || 0) ** 2 + 0.205 * (cn.O || 0);
      const mp = new Map(), add = (z, I) => mp.set(z, (mp.get(z) || 0) + I);
      for (const [z, I] of d.ms) { const q = I * clamp(1 + 0.04 * r.g(), 0.85, 1.15); add(z, q); add(z + 1, q * (z === d.nom ? p1 : 1.1 * z / 14) / 100); if (z === d.nom) add(z + 2, q * p2 / 100); }
      const mx = Math.max(...mp.values()), pk = [...mp].map(([z, I]) => [z, 100 * I / mx]).filter((p) => p[1] >= 0.2).sort((a, b) => a[0] - b[0]);
      const Im = (mp.get(d.nom) || 0) * 100 / mx, I1 = (mp.get(d.nom + 1) || 0) * 100 / mx, e = clamp(1.6 * r.g(), -4, 4);
      o = { pk, nom: d.nom, Im, m1: Im > 0 ? 100 * I1 / Im : NaN, hr: d.ion * (1 + e * 1e-6), e, base: pk.reduce((a, p) => p[1] > a[1] ? p : a, [0, 0])[0] };
    } else {
      nmrAcq(nmrLines(d.env, 400, 0.6, d.sol), 400, 90, 16, s, fr, fi); const sp = new Float32Array(NN); nmrFT(fr, fi, 400, re, im, sp);
      const gs = nmrGroups(d.env, 400, 0.6, d.sol, sp), mn = Math.min(...gs.map((g) => g.v)) || 1;
      for (const g of gs) { let a = 0, w = 0; for (let i = nidx(g.lo); i <= nidx(g.hi); i++) { const v = Math.max(0, sp[i]); a += v * nppm(i); w += v; }
        const e = d.env[g.es[0]]; g.d = w > 0 ? a / w : e[0]; g.v = g.v / mn; g.m = g.es.length > 1 ? "m" : e[3] >= 4 ? "br s" : e[2].length ? (MULT[e[2][0][1]] || "m") : "s"; }
      o = { sp, gs: gs.sort((a, b) => b.d - a.d) };
    }
    return (C[key] = o);
  }

  /* ---- 3D: UV-Vis, ATR-ИУ, масс-спектрометр, ЦСР соронз; дээжийн тавиур; нэр дэвшигчийн загвар; 2×2 монитор ---- */
  const led = {}, STP = {};
  const mkLed = (m, x, y, z) => { const mt = own(X, "#22c55e", { e: "#22c55e", ei: 0.1 }), s = new T.Mesh(new T.SphereGeometry(0.06, 12, 8), mt); s.position.set(x, y, z); X.g.add(s); led[m] = mt; };
  const uvD = X.device({ w: 2.0, h: 0.95, d: 1.5, screen: { w: 0.8, h: 0.3, x: -0.45, y: 0.7 }, label: "UV-Vis", labelY: 0.25 }); X.add(uvD.g, -5.6, 0, -2.1);
  X.add(X.box(0.8, 0.1, 0.8, "#94a3b8", { r: 0.5 }), -5.2, 0.95, -2.1); mkLed("uv", -4.85, 0.62, -1.33); STP.uv = [-5.2, 1.25, -2.1];
  X.tag(uvD.g, "UV-Vis спектрофотометр (кварц кювет, l = 1 см, метанол): λmax ба ε — хромофор. Дарж хэмжинэ", () => measure("uv"));
  const irD = X.device({ w: 2.0, h: 0.85, d: 1.5, screen: { w: 0.8, h: 0.28, x: -0.45, y: 0.62 }, label: "ИУ (ATR)", labelY: 0.22 }); X.add(irD.g, -3.3, 0, -2.1);
  X.add(X.cyl(0.2, 0.2, 0.04, "#a5f3fc", { m: 0.2 }), -2.9, 0.85, -2.0); X.add(X.box(0.12, 0.75, 0.12, "#475569", { m: 0.5 }), -2.9, 0.85, -2.62);
  X.add(X.box(0.12, 0.12, 0.62, "#475569", { m: 0.5 }), -2.9, 1.55, -2.32); mkLed("ir", -2.55, 0.55, -1.33); STP.ir = [-2.9, 1.15, -2.0];
  X.tag(irD.g, "Фурье ИУ спектрометр, алмазан ATR (4000–400 см⁻¹): функциональ бүлэг. Дарж хэмжинэ", () => measure("ir"));
  const msD = X.device({ w: 2.3, h: 1.4, d: 1.6, screen: { w: 0.9, h: 0.32, x: -0.5, y: 1.05 }, label: "Масс-спектрометр", labelY: 0.3 }); X.add(msD.g, -0.95, 0, -2.2);
  X.add(X.cyl(0.12, 0.16, 0.4, "#64748b", { m: 0.6 }), -0.5, 1.4, -2.2); mkLed("ms", -0.05, 1.0, -1.38); STP.ms = [-0.5, 2.05, -2.2];
  X.tag(msD.g, "Масс-спектрометр (EI 70 эВ, өндөр нарийвчлал): M⁺•, хэлтэрхий, изотоп, нарийн масс. Дарж хэмжинэ", () => measure("ms"));
  const mag = X.add(X.cyl(0.8, 0.8, 1.9, "#cbd5e1", { m: 0.55, r: 0.3 }), 1.25, 0, -2.4); X.add(X.cyl(0.25, 0.3, 0.35, "#e2e8f0", { m: 0.4 }), 1.25, 1.9, -2.4);
  const nmT = X.text("¹H ЦСР 400 МГц", { w: 1.15, size: 60, color: "#1e3a8a" }); nmT.position.set(1.25, 1.05, -1.58); X.g.add(nmT); mkLed("nmr", 1.25, 0.45, -1.58);
  STP.nmr = [1.25, 2.55, -2.4]; X.tag(mag, "ЦСР спектрометр (9.4 Тл, ¹H 400 МГц): протоны орчин, интеграл, салаалал. Дарж хэмжинэ", () => measure("nmr"));
  X.add(X.box(2.1, 0.14, 0.75, "#e2e8f0", { r: 0.6 }), -5.0, 0, 1.75);
  const RK = [[-5.65, 1.75], [-5.0, 1.75], [-4.35, 1.75]], vials = RK.map(([x, z], k) => {
    const g = new T.Group(); g.position.set(x, 0.14, z); X.g.add(g);
    const gl = X.cyl(0.15, 0.15, 0.55, X.glass()); gl.renderOrder = 2; g.add(gl); const lq = X.cyl(0.13, 0.13, 0.3, "#fef3c7", { op: 0.85 }); lq.position.y = 0.02; g.add(lq);
    const cp = X.cyl(0.165, 0.165, 0.12, "#f59e0b", { r: 0.5 }); cp.position.y = 0.55; g.add(cp);
    const t = X.text(UL[k], { w: 0.26, size: 64, color: "#0f172a", bg: "#f8fafc" }); t.position.set(0, 0.28, 0.16); g.add(t);
    X.tag(g, `Үл мэдэгдэх дээж ${UL[k]} (цагаан нунтаг/шингэн) — дарж сонгоно`, () => { X.setParam("unk", UKEY[k]); selU(); }); return g;
  });
  const car = new T.Group(); X.g.add(car); car.visible = false;
  { const gl = X.cyl(0.09, 0.09, 0.32, X.glass()); gl.renderOrder = 2; car.add(gl); const lq = X.cyl(0.075, 0.075, 0.14, "#fef3c7", { op: 0.9 }); car.add(lq);
    const cp = X.cyl(0.1, 0.1, 0.07, "#f59e0b"); cp.position.y = 0.32; car.add(cp); }
  X.add(X.cyl(0.5, 0.55, 0.08, "#334155", { m: 0.4 }), -1.2, 0, 2.6); X.add(X.cyl(0.03, 0.03, 0.4, "#94a3b8", { m: 0.8 }), -1.2, 0.08, 2.6);
  const mv = molView(X, { s: 0.3 }); mv.g.position.set(-1.2, 1.15, 2.6); X.tag(mv.g, "Сонгосон нэр дэвшигчийн молекулын загвар (бүтэц, томьёо)");
  const clab = X.label("", [-1.2, 0.05, 3.35]);
  const mon = X.monitor({ w: 4.8, h: 3.1 }); X.add(mon.g, 4.0, 0, -1.2, -0.35); X.tag(mon.g, "Компьютер — сонгосон дээжийн 4 спектр (дарж томруулна)");
  const ui = uiPanel(X, 250, "Сонгосон спектр");

  /* ---- зураг ---- */
  function plotUV(c, x0, y0, w, h, s, dark, k) {
    const d = has(k, "uv") ? dat(k, "uv") : null, ym = d ? Math.max(0.2, ...d.y) * 1.22 : 1;
    const A = axes(c, x0, y0, w, h, { s, dark, xr: [210, 400], yr: [0, ym], xl: "λ, нм", yl: "A", title: `UV-Vis — ${lbl(k)}`, sub: d ? `c = ${cF(d.c)} М` : "" });
    if (!d) return hint(c, A, "«UV-Vis» дарж хэмжинэ");
    trace(c, A, 210, 1, d.y, 0, UVN, dark ? "#c4b5fd" : "#7c3aed", 1.8); tags(c, A, d.pk.map(([l, a]) => ({ x: l, y: a, t: `${l} нм`, c: dark ? "#fbbf24" : "#b45309" })), false);
  }
  function plotIR(c, x0, y0, w, h, s, dark, k) {
    const d = has(k, "ir") ? dat(k, "ir") : null;
    const A = axes(c, x0, y0, w, h, { s, dark, xr: [4000, 400], yr: [0, 105], xl: "ν̃, см⁻¹", yl: "T, %", title: `ИУ (ATR) — ${lbl(k)}`, bands: REGB });
    if (!d) return hint(c, A, "«ИУ» дарж хэмжинэ");
    trace(c, A, 4000, -2, d.y, 0, IRN, dark ? "#7dd3fc" : "#1d4ed8", 1.4); tags(c, A, d.pk.map(([nu, T0]) => ({ x: nu, y: T0, t: String(nu), c: dark ? "#fda4af" : "#be123c" })), true);
  }
  function plotMS(c, x0, y0, w, h, s, dark, k) {
    const d = has(k, "ms") ? dat(k, "ms") : null, xr = [25, d ? Math.ceil((d.nom + 15) / 10) * 10 : 220];
    const A = axes(c, x0, y0, w, h, { s, dark, xr, yr: [0, 115], xl: "m/z", yl: "I, %", title: `Масс (EI) — ${lbl(k)}`, sub: d ? `HRMS M⁺•: ${d.hr.toFixed(4)}` : "" });
    if (!d) return hint(c, A, "«Масс» дарж хэмжинэ");
    c.save(); c.lineWidth = 2.2 * A.s; for (const [z, I] of d.pk) {
      c.strokeStyle = z === d.nom ? "#e11d48" : dark ? "#7dd3fc" : "#1d4ed8"; c.beginPath(); c.moveTo(A.PX(z), A.PY(0)); c.lineTo(A.PX(z), A.PY(I)); c.stroke(); }
    c.restore(); tags(c, A, d.pk.filter(([z, I]) => I >= 12 || z === d.nom).map(([z, I]) => ({ x: z, y: I, t: z === d.nom ? `M⁺• ${z}` : String(z), c: z === d.nom ? "#e11d48" : A.th.tick })), false);
  }
  function plotNMR(c, x0, y0, w, h, s, dark, k) {
    const d = has(k, "nmr") ? dat(k, "nmr") : null, sol = DRG[U3[k]].sol;
    drawNMR(c, x0, y0, w, h, { sp: d ? d.sp : null, s, dark, mhz: 400, title: `¹H ЦСР — ${lbl(k)}`, sub: d ? `400 МГц · ${SOLV[sol].n}` : "", integ: !!d, groups: d ? d.gs : [],
      empty: "«ЦСР» дарж хэмжинэ", marks: sol === "dmso" ? [[2.5, "DMSO"], [3.33, "H₂O"]] : [[7.26, "CHCl₃"]] });
  }
  const PL = { uv: plotUV, ir: plotIR, ms: plotMS, nmr: plotNMR };
  function draw() {
    if (!dirty) return; dirty = false; const k = uk(), c = mon.ctx, W2 = mon.W / 2, H2 = mon.H / 2;
    MTH.forEach((m, i) => PL[m](c, (i % 2) * W2, Math.floor(i / 2) * H2, W2, H2, 1.0, true, k));
    c.fillStyle = "#334155"; c.fillRect(W2 - 1, 0, 2, mon.H); c.fillRect(0, H2 - 1, mon.W, 2); mon.refresh();
    const sh = oneOf(P.show, MTH, "uv"); ui.draw((cx, w, h) => PL[sh](cx, 0, 0, w, h, 0.72, false, k));
    const g = cand(), f = mol(g.smi);
    ui.info(`Нэр дэвшигч <b>${esc(g.n)}</b>: ${f.f}, M = ${nf(f.mw, 2)} г/моль, M⁺• (тооцоолсон) ${(g.ion).toFixed(4)}, ханаагүйн зэрэг ${nf(f.dbe, 0)}. ` +
      `<br>Бүлгүүд: ${esc(g.fg)}.`);
    const st = anim ? (anim.t < 0.8 ? "Дээж зөөж байна…" : "Хэмжиж байна…") : "Бэлэн";
    for (const [dv, m] of [[uvD, "uv"], [irD, "ir"], [msD, "ms"]]) dv.scr.set([MTN[m], anim && anim.m === m ? st : has(k, m) ? `${UL[k]}: ✓` : `${UL[k]}: —`]);
  }
  function bars() {
    const k = uk(); if (!has(k, "ms")) return X.bars(null); const d = dat(k, "ms");
    X.bars(d.pk.slice().sort((a, b) => b[1] - a[1]).slice(0, 10).sort((a, b) => a[0] - b[0]).map(([z, I]) => [String(z), +I.toFixed(1), z === d.nom ? "#e11d48" : "#2563eb"]));
  }
  function selU() { vials.forEach((g, i) => { g.position.y = i === uk() ? 0.34 : 0.14; }); bars(); dirty = true; }
  function selC() { const g = cand(), f = mol(g.smi); mv.show(g.smi); clab.set(`${g.n} · ${f.f}`); dirty = true; }

  /* ---- хэмжилт, таних, дүгнэлт ---- */
  function measure(m) {
    const k = uk(); if (anim) return X.note("Багаж ажиллаж байна — дуусахыг хүлээнэ үү", true);
    if (has(k, m)) { X.setParam("show", m); dirty = true; return X.note(`${MTN[m]}: ${UL[k]} дээжийг аль хэдийн хэмжсэн — спектр дэлгэцэнд`); }
    anim = { k, m, t: 0 }; car.visible = true; dirty = true;
  }
  function finish() {
    const { k, m } = anim, d = dat(k, m); anim = null; car.visible = false; for (const q of MTH) led[q].emissiveIntensity = 0.1;
    meas |= 1 << (k * 4 + MTH.indexOf(m)); X.setParam("show", m); X.step(MTH.indexOf(m)); const L0 = `Үл мэдэгдэх ${UL[k]}`;
    if (m === "uv") { const top = d.pk.slice().sort((a, b) => b[1] - a[1])[0], lm = top ? top[0] : NaN;
      X.row([L0, "UV-Vis", d.pk.map(([l, , e]) => `λ ${l} нм (ε ${nf(e / 1000, 1)}·10³)`).join("; ") || "оргилгүй",
        lm >= 280 ? "урт долгионы π→π*: донор (–NH₂/–OH) + C=O коньюгац" : lm >= 240 ? "π→π*: орлуулсан бензол / гетероцикл" : "богино λ: сул коньюгацтай арен"]); }
    else if (m === "ir") X.row([L0, "ИУ (ATR)", d.pk.slice(0, 7).map((p) => p[0]).join(", ") + " см⁻¹", [...new Set(d.pk.map((p) => irZone(p[0], p[2])).filter((z) => z !== "х.х."))].join(", ")]);
    else if (m === "ms") X.row([L0, "Масс", `M⁺• ${d.nom} (${nf(d.Im, 0)} %), суурь ${d.base}; M+1 ${nf(d.m1, 1)} %; HRMS ${d.hr.toFixed(4)}`,
      `${d.nom % 2 ? "сондгой M → N сондгой тоо" : "тэгш M → N 0 эсвэл тэгш"}; C ≈ (M+1 − 0.36·n(N))/1.1 ≤ ${nf((d.m1 - (d.nom % 2 ? 0.364 : 0)) / 1.1, 0)}`]);
    else X.row([L0, "¹H ЦСР", d.gs.map((g) => `${nf(g.d, 2)} ${g.m} (${nf(g.v, 1)})`).join("; "), `${d.gs.length} бүлэг; интеграл — харьцаа (хамгийн бага = 1)`]);
    bars(); dirty = true;
  }
  function submit() {
    const k = uk(), b = 1 << k, n = nMeth(k); if (solved & b) return X.note(`${lbl(k)} аль хэдийн тогтоогдсон`);
    if (!n) return X.note("Эхлээд дор хаяж нэг аргаар (UV, ИУ, масс, ЦСР) хэмжинэ үү", true);
    const d = DRG[U3[k]], g = cand(), fg = mol(g.smi).f, fu = mol(d.smi).f;
    if (g.id === d.id) { solved |= b; used[k] = n; X.row([`Үл мэдэгдэх ${UL[k]}`, "Таних", `${d.n} · ${fu}`, `✓ зөв (${n} арга)`]); X.note(`✓ Зөв! Үл мэдэгдэх ${UL[k]} — ${d.n}`); X.step(4); }
    else { wr[k]++; X.row([`Үл мэдэгдэх ${UL[k]}`, "Таних", `${g.n} · ${fg}`, "✗ таарахгүй"]);
      const ms = has(k, "ms") ? dat(k, "ms") : null, dp = ms ? (g.ion - ms.hr) / ms.hr * 1e6 : NaN;
      X.note("✗ " + (!ms ? `${g.n} таарахгүй. Масс спектрээр молекул массыг тогтоовол нэр дэвшигч эрс цөөрнө` : g.nom !== ms.nom ? `M⁺• ${ms.nom}, харин ${g.n}-ийн M = ${g.nom}` :
        fg !== fu ? `Нэрлэсэн масс ижил (${g.nom}), гэвч HRMS ${ms.hr.toFixed(4)} ба ${g.ion.toFixed(4)}-ийн зөрүү ${nf(dp, 0)} ppm — томьёо өөр` :
          `Томьёо ижил (${fg}) — изомер. ИУ (O–H, C=O), ЦСР (орчны тоо, салаалал), UV-ийн λmax-ийг харьцуул`), true); }
    dirty = true;
  }
  function summary() {
    const items = [];
    for (let k = 0; k < 3; k++) { const ok = !!((solved >> k) & 1), d = DRG[U3[k]];
      items.push([ok, ok ? Math.max(10, 20 - 5 * wr[k]) : 0, 20, `Үл мэдэгдэх ${UL[k]}: ${ok ? `${d.n} (${mol(d.smi).f})` : "тогтоогоогүй"}${wr[k] ? `, буруу ${wr[k]}` : ""}`]); }
    const n3 = used.filter((u, k) => ((solved >> k) & 1) && u >= 3).length, nms = [0, 1, 2].filter((k) => has(k, "ms")).length, tw = wr[0] + wr[1] + wr[2];
    items.push([n3 === 3, n3 * 5, 15, `Тогтоохоос өмнө ≥ 3 аргын өгөгдөл нэгтгэсэн: ${n3}/3 дээж`], [nms === 3, Math.round(nms * 10 / 3), 10, `Масс спектр (M⁺•, изотоп, HRMS): ${nms}/3 дээж`],
      // буруу таамгийн оноо зөвхөн ядаж нэг дээж тогтоосон үед (юу ч хийгээгүй бол 0)
      [solved > 0 && tw <= 1, solved > 0 ? (tw <= 1 ? 15 : tw <= 3 ? 8 : 0) : 0, 15, `Буруу таамаг: ${tw} (≤ 1)${solved > 0 ? "" : " — нэг ч дээж тогтоогоогүй"}`]);
    let tb = "<table><tr><th>Дээж</th><th>Бодис</th><th>λmax: хэмжсэн / лавлах, нм</th><th>M⁺•: HRMS / тооцоолсон (Δ, ppm)</th><th>ЦСР бүлэг</th></tr>";
    for (let k = 0; k < 3; k++) { const ok = (solved >> k) & 1, d = DRG[U3[k]], u = has(k, "uv") ? dat(k, "uv") : null, ms = has(k, "ms") ? dat(k, "ms") : null;
      const nm = has(k, "nmr") ? dat(k, "nmr").gs.length : null, lm = u && u.pk.length ? u.pk.slice().sort((a, b) => b[1] - a[1])[0][0] : null;
      tb += `<tr><td>${UL[k]}</td><td>${ok ? esc(d.n) : "?"}</td><td>${lm ?? "—"} / ${ok ? d.uv.slice().sort((a, b) => b[1] - a[1])[0][0] : "—"}</td>` +
        `<td>${ms ? ms.hr.toFixed(4) : "—"} / ${ok ? d.ion.toFixed(4) : "—"}${ok && ms ? ` (${nf((ms.hr - d.ion) / d.ion * 1e6, 1)})` : ""}</td><td>${nm ?? "—"}</td></tr>`; }
    const v = verdict("Эмийн бодис таних — дүгнэлт", items, tb + "</table><small>UV, ИУ, MS, ЦСР-ийн өгөгдөл — лавлах утгад ойролцоо сургалтын спектр; нарийн масс — изотопын тооцоо (M⁺• = M − mₑ).</small>");
    X.result(v.html); X.step(5); return v.sc;
  }
  const g10 = gate(10);
  const I = {
    title: "Үл мэдэгдэх эмийн бодисыг таних: UV, ИУ, масс, ¹H ЦСР спектрийн өгөгдлийг нэгтгэх",
    goal: "Гурван үл мэдэгдэх эмийн бодисын <b>UV</b> (хромофор), <b>ИУ</b> (функциональ бүлэг), <b>масс</b> (молекул масс, изотоп, нарийн масс) ба <b>¹H ЦСР</b> (протоны орчин) " +
      "спектрийг бичиж, өгөгдлийг нэгтгэн 12 нэр дэвшигчээс (изомер, ижил нэрлэсэн масстай хосуудыг оролцуулан) бодисыг тогтоох.",
    kit: ["UV-Vis спектрофотометр, кварц кювет (l = 1 см), метанол", "Фурье ИУ спектрометр, алмазан ATR", "Масс-спектрометр (EI 70 эВ, өндөр нарийвчлал)", "ЦСР спектрометр 400 МГц, CDCl₃ / DMSO-d₆",
      "Үл мэдэгдэх дээж А, Б, В (seed-ээр)", "Нэр дэвшигчийн жагсаалт: 12 эмийн бодис", "Спектр — лавлах утгад ойролцоо сургалтын загвар"],
    theory: "<p><b>UV-Vis:</b> π→π* шилжилт; λmax нь коньюгацын урт ба орлуулагчаас (донор –NH₂/–OH + акцептор C=O пара байрлалд → улаан шилжилт ≈ 290 нм), ε = A/(c·l) — шилжилтийн магадлал.</p>" +
      "<p><b>ИУ:</b> O–H (фенол 3200–3400; карбон хүчил 2500–3300 маш өргөн), N–H (анхдагч амин — 2 оргил, амид — 1), C=O (нийлмэл эфир 1735–1760, " +
      "коньюгацтай/дотоод H-холбоотой 1650–1690, амид I ≈ 1650), C–O 1000–1300.</p>" +
      "<p><b>Масс:</b> M⁺• — молекул масс; <b>азотын дүрэм</b> — сондгой M бол N сондгой тоотой; M+1/M ≈ 1.1 %·n(C) (¹³C) + 0.36 %·n(N) (¹⁵N) " +
      "— N-тэй бол C ≈ (M+1 − 0.36·n(N))/1.1; HRMS нарийн масс (ppm) томьёог ялгана: " +
      "M⁺•: C₉H₈O₄ 180.0417, C₇H₈N₄O₂ 180.0642. Хэлтэрхий: −15 (CH₃), −31 (OCH₃), −42 (CH₂=C=O), −45 (COOH).</p>" +
      "<p><b>¹H ЦСР:</b> бүлгийн тоо = протоны өөр орчин; интеграл ∝ H-ийн тоо; n+1 салаалал; 1,4-орлуулсан бензол — хоёр d (2H+2H), 1,2- — дөрвөн 1H. Нэг арга хангалтгүй — " +
      "<b>өгөгдлийг нэгтгэх</b>: MS → томьёо, ИУ → бүлэг, ЦСР → холбогдол, UV → хромофор.</p>",
    safety: "Эмийн бодисын стандартыг жинлэхдээ тоос үүсгэхгүй, бээлий, хамгаалах шил хэрэглэнэ; кофеин, теобромин, фенацетин зэрэг нь их тунгаар хортой. Метанол — хортой, шатамхай; " +
      "CDCl₃, DMSO-d₆ — арьсаар шингэнэ (татах шүүгээнд). Масс-спектрометрийн вакуум, өндөр хүчдэл; ЦСР-ийн хүчтэй соронзон орон — төмөр эд зүйл, зүрхний аппараттай хүн ойртохгүй.",
    steps: ["Үл мэдэгдэх дээжийг сонгож UV спектр бич — λmax ба ε (хромофор)", "ИУ (ATR) спектр — O–H, N–H, C=O, C–O мужийг тодорхойл",
      "Масс спектр — M⁺•, азотын дүрэм, M+1 изотоп (C-ийн тоо), HRMS нарийн масс", "¹H ЦСР — протоны орчны тоо, интегралын харьцаа, салаалал",
      "Нэр дэвшигчийн томьёо, нарийн масс, бүлгийг өгөгдөлтэй тулгаж «Тогтоох» (3 дээж)", "«Дүгнэлт» — оноо ба лавлах утгатай харьцуулалт"],
    params: [
      { k: "unk", n: "Үл мэдэгдэх дээж", opts: UKEY.map((u, i) => [u, `Үл мэдэгдэх ${UL[i]}`]), v: "a" },
      { k: "cand", n: "Нэр дэвшигч (таамаг)", opts: DRG.map((d) => [d.id, d.n]), v: "par" },
      { k: "show", n: "Хажуугийн дэлгэцийн спектр", opts: MTH.map((m) => [m, MTN[m]]), v: "uv" },
    ],
    actions: [{ k: "uv", n: "UV-Vis", icon: "eye", pri: true }, { k: "ir", n: "ИУ", icon: "zap" }, { k: "ms", n: "Масс", icon: "bolt" }, { k: "nmr", n: "ЦСР", icon: "play" },
      { k: "sub", n: "Тогтоох", icon: "search" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "m/z", y: "Харьцангуй эрчим, %", type: "line", series: [{ n: "%" }], yr: [0, 100] },
    cols: ["Дээж", "Арга", "Гол өгөгдөл", "Тайлбар"],
    view: { pos: [-0.3, 7.0, 15.2], target: [-0.3, 1.2, -0.5] },
    reset() { seed = newSeed(); pickU(); meas = 0; solved = 0; wr = [0, 0, 0]; used = [0, 0, 0]; anim = null; car.visible = false; X.clearRows(); X.result(null); selU(); selC(); },
    onParam(k) { if (k === "unk") selU(); if (k === "cand") selC(); dirty = true; },
    onAction(k) { if (MTH.includes(k)) measure(k); else if (k === "sub") submit(); else if (k === "chk") summary(); dirty = true; },
    tick(dt, t) {
      dt = clamp(fin(dt), 0, 0.05); mv.tick(dt);
      if (anim) {
        anim.t += dt; const a = RK[anim.k], b = STP[anim.m], u = smooth(clamp(anim.t / 0.8, 0, 1));
        car.position.set(lerp(a[0], b[0], u), lerp(0.5, b[1], u) + 1.4 * Math.sin(Math.PI * u), lerp(a[1], b[2], u));
        led[anim.m].emissiveIntensity = anim.t > 0.8 ? 1.2 + Math.sin(fin(t) * 20) : 0.1; dirty = true; if (anim.t >= MEAS) finish();
      }
      if (g10(dt)) draw();
    },
    read() {
      const k = uk(), u = has(k, "uv") ? dat(k, "uv") : null, ms = has(k, "ms") ? dat(k, "ms") : null, nm = has(k, "nmr") ? dat(k, "nmr") : null, g = cand();
      return [["Дээж", lbl(k)], ["Хэмжсэн арга", MTH.map((m) => `${MTN[m]} ${has(k, m) ? "✓" : "—"}`).join(" · ")],
        ["λmax (ε)", u ? u.pk.map(([l, , e]) => `${l} нм (${nf(e / 1000, 1)}·10³)`).join(", ") || "—" : "—"],
        ["M⁺• / HRMS", ms ? `${ms.nom} / ${ms.hr.toFixed(4)}` : "—"], ["M+1 / M", ms ? nf(ms.m1, 1) : "—", ms ? "%" : ""], ["ЦСР бүлэг", nm ? String(nm.gs.length) : "—"],
        ["Нэр дэвшигч", `${g.n}: ${mol(g.smi).f}, ${g.ion.toFixed(4)}`], ["Тогтоосон", `${bits(solved)}/3`]];
    },
    busy: () => !!anim,
    snap: () => ({ seed, meas, solved, wr, used }),
    load(s) {
      if (!s || typeof s !== "object") return; seed = int(s.seed, 1, 4294967295, seed); pickU(); meas = int(s.meas, 0, 4095, 0); solved = int(s.solved, 0, 7, 0);
      const arr = (v, mx) => [0, 1, 2].map((i) => int(Array.isArray(v) ? v[i] : 0, 0, mx, 0)); wr = arr(s.wr, 99); used = arr(s.used, 4);
      anim = null; car.visible = false; for (const q of MTH) led[q].emissiveIntensity = 0.1; selU(); selC();
    },
    dispose() { X.ui(""); },
  };
  return I;
};

L.sim("spx", (X, mode, sub) => (M[mode] || M.ir)(X, sub));
})();
