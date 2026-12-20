/* surgalt.mn — лабораторийн хөдөлгүүр «sgrid»: эрчим хүчний ухаалаг сүлжээ ба систем (их сургуулийн инженерийн түвшин).
   arch  — Smart Grid архитектур: SGAM (домэйн × бүс × давхарга), холбооны орчин (шилэн кабель, PLC, RF mesh, LTE, хиймэл дагуул) —
           саатал, зурвасын өргөн, найдвартай байдал, IEC 61850 GOOSE давталт, IEC 62351 / 62443 кибер бүсчлэл, холбоосын гэмтэл
   meter — ухаалаг тоолуур: u, i-г дискретлэх (f_s, ADC бит), RMS, P, Q, S, PF, гармоник, IEC 62053 нарийвчлал, TOU, DLMS/COSEM,
           чадал хязгаарлах реле, хулгай (нейтраль тасалсан, соронз, тойруулга) ба тэнцлийн арга
   mon   — хэрэглээний мониторинг: 1 с / 1 мин өгөгдөл, NILM (алхмын илрүүлэлт + P–Q гарын үсэг), суурь ачаалал, өдрүүдийн
           харьцуулалт, demand response (фидерийн оргилд нөлөө), хэмнэлтийн зөвлөмж
   mg    — микрогридийн динамик: PCC таслуур, дизель (инерц, governor), батерейн инвертер (grid-forming, P–f / Q–U droop),
           PV (grid-following, f–W), UFLS, хар асаалт, дахин синхрончлол (ANSI 25)        [хуваарилалт — model.grid]
   der   — 0.4 кВ-ын 12 зангилаат фидер (backward–forward sweep): PV нэвтрэлт, хүчдэлийн өсөлт (EN 50160), урвуу урсгал,
           hosting capacity, Volt–VAR / Volt–Watt, OLTC, батерей, EV; 24 цагийн симуляци
   flisr — 10 кВ-ын хоёр фидерийн цагираг (NOP): реклоузер (түргэн/удаан муруй), секционализатор, FLISR алхам алхмаар,
           ачааллын хязгаар, SAIDI; VVO / CVR (ZIP ачаалал)
   fcst  — Улаанбаатарын системийн маягийн цагийн ачааллын таамаглал: persistence, ижил өдөр, олон хувьсагчит регресс,
           жижиг нейрон сүлжээ (Adam), MAPE / RMSE, нөөц чадлын эдийн засаг              [энгийн регресс — comp.reg]
   prot  — DER-тэй фидерийн хамгаалалт: blinding, sympathetic tripping, гал хамгаалагч–реклоузерын уялдаа, 67, тохиргооны
           бүлэг, арлын горимд инвертерийн БЗ гүйдэл (1.1–1.5 I_н), хуурамч GOOSE
   twin  — сүлжээний дижитал ихэр: SCADA/PMU/тоолуур (шуугиантай, дутуу) → WLS төлөв үнэлгээ, χ² ба нормчилсон үлдэгдэл,
           гажиг илрүүлэх, what-if (Ньютон–Рафсон)                                   [IoT мэдрэгчийн сүлжээ — comp.iot]
   Нийтлэг: bfsweep (радиаль сүлжээний ачааллын урсгал), lvFeeder (10/0.4 кВ, 12 зангилаа), hhDay (айл, PV, EV-ийн хоногийн
   профайл), hood (хорооллын 3D загвар), flow (өгөгдөл/чадлын урсгалын анимаци).
   Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм (том объектыг масштабтай загвараар). Шуугиан — сийдтэй rng.
   Кадр бүрд геометр, материал үүсгэхгүй; канвасыг зөвхөн өөрчлөгдсөн үед, хязгаарлагдсан давтамжтай дахин зурна. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, SQ3 = Math.sqrt(3), W50 = TAU * 50;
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
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; return m;
};
const basic = (X, o = {}) => { const tr = o.op != null || !!o.tr; return new T.MeshBasicMaterial({ color: X.col(o.c || "#ffffff"), map: o.map || null, transparent: tr, opacity: o.op ?? 1, side: o.side ? T.DoubleSide : T.FrontSide, depthWrite: !tr, toneMapped: false, blending: o.add ? T.AdditiveBlending : T.NormalBlending }); };
const UP = T ? new T.Vector3(0, 1, 0) : null, _d = T ? new T.Vector3() : null;
function seg(m, ax, ay, az, bx, by, bz) { _d.set(bx - ax, by - ay, bz - az); const len = _d.length() || 1e-6; m.position.set(ax, ay, az); m.scale.set(1, len, 1); m.quaternion.setFromUnitVectors(UP, _d.divideScalar(len)); return m; }
const rod = (X, r, c, o) => X.cyl(r, r, 1, c, Object.assign({ seg: 10 }, o || {}));
const line = (X, a, b, r, c, o) => seg(rod(X, r, c, o), a[0], a[1], a[2], b[0], b[1], b[2]);
// унжсан утас (X.wire-тэй адил, гэхдээ g-д нэмэхгүй — буцаасан mesh-ийг өөрөө нэмнэ)
function sagw(X, a, b, c = "#1f2937", sag = 0.1, r = 0.01) { const m = [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - sag, (a[2] + b[2]) / 2];
  return X.tube([a, [lerp(a[0], m[0], 0.5), lerp(a[1], m[1], 0.7), lerp(a[2], m[2], 0.5)], m, [lerp(b[0], m[0], 0.5), lerp(b[1], m[1], 0.7), lerp(b[2], m[2], 0.5)], b], r, c, { seg: 12 }); }
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
function shadow(g) { g.traverse((m) => { if (m.isMesh && !m.material.transparent && !m.isInstancedMesh) { m.castShadow = true; m.receiveShadow = true; } }); return g; }
// сийдтэй санамсаргүй тоо (mulberry32) ба Гауссын шуугиан — хамтрагчид ижил дараалал авна
function rng(seed) { let s = (seed >>> 0) || 1; const r = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  r.g = () => { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * r()); }; r.seed = (v) => { s = (v >>> 0) || 1; }; return r; }
// комплекс тоо [re, im]
const C = (a, b = 0) => [a, b], cadd = (a, b) => [a[0] + b[0], a[1] + b[1]], csub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const cmul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
const cdiv = (a, b) => { const d = b[0] * b[0] + b[1] * b[1] || 1e-30; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; };
const cabs = (a) => Math.hypot(a[0], a[1]), cang = (a) => Math.atan2(a[1], a[0]), cpol = (m, a) => [m * Math.cos(a), m * Math.sin(a)], cconj = (a) => [a[0], -a[1]];
// шугаман тэгшитгэлийн систем (Гауссын арга, гол элемент сонгох): бодит ба комплекс. Сингуляр бол null
function gsolve(A0, b0) {
  const n = b0.length, A = A0.map((r) => r.slice()), b = b0.slice();
  for (let k = 0; k < n; k++) {
    let p = k; for (let i = k + 1; i < n; i++) if (Math.abs(A[i][k]) > Math.abs(A[p][k])) p = i;
    if (Math.abs(A[p][k]) < 1e-14) return null;
    [A[k], A[p]] = [A[p], A[k]]; [b[k], b[p]] = [b[p], b[k]];
    for (let i = k + 1; i < n; i++) { const f = A[i][k] / A[k][k]; if (!f) continue; for (let j = k; j < n; j++) A[i][j] -= f * A[k][j]; b[i] -= f * b[k]; }
  }
  const x = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) { let s = b[i]; for (let j = i + 1; j < n; j++) s -= A[i][j] * x[j]; x[i] = s / A[i][i]; }
  return x.every(Number.isFinite) ? x : null;
}
function cgsolve(A0, b0) {
  const n = b0.length, A = A0.map((r) => r.map((z) => z.slice())), b = b0.map((z) => z.slice());
  for (let k = 0; k < n; k++) {
    let p = k; for (let i = k + 1; i < n; i++) if (cabs(A[i][k]) > cabs(A[p][k])) p = i;
    if (cabs(A[p][k]) < 1e-14) return null;
    [A[k], A[p]] = [A[p], A[k]]; [b[k], b[p]] = [b[p], b[k]];
    for (let i = k + 1; i < n; i++) { const f = cdiv(A[i][k], A[k][k]); for (let j = k; j < n; j++) A[i][j] = csub(A[i][j], cmul(f, A[k][j])); b[i] = csub(b[i], cmul(f, b[k])); }
  }
  const x = new Array(n);
  for (let i = n - 1; i >= 0; i--) { let s = b[i]; for (let j = i + 1; j < n; j++) s = csub(s, cmul(A[i][j], x[j])); x[i] = cdiv(s, A[i][i]); }
  return x;
}

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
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
  const yt = o.yt || (o.logy ? [0.001, 0.01, 0.1, 1, 10, 100, 1000, 1e4].filter((v) => v >= ya * 0.999 && v <= yb * 1.001) : ticks(ya, yb, o.ny || 4));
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
// HMI-ийн гарчигтай хүрээ
function panel(c, x, y, w, h, title, o = {}) { rr(c, x, y, w, h, 12); c.fillStyle = o.bg || "#0f172a"; c.fill(); c.strokeStyle = o.bd || "#334155"; c.lineWidth = 2; c.stroke(); if (title) txt(c, title, x + 14, y + 20, { f: F(o.fs || 19, 800), c: o.tc || "#7dd3fc" }); }
const fmtT = (h) => { h = ((h % 24) + 24) % 24; const H = Math.floor(h), m = Math.floor((h - H) * 60); return `${String(H).padStart(2, "0")}:${String(m).padStart(2, "0")}`; };
const vcol = (v, lo = 0.9, hi = 1.1) => v <= 0 ? "#334155" : v > hi ? "#dc2626" : v > hi - 0.03 ? "#f59e0b" : v < lo ? "#7c3aed" : v < lo + 0.03 ? "#60a5fa" : "#22c55e";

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
// гэрэлт дохио: {g, set(on, hex?)}
function lamp(X, hex = "#22c55e", r = 0.09, o = {}) {
  const m = own(X, hex, { r: 0.3, e: hex, ei: 0 }), g = new T.Group();
  const base = X.cyl(r * 1.25, r * 1.25, 0.06, "#1f2937", { seg: 16 }); base.rotation.x = Math.PI / 2; g.add(base);
  const lens = new T.Mesh(new T.SphereGeometry(r, 16, 10, 0, TAU, 0, Math.PI / 2), m); lens.rotation.x = Math.PI / 2; lens.position.z = 0.06; g.add(lens);
  let st = null, hc = hex;
  return { g, m, set(on, hx) { const c = hx || hex; if (st === on && hc === c) return; st = on; if (hc !== c) { hc = c; m.color.copy(X.col(c)); m.emissive.copy(X.col(c)); } m.emissiveIntensity = on ? (o.ei || 1.6) : 0.02; } };
}
// аппаратын шүүгээ
function cabinet(X, w, h, d, hex = "#d4d9df", o = {}) {
  const g = new T.Group(); g.add(X.rbox(w, h, d, 0.04, hex, { r: 0.55, m: 0.15 }));
  const nd = o.doors || 1, dw = w / nd;
  for (let i = 0; i < nd; i++) {
    const s = X.box(0.012, h * 0.94, 0.01, "#6b7280"); s.position.set(-w / 2 + dw * i + 0.02, h * 0.03, d / 2 + 0.004); if (i) g.add(s);
    const hd = X.box(0.04, 0.2, 0.04, "#374151", { m: 0.5 }); hd.position.set(-w / 2 + dw * (i + 1) - 0.1, h * 0.48, d / 2 + 0.02); g.add(hd);
  }
  if (o.plinth !== false) { const p = X.box(w, 0.1, d * 0.96, "#1f2937"); g.add(p); }
  return g;
}
// фарфор изолятор
function bushing(X, h, r = 0.08, hex = "#8a5a3c") {
  const pts = [[0.001, 0]], n = Math.max(3, Math.round(h / (r * 1.3)));
  for (let i = 0; i < n; i++) { const y0 = h * i / n, y1 = h * (i + 0.5) / n; pts.push([r, y0], [r * 1.9, y0 + (y1 - y0) * 0.45], [r * 1.9, y0 + (y1 - y0) * 0.7], [r, y1]); }
  pts.push([r * 0.7, h], [0.001, h]);
  const g = new T.Group(); g.add(X.lathe(pts, hex, { r: 0.25, seg: 14 }));
  return g;
}
// өгөгдөл / чадлын урсгал (зам дагуу гүйх бөмбөлгүүд): {mesh, path(pts), set(on, хурд нэгж/с, тоо, чиглэл ±1), tick(dt)} — нэг InstancedMesh
function flow(X, n = 18, r = 0.06, hex = "#22d3ee") {
  const mm = basic(X, { c: hex, op: 0.95, add: true }), im = new T.InstancedMesh(new T.SphereGeometry(r, 10, 8), mm, n);
  im.renderOrder = 5; im.frustumCulled = false;
  const m4 = new T.Matrix4(), v = new T.Vector3(); let V = [], Ls = [0], tot = 1, ph = 0, on = false, sp = 1, k = n, dir = 1, vis = true;
  const at = (d) => { let i = 1; while (i < Ls.length - 1 && Ls[i] < d) i++; const u = (d - Ls[i - 1]) / Math.max(1e-6, Ls[i] - Ls[i - 1]); v.lerpVectors(V[i - 1], V[i], clamp(u, 0, 1)); return v; };
  const hide = () => { for (let i = 0; i < n; i++) { m4.makeScale(0, 0, 0); im.setMatrixAt(i, m4); } im.instanceMatrix.needsUpdate = true; };
  const P = { mesh: im, mat: mm,
    path(pts) { V = pts.map((p) => new T.Vector3(p[0], p[1], p[2])); Ls = [0]; for (let i = 1; i < V.length; i++) Ls.push(Ls[i - 1] + V[i].distanceTo(V[i - 1])); tot = Ls[Ls.length - 1] || 1; return P; },
    set(o, s = 1, cnt = n, d = 1) { on = !!o && V.length > 1; sp = Math.abs(fin(s, 1)); k = clamp(Math.round(fin(cnt, n)), 0, n); dir = d < 0 ? -1 : 1; },
    color(hex) { mm.color.copy(X.col(hex)); },
    tick(dt) { if (!on) { if (vis) { hide(); vis = false; } return; } vis = true; ph = (ph + dt * sp / tot) % 1;
      for (let i = 0; i < n; i++) { if (i >= k) m4.makeScale(0, 0, 0); else { let f = (i / Math.max(1, k) + ph) % 1; if (dir < 0) f = 1 - f; const p = at(f * tot); m4.makeScale(1, 1, 1); m4.setPosition(p.x, p.y, p.z); } im.setMatrixAt(i, m4); }
      im.instanceMatrix.needsUpdate = true; } };
  hide(); return P;
}
// модон/бетон багана (0.4 кВ: 4 утас, 10 кВ: 3 изолятор) → {g, tops: [[x,y,z] локал]}
function pole(X, h = 2.2, o = {}) {
  const g = new T.Group(), n = o.n || 3, w = o.w || 0.7;
  g.add(X.cyl(0.045, 0.06, h, o.c || "#8b6b4a", { seg: 10, r: 0.8 }));
  const arm = X.box(w, 0.06, 0.07, "#475569", { m: 0.4 }); arm.position.y = h - 0.14; g.add(arm);
  const tops = [];
  for (let i = 0; i < n; i++) { const x = -w / 2 + 0.06 + i * (w - 0.12) / Math.max(1, n - 1), ins = X.cyl(0.025, 0.03, 0.1, o.ins || "#e2e8f0", { seg: 8 }); ins.position.set(x, h - 0.08, 0); g.add(ins); tops.push([x, h + 0.02, 0]); }
  return { g, tops, h };
}
// хайрцган дэд станц (КТП 10/0.4 кВ)
function kiosk(X, o = {}) {
  const g = new T.Group(), w = o.w || 1.2, h = o.h || 1.05, d = o.d || 0.85;
  g.add(X.rbox(w, h, d, 0.03, o.c || "#cbd5e1", { r: 0.6 }));
  const roof = X.box(w + 0.12, 0.06, d + 0.12, "#64748b"); roof.position.y = h; g.add(roof);
  [-1, 1].forEach((s) => { const dr = X.box(w * 0.42, h * 0.8, 0.01, "#94a3b8"); dr.position.set(s * w * 0.23, 0.06, d / 2 + 0.006); g.add(dr); });
  const sign = X.text("⚡ " + (o.label || "10/0.4 кВ"), { w: w * 0.55, size: 44, color: "#111827", bg: "#facc15" }); sign.position.set(0, h * 0.72, d / 2 + 0.014); g.add(sign);
  return g;
}
// холбооны цамхаг (LTE / RF): {g, lamp, top}
function tower(X, h = 4.2) {
  const g = new T.Group(), c = "#cbd5e1";
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => g.add(line(X, [a * 0.32, 0, b * 0.32], [a * 0.06, h, b * 0.06], 0.022, c, { m: 0.6 })));
  for (let k = 1; k < 7; k++) { const y = h * k / 7, s = lerp(0.32, 0.06, k / 7); [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]].forEach(([a, b, cc, d]) => g.add(line(X, [a * s, y, b * s], [cc * s, y, d * s], 0.012, c))); }
  [0, 2.1, 4.2].forEach((a) => { const p = X.box(0.08, 0.42, 0.04, "#f8fafc"); p.position.set(Math.sin(a) * 0.13, h - 0.62, Math.cos(a) * 0.13); p.rotation.y = a; g.add(p); });
  const dish = X.cyl(0.14, 0.05, 0.08, "#e5e7eb", { seg: 16 }); dish.rotation.x = Math.PI / 2; dish.position.set(0, h - 1.2, 0.18); g.add(dish);
  const lp = lamp(X, "#ef4444", 0.05); lp.g.rotation.x = -Math.PI / 2; lp.g.position.y = h + 0.02; g.add(lp.g);
  return { g, lamp: lp, top: [0, h - 0.5, 0] };
}
// айлын байшин (дээврийн PV, тоолуур, цонхны гэрэл): {g, pv, pvM, winM, meter, ring, evc}
function house(X, o = {}) {
  const g = new T.Group(), w = o.w || 0.8, h = o.h || 0.5, d = o.d || 0.6, wall = o.c || "#f1e7d8";
  g.add(X.box(w, h, d, wall, { r: 0.85 }));
  const rf = o.roof || "#9f3a2c", rs = 0.55, half = d / 2 + 0.06, sl = half / Math.cos(rs);
  [-1, 1].forEach((s) => { const r = X.box(w + 0.1, 0.035, sl, rf, { r: 0.7 }); r.rotation.x = s * rs; r.position.set(0, h + Math.tan(rs) * half / 2 - 0.02, s * half / 2); g.add(r); });
  const gab = new T.Shape(); gab.moveTo(-d / 2, 0); gab.lineTo(d / 2, 0); gab.lineTo(0, Math.tan(rs) * d / 2); gab.closePath();
  const gg = new T.ShapeGeometry(gab); [-1, 1].forEach((s) => { const m = new T.Mesh(gg, X.mat(wall, { r: 0.85, side: 2 })); m.rotation.y = Math.PI / 2; m.position.set(s * w / 2, h, 0); g.add(m); });
  const winM = own(X, "#1e293b", { r: 0.3, e: "#fde68a", ei: 0 });
  [-0.2, 0.2].forEach((x) => { const wn = new T.Mesh(new T.PlaneGeometry(0.16, 0.14), winM); wn.position.set(x * w / 0.8, h * 0.55, d / 2 + 0.004); g.add(wn); });
  const door = X.box(0.13, 0.26, 0.01, "#7c4a2d"); door.position.set(w * 0.02, 0, d / 2 + 0.003); g.add(door);
  const pvM = own(X, "#1e3a8a", { r: 0.25, m: 0.4, e: "#3b82f6", ei: 0 });
  const ps = o.pvBack ? -1 : 1, pv = new T.Mesh(new T.BoxGeometry(w * 0.82, 0.018, sl * 0.7), pvM); pv.rotation.x = ps * rs; pv.position.set(0, h + Math.tan(rs) * half / 2 + 0.012, ps * half / 2); g.add(pv); pv.visible = !!o.pv;
  const meter = lamp(X, "#22c55e", 0.025); meter.g.position.set(-w / 2 + 0.1, h * 0.45, d / 2 + 0.01); g.add(meter.g);
  const mb = X.box(0.09, 0.12, 0.03, "#f8fafc"); mb.position.set(-w / 2 + 0.1, h * 0.32, d / 2 + 0.008); g.add(mb);
  const ring = new T.Mesh(new T.RingGeometry(0.18, 0.25, 28), basic(X, { c: "#22c55e", op: 0.9, side: true })); ring.rotation.x = -Math.PI / 2; ring.position.set(0, 0.015, d / 2 + 0.28); g.add(ring);
  let evc = null;
  if (o.ev) { evc = new T.Group(); const p = X.box(0.08, 0.32, 0.06, "#0f766e"); evc.add(p); const l = lamp(X, "#22d3ee", 0.022); l.g.position.set(0, 0.25, 0.035); evc.add(l.g); evc.lamp = l;
    const car = X.rbox(0.42, 0.14, 0.22, 0.05, o.carC || "#2563eb", { r: 0.3, m: 0.4 }); car.position.set(0.32, 0.02, 0.05); evc.add(car); evc.car = car; evc.position.set(w / 2 + 0.12, 0, d / 2 - 0.05); g.add(evc); }
  return { g, pv, pvM, winM, meter, ring, evc, mb, w, h, d };
}

/* ======================= нийтлэг загвар: сүлжээ, профайл ======================= */
// Радиаль сүлжээний ачааллын урсгал — backward–forward sweep (фазын орлуулах схем, тэгш хэмт 3 фаз, тогтмол чадал / ZIP).
// net = {n, par[], R[], X[]} — салбар i: par[i] → i (i = 1…n−1, par[i] < i); S[i] = [P, Q] зангилааны 3 фазын хэрэглээ (Вт, вар; үйлдвэрлэл < 0)
// U0 — эх үүсвэрийн шугамын хүчдэл (В); o.open — нээлттэй салбарууд (Set), o.zip — [z, i, p] ачааллын хүчдэлээс хамаарал
// → {V[] шугамын В, u[] pu (U_n = o.Un), I[] салбарын А, loss Вт, P0, Q0 (эх үүсвэрээс авах), dead[], it}
function bfsweep(net, S, U0, o = {}) {
  const n = net.n, E = U0 / SQ3, Un = o.Un || U0, open = o.open, zip = o.zip;
  const dead = new Array(n).fill(false);
  for (let i = 1; i < n; i++) dead[i] = dead[net.par[i]] || !!(open && open.has(i));
  const Vr = new Float64Array(n).fill(E), Vi = new Float64Array(n), Jr = new Float64Array(n), Ji = new Float64Array(n);
  let it = 0, err = 1;
  for (; it < 60 && err > 1e-7 * E; it++) {
    Jr.fill(0); Ji.fill(0);
    for (let i = n - 1; i >= 1; i--) {
      if (dead[i]) continue;
      let P = S[i][0] / 3, Q = S[i][1] / 3;
      const d = Vr[i] * Vr[i] + Vi[i] * Vi[i] || 1e-9;
      if (zip) { const u = Math.sqrt(d) / (Un / SQ3), f = zip[0] * u * u + zip[1] * u + zip[2]; P *= f; Q *= f; }
      Jr[i] += (P * Vr[i] + Q * Vi[i]) / d; Ji[i] += (P * Vi[i] - Q * Vr[i]) / d;
      const p = net.par[i]; Jr[p] += Jr[i]; Ji[p] += Ji[i];
    }
    err = 0;
    for (let i = 1; i < n; i++) {
      if (dead[i]) continue;
      const p = net.par[i], R = net.R[i], Xx = net.X[i];
      const nr = Vr[p] - (R * Jr[i] - Xx * Ji[i]), ni = Vi[p] - (R * Ji[i] + Xx * Jr[i]);
      err = Math.max(err, Math.abs(nr - Vr[i]) + Math.abs(ni - Vi[i])); Vr[i] = nr; Vi[i] = ni;
    }
  }
  const V = [], u = [], I = [], ang = []; let loss = 0;
  for (let i = 0; i < n; i++) { const m = dead[i] ? 0 : Math.hypot(Vr[i], Vi[i]) * SQ3; V.push(m); u.push(m / Un); ang.push(Math.atan2(Vi[i], Vr[i])); const ia = dead[i] || !i ? 0 : Math.hypot(Jr[i], Ji[i]); I.push(ia); if (i) loss += 3 * ia * ia * net.R[i]; }
  let J0r = 0, J0i = 0; for (let i = 1; i < n; i++) if (net.par[i] === 0 && !dead[i]) { J0r += Jr[i]; J0i += Ji[i]; }
  return { V, u, I, ang, loss, P0: 3 * E * J0r, Q0: -3 * E * J0i, dead, it, ok: err <= 1e-4 * E };
}
// 10/0.4 кВ-ын КТП (250 кВА, u_k 4 %) + 0.4 кВ-ын кабель 4×95 Al (0.38 + j0.075 Ом/км), 12 зангилаа × 35 м
// зангилаа: 0 — 10 кВ (НХ-д шилжүүлсэн), 1 — 0.4 кВ-ын шин, 2…13 — фидерийн зангилаа (айл бүрт 3 өрх)
function lvFeeder(o = {}) {
  const N = o.nodes || 12, len = o.len || 0.035, Sn = o.Sn || 250e3, uk = 0.04, Pk = o.Pk || 3250, Zb = 400 * 400 / Sn;
  const Rt = Pk / Sn * Zb, Xt = Math.sqrt((uk * Zb) ** 2 - Rt * Rt);
  const par = [0, 0], R = [0, Rt + 0.00016], Xs = [0, Xt + 0.0008], dist = [0, 0];
  for (let k = 0; k < N; k++) { par.push(k + 1); R.push((o.r || 0.38) * len); Xs.push((o.x || 0.075) * len); dist.push((k + 1) * len * 1000); }
  return { n: N + 2, par, R, X: Xs, dist, Sn, Iz: o.Iz || 215, N, Rt, Xt };
}
// Айл, PV, EV-ийн хоногийн профайл (15 минут, 96 алхам). season: "sum" | "win"; r — rng
const NST = 96;
function hhDay(r, season = "sum", o = {}) {
  const sc = 0.4 + 0.5 * r(), sh = (r() - 0.5) * 1.5, win = season === "win", ld = new Float64Array(NST);
  const ga = (h, c, w) => Math.exp(-0.5 * ((h - c) / w) ** 2);
  for (let k = 0; k < NST; k++) {
    const h = k / 4;
    let p = 0.22 + 0.06 * Math.sin(h * 1.7) + 0.75 * ga(h, 7.6 + sh * 0.5, 0.9) + 0.35 * ga(h, 13 + sh, 1.2) + 1.55 * ga(h, 19.6 + sh, 1.7);
    if (win) p = p * 1.35 + 0.9 * (h >= 21 || h < 6 ? 1 : 0) * (0.7 + 0.3 * Math.sin(h));   // шөнийн тарифаар цахилгаан халаагуур
    ld[k] = Math.max(0.08, p * sc * (1 + 0.12 * r.g()));
  }
  return ld;
}
// PV-ийн гаралт (кВт/кВтп): Улаанбаатар 47.9° ӨӨ, нарны үд ≈ 13:00 (UTC+8); cloud — үүлшилт 0…1
function pvDay(r, season = "sum", cloud = 0.1) {
  const out = new Float64Array(NST), half = season === "win" ? 4.4 : 7.4, pk = season === "win" ? 0.62 : 0.8;
  let cl = 1;
  for (let k = 0; k < NST; k++) { const h = k / 4, x = (h - 13) / half; cl = clamp(cl + (r() - 0.5) * 0.25 * cloud, 1 - cloud * 0.9, 1);
    out[k] = Math.abs(x) < 1 ? pk * Math.pow(Math.cos(x * Math.PI / 2), 1.5) * (cloud > 0.05 ? cl : 1) : 0; }
  return out;
}
// EV: ирэх цаг ~ N(18.3, 1.1) ц, 7.4 кВт, 6–16 кВт·ц; smart — 23:00-оос 3.7 кВт-аар
function evDay(r, smart) {
  const out = new Float64Array(NST), arr = clamp(18.3 + 1.1 * r.g(), 15, 22.5), E = 6 + 10 * r(), Pc = smart ? 3.7 : 7.4;
  let left = E, k = Math.floor((smart ? Math.max(arr, 23 + r()) : arr) * 4);
  for (let g = 0; g < NST && left > 0; g++, k++) { const kk = k % NST, p = Math.min(Pc, left / 0.25); out[kk] += p; left -= p * 0.25; }
  return out;
}
// хорооллын 3D загвар: КТП → 0.4 кВ-ын агаарын шугам (багана) → n байшин (гудамжны хоёр талд ээлжлэн)
// → {g, nodes: [{x, z, h (house), top: [x,y,z]}], kp (КТП), poles, lineTop(i) — шугамын цэг, path(i0, i1)}
function hood(X, o = {}) {
  const g = new T.Group(), n = o.n || 12, x0 = o.x0 ?? -5.4, x1 = o.x1 ?? 7.2, zs = o.z ?? 0, ph = o.ph || 1.5;
  const kp = kiosk(X, { label: o.kLabel || "10/0.4 кВ" }); kp.position.set(x0 - 1.4, 0, zs - 0.2); g.add(kp); X.tag(kp, o.kTag || "Хайрцган дэд станц (КТП) 10/0.4 кВ, 250 кВА, u_k = 4 %");
  const nodes = [], poles = [], cols = ["#f1e7d8", "#e0ecf5", "#f5e1d3", "#e8f0dc", "#efe3f1"], roofs = ["#9f3a2c", "#3f4b5b", "#7a3e2a", "#2f5d50", "#8a5a2b"];
  const px = (i) => lerp(x0, x1, n > 1 ? i / (n - 1) : 0);
  for (let i = 0; i < n; i++) {
    const x = px(i), side = i % 2 ? 1 : -1, hz = zs + side * (o.hz || 1.05);
    const P = pole(X, ph, { n: 4, w: 0.5 }); P.g.position.set(x, 0, zs); g.add(P.g); poles.push(P);
    const hs = house(X, { pv: false, pvBack: side > 0, ev: typeof o.ev === "function" ? o.ev(i) : !!o.ev, c: cols[i % 5], roof: roofs[(i * 3) % 5] }); hs.g.position.set(x, 0, hz); if (side > 0) hs.g.rotation.y = Math.PI; g.add(hs.g);
    // үйлчилгээний утас (багана → байшингийн тоолуур)
    const mp = [x + (side > 0 ? 0.3 : -0.3), hs.h * 0.55, hz - side * (hs.d / 2 + 0.01)];
    g.add(sagw(X, [x, ph, zs], mp, "#111827", 0.08, 0.008));
    nodes.push({ x, z: hz, h: hs, top: [x, ph + 0.02, zs], side });
  }
  // 4 утсан (L1 L2 L3 N) агаарын шугам
  const wy = [0.18, 0.06, -0.06, -0.18];
  for (let i = 0; i < n; i++) { const a = i ? [px(i - 1), ph + 0.02, zs] : [x0 - 1.4, 1.05, zs - 0.2]; const b = [px(i), ph + 0.02, zs];
    wy.forEach((dz, k) => g.add(sagw(X, [a[0], a[1], a[2] + (i ? dz : dz * 0.5)], [b[0], b[1], b[2] + dz], k === 3 ? "#64748b" : "#1f2937", i ? 0.1 : 0.05, 0.01))); }
  const lineTop = (i) => i < 0 ? [x0 - 1.4, 1.1, zs - 0.2] : [px(i), ph + 0.06, zs];
  return { g, nodes, kp, poles, lineTop, px,
    path(i0, i1) { const pts = [lineTop(i0)]; const s = i1 >= i0 ? 1 : -1; for (let i = i0 + s; s > 0 ? i <= i1 : i >= i1; i += s) pts.push(lineTop(i)); return pts; } };
}

const ME = {};

/* ======================================================================
   arch — Smart Grid архитектур: SGAM, холбооны орчин, саатал / найдвартай байдал, GOOSE, кибер бүсчлэл
   ====================================================================== */
const SG_DOM = ["Үйлдвэрлэл", "Дамжуулалт", "Түгээлт", "DER", "Хэрэглэгч"];
const SG_ZON = ["Процесс", "Талбар", "Станц", "Ашиглалт", "Байгууллага", "Зах зээл"];
const SG_LAY = ["Компонент", "Холбоо", "Мэдээлэл", "Функц", "Бизнес"];
const SG_LC = ["#64748b", "#0891b2", "#7c3aed", "#16a34a", "#d97706"];
const SG_LD = ["физик төхөөрөмж: тоолуур, IED, RTU, инвертер, сервер", "протокол ба сүлжээ: IEC 61850, IEC 60870-5-104, DLMS, OpenADR, TCP/IP", "өгөгдлийн загвар: IEC 61850 LN, CIM (IEC 61968/61970), COSEM OBIS", "хэрэглээний функц: хамгаалалт, SCADA, AMI, DR, FLISR, VVO", "бизнесийн зорилго, зохицуулалт, зах зээлийн дүрэм"];
// хэрэглээ: хэмжээ (байт), давтамж (зурвас/с), шаардлага (мс), тэргүүлэх эрх (802.1p), SGAM нүд [домэйн, бүс], давхарга бүрийн элемент
const APPS = {
  goose: { n: "Хамгаалалтын GOOSE (IED → IED)", size: 200, rate: 10, req: 4, prio: true, l2: true, cells: [[1, 0], [1, 1], [1, 2], [2, 0], [2, 1], [2, 2]], src: "ied", dst: "rec",
    lay: ["IED, таслуур (XCBR), реклоузер", "IEC 61850-8-1 GOOSE (L2 multicast, VLAN, 802.1p = 4), PRP/HSR; станц хооронд R-GOOSE (90-5)", "LN: PTOC, PTRC, XCBR, GGIO; GoCB, dataset", "Хамгаалалт, блоклол, FLISR тусгаарлалт", "Тасралтын хугацаа (SAIDI), сүлжээний дүрэм"] },
  sv: { n: "Sampled Values (IEC 61850-9-2, 8 урсгал × 4 кГц)", size: 150, rate: 32000, req: 3, prio: true, l2: true, cells: [[1, 0], [1, 1], [2, 0], [2, 1]], src: "mu", dst: "ied",
    lay: ["CT/VT, merging unit, IED", "IEC 61850-9-2 SV (process bus), PTP IEEE 1588 цаг", "9-2LE: 80 түүвэр/үе, хэмжилтийн чанарын тэмдэг", "Хамгаалалт ба хэмжилт", "Дэд станцын дижиталчлал (зэс кабель хэмнэлт)"] },
  scada: { n: "SCADA санал асуулга (IEC 60870-5-104)", size: 300, rate: 1, req: 1000, cells: [[1, 2], [1, 3], [2, 2], [2, 3]], src: "rtu", dst: "cc",
    lay: ["RTU / gateway, SCADA сервер", "IEC 60870-5-104 (TCP 2404), IEC 61850 MMS, DNP3", "Цэгийн жагсаалт, CIM (IEC 61970)", "Хяналт, удирдлага, дохиолол", "Диспетчерийн журам, найдвартай ажиллагаа"] },
  pmu: { n: "PMU синхрофазор (IEEE C37.118, 50 кадр/с)", size: 100, rate: 50, req: 50, cells: [[0, 1], [1, 1], [1, 2], [1, 3], [2, 2]], src: "pmu", dst: "cc",
    lay: ["PMU, GPS цаг, PDC", "IEEE C37.118.2, IEC 61850-90-5 R-SV", "Синхрофазор U∠θ, f, ROCOF", "WAMS, хэлбэлзлийн хяналт, төлөв үнэлгээ", "Системийн тогтвортой байдал"] },
  ami: { n: "AMI тоолуур унших (DLMS/COSEM, 15 мин профайл)", size: 2000, rate: 0.22, req: 4500, cells: [[4, 0], [4, 1], [2, 2], [2, 3], [4, 4], [2, 4]], src: "met", dst: "cc", via: "dcu",
    lay: ["Ухаалаг тоолуур, DCU, HES, MDM", "G3-PLC / Wi-SUN RF mesh / LTE-M; DLMS/COSEM (IEC 62056)", "COSEM OBIS (1.8.0, 1.8.1…), IEC 61968-9", "Тооцоо, ачааллын профайл, алсаас салгах", "Төлбөр тооцоо, алдагдал бууруулах"] },
  dr: { n: "Demand response дохио (OpenADR 2.0b)", size: 1500, rate: 0.1, req: 4000, cells: [[3, 1], [4, 0], [4, 1], [3, 3], [4, 4], [4, 5], [3, 5]], src: "cc", dst: "met",
    lay: ["Гэрийн EMS, термостат, EV цэнэглэгч, агрегатор", "OpenADR 2.0b (HTTPS/XMPP), IEEE 2030.5", "EiEvent, үнийн дохио", "Оргил бууруулах, уян хатан чадал", "Динамик тариф, уян хатан байдлын зах зээл"] },
};
// холбооны орчин: bw (бит/с), proc (мс/үе), base (мс — радио/цөм), per (пакет алдах магадлал/үе), arq (давтан илгээх), recov (мс — замын сэргэлт)
const MED = {
  fiber: { n: "Шилэн кабель (1 Гбит/с Ethernet)", bw: 1e9, proc: 0.008, base: 0, per: 1e-7, arq: false, prop: 0.005, recov: 0 },
  plc: { n: "PLC narrowband (G3-PLC, CENELEC-A)", bw: 33e3, proc: 15, base: 0, per: 0.02, arq: true, prop: 0.005, recov: 3000, perKm: 0.012 },
  rf: { n: "RF mesh (Wi-SUN, IEEE 802.15.4g)", bw: 150e3, proc: 6, base: 0, per: 0.02, arq: true, prop: 0.0033, recov: 2500 },
  lte: { n: "LTE (4G нийтийн сүлжээ)", bw: 10e6, proc: 0.02, base: 22, per: 0.004, arq: true, prop: 0.005, recov: 8000, radio: true },
  sat: { n: "VSAT хиймэл дагуул (GEO)", bw: 2e6, proc: 0.02, base: 270, per: 0.01, arq: true, prop: 0, recov: 10000, radio: true },
};
ME.arch = (X) => {
  const R = rng(61850); let msgs = [], stat = null, failOn = false, stormT = 0, attack = null, selCell = null, dirty = true, cbOpen = false, seed = 1;
  const A = () => APPS[X.p.app], M = () => MED[X.p.med];
  const secB = () => (X.p.sec === "mac" ? 32 : X.p.sec === "tls" ? (A().l2 ? 0 : 41) : 0);
  function util(extra = 0) { const a = A(), m = M(); return clamp(+X.p.bg / 100 + a.rate * (a.size + secB()) * 8 / m.bw + extra, 0, 5); }
  // нэг зурвасын дамжих хугацаа (мс) эсвэл null (алдагдсан)
  function transit(r, rho, dead) {
    const a = A(), m = M(), hops = +X.p.hops, size = a.size + secB(), tx = size * 8 / m.bw * 1000, km = +X.p.km;
    if (dead) return null;
    let lat = m.base + km * m.prop + (m.radio ? 0 : 0);
    const radioHops = m.radio ? 1 : hops;
    for (let h = 0; h < hops; h++) {
      const isRadio = h < radioHops, bw = isRadio ? m.bw : 1e9, txh = isRadio ? tx : size * 8 / 1e9 * 1000, proc = isRadio ? m.proc : 0.008;
      if (!a.prio && rho >= 0.999 && isRadio) return null;               // дараалал дүүрсэн — пакет хаягдана
      const qm = a.prio ? 0.5 * 1500 * 8 / bw * 1000 * Math.min(rho, 1) : txh * Math.min(rho, 0.995) / (1 - Math.min(rho, 0.995));
      lat += proc + txh + (qm > 0 ? -Math.log(1 - r() * 0.9999) * qm : 0) + (isRadio && m.radio ? 6 * r() : 0);
      const per = isRadio ? Math.min(0.5, m.per + (m.perKm || 0) * km / hops + (rho > 0.9 ? (rho - 0.9) * 0.5 : 0)) : 1e-7;
      if (r() < per) { if (!(m.arq && isRadio) || a.l2) return null; let ok = false; for (let k = 0; k < 3 && !ok; k++) { lat += proc + txh + (m.radio ? 8 : 4 * proc) * (1 + r()); ok = r() >= per; } if (!ok) return null; }
    }
    if (X.p.sec === "tls" && !a.l2) lat += 0.8; if (X.p.sec === "mac") lat += a.l2 ? 0.15 : 0.3;
    if (!a.l2) lat += 0.3;   // бүсийн галт хана (IEC 62443 conduit)
    return lat;
  }
  function simulate(n = 400, o = {}) {
    const a = A(), m = M(), r = rng(1000 + seed++), red = X.p.red, iv = Math.max(1000 / a.rate, 0.25);
    const recov = red === "prp" ? 0 : red === "rstp" ? (X.p.med === "fiber" ? 250 : m.recov) : (X.p.med === "rf" ? m.recov : Infinity);
    const fIdx = o.fail ? Math.floor(n * 0.35) : -1, fN = fIdx < 0 ? 0 : recov === Infinity ? n : Math.ceil(recov / iv);
    const out = [];
    for (let i = 0; i < n; i++) {
      const storm = o.storm && i > n * 0.4 && i < n * 0.7 ? 0.6 : 0, rho = util(storm);
      const dead = fIdx >= 0 && i >= fIdx && i < fIdx + fN;
      let lat = transit(r, rho, dead);
      if (a.l2 && X.p.app === "goose" && lat == null && !dead) { let off = 0, dt = 2; for (let k = 0; k < 7 && lat == null; k++) { off += dt; dt *= 2; const l2 = transit(r, rho, false); if (l2 != null) lat = off + l2; } }   // GOOSE давталт 2, 4, 8… мс
      out.push(lat);
    }
    const ok = out.filter((v) => v != null).sort((p, q) => p - q), q = (f) => ok.length ? ok[Math.min(ok.length - 1, Math.floor(f * ok.length))] : NaN;
    const mean = ok.reduce((s, v) => s + v, 0) / Math.max(1, ok.length), loss = 1 - ok.length / n, late = out.filter((v) => v != null && v > a.req).length / n;
    const pass = loss + late <= (X.p.app === "goose" || X.p.app === "sv" ? 1e-4 : 0.01) * 1.0001 && q(0.99) <= a.req;
    return { out, mean, p50: q(0.5), p99: q(0.99), max: ok.length ? ok[ok.length - 1] : NaN, loss, late, pass, n, avail: 1 - loss - late, bwNeed: a.rate * (a.size + secB()) * 8 };
  }

  /* ---------------- 3D: SGAM шоо ---------------- */
  const floor = X.box(16, 0.05, 7, "#e2e8f0", { r: 0.95 }); X.add(floor, 0, -0.045, 0);
  const SG = new T.Group(); X.add(SG, -5.0, 0, 0.1);
  const cw = 0.74, ch = 0.46, cellG = new T.PlaneGeometry(cw - 0.05, ch - 0.05), LY = (l) => 0.35 + l * 0.78;
  const mBase = SG_LC.map((c) => basic(X, { c, op: 0.32, side: true })), mHl = SG_LC.map((c) => basic(X, { c, op: 0.9, side: true })), mSel = basic(X, { c: "#f8fafc", op: 0.95, side: true });
  const cells = [];
  for (let l = 0; l < 5; l++) for (let d = 0; d < 5; d++) for (let z = 0; z < 6; z++) {
    const m = new T.Mesh(cellG, mBase[l]); m.rotation.x = -Math.PI / 2; m.position.set((d - 2) * cw, LY(l), (2.5 - z) * ch); m.renderOrder = 2; SG.add(m);
    X.tag(m, `${SG_LAY[l]} × ${SG_DOM[d]} × ${SG_ZON[z]}`, () => { selCell = [l, d, z]; dirty = true; const a = A(), inF = a.cells.some(([dd, zz]) => dd === d && zz === z);
      X.note(`SGAM: ${SG_LAY[l]} давхарга / ${SG_DOM[d]} домэйн / ${SG_ZON[z]} бүс — ${SG_LD[l]}.${inF ? ` «${a.n}»: ${a.lay[l]}.` : " Сонгосон хэрэглээний ул мөр энэ нүдэнд байхгүй."}`); X.step(0); });
    cells.push({ m, l, d, z });
  }
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => SG.add(line(X, [a * 2.5 * cw, 0.3, b * 3 * ch], [a * 2.5 * cw, LY(4) + 0.05, b * 3 * ch], 0.015, "#94a3b8")));
  SG_LAY.forEach((n, l) => { const t = X.text(n, { w: 0.95, size: 44, color: "#ffffff", bg: SG_LC[l] }); t.position.set(-2.5 * cw - 0.62, LY(l) + 0.12, 3 * ch); SG.add(t); });
  SG_DOM.forEach((n, d) => { const t = X.text(n, { w: 0.68, size: 38, color: "#0f172a", bg: "#ffffffcc" }); t.rotation.x = -Math.PI / 2; t.position.set((d - 2) * cw, 0.06, 3 * ch + 0.28); SG.add(t); });
  SG_ZON.forEach((n, z) => { const t = X.text(n, { w: 0.62, size: 38, color: "#0f172a", bg: "#ffffffcc" }); t.rotation.x = -Math.PI / 2; t.position.set(2.5 * cw + 0.42, 0.06, (2.5 - z) * ch); SG.add(t); });
  const sgT = X.text("SGAM (IEC 63200 / CEN-CENELEC-ETSI)", { w: 2.6, size: 44, color: "#0f172a" }); sgT.position.set(0, LY(4) + 0.45, 3 * ch); SG.add(sgT);

  /* ---------------- 3D: холбооны орчин ---------------- */
  // дэд станц (хашаа, трансформатор, IED шүүгээ, merging unit)
  const sub = new T.Group(); X.add(sub, 0.3, 0, -2.0);
  sub.add(X.box(2.6, 0.03, 1.8, "#cbd5e1"));
  const tr = X.rbox(0.8, 0.7, 0.55, 0.03, "#64748b", { r: 0.5, m: 0.3 }); tr.position.set(-0.75, 0.03, -0.2); sub.add(tr); X.tag(tr, "Хүчний трансформатор 110/10 кВ");
  [-0.25, 0, 0.25].forEach((x) => { const b = bushing(X, 0.3, 0.03); b.position.set(-0.75 + x, 0.73, -0.2); sub.add(b); });
  const mu = X.box(0.22, 0.3, 0.16, "#0e7490"); mu.position.set(-0.1, 0.03, -0.4); sub.add(mu); X.tag(mu, "Merging unit (CT/VT → IEC 61850-9-2 SV)");
  const iedCab = cabinet(X, 0.7, 1.15, 0.4, "#e5e7eb"); iedCab.position.set(0.7, 0.03, -0.45); sub.add(iedCab); X.tag(iedCab, "Хамгаалалтын шүүгээ: IED (IEC 61850), Ethernet свич (PRP), RTU, PMU, галт хана");
  const iedScr = X.screen(0.5, 0.22, { px: 220, bg: "#04110c" }); iedScr.mesh.position.set(0.7, 0.85, -0.24); sub.add(iedScr.mesh);
  const cbL = lamp(X, "#22c55e", 0.05); cbL.g.position.set(0.55, 0.55, -0.24); sub.add(cbL.g);
  const cb = X.box(0.3, 0.55, 0.3, "#94a3b8", { m: 0.4 }); cb.position.set(-0.1, 0.03, 0.35); sub.add(cb); X.tag(cb, "10 кВ-ын таслуур (XCBR) — GOOSE trip-ээр нээгдэнэ");
  const cbArm = X.box(0.05, 0.25, 0.05, "#16a34a"); cbArm.position.set(-0.1, 0.6, 0.35); sub.add(cbArm);
  [[-1.3, -0.9, 1.3, -0.9], [1.3, -0.9, 1.3, 0.9], [1.3, 0.9, -1.3, 0.9], [-1.3, 0.9, -1.3, -0.9]].forEach(([a, b, c, d]) => { for (let k = 0; k <= 6; k++) { const p = X.cyl(0.015, 0.015, 0.45, "#94a3b8", { seg: 6 }); p.position.set(lerp(a, c, k / 6), 0.03, lerp(b, d, k / 6)); sub.add(p); } sub.add(line(X, [a, 0.45, b], [c, 0.45, d], 0.01, "#94a3b8")); });
  // хяналтын төв (SCADA/DMS/HES)
  const cc = new T.Group(); X.add(cc, 6.4, 0, -2.2);
  cc.add(X.rbox(2.0, 1.5, 1.4, 0.05, "#dbeafe", { r: 0.5 }));
  for (let k = 0; k < 4; k++) { const w = X.box(0.3, 0.3, 0.01, "#1e3a8a", { e: "#60a5fa", ei: 0.4 }); w.position.set(-0.7 + k * 0.46, 0.9, 0.71); cc.add(w); }
  const ccT = X.text("Хяналтын төв: SCADA / DMS / HES", { w: 1.9, size: 40, color: "#0f172a" }); ccT.position.set(0, 1.62, 0.6); cc.add(ccT); X.tag(cc.children[0], "Хяналтын төв: SCADA/DMS, AMI head-end (HES), MDM, PDC, DR сервер");
  // LTE цамхаг
  const tw = tower(X, 3.6); X.add(tw.g, 3.6, 0, -0.9); X.tag(tw.g.children[0], "LTE суурь станц (eNodeB) — нийтийн сүлжээ");
  // реклоузер (фидерийн багана) ба хэрэглэгчид
  const recP = pole(X, 2.0); X.add(recP.g, 4.6, 0, 0.9); const recB = X.box(0.26, 0.32, 0.2, "#475569"); recB.position.set(4.6, 1.2, 1.02); X.g.add(recB); X.tag(recB, "Реклоузер + IED (GOOSE / R-GOOSE хүлээн авагч)");
  const dcuP = pole(X, 2.0); X.add(dcuP.g, 0.4, 0, 1.3); const dcu = X.box(0.22, 0.26, 0.12, "#f8fafc"); dcu.position.set(0.4, 1.0, 1.38); X.g.add(dcu); X.tag(dcu, "Өгөгдөл төвлөрүүлэгч (DCU) — PLC/RF ↔ LTE/шилэн");
  const homes = [0, 1, 2, 3].map((i) => { const h = house(X, { pv: i % 2 === 0, c: ["#f1e7d8", "#e0ecf5", "#f5e1d3", "#e8f0dc"][i] }); h.g.position.set(-0.6 + i * 1.25, 0, 2.6); h.g.rotation.y = Math.PI; X.g.add(h.g); X.tag(h.g.children[0], "Ухаалаг тоолууртай айл (DLMS/COSEM, гэрийн EMS)"); return h; });
  [0, 1, 2].forEach((k) => X.g.add(sagw(X, [0.4 + (k - 1) * 0.3, 2.02, 1.3], [4.6 + (k - 1) * 0.3, 2.02, 0.9], "#1f2937", 0.15, 0.012)));
  // хакерын зөөврийн компьютер (хуурамч GOOSE)
  const hk = new T.Group(); X.add(hk, 2.15, 0, -1.0); hk.visible = false;
  hk.add(X.box(0.4, 0.02, 0.28, "#111827")); const scr = X.box(0.4, 0.26, 0.02, "#111827"); scr.position.set(0, 0.02, -0.14); scr.rotation.x = -0.25; hk.add(scr);
  const hkS = X.box(0.36, 0.2, 0.005, "#dc2626", { e: "#dc2626", ei: 0.8 }); hkS.position.set(0, 0.05, -0.125); hkS.rotation.x = -0.25; hk.add(hkS); X.tag(hk, "Халдагч: дэд станцын LAN-д холбогдсон зөөврийн компьютер (хуурамч GOOSE)");
  const P = { ied: [1.0, 0.9, -2.25], mu: [0.2, 0.4, -2.4], rtu: [1.0, 1.0, -2.25], pmu: [1.0, 0.95, -2.25], rec: [4.6, 1.3, 1.0], cc: [6.4, 1.2, -1.5], met: [3.15, 0.45, 2.3], dcu: [0.4, 1.0, 1.35], tw: [3.6, 3.1, -0.9] };
  function route() {
    const a = A(), med = X.p.med, s = P[a.src], d = P[a.dst];
    if (X.p.app === "sv") return [s, [0.4, 0.06, -2.4], [1.0, 0.06, -2.25], d];
    const leg = (u, v) => med === "fiber" ? [u, [u[0], 0.04, u[2]], [v[0], 0.04, u[2]], [v[0], 0.04, v[2]], v] : med === "lte" ? [u, P.tw, v] : med === "sat" ? [u, [(u[0] + v[0]) / 2, 5.2, (u[2] + v[2]) / 2], v]
      : med === "plc" ? [u, [u[0], 2.0, u[2]], [lerp(u[0], v[0], 0.5), 2.0, lerp(u[2], v[2], 0.5)], [v[0], 2.0, v[2]], v] : [u, [lerp(u[0], v[0], 0.33), 1.6, lerp(u[2], v[2], 0.33) + 0.5], [lerp(u[0], v[0], 0.66), 1.7, lerp(u[2], v[2], 0.66) - 0.5], v];
    if (a.via === "dcu") return [...leg(s, P.dcu), ...leg(P.dcu, d).slice(1)];
    return leg(s, d);
  }
  const fl = flow(X, 20, 0.06, "#22d3ee"); X.g.add(fl.mesh);
  const flA = flow(X, 8, 0.07, "#ef4444").path([[2.15, 0.2, -1.0], [1.6, 0.5, -1.6], P.ied]); X.g.add(flA.mesh);
  const brk = X.sphere(0.16, basic(X, { c: "#ef4444", op: 0.85, add: true }), { seg: 12 }); brk.visible = false; X.g.add(brk);
  const B = board(X, 3.2, 1.7, { px: 760, y: 2.2, legs: false, bg: "#0b1220" }); X.add(B.g, 3.0, 0, -3.1);
  const lblR = X.label("", [3.0, 4.35, -3.1]);
  function paint() {
    const a = A(), foot = new Set(a.cells.map(([d, z]) => d * 10 + z));
    cells.forEach((c) => { c.m.material = selCell && selCell[0] === c.l && selCell[1] === c.d && selCell[2] === c.z ? mSel : foot.has(c.d * 10 + c.z) ? mHl[c.l] : mBase[c.l]; });
    fl.path(route()); const mid = route()[Math.floor(route().length / 2)]; brk.position.set(mid[0], mid[1], mid[2]); brk.visible = failOn;
    hk.visible = !!attack;
  }
  function drawBoard() {
    const a = A(), m = M(), s = stat;
    B.scr.set((c, W, H) => {
      panel(c, 6, 6, W - 12, H - 12, `${a.n.split(" (")[0]} · ${m.n.split(" (")[0]}`);
      const ok = s ? s.pass : null;
      txt(c, `Шаардлага ≤ ${a.req} мс · ρ = ${nf(util() * 100, 0)} %`, 20, 54, { f: F(22, 700), c: "#e2e8f0" });
      if (s) { txt(c, `Дундаж ${nf(s.mean, 2)} мс · p99 ${nf(s.p99, 2)} мс`, 20, 90, { f: F(24, 800), c: "#f8fafc" }); txt(c, `Алдагдал ${nf(s.loss * 100, 2)} % · хоцорсон ${nf(s.late * 100, 2)} %`, 20, 124, { f: F(22, 700), c: "#cbd5e1" });
        chip(c, ok ? "ШААРДЛАГА ХАНГАНА" : "ХАНГАХГҮЙ", 20, 166, ok ? "#16a34a" : "#dc2626", "#fff", 22);
        const pts = s.out.map((v, i) => [i, v == null ? NaN : Math.max(v, 0.005)]);
        gplot(c, W * 0.47, 40, W * 0.53 - 12, H - 50, [{ pts, c: "#22d3ee", w: 2, line: false, dots: 2.5 }], { logy: true, yr: [0.005, 2e5], xr: [0, s.n], fs: 15, dark: true, lines: [{ y: a.req, n: "шаардлага", c: "#f87171" }], xl: "зурвас №", yl: "мс" });
      } else txt(c, "«Зурвас илгээх»-ийг дарна уу", 20, 100, { f: F(22, 700), c: "#94a3b8" });
      if (attack) txt(c, attack.ok ? "⚠ Хуурамч GOOSE хүлээн авлаа!" : "✓ Хуурамч GOOSE татгалзав (MAC)", 20, H - 30, { f: F(22, 800), c: attack.ok ? "#f87171" : "#4ade80" });
    });
    iedScr.set([cbOpen ? "CB OPEN" : "CB CLOSED", X.p.sec === "mac" ? "62351-6 MAC" : "no auth"]);
  }
  function run(o = {}) {
    stat = simulate(400, o); const a = A();
    X.plotClear(); X.plotSet(0, stat.out.map((v, i) => [i, v == null ? NaN : Math.max(v, 0.005)]).filter((p) => Number.isFinite(p[1])));
    X.row([a.n.split(" (")[0], M().n.split(" (")[0], String(X.p.hops), `${X.p.bg} %`, { none: "—", rstp: "RSTP", prp: "PRP" }[X.p.red] + (o.fail ? " / гэмтэл" : "") + (o.storm ? " / шуурга" : ""), { none: "—", tls: "TLS", mac: "MAC" }[X.p.sec], nf(stat.mean, 2), nf(stat.p99, 2), nf(stat.loss * 100, 2), stat.pass ? "Хангана" : "Хангахгүй"]);
    X.chartCfg({ lines: [{ y: a.req, n: `шаардлага ${a.req} мс`, c: "#dc2626" }] });
    if (stat.bwNeed > M().bw * 0.9) X.note(`Зурвасын өргөн хүрэлцэхгүй: шаардлагатай ${nf(stat.bwNeed / 1e3, 0)} кбит/с > ${nf(M().bw / 1e3, 0)} кбит/с.`, true);
    dirty = true;
  }
  const I = {
    title: "Smart Grid архитектур: SGAM загвар, холбооны сүлжээний саатал ба найдвартай байдал, IEC 61850 GOOSE, кибер аюулгүй байдал",
    goal: "Ухаалаг сүлжээний хэрэглээг (хамгаалалт, SCADA, PMU, AMI, DR) <b>SGAM</b>-ын домэйн × бүс × давхаргад байрлуулж, холбооны орчин (шилэн кабель, PLC, RF mesh, LTE, хиймэл дагуул) тус бүрийн <b>саатал, зурвасын өргөн, пакет алдагдал</b>-ыг Монте-Карло симуляцаар хэмжин хэрэглээний шаардлагыг (GOOSE ≤ 4 мс, AMI — секунд/минут) хангах эсэхийг үнэлэх; <b>GOOSE давталт</b>, нөөцлөл (RSTP, PRP), холбоосын гэмтэл, IEC 62351 нэвтрэлт баталгаажуулалт, хуурамч GOOSE халдлагын нөлөөг судлах.",
    kit: ["SGAM 3D загвар (5 давхарга × 5 домэйн × 6 бүс)", "IEC 61850 IED, merging unit, PRP свич, RTU, PMU", "Шилэн кабель, G3-PLC модем, Wi-SUN RF mesh, LTE, VSAT", "Сүлжээний анализатор (саатал, jitter, алдагдал)", "Галт хана, IEC 62351 түлхүүрийн удирдлага"],
    theory: "<p><b>SGAM</b> (Smart Grid Architecture Model): <b>домэйн</b> — эрчим хүчний хувиргалтын гинж (үйлдвэрлэл → дамжуулалт → түгээлт → DER → хэрэглэгч); <b>бүс</b> — удирдлагын шатлал (процесс → талбар → станц → ашиглалт → байгууллага → зах зээл); <b>давхарга</b> — компонент, холбоо, мэдээлэл, функц, бизнес. Нэг хэрэглээ бүх давхаргад ул мөртэй.</p>" +
      "<p><b>Саатал:</b> t = t<sub>суурь</sub> + Σ<sub>үе</sub>(t<sub>боловсруулалт</sub> + L/B + t<sub>дараалал</sub>) + d/v; M/M/1 дараалал t<sub>q</sub> = (L/B)·ρ/(1−ρ), ρ — ачаалал; 802.1p тэргүүлэх эрхтэй (GOOSE, SV) фрейм зөвхөн нэг фреймийн дамжуулалтыг хүлээнэ. Найдвартай байдал: P<sub>амжилт</sub> = Π(1 − PER<sub>i</sub>), ARQ давталт сааталыг нэмнэ.</p>" +
      "<p><b>IEC 61850-5:</b> trip GOOSE (TT6) ≤ 3 мс (P2/P3), ихэвчлэн ≤ 4 мс; SV ≤ 3 мс; SCADA ≤ 1 с; PMU (WAMS) 20–50 мс; AMI — секунд, минут. <b>GOOSE давталт:</b> үйл явдлын дараа 2, 4, 8, 16… мс-ийн давталтаар T<sub>0</sub> (1 с) хүртэл — ack байхгүй тул алдагдсан фреймийг дараагийн хувь нөхнө. <b>Нөөцлөл (IEC 62439-3):</b> PRP/HSR — 0 мс сэргэлт; RSTP — 50 мс… с.</p>" +
      "<p><b>Кибер (IEC 62351, IEC 62443):</b> -3 TLS (104, MMS), -6 GOOSE/SV-д зөвхөн HMAC нэвтрэлт (шифрлэлт саатал нэмнэ), -7 NSM хяналт, -8 RBAC, -9 түлхүүрийн удирдлага; бүс ба суваг (zones & conduits) галт ханаар тусгаарлана.</p>",
    safety: "Ажиллаж буй дэд станцын LAN-д туршилт хийхдээ хамгаалалтын IED-ийг «test» горимд шилжүүлж trip гаралтыг блоклоно (IEC 61850 Mod/Beh = test). Халдлагын туршилтыг зөвхөн тусгаарлагдсан стенд дээр зөвшөөрөлтэйгөөр хийнэ.",
    steps: ["SGAM шоон дээр давхарга/нүд дарж хэрэглээний ул мөрийг танина", "GOOSE-г шилэн кабелиар илгээж саатлыг (≤ 4 мс) шалгана", "Ижил хэрэглээг PLC, RF mesh, LTE-ээр илгээж харьцуулна («Бүх орчныг харьцуулах»)", "Арын ачааллыг 90 % хүртэл нэмж, шуурга (broadcast storm) үүсгэж дарааллын нөлөөг ажиглана", "Холбоосын гэмтэл оруулж нөөцлөлгүй / RSTP / PRP-г харьцуулна", "AMI ба DR-ийн шаардлагыг PLC, RF mesh-ээр хангаж буйг үнэлнэ", "Хуурамч GOOSE халдлагыг MAC-гүй ба IEC 62351-6 MAC-тай үед туршина"],
    params: [
      { k: "app", n: "Хэрэглээ", opts: Object.entries(APPS).map(([k, v]) => [k, v.n]), v: "goose" },
      { k: "med", n: "Холбооны орчин", opts: Object.entries(MED).map(([k, v]) => [k, v.n]), v: "fiber" },
      { k: "hops", n: "Үеийн тоо (свич / mesh үсрэлт)", min: 1, max: 10, step: 1, v: 2 },
      { k: "km", n: "Зай", u: "км", min: 0.1, max: 50, step: 0.1, v: 2 },
      { k: "bg", n: "Арын ачаалал (бусад урсгал)", u: "%", min: 0, max: 98, step: 1, v: 30 },
      { k: "red", n: "Нөөцлөл", opts: [["none", "Нөөцгүй"], ["rstp", "Цагираг RSTP"], ["prp", "PRP/HSR (IEC 62439-3)"]], v: "none" },
      { k: "sec", n: "Кибер хамгаалалт", opts: [["none", "Байхгүй"], ["tls", "TLS (IEC 62351-3)"], ["mac", "HMAC нэвтрэлт (IEC 62351-6)"]], v: "none" },
    ],
    actions: [{ k: "send", n: "Зурвас илгээх (400)", icon: "play", pri: true }, { k: "cmp", n: "Бүх орчныг харьцуулах", icon: "search" }, { k: "fail", n: "Холбоосын гэмтэл", icon: "bolt" }, { k: "storm", n: "Шуурга (broadcast storm)", icon: "zap" }, { k: "attack", n: "Хуурамч GOOSE халдлага", icon: "x" }, { k: "map", n: "SGAM зураглал", icon: "check" }],
    chart: { x: "Зурвас №", y: "Саатал, мс", type: "scatter", logy: true, series: [{ n: "Саатал", c: "#0891b2" }], yr: [0.005, 200000] },
    cols: ["Хэрэглээ", "Орчин", "Үе", "Арын ачаалал", "Нөөцлөл / туршилт", "Кибер", "Дундаж, мс", "p99, мс", "Алдагдал, %", "Дүгнэлт"],
    view: { pos: [0.2, 8.6, 17.2], target: [0.2, 1.4, -0.3] },
    reset() { stat = null; failOn = false; attack = null; cbOpen = false; selCell = null; stormT = 0; X.result(null); X.plotClear(); paint(); dirty = true; },
    onParam(k) { if (k === "app") { selCell = null; } if (k === "red" || k === "med") failOn = false; paint(); dirty = true; },
    onAction(k) {
      const a = A();
      if (k === "send") { failOn = false; run(); X.step(X.p.app === "goose" && X.p.med === "fiber" ? 1 : 5); X.note(`${a.n}: дундаж ${nf(stat.mean, 2)} мс, p99 ${nf(stat.p99, 2)} мс, алдагдал ${nf(stat.loss * 100, 2)} % → ${stat.pass ? "шаардлага хангана" : "хангахгүй"} (≤ ${a.req} мс).`, !stat.pass); }
      else if (k === "cmp") { const m0 = X.p.med; Object.keys(MED).forEach((m) => { X.p.med = m; run(); }); X.p.med = m0; stat = simulate(400); X.step(2); X.note("Хүснэгтэнд таван орчны дүн нэмэгдлээ — шаардлага хангасныг тэмдэглэ."); }
      else if (k === "fail") { failOn = true; run({ fail: true }); X.step(4); X.note(X.p.red === "prp" ? "PRP: хоёр бие даасан LAN — нэг нь тасрахад 0 мс сэргэлт, алдагдалгүй." : X.p.red === "rstp" ? `RSTP: топологи дахин тооцоолох хооронд (~${X.p.med === "fiber" ? 250 : M().recov} мс) зурвас алдагдана.` : X.p.med === "rf" ? "RF mesh өөрөө зам сэргээнэ (RPL), хэдэн секундын алдагдалтай." : "Нөөцгүй: холбоос сэргээгдэх хүртэл бүх зурвас алдагдана!", X.p.red !== "prp"); }
      else if (k === "storm") { stormT = 3; run({ storm: true }); X.step(3); X.note(a.prio ? "802.1p тэргүүлэх эрхтэй GOOSE/SV шуургыг давж гарна — дараалалд зөвхөн нэг фрейм хүлээнэ." : "Шуургын үед ρ → 1: дараалал огцом өсөж, пакет хаягдана."); }
      else if (k === "attack") { const ok = X.p.sec !== "mac"; attack = { ok, t: 0 }; cbOpen = ok; X.step(6); X.row(["Хуурамч GOOSE", "LAN", "—", "—", "—", { none: "—", tls: "TLS", mac: "MAC" }[X.p.sec], "—", "—", "—", ok ? "Таслуур нээгдлээ!" : "Татгалзав"]);
        X.note(ok ? "Халдагч stNum-ийг нэмэгдүүлсэн хуурамч GOOSE trip илгээв — IED нэвтрэлт шалгадаггүй тул таслуур нээгдлээ! (2016 оны Украйны халдлагатай төстэй)" : "IEC 62351-6 HMAC буруу — IED фреймийг хаяж, NSM (IEC 62351-7) дохиолол үүсгэв. Таслуур хэвээр.", ok); }
      else if (k === "map") { X.result(`<b>${a.n}</b> — SGAM ул мөр: ${a.cells.map(([d, z]) => `${SG_DOM[d]}/${SG_ZON[z]}`).join(", ")}.<br>${SG_LAY.map((l, i) => `<b>${l}:</b> ${a.lay[i]}`).join("<br>")}`); X.step(0); }
      paint(); dirty = true;
    },
    tick(dt) {
      const ok = stat ? stat.pass : true; fl.set(true, X.p.med === "sat" ? 1.5 : X.p.med === "plc" ? 0.8 : X.p.med === "fiber" ? 5 : 2.5, 20); fl.tick(dt);
      flA.set(!!attack && attack.t < 4, 2.5, 8); flA.tick(dt); if (attack) attack.t += dt;
      if (stormT > 0) stormT -= dt;
      cbArm.rotation.z = lerp(cbArm.rotation.z, cbOpen ? 0.9 : 0, 0.15);
      tw.lamp.set(Math.sin(performance.now() / 300) > 0);
      if (dirty) { dirty = false; fl.color(stat ? (ok ? "#22d3ee" : "#f87171") : "#22d3ee"); cbL.set(true, cbOpen ? "#ef4444" : "#22c55e"); drawBoard();
        setL(lblR, stat ? `${A().n.split(" (")[0]}: p99 ${nf(stat.p99, 2)} мс / ≤ ${A().req} мс — ${ok ? "OK" : "хангахгүй"}` : `${A().n.split(" (")[0]} ↔ ${M().n.split(" (")[0]}`); }
    },
    read() {
      const a = A(), m = M(), s = stat, rho = util();
      return [["Хэрэглээ", a.n.split(" (")[0]], ["Шаардлага (саатал)", `≤ ${a.req}`, "мс"], ["Орчны зурвасын өргөн", m.bw >= 1e6 ? nf(m.bw / 1e6, 0) + " Мбит/с" : nf(m.bw / 1e3, 0) + " кбит/с"], ["Хэрэглээний урсгал", nf(a.rate * (a.size + secB()) * 8 / 1e3, 2), "кбит/с"],
        ["Сувгийн ачаалал ρ", `${nf(rho * 100, 1)} %${rho >= 1 ? " — ханасан!" : ""}`], ["Дундаж / p99 саатал", s ? `${nf(s.mean, 2)} / ${nf(s.p99, 2)} мс` : "—"], ["Хамгийн их саатал", s ? nf(s.max, 2) : "—", "мс"], ["Пакет алдагдал", s ? nf(s.loss * 100, 2) : "—", "%"],
        ["Бэлэн байдал (хугацаандаа)", s ? nf(s.avail * 100, 3) : "—", "%"], ["Дүгнэлт", s ? (s.pass ? "Шаардлага хангана" : "Хангахгүй") : "—"], ["Кибер нэмэлт", X.p.sec === "none" ? "—" : X.p.sec === "tls" ? (a.l2 ? "TLS L2-д хамаарахгүй" : "+41 Б, +0.8 мс") : "+32 Б, +0.15–0.3 мс"],
        ["Таслуур (XCBR)", cbOpen ? "НЭЭЛТТЭЙ" : "хаалттай"], ["SGAM сонголт", selCell ? `${SG_LAY[selCell[0]]} / ${SG_DOM[selCell[1]]} / ${SG_ZON[selCell[2]]}` : "—"]];
    },
    busy: () => stormT > 0,
    snap: () => ({ selCell, failOn, cbOpen, att: attack ? attack.ok : null }),
    load(s) { if (!s) return; selCell = Array.isArray(s.selCell) ? s.selCell : null; failOn = !!s.failOn; cbOpen = !!s.cbOpen; attack = s.att == null ? null : { ok: !!s.att, t: 9 }; paint(); dirty = true; },
  };
  shadow(sub); shadow(cc);
  return I;
};

/* ======================================================================
   meter — ухаалаг тоолуур: дискретчлэл, RMS, P/Q/S/PF, гармоник, IEC 62053, TOU, DLMS/COSEM, реле, хулгай илрүүлэх
   ====================================================================== */
// ачааллын гүйдлийн гармоник (I_h/I_1, фаз градусаар — хүчдэлтэй харьцуулсан хоцрол)
const LOADS = {
  R: { n: "Цахилгаан халаагуур (R)", pf: 1.0, h: [[3, 0.015, 0], [5, 0.03, 0]] },
  M: { n: "Хөдөлгүүр — угаалгын машин (RL)", pf: 0.74, h: [[3, 0.04, 20], [5, 0.025, 40]] },
  S: { n: "LED + компьютер (SMPS, шулуутгагч)", pf: 0.97, lead: true, h: [[3, 0.82, 180], [5, 0.6, 0], [7, 0.4, 180], [9, 0.22, 0], [11, 0.1, 180], [13, 0.06, 0], [15, 0.05, 180]] },
  X: { n: "Холимог (халаагуур 50 % + мотор 30 % + SMPS 20 %)", pf: 0.9, h: [[3, 0.2, 170], [5, 0.14, 10], [7, 0.08, 180], [9, 0.04, 0], [11, 0.02, 180], [15, 0.01, 180]] },
};
const UH = [[3, 0.012], [5, 0.03], [7, 0.012]];                 // сүлжээний хүчдэлийн гармоник (EN 50160 хэвийн түвшин)
const TOU = [{ n: "T1 өдөр 06–17", c: "#f59e0b", p: 140 }, { n: "T2 орой 17–22", c: "#dc2626", p: 210 }, { n: "T3 шөнө 22–06", c: "#2563eb", p: 70 }];
const touOf = (h) => (h >= 6 && h < 17 ? 0 : h >= 17 && h < 22 ? 1 : 2);
const TAMP = { none: "Хэвийн", ncut: "Нейтраль тасалж газраар буцаах", mag: "Хүчтэй соронз (CT ханах)", byp: "Фазыг тойруулах (bypass jumper)" };
ME.meter = (X) => {
  const R = rng(62053), fG = 50.02, Un = 230, FSu = 400, FSi = 60 * Math.SQRT2 * 1.2, Ib = 5, Imax = 60;
  let M = null, day = null, dayRun = false, dayT = 0, relay = true, ovT = 0, trips = 0, ami = null, led = 0, pulses = 0, dirty = true, acc = null, bal = null, impAcc = 0;
  const gD = gate(8);
  // аналог дохионы загвар → [u(t), i(t)], гармоникууд, жинхэнэ утгууд
  function wave(P = +X.p.P * 1000, ld = X.p.load) {
    const L = LOADS[ld], c1 = L.pf, ph1 = (L.lead ? -1 : 1) * Math.acos(c1), I1 = P / (Un * c1);
    const ih = [[1, I1, ph1]].concat(L.h.map(([h, r, d]) => [h, I1 * r, ph1 * h + d * Math.PI / 180]));
    const uh = [[1, Un, 0]].concat(UH.map(([h, r]) => [h, Un * r, 0]));
    let Pt = 0; for (const [h, I, ph] of ih) { const u = uh.find((q) => q[0] === h); if (u) Pt += u[1] * I * Math.cos(ph); }
    const Ut = Math.sqrt(uh.reduce((s, q) => s + q[1] ** 2, 0)), It = Math.sqrt(ih.reduce((s, q) => s + q[1] ** 2, 0));
    return { ih, uh, Pt, Ut, It, St: Ut * It, Q1t: Un * I1 * Math.sin(ph1), PFt: Pt / (Ut * It), thdI: Math.sqrt(ih.slice(1).reduce((s, q) => s + q[1] ** 2, 0)) / I1 };
  }
  // тоон хэмжилт: f_s, ADC бит, цонх; хулгайн нөлөө
  function measure(P, ld, o = {}) {
    const w = wave(P, ld), fs = +X.p.fs, bits = +X.p.bits, n = Math.max(8, Math.round(fs * +X.p.cyc / 50)), r = o.r || R;
    const qU = 2 * FSu / 2 ** bits, qI = 2 * FSi / 2 ** bits, tp = o.tamper ?? X.p.tamper;
    let su = 0, si = 0, sn = 0, sp = 0, sq = 0, re = [0, 0, 0, 0]; const us = [], is = [];
    const kU = tp === "ncut" ? 0.0 : 1, kI = tp === "mag" ? 0.45 : tp === "byp" ? 0.3 : 1, kN = tp === "ncut" ? 0 : tp === "mag" ? 0.45 : 1;
    const quarter = Math.round(fs / fG / 4);
    for (let k = 0; k < n; k++) {
      const t = k / fs; let u = 0, i = 0;
      for (const [h, U, ph] of w.uh) u += Math.SQRT2 * U * Math.sin(TAU * fG * h * t - ph);
      for (const [h, I, ph] of w.ih) i += Math.SQRT2 * I * Math.sin(TAU * fG * h * t - ph);
      const uq = clamp(Math.round((u * kU + 0.4 * qU * r.g()) / qU) * qU, -FSu, FSu), iq = clamp(Math.round((i * kI * (1 + 0.0008) + 0.4 * qI * r.g()) / qI) * qI, -FSi, FSi), inq = clamp(Math.round((i * kN + 0.4 * qI * r.g()) / qI) * qI, -FSi, FSi);
      su += uq * uq; si += iq * iq; sn += inq * inq; sp += uq * iq; us.push(uq); is.push(iq);
      const a = TAU * fG * t; re[0] += uq * Math.cos(a); re[1] += uq * Math.sin(a); re[2] += iq * Math.cos(a); re[3] += iq * Math.sin(a);
    }
    for (let k = quarter; k < n; k++) sq += us[k - quarter] * is[k];
    const Ur = Math.sqrt(su / n), Ir = Math.sqrt(si / n), In = Math.sqrt(sn / n), Pm = sp / n, Sm = Ur * Ir;
    const U1 = cpol(Math.hypot(re[0], re[1]) * 2 / n / Math.SQRT2, Math.atan2(re[1], re[0])), I1 = cpol(Math.hypot(re[2], re[3]) * 2 / n / Math.SQRT2, Math.atan2(re[3], re[2]));
    const S1 = cmul(U1, cconj(I1)), Q1 = -S1[1], Qsh = sq / Math.max(1, n - quarter), D = Math.sqrt(Math.max(0, Sm * Sm - Pm * Pm - Q1 * Q1));
    const imb = Math.abs(Ir - In) / Math.max(Ir, In, 1e-6);
    return { w, n, fs, bits, Ur, Ir, In, Pm, Sm, Q1, Qsh, D, PF: Pm / Math.max(Sm, 1e-9), cos1: Math.cos(cang(U1) - cang(I1)), eP: (Pm - w.Pt) / Math.max(Math.abs(w.Pt), 1e-6) * 100, eU: (Ur - w.Ut) / w.Ut * 100, eI: (Ir - w.It) / Math.max(w.It, 1e-9) * 100, us, is, imb, qI, nyq: fs / 2, alias: w.ih.filter(([h]) => h * fG > fs / 2).map(([h]) => h) };
  }
  function recalc() { M = measure(+X.p.P * 1000, X.p.load); dirty = true; }
  // хоногийн бүртгэл: айлын профайл → TOU регистр, реле хязгаар, хулгай
  function runDay() {
    const r = rng(9), prof = hhDay(r, "win"), mx = Math.max(...prof), sc = +X.p.P / mx, reg = [0, 0, 0], regT = [0, 0, 0], ratio = M.Pm / Math.max(M.w.Pt, 1e-6);
    let tr = 0, off = 0; const st = [];
    for (let k = 0; k < NST; k++) { const h = k / 4, p = prof[k] * sc, I = p * 1000 / (Un * LOADS[X.p.load].pf); let on = true;
      if (off > 0) { off--; on = false; } else if (I > +X.p.ilim) { tr++; off = 1; on = false; }
      const e = on ? p * 0.25 : 0; regT[touOf(h)] += e; reg[touOf(h)] += e * ratio; st.push([h, on ? p : 0]); }
    day = { reg, regT, tr, st, cost: reg.reduce((s, e, i) => s + e * TOU[i].p, 0), costT: regT.reduce((s, e, i) => s + e * TOU[i].p, 0) };
    return day;
  }

  /* ---------------- 3D ---------------- */
  const floor = X.box(16, 0.05, 7, "#d6d3d1", { r: 0.95 }); X.add(floor, 0, -0.045, 0);
  const wall = X.box(9, 4.2, 0.2, "#f5f5f4", { r: 0.9 }); X.add(wall, -2.2, 0, -2.9);
  const ply = X.box(2.4, 2.6, 0.06, "#d6b48a", { r: 0.8 }); X.add(ply, -2.4, 0.9, -2.77);
  const mt = new T.Group(); X.add(mt, -2.4, 1.6, -2.55);
  mt.add(X.rbox(1.15, 1.55, 0.36, 0.06, "#e5e7eb", { r: 0.45 }));
  const cover = X.rbox(1.1, 0.95, 0.06, 0.04, X.glass, {}); cover.position.set(0, 0.5, 0.19); mt.add(cover);
  const lcd = X.screen(0.82, 0.36, { px: 300, bg: "#a7c4a0", fg: "#0f172a", align: "left" }); lcd.mesh.position.set(0, 1.15, 0.185); mt.add(lcd.mesh); X.tag(lcd.mesh, "LCD: кВт·ц регистр (T1/T2/T3), агшин P, U, I, OBIS кодоор гүйлгэнэ");
  const ledL = lamp(X, "#ef4444", 0.035, { ei: 3 }); ledL.g.position.set(0.38, 0.82, 0.18); mt.add(ledL.g); X.tag(ledL.g, "Импульсийн LED — 1000 имп/кВт·ц (шалгалтын гаралт)");
  const relL = lamp(X, "#22c55e", 0.03); relL.g.position.set(-0.38, 0.82, 0.18); mt.add(relL.g); X.tag(relL.g, "Салгах релейн төлөв (load limit / алсаас салгах)");
  const opt = X.cyl(0.07, 0.07, 0.02, "#111827", { seg: 20 }); opt.rotation.x = Math.PI / 2; opt.position.set(0, 0.8, 0.19); mt.add(opt); X.tag(opt, "Оптик порт (IEC 62056-21) — DLMS/COSEM локал унших");
  const np = X.text("1ф · 230 В · 5(60) А · кл. 1 (IEC 62053-21)\n1000 имп/кВт·ц · G3-PLC · DLMS", { w: 0.9, size: 30, color: "#111827", bg: "#f8fafc" }); np.position.set(0, 0.55, 0.192); mt.add(np);
  const term = X.box(1.0, 0.28, 0.3, "#334155"); term.position.set(0, -0.28, 0.0); mt.add(term); X.tag(term, "Клеммник: L оролт, L гаралт, N оролт, N гаралт (фазын шунт + нейтралын CT)");
  const cabX = [-0.36, -0.12, 0.12, 0.36], cabC = ["#7c2d12", "#7c2d12", "#2563eb", "#2563eb"];
  const cables = cabX.map((x, i) => { const c = X.tube([[x, -0.28, 0.05], [x, -0.7, 0.08], [x * 1.4, -1.5, 0.08]], 0.025, cabC[i], { seg: 12 }); mt.add(c); return c; });
  const nGap = X.sphere(0.06, basic(X, { c: "#fde047", op: 0.9, add: true }), { seg: 10 }); nGap.position.set(0.12, -0.75, 0.1); nGap.visible = false; mt.add(nGap);
  const earth = X.tube([[0.5, -1.0, 0.12], [1.1, -1.4, 0.4], [1.3, -1.62, 0.9]], 0.02, "#16a34a", { seg: 10 }); earth.visible = false; mt.add(earth);
  const jump = X.tube([[-0.36, -0.45, 0.16], [-0.24, -0.62, 0.45], [-0.12, -0.45, 0.16]], 0.025, "#dc2626", { seg: 14 }); jump.visible = false; mt.add(jump); X.tag(jump, "Тойруулах утас (bypass) — гүйдлийн нэг хэсэг тоолуураар гарахгүй");
  const mag = new T.Group(); mag.add(X.box(0.32, 0.22, 0.14, "#b91c1c", { m: 0.5 })); const mg2 = X.box(0.1, 0.22, 0.14, "#cbd5e1", { m: 0.8 }); mg2.position.x = 0.21; mag.add(mg2); mag.visible = false; X.add(mag, -1.6, 1.9, -2.2); X.tag(mag, "Неодим соронз (> 0.3 Тл) — CT-г ханаж бүртгэлийг бууруулна");
  // хэрэглэгчийн ачаалал
  const ldG = new T.Group(); X.add(ldG, 1.4, 0, -1.2);
  const heat = new T.Group(); ldG.add(heat); for (let k = 0; k < 7; k++) { const f = X.rbox(0.1, 0.8, 0.22, 0.03, "#f8fafc", { r: 0.4 }); f.position.set(-0.4 + k * 0.13, 0.1, 0); heat.add(f); }
  const heatM = own(X, "#7f1d1d", { e: "#ef4444", ei: 0 }); const coil = new T.Mesh(new T.BoxGeometry(0.9, 0.04, 0.05), heatM); coil.position.set(0.0, 0.2, 0.13); heat.add(coil); X.tag(heat.children[0], "Цахилгаан халаагуур (идэвхтэй ачаалал, cos φ ≈ 1)");
  const wm = new T.Group(); wm.position.set(1.5, 0, 0); ldG.add(wm); wm.add(X.rbox(0.75, 0.9, 0.7, 0.06, "#f1f5f9", { r: 0.4 }));
  const drum = new T.Group(); drum.position.set(0, 0.45, 0.36); wm.add(drum); const dr = X.cyl(0.24, 0.24, 0.03, "#94a3b8", { seg: 24, m: 0.5 }); dr.rotation.x = Math.PI / 2; drum.add(dr); const fin2 = X.box(0.4, 0.04, 0.035, "#334155"); drum.add(fin2); X.tag(wm.children[0], "Угаалгын машин (асинхрон мотор, cos φ ≈ 0.7–0.8)");
  const pc = new T.Group(); pc.position.set(2.9, 0, 0); ldG.add(pc); pc.add(X.box(0.6, 0.55, 0.45, "#cbd5e1")); const mon = X.box(0.7, 0.45, 0.05, "#111827"); mon.position.set(0, 0.6, 0); pc.add(mon);
  const monM = own(X, "#1e293b", { e: "#60a5fa", ei: 0 }); const ms = new T.Mesh(new T.PlaneGeometry(0.62, 0.37), monM); ms.position.set(0, 0.825, 0.027); pc.add(ms);
  const leds = []; for (let k = 0; k < 3; k++) { const b = X.sphere(0.08, own(X, "#fef3c7", { e: "#fde68a", ei: 0 }), { seg: 12 }); b.position.set(-0.3 + k * 0.3, 1.5, 0.1); pc.add(b); leds.push(b); const cd = X.cyl(0.005, 0.005, 0.5, "#111827"); cd.position.set(-0.3 + k * 0.3, 1.55, 0.1); pc.add(cd); }
  X.tag(pc.children[0], "Компьютер + LED гэрэл (шулуутгагч SMPS — 3, 5, 7… гармоник)");
  // DCU багана ба AMI урсгал
  const dP = pole(X, 3.2, { n: 4, w: 0.5 }); X.add(dP.g, 6.6, 0, -2.2); const dcu = X.box(0.3, 0.36, 0.16, "#f8fafc"); dcu.position.set(6.6, 1.9, -2.08); X.g.add(dcu); X.tag(dcu, "DCU (өгөгдөл төвлөрүүлэгч): G3-PLC ↔ LTE → HES");
  const amiF = flow(X, 10, 0.06, "#22d3ee").path([[-2.4, 1.0, -2.3], [-2.4, 0.2, -2.0], [2.0, 0.2, -2.0], [6.6, 0.2, -2.05], [6.6, 1.9, -2.0], [6.6, 3.4, -2.2]]); X.g.add(amiF.mesh);
  const curF = flow(X, 16, 0.04, "#fde047").path([[-2.76, 0.1, -2.4], [-2.4, 0.06, -1.4], [1.4, 0.06, -0.9], [4.3, 0.06, -0.9]]); X.g.add(curF.mesh);
  // осциллограф самбар
  const B = board(X, 4.2, 2.0, { px: 1000, y: 0.9, bg: "#0b1220" }); X.add(B.g, 6.2, 0, 0.6); B.g.rotation.y = -0.95;
  const lblM = X.label("", [-2.4, 3.6, -2.5]), lblL = X.label("", [2.8, 2.25, -1.2]);
  function drawScope() {
    const m = M; if (!m) return;
    const T2 = 2 / fG, nn = Math.min(m.us.length, Math.ceil(T2 * m.fs)), pu = [], pi = [], cu = [], ci = [], w = m.w;
    for (let k = 0; k < nn; k++) { const t = k / m.fs * 1000; pu.push([t, m.us[k] / FSu]); pi.push([t, m.is[k] / Math.max(1, m.w.It * 2)]); }
    for (let k = 0; k <= 400; k++) { const t = k / 400 * T2; let u = 0, i = 0; for (const [h, U, ph] of w.uh) u += Math.SQRT2 * U * Math.sin(TAU * fG * h * t - ph); for (const [h, I, ph] of w.ih) i += Math.SQRT2 * I * Math.sin(TAU * fG * h * t - ph); cu.push([t * 1000, u / FSu]); ci.push([t * 1000, i / Math.max(1, w.It * 2)]); }
    B.scr.set((c, W, H) => {
      panel(c, 6, 6, W - 12, H - 12, `Дискретчлэл: f_s = ${m.fs} Гц, ${m.bits} бит, N = ${m.n} (${X.p.cyc} үе)`);
      gplot(c, 14, 36, W * 0.64, H - 44, [{ pts: cu, c: "#475569", w: 2 }, { pts: ci, c: "#7c2d12", w: 2 }, { pts: pu, c: "#22d3ee", w: 2, dots: m.fs <= 1600 ? 4 : 0, line: true }, { pts: pi, c: "#f59e0b", w: 2, dots: m.fs <= 1600 ? 4 : 0 }],
        { xr: [0, 40], yr: [-1.1, 1.1], fs: 17, dark: true, xl: "t, мс", yl: "u/FS (цэнхэр), i (шар)" });
      const x0 = W * 0.67, ln = (s, y, col, f = 21) => txt(c, s, x0, y, { f: F(f, 800), c: col || "#e2e8f0" });
      ln(`U = ${nf(m.Ur, 1)} В (${m.eU >= 0 ? "+" : ""}${nf(m.eU, 2)} %)`, 60); ln(`I = ${nf(m.Ir, 2)} А · I_N = ${nf(m.In, 2)}`, 92);
      ln(`P = ${nf(m.Pm, 0)} Вт (${m.eP >= 0 ? "+" : ""}${nf(m.eP, 2)} %)`, 124, Math.abs(m.eP) > 1 ? "#f87171" : "#4ade80"); ln(`Q₁ = ${nf(m.Q1, 0)} вар · S = ${nf(m.Sm, 0)} ВА`, 156);
      ln(`D = ${nf(m.D, 0)} ВА · PF = ${nf(m.PF, 3)}`, 188); ln(`cos φ₁ = ${nf(m.cos1, 3)} · THD_I ${nf(m.w.thdI * 100, 0)} %`, 220);
      ln(`Найквист ${nf(m.nyq, 0)} Гц${m.alias.length ? ` · алиас: h ${m.alias.join(",")}` : ""}`, 256, m.alias.length ? "#fbbf24" : "#94a3b8", 19);
      ln(m.imb > 0.125 ? `⚠ I_L ≠ I_N: ${nf(m.imb * 100, 0)} % — ХУЛГАЙ/ГЭМТЭЛ` : `Тэнцэл I_L/I_N: ${nf(m.imb * 100, 1)} %`, 292, m.imb > 0.125 ? "#f87171" : "#94a3b8", 19);
      if (X.p.tamper === "mag") ln("⚠ Холл мэдрэгч: B > 200 мТл", 324, "#f87171", 19);
    });
  }
  function drawLCD(tm) {
    const reg = day ? day.reg : [0, 0, 0], tot = reg[0] + reg[1] + reg[2] + impAcc, k = Math.floor(tm / 2.5) % 4;
    const L = !relay ? ["  OFF  LOAD LIMIT", `  I > ${X.p.ilim} A`] : k === 0 ? [`1.8.0  ${nf(tot, 2).padStart(8)} kWh`, `16.7.0 ${nf(M.Pm / 1000, 3)} kW`] : k === 1 ? [`1.8.1 ${nf(reg[0], 2)} 1.8.2 ${nf(reg[1], 2)}`, `1.8.3 ${nf(reg[2], 2)} kWh`] : k === 2 ? [`32.7.0 ${nf(M.Ur, 1)} V`, `31.7.0 ${nf(M.Ir, 2)} A`] : [`13.7.0 PF ${nf(M.PF, 3)}`, M.imb > 0.125 || X.p.tamper === "mag" ? "EVENT: TAMPER!" : "0.9.1 " + fmtT(dayRun ? dayT : 12)];
    setL(lcd, L);
  }
  function setChart() {
    const gv = X.p.gv, m = M;
    if (gv === "wave") { X.chartCfg({ x: "t, мс", y: "u/FS, i/2I", type: "both", series: [{ n: "u (түүвэр)", c: "#0891b2" }, { n: "i (түүвэр)", c: "#f59e0b" }], xr: [0, 40], yr: [-1.1, 1.1], lines: [] });
      const nn = Math.min(m.us.length, Math.ceil(0.04 * m.fs)); const a = [], b = []; for (let k = 0; k < nn; k++) { a.push([k / m.fs * 1000, m.us[k] / FSu]); b.push([k / m.fs * 1000, m.is[k] / Math.max(1, m.w.It * 2)]); } X.plotSet(0, a); X.plotSet(1, b); }
    else if (gv === "harm") { X.chartCfg({ x: "Гармоникийн эрэмбэ", y: "I_h / I₁, %", type: "bar", series: [], lines: [] }); X.bars(m.w.ih.map(([h, I]) => [`${h}${h * fG > m.nyq ? "*" : ""}`, +(I / m.w.ih[0][1] * 100).toFixed(1), h * fG > m.nyq ? "#dc2626" : h === 1 ? "#334155" : "#f59e0b"])); }
    else if (gv === "tou") { const d = day || runDay(); X.chartCfg({ x: "Тарифын бүс", y: "кВт·ц / хоног", type: "bar", series: [], lines: [] }); X.bars(TOU.map((t, i) => [t.n.split(" ")[0], +d.reg[i].toFixed(2), t.c])); }
    else { X.chartCfg({ x: "I / I_b, %", y: "Алдаа, %", type: "both", series: [{ n: "cos φ = 1", c: "#2563eb" }, { n: "cos φ = 0.5 инд.", c: "#dc2626" }], xr: null, yr: [-4, 4], lines: [{ y: 1, n: "кл. 1 ±1 %", c: "#16a34a" }, { y: -1, c: "#16a34a" }, { y: 1.5, n: "±1.5 % (I < 0.1 I_b)", c: "#f59e0b" }, { y: -1.5, c: "#f59e0b" }] });
      if (acc) { X.plotSet(0, acc.filter((a) => a.pf === 1).map((a) => [a.pct, clamp(a.e, -4, 4)])); X.plotSet(1, acc.filter((a) => a.pf !== 1).map((a) => [a.pct, clamp(a.e, -4, 4)])); } }
  }
  function accTest() {
    const pts = [0.05, 0.1, 0.2, 0.5, 1, 2, 4, 12], r = rng(77); acc = [];
    for (const pf of [1, 0.5]) for (const f of pts) { const I = f * Ib, Pp = Un * I * pf, ld = pf === 1 ? "R" : "M";
      const sv = LOADS.M.pf; LOADS.M.pf = 0.5; const m = measure(Pp, ld, { r, tamper: "none" }); LOADS.M.pf = sv;
      const lim = pf === 1 ? (f < 0.1 ? 1.5 : 1.0) : (f < 0.2 ? 1.5 : 1.0); acc.push({ pct: f * 100, pf, e: m.eP, lim });
      X.row([`${nf(I, 2)} А (${nf(f * 100, 0)} % I_b)`, pf === 1 ? "1" : "0.5L", nf(m.Pm, 1), nf(m.w.Pt, 1), nf(m.eP, 3), `±${lim}`, Math.abs(m.eP) <= lim ? "Тэнцэнэ" : "Тэнцэхгүй", "—"]); }
    const bad = acc.filter((a) => Math.abs(a.e) > a.lim).length;
    X.note(bad ? `${bad} цэгт кл. 1-ийн хязгаар хэтэрлээ — ADC-ийн битийг нэмэх эсвэл f_s-г өсгө.` : "Бүх цэгт IEC 62053-21 кл. 1-ийн шаардлага хангагдлаа.", !!bad);
  }
  function balance() {
    const net = lvFeeder({ Sn: 160e3, Pk: 2350 }), r = rng(31), NH = 36, prof = Array.from({ length: NH }, () => hhDay(r, "win")), thief = 20;
    const ratio = measure(2000, X.p.load, { r: rng(5) }).Pm / wave(2000).Pt; let Etr = 0, Em = 0, Eloss = 0, Eth = 0;
    for (let k = 0; k < NST; k++) { const S = Array.from({ length: net.n }, () => [0, 0]); for (let h = 0; h < NH; h++) { const nd = 2 + Math.floor(h / 3); S[nd][0] += prof[h][k] * 1000; S[nd][1] += prof[h][k] * 330;
        Em += prof[h][k] * 0.25 * (h === thief ? ratio : 1); if (h === thief) Eth += prof[h][k] * 0.25 * (1 - ratio); }
      const b = bfsweep(net, S, 410, { Un: 400 }); Etr += b.P0 / 1000 * 0.25; Eloss += b.loss / 1000 * 0.25; }
    bal = { Etr, Em, Eloss, Eth, L: (Etr - Em) / Etr * 100, Lt: Eloss / Etr * 100 };
    X.row(["Тэнцэл (КТП ↔ 36 тоолуур)", "—", nf(Etr, 1) + " кВт·ц", nf(Em, 1) + " кВт·ц", nf(bal.L, 2), "—", bal.L - bal.Lt > 1 ? "Техникийн бус алдагдал!" : "Хэвийн", `техн. ${nf(bal.Lt, 2)} %`]);
    X.result(`<b>Тэнцлийн арга:</b> КТП-ийн хяналтын тоолуур ${nf(Etr, 1)} кВт·ц/хоног, 36 хэрэглэгчийн тоолуурын нийлбэр ${nf(Em, 1)} кВт·ц → нийт алдагдал <b>${nf(bal.L, 2)} %</b>; ачааллын урсгалаар (backward–forward sweep) тооцсон техникийн алдагдал ${nf(bal.Lt, 2)} % → техникийн бус ${nf(bal.L - bal.Lt, 2)} % (${nf(bal.Etr - bal.Em - bal.Eloss, 2)} кВт·ц).${X.p.tamper !== "none" ? ` 21-р тоолуур «${TAMP[X.p.tamper]}» — ${nf(Eth, 2)} кВт·ц бүртгэгдээгүй; тоолуурын I_L/I_N тэнцэл ${nf(M.imb * 100, 0)} % → үйл явдлын бүртгэлд илэрнэ.` : ""}`);
  }
  const I = {
    title: "Ухаалаг тоолуур: тоон хэмжилт (f_s, ADC), RMS, P, Q, S, PF, гармоник, нарийвчлалын анги, TOU, AMI, хулгай илрүүлэх",
    goal: "Ухаалаг тоолуурын <b>хүчдэл ба гүйдлийн дискретчлэл</b>-ийг (түүврийн давтамж, ADC-ийн бит, цонхны урт) өөрчилж RMS, <b>P = ⟨u·i⟩</b>, Q, S, PF-ийн тооцооны алдааг шугаман ба шугаман бус ачаалалд үнэлэх; IEC 62053-21-ийн <b>нарийвчлалын анги</b>-ийн туршилт хийх; <b>олон тарифт (TOU)</b> регистр, <b>DLMS/COSEM</b>-оор алсаас унших, чадал хязгаарлах реле, <b>хулгай</b> (нейтраль тасалсан, соронз, тойруулга) ба трансформаторын <b>тэнцлийн арга</b>-аар алдагдал илрүүлэх.",
    kit: ["Нэг фазын ухаалаг тоолуур 230 В, 5(60) А, кл. 1, 1000 имп/кВт·ц (шунт + нейтралын CT, Σ-Δ ADC)", "Ачаалал: халаагуур, угаалгын машин, LED + компьютер (SMPS)", "Цахим осциллограф, эталон тоолуур (кл. 0.1)", "DCU (G3-PLC), HES / MDM программ", "Соронз, тойруулах утас (хулгайн загвар)"],
    theory: "<p><b>Дискретчлэл:</b> u[k] = u(k/f<sub>s</sub>), ADC-ийн алхам q = 2·FS/2<sup>b</sup>; квантлалын шуугиан σ = q/√12. U<sub>RMS</sub> = √(Σu²/N), I<sub>RMS</sub> = √(Σi²/N); <b>P = (1/N)·Σ u[k]·i[k]</b>; S = U<sub>RMS</sub>·I<sub>RMS</sub>; Q₁ — суурь давтамжийн ДФХ-аар (эсвэл u-г T/4-өөр шилжүүлж); D = √(S² − P² − Q₁²); PF = P/S = cos φ₁/√(1 + THD<sub>I</sub>²) (хүчдэл синус үед).</p>" +
      "<p><b>Найквист:</b> f<sub>s</sub> > 2·h·f — эс бөгөөс h-р гармоник алиас болж (f<sub>s</sub> = 800 Гц үед 15-р гармоник 50 Гц дээр буна) P-д алдаа оруулна. Цонх бүхэл тооны үетэй биш бол (f ≠ 50.00 Гц) leakage. IEC 61000-4-30: 10 үе (200 мс).</p>" +
      "<p><b>IEC 62053-21 кл. 1:</b> 0.1·I<sub>b</sub> ≤ I ≤ I<sub>max</sub>, cos φ = 1 — ±1.0 %; 0.05·I<sub>b</sub> — ±1.5 %; cos φ = 0.5 инд. — ±1.0 % (0.2 I<sub>b</sub>-оос). <b>Энерги:</b> E = Σ P·Δt, импульс n = E·1000. <b>TOU:</b> T1/T2/T3 регистр (OBIS 1.8.1–1.8.3). <b>DLMS/COSEM (IEC 62056):</b> объект = OBIS код + класс (Register, Profile generic), HES ← DCU ← G3-PLC.</p>" +
      "<p><b>Хулгай илрүүлэх:</b> нэг фазын тоолуур фаз (шунт) ба нейтрал (CT) хоёр гүйдлийг хэмжинэ — |I<sub>L</sub> − I<sub>N</sub>|/max > 12.5 % → тамперын үйл явдал, тооцоо max(I<sub>L</sub>, I<sub>N</sub>)-аар; нейтраль тасарсан (газраар буцсан) үед U алга — «neutral missing»; соронз — Холл мэдрэгч. <b>Тэнцлийн арга:</b> E<sub>КТП</sub> − ΣE<sub>тоолуур</sub> = техникийн (ачааллын урсгалаар) + техникийн бус алдагдал.</p>",
    safety: "Тоолуурын клеммийн тагийг зөвхөн ломбо тавих эрхтэй хүн нээнэ; гүйдэлтэй үед фаз, нейтралыг солихгүй. Нейтраль тасалсан холболт нь газардуулгад хүчдэл гаргах үхлийн аюултай — бодит байдалд хэзээ ч бүү хий.",
    steps: ["Халаагуур ачааллаар f_s = 4 кГц, 16 бит үед U, I, P-г хэмжиж жинхэнэ утгатай харьцуулна", "LED + компьютер (SMPS) ачаалалд гармоник, PF, D-г үнэлнэ", "f_s-г 800 Гц хүртэл бууруулж алиасын нөлөөг (P-ийн алдаа) ажиглана", "ADC-ийн битийг 10 болгож «Нарийвчлалын туршилт» хийн кл. 1-тэй харьцуулна", "Хоногийн ачааллыг гүйлгэж TOU регистр, төлбөрийг тооцоолно; чадлын хязгаарыг туршина", "DLMS/COSEM-оор алсаас уншина", "Хулгайн хувилбар бүрийг оруулж I_L/I_N тэнцэл ба тэнцлийн аргаар илрүүлнэ"],
    params: [
      { k: "load", n: "Ачааллын төрөл", opts: Object.entries(LOADS).map(([k, v]) => [k, v.n]), v: "R" },
      { k: "P", n: "Ачааллын чадал", u: "кВт", min: 0.05, max: 9, step: 0.05, v: 2 },
      { k: "fs", n: "Түүврийн давтамж f_s", u: "Гц", opts: [["800", "800 Гц"], ["1600", "1.6 кГц"], ["3200", "3.2 кГц"], ["4000", "4 кГц"], ["8000", "8 кГц"]], v: "4000" },
      { k: "bits", n: "ADC-ийн бит", opts: [["8", "8 бит"], ["10", "10 бит"], ["12", "12 бит"], ["16", "16 бит"], ["24", "24 бит (Σ-Δ)"]], v: "16" },
      { k: "cyc", n: "Хэмжилтийн цонх", opts: [["1", "1 үе (20 мс)"], ["10", "10 үе (200 мс, IEC 61000-4-30)"], ["50", "50 үе (1 с)"]], v: "10" },
      { k: "ilim", n: "Чадал хязгаарлах реле (I_lim)", u: "А", min: 5, max: 63, step: 1, v: 40 },
      { k: "tamper", n: "Хулгай / гэмтэл", opts: Object.entries(TAMP), v: "none" },
      { k: "gv", n: "График", opts: [["wave", "Түүвэр (u, i)"], ["harm", "Гүйдлийн гармоник"], ["tou", "TOU регистр"], ["acc", "Нарийвчлалын туршилт"]], v: "wave" },
    ],
    actions: [{ k: "meas", n: "Хэмжих", icon: "search", pri: true }, { k: "acc", n: "Нарийвчлалын туршилт", icon: "check" }, { k: "day", n: "Хоног гүйлгэх (TOU)", icon: "play" }, { k: "ami", n: "DLMS/COSEM унших", icon: "bolt" }, { k: "relay", n: "Реле дахин залгах", icon: "reset" }, { k: "bal", n: "Тэнцлийн арга (КТП)", icon: "zap" }],
    chart: { x: "t, мс", y: "u, i", type: "both", series: [{ n: "u" }, { n: "i" }] },
    cols: ["Нөхцөл", "cos φ / ачаалал", "P хэмжсэн, Вт", "P жинхэнэ, Вт", "Алдаа, %", "Хязгаар, %", "Дүгнэлт", "Тайлбар"],
    view: { pos: [1.8, 5.4, 13.4], target: [1.8, 1.4, -1.0] },
    reset() { relay = true; ovT = 0; trips = 0; ami = null; day = null; dayRun = false; dayT = 0; acc = null; bal = null; impAcc = 0; X.result(null); X.act("day", { on: false }); recalc(); setChart(); },
    onParam(k) { recalc(); if (k === "load" && X.p.load === "S") X.step(1); if (k === "fs" && +X.p.fs <= 800) X.step(2); if (k === "tamper") { day = null; if (X.p.tamper !== "none") X.step(6); } if (k === "P" || k === "load") day = null; setChart(); },
    onAction(k) {
      if (k === "meas") { const m = M; X.row([LOADS[X.p.load].n.split(" (")[0] + (X.p.tamper !== "none" ? " · " + TAMP[X.p.tamper].split(" (")[0] : ""), `${nf(m.PF, 3)} / ${X.p.P} кВт`, nf(m.Pm, 1), nf(m.w.Pt, 1), nf(m.eP, 3), "±1", Math.abs(m.eP) <= 1 ? "Тэнцэнэ" : "Тэнцэхгүй", `f_s ${m.fs}, ${m.bits} бит, THD_I ${nf(m.w.thdI * 100, 0)} %${m.imb > 0.125 ? ", тэнцэл " + nf(m.imb * 100, 0) + " %!" : ""}`]); X.step(0);
        if (m.alias.length) X.note(`f_s = ${m.fs} Гц < 2·h·f: ${m.alias.join(", ")}-р гармоник алиас болж байна.`, true); }
      else if (k === "acc") { accTest(); X.setParam("gv", "acc"); X.step(3); }
      else if (k === "day") { dayRun = !dayRun; X.act("day", { on: dayRun }); if (dayRun) { dayT = 0; runDay(); } X.step(4); }
      else if (k === "ami") { const d = day || runDay(); ami = { t: 0 }; X.step(5);
        X.result(`<b>DLMS/COSEM хариу</b> (HES ← DCU ← G3-PLC, AARQ/AARE холболт, GET.request):<br>0.0.96.1.0.255 тоолуурын №: 2026-0412-8817<br>1.0.1.8.0.255 нийт импорт: ${nf(d.reg[0] + d.reg[1] + d.reg[2], 3)} кВт·ц<br>1.0.1.8.1 / 1.8.2 / 1.8.3: ${d.reg.map((v) => nf(v, 3)).join(" / ")} кВт·ц<br>1.0.32.7.0 U: ${nf(M.Ur, 1)} В · 1.0.31.7.0 I: ${nf(M.Ir, 2)} А · 1.0.13.7.0 PF: ${nf(M.PF, 3)}<br>0.0.96.3.10 реле: ${relay ? "холбогдсон" : "салсан"} · 0.0.96.11.0 үйл явдал: ${M.imb > 0.125 ? "tamper (I_L≠I_N)" : X.p.tamper === "mag" ? "magnetic field" : X.p.tamper === "ncut" ? "neutral missing" : "—"}<br>Хоцрол ≈ ${nf(1.2 + R() * 2, 1)} с (G3-PLC 33 кбит/с, 2 үсрэлт). 15 мин профайл (1.0.99.1.0): ${NST} мөр.`); }
      else if (k === "relay") { relay = true; ovT = 0; X.note("Реле дахин залгагдлаа (алсаас — DLMS disconnect control, class 70)."); }
      else if (k === "bal") { balance(); X.step(6); }
      setChart(); dirty = true;
    },
    tick(dt, tm) {
      const m = M; let Pnow = relay ? m.Pm : 0;
      if (relay && m.w.It > +X.p.ilim) { ovT += dt; if (ovT > 3) { relay = false; trips++; X.note(`Гүйдэл ${nf(m.w.It, 1)} А > I_lim ${X.p.ilim} А (3 с) — реле салгалаа.`, true); X.row(["Чадал хязгаарлалт", "—", nf(m.Pm, 0), nf(m.w.Pt, 0), "—", "—", "Реле салсан", `I = ${nf(m.w.It, 1)} А`]); dirty = true; } } else ovT = 0;
      if (dayRun) { dayT += dt * 1.2; if (dayT >= 24) { dayRun = false; X.act("day", { on: false }); const d = day; X.result(`<b>Хоногийн бүртгэл (TOU):</b> ${TOU.map((t, i) => `${t.n}: ${nf(d.reg[i], 2)} кВт·ц × ${t.p} ₮`).join("; ")} → <b>${nf(d.cost, 0)} ₮</b> (жинхэнэ хэрэглээгээр ${nf(d.costT, 0)} ₮${Math.abs(d.cost - d.costT) > 1 ? `, зөрүү ${nf(d.costT - d.cost, 0)} ₮` : ""}). Реле ${d.tr} удаа салсан. Тарифын үнэ — жишээ.`); X.setParam("gv", "tou"); setChart(); } else { const k = Math.floor(dayT * 4); Pnow = day.st[clamp(k, 0, NST - 1)][1] * 1000; } }
      // LED импульс: 1000 имп/кВт·ц (хоногийн горимд 1 с = 1.2 ц хурдасгасан)
      const sp = dayRun ? 4320 : 1; led += (Pnow / 1000) * 1000 / 3600 * dt * Math.min(sp, 40); if (led >= 1) { led -= Math.floor(led); pulses = 0.08; impAcc += 0.001 * (dayRun ? 0 : 1); }
      pulses -= dt; ledL.set(pulses > 0); relL.set(true, relay ? "#22c55e" : "#ef4444");
      const tp = X.p.tamper; mag.visible = tp === "mag"; jump.visible = tp === "byp"; earth.visible = nGap.visible = tp === "ncut"; nGap.scale.setScalar(0.7 + 0.4 * Math.abs(Math.sin(tm * 9)));
      const ld = X.p.load, on = relay && Pnow > 1;
      heatM.emissiveIntensity = on && (ld === "R" || ld === "X") ? 1.2 * clamp(Pnow / 3000, 0.2, 1) : 0; if (on && (ld === "M" || ld === "X")) drum.rotation.z += dt * 9;
      monM.emissiveIntensity = on && (ld === "S" || ld === "X") ? 0.9 : 0; leds.forEach((b) => (b.material.emissiveIntensity = on && (ld === "S" || ld === "X") ? 1.5 : 0));
      curF.set(on, 0.4 + Pnow / 2500, 16); curF.tick(dt);
      if (ami) { ami.t += dt; amiF.set(ami.t < 4, 2.2, 10); if (ami.t > 4) ami = null; } else amiF.set(false); amiF.tick(dt);
      if (gD(dt) || dirty) { drawLCD(tm); if (dirty) drawScope(); dirty = false;
        setL(lblM, `${nf(Pnow / 1000, 3)} кВт · ${relay ? "реле ON" : "реле OFF"}${M.imb > 0.125 || tp === "mag" || tp === "ncut" ? " · ⚠ tamper" : ""}`);
        setL(lblL, `${LOADS[ld].n.split(" (")[0]} — ${nf(m.w.It, 1)} А${dayRun ? " · " + fmtT(dayT) : ""}`); }
    },
    read() {
      const m = M, d = day;
      return [["U_RMS", `${nf(m.Ur, 2)} В (${nf(m.eU, 3)} %)`], ["I_RMS (фаз) / I_N", `${nf(m.Ir, 3)} / ${nf(m.In, 3)} А`], ["P хэмжсэн / жинхэнэ", `${nf(m.Pm, 1)} / ${nf(m.w.Pt, 1)} Вт`], ["P-ийн алдаа", nf(m.eP, 3), "%"], ["Q₁ (ДФХ) / Q (T/4)", `${nf(m.Q1, 0)} / ${nf(m.Qsh, 0)} вар`],
        ["S / D", `${nf(m.Sm, 0)} ВА / ${nf(m.D, 0)} ВА`], ["PF / cos φ₁", `${nf(m.PF, 3)} / ${nf(m.cos1, 3)}`], ["THD_I", nf(m.w.thdI * 100, 1), "%"], ["ADC алхам (гүйдэл)", nf(m.qI * 1000, 3), "мА"], ["Найквист / алиас", `${nf(m.nyq, 0)} Гц${m.alias.length ? " / h " + m.alias.join(",") : ""}`],
        ["Тэнцэл |I_L − I_N|", `${nf(m.imb * 100, 1)} %${m.imb > 0.125 ? " ⚠" : ""}`], ["Реле", relay ? "холбогдсон" : `салсан (${trips})`], ["Регистр T1/T2/T3", d ? d.reg.map((v) => nf(v, 2)).join(" / ") + " кВт·ц" : "—"], ["Алдагдал (тэнцэл)", bal ? `${nf(bal.L, 2)} % (техн. ${nf(bal.Lt, 2)} %)` : "—"]];
    },
    busy: () => dayRun,
    snap: () => ({ relay, dayRun, dayT, trips }),
    load(s) { if (!s) return; relay = s.relay !== false; dayRun = !!s.dayRun; dayT = +s.dayT || 0; trips = +s.trips || 0; recalc(); if (dayRun) runDay(); X.act("day", { on: dayRun }); setChart(); },
  };
  shadow(mt); shadow(ldG);
  return I;
};

/* ======================================================================
   mon — айлын хэрэглээний мониторинг: 1 с / 1 мин өгөгдөл, NILM, суурь ачаалал, өдрүүдийн харьцуулалт, DR, зөвлөмж
   ====================================================================== */
const SIG = [
  { k: "fr", n: "Хөргөгч", P: 110, Q: 85, c: "#0891b2" }, { k: "st", n: "Цахилгаан плитк", P: 1800, Q: 0, c: "#dc2626" },
  { k: "wh", n: "Угаалгын маш. — халаагч", P: 2100, Q: 0, c: "#f59e0b" }, { k: "wm", n: "Угаалгын маш. — мотор", P: 260, Q: 230, c: "#a16207" },
  { k: "ws", n: "Угаалгын маш. — шахалт", P: 520, Q: 380, c: "#7c3aed" }, { k: "bo", n: "Бойлер (ус халаагч)", P: 1500, Q: 0, c: "#16a34a" },
];
// Айлын нэг хоногийн 1 с-ийн өгөгдөл: төхөөрөмж бүрийн тогтвортой чадал + нийт P, Q (асаалтын гүйдэл, гэрэл, ТВ, шуугиантай)
function genHome(seed, o = {}) {
  const r = rng(seed), dt = o.dt || 1, n = Math.round(86400 / dt), wk = !!o.wk, sh = o.shift || 0;
  const A = {}; SIG.forEach((s) => (A[s.k] = new Float32Array(n)));
  const P = new Float32Array(n), Q = new Float32Array(n), put = (k, t0, t1, v) => { for (let i = Math.max(0, Math.floor(t0 / dt)); i < Math.min(n, Math.floor(t1 / dt)); i++) A[k][i] = v; };
  // хөргөгч: компрессорын мөчлөг (гэмтэлтэй жийргэвч → ажиллах хувь өснө)
  for (let t = r() * 1500; t < 86400;) { const on = (o.ff ? 1250 : 720) * (0.85 + 0.3 * r()), off = (o.ff ? 760 : 1500) * (0.85 + 0.3 * r()); put("fr", t, t + on, 1); t += on + off; }
  // плитк: хоол хийх үе (термостат ~2 мин мөчлөг)
  const cook = wk ? [[9.0, 25], [13.0, 35], [18.5, 50]] : [[7.1, 15], [18.7, 40]];
  cook.forEach(([h, m]) => { const t0 = (h + (r() - 0.5) * 0.6) * 3600, t1 = t0 + m * 60; put("st", t0, t0 + 300, 1); for (let t = t0 + 300; t < t1;) { const per = 100 + 40 * r(), d = 0.65 * per; put("st", t, t + d, 1); t += per; } });
  // угаалгын машин: халаах → мотор → ус шавхах → шахах (DR: 22:30 руу шилжинэ)
  const wh = (wk ? 10.5 : (o.dr ? 22.5 : 19.5)) * 3600 + (r() - 0.5) * 1200;
  put("wh", wh, wh + 840, 1); put("wm", wh + 900, wh + 3000, 1); put("ws", wh + 3120, wh + 3540, 1);
  // бойлер: өглөөний шүршүүр, оройн хэрэглээ (DR: 23:00), бага дулаан алдагдлын нөхөлт
  [[6.8, 45], [o.dr ? 23.0 : 21.2, 35], [2.0, 8], [12.0, 8], [16.0, 8]].forEach(([h, m]) => { const t0 = (h + (r() - 0.5) * 0.3) * 3600; put("bo", t0, t0 + m * 60 * (0.9 + 0.2 * r()), 1); });
  const nz = o.noise || 0, light = (h) => (h >= 17.5 && h < 23.5) || (h >= 6.5 && h < 7.7), tv = (h) => (wk ? h >= 10 && h < 23 : h >= 19 && h < 23);
  let lastFr = 0, inr = 0;
  for (let i = 0; i < n; i++) {
    const h = (i * dt) / 3600 + sh; let p = 55, q = 22;
    for (const s of SIG) { const v = A[s.k][i]; if (v) { p += s.P * (1 + 0.02 * Math.sin(i * 0.01 + s.P)); q += s.Q; } A[s.k][i] = v * s.P; }
    if (A.fr[i] && !lastFr) inr = Math.max(1, Math.round(2 / dt)); lastFr = A.fr[i];
    if (inr > 0) { p += 450 / Math.max(1, dt / 2); q += 420 / Math.max(1, dt / 2); inr--; }
    if (light(h)) { p += 120; q += 45; } if (tv(h)) { p += 90; q -= 25; }
    P[i] = p + nz * r.g(); Q[i] = q + nz * 0.5 * r.g();
  }
  return { P, Q, A, dt, n, wk };
}
// 1 с → dt с дундаж
function resample(a, k) { if (k <= 1) return a; const n = Math.floor(a.length / k), o = new Float32Array(n); for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < k; j++) s += a[i * k + j]; o[i] = s / k; } return o; }
// NILM: тогтвортой хэсгүүдийн хоорондох алхам (ΔP, ΔQ) → хамгийн ойрын гарын үсэг
function nilm(P, Q, dt, thr) {
  const ev = [], need = dt >= 60 ? 2 : 3; let seg = { s: 0, n: 1, p: P[0], q: Q[0] }, tr = -1, run = 0, cand = null;
  for (let i = 1; i < P.length; i++) {
    const mp = seg.p / seg.n;
    if (tr < 0) { if (Math.abs(P[i] - mp) > thr * 0.5) { tr = i; run = 0; cand = null; } else { seg.n++; seg.p += P[i]; seg.q += Q[i]; } continue; }
    if (cand && Math.abs(P[i] - cand.p / cand.n) <= thr * 0.5) { cand.n++; cand.p += P[i]; cand.q += Q[i]; run++; } else { cand = { s: i, n: 1, p: P[i], q: Q[i] }; run = 1; }
    if (run >= need) {
      const dP = cand.p / cand.n - seg.p / seg.n, dQ = cand.q / cand.n - seg.q / seg.n;
      if (Math.abs(dP) > thr) {
        let best = null, bd = 1e9; for (const s of SIG) { const d = Math.hypot((Math.abs(dP) - s.P) / Math.max(40, 0.06 * s.P), (Math.sign(dP) * dQ - s.Q) / Math.max(40, 0.2 * Math.abs(s.Q))); if (d < bd) { bd = d; best = s; } }
        ev.push({ t: tr * dt, dP, dQ, on: dP > 0, a: bd < 3 ? best.k : null, d: bd });
      }
      seg = cand; tr = -1; cand = null;
    }
  }
  return ev;
}
ME.mon = (X) => {
  let D = null, key = "", EV = null, EVr = null, play = false, tH = 12, hist = null, drRes = null, dirty = true, adv = null;
  const gB = gate(5);
  function data() {
    const k = JSON.stringify([X.p.noise, X.p.dtype, X.p.ff, X.p.part > 0]); if (k === key && D) return D;
    D = genHome(4100 + (X.p.dtype === "we" ? 7 : 0), { wk: X.p.dtype === "we", ff: !!X.p.ff, noise: +X.p.noise, dr: +X.p.part > 0 });
    D.truth = []; for (const s of SIG) { const a = D.A[s.k]; let last = 0, e = 0; for (let i = 0; i < a.length; i++) { if ((a[i] > 0) !== (last > 0)) D.truth.push({ t: i, a: s.k, on: a[i] > 0 }); last = a[i]; e += a[i]; } s.Etrue = e / 3.6e6; D["E_" + s.k] = e / 3.6e6; }
    D.Etot = D.P.reduce((s, v) => s + v, 0) / 3.6e6; D.P60 = resample(D.P, 60); D.Q60 = resample(D.Q, 60);
    const night = Array.from(D.P60.slice(0, 300)).sort((a, b) => a - b); D.base = night[Math.floor(night.length * 0.05)];
    key = k; EV = null; return D;
  }
  function runNilm() {
    const d = data(), res = +X.p.res, P = res > 1 ? d.P60 : d.P, Q = res > 1 ? d.Q60 : d.Q, ev = nilm(P, Q, res, +X.p.thr), tol = res > 1 ? 120 : 6;
    const used = new Set(); let tp = 0, fp = 0; const per = {}; SIG.forEach((s) => (per[s.k] = { tp: 0, fp: 0, fn: 0, E: 0, on: null }));
    for (const e of ev) { if (!e.a) { fp++; continue; } let hit = -1; for (let j = 0; j < d.truth.length; j++) { const g = d.truth[j]; if (!used.has(j) && g.a === e.a && g.on === e.on && Math.abs(g.t - e.t) <= tol) { hit = j; break; } }
      if (hit >= 0) { used.add(hit); tp++; per[e.a].tp++; } else { fp++; per[e.a].fp++; }
      const p = per[e.a]; if (e.on) p.on = e.t; else if (p.on != null) { p.E += SIG.find((s) => s.k === e.a).P * (e.t - p.on) / 3.6e6; p.on = null; } }
    d.truth.forEach((g, j) => { if (!used.has(j)) per[g.a].fn++; });
    const fn = d.truth.length - used.size, pr = tp / Math.max(1, tp + fp), rc = tp / Math.max(1, tp + fn), f1 = 2 * pr * rc / Math.max(1e-9, pr + rc);
    let num = 0, den = 0; SIG.forEach((s) => { num += Math.abs(per[s.k].E - s.Etrue); den += s.Etrue; }); const acc = 1 - num / (2 * Math.max(den, 1e-9));
    EV = ev; EVr = { tp, fp, fn, pr, rc, f1, acc, per, n: ev.length, res }; return EVr;
  }
  // өмнөх 7 хоногийн цагийн хэрэглээ (1 мин алхамтай үүсгэнэ)
  function history() {
    if (hist) return hist; const days = [];
    for (let k = 1; k <= 7; k++) { const g = genHome(9000 + k * 31, { dt: 60, wk: k % 7 === 5 || k % 7 === 6, ff: false, noise: 10 }); const h = new Array(24).fill(0); for (let i = 0; i < g.n; i++) h[Math.floor(i / 60)] += g.P[i] / 60000; days.push(h); }
    const avg = new Array(24).fill(0).map((_, h) => days.reduce((s, d) => s + d[h], 0) / 7), sd = avg.map((m, h) => Math.sqrt(days.reduce((s, d) => s + (d[h] - m) ** 2, 0) / 6));
    hist = { days, avg, sd }; return hist;
  }
  function today() { const d = data(), h = new Array(24).fill(0); for (let i = 0; i < d.P60.length; i++) h[Math.floor(i / 60)] += d.P60[i] / 60000; return h; }
  // фидерийн түвшний DR: 36 өрх (hhDay) + уян хатан ачаалал (угаалгын машин, бойлер) — оролцогчид 22:30 руу шилжүүлнэ
  function drFeeder() {
    const net = lvFeeder({ Sn: 160e3, Pk: 2350 }), r = rng(808), NH = 36, part = +X.p.part / 100, base = Array.from({ length: NH }, () => hhDay(r, "win"));
    const flex = Array.from({ length: NH }, () => ({ w: 18 + 3 * r(), b: 20 + 1.5 * r(), dr: r() < part }));
    const sim = (useDR) => { let pk = 0, pkT = 0, umin = 9, Epk = 0; const prof = [];
      for (let k = 0; k < NST; k++) { const h = k / 4, S = Array.from({ length: net.n }, () => [0, 0]); let tot = 0;
        for (let i = 0; i < NH; i++) { const f = flex[i], sw = useDR && f.dr, w0 = sw ? 22.5 : f.w, b0 = sw ? 23 : f.b; let p = base[i][k];
          if (h >= w0 && h < w0 + 0.25) p += 2.1; else if (h >= w0 + 0.25 && h < w0 + 1) p += 0.26; if (h >= b0 && h < b0 + 0.6) p += 1.5;
          const nd = 2 + Math.floor(i / 3); S[nd][0] += p * 1000; S[nd][1] += p * 330; tot += p; }
        const b = bfsweep(net, S, 410, { Un: 400 }); prof.push([h, b.P0 / 1000]); if (b.P0 / 1000 > pk) { pk = b.P0 / 1000; pkT = h; } umin = Math.min(umin, Math.min(...b.u.slice(2))); if (h >= 17 && h < 22) Epk += b.P0 / 4000; }
      return { pk, pkT, umin, Epk, prof }; };
    drRes = { a: sim(false), b: sim(true), part }; return drRes;
  }

  /* ---------------- 3D: айлын зүсэлт ---------------- */
  const fl0 = X.box(11, 0.08, 5.6, "#c8a27a", { r: 0.8 }); X.add(fl0, -1.6, -0.075, -0.3);
  const wB = X.box(11, 3.2, 0.15, "#f1f5f9", { r: 0.9 }); X.add(wB, -1.6, 0, -3.05); const wL = X.box(0.15, 3.2, 5.6, "#e2e8f0", { r: 0.9 }); X.add(wL, -7.1, 0, -0.3);
  const tile = X.box(4.2, 1.1, 0.02, "#e0f2fe", { r: 0.4 }); X.add(tile, -4.6, 0.9, -2.96);
  // хөргөгч
  const fr = new T.Group(); X.add(fr, -6.3, 0, -2.4); fr.add(X.rbox(0.9, 2.2, 0.8, 0.06, "#f8fafc", { r: 0.35 })); const frH = X.box(0.04, 0.5, 0.05, "#94a3b8", { m: 0.6 }); frH.position.set(0.35, 1.2, 0.42); fr.add(frH);
  const frL = lamp(X, "#38bdf8", 0.04); frL.g.position.set(0, 1.9, 0.41); fr.add(frL.g); X.tag(fr.children[0], "Хөргөгч — компрессор 110 Вт, 85 вар (асаалтын гүйдэл ~5×)");
  // плитк
  const st = new T.Group(); X.add(st, -4.9, 0, -2.5); st.add(X.box(0.9, 0.9, 0.7, "#e5e7eb")); const stTop = X.box(0.9, 0.03, 0.7, "#111827"); stTop.position.y = 0.9; st.add(stTop);
  const plM = own(X, "#3f1d1d", { e: "#ff3b1f", ei: 0 }); [[-0.2, -0.15], [0.2, -0.15], [-0.2, 0.17], [0.2, 0.17]].forEach(([x, z]) => { const p = new T.Mesh(new T.CylinderGeometry(0.13, 0.13, 0.02, 24), plM); p.position.set(x, 0.94, z); st.add(p); });
  X.tag(st.children[0], "Цахилгаан плитк 1.8 кВт (идэвхтэй ачаалал, термостатын мөчлөг)");
  // угаалгын машин
  const wm = new T.Group(); X.add(wm, -3.6, 0, -2.5); wm.add(X.rbox(0.8, 0.9, 0.7, 0.05, "#f8fafc", { r: 0.4 }));
  const drum = new T.Group(); drum.position.set(0, 0.48, 0.36); wm.add(drum); const dr0 = X.cyl(0.25, 0.25, 0.03, "#94a3b8", { seg: 24, m: 0.5 }); dr0.rotation.x = Math.PI / 2; drum.add(dr0); drum.add(X.box(0.42, 0.04, 0.04, "#334155"));
  const wmL = lamp(X, "#f59e0b", 0.03); wmL.g.position.set(0.28, 0.8, 0.36); wm.add(wmL.g); X.tag(wm.children[0], "Угаалгын машин: халаагч 2.1 кВт → мотор 260 Вт → шахалт 520 Вт");
  // бойлер
  const bo = new T.Group(); X.add(bo, -2.4, 1.4, -2.65); const boC = X.cyl(0.32, 0.32, 1.1, "#f8fafc", { seg: 24 }); bo.add(boC); const boL = lamp(X, "#ef4444", 0.035); boL.g.position.set(0, 0.6, 0.32); bo.add(boL.g); X.tag(boC, "Бойлер (цахилгаан ус халаагч) 80 л, 1.5 кВт");
  // ТВ, гэрэл
  const tvS = new T.Group(); X.add(tvS, 0.2, 0, -2.6); tvS.add(X.box(1.6, 0.5, 0.45, "#7c4a2d")); const tv = X.box(1.3, 0.75, 0.06, "#111827"); tv.position.set(0, 0.6, 0); tvS.add(tv);
  const tvM = own(X, "#0f172a", { e: "#60a5fa", ei: 0 }); const tvP = new T.Mesh(new T.PlaneGeometry(1.2, 0.66), tvM); tvP.position.set(0, 0.975, 0.032); tvS.add(tvP); X.tag(tv, "ТВ 90 Вт (SMPS — багтаамжит Q) — NILM-д «тодорхойгүй»");
  const lgM = own(X, "#fef3c7", { e: "#fde68a", ei: 0 }); const lg0 = new T.Mesh(new T.SphereGeometry(0.16, 16, 10), lgM); lg0.position.set(-3.2, 2.9, -0.6); X.g.add(lg0);
  // ухаалаг тоолуур (гадна хана), IHD таблет, NILM сервер урсгал
  const mtr = new T.Group(); X.add(mtr, -7.2, 1.3, 1.4); mtr.add(X.rbox(0.1, 0.6, 0.45, 0.03, "#e5e7eb")); const mS = X.screen(0.32, 0.14, { px: 160, bg: "#a7c4a0", fg: "#0f172a" }); mS.mesh.rotation.y = -Math.PI / 2; mS.mesh.position.set(-0.06, 0.42, 0); mtr.add(mS.mesh); X.tag(mtr.children[0], "Ухаалаг тоолуур: 1 с-ийн P, Q (HAN порт / P1)");
  const ihd = X.screen(0.9, 0.6, { px: 360, bg: "#0b1220", fg: "#7dd3fc" }); const tbl = X.box(1.6, 0.75, 0.9, "#a16207"); X.add(tbl, -0.5, 0, 0.8); ihd.mesh.position.set(-0.5, 1.12, 0.9); ihd.mesh.rotation.x = -0.5; X.g.add(ihd.mesh); X.tag(ihd.mesh, "Гэрийн дэлгэц (IHD): агшин чадал, өдрийн хэрэглээ, зөвлөмж");
  const dF = flow(X, 12, 0.05, "#22d3ee").path([[-7.1, 1.6, 1.4], [-6.0, 2.6, 1.0], [-3.0, 3.1, 0.9], [-0.5, 1.5, 0.9]]); X.g.add(dF.mesh);
  const B = board(X, 5.2, 2.5, { px: 1100, y: 0.55, bg: "#ffffff" }); X.add(B.g, 4.6, 0, -1.6); B.g.rotation.y = -0.4;
  const lblI = X.label("", [-0.5, 1.75, 0.9]);
  function drawBoard() {
    const d = data(), cur = Math.floor(tH * 3600);
    B.scr.set((c, W, H) => {
      c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, H);
      const pts = []; for (let i = 0; i < d.P60.length; i += 2) pts.push([i / 60, d.P60[i]]);
      const dpts = []; if (+X.p.res === 1) for (let i = Math.max(0, cur - 1800); i < Math.min(d.n, cur + 1800); i += 5) dpts.push([i / 3600, d.P[i]]);
      gplot(c, 6, 40, W - 12, H * 0.5 - 40, [{ pts, c: "#334155", w: 2 }, { pts: dpts, c: "#0891b2", w: 2 }], { xr: [0, 24], yr: [0, 4500], xt: [0, 3, 6, 9, 12, 15, 18, 21, 24], fs: 18, xl: "Цаг", yl: "P, Вт", lines: [{ x: tH, c: "#e11d48" }, { y: d.base, n: `суурь ${nf(d.base, 0)} Вт`, c: "#16a34a" }, { x: 17, c: "#f59e0b" }, { x: 21, c: "#f59e0b" }],
        over: (sx, sy) => { if (EV) for (const e of EV) { c.fillStyle = e.a ? SIG.find((s) => s.k === e.a).c : "#94a3b8"; c.fillRect(sx(e.t / 3600) - 1.5, e.on ? sy(4300) : sy(4050), 3, 14); } } });
      txt(c, `Нийт хэрэглээ ${nf(d.Etot, 2)} кВт·ц/хоног · ${+X.p.res === 1 ? "1 с" : "1 мин"} өгөгдөл${EVr ? ` · NILM: F1 ${nf(EVr.f1, 2)}, энергийн нарийвчлал ${nf(EVr.acc * 100, 0)} %` : ""}`, 14, 20, { f: F(22, 800) });
      // P–Q хавтгай
      const ep = EV ? EV.map((e) => [Math.abs(e.dP), Math.sign(e.dP) * e.dQ]) : [];
      gplot(c, 6, H * 0.52, W * 0.5 - 10, H * 0.48 - 6, [{ pts: ep, c: "#64748b", line: false, dots: 3 }], { xr: [0, 2500], yr: [-150, 500], fs: 17, xl: "|ΔP|, Вт", yl: "ΔQ, вар",
        over: (sx, sy) => SIG.forEach((s) => { c.strokeStyle = s.c; c.lineWidth = 3; c.beginPath(); c.ellipse(sx(s.P), sy(s.Q), Math.abs(sx(s.P + 3 * Math.max(40, 0.06 * s.P)) - sx(s.P)), Math.abs(sy(s.Q + 3 * Math.max(40, 0.2 * Math.abs(s.Q))) - sy(s.Q)), 0, 0, TAU); c.stroke(); txt(c, s.n.split(" — ").pop().slice(0, 10), sx(s.P) + 6, sy(s.Q) - 12, { f: F(15, 800), c: s.c }); }) });
      // төхөөрөмжийн энерги (жинхэнэ ба NILM)
      const x0 = W * 0.53, bw = (W * 0.45) / SIG.length, mx = Math.max(...SIG.map((s) => s.Etrue), 0.1);
      txt(c, "Энерги: жинхэнэ (бүдэг) / NILM", x0, H * 0.55, { f: F(19, 800) });
      SIG.forEach((s, i) => { const x = x0 + i * bw, hb = (H * 0.33), y0 = H * 0.93, h1 = s.Etrue / mx * hb, h2 = EVr ? EVr.per[s.k].E / mx * hb : 0;
        c.fillStyle = s.c + "55"; c.fillRect(x + 6, y0 - h1, bw * 0.4, h1); c.fillStyle = s.c; c.fillRect(x + 6 + bw * 0.42, y0 - Math.min(h2, hb * 1.2), bw * 0.4, Math.min(h2, hb * 1.2));
        txt(c, s.n.split(" — ").pop().split(" ")[0].slice(0, 8), x + bw / 2, y0 + 16, { f: F(15, 700), a: "center" }); });
    });
  }
  function setChart() {
    const gv = X.p.gv, d = data();
    if (gv === "time") { X.chartCfg({ x: "Цаг", y: "P, Вт", type: "line", series: [{ n: "P (1 мин)", c: "#334155" }, { n: "Суурь ачаалал", c: "#16a34a" }], xr: [0, 24], yr: [0, 4500], lines: [{ x: 17, n: "оргил", c: "#f59e0b" }, { x: 21, c: "#f59e0b" }] });
      const p = []; for (let i = 0; i < d.P60.length; i += 3) p.push([i / 60, d.P60[i]]); X.plotSet(0, p); X.plotSet(1, [[0, d.base], [24, d.base]]); }
    else if (gv === "pq") { X.chartCfg({ x: "|ΔP|, Вт", y: "ΔQ, вар", type: "scatter", series: SIG.map((s) => ({ n: s.n.split(" — ").pop(), c: s.c })).concat([{ n: "Тодорхойгүй", c: "#94a3b8" }]), xr: [0, 2500], yr: [-150, 500], lines: [] });
      SIG.forEach((s, i) => X.plotSet(i, EV ? EV.filter((e) => e.a === s.k).map((e) => [Math.abs(e.dP), Math.sign(e.dP) * e.dQ]) : [[s.P, s.Q]])); X.plotSet(SIG.length, EV ? EV.filter((e) => !e.a).map((e) => [Math.abs(e.dP), Math.sign(e.dP) * e.dQ]) : []); }
    else if (gv === "hour") { const h = history(), td = today(); X.chartCfg({ x: "Цаг", y: "кВт·ц / цаг", type: "line", series: [{ n: "Өнөөдөр", c: "#dc2626" }, { n: "7 хоногийн дундаж", c: "#2563eb" }, { n: "+2σ", c: "#93c5fd" }], xr: [0, 24], yr: null, lines: [] });
      X.plotSet(0, td.map((v, i) => [i + 0.5, v])); X.plotSet(1, h.avg.map((v, i) => [i + 0.5, v])); X.plotSet(2, h.avg.map((v, i) => [i + 0.5, v + 2 * h.sd[i]])); }
    else { const r = drRes || drFeeder(); X.chartCfg({ x: "Цаг", y: "P_КТП, кВт (36 өрх)", type: "line", series: [{ n: "DR-гүй", c: "#dc2626" }, { n: `DR (${X.p.part} % оролцоо)`, c: "#16a34a" }], xr: [0, 24], yr: null, lines: [{ x: 17, n: "оргил 17–21", c: "#f59e0b" }, { x: 21, c: "#f59e0b" }] });
      X.plotSet(0, r.a.prof); X.plotSet(1, r.b.prof); }
  }
  function advice() {
    const d = data(), h = history(), td = today(), fr = d.A.fr, duty = fr.reduce((s, v) => s + (v > 0 ? 1 : 0), 0) / fr.length, pkE = td.slice(17, 21).reduce((s, v) => s + v, 0);
    const tips = [];
    tips.push(`Суурь ачаалал ${nf(d.base, 0)} Вт → жилд ${nf(d.base * 8.76, 0)} кВт·ц; standby төхөөрөмжийг (ТВ, чиглүүлэгч, цэнэглэгч) унтраавал ~${nf(Math.max(0, d.base - 35) * 8.76, 0)} кВт·ц/жил хэмнэнэ.`);
    tips.push(duty > 0.45 ? `⚠ Хөргөгчийн компрессорын ажиллах хувь ${nf(duty * 100, 0)} % (хэвийн 30–40 %) — хаалганы жийргэвч, мөс хайлуулалт, конденсаторын тоосыг шалга.` : `Хөргөгчийн ажиллах хувь ${nf(duty * 100, 0)} % — хэвийн.`);
    tips.push(`Оройн оргилд (17–21) ${nf(pkE, 2)} кВт·ц (${nf(pkE / d.Etot * 100, 0)} %): угаалгын машин, бойлерыг таймераар 22:30-аас хойш шилжүүлбэл T2 → T3 тарифаар хэмнэнэ.`);
    const anom = td.map((v, i) => [i, v]).filter(([i, v]) => v > h.avg[i] + 2 * h.sd[i]).map(([i]) => i);
    tips.push(anom.length ? `Сүүлийн 7 хоногоос гажсан цаг: ${anom.map((i) => i + ":00").join(", ")}.` : "Өнөөдрийн цагийн хэрэглээ 7 хоногийн дундажтай нийцэж байна.");
    adv = tips; X.result("<b>Хэмнэлтийн зөвлөмж:</b><br>• " + tips.join("<br>• ")); X.step(6);
  }
  const I = {
    title: "Эрчим хүчний хэрэглээний мониторинг: ачааллын профайл, NILM (төхөөрөмж ялгах), суурь ачаалал, demand response, хэмнэлт",
    goal: "Ухаалаг тоолуурын <b>1 секунд ба 1 минутын</b> нийт хэрэглээнээс алхмын өөрчлөлтийг илрүүлж <b>P–Q гарын үсгээр</b> (хөргөгч, плитк, угаалгын машин, бойлер) төхөөрөмж ялгах (<b>NILM</b>), нарийвчлалыг (F1, энергийн нарийвчлал) өгөгдлийн давтамж, шуугиан, босгоос хамааруулан үнэлэх; суурь ачаалал, сүүлийн 7 хоногтой харьцуулалт, <b>demand response</b>-ийн айл ба 0.4 кВ фидерийн түвшний үр дүнг тооцож хэмнэлтийн зөвлөмж гаргах.",
    kit: ["Ухаалаг тоолуур (HAN/P1 порт, 1 с P, Q)", "Гэрийн дэлгэц (IHD), NILM сервер", "Хөргөгч, цахилгаан плитк, угаалгын машин, бойлер, ТВ, гэрэл", "КТП 160 кВА + 36 өрхийн 0.4 кВ фидер (DR-ийн нөлөө)"],
    theory: "<p><b>NILM</b> (Hart, 1992): нийт P(t), Q(t)-д тогтвортой хэсгүүдийг ялгаж, тэдгээрийн хоорондох алхам ΔP, ΔQ-г тооцно (асаалтын гүйдлийг алгасна). Төхөөрөмжийг гарын үсгийн хавтгайд хамгийн ойрын хөршөөр ангилна: d = √(((|ΔP|−P<sub>s</sub>)/σ<sub>P</sub>)² + ((ΔQ−Q<sub>s</sub>)/σ<sub>Q</sub>)²), d > 3 → тодорхойгүй. ON/OFF хосоор E = P<sub>s</sub>·Δt.</p>" +
      "<p><b>Үнэлгээ:</b> Precision = TP/(TP+FP), Recall = TP/(TP+FN), F1 = 2PR/(P+R); энергийн нарийвчлал = 1 − Σ|Ê<sub>i</sub> − E<sub>i</sub>|/(2ΣE<sub>i</sub>). 1 минутын дундаж богино үйл явдал (термостатын мөчлөг, хөргөгчийн асаалт)-ыг бүдгэрүүлнэ; ижил P-тэй идэвхтэй ачааллыг (плитк, бойлер, халаагч) Q-ээр ялгах боломжгүй — хугацаа, цаг зэрэг нэмэлт шинж хэрэгтэй.</p>" +
      "<p><b>Суурь ачаалал</b> — шөнийн 1 мин чадлын 5-р перцентиль (үргэлж асаалттай). <b>Гажиг</b> — цагийн хэрэглээ > μ + 2σ (сүүлийн 7 хоног). <b>Demand response:</b> уян хатан ачааллыг (угаалга, ус халаалт) оргилоос (17–21) шөнө рүү шилжүүлэхэд КТП-ийн оргил буурч, фидерийн хүчдэл сайжирна; эцсийн хэрэглээ өөрчлөгдөхгүй ч өртөг TOU-аар буурна.</p>",
    safety: "Тоолуурын HAN портыг зөвхөн тусгаарлагдсан (оптик/RJ12, SELV) интерфейсээр холбоно. Хэрэглээний өгөгдөл хувийн мэдээлэл — NILM нь айлын амьдралын хэв маягийг илрүүлж болох тул зөвшөөрөл, шифрлэлт, нэргүйжүүлэлт шаардлагатай.",
    steps: ["Хоногийн 1 с өгөгдлийг гүйлгэж төхөөрөмжүүдийн асаалт/унтралтыг ажиглана", "NILM-ийг 1 с өгөгдөлд ажиллуулж P–Q хавтгайд үйл явдлыг ангилна", "1 мин өгөгдөл, шуугиан, босгыг өөрчилж F1, энергийн нарийвчлалыг харьцуулна", "Суурь ачаалал ба сүүлийн 7 хоногийн харьцуулалтыг гаргана", "Хөргөгчийн гэмтлийг оруулж гажгийг илрүүлнэ", "DR-ийн оролцоог өөрчилж КТП-ийн оргил, хүчдэлийн бууралтыг үнэлнэ", "Хэмнэлтийн зөвлөмж гаргана"],
    params: [
      { k: "res", n: "Өгөгдлийн давтамж", opts: [["1", "1 секунд"], ["60", "1 минут (дундаж)"]], v: "1" },
      { k: "noise", n: "Хэмжилтийн шуугиан σ", u: "Вт", min: 0, max: 80, step: 1, v: 8 },
      { k: "thr", n: "Алхам илрүүлэх босго", u: "Вт", min: 30, max: 400, step: 5, v: 70 },
      { k: "dtype", n: "Өдрийн төрөл", opts: [["wd", "Ажлын өдөр"], ["we", "Амралтын өдөр"]], v: "wd" },
      { k: "ff", n: "Хөргөгчийн гэмтэл (жийргэвч)", bool: true, v: false },
      { k: "part", n: "DR-д оролцох өрх", u: "%", min: 0, max: 100, step: 10, v: 0 },
      { k: "gv", n: "График", opts: [["time", "Хоногийн профайл"], ["pq", "P–Q гарын үсэг"], ["hour", "7 хоногтой харьцуулалт"], ["dr", "DR — КТП-ийн ачаалал"]], v: "time" },
    ],
    actions: [{ k: "play", n: "Хоног гүйлгэх", icon: "play" }, { k: "nilm", n: "NILM ажиллуулах", icon: "search", pri: true }, { k: "cmp", n: "7 хоногтой харьцуулах", icon: "timer" }, { k: "dr", n: "DR-ийн үр дүн", icon: "zap" }, { k: "adv", n: "Хэмнэлтийн зөвлөмж", icon: "check" }],
    chart: { x: "Цаг", y: "P, Вт", type: "line", series: [{ n: "P" }] },
    cols: ["Төхөөрөмж / туршилт", "P_s, Вт", "Q_s, вар", "TP / FP / FN", "E жинхэнэ, кВт·ц", "E NILM, кВт·ц", "Алдаа, %", "Тайлбар"],
    view: { pos: [-0.4, 5.8, 12.6], target: [-0.6, 1.3, -1.0] },
    reset() { play = false; tH = 12; EV = null; EVr = null; drRes = null; adv = null; X.act("play", { on: false }); X.result(null); setChart(); dirty = true; },
    onParam(k) { if (k !== "gv") { EV = null; EVr = null; } if (k === "part") drRes = null; if (k === "res" || k === "noise" || k === "thr") X.step(2); if (k === "ff" && X.p.ff) X.step(4); setChart(); dirty = true; },
    onAction(k) {
      if (k === "play") { play = !play; if (play && tH >= 23.9) tH = 0; X.act("play", { on: play }); X.step(0); }
      else if (k === "nilm") { const r = runNilm(), d = data(); X.setParam("gv", "pq"); X.step(1);
        SIG.forEach((s) => { const p = r.per[s.k]; X.row([s.n, s.P, s.Q, `${p.tp} / ${p.fp} / ${p.fn}`, nf(s.Etrue, 3), nf(p.E, 3), nf((p.E - s.Etrue) / Math.max(s.Etrue, 1e-6) * 100, 0), `${r.res === 1 ? "1 с" : "1 мин"}, босго ${X.p.thr} Вт`]); });
        X.row([`НИЙТ (${r.res === 1 ? "1 с" : "1 мин"}, σ ${X.p.noise} Вт)`, "—", "—", `${r.tp} / ${r.fp} / ${r.fn}`, nf(d.Etot, 2), "—", "—", `P ${nf(r.pr, 2)}, R ${nf(r.rc, 2)}, F1 ${nf(r.f1, 2)}, энерги ${nf(r.acc * 100, 0)} %`]);
        X.note(`NILM: ${r.n} үйл явдал, F1 = ${nf(r.f1, 2)}, энергийн нарийвчлал ${nf(r.acc * 100, 0)} %.`); }
      else if (k === "cmp") { const h = history(), td = today(), d = data(); X.setParam("gv", "hour"); X.step(3);
        X.result(`<b>Харьцуулалт:</b> өнөөдөр ${nf(d.Etot, 2)} кВт·ц, 7 хоногийн дундаж ${nf(h.avg.reduce((s, v) => s + v, 0), 2)} кВт·ц; суурь ачаалал ${nf(d.base, 0)} Вт (${nf(d.base * 24 / 1000, 2)} кВт·ц/хоног = ${nf(d.base * 24 / 10 / d.Etot, 0)} %). Гажсан цаг (> μ + 2σ): ${td.map((v, i) => [i, v]).filter(([i, v]) => v > h.avg[i] + 2 * h.sd[i]).map(([i]) => i + ":00").join(", ") || "байхгүй"}.`); }
      else if (k === "dr") { const r = drFeeder(); X.setParam("gv", "dr"); X.step(5);
        X.row([`DR ${X.p.part} % (36 өрх)`, "—", "—", "—", nf(r.a.Epk, 1), nf(r.b.Epk, 1), nf((r.b.pk - r.a.pk) / r.a.pk * 100, 1), `оргил ${nf(r.a.pk, 1)} → ${nf(r.b.pk, 1)} кВт (${fmtT(r.b.pkT)}), U_min ${nf(r.a.umin, 3)} → ${nf(r.b.umin, 3)} pu`]);
        X.note(`КТП-ийн оргил ${nf(r.a.pk, 1)} → ${nf(r.b.pk, 1)} кВт; 17–21 цагийн энерги ${nf(r.a.Epk, 1)} → ${nf(r.b.Epk, 1)} кВт·ц.`); }
      else if (k === "adv") advice();
      setChart(); dirty = true;
    },
    tick(dt) {
      if (play) { tH += dt * 0.5; if (tH >= 24) { tH = 24 - 1e-6; play = false; X.act("play", { on: false }); } }
      const d = data(), i = clamp(Math.floor(tH * 3600), 0, d.n - 1), on = (k) => d.A[k][i] > 0, h = tH;
      frL.set(on("fr")); plM.emissiveIntensity = on("st") ? 1.6 : 0; if (on("wm") || on("ws")) drum.rotation.z += dt * (on("ws") ? 30 : 6); wmL.set(on("wh") || on("wm") || on("ws")); boL.set(on("bo"));
      tvM.emissiveIntensity = (d.wk ? h >= 10 && h < 23 : h >= 19 && h < 23) ? 0.9 : 0; lgM.emissiveIntensity = (h >= 17.5 && h < 23.5) || (h >= 6.5 && h < 7.7) ? 2 : 0;
      dF.set(true, 1.4, 12); dF.tick(dt);
      if ((play && gB(dt)) || dirty) { dirty = false;
        setL(ihd, [`${fmtT(tH)}  ${nf(d.P[i], 0)} Вт`, `Өнөөдөр ${nf(d.Etot, 1)} кВт·ц`, `Суурь ${nf(d.base, 0)} Вт`, EVr ? `NILM F1 ${nf(EVr.f1, 2)}` : "NILM: —"]);
        setL(mS, [`${nf(d.P[i] / 1000, 2)} kW`]);
        setL(lblI, SIG.filter((s) => on(s.k)).map((s) => s.n.split(" — ").pop()).join(", ") || "Идэвхтэй төхөөрөмжгүй (суурь ачаалал)");
        drawBoard(); }
    },
    read() {
      const d = data(), i = clamp(Math.floor(tH * 3600), 0, d.n - 1), r = EVr, h = hist;
      return [["Цаг", fmtT(tH)], ["Агшин P / Q", `${nf(d.P[i], 0)} Вт / ${nf(d.Q[i], 0)} вар`], ["Хоногийн хэрэглээ", nf(d.Etot, 2), "кВт·ц"], ["Суурь ачаалал", `${nf(d.base, 0)} Вт (${nf(d.base * 8.76, 0)} кВт·ц/жил)`],
        ["Хөргөгчийн ажиллах хувь", nf(d.A.fr.reduce((s, v) => s + (v > 0 ? 1 : 0), 0) / d.n * 100, 0), "%"], ["NILM үйл явдал", r ? `${r.n} (TP ${r.tp}, FP ${r.fp}, FN ${r.fn})` : "—"], ["Precision / Recall", r ? `${nf(r.pr, 2)} / ${nf(r.rc, 2)}` : "—"], ["F1", r ? nf(r.f1, 3) : "—"],
        ["Энергийн нарийвчлал", r ? nf(r.acc * 100, 1) : "—", "%"], ["7 хоногийн дундаж", h ? nf(h.avg.reduce((s, v) => s + v, 0), 2) + " кВт·ц" : "—"], ["КТП-ийн оргил (DR-гүй / DR)", drRes ? `${nf(drRes.a.pk, 1)} / ${nf(drRes.b.pk, 1)} кВт` : "—"], ["Зөвлөмж", adv ? `${adv.length} зүйл` : "—"]];
    },
    busy: () => play,
    snap: () => ({ tH, play }),
    load(s) { if (!s) return; tH = clamp(+s.tH || 0, 0, 24); play = !!s.play; X.act("play", { on: play }); dirty = true; },
  };
  shadow(fr); shadow(st); shadow(wm); shadow(tvS);
  return I;
};

/* ======================================================================
   mg — микрогридийн динамик: PCC, дизель (инерц, governor), BESS grid-forming (P–f, Q–U droop), PV (GFL), UFLS, хар асаалт, синхрончлол
   ====================================================================== */
const MGL = [{ n: "L1 эмнэлэг (чухал)", P: 0.15, Q: 0.05 }, { n: "L2 сургууль, орон сууц", P: 0.2, Q: 0.08 }, { n: "L3 худалдааны төв", P: 0.2, Q: 0.09 }];
ME.mg = (X) => {
  const f0 = 50, DG = { S: 0.8, P: 0.64, H: 1.2, R: 0.04 }, BS = { S: 0.55, P: 0.5, E: 1.0 }, PVk = 0.4, HM = 0.12, H = 0.002;
  let s = null, ev = null, hist = [], tT = 0, dirty = true, seq = null, syncOn = false, motorT = -1, cloudT = -1;
  const gP = gate(10), gB = gate(4);
  function init() {
    s = { f: 50, U: 1, dfdt: 0, pcc: true, dg: "on", dgT: 0, dgP: 0.15, dgQ: 0.05, dgSet: 0.15, bP: 0, bQ: 0, bSet: 0, bTrip: false, soc: 0.7, pvP: 0, pvOn: true, pvT: 0, pvRe: -1,
      Lon: [true, true, true], uf: [0, 0], phi: 0, fg: 50, blk: false, Ppcc: 0, Qpcc: 0, lowT: 0, irrK: 1 };
    hist = []; tT = 0; ev = null; seq = null; syncOn = false; motorT = -1; cloudT = -1;
  }
  const forming = () => s.pcc || s.dg === "on" || (X.p.bmode === "gfm" && !s.bTrip);
  function startEv(n) { if (ev) endEv(); ev = { n, t: 0, fmin: s.f, fmax: s.f, roc: 0, umin: s.U, shed: 0, L0: s.Lon.slice() }; }
  function endEv() {
    const shed = MGL.reduce((a, l, i) => a + (ev.L0[i] && !s.Lon[i] ? l.P * 1000 * +X.p.load / 100 : 0), 0);
    X.row([ev.n, X.p.bmode === "gfm" ? `GFM m_p ${X.p.mp} %, H_v ${X.p.hv} с` : "GFL (P тогтмол)", s.dg === "on" ? "асаалттай" : "—", nf(ev.fmin, 2), nf(ev.fmax, 2), nf(ev.roc, 2), nf(ev.umin, 3), nf(shed, 0), s.blk ? "БҮРЭН ТАСАРСАН" : nf(s.f, 2) + " Гц тогтворжсон"]);
    ev = null; dirty = true;
  }
  function step(h, t) {
    const lf = +X.p.load / 100, mp = +X.p.mp / 100, hv = +X.p.hv, gfm = X.p.bmode === "gfm";
    s.fg = 50 + 0.03 * Math.sin(t / 23);
    if (s.blk) { s.U = Math.max(0, s.U - h * 3); s.f = Math.max(0, s.f - h * 4); return; }
    const df = (s.f - f0) / f0, U = s.U;
    // ачаалал (f, U-ээс хамаарал) + мотор асаалт
    let Lp = 0, Lq = 0; MGL.forEach((l, i) => { if (s.Lon[i]) { Lp += l.P * lf * (1 + 1.5 * df) * U; Lq += l.Q * lf * U * U; } });
    if (motorT >= 0) { const mt = motorT; Lp += 0.1 * U; Lq += (mt < 1.5 ? 0.32 : 0.06) * U * U; }
    if (seq && seq.inr > 0) { Lq += 0.25; seq.inr -= h; }
    // PV (grid-following): f–W (50.2 Гц-ээс 40 %/Гц), хүчдэлгүй бол ажиллахгүй
    const irr = +X.p.irr / 100 * s.irrK, pvA = PVk * irr;
    if (s.pvOn && forming()) { const red = s.f > 50.2 ? clamp(1 - 0.4 * (s.f - 50.2), 0, 1) : 1; s.pvP += (pvA * red - s.pvP) * Math.min(1, h / 0.15); } else s.pvP = 0;
    // дизель: droop governor + хоцрол, AVR
    if (s.dg === "on") { const ref = clamp(s.dgSet - (s.f - f0) / (DG.R * f0) * DG.P, 0, DG.P * 1.05); s.dgP += (ref - s.dgP) * Math.min(1, h / 0.6);
      const qr = clamp((1.0 - U) / 0.03 * DG.S, -0.4, 0.55); s.dgQ += (qr - s.dgQ) * Math.min(1, h / 0.2); } else { s.dgP = 0; s.dgQ = 0; }
    // BESS: grid-forming (P–f, Q–U droop + виртуал инерц) эсвэл grid-following (P_set)
    if (!s.bTrip) { let pr, qr;
      if (gfm) { pr = s.bSet - (s.f - f0) / (mp * f0) * BS.P - 2 * hv * BS.P * s.dfdt / f0; qr = (1.0 - U) / 0.04 * BS.S; }
      else { pr = s.bSet; qr = 0; if (!forming()) { s.bTrip = true; } }
      if (s.soc <= 0.05 && pr > 0) pr = 0; if (s.soc >= 0.98 && pr < 0) pr = 0;
      pr = clamp(pr, -BS.P, BS.P); const qm = Math.sqrt(Math.max(0, BS.S ** 2 - pr * pr)); qr = clamp(qr, -qm, qm);
      s.bP += (pr - s.bP) * Math.min(1, h / 0.03); s.bQ += (qr - s.bQ) * Math.min(1, h / 0.03); s.soc = clamp(s.soc - s.bP * h / 3600 / BS.E, 0, 1); } else { s.bP = 0; s.bQ = 0; }
    const Pg = s.dgP + s.bP + s.pvP, Qg = s.dgQ + s.bQ, loss = 0.015 * Lp;
    if (s.pcc) { s.Ppcc = Lp + loss - Pg; s.Qpcc = Lq - Qg; s.f = s.fg; s.dfdt = 0; s.U += (1.0 - 0.02 * s.Qpcc - U) * Math.min(1, h / 0.05); s.phi = 0; }
    else {
      s.Ppcc = 0; s.Qpcc = 0;
      if (!forming()) { s.blk = true; s.Lon = [false, false, false]; s.pvOn = false; X.note("Хүчдэл үүсгэх эх үүсвэргүй (grid-following инвертер дангаараа) — микрогрид бүрэн тасарлаа!", true); dirty = true; return; }
      const HS = (s.dg === "on" ? DG.H * DG.S : 0) + (gfm && !s.bTrip ? hv * BS.S : 0) + HM + 0.02;
      s.dfdt = f0 * (Pg - Lp - loss) / (2 * HS); s.f += s.dfdt * h;
      s.U = clamp(U + 1.5 * (Qg - Lq) * h, 0, 1.3);
      s.phi = ((s.phi + 360 * (s.f - s.fg) * h + 540) % 360) - 180;
      // UFLS (2 шат) — зөвхөн арлын горимд
      if (X.p.ufls) { [[49.0, 2], [48.6, 1]].forEach(([fl, li], k) => { if (s.f < fl && s.Lon[li]) { s.uf[k] += h; if (s.uf[k] > 0.2) { s.Lon[li] = false; X.note(`UFLS ${k + 1}-р шат: f < ${fl} Гц (0.2 с) — ${MGL[li].n} хасагдлаа.`, true); dirty = true; } } else s.uf[k] = 0; }); }
      // хамгаалалт: PV (EN 50549: 47.5–51.5 Гц), генераторын давтамж/хүчдэлийн хамгаалалт → бүрэн тасралт
      if (s.pvOn && (s.f < 47.5 || s.f > 51.5 || s.U < 0.8)) { s.pvT += h; if (s.pvT > 0.2) { s.pvOn = false; s.pvRe = 0; X.note("PV инвертер давтамж/хүчдэлийн хамгаалалтаар салгагдлаа (EN 50549).", true); dirty = true; } } else s.pvT = 0;
      if (s.f < 47.0 || s.f > 52.5 || s.U < 0.6) { s.lowT += h; if (s.lowT > 0.5) { s.blk = true; s.dg = "off"; s.Lon = [false, false, false]; s.pvOn = false; X.note(`Давтамж ${nf(s.f, 2)} Гц / хүчдэл ${nf(s.U, 2)} pu — бүх эх үүсвэр хамгаалалтаар салж бүрэн тасралт (blackout)!`, true); dirty = true; } } else s.lowT = 0;
    }
    if (!s.pvOn && !s.blk && s.pvRe >= 0) { const okF = Math.abs(s.f - 50) < 0.1 && s.U > 0.9; s.pvRe = okF ? s.pvRe + h : 0; if (s.pvRe > 20) { s.pvOn = true; s.pvRe = -1; X.note("PV дахин холбогдлоо (f, U тогтвортой ≥ 20 с — бодит 60 с)."); dirty = true; } }
    // хоёрдогч удирдлага (микрогридийн контроллер) — давтамжийг сэргээж, синхрончлолд f_g + 0.05 рүү
    if (!s.pcc && (X.p.sec || syncOn)) { const tgt = syncOn ? s.fg + 0.05 : 50, e = tgt - s.f; if (gfm && !s.bTrip) s.bSet = clamp(s.bSet + 0.25 * e * h, -BS.P, BS.P); if (s.dg === "on") s.dgSet = clamp(s.dgSet + 0.25 * e * h, 0, DG.P); }
    if (syncOn && !s.pcc && Math.abs(s.f - s.fg) < 0.1 && Math.abs(s.U - 1) < 0.05 && Math.abs(s.phi) < 10) {
      s.pcc = true; syncOn = false; X.row(["Синхрончлол (ANSI 25)", `Δf ${nf(s.f - s.fg, 3)} Гц`, `ΔU ${nf((s.U - 1) * 100, 2)} %`, `Δφ ${nf(s.phi, 1)}°`, "—", "—", nf(s.U, 3), "0", "PCC хаагдлаа — сүлжээний горим"]);
      X.note(`Синхрончлол: Δf = ${nf(s.f - s.fg, 3)} Гц, ΔU = ${nf((s.U - 1) * 100, 1)} %, Δφ = ${nf(s.phi, 1)}° — IEEE 1547 цонхонд PCC хаагдлаа.`); X.step(5); dirty = true; s.bSet = 0;
    }
    if (ev) { ev.fmin = Math.min(ev.fmin, s.f); ev.fmax = Math.max(ev.fmax, s.f); ev.roc = Math.max(ev.roc, Math.abs(s.dfdt)); ev.umin = Math.min(ev.umin, s.U); }
  }
  // хар асаалтын дараалал
  function seqTick(dt) {
    if (!seq) return; seq.t += dt; const t = seq.t, gfm = X.p.bmode === "gfm";
    const at = (k, fn) => { if (!seq.done.has(k) && t >= k) { seq.done.add(k); fn(); dirty = true; } };
    at(1, () => { if (gfm) { s.blk = false; s.bTrip = false; s.f = 50; s.U = 0.2; s.bSet = 0; s.lowT = -3; X.note("1) BESS grid-forming хүчдэл үүсгэж байна (зөөлөн асаалт 0 → 400 В)."); } else { seq.dgFirst = true; s.dg = "crank"; s.dgT = 0; X.note("1) BESS grid-following — хар асаалт хийж чадахгүй; дизелийг эхлүүлнэ (cranking)."); } });
    if (gfm && t > 1 && t < 3) s.U = Math.min(1, s.U + dt * 0.45);
    at(3.5, () => { if (!s.blk || seq.dgFirst) { seq.inr = 0.5; X.note("2) Трансформаторыг залгав (соронзлох гүйдлийн цохилт — Q)."); } });
    at(6, () => { if (!s.blk) { s.Lon[0] = true; X.note("3) L1 эмнэлгийн ачааллыг авав."); } });
    at(7, () => { if (gfm && s.dg !== "on") { s.dg = "crank"; s.dgT = 0; X.note("4) Дизелийг асааж синхрончилно."); } });
    at(12, () => { if (!s.blk) { s.Lon[1] = true; X.note("5) L2 ачааллыг авав."); } });
    at(15, () => { if (!s.blk) { s.pvOn = true; s.pvRe = -1; X.note("6) PV-г дахин холбов."); } });
    at(18, () => { if (!s.blk) { s.Lon[2] = true; X.note("7) L3 ачааллыг авав."); } });
    at(21, () => { X.row(["Хар асаалт", gfm ? "GFM BESS-ээр" : "Дизелээр", s.dg === "on" ? "асаалттай" : "—", nf(seq.fmin, 2), nf(seq.fmax, 2), "—", nf(seq.umin, 3), "0", s.blk ? "АМЖИЛТГҮЙ" : `${s.Lon.filter(Boolean).length}/3 ачаалал сэргэв`]); X.step(4); seq = null; });
    if (seq) { seq.fmin = Math.min(seq.fmin, s.blk ? 99 : s.f); seq.fmax = Math.max(seq.fmax, s.f); seq.umin = Math.min(seq.umin, t > 4 && !s.blk ? s.U : 9); }
  }
  function dgTick(dt) {
    if (s.dg === "crank") { s.dgT += dt; if (s.dgT > 3) { s.dg = "sync"; s.dgT = 0; } }
    else if (s.dg === "sync") { s.dgT += dt; if (s.dgT > 1) { if (s.blk) { s.blk = false; s.f = 50; s.U = 1; s.lowT = -3; } s.dg = "on"; s.dgP = 0; s.dgSet = seq ? 0.15 : 0.2; X.note("Дизель синхрончлогдож шинд залгагдлаа."); dirty = true; } }
  }

  /* ---------------- 3D ---------------- */
  const ground = X.box(16, 0.05, 7, "#b5c99a", { r: 0.95 }); X.add(ground, 0, -0.045, 0);
  const pad = X.box(11.4, 0.04, 1.0, "#9ca3af"); X.add(pad, 0.4, 0.004, -0.55);
  // сүлжээний шугам + PCC
  const gp = pole(X, 3.0, { n: 3, w: 0.8, c: "#94a3b8" }); X.add(gp.g, -7.4, 0, -0.6);
  [-0.34, 0, 0.34].forEach((dz) => X.g.add(sagw(X, [-8.2, 2.9, -0.6 + dz], [-7.4 + dz, 3.02, -0.6], "#111827", 0.12, 0.012)));
  const pccC = cabinet(X, 1.1, 1.9, 0.8, "#d4d9df", { doors: 2 }); X.add(pccC, -6.0, 0, -0.6); X.tag(pccC, "PCC — сүлжээтэй холбох таслуур (ANSI 25 синхрончлол, 27/59/81 реле)");
  const pccL = lamp(X, "#22c55e", 0.07); pccL.g.position.set(-6.0, 1.6, -0.18); X.g.add(pccL.g);
  const pccArm = X.box(0.06, 0.4, 0.06, "#facc15"); pccArm.position.set(-6.0, 1.95, -0.6); X.g.add(pccArm);
  [-0.15, 0, 0.15].forEach((dz) => X.g.add(sagw(X, [-7.4 + dz * 2, 3.0, -0.6], [-6.0, 1.9, -0.6 + dz], "#111827", 0.3, 0.012)));
  // шин
  const bus = X.box(11.2, 0.08, 0.08, "#b45309", { m: 0.6 }); X.add(bus, 0.2, 1.4, -0.55); X.tag(bus, "0.4 кВ-ын микрогридийн шин");
  [-5.2, -2.4, 0.4, 3.2, 5.6].forEach((x) => { const p = X.cyl(0.03, 0.03, 1.4, "#64748b", { seg: 8 }); p.position.set(x, 0, -0.55); X.g.add(p); });
  // дизель генератор (контейнер, радиатор, яндан, утаа)
  const dgG = new T.Group(); X.add(dgG, -3.4, 0, -2.3);
  dgG.add(X.rbox(2.4, 1.2, 1.0, 0.04, "#166534", { r: 0.5, m: 0.2 }));
  for (let k = 0; k < 9; k++) { const gr = X.box(0.04, 0.8, 0.02, "#0f172a"); gr.position.set(0.8 + (k - 4) * 0.06, 0.2, 0.51); dgG.add(gr); }
  const exh = X.cyl(0.07, 0.07, 0.7, "#475569", { m: 0.6 }); exh.position.set(-0.8, 1.2, 0); dgG.add(exh);
  const smk = X.bubbles({ parent: dgG, x: -0.8, z: 0, r: 0.05, y0: 1.9, y1: 3.6, size: 0.09, n: 30, speed: 0.9, color: "#6b7280" });
  const dgT = X.text("Дизель 800 кВА · H = 1.2 с · droop 4 %", { w: 1.9, size: 40, color: "#f8fafc" }); dgT.position.set(-0.2, 0.85, 0.51); dgG.add(dgT); X.tag(dgG.children[0], "Дизель генератор 800 кВА: инерц H = 1.2 с, governor droop R = 4 %, AVR");
  // BESS контейнер + PCS
  const bsG = new T.Group(); X.add(bsG, -0.2, 0, -2.3);
  bsG.add(X.rbox(2.4, 1.2, 1.0, 0.04, "#f1f5f9", { r: 0.5 })); [-0.6, 0, 0.6].forEach((x) => { const d = X.box(0.55, 1.0, 0.01, "#cbd5e1"); d.position.set(x, 0.08, 0.505); bsG.add(d); });
  const bsT = X.text("BESS 500 кВт / 1 МВт·ц", { w: 1.6, size: 44, color: "#0f172a" }); bsT.position.set(0, 0.95, 0.512); bsG.add(bsT); X.tag(bsG.children[0], "Батерейн хуримтлуур + PCS инвертер (grid-forming / grid-following)");
  const socB = X.box(0.12, 1.0, 0.04, "#22c55e", { e: "#22c55e", ei: 0.6 }); socB.position.set(1.3, 0.05, 0.3); bsG.add(socB);
  const pcs = cabinet(X, 0.7, 1.3, 0.5, "#e2e8f0"); X.add(pcs, 1.5, 0, -2.3); X.tag(pcs, "PCS — батерейн инвертер 550 кВА (P–f, Q–U droop, виртуал инерц)");
  // PV массив
  const pvG = new T.Group(); X.add(pvG, 4.4, 0, -2.2); const pvMs = [];
  for (let r = 0; r < 2; r++) for (let k = 0; k < 4; k++) { const m = own(X, "#1e3a8a", { r: 0.25, m: 0.4, e: "#3b82f6", ei: 0 }); const p = new T.Mesh(new T.BoxGeometry(0.8, 0.04, 0.55), m); p.position.set(-1.3 + k * 0.88, 0.55 + r * 0.05, -0.4 + r * 0.75); p.rotation.x = -0.55; pvG.add(p); pvMs.push(m);
    const lg = X.cyl(0.025, 0.025, 0.5, "#94a3b8"); lg.position.set(-1.3 + k * 0.88, 0, -0.4 + r * 0.75); pvG.add(lg); }
  X.tag(pvG.children[0], "PV 400 кВтп (grid-following инвертер, f–W, LVRT)");
  // ачааллын барилгууд
  const bld = MGL.map((l, i) => { const g = new T.Group(); X.add(g, -3.6 + i * 3.4, 0, 1.9); const h = [1.6, 1.3, 1.1][i];
    g.add(X.rbox(2.0, h, 1.2, 0.04, ["#f8fafc", "#fde68a", "#c7d2fe"][i], { r: 0.6 })); const wM = own(X, "#1e293b", { e: "#fde68a", ei: 1 });
    for (let r = 0; r < 2; r++) for (let k = 0; k < 4; k++) { const w = new T.Mesh(new T.PlaneGeometry(0.3, 0.22), wM); w.position.set(-0.66 + k * 0.44, h * 0.32 + r * h * 0.35, 0.61); g.add(w); }
    if (i === 0) { const cr = X.text("✚", { w: 0.4, size: 80, color: "#dc2626" }); cr.position.set(0, h + 0.25, 0.3); g.add(cr); }
    const rl = lamp(X, "#22c55e", 0.06); rl.g.position.set(0.85, h - 0.15, 0.62); g.add(rl.g); X.tag(g.children[0], `${l.n}: ${l.P * 1000} кВт (UFLS ${i === 2 ? "1-р шат 49.0 Гц" : i === 1 ? "2-р шат 48.6 Гц" : "хасахгүй"})`);
    X.g.add(sagw(X, [-3.6 + i * 3.4, 1.4, -0.55], [-3.6 + i * 3.4, h * 0.8, 1.3], "#111827", 0.2, 0.02)); return { g, wM, rl }; });
  const motor = new T.Group(); X.add(motor, 5.9, 0, 1.4); motor.add(X.cyl(0.25, 0.25, 0.6, "#2f6f9f", { seg: 20 })); X.tag(motor.children[0], "L4 насосны мотор 100 кВт (асаалтын Q ≈ 3×)");
  // урсгал
  const fDG = flow(X, 8, 0.06, "#fde047").path([[-3.4, 1.2, -1.8], [-3.4, 1.45, -0.55], [0.2, 1.45, -0.55]]); X.g.add(fDG.mesh);
  const fBS = flow(X, 8, 0.06, "#22d3ee").path([[-0.2, 1.2, -1.8], [-0.2, 1.45, -0.55], [2.0, 1.45, -0.55]]); X.g.add(fBS.mesh);
  const fPV = flow(X, 8, 0.06, "#4ade80").path([[4.4, 0.9, -1.8], [4.4, 1.45, -0.55], [1.0, 1.45, -0.55]]); X.g.add(fPV.mesh);
  const fG = flow(X, 10, 0.07, "#f97316").path([[-7.4, 3.0, -0.6], [-6.0, 1.9, -0.6], [-5.2, 1.45, -0.55], [-1.0, 1.45, -0.55]]); X.g.add(fG.mesh);
  const B = board(X, 3.6, 2.1, { px: 900, y: 0.5, bg: "#0b1220" }); X.add(B.g, 6.0, 0, 0.0); B.g.rotation.y = -0.6;
  const lblF = X.label("", [-0.2, 2.7, -0.55]), lblP = X.label("", [-6.0, 2.55, -0.6]);
  function drawHMI() {
    B.scr.set((c, W, Hh) => {
      panel(c, 6, 6, W - 12, Hh - 12, `Микрогридийн HMI — ${s.blk ? "ТАСРАЛТ" : s.pcc ? "Сүлжээний горим" : "Арлын горим"}`, { tc: s.blk ? "#f87171" : s.pcc ? "#7dd3fc" : "#fbbf24" });
      const fp = hist.map((p) => [p[0], p[1]]), up = hist.map((p) => [p[0], 49 + p[2] * 1]);
      const t1 = hist.length ? hist[hist.length - 1][0] : 0;
      gplot(c, 10, 36, W * 0.62, Hh - 44, [{ pts: fp, c: "#22d3ee", w: 3 }, { pts: up, c: "#f59e0b", w: 2 }], { xr: [t1 - 20, t1 + 0.01], yr: [47.5, 51], fs: 16, dark: true, xl: "t, с", yl: "f, Гц (U: 49 + U pu)", lines: [{ y: 49.0, n: "UFLS 1", c: "#f87171" }, { y: 48.6, n: "UFLS 2", c: "#ef4444" }, { y: 50.2, n: "f–W", c: "#4ade80" }] });
      const x0 = W * 0.66, row = (n, v, y, col) => { txt(c, n, x0, y, { f: F(18, 700), c: "#94a3b8" }); txt(c, v, W - 18, y, { f: F(20, 800), c: col || "#e2e8f0", a: "right" }); };
      row("f", s.blk ? "—" : nf(s.f, 3) + " Гц", 56, "#22d3ee"); row("df/dt", nf(s.dfdt, 2) + " Гц/с", 84); row("U", nf(s.U, 3) + " pu", 112, "#f59e0b"); row("Дизель", `${nf(s.dgP * 1000, 0)} кВт · ${s.dg}`, 140);
      row("BESS", `${nf(s.bP * 1000, 0)} кВт · ${nf(s.bQ * 1000, 0)} квар`, 168); row("PV", `${nf(s.pvP * 1000, 0)} кВт${s.pvOn ? "" : " (салсан)"}`, 196); row("Сүлжээ (PCC)", `${nf(s.Ppcc * 1000, 0)} кВт`, 224);
      row("SOC", nf(s.soc * 100, 1) + " %", 252); row("Δφ (синхр.)", s.pcc ? "—" : nf(s.phi, 1) + "°", 280, Math.abs(s.phi) < 10 ? "#4ade80" : "#f87171");
      row("Ачаалал", MGL.map((l, i) => (s.Lon[i] ? "■" : "□")).join(" "), 308);
    });
  }
  function setChart() {
    const gv = X.p.gv;
    if (gv === "f") X.chartCfg({ x: "t, с", y: "f, Гц", type: "line", series: [{ n: "f", c: "#0891b2" }], xr: null, yr: [47.5, 51], lines: [{ y: 49, n: "UFLS 1 (49.0)", c: "#dc2626" }, { y: 48.6, n: "UFLS 2 (48.6)", c: "#b91c1c" }, { y: 50.2, n: "f–W 50.2", c: "#16a34a" }] });
    else if (gv === "u") X.chartCfg({ x: "t, с", y: "U, pu", type: "line", series: [{ n: "U", c: "#f59e0b" }], xr: null, yr: [0, 1.2], lines: [{ y: 0.9, n: "0.9", c: "#dc2626" }, { y: 1.1, n: "1.1", c: "#dc2626" }] });
    else X.chartCfg({ x: "t, с", y: "P, кВт", type: "line", series: [{ n: "Дизель", c: "#166534" }, { n: "BESS", c: "#0891b2" }, { n: "PV", c: "#16a34a" }, { n: "Сүлжээ", c: "#f97316" }], xr: null, yr: null, lines: [] });
    X.plotClear();
  }
  const I = {
    title: "Микрогридийн динамик: сүлжээ ↔ арлын горим, droop удирдлага, давтамж ба хүчдэлийн шилжилт, UFLS, хар асаалт, синхрончлол",
    goal: "Дизель генератор (инерц, governor), батерейн <b>grid-forming</b> инвертер (P–f ба Q–U droop, виртуал инерц), <b>grid-following</b> PV, гурван ачаалалтай микрогридийг PCC таслуураар <b>арлын горимд</b> шилжүүлж давтамж, хүчдэлийн шилжилтийн хариуг (f<sub>min</sub>, RoCoF, U<sub>min</sub>) хэмжих; ачааллын үсрэлт, үүл, дизелийн гэмтлийн үед <b>UFLS</b> ажиллахыг ажиглах; <b>хар асаалтын дараалал</b>, сүлжээтэй <b>дахин синхрончлох</b> нөхцлийг (Δf, ΔU, Δφ) шалгах.",
    kit: ["PCC таслуур (ANSI 25 синхрончлолын реле, 81U/O, 27/59)", "Дизель генератор 800 кВА (H = 1.2 с, R = 4 %)", "BESS 500 кВт / 1 МВт·ц, PCS 550 кВА", "PV 400 кВтп (EN 50549-1)", "Ачаалал: L1 150 кВт, L2 200 кВт, L3 200 кВт, мотор 100 кВт", "Микрогридийн контроллер (хоёрдогч удирдлага), HMI"],
    theory: "<p><b>Хөдөлгөөний тэгшитгэл:</b> 2·ΣH<sub>i</sub>S<sub>i</sub>/f<sub>0</sub> · df/dt = P<sub>үүсгэвэр</sub> − P<sub>ачаалал</sub>; RoCoF<sub>0</sub> = f<sub>0</sub>·ΔP/(2ΣHS). Инвертерт эргэх масс байхгүй → виртуал инерц P<sub>vi</sub> = −2H<sub>v</sub>S·(df/dt)/f<sub>0</sub>.</p>" +
      "<p><b>Droop:</b> P = P<sub>set</sub> − (f − f<sub>0</sub>)/(m<sub>p</sub>·f<sub>0</sub>)·P<sub>н</sub>; Q = (U<sub>0</sub> − U)/n<sub>q</sub>·S<sub>н</sub> — зэрэгцээ эх үүсвэрүүд ачааллыг P<sub>н</sub>/m<sub>p</sub>-тэй пропорционалиар хуваана; тогтворжсон давтамжийн хазайлт Δf = −ΔP/Σ(P<sub>н</sub>/(m<sub>p</sub>f<sub>0</sub>)) → хоёрдогч удирдлага сэргээнэ. <b>Grid-forming</b> — хүчдэл ба давтамжийг өөрөө үүсгэнэ (хар асаалт боломжтой); <b>grid-following</b> — PLL-ээр гадны хүчдэлийг дагана, дангаараа ажиллахгүй.</p>" +
      "<p><b>UFLS:</b> 49.0 Гц (0.2 с) → L3, 48.6 Гц → L2. <b>PV:</b> 50.2 Гц-ээс дээш 40 %/Гц бууруулна, 47.5–51.5 Гц-ээс гадуур сална (EN 50549-1). <b>Синхрончлол (IEEE 1547-2018, 500 кВА–1.5 МВА):</b> |Δf| ≤ 0.2 Гц, |ΔU| ≤ 5 %, |Δφ| ≤ 15° — энд 0.1 Гц, 5 %, 10°. Асинхрон залгаа: P ≈ U²/X·sin Δφ цохилт.</p>",
    safety: "Арлын горимд PCC-ийн сүлжээ талд ажиллахдаа хүчдэл буцаж ирэхээс (back-feed) сэргийлж таслуурыг түгжинэ (LOTO). Синхрончлолын шалгалтгүй (ANSI 25-гүй) гар аргаар PCC хаах хориотой — генераторын гол, муфтэд гэмтэл учруулна.",
    steps: ["Сүлжээний горимд ачаалал, эх үүсвэрийн хуваарилалтыг ажиглана", "PCC нээж арлын горимд шилжүүлэн f_min, RoCoF, U_min-г бүртгэнэ", "BESS-ийн droop (m_p) ба виртуал инерцийг (H_v) өөрчилж хариуг харьцуулна", "Ачааллын үсрэлт, үүл, дизелийн гэмтлийн үед UFLS-ийн ажиллагааг шалгана", "Хар асаалтын дарааллыг GFM ба GFL горимд туршина", "Сүлжээтэй дахин синхрончилж PCC хаана"],
    params: [
      { k: "bmode", n: "BESS инвертерийн горим", opts: [["gfm", "Grid-forming (droop)"], ["gfl", "Grid-following (P тогтмол)"]], v: "gfm" },
      { k: "mp", n: "P–f droop m_p", u: "%", min: 1, max: 8, step: 0.5, v: 2 },
      { k: "hv", n: "Виртуал инерц H_v", u: "с", min: 0, max: 8, step: 0.5, v: 2 },
      { k: "ufls", n: "UFLS (давтамжаар ачаалал хасах)", bool: true, v: true },
      { k: "sec", n: "Хоёрдогч удирдлага (f сэргээх)", bool: true, v: true },
      { k: "irr", n: "Нарны цацраг (PV)", u: "%", min: 0, max: 100, step: 5, v: 70 },
      { k: "load", n: "Ачааллын түвшин", u: "%", min: 30, max: 130, step: 5, v: 100 },
      { k: "gv", n: "График", opts: [["f", "Давтамж f(t)"], ["u", "Хүчдэл U(t)"], ["p", "Чадлын хуваарилалт"]], v: "f" },
    ],
    actions: [{ k: "isl", n: "PCC нээх / хаах", icon: "bolt", pri: true }, { k: "sync", n: "Синхрончилж холбох", icon: "reset" }, { k: "dg", n: "Дизель асаах / тасраах", icon: "zap" }, { k: "step", n: "Ачааллын үсрэлт (мотор)", icon: "plus" }, { k: "cloud", n: "Үүл (PV −80 %)", icon: "minus" }, { k: "black", n: "Хар асаалт", icon: "play" }],
    chart: { x: "t, с", y: "f, Гц", type: "line", series: [{ n: "f" }] },
    cols: ["Үйл явдал", "BESS", "Дизель", "f_min, Гц", "f_max, Гц", "RoCoF, Гц/с", "U_min, pu", "Хассан, кВт", "Төгсгөл"],
    view: { pos: [0.2, 8.4, 14.0], target: [0.2, 0.9, -0.8] },
    reset() { init(); X.result(null); setChart(); dirty = true; },
    onParam(k) { if (k === "gv") setChart(); if ((k === "mp" || k === "hv") && !s.pcc) X.step(2); if (k === "bmode" && X.p.bmode === "gfm") s.bTrip = false; dirty = true; },
    onAction(k) {
      if (k === "isl") { if (s.pcc) { startEv(`Арлын горим (PCC нээв, импорт ${nf(s.Ppcc * 1000, 0)} кВт)`); s.pcc = false; X.step(1); X.note(`PCC нээгдэв: сүлжээнээс авч байсан ${nf(s.Ppcc * 1000, 0)} кВт тэнцвэргүй байдал болж давтамж ${s.Ppcc > 0 ? "буурна" : "өснө"}.`); }
        else if (!s.blk) { const surge = 1 / 0.1 * Math.sin(s.phi * Math.PI / 180); s.pcc = true; syncOn = false; X.row(["Гар аргаар PCC хаав", `Δf ${nf(s.f - s.fg, 3)} Гц`, `ΔU ${nf((s.U - 1) * 100, 1)} %`, `Δφ ${nf(s.phi, 1)}°`, "—", "—", nf(s.U, 3), "0", Math.abs(s.phi) > 15 ? `ЦОХИЛТ ≈ ${nf(Math.abs(surge), 1)} pu!` : "зөөлөн"]);
          X.note(Math.abs(s.phi) > 15 ? `Асинхрон залгаа! Δφ = ${nf(s.phi, 0)}° → P ≈ U²/X·sin Δφ ≈ ${nf(Math.abs(surge), 1)} pu-ийн цохилт — генератор, муфтэд аюултай.` : "PCC хаагдлаа (фазын зөрүү бага).", Math.abs(s.phi) > 15); s.bSet = 0; }
        else X.note("Микрогрид тасарсан байна — «Хар асаалт» хийнэ үү.", true); }
      else if (k === "sync") { if (s.pcc) X.note("Аль хэдийн сүлжээнд холбогдсон."); else if (s.blk) X.note("Тасралттай — эхлээд хар асаалт.", true); else { syncOn = true; X.note("Синхрончлол: контроллер f-г f_g + 0.05 Гц-д тохируулж, Δφ < 10° болох мөчид PCC-г хаана."); } }
      else if (k === "dg") { if (s.dg === "on") { startEv("Дизель тасарсан (trip)"); s.dg = "off"; X.step(3); } else if (s.dg === "off") { s.dg = "crank"; s.dgT = 0; X.note("Дизель асааж байна (cranking 3 с → синхрончлол)."); } }
      else if (k === "step") { startEv("Ачааллын үсрэлт +100 кВт (мотор)"); motorT = 0; X.step(3); }
      else if (k === "cloud") { startEv(`Үүл: PV ${nf(PVk * +X.p.irr * 10, 0)} → ${nf(PVk * +X.p.irr * 2, 0)} кВт`); cloudT = 0; X.step(3); }
      else if (k === "black") { s.blk = true; s.pcc = false; s.dg = "off"; s.Lon = [false, false, false]; s.pvOn = false; s.U = 0; s.f = 0; s.bTrip = false; s.bSet = 0; syncOn = false; motorT = -1; ev = null;
        seq = { t: 0, done: new Set(), fmin: 99, fmax: 0, umin: 9, inr: 0 }; X.note("Хар асаалт: бүх таслуур нээлттэй, PCC-ийн сүлжээ тал хүчдэлгүй."); }
      dirty = true;
    },
    tick(dt, t) {
      tT += dt; const n = Math.max(1, Math.round(dt / H));
      if (cloudT >= 0) { cloudT += dt; s.irrK = cloudT < 1 ? 1 - 0.8 * cloudT : cloudT < 12 ? 0.2 : Math.min(1, 0.2 + (cloudT - 12) * 0.2); if (cloudT > 16) cloudT = -1; }
      if (motorT >= 0) { motorT += dt; if (motorT > 12) motorT = -1; }
      dgTick(dt); seqTick(dt);
      for (let i = 0; i < n; i++) step(dt / n, tT - dt + (i + 1) * dt / n);
      if (ev) { ev.t += dt; if (ev.t > 6) endEv(); }
      if (gP(dt)) { const row = [+tT.toFixed(2), s.blk ? NaN : s.f, s.U, s.dgP, s.bP, s.pvP, s.Ppcc]; hist.push(row); if (hist.length > 300) hist.shift();
        const gv = X.p.gv; if (gv === "f") { if (!s.blk) X.plot(0, row[0], s.f); } else if (gv === "u") X.plot(0, row[0], s.U); else { X.plot(0, row[0], s.dgP * 1000); X.plot(1, row[0], s.bP * 1000); X.plot(2, row[0], s.pvP * 1000); X.plot(3, row[0], s.Ppcc * 1000); } }
      // 3D
      const on = s.dg === "on" || s.dg === "crank" || s.dg === "sync"; smk.set(on ? 0.25 + 0.75 * clamp(s.dgP / DG.P, 0, 1) : 0);
      fDG.set(s.dgP > 0.01, 0.5 + s.dgP * 4, 8); fBS.set(Math.abs(s.bP) > 0.01, 0.5 + Math.abs(s.bP) * 4, 8, s.bP >= 0 ? 1 : -1); fPV.set(s.pvP > 0.01, 0.5 + s.pvP * 4, 8); fG.set(s.pcc && Math.abs(s.Ppcc) > 0.01, 0.5 + Math.abs(s.Ppcc) * 4, 10, s.Ppcc >= 0 ? 1 : -1);
      [fDG, fBS, fPV, fG].forEach((f) => f.tick(dt));
      pccArm.rotation.z = lerp(pccArm.rotation.z, s.pcc ? 0 : 1.1, 0.2); motor.children[0].rotation.y += motorT >= 0 && !s.blk ? dt * 20 : 0;
      if (gB(dt) || dirty) { dirty = false;
        pccL.set(true, s.pcc ? "#22c55e" : "#ef4444"); socB.scale.y = Math.max(0.02, s.soc); pvMs.forEach((m) => (m.emissiveIntensity = s.pvP / PVk * 1.2));
        bld.forEach((b, i) => { b.wM.emissiveIntensity = s.Lon[i] && !s.blk ? clamp(s.U, 0, 1) * 1.1 : 0; b.rl.set(true, s.Lon[i] && !s.blk ? "#22c55e" : "#ef4444"); });
        setL(lblF, s.blk ? "ТАСРАЛТ — хүчдэлгүй" : `f = ${nf(s.f, 3)} Гц · U = ${nf(s.U, 3)} pu${s.pcc ? "" : " · арлын горим"}${syncOn ? ` · синхр. Δφ ${nf(s.phi, 0)}°` : ""}`);
        setL(lblP, s.pcc ? `PCC хаалттай: ${s.Ppcc >= 0 ? "импорт" : "экспорт"} ${nf(Math.abs(s.Ppcc) * 1000, 0)} кВт` : "PCC нээлттэй");
        drawHMI(); }
    },
    read() {
      const roc = HS();
      function HS() { return (s.dg === "on" ? DG.H * DG.S : 0) + (X.p.bmode === "gfm" && !s.bTrip ? +X.p.hv * BS.S : 0) + HM; }
      return [["Горим", s.blk ? "ТАСРАЛТ" : s.pcc ? "Сүлжээ (PCC хаалттай)" : "Арлын"], ["Давтамж f", s.blk ? "—" : nf(s.f, 3), "Гц"], ["df/dt", nf(s.dfdt, 3), "Гц/с"], ["Хүчдэл U", nf(s.U, 3), "pu"], ["ΣH·S (инерц)", nf(roc, 2), "МВт·с"],
        ["Дизель P / Q", s.dg === "on" ? `${nf(s.dgP * 1000, 0)} кВт / ${nf(s.dgQ * 1000, 0)} квар` : s.dg], ["BESS P / Q", s.bTrip ? "салсан" : `${nf(s.bP * 1000, 0)} кВт / ${nf(s.bQ * 1000, 0)} квар`], ["SOC", nf(s.soc * 100, 1), "%"], ["PV", s.pvOn ? nf(s.pvP * 1000, 0) + " кВт" : "салсан"],
        ["PCC P / Q", `${nf(s.Ppcc * 1000, 0)} кВт / ${nf(s.Qpcc * 1000, 0)} квар`], ["Δφ (сүлжээтэй)", s.pcc ? "—" : nf(s.phi, 1) + "°"], ["Ачаалал", MGL.map((l, i) => (s.Lon[i] && !s.blk ? "L" + (i + 1) : "—")).join(" ")], ["Тогтворжсон Δf (droop)", X.p.bmode === "gfm" ? `≈ ${nf(-0.1 * +X.p.mp / 100 * f0 / (BS.P), 3)} Гц / 100 кВт` : "—"]];
    },
    busy: () => !!ev || !!seq || syncOn || !s.pcc,
    snap: () => ({ s: Object.assign({}, s, { Lon: s.Lon.slice(), uf: s.uf.slice() }), syncOn }),
    load(o) { if (!o || !o.s) return; init(); Object.assign(s, o.s); syncOn = !!o.syncOn; setChart(); dirty = true; },
  };
  shadow(dgG); shadow(bsG); bld.forEach((b) => shadow(b.g));
  return I;
};

/* ======================================================================
   der — тархмал эх үүсвэр: 0.4 кВ-ын фидер, PV нэвтрэлт, hosting capacity, Volt–VAR / Volt–Watt, OLTC, батерей, EV
   ====================================================================== */
const EVO = [["0", "EV байхгүй"], ["25u", "25 % — хяналтгүй"], ["50u", "50 % — хяналтгүй"], ["50s", "50 % — ухаалаг (23:00, 3.7 кВт)"], ["100u", "100 % — хяналтгүй"], ["100s", "100 % — ухаалаг"]];
const CTL = { none: "Удирдлагагүй (cos φ = 1)", pf: "Тогтмол cos φ = 0.95 (авах)", vv: "Volt–VAR Q(U)", vw: "Volt–Watt P(U)", vvw: "Volt–VAR + Volt–Watt" };
// инвертерийн хариу: u (pu), Pa — боломжит PV (кВт), Pk — кВтп → [P, Q] (Q > 0 — сүлжээнд өгөх)
function invPQ(u, Pa, Pk, ctl) {
  const S = 1.1 * Pk; let P = Pa, Q = 0;
  if (ctl === "vw" || ctl === "vvw") P = Math.min(Pa, Pk * (u <= 1.06 ? 1 : u >= 1.1 ? 0.2 : 1 - 0.8 * (u - 1.06) / 0.04));
  if (ctl === "pf") Q = -0.329 * P;
  if (ctl === "vv" || ctl === "vvw") { const q = u <= 0.92 ? 0.44 : u < 0.98 ? 0.44 * (0.98 - u) / 0.06 : u <= 1.02 ? 0 : u < 1.08 ? -0.44 * (u - 1.02) / 0.06 : -0.44; const qm = Math.sqrt(Math.max(0, S * S - P * P)); Q = clamp(q * S, -qm, qm); }
  return [P, Q];
}
ME.der = (X) => {
  const net = lvFeeder({ Sn: 160e3, Pk: 2350 }), N = net.N, HPN = 3, NH = N * HPN, Sn = net.Sn, TAPS = 0.015;
  const perm = (seed) => { const r = rng(seed), a = [...Array(NH).keys()]; for (let i = NH - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } const rk = new Array(NH); a.forEach((h, k) => (rk[h] = k)); return rk; };
  const rkPV = perm(4242), rkEV = perm(977);
  let prof = null, profKey = "", D = null, dKey = "", HC = null, t = 12, run = false, dirty = true, recs = 0;
  const gB = gate(6);
  const evCfg = () => ({ f: (parseInt(X.p.ev, 10) || 0) / 100, smart: String(X.p.ev).endsWith("s") });
  const hasPV = (h) => rkPV[h] < Math.round(NH * +X.p.pen / 100);
  const hasEV = (h) => rkEV[h] < Math.round(NH * evCfg().f);
  function profiles() {
    const key = X.p.season; if (key === profKey && prof) return prof;
    const r = rng(7100 + (key === "win" ? 13 : 0)), re = rng(555);
    prof = { ld: Array.from({ length: NH }, () => hhDay(r, key)), pv: pvDay(rng(77), key, 0.12), evU: [], evS: [] };
    for (let h = 0; h < NH; h++) { const s = (re() * 1e9) | 0; prof.evU.push(evDay(rng(s), false)); prof.evS.push(evDay(rng(s), true)); }
    profKey = key; return prof;
  }
  // нэг агшны ачааллын урсгал (инвертерийн удирдлагыг давталтаар, сааруулалт 0.5)
  function solve(ld, pva, pk, extra, U0, ctl) {
    const S = Array.from({ length: net.n }, () => [0, 0]), Pi = pva.slice(), Qi = new Array(NH).fill(0);
    let u = new Array(net.n).fill(U0 / 400), r = null;
    const iters = ctl === "none" || ctl === "pf" ? 1 : 16;
    for (let it = 0; it < iters; it++) {
      for (const s of S) { s[0] = 0; s[1] = 0; }
      for (let h = 0; h < NH; h++) {
        const nd = 2 + Math.floor(h / HPN); let P = pva[h], Q = 0;
        if (pk[h] > 0 && pva[h] > 1e-3) { const [p, q] = invPQ(u[nd], pva[h], pk[h], ctl); P = it ? lerp(Pi[h], p, 0.5) : p; Q = it ? lerp(Qi[h], q, 0.5) : q; }
        Pi[h] = P; Qi[h] = Q;
        S[nd][0] += (ld[h] + extra[h] - P) * 1000; S[nd][1] += (ld[h] * 0.33 - Q) * 1000;
      }
      r = bfsweep(net, S, U0, { Un: 400 }); u = r.u;
    }
    let curt = 0, pvT = 0, qT = 0; for (let h = 0; h < NH; h++) { curt += pva[h] - Pi[h]; pvT += Pi[h]; qT += Qi[h]; }
    return { r, Pi, Qi, curt, pvT, qT };
  }
  function day() {
    const key = JSON.stringify([X.p.pen, X.p.kwp, X.p.ctl, X.p.ev, X.p.bat, X.p.oltc, X.p.season]); if (key === dKey && D) return D;
    const pr = profiles(), ev = evCfg(), bat = !!X.p.bat, ctl = X.p.ctl, kwp = +X.p.kwp, BC = 5, BP = 2.5;
    const pk = Array.from({ length: NH }, (_, h) => (hasPV(h) ? kwp : 0)), soc = new Float64Array(NH).fill(1);
    let tap = 0; const st = [];
    const K = { imp: 0, exp: 0, curt: 0, ov: 0, uv: 0, maxL: 0, rev: 0, loss: 0, maxI: 0, taps: 0, pv: 0, vmax: 0, vmin: 9 };
    for (let k = 0; k < NST; k++) {
      const h24 = k / 4, ld = pr.ld.map((a) => a[k]), pva = pk.map((p) => p * pr.pv[k]), extra = new Array(NH).fill(0), evk = new Array(NH).fill(0);
      for (let h = 0; h < NH; h++) {
        if (hasEV(h)) { evk[h] = (ev.smart ? pr.evS : pr.evU)[h][k]; extra[h] += evk[h]; }
        if (bat && pk[h] > 0) {
          const ch = Math.min(BP, Math.max(0, pva[h] - ld[h] - 0.4 * pk[h]), (BC - soc[h]) / 0.25 / 0.95);
          const dis = h24 >= 17 && h24 < 23.5 ? Math.min(BP, ld[h] + evk[h], soc[h] * 0.95 / 0.25) : 0;
          soc[h] += (ch * 0.95 - dis / 0.95) * 0.25; extra[h] += ch - dis;
        }
      }
      let s = solve(ld, pva, pk, extra, 410 * (1 + TAPS * tap), ctl);
      if (X.p.oltc) for (let g = 0; g < 2; g++) {
        const mx = Math.max(...s.r.u.slice(1)), mn = Math.min(...s.r.u.slice(1));
        if (mx > 1.07 && mn > 0.92 && tap > -4) tap--; else if (mn < 0.93 && mx < 1.08 && tap < 4) tap++; else break;
        K.taps++; s = solve(ld, pva, pk, extra, 410 * (1 + TAPS * tap), ctl);
      }
      const r = s.r, u = Float32Array.from(r.u), vmx = Math.max(...r.u.slice(1)), vmn = Math.min(...r.u.slice(1)), Str = Math.hypot(r.P0, r.Q0) / Sn;
      const nodePV = new Float32Array(N), nodeEV = new Float32Array(N), nodeLd = new Float32Array(N);
      for (let h = 0; h < NH; h++) { const i = Math.floor(h / HPN); nodePV[i] += pk[h] > 0 ? s.Pi[h] / (pk[h] * 0.8) / HPN : 0; nodeEV[i] += evk[h]; nodeLd[i] += ld[h]; }
      st.push({ u, P0: r.P0 / 1000, Q0: r.Q0 / 1000, loss: r.loss / 1000, I: r.I[2], Str, vmx, vmn, tap, pv: s.pvT, q: s.qT, curt: s.curt, ev: evk.reduce((a, b) => a + b, 0), ld: ld.reduce((a, b) => a + b, 0), nodePV, nodeEV, nodeLd, soc: bat ? soc.reduce((a, b) => a + b, 0) / Math.max(1, pk.filter((p) => p > 0).length) / BC : 0 });
      K.imp += Math.max(0, r.P0) / 4000; K.exp += Math.max(0, -r.P0) / 4000; K.curt += s.curt / 4; K.pv += s.pvT / 4; K.loss += r.loss / 4000;
      if (vmx > 1.1) K.ov += 15; if (vmn < 0.9) K.uv += 15; if (r.P0 < 0) K.rev += 0.25;
      K.maxL = Math.max(K.maxL, Str); K.maxI = Math.max(K.maxI, r.I[2] / net.Iz); K.vmax = Math.max(K.vmax, vmx); K.vmin = Math.min(K.vmin, vmn);
    }
    K.inst = pk.reduce((a, b) => a + b, 0);
    D = { st, K }; dKey = key; return D;
  }
  // hosting capacity — хамгийн муу агшин: 13:00, цэлмэг, хамгийн бага ачаалал (0.35 кВт/өрх), батерей дүүрэн
  function hcSweep() {
    const ctl = X.p.ctl, pts = [], ld = new Array(NH).fill(0.35), ex = new Array(NH).fill(0); let hc = { v: null, v3: null, tr: null, cb: null };
    let prev = null;
    for (let tot = 0; tot <= 600; tot += 20) {
      const pk = new Array(NH).fill(tot / NH), pva = pk.map((p) => p * 0.8);
      let tap = 0, s = solve(ld, pva, pk, ex, 410, ctl);
      if (X.p.oltc) while (tap > -4 && Math.max(...s.r.u.slice(1)) > 1.07) { tap--; s = solve(ld, pva, pk, ex, 410 * (1 + TAPS * tap), ctl); }
      const p = { tot, v: Math.max(...s.r.u.slice(1)), dv: Math.max(...s.r.u.slice(2)) - s.r.u[1], tr: Math.hypot(s.r.P0, s.r.Q0) / Sn, cb: s.r.I[2] / net.Iz, tap };
      if (prev) { const cross = (k, lim, nm) => { if (hc[nm] == null && p[k] > lim && prev[k] <= lim) hc[nm] = prev.tot + (lim - prev[k]) / (p[k] - prev[k]) * 20; };
        cross("v", 1.1, "v"); cross("dv", 0.03, "v3"); cross("tr", 1, "tr"); cross("cb", 1, "cb"); }
      pts.push(p); prev = p;
    }
    const lim = [hc.v, hc.tr, hc.cb].filter((v) => v != null); hc.min = lim.length ? Math.min(...lim) : null;
    hc.by = hc.min == null ? "—" : hc.min === hc.v ? "хүчдэл > 1.10 pu" : hc.min === hc.tr ? "трансформаторын урвуу ачаалал" : "кабелийн гүйдэл";
    HC = { pts, hc, ctl, oltc: !!X.p.oltc }; return HC;
  }

  /* ---------------- 3D: хороолол ---------------- */
  const ground = X.box(16, 0.05, 7, "#a3b18a", { r: 0.95 }); X.add(ground, 0, -0.045, 0);
  const road = X.box(14.4, 0.012, 0.7, "#6b7280", { r: 0.9 }); X.add(road, 0.6, 0.004, 0.0);
  const H = hood(X, { n: N, x0: -5.4, x1: 7.2, z: 0, ev: true, kTag: "КТП 10/0.4 кВ, 160 кВА, u_k = 4 %, OLTC ±4×1.5 %" }); X.g.add(H.g);
  H.nodes.forEach((nd, i) => { X.tag(nd.h.g.children[0], `Зангилаа ${i + 1} (${HPN} өрх) — ${nd.h.pv ? "дээврийн PV, " : ""}ухаалаг тоолуур`); nd.ringM = nd.h.ring.material; });
  const oltcG = new T.Group(); X.add(oltcG, -6.8, 1.12, -0.2);
  const oltcD = X.cyl(0.13, 0.13, 0.05, "#111827", { seg: 20 }); oltcD.rotation.x = Math.PI / 2; oltcG.add(oltcD);
  const oltcN = X.box(0.025, 0.12, 0.02, "#facc15"); oltcN.position.set(0, 0, 0.04); oltcG.add(oltcN); X.tag(oltcD, "OLTC — ачаалалтай үед салаа сэлгэгч (±4 × 1.5 %)");
  const fl = flow(X, 26, 0.055, "#fde047").path(H.path(-1, N - 1)); X.g.add(fl.mesh);
  const B = board(X, 7.4, 2.3, { px: 1100, y: 1.75 }); X.add(B.g, 0.4, 0, -2.75);
  const lblK = X.label("", [-6.8, 1.75, -0.2]), lblE = X.label("", [7.2, 1.95, 0]), lblT = X.label("", [0.4, 4.4, -2.75]);

  function drawBoard() {
    const d = day(), k = clamp(Math.floor(t * 4), 0, NST - 1), s = d.st[k];
    B.scr.set((c, W, Hh) => {
      c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, Hh);
      const xs = net.dist.slice(1).map((m, i) => [m, s.u[i + 1]]);
      const env = (f) => net.dist.slice(1).map((m, i) => [m, f(i + 1)]);
      const mx = env((i) => Math.max(...d.st.map((q) => q.u[i]))), mn = env((i) => Math.min(...d.st.map((q) => q.u[i])));
      gplot(c, 8, 34, W * 0.47, Hh - 40, [{ pts: mx, c: "#fca5a5", w: 2, dash: [6, 5] }, { pts: mn, c: "#93c5fd", w: 2, dash: [6, 5] }, { pts: xs, c: "#0f172a", w: 4, dots: 5 }],
        { xr: [0, 420], yr: [0.86, 1.14], fs: 20, xl: "Трансформатороос зай, м", yl: "U, pu (230 В)", lines: [{ y: 1.1, n: "+10 % EN 50160", c: "#dc2626" }, { y: 0.9, n: "−10 %", c: "#7c3aed" }] });
      txt(c, `U(x) — ${fmtT(t)}; тасархай: max/min`, 16, 18, { f: F(22, 800) });
      const P = d.st.map((q, i) => [i / 4, q.P0 / (Sn / 1000)]), V1 = d.st.map((q, i) => [i / 4, q.vmx]), V2 = d.st.map((q, i) => [i / 4, q.vmn]);
      gplot(c, W * 0.5, 34, W * 0.5 - 8, Hh - 40, [{ pts: P, c: "#f59e0b", w: 3 }, { pts: V1, c: "#dc2626", w: 3 }, { pts: V2, c: "#2563eb", w: 3 }],
        { xr: [0, 24], yr: [-1.2, 1.3], xt: [0, 4, 8, 12, 16, 20, 24], fs: 20, xl: "Цаг", yl: "pu", lines: [{ x: t, c: "#0f172a" }, { y: 1.1, c: "#dc2626" }, { y: 0, c: "#94a3b8" }] });
      txt(c, "24 ц: U_max, U_min, P_тр/S_н (шар)", W * 0.5 + 10, 18, { f: F(22, 800) });
    });
  }
  function setChart() {
    const d = day(), gv = X.p.gv, k = clamp(Math.floor(t * 4), 0, NST - 1);
    if (gv === "prof") { X.chartCfg({ x: "Зай, м", y: "U, pu", type: "line", series: [{ n: `U (${fmtT(t)})`, c: "#0f172a" }, { n: "Хоногийн max", c: "#dc2626" }, { n: "Хоногийн min", c: "#2563eb" }], xr: [0, 420], yr: [0.86, 1.14], lines: [{ y: 1.1, n: "+10 %", c: "#dc2626" }, { y: 0.9, n: "−10 %", c: "#7c3aed" }] });
      X.plotSet(0, net.dist.slice(1).map((m, i) => [m, d.st[k].u[i + 1]])); X.plotSet(1, net.dist.slice(1).map((m, i) => [m, Math.max(...d.st.map((q) => q.u[i + 1]))])); X.plotSet(2, net.dist.slice(1).map((m, i) => [m, Math.min(...d.st.map((q) => q.u[i + 1]))])); }
    else if (gv === "day") { X.chartCfg({ x: "Цаг", y: "кВт", type: "line", series: [{ n: "P_тр (импорт +)", c: "#f59e0b" }, { n: "PV (гаралт)", c: "#16a34a" }, { n: "Айлын ачаалал", c: "#64748b" }, { n: "EV", c: "#7c3aed" }, { n: "Хязгаарласан PV", c: "#dc2626" }], xr: [0, 24], yr: null, lines: [{ y: Sn / 1000, n: "S_н", c: "#dc2626" }, { y: -Sn / 1000, c: "#dc2626" }, { x: t, c: "#0f172a" }] });
      ["P0", "pv", "ld", "ev", "curt"].forEach((f, i) => X.plotSet(i, d.st.map((q, j) => [j / 4, q[f]]))); }
    else { const hc = HC || hcSweep(); X.chartCfg({ x: "Суурилуулсан PV, кВтп (36 өрх)", y: "pu / харьцаа", type: "line", series: [{ n: "U_max, pu", c: "#dc2626" }, { n: "S_тр / S_н", c: "#f59e0b" }, { n: "I_кабель / I_зөвш", c: "#2563eb" }], xr: [0, 600], yr: [0, 2], lines: [{ y: 1.1, n: "1.10", c: "#dc2626" }, { y: 1, c: "#64748b" }].concat(hc.hc.min != null ? [{ x: hc.hc.min, n: `HC ≈ ${nf(hc.hc.min, 0)} кВтп`, c: "#16a34a" }] : []) });
      X.plotSet(0, hc.pts.map((p) => [p.tot, p.v])); X.plotSet(1, hc.pts.map((p) => [p.tot, p.tr])); X.plotSet(2, hc.pts.map((p) => [p.tot, p.cb])); }
  }
  function meas(tag) {
    const d = day(), k = clamp(Math.floor(t * 4), 0, NST - 1), s = d.st[k];
    X.row([fmtT(t), nf(d.K.inst, 0), CTL[X.p.ctl].split(" (")[0] + (X.p.oltc ? " + OLTC" : "") + (X.p.bat ? " + батерей" : ""), nf(s.vmx, 3), nf(s.vmn, 3), nf(s.P0, 1), nf(s.Str * 100, 0), nf(s.I / net.Iz * 100, 0),
      tag || (s.vmx > 1.1 ? "Хэт хүчдэл!" : s.vmn < 0.9 ? "Дутуу хүчдэл!" : s.Str > 1 ? "Тр. хэт ачаалал!" : s.P0 < 0 ? "Урвуу урсгал" : "Хэвийн")]); recs++;
  }
  const I = {
    title: "Тархмал эх үүсвэр (DER): 0.4 кВ-ын фидер дээрх дээврийн PV, хүчдэлийн өсөлт, hosting capacity, Volt–VAR / Volt–Watt, OLTC, EV",
    goal: "10/0.4 кВ-ын КТП-ээс тэжээгдэх <b>12 зангилаатай (36 өрх) агаарын шугам</b> дээр дээврийн PV-ийн нэвтрэлтийг нэмэгдүүлж <b>backward–forward sweep</b> ачааллын урсгалаар хүчдэлийн өсөлт, урвуу урсгал, кабель ба трансформаторын ачааллыг 24 цагаар симуляцлах; EN 50160-ийн +10 % хязгаар хүртэлх <b>hosting capacity</b>-г тодорхойлж инвертерийн <b>Volt–VAR, Volt–Watt</b>, <b>OLTC</b>, батерей, ухаалаг EV цэнэглэлт түүнийг хэрхэн өөрчлөхийг харьцуулах.",
    kit: ["КТП 10/0.4 кВ, 160 кВА (u_k 4 %, P_k 2.35 кВт), OLTC ±4 × 1.5 %", "0.4 кВ-ын шугам 4×95 Al (0.38 + j0.075 Ом/км), 12 × 35 м, I_зөвш 215 А", "36 өрхийн ухаалаг тоолуур (15 мин), дээврийн PV инвертер (EN 50549-1, IEEE 1547 функц)", "Гэрийн батерей 5 кВт·ц / 2.5 кВт, EV цэнэглэгч 7.4 кВт (32 А)", "Хүчдэлийн чанарын бүртгэгч (EN 50160)"],
    theory: "<p><b>Backward–forward sweep:</b> буцах алхамд зангилааны гүйдэл I<sub>i</sub> = (S<sub>i</sub>/V<sub>i</sub>)* ба салбарын гүйдэл J<sub>i</sub> = I<sub>i</sub> + ΣJ<sub>хүүхэд</sub>; урагшлах алхамд V<sub>i</sub> = V<sub>эцэг</sub> − Z<sub>i</sub>·J<sub>i</sub> — нийлэх хүртэл давтана.</p>" +
      "<p><b>Хүчдэлийн өсөлт:</b> ΔU ≈ (P·R + Q·X)/U — PV урвуу P өгөхөд U өснө; 0.4 кВ-ын кабелийн R/X ≈ 5 тул реактив чадлын нөлөө сул, харин идэвхтэй чадлыг хязгаарлах (Volt–Watt) илүү үр дүнтэй. <b>EN 50160:</b> U<sub>n</sub> ± 10 % (10 минутын дундаж, долоо хоногийн 95 %); олон оронд PV-ийн нэмэлт өсөлтийг ≤ 3 % (VDE-AR-N 4105) гэж хязгаарлана.</p>" +
      "<p><b>Hosting capacity</b> — хүчдэл, дулааны (кабель, трансформатор), хамгаалалт, чанарын хязгаарыг зөрчихгүйгээр холбож болох DER-ийн хамгийн их хэмжээ; хамгийн муу агшин: өдрийн 13:00, цэлмэг, хамгийн бага ачаалал.</p>" +
      "<p><b>Инвертерийн функц (IEEE 1547-2018 / EN 50549-1):</b> Volt–VAR — U ≤ 0.92: +44 % Q; 0.98–1.02 — 0; ≥ 1.08: −44 % Q (S = 1.1·P<sub>к</sub>); Volt–Watt — 1.06 pu-аас 1.10 pu хүртэл P-г 100 → 20 % болгоно. <b>OLTC</b> — ухаалаг тоолуурын хэмжилтээр (U<sub>max</sub> > 1.07 → салаа доош, U<sub>min</sub> < 0.93 → дээш). <b>EV</b>: хяналтгүй цэнэглэлт 18–21 цагт айлын оргилтой давхцана; ухаалаг (23:00-оос 3.7 кВт) — оргилыг шөнө рүү шилжүүлнэ.</p>",
    safety: "PV-тэй шугамд ажиллахдаа «урвуу тэжээл»-ийн аюул: тасалсан шугам PV-ээс хүчдэлтэй байж болно (anti-islanding < 2 с — EN 50549, IEEE 1547) — хоёр талаас тасалж, газардуулж, хүчдэлгүйг шалгана. Тоолуурын хайрцагт ажиллахдаа гүйдлийн хэлхээг таслахгүй.",
    steps: ["PV-гүй (0 %) үед 24 цагийн симуляцийг ажиллуулж хүчдэлийн профайл, оргил ачааллыг бүртгэнэ", "PV-ийн нэвтрэлтийг 25 → 100 % хүртэл нэмж 13:00 цагийн U_max, урвуу урсгалыг хэмжинэ", "Hosting capacity-г (кВтп) тодорхойлж аль хязгаар түрүүлж зөрчигдсөнийг тогтооно", "Volt–VAR, Volt–Watt, тогтмол cos φ-г харьцуулж хязгаарласан энерги (кВт·ц)-ийг тооцоолно", "OLTC-г асааж hosting capacity-д үзүүлэх нөлөөг үнэлнэ", "EV-ийн хяналтгүй ба ухаалаг цэнэглэлтийн оройн оргил, дутуу хүчдэлийг харьцуулна", "Батерейг нэмж урвуу урсгал, оргилын бууралтыг үнэлж дүгнэлт гаргана"],
    params: [
      { k: "pen", n: "PV-тэй өрхийн хувь (нэвтрэлт)", u: "%", min: 0, max: 100, step: 5, v: 50 },
      { k: "kwp", n: "Нэг өрхийн PV", u: "кВтп", min: 2, max: 12, step: 0.5, v: 6 },
      { k: "ctl", n: "Инвертерийн удирдлага", opts: Object.entries(CTL), v: "none" },
      { k: "ev", n: "Цахилгаан машин (EV)", opts: EVO, v: "0" },
      { k: "bat", n: "Гэрийн батерей (PV-тэй өрхөд)", bool: true, v: false },
      { k: "oltc", n: "КТП-ийн OLTC (автомат)", bool: true, v: false },
      { k: "season", n: "Улирал", opts: [["sum", "Зун (6-р сар)"], ["win", "Өвөл (1-р сар, цахилгаан халаалт)"]], v: "sum" },
      { k: "gv", n: "График", opts: [["prof", "Хүчдэлийн профайл"], ["day", "24 цагийн чадал"], ["hc", "Hosting capacity"]], v: "prof" },
    ],
    actions: [{ k: "run", n: "24 цаг симуляц", icon: "play", pri: true }, { k: "noon", n: "13:00 (PV оргил)", icon: "timer" }, { k: "eve", n: "19:30 (оройн оргил)", icon: "timer" }, { k: "meas", n: "Бүртгэх", icon: "plus" }, { k: "hc", n: "Hosting capacity тооцох", icon: "search" }, { k: "check", n: "Хоногийн дүгнэлт", icon: "check" }],
    chart: { x: "Зай, м", y: "U, pu", type: "line", series: [{ n: "U" }] },
    cols: ["Цаг", "PV, кВтп", "Удирдлага", "U_max, pu", "U_min, pu", "P_тр, кВт", "S_тр, %", "I_каб, %", "Тайлбар"],
    view: { pos: [0.4, 6.0, 14.2], target: [0.4, 1.2, -0.6] },
    reset() { t = 13; run = false; HC = null; recs = 0; X.act("run", { on: false }); X.result(null); setChart(); dirty = true; },
    onParam(k) { HC = null; if (k === "pen" && +X.p.pen > 0) X.step(1); if (k === "ctl" && X.p.ctl !== "none") X.step(3); if (k === "oltc" && X.p.oltc) X.step(4); if (k === "ev" && X.p.ev !== "0") X.step(5); if (k === "bat" && X.p.bat) X.step(6); setChart(); dirty = true; },
    onAction(k) {
      if (k === "run") { run = !run; if (run && t >= 23.9) t = 0; X.act("run", { on: run }); if (run) X.step(0); }
      else if (k === "noon" || k === "eve") { run = false; X.act("run", { on: false }); t = k === "noon" ? 13 : 19.5; meas(); X.step(k === "noon" ? 1 : 5); }
      else if (k === "meas") meas();
      else if (k === "hc") { const h = hcSweep().hc; X.setParam("gv", "hc"); X.step(2);
        X.note(h.min == null ? "600 кВтп хүртэл ямар ч хязгаар зөрчигдсөнгүй." : `Hosting capacity ≈ ${nf(h.min, 0)} кВтп (${nf(h.min / (Sn / 1000) * 100, 0)} % S_н) — ${h.by}. U > 1.10: ${h.v != null ? nf(h.v, 0) : "—"}, тр.: ${h.tr != null ? nf(h.tr, 0) : "—"}, кабель: ${h.cb != null ? nf(h.cb, 0) : "—"} кВтп; ΔU ≤ 3 % (VDE): ${h.v3 != null ? nf(h.v3, 0) : "—"} кВтп.`);
        X.row(["13:00*", h.min != null ? nf(h.min, 0) : "> 600", CTL[X.p.ctl].split(" (")[0] + (X.p.oltc ? " + OLTC" : ""), "1.10", "—", "—", "—", "—", `HC — ${h.by}`]); }
      else if (k === "check") { const K = day().K;
        X.result(`<b>Хоногийн дүн (${X.p.season === "win" ? "өвөл" : "зун"}, PV ${nf(K.inst, 0)} кВтп, ${CTL[X.p.ctl]}${X.p.oltc ? ", OLTC" : ""}${X.p.bat ? ", батерей" : ""}):</b> U<sub>max</sub> = ${nf(K.vmax, 3)} pu, U<sub>min</sub> = ${nf(K.vmin, 3)} pu; +10 %-аас дээш ${K.ov} мин, −10 %-аас доош ${K.uv} мин (EN 50160: ${K.ov + K.uv > 0.05 * 1440 ? "<b>зөрчилтэй</b>" : "хангана"}). Трансформаторын max ачаалал ${nf(K.maxL * 100, 0)} %, кабель ${nf(K.maxI * 100, 0)} %; урвуу урсгал ${nf(K.rev, 2)} ц. Импорт ${nf(K.imp, 0)} / экспорт ${nf(K.exp, 0)} кВт·ц, алдагдал ${nf(K.loss, 1)} кВт·ц; PV ${nf(K.pv, 0)} кВт·ц, хязгаарласан ${nf(K.curt, 1)} кВт·ц (${nf(K.curt / Math.max(1e-6, K.pv + K.curt) * 100, 1)} %); OLTC шилжилт ${K.taps}.`);
        X.step(6); }
      setChart(); dirty = true;
    },
    tick(dt) {
      if (run) { t += dt * 0.6; if (t >= 24) { t = 24 - 1e-6; run = false; X.act("run", { on: false }); X.note("24 цагийн симуляц дууслаа — «Хоногийн дүгнэлт»-ийг харна уу."); } }
      const d = day(), k = clamp(Math.floor(t * 4), 0, NST - 1), s = d.st[k];
      fl.set(Math.abs(s.P0) > 0.5, 0.6 + Math.abs(s.P0) / 40, 26, s.P0 >= 0 ? 1 : -1); fl.tick(dt);
      if ((run && gB(dt)) || dirty) {
        fl.color(s.P0 >= 0 ? "#fde047" : "#4ade80");
        H.nodes.forEach((nd, i) => { const u = s.u[i + 2]; nd.ringM.color.copy(X.col(vcol(u))); nd.h.pv.visible = [0, 1, 2].some((j) => hasPV(i * HPN + j)); nd.h.pvM.emissiveIntensity = clamp(s.nodePV[i], 0, 1) * 1.4;
          nd.h.winM.emissiveIntensity = clamp(s.nodeLd[i] / 4, 0, 1) * (t < 7 || t > 19 ? 1.6 : 0.3); const hasE = [0, 1, 2].some((j) => hasEV(i * HPN + j)); if (nd.h.evc) { nd.h.evc.visible = hasE; nd.h.evc.lamp.set(s.nodeEV[i] > 0.1); } });
        oltcN.rotation.z = -s.tap * 0.3;
        setL(lblK, `КТП: ${s.P0 >= 0 ? "→" : "← урвуу"} ${nf(Math.abs(s.P0), 0)} кВт · ${nf(s.Str * 100, 0)} % · салаа ${s.tap > 0 ? "+" : ""}${s.tap}`);
        setL(lblE, `Төгсгөл: ${nf(s.u[net.n - 1] * 230, 0)} В (${nf(s.u[net.n - 1], 3)} pu)`);
        setL(lblT, `${fmtT(t)} · PV ${nf(s.pv, 0)} кВт · EV ${nf(s.ev, 0)} кВт${s.curt > 0.5 ? ` · хязгаарласан ${nf(s.curt, 0)} кВт` : ""}`);
        drawBoard(); if (run && X.p.gv !== "hc") setChart(); dirty = false;
      }
    },
    read() {
      const d = day(), k = clamp(Math.floor(t * 4), 0, NST - 1), s = d.st[k], K = d.K;
      return [["Цаг", fmtT(t)], ["U_max / U_min", `${nf(s.vmx, 3)} / ${nf(s.vmn, 3)}`, "pu"], ["Төгсгөлийн хүчдэл", nf(s.u[net.n - 1] * 230, 1), "В"], ["Трансформатор P / Q", `${nf(s.P0, 1)} кВт / ${nf(s.Q0, 1)} квар`], ["Трансформаторын ачаалал", nf(s.Str * 100, 0), "%"],
        ["Толгой кабелийн гүйдэл", `${nf(s.I, 0)} А (${nf(s.I / net.Iz * 100, 0)} %)`], ["OLTC салаа", `${s.tap > 0 ? "+" : ""}${s.tap} (${nf(410 * (1 + TAPS * s.tap), 0)} В)`], ["PV гаралт / хязгаарласан", `${nf(s.pv, 1)} / ${nf(s.curt, 1)} кВт`], ["Инвертерийн Q", nf(s.q, 1), "квар"],
        ["EV цэнэглэлт", nf(s.ev, 1), "кВт"], ["Алдагдал", nf(s.loss, 2), "кВт"], ["Суурилуулсан PV", `${nf(K.inst, 0)} кВтп (${nf(K.inst / (Sn / 1000) * 100, 0)} % S_н)`], ["Хоногт: >1.10 pu / <0.90 pu", `${K.ov} / ${K.uv} мин`], ["Hosting capacity", HC && HC.hc.min != null ? nf(HC.hc.min, 0) + " кВтп" : "—"]];
    },
    busy: () => run,
    snap: () => ({ t, run }),
    load(s) { if (!s) return; t = clamp(+s.t || 0, 0, 24); run = !!s.run; X.act("run", { on: run }); HC = null; setChart(); dirty = true; },
  };
  shadow(H.g);
  return I;
};

/* ======================================================================
   flisr — 10 кВ-ын хоёр фидерийн цагираг: реклоузер, секционализатор, FLISR, SAIDI; VVO / CVR
   ====================================================================== */
// гинж: CB1 s1 R1 s2 SEC s3 NOP s4 SW2 s5 SW1 s6 CB2 (зүүнээс баруун)
const FL_SEC = [{ n: "s1", L: 2.4, P: 1.3, cu: 900 }, { n: "s2", L: 2.2, P: 1.0, cu: 700 }, { n: "s3", L: 2.0, P: 0.9, cu: 600 }, { n: "s4", L: 2.0, P: 0.8, cu: 500 }, { n: "s5", L: 2.2, P: 1.0, cu: 700 }, { n: "s6", L: 2.4, P: 1.2, cu: 800 }];
const FL_DEV = ["CB1", "R1", "SEC", "NOP", "SW2", "SW1", "CB2"];   // FL_DEV[i] нь s_i ба s_{i+1}-ийн хооронд (CB1 — s1-ийн өмнө, CB2 — s6-ийн дараа)
const FL_DN = { CB1: "CB1 — дэд станц А-ийн таслуур (50/51 + 79: 2 давталт)", R1: "R1 — реклоузер (2 түргэн + 2 удаан, 0.5/2/5 с)", SEC: "SEC — секционализатор (тоолж нээнэ)", NOP: "NOP — хэвийн нээлттэй цэг (алсын удирдлагатай)", SW2: "SW2 — алсын удирдлагатай ачааллын салгуур", SW1: "SW1 — алсын удирдлагатай ачааллын салгуур", CB2: "CB2 — дэд станц Б-ийн таслуур (1 давталт)" };
const ZIPS = { res: { n: "Орон сууц (Z 0.3, I 0.2, P 0.5)", p: [0.3, 0.2, 0.5] }, com: { n: "Үйлчилгээ (Z 0.2, I 0.2, P 0.6)", p: [0.2, 0.2, 0.6] }, ind: { n: "Үйлдвэр (Z 0.1, I 0.1, P 0.8)", p: [0.1, 0.1, 0.8] } };
ME.flisr = (X) => {
  const U0 = 10.5e3, Un = 10e3, Zs = [0.05, 0.44], zl = [0.31, 0.35], NT = 20000, LIM = 5.0;
  let dev, fault, q, simT, log, ops, fpi, flisrQ, stage, dirty = true, hist, saidi = null, vvo = null, lastCfg = "";
  const gB = gate(5);
  const secP = (i) => FL_SEC[i].P * (i >= 3 ? +X.p.f2 / 100 : 1);
  function init() { dev = { CB1: 1, R1: 1, SEC: 1, NOP: 0, SW2: 1, SW1: 1, CB2: 1 }; fault = null; q = []; simT = 0; log = []; ops = { CB1: 0, R1: 0, CB2: 0 }; fpi = {}; flisrQ = null; stage = "normal"; hist = []; saidi = null; secCnt = 0; }
  let secCnt = 0;
  // тэжээлийн тохиргоо: хэсэг бүр аль талаас (1 — S1, 2 — S2, 0 — тасархай)
  function feed() {
    const f = new Array(6).fill(0);
    if (dev.CB1) { f[0] = 1; for (let i = 1; i < 6; i++) { if (!dev[FL_DEV[i]]) break; f[i] = 1; } }
    if (dev.CB2) { f[5] = f[5] || 2; for (let i = 4; i >= 0; i--) { if (!dev[FL_DEV[i + 1]]) break; if (!f[i]) f[i] = 2; } }
    return f;
  }
  // радиаль 10 кВ-ын гинж (хэсэг бүрийг 4 зангилаанд хуваана) → BFS
  function chainNet(secs, zip) {
    const par = [0, 0], R = [0, Zs[0]], Xx = [0, Zs[1]], dist = [0, 0], S = [[0, 0], [0, 0]], tg = Math.tan(Math.acos(0.95));
    let n = 2, d = 0;
    for (const i of secs) for (let k = 0; k < 4; k++) { par.push(n - 1); const l = FL_SEC[i].L / 4; R.push(zl[0] * l); Xx.push(zl[1] * l); d += l; dist.push(d); const p = secP(i) * 1e6 / 4; S.push([p, p * tg]); n++; }
    const r = bfsweep({ n, par, R, X: Xx }, S, U0 * (1 - (+X.p.cvr || 0) / 100 * (zip ? 1 : 0)), { Un, zip });
    return { r, dist, n, P: r.P0 / 1e6, umin: Math.min(...r.u.slice(1)), loss: r.loss / 1e6, Imax: Math.max(...r.I) };
  }
  function cfgNets() {
    const f = feed(), a = [], b = []; for (let i = 0; i < 6; i++) if (f[i] === 1) a.push(i); for (let i = 5; i >= 0; i--) if (f[i] === 2) b.push(i);
    return { f, A: a.length ? chainNet(a) : null, B: b.length ? chainNet(b) : null, a, b };
  }
  const say = (s, bad) => { X.row([nf(simT, 1), stage === "flisr" ? "FLISR" : "Хамгаалалт", s, feed().map((v) => "·AB"[v]).join(""), "—", "—"]); log.push(`${nf(simT, 1)} с  ${s}`); if (log.length > 9) log.shift(); X.note(s, bad); dirty = true; };
  const at = (dt, fn) => q.push({ t: simT + dt, fn });
  // гэмтлийн гүйдэл (3ф): I = U/(√3·|Z_s + z·d|)
  function Ifault() { if (!fault) return 0; const f = feed(), side = f[fault.k]; if (!side) return 0; let d = 0;
    if (side === 1) { for (let i = 0; i < fault.k; i++) d += FL_SEC[i].L; } else { for (let i = 5; i > fault.k; i--) d += FL_SEC[i].L; } d += FL_SEC[fault.k].L / 2;
    return U0 / SQ3 / Math.hypot(Zs[0] + zl[0] * d, Zs[1] + zl[1] * d) / 1000; }
  // гэмтлийн гүйдэл дамжсан төхөөрөмжүүд
  function carriers() { const f = feed(); if (!fault || !f[fault.k]) return []; const k = fault.k, out = [];
    if (f[k] === 1) { for (let i = 0; i <= k; i++) out.push(FL_DEV[i]); } else { for (let i = 6; i > k; i--) out.push(FL_DEV[i]); } return out.filter((d) => dev[d]); }
  // хамгаалагч төхөөрөмж: гүйдэл дамжсан, давталттай, гэмтэлд хамгийн ойр
  function protector() { const c = carriers(); if (c.includes("R1")) return "R1"; if (c.includes("CB1")) return "CB1"; if (c.includes("CB2")) return "CB2"; return null; }
  const SEQ = { R1: { trip: [0.05, 0.05, 0.35, 0.35], dead: [0.5, 2, 5] }, CB1: { trip: [0.15, 0.6, 0.6], dead: [0.5, 5] }, CB2: { trip: [0.15, 0.6], dead: [1.0] } };
  function protect() {
    const p = protector(); if (!p) return; const Ik = Ifault(), sq = SEQ[p], n = ops[p], car = carriers();
    car.forEach((d) => (fpi[d] = 1)); hist.push([simT, Ik]);
    at(sq.trip[Math.min(n, sq.trip.length - 1)], () => {
      if (!fault || !dev[p]) return;
      dev[p] = 0; ops[p]++; hist.push([simT, Ik], [simT, 0]); say(`${p} нээгдэв (${ops[p]}-р удаа, ${n < 2 && p === "R1" ? "түргэн" : "удаан"} муруй), I_k = ${nf(Ik, 2)} кА`);
      if (fault && !fault.perm) { fault.on = false; say("Түр зуурын гэмтэл (нум) унтарлаа."); }
      if (p === "R1" && car.includes("SEC") && dev.SEC) { secCnt++; say(`SEC тоолуур: ${secCnt}/${X.p.cnt}`); if (secCnt >= +X.p.cnt) at(0.1, () => { dev.SEC = 0; say("SEC хүчдэлгүй завсарт нээгдэж гэмтэлтэй хэсгийг тусгаарлав."); }); }
      if (ops[p] >= sq.trip.length) { at(0.01, () => { stage = "lockout"; say(`${p} LOCKOUT — байнгын гэмтэл. ${X.p.auto ? "FLISR эхэлнэ." : "Засварын баг шугам эргүүлнэ (≈ 60–90 мин)."}`, true); if (X.p.auto) at(2, () => startFlisr(p)); }); return; }
      at(sq.dead[n] || 1, () => { dev[p] = 1; say(`${p} дахин залгав (${nf(sq.dead[n] || 1, 1)} с завсар)`); if (fault && fault.on && feed()[fault.k]) protect(); else { say(fault && fault.on ? "Гэмтэлтэй хэсэг тусгаарлагдсан — хангамж сэргэв." : "Амжилттай дахин залгалт — тасралт түр зуурын (MAIFI)."); stage = fault && fault.on ? "isolated" : "normal"; if (!fault || !fault.on) secCnt = 0; } });
    });
  }
  // FLISR: байршил → тусгаарлалт → дээд талыг сэргээх → NOP-оор доод талыг сэргээх (ачаалал, хүчдэл шалгана)
  function plan(lockDev) {
    const k = fault.k, left = k <= 2, upDev = left ? FL_DEV[k] : FL_DEV[k + 1], dnDev = left ? FL_DEV[k + 1] : FL_DEV[k], fp = FL_DEV.filter((d) => fpi[d]), steps = [];
    steps.push({ n: `Байршил: FPI (${fp.join(", ") || "—"}) → гэмтэл ${FL_SEC[k].n} хэсэгт (${upDev} … ${dnDev})`, fn: () => {} });
    if (dnDev !== "NOP") steps.push({ n: `Тусгаарлалт: ${dnDev}-г нээх`, fn: () => (dev[dnDev] = 0) });
    if (upDev !== lockDev) { steps.push({ n: `Тусгаарлалт: ${upDev}-г нээх`, fn: () => (dev[upDev] = 0) }); steps.push({ n: `Дээд тал: ${lockDev}-г хаах`, fn: () => (dev[lockDev] = 1) }); }
    steps.push({ n: "Доод тал: NOP хаах боломжийг шалгах", fn: () => tryNop(dnDev) });
    return steps;
  }
  function tryNop(dnDev) {
    if (dnDev === "NOP") { say("Гэмтэл NOP-той залгаа — доод талд сэргээх хэсэг алга."); return; }
    dev.NOP = 1; let c = cfgNets(), other = fault.k <= 2 ? c.B : c.A;
    const ok = (o) => o && o.P <= LIM && o.umin >= 0.95;
    if (ok(other)) { say(`NOP хаагдав: нөгөө фидер ${nf(other.P, 2)} МВт (≤ ${LIM}), U_min ${nf(other.umin, 3)} pu — сэргээлт бүрэн.`); return; }
    // хэсэгчилсэн: зөвхөн NOP-д ойр хэсгийг шилжүүлнэ
    const mid = fault.k <= 2 ? "SEC" : "SW2", farOK = fault.k <= 2 ? fault.k < 1 : fault.k > 4;
    if (farOK && dev[mid]) { dev[mid] = 0; c = cfgNets(); other = fault.k <= 2 ? c.B : c.A; if (ok(other)) { say(`Нөгөө фидер хүрэлцэхгүй тул ${mid}-г нээж зөвхөн ${fault.k <= 2 ? "s3" : "s4"}-г шилжүүлэв: ${nf(other.P, 2)} МВт, U_min ${nf(other.umin, 3)} pu.`, true); return; } }
    dev.NOP = 0; if (farOK) dev[mid] = 1; say(`NOP хаах боломжгүй: нөгөө фидер ${other ? nf(other.P, 2) : "—"} МВт / U_min ${other ? nf(other.umin, 3) : "—"} — хязгаар (${LIM} МВт, 0.95 pu) хэтэрнэ.`, true);
  }
  function startFlisr(lockDev) { if (!fault) return; flisrQ = plan(lockDev); stage = "flisr"; say(`FLISR (DMS): ${flisrQ.length} алхам`); if (X.p.auto) runStep(true); }
  function runStep(auto) {
    if (!flisrQ || !flisrQ.length) { if (stage === "flisr") { stage = "restored"; say("FLISR дууслаа. Гэмтэлтэй хэсэг засварт (≈ 3 ц)."); X.step(4); } return; }
    const s = flisrQ.shift(); s.fn(); say(`FLISR: ${s.n}`);
    if (auto) at(1.5, () => runStep(true));
  }
  function computeSaidi() {
    if (!fault) { X.note("Эхлээд гэмтэл оруулна уу.", true); return null; }
    const f = feed(), k = fault.k, Trep = 180, Tauto = 1.5, Tman = 75;
    let cmiA = 0, cmiM = 0, maifi = 0; const lockSide = k <= 2 ? 1 : 2;
    FL_SEC.forEach((s, i) => {
      const sameFeeder = (lockSide === 1 && i <= 2) || (lockSide === 2 && i >= 3);
      if (!sameFeeder) return;
      if (i === k) { cmiA += s.cu * Trep; cmiM += s.cu * Trep; return; }
      const upstream = lockSide === 1 ? i < k : i > k;
      if (upstream) { if (f[i]) maifi += s.cu; else { cmiA += s.cu * Trep; cmiM += s.cu * Trep; } return; }
      if (f[i]) { cmiA += s.cu * Tauto; cmiM += s.cu * Tman; } else { cmiA += s.cu * Trep; cmiM += s.cu * Trep; }
    });
    saidi = { cmiA, cmiM, dA: cmiA / NT, dM: cmiM / NT, maifi };
    X.row([nf(simT, 1), "SAIDI", `FLISR: ${nf(saidi.dA, 2)} мин/хэрэгл. · гар: ${nf(saidi.dM, 2)} мин/хэрэгл.`, feed().map((v) => "·AB"[v]).join(""), nf(cmiA, 0), nf(cmiM, 0)]);
    X.result(`<b>Найдвартай байдал (IEEE 1366):</b> нийт ${NT} хэрэглэгч. Гэмтэл ${FL_SEC[k].n}: FLISR-тэй CMI = ${nf(cmiA, 0)} хэрэгл.·мин → ΔSAIDI = <b>${nf(saidi.dA, 2)} мин</b>; гар ажиллагаатай (шугам эргүүлэх ≈ ${Tman} мин) CMI = ${nf(cmiM, 0)} → ΔSAIDI = <b>${nf(saidi.dM, 2)} мин</b> (${nf((1 - saidi.dA / Math.max(saidi.dM, 1e-9)) * 100, 0)} % бууралт). Түр тасралт (≤ 5 мин, MAIFI): ${maifi} хэрэглэгч. Засвар ${Trep} мин.`);
    X.step(5); return saidi;
  }
  function runVvo() {
    const zp = ZIPS[X.p.zip].p, pts = []; let best = null;
    const base = (() => { const sv = X.p.cvr; X.p.cvr = 0; const r = chainNet([0, 1, 2], zp); X.p.cvr = sv; return r; })();
    for (let d = 0; d <= 8; d += 0.5) { const sv = X.p.cvr; X.p.cvr = d; const r = chainNet([0, 1, 2], zp); X.p.cvr = sv; pts.push({ d, P: r.P, umin: r.umin, loss: r.loss }); if (r.umin >= 0.95) best = { d, P: r.P, umin: r.umin, loss: r.loss }; }
    const cvrf = best && best.d > 0 ? ((base.P - best.P) / base.P * 100) / best.d : 0;
    vvo = { pts, best, base, cvrf };
    X.row(["—", "VVO/CVR", `ΔU = −${best ? best.d : 0} % → P ${nf(base.P, 3)} → ${nf(best ? best.P : base.P, 3)} МВт`, ZIPS[X.p.zip].n.split(" (")[0], nf(cvrf, 2), best ? nf(best.umin, 3) : "—"]);
    X.result(`<b>VVO / CVR:</b> F1-ийн эхлэлийн хүчдэлийг U<sub>min</sub> ≥ 0.95 pu хязгаар хүртэл ${best ? best.d : 0} % бууруулахад P ${nf(base.P, 3)} → ${nf(best ? best.P : base.P, 3)} МВт (${nf(best ? (base.P - best.P) / base.P * 100 : 0, 2)} %), алдагдал ${nf(base.loss * 1000, 1)} → ${nf((best ? best.loss : base.loss) * 1000, 1)} кВт; CVR<sub>f</sub> = ΔP%/ΔU% = <b>${nf(cvrf, 2)}</b> (${ZIPS[X.p.zip].n}). Жилийн хэмнэлт ≈ ${nf((base.P - (best ? best.P : base.P)) * 8760 * 0.6, 0)} МВт·ц (ачааллын коэффициент 0.6).`);
    X.step(6);
  }

  /* ---------------- 3D ---------------- */
  const ground = X.box(16, 0.05, 7, "#a7b98d", { r: 0.95 }); X.add(ground, 0, -0.045, 0);
  const xs = [-6.4]; FL_SEC.forEach((s) => xs.push(xs[xs.length - 1] + s.L * 12.8 / 13.2)); // төхөөрөмжийн x
  const DX = {}; FL_DEV.forEach((d, i) => (DX[d] = xs[i]));
  const subst = (x, nm) => { const g = new T.Group(); X.add(g, x, 0, -1.9); g.add(X.box(1.6, 0.03, 1.4, "#cbd5e1")); const tr = X.rbox(0.7, 0.65, 0.5, 0.03, "#64748b", { r: 0.5, m: 0.3 }); tr.position.set(0, 0.03, -0.2); g.add(tr);
    [-0.2, 0, 0.2].forEach((dx) => { const b = bushing(X, 0.28, 0.025); b.position.set(dx, 0.68, -0.2); g.add(b); }); const k = kiosk(X, { label: nm, w: 0.8, h: 0.7, d: 0.5 }); k.position.set(0, 0, 0.4); g.add(k); X.tag(tr, `Дэд станц ${nm}: 110/10 кВ, S_k = 250 МВА`); return g; };
  subst(-7.3, "35/10 кВ А"); subst(7.3, "35/10 кВ Б");
  const PZ = -0.5, PH = 2.1; const poles = [];
  for (let i = 0; i <= 12; i++) { const x = lerp(-6.4, 6.4, i / 12), p = pole(X, PH, { n: 3, w: 0.6 }); p.g.position.set(x, 0, PZ); X.g.add(p.g); poles.push(x); }
  const wy = [-0.24, 0, 0.24], spans = [];
  for (let i = 0; i < 12; i++) { const a = lerp(-6.4, 6.4, i / 12), b = lerp(-6.4, 6.4, (i + 1) / 12), m = own(X, "#1f2937", { r: 0.5 }); wy.forEach((dz) => { const w = X.tube([[a, PH + 0.02, PZ + dz], [(a + b) / 2, PH - 0.1, PZ + dz], [b, PH + 0.02, PZ + dz]], 0.014, m, { seg: 10 }); X.g.add(w); }); spans.push({ a, b, m }); }
  [[-7.3, -6.4], [7.3, 6.4]].forEach(([s, p]) => wy.forEach((dz) => X.g.add(sagw(X, [s, 0.75, -1.9 + dz], [p, PH + 0.02, PZ + dz], "#1f2937", 0.2, 0.014))));
  const devG = {};
  FL_DEV.forEach((d) => { const g = new T.Group(); X.add(g, DX[d], 0, PZ);
    g.add(X.cyl(0.045, 0.06, PH, "#8b6b4a", { seg: 10 })); const big = d === "R1" || d.startsWith("CB"), body = X.box(big ? 0.34 : 0.26, big ? 0.42 : 0.3, 0.26, d === "NOP" ? "#facc15" : big ? "#475569" : "#64748b", { m: 0.3 }); body.position.set(0, PH - 0.95, 0.2); g.add(body);
    const L = lamp(X, "#22c55e", 0.05); L.g.position.set(0, PH - 0.95 + (big ? 0.24 : 0.18), 0.34); g.add(L.g);
    const F = lamp(X, "#ef4444", 0.035); F.g.position.set(0.12, PH - 0.95 + 0.05, 0.34); g.add(F.g);
    const blade = X.box(0.04, 0.42, 0.04, "#e5e7eb", { m: 0.7 }); blade.position.set(0, PH + 0.04, 0); g.add(blade);
    const t = X.text(d, { w: 0.42, size: 46, color: "#fff", bg: d === "NOP" ? "#a16207" : "#1e293b" }); t.position.set(0, PH - 1.32, 0.34); g.add(t); X.tag(body, FL_DN[d]); devG[d] = { g, L, F, blade }; });
  // хэсэг бүрийн хэрэглэгчид (байшин)
  const secG = FL_SEC.map((s, i) => { const xm = (xs[i] + xs[i + 1]) / 2, wM = own(X, "#1e293b", { e: "#fde68a", ei: 1.2 }), g = new T.Group(); X.add(g, xm, 0, 1.6);
    [-0.55, 0.55].forEach((dx, k) => { const h = X.box(0.8, 0.55 + k * 0.25, 0.6, ["#f1e7d8", "#e0ecf5"][k]); h.position.x = dx; g.add(h); [-0.2, 0.2].forEach((wx) => { const w = new T.Mesh(new T.PlaneGeometry(0.16, 0.14), wM); w.position.set(dx + wx, 0.32 + k * 0.1, 0.305); g.add(w); }); });
    const tg = X.text(`${s.n}: ${nf(s.P, 1)} МВт · ${s.cu} хэрэгл.`, { w: 1.6, size: 40, color: "#0f172a", bg: "#ffffffcc" }); tg.rotation.x = -Math.PI / 2; tg.position.set(0, 0.02, 0.75); g.add(tg); X.tag(g.children[0], `Хэсэг ${s.n}: ${s.L} км, ${s.P} МВт, ${s.cu} хэрэглэгч`);
    g.add(sagw(X, [0, PH - 0.1, PZ - 1.6], [0, 0.5, -0.3], "#111827", 0.2, 0.01)); return { g, wM, xm }; });
  const spark = X.sphere(0.2, basic(X, { c: "#fde047", op: 0.9, add: true }), { seg: 12 }); spark.visible = false; X.g.add(spark);
  const B = board(X, 7.2, 2.2, { px: 1200, y: 2.35, legs: false, bg: "#0b1220" }); X.add(B.g, 0, 0, -3.1);
  [-1, 1].forEach((sx) => { const lg = X.cyl(0.05, 0.05, 2.4, "#64748b", { seg: 10 }); lg.position.set(sx * 3.3, 0, -3.15); X.g.add(lg); });
  const lblS = X.label("", [0, 4.9, -3.1]);
  function drawDMS() {
    const f = feed();
    B.scr.set((c, W, H) => {
      panel(c, 6, 6, W - 12, H - 12, "DMS — нэг шугамын схем (A: дэд станц А, B: дэд станц Б)");
      const y = 120, x0 = 70, x1 = W - 70, sx = (x) => lerp(x0, x1, (x + 6.4) / 12.8);
      FL_SEC.forEach((s, i) => { const a = sx(xs[i]), b = sx(xs[i + 1]); c.strokeStyle = fault && fault.k === i && fault.on ? "#ef4444" : f[i] === 1 ? "#22c55e" : f[i] === 2 ? "#38bdf8" : "#475569"; c.lineWidth = 10; c.beginPath(); c.moveTo(a, y); c.lineTo(b, y); c.stroke();
        txt(c, s.n, (a + b) / 2, y + 34, { f: F(22, 800), c: "#cbd5e1", a: "center" }); });
      FL_DEV.forEach((d) => { const x = sx(DX[d]); c.fillStyle = dev[d] ? "#e2e8f0" : "#0b1220"; c.strokeStyle = d === "NOP" ? "#facc15" : "#e2e8f0"; c.lineWidth = 3; c.fillRect(x - 13, y - 13, 26, 26); c.strokeRect(x - 13, y - 13, 26, 26);
        txt(c, d, x, y - 32, { f: F(19, 800), c: fpi[d] ? "#f87171" : "#94a3b8", a: "center" }); });
      chip(c, "A", 14, y, "#16a34a", "#fff", 22); chip(c, "B", W - 46, y, "#0284c7", "#fff", 22);
      log.slice(-6).forEach((s, i) => txt(c, s, 20, 196 + i * 30, { f: F(20, 600), c: i === Math.min(5, log.length - 1) ? "#fde68a" : "#94a3b8" }));
      const nets = cfgNets(); txt(c, `F-A: ${nets.A ? nf(nets.A.P, 2) + " МВт, U_min " + nf(nets.A.umin, 3) : "—"}   F-B: ${nets.B ? nf(nets.B.P, 2) + " МВт, U_min " + nf(nets.B.umin, 3) : "—"}   (хязгаар ${LIM} МВт, 0.95 pu)`, W - 20, H - 22, { f: F(19, 700), c: "#7dd3fc", a: "right" });
    });
  }
  function setChart() {
    const gv = X.p.gv;
    if (gv === "vp") { const c = cfgNets(); X.chartCfg({ x: "Дэд станц А-аас зай, км", y: "U, pu", type: "line", series: [{ n: "Фидер A", c: "#16a34a" }, { n: "Фидер B", c: "#0284c7" }], xr: [0, 13.2], yr: [0.88, 1.08], lines: [{ y: 0.95, n: "0.95 pu", c: "#dc2626" }] });
      X.plotSet(0, c.A ? c.A.dist.slice(1).map((d, j) => [d, c.A.r.u[j + 1]]) : []);
      X.plotSet(1, c.B ? c.B.dist.slice(1).map((d, j) => [13.2 - d, c.B.r.u[j + 1]]) : []); }
    else if (gv === "seq") { X.chartCfg({ x: "t, с", y: "Гэмтлийн гүйдэл, кА", type: "line", series: [{ n: "I_k (хамгаалагч төхөөрөмж)", c: "#dc2626" }], xr: null, yr: null, lines: [] }); X.plotSet(0, hist.length ? hist.concat([[simT, hist[hist.length - 1][1]]]) : []); }
    else if (gv === "saidi") { X.chartCfg({ x: "", y: "ΔSAIDI, мин/хэрэглэгч", type: "bar", series: [], lines: [] }); if (saidi) X.bars([["FLISR (автомат)", +saidi.dA.toFixed(3), "#16a34a"], ["Гар ажиллагаа", +saidi.dM.toFixed(3), "#dc2626"]]); else X.bars([]); }
    else { X.chartCfg({ x: "Хүчдэлийн бууралт ΔU, %", y: "P, МВт / U_min", type: "line", series: [{ n: "P_фидер, МВт", c: "#2563eb" }, { n: "U_min, pu", c: "#dc2626" }], xr: [0, 8], yr: null, lines: [{ y: 0.95, n: "0.95", c: "#dc2626" }] });
      if (vvo) { X.plotSet(0, vvo.pts.map((p) => [p.d, p.P])); X.plotSet(1, vvo.pts.map((p) => [p.d, p.umin])); } }
  }
  const I = {
    title: "Ухаалаг сүлжээний автомат удирдлага: FLISR, реклоузер ба секционализатор, SAIDI, хүчдэл ба реактив чадлын оновчлол (VVO / CVR)",
    goal: "Хэвийн нээлттэй цэгтэй (NOP) <b>10 кВ-ын хоёр фидерийн цагираг</b>-т түр зуурын ба байнгын гэмтэл оруулж <b>реклоузерын дахин залгах дараалал</b> (түргэн/удаан муруй), <b>секционализатор</b>-ын тоолж нээх ажиллагааг ажиглах; DMS-ийн <b>FLISR</b> алгоритмаар гэмтэлтэй хэсгийг олж тусгаарлан, NOP-оор хангамжийг сэргээхдээ нөгөө фидерийн ачаалал ба хүчдэлийн хязгаарыг (backward–forward sweep) шалгах; <b>SAIDI</b>-д үзүүлэх нөлөөг гар ажиллагаатай харьцуулах; ZIP ачаалалтай фидерт <b>CVR</b>-ийн хэмнэлтийг тооцоолох.",
    kit: ["Хоёр дэд станц (S_k 250 МВА), 10 кВ-ын агаарын шугам AC-95 (0.31 + j0.35 Ом/км), 13.2 км", "Реклоузер R1 (IEC 62271-111), секционализатор SEC, алсын удирдлагатай салгуур SW1, SW2, NOP", "Гэмтлийн гүйдлийн заагч (FPI), RTU, DMS/SCADA", "OLTC / шугамын хүчдэлийн тохируулагч, конденсаторын батерей (VVO)"],
    theory: "<p><b>Реклоузер:</b> гэмтлийн үед түргэн муруйгаар (≈ 50 мс) нээж, завсарын дараа (0.5 / 2 / 5 с) дахин залгана — агаарын шугамын гэмтлийн 70–80 % нь түр зуурын (нум, мөчир, шувуу). Байнгын гэмтэлд 2 түргэн + 2 удаан оролдлогын дараа LOCKOUT. <b>Секционализатор</b> тасалж чадахгүй — гэмтлийн гүйдэл дамжсан, дээд талын реклоузер тасалсан удаа бүрийг тоолж, N-д хүрмэгц хүчдэлгүй завсарт нээнэ.</p>" +
      "<p><b>FLISR:</b> (1) илрүүлэлт — LOCKOUT; (2) байршил — FPI гүйдэл харсан сүүлийн ба хараагүй эхний төхөөрөмжийн хооронд; (3) тусгаарлалт — хоёр талын салгуурыг нээнэ; (4) дээд талыг сэргээх; (5) доод талыг NOP-оор — нөгөө фидерийн P ≤ P<sub>зөвш</sub>, U<sub>min</sub> ≥ 0.95 pu нөхцлөөр, эс бөгөөс хэсэгчлэн. I<sub>k</sub> = U/(√3·|Z<sub>s</sub> + z·d|).</p>" +
      "<p><b>SAIDI</b> = Σ(N<sub>i</sub>·t<sub>i</sub>)/N<sub>T</sub> (IEEE 1366; ≤ 5 мин тасралт — MAIFI). <b>CVR:</b> ZIP ачаалал P = P<sub>0</sub>(Z·u² + I·u + P); CVR<sub>f</sub> = ΔP%/ΔU% ≈ 2Z + I (0.3–1.0); хүчдэлийг хамгийн бага зөвшөөрөгдөх хязгаар (0.95 pu) хүртэл бууруулж эрчим хүч хэмнэнэ — VVO нь OLTC, конденсатор, инвертерийн Q-г хамтад нь оновчилно.</p>",
    safety: "FLISR-ийн автомат сэлгэлт явагдах үед шугам дээр ажилтан байвал «hot line tag» тавьж дахин залгалтыг (79) хориглоно. NOP хаахаас өмнө хоёр фидерийн фазын дараалал, хүчдэлийн зөрүүг шалгана.",
    steps: ["Хэвийн горимд хоёр фидерийн хүчдэлийн профайлыг бүртгэнэ", "s3-т түр зуурын гэмтэл оруулж реклоузерын дахин залгалтыг ажиглана", "s3-т байнгын гэмтэл: секционализатор (N = 2) хэрхэн тусгаарлахыг шалгана", "s2-т байнгын гэмтэл: R1 LOCKOUT", "FLISR-ийн алхмуудыг (байршил → тусгаарлалт → сэргээлт) гүйцэтгэж ачааллын хязгаарыг шалгана", "SAIDI-г FLISR ба гар ажиллагаатай харьцуулна", "VVO/CVR-ийн хүчдэлийн бууралт ба хэмнэлтийг тооцоолно"],
    params: [
      { k: "loc", n: "Гэмтлийн байршил", opts: FL_SEC.map((s, i) => [String(i), `${s.n} (${i <= 2 ? "фидер A" : "фидер B"})`]), v: "2" },
      { k: "ftype", n: "Гэмтлийн төрөл", opts: [["temp", "Түр зуурын (нум)"], ["perm", "Байнгын"]], v: "perm" },
      { k: "auto", n: "FLISR автомат (DMS)", bool: true, v: true },
      { k: "cnt", n: "Секционализаторын тоо N", min: 1, max: 3, step: 1, v: 2 },
      { k: "f2", n: "Фидер B-ийн ачаалал", u: "%", min: 50, max: 160, step: 5, v: 100 },
      { k: "cvr", n: "CVR: хүчдэлийн бууралт", u: "%", min: 0, max: 8, step: 0.5, v: 0 },
      { k: "zip", n: "Ачааллын ZIP загвар", opts: Object.entries(ZIPS).map(([k, v]) => [k, v.n]), v: "res" },
      { k: "gv", n: "График", opts: [["vp", "Хүчдэлийн профайл"], ["seq", "Гэмтлийн гүйдэл (дараалал)"], ["saidi", "SAIDI"], ["cvr", "CVR муруй"]], v: "vp" },
    ],
    actions: [{ k: "fault", n: "Гэмтэл оруулах", icon: "bolt", pri: true }, { k: "step", n: "FLISR алхам (гараар)", icon: "play" }, { k: "saidi", n: "SAIDI тооцох", icon: "timer" }, { k: "repair", n: "Засвар → хэвийн", icon: "reset" }, { k: "vvo", n: "VVO / CVR оновчлол", icon: "zap" }],
    chart: { x: "Зай, км", y: "U, pu", type: "line", series: [{ n: "A" }, { n: "B" }] },
    cols: ["t, с", "Үйлдэл", "Тайлбар", "Тэжээл (s1…s6)", "CMI / CVR_f", "Гар / U_min"],
    view: { pos: [0, 6.6, 14.8], target: [0, 1.6, -0.6] },
    reset() { init(); X.result(null); setChart(); dirty = true; },
    onParam(k) { if (k === "cvr" && +X.p.cvr > 0) X.step(6); if (k !== "loc" && k !== "ftype") setChart(); dirty = true; },
    onAction(k) {
      if (k === "fault") { if (fault && fault.on) { X.note("Гэмтэл аль хэдийн байна — «Засвар → хэвийн».", true); return; }
        init(); const kk = +X.p.loc; fault = { k: kk, perm: X.p.ftype === "perm", on: true }; stage = "fault";
        say(`${X.p.ftype === "perm" ? "Байнгын" : "Түр зуурын"} 3ф гэмтэл ${FL_SEC[kk].n}: I_k = ${nf(Ifault(), 2)} кА`, true);
        protect(); X.setParam("gv", "seq"); X.step(fault.perm ? (kk === 2 ? 2 : 3) : 1); }
      else if (k === "step") { if (stage === "lockout" && !flisrQ) { const p = ["R1", "CB1", "CB2"].find((d) => !dev[d] && ops[d]); startFlisr(p || "CB1"); } if (flisrQ) runStep(false); else X.note("FLISR-ийн алхам алга (LOCKOUT болоогүй эсвэл дууссан)."); }
      else if (k === "saidi") { computeSaidi(); X.setParam("gv", "saidi"); }
      else if (k === "repair") { init(); say("Гэмтэл засварлагдаж хэвийн тохиргоонд (NOP нээлттэй) буцав."); X.setParam("gv", "vp"); X.step(0); }
      else if (k === "vvo") { runVvo(); X.setParam("gv", "cvr"); }
      setChart(); dirty = true;
    },
    tick(dt, t) {
      simT += dt; q.sort((a, b) => a.t - b.t); while (q.length && q[0].t <= simT) { const e = q.shift(); try { e.fn(); } catch (err) { console.error(err); } }
      const on = fault && fault.on && feed()[fault.k];
      spark.visible = !!(fault && fault.on) && Math.sin(t * 40) > -0.2; if (fault) { const xm = secG[fault.k].xm; spark.position.set(xm, PH - 0.05, PZ); spark.scale.setScalar(on ? 1 + 0.4 * Math.sin(t * 30) : 0.5); }
      FL_DEV.forEach((d) => { const g = devG[d]; g.blade.rotation.z = lerp(g.blade.rotation.z, dev[d] ? 0 : 1.2, 0.2); });
      if (gB(dt) || dirty) { const f = feed(), cfg = f.join("") + JSON.stringify(dev);
        FL_DEV.forEach((d) => { devG[d].L.set(true, dev[d] ? "#ef4444" : "#22c55e"); devG[d].F.set(!!fpi[d] && Math.sin(t * 8) > 0); });
        secG.forEach((s, i) => (s.wM.emissiveIntensity = f[i] && !(fault && fault.on && fault.k === i) ? 1.2 : 0));
        spans.forEach((sp, j) => { const xm = (sp.a + sp.b) / 2; let i = 0; while (i < 5 && xm > xs[i + 1]) i++; sp.m.color.copy(X.col(f[i] === 1 ? "#166534" : f[i] === 2 ? "#075985" : "#1f2937")); });
        setL(lblS, `${stage === "normal" ? "Хэвийн" : stage === "fault" ? "Гэмтэл — хамгаалалт ажиллаж байна" : stage === "lockout" ? "LOCKOUT" : stage === "flisr" ? "FLISR явагдаж байна" : stage === "isolated" ? "Тусгаарлагдсан" : "Сэргээгдсэн"} · тэжээгдэж буй хэрэглэгч ${FL_SEC.reduce((a, s, i) => a + (f[i] && !(fault && fault.on && fault.k === i) ? s.cu : 0), 0)}/${FL_SEC.reduce((a, s) => a + s.cu, 0)}`);
        drawDMS(); if (cfg !== lastCfg || X.p.gv === "seq") { lastCfg = cfg; setChart(); } dirty = false; }
    },
    read() {
      const f = feed(), c = cfgNets();
      return [["Төлөв", stage], ["Гэмтэл", fault ? `${FL_SEC[fault.k].n} (${fault.perm ? "байнгын" : "түр"}${fault.on ? "" : ", унтарсан"})` : "—"], ["Гэмтлийн гүйдэл", fault ? nf(Ifault(), 2) : "—", "кА"], ["Төхөөрөмж (1 = хаалттай)", FL_DEV.map((d) => `${d}:${dev[d]}`).join(" ")],
        ["R1 / CB1 / CB2 үйлдэл", `${ops.R1} / ${ops.CB1} / ${ops.CB2}`], ["SEC тоолуур", `${secCnt}/${X.p.cnt}`], ["FPI", FL_DEV.filter((d) => fpi[d]).join(", ") || "—"],
        ["Фидер A: P / U_min", c.A ? `${nf(c.A.P, 2)} МВт / ${nf(c.A.umin, 3)} pu` : "—"], ["Фидер B: P / U_min", c.B ? `${nf(c.B.P, 2)} МВт / ${nf(c.B.umin, 3)} pu` : "—"], ["Тэжээлгүй хэрэглэгч", FL_SEC.reduce((a, s, i) => a + (!f[i] || (fault && fault.on && fault.k === i) ? s.cu : 0), 0)],
        ["ΔSAIDI (FLISR / гар)", saidi ? `${nf(saidi.dA, 2)} / ${nf(saidi.dM, 2)} мин` : "—"], ["CVR_f", vvo ? nf(vvo.cvrf, 2) : "—"]];
    },
    busy: () => q.length > 0,
    snap: () => ({ dev, fault, stage, ops, fpi, secCnt, log }),
    load(s) { if (!s) return; init(); Object.assign(dev, s.dev || {}); fault = s.fault || null; stage = s.stage || "normal"; Object.assign(ops, s.ops || {}); fpi = s.fpi || {}; secCnt = +s.secCnt || 0; log = Array.isArray(s.log) ? s.log : []; setChart(); dirty = true; },
  };
  init();
  return I;
};

/* ======================================================================
   fcst — цагийн ачааллын таамаглал (Төвийн бүсийн эрчим хүчний системийн маягийн өгөгдөл): persistence, ижил өдөр,
          олон хувьсагчит регресс, жижиг нейрон сүлжээ (Adam), MAPE / RMSE, нөөц чадлын эдийн засаг
   ====================================================================== */
const FC_HOL = ["01-01", "03-08", "06-01", "07-11", "07-12", "07-13", "07-14", "07-15", "11-26", "12-29"], FC_TS = ["2024-02-10", "2024-02-11", "2024-02-12", "2025-03-01", "2025-03-02", "2025-03-03"];
const FC_MD = { persist: "Persistence (өмнөх утга)", simday: "Ижил өдрийн дундаж (сүүлийн 4)", mlr: "Олон хувьсагчит регресс (цаг, өдөр, T, HDD)", nn: "Нейрон сүлжээ (MLP, tanh, Adam)" };
const FC_ND = 731;
// 2024–2025 оны цаг тутмын өгөгдөл: T (°C), L (МВт), календарь; cold — тухайн долоо хоногт −12 °C хүйтний давалгаа
function fcData(coldDay) {
  const r = rng(2024), N = FC_ND * 24, L = new Float64Array(N), Tt = new Float64Array(N), H = new Uint8Array(N), DW = new Uint8Array(N), HO = new Uint8Array(N), DY = new Uint16Array(N);
  const t0 = Date.UTC(2024, 0, 1), ga = (h, c, w) => Math.exp(-0.5 * ((h - c) / w) ** 2); let an = 0, ar = 0;
  for (let d = 0; d < FC_ND; d++) {
    const dt = new Date(t0 + d * 864e5), dow = dt.getUTCDay(), iso = dt.toISOString().slice(0, 10), hol = FC_HOL.includes(iso.slice(5)) || FC_TS.includes(iso), doy = Math.floor((dt - Date.UTC(dt.getUTCFullYear(), 0, 1)) / 864e5);
    an = 0.8 * an + 2.4 * r.g(); const cold = coldDay != null && d >= coldDay && d < coldDay + 3 ? -12 * Math.sin(Math.PI * (d - coldDay + 0.5) / 3) : 0;
    const Td = -1 - 20.5 * Math.cos(TAU * (doy - 15) / 365) + an + cold, A = 6 + 1.5 * Math.cos(TAU * (doy - 15) / 365);
    const w = clamp((15 - Td) / 37, 0, 1), lvl = (950 + 12 * Math.max(0, 15 - Td) + 6 * Math.max(0, Td - 24)) * (1 + 0.04 * d / 365), we = dow === 0 || dow === 6, de = 1 + 0.012 * r.g();
    for (let h = 0; h < 24; h++) {
      const i = d * 24 + h, T = Td + A * Math.cos(TAU * (h - 15) / 24) + 0.4 * r.g();
      const s = 0.84 + 0.09 * ga(h, 9, 1.8) * (we ? 0.5 : 1) + 0.05 * ga(h, 13.5, 3) + (0.16 + 0.08 * w) * ga(h, 19.8 - 1.3 * w, 2.0) - 0.1 * ga(h, 4.5, 2.2);
      ar = 0.9 * ar + 0.006 * r.g();
      L[i] = lvl * s * (dow === 6 ? 0.95 : dow === 0 ? 0.92 : 1) * (hol ? (FC_TS.includes(iso) ? 0.85 : 0.9) : 1) * de * (1 + ar);
      Tt[i] = T; H[i] = h; DW[i] = dow; HO[i] = hol ? 1 : 0; DY[i] = doy;
    }
  }
  return { L, T: Tt, H, DW, HO, DY, N };
}
ME.fcst = (X) => {
  let D = null, dKey = "", P = {}, M = {}, nn = null, train = false, epT = [], curK = 0, play = false, cold = false, dirty = true, cmpDone = false, last = null;
  const gB = gate(4);
  const lagH = () => (X.p.hz === "ha" ? 1 : 24), split = () => Math.floor(D.N * +X.p.split / 100 / 24) * 24;
  const testDay0 = () => split() / 24, wkDay = () => Math.min(FC_ND - 7, testDay0() + (+X.p.wk - 1) * 7);
  function data() { const k = JSON.stringify([cold, cold ? X.p.wk : 0, X.p.split]); if (k === dKey && D) return D; D = null; D = fcData(cold ? (() => { const sd = Math.floor(FC_ND * +X.p.split / 100); return Math.min(FC_ND - 7, sd + (+X.p.wk - 1) * 7) + 2; })() : null); dKey = k; P = {}; M = {}; nn = null; epT = []; return D; }
  // туршилтын T (цаг агаарын таамаглалын алдаатай)
  function Tf() { const r = rng(77), e = +X.p.terr, a = new Float64Array(D.N); for (let i = 0; i < D.N; i++) a[i] = D.T[i] + (i >= split() ? e * r.g() : 0); return a; }
  const dtype = (i) => (D.HO[i] ? 3 : D.DW[i] === 0 ? 2 : D.DW[i] === 6 ? 1 : 0);
  function feat(i, T) { const f = [1]; for (let h = 1; h < 24; h++) f.push(D.H[i] === h ? 1 : 0); const t = dtype(i); f.push(t === 1 ? 1 : 0, t === 2 ? 1 : 0, t === 3 ? 1 : 0);
    const hd = Math.max(0, 15 - T[i]); f.push(T[i] / 20, hd / 20, (hd / 20) ** 2, Math.sin(TAU * D.DY[i] / 365), Math.cos(TAU * D.DY[i] / 365), D.L[i - lagH()] / 1500, hd / 20 * (D.H[i] >= 17 && D.H[i] <= 21 ? 1 : 0)); return f; }
  function nfeat(i, T) { const t = dtype(i), h = D.H[i]; return [Math.sin(TAU * h / 24), Math.cos(TAU * h / 24), Math.sin(TAU * D.DY[i] / 365), Math.cos(TAU * D.DY[i] / 365), t === 1 ? 1 : 0, t === 2 ? 1 : 0, t === 3 ? 1 : 0, T[i] / 20, Math.max(0, 15 - T[i]) / 20, D.L[i - lagH()] / 1500 - 0.8]; }
  function fit(md) {
    data(); const s = split(), i0 = 24 * 7 + 24, out = new Float64Array(D.N).fill(NaN), T = Tf(), lh = lagH();
    if (md === "persist") for (let i = s; i < D.N; i++) out[i] = D.L[i - lh];
    else if (md === "simday") for (let i = s; i < D.N; i++) { const t = dtype(i), base = i - (lh === 1 ? 0 : 0); let sum = 0, n = 0; for (let d = 1; d < 60 && n < 4; d++) { const j = base - d * 24; if (j < 0) break; if ((dtype(j) === 0) === (t === 0) && (t === 0 || dtype(j) === t || (t >= 2 && dtype(j) >= 2))) { sum += D.L[j]; n++; } } out[i] = n ? sum / n : D.L[i - 24]; if (lh === 1) out[i] = out[i] * 0.5 + 0.5 * D.L[i - 1] * (out[i] / Math.max(1, out[i - 1] || out[i])); }
    else if (md === "mlr") { const m = feat(i0, D.T).length, A = Array.from({ length: m }, () => new Array(m).fill(0)), b = new Array(m).fill(0);
      for (let i = i0; i < s; i++) { const f = feat(i, D.T), y = D.L[i]; for (let a = 0; a < m; a++) { b[a] += f[a] * y; const fa = f[a]; if (!fa) continue; for (let c = a; c < m; c++) A[a][c] += fa * f[c]; } }
      for (let a = 0; a < m; a++) { A[a][a] += 1e-3 * (s - i0) / 1000; for (let c = 0; c < a; c++) A[a][c] = A[c][a]; }
      const w = gsolve(A, b) || new Array(m).fill(0); M.mlrW = w; for (let i = s; i < D.N; i++) { const f = feat(i, T); let y = 0; for (let a = 0; a < m; a++) y += w[a] * f[a]; out[i] = y; } }
    else if (md === "nn") { if (!nn) return null; for (let i = s; i < D.N; i++) out[i] = nnPred(nfeat(i, T)) * 1500; }
    P[md] = out; M[md] = metrics(out); return M[md];
  }
  function metrics(out) { const s = split(); let ae = 0, se = 0, pe = 0, mx = 0, bias = 0, n = 0;
    for (let i = s; i < D.N; i++) { if (!Number.isFinite(out[i])) continue; const e = out[i] - D.L[i]; ae += Math.abs(e); se += e * e; pe += Math.abs(e) / D.L[i]; mx = Math.max(mx, Math.abs(e)); bias += e; n++; }
    const rmse = Math.sqrt(se / Math.max(1, n)), sd = Math.sqrt(Math.max(0, se / Math.max(1, n) - (bias / Math.max(1, n)) ** 2));
    return { mape: pe / Math.max(1, n) * 100, rmse, mae: ae / Math.max(1, n), max: mx, bias: bias / Math.max(1, n), sd, R: 2.33 * sd, n }; }
  /* ---------- MLP (10 → nh tanh → 1), Adam ---------- */
  function nnInit() { const nh = +X.p.nh, ni = 10, r = rng(99), np = nh * ni + nh + nh + 1, w = new Float64Array(np); for (let k = 0; k < np; k++) w[k] = r.g() * (k < nh * ni ? 1 / Math.sqrt(ni) : k < nh * ni + nh ? 0 : 1 / Math.sqrt(nh)) * (k === np - 1 ? 0 : 1);
    nn = { nh, ni, w, m: new Float64Array(np), v: new Float64Array(np), g: new Float64Array(np), t: 0, ep: 0, it: 0, r: rng(5), idx: null, val: null, h: new Float64Array(nh) }; data(); const s = split(), i0 = 24 * 8, ids = [];
    for (let i = i0; i < s; i++) ids.push(i); const nv = Math.floor(ids.length * 0.1); nn.val = ids.slice(-nv); nn.idx = ids.slice(0, ids.length - nv); nn.T = D.T; epT = []; }
  function nnPred(x) { const { nh, ni, w, h } = nn; let y = w[nh * ni + nh + nh]; for (let j = 0; j < nh; j++) { let a = w[nh * ni + j]; for (let k = 0; k < ni; k++) a += w[j * ni + k] * x[k]; h[j] = Math.tanh(a); y += w[nh * ni + nh + j] * h[j]; } return y + 0.8; }
  function nnBatch(ids) { const { nh, ni, w, g, h } = nn; g.fill(0); let L2 = 0;
    for (const i of ids) { const x = nfeat(i, nn.T), y = nnPred(x), dy = y - D.L[i] / 1500; L2 += dy * dy; g[nh * ni + nh + nh] += dy;
      for (let j = 0; j < nh; j++) { g[nh * ni + nh + j] += dy * h[j]; const dh = dy * w[nh * ni + nh + j] * (1 - h[j] * h[j]); g[nh * ni + j] += dh; for (let k = 0; k < ni; k++) g[j * ni + k] += dh * x[k]; } }
    const lr = 0.004, b1 = 0.9, b2 = 0.999; nn.t++; const c1 = 1 - b1 ** nn.t, c2 = 1 - b2 ** nn.t;
    for (let k = 0; k < w.length; k++) { const gk = g[k] / ids.length; nn.m[k] = b1 * nn.m[k] + (1 - b1) * gk; nn.v[k] = b2 * nn.v[k] + (1 - b2) * gk * gk; w[k] -= lr * (nn.m[k] / c1) / (Math.sqrt(nn.v[k] / c2) + 1e-8); }
    return L2; }
  function nnRmse(ids) { let s = 0; for (const i of ids) { const e = nnPred(nfeat(i, nn.T)) * 1500 - D.L[i]; s += e * e; } return Math.sqrt(s / Math.max(1, ids.length)); }
  function nnStep(budget = 1600) {
    if (!nn) return; const B = 32;
    for (let k = 0; k < budget; k += B) {
      if (nn.it === 0) { const a = nn.idx; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(nn.r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } }
      nnBatch(nn.idx.slice(nn.it, nn.it + B)); nn.it += B;
      if (nn.it >= nn.idx.length) { nn.it = 0; nn.ep++; const sub = nn.idx.filter((_, q) => q % 7 === 0); epT.push([nn.ep, nnRmse(sub), nnRmse(nn.val)]); dirty = true;
        if (X.p.gv === "nn") setChart(); if (nn.ep % 10 === 0 || nn.ep >= nn.stop) { fit("nn"); }
        if (nn.ep >= nn.stop) { train = false; X.act("train", { on: false }); const m = M.nn; X.note(`NN сургалт ${nn.ep} эпох: валидацийн RMSE ${nf(epT[epT.length - 1][2], 1)} МВт, туршилтын MAPE ${nf(m.mape, 2)} %.`); row("nn"); setChart(); return; } }
    }
  }
  function row(md) { const m = M[md]; if (!m) return; X.row([FC_MD[md].split(" (")[0], X.p.hz === "ha" ? "1 ц өмнө" : "өдрийн өмнө", X.p.split, nf(m.mape, 2), nf(m.rmse, 1), nf(m.mae, 1), nf(m.max, 0), nf(m.R, 0), `${md === "nn" ? `h = ${X.p.nh}, ${nn ? nn.ep : 0} эпох, ` : ""}T алдаа σ ${X.p.terr} °C${cold ? ", хүйтний давалгаа" : ""}`]); }
  function econ() {
    const md = X.p.mdl, m = M[md] || fit(md), b = M.persist || fit("persist"), pr = +X.p.price;
    if (!m) { X.note("Эхлээд загварыг сургана уу.", true); return; }
    const cost = (q) => q.R * pr * 8760 / 1e9, imb = (q) => q.mae * 8760 * pr * 0.5 / 1e9;
    X.result(`<b>Таамаглалын алдааны эдийн засаг</b> (${FC_MD[md]}): алдааны σ = ${nf(m.sd, 1)} МВт → 99 %-ийн нөөц R = 2.33·σ = <b>${nf(m.R, 0)} МВт</b> (persistence: ${nf(b.R, 0)} МВт). Нөөц барих өртөг ${nf(cost(m), 2)} тэрбум ₮/жил (persistence ${nf(cost(b), 2)}), тэнцвэргүй байдлын энерги ${nf(m.mae * 8.76, 0)} ГВт·ц/жил ≈ ${nf(imb(m), 2)} тэрбум ₮. Persistence-ээс <b>${nf(cost(b) + imb(b) - cost(m) - imb(m), 2)} тэрбум ₮/жил</b> хэмнэнэ. (Үнэ ${nf(pr / 1000, 0)} мянган ₮/МВт·ц — жишээ.) MAPE 1 %-иар буурахад нөөц ≈ ${nf(m.R / Math.max(m.mape, 0.1), 0)} МВт-аар багасна.`);
    X.step(6);
  }

  /* ---------------- 3D: диспетчерийн төв + хотын масштаб загвар ---------------- */
  const floor = X.box(16, 0.05, 7, "#334155", { r: 0.9 }); X.add(floor, 0, -0.045, 0);
  const W = board(X, 8.6, 3.0, { px: 1400, y: 1.55, legs: false, bg: "#0b1220", frame: "#111827" }); X.add(W.g, 0, 0, -3.1); X.tag(W.scr.mesh, "Видео хана: бодит ба таамагласан ачаалал, загваруудын алдаа");
  [-4.2, 4.2].forEach((x) => { const lg = X.box(0.2, 1.6, 0.2, "#111827"); lg.position.set(x, 0, -3.15); X.g.add(lg); });
  // операторын ширээ, мониторууд
  const desk = X.rbox(6.4, 0.75, 1.0, 0.05, "#e5e7eb", { r: 0.5 }); X.add(desk, 0, 0, 2.3);
  const mons = [-2, 0, 2].map((x, i) => { const m = X.screen(1.4, 0.8, { px: 420, bg: "#0b1220" }); m.mesh.position.set(x, 1.3, 1.97); X.g.add(m.mesh); const bz = X.box(1.5, 0.9, 0.06, "#111827"); bz.position.set(x, 0.85, 1.92); X.g.add(bz); return m; });
  const chair = [-2, 0, 2].map((x) => { const c = X.cyl(0.3, 0.3, 0.5, "#1f2937", { seg: 16 }); c.position.set(x, 0, 3.2); X.g.add(c); return c; });
  // хотын загвар (ширээн дээр)
  const tbl = X.rbox(6.2, 0.7, 2.6, 0.06, "#475569", { r: 0.6 }); X.add(tbl, 0, 0, -0.6); X.tag(tbl, "Улаанбаатарын масштаб загвар: ачаалал = гэрлийн хүч");
  const winM = own(X, "#1e293b", { e: "#fde68a", ei: 0.8 }), bodyM = X.mat("#cbd5e1", { r: 0.7 }); const r0 = rng(12);
  for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) { if (r0() < 0.18) continue; const h = 0.2 + r0() * 0.9, b = new T.Mesh(new T.BoxGeometry(0.34, h, 0.34), r0() < 0.5 ? bodyM : winM); b.position.set(-2.6 + i * 0.48 + (r0() - 0.5) * 0.08, 0.7 + h / 2, -1.5 + j * 0.45); X.g.add(b); }
  // ДЦС-4 (яндан, хөргөх цамхаг, утаа)
  const chp = new T.Group(); X.add(chp, 2.2, 0.7, -1.3);
  chp.add(X.box(0.9, 0.45, 0.5, "#94a3b8")); [-0.25, 0.25].forEach((x) => { const ch = X.cyl(0.06, 0.09, 1.15, "#e5e7eb", { seg: 14 }); ch.position.set(x, 0.45, -0.1); chp.add(ch); const rb = X.cyl(0.065, 0.065, 0.1, "#dc2626", { seg: 14 }); rb.position.set(x, 1.4, -0.1); chp.add(rb); });
  const ct = X.lathe([[0.36, 0], [0.26, 0.4], [0.22, 0.65], [0.26, 0.85]], "#d1d5db", { seg: 24 }); ct.position.set(0.75, 0, 0.1); chp.add(ct); X.tag(chp.children[0], "ДЦС-4 (≈ 700 МВт) — суурь ачааллын станц");
  const smoke = X.bubbles({ parent: chp, x: -0.25, z: -0.1, r: 0.04, y0: 1.6, y1: 2.5, size: 0.08, n: 24, speed: 0.6, color: "#9ca3af" });
  // термометр
  const th = new T.Group(); X.add(th, -3.4, 0.7, -0.4); th.add(X.cyl(0.07, 0.07, 1.3, X.glass, { seg: 14 })); const bulb = X.sphere(0.12, "#dc2626"); th.add(bulb);
  const col0 = X.cyl(0.04, 0.04, 1, "#dc2626", { seg: 10 }); col0.position.y = 0.05; th.add(col0); X.tag(th.children[0], "Агаарын температур (цаг агаарын таамаглал)");
  const lblT = X.label("", [-3.4, 2.2, -0.4]), lblW = X.label("", [0, 5.0, -3.1]);
  function drawWall() {
    const d0 = wkDay(), md = X.p.mdl, out = P[md], pr = P.persist, m = M[md];
    W.scr.set((c, Wd, Hh) => {
      panel(c, 6, 6, Wd - 12, Hh - 12, `Төвийн бүсийн эрчим хүчний систем — ${new Date(Date.UTC(2024, 0, 1) + d0 * 864e5).toISOString().slice(0, 10)}-аас 7 хоног (туршилтын үе)`);
      const A = [], Fp = [], Pp = [], Tp = []; for (let k = 0; k < 168; k++) { const i = d0 * 24 + k; A.push([k, D.L[i]]); if (out) Fp.push([k, out[i]]); if (pr && md !== "persist") Pp.push([k, pr[i]]); Tp.push([k, 900 + D.T[i] * 10]); }
      gplot(c, 10, 40, Wd * 0.72, Hh - 50, [{ pts: Tp, c: "#64748b", w: 2, dash: [5, 5] }, { pts: Pp, c: "#f59e0b", w: 2 }, { pts: A, c: "#e2e8f0", w: 3 }, { pts: Fp, c: "#22d3ee", w: 3 }],
        { xr: [0, 168], yr: [600, 1800], xt: [0, 24, 48, 72, 96, 120, 144, 168], fs: 20, dark: true, xl: "Цаг (7 хоног)", yl: "P, МВт", lines: [{ x: curK, c: "#f43f5e" }] });
      const x0 = Wd * 0.75, ln = (s, y, col, f = 24) => txt(c, s, x0, y, { f: F(f, 800), c: col || "#e2e8f0" });
      ln("Бодит", 70, "#e2e8f0"); ln(FC_MD[md].split(" (")[0], 104, "#22d3ee", 21); ln("Persistence", 138, "#f59e0b", 21); ln("T×10 + 900 (саарал)", 172, "#94a3b8", 19);
      if (m) { ln(`MAPE ${nf(m.mape, 2)} %`, 230, "#4ade80", 30); ln(`RMSE ${nf(m.rmse, 1)} МВт`, 272); ln(`Нөөц 2.33σ ${nf(m.R, 0)} МВт`, 310); }
      else ln(md === "nn" ? (train ? `NN сурч байна: ${nn ? nn.ep : 0} эпох` : "«Сургах» дарна уу") : "«Сургах» дарна уу", 240, "#fbbf24", 22);
      const i = d0 * 24 + curK; ln(`${fmtT(curK % 24)} · ${nf(D.L[i], 0)} МВт · ${nf(D.T[i], 1)} °C`, Hh - 40, "#fda4af", 21);
    });
    // NN диаграмм
    mons[1].set((c, Wd, Hh) => { txt(c, `MLP 10 → ${X.p.nh} → 1`, 10, 20, { f: F(20, 800), c: "#7dd3fc" });
      if (!nn) { txt(c, "сургаагүй", 10, 60, { f: F(20, 700), c: "#94a3b8" }); return; } const ni = 10, nh = nn.nh, px = (l) => 40 + l * (Wd - 80) / 2, py = (k, n) => 40 + (k + 0.5) * (Hh - 50) / n;
      for (let j = 0; j < nh; j++) { for (let k = 0; k < ni; k++) { const wv = nn.w[j * ni + k]; c.strokeStyle = wv > 0 ? `rgba(34,211,238,${Math.min(0.9, Math.abs(wv) * 0.6)})` : `rgba(244,63,94,${Math.min(0.9, Math.abs(wv) * 0.6)})`; c.lineWidth = 1.2; c.beginPath(); c.moveTo(px(0), py(k, ni)); c.lineTo(px(1), py(j, nh)); c.stroke(); }
        const wo = nn.w[nh * ni + nh + j]; c.strokeStyle = wo > 0 ? "#22d3ee" : "#f43f5e"; c.lineWidth = Math.min(4, Math.abs(wo) * 3 + 0.5); c.beginPath(); c.moveTo(px(1), py(j, nh)); c.lineTo(px(2), py(0, 1)); c.stroke(); }
      [[ni, 0], [nh, 1], [1, 2]].forEach(([n, l]) => { for (let k = 0; k < n; k++) { c.fillStyle = "#e2e8f0"; c.beginPath(); c.arc(px(l), py(k, n), 5, 0, TAU); c.fill(); } }); txt(c, `эпох ${nn.ep}`, Wd - 10, 20, { f: F(18, 700), c: "#94a3b8", a: "right" }); });
    mons[0].set((c, Wd, Hh) => { txt(c, "Загваруудын MAPE, %", 10, 20, { f: F(20, 800), c: "#7dd3fc" }); Object.keys(FC_MD).forEach((k, n) => { const m = M[k]; txt(c, FC_MD[k].split(" (")[0].slice(0, 22), 10, 60 + n * 46, { f: F(18, 700), c: "#cbd5e1" }); if (m) { c.fillStyle = k === X.p.mdl ? "#22d3ee" : "#475569"; c.fillRect(10, 72 + n * 46, Math.min(Wd - 90, m.mape * 40), 12); txt(c, nf(m.mape, 2), Wd - 10, 78 + n * 46, { f: F(18, 800), c: "#e2e8f0", a: "right" }); } }); });
    mons[2].set((c, Wd, Hh) => { txt(c, "Сургалтын явц (RMSE, МВт)", 10, 20, { f: F(20, 800), c: "#7dd3fc" }); gplot(c, 0, 30, Wd, Hh - 30, [{ pts: epT.map((e) => [e[0], e[1]]), c: "#22d3ee", w: 2 }, { pts: epT.map((e) => [e[0], e[2]]), c: "#f59e0b", w: 2 }], { fs: 13, dark: true, xr: [0, Math.max(10, epT.length)], yr: [0, 200] }); });
  }
  function setChart() {
    const gv = X.p.gv, md = X.p.mdl, d0 = wkDay();
    if (gv === "wk") { X.chartCfg({ x: "Цаг (7 хоног)", y: "P, МВт", type: "line", series: [{ n: "Бодит", c: "#0f172a" }, { n: FC_MD[md].split(" (")[0], c: "#0891b2" }, { n: "Persistence", c: "#f59e0b" }], xr: [0, 168], yr: null, lines: [] });
      const A = [], Fp = [], Pp = []; for (let k = 0; k < 168; k++) { const i = d0 * 24 + k; A.push([k, D.L[i]]); if (P[md]) Fp.push([k, P[md][i]]); if (P.persist && md !== "persist") Pp.push([k, P.persist[i]]); } X.plotSet(0, A); X.plotSet(1, Fp); X.plotSet(2, Pp); }
    else if (gv === "sc") { X.chartCfg({ x: "Бодит P, МВт", y: "Таамаг P, МВт", type: "scatter", series: [{ n: FC_MD[md].split(" (")[0], c: "#0891b2" }, { n: "y = x", c: "#dc2626", type: "line" }], xr: [600, 1900], yr: [600, 1900], lines: [] });
      const pts = []; if (P[md]) for (let i = split(); i < D.N; i += 9) pts.push([D.L[i], P[md][i]]); X.plotSet(0, pts.slice(0, 600)); X.plotSet(1, [[600, 600], [1900, 1900]]); }
    else if (gv === "nn") { X.chartCfg({ x: "Эпох", y: "RMSE, МВт", type: "line", series: [{ n: "Сургалт", c: "#0891b2" }, { n: "Валидаци", c: "#f59e0b" }], xr: null, yr: null, lines: [] }); X.plotSet(0, epT.map((e) => [e[0], e[1]])); X.plotSet(1, epT.map((e) => [e[0], e[2]])); }
    else { X.chartCfg({ x: "Загвар", y: "MAPE, %", type: "bar", series: [], lines: [] }); X.bars(Object.keys(FC_MD).filter((k) => M[k]).map((k) => [FC_MD[k].split(" ")[0], +M[k].mape.toFixed(2), k === md ? "#0891b2" : "#94a3b8"])); }
  }
  const I = {
    title: "Эрчим хүчний хэрэглээний таамаглал: цаг агаар, өдрийн төрөл, регресс ба нейрон сүлжээ, MAPE, таамаглалын алдааны эдийн засаг",
    goal: "Улаанбаатарын (Төвийн бүсийн ЭХС) маягийн 2024–2025 оны <b>цаг тутмын ачаалал</b> (өвөл/зун, ажлын/амралтын/баярын өдөр, температур)-аар <b>persistence, ижил өдрийн дундаж, олон хувьсагчит регресс, жижиг нейрон сүлжээ</b>-г сургалт/туршилтын хуваалтаар сургаж <b>MAPE, RMSE</b>-г харьцуулах; өдрийн өмнөх ба цагийн өмнөх таамаглал, цаг агаарын таамаглалын алдаа, хүйтний давалгааны нөлөөг судалж алдааг <b>нөөц чадал ба зардал</b> руу хөрвүүлэх.",
    kit: ["Диспетчерийн төвийн видео хана, SCADA түүх (8760 × 2 цаг)", "Цаг агаарын таамаглал (температур)", "Таамаглалын программ: регресс, MLP (Adam)", "Хотын масштаб загвар, ДЦС-4"],
    theory: "<p><b>Ачааллын хүчин зүйл:</b> өдрийн хэлбэр (өглөө 9, орой 18–20 цагийн оргил), долоо хоног (бямба −5 %, ням −8 %), баяр (Цагаан сар −15 %), температур (халаалтын градус-өдөр HDD = max(0, 15 °C − T): өвөл ≈ +12 МВт/°C). Өвлийн оргил ≈ 1600 МВт, зун ≈ 1000 МВт.</p>" +
      "<p><b>Загварууд:</b> persistence L̂(t) = L(t − 24) (цагийн өмнө: L(t − 1)); ижил өдөр — сүүлийн 4 ижил төрлийн өдрийн дундаж; <b>олон хувьсагчит регресс</b> L̂ = β₀ + Σβ<sub>h</sub>·1[h] + Σγ<sub>d</sub>·1[d] + β<sub>T</sub>T + β<sub>H</sub>HDD + β<sub>H2</sub>HDD² + β<sub>L</sub>L(t−k) + … (хамгийн бага квадрат, (XᵀX + λI)β = Xᵀy); <b>MLP:</b> y = W₂·tanh(W₁x + b₁) + b₂, MSE-ийг Adam (η = 0.004)-аар бууруулна; хэт сургалтыг валидацийн муруйгаар хянана.</p>" +
      "<p><b>Үнэлгээ:</b> MAPE = (100/n)·Σ|L̂ − L|/L; RMSE = √(Σ(L̂ − L)²/n); хуваалт хронологийн (ирээдүйн өгөгдлөөр сургахгүй). <b>Эдийн засаг:</b> 99 %-ийн нөөц R ≈ 2.33·σ<sub>e</sub>; зардал = R × үнэ × 8760; тэнцвэргүй энерги ≈ MAE × 8760.</p>",
    safety: "Диспетчерийн шийдвэрийг зөвхөн таамаглалд тулгуурлахгүй — N−1 аюулгүй байдлын шалгалт, нөөцийн журмыг мөрдөнө. Хэрэглэгчийн өгөгдлийг нэгтгэсэн хэлбэрээр л ашиглана.",
    steps: ["Persistence ба ижил өдрийн загвараар суурь MAPE-г тогтооно", "Олон хувьсагчит регрессийг сургаж температурын нөлөөг үнэлнэ", "Нейрон сүлжээг сургаж сургалт/валидацийн муруйг ажиглана (далд нейроны тоо)", "Өдрийн өмнөх ба цагийн өмнөх таамаглалыг харьцуулна", "Цаг агаарын таамаглалын алдаа, хүйтний давалгааны нөлөөг шалгана", "Бүх загварыг харьцуулж хүснэгт гаргана", "Таамаглалын алдааг нөөц чадал ба зардал руу хөрвүүлнэ"],
    params: [
      { k: "mdl", n: "Загвар", opts: Object.entries(FC_MD), v: "mlr" },
      { k: "hz", n: "Таамаглалын хугацаа", opts: [["da", "Өдрийн өмнө (24 ц)"], ["ha", "Цагийн өмнө (1 ц)"]], v: "da" },
      { k: "split", n: "Сургалтын хувь (хронологи)", u: "%", min: 50, max: 90, step: 5, v: 75 },
      { k: "nh", n: "NN далд нейрон", min: 2, max: 24, step: 1, v: 10 },
      { k: "terr", n: "Температурын таамаглалын алдаа σ", u: "°C", min: 0, max: 6, step: 0.5, v: 1.5 },
      { k: "wk", n: "Харуулах долоо хоног (туршилт)", min: 1, max: 20, step: 1, v: 3 },
      { k: "price", n: "Нөөцийн үнэ (жишээ)", u: "₮/МВт·ц", min: 5000, max: 150000, step: 5000, v: 40000, fmt: (v) => nf(v / 1000, 0) + " мян" },
      { k: "gv", n: "График", opts: [["wk", "Долоо хоног: бодит ба таамаг"], ["sc", "Бодит ↔ таамаг"], ["nn", "NN сургалтын муруй"], ["bar", "Загваруудын MAPE"]], v: "wk" },
    ],
    actions: [{ k: "train", n: "Сургах / таамаглах", icon: "play", pri: true }, { k: "cmp", n: "Бүх загварыг харьцуулах", icon: "search" }, { k: "play", n: "Долоо хоног тоглуулах", icon: "timer" }, { k: "cold", n: "Хүйтний давалгаа (−12 °C)", icon: "minus" }, { k: "econ", n: "Эдийн засгийн үнэлгээ", icon: "check" }],
    chart: { x: "Цаг", y: "P, МВт", type: "line", series: [{ n: "Бодит" }] },
    cols: ["Загвар", "Хугацаа", "Сургалт, %", "MAPE, %", "RMSE, МВт", "MAE, МВт", "Max, МВт", "Нөөц 2.33σ, МВт", "Тайлбар"],
    view: { pos: [0, 5.2, 11.6], target: [0, 1.7, -1.4] },
    reset() { cold = false; train = false; play = false; curK = 0; cmpDone = false; X.act("train", { on: false }); X.act("play", { on: false }); X.act("cold", { on: false }); dKey = ""; data(); fit("persist"); X.result(null); setChart(); dirty = true; },
    onParam(k) {
      if (k === "split" || k === "hz" || k === "terr") { data(); P = {}; M = {}; if (k !== "terr") { nn = null; epT = []; train = false; X.act("train", { on: false }); } fit("persist"); if (k === "hz") X.step(3); if (k === "terr") X.step(4); }
      if (k === "nh") { nn = null; epT = []; train = false; X.act("train", { on: false }); delete M.nn; delete P.nn; X.step(2); }
      if (k === "wk" && cold) { data(); fit("persist"); }
      setChart(); dirty = true;
    },
    onAction(k) {
      const md = X.p.mdl;
      if (k === "train") { if (md === "nn") { if (!nn) nnInit(); nn.stop = nn.ep + (nn.ep ? 15 : 30); train = true; X.act("train", { on: true }); X.setParam("gv", "nn"); X.step(2); }
        else { const m = fit(md); row(md); X.step(md === "mlr" ? 1 : 0); X.note(`${FC_MD[md]}: MAPE ${nf(m.mape, 2)} %, RMSE ${nf(m.rmse, 1)} МВт.`); } }
      else if (k === "cmp") { ["persist", "simday", "mlr"].forEach((m) => { fit(m); row(m); }); if (nn) { fit("nn"); row("nn"); } else X.note("NN-ийг тусад нь «Сургах»-аар сургаад дахин харьцуулна уу."); cmpDone = true; X.setParam("gv", "bar"); X.step(5); }
      else if (k === "play") { play = !play; X.act("play", { on: play }); }
      else if (k === "cold") { cold = !cold; X.act("cold", { on: cold }); data(); fit("persist"); if (md !== "nn") fit(md); X.step(4); X.note(cold ? "Харуулж буй долоо хоногийн 3-р өдрөөс 3 хоног −12 °C хүйтний давалгаа: ачаалал огцом өснө — persistence хоцорч, температурт тулгуурласан загвар хурдан дагана." : "Хүйтний давалгааг арилгав."); }
      else if (k === "econ") econ();
      setChart(); dirty = true;
    },
    tick(dt) {
      if (train) nnStep(1600);
      if (play) { curK = (curK + dt * 6) % 168; }
      smoke.set(0.4 + 0.6 * clamp((D.L[wkDay() * 24 + Math.floor(curK)] - 800) / 900, 0, 1));
      if (gB(dt) || dirty) { dirty = false; const i = wkDay() * 24 + Math.floor(curK), L0 = D.L[i], T0 = D.T[i];
        winM.emissiveIntensity = clamp((L0 - 700) / 900, 0.05, 1) * 1.6; col0.scale.y = clamp((T0 + 40) / 75, 0.03, 1); col0.position.y = 0.05;
        setL(lblT, `${nf(T0, 1)} °C · ${nf(L0, 0)} МВт`); setL(lblW, `${FC_MD[X.p.mdl].split(" (")[0]}${M[X.p.mdl] ? ` — MAPE ${nf(M[X.p.mdl].mape, 2)} %` : ""}${train ? ` · сургалт ${nn.ep}/${nn.stop} эпох` : ""}`);
        drawWall(); if (play && X.p.gv === "wk") X.chartCfg({ lines: [{ x: curK, c: "#e11d48" }] }); }
    },
    read() {
      const md = X.p.mdl, m = M[md], i = wkDay() * 24 + Math.floor(curK);
      return [["Өгөгдөл", `${FC_ND} өдөр × 24 ц (сургалт ${X.p.split} %)`], ["Одоогийн цаг", `${new Date(Date.UTC(2024, 0, 1) + i * 3600e3).toISOString().slice(0, 13).replace("T", " ")}:00`], ["Бодит ачаалал", nf(D.L[i], 0), "МВт"], ["Температур", nf(D.T[i], 1), "°C"],
        ["Таамаг (сонгосон)", P[md] ? nf(P[md][i], 0) : "—", "МВт"], ["MAPE", m ? nf(m.mape, 2) : "—", "%"], ["RMSE / MAE", m ? `${nf(m.rmse, 1)} / ${nf(m.mae, 1)} МВт` : "—"], ["Хазайлт (bias)", m ? nf(m.bias, 1) : "—", "МВт"],
        ["Нөөц 2.33σ", m ? nf(m.R, 0) : "—", "МВт"], ["Persistence MAPE", M.persist ? nf(M.persist.mape, 2) + " %" : "—"], ["NN эпох / вал. RMSE", nn ? `${nn.ep} / ${epT.length ? nf(epT[epT.length - 1][2], 1) : "—"} МВт` : "—"], ["Хүйтний давалгаа", cold ? "оруулсан" : "—"]];
    },
    busy: () => train || play,
    snap: () => ({ cold, curK }),
    load(s) { if (!s) return; cold = !!s.cold; curK = +s.curK || 0; X.act("cold", { on: cold }); data(); fit("persist"); setChart(); dirty = true; },
  };
  shadow(chp);
  return I;
};

/* ======================================================================
   prot — DER-тэй 10 кВ-ын сүлжээний хамгаалалт: blinding, sympathetic tripping, гал хамгаалагч–реклоузер, 67,
          тохиргооны бүлэг, арлын горимд инвертерийн хязгаарлагдмал БЗ гүйдэл, хуурамч GOOSE
   ====================================================================== */
const PR_FL = { far: "A: DER-ээс цааш, фидерийн төгсгөл (10 км)", lat: "A: DER-ийн цаадах салаа (гал хамгаалагчтай)", b: "B: хөрш фидер (0.5 км)", near: "A: дэд станцын ойр (0.5 км)" };
const PR_RM = { g1: "Бүлэг 1 (DER-гүй тохиргоо), чиглэлгүй 51", g2: "Бүлэг 2 (бага тохиргоо), чиглэлгүй", g2d: "Бүлэг 2 + чиглэлт 67", adapt: "Дасан зохицох (DER/арлын төлвөөр бүлэг сонгоно) + 67" };
const iecSI = (I, Is, tms) => (I > Is * 1.05 ? tms * 0.14 / (Math.pow(I / Is, 0.02) - 1) : Infinity);
const rcFast = (I) => (I > 200 * 1.05 ? 0.03 + 0.5 / ((I / 200) ** 2 - 1) : Infinity);
const rcSlow = (I) => iecSI(I, 200, 0.25);
const fzMelt = (I) => (I > 130 ? Math.pow(650 / I, 2.5) : Infinity), fzClear = (I) => (I > 130 ? 1.25 * fzMelt(I) + 0.012 : Infinity);
ME.prot = (X) => {
  const U = 10.5e3, E = U / SQ3, Zs = [0.044, 0.441], zA = [0.31, 0.35], zL = [0.85, 0.37];
  let res = null, cview = "bar", sweep = null, attack = null, trip = {}, spT = 0, dirty = true, seqQ = [], simT = 0;
  const gB = gate(4);
  const dl = () => clamp(+X.p.dloc, 1.5, 9);
  function group() { const m = X.p.rmode; if (m !== "adapt") return m === "g1" ? 1 : 2; return X.p.island ? 3 : +X.p.dsz > 0 ? 2 : 1; }
  function settings() { const g = group(), dir = X.p.rmode === "g2d" || X.p.rmode === "adapt";
    return g === 1 ? { g, Is: 400, tms: 0.15, dir } : g === 2 ? { g, Is: 200, tms: 0.08, dir } : { g, Is: 120, tms: 0.05, dir: true, uv: true }; }
  // зангилааны тэгшитгэл: 0 B, 1 R (1 км), 2 J (DER), 3 K (салааны салбар), 4 A төгсгөл, 5 салааны төгсгөл, 6 B фидерийн гэмтэл, 7 A 0.5 км
  function solve(o = {}) {
    const d = dl(), n = 8, Y = Array.from({ length: n }, () => Array.from({ length: n }, () => [0, 0])), I = Array.from({ length: n }, () => [0, 0]);
    const br = [[0, 7, zA, 0.5], [7, 1, zA, 0.5], [1, 2, zA, d - 1], [2, 3, zA, 0.5], [3, 4, zA, 10 - d - 0.5], [3, 5, zL, 1.0], [0, 6, zA, 0.5]].map(([a, b, z, L]) => ({ a, b, Z: [z[0] * L, z[1] * L] }));
    const addY = (a, b, y) => { Y[a][a] = cadd(Y[a][a], y); if (b >= 0) { Y[b][b] = cadd(Y[b][b], y); Y[a][b] = csub(Y[a][b], y); Y[b][a] = csub(Y[b][a], y); } };
    br.forEach((q) => addY(q.a, q.b, cdiv(C(1), q.Z)));
    [4, 6, 5].forEach((k) => addY(k, -1, cdiv(C(1), C(U * U / 1.5e6 * 0.95, U * U / 1.5e6 * 0.31))));  // ачаалал (тогтмол эсэргүүцэл)
    const island = o.island ?? !!X.p.island, S = +X.p.dsz * 1e6, der = o.der ?? S > 0, inv = X.p.dtype === "inv", In = S / (SQ3 * U);
    if (!island) { const ys = cdiv(C(1), Zs); addY(0, -1, ys); I[0] = cadd(I[0], cmul(C(E), ys)); }
    let Zd = null; if (der && !inv) { Zd = C(0.01 * U * U / S, 0.21 * U * U / S); const yd = cdiv(C(1), Zd); addY(2, -1, yd); I[2] = cadd(I[2], cmul(C(E * 1.05), yd)); }
    const fn = o.fn ?? { far: 4, lat: 5, b: 6, near: 7 }[X.p.fl], Rf = Math.max(0.05, +X.p.rf);
    if (fn != null) addY(fn, -1, C(1 / Rf));
    let V = null, Iinv = 0;
    if (der && inv) { // хязгаарлагдмал гүйдлийн эх үүсвэр: k·I_н (k = 1.2), хүчдэлийн фазтай нэг чиглэлд — 2 давталт
      Iinv = 1.2 * In; let ang = 0; for (let it = 0; it < 3; it++) { const Ii = I.map((z) => z.slice()); Ii[2] = cadd(Ii[2], cpol(Iinv, ang)); V = cgsolve(Y, Ii); if (!V) break; ang = cang(V[2]); }
    } else V = cgsolve(Y, I);
    if (!V || (island && !der)) return { dead: true, V: new Array(n).fill([0, 0]), br, Ira: 0, Irb: 0, Ir: 0, Ifz: 0, Ider: 0, Uj: 0, Ub: 0, fwdA: true, In, inv };
    const bi = (k) => cdiv(csub(V[br[k].a], V[br[k].b]), br[k].Z), Pf = (k) => cmul(V[br[k].a], cconj(bi(k)))[0];
    const Ider = inv ? Iinv : (Zd ? cabs(cdiv(csub(C(E * 1.05), V[2]), Zd)) : 0);
    return { V, br, Ira: cabs(bi(0)), Irb: cabs(bi(6)), Ir: cabs(bi(2)), Ifz: cabs(bi(5)), Ider, fwdA: Pf(0) >= 0, fwdR: Pf(2) >= 0, Ub: cabs(V[0]) / E, Uj: cabs(V[2]) / E, Uf: fn != null ? cabs(V[fn]) / E : 1, In, inv, fn };
  }
  // хамгаалалтын хариу: төхөөрөмж бүрийн ажиллах хугацаа → эхэлж ажиллах
  function evaluate() {
    const st = settings(), r = solve(), fl = X.p.fl, isl = !!X.p.island, S = +X.p.dsz;
    const tRA = (st.dir && !r.fwdA) || (st.uv && r.Ub > 0.8) ? Infinity : iecSI(r.Ira, st.Is, st.tms);
    const tRB = isl ? Infinity : iecSI(r.Irb, 400, 0.4), tR = r.fwdR ? rcFast(r.Ir) : Infinity, tFz = fl === "lat" ? fzClear(r.Ifz) : Infinity, tFm = fl === "lat" ? fzMelt(r.Ifz) : Infinity;
    const tDer = S > 0 && r.Uj < 0.8 ? (r.inv ? 0.5 : 1.0) : Infinity;   // DER-ийн хүчдэлийн хамгаалалт / LVRT
    const tIf = isl && st.g === 3 && r.Ider > 1.05 * r.In && r.Uj < 0.8 ? 0.1 : Infinity;
    const dev = [["DER интерфейсийн реле (бүлэг 3: I> + U<)", tIf], ["RA (фидер A, 51/67)", fl === "b" ? (st.dir && !r.fwdA ? Infinity : tRA) : tRA], ["RB (фидер B, 51)", fl === "b" ? tRB : Infinity], ["R реклоузер (түргэн)", fl === "b" || fl === "near" ? Infinity : tR], ["Гал хамгаалагч 65K", tFz], ["DER-ийн хамгаалалт", tDer]].filter((d) => Number.isFinite(d[1])).sort((a, b) => a[1] - b[1]);
    let verdict = "", bad = false;
    if (fl === "far") { const first = dev[0]; if (!first) { verdict = "Гэмтэл ИЛРЭХГҮЙ (blinding / хязгаарлагдмал гүйдэл)!"; bad = true; } else if (first[0].startsWith("DER")) { const r2 = solve({ der: false }), t2 = rcFast(r2.Ir); verdict = `Blinding: эхлээд DER салж (${nf(first[1], 2)} с), дараа нь R ${Number.isFinite(t2) ? nf(first[1] + t2, 2) + " с-д" : "ч илрүүлэхгүй"} — хоцрогдолтой`; bad = true; } else { verdict = `${first[0]} ${nf(first[1], 3)} с-д зөв ажиллав`; const r0 = solve({ der: false }); if (S > 0 && !Number.isFinite(tRA) && Number.isFinite(iecSI(r0.Ira, st.Is, st.tms))) { verdict += `; харин нөөц RA СОХОРСОН: I_RA ${nf(r0.Ira, 0)} → ${nf(r.Ira, 0)} А < I_s ${st.Is} А`; bad = true; } } }
    else if (fl === "lat") { const okSave = Number.isFinite(tR) && tR < 0.75 * tFm; verdict = okSave ? `Fuse saving OK: R түргэн ${nf(tR, 3)} с < 0.75·t_хайлах ${nf(0.75 * tFm, 3)} с` : `Уялдаа алдагдав: гал хамгаалагч (${nf(tFz, 3)} с) реклоузерээс (${Number.isFinite(tR) ? nf(tR, 3) : "∞"} с) түрүүлж тасарна — I_fuse ${nf(r.Ifz, 0)} > I_R ${nf(r.Ir, 0)} А`; bad = !okSave; }
    else if (fl === "b") { const symp = Number.isFinite(tRA) && tRA < tRB && !(st.dir && !r.fwdA); verdict = symp ? `ХУУРАМЧ АЖИЛЛАГАА: RA ${nf(tRA, 2)} с < RB ${nf(tRB, 2)} с — эрүүл фидер A тасарлаа (DER-ийн урвуу гүйдэл ${nf(r.Ira, 0)} А)` : `RB ${nf(tRB, 2)} с-д зөв тасална; RA ${st.dir && !r.fwdA ? "67 урвуу чиглэлээр блоклогдсон" : Number.isFinite(tRA) ? "удаан (" + nf(tRA, 2) + " с)" : "ажиллахгүй"}`; bad = symp; }
    else { const first = dev[0]; verdict = first ? `${first[0]} ${nf(first[1], 3)} с` : "Илрэхгүй!"; bad = !first || !first[0].startsWith("RA"); }
    if (isl) { verdict = dev[0] && dev[0][0].startsWith("DER интер") ? `Арлын горим: бүлэг 3 — DER-ийн интерфейсийн реле ${nf(dev[0][1], 2)} с-д гэмтлийг таслав (I_DER ${nf(r.Ider, 0)} А, U ${nf(r.Uj, 2)} pu)` : `Арлын горим: ${r.inv ? `инвертерийн гүйдэл ${nf(r.Ider, 0)} А (= 1.2·I_н)` : `генераторын гүйдэл ${nf(r.Ider, 0)} А`} — R, RA гэмтлийг харахгүй (сүлжээний эх үүсвэргүй), ${dev[0] ? `зөвхөн ${dev[0][0]} ${nf(dev[0][1], 2)} с-д арлыг бүхэлд нь тасална` : "ямар ч хамгаалалт ажиллахгүй!"}; U<, 21 эсвэл бүлэг 3 хэрэгтэй.`; bad = !(dev[0] && dev[0][0].startsWith("DER интер")); }
    res = { r, st, dev, verdict, bad, tRA, tRB, tR, tFz, tDer }; return res;
  }
  function doSweep() {
    const pts = [], sv = X.p.dsz; for (let s = 0; s <= 10; s += 0.5) { X.p.dsz = s; const r = solve(); pts.push({ s, ra: r.Ira, r: r.Ir, fz: r.Ifz, der: r.Ider }); } X.p.dsz = sv; sweep = pts; cview = "sweep";
    const st = settings(), lim = pts.find((p) => p.r < 200 * 1.05 && p.ra < st.Is * 1.05);
    X.note(lim ? `R ба RA хоёулаа ${nf(lim.s, 1)} МВт DER-ээс эхлэн гэмтлийг «харахгүй» (blinding).` : "Энэ мужид хамгаалалт гэмтлийг илрүүлсээр байна (R_f-ийг нэмж үзнэ үү)."); }

  /* ---------------- 3D ---------------- */
  const ground = X.box(16, 0.05, 7, "#a7b98d", { r: 0.95 }); X.add(ground, 0, -0.045, 0);
  const KM = 1.2, xA = (km) => -5.4 + km * KM, zAf = -0.9, zBf = 1.5, PH = 2.0;
  const sub = new T.Group(); X.add(sub, -6.9, 0, 0.2); sub.add(X.box(1.8, 0.03, 4.4, "#cbd5e1"));
  const tr = X.rbox(0.8, 0.7, 0.6, 0.03, "#64748b", { r: 0.5, m: 0.3 }); tr.position.set(-0.4, 0.03, -1.7); sub.add(tr); X.tag(tr, "110/10 кВ трансформатор, S_k = 250 МВА");
  const busb = X.box(0.08, 0.08, 3.4, "#b45309", { m: 0.6 }); busb.position.set(0.35, 1.3, 0.2); sub.add(busb);
  const bayL = {}; [["RA", zAf - 0.2], ["RB", zBf - 0.2]].forEach(([k, z]) => { const c = cabinet(X, 0.6, 1.25, 0.5, "#e5e7eb"); c.position.set(0.35, 0, z); sub.add(c); X.tag(c, k === "RA" ? "Фидер A-ийн таслуур + реле RA (51/67, тохиргооны бүлэг 1/2/3)" : "Фидер B-ийн таслуур + реле RB (51, I_s 400 А, TMS 0.4)"); const L0 = lamp(X, "#ef4444", 0.05); L0.g.position.set(0.35, 1.05, z + 0.26); sub.add(L0.g); bayL[k] = L0; });
  // фидер A, B (багана + утас)
  const lineA = [], polesA = [];
  for (let km = 0; km <= 10; km += 1) { const p = pole(X, PH, { n: 3, w: 0.5 }); p.g.position.set(xA(km), 0, zAf); X.g.add(p.g); polesA.push(p); }
  for (let km = 0; km < 10; km++) [-0.2, 0, 0.2].forEach((dx) => X.g.add(sagw(X, [xA(km), PH + 0.02, zAf + dx], [xA(km + 1), PH + 0.02, zAf + dx], "#1f2937", 0.08, 0.011)));
  for (let km = 0; km <= 4; km += 1) { const p = pole(X, PH, { n: 3, w: 0.5 }); p.g.position.set(xA(km), 0, zBf); X.g.add(p.g); if (km < 4) [-0.2, 0, 0.2].forEach((dx) => X.g.add(sagw(X, [xA(km), PH + 0.02, zBf + dx], [xA(km + 1), PH + 0.02, zBf + dx], "#1f2937", 0.08, 0.011))); }
  [zAf, zBf].forEach((z) => X.g.add(sagw(X, [-6.55, 1.35, z], [xA(0), PH, z], "#1f2937", 0.25, 0.012)));
  const tA = X.text("Фидер A (10 км, AC-95)", { w: 1.8, size: 40, color: "#0f172a", bg: "#ffffffcc" }); tA.position.set(xA(5), 0.02, zAf + 0.55); tA.rotation.x = -Math.PI / 2; X.g.add(tA);
  const tB = X.text("Фидер B", { w: 0.9, size: 40, color: "#0f172a", bg: "#ffffffcc" }); tB.position.set(xA(2), 0.02, zBf + 0.55); tB.rotation.x = -Math.PI / 2; X.g.add(tB);
  // реклоузер (1 км)
  const rc = X.box(0.3, 0.38, 0.24, "#475569", { m: 0.3 }); rc.position.set(xA(1), PH - 0.8, zAf + 0.2); X.g.add(rc); X.tag(rc, "Реклоузер R (1 км): түргэн муруй — fuse saving, удаан муруй — нөөц");
  const rcL = lamp(X, "#ef4444", 0.04); rcL.g.position.set(xA(1), PH - 0.55, zAf + 0.33); X.g.add(rcL.g);
  // DER (зөөгдөнө), салаа + гал хамгаалагч
  const derG = new T.Group(); X.g.add(derG);
  const gen = new T.Group(); derG.add(gen); gen.add(X.rbox(1.0, 0.7, 0.6, 0.04, "#166534", { r: 0.5 })); const gx = X.cyl(0.05, 0.05, 0.5, "#475569"); gx.position.set(-0.3, 0.7, 0); gen.add(gx); X.tag(gen.children[0], "Синхрон генератор (биогаз/дизель) — X''d = 0.15, трансформатор 6 %");
  const invG = new T.Group(); derG.add(invG); for (let k = 0; k < 3; k++) { const p = X.box(0.5, 0.04, 0.35, "#1e3a8a", { m: 0.4 }); p.position.set(-0.55 + k * 0.55, 0.45, 0.1); p.rotation.x = -0.5; invG.add(p); } const ivc = X.box(0.35, 0.5, 0.25, "#e5e7eb"); ivc.position.set(0.55, 0, -0.25); invG.add(ivc); X.tag(ivc, "PV инвертер — БЗ гүйдэл 1.1–1.5·I_н-ээр хязгаарлагдана");
  const derLink = X.box(0.04, 0.04, 1, "#111827"); derG.add(derLink);
  const latG = new T.Group(); X.g.add(latG); const latW = []; for (let k = 0; k < 2; k++) { const p = pole(X, 1.6, { n: 1, w: 0.2 }); p.g.position.set(0, 0, -0.9 - k * 0.9); latG.add(p.g); }
  [-1, 0].forEach((k) => latG.add(sagw(X, [0, PH, 0], [0, 1.62, -0.9 + k * 0.0 - (k === 0 ? 0.9 : 0)], "#1f2937", 0.08, 0.01)));
  const fz = X.cyl(0.035, 0.035, 0.3, "#f5f5f4", { seg: 10 }); fz.rotation.x = Math.PI / 2; fz.position.set(0, PH - 0.15, -0.3); latG.add(fz); X.tag(fz, "Гал хамгаалагч 65K (салаа, AC-35, 1 км)");
  const fzL = lamp(X, "#ef4444", 0.04); fzL.g.position.set(0.12, PH - 0.3, -0.3); latG.add(fzL.g);
  const spark = X.sphere(0.2, basic(X, { c: "#fde047", op: 0.9, add: true }), { seg: 12 }); X.g.add(spark);
  const fl = flow(X, 14, 0.06, "#f97316"), flD = flow(X, 10, 0.06, "#22d3ee"); X.g.add(fl.mesh); X.g.add(flD.mesh);
  const hk = X.box(0.4, 0.25, 0.3, "#111827", { e: "#dc2626", ei: 0.6 }); hk.position.set(-5.9, 0, -2.4); hk.visible = false; X.g.add(hk); X.tag(hk, "Халдагч: станцын LAN-д холбогдсон төхөөрөмж (хуурамч GOOSE)");
  const B = board(X, 4.0, 2.4, { px: 900, y: 2.3, bg: "#0b1220" }); X.add(B.g, 5.6, 0, -2.95); B.g.rotation.y = -0.2;
  const lblF = X.label("", [0, 3.4, 0.2]);
  function place() {
    const d = dl(), x = xA(d), inv = X.p.dtype === "inv"; derG.position.set(x, 0, zAf - 1.3); gen.visible = !inv && +X.p.dsz > 0; invG.visible = inv && +X.p.dsz > 0; derLink.visible = +X.p.dsz > 0; derLink.scale.z = 1.1; derLink.position.set(0, 0.5, 0.75);
    latG.position.set(xA(Math.min(9.5, d + 0.5)), 0, zAf);
    const fnPos = { far: [xA(10), PH, zAf], lat: [xA(Math.min(9.5, d + 0.5)), 1.62, zAf - 1.8], b: [xA(0.5), PH, zBf], near: [xA(0.5), PH, zAf] }[X.p.fl]; spark.position.set(...fnPos);
    const path = X.p.fl === "b" ? [[-6.55, 1.35, zBf], [xA(0), PH, zBf], fnPos] : [[-6.55, 1.35, zAf], [xA(0), PH, zAf], [xA(X.p.fl === "near" ? 0.5 : Math.min(d + 0.5, 10)), PH, zAf], fnPos];
    fl.path(path); flD.path(X.p.fl === "b" ? [[x, 0.8, zAf - 1.3], [x, PH, zAf], [xA(0), PH, zAf], [-6.55, 1.35, zAf], [-6.55, 1.35, zBf], fnPos] : [[x, 0.8, zAf - 1.3], [x, PH, zAf], fnPos]);
  }
  function drawTCC() {
    const st = settings(), r = res ? res.r : null, xs = []; for (let e = 1.7; e <= 4.3; e += 0.02) xs.push(10 ** e);
    const cur = (f) => xs.map((I) => [I, f(I)]).filter((p) => Number.isFinite(p[1]) && p[1] < 200);
    B.scr.set((c, W, H) => {
      panel(c, 6, 6, W - 12, H - 12, `Хамгаалалтын TCC — бүлэг ${st.g}${st.dir ? " + 67" : ""}${st.uv ? " + U<" : ""}`);
      const S = [{ pts: cur((I) => iecSI(I, st.Is, st.tms)), c: "#22d3ee", w: 3 }, { pts: cur((I) => iecSI(I, 400, 0.4)), c: "#a78bfa", w: 2 }, { pts: cur(rcFast), c: "#4ade80", w: 3 }, { pts: cur(rcSlow), c: "#4ade80", w: 2, dash: [6, 5] }, { pts: cur(fzMelt), c: "#fbbf24", w: 3 }, { pts: cur(fzClear), c: "#fbbf24", w: 2, dash: [6, 5] }];
      const mk = r ? [["RA", r.Ira, "#22d3ee"], ["R", r.Ir, "#4ade80"], X.p.fl === "lat" ? ["F", r.Ifz, "#fbbf24"] : null, X.p.fl === "b" ? ["RB", r.Irb, "#a78bfa"] : null].filter(Boolean) : [];
      gplot(c, 10, 34, W * 0.72, H - 42, S, { logx: true, logy: true, xr: [50, 20000], yr: [0.01, 100], xt: [100, 1000, 10000], yt: [0.01, 0.1, 1, 10, 100], fs: 15, dark: true, xl: "I, А", yl: "t, с",
        over: (sx, sy, X0, Y0, pw, ph) => mk.forEach(([n, I, col]) => { if (I < 50) return; c.strokeStyle = col; c.lineWidth = 2; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(sx(I), Y0); c.lineTo(sx(I), Y0 + ph); c.stroke(); c.setLineDash([]); txt(c, n, sx(I) + 3, Y0 + 14, { f: F(15, 800), c: col }); }) });
      const x0 = W * 0.75; [["RA (51/67)", "#22d3ee"], ["RB (51)", "#a78bfa"], ["R түргэн/удаан", "#4ade80"], ["65K хайлах/таслах", "#fbbf24"]].forEach(([n, col], i) => txt(c, n, x0, 52 + i * 28, { f: F(16, 800), c: col }));
      if (r) { txt(c, `I_RA ${nf(r.Ira, 0)} А`, x0, 180, { f: F(17, 700), c: "#e2e8f0" }); txt(c, `I_R ${nf(r.Ir, 0)} А`, x0, 204, { f: F(17, 700), c: "#e2e8f0" }); txt(c, `I_DER ${nf(r.Ider, 0)} А`, x0, 228, { f: F(17, 700), c: "#e2e8f0" }); txt(c, `U_J ${nf(r.Uj, 2)} pu`, x0, 252, { f: F(17, 700), c: "#e2e8f0" }); }
      if (attack) txt(c, attack.ok ? "⚠ хуурамч GOOSE → RA нээгдэв" : "✓ GOOSE MAC буруу — татгалзав", 20, H - 20, { f: F(18, 800), c: attack.ok ? "#f87171" : "#4ade80" });
    });
  }
  function setChart() {
    if (cview === "sweep" && sweep) { const st = settings(); X.chartCfg({ x: "DER-ийн чадал, МВт", y: "Гүйдэл, А", type: "line", series: [{ n: "I_RA (дэд станц)", c: "#0891b2" }, { n: "I_R (реклоузер)", c: "#16a34a" }, { n: "I_гал хамгаалагч", c: "#f59e0b" }, { n: "I_DER", c: "#7c3aed" }], xr: [0, 10], yr: null, lines: [{ y: st.Is, n: `RA I_s = ${st.Is} А`, c: "#0891b2" }, { y: 200, n: "R I_s = 200 А", c: "#16a34a" }] });
      X.plotSet(0, sweep.map((p) => [p.s, p.ra])); X.plotSet(1, sweep.map((p) => [p.s, p.r])); X.plotSet(2, sweep.map((p) => [p.s, p.fz])); X.plotSet(3, sweep.map((p) => [p.s, p.der])); }
    else { const r = (res || evaluate()).r, st = settings(); X.chartCfg({ x: "Төхөөрөмж", y: "Гүйдэл, А", type: "bar", series: [], lines: [{ y: st.Is, n: `RA I_s ${st.Is} А`, c: "#0891b2" }, { y: 200, n: "R I_s", c: "#16a34a" }] });
      X.bars([["RA", +r.Ira.toFixed(0), "#0891b2"], ["RB", +r.Irb.toFixed(0), "#7c3aed"], ["R", +r.Ir.toFixed(0), "#16a34a"], ["Fuse", +r.Ifz.toFixed(0), "#f59e0b"], ["DER", +r.Ider.toFixed(0), "#dc2626"]]); }
  }
  function doFault() {
    const e = evaluate(); trip = {}; simT = 0; seqQ = []; spT = 4;
    const first = e.dev[0]; if (first) { const k = first[0].startsWith("RA") ? "RA" : first[0].startsWith("RB") ? "RB" : first[0].startsWith("R ") ? "R" : first[0].startsWith("Гал") ? "F" : "DER"; seqQ.push({ t: Math.min(3, first[1] * 3 + 0.3), k }); }
    if (X.p.fl === "b" && e.bad) seqQ.push({ t: Math.min(3.5, e.tRB * 3 + 0.3), k: "RB" });
    X.row([PR_FL[X.p.fl].split(" (")[0].split(",")[0], `${X.p.dtype === "inv" ? "Инв." : "Синхр."} ${X.p.dsz} МВт @ ${dl()} км${X.p.island ? " (арал)" : ""}`, `${e.st.g}${e.st.dir ? "+67" : ""}`, nf(e.r.Ira, 0), nf(e.r.Ir, 0), nf(X.p.fl === "b" ? e.r.Irb : e.r.Ifz, 0), first ? `${first[0].split(" (")[0]} ${nf(first[1], 3)} с` : "—", e.bad ? "АЛДААТАЙ" : "Зөв", e.verdict]);
    X.note(e.verdict, e.bad); cview = "bar";
    X.step(X.p.fl === "far" ? 1 : X.p.fl === "b" ? 2 : X.p.fl === "lat" ? 3 : 0); if (X.p.island) X.step(5); if (X.p.rmode !== "g1") X.step(4);
  }
  const I = {
    title: "Тархмал эх үүсвэртэй сүлжээний хамгаалалт: blinding, хуурамч ажиллагаа, гал хамгаалагч–реклоузерын уялдаа, 67, дасан зохицох тохиргоо, кибер халдлага",
    goal: "10 кВ-ын радиаль фидерт <b>синхрон генератор</b> эсвэл <b>инвертерт</b> DER-ийг холбож зангилааны тэгшитгэлээр (Y·V = I) богино залгааны гүйдлийн тархалтыг тооцоолох; дэд станцын релег «<b>сохлох</b>» (blinding), хөрш фидерийн гэмтэлд <b>хуурамч ажиллагаа</b> (sympathetic tripping), гал хамгаалагч–реклоузерын <b>fuse saving</b> алдагдахыг TCC муруйгаар шинжлэх; <b>чиглэлт хамгаалалт (67)</b> ба <b>дасан зохицох тохиргооны бүлэг</b>-ээр засах; арлын горимд инвертерийн хязгаарлагдмал (1.1–1.5·I<sub>н</sub>) гүйдлийн нөлөө, <b>хуурамч GOOSE</b> халдлагыг үнэлэх.",
    kit: ["35/10 кВ дэд станц (S_k 250 МВА), фидер A 10 км, фидер B (AC-95: 0.31 + j0.35 Ом/км)", "Тоон реле RA, RB (IEC 60255-151 SI муруй, 67, 3 тохиргооны бүлэг, IEC 61850)", "Реклоузер R (түргэн/удаан муруй), салааны гал хамгаалагч 65K", "DER: синхрон генератор (X''d 0.15) эсвэл PV инвертер (1.2·I_н)", "TCC шинжилгээний программ"],
    theory: "<p><b>Зангилааны арга:</b> Y·V = I, эх үүсвэр — E/Z (Нортон), инвертер — хязгаарлагдмал гүйдлийн эх үүсвэр k·I<sub>н</sub> (k = 1.1–1.5), гэмтэл — Y<sub>f</sub> = 1/R<sub>f</sub>. Салбарын гүйдэл I<sub>ab</sub> = (V<sub>a</sub> − V<sub>b</sub>)/Z<sub>ab</sub>. Ачааллын гүйдлийг тооцохгүй (суперпозиц).</p>" +
      "<p><b>IEC 60255-151 SI:</b> t = TMS·0.14/((I/I<sub>s</sub>)<sup>0.02</sup> − 1). <b>Blinding:</b> гэмтэл DER-ийн цаана бол DER хүчдэлийг өргөж сүлжээний хувь нэмрийг бууруулна — I<sub>реле</sub> < I<sub>s</sub>. <b>Sympathetic tripping:</b> хөрш фидерийн гэмтэлд DER урвуу гүйдлээр тэжээж, чиглэлгүй реле эрүүл фидерийг тасална → 67 (чиглэлт) шийднэ. <b>Fuse saving:</b> t<sub>R,түргэн</sub>(I<sub>R</sub>) < 0.75·t<sub>хайлах</sub>(I<sub>F</sub>); DER R-ийн доод талд бол I<sub>F</sub> = I<sub>R</sub> + I<sub>DER</sub> > I<sub>R</sub> → уялдаа алдагдана.</p>" +
      "<p><b>Дасан зохицох хамгаалалт:</b> DER-ийн төлөв, PCC-ийн таслуураар (GOOSE) тохиргооны бүлгийг солино: 1 — DER-гүй, 2 — DER-тэй (бага I<sub>s</sub>), 3 — арлын (маш бага I<sub>s</sub> + хүчдэлийн хяналт). Арлын горимд инвертерт сүлжээнд <b>БЗ гүйдэл ачааллын гүйдэлтэй ойролцоо</b> тул их гүйдлийн хамгаалалт ажиллахгүй — U<, 21, 87L хэрэгтэй. <b>Кибер:</b> GOOSE-д нэвтрэлт баталгаажуулалтгүй бол хуурамч trip/блок илгээж болно → IEC 62351-6 HMAC.</p>",
    safety: "Релейн тохиргоог солихоос өмнө хамгаалалтын туршилтын блокоор гаралтыг тусгаарлана; DER-тэй шугамд ажиллахдаа хоёр талаас тасалж газардуулна (урвуу тэжээл). Хамгаалалтын тохиргооны бүлгийг алсаас солих эрхийг RBAC-аар (IEC 62351-8) хязгаарлана.",
    steps: ["DER-гүй үед фидерийн төгсгөлийн гэмтэлд RA, R-ийн ажиллагааг шалгана", "DER (синхрон, 5 МВт)-ийг 6 км-т холбож R_f-ийг нэмэн blinding-ийг илрүүлнэ («DER-ийн чадлаар скан»)", "Бүлэг 2 (бага тохиргоо)-оор хөрш фидерийн гэмтэлд хуурамч ажиллагааг ажиглана", "Салааны гэмтэлд fuse saving-ийг DER-тэй/DER-гүй шалгана", "67 чиглэлт ба дасан зохицох горимоор засаж дахин туршина", "Арлын горимд инвертерийн хязгаарлагдмал гүйдлийн нөлөөг үнэлнэ", "Хуурамч GOOSE халдлагыг MAC-гүй/MAC-тай туршина"],
    params: [
      { k: "dtype", n: "DER-ийн төрөл", opts: [["sync", "Синхрон генератор"], ["inv", "Инвертер (PV, 1.2·I_н)"]], v: "sync" },
      { k: "dsz", n: "DER-ийн чадал", u: "МВт", min: 0, max: 10, step: 0.5, v: 5 },
      { k: "dloc", n: "DER-ийн байршил", u: "км", min: 1.5, max: 9, step: 0.5, v: 6 },
      { k: "fl", n: "Гэмтлийн байршил", opts: Object.entries(PR_FL), v: "far" },
      { k: "rf", n: "Гэмтлийн эсэргүүцэл R_f", u: "Ом", min: 0, max: 30, step: 0.5, v: 4 },
      { k: "rmode", n: "Релейн горим", opts: Object.entries(PR_RM), v: "g1" },
      { k: "island", n: "Арлын горим (дэд станц тасарсан)", bool: true, v: false },
      { k: "sec", n: "GOOSE нэвтрэлт (IEC 62351-6)", bool: true, v: false },
    ],
    actions: [{ k: "fault", n: "Гэмтэл оруулах", icon: "bolt", pri: true }, { k: "sweep", n: "DER-ийн чадлаар скан", icon: "search" }, { k: "coord", n: "Уялдааны шалгалт (бүх байршил)", icon: "check" }, { k: "attack", n: "Хуурамч GOOSE", icon: "x" }, { k: "clear", n: "Сэргээх", icon: "reset" }],
    chart: { x: "Төхөөрөмж", y: "Гүйдэл, А", type: "bar", series: [] },
    cols: ["Гэмтэл", "DER", "Бүлэг", "I_RA, А", "I_R, А", "I_F / I_RB, А", "Эхэлж ажилласан", "Дүгнэлт", "Тайлбар"],
    view: { pos: [-1.0, 8.2, 15.8], target: [-1.0, 1.2, -0.6] },
    reset() { res = null; sweep = null; attack = null; trip = {}; seqQ = []; spT = 0; cview = "bar"; X.result(null); place(); evaluate(); setChart(); dirty = true; },
    onParam(k) { if (k === "dsz" || k === "dloc" || k === "dtype") sweep = null; if (cview === "sweep" && !sweep) cview = "bar"; place(); evaluate(); setChart(); dirty = true; },
    onAction(k) {
      if (k === "fault") doFault();
      else if (k === "sweep") { doSweep(); X.step(1); }
      else if (k === "coord") { const fl0 = X.p.fl, out = []; Object.keys(PR_FL).forEach((f) => { X.p.fl = f; const e = evaluate(); out.push(`<b>${PR_FL[f]}:</b> ${e.verdict}`); }); X.p.fl = fl0; evaluate();
        X.result(`<b>Уялдааны шалгалт</b> (${PR_RM[X.p.rmode]}, DER ${X.p.dsz} МВт ${X.p.dtype === "inv" ? "инвертер" : "синхрон"} @ ${dl()} км, R_f ${X.p.rf} Ом${X.p.island ? ", арлын горим" : ""}):<br>${out.join("<br>")}`); X.step(4); }
      else if (k === "attack") { const ok = !X.p.sec; attack = { ok, t: 0 }; if (ok) trip.RA = true; X.row(["Хуурамч GOOSE", "—", "—", "—", "—", "—", ok ? "RA таслуур" : "—", ok ? "АЛДААТАЙ" : "Татгалзав", ok ? "Халдагч XCBR trip GOOSE илгээв — фидер A тасарлаа" : "HMAC буруу — IED хаяв, NSM дохиолол"]); X.note(ok ? "Хуурамч GOOSE: нэвтрэлтгүй тул RA-ийн таслуур нээгдэж 10 км фидер тасарлаа!" : "IEC 62351-6: MAC буруу — фрейм хаягдав.", ok); X.step(6); }
      else if (k === "clear") { trip = {}; attack = null; seqQ = []; spT = 0; }
      setChart(); dirty = true;
    },
    tick(dt, t) {
      simT += dt; if (spT > 0) spT -= dt; seqQ = seqQ.filter((e) => { if (simT >= e.t) { trip[e.k] = true; if (e.k !== "DER") spT = Math.min(spT, 0.2); dirty = true; return false; } return true; });
      if (attack) attack.t += dt;
      const on = spT > 0 && res; spark.visible = !!on && Math.sin(t * 40) > -0.3; spark.scale.setScalar(1 + 0.3 * Math.sin(t * 25));
      fl.set(!!on && !X.p.island, 1.5, 14); flD.set(!!on && +X.p.dsz > 0, 1.2, 10); fl.tick(dt); flD.tick(dt); hk.visible = !!attack && attack.t < 6;
      if (gB(dt) || dirty) { dirty = false; bayL.RA.set(true, trip.RA ? "#22c55e" : "#ef4444"); bayL.RB.set(true, trip.RB ? "#22c55e" : "#ef4444"); rcL.set(true, trip.R ? "#22c55e" : "#ef4444"); fzL.set(!!trip.F);
        const e = res; setL(lblF, e ? `${PR_FL[X.p.fl].split(" (")[0]}: ${e.verdict.slice(0, 90)}` : ""); drawTCC(); }
    },
    read() {
      const e = res || evaluate(), r = e.r, st = e.st;
      return [["Тохиргооны бүлэг", `${st.g}: I_s ${st.Is} А, TMS ${st.tms}${st.dir ? ", 67" : ""}${st.uv ? ", U<" : ""}`], ["I_RA (дэд станц)", `${nf(r.Ira, 0)} А ${r.fwdA ? "→ урагш" : "← урвуу"}`], ["I_RB", nf(r.Irb, 0), "А"], ["I_R (реклоузер)", nf(r.Ir, 0), "А"], ["I_гал хамгаалагч", nf(r.Ifz, 0), "А"],
        ["I_DER", `${nf(r.Ider, 0)} А (${r.In ? nf(r.Ider / r.In, 2) : "—"}·I_н)`], ["U шин / U_DER", `${nf(r.Ub, 2)} / ${nf(r.Uj, 2)} pu`], ["t_RA / t_RB", `${Number.isFinite(e.tRA) ? nf(e.tRA, 3) : "∞"} / ${Number.isFinite(e.tRB) ? nf(e.tRB, 3) : "∞"} с`], ["t_R түргэн / t_F", `${Number.isFinite(e.tR) ? nf(e.tR, 3) : "∞"} / ${Number.isFinite(e.tFz) ? nf(e.tFz, 3) : "∞"} с`],
        ["Эхэлж ажиллах", e.dev[0] ? `${e.dev[0][0].split(" (")[0]} (${nf(e.dev[0][1], 3)} с)` : "— (илрэхгүй)"], ["Дүгнэлт", e.bad ? "АЛДААТАЙ" : "Зөв"], ["GOOSE", X.p.sec ? "HMAC-тай" : "нэвтрэлтгүй"]];
    },
    busy: () => spT > 0 || seqQ.length > 0,
    snap: () => ({ trip, cview, att: attack ? attack.ok : null }),
    load(s) { if (!s) return; trip = s.trip || {}; cview = s.cview === "sweep" ? "bar" : "bar"; attack = s.att == null ? null : { ok: !!s.att, t: 9 }; place(); evaluate(); setChart(); dirty = true; },
  };
  shadow(sub);
  return I;
};

/* ======================================================================
   twin — сүлжээний дижитал ихэр: SCADA/PMU/тоолуур → WLS төлөв үнэлгээ, χ², нормчилсон үлдэгдэл, гажиг, what-if
   ====================================================================== */
// 7 шинтэй 10 кВ-ын цагираган сүлжээ (pu, S_б = 10 МВА): [i, j, R, X, S_зөвш]
const TW_L = [[0, 1, 0.02, 0.04, 1.1], [0, 2, 0.03, 0.06, 0.9], [1, 2, 0.04, 0.07, 0.5], [1, 3, 0.03, 0.06, 0.55], [2, 4, 0.03, 0.05, 0.5], [3, 4, 0.05, 0.08, 0.4], [3, 5, 0.04, 0.06, 0.4], [4, 6, 0.04, 0.07, 0.4], [5, 6, 0.06, 0.09, 0.3]];
const TW_LD = [[0, 0], [0.3, 0.1], [0.25, 0.08], [0.2, 0.07], [0.28, 0.09], [0.15, 0.05], [0.18, 0.06]];
const TW_XY = [[0, 0], [1.6, -1.1], [1.6, 1.0], [3.2, -1.4], [3.2, 0.8], [4.8, -1.0], [4.8, 1.2]];
const TW_WI = { o01: "Шугам 1–2 тасрах", o13: "Шугам 2–4 тасрах", o34: "Шугам 4–5 тасрах", o02: "Шугам 1–3 тасрах", l4: "5-р шинд ачаалал +40 %" };
const TW_BAD = { none: "Байхгүй", flow: "Урсгалын хэмжилтийн их алдаа (2–4, +0.25 pu)", bias: "Тоолуурын CT-ийн буруу коэфф. (5-р шин ×1.6)", stuck: "Хөлдсөн хүчдэлийн хэмжилт (6-р шин)", gps: "PMU-ийн GPS хуурамчлал (7-р шин, +3°)" };
ME.twin = (X) => {
  const N = 7, slackV = 1.03;
  let seed = 1, Z = null, est = null, phys = null, wi = null, over = false, dirty = true, flagged = [], removed = new Set(), hist = [];
  const gB = gate(4);
  function ybus(out = null) { const Y = Array.from({ length: N }, () => Array.from({ length: N }, () => [0, 0])); TW_L.forEach((l, k) => { if (out === k) return; const y = cdiv(C(1), C(l[2], l[3])); Y[l[0]][l[0]] = cadd(Y[l[0]][l[0]], y); Y[l[1]][l[1]] = cadd(Y[l[1]][l[1]], y); Y[l[0]][l[1]] = csub(Y[l[0]][l[1]], y); Y[l[1]][l[0]] = csub(Y[l[1]][l[0]], y); }); return Y; }
  const Vc = (Vm, Va) => Vm.map((m, i) => cpol(m, Va[i]));
  function inj(Y, V) { return V.map((vi, i) => { let s = [0, 0]; for (let k = 0; k < N; k++) s = cadd(s, cmul(Y[i][k], V[k])); return cmul(vi, cconj(s)); }); }
  function flowS(V, k, rev) { const l = TW_L[k], a = rev ? l[1] : l[0], b = rev ? l[0] : l[1], y = cdiv(C(1), C(l[2], l[3])); return cmul(V[a], cconj(cmul(csub(V[a], V[b]), y))); }
  // Ньютон–Рафсон (тоон Якоби): тодорхой P, Q (үйлдвэрлэл +) → Vm, Va
  function nr(Psp, Qsp, out = null) {
    const Y = ybus(out); let Vm = new Array(N).fill(1), Va = new Array(N).fill(0); Vm[0] = slackV;
    const mis = (vm, va) => { const S = inj(Y, Vc(vm, va)), f = []; for (let i = 1; i < N; i++) f.push(S[i][0] - Psp[i]); for (let i = 1; i < N; i++) f.push(S[i][1] - Qsp[i]); return f; };
    for (let it = 0; it < 20; it++) {
      const f = mis(Vm, Va); if (Math.max(...f.map(Math.abs)) < 1e-9) break;
      const J = [], h = 1e-7; for (let c = 0; c < 2 * (N - 1); c++) { const vm = Vm.slice(), va = Va.slice(); if (c < N - 1) va[c + 1] += h; else vm[c - N + 2] += h; const f2 = mis(vm, va); J.push(f2.map((v, r) => (v - f[r]) / h)); }
      const Jt = f.map((_, r) => J.map((col) => col[r])), dx = gsolve(Jt, f.map((v) => -v)); if (!dx) return null;
      for (let c = 0; c < N - 1; c++) Va[c + 1] += dx[c]; for (let c = 0; c < N - 1; c++) Vm[c + 1] += dx[N - 1 + c];
    }
    const V = Vc(Vm, Va), S = inj(Y, V); return { Vm, Va, V, S, out, fl: TW_L.map((l, k) => (k === out ? [0, 0] : flowS(V, k))) };
  }
  const loads = (o = {}) => { const lf = +X.p.load / 100; return TW_LD.map(([p, q], i) => { let k = lf * (i === 6 && over ? 1.8 : 1) * (i === 4 && o.l4 ? 1.4 : 1); return [-p * k, -q * k]; }); };
  function physical(o = {}) { const L = loads(o); return nr(L.map((x) => x[0]), L.map((x) => x[1]), o.out ?? null); }
  // хэмжилтийн багц: {t: V|A|P|Q|Pf|Qf, i, k, σ, нэр}
  function measSet() {
    const m = [], ns = +X.p.noise; const add = (t, i, s, n) => m.push({ t, i, s: s * ns, n });
    add("V", 0, 0.004, "U1 (SCADA)"); [0, 1, 3, 4].forEach((k) => { add("Pf", k, 0.008, `P ${TW_L[k][0] + 1}–${TW_L[k][1] + 1}`); add("Qf", k, 0.01, `Q ${TW_L[k][0] + 1}–${TW_L[k][1] + 1}`); });
    [3, 5].forEach((i) => add("V", i, 0.005, `U${i + 1} (SCADA)`));
    for (let i = 1; i < N; i++) { add("P", i, 0.02, `P${i + 1} (тоолуур Σ)`); add("Q", i, 0.02, `Q${i + 1} (тоолуур Σ)`); }
    [6, 3, 4].slice(0, +X.p.pmu).forEach((i) => { add("V", i, 0.001, `U${i + 1} (PMU)`); add("A", i, 0.0017, `θ${i + 1} (PMU)`); });
    return m;
  }
  function hval(z, Vm, Va, Y) { if (z.t === "V") return Vm[z.i]; if (z.t === "A") return Va[z.i]; const V = Vc(Vm, Va);
    if (z.t === "P" || z.t === "Q") { let s = [0, 0]; for (let k = 0; k < N; k++) s = cadd(s, cmul(Y[z.i][k], V[k])); const S = cmul(V[z.i], cconj(s)); return z.t === "P" ? S[0] : S[1]; }
    const S = flowS(V, z.i); return z.t === "Pf" ? S[0] : S[1]; }
  // SCADA-ийн агшин: үнэн төлөв + шуугиан, дутуу өгөгдөл, муу өгөгдөл
  function scan() {
    phys = physical(); const r = rng(500 + seed), Y = ybus(), all = measSet(); Z = [];
    for (const z of all) { if (z.n !== "U1 (SCADA)" && !z.n.startsWith("P 1") && !z.n.startsWith("Q 1") && r() < +X.p.miss / 100) continue;
      let v = hval(z, phys.Vm, phys.Va, Y) + z.s * r.g(); const b = X.p.bad;
      if (b === "flow" && z.t === "Pf" && z.i === 3) v += 0.25; if (b === "bias" && z.t === "P" && z.i === 4) v *= 1.6; if (b === "stuck" && z.t === "V" && z.i === 5) v = 1.045; if (b === "gps" && z.t === "A" && z.i === 6) v += 3 * Math.PI / 180;
      Z.push(Object.assign({}, z, { v, bad: (b === "flow" && z.t === "Pf" && z.i === 3) || (b === "bias" && z.t === "P" && z.i === 4) || (b === "stuck" && z.t === "V" && z.i === 5) || (b === "gps" && z.t === "A" && z.i === 6) })); }
    removed = new Set(); flagged = []; est = null; dirty = true;
  }
  // WLS: min J = Σ (z − h(x))²/σ², Гаусс–Ньютон; G = HᵀWH; Ω = R − H G⁻¹ Hᵀ → r_N
  function wls() {
    const Y = ybus(); let zs = Z.filter((z, k) => !removed.has(k)), pseudo = 0;
    const nst = 2 * N - 1; let Vm = new Array(N).fill(1), Va = new Array(N).fill(0);
    const run = (zz) => { Vm = new Array(N).fill(1); Va = new Array(N).fill(0); let G = null, H = null, it = 0;
      for (; it < 20; it++) {
        const h0 = zz.map((z) => hval(z, Vm, Va, Y)), r = zz.map((z, k) => z.v - h0[k]); H = zz.map(() => new Array(nst).fill(0)); const d = 1e-7;
        for (let c = 0; c < nst; c++) { const vm = Vm.slice(), va = Va.slice(); if (c < N - 1) va[c + 1] += d; else vm[c - N + 1] += d; zz.forEach((z, k) => (H[k][c] = (hval(z, vm, va, Y) - h0[k]) / d)); }
        G = Array.from({ length: nst }, () => new Array(nst).fill(0)); const b = new Array(nst).fill(0);
        zz.forEach((z, k) => { const w = 1 / (z.s * z.s); for (let a = 0; a < nst; a++) { if (!H[k][a]) continue; b[a] += H[k][a] * w * r[k]; for (let c = 0; c < nst; c++) G[a][c] += H[k][a] * w * H[k][c]; } });
        const dx = gsolve(G, b); if (!dx) return null; for (let c = 0; c < N - 1; c++) Va[c + 1] += dx[c]; for (let c = 0; c < N; c++) Vm[c] += dx[N - 1 + c];
        if (Math.max(...dx.map(Math.abs)) < 1e-7) break; }
      return { G, H, it }; };
    let o = run(zs);
    if (!o) { // ажиглагдахгүй → псевдо хэмжилт (ачааллын таамаглал, σ = 0.1)
      for (let i = 1; i < N; i++) ["P", "Q"].forEach((t) => { if (!zs.some((z) => z.t === t && z.i === i)) { zs.push({ t, i, s: 0.1, n: `${t}${i + 1} (псевдо)`, v: TW_LD[i][t === "P" ? 0 : 1] * -1 * +X.p.load / 100, pseudo: true }); pseudo++; } });
      o = run(zs); if (!o) return null; }
    const h = zs.map((z) => hval(z, Vm, Va, Y)), r = zs.map((z, k) => z.v - h[k]), J = zs.reduce((s, z, k) => s + (r[k] / z.s) ** 2, 0), dof = Math.max(1, zs.length - nst);
    const chi = dof * Math.pow(1 - 2 / (9 * dof) + 2.326 * Math.sqrt(2 / (9 * dof)), 3);
    const Gi = []; for (let c = 0; c < nst; c++) { const e = new Array(nst).fill(0); e[c] = 1; Gi.push(gsolve(o.G, e) || e); }
    const rN = zs.map((z, k) => { const hk = o.H[k]; let q = 0; for (let a = 0; a < nst; a++) { if (!hk[a]) continue; for (let c = 0; c < nst; c++) q += hk[a] * Gi[c][a] * hk[c]; } const om = Math.max(1e-12, z.s * z.s - q); return Math.abs(r[k]) / Math.sqrt(om); });
    const V = Vc(Vm, Va), fl = TW_L.map((l, k) => flowS(V, k)), S = inj(Y, V);
    const ph = phys || physical(), rmseV = Math.sqrt(Vm.reduce((s, v, i) => s + (v - ph.Vm[i]) ** 2, 0) / N), rmseA = Math.sqrt(Va.reduce((s, v, i) => s + (v - ph.Va[i]) ** 2, 0) / N) * 180 / Math.PI;
    const ovl = TW_L.map((l, k) => [k, cabs(fl[k]) / l[4]]).filter(([, x]) => x > 1);
    est = { Vm, Va, V, fl, S, zs, r, rN, J, chi, dof, m: zs.length, n: nst, it: o.it, rmseV, rmseA, pseudo, ovl, bad: J > chi }; dirty = true; return est;
  }
  function lnr(thr) {
    const out = []; for (let k = 0; k < 6; k++) { const e = wls(); if (!e) break; let mx = -1, mi = -1; e.rN.forEach((v, i) => { if (!e.zs[i].pseudo && v > mx) { mx = v; mi = i; } });
      if (mx < thr) break; const z = e.zs[mi], gi = Z.indexOf(z); removed.add(gi); flagged.push(z.n); out.push(`${z.n} (r_N = ${nf(mx, 1)}${z.bad ? ", үнэхээр муу" : ", худал дохиолол"})`); }
    wls(); return out;
  }
  function whatIf() {
    if (!est) wls(); const o = X.p.wif, out = o.startsWith("o") ? { o01: 0, o13: 3, o34: 5, o02: 1 }[o] : null, l4 = o === "l4";
    const Ps = est.S.map((s) => s[0]), Qs = est.S.map((s) => s[1]); if (l4) { Ps[4] *= 1.4; Qs[4] *= 1.4; }
    const tw = nr(Ps, Qs, out), ph = physical({ out, l4 });
    if (!tw || !ph) { X.note("Ачааллын урсгал нийлсэнгүй (сүлжээ задарсан?)", true); return; }
    const ld = (r) => TW_L.map((l, k) => cabs(r.fl[k]) / l[4]);
    wi = { tw: ld(tw), ph: ld(ph), base: TW_L.map((l, k) => cabs(est.fl[k]) / l[4]), out, vmin: Math.min(...tw.Vm), vminP: Math.min(...ph.Vm), name: TW_WI[o] };
    const err = Math.max(...wi.tw.map((v, k) => Math.abs(v - wi.ph[k]))) * 100, ov = wi.tw.map((v, k) => [k, v]).filter(([, v]) => v > 1);
    X.row(["What-if: " + TW_WI[o], "—", "—", "—", "—", nf(Math.abs(wi.vmin - wi.vminP), 4), ov.length ? "Хэт ачаалал: " + ov.map(([k, v]) => `${TW_L[k][0] + 1}–${TW_L[k][1] + 1} (${nf(v * 100, 0)} %)`).join(", ") : "Хязгаарт", `ихрийн алдаа ≤ ${nf(err, 1)} %-ийн ачаалал`]);
    X.note(`What-if (${TW_WI[o]}): ихэр ${ov.length ? ov.length + " шугамын хэт ачаалал" : "хязгаар зөрчихгүй"} гэж урьдчилав; U_min ${nf(wi.vmin, 3)} pu (бодит ${nf(wi.vminP, 3)}); ачааллын хамгийн их зөрүү ${nf(err, 1)} %.`, ov.length > 0);
  }

  /* ---------------- 3D: бодит сүлжээ ↔ ихэр ---------------- */
  const ground = X.box(16, 0.05, 7, "#94a3b8", { r: 0.95 }); X.add(ground, 0, -0.045, 0);
  const PX = (i) => -7.3 + TW_XY[i][0] * 1.15, PZ = (i) => TW_XY[i][1] * 1.2 + 0.4, TX = (i) => 1.2 + TW_XY[i][0] * 1.15, TY = 1.2;
  const busP = TW_XY.map((_, i) => { const k = kiosk(X, { label: `Шин ${i + 1}`, w: 0.7, h: 0.6, d: 0.5 }); k.position.set(PX(i), 0, PZ(i)); X.g.add(k); X.tag(k, `Шин ${i + 1}: ${i ? `ачаалал ${TW_LD[i][0] * 10} МВт` : "дэд станц (slack, 1.03 pu)"}`); return k; });
  TW_L.forEach((l) => { const a = l[0], b = l[1]; X.g.add(sagw(X, [PX(a), 0.65, PZ(a)], [PX(b), 0.65, PZ(b)], "#1f2937", 0.06, 0.02)); });
  const pmuA = [6, 3, 4].map((i) => { const a = X.cyl(0.015, 0.015, 0.5, "#e5e7eb"); a.position.set(PX(i) + 0.3, 0.6, PZ(i)); X.g.add(a); const d = X.sphere(0.06, "#f8fafc"); d.position.set(PX(i) + 0.3, 1.1, PZ(i)); X.g.add(d); X.tag(a, `PMU (GPS синхрон, 50 кадр/с) — шин ${i + 1}`); return [a, d]; });
  // ихэр — тунгалаг тавцан дээрх голограмм
  const plat = X.box(6.6, 0.06, 4.4, own(X, "#0e7490", { op: 0.25 })); X.add(plat, 4.0, 0.9, 0.3);
  const holoM = basic(X, { c: "#22d3ee", op: 0.85, add: true });
  const busT = TW_XY.map((_, i) => { const m = new T.Mesh(new T.SphereGeometry(0.17, 18, 12), basic(X, { c: "#22d3ee", op: 0.95 })); m.position.set(TX(i), TY, PZ(i)); X.g.add(m); X.tag(m, `Ихэр — шин ${i + 1}: үнэлсэн U, θ`); return m; });
  const lgeo = new T.CylinderGeometry(0.03, 0.03, 1, 8); lgeo.translate(0, 0.5, 0); const lineT = TW_L.map((l) => { const m = new T.Mesh(lgeo, basic(X, { c: "#22d3ee", op: 0.85 })); seg(m, TX(l[0]), TY, PZ(l[0]), TX(l[1]), TY, PZ(l[1])); X.g.add(m); return m; });
  const barsT = TW_XY.map((_, i) => { const m = new T.Mesh(new T.BoxGeometry(0.1, 1, 0.1), basic(X, { c: "#f87171", op: 0.9 })); m.position.set(TX(i) + 0.25, TY, PZ(i)); m.scale.y = 0.001; X.g.add(m); return m; });
  // сервер (WLS)
  const rack = cabinet(X, 0.7, 1.9, 0.6, "#1f2937"); X.add(rack, -0.2, 0, -2.4); X.tag(rack, "Төлөв үнэлгээний сервер (WLS, EMS/ADMS)"); const rL = []; for (let k = 0; k < 6; k++) { const l = lamp(X, "#22c55e", 0.025); l.g.position.set(-0.4 + (k % 3) * 0.12, 0.6 + Math.floor(k / 3) * 0.5, -2.08); X.g.add(l.g); rL.push(l); }
  const fIn = [1, 3, 6].map((i, k) => { const f = flow(X, 8, 0.05, "#38bdf8").path([[PX(i), 0.9, PZ(i)], [PX(i) + 1, 2.2, -1.5], [-0.2, 1.7, -2.2]]); X.g.add(f.mesh); return f; });
  const fOut = flow(X, 10, 0.05, "#22d3ee").path([[-0.2, 1.7, -2.2], [1.5, 2.0, -1.4], [TX(0), TY + 0.2, PZ(0)]]); X.g.add(fOut.mesh);
  const B = board(X, 5.2, 1.6, { px: 1100, y: 2.3, legs: false, bg: "#0b1220" }); X.add(B.g, 4.6, 0, -2.9);
  [-1, 1].forEach((s) => { const lg = X.cyl(0.05, 0.05, 2.3, "#64748b", { seg: 10 }); lg.position.set(4.6 + s * 2.4, 0, -2.95); X.g.add(lg); });
  const lblP = X.label("Бодит сүлжээ (SCADA, тоолуур, PMU)", [-3.9, 1.9, -1.6]), lblT = X.label("", [4.6, 2.05, 2.4]);
  function drawB() {
    const e = est; B.scr.set((c, W, H) => {
      panel(c, 6, 6, W - 12, H - 12, "Дижитал ихэр — төлөв үнэлгээ (WLS)");
      if (!e) { txt(c, "«Төлөв үнэлэх» дарна уу", 20, 70, { f: F(24, 700), c: "#94a3b8" }); return; }
      const ln = (s, x, y, col, f = 21) => txt(c, s, x, y, { f: F(f, 800), c: col || "#e2e8f0" });
      ln(`m = ${e.m}, n = ${e.n}, давталт ${e.it}${e.pseudo ? `, псевдо ${e.pseudo}` : ""}`, 20, 58); ln(`J(x̂) = ${nf(e.J, 1)}  χ²(0.99; ${e.dof}) = ${nf(e.chi, 1)}`, 20, 92, e.bad ? "#f87171" : "#4ade80");
      ln(e.bad ? "⚠ МУУ ӨГӨГДӨЛ сэжиглэгдэв" : "✓ χ² тест тэнцсэн", 20, 126, e.bad ? "#f87171" : "#4ade80"); ln(`RMSE: U ${nf(e.rmseV, 4)} pu, θ ${nf(e.rmseA, 3)}°`, 20, 160, "#cbd5e1", 19);
      ln(e.ovl.length ? `⚠ Хэт ачаалал: ${e.ovl.map(([k, v]) => `${TW_L[k][0] + 1}–${TW_L[k][1] + 1} ${nf(v * 100, 0)} %`).join(", ")}` : "Шугамын ачаалал хэвийн", 20, 194, e.ovl.length ? "#fbbf24" : "#94a3b8", 19);
      const x0 = W * 0.52, bw = (W * 0.46) / N; ln("Шин: U (цэнхэр) ба max r_N (улаан)", x0, 58, "#7dd3fc", 18);
      for (let i = 0; i < N; i++) { const v = e.Vm[i], hy = clamp((v - 0.9) / 0.15, 0, 1) * 110, rn = Math.max(0, ...e.zs.map((z, k) => ((z.t === "Pf" || z.t === "Qf") ? TW_L[z.i][0] === i : z.i === i) ? e.rN[k] : 0));
        c.fillStyle = "#38bdf8"; c.fillRect(x0 + i * bw + 6, 200 - hy, bw * 0.35, hy); c.fillStyle = rn > +X.p.thr ? "#ef4444" : "#7f1d1d"; const hr = Math.min(110, rn * 15); c.fillRect(x0 + i * bw + 6 + bw * 0.4, 200 - hr, bw * 0.35, hr);
        txt(c, String(i + 1), x0 + i * bw + bw * 0.4, 216, { f: F(17, 800), c: "#cbd5e1", a: "center" }); }
    });
  }
  function setChart() {
    const gv = X.p.gv, e = est;
    if (gv === "res") { X.chartCfg({ x: "Хэмжилт", y: "r_N", type: "bar", series: [], lines: [{ y: +X.p.thr, n: `босго ${X.p.thr}`, c: "#dc2626" }] });
      X.bars(e ? e.zs.map((z, k) => [z.n.split(" (")[0], +e.rN[k].toFixed(2), z.pseudo ? "#94a3b8" : e.rN[k] > +X.p.thr ? "#dc2626" : "#0891b2"]) : []); }
    else if (gv === "v") { const ph = phys; X.chartCfg({ x: "Шин", y: "U, pu", type: "both", series: [{ n: "Бодит", c: "#0f172a" }, { n: "Ихэр (WLS)", c: "#0891b2" }, { n: "Хэмжилт", c: "#f59e0b", type: "scatter" }], xr: [0.5, 7.5], yr: [0.9, 1.06], lines: [] });
      X.plotSet(0, ph ? ph.Vm.map((v, i) => [i + 1, v]) : []); X.plotSet(1, e ? e.Vm.map((v, i) => [i + 1, v]) : []); X.plotSet(2, Z ? Z.filter((z) => z.t === "V").map((z) => [z.i + 1, z.v]) : []); }
    else if (gv === "flow") { X.chartCfg({ x: "Шугам", y: "Ачаалал, %", type: "bar", series: [], lines: [{ y: 100, n: "100 %", c: "#dc2626" }] });
      X.bars(e ? TW_L.map((l, k) => [`${l[0] + 1}–${l[1] + 1}`, +(cabs(e.fl[k]) / l[4] * 100).toFixed(1), cabs(e.fl[k]) > l[4] ? "#dc2626" : "#0891b2"]) : []); }
    else { X.chartCfg({ x: "Шугам", y: "Ачаалал, %", type: "line", series: [{ n: "Одоо (ихэр)", c: "#94a3b8" }, { n: "What-if: ихэр", c: "#0891b2" }, { n: "What-if: бодит", c: "#dc2626" }], xr: [0.5, 9.5], yr: null, lines: [{ y: 100, n: "100 %", c: "#dc2626" }] });
      if (wi) { X.plotSet(0, wi.base.map((v, k) => [k + 1, v * 100])); X.plotSet(1, wi.tw.map((v, k) => [k + 1, v * 100])); X.plotSet(2, wi.ph.map((v, k) => [k + 1, v * 100])); } }
  }
  function rowEst(tag) { const e = est; if (!e) return; let mx = 0, mi = 0; e.rN.forEach((v, i) => { if (v > mx) { mx = v; mi = i; } });
    X.row([tag, `${e.m} / ${e.n}`, nf(e.J, 1), nf(e.chi, 1), `${nf(mx, 2)} (${e.zs[mi].n})`, nf(e.rmseV, 4), e.ovl.length ? "Хэт ачаалал" : e.bad ? "Муу өгөгдөл" : "—", `σ×${X.p.noise}, PMU ${X.p.pmu}, дутуу ${X.p.miss} %${e.pseudo ? ", псевдо " + e.pseudo : ""}`]); }
  const I = {
    title: "Эрчим хүчний Digital Twin: бодит хугацааны сүлжээний ихэр, WLS төлөв үнэлгээ, муу өгөгдөл ба гажиг илрүүлэх, what-if шинжилгээ",
    goal: "7 шинтэй 10 кВ-ын цагираган сүлжээний SCADA, тоолуур, PMU-ийн <b>шуугиантай, дутуу</b> хэмжилтээс <b>жинлэсэн хамгийн бага квадратын төлөв үнэлгээ (WLS)</b>-гээр ихрийг бодит хугацаанд шинэчлэх; <b>χ² тест</b> ба <b>нормчилсон үлдэгдэл (r<sub>N</sub>)</b>-ээр муу өгөгдөл (тоолуурын гэмтэл, хөлдсөн хэмжилт, GPS хуурамчлал)-ийг илрүүлж хасах; шугамын <b>хэт ачаалал</b>-ыг гажиг болгон илрүүлэх; шугам тасрах, ачаалал нэмэгдэх <b>what-if</b> хувилбарыг ихэр дээр урьдчилан тооцож бодит үр дүнтэй харьцуулах.",
    kit: ["7 шинтэй 10 кВ-ын сүлжээ (9 шугам), SCADA RTU, AMI-ийн нэгтгэсэн тоолуур", "PMU (IEEE C37.118, GPS цаг) 0–3 ширхэг", "EMS/ADMS сервер: WLS, Ньютон–Рафсон ачааллын урсгал", "Дижитал ихрийн 3D дүрслэл"],
    theory: "<p><b>Хэмжилтийн загвар:</b> z = h(x) + e, e ~ N(0, R), x = [θ<sub>2…7</sub>, U<sub>1…7</sub>]. <b>WLS:</b> J(x) = Σ (z<sub>i</sub> − h<sub>i</sub>(x))²/σ<sub>i</sub>²; Гаусс–Ньютон: G·Δx = Hᵀ R⁻¹ (z − h(x)), G = Hᵀ R⁻¹ H (ашигтай байдал — G урвуутай байх = ажиглагдах чадвар; эс бөгөөс псевдо хэмжилт).</p>" +
      "<p><b>Муу өгөгдөл:</b> J(x̂) ~ χ²(m − n) — J > χ²<sub>0.99</sub> бол сэжиг. Үлдэгдлийн ковариац Ω = R − H G⁻¹ Hᵀ, <b>r<sub>N,i</sub> = |r<sub>i</sub>|/√Ω<sub>ii</sub></b>; хамгийн их r<sub>N</sub> > 3 бол тэр хэмжилтийг хасаж дахин үнэлнэ (LNR). Илүүдэл бага хэмжилтийн (critical measurement) алдааг илрүүлэх боломжгүй. PMU — шууд U∠θ (σ<sub>θ</sub> ≈ 0.1°) тул нарийвчлалыг огцом сайжруулна, гэхдээ GPS хуурамчлалд эмзэг.</p>" +
      "<p><b>Ачааллын урсгал:</b> S<sub>i</sub> = U<sub>i</sub>·Σ(Y<sub>ik</sub>U<sub>k</sub>)*, S<sub>ij</sub> = U<sub>i</sub>((U<sub>i</sub> − U<sub>j</sub>)y<sub>ij</sub>)*; Ньютон–Рафсон. <b>What-if</b> — үнэлсэн тарилга дээр топологи/ачааллыг өөрчилж урьдчилан тооцох (N−1 аюулгүй байдал).</p>",
    safety: "Ихрийн what-if үр дүнг бодит сэлгэлтийн өмнө диспетчер баталгаажуулна. Хэмжилтийн өгөгдлийн суваг (IEC 60870-5-104, C37.118)-ийг IEC 62351-ээр хамгаална — хуурамч хэмжилт (false data injection) төлөв үнэлгээг төөрөгдүүлж болно.",
    steps: ["Хэвийн хэмжилтээр төлөв үнэлж J ба χ²-ыг харьцуулна", "Шуугиан ба PMU-ийн тоог өөрчилж U, θ-ийн RMSE-г бүртгэнэ", "Дутуу өгөгдлийг нэмж ажиглагдах чадвар, псевдо хэмжилтийг ажиглана", "Муу өгөгдөл оруулж χ² ба r_N-ээр илрүүлж хасна (LNR)", "7-р шинд ачааллыг өсгөж шугамын хэт ачааллыг ихрээр илрүүлнэ", "What-if: шугам тасрах үеийн ачааллыг урьдчилан тооцож бодит үр дүнтэй харьцуулна"],
    params: [
      { k: "noise", n: "Хэмжилтийн шуугиан (σ × )", min: 0.5, max: 4, step: 0.5, v: 1 },
      { k: "pmu", n: "PMU-ийн тоо", min: 0, max: 3, step: 1, v: 1 },
      { k: "miss", n: "Дутуу өгөгдөл", u: "%", min: 0, max: 60, step: 5, v: 0 },
      { k: "bad", n: "Муу өгөгдөл / халдлага", opts: Object.entries(TW_BAD), v: "none" },
      { k: "load", n: "Сүлжээний ачаалал", u: "%", min: 50, max: 150, step: 5, v: 100 },
      { k: "thr", n: "r_N босго", min: 2, max: 5, step: 0.5, v: 3 },
      { k: "wif", n: "What-if хувилбар", opts: Object.entries(TW_WI), v: "o01" },
      { k: "gv", n: "График", opts: [["res", "Нормчилсон үлдэгдэл r_N"], ["v", "Шины хүчдэл"], ["flow", "Шугамын ачаалал"], ["wi", "What-if"]], v: "res" },
    ],
    actions: [{ k: "scan", n: "SCADA агшин авах", icon: "reset" }, { k: "est", n: "Төлөв үнэлэх (WLS)", icon: "play", pri: true }, { k: "lnr", n: "Муу өгөгдөл хасах (LNR)", icon: "search" }, { k: "over", n: "7-р шинд ачаалал +80 %", icon: "plus" }, { k: "wi", n: "What-if тооцох", icon: "check" }],
    chart: { x: "Хэмжилт", y: "r_N", type: "bar", series: [] },
    cols: ["Үйлдэл", "m / n", "J(x̂)", "χ² босго", "max r_N (хэмжилт)", "RMSE U, pu", "Гажиг", "Тайлбар"],
    view: { pos: [0.3, 8.8, 16.6], target: [0.3, 0.9, -0.2] },
    reset() { seed = 1; over = false; wi = null; X.act("over", { on: false }); scan(); wls(); X.result(null); setChart(); dirty = true; },
    onParam(k) { if (k === "gv" || k === "thr") { setChart(); dirty = true; return; } if (k === "wif") { wi = null; setChart(); return; } scan(); wls(); setChart();
      if (k === "noise" || k === "pmu") X.step(1); if (k === "miss") X.step(2); if (k === "bad" && X.p.bad !== "none") X.step(3); },
    onAction(k) {
      if (k === "scan") { seed++; scan(); wls(); rowEst("Шинэ агшин"); }
      else if (k === "est") { const e = wls(); if (!e) { X.note("Сүлжээ ажиглагдахгүй байна.", true); return; } rowEst("WLS"); X.step(0); if (e.pseudo) X.step(2); if (e.ovl.length) X.step(4);
        X.note(`WLS ${e.it} давталтаар нийлэв: J = ${nf(e.J, 1)} ${e.bad ? ">" : "≤"} χ² = ${nf(e.chi, 1)}; RMSE U ${nf(e.rmseV, 4)} pu, θ ${nf(e.rmseA, 3)}°.`, e.bad); X.setParam("gv", "res"); }
      else if (k === "lnr") { const out = lnr(+X.p.thr); rowEst("LNR дараа"); X.step(3); X.result(out.length ? `<b>LNR (r<sub>N</sub> > ${X.p.thr}):</b> хассан хэмжилт — ${out.join("; ")}. Дахин үнэлсэн J = ${nf(est.J, 1)} (χ² = ${nf(est.chi, 1)}) → ${est.bad ? "сэжиг хэвээр" : "тэнцлээ"}.` : `r<sub>N</sub> > ${X.p.thr} хэмжилт алга — муу өгөгдөл илрээгүй${X.p.bad !== "none" ? " (critical хэмжилт байж болзошгүй)" : ""}.`); }
      else if (k === "over") { over = !over; X.act("over", { on: over }); scan(); wls(); rowEst(over ? "Ачаалал +80 % (7)" : "Ачаалал хэвийн"); if (est.ovl.length) { X.note(`Гажиг: ${est.ovl.map(([k2, v]) => `шугам ${TW_L[k2][0] + 1}–${TW_L[k2][1] + 1} ${nf(v * 100, 0)} %`).join(", ")} — хэт ачаалал!`, true); X.step(4); } X.setParam("gv", "flow"); }
      else if (k === "wi") { whatIf(); X.setParam("gv", "wi"); X.step(5); }
      setChart(); dirty = true;
    },
    tick(dt, t) {
      fIn.forEach((f) => { f.set(true, 2, 8); f.tick(dt); }); fOut.set(!!est, 2, 10); fOut.tick(dt); rL.forEach((l, k) => l.set(Math.sin(t * 5 + k * 1.7) > 0, est && est.bad ? "#ef4444" : "#22c55e"));
      if (gB(dt) || dirty) { dirty = false; const e = est;
        busT.forEach((m, i) => { const v = e ? e.Vm[i] : 1; m.material.color.copy(X.col(vcol(v, 0.95, 1.05))); const rn = e ? Math.max(0, ...e.zs.map((z, k) => (z.t === "Pf" || z.t === "Qf" ? TW_L[z.i][0] === i : z.i === i) ? e.rN[k] : 0)) : 0;
          barsT[i].scale.y = Math.max(0.001, Math.min(1.5, rn * 0.2)); barsT[i].position.y = TY + barsT[i].scale.y / 2; barsT[i].material.color.copy(X.col(rn > +X.p.thr ? "#ef4444" : "#a78bfa")); });
        lineT.forEach((m, k) => { const ld = e ? cabs(e.fl[k]) / TW_L[k][4] : 0; m.material.color.copy(X.col(ld > 1 ? "#ef4444" : ld > 0.8 ? "#f59e0b" : "#22d3ee")); m.scale.x = m.scale.z = 0.7 + ld; });
        pmuA.forEach((p, k) => p.forEach((o) => (o.visible = k < +X.p.pmu)));
        setL(lblT, e ? `Ихэр: J ${nf(e.J, 0)}/${nf(e.chi, 0)} · RMSE U ${nf(e.rmseV * 1000, 1)}·10⁻³ pu${e.ovl.length ? " · ⚠ хэт ачаалал" : ""}${flagged.length ? " · хассан: " + flagged.length : ""}` : "Ихэр: үнэлгээгүй");
        drawB(); }
    },
    read() {
      const e = est, ph = phys;
      return [["Хэмжилт m / төлөв n", e ? `${e.m} / ${e.n} (илүүдэл ${nf(e.m / e.n, 2)})` : "—"], ["J(x̂) / χ²₀.₉₉", e ? `${nf(e.J, 1)} / ${nf(e.chi, 1)}` : "—"], ["Муу өгөгдлийн сэжиг", e ? (e.bad ? "ТИЙМ" : "үгүй") : "—"], ["max r_N", e ? nf(Math.max(...e.rN), 2) : "—"],
        ["RMSE U / θ", e ? `${nf(e.rmseV, 4)} pu / ${nf(e.rmseA, 3)}°` : "—"], ["U_min (ихэр / бодит)", e && ph ? `${nf(Math.min(...e.Vm), 3)} / ${nf(Math.min(...ph.Vm), 3)} pu` : "—"], ["Хэт ачаалалтай шугам", e ? (e.ovl.map(([k, v]) => `${TW_L[k][0] + 1}–${TW_L[k][1] + 1} (${nf(v * 100, 0)} %)`).join(", ") || "—") : "—"],
        ["Псевдо хэмжилт", e ? e.pseudo : "—"], ["Хассан хэмжилт", flagged.join(", ") || "—"], ["Сүлжээний алдагдал", e ? nf(e.S.reduce((s, x) => s + x[0], 0) * 10000, 0) + " кВт" : "—"], ["What-if", wi ? `${wi.name}: max ${nf(Math.max(...wi.tw) * 100, 0)} % (бодит ${nf(Math.max(...wi.ph) * 100, 0)} %)` : "—"]];
    },
    busy: () => false,
    snap: () => ({ seed, over, rem: [...removed] }),
    load(s) { if (!s) return; seed = +s.seed || 1; over = !!s.over; scan(); removed = new Set(Array.isArray(s.rem) ? s.rem : []); wls(); X.act("over", { on: over }); setChart(); dirty = true; },
  };
  busP.forEach(shadow); shadow(rack);
  return I;
};

L.sim("sgrid", (X, mode, sub) => (ME[mode] || ME.arch)(X, sub));
})();
