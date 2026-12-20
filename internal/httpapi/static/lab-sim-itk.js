/* surgalt.mn — мэдээллийн технологи, холбоо, роботын 14 хөдөлгүүрийн (cs, aint, sweng, cnet, csec, dsci, isys, itech, eleng,
   mmedia, iot, telco, wcomm, robai) НИЙТЛЭГ KIT. lab.js-ийн SD хүснэгтээр хөдөлгүүрийн файлаас өмнө ачаалагдана.
     const { rng, nf, tx, plot } = SGLabKit;            — X шаардахгүй цэвэр функцүүд (санамсаргүй тоо, формат, 2D канвас)
     SGLabKit.engine("cs", { sort(X, K, sub) {…}, … })  — горим → угсрагч бүртгэл; танигдахгүй горимд алдаа шиднэ
     K.*                                                — нэг туршилтын 3D туслах (геометр, материалын кэш, зангилаа/пакет, самбар, загварууд)
   Дүрэм: кадр бүрд геометр, материал, текстур үүсгэхгүй; өнгө зөвхөн X.col / X.mat-аар; загвар бүрийн суурь y=0, нүүр нь +z тийш.
   Самбар, tween, player, граф, долгион X.anim-аар өөрөө ажиллана — inst.tick дотор дуудах шаардлагагүй. */
(() => {
"use strict";
const L = window.SGLab, T = window.THREE; if (!L || !T || window.SGLabKit) return;

/* ======================= тоо, формат ======================= */
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
// сийдтэй санамсаргүй тоо (mulberry32): r() ∈ [0,1) · r.int(a,b) · r.g() Гаусс · r.pick(arr) · r.shuffle(arr) · r.seed(v)
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const r = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  r.int = (a, b) => a + Math.floor(r() * (b - a + 1));
  r.g = () => { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * r()); };
  r.pick = (a) => a[Math.floor(r() * a.length)];
  r.shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  r.seed = (v) => { s = (v >>> 0) || 1; };
  return r;
}
const seed0 = () => 1 + Math.floor(Math.random() * 2147483000);
// nf — NaN/∞-г «—» болгодог формат; nfi — мянгатын зайтай бүхэл; si — к/М/Г; bytes, bps, dur — нэгжтэй
const nf = (v, d) => {
  if (v == null || !Number.isFinite(+v)) return "—";
  v = +v; const a = Math.abs(v);
  if (a !== 0 && (a >= 1e7 || a < 1e-3)) return v.toExponential(d ?? 1).replace("e+", "e");
  const s = v.toFixed(d ?? (a >= 100 || a === 0 ? 0 : a >= 10 ? 1 : 2)); return +s === 0 ? s.replace("-", "") : s;
};
const nfi = (v) => Number.isFinite(+v) ? String(Math.round(+v)).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0") : "—";
const SIU = [[1e12, "Т"], [1e9, "Г"], [1e6, "М"], [1e3, "к"], [1, ""], [1e-3, "м"], [1e-6, "мк"], [1e-9, "н"], [1e-12, "п"]];
const si = (v, u = "", d) => { if (!Number.isFinite(+v)) return "—"; const a = Math.abs(v), [k, p] = a === 0 ? [1, ""] : SIU.find((q) => a >= q[0]) || SIU[8]; return (nf(v / k, d) + " " + p + u).trim(); };
const bytes = (n) => { if (!Number.isFinite(+n)) return "—"; const U = ["Б", "КБ", "МБ", "ГБ", "ТБ", "ПБ"]; let i = 0; n = +n; while (Math.abs(n) >= 1024 && i < 5) { n /= 1024; i++; } return nf(n, i && Math.abs(n) < 100 ? 1 : 0) + " " + U[i]; };
const bps = (v) => si(v, "бит/с");
const dur = (s) => {
  if (!Number.isFinite(+s)) return "—";
  const a = Math.abs(s); if (a === 0) return "0 с";
  if (a < 1e-6) return nf(s * 1e9) + " нс"; if (a < 1e-3) return nf(s * 1e6) + " мкс"; if (a < 1) return nf(s * 1e3) + " мс";
  if (a < 120) return nf(s, 1) + " с"; if (a < 7200) return nf(s / 60, 1) + " мин"; if (a < 172800) return nf(s / 3600, 1) + " цаг"; return nf(s / 86400, 1) + " хоног";
};
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
// pack — синкээр дамжих цэвэр JSON (бутархай 6 орон, бүхэл тоо яг хэвээр — сийд, NaN → 0); keep(st, s) — зөвхөн танигдах түлхүүр, ижил төрлийн утгыг авна
const pack = (o) => JSON.parse(JSON.stringify(o, (k, v) => typeof v === "number" ? (!Number.isFinite(v) ? 0 : Number.isSafeInteger(v) ? v : +v.toPrecision(6)) : v));
const kind = (v) => v === null ? "null" : Array.isArray(v) ? "array" : typeof v;
function keep(st, s) {
  if (!s || typeof s !== "object") return st;
  for (const k of Object.keys(st)) {
    if (!(k in s) || (st[k] !== null && s[k] !== null && kind(st[k]) !== kind(s[k])) || (typeof s[k] === "number" && !Number.isFinite(s[k]))) continue;
    st[k] = s[k] !== null && typeof s[k] === "object" ? pack(s[k]) : s[k];
  }
  return st;
}

