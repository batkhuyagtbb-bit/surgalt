/* surgalt.mn — лабораторийн хөдөлгүүрүүд «earth», «astro» (сургуулийн газарзүй, 6–12-р анги; 5 горим).
   earth: inner  — Дэлхийн дотоод бүтэц: зүсэлттэй загвар, P/S долгионы цацрагийн мөр (бөмбөрцөг давхаргат орчинд Снеллийн хууль),
                   сүүдрийн бүс, 12 станцын сейсмограмм, гүний датчик (T, P, ρ, Vp, Vs — PREM загварын ойролцоо утга)
          wcycle — Усны эргэлт: ландшафтын загвар (далай, нуур, гол, ой, уул), ууршилт, транспираци, үүл, бороо/цас, урсац, нэвчилт,
                   гүний ус; усны тэнцэл (Будыкогийн — Фугийн тэгшитгэл); битүү шилэн сав (террариум)
          green  — Хүлэмжийн нөлөө: гурван шилэн сав чийдэнгийн доор (агаар / CO₂ / таггүй), дулааны тэнцлийн загвар, цацрагийн схем,
                   агаар мандлын CO₂ ба дэлхийн дундаж температур (ΔF = 5.35·ln(C/C₀))
   astro: solar  — Нарны аймгийн орреры: Кеплерийн тойрог зам (E − e·sin E = M), эргэлтийн хугацаа хэмжих, T² ба a³
          eclipse — Сарны хувирал, нар ба сар хиртэлт: сарны тойргийн 5.1° хазайлт, зангилаа, сүүдрийн жинхэнэ геометр (км)
   Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд. Канвасыг зөвхөн өөрчлөгдсөн үед (≤12 Гц) шинэчилнэ; кадр бүрт геометр/материал үүсгэхгүй. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const TAU = Math.PI * 2, D2R = Math.PI / 180, R2D = 180 / Math.PI;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const hex2rgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const mix = (a, b, t) => { const A = hex2rgb(a), B = hex2rgb(b); t = clamp(t, 0, 1); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
const rng = (s) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const gauss = (r) => { let u = 0, v = 0; while (!u) u = r(); while (!v) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v); };
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const mmss = (s) => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
const sp3 = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, " ");
// piecewise-linear хүснэгт [[x, y], …] (x давхардвал үсрэлт)
const interp = (tb, x) => { if (x <= tb[0][0]) return tb[0][1]; for (let i = 1; i < tb.length; i++) if (x <= tb[i][0]) { const [x0, y0] = tb[i - 1], [x1, y1] = tb[i]; return x1 === x0 ? y1 : y0 + (y1 - y0) * (x - x0) / (x1 - x0); } return tb[tb.length - 1][1]; };

/* ---------- 2D канвас ---------- */
const cnv = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; if (o.halo) { c.strokeStyle = o.halo; c.lineWidth = o.hw || 4; c.lineJoin = "round"; c.strokeText(s, x, y); } c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function arrow(c, x1, y1, x2, y2, col, w = 3, hd = 10) {
  const a = Math.atan2(y2 - y1, x2 - x1); c.strokeStyle = c.fillStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2 - Math.cos(a) * hd * 0.6, y2 - Math.sin(a) * hd * 0.6); c.stroke();
  c.beginPath(); c.moveTo(x2, y2); c.lineTo(x2 - Math.cos(a - 0.42) * hd, y2 - Math.sin(a - 0.42) * hd); c.lineTo(x2 - Math.cos(a + 0.42) * hd, y2 - Math.sin(a + 0.42) * hd); c.closePath(); c.fill();
}
function ticks(a, b, n = 5) { const st0 = (b - a) / n, mag = 10 ** Math.floor(Math.log10(st0)), r = st0 / mag, st = (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag, out = []; for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + st * 1e-6 && out.length < 30; v += st) out.push(+v.toPrecision(10)); return out; }

