/* surgalt.mn — лабораторийн хөдөлгүүр «model»: загварчлал ба симуляци (10 горим).
   seq — ДНХ-ийн дараалал (Нидлман–Вунш, GC, ORF, мутаци; :crispr — PAM, гид РНХ, off-target), pop — Лотка–Вольтерра + логистик,
   mendel — Пуннет, χ², nuke — реакторын кинетик (6 бүлэг хоцрогдсон нейтрон), pk — нэг тасалгаат фармакокинетик,
   drift — Райт–Фишер, gcirc — генийн хэлхээ (Хилл, сэлгүүр), climate — энергийн тэнцвэрийн загвар, div — олон янз байдлын индекс,
   grid — 24 цагийн микрогрид (SCADA). Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд.
   Дэлгэц (X.monitor, X.screen, X.overlay)-ийн канвасыг ≤10 Гц-ээр, зөвхөн өөрчлөгдсөн үед шинэчилнэ.
   Бүх загвар зохиомол, боловсролын зориулалттай (ДНХ-ийн дараалал бодит организмынх биш, реактор — хялбаршуулсан сургалтын загвар). */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const hex2rgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const mix = (a, b, t) => { const A = hex2rgb(a), B = hex2rgb(b); t = clamp(t, 0, 1); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
// давтагдах санамсаргүй тоо (зохиомол геном, байршил г.м)
const rng = (s) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const hash = (s) => { let h = 2166136261; for (const ch of String(s)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };
// ≤hz давтамжтай шинэчлэлийн хаалга: if (g(dt)) …
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
const sum = (a) => { let s = 0; for (const v of a) s += v; return s; };
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const MONO = (px, w = 700) => `${w} ${px}px ui-monospace, Menlo, Consolas, monospace`;
// Хамтрагчаас ирсэн snapshot-ийг load() дотор шалгах (гүнзгий хамгаалалт): төгсгөлтэй, мужид хавчсан тоо
const sNum = (v, a, b, d = 0) => { v = +v; return Number.isFinite(v) ? clamp(v, a, b) : d; };
const sInt = (v, a, b, d = 0) => Math.round(sNum(v, a, b, d));
const isObj = (v) => !!v && typeof v === "object" && !Array.isArray(v);
const fmtW = (w) => w >= 1e6 ? (w / 1e6).toFixed(w >= 1e7 ? 1 : 2) + " МВт" : w >= 1e3 ? (w / 1e3).toFixed(w >= 1e4 ? 0 : 1) + " кВт" : w.toFixed(w >= 10 ? 0 : 1) + " Вт";

/* ---------- 2D канвас (монитор, дэлгэц, overlay) ---------- */
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.fillStyle = o.c || "#e2e8f0"; c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; c.fillText(s, x, y); }
// дэлгэцийн суурь: гарчиг + баруун талд дэд мөр
function scr(c, W, H, title, sub, acc = "#38bdf8") {
  c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
  c.fillStyle = "#121b36"; c.fillRect(0, 0, W, 44); c.fillStyle = acc; c.fillRect(0, 44, W, 2);
  txt(c, title, 16, 23, { f: F(23, 800) });
  if (sub) txt(c, sub, W - 16, 23, { f: F(19, 700), c: acc, a: "right" });
}
function panel(c, x, y, w, h, title) {
  c.fillStyle = "#0f1730"; rr(c, x, y, w, h, 10); c.fill(); c.strokeStyle = "#26335a"; c.lineWidth = 2; c.stroke();
  if (title) txt(c, title, x + 12, y + 16, { f: F(16, 700), c: "#94a3b8" });
}
function ticks(a, b, n = 5) {
  const st0 = (b - a) / n, mag = 10 ** Math.floor(Math.log10(st0)), r = st0 / mag, st = (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag, out = [];
  for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + st * 1e-6 && out.length < 30; v += st) out.push(+v.toPrecision(10));
  return out;
}
const fmtT = (v) => { const a = Math.abs(v); return a >= 1e5 || (a && a < 1e-2) ? v.toExponential(0).replace("e+", "e") : String(+v.toFixed(2)); };
// mplot(ctx, x, y, w, h, [{pts, c, w, dash, dots}], {xr, yr, logy, bands:[[y0,y1,color]], lines:[{x|y, n, c}], xl, yl, fx, fy})
function mplot(c, x, y, w, h, S, o = {}) {
  const l = o.l ?? 58, b = o.b ?? 28, t = o.t ?? 8, r = o.r ?? 10, pw = w - l - r, ph = h - t - b;
  const ty = o.logy ? (v) => Math.log10(Math.max(v, 1e-12)) : (v) => v;
  let xa = Infinity, xb = -Infinity, ya = Infinity, yb = -Infinity;
  for (const s of S) for (const p of s.pts) { if (p[0] < xa) xa = p[0]; if (p[0] > xb) xb = p[0]; const v = ty(p[1]); if (v < ya) ya = v; if (v > yb) yb = v; }
  if (o.xr) [xa, xb] = o.xr;
  if (o.yr) { ya = ty(o.yr[0]); yb = ty(o.yr[1]); } else if (isFinite(ya)) { const pd = (yb - ya) * 0.1 || Math.abs(yb) * 0.1 || 1; ya -= pd; yb += pd; }
  if (!isFinite(xa) || !(xb > xa)) { xa = isFinite(xa) ? xa : 0; xb = xa + 1; }
  if (!isFinite(ya) || !(yb > ya)) { ya = isFinite(ya) ? ya - 1 : 0; yb = ya + 2; }
  const X0 = x + l, Y0 = y + t, sx = (v) => X0 + (v - xa) / (xb - xa) * pw, syr = (v) => Y0 + ph - (v - ya) / (yb - ya) * ph, sy = (v) => syr(ty(v));
  c.save(); c.fillStyle = "#081022"; c.fillRect(X0, Y0, pw, ph);
  for (const [b0, b1, bc] of o.bands || []) { const y1 = clamp(sy(b1), Y0, Y0 + ph), y0 = clamp(sy(b0), Y0, Y0 + ph); c.fillStyle = bc; c.fillRect(X0, y1, pw, y0 - y1); }
  c.lineWidth = 1; c.strokeStyle = "#1c2742"; c.fillStyle = "#7c8aa5"; c.font = F(o.fs || 15, 600);
  let yt = o.logy ? Array.from({ length: Math.max(0, Math.floor(yb) - Math.ceil(ya) + 1) }, (_, i) => Math.ceil(ya) + i) : ticks(ya, yb, o.ny || 4);
  if (yt.length > 8) yt = yt.filter((_, i) => i % 2 === 0);
  c.textAlign = "right"; c.textBaseline = "middle";
  for (const v of yt) { const yy = syr(v); c.beginPath(); c.moveTo(X0, yy); c.lineTo(X0 + pw, yy); c.stroke(); c.fillText(o.logy ? (o.fyl ? o.fyl(v) : "10^" + v) : (o.fy || fmtT)(v), X0 - 6, yy); }
  c.textAlign = "center"; c.textBaseline = "top";
  for (const v of ticks(xa, xb, o.nx || 5)) { const xx = sx(v); c.beginPath(); c.moveTo(xx, Y0); c.lineTo(xx, Y0 + ph); c.stroke(); c.fillText((o.fx || fmtT)(v), xx, Y0 + ph + 4); }
  c.strokeStyle = "#33415a"; c.strokeRect(X0, Y0, pw, ph);
  c.beginPath(); c.rect(X0, Y0, pw, ph); c.clip();
  for (const ln of o.lines || []) {
    c.strokeStyle = ln.c || "#f43f5e"; c.lineWidth = 2; c.setLineDash([8, 6]); c.beginPath();
    if (ln.y != null) { c.moveTo(X0, sy(ln.y)); c.lineTo(X0 + pw, sy(ln.y)); } else { c.moveTo(sx(ln.x), Y0); c.lineTo(sx(ln.x), Y0 + ph); }
    c.stroke(); c.setLineDash([]);
    if (ln.n) txt(c, ln.n, ln.y != null ? X0 + pw - 4 : sx(ln.x) + 4, ln.y != null ? sy(ln.y) - 3 : Y0 + 18, { f: F(14, 700), c: ln.c || "#f43f5e", a: ln.y != null ? "right" : "left", b: "bottom" });
  }
  for (const s of S) {
    if (!s.pts.length) continue; c.strokeStyle = c.fillStyle = s.c || "#38bdf8"; c.lineWidth = s.w || 3; c.lineJoin = "round"; c.setLineDash(s.dash || []);
    if (s.dots) for (const p of s.pts) { c.beginPath(); c.arc(sx(p[0]), sy(p[1]), s.dots, 0, TAU); c.fill(); }
    else { c.beginPath(); s.pts.forEach((p, i) => (i ? c.lineTo(sx(p[0]), sy(p[1])) : c.moveTo(sx(p[0]), sy(p[1])))); c.stroke(); }
  }
  c.setLineDash([]); c.restore();
  const lab = (s, xx, yy, al, bl) => { c.font = F(14, 700); const tw = c.measureText(s).width; c.fillStyle = "rgba(8,16,34,.8)"; c.fillRect(al === "right" ? xx - tw - 4 : xx - 4, bl === "top" ? yy - 2 : yy - 18, tw + 8, 20); txt(c, s, xx, yy, { f: F(14, 700), c: "#9fb0cc", a: al, b: bl }); };
  if (o.yl) lab(o.yl, X0 + 8, Y0 + 5, "left", "top");
  if (o.xl) lab(o.xl, X0 + pw - 6, Y0 + ph - 5, "right", "bottom");
  return { sx, sy, X0, Y0, pw, ph };
}

/* ---------- 3D туслах ---------- */
const CC = new Map();
const ccol = (X, hex) => { let c = CC.get(hex); if (!c) { c = X.col(hex); CC.set(hex, c); } return c; };
const own = (X, hex, o = {}) => {
  const m = new X.T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.5, metalness: o.m ?? 0, flatShading: !!o.flat });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 0; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = X.T.DoubleSide; if (o.map) m.map = o.map; return m;
};
const glowM = (X, hex, op = 0) => new X.T.MeshBasicMaterial({ color: X.col(hex), transparent: true, opacity: op, blending: X.T.AdditiveBlending, depthWrite: false, toneMapped: false });
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (X, cv) => { const t = new X.T.CanvasTexture(cv); t.encoding = X.T.sRGBEncoding; t.anisotropy = 4; return t; };
const tf = (geo, f) => (f(geo), geo);
// хэд хэдэн геометрийг нэг болгоно (InstancedMesh-ийн амьтан, ургамал г.м)
function merge(T, geos) {
  let n = 0; const parts = geos.map((g0) => { const g = g0.index ? g0.toNonIndexed() : g0; n += g.attributes.position.count; return [g0, g]; });
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let o = 0;
  for (const [g0, g] of parts) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; g0.dispose(); if (g !== g0) g.dispose(); }
  const out = new T.BufferGeometry(); out.setAttribute("position", new T.BufferAttribute(pos, 3)); out.setAttribute("normal", new T.BufferAttribute(nor, 3)); return out;
}
// swarm(X, geo, өнгө, n, {parent, colors, flat, r}) — InstancedMesh (эхэндээ бүгд далд, scale 0)
function swarm(X, geo, color, n, o = {}) {
  const T = X.T, m = new T.MeshStandardMaterial({ color: X.col(color), roughness: o.r ?? 0.7, metalness: o.m ?? 0, flatShading: !!o.flat });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 0; }
  const im = new T.InstancedMesh(geo, m, n); im.frustumCulled = false; im.castShadow = o.shadow !== false; im.receiveShadow = !!o.recv;
  im.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const Z = new T.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < n; i++) im.setMatrixAt(i, Z);
  if (o.colors) { const wc = X.col("#ffffff"); for (let i = 0; i < n; i++) im.setColorAt(i, wc); }
  (o.parent || X.g).add(im); return im;
}
// desk(X, x, z, {w, h, ry, tag, tower}) → X.monitor (+ гар, хулгана, системийн блок)
function desk(X, x, z, o = {}) {
  const T = X.T, dg = new T.Group(); X.add(dg, x, 0, z, o.ry || 0);
  const w = o.w || 5.2, h = o.h || 3.2, mon = X.monitor({ w, h }); dg.add(mon.g);
  X.tag(mon.g, o.tag || "Компьютер — загварчлалын программ");
  const kb = X.rbox(2.7, 0.09, 0.86, 0.04, "#1f2937", { r: 0.5 }); kb.position.set(-0.2, 0, 1.5); dg.add(kb); X.tag(kb, "Гар");
  const keys = X.screen(2.52, 0.74, { px: 384, bg: "#141c2b" });
  keys.set((c, W, H) => { c.fillStyle = "#3a4558"; const kw = W / 16, kh = H / 5; for (let r = 0; r < 5; r++) for (let k = 0; k < 16; k++) { if (r === 4 && k > 3 && k < 12) { if (k === 4) { rr(c, 4 * kw + 2, r * kh + 2, 8 * kw - 4, kh - 4, 3); c.fill(); } continue; } rr(c, k * kw + 2, r * kh + 2, kw - 4, kh - 4, 3); c.fill(); } });
  keys.mesh.rotation.x = -Math.PI / 2; keys.mesh.position.set(-0.2, 0.093, 1.5); dg.add(keys.mesh);
  const ms = X.rbox(0.32, 0.1, 0.5, 0.12, "#e5e7eb", { r: 0.35 }); ms.position.set(1.6, 0, 1.55); dg.add(ms);
  if (o.tower !== false) {
    const tw = X.rbox(0.85, 2.0, 1.9, 0.06, "#1e293b", { r: 0.45 }); tw.position.set(w / 2 + 0.85, 0, -0.2); dg.add(tw); X.tag(tw, "Системийн блок");
    const led = X.box(0.04, 0.5, 0.04, "#38bdf8", { e: "#38bdf8", ei: 2 }); led.position.set(w / 2 + 0.85, 1.3, 0.76); dg.add(led);
  }
  return mon;
}
// χ² тархалтын баруун сүүлийн магадлал (Γ функцийн регуляр хэлбэр)
function gammaln(x) { const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5]; let y = x, t = x + 5.5; t -= (x + 0.5) * Math.log(t); let s = 1.000000000190015; for (const k of c) s += k / ++y; return -t + Math.log(2.5066282746310005 * s / x); }
function gammaP(a, x) {
  if (x <= 0) return 0;
  if (x < a + 1) { let ap = a, s = 1 / a, d = s; for (let n = 0; n < 300; n++) { ap++; d *= x / ap; s += d; if (Math.abs(d) < Math.abs(s) * 1e-12) break; } return s * Math.exp(-x + a * Math.log(x) - gammaln(a)); }
  let b = x + 1 - a, c = 1e300, d = 1 / b, h = d;
  for (let i = 1; i < 300; i++) { const an = -i * (i - a); b += 2; d = an * d + b; if (Math.abs(d) < 1e-300) d = 1e-300; c = b + an / c; if (Math.abs(c) < 1e-300) c = 1e-300; d = 1 / d; const del = d * c; h *= del; if (Math.abs(del - 1) < 1e-12) break; }
  return 1 - Math.exp(-x + a * Math.log(x) - gammaln(a)) * h;
}
const chi2p = (x, df) => clamp(1 - gammaP(df / 2, x / 2), 0, 1);

const M = {};

/* ======================= seq — ДНХ-ийн дарааллын шинжилгээ (:crispr — гид РНХ зохиох) ======================= */
const B4 = "TCAG", AA1 = "FFLLSSSSYY**CC*WLLLLPPPPHHQQRRRRIIIMTTTTNNKKSSRRVVVVAAAADDEEGGGG";
const AA3 = { A: "Ala", R: "Arg", N: "Asn", D: "Asp", C: "Cys", Q: "Gln", E: "Glu", G: "Gly", H: "His", I: "Ile", L: "Leu", K: "Lys", M: "Met", F: "Phe", P: "Pro", S: "Ser", T: "Thr", W: "Trp", Y: "Tyr", V: "Val", "*": "*", X: "?" };
const codon = (c) => { const a = B4.indexOf(c[0]), b = B4.indexOf(c[1]), d = B4.indexOf(c[2]); return a < 0 || b < 0 || d < 0 ? "X" : AA1[a * 16 + b * 4 + d]; };
const transl = (s, i0 = 0) => { let p = ""; for (let i = i0; i + 3 <= s.length; i += 3) { const a = codon(s.substr(i, 3)); p += a; if (a === "*") break; } return p; };
const CMP = { A: "T", T: "A", G: "C", C: "G", N: "N" };
const revc = (s) => { let r = ""; for (let i = s.length - 1; i >= 0; i--) r += CMP[s[i]] || "N"; return r; };
const gcOf = (s) => { let n = 0; for (const ch of s) if (ch === "G" || ch === "C") n++; return s.length ? n / s.length * 100 : 0; };
const BC = { A: "#22c55e", C: "#3b82f6", G: "#f59e0b", T: "#ef4444", "-": "#94a3b8", N: "#94a3b8" };
// Нидлман–Вунш: глобал нийцүүлэлт (таарц ma, зөрүү mm, завсар gp)
function nw(a, b, ma, mm, gp) {
  const n = a.length, m = b.length, W = m + 1, S = new Int32Array((n + 1) * W), P = new Uint8Array((n + 1) * W);
  for (let i = 1; i <= n; i++) { S[i * W] = i * gp; P[i * W] = 1; }
  for (let j = 1; j <= m; j++) { S[j] = j * gp; P[j] = 2; }
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) {
    const d = S[(i - 1) * W + j - 1] + (a[i - 1] === b[j - 1] ? ma : mm), u = S[(i - 1) * W + j] + gp, l = S[i * W + j - 1] + gp, k = i * W + j;
    if (d >= u && d >= l) { S[k] = d; P[k] = 0; } else if (u >= l) { S[k] = u; P[k] = 1; } else { S[k] = l; P[k] = 2; }
  }
  let i = n, j = m, A = "", B = "";
  while (i > 0 || j > 0) { const p = i && j ? P[i * W + j] : i ? 1 : 2; if (p === 0) { A = a[--i] + A; B = b[--j] + B; } else if (p === 1) { A = a[--i] + A; B = "-" + B; } else { A = "-" + A; B = b[--j] + B; } }
  return { A, B, score: S[n * W + m] };
}
// 6 хүрээнд ORF (ATG … зогсох кодон) хайна
function orfs(s, min) {
  const out = [];
  for (const [str, st] of [[s, "+"], [revc(s), "−"]]) for (let f = 0; f < 3; f++) {
    let a = -1;
    for (let i = f; i + 3 <= str.length; i += 3) { const c = str.substr(i, 3); if (a < 0 && c === "ATG") a = i; else if (a >= 0 && (c === "TAA" || c === "TAG" || c === "TGA")) { if ((i - a) / 3 >= min) out.push({ st, f: f + 1, a, b: i + 3, aa: (i - a) / 3 }); a = -1; } }
  }
  return out.sort((p, q) => q.aa - p.aa);
}
// нийцүүлэлтийн ялгаа: s — орлуулалт, d — хасалт, i — оруулга (rp — лавлахын байрлал)
function diffs(A, B) {
  const ev = []; let ri = 0;
  for (let k = 0; k < A.length; k++) {
    const a = A[k], b = B[k], last = ev[ev.length - 1];
    if (a !== "-" && b !== "-") { if (a !== b) ev.push({ t: "s", rp: ri, ref: a, alt: b, k }); ri++; }
    else if (b === "-") { if (last && last.t === "d" && last.k === k - 1) { last.ref += a; last.k = k; } else ev.push({ t: "d", rp: ri, ref: a, alt: "", k }); ri++; }
    else if (last && last.t === "i" && last.k === k - 1) { last.alt += b; last.k = k; } else ev.push({ t: "i", rp: ri, ref: "", alt: b, k });
  }
  return ev;
}
// CRISPR: MIT (Hsu 2013) off-target жин (0 — PAM-аас хамгийн хол 5′ үзүүр)
const MITW = [0, 0, 0.014, 0, 0, 0.395, 0.317, 0, 0.389, 0.079, 0.445, 0.508, 0.613, 0.851, 0.732, 0.828, 0.615, 0.804, 0.685, 0.583];
function hitScore(pos) {
  if (!pos.length) return 1;
  let s = 1; for (const p of pos) s *= 1 - MITW[p];
  const n = pos.length; let d = 19; if (n > 1) { d = 0; for (let k = 1; k < n; k++) d += pos[k] - pos[k - 1]; d /= n - 1; }
  return s / ((19 - d) / 19 * 4 + 1) / (n * n);
}
const effScore = (g) => { let e = 100 - Math.max(0, Math.abs(gcOf(g) - 50) - 10) * 2.5; if (/TTTT/.test(g)) e -= 45; if (g[19] !== "G") e -= 8; if (g[0] !== "G") e -= 4; if (/(.)\1\1\1\1/.test(g)) e -= 15; return clamp(Math.round(e), 0, 100); };