/* ======================= өнгө ======================= */
const PAL = ["#2563eb", "#f97316", "#16a34a", "#e11d48", "#7c3aed", "#0891b2", "#ca8a04", "#db2777"];
// C — төлөв (ok, warn, err, info, off) ба канвасын тогтмол өнгө
const C = { ok: "#22c55e", warn: "#f59e0b", err: "#ef4444", info: "#38bdf8", off: "#475569", ink: "#0f172a", mut: "#64748b", line: "#e2e8f0", blue: "#2563eb", dark: "#0b1220" };
const stateHex = (s) => C[s] || (typeof s === "string" && s[0] === "#" ? s : s ? C.ok : C.off);
const rgbOf = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const mixc = (a, b, t) => { const A = rgbOf(a), B = rgbOf(b); t = clamp(fin(t), 0, 1); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
const RAMP = { heat: ["#1e3a8a", "#0891b2", "#22c55e", "#facc15", "#f97316", "#dc2626"], cool: ["#eff6ff", "#93c5fd", "#3b82f6", "#1d4ed8", "#1e1b4b"], sig: ["#dc2626", "#f97316", "#facc15", "#84cc16", "#16a34a"] };
const LUT = {};
// ramp(t, "heat" | "cool" | "sig") — t∈[0,1] → "#hex" (64 шат тул X.mat / өнгөний кэш хязгаартай)
function ramp(t, name = "heat") {
  const R = RAMP[name] || RAMP.heat;
  const A = LUT[name] ||= Array.from({ length: 64 }, (_, i) => { const u = i / 63 * (R.length - 1), k = Math.min(R.length - 2, Math.floor(u)); return mixc(R[k], R[k + 1], u - k); });
  return A[Math.round(clamp(fin(t), 0, 1) * 63)];
}

/* ======================= 2D канвас (самбар, дэлгэц) ======================= */
const FN = "Manrope, system-ui, sans-serif", MONO = "ui-monospace, Menlo, Consolas, monospace";
const font = (px, w = 700, m) => `${w} ${px}px ${m ? MONO : FN}`;
// tx(c, текст, x, y, {s: px, w: зузаан, c, a: align, b: baseline, m: mono, max: өргөн, halo}) — max-аас урт бол жижигрүүлж (60 % хүртэл), дараа нь «…»
function tx(c, s, x, y, o = {}) {
  s = String(s ?? ""); let px = o.s || 24; const w = o.w || 700;
  c.font = font(px, w, o.m); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle";
  if (o.max) {
    const m = c.measureText(s).width;
    if (m > o.max) { px = Math.max(px * 0.6, px * o.max / m); c.font = font(px, w, o.m); while (s.length > 2 && c.measureText(s).width > o.max + 0.5) s = s.slice(0, s[s.length - 1] === "…" ? -2 : -1) + "…"; }
  }
  if (o.halo) { c.strokeStyle = o.halo; c.lineWidth = o.hw || px * 0.25; c.lineJoin = "round"; c.strokeText(s, x, y); }
  c.fillStyle = o.c || C.ink; c.fillText(s, x, y); return px;
}
function rr(c, x, y, w, h, r = 8) { r = Math.max(0, Math.min(r, w / 2, h / 2)); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
// wrap — үгээр мөр таслан бичнэ; дараагийн мөрийн y-г буцаана
function wrap(c, s, x, y, mw, lh, o = {}, max = 8) {
  const f = font(o.s || 24, o.w || 700, o.m); let line = "", n = 0; c.font = f;
  for (const w of String(s).split(" ")) { const t = line ? line + " " + w : w; if (line && c.measureText(t).width > mw) { tx(c, line, x, y, o); y += lh; line = w; if (++n >= max) return y; c.font = f; } else line = t; }
  if (line) { tx(c, line, x, y, o); y += lh; } return y;
}
// panel(c, x, y, w, h, {t: гарчиг, sub, dark, bg, c, s}) — булан мултай хайрцаг; доторх агуулгын эхний y-г буцаана
function panel(c, x, y, w, h, o = {}) {
  const s = o.s || 24; let sw = 0; rr(c, x, y, w, h, o.r ?? 12); c.fillStyle = o.bg || (o.dark ? "#0f172a" : "#f8fafc"); c.fill(); c.lineWidth = 2; c.strokeStyle = o.line || (o.dark ? "#24324f" : "#cbd5e1"); c.stroke();
  if (o.sub) { tx(c, o.sub, x + w - 14, y + s * 0.95, { s: s * 0.8, c: o.dark ? "#94a3b8" : C.mut, a: "right", max: w * 0.45 }); sw = c.measureText(o.sub).width + 20; }
  if (o.t) tx(c, o.t, x + 14, y + s * 0.95, { s, w: 800, c: o.c || (o.dark ? "#93c5fd" : "#1e3a8a"), max: w - 28 - sw });
  return y + (o.t ? s * 1.9 : 12);
}
function pill(c, s, x, y, bg = C.blue, fg = "#ffffff", px = 22) { c.font = font(px, 800); const w = c.measureText(s).width + px; rr(c, x, y - px * 0.75, w, px * 1.5, px * 0.45); c.fillStyle = bg; c.fill(); tx(c, s, x + px / 2, y, { s: px, w: 800, c: fg }); return w; }
// meter — хэвтээ явцын зурвас (f ∈ [0,1])
function meter(c, x, y, w, h, f, hex = C.blue, bg = "#e2e8f0") { rr(c, x, y, w, h, h / 2); c.fillStyle = bg; c.fill(); f = clamp(fin(f), 0, 1); if (f > 0.001) { rr(c, x, y, Math.max(h, w * f), h, h / 2); c.fillStyle = hex; c.fill(); } }
function arrow(c, x1, y1, x2, y2, o = {}) {
  const w = o.w || 4, hd = o.head ?? w * 3.2, a = Math.atan2(y2 - y1, x2 - x1);
  c.strokeStyle = c.fillStyle = o.c || C.mut; c.lineWidth = w; c.setLineDash(o.dash || []); c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2 - Math.cos(a) * hd * 0.8, y2 - Math.sin(a) * hd * 0.8); c.stroke(); c.setLineDash([]);
  if (hd) { c.beginPath(); c.moveTo(x2, y2); c.lineTo(x2 - Math.cos(a - 0.45) * hd, y2 - Math.sin(a - 0.45) * hd); c.lineTo(x2 - Math.cos(a + 0.45) * hd, y2 - Math.sin(a + 0.45) * hd); c.closePath(); c.fill(); }
}
function ticks(a, b, n = 5) { if (!(b > a)) return [a]; const st0 = (b - a) / n, mag = 10 ** Math.floor(Math.log10(st0)), r = st0 / mag, st = (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag, out = []; for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + st * 1e-6 && out.length < 40; v += st) out.push(+v.toPrecision(10)); return out; }
const axf = (v) => { const a = Math.abs(v); return a >= 1e6 ? +(v / 1e6).toPrecision(3) + "М" : a >= 1e4 ? +(v / 1e3).toPrecision(3) + "к" : String(+(+v).toPrecision(4)); };
/* plot(c, x, y, w, h, [{pts:[[x,y]…], c, w, dash, dots, line:false, fill, n: нэр}], {xr, yr, xl, yl, s: фонт px, logx, logy, lines:[{x|y, c, n}], xf, yf, dark, legend, over(sx, sy)})
   — тэнхлэгтэй график; NaN цэгт тасарна; {sx, sy, X0, Y0, pw, ph} буцаана */
function plot(c, x, y, w, h, S, o = {}) {
  const fs = o.s || 20, dk = !!o.dark, lg = (v) => Math.log10(Math.max(v, 1e-12)), fx = o.logx ? lg : (v) => v, fy = o.logy ? lg : (v) => v;
  const l = o.l ?? fs * 3 + (o.yl ? fs * 1.3 : 0), b = fs * (o.xl ? 2.8 : 1.6), t = o.t ?? 10, pw = w - l - 14, ph = h - t - b;
  let xa = Infinity, xb = -Infinity, ya = Infinity, yb = -Infinity;
  for (const s of S) for (const p of s.pts) { if (!Number.isFinite(p[0]) || !Number.isFinite(p[1])) continue; xa = Math.min(xa, p[0]); xb = Math.max(xb, p[0]); ya = Math.min(ya, p[1]); yb = Math.max(yb, p[1]); }
  if (o.xr) [xa, xb] = o.xr;
  if (o.yr) [ya, yb] = o.yr; else if (Number.isFinite(ya) && !o.logy) { const pd = (yb - ya) * 0.08 || Math.abs(ya) * 0.1 || 1; ya = ya < 0 || ya - pd > 0 ? ya - pd : 0; yb += pd; }
  if (!Number.isFinite(xa) || !(xb > xa)) { xa = fin(xa); xb = xa + 1; }
  if (!Number.isFinite(ya) || !(yb > ya)) { ya = fin(ya); yb = ya + 1; }
  const X0 = x + l, Y0 = y + t, A = fx(xa), B = fx(xb), E = fy(ya), D = fy(yb), sx = (v) => X0 + (fx(v) - A) / ((B - A) || 1) * pw, sy = (v) => Y0 + ph - (fy(v) - E) / ((D - E) || 1) * ph;
  const dec = (a, z) => { const q = []; for (let k = Math.ceil(lg(a) - 1e-9); k <= lg(z) + 1e-9 && q.length < 14; k++) q.push(10 ** k); return q; };
  const ink = dk ? "#94a3b8" : "#475569", halo = dk ? "#0b1220" : "#ffffff";
  c.save(); c.fillStyle = o.bg || halo; c.fillRect(X0, Y0, pw, ph); c.lineWidth = 1; c.strokeStyle = dk ? "#1e293b" : "#e2e8f0"; c.font = font(fs, 600); c.fillStyle = ink;
  c.textAlign = "right"; c.textBaseline = "middle";
  for (const v of o.logy ? dec(ya, yb) : ticks(ya, yb, o.ny || Math.max(2, Math.round(ph / (fs * 3))))) { const p = sy(v); c.beginPath(); c.moveTo(X0, p); c.lineTo(X0 + pw, p); c.stroke(); c.fillText((o.yf || axf)(v), X0 - 7, p); }
  c.textAlign = "center"; c.textBaseline = "top";
  for (const v of o.logx ? dec(xa, xb) : ticks(xa, xb, o.nx || Math.max(2, Math.round(pw / (fs * 5))))) { const p = sx(v); c.beginPath(); c.moveTo(p, Y0); c.lineTo(p, Y0 + ph); c.stroke(); c.fillText((o.xf || axf)(v), p, Y0 + ph + 5); }
  c.strokeStyle = dk ? "#475569" : "#94a3b8"; c.strokeRect(X0, Y0, pw, ph); c.save(); c.beginPath(); c.rect(X0, Y0, pw, ph); c.clip();
  S.forEach((s, k) => {
    c.strokeStyle = c.fillStyle = s.c || PAL[k % PAL.length]; c.lineWidth = s.w || 4; c.lineJoin = "round"; c.setLineDash(s.dash || []);
    if (s.line !== false && s.pts.length > 1) {
      let pen = false, x0 = 0, xe = 0; c.beginPath();
      for (const p of s.pts) { if (!Number.isFinite(p[0]) || !Number.isFinite(p[1])) { pen = false; continue; } xe = sx(p[0]); if (pen) c.lineTo(xe, sy(p[1])); else { c.moveTo(xe, sy(p[1])); x0 = xe; pen = true; } }
      c.stroke(); if (s.fill) { c.lineTo(xe, Y0 + ph); c.lineTo(x0, Y0 + ph); c.globalAlpha = 0.18; c.fill(); c.globalAlpha = 1; }
    }
    c.setLineDash([]); if (s.dots) for (const p of s.pts) if (Number.isFinite(p[0]) && Number.isFinite(p[1])) { c.beginPath(); c.arc(sx(p[0]), sy(p[1]), s.dots, 0, TAU); c.fill(); }
  });
  for (const q of o.lines || []) {
    const v = q.y != null; c.strokeStyle = q.c || C.err; c.lineWidth = 2.5; c.setLineDash([9, 7]); c.beginPath();
    if (v) { c.moveTo(X0, sy(q.y)); c.lineTo(X0 + pw, sy(q.y)); } else { c.moveTo(sx(q.x), Y0); c.lineTo(sx(q.x), Y0 + ph); } c.stroke(); c.setLineDash([]);
    if (q.n) tx(c, q.n, v ? X0 + pw - 6 : sx(q.x) + 6, v ? sy(q.y) - fs * 0.7 : Y0 + fs * 0.8, { s: fs * 0.9, c: q.c || C.err, a: v ? "right" : "left", halo });
  }
  o.over?.(sx, sy); c.restore();
  if (o.legend !== false) { let yy = Y0 + fs * 0.9; S.forEach((s, k) => { if (!s.n) return; c.fillStyle = s.c || PAL[k % PAL.length]; c.fillRect(X0 + 10, yy - 4, 20, 8); tx(c, s.n, X0 + 36, yy, { s: fs * 0.95, c: dk ? "#e2e8f0" : C.ink, halo }); yy += fs * 1.25; }); }
  if (o.yl) { c.save(); c.translate(x + fs * 0.7, Y0 + ph / 2); c.rotate(-Math.PI / 2); tx(c, o.yl, 0, 0, { s: fs, c: ink, a: "center", max: ph }); c.restore(); }
  if (o.xl) tx(c, o.xl, X0 + pw / 2, y + h - fs * 0.65, { s: fs, c: ink, a: "center", max: pw });
  c.restore(); return { sx, sy, X0, Y0, pw, ph };
}
// bars(c, x, y, w, h, [[нэр, утга, өнгө?, бичвэр?]…], {max, s, dark, fmt, lw: нэрийн өргөний хувь}) — хэвтээ баганууд: жижиг дэлгэцэд ч уншигдана
function bars(c, x, y, w, h, list, o = {}) {
  const rh = h / (list.length || 1), fs = o.s || Math.min(26, rh * 0.5), mx = o.max || Math.max(1e-9, ...list.map((b) => fin(+b[1]))), lw = w * (o.lw || 0.34), vw = w * 0.18;
  list.forEach(([nm, v, hex, s], i) => { const yy = y + rh * (i + 0.5); tx(c, nm, x, yy, { s: fs, c: o.dark ? "#cbd5e1" : "#334155", max: lw - 12 }); meter(c, x + lw, yy - rh * 0.25, w - lw - vw, rh * 0.5, fin(+v) / mx, hex || PAL[i % PAL.length], o.dark ? "#1e293b" : "#e2e8f0"); tx(c, s ?? (o.fmt || nf)(v), x + w, yy, { s: fs, w: 800, a: "right", c: o.dark ? "#f8fafc" : C.ink, max: vw - 8 }); });
}
// table(c, x, y, w, rowH, ["багана"…], [[…]…], {s, hl: мөр | (r, col) => өнгө, cw:[харьцаа…], m: mono, dark}) → доод ирмэгийн y
function table(c, x, y, w, rh, cols, rows, o = {}) {
  const fs = o.s || rh * 0.5, sum = o.cw ? o.cw.reduce((a, b) => a + b, 0) : cols.length, cw = cols.map((_, i) => w * (o.cw ? o.cw[i] : 1) / sum), dk = o.dark; let xx = x;
  c.fillStyle = dk ? "#1e293b" : "#e2e8f0"; c.fillRect(x, y, w, rh);
  cols.forEach((s, i) => { tx(c, s, xx + 8, y + rh / 2, { s: fs, w: 800, c: dk ? "#93c5fd" : "#1e3a8a", max: cw[i] - 14 }); xx += cw[i]; });
  rows.forEach((r, k) => {
    const yy = y + rh * (k + 1); xx = x;
    cols.forEach((_, i) => { const h = typeof o.hl === "function" ? o.hl(k, i) : o.hl === k ? (dk ? "#1d4ed8" : "#fef08a") : null; c.fillStyle = h || (k % 2 ? (dk ? "#0f1a2e" : "#f8fafc") : (dk ? "#0b1220" : "#ffffff")); c.fillRect(xx, yy, cw[i], rh); tx(c, r[i] ?? "", xx + 8, yy + rh / 2, { s: fs, w: 600, m: o.m, c: dk ? "#e2e8f0" : C.ink, max: cw[i] - 14 }); xx += cw[i]; });
  });
  c.strokeStyle = dk ? "#24324f" : "#cbd5e1"; c.lineWidth = 1.5; c.strokeRect(x, y, w, rh * (rows.length + 1)); return y + rh * (rows.length + 1);
}
// heat(c, x, y, w, h, [[v…]…], {min, max, ramp, txt: true | (v, i, j) => бичвэр}) — дулааны зураг (матриц)
function heat(c, x, y, w, h, M, o = {}) {
  const R = M.length, N = M[0]?.length || 1, ch = h / (R || 1), cw = w / N; let a = Infinity, b = -Infinity;
  for (const r of M) for (const v of r) { a = Math.min(a, fin(v)); b = Math.max(b, fin(v)); } a = o.min ?? a; b = o.max ?? b;
  M.forEach((r, i) => r.forEach((v, j) => { c.fillStyle = ramp(b > a ? (fin(v) - a) / (b - a) : 0, o.ramp); c.fillRect(x + j * cw, y + i * ch, cw + 0.6, ch + 0.6);
    if (o.txt) tx(c, typeof o.txt === "function" ? o.txt(v, i, j) : nf(v, 2), x + (j + 0.5) * cw, y + (i + 0.5) * ch, { s: Math.min(ch * 0.42, cw * 0.3), a: "center", c: "#ffffff", halo: "rgba(15,23,42,.55)", hw: 4 }); }));
}
// code(c, x, y, w, h, ["мөр"…], {hl: мөр | [мөр…], s}) — хар дэвсгэртэй код; тодруулсан мөр үргэлж харагдана
const KW = /(\/\/.*$|#.*$|--.*$)|("[^"]*"|'[^']*'|`[^`]*`)|\b(if|else|elif|for|while|return|function|def|class|const|let|var|import|from|in|of|not|and|or|new|do|end|then|SELECT|FROM|WHERE|JOIN|ON|GROUP|BY|ORDER|INSERT|INTO|VALUES|UPDATE|SET|DELETE|CREATE|TABLE|BEGIN|COMMIT|ROLLBACK|GET|POST|PUT|PATCH|int|float|void|bool|true|false|null|None|True|False)\b|\b(\d+(?:\.\d+)?)\b/g;
function code(c, x, y, w, h, lines, o = {}) {
  const fs = o.s || 24, lh = fs * 1.42, vis = Math.max(1, Math.floor((h - fs * 0.6) / lh)), H = o.hl == null ? [] : [].concat(o.hl), st = H.length ? clamp(H[0] - Math.floor(vis / 2), 0, Math.max(0, lines.length - vis)) : 0;
  c.save(); rr(c, x, y, w, h, 10); c.fillStyle = "#0f172a"; c.fill(); c.clip(); c.textBaseline = "middle"; c.textAlign = "left";
  for (let i = 0; i < vis && st + i < lines.length; i++) {
    const k = st + i, s = String(lines[k]), yy = y + fs * 0.3 + lh * (i + 0.5); if (H.includes(k)) { c.fillStyle = "#1d4ed8"; c.fillRect(x, yy - lh / 2, w, lh); }
    c.font = font(fs, 600, true); let xx = x + fs * 0.6, p = 0; const put = (q, hex) => { if (!q) return; c.fillStyle = hex; c.fillText(q, xx, yy); xx += c.measureText(q).width; };
    for (const m of s.matchAll(KW)) { put(s.slice(p, m.index), "#e2e8f0"); put(m[0], m[1] ? "#94a3b8" : m[2] ? "#86efac" : m[3] ? "#c4b5fd" : "#fdba74"); p = m.index + m[0].length; } put(s.slice(p), "#e2e8f0");
  }
  c.restore();
}

/* ======================= байрлуулалт ([x,y,z] цэгийн жагсаалт) ======================= */
const place = {
  ring: (n, r, y = 0, o = {}) => Array.from({ length: n }, (_, i) => { const a = (o.a0 ?? -Math.PI / 2) + i / n * TAU; return [(o.x || 0) + Math.cos(a) * r, y, (o.z || 0) + Math.sin(a) * r * (o.sz ?? 1)]; }),
  line: (n, x0, x1, y = 0, z = 0) => Array.from({ length: n }, (_, i) => [n < 2 ? (x0 + x1) / 2 : lerp(x0, x1, i / (n - 1)), y, z]),
  grid: (nx, nz, gx, gz = gx, y = 0, o = {}) => Array.from({ length: nx * nz }, (_, i) => [(o.x || 0) + (i % nx - (nx - 1) / 2) * gx, y, (o.z || 0) + (Math.floor(i / nx) - (nz - 1) / 2) * gz]),
};

/* ======================= олон хэсэгтэй загварыг НЭГ геометр болгон нийлүүлэгч ======================= */
// s.box/rbox/cyl/cone — суурь y, төв x,z (X.box-той ижил); s.sph/tor/geo — төв; s.rod(a, b, r, hex).
// Сүүлийн параметр o: {rx, ry, rz, m: металл, e: гэрэлтдэг, seg, sx, sy, sz}. Бүгд s-ийг буцаана (гинжлэнэ).
const _p = new T.Vector3(), _q = new T.Quaternion(), _e = new T.Euler(), _s = new T.Vector3(), _m = new T.Matrix4(), _d = new T.Vector3(), UP = new T.Vector3(0, 1, 0);
function sculptor(X) {
  const bins = [0, 1, 2].map(() => ({ p: [], n: [], c: [], i: [] })), cc = new Map();
  const put = (geo, x, y, z, hex, o = {}) => {
    const B = bins[o.e ? 2 : o.m ? 1 : 0]; let k = cc.get(hex); if (!k) cc.set(hex, (k = X.col(hex)));
    _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(o.rx || 0, o.ry || 0, o.rz || 0)), _s.set(o.sx || 1, o.sy || 1, o.sz || 1)); geo.applyMatrix4(_m);
    const P = geo.attributes.position, N = geo.attributes.normal, b = B.p.length / 3;
    for (let i = 0; i < P.count; i++) { B.p.push(P.getX(i), P.getY(i), P.getZ(i)); B.n.push(N.getX(i), N.getY(i), N.getZ(i)); B.c.push(k.r, k.g, k.b); }
    if (geo.index) for (let i = 0; i < geo.index.count; i++) B.i.push(b + geo.index.getX(i)); else for (let i = 0; i < P.count; i++) B.i.push(b + i);
    return S;
  };
  const S = {
    geo: put,
    box: (w, h, d, x, y, z, hex, o) => put(new T.BoxGeometry(w, h, d).translate(0, h / 2, 0), x, y, z, hex, o),
    rbox: (w, h, d, r, x, y, z, hex, o) => put(X.rbox(w, h, d, r).geometry, x, y, z, hex, o),
    cyl: (rt, rb, h, x, y, z, hex, o = {}) => put(new T.CylinderGeometry(rt, rb, h, o.seg || 20, 1, !!o.open).translate(0, h / 2, 0), x, y, z, hex, o),
    cone: (r, h, x, y, z, hex, o = {}) => put(new T.ConeGeometry(r, h, o.seg || 16).translate(0, h / 2, 0), x, y, z, hex, o),
    sph: (r, x, y, z, hex, o = {}) => put(new T.SphereGeometry(r, o.seg || 18, Math.max(6, (o.seg || 18) * 0.66 | 0)), x, y, z, hex, o),
    tor: (R, r, x, y, z, hex, o = {}) => put(new T.TorusGeometry(R, r, 8, o.seg || 28, o.arc || TAU), x, y, z, hex, o),
    rod: (a, b, r, hex, o = {}) => { _d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const l = _d.length() || 1e-4, g = new T.CylinderGeometry(r, r, l, o.seg || 8).translate(0, l / 2, 0); g.applyMatrix4(_m.makeRotationFromQuaternion(_q.setFromUnitVectors(UP, _d.divideScalar(l)))); return put(g, a[0], a[1], a[2], hex, o); },
    build(mats) {
      const g = new T.BufferGeometry(), p = [], n = [], c = [], idx = [], use = [];
      bins.forEach((B, k) => { if (!B.i.length) return; const b = p.length / 3, st = idx.length; for (const v of B.p) p.push(v); for (const v of B.n) n.push(v); for (const v of B.c) c.push(v); for (const v of B.i) idx.push(b + v); g.addGroup(st, B.i.length, use.length); use.push(mats[k]); });
      g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(n, 3)); g.setAttribute("color", new T.Float32BufferAttribute(c, 3)); g.setIndex(idx); g.computeBoundingSphere();
      if (use.length < 2) g.clearGroups();
      return { geo: g, mat: use.length > 1 ? use : use[0] };
    },
  };
  return S;
}