/* ---------- 3D туслах ---------- */
const ctex = (X, cv, rep) => { const t = new X.T.CanvasTexture(cv); t.encoding = X.T.sRGBEncoding; t.anisotropy = 4; if (rep) t.wrapS = t.wrapT = X.T.RepeatWrapping; return t; };
const own = (X, hex, o = {}) => {
  const m = new X.T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0, flatShading: !!o.flat });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = X.T.DoubleSide; if (o.map) m.map = o.map; if (o.vc) m.vertexColors = true; return m;
};
const basic = (X, o = {}) => { const tr = o.op != null || !!o.tr; return new X.T.MeshBasicMaterial({ color: X.col(o.c || "#ffffff"), map: o.map || null, transparent: tr, opacity: o.op ?? 1, side: o.side ? X.T.DoubleSide : X.T.FrontSide, depthWrite: !tr, toneMapped: false, blending: o.add ? X.T.AdditiveBlending : X.T.NormalBlending, vertexColors: !!o.vc }); };
const lineM = (X, c, op = 1) => new X.T.LineBasicMaterial({ color: X.col(c), transparent: op < 1, opacity: op, toneMapped: false, depthWrite: op >= 1 });
// Дэлхийн гадаргын текстур (тив, далай, мөс) — 1024×512, эквидистант
function earthCanvas() {
  const [cv, c] = cnv(1024, 512), P = (lo, la) => [(lo + 180) / 360 * 1024, (90 - la) / 180 * 512];
  const g = c.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, "#1b4f8f"); g.addColorStop(0.5, "#2a6fc0"); g.addColorStop(1, "#1b4f8f"); c.fillStyle = g; c.fillRect(0, 0, 1024, 512);
  const land = (pts, col = "#5d9b4a") => { c.fillStyle = col; c.beginPath(); pts.forEach(([lo, la], i) => { const [x, y] = P(lo, la); i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.closePath(); c.fill(); };
  land([[-165, 62], [-150, 70], [-125, 71], [-95, 73], [-80, 68], [-62, 58], [-55, 50], [-70, 43], [-76, 35], [-81, 26], [-90, 29], [-97, 22], [-88, 16], [-83, 9], [-78, 8], [-96, 16], [-106, 22], [-117, 32], [-124, 42], [-125, 50], [-140, 59], [-158, 57]]);
  land([[-78, 8], [-62, 10], [-50, 0], [-35, -7], [-39, -18], [-48, -27], [-57, -37], [-66, -46], [-70, -53], [-74, -45], [-71, -30], [-70, -18], [-80, -5]]);
  land([[-17, 15], [-16, 26], [-6, 35], [10, 37], [22, 32], [32, 31], [35, 24], [43, 11], [51, 11], [41, -3], [39, -16], [33, -26], [26, -34], [18, -34], [12, -17], [9, 3], [-5, 5], [-13, 9]], "#b9a45a");
  land([[12, -17], [9, 3], [-5, 5], [-13, 9], [-10, 12], [10, 13], [33, 10], [41, -3], [39, -16], [33, -26], [20, -28]], "#5d9b4a");
  land([[-10, 36], [-9, 43], [-2, 48], [5, 53], [9, 57], [6, 62], [15, 69], [28, 71], [45, 68], [68, 69], [80, 73], [105, 77], [130, 72], [160, 70], [179, 67], [170, 60], [156, 52], [141, 53], [135, 44], [128, 38], [121, 31], [118, 23], [108, 20], [105, 9], [99, 8], [97, 17], [90, 22], [80, 14], [77, 8], [72, 20], [66, 25], [57, 26], [51, 24], [44, 13], [35, 28], [36, 36], [27, 37], [22, 39], [14, 44], [6, 43], [-1, 38]]);
  land([[52, 37], [62, 44], [78, 46], [92, 49], [108, 51], [118, 48], [112, 40], [100, 38], [88, 36], [76, 36], [66, 30], [58, 30]], "#c9b46a");
  land([[75, 34], [84, 29], [92, 28], [100, 30], [102, 36], [92, 38], [80, 37]], "#a89c8a");
  land([[114, -22], [122, -17], [131, -12], [137, -15], [142, -11], [146, -19], [153, -27], [150, -37], [141, -38], [131, -32], [116, -34]], "#c9a45a");
  land([[-52, 61], [-44, 60], [-22, 70], [-20, 80], [-45, 83], [-68, 78], [-58, 70]], "#f1f5f9");
  land([[95, 5], [104, -5], [117, -8], [119, 4], [110, 6]]); land([[131, 31], [137, 35], [141, 39], [142, 44], [140, 36]]); land([[166, -46], [174, -41], [178, -37], [173, -35]]); land([[44, -16], [50, -14], [48, -25], [44, -24]]); land([[-8, 51], [-5, 58], [0, 53], [1, 51], [-5, 50]]);
  c.fillStyle = "#f1f5f9"; c.fillRect(0, 0, 1024, 26); c.fillRect(0, 512 - 44, 1024, 44);
  c.fillStyle = "#facc15"; { const [x, y] = P(104, 46.5); c.beginPath(); c.ellipse(x, y, 26, 9, 0, 0, TAU); c.fill(); }
  return cv;
}
// gplot(ctx, x, y, w, h, [{pts, c, w, dash, dots}], {xr, yr, xl, yl, lines, dark, fs}) — жижиг график (дэлгэц, цонхонд)
function gplot(c, x, y, w, h, S, o = {}) {
  const fs = o.fs || 14, l = o.l ?? fs * 3, b = o.b ?? fs * 1.8, t = o.t ?? 6, r = o.r ?? 10, pw = w - l - r, ph = h - t - b, dk = !!o.dark;
  let [xa, xb] = o.xr || [0, 1], [ya, yb] = o.yr || [0, 1];
  if (!(xb > xa)) xb = xa + 1; if (!(yb > ya)) yb = ya + 1;
  const X0 = x + l, Y0 = y + t, sx = (v) => X0 + (v - xa) / (xb - xa) * pw, sy = (v) => Y0 + ph - (v - ya) / (yb - ya) * ph;
  c.save(); c.fillStyle = dk ? "#07111f" : "#ffffff"; c.fillRect(X0, Y0, pw, ph);
  c.lineWidth = 1; c.strokeStyle = dk ? "#1c2a44" : "#e2e8f0"; c.font = F(fs, 600);
  c.textAlign = "right"; c.textBaseline = "middle";
  for (const v of ticks(ya, yb, o.ny || 4)) { const yy = sy(v); c.beginPath(); c.moveTo(X0, yy); c.lineTo(X0 + pw, yy); c.stroke(); c.fillStyle = dk ? "#8a9ab5" : "#475569"; c.fillText(String(v), X0 - 5, yy); }
  c.textAlign = "center"; c.textBaseline = "top";
  for (const v of ticks(xa, xb, o.nx || 6)) { const xx = sx(v); c.beginPath(); c.moveTo(xx, Y0); c.lineTo(xx, Y0 + ph); c.stroke(); c.fillStyle = dk ? "#8a9ab5" : "#475569"; c.fillText(String(v), xx, Y0 + ph + 3); }
  c.strokeStyle = dk ? "#33415a" : "#94a3b8"; c.strokeRect(X0, Y0, pw, ph);
  c.beginPath(); c.rect(X0, Y0, pw, ph); c.clip();
  for (const s of S) {
    if (!s.pts || s.pts.length < 1) continue; c.strokeStyle = c.fillStyle = s.c || "#2563eb"; c.lineWidth = s.w || 2; c.lineJoin = "round"; c.setLineDash(s.dash || []);
    if (s.dots) for (const p of s.pts) { c.beginPath(); c.arc(sx(p[0]), sy(p[1]), s.dots, 0, TAU); c.fill(); }
    else { c.beginPath(); s.pts.forEach((p, i) => (i ? c.lineTo(sx(p[0]), sy(p[1])) : c.moveTo(sx(p[0]), sy(p[1])))); c.stroke(); }
  }
  c.setLineDash([]);
  for (const ln of o.lines || []) { c.strokeStyle = ln.c || "#e11d48"; c.lineWidth = 1.5; c.setLineDash([6, 5]); c.beginPath(); if (ln.y != null) { c.moveTo(X0, sy(ln.y)); c.lineTo(X0 + pw, sy(ln.y)); } else { c.moveTo(sx(ln.x), Y0); c.lineTo(sx(ln.x), Y0 + ph); } c.stroke(); c.setLineDash([]);
    if (ln.n) txt(c, ln.n, ln.y != null ? X0 + pw - 4 : sx(ln.x) + 4, ln.y != null ? sy(ln.y) - 3 : Y0 + 4, { f: F(fs * 0.85, 700), c: ln.c || "#e11d48", a: ln.y != null ? "right" : "left", b: ln.y != null ? "bottom" : "top" }); }
  c.restore();
  if (o.yl) txt(c, o.yl, X0 + 6, Y0 + 4, { f: F(fs * 0.9, 700), c: dk ? "#9fb0cc" : "#334155", b: "top", halo: dk ? "#07111f" : "#ffffff" });
  if (o.xl) txt(c, o.xl, X0 + pw - 4, Y0 + ph - 4, { f: F(fs * 0.9, 700), c: dk ? "#9fb0cc" : "#334155", a: "right", b: "bottom", halo: dk ? "#07111f" : "#ffffff" });
  return { sx, sy, X0, Y0, pw, ph };
}

// Утасны нарийн (босоо) дэлгэц: загвар хажуугаараа тайрагдахгүйн тулд камерыг холдуулна; том мэдээллийн цонхыг анхнаасаа нээхгүй
const NARROW = () => window.innerWidth < 700;
const fitV = (pos, target) => { const k = NARROW() ? 1.15 : 1; return { pos: pos.map((v, i) => target[i] + (v - target[i]) * k), target }; };

const E = {}, A = {};

/* ======================= earth.inner — Дэлхийн дотоод бүтэц, P ба S долгион ======================= */
E.inner = (X) => {
  const T = X.T, RE = 6371, RC = 3480, RI = 1221;
  // Хурдны загвар (PREM-ийн ойролцоо): [дээд гүн, доод гүн, Vp дээд, Vp доод, Vs дээд, Vs доод] — км, км/с
  const VL = [[0, 35, 5.8, 6.8, 3.2, 3.9], [35, 220, 8.05, 8.3, 4.45, 4.5], [220, 410, 8.6, 8.9, 4.6, 4.77], [410, 660, 9.13, 10.2, 4.93, 5.6], [660, 771, 10.75, 11.07, 5.95, 6.24],
    [771, 2741, 11.07, 13.68, 6.24, 7.27], [2741, 2891, 13.68, 13.72, 7.27, 7.26], [2891, 5150, 8.06, 10.36, 0, 0], [5150, 6371, 11.03, 11.26, 3.5, 3.67]];
  const VB = VL.map((l) => RE - l[1]);
  const layAt = (r) => { for (let i = 0; i < VL.length; i++) if (r >= VB[i]) return i; return VL.length - 1; };
  const vAt = (i, r, S) => { const l = VL[i], f = (RE - r - l[0]) / (l[1] - l[0]); return S ? l[4] + (l[5] - l[4]) * f : l[2] + (l[3] - l[2]) * f; };
  const gAt = (i, S) => { const l = VL[i]; return -((S ? l[5] - l[4] : l[3] - l[2]) / (l[1] - l[0])); };
  const vDepth = (d, S) => { const r = RE - clamp(d, 0, RE - 0.5); return vAt(layAt(r), r, S); };
  // Давхаргын шинж (гүнээр): температур °C, даралт ГПа, нягт г/см³
  const TT = [[0, 15], [35, 500], [100, 1300], [350, 1450], [410, 1550], [660, 1650], [2700, 2500], [2891, 3800], [5150, 5200], [6371, 5400]];
  const PP = [[0, 0], [35, 1], [100, 3.2], [410, 13.4], [660, 23.8], [1000, 38.6], [2000, 88.8], [2891, 135.8], [4000, 245], [5150, 328.9], [6371, 363.9]];
  const RH = [[0, 2.7], [35, 2.9], [35, 3.35], [220, 3.43], [410, 3.54], [410, 3.72], [660, 3.99], [660, 4.38], [2891, 5.56], [2891, 9.9], [5150, 12.17], [5150, 12.76], [6371, 13.09]];
  const LYR = [[35, "Царцдас", "хатуу; эх газарт 30–70 км, далайн доор 5–10 км"], [100, "Литосферийн манти", "хатуу — царцдастай хамт литосфер (хавтан)"], [350, "Астеносфер", "хагас хайлмал, уян хатан — хавтан дээгүүр нь гулсана"],
    [660, "Дээд манти", "хатуу, перидотит; 410–660 км — шилжилтийн бүс"], [2891, "Доод манти", "хатуу, маш удаан урсдаг (конвекц)"], [5150, "Гадаад цөм", "ШИНГЭН төмөр–никель; соронзон орон үүсгэнэ"], [6371, "Дотоод цөм", "хатуу төмөр–никель (асар их даралт)"]];
  const layerOf = (d) => LYR.find((l) => d <= l[0]) || LYR[LYR.length - 1];

  /* ---- цацрагийн мөр: dd/ds = (∇u − (∇u·d)d)/u, u = 1/v; давхаргын зааг дээр Снеллийн хууль ---- */
  const hyp = (a, b) => Math.sqrt(a * a + b * b); // Math.hypot-оос хэд дахин хурдан
  function trace(h, sinI, S) {
    const ds = 24; let px = 0, py = RE - h, dx = sinI, dy = -Math.sqrt(Math.max(0, 1 - sinI * sinI)), Tt = 0, rmin = RE, refl = false, li = layAt(py), n = 0;
    const pts = [px, py], ts = [0];
    const acc = (x, y, ddx, ddy) => { const rr0 = hyp(x, y); if (rr0 < 1e-6) return [0, 0]; const vv = vAt(li, rr0, S), gu = -gAt(li, S) / (vv * vv), u = 1 / vv, nx = x / rr0, ny = y / rr0, gn = gu * (ddx * nx + ddy * ny); return [(gu * nx - gn * ddx) / u, (gu * ny - gn * ddy) / u]; };
    for (let it = 0; it < 2400; it++) {
      const r = hyp(px, py), v = vAt(li, r, S); if (v <= 0) return { stop: true, pts, ts, T: Tt, rmin };
      const [ax, ay] = acc(px, py, dx, dy), mx = px + dx * ds / 2, my = py + dy * ds / 2; let mdx = dx + ax * ds / 2, mdy = dy + ay * ds / 2, q = hyp(mdx, mdy); mdx /= q; mdy /= q;
      const [bx, by] = acc(mx, my, mdx, mdy); let nx = px + mdx * ds, ny = py + mdy * ds, ndx = dx + bx * ds, ndy = dy + by * ds; q = hyp(ndx, ndy); ndx /= q; ndy /= q;
      const nr = hyp(nx, ny), top = li === 0 ? RE : VB[li - 1], bot = VB[li];
      if (nr >= top || nr < bot) {
        const up = nr >= top, R = up ? top : bot, ex = nx - px, ey = ny - py, a2 = ex * ex + ey * ey, b2 = 2 * (px * ex + py * ey), c2 = px * px + py * py - R * R, disc = Math.max(0, b2 * b2 - 4 * a2 * c2);
        const tt = clamp(up ? (-b2 + Math.sqrt(disc)) / (2 * a2) : (-b2 - Math.sqrt(disc)) / (2 * a2), 0, 1);
        px += ex * tt; py += ey * tt; Tt += Math.sqrt(a2) * tt / v; dx = mdx; dy = mdy; pts.push(px, py); ts.push(Tt); rmin = Math.min(rmin, hyp(px, py));
        if (up && li === 0) return { pts, ts, T: Tt, D: Math.abs(Math.atan2(px, py)) * R2D, rmin, refl };
        const nl = up ? li - 1 : li + 1; if (nl >= VL.length) return null;
        const v1 = vAt(li, R, S), v2 = vAt(nl, R, S), ux = px / R, uy = py / R, dn = dx * ux + dy * uy, tx = dx - dn * ux, ty = dy - dn * uy, si = hyp(tx, ty);
        if (v2 <= 0) return { stop: true, pts, ts, T: Tt, rmin };
        const st = si * v2 / v1;
        if (st >= 1) { dx -= 2 * dn * ux; dy -= 2 * dn * uy; refl = true; px += dx * 0.02; py += dy * 0.02; continue; }
        const ct = Math.sqrt(1 - st * st), sg = dn < 0 ? -1 : 1, k = si > 1e-12 ? st / si : 0; dx = sg * ct * ux + tx * k; dy = sg * ct * uy + ty * k; li = nl; px += dx * 0.02; py += dy * 0.02; continue;
      }
      Tt += ds / ((v + vAt(li, nr, S)) / 2); px = nx; py = ny; dx = ndx; dy = ndy; if (nr < rmin) rmin = nr;
      if (++n % 2 === 0) { pts.push(px, py); ts.push(Tt); }
    }
    return null;
  }
  const NF = 170, DISP = 6; // тооцооны цацраг (төрөл бүрт), харуулах — 6 тутмын нэг
  function fan(h, S) {
    const r0 = RE - h, v0 = vAt(layAt(r0), r0, S), pmax = r0 / v0, out = [];
    for (let k = 0; k <= NF; k++) { const p = pmax * k / (NF + 0.5), R = trace(h, p * v0 / r0, S); if (!R) continue;
      R.cls = R.stop ? "stop" : R.rmin < RI + 2 ? "IC" : R.rmin < RC + 2 ? "OC" : "M"; R.k = k; out.push(R); }
    return out;
  }
  function arrivals(rays, D) {
    const out = [];
    for (let k = 0; k + 1 < rays.length; k++) { const a = rays[k], b = rays[k + 1]; if (a.cls === "stop" || a.cls !== b.cls || a.k + 1 !== b.k) continue;
      const lo = Math.min(a.D, b.D), hi = Math.max(a.D, b.D); if (D < lo - 1e-6 || D > hi + 1e-6 || hi - lo > 15) continue;
      const f = Math.abs(b.D - a.D) > 1e-9 ? (D - a.D) / (b.D - a.D) : 0, w = a.cls === "M" ? 1 : a.cls === "OC" ? (a.refl || b.refl ? 0.15 : 0.8) : D < 143 ? 0.18 : 0.5;
      out.push({ t: a.T + (b.T - a.T) * f, w, cls: a.cls }); }
    out.sort((p, q) => p.t - q.t); return out;
  }

  /* ---- 3D: зүсэлттэй бөмбөрцөг ---- */
  const RG = 3.0, K = RG / RE, GX = -2.1, GY = 3.62, GZ = -0.5;
  X.add(X.cyl(1.15, 1.3, 0.22, "#3f3f46", { m: 0.3, r: 0.4 }), GX, 0, GZ);
  X.add(X.cyl(0.16, 0.3, GY - RG - 0.12, "#a16207", { m: 0.7, r: 0.3 }), GX, 0.22, GZ);
  const G = X.add(new T.Group(), GX, GY, GZ); G.rotation.y = -0.32;
  { const rg = new T.Group(); rg.rotation.y = Math.PI / 2; G.add(rg); const ring = new T.Mesh(new T.TorusGeometry(RG + 0.1, 0.05, 8, 72, Math.PI), X.mat("#b45309", { m: 0.75, r: 0.3 })); ring.rotation.z = -Math.PI / 2; rg.add(ring); }
  const etex = ctex(X, earthCanvas());
  const hemi = new T.Mesh(new T.SphereGeometry(RG, 64, 40, Math.PI, Math.PI), own(X, "#ffffff", { map: etex, r: 0.75 })); G.add(hemi);
  X.tag(hemi, "Дэлхийн гадаргуу — загварыг голоор нь зүсэж дотоод давхаргыг харуулсан (масштаб 1 дм ≈ 2 100 км)");
  // зүсэлтийн хавтгай (давхаргууд масштабаар)
  const [dcv, dc] = cnv(1024, 1024), dtex = ctex(X, dcv);
  { const c = dc, C0 = 512, RP = 508, rp = (d) => RP * (RE - d) / RE;
    c.clearRect(0, 0, 1024, 1024);
    const disc = (d, fill) => { c.fillStyle = fill; c.beginPath(); c.arc(C0, C0, d, 0, TAU); c.fill(); };
    disc(RP, "#6b4a2f"); disc(Math.min(rp(35), RP - 4), "#b9794a"); disc(Math.min(rp(100), RP - 9), "#e99a62");
    { const g = c.createRadialGradient(C0, C0, rp(660), C0, C0, rp(350)); g.addColorStop(0, "#f6bd8f"); g.addColorStop(1, "#f2ab78"); disc(rp(350), g); }
    { const g = c.createRadialGradient(C0, C0, rp(2891), C0, C0, rp(660)); g.addColorStop(0, "#ef9a5c"); g.addColorStop(1, "#f8cca5"); disc(rp(660), g); }
    { const g = c.createRadialGradient(C0, C0, rp(5150), C0, C0, rp(2891)); g.addColorStop(0, "#fbbf24"); g.addColorStop(1, "#fde58a"); disc(rp(2891), g); }
    c.strokeStyle = "rgba(180,110,10,.28)"; c.lineWidth = 3; for (let i = 0; i < 9; i++) { const rr0 = lerp(rp(5150), rp(2891), (i + 0.5) / 9); c.beginPath(); c.arc(C0, C0, rr0, i * 0.7, i * 0.7 + 2.2); c.stroke(); c.beginPath(); c.arc(C0, C0, rr0, i * 0.7 + 3.4, i * 0.7 + 4.9); c.stroke(); }
    { const g = c.createRadialGradient(C0 - 30, C0 - 30, 10, C0, C0, rp(5150)); g.addColorStop(0, "#ffffff"); g.addColorStop(1, "#fff0b3"); disc(rp(5150), g); }
    c.strokeStyle = "rgba(160,120,30,.35)"; c.lineWidth = 2; for (let i = 0; i < 7; i++) { const a = i * TAU / 7; c.beginPath(); c.moveTo(C0, C0); c.lineTo(C0 + Math.cos(a) * rp(5150) * 0.95, C0 + Math.sin(a) * rp(5150) * 0.95); c.stroke(); }
    c.lineWidth = 3; c.strokeStyle = "rgba(60,30,10,.55)"; [660, 2891, 5150].forEach((d) => { c.beginPath(); c.arc(C0, C0, rp(d), 0, TAU); c.stroke(); });
    c.setLineDash([10, 8]); c.lineWidth = 2; c.strokeStyle = "rgba(60,30,10,.4)"; c.beginPath(); c.moveTo(C0 - RP, C0); c.lineTo(C0, C0); c.stroke(); c.setLineDash([]);
    for (let d = 1000; d < RE; d += 1000) { const x = C0 - rp(d); c.lineWidth = 3; c.strokeStyle = "rgba(40,20,5,.7)"; c.beginPath(); c.moveTo(x, C0 - 9); c.lineTo(x, C0 + 9); c.stroke(); txt(c, d / 1000 + "", x, C0 + 13, { f: F(19, 800), a: "center", b: "top", c: "#3b2412" }); }
    txt(c, "гүн, мян. км", C0 - RP * 0.5, C0 + 38, { f: F(17, 700), a: "center", b: "top", c: "#3b2412" });
    dtex.needsUpdate = true; }
  const discM = basic(X, { map: dtex });
  const disc = new T.Mesh(new T.CircleGeometry(RG * 0.998, 128), discM); disc.position.z = 0.004; G.add(disc);
  X.tag(disc, "Дэлхийн зүсэлт: царцдас, манти, гадаад цөм (шингэн), дотоод цөм (хатуу) — бодит масштабаар");
  // голомт, станц, датчик
  const focus = new T.Mesh(new T.OctahedronGeometry(0.11, 0), own(X, "#dc2626", { e: "#ef4444", ei: 1.4 })); G.add(focus); X.tag(focus, "Газар хөдлөлтийн голомт (гипоцентр)");
  const STD = [15, 30, 45, 60, 75, 90, 105, 120, 135, 150, 165, 180];
  const stM = own(X, "#1f2937", { m: 0.4, r: 0.4 }), stGeo = new T.ConeGeometry(0.075, 0.2, 10);
  const stations = STD.map((D, i) => {
    const mk = (sgn) => { const m = new T.Mesh(stGeo, stM), a = D * D2R; m.position.set(sgn * (RG + 0.1) * Math.sin(a), (RG + 0.1) * Math.cos(a), 0.03); m.rotation.z = -sgn * a + Math.PI; G.add(m);
      X.tag(m, `Сейсмийн станц: Δ = ${D}° (${sp3(D * 111.19)} км) — товшиж сонгоно`, () => { X.setParam("st", D); onSt(); }); return m; };
    const R0 = mk(1); if (D < 180) mk(-1); return R0; });
  const selRing = new T.Mesh(new T.TorusGeometry(0.17, 0.03, 8, 28), basic(X, { c: "#16a34a" })); G.add(selRing);
  const probe = new T.Group(); G.add(probe);
  { const p1 = new T.Mesh(new T.TorusGeometry(0.1, 0.028, 8, 24), basic(X, { c: "#0f172a" })); probe.add(p1); const p2 = new T.Mesh(new T.SphereGeometry(0.045, 12, 8), basic(X, { c: "#22d3ee" })); probe.add(p2); p1.position.z = p2.position.z = 0.03; }
  X.tag(probe, "Гүний датчик — «Гүн» гулсуураар шилжүүлнэ");
  // сүүдрийн бүсийн нум (хоёр талд)
  const shR = new T.Group(), shL = new T.Group(); shL.scale.x = -1; G.add(shR, shL);
  const shPM = basic(X, { c: "#2563eb", op: 0.85 }), shSM = basic(X, { c: "#7c3aed", op: 0.85 });
  let arcs = [];
  // цацрагийн шугам, долгионы фронт
  const rays = { P: [], S: [] }, rayMat = { P: lineM(X, "#1d4ed8", 0.9), S: lineM(X, "#6d28d9", 0.95) };
  const gR = { P: new T.Group(), S: new T.Group() }, gL = { P: new T.Group(), S: new T.Group() }; gL.P.scale.x = gL.S.scale.x = -1;
  G.add(gR.P, gR.S, gL.P, gL.S);
  const MAXD = 40, dotGeo = new T.SphereGeometry(0.05, 8, 6), m4 = new T.Matrix4();
  const dots = { P: new T.InstancedMesh(dotGeo, basic(X, { c: "#2563eb" }), MAXD * 2), S: new T.InstancedMesh(dotGeo, basic(X, { c: "#7c3aed" }), MAXD * 2) };
  G.add(dots.P, dots.S); dots.P.frustumCulled = dots.S.frustumCulled = false;
  // сейсмограф
  const seis = X.device({ w: 4.6, h: 3.0, d: 1.0, color: "#e2e8f0", screen: { w: 4.25, h: 2.15, y: 1.78, px: 720, bg: "#07111f" }, label: "СЕЙСМОГРАФ", labelY: 0.34, knobs: [[-1.9, 0.34], [1.9, 0.34]] });
  X.add(seis.g, 5.35, 0, -0.7, -0.32); X.tag(seis.g, "Сейсмограф — сонгосон станцын бичлэг (босоо бүрэлдэхүүн)");
  const ovZ = X.overlay({ title: "Литосфер (томруулсан, 0–200 км)", w: 250, h: 190, hidden: true });

  /* ---- шошго ---- */
  const anc = (x, y, z = 0.05) => { const o = new T.Object3D(); o.position.set(x, y, z); G.add(o); return o; };
  X.label("Царцдас", anc(-RG * 0.69, RG * 0.75)); X.label("Манти", anc(-RG * 0.52, -RG * 0.6)); X.label("Гадаад цөм (шингэн)", anc(RG * 0.05, -RG * 0.4));
  X.label("Дотоод цөм (хатуу)", anc(0, -0.2));
  const lFoc = X.label("Голомт", focus), lProbe = X.label("", anc(0, 0.12, 0.05), { cls: "hot" });
  const lP = X.label("", anc(RG * 1.02, RG * 1.04)), lS = X.label("", anc(-RG * 1.02, RG * 1.04));
  STD.forEach((D, i) => { if (D % 30) return; const a = D * D2R; X.label(D + "°", anc((RG + 0.42) * Math.sin(a), (RG + 0.42) * Math.cos(a) - 0.12)); });
  const lShP = X.label("", anc(0, 0)), lShS = X.label("", anc(0, 0));
  X.label("Сейсмограф", [5.35, 3.35, -0.7]);

  /* ---- төлөв ---- */
  let fanP = [], fanS = [], ST = [], t = 0, run = false, done = false, recs = new Map(), dirtyFan = 0, seisDirty = true, trace0 = null, shadow = null;
  const TEND = 1800, g10 = gate(10), g12 = gate(12);
  const speed = () => (X.p.fast ? 120 : 30);
  function build() {
    const h = clamp(+X.p.depth || 0, 0, 700);
    fanP = fan(h, false); fanS = fan(h, true);
    // станцын ирэлт
    ST = STD.map((D, i) => { const aP = arrivals(fanP, D), aS = arrivals(fanS, D), r = rng(i * 97 + Math.round(h) * 7 + 3);
      const p = aP[0] || null, s = aS[0] || null, tL = D * 111.19 / 3.9;
      return { D, tP: p ? p.t : null, wP: p ? Math.max(...aP.filter((q) => q.t < p.t + 60).map((q) => q.w)) : 0, tS: s ? s.t : null, tL: tL < TEND ? tL : null, nP: gauss(r) * 1.6, nS: gauss(r) * 2.2 }; });
    // сүүдрийн хил
    const mP = Math.max(...fanP.filter((r) => r.cls === "M").map((r) => r.D)), oc = fanP.filter((r) => r.cls === "OC" && !r.refl).map((r) => r.D), ic = fanP.filter((r) => r.cls === "IC").map((r) => r.D);
    const mS = Math.max(...fanS.filter((r) => r.cls === "M").map((r) => r.D));
    shadow = { p1: mP, p2: oc.length ? Math.min(...oc) : 143, ic: ic.length ? Math.min(...ic) : 125, s1: mS };
    // шугам
    for (const W of ["P", "S"]) {
      for (const o of rays[W]) { gR[W].remove(o.lr); gL[W].remove(o.ll); o.geo.dispose(); }
      rays[W] = [];
      const src = W === "P" ? fanP : fanS;
      src.forEach((R, j) => { if (j % DISP !== 2 && !(R.cls === "M" && R.D === (W === "P" ? mP : mS))) return; if (rays[W].length >= MAXD) return;
        const n = R.ts.length, pos = new Float32Array(n * 3); for (let q = 0; q < n; q++) { pos[q * 3] = R.pts[q * 2] * K; pos[q * 3 + 1] = R.pts[q * 2 + 1] * K; pos[q * 3 + 2] = 0.012; }
        const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.BufferAttribute(pos, 3));
        const lr = new T.Line(geo, rayMat[W]), ll = new T.Line(geo, rayMat[W]); lr.frustumCulled = ll.frustumCulled = false; gR[W].add(lr); gL[W].add(ll);
        rays[W].push({ geo, lr, ll, ts: R.ts, pts: R.pts, n }); });
    }
    // сүүдрийн нум
    for (const a of arcs) { shR.remove(a.r); shL.remove(a.l); a.r.geometry.dispose(); }
    arcs = [];
    const mkArc = (d1, d2, rad, m) => { const geo = new T.TorusGeometry(rad, 0.055, 6, 48, (d2 - d1) * D2R), r = new T.Mesh(geo, m), l = new T.Mesh(geo, m); r.rotation.z = l.rotation.z = (90 - d2) * D2R; r.position.z = l.position.z = 0.02; shR.add(r); shL.add(l); arcs.push({ r, l }); };
    mkArc(shadow.p1, shadow.p2, RG + 0.06, shPM); mkArc(shadow.s1, 180, RG + 0.2, shSM);
    const mid = (d, rr0) => [rr0 * Math.sin(d * D2R), rr0 * Math.cos(d * D2R)];
    const [ax, ay] = mid((shadow.p1 + shadow.p2) / 2, RG + 0.45); lShP.obj.position.set(-ax, ay, 0.05); const [bx, by] = mid(162, RG + 0.75); lShS.obj.position.set(-bx, by - 0.25, 0.05);
    focus.position.set(0, (RE - h) * K, 0.04);
    trace0 = null; seisDirty = true; showAll();
  }
  function showAll() {
    const w = X.p.wave, sh = !!X.p.shadow;
    gR.P.visible = w !== "S"; gL.P.visible = w === "P"; gR.S.visible = w === "S"; gL.S.visible = w !== "P";
    lP.set(w === "S" ? "S долгион" : "P долгион"); lS.set(w === "P" ? "P долгион" : "S долгион");
    shR.visible = shL.visible = sh; lShP.show(sh); lShS.show(sh);
    if (shadow) { lShP.set(`P-ийн сүүдэр ${Math.round(shadow.p1)}°–${Math.round(shadow.p2)}°`); lShS.set(`S-ийн сүүдэр > ${Math.round(shadow.s1)}°`); }
    arcs.forEach((a, i) => { a.r.visible = a.l.visible = true; });
    upd();
  }
  // цаг t-д харгалзах шугамын урт, фронтын цэг
  function upd() {
    for (const W of ["P", "S"]) {
      const list = rays[W], dm = dots[W]; let c = 0;
      list.forEach((o) => { let lo = 0, hi = o.n - 1; if (t >= o.ts[hi]) lo = hi; else { while (hi - lo > 1) { const m = (lo + hi) >> 1; if (o.ts[m] <= t) lo = m; else hi = m; } }
        o.geo.setDrawRange(0, t <= 0 ? 0 : lo + 2 > o.n ? o.n : lo + 2);
        const live = t > 0 && t < o.ts[o.n - 1] && (run || t < TEND);
        let x = 0, y = 0; if (live) { const f = (t - o.ts[lo]) / Math.max(1e-6, o.ts[lo + 1] - o.ts[lo]); x = lerp(o.pts[lo * 2], o.pts[lo * 2 + 2], f) * K; y = lerp(o.pts[lo * 2 + 1], o.pts[lo * 2 + 3], f) * K; }
        for (const sgn of [1, -1]) { const vis = live && (sgn > 0 ? (W === "P" ? gR.P.visible : gR.S.visible) : (W === "P" ? gL.P.visible : gL.S.visible));
          if (vis) { m4.makeScale(1, 1, 1); m4.setPosition(sgn * x, y, 0.03); } else m4.makeScale(0, 0, 0); dm.setMatrixAt(c++, m4); } });
      for (; c < MAXD * 2; c++) { m4.makeScale(0, 0, 0); dm.setMatrixAt(c, m4); }
      dm.instanceMatrix.needsUpdate = true;
    }
  }
  // сонгосон станцын синтетик сейсмограмм (720 цэг, 0–30 мин)
  function mkTrace() {
    const s = ST.find((q) => q.D === +X.p.st) || ST[3], N = 720, a = new Float32Array(N), r = rng(s.D * 13 + 5), gF = 1 / (0.7 + s.D / 50);
    const wav = (tau, t0, amp, per, dec) => { const u = tau - t0; return u < 0 ? 0 : amp * (1 - Math.exp(-u / 3)) * Math.exp(-u / dec) * Math.sin(TAU * u / per); };
    for (let i = 0; i < N; i++) { const tau = i * TEND / N; let v = gauss(r) * 0.035;
      if (s.tP != null) v += wav(tau, s.tP, 0.5 * s.wP * gF + 0.05, 11, 70); if (s.tS != null) v += wav(tau, s.tS, 0.85 * gF, 17, 120); if (s.tL != null) v += wav(tau, s.tL, 1.1 * gF, 34, 230); a[i] = v; }
    return { s, a };
  }
  function drawSeis() {
    if (!trace0 || trace0.s.D !== +X.p.st) trace0 = mkTrace();
    const { s, a } = trace0;
    seis.scr.set((c, W, H) => {
      txt(c, `Станц Δ = ${s.D}° (${sp3(s.D * 111.19)} км)`, 14, 22, { f: F(24, 800), c: "#e2e8f0" }); txt(c, `t = ${mmss(t)}`, W - 14, 22, { f: F(24, 800), c: "#7dd3fc", a: "right" });
      const x0 = 14, x1 = W - 14, yc = H * 0.54, amp = H * 0.25, sx = (tau) => x0 + (x1 - x0) * tau / TEND;
      c.strokeStyle = "#1e2b45"; c.lineWidth = 1; for (let m = 0; m <= 30; m += 5) { const x = sx(m * 60); c.beginPath(); c.moveTo(x, 44); c.lineTo(x, H - 30); c.stroke(); txt(c, m + "", x, H - 16, { f: F(17, 600), c: "#8a9ab5", a: "center" }); }
      txt(c, "мин", x1, H - 16, { f: F(15, 600), c: "#8a9ab5", a: "right" });
      const N = a.length, upto = Math.min(N, Math.floor(t / TEND * N));
      c.strokeStyle = "#a7f3d0"; c.lineWidth = 1.6; c.beginPath(); for (let i = 0; i < upto; i++) { const x = sx(i * TEND / N), y = yc - clamp(a[i], -1.6, 1.6) * amp; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
      const mark = (tt, lab, col, row) => { if (tt == null || t < tt) return; const x = sx(tt); c.strokeStyle = col; c.setLineDash([6, 5]); c.lineWidth = 2; c.beginPath(); c.moveTo(x, 48); c.lineTo(x, H - 34); c.stroke(); c.setLineDash([]); const rt = x > W * 0.78; txt(c, lab, x + (rt ? -5 : 4), 56 + row * 24, { f: F(19, 800), c: col, halo: "#07111f", a: rt ? "right" : "left" }); };
      mark(s.tP, `P ${mmss(s.tP)}${s.wP < 0.3 ? " (сул)" : ""}`, "#60a5fa", 0); mark(s.tS, `S ${mmss(s.tS)}`, "#c4b5fd", 1); mark(s.tL, "L (гадаргын)", "#86efac", 2);
      if (t >= TEND - 1 || (done && !run)) { if (s.tS == null) txt(c, "S долгион ирээгүй!", x1, H * 0.86, { f: F(21, 800), c: "#c4b5fd", a: "right" }); if (s.tP == null) txt(c, "P долгион ирээгүй!", x1, H * 0.86 - 26, { f: F(21, 800), c: "#fbbf24", a: "right" }); }
    });
  }
  function drawZoom() {
    const c = ovZ.ctx, W = ovZ.W, H = ovZ.H, d = +X.p.probe, top = 14, ZK = 200, sy = (km) => top + (H - top - 6) * km / ZK;
    c.clearRect(0, 0, W, H); c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, H);
    const half = W / 2;
    // эх газар (зүүн), далай (баруун)
    c.fillStyle = "#f2ab78"; c.fillRect(0, sy(100), W, H); c.fillStyle = "#e99a62"; c.fillRect(0, sy(0), W, sy(100) - sy(0));
    c.fillStyle = "#f6bd8f"; c.fillRect(0, sy(100), W, sy(ZK) - sy(100));
    for (let x = 6; x < W; x += 14) { c.strokeStyle = "rgba(150,70,20,.25)"; c.beginPath(); c.moveTo(x, sy(112)); c.quadraticCurveTo(x + 6, sy(150), x - 2, sy(196)); c.stroke(); }
    c.fillStyle = "#9b6b46"; c.beginPath(); c.moveTo(0, sy(-6)); c.lineTo(half - 18, sy(-6)); c.lineTo(half + 10, sy(4)); c.lineTo(W, sy(4)); c.lineTo(W, sy(11)); c.lineTo(half + 6, sy(11)); c.lineTo(half - 20, sy(35)); c.lineTo(36, sy(38)); c.lineTo(20, sy(60)); c.lineTo(4, sy(38)); c.lineTo(0, sy(38)); c.closePath(); c.fill();
    c.fillStyle = "#3b82f6"; c.fillRect(half + 10, sy(0), W - half - 10, sy(4) - sy(0) + 1);
    c.setLineDash([5, 4]); c.strokeStyle = "#7c2d12"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, sy(100)); c.lineTo(half, sy(100)); c.lineTo(W, sy(75)); c.stroke(); c.setLineDash([]);
    txt(c, "Эх газрын царцдас 35 км", 14, sy(16), { f: F(10, 700), c: "#fff" }); txt(c, "уулын үндэс", 40, sy(50), { f: F(9.5, 700), c: "#7c2d12" });
    txt(c, "Далайн царцдас (базальт) 7 км", W - 4, sy(40), { f: F(9.5, 700), c: "#1e3a8a", a: "right" });
    txt(c, "Литосфер (хатуу)", W - 4, sy(62), { f: F(11, 700), c: "#7c2d12", a: "right" }); txt(c, "Астеносфер (хагас хайлмал)", W - 4, sy(150), { f: F(11, 700), c: "#7c2d12", a: "right" });
    [50, 100, 150].forEach((km) => txt(c, km + " км", 2, sy(km) - 6, { f: F(9, 700), c: "#475569" }));
    if (d <= ZK) { c.strokeStyle = "#0891b2"; c.lineWidth = 2; c.beginPath(); c.moveTo(0, sy(d)); c.lineTo(W, sy(d)); c.stroke(); txt(c, `датчик ${Math.round(d)} км`, half + 34, sy(d) + (d < 30 ? 9 : -7), { f: F(10.5, 800), c: "#0e7490", a: "center", halo: "#fff", hw: 3 }); }
  }
  function onProbe() {
    const d = clamp(+X.p.probe, 0, RE); probe.position.set(-(RE - d) * K, 0, 0);
    lProbe.obj.position.set(-(RE - d) * K, 0.42, 0.05); lProbe.set(`${sp3(d)} км · ${Math.round(interp(TT, d))} °C`);
    ovZ.show(d <= 400); if (d <= 400) drawZoom();
  }
  function onSt() {
    const D = +X.p.st, a = D * D2R; selRing.position.set((RG + 0.1) * Math.sin(a), (RG + 0.1) * Math.cos(a), 0.035); selRing.rotation.z = -a; seisDirty = true; trace0 = null;
  }
  /* ---- график ---- */
  const GR = {
    tt: { x: "Төв өнцгийн зай Δ, °", y: "Ирэх хугацаа, мин", type: "scatter", xr: [0, 180], yr: [0, 30], series: [{ n: "P", c: "#2563eb" }, { n: "S", c: "#7c3aed" }], lines: [] },
    T: { x: "Гүн, км", y: "Температур, °C", type: "line", xr: [0, 6371], yr: [0, 6000], series: [{ n: "Температур", c: "#dc2626" }], lines: [{ x: 2891, n: "цөм", c: "#a16207" }] },
    P: { x: "Гүн, км", y: "Даралт, ГПа", type: "line", xr: [0, 6371], yr: [0, 400], series: [{ n: "Даралт", c: "#7c3aed" }], lines: [{ x: 2891, n: "цөм", c: "#a16207" }] },
    rho: { x: "Гүн, км", y: "Нягт, г/см³", type: "line", xr: [0, 6371], yr: [0, 14], series: [{ n: "Нягт", c: "#0f766e" }], lines: [{ x: 2891, n: "цөм", c: "#a16207" }] },
    v: { x: "Гүн, км", y: "Хурд, км/с", type: "line", xr: [0, 6371], yr: [0, 14], series: [{ n: "Vp", c: "#2563eb" }, { n: "Vs", c: "#7c3aed" }], lines: [{ x: 2891, n: "цөм", c: "#a16207" }] },
  };
  function chart() {
    const g = X.p.graph || "tt"; X.chartCfg(Object.assign({}, GR[g]));
    if (g === "tt") { const a = [], b = []; for (const [D, r] of recs) { if (r.tP != null) a.push([D, +(r.tP / 60).toFixed(2)]); if (r.tS != null) b.push([D, +(r.tS / 60).toFixed(2)]); } a.sort((p, q) => p[0] - q[0]); b.sort((p, q) => p[0] - q[0]); X.plotSet(0, a); X.plotSet(1, b); return; }
    const pts = [], pts2 = [];
    for (let d = 0; d <= RE; d += d < 700 ? 10 : 30) {
      const dd = Math.min(d, RE);
      if (g === "T") pts.push([dd, Math.round(interp(TT, dd))]); else if (g === "P") pts.push([dd, +interp(PP, dd).toFixed(1)]); else if (g === "rho") { pts.push([dd, +interp(RH, dd).toFixed(2)]); }
      else { pts.push([dd, +vDepth(dd, false).toFixed(2)]); pts2.push([dd, +vDepth(dd, true).toFixed(2)]); }
      for (const j of [35, 410, 660, 2891, 5150]) if (d < j && d + (d < 700 ? 10 : 30) > j) { // үсрэлтийг тодорхой харуулна
        if (g === "rho") { pts.push([j, +interp(RH, j - 0.01).toFixed(2)], [j, +interp(RH, j + 0.01).toFixed(2)]); }
        if (g === "v") { pts.push([j, +vDepth(j - 0.01, false).toFixed(2)], [j, +vDepth(j + 0.01, false).toFixed(2)]); pts2.push([j, +vDepth(j - 0.01, true).toFixed(2)], [j, +vDepth(j + 0.01, true).toFixed(2)]); } }
    }
    X.plotSet(0, pts); if (g === "v") X.plotSet(1, pts2);
  }
  function record(s, quiet) {
    const r = { tP: s.tP != null ? s.tP + s.nP : null, tS: s.tS != null ? s.tS + s.nS : null, wP: s.wP };
    if (recs.has(s.D)) { if (!quiet) X.note(`Δ = ${s.D}° станцыг аль хэдийн бүртгэсэн`); return false; }
    recs.set(s.D, r);
    const note = r.tP == null ? "P ба S ирээгүй — сүүдрийн бүс" : r.tS == null ? (s.wP < 0.3 ? "S ирээгүй; P маш сул" : "S ирээгүй") : "P ба S ирсэн";
    X.row([`${s.D}°`, r.tP != null ? mmss(r.tP) : "—", r.tS != null ? mmss(r.tS) : "—", r.tP != null && r.tS != null ? ((r.tS - r.tP) / 60).toFixed(1) : "—", note]);
    return true;
  }
  function conclude() {
    if (recs.size < 4) return;
    const D = [...recs.keys()].sort((a, b) => a - b), withS = D.filter((d) => recs.get(d).tS != null), noS = D.filter((d) => recs.get(d).tS == null), noP = D.filter((d) => recs.get(d).tP == null), weakP = D.filter((d) => recs.get(d).tP != null && recs.get(d).wP < 0.3);
    if (!withS.length || !noS.length) { X.result("Ойрын (Δ < 100°) ба алсын (Δ > 105°) станцуудыг хоёуланг нь бүртгэж харьцуулаарай."); return; }
    X.step(3); X.step(4);
    X.result(`S долгион <b>${Math.max(...withS)}°</b> хүртэлх станцад ирсэн, харин <b>${Math.min(...noS.filter((d) => d > Math.max(...withS)).concat([180]))}°</b>-аас цааш ирээгүй (загварт S-ийн сүүдэр ≈ ${Math.round(shadow.s1)}°-аас эхэлнэ). S (хөндлөн) долгион зөвхөн хатуу биетээр дамждаг тул <b>гадаад цөм шингэн</b> гэж дүгнэнэ.`
      + (noP.length ? ` P долгион ${noP.join("°, ")}°-д бүртгэгдээгүй${weakP.length ? `, ${weakP.join("°, ")}°-д маш сул` : ""} — цөмийн хил дээр хурд 13.7 → 8.1 км/с болж огцом хугардаг тул <b>P-ийн сүүдрийн бүс</b> (загварт ≈${Math.round(shadow.p1)}°–${Math.round(shadow.p2)}°; сурах бичигт 104°–140°) үүснэ. Сүүдрийн бүсэд ирэх сул P нь дотоод цөмөөр дамжиж хугарсан долгион — үүгээр И. Леманн 1936 онд дотоод цөмийг нээсэн.` : " Δ = 105–135° станцуудыг бүртгэж P-ийн сүүдрийн бүсийг шалгаарай."));
  }
  function quake() {
    if (run) { t = TEND; run = false; done = true; X.act("quake", { n: "Газар хөдлүүлэх", icon: "play", on: false }); seisDirty = true; upd(); return; }
    t = 0; run = true; done = false; X.step(1); X.act("quake", { n: "Дуусгах (шууд)", icon: "stop", on: true }); seisDirty = true;
  }

  return {
    title: "Дэлхийн дотоод бүтэц — газар хөдлөлтийн P ба S долгионоор судлах",
    goal: "Газар хөдлөлтийн P ба S долгион Дэлхийн гүнээр хэрхэн тархаж, хугарч, «сүүдрийн бүс» үүсгэдгийг загвараар ажиглах; станцуудын бичлэгээс гадаад цөм шингэн, дотоод цөм хатуу болохыг дүгнэх; гүний датчикаар давхарга бүрийн температур, даралт, нягтыг судлах.",
    kit: ["Дэлхийн зүсэлттэй загвар (давхаргууд бодит масштабаар, 1 дм ≈ 2 100 км)", "Дэлхий даяарх 12 сейсмийн станц (Δ = 15°…180°)", "Сейсмограф (босоо бүрэлдэхүүн, 0–30 мин)", "Гүний датчик (T, P, ρ, Vp, Vs)", "Литосферийн томруулсан зүсэлт"],
    theory: "<p><b>P (дагуу, шахалт–сунгалтын)</b> долгион хатуу, шингэн, хийгээр дамжина — хамгийн хурдан (царцдаст ≈6, мантид 8–13.7 км/с). <b>S (хөндлөн)</b> долгион <b>зөвхөн хатуу</b> биетээр дамжина (≈3.2–7.3 км/с) — шингэн хэлбэрээ хадгалдаггүй тул түүгээр хөндлөн долгион дамжихгүй.</p>"
      + "<p>Хурд өөрчлөгдөх хилд долгион хугарна: <b>sin α₁ / v₁ = sin α₂ / v₂</b> (Снеллийн хууль). Бөмбөрцөг давхаргат Дэлхийд цацраг бүрийн <b>p = r·sin α / v</b> тогтмол хадгалагдана; гүн рүү хурд нэмэгдэх тул цацраг гадаргуу руу муруйж буцна.</p>"
      + "<p><b>Сүүдрийн бүс:</b> S долгион шингэн гадаад цөмөөр дамждаггүй тул голомтоос ≈104°-аас цааш шууд S долгион ирдэггүй. P долгион цөмийн хил дээр 13.7 → 8.1 км/с болж огцом хугарч төв рүү тахийдаг тул ≈104°–140°-д шууд P долгион ирдэггүй — <b>P-ийн сүүдрийн бүс</b>.</p>"
      + "<p><b>Загварын хязгаар:</b> энэ загвар хялбарчилсан хурдны хуваарилалтаар цацрагийн мөрийг тооцдог тул сүүдрийн хил P-д ≈95°–144°, S-д ≈100° гарна — сурах бичгийн 104°–140°-аас бага зэрэг зөрнө. Бодит Дэлхийд цөмийн хилийг тойрч «дифракцлагдсан» сул долгион 100°-аас цааш ч бүртгэгддэг тул ажиглалтын хил 104° орчим байдаг. Загварт зөвхөн шууд P, S ба цөмөөр нэвтэрсэн P долгионыг тооцсон; ойсон (PP, SS) болон цөмд P болж хувирсан (SKS) долгионыг оруулаагүй.</p>"
      + "<p>1936 онд Инге Леманн сүүдрийн бүсэд ирдэг сул P долгионоор <b>дотоод цөм</b>ийг нээсэн; түүнийг хатуу болохыг хожим баталсан.</p>"
      + "<p><b>Давхаргууд:</b> царцдас 0–35 км (далайн доор 5–10 км; Мохоровичичийн хил) · литосфер 0–100 км · астеносфер 100–350 км · манти 35–2 891 км (Гутенбергийн хил) · гадаад цөм 2 891–5 150 км · дотоод цөм 5 150–6 371 км. Төвд T ≈ 5 400 °C, P ≈ 364 ГПа, ρ ≈ 13 г/см³. Дэлхийн дундаж нягт 5.5 г/см³ — гадаргын чулуулгаас (2.7) хоёр дахин их тул гүнд хүнд төмөр байх ёстой.</p>"
      + "<p>Монголд 1905 онд Цэцэрлэгийн (M 8.0), Булнайн (M 8.3), 1957 онд Говь-Алтайн (M 8.1) хүчтэй газар хөдлөлт болсон.</p>",
    safety: "Газар хөдлөлтийн үед: <b>бөхийж суугаад, бат бөх ширээн доор орж толгой, хүзүүгээ халхлан, чичирхийлэл зогстол ширээний хөлөөс барина</b>. Цонх, шилэн эд зүйл, өндөр тавиураас холд. Шат, цахилгаан шат бүү ашигла. Чичирхийлэл зогссоны дараа багшийн зааврын дагуу задгай талбай руу гарна. Загварт нэгж, хэмжээ нь сургалтын зориулалттай ойролцоо утга.",
    steps: ["Гүний датчикийг төв рүү шилжүүлж давхарга бүрийн температур, даралт, нягтыг уншина", "«Газар хөдлүүлэх» товчоор P ба S долгионы тархалтыг ажиглана", "Станцыг сонгож (эсвэл товшиж) сейсмограммаас P, S ирсэн хугацааг бүртгэнэ", "Δ ба ирэх хугацааны графикийг (хугацааны муруй) байгуулна", "S долгион ирээгүй станцуудаас гадаад цөм шингэн болохыг дүгнэнэ", "Голомтын гүнийг өөрчилж, сүүдрийн бүс хадгалагдаж байгааг шалгана"],
    params: [
      { k: "depth", n: "Голомтын гүн", u: "км", min: 0, max: 700, step: 10, v: 30 },
      { k: "st", n: "Сейсмограф дахь станц", opts: STD.map((D) => [D, `Δ = ${D}° (${sp3(D * 111.19)} км)`]), v: 60 },
      { k: "wave", n: "Харуулах долгион", opts: [["PS", "P — баруун тал, S — зүүн тал"], ["P", "Зөвхөн P (хоёр тал)"], ["S", "Зөвхөн S (хоёр тал)"]], v: "PS" },
      { k: "probe", n: "Гүний датчик", u: "км", min: 0, max: 6371, step: 1, v: 2891 },
      { k: "graph", n: "График", opts: [["tt", "Хугацааны муруй (бүртгэлээс)"], ["T", "Температур — гүн"], ["P", "Даралт — гүн"], ["rho", "Нягт — гүн"], ["v", "P, S долгионы хурд — гүн"]], v: "tt" },
      { k: "shadow", n: "Сүүдрийн бүсийг харуулах", bool: true, v: false },
      { k: "fast", n: "Хурдан горим (1 с = 2 мин)", bool: true, v: true },
    ],
    actions: [{ k: "quake", n: "Газар хөдлүүлэх", icon: "play", pri: true }, { k: "rec", n: "Станцыг бүртгэх", icon: "rec" }, { k: "all", n: "Бүх станцыг бүртгэх", icon: "zap" }],
    chart: GR.tt,
    cols: ["Станц Δ", "P ирсэн, мин:с", "S ирсэн, мин:с", "S − P, мин", "Тайлбар"],
    view: fitV([1.3, 5.3, 14.6], [1.3, 2.9, -0.4]),
    reset() { t = 0; run = false; done = false; recs = new Map(); X.clearRows(); X.result(null); build(); onSt(); onProbe(); chart(); X.act("quake", { n: "Газар хөдлүүлэх", icon: "play", on: false }); seisDirty = true; },
    onParam(k) {
      if (k === "depth") { dirtyFan = 0.35; X.step(5);
        // өмнөх гүнд бүртгэсэн ирэх хугацаа шинэ гүнд тохирохгүй — хүснэгтийг холихгүйн тулд бүртгэлийг шинээр эхлүүлнэ
        if (recs.size) { recs = new Map(); X.clearRows(); X.result(null); if (X.p.graph === "tt") chart(); X.note("Голомтын гүн өөрчлөгдлөө — станцуудыг шинэ гүнд дахин бүртгэнэ үү"); } }
      else if (k === "st") { onSt(); X.step(2); }
      else if (k === "wave" || k === "shadow") showAll();
      else if (k === "probe") { onProbe(); X.step(0); }
      else if (k === "graph") { chart(); if (X.p.graph !== "tt") X.step(0); }
    },
    onAction(k) {
      if (k === "quake") quake();
      else if (k === "rec") {
        if (!run && !done) { X.note("Эхлээд «Газар хөдлүүлэх» товчийг дарна уу", true); return; }
        const s = ST.find((q) => q.D === +X.p.st); if (!s) return;
        const need = s.tS ?? 1560;
        if (run && t < need + 5) { X.note(`Δ = ${s.D}° станцад долгион бүрэн ирээгүй байна — хүлээнэ үү (t = ${mmss(t)})`); return; }
        if (record(s)) { X.step(2); if (X.p.graph === "tt") chart(); conclude(); }
      }
      else if (k === "all") {
        if (!done) { t = TEND; run = false; done = true; X.act("quake", { n: "Газар хөдлүүлэх", icon: "play", on: false }); X.step(1); upd(); seisDirty = true; }
        let n = 0; for (const s of ST) if (record(s, true)) n++;
        if (!n) X.note("Бүх станц бүртгэгдсэн байна"); X.step(2); X.setParam("graph", "tt"); chart(); conclude();
      }
    },
    tick(dt) {
      if (dirtyFan > 0) { dirtyFan -= dt; if (dirtyFan <= 0) { build(); chart(); } }
      if (run) { t = Math.min(TEND, t + dt * speed()); if (t >= TEND) { run = false; done = true; X.act("quake", { n: "Газар хөдлүүлэх", icon: "play", on: false }); X.step(1); X.sync(); } upd(); seisDirty = true; }
      focus.rotation.y += dt * 1.5;
      selRing.scale.setScalar(1 + 0.12 * Math.sin(performance.now() / 260));
      if (seisDirty && g10(dt)) { seisDirty = false; drawSeis(); }
    },
    read() {
      const d = clamp(+X.p.probe, 0, RE), ly = layerOf(d);
      return [["Датчик: гүн", sp3(d), "км"], ["Давхарга", ly[1]], ["Температур", sp3(interp(TT, d)), "°C"], ["Даралт", interp(PP, d).toFixed(1), "ГПа"], ["Нягт", interp(RH, d).toFixed(2), "г/см³"],
        ["Vp / Vs", `${vDepth(d, false).toFixed(1)} / ${vDepth(d, true).toFixed(1)}`, "км/с"], ["Хугацаа", mmss(t), "мин:с"]];
    },
    busy: () => run,
    snap: () => ({ t: Math.round(t), r: run, d: done, rc: [...recs].map(([D, r]) => [D, r.tP == null ? null : +r.tP.toFixed(1), r.tS == null ? null : +r.tS.toFixed(1), +r.wP.toFixed(2)]) }),
    load(s) { if (!s) return; if (dirtyFan > 0) { dirtyFan = 0; build(); } t = s.t || 0; run = !!s.r; done = !!s.d; recs = new Map((s.rc || []).map(([D, a, b, w]) => [D, { tP: a, tS: b, wP: w }]));
      X.act("quake", run ? { n: "Дуусгах (шууд)", icon: "stop", on: true } : { n: "Газар хөдлүүлэх", icon: "play", on: false }); upd(); onSt(); onProbe(); chart(); seisDirty = true; },
    dispose() { for (const W of ["P", "S"]) for (const o of rays[W]) o.geo.dispose(); for (const a of arcs) a.r.geometry.dispose(); stGeo.dispose(); dotGeo.dispose(); },
  };
};