M.seq = (X, sub) => {
  const T = X.T, cr = sub === "crispr";
  // зохиомол «gX» ген (бодит организмынх биш): 5′ бүс + ORF (38 амин хүчил) + 3′ бүс
  const COD = "ATG GCT AAA GGC TTC CTG GAA CGT ACC GTT GAC TGG CAA ATC CCG GAG TAC TTG AGC GGT CAC AAG ATG TTC GCC ACT GAA CTG CGC TAT GGA GTC CAG AAC TTC GAT AAA CTG TAA".split(" ");
  const UP = "GACCTAGCTTACGGATCAGTCCAGTTGCAA", DN = "GGATCCATTGCAGTCAGGTACCTTAGCGAT", ORF = COD.join(""), REF = UP + ORF + DN, O = UP.length, PROT = transl(ORF);
  // дээжүүд: ORF доторх байрлал (0-ээс); s — орлуулалт, d — хасалт, i — оруулга
  const SAMP = { A: ["Дээж А", [{ p: 11, t: "s", b: "T" }, { p: 46, t: "s", b: "T" }]], B: ["Дээж Б", [{ p: 36, t: "s", b: "T" }]], C: ["Дээж В", [{ p: 74, t: "d" }]], D: ["Дээж Г", [{ p: 26, t: "s", b: "T" }, { p: 90, t: "i", s: "GCA" }]] };
  const mutSeq = (ms) => { let s = REF; for (const m of ms.slice().sort((a, b) => b.p - a.p)) { const i = O + m.p; s = m.t === "s" ? s.slice(0, i) + m.b + s.slice(i + 1) : m.t === "d" ? s.slice(0, i) + s.slice(i + 1) : s.slice(0, i) + m.s + s.slice(i); } return s; };
  function hgvs(e) {
    const c = e.rp - O + 1, loc = c < 1 ? "5′ бүс" : c > ORF.length ? "3′ бүс" : "CDS";
    if (e.t === "s") {
      let eff = "кодлодоггүй бүс", p = "";
      if (loc === "CDS") { const k = Math.floor((c - 1) / 3), cd = ORF.substr(k * 3, 3).split(""); cd[(c - 1) % 3] = e.alt; const a0 = PROT[k], a1 = codon(cd.join(""));
        p = `p.${AA3[a0]}${k + 1}${a1 === a0 ? "=" : AA3[a1]}`; eff = a1 === a0 ? "синоним (чимээгүй)" : a1 === "*" ? "утгагүй (nonsense)" : "утга өөрчилсөн (missense)"; }
      return { h: `c.${c}${e.ref}>${e.alt}`, p, eff, loc };
    }
    const n = (e.t === "d" ? e.ref : e.alt).length;
    const h = e.t === "d" ? (n === 1 ? `c.${c}del` : `c.${c}_${c + n - 1}del`) : `c.${c - 1}_${c}ins${e.alt}`;
    return { h, p: "", eff: loc !== "CDS" ? "кодлодоггүй бүс" : n % 3 ? "хүрээ шилжилт (frameshift)" : `хүрээ хадгалсан ${e.t === "d" ? "хасалт" : "оруулга"} (${n / 3} амин хүчил)`, loc };
  }

  /* ---- 3D ---- */
  const sq = X.device({ w: 3.0, h: 2.0, d: 2.2, color: "#eef2f7", label: "Секвенатор", screen: { w: 2.1, h: 0.62, y: 1.45, px: 320 }, knobs: [[1.2, 0.45]] });
  X.add(sq.g, -4.8, 0, -0.8, 0.25); X.tag(sq.g, "Секвенатор (капилляр электрофорез, 4 өнгийн флуоресценц)");
  const cap = X.screen(1.6, 0.9, { px: 256, bg: "#020617" }); cap.mesh.rotation.x = -Math.PI / 2; cap.mesh.position.set(0, 2.01, 0.1); sq.g.add(cap.mesh);
  const lid = X.box(1.8, 0.05, 1.1, X.glass()); lid.position.set(0, 2.0, 0.1); sq.g.add(lid); X.tag(cap.mesh, "Капиллярын массив ба лазер мэдрэгч");
  const hx = new T.Group(); X.add(hx, -1.5, 0, 0.3);
  hx.add(X.cyl(0.62, 0.72, 0.14, "#334155", { m: 0.4 })); const pole = X.cyl(0.03, 0.03, 3.9, "#94a3b8", { m: 0.8 }); pole.position.y = 0.14; hx.add(pole);
  const HN = 22, HR = 0.44, RISE = 0.155, hg = new T.Group(); hg.position.y = 0.45; hx.add(hg);
  const bbm = swarm(X, new T.SphereGeometry(0.07, 10, 8), "#cbd5e1", HN * 2, { parent: hg, r: 0.35 });
  const rung = swarm(X, new T.CylinderGeometry(0.032, 0.032, 1, 8), "#ffffff", HN * 2, { parent: hg, colors: true, r: 0.4 });
  X.tag(bbm, "ДНХ-ийн давхар спираль (A–T, G–C хос)"); X.tag(rung, "Азотын суурийн хос: A ногоон, T улаан, G шар, C цэнхэр");
  const D = new T.Object3D(), UPV = new T.Vector3(0, 1, 0), v1 = new T.Vector3(), v2 = new T.Vector3(), vm = new T.Vector3(), vd = new T.Vector3();
  function helixSet(seq, gap = 0, at = HN) {
    for (let i = 0; i < HN; i++) {
      const a = i * TAU / 10, y = i * RISE + (i >= at ? gap : 0), b = seq[i] || "A";
      v1.set(HR * Math.cos(a), y, HR * Math.sin(a)); v2.set(HR * Math.cos(a + Math.PI * 0.8), y, HR * Math.sin(a + Math.PI * 0.8)); vm.addVectors(v1, v2).multiplyScalar(0.5);
      [v1, v2].forEach((p, s) => {
        D.position.copy(p); D.quaternion.identity(); D.scale.setScalar(1); D.updateMatrix(); bbm.setMatrixAt(i * 2 + s, D.matrix);
        vd.subVectors(vm, p); const len = vd.length(); D.position.copy(p).addScaledVector(vd, 0.5); D.quaternion.setFromUnitVectors(UPV, vd.normalize()); D.scale.set(1, len * 0.96, 1); D.updateMatrix();
        rung.setMatrixAt(i * 2 + s, D.matrix); rung.setColorAt(i * 2 + s, ccol(X, BC[s ? CMP[b] : b]));
      });
    }
    bbm.instanceMatrix.needsUpdate = true; rung.instanceMatrix.needsUpdate = true; rung.instanceColor.needsUpdate = true;
  }
  let cas = null, casMat = null;
  if (cr) {
    cas = new T.Group(); casMat = own(X, "#a78bfa", { op: 0.5, r: 0.3, e: "#7c3aed", ei: 0.2 });
    const b1 = new T.Mesh(new T.SphereGeometry(0.62, 24, 16), casMat); b1.scale.set(1, 0.85, 0.95); cas.add(b1);
    const b2 = new T.Mesh(new T.SphereGeometry(0.34, 16, 12), casMat); b2.position.set(0.5, 0.25, 0.2); cas.add(b2);
    cas.add(X.tube([[-0.3, 0.5, 0.45], [0.1, 0.65, 0.6], [0.55, 0.55, 0.45], [0.75, 0.2, 0.2]], 0.035, "#f97316"));
    cas.position.set(0, 4.6, 0); hx.add(cas); X.tag(b1, "Cas9 + гид РНХ (рибонуклеопротейн) — дарж зүсэх", () => inst.onAction("cut"));
  }
  const rk = X.rack(4, { gap: 0.6 }); X.add(rk.g, -4.6, 0, 2.15, 0.25);
  const tubes = (cr ? ["Cas9 уураг", "Гид РНХ", "Зорилтот ДНХ", "Буфер"] : ["A", "B", "C", "D"]).map((k, i) => {
    const tv = X.vessel("tube", { r: 0.13, h: 1.05, color: cr ? ["#c4b5fd", "#fdba74", "#bae6fd", "#e5e7eb"][i] : "#bae6fd", op: 0.6, level: 0.35 });
    const [px, py, pz] = rk.slots[i]; tv.g.position.set(px, py, pz); rk.g.add(tv.g);
    X.tag(tv.g, cr ? k : `${SAMP[k][0]} — дарж сонгох`, cr ? undefined : () => { X.setParam("sample", k); inst.onParam("sample", k); X.sync(); });
    return tv;
  });
  const mon = desk(X, 2.9, -0.9, { tag: cr ? "Компьютер — CRISPR гид зохиох программ" : "Компьютер — биоинформатикийн программ" });
  X.label(cr ? "Cas9 + гид РНХ" : "ДНХ-ийн загвар", [-1.5, 4.5, 0.3]);
  const lblS = X.label("", [-4.8, 3.0, -0.6], { cls: "big" });
  /* ---- тооцоо ---- */
  let al = null, orf = [], ev = [], prot = false, cutT = -1, gap = 0, scan = 0, dirty = true, tAll = 0;
  const g10 = gate(10);
  const samp = () => cr ? REF : mutSeq(SAMP[X.p.sample][1]);
  // CRISPR: PAM (NGG) хайж 20 нт гид сонгоно (хоёр гинжнээс)
  const GUIDES = cr ? (() => {
    const out = [];
    for (const [str, sg] of [[REF, "+"], [revc(REF), "−"]]) for (let i = 20; i + 3 <= str.length; i++) {
      if (str[i + 1] !== "G" || str[i + 2] !== "G") continue;
      const g = str.slice(i - 20, i); if (g.includes("N")) continue;
      const pos = sg === "+" ? i - 20 : REF.length - i;
      out.push({ g, pam: str.substr(i, 3), st: sg, pos, cut: sg === "+" ? i - 3 : REF.length - i + 3, gc: gcOf(g), eff: effScore(g) });
    }
    return out.sort((a, b) => b.eff - a.eff).slice(0, 6).sort((a, b) => a.pos - b.pos);
  })() : [];
  const gd = () => GUIDES[clamp(+X.p.gi | 0, 0, GUIDES.length - 1)] || GUIDES[0];
  // off-target: зохиомол 3 Гб геномд k зөрүүтэй сайтын тоо (1 зөрүү — ховор, 4 — олон зуу), MIT оноо (Hsu 2013)
  function offTargets(g, maxMM) {
    const r = rng(hash(g)), out = [];
    const rep = (/(.)\1\1/.test(g) ? 2.2 : 1) * (1 + Math.max(0, gcOf(g) - 55) / 40); // давтамжит/GC өндөр гид → илүү олон сайт
    const base = [0.35, 3, 18, 90];
    for (let k = 1; k <= maxMM; k++) {
      const n = Math.round(base[k - 1] * rep * (0.6 + r() * 0.8));
      for (let i = 0; i < n; i++) {
        const pos = new Set(); while (pos.size < k) pos.add((r() * 20) | 0);
        const p = [...pos].sort((a, b) => a - b), s = g.split("");
        for (const q of p) s[q] = "ACGT"[("ACGT".indexOf(g[q]) + 1 + ((r() * 3) | 0)) % 4];
        out.push({ s: s.join(""), pos: p, mm: k, sc: hitScore(p) * 100, chr: 1 + ((r() * 22) | 0), bp: 1e6 + ((r() * 5e7) | 0) });
      }
    }
    out.sort((a, b) => b.sc - a.sc);
    return { top: out.slice(0, 50), n: out.length, spec: 100 / (1 + sum(out.map((o) => o.sc)) / 100) };
  }
  let off = null;
  const ident = () => al ? al.A.split("").filter((c, i) => c === al.B[i] && c !== "-").length / al.A.length * 100 : 100;

  /* ---- дэлгэц ---- */
  function draw() {
    const c = mon.ctx, W = mon.W, H = mon.H;
    scr(c, W, H, cr ? "CRISPR-Cas9 — гид РНХ зохиох" : "Дарааллын шинжилгээ (Нидлман–Вунш)", cr ? `PAM: NGG · ${GUIDES.length} нэр дэв` : `Лавлах gX · ${REF.length} нт`, cr ? "#a78bfa" : "#38bdf8");
    if (cr) {
      const G = gd(), pw = W - 32;
      panel(c, 16, 56, pw, 128, "Зорилтот ген gX (" + REF.length + " нт) — PAM бүхий нэр дэвшигч");
      const bw = pw - 40, x0 = 36, yb = 108;
      c.fillStyle = "#1e293b"; c.fillRect(x0, yb, bw, 16);
      c.fillStyle = "#334155"; c.fillRect(x0 + bw * O / REF.length, yb, bw * ORF.length / REF.length, 16);
      txt(c, "CDS (ORF)", x0 + bw * (O + ORF.length / 2) / REF.length, yb + 8, { f: F(14, 700), c: "#94a3b8", a: "center" });
      GUIDES.forEach((q, i) => {
        const gx = x0 + bw * q.pos / REF.length, gw = Math.max(6, bw * 20 / REF.length), on = q === G;
        c.fillStyle = on ? "#a78bfa" : "#475569"; c.fillRect(gx, q.st === "+" ? yb - 16 : yb + 16, gw, 14);
        c.fillStyle = on ? "#f97316" : "#7c2d12"; c.fillRect(q.st === "+" ? gx + gw : gx - gw * 0.15, q.st === "+" ? yb - 16 : yb + 16, gw * 0.15, 14);
        txt(c, "g" + (i + 1), gx + gw / 2, q.st === "+" ? yb - 26 : yb + 40, { f: F(14, 800), c: on ? "#ddd6fe" : "#64748b", a: "center" });
      });
      txt(c, "+ гинж", 20, yb - 9, { f: F(13, 700), c: "#64748b" }); txt(c, "− гинж", 20, yb + 23, { f: F(13, 700), c: "#64748b" });
      panel(c, 16, 196, pw * 0.58 - 8, 150, `Сонгосон гид g${GUIDES.indexOf(G) + 1} (${G.st} гинж, ${G.pos + 1} нт)`);
      c.font = MONO(22, 700); let gx = 32;
      for (const ch of G.g) { c.fillStyle = BC[ch]; c.fillText(ch, gx, 254); gx += 16; }
      c.fillStyle = "#f97316"; c.fillText(" " + G.pam, gx, 254); txt(c, "PAM", gx + 14, 232, { f: F(13, 700), c: "#fdba74" });
      txt(c, `GC: ${G.gc.toFixed(0)}%   Үр ашиг: ${G.eff}/100   Зүсэлт: PAM-аас 3 нт (${G.cut} нт)`, 32, 288, { f: F(17, 700), c: "#cbd5e1" });
      txt(c, G.gc >= 40 && G.gc <= 60 ? "✓ GC 40–60% — тохиромжтой" : "⚠ GC муж оновчгүй", 32, 314, { f: F(16, 700), c: G.gc >= 40 && G.gc <= 60 ? "#4ade80" : "#fbbf24" });
      const ox = 16 + pw * 0.58 + 8, ow = pw * 0.42 - 8;
      panel(c, ox, 196, ow, 150, "Off-target (MIT оноо)");
      if (!off) txt(c, "«Off-target» товчийг дарна уу", ox + 14, 270, { f: F(16), c: "#64748b" });
      else {
        txt(c, `Өвөрмөц: ${off.spec.toFixed(1)}/100 · ${off.n} сайт`, ox + 14, 228, { f: F(18, 800), c: off.spec > 70 ? "#4ade80" : off.spec > 40 ? "#fbbf24" : "#f87171" });
        off.top.slice(0, 4).forEach((o, i) => {
          c.font = MONO(14, 700); c.textAlign = "left"; c.textBaseline = "middle";
          let x = ox + 14; for (let k = 0; k < 20; k++) { c.fillStyle = o.pos.includes(k) ? "#f87171" : "#475569"; c.fillText(o.s[k], x, 254 + i * 22); x += 11; }
          txt(c, `${o.mm}зөр  ${o.sc.toFixed(1)}`, ox + ow - 12, 254 + i * 22, { f: F(14, 700), c: "#94a3b8", a: "right" });
        });
      }
      panel(c, 16, 358, pw, H - 374, "Гидын харьцуулалт");
      mplot(c, 24, 386, pw - 16, H - 410, [{ pts: GUIDES.map((q, i) => [i + 1, q.eff]), c: "#a78bfa", dots: 7 }, { pts: GUIDES.map((q, i) => [i + 1, q.eff]), c: "#7c3aed", w: 2 }],
        { xr: [0.5, GUIDES.length + 0.5], yr: [0, 100], nx: GUIDES.length, lines: [{ y: 60, n: "сайн ≥60", c: "#22c55e" }], xl: "гид (дугаар)", yl: "үр ашгийн оноо", fx: (v) => "g" + v });
      mon.refresh(); return;
    }
    const S = samp(), pw = W - 32;
    panel(c, 16, 56, pw, 190, `Нийцүүлэлт: лавлах gX ↔ ${SAMP[X.p.sample][0]}`);
    if (!al) txt(c, "«Нийцүүлэх» товчийг дарна уу (Нидлман–Вунш, динамик програмчлал)", 32, 150, { f: F(18), c: "#64748b" });
    else {
      const per = 60, rows = Math.min(3, Math.ceil(al.A.length / per));
      for (let r = 0; r < rows; r++) {
        const a = al.A.substr(r * per, per), b = al.B.substr(r * per, per), y = 92 + r * 48; let x = 34;
        c.font = MONO(17, 700); c.textAlign = "left"; c.textBaseline = "middle";
        txt(c, String(r * per + 1).padStart(4), 2, y, { f: MONO(13, 700), c: "#64748b" });
        for (let k = 0; k < a.length; k++) {
          const eq = a[k] === b[k];
          if (!eq) { c.fillStyle = "rgba(248,113,113,.25)"; c.fillRect(x - 1, y - 12, 15, 42); }
          c.fillStyle = eq ? "#64748b" : BC[a[k]]; c.fillText(a[k], x, y);
          c.fillStyle = eq ? "#cbd5e1" : BC[b[k]]; c.fillText(b[k], x, y + 20);
          if (eq) { c.fillStyle = "#334155"; c.fillRect(x + 4, y + 9, 4, 2); }
          x += 15;
        }
      }
      txt(c, `Оноо ${al.score}  ·  таарц ${ident().toFixed(1)}%  ·  ${ev.length} ялгаа`, pw - 8, 72, { f: F(17, 800), c: "#38bdf8", a: "right" });
    }
    panel(c, 16, 258, pw * 0.52 - 8, 150, "Илэрсэн хувилбар (HGVS)");
    if (!ev.length) txt(c, al ? "Ялгаа илрээгүй" : "—", 32, 320, { f: F(17), c: "#64748b" });
    ev.slice(0, 4).forEach((e, i) => {
      const H2 = hgvs(e), bad = /frameshift|nonsense|утгагүй|шилжилт/.test(H2.eff);
      txt(c, H2.h + (H2.p ? "  " + H2.p : ""), 32, 296 + i * 26, { f: MONO(16, 700), c: bad ? "#f87171" : "#fbbf24" });
      txt(c, H2.eff, pw * 0.52 - 4, 296 + i * 26, { f: F(15, 700), c: "#94a3b8", a: "right" });
    });
    const ox = 16 + pw * 0.52 + 8, ow = pw * 0.48 - 8;
    panel(c, ox, 258, ow, 150, prot ? "Уургийн орчуулга (нэг үсгийн код)" : `ORF хайлт (≥${X.p.minaa} а.х, 6 хүрээ)`);
    if (prot) {
      const P2 = transl(S.slice(O)); c.font = MONO(15, 700); c.textAlign = "left"; c.textBaseline = "middle";
      for (let i = 0; i < Math.min(P2.length, 160); i++) { const ref = PROT[i], dif = ref !== P2[i]; c.fillStyle = P2[i] === "*" ? "#f87171" : dif ? "#fbbf24" : "#86efac"; c.fillText(P2[i], ox + 14 + (i % 40) * 15, 292 + Math.floor(i / 40) * 22); }
      txt(c, `${P2.replace("*", "").length} а.х (лавлах ${PROT.length - 1})`, ox + ow - 12, 396, { f: F(15, 700), c: "#94a3b8", a: "right" });
    } else if (!orf.length) txt(c, "«ORF хайх» товчийг дарна уу", ox + 14, 320, { f: F(16), c: "#64748b" });
    else orf.slice(0, 4).forEach((o, i) => {
      txt(c, `${o.st}${o.f} хүрээ: ${o.a + 1}–${o.b} нт`, ox + 14, 294 + i * 26, { f: MONO(15, 700), c: i ? "#94a3b8" : "#86efac" });
      txt(c, `${o.aa} а.х`, ox + ow - 12, 294 + i * 26, { f: F(15, 700), c: i ? "#94a3b8" : "#86efac", a: "right" });
    });
    panel(c, 16, 420, pw, H - 436, "GC агууламж (20 нт гүйдэг цонх)");
    const gcp = [], gcr = []; for (let i = 0; i + 20 <= S.length; i += 2) gcp.push([i + 10, gcOf(S.substr(i, 20))]);
    for (let i = 0; i + 20 <= REF.length; i += 2) gcr.push([i + 10, gcOf(REF.substr(i, 20))]);
    mplot(c, 24, 448, pw - 16, H - 472, [{ pts: gcr, c: "#475569", w: 2 }, { pts: gcp, c: "#38bdf8", w: 3 }],
      { yr: [0, 100], lines: [{ y: 50, n: "50%", c: "#22c55e" }, { x: O, n: "ATG", c: "#f59e0b" }], xl: "байрлал, нт", yl: "GC, %" });
    mon.refresh();
  }

  const inst = {
    title: cr ? "CRISPR-Cas9: гид РНХ зохиох, off-target үнэлэх" : "ДНХ-ийн дарааллын нийцүүлэлт ба мутаци илрүүлэх",
    goal: cr ? "Зорилтот генд PAM (NGG) дараалал хайж, 20 нуклеотидын гид РНХ сонгон, үр ашиг ба off-target эрсдэлийг үнэлэх."
      : "Дээжийн дарааллыг лавлахтай Нидлман–Вунш алгоритмаар нийцүүлж, мутацийг илрүүлэн уураг дахь нөлөөг тодорхойлох.",
    kit: ["Зохиомол лавлах ген gX (" + REF.length + " нт, FASTA)", cr ? "Cas9 уураг, гид РНХ-ийн загвар" : "4 дээжийн секвенсийн файл", "Секвенатор (капилляр)", "Биоинформатикийн ажлын станц", cr ? "Off-target хайлтын зохиомол геном" : "Нийцүүлэлтийн алгоритм (NW)"],
    theory: cr
      ? "<p><b>SpCas9</b> нь зөвхөн <b>PAM</b> (5′-NGG-3′) дарааллын өмнөх 20 нт-тэй хосолно. Зүсэлт PAM-аас <b>3 нуклеотидын</b> зайд хоёр гинжийг тасална (DSB) → NHEJ (индел, ген унтраах) эсвэл HDR (нарийн засвар).</p><p>Сайн гид: GC 40–60%, 3′ үзүүрт G, TTTT (полиT, U6 терминатор) байхгүй.</p><p>Off-target оноо (Hsu, 2013): S = ∏(1 − W<sub>i</sub>) / (((19−d̄)/19)·4 + 1) / n², энд W<sub>i</sub> — i-р байрлалын жин (PAM-д ойр зөрүү илүү чухал). Өвөрмөц байдал = 100 / (1 + ΣS<sub>off</sub>).</p>"
      : "<p><b>Нидлман–Вунш</b> — глобал нийцүүлэлт: F(i,j) = max{F(i−1,j−1)+s(a<sub>i</sub>,b<sub>j</sub>), F(i−1,j)+g, F(i,j−1)+g}. Матрицыг буцаан мөшгиж (traceback) оновчтой нийцүүлэлтийг гаргана.</p><p><b>ORF</b> — ATG-ээс эхэлж зогсох кодон (TAA, TAG, TGA) хүртэлх уншигдах хүрээ; 6 хүрээг (3 урагш, 3 урвуу-нөхөх) шалгана.</p><p>Мутацийн төрөл: синоним, <b>missense</b> (амин хүчил солигдох), <b>nonsense</b> (эрт зогсох), 3-т хуваагдахгүй индел → <b>хүрээ шилжилт</b>. GC агууламж = (G+C)/нийт·100%.</p>",
    steps: cr
      ? ["Зорилтот генийг секвенатороос уншиж ачаална (бэлэн)", "«PAM хайх» — NGG дарааллыг хоёр гинжнээс илрүүлнэ", "Нэр дэвшигч гидүүдээс GC 40–60%-тайг нь сонгоно", "«Off-target» — зохиомол геномд 1–4 зөрүүтэй сайтыг хайж MIT оноо тооцно", "«Зүсэх» — Cas9 рибонуклеопротейн хоёр гинжийг тасална", "Сонголтоо хүснэгтэд бүртгэж, хамгийн өвөрмөц гидыг тодорхойлно"]
      : ["Дээжийг секвенатораар уншина (бэлэн)", "Дээжийг сонгоно (тавиур дээрх сорьц дээр дарж болно)", "«Нийцүүлэх» — NW алгоритмаар лавлахтай харьцуулна", "Ялгааг HGVS тэмдэглэгээгээр уншиж, төрлийг тодорхойлно", "«ORF хайх» ба «Орчуулах» — уураг дахь нөлөөг шалгана", "Үр дүнг хүснэгтэд бүртгэж, дээжүүдийг харьцуулна"],
    params: cr
      ? [{ k: "gi", n: "Гид РНХ", opts: GUIDES.map((q, i) => [String(i), `g${i + 1} — ${q.pos + 1} нт (${q.st}), GC ${q.gc.toFixed(0)}%`]), v: "0" },
         { k: "mm", n: "Off-target зөрүүний дээд хязгаар", u: "нт", min: 1, max: 4, step: 1, v: 3 },
         { k: "spin", n: "Загварыг эргүүлэх", bool: true, v: true }]
      : [{ k: "sample", n: "Дээж", opts: Object.entries(SAMP).map(([k, v]) => [k, v[0]]), v: "A" },
         { k: "mm", n: "Зөрүүний торгууль (mismatch)", min: -4, max: -1, step: 1, v: -1 },
         { k: "gp", n: "Завсрын торгууль (gap)", min: -6, max: -1, step: 1, v: -2 },
         { k: "minaa", n: "ORF-ийн доод урт", u: "а.х", min: 5, max: 35, step: 5, v: 25 }],
    actions: cr
      ? [{ k: "scan", n: "PAM хайх", icon: "search", pri: true }, { k: "offt", n: "Off-target", icon: "shuffle" }, { k: "cut", n: "Зүсэх", icon: "zap" }, { k: "rec", n: "Бүртгэх", icon: "rec" }]
      : [{ k: "align", n: "Нийцүүлэх", icon: "play", pri: true }, { k: "orf", n: "ORF хайх", icon: "search" }, { k: "prot", n: "Орчуулах", icon: "eye" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: cr ? { x: "Гид", y: "Оноо", lines: [{ y: 60, n: "сайн ≥ 60", c: "#16a34a" }] }
      : { x: "Байрлал, нт", y: "GC агууламж, %", yr: [0, 100], type: "line", series: [{ n: "Лавлах", c: "#94a3b8" }, { n: "Дээж", c: "#2563eb" }], lines: [{ y: 50, n: "50%", c: "#16a34a" }] },
    cols: cr ? ["Гид", "Байрлал", "GC, %", "Үр ашиг", "Өвөрмөц"] : ["Дээж", "Таарц, %", "Оноо", "Мутаци", "Үр нөлөө"],
    view: { pos: [1.2, 5.6, 11.5], target: [-0.9, 2.4, 0] },
    reset() {
      al = null; orf = []; ev = []; prot = false; off = null; gap = 0; cutT = -1; scan = 0; dirty = true;
      X.plotClear(); X.result(null); X.step(0);
      helixSet(cr ? (gd()?.g || REF) : samp());
      if (cr) { X.bars(GUIDES.map((q, i) => ["g" + (i + 1), q.eff, q === gd() ? "#7c3aed" : "#c4b5fd"])); cap.set(["gX ачаалагдлаа", GUIDES.length + " нэр дэв"]); sq.scr.set(["ДУУССАН", REF.length + " нт"]); }
      else { const S = samp(), pr = [], ps = []; for (let i = 0; i + 20 <= REF.length; i += 2) pr.push([i + 10, +gcOf(REF.substr(i, 20)).toFixed(1)]); for (let i = 0; i + 20 <= S.length; i += 2) ps.push([i + 10, +gcOf(S.substr(i, 20)).toFixed(1)]); X.plotSet(0, pr); X.plotSet(1, ps); sq.scr.set([SAMP[X.p.sample][0], S.length + " нт  Q40"]); }
    },
    onParam(k) {
      dirty = true;
      if (cr) { if (k === "gi") { off = null; helixSet(gd().g); X.bars(GUIDES.map((q, i) => ["g" + (i + 1), q.eff, q === gd() ? "#7c3aed" : "#c4b5fd"])); } if (k === "mm" && off) off = offTargets(gd().g, +X.p.mm); return; }
      if (k === "sample") { al = null; ev = []; prot = false; X.result(null); this.reset(); }
      else if (k === "minaa") orf = orf.length ? orfs(samp(), +X.p.minaa) : [];
      else if (al) this.onAction("align");
    },
    onAction(k) {
      dirty = true;
      if (cr) {
        if (k === "scan") { scan = 1.2; X.step(1); X.step(2); cap.set(["PAM: NGG", GUIDES.length + " сайт"]); X.note(`${GUIDES.length} нэр дэвшигч гид олдлоо`); }
        else if (k === "offt") {
          off = offTargets(gd().g, +X.p.mm); X.step(3);
          const G = gd(); X.result(`Гид g${GUIDES.indexOf(G) + 1} (${G.st} гинж, ${G.pos + 1} нт): үр ашиг <b>${G.eff}/100</b>, өвөрмөц байдал <b>${off.spec.toFixed(1)}/100</b>, ${X.p.mm} хүртэл зөрүүтэй <b>${off.n}</b> боломжит off-target (хамгийн өндөр нь ${off.top[0] ? off.top[0].sc.toFixed(1) : 0}%). ${off.spec > 70 ? "Хэрэглэхэд тохиромжтой." : off.spec > 40 ? "Дунд зэрэг — хоёр дахь гидээр баталгаажуулна." : "Өвөрмөц байдал бага — өөр гид сонгоно уу."}`);
        } else if (k === "cut") { if (!off) X.note("Эхлээд off-target шинжилгээ хийвэл зохино", true); cutT = 0; X.step(4); casMat.emissiveIntensity = 1.4; }
        else if (k === "rec") { const G = gd(); X.row([`g${GUIDES.indexOf(G) + 1}`, G.pos + 1, +G.gc.toFixed(0), G.eff, off ? +off.spec.toFixed(1) : "—"]); X.step(5); }
        return;
      }
      if (k === "align") {
        const S = samp(); al = nw(REF, S, 2, +X.p.mm, +X.p.gp); ev = diffs(al.A, al.B); scan = 1.2; X.step(1); X.step(2); X.step(3);
        const bad = ev.map(hgvs).filter((h) => /frameshift|nonsense|missense|шилжилт|утгагүй|утга/.test(h.eff));
        X.result(`${SAMP[X.p.sample][0]}: таарц <b>${ident().toFixed(1)}%</b>, оноо ${al.score}, ${ev.length} хувилбар — ${ev.map((e) => hgvs(e).h).join(", ")}. Нөлөө: <b>${ev.map((e) => hgvs(e).eff).join("; ")}</b>${bad.length ? " — уургийн бүтэц алдагдана." : "."}`);
        helixSet(S);
      } else if (k === "orf") { orf = orfs(samp(), +X.p.minaa); prot = false; X.step(4); X.note(orf.length ? `${orf.length} ORF олдлоо` : "ORF олдсонгүй — доод уртыг багасгана уу", !orf.length); }
      else if (k === "prot") { prot = !prot; X.step(4); }
      else if (k === "rec") { const e0 = ev[0] ? hgvs(ev[0]) : null; X.row([SAMP[X.p.sample][0], +ident().toFixed(1), al ? al.score : "—", ev.length ? ev.map((e) => hgvs(e).h).join(" ") : "—", e0 ? e0.eff : "—"]); X.step(5); }
    },
    tick(dt) {
      tAll += dt;
      if (!cr || X.p.spin !== false) hg.rotation.y += dt * 0.5;
      if (scan > 0) { scan -= dt; const p = 1 - scan / 1.2; cap.set((c, W, H) => { c.fillStyle = "#020617"; c.fillRect(0, 0, W, H); for (let i = 0; i < 4; i++) { c.strokeStyle = ["#22c55e", "#3b82f6", "#f59e0b", "#ef4444"][i]; c.lineWidth = 2; c.beginPath(); for (let x = 0; x < W * p; x += 3) c.lineTo(x, H * (0.2 + 0.2 * i) + Math.sin(x * 0.4 + i * 2 + tAll) * 6 * (0.4 + Math.random() * 0.6)); c.stroke(); } }); }
      if (cr) {
        if (cas) { cas.position.y = 1.0 + (cutT >= 0 && cutT < 0.6 ? lerp(2.2, 0.1, cutT / 0.6) : cutT >= 0 ? 0.1 : 2.2 + Math.sin(tAll * 1.3) * 0.25); cas.rotation.y = tAll * 0.7; }
        if (cutT >= 0) { cutT += dt; gap = clamp((cutT - 0.6) * 1.2, 0, 0.55); if (casMat) casMat.emissiveIntensity = Math.max(0, 1.4 - cutT); if (cutT > 3.2) { cutT = -1; gap = 0; } helixSet(gd().g, gap, 11); }
      }
      if (g10(dt) && (dirty || scan > 0 || cutT >= 0)) { dirty = false; draw(); lblS.set(cr ? `g${GUIDES.indexOf(gd()) + 1} · GC ${gd().gc.toFixed(0)}%` : `${ident().toFixed(1)}% таарц`); }
    },
    read: () => cr
      ? [["Нэр дэвшигч", GUIDES.length], ["Гид", "g" + (GUIDES.indexOf(gd()) + 1)], ["GC", gd().gc.toFixed(0), "%"], ["Үр ашиг", gd().eff, "/100"], ["Өвөрмөц", off ? off.spec.toFixed(1) : "—", off ? "/100" : ""]]
      : [["Урт", samp().length, "нт"], ["GC", gcOf(samp()).toFixed(1), "%"], ["Таарц", al ? ident().toFixed(1) : "—", al ? "%" : ""], ["Хувилбар", ev.length], ["ORF", orf.length ? orf[0].aa : "—", orf.length ? "а.х" : ""]],
    busy: () => scan > 0 || cutT >= 0,
    snap: () => ({ a: !!al, o: orf.length, p: prot, f: !!off }),
    load(s) { if (!s) return; if (s.a && !al) inst.onAction("align"); if (s.o && !orf.length) orf = orfs(samp(), +X.p.minaa); prot = !!s.p; if (s.f && !off && cr) off = offTargets(gd().g, +X.p.mm); dirty = true; },
  };
  return inst;
};
/* ======================= pop — популяцийн динамик (Лотка–Вольтерра + логистик, Холлинг II) ======================= */
M.pop = (X) => {
  const T = X.T;
  // Монголын хээрийн хоёр хос: махчин–идэш (500 км² талбайн загвар)
  const PR = {
    wolf: { prey: "Туулай", pred: "Чоно", e: 0.0018, h: 600, c: 320, m: 0.35, r: 1.2, K: 5000, N0: 1500, P0: 6, pc: "#d6c3a5", qc: "#6b7280", div: 30 },
    eagle: { prey: "Зурам", pred: "Бүргэд", e: 0.004, h: 800, c: 180, m: 0.5, r: 2.2, K: 12000, N0: 3000, P0: 20, pc: "#b08968", qc: "#44403c", div: 80 },
  };
  const C = () => PR[X.p.pair] || PR.wolf;

  /* ---- 3D: хээрийн загвар (диорама) ---- */
  const land = X.add(X.rbox(13.4, 0.3, 6.2, 0.14, "#8ba05f", { r: 0.95 }), 0, 0, -0.2);
  X.tag(land, "Хээрийн судалгааны талбай — 500 км²");
  const LY = 0.3;
  for (const [hx, hz, hr, hh] of [[-5.2, -2.2, 2.6, 0.55], [4.6, -2.4, 3.1, 0.7], [0.6, -2.7, 2.2, 0.4]]) {
    const hill = X.add(X.sphere(hr, "#9bb06a", { seg: 16 }), hx, LY - hr * 0.55, hz); hill.scale.set(1, hh / hr, 0.7);
  }
  const gt = merge(T, [tf(new T.ConeGeometry(0.045, 0.3, 4), (g) => g.translate(0, 0.15, 0)), tf(new T.ConeGeometry(0.04, 0.22, 4), (g) => { g.rotateZ(0.5); g.translate(0.05, 0.11, 0.02); })]);
  const grass = swarm(X, gt, "#7a9150", 220, { flat: true, shadow: false, r: 0.9 });
  const D = new T.Object3D();
  { const r = rng(7); for (let i = 0; i < 220; i++) { D.position.set(-6.4 + r() * 12.8, LY, -3.1 + r() * 6); D.rotation.set(0, r() * TAU, 0); D.scale.setScalar(0.7 + r() * 0.9); D.updateMatrix(); grass.setMatrixAt(i, D.matrix); } grass.instanceMatrix.needsUpdate = true; }
  // гэр, хашаа — хүний үйл ажиллагааны хүрээ
  const ger = new T.Group(); X.add(ger, -5.4, LY, 1.9);
  ger.add(X.cyl(0.52, 0.56, 0.42, "#f8fafc", { r: 0.85 }));
  const roof = X.cyl(0.08, 0.6, 0.3, "#e2e8f0", { r: 0.85 }); roof.position.y = 0.42; ger.add(roof);
  const dr = X.box(0.2, 0.26, 0.04, "#f97316"); dr.position.set(0, 0, 0.56); ger.add(dr); X.tag(ger, "Малчны гэр — ажиглалтын бааз");
  for (let i = 0; i < 7; i++) { const p = X.add(X.cyl(0.03, 0.03, 0.34, "#8b5a2b"), -3.1 + i * 0.45, LY, 2.75); if (i) X.add(X.box(0.45, 0.03, 0.03, "#8b5a2b"), -3.33 + i * 0.45, LY + 0.26, 2.75); }
  // амьтад (instanced)
  const hareG = merge(T, [tf(new T.SphereGeometry(0.1, 10, 8), (g) => { g.scale(1.3, 0.9, 1); g.translate(0, 0.1, 0); }), tf(new T.SphereGeometry(0.055, 8, 6), (g) => g.translate(0.11, 0.17, 0)), tf(new T.BoxGeometry(0.02, 0.1, 0.035), (g) => g.translate(0.1, 0.27, 0.03)), tf(new T.BoxGeometry(0.02, 0.1, 0.035), (g) => g.translate(0.1, 0.27, -0.03))]);
  const wolfG = merge(T, [tf(new T.SphereGeometry(0.13, 10, 8), (g) => { g.scale(1.7, 0.8, 0.85); g.translate(0, 0.16, 0); }), tf(new T.SphereGeometry(0.08, 8, 6), (g) => g.translate(0.2, 0.22, 0)), tf(new T.ConeGeometry(0.04, 0.18, 6), (g) => { g.rotateZ(1.1); g.translate(-0.24, 0.2, 0); }), tf(new T.BoxGeometry(0.03, 0.14, 0.03), (g) => g.translate(0.1, 0.07, 0.07)), tf(new T.BoxGeometry(0.03, 0.14, 0.03), (g) => g.translate(-0.12, 0.07, -0.07))]);
  const NH = 46, NW = 16;
  const hares = swarm(X, hareG, PR.wolf.pc, NH, { r: 0.85, flat: true });
  const wolves = swarm(X, wolfG, PR.wolf.qc, NW, { r: 0.8, flat: true });
  X.tag(hares, "Идэш (нэг дүрс = хэдэн зуун бодгаль)"); X.tag(wolves, "Махчин");
  const A = Array.from({ length: NH + NW }, (_, i) => ({ x: -6 + Math.random() * 12, z: -2.8 + Math.random() * 5.6, a: Math.random() * TAU, v: 0.25 + Math.random() * 0.5, ph: Math.random() * TAU, w: i >= NH }));
  // хээрийн тооллогын төхөөрөмж
  const dev = X.device({ w: 1.7, h: 1.0, d: 0.9, color: "#1f2937", label: "", screen: { w: 1.4, h: 0.6, y: 0.72, px: 256, bg: "#07131f", fg: "#7dffb2" }, knobs: [[0, 0.16, "#f59e0b"]] });
  X.add(dev.g, 5.6, 0, 2.3, -0.3); X.tag(dev.g, "Хээрийн тооллогын бүртгэгч (радио ошейник, камерын урхи)");
  const mast = X.add(X.cyl(0.04, 0.05, 2.4, "#94a3b8", { m: 0.7 }), 5.0, 0, 1.5);
  X.add(X.box(0.22, 0.14, 0.3, "#334155"), 5.0, 2.3, 1.62); X.tag(mast, "Камерын урхи, антен");
  X.label("Хээрийн загвар — Монгол орны хээр", [0, 1.6, -3.0]);
  const lblN = X.label("", [-2.2, 1.3, 2.6], { cls: "big" });
  const ov = X.overlay({ title: "Фазын диаграм (N–P)", w: 300, h: 300 });

  /* ---- загвар: dN/dt = rN(1−N/K) − P·cN/(N+h);  dP/dt = P(εcN/(N+h) − m) ---- */
  let N = 1500, P = 6, t = 0, run = false, hist = [], trail = [], peak = 0, dirty = true;
  const g10 = gate(10), g5 = gate(5);
  const der = (n, p) => { const K = +X.p.K, c = +X.p.c, cf = C(), f = c * n / (n + cf.h); return [+X.p.r * n * (1 - n / K) - p * f, p * (cf.e * f - +X.p.m)]; };
  function rk4(dt) {
    const [a1, b1] = der(N, P), [a2, b2] = der(N + a1 * dt / 2, P + b1 * dt / 2), [a3, b3] = der(N + a2 * dt / 2, P + b2 * dt / 2), [a4, b4] = der(N + a3 * dt, P + b3 * dt);
    N = Math.max(0, N + dt / 6 * (a1 + 2 * a2 + 2 * a3 + a4)); P = Math.max(0, P + dt / 6 * (b1 + 2 * b2 + 2 * b3 + b4)); t += dt;
    if (N < 1) N = 0; if (P < 0.05) P = 0;
  }
  const eq = () => { const cf = C(), ec = cf.e * +X.p.c, ns = ec > +X.p.m ? +X.p.m * cf.h / (ec - +X.p.m) : Infinity;
    return { N: ns, P: isFinite(ns) && ns < +X.p.K ? +X.p.r * ns * (1 - ns / +X.p.K) * (ns + cf.h) / (+X.p.c * ns) : 0 }; };
  function drawOv() {
    const c = ov.ctx, W = ov.W, H = ov.H, cf = C(), E = eq(), K = +X.p.K;
    c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    const pmax = Math.max(6, peak * 1.15, E.P * 1.6);
    const S = mplot(c, 0, 6, W, H - 6, [
      { pts: trail, c: "#38bdf8", w: 2 },
      { pts: [[N, P]], c: "#f43f5e", dots: 5 },
      { pts: Array.from({ length: 41 }, (_, i) => { const n = Math.max(1, K * i / 40); return [n, +X.p.r * n * (1 - n / K) * (n + cf.h) / (+X.p.c * n)]; }), c: "#22c55e", w: 2, dash: [6, 4] },
      ...(isFinite(E.N) ? [{ pts: [[E.N, 0], [E.N, pmax]], c: "#f59e0b", w: 2, dash: [6, 4] }] : []),
    ], { xr: [0, K], yr: [0, pmax], l: 40, b: 24, fs: 13, nx: 4, ny: 4, xl: "идэш N", yl: "махчин P" });
    txt(c, `${cf.prey} ${Math.round(N)} · ${cf.pred} ${P.toFixed(1)}`, W / 2, 10, { f: F(13, 800), c: "#cbd5e1", a: "center" });
    if (isFinite(E.N) && E.P > 0) { c.fillStyle = "#f59e0b"; c.beginPath(); c.arc(S.sx(Math.min(E.N, K)), S.sy(Math.min(E.P, pmax)), 4, 0, TAU); c.fill(); }
  }
  function drawDev() {
    const cf = C();
    dev.scr.set([`${cf.prey.slice(0, 6)} ${Math.round(N)}`, `${cf.pred.slice(0, 6)} ${P.toFixed(1)}`, `t = ${t.toFixed(1)} жил`]);
  }

  const inst = {
    title: "Махчин–идэшний популяцийн динамик (Монголын хээр)",
    goal: "Логистик өсөлт ба Холлинг II махчлалын загвараар махчин–идэшний тооны хэлбэлзлийг судалж, тэнцвэрийн цэг, хязгаарлагдмал мөчлөгийг тодорхойлох.",
    kit: ["Хээрийн тооллогын өгөгдөл (камерын урхи, радио ошейник)", "500 км² судалгааны талбайн загвар", "Лотка–Вольтеррагийн загварын программ", "RK4 интегралчлагч", "Фазын диаграмын дэлгэц"],
    theory: "<p>Идэш (N) логистикээр өсөж, махчин (P) Холлингийн <b>II төрлийн</b> функциональ хариутай:</p><p><b>dN/dt = rN(1 − N/K) − P·cN/(N+h)</b><br><b>dP/dt = P·(εcN/(N+h) − m)</b></p><p>r — идэшний өсөх хурд (1/жил), K — орчны багтаамж, c — нэг махчны жилийн дээд хэрэглээ, h — хагас ханалтын нягт, ε — идэшийг үр төлд хувиргах коэффициент, m — махчны үхлийн хурд.</p><p>Тэнцвэр: <b>N* = mh/(εc − m)</b>, <b>P* = rN*(1 − N*/K)(N*+h)/(cN*)</b>. K томрох тусам тэнцвэр тогтворгүй болж <b>хязгаарлагдмал мөчлөг</b> (баяжилтын парадокс) үүснэ — тоо толгой их далайцтай хэлбэлзэнэ.</p>",
    steps: ["Судалгааны талбай, хос зүйлээ сонгоно", "Эхний тоо толгой, параметрийг тохируулна", "«Ажиллуулах» — загварыг жилээр гүйлгэнэ", "Цаг хугацааны муруй ба фазын диаграмыг ажиглана", "«Зуд» зэрэг цочролын нөлөөг шалгана", "Тэнцвэрийн цэгийг тооцоолж хүснэгтэд бүртгэнэ"],
    params: [
      { k: "pair", n: "Хос зүйл", opts: [["wolf", "Чоно – туулай"], ["eagle", "Бүргэд – зурам"]], v: "wolf" },
      { k: "r", n: "Идэшний өсөх хурд r", u: "1/жил", min: 0.3, max: 3, step: 0.1, v: 1.2 },
      { k: "K", n: "Орчны багтаамж K", u: "бодгаль", min: 1000, max: 12000, step: 500, v: 5000 },
      { k: "c", n: "Махчны хэрэглээ c", u: "идэш/жил", min: 80, max: 400, step: 10, v: 320 },
      { k: "m", n: "Махчны үхлийн хурд m", u: "1/жил", min: 0.1, max: 0.9, step: 0.05, v: 0.35 },
    ],
    actions: [{ k: "run", n: "Ажиллуулах", icon: "play", pri: true }, { k: "yr", n: "+1 жил", icon: "plus" }, { k: "shock", n: "Зуд (−40%)", icon: "bolt" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Хугацаа, жил", y: "Тоо толгой", type: "line", series: [{ n: "Идэш", c: "#16a34a" }, { n: "Махчин ×100", c: "#b91c1c" }] },
    cols: ["t, жил", "Идэш", "Махчин", "N* тэнцвэр", "P* тэнцвэр"],
    view: { pos: [0.5, 7.2, 11.5], target: [0, 0.8, 0] },
    reset() {
      const cf = C(); N = cf.N0; P = cf.P0; t = 0; run = false; hist = []; trail = []; peak = P; dirty = true;
      X.act("run", { n: "Ажиллуулах", icon: "play", on: false }); X.plotClear(); X.result(null); X.step(0); X.step(1);
      hares.material.color.copy(X.col(cf.pc)); wolves.material.color.copy(X.col(cf.qc));
      X.plot(0, 0, Math.round(N)); X.plot(1, 0, +(P * 100).toFixed(0)); drawDev(); drawOv();
    },
    onParam(k) {
      dirty = true;
      if (k === "pair") { const cf = C(); X.setParam("r", cf.r); X.setParam("K", cf.K); X.setParam("c", cf.c); X.setParam("m", cf.m); this.reset(); }
    },
    onAction(k) {
      dirty = true;
      if (k === "run") { run = !run; X.act("run", { n: run ? "Зогсоох" : "Ажиллуулах", icon: run ? "pause" : "play", on: run }); if (run) X.step(2); }
      else if (k === "yr") { for (let i = 0; i < 20; i++) { rk4(0.05); } X.step(2); hist.push([t, N, P]); X.plot(0, +t.toFixed(2), Math.round(N)); X.plot(1, +t.toFixed(2), +(P * 100).toFixed(0)); }
      else if (k === "shock") { N *= 0.6; P *= 0.6; X.step(4); X.note("❄️ Зуд: хоёр популяци 40%-иар буурлаа"); }
      else if (k === "rec") { const E = eq(); X.row([+t.toFixed(1), Math.round(N), +P.toFixed(1), isFinite(E.N) ? Math.round(E.N) : "—", isFinite(E.N) ? +E.P.toFixed(1) : "—"]); X.step(5); }
    },
    tick(dt) {
      if (run) {
        const sub = 4, h = dt / sub; for (let i = 0; i < sub; i++) rk4(h);
        peak = Math.max(peak, P); dirty = true;
        if (t > 120) { run = false; X.act("run", { n: "Ажиллуулах", icon: "play", on: false }); }
      }
      // амьтдын хөдөлгөөн ба тоо
      const cf = C(), nh = clamp(Math.round(N / cf.div), 0, NH), nw = clamp(Math.round(P), 0, NW);
      for (let i = 0; i < A.length; i++) {
        const a = A[i], on = a.w ? i - NH < nw : i < nh;
        if (!on) { D.scale.setScalar(0); D.position.set(0, -5, 0); D.updateMatrix(); (a.w ? wolves : hares).setMatrixAt(a.w ? i - NH : i, D.matrix); continue; }
        a.a += (Math.random() - 0.5) * dt * 3; a.x += Math.cos(a.a) * a.v * dt; a.z += Math.sin(a.a) * a.v * dt;
        if (a.x < -6.3 || a.x > 6.3) { a.a = Math.PI - a.a; a.x = clamp(a.x, -6.3, 6.3); }
        if (a.z < -3 || a.z > 2.9) { a.a = -a.a; a.z = clamp(a.z, -3, 2.9); }
        a.ph += dt * (a.w ? 7 : 11);
        D.position.set(a.x, LY + Math.abs(Math.sin(a.ph)) * (a.w ? 0.03 : 0.07), a.z);
        D.rotation.set(0, -a.a + Math.PI / 2, 0); D.scale.setScalar(a.w ? 1 : 0.95); D.updateMatrix();
        (a.w ? wolves : hares).setMatrixAt(a.w ? i - NH : i, D.matrix);
      }
      hares.instanceMatrix.needsUpdate = true; wolves.instanceMatrix.needsUpdate = true;
      if (g10(dt) && dirty) {
        drawOv(); drawDev(); lblN.set(`N ${Math.round(N)} · P ${P.toFixed(1)}`);
        trail.push([N, P]); if (trail.length > 400) trail.shift();
        if (!run) dirty = false;
      }
      if (run && g5(dt)) {
        X.plot(0, +t.toFixed(2), Math.round(N)); X.plot(1, +t.toFixed(2), +(P * 100).toFixed(0)); hist.push([t, N, P]);
        if (hist.length > 30) {
          const E = eq(), last = hist.slice(-Math.min(hist.length, 200)).map((q) => q[1]), mn = Math.min(...last), mx = Math.max(...last);
          if (t > 6) X.result(N < 1 ? `Идэш устлаа (t = ${t.toFixed(0)} жил) — c хэт өндөр эсвэл K хэт бага.` : P < 0.1 ? `Махчин устлаа: εc = ${(C().e * +X.p.c).toFixed(2)} < m = ${X.p.m} учир махчин тогтож чадахгүй; идэш K = ${X.p.K} руу дөхнө.`
            : `Тэнцвэр: N* = <b>${Math.round(E.N)}</b>, P* = <b>${E.P.toFixed(1)}</b>. Сүүлийн ${(Math.min(hist.length, 200) / 5).toFixed(0)} жилд идэш ${Math.round(mn)}–${Math.round(mx)} хооронд ${mx / Math.max(1, mn) > 1.4 ? "хязгаарлагдмал мөчлөгөөр хэлбэлзэж" : "тогтвортой тэнцвэрт дөхөж"} байна.`);
        }
      }
    },
    read: () => { const cf = C(), E = eq(); return [["Хугацаа", t.toFixed(1), "жил"], [cf.prey, Math.round(N)], [cf.pred, P.toFixed(1)], ["N* тэнцвэр", isFinite(E.N) ? Math.round(E.N) : "—"], ["P* тэнцвэр", isFinite(E.N) && E.P > 0 ? E.P.toFixed(1) : "—"]]; },
    busy: () => run,
    snap: () => ({ N: +N.toFixed(1), P: +P.toFixed(2), t: +t.toFixed(2), r: run }),
    load(s) { if (!s) return; N = sNum(s.N, 0, 1e6, N); P = sNum(s.P, 0, 1e5, P); t = sNum(s.t, 0, 1e4, t); run = !!s.r; dirty = true; X.act("run", { n: run ? "Зогсоох" : "Ажиллуулах", icon: run ? "pause" : "play", on: run }); },
  };
  return inst;
};
/* ======================= mendel — Менделийн удамшил (Пуннетийн хүснэгт, χ²) ======================= */
M.mendel = (X) => {
  const T = X.T;
  // локус: [том үсэг, давамгай шинж, рецессив шинж, давамгай өнгө, рецессив өнгө]
  const LOC = { P: ["Ягаан цэцэг", "Цагаан цэцэг", "#ec4899", "#f8fafc"], R: ["Бөмбөлөг үр", "Үрчгэр үр", "#e8d8b0", "#d8c48c"], Y: ["Шар үр", "Ногоон үр", "#f5d547", "#8bb04f"] };
  const CROSS = {
    "m1": ["Моногибрид: Pp × Pp", "Pp", "Pp", ["P"]], "m2": ["Анализлах эрлийз: Pp × pp", "Pp", "pp", ["P"]], "m3": ["Цэвэр шугам: PP × pp", "PP", "pp", ["P"]],
    "d1": ["Дигибрид: RrYy × RrYy", "RrYy", "RrYy", ["R", "Y"]], "d2": ["Дигибрид анализ: RrYy × rryy", "RrYy", "rryy", ["R", "Y"]], "d3": ["F₁ гарган авах: RRYY × rryy", "RRYY", "rryy", ["R", "Y"]],
  };
  const C = () => CROSS[X.p.cross] || CROSS.m1;
  const loci = () => C()[3];
  const split = (gt) => { const o = []; for (let i = 0; i < gt.length; i += 2) o.push(gt.substr(i, 2)); return o; };
  const gametes = (gt) => { let out = [""]; for (const pr of split(gt)) out = out.flatMap((g) => [g + pr[0], g + pr[1]]); return out; };
  const norm = (g) => split(g).map((p) => p[0] === p[0].toUpperCase() ? p : p[1] === p[1].toUpperCase() ? p[1] + p[0] : p).join("");
  const cross2 = (a, b) => norm(a.split("").map((ch, i) => ch + b[i]).join(""));
  const pheno = (gt) => split(gt).map((p, i) => { const L = loci()[i], d = p.includes(L); return LOC[L][d ? 0 : 1]; }).join(", ");
  const pcol = (gt, i) => { const p = split(gt)[i], L = loci()[i]; return LOC[L][p.includes(L) ? 2 : 3]; };

  /* ---- 3D: вандуйн тарьц ба үрийн тавиур ---- */
  const tray = X.add(X.rbox(5.4, 0.3, 2.6, 0.08, "#8b5e3c", { r: 0.85 }), 2.4, 0, 1.2);
  X.tag(tray, "Үрийн тавиур — үр удмын фенотип");
  const CELL = 24, cols = 8, rows = 3;
  const seedR = swarm(X, new T.SphereGeometry(0.13, 12, 10), "#e8d8b0", CELL, { colors: true, r: 0.6 });
  const seedW = swarm(X, tf(new T.IcosahedronGeometry(0.14, 0), (g) => g.scale(1, 0.75, 1)), "#d8c48c", CELL, { colors: true, flat: true, r: 0.8 });
  X.tag(seedR, "Бөмбөлөг үр (давамгай R)"); X.tag(seedW, "Үрчгэр үр (рецессив rr)");
  const potG = new T.Group(); X.add(potG, -3.2, 0, 0.6);
  const PN = 12, flowers = swarm(X, new T.SphereGeometry(0.11, 10, 8), "#ec4899", PN, { parent: potG, colors: true, r: 0.5 });
  for (let i = 0; i < PN; i++) {
    const x = (i % 6) * 0.78 - 1.95, z = Math.floor(i / 6) * 1.0 - 0.5;
    potG.add(X.add(X.cyl(0.19, 0.15, 0.3, "#b45309", { r: 0.9 }), x, 0, z));
    const st = X.cyl(0.022, 0.03, 0.62, "#3f8f3f"); st.position.set(x, 0.3, z); potG.add(st);
    [-1, 1].forEach((s) => { const lf = X.sphere(0.09, "#4caf50", { seg: 8 }); lf.scale.set(1.5, 0.22, 0.8); lf.position.set(x + s * 0.11, 0.3 + 0.2 + s * 0.12, z); lf.rotation.z = s * 0.5; potG.add(lf); });
  }
  X.tag(potG, "Вандуйн тарьц (Pisum sativum) — цэцгийн өнгө");
  const D = new T.Object3D();
  const mon = desk(X, -0.3, -1.9, { w: 5.6, h: 3.4, tag: "Компьютер — Пуннетийн хүснэгт, χ² шалгуур" });
  const mag = X.add(X.cyl(0.28, 0.28, 0.03, X.glass()), 5.4, 0.9, 1.0); mag.rotation.x = 0.4;
  X.add(X.cyl(0.03, 0.03, 0.75, "#1f2937"), 5.72, 0.55, 1.26).rotation.z = -0.5;
  X.tag(mag, "Томруулагч шил");
  X.label("Эцэг эхийн эрлийзжүүлэлт", [-3.2, 1.9, 0.6]);
  const lblR = X.label("", [2.4, 1.1, 1.2], { cls: "big" });

  /* ---- тооцоо ---- */
  let kids = [], obs = {}, exp = {}, chi = 0, pv = 1, dirty = true, anim = 0;
  const g10 = gate(10);
  function table() { // Пуннетийн хүснэгт: мөр — эхийн, багана — эцгийн гамет
    const [, p1, p2] = C(), G1 = gametes(p1), G2 = gametes(p2), cells = G1.map((a) => G2.map((b) => cross2(a, b)));
    const pr = {}; cells.flat().forEach((g) => (pr[pheno(g)] = (pr[pheno(g)] || 0) + 1 / (G1.length * G2.length)));
    return { G1, G2, cells, pr };
  }
  function draw() {
    const c = mon.ctx, W = mon.W, H = mon.H, Tb = table(), [nm, p1, p2] = C();
    scr(c, W, H, "Пуннетийн хүснэгт — " + nm, `${kids.length} үр удам`, "#22c55e");
    const n = Tb.G1.length, gs = Math.min(64, 300 / n), x0 = 56, y0 = 96;
    txt(c, `♀ ${p1}`, 16, 80, { f: F(17, 800), c: "#f0abfc" }); txt(c, `♂ ${p2}`, x0, 72, { f: F(17, 800), c: "#93c5fd" });
    Tb.G2.forEach((g, j) => txt(c, g, x0 + gs * (j + 0.5), y0 - 14, { f: MONO(15, 700), c: "#93c5fd", a: "center" }));
    Tb.G1.forEach((g, i) => txt(c, g, x0 - 8, y0 + gs * (i + 0.5), { f: MONO(15, 700), c: "#f0abfc", a: "right" }));
    Tb.cells.forEach((row, i) => row.forEach((gt, j) => {
      const x = x0 + gs * j, y = y0 + gs * i;
      c.fillStyle = pcol(gt, 0); c.fillRect(x + 1, y + 1, gs - 2, gs - 2);
      if (loci().length > 1) { c.fillStyle = pcol(gt, 1); c.fillRect(x + 1, y + gs - 12, gs - 2, 11); }
      c.strokeStyle = "#0b1020"; c.lineWidth = 2; c.strokeRect(x + 1, y + 1, gs - 2, gs - 2);
      txt(c, gt, x + gs / 2, y + gs / 2 - 4, { f: MONO(Math.min(17, gs / 3.4), 800), c: "#1f2937", a: "center" });
    }));
    const px = x0 + gs * n + 28, pw = W - px - 16;
    panel(c, px, 60, pw, 170, "Хүлээгдэх фенотипийн харьцаа");
    Object.entries(Tb.pr).forEach(([k, v], i) => {
      txt(c, k, px + 14, 96 + i * 30, { f: F(16, 700), c: "#cbd5e1" });
      txt(c, `${(v * 16).toFixed(0)}/16 = ${(v * 100).toFixed(1)}%`, px + pw - 12, 96 + i * 30, { f: F(16, 800), c: "#4ade80", a: "right" });
    });
    panel(c, px, 242, pw, H - 258, "χ² шалгуур");
    if (!kids.length) txt(c, "«Эрлийзжүүлэх» товчийг дарна уу", px + 14, 290, { f: F(16), c: "#64748b" });
    else {
      const ks = Object.keys(exp), bw = (pw - 40) / ks.length;
      ks.forEach((k, i) => {
        const bx = px + 20 + bw * i, mx = Math.max(...ks.map((q) => Math.max(obs[q] || 0, exp[q]))) || 1, bh = H - 352;
        c.fillStyle = "#334155"; c.fillRect(bx + 4, 330 + bh - exp[k] / mx * bh, bw * 0.4, exp[k] / mx * bh);
        c.fillStyle = "#22c55e"; c.fillRect(bx + 4 + bw * 0.44, 330 + bh - (obs[k] || 0) / mx * bh, bw * 0.4, (obs[k] || 0) / mx * bh);
        txt(c, String(obs[k] || 0), bx + 4 + bw * 0.64, 322 + bh - (obs[k] || 0) / mx * bh, { f: F(14, 800), c: "#86efac", a: "center" });
        txt(c, k.split(",")[0].slice(0, 9), bx + bw * 0.44, H - 16, { f: F(13, 700), c: "#94a3b8", a: "center" });
      });
      txt(c, `χ² = ${chi.toFixed(2)}  df = ${Object.keys(exp).length - 1}  p = ${pv.toFixed(3)}`, px + 14, 276, { f: F(17, 800), c: pv > 0.05 ? "#4ade80" : "#f87171" });
      txt(c, pv > 0.05 ? "H₀ батлагдана (Менделийн харьцаанд нийцэж байна)" : "H₀ няцаагдана (p < 0.05)", px + 14, 302, { f: F(15, 700), c: "#94a3b8" });
      txt(c, "саарал — хүлээгдэх, ногоон — ажиглалт", px + pw - 12, 276, { f: F(13, 700), c: "#64748b", a: "right" });
    }
    mon.refresh();
    // хажуугийн самбарын Пуннетийн хүснэгт
    const th = "padding:4px 2px;background:#f1f5f9;color:#475569;font-weight:800", td = "padding:5px 2px;border:1px solid #fff;color:#1f2937;font-weight:800";
    X.ui(`<table style="border-collapse:collapse;width:100%;text-align:center;font:700 11.5px ui-monospace,Menlo,Consolas,monospace;table-layout:fixed">
      <caption style="padding-bottom:4px;font:800 12px Manrope,system-ui,sans-serif;color:#334155">Пуннетийн хүснэгт — ${nm}</caption>
      <tr><th style="${th}">♀ ╲ ♂</th>${Tb.G2.map((g) => `<th style="${th}">${g}</th>`).join("")}</tr>
      ${Tb.cells.map((row, i) => `<tr><th style="${th}">${Tb.G1[i]}</th>${row.map((gt) => `<td style="${td};background:${pcol(gt, 0)}${loci().length > 1 ? `;border-bottom:5px solid ${pcol(gt, 1)}` : ""}">${gt}</td>`).join("")}</tr>`).join("")}</table>
      <p style="margin:6px 0 0;font-size:12px;color:#64748b">Хүлээгдэх: ${Object.entries(Tb.pr).map(([k, v]) => `${k} ${(v * 16).toFixed(0)}/16`).join(" · ")}</p>`);
  }
  function stats() {
    const Tb = table(), N = kids.length; obs = {}; exp = {};
    for (const k of Object.keys(Tb.pr)) { obs[k] = 0; exp[k] = Tb.pr[k] * N; }
    for (const g of kids) obs[pheno(g)]++;
    chi = 0; for (const k of Object.keys(exp)) if (exp[k] > 0) chi += (obs[k] - exp[k]) ** 2 / exp[k];
    pv = chi2p(chi, Object.keys(exp).length - 1);
    X.bars(Object.keys(exp).map((k, i) => [k.split(",")[0].slice(0, 8), obs[k], ["#16a34a", "#f59e0b", "#2563eb", "#b91c1c"][i % 4]]));
  }
  function breed(n) {
    const [, p1, p2] = C(), G1 = gametes(p1), G2 = gametes(p2);
    for (let i = 0; i < n; i++) kids.push(cross2(G1[(Math.random() * G1.length) | 0], G2[(Math.random() * G2.length) | 0]));
    stats(); show(); anim = 0.6; dirty = true;
  }
  function show() {
    const last = kids.slice(-CELL), di = loci().length > 1;
    for (let i = 0; i < CELL; i++) {
      const gt = last[i], on = !!gt, round = !di || split(gt || "RR")[0].includes("R");
      const x = 2.4 + ((i % cols) - (cols - 1) / 2) * 0.62, z = 1.2 + (Math.floor(i / cols) - (rows - 1) / 2) * 0.72;
      [seedR, seedW].forEach((im, k) => {
        const vis = on && (k === 0 ? round : !round);
        D.position.set(x, vis ? 0.42 : -9, z); D.rotation.set(0, i * 1.1, 0); D.scale.setScalar(vis ? 1 : 0); D.updateMatrix();
        im.setMatrixAt(i, D.matrix);
        if (vis) im.setColorAt(i, ccol(X, di ? pcol(gt, 1) : pcol(gt, 0)));
      });
    }
    seedR.instanceMatrix.needsUpdate = true; seedW.instanceMatrix.needsUpdate = true;
    if (seedR.instanceColor) seedR.instanceColor.needsUpdate = true; if (seedW.instanceColor) seedW.instanceColor.needsUpdate = true;
    for (let i = 0; i < PN; i++) {
      const gt = kids[kids.length - 1 - i];
      D.position.set((i % 6) * 0.78 - 1.95, 0.92, Math.floor(i / 6) * 1.0 - 0.5); D.scale.setScalar(gt ? 1 : 0.0001); D.updateMatrix();
      flowers.setMatrixAt(i, D.matrix); if (gt) flowers.setColorAt(i, ccol(X, di ? pcol(gt, 0) : pcol(gt, 0)));
    }
    flowers.instanceMatrix.needsUpdate = true; if (flowers.instanceColor) flowers.instanceColor.needsUpdate = true;
  }

  return {
    title: "Менделийн удамшил — Пуннетийн хүснэгт ба χ² шалгуур",
    goal: "Моно- ба дигибрид эрлийзжүүлэлтийн үр удмыг загварчилж, ажиглагдсан хуваарилалтыг Менделийн онолын харьцаатай χ² шалгуураар харьцуулах.",
    kit: ["Вандуйн (Pisum sativum) цэвэр шугам", "Үрийн тавиур, томруулагч шил", "Пуннетийн хүснэгтийн программ", "χ² тархалтын хүснэгт (α = 0.05)"],
    theory: "<p><b>Мендель I (хуваагдлын хууль):</b> гетерозигот Pp × Pp → фенотипээр <b>3 : 1</b>, генотипээр 1 : 2 : 1.</p><p><b>Мендель II (бие даасан хуваарилалтын хууль):</b> хоёр локус бие даан хуваагдвал RrYy × RrYy → <b>9 : 3 : 3 : 1</b>. Анализлах эрлийз (RrYy × rryy) → <b>1 : 1 : 1 : 1</b>.</p><p>Гамет: n гетерозигот локустай бол 2ⁿ төрлийн гамет. Пуннетийн хүснэгтийн нүд бүр ижил магадлалтай.</p><p><b>χ² = Σ (O − E)² / E</b>, эрх чөлөөний зэрэг df = k − 1. p &gt; 0.05 бол ажиглалт онолын харьцаанаас статистикийн хувьд ялгарахгүй (H₀ батлагдана). χ²<sub>0.05</sub>: df=1 → 3.84; df=3 → 7.81.</p>",
    steps: ["Эрлийзжүүлэлтийн төрлөө сонгоно", "Гамет ба Пуннетийн хүснэгтийг байгуулж, хүлээгдэх харьцааг тооцно", "«Эрлийзжүүлэх» — санамсаргүй үр удам гаргана", "Фенотипийг тоолж ажиглалтыг хүлээгдэхтэй харьцуулна", "χ² ба p утгыг тооцож таамаглалыг шалгана", "Үр дүнг хүснэгтэд бүртгэж, түүврийн хэмжээний нөлөөг дүгнэнэ"],
    params: [
      { k: "cross", n: "Эрлийзжүүлэлт", opts: Object.entries(CROSS).map(([k, v]) => [k, v[0]]), v: "m1" },
      { k: "n", n: "Нэг удаад гарах үр удам", u: "ш", min: 8, max: 200, step: 8, v: 40 },
    ],
    actions: [{ k: "breed", n: "Эрлийзжүүлэх", icon: "shuffle", pri: true }, { k: "add", n: "+200 үр удам", icon: "plus" }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "clr", n: "Цэвэрлэх", icon: "reset" }],
    chart: { x: "Фенотип", y: "Ажиглагдсан тоо" },
    cols: ["Эрлийз", "n", "Ажиглагдсан харьцаа", "χ²", "p"],
    view: { pos: [0.6, 6.4, 11.0], target: [0, 1.4, 0] },
    reset() { kids = []; obs = {}; exp = {}; chi = 0; pv = 1; dirty = true; X.plotClear(); X.result(null); X.step(0); X.step(1); show(); draw(); },
    onParam(k) { if (k === "cross") this.reset(); dirty = true; },
    onAction(k) {
      dirty = true;
      if (k === "breed") { breed(+X.p.n); X.step(2); X.step(3); X.step(4); }
      else if (k === "add") { breed(200); X.step(2); }
      else if (k === "clr") { kids = []; obs = {}; exp = {}; chi = 0; pv = 1; X.plotClear(); X.result(null); show(); }
      else if (k === "rec") {
        if (!kids.length) return X.note("Эхлээд үр удам гаргана уу", true);
        const ks = Object.keys(exp), mn = Math.min(...ks.map((q) => obs[q] || 0.5));
        X.row([C()[0].split(":")[1].trim(), kids.length, ks.map((q) => ((obs[q] || 0) / mn).toFixed(1)).join(" : "), +chi.toFixed(2), +pv.toFixed(3)]); X.step(5);
      }
      if (kids.length) {
        const ks = Object.keys(exp), mn = Math.min(...ks.map((q) => obs[q] || 0.5));
        X.result(`n = ${kids.length}: ажиглагдсан харьцаа <b>${ks.map((q) => ((obs[q] || 0) / mn).toFixed(1)).join(" : ")}</b>, онолын ${ks.map((q) => (exp[q] / Math.min(...ks.map((z) => exp[z]))).toFixed(0)).join(" : ")}. χ² = <b>${chi.toFixed(2)}</b> (df = ${ks.length - 1}), p = <b>${pv.toFixed(3)}</b> — ${pv > 0.05 ? "Менделийн загварт нийцэж байна." : "онолын харьцаанаас статистикийн хувьд ялгаатай (түүврийн хэмжээг нэмэх хэрэгтэй)."}`);
      }
    },
    tick(dt) {
      if (anim > 0) { anim -= dt; potG.position.y = Math.max(0, Math.sin(anim * 10) * 0.05); }
      if (g10(dt) && dirty) { dirty = false; draw(); lblR.set(kids.length ? `n = ${kids.length} · χ² ${chi.toFixed(2)}` : "үр удам алга"); }
    },
    read: () => { const ks = Object.keys(exp); return [["Үр удам", kids.length], ["Фенотип", ks.length || Object.keys(table().pr).length], ["χ²", kids.length ? chi.toFixed(2) : "—"], ["p утга", kids.length ? pv.toFixed(3) : "—"], ["Дүгнэлт", !kids.length ? "—" : pv > 0.05 ? "нийцэж байна" : "ялгаатай"]]; },
    busy: () => anim > 0,
    snap: () => ({ k: kids.slice(-400) }),
    load(s) { if (!s) return; const ok = new Set(table().cells.flat()); // зөвхөн энэ эрлийзжүүлэлтээс гарах боломжтой генотип
      kids = (Array.isArray(s.k) ? s.k.slice(-400) : []).filter((g) => typeof g === "string" && ok.has(g)); if (kids.length) stats(); show(); dirty = true; },
  };
};
/* ======================= nuke — цөмийн реакторын кинетик ======================= */
M.nuke = (X) => {
  const T = X.T;
  // 6 бүлэг хоцрогдсон нейтрон (U-235, дулааны спектр)
  const BI = [2.1e-4, 1.41e-3, 1.27e-3, 2.55e-3, 7.4e-4, 2.7e-4], LI = [0.0124, 0.0305, 0.111, 0.301, 1.14, 3.01];
  const BET = sum(BI), GEN = 2e-5; // ⟨Λ⟩ — нейтроны үе (с)
  const P0 = 1000e6, TIN = 290, ALT = -2.5e-5, ALF = -2.0e-5; // МВт, °C, буцах холбооны коэффициент (1/°C)

  /* ---- 3D: реакторын цөм ---- */
  const vesselH = 4.2, vg = new T.Group(); X.add(vg, -2.2, 0, 0);
  vg.add(X.cyl(1.9, 1.9, 0.3, "#64748b", { m: 0.8, r: 0.35 }));
  const wall = new T.Mesh(new T.CylinderGeometry(1.85, 1.85, vesselH, 40, 1, true), own(X, "#9fb3c8", { op: 0.22, r: 0.1, m: 0.6, side: 1 }));
  wall.position.y = 0.3 + vesselH / 2; vg.add(wall); X.tag(wall, "Реакторын сав — ус (зохицуулагч, хөргөгч)");
  const water = new T.Mesh(new T.CylinderGeometry(1.8, 1.8, vesselH - 0.4, 32), glowM(X, "#1e6fd9", 0.18));
  water.position.y = 0.3 + (vesselH - 0.4) / 2; vg.add(water);
  const cher = new T.Mesh(new T.CylinderGeometry(1.5, 1.2, 3.4, 24, 1, true), glowM(X, "#5fd8ff", 0));
  cher.position.y = 1.9; vg.add(cher); X.tag(cher, "Черенковын цэнхэр туяа (нейтроны урсгалтай пропорциональ)");
  // түлшний угсармал (7×7 сараалж, 29 ширхэг)
  const FP = []; for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { const r = Math.hypot(i, j); if (r <= 3.1) FP.push([i * 0.42, j * 0.42, r]); }
  const fuel = swarm(X, new T.CylinderGeometry(0.12, 0.12, 3.0, 8), "#3f4a5a", FP.length, { parent: vg, r: 0.4, m: 0.6, e: "#ff5a1f", ei: 0 });
  const D = new T.Object3D();
  FP.forEach(([x, z], i) => { D.position.set(x, 0.5 + 1.5, z); D.rotation.set(0, 0, 0); D.scale.setScalar(1); D.updateMatrix(); fuel.setMatrixAt(i, D.matrix); });
  fuel.instanceMatrix.needsUpdate = true; X.tag(fuel, "Түлшний угсармал (UO₂, ¹²⁵ баяжилт 4%)");
  // удирдах саваа — 9 ширхэг, дээрээс буух
  const CR = [[0, 0], [-1.05, -1.05], [1.05, -1.05], [-1.05, 1.05], [1.05, 1.05], [0, -1.26], [0, 1.26], [-1.26, 0], [1.26, 0]];
  const rods = swarm(X, new T.CylinderGeometry(0.1, 0.1, 3.2, 8), "#1f2937", CR.length, { parent: vg, r: 0.3, m: 0.85 });
  X.tag(rods, "Удирдах саваа (B₄C) — гүн нь k_eff-ийг тодорхойлно");
  const lid = X.cyl(1.95, 1.95, 0.26, "#94a3b8", { m: 0.85, r: 0.3 }); lid.position.y = 0.3 + vesselH; vg.add(lid);
  for (const [x, z] of CR) { const dr = X.cyl(0.05, 0.05, 1.2, "#cbd5e1", { m: 0.9 }); dr.position.set(x, 0.3 + vesselH + 0.26, z); vg.add(dr); }
  // SCADA самбар
  const mon = desk(X, 3.3, -0.6, { w: 5.8, h: 3.5, tag: "Реакторын хяналтын самбар (SCADA)" });
  const scram = X.add(X.cyl(0.3, 0.32, 0.18, "#dc2626", { r: 0.4, e: "#dc2626", ei: 0.25 }), 3.3, 0.02, 1.9);
  X.tag(scram, "ЯАРАЛТАЙ ЗОГСООЛТ (SCRAM) — дарж бүх савааг буулгах", () => inst.onAction("scram"));
  X.add(X.cyl(0.42, 0.45, 0.04, "#1f2937"), 3.3, 0, 1.9);
  X.label("Реакторын цөм", [-2.2, 5.2, 0]);
  const lblP = X.label("", [-2.2, 0.9, 2.1], { cls: "big" });

  /* ---- кинетик ---- */
  let n = 1, Ci = BI.map((b, i) => b / (LI[i] * GEN)), Tf = 300, Tc = TIN + 20, t = 0, run = true, scrammed = false, rho0 = 0, dirty = true, hist = [], alarm = 0;
  const g10 = gate(10), g5 = gate(5);
  const rodPos = () => scrammed ? 1 : clamp(+X.p.rod / 100, 0, 1); // 1 — бүрэн доош
  // саваа → реактивность (S-муруй), + температурын буцах холбоо
  const rhoRod = (x) => -0.075 * (x - 0.5 + Math.sin(TAU * (x - 0.5)) / TAU) - 0.0375;
  const rho = () => rho0 + rhoRod(rodPos()) + ALF * (Tf - 300) + ALT * (Tc - 300) + (+X.p.boron) * -1e-4;
  function step(dt) {
    const sub = 60, h = dt / sub;
    for (let s = 0; s < sub; s++) {
      const r = rho(), src = 1e-9;
      let dn = (r - BET) / GEN * n + src;
      for (let i = 0; i < 6; i++) dn += LI[i] * Ci[i];
      const nn = Math.max(0, n + h * dn);
      for (let i = 0; i < 6; i++) Ci[i] += h * (BI[i] / GEN * n - LI[i] * Ci[i]);
      n = Math.min(nn, 50);
      const P = n * P0, flow = 2e7 * (0.3 + 0.7 * +X.p.pump / 100); // Вт/°C
      Tf += h * (P * 0.97 / 1.5e7 - (Tf - Tc) * 1.2e7 / 1.5e7);
      Tc += h * ((Tf - Tc) * 1.2e7 / 6e6 - (Tc - TIN) * flow / 6e6);
    }
    t += dt;
  }
  function draw() {
    const c = mon.ctx, W = mon.W, H = mon.H, P = n * P0 / 1e6, r = rho() * 1e5;
    scr(c, W, H, "Реакторын хяналт — PWR 1000 МВт(ц)", scrammed ? "SCRAM" : run ? "АЖИЛЛАЖ БАЙНА" : "ЗОГССОН", scrammed ? "#f43f5e" : "#38bdf8");
    const bw = (W - 48) / 4;
    [["Дулааны чадал", P.toFixed(0) + " МВт", P > 1150 ? "#f87171" : "#4ade80"], ["Реактивность", (r >= 0 ? "+" : "") + r.toFixed(0) + " pcm", Math.abs(r) > 150 ? "#fbbf24" : "#4ade80"],
     ["Түлшний T", Tf.toFixed(0) + " °C", Tf > 1200 ? "#f87171" : Tf > 900 ? "#fbbf24" : "#4ade80"], ["Хөргөгчийн T", Tc.toFixed(0) + " °C", Tc > 330 ? "#f87171" : "#4ade80"]]
      .forEach(([k, v, col], i) => { panel(c, 16 + bw * i, 56, bw - 8, 74, k); txt(c, v, 28 + bw * i, 106, { f: F(27, 800), c: col }); });
    panel(c, 16, 140, W - 32, 150, "Чадал ба температур (сүүлийн 120 с)");
    mplot(c, 24, 166, W - 48, 118, [{ pts: hist.map((q) => [q[0], Math.max(1e-4, q[1])]), c: "#38bdf8", w: 3 }], { logy: true, yr: [1e-3, 3], xr: hist.length ? [Math.max(0, t - 120), Math.max(12, t)] : [0, 12], l: 52, xl: "t, с", yl: "n/n₀ (лог)", fyl: (v) => v >= 0 ? String(10 ** v) : "1e" + v, lines: [{ y: 1, n: "нэрлэсэн", c: "#22c55e" }] });
    panel(c, 16, 298, (W - 40) / 2, H - 314, "Удирдах саваа");
    const rx = 36, ry = 334, rw = (W - 40) / 2 - 40, rh = H - 370;
    c.fillStyle = "#0b1733"; c.fillRect(rx, ry, rw, rh);
    c.fillStyle = scrammed ? "#f43f5e" : "#38bdf8"; c.fillRect(rx, ry, rw, rh * rodPos());
    txt(c, `Гүн ${(rodPos() * 100).toFixed(0)}%  ·  ρ(саваа) = ${(rhoRod(rodPos()) * 1e5).toFixed(0)} pcm`, rx + 8, ry + rh + 14, { f: F(15, 700), c: "#94a3b8" });
    const px = 24 + (W - 40) / 2;
    panel(c, px, 298, (W - 40) / 2 - 8, H - 314, "Нейтроны баланс");
    txt(c, `k_eff = ${(1 / (1 - rho())).toFixed(5)}`, px + 14, 334, { f: F(21, 800), c: "#e2e8f0" });
    txt(c, `Нейтроны нягт n/n₀ = ${n.toExponential(2)}`, px + 14, 362, { f: F(16, 700), c: "#94a3b8" });
    txt(c, `β = ${(BET * 1e5).toFixed(0)} pcm · Λ = 20 мкс`, px + 14, 386, { f: F(16, 700), c: "#94a3b8" });
    const per = Math.abs(rho()) < 1e-7 ? Infinity : (BET - rho()) / (rho() * 1 / GEN === 0 ? 1 : 1) ; // ойролцоо
    txt(c, rho() >= BET ? "⚠ АГШИН ЗУУРЫН ХЭТ КРИТИК (ρ ≥ β)!" : rho() > 0 ? "Хэт критик — чадал өсч байна" : rho() < -1e-5 ? "Дэд критик — чадал буурна" : "Критик (тогтвортой)",
      px + 14, 414, { f: F(16, 800), c: rho() >= BET ? "#f87171" : rho() > 0 ? "#fbbf24" : "#4ade80" });
    mon.refresh();
  }
  const inst = {
    title: "Цөмийн реакторын кинетик — удирдах саваа, чадал, буцах холбоо",
    goal: "Цэгэн кинетикийн тэгшитгэлээр удирдах савааны байрлал → k_eff → нейтроны тоо → чадал → температурын буцах холбоог судалж, реакторыг тогтвортой барих.",
    kit: ["PWR төрлийн сургалтын загвар (1000 МВт)", "Удирдах саваа (B₄C) 9 ширхэг", "Борын хүчлийн систем", "SCADA хяналтын самбар", "Яаралтай зогсоолтын товч"],
    theory: "<p><b>Цэгэн кинетик</b> (6 бүлэг хоцрогдсон нейтрон):</p><p>dn/dt = (ρ − β)/Λ · n + Σλ<sub>i</sub>C<sub>i</sub>,  dC<sub>i</sub>/dt = β<sub>i</sub>n/Λ − λ<sub>i</sub>C<sub>i</sub></p><p>β = 0.0065 (650 pcm), Λ ≈ 20 мкс. <b>ρ = (k−1)/k</b>. ρ &lt; β үед хоцрогдсон нейтрон удирдлагыг боломжтой болгож, үе ~секунд болно; <b>ρ ≥ β</b> бол агшин зуурын хэт критик — чадал миллисекундэд өснө (Чернобылийн сургамж).</p><p>Сөрөг <b>буцах холбоо</b>: түлшний Допплерийн коэффициент α<sub>f</sub> ≈ −2·10⁻⁵ 1/°C, хөргөгчийн α<sub>c</sub> ≈ −2.5·10⁻⁵ 1/°C — чадал өсөхөд ρ буурч реактор өөрөө тогтворждог.</p>",
    safety: "Энэ бол зөвхөн сургалтын тоон загвар. Бодит реакторт удирдах савааг хэт хурдан татах, хөргөлтийг зогсоох нь ноцтой осолд хүргэдэг тул нормчилсон хязгаар, хамгаалалтын автоматыг хэзээ ч тойрч болохгүй.",
    steps: ["Реакторыг дэд критик төлөвөөс эхлүүлнэ", "Удирдах савааг аажим татаж критик (k≈1) болгоно", "Чадлыг нэрлэсэн утга руу өсгөж тогтворжуулна", "Температурын сөрөг буцах холбоог ажиглана", "Хөргөлтийн насос, борын концентрацын нөлөөг шалгана", "Яаралтай зогсоолт (SCRAM) хийж, чадал унахыг хэмжинэ", "Хэмжилтээ бүртгэж k_eff–чадлын хамаарлыг дүгнэнэ"],
    params: [
      { k: "rod", n: "Удирдах савааны гүн", u: "%", min: 0, max: 100, step: 1, v: 62 },
      { k: "boron", n: "Борын концентрац", u: "ppm", min: 0, max: 1500, step: 50, v: 600 },
      { k: "pump", n: "Хөргөлтийн насос", u: "%", min: 20, max: 100, step: 5, v: 100 },
    ],
    actions: [{ k: "run", n: "Зогсоох", icon: "pause", pri: true }, { k: "scram", n: "SCRAM", icon: "stop" }, { k: "rst", n: "Критик болгох", icon: "reset" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Хугацаа, с", y: "Чадал, МВт", type: "line", series: [{ n: "Чадал", c: "#b91c1c" }, { n: "Түлшний T, °C", c: "#f59e0b" }] },
    cols: ["t, с", "Саваа, %", "k_eff", "Чадал, МВт", "T түлш, °C"],
    view: { pos: [0.6, 6.5, 12.5], target: [-0.4, 2.4, 0] },
    reset() {
      n = 1e-3; Ci = BI.map((b, i) => b / (LI[i] * GEN) * 1e-3); Tf = 300; Tc = TIN + 10; t = 0; run = true; scrammed = false; alarm = 0; hist = []; dirty = true;
      rho0 = -rhoRod(0.62) - (-1e-4 * 600); // 62% саваа, 600 ppm бор → критик ойролцоо
      X.act("run", { n: "Зогсоох", icon: "pause", on: true }); X.plotClear(); X.result(null); X.step(0);
    },
    onParam() { dirty = true; if (scrammed) { scrammed = false; X.note("SCRAM цуцлагдлаа"); } },
    onAction(k) {
      dirty = true;
      if (k === "run") { run = !run; X.act("run", { n: run ? "Зогсоох" : "Үргэлжлүүлэх", icon: run ? "pause" : "play", on: run }); }
      else if (k === "scram") { scrammed = true; alarm = 4; X.step(5); X.note("🛑 SCRAM — бүх саваа унав", true); }
      else if (k === "rst") { scrammed = false; X.setParam("rod", 62); X.setParam("boron", 600); n = 1; Ci = BI.map((b, i) => b / (LI[i] * GEN)); Tf = 310; Tc = TIN + 20; X.step(1); }
      else if (k === "rec") { X.row([+t.toFixed(1), +rodPos().toFixed(2) * 100, +(1 / (1 - rho())).toFixed(5), +(n * P0 / 1e6).toFixed(1), +Tf.toFixed(0)]); X.step(6);
        X.result(`Саваа ${(rodPos() * 100).toFixed(0)}%: ρ = <b>${(rho() * 1e5).toFixed(0)} pcm</b>, k_eff = <b>${(1 / (1 - rho())).toFixed(5)}</b> → чадал <b>${(n * P0 / 1e6).toFixed(0)} МВт</b>, түлшний T = ${Tf.toFixed(0)} °C. ${rho() >= BET ? "ρ ≥ β — агшин зуурын хэт критик, ноцтой горим!" : Math.abs(rho()) < 5e-5 ? "Реактор критик, тогтвортой ажиллаж байна." : rho() > 0 ? "Хэт критик — чадал өснө." : "Дэд критик — чадал буурна."}`); }
    },
    tick(dt) {
      if (run) { step(Math.min(dt, 0.1)); dirty = true; hist.push([t, n]); if (hist.length > 600) hist.shift(); }
      const glow = clamp(Math.sqrt(n) * 0.5, 0, 1);
      cher.material.opacity = glow * 0.5 * (0.9 + 0.1 * Math.sin(t * 7));
      cher.scale.setScalar(0.9 + glow * 0.12);
      fuel.material.emissiveIntensity = clamp((Tf - 300) / 900, 0, 1.6);
      water.material.opacity = 0.14 + glow * 0.12;
      if (alarm > 0) { alarm -= dt; scram.material.emissiveIntensity = 0.25 + (Math.sin(t * 18) > 0 ? 1.6 : 0); }
      const rp = rodPos();
      CR.forEach(([x, z], i) => { D.position.set(x, 0.5 + 1.6 + (1 - rp) * 3.0, z); D.scale.setScalar(1); D.rotation.set(0, 0, 0); D.updateMatrix(); rods.setMatrixAt(i, D.matrix); });
      rods.instanceMatrix.needsUpdate = true;
      if (g5(dt) && run) { X.plot(0, +t.toFixed(1), +(n * P0 / 1e6).toFixed(1)); X.plot(1, +t.toFixed(1), +Tf.toFixed(0)); }
      if (g10(dt) && dirty) { dirty = run; draw(); lblP.set(`${(n * P0 / 1e6).toFixed(0)} МВт · k ${(1 / (1 - rho())).toFixed(4)}`); }
    },
    read: () => [["Чадал", (n * P0 / 1e6).toFixed(0), "МВт"], ["k_eff", (1 / (1 - rho())).toFixed(5)], ["Реактивность", (rho() * 1e5).toFixed(0), "pcm"], ["Түлшний T", Tf.toFixed(0), "°C"], ["Хөргөгч", Tc.toFixed(0), "°C"]],
    busy: () => run,
    snap: () => ({ n, Ci, Tf, Tc, t, s: scrammed, r: run }),
    load(s) { if (!s) return; n = sNum(s.n, 0, 50, n); if (Array.isArray(s.Ci) && s.Ci.length === 6) Ci = s.Ci.map((v, i) => sNum(v, 0, 1e9, Ci[i]));
      Tf = sNum(s.Tf, -50, 5000, Tf); Tc = sNum(s.Tc, -50, 5000, Tc); t = sNum(s.t, 0, 1e7, t); scrammed = !!s.s; run = !!s.r; dirty = true; },
  };
  return inst;
};

/* ======================= pk — фармакокинетик (нэг тасалгаат загвар) ======================= */
M.pk = (X) => {
  const T = X.T;
  const DRUG = {
    amox: { n: "Амоксициллин", t12: 1.3, Vd: 0.3, F: 0.7, MEC: 2, MTC: 25, dose: 500, iv: false },
    dig: { n: "Дигоксин", t12: 38, Vd: 6.0, F: 0.7, MEC: 0.8e-3, MTC: 2e-3, dose: 0.25, iv: false },
    gent: { n: "Гентамицин", t12: 2.5, Vd: 0.25, F: 1, MEC: 2, MTC: 10, dose: 80, iv: true },
    para: { n: "Парацетамол", t12: 2.4, Vd: 0.95, F: 0.88, MEC: 5, MTC: 120, dose: 500, iv: false },
  };
  const C = () => DRUG[X.p.drug] || DRUG.amox;
  const BW = 70, ka = 1.2; // кг, шимэгдэлтийн тогтмол (1/ц)

  /* ---- 3D ---- */
  const bed = X.add(X.rbox(4.6, 0.5, 2.0, 0.1, "#e2e8f0", { r: 0.7 }), -3.0, 0, 0.9);
  X.add(X.rbox(4.3, 0.22, 1.7, 0.1, "#38bdf8", { r: 0.6 }), -3.0, 0.5, 0.9);
  const torso = X.add(X.cyl(0.42, 0.5, 1.9, "#f3d2b3", { r: 0.8 }), -3.0, 0.72, 0.9); torso.rotation.z = Math.PI / 2;
  X.add(X.sphere(0.33, "#f3d2b3"), -0.85, 0.75, 0.9);
  X.tag(torso, "Өвчтөн (70 кг) — тархалтын нэг тасалгаа");
  const vein = X.add(X.tube([[-1.3, 1.0, 1.5], [-0.5, 1.5, 1.8], [0.2, 2.4, 1.6]], 0.03, "#94a3b8"), 0, 0, 0);
  const ivBag = X.add(X.rbox(0.5, 0.8, 0.16, 0.2, "#bae6fd", { r: 0.2, op: 0.8 }), 0.3, 2.5, 1.6);
  X.add(X.cyl(0.03, 0.03, 2.9, "#9ca3af", { m: 0.7 }), 0.3, 0, 1.6); X.tag(ivBag, "Судсаар/амаар тунгийн эх");
  const drop = X.add(X.sphere(0.05, "#60a5fa"), 0.3, 2.4, 1.6);
  // тархалтын савны визуал (концентрацын өнгө)
  const beaker = X.vessel("beaker", { r: 0.62, h: 1.6, color: "#60a5fa", op: 0.5, level: 0.1 });
  X.add(beaker.g, 1.9, 0, 1.5); X.tag(beaker.g, "Плазмын тасалгаа (Vd) — концентрацын загвар");
  const mon = desk(X, 3.6, -1.2, { w: 5.6, h: 3.4, tag: "Фармакокинетикийн монитор" });
  X.label("Плазмын концентраци", [1.9, 2.2, 1.5]);
  const lblC = X.label("", [-3.0, 1.6, 0.9], { cls: "big" });

  /* ---- загвар: шимэгдэлт (1-р эрэмбэ) + элиминаци ---- */
  let Ag = 0, Ab = 0, t = 0, run = true, doses = [], hist = [], dirty = true, nextD = 0, cmaxSeen = 0, pulse = 0;
  const g10 = gate(10), g5 = gate(5);
  const kel = () => Math.LN2 / C().t12;
  const Vd = () => C().Vd * BW; // л
  const conc = () => Ab / Vd(); // мг/л
  const unit = () => X.p.drug === "dig" ? "мкг/л" : "мг/л";
  const uscale = () => X.p.drug === "dig" ? 1000 : 1;
  function give(iv) {
    const d = +X.p.dose; doses.push(t);
    if (iv || C().iv) Ab += d * 1; else Ag += d * C().F;
    pulse = 0.6; dirty = true;
  }
  function step(dt) {
    const sub = 8, h = dt / sub;
    for (let i = 0; i < sub; i++) { const abs = ka * Ag; Ag -= h * abs; Ab += h * (abs - kel() * Ab); }
    t += dt; cmaxSeen = Math.max(cmaxSeen, conc());
    if (X.p.rep && t >= nextD) { give(); nextD = t + +X.p.tau; }
  }
  function draw() {
    const c = mon.ctx, W = mon.W, H = mon.H, D = C(), u = uscale(), cc = conc() * u;
    scr(c, W, H, "Фармакокинетик — " + D.n, `t = ${t.toFixed(1)} ц`, "#f472b6");
    const bw = (W - 48) / 4;
    [["Концентраци", cc.toFixed(cc < 1 ? 3 : 2) + " " + unit(), cc > D.MTC * u ? "#f87171" : cc >= D.MEC * u ? "#4ade80" : "#fbbf24"],
     ["t₁/₂", D.t12 + " ц", "#e2e8f0"], ["Vd", Vd().toFixed(1) + " л", "#e2e8f0"], ["Клиренс", (kel() * Vd()).toFixed(1) + " л/ц", "#e2e8f0"]]
      .forEach(([k, v, col], i) => { panel(c, 16 + bw * i, 56, bw - 8, 74, k); txt(c, v, 28 + bw * i, 106, { f: F(24, 800), c: col }); });
    panel(c, 16, 140, W - 32, H - 156, "Плазмын концентрацын профиль ба эмчилгээний цонх");
    const pts = hist.map((q) => [q[0], q[1] * u]), mx = Math.max(D.MTC * u * 1.2, ...pts.map((p) => p[1]), 1);
    mplot(c, 24, 166, W - 48, H - 192, [{ pts, c: "#f472b6", w: 3 }], {
      xr: [0, Math.max(+X.p.tau * 4, 12, t)], yr: [0, mx], l: 60, xl: "t, цаг", yl: "C, " + unit(),
      bands: [[D.MEC * u, D.MTC * u, "rgba(34,197,94,.14)"]],
      lines: [{ y: D.MEC * u, n: "MEC (идэвхийн доод)", c: "#22c55e" }, { y: D.MTC * u, n: "MTC (хоруу чанар)", c: "#f43f5e" }],
    });
    mon.refresh();
  }
  const inst = {
    title: "Фармакокинетик — тун, давтамж, плазмын концентраци",
    goal: "Нэг тасалгаат загвараар тун, тунгийн давтамж, хагас задралын хугацаа, тархалтын эзэлхүүнээс плазмын концентрацыг тооцож, эмчилгээний цонхонд барих горимыг сонгох.",
    kit: ["Өвчтөний загвар (70 кг)", "Судсаар/амаар тунгийн систем", "Плазмын дээж авах цуваа", "Фармакокинетикийн программ (1 тасалгаат)"],
    theory: "<p><b>Нэг тасалгаат загвар:</b> шимэгдэлт dA<sub>g</sub>/dt = −k<sub>a</sub>A<sub>g</sub>, биед dA/dt = k<sub>a</sub>A<sub>g</sub> − k<sub>el</sub>A, <b>C = A/V<sub>d</sub></b>.</p><p>k<sub>el</sub> = ln2 / t<sub>1/2</sub>; клиренс <b>CL = k<sub>el</sub>·V<sub>d</sub></b>; био-ашиглагдах чанар F (амаар).</p><p>Олон тунгийн <b>тогтвортой төлөв</b> 4–5 t<sub>1/2</sub>-д тогтоно: C̄<sub>ss</sub> = F·D / (CL·τ), хуримтлалын хүчин зүйл <b>R = 1/(1 − e<sup>−k·τ</sup>)</b>.</p><p>Эмчилгээний цонх: MEC (хамгийн бага идэвхит) &lt; C &lt; MTC (хоруу чанарын босго). τ ≪ t<sub>1/2</sub> бол био-аккумуляци үүсч MTC давна.</p>",
    safety: "Энэ бол боловсролын загвар; жинхэнэ тунгийн горимыг зөвхөн эмч, эмийн зүйч тогтооно. Дигоксин, гентамицин зэрэг нарийн цонхтой эмийг эмнэлзүйд концентрац хянаж (TDM) хэрэглэдэг.",
    steps: ["Эм, тун, хэлбэрээ (амаар/судсаар) сонгоно", "Нэг тун өгч C<sub>max</sub>, t<sub>max</sub>-ыг хэмжинэ", "Элиминацын хагас задралыг муруйгаас шалгана", "Давтан тун асааж тогтвортой төлөвийг ажиглана", "Эмчилгээний цонхонд (MEC–MTC) барих τ-г сонгоно", "Хуримтлалын хүчин зүйл, C<sub>ss</sub>-ийг тооцож бүртгэнэ"],
    params: [
      { k: "drug", n: "Эм", opts: Object.entries(DRUG).map(([k, v]) => [k, `${v.n} (t½ ${v.t12} ц)`]), v: "amox" },
      { k: "dose", n: "Нэг удаагийн тун", u: "мг", min: 0.25, max: 1000, step: 0.25, v: 500 },
      { k: "tau", n: "Тунгийн завсар τ", u: "ц", min: 2, max: 24, step: 1, v: 8 },
      { k: "rep", n: "Давтан тун (автомат)", bool: true, v: false },
      { k: "spd", n: "Хурд", opts: [["1", "1 ц/с"], ["3", "3 ц/с"], ["8", "8 ц/с"]], v: "3" },
    ],
    actions: [{ k: "give", n: "Тун өгөх", icon: "drop", pri: true }, { k: "iv", n: "Судсаар", icon: "bolt" }, { k: "run", n: "Зогсоох", icon: "pause" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Хугацаа, ц", y: "Концентраци", type: "line", series: [{ n: "Плазм", c: "#db2777" }] },
    cols: ["t, ц", "C", "Cmax", "Төлөв"],
    view: { pos: [0.4, 5.6, 11.0], target: [-0.4, 1.4, 0] },
    reset() { Ag = Ab = t = 0; cmaxSeen = 0; doses = []; hist = [[0, 0]]; nextD = 0; run = true; dirty = true; pulse = 0;
      X.act("run", { n: "Зогсоох", icon: "pause", on: true }); X.plotClear(); X.plot(0, 0, 0); X.result(null); X.step(0);
      X.chartCfg({ y: "C, " + unit(), lines: [{ y: C().MEC * uscale(), n: "MEC", c: "#16a34a" }, { y: C().MTC * uscale(), n: "MTC", c: "#b91c1c" }] });
      beaker.setLevel(0.06); },
    onParam(k) { dirty = true; if (k === "drug") { X.setParam("dose", C().dose); this.reset(); } if (k === "rep" && X.p.rep) nextD = t; },
    onAction(k) {
      dirty = true;
      if (k === "give") { give(false); X.step(1); }
      else if (k === "iv") { give(true); X.step(1); }
      else if (k === "run") { run = !run; X.act("run", { n: run ? "Зогсоох" : "Үргэлжлүүлэх", icon: run ? "pause" : "play", on: run }); }
      else if (k === "rec") {
        const D = C(), u = uscale(), cc = conc() * u, R = 1 / (1 - Math.exp(-kel() * +X.p.tau)), css = C().F * +X.p.dose / (kel() * Vd() * +X.p.tau);
        X.row([+t.toFixed(1), +cc.toFixed(3), +(cmaxSeen * u).toFixed(3), cc > D.MTC * u ? "хоруу" : cc >= D.MEC * u ? "эмчилгээний" : "дэд-эмчилгээний"]);
        X.step(5);
        X.result(`${D.n} ${X.p.dose} мг, τ = ${X.p.tau} ц: k = ${kel().toFixed(3)} 1/ц, CL = <b>${(kel() * Vd()).toFixed(1)} л/ц</b>, хуримтлалын хүчин зүйл R = <b>${R.toFixed(2)}</b>, дундаж C<sub>ss</sub> = <b>${(css * u).toFixed(2)} ${unit()}</b> (цонх ${(D.MEC * u).toFixed(2)}–${(D.MTC * u).toFixed(2)}). ${css * u > D.MTC * u ? "Хуримтлал хэт их — τ-г уртасгана уу." : css * u < D.MEC * u ? "Дэд-эмчилгээний түвшин — тунг нэмэх эсвэл τ-г богиносгоно." : "Тогтвортой төлөв эмчилгээний цонхонд байна."}`);
      }
    },
    tick(dt) {
      if (run) { const sp = +X.p.spd; step(dt * sp); dirty = true; hist.push([t, conc()]); if (hist.length > 900) hist.shift(); if (t > 96) { run = false; X.act("run", { n: "Үргэлжлүүлэх", icon: "play", on: false }); } }
      if (pulse > 0) { pulse -= dt; drop.position.y = 2.4 - (0.6 - pulse) * 2.2; drop.visible = true; } else drop.visible = false;
      const D = C(), u = uscale(), cc = conc() * u, f = clamp(cc / (D.MTC * u), 0, 1);
      beaker.setLevel(0.06 + 0.8 * clamp(cc / (D.MTC * u * 1.1), 0, 1));
      beaker.setColor(mix("#bae6fd", cc > D.MTC * u ? "#dc2626" : "#1d4ed8", f), 0.45 + 0.3 * f);
      if (run && g5(dt)) X.plot(0, +t.toFixed(2), +(conc() * u).toFixed(4));
      if (g10(dt) && dirty) { dirty = run; draw(); lblC.set(`C = ${cc.toFixed(cc < 1 ? 3 : 2)} ${unit()}`); if (t > 2 && cmaxSeen > 0 && !X.rows.length) X.step(2); }
    },
    read: () => { const D = C(), u = uscale(), cc = conc() * u; return [["Хугацаа", t.toFixed(1), "ц"], ["Концентраци", cc.toFixed(cc < 1 ? 3 : 2), unit()], ["Cmax", (cmaxSeen * u).toFixed(cc < 1 ? 3 : 2), unit()], ["Тун өгсөн", doses.length], ["Төлөв", cc > D.MTC * u ? "хоруу" : cc >= D.MEC * u ? "эмчилгээний" : "дэд"]]; },
    busy: () => run,
    snap: () => ({ Ag, Ab, t: +t.toFixed(2), d: doses.length, r: run }),
    load(s) { if (!s) return; Ag = sNum(s.Ag, 0, 1e7, Ag); Ab = sNum(s.Ab, 0, 1e7, Ab); t = sNum(s.t, 0, 1e4, t); run = !!s.r; dirty = true; },
  };
  return inst;
};
/* ======================= drift — Райт–Фишерийн генийн шилжилт ======================= */
M.drift = (X) => {
  const T = X.T, REP = 6, COLA = "#2563eb", COLB = "#f59e0b";
  /* ---- 3D: популяцийн загварын сорьцууд (шилний бөмбөлөг = аллель) ---- */
  const rk = X.rack(REP, { gap: 0.95 }); X.add(rk.g, -2.4, 0, 0.6, 0);
  const tubes = rk.slots.map((s, i) => {
    const v = X.vessel("tube", { r: 0.26, h: 2.2, color: COLA, op: 0.65, level: 0.6 });
    v.g.position.set(s[0], s[1], s[2]); rk.g.add(v.g); X.tag(v.g, `Давталт ${i + 1} — тусдаа популяци`);
    return v;
  });
  X.tag(rk.g, "6 бие даасан популяц (давталт)");
  const bowl = X.vessel("beaker", { r: 0.75, h: 1.2, color: "#e2e8f0", op: 0.25, level: 0.5 });
  X.add(bowl.g, 2.0, 0, 1.8); X.tag(bowl.g, "Генийн сан — A (цэнхэр) ба a (улбар шар) аллель");
  const BN = 90, beads = swarm(X, new T.SphereGeometry(0.075, 8, 6), "#ffffff", BN, { colors: true, r: 0.3, m: 0.1 });
  const D = new T.Object3D(), bpos = Array.from({ length: BN }, (_, i) => { const a = i * 2.39996, r = 0.62 * Math.sqrt(i / BN); return [2.0 + Math.cos(a) * r, 0.1 + (i % 7) * 0.055, 1.8 + Math.sin(a) * r]; });
  const mon = desk(X, 3.0, -1.4, { w: 5.6, h: 3.4, tag: "Компьютер — Райт–Фишерийн симуляци" });
  X.label("Давталтууд (бие даасан популяц)", [-2.4, 2.6, 0.6]);
  const lblF = X.label("", [2.0, 1.9, 1.8], { cls: "big" });

  /* ---- Райт–Фишер: биномиал түүвэрлэлт + сонголт + шилжилт ---- */
  let gen = 0, pop = [], traj = [], run = false, dirty = true, fixA = 0, fixB = 0, H0 = 0, acc = 0;
  const g10 = gate(10);
  const binom = (n, p) => { if (p <= 0) return 0; if (p >= 1) return n; let k = 0; for (let i = 0; i < n; i++) if (Math.random() < p) k++; return k; };
  function init() {
    gen = 0; fixA = fixB = 0; pop = Array.from({ length: REP }, () => +X.p.p0); traj = pop.map((p) => [[0, p]]);
    H0 = 2 * (+X.p.p0) * (1 - +X.p.p0); dirty = true;
    X.plotClear(); pop.forEach((p, i) => X.plot(i, 0, +p.toFixed(4)));
  }
  function stepGen() {
    const N = +X.p.N, s = +X.p.s, m = +X.p.mig, pm = +X.p.pm;
    pop = pop.map((p) => {
      if (p <= 0 || p >= 1) { if (m <= 0) return p; }
      let q = 1 - p;
      const wbar = p * p * (1 + s) + 2 * p * q * (1 + s / 2) + q * q;          // сонголт (нэмэлт үйлчлэл)
      let pp = (p * p * (1 + s) + p * q * (1 + s / 2)) / (wbar || 1);
      pp = (1 - m) * pp + m * pm;                                              // шилжилт хөдөлгөөн
      return clamp(binom(2 * N, clamp(pp, 0, 1)) / (2 * N), 0, 1);
    });
    gen++;
    pop.forEach((p, i) => { traj[i].push([gen, p]); if (traj[i].length > 400) traj[i].shift(); X.plot(i, gen, +p.toFixed(4)); });
    fixA = pop.filter((p) => p >= 1).length; fixB = pop.filter((p) => p <= 0).length;
    dirty = true;
  }
  const meanP = () => sum(pop) / REP;
  const Het = () => sum(pop.map((p) => 2 * p * (1 - p))) / REP;
  function draw() {
    const c = mon.ctx, W = mon.W, H = mon.H, N = +X.p.N;
    scr(c, W, H, "Райт–Фишерийн загвар — генийн шилжилт", `үе ${gen} · 2N = ${2 * N}`, "#60a5fa");
    panel(c, 16, 56, W - 32, 226, "A аллелийн давтамжийн зам (6 бие даасан популяц)");
    mplot(c, 24, 82, W - 48, 194, traj.map((tr, i) => ({ pts: tr, c: ["#60a5fa", "#f472b6", "#4ade80", "#fbbf24", "#a78bfa", "#2dd4bf"][i], w: 2 })).concat([{ pts: [[0, +X.p.p0], [Math.max(gen, 10), +X.p.p0]], c: "#64748b", w: 2, dash: [6, 5] }]),
      { xr: [0, Math.max(gen, 20)], yr: [0, 1], l: 48, xl: "үе", yl: "p(A)" });
    const bw = (W - 48) / 3;
    panel(c, 16, 292, bw - 8, 96, "Тогтсон (fixation)");
    txt(c, `A: ${fixA}/${REP}   a: ${fixB}/${REP}`, 28, 338, { f: F(21, 800), c: "#e2e8f0" });
    txt(c, `полиморф: ${REP - fixA - fixB}`, 28, 364, { f: F(15, 700), c: "#94a3b8" });
    panel(c, 24 + bw, 292, bw - 8, 96, "Гетерозиготность H");
    const Ht = H0 * (1 - 1 / (2 * N)) ** gen;
    txt(c, `H = ${Het().toFixed(3)}`, 36 + bw, 332, { f: F(21, 800), c: "#4ade80" });
    txt(c, `онол H₀(1−1/2N)ᵗ = ${Ht.toFixed(3)}`, 36 + bw, 362, { f: F(14, 700), c: "#94a3b8" });
    panel(c, 32 + bw * 2, 292, bw - 8, 96, "Харди–Вайнберг (дундаж p)");
    const p = meanP(), q = 1 - p;
    txt(c, `AA ${(p * p).toFixed(3)} · Aa ${(2 * p * q).toFixed(3)} · aa ${(q * q).toFixed(3)}`, 44 + bw * 2, 332, { f: F(16, 800), c: "#e2e8f0" });
    txt(c, `p = ${p.toFixed(3)}, q = ${q.toFixed(3)}`, 44 + bw * 2, 362, { f: F(15, 700), c: "#94a3b8" });
    panel(c, 16, 398, W - 32, H - 414, "Үеийн генотипийн хуваарилалт (бүх давталт)");
    const gx = 40, gw = W - 96;
    [["AA", p * p, "#2563eb"], ["Aa", 2 * p * q, "#8b5cf6"], ["aa", q * q, "#f59e0b"]].forEach(([k, v, cc], i) => {
      const y = 428 + i * 26; c.fillStyle = "#15203c"; c.fillRect(gx, y, gw, 18);
      c.fillStyle = cc; c.fillRect(gx, y, gw * v, 18);
      txt(c, k, gx - 8, y + 9, { f: F(15, 800), c: "#94a3b8", a: "right" });
      txt(c, (v * 100).toFixed(1) + "%", gx + gw + 8, y + 9, { f: F(14, 700), c: "#cbd5e1" });
    });
    mon.refresh();
  }
  return {
    title: "Генийн шилжилт — Райт–Фишерийн загвар",
    goal: "Хязгаарлагдмал хэмжээтэй популяцид аллелийн давтамж санамсаргүйгээр хэрхэн хэлбэлзэж, тогтох (fixation) хүртэл явахыг судалж, сонголт ба шилжилтийн нөлөөг үнэлэх.",
    kit: ["6 бие даасан популяцийн загвар (давталт)", "Аллелийн бөмбөлгийн загвар (A — цэнхэр, a — улбар шар)", "Биномиал түүвэрлэгч", "Популяцийн генетикийн программ"],
    theory: "<p><b>Райт–Фишерийн загвар:</b> үе бүрт 2N гаметыг p давтамжтай биномиалаар түүвэрлэнэ: i ~ B(2N, p), p′ = i/2N.</p><p>Санамсаргүй шилжилтийн дисперс: Var(p′) = p(1−p)/2N — популяц бага байх тусам хэлбэлзэл их. Гетерозиготность <b>H<sub>t</sub> = H₀(1 − 1/2N)<sup>t</sup></b> буурна; A аллель тогтох магадлал = p₀.</p><p>Сонголт: w(AA) = 1+s, w(Aa) = 1+s/2, w(aa) = 1; p′ = (p²w₁₁ + pq·w₁₂)/w̄. Шилжилт: p″ = (1−m)p′ + m·p<sub>мигр</sub>.</p><p><b>Харди–Вайнберг:</b> AA = p², Aa = 2pq, aa = q² — хязгааргүй том, сонголтгүй популяцид л хадгалагдана.</p>",
    steps: ["Популяцийн хэмжээ N, эхний давтамж p₀-г тохируулна", "«+1 үе» эсвэл «Ажиллуулах»-аар үеийг гүйлгэнэ", "Давталт бүрийн зам хэрхэн салахыг ажиглана", "Гетерозиготность буурахыг онолын муруйтай харьцуулна", "Сонголт s ба шилжилт m-ийн нөлөөг шалгана", "Тогтсон давталтын тоо, H-ийг бүртгэнэ"],
    params: [
      { k: "N", n: "Популяцийн хэмжээ N", u: "бодгаль", min: 10, max: 500, step: 10, v: 50 },
      { k: "p0", n: "Эхний давтамж p₀(A)", min: 0.05, max: 0.95, step: 0.05, v: 0.5 },
      { k: "s", n: "Сонголтын коэффициент s", min: -0.2, max: 0.3, step: 0.02, v: 0 },
      { k: "mig", n: "Шилжилт хөдөлгөөн m", min: 0, max: 0.2, step: 0.01, v: 0 },
      { k: "pm", n: "Шилжин ирэгчдийн p(A)", min: 0, max: 1, step: 0.1, v: 0.5 },
    ],
    actions: [{ k: "run", n: "Ажиллуулах", icon: "play", pri: true }, { k: "g1", n: "+1 үе", icon: "plus" }, { k: "g10", n: "+10 үе", icon: "timer" }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "newp", n: "Шинэ популяц", icon: "shuffle" }],
    chart: { x: "Үе", y: "p(A)", yr: [0, 1], type: "line", series: Array.from({ length: REP }, (_, i) => ({ n: "Поп. " + (i + 1), c: ["#2563eb", "#db2777", "#16a34a", "#f59e0b", "#7c3aed", "#0891b2"][i] })) },
    cols: ["Үе", "p̄(A)", "H", "Тогтсон A", "Тогтсон a"],
    view: { pos: [0.4, 5.8, 11.2], target: [0, 1.5, 0] },
    reset() { run = false; X.act("run", { n: "Ажиллуулах", icon: "play", on: false }); init(); X.result(null); X.step(0); },
    onParam(k) { dirty = true; if (k === "N" || k === "p0") { this.reset(); } },
    onAction(k) {
      dirty = true;
      if (k === "run") { run = !run; X.act("run", { n: run ? "Зогсоох" : "Ажиллуулах", icon: run ? "pause" : "play", on: run }); if (run) X.step(1); }
      else if (k === "g1") { stepGen(); X.step(1); }
      else if (k === "g10") { for (let i = 0; i < 10; i++) stepGen(); X.step(1); X.step(2); }
      else if (k === "newp") { init(); X.result(null); }
      else if (k === "rec") {
        X.row([gen, +meanP().toFixed(3), +Het().toFixed(3), fixA, fixB]); X.step(5);
        const N = +X.p.N, Ht = H0 * (1 - 1 / (2 * N)) ** gen;
        X.result(`N = ${N}, ${gen} үе: дундаж p̄(A) = <b>${meanP().toFixed(3)}</b> (p₀ = ${X.p.p0}), H = <b>${Het().toFixed(3)}</b> (онол ${Ht.toFixed(3)}). ${fixA + fixB} давталтад аллель тогтсон (A: ${fixA}, a: ${fixB}). ${X.p.s != 0 ? `s = ${X.p.s} сонголт ${+X.p.s > 0 ? "A" : "a"} аллелийг дэмжиж байна.` : `Зөвхөн шилжилтийн нөлөө — тогтох магадлал p₀ = ${X.p.p0}.`} ${N <= 50 ? "Бага популяцид шилжилт хүчтэй." : "Том популяцид давтамж тогтвортой."}`);
      }
    },
    tick(dt) {
      if (run) { acc += dt; if (acc > 0.12) { acc = 0; stepGen(); if (gen > 400 || fixA + fixB === REP) { run = false; X.act("run", { n: "Ажиллуулах", icon: "play", on: false }); } } }
      if (g10(dt) && dirty) {
        dirty = run; draw();
        pop.forEach((p, i) => { tubes[i].setColor(mix(COLB, COLA, p), 0.7); tubes[i].setLevel(0.25 + 0.6 * (0.3 + 0.7 * p)); });
        const pm = meanP();
        for (let i = 0; i < BN; i++) { D.position.set(...bpos[i]); D.scale.setScalar(1); D.updateMatrix(); beads.setMatrixAt(i, D.matrix); beads.setColorAt(i, ccol(X, i < Math.round(BN * pm) ? COLA : COLB)); }
        beads.instanceMatrix.needsUpdate = true; if (beads.instanceColor) beads.instanceColor.needsUpdate = true;
        lblF.set(`p̄ = ${pm.toFixed(3)} · үе ${gen}`);
      }
    },
    read: () => [["Үе", gen], ["Дундаж p(A)", meanP().toFixed(3)], ["H (гетероз.)", Het().toFixed(3)], ["Тогтсон A", fixA + "/" + REP], ["Тогтсон a", fixB + "/" + REP]],
    busy: () => run,
    snap: () => ({ g: gen, p: pop.map((v) => +v.toFixed(4)) }),
    load(s) { if (!s) return; gen = sInt(s.g, 0, 1e6, gen); if (Array.isArray(s.p) && s.p.length === REP) pop = s.p.map((v, i) => sNum(v, 0, 1, pop[i])); fixA = pop.filter((p) => p >= 1).length; fixB = pop.filter((p) => p <= 0).length; dirty = true; },
  };
};

/* ======================= gcirc — генийн хэлхээ, биосенсор ======================= */
M.gcirc = (X) => {
  const T = X.T;
  /* ---- 3D: биореактор-колб, флуоресценц уншигч ---- */
  const hp = X.hotplate({ color: "#e8edf4" }); X.add(hp.g, -3.0, 0, 0.6); X.tag(hp.g, "Шилжүүлэгч халаагч (37 °C, 200 эрг/мин)");
  const flask = X.vessel("flask", { r: 0.95, h: 2.3, color: "#dff5e1", op: 0.45, level: 0.5 });
  X.add(flask.g, -3.0, hp.topY, 0.6); X.tag(flask.g, "E. coli өсгөвөр — GFP репортертой");
  const glow = new T.Mesh(new T.SphereGeometry(0.85, 20, 14), glowM(X, "#4ade80", 0));
  glow.position.set(-3.0, hp.topY + 0.75, 0.6); X.add(glow, -3.0, hp.topY + 0.75, 0.6);
  const bar2 = X.add(X.cyl(0.05, 0.05, 0.45, "#ffffff"), -3.0, hp.topY + 0.08, 0.6); bar2.rotation.z = Math.PI / 2;
  const bub = X.bubbles({ parent: flask.g, x: 0, z: 0, r: 0.5, y0: 0.1, y1: () => flask.y, size: 0.035, n: 36, speed: 0.8, color: "#ffffff" });
  // индукторын пипетка
  const pip = X.add(X.cyl(0.06, 0.1, 1.5, "#e11d48", { r: 0.4 }), -1.5, 2.6, 1.2); pip.rotation.z = 0.35;
  X.tag(pip, "Индуктор (IPTG/aTc) — дарж нэмэх", () => inst.onAction("pulse"));
  // 96 нүхт хавтан + уншигч
  const rd = X.device({ w: 3.2, h: 1.5, d: 2.4, color: "#1e293b", label: "", screen: { w: 2.3, h: 0.5, y: 1.1, px: 320, bg: "#04140b", fg: "#7dffb2" }, knobs: [[1.2, 0.4, "#16a34a"]] });
  X.add(rd.g, 1.0, 0, 1.9, -0.2); X.tag(rd.g, "Флуоресценцийн хавтан уншигч (ex 488 / em 509 нм)");
  const plate = X.rbox(2.0, 0.12, 1.3, 0.05, "#111827"); plate.position.set(0, 1.5, 0.2); rd.g.add(plate);
  const WN = 48, wells = swarm(X, new T.CylinderGeometry(0.075, 0.075, 0.1, 10), "#334155", WN, { parent: rd.g, colors: true, r: 0.4, e: "#22c55e", ei: 0.6 });
  const D = new T.Object3D();
  X.tag(wells, "96 нүхт хавтангийн тун–хариу эгнээ");
  const mon = desk(X, 4.2, -1.2, { w: 5.2, h: 3.2, tag: "Компьютер — генийн хэлхээний загвар" });
  X.label("Генийн хэлхээ: индуктор → репрессор → GFP", [-1.2, 4.2, 0.4]);
  const lblG = X.label("", [-3.0, 1.2, 1.9], { cls: "big" });

  /* ---- загвар ---- */
  // simple: индуктор I → репрессорыг салгана → GFP; toggle: хоёр харилцан репрессор
  let t = 0, G = 0, R = 1.2, U = 0, V = 0, I = 0, run = true, dirty = true, hist = [], dose = [], state = 1, pulse = 0;
  const g10 = gate(10), g5 = gate(5);
  const nH = () => +X.p.nh, K = () => +X.p.K, bmax = () => +X.p.bmax;
  const hillAct = (x) => x ** nH() / (K() ** nH() + x ** nH());            // идэвхжүүлэх
  const hillRep = (x, k, n) => 1 / (1 + (x / k) ** n);                      // дарангуйлах
  const steady = (i) => bmax() * (0.03 + 0.97 * hillAct(i));
  function step(dt) {
    const dg = 0.35; // задралын хурд (1/мин)
    if (X.p.circ === "toggle") {
      const n = nH(), kt = Math.max(0.3, bmax() * 2.2), a = bmax() * 3, ind = clamp(I / Math.max(1, K()), 0, 1);
      const du = a * hillRep(V, kt, n) * (1 - 0.9 * ind) - dg * U;          // индуктор U репрессорыг сулруулна
      const dv = a * hillRep(U, kt, n) - dg * V;
      U = Math.max(0, U + du * dt); V = Math.max(0, V + dv * dt);
      G = V; state = V > U ? 1 : 0;
    } else {
      R = Math.max(0, R + (1.2 * hillRep(I, K(), nH()) - dg * R) * dt);     // репрессорын хэмжээ
      const prod = bmax() * (0.03 + 0.97 / (1 + (R / 0.3) ** 2));
      G = Math.max(0, G + (prod - dg * G) * dt);
    }
    I = Math.max(0, I - I * 0.08 * dt);                                      // индукторын задрал/шингэрэлт
    t += dt;
  }
  function doseCurve() { const out = []; for (let i = -2; i <= 2.6; i += 0.1) { const x = 10 ** i; out.push([x, steady(x)]); } return out; }
  function draw() {
    const c = mon.ctx, W = mon.W, H = mon.H, tog = X.p.circ === "toggle";
    scr(c, W, H, tog ? "Генийн сэлгүүр (toggle switch)" : "Индукцлагдах генийн хэлхээ → GFP", `t = ${t.toFixed(0)} мин`, "#4ade80");
    // схем
    panel(c, 16, 56, W - 32, 96, "Схем");
    const node = (x, lab, col, on) => { c.fillStyle = on ? col : "#1f2937"; rr(c, x, 86, 118, 44, 10); c.fill(); c.strokeStyle = col; c.lineWidth = 2; c.stroke(); txt(c, lab, x + 59, 108, { f: F(17, 800), c: on ? "#06240f" : "#94a3b8", a: "center" }); };
    const arrow = (x1, x2, lab, rep) => { c.strokeStyle = rep ? "#f87171" : "#4ade80"; c.lineWidth = 3; c.beginPath(); c.moveTo(x1, 108); c.lineTo(x2 - 10, 108); c.stroke();
      c.beginPath(); if (rep) { c.moveTo(x2 - 8, 98); c.lineTo(x2 - 8, 118); c.stroke(); } else { c.moveTo(x2 - 12, 101); c.lineTo(x2, 108); c.lineTo(x2 - 12, 115); c.fillStyle = "#4ade80"; c.fill(); }
      txt(c, lab, (x1 + x2) / 2, 88, { f: F(13, 700), c: "#94a3b8", a: "center" }); };
    if (tog) { node(40, "Репрессор U", "#60a5fa", U > V); arrow(158, 250, "дарангуйлна", true); node(250, "Репрессор V", "#f472b6", V > U); arrow(368, 460, "GFP", false); node(460, `GFP ${G.toFixed(2)}`, "#4ade80", G > 0.5); txt(c, `Индуктор ${I.toFixed(2)} → U-г сулруулна`, 600, 108, { f: F(15, 700), c: "#fbbf24" }); }
    else { node(40, `Индуктор ${I.toFixed(2)}`, "#fbbf24", I > K()); arrow(158, 250, "репрессорыг салгана", true); node(250, `Репрессор ${R.toFixed(2)}`, "#60a5fa", R > 0.3); arrow(368, 460, "промотор", true); node(460, `GFP ${G.toFixed(2)}`, "#4ade80", G > 0.5); }
    panel(c, 16, 160, (W - 40) / 2, H - 176, "Цаг хугацааны явц");
    mplot(c, 24, 188, (W - 40) / 2 - 16, H - 216, [
      { pts: hist.map((q) => [q[0], q[1]]), c: "#4ade80", w: 3 },
      { pts: hist.map((q) => [q[0], q[2]]), c: "#fbbf24", w: 2 },
      { pts: hist.map((q) => [q[0], q[3]]), c: "#60a5fa", w: 2, dash: [5, 4] },
    ], { xr: [Math.max(0, t - 200), Math.max(60, t)], yr: [0, Math.max(1, bmax() * 1.15)], l: 46, xl: "t, мин", yl: "хэмжээ (н.н.)" });
    txt(c, "ногоон — GFP · шар — индуктор · цэнхэр — репрессор", 30, H - 20, { f: F(13, 700), c: "#64748b" });
    const px = 24 + (W - 40) / 2;
    panel(c, px, 160, (W - 40) / 2 - 8, H - 176, "Тун–хариу (Хиллийн функц)");
    mplot(c, px + 8, 188, (W - 40) / 2 - 32, H - 216, [
      { pts: doseCurve(), c: "#a78bfa", w: 3 },
      ...(dose.length ? [{ pts: dose, c: "#4ade80", dots: 5 }] : []),
    ], { xr: [0.01, 400], yr: [0, Math.max(1, bmax() * 1.15)], l: 46, xl: "индуктор (лог бус, н.н.)", yl: "GFP", lines: [{ x: K(), n: "K", c: "#fbbf24" }, { y: bmax() / 2, c: "#64748b" }] });
    txt(c, `n_H = ${nH()}  ·  K = ${K()}  ·  тэмдэглэгээ: GFP = b·xⁿ/(Kⁿ+xⁿ)`, px + 16, H - 20, { f: F(13, 700), c: "#64748b" });
    mon.refresh();
  }
  const inst = {
    title: "Синтетик генийн хэлхээ — биосенсорын тун–хариу",
    goal: "Индуктор → репрессор → GFP хэлхээг Хиллийн функцээр загварчилж, тун–хариуг хэмжих ба хоёр тогтвортой төлөвт сэлгүүрийн ажиллагааг судлах.",
    kit: ["E. coli BL21 өсгөвөр (GFP репортер плазмид)", "Индуктор (IPTG / aTc)", "96 нүхт хавтан, флуоресценцийн уншигч", "Шилжүүлэгч халаагч (37 °C)", "Генийн хэлхээний загварчлалын программ"],
    theory: "<p><b>Хиллийн функц:</b> идэвхжүүлэгч промоторын гаралт GFP = b·xⁿ/(Kⁿ + xⁿ); дарангуйлагч promotor = b/(1 + (R/K)ⁿ). n<sub>H</sub> — кооперативын зэрэг (эгц байдал), K — хагас ханалтын концентраци (EC₅₀).</p><p>Динамик: dG/dt = үйлдвэрлэл − γG; тогтвортой төлөв G<sub>ss</sub> = үйлдвэрлэл/γ, хариу үйлдлийн хугацаа ≈ ln2/γ.</p><p><b>Сэлгүүр (toggle switch, Gardner 2000):</b> dU/dt = α/(1+Vⁿ) − γU, dV/dt = α/(1+Uⁿ) − γV. n &gt; 1, α их үед <b>хоёр тогтвортой</b> төлөв үүсч, индукторын богино импульс системийг нөгөө төлөвт шилжүүлнэ (гистерезис, эсийн «санах ой»).</p>",
    steps: ["Хэлхээний төрлөө (энгийн индукц / сэлгүүр) сонгоно", "Хиллийн параметр n, K, b-г тохируулна", "Индуктор нэмж GFP-ийн өсөлтийг ажиглана", "Тогтвортой төлөвийг тун бүрээр хэмжиж тун–хариу цэг цуглуулна", "Сэлгүүрийг импульсээр шилжүүлж гистерезисийг шалгана", "EC₅₀ (K), динамик муж, Хиллийн коэффициентийг бүртгэнэ"],
    params: [
      { k: "circ", n: "Хэлхээ", opts: [["simple", "Индукцлагдах промотор → GFP"], ["toggle", "Хоёр тогтвортой сэлгүүр"]], v: "simple" },
      { k: "ind", n: "Индукторын тун", u: "н.н.", min: 0, max: 200, step: 1, v: 20 },
      { k: "nh", n: "Хиллийн коэффициент n", min: 1, max: 4, step: 0.5, v: 2 },
      { k: "K", n: "Хагас ханалт K (EC₅₀)", u: "н.н.", min: 1, max: 100, step: 1, v: 20 },
      { k: "bmax", n: "Промоторын дээд гаралт", u: "н.н.", min: 0.5, max: 4, step: 0.5, v: 2 },
    ],
    actions: [{ k: "pulse", n: "Индуктор нэмэх", icon: "drop", pri: true }, { k: "wash", n: "Угаах", icon: "reset" }, { k: "run", n: "Зогсоох", icon: "pause" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Индукторын тун, н.н.", y: "GFP (тогтвортой), н.н.", type: "both", series: [{ n: "Хэмжилт", c: "#16a34a" }] },
    cols: ["Индуктор", "GFP", "Репрессор", "Төлөв"],
    view: { pos: [0.2, 5.6, 11.2], target: [-0.6, 1.8, 0] },
    reset() { t = 0; G = 0; R = 1.2; U = 1.5; V = 0.1; I = 0; run = true; hist = []; dose = []; pulse = 0; dirty = true;
      X.act("run", { n: "Зогсоох", icon: "pause", on: true }); X.plotClear(); X.result(null); X.step(0); X.step(1); bub.set(0.35); },
    onParam() { dirty = true; },
    onAction(k) {
      dirty = true;
      if (k === "pulse") { I += +X.p.ind; pulse = 0.8; X.step(2); }
      else if (k === "wash") { I = 0; X.note("Өсгөврийг угаалаа — индуктор зайлуулагдав"); }
      else if (k === "run") { run = !run; X.act("run", { n: run ? "Зогсоох" : "Үргэлжлүүлэх", icon: run ? "pause" : "play", on: run }); }
      else if (k === "rec") {
        X.row([+I.toFixed(2), +G.toFixed(3), X.p.circ === "toggle" ? +U.toFixed(3) : +R.toFixed(3), X.p.circ === "toggle" ? (state ? "ON (V)" : "OFF (U)") : G > bmax() * 0.5 ? "индукцлагдсан" : "дарагдсан"]);
        dose.push([Math.max(I, 0.02), G]); X.plot(0, +Math.max(I, 0.02).toFixed(2), +G.toFixed(3)); X.step(3); X.step(5);
        const ec = K(), dyn = bmax() / (bmax() * 0.03);
        X.result(X.p.circ === "toggle"
          ? `Сэлгүүр: U = ${U.toFixed(2)}, V = ${V.toFixed(2)} → төлөв <b>${state ? "ON (GFP асаалттай)" : "OFF"}</b>. n = ${nH()} (&gt;1 тул хоёр тогтвортой төлөв боломжтой); индукторын импульс системийг шилжүүлж, угаасны дараа ч төлөв хадгалагдана (гистерезис).`
          : `Индуктор ${I.toFixed(1)} н.н.: GFP = <b>${G.toFixed(2)}</b> н.н. Хиллийн тохируулга: EC₅₀ = <b>${ec}</b> н.н., n<sub>H</sub> = <b>${nH()}</b>, динамик муж ≈ <b>${dyn.toFixed(0)}×</b>. ${I > ec * 3 ? "Ханалтын бүсэд — тунг нэмэх нь гаралтыг бараг өөрчлөхгүй." : I < ec / 3 ? "Босгоос доош — сенсор идэвхжээгүй." : "Шилжилтийн шугаман бүсэд — биосенсорын ажлын муж энд байна."}`);
      }
    },
    tick(dt) {
      if (run) { const sub = 4, h = dt * 6 / sub; for (let i = 0; i < sub; i++) step(h); dirty = true; hist.push([t, G, I, X.p.circ === "toggle" ? U : R]); if (hist.length > 700) hist.shift(); }
      if (pulse > 0) { pulse -= dt; pip.position.y = 2.6 - (0.8 - pulse) * 0.8; } else pip.position.y = 2.6;
      bar2.rotation.y += dt * 12; hp.set(0.25);
      const gf = clamp(G / Math.max(0.5, bmax()), 0, 1);
      glow.material.opacity = 0.1 + gf * 0.5; glow.scale.setScalar(0.9 + gf * 0.15);
      flask.setColor(mix("#e8f3ea", "#22c55e", gf), 0.35 + gf * 0.4);
      if (g10(dt) && dirty) {
        dirty = run; draw();
        for (let i = 0; i < WN; i++) {
          const col = i % 12, v = steady(0.05 * 10 ** (col * 0.32)) / Math.max(0.5, bmax());
          D.position.set(-0.86 + col * 0.157, 1.6, -0.22 + Math.floor(i / 12) * 0.16); D.scale.setScalar(1); D.updateMatrix();
          wells.setMatrixAt(i, D.matrix); wells.setColorAt(i, ccol(X, mix("#1f2937", "#4ade80", v)));
        }
        wells.instanceMatrix.needsUpdate = true; if (wells.instanceColor) wells.instanceColor.needsUpdate = true;
        rd.scr.set([`GFP ${G.toFixed(2)}`, `IND ${I.toFixed(1)}`]);
        lblG.set(`GFP = ${G.toFixed(2)} н.н.`);
      }
      if (run && g5(dt)) { /* график нь зөвхөн бүртгэсэн тун–хариу цэгүүдээр */ }
    },
    read: () => [["Хугацаа", t.toFixed(0), "мин"], ["GFP", G.toFixed(2), "н.н."], ["Индуктор", I.toFixed(1), "н.н."], [X.p.circ === "toggle" ? "U репрессор" : "Репрессор", (X.p.circ === "toggle" ? U : R).toFixed(2)], ["Төлөв", X.p.circ === "toggle" ? (state ? "ON" : "OFF") : G > bmax() * 0.5 ? "индукцлагдсан" : "дарагдсан"]],
    busy: () => run,
    snap: () => ({ t: +t.toFixed(1), G: +G.toFixed(3), R: +R.toFixed(3), U: +U.toFixed(3), V: +V.toFixed(3), I: +I.toFixed(2), r: run }),
    load(s) { if (!s) return; t = sNum(s.t, 0, 1e7, t); G = sNum(s.G, 0, 1e3, G); R = sNum(s.R, 0, 1e3, R); U = sNum(s.U, 0, 1e3, U); V = sNum(s.V, 0, 1e3, V); I = sNum(s.I, 0, 1e5, I); run = !!s.r; dirty = true; },
  };
  return inst;
};
/* ======================= climate — тэг хэмжээст энергийн тэнцвэрийн загвар ======================= */
M.climate = (X) => {
  const T = X.T, S0 = 1361, SB = 5.670374e-8, C0 = 280, T0 = 287.0; // Вт/м², Стефан–Больцман, 1850 оны CO₂, суурь температур (K)
  /* ---- 3D: дэлхийн бөмбөрцөг, цацрагийн баланс, мөсөн цөмийн дээж ---- */
  const gl = new T.Group(); X.add(gl, -3.2, 2.6, 0);
  const earthCv = canvas(512, 256), [ecv, ectx] = earthCv, etex = ctex(X, ecv);
  const earth = new T.Mesh(new T.SphereGeometry(1.5, 36, 24), own(X, "#ffffff", { r: 0.85, map: etex }));
  gl.add(earth); X.tag(earth, "Дэлхий — гадаргуугийн дундаж температур, мөсөн бүрхэвч");
  const atm = new T.Mesh(new T.SphereGeometry(1.62, 28, 18), glowM(X, "#60a5fa", 0.18)); gl.add(atm);
  X.tag(atm, "Агаар мандал — CO₂-ийн хүлэмжийн нөлөө");
  const sun = X.add(X.sphere(0.5, "#fff3b0", { e: "#ffd34d", ei: 2.2, seg: 18 }), 3.0, 4.6, -1.6);
  X.tag(sun, "Нар — ирж буй цацраг S₀ = 1361 Вт/м²");
  const rayM = glowM(X, "#ffd34d", 0.5), rays = [];
  for (let i = 0; i < 5; i++) { const r = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 3.4, 6), rayM); r.position.set(1.0 + i * 0.2, 4.0 - i * 0.28, -1.0 + i * 0.1); r.rotation.z = 0.78; X.add(r, r.position.x, r.position.y, r.position.z); rays.push(r); }
  const irM = glowM(X, "#f87171", 0.0);
  const ir = []; for (let i = 0; i < 6; i++) { const m = new T.Mesh(new T.ConeGeometry(0.08, 0.5, 6), irM); const a = i * TAU / 6; m.position.set(Math.cos(a) * 1.9, Math.sin(a) * 1.9, 0); m.rotation.z = a - Math.PI / 2; gl.add(m); ir.push(m); }
  // мөсөн цөмийн дээж
  const core = X.add(X.cyl(0.16, 0.16, 3.2, "#cfe8ff", { op: 0.75, r: 0.1 }), -0.4, 0, 1.8); core.rotation.z = Math.PI / 2; core.position.set(-0.4, 0.3, 1.8);
  X.tag(core, "Мөсөн цөмийн дээж — палео CO₂ ба температурын цуваа");
  X.add(X.rbox(3.6, 0.2, 0.5, 0.05, "#64748b", { m: 0.5 }), -0.4, 0, 1.8);
  const mon = desk(X, 3.6, -1.0, { w: 5.8, h: 3.5, tag: "Компьютер — уур амьсгалын загвар" });
  X.label("Энергийн тэнцвэрийн загвар", [-3.2, 5.0, 0]);
  const lblT = X.label("", [-3.2, 0.8, 0], { cls: "big" });

  /* ---- загвар: S₀(1−α)/4 + F = εσT⁴ ---- */
  let yr = 1850, C = C0, Tk = T0, run = false, dirty = true, hist = [], tacc = 0;
  const g10 = gate(10);
  const SCEN = { hist: ["Түүхэн (1850–2024)", 0], low: ["SSP1-2.6 (бага ялгарал)", 1], mid: ["SSP2-4.5 (дунд)", 2], high: ["SSP5-8.5 (өндөр)", 3] };
  // CO₂-ийн зам (ppm): түүхэн + хувилбар
  function co2(y) {
    if (y <= 2024) return C0 + 140 * Math.max(0, (y - 1850) / 174) ** 2.2;
    const d = y - 2024, s = X.p.scen;
    if (s === "low") return 420 + 40 * (1 - Math.exp(-d / 40));
    if (s === "high") return 420 + 9.5 * d;
    if (s === "mid") return 420 + 4.2 * d;
    return 420;
  }
  const forcing = (c) => 5.35 * Math.log(c / C0);                       // Вт/м²
  const albedo = () => clamp(+X.p.alb - (Tk - T0) * 0.004, 0.22, 0.45);  // мөс–альбедогийн буцах холбоо
  const lam = () => +X.p.ecs / forcing(2 * C0);                          // уур амьсгалын мэдрэмжийн параметр (K/(Вт/м²))
  const Teq = () => { const a = albedo(), eff = (S0 * (1 - a) / 4) / (SB * T0 ** 4); return T0 * eff ** 0.25 + lam() * forcing(C); };
  function step(dyr) {
    const tau = +X.p.tau; // далайн дулааны инерц (жил)
    const n = 6, h = dyr / n;
    for (let i = 0; i < n; i++) { C = co2(yr + h * i); Tk += (Teq() - Tk) / tau * h; }
    yr += dyr;
  }
  const dT = () => Tk - T0;
  const dTmn = () => dT() * 1.9; // Монгол орон дэлхийн дунджаас ~1.9 дахин хурдан дулаарч байна
  function paintEarth() {
    const c = ectx, W = 512, H = 256, warm = clamp(dT() / 5, 0, 1);
    c.fillStyle = "#1e40af"; c.fillRect(0, 0, W, H);
    // хуурай газар
    c.fillStyle = mix("#3f8f4f", "#b58b43", warm);
    [[60, 60, 70, 90], [150, 40, 60, 60], [190, 110, 50, 80], [250, 50, 120, 70], [300, 120, 40, 50], [370, 60, 90, 80], [400, 170, 40, 30]].forEach(([x, y, w, h]) => { c.beginPath(); c.ellipse(x, y, w / 2, h / 2, 0, 0, TAU); c.fill(); });
    // Монгол орныг тэмдэглэх
    c.fillStyle = mix("#facc15", "#dc2626", clamp(dTmn() / 6, 0, 1)); c.beginPath(); c.ellipse(300, 78, 16, 9, 0, 0, TAU); c.fill();
    // мөсөн бүрхэвч (туйл) — дулаарахад багасна
    const ice = clamp(1 - dT() / 7, 0.25, 1) * 34;
    c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, ice); c.fillRect(0, H - ice, W, ice);
    etex.needsUpdate = true;
  }
  function draw() {
    const c = mon.ctx, W = mon.W, H = mon.H;
    scr(c, W, H, "Уур амьсгалын энергийн тэнцвэрийн загвар", `${yr.toFixed(0)} он`, "#38bdf8");
    const bw = (W - 48) / 4;
    [["CO₂", C.toFixed(0) + " ppm", C > 500 ? "#f87171" : "#4ade80"], ["Цацрагийн нөлөөлөл", forcing(C).toFixed(2) + " Вт/м²", "#fbbf24"],
     ["ΔT дэлхий", (dT() >= 0 ? "+" : "") + dT().toFixed(2) + " °C", dT() > 2 ? "#f87171" : "#4ade80"], ["ΔT Монгол", (dTmn() >= 0 ? "+" : "") + dTmn().toFixed(2) + " °C", dTmn() > 3 ? "#f87171" : "#fbbf24"]]
      .forEach(([k, v, col], i) => { panel(c, 16 + bw * i, 56, bw - 8, 76, k); txt(c, v, 28 + bw * i, 108, { f: F(24, 800), c: col }); });
    panel(c, 16, 142, W - 32, 182, "Температурын хазайлт (1850 оны суурьтай харьцуулсан)");
    mplot(c, 24, 170, W - 48, 146, [
      { pts: hist.map((q) => [q[0], q[2]]), c: "#f43f5e", w: 3 },
      { pts: hist.map((q) => [q[0], q[2] * 1.9]), c: "#fbbf24", w: 2, dash: [6, 4] },
    ], { xr: [1850, Math.max(2100, yr)], l: 52, xl: "он", yl: "ΔT, °C", lines: [{ y: 1.5, n: "1.5 °C", c: "#22c55e" }, { y: 2, n: "2 °C (Парис)", c: "#f97316" }] });
    txt(c, "улаан — дэлхийн дундаж · шар — Монгол орон (≈1.9×)", 36, 310, { f: F(13, 700), c: "#64748b" });
    panel(c, 16, 332, (W - 40) / 2, H - 348, "CO₂-ийн зам");
    mplot(c, 24, 358, (W - 40) / 2 - 16, H - 384, [{ pts: hist.map((q) => [q[0], q[1]]), c: "#a78bfa", w: 3 }], { xr: [1850, Math.max(2100, yr)], l: 52, xl: "он", yl: "ppm", lines: [{ y: 280, n: "аж үйлдвэрийн өмнөх", c: "#22c55e" }] });
    const px = 24 + (W - 40) / 2;
    panel(c, px, 332, (W - 40) / 2 - 8, H - 348, "Энергийн баланс");
    const a = albedo(), inc = S0 / 4, abs = inc * (1 - a), out = SB * Tk ** 4 - forcing(C);
    [["Ирж буй (S₀/4)", inc.toFixed(1) + " Вт/м²", "#fbbf24"], ["Тусгасан (альбедо " + a.toFixed(3) + ")", (inc * a).toFixed(1) + " Вт/м²", "#93c5fd"],
     ["Шингээсэн", abs.toFixed(1) + " Вт/м²", "#4ade80"], ["Хүлэмжийн нөлөөлөл", "+" + forcing(C).toFixed(2) + " Вт/м²", "#f87171"],
     ["Тэнцвэрийн T", (Teq() - 273.15).toFixed(2) + " °C", "#e2e8f0"]].forEach(([k, v, col], i) => {
      txt(c, k, px + 14, 364 + i * 26, { f: F(15, 700), c: "#94a3b8" });
      txt(c, v, px + (W - 40) / 2 - 20, 364 + i * 26, { f: F(16, 800), c: col, a: "right" });
    });
    mon.refresh();
  }
  return {
    title: "Уур амьсгалын загвар — CO₂, цацрагийн нөлөөлөл, дулаарал",
    goal: "Тэг хэмжээст энергийн тэнцвэрийн загвараар CO₂-ийн өсөлт → цацрагийн нөлөөлөл → дэлхийн ба Монгол орны дулааралыг тооцоолж, хувилбаруудыг харьцуулах.",
    kit: ["Мөсөн цөмийн палео өгөгдөл (CO₂, δ¹⁸O)", "Цаг уурын станцын температурын цуваа", "Энергийн тэнцвэрийн загварчлалын программ", "IPCC SSP хувилбарын сан"],
    theory: "<p><b>Энергийн тэнцвэр:</b> S₀(1−α)/4 + F = εσT⁴, S₀ = 1361 Вт/м², σ = 5.67·10⁻⁸ Вт/(м²·К⁴).</p><p><b>Цацрагийн нөлөөлөл:</b> F = <b>5.35·ln(C/C₀)</b> Вт/м² (C₀ = 280 ppm). CO₂ хоёр дахин нэмэгдэхэд F ≈ 3.7 Вт/м².</p><p>Тэнцвэрт T: ΔT = λ·F, энд λ = ECS/3.7 (K/(Вт/м²)); <b>ECS</b> (уур амьсгалын мэдрэмж) 2.5–4 °C. Далайн дулааны инерц (τ ≈ 20–60 жил) учир бодит дулаарал тэнцвэрээс хоцордог.</p><p><b>Мөс–альбедогийн эерэг буцах холбоо:</b> дулаарахад цас, мөс хайлж α буурснаар дулаарал улам эрчимждэг.</p><p>Монгол орон эх газрын, өндөрлөг байрлалтай тул дэлхийн дунджаас ≈1.9 дахин хурдан дулаарч, 1940–2020 онд <b>≈2.2 °C</b> нэмэгдсэн.</p>",
    steps: ["Суурь үе (1850) болон альбедог тохируулна", "Түүхэн CO₂-ийн замаар загварыг гүйлгэнэ", "Ажиглагдсан дулааралтай (≈1.2 °C) харьцуулж загварыг шалгана", "Ирээдүйн хувилбар (SSP) сонгоно", "Уур амьсгалын мэдрэмж ECS-ийн нөлөөг шалгана", "2100 оны ΔT, Монгол орны дулааралыг бүртгэнэ"],
    params: [
      { k: "scen", n: "Хувилбар", opts: Object.entries(SCEN).map(([k, v]) => [k, v[0]]), v: "mid" },
      { k: "ecs", n: "Уур амьсгалын мэдрэмж ECS", u: "°C", min: 1.5, max: 5, step: 0.1, v: 3 },
      { k: "alb", n: "Альбедо α", min: 0.25, max: 0.38, step: 0.005, v: 0.3 },
      { k: "tau", n: "Далайн дулааны инерц τ", u: "жил", min: 5, max: 60, step: 5, v: 25 },
    ],
    actions: [{ k: "run", n: "Ажиллуулах", icon: "play", pri: true }, { k: "y10", n: "+10 жил", icon: "timer" }, { k: "y2100", n: "2100 он хүртэл", icon: "zap" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Он", y: "ΔT, °C", type: "line", series: [{ n: "Дэлхий", c: "#b91c1c" }, { n: "Монгол", c: "#f59e0b" }], lines: [{ y: 1.5, n: "1.5 °C", c: "#16a34a" }, { y: 2, n: "2 °C", c: "#f97316" }] },
    cols: ["Он", "CO₂, ppm", "F, Вт/м²", "ΔT дэлхий", "ΔT Монгол"],
    view: { pos: [0.6, 6.0, 11.5], target: [-0.6, 2.4, 0] },
    reset() { yr = 1850; C = C0; Tk = T0; run = false; hist = []; dirty = true; tacc = 0;
      X.act("run", { n: "Ажиллуулах", icon: "play", on: false }); X.plotClear(); X.result(null); X.step(0); paintEarth(); },
    onParam() { dirty = true; },
    onAction(k) {
      dirty = true;
      const put = () => { hist.push([yr, C, dT()]); if (hist.length > 600) hist.shift(); X.plot(0, +yr.toFixed(0), +dT().toFixed(3)); X.plot(1, +yr.toFixed(0), +dTmn().toFixed(3)); };
      if (k === "run") { run = !run; X.act("run", { n: run ? "Зогсоох" : "Ажиллуулах", icon: run ? "pause" : "play", on: run }); if (run) X.step(1); }
      else if (k === "y10") { for (let i = 0; i < 10; i++) { step(1); put(); } X.step(1); }
      else if (k === "y2100") { while (yr < 2100) { step(1); put(); } X.step(3); run = false; X.act("run", { n: "Ажиллуулах", icon: "play", on: false }); }
      else if (k === "rec") {
        X.row([yr.toFixed(0), +C.toFixed(0), +forcing(C).toFixed(2), +dT().toFixed(2), +dTmn().toFixed(2)]); X.step(5);
        X.result(`${yr.toFixed(0)} он: CO₂ = <b>${C.toFixed(0)} ppm</b> → F = 5.35·ln(${C.toFixed(0)}/280) = <b>${forcing(C).toFixed(2)} Вт/м²</b>; ECS = ${X.p.ecs} °C тул ΔT = <b>${dT().toFixed(2)} °C</b> (тэнцвэрт ${(Teq() - T0).toFixed(2)} °C, инерцээр хоцорч байна). Монгол орон ≈1.9 дахин хурдан: <b>${dTmn().toFixed(2)} °C</b>. ${dT() > 2 ? "Парисын 2 °C хязгаарыг давсан — цөлжилт, зудын эрсдэл эрс нэмэгдэнэ." : dT() > 1.5 ? "1.5 °C-ийн зорилтыг давсан." : "Парисын зорилтын хүрээнд байна."}`);
      }
    },
    tick(dt) {
      if (run) { tacc += dt * 14; while (tacc >= 1) { tacc -= 1; step(1); hist.push([yr, C, dT()]); if (hist.length > 600) hist.shift(); if (Math.round(yr) % 2 === 0) { X.plot(0, +yr.toFixed(0), +dT().toFixed(3)); X.plot(1, +yr.toFixed(0), +dTmn().toFixed(3)); } if (yr >= 2100) { run = false; X.act("run", { n: "Ажиллуулах", icon: "play", on: false }); X.step(3); } } dirty = true; }
      gl.rotation.y += dt * 0.25;
      const w = clamp(dT() / 5, 0, 1);
      atm.material.opacity = 0.12 + w * 0.22; atm.material.color.copy(X.col(mix("#60a5fa", "#ef4444", w)));
      irM.opacity = 0.25 + 0.35 * w + 0.08 * Math.sin(yr + performance.now() / 300);
      ir.forEach((m, i) => { const a = i * TAU / 6 + performance.now() / 4000; m.position.set(Math.cos(a) * (1.85 + 0.12 * Math.sin(performance.now() / 500 + i)), Math.sin(a) * 1.85, 0); m.rotation.z = a - Math.PI / 2; });
      if (g10(dt) && dirty) { dirty = run; draw(); paintEarth(); lblT.set(`ΔT = ${dT() >= 0 ? "+" : ""}${dT().toFixed(2)} °C`); }
    },
    read: () => [["Он", yr.toFixed(0)], ["CO₂", C.toFixed(0), "ppm"], ["Нөлөөлөл F", forcing(C).toFixed(2), "Вт/м²"], ["ΔT дэлхий", (dT() >= 0 ? "+" : "") + dT().toFixed(2), "°C"], ["ΔT Монгол", (dTmn() >= 0 ? "+" : "") + dTmn().toFixed(2), "°C"]],
    busy: () => run,
    snap: () => ({ y: yr, C: +C.toFixed(1), T: +Tk.toFixed(3), r: run }),
    load(s) { if (!s) return; yr = sNum(s.y, 1850, 1e5, yr); C = sNum(s.C, 1, 1e5, C); Tk = sNum(s.T, 100, 1000, Tk); run = !!s.r; dirty = true; }, // yr хавчина: «2100 он хүртэл» while давталт
  };
};

/* ======================= div — зүйлийн олон янз байдлын индекс ======================= */
M.div = (X) => {
  const T = X.T;
  // Монголын хээр, ойт хээр, цөлийн бэлийн ургамлын зохиомол бүлгэмдэл
  const HAB = {
    steppe: ["Хээр", [["Хялгана", 34], ["Ботууль", 22], ["Агь", 14], ["Таана", 10], ["Дэрс", 8], ["Алтан хундага", 5], ["Шарилж", 4], ["Ямаан шийр", 2], ["Нангиад бударгана", 1]]],
    forest: ["Ойт хээр", [["Улаан бударгана", 18], ["Хялгана", 16], ["Улалж", 15], ["Ботууль", 13], ["Сөөгөн хайлаас", 11], ["Монгол шарилж", 9], ["Цагаан турамны өвс", 7], ["Алирс", 5], ["Үхрийн нүд", 4], ["Гүргэм", 2]]],
    desert: ["Цөлийн бэл", [["Бударгана", 58], ["Заг", 20], ["Хармаг", 10], ["Сульхир", 7], ["Шарилж", 3], ["Хазаар өвс", 2]]],
    degraded: ["Талхлагдсан бэлчээр", [["Хазаар өвс", 72], ["Шарилж", 18], ["Тэмээн хялгана", 7], ["Хялгана", 3]]],
  };
  const cfg = () => HAB[X.p.hab] || HAB.steppe;
  /* ---- 3D: квадрат рам, хээрийн дээж ---- */
  const plot = X.add(X.rbox(9.0, 0.22, 5.0, 0.1, "#8aa15e", { r: 0.95 }), -0.6, 0, -0.2);
  X.tag(plot, "Судалгааны талбай — санамсаргүй квадрат түүвэрлэлт");
  const SPC = ["#4d7c0f", "#65a30d", "#84cc16", "#a3b64a", "#ca8a04", "#b45309", "#166534", "#15803d", "#3f6212", "#78716c"];
  const PN = 320, plants = swarm(X, merge(T, [tf(new T.ConeGeometry(0.055, 0.34, 5), (g) => g.translate(0, 0.17, 0)), tf(new T.ConeGeometry(0.05, 0.26, 5), (g) => { g.rotateZ(0.6); g.translate(0.06, 0.12, 0); })]), "#65a30d", PN, { colors: true, flat: true, r: 0.9, shadow: false });
  const D = new T.Object3D(), rr0 = rng(11);
  const ppos = Array.from({ length: PN }, () => [-5.0 + rr0() * 8.8, -2.6 + rr0() * 4.8, rr0() * TAU, 0.7 + rr0() * 0.7]);
  // квадратын рам (1 м²)
  const frame = new T.Group(); X.add(frame, -2.0, 0.22, -0.4);
  [[0, 0.5], [0, -0.5], [0.5, 0], [-0.5, 0]].forEach(([x, z], i) => { const b = X.box(i < 2 ? 1.06 : 0.06, 0.05, i < 2 ? 0.06 : 1.06, "#fbbf24"); b.position.set(x, 0, z); frame.add(b); });
  X.tag(frame, "1 м² квадрат — дарж шинэ цэгт шилжүүлэх", () => inst.onAction("quad"));
  const bag = X.add(X.rbox(0.6, 0.7, 0.3, 0.08, "#f8fafc", { r: 0.6, op: 0.75 }), 4.4, 0.22, 1.9); X.tag(bag, "Гербарийн уут, тэмдэглэлийн дэвтэр");
  const lens = X.add(X.cyl(0.22, 0.22, 0.03, X.glass()), 4.0, 0.6, 1.2); lens.rotation.x = 0.5;
  const mon = desk(X, 3.4, -1.6, { w: 5.2, h: 3.2, tag: "Компьютер — олон янз байдлын индекс" });
  X.label("Квадратаар түүвэрлэх (1 м²)", [-2.0, 1.2, -0.4]);
  const lblH = X.label("", [-0.6, 0.9, 2.2], { cls: "big" });

  /* ---- түүвэрлэлт ---- */
  let quads = 0, counts = {}, accum = [], dirty = true, fx = 0, qpos = [-2.0, -0.4];
  const g10 = gate(10);
  const total = () => sum(Object.values(counts));
  const S = () => Object.keys(counts).length;
  const shannon = () => { const N = total(); if (!N) return 0; let h = 0; for (const v of Object.values(counts)) { const p = v / N; if (p > 0) h -= p * Math.log(p); } return h; };
  const simpson = () => { const N = total(); if (N < 2) return 0; let s = 0; for (const v of Object.values(counts)) s += v * (v - 1); return 1 - s / (N * (N - 1)); };
  const even = () => S() > 1 ? shannon() / Math.log(S()) : 0;
  function sampleQuad() {
    const pool = cfg()[1], tot = sum(pool.map((p) => p[1])), n = 8 + ((Math.random() * 10) | 0);
    for (let i = 0; i < n; i++) { let r = Math.random() * tot; let pick = pool[0][0]; for (const [nm, w] of pool) { r -= w; if (r <= 0) { pick = nm; break; } } counts[pick] = (counts[pick] || 0) + 1; }
    quads++; accum.push([quads, S()]);
    X.plot(0, quads, S()); X.plot(1, quads, +shannon().toFixed(3));
    qpos = [-4.6 + Math.random() * 7.6, -2.2 + Math.random() * 4.0]; fx = 0.5; dirty = true;
  }
  function draw() {
    const c = mon.ctx, W = mon.W, H = mon.H, N = total();
    scr(c, W, H, "Биологийн олон янз байдал — " + cfg()[0], `${quads} квадрат · n = ${N}`, "#4ade80");
    const bw = (W - 48) / 4;
    [["Зүйлийн баялаг S", String(S()), "#4ade80"], ["Шеннон H′", shannon().toFixed(3), "#60a5fa"], ["Симпсон D", simpson().toFixed(3), "#f472b6"], ["Жигд байдал J′", even().toFixed(3), "#fbbf24"]]
      .forEach(([k, v, col], i) => { panel(c, 16 + bw * i, 56, bw - 8, 76, k); txt(c, v, 28 + bw * i, 108, { f: F(26, 800), c: col }); });
    panel(c, 16, 142, (W - 40) / 2, H - 158, "Зүйлийн элбэгшил (эрэмбэлсэн)");
    const list = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 10), mx = list[0] ? list[0][1] : 1;
    if (!list.length) txt(c, "«Квадрат авах» товчийг дарна уу", 32, 220, { f: F(16), c: "#64748b" });
    list.forEach(([nm, v], i) => {
      const y = 178 + i * 27, bwid = ((W - 40) / 2 - 190);
      c.fillStyle = "#15203c"; c.fillRect(150, y - 9, bwid, 18);
      c.fillStyle = SPC[i % SPC.length]; c.fillRect(150, y - 9, bwid * v / mx, 18);
      txt(c, nm.slice(0, 16), 140, y, { f: F(14, 700), c: "#cbd5e1", a: "right" });
      txt(c, `${v} (${(v / N * 100).toFixed(1)}%)`, 158 + bwid, y, { f: F(13, 700), c: "#94a3b8" });
    });
    const px = 24 + (W - 40) / 2;
    panel(c, px, 142, (W - 40) / 2 - 8, 170, "Зүйлийн хуримтлалын муруй");
    mplot(c, px + 8, 168, (W - 40) / 2 - 32, 136, [{ pts: accum, c: "#4ade80", w: 3 }, { pts: accum, c: "#22c55e", dots: 3 }],
      { xr: [0, Math.max(10, quads)], yr: [0, Math.max(6, cfg()[1].length + 1)], l: 40, xl: "квадратын тоо", yl: "зүйлийн тоо", lines: [{ y: cfg()[1].length, n: "бүх зүйл", c: "#f59e0b" }] });
    panel(c, px, 322, (W - 40) / 2 - 8, H - 338, "Тайлбар");
    const hv = shannon();
    txt(c, `H′ = −Σ p·ln p = ${hv.toFixed(3)}`, px + 14, 352, { f: F(16, 700), c: "#cbd5e1" });
    txt(c, `H′max = ln S = ${(S() > 0 ? Math.log(S()) : 0).toFixed(3)}`, px + 14, 378, { f: F(15, 700), c: "#94a3b8" });
    txt(c, hv > 2.2 ? "Олон янз байдал өндөр" : hv > 1.2 ? "Дунд зэрэг" : "Бага — нэг зүйл давамгайлж байна", px + 14, 406, { f: F(16, 800), c: hv > 2.2 ? "#4ade80" : hv > 1.2 ? "#fbbf24" : "#f87171" });
    txt(c, `Түүвэрлэлт ${quads >= 8 ? "хангалттай (муруй тэгшрэв)" : "дутуу — квадрат нэмнэ үү"}`, px + 14, 432, { f: F(15, 700), c: quads >= 8 ? "#4ade80" : "#94a3b8" });
    mon.refresh();
  }
  const inst = {
    title: "Зүйлийн олон янз байдал — Шеннон, Симпсоны индекс",
    goal: "Квадратаар санамсаргүй түүвэрлэж зүйлийн элбэгшлийг тоолон, Шенноны H′, Симпсоны D, жигд байдал ба зүйлийн хуримтлалын муруйг байгуулах.",
    kit: ["1 м² квадрат рам", "Ургамал тодорхойлогч, гербарийн уут", "Томруулагч шил", "GPS, тэмдэглэлийн дэвтэр", "Статистик боловсруулалтын программ"],
    theory: "<p><b>Шенноны индекс:</b> H′ = −Σ p<sub>i</sub>·ln p<sub>i</sub>, энд p<sub>i</sub> — i-р зүйлийн эзлэх хувь. Ихэвчлэн 1.5–3.5 хооронд байна.</p><p><b>Симпсоны индекс:</b> D = 1 − Σ n<sub>i</sub>(n<sub>i</sub>−1)/(N(N−1)) — санамсаргүй сонгосон хоёр бодгаль өөр зүйл байх магадлал.</p><p><b>Жигд байдал (Pielou):</b> J′ = H′/ln S — 1-д ойр бол бүх зүйл ижил элбэг.</p><p><b>Зүйлийн хуримтлалын муруй</b> тэгшрэх нь түүвэрлэлт хангалттайг заана. Талхлагдсан бэлчээрт нэг зүйл (жишээ нь хазаар өвс) давамгайлж H′, J′ эрс буурдаг — энэ нь биоиндикаторын үзүүлэлт болно.</p>",
    steps: ["Судалгааны талбай, амьдрах орчноо сонгоно", "Квадратыг санамсаргүй байрлалд тавина", "Квадрат доторх бодгалийг зүйлээр тоолно", "Түүвэрлэлтийг давтаж хуримтлалын муруйг хянана", "H′, D, J′ индексийг тооцно", "Орчнуудыг харьцуулж биоиндикаторын дүгнэлт гаргана"],
    params: [
      { k: "hab", n: "Амьдрах орчин", opts: Object.entries(HAB).map(([k, v]) => [k, v[0]]), v: "steppe" },
      { k: "nq", n: "Нэг удаад авах квадрат", u: "ш", min: 1, max: 10, step: 1, v: 1 },
    ],
    actions: [{ k: "quad", n: "Квадрат авах", icon: "search", pri: true }, { k: "q10", n: "+10 квадрат", icon: "plus" }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "clr", n: "Цэвэрлэх", icon: "reset" }],
    chart: { x: "Квадратын тоо", y: "Үзүүлэлт", type: "both", series: [{ n: "Зүйлийн тоо S", c: "#16a34a" }, { n: "Шеннон H′", c: "#2563eb" }] },
    cols: ["Орчин", "Квадрат", "n", "S", "H′", "D", "J′"],
    view: { pos: [0.2, 6.2, 10.8], target: [-0.4, 0.6, 0] },
    reset() { quads = 0; counts = {}; accum = []; dirty = true; X.plotClear(); X.result(null); X.step(0); X.step(1);
      const pool = cfg()[1];
      for (let i = 0; i < PN; i++) { const p = ppos[i]; let r = Math.random() * sum(pool.map((q) => q[1])), si = 0; for (let k = 0; k < pool.length; k++) { r -= pool[k][1]; if (r <= 0) { si = k; break; } }
        D.position.set(p[0], 0.22, p[1]); D.rotation.set(0, p[2], 0); D.scale.setScalar(p[3]); D.updateMatrix(); plants.setMatrixAt(i, D.matrix); plants.setColorAt(i, ccol(X, SPC[si % SPC.length])); }
      plants.instanceMatrix.needsUpdate = true; if (plants.instanceColor) plants.instanceColor.needsUpdate = true;
    },
    onParam(k) { if (k === "hab") this.reset(); dirty = true; },
    onAction(k) {
      dirty = true;
      if (k === "quad") { for (let i = 0; i < +X.p.nq; i++) sampleQuad(); X.step(2); X.step(3); }
      else if (k === "q10") { for (let i = 0; i < 10; i++) sampleQuad(); X.step(2); X.step(3); }
      else if (k === "clr") { quads = 0; counts = {}; accum = []; X.plotClear(); X.result(null); }
      else if (k === "rec") {
        if (!quads) return X.note("Эхлээд квадрат авна уу", true);
        X.row([cfg()[0], quads, total(), S(), +shannon().toFixed(3), +simpson().toFixed(3), +even().toFixed(3)]); X.step(4); X.step(5);
        const dom = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
        X.result(`${cfg()[0]} — ${quads} квадрат, ${total()} бодгаль: S = <b>${S()}</b>, H′ = <b>${shannon().toFixed(3)}</b>, D = <b>${simpson().toFixed(3)}</b>, J′ = <b>${even().toFixed(3)}</b>. Давамгайлагч зүйл: ${dom[0]} (${(dom[1] / total() * 100).toFixed(1)}%). ${even() < 0.6 ? "Жигд байдал бага — бүлгэмдэл талхлагдсан байж болзошгүй." : "Зүйлүүд харьцангуй жигд тархсан, бүлгэмдэл эрүүл."}`);
      }
    },
    tick(dt) {
      if (fx > 0) { fx -= dt; frame.position.set(lerp(frame.position.x, qpos[0], 0.2), 0.24 + Math.sin(fx * 9) * 0.08, lerp(frame.position.z, qpos[1], 0.2)); }
      else frame.position.y = 0.24;
      if (g10(dt) && dirty) { dirty = false; draw(); lblH.set(quads ? `H′ = ${shannon().toFixed(2)} · S = ${S()}` : "түүвэр алга"); }
    },
    read: () => [["Квадрат", quads], ["Бодгаль", total()], ["Зүйл S", S()], ["Шеннон H′", shannon().toFixed(3)], ["Жигд J′", even().toFixed(3)]],
    busy: () => false,
    snap: () => ({ q: quads, c: counts }),
    // q — давталтын тоо тул хавчина (1e9 өгвөл таб гацна); c — зөвхөн энэ орчны зүйлийн нэр, бүхэл тоо
    load(s) { if (!s) return; quads = sInt(s.q, 0, 10000); counts = {};
      if (isObj(s.c)) for (const [nm] of cfg()[1]) if (Object.prototype.hasOwnProperty.call(s.c, nm)) { const v = sInt(s.c[nm], 0, 1e7); if (v > 0) counts[nm] = v; }
      accum = []; const sN = S(); for (let i = 1; i <= quads; i++) accum.push([i, sN]); dirty = true; },
  };
  return inst;
};
/* ======================= grid — 24 цагийн микрогрид (SCADA) ======================= */
M.grid = (X) => {
  const T = X.T;
  /* ---- 3D: нарны панел, салхин турбин, батерей, дизель генератор, ачааллын гэр ---- */
  const pad = X.add(X.rbox(13.0, 0.22, 5.8, 0.12, "#9aa6b8", { r: 0.9 }), 0, 0, -0.3);
  X.tag(pad, "Тусгаарлагдсан сумын микрогрид");
  // PV массив (3 эгнээ)
  const pvG = new T.Group(); X.add(pvG, -4.6, 0.22, 0.4);
  const panels = [];
  for (let r = 0; r < 2; r++) for (let k = 0; k < 3; k++) {
    const p = X.rbox(1.3, 0.06, 0.85, 0.02, "#1e3a8a", { r: 0.25, m: 0.35 });
    p.position.set(k * 1.45 - 1.45, 0.6, r * 1.5 - 0.7); p.rotation.x = -0.6; pvG.add(p); panels.push(p);
    const leg = X.cyl(0.04, 0.04, 0.6, "#94a3b8", { m: 0.7 }); leg.position.set(k * 1.45 - 1.45, 0, r * 1.5 - 0.7); pvG.add(leg);
  }
  X.tag(pvG, "Нарны зайн массив (PV)");
  // салхин турбин
  const wt = new T.Group(); X.add(wt, -0.4, 0.22, -1.6);
  wt.add(X.cyl(0.11, 0.17, 3.4, "#e5e7eb", { r: 0.5 }));
  const nac = X.rbox(0.42, 0.3, 0.6, 0.1, "#cbd5e1"); nac.position.set(0, 3.35, 0); wt.add(nac);
  const hub = new T.Group(); hub.position.set(0, 3.5, 0.34); wt.add(hub);
  hub.add(X.sphere(0.11, "#94a3b8"));
  for (let i = 0; i < 3; i++) { const b = X.box(0.1, 1.55, 0.035, "#f8fafc"); b.rotation.z = i * TAU / 3; b.position.set(Math.sin(i * TAU / 3) * 0, 0, 0.06); hub.add(b); }
  X.tag(wt, "Салхин турбин (10 кВт, 3 ир)");
  // батерей, инвертер
  const bat = X.add(X.rbox(1.5, 1.5, 0.9, 0.08, "#1f2937", { r: 0.5 }), 2.2, 0.22, 1.3);
  X.tag(bat, "Лити-ион батерейн банк (100 кВт·ц)");
  const socBar = X.screen(1.2, 1.2, { px: 192, bg: "#0b1020" }); socBar.mesh.position.set(2.2, 0.97, 1.76); X.add(socBar.mesh, 2.2, 0.97, 1.76);
  const inv = X.add(X.rbox(0.7, 1.1, 0.45, 0.06, "#e2e8f0", { r: 0.5 }), 3.4, 0.22, 1.3); X.tag(inv, "Гибрид инвертер (хоёр чиглэлт)");
  // дизель генератор
  const dg = new T.Group(); X.add(dg, 5.1, 0.22, -0.6);
  dg.add(X.rbox(1.7, 0.9, 1.0, 0.08, "#b45309", { r: 0.6 }));
  const stack = X.cyl(0.08, 0.1, 0.8, "#374151", { m: 0.6 }); stack.position.set(0.6, 0.9, -0.3); dg.add(stack);
  const smoke = new T.Mesh(new T.SphereGeometry(0.18, 10, 8), glowM(X, "#64748b", 0)); smoke.position.set(0.6, 1.9, -0.3); dg.add(smoke);
  X.tag(dg, "Дизель генератор (нөөц, 30 кВт)");
  // ачаалал — сум (гэрүүд)
  const vill = new T.Group(); X.add(vill, -2.4, 0.22, 2.0);
  const winM = own(X, "#fde68a", { e: "#fbbf24", ei: 0 });
  const wins = [];
  for (let i = 0; i < 4; i++) {
    const g2 = new T.Group(); g2.position.set(i * 1.0 - 1.5, 0, (i % 2) * 0.7);
    g2.add(X.cyl(0.3, 0.32, 0.3, "#f8fafc", { r: 0.9 }));
    const rf = X.cyl(0.05, 0.36, 0.22, "#e2e8f0"); rf.position.y = 0.3; g2.add(rf);
    const w = new T.Mesh(new T.BoxGeometry(0.1, 0.1, 0.02), winM); w.position.set(0, 0.17, 0.31); g2.add(w); wins.push(w);
    vill.add(g2);
  }
  X.tag(vill, "Сумын ачаалал (айл өрх, сургууль, эмнэлэг)");
  // SCADA самбар
  const mon = desk(X, 2.0, -2.4, { w: 6.0, h: 3.6, tag: "SCADA хяналтын самбар" });
  X.label("Микрогрид — 24 цагийн диспетчер", [0, 4.6, -1.6]);
  const lblS = X.label("", [2.2, 2.3, 1.3], { cls: "big" });

  /* ---- загвар: 24 цаг, 15 минутын алхам ---- */
  const STEP = 0.25, NS = 96;
  let hr = 0, soc = 0.5, hist = [], run = false, dirty = true, cost = 0, fuel = 0, unmet = 0, spill = 0, dieselOn = 0, acc = 0;
  const g10 = gate(10);
  const CAP = () => +X.p.pv, WCAP = () => +X.p.wind, BCAP = () => +X.p.bat, PK = () => +X.p.load;
  // нарны цацраг (сарын дундаж тунгалаг өдөр), салхины профиль, ачааллын профиль
  const sol = (h) => { const x = (h - 12.4) / 4.4; return Math.max(0, Math.exp(-x * x) * (X.p.wx === "cloud" ? 0.45 : X.p.wx === "storm" ? 0.2 : 1)); };
  const wind = (h) => clamp((0.45 + 0.4 * Math.sin((h - 3) / 24 * TAU) + 0.25 * Math.sin(h * 1.7)) * (X.p.wx === "storm" ? 1.5 : X.p.wx === "calm" ? 0.3 : 1), 0, 1);
  const loadP = (h) => PK() * (0.45 + 0.28 * Math.exp(-(((h - 8) / 2.2) ** 2)) + 0.55 * Math.exp(-(((h - 20) / 2.6) ** 2)) + 0.1 * Math.sin(h / 24 * TAU));
  function step() {
    const pv = CAP() * sol(hr), wd = WCAP() * wind(hr), ld = loadP(hr), gen = pv + wd;
    let net = gen - ld, dies = 0, chg = 0, dis = 0, cut = 0, sp = 0;
    const emax = BCAP(), eff = 0.95;
    if (net > 0) { const room = (1 - soc) * emax / STEP / eff; chg = Math.min(net, room, emax * 0.5); sp = net - chg; soc = clamp(soc + chg * STEP * eff / emax, 0, 1); }
    else {
      const need = -net, avail = Math.max(0, (soc - +X.p.socmin / 100) * emax / STEP * eff);
      dis = Math.min(need, avail, emax * 0.5); soc = clamp(soc - dis * STEP / eff / emax, 0, 1);
      const rest = need - dis;
      if (rest > 0.01) { if (X.p.diesel) { dies = Math.min(rest, 30); cut = rest - dies; } else cut = rest; }
    }
    dieselOn = dies;
    fuel += dies * STEP * 0.28;                   // л (0.28 л/кВт·ц)
    cost += dies * STEP * 0.28 * 3200 + cut * STEP * 15000;  // ₮ (түлш + тасалдлын өртөг)
    unmet += cut * STEP; spill += sp * STEP;
    hist.push({ h: hr, pv, wd, ld, dies, chg, dis, soc, cut });
    if (hist.length > NS) hist.shift();
    hr = +(hr + STEP).toFixed(2);
    X.plot(0, hr, +ld.toFixed(2)); X.plot(1, hr, +(pv + wd).toFixed(2)); X.plot(2, hr, +(soc * 100).toFixed(1));
  }
  function draw() {
    const c = mon.ctx, W = mon.W, H = mon.H, h = hist[hist.length - 1] || { pv: 0, wd: 0, ld: 0, dies: 0, soc, cut: 0 };
    scr(c, W, H, "SCADA — тусгаарлагдсан микрогрид", `${String(Math.floor(hr) % 24).padStart(2, "0")}:${String(Math.round((hr % 1) * 60)).padStart(2, "0")}`, h.cut > 0.01 ? "#f43f5e" : "#4ade80");
    const bw = (W - 48) / 5;
    [["Нар (PV)", h.pv.toFixed(1) + " кВт", "#fbbf24"], ["Салхи", h.wd.toFixed(1) + " кВт", "#38bdf8"], ["Ачаалал", h.ld.toFixed(1) + " кВт", "#e2e8f0"],
     ["Дизель", h.dies.toFixed(1) + " кВт", h.dies > 0 ? "#f97316" : "#64748b"], ["Батерей SOC", (soc * 100).toFixed(0) + " %", soc < +X.p.socmin / 100 + 0.05 ? "#f87171" : "#4ade80"]]
      .forEach(([k, v, col], i) => { panel(c, 16 + bw * i, 56, bw - 8, 76, k); txt(c, v, 26 + bw * i, 108, { f: F(21, 800), c: col }); });
    panel(c, 16, 142, W - 32, 196, "Чадлын баланс (24 цаг)");
    mplot(c, 24, 168, W - 48, 162, [
      { pts: hist.map((q) => [q.h, q.ld]), c: "#e2e8f0", w: 3 },
      { pts: hist.map((q) => [q.h, q.pv]), c: "#fbbf24", w: 2 },
      { pts: hist.map((q) => [q.h, q.wd]), c: "#38bdf8", w: 2 },
      { pts: hist.map((q) => [q.h, q.dies]), c: "#f97316", w: 2 },
      { pts: hist.map((q) => [q.h, q.cut]), c: "#f43f5e", w: 2, dash: [4, 4] },
    ], { xr: [0, 24], yr: [0, Math.max(PK() * 1.3, CAP() * 1.1, 10)], l: 52, nx: 8, xl: "цаг", yl: "кВт", fx: (v) => String(Math.round(v)) });
    txt(c, "цагаан — ачаалал · шар — PV · цэнхэр — салхи · улбар — дизель · улаан — тасалдал", 36, 324, { f: F(13, 700), c: "#64748b" });
    panel(c, 16, 346, (W - 40) / 2, H - 362, "Батерейн SOC");
    mplot(c, 24, 372, (W - 40) / 2 - 16, H - 398, [{ pts: hist.map((q) => [q.h, q.soc * 100]), c: "#4ade80", w: 3 }],
      { xr: [0, 24], yr: [0, 100], l: 46, nx: 6, xl: "цаг", yl: "SOC, %", lines: [{ y: +X.p.socmin, n: "доод хязгаар", c: "#f43f5e" }] });
    const px = 24 + (W - 40) / 2;
    panel(c, px, 346, (W - 40) / 2 - 8, H - 362, "Өдрийн эрчим хүч ба өртөг");
    const E = hist.reduce((a, q) => ({ pv: a.pv + q.pv * STEP, wd: a.wd + q.wd * STEP, ld: a.ld + q.ld * STEP, di: a.di + q.dies * STEP }), { pv: 0, wd: 0, ld: 0, di: 0 });
    const ren = E.pv + E.wd + 1e-9;
    [["Нар", E.pv.toFixed(1) + " кВт·ц", "#fbbf24"], ["Салхи", E.wd.toFixed(1) + " кВт·ц", "#38bdf8"], ["Дизель", E.di.toFixed(1) + " кВт·ц", "#f97316"],
     ["Хангасан ачаалал", (E.ld - unmet).toFixed(1) + " кВт·ц", "#e2e8f0"], ["Сэргээгдэх эзлэх хувь", (100 * (ren - spill) / Math.max(0.01, E.ld)).toFixed(0) + " %", "#4ade80"],
     ["Түлш / өртөг", fuel.toFixed(1) + " л · " + (cost / 1000).toFixed(0) + " мян.₮", "#f472b6"]].forEach(([k, v, col], i) => {
      txt(c, k, px + 14, 376 + i * 24, { f: F(14, 700), c: "#94a3b8" });
      txt(c, v, px + (W - 40) / 2 - 20, 376 + i * 24, { f: F(15, 800), c: col, a: "right" });
    });
    mon.refresh();
    socBar.set((cc, w2, h2) => { cc.fillStyle = "#0b1020"; cc.fillRect(0, 0, w2, h2); cc.fillStyle = soc > 0.5 ? "#22c55e" : soc > 0.25 ? "#f59e0b" : "#ef4444"; cc.fillRect(8, h2 * (1 - soc) + 8, w2 - 16, h2 * soc - 16);
      cc.fillStyle = "#e2e8f0"; cc.font = "800 34px ui-monospace, monospace"; cc.textAlign = "center"; cc.fillText((soc * 100).toFixed(0) + "%", w2 / 2, h2 / 2 + 12); });
  }
  const inst = {
    title: "Ухаалаг микрогрид — нар, салхи, батерей, дизелийн хуваарилалт",
    goal: "Тусгаарлагдсан сумын 24 цагийн ачааллыг нар, салхи, батерей, дизелээр хангах диспетчерийн стратегийг загварчилж, өртөг, сэргээгдэх эрчим хүчний эзлэх хувийг оновчлох.",
    kit: ["Нарны зайн массив (PV)", "Салхин турбин 10 кВт", "Лити-ион батерейн банк", "Гибрид инвертер", "Дизель генератор (нөөц)", "SCADA хяналтын систем"],
    theory: "<p><b>Чадлын баланс:</b> P<sub>PV</sub> + P<sub>салхи</sub> + P<sub>батерей</sub> + P<sub>дизель</sub> = P<sub>ачаалал</sub> (алдагдал орсон).</p><p>Батерейн цэнэгийн төлөв: <b>SOC(t+Δt) = SOC(t) + (η·P<sub>цэнэг</sub> − P<sub>ялгаралт</sub>/η)·Δt / E<sub>бат</sub></b>, η ≈ 0.95. SOC-ийн доод хязгаар (жишээ нь 20%) нь батерейн ашиглалтын хугацааг хамгаална.</p><p><b>Диспетчерийн дүрэм:</b> илүүдэл эрчим хүчийг эхлээд батерейд, дараа нь хаях (curtailment); дутагдлыг эхлээд батерейгаар, дараа нь дизелээр нөхөх.</p><p>Үзүүлэлт: сэргээгдэх эрчим хүчний эзлэх хувь, хангагдаагүй ачаалал (LOLE), дизелийн түлш (≈0.28 л/кВт·ц), нийт өртөг.</p>",
    steps: ["PV, салхи, батерейн хүчин чадлыг тохируулна", "Цаг агаарын нөхцөлөө сонгоно", "24 цагийг гүйлгэж чадлын балансыг ажиглана", "SOC доод хязгаарт хүрэх үеийг тэмдэглэнэ", "Дизелийг асаах/унтраах нөлөөг харьцуулна", "Сэргээгдэх хувь, түлш, өртгийг бүртгэж оновчлол хийнэ"],
    params: [
      { k: "pv", n: "Нарны массивын хүчин чадал", u: "кВт", min: 0, max: 80, step: 5, v: 40 },
      { k: "wind", n: "Салхин турбин", u: "кВт", min: 0, max: 40, step: 5, v: 10 },
      { k: "bat", n: "Батерейн багтаамж", u: "кВт·ц", min: 10, max: 300, step: 10, v: 100 },
      { k: "load", n: "Оргил ачаалал", u: "кВт", min: 5, max: 60, step: 5, v: 25 },
      { k: "socmin", n: "SOC доод хязгаар", u: "%", min: 10, max: 50, step: 5, v: 20 },
      { k: "wx", n: "Цаг агаар", opts: [["clear", "Цэлмэг"], ["cloud", "Үүлэрхэг"], ["storm", "Шуургатай"], ["calm", "Салхигүй"]], v: "clear" },
      { k: "diesel", n: "Дизель генератор", bool: true, v: true },
    ],
    actions: [{ k: "run", n: "Ажиллуулах", icon: "play", pri: true }, { k: "h1", n: "+1 цаг", icon: "timer" }, { k: "day", n: "Бүтэн хоног", icon: "zap" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Цаг", y: "кВт / SOC %", xr: [0, 24], type: "line", series: [{ n: "Ачаалал, кВт", c: "#475569" }, { n: "Сэргээгдэх, кВт", c: "#16a34a" }, { n: "SOC, %", c: "#2563eb" }] },
    cols: ["Цаг", "Ачаалал, кВт", "SOC, %", "Дизель, кВт", "Тасалдал, кВт"],
    view: { pos: [0.4, 6.8, 12.0], target: [0, 1.4, 0] },
    reset() { hr = 0; soc = 0.5; hist = []; cost = 0; fuel = 0; unmet = 0; spill = 0; dieselOn = 0; run = false; acc = 0; dirty = true;
      X.act("run", { n: "Ажиллуулах", icon: "play", on: false }); X.plotClear(); X.result(null); X.step(0); X.step(1); },
    onParam(k) { dirty = true; if (k === "pv" || k === "wind" || k === "bat" || k === "load" || k === "wx") this.reset(); },
    onAction(k) {
      dirty = true;
      if (k === "run") { run = !run; X.act("run", { n: run ? "Зогсоох" : "Ажиллуулах", icon: run ? "pause" : "play", on: run }); if (run) X.step(2); }
      else if (k === "h1") { for (let i = 0; i < 4; i++) step(); X.step(2); }
      else if (k === "day") { const n = Math.max(0, Math.round((24 - hr) / STEP)); for (let i = 0; i < n; i++) step(); run = false; X.act("run", { n: "Ажиллуулах", icon: "play", on: false }); X.step(2); X.step(3); }
      else if (k === "rec") {
        const h = hist[hist.length - 1] || { ld: 0, dies: 0, cut: 0 };
        X.row([hr.toFixed(2), +h.ld.toFixed(1), +(soc * 100).toFixed(0), +h.dies.toFixed(1), +h.cut.toFixed(2)]); X.step(5);
        const E = hist.reduce((a, q) => ({ r: a.r + (q.pv + q.wd) * STEP, l: a.l + q.ld * STEP, d: a.d + q.dies * STEP }), { r: 0, l: 0, d: 0 });
        const share = 100 * (E.r - spill) / Math.max(0.01, E.l);
        X.result(`${hr.toFixed(1)} цагийн эцэст: сэргээгдэх эрчим хүчний эзлэх хувь <b>${share.toFixed(0)}%</b>, дизель <b>${E.d.toFixed(1)} кВт·ц</b> (${fuel.toFixed(1)} л), хангагдаагүй ачаалал <b>${unmet.toFixed(2)} кВт·ц</b>, хаясан илүүдэл ${spill.toFixed(1)} кВт·ц, нийт өртөг ≈ <b>${(cost / 1000).toFixed(0)} мян.₮</b>. ${unmet > 0.5 ? "Тасалдал гарсан — батерей эсвэл PV-ийн хүчин чадлыг нэмнэ үү." : spill > E.l * 0.25 ? "Илүүдэл их хаягдаж байна — батерейг томсгож эсвэл PV-г багасгаж болно." : "Систем тэнцвэртэй ажиллаж байна."}`);
      }
    },
    tick(dt) {
      if (run) { acc += dt; while (acc > 0.07) { acc -= 0.07; step(); if (hr >= 24) { run = false; X.act("run", { n: "Ажиллуулах", icon: "play", on: false }); X.step(3); break; } } dirty = true; }
      const h = hist[hist.length - 1] || { pv: 0, wd: 0, dies: 0, ld: 0 };
      hub.rotation.z -= dt * (0.6 + wind(hr) * 7);
      const night = sol(hr) < 0.05;
      winM.emissiveIntensity = night ? 1.2 : 0.1;
      panels.forEach((p) => { p.material = own(X, "#1e3a8a"); });
      pvG.rotation.z = 0; // статик массив
      smoke.material.opacity = clamp(h.dies / 20, 0, 0.5);
      smoke.position.y = 1.9 + (performance.now() / 900 % 1) * 0.5;
      smoke.scale.setScalar(1 + (performance.now() / 900 % 1));
      if (g10(dt) && dirty) { dirty = run; draw(); lblS.set(`SOC ${(soc * 100).toFixed(0)}% · ${h.ld.toFixed(1)} кВт`); }
    },
    read: () => { const h = hist[hist.length - 1] || { pv: 0, wd: 0, ld: 0, dies: 0 };
      return [["Цаг", String(Math.floor(hr) % 24).padStart(2, "0") + ":" + String(Math.round((hr % 1) * 60)).padStart(2, "0")], ["Ачаалал", h.ld.toFixed(1), "кВт"], ["Сэргээгдэх", (h.pv + h.wd).toFixed(1), "кВт"], ["SOC", (soc * 100).toFixed(0), "%"], ["Дизель", h.dies.toFixed(1), "кВт"], ["Тасалдал", unmet.toFixed(2), "кВт·ц"]]; },
    busy: () => run,
    snap: () => ({ h: hr, s: +soc.toFixed(3), r: run, f: +fuel.toFixed(2), c: Math.round(cost), u: +unmet.toFixed(2) }),
    load(s) { if (!s) return; hr = sNum(s.h, 0, 1e6, hr); soc = sNum(s.s, 0, 1, soc); run = !!s.r; fuel = sNum(s.f, 0, 1e9); cost = sNum(s.c, 0, 1e13); unmet = sNum(s.u, 0, 1e9); dirty = true; }, // hr ≥ 0: «Бүтэн хоног» (24 − hr)/STEP удаа давтана (сөрөг асар том hr-д төгсгөлгүй); 24-өөс давж болно (алхмаар)
  };
  return inst;
};
/* @@MODES@@ */

L.sim("model", (X, mode, sub) => (M[mode] || M.pop)(X, sub));
})();