/* ======================= K — нэг туршилтын туслах ======================= */
function make(X) {
  const root = X.g, GC = new Map(), SC = new Map(), TC = new Map(), OWN = [], CC = new Map();
  const tweens = [], boards = [], players = [], graphs = [], waves = [], rolls = [];
  const colOf = (hex) => { let c = CC.get(hex); if (!c) CC.set(hex, (c = X.col(hex))); return c; };
  const K = { X, T, root, small: X.size().w < 560, C, PAL };
  // Кэштэй геометр, материал, текстур тайзнаас салсан ч туршилт солигдоход чөлөөлөгдөнө: lab.js X.g-ийн биет бүрийн geometry.dispose()-ийг дууддаг
  const bin = new T.Object3D(); bin.visible = false;
  bin.geometry = { dispose() { GC.forEach((g) => g.dispose()); SC.forEach((s) => s.geo.dispose()); TC.forEach((t) => { t.geo.dispose(); t.mat.map.dispose(); t.mat.dispose(); }); OWN.forEach((m) => { m.map?.dispose(); m.dispose(); }); } };
  root.add(bin);

  /* ---------- геометр, материал ---------- */
  const geo = K.geo = (key, f) => { let g = GC.get(key); if (!g) GC.set(key, (g = f())); return g; };
  const track = (m) => { OWN.push(m); return m; };
  // own(hex, {r, m, e, ei, op, side, map}) — ӨӨРЧИЛЖ болох өөрийн материал (X.mat нь бүх туршилтын дундын тул түүнийг хэзээ ч бүү өөрчил)
  K.own = (hex, o = {}) => {
    const m = track(new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.55, metalness: o.m ?? 0 }));
    if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; } if (o.op != null && o.op < 1) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
    if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; return m;
  };
  const glowM = (hex, op) => track(new T.MeshBasicMaterial({ color: X.col(hex), transparent: op != null, opacity: op ?? 1, depthWrite: op == null, toneMapped: false }));
  // lit(hex, ei) — гэрэлтдэг дундын материал (LED, пакет)
  const lit = K.lit = (hex, ei = 1.1) => X.mat(hex, { e: hex, ei, r: 0.35 });
  const mesh = K.mesh = (g, m, o) => { const q = new T.Mesh(g, typeof m === "string" ? X.mat(m, o || {}) : m); if (!q.material.transparent) q.castShadow = q.receiveShadow = true; return q; };
  const VM = [track(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.58 })), track(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.72 })), track(new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }))];
  // sculpt(түлхүүр, (s) => { s.box(…).cyl(…) }) → Mesh: олон хэсэг = нэг геометр (1–3 draw call); ижил түлхүүртэй дуудлага геометрээ хуваалцана
  const sculpt = K.sculpt = (key, f) => { let s = SC.get(key); if (!s) { const S = sculptor(X); f(S); SC.set(key, (s = S.build(VM))); } const q = new T.Mesh(s.geo, s.mat); q.castShadow = q.receiveShadow = true; return q; };
  const group = K.group = (...c) => { const g = new T.Group(); c.forEach((q) => q && g.add(q)); return g; };
  // put(obj | загвар, x, y, z, ry, масштаб) — X.g-д байрлуулна; өгснийг нь буцаана
  K.put = (m, x = 0, y = 0, z = 0, ry = 0, s = 1) => { const g = m.g || m; g.position.set(x, y, z); g.rotation.y = ry; if (s !== 1) g.scale.setScalar(s); root.add(g); return m; };
  // rod(r, c) + seg(rod, a, b, r?) — хоёр цэгийн хооронд тааруулдаг саваа (a, b — [x,y,z] эсвэл Vector3)
  const V = (p, out) => p.isVector3 ? out.copy(p) : out.set(p[0], p[1], p[2]), _a = new T.Vector3(), _b = new T.Vector3(), _c = new T.Vector3();
  const seg = K.seg = (m, a, b, r) => { V(a, _a); V(b, _b); _c.subVectors(_b, _a); const l = _c.length() || 1e-5; m.position.copy(_a); m.quaternion.setFromUnitVectors(UP, _c.divideScalar(l)); m.scale.set(r ?? m.scale.x, l, r ?? m.scale.z); return m; };
  const rodGeo = K.rodGeo = () => geo("rod", () => new T.CylinderGeometry(1, 1, 1, 10).translate(0, 0.5, 0));
  K.boxGeo = () => geo("ubox", () => new T.BoxGeometry(1, 1, 1).translate(0, 0.5, 0)); // суурь y=0
  K.ballGeo = () => geo("uball", () => new T.SphereGeometry(1, 14, 10));
  K.rod = (r, c, o) => { const m = mesh(rodGeo(), c, o); m.scale.set(r, 1, r); return m; };
  K.cable = (a, b, o = {}) => X.wire(a, b, o.c || "#1f2937", { sag: o.sag ?? 0.35, r: o.r || 0.035, dz: o.dz });
  // plate(w, d, hex, {h, grid: нүдний тоо, line}) — тайзны суурь хавтан (харанхуй өрөөнд загварыг тодруулна)
  K.plate = (w, d, hex = "#e2e8f0", o = {}) => sculpt(`plate|${w}|${d}|${hex}|${o.h}|${o.grid}|${o.line}`, (s) => {
    const h = o.h || 0.12, n = o.grid || 0, lc = o.line || "#94a3b8"; s.rbox(w, h, d, 0.05, 0, 0, 0, hex); if (!n) return;
    const nz = Math.max(1, Math.round(n * d / w)); for (let i = 1; i < n; i++) s.box(0.02, 0.006, d * 0.97, -w / 2 + w * i / n, h, 0, lc); for (let i = 1; i < nz; i++) s.box(w * 0.97, 0.006, 0.02, 0, h, -d / 2 + d * i / nz, lc);
  });

  /* ---------- текст, шошго ---------- */
  // text(str, {w | h, size, color, bg, bold}) — X.text-ийн кэштэй хувилбар; setText(mesh, str) — солих (цөөн, давтагддаг утганд; тасралтгүй тоонд label эсвэл board)
  const tget = (s, o) => {
    const k = [s, o.w, o.h, o.size, o.color, o.bg, o.bold].join("|"); let t = TC.get(k); if (t) { TC.delete(k); TC.set(k, t); return t; }
    const m = X.text(s, Object.assign({}, o, { w: 1 })), r = m.geometry.parameters.height, w = o.h ? o.h / r : o.w || 1; m.geometry.dispose();
    t = { geo: new T.PlaneGeometry(w, w * r), mat: m.material }; TC.set(k, t);
    if (TC.size > 320) { const [k0, t0] = TC.entries().next().value; TC.delete(k0); t0.geo.dispose(); t0.mat.map.dispose(); t0.mat.dispose(); track(t0.mat); } return t;
  };
  K.text = (s, o = {}) => { const t = tget(String(s), o), m = new T.Mesh(t.geo, t.mat); m.renderOrder = 3; m.userData.txt = [String(s), o]; return m; };
  K.setText = (m, s, o) => { s = String(s); const u = m.userData.txt; if (u[0] === s && !o) return; const q = o ? Object.assign({}, u[1], o) : u[1], t = tget(s, q); m.geometry = t.geo; m.material = t.mat; m.userData.txt = [s, q]; };
  // label(текст, [x,y,z] | obj, {cls: "hot"|"big", wide, show}) — HTML шошго; wide — утасны нарийн талбайд нуугдана (нэг дэлгэцэд ≤ 6 шошго)
  K.label = (s, at, o = {}) => {
    let cur = String(s); const l = X.label(cur, at, o), hid = !!o.wide && K.small;
    const A = { el: l.el, set(t) { t = String(t); if (t !== cur) { cur = t; l.set(t); } return A; }, show(b) { l.show(!!b && !hid); return A; }, hot(b) { l.el.classList.toggle("hot", !!b); return A; }, at(p) { if (p.isObject3D) { l.obj = p; l.pos = null; } else { l.obj = null; l.pos = p; } return A; } };
    return A.show(o.show !== false);
  };

  /* ---------- олон ижил биет ---------- */
  // inst(geo, n, {glow, r, m, op, parent, shadow}) → {mesh, n, set(i, x,y,z, sx,sy,sz, ry), seg(i, a, b, r), color(i, hex), hide(i), clear()} — эхэндээ бүгд нуугдсан
  K.inst = (g, n, o = {}) => {
    const im = new T.InstancedMesh(g, o.glow ? glowM("#ffffff", o.op) : K.own("#ffffff", { r: o.r ?? 0.5, m: o.m, op: o.op }), n), hx = new Array(n).fill("#ffffff"), put = (i) => { im.setMatrixAt(i, _m); im.instanceMatrix.needsUpdate = true; };
    im.frustumCulled = false; im.instanceMatrix.setUsage(T.DynamicDrawUsage); im.castShadow = im.receiveShadow = !o.glow && o.op == null && o.shadow !== false;
    const I = { mesh: im, n,
      set(i, x, y, z, sx = 1, sy = sx, sz = sx, ry = 0) { _m.compose(_p.set(x, y, z), _q.setFromAxisAngle(UP, ry), _s.set(sx, sy, sz)); put(i); },
      seg(i, a, b, r) { V(a, _a); V(b, _b); _c.subVectors(_b, _a); const l = _c.length() || 1e-5; _m.compose(_a, _q.setFromUnitVectors(UP, _c.divideScalar(l)), _s.set(r, l, r)); put(i); }, // геометр нь K.rodGeo()
      color(i, hex) { if (hx[i] === hex) return; hx[i] = hex; im.setColorAt(i, colOf(hex)); im.instanceColor.needsUpdate = true; },
      hide(i) { _m.makeScale(0, 0, 0); put(i); }, clear() { for (let i = 0; i < n; i++) I.hide(i); } };
    I.clear(); for (let i = 0; i < n; i++) im.setColorAt(i, colOf("#ffffff")); (o.parent || root).add(im); return I;
  };
  // trace(nMax, hex, r, {parent, glow}) → {set(pts, (i) => hex?), color(hex)} — 3D муруй (дохио, траектор): геометр дахин үүсэхгүй
  K.trace = (nMax, hex = C.info, r = 0.035, o = {}) => {
    const I = K.inst(rodGeo(), nMax, { glow: o.glow !== false, parent: o.parent }); let used = 0; for (let i = 0; i < nMax; i++) I.color(i, hex);
    return { mesh: I.mesh, color(h) { for (let i = 0; i < nMax; i++) I.color(i, h); }, set(pts, c2) { const n = Math.min(nMax, Math.max(0, pts.length - 1)); for (let i = 0; i < n; i++) { I.seg(i, pts[i], pts[i + 1], r); if (c2) I.color(i, c2(i)); } for (let i = n; i < used; i++) I.hide(i); used = n; } };
  };
  // field(nx, nz, w, d, {ramp, op}) → {mesh, set((i, j) => [өндөр, t ∈ 0…1 | "#hex"])} — өнгөт гадаргуу (хамрах хүрээ, алдааны гадаргуу, спектрограмм)
  K.field = (nx, nz, w, d, o = {}) => {
    const g = new T.BufferGeometry(), P = new Float32Array(nx * nz * 3), Q = new Float32Array(nx * nz * 3), ix = [];
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * nx + i; P[a * 3] = -w / 2 + w * i / (nx - 1); P[a * 3 + 2] = -d / 2 + d * j / (nz - 1); if (i < nx - 1 && j < nz - 1) ix.push(a, a + nx, a + 1, a + 1, a + nx, a + nx + 1); }
    g.setAttribute("position", new T.BufferAttribute(P, 3)); g.setAttribute("color", new T.BufferAttribute(Q, 3)); g.setIndex(ix); g.computeVertexNormals(); GC.set("field" + GC.size, g);
    const q = new T.Mesh(g, track(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: T.DoubleSide, transparent: o.op != null, opacity: o.op ?? 1 }))); q.frustumCulled = false; q.receiveShadow = true;
    return { mesh: q, set(f) { for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = (j * nx + i) * 3, [h, t] = f(i, j), c = colOf(typeof t === "string" ? t : ramp(t, o.ramp)); P[k + 1] = fin(h); Q[k] = c.r; Q[k + 1] = c.g; Q[k + 2] = c.b; } g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true; g.computeVertexNormals(); } };
  };

  /* ---------- хөдөлгөөн ---------- */
  // tween(сек, (t 0…1, зөөлөн) => {}, done, key) — ижил key-тэй хуучныг орлоно · move(obj, [x,y,z], сек, {arc, done}) · settle() — бүгдийг шууд төгсгөнө (done дуудахгүй; load(s)-д)
  const tween = K.tween = (d, f, done, key) => { if (key) { const i = tweens.findIndex((w) => w.key === key); if (i >= 0) tweens.splice(i, 1); } const w = { d: Math.max(1e-3, d), t: 0, f, done, key }; tweens.push(w); return w; };
  K.stop = (w) => { const i = tweens.indexOf(w); if (i >= 0) tweens.splice(i, 1); };
  K.move = (o, to, d = 0.5, opt = {}) => { o = o.g || o; const a = o.position.clone(), [x, y, z] = to, arc = opt.arc || 0; return tween(d, (t) => o.position.set(lerp(a.x, x, t), lerp(a.y, y, t) + arc * 4 * t * (1 - t), lerp(a.z, z, t)), opt.done, o); };
  K.settle = () => { for (const w of tweens.splice(0)) w.f(1); graphs.forEach((G) => G.clear()); };
  Object.defineProperty(K, "moving", { get: () => tweens.length });
  K.each = (f) => { rolls.push(f); return f; }; // кадр бүр (dt) — inst.tick-ээс өмнө
  /* player({n: () => алхмын тоо, rate: () => алхам/сек, step(i), seek(i), end(), state(P)}) — алхамтай үйл явц:
     step(i) — i-р (0-оос) алхмыг гүйцэтгэнэ; seek(i) — эхний i алхам гүйцэтгэсэн төлөвийг ШУУД байгуулна; state(P) — товчны нэр шинэчлэх */
  K.player = (o) => {
    const P = { i: 0, on: false, a: 0,
      get n() { return Math.max(0, Math.floor(typeof o.n === "function" ? o.n() : o.n)); }, get done() { return P.i >= P.n; },
      play() { if (P.done) P.seek(0); P.on = P.n > 0; P.a = 1; o.state?.(P); }, pause() { P.on = false; o.state?.(P); }, toggle() { P.on ? P.pause() : P.play(); },
      next() { if (P.done) return false; const i = P.i++; o.step?.(i); if (P.done) { P.on = false; o.state?.(P); o.end?.(); } return true; }, prev() { P.pause(); P.seek(P.i - 1); },
      seek(i) { P.i = clamp(Math.floor(fin(+i)), 0, P.n); if (P.done) P.on = false; o.seek?.(P.i); o.state?.(P); },
      tick(dt) { if (!P.on) return; P.a += dt * Math.max(0, fin(typeof o.rate === "function" ? o.rate() : o.rate ?? 1, 1)); for (let k = 0; P.a >= 1 && P.on && k < 300; k++) { P.a -= 1; P.next(); } if (P.a > 1) P.a = 1; },
      snap: () => ({ i: P.i, on: P.on ? 1 : 0 }), load(s) { P.on = false; P.seek(s?.i || 0); P.on = !!s?.on && !P.done; P.a = 0; o.state?.(P); } };
    players.push(P); return P;
  };

  /* ---------- самбар ---------- */
  // board({w, h, at:[x,y,z], ry, px, hz, bg, frame, y: доод ирмэг, legs, title, zoom, draw(c, W, H)}) → {g, scr, W, H, dirty(), draw(fn), show(b), zoom(b)}
  //   канвас px (900) өргөн; фонт ≥ 24; dirty()-гээр л (секундэд hz = 6-аас олонгүй) дахин зурагдана; дарахад томоор харах цонх нээгдэнэ
  K.board = (o = {}) => {
    const w = o.w || 4.6, h = o.h || 2.7, y0 = o.y ?? 1, bg = o.bg || "#ffffff", scr = X.screen(w, h, { px: o.px || 900, bg }), fr = o.frame || "#334155", legs = o.legs !== false && y0 > 0.1, ttl = o.title || "Самбар";
    const g = group(sculpt(`board|${w}|${h}|${y0}|${fr}|${legs}`, (s) => { s.rbox(w + 0.22, h + 0.22, 0.1, 0.04, 0, y0 - 0.11, -0.065, fr); if (legs) [-1, 1].forEach((k) => s.cyl(0.05, 0.05, y0 + h * 0.5, k * (w / 2 - 0.35), 0, -0.17, "#94a3b8", { m: 1, seg: 10 }).box(0.16, 0.05, 0.8, k * (w / 2 - 0.35), 0, -0.17, "#64748b")); }), scr.mesh);
    scr.mesh.position.set(0, y0 + h / 2, 0); g.position.set(...(o.at || [0, 0, 0])); g.rotation.y = o.ry || 0; (o.parent || root).add(g);
    let ov = null, fn = o.draw || null, d = true, t = 9; const run = (c) => { c.save(); try { fn(c, scr.W, scr.H); } catch (e) { console.error(e); } c.restore(); };
    const B = { g, scr, W: scr.W, H: scr.H, dirty() { d = true; }, draw(f) { fn = f; d = true; }, show(b) { g.visible = !!b; },
      zoom(b) { if (ov) ov.show(b ?? ov.el.hidden); else if (b !== false) { const ow = Math.round(Math.min(560, X.size().w - 24)); ov = X.overlay({ title: ttl, w: ow, h: Math.round(ow * scr.H / scr.W) }); ov.el.style.maxWidth = ow + "px"; } d = true; },
      _upd(dt) {
        t += dt; if (!d || !fn || t < 1 / (o.hz || 6)) return; t = 0; d = false; if (g.visible) scr.set(run);
        if (ov && !ov.el.hidden) { const c = ov.ctx; c.save(); c.scale(ov.W / scr.W, ov.H / scr.H); c.fillStyle = bg; c.fillRect(0, 0, scr.W, scr.H); run(c); c.restore(); }
      } };
    X.tag(g, o.zoom === false ? ttl : ttl + " — дарж томоор харах", o.zoom === false ? undefined : () => B.zoom()); boards.push(B); return B;
  };

  /* ---------- зангилаа, холбоос, пакет ---------- */
  /* const G = K.graph({v: пакетын хурд нэгж/с, r: холбоосын радиус, c})
     G.node(id, {at, model: K.router() | Object3D | null, c, r, s: масштаб, ry, label, wide, tag, pick(N), ay: холбоос залгагдах өндөр, ly: шошгоны өндөр, data})
       → N {id, g, p, h, model, on, label, data, set({c, on, halo, label}), move(at, сек)}
     G.link(a, b, {c, r, w: зардал, bend: нумын өндөр, via:[[x,y,z]…], on}) → l {a, b, w, on, len, set({c, r, on, w}), at(t, Vector3)}
     G.send([id, id, …], {c, v | dur, size, shape: "box"|"ball"|"mail", label, lost: 0…1, hop(id, i), done(), fail()}) · G.flow(зам | () => зам, тоо/сек, {…}) → {rate, stop()}
     G.route(a, b, cost?(l, from, to)) → {path, cost} | null (Дейкстра: зөвхөн on холбоос, зангилаа) · G.hl(зам | null, hex) · G.l(a, b) · G.cut(l) · G.drop(id) · G.clear() · G.n — нисэж буй пакет
     id нь үргэлж мөр (String) болж хадгалагдана. */
  K.graph = (go = {}) => {
    const N = {}, LK = [], PK = [], FL = [], LB = [], pool = { box: [], ball: [], mail: [] }, S = String;
    const shape = { box: () => geo("pkbox", () => new T.BoxGeometry(1, 0.7, 0.7)), ball: () => K.ballGeo(), mail: () => geo("pkmail", () => new T.BoxGeometry(1.15, 0.75, 0.18)) };
    const pos = (p) => { const q = p.hops[p.h]; if (q.l) q.l.at(q.rev ? 1 - p.t : p.t, p.m.position); else p.m.position.lerpVectors(q.a.p, q.b.p, p.t); p.m.position.y += 0.06; };
    const kill = (p) => { const i = PK.indexOf(p); if (i < 0) return; PK.splice(i, 1); root.remove(p.m); pool[p.sp].push(p.m); if (p.lb) { p.lb.hot(false).show(false); LB.push(p.lb); } };
    const G = { nodes: N, links: LK, v: go.v || 4, get n() { return PK.length; },
      node(id, o = {}) {
        id = S(id); if (N[id]) G.drop(id);
        const g = new T.Group(), s = o.s || 1, r = o.r || 0.3, plain = o.model === undefined, md = plain ? mesh(geo("ndball", () => new T.SphereGeometry(1, 24, 16)), o.c || C.blue) : o.model, mg = md ? md.g || md : null;
        if (mg) { g.add(mg); if (plain) { mg.scale.setScalar(r); mg.position.y = r; } else mg.scale.setScalar(s); if (o.ry) mg.rotation.y = o.ry; }
        const h = md?.h ? md.h * s : plain ? r * 2 : 0.8, n = { id, g, model: md, h, ay: o.ay ?? h * 0.5, p: new T.Vector3(), on: true, ls: [], data: o.data, label: null };
        const ring = new T.Mesh(geo("halo", () => new T.TorusGeometry(1, 0.07, 8, 40).rotateX(Math.PI / 2)), lit(C.info)); ring.scale.setScalar(o.hr || (md?.w ? md.w * s * 0.62 : r * 1.5)); ring.position.y = 0.05; ring.visible = false; g.add(ring);
        const sync = () => { n.p.copy(g.position); n.p.y += n.ay; for (const l of n.ls) l._d = true; };
        if (o.label != null) { const ap = new T.Object3D(); ap.position.y = o.ly ?? h + 0.15; g.add(ap); n.label = K.label(o.label, ap, { wide: o.wide, cls: o.cls }); }
        n.set = (q) => { if (q.c && plain) mg.material = X.mat(q.c); if (q.on != null) { n.on = !!q.on; md?.led?.(n.on ? "ok" : "err"); } if ("halo" in q) { ring.visible = !!q.halo; if (q.halo) ring.material = lit(stateHex(q.halo)); } if (q.label != null) n.label?.set(q.label); return n; };
        n.move = (at, d) => { const a = g.position.clone(), f = (t) => { g.position.set(lerp(a.x, at[0], t), lerp(a.y, at[1], t), lerp(a.z, at[2], t)); sync(); }; if (d) tween(d, f, null, g); else f(1); return n; };
        g.position.set(...(o.at || [0, 0, 0])); root.add(g); sync(); if (o.tag || o.pick) X.tag(g, o.tag || o.label || id, o.pick && (() => o.pick(n))); N[id] = n; return n;
      },
      link(a, b, o = {}) {
        a = S(a); b = S(b); const A = N[a], B = N[b]; if (!A || !B) throw new Error(`K.graph.link: «${A ? b : a}» зангилаа алга`);
        const k = o.via ? o.via.length + 1 : o.bend ? 10 : 1, g = new T.Group(), l = { a, b, w: o.w ?? 1, on: o.on !== false, c: o.c || go.c || "#94a3b8", r: o.r || go.r || 0.04, g, pts: Array.from({ length: k + 1 }, () => new T.Vector3()), cum: [0], len: 1, _d: true, hl: null };
        for (let i = 0; i < k; i++) { const m = mesh(rodGeo(), l.c); m.receiveShadow = false; g.add(m); } root.add(g);
        l.look = () => { const hex = l.hl || (l.on ? l.c : C.err), r = l.r * (l.hl ? 1.7 : l.on ? 1 : 0.5), m = l.hl ? lit(hex, 0.7) : X.mat(hex); g.children.forEach((q) => { q.material = m; q.scale.x = q.scale.z = r; }); };
        l.set = (q) => { if (q.c) l.c = q.c; if (q.r) l.r = q.r; if (q.w != null) l.w = q.w; if (q.on != null) l.on = !!q.on; l.look(); return l; };
        l.fix = () => {
          l._d = false; l.pts[0].copy(A.p); l.pts[k].copy(B.p); if (o.via) o.via.forEach((v, i) => l.pts[i + 1].set(...v)); else if (o.bend) for (let i = 1; i < k; i++) { const t = i / k; l.pts[i].lerpVectors(A.p, B.p, t); l.pts[i].y += o.bend * 4 * t * (1 - t); }
          l.len = 0; for (let i = 0; i < k; i++) { seg(g.children[i], l.pts[i], l.pts[i + 1]); l.len += l.pts[i].distanceTo(l.pts[i + 1]); l.cum[i + 1] = l.len; } l.len ||= 1e-4;
        };
        l.at = (t, out) => { const s = clamp(t, 0, 1) * l.len; let i = 0; while (i < k - 1 && l.cum[i + 1] < s) i++; return out.lerpVectors(l.pts[i], l.pts[i + 1], clamp((s - l.cum[i]) / ((l.cum[i + 1] - l.cum[i]) || 1), 0, 1)); };
        A.ls.push(l); B.ls.push(l); LK.push(l); l.fix(); l.look(); return l;
      },
      l(a, b) { a = S(a); b = S(b); return LK.find((l) => l.a === a && l.b === b || l.a === b && l.b === a); },
      cut(l) { if (!l) return; root.remove(l.g); for (const A of [LK, N[l.a]?.ls, N[l.b]?.ls]) { const i = A ? A.indexOf(l) : -1; if (i >= 0) A.splice(i, 1); } },
      drop(id) { const n = N[id]; if (!n) return; n.ls.slice().forEach((l) => G.cut(l)); n.label?.show(false); root.remove(n.g); delete N[id]; },
      route(a, b, cost) {
        a = S(a); b = S(b); const D = { [a]: 0 }, F = {}, Q = new Set(Object.keys(N)); if (!N[a]?.on || !N[b]?.on) return null;
        while (Q.size) {
          let u = null; for (const q of Q) if (D[q] != null && (u === null || D[q] < D[u])) u = q; if (u === null || u === b) break; Q.delete(u);
          for (const l of N[u].ls) { const v = l.a === u ? l.b : l.a; if (!l.on || !Q.has(v) || !N[v].on) continue; const d = D[u] + (cost ? cost(l, u, v) : l.w); if (D[v] == null || d < D[v]) { D[v] = d; F[v] = u; } }
        }
        if (D[b] == null) return null; const path = [b]; while (path[0] !== a) path.unshift(F[path[0]]); return { path, cost: D[b] };
      },
      hl(path, hex = C.warn) { const on = new Set(); (path || []).forEach((q, i) => { if (i) { const l = G.l(path[i - 1], q); if (l) on.add(l); } }); for (const l of LK) { const h = on.has(l) ? hex : null; if (l.hl !== h) { l.hl = h; l.look(); } } },
      send(path, o = {}) {
        if (!path || path.length < 2 || PK.length >= 240) return null; const hops = []; let tot = 0; path = path.map(S);
        for (let i = 1; i < path.length; i++) { const a = N[path[i - 1]], b = N[path[i]]; if (!a || !b) return null; const l = G.l(a.id, b.id); if (l?._d) l.fix(); const d = l ? l.len : Math.max(1e-3, a.p.distanceTo(b.p)); hops.push({ l, rev: !!l && l.a !== a.id, a, b, d }); tot += d; }
        const sp = shape[o.shape] ? o.shape : "box", s = (o.size || 0.24) * (sp === "ball" ? 0.6 : 1), m = pool[sp].pop() || new T.Mesh(shape[sp](), lit(C.blue)); m.material = lit(stateHex(o.c || C.blue), 0.55); m.scale.setScalar(s); root.add(m);
        const p = { m, sp, s, hops, h: 0, t: 0, v: o.dur ? tot / o.dur : o.v || G.v, o, gone: 0, vy: 0, run: 0, lost: o.lost != null ? o.lost * tot : Infinity, path, lb: null };
        if (o.label) { p.lb = LB.pop() || K.label("", m); p.lb.at(m).set(o.label).show(true); } PK.push(p); pos(p); return p;
      },
      flow(path, rate = 1, o = {}) { const f = { path, rate, o, a: 0, stop() { const i = FL.indexOf(f); if (i >= 0) FL.splice(i, 1); } }; FL.push(f); return f; },
      clear() { while (PK.length) kill(PK[0]); },
      _upd(dt) {
        for (const l of LK) if (l._d) l.fix();
        for (const f of FL) { f.a += dt * Math.max(0, fin(f.rate)); while (f.a >= 1) { f.a -= 1; G.send(typeof f.path === "function" ? f.path() : f.path, f.o); } }
        for (const p of PK.slice()) {
          if (p.gone) { p.gone += dt; p.vy -= 12 * dt; p.m.position.y = Math.max(0.1, p.m.position.y + p.vy * dt); p.m.scale.setScalar(p.s * Math.max(0.01, 1 - p.gone / 0.9)); if (p.gone > 0.9) kill(p); continue; }
          let q = p.hops[p.h]; const s = p.v * dt; p.run += s; p.t += s / q.d;
          if (p.run >= p.lost) { p.gone = 1e-3; p.vy = 1.5; p.m.material = lit(C.err, 0.8); p.lb?.hot(true); p.o.fail?.(); continue; }
          while (q && p.t >= 1) { const ex = (p.t - 1) * q.d; p.h++; p.o.hop?.(p.path[p.h], p.h); q = p.hops[p.h]; if (q) p.t = ex / q.d; }
          if (!q) { kill(p); p.o.done?.(); } else if (PK.includes(p)) pos(p);
        }
      } };
    graphs.push(G); return G;
  };

  /* ---------- долгион, туяа ---------- */
  // waves({at, c, max, n, period, dir: "y" хэвтээ | "z" босоо, on, parent}) → {g, max, set(on, hex?)} — тархаж буй цагираг (радио дохио, мэдрэгч)
  K.waves = (o = {}) => {
    const n = o.n || 3, g = new T.Group(), gm = geo("wave" + (o.dir || "y"), () => { const q = new T.TorusGeometry(1, 0.025, 6, 48); return o.dir === "z" ? q : q.rotateX(Math.PI / 2); });
    const R = Array.from({ length: n }, () => { const q = new T.Mesh(gm, glowM(o.c || C.info, 0)); g.add(q); return q; }); g.position.set(...(o.at || [0, 0, 0])); (o.parent || root).add(g);
    let t = 0, hx = null; const W = { g, max: o.max || 2, set(b, hex) { g.visible = !!b; if (hex && hex !== hx) { hx = hex; R.forEach((q) => q.material.color.copy(colOf(stateHex(hex)))); } },
      _upd(dt) { if (!g.visible) return; t += dt / (o.period || 1.8); R.forEach((q, i) => { const f = (t + i / n) % 1; q.scale.setScalar(Math.max(0.01, f * W.max)); q.material.opacity = 0.75 * (1 - f) * Math.min(1, f * 8); }); } };
    W.set(o.on !== false); waves.push(W); return W;
  };
  // beam(a, b, {c, r, op}) → {mesh, set(a, b, r?), show(b), color(hex)} — гэрэлтсэн туяа (лазер, радио холбоос, харах чиглэл)
  K.beam = (a, b, o = {}) => { const m = glowM(o.c || C.info, o.op ?? 0.65), q = new T.Mesh(rodGeo(), m), r = o.r || 0.03; root.add(q); seg(q, a, b, r); return { mesh: q, set(u, v, w) { seg(q, u, v, w || r); }, show(s) { q.visible = !!s; }, color(h) { m.color.copy(colOf(stateHex(h))); } }; };

  /* ======================= загварууд: {g, w: өргөн, h: өндөр, led(төлөв, i?), …}; төлөв: "ok"|"warn"|"err"|"info"|"off"|"#hex" ======================= */
  const led = (x = 0, y = 0, z = 0, r = 0.04, s = "ok") => {
    const m = new T.Mesh(geo("led", () => new T.SphereGeometry(1, 10, 8)), X.mat(C.off, { r: 0.4 })); let cur = null; m.scale.setScalar(r); m.position.set(x, y, z);
    m.state = (q) => { if (q === cur) return; cur = q; m.material = !q || q === "off" ? X.mat(C.off, { r: 0.4 }) : lit(stateHex(q), 1.6); }; m.state(s); return m;
  };
  K.led = (...a) => { const m = led(...a); root.add(m); return m; }; // шууд тайзанд нэмнэ; g.add(led) / K.put(led) хийвэл тийш шилжинэ
  const model = (body, w, h, leds = [], ex) => Object.assign({ g: group(body, ...leds), w, h, leds, led(s, i) { if (i == null) leds.forEach((l) => l.state(s)); else leds[i]?.state(s); } }, ex);
  // дэлгэц: {screen: true} → scr (X.screen; scr.set(["мөр"…] | (c, W, H) => …)), эс бөгөөс sc өнгөт гэрэлтсэн хавтан
  const face = (w, h, o, px) => { if (o.screen) { const s = X.screen(w, h, { px: o.px || px, bg: o.bg || "#0b1220", fg: o.fg || "#7dd3fc" }); return [s.mesh, s]; } return [new T.Mesh(geo(`face|${w}|${h}`, () => new T.PlaneGeometry(w, h)), lit(o.sc || "#1d4ed8", 0.8)), null]; };

  // rack — серверийн шүүгээ: y(i) — i-р хөндийн төв өндөр, led(төлөв, i), busy(i, төлөв) — хоёр дахь LED; on — дүүрсэн хөндийн тоо
  K.rack = (o = {}) => {
    const u = o.u || 8, w = o.w || 1.7, h = o.h || 4.2, d = o.d || 1.5, c = o.c || "#334155", uh = (h - 0.5) / u, on = o.on ?? u, y = (i) => 0.24 + (i + 0.43) * uh;
    const b = sculpt(`rack|${u}|${w}|${h}|${d}|${c}|${on}`, (s) => {
      s.box(w, 0.14, d, 0, 0, 0, "#1e293b").box(w, 0.12, d, 0, h - 0.12, 0, c).box(0.07, h, d, -w / 2 + 0.035, 0, 0, c).box(0.07, h, d, w / 2 - 0.035, 0, 0, c).box(w - 0.1, h - 0.2, 0.05, 0, 0.1, -d / 2 + 0.03, "#0f172a");
      for (let i = 0; i < u; i++) { const q = 0.24 + i * uh; if (i >= on) { s.box(w - 0.18, 0.02, d * 0.8, 0, q, 0, "#1e293b"); continue; } s.box(w - 0.18, uh * 0.86, d - 0.12, 0, q, 0.02, i % 2 ? "#64748b" : "#56657a"); for (let k = 0; k < 7; k++) s.box(0.035, uh * 0.5, 0.02, w * (-0.02 + k * 0.055), q + uh * 0.18, d / 2 - 0.035, "#1e293b"); }
    });
    const g = group(b), I = K.inst(K.ballGeo(), u * 2, { glow: true, parent: g }); for (let i = 0; i < on; i++) { I.set(i * 2, -w / 2 + 0.24, y(i), d / 2 - 0.02, 0.035); I.set(i * 2 + 1, -w / 2 + 0.38, y(i), d / 2 - 0.02, 0.035); I.color(i * 2, C.ok); I.color(i * 2 + 1, C.info); }
    if (o.label) { const t = K.text(o.label, { w: Math.min(w * 0.95, 0.2 * String(o.label).length + 0.3), size: 56, color: "#ffffff", bg: "#1d4ed8" }); t.position.set(0, h + 0.2, d / 2 - 0.1); g.add(t); }
    return { g, w, h, u, uh, y, led(s, i) { for (let k = 0; k < on; k++) if (i == null || i === k) I.color(k * 2, stateHex(s)); }, busy(i, s) { if (i < on) I.color(i * 2 + 1, stateHex(s)); } };
  };
  // server — тавиурын сервер: drives[i] — сугалж болох диск (position.z нэмж татна), bay(i, төлөв) — дискний LED, led(төлөв) — тэжээл
  K.server = (o = {}) => {
    const w = o.w || 2.2, h = o.h || 0.46, d = o.d || 1.5, n = o.bays ?? 4, c = o.c || "#475569", bw = w * 0.62 / Math.max(1, n);
    const b = sculpt(`srv|${w}|${h}|${d}|${c}`, (s) => { s.rbox(w, h, d, 0.03, 0, 0, 0, c).box(w * 0.96, h * 0.8, 0.02, 0, h * 0.1, d / 2, "#1e293b"); for (let k = 0; k < 5; k++) s.box(0.03, h * 0.5, 0.02, w * 0.34 + k * 0.055, h * 0.25, d / 2 + 0.01, "#94a3b8"); });
    const L2 = [], drives = Array.from({ length: n }, (_, i) => { const q = group(sculpt(`drv|${n}|${w}|${h}|${d}`, (s) => s.rbox(bw * 0.9, h * 0.66, d * 0.4, 0.02, 0, 0, 0, "#cbd5e1").box(bw * 0.5, h * 0.1, 0.03, 0, h * 0.12, d * 0.2, "#334155")), (L2[i] = led(0, h * 0.5, d * 0.2 + 0.01, 0.025))); q.position.set(-w * 0.45 + bw * (i + 0.5), h * 0.17, d / 2 - d * 0.2 + 0.03); return q; });
    const m = model(b, w, h, [led(w * 0.44, h * 0.82, d / 2 + 0.02, 0.03)], { drives, bay(i, s) { L2[i]?.state(s); } }); drives.forEach((q) => m.g.add(q)); return m;
  };
  // Сүлжээний зургийн танил дүрсүүд: router — 4 сумтай цилиндр, switch — порттой хайрцаг (port(i) → [x,y,z]), firewall — тоосгон хана, ap — Wi-Fi цэг
  K.router = (o = {}) => { const c = o.c || "#2563eb"; return model(sculpt("rtr|" + c, (s) => {
    s.cyl(0.62, 0.62, 0.36, 0, 0, 0, c, { seg: 36 }).cyl(0.64, 0.64, 0.04, 0, 0.33, 0, "#e2e8f0", { seg: 36 }).cyl(0.56, 0.56, 0.03, 0, 0.36, 0, c, { seg: 36 });
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4, q = k % 2 ? 1 : -1, x = Math.cos(a), z = Math.sin(a); s.box(0.07, 0.03, 0.24, x * 0.29, 0.385, z * 0.29, "#ffffff", { ry: Math.PI / 2 - a }).cone(0.11, 0.17, x * (0.29 + 0.1 * q), 0.4, z * (0.29 + 0.1 * q), "#ffffff", { rz: -Math.PI / 2 * q, ry: -a, sx: 0.25, seg: 12 }); }
  }), 1.25, 0.42, [led(-0.2, 0.2, 0.6, 0.04), led(0, 0.2, 0.63, 0.04), led(0.2, 0.2, 0.6, 0.04)]); };
  K.switch = (o = {}) => {
    const n = o.ports || 8, w = o.w || 1.9, c = o.c || "#0f766e", px = (i) => -w / 2 + 0.2 + (w - 0.4) * (n < 2 ? 0.5 : i / (n - 1));
    return model(sculpt(`sw|${n}|${w}|${c}`, (s) => { s.rbox(w, 0.4, 0.9, 0.04, 0, 0, 0, c); for (let i = 0; i < n; i++) s.box(Math.min(0.16, (w - 0.4) / n * 0.7), 0.13, 0.02, px(i), 0.1, 0.45, "#0f172a"); [[-0.14, 1], [0.14, -1]].forEach(([z, q]) => s.box(w * 0.5, 0.02, 0.06, 0, 0.4, z, "#ffffff").cone(0.1, 0.17, q * w * 0.24, 0.41, z, "#ffffff", { rz: -q * Math.PI / 2, seg: 10, sx: 0.25 })); }), w, 0.44, Array.from({ length: n }, (_, i) => led(px(i), 0.31, 0.46, 0.025)), { port: (i) => [px(i), 0.16, 0.47] });
  };
  K.firewall = (o = {}) => { const w = o.w || 1.5, h = o.h || 1.3, c = o.c || "#c2410c"; return model(sculpt(`fw|${w}|${h}|${c}`, (s) => {
    s.box(w, h, 0.34, 0, 0, 0, "#e7d3c3"); const r = 5, n = 4, bh = h / r, bw = w / n;
    for (let i = 0; i < r; i++) for (let k = 0; k <= n; k++) { const x0 = Math.max(-w / 2, -w / 2 + (k - (i % 2) / 2) * bw), x1 = Math.min(w / 2, -w / 2 + (k + 1 - (i % 2) / 2) * bw); if (x1 - x0 > 0.06) s.box(x1 - x0 - 0.04, bh - 0.04, 0.4, (x0 + x1) / 2, i * bh + 0.02, 0, (i * 3 + k) % 4 ? c : mixc(c, "#7c2d12", 0.45)); }
  }), w, h, [led(0, h + 0.07, 0, 0.07)]); };
  K.ap = (o = {}) => model(sculpt("ap|" + (o.c || ""), (s) => s.cyl(0.05, 0.05, 1.2, 0, 0, 0, "#94a3b8", { m: 1 }).cyl(0.3, 0.34, 0.06, 0, 0, 0, "#475569").cyl(0.42, 0.46, 0.14, 0, 1.2, 0, o.c || "#a5b4c8").cyl(0.2, 0.2, 0.02, 0, 1.34, 0, "#cbd5e1")), 0.9, 1.36, [led(0, 1.38, 0, 0.05, "info")]);
  // monitor / pc / laptop / phone — o.screen: true бол scr.set(…)-ээр дэлгэцэд нь бичнэ
  K.monitor = (o = {}) => { const w = o.w || 1.7, h = o.h || 1.05, [f, scr] = face(w, h, o, 512); f.position.set(0, 0.42 + h / 2, 0.062); const m = model(sculpt(`mon|${w}|${h}`, (s) => s.rbox(w + 0.12, h + 0.12, 0.1, 0.03, 0, 0.36, 0, "#1e293b").box(0.1, 0.4, 0.07, 0, 0.02, -0.05, "#64748b", { m: 1 }).box(0.6, 0.04, 0.42, 0, 0, 0, "#64748b", { m: 1 })), w, h + 0.48, [], { scr }); m.g.add(f); return m; };
  K.pc = (o = {}) => {
    const m = K.monitor(o), c = o.c || "#475569", l = led(1.28, 0.82, 0.42, 0.035);
    m.g.add(sculpt("pc|" + c, (s) => { s.rbox(0.46, 1.15, 1, 0.03, 1.28, 0, -0.1, c).box(0.34, 0.06, 0.02, 1.28, 0.95, 0.4, "#0f172a").box(0.34, 0.4, 0.02, 1.28, 0.2, 0.4, "#1e293b").rbox(1.35, 0.06, 0.42, 0.02, 0, 0, 0.62, "#cbd5e1"); for (let r = 0; r < 3; r++) for (let k = 0; k < 10; k++) s.box(0.1, 0.02, 0.09, -0.57 + k * 0.127, 0.055, 0.5 + r * 0.12, "#64748b"); s.sph(0.09, 0.84, 0.05, 0.64, "#cbd5e1", { sz: 1.4, sy: 0.6 }); }), l);
    m.leds.push(l); m.w = 2.4; return m;
  };
  K.laptop = (o = {}) => {
    const [f, scr] = face(1.32, 0.82, o, 480), ld = group(sculpt("lapl", (s) => s.rbox(1.45, 0.95, 0.05, 0.02, 0, 0, 0, "#94a3b8")), f); f.position.set(0, 0.48, 0.03); ld.position.set(0, 0.07, -0.48); ld.rotation.x = -0.28;
    const m = model(sculpt("lapb", (s) => s.rbox(1.45, 0.07, 1, 0.02, 0, 0, 0, "#94a3b8").box(1.25, 0.01, 0.45, 0, 0.07, -0.14, "#1e293b").box(0.4, 0.01, 0.24, 0, 0.07, 0.3, "#64748b")), 1.45, 1.0, [led(0.62, 0.08, 0.42, 0.02)], { scr }); m.g.add(ld); return m;
  };
  K.phone = (o = {}) => {
    const w = o.w || 0.62, h = o.h || 1.24, [f, scr] = face(w * 0.9, h * 0.86, o, 256), sl = group(sculpt(`ph|${w}|${h}|${o.c}`, (s) => s.rbox(w, h, 0.08, 0.04, 0, 0, 0, o.c || "#1e293b").box(w * 0.3, 0.02, 0.01, 0, h * 0.955, 0.04, "#94a3b8")), f); f.position.set(0, h * 0.5, 0.045);
    sl.rotation.x = o.flat ? 0 : -0.16; sl.position.y = o.flat ? 0 : 0.05; const m = model(o.flat ? null : sculpt("phs", (s) => s.rbox(0.5, 0.06, 0.42, 0.02, 0, 0, -0.06, "#64748b")), w, h, [], { scr }); m.g.add(sl); return m;
  };
  // tower — үүрэн холбооны цамхаг (3 секторын антен, улаан гэрэл): top — антенны төвийн өндөр
  K.tower = (o = {}) => { const h = o.h || 4.4, r0 = h * 0.14, c = o.c || "#cbd5e1"; return model(sculpt(`tw|${h}|${c}`, (s) => {
    const n = 6, P = (k, t) => { const a = k * TAU / 3 + 0.5, r = lerp(r0, 0.1, t); return [Math.cos(a) * r, h * 0.94 * t, Math.sin(a) * r]; };
    for (let k = 0; k < 3; k++) { const a = k * TAU / 3 + Math.PI / 2; s.rod(P(k, 0), P(k, 1), 0.035, c, { m: 1 }); for (let i = 0; i < n; i++) s.rod(P(k, i / n), P((k + 1) % 3, (i + 1) / n), 0.016, "#ef4444").rod(P(k, (i + 1) / n), P((k + 1) % 3, (i + 1) / n), 0.016, c); s.rbox(0.17, 0.75, 0.08, 0.02, Math.cos(a) * 0.3, h * 0.78, Math.sin(a) * 0.3, "#64748b", { ry: Math.PI / 2 - a }); }
    s.cyl(0.32, 0.32, 0.04, 0, h * 0.76, 0, "#64748b").cyl(0.03, 0.03, h * 0.08, 0, h * 0.94, 0, c, { m: 1 });
  }), r0 * 2, h, [led(0, h * 1.03, 0, 0.07, "err")], { top: h * 0.86 }); };
  // dish — тосгуур антен: aim(азимут, өндрийн өнцөг) рад; тэнхлэг нь (0,0) үед +z, азимут +x тийш нэмэгдэнэ
  K.dish = (o = {}) => {
    const r = o.r || 0.85, mh = o.mast ?? 1, hd = group(sculpt(`dish|${r}`, (s) => {
      const p = [], y = (q) => q * q * 0.38 / r; for (let i = 0; i <= 10; i++) p.push(new T.Vector2(Math.max(r * i / 10, 5e-4), y(r * i / 10) - 0.035)); for (let i = 10; i >= 0; i--) p.push(new T.Vector2(Math.max(r * i / 10, 5e-4), y(r * i / 10)));
      s.geo(new T.LatheGeometry(p, 36).rotateX(Math.PI / 2), 0, 0, 0, "#a9b9ce"); for (let k = 0; k < 3; k++) { const a = k * TAU / 3 + 0.5; s.rod([Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9, r * 0.3], [0, 0, r * 0.72], 0.018, "#64748b"); }
      s.cyl(0.07, 0.1, 0.18, 0, 0, r * 0.7, "#f59e0b", { rx: Math.PI / 2 }).cyl(0.12, 0.12, 0.2, 0, 0, -0.2, "#475569", { rx: Math.PI / 2 });
    })); hd.position.y = mh + r * 0.35; hd.rotation.order = "YXZ";
    const m = model(sculpt(`dm|${mh}|${r}`, (s) => s.cyl(0.3, 0.36, 0.08, 0, 0, 0, "#475569").cyl(0.07, 0.09, mh + r * 0.35 - 0.05, 0, 0, 0, "#94a3b8", { m: 1 })), r * 2, mh + r * 1.3, [], { head: hd, aim(az, el) { hd.rotation.set(-el, az, 0); } }); m.g.add(hd); m.aim(o.az || 0, o.el ?? 0.6); return m;
  };
  K.satellite = (o = {}) => { const c = o.c || "#d4a72c"; return model(sculpt("sat|" + c, (s) => {
    s.rbox(0.6, 0.6, 0.6, 0.04, 0, 0, 0, c, { m: 1 }).cyl(0.03, 0.03, 2.9, -1.45, 0.3, 0, "#cbd5e1", { rz: -Math.PI / 2 }).cyl(0.26, 0.05, 0.16, 0, -0.16, 0, "#f1f5f9").cyl(0.02, 0.02, 0.2, 0, -0.3, 0, "#64748b");
    [-1, 1].forEach((k) => { for (let i = 0; i < 2; i++) s.box(0.5, 0.62, 0.03, k * (0.66 + i * 0.54), 0, 0, "#1d4ed8"); for (let i = 0; i < 4; i++) s.box(0.015, 0.62, 0.035, k * (0.5 + i * 0.3), 0, 0, "#93c5fd"); });
  }), 2.9, 0.62, [led(0.2, 0.62, 0.2, 0.045, "err")]); };
  K.house = (o = {}) => { const c = o.c || "#f8ead2", r = o.roof || "#b45309"; return model(sculpt(`hs|${c}|${r}`, (s) => { s.box(1.5, 0.95, 1.2, 0, 0, 0, c).cyl(0.02, 1.16, 0.62, 0, 0.95, 0, r, { ry: Math.PI / 4, seg: 4 }).box(0.3, 0.55, 0.03, 0, 0, 0.6, "#7c2d12").box(0.16, 0.4, 0.16, 0.45, 1.15, -0.1, "#78716c"); [-0.48, 0.48].forEach((x) => s.box(0.32, 0.3, 0.03, x, 0.38, 0.6, "#fde68a", { e: 1 })); }), 1.6, 1.57); };
  K.building = (o = {}) => { const f = o.floors || 6, w = o.w || 1.3, d = o.d || 1.1, c = o.c || "#94a3b8", fh = o.fh || 0.42, h = f * fh + 0.15; return model(sculpt(`bd|${f}|${w}|${d}|${c}|${fh}`, (s) => {
    s.box(w, h, d, 0, 0, 0, c).box(w * 1.04, 0.08, d * 1.04, 0, h, 0, "#475569"); const r = rng(f * 31 + 7), n = Math.max(2, Math.round(w / 0.32));
    for (let i = 0; i < f; i++) for (let k = 0; k < n; k++) { const on = r() > 0.35, x = -w / 2 + w * (k + 0.5) / n; s.box(w / n * 0.62, fh * 0.55, 0.02, x, 0.2 + i * fh, d / 2, on ? "#fde68a" : "#1e3a5f", { e: on }).box(w / n * 0.62, fh * 0.55, 0.02, x, 0.2 + i * fh, -d / 2, "#1e3a5f"); }
  }), w, h + 0.08); };
  K.cloud = (o = {}) => { const c = o.c || "#93c5fd"; return model(sculpt("cl|" + c, (s) => [[0, 0.55, 0, 0.62], [-0.65, 0.42, 0.05, 0.46], [0.66, 0.42, 0, 0.48], [-0.32, 0.8, -0.05, 0.42], [0.34, 0.82, 0, 0.45], [0, 0.35, 0.25, 0.42]].forEach(([x, y, z, r]) => s.sph(r, x, y, z, c, { seg: 22, sy: 0.82 }))), 2.2, 1.25); };
  K.db = (o = {}) => { const c = o.c || "#0891b2", r = o.r || 0.6, h = o.h || 1.2; return model(sculpt(`db|${c}|${r}|${h}`, (s) => { for (let i = 0; i < 3; i++) s.cyl(r, r, h / 3 - 0.05, 0, i * h / 3, 0, c, { seg: 36 }).cyl(r * 0.94, r * 0.94, 0.06, 0, (i + 1) * h / 3 - 0.055, 0, "#e2e8f0", { seg: 36 }); s.cyl(r * 0.96, r, 0.04, 0, h - 0.01, 0, mixc(c, "#ffffff", 0.35), { seg: 36 }); }), r * 2, h + 0.03, [0, 1, 2].map((i) => led(r * 0.5, (i + 0.42) * h / 3, r * 0.87, 0.04))); };
  K.chip = (o = {}) => {
    const w = o.w || 1, d = o.d || w, n = o.pins || 6, c = o.c || "#1e293b", m = model(sculpt(`chip|${w}|${d}|${n}|${c}`, (s) => { s.rbox(w, 0.16, d, 0.03, 0, 0.05, 0, c).cyl(0.04, 0.04, 0.005, -w * 0.38, 0.21, d * 0.38, "#94a3b8"); for (let i = 0; i < n; i++) { const t = -0.42 + 0.84 * (n < 2 ? 0.5 : i / (n - 1)); [-1, 1].forEach((k) => s.box(0.12, 0.03, d * 0.5 / n, k * (w / 2 + 0.05), 0.06, t * d, "#cbd5e1", { m: 1 }).box(w * 0.5 / n, 0.03, 0.12, t * w, 0.06, k * (d / 2 + 0.05), "#cbd5e1", { m: 1 })); } }), w + 0.2, 0.22);
    if (o.label) { const t = K.text(o.label, { w: w * 0.8, size: 60, color: "#e2e8f0" }); t.rotation.x = -Math.PI / 2; t.position.y = 0.216; m.g.add(t); } return m;
  };
  K.pcb = (o = {}) => { const w = o.w || 4, d = o.d || 2.6, c = o.c || "#15803d"; return model(sculpt(`pcb|${w}|${d}|${c}|${o.seed}`, (s) => {
    s.box(w, 0.09, d, 0, 0, 0, c); const r = rng(o.seed || 5), tr = mixc(c, "#fde68a", 0.45);
    for (let i = 0; i < 26; i++) { const l = 0.3 + r() * w * 0.2, q = r() > 0.5, lx = q ? l : 0.03, lz = q ? 0.03 : Math.min(l, d * 0.5), x = (r() - 0.5) * (w - lx - 0.2), z = (r() - 0.5) * (d - lz - 0.2); s.box(lx, 0.006, lz, x, 0.09, z, tr).cyl(0.04, 0.04, 0.008, x + (q ? lx / 2 : 0), 0.09, z + (q ? 0 : lz / 2), "#e5c07b", { m: 1, seg: 10 }); }
    [-1, 1].forEach((a) => [-1, 1].forEach((b) => s.cyl(0.09, 0.09, 0.012, a * (w / 2 - 0.16), 0.088, b * (d / 2 - 0.16), "#e5c07b", { m: 1 }).cyl(0.05, 0.05, 0.016, a * (w / 2 - 0.16), 0.088, b * (d / 2 - 0.16), "#0f172a")));
  }), w, 0.1); };
  K.sensor = (o = {}) => { const c = o.c || "#60a5fa"; return model(sculpt("sn|" + c, (s) => s.rbox(0.5, 0.34, 0.36, 0.05, 0, 0.12, 0, c).cyl(0.05, 0.07, 0.14, 0, 0, 0, "#64748b").cyl(0.016, 0.016, 0.5, 0.18, 0.44, -0.08, "#64748b").sph(0.035, 0.18, 0.95, -0.08, "#ef4444").box(0.3, 0.02, 0.24, -0.06, 0.47, 0, "#1e3a8a", { rx: 0.2 }).cyl(0.07, 0.07, 0.03, -0.08, 0.29, 0.17, "#0f172a", { rx: Math.PI / 2 })), 0.55, 0.95, [led(0.14, 0.3, 0.19, 0.03)]); };
  K.person = (o = {}) => { const c = o.c || "#2563eb"; return model(sculpt(`ps|${c}|${o.skin}`, (s) => s.cyl(0.2, 0.26, 0.62, 0, 0.52, 0, c).sph(0.2, 0, 1.14, 0, c, { sy: 0.6 }).cyl(0.13, 0.11, 0.55, -0.11, 0, 0, "#475569").cyl(0.13, 0.11, 0.55, 0.11, 0, 0, "#475569").cyl(0.06, 0.06, 0.55, -0.29, 0.58, 0, c, { rz: -0.14 }).cyl(0.06, 0.06, 0.55, 0.29, 0.58, 0, c, { rz: 0.14 }).sph(0.19, 0, 1.42, 0, o.skin || "#e8b98f").sph(0.2, 0, 1.47, -0.03, "#3f2d20", { sy: 0.8 })), 0.65, 1.62); };
  K.camera = (o = {}) => { const y = o.mast ?? 1; return model(sculpt("cam|" + y, (s) => s.cyl(0.05, 0.05, y, 0, 0, 0, "#94a3b8", { m: 1 }).cyl(0.26, 0.3, 0.05, 0, 0, 0, "#64748b").rbox(0.36, 0.34, 0.6, 0.04, 0, y, 0, "#475569").cyl(0.13, 0.13, 0.2, 0, y + 0.17, 0.28, "#0f172a", { rx: Math.PI / 2 }).cyl(0.1, 0.1, 0.02, 0, y + 0.17, 0.48, "#60a5fa", { rx: Math.PI / 2 })), 0.5, y + 0.36, [led(0.12, y + 0.3, 0.31, 0.03, "err")], { eye: [0, y + 0.17, 0.48] }); };
  K.crate = (o = {}) => { const w = o.w || 0.7, h = o.h || w * 0.8, d = o.d || w, c = o.c || "#c58b4b"; return model(sculpt(`cr|${w}|${h}|${d}|${c}`, (s) => s.rbox(w, h, d, 0.02, 0, 0, 0, c).box(w * 0.16, h * 1.005, d * 1.005, 0, 0, 0, mixc(c, "#ffffff", 0.45))), w, h); };
  K.doc = (o = {}) => { const c = o.c || "#ffffff"; return model(sculpt(`doc|${c}|${o.bar}`, (s) => { s.box(0.7, 0.95, 0.03, 0, 0, 0, c).box(0.5, 0.09, 0.034, 0, 0.78, 0, o.bar || C.blue); for (let i = 0; i < 5; i++) s.box(i === 4 ? 0.3 : 0.5, 0.04, 0.034, i === 4 ? -0.1 : 0, 0.62 - i * 0.12, 0, "#94a3b8"); }), 0.7, 0.95); };
  // lock — цоож: open(true | false)
  K.lock = (o = {}) => {
    const c = o.c || "#f59e0b", sh = sculpt("lks", (s) => s.tor(0.21, 0.055, 0, 0.16, 0, "#94a3b8", { m: 1, arc: Math.PI, seg: 20 }).cyl(0.055, 0.055, 0.2, -0.21, -0.02, 0, "#94a3b8", { m: 1 }).cyl(0.055, 0.055, 0.2, 0.21, -0.02, 0, "#94a3b8", { m: 1 }));
    const m = model(sculpt("lkb|" + c, (s) => s.rbox(0.7, 0.6, 0.28, 0.05, 0, 0, 0, c).cyl(0.07, 0.07, 0.02, 0, 0.34, 0.13, "#1f2937", { rx: Math.PI / 2 }).box(0.05, 0.18, 0.02, 0, 0.16, 0.14, "#1f2937")), 0.7, 0.98, [], { open(b) { sh.position.set(b ? 0.21 : 0, b ? 0.74 : 0.56, 0); sh.rotation.y = b ? 0.7 : 0; } }); m.g.add(sh); m.open(!!o.open); return m;
  };
  const wheel = (r, w, x, z) => { const p = new T.Group(), q = sculpt(`wh|${r}|${w}`, (s) => { s.cyl(r, r, w, 0, -w / 2, 0, "#1f2937", { seg: 24 }).cyl(r * 0.6, r * 0.6, w * 1.06, 0, -w * 0.53, 0, "#cbd5e1", { m: 1 }); for (let i = 0; i < 3; i++) s.box(r * 1.1, w * 1.12, r * 0.14, 0, -w * 0.56, 0, "#475569", { ry: i * Math.PI / 3 }); }); p.position.set(x, r, z); p.rotation.x = Math.PI / 2; p.add(q); return { p, turn(d) { q.rotation.y -= d / r; } }; };
  // rover — 4 дугуйт робот (урд тал +x): roll(зүүн зам, баруун зам) нэгжээр; spin(da) — лидар
  K.rover = (o = {}) => {
    const c = o.c || "#f97316", W = [[0.42, -0.5], [-0.42, -0.5], [0.42, 0.5], [-0.42, 0.5]].map(([x, z]) => wheel(0.26, 0.16, x, z)), ld = sculpt("lid", (s) => s.cyl(0.17, 0.17, 0.16, 0, 0, 0, "#1e293b").cyl(0.175, 0.175, 0.05, 0, 0.06, 0, C.info, { e: 1 }).box(0.04, 0.07, 0.04, 0.16, 0.05, 0, "#ef4444")); ld.position.set(0, 0.66, 0);
    const m = model(sculpt("rv|" + c, (s) => s.rbox(1.35, 0.3, 0.78, 0.06, 0, 0.26, 0, c).rbox(0.9, 0.1, 0.6, 0.03, 0, 0.56, 0, "#334155").box(0.04, 0.12, 0.5, 0.69, 0.34, 0, "#0f172a").sph(0.05, 0.7, 0.42, -0.14, "#fef9c3", { e: 1 }).sph(0.05, 0.7, 0.42, 0.14, "#fef9c3", { e: 1 })), 1.4, 0.82, [led(-0.5, 0.6, 0, 0.05)], { lidar: ld, roll(a, b = a) { W.forEach((q, i) => q.turn(i < 2 ? a : b)); }, spin(da) { ld.rotation.y += da; } });
    W.forEach((q) => m.g.add(q.p)); m.g.add(ld); return m;
  };
  // car — машин (урд тал +x): roll(зам)
  K.car = (o = {}) => {
    const c = o.c || "#2563eb", W = [[0.5, -0.4], [-0.5, -0.4], [0.5, 0.4], [-0.5, 0.4]].map(([x, z]) => wheel(0.19, 0.14, x, z));
    const m = model(sculpt("car|" + c, (s) => s.rbox(1.7, 0.34, 0.8, 0.1, 0, 0.16, 0, c).rbox(0.9, 0.32, 0.7, 0.1, -0.08, 0.46, 0, "#1e293b").rbox(0.8, 0.05, 0.66, 0.02, -0.08, 0.75, 0, c).box(0.02, 0.09, 0.2, 0.85, 0.3, -0.24, "#fef9c3", { e: 1 }).box(0.02, 0.09, 0.2, 0.85, 0.3, 0.24, "#fef9c3", { e: 1 }).box(0.02, 0.09, 0.62, -0.85, 0.32, 0, "#ef4444")), 1.7, 0.8, [], { roll(a) { W.forEach((q) => q.turn(a)); } }); W.forEach((q) => m.g.add(q.p)); return m;
  };
  // drone — урд тал +z: spin(өнцөг | [4 өнцөг]) — сэнсний эргэлтийн нэмэгдэл
  K.drone = (o = {}) => {
    const c = o.c || "#475569", P = [[-1, -1], [1, -1], [-1, 1], [1, 1]], pr = P.map(([x, z]) => { const q = sculpt("prop", (s) => s.box(0.78, 0.015, 0.07, 0, 0, 0, "#f59e0b").cyl(0.05, 0.05, 0.05, 0, -0.01, 0, "#ef4444")); q.position.set(x * 0.6, 0.36, z * 0.6); return q; });
    const m = model(sculpt("dr|" + c, (s) => { s.rbox(0.62, 0.2, 0.62, 0.06, 0, 0.16, 0, c).sph(0.09, 0, 0.18, 0.32, "#0f172a"); P.forEach(([x, z]) => s.rod([x * 0.2, 0.26, z * 0.2], [x * 0.6, 0.28, z * 0.6], 0.04, "#64748b").cyl(0.09, 0.09, 0.1, x * 0.6, 0.25, z * 0.6, "#64748b")); [-1, 1].forEach((x) => s.rod([x * 0.26, 0.02, -0.34], [x * 0.26, 0.02, 0.34], 0.022, "#94a3b8").rod([x * 0.26, 0.02, -0.2], [x * 0.2, 0.18, -0.15], 0.018, "#94a3b8").rod([x * 0.26, 0.02, 0.2], [x * 0.2, 0.18, 0.15], 0.018, "#94a3b8")); }), 1.7, 0.42, [led(0.18, 0.3, 0.3, 0.035), led(-0.18, 0.3, 0.3, 0.035, "err")], { props: pr, spin(a) { pr.forEach((q, i) => { q.rotation.y += (i === 0 || i === 3 ? 1 : -1) * (Array.isArray(a) ? a[i] : a); }); } });
    pr.forEach((q) => m.g.add(q)); return m;
  };
  // conveyor — x тэнхлэгийн дагуух тууз: topY — гадаргуу, roll(dx) — тууз хөдөлгөнө
  K.conveyor = (o = {}) => {
    const l = o.l || 6, w = o.w || 1, y = o.y || 0.8, n = Math.max(4, Math.round(l / 0.5)), g = group(sculpt(`cv|${l}|${w}|${y}`, (s) => { const q = Math.max(1, Math.round(l / 2)); s.box(l, 0.12, w, 0, y - 0.12, 0, "#334155"); [-1, 1].forEach((z) => { s.box(l, 0.2, 0.06, 0, y - 0.18, z * (w / 2 + 0.03), "#f59e0b"); for (let k = 0; k <= q; k++) s.box(0.1, y - 0.18, 0.1, -l / 2 + 0.2 + (l - 0.4) * k / q, 0, z * w / 2, "#64748b"); }); }));
    const I = K.inst(K.boxGeo(), n, { parent: g, shadow: false }); let ph = 0; const pos = () => { for (let i = 0; i < n; i++) I.set(i, -l / 2 + ((i + ph) / n % 1) * l, y, 0, 0.05, 0.012, w * 0.94); }; for (let i = 0; i < n; i++) I.color(i, "#94a3b8"); pos();
    return { g, l, w: l, h: y, topY: y + 0.012, roll(dx) { if (dx) { ph = ((ph + dx / l * n) % n + n) % n; pos(); } } };
  };
  /* arm({L: [1.5, 1.3, 0.5], base: 0.9, c}) — 4 тэнхлэгт гар: set([yaw, мөр, тохой, бугуй]) рад (мөр — хэвтээгээс, бусад нь өмнөх үеэс харьцангуй), grip(0 хаалттай … 1),
     tip — барих цэг (Object3D), q, reach, fk(q) → [x,y,z], ik([x,y,z], pitch = −π/2 доош) → q | null (хүрэхгүй). Координат нь гарын суурьтай харьцангуй. */
  K.arm = (o = {}) => {
    const [a1, a2, a3] = o.L || [1.5, 1.3, 0.5], b0 = o.base || 0.9, c = o.c || "#f97316", yaw = new T.Group(), J = [new T.Group(), new T.Group(), new T.Group()], g = group(sculpt("ab", (s) => s.cyl(0.5, 0.58, 0.16, 0, 0, 0, "#475569", { seg: 28 })), yaw);
    const lk = (l, r) => sculpt(`al|${l}|${r}|${c}`, (s) => s.rbox(l, r * 2, r * 1.7, r * 0.4, l / 2, -r, 0, c).cyl(r * 1.25, r * 1.25, r * 2.3, l, 0, -r * 1.15, "#475569", { rx: Math.PI / 2 }));
    yaw.add(sculpt(`ay|${b0}|${c}`, (s) => s.cyl(0.36, 0.44, b0 - 0.2, 0, 0.16, 0, c, { seg: 28 }).cyl(0.2, 0.2, 0.62, 0, b0, -0.31, "#475569", { rx: Math.PI / 2 })), J[0]); J[0].position.y = b0; J[0].add(lk(a1, 0.17), J[1]); J[1].position.x = a1; J[1].add(lk(a2, 0.13), J[2]); J[2].position.x = a2;
    const fg = [-1, 1].map(() => { const f = sculpt(`af|${a3}`, (s) => s.box(a3 * 0.42, 0.12, 0.05, a3 * 0.21, -0.06, 0, "#94a3b8", { m: 1 })); f.position.x = a3 * 0.62; return f; }), tip = new T.Object3D(); tip.position.x = a3;
    J[2].add(sculpt(`aw|${a3}`, (s) => s.cyl(0.08, 0.1, a3 * 0.6, 0, 0, 0, "#cbd5e1", { m: 1, rz: -Math.PI / 2 }).box(0.08, 0.12, 0.5, a3 * 0.6, -0.06, 0, "#334155")), ...fg, tip);
    const A = { g, w: 1.2, h: b0 + a1, tip, q: [0, 1.2, -1.2, -1], reach: a1 + a2 + a3, grip(v) { fg.forEach((f, i) => { f.position.z = (i ? 1 : -1) * lerp(0.07, 0.22, clamp(v, 0, 1)); }); },
      set(q) { A.q = q.slice(); yaw.rotation.y = q[0]; J.forEach((j, i) => { j.rotation.z = q[i + 1]; }); return A; },
      fk(q = A.q) { const t1 = q[1], t2 = t1 + q[2], t3 = t2 + q[3], r = a1 * Math.cos(t1) + a2 * Math.cos(t2) + a3 * Math.cos(t3); return [r * Math.cos(q[0]), b0 + a1 * Math.sin(t1) + a2 * Math.sin(t2) + a3 * Math.sin(t3), -r * Math.sin(q[0])]; },
      ik([x, y, z], pitch = -Math.PI / 2) { const r = Math.hypot(x, z) - a3 * Math.cos(pitch), v = y - b0 - a3 * Math.sin(pitch), D = (r * r + v * v - a1 * a1 - a2 * a2) / (2 * a1 * a2); if (!(Math.abs(D) <= 1)) return null; const t2 = -Math.acos(D), t1 = Math.atan2(v, r) - Math.atan2(a2 * Math.sin(t2), a1 + a2 * Math.cos(t2)); return [Math.atan2(-z, x), t1, t2, pitch - t1 - t2]; } };
    A.grip(1); return A.set(A.q);
  };

  /* ---------- харагдац, хажуугийн самбар ---------- */
  // view({w, h, target, dir, pad}) → {pos, target} — w×h хэмжээтэй тайз дэлгэцийн ямар ч харьцаанд (утсанд ч) багтана; inst.view-д өгнө
  K.view = (o = {}) => { const s = X.size(), f = Math.tan(X.fov * Math.PI / 360), t = o.target || [0, 1.6, 0], d = _d.set(...(o.dir || [0, 0.42, 1])).normalize(), r = Math.max((o.h || 6) / 2 / f, (o.w || 14) / 2 / (f * s.w / s.h)) * (o.pad || 1.04); return { pos: [t[0] + d.x * r, t[1] + d.y * r, t[2] + d.z * r], target: t.slice() }; };
  // ui(html) — хажуугийн самбарын нэмэлт хэсэг (өгөгдлийн текстийг esc()-ээр); ижил html дахин зурагдахгүй
  let uiH = null; K.ui = (h) => { if (h === uiH) return; uiH = h; X.ui(h); };

  X.anim((dt) => {
    for (const f of rolls) f(dt); for (const P of players) P.tick(dt);
    for (const w of tweens.slice()) { if (!tweens.includes(w)) continue; w.t += dt; const k = Math.min(1, w.t / w.d); if (k >= 1) tweens.splice(tweens.indexOf(w), 1); w.f(ease(k)); if (k >= 1) w.done?.(); }
    for (const G of graphs) G._upd(dt); for (const w of waves) w._upd(dt); for (const b of boards) b._upd(dt);
  });
  return Object.assign(K, PURE);
}

const PURE = { TAU, clamp, lerp, ease, fin, esc, rng, seed0, nf, nfi, si, bytes, bps, dur, gate, pack, keep, mixc, ramp, stateHex, font, tx, rr, wrap, panel, pill, meter, arrow, ticks, plot, bars, table, heat, code, place };
// engine(түлхүүр, {горим: (X, K, sub) => инстанс}) — танигдахгүй горим чимээгүй өөр зүйл үзүүлэхгүй, шууд алдаа өгнө
function engine(key, modes) {
  L.sim(key, (X, mode, sub) => {
    if (!Object.prototype.hasOwnProperty.call(modes, mode)) throw new Error(`${key}: «${mode}» горим алга`);
    const inst = modes[mode](X, make(X), sub); if (!inst?.title) throw new Error(`${key}.${mode}: инстанс (title) буцаасангүй`); return inst;
  });
}
window.SGLabKit = Object.assign(make, PURE, { C, PAL, engine });
})();