/* ======================= earth.wcycle — усны эргэлт ======================= */
E.wcycle = (X) => {
  const T = X.T, X0 = -7.6, X1 = 2.6, Z0 = -2.7, Z1 = 2.7, W = X1 - X0, D = Z1 - Z0, NX = 68, NZ = 36, YS = 0.9, YL = 1.0;
  const RELIEF = { plain: [0.3, "Тэгш тал"], hills: [0.65, "Толгодтой"], mount: [1.0, "Өндөр уулс"] };
  const RIV = [[1.15, -0.55], [0.55, -0.05], [-0.4, 0.3], [-1.6, 0.4], [-2.6, 0.75], [-3.5, 0.95], [-4.6, 1.05]];
  const segD = (x, z) => { let m = 1e9; for (let i = 0; i + 1 < RIV.length; i++) { const [ax, az] = RIV[i], [bx, bz] = RIV[i + 1], ex = bx - ax, ez = bz - az, t = clamp(((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez), 0, 1), dx = x - ax - ex * t, dz = z - az - ez * t; m = Math.min(m, dx * dx + dz * dz); } return Math.sqrt(m); };
  const relief = () => (RELIEF[X.p.relief] || RELIEF.hills)[0];
  function hFn(x, z, m) {
    const base = lerp(0.3, 1.12, sstep(-5.4, -3.5, x)), land = sstep(-3.8, -2.6, x);
    const M = m * (2.35 * Math.exp(-((x - 1.35) ** 2 / 1.9 + (z + 0.75) ** 2 / 2.1)) + 1.35 * Math.exp(-((x - 2.0) ** 2 / 1.1 + (z - 1.55) ** 2 / 1.2)) + 0.75 * Math.exp(-((x + 0.5) ** 2 / 0.9 + (z + 2.0) ** 2 / 0.7)));
    const lk = Math.exp(-((x + 1.6) ** 2 / 0.7 + (z - 0.4) ** 2 / 0.45)), nz = 0.05 * Math.sin(1.7 * x + 0.4) * Math.cos(1.3 * z + 0.8) * (1 - lk);
    const rv = x > -4.7 ? 0.15 * Math.exp(-(segD(x, z) ** 2) / 0.03) : 0;
    return base + M * land + nz * land - 0.34 * lk - rv;
  }
  const HG = new Float32Array((NX + 1) * (NZ + 1));
  const hAt = (x, z) => { const fx = clamp((x - X0) / W * NX, 0, NX - 1e-4), fz = clamp((z - Z0) / D * NZ, 0, NZ - 1e-4), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * (NX + 1) + i;
    return (HG[k] * (1 - u) + HG[k + 1] * u) * (1 - v) + (HG[k + NX + 1] * (1 - u) + HG[k + NX + 2] * u) * v; };

  /* ---- 3D: ландшафтын загвар ---- */
  X.add(X.box(W + 0.2, 0.1, D + 0.2, "#5b4636", { r: 0.8 }), (X0 + X1) / 2, 0, 0);
  const tg = new T.PlaneGeometry(W, D, NX, NZ); tg.rotateX(-Math.PI / 2); tg.translate((X0 + X1) / 2, 0, 0);
  const tpos = tg.attributes.position, tcol = new T.BufferAttribute(new Float32Array(tpos.count * 3), 3); tg.setAttribute("color", tcol);
  const terr = new T.Mesh(tg, own(X, "#ffffff", { vc: true, r: 0.92 })); X.add(terr, 0, 0.1, 0); terr.position.set(0, 0, 0);
  X.tag(terr, "Ландшафтын загвар: далай, эрэг, нуур, гол, ой, уулс (босоо масштаб 1 дм ≈ 1 км)");
  // урд талын зүсэлт (хөрс, гүний ус)
  const [scv, sc] = cnv(1024, 512), stex = ctex(X, scv), HMAX = 3.8;
  const sg = new T.PlaneGeometry(W, 1, NX, 1); sg.translate((X0 + X1) / 2, 0.5, Z1);
  const skirt = new T.Mesh(sg, own(X, "#ffffff", { map: stex, r: 0.9 })); X.add(skirt, 0, 0, 0); skirt.position.set(0, 0, 0);
  X.tag(skirt, "Зүсэлт: хөрс, нэвчилтийн бүс, гүний усны давхарга (уст үе), суурь чулуулаг");
  const sideM = own(X, "#7a5b40", { r: 0.95, side: 1 });
  const mkSide = (n, fx) => { const geo = new T.PlaneGeometry(n === "x" ? D : W, 1, n === "x" ? NZ : NX, 1); const m = new T.Mesh(geo, sideM); X.add(m, 0, 0, 0); m.position.set(0, 0, 0); return { m, geo, fx }; };
  const sideL = mkSide("x"), sideR = mkSide("x"), sideB = mkSide("z");
  const seaM = own(X, "#1d6fb8", { op: 0.72, r: 0.12, m: 0.1 });
  const sea = X.add(X.box(-3.25 - X0, YS - 0.1, D - 0.02, seaM), (X0 - 3.25) / 2, 0.1, 0); X.tag(sea, "Далай — ууршилтын гол эх үүсвэр (дэлхийн усны 97%)");
  const lake = new T.Mesh(new T.CircleGeometry(1, 40), own(X, "#3b8fd6", { op: 0.85, r: 0.1, m: 0.1 })); lake.rotation.x = -Math.PI / 2; lake.scale.set(0.8, 0.6, 1); X.add(lake, -1.6, YL, 0.4); lake.scale.set(0.8, 0.6, 1);
  X.tag(lake, "Нуур — цэнгэг ус, гол ба гүний уснаас тэжээгдэнэ");
  // гол (урсах текстур)
  const [rcv, rc] = cnv(64, 256); { rc.fillStyle = "#3b9be0"; rc.fillRect(0, 0, 64, 256); rc.fillStyle = "rgba(255,255,255,.55)"; for (let i = 0; i < 9; i++) { rr(rc, 8 + (i % 3) * 16, i * 29, 12, 14, 6); rc.fill(); } }
  const rtex = ctex(X, rcv, true); rtex.repeat.set(1, 10);
  const RP = []; for (let i = 0; i + 1 < RIV.length; i++) { const [ax, az] = RIV[i], [bx, bz] = RIV[i + 1], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.12); for (let k = 0; k < n; k++) RP.push([lerp(ax, bx, k / n), lerp(az, bz, k / n)]); } RP.push(RIV[RIV.length - 1]);
  const rg = new T.BufferGeometry(), rpos = new Float32Array(RP.length * 6), ruv = new Float32Array(RP.length * 4), ridx = [];
  RP.forEach((p, i) => { ruv[i * 4] = 0; ruv[i * 4 + 1] = i / (RP.length - 1); ruv[i * 4 + 2] = 1; ruv[i * 4 + 3] = i / (RP.length - 1); if (i + 1 < RP.length) { const a = i * 2; ridx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } });
  rg.setAttribute("position", new T.BufferAttribute(rpos, 3)); rg.setAttribute("uv", new T.BufferAttribute(ruv, 2)); rg.setIndex(ridx);
  const riverM = own(X, "#ffffff", { map: rtex, r: 0.2, op: 0.95 }); riverM.side = T.DoubleSide;
  const river = new T.Mesh(rg, riverM); X.add(river, 0, 0, 0); X.tag(river, "Гол — гадаргын урсац нуур, далай руу ус зөөнө");
  // мод (instanced)
  const NT = 70, trunkG = new T.CylinderGeometry(0.035, 0.045, 0.16, 6), crownG = new T.ConeGeometry(0.17, 0.48, 7);
  const trunks = new T.InstancedMesh(trunkG, X.mat("#6b4423"), NT), crowns = new T.InstancedMesh(crownG, own(X, "#2f7d32", { flat: true }), NT);
  X.g.add(trunks, crowns); X.tag(crowns, "Ой — ургамал хөрсний усыг авч навчаараа ууршуулна (транспираци)");
  const TP = []; { const r = rng(42); let guard = 0; while (TP.length < NT && guard++ < 6000) { const x = lerp(-3.0, 1.9, r()), z = lerp(-2.4, 2.4, r()); if (segD(x, z) < 0.3 || Math.hypot((x + 1.6) / 0.95, (z - 0.4) / 0.78) < 1) continue; TP.push([x, z, 0.8 + r() * 0.5, r() * 6]); } }
  // нар, үүл
  const sun = X.add(X.sphere(0.75, own(X, "#fff3b0", { e: "#ffc933", ei: 2.2 }), { seg: 24 }), -6.2, 8.6, -3.6);
  const sunGlow = X.add(new T.Mesh(new T.SphereGeometry(1.15, 18, 12), basic(X, { c: "#ffd34d", op: 0.25, add: true })), -6.2, 8.6, -3.6);
  X.tag(sun, "Нар — усны эргэлтийн энергийн эх үүсвэр");
  const cloudG = new T.SphereGeometry(1, 14, 10), CL = [], cW = X.col("#ffffff"), cGr = X.col("#7b8794");
  for (let i = 0; i < 4; i++) { const g = new T.Group(), m = own(X, "#ffffff", { op: 0.92, r: 0.95 }); [[0, 0, 0, 0.55], [0.5, 0.05, 0.1, 0.45], [-0.5, -0.02, -0.05, 0.42], [0.2, 0.3, -0.1, 0.42], [-0.2, 0.25, 0.15, 0.38], [0.85, -0.05, -0.1, 0.32]].forEach(([x, y, z, s]) => { const b = new T.Mesh(cloudG, m); b.position.set(x, y, z); b.scale.set(s * 1.25, s * 0.85, s); g.add(b); });
    X.g.add(g); CL.push({ g, m, x: lerp(X0 + 0.5, X1 - 0.3, i / 4 + 0.07), z: [-1.5, 0.9, -0.3, 1.9][i], ph: i * 1.7, rain: 0 }); X.tag(g.children[0], "Үүл — усны уур хөрөхөд конденсацлагдаж үүссэн жижиг дусал, мөсөн талст"); }
  // бөөмс: уур (далай/нуур), транспираци, бороо, цас
  const m4 = new T.Matrix4(), NV = 140, NTR = 70, NR = 260;
  const vapG = new T.SphereGeometry(0.04, 6, 5), dropG = new T.BoxGeometry(0.014, 0.17, 0.014), flakeG = new T.OctahedronGeometry(0.035, 0);
  const vapI = new T.InstancedMesh(vapG, basic(X, { c: "#e0f2fe", op: 0.75 }), NV), trI = new T.InstancedMesh(vapG, basic(X, { c: "#bbf7d0", op: 0.8 }), NTR);
  const rainI = new T.InstancedMesh(dropG, basic(X, { c: "#60a5fa", op: 0.85 }), NR), snowI = new T.InstancedMesh(flakeG, basic(X, { c: "#ffffff" }), NR);
  [vapI, trI, rainI, snowI].forEach((m) => { m.frustumCulled = false; X.g.add(m); });
  const VP = Array.from({ length: NV }, () => ({ x: 0, y: -1, z: 0, v: 0, ph: 0 })), TRP = Array.from({ length: NTR }, () => ({ x: 0, y: -1, z: 0, v: 0, ph: 0 })), RPt = Array.from({ length: NR }, () => ({ x: 0, y: -1, z: 0, c: 0 }));
  // нэвчилт, гүний усны сум (урд зүсэлт дээр)
  const [acv, ac] = cnv(128, 128); { ac.clearRect(0, 0, 128, 128); arrow(ac, 64, 14, 64, 110, "#1d4ed8", 9, 34); }
  const [gcv, gcx] = cnv(128, 64); { gcx.clearRect(0, 0, 128, 64); arrow(gcx, 112, 32, 16, 32, "#1e40af", 8, 30); }
  const atex = ctex(X, acv, true), gtex = ctex(X, gcv, true); atex.repeat.set(5, 1); gtex.repeat.set(6, 1);
  const infM = basic(X, { map: atex, op: 0.9 }), gwM = basic(X, { map: gtex, op: 0.9 });
  const infP = new T.Mesh(new T.PlaneGeometry(2.6, 0.42), infM), gwP = new T.Mesh(new T.PlaneGeometry(4.8, 0.2), gwM); X.add(infP, -1.3, 0, Z1 + 0.012); X.add(gwP, -1.6, 0, Z1 + 0.012);
  infP.renderOrder = gwP.renderOrder = 4;
  // террариум
  const TX = 5.7, TZ = 0.35;
  X.add(X.rbox(2.8, 0.12, 2.4, 0.04, "#a77b4f", { r: 0.6 }), TX, 0, TZ);
  const jar = X.lathe([[0, 0], [0.9, 0], [0.95, 0.08], [0.95, 2.1], [0.85, 2.36], [0.62, 2.46], [0.62, 2.6], [0.66, 2.62]], X.glass(), { seg: 40 }); X.add(jar, TX, 0.12, TZ); jar.renderOrder = 2;
  X.tag(jar, "Битүү шилэн сав (террариум) — ус гадагшаа гарахгүй, дотроо эргэлдэнэ");
  X.add(X.cyl(0.68, 0.68, 0.16, "#8b5a2b", { r: 0.7 }), TX, 2.7, TZ);
  [[0.955, 0.2], [0.955, 2.12], [0.63, 2.66]].forEach(([r, y]) => { const ring = new T.Mesh(new T.TorusGeometry(r, 0.018, 6, 48), own(X, "#cfe8f3", { op: 0.55, r: 0.1 })); ring.rotation.x = Math.PI / 2; X.add(ring, TX, y, TZ); ring.rotation.x = Math.PI / 2; });
  X.add(X.cyl(0.88, 0.88, 0.16, "#9ca3af", { r: 0.9 }), TX, 0.16, TZ); X.add(X.cyl(0.88, 0.88, 0.05, "#1f2937", { r: 0.9 }), TX, 0.32, TZ); X.add(X.cyl(0.88, 0.88, 0.34, "#5b3a22", { r: 0.95 }), TX, 0.37, TZ);
  const dish = X.add(X.cyl(0.24, 0.22, 0.05, "#2b7bd0", { r: 0.1 }), TX + 0.35, 0.71, TZ + 0.3); X.tag(dish, "Жижиг усан сан");
  [[-0.35, 0.1, 1], [0.1, -0.35, 0.8], [-0.1, 0.45, 0.7]].forEach(([dx, dz, s], i) => { X.add(X.cyl(0.03, 0.03, 0.3 * s, "#4d7c0f"), TX + dx, 0.71, TZ + dz); const l = X.add(X.sphere(0.2 * s, own(X, i % 2 ? "#3f8f2f" : "#4caf50", { flat: true }), { seg: 10 }), TX + dx, 0.71 + 0.36 * s, TZ + dz); l.scale.y = 1.3; });
  const moss = X.add(X.sphere(0.3, own(X, "#6aa84f", { flat: true }), { seg: 10 }), TX + 0.45, 0.68, TZ - 0.3); moss.scale.y = 0.3;
  const NDR = 120, drG = new T.SphereGeometry(0.034, 6, 5), drI = new T.InstancedMesh(drG, own(X, "#f0f9ff", { op: 0.95, r: 0.05, e: "#bae6fd", ei: 0.35 }), NDR); drI.frustumCulled = false; X.g.add(drI);
  const DRP = []; { const r = rng(7); for (let i = 0; i < NDR; i++) { const a = r() * TAU, y = lerp(1.35, 2.25, Math.sqrt(r())); DRP.push([a, y, 0.7 + r() * 0.6, r()]); } }
  const SLD = [0, 1, 2, 3, 4, 5].map((i) => ({ a: i * 1.05 + 0.3, y: 2.1 - i * 0.2 }));
  // ширээний чийдэн
  X.add(X.cyl(0.42, 0.48, 0.1, "#334155", { m: 0.4 }), 7.35, 0, -1.0);
  X.add(X.tube([[7.35, 0.1, -1.0], [7.4, 2.0, -1.0], [7.1, 3.5, -0.6], [6.6, 3.9, -0.25]], 0.05, "#475569", { r: 0.4 }));
  const head = new T.Group(); X.add(head, 6.55, 3.85, -0.2); head.rotation.z = 0.75;
  head.add(new T.Mesh(new T.ConeGeometry(0.42, 0.6, 20, 1, true), own(X, "#16a34a", { side: 1, r: 0.5 })));
  const bulbM = own(X, "#fefce8", { e: "#fde68a", ei: 0 }), bulb = new T.Mesh(new T.SphereGeometry(0.16, 14, 10), bulbM); bulb.position.y = -0.18; head.add(bulb);
  const beam = new T.Mesh(new T.ConeGeometry(1.1, 2.6, 24, 1, true), basic(X, { c: "#fff2a8", op: 0.12, add: true, side: 1 })); beam.position.y = -1.55; head.add(beam);
  X.tag(head, "Ширээний чийдэн — террариумд «нар»-ын үүрэг гүйцэтгэнэ");
  const meter = X.device({ w: 1.25, h: 0.62, d: 0.4, color: "#f1f5f9", screen: { w: 1.05, h: 0.38, y: 0.38, px: 220 } }); X.add(meter.g, TX + 0.05, 0.12, TZ + 1.25, 0);
  X.tag(meter.g, "Термо-гигрометр (террариум дотор)");
  /* ---- шошго ---- */
  const LB = [X.label("Ууршилт", [-5.9, 3.2, 0.4]), X.label("Транспираци", [-0.1, 2.85, 1.3]), X.label("Конденсаци (үүл)", [-3.3, 6.25, -1.0]), X.label("Хур тунадас", [1.0, 4.5, -0.6]),
    X.label("Гадаргын урсац", [-3.1, 1.5, 0.9]), X.label("Нэвчилт", [-1.3, 0, Z1 + 0.05]), X.label("Гүний ус", [-0.2, 0, Z1 + 0.05]), X.label("Далай", [-6.6, 1.15, 1.9]), X.label("Нуур", [-1.6, 1.35, 0.4])];
  const lTer = X.label("Террариум", [TX, 3.2, TZ]), lSnow = X.label("", [1.35, 3.9, -0.75], { cls: "hot" });

  /* ---- усны тэнцэл ---- */
  const es = (t) => 6.112 * Math.exp(17.62 * t / (243.12 + t));
  function budget() {
    const t = +X.p.T, rh = +X.p.rh / 100, veg = +X.p.veg / 100, m = relief(), oro = 1 + 0.6 * m;
    const Dv = (tt, r) => es(tt) * (1 - 0.92 * r) + 1.2, Eo = 1150 * Math.pow(Dv(t, rh) / Dv(15, 0.7), 0.6); // ≈450…3 500 мм/жил (бодит далай, нуурын хязгаарт)
    const P = 760 * Math.pow(es(t) / es(15), 0.6) * (0.25 + rh) / 0.95 * oro / 1.39;
    const PET = Math.max(40, 300 + 40 * t), phi = PET / Math.max(1, P), w = 1.4 + 1.8 * veg;
    const ET = P * clamp(1 + phi - Math.pow(1 + Math.pow(phi, w), 1 / w), 0, 1), Tr = ET * (0.1 + 0.65 * veg), Es = ET - Tr, Q = P - ET;
    const c = clamp((0.12 + 0.38 * m) * (1 - 0.55 * veg) + 0.45 * sstep(1, -8, t), 0.05, 0.9), Rs = Q * c, I = Q - Rs; // хөлдүү хөрсөнд ус бараг нэвчихгүй
    const tc = t - 6.5 * (0.25 + 0.9 * m), snow = sstep(2, -4, tc);
    return { t, rh, veg, m, Eo, P, PET, ET, Tr, Es, Q, Rs, I, snow, tc };
  }
  let B = budget(), dirtyGeo = true, dirtyCol = true, lampT = 0, Tj = 20, cond = 0, simT = 0;
  const pc = (v) => (B.P > 0 ? (100 * v / B.P) : 0);
  // бүхэл хувь [ET, урсац, нэвчилт] — нийлбэр нь яг 100 байхаар (тус тусад нь дугуйлбал 99 эсвэл 101 гарч болно)
  const pcs = () => { const e = Math.round(pc(B.ET)), r = Math.min(100 - e, Math.round(pc(B.Rs))); return [e, r, Math.max(0, 100 - e - r)]; };
  function rebuildGeo() {
    const m = relief();
    for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) HG[j * (NX + 1) + i] = hFn(X0 + W * i / NX, Z0 + D * j / NZ, m);
    for (let k = 0; k < tpos.count; k++) { const i = k % (NX + 1), j = (k / (NX + 1)) | 0; tpos.setY(k, HG[j * (NX + 1) + i]); }
    tpos.needsUpdate = true; tg.computeVertexNormals(); tg.computeBoundingSphere();
    // хажуу хана
    const sp = sg.attributes.position; for (let k = 0; k < sp.count; k++) { const i = k % (NX + 1), top = k <= NX; sp.setY(k, top ? HG[NZ * (NX + 1) + i] : 0.08); } sp.needsUpdate = true;
    const suv = sg.attributes.uv; for (let k = 0; k < sp.count; k++) suv.setY(k, sp.getY(k) / HMAX); suv.needsUpdate = true; sg.computeBoundingSphere();
    const side = (S, getH, axis, fixed, flip) => { const p = S.m.geometry.attributes.position, n = axis === "x" ? NZ : NX;
      for (let k = 0; k < p.count; k++) { const i = k % (n + 1), top = k <= n, u = i / n; if (axis === "x") { const z = flip ? lerp(Z1, Z0, u) : lerp(Z0, Z1, u); p.setXYZ(k, fixed, top ? getH(z) : 0.08, z); } else { const x = lerp(X1, X0, u); p.setXYZ(k, x, top ? getH(x) : 0.08, fixed); } }
      p.needsUpdate = true; S.m.geometry.computeVertexNormals(); S.m.geometry.computeBoundingSphere(); };
    side(sideL, (z) => HG[Math.round((z - Z0) / D * NZ) * (NX + 1)], "x", X0, false); side(sideR, (z) => HG[Math.round((z - Z0) / D * NZ) * (NX + 1) + NX], "x", X1, true); side(sideB, (x) => HG[Math.round((x - X0) / W * NX)], "z", Z0);
    // гол
    RP.forEach(([x, z], i) => { const k = i < RP.length - 1 ? i : i - 1, dx = RP[k + 1][0] - RP[k][0], dz = RP[k + 1][1] - RP[k][1], L0 = Math.hypot(dx, dz) || 1, nx = -dz / L0, nz = dx / L0, w2 = lerp(0.05, 0.13, i / RP.length);
      const y = Math.max(hAt(x, z) + 0.06, x < -4.2 ? YS + 0.01 : 0); rpos.set([x + nx * w2, y, z + nz * w2, x - nx * w2, y, z - nz * w2], i * 6); });
    rg.attributes.position.needsUpdate = true; rg.computeVertexNormals(); rg.computeBoundingSphere();
    // мод
    TP.forEach(([x, z, s, a], i) => { const y = hAt(x, z); m4.makeRotationY(a); m4.scale(new T.Vector3(s, s, s)); m4.setPosition(x, y + 0.08 * s, z); trunks.setMatrixAt(i, m4); m4.makeRotationY(a); m4.scale(new T.Vector3(s, s, s)); m4.setPosition(x, y + 0.38 * s, z); crowns.setMatrixAt(i, m4); });
    trunks.instanceMatrix.needsUpdate = crowns.instanceMatrix.needsUpdate = true;
    // зүсэлтийн текстур
    const c = sc; c.fillStyle = "#3a2a1c"; c.fillRect(0, 0, 1024, 512);
    const py = (y) => 512 - y / HMAX * 512;
    for (let px = 0; px < 1024; px += 2) { const x = X0 + W * px / 1024, h = hAt(x, Z1 - 0.01), wt = Math.min(h - 0.22, YS + 0.08 + 0.22 * Math.max(0, h - YS));
      c.fillStyle = "#6b7280"; c.fillRect(px, py(0.3), 2, py(0) - py(0.3)); // суурь чулуулаг
      if (wt > 0.3) { c.fillStyle = "#4f86c6"; c.fillRect(px, py(wt), 2, py(0.3) - py(wt)); }
      c.fillStyle = "#b08a5a"; c.fillRect(px, py(h - 0.12), 2, py(Math.max(0.3, wt)) - py(h - 0.12));
      c.fillStyle = x < -3.6 && h < YS ? "#c2a56d" : "#4a3322"; c.fillRect(px, py(h), 2, py(h - 0.12) - py(h) + 0.5); }
    { const r = rng(3); c.fillStyle = "rgba(255,255,255,.28)"; for (let i = 0; i < 500; i++) { const px = r() * 1024, y = lerp(0.32, 1.2, r()), x = X0 + W * px / 1024, h = hAt(x, Z1 - 0.01), wt = Math.min(h - 0.22, YS + 0.08 + 0.22 * Math.max(0, h - YS)); if (y < wt) c.fillRect(px, py(y), 3, 3); }
      c.fillStyle = "rgba(0,0,0,.18)"; for (let i = 0; i < 260; i++) { const px = r() * 1024, y = r() * 0.28; c.fillRect(px, py(y), 5, 3); } }
    stex.needsUpdate = true;
    // сумны байрлал
    const hF = hAt(-1.3, Z1 - 0.01), hG = hAt(-1.6, Z1 - 0.01); infP.position.y = Math.max(0.75, hF - 0.36); gwP.position.y = 0.48; void hG;
    LB[5].pos = [-1.3, infP.position.y + 0.32, Z1 + 0.05]; LB[6].pos = [0.9, 0.72, Z1 + 0.05];
    dirtyCol = true;
  }
  function recolor() {
    const t = +X.p.T, veg = +X.p.veg / 100, snowY = YS + Math.max(0, t) / 6.5 + 0.05;
    const C = (hex) => { const c = X.col(hex); return [c.r, c.g, c.b]; }, sand = C("#cdb27a"), wet = C("#7a6a4e"), bare = C("#a48a5c"), grass = C("#5c9a3c"), forest = C("#3f7a32"), rock = C("#857a6d"), snow = C("#f8fafc"), frozen = C("#c9d6c4");
    const lerp3 = (a, b, f) => [lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f)];
    for (let k = 0; k < tpos.count; k++) { const x = tpos.getX(k), z = tpos.getZ(k), y = tpos.getY(k); let c;
      if (y < YS - 0.05) c = wet; else if (y < YS + 0.12 && x < -3.0) c = sand;
      else { c = lerp3(bare, grass, clamp(veg * 1.3, 0, 1)); if (x > -3.1 && x < 2.0 && y < 2.4) c = lerp3(c, forest, veg * 0.6); c = lerp3(c, rock, sstep(1.9, 2.6, y));
        if (t < 0) c = lerp3(c, frozen, 0.65); c = lerp3(c, snow, sstep(snowY - 0.05, snowY + 0.15, y)); }
      tcol.setXYZ(k, c[0], c[1], c[2]); }
    tcol.needsUpdate = true;
    const n = Math.round(veg * NT); trunks.count = crowns.count = n;
    crowns.material.color.copy(X.col(t < 0 ? "#3b6e4a" : "#2f7d32"));
    lSnow.set(t < 0 ? "Цас — бүх газар" : `Цасан шугам ≈ ${(Math.max(0, t) / 6.5).toFixed(1)} км`); lSnow.obj = null; lSnow.pos = [1.35, Math.min(4.0, snowY + 0.6), -0.75];
    let hmax = 0; for (let k = 0; k < HG.length; k++) if (HG[k] > hmax) hmax = HG[k];
    lSnow.show(!!X.p.labels && (t < 0 || snowY < hmax - 0.1));
  }
  function chart() {
    X.bars([["Ууршилт", Math.round(B.Es), "#f59e0b"], ["Транспир", Math.round(B.Tr), "#16a34a"], ["Хур тун", Math.round(B.P), "#2563eb"], ["Урсац", Math.round(B.Rs), "#0891b2"], ["Нэвчилт", Math.round(B.I), "#7c3aed"]]);
  }
  function upd() { B = budget(); chart(); }
  const spawnVap = (p, fromLake) => { if (fromLake) { const a = Math.random() * TAU, r = Math.sqrt(Math.random()); p.x = -1.6 + Math.cos(a) * r * 0.7; p.z = 0.4 + Math.sin(a) * r * 0.5; p.y = YL + 0.02; } else { p.x = lerp(X0 + 0.25, -4.2, Math.random()); p.z = lerp(Z0 + 0.25, Z1 - 0.25, Math.random()); p.y = YS + 0.02; } p.v = 0.7 + Math.random() * 0.5; p.ph = Math.random() * 6; };
  const look = (k) => { if (k === "terr") X.view([TX - 1.0, 3.6, TZ + 6.2], [TX, 1.4, TZ]); else { const v = fitV([-0.6, 9.6, 16.6], [-0.4, 1.8, -0.2]); X.view(v.pos, v.target); } };

  return {
    title: "Усны эргэлт — ууршилт, үүлшил, хур тунадас, урсац, нэвчилт",
    goal: "Нарны илч, агаарын чийгшил, ургамлан бүрхэвч, гадаргын хэлбэр усны эргэлтийн үе шат бүрт хэрхэн нөлөөлдгийг ландшафтын загвараар ажиглаж, хуурай газрын усны тэнцлийг (хувиар) тооцоолох; битүү шилэн саванд ижил эргэлтийг жижиг хэмжээнд ажиглах.",
    kit: ["Ландшафтын загвар (далай, нуур, гол, ой, уулс) — урд талдаа зүсэлттэй", "Нарны загвар, үүл", "Битүү шилэн сав (террариум): хайрга, нүүрс, хөрс, ургамал, ус", "Ширээний чийдэн 60 Вт", "Термо-гигрометр"],
    theory: "<p><b>Усны эргэлт</b> — нарны энергиэр хөдөлдөг усны тасралтгүй шилжилт: <b>ууршилт</b> (далай, нуур, хөрснөөс) → ургамлын <b>транспираци</b> → уур дээшилж хөрөхөд <b>конденсаци</b> (үүл) → <b>хур тунадас</b> (бороо; 0 °C-ээс хүйтэн бол цас) → <b>гадаргын урсац</b> (гол) ба <b>нэвчилт</b> → <b>гүний ус</b> → далай, нуур.</p>"
      + "<p>Агаар 1 км өгсөхөд ≈6.5 °C хөрнө — тиймээс уулын оройд цас тогтоно. Ханасан уурын даралт E(t) = 6.11·e<sup>17.6·t/(243 + t)</sup> гПа — дулаан агаар их чийг агуулж, ууршилт хурдасна.</p>"
      + "<p><b>Усны тэнцэл</b> (хуурай газар, жилд): <b>P = ET + R + I</b> — хур тунадас = ууршилт ба транспираци + гадаргын урсац + нэвчилт. Ууршилтын хувийг Будыко–Фугийн тэгшитгэлээр: ET/P = 1 + φ − (1 + φ<sup>w</sup>)<sup>1/w</sup>, φ = PET/P (боломжит ууршилт / хур тунадас), w нь ургамал ихсэх тусам өснө.</p>"
      + "<p>Дэлхийн дунджаар хуурай газарт унасан хур тунадасны ≈60–65% нь буцаж ууршдаг, ≈35–40% нь гол, гүний усаар далайд очдог. Монгол орны ихэнх нутагт жилийн хур тунадас 200–400 мм, харин боломжит ууршилт (PET) үүнээс хэд дахин их тул гадаргын ус ховор, хуурай уур амьсгалтай.</p>",
    safety: "Чийдэнгийн бүрхүүл халуун байдаг — гараар бүү барь. Шилэн савыг болгоомжтой зөөнө. Цахилгаан утас усанд бүү хүргэ.",
    steps: ["Агаарын температур (нарны илч)-ыг өсгөж, далайн ууршилт хэрхэн өөрчлөгдөхийг ажиглана", "Агаарын чийгшлийг өөрчилж, үүл ба хур тунадасыг ажиглана", "Температурыг 0 °C-ээс доош болгож цас орох, уулын оройд цас тогтохыг ажиглана", "Ургамлан бүрхэвчийг 0% ба 100% болгож транспираци, урсац, нэвчилтийг харьцуулна", "Гадаргын хэлбэрийг (тал, толгод, уул) сольж урсацыг харьцуулна", "Террариумын чийдэнг асааж, шилэн дээр конденсаци үүсэхийг ажиглана", "Усны тэнцлийг хүснэгтэд бүртгэж, дүгнэлт гаргана"],
    params: [
      { k: "T", n: "Агаарын температур (нарны илч)", u: "°C", min: -10, max: 35, step: 1, v: 15 },
      { k: "rh", n: "Агаарын харьцангуй чийгшил", u: "%", min: 20, max: 95, step: 1, v: 65 },
      { k: "veg", n: "Ургамлан бүрхэвч (ой, өвс)", u: "%", min: 0, max: 100, step: 5, v: 60 },
      { k: "relief", n: "Гадаргын хэлбэр", opts: Object.entries(RELIEF).map(([k, v]) => [k, v[1]]), v: "hills" },
      { k: "lamp", n: "Террариумын чийдэн", bool: true, v: true },
      { k: "labels", n: "Үйл явцын шошго", bool: true, v: true },
    ],
    actions: [{ k: "rec", n: "Усны тэнцлийг бүртгэх", icon: "rec", pri: true }, { k: "terr", n: "Террариумыг ойроос харах", icon: "eye" }, { k: "land", n: "Ландшафт харах", icon: "eye" }],
    chart: { x: "Хуурай газрын усны тэнцэл (жилд)", y: "мм/жил", type: "line" },
    cols: ["T, °C", "RH, %", "Ургамал, %", "Гадаргуу", "P, мм/жил", "Ууршилт + транспир., %", "Урсац, %", "Нэвчилт, %"],
    view: fitV([-0.6, 9.6, 16.6], [-0.4, 1.8, -0.2]),
    reset() { dirtyGeo = true; rebuildGeo(); recolor(); upd(); Tj = +X.p.T > 5 ? 20 : 18; cond = 0; lampT = 0; VP.forEach((p) => (p.y = -1)); TRP.forEach((p) => (p.y = -1)); RPt.forEach((p) => (p.y = -1)); X.result(null); this.onParam("labels"); },
    onParam(k) {
      if (k === "relief") { rebuildGeo(); recolor(); X.step(4); }
      if (k === "T") { recolor(); X.step(0); if (+X.p.T < 0) X.step(2); }
      if (k === "veg") { recolor(); if (+X.p.veg === 0 || +X.p.veg === 100) X.step(3); }
      if (k === "rh") X.step(1);
      if (k === "lamp" && X.p.lamp) X.step(5);
      if (k === "labels") { LB.forEach((l) => l.show(!!X.p.labels)); lTer.show(!!X.p.labels); recolor(); }
      if (k !== "labels" && k !== "lamp") upd();
    },
    onAction(k) {
      if (k === "rec") { B = budget(); const [pE, pR, pI] = pcs(); X.row([String(B.t), String(Math.round(B.rh * 100)), String(Math.round(B.veg * 100)), RELIEF[X.p.relief][1], String(Math.round(B.P)), String(pE), String(pR), String(pI)]); X.step(6);
        const rows = X.rows, rs = rows.map((r) => +r[6]), vg = rows.map((r) => +r[2]);
        let extra = "";
        if (rows.length >= 2) { const iMax = rs.indexOf(Math.max(...rs)), iMin = rs.indexOf(Math.min(...rs)); if (iMax !== iMin) extra = ` Бүртгэлээс: урсац хамгийн их нь <b>${rs[iMax]}%</b> (ургамал ${vg[iMax]}%, ${rows[iMax][3].toLowerCase()}), хамгийн бага нь <b>${rs[iMin]}%</b> (ургамал ${vg[iMin]}%, ${rows[iMin][3].toLowerCase()}) — ургамал багатай, налуу их газарт ус хөрсөнд шингэлгүй урсаж, үер, хөрсний элэгдэл нэмэгддэг.`; }
        X.result(`Хур тунадас P = <b>${Math.round(B.P)} мм/жил</b>${B.snow > 0.05 ? ` (≈${Math.round(B.snow * 100)}% нь цас)` : ""}: ууршилт + транспираци <b>${pE}%</b> (үүнээс транспираци ${Math.min(pE, Math.round(pc(B.Tr)))}%), гадаргын урсац <b>${pR}%</b>, нэвчилт → гүний ус <b>${pI}%</b>. Нийлбэр = 100% (P = ET + R + I). Далайн ууршилт ${Math.round(B.Eo)} мм/жил.${extra}`); }
      else if (k === "terr") { look("terr"); X.step(5); }
      else if (k === "land") look("land");
    },
    tick(dt) {
      simT += dt;
      const ev = clamp((B.Eo - 350) / 1500, 0.05, 1), tr = clamp(B.Tr / 450, 0, 1) * (+X.p.T > 0 ? 1 : 0.15), pr = clamp(B.P / 1100, 0.05, 1), cld = clamp((B.rh - 0.25) / 0.6, 0.15, 1);
      sunGlow.scale.setScalar(0.85 + 0.35 * clamp((B.t + 10) / 45, 0, 1) + 0.04 * Math.sin(simT * 3));
      // үүл
      CL.forEach((c, i) => { c.x += dt * 0.35; if (c.x > X1 + 0.6) c.x = X0 - 0.3; const over = c.x > -3.4, oro = over ? hAt(clamp(c.x, X0, X1), c.z) : YS;
        const y = 5.0 + 0.25 * Math.sin(simT * 0.5 + c.ph) + Math.max(0, oro - 1.4) * 0.25; c.g.position.set(c.x, y, c.z);
        const s = (0.75 + 0.55 * cld) * (over ? 1.1 : 0.85); c.g.scale.setScalar(s);
        c.rain = over ? clamp(pr * (0.7 + 0.5 * (oro - YS)), 0, 1) : 0.25 * pr;
        c.m.color.copy(cW).lerp(cGr, c.rain * 0.75 * cld); c.m.opacity = 0.55 + 0.4 * cld; });
      // уур
      const nv = Math.round(NV * ev);
      VP.forEach((p, i) => { if (p.y < 0) { if (i < nv) spawnVap(p, i % 6 === 0); } else { p.y += p.v * dt; p.ph += dt * 2; p.x += dt * (0.18 + 0.1 * Math.sin(p.ph)); if (p.y > 4.6) p.y = i < nv ? (spawnVap(p, i % 6 === 0), p.y) : -1; }
        if (p.y < 0) m4.makeScale(0, 0, 0); else { const s = 1 - Math.max(0, p.y - 3.8) / 0.8; m4.makeScale(s, s, s); m4.setPosition(p.x, p.y, p.z); } vapI.setMatrixAt(i, m4); });
      vapI.instanceMatrix.needsUpdate = true;
      const ntr = Math.round(NTR * tr), ntree = trunks.count;
      TRP.forEach((p, i) => { if (p.y < 0 || p.y > 4.2) { if (i < ntr && ntree > 0) { const tp = TP[(i * 7) % ntree]; p.x = tp[0] + (Math.random() - 0.5) * 0.2; p.z = tp[1] + (Math.random() - 0.5) * 0.2; p.y = hAt(tp[0], tp[1]) + 0.6 * tp[2]; p.v = 0.5 + Math.random() * 0.4; } else p.y = -1; }
        else { p.y += p.v * dt; p.x += dt * 0.12; }
        if (p.y < 0) m4.makeScale(0, 0, 0); else { m4.makeScale(0.8, 0.8, 0.8); m4.setPosition(p.x, p.y, p.z); } trI.setMatrixAt(i, m4); });
      trI.instanceMatrix.needsUpdate = true;
      // бороо, цас
      RPt.forEach((p, i) => { const c = CL[i % 4], act = (i / NR) < c.rain * cld; let snowy = false;
        if (p.y < 0) { if (act) { p.x = c.x + (Math.random() - 0.5) * 1.3 * c.g.scale.x; p.z = c.z + (Math.random() - 0.5) * 0.8; p.y = c.g.position.y - 0.3 - Math.random() * 0.6; } }
        else { const gx = clamp(p.x, X0, X1), gz = clamp(p.z, Z0, Z1), gy = Math.max(hAt(gx, gz), gx < -3.3 ? YS : 0); snowy = B.t - 6.5 * Math.max(0, gy - YS) < 1;
          p.y -= dt * (snowy ? 1.1 : 5.5); if (snowy) p.x += Math.sin(simT * 2 + i) * dt * 0.2; if (p.y <= gy || p.x > X1 || p.x < X0) p.y = act ? (p.x = c.x + (Math.random() - 0.5) * 1.3 * c.g.scale.x, p.z = c.z + (Math.random() - 0.5) * 0.8, c.g.position.y - 0.3) : -1; }
        if (p.y < 0 || p.x > X1 || p.x < X0) { m4.makeScale(0, 0, 0); rainI.setMatrixAt(i, m4); snowI.setMatrixAt(i, m4); return; }
        m4.makeScale(1, 1, 1); m4.setPosition(p.x, p.y, p.z); if (snowy) { snowI.setMatrixAt(i, m4); m4.makeScale(0, 0, 0); rainI.setMatrixAt(i, m4); } else { rainI.setMatrixAt(i, m4); m4.makeScale(0, 0, 0); snowI.setMatrixAt(i, m4); } });
      rainI.instanceMatrix.needsUpdate = snowI.instanceMatrix.needsUpdate = true;
      // гол, нэвчилт, гүний ус
      rtex.offset.y += dt * (0.12 + 1.4 * clamp(B.Rs / 300 + B.I / 900, 0, 1.2)) * (B.t < -2 ? 0.15 : 1);
      atex.offset.y += dt * 0.5; gtex.offset.x += dt * 0.35;
      infM.opacity = clamp(B.I / 300, 0.1, 0.95) * (B.t < -2 ? 0.3 : 1); gwM.opacity = clamp(B.I / 250, 0.2, 0.95);
      // террариум
      const lamp = !!X.p.lamp, Troom = 20, tgt = lamp ? Troom + 9 : Troom; Tj += (tgt - Tj) * (1 - Math.exp(-dt / 25));
      cond = lamp ? Math.min(1, cond + dt * 0.03 * clamp((Tj - Troom) / 6, 0, 1.5)) : Math.max(0, cond - dt * 0.012);
      bulbM.emissiveIntensity = lamp ? 2.2 : 0; beam.visible = lamp;
      const nd = Math.round(NDR * cond);
      DRP.forEach(([a, y, s], i) => { if (i < nd) { const r = 0.89, gr = 0.75 + 0.25 * sstep(0, 1, cond); m4.makeScale(s * gr, s * gr * 1.2, s * gr); m4.setPosition(TX + Math.cos(a) * r, 0.12 + y, TZ + Math.sin(a) * r); } else m4.makeScale(0, 0, 0); drI.setMatrixAt(i, m4); });
      SLD.forEach((d, i) => { const on = cond > 0.45; d.y -= dt * (0.25 + 0.05 * i) * (on ? 1 : 0); if (d.y < 0.75) d.y = 2.2; const k = NDR - 1 - i; if (on) { m4.makeScale(1.3, 1.7, 1.3); m4.setPosition(TX + Math.cos(d.a) * 0.89, 0.12 + d.y, TZ + Math.sin(d.a) * 0.89); drI.setMatrixAt(k, m4); } });
      drI.instanceMatrix.needsUpdate = true;
      if ((lampT += dt) > 0.4) { lampT = 0; const rhJ = clamp(78 + 20 * cond - (lamp ? 0 : 6) + Math.sin(simT) * 0.4, 60, 99.5); meter.scr.set([`${Tj.toFixed(1)} °C`, `${rhJ.toFixed(0)} %`]); }
    },
    read() { const [pE, pR, pI] = pcs(); return [["Хур тунадас P", Math.round(B.P), "мм/жил"], ["Ууршилт + транспир.", pE, "%"], ["Гадаргын урсац", pR, "%"], ["Нэвчилт", pI, "%"], ["Далайн ууршилт", Math.round(B.Eo), "мм/жил"], ["Цасны хувь", Math.round(B.snow * 100), "%"], ["Террариум", `${Tj.toFixed(1)} °C`]]; },
    snap: () => ({ c: +cond.toFixed(3), j: +Tj.toFixed(2) }),
    load(s) { if (!s) return; cond = s.c ?? cond; Tj = s.j ?? Tj; rebuildGeo(); recolor(); upd(); },
    dispose() { trunkG.dispose(); crownG.dispose(); vapG.dispose(); dropG.dispose(); flakeG.dispose(); drG.dispose(); cloudG.dispose(); },
  };
};

/* ======================= earth.green — хүлэмжийн нөлөө ======================= */
E.green = (X) => {
  const T = X.T, JX = [-3.4, 0, 3.4], JZ = 0.2, NAMES = ["A", "B", "C"], DESC = ["агаар, таглаатай", "CO₂, таглаатай", "агаар, таггүй"];
  const AREA = Math.PI * 0.095 ** 2, CAP = 400, K_LID = 0.3, K_OPEN = 0.55, TMAX = 60;
  /* ---- 3D ---- */
  const jars = JX.map((x, i) => {
    const g = X.add(new T.Group(), x, 0, JZ);
    const soil = X.cyl(0.94, 0.94, 0.25, "#2b1d12", { r: 0.95 }); soil.position.y = 0.02; g.add(soil);
    const gl = X.lathe([[0, 0], [0.95, 0], [1.0, 0.06], [1.0, 2.5], [1.05, 2.53]], X.glass(), { seg: 40 }); gl.renderOrder = 2; g.add(gl);
    let lid = null; if (i < 2) { lid = X.cyl(1.1, 1.1, 0.06, X.glass(), { seg: 40 }); lid.position.y = 2.53; lid.renderOrder = 2; g.add(lid); }
    const probe = X.cyl(0.03, 0.03, 1.7, "#cbd5e1", { m: 0.85, r: 0.25 }); probe.position.set(0.45, 0.6, -0.25); g.add(probe);
    const tip = X.cyl(0.045, 0.045, 0.12, "#64748b", { m: 0.6 }); tip.position.set(0.45, 0.5, -0.25); g.add(tip);
    X.tag(gl, `${NAMES[i]} сав — ${DESC[i]}; доор нь хар хөрс (нарны гэрлийг шингээнэ)`);
    const dev = X.device({ w: 1.5, h: 0.8, d: 0.55, color: "#f1f5f9", screen: { w: 1.3, h: 0.46, y: 0.5, px: 260 } }); X.add(dev.g, x, 0, 2.05);
    X.tag(dev.g, `Дижитал термометр (${NAMES[i]}) — 0.1 °C нарийвчлалтай`);
    X.wire([x + 0.6, 0.78, 2.05], [x + 0.45, 2.3 + (i < 2 ? 0.32 : 0.25), JZ - 0.05], "#111827", { sag: 0.5, r: 0.022 });
    return { g, lid, dev, T: 20 };
  });
  // чийдэнгийн хүрээ
  const frame = new T.Group(); X.g.add(frame);
  [-5.6, 5.6].forEach((x) => { X.add(X.rbox(1.0, 0.12, 1.0, 0.04, "#334155", { m: 0.3 }), x, 0, JZ); X.add(X.cyl(0.07, 0.07, 7.2, "#9ca3af", { m: 0.8, r: 0.3 }), x, 0.12, JZ); });
  const bar = X.add(X.cyl(0.06, 0.06, 11.2, "#9ca3af", { m: 0.8, r: 0.3 }), -5.6, 4.5, JZ); bar.rotation.z = -Math.PI / 2;
  const bulbM = own(X, "#fffbeb", { e: "#fde68a", ei: 0 }), beamM = basic(X, { c: "#fff4b8", op: 0.16, add: true, side: 1 });
  const lamps = JX.map((x) => { const g = new T.Group(); X.g.add(g);
    const rod = X.cyl(0.03, 0.03, 0.6, "#64748b", { m: 0.7 }); rod.position.set(0, 0.55, 0); g.add(rod);
    const sh = new T.Mesh(new T.ConeGeometry(0.62, 0.62, 28, 1, true), own(X, "#475569", { side: 1, m: 0.6, r: 0.35 })); sh.position.y = 0.31; g.add(sh);
    const b = new T.Mesh(new T.SphereGeometry(0.2, 16, 12), bulbM); b.position.y = 0.12; g.add(b);
    const beam = new T.Mesh(new T.ConeGeometry(1.05, 1, 28, 1, true), beamM); g.add(beam);
    X.tag(sh, "Улайсах чийдэн 100 Вт — «нар» (гэрэл ба дулааны цацраг)"); return { g, beam, x }; });
  // CO₂ үүсгүүр: колбо (цуу + сод) эсвэл баллон
  const GX = -1.75, GZ = -2.0;
  const flask = X.vessel("flask", { r: 0.62, h: 1.45, color: "#fef3c7", op: 0.55, level: 0.32 }); X.add(flask.g, GX, 0, GZ); X.tag(flask.g, "Колбо: цуу (CH₃COOH) + хүнсний сод (NaHCO₃) → CO₂↑");
  const stop = X.add(X.cyl(0.19, 0.16, 0.2, "#7c2d12", { r: 0.8 }), GX, 1.42, GZ);
  const bub = X.bubbles({ parent: flask.g, x: 0, z: 0, r: 0.35, y0: 0.08, y1: () => flask.y, size: 0.035, n: 46, speed: 0.9 });
  const cyl = new T.Group(); X.add(cyl, GX, 0, GZ - 0.2);
  cyl.add(X.cyl(0.34, 0.34, 2.4, "#374151", { m: 0.5, r: 0.35 })); { const t2 = X.sphere(0.34, "#374151", { seg: 18 }); t2.position.y = 2.4; t2.scale.y = 0.55; cyl.add(t2); const v = X.cyl(0.08, 0.08, 0.35, "#a3a3a3", { m: 0.9, r: 0.2 }); v.position.y = 2.55; cyl.add(v); const lb = X.text("CO₂", { w: 0.5, size: 60, color: "#f8fafc" }); lb.position.set(0, 1.4, 0.345); cyl.add(lb); }
  X.tag(cyl.children[0], "CO₂ баллон (даралтат хий)");
  const tubeA = X.tube([[GX, 1.6, GZ], [GX + 0.2, 3.2, GZ + 0.6], [-0.6, 3.25, JZ - 0.6], [-0.35, 2.62, JZ - 0.35]], 0.035, "#e5e7eb", { r: 0.3 });
  const tubeB = X.tube([[GX, 2.85, GZ - 0.2], [GX + 0.3, 3.4, GZ + 0.5], [-0.6, 3.3, JZ - 0.6], [-0.35, 2.62, JZ - 0.35]], 0.035, "#e5e7eb", { r: 0.3 });
  X.g.add(tubeA, tubeB); X.tag(tubeA, "Резин хоолой — CO₂-ийг B саванд оруулна"); X.tag(tubeB, "Резин хоолой — CO₂-ийг B саванд оруулна");
  X.add(X.bottle({ label: "Цуу 9%", color: "#b45309", h: 1.05, r: 0.28 }), -7.0, 0, -0.9); X.add(X.bottle({ label: "Сод", color: "#e5e7eb", h: 0.6, r: 0.3, cap: "#2563eb" }), -6.9, 0, 0.5);
  const co2fog = new T.Mesh(new T.CylinderGeometry(0.94, 0.94, 2.2, 32, 1, true), basic(X, { c: "#cbd5e1", op: 0.0, side: 1 })); co2fog.position.y = 1.4; jars[1].g.add(co2fog);
  // шошго
  const lJ = jars.map((j, i) => X.label("", [JX[i], 3.05, JZ + 0.9], { cls: i === 1 ? "hot" : "" }));
  const lLamp = X.label("", [5.6, 7.55, JZ]);
  const ov = X.overlay({ title: "Загвар: дэлхийн цацрагийн тэнцэл", w: 260, h: 196, hidden: NARROW() }); // утсанд: CO₂ (ppm) гулсуурыг хөдөлгөхөд нээгдэнэ

  /* ---- дулааны загвар ---- */
  const g12 = gate(12), g4 = gate(4);
  let t = 0, on = false, started = false, f = 0, fT = 0, filling = 0, nextRow = 0, nextPlot = 0, drawT = 0, ph = 0, R = rng(11), res30 = false, lastRead = [20, 20, 20];
  const T0 = () => +X.p.T0, dist = () => +X.p.dist / 100, pw = () => +X.p.power;
  const irr = () => 0.85 * pw() * 4 / (4 * Math.PI * dist() ** 2); // Вт/м² (тусгагчтай чийдэн)
  const Kof = (i) => (i === 2 ? K_OPEN : K_LID * (i === 1 ? 1 - 0.13 * f : 1));
  const Pof = (i) => 0.85 * irr() * AREA * (i === 1 ? 1 + 0.06 * f : 1);
  const meas = (i) => Math.round((jars[i].T + gauss(R) * 0.04) * 10) / 10;
  const dFm = () => 5.35 * Math.log(clamp(+X.p.ppm || 280, 100, 5000) / 280); // CO₂-ийн цацрагийн нөлөөлөл, Вт/м²
  function layout() {
    const d = dist() * 10, y = d; lamps.forEach((L) => { L.g.position.set(L.x, y, JZ); const h = y - 2.6; L.beam.scale.set(1, Math.max(0.2, h), 1); L.beam.position.y = -h / 2; L.beam.visible = on; });
    bar.position.y = y + 0.85; bulbM.emissiveIntensity = on ? 2.4 : 0; beamM.opacity = on ? 0.08 + 0.06 * pw() / 100 : 0;
    const src = X.p.src; flask.g.visible = stop.visible = tubeA.visible = src === "soda"; cyl.visible = tubeB.visible = src === "bottle"; bub.mesh.visible = src === "soda";
    lLamp.set(`${pw()} Вт · ${Math.round(dist() * 100)} см · ${Math.round(irr())} Вт/м²`); lLamp.pos = [0, y + 1.6, JZ];
  }
  function screens() { jars.forEach((j, i) => { const v = lastRead[i]; j.dev.scr.set([`${NAMES[i]}  ${v.toFixed(1)} °C`]); lJ[i].set(`${NAMES[i]} — ${DESC[i]}${i === 1 && f > 0.02 ? ` (CO₂ ≈ ${Math.round(f * 100)}%)` : ""}`); }); }
  function row() { const v = jars.map((j, i) => meas(i)); X.row([t.toFixed(0), v[0].toFixed(1), v[1].toFixed(1), v[2].toFixed(1), (v[1] - v[0] >= 0 ? "+" : "−") + Math.abs(v[1] - v[0]).toFixed(1)]); return v; }
  function conclude() {
    const d = jars.map((j) => j.T - T0());
    X.result(`t = ${t.toFixed(0)} мин: A <b>+${d[0].toFixed(1)} °C</b>, B (CO₂ ${Math.round(f * 100)}%) <b>+${d[1].toFixed(1)} °C</b>, C (таггүй) <b>+${d[2].toFixed(1)} °C</b>. `
      + (f > 0.1 ? `B − A = <b>${(d[1] - d[0]).toFixed(1)} °C</b>: CO₂ хөрснөөс цацрах урт долгионы (дулааны) цацрагийг шингээж, дулааныг илүү хадгалсан — хүлэмжийн нөлөө. ` : "B саванд CO₂ хийгээгүй тул A ба B бараг ижил. ")
      + `A − C = <b>${(d[0] - d[2]).toFixed(1)} °C</b>: таг (шил) дулаан агаарыг гадагш гаргахгүй — хүлэмжийн шил ингэж ажилладаг. Тэнцвэрт байдалд ΔT = P/K: шингээсэн чадал ${Pof(0).toFixed(1)} Вт.`);
  }
  // цацрагийн схем (12 Гц)
  function drawOv() {
    const c = ov.ctx, W = ov.W, H = ov.H, ppm = +X.p.ppm, dF = 5.35 * Math.log(ppm / 280), dT = 0.8 * dF, Tg = 13.9 + dT;
    const sky = c.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, "#0b1736"); sky.addColorStop(0.55, "#2d5c9e"); sky.addColorStop(1, "#8cc3f0"); c.fillStyle = sky; c.fillRect(0, 0, W, H);
    const gy = H - 30, ay0 = 58, ay1 = 112;
    c.fillStyle = "rgba(255,255,255,.12)"; c.fillRect(0, ay0, W, ay1 - ay0); txt(c, "Агаар мандал", W - 6, ay0 + 9, { f: F(10, 700), c: "#e0f2fe", a: "right" });
    c.fillStyle = "#4d7c3a"; c.fillRect(0, gy, W, H - gy); c.fillStyle = "#6b4f2a"; c.fillRect(0, gy + 14, W, H - gy - 14);
    c.fillStyle = "#facc15"; c.beginPath(); c.arc(24, 22, 14, 0, TAU); c.fill(); txt(c, "Нар", 44, 18, { f: F(11, 800), c: "#fde68a" });
    const n = Math.round(clamp(ppm / 28, 4, 40)), r2 = rng(5);
    for (let i = 0; i < n; i++) { const x = 8 + r2() * (W - 16), y = ay0 + 6 + r2() * (ay1 - ay0 - 12); c.fillStyle = "#1f2937"; c.beginPath(); c.arc(x, y, 2.6, 0, TAU); c.fill(); c.fillStyle = "#ef4444"; c.beginPath(); c.arc(x - 4.5, y, 2.2, 0, TAU); c.arc(x + 4.5, y, 2.2, 0, TAU); c.fill(); }
    const absorb = clamp(0.5 + 0.12 * Math.log(ppm / 280), 0.25, 0.85);
    // богино долгион ↓, урт долгион ↑ (зарим нь буцаж ↓)
    for (let k = 0; k < 4; k++) { const x0 = 40 + k * 16, x1 = 70 + k * 30, u = (ph * 0.9 + k * 0.25) % 1; c.strokeStyle = "rgba(250,204,21,.85)"; c.lineWidth = 2; c.beginPath(); c.moveTo(x0, 36); c.lineTo(x1, gy); c.stroke(); c.fillStyle = "#fde047"; c.beginPath(); c.arc(lerp(x0, x1, u), lerp(36, gy, u), 3.2, 0, TAU); c.fill(); }
    const wavy = (x, y0, y1, col, u) => { c.strokeStyle = col; c.lineWidth = 2; c.beginPath(); for (let s = 0; s <= 24; s++) { const yy = lerp(y0, y1, s / 24), xx = x + Math.sin(s * 1.2) * 3.5; s ? c.lineTo(xx, yy) : c.moveTo(xx, yy); } c.stroke(); const yy = lerp(y0, y1, u); c.fillStyle = col; c.beginPath(); c.arc(x + Math.sin(u * 24 * 1.2) * 3.5, yy, 3.2, 0, TAU); c.fill(); };
    const nb = Math.round(absorb * 5);
    for (let k = 0; k < 5; k++) { const x = 150 + k * 20, u = (ph * 0.7 + k * 0.2) % 1, back = k < nb;
      if (!back) wavy(x, gy, 6, "#fb7185", u); else { wavy(x, gy, (ay0 + ay1) / 2, "#f97316", Math.min(1, u * 2)); if (u > 0.5) wavy(x + 8, (ay0 + ay1) / 2, gy, "#f97316", (u - 0.5) * 2); } }
    txt(c, "богино долгион", 6, gy - 10, { f: F(9.5, 700), c: "#fef9c3", halo: "#1e3a5f", hw: 3 });
    txt(c, "урт долгион (дулаан)", W - 6, gy - 10, { f: F(9.5, 700), c: "#ffe4e6", a: "right", halo: "#1e3a5f", hw: 3 });
    rr(c, 4, H - 26, W - 8, 22, 6); c.fillStyle = "rgba(15,23,42,.82)"; c.fill();
    txt(c, `CO₂ ${ppm} ppm · ΔF ${dF >= 0 ? "+" : "−"}${Math.abs(dF).toFixed(1)} Вт/м² · тэнцвэрт T ≈ ${Tg.toFixed(1)} °C`, W / 2, H - 15, { f: F(10, 800), c: "#f8fafc", a: "center" });
  }

  return {
    title: "Хүлэмжийн нөлөө — CO₂ ба таглаатай савны температур",
    goal: "Чийдэнгийн («нар»-ын) доор байрлуулсан агаартай, CO₂-оор баяжуулсан, таггүй гурван шилэн савны температурын өсөлтийг хэмжиж харьцуулах; хүлэмжийн хийн (CO₂) нөлөө ба хүлэмжийн шилний үүргийг тайлбарлах; агаар мандлын CO₂-ийн агууламж дэлхийн дундаж температурт хэрхэн нөлөөлдгийг загвараар үнэлэх.",
    kit: ["Ижил хэмжээтэй 3 шилэн сав (2 нь шилэн тагтай)", "Хар хөрс (савны ёроолд)", "Улайсах чийдэн 60–150 Вт (тусгагчтай), 3 ширхэг", "Дижитал термометр 3 ширхэг (0.1 °C)", "Колбо, цуу 9%, хүнсний сод (эсвэл CO₂ баллон)", "Резин хоолой, секундомер"],
    theory: "<p>Нарны <b>богино долгионы</b> цацраг (гэрэл) агаараар бараг саадгүй нэвтэрч газрыг халаана. Халсан газар <b>урт долгионы (хэт улаан, дулааны)</b> цацраг ялгаруулна. CO₂, H₂O, CH₄ зэрэг <b>хүлэмжийн хий</b> энэ урт долгионыг шингээж, тал хэсгийг нь буцааж газар руу цацруулна — доод агаар дулаан хэвээр үлдэнэ.</p>"
      + "<p>Хүлэмжийн нөлөөгүй бол Дэлхийн дундаж температур ≈ −18 °C (255 K) байх байсан; бодитоор ≈ +15 °C — хүлэмжийн нөлөө ≈ +33 °C.</p>"
      + "<p><b>Савны дулааны тэнцэл:</b> C·dT/dt = P<sub>шинг</sub> − K·(T − T<sub>агаар</sub>) → тэнцвэрт ΔT = P/K, хугацааны тогтмол τ = C/K. Таг нь халсан агаар дээшээ гарч алга болохыг (конвекц) зогсооно → K багасна (хүлэмжийн шил). CO₂ урт долгионыг шингээж K-г бага зэрэг бууруулна → B сав A-аас ≈1–2 °C илүү халдаг. <b>Анхаар:</b> жижиг саванд CO₂ агаараас 1.5 дахин хүнд, дулааныг муу дамжуулдаг нь мөн нөлөөлдөг тул савны туршилт нь хүлэмжийн нөлөөний <i>загвар</i> юм; агаар мандалд бол гол шалтгаан нь олон километр зузаан давхаргад урт долгионы цацраг шингэх явдал.</p>"
      + "<p><b>Агаар мандал:</b> CO₂ 1750 онд 280 ppm, 1958 онд 315 ppm (Мауна-Лоа), 2024 онд ≈ 420 ppm. Цацрагийн нөлөөлөл (газрын гадаргад ирэх нэмэлт дулааны урсгал) ΔF = 5.35·ln(C/280) Вт/м²; <b>тэнцвэрт</b> дулаарал ΔT ≈ 0.8·ΔF (CO₂ хоёр дахин өсөхөд ≈ 3 °C) — далай удаан халдаг тул энэ утгад хүрэхэд олон арван жил шаардагдана. Иймээс 420 ppm-д загвар ≈ +1.7 °C гэж харуулах боловч Дэлхий одоогоор ≈ 1.3 °C дулаараад байна. Монгол орон 1940 оноос хойш ≈ 2.2 °C дулаарсан.</p>",
    safety: "Улайсах чийдэн маш халуун — бүрхүүлд нь бүү хүр, чийдэн доор цаас, даавуу бүү тавь. Цуу нүдэнд орвол их усаар угаана. CO₂ баллоны хавхлагыг багш нээнэ; битүү өрөөнд их хэмжээний CO₂ бүү гарга.",
    steps: ["B саванд CO₂ хийнэ (цуу + сод эсвэл баллоноос)", "Гурван савыг чийдэнгээс ижил зайд байрлуулж, эхний температурыг бүртгэнэ", "Чийдэнг асааж, 30 минутын турш 5 минут тутамд температурыг бүртгэнэ", "A ба B савыг харьцуулж CO₂-ийн нөлөөг үнэлнэ", "A ба C (таггүй) савыг харьцуулж тагны (шилний) үүргийг тайлбарлана", "Чийдэнг унтрааж хөрөх муруйг ажиглана", "Агаар мандлын CO₂-ийг өөрчилж дэлхийн дундаж температурын өөрчлөлтийг уншина"],
    params: [
      { k: "src", n: "CO₂-ийн эх үүсвэр", opts: [["soda", "Цуу + хүнсний сод (≈55% CO₂)"], ["bottle", "CO₂ баллон (≈90% CO₂)"]], v: "soda" },
      { k: "power", n: "Чийдэнгийн чадал", opts: [["60", "60 Вт"], ["100", "100 Вт"], ["150", "150 Вт"]], v: "100" },
      { k: "dist", n: "Чийдэн — савны ёроол хүртэлх зай", u: "см", min: 30, max: 60, step: 1, v: 40 },
      { k: "T0", n: "Өрөөний температур", u: "°C", min: 15, max: 30, step: 0.5, v: 20 },
      { k: "ppm", n: "Агаар мандлын CO₂ (загвар)", min: 180, max: 1000, step: 10, v: 420, fmt: (v) => `${v} ppm${v === 280 ? " · 1750 он" : v === 420 ? " · 2024 он" : v === 180 ? " · мөстлөгийн үе" : ""}` },
      { k: "auto", n: "5 мин тутамд автоматаар бүртгэх", bool: true, v: true },
      { k: "fast", n: "Хурдан горим (1 с = 2 мин)", bool: true, v: true },
    ],
    actions: [{ k: "co2", n: "B саванд CO₂ хийх", icon: "flask" }, { k: "lamp", n: "Чийдэн асаах", icon: "play", pri: true }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Хугацаа, мин", y: "Температур, °C", type: "line", xr: [0, TMAX], series: [{ n: "A агаар", c: "#2563eb" }, { n: "B CO₂", c: "#dc2626" }, { n: "C таггүй", c: "#16a34a" }] },
    cols: ["t, мин", "A агаар, °C", "B CO₂, °C", "C таггүй, °C", "B − A, °C"],
    view: fitV([0.6, 6.8, 15.2], [0.4, 2.7, 0]),
    reset() { t = 0; on = false; started = false; f = 0; fT = 0; filling = 0; nextRow = 0; nextPlot = 0; R = rng(11); res30 = false; jars.forEach((j) => (j.T = T0())); lastRead = jars.map(() => T0());
      X.plotClear(); X.result(null); bub.set(0); co2fog.material.opacity = 0; X.act("lamp", { n: "Чийдэн асаах", icon: "play", on: false }); layout(); screens(); drawOv(); },
    onParam(k) {
      if (k === "T0" && !started) { jars.forEach((j) => (j.T = T0())); lastRead = jars.map(() => T0()); screens(); }
      if (k === "dist" || k === "power" || k === "src") { layout(); if (k !== "src") X.step(1); }
      if (k === "ppm") { ov.show(true); drawOv(); X.step(6); }
    },
    onAction(k) {
      if (k === "co2") {
        if (f > 0.5 * (X.p.src === "bottle" ? 0.9 : 0.55) && !filling) { X.note("B саванд CO₂ аль хэдийн хийсэн байна"); return; }
        fT = X.p.src === "bottle" ? 0.9 : 0.55; filling = X.p.src === "bottle" ? 3 : 8; if (X.p.src === "soda") bub.set(1); X.step(0);
        X.note(X.p.src === "bottle" ? "Баллоны хавхлагыг нээлээ — CO₂ B саванд орж байна" : "Сод цуутай урвалд орж CO₂ ялгарч байна: NaHCO₃ + CH₃COOH → CH₃COONa + H₂O + CO₂↑");
      }
      else if (k === "lamp") {
        if (!on && t >= TMAX - 0.01) { X.note("Туршилт дууссан (60 мин) — «Эхнээс» дарж дахин эхлүүлнэ", true); return; }
        on = !on; X.act("lamp", { n: on ? "Чийдэн унтраах" : "Чийдэн асаах", icon: on ? "pause" : "play", on });
        if (on && !started) { started = true; if (f < 0.1) X.note("Анхаар: B саванд CO₂ хийгээгүй байна — A ба B ижил үр дүн өгнө"); lastRead = jars.map((j, i) => meas(i)); row(); X.plot(0, 0, lastRead[0]); X.plot(1, 0, lastRead[1]); X.plot(2, 0, lastRead[2]); nextRow = 5; nextPlot = 0.5; X.step(1); X.step(2); }
        if (!on && started) X.step(5);
        layout();
      }
      else if (k === "rec") { if (!started) { lastRead = jars.map((j, i) => meas(i)); } const v = row(); lastRead = v; screens(); X.step(1); if (t >= 10) conclude(); }
    },
    tick(dt) {
      ph += dt * 0.45;
      if (filling > 0) { filling = Math.max(0, filling - dt); f += (fT - f) * (1 - Math.exp(-dt / (X.p.src === "bottle" ? 0.9 : 2.6))); if (!filling) { bub.set(0); X.sync(); } co2fog.material.opacity = 0.1 * f; if (g4(dt) || !filling) screens(); }
      if (started && t < TMAX) {
        const sdt = dt * (X.p.fast ? 120 : 10), steps = Math.ceil(sdt / 5), h = sdt / steps;
        for (let s = 0; s < steps; s++) { jars.forEach((j, i) => { const K = Kof(i), Teq = T0() + (on ? Pof(i) / K : 0); j.T += (Teq - j.T) * (1 - Math.exp(-K * h / CAP)); }); t = Math.min(TMAX, t + h / 60);
          if (t >= nextPlot - 1e-9) { lastRead = jars.map((j, i) => meas(i)); lastRead.forEach((v, i) => X.plot(i, +nextPlot.toFixed(1), v)); nextPlot += 0.5; }
          if (X.p.auto && t >= nextRow - 1e-9) { lastRead = row(); nextRow += 5; if (nextRow > 30) X.step(2); }
          if (!res30 && t >= 30) { res30 = true; conclude(); X.step(3); X.step(4); } }
        if (t >= TMAX) { on = false; X.act("lamp", { n: "Чийдэн асаах", icon: "play", on: false }); layout(); conclude(); X.sync(); }
        if ((drawT += dt) > 0.25) { drawT = 0; screens(); }
      }
      if (g12(dt) && !ov.el.hidden) drawOv();
    },
    read() { return [["Хугацаа", t.toFixed(1), "мин"], ["A (агаар)", lastRead[0].toFixed(1), "°C"], ["B (CO₂)", lastRead[1].toFixed(1), "°C"], ["C (таггүй)", lastRead[2].toFixed(1), "°C"], ["B − A", (lastRead[1] - lastRead[0]).toFixed(1), "°C"], ["Гэрэлтүүлэг", Math.round(irr()), "Вт/м²"], ["CO₂ (B сав)", Math.round(f * 100), "%"],
      ["Загвар: ΔF (CO₂)", (dFm() >= 0 ? "+" : "−") + Math.abs(dFm()).toFixed(2), "Вт/м²"], ["Загвар: тэнцвэрт ΔT (1750 оноос)", (dFm() >= 0 ? "+" : "−") + Math.abs(0.8 * dFm()).toFixed(1), "°C"]]; },
    busy: () => (started && on && t < TMAX) || filling > 0,
    snap: () => ({ t: +t.toFixed(3), on, st: started, f: +f.toFixed(3), fl: +filling.toFixed(2), ft: fT, T: jars.map((j) => +j.T.toFixed(3)), np: nextPlot, nr: nextRow, r3: res30 }),
    load(s) { if (!s) return; t = s.t || 0; on = !!s.on; started = !!s.st; f = s.f || 0; (s.T || []).forEach((v, i) => (jars[i].T = v)); nextPlot = s.np ?? nextPlot; nextRow = s.nr ?? nextRow; res30 = !!s.r3; lastRead = jars.map((j) => +j.T.toFixed(1)); filling = +s.fl || 0; fT = s.ft ?? fT; bub.set(filling > 0 && X.p.src === "soda" ? 1 : 0);
      co2fog.material.opacity = 0.1 * f; X.act("lamp", { n: on ? "Чийдэн унтраах" : "Чийдэн асаах", icon: on ? "pause" : "play", on }); layout(); screens(); },
  };
};

/* ======================= astro.solar — нарны аймгийн орреры, Кеплерийн хуулиуд ======================= */
const J2000 = Date.UTC(2000, 0, 1, 12);
const dateStr = (d) => { const t = new Date(J2000 + d * 864e5); return `${t.getUTCFullYear()}.${String(t.getUTCMonth() + 1).padStart(2, "0")}.${String(t.getUTCDate()).padStart(2, "0")}`; };
// өнөөдөр (хэрэглэгчийн орон нутгийн огноо, 12:00 UT) — J2000-аас хойших хоног
const daysNow = () => { const n = new Date(); return Math.round((Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) - J2000) / 864e5); };
// гаригийн элемент (J2000): a АН, e, T жил, L0°, ϖ°, D км, дагуул, T°C, тэнхлэг°, хоног, өнгө
const PLAN = [
  { n: "Буд", a: 0.387098, e: 0.2056, T: 0.2408467, L0: 252.25, w: 77.46, D: 4879, moons: "0", temp: "167 (−173…+427)", tilt: 0.03, day: "58.6 хоног", c: "#a8a29e", r: 0.11 },
  { n: "Сугар", a: 0.723332, e: 0.0068, T: 0.61519726, L0: 181.98, w: 131.53, D: 12104, moons: "0", temp: "464", tilt: 177.4, day: "243 хоног (эсрэг эргэнэ)", c: "#e8c98a", r: 0.19 },
  { n: "Дэлхий", a: 1.000001, e: 0.0167, T: 1.0000174, L0: 100.46, w: 102.94, D: 12756, moons: "1", temp: "15", tilt: 23.44, day: "23 ц 56 мин", c: "#2a6fc0", r: 0.2 },
  { n: "Ангараг", a: 1.523679, e: 0.0934, T: 1.8808476, L0: 355.45, w: 336.04, D: 6792, moons: "2", temp: "−65", tilt: 25.2, day: "24 ц 37 мин", c: "#c1440e", r: 0.145 },
  { n: "Бархасбадь", a: 5.20289, e: 0.0484, T: 11.862615, L0: 34.40, w: 14.75, D: 142984, moons: "95+", temp: "−110 (үүлний дээд)", tilt: 3.1, day: "9 ц 56 мин", c: "#d6a66f", r: 0.5 },
  { n: "Санчир", a: 9.53668, e: 0.0539, T: 29.447498, L0: 49.94, w: 92.43, D: 120536, moons: "274", temp: "−140 (үүлний дээд)", tilt: 26.7, day: "10 ц 33 мин", c: "#e3c78f", r: 0.42 },
  { n: "Тэнгэрийн ван", a: 19.18916, e: 0.0473, T: 84.016846, L0: 313.23, w: 170.95, D: 51118, moons: "28+", temp: "−195", tilt: 97.8, day: "17 ц 14 мин (эсрэг)", c: "#9fe3e8", r: 0.3 },
  { n: "Далайн ван", a: 30.06992, e: 0.0086, T: 164.79132, L0: 304.88, w: 44.96, D: 49528, moons: "16", temp: "−200", tilt: 28.3, day: "16 ц 06 мин", c: "#3b6fd8", r: 0.29 },
];
function kepler(P, d) { // → {r АН, lam рад, v км/с}
  const M = ((P.L0 - P.w) * D2R + TAU * d / (365.25 * P.T)) % TAU, e = P.e; let E = M + e * Math.sin(M);
  for (let i = 0; i < 6; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  const nu = 2 * Math.atan2(Math.sqrt(1 + e) * Math.sin(E / 2), Math.sqrt(1 - e) * Math.cos(E / 2)), r = P.a * (1 - e * Math.cos(E));
  return { r, lam: nu + P.w * D2R, v: 29.78 * Math.sqrt(Math.max(0, 2 / r - 1 / P.a)) };
}
A.solar = (X) => {
  const T = X.T, SY = 3.4;
  const fR = (r) => (X.p.dist === "true" ? 7.3 * r / 30.07 : 0.9 + 1.85 * Math.log(1 + r));
  const pR = (i) => { const P = PLAN[i], base = X.p.size === "true" ? 0.5 * P.D / 142984 : P.r; return Math.max(0.012, X.p.dist === "true" ? Math.min(base, 0.3 * fR(P.a)) : base); };
  /* ---- 3D: орреры ---- */
  X.add(X.cyl(1.35, 1.5, 0.22, "#3f2a1d", { r: 0.5 }), 0, 0, 0); X.add(X.cyl(0.9, 1.05, 0.12, "#b45309", { m: 0.7, r: 0.3 }), 0, 0.22, 0);
  X.add(X.cyl(0.13, 0.13, SY - 0.3, "#b45309", { m: 0.75, r: 0.3 }), 0, 0.3, 0);
  const sun = X.add(X.sphere(0.75, own(X, "#fff1a8", { e: "#ffb020", ei: 2.3 }), { seg: 32 }), 0, SY, 0);
  const sunGlow = X.add(new T.Mesh(new T.SphereGeometry(1, 20, 14), basic(X, { c: "#ffcf40", op: 0.22, add: true })), 0, SY, 0);
  X.tag(sun, "Нар — G2 ангиллын од, диаметр 1.39 сая км (Дэлхийгээс 109 дахин том), масс нарны аймгийн 99.86%");
  const armM = X.mat("#c8a24a", { m: 0.8, r: 0.3 }), orbM = PLAN.map((P, i) => lineM(X, i === 2 ? "#60a5fa" : "#94a3b8", 0.75)), m4 = new T.Matrix4();
  const earthTex = ctex(X, earthCanvas());
  const bandTex = (cols) => { const [cv, c] = cnv(256, 128); cols.forEach((cc, k) => { c.fillStyle = cc; c.fillRect(0, k * 128 / cols.length, 256, 128 / cols.length + 1); }); return ctex(X, cv); };
  const planets = PLAN.map((P, i) => {
    const pg = new T.Group(); X.add(pg, 0, 0, 0); const ya = 2.45 - i * 0.18;
    const arm = X.cyl(0.022, 0.022, 1, armM, { seg: 8 }); arm.rotation.z = -Math.PI / 2; arm.position.y = ya; pg.add(arm);
    const post = X.cyl(0.02, 0.02, 1, armM, { seg: 8 }); post.position.y = ya; pg.add(post);
    const tilt = new T.Group(); pg.add(tilt); const spin = new T.Group(); tilt.add(spin);
    const map = i === 2 ? earthTex : i === 4 ? bandTex(["#c99a6b", "#e8d2b0", "#b0764a", "#efe0c5", "#c28a5c", "#e6cfa6", "#a86f45", "#ead8b8"]) : i === 5 ? bandTex(["#d9c08f", "#eadbb4", "#cfb27c", "#efe3c4", "#d2b886"]) : null;
    const mesh = new T.Mesh(new T.SphereGeometry(1, 28, 18), map ? own(X, "#ffffff", { map, r: 0.8 }) : own(X, P.c, { r: 0.75 })); spin.add(mesh);
    X.tag(mesh, `${P.n} — товшиж мэдээллийн картыг үзнэ`, () => { X.setParam("pl", i); onPl(); });
    if (i === 5) { const ring = new T.Mesh(new T.RingGeometry(1.25, 2.25, 56), own(X, "#d6c08e", { op: 0.75, side: 1, r: 0.8 })); ring.rotation.x = Math.PI / 2; tilt.add(ring); }
    if (i === 2 || i === 6) { const ax = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, 3.0, 6), X.mat("#f8fafc", { r: 0.4 })); tilt.add(ax); }
    const orbit = new T.LineLoop(new T.BufferGeometry().setAttribute("position", new T.BufferAttribute(new Float32Array(180 * 3), 3)), orbM[i]); X.add(orbit, 0, 0, 0); orbit.frustumCulled = false;
    const lb = X.label(P.n, mesh);
    return { P, pg, arm, post, tilt, spin, mesh, orbit, ya, lb, k: null };
  });
  const moon = new T.Mesh(new T.SphereGeometry(1, 14, 10), own(X, "#d4d4d8", { r: 0.9 })); planets[2].pg.add(moon);
  // 2-р хууль: шүүрдсэн талбай
  const NA = 24, areaGeo = new T.BufferGeometry(), apos = new Float32Array((NA + 2) * 3); areaGeo.setAttribute("position", new T.BufferAttribute(apos, 3));
  { const idx = []; for (let k = 1; k <= NA; k++) idx.push(0, k, k + 1); areaGeo.setIndex(idx); }
  const area = new T.Mesh(areaGeo, basic(X, { c: "#f59e0b", op: 0.35, side: 1 })); area.frustumCulled = false; X.add(area, 0, 0, 0); area.renderOrder = 3;
  const rvec = new T.Line(new T.BufferGeometry().setAttribute("position", new T.BufferAttribute(new Float32Array(6), 3)), lineM(X, "#f59e0b")); rvec.frustumCulled = false; X.add(rvec, 0, 0, 0);
  const selRing = new T.Mesh(new T.TorusGeometry(1, 0.06, 8, 40), basic(X, { c: "#22c55e" })); selRing.rotation.x = Math.PI / 2; X.g.add(selRing);
  const lSun = X.label("Нар", [0, SY + 1.0, 0]), lScale = X.label("", [0, 0.25, 3.3]);
  const POLE = [0, 0, 90, 0, 0, 0, 0, 0]; // тэнхлэгийн хойд туйл хазайх чиглэл (эклиптикийн уртраг, °): Дэлхийд 90° — 6-р сарын туйлд хойд туйл Нар руу хазайна
  const card = X.overlay({ title: "Гарагийн мэдээлэл", w: 250, h: 236, hidden: NARROW() }); // утсанд: гараг сонгоход нээгдэнэ

  /* ---- төлөв ---- */
  let d = daysNow(), run = true, meas = null, recs = new Map(), cardDirty = true, g8 = gate(8), spinT = 0, sweptA = 0;
  const spd = () => +X.p.speed;
  function orbits() {
    planets.forEach((p) => { const P = p.P, pos = p.orbit.geometry.attributes.position;
      for (let k = 0; k < 180; k++) { const E = TAU * k / 180, x = P.a * (Math.cos(E) - P.e), y = P.a * Math.sqrt(1 - P.e * P.e) * Math.sin(E), r = Math.hypot(x, y), lam = Math.atan2(y, x) + P.w * D2R, R = fR(r);
        pos.setXYZ(k, R * Math.cos(lam), SY, -R * Math.sin(lam)); }
      pos.needsUpdate = true; p.orbit.geometry.computeBoundingSphere(); });
    const sr = X.p.dist === "true" ? 0.06 : 0.75; sun.scale.setScalar(sr / 0.75); sunGlow.scale.setScalar(sr * 1.35); lSun.pos = [0, SY + sr + 0.35, 0];
    lScale.set(X.p.dist === "true" ? "Зай бодит харьцаатай (1 дм ≈ 4.1 АН) · Нар, гарагийг томруулсан" : "Зайг шахсан — бодит харьцаа биш" + (X.p.size === "true" ? " · гарагуудын хэмжээ хоорондоо бодит харьцаатай" : ""));
  }
  function place() {
    planets.forEach((p, i) => { const k = kepler(p.P, d), R = fR(k.r), rp = pR(i); p.k = k;
      p.pg.rotation.y = k.lam; p.arm.scale.set(1, Math.max(0.01, R), 1); p.post.position.x = R; p.post.scale.y = Math.max(0.01, SY - rp - p.ya);
      p.tilt.position.set(R, SY, 0); p.tilt.rotation.set(0, POLE[i] * D2R - k.lam, 0); p.tilt.rotateZ(-p.P.tilt * D2R); p.mesh.scale.setScalar(rp);
      p.tilt.children.forEach((c) => { if (c !== p.spin) c.scale.setScalar(rp); });
      p.lb.show(!!X.p.names); });
    const e = planets[2], mr = X.p.dist === "true" ? 0 : 0.42, ma = TAU * d / 27.3217;
    moon.visible = mr > 0; moon.scale.setScalar(Math.max(0.01, pR(2) * 0.27)); moon.position.set(e.post.position.x + mr * Math.cos(ma - e.k.lam), SY, -mr * Math.sin(ma - e.k.lam));
    const s = planets[+X.p.pl], sp = s.tilt.position, rs = pR(+X.p.pl);
    selRing.position.set(sp.x * Math.cos(s.k.lam), SY, -sp.x * Math.sin(s.k.lam)); selRing.scale.setScalar(rs * (+X.p.pl === 5 ? 2.5 : 1.6) + 0.05);
    // радиус-вектор, талбай (сүүлийн T/12)
    const on = !!X.p.area, P = s.P; area.visible = rvec.visible = on;
    if (on) { const R = fR(s.k.r), rv = rvec.geometry.attributes.position; rv.setXYZ(0, 0, SY, 0); rv.setXYZ(1, R * Math.cos(s.k.lam), SY, -R * Math.sin(s.k.lam)); rv.needsUpdate = true;
      apos[0] = 0; apos[1] = SY - 0.005; apos[2] = 0; const span = 365.25 * P.T / 12;
      for (let k = 0; k <= NA; k++) { const q = kepler(P, d - span + span * k / NA), RR = fR(q.r); apos[(k + 1) * 3] = RR * Math.cos(q.lam); apos[(k + 1) * 3 + 1] = SY - 0.005; apos[(k + 1) * 3 + 2] = -RR * Math.sin(q.lam); }
      areaGeo.attributes.position.needsUpdate = true;
      // шүүрдсэн талбайн бодит утга (АН²) — аль ч байрлалд ижил гарна (2-р хууль)
      let A2 = 0, q0 = kepler(P, d - span); for (let k = 1; k <= NA; k++) { const q1 = kepler(P, d - span + span * k / NA); A2 += 0.5 * q0.r * q1.r * Math.sin(q1.lam - q0.lam); q0 = q1; } sweptA = A2; }
  }
  function drawCard() {
    const i = +X.p.pl, P = PLAN[i], k = planets[i].k || kepler(P, d), c = card.ctx, W = card.W, H = card.H;
    card.title(`${P.n} · ${i + 1}-р гараг`);
    c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, H);
    const g = c.createRadialGradient(W - 44, 40, 4, W - 38, 46, 30); g.addColorStop(0, "#ffffff"); g.addColorStop(0.35, P.c); g.addColorStop(1, mix(P.c, "#0f172a", 0.6)); c.fillStyle = g; c.beginPath(); c.arc(W - 38, 46, 28, 0, TAU); c.fill();
    if (i === 5) { c.strokeStyle = "#b9a06a"; c.lineWidth = 4; c.beginPath(); c.ellipse(W - 38, 46, 46, 11, -0.3, 0, TAU); c.stroke(); }
    const rows = [["Нарнаас дундаж зай", `${P.a.toFixed(3)} АН (${sp3(P.a * 149.6)} сая км)`], ["Эргэлтийн үе", P.T < 2 ? `${(P.T * 365.25).toFixed(1)} хоног` : `${P.T.toFixed(2)} жил`],
      ["Диаметр", `${sp3(P.D)} км (Дэлхий×${(P.D / 12756).toFixed(2)})`], ["Дагуул", P.moons], ["Дундаж температур", `${P.temp} °C`], ["Эксцентриситет e", P.e.toFixed(4)], ["Тэнхлэгийн хазайлт", `${P.tilt}°`], ["Хоногийн урт", P.day],
      ["Одоо: зай / хурд", `${k.r.toFixed(3)} АН · ${k.v.toFixed(1)} км/с`]];
    rows.forEach(([a, b], j) => { const y = 14 + j * 24.5; txt(c, a, 8, y, { f: F(10.5, 600), c: "#64748b" }); txt(c, b, 8, y + 11, { f: F(12, 800), c: j === 8 ? "#b45309" : "#0f172a" }); });
  }
  function onPl() { cardDirty = true; card.show(true); X.step(1); place(); }
  function periodQuick(i) { // радиус-векторын эргэлт 2π болох хугацаа (хуваалтаар)
    const P = PLAN[i], Td = 365.25 * P.T, l0 = kepler(P, d).lam; let acc = 0, prev = l0, tt = 0, st = Td / 400;
    const unwrap = (a, b) => { let x = b - a; while (x > Math.PI) x -= TAU; while (x < -Math.PI) x += TAU; return x; };
    while (acc < TAU && tt < Td * 1.5) { const l = kepler(P, d + tt + st).lam; const da = unwrap(prev, l); if (acc + da >= TAU) { let lo = tt, hi = tt + st, a0 = acc, pv = prev; for (let q = 0; q < 30; q++) { const m = (lo + hi) / 2, dm = unwrap(pv, kepler(P, d + m).lam); if (a0 + dm >= TAU) hi = m; else lo = m; } return hi; } acc += da; prev = l; tt += st; }
    return Td;
  }
  const s4 = (v) => (v >= 1000 ? sp3(v) : String(+v.toPrecision(4)));
  function record(i, Tdays) {
    const P = PLAN[i], res = P.T < 2 ? 0.5 : P.T < 40 ? 2 : 10, Tm = Math.round(Tdays / res) * res, Ty = Tm / 365.25, a = P.a;
    recs.set(i, { T: Ty, a });
    X.row([P.n, a.toFixed(3), Ty < 2 ? Ty.toFixed(4) : Ty.toFixed(2), s4(Ty * Ty), s4(a ** 3), (Ty * Ty / a ** 3).toFixed(3)]);
    chart(); X.step(3); if (recs.size >= 3) X.step(4);
    const pts = [...recs.values()].map((q) => [q.a ** 3, q.T ** 2]), fit = X.linfit(pts), lg = [...recs.values()].map((q) => [Math.log10(q.a), Math.log10(q.T)]), f2 = X.linfit(lg);
    X.result(`${P.n}: нэг эргэлт <b>${Tm.toFixed(res < 1 ? 1 : 0)} хоног = ${Ty.toFixed(Ty < 2 ? 3 : 2)} жил</b>, a = ${a.toFixed(3)} АН → T²/a³ = <b>${(Ty * Ty / a ** 3).toFixed(3)}</b>.`
      + (recs.size >= 3 && fit ? ` ${recs.size} гараг: T² = ${fit.a.toFixed(3)}·a³ (R² = ${fit.r2.toFixed(4)}); lg T = ${f2 ? f2.a.toFixed(3) : "—"}·lg a — <b>Кеплерийн 3-р хууль: T² = a³</b> (T жилээр, a АН-аар), өөрөөр хэлбэл T ∝ a<sup>3/2</sup>.` : " Дахин 2 ба түүнээс дээш гарагийг хэмжиж хуулийг шалгаарай."));
  }
  function chart() {
    const lg = X.p.graph === "log", pts = [...recs.entries()].sort((p, q) => p[1].a - q[1].a).map(([, q]) => lg ? [+Math.log10(q.a).toFixed(4), +Math.log10(q.T).toFixed(4)] : [+(q.a ** 3).toPrecision(5), +(q.T ** 2).toPrecision(5)]);
    X.chartCfg(lg ? { x: "lg a (a — АН)", y: "lg T (T — жил)", type: "scatter", fit: true, xr: [-0.5, 1.6], yr: [-0.8, 2.4] } : { x: "a³, АН³", y: "T², жил²", type: "scatter", fit: true, xr: undefined, yr: undefined });
    X.plotSet(0, pts);
  }
  function startMeas() {
    const i = +X.p.pl;
    if (X.p.quick) { const Td = periodQuick(i); d += Td; record(i, Td); place(); cardDirty = true; return; }
    // радиус-вектор 2π эргэх хугацааг урьдчилан олж, тэр агшинд бүртгэнэ — кадрын хурднаас үл хамаарна
    meas = { i, d0: d, Td: periodQuick(i) }; run = true; X.act("play", { n: "Зогсоох", icon: "pause", on: true }); X.act("meas", { n: "Хэмжиж байна…", on: true });
    X.note(`${PLAN[i].n} нэг бүтэн эргэх хүртэл хүлээнэ — хурдыг ихэсгэж болно`);
  }

  return {
    title: "Нарны аймаг — гарагуудын хөдөлгөөн ба Кеплерийн хуулиуд",
    goal: "Нарны аймгийн 8 гарагийн хөдөлгөөнийг орреры (хөдөлгөөнт загвар)-гаар ажиглаж, гараг бүрийн мэдээллийг судлах; эргэлтийн хугацааг хэмжиж <b>T² = a³</b> (Кеплерийн 3-р хууль)-ийг графикаар шалгах; бодит зай, хэмжээний харьцааг мэдрэх.",
    kit: ["Нарны аймгийн орреры (8 гараг, Сар)", "Хугацааны удирдлага (хоног/секунд)", "Гарагийн мэдээллийн карт", "Хугацаа хэмжигч (эргэлтийн үе)"],
    theory: "<p><b>Кеплерийн 1-р хууль:</b> гараг бүр Нарыг нэг фокустаа байрлуулсан <b>эллипсээр</b> эргэнэ: r = a(1 − e·cos E). Дэлхийн тойрог бараг тойрог (e = 0.017), Будынх сунасан (e = 0.21).</p>"
      + "<p><b>2-р хууль:</b> Нараас гараг хүртэлх радиус-вектор ижил хугацаанд ижил талбай шүүрдэнэ — Нартай ойр (перигели) үедээ хурдан, хол (афели) үедээ удаан хөдөлнө. Дэлхий 1-р сарын эхээр Нартай хамгийн ойр (0.983 АН, 30.3 км/с), 7-р сарын эхээр хамгийн хол (1.017 АН, 29.3 км/с) байдаг. «Шүүрдсэн талбай»-г асаавал сүүлийн T/12 хугацаанд шүүрдсэн талбайн утга (АН²) тойрог замын аль ч хэсэгт ижил болохыг уншиж болно.</p>"
      + "<p><b>3-р хууль:</b> T² / a³ = const; T-г жилээр, a-г <b>одон орны (астрономийн) нэгж</b>-ээр (1 АН = 149.6 сая км — Дэлхийгээс Нар хүртэлх дундаж зай) авбал <b>T² = a³</b>. Байрлалыг Кеплерийн тэгшитгэлээр тооцно: M = 2π·t/T, E − e·sin E = M.</p>"
      + "<p><b>Масштаб:</b> «Бодит» горимд зай шугаман: Далайн ван Нараас 30 АН, Буд 0.39 АН — дотоод гарагууд Нартай наалдана. Гарагуудын «бодит харьцаа»-ны хэмжээгээр Нар энэ загварт 4.9 дм радиустай байх байсан тул Нарыг жижигрүүлж үзүүлсэн. «Бодит» зайн масштабаар (1 дм ≈ 4.1 АН) бол Нар ердөө 0.2 мм, Дэлхий 0.002 мм байх байсан — нарны аймаг бараг хоосон орон зай.</p>"
      + "<p><b>Улирал:</b> Дэлхийн тэнхлэг 23.4° хазайсан бөгөөд чиглэл нь огторгуйд тогтмол (загварт цагаан тэнхлэг). 6-р сард хойд хагас Нар руу хазайж зун, 12-р сард Нарнаас буруу харж өвөл болно. Улирал Нар хүртэлх зайнаас <b>болдоггүй</b>: Дэлхий 1-р сард Нартай хамгийн ойр байдаг ч хойд хагаст өвөл байдаг.</p>",
    safety: "Нар руу шууд, ялангуяа дуран, бинокльоор хэзээ ч бүү хар — нүдний торлог бүрхэвч түлэгдэнэ. Нарыг зөвхөн тусгай шүүлтүүртэй дурангаар эсвэл проекцоор ажиглана.",
    steps: ["▶ товчоор цагийг гүйлгэж гарагуудын хөдөлгөөнийг ажиглана", "Гарагийг сонгож (эсвэл товшиж) мэдээллийн картыг уншина", "Зай, хэмжээний масштабыг «Бодит» болгож харьцуулна", "Сонгосон гарагийн нэг эргэлтийн хугацааг хэмжинэ", "T² ба a³-ын графикаар Кеплерийн 3-р хуулийг шалгана", "Шүүрдсэн талбайг асааж, Нартай ойр үед гараг хурдан хөдөлдгийг (2-р хууль) ажиглана"],
    params: [
      { k: "pl", n: "Гараг", opts: PLAN.map((P, i) => [i, `${i + 1}. ${P.n}`]), v: 2 },
      { k: "speed", n: "Хугацааны хурд", opts: [["1", "1 хоног / с"], ["10", "10 хоног / с"], ["100", "100 хоног / с"], ["365.25", "1 жил / с"], ["3652.5", "10 жил / с"]], v: "100" },
      { k: "dist", n: "Зайн масштаб", opts: [["log", "Уншихад хялбар (шахсан)"], ["true", "Бодит (шугаман)"]], v: "log" },
      { k: "size", n: "Гарагийн хэмжээ", opts: [["big", "Томруулсан (харагдахуйц)"], ["true", "Бодит харьцаа (гарагууд хооронд)"]], v: "big" },
      { k: "graph", n: "График", opts: [["t2a3", "T² ба a³"], ["log", "lg T ба lg a"]], v: "t2a3" },
      { k: "area", n: "Радиус-вектор ба шүүрдсэн талбай (2-р хууль)", bool: true, v: false },
      { k: "names", n: "Гарагийн нэр", bool: true, v: true },
      { k: "quick", n: "Эргэлтийг шууд хэмжих (хүлээхгүй)", bool: true, v: true },
    ],
    actions: [{ k: "play", n: "Зогсоох", icon: "pause", pri: true }, { k: "meas", n: "Эргэлтийн хугацаа хэмжих", icon: "timer" }, { k: "all", n: "8 гарагийг бүгдийг хэмжих", icon: "zap" }, { k: "now", n: `Өнөөдөр (${dateStr(daysNow())})`, icon: "reset" }],
    chart: { x: "a³, АН³", y: "T², жил²", type: "scatter", fit: true },
    cols: ["Гараг", "a, АН", "T, жил", "T²", "a³", "T²/a³"],
    view: NARROW() ? fitV([0.6, 9.5, 14.0], [0.5, 2.5, -0.4]) : fitV([-0.6, 10.1, 15.2], [-0.7, 2.5, -0.4]), // зүүн дээд буланд мэдээллийн карт байх тул загварыг баруун тийш шилжүүлсэн
    reset() { d = daysNow(); run = true; meas = null; recs = new Map(); X.clearRows(); X.result(null); orbits(); place(); chart(); cardDirty = true; X.act("play", { n: "Зогсоох", icon: "pause", on: true }); X.act("meas", { n: "Эргэлтийн хугацаа хэмжих", on: false }); },
    onParam(k) {
      if (k === "pl") { onPl(); if (meas) { meas = null; X.act("meas", { n: "Эргэлтийн хугацаа хэмжих", on: false }); } }
      else if (k === "dist" || k === "size") { orbits(); place(); X.step(2); }
      else if (k === "graph") chart();
      else if (k === "area") { place(); if (X.p.area) X.step(5); }
      else if (k === "names") place();
    },
    onAction(k) {
      if (k === "play") { run = !run; X.act("play", { n: run ? "Зогсоох" : "Цагийг гүйлгэх", icon: run ? "pause" : "play", on: run }); X.step(0); }
      else if (k === "meas") { if (meas) { X.note("Хэмжилт явагдаж байна…"); return; } startMeas(); }
      else if (k === "all") { meas = null; X.act("meas", { n: "Эргэлтийн хугацаа хэмжих", on: false }); const d0 = d; let n = 0; PLAN.forEach((P, i) => { if (recs.has(i)) return; const dd = d; d = d0; const Td = periodQuick(i); d = dd; record(i, Td); n++; }); if (!n) X.note("Бүх гарагийг хэмжсэн байна"); place(); cardDirty = true; }
      else if (k === "now") { d = daysNow(); if (meas) { meas = null; X.act("meas", { n: "Эргэлтийн хугацаа хэмжих", on: false }); } place(); cardDirty = true; }
    },
    tick(dt) {
      if (run) { d += dt * spd(); place(); cardDirty = true; X.step(0); }
      spinT += dt; planets.forEach((p, i) => { p.spin.rotation.y = spinT * (i < 2 ? 0.2 : 1.2); });
      sunGlow.material.opacity = 0.2 + 0.04 * Math.sin(spinT * 2.5);
      if (meas && d >= meas.d0 + meas.Td) { const i = meas.i, Td = meas.Td; meas = null; X.act("meas", { n: "Эргэлтийн хугацаа хэмжих", on: false }); record(i, Td); }
      if (cardDirty && g8(dt)) { cardDirty = false; drawCard(); }
    },
    read() { const s = planets[+X.p.pl], k = s.k || kepler(s.P, d); return [["Огноо", dateStr(d)], ["Гараг", s.P.n], ["Нараас зай r", k.r.toFixed(3), "АН"], ["Тойрог замын хурд", k.v.toFixed(2), "км/с"], ["Эклиптикийн уртраг λ", (((k.lam * R2D) % 360 + 360) % 360).toFixed(1), "°"]].concat(X.p.area ? [["T/12 хугацаанд шүүрдсэн талбай", sweptA.toPrecision(4), "АН²"]] : [], [["Хэмжсэн гараг", recs.size + " / 8"]]); },
    busy: () => run,
    snap: () => ({ d: +d.toFixed(2), r: run, rc: [...recs].map(([i, q]) => [i, +q.T.toFixed(5)]) }),
    load(s) { if (!s) return; d = s.d ?? d; run = !!s.r; recs = new Map((s.rc || []).map(([i, Tq]) => [i, { T: Tq, a: PLAN[i].a }])); meas = null;
      X.act("play", { n: run ? "Зогсоох" : "Цагийг гүйлгэх", icon: run ? "pause" : "play", on: run }); orbits(); place(); chart(); cardDirty = true; },
  };
};

/* ======================= astro.eclipse — сарны хувирал, нар ба сар хиртэлт ======================= */
// Сар, нарны байрлал (Меусын цувааны гол гишүүд): elong — Нараас өнцгийн зай, beta — эклиптикийн өргөрөг, r — км, Rs — нар хүртэл км, F — өргөргийн аргумент
function lunar(d) {
  const sn = Math.sin, D = (297.8501921 + 12.19074912 * d) * D2R, Mp = (134.9633964 + 13.06499295 * d) * D2R, M = (357.5291092 + 0.98560028 * d) * D2R, F = (93.272095 + 13.22935024 * d) * D2R;
  const el = D + (6.288774 * sn(Mp) + 1.274027 * sn(2 * D - Mp) + 0.658314 * sn(2 * D) + 0.213618 * sn(2 * Mp) - 0.185116 * sn(M) - 0.114332 * sn(2 * F) + 0.058793 * sn(2 * D - 2 * Mp) + 0.057066 * sn(2 * D - M - Mp)
    + 0.053322 * sn(2 * D + Mp) + 0.045758 * sn(2 * D - M) - 0.040923 * sn(M - Mp) - 0.03472 * sn(D) - 0.030383 * sn(M + Mp) - 1.914602 * sn(M) - 0.019993 * sn(2 * M)) * D2R;
  const beta = (5.128122 * sn(F) + 0.280602 * sn(Mp + F) + 0.277693 * sn(Mp - F) + 0.173237 * sn(2 * D - F) + 0.055413 * sn(2 * D - Mp + F) + 0.046271 * sn(2 * D - Mp - F) + 0.032573 * sn(2 * D + F)
    + 0.017198 * sn(2 * Mp + F) + 0.009266 * sn(2 * D + Mp - F) + 0.008822 * sn(2 * Mp - F) + 0.008216 * sn(2 * D - M - F) + 0.004324 * sn(2 * D - 2 * Mp - F) + 0.0042 * sn(2 * D + Mp + F)) * D2R;
  const r = 385000.56 - 20905.355 * Math.cos(Mp) - 3699.111 * Math.cos(2 * D - Mp) - 2955.968 * Math.cos(2 * D) - 569.925 * Math.cos(2 * Mp);
  const Rs = 149.598e6 * (1.00014 - 0.01671 * Math.cos(M) - 0.00014 * Math.cos(2 * M)), Ls = (280.46646 + 0.98564736 * d + 1.914602 * sn(M)) * D2R;
  const x = r * Math.cos(beta) * Math.cos(el), y = r * Math.cos(beta) * Math.sin(el), z = r * Math.sin(beta);
  return { el: ((el % TAU) + TAU) % TAU, beta, r, Rs, F: ((F % TAU) + TAU) % TAU, Ls, x, y, z, off: Math.hypot(y, z) };
}
const ERE = 6371, ERM = 1737.4, ERS = 696000;
function eclType(g) {
  if (g.x > 0) { const Lu = (g.Rs - g.x) * ERM / (ERS - ERM), rp = ERM + g.x * (ERS + ERM) / (g.Rs - g.x), ru = ERM - g.x * (ERS - ERM) / (g.Rs - g.x);
    if (g.off >= ERE + rp || Math.cos(g.el) < 0.9) return { t: "none", rp, ru };
    if (g.off < ERE) { const xs = g.x - Math.sqrt(ERE * ERE - g.off * g.off); return { t: Lu > xs ? "total" : "annular", rp, ru, mag: 1 }; }
    return { t: "partial", rp, ru, mag: 1 - (g.off - ERE) / rp }; }
  const X0 = -g.x, Ru = (ERE - X0 * (ERS - ERE) / g.Rs) * 1.02, Rp = (ERE + X0 * (ERS + ERE) / g.Rs) * 1.02;
  if (Math.cos(g.el) > -0.9) return { t: "none", Ru, Rp };
  if (g.off + ERM < Ru) return { t: "Ltotal", Ru, Rp }; if (g.off - ERM < Ru) return { t: "Lpartial", Ru, Rp }; if (g.off - ERM < Rp) return { t: "Lpen", Ru, Rp }; return { t: "none", Ru, Rp };
}
const ECLN = { none: "Хиртэлтгүй", total: "Нар бүтэн хиртэлт", annular: "Нар цагираган хиртэлт", partial: "Нар хагас хиртэлт", Ltotal: "Сар бүтэн хиртэлт", Lpartial: "Сар хагас хиртэлт", Lpen: "Сар бүдэг (хагас сүүдрийн) хиртэлт" };
const phaseName = (el) => { const a = el * R2D; return a < 6 || a >= 354 ? "Шинэ сар" : a < 84 ? "Өсөх хавирган сар" : a < 96 ? "Эхний дөрөв (тал сар)" : a < 174 ? "Өсөх гүдгэр сар" : a < 186 ? "Тэргэл сар" : a < 264 ? "Хорогдох гүдгэр сар" : a < 276 ? "Сүүлийн дөрөв (тал сар)" : "Хорогдох хавирган сар"; };
// хоёр тойргийн огтлолцлын талбай / жижиг тойргийн талбай
const overlapFrac = (r, R, dd) => { if (dd >= r + R) return 0; if (dd <= Math.abs(R - r)) return r <= R ? 1 : (R * R) / (r * r);
  const a = r * r * Math.acos(clamp((dd * dd + r * r - R * R) / (2 * dd * r), -1, 1)), b = R * R * Math.acos(clamp((dd * dd + R * R - r * r) / (2 * dd * R), -1, 1)), c = 0.5 * Math.sqrt(Math.max(0, (-dd + r + R) * (dd + r - R) * (dd - r + R) * (dd + r + R)));
  return (a + b - c) / (Math.PI * r * r); };
function syzygy(d, target) { // d-ээс хойшхи шинэ (0) / тэргэл (π) сарын агшин (сүүдрийн тэнхлэг хамгийн ойр)
  const wrap = (a) => ((a % TAU) + TAU + Math.PI) % TAU - Math.PI;
  let gap = ((target - lunar(d).el) % TAU + TAU) % TAU; if (gap < 0.02) gap += TAU; let dd = d + gap / (12.19 * D2R);
  for (let i = 0; i < 6; i++) { const a = lunar(dd).el, b = lunar(dd + 0.01).el, f = wrap(a - target), der = wrap(b - a) / 0.01; dd -= f / der; }
  let lo = dd - 0.3, hi = dd + 0.3; for (let i = 0; i < 36; i++) { const m1 = lo + (hi - lo) / 3, m2 = hi - (hi - lo) / 3; if (lunar(m1).off < lunar(m2).off) hi = m2; else lo = m1; }
  return (lo + hi) / 2;
}
const dateUT = (d) => { const t = new Date(J2000 + d * 864e5); return `${t.getUTCFullYear()}.${String(t.getUTCMonth() + 1).padStart(2, "0")}.${String(t.getUTCDate()).padStart(2, "0")} ${String(t.getUTCHours()).padStart(2, "0")}:${String(t.getUTCMinutes()).padStart(2, "0")}`; };

A.eclipse = (X) => {
  const T = X.T, EX = 1.6, EY = 3.0, EZ = 0, RV = 0.55, MV = 0.149, OR = 3.3, SX = -5.4;
  /* ---- 3D ---- */
  // Нар (чийдэн)
  X.add(X.cyl(0.8, 0.9, 0.14, "#334155", { m: 0.4 }), SX, 0, EZ); X.add(X.cyl(0.08, 0.08, EY - 0.9, "#94a3b8", { m: 0.8, r: 0.3 }), SX, 0.14, EZ);
  const sun = X.add(X.sphere(0.9, own(X, "#fff3b0", { e: "#ffc933", ei: 2.4 }), { seg: 28 }), SX, EY, EZ); X.tag(sun, "Нар (чийдэн) — хэмжээ, зай масштабгүй: бодитоор Нар Сараас 400 дахин том, 400 дахин хол");
  X.add(new T.Mesh(new T.SphereGeometry(1.25, 20, 14), basic(X, { c: "#ffd34d", op: 0.22, add: true })), SX, EY, EZ);
  const rayM = lineM(X, "#fde68a", 0.55);
  [[-0.6, 0.35], [0.6, -0.35], [0, 0.6], [0, -0.6]].forEach(([dy, dz]) => { const g = new T.BufferGeometry().setAttribute("position", new T.BufferAttribute(new Float32Array([SX + 0.9, EY + dy * 0.8, EZ + dz * 0.8, EX - 0.8, EY + dy * 0.7, EZ + dz * 0.7]), 3)); X.add(new T.Line(g, rayM), 0, 0, 0); });
  // Дэлхий (теллури)
  X.add(X.cyl(0.95, 1.05, 0.16, "#3f2a1d", { r: 0.5 }), EX, 0, EZ); X.add(X.cyl(0.075, 0.075, EY - RV - 0.12, "#b45309", { m: 0.75, r: 0.3 }), EX, 0.16, EZ);
  const tiltG = new T.Group(); X.add(tiltG, EX, EY, EZ); const tiltIn = new T.Group(); tiltG.add(tiltIn); const spin = new T.Group(); tiltIn.add(spin);
  const earth = new T.Mesh(new T.SphereGeometry(RV, 48, 32), basic(X, { map: ctex(X, earthCanvas()) })); spin.add(earth);
  tiltIn.add(new T.Mesh(new T.CylinderGeometry(0.015, 0.015, RV * 2.6, 6), X.mat("#e2e8f0", { r: 0.4 })));
  X.tag(earth, "Дэлхий — тэнхлэг 23.4° хазайсан, 24 цагт нэг эргэнэ");
  const nightM = basic(X, { c: "#020617", op: 0.6 }), halfG = (r) => new T.SphereGeometry(r, 32, 16, Math.PI / 2, Math.PI);
  X.add(new T.Mesh(halfG(RV * 1.012), nightM), EX, EY, EZ);
  // Сарны тойрог: зангилааны шугам эргэнэ (Ng.rotation.y), хазайлт (Tg.rotation.x)
  const Ng = new T.Group(); X.add(Ng, EX, EY, EZ); const Tg = new T.Group(); Ng.add(Tg);
  { const pts = new Float32Array(129 * 3); for (let k = 0; k <= 128; k++) { const u = TAU * k / 128; pts.set([OR * Math.cos(u), 0, -OR * Math.sin(u)], k * 3); }
    const ring = new T.Line(new T.BufferGeometry().setAttribute("position", new T.BufferAttribute(pts, 3)), lineM(X, "#cbd5e1", 0.9)); Tg.add(ring); X.tag(ring, "Сарны тойрог зам — эклиптикээс 5.1° хазайсан"); }
  const nodeA = new T.Mesh(new T.SphereGeometry(0.075, 12, 8), basic(X, { c: "#16a34a" })), nodeD = new T.Mesh(new T.SphereGeometry(0.075, 12, 8), basic(X, { c: "#dc2626" }));
  nodeA.position.set(OR, 0, 0); nodeD.position.set(-OR, 0, 0); Tg.add(nodeA, nodeD);
  { const g = new T.BufferGeometry().setAttribute("position", new T.BufferAttribute(new Float32Array([-OR, 0, 0, OR, 0, 0]), 3)); const nl = new T.Line(g, lineM(X, "#f59e0b", 0.7)); Ng.add(nl); }
  const ecl = new T.Mesh(new T.CircleGeometry(OR + 0.7, 64), basic(X, { c: "#fde68a", op: 0.09, side: 1 })); ecl.rotation.x = -Math.PI / 2; X.add(ecl, EX, EY - 0.002, EZ); ecl.rotation.x = -Math.PI / 2;
  X.tag(ecl, "Эклиптикийн хавтгай (Дэлхийн тойрог замын хавтгай)");
  // Сар ба түүний гар
  const moonG = new T.Group(); X.add(moonG, EX, 0, EZ);
  const marm = X.cyl(0.02, 0.02, 1, "#c8a24a", { m: 0.8, r: 0.3, seg: 8 }); marm.rotation.z = -Math.PI / 2; marm.position.y = 1.55; moonG.add(marm);
  const mpost = X.cyl(0.016, 0.016, 1, "#c8a24a", { m: 0.8, r: 0.3, seg: 8 }); mpost.position.y = 1.55; moonG.add(mpost);
  X.add(X.cyl(0.12, 0.12, 0.12, "#c8a24a", { m: 0.8, r: 0.3 }), EX, 1.49, EZ);
  const moonM = basic(X, { c: "#e5e7eb" }), moon = new T.Mesh(new T.SphereGeometry(MV, 28, 18), moonM); X.g.add(moon);
  const mNight = new T.Mesh(halfG(MV * 1.02), basic(X, { c: "#020617", op: 0.82 })); moon.add(mNight);
  X.tag(moon, "Сар — өөрөө гэрэлтдэггүй, Нарны гэрлийг ойлгоно; хэмжээ Дэлхийн 0.27");
  // Сүүдрийн конус: Дэлхийнх (үргэлж), Сарных (нар хиртэлтийн үед)
  const cone = (rTop, rBot, h, c, op) => { const m = new T.Mesh(new T.CylinderGeometry(rTop, rBot, h, 40, 1, true), basic(X, { c, op, side: 1 })); m.renderOrder = 3; return m; };
  const eU = cone(RV * 0.55, RV, 4.4, "#0f172a", 0.16), eP = cone(RV * 1.38, RV, 4.4, "#334155", 0.06);
  [eU, eP].forEach((m) => { m.rotation.z = -Math.PI / 2; X.add(m, EX + 2.2, EY, EZ); m.rotation.z = -Math.PI / 2; });
  X.tag(eU, "Дэлхийн бүтэн сүүдэр (умбра) — Сар энд орвол сар хиртэнэ");
  const mU = cone(0.004, MV, 1, "#020617", 0.55), mP = cone(0.3, MV, 1, "#1e293b", 0.2); X.g.add(mU, mP);
  const [spcv, spc] = cnv(128, 128); { const g = spc.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, "rgba(2,6,23,.85)"); g.addColorStop(0.6, "rgba(2,6,23,.45)"); g.addColorStop(1, "rgba(2,6,23,0)"); spc.fillStyle = g; spc.fillRect(0, 0, 128, 128); }
  const spotP = new T.Mesh(new T.CircleGeometry(1, 32), basic(X, { map: ctex(X, spcv), tr: true })), spotU = new T.Mesh(new T.CircleGeometry(1, 24), basic(X, { c: "#000000" }));
  spotP.renderOrder = spotU.renderOrder = 5; X.g.add(spotP, spotU);
  // шошго
  X.label("Нар (зай, хэмжээ масштабгүй)", [SX, EY - 1.3, EZ]); const lE = X.label("Дэлхий", [EX, EY + RV + 0.95, EZ]), lM = X.label("Сар", moon);
  const lTilt = X.label("", [EX, 0.25, 3.3]); // масштабын тайлбар — тавцангийн урд ирмэгт, загварыг халхлахгүй
  const lA = X.label("☊ өгсөх зангилаа", nodeA), lD = X.label("☋ уруудах зангилаа", nodeD), lS = X.label("", [EX, EY + RV + 1.55, EZ], { cls: "hot" });
  const ovP = X.overlay({ title: "Дэлхийгээс харахад", w: 210, h: 236 }); if (NARROW()) ovP.cv.style.width = "132px"; // утсанд жижгэрүүлнэ (нэр, төлөв нь заалтад давхар бий)

  /* ---- төлөв ---- */
  const v3 = new T.Vector3(), up = new T.Vector3(0, 1, 0), q = new T.Quaternion(), m4i = new T.Matrix4();
  let d0 = daysNow(); const D0 = () => d0, axisX = () => `Хоног (эхлэл: ${dateStr(d0)})`; // эхлэх өдөр — өнөөдөр
  let lsTxt = null, d = D0(), run = false, G = lunar(d), C = eclType(G), prevEl = G.el, simT = 0, drawDirty = true, g12 = gate(12), lastSyz = null, hit = null;
  const k = () => (X.p.tilt === "1" ? 1 : 5), incV = () => Math.atan(k() * Math.tan(5.145 * D2R));
  function place() {
    G = lunar(d); C = eclType(G);
    // Сарны байрлал (тойргийн хавтгай): зангилаа Нараас el − F өнцөгт
    const elN = G.el - G.F, thN = Math.PI + elN, iv = incV(), Rm = OR * G.r / 384400;
    Ng.rotation.y = thN; Tg.rotation.x = iv;
    if (lTilt.k !== k()) { lTilt.k = k(); lTilt.set(k() === 1 ? "Сарны тойргийн хазайлт бодитоор: 5.1°" : "Сарны тойргийн хазайлтыг 5 дахин томруулсан (бодитоор 5.1°)"); }
    const u = G.F, lx = Math.cos(u) * Rm, ly = Math.sin(u) * Math.sin(iv) * Rm, lz = -Math.sin(u) * Math.cos(iv) * Rm;
    const wx = lx * Math.cos(thN) + lz * Math.sin(thN), wz = -lx * Math.sin(thN) + lz * Math.cos(thN);
    moon.position.set(EX + wx, EY + ly, EZ + wz);
    const hr = Math.hypot(wx, wz); moonG.rotation.y = Math.atan2(-wz, wx); marm.scale.set(1, Math.max(0.01, hr), 1); mpost.position.x = hr; mpost.scale.y = Math.max(0.01, EY + ly - MV - 1.55);
    // Дэлхийн тэнхлэг: хойд туйл эклиптикийн 90° уртраг руу хазайна; Нар −x чиглэлд (уртраг Ls)
    const thT = Math.PI + (Math.PI / 2 - G.Ls); tiltG.rotation.set(0, thT, 0); tiltIn.rotation.set(0, 0, -23.44 * D2R);
    tiltG.updateMatrixWorld(true); m4i.copy(tiltIn.matrixWorld).invert(); v3.set(-1, 0, 0).transformDirection(m4i);
    const alpha = Math.atan2(-v3.z, v3.x), ut = (((d + 0.5) % 1) + 1) % 1, lss = Math.PI - TAU * ut; // нар оргилд байгаа уртраг
    if (+X.p.speed <= 1 || !run) spin.rotation.y = alpha - lss; else spin.rotation.y += 0.05;
    // сүүдэр
    const solar = C.t === "total" || C.t === "annular" || C.t === "partial", lun = C.t === "Ltotal" || C.t === "Lpartial" || C.t === "Lpen", sh = X.p.shadow !== false;
    mU.visible = mP.visible = spotP.visible = sh && solar; spotU.visible = sh && (C.t === "total" || C.t === "annular"); eU.visible = eP.visible = sh;
    hit = null;
    if (solar) { const oy = G.z / ERE * RV, oz = G.y / ERE * RV, o2 = oy * oy + oz * oz; let nx, ny, nz;
      if (o2 < RV * RV) { nx = -Math.sqrt(RV * RV - o2); ny = oy; nz = oz; } else { const o = Math.sqrt(o2); nx = 0; ny = oy / o * RV; nz = oz / o * RV; }
      v3.set(nx, ny, nz).normalize(); spotP.position.set(EX + v3.x * RV * 1.004, EY + v3.y * RV * 1.004, EZ + v3.z * RV * 1.004); spotU.position.set(EX + v3.x * RV * 1.008, EY + v3.y * RV * 1.008, EZ + v3.z * RV * 1.008);
      q.setFromUnitVectors(_z, v3); spotP.quaternion.copy(q); spotU.quaternion.copy(q);
      spotP.scale.setScalar(Math.max(0.08, C.rp / ERE * RV)); spotU.scale.setScalar(Math.max(0.025, Math.abs(C.ru) / ERE * RV)); spotU.material.color.copy(C.t === "total" ? cBlack : cGrey);
      // Сарнаас толбо руу конус
      const tx = spotP.position.x - moon.position.x, ty = spotP.position.y - moon.position.y, tz = spotP.position.z - moon.position.z, L0 = Math.hypot(tx, ty, tz);
      v3.set(tx / L0, ty / L0, tz / L0); q.setFromUnitVectors(up, v3);
      [mU, mP].forEach((m) => { m.quaternion.copy(q); m.scale.set(1, L0, 1); m.position.set(moon.position.x + tx / 2, moon.position.y + ty / 2, moon.position.z + tz / 2); });
      // толбоны газарзүйн байрлал (эргэлтийн координатад)
      if (o2 < RV * RV) { spin.updateMatrixWorld(true); m4i.copy(spin.matrixWorld).invert(); v3.set(spotP.position.x, spotP.position.y, spotP.position.z).applyMatrix4(m4i).normalize(); hit = { lat: Math.asin(clamp(v3.y, -1, 1)) * R2D, lon: Math.atan2(-v3.z, v3.x) * R2D }; } }
    // сарны өнгө (Дэлхийн сүүдэрт улайна)
    let red = 0, dim = 0; if (G.x < 0) { const Ru = C.Ru || 4600, Rp = C.Rp || 9000; red = overlapFrac(ERM, Ru, G.off); dim = overlapFrac(ERM, Rp, G.off); }
    moonM.color.copy(cMoon).lerp(cRed, clamp(red * 1.05, 0, 1)).multiplyScalar(1 - 0.25 * clamp(dim - red, 0, 1));
    const st = C.t === "none" ? "" : ECLN[C.t] + (hit ? ` · ${Math.abs(hit.lat).toFixed(0)}° ${hit.lat >= 0 ? "х.ө." : "ө.ө."}, ${Math.abs(hit.lon).toFixed(0)}° ${hit.lon >= 0 ? "з.у." : "б.у."}` : "");
    if (st !== lsTxt) { lsTxt = st; lS.set(st); lS.show(!!st); }
    drawDirty = true;
  }
  const cMoon = X.col("#e5e7eb"), cRed = X.col("#9a2d16"), cBlack = X.col("#000000"), cGrey = X.col("#3f3f46"), _z = new T.Vector3(0, 0, 1);
  function drawPhase() {
    const c = ovP.ctx, W = ovP.W, H = ovP.H, cx = W / 2, cy = 104, R = 74;
    c.fillStyle = "#020617"; c.fillRect(0, 0, W, H); const r2 = rng(9); c.fillStyle = "#cbd5e1"; for (let i = 0; i < 40; i++) c.fillRect(r2() * W, r2() * 200, 1.3, 1.3);
    const solar = C.t === "total" || C.t === "annular" || C.t === "partial", lun = G.x < 0 && C.t !== "none";
    if (solar) { // нар ба сарны диск
      const s = ERS / G.Rs, m = ERM / (G.r - ERE), sc = R / (s * R2D * 60) * 0.9, sR = s * R2D * 60 * sc, mR = m * R2D * 60 * sc, sep = C.t === "partial" ? (sR + mR) * clamp(1 - C.mag, 0, 1) : 0;
      if (C.t === "total") { const g = c.createRadialGradient(cx, cy, sR * 0.9, cx, cy, sR * 2.1); g.addColorStop(0, "rgba(255,255,255,.9)"); g.addColorStop(1, "rgba(200,220,255,0)"); c.fillStyle = g; c.beginPath(); c.arc(cx, cy, sR * 2.1, 0, TAU); c.fill(); }
      c.fillStyle = "#fde047"; c.beginPath(); c.arc(cx, cy, sR, 0, TAU); c.fill();
      const dir = Math.atan2(G.z, G.y); c.fillStyle = "#020617"; c.beginPath(); c.arc(cx - Math.cos(dir) * sep, cy - Math.sin(dir) * sep, mR, 0, TAU); c.fill();
      txt(c, ECLN[C.t], cx, 196, { f: F(13, 800), c: "#fde047", a: "center" }); txt(c, `Сарны зай ${sp3(G.r)} км`, cx, 216, { f: F(11, 700), c: "#cbd5e1", a: "center" });
      return; }
    // сарны хувирал
    const el = G.el, lit = (1 - Math.cos(el)) / 2, right = Math.sin(el) >= 0;
    c.save(); c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.clip();
    c.fillStyle = "#e5e7eb"; c.fillRect(cx - R, cy - R, 2 * R, 2 * R);
    c.fillStyle = "rgba(100,116,139,.4)"; [[-22, -18, 16], [14, -26, 11], [20, 14, 14], [-12, 24, 10], [-30, 8, 8]].forEach(([dx, dy, rr0]) => { c.beginPath(); c.arc(cx + dx, cy + dy, rr0, 0, TAU); c.fill(); });
    // харанхуй хэсэг: харанхуй талын хагас тойрог + терминаторын хагас эллипс
    const Ls = right ? 1 : -1, Ts = Math.cos(el) > 0 ? Ls : -Ls, ex = Math.max(0.5, R * Math.abs(Math.cos(el)));
    c.fillStyle = "rgba(15,23,42,.9)"; c.beginPath(); c.moveTo(cx, cy - R); c.arc(cx, cy, R, -Math.PI / 2, Math.PI / 2, Ls > 0);
    if (Ts > 0) c.ellipse(cx, cy, ex, R, 0, Math.PI / 2, -Math.PI / 2, true); else c.ellipse(cx, cy, ex, R, 0, Math.PI / 2, Math.PI * 1.5, false);
    c.closePath(); c.fill();
    if (lun) { const Ru = C.Ru / ERM * R, Rp = C.Rp / ERM * R, dir = Math.atan2(G.z, -G.y), ox = cx - Math.cos(dir) * G.off / ERM * R, oy = cy + Math.sin(dir) * G.off / ERM * R;
      const pg = c.createRadialGradient(ox, oy, Ru, ox, oy, Rp); pg.addColorStop(0, "rgba(15,23,42,.5)"); pg.addColorStop(1, "rgba(15,23,42,0)"); c.fillStyle = pg; c.beginPath(); c.arc(ox, oy, Rp, 0, TAU); c.fill(); c.fillStyle = "rgba(127,29,29,.85)"; c.beginPath(); c.arc(ox, oy, Ru, 0, TAU); c.fill(); }
    c.restore();
    txt(c, lun ? ECLN[C.t] : phaseName(el), cx, 196, { f: F(lun && C.t === "Lpen" ? 10.5 : 13, 800), c: lun ? "#fca5a5" : "#f8fafc", a: "center" });
    txt(c, `Гэрэлтсэн ${(lit * 100).toFixed(0)}% · нас ${(el / TAU * 29.53).toFixed(1)} хоног`, cx, 216, { f: F(11, 700), c: "#cbd5e1", a: "center" });
  }
  const nodeDist = (F) => { const a = (F * R2D) % 180; return Math.min(a, 180 - a); };
  function addPoint(dd) { const g = lunar(dd), nm = Math.cos(g.el) > 0; X.plot(nm ? 0 : 1, +((dd - D0())).toFixed(1), +(g.beta * R2D).toFixed(2)); }
  function jump(target, at) {
    const dd = at ?? syzygy(d, target); d = dd; place(); addPoint(d); ovP.show(true);
    const guess = X.p.guess, real = C.t, kind = real === "none" ? "none" : real[0] === "L" ? "lunar" : "solar";
    const ok = guess ? (guess === kind ? "✓ зөв" : "✗ буруу") : "—";
    X.row([dateUT(d), target === 0 ? "Шинэ сар" : "Тэргэл сар", (G.beta * R2D).toFixed(2), nodeDist(G.F).toFixed(1), { "": "—", none: "Хиртэлтгүй", solar: "Нар хиртэнэ", lunar: "Сар хиртэнэ" }[guess || ""], ECLN[real], ok]);
    X.step(2); if (real !== "none") { X.step(3); if (kind === "lunar") X.step(5); if (kind === "solar") X.step(4); }
    result(); return real;
  }
  function result() {
    const rows = X.rows; if (!rows.length) return;
    const ecl = rows.filter((r) => r[5] !== ECLN.none), noE = rows.filter((r) => r[5] === ECLN.none), good = rows.filter((r) => r[6].startsWith("✓")).length, tried = rows.filter((r) => r[6] !== "—").length;
    let s = `${rows.length} шинэ/тэргэл сараас <b>${ecl.length}</b>-д нь хиртэлт болсон.`;
    if (ecl.length) s += ` Хиртэлтийн үед зангилаанаас зай ${ecl.slice(-6).map((r) => r[3] + "°").join(", ")}` + (noE.length ? `; хиртэлтгүй үед ${noE.slice(-4).map((r) => r[3] + "°").join(", ")}.` : ". Хиртэлтгүй сартай харьцуулахын тулд «Дараагийн шинэ/тэргэл сар» товчоор хэдэн сарыг бүртгээрэй.");
    s += " Сарны тойрог эклиптикээс <b>5.1°</b> хазайсан тул ихэнх шинэ сарын үед Сар Нар–Дэлхийн шугамаас дээгүүр эсвэл доогуур өнгөрч, сүүдэр Дэлхийд (эсвэл Сар Дэлхийн сүүдэрт) тусдаггүй. Хиртэлт зөвхөн шинэ/тэргэл сар <b>зангилааны ойролцоо</b> (нар хиртэлтэд ≲ 18°, сар хиртэлтэд ≲ 12°, бүдэг сар хиртэлтэд ≲ 18°) таарсан үед — жилд хоёр «хиртэлтийн улирал»-д болно.";
    if (tried) s += ` Таамаг: ${good}/${tried} зөв.`;
    X.result(s); if (rows.length >= 4 && ecl.length) X.step(6);
  }

  return {
    title: "Сарны хувирал, нар ба сар хиртэлт",
    goal: "Нар–Дэлхий–Сарны загвараар сарны хувирал үүсэх шалтгааныг ажиглах; нар хиртэлт (бүтэн, цагираган, хагас) ба сар хиртэлт үүсэх нөхцөлийг тодорхойлох; Сарны тойргийн 5° хазайлт, зангилаанаас болж хиртэлт сар бүр болдоггүйг таамаглал–шалгалтаар батлах.",
    kit: ["Нар–Дэлхий–Сарны загвар (теллури, чийдэн)", "Дэлхийн бөмбөрцөг (23.4° хазайлттай)", "Сарны тойрог (5.1° хазайлттай, зангилаатай)", "«Дэлхийгээс харах» цонх", "Хуанли (огноо, цаг — UT)"],
    theory: "<p><b>Сарны хувирал:</b> Сарны Нараар гэрэлтсэн тал үргэлж хагас; Дэлхийгээс түүний хэр их хэсгийг харах нь Нар–Дэлхий–Сарны өнцгөөс (элонгаци) хамаарна. Гэрэлтсэн хувь k = (1 − cos ε)/2. Синод сар (шинээс шинэ хүртэл) = <b>29.53 хоног</b>.</p>"
      + "<p><b>Нар хиртэлт</b> — шинэ сарын үед Сарны сүүдэр Дэлхийд тусна. Сарны бүтэн сүүдэр (умбра) газарт хүрвэл — <b>бүтэн</b>; Сар хол (апогей) байж умбра хүрэхгүй бол — <b>цагираган</b>; зөвхөн хагас сүүдэр (пенумбра) хүрвэл — <b>хагас</b> хиртэлт. Сар Нараас 400 дахин жижиг ч 400 дахин ойр тул хоёулаа ≈0.5° харагдана. Сарны зай 356 500–406 700 км.</p>"
      + "<p><b>Сар хиртэлт</b> — тэргэл сарын үед Сар Дэлхийн сүүдэрт орно. Дэлхийн агаар мандал улаан гэрлийг хугалж сүүдэр рүү оруулдаг тул бүтэн хиртэлтийн үед Сар <b>улаан</b> харагдана.</p>"
      + "<p><b>Яагаад сар бүр биш вэ?</b> Сарны тойрог эклиптикээс <b>5.1°</b> хазайсан. Тойрог эклиптиктэй огтлолцох хоёр цэг — <b>зангилаа</b>. Шинэ/тэргэл сар зангилааны ойролцоо таарсан үед л хиртэлт болно (жилд 2 «улирал», 4–7 хиртэлт). Зангилаа 18.6 жилд бүтэн эргэнэ; хиртэлтүүд <b>Сарос</b> (18 жил 11 хоног)-оор давтагдана.</p>"
      + "<p>Монголд 1997 оны 3-р сарын 9-нд, 2008 оны 8-р сарын 1-нд (баруун аймгуудад) нар бүтэн хиртэлт ажиглагдсан.</p>"
      + "<p><b>Загварын масштаб:</b> бодитоор Сар Дэлхийгээс 30 Дэлхийн диаметрийн зайд, Нар түүнээс 400 дахин хол оршдог; загварт зайг ойртуулж, Сарны тойргийн хазайлтыг (сонголтоор) 5 дахин томруулж харуулсан. Хиртэлтийн огноо, төрөл, сүүдрийн хэмжээг бодит хэмжээгээр (км) тооцдог тул загвар дээр Сар сүүдрийн конуст яг таарч харагдахгүй байж болно — «Дэлхийгээс харахад» цонх ба «Төлөв» заалтыг баримтална.</p>",
    safety: "Нар хиртэлтийг энгийн нүдээр, нарны шил, дуран, бинокль, утасны камераар шууд бүү хар — нүд эргэшгүй гэмтэнэ. Зөвхөн ISO 12312-2 стандартын хиртэлтийн шил, эсвэл цаасан дээр проекцоор (нүхэн камер) ажиглана. Сар хиртэлтийг энгийн нүдээр аюулгүй харж болно.",
    steps: ["Цагийг гүйлгэж Сарны хувирлыг «Дэлхийгээс харахад» цонхонд ажиглана", "Сарны тойргийн хазайлт, зангилааг (☊, ☋) ажиглана", "«Таамаг»-аа сонгоод дараагийн шинэ/тэргэл сар руу шилжиж шалгана", "Хиртэлт болсон үеийн зангилаанаас зайг тэмдэглэнэ", "Нар хиртэлтийн төрлийг Сарны зайтай харьцуулна", "Сар хиртэлтийн үед Сар улаан өнгөтэй болохыг ажиглана", "Хиртэлт яагаад сар бүр болдоггүйг дүгнэнэ"],
    params: [
      { k: "guess", n: "Таамаг (дараагийн шинэ/тэргэл сард)", opts: [["", "— таамаглаагүй —"], ["none", "Хиртэлт болохгүй"], ["solar", "Нар хиртэнэ"], ["lunar", "Сар хиртэнэ"]], v: "" },
      { k: "speed", n: "Хугацааны хурд", opts: [["0.1", "2.4 цаг / с"], ["1", "1 хоног / с"], ["4", "4 хоног / с"], ["15", "15 хоног / с"]], v: "1" },
      { k: "tilt", n: "Сарны тойргийн хазайлт (харагдац)", opts: [["5", "5 дахин томруулсан"], ["1", "Бодит 5.1°"]], v: "5" },
      { k: "shadow", n: "Сүүдрийн конус харуулах", bool: true, v: true },
    ],
    actions: [{ k: "play", n: "Цагийг гүйлгэх", icon: "play", pri: true }, { k: "newm", n: "Дараагийн шинэ сар", icon: "timer" }, { k: "fullm", n: "Дараагийн тэргэл сар", icon: "timer" }, { k: "next", n: "Дараагийн хиртэлт хайх", icon: "zap" }],
    chart: { x: axisX(), y: "Сарны өргөрөг β, °", type: "both", yr: [-5.5, 5.5], series: [{ n: "Шинэ сар", c: "#1e293b" }, { n: "Тэргэл сар", c: "#d97706" }],
      lines: [{ y: 1.5, n: "нар хиртэх хязгаар ±1.5°", c: "#dc2626" }, { y: -1.5, c: "#dc2626" }, { y: 0.95, c: "#7c3aed" }, { y: -0.95, n: "сар (бүтэн сүүдэр) ±0.95°", c: "#7c3aed" }] },
    cols: ["Огноо (UT)", "Сарны үе", "β, °", "Зангилаанаас, °", "Таамаг", "Бодит үр дүн", "Таамаг зөв үү"],
    view: NARROW() ? fitV([-0.9, 9.4, 13.6], [-1.0, 2.6, -0.3]) : fitV([-1.2, 10.5, 14.3], [-1.9, 2.9, -0.3]), // зүүн дээд буланд «Дэлхийгээс харахад» цонх байх тул загварыг баруун доош шилжүүлсэн
    reset() { d = D0(); run = false; X.plotClear(); X.result(null); X.act("play", { n: "Цагийг гүйлгэх", icon: "play", on: false }); place(); prevEl = G.el; drawPhase(); },
    onParam(k2) { if (k2 === "tilt" || k2 === "shadow") { place(); X.step(1); } if (k2 === "guess") X.step(2); },
    onAction(k2) {
      if (k2 === "play") { run = !run; X.act("play", { n: run ? "Зогсоох" : "Цагийг гүйлгэх", icon: run ? "pause" : "play", on: run }); X.step(0); }
      else if (k2 === "newm" || k2 === "fullm") { run = false; X.act("play", { n: "Цагийг гүйлгэх", icon: "play", on: false }); const r = jump(k2 === "newm" ? 0 : Math.PI); prevEl = G.el; X.note(`${dateUT(d)} UT — ${ECLN[r]}`); }
      else if (k2 === "next") { run = false; X.act("play", { n: "Цагийг гүйлгэх", icon: "play", on: false });
        for (let i = 0; i < 40; i++) { const a = syzygy(d, 0), b = syzygy(d, Math.PI), nx = Math.min(a, b); d = nx; const t2 = eclType(lunar(nx)).t; if (t2 !== "none") { jump(nx === a ? 0 : Math.PI, nx); break; } addPoint(nx); d = nx + 0.5; }
        prevEl = G.el; X.note(`Дараагийн хиртэлт: ${dateUT(d)} UT — ${ECLN[C.t]}`); }
    },
    tick(dt) {
      simT += dt;
      if (run) { d += dt * +X.p.speed; place();
        const e = G.el, crossN = prevEl > Math.PI * 1.5 && e < Math.PI / 2, crossF = prevEl < Math.PI && e >= Math.PI;
        if (crossN || crossF) { const dd = syzygy(d - 1.2, crossN ? 0 : Math.PI); if (lastSyz == null || Math.abs(dd - lastSyz) > 3) { lastSyz = dd; addPoint(dd); const t2 = eclType(lunar(dd)).t; if (t2 !== "none") X.note(`${dateUT(dd)} UT — ${ECLN[t2]}!`); } }
        prevEl = e; X.step(0); }
      sun.rotation.y += dt * 0.2;
      if (drawDirty && g12(dt) && !ovP.el.hidden) { drawDirty = false; drawPhase(); }
    },
    read() { return [["Огноо (UT)", dateUT(d)], ["Сарны үе", phaseName(G.el)], ["Гэрэлтсэн хэсэг", ((1 - Math.cos(G.el)) / 2 * 100).toFixed(0), "%"], ["Сарны өргөрөг β", (G.beta * R2D).toFixed(2), "°"], ["Зангилаанаас", nodeDist(G.F).toFixed(1), "°"], ["Сарны зай", sp3(G.r), "км"], ["Төлөв", ECLN[C.t]]]; },
    busy: () => run,
    snap: () => ({ d: +d.toFixed(4), r: run, d0 }),
    load(s) { if (!s) return; if (s.d0 != null && s.d0 !== d0) { d0 = s.d0; X.chartCfg({ x: axisX() }); } d = s.d ?? d; run = !!s.r; lastSyz = null; X.act("play", { n: run ? "Зогсоох" : "Цагийг гүйлгэх", icon: run ? "pause" : "play", on: run }); place(); prevEl = G.el; drawPhase(); },
  };
};

L.sim("earth", (X, mode, sub) => (E[mode] || E.inner)(X, sub));
L.sim("astro", (X, mode, sub) => (A[mode] || A.solar)(X, sub));
})();
